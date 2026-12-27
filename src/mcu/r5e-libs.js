// r5e: haberleşme modüllerinin Arduino kütüphaneleri
// SoftwareSerial (r5e modüllerine + kartlar arası UART), donanım Serial TX yönlendirmesi,
// LoRa (sandeepmistry), MCP_CAN (coryjfowler mcp_can), PCF8574 (RobTillaart + xreef API'leri),
// TCA9548A (Dempsey) / TCA9548 (RobTillaart), TwoWire (beginTransmission / write / requestFrom).
import { gpioTerminals } from './boards.js';
import { tcaAwake } from '../parts/i2c.js';
import { stOf, uartToModules, uartToNet, tcaAddr, loraAirtime, loraLink, garble } from '../parts/r5e.js';

let currentLoRa = null; // CONSTS içindeki LoRa nesnesi, classes() çağrısında bu çalışma zamanı için kurulur

function spiPins(rt) {
  if (rt.spec.family === 'esp32') return { mosi: 23, miso: 19, sck: 18, ss: 5, rst: 14, irq: 2, name: 'GPIO23 / GPIO19 / GPIO18' };
  if (rt.spec.board === 'mega' || rt.comp?.type === 'mega') return { mosi: 51, miso: 50, sck: 52, ss: 53, rst: 9, irq: 2, name: 'D51 / D50 / D52' };
  return { mosi: 11, miso: 12, sck: 13, ss: 10, rst: 9, irq: 2, name: 'D11 / D12 / D13' };
}

/** Serial.print kuralları (runtime printArg ile aynı) */
function fmt(args, node) {
  const [v, base] = args;
  const a0 = node?.args?.[0];
  if (typeof v === 'string') return v;
  if (typeof v !== 'number') return String(v ?? '');
  if (base === undefined) {
    if (a0?.ty === 'f') return Number.isNaN(v) ? 'nan' : v.toFixed(2);
    if (a0?.ty === 'i8') return String.fromCharCode(v);
    if (Number.isNaN(v)) return 'nan';
    return Number.isInteger(v) ? String(v) : v.toFixed(2);
  }
  if (!Number.isNaN(v) && (a0?.ty === 'f' || !Number.isInteger(v))) return v.toFixed(Math.max(0, Math.min(20, Math.trunc(base))));
  if (base === 16) return (v >>> 0).toString(16).toUpperCase();
  if (base === 2) return (v >>> 0).toString(2);
  if (base === 8) return (v >>> 0).toString(8);
  return String(Math.trunc(v));
}

/**
 * Ham I2C: PCF8574 ve TCA9548A'ya bayt yazar/okur, öteki modüllerde yalnız adres yanıtını (ACK) verir.
 * Arduino TwoWire ile MicroPython machine.I2C ve Raspberry Pi smbus aynı işlevleri kullanır.
 */
export function rawI2C(rt, M) {
  const sim = () => rt.sim;
  const powered = (c, v) => (sim()?.result?.comp.get(c.id)?.V ?? 0) >= v;
  const resolveSoon = () => {
    if (typeof rt.limit === 'number') rt.limit = Math.min(rt.limit, rt.time);
  };
  const find = (pred) => sim()?.circuit.components.find(pred) || null;
  const findPcf = (addr) => find((c) => c.type === 'pcf8574' && Number(c.props.addr) === addr && powered(c, 2.3) && M.i2cReach(c, 2, 3));
  const findTca = (addr) => find((c) => c.type === 'tca9548a' && tcaAwake(sim(), c) && tcaAddr(sim(), c) === addr && M.i2cReach(c, 2, 3));
  const pcfWrite = (m, byte) => {
    stOf(sim(), m).out = byte & 0xff;
    resolveSoon();
  };
  const pcfRead = (m) => {
    const st = stOf(sim(), m);
    const v = st.inByte ?? 0xff;
    st.lastRead = v;
    if (st.int) {
      st.int = false;
      resolveSoon();
    }
    return v;
  };
  const tcaSet = (m, mask) => {
    stOf(sim(), m).mask = mask & 0xff;
    resolveSoon();
  };
  return {
    findPcf,
    findTca,
    pcfWrite,
    pcfRead,
    tcaSet,
    /** @returns {boolean} adres yanıt verdi mi (ACK) */
    write(addr, bytes) {
      rt.time += (bytes.length + 1) * 9e-5; // 100 kHz
      const pcf = findPcf(addr);
      const tca = findTca(addr);
      if (bytes.length) {
        const last = bytes[bytes.length - 1];
        if (pcf) pcfWrite(pcf, last);
        if (tca) tcaSet(tca, last);
      }
      return !!(pcf || tca) || M.i2cAddresses().includes(addr);
    },
    /** @returns {number[] | null} okunan baytlar; veri okunabilen bir modül yoksa null */
    read(addr, n) {
      rt.time += (n + 1) * 9e-5;
      const pcf = findPcf(addr);
      if (pcf) return new Array(n).fill(pcfRead(pcf));
      const tca = findTca(addr);
      return tca ? new Array(n).fill(stOf(sim(), tca).mask || 0) : null;
    },
  };
}

export function classes(rt, M, L) {
  void L;
  const sim = () => rt.sim;
  const gt = rt.spec ? gpioTerminals(rt.spec) : new Map();
  const netOfPin = (g) => {
    const s = sim();
    if (!s || !rt.comp || !gt.has(g)) return null;
    const n = s.netOfTerm(rt.comp, gt.get(g));
    return n == null || n < -1 ? null : n;
  };
  const powered = (c, v) => (sim()?.result?.comp.get(c.id)?.V ?? 0) >= v;
  const resolveSoon = () => {
    if (typeof rt.limit === 'number') rt.limit = Math.min(rt.limit, rt.time);
  };
  const baudMap = () => (rt.st.uartBaud ||= new Map());

  /** Kartın txPin'inden çıkan seri veri: HC-05 telefon günlüğü, r5e modülleri, aynı ağdaki diğer kartların RX'i */
  const fromBoard = (txPin, text, baud = null) => {
    const s = sim();
    if (!s || !text) return;
    const net = netOfPin(txPin);
    if (net == null) return;
    // HC-05 (libs.js uartWrite ile aynı)
    for (const c of s.circuit.components) {
      if (c.type !== 'hc05' || s.netOfTerm(c, 1) !== net || !powered(c, 3.3)) continue;
      const st = M.stateOf(c);
      if (!st.log) st.log = [];
      st.rxPartial = (st.rxPartial || '') + text;
      const parts = st.rxPartial.split('\n');
      st.rxPartial = parts.pop();
      for (const p of parts) st.log.push({ dir: 'in', text: p.replace(/\r$/, '') });
      if (st.log.length > 200) st.log.splice(0, st.log.length - 200);
    }
    uartToModules(s, net, text, null, baud, rt.time);
    // kartlar arası doğrudan TX → RX
    for (const d of s.boardPinsOnNet(net)) {
      if (!d.st || d.board.id === rt.comp?.id) continue;
      const bb = d.st.uartBaud?.get(d.g);
      const str = bb && baud && bb !== baud ? garble(text) : text;
      if ((d.spec.family === 'arduino' && d.g === 0) || (d.spec.family === 'esp32' && d.g === 3)) d.st.rx = ((d.st.rx || '') + str).slice(-4000);
      if (!d.st.uartRx) d.st.uartRx = new Map();
      d.st.uartRx.set(d.g, ((d.st.uartRx.get(d.g) || '') + str).slice(-4000));
    }
  };

  // Donanım Serial (TX = D1 / GPIO1): libs.js onSerialOut'u bizden sonra atar; atanan işleve r5e yönlendirmesini ekle
  if (rt.spec && (rt.spec.family === 'arduino' || rt.spec.family === 'esp32')) {
    let inner = rt.onSerialOut;
    const txPin = 1;
    const wrapped = (t) => {
      if (inner) inner(t);
      fromBoard(txPin, t);
    };
    try {
      Object.defineProperty(rt, 'onSerialOut', {
        configurable: true,
        enumerable: true,
        get: () => wrapped,
        set: (f) => {
          inner = f === wrapped ? inner : f;
        },
      });
    } catch {
      /* özellik tanımlanamazsa yönlendirme yok */
    }
  }

  const { findPcf, findTca, pcfWrite, pcfRead, tcaSet, write: i2cWrite, read: i2cRead } = rawI2C(rt, M);

  // TwoWire: temel begin/setClock + ham I2C (beginTransmission / write / endTransmission / requestFrom / read)
  const TwoWire = () => {
    let txAddr = null;
    let txBuf = [];
    let rxBuf = [];
    return {
      begin: () => undefined,
      setClock: () => undefined,
      end: () => undefined,
      setWireTimeout: () => undefined,
      beginTransmission: ([a]) => {
        txAddr = Number(a);
        txBuf = [];
      },
      write: ([v]) => {
        if (typeof v === 'string') for (const ch of v) txBuf.push(ch.charCodeAt(0) & 0xff);
        else if (Array.isArray(v)) for (const x of v) txBuf.push(Number(x) & 0xff);
        else txBuf.push(Number(v) & 0xff);
        return 1;
      },
      endTransmission: () => {
        const a = txAddr;
        txAddr = null;
        if (a == null) return 4;
        return i2cWrite(a, txBuf) ? 0 : 2; // 2: adres NACK
      },
      requestFrom: ([a, n = 1]) => {
        rxBuf = i2cRead(Number(a), Number(n)) || [];
        return rxBuf.length;
      },
      available: () => rxBuf.length,
      read: () => (rxBuf.length ? rxBuf.shift() : -1),
    };
  };

  // ------------------------------------------------------------ PCF8574
  const PCF8574 = ([addr = 0x20]) => {
    const a = Number(addr);
    let out = 0xff; // xreef: pinMode OUTPUT ile yazılan, INPUT uçlar 1
    let err = 0;
    const dev = () => {
      const m = findPcf(a);
      err = m ? 0 : 0x82;
      return m;
    };
    const wr = (byte) => {
      out = byte & 0xff;
      rt.time += 3e-4;
      const m = dev();
      if (m) pcfWrite(m, out);
      return m ? 1 : 0;
    };
    const rd = () => {
      rt.time += 3e-4;
      const m = dev();
      return m ? pcfRead(m) : out;
    };
    return {
      begin: ([v] = []) => {
        if (typeof v === 'number' && v >= 0 && v <= 255) wr(v);
        else wr(out);
        return dev() ? 1 : 0;
      },
      isConnected: () => (dev() ? 1 : 0),
      getAddress: () => a,
      write8: ([v]) => wr(Number(v)),
      read8: () => rd(),
      write: ([pin, v]) => wr(v ? out | (1 << pin) : out & ~(1 << pin)),
      read: ([pin]) => (rd() >> Number(pin)) & 1,
      toggle: ([pin]) => wr(out ^ (1 << pin)),
      toggleMask: ([mask]) => wr(out ^ Number(mask)),
      shiftRight: ([n = 1]) => wr(out >> n),
      shiftLeft: ([n = 1]) => wr(out << n),
      valueOut: () => out,
      lastRead: () => (dev() ? stOf(sim(), dev()).lastRead ?? 0xff : 0xff),
      lastError: () => err,
      // xreef PCF8574 API
      pinMode: ([pin, mode]) => {
        if (mode === 1) wr(out); // OUTPUT: mandal değişmez
        else wr(out | (1 << pin)); // INPUT / INPUT_PULLUP: uç 1 (zayıf HIGH) olmalı
      },
      digitalWrite: ([pin, v]) => wr(v ? out | (1 << pin) : out & ~(1 << pin)),
      digitalRead: ([pin]) => (rd() >> Number(pin)) & 1,
    };
  };

  // ------------------------------------------------------------ TCA9548A (Dempsey) ve TCA9548 (Tillaart)
  const mux = (addr = 0x70) => {
    const a = Number(addr);
    let mask = 0;
    const dev = () => findTca(a);
    const apply = () => {
      rt.time += 2e-4;
      const m = dev();
      if (m) tcaSet(m, mask);
      return m ? 1 : 0;
    };
    return {
      dev,
      get mask() {
        return mask;
      },
      set(v) {
        mask = Number(v) & 0xff;
        return apply();
      },
    };
  };
  const TCA9548A = ([addr = 0x70] = []) => {
    const x = mux(addr);
    return {
      begin: () => {
        x.set(0);
        return x.dev() ? 1 : 0;
      },
      openChannel: ([ch]) => x.set(x.mask | (1 << ch)),
      closeChannel: ([ch]) => x.set(x.mask & ~(1 << ch)),
      closeAll: () => x.set(0),
      openAll: () => x.set(0xff),
      writeRegister: ([v]) => x.set(v),
      readRegister: () => (x.dev() ? stOf(sim(), x.dev()).mask || 0 : 0),
    };
  };
  const TCA9548 = ([addr = 0x70] = []) => {
    const x = mux(addr);
    return {
      begin: ([m = 0] = []) => {
        x.set(m);
        return x.dev() ? 1 : 0;
      },
      isConnected: () => (x.dev() ? 1 : 0),
      selectChannel: ([ch]) => x.set(1 << ch),
      enableChannel: ([ch]) => x.set(x.mask | (1 << ch)),
      disableChannel: ([ch]) => x.set(x.mask & ~(1 << ch)),
      isEnabled: ([ch]) => (x.mask >> ch) & 1,
      disableAllChannels: () => x.set(0),
      setChannelMask: ([m]) => x.set(m),
      getChannelMask: () => (x.dev() ? stOf(sim(), x.dev()).mask || 0 : x.mask),
      channelCount: () => 8,
      reset: () => x.set(0),
    };
  };

  // ------------------------------------------------------------ SoftwareSerial (r5e modüllerine de yazar)
  const SoftwareSerial = ([rxPin, txPin]) => {
    let baud = null;
    const send = (text) => {
      if (baud) rt.time += (text.length * 10) / baud; // yazılımsal UART meşgul bekler
      fromBoard(txPin, text, baud);
    };
    return {
      begin: ([b]) => {
        baud = Number(b) || null;
        if (baud) baudMap().set(rxPin, baud);
        // gerçek SoftwareSerial: TX çıkış ve boşta HIGH (UART boşta seviyesi)
        try {
          rt.setMode(txPin, 'out');
          rt.write(txPin, 1);
        } catch {
          /* pin yoksa yok say */
        }
      },
      end: () => undefined,
      ...rt.streamReader(rxPin),
      print: (args, n) => {
        send(fmt(args, n));
        return 0;
      },
      println: (args, n) => {
        send(`${args.length ? fmt(args, n) : ''}\r\n`);
        return 0;
      },
      write: ([ch]) => {
        send(typeof ch === 'number' ? String.fromCharCode(ch & 0xff) : String(ch));
        return 1;
      },
      flush: () => undefined,
      listen: () => 1,
      isListening: () => 1,
      overflow: () => 0,
    };
  };

  // ------------------------------------------------------------ LoRa (sandeepmistry/arduino-LoRa)
  const lora = (() => {
    const sp = spiPins(rt);
    let pins = { ss: sp.ss, rst: sp.rst, dio0: sp.irq };
    let mod = null;
    const cfg = { freq: 433e6, sf: 7, bw: 125e3, cr: 5, sync: 0x12, crc: false, txp: 17, pre: 8, iq: false };
    let tx = null;
    let cur = null; // okunan paket
    let last = { rssi: -157, snr: 0 };
    const st = () => (mod ? stOf(sim(), mod) : null);
    const setMode = (m) => {
      const s = st();
      if (s && s.mode !== m) {
        s.mode = m;
        resolveSoon();
      }
    };
    const same = (a, b) => Math.abs(a.freq - b.freq) < 2e4 && a.sf === b.sf && a.bw === b.bw && a.sync === b.sync && a.iq === b.iq;
    const add = (s) => {
      if (tx) tx.push(...[...String(s)].map((c) => c.charCodeAt(0) & 0xff));
    };
    const obj = {
      setPins: ([ss = sp.ss, rst = sp.rst, dio0 = sp.irq]) => {
        pins = { ss, rst, dio0 };
      },
      setSPIFrequency: () => undefined,
      setSPI: () => undefined,
      begin: ([freq]) => {
        const s = sim();
        mod = null;
        if (s)
          mod =
            s.circuit.components.find((c) => {
              if (c.type !== 'sx1278' || !powered(c, 1.8)) return false;
              return M.sameNet(c, 4, pins.ss) && M.sameNet(c, 5, sp.mosi) && M.sameNet(c, 6, sp.miso) && M.sameNet(c, 7, sp.sck);
            }) || null;
        rt.time += 0.01;
        if (!mod) return 0;
        cfg.freq = Number(freq) || 433e6;
        const ms = st();
        ms.cfg = cfg;
        ms.inbox = [];
        if (cfg.freq < 410e6 || cfg.freq > 525e6) {
          ms.badFreq = true;
          return 0;
        }
        setMode('stdby');
        return 1;
      },
      end: () => {
        setMode('sleep');
        mod = null;
      },
      beginPacket: ([implicit = 0] = []) => {
        if (!mod) return 0;
        tx = [];
        cfg.implicit = !!implicit;
        return 1;
      },
      print: (args, n) => {
        add(fmt(args, n));
        return 0;
      },
      println: (args, n) => {
        add(`${args.length ? fmt(args, n) : ''}\r\n`);
        return 0;
      },
      write: ([v, len]) => {
        if (!tx) return 0;
        if (Array.isArray(v)) {
          const k = len == null ? v.length : Math.min(Number(len), v.length);
          for (let i = 0; i < k; i++) tx.push(Number(v[i]) & 0xff);
          return k;
        }
        if (typeof v === 'string') {
          add(len == null ? v : v.slice(0, len));
          return len ?? v.length;
        }
        tx.push(Number(v) & 0xff);
        return 1;
      },
      endPacket: () => {
        if (!mod || !tx) return 0;
        const bytes = tx.slice(0, 255);
        tx = null;
        const s = sim();
        const toa = loraAirtime(bytes.length, cfg);
        const t0 = rt.time;
        setMode('tx');
        const ms = st();
        ms.tx = (ms.tx || 0) + 1;
        for (const o of s.circuit.components) {
          if (o === mod || o.type !== 'sx1278' || !powered(o, 1.8)) continue;
          const os = stOf(s, o);
          if (!os.cfg || os.mode === 'sleep' || os.mode === 'tx' || !same(cfg, os.cfg)) continue; // standby'daki alıcı da (parsePacket ilk çağrıda RX'e geçer) kaçırmasın
          const d = Math.max(Number(mod.props.dist) || 0, Number(o.props.dist) || 0);
          const link = loraLink(d, { freq: cfg.freq, sf: cfg.sf, bw: cfg.bw, txp: cfg.txp });
          if (!link.ok) {
            os.lowLink = link.rssi;
            continue;
          }
          os.lowLink = 0;
          os.inbox.push({ at: t0 + toa, bytes, rssi: link.rssi, snr: link.snr });
          if (os.inbox.length > 8) os.inbox.shift();
          os.irq = true;
        }
        rt.time += toa; // eşzamanlı endPacket: gönderim bitene dek bekler
        setMode('stdby');
        return 1;
      },
      parsePacket: ([size = 0] = []) => {
        void size;
        if (!mod) return 0;
        const ms = st();
        if (ms.mode !== 'rx') setMode('rx');
        const i = ms.inbox.findIndex((p) => p.at <= rt.time);
        if (i < 0) return 0;
        const p = ms.inbox.splice(i, 1)[0];
        ms.rx = (ms.rx || 0) + 1;
        ms.rssi = p.rssi;
        if (!ms.inbox.length && ms.irq) {
          ms.irq = false;
          resolveSoon();
        }
        cur = [...p.bytes];
        last = { rssi: p.rssi, snr: p.snr };
        return p.bytes.length;
      },
      available: () => (cur ? cur.length : 0),
      read: () => (cur && cur.length ? cur.shift() : -1),
      peek: () => (cur && cur.length ? cur[0] : -1),
      readString: () => {
        const s = cur ? String.fromCharCode(...cur) : '';
        cur = [];
        return s;
      },
      flush: () => undefined,
      packetRssi: () => last.rssi,
      packetSnr: () => last.snr,
      packetFrequencyError: () => 0,
      rssi: () => (mod ? -110 : -157),
      receive: () => setMode('rx'),
      idle: () => setMode('stdby'),
      sleep: () => setMode('sleep'),
      setTxPower: ([p]) => {
        cfg.txp = Math.max(2, Math.min(20, Number(p)));
      },
      setFrequency: ([f]) => {
        cfg.freq = Number(f);
      },
      setSpreadingFactor: ([sf]) => {
        cfg.sf = Math.max(6, Math.min(12, Math.round(Number(sf))));
      },
      setSignalBandwidth: ([bw]) => {
        cfg.bw = Number(bw);
      },
      setCodingRate4: ([d]) => {
        cfg.cr = Math.max(5, Math.min(8, Math.round(Number(d))));
      },
      setPreambleLength: ([n]) => {
        cfg.pre = Number(n);
      },
      setSyncWord: ([w]) => {
        cfg.sync = Number(w) & 0xff;
      },
      enableCrc: () => {
        cfg.crc = true;
      },
      disableCrc: () => {
        cfg.crc = false;
      },
      enableInvertIQ: () => {
        cfg.iq = true;
      },
      disableInvertIQ: () => {
        cfg.iq = false;
      },
      setGain: () => undefined,
      random: () => Math.floor(Math.random() * 256),
    };
    return obj;
  })();
  currentLoRa = lora;

  // ------------------------------------------------------------ MCP_CAN (coryjfowler/MCP_CAN_lib)
  const KBPS = { 0: 4.096, 1: 5, 2: 10, 3: 20, 4: 31.25, 5: 33.3, 6: 40, 7: 50, 8: 80, 9: 100, 10: 125, 11: 200, 12: 250, 13: 500, 14: 1000 };
  const CLK = { 0: 20, 1: 16, 2: 8 };
  const MCP_CAN = ([cs]) => {
    let mod = null;
    let rid = 0;
    let rext = 0;
    let rlen = 0;
    let rbuf = [];
    const st = () => (mod ? stOf(sim(), mod) : null);
    const node = () => st()?.can;
    const busOf = () => {
      const s = sim();
      if (!s || !mod) return [];
      const h = s.netOfTerm(mod, 7);
      const l = s.netOfTerm(mod, 8);
      if (h == null || l == null || h < -1 || l < -1) return [mod];
      return s.circuit.components.filter((c) => c.type === 'mcp2515' && powered(c, 4.5) && s.netOfTerm(c, 7) === h && s.netOfTerm(c, 8) === l);
    };
    const accept = (n, id, ext) => {
      const m = n.masks;
      const f = n.filts;
      const ok = (mask, fl) => mask == null || mask === 0 || fl.some((x) => x != null && (id & mask) === (x & mask));
      if (!m[0] && !m[1]) return true;
      void ext;
      return ok(m[0], [f[0], f[1]]) || ok(m[1], [f[2], f[3], f[4], f[5]]);
    };
    const send = (id, ext, len, buf) => {
      const n = node();
      if (!n) return 2;
      len = Math.max(0, Math.min(8, Number(len) | 0));
      const data = [];
      for (let i = 0; i < len; i++) data.push(Number(buf?.[i] ?? 0) & 0xff);
      const msg = { id: Number(id) >>> 0, ext: ext ? 1 : 0, data };
      if (n.mode === 0x40) {
        // geri döngü: mesaj yalnız kendine
        if (accept(n, msg.id, msg.ext)) st().inbox.push(msg);
        resolveSoon();
        return 0;
      }
      if (n.mode !== 0) return 2; // uyku / yalnız dinleme kipinde gönderilmez
      const bus = busOf();
      const s = sim();
      const terms = bus.filter((c) => c.props.term).length;
      const ms = st();
      const bits = (ext ? 128 : 108) + len * 8;
      rt.time += bits / (n.rate * 1000);
      ms.noTerm = terms === 0 && bus.length > 1;
      let acked = false;
      let mism = false;
      for (const o of bus) {
        if (o === mod) continue;
        const os = stOf(s, o);
        const on = os.can;
        if (!on) continue;
        if (Math.abs(on.rate - n.rate) > 0.02 * n.rate) {
          mism = true;
          os.bitErr = true;
          continue;
        }
        os.bitErr = false;
        if (terms === 0) continue;
        if (on.mode === 0x20) continue; // uyku
        if (on.mode === 0) acked = true; // normal kipteki düğüm onaylar (yalnız dinleme onaylamaz)
        if ((on.mode === 0 || on.mode === 0x60) && accept(on, msg.id, msg.ext)) {
          if (os.inbox.length < 2) os.inbox.push(msg); // 2 alma tamponu
          else os.overflow = (os.overflow || 0) + 1;
        }
      }
      ms.bitErr = mism && !acked;
      resolveSoon();
      if (!acked) {
        rt.time += 0.05;
        ms.txErr = (ms.txErr || 0) + 1;
        return 7; // CAN_SENDMSGTIMEOUT
      }
      ms.tx = (ms.tx || 0) + 1;
      return 0;
    };
    const take = () => {
      const ms = st();
      if (!ms?.inbox?.length) return null;
      const m = ms.inbox.shift();
      ms.rx = (ms.rx || 0) + 1;
      resolveSoon();
      return m;
    };
    return {
      begin: ([idmode = 3, speed = 13, clock = 1]) => {
        const s = sim();
        mod = null;
        if (s) {
          const sp = spiPins(rt);
          mod = s.circuit.components.find((c) => c.type === 'mcp2515' && powered(c, 2.7) && M.sameNet(c, 4, cs) && M.sameNet(c, 2, sp.mosi) && M.sameNet(c, 3, sp.miso) && M.sameNet(c, 1, sp.sck)) || null;
        }
        rt.time += 0.01;
        if (!mod) return 1; // CAN_FAILINIT
        const ms = st();
        const nominal = KBPS[Number(speed)] ?? 500;
        const codeClk = CLK[Number(clock)] ?? 16;
        // kodda yazılan kristal ile karttaki kristal farklıysa gerçek bit hızı orantılı kayar
        const rate = nominal * (Number(mod.props.xtal) / codeClk);
        ms.can = { mode: 0x40, rate, nominal, idmode: Number(idmode), masks: [0, 0], filts: [null, null, null, null, null, null] };
        ms.inbox = [];
        ms.bitErr = false;
        ms.noTerm = false;
        resolveSoon();
        return 0;
      },
      setMode: ([m]) => {
        const n = node();
        if (!n) return 1;
        n.mode = Number(m);
        return 0;
      },
      init_Mask: ([num, ext, val]) => {
        const n = node();
        if (!n) return 1;
        n.masks[num ? 1 : 0] = Number(val) >>> 0;
        void ext;
        return 0;
      },
      init_Filt: ([num, ext, val]) => {
        const n = node();
        if (!n) return 1;
        n.filts[Math.max(0, Math.min(5, num))] = Number(val) >>> 0;
        void ext;
        return 0;
      },
      sendMsgBuf: (args) => {
        if (args.length >= 4) return send(args[0], args[1], args[2], args[3]);
        const id = Number(args[0]) >>> 0;
        return send(id & 0x1fffffff, id & 0x80000000 ? 1 : 0, args[1], args[2]);
      },
      readMsgBuf: (args, n, refs) => {
        const m = take();
        if (!m) return 4; // CAN_NOMSG
        rid = m.id;
        rext = m.ext;
        rlen = m.data.length;
        rbuf = m.data;
        if (args.length >= 4) {
          refs?.[0]?.(m.id);
          refs?.[1]?.(m.ext);
          refs?.[2]?.(rlen);
          const out = args[3];
          if (Array.isArray(out)) for (let i = 0; i < rlen; i++) out[i] = m.data[i];
        } else {
          refs?.[0]?.(m.ext ? (m.id | 0x80000000) >>> 0 : m.id);
          refs?.[1]?.(rlen);
          const out = args[2];
          if (Array.isArray(out)) for (let i = 0; i < rlen; i++) out[i] = m.data[i];
        }
        return 0;
      },
      checkReceive: () => (st()?.inbox?.length ? 3 : 4),
      checkError: () => (st()?.bitErr || st()?.noTerm ? 5 : 0),
      getError: () => 0,
      errorCountRX: () => 0,
      errorCountTX: () => Math.min(255, (st()?.txErr || 0) * 8),
      getCanId: () => rid,
      isExtendedFrame: () => rext,
      isRemoteRequest: () => 0,
      getLen: () => rlen,
      getBuf: () => rbuf,
      enOneShotTX: () => 0,
      disOneShotTX: () => 0,
      setSleepWakeup: () => 0,
    };
  };

  return { SoftwareSerial, TwoWire, PCF8574, TCA9548A, TCA9548, MCP_CAN };
}

export const CONSTS = {
  /** Global LoRa nesnesi (classes() bu çalışma zamanı için kurar) */
  get LoRa() {
    return currentLoRa;
  },
  // mcp_can dönüş kodları
  CAN_OK: 0,
  CAN_FAILINIT: 1,
  CAN_FAILTX: 2,
  CAN_MSGAVAIL: 3,
  CAN_NOMSG: 4,
  CAN_CTRLERROR: 5,
  CAN_GETTXBFTIMEOUT: 6,
  CAN_SENDMSGTIMEOUT: 7,
  CAN_FAIL: 0xff,
  // kimlik kipleri
  MCP_STDEXT: 0,
  MCP_STD: 1,
  MCP_EXT: 2,
  MCP_ANY: 3,
  // çalışma kipleri
  MCP_NORMAL: 0x00,
  MCP_SLEEP: 0x20,
  MCP_LOOPBACK: 0x40,
  MCP_LISTENONLY: 0x60,
  // kristal
  MCP_20MHZ: 0,
  MCP_16MHZ: 1,
  MCP_8MHZ: 2,
  // bit hızları
  CAN_4K096BPS: 0,
  CAN_5KBPS: 1,
  CAN_10KBPS: 2,
  CAN_20KBPS: 3,
  CAN_31K25BPS: 4,
  CAN_33K3BPS: 5,
  CAN_40KBPS: 6,
  CAN_50KBPS: 7,
  CAN_80KBPS: 8,
  CAN_100KBPS: 9,
  CAN_125KBPS: 10,
  CAN_200KBPS: 11,
  CAN_250KBPS: 12,
  CAN_500KBPS: 13,
  CAN_1000KBPS: 14,
  // PCF8574 (xreef) uç adları
  P0: 0,
  P1: 1,
  P2: 2,
  P3: 3,
  P4: 4,
  P5: 5,
  P6: 6,
  P7: 7,
};

/** I2C taramasında görünen r5e modülleri */
export const I2C_DEVICES = [
  { type: 'pcf8574', sda: 2, scl: 3, minV: 2.3, addr: (c) => Number(c.props.addr) },
  { type: 'tca9548a', sda: 2, scl: 3, minV: 1.65, addr: (c, r, sim) => tcaAddr(sim, c) },
];
