// Sensör ve modüller: servo, LCD (I2C), HC-SR04, DHT11/22, PIR, NeoPixel, joystick, step motor, toprak nemi.
import { clamp } from './util.js';

const row = (names, x0 = null) => {
  const start = x0 ?? -Math.floor(names.length / 2) * 0.5;
  return names.map((name, i) => ({ x: start + i * 0.5, z: 0, name }));
};

function power(S, vccT, gndT) {
  if (S.floating(vccT) || S.floating(gndT)) return 0;
  return S.v(vccT) - S.v(gndT);
}

function snapI(I) {
  return Math.abs(I) < 1e-9 ? 0 : I;
}

/** Yük akımını VCC–GND arasında direnç olarak modeller. */
function load(ctx, vcc, gnd, amps, volts = 5) {
  if (amps > 0) ctx.g(vcc, gnd, amps / volts);
}

/** Bir ağa bağlı kartın I2C hattı (SDA/SCL) ile eşleşiyor mu? */
export function i2cBoard(sim, comp, sdaT, sclT) {
  const sda = sim.boardPinsOnNet(sim.netOfTerm(comp, sdaT));
  const scl = sim.boardPinsOnNet(sim.netOfTerm(comp, sclT));
  for (const a of sda) {
    const pins = a.st?.i2cPins || a.spec.i2c;
    if (!pins || a.g !== pins.sda) continue;
    if (scl.some((b) => b.board.id === a.board.id && b.g === pins.scl)) return a;
  }
  return null;
}

/** Sinyal pinine bağlı kart pin durumları. */
function drivers(sim, comp, t) {
  return sim.boardPinsOnNet(sim.netOfTerm(comp, t));
}

export const PARTS = [
  {
    type: 'servo',
    name: 'Servo motor (SG90)',
    prefix: 'SV',
    category: 'Modüller',
    desc: '0–180° arası istenen açıya döner. Kahverengi GND, kırmızı 5V, turuncu sinyal. Arduino Servo kütüphanesi, gpiozero Servo veya 50 Hz PWM ile sürülür.',
    terminals: row(['GND', '5V', 'SİNYAL']),
    dynamic: true,
    defaults: () => ({}),
    initState: () => ({ angle: 90, target: 90, pw: 0 }),
    tick(c, st, sim, t) {
      const dt = Math.max(0, t - (st.t ?? t));
      st.t = t;
      for (const d of drivers(sim, c, 2)) {
        const ps = d.ps;
        if (!ps || ps.mode !== 'out') continue;
        if (ps.servo != null) st.target = ps.servo;
        else if (ps.duty != null && ps.freq >= 40 && ps.freq <= 60) {
          const pulse = ps.duty / ps.freq;
          st.target = clamp(((pulse - 0.0005) / 0.002) * 180, 0, 180);
        }
      }
      if (st.pw < 4) {
        st.moving = false;
        return;
      }
      const step = 600 * dt; // °/s
      const diff = st.target - st.angle;
      st.moving = Math.abs(diff) > 0.5;
      st.angle += clamp(diff, -step, step);
    },
    stamp(ctx, c, st, e) {
      load(ctx, e.nodes[1], e.nodes[0], st.moving ? 0.16 : 0.008);
      ctx.g(e.nodes[2], e.nodes[0], 1e-5);
    },
    report(c, st, S) {
      const pw = power(S, 1, 0);
      st.pw = pw;
      const I = pw > 0 ? (st.moving ? 0.16 : 0.008) * (pw / 5) : 0;
      return { V: pw, I: snapI(I), P: pw * I, angle: st.angle, target: st.target };
    },
    warn: (c, st, r) => (r.V > 0.5 && r.V < 4 ? `${c.label}: besleme ${r.V.toFixed(1)} V — servo en az 4,8 V ister.` : null),
  },
  {
    type: 'lcd',
    name: 'LCD ekran 16x2 (I2C)',
    prefix: 'LCD',
    category: 'Modüller',
    desc: 'Arkasında I2C dönüştürücü olan 2 satır × 16 karakter ekran (adres 0x27). SDA/SCL kartın I2C pinlerine bağlanır: Uno A4/A5, ESP32 21/22, Raspberry Pi GPIO2/3.',
    terminals: row(['GND', 'VCC', 'SDA', 'SCL'], -1),
    dynamic: true,
    prunable: true,
    defaults: () => ({ addr: 0x27, cols: 16 }),
    schema: [
      { key: 'addr', label: 'I2C adresi', kind: 'select', options: [[0x27, '0x27'], [0x3f, '0x3F']] },
      { key: 'cols', label: 'Boyut', kind: 'select', options: [[16, '16x2'], [20, '20x4']] },
    ],
    initState: () => ({ rows: [], bl: false, pw: 0, linked: false }),
    tick(c, st, sim) {
      const b = i2cBoard(sim, c, 2, 3);
      st.linked = !!b;
      const dev = b?.st?.lcd?.get(c.props.addr);
      if (dev && st.pw >= 3) {
        st.rows = dev.rows.slice();
        st.bl = dev.bl;
      } else {
        st.rows = [];
        st.bl = st.pw >= 3;
      }
    },
    stamp(ctx, c, st, e) {
      load(ctx, e.nodes[1], e.nodes[0], st.bl ? 0.025 : 0.002);
    },
    report(c, st, S) {
      const pw = power(S, 1, 0);
      st.pw = pw;
      return { V: pw, I: pw > 0 ? (st.bl ? 0.025 : 0.002) : 0, P: 0, rows: st.rows, bl: st.bl && pw >= 3 };
    },
    warn: (c, st, r) =>
      r.V >= 3 && !st.linked ? `${c.label}: SDA/SCL bir kartın I2C pinlerine bağlı değil (Uno: A4/A5).` : null,
  },
  {
    type: 'hcsr04',
    name: 'Mesafe sensörü (HC-SR04)',
    prefix: 'US',
    category: 'Modüller',
    desc: 'Ultrasonik mesafe sensörü (2–400 cm). TRIG’e 10 µs darbe gönderilir, ECHO darbesinin süresi mesafeyi verir: cm = µs / 58. Arduino’da pulseIn(), gpiozero’da DistanceSensor.',
    terminals: row(['VCC', 'TRIG', 'ECHO', 'GND'], -1),
    prunable: true,
    defaults: () => ({ distance: 50 }),
    schema: [{ key: 'distance', label: 'Engel mesafesi', kind: 'range', unit: 'cm', min: 2, max: 400, step: 1 }],
    stamp(ctx, c, st, e) {
      load(ctx, e.nodes[0], e.nodes[3], 0.015);
    },
    report(c, st, S) {
      const pw = power(S, 0, 3);
      return { V: pw, I: pw > 0 ? 0.015 : 0, P: 0, distance: c.props.distance };
    },
  },
  {
    type: 'dht11',
    name: 'Sıcaklık/nem sensörü (DHT11)',
    prefix: 'DHT',
    category: 'Modüller',
    desc: 'Dijital sıcaklık ve bağıl nem sensörü. DATA pini bir dijital pine bağlanır (10 kΩ pull-up modülde vardır). Arduino DHT kütüphanesi veya MicroPython dht modülü ile okunur.',
    terminals: row(['VCC', 'DATA', 'GND']),
    prunable: true,
    defaults: () => ({ model: 'DHT11', temperature: 24, humidity: 45 }),
    schema: [
      { key: 'model', label: 'Model', kind: 'select', options: [['DHT11', 'DHT11 (mavi)'], ['DHT22', 'DHT22 (beyaz, hassas)']] },
      { key: 'temperature', label: 'Sıcaklık', kind: 'range', unit: '°C', min: -10, max: 50, step: 1 },
      { key: 'humidity', label: 'Nem', kind: 'range', unit: '%', min: 5, max: 95, step: 1 },
    ],
    stamp(ctx, c, st, e) {
      load(ctx, e.nodes[0], e.nodes[2], 0.001);
    },
    report(c, st, S) {
      const pw = power(S, 0, 2);
      return { V: pw, I: pw > 0 ? 0.001 : 0, P: 0 };
    },
  },
  {
    type: 'pir',
    name: 'Hareket sensörü (PIR)',
    prefix: 'PIR',
    category: 'Modüller',
    desc: 'HC-SR501 kızılötesi hareket sensörü. Hareket algılayınca OUT pini birkaç saniye HIGH (3,3 V) olur. Sahnede elini önünden geçirmek için “Hareket var” kutusunu işaretle.',
    terminals: row(['VCC', 'OUT', 'GND']),
    dynamic: true,
    defaults: () => ({ motion: false, hold: 2 }),
    schema: [
      { key: 'motion', label: 'Hareket var', kind: 'toggle', on: '🚶 Hareket var (durdur)', off: '🚶 Hareket oluştur' },
      { key: 'hold', label: 'Tutma süresi', kind: 'range', unit: 's', min: 0.5, max: 10, step: 0.5 },
    ],
    initState: () => ({ until: -1, out: 0, pw: 0 }),
    tick(c, st, sim, t) {
      if (c.props.motion) st.until = t + c.props.hold;
      st.out = st.pw >= 4.5 && t < st.until ? 1 : 0;
    },
    stamp(ctx, c, st, e) {
      const [vcc, out, gnd] = e.nodes;
      load(ctx, vcc, gnd, 0.00005);
      // 3,3 V çıkış: Norton eşdeğeri
      if (st.out) {
        ctx.g(out, gnd, 1 / 100);
        ctx.i(gnd, out, 3.3 / 100);
      } else ctx.g(out, gnd, 1 / 100);
    },
    report(c, st, S) {
      const pw = power(S, 0, 2);
      st.pw = pw;
      return { V: pw, I: 0, P: 0, out: st.out };
    },
  },
  {
    type: 'neopixel',
    name: 'NeoPixel RGB LED şerit',
    prefix: 'NP',
    category: 'Modüller',
    desc: 'Adreslenebilir RGB LED’ler (WS2812). Tek veri pini ile her LED’in rengi ayrı ayarlanır. Adafruit_NeoPixel veya MicroPython neopixel ile sürülür. LED başına en çok 60 mA çeker!',
    terminals: row(['5V', 'DIN', 'GND']),
    dynamic: true,
    prunable: true,
    defaults: () => ({ count: 8, shape: 'strip' }),
    schema: [
      { key: 'count', label: 'LED sayısı', kind: 'select', options: [[8, '8'], [12, '12'], [16, '16'], [24, '24']] },
      { key: 'shape', label: 'Biçim', kind: 'select', options: [['strip', 'Şerit'], ['ring', 'Halka']] },
    ],
    initState: () => ({ colors: [], pw: 0 }),
    tick(c, st, sim) {
      let cols = null;
      for (const d of drivers(sim, c, 1)) {
        const buf = d.st?.neo?.get(d.g);
        if (buf) cols = buf;
      }
      st.colors = st.pw >= 3.5 && cols ? cols.slice(0, c.props.count) : [];
    },
    stamp(ctx, c, st, e) {
      let I = 0.0005 * c.props.count;
      for (const [r, g, b] of st.colors) I += ((r + g + b) / 765) * 0.06;
      st.I = I;
      load(ctx, e.nodes[0], e.nodes[2], I);
    },
    report(c, st, S) {
      const pw = power(S, 0, 2);
      st.pw = pw;
      const I = pw > 0 ? st.I || 0 : 0;
      return { V: pw, I: snapI(I), P: pw * I, colors: st.colors };
    },
    warn: (c, st, r) => (r.I > 0.5 ? `${c.label} ${r.I.toFixed(2)} A çekiyor — USB/kart 5V pini için fazla, harici 5 V besleme kullan.` : null),
  },
  {
    type: 'joystick',
    name: 'Joystick modülü',
    prefix: 'JOY',
    category: 'Modüller',
    desc: 'İki eksenli analog kol (VRx, VRy: 0–5 V) ve basılınca GND’ye çeken buton (SW, INPUT_PULLUP ile kullan).',
    terminals: row(['GND', '5V', 'VRx', 'VRy', 'SW'], -1),
    defaults: () => ({ x: 50, y: 50, pressed: false }),
    schema: [
      { key: 'x', label: 'X ekseni', kind: 'range', unit: '%', min: 0, max: 100, step: 1 },
      { key: 'y', label: 'Y ekseni', kind: 'range', unit: '%', min: 0, max: 100, step: 1 },
      { kind: 'action', label: 'Kola bas (SW)', action: 'press' },
    ],
    stamp(ctx, c, st, e) {
      const [gnd, v5, vx, vy, sw] = e.nodes;
      for (const [w, pos] of [
        [vx, c.props.x],
        [vy, c.props.y],
      ]) {
        const p = clamp(pos / 100, 0, 1);
        ctx.g(gnd, w, 1 / Math.max(p * 10000, 1));
        ctx.g(w, v5, 1 / Math.max((1 - p) * 10000, 1));
      }
      if (c.props.pressed) ctx.g(sw, gnd, 1000);
    },
    report(c, st, S) {
      const pw = power(S, 1, 0);
      return { V: pw, I: pw > 0 ? (2 * pw) / 10000 : 0, P: 0, vx: S.v(2) - S.v(0), vy: S.v(3) - S.v(0) };
    },
  },
  {
    type: 'stepper',
    name: 'Step motor (28BYJ-48 + ULN2003)',
    prefix: 'STP',
    category: 'Modüller',
    desc: 'Adım adım dönen motor ve sürücü kartı. IN1–IN4 sırayla tetiklenince döner (2048 adım = 1 tur). Arduino Stepper kütüphanesiyle: Stepper motor(2048, IN1, IN3, IN2, IN4).',
    terminals: row(['IN1', 'IN2', 'IN3', 'IN4', '+5V', 'GND'], -1.5),
    dynamic: true,
    defaults: () => ({}),
    initState: () => ({ steps: 0, phase: null, pw: 0, active: 0 }),
    edgeInputs: () => [0, 1, 2, 3],
    onEdge(c, st, t, level, sim, time) {
      stepUpdate(c, st, sim, time ?? sim.time);
    },
    tick(c, st, sim) {
      stepUpdate(c, st, sim, sim.time);
    },
    stamp(ctx, c, st, e) {
      const n = e.nodes;
      for (let i = 0; i < 4; i++) ctx.g(n[i], n[5], 1 / 2700);
      load(ctx, n[4], n[5], st.active * 0.08);
    },
    report(c, st, S) {
      const pw = power(S, 4, 5);
      st.pw = pw;
      const I = pw > 0 ? st.active * 0.08 : 0;
      return { V: pw, I, P: pw * I, angle: (st.steps / 4096) * 360, steps: st.steps };
    },
  },
  {
    type: 'soil',
    name: 'Toprak nem sensörü',
    prefix: 'SM',
    category: 'Modüller',
    desc: 'Analog çıkışlı nem sensörü: toprak kuruyken AO ≈ VCC, ıslandıkça gerilim azalır. Bir analog girişe (A0) bağla.',
    terminals: row(['VCC', 'GND', 'AO']),
    defaults: () => ({ moisture: 30 }),
    schema: [{ key: 'moisture', label: 'Nem', kind: 'range', unit: '%', min: 0, max: 100, step: 1 }],
    stamp(ctx, c, st, e) {
      const [vcc, gnd, ao] = e.nodes;
      const p = clamp(c.props.moisture / 100, 0, 1);
      ctx.g(gnd, ao, 1 / Math.max((1 - p) * 10000 + 100, 1));
      ctx.g(ao, vcc, 1 / Math.max(p * 10000 + 100, 1));
    },
    report(c, st, S) {
      return { V: power(S, 0, 1), I: 0, P: 0, ao: S.v(2) - S.v(1) };
    },
  },
];

const HALF = ['1000', '1100', '0100', '0110', '0010', '0011', '0001', '1001'];

const STEP_SETTLE = 2e-4; // s: pinler art arda yazılırken oluşan ara desenler (µs) rotoru oynatmaz

function stepUpdate(c, st, sim, now) {
  const net = sim.net;
  if (!net) return;
  const e = net.compNodes.get(c.id);
  if (!e) return;
  const bits = [0, 1, 2, 3].map((i) => sim.nodeLevel(e.nodes[i], 5) ?? 0);
  st.active = bits.reduce((a, b) => a + b, 0);
  st.bits = bits;
  const key = bits.join('');
  const prev = st.pat;
  if (!prev || prev.key !== key) st.pat = { key, t: now };
  // Yalnız yeterince süren desen adım sayılır (kenar geldiğinde bir önceki, tikte şimdiki desen)
  if (st.pw < 4 || !prev || now - prev.t < STEP_SETTLE) return;
  const idx = HALF.indexOf(prev.key);
  if (idx < 0) return;
  if (st.phase != null) {
    const d = (idx - st.phase + 8) % 8;
    if (d >= 1 && d <= 3) st.steps += d;
    else if (d >= 5) st.steps -= 8 - d;
  }
  st.phase = idx;
}
