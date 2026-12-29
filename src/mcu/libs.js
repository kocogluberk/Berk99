// Modül kütüphaneleri: Arduino (Servo, LiquidCrystal_I2C, DHT, Adafruit_NeoPixel, Stepper, Wire)
// ve Python (gpiozero, MicroPython dht/neopixel/machine.I2C/i2c_lcd, RPLCD, adafruit_dht).
// Modüller protokol taklidiyle değil, ağ bağlantısıyla bulunur: kartın pini hangi modülün pinine bağlıysa o modül.
import { CodeError } from './lexer.js';
import * as L_R5A from './r5a-libs.js';
import * as L_R5B from './r5b-libs.js';
import * as L_R5C from './r5c-libs.js';
import * as L_R5D from './r5d-libs.js';
import * as L_R5E from './r5e-libs.js';
import * as L_R5F from './r5f-libs.js';
import { gpioTerminals } from './boards.js';
import { i2cLinks, i2cForget, shiftOn, shiftPeers } from '../parts/i2c.js';
import { colorOf } from '../parts/robot.js';
import { pyObj, truthy as pyTruthy } from './pyinterp.js';
import { wifiNet, hostOf, allocIp, DEFAULT_AP, CONNECT_TIME, WL, HTTP } from './wifi.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Kart çalışma zamanına modül arama yardımcıları ekler. */
export function moduleHelpers(rt) {
  const sim = rt.sim;
  const gt = gpioTerminals(rt.spec);
  const netOfGpio = (g) => (sim && rt.comp && gt.has(g) ? sim.netOfTerm(rt.comp, gt.get(g)) : null);
  const powered = (comp, minV) => (sim?.result?.comp.get(comp.id)?.V ?? 0) >= minV;
  const links = (c, sdaT, sclT) => i2cLinks(sim, c, sdaT, sclT).filter((l) => l.board.id === rt.comp.id);
  /** Modüle bu kartın I2C hattından ulaşılıyor mu? (çoklayıcı arkasındaysa kanalı seçiliyken) */
  const reach = (c, sdaT, sclT) => links(c, sdaT, sclT).some((l) => l.open);
  /** `net` ağından seri direnç ya da seviye dönüştürücüyle ulaşılan sinyal ağları (toprak hariç) */
  const signalNets = (net) => {
    const seen = new Set([net]);
    for (const n of seen) {
      for (const c of sim.circuit.components) {
        let next = [];
        if (c.type === 'resistor') {
          const [a, b] = [sim.netOfTerm(c, 0), sim.netOfTerm(c, 1)];
          next = a === n ? [b] : b === n ? [a] : [];
        } else if (c.type === 'levelshift' && shiftOn(sim, c)) next = shiftPeers(sim, c, n);
        for (const m of next) if (m != null && m >= 0) seen.add(m);
      }
    }
    return seen;
  };
  return {
    /** Kart pini g ile aynı ağda, modülün t numaralı terminali olan ilk modül. */
    find(type, t, g, minV = 3) {
      if (!sim) return null;
      const n = netOfGpio(g);
      if (n == null || n < -1) return null;
      for (const c of sim.circuit.components) {
        if (c.type !== type) continue;
        if (sim.netOfTerm(c, t) === n && powered(c, minV)) return c;
      }
      return null;
    },
    /** Kart pini g ile aynı ağda, t numaralı terminali olan bütün beslenen modüller (1-Wire hattı gibi) */
    findAll(type, t, g, minV = 3) {
      if (!sim) return [];
      const n = netOfGpio(g);
      if (n == null || n < -1) return [];
      return sim.circuit.components.filter((c) => c.type === type && sim.netOfTerm(c, t) === n && powered(c, minV));
    },
    /** Modülün terminali, kart pini g ile aynı ağda mı? */
    sameNet(c, t, g) {
      if (!sim) return false;
      const n = netOfGpio(g);
      return n != null && n >= -1 && sim.netOfTerm(c, t) === n;
    },
    /** Modülün SCK / MOSI / MISO uçları kartın donanım SPI pinlerinde mi? */
    spiOk(c, sck, mosi, miso) {
      const p = rt.spec.family === 'esp32' ? [18, 23, 19] : [13, 11, 12];
      return this.sameNet(c, sck, p[0]) && this.sameNet(c, mosi, p[1]) && this.sameNet(c, miso, p[2]);
    },
    i2cReach: (c, sdaT, sclT) => !!sim && reach(c, sdaT, sclT),
    /** Kartın I2C hattından (doğrudan ya da seçili çoklayıcı kanalından) ulaşılan ilk modül */
    i2cFind(type, sdaT, sclT, pred = () => true) {
      if (!sim) return null;
      return sim.circuit.components.find((c) => c.type === type && pred(c) && reach(c, sdaT, sclT) && powered(c, 3)) || null;
    },
    /** Yalnız çoklayıcı arkasındaki modüller; open = true: kanalı şu an seçili olanlar, false: seçili olmayanlar */
    i2cMuxed(type, sdaT, sclT, open, pred = () => true) {
      if (!sim) return [];
      return sim.circuit.components.filter((c) => {
        if (c.type !== type || !pred(c) || !powered(c, 3)) return false;
        const ls = links(c, sdaT, sclT);
        return ls.length > 0 && ls.every((l) => l.mux) && ls.some((l) => l.open) === open;
      });
    },
    /** Ekran bulunamadığında yazılacak ipucu: çoklayıcının arkasında ama kanalı kapalıysa onu söyler */
    i2cHint(type, sdaT, sclT, pred, wiring) {
      return this.i2cMuxed(type, sdaT, sclT, false, pred).length ? 'ekran I2C çoklayıcının (TCA9548A) arkasında, önce kanalını seç.' : wiring;
    },
    /**
     * ECHO çıkışı g pinine ulaşan ultrasonik sensör. Doğrudan bağlantının yanında gerilim bölücü ve seviye
     * dönüştürücü de geçerlidir: ECHO HIGH olsaydı pin HIGH okur muydu diye devre bir kez çözülür.
     */
    sonar(g) {
      const near = this.find('hcsr04', 2, g, 4) || this.find('jsnsr04t', 2, g, 3);
      if (near || !sim) return near;
      const n = netOfGpio(g);
      if (n == null || n < 0) return null;
      const nets = signalNets(n);
      for (const c of sim.circuit.components) {
        if ((c.type !== 'hcsr04' && c.type !== 'jsnsr04t') || !nets.has(sim.netOfTerm(c, 2)) || !powered(c, c.type === 'hcsr04' ? 4 : 3)) continue;
        const st = this.stateOf(c);
        const old = st.echo;
        st.echo = { t0: -Infinity, t1: Infinity };
        const v = sim.probe(rt.comp, gt.get(g));
        st.echo = old;
        if (v != null && v > 0.6 * rt.spec.vcc) return c;
      }
      return null;
    },
    /** Ölçümde ECHO ucunu us mikrosaniye HIGH yapar; yankı yoksa (0) sensör ≈ 38 ms sonra vazgeçer */
    sonarPulse(c, us) {
      this.stateOf(c).echo = { t0: rt.time, t1: rt.time + (us || 38000) / 1e6 };
    },
    /** Sensörün TRIG ucu bir kart pinine (doğrudan, direnç ya da seviye dönüştürücü üzerinden) bağlı mı? */
    sonarTrig(c, g = null) {
      const n = sim.netOfTerm(c, 1);
      if (n == null || n < -1) return false;
      const ok = (m) => (g == null ? sim.boardPinsOnNet(m).length > 0 : netOfGpio(g) === m);
      return ok(n) || (n >= 0 && [...signalNets(n)].some(ok));
    },
    stateOf(c) {
      let st = sim.states.get(c.id);
      if (!st) sim.states.set(c.id, (st = {}));
      return st;
    },
    i2cAddresses() {
      if (!sim) return [];
      const out = [];
      for (const c of sim.circuit.components) {
        if (c.type === 'lcd' && reach(c, 2, 3) && powered(c, 3)) out.push(c.props.addr);
        if (c.type === 'oled' && reach(c, 3, 2) && powered(c, 3)) out.push(c.props.addr);
        if (c.type === 'mpu6050' && reach(c, 3, 2) && powered(c, 3)) out.push(0x68);
        if (c.type === 'ds3231' && reach(c, 3, 2) && powered(c, 2.3)) out.push(0x68, 0x57);
        if (c.type === 'qmc5883' && reach(c, 3, 2) && powered(c, 2.2)) out.push(0x0d);
        if (c.type === 'bmp280' && reach(c, 3, 2) && powered(c, 1.7)) out.push(c.props.addr);
        if (c.type === 'bh1750' && reach(c, 3, 2) && powered(c, 2.4)) out.push(0x23);
        if (c.type === 'tcs34725' && reach(c, 2, 3) && powered(c, 2.7)) out.push(0x29);
        if (c.type === 'ina219' && reach(c, 3, 2) && powered(c, 3)) out.push(c.props.addr);
        if (c.type === 'ads1115' && reach(c, 3, 2) && powered(c, 2)) out.push(adsAddr(sim, c));
        if (c.type === 'mcp4725' && reach(c, 3, 2) && powered(c, 2.7)) out.push(mcpAddr(sim, c));
        if (c.type === 'vl53l0x' && reach(c, 3, 2) && powered(c, 2.6) && sim.result?.comp.get(c.id)?.on) out.push(vlAddr(sim, c));
        if (c.type === 'mlx90614' && reach(c, 3, 2) && powered(c, 2.6)) out.push(0x5a);
        for (const lib of [L_R5A, L_R5B, L_R5C, L_R5D, L_R5E, L_R5F]) {
          for (const d of lib.I2C_DEVICES || []) {
            if (c.type !== d.type || !reach(c, d.sda, d.scl) || !powered(c, d.minV ?? 3)) continue;
            const a = d.addr(c, sim.result?.comp.get(c.id) || {}, sim);
            if (a != null) out.push(...[].concat(a));
          }
        }
      }
      return out;
    },
  };
}

// ---------------------------------------------------------------- ortak cihaz mantığı

/**
 * HD44780 + PCF8574 karakter LCD. Doğrudan hattaki ekran kartın belleğini (st.lcd, adrese göre) gösterir. Çoklayıcı
 * (TCA9548A) arkasındaki her ekranın kendi belleği ve imleci vardır (st.lcdAt, parçaya göre): komut yalnız o an kanalı
 * seçili olanlara gider ve ekran, kanalı seçiliyken init() görmedikçe boş kalır.
 */
function lcdDevice(rt, M, addr, cols, rows) {
  if (!rt.st.lcd) rt.st.lcd = new Map();
  if (!rt.st.lcdAt) rt.st.lcdAt = new Map();
  const { lcd: main, lcdAt } = rt.st;
  const blank = () => Array.from({ length: rows }, () => ' '.repeat(cols));
  const fresh = () => ({ rows: blank(), bl: false, cx: 0, cy: 0, cols });
  const dev = fresh();
  main.set(addr, dev);
  const mine = (c) => Number(c.props.addr) === addr;
  const each = (f) => {
    f(dev);
    for (const c of M.i2cMuxed('lcd', 2, 3, true, mine)) if (lcdAt.has(c.id)) f(lcdAt.get(c.id));
  };
  const put = (d, text) => {
    for (const ch of text) {
      if (ch === '\n') {
        d.cx = 0;
        d.cy = (d.cy + 1) % rows;
        continue;
      }
      if (d.cx < cols && d.cy < rows) {
        const r = d.rows[d.cy];
        d.rows[d.cy] = r.slice(0, d.cx) + ch + r.slice(d.cx + 1);
      }
      d.cx++;
    }
  };
  return {
    dev,
    /** init() / begin(): ekrana ulaşıldıysa null, yoksa uyarı metni */
    init(wiring) {
      for (const c of M.i2cMuxed('lcd', 2, 3, true, mine)) lcdAt.set(c.id, fresh());
      if (!rt.sim || M.i2cFind('lcd', 2, 3, mine)) return null;
      return `⚠ LCD (0x${addr.toString(16).toUpperCase()}) bulunamadı: ${M.i2cHint('lcd', 2, 3, mine, wiring)}\n`;
    },
    write(text) {
      const s = String(text);
      each((d) => put(d, s));
    },
    clear() {
      each((d) => Object.assign(d, { rows: blank(), cx: 0, cy: 0 }));
    },
    move(c, r) {
      const pos = { cx: clamp(Math.trunc(c), 0, cols - 1), cy: clamp(Math.trunc(r), 0, rows - 1) };
      each((d) => Object.assign(d, pos));
    },
    backlight(on) {
      each((d) => {
        d.bl = !!on;
      });
    },
  };
}

function setServo(rt, g, angle, line) {
  rt.checkPin(g, line, { output: true });
  const ps = rt.pin(g);
  ps.mode = 'out';
  ps.servo = clamp(angle, 0, 180);
  ps.freq = 50;
  ps.duty = (0.0005 + (ps.servo / 180) * 0.002) * 50;
  ps.value = 0;
}

function neoShow(rt, g, colors, brightness) {
  if (!rt.st.neo) rt.st.neo = new Map();
  const k = brightness == null ? 1 : (brightness + 1) / 256;
  rt.st.neo.set(
    g,
    colors.map(([r, gg, b]) => [Math.round(r * k), Math.round(gg * k), Math.round(b * k)]),
  );
}

function hsv(h, s = 255, v = 255) {
  h = ((h % 65536) + 65536) % 65536;
  const hh = (h / 65536) * 6;
  const i = Math.floor(hh);
  const f = hh - i;
  const sv = s / 255;
  const vv = v;
  const p = vv * (1 - sv);
  const q = vv * (1 - sv * f);
  const t = vv * (1 - sv * (1 - f));
  const [r, g, b] = [
    [vv, t, p],
    [q, vv, p],
    [p, vv, t],
    [p, q, vv],
    [t, p, vv],
    [vv, p, q],
  ][i % 6];
  return [Math.round(r), Math.round(g), Math.round(b)];
}

const pack = (r, g, b) => ((r & 255) << 16) | ((g & 255) << 8) | (b & 255);
const unpack = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];

function readDht(rt, M, g, what, line) {
  const m = M.find('dht11', 1, g, 3);
  if (!m) return NaN;
  const v = what === 't' ? m.props.temperature : m.props.humidity;
  return m.props.model === 'DHT11' ? Math.round(v) : Math.round(v * 10) / 10;
}

/** ECHO darbesi: HC-SR04 2–400 cm, JSN-SR04T (su geçirmez) 25–450 cm. Darbe devrede de görünür (parts/util.js echoOut). */
function echoDuration(rt, M, g) {
  const m = M.sonar(g);
  if (!m || !M.sonarTrig(m)) return 0;
  const js = m.type === 'jsnsr04t';
  const d = m.props.distance;
  const us = d > (js ? 450 : 400) || (js && d < 25) ? 0 : Math.round(d * 58.2);
  M.sonarPulse(m, us);
  return us;
}

// ---------------------------------------------------------------- Arduino C sınıfları

export { C_CLASSES } from './cparser.js';

export function cLibraries(rt, fmtPrint) {
  const M = moduleHelpers(rt);
  const L = (n) => n?.line ?? rt.line;
  const consts = {
    DHT11: 11, DHT22: 22, DHT21: 21, NEO_GRB: 0x52, NEO_RGB: 0x06, NEO_GRBW: 0xd2, NEO_KHZ800: 0, NEO_KHZ400: 0x100,
    SSD1306_SWITCHCAPVCC: 2, SSD1306_EXTERNALVCC: 1, SSD1306_WHITE: 1, SSD1306_BLACK: 0, SSD1306_INVERSE: 2, WHITE: 1, BLACK: 0, INVERSE: 2,
    TCS34725_INTEGRATIONTIME_2_4MS: 0xff, TCS34725_INTEGRATIONTIME_24MS: 0xf6, TCS34725_INTEGRATIONTIME_50MS: 0xeb, TCS34725_INTEGRATIONTIME_101MS: 0xd5, TCS34725_INTEGRATIONTIME_154MS: 0xc0, TCS34725_GAIN_1X: 0, TCS34725_GAIN_4X: 1, TCS34725_GAIN_16X: 2,
    NO_KEY: 0, ENABLE_LED_FEEDBACK: 1, DISABLE_LED_FEEDBACK: 0, SEG_A: 1, SEG_B: 2, SEG_C: 4, SEG_D: 8, SEG_E: 16, SEG_F: 32, SEG_G: 64, SEG_DP: 128,
  };

  const classes = {
    Servo: () => {
      let pin = null;
      let angle = 90;
      return {
        attach: ([p], n) => {
          pin = p;
          setServo(rt, p, angle, L(n));
          return 1;
        },
        write: ([a], n) => {
          angle = clamp(a < 500 ? a : ((a - 500) / 2000) * 180, 0, 180);
          if (pin != null) setServo(rt, pin, angle, L(n));
        },
        writeMicroseconds: ([us], n) => {
          angle = clamp(((us - 500) / 2000) * 180, 0, 180);
          if (pin != null) setServo(rt, pin, angle, L(n));
        },
        read: () => Math.round(angle),
        attached: () => (pin != null ? 1 : 0),
        detach: () => {
          if (pin != null) {
            const ps = rt.pin(pin);
            ps.servo = null;
            ps.duty = null;
            ps.value = 0;
          }
          pin = null;
        },
      };
    },
    LiquidCrystal_I2C: ([addr = 0x27, cols = 16, rows = 2]) => {
      const lcd = lcdDevice(rt, M, addr, cols, rows);
      let warned = false;
      const check = () => {
        const w = lcd.init('VCC/GND ve SDA/SCL (Uno: A4/A5) bağlı mı?');
        if (w && !warned) {
          warned = true;
          rt.serialWrite(w);
        }
      };
      return {
        init: () => check(),
        begin: () => check(),
        backlight: () => lcd.backlight(true),
        noBacklight: () => lcd.backlight(false),
        clear: () => lcd.clear(),
        home: () => lcd.move(0, 0),
        setCursor: ([c, r]) => lcd.move(c, r),
        print: (args, n) => {
          lcd.write(fmtPrint(args, n));
          return 0;
        },
        write: ([ch]) => {
          lcd.write(typeof ch === 'number' ? String.fromCharCode(ch) : ch);
          return 1;
        },
        display: () => {},
        noDisplay: () => {},
        cursor: () => {},
        noCursor: () => {},
        blink: () => {},
        noBlink: () => {},
      };
    },
    DHT: ([pin, type]) => ({
      begin: () => {},
      readTemperature: ([f]) => {
        const t = readDht(rt, M, pin, 't');
        return f ? (t * 9) / 5 + 32 : t;
      },
      readHumidity: () => readDht(rt, M, pin, 'h'),
      computeHeatIndex: ([t]) => t,
    }),
    Adafruit_NeoPixel: ([n = 8, pin = 6]) => {
      const px = Array.from({ length: n }, () => [0, 0, 0]);
      let br = null;
      return {
        begin: (a, node) => {
          rt.setMode(pin, 'out', L(node));
        },
        show: () => neoShow(rt, pin, px, br),
        setPixelColor: ([i, r, g, b]) => {
          if (i < 0 || i >= n) return;
          px[i] = g === undefined ? unpack(r) : [r & 255, g & 255, b & 255];
        },
        getPixelColor: ([i]) => (i >= 0 && i < n ? pack(...px[i]) : 0),
        Color: ([r, g, b]) => pack(r, g, b),
        ColorHSV: ([h, s, v]) => pack(...hsv(h, s ?? 255, v ?? 255)),
        gamma32: ([c]) => c,
        fill: ([c = 0, first = 0, count = 0]) => {
          const end = count ? Math.min(n, first + count) : n;
          for (let i = first; i < end; i++) px[i] = unpack(c);
        },
        clear: () => px.forEach((p, i) => (px[i] = [0, 0, 0])),
        setBrightness: ([b]) => {
          br = clamp(b, 0, 255);
        },
        numPixels: () => n,
      };
    },
    Stepper: ([stepsPerRev, p1, p2, p3, p4]) => {
      const pins = [p1, p2, p3, p4];
      for (const p of pins) rt.setMode(p, 'out');
      let rpm = 10;
      let k = 0;
      const seq = ['1010', '0110', '0101', '1001'];
      const apply = (node) => {
        const s = seq[((k % 4) + 4) % 4];
        pins.forEach((p, i) => rt.write(p, s[i] === '1' ? 1 : 0, L(node)));
      };
      return {
        setSpeed: ([r]) => {
          rpm = Math.max(0.1, r);
        },
        step: ([n], node) => {
          const dir = Math.sign(n);
          for (let i = 0; i < Math.abs(n); i++) {
            k += dir;
            apply(node);
            rt.time += 60 / (rpm * stepsPerRev);
          }
        },
      };
    },
    TwoWire: () => ({ begin: () => {}, setClock: () => {} }),
    SoftwareSerial: ([rxPin, txPin]) => ({
      begin: () => {},
      ...rt.streamReader(rxPin),
      print: (args, n) => {
        uartWrite(rt, M, txPin, fmtPrint(args, n));
        return 0;
      },
      println: (args, n) => {
        uartWrite(rt, M, txPin, `${args.length ? fmtPrint(args, n) : ''}\n`);
        return 0;
      },
      write: ([ch]) => {
        uartWrite(rt, M, txPin, typeof ch === 'number' ? String.fromCharCode(ch) : ch);
        return 1;
      },
      listen: () => 1,
      isListening: () => 1,
    }),
    Adafruit_SSD1306: ([w = 128, h = 64]) => oledDevice(rt, M, w, h, fmtPrint),
    Keypad: ([keymap, rowPins, colPins, nr = 4, nc = 4]) => {
      for (const p of [...(rowPins || []), ...(colPins || [])]) rt.checkPin(p, rt.line);
      const take = () => {
        const kp = M.find('keypad', 0, rowPins[0], -1) || findKeypadByNet(rt, rowPins[0]);
        if (!kp) return 0;
        const st = M.stateOf(kp);
        const key = kp.props.key;
        if (key == null) {
          st.reported = null;
          return 0;
        }
        if (st.reported === key) return 0;
        st.reported = key;
        const idx = KEYPAD_LAYOUT.indexOf(key);
        const r = Math.floor(idx / 4);
        const col = idx % 4;
        const v = keymap?.[r]?.[col];
        return typeof v === 'number' ? v : key.charCodeAt(0);
      };
      return {
        getKey: () => take(),
        waitForKey: () => take(),
        setDebounceTime: () => {},
        setHoldTime: () => {},
        getState: () => 0,
      };
    },
    TM1637Display: ([clk, dio]) => {
      rt.checkPin(clk, rt.line);
      if (!rt.st.tm1637) rt.st.tm1637 = new Map();
      const dev = { segs: [0, 0, 0, 0], bright: 7, on: true };
      rt.st.tm1637.set(clk, dev);
      const showDec = (num, leading = 0, len = 4, pos = 0, dots = 0) => {
        num = Math.trunc(num);
        const neg = num < 0;
        let v = Math.abs(num);
        const out = [];
        for (let i = 0; i < len; i++) {
          const d = v % 10;
          v = Math.floor(v / 10);
          out.unshift(i === 0 || v > 0 || d > 0 || leading ? SEG_DIGITS[d] : 0);
        }
        if (!leading) {
          for (let i = 0; i < len - 1 && out[i] === SEG_DIGITS[0]; i++) out[i] = 0;
        }
        if (neg) {
          const i = out.findIndex((x) => x !== 0);
          if (i > 0) out[i - 1] = 0x40;
        }
        for (let i = 0; i < len && pos + i < 4; i++) dev.segs[pos + i] = out[i] | (dots & (0x80 >> i) ? 0x80 : 0);
      };
      return {
        setBrightness: ([b, on = 1]) => {
          dev.bright = clamp(b, 0, 7);
          dev.on = !!on;
        },
        showNumberDec: ([num, leading = 0, len = 4, pos = 0]) => showDec(num, leading, len, pos),
        showNumberDecEx: ([num, dots = 0, leading = 0, len = 4, pos = 0]) => showDec(num, leading, len, pos, dots),
        setSegments: ([arr, len = 4, pos = 0]) => {
          for (let i = 0; i < len && pos + i < 4; i++) dev.segs[pos + i] = (Array.isArray(arr) ? arr[i] : 0) & 0xff;
        },
        clear: () => (dev.segs = [0, 0, 0, 0]),
        encodeDigit: ([d]) => SEG_DIGITS[d & 15],
      };
    },
    LedControl: ([din, clk, cs, n = 1]) => {
      rt.checkPin(din, rt.line);
      if (!rt.st.max7219) rt.st.max7219 = new Map();
      const devs = Array.from({ length: n }, () => ({ rows: [0, 0, 0, 0, 0, 0, 0, 0], shutdown: true, intensity: 8 }));
      rt.st.max7219.set(din, { devs });
      const d = (a) => devs[a] || devs[0];
      return {
        shutdown: ([a, b]) => (d(a).shutdown = !!b),
        setIntensity: ([a, v]) => (d(a).intensity = clamp(v, 0, 15)),
        clearDisplay: ([a]) => (d(a).rows = [0, 0, 0, 0, 0, 0, 0, 0]),
        setLed: ([a, r, c, on]) => {
          if (r < 0 || r > 7 || c < 0 || c > 7) return;
          const m = 0x80 >> c;
          d(a).rows[r] = on ? d(a).rows[r] | m : d(a).rows[r] & ~m;
        },
        setRow: ([a, r, v]) => {
          if (r >= 0 && r < 8) d(a).rows[r] = v & 0xff;
        },
        setColumn: ([a, c, v]) => {
          for (let r = 0; r < 8; r++) {
            const m = 0x80 >> c;
            d(a).rows[r] = (v >> (7 - r)) & 1 ? d(a).rows[r] | m : d(a).rows[r] & ~m;
          }
        },
        getDeviceCount: () => n,
      };
    },
    HX711: () => {
      // 24 bit yük hücresi ADC: ham = sıfır kayması + gram × katsayı + gürültü
      let dt = null;
      let OFFSET = 0;
      let SCALE = 1;
      let seed = 12345;
      const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
      const dev = () => (dt == null ? null : M.find('hx711', 2, dt, 2.6));
      const raw = () => {
        const m = dev();
        if (!m) return 0;
        const g = M.stateOf(m).grams || 0;
        return Math.round(84213 + g * (m.props.rawPerGram || 420) + noise() * 160);
      };
      const avg = (n) => {
        const k = Math.max(1, Math.min(50, n || 1));
        let s = 0;
        for (let i = 0; i < k; i++) s += raw();
        return s / k;
      };
      return {
        begin: ([d]) => {
          dt = d;
        },
        is_ready: () => (dev() ? 1 : 0),
        wait_ready: () => {},
        read: () => raw(),
        read_average: ([n = 10]) => Math.round(avg(n)),
        get_value: ([n = 1]) => avg(n) - OFFSET,
        get_units: ([n = 1]) => (avg(n) - OFFSET) / (SCALE || 1),
        tare: ([n = 10]) => {
          OFFSET = avg(n);
        },
        set_scale: ([f = 1]) => {
          SCALE = f || 1;
        },
        get_scale: () => SCALE,
        set_offset: ([o = 0]) => {
          OFFSET = o;
        },
        get_offset: () => OFFSET,
        power_down: () => {},
        power_up: () => {},
      };
    },
    Adafruit_TCS34725: () => {
      // ham kanal değerleri: renk (0–255) × kazanç; açık kanal üçünün toplamına yakın
      let rgb = [0, 0, 0];
      const read = () => {
        const m = M.i2cFind('tcs34725', 2, 3);
        if (!m) return false;
        rgb = colorOf(m);
        return true;
      };
      const raw = (i) => (read(), Math.round(rgb[i] * 40 + 30));
      return {
        begin: () => (read() ? 1 : 0),
        setIntegrationTime: () => {},
        setGain: () => {},
        readRed: () => raw(0),
        readGreen: () => raw(1),
        readBlue: () => raw(2),
        readClear: () => (read(), Math.round((rgb[0] + rgb[1] + rgb[2]) * 30 + 60)),
        // 0–255 ölçekli renk (Adafruit getRGB benzeri, tek tek)
        red8: () => (read(), rgb[0]),
        green8: () => (read(), rgb[1]),
        blue8: () => (read(), rgb[2]),
        calculateColorTemperature: ([r, g, b]) => {
          const X = -0.14282 * r + 1.54924 * g + -0.95641 * b;
          const Y = -0.32466 * r + 1.57837 * g + -0.73191 * b;
          const Z = -0.68202 * r + 0.77073 * g + 0.56332 * b;
          const xc = X / (X + Y + Z || 1);
          const yc = Y / (X + Y + Z || 1);
          const n = (xc - 0.332) / (0.1858 - yc);
          return Math.round(449 * n ** 3 + 3525 * n ** 2 + 6823.3 * n + 5520.33);
        },
        calculateLux: ([r, g, b]) => Math.max(0, Math.round(-0.32466 * r + 1.57837 * g + -0.73191 * b)),
      };
    },
    MPU6050: () => {
      let ax = 0;
      let ay = 0;
      let temp = 25;
      let gx = 0;
      let gy = 0;
      let gz = 0;
      let az = 0; // yaw: MPU6050_light gibi update() içinde gyro Z'nin integrali (manyetometre yok → kayar)
      let lastT = null;
      const read = () => {
        const m = M.i2cFind('mpu6050', 3, 2);
        if (!m) return false;
        ax = m.props.tiltX;
        ay = m.props.tiltY;
        temp = m.props.temp;
        gx = m.gyro?.[0] ?? 0; // °/s — robot dünyası (denge robotu) yazar
        gy = m.gyro?.[1] ?? 0;
        gz = m.gyro?.[2] ?? 0; // robot dünyası: sola (saat yönünün tersine) dönüş +
        return true;
      };
      const rad = (d) => (d * Math.PI) / 180;
      return {
        begin: () => (read() ? 0 : 2),
        calcOffsets: () => {},
        calcGyroOffsets: () => {},
        update: () => {
          read();
          const t = rt.time;
          if (lastT != null && t > lastT) az += gz * Math.min(0.1, t - lastT);
          lastT = t;
        },
        getAngleX: () => ax,
        getAngleY: () => ay,
        getAngleZ: () => az,
        getAccX: () => -Math.sin(rad(ay)),
        getAccY: () => Math.sin(rad(ax)),
        getAccZ: () => Math.cos(rad(ax)) * Math.cos(rad(ay)),
        getGyroX: () => gx,
        getGyroY: () => gy,
        getGyroZ: () => gz,
        getTemp: () => temp,
      };
    },
  };
  // IRremote (yeni API): global IrReceiver nesnesi
  let irPin = null;
  const decoded = { command: 0, address: 0, protocol: 0, decodedRawData: 0, flags: 0 };
  const IrReceiver = {
    begin: ([p]) => {
      rt.checkPin(p, rt.line);
      irPin = p;
    },
    enableIRIn: () => {},
    decode: () => {
      if (irPin == null) return 0;
      const m = M.find('irrecv', 0, irPin, 3);
      if (!m) return 0;
      const st = M.stateOf(m);
      if (!st.queue?.length) return 0;
      const cmd = st.queue[0];
      decoded.command = cmd;
      decoded.address = 0;
      decoded.protocol = 8; // NEC
      decoded.decodedRawData = ((~cmd & 0xff) << 24) | ((cmd & 0xff) << 16) | 0xff00;
      st.pending = true;
      return 1;
    },
    resume: () => {
      if (irPin == null) return;
      const m = M.find('irrecv', 0, irPin, 3);
      if (m) M.stateOf(m).queue?.shift();
    },
    decodedIRData: decoded,
  };
  Object.assign(classes, iotClasses(rt, M, L));
  Object.assign(classes, r4cClasses(rt, M, L));
  for (const lib of [L_R5A, L_R5B, L_R5C, L_R5D, L_R5E, L_R5F]) {
    Object.assign(classes, lib.classes(rt, M, L));
    Object.assign(consts, lib.CONSTS);
  }
  Object.assign(consts, R4C_CONSTS);
  Object.assign(consts, IOT_CONSTS);
  const wifi = wifiLibs(rt, L);
  Object.assign(classes, wifi.classes);
  Object.assign(consts, wifi.consts);
  const objects = {
    Wire: classes.TwoWire(),
    IrReceiver,
    SD: sdObject(rt, M, L, fmtPrint),
    ...(wifi.WiFi ? { WiFi: wifi.WiFi } : {}),
    SPI: {
      begin: () => undefined,
      end: () => undefined,
      beginTransaction: () => undefined,
      endTransaction: () => undefined,
    },
  };
  if (rt.spec.family === 'arduino' || rt.spec.family === 'esp32') rt.onSerialOut = (t) => uartWrite(rt, M, 1, t);
  const builtins = {
    isnan: ([v]) => (Number.isNaN(Number(v)) ? 1 : 0),
    isinf: ([v]) => (Math.abs(Number(v)) === Infinity ? 1 : 0),
    makeKeymap: ([k]) => k,
    F: ([s]) => s,
    DateTime: (args) => makeDateTime(args),
    TimeSpan: ([d = 0, h = 0, m = 0, sec = 0]) => ({
      __span: true,
      secs: d * 86400 + h * 3600 + m * 60 + sec,
    }),
    pulseIn: ([g, state = 1, timeout = 1000000], n) => {
      rt.checkPin(g, L(n));
      const d = state ? echoDuration(rt, M, g) : 0;
      rt.time += (d || timeout) / 1e6;
      return d;
    },
  };
  return { classes, objects, builtins, consts };
}

// ---------------------------------------------------------------- Python modülleri

export function pyLibraries(rt, fn) {
  const M = moduleHelpers(rt);
  const spec = rt.spec;
  const mods = {};
  const gpioOf = (p, line) => {
    if (typeof p === 'number') return p;
    if (p && p.__type === 'Pin') return p.__gpio;
    if (typeof p === 'string') {
      const m = /(\d+)$/.exec(p);
      if (m) return Number(m[1]);
    }
    throw new CodeError(`Geçersiz pin: ${p}`, line);
  };

  const lcdObj = (addr, cols, rows) => {
    const lcd = lcdDevice(rt, M, addr, cols, rows);
    const w = lcd.init('VCC/GND ve SDA/SCL bağlı mı?');
    lcd.backlight(true);
    if (w) rt.serialWrite(w);
    return lcd;
  };

  if (spec.family === 'rpi') {
    const servoDev = (kind) =>
      fn(([p], kw, n) => {
        const g = gpioOf(p, n.line);
        const minA = kw.min_angle ?? -90;
        const maxA = kw.max_angle ?? 90;
        let val = 0;
        const setVal = (v) => {
          val = v;
          const frac = kind === 'angle' ? (v - minA) / (maxA - minA) : (v + 1) / 2;
          setServo(rt, g, clamp(frac, 0, 1) * 180, n.line);
        };
        setVal(kind === 'angle' ? (minA + maxA) / 2 : 0);
        const obj = pyObj(kind === 'angle' ? 'AngularServo' : 'Servo', {
          min: fn(() => (setVal(kind === 'angle' ? minA : -1), null)),
          mid: fn(() => (setVal(kind === 'angle' ? (minA + maxA) / 2 : 0), null)),
          max: fn(() => (setVal(kind === 'angle' ? maxA : 1), null)),
          detach: fn(() => null),
          close: fn(() => null),
          __setattr: (attr, v) => {
            if (attr === 'value' || attr === 'angle') setVal(Number(v));
            else throw new CodeError(`'${attr}' ayarlanamaz.`, rt.line);
          },
        });
        Object.defineProperty(obj, kind === 'angle' ? 'angle' : 'value', { get: () => val, enumerable: true });
        return obj;
      });
    Object.assign(mods.gpiozero_extra = {}, {
      Servo: servoDev('value'),
      AngularServo: servoDev('angle'),
      DistanceSensor: fn((a, kw, n) => {
        const echo = gpioOf(kw.echo ?? a[0], n.line);
        const trig = gpioOf(kw.trigger ?? a[1], n.line);
        rt.setMode(echo, 'in', n.line);
        rt.setMode(trig, 'out', n.line);
        const maxD = kw.max_distance ?? 1;
        const obj = pyObj('DistanceSensor', { close: fn(() => null) });
        Object.defineProperty(obj, 'distance', {
          get: () => {
            const d = echoDuration(rt, M, echo);
            return d ? Math.min(maxD, d / 58.2 / 100) : maxD;
          },
          enumerable: true,
        });
        return obj;
      }),
      MotionSensor: fn(([p], kw, n) => {
        const g = gpioOf(p, n.line);
        rt.setMode(g, 'in', n.line);
        const handlers = {};
        const obj = pyObj('MotionSensor', {
          __setattr: (attr, v) => {
            if (attr !== 'when_motion' && attr !== 'when_no_motion') throw new CodeError(`'${attr}' ayarlanamaz.`, rt.line);
            handlers[attr] = v;
            const run = (rising) => {
              const cb = rising ? handlers.when_motion : handlers.when_no_motion;
              if (cb) rt.interp.callFunction(cb, []);
            };
            run.key = 'pir';
            rt.addWatcher(g, 'change', run);
          },
          wait_for_motion: fn(() => {
            throw new CodeError('wait_for_motion desteklenmiyor; "while not pir.motion_detected: sleep(0.1)" kullanın.', n.line);
          }),
          close: fn(() => null),
        });
        Object.defineProperty(obj, 'motion_detected', { get: () => rt.digital(g, n.line) === 1, enumerable: true });
        Object.defineProperty(obj, 'value', { get: () => rt.digital(g, n.line), enumerable: true });
        return obj;
      }),
    });
    // RPLCD
    const CharLCD = fn((a, kw, n) => {
      const addr = kw.address ?? a[1] ?? 0x27; // CharLCD('PCF8574', 0x3F)
      const lcd = lcdObj(addr, kw.cols ?? 16, kw.rows ?? 2);
      const obj = pyObj('CharLCD', {
        write_string: fn(([s]) => (lcd.write(String(s)), null)),
        clear: fn(() => (lcd.clear(), null)),
        home: fn(() => (lcd.move(0, 0), null)),
        close: fn(() => null),
        __setattr: (attr, v) => {
          if (attr === 'cursor_pos') lcd.move(v[1], v[0]);
          else if (attr === 'backlight_enabled') lcd.backlight(pyTruthy(v));
        },
      });
      return obj;
    });
    mods['RPLCD.i2c'] = pyObj('module', { CharLCD });
    mods.RPLCD = pyObj('module', { i2c: mods['RPLCD.i2c'] });
    // smbus / smbus2: ham I2C (TCA9548A kanal seçimi, PCF8574)
    const SMBus = fn(() => {
      const { write, read } = pyI2C(rt, M, 'OSError: [Errno 121] Remote I/O error');
      return pyObj('SMBus', {
        write_byte: fn(([addr, v]) => (write(addr, [v]), null)),
        write_byte_data: fn(([addr, reg, v]) => (write(addr, [reg, v]), null)),
        write_quick: fn(([addr]) => (write(addr, []), null)),
        read_byte: fn(([addr]) => read(addr, 1)[0]),
        close: fn(() => null),
      });
    });
    mods.smbus = pyObj('module', { SMBus });
    mods.smbus2 = pyObj('module', { SMBus });
    // adafruit_dht + board
    const board = pyObj('module', {});
    for (let i = 0; i <= 27; i++) board[`D${i}`] = i;
    mods.board = board;
    const dhtCls = (model) =>
      fn(([p], kw, n) => {
        const g = gpioOf(p, n.line);
        const obj = pyObj(model, { exit: fn(() => null) });
        const rd = (w) => {
          const v = readDht(rt, M, g, w);
          if (Number.isNaN(v)) throw new CodeError('DHT okunamadı (RuntimeError): sensör bağlı/beslemeli mi?', rt.line);
          return v;
        };
        Object.defineProperty(obj, 'temperature', { get: () => rd('t'), enumerable: true });
        Object.defineProperty(obj, 'humidity', { get: () => rd('h'), enumerable: true });
        return obj;
      });
    mods.adafruit_dht = pyObj('module', { DHT11: dhtCls('DHT11'), DHT22: dhtCls('DHT22') });
  }

  if (spec.family === 'pico') {
    mods.dht = pyObj('module', {
      DHT11: fn(([p], kw, n) => dhtMicro(p, n)),
      DHT22: fn(([p], kw, n) => dhtMicro(p, n)),
    });
    function dhtMicro(p, n) {
      const g = gpioOf(p, n.line);
      let t = NaN;
      let h = NaN;
      return pyObj('DHT', {
        measure: fn(() => {
          t = readDht(rt, M, g, 't');
          h = readDht(rt, M, g, 'h');
          if (Number.isNaN(t)) throw new CodeError('OSError: [Errno 110] ETIMEDOUT — DHT sensörü yanıt vermiyor (bağlantıyı kontrol et).', rt.line);
          rt.sleep(0.02);
          return null;
        }),
        temperature: fn(() => t),
        humidity: fn(() => h),
      });
    }
    mods.neopixel = pyObj('module', {
      NeoPixel: fn(([p, n0], kw, node) => {
        const g = gpioOf(p, node.line);
        rt.setMode(g, 'out', node.line);
        const px = Array.from({ length: n0 }, () => [0, 0, 0]);
        const obj = pyObj('NeoPixel', {
          n: n0,
          write: fn(() => (neoShow(rt, g, px, null), null)),
          fill: fn(([c]) => {
            for (let i = 0; i < n0; i++) px[i] = [c[0], c[1], c[2]];
            return null;
          }),
          __setitem: (i, v) => {
            const k = i < 0 ? n0 + i : i;
            if (k < 0 || k >= n0) throw new CodeError(`NeoPixel indeksi aralık dışında: ${i}`, rt.line);
            px[k] = [v[0] & 255, v[1] & 255, v[2] & 255];
          },
          __getitem: (i) => px[i < 0 ? n0 + i : i].slice(),
        });
        obj.__len = () => n0;
        return obj;
      }),
    });
    mods.i2c_lcd = pyObj('module', {
      I2cLcd: fn(([i2c, addr, rows, cols], kw, n) => {
        const lcd = lcdObj(addr, cols ?? 16, rows ?? 2);
        return pyObj('I2cLcd', {
          putstr: fn(([s]) => (lcd.write(String(s)), null)),
          clear: fn(() => (lcd.clear(), null)),
          move_to: fn(([c, r]) => (lcd.move(c, r), null)),
          backlight_on: fn(() => (lcd.backlight(true), null)),
          backlight_off: fn(() => (lcd.backlight(false), null)),
          hide_cursor: fn(() => null),
          show_cursor: fn(() => null),
        });
      }),
    });
  }
  return { mods, M, gpioOf };
}

/** Python tarafının ham I2C yazma/okuması; adres yanıt vermezse `error` iletisiyle hata verir. */
function pyI2C(rt, M, error) {
  const raw = L_R5E.rawI2C(rt, M);
  const fail = (addr) => {
    throw new CodeError(`${error} — 0x${Number(addr).toString(16).toUpperCase()} adresi yanıt vermiyor (bağlantı, besleme ya da çoklayıcı kanalı).`, rt.line);
  };
  const bytesOf = (b) => (typeof b === 'string' ? [...b].map((ch) => ch.charCodeAt(0) & 255) : [].concat(b).map((x) => Number(x) & 255));
  return {
    write(addr, data) {
      const b = bytesOf(data);
      if (!raw.write(Number(addr), b)) fail(addr);
      return b.length;
    },
    read(addr, n) {
      const b = raw.read(Number(addr), Number(n));
      if (b) return b;
      if (M.i2cAddresses().includes(Number(addr))) throw new CodeError('Bu modülün ham I2C okuması simüle edilmiyor; modülün kütüphanesini kullan.', rt.line);
      return fail(addr);
    },
  };
}

/** MicroPython machine.I2C sınıfı (Pico). */
export function machineI2C(rt, fn, gpioOf) {
  const M = moduleHelpers(rt);
  return fn((a, kw, n) => {
    const sda = gpioOf(kw.sda ?? 4, n.line);
    const scl = gpioOf(kw.scl ?? 5, n.line);
    rt.st.i2cPins = { sda, scl };
    i2cForget(rt.sim);
    const { write, read } = pyI2C(rt, M, 'OSError: [Errno 5] EIO');
    return pyObj('I2C', {
      scan: fn(() => M.i2cAddresses().sort((x, y) => x - y)),
      writeto: fn(([addr, buf]) => write(addr, buf)),
      readfrom: fn(([addr, len]) => read(addr, len)),
    });
  });
}


// ---------------------------------------------------------------- v4 yardımcıları

const KEYPAD_LAYOUT = ['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D'];
const SEG_DIGITS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f, 0x77, 0x7c, 0x39, 0x5e, 0x79, 0x71];

function findKeypadByNet(rt, g) {
  const sim = rt.sim;
  if (!sim) return null;
  const gt = gpioTerminals(rt.spec);
  const n = sim.netOfTerm(rt.comp, gt.get(g));
  return sim.circuit.components.find((c) => c.type === 'keypad' && sim.netOfTerm(c, 0) === n) || null;
}

/** Karttan bir TX pinine yazılan metni, o pine bağlı HC-05'e (telefona) iletir. */
function uartWrite(rt, M, txPin, text) {
  if (!rt.sim) return;
  const m = M.find('hc05', 1, txPin, 3.3);
  if (!m) return;
  const st = M.stateOf(m);
  if (!st.log) st.log = [];
  st.rxPartial = (st.rxPartial || '') + text;
  const parts = st.rxPartial.split('\n');
  st.rxPartial = parts.pop();
  for (const p of parts) st.log.push({ dir: 'in', text: p.replace(/\r$/, '') });
  if (st.log.length > 200) st.log.splice(0, st.log.length - 200);
}

/** SSD1306 OLED: çizim işlemleri listesi olarak tutulur; display() ile ekrana aktarılır. */
function oledDevice(rt, M, w, h, fmtPrint) {
  let addr = 0x3c;
  let ops = [];
  let cx = 0;
  let cy = 0;
  let size = 1;
  let color = 1;
  let invert = false;
  let warned = false;
  // Doğrudan hattaki ekran: kartın belleği, adrese göre
  const dev = () => {
    if (!rt.st.oled) rt.st.oled = new Map();
    let d = rt.st.oled.get(addr);
    if (!d) rt.st.oled.set(addr, (d = { shown: [], invert: false }));
    return d;
  };
  // Çoklayıcı (TCA9548A) arkasındaki ekranlar: her birinin kendi belleği var, veri yalnız kanalı seçili olana gider
  if (!rt.st.oledAt) rt.st.oledAt = new Map();
  const { oledAt } = rt.st;
  const mine = (c) => Number(c.props.addr) === addr;
  const panels = () => M.i2cMuxed('oled', 3, 2, true, mine);
  const each = (f) => {
    f(dev());
    for (const c of panels()) {
      if (oledAt.has(c.id)) f(oledAt.get(c.id));
      else if (!warned) {
        warned = true;
        rt.serialWrite(`⚠ ${c.label}: bu kanal seçiliyken begin() çağrılmadı; ekran açılmadığı için boş kalır.\n`);
      }
    }
  };
  const text = (s) => {
    for (const line of String(s).split(/(\n)/)) {
      if (line === '\n') {
        cx = 0;
        cy += 8 * size;
        continue;
      }
      if (!line) continue;
      ops.push({ op: 'text', x: cx, y: cy, size, color, s: line });
      cx += line.length * 6 * size;
    }
  };
  return {
    begin: ([vcc, a = 0x3c]) => {
      addr = a;
      dev();
      for (const c of panels()) oledAt.set(c.id, { shown: [], invert: false });
      if (!M.i2cFind('oled', 3, 2, mine)) {
        rt.serialWrite(`⚠ OLED (0x${addr.toString(16).toUpperCase()}) bulunamadı: ${M.i2cHint('oled', 3, 2, mine, 'VCC/GND ve SDA/SCL bağlı mı?')}\n`);
        return 0;
      }
      return 1;
    },
    clearDisplay: () => {
      ops = [];
    },
    display: () => {
      each((d) => {
        d.shown = ops.slice();
      });
    },
    invertDisplay: ([v]) => {
      invert = !!v;
      each((d) => {
        d.invert = invert;
      });
    },
    setTextSize: ([s]) => {
      size = Math.max(1, Math.trunc(s));
    },
    setTextColor: ([c]) => {
      color = c;
    },
    setCursor: ([x, y]) => {
      cx = x;
      cy = y;
    },
    print: (args, n) => {
      text(fmtPrint(args, n));
      return 0;
    },
    println: (args, n) => {
      text(`${args.length ? fmtPrint(args, n) : ''}\n`);
      return 0;
    },
    write: ([ch]) => {
      text(typeof ch === 'number' ? String.fromCharCode(ch) : ch);
      return 1;
    },
    drawPixel: ([x, y, c = 1]) => ops.push({ op: 'pixel', x, y, color: c }),
    drawLine: ([x0, y0, x1, y1, c = 1]) => ops.push({ op: 'line', x0, y0, x1, y1, color: c }),
    drawFastHLine: ([x, y, len, c = 1]) => ops.push({ op: 'line', x0: x, y0: y, x1: x + len - 1, y1: y, color: c }),
    drawFastVLine: ([x, y, len, c = 1]) => ops.push({ op: 'line', x0: x, y0: y, x1: x, y1: y + len - 1, color: c }),
    drawRect: ([x, y, ww, hh, c = 1]) => ops.push({ op: 'rect', x, y, w: ww, h: hh, color: c }),
    fillRect: ([x, y, ww, hh, c = 1]) => ops.push({ op: 'fillrect', x, y, w: ww, h: hh, color: c }),
    drawRoundRect: ([x, y, ww, hh, r, c = 1]) => ops.push({ op: 'rect', x, y, w: ww, h: hh, color: c }),
    fillRoundRect: ([x, y, ww, hh, r, c = 1]) => ops.push({ op: 'fillrect', x, y, w: ww, h: hh, color: c }),
    drawCircle: ([x, y, r, c = 1]) => ops.push({ op: 'circle', x, y, r, color: c }),
    fillCircle: ([x, y, r, c = 1]) => ops.push({ op: 'fillcircle', x, y, r, color: c }),
    drawTriangle: ([x0, y0, x1, y1, x2, y2, c = 1]) => {
      ops.push({ op: 'line', x0, y0, x1, y1, color: c }, { op: 'line', x0: x1, y0: y1, x1: x2, y1: y2, color: c }, { op: 'line', x0: x2, y0: y2, x1: x0, y1: y0, color: c });
    },
    width: () => w,
    height: () => h,
    setRotation: () => {},
    dim: () => {},
    ssd1306_command: () => {},
  };
}

/** MicroPython ssd1306 modülü (Pico). */
export function microSsd1306(rt, fn) {
  const M = moduleHelpers(rt);
  const ident = (args) => args;
  const mk = fn(([w, h, i2c], kw) => {
    const d = oledDevice(rt, M, w, h, (a) => String(a[0]));
    d.begin([2, kw.addr ?? 0x3c]);
    return pyObj('SSD1306_I2C', {
      width: w,
      height: h,
      fill: fn(([c]) => (c ? d.fillRect([0, 0, w, h, 1]) : d.clearDisplay(), null)),
      text: fn(([s, x, y, c = 1]) => {
        d.setCursor([x, y]);
        d.setTextColor([c]);
        d.print([String(s)], { args: [] });
        return null;
      }),
      pixel: fn(([x, y, c = 1]) => (d.drawPixel([x, y, c]), null)),
      line: fn(([x0, y0, x1, y1, c]) => (d.drawLine([x0, y0, x1, y1, c]), null)),
      hline: fn(([x, y, l, c]) => (d.drawFastHLine([x, y, l, c]), null)),
      vline: fn(([x, y, l, c]) => (d.drawFastVLine([x, y, l, c]), null)),
      rect: fn(([x, y, ww, hh, c, f]) => ((f ? d.fillRect : d.drawRect)([x, y, ww, hh, c]), null)),
      fill_rect: fn(([x, y, ww, hh, c]) => (d.fillRect([x, y, ww, hh, c]), null)),
      ellipse: fn(([x, y, rx, ry, c, f]) => ((f ? d.fillCircle : d.drawCircle)([x, y, rx, c]), null)),
      show: fn(() => (d.display(), null)),
      invert: fn(([v]) => (d.invertDisplay([v]), null)),
      poweron: fn(() => null),
      poweroff: fn(() => null),
      contrast: fn(() => null),
    });
  });
  void ident;
  return pyObj('module', { SSD1306_I2C: mk });
}

// ---------------------------------------------------------------- v9: IoT kütüphaneleri

const IOT_CONSTS = {
  FILE_WRITE: 0x4613,
  FILE_READ: 0x01,
  O_READ: 0x01,
  O_WRITE: 0x02,
  O_APPEND: 0x04,
  O_CREAT: 0x10,
  RF24_PA_MIN: 0,
  RF24_PA_LOW: 1,
  RF24_PA_HIGH: 2,
  RF24_PA_MAX: 3,
  RF24_250KBPS: 2,
  RF24_1MBPS: 0,
  RF24_2MBPS: 1,
  BMP280_ADDRESS: 0x77,
  BMP280_ADDRESS_ALT: 0x76,
  __DATE__: (() => {
    const d = new Date();
    const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()];
    return `${m} ${String(d.getDate()).padStart(2, ' ')} ${d.getFullYear()}`;
  })(),
  __TIME__: (() => {
    const d = new Date();
    return [d.getHours(), d.getMinutes(), d.getSeconds()].map((v) => String(v).padStart(2, '0')).join(':');
  })(),
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** RTClib DateTime nesnesi (alanlar yerel saat; içeride UTC ile tutulur) */
export function dateTimeOf(unix) {
  const d = new Date(Math.round(unix) * 1000);
  return {
    __dt: true,
    __unix: Math.round(unix),
    year: () => d.getUTCFullYear(),
    month: () => d.getUTCMonth() + 1,
    day: () => d.getUTCDate(),
    hour: () => d.getUTCHours(),
    minute: () => d.getUTCMinutes(),
    second: () => d.getUTCSeconds(),
    dayOfTheWeek: () => d.getUTCDay(),
    unixtime: () => Math.round(unix),
    secondstime: () => Math.round(unix) - 946684800,
    timestamp: () => d.toISOString().slice(0, 19),
    isValid: () => 1,
  };
}

function makeDateTime(args) {
  if (args.length >= 2 && typeof args[0] === 'string') {
    // DateTime(F(__DATE__), F(__TIME__)) → "Dec  1 2026", "12:34:56"
    const m = /^([A-Za-z]{3})\s+(\d+)\s+(\d{4})$/.exec(args[0].trim());
    const t = /^(\d+):(\d+):(\d+)$/.exec(String(args[1]).trim());
    if (m && t) return dateTimeOf(Date.UTC(+m[3], MONTHS.indexOf(m[1]), +m[2], +t[1], +t[2], +t[3]) / 1000);
  }
  if (args.length === 1 && typeof args[0] === 'object' && args[0]?.__dt) return dateTimeOf(args[0].__unix);
  if (args.length <= 1) return dateTimeOf(Number(args[0]) || 0);
  const [y, mo = 1, d = 1, h = 0, mi = 0, sec = 0] = args.map(Number);
  return dateTimeOf(Date.UTC(y < 100 ? 2000 + y : y, mo - 1, d, h, mi, sec) / 1000);
}

/** Yerel saati "UTC gibi" tutan unix zamanı (DateTime alanları yerel saati göstersin) */
const localUnixNow = () => Date.now() / 1000 - new Date().getTimezoneOffset() * 60;

function iotClasses(rt, M, L) {
  const simTime = () => rt.sim?.time ?? rt.time;
  const radios = () => {
    if (!rt.sim) return new Map();
    if (!rt.sim.radioNodes) rt.sim.radioNodes = new Map();
    return rt.sim.radioNodes;
  };
  const copy = (v) => (Array.isArray(v) ? v.map(copy) : v && typeof v === 'object' ? { ...v } : v);
  return {
    MFRC522: ([ss, rst]) => {
      let mod = null;
      let halted = null; // HaltA sonrası aynı kart yeniden okunmaz (kart çekilene kadar)
      const uid = { size: 0, uidByte: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], sak: 0 };
      const reader = () => {
        const m = M.find('rc522', 0, ss, 2.5);
        return m && M.spiOk(m, 1, 2, 3) ? m : null;
      };
      const card = () => {
        const m = reader();
        mod = m || mod;
        const c = m ? m.props.card : 'none';
        return c && c !== 'none' ? c : null;
      };
      return {
        PCD_Init: (args, n) => {
          mod = reader();
          if (!mod) rt.serialWrite('⚠ RC522 bulunamadı: SDA pini, SPI hattı (11/12/13) ve 3.3V beslemesini kontrol et.\n');
          void rst;
          void n;
        },
        PCD_DumpVersionToSerial: () =>
          rt.serialWrite(mod ? 'Firmware Version: 0x92 = v2.0\n' : 'Firmware Version: 0x0 = (unknown)\nWARNING: Communication failure, is the MFRC522 properly connected?\n'),
        PCD_SetAntennaGain: () => undefined,
        PICC_IsNewCardPresent: () => {
          const c = card();
          if (!c) {
            halted = null;
            return 0;
          }
          rt.time += 0.002;
          return halted === c ? 0 : 1;
        },
        PICC_ReadCardSerial: () => {
          const c = card();
          if (!c) return 0;
          const bytes = c.split(/\s+/).map((h) => parseInt(h, 16));
          uid.size = bytes.length;
          bytes.forEach((b, i) => (uid.uidByte[i] = b));
          uid.sak = 0x08;
          return 1;
        },
        PICC_HaltA: () => {
          halted = card();
        },
        PCD_StopCrypto1: () => undefined,
        PICC_GetType: () => 4,
        PICC_GetTypeName: () => 'MIFARE 1KB',
        uid,
      };
    },
    RF24: ([ce, csn]) => {
      const node = {
        channel: 76,
        writePipe: null,
        readPipes: new Set(),
        listening: false,
        inbox: [],
        ok: false,
        board: rt.comp?.id,
      };
      let mod = null;
      const others = () => [...radios().values()].filter((o) => o !== node);
      const key = (a) => (Array.isArray(a) ? a.join(',') : String(a));
      return {
        begin: () => {
          mod = M.find('nrf24', 2, ce, 1.9);
          if (mod && !M.spiOk(mod, 4, 5, 6)) mod = null;
          node.ok = !!mod;
          if (mod) radios().set(`${rt.comp?.id}:${ce}`, node);
          else rt.serialWrite('⚠ nRF24L01 bulunamadı: CE/CSN pinleri, SPI hattı ve 3,3 V beslemesini kontrol et.\n');
          void csn;
          return node.ok ? 1 : 0;
        },
        isChipConnected: () => (node.ok ? 1 : 0),
        setChannel: ([ch]) => {
          node.channel = Number(ch) || 0;
        },
        getChannel: () => node.channel,
        setPALevel: () => undefined,
        setDataRate: () => 1,
        setRetries: () => undefined,
        setAutoAck: () => undefined,
        setPayloadSize: () => undefined,
        enableDynamicPayloads: () => undefined,
        openWritingPipe: ([addr]) => {
          node.writePipe = key(addr);
        },
        openReadingPipe: ([n, addr]) => {
          void n;
          node.readPipes.add(key(addr));
        },
        startListening: () => {
          node.listening = true;
        },
        stopListening: () => {
          node.listening = false;
        },
        write: ([data]) => {
          if (!node.ok || node.writePipe == null) return 0;
          rt.time += 0.001;
          let ack = 0;
          for (const o of others()) {
            if (!o.ok || !o.listening || o.channel !== node.channel || !o.readPipes.has(node.writePipe)) continue;
            if (o.inbox.length < 3) o.inbox.push(copy(data));
            ack = 1;
          }
          if (mod) {
            const st = M.stateOf(mod);
            st.tx = (st.tx || 0) + 1;
          }
          return ack;
        },
        available: () => (node.ok && node.inbox.length ? 1 : 0),
        read: (args, n, refs) => {
          const v = node.inbox.shift();
          if (v === undefined) return;
          // dizi alıcı: elemanlar yerinde doldurulur; tek değişken: atanır
          if (Array.isArray(args[0])) for (let i = 0; i < args[0].length; i++) args[0][i] = Array.isArray(v) ? (v[i] ?? args[0][i]) : i ? args[0][i] : v;
          else if (refs?.[0]) refs[0](v);
          if (mod) {
            const st = M.stateOf(mod);
            st.rx = (st.rx || 0) + 1;
          }
        },
        flush_rx: () => {
          node.inbox.length = 0;
        },
        printDetails: () => rt.serialWrite(`STATUS = ${node.ok ? '0x0e' : '0x00'} RF_CH = 0x${node.channel.toString(16)}\n`),
      };
    },
    RTC_DS3231: () => rtcClass('ds3231'),
    RTC_DS1307: () => rtcClass('ds3231'),
    Adafruit_BMP280: () => {
      let mod = null;
      let addr = 0x77;
      const get = () => (mod = M.i2cFind('bmp280', 3, 2, (c) => c.props.addr === addr) || null);
      return {
        begin: ([a = 0x77] = []) => {
          addr = a;
          return get() ? 1 : 0;
        },
        setSampling: () => undefined,
        readTemperature: () => (get() ? Number(mod.props.temp) + 0.01 * Math.sin(simTime() * 3) : NaN),
        readPressure: () => (get() ? Number(mod.props.pressure) * 100 + 2 * Math.sin(simTime() * 2) : NaN),
        readAltitude: ([sea = 1013.25] = []) => (get() ? 44330 * (1 - Math.pow(Number(mod.props.pressure) / sea, 1 / 5.255)) : NaN),
      };
    },
    QMC5883LCompass: () => {
      let mod = null;
      let h = 0;
      const get = () => (mod = M.i2cFind('qmc5883', 3, 2) || null);
      const field = (k) => Math.round(k * 1200);
      return {
        init: () => {
          get();
        },
        read: () => {
          if (get()) h = ((Number(mod.props.heading) % 360) + 360) % 360;
        },
        setCalibration: () => undefined,
        setCalibrationOffsets: () => undefined,
        setCalibrationScales: () => undefined,
        setSmoothing: () => undefined,
        setADDR: () => undefined,
        setMagneticDeclination: () => undefined,
        getX: () => (mod ? field(Math.cos((h * Math.PI) / 180)) : 0),
        getY: () => (mod ? field(Math.sin((h * Math.PI) / 180)) : 0),
        getZ: () => (mod ? -420 : 0),
        getAzimuth: () => (mod ? Math.round(h) % 360 : 0),
        getBearing: ([a]) => Math.round((((Number(a) % 360) + 360) % 360) / 22.5) % 16,
      };
    },
    TinyGPSPlus: () => tinyGps(() => rt.time * 1000),
    BH1750: () => {
      let mod = null;
      const get = () => (mod = M.i2cFind('bh1750', 3, 2) || null);
      return {
        begin: () => (get() ? 1 : 0),
        configure: () => undefined,
        readLightLevel: () => (get() ? Math.round(Number(mod.props.lux) * 10) / 10 : -2),
      };
    },
  };

  function rtcClass(type) {
    let mod = null;
    const get = () => (mod = M.i2cFind(type, 3, 2) || null);
    const state = () => {
      const st = M.stateOf(mod);
      if (st.base == null) {
        const src = mod.props.source;
        const start = src && src !== 'pc' ? Date.parse(`${src}Z`) / 1000 : localUnixNow();
        st.base = start - simTime();
      }
      return st;
    };
    return {
      begin: () => (get() ? 1 : 0),
      lostPower: () => 0,
      isrunning: () => (get() ? 1 : 0),
      now: () => {
        if (!get()) {
          // gerçek kartta da modül yokken I2C 0xFF okunur → anlamsız tarih (2165.165.165 165:165:85)
          return {
            __dt: true,
            __unix: 0,
            year: () => 2165,
            month: () => 165,
            day: () => 165,
            hour: () => 165,
            minute: () => 165,
            second: () => 85,
            dayOfTheWeek: () => 0,
            unixtime: () => 0,
            secondstime: () => 0,
            timestamp: () => '2165-165-165T165:165:85',
            isValid: () => 0,
          };
        }
        return dateTimeOf(state().base + simTime());
      },
      adjust: ([dt]) => {
        if (!get()) return;
        const u = dt?.__dt ? dt.__unix : Number(dt) || 0;
        state().base = u - simTime();
      },
      getTemperature: () => (get() ? Math.round(Number(mod.props.temp) * 4) / 4 : 0),
    };
  }
}

/** SD kütüphanesi: dosyalar SD kart modülünün özelliklerinde (devreyle birlikte kaydedilir) tutulur */
function sdObject(rt, M, L, fmtPrint) {
  let mod = null;
  let cs = null;
  const card = () => {
    const m = cs != null ? M.find('sdcard', 5, cs, 3) : null;
    mod = m;
    return m && m.props.inserted !== false ? m : null;
  };
  const files = () => {
    if (!mod.props.files || typeof mod.props.files !== 'object') mod.props.files = {};
    return mod.props.files;
  };
  const norm = (n) => String(n || '').replace(/^\/+/, '');
  const busy = () => {
    const st = M.stateOf(mod);
    st.busy = true;
    clearTimeout(st._t);
    st._t = setTimeout(() => (st.busy = false), 150);
  };
  const openFile = (name, mode) => {
    if (!card()) return 0;
    const fs = files();
    const n = norm(name);
    const write = mode !== 0x01;
    if (!write && !(n in fs)) return 0;
    if (write && !(n in fs)) fs[n] = '';
    let pos = 0;
    let open = true;
    const text = () => fs[n] ?? '';
    const add = (s) => {
      if (!open || !write) return 0;
      if (String(fs[n]).length + String(s).length > 200000) throw new CodeError('SD kart doldu (simülasyon sınırı 200 KB/dosya).', rt.line);
      fs[n] = text() + s;
      busy();
      return String(s).length;
    };
    const f = {
      __file: true,
      print: (args, nd) => add(fmtPrint(args, nd)),
      println: (args, nd) => add(`${args.length ? fmtPrint(args, nd) : ''}\r\n`),
      write: ([v]) => add(typeof v === 'string' ? v : String.fromCharCode(v)),
      read: () => {
        const t = text();
        return pos < t.length ? t.charCodeAt(pos++) : -1;
      },
      peek: () => {
        const t = text();
        return pos < t.length ? t.charCodeAt(pos) : -1;
      },
      available: () => Math.max(0, text().length - pos),
      readStringUntil: ([ch]) => {
        const t = text();
        const c = typeof ch === 'number' ? String.fromCharCode(ch) : String(ch);
        const i = t.indexOf(c, pos);
        const out = t.slice(pos, i < 0 ? t.length : i);
        pos = i < 0 ? t.length : i + 1;
        return out;
      },
      readString: () => {
        const out = text().slice(pos);
        pos = text().length;
        return out;
      },
      seek: ([p]) => {
        pos = Math.max(0, Math.min(text().length, Number(p) || 0));
        return 1;
      },
      position: () => pos,
      size: () => text().length,
      name: () => n,
      flush: () => undefined,
      close: () => {
        open = false;
      },
    };
    return f;
  };
  return {
    begin: ([pin = 10], n) => {
      cs = pin;
      if (!card()) {
        rt.serialWrite(mod ? '⚠ SD kart takılı değil.\n' : '⚠ SD kart modülü bulunamadı: CS pini, SPI hattı (11/12/13) ve 5 V beslemeyi kontrol et.\n');
        return 0;
      }
      void L(n);
      return 1;
    },
    open: ([name, mode = 0x01]) => openFile(name, mode),
    exists: ([name]) => (card() && norm(name) in files() ? 1 : 0),
    remove: ([name]) => {
      if (!card()) return 0;
      const fs = files();
      const n = norm(name);
      if (!(n in fs)) return 0;
      delete fs[n];
      return 1;
    },
    mkdir: () => (card() ? 1 : 0),
  };
}

/** TinyGPSPlus: NMEA ($GPRMC, $GPGGA) ayrıştırıcı; sağlama toplamı yanlış cümleler atılır */
/** now: ms cinsinden kart saati (konumun yaşı için). */
export function tinyGps(now = () => 0) {
  let buf = '';
  let chars = 0;
  let passed = 0;
  let failed = 0;
  const loc = { valid: false, updated: false, lat: 0, lng: 0, at: 0 };
  const val = { sats: 0, satsValid: false, speed: 0, speedValid: false, alt: 0, altValid: false, hdop: 0, h: 0, m: 0, s: 0, timeValid: false, d: 0, mo: 0, y: 2000, dateValid: false };
  const coord = (v, hemi) => {
    if (!v) return NaN;
    const dot = v.indexOf('.');
    const x = Number(v.slice(0, dot - 2)) + Number(v.slice(dot - 2)) / 60;
    return hemi === 'S' || hemi === 'W' ? -x : x;
  };
  const sentence = (line) => {
    const star = line.lastIndexOf('*');
    if (line[0] !== '$' || star < 0) return false;
    const body = line.slice(1, star);
    let x = 0;
    for (const ch of body) x ^= ch.charCodeAt(0);
    if (x !== parseInt(line.slice(star + 1, star + 3), 16)) {
      failed++;
      return false;
    }
    passed++;
    const f = body.split(',');
    const time = (t) => {
      if (t && t.length >= 6) Object.assign(val, { h: +t.slice(0, 2), m: +t.slice(2, 4), s: +t.slice(4, 6), timeValid: true });
    };
    if (f[0].endsWith('RMC')) {
      time(f[1]);
      if (f[9]?.length === 6) Object.assign(val, { d: +f[9].slice(0, 2), mo: +f[9].slice(2, 4), y: 2000 + +f[9].slice(4, 6), dateValid: true });
      if (f[2] === 'A') {
        Object.assign(loc, { valid: true, updated: true, lat: coord(f[3], f[4]), lng: coord(f[5], f[6]), at: now() });
        Object.assign(val, { speed: (Number(f[7]) || 0) * 1.852, speedValid: true });
      }
    } else if (f[0].endsWith('GGA')) {
      time(f[1]);
      Object.assign(val, { sats: Number(f[7]) || 0, satsValid: true, hdop: Number(f[8]) || 0 });
      if (f[6] !== '0' && f[2]) Object.assign(val, { alt: Number(f[9]) || 0, altValid: true });
    }
    return true;
  };
  const upd = () => () => {
    const u = loc.updated;
    loc.updated = false;
    return u ? 1 : 0;
  };
  return {
    encode: ([c]) => {
      const ch = typeof c === 'number' ? String.fromCharCode(c) : String(c ?? '');
      chars += ch.length;
      let done = 0;
      for (const k of ch) {
        if (k === '\n') {
          if (sentence(buf.trim())) done = 1;
          buf = '';
        } else if (k !== '\r') buf = (buf + k).slice(-120);
      }
      return done;
    },
    location: { isValid: () => (loc.valid ? 1 : 0), isUpdated: upd(), lat: () => (loc.valid ? loc.lat : 0), lng: () => (loc.valid ? loc.lng : 0), age: () => (loc.valid ? Math.max(0, Math.round(now() - loc.at)) : 4294967295) },
    satellites: { value: () => val.sats, isValid: () => (val.satsValid ? 1 : 0) },
    speed: { kmph: () => val.speed, mps: () => val.speed / 3.6, knots: () => val.speed / 1.852, isValid: () => (val.speedValid ? 1 : 0) },
    altitude: { meters: () => val.alt, isValid: () => (val.altValid ? 1 : 0) },
    hdop: { value: () => Math.round(val.hdop * 100), hdop: () => val.hdop },
    time: { hour: () => val.h, minute: () => val.m, second: () => val.s, isValid: () => (val.timeValid ? 1 : 0) },
    date: { day: () => val.d, month: () => val.mo, year: () => val.y, isValid: () => (val.dateValid ? 1 : 0) },
    charsProcessed: () => chars,
    passedChecksum: () => passed,
    failedChecksum: () => failed,
  };
}

// ---------------------------------------------------------------- Wi-Fi (ESP32): WiFi, WebServer, PubSubClient

const WIFI_CONSTS = {
  WL_IDLE_STATUS: WL.IDLE,
  WL_NO_SSID_AVAIL: WL.NO_SSID,
  WL_CONNECTED: WL.CONNECTED,
  WL_CONNECT_FAILED: WL.FAILED,
  WL_DISCONNECTED: WL.DISCONNECTED,
  WIFI_STA: 1,
  WIFI_AP: 2,
  WIFI_AP_STA: 3,
  WIFI_OFF: 0,
  HTTP_ANY: HTTP.ANY,
  HTTP_GET: HTTP.GET,
  HTTP_POST: HTTP.POST,
  HTTP_PUT: HTTP.PUT,
  HTTP_DELETE: HTTP.DELETE,
  MQTT_CONNECTED: 0,
  MQTT_DISCONNECTED: -1,
  MQTT_CONNECT_FAILED: -2,
};

/** ESP32'nin Wi-Fi nesnesi ve sınıfları. Simülasyon yoksa (birim testi) yerel sahte ağ kullanılır. */
function wifiLibs(rt, L) {
  const isEsp = rt.spec.family === 'esp32';
  const sim = () => {
    if (rt.sim) return rt.sim;
    if (!rt._wifiSim) rt._wifiSim = { time: 0, circuit: { components: [] } };
    rt._wifiSim.time = rt.time;
    return rt._wifiSim;
  };
  const comp = rt.comp || { id: `rt${Math.random().toString(36).slice(2, 8)}`, type: 'esp32' };
  const host = () => hostOf(sim(), comp);
  const need = (what, n) => {
    if (!isEsp) throw new CodeError(`${what} yalnızca ESP32 kartında çalışır (bu kartta Wi-Fi yok).`, L(n));
  };
  const hint = new Set();
  const once = (k, text) => {
    if (hint.has(k)) return;
    hint.add(k);
    rt.serialWrite(text);
  };
  let pending = null; // { ssid, pass, at }
  let ssidNow = '';
  const refresh = () => {
    const h = host();
    if (pending && rt.time >= pending.at) {
      const net = wifiNet(sim());
      const ap = net.aps.find((a) => a.ssid === pending.ssid && a.ip == null) || net.aps.find((a) => a.ssid === pending.ssid);
      if (!ap) {
        h.status = WL.NO_SSID;
        once('ssid', `⚠ '${pending.ssid}' adlı ağ bulunamadı. Simülasyondaki ağ: ${DEFAULT_AP.ssid} (şifre: ${DEFAULT_AP.pass}).\n`);
      } else if ((ap.pass || '') !== (pending.pass || '')) {
        h.status = WL.FAILED;
        once('pass', `⚠ '${pending.ssid}' ağının şifresi yanlış. Simülasyondaki şifre: ${ap.pass}.\n`);
      } else {
        h.status = WL.CONNECTED;
        if (!h.ip) h.ip = ap.ip ? ap.ip.replace(/\.1$/, `.${100 + (net.nextIp++ % 100)}`) : allocIp(sim());
        ssidNow = pending.ssid;
        net.version++;
      }
      pending = null;
    }
    return h;
  };
  const MAC = () => {
    let x = 0;
    for (const ch of String(comp.id)) x = (x * 31 + ch.charCodeAt(0)) >>> 0;
    const b = [0x24, 0x6f, 0x28, (x >> 16) & 255, (x >> 8) & 255, x & 255];
    return b.map((v) => v.toString(16).padStart(2, '0').toUpperCase()).join(':');
  };

  const WiFi = {
    mode: () => 1,
    setHostname: () => 1,
    getHostname: () => `esp32-${String(comp.id)}`,
    setAutoReconnect: () => 1,
    setSleep: () => 1,
    begin: ([ssid = '', pass = ''] = [], n) => {
      need('WiFi', n);
      const h = host();
      h.status = WL.DISCONNECTED;
      pending = { ssid: String(ssid), pass: String(pass), at: rt.time + CONNECT_TIME };
      return WL.DISCONNECTED;
    },
    status: () => refresh().status,
    isConnected: () => (refresh().status === WL.CONNECTED ? 1 : 0),
    disconnect: () => {
      const h = host();
      h.status = WL.DISCONNECTED;
      pending = null;
      wifiNet(sim()).version++;
      return 1;
    },
    reconnect: () => 1,
    localIP: () => {
      const h = refresh();
      return h.status === WL.CONNECTED && h.ip ? h.ip : '0.0.0.0';
    },
    gatewayIP: () => '192.168.4.1',
    subnetMask: () => '255.255.255.0',
    SSID: () => (refresh().status === WL.CONNECTED ? ssidNow : ''),
    RSSI: () => (refresh().status === WL.CONNECTED ? -52 - Math.round(4 * Math.sin(rt.time)) : 0),
    macAddress: () => MAC(),
    softAP: ([ssid = 'ESP32', pass = ''] = [], n) => {
      need('WiFi', n);
      const net = wifiNet(sim());
      const h = host();
      h.ap = { ssid: String(ssid), pass: String(pass), ip: '192.168.4.1', rssi: -40, owner: comp.id };
      h.ip = '192.168.4.1';
      net.aps = net.aps.filter((a) => a.owner !== comp.id);
      net.aps.push(h.ap);
      net.version++;
      return 1;
    },
    softAPIP: () => host().ap?.ip || '0.0.0.0',
    softAPgetStationNum: () => 0,
    scanNetworks: () => wifiNet(sim()).aps.length,
    // WiFi.SSID(i) gibi taramalar için ayrı adlar
    scanSSID: ([i]) => wifiNet(sim()).aps[i]?.ssid ?? '',
  };
  WiFi.toString = () => 'WiFi';

  const classes = {
    WebServer: ([port = 80] = [], n) => {
      need('WebServer', n);
      const s = { port: Number(port) || 80, routes: [], notFound: null, started: false, queue: [], cur: null, resp: null, served: 0 };
      const match = (req) => s.routes.find((r) => r.path === req.path && (r.method === HTTP.ANY || r.method === req.method));
      const send = ([code = 200, type = 'text/html', body = ''] = []) => {
        if (!s.cur) return;
        s.resp = { code: Number(code) || 200, type: String(type), body: String(body), headers: { ...(s.resp?.headers || {}) } };
      };
      return {
        on: (args, nn) => {
          const [path, a, b] = args;
          const fn = b !== undefined ? b : a;
          const method = b !== undefined ? Number(a) : HTTP.ANY;
          if (!fn || !fn.fnName) throw new CodeError('server.on: ikinci argüman bir fonksiyon adı olmalı (ör. server.on("/", anaSayfa);).', L(nn));
          s.routes = s.routes.filter((r) => !(r.path === String(path) && r.method === method));
          s.routes.push({ path: String(path), method, fn });
        },
        onNotFound: ([fn]) => {
          s.notFound = fn;
        },
        begin: () => {
          const h = host();
          h.servers.set(s.port, s);
          s.started = true;
          wifiNet(sim()).version++;
        },
        stop: () => {
          s.started = false;
        },
        close: () => {
          s.started = false;
        },
        handleClient: () => {
          if (!s.started || !s.queue.length) return;
          const req = s.queue.shift();
          s.cur = req;
          s.resp = null;
          rt.time += 0.002;
          try {
            const r = match(req);
            if (r) rt.interp.callFunction(r.fn);
            else if (s.notFound) rt.interp.callFunction(s.notFound);
            else s.resp = { code: 404, type: 'text/plain', body: `Not found: ${req.path}`, headers: {} };
            s.served++;
            req.resolve(
              s.resp
                ? { ...s.resp, ms: Math.max(1, Math.round((sim().time - req.t0) * 1000)) }
                : { code: 0, error: `İşleyici yanıt göndermedi: ${req.path} için server.send(…) çağrılmadı.` },
            );
          } catch (e) {
            req.resolve({ code: 500, type: 'text/plain', body: `Kartta hata: ${e.message}` });
            throw e;
          } finally {
            s.cur = null;
            wifiNet(sim()).version++;
          }
        },
        send: (args) => send(args),
        send_P: (args) => send(args),
        sendHeader: ([k, v]) => {
          if (!s.cur) return;
          s.resp = s.resp || { code: 200, type: 'text/html', body: '', headers: {} };
          s.resp.headers[String(k)] = String(v);
        },
        setContentLength: () => undefined,
        arg: ([k]) => {
          if (!s.cur) return '';
          if (typeof k === 'number') return Object.values(s.cur.params)[k] ?? '';
          return s.cur.params[String(k)] ?? '';
        },
        argName: ([i]) => (s.cur ? (Object.keys(s.cur.params)[i] ?? '') : ''),
        hasArg: ([k]) => (s.cur && String(k) in s.cur.params ? 1 : 0),
        args: () => (s.cur ? Object.keys(s.cur.params).length : 0),
        uri: () => s.cur?.path ?? '',
        method: () => s.cur?.method ?? HTTP.GET,
        client: () => ({ remoteIP: () => '192.168.4.2' }),
      };
    },
    WiFiClient: () => ({ __wifiClient: true, connected: () => (host().status === WL.CONNECTED ? 1 : 0), stop: () => undefined }),
    PubSubClient: (args, n) => {
      need('PubSubClient', n);
      let id = null;
      let cb = null;
      let server = null;
      let stateCode = -1;
      const broker = () => wifiNet(sim()).broker;
      const alive = () => id && broker().clients.has(id) && host().status === WL.CONNECTED;
      return {
        setServer: ([h, port = 1883]) => {
          server = { host: String(h), port: Number(port) };
        },
        setCallback: ([fn]) => {
          cb = fn;
        },
        setBufferSize: () => 1,
        setKeepAlive: () => undefined,
        connect: ([cid = 'esp32'] = []) => {
          rt.time += 0.05;
          if (refresh().status !== WL.CONNECTED) {
            stateCode = -2;
            once('mqttwifi', '⚠ MQTT bağlanamadı: önce Wi-Fi\'ye bağlan (WiFi.status() == WL_CONNECTED).\n');
            return 0;
          }
          if (!server) {
            stateCode = -2;
            once('mqttsrv', '⚠ MQTT: önce mqtt.setServer("broker.arcyra.local", 1883) çağır.\n');
            return 0;
          }
          id = String(cid);
          broker().connect(id, comp.id);
          stateCode = 0;
          return 1;
        },
        connected: () => (alive() ? 1 : 0),
        state: () => (alive() ? 0 : stateCode === 0 ? -1 : stateCode),
        disconnect: () => {
          if (id) broker().disconnect(id);
          stateCode = -1;
        },
        subscribe: ([topic]) => (alive() && broker().subscribe(id, String(topic)) ? 1 : 0),
        unsubscribe: ([topic]) => {
          if (alive()) broker().unsubscribe(id, String(topic));
          return 1;
        },
        publish: ([topic, payload = '', retain = 0]) => {
          if (!alive()) return 0;
          rt.time += 0.002;
          broker().publish(String(topic), typeof payload === 'number' && !Number.isInteger(payload) ? payload.toFixed(2) : String(payload), id, !!retain);
          return 1;
        },
        loop: () => {
          if (!alive()) return 0;
          const c = broker().clients.get(id);
          while (c.inbox.length) {
            const m = c.inbox.shift();
            if (!cb) continue;
            const bytes = [...m.payload].map((ch) => ch.charCodeAt(0) & 0xff);
            rt.interp.callFunction(cb, [m.topic, bytes, bytes.length]);
          }
          return 1;
        },
      };
    },
  };
  return { WiFi: isEsp ? WiFi : null, classes, consts: WIFI_CONSTS };
}

// ---------------------------------------------------------------- r4c: sensör / ölçüm modülleri

const R4C_CONSTS = {
  DEVICE_DISCONNECTED_C: -127,
  DEVICE_DISCONNECTED_F: -196.6,
  DEVICE_DISCONNECTED_RAW: -7040,
  NAN: NaN,
  INFINITY: Infinity,
  // Adafruit_ADS1X15: PGA kazancı (config yazmacındaki değerler) ve örnekleme hızları
  GAIN_TWOTHIRDS: 0x0000,
  GAIN_ONE: 0x0200,
  GAIN_TWO: 0x0400,
  GAIN_FOUR: 0x0600,
  GAIN_EIGHT: 0x0800,
  GAIN_SIXTEEN: 0x0a00,
  RATE_ADS1115_8SPS: 0x0000,
  RATE_ADS1115_16SPS: 0x0020,
  RATE_ADS1115_32SPS: 0x0040,
  RATE_ADS1115_64SPS: 0x0060,
  RATE_ADS1115_128SPS: 0x0080,
  RATE_ADS1115_250SPS: 0x00a0,
  RATE_ADS1115_475SPS: 0x00c0,
  RATE_ADS1115_860SPS: 0x00e0,
  ADS1X15_ADDRESS: 0x48,
  MCP4725_I2CADDR_DEFAULT: 0x62,
  INA219_ADDRESS: 0x40,
  MLX90614_I2CADDR: 0x5a,
};
const ADS_FS = { 0x0000: 6.144, 0x0200: 4.096, 0x0400: 2.048, 0x0600: 1.024, 0x0800: 0.512, 0x0a00: 0.256 };
const ADS_SPS = { 0x0000: 8, 0x0020: 16, 0x0040: 32, 0x0060: 64, 0x0080: 128, 0x00a0: 250, 0x00c0: 475, 0x00e0: 860 };
const DS_CONV = { 9: 0.09375, 10: 0.1875, 11: 0.375, 12: 0.75 };

/** ADS1115 adresi: ADDR ucu hangi hatta bağlı (GND/boşta 0x48, VDD 0x49, SDA 0x4A, SCL 0x4B) */
function adsAddr(sim, c) {
  const a = sim.netOfTerm(c, 4);
  if (a == null || a < -1) return 0x48;
  if (a === sim.netOfTerm(c, 0)) return 0x49;
  if (a === sim.netOfTerm(c, 3)) return 0x4a;
  if (a === sim.netOfTerm(c, 2)) return 0x4b;
  return 0x48;
}
/** MCP4725 adresi: seçilen taban adres, A0 VDD'ye bağlıysa +1 */
function mcpAddr(sim, c) {
  const a = sim.netOfTerm(c, 4);
  const hi = a != null && a >= -1 && a === sim.netOfTerm(c, 0);
  return (Number(c.props.addr) || 0x62) + (hi ? 1 : 0);
}
/** VL53L0X'in (setAddress ile değişebilen) adresi */
function vlAddr(sim, c) {
  return sim.states.get(c.id)?.addr ?? 0x29;
}

function r4cClasses(rt, M, L) {
  const sim = () => rt.sim;
  const rep = (m) => sim()?.result?.comp.get(m.id) || {};
  const settle = () => {
    // yazılan değer devreye yansısın: bu zaman dilimini bitir, devre yeniden çözülsün
    rt.limit = Math.min(rt.limit ?? Infinity, rt.time);
    if (rt.sim) rt.sim.needSolve = true;
  };
  return {
    // ---- OneWire + DallasTemperature (DS18B20)
    OneWire: ([pin], n) => {
      rt.checkPin(pin, L(n));
      const ow = {
        __pin: pin,
        /** OneWire hattı boşta açık-drenajdır: pini girişe alır (iç pull-up kapalı, PORT LOW) */
        release: (line) => {
          if (rt.pin(pin).mode !== 'in') rt.setMode(pin, 'in', line);
        },
        /** Hat dış pull-up ile HIGH'da mı? (yoksa sensör hiç cevap veremez) */
        busHigh: () => {
          if (!rt.sim) return true;
          const v = rt.read(pin);
          return v != null && v > 0.6 * rt.spec.vcc;
        },
        devices: () => (ow.busHigh() ? M.findAll('ds18b20', 1, pin, 3) : []),
      };
      return {
        __ow: ow,
        reset: () => (ow.devices().length ? 1 : 0),
        reset_search: () => undefined,
        search: () => 0,
        select: () => undefined,
        skip: () => undefined,
        write: () => undefined,
        write_bytes: () => undefined,
        read: () => (ow.busHigh() ? 0xff : 0),
        depower: () => undefined,
      };
    },
    DallasTemperature: ([wire]) => {
      const ow = wire?.__ow;
      let res = 12;
      let wait = true;
      let count = 0;
      let latched = null; // requestTemperatures anındaki ölçümler; null → dönüşüm hiç istenmedi (85 °C)
      let reqT = -1;
      const q = (t) => {
        const step = 0.0625 * 2 ** (12 - res);
        return Math.round(clamp(Number(t), -55, 125) / step) * step;
      };
      const devs = () => (ow ? ow.devices() : []);
      const request = (n, only) => {
        if (!ow) return 0;
        ow.release(L(n));
        const list = devs();
        latched = latched && only != null ? latched.slice() : [];
        list.forEach((m, i) => {
          if (only == null || i === only) latched[i] = q(m.props.temp);
        });
        reqT = rt.time;
        if (wait && list.length) rt.sleep(DS_CONV[res]);
        return list.length ? 1 : 0;
      };
      const tempC = (i) => {
        const list = devs();
        if (!(i >= 0 && i < list.length)) return -127;
        if (!latched) return 85; // açılış (power-on reset) değeri
        return latched[i] ?? 85;
      };
      return {
        begin: (args, n) => {
          if (ow) ow.release(L(n));
          count = devs().length;
        },
        getDeviceCount: () => count,
        getDS18Count: () => count,
        isParasitePowerMode: () => 0,
        setResolution: (args) => {
          const bits = Number(args.length > 1 ? args[1] : args[0]);
          res = clamp(Math.round(bits) || 12, 9, 12);
          return 1;
        },
        getResolution: () => res,
        setWaitForConversion: ([v]) => {
          wait = !!v;
        },
        getWaitForConversion: () => (wait ? 1 : 0),
        millisToWaitForConversion: ([bits] = []) => Math.round(DS_CONV[clamp(Number(bits) || res, 9, 12)] * 1000),
        isConversionComplete: () => (reqT < 0 || rt.time - reqT >= DS_CONV[res] - 1e-9 ? 1 : 0),
        requestTemperatures: (args, n) => request(n, null),
        requestTemperaturesByIndex: ([i], n) => request(n, Number(i)),
        getTempCByIndex: ([i]) => tempC(Number(i)),
        getTempFByIndex: ([i]) => {
          const c = tempC(Number(i));
          return c === -127 ? -196.6 : c * 1.8 + 32;
        },
      };
    },
    // ---- MAX6675 (Adafruit "MAX6675 library": MAX6675 tc(SCK, CS, SO))
    MAX6675: ([sck, cs, so], n) => {
      for (const g of [sck, cs, so]) rt.checkPin(g, L(n));
      const celsius = () => {
        const m = M.find('max6675', 3, cs, 3);
        if (!m || !M.sameNet(m, 4, so) || !M.sameNet(m, 2, sck)) return NaN; // SO boşta → 0xFFFF, D2 = 1
        if (m.props.open) return NaN; // termokupl açık: D2 biti
        rt.time += 0.0001;
        return Math.floor(clamp(Number(m.props.temp), 0, 1023.75) * 4) / 4;
      };
      return {
        readCelsius: celsius,
        readFahrenheit: () => celsius() * 1.8 + 32,
        readFarenheit: () => celsius() * 1.8 + 32,
      };
    },
    // ---- Adafruit_INA219
    Adafruit_INA219: ([addr = 0x40] = []) => {
      let mod = null;
      const cal = { shunt: 0.32, bus: 32, iLsb: 0.1, pLsb: 2 }; // setCalibration_32V_2A (varsayılan)
      const get = () => (mod = M.i2cFind('ina219', 3, 2, (c) => Number(c.props.addr) === addr) || null);
      const shuntV = () => clamp(rep(mod).shunt ?? 0, -cal.shunt, cal.shunt);
      const bus = () => clamp(rep(mod).bus ?? 0, 0, cal.bus);
      const mA = () => Math.round(((shuntV() / 0.1) * 1000) / cal.iLsb) * cal.iLsb;
      return {
        begin: () => (get() ? 1 : 0),
        success: () => (mod ? 1 : 0),
        setCalibration_32V_2A: () => Object.assign(cal, { shunt: 0.32, bus: 32, iLsb: 0.1, pLsb: 2 }) && undefined,
        setCalibration_32V_1A: () => Object.assign(cal, { shunt: 0.32, bus: 32, iLsb: 0.04, pLsb: 0.8 }) && undefined,
        setCalibration_16V_400mA: () => Object.assign(cal, { shunt: 0.04, bus: 16, iLsb: 0.05, pLsb: 1 }) && undefined,
        powerSave: () => undefined,
        getShuntVoltage_mV: () => (get() ? Math.round(shuntV() * 1e5) / 100 : 0),
        getBusVoltage_V: () => (get() ? Math.round(bus() / 0.004) * 0.004 : 0),
        getCurrent_mA: () => (get() ? mA() : 0),
        getPower_mW: () => (get() ? Math.round((Math.abs(mA()) * bus()) / cal.pLsb) * cal.pLsb : 0),
      };
    },
    // ---- Adafruit_ADS1115 (Adafruit_ADS1X15 kütüphanesi)
    Adafruit_ADS1115: () => {
      let mod = null;
      let addr = 0x48;
      let gain = 0x0000; // Adafruit varsayılanı: GAIN_TWOTHIRDS (±6,144 V)
      let rate = 0x0080; // 128 SPS
      const get = () => (mod = rt.sim ? M.i2cFind('ads1115', 3, 2, (c) => adsAddr(rt.sim, c) === addr) || null : null);
      const fs = () => ADS_FS[gain] ?? 6.144;
      const code = (v) => clamp(Math.round((v / fs()) * 32768), -32768, 32767);
      const convert = (fn) => {
        if (!get()) return 0;
        rt.sleep(1 / (ADS_SPS[rate] ?? 128) + 0.0001);
        const a = rep(mod).ain || [0, 0, 0, 0];
        return code(fn(a));
      };
      return {
        begin: ([a = 0x48] = []) => {
          addr = Number(a);
          return get() ? 1 : 0;
        },
        setGain: ([g]) => {
          if (ADS_FS[g] != null) gain = g;
        },
        getGain: () => gain,
        setDataRate: ([r]) => {
          if (ADS_SPS[r] != null) rate = r;
        },
        getDataRate: () => rate,
        readADC_SingleEnded: ([ch]) => convert((a) => a[clamp(Number(ch) | 0, 0, 3)]),
        readADC_Differential_0_1: () => convert((a) => a[0] - a[1]),
        readADC_Differential_0_3: () => convert((a) => a[0] - a[3]),
        readADC_Differential_1_3: () => convert((a) => a[1] - a[3]),
        readADC_Differential_2_3: () => convert((a) => a[2] - a[3]),
        computeVolts: ([counts]) => (Number(counts) * fs()) / 32768,
      };
    },
    // ---- Adafruit_MCP4725
    Adafruit_MCP4725: () => {
      let mod = null;
      let addr = 0x62;
      const get = () => (mod = rt.sim ? M.i2cFind('mcp4725', 3, 2, (c) => mcpAddr(rt.sim, c) === addr) || null : null);
      return {
        begin: ([a = 0x62] = []) => {
          addr = Number(a);
          return get() ? 1 : 0;
        },
        setVoltage: ([value, eeprom = 0]) => {
          if (!get()) return 0;
          const code = clamp(Math.trunc(Number(value)) || 0, 0, 4095);
          M.stateOf(mod).code = code;
          rt.time += 0.0001; // 400 kHz'de 3 bayt
          if (eeprom) {
            mod.props.eeprom = code;
            rt.sleep(0.025); // EEPROM yazma süresi (≤50 ms)
          }
          settle();
          return 1;
        },
      };
    },
    // ---- Pololu VL53L0X
    VL53L0X: () => {
      let mod = null;
      let addr = 0x29;
      let timeout = 0;
      let timedOut = false;
      let longRange = false;
      let budget = 33000; // µs
      const get = () => (mod = M.i2cFind('vl53l0x', 3, 2, (c) => vlAddr(rt.sim, c) === addr && !!rep(c).on) || null);
      const measure = () => {
        if (!get()) {
          timedOut = true;
          return 65535;
        }
        const d = Number(mod.props.distance);
        if (!mod.props.target || d > (longRange ? 2000 : 1200)) return 8190; // hedef yok / menzil dışı
        return Math.max(0, Math.round(d));
      };
      return {
        init: () => (get() ? 1 : 0),
        setTimeout: ([ms]) => {
          timeout = Number(ms) || 0;
        },
        getTimeout: () => timeout,
        setAddress: ([a]) => {
          if (get()) M.stateOf(mod).addr = Number(a) & 0x7f;
          addr = Number(a) & 0x7f;
        },
        getAddress: () => addr,
        setSignalRateLimit: ([x]) => {
          longRange = Number(x) <= 0.1 + 1e-9;
          return 1;
        },
        getSignalRateLimit: () => (longRange ? 0.1 : 0.25),
        setVcselPulsePeriod: () => 1,
        setMeasurementTimingBudget: ([us]) => {
          budget = clamp(Number(us) || 33000, 20000, 1e6);
          return 1;
        },
        getMeasurementTimingBudget: () => budget,
        startContinuous: () => undefined,
        stopContinuous: () => undefined,
        readRangeContinuousMillimeters: () => {
          rt.sleep(budget / 1e6);
          return measure();
        },
        readRangeSingleMillimeters: () => {
          rt.sleep(budget / 1e6);
          return measure();
        },
        timeoutOccurred: () => {
          const t = timedOut;
          timedOut = false;
          return t ? 1 : 0;
        },
      };
    },
    // ---- Adafruit_MLX90614
    Adafruit_MLX90614: () => {
      let mod = null;
      let addr = 0x5a;
      const get = () => (mod = M.i2cFind('mlx90614', 3, 2, () => addr === 0x5a) || null);
      const q = (t) => Math.round(t / 0.02) * 0.02;
      const obj = () => (get() ? q(clamp(Number(mod.props.object), -70, 380)) : NaN);
      const amb = () => (get() ? q(clamp(Number(mod.props.ambient), -40, 125)) : NaN);
      return {
        begin: ([a = 0x5a] = []) => {
          addr = Number(a);
          return get() ? 1 : 0;
        },
        readObjectTempC: obj,
        readAmbientTempC: amb,
        readObjectTempF: () => obj() * 1.8 + 32,
        readAmbientTempF: () => amb() * 1.8 + 32,
        readEmissivity: () => 1,
        writeEmissivity: () => undefined,
      };
    },
  };
}
