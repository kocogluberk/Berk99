// Elektriksel kural denetimi (ERC): çizim hatalarını simülasyondan bağımsız olarak bulur.
import { getPart } from '../parts/index.js';
import { pcbNetlist } from '../pcb/netlist.js';
import { compile } from '../sim/solver.js';
import { realParts } from './core.js';
import { isLowVolt, pinLimit } from '../mcu/boards.js';

const VCC = /^(VCC|VDD|V\+|VS|\+VS|VIN|GİRİŞ|IN|VM|VBAT)$/;
const GND = /^(GND|VSS|V−|V-|−VS|VEE)$/;
const NC = /^(NC|N\/C|BAL|OFS|NULL|STROBE|BYP|GAIN)/;
const OUTPUT = /^\d?(Q|Y|O|OUT|ÇIKIŞ|CO|DIS|CTRL|QH|TC|COUT)[A-Z0-9]*[′'’̅]?$/;
const SOURCES = new Set(['battery', 'dcsupply', 'lipo', 'lipo4s', 'solar', 'barreljack', 'usbc']);

/** {0}, {1} … yer tutucularını doldurur (arayüz önce kalıbı çevirir) */
export const fill = (tpl, args = []) => tpl.replace(/\{(\d)\}/g, (_, i) => String(args[i] ?? ''));

const num = (v) => String(Math.round(v * 10) / 10).replace('.', ',');

/**
 * 3,3 V'luk kart pininin doğrudan 5 V gördüğü bağlantılar: besleme hattı, 5 V'luk kartın pini ya da 5 V'la beslenen
 * modülün çıkışı (def.drives). Arada direnç, bölücü ya da seviye dönüştürücü varsa ağlar ayrıdır ve kural çalışmaz.
 */
function levelRule(parts, by, nets, add) {
  const low = parts.filter((c) => getPart(c.type).board && isLowVolt(getPart(c.type).spec)).map((c) => ({ c, p: by.get(c.id), spec: getPart(c.type).spec }));
  if (!low.length) return;
  const kindNet = (p, spec, kind) => p.pins.find((q) => spec.pins[q.t].kind === kind && q.net && !/^nc/.test(q.net))?.net;
  // sabit gerilimli hatlar: ağ → { v, gnd }
  const rails = new Map();
  const rail = (net, v, gnd) => {
    if (net && !/^nc/.test(net) && net !== gnd && v > (rails.get(net)?.v ?? 0)) rails.set(net, { v, gnd });
  };
  for (const c of parts) {
    const def = getPart(c.type);
    const p = by.get(c.id);
    if (!p) continue;
    if (def.board) {
      const gnd = kindNet(p, def.spec, 'gnd');
      rail(kindNet(p, def.spec, '5v'), 5, gnd);
      rail(kindNet(p, def.spec, 'vsys'), 4.7, gnd);
    } else if (SOURCES.has(c.type) && def.source) rail(p.pins[0].net, Number(def.source(c)), p.pins[1].net);
    else if (def.reg) rail(p.pins[def.reg.pins[2]].net, def.reg.vnom, p.pins[def.reg.pins[1]].net);
  }
  for (const { c, p, spec } of low) {
    const L = c.label || c.id;
    const gnd = kindNet(p, spec, 'gnd');
    const max = num(pinLimit(spec));
    const seen = new Set();
    for (const q of p.pins) {
      const def0 = spec.pins[q.t];
      if (def0.kind !== 'gpio' || !q.net || q.net === gnd || seen.has(def0.gpio)) continue;
      seen.add(def0.gpio);
      const r = rails.get(q.net);
      if (r && r.v > pinLimit(spec) && r.gnd === gnd) {
        add('error', 'level', '{0}: {1} pini doğrudan {2} V besleme hattına bağlı; bu pin en çok {3} V kaldırır. 3,3 V hattını kullan ya da araya gerilim bölücü (1 kΩ + 2 kΩ) koy.', [L, q.name, num(r.v), max], c.id);
        continue;
      }
      const told = new Set();
      for (const { p: o, pin } of nets.get(q.net) || []) {
        const d = getPart(o.type);
        const oL = o.comp.label || o.id;
        if (d.board && !isLowVolt(d.spec) && d.spec.pins[pin.t].kind === 'gpio' && !told.has(o.id)) {
          told.add(o.id);
          add('warn', 'level', '{0}: {1} pini {2} kartının {3} pinine doğrudan bağlı. {2} {4} V mantıkla çalışır; {3} HIGH olunca {1} zarar görür (en çok {5} V). Araya gerilim bölücü (1 kΩ + 2 kΩ) ya da seviye dönüştürücü koy.', [L, q.name, oL, pin.name, num(d.spec.vcc), max], c.id, o.id);
        }
        for (const [out, sup] of d.drives || []) {
          const v = rails.get(o.pins[sup]?.net);
          if (pin.t === out && v && v.v > pinLimit(spec)) add('error', 'level', '{0}: {1} pini {2} modülünün {3} çıkışına doğrudan bağlı; bu çıkış {4} V verir, pin en çok {5} V kaldırır. Araya gerilim bölücü koy: {3} → 1 kΩ → {1} → 2 kΩ → GND.', [L, q.name, oL, pin.name, num(v.v), max], c.id, o.id);
        }
      }
    }
  }
}

/** @returns {{ level: 'error'|'warn'|'info', code, tpl, args, msg, ids: string[] }[]} */
export function runErc(circuit) {
  const out = [];
  const add = (level, code, tpl, args = [], ...ids) => out.push({ level, code, tpl, args, msg: fill(tpl, args), ids });
  const parts = realParts(circuit);
  if (!parts.length) {
    add('info', 'empty', 'Devrede parça yok.');
    return out;
  }
  const nl = pcbNetlist(circuit, { include: () => true });
  const by = new Map(nl.parts.map((p) => [p.id, p]));
  const nets = new Map();
  for (const p of nl.parts) for (const pin of p.pins) if (pin.net) {
    if (!nets.has(pin.net)) nets.set(pin.net, []);
    nets.get(pin.net).push({ p, pin });
  }
  const deg = (pin) => (pin.net && !/^nc/.test(pin.net) ? nets.get(pin.net).length : 1);

  const seen = new Map();
  for (const c of parts) {
    const p = by.get(c.id);
    if (!p) continue;
    const def = getPart(c.type);
    const L = c.label || c.id;
    if (seen.has(L)) add('warn', 'dup', '{0} adı birden çok parçada kullanılıyor; malzeme listesi ve PCB karışır.', [L], seen.get(L), c.id);
    else seen.set(L, c.id);
    if (def.category === 'Ölçü') continue;
    const open = p.pins.filter((q) => deg(q) < 2);
    if (open.length === p.pins.length) {
      add('error', 'loose', '{0} devreye bağlı değil.', [L], c.id);
      continue;
    }
    if (def.board) continue;
    if (p.pins.length === 2) {
      if (open.length) add('error', 'open', '{0}: {1} ucu boşta.', [L, open.map((q) => q.name).join(', ')], c.id);
      else if (p.pins[0].net === p.pins[1].net) add('error', 'short2', '{0}: iki ucu aynı ağda ({1}), parça kısa devre edilmiş.', [L, p.pins[0].net], c.id);
    } else if (def.category === 'Entegre') {
      const v = p.pins.filter((q) => VCC.test(q.name));
      const g = p.pins.filter((q) => GND.test(q.name));
      for (const q of [...v, ...g]) if (deg(q) < 2) add('error', 'power', '{0}: besleme ucu {1} bağlı değil.', [L, q.name], c.id);
      if (def.amp)
        def.amp.amps.forEach(([o, m, n], i) => {
          const f = [m, n].filter((t) => deg(p.pins[t]) < 2);
          if (f.length === 2 && deg(p.pins[o]) < 2) add('info', 'unused', '{0}: {1}. op-amp kullanılmıyor. Girişlerini boş bırakma; gerilim izleyici yapıp ara gerilime bağla.', [L, i + 1], c.id);
          else for (const t of f) add('error', 'float', '{0}: op-amp girişi {1} boşta.', [L, p.pins[t].name], c.id);
        });
      else {
        const rest = open.filter((q) => !VCC.test(q.name) && !GND.test(q.name) && !NC.test(q.name) && !OUTPUT.test(q.name));
        if (rest.length) add('warn', 'pin', '{0}: bağlantısız uçlar: {1}. Giriş ise boş bırakma; besleme ya da toprağa bağla.', [L, rest.map((q) => q.name).join(', ')], c.id);
      }
    } else if (open.length && /^(npn|pnp|nmos|pmos|tip120|jfet)$/.test(c.type)) add('error', 'float', '{0}: {1} ucu boşta.', [L, open.map((q) => q.name).join(', ')], c.id);
    if (typeof c.props.tolerance !== 'number' && c.type === 'resistor') add('info', 'tol', '{0}: tolerans belirtilmemiş.', [L], c.id);
  }

  const src = parts.filter((c) => SOURCES.has(c.type));
  // farklı gerilimli kaynaklar doğrudan paralel
  for (let i = 0; i < src.length; i++)
    for (let j = i + 1; j < src.length; j++) {
      const [a, b] = [by.get(src[i].id), by.get(src[j].id)];
      const same = a.pins[0].net === b.pins[0].net && a.pins[1].net === b.pins[1].net;
      const opp = a.pins[0].net === b.pins[1].net && a.pins[1].net === b.pins[0].net;
      if (!(same || opp) || deg(a.pins[0]) < 2) continue;
      const va = src[i].props.voltage;
      const vb = src[j].props.voltage;
      if (opp || Math.abs(va - vb) > 0.01) add('error', 'parallel', opp ? '{0} ve {1} ters kutuplu paralel bağlı: aralarında çok büyük akım akar.' : '{0} ve {1} farklı gerilimlerde paralel bağlı: aralarında çok büyük akım akar.', [src[i].label, src[j].label], src[i].id, src[j].id);
    }
  if (!compile(circuit).hasGround) add('info', 'gnd', 'Devrede toprak (GND) sembolü yok; gerilimler ilk kaynağın eksi ucuna göre verilir.');

  // dekuplaj: beslemesi olan her entegre için besleme ile toprak arasında 1 nF – 1 µF
  const caps = parts.filter((c) => ['capacitor', 'filmcap', 'tantalum'].includes(c.type) && c.props.capacitance <= 10);
  const need = new Map();
  for (const c of parts) {
    const def = getPart(c.type);
    if (def.category !== 'Entegre' || def.reg || c.type === 'lm317' || c.type === 'lm2575') continue;
    const p = by.get(c.id);
    const v = p.pins.find((q) => VCC.test(q.name) && deg(q) > 1);
    if (v) need.set(v.net, [...(need.get(v.net) || []), c]);
  }
  for (const [net, ics] of need) {
    const n = caps.filter((c) => by.get(c.id).pins.some((q) => q.net === net)).length;
    if (n < ics.length) add('warn', 'decouple', '{0} hattında {1} entegre ({2}) için {3} dekuplaj kondansatörü var; her entegrenin besleme ucuna 100 nF önerilir.', [net, ics.length, ics.map((c) => c.label).join(', '), n], ...ics.map((c) => c.id));
  }
  // endüktif yük + yarı iletken anahtar: serbest geçiş diyotu
  const diodes = parts.filter((c) => /^(diode|schottky|tvs)$/.test(c.type)).map((c) => by.get(c.id));
  for (const c of parts.filter((q) => ['motor', 'relay', 'electromagnet', 'solenoid', 'pump'].includes(q.type))) {
    const p = by.get(c.id);
    const coil = c.type === 'relay' ? p.pins.filter((q) => /bobin|coil|A1|A2/i.test(q.name)) : p.pins.slice(0, 2);
    if (coil.length < 2) continue;
    const driven = coil.some((q) => (nets.get(q.net) || []).some((x) => /^(npn|pnp|nmos|pmos|tip120)$/.test(x.p.type)));
    const has = diodes.some((d) => coil.every((q) => d.pins.some((x) => x.net === q.net)));
    if (driven && !has) add('warn', 'flyback', '{0}: transistörle sürülen endüktif yükte serbest geçiş diyotu yok; kesimde oluşan gerilim transistörü bozar.', [c.label], c.id);
  }
  levelRule(parts, by, nets, add);
  const rank = { error: 0, warn: 1, info: 2 };
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}
