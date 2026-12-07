import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DroneBody, qEuler, qFromEuler, qRot } from '../src/drone/dynamics.js';
import { FlightController, stepFlight, DT } from '../src/drone/fc.js';
import { analyze, balance } from '../src/drone/design.js';
import { PRESETS } from '../src/drone/catalog.js';

const fly = (k, opts = {}, fcOpts = {}) => {
  const sel = PRESETS[k];
  const body = new DroneBody(sel, { noise: 1, ...opts });
  const fc = new FlightController(sel, fcOpts);
  stepFlight(body, fc, 0.1);
  return { sel, body, fc };
};
const run = (body, fc, secs, each) => {
  for (let t = 0; t < secs; t += 0.02) {
    if (each) each(t);
    stepFlight(body, fc, 0.02);
  }
};

test('drone fizik: kuaterniyon ve Euler tutarlı', () => {
  const q = qFromEuler(0.3, -0.2, 1.1);
  const e = qEuler(q);
  assert.ok(Math.abs(e.roll - 0.3) < 1e-9 && Math.abs(e.pitch + 0.2) < 1e-9 && Math.abs(e.yaw - 1.1) < 1e-9);
  const up = qRot(qFromEuler(0.4, 0, 0), [0, 1, 0]);
  assert.ok(up[2] > 0.3, 'sağa yatışta itki sağa döner');
});

test('drone fizik: askı gazında itki ağırlığı karşılar, tasarım hesabıyla tutarlı', () => {
  for (const k of ['fs5', 'f450', 'hex']) {
    // pili kaydırıp ağırlık merkezini tam ortaya al
    const p0 = PRESETS[k];
    const b0 = balance(p0);
    const wBat = b0.items.find(([n]) => n === 'Pil')[1];
    const sel = { ...p0, batShift: -(b0.x * analyze(p0).weight.total) / wBat };
    assert.ok(Math.abs(balance(sel).x) < 1e-9);
    const a = analyze(sel);
    const b = new DroneBody(sel, { noise: 0 });
    b.reset([0, 50, 0]);
    b.setMotors(new Array(b.m.n).fill(a.hoverThr));
    b.step(2);
    const tw = b.thrust / (b.mass * 9.81);
    assert.ok(tw > 0.95 && tw < 1.15, `${k} T/W askıda ${tw}`);
    assert.ok(Math.abs(b.w[0]) + Math.abs(b.w[1]) + Math.abs(b.w[2]) < 1e-6, 'simetrik gazda dönmez');
    b.setMotors(new Array(b.m.n).fill(1));
    b.step(1);
    const full = b.thrust / (b.mass * 9.81);
    assert.ok(Math.abs(full - a.tw) / a.tw < 0.12, `${k} tam gaz ${full} ~ ${a.tw}`);
  }
});

test('drone fizik: pil boşalır, gerilim akımla sarkar, sert çarpma kırar', () => {
  const b = new DroneBody(PRESETS.fs5, { noise: 0 });
  b.reset([0, 30, 0]);
  b.setMotors([0.3, 0.3, 0.3, 0.3]);
  b.step(1);
  const v1 = b.vbat;
  b.setMotors([1, 1, 1, 1]);
  b.step(0.5);
  assert.ok(b.vbat < v1 - 1, 'tam gazda sarkma');
  assert.ok(b.mah > 10);
  const c = new DroneBody(PRESETS.fs5, { noise: 0 });
  c.reset([0, 15, 0]);
  c.step(3);
  assert.ok(c.crashed && /Sert/.test(c.crashReason));
});

test('uçuş kartı: otomatik kalkış 2 m ± 0,2 (tüm hazır tasarımlar, gürültülü sensörler)', () => {
  for (const k of Object.keys(PRESETS)) {
    const { body, fc } = fly(k, {}, { gps: true });
    assert.ok(fc.takeoff(2).ok);
    run(body, fc, 8);
    assert.ok(fc.armed && !body.crashed, k);
    assert.ok(Math.abs(body.pos[1] - 2) < 0.2, `${k} irtifa ${body.pos[1]}`);
    assert.ok(fc.events.some((e) => e.type === 'arrived'));
  }
});

test('uçuş kartı: irtifa tut + 30° yatış adımı, aşım < %15 (varsayılan PID)', () => {
  const { body, fc } = fly('fs5', { noise: 0 });
  fc.takeoff(3);
  run(body, fc, 5);
  fc.setMode('alt');
  fc.maxAngle = 30;
  let peak = 0;
  let rise = null;
  run(body, fc, 1.5, (t) => {
    fc.setRC({ thr: 0.5, roll: 1, pitch: 0, yaw: 0 });
    const r = (qEuler(body.q).roll * 180) / Math.PI;
    peak = Math.max(peak, r);
    if (rise == null && r > 27) rise = t;
  });
  assert.ok(peak > 27 && peak < 30 * 1.15, `tepe ${peak} yükselme ${rise} z ${body.pos[1]}`);
  assert.ok(rise < 0.5, `yükselme ${rise}`);
  // irtifa korunur
  assert.ok(Math.abs(body.pos[1] - 3) < 0.5, `z ${body.pos[1]}`);
});

test('uçuş kartı: hedefe git, rüzgârda konum tut', () => {
  const { body, fc } = fly('f450', { wind: [4, 0, 0], gust: 0.4 });
  fc.takeoff(4);
  run(body, fc, 6);
  fc.goto(15, -8, 6, 4);
  let t = 0;
  while (!fc.navDone && t < 20) {
    stepFlight(body, fc, 0.02);
    t += 0.02;
  }
  assert.ok(fc.navDone, 'hedefe vardı');
  assert.ok(Math.hypot(body.pos[0] - 15, body.pos[2] + 8) < 1.5);
  run(body, fc, 8);
  assert.ok(Math.hypot(body.pos[0] - 15, body.pos[2] + 8) < 2, 'rüzgârda konumunu korur');
});

test('uçuş kartı: silahlama kontrolleri', () => {
  const { fc } = fly('fs5');
  fc.setMode('angle');
  fc.setRC({ thr: 0.6 });
  assert.equal(fc.arm().ok, false);
  fc.setRC({ thr: 0 });
  assert.equal(fc.arm().ok, true);
  const t = fly('fs5');
  t.body.q = qFromEuler(0.7, 0, 0);
  t.fc.est.q = t.body.q;
  assert.match(t.fc.arm().reason, /Eğim/);
  const ng = fly('fs5');
  assert.equal(ng.fc.setMode('pos'), false, 'GPS yoksa konum modu yok');
});

test('uçuş kartı: pil kritikte iniş, kumanda kaybında eve dönüş', () => {
  const a = fly('fs5');
  a.fc.takeoff(4);
  run(a.body, a.fc, 4);
  a.body.soc = 0.02;
  run(a.body, a.fc, 12);
  assert.ok(a.fc.events.some((e) => e.type === 'failsafe' && /Pil/.test(e.reason)));
  assert.ok(!a.fc.armed && a.body.pos[1] < 0.05 && !a.body.crashed, 'yumuşak indi');

  const b = fly('f450');
  b.fc.setMode('alt');
  b.fc.setRC({ thr: 0 });
  assert.ok(b.fc.arm().ok);
  run(b.body, b.fc, 3, () => b.fc.setRC({ thr: 0.9 }));
  run(b.body, b.fc, 3, () => b.fc.setRC({ thr: 0.5, pitch: 0.6 }));
  assert.ok(Math.hypot(b.body.pos[0], b.body.pos[2]) > 5);
  run(b.body, b.fc, 40);
  assert.ok(b.fc.events.some((e) => e.type === 'mode' && e.mode === 'rth'));
  assert.ok(!b.fc.armed && !b.body.crashed);
  assert.ok(Math.hypot(b.body.pos[0], b.body.pos[2]) < 2.5, 'eve indi');
});

test('uçuş kartı: heksa uçar, kara kutu CSV üretir', () => {
  const { body, fc } = fly('hex');
  fc.takeoff(3);
  run(body, fc, 6);
  assert.ok(Math.abs(body.pos[1] - 3) < 0.3);
  assert.equal(fc.out.length, 6);
  const csv = fc.bb.csv().split('\n');
  assert.ok(csv.length > 500);
  assert.match(csv[0], /spRoll,spPitch/);
});

test('drone fizik: ağırlık merkezi öndeyse eşit gazda burun düşer, uçuş kartı I terimiyle dengeler', () => {
  const sel = { ...PRESETS.fs5, batShift: 35 };
  const bal = balance(sel);
  assert.ok(bal.x > 10 && bal.front > 0.55 && bal.maxLoad > 1.12, JSON.stringify(bal.loads));
  assert.ok(analyze(sel).warn.some((w) => /Ağırlık merkezi/.test(w.text)));
  const b = new DroneBody(sel, { noise: 0 });
  b.reset([0, 50, 0]);
  b.setMotors(new Array(4).fill(analyze(sel).hoverThr));
  b.step(0.3);
  // burun aşağı: gövde ileri ekseni (x) aşağı bakar
  assert.ok(qRot(b.q, [1, 0, 0])[1] < -0.05, 'burun düşmeli');
  // uçuş kartı (otomatik kalkış, açı denetimi) düz tutar
  const body = new DroneBody(sel, { noise: 0 });
  const fc = new FlightController(sel);
  stepFlight(body, fc, 0.1);
  assert.ok(fc.takeoff(2).ok);
  run(body, fc, 8);
  assert.ok(fc.armed && !body.crashed && Math.abs(body.pos[1] - 2) < 0.2, `irtifa ${body.pos[1]}`);
  const e = qEuler(body.q);
  assert.ok(Math.abs(e.pitch) < 0.06 && Math.abs(e.roll) < 0.06, `düz kalmalı ${e.pitch} ${e.roll}`);
});

test('arıza: quad tek motor kaybında düşer, heksa ESC telemetrisiyle algılayıp uçmaya devam eder', () => {
  const fly = (p, fault) => {
    const sel = { ...PRESETS[p], extras: [...(PRESETS[p].extras || []), 'gps'] };
    const b = new DroneBody(sel, { noise: 1, seed: 3 });
    const fc = new FlightController(sel, { gps: true });
    fc.takeoff(5);
    let t = 0;
    let minAlt = 99;
    while (t < 18 && !b.crashed) {
      if (Math.abs(t - 8) < DT / 2) fault(b);
      stepFlight(b, fc, DT);
      t += DT;
      if (t > 8) minAlt = Math.min(minAlt, b.pos[1]);
    }
    return { b, fc, minAlt };
  };
  const q = fly('fs5', (b) => b.failMotor(0));
  assert.ok(q.b.crashed, 'quad düşmeli');
  const h = fly('hex', (b) => b.failMotor(0));
  assert.ok(!h.b.crashed && h.fc.armed, 'heksa uçmaya devam eder');
  assert.deepEqual(h.fc.lost.map(Boolean), [true, false, false, false, false, false]);
  assert.ok(h.fc.events.some((e) => e.type === 'motorLost' && e.motor === 0));
  assert.ok(h.minAlt > 3.5 && Math.abs(h.b.pos[1] - 5) < 0.4, `irtifa korunur (${h.minAlt.toFixed(2)} → ${h.b.pos[1].toFixed(2)})`);
  const p = fly('fs5', (b) => b.damageProp(1, 0.6));
  assert.ok(!p.b.crashed && Math.abs(p.b.pos[1] - 5) < 0.3, 'kırık pervaneyle quad dengede kalır');
  assert.ok(!p.fc.lost.some(Boolean), 'kırık pervane motor kaybı sayılmaz');
});
