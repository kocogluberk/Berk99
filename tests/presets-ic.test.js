// Entegreler grubunun v1.16.2 projeleri: her biri hatasız çalışır ve devrenin asıl davranışını gösterir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IC_PROJECTS } from '../src/presets-ic.js';
import { PROJECTS, META, projectInfo } from '../src/projects.js';
import { Simulation } from '../src/sim/simulation.js';

function setup(name) {
  const p = IC_PROJECTS.find((q) => q.name === name);
  assert.ok(p, name);
  const c = p.build();
  const sim = new Simulation(c);
  const find = (type, i = 0) => c.components.filter((x) => x.type === type)[i];
  const all = (type) => c.components.filter((x) => x.type === type);
  const step = () => sim.advance(1 / 60);
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) step();
  };
  const I = (comp) => sim.result.comp.get(comp.id)?.I ?? 0;
  const ledOn = (led) => Math.abs(I(led)) > 0.003;
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  return { c, sim, find, all, step, run, I, ledOn, set };
}

/** LED'in yanık olduğu karelerin oranı */
function duty(x, led, secs) {
  let on = 0;
  const n = Math.round(secs * 60);
  for (let k = 0; k < n; k++) {
    x.step();
    if (x.ledOn(led)) on++;
  }
  return on / n;
}

test('entegre projeleri: Entegreler grubunda, açıklamalı ve malzeme listeli', () => {
  assert.equal(IC_PROJECTS.length, 10);
  const names = new Set(PROJECTS.map((p) => p.name));
  assert.equal(names.size, PROJECTS.length, 'proje adları benzersiz');
  assert.ok(PROJECTS.filter((p) => p.group === 'Entegreler').length >= 15);
  for (const p of IC_PROJECTS) {
    assert.equal(p.group, 'Entegreler');
    assert.ok(META[p.name]?.desc?.length > 15, `${p.name} açıklaması`);
    assert.ok(projectInfo(p).total > 0, `${p.name} malzeme listesi`);
  }
});

test('entegre projeleri: hepsi 2 sn yanmadan, kısa devresiz ve çözülerek çalışır', () => {
  for (const p of IC_PROJECTS) {
    const x = setup(p.name);
    x.run(2);
    const r = x.sim.result;
    assert.equal(r.ok, true, `${p.name} çözüldü`);
    for (const k of x.c.components) assert.ok(!k.props.burned && !k.props.blown, `${p.name}: ${k.type} yandı`);
    const bad = (r.warnings || []).filter((w) => /çözülemedi|Kısa devre|zarar/.test(w));
    assert.deepEqual(bad, [], p.name);
  }
});

test('555 tek atım: butona dokununca LED yaklaşık 1,1 sn yanar, sonra söner', () => {
  const x = setup('555 tek atımlık zamanlayıcı');
  const led = x.find('led');
  x.run(0.5);
  assert.equal(x.ledOn(led), false, 'başta sönük');
  x.set(x.find('button'), { pressed: true });
  x.run(0.1);
  x.set(x.find('button'), { pressed: false });
  let on = 0;
  for (let k = 0; k < 3 * 60; k++) {
    x.step();
    if (x.ledOn(led)) on++;
  }
  const t = on / 60;
  assert.ok(t > 0.8 && t < 1.5, `yanma süresi ${t.toFixed(2)} sn`);
  assert.equal(x.ledOn(led), false, 'sonunda söner');
});

test('555 PWM: potansiyometre LED’in yanık kalma oranını değiştirir', () => {
  const x = setup('555 ile PWM görev oranı');
  const led = x.find('led');
  const pot = x.find('potentiometer');
  x.set(pot, { position: 10 });
  x.run(1);
  const low = duty(x, led, 4);
  x.set(pot, { position: 90 });
  x.run(1);
  const high = duty(x, led, 4);
  assert.ok(Math.abs(high - low) > 0.3, `oran ${low.toFixed(2)} → ${high.toFixed(2)}`);
});

test('SR mandal: açılışta Q=0; SET yakar ve hatırlar, RESET söndürür', () => {
  const x = setup('NAND ile SR mandal (74HC00)');
  const [q, qn] = x.all('led');
  const [s, r] = x.all('button');
  x.run(1);
  assert.deepEqual([x.ledOn(q), x.ledOn(qn)], [false, true], 'açılış');
  x.set(s, { pressed: true });
  x.run(0.3);
  x.set(s, { pressed: false });
  x.run(0.5);
  assert.deepEqual([x.ledOn(q), x.ledOn(qn)], [true, false], 'SET sonrası');
  x.set(r, { pressed: true });
  x.run(0.3);
  x.set(r, { pressed: false });
  x.run(0.5);
  assert.deepEqual([x.ledOn(q), x.ledOn(qn)], [false, true], 'RESET sonrası');
});

test('yarım toplayıcı: doğruluk tablosu', () => {
  const x = setup('Yarım toplayıcı (74HC86 + 74HC08)');
  const [sum, carry] = x.all('led');
  const [a, b] = x.all('button');
  for (const [A, B] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
    x.set(a, { pressed: !!A });
    x.set(b, { pressed: !!B });
    x.run(0.3);
    assert.equal(x.ledOn(sum), (A ^ B) === 1, `TOPLAM ${A}+${B}`);
    assert.equal(x.ledOn(carry), (A & B) === 1, `ELDE ${A}+${B}`);
  }
});

test('NOT kapısı: buton bırakıkken LED yanar, basınca söner', () => {
  const x = setup('NOT kapısı evirici (74HC04)');
  const led = x.find('led');
  x.run(0.3);
  assert.equal(x.ledOn(led), true);
  x.set(x.find('button'), { pressed: true });
  x.run(0.3);
  assert.equal(x.ledOn(led), false);
});

test('D flip-flop: Q LED’i saat LED’inin yarı hızında yanıp söner', () => {
  const x = setup('D flip-flop ile frekans bölücü (74HC74)');
  const [clk, q] = x.all('led');
  x.run(1);
  let pc = x.ledOn(clk);
  let pq = x.ledOn(q);
  let nc = 0;
  let nq = 0;
  for (let k = 0; k < 12 * 60; k++) {
    x.step();
    const c = x.ledOn(clk);
    const v = x.ledOn(q);
    if (c && !pc) nc++;
    if (v && !pq) nq++;
    pc = c;
    pq = v;
  }
  assert.ok(nc >= 8, `saat kenarı ${nc}`);
  assert.ok(Math.abs(nq * 2 - nc) <= 2, `saat ${nc}, Q ${nq}`);
});

test('elektronik zar: basılıyken sayar, bırakınca tek LED sabit kalır, sonuçlar değişir', () => {
  const x = setup('Elektronik zar (555 + CD4017)');
  const leds = x.all('led');
  const btn = x.find('button');
  const results = new Set();
  const holds = [0.7, 1.1, 1.6, 0.9, 1.35, 2.05];
  for (const h of holds) {
    x.set(btn, { pressed: true });
    x.run(h);
    x.set(btn, { pressed: false });
    x.run(0.3);
    const lit = leds.map((l, i) => (x.ledOn(l) ? i : -1)).filter((i) => i >= 0);
    assert.equal(lit.length, 1, `yanan LED'ler: ${lit}`);
    x.run(1);
    const again = leds.map((l, i) => (x.ledOn(l) ? i : -1)).filter((i) => i >= 0);
    assert.deepEqual(again, lit, 'bırakınca sonuç sabit');
    results.add(lit[0]);
  }
  assert.ok(results.size >= 3, `farklı sonuçlar: ${[...results]}`);
});

test('LM339 göstergesi: gerilim arttıkça yanan LED sayısı artar', () => {
  const x = setup('4 kademeli voltaj göstergesi (LM339)');
  const leds = x.all('led');
  const pot = x.find('potentiometer');
  const count = (pos) => {
    x.set(pot, { position: pos });
    x.run(0.2);
    return leds.filter((l) => x.ledOn(l)).length;
  };
  // potansiyometrenin 3. ucu +9 V'ta: konum arttıkça orta uç gerilimi (ve dolan çubuk) artar
  assert.equal(count(5), 0);
  assert.equal(count(30), 1);
  assert.equal(count(50), 2);
  assert.equal(count(70), 3);
  assert.equal(count(95), 4);
});

test('optokuplör: giriş butonu çıkış tarafındaki LED’i elektriksel bağ olmadan yakar', () => {
  const x = setup('Optokuplör ile yalıtım (PC817)');
  const [, out] = x.all('led');
  x.run(0.3);
  assert.equal(x.ledOn(out), false);
  x.set(x.find('button'), { pressed: true });
  x.run(0.3);
  assert.equal(x.ledOn(out), true);
});

test('L293D: 1A ileri, 2A geri sürer; ikisi kapalıyken motor durur', () => {
  const x = setup('L293D ile motor yön kontrolü');
  const m = x.find('motor');
  const [s1, s2] = x.all('switch');
  x.run(0.3);
  assert.ok(Math.abs(x.I(m)) < 0.01, `boşta ${x.I(m)}`);
  x.set(s1, { closed: true });
  x.run(0.3);
  const fwd = x.I(m);
  x.set(s1, { closed: false });
  x.set(s2, { closed: true });
  x.run(0.3);
  const rev = x.I(m);
  assert.ok(Math.abs(fwd) > 0.1 && Math.abs(rev) > 0.1, `akımlar ${fwd} ${rev}`);
  assert.ok(Math.sign(fwd) === -Math.sign(rev), `yön ${fwd} ${rev}`);
});
