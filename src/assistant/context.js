// Asistan için devrenin kısa metin özeti: parçalar (canlı değerlerle), netler, uyarılar, kod ve seri çıktı.
// Saf modül (DOM yok): her mesajda yeniden hesaplanır ve kullanıcı mesajının başına eklenir.
import { getPart } from '../parts/index.js';
import { fmt } from '../format.js';

const SKIP_TERMS = new Set(['breadboard', 'breadboard-full', 'junction', 'note', 'protoboard', 'perfboard']);
const SKIP_PROPS = new Set(['code', 'breakpoints', 'running', 'lang', 'notes']);
const MAX = 14000;

const clip = (s, n) => (s.length > n ? `${s.slice(0, n)}… (+${s.length - n} karakter)` : s);

function propText(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? String(+v.toPrecision(4)) : String(v);
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'string') return JSON.stringify(clip(v, 40));
  return null; // diziler / nesneler özete girmez
}

/** "R1 (resistor) resistance=220 · V=2.1 V I=9.5 mA P=20 mW" */
function partLine(c, rep) {
  const props = Object.entries(c.props || {})
    .filter(([k]) => !SKIP_PROPS.has(k))
    .map(([k, v]) => [k, propText(v)])
    .filter(([, v]) => v != null)
    .slice(0, 10)
    .map(([k, v]) => `${k}=${v}`)
    .join(' ');
  let live = '';
  if (rep && (rep.V || rep.I)) live = ` · V=${fmt(rep.V, 'V')} I=${fmt(rep.I, 'A')} P=${fmt(rep.P, 'W')}`;
  let name = c.type;
  try {
    name = `${c.type}: ${getPart(c.type).name}`;
  } catch {
    /* bilinmeyen tür */
  }
  return `- ${c.label} (${name})${props ? ` ${props}` : ''}${live}`;
}

/** Netler: aynı düğümdeki parça uçları, "R1.2 — LED1.A — U1.13" biçiminde. */
export function netLines(circuit, sim) {
  if (!sim?.netOfTerm) return [];
  const groups = new Map();
  for (const c of circuit.components) {
    if (SKIP_TERMS.has(c.type)) continue;
    const terms = circuit.terminalsOf(c);
    terms.forEach((p, t) => {
      let n;
      try {
        n = sim.netOfTerm(c, t);
      } catch {
        return;
      }
      if (n == null || n === -2) return; // −2: boşta, −1: toprak
      if (!groups.has(n)) groups.set(n, []);
      groups.get(n).push(`${c.label}.${p.name ?? t + 1}`);
    });
  }
  const out = [];
  for (const [n, list] of groups) {
    if (list.length < 2 && n !== -1) continue;
    out.push(`- ${n === -1 ? '[toprak 0 V] ' : ''}${list.slice(0, 16).join(' — ')}${list.length > 16 ? ` … (+${list.length - 16})` : ''}`);
  }
  return out;
}

/**
 * Devre özeti metni.
 * opts: { hazards: [{title}], lang: 'tr'|'en', selected: label }
 */
export function summarizeCircuit(circuit, sim, opts = {}) {
  const res = sim?.result;
  const L = [];
  const comps = circuit.components.filter((c) => c.type !== 'note');
  L.push(`Devre${circuit.name ? ` “${circuit.name}”` : ''}: ${comps.length} parça, ${circuit.wires.length} kablo. Simülasyon zamanı ${fmt(sim?.time || 0, 's')}.`);
  if (opts.selected) L.push(`Kullanıcının seçili parçası: ${opts.selected}`);
  L.push('', '## Parçalar');
  for (const c of comps.slice(0, 80)) L.push(partLine(c, res?.comp?.get(c.id)));
  if (comps.length > 80) L.push(`… ve ${comps.length - 80} parça daha`);

  const nets = netLines(circuit, sim);
  if (nets.length) L.push('', '## Bağlantılar (aynı satırdakiler elektriksel olarak bağlı)', ...nets.slice(0, 80));
  const notes = circuit.components.filter((c) => c.type === 'note' && c.props?.text);
  if (notes.length) L.push('', '## Notlar', ...notes.slice(0, 5).map((c) => `- ${clip(String(c.props.text), 200)}`));

  const warn = [...new Set([...(res?.warnings || []), ...(res?.compWarnings || []).map((w) => w.msg)])];
  const haz = (opts.hazards || []).map((h) => `${h.level === 'danger' ? '⛔' : '⚠'} ${h.title}`);
  if (warn.length || haz.length) L.push('', '## Uyarılar', ...warn.slice(0, 12).map((w) => `- ${w}`), ...haz.slice(0, 8).map((w) => `- ${w}`));

  for (const c of circuit.components) {
    let def;
    try {
      def = getPart(c.type);
    } catch {
      continue;
    }
    if (!def.board || typeof c.props?.code !== 'string') continue;
    const st = sim?.states?.get(c.id);
    L.push('', `## ${c.label} kartının programı (${c.type}, ${c.props.running === false ? 'durdurulmuş' : 'çalışıyor'})`, '```', clip(c.props.code, 6000), '```');
    if (st?.error) L.push(`Hata (satır ${st.error.line ?? '?'}): ${st.error.message}`);
    const ser = (st?.serial || []).slice(-20);
    if (ser.length) L.push('Seri port (son satırlar):', '```', clip(ser.join('\n'), 1500), '```');
  }
  return clip(L.join('\n'), MAX);
}
