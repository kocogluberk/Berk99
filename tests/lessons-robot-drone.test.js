// Seviye 20/21: ders adımlarının denetimleri, çözüm koduyla robot dünyasında / drone atölyesi durumunda geçmeli.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { createWorld } from '../src/robot/world.js';
import { autoMap, advanceWithRobot, worldOpts, applyMotors } from '../src/robot/bind.js';
import { PRESETS } from '../src/drone/catalog.js';
import { analyze } from '../src/drone/design.js';
import { runManeuver } from '../src/drone/tune.js';
import { MissionRun, MISSIONS } from '../src/drone/mission.js';

const L = (id) => LESSONS.find((l) => l.id === id);

/** Dersin devresini (isteğe bağlı kodla) robot dünyasında çalıştır; dünya globalThis.__robotWorld olur. */
function inWorld(lesson, code, secs, track = lesson.world.robot) {
  const c = lesson.setup();
  if (code) c.components.find((k) => k.type === 'uno').props.code = code;
  const sim = new Simulation(c);
  const map = autoMap(c);
  const w = createWorld(track, worldOpts(map));
  if (!w.isArm) applyMotors(w, c, map);
  globalThis.__robotWorld = w;
  for (let k = 0; k < secs * 25; k++) advanceWithRobot(sim, 1 / 25, w, c, map, { budgetMs: 1e9 });
  return { circuit: c, sim };
}
const doSteps = (l) => l.steps.map((s, i) => [s, i]).filter(([s]) => (s.kind || 'do') === 'do');
const codeStep = (l) => l.steps.find((s) => s.code);

test('20.x robot dersleri: çözüm koduyla tüm "yap" adımları geçer', () => {
  const plan = { 'l20-motor': 6, 'l20-enkoder': 10, 'l20-pid': 30, 'l20-kol': 25, 'l20-denge': 31, 'l20-sumo': 40, 'l20-labirent': 60, 'l20-engel': 30, 'l20-koridor': 20, 'l20-konvoy': 42, 'l20-odometri': 20, 'l20-park': 15, 'l20-jiro': 18, 'l20-isik': 15, 'l20-supurge': 89, 'l20-hiz': 16 };
  try {
    for (const [id, secs] of Object.entries(plan)) {
      const l = L(id);
      const x = inWorld(l, codeStep(l)?.solution, secs);
      for (const [s, i] of doSteps(l)) {
        // denge dersinin ilk adımı devrilmeyi ister: başlangıç koduyla ayrıca denenir
        if (id === 'l20-denge' && i === 0) continue;
        // engel dersinin ilk adımı çarpmayı ister: başlangıç koduyla ayrıca denenir
        if (id === 'l20-engel' && i === 0) continue;
        if ((id === 'l20-koridor' || id === 'l20-konvoy' || id === 'l20-odometri' || id === 'l20-park' || id === 'l20-jiro' || id === 'l20-isik' || id === 'l20-supurge' || id === 'l20-hiz') && i === 0) continue;
        assert.ok(s.check(x), `${id} adım ${i + 1}: ${s.text.slice(0, 60)}`);
      }
    }
    const eg = L('l20-engel');
    assert.ok(eg.steps[0].check(inWorld(eg, null, 30)), 'sonarsız çizgi izleyen kutuya çarpmalı');
    const ko = L('l20-koridor');
    assert.ok(ko.steps[0].check(inWorld(ko, null, 20)), 'kötü kazançla koridorda çarpmalı');
    const kv = L('l20-konvoy');
    assert.ok(kv.steps[0].check(inWorld(kv, null, 42)), 'yalnız P ile konvoy başarısız olmalı');
    const od = L('l20-odometri');
    assert.ok(od.steps[0].check(inWorld(od, null, 20)), 'RISING + 40 kenar adımıyla noktalar ıskalanmalı');
    const pk = L('l20-park');
    assert.ok(pk.steps[0].check(inWorld(pk, null, 15)), 'GEREKEN = 38 ile robot boşluk bulamamalı');
    const jr = L('l20-jiro');
    assert.ok(jr.steps[0].check(inWorld(jr, null, 18)), 'yalnız enkoderle kare açılmalı');
    const li = L('l20-isik');
    assert.ok(li.steps[0].check(inWorld(li, null, 15)), 'düz bağlı Braitenberg aracı ışıktan kaçmalı');
    const sp = L('l20-supurge');
    assert.ok(sp.steps[0].check(inWorld(sp, null, 62)), '180° dönen süpürge 60 s’de %40’tan az süpürmeli');
    const hz = L('l20-hiz');
    assert.ok(hz.steps[0].check(inWorld(hz, null, 10)), 'sabit PWM yokuşta durmalı');
    const d = L('l20-denge');
    assert.ok(d.steps[0].check(inWorld(d, null, 6)), 'kazançsız denge robotu devrilmeli');
    const p = L('l20-pid');
    const stub = inWorld(p, null, 8);
    assert.ok(!p.steps[2].check(stub), 'sıfır kazançla S-viraj bitmemeli');
  } finally {
    delete globalThis.__robotWorld;
  }
});

test('21.1–21.2 drone devre dersleri: itki standı ve ESC kalibrasyonu adımları', () => {
  const run = (c, secs, each) => {
    const sim = new Simulation(c);
    for (let k = 0; k < secs * 60; k++) {
      each?.(k / 60, c, sim);
      sim.advance(1 / 60);
    }
    return { circuit: c, sim };
  };
  const it = L('l21-itki');
  const c1 = it.setup();
  const pot = c1.components.find((k) => k.type === 'potentiometer');
  const x40 = run(c1, 4, (t) => (pot.props.position = t < 2 ? 0 : 45));
  assert.ok(it.steps[0].check(x40), 'pot %45 → motor dönmeli');
  const x100 = run(it.setup(), 5, (t, c) => (c.components.find((k) => k.type === 'potentiometer').props.position = t < 2 ? 0 : 100));
  assert.ok(it.steps[5].check(x100), 'tam gazda itki > 1200 g');
  const kv = L('l21-kv');
  const c2 = kv.setup();
  const btn = c2.components.find((k) => k.type === 'button');
  const x = run(c2, 9, (t) => {
    const ph = t - 5;
    btn.props.pressed = ph > 0 && ph % 0.8 < 0.15 && ph < 2.4;
  });
  assert.ok(kv.steps[0].check(x), 'ESC kalibre ve silahlı');
  assert.ok(kv.steps[2].check(x), 'gaz %30 ve motor dönüyor');
});

test('21.3–21.6 drone atölyesi dersleri: atölye durumundan adımlar', () => {
  const stats = (o) => (globalThis.__droneShop = { lessonStats: () => o });
  try {
    const fs5 = { ...PRESETS.fs5 };
    stats({ sel: fs5, design: analyze(fs5) });
    const t = L('l21-tasarim');
    assert.ok(t.steps[0].check({}));
    assert.ok(!t.steps[4].check({}), '5" freestyle 8 dk agresif uçamaz');
    stats({ sel: PRESETS.lr7, design: analyze(PRESETS.lr7) });
    assert.ok(t.steps[4].check({}), '7" uzun menzil görevi geçer');

    const p = L('l21-pid');
    const bad = runManeuver(fs5, 'rate', { roll: { p: 110, i: 80, d: 5, ff: 120 } });
    stats({ tune: { kind: 'rate', metrics: bad.metrics } });
    assert.ok(p.steps[0].check({}) && p.steps[3].check({}), 'kötü ayarda aşım > %30');
    assert.ok(!p.steps[4].check({}));
    const good = runManeuver(fs5, 'rate', null, { profile: 'dengeli' });
    stats({ tune: { kind: 'rate', metrics: good.metrics } });
    assert.ok(p.steps[4].check({}), `dengeli profil görevi geçer (%${good.metrics.overshoot.toFixed(1)})`);

    const m = L('l21-mod');
    stats({ flight: { maxAlt: 2.4, modeT: 12 } });
    assert.ok(m.steps[0].check({}) && m.steps[2].check({}));

    const g = L('l21-gorev');
    for (const [i, id] of [[0, 'halka'], [3, 'inis'], [4, 'teslimat']]) {
      const r = new MissionRun(fs5, id, MISSIONS[id].code);
      while (!r.result && r.t < 400) r.step(0.1);
      stats({ mission: { id, ...r.result } });
      assert.ok(g.steps[i].check({}), `${id}: ${r.result.text}`);
    }

    const e = L('l21-engel');
    for (const [i, id] of [[0, 'orman'], [3, 'kesif']]) {
      const f450 = { ...PRESETS.f450 };
      const r = new MissionRun(f450, id, MISSIONS[id].code);
      while (!r.result && r.t < 400) r.step(0.1);
      stats({ mission: { id, ...r.result } });
      assert.ok(e.steps[i].check({}), `${id}: ${r.result.text}`);
    }
    const pl = L('l21-platform');
    {
      const r = new MissionRun({ ...PRESETS.hex }, 'platform', MISSIONS.platform.code);
      while (!r.result && r.t < 400) r.step(0.1);
      stats({ mission: { id: 'platform', ...r.result } });
      assert.ok(pl.steps[0].check({}), r.result.text);
    }
    {
      const r = new MissionRun({ ...PRESETS.lr7 }, 'aski', MISSIONS.aski.code);
      while (!r.result && r.t < 400) r.step(0.1);
      stats({ mission: { id: 'aski', ...r.result } });
      assert.ok(L('l21-aski').steps[0].check({}), r.result.text);
    }
    {
      const r = new MissionRun({ ...PRESETS.fs5 }, 'yasak', MISSIONS.yasak.code);
      while (!r.result && r.t < 400) r.step(0.1);
      stats({ mission: { id: 'yasak', ...r.result } });
      assert.ok(L('l21-yasak').steps[0].check({}), r.result.text);
    }
    {
      const r = new MissionRun({ ...PRESETS.fs5 }, 'hat', MISSIONS.hat.code);
      while (!r.result && r.t < 400) r.step(0.1);
      stats({ mission: { id: 'hat', ...r.result } });
      assert.ok(L('l21-hat').steps[0].check({}), r.result.text);
    }
    {
      const r = new MissionRun({ ...PRESETS.fs5 }, 'kule', MISSIONS.kule.code);
      while (!r.result && r.t < 400) r.step(0.1);
      stats({ mission: { id: 'kule', ...r.result } });
      assert.ok(L('l21-kule').steps[0].check({}), r.result.text);
      const b = new MissionRun({ ...PRESETS.fs5 }, 'kule', MISSIONS.kule.code.replace(/ *bak\(TX, TY\);.*\n/, ''));
      while (!b.result && b.t < 400) b.step(0.1);
      assert.ok(!b.result.ok && b.result.stars === 0, `bak() olmadan geçmemeli: ${b.result.text}`);
    }
    {
      const r = new MissionRun({ ...PRESETS.fs5 }, 'cati', MISSIONS.cati.code);
      while (!r.result && r.t < 400) r.step(0.1);
      stats({ mission: { id: 'cati', ...r.result } });
      assert.ok(L('l21-cati').steps[0].check({}), r.result.text);
    }
    {
      const r = new MissionRun({ ...PRESETS.fs5 }, 'ikmal', MISSIONS.ikmal.code);
      while (!r.result && r.t < 400) r.step(0.1);
      stats({ mission: { id: 'ikmal', ...r.result } });
      assert.ok(L('l21-ikmal').steps[0].check({}), r.result.text);
      assert.ok(r.parcel?.landed && Math.hypot(r.drops[0].X, r.drops[0].Y - 30) < 3, 'paket hedefe yakın inmeli');
      // rüzgârı hesaba katmadan hedefin üstünden bırakan kod ıskalar
      const b = new MissionRun({ ...PRESETS.fs5 }, 'ikmal', MISSIONS.ikmal.code.replace('  git(bx, by, H);\n', '  git(TX, TY, H);\n'));
      while (!b.result && b.t < 400) b.step(0.1);
      assert.ok(!b.result.ok && b.result.score === 0, `rüzgârsız hesap ıskalamalı: ${b.result.text}`);
      // hedefin çevresinde alçalmak yasak
      const c = new MissionRun({ ...PRESETS.fs5 }, 'ikmal', MISSIONS.ikmal.code.replace('const float H = 14;', 'const float H = 8;'));
      while (!c.result && c.t < 400) c.step(0.1);
      assert.ok(!c.result.ok && /12 m/.test(c.result.text), c.result.text);
    }
    stats({ mission: { id: 'kesif', ok: true, stars: 1 } });
    assert.ok(!e.steps[3].check({}), 'tek yıldızlı keşif geçmemeli');
  } finally {
    delete globalThis.__droneShop;
  }
});
