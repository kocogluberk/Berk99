// Arayüz iskeleti: çalışma alanı sınıfları, içindekiler takibi ve ortak simge seti
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { READING, workspaceClasses } from '../src/ui/workspace.js';
import { currentSection } from '../src/ui/toc.js';
import { ICON } from '../src/ui/icons.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

test('çalışma alanı: okuma sekmeleri geniş, tezgâh sekmeleri bölünmüş açılır', () => {
  assert.equal(workspaceClasses('handbook')['ws-read'], true);
  assert.equal(workspaceClasses('handbook')['ws-split'], false);
  // dersler sahneyle birlikte açılır, istenirse genişler
  assert.equal(workspaceClasses('lessons')['ws-split'], true);
  assert.equal(workspaceClasses('lessons', { full: { lessons: true } })['ws-read'], true);
  // tercih varsayılanı ezer; çekmece kapalıyken sahne hiç kapanmaz
  assert.equal(workspaceClasses('qbank', { full: { qbank: false } })['ws-split'], true);
  for (const tab of Object.keys(READING)) assert.equal(workspaceClasses(tab, { drawer: false })['ws-read'], false, tab);
  for (const tab of ['lib', 'presets', 'form', 'tools', 'install']) {
    const c = workspaceClasses(tab, { full: { [tab]: true } });
    assert.equal(c['ws-read'] || c['ws-split'], false, tab);
  }
  assert.equal(workspaceClasses('lib', { empty: true })['ws-empty'], true);
});

test('içindekiler: üst çizgiyi geçen son bölüm işaretlenir', () => {
  assert.equal(currentSection([200, 600, 900], 160), 0);
  assert.equal(currentSection([-400, 100, 500], 160), 1);
  assert.equal(currentSection([-900, -500, -20], 160), 2);
});

test('kodda ve index.html içinde kullanılan her simge ortak sette var', () => {
  const files = ['src/main.js', ...readdirSync(new URL('src/ui', root)).filter((f) => f.endsWith('.js') && f !== 'icons.js').map((f) => `src/ui/${f}`)];
  const out = new Set();
  for (const f of files) {
    const s = read(f);
    for (const m of s.matchAll(/\bICON\.([a-z]\w*)/g)) if (!ICON[m[1]]) out.add(`${f}: ${m[1]}`);
    for (const m of s.matchAll(/\bsetIcon\([^,()]+(?:\([^)]*\))?,\s*'(\w+)'/g)) if (!ICON[m[1]]) out.add(`${f}: ${m[1]}`);
  }
  for (const m of read('index.html').matchAll(/data-icon="([^"]+)"/g)) if (!ICON[m[1]]) out.add(`index.html: ${m[1]}`);
  assert.deepEqual([...out], []);
});

test('simge işareti metin olarak basılmaz (textContent, toast, title)', () => {
  const out = [];
  for (const f of ['src/main.js', ...readdirSync(new URL('src/ui', root)).map((x) => `src/ui/${x}`)].filter((x) => x.endsWith('.js')))
    read(f)
      .split('\n')
      .forEach((l, i) => {
        if (/(textContent|\.title)\s*=[^;]*\$\{ICON\.|toast\??\.?\([^;]*\$\{ICON\.|'[^'`]*\$\{ICON\.[^'`]*'\s*[;,)]/.test(l) && !/innerHTML/.test(l) && !/`/.test(l.split('${ICON')[0])) out.push(`${f}:${i + 1}`);
      });
  assert.deepEqual(out, []);
});

test('hidden özniteliği her zaman gizler', () => {
  assert.match(read('src/styles.css'), /^\[hidden\] \{ display: none !important; \}$/m);
});

test('kart dili yalnız tanımlı değerlerle karşılaştırılır (kod kartında main.py / main.ino)', async () => {
  const { BOARDS } = await import('../src/mcu/boards.js');
  const langs = new Set(Object.values(BOARDS).map((b) => b.lang));
  const out = [];
  for (const f of ['src/main.js', ...readdirSync(new URL('src/ui', root)).filter((x) => x.endsWith('.js')).map((x) => `src/ui/${x}`)])
    for (const m of read(f).matchAll(/\.lang\s*===?\s*'(\w+)'/g)) if (!langs.has(m[1]) && !['tr', 'en'].includes(m[1])) out.push(`${f}: ${m[1]}`);
  assert.deepEqual(out, []);
});

test('kart ızgarası: hb-grid kullanan her sekmenin ızgara kuralı var', () => {
  const css = read('src/styles.css');
  for (const [file, pane] of [['src/ui/handbook-panel.js', 'handbook'], ['src/ui/qbank-panel.js', 'qbank'], ['src/ui/repair-panel.js', 'repair']]) {
    assert.ok(read(file).includes('hb-grid'), file);
    assert.match(css, new RegExp(`#pane-${pane} \\.hb-grid \\{ display: grid`), pane);
  }
});
