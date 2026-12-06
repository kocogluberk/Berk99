// Robot sensörleri: tekerlek enkoderi, 5'li çizgi dizisi, Sharp IR mesafe, renk sensörü (TCS34725).
// Değerleri robot dünyası (src/robot/bind.js) props'a yazar; tek başına kullanılırken kaydırıcılarla ayarlanır.
import { clamp } from './util.js';
import { row, power, drive, digitalOut } from './v9.js';

const load = (ctx, vcc, gnd, I, V = 5) => ctx.g(vcc, gnd, I / V);

/** Sharp GP2Y0A21: mesafe (cm) → çıkış gerilimi (V). 10–80 cm ters eğri; 10 cm altında düşer. */
export function sharpVolts(d) {
  const dd = clamp(d, 0.5, 150);
  if (dd < 10) return 0.35 + (2.33 - 0.35) * (dd / 10);
  return Math.min(2.4, Math.pow(27.728 / dd, 1 / 1.2045));
}

export const COLOR_PRESETS = {
  white: [235, 235, 235],
  black: [22, 22, 24],
  red: [210, 40, 45],
  green: [40, 170, 70],
  blue: [40, 80, 210],
  yellow: [235, 205, 40],
};

/** Sensörün gördüğü renk (0–255): robot dünyası c.rgb yazar, yoksa seçili hazır renk. */
export function colorOf(c) {
  return c.rgb || COLOR_PRESETS[c.props.color] || COLOR_PRESETS.white;
}

export const PARTS = [
  {
    type: 'wheelenc',
    name: 'Tekerlek enkoderi (LM393 + 20 delikli disk)',
    prefix: 'ENC',
    category: 'Modüller',
    desc: 'Optik çatal sensör: tekerlek milindeki 20 delikli diskin her deliği ışığı geçirince D0 HIGH olur — bir turda 20 darbe. attachInterrupt ile sayılır; yol = darbe / 20 × tekerlek çevresi (TT: Ø66 mm → 20,7 cm). Yönü bilmez; yönü motor komutundan çıkar.',
    terminals: row(['VCC', 'GND', 'D0', 'A0']),
    dynamic: true,
    prunable: true,
    defaults: () => ({ slots: 20 }),
    schema: [
      { kind: 'action', label: '⟳ Diski bir delik çevir', action: 'encStep' },
      { kind: 'action', label: '⟳ Bir tam tur çevir', action: 'encTurn' },
    ],
    initState: () => ({ level: 0, edges: 0, next: 0 }),
    turn(c, st, n) {
      c.encEdges = (c.encEdges || 0) + n * 2;
    },
    tick(c, st, sim, t) {
      const want = Math.floor(c.encEdges || 0);
      if (want < st.edges) st.edges = want; // sıfırlandı
      if (want > st.edges && t >= st.next) {
        st.edges++;
        st.level = st.edges & 1;
        st.next = t + 0.00025; // en fazla 4 kHz kenar
        st.count = st.edges >> 1;
        sim.needSolve = true;
      }
    },
    stamp(ctx, c, st, e) {
      const [vcc, gnd, d0, a0] = e.nodes;
      load(ctx, vcc, gnd, 0.012);
      digitalOut(ctx, d0, gnd, vcc, !!st.level, 220);
      drive(ctx, a0, gnd, vcc, st.level ? 0.92 : 0.08, 1000);
    },
    report(c, st, S) {
      return { V: power(S, 0, 1), I: 0, P: 0, pulses: st.edges >> 1 };
    },
  },
  {
    type: 'linearray5',
    name: '5\'li çizgi sensörü dizisi (TCRT5000 ×5)',
    prefix: 'LA',
    category: 'Modüller',
    desc: 'Yan yana 5 yansımalı IR sensör (16 mm aralık). Her çıkış analogdur: beyaz zeminde ~0,5 V (analogRead ≈ 100), siyah çizgi üstünde ~4,5 V (≈ 900). Ağırlıklı ortalama ile çizginin konumu bulunur → PID ile yumuşak çizgi takibi.',
    terminals: row(['VCC', 'GND', 'S1', 'S2', 'S3', 'S4', 'S5']),
    prunable: true,
    defaults: () => ({ s1: 0, s2: 0, s3: 100, s4: 0, s5: 0 }),
    schema: [1, 2, 3, 4, 5].map((i) => ({ key: `s${i}`, label: `S${i} siyahlık`, kind: 'range', unit: '%', min: 0, max: 100, step: 1 })),
    stamp(ctx, c, st, e) {
      const [vcc, gnd, ...s] = e.nodes;
      load(ctx, vcc, gnd, 0.1);
      s.forEach((n, i) => drive(ctx, n, gnd, vcc, 0.1 + 0.8 * clamp((c.props[`s${i + 1}`] ?? 0) / 100, 0, 1), 4700));
    },
    report(c, st, S) {
      return { V: power(S, 0, 1), I: 0, P: 0, dark: [1, 2, 3, 4, 5].map((i) => c.props[`s${i}`]) };
    },
  },
  {
    type: 'sharpir',
    name: 'Sharp IR mesafe sensörü (GP2Y0A21)',
    prefix: 'IRD',
    category: 'Modüller',
    desc: 'Üçgenleme ile ölçen kızılötesi mesafe sensörü: 10–80 cm. Çıkış analog ve ters orantılı: 10 cm → 2,3 V, 80 cm → 0,4 V. mesafe ≈ 27,7 × V^−1,2 (cm). 10 cm altında gerilim yeniden düşer (belirsiz bölge). Ultrasondan hızlı ama dar bakar.',
    terminals: row(['VO', 'GND', 'VCC']),
    prunable: true,
    defaults: () => ({ distance: 30 }),
    schema: [{ key: 'distance', label: 'Mesafe', kind: 'range', unit: 'cm', min: 3, max: 100, step: 1 }],
    stamp(ctx, c, st, e) {
      const [vo, gnd, vcc] = e.nodes;
      load(ctx, vcc, gnd, 0.03);
      drive(ctx, vo, gnd, vcc, sharpVolts(c.props.distance) / 5, 200);
    },
    report(c, st, S) {
      return { V: power(S, 2, 1), I: 0, P: 0, vo: S.v(0) - S.v(1) };
    },
  },
  {
    type: 'tcs34725',
    name: 'Renk sensörü (TCS34725, I2C)',
    prefix: 'COL',
    category: 'Modüller',
    desc: 'RGB + açık (clear) kanallı renk sensörü, IR süzgeçli, üzerinde beyaz LED (I2C 0x29). Adafruit_TCS34725 kütüphanesi: begin(), readRed(), readGreen(), readBlue(), readClear() ham değerleri (0–65535) verir. Zemin rengini, çizgi kavşaklarındaki işaretleri ayırt eder.',
    terminals: row(['LED', 'INT', 'SDA', 'SCL', '3V3', 'GND', 'VIN']),
    prunable: true,
    defaults: () => ({ color: 'white' }),
    schema: [
      {
        key: 'color',
        label: 'Önündeki renk',
        kind: 'select',
        options: [
          ['white', 'Beyaz'],
          ['black', 'Siyah'],
          ['red', 'Kırmızı'],
          ['green', 'Yeşil'],
          ['blue', 'Mavi'],
          ['yellow', 'Sarı'],
        ],
      },
    ],
    stamp(ctx, c, st, e) {
      const n = e.nodes;
      load(ctx, n[6], n[5], 0.02);
    },
    report(c, st, S) {
      return { V: power(S, 6, 5), I: 0, P: 0, rgb: colorOf(c) };
    },
  },
];
