// PCB ağ listesi: devrenin elektriksel bağlantılarından (çözücünün compile() sonucu) PCB'ye girecek parçaları ve
// ağları çıkarır. Breadboard, not, bağlantı noktası, toprak simgesi ve ölçü aletleri karta girmez; breadboard
// şeritleri ve kablolarla kurulan bağlantılar ağlara dönüşür.
import { compile } from '../sim/solver.js';
import { getPart } from '../parts/index.js';

const GROUND = -1;
const FLOAT = -2;

/** Karta girmeyen parça türleri */
const SKIP = new Set(['junction', 'note', 'ground']);

/** Kart pin adlarından güç ağı adları */
const POWER_PIN = { '5V': '+5V', '3V3': '+3V3', '3.3V': '+3V3', VIN: 'VIN', VCC: 'VCC', VBUS: 'VBUS', '+5V': '+5V' };

/** Parça PCB'ye girer mi? */
export function onPcb(comp) {
  const def = getPart(comp.type);
  return !(SKIP.has(comp.type) || def.breadboard || def.category === 'Ölçü');
}

/** Güç ağı mı? (daha kalın yol çizilir) */
export function isPowerNet(name) {
  return /^(GND|VCC|VIN|VBUS|\+)/.test(String(name));
}

const fmtV = (v) => {
  const n = Math.round(Number(v) * 10) / 10;
  return Number.isFinite(n) && n > 0 ? `+${String(n).replace('.', 'V')}${String(n).includes('.') ? '' : 'V'}` : '+V';
};

/**
 * @returns {{ parts: {id, ref, type, comp, pins: {t, name, net}[]}[], nets: {name, pins: {ref, t}[]}[], sig: string }}
 */
export function pcbNetlist(circuit, { include = onPcb } = {}) {
  const net = compile(circuit);
  const ids = new Map(); // çözücü ağı → yerel numara
  const named = new Map(); // yerel numara → ad
  let floatK = 0;
  const local = (n) => {
    if (n === FLOAT || n == null) return `nc${floatK++}`; // bağlantısız uç: kendi başına tek pinlik ağ
    const r = net.netOf(n);
    if (r === FLOAT) return `nc${floatK++}`;
    if (!ids.has(r)) ids.set(r, r === GROUND ? 'GND' : `n${ids.size}`);
    return ids.get(r);
  };

  const parts = [];
  for (const c of circuit.components) {
    if (!include(c)) continue;
    const e = net.compNodes.get(c.id);
    if (!e) continue;
    const terms = circuit.terminalsOf(c);
    const pins = terms.map((p, t) => ({ t, name: p.name ?? String(t + 1), net: local(e.nodes[t]) }));
    // parçanın içinden zaten bağlı uçlar (kartın GND pinleri, ortak katot …): aynı grup kimliği
    const def = getPart(c.type);
    (def.links ? def.links(c) : []).forEach((g, gi) => g.forEach((t) => pins[t] && (pins[t].grp = `${c.id}:${gi}`)));
    parts.push({ id: c.id, ref: String(c.label || c.id), type: c.type, comp: c, pins });
  }

  // ağ adları: GND, kart güç pinleri, kaynakların + ucu; gerisi N1, N2 …
  const taken = new Map(); // ad → yerel numara (ayrı iki ağ aynı adı almasın: +9V, +9V_2)
  const give = (id, nm) => {
    let out = nm;
    for (let i = 2; taken.has(out) && taken.get(out) !== id; i++) out = `${nm}_${i}`;
    taken.set(out, id);
    named.set(id, out);
  };
  taken.set('GND', 'GND');
  // tek pinli ağ = bağlantısız uç
  const count = new Map();
  for (const p of parts) for (const pin of p.pins) count.set(pin.net, (count.get(pin.net) || 0) + 1);
  for (const p of parts) for (const pin of p.pins) if (pin.net !== 'GND' && count.get(pin.net) < 2) pin.net = `nc${floatK++}`;
  for (const p of parts) {
    const def = getPart(p.type);
    for (const pin of p.pins) {
      if (named.has(pin.net) || pin.net === 'GND' || pin.net.startsWith('nc')) continue;
      if (def.board) {
        const nm = POWER_PIN[String(pin.name).toUpperCase()];
        if (nm) give(pin.net, nm);
        else if (/^GND/i.test(pin.name)) give(pin.net, 'GND');
      } else if (def.sourceNeg != null && pin.t !== def.sourceNeg && def.category === 'Kaynaklar') {
        give(pin.net, fmtV(p.comp.props.voltage));
      }
    }
  }
  const used = new Set([...named.values(), 'GND']);
  let k = 1;
  const nameOf = (id) => {
    if (id === 'GND') return 'GND';
    if (id.startsWith('nc')) return null;
    if (!named.has(id)) {
      while (used.has(`N${k}`)) k++;
      named.set(id, `N${k}`);
      used.add(`N${k}`);
    }
    return named.get(id);
  };
  const nets = new Map();
  for (const p of parts) {
    for (const pin of p.pins) {
      pin.net = nameOf(pin.net);
      if (!pin.net) continue;
      if (!nets.has(pin.net)) nets.set(pin.net, { name: pin.net, pins: [] });
      nets.get(pin.net).pins.push({ ref: p.ref, id: p.id, t: pin.t });
    }
  }
  const list = [...nets.values()].sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
  const sig = parts.map((p) => `${p.id}:${p.type}:${p.pins.map((q) => q.net ?? '-').join(',')}`).join('|');
  return { parts, nets: list, sig };
}
