// Kod rehberleri: her robot ve drone projesinde, her drone görevinde var; kod parçaları gerçekten kodda, deneyler uygulanabilir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { PROJECTS } from '../src/projects.js';
import { getPart } from '../src/parts/index.js';
import { MISSIONS } from '../src/drone/mission.js';
import { blocksHTML } from '../src/ui/blocks.js';
import { flowSVG, spanOf } from '../src/ui/guide-view.js';
import { parseC } from '../src/mcu/cparser.js';

const ONLY = process.env.GUIDE; // ör. GUIDE=g-gorev node --test tests/guides.test.js
const dir = new URL('../src/guides/', import.meta.url);
const files = readdirSync(dir).filter((f) => /^g-.*\.js$/.test(f));
const ALL = {};
const FILE = {};
for (const f of files) {
  const g = (await import(new URL(f, dir))).default;
  for (const k in g) {
    assert.ok(!ALL[k], `iki kez yazılmış: ${k}`);
    ALL[k] = g[k];
    FILE[k] = f.replace('.js', '');
  }
}
const code = {};
for (const p of PROJECTS)
  if (['Robotlar', 'Drone'].includes(p.group)) {
    const b = p.build().components.find((c) => getPart(c.type).board);
    code[p.name] = b?.props.code ?? '';
  }
for (const [k, m] of Object.entries(MISSIONS)) code[`mis:${k}`] = m.code;

const texts = (o) => (typeof o === 'string' ? [o] : Array.isArray(o) ? o.flatMap(texts) : o && typeof o === 'object' ? Object.values(o).flatMap(texts) : []);
const words = (o) => texts(o).join(' ').split(/\s+/).length;

test('kod rehberi: her robot ve drone projesinde ve görevinde var', { skip: !!ONLY }, () => {
  const miss = Object.keys(code).filter((k) => !ALL[k]);
  assert.deepEqual(miss, []);
  const extra = Object.keys(ALL).filter((k) => !(k in code));
  assert.deepEqual(extra, [], 'proje/görev adı tutmuyor');
});

test('kod rehberi: biçim, kod parçaları ve deneyler', () => {
  const bad = [];
  for (const [k, g] of Object.entries(ALL)) {
    if (ONLY && FILE[k] !== ONLY) continue;
    const src = code[k];
    const err = (m) => bad.push(`${k}: ${m}`);
    if (src === undefined) { err('proje/görev adı tutmuyor'); continue; }
    if (!(g.nasil?.length >= 4)) err('nasil en az 4 blok');
    if (!(g.akis?.length >= 4)) err('akis en az 4 satır');
    if (g.akis?.some((r) => !['bas', 'is', 'eger', 'don'].includes(r[0]) || !r[1] || (r[0] === 'eger' && !r[2]))) err('akis satır biçimi');
    if (g.akis?.[0]?.[0] !== 'bas') err('akis ["bas", …] ile başlar');
    const svg = flowSVG(g.akis || []);
    if (/NaN|undefined/.test(svg)) err('akış şeması bozuk');
    const html = blocksHTML(g.nasil || [], new Set(), 'x');
    if (/NaN|undefined|\[object/.test(html)) err('nasil bloğu bozuk');
    if (src) {
      if (!(g.kod?.length >= 4)) err('kod en az 4 bölüm');
      for (const s of g.kod || []) {
        const at = spanOf(src, s);
        if (!at) err(`kodda yok: ${s.at}`);
        else if (at.to - at.from + 1 > 22) err(`çok uzun parça: ${s.at}`);
        if (!s.t || !(s.d?.length > 40)) err(`açıklama kısa: ${s.at}`);
      }
      if (!(g.dene?.length >= 3)) err('dene en az 3 deney');
      for (const d of g.dene || []) {
        const n = src.split(d.find).length - 1;
        if (n !== 1) err(`"${d.find}" kodda ${n} kez geçiyor (1 olmalı)`);
        if (!d.t || !(d.d?.length > 30)) err(`deney açıklaması: ${d.t}`);
        if (!(d.olc?.length > 5)) err(`ölçülen sonuç yok: ${d.t}`);
        if (n === 1)
          try {
            parseC(src.replace(d.find, d.to));
          } catch (e) {
            err(`deney derlenmiyor (${d.t}): ${e.message}`);
          }
      }
    }
    if (!(g.ileri?.length >= 2)) err('ileri en az 2 madde');
    if (words({ a: g.nasil, k: g.kod?.map((q) => q.d), d: g.dene }) < 260) err(`anlatım kısa (${words({ a: g.nasil, k: g.kod?.map((q) => q.d), d: g.dene })} kelime, en az 260)`);
    for (const s of texts([g.nasil, g.kod?.map((q) => [q.t, q.d]), g.dene?.map((q) => [q.t, q.d, q.olc]), g.ileri])) {
      if (!s.trim()) err('boş metin');
      if (/\d\.\d+\s?(V|A|cm|m|s|ms|m\/s|cm\/s|Ω|mA|Hz|W|°)(?![\wğüşıöç])/.test(s)) err(`ondalık virgül: ${s.slice(0, 70)}`);
    }
  }
  assert.deepEqual(bad, []);
});
