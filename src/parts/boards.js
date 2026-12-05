// Mikrodenetleyici kartları: pin elektriksel modeli ve programın simülasyona bağlanması.
import { BOARDS, gpioTerminals } from '../mcu/boards.js';
import { Runtime } from '../mcu/runtime.js';
import { expireRequests } from '../mcu/wifi.js';
import { defaultExample } from '../mcu/examples.js';

const SUPPLY_R = 0.05;
const PULL_R = 35000;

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
    defaults: () => ({ code: firstExample ? firstExample.code : '', running: true }),
    schema: [
      { kind: 'action', label: '✎ Kodu düzenle', action: 'editCode' },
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
      if (!st.rt || st.rt.code !== c.props.code) {
        st.pins = new Map();
        st.error = null;
        st.serial = [];
        st.rt = new Runtime({ code: c.props.code, lang, spec, st, startTime: sim.time, read: (g) => readGpio(sim, c, gpioT, g), sim, comp: c });
        st.rt.onWrite = (g, lv) => {
          const t = gpioT.get(g);
          if (t != null) sim.notifyDigital(c, t, lv, st.rt.time);
        };
      }
      st.rt.breakpoints = c.props.breakpoints?.length ? new Set(c.props.breakpoints) : null;
      st.rt.runUntil(tEnd);
      if (sim.wifi) expireRequests(sim);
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
      return { V: spec.vcc, I, P: 5 * I, pins };
    },
    warn(c, st, r) {
      if (st.error) return `${c.label}: program hatası (satır ${st.error.line ?? '?'}) — ${st.error.message}`;
      if (!r?.pins) return null;
      for (const [g, p] of r.pins) {
        if (Math.abs(p.i) > spec.maxPinCurrent) {
          return `${c.label} pin ${g} üzerinden ${(Math.abs(p.i) * 1000).toFixed(0)} mA çekiliyor (sınır ${spec.maxPinCurrent * 1000} mA) — pin zarar görebilir, direnç ekle.`;
        }
      }
      if (r.I > 0.5) return `${c.label} USB’den ${r.I.toFixed(2)} A çekiyor (sınır 0,5 A).`;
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
