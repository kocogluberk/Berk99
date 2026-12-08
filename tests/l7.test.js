// Seviye 7 (Arduino kodlama kursu) çözüm testleri + sözlük bütünlüğü
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, LEVELS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { TERMS, FORMULAS, findTerm, autoLink, searchTerms } from '../src/lessons/glossary.js';
import { loadAllTheory } from '../src/lessons/index.js';

await loadAllTheory(); // konu anlatımı tembel yüklenir

function open(id) {
  const l = LESSONS.find((q) => q.id === id);
  assert.ok(l, id);
  const c = l.setup();
  const sim = new Simulation(c);
  const ctx = { circuit: c, sim };
  const board = c.components.find((k) => k.type === 'uno');
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  const load = (code) => {
    board.props.code = code;
    const st = sim.states.get(board.id);
    if (st) {
      st.rt = null;
      st.serial = [];
      st.error = null;
    }
    sim.changed();
  };
  const step = (i) => l.steps[i];
  const ok = (i, msg = '') => {
    const st = sim.states.get(board.id);
    assert.ok(step(i).check(ctx), `${id} adım ${i + 1} ${msg} ${st?.error ? `HATA: ${st.error.message}` : ''} son: ${st?.serial?.slice(-2).join(' | ')}`);
  };
  const solve = (i, secs = 2.5) => {
    load(step(i).solution);
    run(secs);
    ok(i);
  };
  const set = (type, props) => {
    Object.assign(c.components.find((k) => k.type === type).props, props);
    sim.changed();
  };
  const send = (text) => {
    const st = sim.states.get(board.id);
    st.rx = (st.rx || '') + text;
  };
  const press = () => {
    set('button', { pressed: true });
    run(0.25);
    set('button', { pressed: false });
    run(0.25);
  };
  run(0.3);
  return { l, ctx, run, load, ok, solve, set, send, press, step, sim, board };
}

test('Seviye 7 kataloğa eklendi', () => {
  assert.ok(LEVELS.some((lv) => lv.n === 7));
  const l7 = LESSONS.filter((l) => l.level === 7);
  assert.ok(l7.length >= 10);
  for (const l of l7) {
    assert.ok(l.theory?.length && l.steps?.length && l.quiz?.length && l.summary?.length, l.id);
    for (const s of l.steps) if ((s.kind || 'do') === 'do') assert.equal(typeof s.check, 'function', `${l.id}: ${s.text}`);
  }
});

test('7.1 değişkenler', () => {
  const t = open('l7-degisken');
  assert.ok(!t.step(1).check(t.ctx), 'başlangıç kodu görevi geçmemeli');
  t.solve(1);
  t.solve(3);
});

test('7.2 koşullar', () => {
  const t = open('l7-kosul');
  t.solve(0);
  t.set('potentiometer', { position: 80 });
  t.run(0.6);
  t.ok(1);
  t.load(t.step(3).solution);
  t.set('potentiometer', { position: 50 });
  t.run(1);
  t.ok(3);
});

test('7.3 döngüler', () => {
  const t = open('l7-dongu');
  t.solve(0);
  t.solve(1);
  t.solve(3);
});

test('7.4 fonksiyonlar', () => {
  const t = open('l7-fonksiyon');
  t.solve(0);
  t.solve(1);
});

test('7.5 diziler', () => {
  const t = open('l7-dizi');
  t.solve(0);
  t.solve(1);
});

test('7.6 metinler ve seri komutlar', () => {
  const t = open('l7-string');
  t.solve(0);
  t.load(t.step(1).solution);
  t.run(0.5);
  assert.ok(!t.step(1).check(t.ctx), 'komut gelmeden geçmemeli');
  t.send('ac\n');
  t.run(0.5);
  t.ok(1);
  t.send('kapat\n');
  t.run(0.5);
  t.ok(2);
});

test('7.7 millis', () => {
  const t = open('l7-millis');
  assert.ok(!t.step(1).check(t.ctx), 'delay’li başlangıç kodu geçmemeli');
  t.solve(1);
  t.solve(2, 2.5);
});

test('7.8 buton: kenar algılama ve debounce (pull-up anında okunur)', () => {
  const t = open('l7-buton');
  t.run(0.5);
  // basılmadan sayım olmamalı (INPUT_PULLUP hemen HIGH okunmalı)
  assert.ok(!t.sim.states.get(t.board.id).serial.some((l) => /Basis/.test(l)), 'basılmadan sayıldı');
  t.load(t.step(1).solution);
  t.run(0.3);
  t.press();
  t.press();
  t.ok(1);
  t.load(t.step(2).solution);
  t.run(0.3);
  t.press();
  t.ok(2);
});

test('7.9 durum makinesi', () => {
  const t = open('l7-durum');
  t.solve(0, 3.5);
});

test('7.10 sensör verisi', () => {
  const t = open('l7-sensor');
  t.solve(0, 1.5);
  t.set('potentiometer', { position: 25 });
  t.run(1);
  t.ok(1);
});

test('7.11 termostat (histerezis)', () => {
  const t = open('l7-proje');
  t.solve(0, 1);
  t.set('potentiometer', { position: 20 });
  t.run(0.8);
  t.ok(1);
  t.set('potentiometer', { position: 52 });
  t.run(0.8);
  t.ok(2);
  t.set('potentiometer', { position: 80 });
  t.run(0.8);
  t.ok(3);
});

// ------------------------------------------------------------------ sözlük

test('sözlük: kimlikler benzersiz, bağlantılar ve ders referansları geçerli', () => {
  const ids = new Set();
  const lessonIds = new Set(LESSONS.map((l) => l.id));
  for (const t of TERMS) {
    assert.ok(!ids.has(t.id), `tekrar: ${t.id}`);
    ids.add(t.id);
    assert.ok(t.tr && t.en && t.def, t.id);
    if (t.lesson) assert.ok(lessonIds.has(t.lesson), `${t.id} → ${t.lesson}`);
  }
  for (const t of TERMS) for (const s of t.see || []) assert.ok(ids.has(s), `${t.id} see ${s}`);
  for (const f of FORMULAS) assert.ok(lessonIds.has(f.lesson), `formül ${f.title} → ${f.lesson}`);
  assert.ok(TERMS.length >= 100);
});

test('sözlük: arama, ekli biçimler ve otomatik bağlantı', () => {
  assert.equal(findTerm('direnci').id, 'direnc');
  assert.equal(findTerm('Ohm yasası').id, 'ohm-yasasi');
  assert.equal(findTerm('pwm').id, 'pwm');
  assert.equal(searchTerms('kirchhoff')[0].id.startsWith('kirchhoff'), true);
  const seen = new Set();
  const html = autoLink('Bir <b>direncin</b> üzerindeki gerilim ve <code>direnç</code> akım; yine direnç.', seen);
  assert.match(html, /<a class="gl-term" data-term="direnc"[^>]*>direncin<\/a>/);
  assert.match(html, /<code>direnç<\/code>/, 'kod içine dokunulmamalı');
  assert.equal((html.match(/data-term="direnc"/g) || []).length, 1, 'terim bir kez bağlanmalı');
  assert.match(html, /data-term="gerilim"/);
  // tüm ders metinleri bozulmadan bağlanabilmeli
  for (const l of LESSONS) for (const b of l.theory || []) if (b.p) assert.ok(!/<a [^>]*<a /.test(autoLink(b.p)), l.id);
});
