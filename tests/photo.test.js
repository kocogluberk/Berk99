// Fotoğraftan devre kurma: homografi, uç sözdizimi, liste → devre
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/sim/simulation.js';
import { computeHomography, applyH, invertH, holeAt, holePos, calibrationHoles, parseEndpoint, buildFromSpec, propsFor, ledColor, PHOTO_TYPES, RECOGNITION_SCHEMA, recognitionPrompt } from '../src/photo/spec.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b}`);

test('homografi: 4 nokta eşlemesi ve ters dönüşüm', () => {
  const src = [
    [0, 0],
    [10, 0],
    [0, 5],
    [10, 5],
  ];
  const dst = [
    [100, 200],
    [900, 260],
    [140, 600],
    [860, 700],
  ];
  const H = computeHomography(src, dst);
  for (let i = 0; i < 4; i++) {
    const [u, v] = applyH(H, src[i]);
    near(u, dst[i][0], 1e-6);
    near(v, dst[i][1], 1e-6);
  }
  const Hi = invertH(H);
  const [x, y] = applyH(Hi, applyH(H, [3.3, 2.2]));
  near(x, 3.3, 1e-9);
  near(y, 2.2, 1e-9);
});

test('kalibrasyon delikleri ve en yakın delik', () => {
  const cal = calibrationHoles('half');
  assert.deepEqual(
    cal.map((c) => c.name),
    ['a1', 'a30', 'j1', 'j30'],
  );
  const p = holePos('half', 'c12');
  assert.equal(holeAt('half', p.x + 0.1, p.z - 0.1), 'c12');
  assert.equal(holeAt('half', p.x + 5, p.z + 50), null);
  const r = holePos('half', 'bot-');
  assert.equal(holeAt('half', r.x, r.z), 'bot-');
  // fotoğraf → tahta düzlemi: kalibrasyonla eşlenen tıklama doğru deliği verir
  const img = [
    [50, 40],
    [950, 60],
    [40, 500],
    [960, 520],
  ];
  const H = computeHomography(
    img,
    cal.map((c) => [c.x, c.z]),
  );
  const [x, z] = applyH(H, [50, 40]);
  assert.equal(holeAt('half', x, z), 'a1');
});

test('uç sözdizimi', () => {
  assert.deepEqual(parseEndpoint('C12'), { kind: 'hole', name: 'c12' });
  assert.deepEqual(parseEndpoint('top+'), { kind: 'rail', key: 'top+' });
  assert.deepEqual(parseEndpoint('bot −'), { kind: 'rail', key: 'bot-' });
  assert.deepEqual(parseEndpoint('board:D13'), { kind: 'pin', pin: '13' });
  assert.deepEqual(parseEndpoint('uno:gnd'), { kind: 'pin', pin: 'GND' });
  assert.deepEqual(parseEndpoint('p2.1'), { kind: 'leg', id: 'P2', leg: 0 });
  assert.equal(parseEndpoint(''), null);
  assert.equal(parseEndpoint('nereye?'), null);
});

test('değer ve renk ayrıştırma', () => {
  assert.equal(propsFor('resistor', '4.7k').resistance, 4700);
  assert.equal(propsFor('resistor', '220Ω').resistance, 220);
  assert.equal(propsFor('electrolytic', '100u').capacitance, 100);
  assert.equal(propsFor('capacitor', '100n').capacitance, 0.1);
  assert.equal(propsFor('battery', '9').voltage, 9);
  assert.equal(ledColor('yeşil'), 'green');
  assert.equal(ledColor('Blue'), 'blue');
});

test('liste → devre: Arduino pin 13 → direnç → LED (breadboard üzerinde tam yerleşim) → LED yanar', () => {
  const spec = {
    breadboard: 'half',
    board: 'uno',
    parts: [
      { id: 'P1', type: 'resistor', value: '220', color: '', legs: ['c4', 'c8'] },
      { id: 'P2', type: 'led', value: '', color: 'kırmızı', legs: ['d8', 'd10'] },
    ],
    wires: [
      { a: 'board:13', b: 'a4', color: 'sarı' },
      { a: 'e10', b: 'f10', color: 'siyah' },
      { a: 'j10', b: 'bot-', color: 'siyah' },
      { a: 'board:GND', b: 'bot-', color: 'siyah' },
    ],
  };
  const { circuit, warnings, placed, offboard } = buildFromSpec(spec);
  assert.equal(placed, 2, warnings.join(' | '));
  assert.equal(offboard, 0);
  const uno = circuit.components.find((c) => c.type === 'uno');
  uno.props.code = 'void setup(){ pinMode(13, OUTPUT); digitalWrite(13, HIGH); }\nvoid loop(){}';
  const sim = new Simulation(circuit);
  for (let i = 0; i < 20; i++) sim.advance(1 / 60);
  const led = circuit.components.find((c) => c.type === 'led');
  const I = Math.abs(sim.result.comp.get(led.id).I);
  assert.ok(I > 0.008 && I < 0.02, `LED akımı ${I}`);
});

test('liste → devre: uymayan bacak aralığı tahta dışına konup kablolanır; parça bacağı ucu; pil', () => {
  const spec = {
    breadboard: 'half',
    board: 'none',
    parts: [
      { id: 'P1', type: 'battery', value: '9', color: '', legs: ['top+', 'top-'] },
      { id: 'P2', type: 'resistor', value: '1k', color: '', legs: ['b3', 'b20'] },
      { id: 'P3', type: 'led', value: '', color: 'green', legs: ['b20', 'P1.2'] },
    ],
    wires: [{ a: 'top+', b: 'a3', color: 'red' }],
  };
  const { circuit, offboard, warnings } = buildFromSpec(spec);
  assert.ok(offboard >= 2, warnings.join(' | '));
  const sim = new Simulation(circuit);
  sim.advance(1 / 60);
  const led = circuit.components.find((c) => c.type === 'led');
  const I = Math.abs(sim.result.comp.get(led.id).I);
  near(I, (9 - 2.2) / 1000, 0.0015);
});

test('liste → devre: geçersiz girdiler uyarı verir, çökmez', () => {
  const { circuit, warnings } = buildFromSpec({
    breadboard: 'none',
    board: 'none',
    parts: [
      { id: 'P1', type: 'uzay-gemisi', value: '', color: '', legs: [] },
      { id: 'P2', type: 'resistor', value: 'abc', color: '', legs: ['z99', 'board:13'] },
    ],
    wires: [{ a: 'P9.1', b: 'a1', color: '' }],
  });
  assert.ok(warnings.length >= 4);
  assert.equal(circuit.components.filter((c) => c.type === 'resistor').length, 1);
  assert.ok(warnings.some((w) => /güç kaynağı/.test(w)));
  assert.doesNotThrow(() => buildFromSpec(null));
});

test('tanıma şeması ve istem kataloğu tutarlı', () => {
  const en = RECOGNITION_SCHEMA.properties.parts.items.properties.type.enum;
  assert.deepEqual(en, PHOTO_TYPES.map((t) => t.type));
  const prompt = recognitionPrompt();
  for (const t of PHOTO_TYPES) {
    assert.ok(prompt.includes(`- ${t.type} (`), t.type);
    assert.ok(t.legs.length >= 2, t.type);
  }
  // şema: tüm nesnelerde additionalProperties false ve tüm alanlar zorunlu
  const walk = (s) => {
    if (s.type === 'object') {
      assert.equal(s.additionalProperties, false);
      assert.deepEqual([...s.required].sort(), Object.keys(s.properties).sort());
      Object.values(s.properties).forEach(walk);
    }
    if (s.type === 'array') walk(s.items);
  };
  walk(RECOGNITION_SCHEMA);
});

test('Claude isteği biçimi (yerel sahte sunucu) ve yanıtın devreye dönüşmesi', async () => {
  const http = await import('node:http');
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const fake = { breadboard: 'half', board: 'none', parts: [{ id: 'P1', type: 'battery', value: '9', color: '', legs: ['top+', 'top-'] }, { id: 'P2', type: 'resistor', value: '470', color: '', legs: ['a3', 'a7'] }, { id: 'P3', type: 'led', value: '', color: 'kırmızı', legs: ['b7', 'b9'] }], wires: [{ a: 'top+', b: 'e3', color: 'kırmızı' }, { a: 'e9', b: 'top-', color: 'siyah' }], notes: '' };
  let seen;
  const srv = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      seen = { beta: req.headers['anthropic-beta'], body: JSON.parse(body) };
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(fake) }], usage: { input_tokens: 1, output_tokens: 1 } }));
    });
  });
  await new Promise((r) => srv.listen(0, r));
  try {
    const client = new Anthropic({ apiKey: 'sk-ant-test', baseURL: `http://127.0.0.1:${srv.address().port}`, maxRetries: 0 });
    const res = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'high', format: { type: 'json_schema', schema: RECOGNITION_SCHEMA } },
      messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'AAAA' } }, { type: 'text', text: recognitionPrompt() }] }],
    });
    assert.equal(seen.beta, 'server-side-fallback-2026-07-01');
    assert.equal(seen.body.fallbacks, 'default');
    assert.equal(seen.body.output_config.format.type, 'json_schema');
    const spec = JSON.parse(res.content.find((b) => b.type === 'text').text);
    const { circuit, placed, warnings } = buildFromSpec(spec);
    assert.equal(placed, 2);
    assert.deepEqual(warnings, []);
    const sim = new Simulation(circuit);
    sim.advance(1 / 60);
    const led = circuit.components.find((c) => c.type === 'led');
    assert.ok(Math.abs(sim.result.comp.get(led.id).I) > 0.008, 'LED yanmalı');
  } finally {
    srv.close();
  }
});
