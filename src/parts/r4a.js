// r4 yeni parçalar (r4a). Her grup kendi parça tanımlarını, temel bilgi kartlarını, fiyatlarını,
// İngilizce adlarını ve kütüphane simgelerini dışa aktarır; kayıt dosyaları bunları birleştirir.
//
// r4a: pasifler (trimpot, KTY81 PTC, MKT film kondansatör, şönt), yarı iletkenler (JFET, DB3 diyak,
// iki renkli LED, flaşör LED) ve giriş/çıkış elemanları (katı hal rölesi, mekanik klavye anahtarı,
// döner seçici, yarıklı optik algılayıcı).
import { twoTerm, clamp, actual, diodeParams, diodeIV, stampDiode, stampNumeric } from './util.js';
import { PARTS as BASIC, capacitor } from './basic.js';
import { ledParams, LED_COLORS, mosI } from './semi.js';

const SW_R = 1e-3;
const snapI = (I) => (Math.abs(I) < 1e-9 ? 0 : I);
const byType = (list, t) => list.find((p) => p.type === t);
const dec = (v) => String(v).replace('.', ',');
const mA = (i) => `${(Math.abs(i) * 1000).toFixed(1).replace('.', ',')} mA`;

/** Direnç değeri: 4,7 kΩ */
export function ohmText(v) {
  if (v >= 1e6) return `${dec(+(v / 1e6).toPrecision(3))} MΩ`;
  if (v >= 1e3) return `${dec(+(v / 1e3).toPrecision(3))} kΩ`;
  if (v < 1) return `${dec(+v.toPrecision(2))} Ω`;
  return `${dec(+v.toPrecision(3))} Ω`;
}
/** Üç haneli trimpot kodu: 10 kΩ → 103 */
export function rCode(v) {
  const e = Math.max(0, Math.floor(Math.log10(v)) - 1);
  return `${Math.round(v / 10 ** e)}${e}`;
}

/** İki uçlu direnç davranışı. */
function resistive(getR) {
  return {
    stamp(ctx, c, st, e) {
      ctx.g(e.nodes[0], e.nodes[1], 1 / Math.max(getR(c), 1e-6));
    },
    current(c, st, S) {
      return (S.v(0) - S.v(1)) / Math.max(getR(c), 1e-6);
    },
  };
}

/** Yumuşak rampa: ln(1 + e^x), taşmasız */
const softplus = (x) => (x > 30 ? x : Math.log1p(Math.exp(x)));

// ---------------------------------------------------------------- trimpot (Bourns 3362P)

const TRIM_VALUES = [100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000, 1000000];
const TRIM_END_R = 2; // Ω — uç direnci (3362: ≤ 2 Ω ya da %1)

const TRIMPOT = {
  type: 'trimpot',
  name: 'Trimpot (3362P, tek tur)',
  prefix: 'RV',
  category: 'Pasif',
  desc: 'Tornavidayla ayarlanan 6,6 mm kare ayarlı direnç (Bourns 3362P tipi). Bir kez ayarlanıp bırakılan kalibrasyon noktaları içindir: sensör eşiği, LCD kontrastı, regülatör çıkışı. Tek turdur (~260°); orta bacak (2) silicidir. Konumu özellikler panelinden ayarla.',
  terminals: [
    { x: -0.5, z: 0, name: '1' },
    { x: 0, z: -0.5, name: '2 (W)' },
    { x: 0.5, z: 0, name: '3' },
  ],
  defaults: () => ({ resistance: 10000, position: 50, tolerance: 10 }),
  schema: [
    { key: 'position', label: 'Ayar (silici konumu)', kind: 'range', unit: '%', min: 0, max: 100, step: 1 },
    { key: 'resistance', label: 'Toplam direnç', kind: 'select', rebuild: true, options: TRIM_VALUES.map((v) => [v, `${ohmText(v)} (${rCode(v)})`]) },
  ],
  pRated: () => 0.5,
  stamp(ctx, c, st, e) {
    const [a, w, b] = e.nodes;
    const R = actual(c, 'resistance');
    const p = clamp(c.props.position / 100, 0, 1);
    ctx.g(a, w, 1 / Math.max(p * R, TRIM_END_R));
    ctx.g(w, b, 1 / Math.max((1 - p) * R, TRIM_END_R));
  },
  report(c, st, S) {
    const R = actual(c, 'resistance');
    const p = clamp(c.props.position / 100, 0, 1);
    const r1 = Math.max(p * R, TRIM_END_R);
    const r2 = Math.max((1 - p) * R, TRIM_END_R);
    const Ia = (S.v(0) - S.v(1)) / r1;
    const Ib = (S.v(1) - S.v(2)) / r2;
    return { V: S.v(0) - S.v(2), I: snapI(Ia), P: Ia * Ia * r1 + Ib * Ib * r2, wiper: S.v(1) - S.v(2), r1w: r1, rw3: r2, iw: snapI(Ia - Ib) };
  },
  warn: (c, st, r) => {
    if (Math.abs(r.iw) > 0.1) return `${c.label}: silici akımı ${mA(r.iw)} — trimpot sürgüsü yük akımı taşımaz; silici çıkışını yüksek dirençli girişe bağla.`;
    return r.P > 0.5 ? `${c.label}: ${r.P.toFixed(2)} W > 0,5 W anma gücü — trimpot ısınıyor.` : null;
  },
};

// ---------------------------------------------------------------- PTC: KTY81-110 silisyum sıcaklık sensörü

/** NXP KTY81-110: R(T) = R25 · (1 + A·ΔT + B·ΔT²), ΔT = T − 25 °C */
export const KTY = { R25: 1000, A: 7.88e-3, B: 1.937e-5 };
export function ktyR(tc) {
  const d = clamp(tc, -55, 150) - 25;
  return KTY.R25 * (1 + KTY.A * d + KTY.B * d * d);
}

/** Toleranslı gerçek direnç (tolerans açıksa parçaya özgü sabit sapma) */
const ptcR = (c) => ktyR(c.props.temperature) * actual({ id: c.id, props: { one: 1, tolerance: c.props.tolerance } }, 'one');

const PTC = {
  type: 'ptc',
  name: 'PTC termistör (KTY81-110)',
  prefix: 'TH',
  category: 'Pasif',
  desc: 'Silisyum PTC sıcaklık sensörü: sıcaklık arttıkça direnci düzgün biçimde artar (25 °C’de 1000 Ω, ~%0,79/°C). NTC’ye göre çok daha doğrusal; gerilim bölücüyle analog girişe bağlanır. −55 … +150 °C. Ölçüm akımı ~1 mA olmalı (öz ısınma).',
  terminals: twoTerm(0.5),
  defaults: () => ({ temperature: 25, tolerance: 1 }),
  schema: [{ key: 'temperature', label: 'Sıcaklık', kind: 'range', unit: '°C', min: -55, max: 150, step: 1 }],
  ...resistive(ptcR),
  report(c, st, S) {
    const R = ptcR(c);
    const V = S.v(0) - S.v(1);
    return { V, I: snapI(V / R), P: (V * V) / R, R };
  },
  warn: (c, st, r) =>
    Math.abs(r.I) > 0.01
      ? `${c.label}: ${mA(r.I)} — KTY81 en fazla 10 mA taşır; ölçüm için ~1 mA kullan.`
      : Math.abs(r.I) > 0.003
        ? `${c.label}: ${mA(r.I)} ölçüm akımı sensörü kendi kendine ısıtır, okuma yükselir (önerilen ~1 mA).`
        : null,
};

// ---------------------------------------------------------------- MKT polyester film kondansatör

const FILM_C = [
  [0.1, '100 nF (104)'],
  [0.22, '220 nF (224)'],
  [0.47, '470 nF (474)'],
  [1, '1 µF (105)'],
];

const FILMCAP = {
  type: 'filmcap',
  name: 'Film kondansatör (MKT polyester)',
  prefix: 'C',
  category: 'Pasif',
  desc: 'Metalize polyester (PET) film, dikdörtgen kutu: kutupsuz, kararlı ve az kayıplı. Ses kuplajı, filtre, zamanlama ve şebeke dışı parazit bastırma için. 100 nF – 1 µF, 63 V / 100 V DC; bacak aralığı 5 mm.',
  terminals: twoTerm(0.5),
  defaults: () => ({ capacitance: 0.1, ratedVoltage: 63, tolerance: 5 }),
  schema: [
    { key: 'capacitance', label: 'Kapasite', kind: 'select', rebuild: true, options: FILM_C },
    { key: 'ratedVoltage', label: 'Dayanma gerilimi', kind: 'select', rebuild: true, options: [[63, '63 V DC'], [100, '100 V DC']] },
    { key: 'tolerance', label: 'Tolerans', kind: 'select', options: [[5, '±%5 (J)'], [10, '±%10 (K)']] },
  ],
  ...capacitor(false),
  warn: (c, st, r) => (Math.abs(r.V) > c.props.ratedVoltage ? `${c.label}: ${Math.abs(r.V).toFixed(1)} V > ${c.props.ratedVoltage} V dayanma gerilimi — film delinebilir.` : null),
};

// ---------------------------------------------------------------- şönt (akım ölçme direnci)

const SHUNT = {
  type: 'shunt',
  name: 'Akım ölçme direnci (şönt)',
  prefix: 'R',
  category: 'Pasif',
  desc: 'Çok küçük değerli (0,1 Ω / 0,01 Ω), ±%1 hassas güç direnci. Yük akımıyla seri bağlanır; üzerindeki küçük gerilim (V = I·R) ölçülerek akım bulunur: 0,1 Ω’da 1 A → 100 mV. Op-amp, INA219/INA226 ya da ADC ile okunur.',
  terminals: twoTerm(2),
  defaults: () => ({ resistance: 0.1, ratedPower: 2, tolerance: 1 }),
  schema: [
    { key: 'resistance', label: 'Direnç', kind: 'select', rebuild: true, options: [[0.1, '0,1 Ω (R100)'], [0.05, '0,05 Ω (R050)'], [0.01, '0,01 Ω (R010)']] },
    { key: 'ratedPower', label: 'Anma gücü', kind: 'select', rebuild: true, options: [[1, '1 W'], [2, '2 W'], [3, '3 W']] },
  ],
  ...resistive((c) => actual(c, 'resistance')),
  report(c, st, S) {
    const R = actual(c, 'resistance');
    const V = S.v(0) - S.v(1);
    const I = snapI(V / R);
    return { V, I, P: I * I * R, mv: V * 1000 };
  },
  warn: (c, st, r) => (r.P > c.props.ratedPower ? `${c.label}: ${r.P.toFixed(2)} W > ${c.props.ratedPower} W — şönt ısınıyor, direnci sıcaklıkla kayar; daha büyük güçlü ya da daha küçük değerli şönt seç.` : null),
};

// ---------------------------------------------------------------- N kanallı JFET

export const JFET_MODELS = {
  J201: { name: 'J201 (düşük Idss, ses ön yükselteci)', idss: 0.0006, vp: -0.8, vds: 40, pRated: 0.35, mark: ['J201'] },
  '2N5457': { name: '2N5457 (genel amaçlı)', idss: 0.003, vp: -1.8, vds: 25, pRated: 0.31, mark: ['2N', '5457'] },
  BF245B: { name: 'BF245B (yüksek Idss, VHF)', idss: 0.01, vp: -2.5, vds: 30, pRated: 0.3, mark: ['BF', '245B'] },
};
export const jfetModel = (c) => JFET_MODELS[c.props.model] || JFET_MODELS.J201;
/** Kare yasası (Shockley): Id = Idss(1 − Vgs/Vp)² → mosI ile k = 2·Idss/Vp², vth = Vp */
const jfetP = (m) => ({ vth: m.vp, k: (2 * m.idss) / (m.vp * m.vp) });
const GATE_J = diodeParams({ vf: 0.65, ifwd: 0.001, n: 1.6 });

function stampFet(ctx, g, d, s, st, p) {
  let vG = ctx.v(g);
  let vD = ctx.v(d);
  const vS = ctx.v(s);
  const vgs = clamp(vG - vS, (st.vgs ?? 0) - 1, (st.vgs ?? 0) + 1);
  const vds = clamp(vD - vS, (st.vds ?? 0) - 4, (st.vds ?? 0) + 4);
  if (Math.abs(vgs - (vG - vS)) > 1e-9 || Math.abs(vds - (vD - vS)) > 1e-9) ctx.limited = true;
  st.vgs = vgs;
  st.vds = vds;
  vG = vS + vgs;
  vD = vS + vds;
  const r = mosI(vG, vD, vS, p);
  const J = !r.swap
    ? [
        [0, 0, 0],
        [r.gm, r.gds, -(r.gm + r.gds)],
        [-r.gm, -r.gds, r.gm + r.gds],
      ]
    : [
        [0, 0, 0],
        [-r.gm, r.gm + r.gds, -r.gds],
        [r.gm, -(r.gm + r.gds), r.gds],
      ];
  const v0 = [vG, vD, vS];
  ctx.nl([g, d, s], [0, r.Id, -r.Id], J, J.map((row) => row[0] * v0[0] + row[1] * v0[1] + row[2] * v0[2]));
}

const JFET = {
  type: 'jfet',
  name: 'N kanallı JFET',
  prefix: 'Q',
  category: 'Yarı iletken',
  desc: 'Gerilim kontrollü, normalde İLETEN transistör: Vgs = 0 V’ta en büyük akım (Idss) akar, kapı kaynağa göre eksi yapıldıkça kanal daralır ve Vgs = Vp’de (kısılma) akım kesilir. Kapı akımı neredeyse sıfırdır — çok yüksek giriş dirençli ön yükselteç, sabit akım kaynağı, analog anahtar. Bacaklar D – S – G (J201 / 2N5457; başka modellerde sıra farklı olabilir).',
  terminals: [
    { x: -0.5, z: 0, name: 'D' },
    { x: 0, z: 0, name: 'S' },
    { x: 0.5, z: 0, name: 'G' },
  ],
  nonlinear: true,
  defaults: () => ({ model: 'J201' }),
  schema: [{ key: 'model', label: 'Model', kind: 'select', rebuild: true, options: Object.entries(JFET_MODELS).map(([k, v]) => [k, v.name]) }],
  pRated: (c) => jfetModel(c).pRated,
  stamp(ctx, c, st, e) {
    const [d, s, g] = e.nodes;
    stampFet(ctx, g, d, s, st, jfetP(jfetModel(c)));
    stampDiode(ctx, g, s, st, 'vgsd', GATE_J);
    stampDiode(ctx, g, d, st, 'vgdd', GATE_J);
  },
  report(c, st, S) {
    const m = jfetModel(c);
    const [vD, vS, vG] = [S.v(0), S.v(1), S.v(2)];
    const ch = mosI(vG, vD, vS, jfetP(m)).Id;
    const igd = diodeIV(vG - vD, GATE_J).I;
    const igs = diodeIV(vG - vS, GATE_J).I;
    const I = snapI(ch - igd);
    const vds = vD - vS;
    const vgs = vG - vS;
    let region = 'kesim (kısılma)';
    if (vgs > m.vp) region = Math.abs(vds) < vgs - m.vp ? 'omik (doğrusal)' : 'doyum (sabit akım)';
    return { V: vds, I, P: Math.abs(vds * ch), vgs, ig: snapI(igd + igs), region };
  },
  warn: (c, st, r) => {
    const m = jfetModel(c);
    if (r.ig > 0.005) return `${c.label}: kapı ileri kutuplandı (${mA(r.ig)}) — N kanallı JFET’te kapı kaynağa göre 0 V ya da eksi olmalı.`;
    if (Math.abs(r.V) > m.vds) return `${c.label} (${c.props.model}): Vds ${Math.abs(r.V).toFixed(1)} V > ${m.vds} V.`;
    return r.P > m.pRated ? `${c.label}: ${r.P.toFixed(2)} W > ${dec(m.pRated)} W — ısınıyor.` : null;
  },
};

// ---------------------------------------------------------------- DB3 diyak

export const DIAC_MODELS = {
  DB3: { name: 'DB3 (32 V)', vbo: 32 },
  DB4: { name: 'DB4 (40 V)', vbo: 40 },
};
const diacModel = (c) => DIAC_MODELS[c.props.model] || DIAC_MODELS.DB3;
const DIAC_DV = 6; // V — iletime geçince gerilim kırılma değerinin ~6 V altına iner (ΔV ≥ 5 V)
const DIAC_RON = 10; // Ω — iletim bölgesi dinamik direnci
const DIAC_IH = 0.001; // A — bu akımın altında söner (yaklaşık)
const DIAC_K = 0.25; // V — iletim eğrisinin yumuşaklığı
function diacI(V, von) {
  const f = (x) => softplus((x - von) / DIAC_K) * (DIAC_K / DIAC_RON);
  return f(V) - f(-V);
}

const DIAC = {
  type: 'diac',
  name: 'Diyak (DB3)',
  prefix: 'D',
  category: 'Yarı iletken',
  desc: 'Çift yönlü tetikleme diyodu: gerilim ±32 V’u (kırılma, VBO) aşana kadar yalıtkandır; aşınca aniden iletime geçer ve üzerindeki gerilim ~5–10 V düşer (negatif direnç). Akım çok azalınca yeniden yalıtır. Triyaklı dimmerlerde kapı tetikleyicisi ve basit gevşemeli osilatörlerde kullanılır. Kutupsuzdur.',
  terminals: twoTerm(1, ['A1', 'A2']),
  nonlinear: true,
  defaults: () => ({ model: 'DB3' }),
  schema: [{ key: 'model', label: 'Model', kind: 'select', options: Object.entries(DIAC_MODELS).map(([k, v]) => [k, v.name]) }],
  initState: () => ({ on: false }),
  stamp(ctx, c, st, e) {
    const [a, b] = e.nodes;
    if (!st.on) {
      ctx.g(a, b, 1e-8);
      return;
    }
    const von = diacModel(c).vbo - DIAC_DV;
    stampNumeric(ctx, [a, b], (v) => {
      const I = diacI(v[0] - v[1], von) + 1e-8 * (v[0] - v[1]);
      return [I, -I];
    });
  },
  report(c, st, S) {
    const V = S.v(0) - S.v(1);
    const I = st.on ? diacI(V, diacModel(c).vbo - DIAC_DV) + 1e-8 * V : 1e-8 * V;
    return { V, I: snapI(I), P: Math.abs(V * I), on: st.on };
  },
  check(c, st, r) {
    if (!st.on && Math.abs(r.V) >= diacModel(c).vbo) {
      st.on = true;
      return true;
    }
    if (st.on && Math.abs(r.I) < DIAC_IH) {
      st.on = false;
      return true;
    }
    return false;
  },
  warn: (c, st, r) => (Math.abs(r.I) > 2 ? `${c.label}: ${Math.abs(r.I).toFixed(1)} A — DB3 yalnızca kısa darbelerde 2 A’e dayanır.` : r.P > 0.3 && Math.abs(r.I) > 0.03 ? `${c.label}: sürekli ${r.P.toFixed(2)} W — diyak sürekli iletim için değil (en çok ~150 mW).` : null),
};

// ---------------------------------------------------------------- iki renkli LED (kırmızı/yeşil ters paralel)

const LED_MAX = 0.04;

const BICOLOR = {
  type: 'bicolorled',
  handlesBurn: true,
  name: 'İki renkli LED (kırmızı/yeşil)',
  prefix: 'LED',
  category: 'Yarı iletken',
  desc: 'Tek gövdede ters paralel bağlı kırmızı ve yeşil LED, 2 bacak. A ucu + iken kırmızı, B ucu + iken yeşil yanar; yön hızla değiştirilirse (iki pinle PWM) göz turuncu/sarı görür. Durum göstergesi (hazır/hata, şarj/dolu). Seri direnç şart.',
  terminals: twoTerm(0.5, ['A (kırmızı +)', 'B (yeşil +)']),
  nonlinear: true,
  defaults: () => ({ burned: false }),
  schema: [{ kind: 'action', label: 'LED’i değiştir', action: 'repair', when: (c) => c.props.burned }],
  stamp(ctx, c, st, e) {
    if (c.props.burned) return;
    const [a, b] = e.nodes;
    stampDiode(ctx, a, b, st, 'vr', ledParams('red'));
    stampDiode(ctx, b, a, st, 'vg', ledParams('green'));
  },
  report(c, st, S) {
    const V = S.v(0) - S.v(1);
    if (c.props.burned) return { V, I: 0, P: 0, rgb: [0, 0, 0], maxI: 0 };
    const ir = snapI(diodeIV(V, ledParams('red')).I);
    const ig = snapI(diodeIV(-V, ledParams('green')).I);
    return { V, I: ir - ig, P: Math.abs(V * (ir - ig)), ir, ig, maxI: Math.max(ir, ig), rgb: [clamp(ir / 0.02, 0, 1.6), clamp(ig / 0.02, 0, 1.6), 0] };
  },
  check(c, st, r, S, env) {
    if (c.props.burned || r.maxI <= LED_MAX) return false;
    c.props.burned = true;
    env.events.push(`${c.label} YANDI: ${mA(r.maxI)} çok fazla. LED’e seri direnç ekle (ör. 220 Ω).`);
    return true;
  },
  warn: (c, st, r) => (!c.props.burned && r.maxI > 0.025 ? `${c.label} üzerinden ${mA(r.maxI)} geçiyor; seri direnci büyüt.` : null),
};

// ---------------------------------------------------------------- flaşör LED (dahili osilatörlü)

const FLASH_DROP = 0.6; // V — dahili osilatör/anahtar entegresinin ek düşümü (yaklaşık)
const FLASH_IQ = 0.0002; // A — sönük yarı periyotta entegrenin çektiği akım (yaklaşık)
const flashCache = new Map();
const flashParams = (color) => {
  if (!flashCache.has(color)) flashCache.set(color, diodeParams({ vf: (LED_COLORS[color] || LED_COLORS.red).vf + FLASH_DROP, ifwd: 0.02, n: 2.2 }));
  return flashCache.get(color);
};
/** Sönük yarı periyot: LED anahtarı açık, yalnızca osilatörün besleme akımı akar */
const flashOffI = (v) => FLASH_IQ * Math.tanh(Math.max(v, 0) / 0.5) + 1e-9 * v;

const FLASHLED = {
  type: 'flashled',
  handlesBurn: true,
  name: 'Flaşör LED (yanıp sönen, 5 mm)',
  prefix: 'LED',
  category: 'Yarı iletken',
  desc: 'İçinde küçük bir osilatör entegresi olan 5 mm LED: yalnızca besleme verilince kendi kendine ~2 Hz’de yanıp söner (mikrodenetleyici ya da 555 gerekmez). Şeffaf lensin içinde ikinci, siyah çip görünür. Normal LED gibi seri dirençle kullanılır; yanma anında ~2,5–3,5 V düşürür.',
  terminals: twoTerm(0.5, ['Anot (+)', 'Katot (−)']),
  nonlinear: true,
  dynamic: true,
  defaults: () => ({ color: 'red', rate: 2, burned: false }),
  schema: [
    { key: 'color', label: 'Renk', kind: 'select', rebuild: true, options: ['red', 'green', 'yellow', 'blue'].map((k) => [k, LED_COLORS[k].name]) },
    { key: 'rate', label: 'Yanıp sönme hızı', kind: 'select', options: [[1.5, '1,5 Hz'], [2, '2 Hz'], [3, '3 Hz']] },
    { kind: 'action', label: 'LED’i değiştir', action: 'repair', when: (c) => c.props.burned },
  ],
  initState: () => ({ lit: true }),
  stamp(ctx, c, st, e) {
    if (c.props.burned) return;
    const t = ctx.time || 0;
    const ph = t * (c.props.rate || 2);
    st.lit = ph - Math.floor(ph) < 0.5;
    if (st.lit) stampDiode(ctx, e.nodes[0], e.nodes[1], st, 'vd', flashParams(c.props.color));
    else {
      stampNumeric(ctx, e.nodes, (v) => {
        const I = flashOffI(v[0] - v[1]);
        return [I, -I];
      });
    }
  },
  report(c, st, S) {
    const V = S.v(0) - S.v(1);
    if (c.props.burned) return { V, I: 0, P: 0, brightness: 0, lit: false };
    const I = snapI(st.lit ? diodeIV(V, flashParams(c.props.color)).I : flashOffI(V));
    return { V, I, P: Math.abs(V * I), brightness: st.lit ? clamp(I / 0.02, 0, 1.6) : 0, lit: st.lit };
  },
  check(c, st, r, S, env) {
    if (c.props.burned || r.I <= LED_MAX) return false;
    c.props.burned = true;
    env.events.push(`${c.label} YANDI: ${mA(r.I)} çok fazla. Flaşör LED’e de seri direnç gerekir.`);
    return true;
  },
  warn: (c, st, r) => (!c.props.burned && r.I > 0.025 ? `${c.label} üzerinden ${mA(r.I)} geçiyor; seri direnci büyüt.` : null),
};

// ---------------------------------------------------------------- katı hal rölesi (Fotek SSR-25DA tipi)

const SSR_D = diodeParams({ vf: 1.2, ifwd: 1, n: 2.5 });
const SSR_ON_V = 2.4; // V — girişte çekme eşiği (garanti 3 V)
const SSR_OFF_V = 1; // V — bırakma eşiği
const SSR_ZC = 15; // V — sıfır geçiş penceresi (|V| bunun altındayken açılabilir)
const SSR_IH = 0.02; // A — triyak tutma akımı (yaklaşık)
const SSR_LEAK = 5e-6; // S — kapalıyken RC söndürücü kaçağı (~1 mA @ 230 V)
/** Giriş akımı: dahili sabit akım devresi (~7,5 mA), ~1,8 V altında akım yok */
const ssrIin = (v) => 0.0075 * Math.tanh(Math.max(v - 1.8, 0) / 0.8) + 1e-7 * v;

const SSR = {
  type: 'ssr',
  name: 'Katı hal rölesi (SSR-25DA)',
  prefix: 'K',
  category: 'Çıkış',
  desc: 'Mekanik kontak yerine optokuplör + triyak kullanan röle (Fotek SSR-25DA tipi): girişe 3 – 32 V DC verilince çıkış (1–2) AC yükü iletir. Sıfır geçişlidir: açılma ancak şebeke gerilimi sıfırdan geçerken olur, ark ve parazit yoktur. Sessiz, kıvılcımsız, ömrü uzun. Yalnızca AC yük anahtarlar: DC yükte açılınca kapanmaz!',
  terminals: [
    { x: -1.5, z: 5.5, name: '1 ~' },
    { x: -0.5, z: 5.5, name: '2 ~' },
    { x: 0.5, z: 5.5, name: '3 +' },
    { x: 1.5, z: 5.5, name: '4 −' },
  ],
  nonlinear: true,
  dynamic: true,
  defaults: () => ({}),
  initState: () => ({ cmd: false, on: false, lastV: 0, latchT: 0 }),
  stamp(ctx, c, st, e) {
    const [o1, o2, ip, im] = e.nodes;
    stampNumeric(ctx, [ip, im], (v) => {
      const I = ssrIin(v[0] - v[1]);
      return [I, -I];
    });
    if (st.on) {
      stampDiode(ctx, o1, o2, st, 'vf', SSR_D);
      stampDiode(ctx, o2, o1, st, 'vr', SSR_D);
    } else ctx.g(o1, o2, SSR_LEAK);
  },
  report(c, st, S) {
    const V = S.v(0) - S.v(1);
    const I = st.on ? diodeIV(V, SSR_D).I - diodeIV(-V, SSR_D).I : V * SSR_LEAK;
    const vin = S.v(2) - S.v(3);
    return { V, I: snapI(I), P: Math.abs(V * I), vin, iin: snapI(ssrIin(vin)), on: st.on, cmd: st.cmd };
  },
  check(c, st, r) {
    let changed = false;
    if (!st.cmd && r.vin >= SSR_ON_V) {
      st.cmd = true;
      st.latchT = 0;
    } else if (st.cmd && r.vin <= SSR_OFF_V) st.cmd = false;
    if (st.cmd && !st.on) {
      const crossed = st.lastV !== 0 && Math.sign(r.V) !== Math.sign(st.lastV);
      if (Math.abs(r.V) < SSR_ZC || crossed) {
        st.on = true;
        changed = true;
      }
    } else if (!st.cmd && st.on && Math.abs(r.I) < SSR_IH) {
      st.on = false;
      changed = true;
    }
    return changed;
  },
  commit(c, st, S, dt) {
    st.lastV = S.v(0) - S.v(1);
    st.latchT = st.on && !st.cmd ? (st.latchT || 0) + dt : 0;
  },
  warn: (c, st, r) => {
    if (r.vin > 32.5) return `${c.label}: giriş ${r.vin.toFixed(1)} V > 32 V.`;
    if (st.latchT > 0.05) return `${c.label}: giriş kesildi ama çıkış iletimde kaldı — triyak çıkışlı SSR, akım sıfırdan geçmeyen DC yükü kesemez (DC için SSR-DD kullan).`;
    if (Math.abs(r.I) > 25 * Math.SQRT2) return `${c.label}: ${Math.abs(r.I).toFixed(1)} A — SSR-25DA en çok 25 A (soğutuculu).`;
    return null;
  },
};

// ---------------------------------------------------------------- mekanik klavye anahtarı (Cherry MX tipi)

const BUTTON = byType(BASIC, 'button');

const KEYSWITCH = {
  ...BUTTON,
  type: 'keyswitch',
  name: 'Klavye anahtarı (Cherry MX tipi)',
  prefix: 'SW',
  pressable: true,
  desc: 'Mekanik klavyelerin tuş anahtarı: basıldıkça (≈2 mm’de) iki altın kontak birleşir, bırakınca yay geri iter. Tipleri: kırmızı (doğrusal, hafif), kahverengi (hissedilir tümsek), mavi (tıklamalı). PCB’ye 2 bacakla lehimlenir, üstüne tuş kapağı takılır. Basılı tut.',
  terminals: [
    { x: -0.5, z: -0.5, name: '1' },
    { x: 0.5, z: -1, name: '2' },
  ],
  defaults: () => ({ pressed: false, variant: 'red', keycap: 'cap' }),
  schema: [
    { kind: 'action', label: 'Basılı tut', action: 'press' },
    { key: 'variant', label: 'Anahtar tipi', kind: 'select', rebuild: true, options: [['red', 'Kırmızı (doğrusal, 45 cN)'], ['brown', 'Kahverengi (tümsekli, 45 cN)'], ['blue', 'Mavi (tıklamalı, 50 cN)']] },
    { key: 'keycap', label: 'Tuş kapağı', kind: 'select', rebuild: true, options: [['cap', 'Kapaklı'], ['bare', 'Kapaksız']] },
  ],
  report(c, st, S) {
    const V = S.v(0) - S.v(1);
    const I = c.props.pressed ? snapI(V / SW_R) : 0;
    return { V, I, P: 0, pressed: !!c.props.pressed };
  },
  warn: (c, st, r) => (Math.abs(r.I) > 0.01 ? `${c.label}: ${mA(r.I)} — klavye anahtarı kontakları en çok 10 mA / 12 V içindir; yükü transistörle sür.` : null),
};

// ---------------------------------------------------------------- döner seçici anahtar (1 kutup 4 konum)

const ROTSWITCH = {
  type: 'rotswitch',
  name: 'Döner seçici anahtar (1K4P)',
  prefix: 'S',
  category: 'Giriş',
  desc: 'Milli döner anahtar: ortak uç (C) milin konumuna göre 1, 2, 3 ya da 4 numaralı uca bağlanır (1 kutup 4 konum). Kademeli ses/mod seçimi, ölçü aleti kademe anahtarı, direnç seçerek LED parlaklığı. Konum değişirken önce eski bağlantı kopar (kopmadan önce açılır).',
  terminals: [
    { x: 0, z: -1, name: 'C' },
    { x: -1.5, z: 1, name: '1' },
    { x: -0.5, z: 1, name: '2' },
    { x: 0.5, z: 1, name: '3' },
    { x: 1.5, z: 1, name: '4' },
  ],
  defaults: () => ({ pos: 1 }),
  schema: [
    { key: 'pos', label: 'Konum', kind: 'select', options: [1, 2, 3, 4].map((k) => [k, `${k}. konum (C–${k})`]) },
    { kind: 'action', label: 'Bir kademe çevir ⟳', action: 'step' },
  ],
  actions: {
    step(c) {
      c.props.pos = (clamp(Math.round(Number(c.props.pos) || 1), 1, 4) % 4) + 1;
    },
  },
  stamp(ctx, c, st, e) {
    const k = clamp(Math.round(Number(c.props.pos) || 1), 1, 4);
    ctx.g(e.nodes[0], e.nodes[k], 1 / SW_R);
  },
  report(c, st, S) {
    const k = clamp(Math.round(Number(c.props.pos) || 1), 1, 4);
    const V = S.v(0) - S.v(k);
    return { V, I: snapI(V / SW_R), P: 0, pos: k };
  },
  warn: (c, st, r) => (Math.abs(r.I) > 0.3 ? `${c.label}: ${mA(r.I)} — küçük döner anahtar kontakları ~0,3 A içindir.` : null),
};

// ---------------------------------------------------------------- yarıklı optik algılayıcı (H21A1 / ITR9608)

const OPTO_LED = diodeParams({ vf: 1.2, ifwd: 0.02, n: 1.8 });
const OPTO_CTR = 0.1; // açık yarıkta Ic / IF (H21A1: IF = 20 mA’de Ic ≥ 1 mA)
const OPTO_DARK = 1e-7; // A — karanlık akım (ICEO)
const optoIc = (IF, vce, blocked) => (blocked ? OPTO_DARK : OPTO_CTR * Math.max(IF, 0) + OPTO_DARK) * Math.tanh(Math.max(vce, 0) / 0.2) + 1e-9 * vce;

const SLOTOPTO = {
  type: 'slotopto',
  name: 'Yarıklı optik algılayıcı (H21A1)',
  prefix: 'U',
  category: 'Giriş',
  desc: 'U biçimli gövdenin bir kolunda IR LED, karşısında fototransistör; aradaki 3 mm yarıktan bir cisim (disk dişi, kâğıt, kanat) geçince ışık kesilir ve transistör kapanır. Enkoder diski ile devir sayma, yazıcıda kâğıt algılama, sınır konumu. LED’e seri direnç (5 V’ta 220 Ω), kollektöre pull-up gerekir. Çift tıkla: yarığa cisim koy/çıkar.',
  terminals: [
    { x: -1.5, z: 0, name: 'A' },
    { x: -1.5, z: 0.5, name: 'K' },
    { x: 1.5, z: 0, name: 'C' },
    { x: 1.5, z: 0.5, name: 'E' },
  ],
  nonlinear: true,
  toggleKey: 'blocked',
  defaults: () => ({ blocked: false }),
  schema: [{ key: 'blocked', label: 'Yarık', kind: 'toggle', on: '▮ Yarıkta cisim var (ışık kesik) — çıkar', off: '▯ Yarık boş (ışık geçiyor) — cisim koy' }],
  stamp(ctx, c, st, e) {
    const [a, k, col, em] = e.nodes;
    stampDiode(ctx, a, k, st, 'vd', OPTO_LED);
    const vd0 = st.vd;
    const { I: IF0, G } = diodeIV(vd0, OPTO_LED);
    const blocked = !!c.props.blocked;
    stampNumeric(ctx, [a, k, col, em], (v) => {
      const IF = IF0 + G * (v[0] - v[1] - vd0);
      const Ic = optoIc(IF, v[2] - v[3], blocked);
      return [0, 0, Ic, -Ic];
    });
  },
  report(c, st, S) {
    const IF = snapI(diodeIV(S.v(0) - S.v(1), OPTO_LED).I);
    const vce = S.v(2) - S.v(3);
    const I = snapI(optoIc(IF, vce, !!c.props.blocked));
    return { V: vce, I, P: Math.abs(vce * I) + Math.abs((S.v(0) - S.v(1)) * IF), IF, blocked: !!c.props.blocked };
  },
  warn: (c, st, r) => (r.IF > 0.05 ? `${c.label}: LED akımı ${mA(r.IF)} — en çok 50 mA; seri direnci büyüt.` : r.IF < 0 || (r.IF === 0 && Math.abs(r.V) > 0.5 && !r.blocked) ? `${c.label}: LED akımı yok — A ucu +, K ucu − olmalı (seri dirençle).` : null),
};

export const PARTS = [TRIMPOT, PTC, FILMCAP, SHUNT, JFET, DIAC, BICOLOR, FLASHLED, SSR, KEYSWITCH, ROTSWITCH, SLOTOPTO];

// ---------------------------------------------------------------- temel bilgi kartları

const S = (specs, pins, principle, usage, cautions) => ({ specs, pins, principle, usage, cautions });

export const SHEETS = {
  trimpot: {
    specs: (c) => [['Model', 'Bourns 3362P tipi (üstten ayarlı)'], ['Toplam direnç', `${ohmText(c.props.resistance)} (kod ${rCode(c.props.resistance)})`], ['Tolerans', '±%10'], ['Güç', '0,5 W (70 °C)'], ['Ayar açısı', '~260°, tek tur'], ['Kılıf', '6,6 × 7 × 4,6 mm, bacaklar 2,54 mm']],
    pins: { 1: 'Direnç izinin bir ucu', '2 (W)': 'Silici (orta, ayarlanan uç)', 3: 'Direnç izinin öbür ucu' },
    principle: 'Seramik alt tabana basılmış sermet (seramik-metal) direnç izi üzerinde, vidayla döndürülen bir silici kayar. Silici ile uçlar arasındaki direnç konumla doğrusal değişir: R1W + RW3 = toplam direnç.',
    usage: ['Sensör modüllerinde karşılaştırıcı eşiği', 'LCD kontrast ayarı (10 kΩ)', 'LM317 / op-amp kazanç kalibrasyonu'],
    cautions: ['Sık ayar için değildir (~200 tur ömür); panel ayarında potansiyometre kullan.', 'Silici yük akımı taşımaz: çıkışı yüksek dirençli girişe bağla.', 'Uygun tornavida kullan; rotoru zorlayınca kırılır.'],
  },
  ptc: {
    specs: (c) => [['Model', 'KTY81-110 (silisyum, NXP)'], ['R (25 °C)', '1000 Ω ±%1'], ['Sıcaklık katsayısı', '~%0,79 /°C (25 °C)'], ['Aralık', '−55 … +150 °C'], ['Ölçüm akımı', '1 mA önerilir'], ['Şu an', `${c.props.temperature} °C → ${ktyR(c.props.temperature).toFixed(0)} Ω`]],
    pins: { 1: 'Uç 1', 2: 'Uç 2 (kutupsuz gibi kullanılır)' },
    principle: 'Katkılı silisyumda (yayılma direnci) sıcaklık arttıkça taşıyıcıların örgüyle çarpışması artar, direnç yükselir: R(T) = R25·(1 + A·ΔT + B·ΔT²), A = 7,88·10⁻³ /K, B = 1,937·10⁻⁵ /K².',
    usage: ['Gerilim bölücüyle analogRead sıcaklık ölçümü', 'Motor/sargı sıcaklık izleme', 'Akü şarj cihazlarında sıcaklık dengeleme'],
    cautions: ['Akımı ~1 mA’de tut: fazlası sensörü ısıtır.', 'Uzun kabloda kablo direnci ölçüme eklenir.', 'Anahtarlamalı (aşırı akım) PTC değildir; sigorta yerine kullanılmaz.'],
  },
  filmcap: {
    specs: (c) => [['Dielektrik', 'Metalize polyester (PET, MKT)'], ['Kapasite', FILM_C.find(([v]) => v === c.props.capacitance)?.[1] ?? `${dec(c.props.capacitance)} µF`], ['Tolerans', `±%${c.props.tolerance}`], ['Dayanma', `${c.props.ratedVoltage} V DC`], ['Kayıp (tan δ)', '≤ %0,8 (1 kHz)'], ['Bacak aralığı', '5 mm']],
    pins: { 1: 'Uç 1 (kutupsuz)', 2: 'Uç 2 (kutupsuz)' },
    principle: 'İki ince polyester film üzerine buharla çöktürülmüş alüminyum tabakalar sarılır. Metalize yapı kendi kendini onarır: küçük bir delinmede çevredeki ince metal buharlaşır, kısa devre kalmaz.',
    usage: ['Ses kuplaj ve ton devreleri', 'RC zamanlama ve aktif filtreler', 'Röle/motor parazit bastırma (DC tarafı)'],
    cautions: ['Şebeke (230 V AC) hattına MKT değil, X2 sınıfı kondansatör bağlanır.', 'Gövde yazısı: 104J63 = 100 nF ±%5 63 V.'],
  },
  shunt: {
    specs: (c) => [['Direnç', `${ohmText(c.props.resistance)} ±%1`], ['Anma gücü', `${c.props.ratedPower} W`], ['En büyük sürekli akım', `${Math.sqrt(c.props.ratedPower / c.props.resistance).toFixed(1).replace('.', ',')} A`], ['Gerilim (1 A’de)', `${dec(+(c.props.resistance * 1000).toFixed(1))} mV`], ['Sıcaklık katsayısı', '≈ ±50 – 300 ppm/°C'], ['Kılıf', 'Eksenel metal film / metal şerit']],
    pins: { 1: 'Akım girişi (yüksek taraf)', 2: 'Akım çıkışı (yüke / GND’ye)' },
    principle: 'Ohm yasası: bilinen küçük bir dirençten geçen akım I = V / R ile hesaplanır. Direnç küçük seçilir ki devreye az gerilim (ve güç) kaybettirsin.',
    usage: ['Motor / LED akımı ölçümü (op-amp ya da INA219 ile)', 'Güç kaynağında akım sınırlama', 'Pil şarj/deşarj ölçümü'],
    cautions: ['Ölçüm uçlarını doğrudan direnç bacaklarından al (Kelvin bağlantısı): kablo ve breadboard teması mΩ seviyesinde hata ekler.', 'Gücü P = I²·R ile hesapla, 2 kat pay bırak.'],
  },
  jfet: {
    specs: (c) => {
      const m = jfetModel(c);
      return [['Model', c.props.model], ['Idss (Vgs = 0)', `${dec(+(m.idss * 1000).toFixed(2))} mA (tipik)`], ['Kısılma gerilimi Vp', `${dec(m.vp)} V (tipik)`], ['Vds en çok', `${m.vds} V`], ['Güç', `${Math.round(m.pRated * 1000)} mW`], ['Kılıf', 'TO-92']];
    },
    pins: { D: 'Akaç (drain)', S: 'Kaynak (source)', G: 'Kapı (gate) — kaynağa göre 0 V ya da eksi' },
    principle: 'N tipi kanalın iki yanında P tipi kapı bölgeleri vardır. Kapı–kanal eklemi ters kutuplandıkça tükenim bölgesi kanalı daraltır; akım Shockley denklemine uyar: Id = Idss·(1 − Vgs/Vp)².',
    usage: ['Yüksek empedanslı mikrofon / gitar ön yükselteci', 'İki bacaklı sabit akım kaynağı (G–S kısa)', 'Gerilim kontrollü direnç, analog anahtar'],
    cautions: ['Kapıyı ileri kutuplama (Vgs > +0,5 V): kapı diyodu iletir.', 'Aynı model içinde Idss ve Vp 3–5 kat değişir: devreyi ölçerek ayarla.'],
  },
  diac: {
    specs: (c) => [['Model', c.props.model], ['Kırılma gerilimi VBO', `${diacModel(c).vbo} V (±%12)`], ['Geri dönüş ΔV', '≥ 5 V (10 mA’de)'], ['Kırılma akımı IBO', '≤ 50 µA'], ['Tepe darbe akımı', '2 A (20 µs)'], ['Kılıf', 'DO-35 cam']],
    pins: { A1: 'Ana uç 1 (kutupsuz)', A2: 'Ana uç 2 (kutupsuz)' },
    principle: 'Kapısız, simetrik üç katmanlı (NPN benzeri) yapı: gerilim VBO’yu aşınca çığ çoğalmasıyla iletime geçer ve gerilim geri düşer (negatif direnç). Akım çok azalınca yeniden yalıtıma döner.',
    usage: ['Triyaklı lamba dimmeri (RC + DB3 + BT136)', 'Basit gevşemeli osilatör', 'Tristör / triyak tetikleme darbesi'],
    cautions: ['Sürekli iletim için değildir; akımı dirençle ya da kondansatör boşalmasıyla sınırla.', 'Cam gövde kırılgandır, bacağı gövde dibinden bükme.'],
  },
  bicolorled: S(
    [['Renkler', 'Kırmızı (~625 nm) + yeşil (~570 nm)'], ['İleri gerilim', 'Kırmızı ~1,9 V · yeşil ~2,2 V'], ['Akım', '20 mA (her yönde), en çok 30 mA'], ['Bağlantı', 'Ters paralel, 2 bacak'], ['Kılıf', '5 mm, süt beyazı difüz']],
    { 'A (kırmızı +)': 'Bu uç + iken kırmızı yanar (uzun bacak)', 'B (yeşil +)': 'Bu uç + iken yeşil yanar' },
    'Aynı gövdede iki LED çipi ters yönde paralel bağlıdır: akım bir yönde kırmızıyı, öbür yönde yeşili iletir. İki yön hızla değişirse göz iki rengi karıştırıp turuncu/sarı görür.',
    ['İki Arduino pini arasına (direnç ile): HIGH/LOW → kırmızı, LOW/HIGH → yeşil', 'Şarj / hazır, açık / kapalı göstergesi', 'AC varlık göstergesi (her iki renk birden yanar)'],
    ['Tek seri direnç iki renk için de yeter.', 'Kırmızı ve yeşil Vf farklı: aynı dirençte yeşil biraz daha sönük kalır.'],
  ),
  flashled: S(
    [['Yanıp sönme', '~1,5 – 3 Hz (dahili osilatör)'], ['Çalışma gerilimi (LED uçlarında)', '≈ 3 – 5 V'], ['Akım (yanarken)', '~20 mA, en çok 30 mA'], ['Kılıf', '5 mm şeffaf, içte osilatör çipi']],
    { 'Anot (+)': 'Uzun bacak', 'Katot (−)': 'Kısa bacak, düz kenar' },
    'LED çipinin yanında, kristal bölücüye benzer küçük bir CMOS osilatör + anahtar çipi vardır; besleme verilince LED akımını yaklaşık %50 doluluklu kare dalgayla açıp kapatır.',
    ['Mikrodenetleyicisiz uyarı / alarm ışığı', 'Maket ve oyuncaklarda yanıp sönen ışık', 'Normal LED’le seri bağlanıp onu da yakıp söndürür'],
    ['Seri direnç yine gerekir (5 V’ta ~100 – 220 Ω).', 'Ters bağlanırsa yanmaz; 5 V üstü ters gerilim entegreyi bozar.'],
  ),
  ssr: S(
    [['Model', 'Fotek SSR-25DA tipi'], ['Giriş', '3 – 32 V DC, ~7,5 mA'], ['Çıkış', '24 – 380 V AC, en çok 25 A (soğutuculu)'], ['Anahtarlama', 'Sıfır geçişli triyak'], ['İletim düşümü', '≤ 1,6 V'], ['Kapalı kaçak', '≈ 1 – 2 mA (RC söndürücü)'], ['Tepki', '≤ 10 ms']],
    { '1 ~': 'Yük çıkışı (şebeke L hattı ya da yük)', '2 ~': 'Yük çıkışı (yük ya da şebeke)', '3 +': 'Kontrol girişi + (Arduino pini)', '4 −': 'Kontrol girişi − (GND)' },
    'Giriş akımı bir IR LED’i yakar; ışık optotriyak ile güç triyakını tetikler. Sıfır geçiş devresi tetiklemeyi şebeke gerilimi ~0 V iken yapar. Triyak, akım her yarım periyot sonunda sıfıra düşünce söner; giriş varsa yeniden tetiklenir.',
    ['Isıtıcı, rezistans, akkor lamba kontrolü (PID sıcaklık kontrolü)', 'Sessiz ve sık anahtarlama (mekanik röle aşınırdı)', 'Arduino pininden doğrudan sürülür (giriş akımı ~7,5 mA)'],
    ['230 V hayati tehlike! Yalnızca simülasyonda dene; gerçekte yetkili kişi bağlamalı.', 'DC yük anahtarlayamaz (DA = DC giriş, AC çıkış).', '2 A üstünde soğutucu şart: her amperde ~1,2 W ısı.', 'Kapalıyken bile ~mA kaçak akar: küçük LED lambalar sönük yanabilir.'],
  ),
  keyswitch: S(
    [['Tip', 'Cherry MX uyumlu, tek kutup normalde açık'], ['Basma noktası', '2 mm (toplam yol 4 mm)'], ['Kuvvet', 'Kırmızı 45 cN · Kahverengi 45 cN · Mavi 50 cN'], ['Kontak', 'Altın alaşım, en çok 12 V / 10 mA'], ['Sıçrama (bounce)', '< 5 ms'], ['Ömür', '≈ 50 – 100 milyon basış']],
    { 1: 'Kontak 1 (−3,81; −2,54 mm)', 2: 'Kontak 2 (+2,54; −5,08 mm)' },
    'Gövdedeki artı biçimli sap (stem) aşağı inince, onu tutan plastik kol iki altın kontak yaprağını serbest bırakır ve yapraklar birbirine değer. Mavi tipte ayrı bir tık mekanizması, kahverengide sapın üzerinde tümsek vardır.',
    ['Mekanik klavye ve makro tuş takımı (tuş matrisi + diyot)', 'Arduino’ya INPUT_PULLUP ile buton olarak', 'Oyun kumandası, MIDI kontrolcü'],
    ['Kontak sıçraması vardır: yazılımda 5 ms debounce uygula.', 'Matris taramasında her tuşa seri diyot (1N4148) koy.'],
  ),
  rotswitch: S(
    [['Yapı', '1 kutup 4 konum (1K4P), kopmadan önce açılır'], ['Kontak', '≈ 0,15 – 0,3 A, 125 V AC'], ['Kontak direnci', '< 50 mΩ'], ['Mil', 'Ø6 mm, 30° kademe'], ['Ömür', '≈ 10 000 – 25 000 kademe']],
    { C: 'Ortak uç (kutup)', 1: '1. konum', 2: '2. konum', 3: '3. konum', 4: '4. konum' },
    'Mile bağlı döner bir kontak yaprağı, içteki yaylı bilye kademesiyle sabit 30° adımlarla döner ve ortak halkayı sıradaki sabit kontağa bağlar.',
    ['Kademe / mod seçimi (Arduino’da 4 pin ya da direnç merdiveni + tek analog pin)', 'Ölçü aleti kademe anahtarı', 'Farklı dirençlerle LED parlaklığı ya da ses kazancı seçimi'],
    ['Kademe durdurma halkasıyla konum sayısı sınırlanabilir.', 'Boşta kalan konum uçlarını pull-down ile tanımla.'],
  ),
  slotopto: S(
    [['Model', 'H21A1 / ITR9608 tipi'], ['Yarık genişliği', '≈ 3 mm'], ['IR LED', 'Vf ~1,2 V (20 mA), en çok 50 mA'], ['Fototransistör', 'Ic ≥ 1 mA (IF = 20 mA, açık yarık)'], ['Karanlık akım', '≤ 100 nA'], ['Tepki süresi', '≈ 8 µs (yükselme/düşme)']],
    { A: 'IR LED anodu (+, seri direnç üzerinden)', K: 'IR LED katodu (GND)', C: 'Fototransistör kollektörü (pull-up ile çıkış)', E: 'Fototransistör emiteri (GND)' },
    'IR LED’in ışığı yarığı geçip fototransistörün bazına düşer ve onu iletime sokar. Yarıktaki opak cisim ışığı keser, transistör kapanır; pull-up’lı kollektör çıkışı HIGH olur.',
    ['Enkoder diskiyle motor devri sayma (interrupt)', 'Kâğıt / film algılama, sınır konumu (endstop)', 'Hız tuzağı, damla sayacı'],
    ['LED’e mutlaka seri direnç (5 V → 150 – 220 Ω).', 'Kollektörde 4,7 – 10 kΩ pull-up kullan.', 'İnce kâğıt ve şeffaf plastik IR’ı tam kesmeyebilir.'],
  ),
};

export const PRICES = { trimpot: 8, ptc: 30, filmcap: 4, shunt: 12, jfet: 18, diac: 3, bicolorled: 4, flashled: 4, ssr: 260, keyswitch: 25, rotswitch: 35, slotopto: 20 };

export const EN = {
  trimpot: 'Trimmer pot (3362P)',
  ptc: 'PTC thermistor (KTY81-110)',
  filmcap: 'Film capacitor (MKT polyester)',
  shunt: 'Current sense resistor (shunt)',
  jfet: 'N-channel JFET',
  diac: 'DIAC (DB3)',
  bicolorled: 'Bi-color LED (red/green)',
  flashled: 'Flashing LED (5 mm)',
  ssr: 'Solid state relay (SSR-25DA)',
  keyswitch: 'Keyboard switch (Cherry MX type)',
  rotswitch: 'Rotary selector switch (1P4T)',
  slotopto: 'Slotted optical sensor (H21A1)',
};

export const GLYPHS = { trimpot: '🪛', ptc: '🌡️', filmcap: '🟥', shunt: '⏛', jfet: '⊲', diac: '⇋', bicolorled: '🔴', flashled: '✨', ssr: '⚡', keyswitch: '⌨️', rotswitch: '🎛️', slotopto: '🚪' };
