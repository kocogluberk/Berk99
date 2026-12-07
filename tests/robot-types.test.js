import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, RobotWorld } from '../src/robot/world.js';
import { autoMap, advanceWithRobot, worldOpts, applyMotors, btSend } from '../src/robot/bind.js';
import { ROBOT_PROJECTS } from '../src/presets-robot.js';
import { Simulation } from '../src/sim/simulation.js';
import { SUMO, sumoDark, pushContact, newOpponent } from '../src/robot/sumo.js';
import { newBalance, stepBalance } from '../src/robot/balance.js';
import { MOTORS } from '../src/robot/physics.js';
import { armIK, armFK, ArmWorld } from '../src/robot/arm.js';

function run(name, secs, { stop = true, track, each } = {}) {
  const p = ROBOT_PROJECTS.find((x) => x.name.startsWith(name));
  assert.ok(p, name);
  const c = p.build();
  const sim = new Simulation(c);
  const map = autoMap(c);
  const w = createWorld(track || p.robot.track, worldOpts(map));
  if (!w.isArm) applyMotors(w, c, map);
  for (let k = 0; k < secs * 25 && !(stop && w.done()); k++) {
    each?.(k / 25, { sim, map, w });
    advanceWithRobot(sim, 1 / 25, w, c, map, { budgetMs: 1e9 });
  }
  const st = sim.states.get(c.components[0].id);
  assert.equal(st?.error ?? null, null, `${name}: ${st?.error?.message}`);
  return { w, sim, map, c };
}

test('sumo: ring zemini ve itişmede momentum korunur', () => {
  assert.equal(sumoDark(0, 0), true);
  assert.equal(sumoDark(SUMO.ring - 2, 0), false); // beyaz kenar
  assert.equal(sumoDark(SUMO.ring + 5, 0), true); // ring dışı yansımaz
  const R = { x: 0, z: 0, th: 0 };
  const s = { v: 0.5, vy: 0 };
  const o = newOpponent({ x: 15, z: 0, th: Math.PI });
  const p0 = SUMO.myMass * s.v * 100 + SUMO.oppMass * o.vx;
  const hit = pushContact(R, s, o, 9);
  assert.ok(hit && hit.j > 0);
  const p1 = SUMO.myMass * s.v * 100 + SUMO.oppMass * o.vx;
  assert.ok(Math.abs(p1 - p0) < 1e-9, `${p0} → ${p1}`);
  assert.ok(Math.abs(s.v * 100 - o.vx) < 1e-9, 'plastik çarpışma: ortak hız');
});

test('sumo projesi orta rakibi 2–0 yener, ring sensörleri kenarı görür', () => {
  const { w } = run('Mini sumo', 40);
  assert.ok(w.done(), JSON.stringify(w.stats.sumo));
  assert.equal(w.stats.sumo.losses, 0);
  const z = createWorld('sumo', { lines: 2 });
  z.robot.x = SUMO.ring - 10; // kenara bakarken ön sensörler beyazda
  assert.deepEqual(z.lineSensors(2), [false, false]);
});

test('denge robotu: kontrolsüz düşer, örnek PID kodu 30 s ayakta ve yerinde kalır', () => {
  const s = newBalance((3 * Math.PI) / 180);
  for (let i = 0; i < 4000 && !s.fallen; i++) stepBalance(s, 0.0005, 0, 0, MOTORS.ttmotor, MOTORS.ttmotor);
  assert.ok(s.fallen, 'motorsuz ters sarkaç devrilmeli');
  const { w } = run('Denge robotu', 31);
  assert.ok(w.done(), JSON.stringify(w.stats));
  assert.ok(Math.abs(w.robot.x) < 20, `kaydı: x=${w.robot.x}`);
});

test('robot kol: ters kinematik ileri kinematiği doğrular, kod küpleri kutulara taşır', () => {
  for (const p of [[16, 2, 5], [3, 8, -16], [12, 12, 0], [8, 4, 10]]) {
    const a = armIK(...p);
    assert.ok(a, `erişilemez ${p}`);
    armFK(a).tip.forEach((v, i) => assert.ok(Math.abs(v - p[i]) < 0.01, `${p} → ${armFK(a).tip}`));
  }
  assert.equal(armIK(40, 0, 0), null);
  const w = new ArmWorld();
  w.step(0.1, { ...armIK(16, 2.1, 5), grip: 90 });
  w.step(0.1, { grip: 25 });
  assert.equal(w.held?.id, 'red');
  w.step(0.1, { ...armIK(16, 12, 5), grip: 25 });
  assert.ok(w.cubes[0].y > 5, 'kaldırınca küp yükselir');
  w.step(0.1, { grip: 95 });
  for (let i = 0; i < 20; i++) w.step(0.02, {});
  assert.equal(w.cubes[0].y, 0, 'bırakınca masaya düşer');
  const r = run('Robot kol: ters', 20);
  assert.ok(r.w.done(), JSON.stringify(r.w.stats));
});

test('Bluetooth araba: F ileri sürer, S durdurur', () => {
  const { w } = run('Bluetooth kumandalı', 4, {
    stop: false,
    each: (t, { sim, map }) => {
      if (Math.abs(t - 0.4) < 0.01) assert.equal(btSend(sim, map, 'F'), true);
      if (Math.abs(t - 2) < 0.01) btSend(sim, map, 'S');
    },
  });
  assert.ok(w.robot.x > 30, `x=${w.robot.x}`);
  assert.ok(Math.abs(w.robot.v) < 2, 'durmalı');
});

test('PID çizgi izleyen S-virajı bitirir, enkoderli robot 1 m + 90° yapar', () => {
  const a = run('PID çizgi', 30);
  assert.ok(a.w.stats.goal, JSON.stringify(a.w.stats));
  const b = run('Enkoderle', 10, { stop: false });
  const R = b.w.robot;
  assert.ok(Math.abs(Math.hypot(R.x, R.z) - 100) < 6, `yol ${Math.hypot(R.x, R.z)}`);
  const deg = (R.th * 180) / Math.PI;
  assert.ok(Math.abs(deg - 90) < 12, `dönüş ${deg}°`);
});

test('tarayan radarlı robot 30 s çarpmadan dolaşır', () => {
  const { w } = run('Tarayan radarlı', 30, { stop: false });
  assert.equal(w.stats.collisions, 0, JSON.stringify(w.stats));
  assert.ok(w.stats.distance > 300);
  assert.ok(w instanceof RobotWorld);
});

test('çizgi labirenti: sol el kuralı projesi kavşak ve çıkmazlardan geçip bitişe varır', () => {
  const { w } = run('Çizgi labirenti', 120);
  assert.ok(w.done() && w.stats.goal, `bitişe varmadı (${w.stats.time.toFixed(1)} s)`);
  assert.ok(w.stats.goalTime < 60, `süre ${w.stats.goalTime}`);
});

test('çizgi labirenti iki tur: 1. turda yol kaydedilir ve sadeleşir, 2. tur kısa yoldan ve daha hızlı', () => {
  const { w, sim, c } = run('Çizgi labirenti: öğren', 150);
  const st = w.stats;
  const ser = sim.states.get(c.components.find((k) => k.type === 'uno').id)?.serial || '';
  assert.ok(st.run1 != null, `1. tur bitmedi (${st.time.toFixed(1)} s)\n${String(ser).slice(-400)}`);
  assert.ok(w.done() && st.goal, `2. tur bitmedi (${st.time.toFixed(1)} s)\n${String(ser).slice(-400)}`);
  assert.ok(st.run2 < st.run1 * 0.75, `2. tur ${st.run2.toFixed(1)} s, 1. tur ${st.run1.toFixed(1)} s`);
  assert.equal(w.raceTime(), st.run2);
  // 1. tur durmazsa robot başa taşınmaz: tek turluk kod bitişte durmaz
  const t = createWorld('linemaze2');
  assert.ok(t.onLine(t.track.goal.x + 5, t.track.goal.z), 'bitiş diski sensörde siyah');
});

test('robot kol renk ayıklama: besleme sırayla küp verir, sensör rengi okur, kod 6 küpü doğru kutulara koyar', () => {
  const w0 = createWorld('armsort');
  assert.equal(w0.cubes.length, 1);
  assert.deepEqual(w0.color(), [210, 40, 45], 'ilk küp kırmızı');
  w0.cubes[0].x = 0; // küp noktadan alındı
  for (let i = 0; i < 60; i++) w0.step(0.02, {});
  assert.equal(w0.cubes.length, 2, '1 s sonra sıradaki küp gelir');
  const { w } = run('Robot kol: renk', 60, { track: 'armsort' });
  assert.ok(w.stats.goal && w.stats.placed === 6 && w.stats.wrong === 0, JSON.stringify(w.stats));
  assert.ok(w.stats.goalTime < 30, `süre ${w.stats.goalTime}`);
});

test('çizgide engel: örnek kod kutunun etrafından dolaşıp turu çarpmadan bitirir, düz çizgi izleyen çarpar', () => {
  const { w } = run('Çizgide engel', 60, { track: 'lineblock' });
  assert.ok(w.done() && w.stats.laps === 1 && w.stats.collisions === 0, JSON.stringify(w.stats));
  assert.ok(w.stats.lapTimes[0] < 30, `tur ${w.stats.lapTimes[0]}`);
  const plain = run('Çizgi izleyen robot', 40, { track: 'lineblock' });
  assert.ok(!plain.w.done() && plain.w.stats.collisions > 0);
});

test('robot kol kule: örnek kod üç küpü doğru sırayla istifler, yanlış sıra sayılmaz', () => {
  const { w } = run('Robot kol: üç', 30, { track: 'armstack' });
  assert.ok(w.stats.goal && w.stats.placed === 3 && w.stats.wrong === 0, JSON.stringify(w.stats));
  assert.equal(w.stats.height, 9);
  assert.ok(w.stats.goalTime < 12, `süre ${w.stats.goalTime}`);
  // yeşil altta: kule sayılmaz
  const a = new ArmWorld('armstack');
  const [r, g, b] = ['red', 'green', 'blue'].map((id) => a.cubes.find((c) => c.id === id));
  Object.assign(g, { x: 6, z: 12, y: 0 });
  Object.assign(r, { x: 6, z: 12, y: 3 });
  Object.assign(b, { x: 6, z: 12, y: 6 });
  a.step(0.02, {});
  assert.equal(a.stats.placed, 0);
  assert.equal(a.stats.wrong, 3);
  assert.ok(!a.stats.goal);
});

test('koridor: iki yan sonarlı PD kodu çarpmadan ortadan gider, kötü kazanç (KP=5, KD=0) çarpar', () => {
  const { w } = run('Koridor ortası', 30, { track: 'corridor' });
  const st = w.stats;
  assert.ok(w.done() && st.goal && st.collisions === 0, JSON.stringify(st));
  assert.ok(st.goalTime < 14 && st.centerErr < 7, `süre ${st.goalTime}, sapma ${st.centerErr}`);
  // ortadayken iki yan sonar eşit okur
  const z = createWorld('corridor', { sonars: 3 });
  assert.ok(Math.abs(z.sonar(1) - z.sonar(2)) < 1.5, `${z.sonar(1)} / ${z.sonar(2)}`);
  const c = ROBOT_PROJECTS.find((x) => x.name.startsWith('Koridor ortası')).build();
  const u = c.components.find((k) => k.type === 'uno');
  u.props.code = u.props.code.replace('KP = 2.5, KD = 150.0', 'KP = 5.0, KD = 0.0');
  const sim = new Simulation(c);
  const map = autoMap(c);
  const b = createWorld('corridor', worldOpts(map));
  applyMotors(b, c, map);
  for (let k = 0; k < 20 * 25 && !b.done(); k++) advanceWithRobot(sim, 1 / 25, b, c, map, { budgetMs: 1e9 });
  assert.ok(!b.done() && b.stats.collisions > 0, 'kötü kazançla çarpmalı');
});

test('konvoy: PID kodu lideri 30 cm arayla çarpmadan izler, yalnız P geride kalır ve çarpar', () => {
  const { w } = run('Konvoy', 42, { track: 'convoy' });
  const f = w.stats.follow;
  assert.ok(w.done() && w.stats.collisions === 0, JSON.stringify(w.stats));
  assert.ok(f.rms < 10 && f.min > 12, `rms ${f.rms}, min ${f.min}`);
  // lider gerçekten durup kalkıyor: hız profili 0'a iniyor
  const z = createWorld('convoy', { sonars: 1 });
  let stopped = false, fast = false;
  for (let k = 0; k < 20 * 50; k++) {
    z.step(0.02, {});
    if (z.lead.v < 1 && z.stats.time > 5) stopped = true;
    if (z.lead.v > 35) fast = true;
  }
  assert.ok(stopped && fast, 'lider durmalı ve hızlanmalı');
  const c = ROBOT_PROJECTS.find((x) => x.name.startsWith('Konvoy')).build();
  const u = c.components.find((k) => k.type === 'uno');
  u.props.code = u.props.code.replace('KP = 5.0, KI = 3.0, KD = 2.0', 'KP = 5.0, KI = 0.0, KD = 0.0');
  const sim = new Simulation(c);
  const map = autoMap(c);
  const b = createWorld('convoy', worldOpts(map));
  applyMotors(b, c, map);
  for (let k = 0; k < 42 * 25 && !b.done(); k++) advanceWithRobot(sim, 1 / 25, b, c, map, { budgetMs: 1e9 });
  assert.ok(!b.done() && (b.stats.collisions > 0 || b.stats.follow.rms > 10), 'yalnız P başarısız olmalı');
});

test('odometri: enkoderle (CHANGE) üç noktadan geçip başlangıca 6 cm’den yakın durur, RISING + yanlış adım ıskalar', () => {
  const { w } = run('Odometri', 30, { track: 'odometry' });
  const st = w.stats;
  assert.ok(w.done() && st.checkpoints === 3 && st.collisions === 0, JSON.stringify(st));
  assert.ok(st.homeErr < 6, `eve uzaklık ${st.homeErr}`);
  const c = ROBOT_PROJECTS.find((x) => x.name.startsWith('Odometri')).build();
  const u = c.components.find((k) => k.type === 'uno');
  u.props.code = u.props.code.replaceAll('CHANGE', 'RISING');
  const sim = new Simulation(c);
  const map = autoMap(c);
  const b = createWorld('odometry', worldOpts(map));
  applyMotors(b, c, map);
  for (let k = 0; k < 25 * 25 && !b.done(); k++) advanceWithRobot(sim, 1 / 25, b, c, map, { budgetMs: 1e9 });
  assert.ok(!b.done() && b.stats.checkpoints < 3, 'yanlış ölçekle noktalar ıskalanmalı');
});

test('paralel park: yan sonarla dar boşluğu geçer, uygun boşluğa çarpmadan girip paralel durur; GEREKEN = 38 bulamaz', () => {
  const { w } = run('Paralel park', 20, { track: 'parking' });
  const st = w.stats;
  assert.ok(w.done() && st.parkIn && st.collisions === 0, JSON.stringify(st));
  assert.ok(st.parkAng < 6 && st.parkErr < 8, `açı ${st.parkAng}, merkez ${st.parkErr}`);
  const c = ROBOT_PROJECTS.find((x) => x.name.startsWith('Paralel park')).build();
  const u = c.components.find((k) => k.type === 'uno');
  u.props.code = u.props.code.replace('const float GEREKEN = 25;', 'const float GEREKEN = 38;');
  const sim = new Simulation(c);
  const map = autoMap(c);
  const b = createWorld('parking', worldOpts(map));
  applyMotors(b, c, map);
  for (let k = 0; k < 12 * 25; k++) advanceWithRobot(sim, 1 / 25, b, c, map, { budgetMs: 1e9 });
  assert.ok(!b.done() && !b.stats.parkIn && b.robot.x > 120, 'eşik büyükse robot boşluk bulmadan sona gitmeli');
});

test('jiroskop: MPU6050 getGyroZ/getAngleZ gövde dönüşünü izler; kaygan zeminde jiroskoplu kare kapanır, enkoderli açılır', () => {
  const { w } = run('Jiroskopla kare', 20, { track: 'gyrosquare' });
  const st = w.stats;
  assert.ok(w.done() && st.checkpoints === 3 && st.homeErr < 5, JSON.stringify(st));
  const c = ROBOT_PROJECTS.find((x) => x.name.startsWith('Jiroskopla kare')).build();
  const u = c.components.find((k) => k.type === 'uno');
  u.props.code = u.props.code.replace('const bool JIRO = true;', 'const bool JIRO = false;');
  const sim = new Simulation(c);
  const map = autoMap(c);
  const b = createWorld('gyrosquare', worldOpts(map));
  applyMotors(b, c, map);
  for (let k = 0; k < 18 * 25 && !b.done(); k++) advanceWithRobot(sim, 1 / 25, b, c, map, { budgetMs: 1e9 });
  assert.ok(!b.done() && b.stats.checkpoints < 3, 'enkoderle yön kaygan zeminde kaymalı');
});

test('ışığa giden robot: çapraz bağlı iki LDR sırayla yanan üç lambaya ulaşır, düz bağlı olan kaçar', () => {
  const w0 = createWorld('light', { ldrs: 2 });
  // lamba A robotun sağ önünde: sağ göz daha çok ışık görmeli
  w0.robot.x = 40;
  w0.robot.z = 20;
  w0.robot.th = 0;
  const [l, r] = w0.ldrLux(2);
  assert.ok(r > l && l > 20, `sol ${l} sağ ${r}`);
  w0.robot.x = -60;
  w0.robot.z = 60;
  w0.robot.th = Math.PI; // lambaya sırtını dönünce iki göz de ortam ışığına yakın
  const [lb, rb] = w0.ldrLux(2);
  assert.ok(lb < 40 && rb < 40, `arkada ${lb} ${rb}`);
  const { w } = run('Işığa giden robot', 20, { track: 'light' });
  assert.ok(w.done() && w.stats.checkpoints === 3 && w.stats.collisions === 0, JSON.stringify(w.stats));
  const c = ROBOT_PROJECTS.find((x) => x.name.startsWith('Işığa giden robot')).build();
  const u = c.components.find((k) => k.type === 'uno');
  u.props.code = u.props.code.replace('motorlar(BAZ + d, BAZ - d);', 'motorlar(BAZ - d, BAZ + d);');
  const sim = new Simulation(c);
  const map = autoMap(c);
  assert.equal(map.ldrs.length, 2);
  const b = createWorld('light', worldOpts(map));
  applyMotors(b, c, map);
  for (let k = 0; k < 20 * 25; k++) advanceWithRobot(sim, 1 / 25, b, c, map, { budgetMs: 1e9 });
  assert.equal(b.stats.checkpoints, 0, 'düz bağlı araç ışıktan kaçmalı');
});

test('robot süpürge: tamponla çarp-dön ve spiral odanın yarısından fazlasını süpürür, 180° dönen aynı şeritte kalır', () => {
  const w0 = createWorld('vacuum', { bumpers: 2 });
  assert.ok(w0.clean.total > 2000 && w0.clean.total < w0.clean.nx * w0.clean.nz, 'mobilya altı süpürülebilir sayılmamalı');
  const build = (code) => {
    const c = ROBOT_PROJECTS.find((x) => x.name.startsWith('Robot süpürge')).build();
    const u = c.components.find((k) => k.type === 'uno');
    if (code) u.props.code = code(u.props.code);
    const sim = new Simulation(c);
    const map = autoMap(c);
    const w = createWorld('vacuum', worldOpts(map));
    applyMotors(w, c, map);
    for (let k = 0; k < 90 * 25; k++) advanceWithRobot(sim, 1 / 25, w, c, map, { budgetMs: 1e9 });
    return w;
  };
  const w = build();
  assert.ok(w.stats.cleaned >= 0.55 && w.cleanedIn(w.track.table) > 0.5, `süpürülen ${w.stats.cleaned}`);
  const b = build((s) => s.replace('const int DONUS = 250;', 'const int DONUS = 700;').replace('const int RASTGELE = 150;', 'const int RASTGELE = 0;'));
  assert.ok(b.stats.cleaned < 0.4, `180° dönüşte süpürülen ${b.stats.cleaned}`);
});

test('tepede sabit hız: enkoder + PI rampada 30 cm/s’i tutar, sabit PWM yokuşta durur', () => {
  const { w } = run('Tepede sabit hız', 20, { track: 'hillspeed' });
  assert.ok(w.done() && w.stats.speedRms < 6.5 && w.stats.speedLog.min > 12, JSON.stringify({ rms: w.stats.speedRms, log: w.stats.speedLog }));
  const c = ROBOT_PROJECTS.find((x) => x.name.startsWith('Tepede sabit hız')).build();
  const u = c.components.find((k) => k.type === 'uno');
  u.props.code = u.props.code.replace('const float KP = 6.0, KI = 15.0;', 'const float KP = 0, KI = 0;');
  const sim = new Simulation(c);
  const map = autoMap(c);
  const b = createWorld('hillspeed', worldOpts(map));
  applyMotors(b, c, map);
  for (let k = 0; k < 15 * 25; k++) advanceWithRobot(sim, 1 / 25, b, c, map, { budgetMs: 1e9 });
  assert.ok(!b.stats.goal && b.robot.x < 0, `sabit PWM yokuşta durmalı (x ${b.robot.x.toFixed(0)})`);
});

test('sonar haritası: duvara bakan ışın uçta dolu, yolda boş hücre işaretler; tarayan robot alanı keşfeder', () => {
  const z = createWorld('free', { sonars: 1 });
  z.robot.x = 100;
  z.robot.th = 0; // sağ duvar x = 200
  for (let k = 0; k < 5; k++) {
    z.stats.time += 0.1;
    z.mapRay(0, 0, z.sonar(0));
  }
  const s = z.mapStats();
  assert.equal(s.occupied, 1);
  assert.equal(s.precision, 1);
  const M = z.occ;
  const cell = (x, zz) => M.lo[Math.floor((zz - M.z0) / M.cell) * M.nx + Math.floor((x - M.x0) / M.cell)];
  assert.ok(cell(150, 0) < -0.5, 'ışın yolu boş');
  assert.ok(cell(202, 0) > 1, 'duvar dolu (x = 200 yüzü)');
  z.reset();
  assert.equal(z.occ, null);
  const { w } = run('Tarayan radarlı', 30, { stop: false });
  const m = w.mapStats();
  assert.ok(m.known > 0.2 && m.occupied > 30 && m.precision > 0.45, JSON.stringify(m));
});
