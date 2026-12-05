// PCB tasarımı: ağ listesi, ayak izleri, yerleşim, otomatik yönlendirme, DRC, Gerber/Excellon, ZIP ve kalıcılık
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../src/projects.js';
import { Circuit } from '../src/circuit.js';
import { pcbNetlist } from '../src/pcb/netlist.js';
import { footprintOf } from '../src/pcb/footprints.js';
import { autoPlace, loadDesign, padsOf } from '../src/pcb/place.js';
import { autoRoute } from '../src/pcb/route.js';
import { runDrc } from '../src/pcb/drc.js';
import { gerberFiles, gerberZip } from '../src/pcb/gerber.js';
import { makeZip, readZip, crc32 } from '../src/pcb/zip.js';
import { pcbToJSON, cleanPcb } from '../src/pcb/store.js';
import { textStrokes } from '../src/pcb/font.js';

const build = (name) => {
  const p = PROJECTS.find((q) => q.name === name);
  assert.ok(p, name);
  return p.build();
};

function routed(name) {
  const c = build(name);
  const d = autoPlace(c);
  const r = autoRoute(d);
  d.tracks = r.tracks;
  d.vias = r.vias;
  return { c, d, r };
}

test('ağ listesi: 555 flaşörde GND ve pil + ağı adlandırılır, her ağda en az bir pin', () => {
  const nl = pcbNetlist(build('555 yanıp sönen LED'));
  const names = nl.nets.map((n) => n.name);
  assert.ok(names.includes('GND'), names.join(','));
  assert.ok(names.some((n) => n.startsWith('+')), names.join(','));
  assert.ok(nl.parts.some((p) => p.type === 'ne555'));
  // ağ adları benzersiz
  assert.equal(new Set(names).size, names.length);
  // 555'in 8 pininin tamamı bir ağa ya da boşa bağlı, toprak simgesi/breadboard karta girmez
  assert.ok(!nl.parts.some((p) => p.type === 'breadboard' || p.type === 'ground'));
});

test('ayak izi: DIP-8 2,54 mm adım, 7,62 mm sıra aralığı, 1. pin kare', () => {
  const fp = footprintOf({ id: 'u', type: 'ne555', props: {}, pos: { x: 0, z: 0 }, rot: 0 });
  assert.equal(fp.pads.length, 8);
  const p = fp.pads;
  assert.ok(Math.abs(Math.abs(p[1].x - p[0].x) - 2.54) < 0.01);
  assert.ok(Math.abs(Math.abs(p[0].y - p[7].y) - 7.62) < 0.01);
  assert.equal(p[0].shape, 'rect');
  assert.ok(p.slice(1).every((q) => q.shape === 'circle'));
  assert.ok(p.every((q) => q.drill < q.size));
  // pil gibi kart dışı parça konnektöre dönüşür
  assert.equal(footprintOf({ id: 'b', type: 'battery', props: {}, pos: { x: 0, z: 0 }, rot: 0 }).kind, 'conn');
});

for (const name of ['555 yanıp sönen LED', 'Gece lambası (LDR + LM358)', 'Koşan ışık (555 + CD4017)', 'Blink']) {
  test(`yönlendirme: ${name} %100 bağlanır ve DRC temiz`, () => {
    const { d, r } = routed(name);
    assert.equal(r.unrouted.length, 0, JSON.stringify(r.unrouted));
    assert.equal(r.stats.routed, r.stats.nets);
    const drc = runDrc(d);
    assert.deepEqual(
      drc.map((x) => x.msg),
      [],
    );
    // parçalar kart içinde
    for (const p of padsOf(d)) assert.ok(p.x > 0 && p.y > 0 && p.x < d.board.w && p.y < d.board.h);
  });
}

test('yönlendirme deterministik: aynı devre iki kez aynı sonucu verir', () => {
  const a = routed('Koşan ışık (555 + CD4017)');
  const b = routed('Koşan ışık (555 + CD4017)');
  assert.deepEqual(a.r.tracks, b.r.tracks);
  assert.deepEqual(a.r.vias, b.r.vias);
});

test('DRC: başka ağın pedi üzerinden geçen yol kısa devre, yakın geçen yol açıklık ihlali verir', () => {
  const { d } = routed('555 yanıp sönen LED');
  const pads = padsOf(d);
  const a = pads.find((p) => p.net === 'GND');
  const b = pads.find((p) => p.net && p.net !== 'GND');
  d.tracks.push({ net: 'GND', layer: 'F', w: 0.4, pts: [[a.x, a.y], [b.x, b.y]] });
  const drc = runDrc(d);
  assert.ok(drc.some((x) => x.type === 'short'), JSON.stringify(drc.slice(0, 3)));
  // yolları silince bağlanmamış ağlar raporlanır
  d.tracks = [];
  d.vias = [];
  assert.ok(runDrc(d).some((x) => x.type === 'unrouted'));
});

test('Gerber: başlık, açıklık tanımları, M02, kart içi koordinatlar; Excellon delik sayısı = ped + via', () => {
  const { d } = routed('Koşan ışık (555 + CD4017)');
  const files = gerberFiles(d, { name: 'Koşan ışık' });
  assert.equal(files.length, 7);
  assert.ok(files.every((f) => /^Kosan_isik-/.test(f.name)), files.map((f) => f.name).join(','));
  for (const f of files.filter((x) => !x.name.endsWith('.drl'))) {
    assert.match(f.data, /%FSLAX46Y46\*%/);
    assert.match(f.data, /%MOMM\*%/);
    assert.ok(f.data.trimEnd().endsWith('M02*'), f.name);
    const defined = new Set([...f.data.matchAll(/%ADD(\d+)/g)].map((m) => m[1]));
    const used = new Set([...f.data.matchAll(/^D(\d+)\*$/gm)].map((m) => m[1]));
    for (const u of used) assert.ok(defined.has(u), `${f.name}: D${u} tanımsız`);
    for (const m of f.data.matchAll(/X(-?\d+)Y(-?\d+)D0[123]/g)) {
      const x = Number(m[1]) / 1e6;
      const y = Number(m[2]) / 1e6;
      assert.ok(x >= -0.01 && y >= -0.01 && x <= d.board.w + 0.01 && y <= d.board.h + 0.01, `${f.name}: ${x},${y}`);
    }
  }
  const top = files.find((f) => f.name.endsWith('.gtl')).data;
  assert.ok((top.match(/D01\*/g) || []).length > 0, 'üst katmanda yol yok');
  const drl = files.find((f) => f.name.endsWith('.drl')).data;
  assert.match(drl, /^M48/);
  assert.match(drl, /M30\s*$/);
  const holes = (drl.match(/^X[\d.]+Y[\d.]+$/gm) || []).length;
  assert.equal(holes, padsOf(d).length + d.vias.length);
});

test('ZIP: Gerber paketi açılır, CRC doğru; ipek baskı yazısı çizgiye dönüşür', () => {
  const { d } = routed('555 yanıp sönen LED');
  const z = gerberZip(d, { name: '555' });
  const files = readZip(z);
  assert.equal(files.length, 7);
  assert.ok(files.some((f) => f.name.endsWith('.gko')));
  const small = makeZip([{ name: 'a.txt', data: 'merhaba' }]);
  assert.equal(new TextDecoder().decode(readZip(small)[0].data), 'merhaba');
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  small[40] ^= 0xff; // veriyi boz
  assert.throws(() => readZip(small), /CRC/);
  assert.ok(textStrokes('R1', 0, 0).length >= 3);
});

test('kalıcılık: circuit.pcb JSON gidiş-dönüş; devre değişince tasarım "eski" işaretlenir', () => {
  const { c, d } = routed('555 yanıp sönen LED');
  c.pcb = pcbToJSON(d);
  const c2 = Circuit.fromJSON(JSON.parse(JSON.stringify(c.toJSON())));
  assert.ok(c2.pcb);
  const d2 = loadDesign(c2, c2.pcb);
  assert.equal(d2.stale, false);
  assert.deepEqual(d2.tracks, d.tracks);
  assert.deepEqual(
    padsOf(d2).map((p) => [p.x, p.y]),
    padsOf(d).map((p) => [p.x, p.y]),
  );
  assert.deepEqual(runDrc(d2), []);
  // bir kabloyu sil → ağ listesi değişir
  c2.wires.pop();
  assert.equal(loadDesign(c2, c2.pcb).stale, true);
  // bozuk veri yok sayılır
  assert.equal(cleanPcb({ board: { w: 'x' } }), null);
  assert.equal(Circuit.fromJSON({ ...c.toJSON(), pcb: { board: { w: 1e9, h: 3 } } }).pcb, undefined);
});

test('tüm hazır projeler: hiçbirinde açıklık/kısa devre/kenar ihlali yok, en az %97’si tamamen yönlendirilir', () => {
  let full = 0;
  let n = 0;
  for (const p of PROJECTS) {
    if (typeof p.build !== 'function') continue;
    const d = autoPlace(p.build());
    const r = autoRoute(d);
    d.tracks = r.tracks;
    d.vias = r.vias;
    const bad = runDrc(d).filter((x) => x.type !== 'unrouted');
    assert.deepEqual(bad.map((x) => x.msg), [], p.name);
    n++;
    if (!r.unrouted.length) full++;
  }
  assert.ok(full / n >= 0.97, `${full}/${n}`);
});
