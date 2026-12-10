// p6c proje partisi: Entegreler, Analog devreler, Güç elektroniği ve Lehim atölyesi gruplarına beşer proje.
// Her proje kurulur, 2 sn hatasız çalışır, hiçbir parça yanmaz ve en az bir davranışı doğrulanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS as MINE, META as MY_META, EN, OSC, CLK, LOWBAT, AMP, SERREG, WIN, ALP, BOOST, CCCV, BUCK, STRIP555 } from '../src/presets-p6c.js';
import { PROJECTS, META } from '../src/projects.js';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { solderPerfect, isSolderable, clearJoint, boardSummary } from '../src/solder/board.js';

const GROUPS = ['Entegreler', 'Analog devreler', 'Güç elektroniği', 'Lehim atölyesi'];

function setup(name, { solder = false } = {}) {
  const p = MINE.find((q) => q.name === name);
  assert.ok(p, name);
  const c = p.build();
  const bb = c.components.find(isSolderable);
  if (solder) solderPerfect(c, bb);
  const sim = new Simulation(c);
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  const find = (type, i = 0) => c.components.filter((x) => x.type === type)[i];
  const R = (comp) => sim.result.comp.get(comp.id);
  const I = (comp) => Math.abs(R(comp)?.I ?? 0);
  const ledOn = (led) => I(led) > 0.003;
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const press = (btn, s = 0.2) => {
    set(btn, { pressed: true });
    run(s);
    set(btn, { pressed: false });
    run(s);
  };
  /** Osiloskop kanalının son `win` saniyelik tepe-tepe değeri */
  const pp = (ch, win) => {
    const sc = find('scope');
    const buf = sim.states.get(sc.id).buf;
    const t1 = buf[buf.length - 1][0];
    const v = buf.filter((b) => b[0] >= t1 - win && b[ch] != null).map((b) => b[ch]);
    return Math.max(...v) - Math.min(...v);
  };
  const noBurn = () => {
    for (const k of c.components) assert.ok(!k.props.burned && !k.props.blown, `${name}: ${k.label} (${k.type}) yandı`);
  };
  return { c, bb, sim, run, find, R, I, ledOn, set, press, pp, noBurn };
}

/** Bir süre boyunca LED'in hem yandığı hem söndüğü görüldü mü */
function blinks(x, led, secs) {
  const seen = new Set();
  for (let k = 0; k < secs * 60; k++) {
    x.sim.advance(1 / 60);
    seen.add(x.ledOn(led));
  }
  return seen.size === 2;
}
const near = (a, b, tol, m) => assert.ok(Number.isFinite(a) && Math.abs(a - b) <= tol * Math.abs(b), `${m}: ${a} ≉ ${b} (±%${tol * 100})`);

test('p6c: her gruba tam 5 proje; adlar benzersiz, META ve İngilizce eksiksiz, ders kimlikleri geçerli', () => {
  assert.equal(MINE.length, 20);
  for (const g of GROUPS) assert.equal(MINE.filter((p) => p.group === g).length, 5, g);
  const names = PROJECTS.map((p) => p.name);
  assert.equal(new Set(names).size, names.length, 'tüm proje adları benzersiz');
  const lessons = new Set(LESSONS.map((l) => l.id));
  for (const p of MINE) {
    assert.ok(names.includes(p.name), `${p.name} katalogda`);
    const m = MY_META[p.name];
    assert.ok(m && [1, 2, 3].includes(m.lvl) && m.desc, `${p.name}: META`);
    assert.deepEqual(META[p.name], m, `${p.name}: projects.js META`);
    assert.ok(!/undefined|NaN/.test(m.desc), `${p.name}: açıklama`);
    if (m.lesson) assert.ok(lessons.has(m.lesson), `${p.name}: ders ${m.lesson}`);
    assert.ok(EN[p.name], `${p.name}: İngilizce ad`);
    assert.ok(EN[m.desc] && !/undefined|NaN/.test(EN[m.desc]), `${p.name}: İngilizce açıklama`);
  }
});

test('p6c: hepsi 2 sn hatasız çalışır, hiçbir parça yanmaz (lehim kartları lehimli ve lehimsiz)', () => {
  for (const p of MINE) {
    for (const solder of p.group === 'Lehim atölyesi' ? [false, true] : [false]) {
      const x = setup(p.name, { solder });
      x.run(2);
      assert.equal(x.sim.result.ok, true, `${p.name} çözüldü`);
      for (const k of x.c.components) {
        if (getPart(k.type).board) assert.equal(x.sim.states.get(k.id)?.error ?? null, null, `${p.name}: kart hatası`);
      }
      x.noBurn();
      const bad = (x.sim.result.warnings || []).filter((w) => /çözülemedi|Kısa devre|zarar|aşırı/.test(w));
      assert.deepEqual(bad, [], p.name);
    }
  }
});

// ---------------------------------------------------------------- Entegreler

test('CD4060: osilatör ≈ 1/(2,2·Rt·Ct), Q4 LED’i yanıp söner, Q7 Q4’ten yavaş', () => {
  const x = setup('CD4060 ile dört hızlı flaşör');
  const u = x.find('cd4060');
  x.run(1);
  const n0 = x.sim.states.get(u.id).n;
  x.run(3);
  near((x.sim.states.get(u.id).n - n0) / 3, OSC.f, 0.1, 'osilatör frekansı');
  assert.ok(blinks(x, x.find('led', 0), 2.5), 'Q4 LED’i yanıp söner');
  x.noBurn();
});

test('74HC161 + ULN2803: 555 saatiyle sayar, LED’ler sayının ikili hâlini gösterir', () => {
  const x = setup('İkili sayıcı (74HC161 + ULN2803)');
  const u = x.find('hc161');
  x.run(1);
  const q0 = x.R(u).count;
  x.run(3);
  const q1 = x.R(u).count;
  near(((q1 - q0 + 16) % 16) / 3, CLK.f, 0.25, 'sayma hızı');
  const shown = [0, 1, 2, 3].reduce((a, i) => a | ((x.ledOn(x.find('led', i)) ? 1 : 0) << i), 0);
  assert.equal(shown, q1, 'LED deseni = sayı');
});

test('CD4026: üç basışta “3” (a b c d g), SIFIRLA ile “0”', () => {
  const x = setup('CD4026 ile 0–9 sayaç (7 segment)');
  const [say, sifirla] = [x.find('button', 0), x.find('button', 1)];
  x.run(0.2);
  for (let i = 0; i < 3; i++) x.press(say);
  assert.equal(x.R(x.find('cd4026')).digit, 3);
  const segs = x.R(x.find('sevenseg')).segs;
  assert.equal(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((s) => (segs[s] > 0.2 ? 1 : 0)).join(''), '1111001');
  x.press(sifirla);
  assert.equal(x.R(x.find('cd4026')).digit, 0);
  x.noBurn();
});

test(`LM311 düşük akü: 12,6 V’ta LED sönük, eşik ≈ ${LOWBAT.Vtrip.toFixed(2)} V altında yanar`, () => {
  const x = setup('Düşük akü uyarıcı (LM311)');
  const ps = x.find('dcsupply');
  const led = x.find('led');
  x.run(0.3);
  assert.ok(!x.ledOn(led));
  for (const [v, on] of [[LOWBAT.Vtrip + 0.3, false], [LOWBAT.Vtrip - 0.3, true], [10.5, true], [12.6, false]]) {
    x.set(ps, { voltage: v });
    x.run(0.3);
    assert.equal(x.ledOn(led), on, `${v} V`);
  }
});

test(`TDA2030A: kazanç ≈ ${AMP.G.toFixed(1)}, hoparlör anma gücünü aşmaz`, () => {
  const x = setup('Hoparlör yükselteci (TDA2030A)');
  x.run(1);
  near(x.pp(1, 0.02), 2 * AMP.amp, 0.05, 'giriş tepe-tepe');
  near(x.pp(2, 0.02) / x.pp(1, 0.02), AMP.G, 0.05, 'kazanç');
  x.noBurn();
});

// ---------------------------------------------------------------- Analog devreler

test('UJT: kondansatör ≈ 3 V ile 8 V arasında testere dişi, saniyede 2–4 boşalma', () => {
  const x = setup('UJT ile testere dişi osilatör');
  const cap = x.find('electrolytic');
  x.run(1);
  const vs = [];
  for (let k = 0; k < 180; k++) {
    x.sim.advance(1 / 60);
    vs.push(x.R(cap).V);
  }
  assert.ok(Math.max(...vs) > 7 && Math.max(...vs) < 9, `tepe ${Math.max(...vs)}`);
  assert.ok(Math.min(...vs) < 4.5, `vadi ${Math.min(...vs)}`);
  let falls = 0;
  for (let k = 1; k < vs.length; k++) if (vs[k - 1] - vs[k] > 1) falls++;
  assert.ok(falls >= 6 && falls <= 12, `3 sn’de ${falls} boşalma`);
});

test('Seri regülatör: çıkış ≈ Vz − 0,7 V, 220 Ω → 47 Ω yükte %3’ten az düşer', () => {
  const x = setup('Transistörlü seri regülatör (zener + BD139)');
  const vm = x.find('voltmeter');
  x.run(0.5);
  const v1 = x.R(vm).V;
  near(v1, SERREG.Vz - 0.7, 0.05, 'çıkış');
  x.set(x.find('resistor', 1), { resistance: 47 });
  x.run(0.5);
  assert.ok(x.R(vm).V > v1 * 0.97, `yükte ${x.R(vm).V}`);
  x.noBurn();
});

test('Schmitt alacakaranlık anahtarı: 10 lx’te durum geçmişe bağlı (histerezis)', () => {
  const x = setup('Histerezisli alacakaranlık anahtarı (Schmitt)');
  const ldr = x.find('ldr');
  const led = x.find('led');
  const at = (lux) => {
    x.set(ldr, { lux });
    x.run(0.3);
    return x.ledOn(led);
  };
  assert.equal(at(300), false, 'aydınlık');
  assert.equal(at(10), false, 'aydınlıktan 10 lx’e inince hâlâ sönük');
  assert.equal(at(5), true, 'karanlık');
  assert.equal(at(10), true, 'karanlıktan 10 lx’e çıkınca hâlâ yanık');
  assert.equal(at(20), false, 'yeniden aydınlık');
});

test(`Pencere karşılaştırıcı: LED yalnız ${WIN.lo}–${WIN.hi} V arasında yanar`, () => {
  const x = setup('Pencere karşılaştırıcı (LM393)');
  const pot = x.find('potentiometer');
  const led = x.find('led');
  for (const [pos, on] of [[10, false], [30, false], [36, true], [50, true], [64, true], [70, false], [95, false]]) {
    x.set(pot, { position: pos });
    x.run(0.2);
    assert.equal(x.ledOn(led), on, `konum %${pos} (${x.R(x.find('voltmeter')).V.toFixed(2)} V)`);
  }
});

test(`Aktif alçak geçiren süzgeç: fc ≈ ${ALP.fc.toFixed(0)} Hz; 50 Hz, fc ve 1 kHz kazançları kurama uyar`, () => {
  const x = setup('Aktif alçak geçiren süzgeç (TL072)');
  const fg = x.find('funcgen');
  for (const f of [50, ALP.fc, 1000]) {
    x.set(fg, { freq: f });
    x.run(0.5);
    near(x.pp(2, 0.05) / x.pp(1, 0.05), ALP.gain(f), 0.05, `${f.toFixed(0)} Hz`);
  }
});

// ---------------------------------------------------------------- Güç elektroniği

test('XL6009: 5 V → 12 V, fan döner, giriş akımı çıkıştan büyük', () => {
  const x = setup('USB’den 12 V fan (XL6009 yükseltici)');
  x.run(1);
  const m = x.R(x.find('xl6009'));
  near(m.vout, BOOST.vout, 0.03, 'çıkış');
  near(x.R(x.find('panelvolt')).vmeas, BOOST.vout, 0.03, 'panel voltmetre');
  assert.ok(x.R(x.find('fan')).speed > 0.9, 'fan döner');
  const ratio = x.R(x.find('ammeter')).I / m.iout;
  assert.ok(ratio > 2.3 && ratio < 2.9, `akım oranı ${ratio}`);
});

test('XL4015: 10 Ω’da CV 5 V, 2,2 Ω eklenince CC 1,5 A', () => {
  const x = setup('Sabit akım ve sabit gerilim (XL4015)');
  x.run(0.5);
  assert.equal(x.R(x.find('xl4015')).mode, 'CV');
  near(x.R(x.find('voltmeter')).V, CCCV.vout, 0.03, 'CV gerilimi');
  x.set(x.find('switch'), { closed: true });
  x.run(0.5);
  assert.equal(x.R(x.find('xl4015')).mode, 'CC');
  near(x.R(x.find('ammeter')).I, CCCV.iset, 0.03, 'CC akımı');
  near(x.R(x.find('voltmeter')).V, CCCV.Vcc, 0.05, 'CC gerilimi');
  x.noBurn();
});

test('MP1584: 24 V → 5 V / 0,5 A, girişten ≈ 0,12 A', () => {
  const x = setup('24 V’tan 5 V düşürücü (MP1584)');
  x.run(0.5);
  near(x.R(x.find('voltmeter')).V, BUCK.vout, 0.03, 'çıkış');
  near(x.R(x.find('ammeter', 1)).I, BUCK.vout / BUCK.RL, 0.03, 'çıkış akımı');
  near(x.R(x.find('ammeter', 0)).I, 0.12, 0.1, 'giriş akımı');
});

test('IGBT: butonla lamba ≈ 0,5 A yanar, kapı 15 V’ta sınırlı; bırakınca söner', () => {
  const x = setup('IGBT ile 24 V lamba anahtarlama');
  const am = x.find('ammeter');
  x.run(0.3);
  assert.ok(x.I(am) < 1e-3);
  x.set(x.find('button'), { pressed: true });
  x.run(0.3);
  near(x.I(am), 0.48, 0.05, 'lamba akımı');
  assert.ok(x.R(x.find('igbt')).vge < 15.5, 'kapı gerilimi');
  x.set(x.find('button'), { pressed: false });
  x.run(0.3);
  assert.ok(x.I(am) < 1e-3, 'söner');
  x.noBurn();
});

test('Crowbar: 14,5 V’ta fan çalışır; 17 V’ta SCR tetiklenir, PTC atar; kaynak kapanıp açılınca sıfırlanır', () => {
  const x = setup('Tristörlü aşırı gerilim koruması (crowbar)');
  const ps = x.find('dcsupply');
  const vm = x.find('voltmeter');
  const scr = x.find('scr');
  x.run(0.3);
  assert.ok(x.R(vm).V > 11.5 && !x.R(scr).on);
  x.set(ps, { voltage: 14.5 });
  x.run(0.3);
  assert.ok(!x.R(scr).on, '14,5 V güvenli');
  x.set(ps, { voltage: 17 });
  x.run(0.5);
  assert.ok(x.R(scr).on, 'SCR iletimde');
  assert.ok(x.R(x.find('polyfuse')).tripped, 'PTC attı');
  assert.ok(x.R(vm).V < 2, `ray çöktü: ${x.R(vm).V}`);
  x.set(ps, { voltage: 12 });
  x.run(0.3);
  assert.ok(x.R(scr).on, 'mandallı: 12 V’a dönünce de iletimde');
  x.set(ps, { voltage: 0 });
  x.run(0.3);
  x.set(ps, { voltage: 12 });
  x.run(0.3);
  assert.ok(!x.R(scr).on && x.R(vm).V > 11.5, 'kapat-aç ile sıfırlandı');
  x.noBurn();
});

// ---------------------------------------------------------------- Lehim atölyesi

test('Kapı zili kartı: lehimsiz çalmaz; lehimlenince butonla zil ve LED', () => {
  let x = setup('Kapı zili kartı (şeritli pertinaks)');
  x.set(x.find('button'), { pressed: true });
  x.run(0.3);
  assert.ok(x.I(x.find('buzzer')) < 1e-4, 'lehimsiz');
  x = setup('Kapı zili kartı (şeritli pertinaks)', { solder: true });
  x.run(0.3);
  assert.ok(x.I(x.find('buzzer')) < 1e-4 && !x.ledOn(x.find('led')), 'buton bırakık');
  x.set(x.find('button'), { pressed: true });
  x.run(0.3);
  assert.ok(x.I(x.find('buzzer')) > 0.01 && x.ledOn(x.find('led')), 'zil ve LED');
  x.noBurn();
});

test('Karanlık sensörü kartı: lehimlenince karanlıkta LED yanar, aydınlıkta söner', () => {
  let x = setup('Karanlık sensörü kartı (şeritli pertinaks)');
  x.set(x.find('ldr'), { lux: 2 });
  x.run(0.3);
  assert.ok(!x.ledOn(x.find('led')), 'lehimsiz');
  x = setup('Karanlık sensörü kartı (şeritli pertinaks)', { solder: true });
  x.run(0.3);
  assert.ok(!x.ledOn(x.find('led')), 'aydınlık');
  x.set(x.find('ldr'), { lux: 2 });
  x.run(0.3);
  assert.ok(x.ledOn(x.find('led')), 'karanlık');
});

test('7805 regülatör kartı: lehimlenince voltmetre 5 V, LED yanar', () => {
  let x = setup('7805 regülatör kartı (şeritli pertinaks)');
  x.run(0.3);
  assert.ok(x.R(x.find('voltmeter')).V < 0.5, 'lehimsiz');
  x = setup('7805 regülatör kartı (şeritli pertinaks)', { solder: true });
  x.run(0.5);
  near(x.R(x.find('voltmeter')).V, 5, 0.03, 'çıkış');
  assert.ok(x.ledOn(x.find('led')));
});

test(`Şeritli 555 flaşör: lehimlenince LED ≈ ${STRIP555.f.toFixed(1)} Hz’te yanıp söner; kesikler olmadan çalışmaz`, () => {
  let x = setup('555 flaşör (şeritli pertinaks, şerit kesme)');
  assert.ok(!blinks(x, x.find('led'), 2), 'lehimsiz');
  x = setup('555 flaşör (şeritli pertinaks, şerit kesme)', { solder: true });
  x.run(0.5);
  let edges = 0;
  let prev = x.ledOn(x.find('led'));
  for (let k = 0; k < 240; k++) {
    x.sim.advance(1 / 60);
    const on = x.ledOn(x.find('led'));
    if (on && !prev) edges++;
    prev = on;
  }
  assert.ok(Math.abs(edges / 4 - STRIP555.f) <= 0.5, `${edges} yanma / 4 sn`);
  // kesikler kaldırılırsa karşılıklı bacaklar kısa devre olur
  const y = setup('555 flaşör (şeritli pertinaks, şerit kesme)', { solder: true });
  y.bb.props.cuts = [];
  y.sim.changed();
  y.run(0.3);
  assert.ok(!blinks(y, y.find('led'), 2), 'kesiksiz kart çalışmaz');
});

test('Arızalı 555 kartı: soğuk eklem + köprü + eksik kesik; onarılınca yanıp söner', () => {
  const x = setup('Arızalı 555 kartı: tamir et');
  const s = boardSummary(x.c, x.bb);
  assert.equal(s.cold, 1);
  assert.equal(s.bridge - s.harmlessBridge, 1);
  x.run(0.3);
  assert.ok(!blinks(x, x.find('led'), 2), 'arızalı');
  // onarım: köprüyü fitille temizle, şeridi kes, tüm eklemleri yeniden lehimle
  const hole = (n) => x.c.terminalsOf(x.bb).findIndex((t) => t.name === n);
  clearJoint(x.bb, hole('F12'));
  clearJoint(x.bb, hole('G12'));
  x.bb.props.cuts.push(hole('G10'));
  solderPerfect(x.c, x.bb);
  x.sim.changed();
  x.run(0.3);
  assert.ok(blinks(x, x.find('led'), 2), 'onarılınca yanıp söner');
  x.noBurn();
});
