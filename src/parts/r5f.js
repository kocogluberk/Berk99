// r5f yeni parçalar: şebeke / pano elemanları (otomatik sigorta, kaçak akım rölesi, kontaktör, termik röle, zaman rölesi,
// bimetal termostat, dimmer, E27 akkor ampul, neon lamba), elektromekanik parçalar (reed röle, mandallı röle, 4 kanallı
// röle kartı, acil stop, şamandıra anahtarı) ve bağlantı elemanları (XT60, JST-XH).
// Dışa aktarımlar kayıt dosyalarına bağlıdır (parts/index.js, datasheets.js, prices.js, i18n.js, ui/library.js).
import { clamp, diodeParams, stampDiode, diodeIV } from './util.js';
import { row, power, inputOf } from './v9.js';

const SW_R = 1e-3;
const OPEN_G = 1e-9;
const snapI = (I) => (Math.abs(I) < 1e-9 ? 0 : I);
const sq = (x) => x * x;
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
/** Birinci derece süzgeç katsayısı */
const lp = (dt, tau) => 1 - Math.exp(-(dt || 0) / tau);

/** Güvenli dokunma sınırı: ~50 V AC (tepe ≈ 70 V) üstü şebeke gibi tehlikelidir. */
export const MAINS_PEAK = 70;
/** Uçlardaki en yüksek anlık gerilim (toprağa / referansa göre) */
function nodePeak(S, n) {
  let m = 0;
  for (let t = 0; t < n; t++) if (!S.floating(t)) m = Math.max(m, Math.abs(S.v(t)));
  return m;
}
/** Tepe tutucu (100 ms'de söner): AC sıfır geçişlerinde uyarı kaybolmasın */
function holdPeak(st, S, n, dt) {
  const v = nodePeak(S, n);
  st.vpk = Math.max(v, (st.vpk || 0) * Math.exp(-(dt || 0) / 0.1));
}
const mainsMsg = (c, vpk) => `${c.label}: şebeke gerilimi (tepe ≈ ${Math.round(vpk)} V) — gerçekte öldürücü. Bağlantıyı yalnız yetkili elektrikçi, sigorta kapalı ve gerilimsizlik ölçülerek yapar.`;

/** Gerilimin karesinin süzülmüş ortalaması → RMS (AC ve DC için aynı) */
function trackRms(st, key, v, dt, tau) {
  st[key] = (st[key] || 0) + (v * v - (st[key] || 0)) * lp(dt, tau);
  return Math.sqrt(st[key]);
}

// ================================================================ otomatik sigorta (MCB)

/** IEC 60898-1 eğrileri: manyetik açma çarpanı (RMS); B 3 – 5 In, C 5 – 10 In aralığının ortası */
export const MCB_CURVES = { B: 4, C: 7.5 };
export const MCB_TAU = 120; // s — bimetal ısıl zaman sabiti (1,45 In → ~3 dk, 2,55 In → ~36 s)
export const MCB_K = 1.3; // termik açma oranı: 1,13 In asla, 1,45 In mutlaka açar
const mcbR = (In) => 0.13 / In; // Ω — kutup direnci (16 A'de ~8 mΩ, ~2 W kayıp)

/** Termik açma süresi (soğuk başlangıç), s */
export function mcbThermalTime(k, tau = MCB_TAU, kt = MCB_K) {
  return k * k <= kt * kt ? Infinity : tau * Math.log(1 / (1 - (kt * kt) / (k * k)));
}

const MCB = {
  type: 'mcb',
  name: 'Otomatik sigorta (MCB, B16)',
  prefix: 'F',
  category: 'Pasif',
  desc: 'Ray tipi otomatik sigorta (IEC 60898, 1 kutup, 17,5 mm modül, 6 kA). İki koruması vardır: bimetal (termik) aşırı yükte dakikalar – saniyeler içinde, bobin (manyetik) kısa devrede milisaniyede açar. B eğrisi 3 – 5 In, C eğrisi 5 – 10 In’de anında atar. Attığında kol aşağı iner; nedeni giderip kolu kaldırarak yeniden kurulur. Çift tıkla: kolu indir/kaldır.',
  terminals: [
    { x: 0, z: -9.5, name: '1' },
    { x: 0, z: 9.5, name: '2' },
  ],
  dynamic: true,
  toggleKey: 'closed',
  defaults: () => ({ curve: 'B', rating: 16, closed: true }),
  schema: [
    { key: 'closed', label: 'Kol', kind: 'toggle', on: 'Kolu indir (aç)', off: 'Kolu kaldır (kapat)' },
    { key: 'curve', label: 'Açma eğrisi', kind: 'select', rebuild: true, options: [['B', 'B (3 – 5 In: priz, aydınlatma)'], ['C', 'C (5 – 10 In: motor, kompresör)']] },
    { key: 'rating', label: 'Anma akımı (In)', kind: 'select', rebuild: true, options: [6, 10, 16, 20, 25, 32].map((a) => [a, `${a} A`]) },
  ],
  initState: () => ({ heat: 0 }),
  stamp(ctx, c, st, e) {
    const [a, b] = e.nodes;
    ctx.g(a, b, c.props.closed ? 1 / mcbR(c.props.rating) : OPEN_G);
  },
  report(c, st, S) {
    const V = S.v(0) - S.v(1);
    const I = c.props.closed ? V / mcbR(c.props.rating) : V * OPEN_G;
    return { V, I: snapI(I), P: Math.abs(V * I), closed: !!c.props.closed, heat: st.heat / (MCB_K * MCB_K), vpk: st.vpk || 0 };
  },
  commit(c, st, S, dt) {
    holdPeak(st, S, 2, dt);
    const I = c.props.closed ? (S.v(0) - S.v(1)) / mcbR(c.props.rating) : 0;
    st.heat += (sq(I / c.props.rating) - st.heat) * lp(dt, MCB_TAU);
    st.irms = trackRms(st, 'i2', I, dt, 0.05);
  },
  check(c, st, r, S, env) {
    if (!env.commit || !c.props.closed) return false;
    const In = c.props.rating;
    const km = MCB_CURVES[c.props.curve] ?? 4;
    // manyetik: anlık akım RMS eşiğinin tepe değerini (√2·k·In) aşarsa; DC'de bu yüzden ~1,4 kat yüksek
    if (Math.abs(r.I) > Math.SQRT2 * km * In) {
      c.props.closed = false;
      env.events.push(`${c.label} manyetik açtı (kısa devre): anlık ${fmt(Math.abs(r.I), 0)} A > ${fmt(Math.SQRT2 * km * In, 0)} A tepe. Arızayı gider, kolu kaldır.`);
      return true;
    }
    if (st.heat >= MCB_K * MCB_K) {
      c.props.closed = false;
      env.events.push(`${c.label} termik açtı (aşırı yük): bimetal ısındı. Yükü azalt, birkaç dakika soğumasını bekle, kolu kaldır.`);
      return true;
    }
    return false;
  },
  warn(c, st, r) {
    if (c.props.closed && st.irms > 1.05 * c.props.rating) return `${c.label}: ${fmt(st.irms)} A > ${c.props.rating} A — aşırı yük; bimetal ısınıyor (%${Math.round(Math.min(100, r.heat * 100))}), sigorta atacak.`;
    if (r.vpk > MAINS_PEAK) return mainsMsg(c, r.vpk);
    return null;
  },
};

// ================================================================ kaçak akım rölesi (RCCB, 2 kutup)

export const RCD_TEST_R = 3900; // Ω — 30 mA modelde test direnci (230 V'ta ~59 mA ≈ 2 IΔn)
const RCD_RC = 2e-3; // Ω — kutup direnci
/** Açma süresi (s): k = kaçak / IΔn. IEC 61008 sınırları: 1× ≤ 300 ms, 2× ≤ 150 ms, 5× ≤ 40 ms */
export const rcdTripTime = (k) => 0.012 + 0.024 / k;

const RCD = {
  type: 'rcd',
  name: 'Kaçak akım rölesi (RCD, 2P 40 A 30 mA)',
  prefix: 'Q',
  category: 'Pasif',
  desc: 'Faz (L) ve nötr (N) akımlarını bir toroid trafodan geçirip farkını ölçer: hattan çıkan akımın bir kısmı nötrden dönmüyorsa (insan vücudu ya da toprak üzerinden kaçak) ≥ 30 mA farkta 40 ms civarında açar. Aşırı yük ve kısa devreye karşı KORUMAZ: önüne otomatik sigorta gerekir. Ayda bir T (test) butonuna basılır. 35 mm (2 modül), DIN ray.',
  terminals: [
    { x: -1.75, z: -9.5, name: 'L giriş' },
    { x: 1.75, z: -9.5, name: 'N giriş' },
    { x: -1.75, z: 9.5, name: 'L çıkış' },
    { x: 1.75, z: 9.5, name: 'N çıkış' },
  ],
  dynamic: true,
  toggleKey: 'closed',
  defaults: () => ({ closed: true, pressed: false, sens: 0.03, rating: 40 }),
  schema: [
    { key: 'closed', label: 'Kol', kind: 'toggle', on: 'Kolu indir (aç)', off: 'Kolu kaldır (kapat)' },
    { kind: 'action', label: 'T test butonuna bas (basılı tut)', action: 'press' },
    { key: 'sens', label: 'Kaçak akım duyarlılığı (IΔn)', kind: 'select', rebuild: true, options: [[0.01, '10 mA (banyo, özel)'], [0.03, '30 mA (hayat koruma)'], [0.3, '300 mA (yangın koruma)']] },
    { key: 'rating', label: 'Anma akımı (In)', kind: 'select', rebuild: true, options: [25, 40, 63].map((a) => [a, `${a} A`]) },
  ],
  initState: () => ({ r2: 0, tt: 0, trip: false }),
  // L ve N yollarına seri 0 V kaynak: akımlar MNA dal bilinmeyeni olarak doğrudan çözülür (fark akımı mA düzeyinde,
  // yük akımı amper düzeyinde: düğüm gerilimi farkından hesaplamak hassasiyet kaybettirir)
  branches: () => 2,
  internalNodes: () => 2,
  stamp(ctx, c, st, e) {
    const [li, ni, lo, no] = e.nodes;
    const [mL, mN] = e.internal;
    ctx.vsrc(e.branches[0], li, mL, 0);
    ctx.vsrc(e.branches[1], no, mN, 0);
    const g = c.props.closed ? 1 / RCD_RC : OPEN_G;
    ctx.g(mL, lo, g);
    ctx.g(mN, ni, g);
    // test devresi: çıkış tarafı L → direnç → giriş tarafı N (akım toroidi tek yönde geçer → yapay kaçak)
    if (c.props.pressed) ctx.g(lo, ni, 1 / ((RCD_TEST_R * 0.03) / c.props.sens));
  },
  report(c, st, S) {
    const iL = S.br(0);
    const iN = S.br(1);
    const V = S.v(0) - S.v(1);
    return { V, I: snapI(iL), P: 0, residual: snapI(iL - iN), leak: Math.max(Math.sqrt(st.r2 || 0), (st.rpk || 0) / Math.SQRT2), closed: !!c.props.closed, vpk: st.vpk || 0, irms: st.irms || 0 };
  },
  commit(c, st, S, dt) {
    holdPeak(st, S, 4, dt);
    const on = !!c.props.closed;
    const iL = S.br(0);
    const iN = S.br(1);
    st.irms = trackRms(st, 'i2', iL, dt, 0.05);
    const rms = trackRms(st, 'r2', iL - iN, dt, 0.025);
    st.rpk = Math.max(Math.abs(iL - iN), (st.rpk || 0) * Math.exp(-dt / 0.03));
    const k = rms / c.props.sens;
    // açma eşiği 0,8 IΔn (IEC: 0,5 IΔn altında açmamalı, 1 IΔn'de mutlaka açmalı)
    if (on && k >= 0.8) {
      st.tt += dt;
      if (st.tt >= rcdTripTime(Math.max(k, 0.8))) st.trip = true;
    } else st.tt = Math.max(0, st.tt - dt); // 100 Hz dalgalanmada sayaç sıfırlanmasın
  },
  check(c, st, r, S, env) {
    if (!env.commit || !c.props.closed || !st.trip) return false;
    st.trip = false;
    c.props.closed = false;
    env.events.push(`${c.label} attı: kaçak akım ≈ ${Math.round(r.leak * 1000)} mA ≥ ${Math.round(c.props.sens * 800)} mA eşiği${c.props.pressed ? ' (test butonu)' : ''}.`);
    st.tt = 0;
    return true;
  },
  warn(c, st, r) {
    if (r.closed && r.irms > c.props.rating * 1.05) return `${c.label}: yük akımı ${fmt(r.irms)} A > ${c.props.rating} A — RCD aşırı yükü kesmez, kontakları ısınır. Önüne uygun otomatik sigorta koy.`;
    if (r.vpk > MAINS_PEAK) return mainsMsg(c, r.vpk);
    return null;
  },
};

// ================================================================ kontaktör (3 kutup + 1 NO yardımcı)

export const CONTACTOR_COILS = {
  ac230: { Uc: 230, R: 7050, label: '230 V AC (LC1D09P7 tipi)' },
  ac24: { Uc: 24, R: 82, label: '24 V AC (LC1D09B7 tipi)' },
  dc24: { Uc: 24, R: 192, label: '24 V DC (LC1D09BD tipi)' },
};
const coilOf = (c) => CONTACTOR_COILS[c.props.coil] ?? CONTACTOR_COILS.ac230;
const CT_RC = 1.5e-3; // Ω — ana kontak
const CT_TAU = 0.008; // s — bobin gerilimi RMS süzgeci
const CT_PICK = 0.8; // çekme ≥ 0,8 Uc
const CT_DROP = 0.45; // bırakma ≤ 0,3 – 0,6 Uc
const CT_CLOSE = 0.006; // s — eşikten sonra mekanik kapanma (toplam ~15 ms)

const CONTACTOR = {
  type: 'contactor',
  name: 'Kontaktör (9 A, 3 kutup + 1 NO)',
  prefix: 'K',
  category: 'Giriş',
  desc: 'Uzaktan kumandalı güç anahtarı: A1–A2 bobinine anma gerilimi verilince çekirdek kontakları kapatır, üç ana kutup (1/L1–2/T1, 3/L2–4/T2, 5/L3–6/T3) ve yardımcı kontak 13–14 iletir. Motor, ısıtıcı ve aydınlatma gruplarını devreye alır. 9 A AC-3 (4 kW 400 V motor), 25 A AC-1. 45 mm genişlik, DIN ray.',
  terminals: [
    ...['A1', 'L1', 'L2', 'L3', '13'].map((name, i) => ({ x: (i - 2) * 1.75, z: -8.5, name })),
    ...['A2', 'T1', 'T2', 'T3', '14'].map((name, i) => ({ x: (i - 2) * 1.75, z: 8.5, name })),
  ],
  dynamic: true,
  defaults: () => ({ coil: 'ac230' }),
  schema: [{ key: 'coil', label: 'Bobin gerilimi', kind: 'select', rebuild: true, options: Object.entries(CONTACTOR_COILS).map(([k, v]) => [k, v.label]) }],
  initState: () => ({ on: false, v2: 0, tc: 0, want: false }),
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    ctx.g(n[0], n[5], 1 / coilOf(c).R);
    for (let k = 1; k <= 4; k++) ctx.g(n[k], n[k + 5], st.on ? 1 / CT_RC : OPEN_G);
  },
  report(c, st, S) {
    const V = S.v(0) - S.v(5);
    const I = V / coilOf(c).R;
    const poles = [1, 2, 3].map((k) => (st.on ? (S.v(k) - S.v(k + 5)) / CT_RC : 0));
    return { V, I: snapI(I), P: Math.abs(V * I), on: !!st.on, veff: Math.sqrt(st.v2 || 0), load: Math.max(...poles.map(Math.abs)), vpk: st.vpk || 0 };
  },
  commit(c, st, S, dt) {
    holdPeak(st, S, 10, dt);
    const { Uc } = coilOf(c);
    const veff = trackRms(st, 'v2', S.v(0) - S.v(5), dt, CT_TAU);
    if (!st.want && veff >= CT_PICK * Uc) {
      st.tc += dt;
      if (st.tc >= CT_CLOSE) st.want = true;
    } else if (st.want && veff <= CT_DROP * Uc) st.want = false;
    else st.tc = 0;
    st.iload = trackRms(st, 'i2', st.on ? Math.max(...[1, 2, 3].map((k) => Math.abs(S.v(k) - S.v(k + 5)))) / CT_RC : 0, dt, 0.05);
  },
  check(c, st, r, S, env) {
    if (!env.commit || st.want === st.on) return false;
    st.on = st.want;
    st.tc = 0;
    env.events.push(st.on ? `${c.label} çekti (klak!): bobin ${fmt(r.veff)} V.` : `${c.label} bıraktı: bobin gerilimi kesildi.`);
    return true;
  },
  warn(c, st, r) {
    const { Uc } = coilOf(c);
    if (r.veff > 1.1 * Uc * 1.05) return `${c.label}: bobin ${fmt(r.veff)} V > ${fmt(1.1 * Uc, 0)} V (1,1 Uc) — bobin aşırı ısınır, yanar. Bobin gerilimi etikettekiyle aynı olmalı.`;
    if (!r.on && r.veff > 0.3 * Uc && r.veff < CT_PICK * Uc) return `${c.label}: bobin ${fmt(r.veff)} V — çekme için en az ${fmt(CT_PICK * Uc, 0)} V (0,8 Uc) gerekir; düşük gerilimde vızıldar, çekmez.`;
    if ((st.iload || 0) > 25) return `${c.label}: kutup akımı ${fmt(st.iload)} A > 25 A (AC-1) — kontaklar kaynar. Daha büyük kontaktör seç.`;
    if (r.vpk > MAINS_PEAK) return mainsMsg(c, r.vpk);
    return null;
  },
};

// ================================================================ termik aşırı akım rölesi (class 10)

export const OL_TAU = 240; // s
export const OL_K = 1.12; // 1,05 Ir açmaz, 1,2 Ir açar
const OL_R = 0.02; // Ω — kutup ısıtıcı direnci (4 – 6 A modelinde)

const OVERLOAD = {
  type: 'overload',
  name: 'Termik röle (4 – 6 A, class 10)',
  prefix: 'F',
  category: 'Giriş',
  desc: 'Motoru aşırı yükten korur: üç kutuptan geçen akım bimetalleri ısıtır; ayar akımının (Ir) ~1,2 katında dakikalar, 7,2 katında 4 – 10 s içinde (class 10) yardımcı kontakları değiştirir: 95–96 (NC) açılır, 97–98 (NO) kapanır. Ana akımı kendisi KESMEZ — 95–96, kontaktör bobin devresine seri bağlanır. Mavi butonla elle kurulur.',
  terminals: [
    ...['L1', 'L2', 'L3'].map((name, i) => ({ x: (i - 1) * 1.5, z: -8, name })),
    ...['97', '98', 'T1', 'T2', 'T3', '95', '96'].map((name, i) => ({ x: [-4, -3, -1.5, 0, 1.5, 3, 4][i], z: 8, name })),
  ],
  dynamic: true,
  defaults: () => ({ range: 'hi', setting: 5, tripped: false }),
  schema: [
    { key: 'range', label: 'Model (ayar aralığı)', kind: 'select', options: [['hi', '4 – 6 A'], ['lo', '0,4 – 0,63 A (küçük motor)']] },
    { key: 'setting', label: 'Ayar akımı (Ir, kadran)', kind: 'range', unit: 'A', min: 4, max: 6, step: 0.1, when: (c) => c.props.range !== 'lo' },
    { key: 'setting', label: 'Ayar akımı (Ir, kadran)', kind: 'range', unit: 'A', min: 0.4, max: 0.63, step: 0.01, when: (c) => c.props.range === 'lo' },
    { kind: 'action', label: 'Mavi RESET butonuna bas', action: 'olReset', when: (c) => c.props.tripped },
  ],
  actions: {
    olReset(c) {
      c.props.tripped = false;
    },
  },
  initState: () => ({ heat: 0 }),
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    // L1→T1, L2→T2, L3→T3 her zaman iletir
    for (let k = 0; k < 3; k++) ctx.g(n[k], n[k + 5], 1 / OL_R);
    ctx.g(n[8], n[9], c.props.tripped ? OPEN_G : 1 / SW_R); // 95–96 NC
    ctx.g(n[3], n[4], c.props.tripped ? 1 / SW_R : OPEN_G); // 97–98 NO
  },
  report(c, st, S) {
    const poles = [0, 1, 2].map((k) => (S.v(k) - S.v(k + 5)) / OL_R);
    const I = Math.max(...poles.map(Math.abs));
    return { V: 0, I: snapI(I), P: poles.reduce((s, x) => s + x * x * OL_R, 0), tripped: !!c.props.tripped, heat: st.heat / (OL_K * OL_K), vpk: st.vpk || 0 };
  },
  commit(c, st, S, dt) {
    holdPeak(st, S, 10, dt);
    const I = Math.max(...[0, 1, 2].map((k) => Math.abs(S.v(k) - S.v(k + 5)) / OL_R));
    st.heat += (sq(I / c.props.setting) - st.heat) * lp(dt, OL_TAU);
    st.irms = trackRms(st, 'i2', I, dt, 0.05);
  },
  check(c, st, r, S, env) {
    if (!env.commit || c.props.tripped || st.heat < OL_K * OL_K) return false;
    c.props.tripped = true;
    env.events.push(`${c.label} attı (aşırı yük): 95–96 açıldı, 97–98 kapandı. Motor soğuyunca mavi RESET’e bas.`);
    return true;
  },
  warn(c, st, r) {
    if ((st.irms || 0) > 1.05 * c.props.setting && !c.props.tripped) return `${c.label}: ${fmt(st.irms)} A > Ir = ${fmt(c.props.setting)} A — bimetal ısınıyor (%${Math.round(Math.min(100, r.heat * 100))}).`;
    if (r.vpk > MAINS_PEAK) return mainsMsg(c, r.vpk);
    return null;
  },
};

// ================================================================ zaman rölesi (DIN ray, 1 C/O)

const TR_MODES = { on: 'Çekmede gecikmeli (gecikme sonra kapanır)', int: 'Aralık (hemen kapanır, süre sonunda açılır)' };
const TIMERELAY = {
  type: 'timerelay',
  name: 'Zaman rölesi (DIN ray, 12 – 240 V)',
  prefix: 'KT',
  category: 'Giriş',
  desc: 'A1–A2 beslenince içindeki zamanlayıcı saymaya başlar; ayarlanan süre dolunca çıkış rölesi konum değiştirir (15–18 kapanır, 15–16 açılır). Aralık modunda röle hemen çeker, süre sonunda bırakır. Merdiven otomatiği, yıldız-üçgen yol verme, fan gecikmesi. 12 – 240 V AC/DC beslenir, 17,5 mm modül; U (yeşil) ve R (sarı) LED’leri vardır.',
  terminals: [
    { x: -0.75, z: -9.5, name: 'A1' },
    { x: 0.75, z: -9.5, name: 'A2' },
    { x: -1.1, z: 9.5, name: '16' },
    { x: 0, z: 9.5, name: '15' },
    { x: 1.1, z: 9.5, name: '18' },
  ],
  dynamic: true,
  defaults: () => ({ mode: 'on', delay: 5 }),
  schema: [
    { key: 'mode', label: 'Çalışma modu', kind: 'select', options: Object.entries(TR_MODES) },
    { key: 'delay', label: 'Süre (kadran)', kind: 'select', options: [0.5, 1, 2, 3, 5, 10, 30, 60].map((s) => [s, `${String(s).replace('.', ',')} s`]) },
  ],
  initState: () => ({ v2: 0, t: 0, pw: false, out: false }),
  stamp(ctx, c, st, e) {
    const [a1, a2, nc, com, no] = e.nodes;
    ctx.g(a1, a2, 1 / 47e3);
    ctx.g(com, st.out ? no : nc, 1 / 0.02);
  },
  report(c, st, S) {
    const V = S.v(0) - S.v(1);
    return { V, I: snapI(V / 47e3), P: (V * V) / 47e3, out: !!st.out, pw: !!st.pw, t: st.t, veff: Math.sqrt(st.v2 || 0), vpk: st.vpk || 0 };
  },
  commit(c, st, S, dt) {
    holdPeak(st, S, 5, dt);
    const veff = trackRms(st, 'v2', S.v(0) - S.v(1), dt, 0.005);
    st.pw = st.pw ? veff > 6 : veff > 9;
    st.t = st.pw ? st.t + dt : 0;
  },
  check(c, st, r, S, env) {
    if (!env.commit) return false;
    const d = Number(c.props.delay) || 1;
    const want = st.pw && (c.props.mode === 'int' ? st.t < d : st.t >= d);
    if (want === st.out) return false;
    st.out = want;
    env.events.push(want ? `${c.label}: çıkış çekti (15–18).` : `${c.label}: çıkış bıraktı (15–16).`);
    return true;
  },
  warn(c, st, r) {
    if (r.veff > 265) return `${c.label}: besleme ${fmt(r.veff, 0)} V > 264 V — zaman rölesi bozulur.`;
    if (r.vpk > MAINS_PEAK) return mainsMsg(c, r.vpk);
    return null;
  },
};

// ================================================================ bimetal termostat (KSD301)

const KSD = {
  type: 'ksd301',
  name: 'Bimetal termostat (KSD301, 85 °C NC)',
  prefix: 'TH',
  category: 'Giriş',
  desc: 'Metal kapağın altındaki bimetal disk ayarlı sıcaklıkta “tık” diye ters döner ve kontağı açar (NC) ya da kapatır (NO); ~15 °C soğuyunca kendiliğinden geri döner. Su ısıtıcı, kahve makinesi, fan ve trafo koruması. 250 V 10 A, iki 6,3 mm faston ucu, Ø16 mm gövde.',
  terminals: [
    { x: -0.75, z: 0, name: '1' },
    { x: 0.75, z: 0, name: '2' },
  ],
  defaults: () => ({ temp: 25, model: 85, form: 'nc' }),
  schema: [
    { key: 'temp', label: 'Kapak sıcaklığı', kind: 'range', unit: '°C', min: -10, max: 150, step: 1 },
    { key: 'model', label: 'Açma sıcaklığı', kind: 'select', rebuild: true, options: [40, 60, 85, 100, 120].map((t) => [t, `${t} °C`]) },
    { key: 'form', label: 'Kontak', kind: 'select', rebuild: true, options: [['nc', 'NC: ısınınca açar'], ['no', 'NO: ısınınca kapatır']] },
  ],
  initState: () => ({ act: false }),
  stamp(ctx, c, st, e) {
    const closed = c.props.form === 'no' ? st.act : !st.act;
    ctx.g(e.nodes[0], e.nodes[1], closed ? 1 / 0.05 : OPEN_G);
  },
  report(c, st, S) {
    const closed = c.props.form === 'no' ? st.act : !st.act;
    const V = S.v(0) - S.v(1);
    const I = closed ? V / 0.05 : V * OPEN_G;
    return { V, I: snapI(I), P: Math.abs(V * I), closed, act: st.act, vpk: nodePeak(S, 2) };
  },
  check(c, st) {
    const T = Number(c.props.temp);
    const Top = Number(c.props.model);
    const act = st.act ? T > Top - 15 : T >= Top;
    if (act === st.act) return false;
    st.act = act;
    return true;
  },
  warn(c, st, r) {
    if (Math.abs(r.I) > 10 * Math.SQRT2) return `${c.label}: ${fmt(Math.abs(r.I))} A > 10 A — kontak kaynar ya da yanar.`;
    if (r.vpk > MAINS_PEAK) return mainsMsg(c, r.vpk);
    return null;
  },
};

// ================================================================ dimmer (triyak, faz kesme)

/** Ayar % → tetikleme açısı (°): 100 % → 30°, 1 % → ~164° */
export const dimAlpha = (level) => 165 - 1.35 * clamp(level, 0, 100);
/** Dirençsel yükte güç oranı P/Ptam (α radyan) */
export const dimPowerRatio = (aDeg) => {
  const a = (aDeg * Math.PI) / 180;
  return 1 - a / Math.PI + Math.sin(2 * a) / (2 * Math.PI);
};
const DIM_RON = 1; // Ω — iletimdeki triyak (yaklaşık 1 V düşüm, 0,3 A'de ~0,3 V)
const DIM_ROFF = 1e6; // Ω — RC zamanlama devresi kaçağı
const DIM_IH = 0.015; // A — tutma akımı

const DIMMER = {
  type: 'dimmer',
  name: 'Işık dimmerı (döner, 600 W)',
  prefix: 'DM',
  category: 'Giriş',
  desc: 'Akkor ve halojen lambanın parlaklığını ayarlayan sıva altı döner dimmer: her yarım periyodun başında triyak kapalı kalır, düğmeyle ayarlanan açıda (faz) tetiklenir ve akım sıfıra inene kadar iletir. Düğme en solda (0 %) devre tamamen açıktır. Lambaya seri, faz hattına bağlanır (2 uçlu). 230 V, 40 – 600 W dirençsel yük.',
  terminals: [
    { x: -1, z: 9, name: 'L' },
    { x: 1, z: 9, name: 'Lamba' },
  ],
  dynamic: true,
  defaults: () => ({ level: 60 }),
  schema: [{ key: 'level', label: 'Düğme (parlaklık)', kind: 'range', unit: '%', min: 0, max: 100, step: 1 }],
  initState: () => ({ on: false, clock: 0, t0: 0, half: 0.01, sign: 0 }),
  stamp(ctx, c, st, e) {
    const [a, b] = e.nodes;
    if (!(c.props.level > 0)) return ctx.g(a, b, OPEN_G);
    ctx.g(a, b, st.on ? 1 / DIM_RON : 1 / DIM_ROFF);
  },
  report(c, st, S) {
    const V = S.v(0) - S.v(1);
    const I = c.props.level > 0 ? V / (st.on ? DIM_RON : DIM_ROFF) : V * OPEN_G;
    return { V, I: snapI(I), P: Math.abs(V * I), on: !!st.on, alpha: c.props.level > 0 ? dimAlpha(c.props.level) : 180, vpk: st.vpk || 0, irms: st.irms || 0 };
  },
  commit(c, st, S, dt) {
    st.clock += dt;
    holdPeak(st, S, 2, dt);
    const V = S.v(0) - S.v(1);
    st.irms = trackRms(st, 'i2', c.props.level > 0 ? V / (st.on ? DIM_RON : DIM_ROFF) : 0, dt, 0.1);
  },
  check(c, st, r, S, env) {
    if (!env.commit || !(c.props.level > 0)) {
      if (st.on && !(c.props.level > 0)) {
        st.on = false;
        return true;
      }
      return false;
    }
    const now = st.clock + (env.dt || 0);
    const zero = () => {
      const d = now - st.t0;
      if (d > 0.003) {
        if (d < 0.0125) st.half = clamp(d, 0.004, 0.0125);
        st.t0 = now;
      }
    };
    if (st.on) {
      if (Math.abs(r.I) < DIM_IH) {
        st.on = false;
        zero();
        st.sign = 0;
        return true;
      }
      return false;
    }
    const s = Math.abs(r.V) > 1 ? Math.sign(r.V) : 0;
    if (s && s !== st.sign) {
      if (st.sign !== 0) zero();
      st.sign = s;
    }
    const delay = (dimAlpha(c.props.level) / 180) * st.half;
    if (now - st.t0 >= delay && Math.abs(r.V) > 10) {
      st.on = true;
      return true;
    }
    return false;
  },
  warn(c, st, r) {
    if (r.irms > 600 / 230) return `${c.label}: yük ${Math.round(r.irms * 230)} W > 600 W — triyak aşırı ısınır.`;
    if (r.vpk > MAINS_PEAK) return mainsMsg(c, r.vpk);
    return null;
  },
};

// ================================================================ akkor ampul E27 (tungsten, sıcaklığa bağlı direnç)

const BULB_LM = { 25: 220, 40: 415, 60: 710, 75: 935, 100: 1340 };
export const BULB_THOT = 2700; // K
const BULB_T0 = 293;
const BULB_EXP = 1.215; // tungsten R ∝ T^1,215
/** Sıcak (anma) direnci ve soğuk direnç */
export function bulbR(W, T) {
  const Rhot = (230 * 230) / W;
  return Rhot * Math.pow(Math.max(T, BULB_T0) / BULB_THOT, BULB_EXP);
}
const bulbK = (W) => W / (BULB_THOT ** 4 - BULB_T0 ** 4); // ışınım katsayısı (W/K⁴)
const bulbC = (W) => (6.2e-3 * W) / 60; // J/K — flaman ısı sığası (~70 ms zaman sabiti)
const bulbLm = (W, T) => (BULB_LM[W] ?? (W * 710) / 60) * Math.min(3, Math.pow(Math.max(0, T) / BULB_THOT, 8.9));

const BULB = {
  type: 'e27bulb',
  handlesBurn: true,
  name: 'Akkor ampul (E27, 230 V, 60 W)',
  prefix: 'LA',
  category: 'Çıkış',
  desc: 'Duylu klasik akkor ampul (A60 cam balon, E27 vida). Tungsten flamanın direnci sıcaklıkla ~15 kat artar: soğukken ~60 Ω, yanarken ~880 Ω (60 W). Bu yüzden açıldığı an ~10 kat akım çeker (ilk an akımı), flaman ~70 ms’de ısınır. Gerilim düşünce ışık çok daha hızlı düşer (ışık ∝ V³·⁴). Dimmerle ayarlanabilir.',
  terminals: [
    { x: -1, z: 7.5, name: 'L' },
    { x: 1, z: 7.5, name: 'N' },
  ],
  dynamic: true,
  defaults: () => ({ watt: 60, burned: false }),
  schema: [
    { key: 'watt', label: 'Güç (230 V’ta)', kind: 'select', rebuild: true, options: Object.keys(BULB_LM).map((w) => [Number(w), `${w} W`]) },
    { kind: 'action', label: 'Ampulü değiştir', action: 'repair', when: (c) => c.props.burned },
  ],
  initState: () => ({ T: BULB_T0, v2: 0 }),
  stamp(ctx, c, st, e) {
    if (c.props.burned) return;
    ctx.g(e.nodes[0], e.nodes[1], 1 / bulbR(c.props.watt, st.T));
  },
  report(c, st, S) {
    const V = S.v(0) - S.v(1);
    if (c.props.burned) return { V, I: 0, P: 0, T: BULB_T0, lm: 0, R: Infinity, burned: true };
    const R = bulbR(c.props.watt, st.T);
    const I = V / R;
    return { V, I: snapI(I), P: V * I, T: st.T, lm: bulbLm(c.props.watt, st.T), R, glow: clamp((st.T - 900) / (BULB_THOT - 900), 0, 1.5), vrms: Math.sqrt(st.v2 || 0), vpk: st.vpk || 0 };
  },
  commit(c, st, S, dt) {
    holdPeak(st, S, 2, dt);
    const V = S.v(0) - S.v(1);
    trackRms(st, 'v2', V, dt, 0.05);
    const W = c.props.watt;
    const k = bulbK(W);
    const C = bulbC(W);
    const n = Math.max(1, Math.ceil(dt / 0.001));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      const P = c.props.burned ? 0 : (V * V) / bulbR(W, st.T);
      st.T = Math.max(BULB_T0, st.T + (h / C) * (P - k * (st.T ** 4 - BULB_T0 ** 4)));
    }
  },
  check(c, st, r, S, env) {
    if (!env.commit || c.props.burned || st.T < 3300) return false;
    c.props.burned = true;
    st.T = BULB_T0;
    env.events.push(`${c.label}: flaman aşırı gerilimden koptu (patladı). Ampulü değiştir.`);
    return true;
  },
  warn(c, st, r) {
    if (!c.props.burned && r.vrms > 250) return `${c.label}: ${fmt(r.vrms, 0)} V > 230 V — flaman çok ısınır, ömrü hızla kısalır.`;
    if (r.vpk > MAINS_PEAK) return mainsMsg(c, r.vpk);
    return null;
  },
};

// ================================================================ neon lamba (NE-2)

export const NEON_VS = 90; // V — ateşleme
export const NEON_VM = 60; // V — sürdürme
const NEON_RD = 2000; // Ω — dinamik direnç
const NEON = {
  type: 'neon',
  dynamic: true,
  handlesBurn: true,
  name: 'Neon gösterge lambası (NE-2)',
  prefix: 'NE',
  category: 'Çıkış',
  desc: 'Neon gazlı küçük cam tüp: uçlar arası ~90 V’u aşınca gaz iyonlaşır, negatif elektrot çevresinde turuncu ışık yanar; sonra ~60 V’ta (sürdürme) sabit kalır. Akımı mutlaka seri dirençle sınırlanır: 230 V için 150 – 220 kΩ (~0,5 mA). AC’de iki elektrot da sırayla ışır. Şebeke var ışığı, priz ve anahtar göstergesi. Dirençsiz bağlanırsa ark yapıp bozulur.',
  terminals: [
    { x: -0.25, z: 0, name: '1' },
    { x: 0.25, z: 0, name: '2' },
  ],
  defaults: () => ({ burned: false }),
  schema: [{ kind: 'action', label: 'Lambayı değiştir', action: 'repair', when: (c) => c.props.burned }],
  initState: () => ({ on: false, dir: 1, over: 0, flipped: false }),
  stamp(ctx, c, st, e) {
    const [a, b] = e.nodes;
    if (!st.on || c.props.burned) return ctx.g(a, b, 1e-10);
    ctx.g(a, b, 1 / NEON_RD);
    ctx.i(a, b, (-st.dir * NEON_VM) / NEON_RD);
  },
  report(c, st, S) {
    const V = S.v(0) - S.v(1);
    const I = st.on && !c.props.burned ? (V - st.dir * NEON_VM) / NEON_RD : V * 1e-10;
    return { V, I: snapI(I), P: Math.abs(V * I), on: !!st.on && !c.props.burned, dir: st.dir, iavg: st.iavg || 0, vpk: st.vpk || 0 };
  },
  commit(c, st, S, dt) {
    st.flipped = false;
    holdPeak(st, S, 2, dt);
    const V = S.v(0) - S.v(1);
    const I = st.on ? Math.abs(V - st.dir * NEON_VM) / NEON_RD : 0;
    st.iavg = (st.iavg || 0) + (I - (st.iavg || 0)) * lp(dt, 0.05);
    st.over = st.iavg > 0.005 ? st.over + dt : 0;
  },
  check(c, st, r, S, env) {
    if (!env.commit || c.props.burned || st.flipped) return false;
    if (st.over > 0.2) {
      c.props.burned = true;
      st.on = false;
      env.events.push(`${c.label}: ${fmt(st.iavg * 1000)} mA — neon lamba ark yaptı ve karardı. Seri 150 – 220 kΩ direnç kullan.`);
      return true;
    }
    if (!st.on && Math.abs(r.V) >= NEON_VS) {
      st.on = true;
      st.dir = Math.sign(r.V);
      st.flipped = true;
      return true;
    }
    if (st.on && st.dir * r.I < 2e-5) {
      st.on = false;
      st.flipped = true;
      return true;
    }
    return false;
  },
  warn(c, st, r) {
    if (!c.props.burned && r.iavg > 0.002) return `${c.label}: ${fmt(r.iavg * 1000)} mA > 2 mA — neon lamba kararır, ömrü kısalır. Seri direnci büyüt (230 V için ≥ 150 kΩ).`;
    if (r.vpk > MAINS_PEAK) return mainsMsg(c, r.vpk);
    return null;
  },
};

// ================================================================ reed röle (SIL, 5 V, 1 Form A)

const REED_RC = 500;
const REED_D = diodeParams({ vf: 0.7, ifwd: 0.01, n: 1.9 });
const REEDRELAY = {
  type: 'reedrelay',
  name: 'Reed röle (SIL, 5 V, 1A)',
  prefix: 'K',
  category: 'Giriş',
  desc: 'Bobinin içinde cam tüplü bir reed anahtar: bobin akımı dilleri mıknatıslayıp birbirine çeker. Bobin yalnız 10 mA (500 Ω) çektiği için Arduino pininden doğrudan sürülebilir; ~0,5 ms’de çeker, sessizdir, milyarlarca çevrim dayanır. Kontak küçüktür: en çok 0,5 A, 10 W. SIL-4 kılıf (uçlar 1, 2, 6, 7). Diyotlu sürümde bobin uçları kutupludur.',
  terminals: [
    { x: -1.5, z: 0, name: '1' },
    { x: -1, z: 0, name: '2' },
    { x: 1, z: 0, name: '6' },
    { x: 1.5, z: 0, name: '7' },
  ],
  nonlinear: true,
  defaults: () => ({ diode: false }),
  schema: [{ key: 'diode', label: 'İç diyot', kind: 'select', rebuild: true, options: [[false, 'Diyotsuz (…-71)'], [true, 'Diyotlu (…-71D): 2 = +, 6 = −']] }],
  initState: () => ({ on: false }),
  stamp(ctx, c, st, e) {
    const [k1, cp, cn, k2] = e.nodes;
    ctx.g(cp, cn, 1 / REED_RC);
    if (c.props.diode === true || c.props.diode === 'true') stampDiode(ctx, cn, cp, st, 'vd', REED_D);
    ctx.g(k1, k2, st.on ? 1 / 0.15 : OPEN_G);
  },
  report(c, st, S) {
    const V = S.v(1) - S.v(2);
    const I = V / REED_RC;
    const Ic = st.on ? (S.v(0) - S.v(3)) / 0.15 : 0;
    const diode = c.props.diode === true || c.props.diode === 'true';
    const Id = diode ? diodeIV(S.v(2) - S.v(1), REED_D).I : 0;
    return { V, I: snapI(I), P: V * I, on: !!st.on, Ic: snapI(Ic), Id };
  },
  check(c, st, r) {
    const I = Math.abs(r.I);
    if (!st.on && I >= 0.0075) {
      st.on = true;
      return true;
    }
    if (st.on && I < 0.0015) {
      st.on = false;
      return true;
    }
    return false;
  },
  warn(c, st, r) {
    if (r.Id > 0.05) return `${c.label}: diyotlu reed rölenin bobini ters bağlı — iç diyot kısa devre gibi iletiyor (${fmt(r.Id * 1000, 0)} mA). Pin 2 = +, pin 6 = −.`;
    if (Math.abs(r.Ic) > 0.5) return `${c.label}: kontaktan ${fmt(Math.abs(r.Ic), 2)} A > 0,5 A — reed dilleri kaynayıp yapışır.`;
    if (Math.abs(r.V) > 7.5) return `${c.label}: bobin ${fmt(Math.abs(r.V))} V — 5 V bobine en çok ~7,5 V verilir.`;
    return null;
  },
};

// ================================================================ mandallı röle (tek bobinli, 5 V)

export const LATCH_RC = 70; // Ω (≈)
const LATCH_PULSE = 0.01; // s — en kısa darbe
const LATCH = {
  type: 'latchrelay',
  name: 'Mandallı röle (5 V, tek bobinli)',
  prefix: 'K',
  category: 'Giriş',
  desc: 'Bistabil (mandallı) röle: içindeki kalıcı mıknatıs kontağı son konumunda tutar, enerji kesilse de konum kalır. Bobine + → − yönünde kısa bir darbe (≥ 10 ms) kontağı COM–NO’ya kurar (SET), ters yönde darbe COM–NC’ye geri alır (RESET). Sürekli akım çekmediği için pille çalışan cihazlarda, elektrik kesintisinde durumu korumak için kullanılır. Ters darbe için H köprüsü ya da iki pin gerekir.',
  terminals: [
    { x: -1.378, z: 0, name: 'COM' },
    { x: -1.004, z: -1.181, name: 'Bobin+' },
    { x: -1.004, z: 1.181, name: 'Bobin−' },
    { x: 1.378, z: -1.181, name: 'NO' },
    { x: 1.378, z: 1.181, name: 'NC' },
  ],
  defaults: () => ({ set: false }),
  schema: [{ key: 'set', label: 'Kontak konumu (elle kur)', kind: 'toggle', on: 'RESET konumuna al (COM–NC)', off: 'SET konumuna al (COM–NO)' }],
  dynamic: true,
  initState: () => ({ tp: 0, pd: 0, ton: 0 }),
  stamp(ctx, c, st, e) {
    const [com, cp, cn, no, nc] = e.nodes;
    ctx.g(cp, cn, 1 / LATCH_RC);
    ctx.g(com, c.props.set ? no : nc, 1 / 0.05);
  },
  report(c, st, S) {
    const V = S.v(1) - S.v(2);
    const I = V / LATCH_RC;
    return { V, I: snapI(I), P: V * I, set: !!c.props.set, ton: st.ton };
  },
  commit(c, st, S, dt) {
    const I = (S.v(1) - S.v(2)) / LATCH_RC;
    const th = (0.75 * 5) / LATCH_RC;
    const d = I > th ? 1 : I < -th ? -1 : 0;
    st.tp = d && d === st.pd ? st.tp + dt : d ? dt : 0;
    st.pd = d;
    st.ton = Math.abs(I) > 0.3 * th ? st.ton + dt : 0;
  },
  check(c, st, r, S, env) {
    if (!env.commit || st.tp < LATCH_PULSE) return false;
    const want = st.pd > 0;
    if (want === !!c.props.set) return false;
    c.props.set = want;
    env.events.push(`${c.label}: ${want ? 'SET — COM–NO kapandı' : 'RESET — COM–NC kapandı'} (darbe ${Math.round(st.tp * 1000)} ms). Konum enerji kesilince de korunur.`);
    return true;
  },
  warn(c, st, r) {
    if (st.ton > 2) return `${c.label}: bobin ${fmt(st.ton, 0)} s’dir sürekli enerjili — mandallı röleye yalnız kısa darbe (20 – 100 ms) verilir; bobin ısınır.`;
    if (Math.abs(r.V) > 7) return `${c.label}: bobin ${fmt(Math.abs(r.V))} V — 5 V bobin aşırı ısınır.`;
    return null;
  },
};

// ================================================================ 4 kanallı röle kartı

const R4_HDR = ['GND', 'IN1', 'IN2', 'IN3', 'IN4', 'VCC'];
const R4_X = [-5, -1.75, 1.75, 5]; // kanal blok merkezleri (birim)
const RELAY4 = {
  type: 'relay4',
  name: 'Röle kartı (5 V, 4 kanal)',
  prefix: 'RL',
  category: 'Modüller',
  desc: 'Dört adet SRD-05VDC-SL-C röleli kart: her kanal optokuplör + transistör + flyback diyotla sürülür, IN pini LOW olunca ilgili röle çeker (kırmızı LED yanar). Her röle 10 A 250 V AC / 30 V DC; COM, NO, NC vidalı klemensleri. Dört röle birlikte VCC’den ~280 mA çeker: Arduino’nun 5 V’u yerine ayrı 5 V adaptör ve JD-VCC köprüsü önerilir.',
  terminals: [
    ...R4_HDR.map((name, i) => ({ x: 3.5 + i * 0.5, z: 4.5, name })),
    ...R4_X.flatMap((x, k) => ['NO', 'COM', 'NC'].map((n, j) => ({ x: x + (j - 1) * 1, z: -4.5, name: `${n}${k + 1}` }))),
  ],
  dynamic: true,
  defaults: () => ({ trigger: 'low' }),
  schema: [
    {
      key: 'trigger',
      label: 'Tetikleme',
      kind: 'select',
      options: [
        ['low', 'LOW ile çeker (çoğu kart)'],
        ['high', 'HIGH ile çeker'],
      ],
    },
  ],
  initState: () => ({ on: [false, false, false, false], pw: false }),
  tick(c, st, sim) {
    for (let k = 0; k < 4; k++) {
      const lvl = inputOf(sim, c, 1 + k, 5).level;
      st.on[k] = c.props.trigger === 'high' ? lvl === 1 : lvl === 0;
    }
  },
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    const [gnd, vcc] = [n[0], n[5]];
    for (let k = 0; k < 4; k++) {
      ctx.g(n[1 + k], c.props.trigger === 'high' ? gnd : vcc, 1 / 1000);
      if (st.on[k]) ctx.g(vcc, gnd, 0.072 / 5);
      const [no, com, nc] = [n[6 + 3 * k], n[7 + 3 * k], n[8 + 3 * k]];
      ctx.g(com, st.on[k] && st.pw ? no : nc, 1 / 0.05);
    }
  },
  check(c, st, r, S) {
    const pw = power(S, 5, 0) > 3.5;
    if (pw === !!st.pw) return false;
    st.pw = pw;
    return true;
  },
  report(c, st, S) {
    const V = power(S, 5, 0);
    const n = st.on.filter(Boolean).length;
    const on = st.on.map((x) => x && V > 3.5);
    let vpk = 0;
    for (let t = 6; t < 18; t++) if (!S.floating(t)) vpk = Math.max(vpk, Math.abs(S.v(t)));
    return { V, I: n * 0.072, P: V * n * 0.072, on, vpk };
  },
  warn(c, st, r) {
    if (r.V > 0.5 && r.V < 4.5) return `${c.label}: VCC ${fmt(r.V)} V — röle bobinleri için en az 4,5 V gerekir.`;
    if (r.vpk > MAINS_PEAK) return mainsMsg(c, r.vpk);
    return null;
  },
};

// ================================================================ acil stop butonu (mantar, kilitli)

const ESTOP = {
  type: 'estop',
  name: 'Acil stop butonu (mantar, kilitli)',
  prefix: 'S',
  category: 'Giriş',
  desc: 'Sarı kutulu, Ø40 mm kırmızı mantar başlı 22 mm acil durdurma butonu: basılınca kilitlenir ve NC kontağı (11–12) ZORLA açar, NO (13–14) kapanır; ancak başı saat yönünde çevirince bırakır. Makinelerin güç ya da kumanda devresini keser (IEC 60947-5-5). Çift tıkla: bas / çevirip bırak.',
  terminals: ['11', '12', '13', '14'].map((name, i) => ({ x: (i - 1.5) * 1, z: 10, name })),
  toggleKey: 'pressed',
  defaults: () => ({ pressed: false }),
  schema: [{ key: 'pressed', label: 'Mantar', kind: 'toggle', on: 'Çevirip bırak (11–12 kapanır)', off: 'Bas — kilitlenir (11–12 açılır)' }],
  stamp(ctx, c, st, e) {
    const [a, b, x, y] = e.nodes;
    ctx.g(a, b, c.props.pressed ? OPEN_G : 1 / SW_R);
    ctx.g(x, y, c.props.pressed ? 1 / SW_R : OPEN_G);
  },
  report(c, st, S) {
    const V = S.v(0) - S.v(1);
    const I = c.props.pressed ? 0 : V / SW_R;
    return { V, I: snapI(I), P: 0, pressed: !!c.props.pressed, vpk: nodePeak(S, 4) };
  },
  warn: (c, st, r) => (r.vpk > MAINS_PEAK ? mainsMsg(c, r.vpk) : null),
};

// ================================================================ şamandıra anahtarı (dikey, reed)

const FLOAT = {
  type: 'floatswitch',
  name: 'Şamandıra anahtarı (dikey, reed)',
  prefix: 'S',
  category: 'Giriş',
  desc: 'Su seviyesi anahtarı: polipropilen gövdenin içinde reed anahtar, üstünde mıknatıslı halka şamandıra kayar. Su yükselince şamandıra reed’in hizasına çıkar ve kontak kapanır (NO). Şamandırayı ters takınca NC olur. Depo dolum, pompa kuru çalışma koruması, akvaryum. M10 dişli gövde, 2 kablolu; reed olduğu için en çok ~0,5 A, 100 V, 10 W.',
  terminals: [
    { x: -0.5, z: 4, name: '1' },
    { x: 0.5, z: 4, name: '2' },
  ],
  toggleKey: 'wet',
  defaults: () => ({ wet: false, mount: 'no' }),
  schema: [
    { key: 'wet', label: 'Su seviyesi', kind: 'toggle', on: 'Suyu boşalt (şamandıra iner)', off: 'Suyu doldur (şamandıra kalkar)' },
    { key: 'mount', label: 'Şamandıra yönü', kind: 'select', rebuild: true, options: [['no', 'NO: su gelince kapanır'], ['nc', 'NC: su gelince açılır (ters takılı)']] },
  ],
  stamp(ctx, c, st, e) {
    const closed = c.props.mount === 'nc' ? !c.props.wet : !!c.props.wet;
    ctx.g(e.nodes[0], e.nodes[1], closed ? 1 / 0.2 : OPEN_G);
  },
  report(c, st, S) {
    const closed = c.props.mount === 'nc' ? !c.props.wet : !!c.props.wet;
    const V = S.v(0) - S.v(1);
    const I = closed ? V / 0.2 : 0;
    return { V, I: snapI(I), P: Math.abs(V * I), closed, vpk: nodePeak(S, 2) };
  },
  warn(c, st, r) {
    if (Math.abs(r.I) > 0.5) return `${c.label}: ${fmt(Math.abs(r.I), 2)} A > 0,5 A — içindeki reed yapışır. Pompa gibi yükleri röle ya da kontaktörle sür.`;
    if (r.vpk > MAINS_PEAK) return `${c.label}: suyun içindeki anahtara şebeke gerilimi uygulanıyor — tehlikeli! Şamandırayı düşük gerilimle (5 – 24 V) çalıştır, yükü röle ile anahtarla.`;
    return null;
  },
};

// ================================================================ bağlantı elemanları (eşleşik konnektör çifti)

function matedPair({ type, name, desc, R, rating, sparkA, terminals, prefix = 'J' }) {
  return {
    type,
    name,
    prefix,
    category: 'Montaj',
    desc,
    terminals,
    toggleKey: 'mated',
    defaults: () => ({ mated: true }),
    schema: [{ key: 'mated', label: 'Konnektör', kind: 'toggle', on: 'Ayır (çek)', off: 'Tak (birleştir)' }],
    initState: () => ({ lastI: 0, spark: false }),
    stamp(ctx, c, st, e) {
      const [ap, an, bp, bn] = e.nodes;
      ctx.g(ap, bp, c.props.mated ? 1 / R : OPEN_G);
      ctx.g(an, bn, c.props.mated ? 1 / R : OPEN_G);
    },
    report(c, st, S) {
      const I = c.props.mated ? (S.v(0) - S.v(2)) / R : 0;
      return { V: S.v(0) - S.v(2), I: snapI(I), P: c.props.mated ? 2 * I * I * R : 0, mated: !!c.props.mated };
    },
    check(c, st, r, S, env) {
      // statik ağlarda commit adımı yok; kontrol her çözümde güvenle tekrarlanabilir
      if (c.props.mated) {
        st.lastI = Math.abs(r.I);
        st.spark = false;
      } else if (!st.spark && st.lastI > sparkA) {
        st.spark = true;
        env.events.push(`${c.label}: ${fmt(st.lastI)} A akım varken ayrıldı — kıvılcım (ark) kontakları aşındırır. Önce yükü kapat.`);
        st.lastI = 0;
      }
      return false;
    },
    warn: (c, st, r) => (Math.abs(r.I) > rating ? `${c.label}: ${fmt(Math.abs(r.I))} A > ${rating} A — konnektör ısınır, plastik yumuşar.` : null),
  };
}

const XT60 = matedPair({
  type: 'xt60',
  name: 'XT60 konnektör çifti (erkek + dişi)',
  desc: 'Drone ve RC pillerinin standart güç konnektörü: sarı naylon gövde, 3,5 mm altın kaplı yaylı pim. Sürekli 30 A, kısa süre 60 A. Gövde pahlı olduğu için ters takılamaz (pahlı köşe −). Pil tarafında dişi (korumalı), cihaz tarafında erkek kullanılır. Silikon 12 AWG kablolu, eşleşik çift: A uçları bir tarafa, B uçları diğer tarafa.',
  R: 1e-3,
  rating: 30,
  sparkA: 5,
  terminals: [
    { x: -6, z: -0.5, name: 'A+' },
    { x: -6, z: 0.5, name: 'A−' },
    { x: 6, z: -0.5, name: 'B+' },
    { x: 6, z: 0.5, name: 'B−' },
  ],
});

const JSTXH = matedPair({
  type: 'jstxh',
  name: 'JST-XH konnektör (2 pin, kablolu)',
  desc: 'Kartlara kablo bağlamanın yaygın yolu: 2,50 mm adımlı beyaz XH başlık (karta lehimlenir) ve kilitli dişi yuva + 26 AWG kablo. Polarite kılavuzlu, ters takılmaz. Pil balans uçları, sensör ve fan kabloları, 3D yazıcı. En çok 3 A (22 AWG), 250 V. Bu çiftte başlık pinleri 1–2, kablo uçları K1–K2.',
  R: 0.03,
  rating: 3,
  sparkA: 1,
  terminals: [
    { x: -2, z: -0.25, name: '1' },
    { x: -2, z: 0.25, name: '2' },
    { x: 3, z: -0.5, name: 'K1' },
    { x: 3, z: 0.5, name: 'K2' },
  ],
});

export const PARTS = [MCB, RCD, CONTACTOR, OVERLOAD, TIMERELAY, KSD, DIMMER, BULB, NEON, REEDRELAY, LATCH, RELAY4, ESTOP, FLOAT, XT60, JSTXH];

// ================================================================ temel bilgi kartları

const S = (specs, pins, principle, usage, cautions) => ({ specs, pins, principle, usage, cautions });
const MAINS_CAUTION = '230 V şebeke öldürücüdür: pano işleri yalnız yetkili elektrikçi tarafından, ana şalter kapalıyken ve gerilimsizlik ölçülerek yapılır.';

export const SHEETS = {
  mcb: S(
    (c) => [
      ['Tip', `${c.props.curve}${c.props.rating} — 1 kutup, IEC 60898-1`],
      ['Anma akımı (In)', `${c.props.rating} A`],
      ['Manyetik açma', c.props.curve === 'C' ? '5 – 10 × In (anında, < 0,1 s)' : '3 – 5 × In (anında, < 0,1 s)'],
      ['Termik açma', '1,13 In: 1 saatte açmaz · 1,45 In: 1 saat içinde açar · 2,55 In: 1 – 60 s'],
      ['Anma gerilimi', '230/400 V AC'],
      ['Kesme kapasitesi', '6000 A (6 kA)'],
      ['Genişlik', '17,5 mm (1 modül), 35 mm DIN ray'],
    ],
    { 1: 'Giriş (hat, üst klemens) — besleme tarafı', 2: 'Çıkış (yük, alt klemens)' },
    'İki ayrı açma düzeneği bir mandal mekanizmasını iter: aşırı yükte akım bimetal şeridi ısıtıp büker (I²·t, yavaş); kısa devrede bobinin manyetik alanı pistonu çeker (anında). Ark söndürme odası açılan kontağın arkını plakalara bölüp söndürür.',
    ['Priz ve aydınlatma hatlarının korunması (B16, B10)', 'Motor ve kompresör hatları (C eğrisi)', 'Kablo kesitine göre seçilir: 2,5 mm² → 16 A, 1,5 mm² → 10 A'],
    [MAINS_CAUTION, 'Sigorta kabloyu korur, insanı değil: insan için kaçak akım rölesi (30 mA) gerekir.', 'Atan sigortayı nedenini bulmadan tekrar tekrar kaldırma; daha büyük amper takma.'],
  ),
  rcd: S(
    (c) => [
      ['Tip', `2 kutup (L + N), AC tipi, IEC 61008-1`],
      ['Anma akımı (In)', `${c.props.rating} A`],
      ['Kaçak akım duyarlılığı (IΔn)', `${Math.round(c.props.sens * 1000)} mA`],
      ['Açma süresi', '1 × IΔn: ≤ 300 ms (tipik ~40 ms) · 5 × IΔn: ≤ 40 ms'],
      ['Açmama sınırı', '< 0,5 × IΔn'],
      ['Anma gerilimi', '230 V AC'],
      ['Genişlik', '35 mm (2 modül), 35 mm DIN ray'],
    ],
    { 'L giriş': 'Faz girişi (üst, 1)', 'N giriş': 'Nötr girişi (üst, N)', 'L çıkış': 'Faz çıkışı (alt, 2) — yük hatları', 'N çıkış': 'Nötr çıkışı (alt, N) — yükün nötrü buradan dönmeli' },
    'Faz ve nötr iletkenleri bir toroid çekirdekten zıt yönde geçer; akımlar eşitken alanlar birbirini götürür. Akımın bir kısmı topraktan dönerse (kaçak) çekirdekte alan oluşur, sekonder sargısı hassas bir mandal bobinini (polarize röle) tetikler ve kontaklar açılır.',
    ['Konut girişleri ve priz hatları (30 mA, hayat koruma)', 'Banyo, mutfak, bahçe ve şantiye prizleri', 'Yangın koruma (300 mA, bina girişi)'],
    [MAINS_CAUTION, 'Aşırı yük ve kısa devreye karşı korumaz: önüne otomatik sigorta konur.', 'Çıkış tarafındaki nötr başka bir hattın nötrüyle birleştirilmez; yoksa sürekli atar.', 'Ayda bir T butonuyla test edilir.'],
  ),
  contactor: S(
    (c) => [
      ['Bobin', coilOf(c).label],
      ['Çekme / bırakma', '0,8 – 1,1 Uc / 0,3 – 0,6 Uc'],
      ['Ana kontak', '3 NO, 9 A AC-3 (4 kW 400 V motor), 25 A AC-1'],
      ['Yardımcı kontak', '1 NO (13–14)'],
      ['Kapanma / açılma süresi', '≈ 12 – 22 ms / 4 – 19 ms'],
      ['Bobin gücü (AC)', '≈ 70 VA çekişte, ≈ 7 VA tutmada'],
      ['Mekanik ömür', '≈ 15 milyon çevrim'],
    ],
    { A1: 'Bobin ucu A1 (kumanda fazı / +)', A2: 'Bobin ucu A2 (nötr / −)', L1: '1/L1 ana kontak girişi', L2: '3/L2 ana kontak girişi', L3: '5/L3 ana kontak girişi', T1: '2/T1 ana kontak çıkışı (motora)', T2: '4/T2 ana kontak çıkışı', T3: '6/T3 ana kontak çıkışı', 13: 'Yardımcı NO kontak (mühürleme için)', 14: 'Yardımcı NO kontak' },
    'Bobin akımı E biçimli lamine demir çekirdeği mıknatıslar ve hareketli çekirdeği (palet) çeker; palete bağlı köprü kontaklar ana kutupları kapatır. AC bobinlerde gölge halka (bakır sarım) akım sıfırdan geçerken çekirdeğin titreşmesini önler.',
    ['Motor yol verme (start-stop, mühürleme)', 'Isıtıcı ve aydınlatma gruplarını uzaktan anahtarlama', 'Termik röle ile birlikte motor koruma'],
    [MAINS_CAUTION, 'Bobin gerilimi etiketle aynı olmalı: 24 V bobine 230 V verilirse anında yanar.', 'Motor için termik röle ve uygun C eğrili sigorta ekle.'],
  ),
  overload: S(
    (c) => [
      ['Ayar aralığı (Ir)', '4 – 6 A (şu an ' + fmt(c.props.setting) + ' A)'],
      ['Açma sınıfı', 'Class 10: 7,2 × Ir’de 4 – 10 s'],
      ['Açmama / açma', '1,05 × Ir: 2 saatte açmaz · 1,2 × Ir: 2 saat içinde açar'],
      ['Yardımcı kontaklar', '1 NC (95–96) + 1 NO (97–98)'],
      ['Reset', 'Elle (mavi buton)'],
      ['Montaj', 'Kontaktörün altına doğrudan takılır (45 mm)'],
    ],
    { L1: 'Kutup 1 girişi (kontaktörün 2/T1 ucuna)', L2: 'Kutup 2 girişi', L3: 'Kutup 3 girişi', T1: 'Kutup 1 çıkışı (motor U)', T2: 'Kutup 2 çıkışı (motor V)', T3: 'Kutup 3 çıkışı (motor W)', 95: 'NC yardımcı kontak ucu (kontaktör bobin devresine seri)', 96: 'NC yardımcı kontak ucu', 97: 'NO yardımcı kontak ucu (arıza lambası)', 98: 'NO yardımcı kontak ucu' },
    'Her kutupta akım bir ısıtıcı sargıdan geçip bimetal şeridi ısıtır. Akım ayar değerinin üstündeyse şeritler bükülür ve ortak bir sürgüyü iterek yay mekanizmasını boşaltır; yardımcı kontaklar konum değiştirir. Ortam sıcaklığı dengeleme bimetali sonucu ortam sıcaklığından bağımsız yapar.',
    ['Asenkron motor aşırı yük koruması', 'Faz kopması (iki fazda çalışma) koruması'],
    [MAINS_CAUTION, 'Ana akımı kesmez: 95–96 mutlaka kontaktör bobin devresine bağlanmalı.', 'Ayar akımı motor etiketindeki anma akımına ayarlanır.'],
  ),
  timerelay: S(
    (c) => [
      ['Mod', TR_MODES[c.props.mode] ?? TR_MODES.on],
      ['Süre', `${String(c.props.delay).replace('.', ',')} s (0,1 s – 10 dk aralıkları)`],
      ['Besleme', '12 – 240 V AC/DC (A1–A2)'],
      ['Çıkış', '1 C/O (15 ortak, 16 NC, 18 NO), 8 A 250 V AC'],
      ['Tekrarlama hassasiyeti', '≈ ±%0,2'],
      ['Genişlik', '17,5 mm (1 modül)'],
    ],
    { A1: 'Besleme / tetik girişi (faz ya da +)', A2: 'Besleme dönüşü (nötr ya da −)', 15: 'Röle ortak ucu (C)', 16: 'Normalde kapalı (süre dolunca açılır)', 18: 'Normalde açık (süre dolunca kapanır)' },
    'Geniş aralıklı anahtarlamalı besleme, mikrodenetleyiciye ya da RC zamanlayıcıya gerilim verir; potansiyometreyle ayarlanan süre dolunca çıkış rölesi sürülür. Besleme kesilince zamanlayıcı sıfırlanır.',
    ['Yıldız-üçgen yol vermede geçiş gecikmesi', 'Merdiven otomatiği, banyo fanı gecikmesi', 'Kompresörün yeniden kalkış gecikmesi'],
    [MAINS_CAUTION, 'Süre ayarı gerilim yokken değiştirilmeli; bazı modellerde yeni süre ancak sonraki çevrimde geçerli olur.'],
  ),
  ksd301: S(
    (c) => [
      ['Açma sıcaklığı', `${c.props.model} °C ± 5 °C`],
      ['Geri dönüş', `≈ ${c.props.model - 15} °C (fark 10 – 25 °C)`],
      ['Kontak', c.props.form === 'no' ? 'NO (ısınınca kapanır)' : 'NC (ısınınca açılır)'],
      ['Anma', '250 V AC 10 A (dirençsel)'],
      ['Kontak direnci', '≤ 50 mΩ'],
      ['Ölçü', 'Ø16 mm gövde, 2 × 6,3 mm faston, flanşlı (24 mm delik arası)'],
    ],
    { 1: 'Faston ucu 1', 2: 'Faston ucu 2' },
    'Çift metalli (bimetal) çanak disk farklı genleşen iki metal katmandan yapılır. Ayar sıcaklığında disk aniden ters yöne “tık” diye bükülür (snap-action) ve bir pim üzerinden kontak yayını iter. Soğuyunca disk eski biçimine döner.',
    ['Su ısıtıcı, kahve makinesi, saç kurutma makinesi', 'Fan ve trafo aşırı ısı koruması', 'Kuluçka makinesi, 3D yazıcı ısıtıcı yedek koruması'],
    ['Sıcaklığı algılayan yüzey metal kapaktır: ısı kaynağına düz ve sıkı oturmalı.', 'Endüktif yükte (motor) akım anmanın yarısına düşer.', 'Kendiliğinden geri döndüğü için tek başına “emniyet” değildir; yedek olarak termik sigorta kullanılır.'],
  ),
  dimmer: S(
    (c) => [
      ['Ayar', `%${c.props.level} → tetikleme açısı ≈ ${Math.round(dimAlpha(c.props.level))}°`],
      ['Gerilim', '230 V AC 50 Hz'],
      ['Yük', '40 – 600 W akkor / halojen (dirençsel)'],
      ['Yöntem', 'Faz kesme (kenar başı, leading edge), triyak + diyak'],
      ['Bağlantı', '2 uçlu: L (faz girişi) ve lamba ucu'],
      ['Koruma', 'Cam sigorta (T 2,5 A), parazit bobini'],
    ],
    { L: 'Faz girişi (sigortadan gelen L)', Lamba: 'Lambaya giden anahtarlı faz (↑)' },
    'Her yarım periyotta RC ağı potansiyometreden dolar; kondansatör gerilimi diyağın kırılma gerilimini (~32 V) aşınca triyak tetiklenir ve akım sıfırdan geçene kadar iletir. Düğme direnci küçültünce tetikleme erkene kayar, lambaya daha büyük bir gerilim parçası ulaşır.',
    ['Akkor ve halojen lamba parlaklık ayarı', 'Lehim havyası, ısıtıcı ayarı (dirençsel)'],
    [MAINS_CAUTION, 'LED ve kompakt floresan lambalar “dimlenebilir” yazmıyorsa kullanılmaz: titrer, bozulur.', 'Motor (fan) için ayrı “fan dimmerı” kullan.', 'Toplam yük 600 W’ı aşmasın; dimmer ısınır.'],
  ),
  e27bulb: S(
    (c) => [
      ['Güç / gerilim', `${c.props.watt} W, 230 V`],
      ['Işık akısı', `≈ ${BULB_LM[c.props.watt]} lm (~${fmt(BULB_LM[c.props.watt] / c.props.watt)} lm/W)`],
      ['Sıcak direnç', `≈ ${Math.round((230 * 230) / c.props.watt)} Ω`],
      ['Soğuk direnç (20 °C)', `≈ ${Math.round(bulbR(c.props.watt, BULB_T0))} Ω`],
      ['Flaman sıcaklığı', '≈ 2700 K (sıcak beyaz)'],
      ['Ömür', '≈ 1000 saat'],
      ['Duy / balon', 'E27 (27 mm Edison vida), A60 (Ø60 × 105 mm)'],
    ],
    { L: 'Faz (duyun orta kontağına gitmeli)', N: 'Nötr (vida gövdesine — dokunulabilen kısım)' },
    'Akım ince sarmal tungsten teli ~2700 K’e ısıtır; sıcak cisim ışıması görünür ışık üretir (enerjinin yalnız ~%2’si ışık, gerisi ısı). Balon soy gazla (argon-azot) doldurulur ki tungsten buharlaşması yavaşlasın.',
    ['Dimmer ve faz kesme deneyleri', 'Seri test lambası (kısa devre arama)', 'Isıtma (kuluçka, terrarium)'],
    [MAINS_CAUTION, 'Balon 150 – 250 °C’ye ısınır: dokunma, yanıcı maddeye yaklaştırma.', 'Faz duyun orta kontağına, nötr vida gövdesine bağlanır.'],
  ),
  neon: S(
    [
      ['Ateşleme gerilimi', '≈ 65 – 95 V (AC) · simülasyonda 90 V'],
      ['Sürdürme gerilimi', '≈ 55 – 65 V'],
      ['Önerilen akım', '0,3 – 0,7 mA (en çok ~2 mA)'],
      ['Seri direnç', '120 V için 100 kΩ · 230 V için 150 – 220 kΩ'],
      ['Ömür', '≈ 25 000 saat (0,5 mA’de)'],
      ['Ölçü', 'Cam Ø6,4 × 16 mm, iki uç (NE-2/A1A)'],
    ],
    { 1: 'Elektrot 1 (DC’de katot olan elektrot ışır)', 2: 'Elektrot 2' },
    'İki elektrot arasındaki neon gazı yeterli alanda iyonlaşır (gaz boşalması); iyonlar katoda çarpıp elektron koparır ve katodun çevresinde turuncu “negatif ışıma” oluşur. Boşalmanın direnci negatiftir: seri direnç olmazsa akım çığ gibi artar.',
    ['Şebeke var / priz enerjili göstergesi', 'Anahtar ve uzatma kablosu ışığı', 'Gevşeme osilatörü (RC + neon) deneyleri'],
    ['230 V’a dirençsiz bağlama: lamba ark yapar ve bozulur.', MAINS_CAUTION],
  ),
  reedrelay: S(
    (c) => [
      ['Bobin', '5 V, 500 Ω (10 mA)'],
      ['Çekme / bırakma', '≤ 3,75 V / ≥ 0,75 V'],
      ['Kontak', '1 Form A (NO), 0,5 A anahtarlama, 1 A taşıma, en çok 10 W'],
      ['Anahtarlama gerilimi', 'en çok 200 V DC'],
      ['Çekme süresi', '≈ 0,5 ms'],
      ['İç diyot', c.props.diode === true || c.props.diode === 'true' ? 'Var (2 = +, 6 = −)' : 'Yok — dışarıdan 1N4148 önerilir'],
      ['Kılıf', 'SIL-4 (19,8 × 5,1 × 7,9 mm), uçlar 1-2-6-7, 2,54 mm adım'],
    ],
    { 1: 'Reed kontak ucu', 2: 'Bobin ucu (diyotlu sürümde +)', 6: 'Bobin ucu (diyotlu sürümde −)', 7: 'Reed kontak ucu' },
    'Bobin içine yerleştirilmiş cam tüpte iki ferromanyetik dil vardır. Bobin akımının alanı dilleri zıt kutuplu mıknatıslar hâline getirir; diller birbirini çekip değer. Akım kesilince yayınım esnekliğiyle ayrılırlar.',
    ['Arduino pininden doğrudan küçük sinyal anahtarlama', 'Ölçü cihazlarında sinyal yönlendirme', 'Düşük akımlı yalıtılmış kontak'],
    ['Kontak yalnız sinyal içindir: lamba ya da motor anahtarlama (reed kaynar).', 'Diyotsuz sürümde bobine ters paralel diyot ekle.'],
  ),
  latchrelay: S(
    [
      ['Bobin', '5 V tek bobinli (polariteyle SET/RESET), ≈ 70 Ω'],
      ['Darbe', '≥ 10 ms, önerilen 20 – 100 ms, ≥ 0,75 × 5 V'],
      ['Kontak', '1 C/O, ≈ 10 A 250 V AC'],
      ['Tutma gücü', '0 W (kalıcı mıknatıs)'],
      ['Kılıf', '19 × 15,5 × 15,3 mm (SRD boyutu)'],
    ],
    { COM: 'Ortak kontak', 'Bobin+': 'Bobin ucu: buraya + darbe → SET (COM–NO)', 'Bobin−': 'Bobin ucu: buraya + darbe → RESET (COM–NC)', NO: 'SET konumunda COM’a bağlı', NC: 'RESET konumunda COM’a bağlı' },
    'Manyetik devrede kalıcı bir mıknatıs vardır: palet iki konumdan hangisindeyse mıknatıs onu orada tutar. Bobin darbesi mıknatıs alanını bir yönde güçlendirip öbür yönde zayıflatarak paleti karşı konuma atar.',
    ['Pille çalışan vana, sulama ve kilit kontrolü', 'Elektrik kesilince konumu koruması gereken yükler', 'Uzaktan kumandalı akıllı anahtar'],
    ['Darbeden sonra bobin enerjisi kesilmeli.', 'Ters darbe için H köprüsü (L293D) ya da iki Arduino pini gerekir; bobine ters paralel diyot konmaz, iki yönlü TVS kullanılır.'],
  ),
  relay4: S(
    [
      ['Röle', '4 × SRD-05VDC-SL-C (5 V, 70 Ω)'],
      ['Kontak', '10 A 250 V AC / 10 A 30 V DC (her kanal)'],
      ['Tetikleme', 'LOW (IN pini GND’ye çekilince)'],
      ['Giriş akımı', '≈ 2 mA / kanal (optokuplör LED’i)'],
      ['Besleme', '5 V, kanal başına ≈ 72 mA'],
      ['Kart', '75 × 55 mm, 4 × Ø3 mm delik'],
    ],
    {
      GND: 'Toprak',
      IN1: 'Kanal 1 kontrol (LOW = çek)',
      IN2: 'Kanal 2 kontrol',
      IN3: 'Kanal 3 kontrol',
      IN4: 'Kanal 4 kontrol',
      VCC: '5 V (optokuplör ve — JD-VCC köprüsüyle — röle beslemesi)',
      ...Object.fromEntries([1, 2, 3, 4].flatMap((k) => [[`NO${k}`, `Kanal ${k} normalde açık`], [`COM${k}`, `Kanal ${k} ortak`], [`NC${k}`, `Kanal ${k} normalde kapalı`]])),
    },
    'IN LOW olunca optokuplörün LED’i VCC’den akım çeker, fototransistör sürücü transistörü (S8050) iletime sokar ve röle bobini enerjilenir. Bobine ters paralel 1N4148 diyot kapanma sıçramasını söndürür; JD-VCC köprüsü sökülürse röleler ayrı beslemeyle tam yalıtılır.',
    ['Ev otomasyonu: lamba, priz, pompa', 'Sulama sistemi vanaları', 'Arduino ile 12 V / 230 V yük anahtarlama'],
    [MAINS_CAUTION, 'Arduino açılırken pinler giriş (boşta) olduğundan röleler kısa süre çekebilir: setup() başında önce HIGH yaz, sonra OUTPUT yap.', 'Dört röle birlikte ~290 mA çeker: ayrı 5 V besleme kullan.'],
  ),
  estop: S(
    [
      ['Montaj', 'Ø22,3 mm delik; sarı tek delikli kutu (≈ 68 × 68 × 70 mm)'],
      ['Baş', 'Ø40 mm kırmızı mantar, basınca kilitli, çevirerek bırakma'],
      ['Kontak', '1 NC (11–12, zorla açılan) + 1 NO (13–14)'],
      ['Anma', '10 A 240 V AC (AC-15: 3 A)'],
      ['Standart', 'IEC 60947-5-5, ISO 13850'],
      ['Koruma sınıfı', 'IP65'],
    ],
    { 11: 'NC kontak ucu (acil stop devresi)', 12: 'NC kontak ucu', 13: 'NO kontak ucu (alarm / sinyal)', 14: 'NO kontak ucu' },
    'Mantara basılınca bir mandal kilitlenir ve NC kontak köprüsü mekanik olarak doğrudan itilerek açılır (zorla açılma: kaynamış kontak bile ayrılır). Kilit ancak baş çevrilince açılır; böylece makine yanlışlıkla yeniden çalışmaz.',
    ['Tezgâh, CNC, konveyör ve 3D yazıcı acil durdurma', 'Kontaktör bobin devresine seri', 'Robot ve atölye güvenlik devreleri'],
    ['Acil stop her zaman NC kontakla ve güç/kumanda devresini doğrudan keserek bağlanır; yalnız yazılıma (Arduino girişine) bağlamak yetmez.', 'Butonu bırakmak makineyi kendiliğinden başlatmamalı: ayrıca START gerekir.'],
  ),
  floatswitch: S(
    (c) => [
      ['Kontak', c.props.mount === 'nc' ? 'NC (su gelince açılır)' : 'NO (su gelince kapanır)'],
      ['Anma', '≈ 10 W, 100 V DC, 0,5 A'],
      ['Gövde', 'Polipropilen, M10 dişli, ≈ 52 mm boy'],
      ['Şamandıra', 'Ø24 mm halka, mıknatıslı'],
      ['Sıcaklık', '−10 … +85 °C'],
      ['Kablo', '2 × 0,3 mm², ≈ 35 cm'],
    ],
    { 1: 'Kablo ucu 1 (reed)', 2: 'Kablo ucu 2 (reed)' },
    'Gövdenin içinde sabit bir reed anahtar durur. Halka şamandıranın içindeki mıknatıs su seviyesiyle yukarı-aşağı kayar; reed’in hizasına gelince diller mıknatıslanıp kapanır. Şamandıra ters takılınca mıknatıs reed hizasına su yokken gelir.',
    ['Depo dolum ve taşma kontrolü', 'Pompanın kuru çalışma koruması', 'Akvaryum ve nemlendirici su seviyesi'],
    ['Pompayı doğrudan sürme (reed 0,5 A): röle ya da kontaktör kullan.', 'Suyun içinde yalnız düşük gerilim (5 – 24 V) kullan.', 'Arduino girişinde INPUT_PULLUP + kablonun biri GND.'],
  ),
  xt60: S(
    [
      ['Akım', 'Sürekli 30 A, kısa süre 60 A'],
      ['Kontak direnci', '≈ 0,5 – 1 mΩ'],
      ['Pim', 'Ø3,5 mm altın kaplı pirinç, yaylı'],
      ['Gövde', 'Sarı naylon (PA), ≈ 15,8 × 8,2 × 16 mm, 120 °C’ye dayanır'],
      ['Kablo', '12 AWG silikon (≈ 3,3 mm²)'],
      ['Takma ömrü', '≈ 1000 çevrim'],
    ],
    { 'A+': 'A tarafı artı (kırmızı kablo)', 'A−': 'A tarafı eksi (siyah kablo, pahlı köşe)', 'B+': 'B tarafı artı (kırmızı kablo)', 'B−': 'B tarafı eksi (siyah kablo)' },
    'Erkek pimin yarıklı yaylı ucu dişi kovanın içinde genişleyerek geniş bir yüzeyle temas eder; temas basıncı direnci düşük tutar. Pahlı gövde tek yönde girer.',
    ['LiPo pil – ESC / drone güç bağlantısı', 'Elektrikli kaykay, RC araç', 'Yüksek akımlı DC güç kabloları'],
    ['Pil tarafında DİŞİ konnektör kullan: erkek pimler çıplak kalırsa kısa devre olur.', 'Lehimlerken kabloya makaron geçir; iki pimi lehimle köprüleme.'],
  ),
  jstxh: S(
    [
      ['Adım', '2,50 mm'],
      ['Akım / gerilim', '3 A (22 AWG) / 250 V'],
      ['Kontak direnci', '≤ 10 mΩ (+ kablo)'],
      ['Kablo', '26 AWG, kırmızı/siyah, ≈ 10 cm'],
      ['Gövde', 'Beyaz naylon 66 (UL94V-0), kilit tırnaklı'],
      ['Başlık', 'B2B-XH-A (düz), 4,9 × 5,75 mm'],
    ],
    { 1: 'Başlık pini 1 (karttaki pin)', 2: 'Başlık pini 2', K1: 'Kablo ucu 1 (pin 1’e bağlı)', K2: 'Kablo ucu 2 (pin 2’ye bağlı)' },
    'Kabloya krimplenen dişi terminal (SXH-001T) yuvaya kilitlenir; yuva karttaki başlığa geçince terminal kare pime oturur. Yuvadaki tırnak başlıktaki çıkıntıya geçerek titreşimde çıkmayı önler.',
    ['Pil balans uçları (LiPo şarj)', 'Sensör, fan ve ekran kabloları', '3D yazıcı motor ve uç durdurma kabloları'],
    ['Kabloyu çekerek çıkarma: gövdeden tutarak çek.', 'Aynı görünen PH (2,0 mm) ve XH (2,5 mm) karıştırılmamalı.'],
  ),
};

// ================================================================ fiyat, İngilizce ad, simge

export const PRICES = {
  mcb: 160,
  rcd: 950,
  contactor: 650,
  overload: 600,
  timerelay: 480,
  ksd301: 25,
  dimmer: 260,
  e27bulb: 75,
  neon: 6,
  reedrelay: 70,
  latchrelay: 90,
  relay4: 130,
  estop: 280,
  floatswitch: 65,
  xt60: 35,
  jstxh: 8,
};

export const EN = {
  mcb: 'Miniature circuit breaker (MCB, B16)',
  rcd: 'Residual current device (RCD, 2P 40 A 30 mA)',
  contactor: 'Contactor (9 A, 3P + 1 NO)',
  overload: 'Thermal overload relay (4–6 A, class 10)',
  timerelay: 'Time delay relay (DIN rail, 12–240 V)',
  ksd301: 'Bimetal thermostat (KSD301, 85 °C NC)',
  dimmer: 'Light dimmer (rotary, 600 W)',
  e27bulb: 'Incandescent bulb (E27, 230 V, 60 W)',
  neon: 'Neon indicator lamp (NE-2)',
  reedrelay: 'Reed relay (SIL, 5 V, 1A)',
  latchrelay: 'Latching relay (5 V, single coil)',
  relay4: 'Relay board (5 V, 4 channels)',
  estop: 'Emergency stop button (mushroom, latching)',
  floatswitch: 'Float switch (vertical, reed)',
  xt60: 'XT60 connector pair (male + female)',
  jstxh: 'JST-XH connector (2-pin, with cable)',
};

export const GLYPHS = {
  mcb: '⏏️',
  rcd: '🛡️',
  contactor: '🧲',
  overload: '🌡️',
  timerelay: '⏲️',
  ksd301: '♨️',
  dimmer: '🔅',
  e27bulb: '💡',
  neon: '🟠',
  reedrelay: '🧲',
  latchrelay: '🔁',
  relay4: '🔌',
  estop: '🛑',
  floatswitch: '🛟',
  xt60: '🟨',
  jstxh: '⚪',
};
