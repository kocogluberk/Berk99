// "Neden?" paneli: seçili parçanın davranışını o anki gerçek değerlerle, formül formül açıklar.
// Saf fonksiyonlar: explain(c, ctx) → { lines: [{ t, f? , kind? }], lesson? } (DOM'a bağlı değil, test edilebilir).
import { termKey } from '../circuit.js';
import { getPart, localTerminals } from '../parts/index.js';
import { LED_COLORS } from '../parts/semi.js';
import { fmt } from '../format.js';
import { ICON } from './icons.js';

/** Parça türü → ilgili ders (📘 Konuyu öğren) */
export const LESSON_OF = {
  resistor: 'l2-ohm',
  lamp: 'l2-ohm',
  potentiometer: 'l2-bolucu',
  battery: 'l1-pil',
  dcsupply: 'l1-elektrik',
  led: 'l3-led',
  rgbled: 'l3-led',
  diode: 'l3-diyot',
  zener: 'l3-diyot',
  capacitor: 'l3-kondansator',
  electrolytic: 'l3-kondansator',
  inductor: 'l3-bobin',
  ldr: 'l3-sensor',
  thermistor: 'l3-sensor',
  switch: 'l3-anahtar',
  button: 'l3-anahtar',
  npn: 'l4-transistor-anahtar',
  pnp: 'l4-transistor-anahtar',
  nmos: 'l4-motor',
  motor: 'l4-motor',
  lm7805: 'l4-regulator',
  lm358: 'l4-opamp',
  ne555: 'l4-555',
  transformer: 'l5-dogrultma',
  bridge: 'l5-dogrultma',
  acsource: 'l5-ac',
  scope: 'l5-osiloskop',
  multimeter: 'l1-multimetre',
  junction: 'l2-kirchhoff',
  uno: 'l6-blink',
  nano: 'l6-blink',
  esp32: 'l6-blink',
  pico: 'l6-blink',
  rpi4: 'l6-rpi',
  lm2575: 'l19-buck',
  tl494: 'l19-buck',
  uc3843: 'l19-boost',
  mc34063: 'l10-regulator',
  hc08: 'l6-kapilar',
  hc00: 'l6-kapilar',
  hc32: 'l6-kapilar',
  hc86: 'l6-kapilar',
};

const n3 = (v, unit) => fmt(Math.abs(v), unit);

/** Terminalin bağlı olduğu ağdaki diğer parça uçları (kablolar ve breadboard üzerinden). */
export function neighbors(sim, c, t) {
  const net = sim?.net;
  if (!net) return [];
  const node = net.netOf(net.nodeOfKey(termKey(c.id, t)));
  if (node == null || node < -1) return [];
  const out = [];
  for (const e of net.compNodes.values()) {
    if (e.comp.id === c.id) continue;
    e.nodes.forEach((k, i) => {
      if (k != null && k >= -1 && net.netOf(k) === node) out.push({ comp: e.comp, t: i });
    });
  }
  return out;
}

const pinIdx = (c, name) => localTerminals(c).findIndex((p) => p.name === name);

const TR = (v, d = 2) => Number(v).toFixed(d).replace('.', ',');
/** Bir uca bağlı ilk direnç / kondansatör */
const partAt = (sim, c, name, types) => neighbors(sim, c, pinIdx(c, name)).map((n) => n.comp).find((q) => types.includes(q.type));

/** Anahtarlamalı güç kaynağı entegreleri: osilatör, doluluk ve o anki sınırlayan etken */
function smpsLines(c, r, lines, ctx) {
  const sim = ctx.sim;
  const run = c.type === 'lm2575' ? r.fsw > 0 : r.run;
  const meas = (extra = '') => {
    if (r.fsw > 0) lines.push({ f: `Anahtarlama: f = ${n3(r.fsw, 'Hz')},  doluluk D = %${TR((r.duty || 0) * 100, 1)}${extra}` });
  };
  if (c.type === 'lm2575') {
    lines.push({ t: 'İçteki transistör girişi 52 kHz ile açıp kapatır; bobin ve yakalama diyodu bu darbeleri düz bir gerilime çevirir. Çıkış, açık kalma oranı D ile ayarlanır.' });
    lines.push({ f: 'V_çıkış ≈ D · V_giriş (kayıplar dahil D biraz büyür)' });
    if (!run) lines.push({ t: 'Şu an kapalı: giriş çok düşük ya da ON/OFF ucu GND’de değil.', kind: 'warn' });
    meas();
    lines.push({ f: `Giriş ${n3(r.vin || 0, 'V')},  geri besleme (FB) ${n3(r.vfb || 0, 'V')}` });
    lines.push(c.props.model === 'sw' ? { t: 'Ayrıntılı benzetim: her darbe hesaplanır, bu yüzden zaman yavaş akar.', kind: 'note' } : { t: 'Hızlı benzetim: darbelerin ortalaması hesaplanır. Dalga biçimini görmek için Benzetim ayarını “Ayrıntılı” yap.', kind: 'note' });
    return;
  }
  const cap = ['capacitor', 'filmcap'];
  if (c.type === 'uc3843') {
    const RT = partAt(sim, c, 'RT/CT', ['resistor']);
    const CT = partAt(sim, c, 'RT/CT', cap);
    lines.push({ t: 'Her periyotta çıkış açılır; ISENSE gerilimi hata yükseltecinin belirlediği tepe değere varınca kapanır (akım kipi).' });
    if (RT && CT) lines.push({ f: `f_osilatör ≈ 1,72 / (RT · CT) = 1,72 / (${n3(RT.props.resistance, 'Ω')} × ${n3(CT.props.capacitance * 1e-6, 'F')}) = ${n3(1.72 / (RT.props.resistance * CT.props.capacitance * 1e-6), 'Hz')}` });
    if (!run) lines.push({ t: `Düşük gerilim kilidi: VCC = ${n3(r.vcc || 0, 'V')}; entegre henüz kalkmadı.`, kind: 'warn' });
    meas();
    const th = Math.min(1, Math.max(0, ((r.vcomp || 0) - 1.4) / 3));
    if (run) lines.push({ f: `ISENSE eşiği = (V_COMP − 1,4 V) / 3 = (${TR(r.vcomp || 0)} − 1,4) / 3 → ${TR(th)} V (en çok 1 V)` });
  } else if (c.type === 'tl494') {
    const RT = partAt(sim, c, 'RT', ['resistor']);
    const CT = partAt(sim, c, 'CT', cap);
    lines.push({ t: 'CT’deki testere dalga, hata yükseltecinin çıkışı (FEEDBACK) ile karşılaştırılır: testere daha yüksekken çıkış transistörleri iletir.' });
    if (RT && CT) lines.push({ f: `f_osilatör ≈ 1,1 / (RT · CT) = 1,1 / (${n3(RT.props.resistance, 'Ω')} × ${n3(CT.props.capacitance * 1e-6, 'F')}) = ${n3(1.1 / (RT.props.resistance * CT.props.capacitance * 1e-6), 'Hz')}` });
    if (!run) lines.push({ t: `VCC = ${n3(r.vcc || 0, 'V')}: entegre çalışmıyor (en az 7 V ister).`, kind: 'warn' });
    meas();
    if (run) lines.push({ f: `FEEDBACK = ${TR(r.vcomp || 0)} V: yükselince doluluk azalır (≈ 0,5 V’ta en çok, ≈ 3,5 V’ta sıfır)` });
  } else {
    const CT = partAt(sim, c, 'CT', cap);
    lines.push({ t: 'Geri besleme 1,25 V’un altındaysa anahtar her osilatör darbesinde açılır; üstündeyse darbe atlanır.' });
    if (CT) lines.push({ f: `t_açık ≈ CT / 4·10⁻⁵ = ${n3((CT.props.capacitance * 1e-6) / 4e-5, 's')}` });
    if (!run) lines.push({ t: `VCC = ${n3(r.vcc || 0, 'V')}: entegre çalışmıyor (en az 3 V ister).`, kind: 'warn' });
    meas(' (atlanan darbelerle ortalama)');
    if (run) lines.push({ f: `FB = ${TR(r.vfb || 0)} V ${r.vfb < 1.25 ? '<' : '≥'} 1,25 V → ${r.vfb < 1.25 ? 'darbe verilir' : 'darbe atlanır'}` });
  }
}

/** 555 kararsız devresinde R1 (VCC–DIS), R2 (DIS–THR) ve C (THR–GND) bul. */
export function find555(sim, c) {
  const at = (name) => neighbors(sim, c, pinIdx(c, name));
  const res = (list) => list.filter((n) => n.comp.type === 'resistor').map((n) => n.comp);
  const dis = res(at('DIS'));
  const vccIds = new Set(at('VCC').map((n) => n.comp.id));
  const thrIds = new Set(at('THR').map((n) => n.comp.id));
  const R1 = dis.find((r) => vccIds.has(r.id));
  const R2 = dis.find((r) => thrIds.has(r.id) && r !== R1);
  const C = at('THR')
    .map((n) => n.comp)
    .find((k) => k.type === 'capacitor' || k.type === 'electrolytic');
  return { R1, R2, C };
}

/** Bir pilin/kaynağın beslediği toplam devre direnci ≈ V / I */
function sourceLines(c, r, lines) {
  const V = c.props.voltage ?? Math.abs(r.V);
  const I = Math.abs(r.output ?? r.I ?? 0);
  lines.push({ t: `Kaynak ${n3(V, 'V')} gerilim üretir; devre ondan ${n3(I, 'A')} akım çeker.` });
  if (I > 1e-6) {
    lines.push({ f: `R_toplam = V / I = ${n3(V, 'V')} / ${n3(I, 'A')} = ${n3(V / I, 'Ω')}`, t: 'Kaynağın “gördüğü” toplam direnç (eşdeğer direnç).' });
    lines.push({ f: `P = V · I = ${n3(V, 'V')} × ${n3(I, 'A')} = ${n3(V * I, 'W')}`, t: 'Kaynağın devreye verdiği güç.' });
  } else lines.push({ t: 'Akım yok: devre açık (anahtar açık, kopuk kablo ya da kaynağa dönüş yolu yok).', kind: 'warn' });
  if (c.props.realistic && Number.isFinite(r.hoursLeft)) {
    lines.push({ f: `t ≈ kapasite / I = ${c.props.capacity} mAh / ${n3(I * 1000, '')} mA ≈ ${r.hoursLeft >= 1 ? `${r.hoursLeft.toFixed(1)} saat` : `${Math.round(r.hoursLeft * 60)} dk`}`, t: 'Pil ömrü kabaca kapasitenin akıma bölümüdür.' });
  }
}

/**
 * Seçili parçanın açıklaması.
 * ctx: { circuit, sim } — sim.result ve sim.net kullanılır.
 */
export function explain(c, ctx) {
  const def = getPart(c.type);
  const r = ctx.sim?.result?.comp.get(c.id) || { V: 0, I: 0, P: 0 };
  const lines = [];
  const V = Math.abs(r.V || 0);
  const I = Math.abs(r.I || 0);
  const P = Math.abs(r.P || 0);
  const p = c.props;
  const burned = p.burned || p.blown;
  if (burned) lines.push({ t: `${c.label} ${p.blown ? 'patlamış / atmış' : 'yanmış'}: artık açık devre gibi davranıyor. Aşağıdaki değerler yenisini takınca geçerli olur.`, kind: 'warn' });

  switch (c.type) {
    case 'resistor':
    case 'lamp':
    case 'motor': {
      const R = p.resistance;
      lines.push({ t: `Üzerindeki gerilim ${n3(V, 'V')}, direnci ${n3(R, 'Ω')}. Ohm yasasına göre akım:` });
      lines.push({ f: `I = V / R = ${n3(V, 'V')} / ${n3(R, 'Ω')} = ${n3(V / R, 'A')}` });
      lines.push({ f: `P = V · I = ${n3(V, 'V')} × ${n3(I, 'A')} = ${n3(P, 'W')}`, t: 'Bu güç ısıya (lambada ışığa, motorda harekete) dönüşür.' });
      if (p.ratedPower) {
        const pct = (P / p.ratedPower) * 100;
        lines.push({
          t: `Anma gücü ${n3(p.ratedPower, 'W')} → şu an %${pct.toFixed(0)} yükte. ${pct > 100 ? 'Sınır aşıldı: ısınır ve yanar! Daha büyük güçlü bir parça ya da daha büyük direnç kullan.' : pct > 60 ? 'Sınıra yakın: güvenlik için genelde %50 altı tercih edilir.' : 'Güvenli bölgede.'}`,
          kind: pct > 100 ? 'warn' : pct > 60 ? 'note' : 'ok',
        });
      }
      break;
    }
    case 'potentiometer': {
      const R = p.resistance;
      const a = (p.position ?? 50) / 100;
      lines.push({ t: `Toplam direnç ${n3(R, 'Ω')}; sürgü %${(a * 100).toFixed(0)} konumunda, direnci iki parçaya böler:` });
      lines.push({ f: `R_üst = ${n3(R * (1 - a), 'Ω')},  R_alt = ${n3(R * a, 'Ω')}` });
      if (r.wiper != null) lines.push({ f: `V_orta ≈ V_uç · R_alt / R_toplam → ölçülen orta uç gerilimi ${n3(r.wiper, 'V')}`, t: 'Bu bir gerilim bölücüdür: orta uç, iki uç arasındaki gerilimin sürgü oranında bir kısmını verir.' });
      break;
    }
    case 'led': {
      const col = LED_COLORS[p.color] || LED_COLORS.red;
      lines.push({ t: `${col.name} LED yaklaşık ${col.vf} V eşik (ileri) gerilimine sahiptir. Bunun altında neredeyse hiç akım geçmez; üstünde akım hızla artar.` });
      lines.push({ f: `Şu an: V_LED = ${n3(V, 'V')},  I = ${n3(I, 'A')}` });
      if (I < 0.0005) lines.push({ t: 'LED sönük: ya gerilim eşiğin altında, ya ters bağlı (anot + tarafa gelmeli), ya da devre açık.', kind: 'warn' });
      else if (I > 0.025) lines.push({ t: `Akım 20 mA’i aşıyor: LED yanabilir. Seri direnci büyüt: R = (V_kaynak − ${col.vf}) / 0,015.`, kind: 'warn' });
      else lines.push({ t: 'Akım güvenli aralıkta (≈5–20 mA). Parlaklık akımla orantılıdır.', kind: 'ok' });
      for (const Vs of [5, 9]) lines.push({ f: `${Vs} V için seri direnç: R = (${Vs} − ${col.vf}) / 0,015 A ≈ ${Math.round((Vs - col.vf) / 0.015)} Ω` });
      break;
    }
    case 'diode':
    case 'zener': {
      lines.push({ t: 'Diyot akımı yalnızca anottan katoda (tek yönde) geçirir; iletimde üzerinde ≈0,6–0,7 V düşer.' });
      lines.push({ f: `V = ${n3(r.V || 0, 'V')},  I = ${n3(I, 'A')}` });
      lines.push({ t: (r.V || 0) > 0.4 ? 'İleri yönde kutuplanmış: iletimde.' : 'Ters yönde ya da eşiğin altında: yalıtımda (akım ≈ 0).', kind: 'note' });
      break;
    }
    case 'capacitor':
    case 'electrolytic': {
      const C = p.capacitance * 1e-6;
      lines.push({ t: `Kondansatör yük depolar. Kapasite ${n3(C, 'F')}, şu anki gerilim ${n3(V, 'V')}:` });
      lines.push({ f: `Q = C · V = ${n3(C, 'F')} × ${n3(V, 'V')} = ${n3(C * V, 'C')}` });
      lines.push({ f: `E = ½ · C · V² = ${n3(0.5 * C * V * V, 'J')}` });
      // seri direnç bulunursa τ
      const R = [0, 1]
        .flatMap((t) => neighbors(ctx.sim, c, t))
        .map((n) => n.comp)
        .find((k) => k.type === 'resistor');
      if (R) lines.push({ f: `τ = R · C = ${n3(R.props.resistance, 'Ω')} × ${n3(C, 'F')} = ${n3(R.props.resistance * C, 's')}`, t: `${R.label} ile: 1τ’da %63, 5τ’da ≈%99 dolar/boşalır.` });
      lines.push({ t: I > 1e-6 ? `Akım akıyor (${n3(I, 'A')}): kondansatör şu an dolup boşalıyor.` : 'Akım ≈ 0: kondansatör dolu (DC’de açık devre gibi davranır).', kind: 'note' });
      if (c.type === 'electrolytic') lines.push({ t: `Kutuplu! + ucu yüksek gerilime bağlanmalı ve ${p.ratedVoltage} V anma gerilimi aşılmamalı.`, kind: (r.V || 0) < -0.5 ? 'warn' : 'note' });
      break;
    }
    case 'battery':
    case 'dcsupply':
      sourceLines(c, r, lines);
      break;
    case 'npn':
    case 'pnp': {
      const Ib = Math.abs(r.Ib || 0);
      const region = r.region || 'kesim';
      lines.push({ t: 'Transistörde küçük baz akımı (Ib) büyük kollektör akımını (Ic) kontrol eder.' });
      lines.push({ f: `Ib = ${n3(Ib, 'A')},  Ic = ${n3(I, 'A')},  Vce = ${n3(r.V || 0, 'V')}` });
      if (Ib > 1e-9) lines.push({ f: `β (kazanç) = Ic / Ib = ${(I / Ib).toFixed(0)}` });
      const txt = {
        kesim: 'KESİMDE: baz akımı yok → transistör kapalı bir anahtar gibi (Ic ≈ 0).',
        aktif: 'AKTİF bölgede: Ic ≈ β · Ib, yükselteç gibi çalışıyor.',
        doyum: 'DOYUMDA: Vce ≈ 0,1–0,2 V, tam açık bir anahtar gibi; Ic artık yük direnci tarafından sınırlanıyor.',
      }[region];
      lines.push({ t: txt, kind: 'note' });
      break;
    }
    case 'nmos': {
      lines.push({ t: `MOSFET gerilimle sürülür: kapı–kaynak gerilimi (Vgs) eşik gerilimini (Vth = ${p.vth} V) aşınca kanal açılır.` });
      lines.push({ f: `Vgs = ${n3(r.vgs || 0, 'V')} ${(r.vgs || 0) > p.vth ? '>' : '<'} Vth = ${p.vth} V → ${r.on ? 'AÇIK' : 'KAPALI'}` });
      lines.push({ f: `Id = ${n3(I, 'A')},  Vds = ${n3(V, 'V')},  P = ${n3(P, 'W')}` });
      lines.push({ t: 'Kapıdan neredeyse hiç akım akmaz; bu yüzden Arduino pini gibi zayıf kaynaklarla büyük yükler sürülebilir.', kind: 'note' });
      break;
    }
    case 'lm358': {
      const v = (n) => {
        const k = pinIdx(c, n);
        return k < 0 ? null : (ctx.sim?.result?.nodeV?.get(termKey(c.id, k)) ?? null);
      };
      const vp = v('IN1+');
      const vn = v('IN1−');
      lines.push({ t: 'Op-amp iki girişinin farkını çok büyük bir kazançla (≈100 000) yükseltir: V_çıkış = A · (V+ − V−).' });
      if (vp != null && vn != null) {
        lines.push({ f: `V+ = ${n3(vp, 'V')},  V− = ${n3(vn, 'V')} → V+ ${vp > vn ? '>' : '<'} V−` });
        lines.push({ t: `Geri besleme yoksa karşılaştırıcı gibi çalışır: çıkış ${vp > vn ? 'YÜKSEK (≈ VCC − 1,5 V)' : 'DÜŞÜK (≈ 0 V)'}.`, kind: 'note' });
      }
      lines.push({ f: `Çıkış 1 = ${n3(r.V || 0, 'V')}` });
      break;
    }
    case 'ne555': {
      const { R1, R2, C } = find555(ctx.sim, c);
      lines.push({ t: '555 kararsız (astable) modda kondansatörü 1/3·VCC ile 2/3·VCC arasında doldurup boşaltarak kare dalga üretir.' });
      if (R1 && R2 && C) {
        const r1 = R1.props.resistance;
        const r2 = R2.props.resistance;
        const cap = C.props.capacitance * 1e-6;
        const f = 1.44 / ((r1 + 2 * r2) * cap);
        lines.push({ f: `f = 1,44 / ((R1 + 2·R2) · C) = 1,44 / ((${n3(r1, 'Ω')} + 2×${n3(r2, 'Ω')}) × ${n3(cap, 'F')}) = ${n3(f, 'Hz')}` });
        lines.push({ f: `Doluluk = (R1 + R2) / (R1 + 2·R2) = %${(((r1 + r2) / (r1 + 2 * r2)) * 100).toFixed(0)}` });
        lines.push({ t: `R1 = ${R1.label}, R2 = ${R2.label}, C = ${C.label}. Frekansı düşürmek için C’yi ya da R2’yi büyüt.`, kind: 'note' });
      } else lines.push({ t: 'Zamanlama elemanları bulunamadı: R1 VCC–DIS, R2 DIS–THR arasına, C THR(+TRIG)–GND arasına bağlanmalı.', kind: 'warn' });
      lines.push({ f: `Çıkış (pin 3) = ${n3(r.V || 0, 'V')}` });
      break;
    }
    case 'lm2575':
    case 'uc3843':
    case 'tl494':
    case 'mc34063':
      smpsLines(c, r, lines, ctx);
      break;
    case 'ldr': {
      lines.push({ t: `Işığa bağımlı direnç: ışık arttıkça direnci düşer. Şu an ${p.lux} lüks.` });
      if (r.R) lines.push({ f: `R_LDR ≈ ${n3(r.R, 'Ω')}  (karanlıkta MΩ, güneşte ~100 Ω)` });
      lines.push({ t: 'Genelde bir sabit dirençle gerilim bölücü kurulur; orta nokta gerilimi ışığa göre değişir.', kind: 'note' });
      break;
    }
    case 'junction':
      break;
    default: {
      if (def.board) {
        lines.push({ t: 'Mikrodenetleyici kartı: program pinlere HIGH (≈ VCC) ya da LOW (0 V) yazar, girişleri okur.' });
        lines.push({ f: `Kartın çektiği akım: ${n3(I, 'A')}` });
        lines.push({ t: 'Bir pinden en fazla ≈20 mA çekilmeli; LED’leri seri dirençle, motorları transistör/MOSFET ile sür.', kind: 'note' });
      } else if (def.source) sourceLines(c, r, lines);
      else if (V || I) {
        lines.push({ f: `V = ${n3(V, 'V')},  I = ${n3(I, 'A')},  P = ${n3(P, 'W')}` });
        if (I > 1e-9) lines.push({ f: `Eşdeğer direnç ≈ V / I = ${n3(V / I, 'Ω')}` });
      }
    }
  }
  return { lines, lesson: LESSON_OF[c.type] };
}

/**
 * Kirchhoff akım yasası: bir parçanın (ör. bağlantı noktası) her ucundaki kabloların akımları.
 * Dönüş: [{ term, items: [{ label, I (uca doğru +) }], sum }]
 */
export function kclAt(c, ctx) {
  const out = [];
  const res = ctx.sim?.result;
  // yalnızca bağlantı noktalarında tüm akım kablolardan geçer (parçanın kendi akımı yok)
  if (!res || c.type !== 'junction') return out;
  const n = localTerminals(c).length;
  for (let t = 0; t < n; t++) {
    const items = [];
    for (const w of ctx.circuit.wires) {
      const I = res.wire.get(w.id) ?? 0; // a → b yönünde
      if (w.a.id === c.id && w.a.t === t) items.push({ w, I: -I });
      else if (w.b.id === c.id && w.b.t === t) items.push({ w, I });
    }
    if (items.length < 2) continue;
    out.push({ term: t, items, sum: items.reduce((s, x) => s + x.I, 0) });
  }
  return out;
}

const escH = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

/** Panel HTML'i */
export function explainHTML(c, ctx, termLabel = (w) => w.id) {
  const { lines, lesson } = explain(c, ctx);
  let html = lines
    .map((l) => {
      const cls = l.kind ? ` ex-${l.kind}` : '';
      return `${l.f ? `<div class="ex-f">${escH(l.f)}</div>` : ''}${l.t ? `<p class="ex-t${cls}">${escH(l.t)}</p>` : ''}`;
    })
    .join('');
  const kcl = kclAt(c, ctx);
  for (const k of kcl) {
    html += `<p class="ex-t">Kirchhoff akım yasası: bu noktaya giren akımların toplamı çıkanlara eşittir.</p><div class="ex-f">${k.items
      .map((x) => `${x.I >= 0 ? '+' : '−'}${fmt(Math.abs(x.I), 'A')} (${escH(termLabel(x.w))})`)
      .join('  ')}<br>Σ = ${fmt(Math.abs(k.sum) < 1e-9 ? 0 : k.sum, 'A')} ✓</div>`;
  }
  if (!html) html = '<p class="ex-t muted">Bu parça için ayrıntılı açıklama yok; teknik bilgi kartına bak.</p>';
  if (lesson) html += `<button type="button" class="small ex-lesson" data-lesson="${lesson}">${ICON.book} Konuyu öğren</button>`;
  return html;
}
