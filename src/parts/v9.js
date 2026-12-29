// v9 malzemeleri: sensörler, motor ve güç modülleri, ekran ve kullanıcı arayüzü parçaları.
// (Haberleşme / IoT modülleri: iot.js)
import { twoTerm, clamp, diodeParams, diodeIV, stampDiode, stampNumeric, softmin, softmax } from './util.js';
import { ledParams, LED_COLORS } from './semi.js';
import { dip } from './digital.js';
import { PARTS as BASIC } from './basic.js';

// Fan akımı (A). 0 V'ta sıçrama olmamalı: röleyle ayrılmış fanın gerilimi birkaç µV çevresinde gezer ve
// süreksiz bir eğride çözücü her adımda en çok yinelemeye kadar gidip gelir.
const FAN_0 = softmax(-3.5, 0, 0.3);
const fanAmps = (u) => (softmax(u - 3.5, 0, 0.3) - FAN_0) / 80 + u * 2.3e-4;

export const row = (names, z = 0, x0 = null) => {
  const start = x0 ?? -Math.floor(names.length / 2) * 0.5;
  return names.map((name, i) => ({ x: start + i * 0.5, z, name }));
};

/** Modül besleme gerilimi */
export function power(S, vccT, gndT) {
  if (S.floating(vccT) || S.floating(gndT)) return 0;
  return S.v(vccT) - S.v(gndT);
}

/** Thévenin kaynağı: n düğümünü ng'ye göre V gerilimine R ile çeker (V, besleme düğümü nv'ye oranlanır). */
export function drive(ctx, n, ng, nv, frac, R) {
  // frac·VCC: n'yi VCC'ye frac/R, GND'ye (1−frac)/R ile bağla (gerilim bölücü eşdeğeri, akımı beslemeden çeker)
  const f = clamp(frac, 0, 1);
  if (f > 0) ctx.g(n, nv, f / R);
  if (f < 1) ctx.g(n, ng, (1 - f) / R);
}

/** Dijital çıkış (modül üzerindeki karşılaştırıcı / sensör çıkışı): HIGH → VCC, LOW → GND */
export function digitalOut(ctx, n, ng, nv, high, R = 100) {
  ctx.g(n, high ? nv : ng, 1 / R);
}

/** Girişin seviyesi ya da PWM doluluğu: { level: 0|1|null, duty: 0..1|null } */
export function inputOf(sim, c, t, vcc = 5) {
  const net = sim?.net;
  const e = net?.compNodes.get(c.id);
  if (!e) return { level: null, duty: null };
  for (const d of sim.boardPinsOnNet(sim.netOfTerm(c, t))) {
    const ps = d.ps;
    if (ps && ps.mode === 'out') return { level: ps.value ? 1 : 0, duty: ps.duty ?? null };
  }
  // hiçbir şeye bağlı olmayan uç: boşta (ör. L298N'de jumper takılı ENA)
  if ((net.nodeUse?.get(e.nodes[t]) ?? 2) <= 1) return { level: null, duty: null };
  return { level: sim.nodeLevel(e.nodes[t], vcc), duty: null };
}

/** PWM fazına göre anlık seviye */
const phaseLevel = (ctx, inp, dflt = 0) => {
  if (inp.duty != null) {
    const ph = ctx.sim?.pwmPhase;
    return ph == null ? inp.duty : ph < inp.duty ? 1 : 0;
  }
  return inp.level == null ? dflt : inp.level;
};

/** Analog + dijital çıkışlı sensör modülü (VCC, GND, DO, AO) — çoğu ucuz sensör kartı böyledir */
export function analogSensor({ type, name, prefix, desc, prop, label, unit, min, max, step, def, aoFrac, trig, doActiveLow = true, current = 0.005 }) {
  return {
    type,
    name,
    prefix,
    category: 'Modüller',
    desc,
    terminals: row(['VCC', 'GND', 'DO', 'AO']),
    defaults: () => ({ [prop]: def, threshold: 50 }),
    schema: [
      { key: prop, label, kind: 'range', unit, min, max, step },
      {
        key: 'threshold',
        label: 'Eşik (kart üstü trimpot)',
        kind: 'range',
        unit: '%',
        min: 0,
        max: 100,
        step: 1,
      },
    ],
    stamp(ctx, c, st, e) {
      const [vcc, gnd, dO, aO] = e.nodes;
      ctx.g(vcc, gnd, current / 5);
      drive(ctx, aO, gnd, vcc, aoFrac(c.props[prop], c), 1000);
      const on = trig(c.props[prop], c.props.threshold, c);
      digitalOut(ctx, dO, gnd, vcc, doActiveLow ? !on : on);
    },
    report(c, st, S) {
      const pw = power(S, 0, 1);
      return {
        V: pw,
        I: pw > 0 ? current : 0,
        P: 0,
        ao: S.v(3) - S.v(1),
        detect: trig(c.props[prop], c.props.threshold, c),
      };
    },
    warn: (c, st, r) => (r.V > 0 && r.V < 3 ? `${c.label}: besleme ${r.V.toFixed(1)} V — modül en az 3,3 V ister.` : null),
  };
}

const pct = (v, a, b) => clamp((v - a) / (b - a), 0, 1);

// ---------------------------------------------------------------- sensörler

const SENSORS = [
  analogSensor({
    type: 'mq2',
    name: 'Gaz / duman sensörü (MQ-2)',
    prefix: 'MQ',
    desc: 'LPG, metan, duman algılar. AO gaz yoğunluğuyla artar; DO, trimpot eşiği aşılınca LOW olur. Isıtıcısı ~150 mA çeker ve ısınması bir süre alır.',
    prop: 'ppm',
    label: 'Gaz yoğunluğu',
    unit: 'ppm',
    min: 200,
    max: 10000,
    step: 50,
    def: 300,
    aoFrac: (v) => 0.08 + 0.85 * Math.sqrt(pct(v, 200, 10000)),
    trig: (v, th) => pct(v, 200, 10000) * 100 > th,
    current: 0.15,
  }),
  analogSensor({
    type: 'soundsensor',
    name: 'Ses sensörü (KY-038)',
    prefix: 'MIC',
    desc: 'Mikrofonlu modül: AO ses şiddetine göre değişir, DO eşik aşılınca HIGH olur (alkışla lamba yakma gibi).',
    prop: 'db',
    label: 'Ses şiddeti',
    unit: 'dB',
    min: 30,
    max: 110,
    step: 1,
    def: 45,
    aoFrac: (v) => 0.5 + 0.45 * pct(v, 30, 110),
    trig: (v, th) => pct(v, 30, 110) * 100 > th,
    doActiveLow: false,
  }),
  analogSensor({
    type: 'rain',
    name: 'Yağmur sensörü',
    prefix: 'YS',
    desc: 'Plaka ıslandıkça direnci düşer: AO azalır, eşik aşılınca DO LOW olur.',
    prop: 'wet',
    label: 'Islaklık',
    unit: '%',
    min: 0,
    max: 100,
    step: 1,
    def: 0,
    aoFrac: (v) => 0.97 - 0.85 * pct(v, 0, 100),
    trig: (v, th) => v > th,
  }),
  analogSensor({
    type: 'flame',
    name: 'Alev sensörü',
    prefix: 'AL',
    desc: 'Kızılötesi fotodiyotla alevi algılar (~760–1100 nm). Alev yaklaştıkça AO düşer; eşik aşılınca DO LOW olur.',
    prop: 'flame',
    label: 'Alev şiddeti',
    unit: '%',
    min: 0,
    max: 100,
    step: 1,
    def: 0,
    aoFrac: (v) => 0.97 - 0.9 * pct(v, 0, 100),
    trig: (v, th) => v > th,
  }),
  {
    type: 'acs712',
    name: 'Akım sensörü (ACS712)',
    prefix: 'CS',
    category: 'Modüller',
    desc: 'Hall etkili akım sensörü: ölçülecek akım IP+ → IP− arasından geçer; OUT = VCC/2 + duyarlılık × akım. 5 A modelde 185 mV/A.',
    terminals: [...row(['IP+', 'IP−'], -1, -0.25), ...row(['VCC', 'OUT', 'GND'], 1, -0.5)],
    dynamic: true,
    defaults: () => ({ range: 5 }),
    schema: [
      {
        key: 'range',
        label: 'Model',
        kind: 'select',
        options: [
          [5, 'ACS712-05B (±5 A, 185 mV/A)'],
          [20, 'ACS712-20A (±20 A, 100 mV/A)'],
          [30, 'ACS712-30A (±30 A, 66 mV/A)'],
        ],
      },
    ],
    initState: () => ({ i: 0 }),
    stamp(ctx, c, st, e) {
      const [ip, im, vcc, out, gnd] = e.nodes;
      ctx.g(ip, im, 1 / 0.0012);
      ctx.g(vcc, gnd, 0.01 / 5);
      const sens = { 5: 0.185, 20: 0.1, 30: 0.066 }[c.props.range] ?? 0.185;
      // OUT: VCC/2 + sens·I (ölçülen akımın bir önceki adımdaki değeriyle)
      const vs = ctx.v(vcc) - ctx.v(gnd);
      const frac = vs > 0.5 ? 0.5 + (sens * st.i) / vs : 0;
      drive(ctx, out, gnd, vcc, frac, 10);
    },
    report(c, st, S) {
      st.i = (S.v(0) - S.v(1)) / 0.0012;
      return {
        V: power(S, 2, 4),
        I: st.i,
        P: Math.abs(st.i * st.i * 0.0012),
        out: S.v(3) - S.v(4),
      };
    },
    warn: (c, st, r) => (Math.abs(r.I) > c.props.range ? `${c.label}: ${Math.abs(r.I).toFixed(1)} A ölçüm sınırını (${c.props.range} A) aşıyor.` : null),
  },
  {
    type: 'bmp280',
    name: 'Basınç ve sıcaklık sensörü (BMP280)',
    prefix: 'BMP',
    category: 'Modüller',
    desc: 'Hava basıncı (300–1100 hPa) ve sıcaklık ölçer; basınçtan yükseklik hesaplanır. I2C (0x76/0x77). Adafruit_BMP280 kütüphanesiyle okunur.',
    terminals: row(['VCC', 'GND', 'SCL', 'SDA']),
    prunable: true,
    defaults: () => ({ temp: 22, pressure: 1013, addr: 0x76 }),
    schema: [
      {
        key: 'temp',
        label: 'Sıcaklık',
        kind: 'range',
        unit: '°C',
        min: -20,
        max: 60,
        step: 0.5,
      },
      {
        key: 'pressure',
        label: 'Basınç',
        kind: 'range',
        unit: 'hPa',
        min: 850,
        max: 1080,
        step: 1,
      },
      {
        key: 'addr',
        label: 'I2C adresi',
        kind: 'select',
        options: [
          [0x76, '0x76'],
          [0x77, '0x77'],
        ],
      },
    ],
    stamp(ctx, c, st, e) {
      ctx.g(e.nodes[0], e.nodes[1], 0.001 / 3.3);
    },
    report(c, st, S) {
      return { V: power(S, 0, 1), I: 0, P: 0 };
    },
    warn: (c, st, r) => (r.V > 3.8 ? `${c.label}: ${r.V.toFixed(1)} V — çıplak BMP280 3,3 V’tur (regülatörlü kart değilse yanar).` : null),
  },
  {
    type: 'bh1750',
    name: 'Işık şiddeti sensörü (BH1750)',
    prefix: 'LUX',
    category: 'Modüller',
    desc: 'Işığı doğrudan lüks olarak ölçen dijital sensör (1–65535 lx, I2C 0x23). LDR’den farklı olarak kalibrasyon gerektirmez.',
    terminals: row(['VCC', 'GND', 'SCL', 'SDA', 'ADDR']),
    prunable: true,
    defaults: () => ({ lux: 300 }),
    schema: [
      {
        key: 'lux',
        label: 'Ortam ışığı',
        kind: 'range',
        unit: 'lx',
        min: 0,
        max: 20000,
        step: 10,
      },
    ],
    stamp(ctx, c, st, e) {
      ctx.g(e.nodes[0], e.nodes[1], 0.0002 / 3.3);
    },
    report(c, st, S) {
      return { V: power(S, 0, 1), I: 0, P: 0 };
    },
  },
  {
    type: 'hall',
    name: 'Hall manyetik sensör (A3144)',
    prefix: 'HL',
    category: 'Modüller',
    desc: 'Mıknatısın güney kutbu yaklaşınca OUT LOW olur (açık kollektör, kart üstü pull-up’lı). Devir sayma, kapı/pencere algılama. Çift tıkla: mıknatıs yaklaştır/uzaklaştır.',
    terminals: row(['VCC', 'GND', 'OUT']),
    defaults: () => ({ magnet: false }),
    toggleKey: 'magnet',
    schema: [
      {
        key: 'magnet',
        label: 'Mıknatıs',
        kind: 'toggle',
        on: '🧲 Mıknatısı uzaklaştır',
        off: '🧲 Mıknatıs yaklaştır',
      },
    ],
    stamp(ctx, c, st, e) {
      const [vcc, gnd, out] = e.nodes;
      ctx.g(vcc, gnd, 0.004 / 5);
      ctx.g(out, vcc, 1 / 10000);
      if (c.props.magnet) ctx.g(out, gnd, 1 / 20);
    },
    report(c, st, S) {
      return { V: power(S, 0, 1), I: 0, P: 0, detect: !!c.props.magnet };
    },
  },
  {
    type: 'irobstacle',
    name: 'Kızılötesi engel sensörü',
    prefix: 'IR',
    category: 'Modüller',
    desc: 'IR LED + alıcı: önünde (2–30 cm) cisim varsa OUT LOW olur ve kart üstündeki LED yanar. Çizgi izleyen ve engelden kaçan robotlarda kullanılır. Çift tıkla: engel koy/kaldır.',
    terminals: row(['VCC', 'GND', 'OUT']),
    defaults: () => ({ obstacle: false, threshold: 50 }),
    toggleKey: 'obstacle',
    schema: [
      {
        key: 'obstacle',
        label: 'Engel',
        kind: 'toggle',
        on: '✋ Engeli kaldır',
        off: '✋ Önüne engel koy',
      },
    ],
    stamp(ctx, c, st, e) {
      const [vcc, gnd, out] = e.nodes;
      ctx.g(vcc, gnd, 0.02 / 5);
      digitalOut(ctx, out, gnd, vcc, !c.props.obstacle);
    },
    report(c, st, S) {
      return { V: power(S, 0, 1), I: 0, P: 0, detect: !!c.props.obstacle };
    },
  },
  {
    type: 'touch',
    name: 'Dokunmatik sensör (TTP223)',
    prefix: 'TCH',
    category: 'Modüller',
    desc: 'Kapasitif dokunmatik buton: parmak değince SIG HIGH olur. Mekanik buton gibi sıçrama yapmaz. Basılı tut ya da çift tıkla.',
    terminals: row(['VCC', 'GND', 'SIG']),
    defaults: () => ({ touched: false }),
    toggleKey: 'touched',
    schema: [
      {
        key: 'touched',
        label: 'Dokunma',
        kind: 'toggle',
        on: '👆 Parmağı çek',
        off: '👆 Dokun',
      },
    ],
    stamp(ctx, c, st, e) {
      const [vcc, gnd, sig] = e.nodes;
      ctx.g(vcc, gnd, 0.002 / 5);
      digitalOut(ctx, sig, gnd, vcc, !!(c.props.touched || c.props.pressed));
    },
    report(c, st, S) {
      return {
        V: power(S, 0, 1),
        I: 0,
        P: 0,
        detect: !!(c.props.touched || c.props.pressed),
      };
    },
  },
];

// ---------------------------------------------------------------- motor ve güç

const L298_R = 1.6; // Ω — anahtar başına; akım iki anahtardan geçer: 1 A'de ≈ 3,2 V düşüm (datasheet en kötü durum)

const MOTOR_POWER = [
  {
    type: 'l298n',
    name: 'Motor sürücü (L298N)',
    prefix: 'MD',
    category: 'Modüller',
    desc: 'İki DC motoru (ya da bir step motoru) yön ve hız kontrolüyle sürer. IN1/IN2 yönü, ENA (PWM) hızı belirler. Motor beslemesi 12V ucuna; kart üstü regülatör 5V verir. ENA/ENB boşta bırakılırsa (jumper takılı) tam hız.',
    terminals: [...row(['OUT1', 'OUT2', '12V', 'GND', '5V', 'OUT3', 'OUT4'], -1.5, -1.5), ...row(['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'], 1.5, -1.25)],
    dynamic: true,
    defaults: () => ({}),
    initState: () => ({
      in: [{ level: null, duty: null }, {}, {}, {}, {}, {}],
    }),
    tick(c, st, sim) {
      st.in = [7, 8, 9, 10, 11, 12].map((t) => inputOf(sim, c, t, 5));
    },
    stamp(ctx, c, st, e) {
      const n = e.nodes;
      const [o1, o2, v12, gnd, v5, o3, o4, ena, in1, in2, in3, in4, enb] = n;
      ctx.g(v12, gnd, 0.036 / 12); // boşta akım
      // kart üstü 5 V regülatör (12V ≥ 7 V ise)
      stampNumeric(ctx, [v12, gnd, v5], (v) => {
        const avail = v[0] - v[1] - 2;
        const target = v[1] + Math.max(0, softmin(5, softmax(avail, 0)));
        const I = (v[2] - target) / 0.5; // 5V ucundan elemana giren akım (kaynak olunca negatif)
        const src = Math.max(0, -I);
        return [src, -src - I, I];
      });
      const lv = (k, dflt) => phaseLevel(ctx, st.in?.[k] || {}, dflt);
      const half = (out, inK, enK) => {
        const en = lv(enK, 1); // boşta: jumper takılı → etkin
        const d = lv(inK, 0);
        if (en <= 0) return; // yüksek empedans (motor serbest)
        // üst/alt anahtar: d=1 → 12V'a, d=0 → GND'ye; PWM'de oranlı
        if (d > 0) ctx.g(out, v12, (en * d) / L298_R);
        if (d < 1) ctx.g(out, gnd, (en * (1 - d)) / L298_R);
      };
      half(o1, 1, 0);
      half(o2, 2, 0);
      half(o3, 3, 5);
      half(o4, 4, 5);
      // girişler: TTL yükü
      for (const k of [in1, in2, in3, in4]) ctx.g(k, gnd, 1 / 100000);
      void ena;
      void enb;
    },
    report(c, st, S) {
      const vs = power(S, 2, 3);
      const a = S.v(0) - S.v(1);
      const b = S.v(5) - S.v(6);
      return { V: vs, I: 0, P: 0, motorA: a, motorB: b, v5: S.v(4) - S.v(3) };
    },
    warn: (c, st, r) => (r.V > 0 && r.V < 6 ? `${c.label}: motor beslemesi ${r.V.toFixed(1)} V — L298N transistörlerinde ~2 V düşer, en az 7 V önerilir.` : null),
  },
  {
    type: 'relaymod',
    name: 'Röle modülü (5 V, 1 kanal)',
    prefix: 'RL',
    category: 'Modüller',
    desc: 'Arduino pininden 230 V’a kadar yükleri açıp kapatır (optokuplörlü, transistörlü, diyot korumalı). Çoğu modül LOW ile tetiklenir. Kontaklar: COM ile NO (normalde açık) / NC (normalde kapalı).',
    terminals: [...row(['IN', 'VCC', 'GND'], 1.5, -0.5), ...row(['NO', 'COM', 'NC'], -1.5, -0.5)],
    dynamic: true,
    defaults: () => ({ trigger: 'low' }),
    schema: [
      {
        key: 'trigger',
        label: 'Tetikleme',
        kind: 'select',
        options: [
          ['low', 'LOW ile çeker (çoğu modül)'],
          ['high', 'HIGH ile çeker'],
        ],
      },
    ],
    initState: () => ({ on: false }),
    tick(c, st, sim) {
      const inp = inputOf(sim, c, 0, 5);
      const lvl = inp.level;
      st.on = c.props.trigger === 'low' ? lvl === 0 : lvl === 1;
    },
    stamp(ctx, c, st, e) {
      const [inN, vcc, gnd, no, com, nc] = e.nodes;
      // giriş: optokuplör LED'i (LOW tetiklemede VCC'den 1 kΩ üzerinden), boşta kapalı kalır
      if (c.props.trigger === 'low') ctx.g(inN, vcc, 1 / 1000);
      else ctx.g(inN, gnd, 1 / 1000);
      if (st.on) ctx.g(vcc, gnd, 0.07 / 5); // bobin ~70 mA
      // bobin beslenmiyorsa (VCC < 3,5 V) kontak çekmez
      ctx.g(com, st.on && st.pw ? no : nc, 1 / 0.05);
    },
    check(c, st, r, S) {
      const pw = power(S, 1, 2) > 3.5;
      if (pw === !!st.pw) return false;
      st.pw = pw;
      return true;
    },
    report(c, st, S) {
      const pw = power(S, 1, 2);
      return { V: pw, I: st.on ? 0.07 : 0, P: 0, on: !!st.on && pw > 3.5 };
    },
  },
  {
    type: 'lm2596',
    name: 'DC-DC düşürücü (LM2596)',
    prefix: 'DC',
    category: 'Modüller',
    desc: 'Anahtarlamalı gerilim düşürücü: 4–40 V girişten ayarlı 1,25–35 V çıkış, ~%85 verim. Doğrusal regülatörden farkı: fazla gerilimi ısıya değil, akım kazancına çevirir (giriş akımı çıkıştan azdır).',
    terminals: [...row(['IN+', 'IN−'], -0.5, -2), ...row(['OUT+', 'OUT−'], -0.5, 1.5)],
    nonlinear: true,
    defaults: () => ({ vout: 5 }),
    schema: [
      {
        key: 'vout',
        label: 'Çıkış (trimpot)',
        kind: 'range',
        unit: 'V',
        min: 1.25,
        max: 30,
        step: 0.05,
      },
    ],
    stamp(ctx, c, st, e) {
      const [inp, inm, outp, outm] = e.nodes;
      ctx.g(inm, outm, 1 / 0.01); // ortak toprak
      const vset = c.props.vout;
      stampNumeric(ctx, [inp, inm, outp], (v) => {
        const vin = v[0] - v[1];
        const avail = vin - 1.5;
        const target = v[1] + Math.max(0, softmin(vset, softmax(avail, 0)));
        const Iout = (v[2] - target) / 0.03;
        const src = Math.max(0, -Iout);
        const pout = src * Math.max(v[2] - v[1], 0);
        const iin = vin > 1 ? pout / (0.85 * vin) + 0.005 * Math.tanh(vin) : 0;
        return [iin, -iin - Iout, Iout];
      });
    },
    report(c, st, S) {
      const vin = S.v(0) - S.v(1);
      const vo = S.v(2) - S.v(3);
      return { V: vo, I: 0, P: 0, vin, vout: vo };
    },
    warn: (c, st, r) =>
      r.vin > 40
        ? `${c.label}: giriş ${r.vin.toFixed(1)} V > 40 V sınırı!`
        : r.vin > 0.5 && r.vin < c.props.vout + 1.5
          ? `${c.label}: giriş (${r.vin.toFixed(1)} V) ayarlı çıkıştan en az 1,5 V yüksek olmalı.`
          : null,
  },
  {
    type: 'tp4056',
    name: 'Li-ion şarj modülü (TP4056)',
    prefix: 'CH',
    category: 'Modüller',
    desc: 'Tek hücre Li-ion/LiPo pili 5 V’tan (USB) güvenle şarj eder: önce sabit akım (~1 A), 4,2 V’a yaklaşınca sabit gerilim. Kırmızı LED şarj oluyor, mavi/yeşil LED doldu. B+/B− pile, OUT+/OUT− devreye.',
    terminals: [...row(['IN+', 'IN−'], 1, -2), ...row(['B+', 'B−'], -1, 1.5), ...row(['OUT+', 'OUT−'], 1, 1.5)],
    defaults: () => ({ iset: 1 }),
    schema: [
      {
        key: 'iset',
        label: 'Şarj akımı (Rprog)',
        kind: 'select',
        options: [
          [1, '1 A (1,2 kΩ)'],
          [0.5, '0,5 A (2,4 kΩ)'],
          [0.13, '130 mA (10 kΩ)'],
        ],
      },
    ],
    nonlinear: true,
    stamp(ctx, c, st, e) {
      const [inp, inm, bp, bm, op, om] = e.nodes;
      ctx.g(inm, bm, 1 / 0.01);
      ctx.g(bm, om, 1 / 0.02);
      ctx.g(bp, op, 1 / 0.03); // koruma MOSFET'leri
      const imax = c.props.iset;
      // şarj: IN ≥ 4,5 V iken B+'yı 4,2 V'a doğru, en fazla imax akımla çeker (CC/CV)
      stampNumeric(ctx, [inp, inm, bp], (v) => {
        const vin = v[0] - v[1];
        if (vin < 4.4) return [0, 0, 0];
        const vb = v[2] - v[1];
        const i = imax * Math.tanh(Math.max(0, 4.2 - vb) / 0.15); // pile giren akım
        return [i, 0, -i];
      });
    },
    report(c, st, S) {
      const vin = S.v(0) - S.v(1);
      const vb = S.v(2) - S.v(3);
      const i = vin >= 4.4 ? c.props.iset * Math.tanh(Math.max(0, 4.2 - vb) / 0.15) : 0;
      return {
        V: vb,
        I: i,
        P: Math.max(0, (vin - vb) * i),
        charging: i > 0.02,
        done: vin >= 4.4 && i <= 0.02,
      };
    },
    warn: (c, st, r) => (r.P > 1.5 ? `${c.label}: çip ${r.P.toFixed(1)} W ısı üretiyor; gerçek modülde ısıl sınır şarj akımını düşürür (simülatörde akım sabit kalır), yüzey çok ısınır.` : null),
  },
  {
    type: 'vibmotor',
    name: 'Titreşim motoru',
    prefix: 'VM',
    category: 'Çıkış',
    desc: 'Telefonlardaki para tipi titreşim motoru (3 V, ~70 mA). Pinden doğrudan değil, transistörle sür.',
    terminals: twoTerm(0.5, ['+', '−']),
    defaults: () => ({}),
    stamp(ctx, c, st, e) {
      ctx.g(e.nodes[0], e.nodes[1], 1 / 40);
    },
    current: (c, st, S) => (S.v(0) - S.v(1)) / 40,
  },
  {
    type: 'fan',
    name: 'Fan (12 V)',
    prefix: 'FAN',
    category: 'Çıkış',
    desc: 'Fırçasız DC soğutma fanı (12 V, ~0,15 A). Hız gerilimle artar; PWM ile transistör/MOSFET üzerinden kontrol edilir.',
    terminals: twoTerm(1, ['+', '−']),
    defaults: () => ({}),
    stamp(ctx, c, st, e) {
      const [a, b] = e.nodes;
      // fırçasız fan: ~4 V altında dönmez, üstünde ~80 Ω gibi
      stampNumeric(ctx, [a, b], (v) => {
        const u = v[0] - v[1];
        const i = fanAmps(u);
        return [i, -i];
      });
    },
    nonlinear: true,
    report(c, st, S) {
      const u = S.v(0) - S.v(1);
      const i = fanAmps(u);
      return {
        V: u,
        I: i,
        P: Math.abs(u * i),
        speed: clamp((u - 3.5) / 8.5, 0, 1.2),
      };
    },
  },
  {
    type: 'solenoid',
    name: 'Solenoid kilit (12 V)',
    prefix: 'SOL',
    category: 'Çıkış',
    desc: 'Elektromıknatıs pistonu çeker (kapı kilidi, valf). 12 V’ta ~0,4 A. Bobin olduğu için kapanırken gerilim sıçraması yapar: mutlaka ters paralel diyot koy.',
    terminals: twoTerm(1, ['+', '−']),
    defaults: () => ({}),
    stamp(ctx, c, st, e) {
      ctx.g(e.nodes[0], e.nodes[1], 1 / 30);
    },
    current: (c, st, S) => (S.v(0) - S.v(1)) / 30,
  },
  {
    type: 'mosfetmod',
    name: 'MOSFET sürücü modülü (IRF520)',
    prefix: 'MF',
    category: 'Modüller',
    desc: 'Arduino PWM pininden 24 V’a kadar yükleri (LED şerit, motor, fan) sürer. SIG HIGH → V− ucu toprağa bağlanır. VIN/GND’ye güç kaynağı, V+/V− ye yük.',
    terminals: [...row(['SIG', 'VCC', 'GND'], 1.5, -0.5), ...row(['VIN', 'GNDP', 'V+', 'V−'], -1.5, -0.75)],
    dynamic: true,
    defaults: () => ({}),
    initState: () => ({ in: { level: null, duty: null } }),
    tick(c, st, sim) {
      st.in = inputOf(sim, c, 0, 5);
    },
    stamp(ctx, c, st, e) {
      const [sig, vcc, gnd, vin, gndp, vp, vm] = e.nodes;
      ctx.g(gnd, gndp, 1 / 0.01);
      ctx.g(vin, vp, 1 / 0.01);
      ctx.g(sig, gnd, 1 / 10000); // kapı direnci
      void vcc;
      const d = phaseLevel(ctx, st.in || {}, 0);
      // IRF520 5 V kapıda tam açılmaz: ~0,25 Ω (mantık seviyeli değil)
      if (d > 0) ctx.g(vm, gndp, d / 0.25);
    },
    report(c, st, S) {
      return { V: S.v(5) - S.v(6), I: 0, P: 0 };
    },
  },
];

// ---------------------------------------------------------------- ekran ve arayüz

const TL_COLORS = ['red', 'yellow', 'green'];

const DISPLAY_UI = [
  {
    type: 'trafficmod',
    name: 'Trafik ışığı modülü',
    prefix: 'TL',
    category: 'Çıkış',
    desc: 'Kırmızı, sarı, yeşil LED; dirençleri kartın üzerinde. R, Y, G uçlarını doğrudan Arduino pinlerine, GND’yi toprağa bağla.',
    terminals: row(['R', 'Y', 'G', 'GND'], 0, -0.75),
    internalNodes: () => 3,
    defaults: () => ({}),
    stamp(ctx, c, st, e) {
      const g = e.nodes[3];
      for (let k = 0; k < 3; k++) {
        ctx.g(e.nodes[k], e.internal[k], 1 / 220);
        stampDiode(ctx, e.internal[k], g, st, `d${k}`, ledParams(TL_COLORS[k]));
      }
    },
    report(c, st, S) {
      const I = [0, 1, 2].map((k) => Math.max(0, (S.v(k) - S.int(k)) / 220));
      return {
        V: Math.max(...[0, 1, 2].map((k) => S.v(k) - S.v(3))),
        I: I.reduce((a, b) => a + b, 0),
        P: 0,
        lights: I.map((i) => clamp(i / 0.012, 0, 1.4)),
      };
    },
  },
  {
    type: 'rgbstrip',
    name: 'RGB LED şerit (12 V)',
    prefix: 'LS',
    category: 'Çıkış',
    desc: 'Ortak anotlu analog RGB şerit: +12V ucuna besleme, R/G/B uçları MOSFET’lerle toprağa çekilince o renk yanar. PWM ile renk karışımı yapılır. Her 3 LED’lik bölüm ~20 mA/renk çeker.',
    terminals: row(['+12V', 'G', 'R', 'B'], 0, -0.75),
    internalNodes: () => 3,
    nonlinear: true,
    defaults: () => ({ segments: 5 }),
    schema: [
      {
        key: 'segments',
        label: 'Uzunluk',
        kind: 'select',
        options: [
          [3, '3 bölüm (15 cm)'],
          [5, '5 bölüm (25 cm)'],
          [10, '10 bölüm (50 cm)'],
        ],
        rebuild: true,
      },
    ],
    stamp(ctx, c, st, e) {
      const [vp, g, r, b] = e.nodes;
      const n = c.props.segments;
      const ch = [r, g, b];
      ['red', 'green', 'blue'].forEach((col, k) => {
        const vf = 3 * LED_COLORS[col].vf;
        const p = stripParams(vf, n);
        ctx.g(vp, e.internal[k], n / 150);
        stampDiode(ctx, e.internal[k], ch[k], st, `s${k}`, p);
      });
    },
    report(c, st, S) {
      const n = c.props.segments;
      const I = [2, 1, 3].map((t, k) => Math.max(0, ((S.v(0) - S.int(k)) * n) / 150));
      const tot = I.reduce((a, b) => a + b, 0);
      return {
        V: S.v(0) - Math.min(S.v(1), S.v(2), S.v(3)),
        I: tot,
        P: tot * Math.max(0, S.v(0) - Math.min(S.v(1), S.v(2), S.v(3))),
        rgb: I.map((i) => clamp(i / (0.02 * n), 0, 1.3)),
      };
    },
  },
  {
    type: 'sevseg4',
    name: '4 haneli 7 segment gösterge',
    prefix: 'DSP',
    category: 'Çıkış',
    desc: 'Ortak katotlu, çoklamalı (multiplex) 4 hane: a–g ve dp segment uçları tüm hanelerde ortaktır, D1–D4 hangi hanenin yanacağını seçer. Haneleri sırayla çok hızlı yakınca göz hepsini aynı anda görür. Segmentlere 1 kΩ direnç koy: bir hane pini 8 segmentin akımını birden taşır (220 Ω ile ~50 mA, Uno pin sınırı 40 mA).',
    terminals: dip(['e', 'd', 'dp', 'c', 'g', 'D4', 'b', 'D3', 'D2', 'f', 'a', 'D1'], 1.5),
    dynamic: true,
    nonlinear: true,
    defaults: () => ({ color: 'red' }),
    schema: [
      {
        key: 'color',
        label: 'Renk',
        kind: 'select',
        options: [
          ['red', 'Kırmızı'],
          ['green', 'Yeşil'],
          ['blue', 'Mavi'],
        ],
        rebuild: true,
      },
    ],
    initState: () => ({
      acc: new Float64Array(32),
      win: 0,
      lit: new Array(32).fill(0),
    }),
    stamp(ctx, c, st, e) {
      const p = ledParams(c.props.color);
      for (let d = 0; d < 4; d++) for (let s = 0; s < 8; s++) stampDiode(ctx, e.nodes[SEG_T[s]], e.nodes[DIG_T[d]], st, `x${d}${s}`, p);
    },
    tick(c, st, sim, t) {
      // görüntü kalıcılığı: 20 ms pencere boyunca her segmentin ortalama akımı
      const r = sim.result?.comp.get(c.id);
      const dt = Math.max(0, t - (st.lastT ?? t));
      st.lastT = t;
      if (!r?.inst) return;
      for (let i = 0; i < 32; i++) st.acc[i] += r.inst[i] * dt;
      st.win += dt;
      if (st.win >= 0.02) {
        for (let i = 0; i < 32; i++) st.lit[i] = clamp(st.acc[i] / st.win / 0.0025, 0, 1.4);
        st.acc.fill(0);
        st.win = 0;
      }
    },
    report(c, st, S) {
      const p = ledParams(c.props.color);
      const inst = new Array(32);
      let tot = 0;
      for (let d = 0; d < 4; d++)
        for (let s = 0; s < 8; s++) {
          const i = Math.max(0, diodeIV(S.v(SEG_T[s]) - S.v(DIG_T[d]), p).I);
          inst[d * 8 + s] = i;
          tot += i;
        }
      return { V: 0, I: tot, P: 0, inst, lit: st.lit ? [...st.lit] : [] };
    },
  },
];
// segment ve hane uçlarının terminal sırası (dip() sırası: e d dp c g D4 b D3 D2 f a D1)
const SEG_NAMES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp'];
const DIP_NAMES = ['e', 'd', 'dp', 'c', 'g', 'D4', 'b', 'D3', 'D2', 'f', 'a', 'D1'];
const SEG_T = SEG_NAMES.map((n) => DIP_NAMES.indexOf(n));
const DIG_T = ['D1', 'D2', 'D3', 'D4'].map((n) => DIP_NAMES.indexOf(n));
export const SEVSEG4 = { SEG_NAMES, SEG_T, DIG_T };

const stripCache = new Map();
function stripParams(vf, n) {
  const k = `${vf}|${n}`;
  if (!stripCache.has(k)) {
    const base = diodeParams({ vf, ifwd: 0.02, n: 6 });
    stripCache.set(k, { ...base, Is: base.Is * n, vcrit: base.vcrit });
  }
  return stripCache.get(k);
}

// sürgülü potansiyometre: döner potla aynı elektrik modeli, farklı gövde ve bacak aralığı
const POT = BASIC.find((p) => p.type === 'potentiometer');
DISPLAY_UI.push({
  ...POT,
  type: 'slidepot',
  name: 'Sürgülü potansiyometre',
  prefix: 'SP',
  category: 'Giriş',
  desc: 'Doğrusal (kaydırmalı) potansiyometre: sürgü bir uçtan diğerine kaydıkça orta uç gerilimi doğrusal değişir. Ses masalarındaki fader gibi.',
  terminals: [
    { x: -2, z: 0, name: '1' },
    { x: -1.5, z: 0, name: 'Orta' },
    { x: 2, z: 0, name: '3' },
  ],
  defaults: () => ({ resistance: 10000, position: 50 }),
  schema: POT.schema.filter((f) => f.key !== 'style'),
});

export const PARTS = [...SENSORS, ...MOTOR_POWER, ...DISPLAY_UI];
