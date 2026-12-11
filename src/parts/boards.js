// Mikrodenetleyici kartları: pin elektriksel modeli ve programın simülasyona bağlanması.
import { BOARDS, gpioTerminals } from '../mcu/boards.js';
import { Runtime } from '../mcu/runtime.js';
import { expireRequests } from '../mcu/wifi.js';
import { defaultExample } from '../mcu/examples.js';
import { stampNumeric } from './util.js';

const SUPPLY_R = 0.05;
const PULL_R = 35000;
const FLOAT = -2;

/**
 * VIN girişi (kart üstü doğrusal regülatör): min — regülatörün kartın gerilimini verebildiği en düşük giriş
 * (Uno/Nano: NCP1117 5 V + düşüm; ESP32 DevKit: VIN = 5 V hattı → AMS1117 3,3 V + düşüm), hi — önerilen üst sınır,
 * idle — kartın kendi tüketimi (MCU + regülatör + güç LED'i). VIN bu eşiğin üstündeyse kart VIN'den beslenir
 * (gerçek kartlarda VIN, USB'ye göre öncelikli: Uno'da karşılaştırıcı + MOSFET, ESP32'de diyot-VEYA);
 * değilse USB kablosundan. Kablo çıkarılmış ve VIN yetersizse kart çalışmaz.
 */
const VIN_SPEC = {
  arduino: { min: 6.5, hi: 12, idle: 0.045, range: '7–12 V' },
  esp32: { min: 4.4, hi: 12, idle: 0.05, range: '5–12 V' },
};
/** VIN'den çekilen akımın yumuşak açılışı (Newton için türevlenebilir): eşiğin ~0,3 V altından başlar. */
const vinOn = (V, min) => 0.5 * (1 + Math.tanh((V - min + 0.15) / 0.06));

function boardPart(key, spec) {
  const gnd = [];
  spec.pins.forEach((p, t) => {
    if (p.kind === 'gnd') gnd.push(t);
  });
  // Aynı GPIO'ya bağlı birden çok terminal (ör. Uno'da SDA = A4) içten bağlıdır
  const byGpio = new Map();
  spec.pins.forEach((p, t) => {
    if (p.kind !== 'gpio') return;
    if (!byGpio.has(p.gpio)) byGpio.set(p.gpio, []);
    byGpio.get(p.gpio).push(t);
  });
  const links = [gnd, ...[...byGpio.values()].filter((g) => g.length > 1)];
  const gpioT = gpioTerminals(spec);
  const vinT = spec.pins.findIndex((p) => p.kind === 'vin');
  const VS = vinT >= 0 ? VIN_SPEC[spec.family] : null;
  /** Kartın o anki beslemesi: 'VIN' | 'USB' | null (beslenmiyor). st.vin: son çözümde VIN−GND gerilimi. */
  const supplyOf = (c, st) => (VS && (st.vin ?? 0) >= VS.min ? 'VIN' : c.props.usb !== false ? 'USB' : null);
  const lang = spec.lang;
  const firstExample = defaultExample(spec.family);

  return {
    type: key,
    name: spec.name,
    prefix: spec.prefix,
    category: 'Kartlar',
    desc: spec.desc,
    board: true,
    spec,
    prunable: true,
    dynamic: true,
    termY: spec.breadboardFriendly ? 0.6 : spec.family === 'rpi' ? 1.05 : 0.9,
    labelY: 2.2,
    terminals: spec.pins.map((p) => ({ ...p })),
    links: () => links,
    groundTerm: gnd[0],
    defaults: () => ({ code: firstExample ? firstExample.code : '', running: true, ...(VS ? { usb: true } : {}) }),
    schema: [
      { kind: 'action', label: '✎ Kodu düzenle', action: 'editCode' },
      ...(VS ? [{ key: 'usb', label: 'USB kablosu', kind: 'toggle', on: '🔌 USB kablosunu çıkar', off: '🔌 USB kablosunu tak' }] : []),
      ...(spec.family === 'arduino' ? [{ kind: 'action', label: '🔌 Gerçek karta yükle', action: 'uploadReal' }] : []),
      { key: 'running', label: 'Program çalışıyor', kind: 'toggle', on: '⏸ Programı durdur', off: '▶ Programı çalıştır' },
      { kind: 'action', label: '⟲ Kartı sıfırla (RESET)', action: 'resetBoard' },
    ],
    initState: () => ({ pins: new Map(), serial: [], error: null, rt: null }),
    onReset(c, st) {
      if (st) st.rt = null;
    },
    tick(c, st, sim, tEnd) {
      if (!c.props.running) return;
      const powered = !!supplyOf(c, st);
      if (!powered) {
        // beslemesiz kart: program durur, pinler boşta; besleme gelince baştan açılır (güç açılışı reseti)
        st.rt = null;
        st.pins = new Map();
      } else if (!st.rt || st.rt.code !== c.props.code) {
        st.pins = new Map();
        st.error = null;
        st.serial = [];
        st.rt = new Runtime({ code: c.props.code, lang, spec, st, startTime: sim.time, read: (g) => readGpio(sim, c, gpioT, g), sim, comp: c });
        st.rt.onWrite = (g, lv) => {
          const t = gpioT.get(g);
          if (t != null) sim.notifyDigital(c, t, lv, st.rt.time);
        };
      }
      if (powered) {
        st.rt.breakpoints = c.props.breakpoints?.length ? new Set(c.props.breakpoints) : null;
        st.rt.runUntil(tEnd);
        if (sim.wifi) expireRequests(sim);
      }
      // Kodla sürülen pinlerin dijital seviyesi (entegreler için)
      const net = sim.net;
      if (net) {
        for (const [g, t] of gpioT) {
          const ps = st.pins.get(g);
          const n = net.netOf(net.nodeOfKey(`${c.id}:${t}`));
          if (n < 0) continue;
          if (ps && ps.mode === 'out') sim.driven.set(n, ps.duty != null ? (ps.duty >= 0.5 ? 1 : 0) : ps.value);
          else sim.driven.delete(n);
        }
      }
    },
    stamp(ctx, c, st, e) {
      const ng = e.nodes[gnd[0]];
      const nv = VS ? e.nodes[vinT] : FLOAT;
      if (nv !== FLOAT) {
        // VIN girişi: regülatör girişi kadar akım çeker (kartın kendi tüketimi + rayların ve pinlerin son adımdaki yükü)
        const load = VS.idle + (st.loadI || 0);
        stampNumeric(ctx, [nv, ng], (v) => {
          const I = load * vinOn(v[0] - v[1], VS.min) + 1e-9 * (v[0] - v[1]);
          return [I, -I];
        });
      }
      if (!supplyOf(c, st)) return;
      spec.pins.forEach((p, t) => {
        const n = e.nodes[t];
        if (p.kind === '5v') supply(ctx, n, ng, 5);
        else if (p.kind === '3v3') supply(ctx, n, ng, 3.3);
        else if (p.kind === 'vsys') supply(ctx, n, ng, 4.7);
      });
      if (!c.props.running) return;
      for (const [g, t] of gpioT) {
        const ps = st.pins.get(g);
        if (!ps) continue;
        const n = e.nodes[t];
        if (ps.mode === 'out') {
          const V = level(ps, ctx.sim) * spec.vcc;
          ctx.g(n, ng, 1 / spec.rout);
          ctx.i(ng, n, V / spec.rout);
        } else if (ps.mode === 'pullup') {
          ctx.g(n, ng, 1 / PULL_R);
          ctx.i(ng, n, spec.vcc / PULL_R);
        } else if (ps.mode === 'pulldown') {
          ctx.g(n, ng, 1 / PULL_R);
        }
      }
    },
    report(c, st, S) {
      const vg = S.v(gnd[0]);
      let supplyI = 0;
      spec.pins.forEach((p, t) => {
        if (S.floating(t)) return;
        const V = p.kind === '5v' ? 5 : p.kind === '3v3' ? 3.3 : p.kind === 'vsys' ? 4.7 : null;
        if (V != null) supplyI += (V - (S.v(t) - vg)) / SUPPLY_R;
      });
      const pins = new Map();
      for (const [g, t] of gpioT) {
        const ps = st.pins.get(g);
        const v = S.floating(t) ? null : S.v(t) - vg;
        let i = 0;
        if (ps && c.props.running && ps.mode === 'out' && v != null) {
          const V = level(ps, S.sim) * spec.vcc;
          i = (V - v) / spec.rout;
        }
        pins.set(g, { v, i: Math.abs(i) < 1e-9 ? 0 : i, mode: ps?.mode || 'in', value: ps?.value ?? 0, duty: ps?.duty ?? null, tone: ps?.tone || 0 });
        supplyI += Math.max(0, i);
      }
      const I = Math.abs(supplyI) < 1e-9 ? 0 : supplyI;
      const supply = supplyOf(c, st);
      const vin = VS && !S.floating(vinT) ? S.v(vinT) - vg : null;
      if (supply === 'VIN') {
        const Iv = (VS.idle + (st.loadI || 0)) * vinOn(vin, VS.min);
        return { V: spec.vcc, I: Iv, P: vin * Iv, pins, supply, vin };
      }
      return { V: supply ? spec.vcc : 0, I, P: 5 * I, pins, supply, vin };
    },
    commit(c, st, S) {
      if (!VS) return;
      const vg = S.v(gnd[0]);
      st.vin = S.floating(vinT) ? 0 : S.v(vinT) - vg;
      // rayların (5V / 3V3 pinleri) ve çıkış pinlerinin verdiği akım: bir sonraki adımda VIN'den çekilir
      let load = 0;
      spec.pins.forEach((p, t) => {
        if (S.floating(t)) return;
        const V = p.kind === '5v' ? 5 : p.kind === '3v3' ? 3.3 : null;
        if (V != null && supplyOf(c, st)) load += Math.max(0, (V - (S.v(t) - vg)) / SUPPLY_R);
      });
      if (c.props.running && supplyOf(c, st)) {
        for (const [g, t] of gpioT) {
          const ps = st.pins.get(g);
          if (!ps || ps.mode !== 'out' || S.floating(t)) continue;
          load += Math.max(0, (level(ps, S.sim) * spec.vcc - (S.v(t) - vg)) / spec.rout);
        }
      }
      st.loadI = Math.min(load, 2);
    },
    warn(c, st, r) {
      if (st.error) return `${c.label}: program hatası (satır ${st.error.line ?? '?'}) — ${st.error.message}`;
      if (!r?.pins) return null;
      for (const [g, p] of r.pins) {
        if (Math.abs(p.i) > spec.maxPinCurrent) {
          return `${c.label} pin ${g} üzerinden ${(Math.abs(p.i) * 1000).toFixed(0)} mA çekiliyor (sınır ${spec.maxPinCurrent * 1000} mA) — pin zarar görebilir, direnç ekle.`;
        }
      }
      if (VS && r.supply == null) return `${c.label}: kart beslenmiyor — USB kablosu çıkarılmış ve VIN’de yeterli gerilim yok (VIN’e ${VS.range} ver).`;
      if (r.supply === 'VIN' && r.vin > VS.hi + 0.5) return `${c.label}: VIN ${r.vin.toFixed(1)} V — önerilen ${VS.range}; kart üstü regülatör aşırı ısınır.`;
      if (r.supply !== 'VIN' && r.I > 0.5) return `${c.label} USB’den ${r.I.toFixed(2)} A çekiyor (sınır 0,5 A).`;
      return null;
    },
  };
}

/** Pin seviyesi: PWM fazına göre 0/1 (faz yoksa ortalama). */
function level(ps, sim) {
  if (ps.duty == null) return ps.value ? 1 : 0;
  const ph = sim?.pwmPhase;
  return ph == null ? ps.duty : ph < ps.duty ? 1 : 0;
}

function supply(ctx, n, ng, V) {
  ctx.g(n, ng, 1 / SUPPLY_R);
  ctx.i(ng, n, V / SUPPLY_R);
}

function readGpio(sim, comp, gpioT, g) {
  const t = gpioT.get(g);
  if (t == null) return null;
  const spec = BOARDS[comp.type];
  const gndT = spec.pins.findIndex((p) => p.kind === 'gnd');
  const v = sim.terminalVoltage(comp, t);
  if (v == null) return null;
  return v - (sim.terminalVoltage(comp, gndT) ?? 0);
}

export const PARTS = Object.entries(BOARDS).map(([k, spec]) => boardPart(k, spec));
