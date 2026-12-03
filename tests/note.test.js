import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NOTE_PAPERS, NOTE_INKS, inkColor, paperColor, wrapText, fitLines, noteKey } from '../src/parts/note-style.js';
import { getPart } from '../src/parts/index.js';
import { Circuit } from '../src/circuit.js';

// sabit genişlikli sahte ölçüm: karakter başına 0,6 × px
const measureAt = (px, t) => t.length * px * 0.6;

test('not: varsayılanlar ve renk seçenekleri', () => {
  const d = getPart('note').defaults();
  assert.equal(d.color, 'yellow');
  assert.equal(d.ink, 'auto');
  assert.equal(d.fontSize, 'auto');
  assert.ok(NOTE_PAPERS.length >= 14);
  assert.ok(NOTE_INKS.length >= 8);
  const keys = getPart('note').schema.map((f) => f.key);
  for (const k of ['text', 'color', 'ink', 'fontSize', 'size', 'align', 'bold']) assert.ok(keys.includes(k), k);
});

test('not: eski {text, color} kaydı yüklenir', () => {
  const c = new Circuit();
  c.addComponent('note', { text: 'eski not', color: 'blue' }, { x: 0, z: 0 });
  const c2 = Circuit.fromJSON(JSON.parse(JSON.stringify(c.toJSON())));
  const n = c2.components.find((k) => k.type === 'note');
  assert.equal(n.props.text, 'eski not');
  assert.equal(paperColor(n.props.color), '#bfdbfe');
  assert.equal(inkColor(n.props.ink, n.props.color), '#1f2937');
  assert.equal(paperColor('yok-boyle-renk'), paperColor('yellow'));
});

test('not: otomatik mürekkep kağıda göre kontrast verir', () => {
  assert.equal(inkColor('auto', 'black'), '#f8fafc');
  assert.equal(inkColor('auto', 'yellow'), '#1f2937');
  assert.equal(inkColor('red', 'yellow'), '#dc2626');
});

test('not: uzun kelime harf harf bölünür, satırlar genişliği aşmaz', () => {
  const lines = wrapText((t) => t.length, 'kısa ' + 'x'.repeat(50) + ' son', 20);
  assert.ok(lines.every((l) => l.length <= 20), JSON.stringify(lines));
  assert.equal(lines.join('').replace(/\s/g, ''), 'kısa' + 'x'.repeat(50) + 'son');
});

test('not: otomatik boyut uzun metni sığdırır, sabit boyut "…" ile keser', () => {
  const long = 'Bu devrede LED yanarken direnç akımı sınırlar. '.repeat(7);
  const a = fitLines(measureAt, long, 1024, 585, 'auto');
  assert.ok(!a.cut, 'otomatik boyutta kesilmemeli');
  assert.ok(a.lines.length * a.lh <= 585);
  const short = fitLines(measureAt, 'Merhaba', 1024, 585, 'auto');
  assert.ok(short.px > a.px, 'kısa metin daha büyük yazılır');
  const big = fitLines(measureAt, long.repeat(3), 1024, 585, 'large');
  assert.ok(big.cut);
  assert.ok(big.lines.at(-1).endsWith('…'));
});

test('not: biçim değişince yeniden çizim anahtarı değişir', () => {
  const p = getPart('note').defaults();
  const k = noteKey(p);
  assert.notEqual(noteKey({ ...p, ink: 'red' }), k);
  assert.notEqual(noteKey({ ...p, text: 'x' }), k);
  assert.notEqual(noteKey({ ...p, bold: false }), k);
});
