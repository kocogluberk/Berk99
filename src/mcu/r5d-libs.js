// r5d: Arduino C kütüphane bağlamaları — Adafruit_ST7735, Adafruit_ILI9341, Adafruit_PCD8544, Adafruit_SH1106G
// (Adafruit_GFX çizim komutları), AccelStepper ve DFRobotDFPlayerMini.
// classes(rt, M, L) yeni sınıfları, CONSTS sabitleri döndürür (libs.js'teki r4cClasses kalıbı).
// Modüller ağ bağlantısıyla bulunur: kart pini hangi modülün ucuna bağlıysa o modül (M.find / M.i2cFind).
import { dfAdvance, DRIVERS } from '../parts/r5d.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Donanım SPI pinleri (MOSI, SCK) */
function spiPins(rt) {
  if (rt.spec.family === 'esp32') return { mosi: 23, sck: 18, name: 'GPIO23 / GPIO18' };
  return { mosi: 11, sck: 13, name: 'D11 / D13' };
}

/** Serial.print kuralları (ondalıklı 2 basamak, char harf, taban) */
function fmt(args, node) {
  const [v, base] = args;
  const a0 = node?.args?.[0];
  if (typeof v === 'string') return v;
  if (typeof v !== 'number') return String(v ?? '');
  if (base === undefined) {
    if (a0?.ty === 'f') return Number.isNaN(v) ? 'nan' : v.toFixed(2);
    if (a0?.ty === 'i8') return String.fromCharCode(v);
    return Number.isInteger(v) ? String(v) : v.toFixed(2);
  }
  if (a0?.ty === 'f' || !Number.isInteger(v)) return v.toFixed(clamp(Math.trunc(base), 0, 20));
  if (base === 16) return (v >>> 0).toString(16).toUpperCase();
  if (base === 2) return (v >>> 0).toString(2);
  if (base === 8) return (v >>> 0).toString(8);
  return String(v);
}

/** RGB565 → '#rrggbb' */
export function rgb565(c) {
  const r = ((c >> 11) & 31) * 255 / 31;
  const g = ((c >> 5) & 63) * 255 / 63;
  const b = (c & 31) * 255 / 31;
  const h = (x) => Math.round(x).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

/**
 * Adafruit_GFX benzeri çizim aygıtı. Çizimler işlem listesi (ops) olarak tutulur; modülün durumuna (st.gfx) yazılır.
 * o: { W, H, buffered, color(c) → kanonik renk, locate() → modül | null, check(m) → uyarı metni | null, label,
 *      muxed() → çoklayıcı (TCA9548A) arkasında olup kanalı seçili modüller, hint(metin) → bulunamadı ipucu }
 * Çoklayıcı arkasındaki her ekranın kendi belleği vardır: görüntü yalnız o an seçili olana kopyalanır.
 */
function gfxDevice(rt, M, o) {
  const dev = { shown: [], ver: 0, rot: 0, invert: false, contrast: 50, W: o.W, H: o.H };
  let ops = o.buffered ? [] : dev.shown;
  let cx = 0;
  let cy = 0;
  let size = 1;
  let fg = 0xffff;
  let bg = 0xffff;
  let wrap = true;
  let mod = null;
  let begun = false;
  const W = () => (dev.rot & 1 ? o.H : o.W);
  const H = () => (dev.rot & 1 ? o.W : o.H);
  const muxed = () => o.muxed?.() || [];
  const attach = () => {
    for (const m of muxed()) {
      const st = M.stateOf(m);
      if (st.gfx) st.gfx = { ...dev }; // begin() görmemiş ekran kapalı kalır
    }
    if (!mod) return;
    const st = M.stateOf(mod);
    if (st.gfx !== dev) st.gfx = dev;
  };
  const touch = () => {
    if (o.buffered) return;
    dev.ver++;
    attach();
  };
  const push = (op) => {
    if (ops.length >= 900) ops.splice(ops[0]?.op === 'fill' ? 1 : 0, 300); // eski çizimler (üstleri boyanmış olur)
    ops.push(op);
    touch();
  };
  const col = (c) => o.color(c);
  const text = (s) => {
    for (const ch of String(s)) {
      if (ch === '\n') {
        cx = 0;
        cy += 8 * size;
        continue;
      }
      if (ch === '\r') continue;
      if (wrap && cx + 6 * size > W()) {
        cx = 0;
        cy += 8 * size;
      }
      const f = col(fg);
      const b = bg === fg ? null : col(bg);
      const last = ops[ops.length - 1];
      if (last && last.op === 'text' && last.y === cy && last.size === size && last.fg === f && last.bg === b && last.x + last.s.length * 6 * size === cx) {
        last.s += ch;
        touch();
      } else push({ op: 'text', x: cx, y: cy, s: ch, size, fg: f, bg: b });
      cx += 6 * size;
    }
  };
  const begin = () => {
    begun = true;
    const behind = muxed();
    for (const m of behind) M.stateOf(m).gfx = { ...dev, shown: [] };
    mod = o.locate();
    if (!mod && behind.length) return 1;
    if (!mod) {
      const w = `besleme ve ${o.wires} bağlı mı?`;
      rt.serialWrite(`⚠ ${o.label} bulunamadı: ${o.hint ? o.hint(w) : w}\n`);
      return 0;
    }
    const w = o.check?.(mod);
    if (w) {
      rt.serialWrite(`⚠ ${o.label}: ${w}\n`);
      mod = null;
      return 0;
    }
    attach();
    if (!o.buffered) dev.ver++;
    return 1;
  };
  const api = {
    __dev: dev,
    __begin: begin,
    fillScreen: ([c = 0]) => {
      ops.length = 0;
      push({ op: 'fill', color: col(c) });
    },
    drawPixel: ([x, y, c = 1]) => push({ op: 'px', x, y, color: col(c) }),
    drawLine: ([x0, y0, x1, y1, c = 1]) => push({ op: 'line', x0, y0, x1, y1, color: col(c) }),
    drawFastHLine: ([x, y, len, c = 1]) => push({ op: 'frect', x, y, w: len, h: 1, color: col(c) }),
    drawFastVLine: ([x, y, len, c = 1]) => push({ op: 'frect', x, y, w: 1, h: len, color: col(c) }),
    drawRect: ([x, y, w, h, c = 1]) => push({ op: 'rect', x, y, w, h, color: col(c) }),
    fillRect: ([x, y, w, h, c = 1]) => push({ op: 'frect', x, y, w, h, color: col(c) }),
    drawRoundRect: ([x, y, w, h, r, c = 1]) => push({ op: 'rrect', x, y, w, h, r, color: col(c) }),
    fillRoundRect: ([x, y, w, h, r, c = 1]) => push({ op: 'frrect', x, y, w, h, r, color: col(c) }),
    drawCircle: ([x, y, r, c = 1]) => push({ op: 'circ', x, y, r, color: col(c) }),
    fillCircle: ([x, y, r, c = 1]) => push({ op: 'fcirc', x, y, r, color: col(c) }),
    drawTriangle: ([x0, y0, x1, y1, x2, y2, c = 1]) => push({ op: 'tri', pts: [x0, y0, x1, y1, x2, y2], color: col(c) }),
    fillTriangle: ([x0, y0, x1, y1, x2, y2, c = 1]) => push({ op: 'ftri', pts: [x0, y0, x1, y1, x2, y2], color: col(c) }),
    drawChar: ([x, y, ch, c = 1, b = 1, s = 1]) => push({ op: 'text', x, y, s: String.fromCharCode(ch), size: s, fg: col(c), bg: b === c ? null : col(b) }),
    setCursor: ([x, y]) => {
      cx = x;
      cy = y;
    },
    getCursorX: () => cx,
    getCursorY: () => cy,
    setTextColor: ([c, b]) => {
      fg = c;
      bg = b === undefined ? c : b;
    },
    setTextSize: ([s]) => {
      size = Math.max(1, Math.trunc(s) || 1);
    },
    setTextWrap: ([w]) => {
      wrap = !!w;
    },
    cp437: () => {},
    setFont: () => {},
    print: (args, n) => {
      text(fmt(args, n));
      return 0;
    },
    println: (args, n) => {
      text(`${args.length ? fmt(args, n) : ''}\n`);
      return 0;
    },
    write: ([ch]) => {
      text(typeof ch === 'number' ? String.fromCharCode(ch) : ch);
      return 1;
    },
    setRotation: ([r]) => {
      dev.rot = ((Math.trunc(r) % 4) + 4) % 4;
    },
    getRotation: () => dev.rot,
    width: () => W(),
    height: () => H(),
    invertDisplay: ([v]) => {
      dev.invert = !!v;
      dev.ver++;
      if (o.muxed) attach();
    },
    color565: ([r, g, b]) => ((r & 0xf8) << 8) | ((g & 0xfc) << 3) | (b >> 3),
    startWrite: () => {},
    endWrite: () => {},
    begun: () => begun,
  };
  if (o.buffered) {
    Object.assign(api, {
      clearDisplay: () => {
        ops = [];
      },
      display: () => {
        dev.shown = ops.slice();
        dev.ver++;
        attach();
      },
      setContrast: ([v]) => {
        dev.contrast = clamp(v, 0, 127);
        dev.ver++;
        if (o.muxed) attach();
      },
    });
  }
  return api;
}

const tftColor = (c) => rgb565(c & 0xffff);
const monoColor = (c) => (c === 2 ? 2 : c ? 1 : 0);
// PCD8544: BLACK/WHITE sabitleri SSD1306 ile ortak (BLACK = 0, WHITE = 1) — kütüphanenin anlamına göre çevrilir:
// koyu piksel = BLACK (0) ya da GFX'in varsayılan yazı rengi 0xFFFF; açık piksel = WHITE (1)
const pcdColor = (c) => (c === 2 ? 2 : c === 0 || c === 0xffff ? 1 : 0);

export function classes(rt, M, L) {
  const sim = () => rt.sim;
  const spiCheck = (mosiT, sckT, mosi, sck) => (m) => {
    const sp = spiPins(rt);
    const a = mosi ?? sp.mosi;
    const b = sck ?? sp.sck;
    if (!M.sameNet(m, mosiT, a) || !M.sameNet(m, sckT, b)) return mosi == null ? `SPI veri/saat uçları kartın donanım SPI pinlerine (${sp.name}) bağlı değil.` : 'veri/saat uçları kodda verilen pinlere bağlı değil.';
    return null;
  };
  const tft = (type, label, W, H, csT, dcT, mosiT, sckT) => (args) => {
    const [cs, dc] = args;
    const soft = args.length >= 5;
    const mosi = soft ? args[2] : null;
    const sck = soft ? args[3] : null;
    for (const p of [cs, dc]) rt.checkPin(p, rt.line);
    const g = gfxDevice(rt, M, {
      W,
      H,
      buffered: false,
      color: tftColor,
      label,
      wires: 'CS / DC / SDA / SCK',
      locate: () => M.find(type, csT, cs, 2.7),
      check: (m) => (!M.sameNet(m, dcT, dc) ? 'DC (A0) ucu kodda verilen pine bağlı değil.' : spiCheck(mosiT, sckT, mosi, sck)(m)),
    });
    return g;
  };
  return {
    // ---- Adafruit_ST7735 (1,8" 128×160)
    Adafruit_ST7735: (args) => {
      const g = tft('st7735', 'ST7735 TFT', 128, 160, 2, 4, 5, 6)(args);
      return { ...g, initR: () => g.__begin(), initB: () => g.__begin(), begin: () => g.__begin(), setSPISpeed: () => {}, enableDisplay: () => {} };
    },
    // ---- Adafruit_ILI9341 (2,2" 240×320)
    Adafruit_ILI9341: (args) => {
      const g = tft('ili9341', 'ILI9341 TFT', 240, 320, 2, 4, 5, 6)(args);
      return { ...g, begin: () => g.__begin(), readcommand8: () => 0x9c, setScrollMargins: () => {}, scrollTo: () => {} };
    },
    // ---- Adafruit_PCD8544 (Nokia 5110) — (CLK, DIN, DC, CS, RST) yazılım SPI ya da (DC, CS, RST) donanım SPI
    Adafruit_PCD8544: (args) => {
      const soft = args.length >= 5;
      const [clk, din, dc, cs] = soft ? args : [null, null, args[0], args[1]];
      for (const p of [dc, cs, ...(soft ? [clk, din] : [])]) rt.checkPin(p, rt.line);
      const g = gfxDevice(rt, M, {
        W: 84,
        H: 48,
        buffered: true,
        color: pcdColor,
        label: 'Nokia 5110 (PCD8544)',
        wires: 'CE / DC / DIN / CLK',
        locate: () => M.find('nokia5110', 1, cs, 2.6),
        check: (m) => (!M.sameNet(m, 2, dc) ? 'DC ucu kodda verilen pine bağlı değil.' : spiCheck(3, 4, din, clk)(m)),
      });
      g.__dev.contrast = 40;
      return {
        ...g,
        begin: ([contrast = 40] = []) => {
          g.__dev.contrast = clamp(contrast, 0, 127);
          return g.__begin();
        },
        setBias: () => {},
        setReinitInterval: () => {},
        getContrast: () => g.__dev.contrast,
      };
    },
    // ---- Adafruit_SH1106G (1,3" OLED, I2C)
    Adafruit_SH1106G: ([w = 128, h = 64]) => {
      let addr = 0x3c;
      const mine = (c) => Number(c.props.addr) === addr;
      const g = gfxDevice(rt, M, {
        W: w,
        H: h,
        buffered: true,
        color: monoColor,
        label: 'SH1106 OLED',
        wires: 'SDA / SCL',
        locate: () => M.i2cFind('sh1106', 3, 2, (c) => mine(c) && !M.i2cMuxed('sh1106', 3, 2, true, mine).includes(c)),
        muxed: () => M.i2cMuxed('sh1106', 3, 2, true, mine),
        hint: (w) => M.i2cHint('sh1106', 3, 2, mine, w),
      });
      return {
        ...g,
        begin: ([a = 0x3c] = []) => {
          addr = a;
          return g.__begin();
        },
        oled_command: () => {},
      };
    },

    // ---- AccelStepper
    AccelStepper: ([iface = 4, p1 = 2, p2 = 3, p3 = 4, p4 = 5, enable = 1], n) => {
      const line = L(n);
      const pins = iface === 1 ? [p1, p2] : iface === 2 ? [p1, p2] : iface === 3 ? [p1, p2, p3] : [p1, p2, p3, p4];
      if (iface !== 0) for (const p of pins) rt.setMode(p, 'out', line);
      let pos = 0;
      let target = 0;
      let speed = 0; // adım/s (işaretli)
      let maxSpeed = 1;
      let accel = 0;
      let last = rt.time;
      let enPin = null;
      let invDir = false;
      let invEn = false;
      let minPulse = 1e-6;
      let k = 0; // 4 telli dizide konum
      const seq4 = ['1010', '0110', '0101', '1001'];
      const seq8 = ['1000', '1010', '0010', '0110', '0100', '0101', '0001', '1001'];
      const now = () => rt.time;
      const out = (p, v) => rt.write(p, v ? 1 : 0, line);
      const doStep = (dir) => {
        pos += dir;
        if (iface === 1) {
          // DRIVER: önce yön, sonra ≥ 1 µs STEP darbesi
          out(p2, (dir > 0) !== invDir);
          out(p1, 1);
          rt.time += minPulse;
          out(p1, 0);
        } else if (iface === 4 || iface === 8) {
          k += dir;
          const s = iface === 8 ? seq8[((k % 8) + 8) % 8] : seq4[((k % 4) + 4) % 4];
          pins.forEach((p, i) => out(p, s[i] === '1'));
        } else if (iface === 2) {
          k += dir;
          const s = ['01', '11', '10', '00'][((k % 4) + 4) % 4];
          pins.forEach((p, i) => out(p, s[i] === '1'));
        }
      };
      const dist = () => target - pos;
      /** AccelStepper.computeNewSpeed: adım başına v² ± 2·a; durma mesafesi v² / 2a; ilk adım c0 = 0,676·√(2/a) */
      const computeNewSpeed = () => {
        const d = dist();
        if (!accel) {
          speed = d === 0 ? 0 : Math.sign(d) * maxSpeed;
          return;
        }
        const v = Math.abs(speed);
        const s = Math.sign(speed);
        const stop = (v * v) / (2 * accel);
        if (d === 0 && stop <= 1) {
          speed = 0;
          return;
        }
        const want = d === 0 ? s : Math.sign(d);
        const v0 = Math.min(maxSpeed, 1 / (0.676 * Math.sqrt(2 / accel)));
        if (s !== 0 && (s !== want || stop >= Math.abs(d))) {
          const nv = Math.sqrt(Math.max(0, v * v - 2 * accel));
          speed = nv >= v0 ? s * nv : d !== 0 ? want * v0 : 0; // son adımlar en düşük hızla (v0): sıfıra yakın hızda takılmaz
        } else speed = want * (s === 0 ? v0 : Math.min(maxSpeed, Math.sqrt(v * v + 2 * accel)));
      };
      const runSpeed = () => {
        if (!speed) return 0;
        if (now() - last >= 1 / Math.abs(speed)) {
          doStep(speed > 0 ? 1 : -1);
          last = now();
          return 1;
        }
        return 0;
      };
      const run = () => {
        if (!speed && dist()) computeNewSpeed();
        if (runSpeed()) computeNewSpeed();
        return speed !== 0 || dist() !== 0 ? 1 : 0;
      };
      const settle = () => {
        rt.limit = Math.min(rt.limit ?? Infinity, rt.time);
        if (rt.sim) rt.sim.needSolve = true;
      };
      /** Bloklayan hareket: zamanı bir sonraki adıma ilerletir */
      const runBlocking = () => {
        let guard = 0;
        while ((speed !== 0 || dist() !== 0) && guard++ < 200000) {
          if (!speed) computeNewSpeed();
          if (!speed) break;
          rt.time = Math.max(rt.time, last + 1 / Math.abs(speed));
          run();
        }
        settle();
      };
      return {
        moveTo: ([p]) => {
          if (target !== Math.trunc(p)) {
            target = Math.trunc(p);
            computeNewSpeed();
          }
        },
        move: ([d]) => {
          target = pos + Math.trunc(d);
          computeNewSpeed();
        },
        run: () => run(),
        runSpeed: () => runSpeed(),
        runSpeedToPosition: () => {
          if (target === pos) return 0;
          speed = Math.sign(dist()) * Math.abs(speed);
          return runSpeed();
        },
        runToPosition: () => runBlocking(),
        runToNewPosition: ([p]) => {
          target = Math.trunc(p);
          computeNewSpeed();
          runBlocking();
        },
        stop: () => {
          if (speed) {
            const n = Math.trunc((speed * speed) / (2 * (accel || 1e9))) + 1;
            target = pos + Math.sign(speed) * n;
            computeNewSpeed();
          }
        },
        setMaxSpeed: ([v]) => {
          maxSpeed = Math.abs(v) || 1;
        },
        maxSpeed: () => maxSpeed,
        setAcceleration: ([a]) => {
          accel = Math.abs(a);
        },
        acceleration: () => accel,
        setSpeed: ([v]) => {
          speed = clamp(v, -maxSpeed, maxSpeed);
          last = now();
        },
        speed: () => speed,
        distanceToGo: () => dist(),
        targetPosition: () => target,
        currentPosition: () => pos,
        setCurrentPosition: ([p]) => {
          pos = Math.trunc(p);
          target = pos;
          speed = 0;
        },
        isRunning: () => (speed !== 0 || dist() !== 0 ? 1 : 0),
        setEnablePin: ([p]) => {
          enPin = p;
          rt.setMode(p, 'out', line);
          out(p, invEn ? 0 : 1);
        },
        setPinsInverted: ([dir = 0, st = 0, en = 0]) => {
          invDir = !!dir;
          void st;
          invEn = !!en;
        },
        enableOutputs: () => {
          if (enPin != null) out(enPin, invEn ? 0 : 1);
        },
        disableOutputs: () => {
          if (enPin != null) out(enPin, invEn ? 1 : 0);
          if (iface === 4 || iface === 8) pins.forEach((p) => out(p, 0));
        },
        setMinPulseWidth: ([us]) => {
          minPulse = Math.max(1, us) * 1e-6;
        },
      };
    },

    // ---- DFRobotDFPlayerMini
    DFRobotDFPlayerMini: () => {
      let mod = null;
      let lastType = 0;
      let lastValue = 0;
      const find = () => {
        const s = sim();
        if (!s) return null;
        return (
          s.circuit.components.find((c) => {
            if (c.type !== 'dfplayer') return false;
            const ok = (t) => s.boardPinsOnNet(s.netOfTerm(c, t)).some((d) => d.board.id === rt.comp.id);
            return ok(DRIVERS.DF_T.RX) && (s.result?.comp.get(c.id)?.V ?? 0) >= 3.2;
          }) || null
        );
      };
      const st = () => (mod ? M.stateOf(mod) : null);
      const tracks = () => Number(mod?.props.tracks) || 0;
      const sync = () => {
        const s = st();
        if (s) dfAdvance(s, rt.time, Math.max(1, tracks()), Number(mod.props.length) || 20);
        return s;
      };
      const cmd = (fn, cost = 0.012) => {
        rt.time += cost; // 10 baytlık komut @ 9600 baud + yanıt
        const s = sync();
        if (!s) return 0;
        fn(s);
        rt.limit = Math.min(rt.limit ?? Infinity, rt.time);
        if (rt.sim) rt.sim.needSolve = true;
        return 1;
      };
      const play = (s, n) => {
        const N = tracks();
        if (!N) return;
        s.track = clamp(Math.trunc(n) || 1, 1, N);
        s.playing = true;
        s.paused = false;
        s.loop = false;
        s.elapsed = 0;
      };
      const query = (fn) => {
        rt.time += 0.03;
        const s = sync();
        return s ? fn(s) : -1;
      };
      return {
        begin: () => {
          rt.time += 0.5; // reset + kart tarama
          mod = find();
          if (!mod) {
            rt.serialWrite('⚠ DFPlayer bulunamadı: VCC/GND, RX ve TX bağlı mı? (RX’e 1 kΩ seri direnç)\n');
            return 0;
          }
          const s = sync();
          s.playing = false;
          s.events = [];
          if (!tracks()) {
            lastType = 6; // DFPlayerError: kart yok
            lastValue = 4;
            return 0;
          }
          return 1;
        },
        setTimeOut: () => {},
        volume: ([v]) => cmd((s) => (s.volume = clamp(Math.trunc(v), 0, 30))),
        volumeUp: () => cmd((s) => (s.volume = clamp(s.volume + 1, 0, 30))),
        volumeDown: () => cmd((s) => (s.volume = clamp(s.volume - 1, 0, 30))),
        EQ: ([e]) => cmd((s) => (s.eq = clamp(Math.trunc(e), 0, 5))),
        outputDevice: () => cmd(() => {}),
        play: ([n = 1]) => cmd((s) => play(s, n)),
        playMp3Folder: ([n = 1]) => cmd((s) => play(s, n)),
        playFolder: ([f, n = 1]) => cmd((s) => play(s, n)),
        playLargeFolder: ([f, n = 1]) => cmd((s) => play(s, n)),
        next: () => cmd((s) => play(s, (s.track % Math.max(1, tracks())) + 1)),
        previous: () => cmd((s) => play(s, s.track <= 1 ? tracks() : s.track - 1)),
        loop: ([n = 1]) =>
          cmd((s) => {
            play(s, n);
            s.loop = true;
          }),
        enableLoop: () => cmd((s) => (s.loop = true)),
        disableLoop: () => cmd((s) => (s.loop = false)),
        enableLoopAll: () =>
          cmd((s) => {
            s.loopAll = true;
            if (!s.playing) play(s, 1);
          }),
        disableLoopAll: () => cmd((s) => (s.loopAll = false)),
        randomAll: () => cmd((s) => play(s, 1 + Math.floor(Math.random() * Math.max(1, tracks())))),
        pause: () => cmd((s) => (s.paused = s.playing)),
        start: () =>
          cmd((s) => {
            if (s.playing) s.paused = false;
            else play(s, s.track);
          }),
        stop: () =>
          cmd((s) => {
            s.playing = false;
            s.paused = false;
            s.elapsed = 0;
          }),
        reset: () => cmd((s) => Object.assign(s, { playing: false, paused: false, track: 1, volume: 30 }), 0.5),
        sleep: () => cmd((s) => (s.playing = false)),
        // durum sorguları: yüksek bayt aygıt (SD = 0x02), düşük bayt 0 durdu / 1 çalıyor / 2 duraklatıldı
        readState: () => query((s) => 0x200 | (s.playing ? (s.paused ? 2 : 1) : 0)),
        readVolume: () => query((s) => s.volume),
        readEQ: () => query((s) => s.eq),
        readFileCounts: () => query(() => tracks()),
        readCurrentFileNumber: () => query((s) => s.track),
        readFolderCounts: () => query(() => 1),
        available: () => {
          const s = sync();
          if (!s?.events?.length) return 0;
          const ev = s.events.shift();
          lastType = ev.type;
          lastValue = ev.value;
          return 1;
        },
        readType: () => lastType,
        read: () => lastValue,
      };
    },
  };
}

export const CONSTS = {
  // Adafruit_ST7735 initR seçenekleri
  INITR_GREENTAB: 0x00,
  INITR_REDTAB: 0x01,
  INITR_BLACKTAB: 0x02,
  INITR_18GREENTAB: 0x00,
  INITR_18REDTAB: 0x01,
  INITR_18BLACKTAB: 0x02,
  INITR_144GREENTAB: 0x01,
  INITR_MINI160x80: 0x04,
  // RGB565 renkleri
  ST77XX_BLACK: 0x0000,
  ST77XX_WHITE: 0xffff,
  ST77XX_RED: 0xf800,
  ST77XX_GREEN: 0x07e0,
  ST77XX_BLUE: 0x001f,
  ST77XX_CYAN: 0x07ff,
  ST77XX_MAGENTA: 0xf81f,
  ST77XX_YELLOW: 0xffe0,
  ST77XX_ORANGE: 0xfc00,
  ST7735_BLACK: 0x0000,
  ST7735_WHITE: 0xffff,
  ST7735_RED: 0xf800,
  ST7735_GREEN: 0x07e0,
  ST7735_BLUE: 0x001f,
  ST7735_CYAN: 0x07ff,
  ST7735_MAGENTA: 0xf81f,
  ST7735_YELLOW: 0xffe0,
  ST7735_ORANGE: 0xfc00,
  ILI9341_BLACK: 0x0000,
  ILI9341_NAVY: 0x000f,
  ILI9341_DARKGREEN: 0x03e0,
  ILI9341_DARKCYAN: 0x03ef,
  ILI9341_MAROON: 0x7800,
  ILI9341_PURPLE: 0x780f,
  ILI9341_OLIVE: 0x7be0,
  ILI9341_LIGHTGREY: 0xc618,
  ILI9341_DARKGREY: 0x7bef,
  ILI9341_BLUE: 0x001f,
  ILI9341_GREEN: 0x07e0,
  ILI9341_CYAN: 0x07ff,
  ILI9341_RED: 0xf800,
  ILI9341_MAGENTA: 0xf81f,
  ILI9341_YELLOW: 0xffe0,
  ILI9341_WHITE: 0xffff,
  ILI9341_ORANGE: 0xfd20,
  ILI9341_GREENYELLOW: 0xafe5,
  ILI9341_PINK: 0xfc18,
  // Adafruit_SH110X
  SH110X_WHITE: 1,
  SH110X_BLACK: 0,
  SH110X_INVERSE: 2,
  // AccelStepper arayüzleri
  'AccelStepper::FUNCTION': 0,
  'AccelStepper::DRIVER': 1,
  'AccelStepper::FULL2WIRE': 2,
  'AccelStepper::FULL3WIRE': 3,
  'AccelStepper::FULL4WIRE': 4,
  'AccelStepper::HALF3WIRE': 6,
  'AccelStepper::HALF4WIRE': 8,
  // DFRobotDFPlayerMini
  DFPLAYER_EQ_NORMAL: 0,
  DFPLAYER_EQ_POP: 1,
  DFPLAYER_EQ_ROCK: 2,
  DFPLAYER_EQ_JAZZ: 3,
  DFPLAYER_EQ_CLASSIC: 4,
  DFPLAYER_EQ_BASS: 5,
  DFPLAYER_DEVICE_U_DISK: 1,
  DFPLAYER_DEVICE_SD: 2,
  TimeOut: 0,
  WrongStack: 1,
  DFPlayerCardInserted: 2,
  DFPlayerCardRemoved: 3,
  DFPlayerCardOnline: 4,
  DFPlayerPlayFinished: 5,
  DFPlayerError: 6,
  DFPlayerUSBInserted: 7,
  DFPlayerUSBRemoved: 8,
  DFPlayerUSBOnline: 9,
  DFPlayerCardUSBOnline: 10,
  DFPlayerFeedBack: 11,
  Busy: 1,
  Sleeping: 2,
  SerialWrongStack: 3,
  CheckSumNotMatch: 4,
  FileIndexOut: 5,
  FileMismatch: 6,
  Advertise: 7,
};

/** I2C taramasında görünen r5d modülleri */
export const I2C_DEVICES = [{ type: 'sh1106', sda: 3, scl: 2, minV: 3, addr: (c) => c.props.addr ?? 0x3c }];
