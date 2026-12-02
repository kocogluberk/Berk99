// Canlı Ölçümler kartının saf hesapları (test edilir).

/**
 * Yükselen kenarlardan frekans (Hz). Örnekler: [{t (s), v}]; histerezisli eşik.
 * En az iki yükselen kenar gerekir; yoksa null.
 */
export function frequency(samples) {
  if (!samples || samples.length < 3) return null;
  let lo = Infinity;
  let hi = -Infinity;
  for (const s of samples) {
    if (s.v < lo) lo = s.v;
    if (s.v > hi) hi = s.v;
  }
  const span = hi - lo;
  if (!(span > 0.2)) return null; // düz sinyal
  const up = lo + span * 0.6;
  const down = lo + span * 0.4;
  let high = samples[0].v > up;
  const edges = [];
  for (const s of samples) {
    if (!high && s.v >= up) {
      high = true;
      edges.push(s.t);
    } else if (high && s.v <= down) high = false;
  }
  if (edges.length < 2) return null;
  const f = (edges.length - 1) / (edges[edges.length - 1] - edges[0]);
  return Number.isFinite(f) && f > 0 ? f : null;
}

/** Eksen üst sınırı: 1, 2, 2.5, 5 × 10ⁿ merdiveni (en az 1 V) */
export function niceMax(v) {
  const x = Math.max(1, Math.abs(v) * 1.05);
  const p = 10 ** Math.floor(Math.log10(x));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= x) return m * p;
  return 10 * p;
}

/** Zaman penceresindeki örnekleri tut (son `span` saniye) */
export function trimWindow(buf, now, span) {
  let i = 0;
  while (i < buf.length && buf[i].t < now - span) i++;
  if (i) buf.splice(0, i);
  return buf;
}

/** Frekans metni: 0.50 Hz, 12.0 Hz, 1.25 kHz */
export function fmtFreq(f) {
  if (f == null) return '—';
  if (f >= 1000) return `${(f / 1000).toFixed(2)} kHz`;
  if (f >= 10) return `${f.toFixed(1)} Hz`;
  return `${f.toFixed(2)} Hz`;
}

/**
 * Ölçülebilir kanallar: kart pinleri (kullanılanlar) ve iki uçlu parçalar.
 * @returns [{ id, label, kind: 'pin'|'comp', compId, gpio? }]
 */
export function meterChannels(circuit, states, getPart, gpioTerminals) {
  const out = [];
  for (const c of circuit.components) {
    const def = getPart(c.type);
    if (def.board) {
      const st = states?.get(c.id);
      const gt = gpioTerminals(def.spec);
      const used = [...(st?.pins?.keys() || [])].sort((a, b) => a - b);
      for (const g of used) {
        const t = gt.get(g);
        const name = t != null ? def.spec.pins[t].name : g === def.spec.builtinLed ? 'LED' : String(g);
        const pin = /^\d+$/.test(name) ? `D${name}` : name;
        out.push({ id: `${c.id}:${g}`, label: circuit.components.filter((x) => getPart(x.type).board).length > 1 ? `${c.label} · ${pin}` : pin, kind: 'pin', compId: c.id, gpio: g });
      }
    }
  }
  for (const c of circuit.components) {
    const def = getPart(c.type);
    if (def.board || def.breadboard || c.type === 'junction' || c.type === 'note' || c.type === 'ground') continue;
    out.push({ id: c.id, label: c.label, kind: 'comp', compId: c.id });
  }
  return out;
}

/** Kart pininin gerilimi: çözücüden; pin boşta (bağlantısız) ise çıkış seviyesinden (HIGH = VCC, PWM = doluluk × VCC) */
export function pinVoltage(p, vcc = 5) {
  if (!p) return null;
  if (p.v != null) return p.v;
  if (p.mode === 'out') return (p.duty ?? p.value ?? 0) * vcc;
  return null;
}
