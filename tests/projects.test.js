// Proje kataloğu: her projenin ayrıntısı var, yeni projeler hatasız çalışır, arama/filtre ve listeler doğru.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS, EXTRA_PROJECTS, META, projectInfo, filterProjects } from '../src/projects.js';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { pushRecentProject, upsertMine } from '../src/ui/projects-panel.js';

test('her projenin açıklaması, zorluğu ve geçerli ilgili dersi var', () => {
  const names = new Set();
  for (const p of PROJECTS) {
    assert.ok(!names.has(p.name), `yinelenen ad ${p.name}`);
    names.add(p.name);
    const m = META[p.name];
    assert.ok(m, `ayrıntı yok: ${p.name}`);
    assert.ok([1, 2, 3, 4].includes(m.lvl), `zorluk ${p.name}`);
    if (m.lvl === 4) assert.ok(p.group.startsWith("Üniversite") && m.report?.procedure?.length >= 5, `föy ${p.name}`);
    assert.ok(m.desc.length > 15, `açıklama ${p.name}`);
    if (m.lesson) assert.ok(LESSONS.some((l) => l.id === m.lesson), `ders ${m.lesson}`);
    const info = projectInfo(p);
    assert.ok(info.total > 0 && info.parts.length > 0, `malzeme listesi ${p.name}`);
  }
});

test('derslerden gelen yeni projeler hatasız kurulur ve çalışır', () => {
  for (const p of EXTRA_PROJECTS) {
    const c = p.build();
    const sim = new Simulation(c);
    for (let k = 0; k < 60; k++) sim.advance(1 / 60);
    for (const comp of c.components) {
      if (getPart(comp.type).board) assert.equal(sim.states.get(comp.id)?.error ?? null, null, `${p.name}: ${sim.states.get(comp.id)?.error?.message}`);
      assert.ok(!comp.props.burned && !comp.props.blown, `${p.name}: ${comp.label} yandı`);
    }
  }
});

test('arama ve filtreler', () => {
  const servo = filterProjects(PROJECTS, { q: 'SERVO' });
  assert.ok(servo.length >= 3 && servo.every((p) => /servo/i.test(p.name + projectInfo(p).parts.map((x) => x.name).join(' '))));
  const sensor = filterProjects(PROJECTS, { q: 'sensör' });
  assert.ok(sensor.length >= 3, 'Türkçe karakterli arama');
  assert.ok(filterProjects(PROJECTS, { lvl: 1 }).every((p) => projectInfo(p).meta.lvl === 1));
  assert.ok(filterProjects(PROJECTS, { board: 'none' }).every((p) => !projectInfo(p).board));
  const pi = filterProjects(PROJECTS, { board: 'Raspberry Pi' });
  assert.ok(pi.length >= 2 && pi.every((p) => projectInfo(p).board === 'Raspberry Pi'));
  assert.deepEqual(filterProjects(PROJECTS, { favs: new Set(['Blink']) }).map((p) => p.name), ['Blink']);
});

test('son açılanlar ve projelerim listeleri', () => {
  assert.deepEqual(pushRecentProject(['A', 'B', 'C'], 'B'), ['B', 'A', 'C']);
  assert.equal(pushRecentProject(['1', '2', '3', '4', '5', '6'], '7').length, 6);
  const l = upsertMine([{ name: 'X', v: 1 }, { name: 'Y' }], { name: 'X', v: 2 });
  assert.deepEqual(l.map((e) => e.name), ['X', 'Y']);
  assert.equal(l[0].v, 2);
});

test('hazır projelerde iki parça aynı adı taşımaz (malzeme listesi, şema ve PCB karışmasın)', () => {
  const bad = [];
  for (const p of PROJECTS) {
    if (!p.build) continue;
    const seen = new Set();
    for (const c of p.build().components) {
      if (c.label && seen.has(c.label)) bad.push(`${p.name}: ${c.label}`);
      seen.add(c.label);
    }
  }
  assert.deepEqual(bad, []);
});
