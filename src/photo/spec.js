// Fotoğraftan devre kurma — saf çekirdek: parça kataloğu, uç (endpoint) sözdizimi, homografi
// (fotoğraf ↔ breadboard düzlemi), tanıma istemi/şeması ve "parça listesi → devre" kurucu.
import { Circuit } from '../circuit.js';
import { getPart, localTerminals } from '../parts/index.js';
import { breadboardLayout } from '../parts/breadboard.js';
import { Bench, COLORS } from '../presets.js';
import { parseSI } from '../ui/calculators.js';

// ---------------------------------------------------------------- katalog

/** Fotoğrafta tanınabilen parça türleri (bacak sırası localTerminals ile aynı) */
export const PHOTO_TYPES = [
  ['resistor', 'Direnç'],
  ['led', 'LED'],
  ['capacitor', 'Kondansatör (seramik)'],
  ['electrolytic', 'Elektrolitik kondansatör'],
  ['potentiometer', 'Potansiyometre'],
  ['button', 'Buton'],
  ['switch', 'Anahtar'],
  ['diode', 'Diyot'],
  ['zener', 'Zener diyot'],
  ['buzzer', 'Buzzer'],
  ['ldr', 'LDR'],
  ['npn', 'NPN transistör'],
  ['pnp', 'PNP transistör'],
  ['nmos', 'N-MOSFET'],
  ['ne555', 'NE555'],
  ['lm358', 'LM358'],
  ['hc00', '74HC00 (NAND)'],
  ['hc08', '74HC08 (AND)'],
  ['hc32', '74HC32 (OR)'],
  ['hc86', '74HC86 (XOR)'],
  ['hc595', '74HC595'],
  ['lm7805', '7805 regülatör'],
  ['servo', 'Servo'],
  ['dht11', 'DHT11'],
  ['hcsr04', 'HC-SR04'],
  ['pir', 'PIR sensör'],
  ['battery', 'Pil'],
].map(([type, label]) => {
  const def = getPart(type);
  const legs = localTerminals({ type, props: def.defaults() }).map((t) => t.name);
  return { type, label, legs };
});
export const TYPE_OF = Object.fromEntries(PHOTO_TYPES.map((t) => [t.type, t]));

const LED_NAMES = {
  red: ['kırmızı', 'kirmizi', 'red'],
  orange: ['turuncu', 'orange'],
  yellow: ['sarı', 'sari', 'yellow'],
  green: ['yeşil', 'yesil', 'green'],
  blue: ['mavi', 'blue'],
  white: ['beyaz', 'white'],
};
export function ledColor(s) {
  const k = String(s || '').toLocaleLowerCase('tr').trim();
  for (const [key, names] of Object.entries(LED_NAMES)) if (names.some((n) => k.includes(n))) return key;
  return 'red';
}

const WIRE_NAMES = { red: /kırmızı|kirmizi|red/, black: /siyah|black/, yellow: /sarı|sari|yellow/, green: /yeşil|yesil|green/, blue: /mavi|blue/, orange: /turuncu|orange/, white: /beyaz|white|gri|gray|grey/, purple: /mor|purple|violet/ };
/** Kablo yalıtım rengi adı → sahne rengi (bilinmeyen: sarı) */
export function wireColor(s) {
  const k = String(s || '').toLocaleLowerCase('tr');
  for (const [key, re] of Object.entries(WIRE_NAMES)) if (re.test(k)) return COLORS[key];
  return COLORS.yellow;
}

/** Parça değeri metninden özellikler */
export function propsFor(type, value, color) {
  const v = parseSI(String(value || '').replace(/µ/g, 'u'));
  switch (type) {
    case 'resistor':
      return v > 0 ? { resistance: v } : {};
    case 'potentiometer':
      return v > 0 ? { resistance: v } : {};
    case 'capacitor':
    case 'electrolytic':
      return v > 0 ? { capacitance: Number((v * 1e6).toPrecision(4)) } : {};
    case 'led':
      return { color: ledColor(color || value) };
    case 'battery':
      return v > 0 ? { voltage: v } : {};
    case 'zener':
      return v > 0 ? { vz: v } : {};
    default:
      return {};
  }
}

// ---------------------------------------------------------------- uç sözdizimi

const RAIL_KEYS = ['top+', 'top-', 'bot+', 'bot-'];
/** "a12" | "top+" | "board:13" | "P2.1" → nesne; geçersizse null */
export function parseEndpoint(s) {
  const t = String(s ?? '').trim();
  if (!t) return null;
  let m = /^([a-jA-J])\s*(\d{1,2})$/.exec(t);
  if (m) return { kind: 'hole', name: `${m[1].toLowerCase()}${Number(m[2])}` };
  const r = t.toLowerCase().replace(/\s/g, '').replace('−', '-');
  if (RAIL_KEYS.includes(r)) return { kind: 'rail', key: r };
  m = /^(?:board|kart|uno|nano):\s*(.+)$/i.exec(t);
  if (m) {
    let pin = m[1].trim().toUpperCase();
    if (/^D\d+$/.test(pin)) pin = pin.slice(1);
    return { kind: 'pin', pin };
  }
  m = /^(P\d+)\.(\d+)$/i.exec(t);
  if (m) return { kind: 'leg', id: m[1].toUpperCase(), leg: Number(m[2]) - 1 };
  return null;
}

// ---------------------------------------------------------------- homografi

/** 4 nokta eşlemesinden 3×3 homografi (src → dst) */
export function computeHomography(src, dst) {
  const A = [];
  const b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  const h = solve(A, b);
  if (!h) return null;
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}

function solve(A, b) {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((r, i) => r[n] / r[i]);
}

export function applyH(H, [x, y]) {
  const w = H[6] * x + H[7] * y + H[8];
  return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w];
}

export function invertH(H) {
  const [a, b, c, d, e, f, g, h, i] = H;
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C;
  if (Math.abs(det) < 1e-15) return null;
  const inv = [A, -(b * i - c * h), b * f - c * e, B, a * i - c * g, -(a * f - c * d), C, -(a * h - b * g), a * e - b * d].map((v) => v / det);
  return inv.map((v) => v / inv[8]);
}

/** Kalibrasyonda tıklanacak 4 delik (breadboard yerel koordinatlarıyla) */
export function calibrationHoles(size = 'half') {
  const L = breadboardLayout(size);
  const N = L.cols;
  const pos = (name) => L.terms.find((t) => t.name === name);
  return ['a1', `a${N}`, 'j1', `j${N}`].map((n) => ({ name: n, x: pos(n).x, z: pos(n).z }));
}

/** Breadboard düzlemindeki noktaya en yakın delik: uç adı ("c12", "top+") ya da null */
export function holeAt(size, x, z, maxDist = 0.3) {
  const L = breadboardLayout(size);
  let best = null;
  for (const t of L.terms) {
    const d = Math.hypot(t.x - x, t.z - z);
    if (d <= maxDist && (!best || d < best.d)) best = { d, t };
  }
  if (!best) return null;
  return best.t.rail ? best.t.rail : best.t.name;
}

/** Uç adının breadboard düzlemindeki yeri (çizim için); ray uçları için ray ortası */
export function holePos(size, ep) {
  const L = breadboardLayout(size);
  const p = parseEndpoint(ep);
  if (!p) return null;
  if (p.kind === 'hole') {
    const t = L.terms.find((q) => q.name === p.name);
    return t ? { x: t.x, z: t.z } : null;
  }
  if (p.kind === 'rail') {
    const r = L.terms.filter((q) => q.rail === p.key);
    return r.length ? { x: r[Math.floor(r.length / 2)].x, z: r[0].z } : null;
  }
  return null;
}

// ---------------------------------------------------------------- tanıma istemi ve şeması

export const RECOGNITION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['breadboard', 'board', 'parts', 'wires', 'notes'],
  properties: {
    breadboard: { type: 'string', enum: ['half', 'full', 'none'] },
    board: { type: 'string', enum: ['none', 'uno', 'nano'] },
    parts: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'type', 'value', 'color', 'legs'],
        properties: {
          id: { type: 'string' },
          type: { type: 'string', enum: PHOTO_TYPES.map((t) => t.type) },
          value: { type: 'string' },
          color: { type: 'string' },
          legs: { type: 'array', items: { type: 'string' } },
        },
      },
    },
    wires: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['a', 'b', 'color'],
        properties: { a: { type: 'string' }, b: { type: 'string' }, color: { type: 'string' } },
      },
    },
    notes: { type: 'string' },
  },
};

export function recognitionPrompt() {
  const catalog = PHOTO_TYPES.map((t) => `- ${t.type} (${t.label}): legs in this order: ${t.legs.map((l, i) => `${i + 1}=${l}`).join(', ')}`).join('\n');
  return `You are reading a photo of a hobby electronics build (solderless breadboard, possibly an Arduino Uno/Nano and loose parts). Reconstruct the circuit as structured data so it can be rebuilt in a simulator.

Breadboard conventions:
- "half" boards have 30 numbered columns, "full" boards have 63. Rows are lettered a–j; a–e and f–j are separated by the center channel. Every 5-hole column group (a–e of one column, or f–j of one column) is connected internally.
- Power rails run along the long edges: "top+", "top-" (the rails next to row a) and "bot+", "bot-" (next to row j). Red line = +, blue/black line = −.
- Read the printed letters and numbers on the board to name holes. If the board is rotated or upside down, still use the printed labels.

Endpoint syntax (use exactly one of these for every leg and wire end):
- a breadboard hole: row letter + column number, e.g. "c12"
- a power rail: "top+", "top-", "bot+", "bot-"
- an Arduino pin: "board:13", "board:A0", "board:GND", "board:5V", "board:3V3"
- a leg of another listed part: "P2.1" (part id P2, leg 1)
- "" (empty string) when a leg is not visible or you are not sure.

Parts you may use (do not invent other types; skip anything else and mention it in notes):
${catalog}

For each part give: id ("P1", "P2", …), type, value (resistors: read the color bands, e.g. "220", "4.7k", "10k"; capacitors: "100n", "10u"; batteries: voltage like "9"), color (LED color name, otherwise ""), and legs: one endpoint per leg in the order listed above. For ICs, leg 1 is the pin next to the notch/dot.
Wires: every jumper wire with its two endpoints and its insulation color.
Set "board" to "uno" or "nano" if one is visible, otherwise "none"; "breadboard" to "half", "full" or "none".
In "notes" (in Turkish), briefly list anything uncertain or not visible (hidden legs, unreadable bands) so the user can fix it. Prefer leaving a leg "" over guessing.`;
}

// ---------------------------------------------------------------- liste → devre

/**
 * Parça listesinden (spec) devre kurar.
 * spec: { breadboard: 'half'|'full'|'none', board: 'none'|'uno'|'nano', parts: [{id,type,value,color,legs[]}], wires: [{a,b,color}] }
 * @returns { circuit, warnings: string[], placed: number, offboard: number }
 */
export function buildFromSpec(spec) {
  const warnings = [];
  const size = spec?.breadboard === 'full' ? 'full' : 'half';
  const hasBB = spec?.breadboard !== 'none';
  const B = hasBB ? new Bench(size) : null;
  const c = B ? B.c : new Circuit();
  const L = hasBB ? breadboardLayout(size) : null;

  let board = null;
  if (spec?.board === 'uno' || spec?.board === 'nano') {
    board = c.addComponent(spec.board, { code: 'void setup() {\n}\n\nvoid loop() {\n}\n', running: true }, hasBB ? { x: 0, z: 11 } : { x: -8, z: 0 });
  }

  const holeRef = (name) => {
    if (!B) return null;
    try {
      return B.hole(name).ref;
    } catch {
      return null;
    }
  };
  const comps = new Map(); // P1 → bileşen
  const resolve = (ep, where) => {
    const p = parseEndpoint(ep);
    if (!p) {
      if (String(ep ?? '').trim()) warnings.push(`${where}: “${ep}” anlaşılamadı.`);
      return null;
    }
    if (p.kind === 'hole') {
      const r = holeRef(p.name);
      if (!r) warnings.push(`${where}: ${p.name} deliği ${hasBB ? 'bu breadboard’da yok' : 'yok (breadboard seçilmemiş)'}.`);
      return r;
    }
    if (p.kind === 'rail') {
      if (!B) {
        warnings.push(`${where}: ray kullanılmış ama breadboard yok.`);
        return null;
      }
      return B.rail(p.key, 3).ref;
    }
    if (p.kind === 'pin') {
      if (!board) {
        warnings.push(`${where}: kart pini (${p.pin}) kullanılmış ama kart seçilmemiş.`);
        return null;
      }
      const t = c.terminalsOf(board).findIndex((q) => q.name.toUpperCase() === p.pin);
      if (t < 0) {
        warnings.push(`${where}: kartta ${p.pin} pini yok.`);
        return null;
      }
      return { id: board.id, t };
    }
    const comp = comps.get(p.id);
    if (!comp || p.leg < 0 || p.leg >= c.terminalsOf(comp).length) {
      warnings.push(`${where}: ${p.id}.${p.leg + 1} bulunamadı.`);
      return null;
    }
    return { id: comp.id, t: p.leg };
  };

  /** Tüm bacaklar deliklerdeyse parçayı tam yerine takmayı dene (4 yön) */
  const tryPlace = (type, props, legs) => {
    if (!L) return null;
    const holes = legs.map((ep) => {
      const p = parseEndpoint(ep);
      return p?.kind === 'hole' ? L.terms.find((t) => t.name === p.name) : null;
    });
    if (holes.some((h) => !h)) return null;
    const local = localTerminals({ type, props: { ...getPart(type).defaults(), ...props } });
    if (local.length !== holes.length) return null;
    for (let rot = 0; rot < 4; rot++) {
      const ca = Math.cos((rot * Math.PI) / 2);
      const sa = Math.sin((rot * Math.PI) / 2);
      const w = (q) => ({ x: q.x * ca + q.z * sa, z: -q.x * sa + q.z * ca });
      const l0 = w(local[0]);
      const pos = { x: holes[0].x - l0.x, z: holes[0].z - l0.z };
      const ok = local.every((q, i) => {
        const r = w(q);
        return Math.abs(pos.x + r.x - holes[i].x) < 1e-6 && Math.abs(pos.z + r.z - holes[i].z) < 1e-6;
      });
      if (ok) return c.addComponent(type, props, { x: B.bb.pos.x + pos.x, z: B.bb.pos.z + pos.z }, rot);
    }
    return null;
  };

  let placed = 0;
  let offboard = 0;
  const pending = []; // dışarıya konan parçaların bacak bağlantıları (tüm parçalar oluştuktan sonra)
  const parts = Array.isArray(spec?.parts) ? spec.parts : [];
  parts.forEach((p, k) => {
    const id = String(p?.id || `P${k + 1}`).toUpperCase();
    const T = TYPE_OF[p?.type];
    if (!T) {
      warnings.push(`${id}: “${p?.type}” türü tanınmıyor; atlandı.`);
      return;
    }
    const props = propsFor(p.type, p.value, p.color);
    const legs = Array.isArray(p.legs) ? p.legs.slice(0, T.legs.length) : [];
    while (legs.length < T.legs.length) legs.push('');
    let comp = tryPlace(p.type, props, legs);
    if (comp) placed++;
    else {
      // tahtanın dışında sıraya diz, bacakları kabloyla bağla
      const x0 = hasBB ? -14 + (offboard % 8) * 4 : (offboard % 8) * 4;
      const z0 = hasBB ? -9 - Math.floor(offboard / 8) * 4 : -6 - Math.floor(offboard / 8) * 4;
      comp = c.addComponent(p.type, props, { x: x0, z: z0 }, 0);
      offboard++;
      pending.push({ id, comp, legs, T });
    }
    if (comps.has(id)) warnings.push(`${id} kimliği iki kez kullanılmış.`);
    comps.set(id, comp);
  });
  for (const { id, comp, legs, T } of pending) {
    legs.forEach((ep, i) => {
      const r = resolve(ep, `${id} ${T.legs[i]}`);
      if (r) c.addWire({ id: comp.id, t: i }, r, COLORS.yellow);
      else if (!String(ep ?? '').trim()) warnings.push(`${id} (${T.label}) ${T.legs[i]} bacağı bağlanmadı.`);
    });
  }
  const wires = Array.isArray(spec?.wires) ? spec.wires : [];
  wires.forEach((w, k) => {
    const a = resolve(w?.a, `Kablo ${k + 1}`);
    const b = resolve(w?.b, `Kablo ${k + 1}`);
    if (!a || !b) return;
    try {
      c.addWire(a, b, wireColor(w.color));
    } catch (e) {
      warnings.push(`Kablo ${k + 1}: ${e.message}`);
    }
  });
  if (!c.components.some((k) => getPart(k.type).source || getPart(k.type).board)) warnings.push('Devrede güç kaynağı (pil ya da kart) yok: simülasyonda akım akmaz.');
  return { circuit: c, warnings, placed, offboard };
}

/** Boş/başlangıç parça listesi */
export function emptySpec() {
  return { breadboard: 'half', board: 'none', parts: [], wires: [], notes: '' };
}
