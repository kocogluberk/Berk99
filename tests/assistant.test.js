import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { summarizeCircuit } from '../src/assistant/context.js';
import { applyTool, validate, resolveTerminal, TOOL_DEFS, apiTools } from '../src/assistant/tools.js';
import { runAgent, requestBody, userMessage, MODEL, MAX_TURNS } from '../src/assistant/agent.js';
import { mdToHtml } from '../src/assistant/markdown.js';

function ledCircuit() {
  const c = new Circuit();
  const b = c.addComponent('battery', { voltage: 9 }, { x: 0, z: 0 });
  const r = c.addComponent('resistor', { resistance: 220 }, { x: 4, z: 0 });
  const l = c.addComponent('led', { color: 'red' }, { x: 8, z: 0 });
  c.addWire({ id: b.id, t: 0 }, { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, { id: l.id, t: 0 });
  c.addWire({ id: l.id, t: 1 }, { id: b.id, t: 1 });
  return c;
}

/** Testte uygulama: geri alma yığını + değişiklik sayacı */
function fakeApp(circuit) {
  const app = {
    circuit,
    sim: new Simulation(circuit),
    hist: [],
    changes: 0,
    code: null,
    record() {
      this.hist.push(JSON.stringify(this.circuit.toJSON()));
    },
    changed() {
      this.changes++;
      this.sim = new Simulation(this.circuit);
      this.sim.refresh();
    },
    load(c) {
      this.circuit = c;
    },
    loadCode(c, code) {
      c.props.code = code;
      this.code = code;
    },
    async run(secs) {
      this.sim.advance(secs);
      return summarizeCircuit(this.circuit, this.sim);
    },
    select(ids) {
      this.selected = ids;
    },
    summary() {
      return summarizeCircuit(this.circuit, this.sim);
    },
  };
  app.sim.refresh();
  return app;
}

test('devre özeti: parçalar, canlı değerler, netler, uyarılar', () => {
  const c = ledCircuit();
  const sim = new Simulation(c);
  sim.refresh();
  const s = summarizeCircuit(c, sim, { hazards: [{ level: 'warn', title: 'Deneme uyarısı' }], selected: 'R1' });
  assert.match(s, /R1 \(resistor: .*\) resistance=220/);
  assert.match(s, /LED1 .*color="red"/);
  assert.match(s, /I=\d/); // canlı akım
  assert.match(s, /R1\.2 — LED1\./);
  assert.match(s, /Deneme uyarısı/);
  assert.match(s, /seçili parçası: R1/);
  assert.ok(s.length < 14100);
});

test('devre özeti: kart kodu, hata ve seri çıktı', () => {
  const c = new Circuit();
  const u = c.addComponent('uno', { code: 'void setup(){ Serial.begin(9600); Serial.println("merhaba"); }\nvoid loop(){}' }, { x: 0, z: 0 });
  const sim = new Simulation(c);
  sim.refresh();
  sim.advance(0.05);
  const s = summarizeCircuit(c, sim);
  assert.match(s, /## UNO1 kartının programı/);
  assert.match(s, /merhaba/);
  u.props.code = 'void setup() { int x = ; }';
  const sim2 = new Simulation(c);
  sim2.refresh();
  sim2.advance(0.05);
  assert.match(summarizeCircuit(c, sim2), /Hata \(satır/);
});

test('şema doğrulama', () => {
  const sch = TOOL_DEFS.find((d) => d.name === 'set_prop').input_schema;
  assert.deepEqual(validate(sch, { part: 'R1', prop: 'resistance', value: '1k' }), []);
  assert.ok(validate(sch, { part: 'R1', prop: 'resistance' }).some((e) => /value: eksik/.test(e)));
  assert.ok(validate(sch, { part: 'R1', prop: 'x', value: [] }).length);
  assert.ok(validate(sch, { part: 'R1', prop: 'x', value: 1, extra: 1 }).some((e) => /bilinmeyen/.test(e)));
  const run = TOOL_DEFS.find((d) => d.name === 'run_sim').input_schema;
  assert.ok(validate(run, { seconds: 99 }).length);
  // tüm araçlar akışlı girdi bayrağıyla gider ve adları benzersizdir
  assert.ok(apiTools().every((t) => t.eager_input_streaming === true && t.input_schema.type === 'object'));
  assert.equal(new Set(TOOL_DEFS.map((t) => t.name)).size, TOOL_DEFS.length);
});

test('uç çözümleme: ad, kısaltma, sıra numarası, kart pini', () => {
  const c = ledCircuit();
  const u = c.addComponent('uno', {}, { x: 0, z: 10 });
  assert.equal(resolveTerminal(c, 'R1.2').t, 1);
  assert.equal(resolveTerminal(c, 'led1.a').t, 0); // "Anot (+)"
  assert.equal(resolveTerminal(c, 'LED1.Katot').t, 1);
  assert.equal(resolveTerminal(c, 'LED1.-').t, 1);
  const d9 = resolveTerminal(c, 'UNO1.D9');
  assert.equal(c.terminalName(u, d9.t), '9');
  assert.equal(c.terminalName(u, resolveTerminal(c, 'UNO1.GND').t), 'GND');
  assert.throws(() => resolveTerminal(c, 'R9.1'), /R9/);
  assert.throws(() => resolveTerminal(c, 'R1.Z'), /Uçlar/);
  assert.throws(() => resolveTerminal(c, 'R1'), /PARÇA\.UÇ/);
});

test('set_prop: SI önekleri, geri alma noktası, hatalı girdi', async () => {
  const app = fakeApp(ledCircuit());
  const r = await applyTool(app, 'set_prop', { part: 'R1', prop: 'resistance', value: '4.7k' });
  assert.ok(r.ok, r.text);
  assert.equal(app.circuit.components[1].props.resistance, 4700);
  assert.equal(app.hist.length, 1);
  assert.equal(app.changes, 1);
  assert.equal(JSON.parse(app.hist[0]).components[1].props.resistance, 220); // önceki hâl saklandı
  const bad = await applyTool(app, 'set_prop', { part: 'R1', prop: 'renk', value: 'x' });
  assert.equal(bad.ok, false);
  assert.match(bad.text, /özelliği yok/);
  const neg = await applyTool(app, 'set_prop', { part: 'R1', prop: 'resistance', value: -5 });
  assert.equal(neg.ok, false);
  const inv = await applyTool(app, 'set_prop', { part: 'R1' });
  assert.match(inv.text, /Geçersiz girdi/);
  const code = await applyTool(app, 'set_prop', { part: 'R1', prop: 'code', value: 'x' });
  assert.equal(code.ok, false);
});

test('add_part + connect + disconnect + remove_part', async () => {
  const app = fakeApp(ledCircuit());
  const a = await applyTool(app, 'add_part', { type: 'capacitor', value: '100n', near: 'R1' });
  assert.ok(a.ok, a.text);
  const cap = app.circuit.components.find((c) => c.type === 'capacitor');
  assert.equal(cap.props.capacitance, 0.1);
  assert.match(a.text, /C1/);
  const w = await applyTool(app, 'connect', { a: 'C1.1', b: 'R1.2', color: 'blue' });
  assert.ok(w.ok, w.text);
  const n = app.circuit.wires.length;
  assert.match((await applyTool(app, 'connect', { a: 'R1.2', b: 'C1.1' })).text, /zaten bağlı/);
  assert.equal(app.circuit.wires.length, n);
  assert.ok((await applyTool(app, 'disconnect', { a: 'R1.2', b: 'C1.1' })).ok);
  assert.equal(app.circuit.wires.length, n - 1);
  assert.equal((await applyTool(app, 'disconnect', { a: 'R1.2', b: 'C1.1' })).ok, false);
  assert.equal((await applyTool(app, 'add_part', { type: 'yokboyle' })).ok, false);
  assert.ok((await applyTool(app, 'remove_part', { part: 'C1' })).ok);
  assert.ok(!app.circuit.components.some((c) => c.type === 'capacitor'));
  const f = await applyTool(app, 'find_parts', { query: 'servo' });
  assert.match(f.text, /servo/);
});

test('set_code, run_sim, highlight', async () => {
  const c = new Circuit();
  c.addComponent('uno', { code: 'void setup(){}\nvoid loop(){}' }, { x: 0, z: 0 });
  const app = fakeApp(c);
  const code = 'void setup(){ Serial.begin(9600); Serial.println("selam"); }\nvoid loop(){}';
  const r = await applyTool(app, 'set_code', { code });
  assert.ok(r.ok, r.text);
  assert.equal(app.code, code);
  app.changed();
  const run = await applyTool(app, 'run_sim', { seconds: 0.1 });
  assert.ok(run.ok);
  assert.match(run.text, /selam/);
  assert.equal(run.changed, false);
  assert.ok((await applyTool(app, 'highlight', { parts: ['UNO1'] })).ok);
  assert.equal(app.selected.length, 1);
  const none = fakeApp(ledCircuit());
  assert.match((await applyTool(none, 'set_code', { code })).text, /kart yok/);
});

test('build_circuit: parça listesinden yeni devre (geri alınabilir)', async () => {
  const app = fakeApp(ledCircuit());
  const before = app.circuit;
  const r = await applyTool(app, 'build_circuit', {
    breadboard: 'half',
    board: 'uno',
    parts: [
      { id: 'P1', type: 'resistor', value: '220', color: '', legs: ['a10', 'a14'] },
      { id: 'P2', type: 'led', value: '', color: 'green', legs: ['c14', 'top-'] },
    ],
    wires: [
      { a: 'board:13', b: 'b10', color: 'yellow' },
      { a: 'board:GND', b: 'top-', color: 'black' },
    ],
    code: 'void setup(){ pinMode(13, OUTPUT); }\nvoid loop(){ digitalWrite(13, HIGH); }',
  });
  assert.ok(r.ok, r.text);
  assert.notEqual(app.circuit, before);
  assert.equal(app.hist.length, 1);
  const uno = app.circuit.components.find((c) => c.type === 'uno');
  assert.match(uno.props.code, /digitalWrite\(13/);
  assert.ok(app.circuit.components.some((c) => c.type === 'led' && c.props.color === 'green'));
  assert.match(r.text, /Devre kuruldu/);
});

/** Sahte köprü: sırayla hazır yanıtlar döndürür, gövdeleri kaydeder */
function fakeChat(replies) {
  const bodies = [];
  const chat = async (body, onDelta) => {
    bodies.push(JSON.parse(JSON.stringify(body)));
    const r = replies.shift();
    if (!r) throw new Error('fazla çağrı');
    if (r.ok === false) return r;
    for (const b of r.content) if (b.type === 'text') onDelta(b.text);
    return { ok: true, message: { content: r.content, stop_reason: r.stop } };
  };
  return { chat, bodies };
}

test('istek gövdesi: model, uyarlanır düşünme, araçlar, önbellek', () => {
  const m = [userMessage('neden?', 'özet')];
  const b = requestBody({ messages: m, lang: 'en' });
  assert.equal(b.model, MODEL);
  assert.deepEqual(b.thinking, { type: 'adaptive' });
  assert.equal(b.output_config.effort, 'medium');
  assert.equal(b.system[0].cache_control.type, 'ephemeral');
  assert.match(b.system[0].text, /Reply in English/);
  assert.ok(!('tool_choice' in b));
  assert.ok(!('temperature' in b) && !JSON.stringify(b).includes('budget_tokens'));
  assert.match(m[0].content[0].text, /^<circuit>\nözet\n<\/circuit>\n\nneden\?$/);
});

test('ajan döngüsü: araç çağrısı → sonuç → son yanıt; düşünme blokları korunur', async () => {
  const app = fakeApp(ledCircuit());
  const thinking = { type: 'thinking', thinking: '', signature: 'imza' };
  const { chat, bodies } = fakeChat([
    { content: [thinking, { type: 'text', text: 'R1 küçük.' }, { type: 'tool_use', id: 'tu1', name: 'set_prop', input: { part: 'R1', prop: 'resistance', value: '470' } }], stop: 'tool_use' },
    { content: [{ type: 'text', text: 'Tamam, 470 Ω yaptım.' }], stop: 'end_turn' },
  ]);
  const messages = [userMessage('LED çok parlak', app.summary())];
  let text = '';
  const tools = [];
  const r = await runAgent({
    chat,
    applyTool: (n, i) => applyTool(app, n, i),
    messages,
    hooks: { onText: (d) => (text += d), onTool: (t) => tools.push(t) },
  });
  assert.ok(r.ok);
  assert.equal(r.stop, 'end_turn');
  assert.equal(app.circuit.components[1].props.resistance, 470);
  assert.equal(tools.length, 1);
  assert.match(text, /R1 küçük\.Tamam/);
  // ikinci istekte asistan içeriği aynen (düşünme bloğu dâhil), ardından tool_result
  const sent = bodies[1].messages;
  assert.equal(sent.length, 3);
  assert.deepEqual(sent[1].content[0], thinking);
  assert.equal(sent[2].content[0].type, 'tool_result');
  assert.equal(sent[2].content[0].tool_use_id, 'tu1');
  assert.ok(!sent[2].content[0].is_error);
  assert.equal(messages.length, 4);
});

test('ajan döngüsü: hatalı araç is_error döner, reddetme ve kesilme', async () => {
  const app = fakeApp(ledCircuit());
  const { chat, bodies } = fakeChat([
    { content: [{ type: 'tool_use', id: 'x', name: 'set_prop', input: { part: 'R7', prop: 'resistance', value: 1 } }], stop: 'tool_use' },
    { content: [{ type: 'text', text: 'R7 yokmuş.' }], stop: 'end_turn' },
  ]);
  await runAgent({ chat, applyTool: (n, i) => applyTool(app, n, i), messages: [userMessage('q', 's')] });
  assert.equal(bodies[1].messages[2].content[0].is_error, true);

  const ref = fakeChat([{ content: [], stop: 'refusal' }]);
  const msgs = [userMessage('q', 's')];
  const r1 = await runAgent({ chat: ref.chat, applyTool: () => ({ ok: true }), messages: msgs });
  assert.equal(r1.stop, 'refusal');
  assert.equal(msgs.length, 1);

  // max_tokens: yarım araç çağrısı çalıştırılmaz ve geçmişten çıkarılır
  let ran = 0;
  const cut = fakeChat([{ content: [{ type: 'text', text: 'uzun' }, { type: 'tool_use', id: 'y', name: 'set_code', input: {} }], stop: 'max_tokens' }]);
  const m2 = [userMessage('q', 's')];
  const r2 = await runAgent({ chat: cut.chat, applyTool: () => (ran++, { ok: true }), messages: m2 });
  assert.equal(r2.stop, 'max_tokens');
  assert.equal(ran, 0);
  assert.ok(m2[1].content.every((b) => b.type !== 'tool_use'));

  const err = fakeChat([{ ok: false, code: 'auth', message: 'API anahtarı geçersiz' }]);
  const r3 = await runAgent({ chat: err.chat, applyTool: () => ({}), messages: [userMessage('q', 's')] });
  assert.equal(r3.ok, false);
  assert.equal(r3.stop, 'auth');
});

test('ajan döngüsü: tur sınırı ve iptal', async () => {
  const loop = Array.from({ length: MAX_TURNS + 2 }, (_, i) => ({ content: [{ type: 'tool_use', id: `t${i}`, name: 'find_parts', input: { query: 'led' } }], stop: 'tool_use' }));
  const { chat, bodies } = fakeChat(loop);
  const app = fakeApp(ledCircuit());
  const r = await runAgent({ chat, applyTool: (n, i) => applyTool(app, n, i), messages: [userMessage('q', 's')] });
  assert.equal(r.stop, 'max_turns');
  assert.equal(bodies.length, MAX_TURNS);
  const signal = { cancelled: true };
  const r2 = await runAgent({ chat, applyTool: () => ({}), messages: [], hooks: { signal } });
  assert.equal(r2.stop, 'cancelled');
});

test('markdown: kaçış, kod bloğu, liste', () => {
  const h = mdToHtml('**Kalın** ve `kod` <script>alert(1)</script>\n\n- bir\n- iki\n\n```cpp\nint a = 1 < 2;\n```\n1. x');
  assert.ok(!h.includes('<script>'));
  assert.match(h, /&lt;script&gt;/);
  assert.match(h, /<b>Kalın<\/b>/);
  assert.match(h, /<code>kod<\/code>/);
  assert.match(h, /<ul><li>bir<\/li><li>iki<\/li><\/ul>/);
  assert.match(h, /<pre class="ai-code" data-lang="cpp"><code>int a = 1 &lt; 2;<\/code><\/pre>/);
  assert.match(h, /<ol><li>x<\/li><\/ol>/);
  assert.equal(mdToHtml(''), '');
});

test('masaüstü köprüsü gövdeyi sınırlar (model ve beta sabit)', () => {
  const require = createRequire(import.meta.url);
  const { sanitize } = require('../electron/assistant.cjs');
  const body = requestBody({ messages: [userMessage('q', 's')] });
  const s = sanitize({ ...body, model: 'baska-model', max_tokens: 1e9 });
  assert.equal(s.model, 'claude-opus-5-5');
  assert.equal(s.max_tokens, 64000);
  assert.deepEqual(s.betas, ['server-side-fallback-2026-07-01']);
  assert.equal(s.tools.length, TOOL_DEFS.length);
  assert.equal(sanitize({ messages: [] }), null);
  assert.equal(sanitize(null), null);
});

test('asistan: drone_design aracı tasarımı okur ve değiştirir', async () => {
  const { applyTool, TOOL_DEFS } = await import('../src/assistant/tools.js');
  assert.ok(TOOL_DEFS.some((d) => d.name === 'drone_design'));
  let cur = null;
  const app = { record() {}, changed() {}, droneDesign: () => cur, setDrone: (sel) => (cur = sel) };
  const r0 = await applyTool(app, 'drone_design', {});
  assert.ok(r0.ok && /itki\/ağırlık/.test(r0.text), r0.text);
  assert.equal(cur, null, 'girdisiz çağrı tasarımı değiştirmez');
  const r1 = await applyTool(app, 'drone_design', { preset: 'lr7', payload: 200 });
  assert.ok(r1.ok, r1.text);
  assert.equal(cur.frame, 'lr7');
  assert.equal(cur.payload, 200);
  const bad = await applyTool(app, 'drone_design', { motor: 'yok' });
  assert.equal(bad.ok, false);
});
