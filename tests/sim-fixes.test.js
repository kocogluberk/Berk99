// Simülatör hata düzeltmeleri: SCT-013 DC'de çıkış vermemeli, ESP32 VIN beslemesi, LM741 Howland yakınsaması.
import './helpers/canvas-stub.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { EXAMPLES } from '../src/mcu/examples.js';

const T = (c, k, n) => {
  const t = c.terminalsOf(k).findIndex((q) => q.name === n);
  assert.ok(t >= 0, `${k.type}: '${n}' ucu yok`);
  return { id: k.id, t };
};
let pos = 0;
const at = () => ({ x: (pos += 5) % 40, z: Math.floor(pos / 40) * 6 });

// ---------------------------------------------------------------- 1. SCT-013: yalnız AC

/** Birincil devre: kaynak → CT (I+ → I−) → 1,2 Ω → kaynak. kind: 'dc' ya da 'ac' */
function ctRig(kind, model = '030') {
  const c = new Circuit();
  const src = kind === 'dc' ? c.addComponent('dcsupply', { voltage: 12 }, at()) : c.addComponent('acsource', { vrms: 12, freq: 50 }, at());
  const load = c.addComponent('resistor', { resistance: 2.4, ratedPower: 200, kind: 'wire' }, at());
  const ct = c.addComponent('sct013', { model }, at());
  c.addWire({ id: src.id, t: 0 }, T(c, ct, 'I+'));
  c.addWire(T(c, ct, 'I−'), { id: load.id, t: 0 });
  c.addWire({ id: load.id, t: 1 }, { id: src.id, t: 1 });
  return { c, ct, s: new Simulation(c) };
}

test('SCT-013: doğru akımda çıkış zamanla sıfıra iner (akım trafosu DC ölçmez)', () => {
  const { ct, s } = ctRig('dc');
  s.advance(1 / 60);
  const r0 = s.result.comp.get(ct.id);
  assert.ok(Math.abs(r0.I) > 3, `birincil DC akım ${r0.I}`);
  for (let i = 0; i < 4 * 60; i++) s.advance(1 / 60);
  const r = s.result.comp.get(ct.id);
  near(r.I, r0.I, 0.01 * Math.abs(r0.I), 'birincil akım sabit');
  const full = Math.abs(r.I) / 30; // 30 A → 1 V
  assert.ok(Math.abs(r.out) < 0.01 * full, `4 s sonra DC çıkış ${r.out} V (ideal oran ${full} V)`);
});

test('SCT-013: 50 Hz’de genlik ve faz hatası küçük (yüksek geçiren köşe ≈ 1 Hz altı)', () => {
  const { ct, s } = ctRig('ac');
  for (let i = 0; i < 2 * 60; i++) s.advance(1 / 60); // DC geçici bileşeni sönsün
  // 5 tam periyot boyunca birincil akımın ve çıkışın 50 Hz bileşeni (ayrık Fourier)
  const dt = 1 / 4000;
  let ci = 0, si = 0, co = 0, so = 0;
  const n = 400; // 0,1 s = 5 periyot
  for (let k = 0; k < n; k++) {
    s.advance(dt);
    const r = s.result.comp.get(ct.id);
    const w = 2 * Math.PI * 50 * s.time;
    ci += r.I * Math.cos(w);
    si += r.I * Math.sin(w);
    co += r.out * Math.cos(w);
    so += r.out * Math.sin(w);
  }
  const ampI = Math.hypot(ci, si);
  const ampO = Math.hypot(co, so);
  const ratio = ampO / ampI;
  const phase = ((Math.atan2(so, co) - Math.atan2(si, ci)) * 180) / Math.PI;
  const dph = ((phase + 540) % 360) - 180;
  assert.ok(Math.abs(ratio * 30 - 1) < 0.01, `genlik oranı ${ratio * 30} (1 olmalı)`);
  assert.ok(Math.abs(dph) < 1, `faz farkı ${dph}°`);
});

// ---------------------------------------------------------------- 2. ESP32 VIN beslemesi

function espRig({ vin = null, usb, board = 'esp32' } = {}) {
  const c = new Circuit();
  const props = { code: EXAMPLES.find((e) => e.id === (board === 'esp32' ? 'esp-blink' : 'blink')).code };
  if (usb !== undefined) props.usb = usb;
  const b = c.addComponent(board, props, at());
  let ps = null;
  if (vin != null) {
    ps = c.addComponent('dcsupply', { voltage: vin }, at());
    c.addWire({ id: ps.id, t: 0 }, T(c, b, 'VIN'));
    c.addWire({ id: ps.id, t: 1 }, T(c, b, 'GND'));
  }
  const r = c.addComponent('resistor', { resistance: 220 }, at());
  const led = c.addComponent('led', { color: 'green' }, at());
  c.addWire(T(c, b, board === 'esp32' ? 'D2' : '13'), { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, { id: led.id, t: 0 });
  c.addWire({ id: led.id, t: 1 }, T(c, b, 'GND'));
  const s = new Simulation(c);
  const led_ = [];
  const psI = [];
  for (let k = 0; k < 150; k++) {
    s.advance(1 / 60);
    led_.push(s.result.comp.get(led.id).I);
    if (ps) psI.push(Math.abs(s.result.comp.get(ps.id).I));
  }
  const on = led_.filter((i) => i > 0.002).length;
  const off = led_.filter((i) => i < 1e-5).length;
  return { s, b, ps, on, off, psI, rep: s.result.comp.get(b.id) };
}

test('ESP32: VIN’e 5–12 V verilince kart VIN’den beslenir ve programı çalışır', () => {
  for (const V of [5, 9, 12]) {
    for (const usb of [true, false]) {
      const x = espRig({ vin: V, usb });
      assert.ok(x.on > 20 && x.off > 20, `VIN ${V} V, usb=${usb}: LED yanıp sönmeli (on=${x.on} off=${x.off})`);
      // Kartın kendisi (≈ 50 mA) ve LED akımı VIN kaynağından çekilir
      const minI = Math.min(...x.psI.slice(5));
      assert.ok(minI > 0.03 && minI < 0.2, `VIN ${V} V, usb=${usb}: kaynak akımı ${minI} A`);
      assert.equal(x.rep.supply, 'VIN', `VIN ${V} V: besleme kaynağı`);
      assert.ok(!x.s.result.warnings.some((w) => /beslenmiyor/.test(w)), x.s.result.warnings.join('|'));
    }
  }
});

test('ESP32: USB kablosuz ve VIN’siz kart çalışmaz; VIN 3 V yetmez; USB davranışı aynı kalır', () => {
  const none = espRig({ usb: false });
  assert.equal(none.on, 0, 'beslemesiz kartta LED yanmamalı');
  assert.ok(none.s.result.warnings.some((w) => /beslenmiyor/.test(w)), none.s.result.warnings.join('|'));
  const low = espRig({ vin: 3, usb: false });
  assert.equal(low.on, 0, 'VIN 3 V: regülatör 3,3 V veremez');
  const usb = espRig();
  assert.ok(usb.on > 20 && usb.off > 20, `USB: LED yanıp söner (on=${usb.on} off=${usb.off})`);
  assert.equal(usb.rep.supply, 'USB');
  assert.equal(usb.rep.V, 3.3);
  // USB’den beslenen kartın raporladığı akım yalnızca pin/ray akımıdır (eski davranış)
  assert.ok(usb.rep.I < 0.02, `USB akımı ${usb.rep.I}`);
});

test('ESP32: VIN önerilen 12 V’u aşınca (16 V) uyarı verir', () => {
  const x = espRig({ vin: 16 });
  assert.ok(x.s.result.warnings.some((w) => /VIN/.test(w)), x.s.result.warnings.join('|'));
});

test('Arduino Uno: aynı VIN yolu — 9 V’ta VIN’den çalışır, 5 V VIN’de (USB’siz) regülatör yetmez', () => {
  const ok = espRig({ board: 'uno', vin: 9, usb: false });
  assert.ok(ok.on > 20 && ok.off > 20, `on=${ok.on} off=${ok.off}`);
  assert.equal(ok.rep.supply, 'VIN');
  const low = espRig({ board: 'uno', vin: 5, usb: false });
  assert.equal(low.on, 0);
  const usb = espRig({ board: 'uno' });
  assert.equal(usb.rep.supply, 'USB');
  assert.ok(usb.on > 20 && usb.off > 20);
});

// ---------------------------------------------------------------- 4. LM741 Howland akım kaynağı

/** Dört eşit dirençli Howland: R1 (Vin → IN+), R2 (IN+ → OUT), R3 (GND → IN−), R4 (IN− → OUT), yük IN+ → GND. */
function howland(RL, { Vin = 1, R = 1000, type = 'lm741' } = {}) {
  const c = new Circuit();
  const sp = c.addComponent('dcsupply', { voltage: 12 }, at());
  const sn = c.addComponent('dcsupply', { voltage: 12 }, at());
  const g = c.addComponent('ground', {}, at());
  const G = { id: g.id, t: 0 };
  c.addWire(T(c, sp, '−'), G);
  c.addWire(T(c, sn, '+'), G);
  const vin = c.addComponent('dcsupply', { voltage: Vin }, at());
  const [r1, r2, r3, r4] = [0, 1, 2, 3].map(() => c.addComponent('resistor', { resistance: R }, at()));
  const rl = c.addComponent('resistor', { resistance: RL }, at());
  const u = c.addComponent(type, {}, at());
  const P = type === 'lm741' ? { vcc: 'V+', vee: 'V−', p: 'IN+', m: 'IN−', o: 'OUT' } : { vcc: 'VCC', vee: 'GND', p: 'IN1+', m: 'IN1−', o: 'OUT1' };
  c.addWire(T(c, u, P.vcc), T(c, sp, '+'));
  c.addWire(T(c, u, P.vee), T(c, sn, '−'));
  c.addWire(T(c, vin, '−'), G);
  c.addWire(T(c, vin, '+'), { id: r1.id, t: 0 });
  c.addWire({ id: r1.id, t: 1 }, T(c, u, P.p));
  c.addWire({ id: r2.id, t: 0 }, T(c, u, P.p));
  c.addWire({ id: r2.id, t: 1 }, T(c, u, P.o));
  c.addWire({ id: rl.id, t: 0 }, T(c, u, P.p));
  c.addWire({ id: rl.id, t: 1 }, G);
  c.addWire({ id: r3.id, t: 0 }, G);
  c.addWire({ id: r3.id, t: 1 }, T(c, u, P.m));
  c.addWire({ id: r4.id, t: 0 }, T(c, u, P.m));
  c.addWire({ id: r4.id, t: 1 }, T(c, u, P.o));
  const s = new Simulation(c);
  const res = s.refresh();
  return { res, IL: res.comp.get(rl.id).I, Vo: s.terminalVoltage(u, c.terminalsOf(u).findIndex((q) => q.name === P.o)) };
}

test('LM741 Howland: 1–4 kΩ yük taramasında her nokta yakınsar, I_L = V_in/R', () => {
  const bad = [];
  for (let RL = 1000; RL <= 4000; RL += 100) {
    const { res, IL } = howland(RL);
    if (!res.converged || Math.abs(IL - 1e-3) > 1e-5) bad.push(`${RL} Ω: conv=${res.converged} I=${(IL * 1000).toFixed(4)} mA`);
  }
  assert.deepEqual(bad, []);
});

test('LM741 Howland: doyuma kadar I_L = V_in/R, doyumda da yakınsar', () => {
  const bad = [];
  // V_in = 2 V: V_o = 2·I_L·R_L → R_L ≈ 2,5 kΩ’da çıkış ≈ +10 V’ta (741 rayın ~2 V altı) doyar
  for (let RL = 1000; RL <= 4000; RL += 100) {
    const { res, IL, Vo } = howland(RL, { Vin: 2 });
    if (!res.converged) bad.push(`${RL} Ω yakınsamadı`);
    else if (RL <= 2300 && Math.abs(IL - 2e-3) > 2e-5) bad.push(`${RL} Ω: I=${(IL * 1000).toFixed(4)} mA`);
    else if (RL >= 2700 && !(Vo > 9 && Vo < 10.5 && IL < 2e-3)) bad.push(`${RL} Ω doyum: Vo=${Vo} I=${IL}`);
  }
  assert.deepEqual(bad, []);
});

test('LM358 Howland (karşılaştırma): aynı tarama yakınsar', () => {
  for (let RL = 1000; RL <= 4000; RL += 500) {
    const { res, IL } = howland(RL, { type: 'lm358' });
    assert.ok(res.converged, `${RL}`);
    assert.ok(Math.abs(IL - 1e-3) < 2e-5, `${RL}: ${IL}`);
  }
});

function near(a, b, tol, msg = '') {
  assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≉ ${b} (±${tol})`);
}
