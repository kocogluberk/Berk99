// Mühendislik şeması (src/schematic): her hazır projede sembol/yazı çakışması yok, her ağ kabloyla, ağ
// etiketiyle ya da güç sembolüyle eksiksiz bağlı, kablolar yalnız dik kesişiyor, çıktı kararlı ve hızlı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../src/projects.js';
import { layoutSchematic, schematicNetlist } from '../src/schematic/layout.js';
import { renderSchematic, sheetFor } from '../src/schematic/render.js';
import { symbolsFor, shortTitle } from '../src/schematic/symbols.js';
import { getPart } from '../src/parts/index.js';

const rot = (x, y, r) => (r === 0 ? [x, y] : r === 1 ? [-y, x] : r === 2 ? [-x, -y] : [y, -x]);
const ROTD = { L: ['L', 'U', 'R', 'D'], U: ['U', 'R', 'D', 'L'], R: ['R', 'D', 'L', 'U'], D: ['D', 'L', 'U', 'R'] };
const worldBox = (it, b) => {
  const p = rot(b[0], b[1], it.r);
  const q = rot(b[2], b[3], it.r);
  return [Math.min(p[0], q[0]) + it.x, Math.min(p[1], q[1]) + it.y, Math.max(p[0], q[0]) + it.x, Math.max(p[1], q[1]) + it.y];
};
const ov = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const k = (x, y) => `${x},${y}`;

const projects = PROJECTS.filter((p) => p.build);
const built = projects.map((p) => {
  const c = p.build();
  c.name = p.name;
  return { name: p.name, c };
});

/** Ağın tüm uçları tek parça mı? (kablolar ızgara adımına açılır; aynı ağın etiketleri ve bayrakları birleşir) */
function checkConnectivity(m) {
  const parent = new Map();
  const find = (a) => {
    while (parent.get(a) !== a) {
      parent.set(a, parent.get(parent.get(a)));
      a = parent.get(a);
    }
    return a;
  };
  const add = (a) => !parent.has(a) && parent.set(a, a);
  const join = (a, b) => {
    add(a);
    add(b);
    parent.set(find(a), find(b));
  };
  const node = (net, x, y) => `${net}@${k(x, y)}`;
  // nokta başına ağ yönleri (kesişme denetimi için)
  const dirs = new Map();
  const mark = (x, y, net, d) => {
    const key = k(x, y);
    if (!dirs.has(key)) dirs.set(key, new Map());
    const m2 = dirs.get(key);
    if (!m2.has(net)) m2.set(net, new Set());
    m2.get(net).add(d);
  };
  for (const w of m.wires) {
    for (let i = 1; i < w.pts.length; i++) {
      let [x, y] = w.pts[i - 1];
      const [x2, y2] = w.pts[i];
      assert.ok(x === x2 || y === y2, `eğik kablo ${w.net}`);
      const dx = Math.sign(x2 - x);
      const dy = Math.sign(y2 - y);
      while (x !== x2 || y !== y2) {
        const nx = x + dx;
        const ny = y + dy;
        join(node(w.net, x, y), node(w.net, nx, ny));
        const d = dx > 0 ? 'R' : dx < 0 ? 'L' : dy > 0 ? 'D' : 'U';
        const od = { L: 'R', R: 'L', U: 'D', D: 'U' }[d];
        mark(x, y, w.net, d);
        mark(nx, ny, w.net, od);
        x = nx;
        y = ny;
      }
    }
  }
  const byNet = new Map();
  for (const l of m.labels) {
    if (byNet.has(`L${l.net}`)) join(node(l.net, l.x, l.y), byNet.get(`L${l.net}`));
    else byNet.set(`L${l.net}`, node(l.net, l.x, l.y)), add(node(l.net, l.x, l.y));
  }
  for (const f of m.flags) {
    if (byNet.has(`F${f.net}`)) join(node(f.net, f.x, f.y), byNet.get(`F${f.net}`));
    else byNet.set(`F${f.net}`, node(f.net, f.x, f.y)), add(node(f.net, f.x, f.y));
  }
  // uçlar
  const pins = new Map();
  for (const it of m.items) {
    for (const p of it.pins) {
      if (!p.net) continue;
      const [px, py] = rot(p.x, p.y, it.r);
      const n = node(p.net, px + it.x, py + it.y);
      add(n);
      if (!pins.has(p.net)) pins.set(p.net, []);
      pins.get(p.net).push([n, `${it.ref}.${p.num || p.name || p.t}`]);
    }
  }
  for (const [net, list] of pins) {
    if (list.length < 2) continue;
    const r0 = find(list[0][0]);
    for (const [n, who] of list) assert.equal(find(n), r0, `${net}: ${who} ağın geri kalanına bağlı değil`);
  }
  // farklı ağlar aynı noktada yalnız dik ve düz geçebilir (dönüş/uç yok)
  for (const [key, m2] of dirs) {
    if (m2.size < 2) continue;
    for (const [net, ds] of m2) {
      const straight = ds.size === 2 && ((ds.has('L') && ds.has('R')) || (ds.has('U') && ds.has('D')));
      assert.ok(straight, `${key}: ${[...m2.keys()].join(' / ')} ağları birleşiyor gibi görünüyor (${net})`);
    }
  }
}

test('her hazır projenin şeması: çakışma yok, ağlar eksiksiz, hızlı', () => {
  assert.ok(built.length > 100);
  const slow = [];
  for (const { name, c } of built) {
    // İşlemci süresi: testler yan yana koşarken geçen süre makinenin yüküne göre değişir.
    const cpu = (f) => {
      const u = process.cpuUsage();
      f();
      const d = process.cpuUsage(u);
      return (d.user + d.system) / 1000;
    };
    let m;
    if (cpu(() => (m = layoutSchematic(c))) > 1500 && cpu(() => layoutSchematic(c)) > 1500) slow.push(name);
    assert.ok(m.items.length > 0, name);
    const bodies = m.items.map((it) => worldBox(it, it.sym.body || it.sym.box));
    for (let i = 0; i < bodies.length; i++)
      for (let j = i + 1; j < bodies.length; j++) assert.ok(ov(bodies[i], bodies[j]) < 0.05, `${name}: ${m.items[i].ref} ile ${m.items[j].ref} üst üste`);
    const tx = m.texts.filter((t) => t.kind !== 'pin');
    for (let i = 0; i < tx.length; i++) {
      for (let j = i + 1; j < tx.length; j++) assert.ok(ov(tx[i].box, tx[j].box) < 0.1, `${name}: "${tx[i].str}" ile "${tx[j].str}" çakışıyor`);
      for (let b = 0; b < bodies.length; b++) assert.ok(ov(tx[i].box, bodies[b]) < 0.3, `${name}: "${tx[i].str}" ${m.items[b].ref} sembolünün üstünde`);
    }
    for (let i = 0; i < m.labels.length; i++) for (let j = i + 1; j < m.labels.length; j++) assert.ok(ov(m.labels[i].box, m.labels[j].box) < 0.05, `${name}: ağ etiketleri çakışıyor (${m.labels[i].net}, ${m.labels[j].net})`);
    try {
      checkConnectivity(m);
    } catch (e) {
      e.message = `${name}: ${e.message}`;
      throw e;
    }
  }
  assert.deepEqual(slow, [], 'yavaş yerleşim');
});

test('şema kararlı: aynı devre iki kez aynı çizimi verir', () => {
  for (const { c } of built.filter((_, i) => i % 9 === 0)) {
    const a = layoutSchematic(c);
    const b = layoutSchematic(c);
    assert.deepEqual(
      a.wires.map((w) => w.pts),
      b.wires.map((w) => w.pts),
    );
    assert.deepEqual(
      a.items.map((i) => [i.x, i.y, i.r]),
      b.items.map((i) => [i.x, i.y, i.r]),
    );
  }
});

test('SVG çıktısı: antet, çerçeve, IEC/ANSI, geçerli sayılar', () => {
  for (const name of ['74HC595 ile 8 LED', 'Gece lambası (LDR + LM358)', 'Ayarlı güç kaynağı (LM317)']) {
    const { c } = built.find((b) => b.name === name);
    for (const std of ['iec', 'ansi']) {
      const m = layoutSchematic(c, { std });
      const s = sheetFor(m, { title: name, date: '01.01.2026' });
      assert.ok(['A4', 'A3', 'A2', 'A1'].includes(s.name));
      const svg = renderSchematic(m, { sheet: s, voltages: true });
      assert.ok(!/NaN|undefined/.test(svg), `${name} ${std}`);
      assert.ok(svg.includes(name) && svg.includes(std === 'ansi' ? 'ANSI/IEEE 315' : 'IEC 60617'));
      assert.ok(svg.includes('class="s-frame"') && svg.includes('s-titleblock'));
      assert.ok((svg.match(/data-tag=/g) || []).length > 0, 'gerilim etiketi yeri');
    }
  }
});

test('semboller: çok birimli entegreler, uç numaraları, parça kodları', () => {
  const { c } = built.find((b) => b.name === 'Gece lambası (LDR + LM358)');
  const m = layoutSchematic(c);
  const refs = m.items.map((i) => i.ref);
  assert.ok(refs.some((r) => /^U\d+A$/.test(r)), 'op-amp A birimi');
  assert.ok(refs.some((r) => /^U\d+C$/.test(r)), 'ayrı besleme birimi');
  const u = m.items.find((i) => /^U\d+A$/.test(i.ref));
  assert.ok(u.pins.every((p) => /^\d+$/.test(p.num)), 'op-amp uç numaraları');
  assert.equal(shortTitle(getPart('hc595')), '74HC595');
  assert.equal(shortTitle(getPart('lm317')), 'LM317');
  // dirençte IEC dikdörtgen, ANSI zikzak
  const r = c.components.find((x) => x.type === 'resistor');
  const terms = c.terminalsOf(r);
  const iec = symbolsFor(r, terms, 'iec')[0].sym.lines.join(' ');
  const ansi = symbolsFor(r, terms, 'ansi')[0].sym.lines.join(' ');
  assert.notEqual(iec, ansi);
});

test('kart uçları karşı parçanın sırasına dizilir; 74HC595 hattı kabloyla çizilir', () => {
  const { c } = built.find((b) => b.name === '74HC595 ile 8 LED');
  const m = layoutSchematic(c);
  assert.equal(m.labels.length, 0, m.labels.map((l) => l.net).join(','));
  const nl = schematicNetlist(c);
  assert.ok(nl.nets.some((n) => n.name === 'D2'), 'kart ucuna bağlı ağ adı');
});
