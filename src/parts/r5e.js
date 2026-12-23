// r5e yeni parçalar: güç modülleri ve haberleşme modülleri.
// Güç: XL6009 (yükseltici), XL4015 (5 A CC/CV düşürücü), MP1584 (mini düşürücü), 2S/3S BMS, MB102 breadboard güç modülü,
// CN3791 MPPT güneş şarj modülü, 3 haneli panel voltmetre.
// Haberleşme: USB-TTL (CH340G / CP2102), MAX485, MCP2515 CAN, HC-12, LoRa Ra-02 (SX1278), ESP-01 (AT), SIM800L (AT),
// BSS138 seviye dönüştürücü, TCA9548A I2C çoklayıcı, PCF8574 G/Ç genişletici.
// Arduino kütüphane bağlamaları src/mcu/r5e-libs.js içinde; UART / veriyolu ortak mantığı bu dosyada (dışa aktarılır).
// Dışa aktarımlar kayıt dosyalarına bağlıdır (parts/index.js, datasheets.js, prices.js, i18n.js, ui/library.js).
import { clamp, stampNumeric, softmin, softmax } from './util.js';
import { row, power, inputOf, drive } from './v9.js';
import { wifiNet, hostOf, hostByIp, allocIp, WL, request } from '../mcu/wifi.js';

const CAT = 'Modüller';
const F = (v, d = 2) => v.toFixed(d).replace('.', ',');

/** Taşmasız yumuşak artı kısım: x < 0 → ~0, x > 0 → ~x (k: yumuşaklık) */
function softplus(x, k = 0.01) {
  const u = x / k;
  return u > 30 ? x : u < -30 ? 0 : k * Math.log1p(Math.exp(u));
}
/** 0 … 1 yumuşak basamak */
const step = (x, k = 0.05) => 1 / (1 + Math.exp(-clamp(x / k, -60, 60)));
/** Yumuşak diyot (Vf ≈ v0, seri r): anot−katot gerilimine göre akım */
/** stampNumeric; uçlardan biri boştaysa (FLOAT) damga yok — boştaki uç 0 V sayılıp akım akıtmasın */
const sNum = (ctx, nodes, fn) => (nodes.some((n) => n < -1) ? null : stampNumeric(ctx, nodes, fn));
const sdiode = (vd, v0 = 0.6, r = 0.05) => softplus(vd - v0, 0.025) / r;

// ======================================================================== GÜÇ MODÜLLERİ

// ---------------------------------------------------------------- anahtarlamalı düşürücü (buck) ortak modeli

/**
 * Düşürücü: elemana giren akımlar [IN+, IN−, OUT+] (OUT− = IN−, ortak toprak).
 * P: { uvlo, dmax, vdrop, rdrop, rl, vf, ksw, iq, imax, rfb }
 * Çıkış kaynağı yumuşak en küçük: ayar (CV), girişten düşüm sınırı, akım sınırı (CC / iç sınır).
 */
export function buckModel(v, P, vset, iset = Infinity) {
  const vin = v[0] - v[1];
  const vo = v[2] - v[1];
  const on = step(vin - P.uvlo, 0.05);
  const cv = (vset - vo) / 0.005;
  const drop = (P.dmax * vin - P.vdrop - vo) / P.rdrop;
  const ilim = Math.min(iset, P.imax);
  const src = on * softmin(softplus(softmin(cv, drop, 0.02), 0.002), ilim, 0.01);
  const vin1 = Math.max(vin, 0.5);
  const d = clamp(vo / vin1, 0, 1);
  const loss = P.rl * src * src + P.vf * src * (1 - d) + P.ksw * vin1 * src;
  const iq = on * P.iq + (vin > 0 ? vin / 2e5 : 0);
  const iin = (Math.max(vo, 0) * src + loss) / vin1 + iq;
  const Iout = -src + vo / P.rfb;
  return { iin, Iout, src, vin, vo, loss, on: on > 0.5 };
}

/** Yükseltici (boost): elemana giren akımlar. P: { uvlo, vf, isw, rl, ksw, iq, rfb } */
export function boostModel(v, P, vset) {
  const vin = v[0] - v[1];
  const vo = v[2] - v[1];
  const on = step(vin - P.uvlo, 0.05);
  const pass = softplus(vin - P.vf - vo, 0.02) / 0.08; // bobin + diyot üzerinden doğrudan geçiş
  const reg = on * softplus((vset - vo) / 0.005, 0.002);
  const vin1 = Math.max(vin, 0.5);
  const ilim = (P.isw * vin1 * 0.92) / softmax(vo, vin1, 0.05); // güç sınırı: ortalama giriş akımı ≈ anahtar akımı sınırı
  // Giriş yoksa (< ≈ 0,3 V) çıkışa da akım yok: yumuşatmanın bıraktığı ~1 mA kapalı bir kaynaktan çekilip gerilimi binlerce volta itmesin
  const gate = step(vin - 0.3, 0.03);
  const src = gate * softmin(softmax(reg, pass, 0.002), Math.max(ilim, 0.01) + pass, 0.01);
  const iest = (Math.max(vo, 0) * src) / (vin1 * 0.9);
  const loss = P.vf * src + P.rl * iest * iest + P.ksw * Math.max(vo, vin1) * src;
  const iin = (Math.max(vo, 0) * src + loss) / vin1 + on * P.iq + (vin > 0 ? vin / 2e5 : 0);
  const Iout = -src + vo / P.rfb;
  return { iin, Iout, src, vin, vo, loss, ilim, limited: src > 0.97 * ilim && vset > vo + 0.1 };
}

/** Dört uçlu (IN+, IN−, OUT+, OUT−) dönüştürücü kalıbı */
function converter({ type, name, prefix = 'DC', desc, terminals, schema, defaults, model, warn, extra = {} }) {
  return {
    type,
    name,
    prefix,
    category: CAT,
    desc,
    terminals,
    nonlinear: true,
    defaults,
    schema,
    stamp(ctx, c, st, e) {
      const [inp, inm, outp, outm] = e.nodes;
      ctx.g(inm, outm, 1 / 0.005); // ortak toprak (kart üstü bakır)
      sNum(ctx, [inp, inm, outp], (v) => {
        const m = model(v, c);
        return [m.iin, -m.iin - m.Iout, m.Iout];
      });
    },
    report(c, st, S) {
      if (S.floating(0) || S.floating(1) || S.floating(2)) return { V: 0, I: 0, P: 0, vin: 0, vout: 0, iin: 0, iout: 0, pin: 0, pout: 0, eff: 0, mode: '', limited: false };
      const m = model([S.v(0), S.v(1), S.v(2)], c);
      const pin = m.vin * m.iin;
      const pout = Math.max(0, m.vo * m.src);
      return { V: m.vo, I: m.src, P: Math.max(0, pin - pout), vin: m.vin, vout: m.vo, iin: m.iin, iout: m.src, pin, pout, eff: pin > 1e-3 ? pout / pin : 0, mode: m.mode, limited: m.limited };
    },
    warn,
    ...extra,
  };
}

const PWR_TERMS = (dx, dz) => [
  { x: -dx, z: -dz, name: 'IN+' },
  { x: -dx, z: dz, name: 'IN−' },
  { x: dx, z: -dz, name: 'OUT+' },
  { x: dx, z: dz, name: 'OUT−' },
];

// XL6009E1: 5 – 32 V giriş (modül 3 V'tan çalışır), 4 A anahtar, 400 kHz, SS54 Schottky
export const XL6009 = { uvlo: 3.0, vf: 0.45, isw: 3.4, rl: 0.1, ksw: 0.004, iq: 0.004, rfb: 1e4 };
// XL4015E1: 8 – 36 V, 5 A anahtar, 180 kHz, SS54; CC için 0,05 Ω şönt + LM358
export const XL4015 = { uvlo: 4.5, dmax: 1, vdrop: 0.3, rdrop: 0.15, rl: 0.13, vf: 0.45, ksw: 0.003, iq: 0.012, imax: 5, rfb: 1e4 };
// MP1584EN: 4,5 – 28 V, 3 A, 1,5 MHz, 150 mΩ üst MOSFET, B340 Schottky
export const MP1584 = { uvlo: 3.0, dmax: 0.92, vdrop: 0.5, rdrop: 0.2, rl: 0.2, vf: 0.4, ksw: 0.008, iq: 0.0005, imax: 3.5, rfb: 2e4 };

const xl6009Model = (v, c) => boostModel(v, XL6009, Number(c.props.vout));
const xl4015Model = (v, c) => {
  const m = buckModel(v, XL4015, Number(c.props.vout), Number(c.props.iset));
  m.mode = m.src >= 0.97 * Math.min(Number(c.props.iset), XL4015.imax) ? 'CC' : 'CV';
  m.limited = m.mode === 'CC';
  return m;
};
const mp1584Model = (v, c) => {
  const m = buckModel(v, MP1584, Number(c.props.vout));
  m.limited = m.src >= 0.97 * MP1584.imax;
  return m;
};

const POWER = [
  converter({
    type: 'xl6009',
    name: 'DC-DC yükseltici (XL6009, 4 A)',
    desc: 'XL6009E1 entegreli güçlü yükseltici (boost): 3 – 32 V girişten ayarlı 5 – 35 V çıkış, 4 A anahtar akımı, 400 kHz, %90 – 94 verim. Çok turlu trimpotla ayarlanır. Çıkış girişten düşük ayarlanamaz: ayar girişin altındaysa çıkış ≈ giriş − 0,45 V olur (bobin + SS54 diyot). Giriş akımı ≈ Pçıkış / (η · Vgiriş).',
    terminals: PWR_TERMS(3.5, 1.5),
    defaults: () => ({ vout: 12 }),
    schema: [{ key: 'vout', label: 'Çıkış (trimpot)', kind: 'range', unit: 'V', min: 5, max: 35, step: 0.1 }],
    model: xl6009Model,
    warn(c, st, r) {
      if (r.vin > 32) return `${c.label}: giriş ${F(r.vin, 1)} V > 32 V sınırı!`;
      if (r.vout > 36) return `${c.label}: çıkış ${F(r.vout, 1)} V — çıkış kondansatörleri 35 V’luk.`;
      if (r.limited) return `${c.label}: 4 A anahtar akımı sınırında (giriş ${F(r.iin)} A) — çıkış ayarın altına düştü; yük çok büyük ya da yükseltme oranı çok yüksek.`;
      if (r.vin > 0.5 && r.vin < 3) return `${c.label}: giriş ${F(r.vin, 1)} V — XL6009 modülü en az ≈ 3 V ister (anahtarlama yok).`;
      if (r.vin > 3 && c.props.vout < r.vin - 0.3) return `${c.label}: yükseltici düşüremez — ayar (${F(Number(c.props.vout), 1)} V) girişten düşük; çıkış ≈ giriş − 0,45 V.`;
      if (r.P > 3) return `${c.label}: ${F(r.P, 1)} W kayıp — XL6009 ve diyot çok ısınır, soğutucu gerekir.`;
      return null;
    },
  }),
  converter({
    type: 'xl4015',
    name: 'DC-DC düşürücü (XL4015, 5 A CC/CV)',
    desc: 'XL4015E1 entegreli 5 A düşürücü (buck): 8 – 36 V girişten 1,25 – 32 V çıkış. İki trimpot: CV (gerilim) ve CC (akım sınırı, 0 – 5 A). Yük ayarlı akımdan fazlasını isterse çıkış gerilimi düşer ve akım sabit kalır (CC): Li-ion şarjı ve LED sürmek için idealdir. Kırmızı LED: akım sınırında / şarj ediyor; mavi LED: akım CC ayarının %10’undan az (dolu).',
    terminals: PWR_TERMS(4.5, 1.5),
    defaults: () => ({ vout: 5, iset: 3 }),
    schema: [
      { key: 'vout', label: 'Gerilim (CV trimpotu)', kind: 'range', unit: 'V', min: 1.25, max: 32, step: 0.05 },
      { key: 'iset', label: 'Akım sınırı (CC trimpotu)', kind: 'range', unit: 'A', min: 0.1, max: 5, step: 0.05 },
    ],
    model: xl4015Model,
    warn(c, st, r) {
      if (r.vin > 36) return `${c.label}: giriş ${F(r.vin, 1)} V > 36 V sınırı! (kondansatörler 35 V’luk)`;
      if (r.vin > 0.5 && r.vin < 8) return `${c.label}: giriş ${F(r.vin, 1)} V — XL4015 en az 8 V ister; altında çıkış kararsız ya da yok.`;
      if (r.vin >= 8 && r.vout < Number(c.props.vout) - 0.3 && r.mode !== 'CC') return `${c.label}: giriş (${F(r.vin, 1)} V) çıkış ayarına (${F(Number(c.props.vout), 1)} V) çok yakın — düşürücü yükseltemez, çıkış düştü.`;
      if (r.iout > 4.5 || r.P > 4) return `${c.label}: ${F(r.iout)} A / ${F(r.P, 1)} W kayıp — 4,5 A üstünde ek soğutucu ve fan gerekir.`;
      return null;
    },
  }),
  converter({
    type: 'mp1584',
    name: 'Mini DC-DC düşürücü (MP1584, 3 A)',
    desc: 'MP1584EN entegreli küçük (22 × 17 mm) düşürücü: 4,5 – 28 V girişten 0,8 – 20 V çıkış, 3 A, 1,5 MHz, ≈ %90 verim. Drone, RC ve gömülü projelerde 12 V → 5 V / 3,3 V için. Trimpotla ayarlanır; çıkış en çok ≈ %92 · Vgiriş − 0,5 V olabilir.',
    terminals: PWR_TERMS(1.5, 1),
    defaults: () => ({ vout: 5 }),
    schema: [{ key: 'vout', label: 'Çıkış (trimpot)', kind: 'range', unit: 'V', min: 0.8, max: 20, step: 0.05 }],
    model: mp1584Model,
    warn(c, st, r) {
      if (r.vin > 28) return `${c.label}: giriş ${F(r.vin, 1)} V > 28 V — MP1584 (mutlak 30 V) bozulabilir!`;
      if (r.vin > 0.5 && r.vin < 4.5) return `${c.label}: giriş ${F(r.vin, 1)} V — MP1584 en az 4,5 V ister.`;
      if (r.limited) return `${c.label}: ≈ 3,5 A akım sınırında — çıkış düştü (en çok 3 A sürekli).`;
      if (r.vin >= 4.5 && r.vout < Number(c.props.vout) - 0.3) return `${c.label}: giriş (${F(r.vin, 1)} V) bu çıkış için yetersiz — en az ≈ Vout + 1 V gerekir.`;
      if (r.P > 1.5) return `${c.label}: ${F(r.P, 1)} W kayıp — bu küçük kart soğutucusuz ≈ 1,5 W’ı aşınca çok ısınır.`;
      return null;
    },
  }),
];

// ---------------------------------------------------------------- 2S / 3S BMS (DW01 / HY2120 benzeri koruma + çift MOSFET)

export const BMS = { ovp: 4.25, ovr: 4.15, uvp: 2.8, uvr: 3.0, ron: 0.02 };
const bmsNames = (c) => (Number(c.props.cells) === 3 ? ['B−', 'B1', 'B2', 'B+', 'P−', 'P+'] : ['B−', 'BM', 'B+', 'P−', 'P+']);
function bmsTerms(c) {
  const n = bmsNames(c);
  const cells = n.length - 3;
  return n.map((name, i) => (i <= cells ? { x: -3 + i, z: 1, name } : { x: i === cells + 1 ? 2 : 3, z: 1, name }));
}
/** P− → B− yolunun akımı (deşarj yönü +). dsg/chg: MOSFET'ler iletimde mi */
function bmsPath(d, st) {
  const dsg = !(st.uvp || st.ocp);
  const chg = !st.ovp;
  let i;
  if (dsg && chg) i = d / BMS.ron;
  else if (dsg) i = sdiode(d, 0.6, 0.03); // şarj FET'i kapalı: yalnız deşarj (gövde diyotu)
  else if (chg) i = -sdiode(-d, 0.6, 0.03); // deşarj FET'i kapalı: yalnız şarj
  else i = 0;
  return i + d / 5e5; // P− algılama direnci
}
function bmsIdx(c) {
  const cells = Number(c.props.cells) === 3 ? 3 : 2;
  return { cells, bm: 0, bp: cells, pm: cells + 1, pp: cells + 2 };
}

const BMS_PART = {
  type: 'bms',
  name: 'Li-ion BMS koruma kartı (2S / 3S)',
  prefix: 'BMS',
  category: CAT,
  desc: 'Seri Li-ion hücreleri korur: her hücreyi ayrı izler; bir hücre ≈ 4,25 V’u aşınca şarjı, ≈ 2,8 V’un altına inince deşarjı keser, aşırı akım / kısa devrede çıkışı kapatır. Hücreler B−, BM (2S) ya da B1/B2 (3S) ve B+ uçlarına; yük ve şarj cihazı P+ / P− uçlarına bağlanır (P+ = B+, kart yalnız eksi hattı anahtarlar). Aşırı akımdan sonra çıkış, yük sökülünce kendiliğinden açılır.',
  terminals: bmsTerms,
  nonlinear: true,
  defaults: () => ({ cells: 2, iocp: 10 }),
  schema: [
    { key: 'cells', label: 'Hücre sayısı', kind: 'select', rebuild: true, options: [[2, '2S (7,4 V, HX-2S)'], [3, '3S (11,1 V, HX-3S)']] },
    { key: 'iocp', label: 'Aşırı akım koruması', kind: 'select', options: [[5, '≈ 5 A'], [10, '≈ 10 A'], [20, '≈ 20 A'], [40, '≈ 40 A']] },
  ],
  initState: () => ({ ovp: false, uvp: false, ocp: false }),
  stamp(ctx, c, st, e) {
    const k = bmsIdx(c);
    const n = e.nodes;
    ctx.g(n[k.pp], n[k.bp], 1 / 0.002); // P+ ile B+ aynı bakır
    for (let i = 0; i < k.cells; i++) ctx.g(n[i], n[i + 1], 1 / 2e6); // hücre izleme (µA)
    sNum(ctx, [n[k.pm], n[k.bm]], (v) => {
      const i = bmsPath(v[0] - v[1], st);
      return [i, -i];
    });
  },
  report(c, st, S) {
    const k = bmsIdx(c);
    const cells = [];
    for (let i = 0; i < k.cells; i++) cells.push(S.floating(i) || S.floating(i + 1) ? 0 : S.v(i + 1) - S.v(i));
    const d = S.floating(k.pm) ? 0 : S.v(k.pm) - S.v(k.bm);
    const I = S.floating(k.pm) ? 0 : bmsPath(d, st);
    const pack = S.v(k.bp) - S.v(k.bm);
    const state = st.ocp ? 'ocp' : st.uvp ? 'uvp' : st.ovp ? 'ovp' : 'ok';
    return { V: pack, I, P: Math.abs(d * I), cells, pm: d, pack, state, out: S.v(k.pp) - S.v(k.pm) };
  },
  check(c, st, r, S, env) {
    if (!r || r.cells.some((x) => x <= 0.3)) return false; // hücre bağlı değil
    const hi = Math.max(...r.cells);
    const lo = Math.min(...r.cells);
    const lbl = c.label;
    let ch = false;
    const set = (key, val, msg) => {
      if (st[key] === val) return;
      st[key] = val;
      ch = true;
      if (msg) env.events.push(msg);
    };
    if (!st.ovp && hi > BMS.ovp) set('ovp', true, `${lbl}: hücre ${F(hi)} V > 4,25 V — şarj kesildi (aşırı şarj koruması).`);
    else if (st.ovp && hi < BMS.ovr) set('ovp', false, `${lbl}: hücreler 4,15 V altına indi — şarj yeniden açık.`);
    const loadGone = r.pm < 0.5; // P− algılama direnciyle B−'ye çekildi: yük sökülmüş ya da şarj cihazı bağlı
    if (!st.uvp && lo < BMS.uvp) set('uvp', true, `${lbl}: hücre ${F(lo)} V < 2,8 V — deşarj kesildi (aşırı deşarj koruması). Şarj cihazı bağlanınca açılır.`);
    else if (st.uvp && lo > BMS.uvr && loadGone) set('uvp', false, `${lbl}: hücreler 3,0 V’un üstüne çıktı — çıkış açıldı.`);
    if (!st.ocp && r.I > Number(c.props.iocp)) set('ocp', true, `${lbl}: ${F(r.I, 1)} A > ${c.props.iocp} A — aşırı akım / kısa devre, çıkış kapandı. Yükü söküp yeniden bağla.`);
    else if (st.ocp && loadGone) set('ocp', false, `${lbl}: yük söküldü — aşırı akım koruması sıfırlandı.`);
    return ch;
  },
  warn(c, st, r) {
    if (!r?.cells) return null;
    const hi = Math.max(...r.cells);
    if (r.cells.some((x) => x <= 0.3) && r.pack > 1) return `${c.label}: bir hücre ucu (${bmsNames(c).slice(1, -3).join('/')}) bağlı değil — kart hücreleri tek tek izleyemez, çıkış güvenilmez.`;
    if (hi > 4.35) return `${c.label}: hücre ${F(hi)} V — Li-ion için tehlikeli aşırı şarj!`;
    if (st.ocp) return `${c.label}: aşırı akım koruması devrede — çıkış kapalı.`;
    if (st.uvp) return `${c.label}: aşırı deşarj koruması devrede — hücreleri şarj et.`;
    if (st.ovp) return `${c.label}: aşırı şarj koruması devrede — şarj akımı kesik.`;
    const lo = Math.min(...r.cells);
    if (hi - lo > 0.15 && lo > 0.3) return `${c.label}: hücreler arası fark ${F(hi - lo)} V — dengesiz paket; bu kartta dengeleme (balans) yok, hücreleri tek tek şarj et.`;
    return null;
  },
};

// ---------------------------------------------------------------- MB102 breadboard güç modülü

/** AMS1117 doğrusal regülatör: çıkışa verilen akım (diyot + düşüm dahil) */
function ams(vin, vo, vset, vpre = 0) {
  const cv = (vset - vo) / 0.02;
  const drop = (vin - vpre - 1.05 - vo) / 0.35; // düşüm ≈ 1,05 V + 0,35 Ω · I (≈ 1,3 V @ 0,8 A)
  return softmin(softplus(softmin(cv, drop, 0.02), 0.002), 1.1, 0.01); // akım sınırı ≈ 1,1 A
}
const MB_DIODE = 0.85; // M7 (1N4007) ters kutup koruma diyotu

const MB102 = {
  type: 'mb102',
  name: 'Breadboard güç modülü (MB102)',
  prefix: 'PS',
  category: 'Kaynaklar',
  desc: 'Breadboard’un iki güç rayına takılır. DC jak (6,5 – 12 V adaptör) → koruma diyotu → AMS1117-5.0 → 5 V; 5 V’tan AMS1117-3.3 → 3,3 V. Her rayın atlama teli (jumper) 5 V, 3,3 V ya da kapalı seçer. USB girişi regülatörü atlar (5 V doğrudan). Doğrusal regülatör olduğu için en çok ≈ 700 mA; 12 V girişte 5 V çekmek AMS1117’yi hızla ısıtır.',
  terminals: [
    { x: 1, z: -4.25, name: 'A−' },
    { x: 1, z: -3.75, name: 'A+' },
    { x: 1, z: 3.75, name: 'B+' },
    { x: 1, z: 4.25, name: 'B−' },
  ],
  nonlinear: true,
  branches: () => 1,
  internalNodes: () => 3,
  sourceNeg: 0,
  source: (c) => (c.props.on ? 5 : 0),
  defaults: () => ({ input: 9, railA: 5, railB: 3.3, on: true }),
  schema: [
    { key: 'input', label: 'Giriş', kind: 'select', options: [[0, 'USB (5 V, bilgisayar)'], [6.5, '6,5 V adaptör'], [9, '9 V adaptör'], [12, '12 V adaptör']] },
    { key: 'railA', label: 'Üst ray (jumper)', kind: 'select', options: [[5, '5 V'], [3.3, '3,3 V'], [0, 'Kapalı']] },
    { key: 'railB', label: 'Alt ray (jumper)', kind: 'select', options: [[5, '5 V'], [3.3, '3,3 V'], [0, 'Kapalı']] },
    { key: 'on', label: 'Güç düğmesi', kind: 'toggle', on: '⏻ Kapat', off: '⏻ Aç' },
  ],
  stamp(ctx, c, st, e) {
    const [am0, ap, bp, bm] = e.nodes;
    const [na, n5, n33] = e.internal;
    // toprak referansı: A− yoksa B− (kartta ikisi birleşik); ikisi de boşsa genel toprak
    const am = am0 >= -1 ? am0 : bm >= -1 ? bm : -1;
    if (am0 >= -1 && bm >= -1) ctx.g(am0, bm, 1 / 0.005);
    const usb = Number(c.props.input) === 0;
    ctx.vsrc(e.branches[0], na, am, usb ? 5 : Number(c.props.input));
    ctx.g(na, am, 1e-6);
    ctx.g(n5, am, 1 / 1500); // güç LED'i (≈ 2 mA) + bölücüler
    ctx.g(n33, am, 1 / 1e5);
    if (c.props.on) {
      if (usb) ctx.g(na, n5, 1 / 0.3); // USB kablosu + çok amaçlı sigorta
      else
        sNum(ctx, [na, am, n5], (v) => {
          const i = ams(v[0] - v[1], v[2] - v[1], 5, MB_DIODE);
          const iq = 0.005 * step(v[0] - v[1] - 2, 0.2);
          return [i + iq, -iq, -i];
        });
      sNum(ctx, [n5, am, n33], (v) => {
        const i = ams(v[0] - v[1], v[2] - v[1], 3.3);
        const iq = 0.005 * step(v[0] - v[1] - 2, 0.2);
        return [i + iq, -iq, -i];
      });
    }
    const rail = (sel, node) => {
      if (Number(sel) === 5) ctx.g(node, n5, 1 / 0.03);
      else if (Number(sel) === 3.3) ctx.g(node, n33, 1 / 0.03);
    };
    rail(c.props.railA, ap);
    rail(c.props.railB, bp);
  },
  report(c, st, S) {
    const gnd = !S.floating(0) ? S.v(0) : !S.floating(3) ? S.v(3) : 0;
    const vin = S.int(0) - gnd;
    const v5 = S.int(1) - gnd;
    const v33 = S.int(2) - gnd;
    const iin = Math.max(0, -S.br(0));
    const usb = Number(c.props.input) === 0;
    const i33 = c.props.on ? ams(v5, v33, 3.3) : 0;
    const i5 = Math.max(0, iin - 0.007);
    const p5 = usb ? 0 : Math.max(0, (vin - MB_DIODE - v5) * i5);
    const p33 = Math.max(0, (v5 - v33) * i33);
    return { V: S.v(1) - gnd, I: iin, output: iin, P: p5 + p33 + MB_DIODE * (usb ? 0 : i5), vA: S.v(1) - gnd, vB: S.v(2) - gnd, v5, v33, vin, iin, i33, p5, p33, on: !!c.props.on };
  },
  warn(c, st, r) {
    if (!c.props.on) return null;
    const usb = Number(c.props.input) === 0;
    if (usb && r.iin > 0.5) return `${c.label}: USB’den ${F(r.iin)} A — bilgisayar USB portu ≈ 0,5 A verir, port kapanabilir.`;
    if (r.p5 > 1) return `${c.label}: AMS1117-5.0 ${F(r.p5, 1)} W harcıyor — SOT-223 soğutucusuz ≈ 1 W’ta çok ısınır (ısıl kapatma). Daha düşük giriş gerilimi kullan.`;
    if (r.iin > 0.7) return `${c.label}: ${F(r.iin)} A — MB102 en çok ≈ 700 mA verebilir.`;
    if (!usb && r.v5 < 4.75 && r.v5 > 0.5) return `${c.label}: 5 V rayı ${F(r.v5)} V — giriş yetersiz: diyot (≈ 0,85 V) + AMS1117 düşümü (≈ 1,1 V) için en az ≈ 7 V adaptör gerekir.`;
    if (r.p33 > 0.8) return `${c.label}: AMS1117-3.3 ${F(r.p33, 1)} W harcıyor — 3,3 V rayından çok akım çekiliyor.`;
    return null;
  },
};

// ---------------------------------------------------------------- CN3791 MPPT güneş şarj modülü

export const CN = { vreg: 4.2, pre: 0.665, preK: 0.175, term: 0.16, rech: 4.05 };
/** [PV+, PV−, BAT+] düğümleri için akımlar ve çalışma kipi */
export function cnModel(v, c, st) {
  const vin = v[0] - v[1];
  const vb = v[2] - v[1];
  const icc = Number(c.props.icc);
  const vm = Number(c.props.vmppt);
  const on = step(vin - 4.4, 0.05) * step(vin - vb - 0.2, 0.03);
  const iset = icc * (CN.preK + (1 - CN.preK) * step(vb - CN.pre * CN.vreg, 0.02)); // ön şarj (< 2,8 V)
  const icv = softplus((CN.vreg - vb) / 0.04, 0.005);
  const impp = softplus(vin - vm, 0.02) * 25; // giriş Vmppt'nin altına inmesin diye akım kısılır
  let i = on * softmin(softmin(iset, icv, 0.005), impp, 0.005);
  if (st?.done) i = 0;
  const vin1 = Math.max(vin, 0.5);
  const d = clamp(vb / vin1, 0, 1);
  const loss = 0.12 * i * i + 0.4 * i * (1 - d) + 0.01 * vin1 * i;
  const iin = (Math.max(vb, 0) * i + loss) / vin1 + on * 0.0035 + (vin > 0 ? vin / 1e6 : 0);
  const ib = vb > 0 ? vb / 2e6 : 0; // pilden geri kaçak (µA)
  let mode = 'off';
  if (on > 0.5) {
    if (st?.done) mode = 'done';
    else if (impp < Math.min(iset, icv) * 0.98) mode = 'mppt';
    else if (icv < iset * 0.98) mode = 'cv';
    else mode = vb < CN.pre * CN.vreg ? 'pre' : 'cc';
  }
  return { vin, vb, i, iin, ib, mode };
}

const CN3791_PART = {
  type: 'cn3791',
  name: 'MPPT güneş şarj modülü (CN3791, 1S Li-ion)',
  prefix: 'CH',
  category: CAT,
  desc: 'Güneş panelinden tek hücre Li-ion / LiPo şarj eder (4,2 V). Düşürücü (buck) yapıda: sabit akım (2 A) → 4,2 V sabit gerilim; akım %16’ya inince şarj biter (yeşil DONE). MPPT: panel gerilimini sürüme göre ayarlı noktada (6 / 9 / 12 / 18 V) tutar, güneş zayıfsa şarj akımını kısarak panelin çökmesini önler. Pil 2,8 V altındaysa ön şarj (%17,5).',
  terminals: [
    { x: -2.5, z: -0.5, name: 'PV+' },
    { x: -2.5, z: 0.5, name: 'PV−' },
    { x: 2.5, z: -0.5, name: 'BAT+' },
    { x: 2.5, z: 0.5, name: 'BAT−' },
  ],
  nonlinear: true,
  defaults: () => ({ vmppt: 9, icc: 2 }),
  schema: [
    { key: 'vmppt', label: 'MPPT gerilimi (sürüm)', kind: 'select', options: [[6, '6 V sürüm (≈ 7 V Voc panel)'], [9, '9 V sürüm (≈ 11 – 12 V Voc panel)'], [12, '12 V sürüm (≈ 15 V Voc panel)'], [18, '18 V sürüm (≈ 22 V Voc panel)']] },
    { key: 'icc', label: 'Şarj akımı (RCS)', kind: 'select', options: [[0.5, '0,5 A (0,24 Ω)'], [1, '1 A (0,12 Ω)'], [2, '2 A (0,06 Ω)'], [3, '3 A (0,04 Ω)']] },
  ],
  initState: () => ({ done: false }),
  stamp(ctx, c, st, e) {
    const [pp, pm, bp, bm] = e.nodes;
    ctx.g(pm, bm, 1 / 0.005);
    sNum(ctx, [pp, pm, bp], (v) => {
      const m = cnModel(v, c, st);
      return [m.iin, -m.iin + m.i - m.ib, -m.i + m.ib];
    });
  },
  report(c, st, S) {
    const m = cnModel([S.v(0), S.v(1), S.v(2)], c, st);
    const pin = m.vin * m.iin;
    const pout = m.vb * m.i;
    return { V: m.vb, I: m.i, P: Math.max(0, pin - pout), vin: m.vin, vbat: m.vb, ich: m.i, iin: m.iin, pin, pout, mode: m.mode, chrg: ['pre', 'cc', 'cv', 'mppt'].includes(m.mode) && m.i > 0.01, done: m.mode === 'done' };
  },
  check(c, st, r, S, env) {
    if (!r) return false;
    if (!st.done && (r.mode === 'cv' || r.mode === 'cc') && r.vbat > 4.1 && r.ich < CN.term * Number(c.props.icc)) {
      st.done = true;
      env.events.push(`${c.label}: şarj tamamlandı (akım %16’nın altına indi) — DONE LED’i yandı.`);
      return true;
    }
    if (st.done && r.vbat < CN.rech) {
      st.done = false;
      return true;
    }
    return false;
  },
  warn(c, st, r) {
    if (r.vin > 28) return `${c.label}: panel gerilimi ${F(r.vin, 1)} V > 28 V — CN3791 bozulur!`;
    if (r.vbat > 4.3) return `${c.label}: pil ucu ${F(r.vbat)} V — bu modül yalnız tek hücre (4,2 V) içindir.`;
    if (r.mode === 'mppt' && r.ich < 0.05 && r.vin > 1) return `${c.label}: panel (${F(r.vin, 1)} V) MPPT noktasına (${c.props.vmppt} V) ulaşamıyor — modül sürümü panelden yüksek ya da ışık çok az.`;
    if (r.P > 1.5) return `${c.label}: ${F(r.P, 1)} W kayıp — modül çok ısınır.`;
    return null;
  },
};

// ---------------------------------------------------------------- 3 haneli panel voltmetre (0,56", 3 telli)

/** Göstergedeki metin: 0,00 – 9,99 / 10,0 – 99,9 / 100 */
export function voltDigits(v) {
  if (!(v >= 0)) v = 0;
  if (v > 100.5) return '---';
  if (v < 9.995) return v.toFixed(2);
  if (v < 99.95) return v.toFixed(1);
  return '100';
}

const PANELVOLT = {
  type: 'panelvolt',
  name: 'Panel voltmetre (3 haneli, 0 – 100 V)',
  prefix: 'VM',
  category: 'Ölçü',
  desc: '0,56" kırmızı LED göstergeli dijital panel voltmetre, 3 telli: kırmızı tel besleme (4,5 – 30 V), siyah ortak toprak, sarı tel ölçülen gerilim (0 – 100 V). Besleme ile ölçüm ayrı olduğu için 0 V’a kadar okur. Gösterge otomatik ondalık: 0,00 – 9,99 / 10,0 – 99,9 V. Doğruluk ≈ ±%1 ± 1 hane.',
  terminals: row(['V+', 'GND', 'ÖLÇ']),
  nonlinear: true,
  prunable: true,
  defaults: () => ({}),
  stamp(ctx, c, st, e) {
    const [vp, gnd, meas] = e.nodes;
    sNum(ctx, [vp, gnd], (v) => {
      const i = 0.016 * step(v[0] - v[1] - 3.2, 0.15) + (v[0] - v[1]) / 1e5;
      return [i, -i];
    });
    ctx.g(meas, gnd, 1 / 1e5); // ölçüm girişi ≈ 100 kΩ
  },
  report(c, st, S) {
    const V = power(S, 0, 1);
    const vm = S.floating(2) || S.floating(1) ? 0 : S.v(2) - S.v(1);
    const on = V >= 4;
    return { V, I: on ? 0.016 : 0, P: 0, vmeas: vm, on, text: on ? voltDigits(vm) : '' };
  },
  warn(c, st, r) {
    if (r.V > 30) return `${c.label}: besleme (kırmızı tel) ${F(r.V, 1)} V > 30 V — gösterge bozulur!`;
    if (r.vmeas > 100) return `${c.label}: ölçülen ${F(r.vmeas, 1)} V — 100 V aralığının dışında.`;
    if (r.vmeas < -0.2) return `${c.label}: ölçüm ucu ters (${F(r.vmeas, 1)} V) — gösterge 0 gösterir.`;
    if (r.V > 0.5 && r.V < 4) return `${c.label}: besleme ${F(r.V, 1)} V — gösterge en az ≈ 4,5 V ister (sönük / kapalı).`;
    return null;
  },
};

POWER.push(BMS_PART, MB102, CN3791_PART, PANELVOLT);

// ======================================================================== HABERLEŞME MODÜLLERİ

const DEFS = new Map(); // tür → tanım (UART / veriyolu yönlendirmesi)
/** Simülasyondaki parça durumu (yoksa initState ile oluşturur) */
export function stOf(sim, c) {
  let st = sim.states.get(c.id);
  if (!st) {
    const d = DEFS.get(c.type);
    st = d?.initState ? d.initState(c) : {};
    sim.states.set(c.id, st);
  }
  return st;
}
/** Son çözümde modülün besleme gerilimi */
export const supplyOf = (sim, c) => sim?.result?.comp.get(c.id)?.V ?? 0;
/** Modül ucunun lojik seviyesi: kart sürüyorsa o, değilse gerilim eşikleri; bağlı değilse null */
export const pinLevel = (sim, c, t, vcc = 5) => inputOf(sim, c, t, vcc).level;
const netOf = (sim, c, t) => {
  const n = sim.netOfTerm(c, t);
  return n == null || n < -1 ? null : n;
};

const GARB = ['⸮', 'ÿ', 'þ', '�', 'x', 'ø', '~', 'Ã', '€', '¿'];
/** Baud hızı uyuşmayan / ters bağlı hatta okunan çöp karakterler */
export function garble(text) {
  let o = '';
  for (const ch of String(text)) o += ch === '\n' ? '\n' : GARB[(ch.charCodeAt(0) * 7 + 3) % GARB.length];
  return o;
}

/** Modülün t ucunun ağındaki kart pinlerine (ve UART girişli modüllere) seri veri iletir. */
export function uartToNet(sim, from, t, text, baud) {
  const net = netOf(sim, from, t);
  if (net == null) return 0;
  let n = 0;
  for (const d of sim.boardPinsOnNet(net)) {
    if (!d.st) continue;
    const bb = d.st.uartBaud?.get(d.g);
    const s = bb && baud && bb !== baud ? garble(text) : text;
    if (d.spec.family === 'arduino' && d.g === 0) d.st.rx = ((d.st.rx || '') + s).slice(-4000);
    if (!d.st.uartRx) d.st.uartRx = new Map();
    d.st.uartRx.set(d.g, ((d.st.uartRx.get(d.g) || '') + s).slice(-4000));
    n++;
  }
  return n + uartToModules(sim, net, text, from, baud, sim.time);
}

/** Ağdaki (net) UART girişi olan r5e modüllerine veri: def.uartIn(c, st, text, sim, now, baud) */
export function uartToModules(sim, net, text, from, baud, now) {
  if (net == null || net < -1) return 0;
  let n = 0;
  for (const m of sim.circuit.components) {
    if (m === from) continue;
    const def = DEFS.get(m.type);
    if (!def?.uart || def.uart.rx == null || netOf(sim, m, def.uart.rx) !== net) continue;
    const mb = def.uart.baud ? def.uart.baud(m) : null;
    const s = mb && baud && mb !== baud ? garble(text) : text;
    def.uartIn(m, stOf(sim, m), s, sim, now ?? sim.time, baud || mb);
    n++;
  }
  return n;
}

/** Gönderim kuyruğu: at zamanında t ucundan (varsayılan uart.tx) yayımlanır */
function later(st, at, text, t = null, baud = null) {
  const q = (st.txq ||= []);
  const last = q[q.length - 1];
  // art arda gelen parçalar (print + println) tek blok halinde ulaşsın: 20 ms içindekiler birleşir
  if (last && last.t === t && last.baud === baud && at >= last.at - 1e-9 && at - last.at < 0.02) {
    last.text += text;
    last.at = at;
    return;
  }
  let i = q.length;
  while (i > 0 && q[i - 1].at > at) i--;
  q.splice(i, 0, { at, text, t, baud });
}

/** UART modülü kalıbı: tick kuyruğu boşaltır */
function uartPart(def) {
  const inner = def.tick;
  return {
    dynamic: true,
    prunable: true,
    ...def,
    tick(c, st, sim, t) {
      if (inner) inner(c, st, sim, t);
      while (st.txq?.length && st.txq[0].at <= t) {
        const it = st.txq.shift();
        const tt = it.t ?? def.uart.tx;
        st.txCount = (st.txCount || 0) + it.text.length;
        uartToNet(sim, c, tt, it.text, it.baud ?? (def.uart.baud ? def.uart.baud(c) : null));
      }
    },
  };
}
/** Satır günlüğü (telefon / PC paneli gibi) */
function logIn(st, text, dir = 'in') {
  if (!st.log) st.log = [];
  st.part = (st.part || '') + text;
  const parts = st.part.split('\n');
  st.part = parts.pop();
  for (const p of parts) st.log.push({ dir, text: p.replace(/\r$/, '') });
  if (st.log.length > 200) st.log.splice(0, st.log.length - 200);
}
const charTime = (n, baud) => (n * 10) / (baud || 9600);
const BAUDS = [1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200];

// ---------------------------------------------------------------- USB-TTL dönüştürücü (CH340G / CP2102)

const USBTTL = uartPart({
  type: 'usbttl',
  name: 'USB-TTL seri dönüştürücü (CH340G / CP2102)',
  prefix: 'U',
  category: CAT,
  desc: 'Bilgisayarın USB’sini 3,3 / 5 V lojik seviyeli seri porta (UART) çevirir: TXD → kartın / modülün RX’ine, RXD ← TX’ine (çapraz). VCC ucundan USB’nin 5 V’u (ya da jumper ile 3,3 V) verilir. Seçince açılan “Gönder” alanından bilgisayar terminali gibi veri yolla; gelen satırlar raporda görünür. DTR, Arduino Pro Mini gibi kartları programlarken otomatik reset için kullanılır.',
  terminals: row(['DTR', 'RXD', 'TXD', 'VCC', 'CTS', 'GND']),
  uart: { rx: 1, tx: 2, baud: (c) => Number(c.props.baud) },
  branches: () => 1,
  internalNodes: () => 1,
  sourceNeg: 5,
  source: (c) => Number(c.props.vio),
  defaults: () => ({ chip: 'ch340g', vio: 5, baud: 9600, text: 'merhaba', ending: 'nl' }),
  schema: [
    { key: 'chip', label: 'Dönüştürücü entegresi', kind: 'select', options: [['ch340g', 'CH340G (12 MHz kristalli)'], ['cp2102', 'CP2102 (kristalsiz)']] },
    { key: 'vio', label: 'Lojik / VCC (jumper)', kind: 'select', options: [[5, '5 V'], [3.3, '3,3 V']] },
    { key: 'baud', label: 'Terminal baud hızı', kind: 'select', options: BAUDS.map((b) => [b, `${b}`]) },
    { key: 'ending', label: 'Satır sonu', kind: 'select', options: [['nl', 'Yeni satır (\\n)'], ['crlf', 'CR + LF (\\r\\n)'], ['none', 'Yok']] },
    { key: 'text', label: 'Bilgisayardan gönderilecek', kind: 'text', placeholder: 'ör. LED1 ON' },
    { kind: 'action', label: '📤 Gönder (TXD)', action: 'send' },
  ],
  initState: () => ({ log: [], txq: [] }),
  actions: {
    send(c, st) {
      if (!st) return;
      const end = c.props.ending === 'crlf' ? '\r\n' : c.props.ending === 'none' ? '' : '\n';
      const text = String(c.props.text ?? '');
      later(st, 0, text + end);
      (st.log ||= []).push({ dir: 'out', text });
    },
  },
  uartIn(c, st, text) {
    if (!st.on) return;
    logIn(st, text);
    st.rxCount = (st.rxCount || 0) + text.length;
  },
  stamp(ctx, c, st, e) {
    const [dtr, rxd, txd, vcc, cts, gnd] = e.nodes;
    const n = e.internal[0];
    const vio = Number(c.props.vio) === 3.3 ? 3.3 : 5;
    ctx.vsrc(e.branches[0], n, gnd, vio);
    ctx.g(n, vcc, 1 / 0.3); // USB + PTC sigorta (≈ 0,3 Ω)
    ctx.g(txd, n, 1 / 1000); // boşta HIGH (1 kΩ seri dirençli çıkış)
    ctx.g(dtr, n, 1 / 1000);
    ctx.g(rxd, n, 1 / 47000); // giriş zayıf pull-up
    ctx.g(cts, n, 1 / 47000);
    ctx.g(n, gnd, 1 / (vio / 0.015)); // dönüştürücü + LED ≈ 15 mA
  },
  report(c, st, S) {
    st.on = true;
    const out = Math.max(0, -S.br(0));
    const V = S.v(3) - S.v(5);
    const rx = S.floating(1) ? null : S.v(1) - S.v(5);
    return { V, I: out, output: out, P: 0, rxv: rx, last: st.log?.filter((l) => l.dir === 'in').slice(-1)[0]?.text ?? '', rx: st.rxCount || 0, tx: st.txCount || 0 };
  },
  warn(c, st, r) {
    const vio = Number(c.props.vio);
    if (r.I > 0.5) return `${c.label}: VCC ucundan ${F(r.I)} A — USB portu ≈ 0,5 A verir (PTC sigorta açar).`;
    if (vio === 3.3 && r.rxv > 3.8 && c.props.chip === 'ch340g') return `${c.label}: RXD’de ${F(r.rxv, 1)} V — 3,3 V jumper’ında 5 V’luk TX bağlama; jumper’ı 5 V’a al.`;
    return null;
  },
});

// ---------------------------------------------------------------- MAX485 RS-485 modülü

const RS = { RO: 0, RE: 1, DE: 2, DI: 3, VCC: 4, B: 5, A: 6, GND: 7 };
/** DI'ya gelen veri: DE HIGH ise A/B hattına; aynı hattaki (RE LOW) bütün alıcıların RO ucuna */
export function rs485Send(sim, c, text, now, baud) {
  const st = stOf(sim, c);
  if (supplyOf(sim, c) < 4) return 0;
  if (pinLevel(sim, c, RS.DE) !== 1) {
    st.lost = (st.lost || 0) + text.length;
    return 0;
  }
  st.sent = (st.sent || 0) + text.length;
  const a0 = netOf(sim, c, RS.A);
  const b0 = netOf(sim, c, RS.B);
  if (a0 == null || b0 == null) return 0;
  let n = 0;
  for (const m of sim.circuit.components) {
    if (m.type !== 'max485' || supplyOf(sim, m) < 4) continue;
    const a = netOf(sim, m, RS.A);
    const b = netOf(sim, m, RS.B);
    let s;
    if (a === a0 && b === b0) s = text;
    else if (a === b0 && b === a0) {
      s = garble(text); // A/B ters: bitler tersine döner
      stOf(sim, m).swapped = true;
    } else continue;
    if (pinLevel(sim, m, RS.RE) !== 0) continue; // alıcı kapalı
    const ms = stOf(sim, m);
    ms.got = (ms.got || 0) + s.length;
    later(ms, now + charTime(text.length, baud), s, RS.RO, baud);
    n++;
  }
  return n;
}

const MAX485 = uartPart({
  type: 'max485',
  name: 'RS-485 modülü (MAX485)',
  prefix: 'U',
  category: CAT,
  desc: 'UART’ı diferansiyel RS-485 hattına çevirir: iki tel (A, B) üzerinden 1200 m’ye kadar, 32 cihaza kadar yarı çift yönlü (half-duplex) haberleşme. DE HIGH iken DI’daki veri A/B’ye sürülür; RE LOW iken hattaki veri RO’dan okunur. DE ile RE genelde birleştirilip tek pinle sürülür (HIGH = gönder, LOW = dinle). Kartta 120 Ω sonlandırma direnci vardır; A’yı A’ya, B’yi B’ye bağla (ters bağlantı çöp veri verir). 5 V entegre.',
  terminals: [
    { x: -4, z: -1, name: 'RO' },
    { x: -4, z: -0.5, name: 'RE' },
    { x: -4, z: 0, name: 'DE' },
    { x: -4, z: 0.5, name: 'DI' },
    { x: 4, z: -1, name: 'VCC' },
    { x: 4, z: -0.5, name: 'B' },
    { x: 4, z: 0, name: 'A' },
    { x: 4, z: 0.5, name: 'GND' },
  ],
  uart: { rx: RS.DI, tx: RS.RO },
  defaults: () => ({}),
  initState: () => ({ in: {}, vd: 0, ro: 1, txq: [] }),
  uartIn(c, st, text, sim, now, baud) {
    rs485Send(sim, c, text, now, baud);
  },
  tick(c, st, sim) {
    const lv = (t) => pinLevel(sim, c, t, 5);
    st.in = { re: lv(RS.RE), de: lv(RS.DE), di: lv(RS.DI) };
  },
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    const vcc = n[RS.VCC];
    const gnd = n[RS.GND];
    ctx.g(vcc, gnd, 0.0005 / 5); // ≈ 0,5 mA boşta
    ctx.g(n[RS.A], n[RS.B], 1 / 120); // R7: 120 Ω sonlandırma
    ctx.g(n[RS.A], vcc, 1 / 20000); // R5 / R6: ≈ 20 kΩ hat kutuplama
    ctx.g(n[RS.B], gnd, 1 / 20000);
    const vs = ctx.v(vcc) - ctx.v(gnd);
    if (vs < 4) return;
    if (st.in?.de === 1) {
      const hi = st.in.di !== 0;
      drive(ctx, n[RS.A], gnd, vcc, hi ? 0.8 : 0.2, 25);
      drive(ctx, n[RS.B], gnd, vcc, hi ? 0.2 : 0.8, 25);
    }
    if (st.in?.re === 0) {
      if (st.vd > 0.2) st.ro = 1;
      else if (st.vd < -0.2) st.ro = 0;
      ctx.g(n[RS.RO], st.ro ? vcc : gnd, 1 / 50);
    }
  },
  report(c, st, S) {
    const V = power(S, RS.VCC, RS.GND);
    st.vd = S.floating(RS.A) || S.floating(RS.B) ? 0 : S.v(RS.A) - S.v(RS.B);
    return { V, I: st.in?.de === 1 ? 0.03 : 0.0005, P: 0, vd: st.vd, tx: st.sent || 0, rx: st.got || 0, driving: st.in?.de === 1, listening: st.in?.re === 0 };
  },
  warn(c, st, r) {
    if (r.V > 5.5) return `${c.label}: besleme ${F(r.V, 1)} V — MAX485 en çok 5,25 V (mutlak 7 V).`;
    if (r.V > 0.5 && r.V < 4.5) return `${c.label}: besleme ${F(r.V, 1)} V — MAX485 5 V entegredir; 3,3 V sistemlerde MAX3485 / SP3485 kullan.`;
    if (st.swapped) return `${c.label}: A ve B uçları karşı modülde ters bağlı — veri çöp geliyor. A’yı A’ya, B’yi B’ye bağla.`;
    if (st.lost) return `${c.label}: DE LOW iken ${st.lost} bayt gönderilmeye çalışıldı — sürücü kapalı, veri hatta çıkmadı. Göndermeden önce DE’yi HIGH yap.`;
    if (st.in && (st.in.de == null || st.in.re == null) && r.V > 4) return `${c.label}: DE / RE ucu boşta — bir pine ya da sabit seviyeye bağla (DE+RE birleşik: HIGH gönder, LOW dinle).`;
    return null;
  },
});

// ---------------------------------------------------------------- HC-12 (SI4463, 433 MHz UART radyo)

const HC = { VCC: 0, GND: 1, RXD: 2, TXD: 3, SET: 4 };
export const HC12_DBM = [null, -1, 2, 5, 8, 11, 14, 17, 20];
export const HC12_RANGE = { 1: 100, 2: 100, 3: 1000, 4: 1800 }; // açık alanda ≈ m (20 dBm)
/** İki HC-12 arasında bağlantı var mı (kanal, FU kipi, menzil) */
export function hc12Link(a, b) {
  const pa = a.props;
  const pb = b.props;
  if (Number(pa.ch) !== Number(pb.ch) || Number(pa.fu) !== Number(pb.fu)) return false;
  const d = Math.max(Number(pa.dist) || 0, Number(pb.dist) || 0);
  const range = HC12_RANGE[Number(pa.fu)] * Math.pow(10, (HC12_DBM[Number(pa.pwr)] - 20) / 27);
  return d <= range;
}
function hc12At(c, cmd) {
  const p = c.props;
  const u = cmd.toUpperCase();
  let m;
  if (u === 'AT') return 'OK';
  if ((m = /^AT\+B(\d+)$/.exec(u)) && BAUDS.includes(+m[1])) return (p.baud = +m[1]), `OK+B${m[1]}`;
  if ((m = /^AT\+C(\d{3})$/.exec(u)) && +m[1] >= 1 && +m[1] <= 127) return (p.ch = +m[1]), `OK+C${m[1]}`;
  if ((m = /^AT\+FU([1-4])$/.exec(u))) return (p.fu = +m[1]), `OK+FU${m[1]}`;
  if ((m = /^AT\+P([1-8])$/.exec(u))) return (p.pwr = +m[1]), `OK+P${m[1]}`;
  const dbm = `OK+RP:${HC12_DBM[Number(p.pwr)] >= 0 ? '+' : ''}${HC12_DBM[Number(p.pwr)]}dBm`;
  const chs = `OK+RC${String(p.ch).padStart(3, '0')}`;
  if (u === 'AT+RB') return `OK+B${p.baud}`;
  if (u === 'AT+RC') return chs;
  if (u === 'AT+RF') return `OK+FU${p.fu}`;
  if (u === 'AT+RP') return dbm;
  if (u === 'AT+RX') return [`OK+B${p.baud}`, chs, dbm, `OK+FU${p.fu}`].join('\r\n');
  if (u === 'AT+V') return 'www.hc01.com  HC-12_V2.4';
  if (u === 'AT+DEFAULT') return Object.assign(p, { baud: 9600, ch: 1, fu: 3, pwr: 8 }), 'OK+DEFAULT';
  if (u === 'AT+SLEEP') return 'OK+SLEEP';
  return 'ERROR';
}

const HC12 = uartPart({
  type: 'hc12',
  name: 'Kablosuz seri modül (HC-12, 433 MHz)',
  prefix: 'RF',
  category: CAT,
  desc: 'SI4463 tabanlı 433 MHz telsiz seri port: RXD’ye yazılan veri aynı kanaldaki bütün HC-12’lerin TXD’sinden çıkar (şeffaf UART). Açık alanda ≈ 1 km (FU3, 20 dBm). SET LOW iken AT komut kipi: AT+C001 … AT+C127 kanal, AT+P1 … P8 güç, AT+FU1 … 4 kip, AT+B9600 baud. Varsayılan 9600 baud, kanal 1, FU3. Kablolar çapraz: TXD → kart RX, RXD ← kart TX.',
  terminals: row(['VCC', 'GND', 'RXD', 'TXD', 'SET']),
  uart: { rx: HC.RXD, tx: HC.TXD, baud: (c) => Number(c.props.baud) },
  defaults: () => ({ ch: 1, fu: 3, pwr: 8, baud: 9600, dist: 20 }),
  schema: [
    { key: 'ch', label: 'Kanal (AT+Cxxx)', kind: 'range', unit: '', min: 1, max: 127, step: 1 },
    { key: 'fu', label: 'Kip (AT+FUx)', kind: 'select', options: [[1, 'FU1 (düşük gecikme)'], [2, 'FU2 (tasarruf)'], [3, 'FU3 (varsayılan, ≈ 1 km)'], [4, 'FU4 (uzun menzil, 1200 bps)']] },
    { key: 'pwr', label: 'Verici gücü (AT+Px)', kind: 'select', options: HC12_DBM.slice(1).map((d, i) => [i + 1, `P${i + 1} (${d} dBm)`]) },
    { key: 'baud', label: 'Seri hız (AT+Bxxxx)', kind: 'select', options: BAUDS.map((b) => [b, `${b}`]) },
    { key: 'dist', label: 'Diğer istasyona uzaklık', kind: 'range', unit: 'm', min: 1, max: 3000, step: 1 },
  ],
  initState: () => ({ cmd: '', txq: [] }),
  uartIn(c, st, text, sim, now) {
    if (supplyOf(sim, c) < 3.2) return;
    if (pinLevel(sim, c, HC.SET, 5) === 0) {
      st.cmd = (st.cmd + text).slice(-200);
      const lines = st.cmd.split(/\r?\n/);
      st.cmd = lines.pop();
      if (/^AT(\+[A-Z0-9]+)?$/i.test(st.cmd.trim())) {
        lines.push(st.cmd);
        st.cmd = '';
      }
      for (const l of lines) if (l.trim()) later(st, now + 0.04, `${hc12At(c, l.trim())}\r\n`);
      return;
    }
    st.sent = (st.sent || 0) + text.length;
    const air = 0.004 + charTime(text.length, Number(c.props.fu) === 4 ? 1200 : Number(c.props.baud));
    for (const m of sim.circuit.components) {
      if (m === c || m.type !== 'hc12' || supplyOf(sim, m) < 3.2 || pinLevel(sim, m, HC.SET, 5) === 0) continue;
      if (!hc12Link(c, m)) continue;
      const ms = stOf(sim, m);
      ms.got = (ms.got || 0) + text.length;
      later(ms, now + air, text);
    }
  },
  stamp(ctx, c, st, e) {
    const [vcc, gnd, rxd, txd, set] = e.nodes;
    ctx.g(vcc, gnd, 0.016 / 5); // alıcı kipi ≈ 16 mA
    ctx.g(set, vcc, 1 / 10000); // SET iç pull-up (boşta = şeffaf kip)
    ctx.g(txd, vcc, 1 / 2000); // boşta HIGH
    void rxd;
  },
  report(c, st, S) {
    const V = power(S, HC.VCC, HC.GND);
    return { V, I: V > 3 ? 0.016 : 0, P: 0, tx: st.sent || 0, rx: st.got || 0, ch: c.props.ch };
  },
  warn(c, st, r) {
    if (r.V > 5.5) return `${c.label}: besleme ${F(r.V, 1)} V — HC-12 3,2 – 5,5 V ister.`;
    if (r.V > 0.5 && r.V < 3.2) return `${c.label}: besleme ${F(r.V, 1)} V — en az 3,2 V gerekir.`;
    return null;
  },
});

// ---------------------------------------------------------------- LoRa Ra-02 (SX1278, 433 MHz)

const LR = { GND: 0, VCC: 1, RST: 2, DIO0: 3, NSS: 4, MOSI: 5, MISO: 6, SCK: 7 };
const LORA_SENS = { 6: -118, 7: -123, 8: -126, 9: -129, 10: -132, 11: -133, 12: -136 }; // dBm @ 125 kHz
const LORA_SNR = { 6: -5, 7: -7.5, 8: -10, 9: -12.5, 10: -15, 11: -17.5, 12: -20 };
/** Hava süresi (Semtech AN1200.13): sf, bw (Hz), cr (5..8), uzunluk, ön ek, CRC */
export function loraAirtime(len, { sf = 7, bw = 125e3, cr = 5, pre = 8, crc = true, implicit = false } = {}) {
  const ts = Math.pow(2, sf) / bw;
  const de = ts > 0.016 ? 1 : 0;
  const n = 8 + Math.max(Math.ceil((8 * len - 4 * sf + 28 + 16 * (crc ? 1 : 0) - 20 * (implicit ? 1 : 0)) / (4 * (sf - 2 * de))) * cr, 0);
  return (pre + 4.25) * ts + n * ts;
}
/** Bağlantı bütçesi: log-mesafe yol kaybı (n = 3,0, banliyö / yer seviyesi anten ≈) */
export function loraLink(dist, { freq = 433e6, sf = 7, bw = 125e3, txp = 17 } = {}) {
  const d = Math.max(1, dist);
  const fspl1 = 20 * Math.log10((4 * Math.PI * freq) / 3e8); // 1 m'de serbest uzay kaybı
  const pl = fspl1 + 30 * Math.log10(d);
  const rssi = txp - pl;
  const noise = -174 + 10 * Math.log10(bw) + 6;
  const snr = rssi - noise;
  const sens = (LORA_SENS[sf] ?? -123) + 10 * Math.log10(bw / 125e3);
  return { rssi: Math.round(rssi), snr: Math.round(Math.min(snr, 9.75) * 4) / 4, ok: rssi >= sens && snr >= (LORA_SNR[sf] ?? -7.5) };
}

const LORA = {
  type: 'sx1278',
  name: 'LoRa modülü (Ra-02, SX1278, 433 MHz)',
  prefix: 'RF',
  category: CAT,
  desc: 'Ai-Thinker Ra-02: SX1278 LoRa alıcı-verici, 410 – 525 MHz (433 MHz), +18 dBm’e kadar, −137 dBm duyarlılık. Yayılı spektrum sayesinde düşük hızda kilometrelerce menzil (açık alanda 2 – 10 km). SPI ile sürülür: NSS (CS), SCK, MOSI, MISO; DIO0 paket geldi / gönderildi kesmesi; RST. Yalnız 3,3 V! Arduino LoRa kütüphanesiyle (LoRa.begin(433E6)) kullanılır; iki tarafın frekans, SF, bant genişliği ve senkron sözcüğü aynı olmalı.',
  terminals: row(['GND', '3.3V', 'RST', 'DIO0', 'NSS', 'MOSI', 'MISO', 'SCK']),
  prunable: true,
  defaults: () => ({ dist: 500 }),
  schema: [{ key: 'dist', label: 'Diğer istasyona uzaklık', kind: 'range', unit: 'm', min: 1, max: 15000, step: 10 }],
  initState: () => ({ mode: 'sleep', irq: false }),
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    const I = st.mode === 'tx' ? 0.12 : st.mode === 'rx' ? 0.0115 : st.mode === 'stdby' ? 0.0016 : 1e-6;
    sNum(ctx, [n[LR.VCC], n[LR.GND]], (v) => {
      const i = I * step(v[0] - v[1] - 1.6, 0.1) + (v[0] - v[1]) / 1e6;
      return [i, -i];
    });
    ctx.g(n[LR.DIO0], st.irq ? n[LR.VCC] : n[LR.GND], 1 / 200);
  },
  report(c, st, S) {
    const V = power(S, LR.VCC, LR.GND);
    return { V, I: V > 1.8 ? (st.mode === 'rx' ? 0.0115 : 0.0016) : 0, P: 0, mode: st.mode, tx: st.tx || 0, rx: st.rx || 0, rssi: st.rssi ?? null };
  },
  warn(c, st, r) {
    if (r.V > 3.7) return `${c.label}: besleme ${F(r.V, 1)} V — SX1278 en çok 3,7 V (mutlak 3,9 V)! 5 V’a bağlama, 3,3 V regülatör kullan.`;
    if (r.V > 0.5 && r.V < 1.8) return `${c.label}: besleme ${F(r.V, 1)} V — en az 1,8 V (önerilen 3,3 V).`;
    if (st.lowLink) return `${c.label}: son paket alınamadı — sinyal duyarlılığın altında (${String(st.lowLink).replace('-', '−')} dBm). SF’yi büyüt ya da mesafeyi azalt.`;
    return null;
  },
};

// ---------------------------------------------------------------- ESP-01 (ESP8266, AT yazılımı)

const ES = { TXD: 0, EN: 1, RST: 2, VCC: 3, GND: 4, GPIO2: 5, GPIO0: 6, RXD: 7 };
const ESP_GMR = 'AT version:1.7.4.0(May 11 2020 19:13:04)\r\nSDK version:3.0.4(9532ceb)\r\ncompile time:May 27 2020 10:12:17\r\nBin version(Wroom 02):1.7.4';
function espReply(st, now, text, delay = 0.02) {
  later(st, now + delay, text);
}
function espJoinDone(sim, c, st, at, ssid, pass) {
  const ap = wifiNet(sim).aps.find((a) => a.ssid === ssid);
  if (!ap) return espReply(st, at, '+CWJAP:3\r\n\r\nFAIL\r\n', 5);
  if (ap.pass && ap.pass !== pass) return espReply(st, at, '+CWJAP:2\r\n\r\nFAIL\r\n', 3);
  const h = hostOf(sim, c);
  if (!h.ip) h.ip = allocIp(sim);
  h.status = WL.CONNECTED;
  h.ssid = ssid;
  st.ssid = ssid;
  espReply(st, at, 'WIFI CONNECTED\r\n', 1.6);
  espReply(st, at, 'WIFI GOT IP\r\n\r\nOK\r\n', 2.4);
}
function espHttp(sim, c, st, data, now) {
  const [head, ...rest] = data.split(/\r?\n\r?\n/);
  const first = head.split(/\r?\n/)[0] || '';
  const m = /^(GET|POST|PUT|DELETE)\s+(\S+)/i.exec(first);
  if (!m || !st.link) return;
  const [path, query = ''] = m[2].split('?');
  const link = st.link;
  request(sim, { ip: link.ip, port: link.port, method: m[1], path, query, body: rest.join('\n\n') }).then((res) => {
    if (st.link !== link) return;
    const t0 = Math.max(sim.time, st.sendOkAt || 0); // SEND OK'tan sonra gelsin
    if (res.code) {
      const body = String(res.body ?? '');
      const http = `HTTP/1.1 ${res.code} ${res.code === 200 ? 'OK' : 'ERR'}\r\nContent-Type: ${res.type || 'text/html'}\r\nContent-Length: ${body.length}\r\nConnection: close\r\n\r\n${body}`;
      later(st, t0 + 0.01, `\r\n+IPD,${http.length}:${http}`);
    }
    st.link = null;
    later(st, t0 + 0.04, 'CLOSED\r\n');
  });
  void now;
}
function espAt(sim, c, st, line, now) {
  const cmd = line.trim();
  const u = cmd.toUpperCase();
  const ok = (body = '') => espReply(st, now, `${body ? `${body}\r\n` : ''}\r\nOK\r\n`);
  const err = () => espReply(st, now, '\r\nERROR\r\n');
  if (st.echo) espReply(st, now, `${cmd}\r\r\n`, 0.001);
  let m;
  if (u === 'AT') return ok();
  if (u === 'ATE0' || u === 'ATE1') return (st.echo = u === 'ATE1'), ok();
  if (u === 'AT+RST') {
    ok();
    st.ssid = null;
    st.link = null;
    const h = hostOf(sim, c);
    h.status = WL.IDLE;
    return espReply(st, now, `\r\n${garble(' ets Jan  8 2013,rst cause:2, boot mode:(3,6)')}\r\n\r\nready\r\n`, 0.6);
  }
  if (u === 'AT+GMR') return ok(ESP_GMR);
  if ((m = /^AT\+CWMODE(?:_CUR|_DEF)?=([123])$/.exec(u))) return (st.mode = +m[1]), ok();
  if (/^AT\+CWMODE(?:_CUR|_DEF)?\?$/.test(u)) return ok(`+CWMODE:${st.mode}`);
  if (u === 'AT+CWLAP') {
    const aps = wifiNet(sim).aps.map((a) => `+CWLAP:(3,"${a.ssid}",${a.rssi ?? -60},"a0:20:a6:00:00:01",6)`);
    return espReply(st, now, `${aps.join('\r\n')}\r\n\r\nOK\r\n`, 2);
  }
  if ((m = /^AT\+CWJAP(?:_CUR|_DEF)?="([^"]*)","([^"]*)"/i.exec(cmd))) {
    if (st.mode === 2) return err();
    return espJoinDone(sim, c, st, now, m[1], m[2]);
  }
  if (/^AT\+CWJAP(?:_CUR|_DEF)?\?$/.test(u)) return st.ssid ? ok(`+CWJAP:"${st.ssid}","a0:20:a6:00:00:01",6,-52`) : ok('No AP');
  if (u === 'AT+CWQAP') {
    st.ssid = null;
    hostOf(sim, c).status = WL.DISCONNECTED;
    ok();
    return espReply(st, now, 'WIFI DISCONNECT\r\n', 0.05);
  }
  if (u === 'AT+CIFSR') {
    const h = hostOf(sim, c);
    const ip = st.ssid && h.ip ? h.ip : '0.0.0.0';
    return ok(`+CIFSR:STAIP,"${ip}"\r\n+CIFSR:STAMAC,"5c:cf:7f:${String(c.id).padStart(6, '0').slice(-6).replace(/(..)(..)(..)/, '$1:$2:$3')}"`);
  }
  if ((m = /^AT\+CIPMUX=([01])$/.exec(u))) return (st.mux = +m[1]), ok();
  if ((m = /^AT\+CIPSTART="(TCP|UDP)","([^"]+)",(\d+)/i.exec(cmd))) {
    if (!st.ssid) return espReply(st, now, '\r\nERROR\r\nCLOSED\r\n');
    const host = hostByIp(sim, m[2]);
    const srv = host?.servers?.get(+m[3]);
    if (!srv?.started) return espReply(st, now, '\r\nERROR\r\nCLOSED\r\n', 1);
    st.link = { ip: m[2], port: +m[3] };
    return espReply(st, now, 'CONNECT\r\n\r\nOK\r\n', 0.15);
  }
  if ((m = /^AT\+CIPSEND=(\d+)$/.exec(u))) {
    if (!st.link) return err();
    st.dataLeft = Math.min(2048, +m[1]);
    st.data = '';
    return espReply(st, now, '\r\nOK\r\n> ');
  }
  if (u === 'AT+CIPCLOSE') {
    if (!st.link) return err();
    st.link = null;
    return espReply(st, now, 'CLOSED\r\n\r\nOK\r\n');
  }
  if (u === 'AT+CIPSTATUS') return ok(`STATUS:${st.link ? 3 : st.ssid ? 2 : 5}`);
  if (/^AT\+UART(?:_CUR|_DEF)?=(\d+)/.test(u)) {
    const b = +/=(\d+)/.exec(u)[1];
    ok();
    if (BAUDS.includes(b)) c.props.baud = b;
    return undefined;
  }
  return err();
}

const ESP01 = uartPart({
  type: 'esp01',
  name: 'Wi-Fi modülü (ESP-01, ESP8266)',
  prefix: 'WF',
  category: CAT,
  desc: 'ESP8266EX Wi-Fi yongası + 1 MB flaş, AT komut yazılımıyla gelir: Arduino seri porttan "AT+CWJAP" ile ağa bağlanır, "AT+CIPSTART / AT+CIPSEND" ile TCP bağlantısı açar. Yalnız 3,3 V (5 V yakar)! Wi-Fi yayınında ≈ 170 mA tepe çeker; Uno’nun 3V3 ucu (≈ 50 mA) yetmez, ayrı 3,3 V regülatör gerekir. EN (CH_PD) HIGH olmalı. Varsayılan 115200 baud. Simülatördeki sanal Wi-Fi ağına (ESP32 web sunucuları) bağlanır.',
  terminals: [...row(['TXD', 'EN', 'RST', 'VCC'], 0), ...row(['GND', 'GPIO2', 'GPIO0', 'RXD'], 0.5)],
  uart: { rx: ES.RXD, tx: ES.TXD, baud: (c) => Number(c.props.baud) },
  defaults: () => ({ ver: 'esp01s', baud: 115200 }),
  schema: [
    { key: 'ver', label: 'Sürüm', kind: 'select', options: [['esp01s', 'ESP-01S (siyah, EN/RST pull-up’lı)'], ['esp01', 'ESP-01 (mavi, pull-up yok)']] },
    { key: 'baud', label: 'Seri hız (AT+UART_DEF)', kind: 'select', options: BAUDS.map((b) => [b, `${b}`]) },
  ],
  initState: () => ({ txq: [], booted: false, echo: true, mode: 1, buf: '' }),
  tick(c, st, sim, t) {
    const V = supplyOf(sim, c);
    // ESP-01S'te EN kartta 12 kΩ ile 3,3 V'a çekili: boştaki uç HIGH sayılır
    const en = pinLevel(sim, c, ES.EN, 3.3) ?? (c.props.ver !== 'esp01' ? 1 : null);
    const rst = pinLevel(sim, c, ES.RST, 3.3);
    const run = V >= 3.0 && en === 1 && rst !== 0;
    st.uno3v3 = false;
    const vn = netOf(sim, c, ES.VCC);
    if (vn != null)
      for (const b of sim.circuit.components) {
        if (b.type !== 'uno' && b.type !== 'nano') continue;
        sim.circuit.terminalsOf(b).forEach((p, i) => {
          if (p.name === '3V3' && sim.netOfTerm(b, i) === vn) st.uno3v3 = true;
        });
      }
    if (run && !st.booted) {
      st.booted = true;
      st.echo = true;
      st.buf = '';
      later(st, t + 0.35, `${garble(' ets Jan  8 2013,rst cause:2, boot mode:(3,6)')}\r\n\r\nready\r\n`);
    } else if (!run && st.booted) {
      st.booted = false;
      st.txq = [];
      st.ssid = null;
      st.link = null;
      if (sim.wifi?.hosts.has(c.id)) hostOf(sim, c).status = WL.IDLE;
    }
    st.en = en;
  },
  uartIn(c, st, text, sim, now) {
    if (!st.booted) return;
    st.got = (st.got || 0) + text.length;
    for (let i = 0; i < text.length; i++) {
      if (st.dataLeft > 0) {
        st.data += text[i];
        if (--st.dataLeft === 0) {
          const n = st.data.length;
          espReply(st, now, `\r\nRecv ${n} bytes\r\n\r\nSEND OK\r\n`, 0.05);
          st.sendOkAt = now + 0.05;
          espHttp(sim, c, st, st.data, now);
        }
        continue;
      }
      st.buf += text[i];
      if (text[i] === '\n') {
        const line = st.buf.replace(/\r?\n$/, '');
        st.buf = '';
        if (line.trim()) espAt(sim, c, st, line, now);
      }
      if (st.buf.length > 256) st.buf = '';
    }
  },
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    const vcc = n[ES.VCC];
    const gnd = n[ES.GND];
    sNum(ctx, [vcc, gnd], (v) => {
      const i = (st.booted ? 0.08 : 0.07) * step(v[0] - v[1] - 2.5, 0.1) + (v[0] - v[1]) / 1e5;
      return [i, -i];
    });
    if (c.props.ver !== 'esp01') {
      ctx.g(n[ES.EN], vcc, 1 / 12000); // ESP-01S: EN ve RST 12 kΩ pull-up
      ctx.g(n[ES.RST], vcc, 1 / 12000);
    }
    ctx.g(n[ES.GPIO0], vcc, 1 / 12000); // önyükleme: GPIO0 / GPIO2 HIGH (flaştan çalış)
    ctx.g(n[ES.GPIO2], vcc, 1 / 12000);
    ctx.g(n[ES.TXD], vcc, 1 / 5000);
  },
  report(c, st, S) {
    const V = power(S, ES.VCC, ES.GND);
    const rxv = S.floating(ES.RXD) ? null : S.v(ES.RXD) - S.v(ES.GND);
    return { V, I: V > 2.5 ? 0.08 : 0, P: 0, on: !!st.booted, wifi: !!st.ssid, rxv };
  },
  warn(c, st, r) {
    if (r.V > 3.6) return `${c.label}: besleme ${F(r.V, 1)} V — ESP8266 en çok 3,6 V! 5 V’ta yanar; 3,3 V regülatör (AMS1117-3.3) kullan.`;
    if (r.rxv != null && r.rxv > 3.8) return `${c.label}: RXD’de ${F(r.rxv, 1)} V — 5 V’luk Arduino TX’i ESP’ye doğrudan bağlanmaz: 1 kΩ / 2 kΩ bölücü ya da seviye dönüştürücü kullan.`;
    if (st.uno3v3 && r.V > 2) return `${c.label}: Arduino’nun 3V3 ucundan besleniyor — bu uç ≈ 50 mA verir, ESP-01 Wi-Fi yayınında ≈ 170 mA çeker; modül sürekli resetlenir. Ayrı 3,3 V regülatör kullan.`;
    if (r.V > 0.5 && r.V < 3.0) return `${c.label}: besleme ${F(r.V, 1)} V — ESP8266 en az 3,0 V ister (brown-out reset).`;
    if (r.V >= 3 && st.en !== 1) return `${c.label}: EN (CH_PD) ucu HIGH değil — yonga kapalı. ${c.props.ver === 'esp01' ? 'Mavi ESP-01’de EN’i 10 kΩ ile 3,3 V’a bağla.' : 'EN’i 3,3 V’a bağla.'}`;
    return null;
  },
});

// ---------------------------------------------------------------- SIM800L GSM / GPRS modülü

const SM = { NET: 0, VCC: 1, RST: 2, RXD: 3, TXD: 4, GND: 5 };
const smsTime = (sim) => {
  const d = new Date(Date.UTC(2026, 11, 10, 12, 0, 0) + (sim?.time || 0) * 1000);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getUTCFullYear() % 100)}/${p(d.getUTCMonth() + 1)}/${p(d.getUTCDate())},${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}+12`;
};
function simAt(sim, c, st, line, now) {
  const cmd = line.trim();
  const u = cmd.toUpperCase();
  const rep = (text, d = 0.02) => later(st, now + d, text);
  const ok = (body = '') => rep(`${body ? `\r\n${body}\r\n` : ''}\r\nOK\r\n`);
  const err = () => rep('\r\nERROR\r\n');
  if (st.echo) rep(`${cmd}\r`, 0.001);
  let m;
  const reg = st.reg === 1;
  if (u === 'AT') return ok();
  if (u === 'ATE0' || u === 'ATE1') return (st.echo = u === 'ATE1'), ok();
  if (u === 'ATI') return ok('SIM800 R14.18');
  if (u === 'AT+CSQ') return ok(`+CSQ: ${c.props.sim ? Number(c.props.csq) : 0},0`);
  if (u === 'AT+CREG?') return ok(`+CREG: 0,${reg ? 1 : c.props.sim ? 2 : 0}`);
  if (u === 'AT+CPIN?') return c.props.sim ? ok('+CPIN: READY') : err();
  if (u === 'AT+COPS?') return ok(reg ? '+COPS: 0,0,"ARCYRA GSM"' : '+COPS: 0');
  if (u === 'AT+CBC') {
    const mv = Math.round(supplyOf(sim, c) * 1000);
    return ok(`+CBC: 0,${clamp(Math.round(((mv - 3400) / 800) * 100), 0, 100)},${mv}`);
  }
  if ((m = /^AT\+CMGF=([01])$/.exec(u))) return (st.cmgf = +m[1]), ok();
  if (/^AT\+CSCS=/.test(u) || /^AT\+CLIP=/.test(u) || /^AT\+CMEE=/.test(u) || u === 'AT&W') return ok();
  if ((m = /^AT\+CNMI=(\d),(\d)/.exec(u))) return (st.cnmi = +m[2]), ok();
  if ((m = /^AT\+CMGS="([^"]+)"/i.exec(cmd))) {
    if (st.cmgf !== 1 || !reg) return err();
    st.smsTo = m[1];
    st.smsBuf = '';
    st.smsMode = true;
    return rep('\r\n> ');
  }
  if ((m = /^AT\+CMGR=(\d+)/.exec(u))) {
    const s = st.inbox?.[+m[1] - 1];
    if (!s) return ok();
    const head = `+CMGR: "${s.read ? 'REC READ' : 'REC UNREAD'}","${s.from}","","${s.time}"`;
    s.read = true;
    return ok(`${head}\r\n${s.text}`);
  }
  if ((m = /^AT\+CMGD=(\d+)/.exec(u))) {
    if (st.inbox?.[+m[1] - 1]) st.inbox[+m[1] - 1] = null;
    return ok();
  }
  if (/^AT\+CMGL=/.test(u)) {
    const rows = (st.inbox || []).map((s, i) => (s ? `+CMGL: ${i + 1},"${s.read ? 'REC READ' : 'REC UNREAD'}","${s.from}","","${s.time}"\r\n${s.text}` : null)).filter(Boolean);
    return ok(rows.join('\r\n'));
  }
  if ((m = /^ATD([+\d]+);?$/.exec(u))) {
    if (!reg) return rep('\r\nNO CARRIER\r\n', 1);
    st.call = m[1];
    return ok();
  }
  if (u === 'ATH' || u === 'ATA') return (st.call = u === 'ATA' ? st.ringFrom || null : null), ok();
  return err();
}

const SIM800 = uartPart({
  type: 'sim800l',
  name: 'GSM modülü (SIM800L)',
  prefix: 'GSM',
  category: CAT,
  desc: 'Dörtlü bant GSM/GPRS modülü: SMS gönderir / alır, arama yapar, GPRS ile veri. Seri porttan AT komutlarıyla sürülür (otomatik baud, genelde 9600). Nano SIM takılır, sarmal anten lehimlidir. Besleme 3,4 – 4,4 V (Li-ion hücre ya da 4 V ayarlı düşürücü) ve 2 A’lik anlık akım darbeleri verebilmeli; 5 V’a ya da Arduino’nun 5 V ucuna doğrudan bağlanmaz. NET LED’i: 1 sn’de bir yanıp sönme = şebeke aranıyor, 3 sn’de bir = kayıtlı.',
  terminals: row(['NET', 'VCC', 'RST', 'RXD', 'TXD', 'GND']),
  uart: { rx: SM.RXD, tx: SM.TXD, baud: () => null },
  defaults: () => ({ sim: true, csq: 20, smsFrom: '+905551234567', smsText: 'LED AC' }),
  schema: [
    { key: 'sim', label: 'SIM kart', kind: 'toggle', on: '📇 SIM kartı çıkar', off: '📇 SIM kartı tak' },
    { key: 'csq', label: 'Sinyal (AT+CSQ, 0 – 31)', kind: 'range', unit: '', min: 0, max: 31, step: 1 },
    { key: 'smsFrom', label: 'Gelen SMS: gönderen', kind: 'text', placeholder: '+905551234567' },
    { key: 'smsText', label: 'Gelen SMS: metin', kind: 'text', placeholder: 'LED AC' },
    { kind: 'action', label: '✉ Modüle SMS gönder', action: 'sms' },
    { kind: 'action', label: '📞 Modülü ara (RING)', action: 'ring' },
  ],
  initState: () => ({ txq: [], on: false, reg: 0, echo: true, cmgf: 0, cnmi: 1, inbox: [], sent: [], buf: '' }),
  actions: {
    sms(c, st) {
      if (!st?.on || st.reg !== 1) return;
      const s = { from: String(c.props.smsFrom || '+900000000000'), text: String(c.props.smsText || ''), time: smsTime(st.sim), read: false };
      st.inbox.push(s);
      const now = st.sim?.time ?? 0;
      if (st.cnmi === 2) later(st, now, `\r\n+CMT: "${s.from}","","${s.time}"\r\n${s.text}\r\n`);
      else later(st, now, `\r\n+CMTI: "SM",${st.inbox.length}\r\n`);
    },
    ring(c, st) {
      if (!st?.on || st.reg !== 1) return;
      st.ringFrom = String(c.props.smsFrom || '');
      later(st, st.sim?.time ?? 0, '\r\nRING\r\n');
    },
  },
  tick(c, st, sim, t) {
    st.sim = sim;
    const V = supplyOf(sim, c);
    const rst = pinLevel(sim, c, SM.RST, 2.8);
    const run = V >= 3.4 && V <= 4.6 && rst !== 0;
    if (run && !st.on) {
      Object.assign(st, { on: true, t0: t, reg: 0, echo: true, buf: '', smsMode: false });
      if (V > 4.3) later(st, t + 1, '\r\nOVER-VOLTAGE WARNNING\r\n');
    } else if (!run && st.on) {
      if (V > 0.5 && V < 3.4) later(st, t, '\r\nUNDER-VOLTAGE POWER DOWN\r\n');
      Object.assign(st, { on: false, reg: 0 });
    }
    if (st.on) {
      const want = c.props.sim && Number(c.props.csq) >= 5 ? 1 : c.props.sim ? 2 : 0;
      if (st.reg !== want && t - st.t0 > (want === 1 ? 6 : 1)) {
        st.reg = want;
        if (want === 1) later(st, t, '\r\nCall Ready\r\n\r\nSMS Ready\r\n');
      }
    }
  },
  uartIn(c, st, text, sim, now) {
    if (!st.on) return;
    for (const ch of text) {
      if (st.smsMode) {
        if (ch === '\x1a') {
          st.smsMode = false;
          st.sent.push({ to: st.smsTo, text: st.smsBuf.replace(/\r/g, '') });
          if (st.sent.length > 50) st.sent.shift();
          later(st, now + 2.5, `\r\n+CMGS: ${st.sent.length}\r\n\r\nOK\r\n`);
        } else if (ch === '\x1b') {
          st.smsMode = false;
        } else if (!(ch === '\n' && st.smsBuf === '')) st.smsBuf += ch; // komut satırının \n'i metne girmesin
        continue;
      }
      st.buf += ch;
      if (ch === '\r' || ch === '\n') {
        const line = st.buf.replace(/[\r\n]+$/, '');
        st.buf = '';
        if (line.trim()) simAt(sim, c, st, line, now);
      }
      if (st.buf.length > 256) st.buf = '';
    }
  },
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    sNum(ctx, [n[SM.VCC], n[SM.GND]], (v) => {
      const i = 0.022 * step(v[0] - v[1] - 3.0, 0.1) + (v[0] - v[1]) / 1e5;
      return [i, -i];
    });
    ctx.g(n[SM.RST], n[SM.VCC], 1 / 10000);
    ctx.g(n[SM.TXD], n[SM.GND], 1 / 1e6);
  },
  report(c, st, S, sim) {
    const V = power(S, SM.VCC, SM.GND);
    const rxv = S.floating(SM.RXD) ? null : S.v(SM.RXD) - S.v(SM.GND);
    const last = st.sent?.length ? st.sent[st.sent.length - 1] : null;
    void sim;
    return { V, I: V > 3 ? 0.022 : 0, P: 0, on: !!st.on, reg: st.reg || 0, rxv, sms: st.sent?.length || 0, last: last ? `${last.to}: ${last.text}` : '' };
  },
  warn(c, st, r) {
    if (r.V > 4.4) return `${c.label}: besleme ${F(r.V, 1)} V — SIM800L 3,4 – 4,4 V ister (5 V’ta aşırı gerilimle kapanır / bozulur). 4,0 V ayarlı düşürücü (LM2596, MP1584) ya da Li-ion hücre kullan.`;
    if (r.V > 0.5 && r.V < 3.4) return `${c.label}: besleme ${F(r.V, 1)} V — 3,4 V altında modül kapanır; 2 A darbelerde gerilim düşüyorsa kalın kablo ve 470 – 1000 µF kondansatör ekle.`;
    if (r.rxv != null && r.rxv > 3.6) return `${c.label}: RXD’de ${F(r.rxv, 1)} V — modülün lojik seviyesi 2,8 V; 5 V Arduino TX’i için 10 kΩ / 20 kΩ bölücü kullan.`;
    if (r.on && !c.props.sim) return `${c.label}: SIM kart takılı değil — şebekeye kayıt olamaz.`;
    if (r.on && Number(c.props.csq) < 5) return `${c.label}: sinyal çok zayıf (CSQ ${c.props.csq}) — anten bağlı mı?`;
    return null;
  },
});

// ---------------------------------------------------------------- BSS138 çift yönlü seviye dönüştürücü (4 kanal)

const LS = { LV: 2, GND: 3, HV: 8, GND2: 9 };
const LS_CH = [[0, 6], [1, 7], [4, 10], [5, 11]]; // [LVx, HVx]
const BSS = { vt: 1.3, k: 0.33 }; // BSS138: Vth ≈ 1,3 V, Rds(on) ≈ 1,5 Ω @ Vgs 3,3 V
/** Simetrik MOSFET kanal akımı (savak → kaynak) + gövde diyotu (kaynak → savak) */
export function bssCurrent(vg, vs, vd) {
  const f = (x) => softplus(x, 0.04);
  const ids = (BSS.k / 2) * (f(vg - vs - BSS.vt) ** 2 - f(vg - vd - BSS.vt) ** 2);
  const ib = sdiode(vs - vd, 0.65, 0.5);
  return ids - ib;
}

const LEVELSHIFT = {
  type: 'levelshift',
  name: 'Lojik seviye dönüştürücü (BSS138, 4 kanal)',
  prefix: 'LS',
  category: CAT,
  desc: 'Her kanalda bir BSS138 N-MOSFET ve iki 10 kΩ pull-up: 3,3 V (LV) ile 5 V (HV) lojiği çift yönlü çevirir. LV tarafı LOW sürülünce MOSFET iletir, HV ucu da LOW olur; HV tarafı LOW sürülünce gövde diyotu + MOSFET LV ucunu LOW’a çeker. HIGH seviyeleri pull-up’lar verir. I2C, UART, tek telli hatlar için uygundur (≈ 400 kHz’e kadar); yüksek hızlı SPI / WS2812 için yavaştır. LV < HV olmalı.',
  terminals: [...row(['LV1', 'LV2', 'LV', 'GND', 'LV3', 'LV4'], 1), ...row(['HV1', 'HV2', 'HV', 'GND', 'HV3', 'HV4'], -1)],
  nonlinear: true,
  prunable: true,
  defaults: () => ({}),
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    ctx.g(n[LS.GND], n[LS.GND2], 1 / 0.01);
    for (const [l, h] of LS_CH) {
      ctx.g(n[LS.LV], n[l], 1 / 10000);
      ctx.g(n[LS.HV], n[h], 1 / 10000);
      if (n[l] < -1 || n[h] < -1 || n[LS.LV] < -1) continue; // boştaki uç: kanal akımı yok
      sNum(ctx, [n[LS.LV], n[l], n[h]], (v) => {
        const i = bssCurrent(v[0], v[1], v[2]);
        return [0, -i, i];
      });
    }
  },
  report(c, st, S) {
    const g = S.v(LS.GND);
    const lv = S.floating(LS.LV) ? 0 : S.v(LS.LV) - g;
    const hv = S.floating(LS.HV) ? 0 : S.v(LS.HV) - g;
    const ch = LS_CH.map(([l, h]) => [S.floating(l) ? null : S.v(l) - g, S.floating(h) ? null : S.v(h) - g]);
    return { V: hv, I: 0, P: 0, lv, hv, ch };
  },
  warn(c, st, r) {
    if (r.hv > 0.5 && r.lv > 0.5 && r.lv > r.hv - 0.3) return `${c.label}: LV (${F(r.lv, 1)} V) HV’den (${F(r.hv, 1)} V) düşük olmalı — düşük gerilimi LV’ye, yüksek gerilimi HV’ye bağla.`;
    if (r.hv > 0.5 && r.lv < 0.5) return `${c.label}: LV ucu beslenmemiş — MOSFET kapısı ve LV pull-up’ları için 3,3 V’u LV’ye bağla.`;
    if (r.lv > 0.5 && r.hv < 0.5) return `${c.label}: HV ucu beslenmemiş — 5 V’u HV’ye bağla.`;
    if (r.hv > 5.5) return `${c.label}: HV ${F(r.hv, 1)} V — BSS138 Vds en çok 50 V ama pull-up’lar ve hat 5 V içindir.`;
    return null;
  },
};

// ---------------------------------------------------------------- TCA9548A I2C çoklayıcı

export const TCA = { VIN: 0, GND: 1, SDA: 2, SCL: 3, RST: 4, A0: 5, A1: 6, A2: 7, sd: (ch) => 8 + 2 * ch, sc: (ch) => 9 + 2 * ch };
/** A0–A2 uçlarının seviyesine göre adres (kartta 10 kΩ çekme dirençleri: boşta 0) */
export function tcaAddr(sim, c) {
  let a = 0x70;
  [TCA.A0, TCA.A1, TCA.A2].forEach((t, i) => {
    if (pinLevel(sim, c, t, supplyOf(sim, c) || 5) === 1) a |= 1 << i;
  });
  return a;
}

const TCA9548 = {
  type: 'tca9548a',
  name: 'I2C çoklayıcı (TCA9548A, 8 kanal)',
  prefix: 'MUX',
  category: CAT,
  desc: 'Bir I2C hattını 8 ayrı alt hatta (SD0/SC0 … SD7/SC7) böler: aynı adresli birden çok modülü (ör. iki OLED, iki PCF8574) tek karta bağlamak ya da 3,3 V / 5 V hatları ayırmak için. Kontrol kaydına yazılan bayttaki her bit bir kanalı açar (I2C 0x70 – 0x77, A0–A2). 1,65 – 5,5 V; alt hatların pull-up’ları ayrı olmalıdır. RST LOW iken bütün kanallar kapanır.',
  terminals: [...row(['VIN', 'GND', 'SDA', 'SCL', 'RST', 'A0', 'A1', 'A2', 'SD0', 'SC0', 'SD1', 'SC1'], 1.75), ...row(['SD2', 'SC2', 'SD3', 'SC3', 'SD4', 'SC4', 'SD5', 'SC5', 'SD6', 'SC6', 'SD7', 'SC7'], -1.75)],
  prunable: true,
  defaults: () => ({}),
  initState: () => ({ mask: 0 }),
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    const vin = n[TCA.VIN];
    const gnd = n[TCA.GND];
    ctx.g(vin, gnd, 1 / 1e6);
    ctx.g(n[TCA.SDA], vin, 1 / 10000); // ana hat 10 kΩ pull-up
    ctx.g(n[TCA.SCL], vin, 1 / 10000);
    ctx.g(n[TCA.RST], vin, 1 / 10000);
    for (const t of [TCA.A0, TCA.A1, TCA.A2]) ctx.g(n[t], gnd, 1 / 10000);
    if (ctx.v(vin) - ctx.v(gnd) < 1.65) return;
    for (let ch = 0; ch < 8; ch++) {
      if (!(st.mask & (1 << ch))) continue;
      ctx.g(n[TCA.SDA], n[TCA.sd(ch)], 1 / 20); // geçiş transistörü ≈ 20 Ω
      ctx.g(n[TCA.SCL], n[TCA.sc(ch)], 1 / 20);
    }
  },
  report(c, st, S) {
    const V = power(S, TCA.VIN, TCA.GND);
    return { V, I: 0, P: 0, mask: st.mask || 0 };
  },
  warn(c, st, r) {
    if (r.V > 5.5) return `${c.label}: besleme ${F(r.V, 1)} V — TCA9548A en çok 5,5 V.`;
    return null;
  },
};

/**
 * Modülün (sdaT/sclT uçları) I2C hattı bu karta doğrudan ya da açık bir TCA9548A kanalı üzerinden bağlı mı?
 * i2cBoard: parts/modules.js'teki doğrudan bulucu. Dönüş: { board, via: mux|null, ch }
 */
export function i2cRoute(sim, comp, sdaT, sclT, i2cBoard, boardId) {
  const direct = i2cBoard(sim, comp, sdaT, sclT);
  if (direct && direct.board.id === boardId) return { board: direct.board, via: null, ch: null };
  const sda = netOf(sim, comp, sdaT);
  const scl = netOf(sim, comp, sclT);
  if (sda == null || scl == null) return null;
  for (const m of sim.circuit.components) {
    if (m.type !== 'tca9548a' || supplyOf(sim, m) < 1.65) continue;
    const up = i2cBoard(sim, m, TCA.SDA, TCA.SCL);
    if (!up || up.board.id !== boardId) continue;
    const mask = stOf(sim, m).mask || 0;
    for (let ch = 0; ch < 8; ch++) {
      if (netOf(sim, m, TCA.sd(ch)) === sda && netOf(sim, m, TCA.sc(ch)) === scl) {
        if (mask & (1 << ch)) return { board: up.board, via: m, ch };
        return { board: null, via: m, ch, closed: true };
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------- PCF8574 8 bit I2C G/Ç genişletici

export const PCF = { VCC: 0, GND: 1, SDA: 2, SCL: 3, INT: 4, P0: 5 };
/** Pn uçlarının okunan seviyeleri (VIL 0,3·VDD, VIH 0,7·VDD) */
export function pcfInputs(S, vdd, prev = 0xff) {
  let b = 0;
  for (let i = 0; i < 8; i++) {
    const t = PCF.P0 + i;
    const v = S.floating(t) ? vdd : S.v(t) - S.v(PCF.GND);
    const lv = v > 0.7 * vdd ? 1 : v < 0.3 * vdd ? 0 : (prev >> i) & 1;
    b |= lv << i;
  }
  return b;
}

const PCF8574_PART = {
  type: 'pcf8574',
  name: 'G/Ç genişletici (PCF8574, I2C)',
  prefix: 'IO',
  category: CAT,
  desc: 'I2C üzerinden 8 ek dijital uç (P0 – P7). Çıkışlar “yarı çift yönlü”dür: 0 yazılan uç 25 mA’e kadar akım çeker (LED’i VCC → direnç → Pn ile sür), 1 yazılan uç yalnız ≈ 100 µA’lik zayıf pull-up’tır — bu yüzden giriş olarak okumak için önce 1 yazılır (butonu Pn ile GND arasına bağla). Bir giriş değişince INT ucu LOW olur (okununca söner). Adres 0x20 – 0x27 (A0 – A2 köprüleri); 8 modül aynı hatta. 2,5 – 6 V.',
  terminals: [
    { x: -3.5, z: -1.5, name: 'VCC' },
    { x: -3.5, z: -1, name: 'GND' },
    { x: -3.5, z: -0.5, name: 'SDA' },
    { x: -3.5, z: 0, name: 'SCL' },
    { x: -3.5, z: 0.5, name: 'INT' },
    ...row(['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'], 1.5, -1.5),
  ],
  prunable: true,
  defaults: () => ({ addr: 0x20 }),
  schema: [
    {
      key: 'addr',
      label: 'I2C adresi (A2 A1 A0 köprüleri)',
      kind: 'select',
      options: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [0x20 + k, `0x${(0x20 + k).toString(16).toUpperCase()} (${k.toString(2).padStart(3, '0')})`]).concat([[0x38, '0x38 (PCF8574A, 000)']]),
    },
  ],
  initState: () => ({ out: 0xff, lastRead: 0xff, int: false, inByte: 0xff }),
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    const vcc = n[PCF.VCC];
    const gnd = n[PCF.GND];
    ctx.g(vcc, gnd, 1 / 2500); // güç LED'i ≈ 2 mA
    ctx.g(n[PCF.SDA], vcc, 1 / 10000);
    ctx.g(n[PCF.SCL], vcc, 1 / 10000);
    ctx.g(n[PCF.INT], vcc, 1 / 10000);
    if (ctx.v(vcc) - ctx.v(gnd) < 2.3) return;
    for (let i = 0; i < 8; i++) {
      const p = n[PCF.P0 + i];
      if ((st.out >> i) & 1) ctx.g(p, vcc, 1 / 40000); // yarı çift yönlü: ≈ 100 µA zayıf pull-up
      else ctx.g(p, gnd, 1 / 20); // güçlü LOW (25 mA'de ≈ 0,5 V)
    }
    if (st.int) ctx.g(n[PCF.INT], gnd, 1 / 30); // açık savak, aktif LOW
  },
  report(c, st, S) {
    const V = power(S, PCF.VCC, PCF.GND);
    st.inByte = V > 2.3 ? pcfInputs(S, V, st.inByte ?? 0xff) : 0xff;
    let I = 0;
    for (let i = 0; i < 8; i++) if (!((st.out >> i) & 1) && !S.floating(PCF.P0 + i)) I = Math.max(I, (S.v(PCF.P0 + i) - S.v(PCF.GND)) / 20); // LOW uçtan çekilen akım
    return { V, I: 0, P: 0, out: st.out, inByte: st.inByte, int: !!st.int, sinkMax: I };
  },
  check(c, st, r) {
    if (!r || r.V < 2.3) return false;
    if (!st.int && r.inByte !== st.lastRead) {
      st.int = true;
      return true;
    }
    if (st.int && r.inByte === st.lastRead) {
      st.int = false;
      return true;
    }
    return false;
  },
  warn(c, st, r) {
    if (r.V > 6) return `${c.label}: besleme ${F(r.V, 1)} V — PCF8574 en çok 6 V (önerilen 2,5 – 6 V).`;
    if (r.sinkMax > 0.025) return `${c.label}: LOW uçtan ${F(r.sinkMax * 1000, 0)} mA çekiliyor — uç başına en çok 25 mA (toplam 80 mA); seri direnci büyüt.`;
    return null;
  },
};

// ---------------------------------------------------------------- MCP2515 + TJA1050 CAN modülü

export const CANM = { INT: 0, SCK: 1, SI: 2, SO: 3, CS: 4, GND: 5, VCC: 6, H: 7, L: 8 };

const MCP2515 = {
  type: 'mcp2515',
  name: 'CAN veriyolu modülü (MCP2515 + TJA1050)',
  prefix: 'CAN',
  category: CAT,
  desc: 'MCP2515 CAN denetleyicisi (SPI) + TJA1050 hat sürücüsü: Arduino’yu otomobil / endüstri CAN veriyoluna bağlar (CAN 2.0B, 1 Mbit/s’ye kadar). Mesajlar kimlikli (ID) ve en çok 8 baytlıktır; hattaki her düğüm her mesajı görür, filtrelerle seçer. CAN-H / CAN-L iki tel; hattın iki ucunda 120 Ω sonlandırma gerekir (kartta J1 köprüsü). Kristal çoğu modülde 8 MHz’tir — kodda MCP_8MHZ seçilmezse bit hızı yanlış olur. mcp_can kütüphanesiyle sürülür; TJA1050 5 V ister.',
  terminals: [...['INT', 'SCK', 'SI', 'SO', 'CS', 'GND', 'VCC'].map((name, i) => ({ x: -4, z: -1.5 + i * 0.5, name })), { x: 4, z: -0.5, name: 'H' }, { x: 4, z: 0.5, name: 'L' }],
  prunable: true,
  defaults: () => ({ xtal: 8, term: true }),
  schema: [
    { key: 'xtal', label: 'Kristal', kind: 'select', options: [[8, '8 MHz (çoğu modül)'], [16, '16 MHz']] },
    { key: 'term', label: 'J1 sonlandırma (120 Ω)', kind: 'toggle', on: '🔌 J1 köprüsünü çıkar', off: '🔌 J1 köprüsünü tak' },
  ],
  initState: () => ({ inbox: [] }),
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    const vcc = n[CANM.VCC];
    const gnd = n[CANM.GND];
    ctx.g(vcc, gnd, 0.015 / 5); // MCP2515 ≈ 5 mA + TJA1050 çekinik ≈ 10 mA
    drive(ctx, n[CANM.H], gnd, vcc, 0.5, 25000); // çekinik (recessive) ≈ VCC/2
    drive(ctx, n[CANM.L], gnd, vcc, 0.5, 25000);
    if (c.props.term) ctx.g(n[CANM.H], n[CANM.L], 1 / 120);
    if (ctx.v(vcc) - ctx.v(gnd) > 2.7) ctx.g(n[CANM.INT], st.inbox?.length ? gnd : vcc, 1 / 100);
  },
  report(c, st, S) {
    const V = power(S, CANM.VCC, CANM.GND);
    return { V, I: V > 3 ? 0.015 : 0, P: 0, pending: st.inbox?.length || 0, tx: st.tx || 0, rx: st.rx || 0 };
  },
  warn(c, st, r) {
    if (r.V > 5.5) return `${c.label}: besleme ${F(r.V, 1)} V — TJA1050 en çok 5,25 V.`;
    if (r.V > 0.5 && r.V < 4.5) return `${c.label}: besleme ${F(r.V, 1)} V — TJA1050 hat sürücüsü 5 V ister; 3,3 V’ta CAN hattı sürülemez.`;
    if (st.noTerm) return `${c.label}: CAN hattında 120 Ω sonlandırma yok — mesajlar onaylanmıyor (ACK hatası). Hattın iki ucundaki modülde J1’i tak.`;
    if (st.bitErr) return `${c.label}: hattaki düğümlerin bit hızları uyuşmuyor (kristal ayarı: modülde ${c.props.xtal} MHz) — mcp_can begin() içinde doğru MCP_8MHZ / MCP_16MHZ ve aynı CAN_xxxKBPS seç.`;
    return null;
  },
};

const COMM = [USBTTL, MAX485, HC12, LORA, ESP01, SIM800, LEVELSHIFT, TCA9548, PCF8574_PART, MCP2515];

export const PARTS = [...POWER, ...COMM];
for (const d of PARTS) DEFS.set(d.type, d);

// ======================================================================== BİLGİ KARTLARI

const S = (specs, pins, principle, usage, cautions) => ({ specs, pins, principle, usage, cautions });
const PWR_PINS = { 'IN+': 'Giriş + (kaynak)', 'IN−': 'Giriş − (toprak)', 'OUT+': 'Çıkış + (yük)', 'OUT−': 'Çıkış − (girişin − ucuyla ortak)' };

export const SHEETS = {
  xl6009: S(
    [['Topoloji', 'Asenkron yükseltici (boost), 400 kHz'], ['Giriş', '3 – 32 V (modül 5 – 32 V önerilir)'], ['Çıkış', '5 – 35 V (çok turlu trimpot)'], ['Anahtar akımı', '4 A sınır (XL6009E1, iç MOSFET)'], ['Verim', '≈ %88 – 94'], ['Diyot', 'SS34 Schottky (≈ 0,45 V)'], ['Boyut', '43 × 21 × 14 mm']],
    PWR_PINS,
    'Anahtar iletimdeyken bobinde enerji birikir, kesimde bobin gerilimi girişin üstüne eklenip Schottky diyot üzerinden çıkış kondansatörüne aktarılır. Geri besleme 1,25 V referansla trimpotun ayarladığı oranı karşılaştırıp görev oranını değiştirir. Çıkış girişin altına inemez: anahtar dursa da giriş diyottan çıkışa geçer.',
    ['5 V USB’den 12 V üretme', 'Tek Li-ion hücreden 9 – 12 V', 'LED şerit ve küçük motor besleme'],
    ['Akım sınırı anahtar akımıdır: çıkış gücü ≈ Vgiriş × 3,4 A × 0,9 ile sınırlıdır.', 'Ayarı yükü bağlamadan yap; trimpot ilk geldiğinde çıkış yüksek olabilir.', 'Giriş ile çıkış toprağı ortaktır; ters kutup korumalı değildir.'],
  ),
  xl4015: S(
    [['Topoloji', 'Asenkron düşürücü (buck), 180 kHz'], ['Giriş', '8 – 36 V'], ['Çıkış', '1,25 – 32 V (CV trimpotu)'], ['Akım', '0 – 5 A ayarlı (CC trimpotu), 75 W’a kadar'], ['Verim', '≈ %90 – 96'], ['Düşüm', 'Vgiriş − Vçıkış ≥ ≈ 0,3 V + 0,15 Ω × I'], ['Göstergeler', 'Kırmızı CC/şarj, mavi dolu (≈ %10 akım altı)']],
    PWR_PINS,
    'Yüksek taraf anahtar girişten bobine darbe verir, kesimde akım Schottky diyot (SS54) üzerinden döner. İki ayrı geri besleme döngüsü vardır: gerilim (CV) ve 0,05 Ω şönt + LM358 ile ölçülen akım (CC). Hangisi önce sınıra ulaşırsa denetimi o alır; bu yüzden Li-ion şarjı ve LED sürmede sabit akım kaynağı olarak kullanılabilir.',
    ['Akü / Li-ion şarj cihazı (CC/CV)', 'Güç LED’i sabit akım sürücüsü', '12 – 24 V’tan 5 V / 3 A çok kanallı besleme'],
    ['3 A üstünde soğutucu ve hava akışı gerekir.', 'CC ayarını çıkışı kısa devre edip ampermetreyle yap.', 'Girişi ters bağlama; modülde koruma diyotu yok.'],
  ),
  mp1584: S(
    [['Topoloji', 'Senkron olmayan düşürücü, 1,5 MHz (ayar: 340 kHz’e kadar)'], ['Giriş', '4,5 – 28 V'], ['Çıkış', '0,8 – 20 V (trimpot)'], ['Akım', '3 A sürekli (tepe 3,5 A, akım sınırı)'], ['Verim', '≈ %85 – 92'], ['En büyük görev', '≈ %92 (düşüm ≈ 0,5 V + 0,2 Ω × I)'], ['Boyut', '22 × 17 × 4 mm']],
    PWR_PINS,
    'MP1584EN içindeki 0,15 Ω yüksek taraf MOSFET’i yüksek frekansta anahtarlar; küçük bobin ve seramik kondansatörlerle çok küçük boyutta 3 A verir. Akım modlu denetim çevrim çevrim akımı sınırlar; düşük yükte darbe atlama kipiyle verim korunur.',
    ['Drone / RC araçta 3S LiPo’dan 5 V', 'Raspberry Pi ve ESP32 besleme', 'SIM800L için 4,0 V üretme'],
    ['Küçük kart ısınır: 2 A üstünde sürekli çalışmada sıcaklığı izle.', 'Trimpot çok hassastır; çıkışı ölçerek yavaş çevir.', 'Girişte ani gerilim (araç aküsü) için TVS ekle; 28 V aşılmasın.'],
  ),
  bms: S(
    [['Hücre', '2S (7,4 V) / 3S (11,1 V) Li-ion'], ['Aşırı şarj kesme', '4,25 V ± 0,05 V (dönüş 4,15 V)'], ['Aşırı deşarj kesme', '2,8 V (dönüş 3,0 V)'], ['Aşırı akım', '≈ 10 A (ayarlı varsayım; kartlara göre 5 – 20 A)'], ['Kısa devre', 'µs düzeyinde kesme'], ['MOSFET Rds(on)', '≈ 20 mΩ (iki yönlü seri çift)'], ['Bekleme akımı', '< 10 µA']],
    { 'B−': 'İlk hücrenin − ucu (paket −)', BM: '2S: iki hücre arası', B1: '3S: 1. – 2. hücre arası', B2: '3S: 2. – 3. hücre arası', 'B+': 'Paket + (son hücre +)', 'P−': 'Yük / şarj cihazı −', 'P+': 'Yük / şarj cihazı + (B+ ile aynı)' },
    'Her hücrenin gerilimi koruma entegresiyle (ör. S-8254, HY2120) ayrı izlenir. Hücrelerden biri sınırı aşınca P− yolundaki MOSFET çifti açılır: aşırı şarjda yalnız şarj yolu, aşırı deşarj ve aşırı akımda deşarj yolu kesilir. Yük kaldırılınca (P− serbest kalınca) koruma kendini sıfırlar.',
    ['18650 tabanlı 2S / 3S paket koruması', 'Robot ve el aleti aküsü', 'Taşınabilir güç kaynağı'],
    ['Denge (balans) yapmaz — hücreler önceden eşit gerilimde bağlanmalı.', 'Önce B−, sonra sırayla orta uçlar, en son B+ bağlanır.', 'Şarj cihazı CC/CV ve doğru gerilimde (2S 8,4 V, 3S 12,6 V) olmalı.'],
  ),
  mb102: S(
    [['Giriş', 'USB 5 V ya da 6,5 – 12 V DC (5,5 × 2,1 mm jak)'], ['Çıkışlar', '5 V ve 3,3 V (her ray jumper’la seçilir)'], ['Regülatör', 'AMS1117-5.0 + AMS1117-3.3'], ['Akım', '< 700 mA toplam (≈ 1 A sınır, ısıl sınırlı)'], ['Düşüm', 'AMS1117 ≈ 1,1 – 1,3 V'], ['Anahtar', 'Açma-kapama düğmesi + yeşil LED'], ['Uyum', 'MB102 830 delikli breadboard']],
    { 'A−': 'Üst ray − (toprak)', 'A+': 'Üst ray + (jumper: 5 V / 3,3 V / kapalı)', 'B+': 'Alt ray + (jumper: 5 V / 3,3 V / kapalı)', 'B−': 'Alt ray − (toprak)' },
    'Jak girişinden gelen gerilim ters kutup diyotundan geçip AMS1117-5.0 ile 5 V’a, 5 V da AMS1117-3.3 ile 3,3 V’a düşürülür. USB girişinde 5 V doğrudan rayı besler. Her rayın jumper’ı 5 V, 3,3 V ya da kapalı seçilebilir; böylece aynı breadboard’da 5 V ve 3,3 V devre kurulur.',
    ['Breadboard prototip beslemesi', '5 V Arduino + 3,3 V sensör karışık devreler', 'Pil / adaptörle taşınabilir deneme'],
    ['12 V girişte 5 V’tan 300 mA çekmek regülatörde ≈ 2 W ısı yapar — 9 V adaptör kullan.', 'USB girişinden regülatör geçmez; 3,3 V rayı yine AMS1117-3.3’ten gelir.', 'Modülü breadboard’a ters takma: rayların + / − işaretlerine bak.'],
  ),
  cn3791: S(
    [['Topoloji', 'PWM düşürücü Li-ion şarj denetleyici, 300 kHz'], ['Giriş (panel)', '4,5 – 28 V (önerilen 6 – 24 V Voc)'], ['Şarj gerilimi', '4,2 V ± %1 (1S Li-ion)'], ['Şarj akımı', '2 A’e kadar (0,06 Ω / RCS ile)'], ['MPPT', 'VMPPT ucu 1,205 V referans — panel gerilimi bölücüyle sabitlenir'], ['Ön şarj', 'Vbat < 2,9 V iken %17,5 akım'], ['Yeniden şarj', 'Vbat < 4,05 V'], ['Göstergeler', 'Kırmızı şarj, yeşil dolu']],
    { 'PV+': 'Güneş paneli +', 'PV−': 'Güneş paneli −', 'BAT+': 'Li-ion hücre +', 'BAT−': 'Li-ion hücre −' },
    'Panel geriliminin, çıkış akımının ve pil geriliminin üç ayrı döngüsü vardır. Panel gerilimi ayarlı MPPT gerilimine inerse şarj akımı azaltılır; böylece panel en güçlü çalışma noktasında tutulur. Pil CC (sabit akım) ile 4,2 V’a kadar dolar, sonra CV (sabit gerilim) ile akım azalır; ≈ C/10 altında “dolu” durumuna geçer.',
    ['Güneş enerjili sensör düğümü', 'Bahçe lambası / izleme kamerası', 'Uzak hava istasyonu'],
    ['MPPT gerilimini panelin Vmp değerine göre seç (≈ 0,8 × Voc).', 'Yalnız tek hücre (1S) Li-ion içindir; LiFePO4 / kurşun asit için değildir.', 'Pil bağlamadan panel bağlama — çıkış açık devrede dalgalanır.'],
  ),
  panelvolt: S(
    [['Gösterge', '3 haneli, 0,36″ kırmızı 7 segment'], ['Ölçüm', '0 – 100 V DC'], ['Çözünürlük', '0,01 V (< 10 V), 0,1 V (< 100 V)'], ['Doğruluk', '≈ ±%1 ± 1 hane'], ['Besleme', '3,5 – 30 V, ≈ 16 mA (3 telli)'], ['Giriş direnci', '≈ 100 kΩ'], ['Boyut', '23 × 15 mm (kesit 22,5 × 14,5 mm)']],
    { 'V+': 'Gösterge beslemesi + (kırmızı)', GND: 'Ortak toprak (siyah)', 'ÖLÇ': 'Ölçülen gerilim girişi (sarı)' },
    'Ölçüm girişi bir direnç bölücüden geçip küçük bir mikrodenetleyicinin ADC’sine gelir; okunan değer ondalık noktası otomatik kayan 3 haneli göstergede gösterilir. Göstergenin kendi beslemesi ayrıdır, böylece 0 V’a yakın gerilimler de ölçülür.',
    ['Ayarlı güç kaynağı çıkış göstergesi', 'Akü / panel gerilimi izleme', 'Proje kutusu ön paneli'],
    ['Beslemesi 3,5 V altına inerse gösterge söner.', 'Toprak ölçülen devreyle ortak olmalı; ayrı toprakta okuma yanlış olur.', '100 V üstü girişi bozar; AC ölçmez.'],
  ),
  usbttl: S(
    [['Entegre', 'CH340G (12 MHz kristal) / CP2102'], ['Baud', '50 bps – 2 Mbps (CH340G), 300 bps – 1 Mbps (CP2102)'], ['Lojik', '5 V ya da 3,3 V (jumper)'], ['VCC çıkışı', 'USB 5 V (≈ 500 mA) ya da 3,3 V (≈ 50 – 100 mA)'], ['Ek sinyaller', 'DTR (otomatik reset), CTS'], ['Sürücü', 'Windows için CH340 / CP210x sürücüsü'], ['Bağlantı', 'Mini / mikro USB, 6 pin 2,54 mm']],
    { DTR: 'Data Terminal Ready — 100 nF ile Pro Mini RESET’e (otomatik yükleme)', RXD: 'Veri girişi ← hedefin TX’i', TXD: 'Veri çıkışı → hedefin RX’i', VCC: 'Besleme çıkışı (5 V / 3,3 V)', CTS: 'Clear To Send girişi (akış denetimi, genelde boş)', GND: 'Toprak (hedefle ortak)' },
    'USB üzerinden gelen veriyi asenkron seri (UART) sinyale çevirir: bilgisayarda bir COM portu görünür, terminal programı (Seri Monitör, PuTTY) bu porttan yazıp okur. TX/RX çapraz bağlanır; toprak mutlaka ortaktır.',
    ['Arduino Pro Mini / ESP-01 programlama', 'GPS, HC-05, SIM800L gibi modülleri bilgisayardan AT komutuyla deneme', 'Gömülü sistem hata ayıklama konsolu'],
    ['TX → RX, RX → TX bağla; TX → TX çalışmaz.', '3,3 V modüller (ESP-01) için jumper’ı 3,3 V’a al.', 'Baud hızı iki tarafta aynı olmalı; değilse çöp karakter görünür.'],
  ),
  max485: S(
    [['Standart', 'TIA/EIA-485 (RS-485), yarı çift yönlü'], ['Hız', '2,5 Mbps’e kadar'], ['Hat uzunluğu', '≈ 1200 m (düşük hızda)'], ['Düğüm', '32 birim yük'], ['Besleme', '4,75 – 5,25 V, ≈ 0,3 – 0,9 mA (boşta)'], ['Diferansiyel çıkış', '≥ 1,5 V (54 Ω yükte)'], ['Alıcı eşiği', '±200 mV'], ['Sonlandırma', '120 Ω (kartta R7)']],
    { RO: 'Alıcı çıkışı → kartın RX’i', RE: 'Alıcı etkin (aktif LOW)', DE: 'Sürücü etkin (aktif HIGH)', DI: 'Sürücü girişi ← kartın TX’i', VCC: 'Besleme 5 V', B: 'Ters hat (B / D−)', A: 'Düz hat (A / D+)', GND: 'Toprak' },
    'Veri, A ve B telleri arasındaki gerilim farkıyla taşınır: A > B lojik 1, A < B lojik 0. Ortak mod gürültüsü iki tele eşit bindiğinden fark değişmez; bu sayede bükümlü çiftle uzun mesafe ve endüstriyel ortamda haberleşilir. Aynı hatta yalnız bir sürücü konuşmalıdır.',
    ['Modbus RTU endüstriyel ağ', 'Uzak sensör / röle kartlarıyla haberleşme', 'DMX512 sahne ışığı'],
    ['DE/RE’yi göndermeden önce HIGH, gönderim bitince (Serial.flush()) LOW yap.', 'Yalnız hattın iki ucundaki modülde 120 Ω kalsın; ara düğümlerde R7’yi sök.', 'A–A, B–B bağla; toprak teli de çekilmesi önerilir.'],
  ),
  hc12: S(
    [['Yonga', 'SI4463 + STM8S003'], ['Frekans', '433,4 – 473,0 MHz, 100 kanal (400 kHz aralık)'], ['Verici gücü', '−1 … +20 dBm (P1 – P8)'], ['Duyarlılık', '≈ −117 dBm (FU3, 5 kbps hava hızı)'], ['Menzil', '≈ 1000 m açık alan (FU3), 1800 m (FU4)'], ['Besleme', '3,2 – 5,5 V; alıcı 16 mA, verici ≈ 100 mA'], ['Seri', '1200 – 115200 baud (varsayılan 9600 8N1)']],
    { VCC: 'Besleme 3,2 – 5,5 V', GND: 'Toprak', RXD: 'Seri giriş ← kart TX', TXD: 'Seri çıkış → kart RX', SET: 'LOW: AT komut kipi; boş/HIGH: şeffaf iletim' },
    'Modül kartın seri portundan aldığı baytları paketleyip GFSK modülasyonla yayınlar; aynı kanal ve kipteki tüm HC-12’ler paketi alıp TXD’den çıkarır. Kullanıcı için iki kart arasında “kablosuz seri kablo” gibidir. FU kipleri hava hızı / menzil dengesini değiştirir.',
    ['İki Arduino arasında kablosuz veri', 'Uzak sensör / sulama denetimi', 'Telemetri ve uzaktan kumanda'],
    ['Her iki modülün kanal, FU kipi ve baud hızı aynı olmalı.', 'Verirken 100 mA çeker; 3,3 V regülatörden beslerken ≥ 22 µF kondansatör ekle.', 'Antensiz (yay telsiz) menzil çok kısalır; ülke frekans düzenlemelerine uy.'],
  ),
  sx1278: S(
    [['Yonga', 'Semtech SX1278 (Ai-Thinker Ra-02)'], ['Frekans', '410 – 525 MHz (433 MHz)'], ['Modülasyon', 'LoRa (SF6 – SF12), FSK/OOK'], ['Verici gücü', '+18 dBm’e kadar (PA_BOOST)'], ['Duyarlılık', '−137 dBm (SF12, 125 kHz)'], ['Akım', 'Verirken ≈ 120 mA, alırken ≈ 11 mA, uyku 0,2 µA'], ['Besleme', '1,8 – 3,7 V (3,3 V)'], ['Arayüz', 'SPI (10 MHz’e kadar), 1,27 mm pin aralığı']],
    { GND: 'Toprak', '3.3V': 'Besleme 3,3 V', RST: 'Reset (aktif LOW)', DIO0: 'Kesme: RxDone / TxDone', NSS: 'SPI çip seçme (CS)', MOSI: 'SPI veri girişi', MISO: 'SPI veri çıkışı', SCK: 'SPI saat' },
    'LoRa, chirp yayılı spektrum modülasyonudur: her sembol frekansı doğrusal kayan bir “chirp” ile taşınır. Yayılma katsayısı (SF) büyüdükçe veri hızı düşer ama gürültünün altındaki (negatif SNR) sinyaller bile çözülebilir; bu da kilometrelerce menzil sağlar.',
    ['Uzak sensör ağları (tarım, su seviyesi)', 'Kilometrelerce menzilli telemetri', 'LoRaWAN düğümü (ağ geçidiyle)'],
    ['5 V’a bağlama; lojik uçları da 3,3 V’tur (5 V Arduino’da seviye dönüştürücü önerilir).', 'Anten takmadan verici kipine geçme.', 'İki tarafın frekans, SF, BW, CR ve senkron sözcüğü aynı olmalı.'],
  ),
  esp01: S(
    [['Yonga', 'ESP8266EX, 80/160 MHz, 1 MB flaş'], ['Wi-Fi', '802.11 b/g/n, 2,4 GHz, WPA/WPA2'], ['Besleme', '3,0 – 3,6 V; ortalama ≈ 80 mA, tepe ≈ 170 – 300 mA'], ['Lojik', '3,3 V (5 V toleranslı değil)'], ['Yazılım', 'AT komut yazılımı (115200 baud)'], ['G/Ç', 'GPIO0, GPIO2 (+ TX/RX)'], ['Boyut', '24,8 × 14,3 mm, 2 × 4 pin']],
    { TXD: 'Seri çıkış → kart RX', EN: 'Yonga etkin (CH_PD), HIGH', RST: 'Reset (aktif LOW)', VCC: 'Besleme 3,3 V', GND: 'Toprak', GPIO2: 'G/Ç; açılışta HIGH olmalı', GPIO0: 'G/Ç; açılışta LOW = flaş yazma kipi', RXD: 'Seri giriş ← kart TX (3,3 V!)' },
    'Modül, AT yazılımıyla bir “Wi-Fi modemi” gibi davranır: Arduino seri porttan metin komutları gönderir (AT+CWJAP ağa bağlan, AT+CIPSTART TCP aç, AT+CIPSEND veri gönder); modül “OK”, “+IPD” gibi yanıtlarla döner. Gerekirse kendi başına Arduino çekirdeğiyle programlanabilir.',
    ['Arduino Uno’ya Wi-Fi ekleme', 'IoT veri gönderme (HTTP, MQTT)', 'Uzaktan röle denetimi'],
    ['Uno’nun 3V3 ucundan besleme yetmez; ayrı 3,3 V regülatör kullan.', 'Arduino TX → ESP RX hattına bölücü koy.', 'Mavi ESP-01’de EN’i HIGH’a çek; aksi halde yonga çalışmaz.'],
  ),
  sim800l: S(
    [['Yonga', 'SIMCom SIM800L, dörtlü bant GSM 850/900/1800/1900'], ['Besleme', '3,4 – 4,4 V (önerilen 4,0 V)'], ['Akım', 'Boşta ≈ 20 mA, yayın darbesi 2 A’e kadar'], ['Lojik', '2,8 V (5 V toleranslı değil)'], ['Arayüz', 'UART, otomatik baud (1200 – 115200)'], ['Özellikler', 'SMS, ses araması, GPRS sınıf 12'], ['SIM', 'Mikro / nano SIM yuvası']],
    { NET: 'Anten (sarmal anten lehim noktası)', VCC: 'Besleme 3,4 – 4,4 V', RST: 'Reset (aktif LOW)', RXD: 'Seri giriş ← kart TX', TXD: 'Seri çıkış → kart RX', GND: 'Toprak' },
    'Modül cep telefonunun radyo kısmıdır: SIM kartla operatörün ağına kaydolur ve seri porttan gelen AT komutlarıyla SMS gönderir, arama yapar, GPRS veri bağlantısı açar. Gelen SMS ve aramalar “+CMTI”, “RING” gibi sonuç kodlarıyla bildirilir.',
    ['SMS ile uzaktan alarm / bildirim', 'SMS komutuyla röle aç-kapa', 'GPRS ile şebeke olmayan yerde veri'],
    ['5 V’a bağlama; 4 V ayarlı düşürücü ya da Li-ion hücre kullan.', 'Kalın, kısa güç kablosu ve 470 – 1000 µF kondansatör ekle; yoksa 2 A darbede resetlenir.', 'Lojik 2,8 V’tur: Arduino TX’ine bölücü koy.'],
  ),
  levelshift: S(
    [['Kanal', '4 çift yönlü'], ['Transistör', 'BSS138 N-MOSFET (Vth ≈ 1,3 V)'], ['Pull-up', '10 kΩ (her iki tarafta)'], ['LV', '1,8 – 5 V (LV < HV)'], ['HV', '≈ 5 V (en çok ≈ 10 V)'], ['Hız', '≈ 400 kHz (I2C hızlı kip)'], ['Boyut', '13 × 15 mm, 2 × 6 pin']],
    { LV1: 'Düşük gerilim kanal 1', LV2: 'Düşük gerilim kanal 2', LV: 'Düşük gerilim besleme (ör. 3,3 V)', GND: 'Toprak (iki taraf ortak)', LV3: 'Düşük gerilim kanal 3', LV4: 'Düşük gerilim kanal 4', HV1: 'Yüksek gerilim kanal 1', HV2: 'Yüksek gerilim kanal 2', HV: 'Yüksek gerilim besleme (ör. 5 V)', HV3: 'Yüksek gerilim kanal 3', HV4: 'Yüksek gerilim kanal 4' },
    'MOSFET’in kapısı LV’ye bağlıdır. LV tarafı HIGH iken Vgs ≈ 0, transistör kapalıdır ve her taraf kendi pull-up’ıyla kendi seviyesinde HIGH’dır. LV tarafı LOW çekilince Vgs = LV olur, transistör iletir ve HV tarafı da LOW olur. HV tarafı LOW çekilince gövde diyotu LV tarafını ≈ 0,6 V’a indirir, transistör iletime geçer ve LV tarafı tam LOW olur.',
    ['3,3 V sensörü 5 V Arduino’ya I2C ile bağlama', 'ESP / Raspberry Pi ile 5 V modül arası UART', 'Tek telli (DHT, DS18B20) seviye uyarlama'],
    ['Hem LV hem HV beslenmeli; ikisi de GND’de ortak olmalı.', 'Yükselen kenar 10 kΩ ile yavaştır; hızlı SPI / WS2812 için 74AHCT125 kullan.', 'Pull-up’lar akım verir; çıkış sürme gücü düşüktür (LED sürme).'],
  ),
  tca9548a: S(
    [['Kanal', '8 çift yönlü I2C alt hattı'], ['Adres', '0x70 – 0x77 (A0 – A2)'], ['Besleme', '1,65 – 5,5 V'], ['Hız', '400 kHz’e kadar'], ['Geçiş direnci', '≈ 20 Ω (Ron, tipik)'], ['Reset', 'RST LOW → bütün kanallar kapanır'], ['Kart', 'Ana hat 10 kΩ pull-up’lı, A0 – A2 10 kΩ ile GND’ye']],
    { VIN: 'Besleme 1,65 – 5,5 V', GND: 'Toprak', SDA: 'Ana I2C veri (kartın SDA’sı)', SCL: 'Ana I2C saat (kartın SCL’si)', RST: 'Reset (aktif LOW, kartta pull-up)', A0: 'Adres biti 0', A1: 'Adres biti 1', A2: 'Adres biti 2', ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => [[`SD${k}`, `Kanal ${k} veri`], [`SC${k}`, `Kanal ${k} saat`]])) },
    'Entegrenin tek bir kontrol kaydı vardır: kaydın her biti bir kanalın geçiş MOSFET’lerini açar. Kart önce çoklayıcının adresine kanal maskesini yazar, sonra hedef modülün adresiyle normal haberleşir; kapalı kanallardaki modüller ana hattı görmez. Böylece aynı adresli modüller ayrı kanallara takılarak birlikte kullanılır.',
    ['İki / sekiz aynı adresli OLED veya sensör', '3,3 V ve 5 V I2C bölümlerini ayırma', 'Uzun I2C hattını parçalara bölme'],
    ['Alt kanallarda pull-up yoksa (çoğu modülde vardır) 4,7 – 10 kΩ ekle.', 'Aynı anda birden çok kanalı açarken aynı adresli modüller çakışır.', 'Çoklayıcının kendi adresi (0x70) diğer modüllerle çakışmamalı.'],
  ),
  pcf8574: S(
    [['G/Ç', '8 yarı çift yönlü (quasi-bidirectional) uç'], ['Adres', '0x20 – 0x27 (PCF8574A: 0x38 – 0x3F)'], ['Besleme', '2,5 – 6 V, ≈ 10 µA bekleme'], ['LOW çıkış', '25 mA çeker (toplam ≤ 80 mA)'], ['HIGH çıkış', '≈ 100 µA zayıf akım kaynağı (+ kısa güçlü darbe)'], ['Kesme', 'INT açık savak, aktif LOW'], ['Hız', '100 kHz I2C']],
    { VCC: 'Besleme 2,5 – 6 V', GND: 'Toprak', SDA: 'I2C veri', SCL: 'I2C saat', INT: 'Kesme çıkışı (giriş değişince LOW)', P0: 'G/Ç ucu 0', P1: 'G/Ç ucu 1', P2: 'G/Ç ucu 2', P3: 'G/Ç ucu 3', P4: 'G/Ç ucu 4', P5: 'G/Ç ucu 5', P6: 'G/Ç ucu 6', P7: 'G/Ç ucu 7' },
    'Kart I2C ile bir bayt yazar; her bit bir ucun çıkış mandalıdır. 0 yazılan uç güçlü N-MOSFET ile toprağa çekilir, 1 yazılan uç yalnız zayıf bir akım kaynağıyla HIGH tutulur. Okumada uçların gerçek seviyeleri okunur; bu yüzden HIGH (1) yazılmış ve dışarıdan LOW’a çekilen uç 0 okunur. Herhangi bir giriş değişince INT LOW olur, okuma yapılınca bırakılır.',
    ['16×2 LCD I2C sırt çantası', 'Az pinli kartta (ESP-01) tuş takımı / röle sürme', 'Çoklu buton okuma (INT ile)'],
    ['LED’i Pn’den GND’ye değil, VCC → direnç → Pn olarak bağla (HIGH akımı çok zayıf).', 'Giriş okumadan önce o uca 1 yaz.', 'Aynı hatta adresleri farklı olmalı (A0 – A2 köprüleri).'],
  ),
  mcp2515: S(
    [['Denetleyici', 'MCP2515 (CAN 2.0B, SPI 10 MHz)'], ['Hat sürücü', 'TJA1050 (5 V)'], ['Hız', '1 Mbit/s’e kadar (8 MHz kristalle 500 kbit/s)'], ['Kristal', '8 MHz (bazı kartlarda 16 MHz)'], ['Tampon', '3 gönderme, 2 alma; 2 maske, 6 filtre'], ['Besleme', '5 V, ≈ 5 mA + TJA1050 ≈ 10 – 70 mA'], ['Sonlandırma', '120 Ω (J1 köprüsü)']],
    { INT: 'Kesme (mesaj geldiğinde LOW)', SCK: 'SPI saat', SI: 'SPI veri girişi (MOSI)', SO: 'SPI veri çıkışı (MISO)', CS: 'SPI çip seçme', GND: 'Toprak', VCC: 'Besleme 5 V', H: 'CAN-H', L: 'CAN-L' },
    'CAN veriyolunda her düğüm aynı iki tele bağlıdır. Çekinik (1) durumda iki tel de ≈ 2,5 V’tadır; baskın (0) durumda CAN-H ≈ 3,5 V, CAN-L ≈ 1,5 V olur. Aynı anda gönderen düğümler kimlik (ID) bitleriyle tahkim yapar: düşük ID kazanır. Alıcılar her mesajı onaylar (ACK); onay gelmezse gönderen tekrar dener.',
    ['Otomobil OBD-II verisi okuma', 'Robot / endüstriyel çok düğümlü ağ', 'Batarya yönetim sistemleri'],
    ['Kodda kristal frekansını modüle göre seç (çoğunlukla MCP_8MHZ).', 'Hattın yalnız iki ucunda 120 Ω olmalı (toplam ≈ 60 Ω).', 'Tüm düğümler aynı bit hızında olmalı.'],
  ),
};

export const PRICES = { xl6009: 35, xl4015: 85, mp1584: 18, bms: 45, mb102: 30, cn3791: 120, panelvolt: 40, usbttl: 55, max485: 25, hc12: 140, sx1278: 210, esp01: 70, sim800l: 190, levelshift: 15, tca9548a: 60, pcf8574: 45, mcp2515: 75 };

export const EN = {
  xl6009: 'Boost converter module (XL6009)',
  xl4015: '5 A buck converter, CC/CV (XL4015)',
  mp1584: 'Mini buck converter (MP1584)',
  bms: '2S / 3S Li-ion protection board (BMS)',
  mb102: 'Breadboard power module (MB102, 5 V / 3.3 V)',
  cn3791: 'Solar Li-ion charger with MPPT (CN3791)',
  panelvolt: '3-digit panel voltmeter',
  usbttl: 'USB-TTL serial adapter (CH340G / CP2102)',
  max485: 'RS-485 module (MAX485)',
  hc12: 'Wireless serial module (HC-12, 433 MHz)',
  sx1278: 'LoRa module (Ra-02, SX1278, 433 MHz)',
  esp01: 'Wi-Fi module (ESP-01, ESP8266)',
  sim800l: 'GSM module (SIM800L)',
  levelshift: 'Logic level converter (BSS138, 4 channels)',
  tca9548a: 'I2C multiplexer (TCA9548A, 8 channels)',
  pcf8574: 'I/O expander (PCF8574, I2C)',
  mcp2515: 'CAN bus module (MCP2515 + TJA1050)',
};

export const GLYPHS = { xl6009: '⏫', xl4015: '⏬', mp1584: '🔻', bms: '🛡️', mb102: '🔌', cn3791: '☀️', panelvolt: '🔢', usbttl: '🔁', max485: '🔀', hc12: '📻', sx1278: '📡', esp01: '📶', sim800l: '📱', levelshift: '↕️', tca9548a: '🔱', pcf8574: '🎛️', mcp2515: '🚌' };
