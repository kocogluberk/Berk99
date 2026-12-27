// Mikrodenetleyici kartlarının pin haritaları ve elektriksel özellikleri.
// Konumlar 0,5 birimlik (2,54 mm) breadboard aralığındadır.

const row = (names, z, x0, kindOf) => names.map((n, i) => ({ ...kindOf(n), name: n, x: x0 + i * 0.5, z }));

// ---------------------------------------------------------------- Arduino (ATmega328P)

function avrPin(n) {
  if (n === 'GND') return { kind: 'gnd' };
  if (n === '5V') return { kind: '5v' };
  if (n === '3V3' || n === '3.3V') return { kind: '3v3' };
  if (n === 'VIN') return { kind: 'vin' };
  if (['AREF', 'IOREF', 'RESET', 'RST', 'NC'].includes(n)) return { kind: 'nc' };
  if (n === 'SDA') return { kind: 'gpio', gpio: 18 };
  if (n === 'SCL') return { kind: 'gpio', gpio: 19 };
  let m = /^A(\d)$/.exec(n);
  if (m) {
    const a = Number(m[1]);
    return a <= 5 ? { kind: 'gpio', gpio: 14 + a, analog: a } : { kind: 'gpio', gpio: 14 + a, analog: a, analogOnly: true };
  }
  m = /^(?:D|RX|TX)?(\d+)$/.exec(n.replace(/^RX0$/, '0').replace(/^TX1$/, '1'));
  if (m) {
    const g = Number(m[1]);
    return { kind: 'gpio', gpio: g, pwm: [3, 5, 6, 9, 10, 11].includes(g) };
  }
  return { kind: 'nc' };
}

const AVR = {
  family: 'arduino',
  lang: 'c',
  vcc: 5,
  rout: 25,
  maxPinCurrent: 0.04,
  adcBits: 10,
  intBits: 16,
  builtinLed: 13,
  pwmPins: [3, 5, 6, 9, 10, 11],
  i2c: { sda: 18, scl: 19 },
};

export const BOARDS = {
  uno: {
    ...AVR,
    name: 'Arduino Uno',
    prefix: 'UNO',
    desc: 'En yaygın Arduino kartı (ATmega328P, 5 V). 14 dijital pin (6’sı PWM), 6 analog giriş. USB’den beslendiği varsayılır.',
    size: [13.5, 10.5],
    color: 0x00798c,
    pins: [
      ...row(['SCL', 'SDA', 'AREF', 'GND', '13', '12', '11', '10', '9', '8'], -4.5, -3, avrPin),
      ...row(['7', '6', '5', '4', '3', '2', '1', '0'], -4.5, 2.5, avrPin),
      ...row(['NC', 'IOREF', 'RESET', '3V3', '5V', 'GND', 'GND', 'VIN'], 4.5, -1.5, avrPin),
      ...row(['A0', 'A1', 'A2', 'A3', 'A4', 'A5'], 4.5, 3, avrPin),
    ],
  },
  nano: {
    ...AVR,
    name: 'Arduino Nano',
    prefix: 'NANO',
    desc: 'Breadboard’a takılabilen küçük Arduino (ATmega328P, 5 V). Ortadaki boşluğun iki yanına gelecek şekilde tak.',
    size: [8.6, 3.7],
    color: 0x0f5aa8,
    breadboardFriendly: true,
    pins: [
      ...row(['D13', '3V3', 'AREF', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', '5V', 'RST', 'GND', 'VIN'], -1.5, -3.5, avrPin),
      ...row(['D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'GND', 'RST', 'RX0', 'TX1'], 1.5, -3.5, avrPin),
    ],
  },
  esp32: {
    family: 'esp32',
    lang: 'c',
    name: 'ESP32 DevKit',
    prefix: 'ESP',
    desc: 'Wi-Fi/Bluetooth’lu 3,3 V mikrodenetleyici. Arduino koduyla programlanır. GPIO 34–39 yalnızca giriştir.',
    size: [9.2, 5.6],
    color: 0x1b1b1f,
    breadboardFriendly: true,
    vcc: 3.3,
    rout: 40,
    maxPinCurrent: 0.04,
    adcBits: 12,
    intBits: 32,
    builtinLed: 2,
    pwmPins: 'all',
    i2c: { sda: 21, scl: 22 },
    pins: [
      ...row(['EN', 'VP', 'VN', 'D34', 'D35', 'D32', 'D33', 'D25', 'D26', 'D27', 'D14', 'D12', 'D13', 'GND', 'VIN'], -2.5, -3.5, espPin),
      ...row(['D23', 'D22', 'TX0', 'RX0', 'D21', 'D19', 'D18', 'D5', 'D17', 'D16', 'D4', 'D2', 'D15', 'GND', '3V3'], 2.5, -3.5, espPin),
    ],
  },
  rpi4: {
    family: 'rpi',
    lang: 'py',
    name: 'Raspberry Pi 4',
    prefix: 'RPI',
    desc: 'Linux çalıştıran tek kartlı bilgisayar. 40 pinli GPIO (3,3 V mantık), Python ile RPi.GPIO veya gpiozero kullanılır. Analog girişi yoktur.',
    size: [16.8, 11],
    color: 0x2f8f3a,
    vcc: 3.3,
    rout: 50,
    maxPinCurrent: 0.016,
    adcBits: 0,
    intBits: 64,
    builtinLed: null,
    pwmPins: 'all',
    i2c: { sda: 2, scl: 3 },
    pins: piHeader(),
  },
  pico: {
    family: 'pico',
    lang: 'py',
    name: 'Raspberry Pi Pico',
    prefix: 'PICO',
    desc: 'RP2040 mikrodenetleyicili küçük kart (3,3 V). MicroPython ile machine.Pin kullanılır. GP26–28 analog giriştir. Kart üstü LED: Pin("LED").',
    size: [10.6, 4.4],
    color: 0x2d8c3c,
    breadboardFriendly: true,
    vcc: 3.3,
    rout: 50,
    maxPinCurrent: 0.012,
    adcBits: 12,
    intBits: 64,
    builtinLed: 25,
    pwmPins: 'all',
    i2c: { sda: 4, scl: 5 },
    pins: [
      ...row(
        ['GP0', 'GP1', 'GND', 'GP2', 'GP3', 'GP4', 'GP5', 'GND', 'GP6', 'GP7', 'GP8', 'GP9', 'GND', 'GP10', 'GP11', 'GP12', 'GP13', 'GND', 'GP14', 'GP15'],
        -1.5,
        -5,
        picoPin,
      ),
      ...row(
        ['VBUS', 'VSYS', 'GND', '3V3_EN', '3V3', 'ADC_VREF', 'GP28', 'GND', 'GP27', 'GP26', 'RUN', 'GP22', 'GND', 'GP21', 'GP20', 'GP19', 'GP18', 'GND', 'GP17', 'GP16'],
        2,
        -5,
        picoPin,
      ),
    ],
  },
};

function espPin(n) {
  if (n === 'GND') return { kind: 'gnd' };
  if (n === '3V3') return { kind: '3v3' };
  if (n === 'VIN') return { kind: 'vin' };
  if (n === 'EN') return { kind: 'nc' };
  const map = { VP: 36, VN: 39, TX0: 1, RX0: 3 };
  const g = map[n] ?? Number(n.replace(/^D/, ''));
  const adc = [32, 33, 34, 35, 36, 39, 25, 26, 27, 14, 12, 13, 15, 2, 4];
  return { kind: 'gpio', gpio: g, analog: adc.includes(g) ? g : undefined, inputOnly: g >= 34 };
}

function picoPin(n) {
  if (n === 'GND') return { kind: 'gnd' };
  if (n === '3V3') return { kind: '3v3' };
  if (n === 'VBUS') return { kind: '5v' };
  if (n === 'VSYS') return { kind: 'vsys' };
  const m = /^GP(\d+)$/.exec(n);
  if (m) {
    const g = Number(m[1]);
    return { kind: 'gpio', gpio: g, analog: g >= 26 ? g - 26 : undefined };
  }
  return { kind: 'nc' };
}

function piHeader() {
  const P = {
    1: '3V3', 2: '5V', 3: 'GPIO2', 4: '5V', 5: 'GPIO3', 6: 'GND', 7: 'GPIO4', 8: 'GPIO14', 9: 'GND', 10: 'GPIO15',
    11: 'GPIO17', 12: 'GPIO18', 13: 'GPIO27', 14: 'GND', 15: 'GPIO22', 16: 'GPIO23', 17: '3V3', 18: 'GPIO24', 19: 'GPIO10', 20: 'GND',
    21: 'GPIO9', 22: 'GPIO25', 23: 'GPIO11', 24: 'GPIO8', 25: 'GND', 26: 'GPIO7', 27: 'GPIO0', 28: 'GPIO1', 29: 'GPIO5', 30: 'GND',
    31: 'GPIO6', 32: 'GPIO12', 33: 'GPIO13', 34: 'GND', 35: 'GPIO19', 36: 'GPIO16', 37: 'GPIO26', 38: 'GPIO20', 39: 'GND', 40: 'GPIO21',
  };
  const pins = [];
  for (let k = 1; k <= 40; k++) {
    const n = P[k];
    const idx = Math.floor((k - 1) / 2);
    const base = { name: n, x: -5 + idx * 0.5, z: k % 2 === 1 ? -4.5 : -5, physical: k };
    if (n === 'GND') pins.push({ ...base, kind: 'gnd' });
    else if (n === '3V3') pins.push({ ...base, kind: '3v3' });
    else if (n === '5V') pins.push({ ...base, kind: '5v' });
    else pins.push({ ...base, kind: 'gpio', gpio: Number(n.slice(4)) });
  }
  return pins;
}

/** 3,3 V mantıklı kart mı? (5 V'luk sinyale dayanmaz) */
export const isLowVolt = (spec) => spec.vcc < 4;
/** Pinin dayandığı en yüksek gerilim: mutlak sınır VDD + 0,3 V */
export const pinLimit = (spec) => spec.vcc + 0.3;

/** Bir kartın GPIO numarası → terminal indeksi (aynı GPIO'nun ilk terminali). */
export function gpioTerminals(spec) {
  const m = new Map();
  spec.pins.forEach((p, t) => {
    if (p.kind === 'gpio' && !m.has(p.gpio)) m.set(p.gpio, t);
  });
  return m;
}

/** Raspberry Pi fiziksel pin (BOARD) → BCM GPIO numarası. */
export function piPhysicalToBcm(spec, physical) {
  const p = spec.pins.find((q) => q.physical === physical);
  return p && p.kind === 'gpio' ? p.gpio : null;
}
