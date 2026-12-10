// p6e proje partisi: Robotlar (robot dünyasında), Drone (itki standı) ve Telefon sensörleri.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS as P6E, META as P6E_META, EN } from '../src/presets-p6e.js';
import { PROJECTS, META, projectInfo } from '../src/projects.js';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { createWorld } from '../src/robot/world.js';
import { autoMap, advanceWithRobot, worldOpts, applyMotors, btSend } from '../src/robot/bind.js';

const GROUPS = ['Robotlar', 'Drone', 'Telefon sensörleri'];
const byName = (name) => {
  const p = P6E.find((q) => q.name === name);
  assert.ok(p, name);
  return p;
};

function setup(name) {
  const c = byName(name).build();
  const sim = new Simulation(c);
  const find = (type, i = 0) => c.components.filter((x) => x.type === type)[i];
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  const board = c.components.find((x) => getPart(x.type).board);
  const st = () => sim.states.get(board.id);
  const out = () => st().serial.join('');
  const noErr = () => assert.equal(st().error ?? null, null, st().error?.message);
  const I = (comp) => Math.abs(sim.result.comp.get(comp.id)?.I ?? 0);
  const ledOn = (led) => I(led) > 0.003;
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const noBurn = () => {
    for (const k of c.components) assert.ok(!k.props.burned && !k.props.blown, `${name}: ${k.label} yandı`);
  };
  return { c, sim, find, run, st, out, noErr, I, ledOn, set, noBurn };
}

/** Robot projesini kendi pistinde çalıştır (25 Hz kare, sensörler dünyadan). */
function robotRun(name, secs, { each } = {}) {
  const p = byName(name);
  const c = p.build();
  const sim = new Simulation(c);
  const map = autoMap(c);
  const w = createWorld(p.robot.track, worldOpts(map));
  applyMotors(w, c, map);
  let k = 0;
  for (; k < secs * 25 && !w.done(); k++) {
    each?.(k / 25, { sim, map, w });
    advanceWithRobot(sim, 1 / 25, w, c, map, { budgetMs: 1e9 });
  }
  const st = sim.states.get(c.components[0].id);
  assert.equal(st?.error ?? null, null, `${name}: ${st?.error?.message}`);
  for (const x of c.components) assert.ok(!x.props.burned && !x.props.blown, `${name}: ${x.label} yandı`);
  return { w, sim, map, c, out: st.serial.join(''), t: k / 25 };
}

test('p6e: her gruba 5 proje, adlar benzersiz, açıklama ve İngilizce var', () => {
  for (const g of GROUPS) assert.equal(P6E.filter((p) => p.group === g).length, 5, g);
  assert.equal(P6E.length, 15);
  const names = new Set(PROJECTS.map((p) => p.name));
  assert.equal(names.size, PROJECTS.length, 'proje adları benzersiz');
  const ids = new Set(LESSONS.map((l) => l.id));
  for (const p of P6E) {
    assert.ok(names.has(p.name), p.name);
    const m = P6E_META[p.name];
    assert.ok(m?.desc && [1, 2, 3].includes(m.lvl), `${p.name} META`);
    assert.equal(META[p.name], m);
    if (m.lesson) assert.ok(ids.has(m.lesson), `${p.name}: ders ${m.lesson}`);
    assert.ok(EN[p.name], `${p.name} EN ad`);
    assert.ok(EN[m.desc], `${p.name} EN açıklama`);
    assert.ok(projectInfo(p).total > 0, `${p.name} malzeme listesi`);
    if (p.group === 'Robotlar') assert.ok(p.robot?.track, `${p.name}: robot pisti`);
  }
});

test('p6e: hepsi 2 s masada hatasız çalışır, hiçbir parça yanmaz', () => {
  for (const p of P6E) {
    const x = setup(p.name);
    x.run(2);
    x.noErr();
    x.noBurn();
  }
});

// ---------------------------------------------------------------- Robotlar

test('robot: sekiz pistinde üç sensörle kesişimden düz geçip turu tamamlar', () => {
  const r = robotRun('Sekiz pisti: üç sensörle kesişimden düz geç', 60);
  assert.equal(r.map.lines.length, 3);
  assert.ok(r.w.done(), JSON.stringify(r.w.stats));
  assert.ok(r.w.stats.offLine < 1, `çizgi dışı ${r.w.stats.offLine}`);
  assert.match(r.out, /Kesisim: 2/);
});

test('robot: kesikli çizgide boşlukları hafızayla geçip tur atar', () => {
  const r = robotRun('Kesikli çizgi: boşlukta hafızayla devam', 60);
  assert.ok(r.w.done(), JSON.stringify(r.w.stats));
  const n = +[...r.out.matchAll(/Bosluk gecildi: (\d+)/g)].pop()?.[1];
  assert.ok(n >= 10, `boşluk sayısı ${n}`);
});

test('robot: rampada MPU6050 yokuşu görür ve turu tamamlar', () => {
  let maxPitch = 0;
  const r = robotRun('Rampada çizgi izleme: MPU6050 ile yokuş gazı', 60, {
    each: (t, { w }) => (maxPitch = Math.max(maxPitch, w.robot.pitch || 0)),
  });
  assert.ok(r.w.done(), JSON.stringify(r.w.stats));
  assert.ok(maxPitch > 0.1, `rampa eğimi ${maxPitch}`);
  const m = /Yokus: ([\d.]+) derece/.exec(r.out);
  assert.ok(m && +m[1] > 3, r.out.slice(0, 200));
  assert.match(r.out, /Duz zemin/);
});

test('robot: renk sensörü kırmızıda durur, yeşilde hızlanır, mavide korna çalar', () => {
  const r = robotRun('Renkli işaretler: dur, hızlan, korna çal', 60);
  assert.ok(r.w.done(), JSON.stringify(r.w.stats));
  for (const s of ['kirmizi: dur', 'yesil: hizlan', 'mavi: korna']) assert.ok(r.out.includes(s), `${s}: ${r.out}`);
  assert.equal(r.out.match(/kirmizi/g).length, 1, 'kırmızı işaret bir kez sayılır');
});

test('robot: Bluetooth ile ileri giden araba Sharp IR ile duvardan önce frenler', () => {
  const r = robotRun('Bluetooth araba + Sharp IR çarpışma freni', 12, {
    each: (t, { sim, map }) => t === 1 && btSend(sim, map, 'F'),
  });
  assert.equal(r.map.irs.length, 1);
  assert.match(r.out, /Fren! Engel 2\d cm/);
  assert.equal(r.w.stats.collisions, 0);
  assert.ok(r.w.robot.x > 120, `yol ${r.w.robot.x}`);
  assert.ok(Math.abs(r.w.robot.v) < 1, `durmadı: v=${r.w.robot.v}`);
  const d = r.w.irDistance();
  assert.ok(d > 10 && d < 26, `duvara ${d} cm`);
});

// ---------------------------------------------------------------- Drone

test('drone: LiPo 4S bölücüyle ölçülür, 3,3 V/hücrede alarm verir', () => {
  const x = setup('LiPo 4S gerilim izleme ve düşük pil alarmı');
  x.run(1.5);
  const v = +[...x.out().matchAll(/Pil: ([\d.]+) V/g)].pop()[1];
  assert.ok(Math.abs(v - 16.0) < 0.2, `ölçülen ${v}`);
  const [red, green] = [x.find('led', 0), x.find('led', 1)];
  assert.ok(x.ledOn(green) && !x.ledOn(red));
  x.set(x.find('lipo4s'), { voltage: 13.2 });
  x.run(1.5);
  assert.match(x.out(), /DUSUK/);
  assert.ok(x.ledOn(red) && !x.ledOn(green));
  x.noErr();
});

test('drone: itki taraması gazla artan itki ve ACS712 ile doğru akım ölçer', () => {
  const x = setup('Otomatik itki taraması: akım, güç ve g/W');
  const esc = x.find('esc');
  let escI = 0;
  for (let k = 0; k < 13.5 * 60; k++) {
    x.sim.advance(1 / 60);
    const s = x.st().serial.join('');
    if (!escI && /gaz:60/.test(s)) escI = x.sim.result.comp.get(esc.id).I;
  }
  x.noErr();
  x.noBurn();
  const rows = [...x.out().matchAll(/gaz:(\d+) itki_g:(-?\d+) akim_A:(-?[\d.]+)/g)].map((m) => m.slice(1).map(Number));
  assert.equal(rows.length, 7, x.out());
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i][1] > rows[i - 1][1], `itki artmalı: ${rows.map((r) => r[1])}`);
  const [, T60, A60] = rows[6];
  assert.ok(T60 > 600, `%60 itki ${T60}`);
  assert.ok(Math.abs(A60 - escI) < escI * 0.15 + 0.3, `ACS712 ${A60} A, gerçek ${escI} A`);
  assert.match(x.out(), /Tarama bitti/);
});

test('drone: arm anahtarı gaz yüksekken silahlanmaz, düşükken silahlanır, kapatınca motor durur', () => {
  const x = setup('Arm anahtarı ve gaz güvenliği');
  const [sw, pot, mot] = [x.find('toggle'), x.find('potentiometer'), x.find('bldc')];
  const led = x.find('led');
  const rpm = () => x.sim.states.get(mot.id).rpm || 0;
  x.run(1);
  x.set(pot, { position: 50 });
  x.set(sw, { toB: true });
  x.run(1);
  assert.match(x.out(), /Reddedildi/);
  assert.ok(rpm() < 100 && !x.ledOn(led), `rpm ${rpm()}`);
  x.set(sw, { toB: false });
  x.set(pot, { position: 0 });
  x.run(0.5);
  x.set(sw, { toB: true });
  x.run(0.5);
  assert.match(x.out(), /SILAHLI/);
  x.set(pot, { position: 40 });
  x.run(1);
  assert.ok(rpm() > 5000 && x.ledOn(led), `rpm ${rpm()}`);
  x.set(sw, { toB: false });
  x.run(1);
  assert.match(x.out(), /Disarm/);
  assert.ok(rpm() < 500, `durmadı: ${rpm()}`);
  x.noErr();
});

test('drone: gimbal gövde eğimini iki servoyla ters yönde dengeler', () => {
  const x = setup('İki eksenli kamera gimbali (MPU6050 + 2 servo)');
  x.run(1);
  x.set(x.find('mpu6050'), { tiltX: 20, tiltY: -15 });
  x.run(1.5);
  const a = (i) => x.sim.states.get(x.find('servo', i).id).angle;
  assert.ok(Math.abs(a(0) - 70) < 3, `yatış servosu ${a(0)}`);
  assert.ok(Math.abs(a(1) - 105) < 3, `yunuslama servosu ${a(1)}`);
  x.noErr();
});

test('drone: variometre 12 hPa basınç düşüşünü ~100 m irtifa olarak okur', () => {
  const x = setup('Barometrik altimetre ve variometre (BME280)');
  const bme = x.find('bme280');
  x.run(1);
  // 10 s'de 1013 → 1001 hPa: ~10 m/s tırmanış
  for (let i = 1; i <= 50; i++) {
    x.set(bme, { pressure: 1013 - (12 * i) / 50 });
    x.run(0.2);
  }
  const climbs = [...x.out().matchAll(/dikey hiz: (-?[\d.]+)/g)].map((m) => +m[1]);
  assert.ok(Math.max(...climbs) > 5, `tırmanma hızı ${Math.max(...climbs)}`);
  x.run(3);
  const h = +[...x.out().matchAll(/irtifa: (-?[\d.]+) m/g)].pop()[1];
  const expect = 44330 * (1 - Math.pow(1001 / 1013, 0.1903)); // ≈ 100,5 m
  assert.ok(Math.abs(h - expect) < expect * 0.05, `irtifa ${h}, beklenen ${expect.toFixed(1)}`);
  x.noErr();
});

// ---------------------------------------------------------------- Telefon sensörleri

test('telefon: LDR ışık seviyesine göre 0–5 LED yakar', () => {
  const x = setup('Işık seviyesi göstergesi (LDR + 5 LED)');
  const leds = [0, 1, 2, 3, 4].map((i) => x.find('led', i));
  const lit = () => leds.filter((l) => x.ledOn(l)).length;
  const ldr = x.find('ldr');
  for (const [lux, n] of [
    [300, 3],
    [5, 0],
    [1500, 5],
    [100, 2],
  ]) {
    x.set(ldr, { lux });
    x.run(0.6);
    assert.equal(lit(), n, `${lux} lx`);
  }
  const lx = +[...x.out().matchAll(/isik: ~(\d+) lx/g)].pop()[1];
  assert.ok(Math.abs(lx - 100) < 10, `hesaplanan ${lx} lx`);
  x.noErr();
});

test('telefon: joystick (telefon eğimi) yönündeki LED yanar', () => {
  const x = setup('Eğim joystick’i: 4 yön LED’i');
  const j = x.find('joystick');
  const led = (label) => x.c.components.find((k) => k.label === label);
  const on = () => ['Yukarı', 'Sağ', 'Aşağı', 'Sol'].filter((l) => x.ledOn(led(l)));
  x.run(0.5);
  assert.deepEqual(on(), []);
  x.set(j, { x: 100, y: 50 });
  x.run(0.3);
  assert.deepEqual(on(), ['Sağ']);
  x.set(j, { x: 50, y: 0 });
  x.run(0.3);
  assert.deepEqual(on(), ['Yukarı']);
  x.set(j, { x: 50, y: 50, pressed: true });
  x.run(0.3);
  assert.equal(on().length, 4);
  x.noErr();
});

test('telefon: dokunmatik lamba kısa dokunuşla açılır/kapanır, uzun basışla kısılır', () => {
  const x = setup('Dokunmatik lamba: kısa dokun aç, uzun bas karart');
  const [t, led] = [x.find('touch'), x.find('led')];
  const tap = (s) => {
    x.set(t, { touched: true });
    x.run(s);
    x.set(t, { touched: false });
    x.run(0.3);
  };
  x.run(0.5);
  assert.ok(!x.ledOn(led));
  tap(0.2);
  assert.ok(x.ledOn(led), 'kısa dokunuş: açık');
  const full = x.I(led);
  tap(1);
  assert.match(x.out(), /Parlaklik: %25/);
  assert.ok(x.I(led) > 0.0005 && x.I(led) < full * 0.5, `kısık ${x.I(led)} < ${full}`);
  tap(0.2);
  assert.ok(!x.ledOn(led), 'kısa dokunuş: kapalı');
  x.noErr();
});

test('telefon: ses yükseldikçe NeoPixel VU çubuğunda daha çok LED yanar', () => {
  const x = setup('Ses ölçer: mikrofonla NeoPixel VU çubuğu');
  const mic = x.find('soundsensor');
  const px = x.find('neopixel');
  const lit = () => (x.sim.states.get(px.id).colors || []).filter(([r, g, b]) => r + g + b > 0 && !(b > r && b > g)).length;
  x.run(1);
  assert.equal(lit(), 0, 'sessiz oda');
  x.set(mic, { db: 80 });
  x.run(0.5);
  const mid = lit();
  x.set(mic, { db: 108 });
  x.run(0.5);
  assert.ok(mid >= 3 && mid <= 6 && lit() === 8, `80 dB: ${mid}, 108 dB: ${lit()}`);
  const red = x.sim.states.get(px.id).colors[7];
  assert.ok(red[0] > red[1] && red[0] > red[2], 'son LED kırmızı');
  assert.match(x.out(), /Ses: ~10[5-9] dB/);
  x.noErr();
});

test('telefon: GPS eve 1 km kuzeyden uzaklığı ve güney yönünü hesaplar', () => {
  const x = setup('GPS ile eve uzaklık ve yön (haversine)');
  const g = x.find('neo6m');
  x.run(2.5);
  assert.match(x.out(), /Ev kaydedildi/);
  x.set(g, { lat: g.props.lat + 0.009 });
  x.run(2.5);
  const m = [...x.out().matchAll(/Eve: (\d+) m {2}yon: (\d+) ([KDGB]+)/g)].pop();
  assert.ok(m, x.out().slice(-200));
  const expect = (6371000 * 0.009 * Math.PI) / 180; // ≈ 1000,8 m
  assert.ok(Math.abs(+m[1] - expect) < 5, `${m[1]} m, beklenen ${expect.toFixed(1)}`);
  assert.ok(Math.abs(+m[2] - 180) <= 1, `kerteriz ${m[2]}`);
  assert.equal(m[3], 'G');
  x.noErr();
});
