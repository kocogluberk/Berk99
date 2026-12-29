// Kart çalışma zamanı: kodu ayrıştırır, yorumlayıcıyı simülasyon zamanıyla senkron çalıştırır,
// Arduino / RPi.GPIO / gpiozero / MicroPython API'lerini pin durumlarına bağlar.
import { CodeError } from './lexer.js';
import { parseC } from './cparser.js';
import { CInterp, coerce, cFormat } from './cinterp.js';
import { parsePy } from './pyparser.js';
import { PyInterp, pyObj, str as pyStr, rangeIter, truthy as pyTruthy, typeName } from './pyinterp.js';
import { piPhysicalToBcm } from './boards.js';
import { pinNoise } from './noise.js';
import { cLibraries, pyLibraries, machineI2C, microSsd1306, C_CLASSES } from './libs.js';

export { C_CLASSES };

const STMT_COST = 4e-6; // s — her deyim için harcanan simülasyon süresi
const MAX_SERIAL_LINES = 400;

export class Runtime {
  constructor({ code, lang, spec, st, startTime = 0, read, sim = null, comp = null }) {
    this.sim = sim;
    this.comp = comp;
    this.code = code;
    this.lang = lang;
    this.spec = spec;
    this.st = st;
    this.read = read || (() => null);
    this.time = startTime;
    this.start = startTime;
    this.limit = startTime;
    this.line = 0;
    this.done = false;
    this.lastDigital = new Map();
    this.partial = '';
    this.blinkers = new Map();
    st.pins = st.pins || new Map();
    st.serial = st.serial || [];
    st.error = null;
    try {
      if (lang === 'c') {
        const prog = parseC(code, { intBits: spec.intBits });
        this.interp = new CInterp(prog, this.cHardware());
      } else {
        const prog = parsePy(code);
        this.interp = new PyInterp(prog, this.pyHardware());
      }
      this.gen = this.interp.main();
    } catch (e) {
      this.fail(e);
    }
  }

  fail(e) {
    this.done = true;
    if (e instanceof CodeError) this.st.error = { message: e.message, line: e.line };
    else if (e instanceof RangeError) this.st.error = { message: 'Çok derin özyineleme / bellek taşması.', line: this.line };
    else this.st.error = { message: String(e && e.message ? e.message : e), line: this.line };
    this.flushSerial();
    this.st.serial.push(`⚠ Hata (satır ${this.st.error.line ?? '?'}): ${this.st.error.message}`);
  }

  /** Programı simülasyon zamanı t'ye kadar çalıştırır. */
  runUntil(t) {
    this.updateBlinkers(t);
    this.checkTones(t);
    if (this.st.error) return;
    const now = this.limit ?? t; // pin düzeyleri bu ana ait
    this.limit = t;
    // Olay geri çağırmaları ana program bittikten sonra da çalışır (ör. signal.pause())
    if (this.paused) return;
    this.pollWatchers(now);
    if (this.done) return;
    if (this.time >= t) return;
    try {
      const r = this.gen.next();
      if (r.done) {
        this.done = true;
        this.flushSerial();
      }
    } catch (e) {
      this.fail(e);
    }
  }

  /** Hata ayıklayıcı: değişkenlerin anlık görüntüsü. */
  snapshotVars() {
    return this.interp?.snapshotVars ? this.interp.snapshotVars() : [];
  }

  /** Kesme/olay izleyicileri: pin kenarlarını yakalayıp geri çağırmayı çalıştırır. */
  pollWatchers(now = this.time) {
    if (!this.watchers?.length || !this.interp) return;
    for (const w of this.watchers) {
      let lv;
      try {
        lv = this.digital(w.g, this.line);
      } catch {
        continue;
      }
      const prev = w.last;
      w.last = lv;
      if (prev == null || prev === lv) continue;
      const rising = lv === 1;
      if (w.mode === 'change' || (w.mode === 'rising' && rising) || (w.mode === 'falling' && !rising)) {
        // Program delay() içindeyken this.time bekleme sonunu gösterir; kesme ise kenarın olduğu anda çalışır.
        const back = this.time;
        if (now < back) this.time = now;
        try {
          w.run(rising);
        } catch (e) {
          this.fail(e);
          return;
        } finally {
          this.time = Math.max(back, this.time);
        }
      }
    }
  }

  addWatcher(g, mode, run) {
    if (!this.watchers) this.watchers = [];
    this.watchers = this.watchers.filter((w) => !(w.g === g && w.key === run.key && run.key));
    let last = null;
    try {
      last = this.digital(g, this.line);
    } catch {
      /* pin yok */
    }
    this.watchers.push({ g, mode, run, last, key: run.key });
  }

  removeWatchers(g) {
    if (this.watchers) this.watchers = this.watchers.filter((w) => w.g !== g);
  }

  /** Seri port girişi (seri ekran / Bluetooth). */
  rxBuf(g = 'usb') {
    if (!this.st.rx) this.st.rx = '';
    if (g === 'usb') return this.st.rx;
    return this.st.uartRx?.get(g) ?? '';
  }

  rxSet(v, g = 'usb') {
    if (g === 'usb') this.st.rx = v;
    else {
      if (!this.st.uartRx) this.st.uartRx = new Map();
      this.st.uartRx.set(g, v);
    }
  }

  /** Bekleyen satırı alır (\n ile biten); yoksa null. */
  readLine(g = 'usb') {
    const b = this.rxBuf(g);
    const i = b.indexOf('\n');
    if (i < 0) return null;
    this.rxSet(b.slice(i + 1), g);
    return b.slice(0, i).replace(/\r$/, '');
  }

  *waitStep() {
    if (this.syncDepth) throw new CodeError('Bu işlem bir geri çağırma (kesme) fonksiyonu içinde beklenemez.', this.line);
    this.time = Math.max(this.time, this.limit);
    yield;
  }

  /** Arduino Stream okuma metotları (Serial, SoftwareSerial). */
  streamReader(src) {
    const rt = this;
    const get = () => rt.rxBuf(src);
    const set = (v) => rt.rxSet(v, src);
    const parseNum = (re) => {
      const b = get();
      const m = re.exec(b);
      if (!m) {
        rt.time += 1; // gerçek kart 1 s zaman aşımı bekler
        set('');
        return 0;
      }
      set(b.slice(m.index + m[0].length));
      return Number(m[0]);
    };
    return {
      available: () => get().length,
      read: () => {
        const b = get();
        if (!b.length) return -1;
        set(b.slice(1));
        return b.charCodeAt(0);
      },
      peek: () => (get().length ? get().charCodeAt(0) : -1),
      readString: () => {
        const b = get();
        set('');
        return b;
      },
      readStringUntil: ([ch]) => {
        const c = typeof ch === 'number' ? String.fromCharCode(ch) : String(ch);
        const b = get();
        const i = b.indexOf(c);
        if (i < 0) {
          set('');
          return b;
        }
        set(b.slice(i + 1));
        return b.slice(0, i);
      },
      parseInt: () => parseNum(/-?\d+/),
      parseFloat: () => parseNum(/-?\d+(?:\.\d+)?/),
    };
  }

  *tick(n, line) {
    if (line && line !== this.line && !this.syncDepth) {
      // hata ayıklayıcı: kesme noktası veya adım adım çalıştırma
      if (this.stepping || this.breakpoints?.has(line)) {
        this.line = line;
        this.paused = true;
        this.stepping = false;
        this.pauseLine = line;
        while (this.paused) yield;
      }
    }
    if (line) this.line = line;
    this.time += n * STMT_COST;
    while (this.time >= this.limit && !this.syncDepth) yield;
  }

  sleep(seconds) {
    if (!(seconds >= 0)) throw new CodeError('Bekleme süresi negatif olamaz.', this.line);
    this.time += seconds;
  }

  millis() {
    return Math.floor((this.time - this.start) * 1000);
  }

  // ---------------------------------------------------------------- pinler

  hasGpio(g) {
    return this.spec.pins.some((p) => p.kind === 'gpio' && p.gpio === g) || g === this.spec.builtinLed;
  }

  checkPin(g, line, { output = false } = {}) {
    if (typeof g !== 'number' || !this.hasGpio(g)) {
      throw new CodeError(`${this.spec.name} kartında ${g} numaralı pin yok.`, line ?? this.line);
    }
    const p = this.spec.pins.find((q) => q.kind === 'gpio' && q.gpio === g);
    if (output && p && (p.inputOnly || p.analogOnly)) {
      throw new CodeError(`${p.name} pini yalnızca giriştir; çıkış yapılamaz.`, line ?? this.line);
    }
  }

  pin(g) {
    let p = this.st.pins.get(g);
    if (!p) {
      p = { mode: 'in', value: 0, duty: null, tone: 0 };
      this.st.pins.set(g, p);
    }
    return p;
  }

  setMode(g, mode, line) {
    this.checkPin(g, line, { output: mode === 'out' });
    const p = this.pin(g);
    const changed = p.mode !== mode;
    p.mode = mode;
    if (mode !== 'out') {
      p.duty = null;
      p.tone = 0;
    }
    this.blinkers.delete(g);
    // pull-up/down açıldı ya da yön değişti: devre yeniden çözülmeden okunan gerilim eskidir.
    // Bu zaman dilimini bitir ki simülasyon yeni durumu çözsün (yoksa beklemesiz loop eski 0 V'u binlerce kez okur).
    if (changed) this.limit = Math.min(this.limit, this.time);
  }

  write(g, v, line) {
    this.checkPin(g, line);
    const p = this.pin(g);
    if (p.mode !== 'out' && this.spec.family === 'arduino') {
      // AVR: girişe HIGH yazmak iç pull-up direncini açar
      const m = v ? 'pullup' : 'in';
      if (p.mode !== m) this.limit = Math.min(this.limit, this.time);
      p.mode = m;
      return;
    }
    if (p.mode !== 'out') this.checkPin(g, line, { output: true });
    p.mode = 'out';
    const lv = v ? 1 : 0;
    const edge = p.value !== lv || p.duty != null;
    p.value = lv;
    p.duty = null;
    p.tone = 0;
    if (edge && this.onWrite) this.onWrite(g, lv);
  }

  pwm(g, duty, line, freq) {
    this.checkPin(g, line, { output: true });
    const p = this.pin(g);
    p.mode = 'out';
    duty = Math.max(0, Math.min(1, duty));
    const pwmOk = this.spec.pwmPins === 'all' || this.spec.pwmPins.includes(g);
    if (!pwmOk) {
      p.value = duty >= 0.5 ? 1 : 0;
      p.duty = null;
    } else {
      p.duty = duty === 0 || duty === 1 ? null : duty;
      p.value = duty >= 0.5 ? 1 : 0;
      if (duty === 1) p.value = 1;
      if (duty === 0) p.value = 0;
    }
    if (freq) p.freq = freq;
  }

  voltage(g) {
    return this.read(g);
  }

  digital(g, line) {
    this.checkPin(g, line);
    const p = this.pin(g);
    if (p.mode === 'out') return p.value;
    const v = this.read(g);
    const vcc = this.spec.vcc;
    let bit;
    if (v == null) bit = p.mode === 'pullup' ? 1 : 0;
    else if (v > 0.6 * vcc) bit = 1;
    else if (v < 0.3 * vcc) bit = 0;
    else bit = this.lastDigital.get(g) ?? 0;
    this.lastDigital.set(g, bit);
    return bit;
  }

  adc(g, bits, line) {
    this.checkPin(g, line);
    const v = this.read(g);
    const max = 2 ** bits - 1;
    this.floatRead = v == null; // boştaki pin: randomSeed(analogRead(A0)) kalıbı gürültüyü tohum sayar
    if (v == null) return 0;
    return Math.max(0, Math.min(max, Math.round((v / this.spec.vcc) * max)));
  }

  tone(g, freq, durMs, line) {
    this.checkPin(g, line, { output: true });
    const p = this.pin(g);
    p.mode = 'out';
    p.duty = 0.5;
    p.value = 1;
    p.tone = freq;
    p.toneEnd = durMs ? this.time + durMs / 1000 : null;
  }

  noTone(g) {
    const p = this.pin(g);
    p.duty = null;
    p.value = 0;
    p.tone = 0;
    p.toneEnd = null;
  }

  /** Süresi verilen tone() çağrılarını simülasyon zamanı t'de bitirir. */
  checkTones(t) {
    for (const [g, p] of this.st.pins) if (p.toneEnd && t >= p.toneEnd) this.noTone(g);
  }

  updateBlinkers(t) {
    for (const [g, b] of this.blinkers) {
      const period = b.on + b.off;
      const ph = (t - b.t0) % period;
      const p = this.pin(g);
      p.mode = 'out';
      p.value = ph < b.on ? 1 : 0;
      p.duty = null;
      if (b.n && t - b.t0 >= b.n * period) {
        this.blinkers.delete(g);
        p.value = 0;
      }
    }
  }

  // ---------------------------------------------------------------- seri port

  serialWrite(text) {
    if (this.onSerialOut) this.onSerialOut(text);
    this.partial += text;
    const parts = this.partial.split('\n');
    this.partial = parts.pop();
    for (const l of parts) this.pushLine(l);
    if (this.partial.length > 200) {
      this.pushLine(this.partial);
      this.partial = '';
    }
  }

  pushLine(l) {
    const s = this.st.serial;
    s.push(l);
    if (s.length > MAX_SERIAL_LINES) s.splice(0, s.length - MAX_SERIAL_LINES);
  }

  flushSerial() {
    if (this.partial) {
      this.pushLine(this.partial);
      this.partial = '';
    }
  }

  // ---------------------------------------------------------------- Arduino API

  cHardware() {
    const rt = this;
    const spec = this.spec;
    const avr = spec.family === 'arduino';
    const A = avr ? [14, 15, 16, 17, 18, 19, 20, 21] : [36, 39, 34, 35, 32, 33, 25, 26];
    const consts = {
      HIGH: 1, LOW: 0, INPUT: 0, OUTPUT: 1, INPUT_PULLUP: 2, INPUT_PULLDOWN: 3, LED_BUILTIN: spec.builtinLed,
      PI: Math.PI, HALF_PI: Math.PI / 2, TWO_PI: Math.PI * 2, DEG_TO_RAD: Math.PI / 180, RAD_TO_DEG: 180 / Math.PI, EULER: Math.E,
      DEC: 10, HEX: 16, OCT: 8, BIN: 2, LSBFIRST: 0, MSBFIRST: 1, CHANGE: 1, FALLING: 2, RISING: 3,
    };
    A.forEach((g, i) => {
      consts[`A${i}`] = g;
    });
    const L = (n) => n.line;
    const analogPin = (x, node) => {
      if (avr) {
        if (x >= 0 && x <= 7) return 14 + x;
        if (x >= 14 && x <= 21) return x;
        throw new CodeError(`analogRead için geçersiz pin: ${x}. A0–A5 kullanın.`, L(node));
      }
      const p = spec.pins.find((q) => q.kind === 'gpio' && q.gpio === x);
      if (!p || p.analog === undefined) throw new CodeError(`GPIO ${x} analog giriş değil.`, L(node));
      return x;
    };
    const num = (v) => (typeof v === 'string' ? Number(v) : v);
    const fmtNum = (v, base) => {
      if (typeof v === 'string') return v;
      if (Number.isNaN(v)) return 'nan';
      if (base === undefined) return Number.isInteger(v) ? String(v) : v.toFixed(2);
      if (base === 16) return (v >>> 0).toString(16).toUpperCase();
      if (base === 2) return (v >>> 0).toString(2);
      if (base === 8) return (v >>> 0).toString(8);
      if (base === 10) return String(Math.trunc(v));
      return Number(v).toFixed(base); // ondalık basamak sayısı
    };
    // Arduino çekirdeğindeki Print::printFloat: sonsuz "inf", 32 bite sığmayan ondalık "ovf" yazılır
    const fmtFloat = (v, d) => (Number.isNaN(v) ? 'nan' : !Number.isFinite(v) ? 'inf' : Math.abs(v) > 4294967040 ? 'ovf' : v.toFixed(d));
    const printArg = (args, node) => {
      const [v, base] = args;
      const a0 = node.args[0];
      if (typeof v === 'number' && base === undefined && a0) {
        if (a0.ty === 'f') return fmtFloat(v, 2);
        if (a0.ty === 'i8') return String.fromCharCode(v);
      }
      // gerçek Arduino: ondalıklı değerde ikinci argüman taban değil, basamak sayısıdır (print(1.5, 2) → "1.50")
      if (typeof v === 'number' && base !== undefined && !Number.isNaN(v) && (a0?.ty === 'f' || !Number.isInteger(v))) return fmtFloat(v, Math.max(0, Math.min(20, Math.trunc(base))));
      return fmtNum(v, base);
    };
    const Serial = {
      begin: () => undefined,
      end: () => undefined,
      print: (args, node) => {
        rt.serialWrite(printArg(args, node));
        return 0;
      },
      println: (args, node) => {
        rt.serialWrite(`${args.length ? printArg(args, node) : ''}\n`);
        return 0;
      },
      write: (args) => {
        rt.serialWrite(typeof args[0] === 'string' ? args[0] : String.fromCharCode(args[0]));
        return 1;
      },
      printf: (args) => {
        rt.serialWrite(cFormat(args[0], args.slice(1)));
        return 0;
      },
      ...rt.streamReader('usb'),
      flush: () => undefined,
      setTimeout: () => undefined,
    };
    Serial.toString = () => 'Serial';
    const b = new Map(
      Object.entries({
        pinMode: ([g, m], n) => {
          const mode = m === 1 ? 'out' : m === 2 ? 'pullup' : m === 3 ? 'pulldown' : 'in';
          rt.setMode(g, mode, L(n));
        },
        digitalWrite: ([g, v], n) => rt.write(g, v, L(n)),
        digitalRead: ([g], n) => rt.digital(g, L(n)),
        analogRead: ([g], n) => rt.adc(analogPin(g, n), spec.adcBits, L(n)),
        analogReadResolution: () => undefined,
        analogWrite: ([g, v], n) => rt.pwm(g, Math.max(0, Math.min(255, v)) / 255, L(n)),
        delay: ([ms]) => rt.sleep(Math.max(0, num(ms)) / 1000),
        delayMicroseconds: ([us]) => rt.sleep(Math.max(0, num(us)) / 1e6),
        millis: () => rt.millis() >>> 0,
        micros: () => Math.floor((rt.time - rt.start) * 1e6) >>> 0,
        tone: ([g, f, d], n) => rt.tone(g, f, d, L(n)),
        noTone: ([g]) => rt.noTone(g),
        map: ([x, a, b2, c, d]) => {
          if (b2 === a) return c;
          // Arduino: long aritmetiği; bölme sıfıra doğru kesilir, out_min sonra eklenir
          return Math.trunc(Math.trunc(x - a) * Math.trunc(d - c) / Math.trunc(b2 - a)) + Math.trunc(c);
        },
        constrain: ([x, a, b2]) => Math.min(Math.max(x, a), b2),
        min: ([a, b2]) => Math.min(a, b2),
        max: ([a, b2]) => Math.max(a, b2),
        abs: ([a]) => Math.abs(a),
        sq: ([a]) => a * a,
        pow: ([a, b2]) => a ** b2,
        sqrt: ([a]) => Math.sqrt(a),
        sin: ([a]) => Math.sin(a),
        cos: ([a]) => Math.cos(a),
        tan: ([a]) => Math.tan(a),
        asin: ([a]) => Math.asin(a),
        acos: ([a]) => Math.acos(a),
        atan: ([a]) => Math.atan(a),
        atan2: ([a, b2]) => Math.atan2(a, b2),
        exp: ([a]) => Math.exp(a),
        log: ([a]) => Math.log(a),
        log10: ([a]) => Math.log10(a),
        fabs: ([a]) => Math.abs(a),
        floor: ([a]) => Math.floor(a),
        ceil: ([a]) => Math.ceil(a),
        round: ([a]) => Math.round(a),
        fmod: ([a, b2]) => a % b2,
        radians: ([a]) => (a * Math.PI) / 180,
        degrees: ([a]) => (a * 180) / Math.PI,
        random: ([a, b2]) => {
          const lo = b2 === undefined ? 0 : a;
          const hi = b2 === undefined ? a : b2;
          return hi <= lo ? lo : lo + Math.floor(rt.rand() * (hi - lo));
        },
        randomSeed: ([s]) => {
          // Boştaki analog pin gerçekte gürültü okur; uygulamada her çalıştırma farklı dizi üretir (testlerde kapalı)
          rt.seed = s >>> 0 || (rt.floatRead && pinNoise.on && (Math.random() * 2 ** 32) >>> 0) || 1;
          rt.floatRead = false;
        },
        bitRead: ([v, i]) => (v >> i) & 1,
        bitSet: () => {
          throw new CodeError('bitSet desteklenmiyor; x |= (1 << n) kullanın.', rt.line);
        },
        bit: ([i]) => 1 << i,
        lowByte: ([v]) => v & 0xff,
        highByte: ([v]) => (v >> 8) & 0xff,
        String: ([v, base]) => (v === undefined ? '' : typeof v === 'string' ? v : fmtNum(v, base)),
        isDigit: ([c]) => (c >= 48 && c <= 57 ? 1 : 0),
        attachInterrupt: ([intr, isr, mode], n) => {
          // AVR: 0 → pin 2, 1 → pin 3; digitalPinToInterrupt() pin numarasını döndürür
          const g = avr && (intr === 0 || intr === 1) ? intr + 2 : intr;
          rt.checkPin(g, L(n));
          const m = mode === 3 ? 'rising' : mode === 2 ? 'falling' : 'change';
          const run = () => rt.interp.callFunction(isr);
          run.key = 'isr';
          rt.addWatcher(g, m, run);
        },
        detachInterrupt: ([intr]) => rt.removeWatchers(avr && (intr === 0 || intr === 1) ? intr + 2 : intr),
        interrupts: () => undefined,
        noInterrupts: () => undefined,
        digitalPinToInterrupt: ([g]) => g,
        shiftOut: ([dataPin, clockPin, order, val], n) => {
          for (let i = 0; i < 8; i++) {
            const bit = order === 0 ? (val >> i) & 1 : (val >> (7 - i)) & 1;
            rt.write(dataPin, bit, L(n));
            rt.write(clockPin, 1, L(n));
            rt.write(clockPin, 0, L(n));
          }
          rt.time += 8 * 3 * STMT_COST;
        },
        // Arduino çekirdeğiyle aynı sıra: saat HIGH → veri oku → saat LOW (74HC165 gibi kaydırmalı girişler)
        shiftIn: ([dataPin, clockPin, order], n) => {
          let v = 0;
          for (let i = 0; i < 8; i++) {
            rt.write(clockPin, 1, L(n));
            const bit = rt.digital(dataPin, L(n)) ? 1 : 0;
            v |= order === 0 ? bit << i : bit << (7 - i);
            rt.write(clockPin, 0, L(n));
          }
          rt.time += 8 * 3 * STMT_COST;
          return v;
        },
        yield: () => undefined,
      }),
    );
    const lib = cLibraries(rt, printArg);
    for (const [k, f] of Object.entries(lib.builtins)) b.set(k, f);
    Object.assign(consts, lib.consts);
    return {
      builtins: b,
      objects: { Serial, Serial1: Serial, Serial2: Serial, ...lib.objects },
      classes: lib.classes,
      consts,
      intBits: spec.intBits,
      tick: (n, line) => rt.tick(n, line),
      syncEnter: () => (rt.syncDepth = (rt.syncDepth || 0) + 1),
      syncExit: () => (rt.syncDepth -= 1),
      coerce,
    };
  }

  rand() {
    // deterministik sözde rastgele (xorshift)
    let x = this.seed || 2463534242;
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    this.seed = x;
    return x / 4294967296;
  }

  // ---------------------------------------------------------------- Python API

  pyHardware() {
    const rt = this;
    const spec = this.spec;
    const fn = (f) => (args, kw, node) => f(args, kw || {}, node || { line: rt.line });
    const time = pyObj('module', {
      sleep: fn(([s]) => (rt.sleep(Number(s)), null)),
      sleep_ms: fn(([s]) => (rt.sleep(Number(s) / 1000), null)),
      sleep_us: fn(([s]) => (rt.sleep(Number(s) / 1e6), null)),
      time: fn(() => 1.7e9 + (rt.time - rt.start)),
      monotonic: fn(() => rt.time - rt.start),
      perf_counter: fn(() => rt.time - rt.start),
      ticks_ms: fn(() => rt.millis()),
      ticks_us: fn(() => Math.floor((rt.time - rt.start) * 1e6)),
      ticks_diff: fn(([a, b]) => a - b),
      ticks_add: fn(([a, b]) => a + b),
    });
    const builtins = pyBuiltins(rt);
    const modules = { time, utime: time };
    const signal = pyObj('module', { pause: fn(() => (rt.sleep(1e9), null)) });
    modules.signal = signal;

    if (spec.family === 'rpi') {
      const GPIO = this.rpiGpio(fn);
      modules['RPi.GPIO'] = GPIO;
      modules.RPi = pyObj('module', { GPIO });
      modules.gpiozero = this.gpiozero(fn);
    }
    const lib = pyLibraries(rt, fn);
    if (spec.family === 'rpi') Object.assign(modules.gpiozero, lib.mods.gpiozero_extra);
    for (const [k, m] of Object.entries(lib.mods)) if (k !== 'gpiozero_extra') modules[k] = m;
    if (spec.family === 'pico') {
      const machine = this.machine(fn);
      machine.I2C = machineI2C(rt, fn, lib.gpioOf);
      machine.SoftI2C = machine.I2C;
      modules.machine = machine;
      modules.ssd1306 = microSsd1306(rt, fn);
    }
    return {
      modules,
      builtins,
      tick: (n, line) => rt.tick(n, line),
      syncEnter: () => (rt.syncDepth = (rt.syncDepth || 0) + 1),
      syncExit: () => (rt.syncDepth -= 1),
      print: (t) => rt.serialWrite(t),
      readLine: () => rt.readLine('usb'),
      waitStep: () => rt.waitStep(),
    };
  }

  rpiGpio(fn) {
    const rt = this;
    let mode = null;
    const toBcm = (ch, line) => {
      if (mode === null) throw new CodeError('Önce GPIO.setmode(GPIO.BCM) veya GPIO.setmode(GPIO.BOARD) çağırın.', line);
      if (mode === 10) {
        const g = piPhysicalToBcm(rt.spec, ch);
        if (g == null) throw new CodeError(`Fiziksel pin ${ch} bir GPIO pini değil (güç veya GND olabilir).`, line);
        return g;
      }
      return ch;
    };
    const each = (ch, f) => (Array.isArray(ch) ? ch.forEach(f) : f(ch));
    const G = pyObj('module', {
      BCM: 11, BOARD: 10, OUT: 0, IN: 1, HIGH: 1, LOW: 0, PUD_UP: 22, PUD_DOWN: 21, PUD_OFF: 20, RISING: 31, FALLING: 32, BOTH: 33,
      setmode: fn(([m]) => {
        mode = m;
        return null;
      }),
      getmode: fn(() => mode),
      setwarnings: fn(() => null),
      setup: fn(([ch, dir], kw, n) => {
        each(ch, (c) => {
          const g = toBcm(c, n.line);
          const pud = kw.pull_up_down;
          rt.setMode(g, dir === 0 ? 'out' : pud === 22 ? 'pullup' : pud === 21 ? 'pulldown' : 'in', n.line);
          if (dir === 0 && kw.initial !== undefined) rt.write(g, kw.initial, n.line);
        });
        return null;
      }),
      output: fn(([ch, v], kw, n) => {
        const vals = Array.isArray(v) ? v : null;
        let i = 0;
        each(ch, (c) => {
          const g = toBcm(c, n.line);
          if (rt.pin(g).mode !== 'out') throw new CodeError(`GPIO ${g} çıkış olarak ayarlanmamış. Önce GPIO.setup(${c}, GPIO.OUT).`, n.line);
          rt.write(g, pyTruthy(vals ? vals[i++] : v) ? 1 : 0, n.line);
        });
        return null;
      }),
      input: fn(([ch], kw, n) => rt.digital(toBcm(ch, n.line), n.line)),
      cleanup: fn(() => {
        for (const p of rt.st.pins.values()) Object.assign(p, { mode: 'in', value: 0, duty: null, tone: 0 });
        return null;
      }),
      PWM: fn(([ch, freq], kw, n) => {
        const g = toBcm(ch, n.line);
        let dc = 0;
        const obj = pyObj('PWM', {
          start: fn(([d]) => {
            dc = d;
            rt.pwm(g, d / 100, n.line, freq);
            return null;
          }),
          ChangeDutyCycle: fn(([d]) => {
            dc = d;
            rt.pwm(g, d / 100, n.line, freq);
            return null;
          }),
          ChangeFrequency: fn(([f]) => {
            freq = f;
            if (freq >= 20 && freq <= 20000) rt.pin(g).tone = dc > 0 ? freq : 0;
            return null;
          }),
          stop: fn(() => {
            rt.write(g, 0, n.line);
            return null;
          }),
        });
        return obj;
      }),
      add_event_detect: fn((a, k, n) => {
        throw new CodeError('add_event_detect desteklenmiyor; döngü içinde GPIO.input ile kontrol edin.', n.line);
      }),
      wait_for_edge: fn((a, k, n) => {
        throw new CodeError('wait_for_edge desteklenmiyor; döngü içinde GPIO.input ile kontrol edin.', n.line);
      }),
    });
    return G;
  }

  gpiozero(fn) {
    const rt = this;
    const pinNo = (p, line) => {
      if (typeof p === 'string') {
        const m = /^(?:GPIO|BCM)?(\d+)$/i.exec(p) || /^BOARD(\d+)$/i.exec(p);
        if (!m) throw new CodeError(`Geçersiz pin adı: ${p}`, line);
        return /^BOARD/i.test(p) ? piPhysicalToBcm(rt.spec, Number(m[1])) : Number(m[1]);
      }
      return p;
    };
    const outDev = (type, pwm) =>
      fn(([p], kw, n) => {
        const g = pinNo(p, n.line);
        rt.setMode(g, 'out', n.line);
        rt.write(g, 0, n.line);
        let value = 0;
        const set = (v) => {
          rt.blinkers.delete(g);
          value = v;
          if (pwm) rt.pwm(g, v, n.line);
          else rt.write(g, v ? 1 : 0, n.line);
        };
        const obj = pyObj(type, {
          on: fn(() => (set(1), null)),
          off: fn(() => (set(0), null)),
          toggle: fn(() => (set(value ? 0 : 1), null)),
          blink: fn((a, k) => {
            const on = k.on_time ?? a[0] ?? 1;
            const off = k.off_time ?? a[1] ?? 1;
            rt.blinkers.set(g, { on, off, t0: rt.time, n: k.n ?? a[2] ?? null });
            return null;
          }),
          beep: fn((a, k) => {
            rt.blinkers.set(g, { on: k.on_time ?? a[0] ?? 1, off: k.off_time ?? a[1] ?? 1, t0: rt.time, n: k.n ?? null });
            return null;
          }),
          close: fn(() => null),
          __setattr: (attr, v) => {
            if (attr === 'value') set(Number(v));
            else throw new CodeError(`'${attr}' ayarlanamaz.`, rt.line);
          },
        });
        Object.defineProperty(obj, 'value', { get: () => value, enumerable: true });
        Object.defineProperty(obj, 'is_lit', { get: () => (value ? true : false), enumerable: true });
        Object.defineProperty(obj, 'is_active', { get: () => (value ? true : false), enumerable: true });
        return obj;
      });
    const Button = fn(([p], kw, n) => {
      const g = pinNo(p, n.line);
      const pullUp = kw.pull_up !== false;
      rt.setMode(g, pullUp ? 'pullup' : 'pulldown', n.line);
      const pressed = () => {
        const bit = rt.digital(g, n.line);
        return pullUp ? bit === 0 : bit === 1;
      };
      const handlers = {};
      const obj = pyObj('Button', {
        __setattr: (attr, v) => {
          if (attr !== 'when_pressed' && attr !== 'when_released') throw new CodeError(`'${attr}' ayarlanamaz.`, rt.line);
          handlers[attr] = v;
          const run = (rising) => {
            const isPress = pullUp ? !rising : rising;
            const cb = isPress ? handlers.when_pressed : handlers.when_released;
            if (cb) rt.interp.callFunction(cb, []);
          };
          run.key = 'btn';
          rt.addWatcher(g, 'change', run);
        },
        close: fn(() => null),
        wait_for_press: fn((a, k, nn) => {
          throw new CodeError('wait_for_press desteklenmiyor; "while not buton.is_pressed: sleep(0.01)" kullanın.', nn.line);
        }),
      });
      Object.defineProperty(obj, 'is_pressed', { get: pressed, enumerable: true });
      Object.defineProperty(obj, 'value', { get: () => (pressed() ? 1 : 0), enumerable: true });
      return obj;
    });
    return pyObj('module', {
      LED: outDev('LED', false),
      PWMLED: outDev('PWMLED', true),
      Buzzer: outDev('Buzzer', false),
      DigitalOutputDevice: outDev('DigitalOutputDevice', false),
      Button,
    });
  }

  machine(fn) {
    const rt = this;
    const resolve = (id, line) => {
      if (id === 'LED' || id === 'led') return rt.spec.builtinLed;
      if (typeof id === 'string') {
        const m = /^GP(\d+)$/i.exec(id);
        if (m) return Number(m[1]);
      }
      if (typeof id === 'number') return id;
      if (id && id.__type === 'Pin') return id.__gpio;
      throw new CodeError(`Geçersiz pin: ${pyStr(id)}`, line);
    };
    const Pin = fn(([id, mode, pull], kw, n) => {
      const g = resolve(id, n.line);
      rt.checkPin(g, n.line);
      const m = kw.mode ?? mode;
      const pl = kw.pull ?? pull;
      if (m === 1) rt.setMode(g, 'out', n.line);
      else if (m === 0) rt.setMode(g, pl === 1 ? 'pullup' : pl === 2 ? 'pulldown' : 'in', n.line);
      if (kw.value !== undefined) rt.write(g, kw.value, n.line);
      const obj = pyObj('Pin', {
        __gpio: g,
        value: fn(([v]) => {
          if (v === undefined) return rt.digital(g, n.line);
          rt.write(g, pyTruthy(v) ? 1 : 0, n.line);
          return null;
        }),
        on: fn(() => (rt.write(g, 1, n.line), null)),
        off: fn(() => (rt.write(g, 0, n.line), null)),
        high: fn(() => (rt.write(g, 1, n.line), null)),
        low: fn(() => (rt.write(g, 0, n.line), null)),
        toggle: fn(() => (rt.write(g, rt.pin(g).value ? 0 : 1, n.line), null)),
        init: fn(([mm]) => (rt.setMode(g, mm === 1 ? 'out' : 'in', n.line), null)),
        irq: fn((a, k) => {
          const trig = k.trigger ?? a[1] ?? 12;
          const handler = k.handler ?? a[0];
          const mode = trig === 4 ? 'rising' : trig === 8 ? 'falling' : 'change';
          const run = () => rt.interp.callFunction(handler, [obj]);
          run.key = 'irq';
          rt.addWatcher(g, mode, run);
          return null;
        }),
      });
      obj.__repr = () => `Pin(GPIO${g})`;
      return obj;
    });
    Object.assign(Pin, { OUT: 1, IN: 0, PULL_UP: 1, PULL_DOWN: 2, IRQ_RISING: 4, IRQ_FALLING: 8 });
    const pinProxy = pyObj('class', { OUT: 1, IN: 0, PULL_UP: 1, PULL_DOWN: 2, IRQ_RISING: 4, IRQ_FALLING: 8 });
    const PinCallable = Object.assign((a, k, n) => Pin(a, k, n), pinProxy);
    const PWM = fn(([pin], kw, n) => {
      const g = resolve(pin, n.line);
      let freq = kw.freq || 1000;
      let duty = kw.duty_u16 ?? 0;
      rt.pwm(g, duty / 65535, n.line, freq);
      return pyObj('PWM', {
        freq: fn(([f]) => {
          if (f === undefined) return freq;
          freq = f;
          if (f >= 20 && f <= 20000 && duty > 0) rt.pin(g).tone = f;
          return null;
        }),
        duty_u16: fn(([d]) => {
          if (d === undefined) return duty;
          duty = Math.max(0, Math.min(65535, d));
          rt.pwm(g, duty / 65535, n.line, freq);
          return null;
        }),
        deinit: fn(() => (rt.write(g, 0, n.line), null)),
      });
    });
    const ADC = fn(([pin], kw, n) => {
      let g;
      if (typeof pin === 'number' && pin <= 4) g = pin === 4 ? 'temp' : 26 + pin;
      else g = resolve(pin, n.line);
      if (g !== 'temp' && (g < 26 || g > 28)) throw new CodeError(`GP${g} analog giriş değil (GP26, GP27, GP28 kullanın).`, n.line);
      return pyObj('ADC', {
        read_u16: fn(() => (g === 'temp' ? 14018 : Math.round((rt.adc(g, 12, n.line) / 4095) * 65535))),
      });
    });
    return pyObj('module', {
      Pin: PinCallable,
      PWM,
      ADC,
      freq: fn(() => 125000000),
      reset: fn(() => {
        throw new CodeError('machine.reset() çağrıldı.', rt.line);
      }),
    });
  }
}

/** Python sıralaması: key= ve reverse= destekli, kararlı. */
export function pySort(arr, kw = {}, call) {
  const keyOf = kw.key ? (x) => call(kw.key, [x]) : (x) => x;
  const keyed = arr.map((v, i) => ({ v, k: keyOf(v), i }));
  keyed.sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : a.i - b.i));
  if (pyTruthy(kw.reverse ?? false)) keyed.reverse();
  return keyed.map((x) => x.v);
}

/** bytes() / bytearray(): bayt listesi olarak tutulur */
function pyBytes(v) {
  if (v === undefined) return [];
  if (typeof v === 'number') return new Array(v).fill(0);
  if (typeof v === 'string') return [...v].map((ch) => ch.charCodeAt(0) & 255);
  return (Array.isArray(v) ? v : rangeIter(v)).map((x) => Number(x) & 255);
}

function pyBuiltins(rt) {
  const fn = (f) => (args, kw, node) => f(args, kw || {}, node || { line: rt.line });
  const toNum = (v, line) => {
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    throw new CodeError(`Sayı bekleniyordu, ${typeName(v)} bulundu.`, line);
  };
  const seq = (args) => (args.length === 1 && (Array.isArray(args[0]) || args[0]?.__type === 'range') ? (Array.isArray(args[0]) ? args[0] : rangeIter(args[0])) : args);
  const exc = (name) => pyObj('exception', { __name: name });
  const call = (f, args) => rt.interp.callFunction(f, args);
  return {
    print: fn((args, kw) => {
      const sep = kw.sep ?? ' ';
      const end = kw.end ?? '\n';
      rt.serialWrite(args.map(pyStr).join(sep) + end);
      return null;
    }),
    range: fn(([a, b, c], kw, n) => {
      if (c === 0) throw new CodeError('range() adımı 0 olamaz.', n.line);
      return b === undefined ? { __type: 'range', start: 0, stop: a, step: 1 } : { __type: 'range', start: a, stop: b, step: c ?? 1 };
    }),
    len: fn(([v], kw, n) => {
      if (Array.isArray(v) || typeof v === 'string') return v.length;
      if (v && v.__type === 'range') return rangeIter(v).length;
      if (v && v.__type === 'dict') return v.map.size;
      if (v && typeof v.__len === 'function') return v.__len();
      throw new CodeError(`${typeName(v)} için len() kullanılamaz.`, n.line);
    }),
    int: fn(([v, base], kw, n) => {
      if (typeof v === 'string') {
        const r = parseInt(v.trim(), base || 10);
        if (Number.isNaN(r)) throw new CodeError(`int() geçersiz değer: '${v}'`, n.line);
        return r;
      }
      return Math.trunc(toNum(v ?? 0, n.line));
    }),
    float: fn(([v], kw, n) => (typeof v === 'string' ? Number(v) : toNum(v ?? 0, n.line))),
    str: fn(([v]) => (v === undefined ? '' : pyStr(v))),
    bool: fn(([v]) => pyTruthy(v)),
    abs: fn(([v], kw, n) => Math.abs(toNum(v, n.line))),
    min: fn((args) => Math.min(...seq(args))),
    max: fn((args) => Math.max(...seq(args))),
    sum: fn(([l]) => (Array.isArray(l) ? l : rangeIter(l)).reduce((s, x) => s + x, 0)),
    round: fn(([v, d]) => (d === undefined ? Math.round(v) : Math.round(v * 10 ** d) / 10 ** d)),
    list: fn(([v]) => (v === undefined ? [] : Array.isArray(v) ? [...v] : v.__type === 'range' ? rangeIter(v) : [...v])),
    bytes: fn(([v]) => pyBytes(v)),
    bytearray: fn(([v]) => pyBytes(v)),
    enumerate: fn(([l, s]) => (Array.isArray(l) ? l : rangeIter(l)).map((x, i) => [i + (s || 0), x])),
    zip: fn((ls) => {
      const n = Math.min(...ls.map((l) => l.length));
      return Array.from({ length: n }, (_, i) => ls.map((l) => l[i]));
    }),
    sorted: fn(([l], kw) => pySort([...(Array.isArray(l) ? l : l?.__type === 'range' ? rangeIter(l) : typeof l === 'string' ? [...l] : l?.__type === 'dict' ? [...l.map.keys()] : l)], kw, call)),
    map: fn(([f, ...ls]) => {
      const arrs = ls.map((l) => (Array.isArray(l) ? l : l?.__type === 'range' ? rangeIter(l) : typeof l === 'string' ? [...l] : l));
      const n = Math.min(...arrs.map((a) => a.length));
      return Array.from({ length: n }, (_, i) => call(f, arrs.map((a) => a[i])));
    }),
    filter: fn(([f, l]) => (Array.isArray(l) ? l : l?.__type === 'range' ? rangeIter(l) : typeof l === 'string' ? [...l] : l).filter((x) => pyTruthy(f == null ? x : call(f, [x])))),
    any: fn(([l]) => (Array.isArray(l) ? l : rangeIter(l)).some((x) => pyTruthy(x))),
    all: fn(([l]) => (Array.isArray(l) ? l : rangeIter(l)).every((x) => pyTruthy(x))),
    divmod: fn(([a, b]) => [Math.floor(a / b), a - Math.floor(a / b) * b]),
    pow: fn(([a, b]) => a ** b),
    reversed: fn(([l]) => [...(Array.isArray(l) ? l : rangeIter(l))].reverse()),
    hex: fn(([v]) => `0x${Math.trunc(v).toString(16)}`),
    bin: fn(([v]) => `0b${Math.trunc(v).toString(2)}`),
    chr: fn(([v]) => String.fromCharCode(v)),
    ord: fn(([v]) => String(v).charCodeAt(0)),
    input: Object.assign(
      fn(() => {
        throw new CodeError('input() burada kullanılamaz; ayrı bir satırda kullanın (ör. x = input()).', rt.line);
      }),
      { __input: true },
    ),
    Exception: exc('Exception'),
    KeyboardInterrupt: exc('KeyboardInterrupt'),
    RuntimeError: exc('RuntimeError'),
    ValueError: exc('ValueError'),
  };
}
