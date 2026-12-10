// p6d proje partisi: Modüller, Modüller 2, IoT ve güç, Yeni parçalarla (beşer proje)
import './helpers/canvas-stub.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS as P6D, META as META6, EN as EN6 } from '../src/presets-p6d.js';
import { PROJECTS, META, projectInfo } from '../src/projects.js';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { panelPublish } from '../src/mcu/wifi.js';

const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≉ ${b} (±${tol})`);

function setup(name) {
  const p = P6D.find((q) => q.name === name);
  assert.ok(p, name);
  const c = p.build();
  const sim = new Simulation(c);
  const find = (type, i = 0) => c.components.filter((x) => x.type === type)[i];
  const run = (s, dt = 1 / 60) => {
    for (let k = 0; k < Math.round(s / dt); k++) sim.advance(dt);
  };
  const boards = c.components.filter((x) => getPart(x.type).board);
  const st = (b = boards[0]) => sim.states.get(b.id);
  const out = (b = boards[0]) => {
    assert.equal(st(b).error, null, st(b).error && `${st(b).error.message} (satır ${st(b).error.line})`);
    return st(b).serial.join('');
  };
  const R = (comp) => sim.result.comp.get(comp.id) || {};
  const I = (comp) => Math.abs(R(comp).I ?? 0);
  const ledOn = (led) => I(led) > 0.003;
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  return { c, sim, find, run, boards, st, out, R, I, ledOn, set };
}

/** Tüm parçalar sağlam mı */
function intact(x) {
  for (const comp of x.c.components) assert.ok(!comp.props.burned && !comp.props.blown, `${comp.type} yandı`);
}

const GROUPS = ['Modüller', 'Modüller 2', 'IoT ve güç', 'Yeni parçalarla'];

test('p6d: her gruba 5 proje; katalogda, açıklamalı, İngilizcesi var, adlar benzersiz', () => {
  assert.equal(P6D.length, 20);
  for (const g of GROUPS) assert.equal(P6D.filter((p) => p.group === g).length, 5, g);
  const names = new Set(PROJECTS.map((p) => p.name));
  assert.equal(names.size, PROJECTS.length, 'proje adları benzersiz');
  const lessonIds = new Set(LESSONS.map((l) => l.id));
  for (const p of P6D) {
    assert.ok(names.has(p.name), `${p.name} katalogda`);
    const m = META6[p.name];
    assert.ok(m?.desc && META[p.name]?.desc, `${p.name} açıklaması`);
    assert.ok([1, 2, 3].includes(m.lvl), `${p.name} seviye`);
    if (m.lesson) assert.ok(lessonIds.has(m.lesson), `${p.name}: ders ${m.lesson} yok`);
    assert.ok(EN6[p.name], `${p.name} İngilizce ad`);
    assert.ok(EN6[m.desc], `${p.name} İngilizce açıklama`);
    assert.ok(projectInfo(p).total > 0, `${p.name} malzeme listesi`);
  }
});

test('p6d: hepsi 2 sn hatasız çalışır, hiçbir parça yanmaz', () => {
  for (const p of P6D) {
    const x = setup(p.name);
    x.run(2);
    for (const b of x.boards) x.out(b);
    intact(x);
  }
});

// ---------------------------------------------------------------- Modüller

test('BME280 + LCD: sıcaklık, nem, basınç ve yükseklik LCD’de', () => {
  const x = setup('BME280 hava istasyonu (LCD)');
  x.run(2);
  assert.match(x.out(), /T=21\.5 H=55 P=1005\.0 h=69/);
  const rows = x.R(x.find('lcd')).rows;
  assert.match(rows[0], /^21\.5 C {2}%55/);
  assert.match(rows[1], /^1005 hPa 69 m/);
  // basınç düşünce yükseklik artar
  x.set(x.find('bme280'), { pressure: 900 });
  x.run(1.2);
  assert.match(x.R(x.find('lcd')).rows[1], /^900 hPa 989 m/); // 44330·(1 − (900/1013,25)^0,1903) ≈ 988,6 m
});

test('A4988 + NEMA17: 200 tam adım = 360°, sonra geri döner', () => {
  const x = setup('NEMA17 step motor (A4988 + AccelStepper)');
  let max = 0;
  for (let k = 0; k < 72; k++) {
    x.sim.advance(1 / 60);
    max = Math.max(max, Math.abs(x.R(x.find('nema17')).angle));
  }
  assert.match(x.out(), /Konum: 200/);
  near(max, 360, 0.5, 'en büyük açı');
  assert.equal(x.R(x.find('a4988')).active, true);
  x.run(2);
  assert.match(x.out(), /Konum: 200\s*Konum: 0/);
});

test('AS5600 → servo: 120° mıknatıs → servo 60°', () => {
  const x = setup('Manyetik düğmeyle servo (AS5600)');
  x.run(2);
  assert.match(x.out(), /Aci: 120\.0 {2}Servo: 60/);
  near(x.R(x.find('servo')).angle, 60, 1, 'servo');
  x.set(x.find('as5600'), { angle: 300 });
  x.run(1);
  near(x.R(x.find('servo')).angle, 150, 1, 'servo');
});

test('DFPlayer: açılışta 1. parça çalar, BUSY LED yanar; buton sonraki parçaya geçer', () => {
  const x = setup('MP3 çalar (DFPlayer Mini)');
  x.run(2);
  const mp = x.find('dfplayer');
  assert.equal(x.R(mp).playing, true);
  assert.equal(x.R(mp).track, 1);
  assert.ok(x.R(x.find('speaker')).sounding, 'hoparlör ses vermeli');
  assert.ok(x.ledOn(x.find('led')), 'BUSY LED');
  x.set(x.find('button'), { pressed: true });
  x.run(0.2);
  x.set(x.find('button'), { pressed: false });
  x.run(0.5);
  assert.equal(x.R(mp).track, 2);
  assert.match(x.out(), /Caliyor: 1\s*Caliyor: 2/);
});

test('ST7735 + SHT31: sıcaklık ve nem renkli ekranda; sıcakta kırmızı yazı', () => {
  const x = setup('Renkli TFT termometre (ST7735 + SHT31)');
  x.run(2);
  const ops = () => x.R(x.find('st7735')).ops;
  const t = () => ops().find((o) => o.op === 'text' && /C$/.test(o.s));
  assert.equal(t().s, '23.4 C');
  assert.equal(t().fg, '#00ff00');
  assert.ok(ops().some((o) => o.op === 'text' && o.s === 'Nem %48'));
  x.set(x.find('sht31'), { temp: 34 });
  x.run(1.2);
  assert.equal(t().s, '34.0 C');
  assert.equal(t().fg, '#ff0000');
});

// ---------------------------------------------------------------- Modüller 2

test('MAX30102 + SH1106: nabız 72 BPM ölçülür ve OLED’de görünür', () => {
  const x = setup('Nabız ölçer (MAX30102 + SH1106)');
  x.run(3);
  const bpm = x.out().match(/BPM: (\d+)/g).map((s) => Number(s.slice(5)));
  near(bpm.at(-1), 72, 3, 'BPM');
  assert.ok(x.R(x.find('sh1106')).ops.some((o) => o.op === 'text' && /BPM/.test(o.s)));
});

test('Nokia 5110 + AHT20: sıcaklık, nem ve çubuk ekranda', () => {
  const x = setup('Nokia 5110 nem göstergesi (AHT20)');
  x.run(2);
  const ops = x.R(x.find('nokia5110')).ops;
  assert.ok(ops.some((o) => o.op === 'text' && o.s === '26.2 C'));
  assert.ok(ops.some((o) => o.op === 'text' && o.s === 'Nem %41'));
  assert.ok(ops.some((o) => o.op === 'frect'));
});

test('N20 + DRV8833: ölçülen devir motorun gerçek devrine yakın (≈ 150 dev/dk)', () => {
  const x = setup('Enkoderli motor devir ölçer (N20 + DRV8833)');
  x.run(2);
  const rpm = x.R(x.find('n20enc')).rpm;
  near(rpm, 150, 10, 'motor');
  const meas = Number(x.out().match(/Devir: (\d+)/g).at(-1).slice(7));
  near(meas, rpm, rpm * 0.1, 'ölçülen');
});

test('APDS-9960: sola hareket sol LED’i, sağa hareket sağ LED’i yakar', () => {
  const x = setup('El hareketiyle LED (APDS-9960)');
  x.run(2);
  const [l, m, r] = [0, 1, 2].map((i) => x.find('led', i));
  assert.ok(x.ledOn(l) && !x.ledOn(m) && !x.ledOn(r));
  x.set(x.find('apds9960'), { gesture: 'right' });
  x.run(0.5);
  assert.ok(!x.ledOn(l) && x.ledOn(r));
  assert.match(x.out(), /Sol\s*Sag/);
});

test('MQ-3: temiz havada yeşil, 1,5 mg/L’de kırmızı LED ve buzzer', () => {
  const x = setup('Alkol buharı göstergesi (MQ-3)');
  x.run(2);
  const [g, y, r] = [0, 1, 2].map((i) => x.find('led', i));
  assert.ok(x.ledOn(g) && !x.ledOn(y) && !x.ledOn(r));
  assert.match(x.out(), /TEMIZ/);
  x.set(x.find('mq3'), { alcohol: 0.6 });
  x.run(0.6);
  assert.ok(!x.ledOn(g) && x.ledOn(y) && !x.ledOn(r), 'az');
  x.set(x.find('mq3'), { alcohol: 1.5 });
  x.run(0.6);
  assert.ok(!x.ledOn(g) && !x.ledOn(y) && x.ledOn(r), 'çok');
  assert.ok(x.R(x.find('buzzer')).sounding, 'buzzer');
});

// ---------------------------------------------------------------- IoT ve güç

test('ESP32 MQTT: BME280 ölçümü yayınlanır, ev/led mesajı LED’i yakar', () => {
  const x = setup('ESP32 MQTT hava istasyonu (BME280)');
  x.run(4);
  assert.match(x.out(), /IP: \d+\.\d+\.\d+\.\d+/);
  assert.match(x.out(), /Yayin: 24\.3 C, %52/);
  const log = x.sim.wifi.broker.log;
  assert.ok(log.some((m) => m.topic === 'ev/sicaklik' && m.payload === '24.3' && m.from === 'hava-istasyonu'));
  assert.ok(log.some((m) => m.topic === 'ev/nem' && m.payload === '52'));
  const led = x.find('led');
  assert.ok(!x.ledOn(led));
  panelPublish(x.sim, 'ev/led', 'ac');
  x.run(0.3);
  assert.ok(x.ledOn(led), 'LED yanmalı');
});

test('LoRa: 1,5 km’den paket gelir, RSSI yazılır, değer 500’ü aşınca alıcı LED’i yanar', () => {
  const x = setup('LoRa ile uzak sensör (Ra-02)');
  x.run(2);
  const [, rx] = x.boards;
  assert.match(x.out(rx), /#0 seviye=\d+ {2}RSSI -\d+/);
  assert.ok(x.ledOn(x.find('led')));
  x.set(x.find('potentiometer'), { position: 20 });
  x.run(2.2);
  assert.ok(!x.ledOn(x.find('led')), 'düşük değerde LED sönmeli');
});

test('RS-485: buton uzak röleyi açar, ikinci basış kapatır', () => {
  const x = setup('RS-485 ile uzak röle (MAX485)');
  const [, sl] = x.boards;
  const lamp = x.find('lamp');
  const press = () => {
    x.set(x.find('button'), { pressed: true });
    x.run(0.2);
    x.set(x.find('button'), { pressed: false });
    x.run(0.8);
  };
  x.run(0.5);
  assert.ok(x.I(lamp) < 0.01);
  press();
  assert.match(x.out(sl), /Komut: ROLE AC/);
  near(x.I(lamp), 0.25, 0.03, 'lamba akımı');
  press();
  assert.match(x.out(sl), /Komut: ROLE KAPA/);
  assert.ok(x.I(lamp) < 0.01);
});

test('CN3791: panel ≈ 9 V MPPT noktasında, hücreye ≈ 1,1 A şarj', () => {
  const x = setup('Güneş paneliyle MPPT şarj (CN3791)');
  x.run(2);
  const r = x.R(x.find('cn3791'));
  assert.equal(r.mode, 'mppt');
  near(x.R(x.find('voltmeter')).V, 9, 0.2, 'panel');
  near(x.I(x.find('ammeter')), 1.1, 0.1, 'şarj akımı');
  x.set(x.find('solar'), { irradiance: 300 });
  x.run(0.5);
  assert.ok(x.I(x.find('ammeter')) < 0.5, 'az ışıkta akım düşer');
});

test('BMS + XL6009: 7,4 V paket 12 V’a yükseltilir, fan döner; hücre boşalınca BMS keser', () => {
  const x = setup('2S Li-ion paket + BMS + 12 V yükseltici');
  x.run(2);
  assert.equal(x.R(x.find('bms')).state, 'ok');
  assert.equal(x.R(x.find('panelvolt')).text, '12.0');
  assert.ok(x.R(x.find('fan')).speed > 0.9);
  x.set(x.find('battery', 1), { voltage: 2.6 });
  x.run(0.5);
  assert.equal(x.R(x.find('bms')).state, 'uvp');
  assert.ok(x.R(x.find('fan')).speed < 0.1, 'fan durmalı');
});

// ---------------------------------------------------------------- Yeni parçalarla

test('Kontaktör: start mühürlenir, acil stop bırakır', () => {
  const x = setup('Kontaktörle motor yol verme (start/stop + termik)');
  const k = x.find('contactor');
  const on = () => x.st(k)?.on;
  const lamp = x.find('e27bulb');
  x.run(0.3, 0.002);
  assert.ok(!on());
  x.set(x.find('button'), { pressed: true });
  x.run(0.1, 0.002);
  x.set(x.find('button'), { pressed: false });
  x.run(0.3, 0.002);
  assert.ok(on(), 'start bırakılınca da çekili kalmalı (mühürleme)');
  assert.ok(x.R(lamp).vrms > 200, `yük gerilimi ${x.R(lamp).vrms}`);
  x.set(x.find('estop'), { pressed: true });
  x.run(0.2, 0.002);
  assert.ok(!on(), 'acil stop bırakmalı');
  x.set(x.find('estop'), { pressed: false });
  x.run(0.2, 0.002);
  assert.ok(!on(), 'stop bırakılınca kendiliğinden çekmemeli');
});

test('RCD: kaçak butonu ≈ 34 mA kaçakla 300 ms içinde açtırır, lamba söner', () => {
  const x = setup('Kaçak akım rölesi testi (MCB + RCD)');
  const q = x.find('rcd');
  x.run(0.3, 0.002);
  assert.ok(q.props.closed);
  assert.ok(x.R(x.find('e27bulb')).vrms > 200);
  x.set(x.find('button'), { pressed: true });
  let t = 0;
  while (q.props.closed && t < 1) {
    x.sim.advance(0.001);
    t += 0.001;
  }
  assert.ok(!q.props.closed && t <= 0.3, `açma ${t}`);
  x.run(0.6, 0.002);
  assert.ok(x.R(x.find('e27bulb')).vrms < 5, 'lamba sönmeli');
  assert.ok(x.find('mcb').props.closed, 'MCB açmamalı (aşırı akım yok)');
});

test('Zaman rölesi: lamba 3 s sonra yanar, anahtar açılınca söner', () => {
  const x = setup('Gecikmeli lamba (zaman rölesi)');
  const lamp = x.find('e27bulb');
  x.run(2.5);
  assert.ok(!x.st(x.find('timerelay')).out);
  assert.ok(x.R(lamp).vrms < 5);
  x.run(1);
  assert.ok(x.st(x.find('timerelay')).out);
  assert.ok(x.R(lamp).vrms > 200, 'lamba yanmalı');
  x.set(x.find('switch'), { closed: false });
  x.run(0.3);
  assert.ok(!x.st(x.find('timerelay')).out);
});

test('4N35: buton 5 V tarafta, LED 12 V tarafta yanar', () => {
  const x = setup('Optokuplörle yalıtılmış anahtarlama (4N35)');
  const led = x.find('led');
  x.run(2);
  assert.ok(!x.ledOn(led));
  x.set(x.find('button'), { pressed: true });
  x.run(0.3);
  assert.ok(x.ledOn(led), `LED ${x.I(led)}`);
});

test('UJT: kondansatör testere dişi; ilk dolma ≈ R·C·ln(1/(1−η)), sonraki periyotlar vadi geriliminden', () => {
  const x = setup('UJT gevşemeli osilatör (2N2646)');
  const cap = x.find('electrolytic');
  const dt = 0.001;
  const vs = [];
  for (let k = 0; k < 3000; k++) {
    x.sim.advance(dt);
    vs.push(x.R(cap).V);
  }
  // ateşleme anları: tepe sonrası ani düşüş (50 ms içinde tekrar sayılmaz)
  const fires = [];
  for (let k = 1; k < vs.length; k++) if (vs[k - 1] - vs[k] > 0.5 && !(fires.length && k * dt - fires.at(-1) < 0.05)) fires.push(k * dt);
  assert.ok(fires.length >= 6, `ateşleme ${fires.length}`);
  near(fires[0], 0.47 * Math.log(1 / (1 - 0.65)), 0.1, 'ilk dolma'); // ≈ 0,49 s
  const T = (fires.at(-1) - fires[1]) / (fires.length - 2);
  assert.ok(T > 0.2 && T < 0.45, `periyot ${T}`);
  const peak = Math.max(...vs);
  assert.ok(peak > 7 && peak < 8.5, `tepe ${peak}`); // η·VBB + 0,6 V
  assert.ok(Math.min(...vs.slice(1000)) < 4.5, 'vadi');
  intact(x);
});
