// v5 malzemeleri: anahtarlar, sensörler, çıkışlar, güç yarı iletkenleri ve yeni entegreler.
import { twoTerm, diodeParams, diodeIV, stampDiode, stampNumeric, softmin, clamp } from './util.js';
import { dip, stampOut, supplyV, inLevel, sameOut } from './digital.js';
import { mosI, ledParams, LED_COLORS } from './semi.js';
import { capacitor } from './basic.js';

const SW_R = 1e-3;
const snapI = (I) => (Math.abs(I) < 1e-9 ? 0 : I);

/** Açık/kapalı dirençsel iki uçlu parça. */
function switched(isClosed) {
  return {
    stamp(ctx, c, st, e) {
      if (isClosed(c)) ctx.g(e.nodes[0], e.nodes[1], 1 / SW_R);
    },
    report(c, st, S) {
      const V = S.v(0) - S.v(1);
      const I = isClosed(c) ? snapI(V / SW_R) : 0;
      return { V, I, P: 0, closed: isClosed(c) };
    },
  };
}

// ---------------------------------------------------------------- anahtarlar

const SPDT = {
  type: 'spdt',
  name: 'Çift yönlü anahtar (SPDT)',
  prefix: 'S',
  category: 'Giriş',
  desc: 'Ortadaki ortak uç (COM) ya A ya da B ucuna bağlanır. Merdiven otomatiği (iki yerden kontrol), yön değiştirme ve seçici devrelerde kullanılır. 3B sahnede iki kez tıklayarak konum değiştir.',
  terminals: [
    { x: -0.5, z: 0, name: 'A' },
    { x: 0, z: 0, name: 'COM' },
    { x: 0.5, z: 0, name: 'B' },
  ],
  toggleKey: 'toB',
  defaults: () => ({ toB: false }),
  schema: [{ key: 'toB', label: 'Konum', kind: 'toggle', on: 'COM → B (A’ya çevir)', off: 'COM → A (B’ye çevir)' }],
  stamp(ctx, c, st, e) {
    const [a, com, b] = e.nodes;
    ctx.g(com, c.props.toB ? b : a, 1 / SW_R);
  },
  report(c, st, S) {
    const t = c.props.toB ? 2 : 0;
    const V = S.v(1) - S.v(t);
    return { V, I: snapI(V / SW_R), P: 0, pos: c.props.toB ? 'B' : 'A' };
  },
};

const DIPSW = {
  type: 'dipswitch',
  name: 'DIP anahtar (4’lü)',
  prefix: 'SW',
  category: 'Giriş',
  desc: 'Dört küçük anahtar tek pakette. Anahtar k, alttaki k. bacağı karşısındaki üst bacağa bağlar. Ayar seçmek ve ikili sayı girmek için kullanılır (breadboard ortasına takılır).',
  terminals: dip(['1', '2', '3', '4', '4′', '3′', '2′', '1′']),
  defaults: () => ({ s1: false, s2: false, s3: false, s4: false }),
  schema: [1, 2, 3, 4].map((k) => ({ key: `s${k}`, label: `Anahtar ${k}`, kind: 'toggle', on: `${k}: AÇIK (ON) — kapat`, off: `${k}: KAPALI (OFF) — aç` })),
  stamp(ctx, c, st, e) {
    for (let k = 0; k < 4; k++) if (c.props[`s${k + 1}`]) ctx.g(e.nodes[k], e.nodes[7 - k], 1 / SW_R);
  },
  report(c) {
    const bits = [1, 2, 3, 4].map((k) => (c.props[`s${k}`] ? 1 : 0));
    return { V: 0, I: 0, P: 0, bits, value: bits.reduce((s, b, i) => s + (b << (3 - i)), 0) };
  },
};

const REED = {
  type: 'reed',
  name: 'Reed anahtar (manyetik)',
  prefix: 'S',
  category: 'Giriş',
  desc: 'Cam tüp içindeki iki ince metal dil, mıknatıs yaklaşınca birbirine değer ve devreyi kapatır. Kapı/pencere alarmları ve bisiklet hız ölçerlerde kullanılır.',
  terminals: twoTerm(1),
  defaults: () => ({ magnet: false }),
  schema: [{ key: 'magnet', label: 'Mıknatıs', kind: 'toggle', on: '🧲 Mıknatısı uzaklaştır', off: '🧲 Mıknatısı yaklaştır' }],
  ...switched((c) => c.props.magnet),
};

const TILT = {
  type: 'tilt',
  name: 'Eğim anahtarı (bilyeli)',
  prefix: 'S',
  category: 'Giriş',
  desc: 'İçindeki metal bilye dik konumda iki ucu birleştirir; eğilince bilye kayar ve devre açılır. Devrilme alarmı ve oyuncaklarda kullanılır.',
  terminals: twoTerm(0.5),
  defaults: () => ({ tilted: false }),
  schema: [{ key: 'tilted', label: 'Eğim', kind: 'toggle', on: '↺ Dik konuma getir', off: '↷ Eğ (devir)' }],
  ...switched((c) => !c.props.tilted),
};

// ---------------------------------------------------------------- çıkışlar

const SPEAKER = {
  type: 'speaker',
  handlesBurn: true,
  name: 'Hoparlör (8 Ω)',
  prefix: 'SP',
  category: 'Çıkış',
  desc: 'Bobin ve mıknatısla zarı titreştirerek ses üretir. Direnci yalnızca 8 Ω olduğu için doğrudan pine bağlanmaz; seri direnç veya transistör kullanılır. Anma gücü 0,5 W.',
  terminals: twoTerm(1, ['+', '−']),
  defaults: () => ({ burned: false }),
  schema: [{ kind: 'action', label: 'Hoparlörü değiştir', action: 'repair', when: (c) => c.props.burned }],
  pRated: () => 0.5,
  stamp(ctx, c, st, e) {
    if (!c.props.burned) ctx.g(e.nodes[0], e.nodes[1], 1 / 8);
  },
  report(c, st, S) {
    const V = S.v(0) - S.v(1);
    const I = c.props.burned ? 0 : snapI(V / 8);
    return { V, I, P: V * I, sounding: !c.props.burned && Math.abs(V) > 0.2 };
  },
  check(c, st, r, S, env) {
    if (!c.props.burned && r.P > 2) {
      c.props.burned = true;
      env.events.push(`${c.label} bobini yandı: ${r.P.toFixed(1)} W > 0,5 W anma gücü.`);
      return true;
    }
    return false;
  },
  warn: (c, st, r) => (!c.props.burned && r.P > 0.5 ? `${c.label} anma gücünün üstünde (${r.P.toFixed(2)} W) — ısınıyor.` : null),
};

const BAR_N = 10;
const BARGRAPH = {
  type: 'bargraph',
  handlesBurn: true,
  name: 'LED bar (10’lu)',
  prefix: 'BAR',
  category: 'Çıkış',
  desc: 'Tek pakette 10 LED. Alt sıradaki bacaklar anot (+), karşılarındaki üst bacaklar katot (−). Seviye göstergelerinde (ses, pil, sıcaklık) kullanılır. Her LED’e seri direnç gerekir.',
  terminals: dip([...Array.from({ length: BAR_N }, (_, i) => `A${i + 1}`), ...Array.from({ length: BAR_N }, (_, i) => `K${BAR_N - i}`)]),
  nonlinear: true,
  defaults: () => ({ color: 'green', burned: false }),
  schema: [
    { key: 'color', label: 'Renk', kind: 'select', options: Object.entries(LED_COLORS).map(([k, v]) => [k, v.name]) },
    { kind: 'action', label: 'Yenisiyle değiştir', action: 'repair', when: (c) => c.props.burned },
  ],
  stamp(ctx, c, st, e) {
    if (c.props.burned) return;
    const p = ledParams(c.props.color);
    for (let i = 0; i < BAR_N; i++) stampDiode(ctx, e.nodes[i], e.nodes[2 * BAR_N - 1 - i], st, `v${i}`, p);
  },
  report(c, st, S) {
    const p = ledParams(c.props.color);
    const seg = [];
    let I = 0;
    let maxI = 0;
    for (let i = 0; i < BAR_N; i++) {
      const v = S.v(i) - S.v(2 * BAR_N - 1 - i);
      const ii = c.props.burned ? 0 : snapI(diodeIV(v, p).I);
      seg.push(clamp(ii / 0.02, 0, 1.6));
      I += ii;
      maxI = Math.max(maxI, ii);
    }
    return { V: 0, I, maxI, P: 0, seg, lit: seg.filter((b) => b > 0.05).length };
  },
  check(c, st, r, S, env) {
    if (c.props.burned || r.maxI <= 0.04) return false;
    c.props.burned = true;
    env.events.push(`${c.label} YANDI: bir LED’den ${(r.maxI * 1000).toFixed(0)} mA geçti. Her LED’e seri direnç ekle.`);
    return true;
  },
};

const IR_LED = diodeParams({ vf: 1.25, ifwd: 0.02, n: 1.8 });
const IRLED = {
  type: 'irled',
  handlesBurn: true,
  name: 'Kızılötesi LED (IR, 940 nm)',
  prefix: 'IR',
  category: 'Yarı iletken',
  desc: 'Göze görünmeyen kızılötesi ışık yayar (telefon kamerasıyla mor görünür). İleri gerilimi ~1,25 V. Kumandalar ve engel sensörlerinde kullanılır; seri direnç gerekir.',
  terminals: twoTerm(0.5, ['Anot (+)', 'Katot (−)']),
  nonlinear: true,
  defaults: () => ({ burned: false }),
  schema: [{ kind: 'action', label: 'LED’i değiştir', action: 'repair', when: (c) => c.props.burned }],
  stamp(ctx, c, st, e) {
    if (!c.props.burned) stampDiode(ctx, e.nodes[0], e.nodes[1], st, 'vd', IR_LED);
  },
  report(c, st, S) {
    const V = S.v(0) - S.v(1);
    const I = c.props.burned ? 0 : snapI(diodeIV(V, IR_LED).I);
    return { V, I, P: Math.abs(V * I), brightness: clamp(I / 0.02, 0, 1.6) };
  },
  check(c, st, r, S, env) {
    if (c.props.burned || r.I <= 0.1) return false;
    c.props.burned = true;
    env.events.push(`${c.label} YANDI: ${ampText(r.I)} çok fazla (en çok 100 mA).`);
    return true;
  },
};

// ---------------------------------------------------------------- sensörler

const PHOTOTR = {
  type: 'phototr',
  name: 'Fototransistör',
  prefix: 'Q',
  category: 'Giriş',
  desc: 'Bazı yerine ışık alan transistör: ışık arttıkça kollektörden emitere daha çok akım geçirir. Uzun bacak emiter (E), kısa bacak kollektör (C). Hızlıdır; IR alıcılarda ve ışık bariyerlerinde kullanılır.',
  terminals: twoTerm(0.5, ['Kollektör (C)', 'Emiter (E)']),
  nonlinear: true,
  defaults: () => ({ lux: 300 }),
  schema: [{ key: 'lux', label: 'Işık', kind: 'range', unit: 'lx', min: 0, max: 2000, step: 10 }],
  stamp(ctx, c, st, e) {
    const IL = (1.5e-3 * clamp(c.props.lux, 0, 5000)) / 1000 + 1e-8;
    stampNumeric(ctx, e.nodes, (v) => {
      const vce = v[0] - v[1];
      const I = IL * Math.tanh(Math.max(vce, 0) / 0.15) + 1e-9 * vce;
      return [I, -I];
    });
  },
  report(c, st, S) {
    const IL = (1.5e-3 * clamp(c.props.lux, 0, 5000)) / 1000 + 1e-8;
    const V = S.v(0) - S.v(1);
    const I = snapI(IL * Math.tanh(Math.max(V, 0) / 0.15));
    return { V, I, P: Math.abs(V * I) };
  },
};

const LM35 = {
  type: 'lm35',
  name: 'Sıcaklık sensörü (LM35)',
  prefix: 'U',
  category: 'Giriş',
  desc: 'Çıkış gerilimi sıcaklıkla doğru orantılıdır: her 1 °C için 10 mV (25 °C → 0,25 V). Besleme 4–30 V. Bacaklar (düz yüz sana bakarken): +Vs, Vout, GND.',
  terminals: [
    { x: -0.5, z: 0, name: '+Vs' },
    { x: 0, z: 0, name: 'Vout' },
    { x: 0.5, z: 0, name: 'GND' },
  ],
  defaults: () => ({ temperature: 25 }),
  schema: [{ key: 'temperature', label: 'Sıcaklık', kind: 'range', unit: '°C', min: -20, max: 150, step: 1 }],
  initState: () => ({ vs: 0 }),
  stamp(ctx, c, st, e) {
    const [vs, out, g] = e.nodes;
    ctx.g(vs, g, 1 / 80000); // ~60 µA iç tüketim
    if (st.vs < 4) return;
    const V = Math.max(0, c.props.temperature) * 0.01;
    ctx.g(out, g, 1 / 50);
    ctx.i(g, out, V / 50);
  },
  report(c, st, S) {
    return { V: S.v(1) - S.v(2), I: 0, P: 0, vs: supplyV(S, 0, 2) };
  },
  check(c, st, r) {
    const on = r.vs >= 4;
    if (on !== st.vs >= 4) {
      st.vs = r.vs;
      return true;
    }
    st.vs = r.vs;
    return false;
  },
  warn: (c, st, r) => (r.vs > 0.5 && r.vs < 4 ? `${c.label}: besleme ${r.vs.toFixed(1)} V — LM35 en az 4 V ister.` : null),
};

// ---------------------------------------------------------------- güç yarı iletkenleri

const PMOS = {
  type: 'pmos',
  name: 'P-MOSFET (IRF9540)',
  prefix: 'Q',
  category: 'Yarı iletken',
  desc: 'N-MOSFET’in tersi: Gate, Source’a göre ~2 V’tan daha DÜŞÜK olunca iletir. Yükü artı (+) taraftan anahtarlamak (high-side) için kullanılır. Source genelde +V’a bağlanır. Bacaklar: G D S.',
  terminals: [
    { x: -0.5, z: 0, name: 'Gate' },
    { x: 0, z: 0, name: 'Drain' },
    { x: 0.5, z: 0, name: 'Source' },
  ],
  nonlinear: true,
  defaults: () => ({ vth: 2, k: 8 }),
  pRated: () => 3,
  stamp(ctx, c, st, e) {
    const [g, d, s] = e.nodes;
    const p = c.props;
    // aynalanmış NMOS: tüm gerilimler ters, akım ters
    const raw = [ctx.v(g), ctx.v(d), ctx.v(s)];
    const vgs = clamp(raw[0] - raw[2], (st.vgs ?? 0) - 2, (st.vgs ?? 0) + 2);
    const vds = clamp(raw[1] - raw[2], (st.vds ?? 0) - 4, (st.vds ?? 0) + 4);
    if (Math.abs(vgs - (raw[0] - raw[2])) > 1e-9 || Math.abs(vds - (raw[1] - raw[2])) > 1e-9) ctx.limited = true;
    st.vgs = vgs;
    st.vds = vds;
    const vs = raw[2];
    stampNumeric(
      ctx,
      [g, d, s],
      (v) => {
        const r = mosI(-v[0], -v[1], -v[2], p);
        return [0, -r.Id, r.Id];
      },
      [vs + vgs, vs + vds, vs],
    );
    stampDiode(ctx, d, s, st, 'vbody', diodeParams({ vf: 0.8, ifwd: 0.1, n: 1.9 }));
  },
  report(c, st, S) {
    const r = mosI(-S.v(0), -S.v(1), -S.v(2), c.props);
    const I = snapI(r.Id); // source → drain yönünde
    const V = S.v(2) - S.v(1);
    return { V, I, P: Math.abs(V * I), vgs: S.v(0) - S.v(2), on: S.v(2) - S.v(0) > c.props.vth };
  },
};

const DARL_BE = diodeParams({ vf: 1.35, ifwd: 0.005, n: 3.6 });
const TIP120 = {
  type: 'tip120',
  diode: () => DARL_BE,
  name: 'Darlington transistör (TIP120)',
  prefix: 'Q',
  category: 'Yarı iletken',
  desc: 'İki transistörün art arda bağlandığı güç transistörü: kazancı ~1000, akımı 5 A’e kadar. Baz–emiter ~1,4 V, doyumda C–E ~0,9 V düşer. Motor, röle, LED şerit sürmek için idealdir. Bacaklar: B C E.',
  terminals: [
    { x: -0.5, z: 0, name: 'B (baz)' },
    { x: 0, z: 0, name: 'C (kollektör)' },
    { x: 0.5, z: 0, name: 'E (emiter)' },
  ],
  nonlinear: true,
  defaults: () => ({ beta: 1000 }),
  pRated: () => 2,
  stamp(ctx, c, st, e) {
    const [b, col, em] = e.nodes;
    stampDiode(ctx, b, em, st, 'vbe', DARL_BE);
    if (col === -2 || em === -2) return;
    const Ib = Math.max(0, diodeIV(st.vbe ?? 0, DARL_BE).I);
    const raw = ctx.v(col) - ctx.v(em);
    const prev = st.vce ?? 0;
    // salınımı önlemek için yön değişince adım sınırını yarıya indir
    const dir = Math.sign(raw - prev);
    if (dir && st.dir && dir !== st.dir) st.allow = Math.max(0.002, (st.allow ?? 0.5) / 2);
    else st.allow = Math.min(0.5, (st.allow ?? 0.5) * 1.5);
    st.dir = dir;
    const vce = clamp(raw, prev - st.allow, prev + st.allow);
    if (Math.abs(vce - raw) > 1e-9) ctx.limited = true;
    st.vce = vce;
    const k = c.props.beta * Ib;
    const x = (vce - 0.75) / 0.12;
    const th = Math.tanh(Math.max(x, -20));
    const sat = 0.5 * (1 + th); // 0 → doyum altı, 1 → aktif
    const I0 = k * sat + 1e-9 * vce;
    const g = (k * 0.5 * (1 - th * th)) / 0.12 + 1e-9;
    ctx.g(col, em, g);
    ctx.i(col, em, I0 - g * vce);
    if (Math.abs(Ib - (st.ibPrev ?? -1)) > 1e-9 + 1e-6 * Ib) ctx.limited = true;
    st.ibPrev = Ib;
  },
  report(c, st, S) {
    const Ib = Math.max(0, diodeIV(S.v(0) - S.v(2), DARL_BE).I);
    const vce = S.v(1) - S.v(2);
    const Ic = snapI(c.props.beta * Ib * 0.5 * (1 + Math.tanh((vce - 0.75) / 0.12)));
    const region = Ib < 1e-7 ? 'kesim' : vce < 1.0 ? 'doyum' : 'aktif';
    return { V: vce, I: Ic, Ib: snapI(Ib), P: Math.abs(vce * Ic), region };
  },
};

const LM317 = {
  type: 'lm317',
  name: 'Ayarlı regülatör (LM317)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Çıkış ile ADJ arasında hep 1,25 V tutar. İki dirençle istenen gerilim ayarlanır: Vout = 1,25 · (1 + R2 / R1) (R1: OUT–ADJ, R2: ADJ–GND). Giriş, çıkıştan en az ~2 V yüksek olmalı. Bacaklar: ADJ, OUT, IN.',
  terminals: [
    { x: -0.5, z: 0, name: 'ADJ' },
    { x: 0, z: 0, name: 'OUT' },
    { x: 0.5, z: 0, name: 'IN' },
  ],
  nonlinear: true,
  defaults: () => ({}),
  pRated: () => 2,
  stamp(ctx, c, st, e) {
    const [adj, out, inp] = e.nodes;
    if (inp === -2 || out === -2) return;
    stampNumeric(ctx, [inp, adj, out], (v) => lm317I(v[0], v[1], v[2]));
  },
  report(c, st, S) {
    const [, , iOut] = lm317I(S.v(2), S.v(0), S.v(1));
    const I = snapI(-iOut);
    const vo = S.v(1);
    const vin = S.v(2);
    return { V: vo - S.v(0), I, P: Math.max(0, (vin - vo) * I), vin: vin - vo };
  },
  warn: (c, st, r) => (r.P > 1.5 ? `${c.label} çok ısınıyor (${r.P.toFixed(1)} W) — soğutucu gerekir.` : r.I > 0.001 && r.vin < 1.8 ? `${c.label}: giriş–çıkış farkı ${r.vin.toFixed(1)} V, regülasyon için ~2 V gerekir.` : null),
};

/** LM317 elemana giren akımlar [IN, ADJ, OUT]. */
function lm317I(vin, vadj, vout) {
  const target = softmin(vadj + 1.25, vin - 1.6);
  const Iout = (vout - target) / 0.05;
  const src = Math.max(0, -Iout);
  const sink = Math.max(0, Iout);
  const iadj = 5e-5 * Math.tanh(Math.max(0, vin - vout) / 0.3);
  return [src + iadj, -iadj - sink, Iout];
}

const SUPERCAP = {
  type: 'supercap',
  name: 'Süperkapasitör (5,5 V)',
  prefix: 'C',
  category: 'Pasif',
  desc: 'Pil gibi enerji depolayan çok büyük (farad seviyesinde) kondansatör. Saniyeler içinde dolar, ters bağlanmamalı ve 5,5 V’u aşmamalı. Enerji: E = ½ · C · V².',
  terminals: twoTerm(0.5, ['+', '−']),
  defaults: () => ({ capacitance: 1e6, ratedVoltage: 5.5, blown: false, tolerance: 20 }),
  schema: [
    { key: 'capacitance', label: 'Kapasite', kind: 'select', options: [[1e5, '0,1 F'], [4.7e5, '0,47 F'], [1e6, '1 F'], [5e6, '5 F']] },
    { kind: 'action', label: 'Yenisiyle değiştir', action: 'repair', when: (c) => c.props.blown },
  ],
  ...capacitor(true),
};

// ---------------------------------------------------------------- dijital entegreler

// CD4017: 1 Q5, 2 Q1, 3 Q0, 4 Q2, 5 Q6, 6 Q7, 7 Q3, 8 VSS, 9 Q8, 10 Q4, 11 Q9, 12 CO, 13 INH, 14 CLK, 15 RST, 16 VDD
const P4017 = dip(['Q5', 'Q1', 'Q0', 'Q2', 'Q6', 'Q7', 'Q3', 'VSS', 'Q8', 'Q4', 'Q9', 'CO', 'INH', 'CLK', 'RST', 'VDD']);
const Q4017 = [2, 1, 3, 6, 9, 0, 4, 5, 8, 10]; // Q0..Q9 terminal indeksleri
const CD4017 = {
  type: 'cd4017',
  name: 'Onluk sayıcı (CD4017)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Her saat (CLK) yükselen kenarında sıradaki çıkışı HIGH yapar: Q0 → Q1 → … → Q9 → Q0. RST HIGH olunca Q0’a döner, INH HIGH iken sayma durur. 555 ile birlikte yürüyen ışık yapılır. VDD 3–18 V.',
  terminals: P4017,
  defaults: () => ({}),
  initState: () => ({ n: 0, clk: 0, vcc: 0 }),
  edgeInputs: () => [13],
  onEdge(c, st, t, level, sim) {
    if (t !== 13) return;
    if (level && !st.clk && !st.inh && !st.rst) st.n = (st.n + 1) % 10;
    st.clk = level;
  },
  stamp(ctx, c, st, e) {
    if (st.vcc < 2) return;
    const n = e.nodes;
    for (let i = 0; i < 10; i++) stampOut(ctx, n[Q4017[i]], n[7], n[15], st.n === i ? 1 : 0, 250);
    stampOut(ctx, n[11], n[7], n[15], st.n < 5 ? 1 : 0, 250);
    ctx.g(n[15], n[7], 1 / 100000);
  },
  report(c, st, S) {
    return { V: supplyV(S, 15, 7), I: 0, P: 0, count: st.n };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 15, 7);
    const was = st.vcc >= 2;
    st.vcc = vcc;
    if (vcc < 2) return was;
    const before = st.n;
    st.rst = inLevel(S, 14, 7, vcc, st.rst ?? 0) ?? 0;
    st.inh = inLevel(S, 12, 7, vcc, st.inh ?? 0) ?? 0;
    const clk = inLevel(S, 13, 7, vcc, st.clk) ?? 0;
    if (clk && !st.clk && !st.inh && !st.rst) st.n = (st.n + 1) % 10;
    st.clk = clk;
    if (st.rst) st.n = 0;
    st.floatIn = S.floating(14) || S.floating(12) || S.floating(13);
    const changed = !was || before !== st.n || st.shown !== st.n;
    st.shown = st.n;
    return changed;
  },
  warn: (c, st) => (st.vcc >= 2 && st.floatIn ? `${c.label}: CLK, RST veya INH boşta — RST ve INH’yi GND’ye bağla.` : null),
};

// 74HC74: 1 1CLR, 2 1D, 3 1CLK, 4 1PRE, 5 1Q, 6 1Q̅, 7 GND, 8 2Q̅, 9 2Q, 10 2PRE, 11 2CLK, 12 2D, 13 2CLR, 14 VCC
const P74 = dip(['1CLR̅', '1D', '1CLK', '1PRE̅', '1Q', '1Q̅', 'GND', '2Q̅', '2Q', '2PRE̅', '2CLK', '2D', '2CLR̅', 'VCC']);
const FF = [
  { clr: 0, d: 1, clk: 2, pre: 3, q: 4, nq: 5 },
  { clr: 12, d: 11, clk: 10, pre: 9, q: 8, nq: 7 },
];
const HC74 = {
  type: 'hc74',
  name: 'D flip-flop (74HC74)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'İki adet D tipi flip-flop: saat (CLK) yükselen kenarında D girişini Q’ya kopyalar ve bir sonraki kenara kadar hatırlar — 1 bitlik bellek. Q̅ = Q’nun tersi. CLR̅ ve PRE̅ aktif düşüktür (kullanılmıyorsa VCC’ye bağla). Q̅’yu D’ye bağlarsan frekans bölücü olur.',
  terminals: P74,
  defaults: () => ({}),
  initState: () => ({ q: [0, 0], clk: [0, 0], vcc: 0 }),
  edgeInputs: () => [2, 10],
  onEdge(c, st, t, level, sim) {
    const i = t === 2 ? 0 : 1;
    if (level && !st.clk[i]) {
      const e = sim.net.compNodes.get(c.id);
      const d = e ? sim.nodeLevel(e.nodes[FF[i].d], st.vcc || 5) : null;
      if (d != null) st.q[i] = d;
    }
    st.clk[i] = level;
  },
  stamp(ctx, c, st, e) {
    if (st.vcc < 2) return;
    const n = e.nodes;
    FF.forEach((f, i) => {
      stampOut(ctx, n[f.q], n[6], n[13], st.q[i]);
      stampOut(ctx, n[f.nq], n[6], n[13], st.q[i] ? 0 : 1);
    });
    ctx.g(n[13], n[6], 1 / 50000);
  },
  report(c, st, S) {
    return { V: supplyV(S, 13, 6), I: 0, P: 0, q: st.q.slice() };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 13, 6);
    const was = st.vcc >= 2;
    st.vcc = vcc;
    if (vcc < 2) return was;
    const before = st.q.slice();
    FF.forEach((f, i) => {
      const clk = inLevel(S, f.clk, 6, vcc, st.clk[i]) ?? 0;
      if (clk && !st.clk[i]) st.q[i] = inLevel(S, f.d, 6, vcc, st.q[i]) ?? st.q[i];
      st.clk[i] = clk;
      const clr = S.floating(f.clr) ? 1 : inLevel(S, f.clr, 6, vcc, 1) ?? 1;
      const pre = S.floating(f.pre) ? 1 : inLevel(S, f.pre, 6, vcc, 1) ?? 1;
      if (!clr) st.q[i] = 0;
      else if (!pre) st.q[i] = 1;
    });
    const changed = !was || !sameOut(before, st.q) || !sameOut(st.shown, st.q);
    st.shown = st.q.slice();
    return changed;
  },
};

// L293D: 1 EN1,2 1A,3 1Y,4 GND,5 GND,6 2Y,7 2A,8 VCC2,9 EN2,10 3A,11 3Y,12 GND,13 GND,14 4Y,15 4A,16 VCC1
const P293 = dip(['EN1,2', '1A', '1Y', 'GND', 'GND', '2Y', '2A', 'VCC2 (motor)', 'EN3,4', '3A', '3Y', 'GND', 'GND', '4Y', '4A', 'VCC1 (5 V)']);
const CH293 = [
  { en: 0, a: 1, y: 2 },
  { en: 0, a: 6, y: 5 },
  { en: 8, a: 9, y: 10 },
  { en: 8, a: 14, y: 13 },
];
const L293D = {
  type: 'l293d',
  name: 'Motor sürücü (L293D)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Dört yarım köprü = iki H-köprüsü. Arduino pinlerinin süremeyeceği motorları (600 mA’e kadar) iki yönde döndürür. 1A/2A girişleri motor yönünü, EN1,2 PWM ile hızı belirler. VCC1 = 5 V mantık, VCC2 = motor gerilimi. Çıkışlarda ~1,4 V kayıp olur.',
  terminals: P293,
  links: () => [[3, 4, 11, 12]],
  groundTerm: 3,
  defaults: () => ({}),
  initState: () => ({ out: [null, null, null, null], vcc: 0 }),
  pRated: () => 2,
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    const g = n[3];
    ctx.g(n[15], g, 1 / 20000);
    if (st.vcc < 4) return;
    CH293.forEach((ch, i) => {
      const o = st.out[i];
      if (o == null) return;
      const y = n[ch.y];
      if (o) {
        ctx.g(n[7], y, 1 / 1.5);
        ctx.i(n[7], y, -1.2 / 1.5);
      } else {
        ctx.g(y, g, 1 / 1.5);
        ctx.i(y, g, -0.2 / 1.5);
      }
    });
  },
  report(c, st, S) {
    return { V: supplyV(S, 7, 3), I: 0, P: 0, out: st.out.slice() };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 15, 3);
    const was = st.vcc >= 4;
    st.vcc = vcc;
    if (vcc < 4) return was;
    const out = CH293.map((ch) => {
      // TTL uyumlu girişler: VIH ≈ 2,3 V, VIL ≈ 1,5 V (3,3 V mantıkla sürülebilir)
      const en = S.floating(ch.en) ? 1 : inLevel(S, ch.en, 3, 3.3, 0) ?? 0;
      if (!en) return null;
      return inLevel(S, ch.a, 3, 3.3, 0) ?? 0;
    });
    if (was && out.every((v, i) => v === st.out[i])) return false;
    st.out = out;
    return true;
  },
};

/** Akımı okunaklı yaz: 25 mA, 3,2 A */
function ampText(i) {
  const a = Math.abs(i);
  return a >= 1 ? `${a.toFixed(1).replace('.', ',')} A` : `${Math.round(a * 1000)} mA`;
}

export const PARTS = [SPDT, DIPSW, REED, TILT, SPEAKER, BARGRAPH, IRLED, PHOTOTR, LM35, PMOS, TIP120, LM317, SUPERCAP, CD4017, HC74, L293D];
