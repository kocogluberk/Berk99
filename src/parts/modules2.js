// v4 modülleri: OLED, 4x4 tuş takımı, döner enkoder, IR alıcı, TM1637, MAX7219, MPU6050, HC-05.
import { i2cLink } from './i2c.js';

const row = (names, x0 = null) => {
  const start = x0 ?? -Math.floor(names.length / 2) * 0.5;
  return names.map((name, i) => ({ x: start + i * 0.5, z: 0, name }));
};

function power(S, vccT, gndT) {
  if (S.floating(vccT) || S.floating(gndT)) return 0;
  return S.v(vccT) - S.v(gndT);
}

function load(ctx, vcc, gnd, amps, volts = 5) {
  if (amps > 0) ctx.g(vcc, gnd, amps / volts);
}

/** Modülün t numaralı ucuna bağlı kart pinleri. */
function drivers(sim, comp, t) {
  return sim.boardPinsOnNet(sim.netOfTerm(comp, t));
}

/** Kart durumundaki bir haritadan (ör. st.tm1637) bu modülün pinine ait kaydı bulur. */
function boardData(sim, comp, t, key) {
  for (const d of drivers(sim, comp, t)) {
    const v = d.st?.[key]?.get(d.g);
    if (v) return v;
  }
  return null;
}

export const NEC_KEYS = [
  ['CH−', 0x45], ['CH', 0x46], ['CH+', 0x47],
  ['⏮', 0x44], ['⏭', 0x40], ['⏯', 0x43],
  ['−', 0x07], ['+', 0x15], ['EQ', 0x09],
  ['0', 0x16], ['100+', 0x19], ['200+', 0x0d],
  ['1', 0x0c], ['2', 0x18], ['3', 0x5e],
  ['4', 0x08], ['5', 0x1c], ['6', 0x5a],
  ['7', 0x42], ['8', 0x52], ['9', 0x4a],
];

export const KEYPAD_KEYS = ['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D'];

export const PARTS = [
  {
    type: 'oled',
    name: 'OLED ekran 128×64 (SSD1306)',
    prefix: 'OLED',
    category: 'Modüller',
    desc: '0,96" grafik ekran (I2C, adres 0x3C). Yazı, çizgi, daire, dikdörtgen çizilebilir. Adafruit_SSD1306 veya MicroPython ssd1306 ile kullanılır.',
    terminals: row(['GND', 'VCC', 'SCL', 'SDA'], -1),
    dynamic: true,
    prunable: true,
    defaults: () => ({ addr: 0x3c }),
    schema: [{ key: 'addr', label: 'I2C adresi', kind: 'select', options: [[0x3c, '0x3C'], [0x3d, '0x3D']] }],
    initState: () => ({ ops: [], on: false, pw: 0 }),
    tick(c, st, sim) {
      const b = i2cLink(sim, c, 3, 2);
      st.linked = !!b;
      // çoklayıcı (TCA9548A) arkasındaki ekranın kendi belleği var: aynı adresli ekranlar farklı içerik gösterir
      const dev = b?.mux ? b.st?.oledAt?.get(c.id) : b?.st?.oled?.get(c.props.addr);
      st.ops = dev && st.pw >= 3 ? dev.shown : [];
      st.invert = !!dev?.invert;
      st.on = st.pw >= 3 && !!dev;
    },
    stamp(ctx, c, st, e) {
      load(ctx, e.nodes[1], e.nodes[0], 0.02);
    },
    report(c, st, S) {
      const pw = power(S, 1, 0);
      st.pw = pw;
      return { V: pw, I: pw > 0 ? 0.02 : 0, P: 0, ops: st.ops, on: st.on, invert: st.invert };
    },
    warn: (c, st, r) => (r.V >= 3 && !st.linked ? `${c.label}: SDA/SCL bir kartın I2C pinlerine bağlı değil (Uno: A4/A5).` : null),
  },
  {
    type: 'keypad',
    name: 'Tuş takımı 4×4',
    prefix: 'KP',
    category: 'Modüller',
    desc: '16 tuşlu membran tuş takımı: 4 satır (R1–R4) ve 4 sütun (C1–C4) pini. Keypad kütüphanesiyle okunur. Tuşlara panelden bas.',
    terminals: row(['R1', 'R2', 'R3', 'R4', 'C1', 'C2', 'C3', 'C4'], -2),
    prunable: true,
    defaults: () => ({ key: null }),
    initState: () => ({ reported: null }),
  },
  {
    type: 'encoder',
    name: 'Döner enkoder (KY-040)',
    prefix: 'ENC',
    category: 'Modüller',
    desc: 'Sonsuz dönen düğme: CLK ve DT pinleri dönüş yönüne göre sırayla değişir, SW basma butonudur. Kesme (attachInterrupt) veya digitalRead ile okunur.',
    terminals: row(['GND', '+', 'SW', 'DT', 'CLK'], -1),
    dynamic: true,
    defaults: () => ({ pressed: false }),
    schema: [
      { kind: 'action', label: '⟲ Sola çevir', action: 'encLeft' },
      { kind: 'action', label: '⟳ Sağa çevir', action: 'encRight' },
      { kind: 'action', label: 'Düğmeye bas (SW)', action: 'press' },
    ],
    initState: () => ({ clk: 1, dt: 1, queue: [], angle: 0 }),
    turn(c, st, dir) {
      // bir tık: 4 kare dalga adımı (CW: CLK önde)
      const seq = dir > 0 ? [[0, 1], [0, 0], [1, 0], [1, 1]] : [[1, 0], [0, 0], [0, 1], [1, 1]];
      st.queue.push(...seq);
      st.angle += dir * 18;
    },
    tick(c, st, sim, t) {
      if (!st.queue.length) return;
      if (st.next == null || t >= st.next) {
        const [a, b] = st.queue.shift();
        st.clk = a;
        st.dt = b;
        st.next = t + 0.002;
        sim.needSolve = true;
      }
    },
    stamp(ctx, c, st, e) {
      const [gnd, vcc, sw, dt, clk] = e.nodes;
      for (const [n, lv] of [
        [clk, st.clk],
        [dt, st.dt],
      ]) {
        if (lv) ctx.g(n, vcc, 1 / 10000);
        else ctx.g(n, gnd, 1 / 50);
      }
      if (c.props.pressed) ctx.g(sw, gnd, 1 / 50);
      else ctx.g(sw, vcc, 1 / 10000);
    },
    report(c, st, S) {
      return { V: power(S, 1, 0), I: 0, P: 0, angle: st.angle };
    },
  },
  {
    type: 'irrecv',
    name: 'IR alıcı + kumanda',
    prefix: 'IR',
    category: 'Modüller',
    desc: 'Kızılötesi alıcı (VS1838B) ve 21 tuşlu kumanda. Kumanda tuşlarına panelden bas; Arduino IRremote ile IrReceiver.decode() ve decodedIRData.command okunur (NEC kodları).',
    terminals: row(['OUT', 'GND', 'VCC']),
    dynamic: true,
    prunable: true,
    defaults: () => ({}),
    initState: () => ({ queue: [], last: null, flash: 0 }),
    stamp(ctx, c, st, e) {
      load(ctx, e.nodes[2], e.nodes[1], 0.0015);
      ctx.g(e.nodes[0], e.nodes[2], 1 / 20000);
    },
    report(c, st, S) {
      return { V: power(S, 2, 1), I: 0, P: 0, last: st.last };
    },
  },
  {
    type: 'tm1637',
    name: '4 haneli gösterge (TM1637)',
    prefix: 'DISP',
    category: 'Modüller',
    desc: 'İki kablo (CLK, DIO) ile sürülen 4 haneli 7 segment saat göstergesi; ortada iki nokta (:) var. TM1637Display kütüphanesiyle kullanılır.',
    terminals: row(['CLK', 'DIO', 'VCC', 'GND'], -1),
    dynamic: true,
    prunable: true,
    defaults: () => ({ color: 'red' }),
    schema: [{ key: 'color', label: 'Renk', kind: 'select', options: [['red', 'Kırmızı'], ['blue', 'Mavi'], ['green', 'Yeşil'], ['white', 'Beyaz']] }],
    initState: () => ({ segs: [0, 0, 0, 0], bright: 7, pw: 0 }),
    tick(c, st, sim) {
      const d = boardData(sim, c, 0, 'tm1637');
      if (d && st.pw >= 3) {
        st.segs = d.segs.slice();
        st.bright = d.on ? d.bright : -1;
      } else st.segs = [0, 0, 0, 0];
    },
    stamp(ctx, c, st, e) {
      let lit = 0;
      for (const s of st.segs) for (let b = 0; b < 8; b++) lit += (s >> b) & 1;
      load(ctx, e.nodes[2], e.nodes[3], 0.002 + lit * 0.002);
    },
    report(c, st, S) {
      const pw = power(S, 2, 3);
      st.pw = pw;
      let lit = 0;
      for (const s of st.segs) for (let b = 0; b < 8; b++) lit += (s >> b) & 1;
      const I = (Math.max(0, pw) / 5) * (0.002 + lit * 0.002); // stamp ile aynı yük
      return { V: pw, I, P: pw * I, segs: st.segs, bright: st.bright };
    },
  },
  {
    type: 'max7219',
    name: 'LED matris 8×8 (MAX7219)',
    prefix: 'MTX',
    category: 'Modüller',
    desc: '64 kırmızı LED’li nokta matris ve MAX7219 sürücüsü. DIN, CS, CLK ile sürülür; LedControl kütüphanesi (setLed, setRow) ile kullanılır.',
    terminals: row(['VCC', 'GND', 'DIN', 'CS', 'CLK'], -1),
    dynamic: true,
    prunable: true,
    defaults: () => ({}),
    initState: () => ({ rows: [0, 0, 0, 0, 0, 0, 0, 0], pw: 0, on: false }),
    tick(c, st, sim) {
      const d = boardData(sim, c, 2, 'max7219');
      const dev = d?.devs?.[0];
      st.on = !!dev && !dev.shutdown && st.pw >= 3;
      st.rows = st.on ? dev.rows.slice() : [0, 0, 0, 0, 0, 0, 0, 0];
      st.intensity = dev?.intensity ?? 8;
    },
    stamp(ctx, c, st, e) {
      let lit = 0;
      for (const r of st.rows) for (let b = 0; b < 8; b++) lit += (r >> b) & 1;
      load(ctx, e.nodes[0], e.nodes[1], 0.003 + lit * 0.004 * ((st.intensity ?? 8) / 15));
    },
    report(c, st, S) {
      const pw = power(S, 0, 1);
      st.pw = pw;
      let lit = 0;
      for (const r of st.rows) for (let b = 0; b < 8; b++) lit += (r >> b) & 1;
      const I = (Math.max(0, pw) / 5) * (0.003 + lit * 0.004 * ((st.intensity ?? 8) / 15)); // stamp ile aynı yük
      return { V: pw, I, P: pw * I, rows: st.rows, intensity: st.intensity };
    },
  },
  {
    type: 'mpu6050',
    name: 'İvme/jiroskop (MPU6050)',
    prefix: 'IMU',
    category: 'Modüller',
    desc: '3 eksen ivme ve 3 eksen jiroskop sensörü (I2C 0x68). MPU6050_light kütüphanesiyle açı okunur. Eğimi kaydırıcılarla ayarla.',
    terminals: row(['VCC', 'GND', 'SCL', 'SDA'], -1),
    prunable: true,
    defaults: () => ({ tiltX: 0, tiltY: 0, temp: 25 }),
    schema: [
      { key: 'tiltX', label: 'X eğimi', kind: 'range', unit: '°', min: -90, max: 90, step: 1 },
      { key: 'tiltY', label: 'Y eğimi', kind: 'range', unit: '°', min: -90, max: 90, step: 1 },
      { key: 'temp', label: 'Sıcaklık', kind: 'range', unit: '°C', min: -10, max: 60, step: 1 },
    ],
    stamp(ctx, c, st, e) {
      load(ctx, e.nodes[0], e.nodes[1], 0.004);
    },
    report(c, st, S) {
      return { V: power(S, 0, 1), I: 0, P: 0 };
    },
  },
  {
    type: 'hc05',
    name: 'Bluetooth modülü (HC-05)',
    prefix: 'BT',
    category: 'Modüller',
    desc: 'Telefonla seri haberleşme. TXD → kartın RX pinine, RXD → kartın TX pinine (çapraz). Seçince açılan “Telefon” panelinden mesaj gönder; kartın yazdıklarını orada gör.',
    terminals: row(['STATE', 'RXD', 'TXD', 'GND', 'VCC', 'EN'], -1.5),
    dynamic: true,
    prunable: true,
    defaults: () => ({}),
    initState: () => ({ outbox: [], log: [], pw: 0 }),
    tick(c, st, sim) {
      if (!st.outbox.length || st.pw < 3.3) return;
      const text = st.outbox.shift();
      for (const d of drivers(sim, c, 2)) {
        if (!d.st) continue;
        const avrRx = d.spec.family === 'arduino' && d.g === 0;
        if (avrRx) d.st.rx = (d.st.rx || '') + text;
        if (!d.st.uartRx) d.st.uartRx = new Map();
        d.st.uartRx.set(d.g, (d.st.uartRx.get(d.g) || '') + text);
      }
    },
    stamp(ctx, c, st, e) {
      load(ctx, e.nodes[4], e.nodes[3], 0.03);
    },
    report(c, st, S) {
      const pw = power(S, 4, 3);
      st.pw = pw;
      return { V: pw, I: pw > 0 ? 0.03 : 0, P: 0, connected: pw >= 3.3 };
    },
  },
];
