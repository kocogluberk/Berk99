// Asistanın devreye dokunan araçları: tanımlar (JSON şeması) + uygulayıcılar + küçük şema doğrulayıcı.
// Saf modül: uygulama `app` arayüzüyle verilir (testte sahtesi kullanılır).
//   app = { circuit, record(), changed(), load(circuit), loadCode(comp, code), run(seconds) → Promise<string>, select(ids), summary() → string }
import { getPart, hasPart, allParts } from '../parts/index.js';
import { RECOGNITION_SCHEMA, PHOTO_TYPES, buildFromSpec, propsFor } from '../photo/spec.js';
import { parseSI } from '../ui/calculators.js';
import { COLORS } from '../presets.js';
import { DRONE_TOOL, applyDroneTool } from './drone.js';

// ---------------------------------------------------------------- şema doğrulama

/** Basit JSON şeması denetimi (type, enum, required, properties, additionalProperties, items, min/max). Hata dizisi döndürür. */
export function validate(schema, v, path = 'input') {
  const errs = [];
  const types = [].concat(schema.type || []);
  const typeOf = (x) => (Array.isArray(x) ? 'array' : x === null ? 'null' : Number.isInteger(x) ? 'integer' : typeof x);
  if (types.length) {
    const t = typeOf(v);
    const ok = types.some((ty) => ty === t || (ty === 'number' && t === 'integer'));
    if (!ok) return [`${path}: ${types.join('|')} bekleniyordu, ${t} geldi`];
  }
  if (schema.enum && !schema.enum.includes(v)) errs.push(`${path}: şunlardan biri olmalı: ${schema.enum.join(', ')}`);
  if (typeof v === 'string' && schema.maxLength && v.length > schema.maxLength) errs.push(`${path}: en çok ${schema.maxLength} karakter`);
  if (typeof v === 'number') {
    if (schema.minimum != null && v < schema.minimum) errs.push(`${path}: en az ${schema.minimum}`);
    if (schema.maximum != null && v > schema.maximum) errs.push(`${path}: en çok ${schema.maximum}`);
  }
  if (Array.isArray(v)) {
    if (schema.maxItems != null && v.length > schema.maxItems) errs.push(`${path}: en çok ${schema.maxItems} öğe`);
    if (schema.items) v.forEach((x, i) => errs.push(...validate(schema.items, x, `${path}[${i}]`)));
  }
  if (v && typeof v === 'object' && !Array.isArray(v) && schema.properties) {
    for (const k of schema.required || []) if (!(k in v)) errs.push(`${path}.${k}: eksik`);
    for (const [k, x] of Object.entries(v)) {
      if (schema.properties[k]) errs.push(...validate(schema.properties[k], x, `${path}.${k}`));
      else if (schema.additionalProperties === false) errs.push(`${path}.${k}: bilinmeyen alan`);
    }
  }
  return errs;
}

// ---------------------------------------------------------------- yardımcılar

const findPart = (circuit, label) => {
  const s = String(label ?? '').trim();
  return circuit.components.find((c) => c.label === s) || circuit.components.find((c) => c.label.toLowerCase() === s.toLowerCase()) || null;
};
const mustPart = (circuit, label) => {
  const c = findPart(circuit, label);
  if (!c) throw new Error(`“${label}” etiketli parça yok. Var olanlar: ${circuit.components.map((x) => x.label).slice(0, 40).join(', ')}`);
  return c;
};
const norm = (s) => String(s ?? '').trim().toLowerCase().replace(/−/g, '-').replace(/\s+/g, ' ');

/** "R1.2", "LED1.A", "UNO1.D9", "UNO1.GND" → { comp, t } */
export function resolveTerminal(circuit, ref) {
  const s = String(ref ?? '').trim();
  const dot = s.lastIndexOf('.');
  if (dot <= 0) throw new Error(`“${ref}”: “PARÇA.UÇ” biçiminde olmalı (ör. R1.1, LED1.A, UNO1.13).`);
  const comp = mustPart(circuit, s.slice(0, dot));
  const want = norm(s.slice(dot + 1));
  const names = circuit.terminalsOf(comp).map((p, i) => norm(p.name ?? String(i + 1)));
  const tries = [want, want.replace(/^d(\d+)$/, '$1'), want.replace(/^pin\s*/, '')];
  for (const w of tries) {
    const i = names.indexOf(w);
    if (i >= 0) return { comp, t: i };
  }
  // "Anot (+)" ↔ "anot" / "a" / "+" ; "Katot (−)" ↔ "k" / "-"
  for (let i = 0; i < names.length; i++) {
    const n = names[i];
    const short = n.replace(/\s*\(.*\)$/, '');
    const paren = /\(([^)]*)\)/.exec(n)?.[1];
    if (short === want || paren === want || (want.length === 1 && short.startsWith(want) && names.filter((x) => x.startsWith(want)).length === 1)) return { comp, t: i };
  }
  if (/^\d+$/.test(want) && +want >= 1 && +want <= names.length) return { comp, t: +want - 1 };
  throw new Error(`${comp.label} parçasında “${s.slice(dot + 1)}” ucu yok. Uçlar: ${circuit.terminalsOf(comp).map((p) => p.name).join(', ')}`);
}

const termList = (circuit, c) => circuit.terminalsOf(c).map((p, i) => p.name ?? String(i + 1)).join(', ');

function freeSpot(circuit, near) {
  if (near) {
    for (let k = 1; k < 12; k++) {
      const p = { x: near.pos.x + 4 * k, z: near.pos.z + (k % 2 ? 0 : 3) };
      if (!circuit.components.some((c) => Math.abs(c.pos.x - p.x) < 2.5 && Math.abs(c.pos.z - p.z) < 2.5)) return p;
    }
  }
  const xs = circuit.components.map((c) => c.pos.x);
  return { x: (xs.length ? Math.max(...xs) : 0) + 5, z: 0 };
}

/** Özellik değerini mevcut türe göre dönüştür ("4.7k" → 4700, "true" → true). */
function coerce(cur, value, prop) {
  if (typeof cur === 'number') {
    const n = typeof value === 'number' ? value : parseSI(String(value).replace(/µ/g, 'u'));
    if (!Number.isFinite(n)) throw new Error(`${prop}: sayı bekleniyordu (“${value}”).`);
    return n;
  }
  if (typeof cur === 'boolean') {
    if (typeof value === 'boolean') return value;
    const s = norm(value);
    if (['true', '1', 'on', 'açık', 'evet'].includes(s)) return true;
    if (['false', '0', 'off', 'kapalı', 'hayır'].includes(s)) return false;
    throw new Error(`${prop}: true/false bekleniyordu.`);
  }
  if (typeof cur === 'string') return String(value);
  throw new Error(`${prop} bu araçla değiştirilemez.`);
}

// ---------------------------------------------------------------- tanımlar

const PART_REF = 'Parça etiketi, devre özetindeki gibi (ör. R1, LED1, UNO1).';
const TERM_REF = 'Uç: "ETİKET.UÇ" — uç adı devre özetindeki gibi (R1.1, LED1.Anot, UNO1.13, UNO1.GND, UNO1.5V) ya da 1 tabanlı sıra numarası.';

const specSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['breadboard', 'board', 'parts', 'wires'],
  properties: {
    ...Object.fromEntries(Object.entries(RECOGNITION_SCHEMA.properties).filter(([k]) => k !== 'notes')),
    code: { type: 'string', description: 'board seçildiyse karta yüklenecek Arduino (C++) programı.' },
  },
};

const buildDesc = `Mevcut devreyi silip parça listesinden YENİ bir devre kurar (breadboard üzerinde). Yalnızca kullanıcı yeni bir devre istediğinde kullan; küçük değişiklikler için set_prop/add_part/connect kullan.
Uç sözdizimi: breadboard deliği "c12" (satır a–j, sütun 1–30; a–e ve f–j beşli gruplar kendi içinde bağlı), güç rayları "top+", "top-", "bot+", "bot-", kart pini "board:13", "board:A0", "board:GND", "board:5V", başka parçanın bacağı "P2.1".
Kart seçilirse (uno/nano) breadboard'un yanına konur; kart pinlerini doğrudan "board:…" ile bağla. Raylara güç vermeyi unutma (ör. kablo board:5V → top+, board:GND → top-).
Parça türleri ve bacak sırası:
${PHOTO_TYPES.map((t) => `- ${t.type}: ${t.legs.map((l, i) => `${i + 1}=${l}`).join(', ')}`).join('\n')}
value: direnç "220", "4.7k"; kondansatör "100n", "10u"; pil "9"; LED için color: red/green/blue/yellow/white/orange.`;

export const TOOL_DEFS = [
  {
    name: 'set_prop',
    description: 'Bir parçanın özelliğini değiştirir (ör. R1 resistance=330, V1 voltage=5, LED1 color="green", SW1 closed=true). Özellik adları devre özetinde parça satırında görünür. Sayılarda SI önekleri olur ("4.7k", "100n").',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      required: ['part', 'prop', 'value'],
      properties: { part: { type: 'string', description: PART_REF }, prop: { type: 'string' }, value: { type: ['string', 'number', 'boolean'] } },
    },
  },
  {
    name: 'add_part',
    description: 'Devreye yeni bir parça ekler (kablosuz). Sonra connect ile bağla. Tür adını bilmiyorsan önce find_parts ile ara. Yanıtta yeni parçanın etiketi ve uç adları döner.',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      required: ['type'],
      properties: {
        type: { type: 'string', description: 'Parça türü (ör. resistor, led, capacitor, npn, button, servo, hcsr04).' },
        value: { type: 'string', description: 'İsteğe bağlı değer: direnç "220", kondansatör "100n", pil "9", LED rengi "red".' },
        props: { type: 'object', description: 'İsteğe bağlı ek özellikler {ad: değer}.' },
        near: { type: 'string', description: 'Yakınına konacak parçanın etiketi.' },
      },
    },
  },
  {
    name: 'connect',
    description: `İki ucu kabloyla bağlar. ${TERM_REF}`,
    input_schema: {
      type: 'object',
      additionalProperties: false,
      required: ['a', 'b'],
      properties: { a: { type: 'string' }, b: { type: 'string' }, color: { type: 'string', enum: ['red', 'black', 'yellow', 'green', 'blue', 'orange', 'white', 'purple'] } },
    },
  },
  {
    name: 'disconnect',
    description: `İki uç arasındaki doğrudan kabloyu söker. ${TERM_REF}`,
    input_schema: { type: 'object', additionalProperties: false, required: ['a', 'b'], properties: { a: { type: 'string' }, b: { type: 'string' } } },
  },
  {
    name: 'remove_part',
    description: 'Bir parçayı ve ona bağlı kabloları siler.',
    input_schema: { type: 'object', additionalProperties: false, required: ['part'], properties: { part: { type: 'string', description: PART_REF } } },
  },
  {
    name: 'set_code',
    description: 'Programlanabilir kartın (Arduino/ESP32/Pico) kodunu tamamen değiştirir ve baştan çalıştırır. Kodun TAMAMINI yaz. Simülatör Arduino C++ alt kümesini (setup/loop, digitalWrite, analogRead, Serial, Servo, delay, millis…) yorumlar.',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      required: ['code'],
      properties: { code: { type: 'string', maxLength: 60000 }, board: { type: 'string', description: 'Kart etiketi; tek kart varsa boş bırak.' } },
    },
  },
  {
    name: 'run_sim',
    description: 'Simülasyonu verilen süre kadar ilerletir ve güncel devre özetini (değerler, uyarılar, seri çıktı, kod hatası) döndürür. Bir değişikliğin sonucunu doğrulamak için kullan.',
    input_schema: { type: 'object', additionalProperties: false, required: ['seconds'], properties: { seconds: { type: 'number', minimum: 0.01, maximum: 10 } } },
  },
  {
    name: 'highlight',
    description: 'Kullanıcıya göstermek için sahnede parçaları seçer (ör. sorunlu parça).',
    input_schema: { type: 'object', additionalProperties: false, required: ['parts'], properties: { parts: { type: 'array', items: { type: 'string' }, maxItems: 20 } } },
  },
  {
    name: 'find_parts',
    description: 'Kütüphanede parça türü arar (Türkçe ya da İngilizce ad, tür kodu). add_part için tür adını bulmaya yarar.',
    input_schema: { type: 'object', additionalProperties: false, required: ['query'], properties: { query: { type: 'string' } } },
  },
  {
    name: 'build_circuit',
    description: buildDesc,
    input_schema: specSchema,
  },
  DRONE_TOOL,
];

/** API'ye gidecek araç listesi (akışta büyük girdiler parça parça gelsin). */
export const apiTools = () => TOOL_DEFS.map((d) => ({ ...d, eager_input_streaming: true }));

// ---------------------------------------------------------------- uygulayıcılar

const MUTATING = new Set(['set_prop', 'add_part', 'connect', 'disconnect', 'remove_part', 'set_code', 'build_circuit']);

/**
 * Aracı uygula. Dönüş: { ok, text, label?, changed? } — text model için tool_result içeriği,
 * label arayüzde gösterilecek kısa özet.
 */
export async function applyTool(app, name, input) {
  const def = TOOL_DEFS.find((d) => d.name === name);
  if (!def) return { ok: false, text: `Bilinmeyen araç: ${name}` };
  const errs = validate(def.input_schema, input);
  if (errs.length) return { ok: false, text: `Geçersiz girdi: ${errs.slice(0, 6).join('; ')}` };
  try {
    if (MUTATING.has(name)) app.record();
    const r = await APPLY[name](app, input);
    if (MUTATING.has(name)) app.changed();
    return { ok: true, changed: MUTATING.has(name), ...r };
  } catch (e) {
    return { ok: false, text: e.message || String(e) };
  }
}

const APPLY = {
  set_prop(app, { part, prop, value }) {
    const c = mustPart(app.circuit, part);
    if (prop === 'code') throw new Error('Kod için set_code kullan.');
    if (!(prop in (c.props || {}))) throw new Error(`${c.label} parçasında “${prop}” özelliği yok. Özellikler: ${Object.keys(c.props || {}).filter((k) => k !== 'code').join(', ')}`);
    const old = c.props[prop];
    const v = coerce(old, value, prop);
    if (typeof v === 'number' && v < 0 && /resistance|capacitance|inductance/.test(prop)) throw new Error(`${prop} negatif olamaz.`);
    c.props[prop] = v;
    return { text: `${c.label}.${prop}: ${JSON.stringify(old)} → ${JSON.stringify(v)}`, label: `${c.label} ${prop} = ${v}` };
  },
  add_part(app, { type, value, props, near }) {
    const circuit = app.circuit;
    if (!hasPart(type)) throw new Error(`“${type}” diye bir parça türü yok. find_parts ile ara.`);
    const def = getPart(type);
    if (def.hidden) throw new Error(`“${type}” doğrudan eklenemez.`);
    const nearC = near ? mustPart(circuit, near) : null;
    const base = value != null ? propsFor(type, value, value) : {};
    const extra = {};
    const defaults = def.defaults();
    for (const [k, v] of Object.entries(props || {})) if (k in defaults && k !== 'code') extra[k] = coerce(defaults[k], v, k);
    const c = circuit.addComponent(type, { ...base, ...extra }, freeSpot(circuit, nearC));
    return { text: `${c.label} (${type}) eklendi. Uçları: ${termList(circuit, c)}`, label: `+ ${c.label} (${def.name})` };
  },
  connect(app, { a, b, color }) {
    const A = resolveTerminal(app.circuit, a);
    const B = resolveTerminal(app.circuit, b);
    const w = app.circuit.addWire({ id: A.comp.id, t: A.t }, { id: B.comp.id, t: B.t }, COLORS[color] ?? COLORS.yellow);
    const name = (X) => `${X.comp.label}.${app.circuit.terminalName(X.comp, X.t)}`;
    if (!w) return { text: `${name(A)} ile ${name(B)} zaten bağlı.`, label: `${name(A)} ↔ ${name(B)}` };
    return { text: `Kablo: ${name(A)} — ${name(B)}`, label: `${name(A)} ↔ ${name(B)}` };
  },
  disconnect(app, { a, b }) {
    const A = resolveTerminal(app.circuit, a);
    const B = resolveTerminal(app.circuit, b);
    const same = (e, X) => e.id === X.comp.id && e.t === X.t;
    const hit = app.circuit.wires.filter((w) => (same(w.a, A) && same(w.b, B)) || (same(w.a, B) && same(w.b, A)));
    if (!hit.length) throw new Error(`${a} ile ${b} arasında doğrudan kablo yok (breadboard üzerinden bağlı olabilirler; o zaman parçayı taşımak/silmek gerekir).`);
    for (const w of hit) app.circuit.removeWire(w.id);
    return { text: `${hit.length} kablo söküldü: ${a} — ${b}`, label: `✂ ${a} — ${b}` };
  },
  remove_part(app, { part }) {
    const c = mustPart(app.circuit, part);
    app.circuit.removeComponent(c.id);
    return { text: `${c.label} silindi.`, label: `− ${c.label}` };
  },
  set_code(app, { code, board }) {
    const boards = app.circuit.components.filter((c) => getPart(c.type).board);
    if (!boards.length) throw new Error('Devrede programlanabilir kart yok.');
    const c = board ? mustPart(app.circuit, board) : boards[0];
    if (!getPart(c.type).board) throw new Error(`${c.label} programlanabilir bir kart değil.`);
    if (!board && boards.length > 1) throw new Error(`Birden çok kart var (${boards.map((b) => b.label).join(', ')}); board alanını belirt.`);
    app.loadCode(c, code);
    return { text: `${c.label} kodu güncellendi (${code.split('\n').length} satır) ve baştan çalıştırıldı. Sonucu görmek için run_sim kullan.`, label: `${c.label} kodu güncellendi` };
  },
  async run_sim(app, { seconds }) {
    const summary = await app.run(seconds);
    return { text: summary, label: `▶ ${seconds} s çalıştırıldı` };
  },
  highlight(app, { parts }) {
    const comps = parts.map((p) => mustPart(app.circuit, p));
    app.select(comps.map((c) => c.id));
    return { text: `Seçildi: ${comps.map((c) => c.label).join(', ')}`, label: `◎ ${comps.map((c) => c.label).join(', ')}` };
  },
  find_parts(app, { query }) {
    const q = norm(query);
    const words = q.split(' ').filter(Boolean);
    const hits = allParts()
      .filter((p) => !p.hidden && p.type !== 'junction')
      .map((p) => ({ p, hay: norm(`${p.type} ${p.name} ${p.category || ''} ${p.prefix || ''}`) }))
      .filter(({ hay }) => words.every((w) => hay.includes(w)))
      .slice(0, 15)
      .map(({ p }) => `${p.type} — ${p.name}`);
    return { text: hits.length ? hits.join('\n') : 'Eşleşen parça yok; daha genel bir kelime dene.' };
  },
  drone_design: (app, input) => applyDroneTool(app, input),
  build_circuit(app, input) {
    const { code, ...spec } = input;
    const r = buildFromSpec({ ...spec, notes: '' });
    if (code && (spec.board === 'uno' || spec.board === 'nano')) {
      const b = r.circuit.components.find((c) => c.type === spec.board);
      if (b) b.props.code = code;
    }
    app.load(r.circuit);
    const w = r.warnings.length ? `\nUyarılar:\n${r.warnings.slice(0, 15).map((x) => `- ${x}`).join('\n')}` : '';
    return { text: `Devre kuruldu: ${r.circuit.components.length} parça, ${r.circuit.wires.length} kablo.${w}\n\n${app.summary()}`, label: `Yeni devre: ${r.circuit.components.length} parça` };
  },
};
