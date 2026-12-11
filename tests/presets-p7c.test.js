// p7c — projesi olmayan derslere projeler: 19.2/19.5 ve 22.1–22.5 için föylü üniversite deneyleri, 20.1 için robot
// dünyası projesi, 21.x drone dersleri için masa devreleri. Her proje kurulur, 2 s hatasız çalışır ve dersin
// büyüklüğü ölçülerek doğrulanır; föydeki "Simülasyon" sütunu (P7C_SIM) ölçümle tutarlıdır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/presets-p7c.js';
import { PROJECTS, META as ALL_META, projectInfo } from '../src/projects.js';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { createWorld } from '../src/robot/world.js';
import { autoMap, advanceWithRobot, worldOpts, applyMotors } from '../src/robot/bind.js';
import { speedAt, PWM_START } from '../src/lessons/l20.js';

const { PROJECTS: MINE, META, UNI_META, EN, P7C_SIM: S } = M;
const UNI = ['Üniversite: analog elektronik ve devre teorisi', 'Üniversite: güç elektroniği ve kontrol', 'Üniversite: sayısal ve gömülü sistemler'];

function setup(name) {
  const p = MINE.find((q) => q.name === name);
  assert.ok(p, name);
  const c = p.build();
  const sim = new Simulation(c);
  const run = (s, each) => {
    for (let k = 0; k < Math.round(s * 60); k++) {
      sim.advance(1 / 60);
      each?.(k / 60);
    }
  };
  const lab = (l) => {
    const x = c.components.find((q) => q.label === l);
    assert.ok(x, `${name}: ${l} etiketli parça`);
    return x;
  };
  const find = (type, i = 0) => c.components.filter((x) => x.type === type)[i];
  const R = (comp) => sim.result.comp.get(comp.id);
  const read = (l) => R(lab(l)).reading?.value ?? R(lab(l)).V;
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const board = c.components.find((x) => getPart(x.type).board);
  const out = () => sim.states.get(board.id).serial.join('');
  const ledOn = (l) => Math.abs(R(lab(l)).I ?? 0) > 0.003;
  const angle = (l) => R(lab(l)).angle;
  return { c, sim, run, lab, find, R, read, set, out, ledOn, angle, board };
}

const near = (a, b, tol, m) => assert.ok(Number.isFinite(a) && Math.abs(a - b) <= tol * Math.abs(b), `${m}: ${a} ≉ ${b} (±%${tol * 100})`);
const nearAbs = (a, b, tol, m) => assert.ok(Number.isFinite(a) && Math.abs(a - b) <= tol, `${m}: ${a} ≉ ${b} (±${tol})`);
const nums = (s, re) => [...s.matchAll(re)].map((m) => parseFloat(m[1]));

test('p7c: adlar benzersiz, gruplar mevcut, META/föy/ders/EN eksiksiz', () => {
  const groups = new Set(PROJECTS.filter((p) => !MINE.includes(p)).map((p) => p.group));
  const others = new Set(PROJECTS.filter((p) => !MINE.includes(p)).map((p) => p.name));
  const ids = new Set(LESSONS.map((l) => l.id));
  for (const p of MINE) {
    assert.ok(groups.has(p.group), `${p.name}: grup ${p.group}`);
    assert.ok(!others.has(p.name), `${p.name}: başka bir projeyle aynı ad`);
    assert.ok(PROJECTS.includes(p), `${p.name} projects.js’te`);
    const isUni = UNI.includes(p.group);
    const m = isUni ? UNI_META[p.name] : META[p.name];
    assert.ok(m, `${p.name} META`);
    assert.ok(!(isUni ? META[p.name] : UNI_META[p.name]), `${p.name} yalnız bir META’da`);
    assert.ok(ALL_META[p.name]?.desc === m.desc, `${p.name} projects.js META`);
    assert.ok([1, 2, 3].includes(m.lvl), `${p.name} lvl`);
    assert.ok(ids.has(m.lesson), `${p.name}: ders ${m.lesson}`);
    assert.ok(m.desc.length > 40 && /\d/.test(m.desc), `${p.name} açıklama`);
    assert.ok(EN[p.name] && EN[m.desc], `${p.name} İngilizce`);
    assert.ok(projectInfo(p).total > 0, `${p.name} malzeme listesi`);
    assert.ok(!/NaN|undefined|Infinity/.test(m.desc + EN[m.desc]), `${p.name}: hesaplanmamış değer`);
    if (p.group === 'Robotlar') assert.ok(p.robot?.track, `${p.name}: robot pisti`);
    if (!isUni) continue;
    assert.ok(/^l(19|22)-/.test(m.lesson), `${p.name}: seviye 14+ ders`);
    const r = m.report;
    assert.ok(r.aim.length > 30, `${p.name} amaç`);
    assert.ok(r.theory.length >= 3 && r.theory.length <= 6, `${p.name} kuram`);
    assert.ok(r.design.length >= 3 && r.design.length <= 8 && r.design.every((row) => row.length === 3 && row.every((s) => s.length)), `${p.name} tasarım`);
    assert.ok(r.procedure.length >= 5 && r.procedure.length <= 8, `${p.name} yöntem`);
    assert.ok(r.expected.length >= 3 && r.expected.every((row) => row.length === 3 && row.every((s) => s.length)), `${p.name} beklenen`);
    assert.deepEqual(r.expected[0], ['Ölçüm', 'Kuram', 'Simülasyon']);
    assert.ok(r.questions.length >= 4 && r.questions.length <= 6, `${p.name} sorular`);
    const all = JSON.stringify([r.theory, r.design, r.expected, m.desc]);
    assert.ok(!/\d\.\d/.test(all), `${p.name}: ondalık virgül kullanılmalı`);
    assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(r)), `${p.name}: hesaplanmamış değer`);
  }
  // her hedef ders en az bir proje aldı
  const want = ['l19-sayici', 'l19-pid', 'l22-yukleme', 'l22-belirsizlik', 'l22-osiloskop', 'l22-ikikapili', 'l20-motor', 'l21-pid', 'l21-gorev', 'l21-engel', 'l21-platform', 'l21-aski', 'l21-yasak', 'l21-hat', 'l21-kule', 'l21-ikmal'];
  const got = new Set(Object.values({ ...META, ...UNI_META }).map((m) => m.lesson));
  for (const id of want) assert.ok(got.has(id), `${id} projesiz`);
});

test('p7c: hepsi 2 s hatasız, yanmadan çalışır; masa projeleri masada ve aralıklı', () => {
  for (const p of MINE) {
    const x = setup(p.name);
    x.run(2);
    const r = x.sim.result;
    assert.equal(r.ok, true, `${p.name} çözüldü`);
    for (const k of x.c.components) {
      if (getPart(k.type).board) assert.equal(x.sim.states.get(k.id)?.error ?? null, null, `${p.name}: ${x.sim.states.get(k.id)?.error?.message}`);
      assert.ok(!k.props.burned && !k.props.blown, `${p.name}: ${k.label || k.type} yandı`);
    }
    const bad = (r.warnings || []).filter((w) => /çözülemedi|Kısa devre|zarar|aşırı|besleme|sigorta/.test(w));
    assert.deepEqual(bad, [], p.name);
    if (p.robot) continue;
    for (const k of x.c.components) {
      assert.ok(Math.abs(k.pos.x) <= 16 && Math.abs(k.pos.z) <= 10, `${p.name}: ${k.label} masada`);
      for (const o of x.c.components) if (o !== k) assert.ok(Math.hypot(k.pos.x - o.pos.x, k.pos.z - o.pos.z) >= 3, `${p.name}: ${k.label} ↔ ${o.label} çok yakın`);
    }
  }
});

// ------------------------------------------------------------------ üniversite

test('mod-3 sayıcı: 00 → 01 → 10 dizisi, Q1 = f/3, görev oranı 1/3', () => {
  const { MOD3 } = M;
  const x = setup('Mod-3 senkron sayıcı: ÷3 frekans bölücü (74HC74 + 74HC08)');
  const seq = [];
  const rises = [];
  let hi = 0;
  let n = 0;
  let last = '';
  x.run(7, (t) => {
    const q = `${+x.ledOn('Q1 (÷3)')}${+x.ledOn('Q0')}`;
    if (t > 1 && q[0] === '1') hi++;
    if (t > 1) n++;
    if (q !== last) {
      seq.push(q);
      if (q[0] === '1' && t > 0.5) rises.push(t);
      last = q;
    }
  });
  assert.ok(!seq.includes('11'), 'kullanılmayan durum görülmedi');
  const s = seq.join('→');
  assert.ok(s.includes('00→01→10→00→01→10→00'), s);
  const f = (rises.length - 1) / (rises.at(-1) - rises[0]);
  near(f, MOD3.fout, 0.03, 'f_çıkış');
  near(f, S.mod3.f, 0.03, 'föy f');
  near((hi / n) * 100, MOD3.duty * 100, 0.06, 'görev oranı');
  near((hi / n) * 100, S.mod3.duty, 0.06, 'föy görev oranı');
  // kendini düzeltme: sonraki durum tablosu 11 → 10 → 00
  assert.equal(MOD3.next(3), 2);
  assert.equal(MOD3.next(MOD3.next(3)), 0);
});

test('PI bozucu bastırma: PI hatayı sıfırlar, yalnız P’de bozucu kalıcı hata bırakır', () => {
  const { DIST } = M;
  const x = setup('PI ile bozucu bastırma: anahtarlı yükte RC tesis');
  const last = () => {
    const ys = nums(x.out().slice(-400), /y:(\d+)/g);
    const us = nums(x.out().slice(-400), /u:(\d+)/g);
    return { y: ys.at(-1), u: us.at(-1) };
  };
  x.run(4);
  let r = last();
  nearAbs(r.y, DIST.r, 3, 'PI y');
  near(r.u, DIST.u(DIST.K0), 0.04, 'PI u');
  nearAbs(r.y, S.dist.y0, 3, 'föy y0');
  nearAbs(r.u, S.dist.u0, 4, 'föy u0');
  x.set(x.lab('Bozucu yük'), { closed: true });
  x.run(4);
  r = last();
  nearAbs(r.y, DIST.r, 3, 'PI y (bozucu)');
  near(r.u, DIST.u(DIST.Kd), 0.04, 'PI u (bozucu)');
  nearAbs(r.u, S.dist.ud, 4, 'föy ud');
  x.set(x.lab('Bozucu yük'), { closed: false });
  x.set(x.lab('PI / P'), { toB: true });
  x.run(4);
  r = last();
  near(r.y, DIST.yP(DIST.K0), 0.03, 'P y');
  nearAbs(r.y, S.dist.yp0, 4, 'föy yp0');
  x.set(x.lab('Bozucu yük'), { closed: true });
  x.run(4);
  r = last();
  near(r.y, DIST.yP(DIST.Kd), 0.03, 'P y (bozucu)');
  nearAbs(r.y, S.dist.ypd, 4, 'föy ypd');
  near(x.read('y (V)'), (r.y * 5) / 1023, 0.02, 'multimetre');
});

test('tampon: doğrudan yük ≈ %34 eksik okur, izleyici üzerinden ≈ 5 V', () => {
  const { BUF } = M;
  const x = setup('Tampon op-amp ile yükleme hatasını giderme');
  x.run(0.2);
  near(x.read('V_A (doğrudan)'), BUF.vDirect, 0.005, 'V_A');
  near(x.read('V_A (doğrudan)'), S.buf.vDirect, 0.005, 'föy V_A');
  near(x.read('V_B (tamponlu)'), BUF.vBuf, 0.01, 'V_B');
  near(x.read('V_B (tamponlu)'), S.buf.vBuf, 0.01, 'föy V_B');
  x.set(x.lab('Yük (A)'), { closed: false });
  x.run(0.2);
  near(x.read('V_A (doğrudan)'), BUF.vOpen, 0.002, 'V_A açık');
  near(x.read('V_A (doğrudan)'), S.buf.vOpen, 0.002, 'föy V_A açık');
});

test('tolerans taraması: dört örnek farklı, hepsi en kötü durum bandında, simülatörün sapmasıyla aynı', () => {
  const { TOL, tolActual } = M;
  const x = setup('Tolerans taraması: seri üretimden dört bölücü');
  assert.equal(x.c.settings.tolerances, true);
  x.run(0.2);
  const v = [1, 2, 3, 4].map((i) => x.read(`V${i}`));
  assert.ok(new Set(v.map((a) => a.toFixed(3))).size === 4, `örnekler farklı: ${v}`);
  for (let i = 0; i < 4; i++) {
    assert.ok(v[i] >= TOL.wcLo && v[i] <= TOL.wcHi, `V${i + 1} = ${v[i]} bant dışında`);
    const r1 = tolActual(x.lab(`R1-${i + 1}`).id, TOL.R, TOL.t);
    const r2 = tolActual(x.lab(`R2-${i + 1}`).id, TOL.R, TOL.t);
    near(v[i], (TOL.Vs * r2) / (r1 + r2), 0.002, `V${i + 1} hesap`);
    nearAbs(v[i], S.tol.v[i], 0.01, `föy V${i + 1}`);
  }
  nearAbs(Math.min(...v), S.tol.min, 0.01, 'föy min');
  nearAbs(Math.max(...v), S.tol.max, 0.01, 'föy max');
});

test('darbe dalgası: V_ort = D·V_p, V_rms = V_p·√D (D = %25 ve %50)', () => {
  const { DUTY } = M;
  const x = setup('Darbe dalgasında görev oranı, ortalama ve gerçek RMS');
  x.run(1.5);
  near(x.read('V_ort (C üzerinde)'), DUTY.avg(0.25), 0.05, 'V_ort');
  near(x.read('V_rms (V∿)'), DUTY.rms(0.25), 0.02, 'V_rms');
  near(x.read('V_ort (C üzerinde)'), S.duty.avg, 0.05, 'föy V_ort');
  near(x.read('V_rms (V∿)'), S.duty.rms, 0.02, 'föy V_rms');
  x.set(x.find('funcgen'), { duty: 50 });
  x.run(1.5);
  near(x.read('V_ort (C üzerinde)'), DUTY.avg(0.5), 0.05, 'V_ort %50');
  near(x.read('V_rms (V∿)'), DUTY.rms(0.5), 0.02, 'V_rms %50');
  near(x.read('V_ort (C üzerinde)'), S.duty.avg50, 0.05, 'föy V_ort %50');
  near(x.read('V_rms (V∿)'), S.duty.rms50, 0.02, 'föy V_rms %50');
});

test('Wien ağı: f₀’da |H| = 1/3, f₀/4 ve 4f₀’da düşük ve eşit', () => {
  const { WIEN } = M;
  const x = setup('Wien ağı: f₀’da 1/3 kazanç ve sıfır faz');
  const fg = x.find('funcgen');
  const g = () => x.read('V₂ (RMS)') / x.read('V₁ (RMS)');
  x.run(0.6);
  const f0 = fg.props.freq;
  near(g(), WIEN.H(f0), 0.02, '|H(f₀)|');
  near(g(), S.wien.g0, 0.02, 'föy g0');
  x.set(fg, { freq: Math.round(f0 / 4) });
  x.run(0.6);
  near(g(), WIEN.H(Math.round(f0 / 4)), 0.03, '|H(f₀/4)|');
  near(g(), S.wien.gLo, 0.03, 'föy gLo');
  x.set(fg, { freq: f0 * 4 });
  x.run(0.6);
  near(g(), WIEN.H(f0 * 4), 0.04, '|H(4f₀)|');
  near(g(), S.wien.gHi, 0.04, 'föy gHi');
});

// ------------------------------------------------------------------ robot

test('motor karakteristiği: kalkış eşiğinin altında durur, üstünde hız ders modeline uyar', () => {
  const { MOTOR_STEPS, MOTOR_FIT } = M;
  const p = MINE.find((q) => q.robot);
  const c = p.build();
  const sim = new Simulation(c);
  const map = autoMap(c);
  const w = createWorld(p.robot.track, worldOpts(map));
  applyMotors(w, c, map);
  let span = 0;
  for (let k = 0; k < 16 * 25 && !w.done(); k++) {
    advanceWithRobot(sim, 1 / 25, w, c, map, { budgetMs: 1e9 });
    span = Math.max(span, Math.abs(w.robot.x));
  }
  const st = sim.states.get(c.components[0].id);
  assert.equal(st.error ?? null, null, st.error?.message);
  const out = st.serial.join('');
  assert.ok(out.includes('Tarama bitti'), out);
  const v = nums(out, /hiz:([\d.]+)/g);
  assert.equal(v.length, MOTOR_STEPS.length);
  MOTOR_STEPS.forEach((pwm, i) => {
    if (pwm < PWM_START) assert.equal(v[i], 0, `PWM ${pwm} dönmemeli`);
    else near(v[i], speedAt(pwm), 0.08, `PWM ${pwm} hızı`);
  });
  for (let i = 3; i < v.length; i++) assert.ok(v[i] > v[i - 1], 'hız PWM ile artar');
  nearAbs(PWM_START, MOTOR_FIT.start, 1, 'açıklamadaki kalkış eşiği');
  nearAbs(speedAt(100), MOTOR_FIT.v100, 1, 'açıklamadaki 100 PWM hızı');
  nearAbs(speedAt(255), MOTOR_FIT.v255, 1, 'açıklamadaki 255 PWM hızı');
  assert.ok(span < 100, `robot alanın ortasında kalır (${span} cm)`);
});

// ------------------------------------------------------------------ drone masa devreleri

test('PID tezgâhı: aşma ayrık modelle aynı, Kd kısılınca büyür, servo açıyı izler', () => {
  const { PIDB } = M;
  const x = setup('Tek eksen PID tezgâhı: potlarla P–D ayarı');
  x.run(6.5);
  const os = nums(x.out(), /asim %([\d.]+)/g);
  assert.ok(os.length >= 2, x.out().slice(-300));
  nearAbs(os[1], PIDB.osDiscrete, 0.6, 'aşma (ayrık model)');
  nearAbs(os[1], PIDB.os, 1.5, 'aşma (sürekli kuram)');
  const a = nums(x.out().slice(-200), /aci:(-?[\d.]+)/g).at(-1);
  nearAbs(x.angle('Yatış açısı'), 90 + a, 3, 'servo');
  x.set(x.lab('Kd'), { position: 10 });
  x.run(6.2);
  const os2 = nums(x.out(), /asim %([\d.]+)/g);
  assert.ok(os2.at(-1) > 2 * os[1], `Kd düşükken aşma büyür: ${os2.at(-1)}`);
});

test('görev durum makinesi: plan süresi, yük bırakma ve iniş', () => {
  const { MIS } = M;
  const x = setup('Görev durum makinesi: kalkış, ara noktalar, iniş');
  // gerçek zaman çizelgesi: görev saati / hızlandırma
  const tk = MIS.wait / MIS.speedup;
  const t1 = tk + MIS.h / MIS.vz / MIS.speedup;
  const tDrop = t1 + (MIS.legs[0] + MIS.legs[1]) / MIS.v / MIS.speedup;
  const tEnd = tk + MIS.tTotal / MIS.speedup;
  x.run(tk / 2);
  near(nums(x.out(), /yol ([\d.]+) m/g)[0], MIS.dist, 0.01, 'rota');
  near(nums(x.out(), /sure ([\d.]+) s/g)[0], MIS.tTotal, 0.01, 'plan süresi');
  assert.ok(x.ledOn('Bekle / indi'));
  x.run((tk + t1) / 2 - tk / 2);
  assert.ok(x.out().includes('KALKIS') && x.ledOn('Kalkış / iniş'), 'kalkış');
  x.run(t1 + 0.2 - (tk + t1) / 2);
  assert.ok(x.out().includes('GIT 1') && x.ledOn('Seyir'), 'seyir');
  assert.ok(!x.out().includes('YUK'), 'yük henüz bırakılmadı');
  x.run(tDrop + 0.4 - t1 - 0.2);
  assert.ok(x.out().includes('YUK BIRAKILDI'), 'yük');
  nearAbs(x.angle('Yük kancası'), 90, 5, 'kanca açık');
  x.run(tEnd + 0.3 - tDrop - 0.4);
  assert.ok(x.out().includes('INDI') && x.ledOn('Bekle / indi'), x.out());
  near(nums(x.out(), /gorev suresi ([\d.]+)/g)[0], MIS.tTotal, 0.01, 'görev süresi');
});

test('ToF durma mesafesi: engel uzaklığına göre yeşil, sarı, kırmızı + buzzer', () => {
  const { BRK } = M;
  const x = setup('ToF ile hıza bağlı durma mesafesi uyarısı');
  const tof = x.find('vl53l0x');
  x.run(0.5);
  const v = BRK.v(BRK.pot);
  nearAbs(nums(x.out(), /dDur:([\d.]+)/g).at(-1), BRK.d(v), 0.01, 'd_dur');
  assert.ok(x.ledOn('Güvenli') && !x.ledOn('Dur'));
  x.set(tof, { distance: Math.round((BRK.d(v) + BRK.margin / 2) * 1000) });
  x.run(0.4);
  assert.ok(x.ledOn('Yavaşla') && !x.ledOn('Güvenli') && !x.ledOn('Dur'), 'sarı');
  x.set(tof, { distance: Math.round((BRK.d(v) / 2) * 1000) });
  x.run(0.4);
  assert.ok(x.ledOn('Dur') && x.out().endsWith('DUR'), 'kırmızı');
  x.set(x.lab('Hız'), { position: 5 });
  x.run(0.4);
  assert.ok(!x.ledOn('Dur'), 'yavaşta aynı uzaklık güvenli');
});

test('lidar bırakma: eşiğin üstünde kanca kapalı, altında üç ölçümden sonra açılır', () => {
  const { DROP } = M;
  const x = setup('Lidarla güvenli bırakma yüksekliği ve kanca');
  x.run(1);
  assert.ok(x.out().includes(`Esik: ${Math.floor(DROP.hMax * 1000)} mm`), x.out().slice(0, 80));
  nearAbs(nums(x.out(), /carpma:([\d.]+)/g).at(-1), DROP.v(0.8), 0.01, 'çarpma hızı');
  nearAbs(x.angle('Kanca'), 0, 3, 'kapalı');
  x.set(x.find('vl53l0x'), { distance: 100 });
  x.run(1);
  assert.ok(x.out().includes('BIRAK'), 'bırakıldı');
  nearAbs(x.angle('Kanca'), 90, 5, 'açık');
});

test('askılı yük: ölçülen periyot 2π√(L/g), sönümden sonra hazır LED’i', () => {
  const { PEND } = M;
  const x = setup('Askılı yük sarkacı: periyot ve salınım bekleme');
  const L = PEND.L(PEND.pot);
  x.run(9);
  const T = nums(x.out(), /T olculen = ([\d.]+)/g);
  assert.ok(T.length >= 1, x.out());
  near(T[0], PEND.T(L), 0.03, 'periyot');
  const amp = nums(x.out(), /genlik = ([\d.]+)/g);
  const a0 = PEND.amp0(L);
  assert.ok(amp[0] < a0 && amp[0] > 0.7 * a0, `ilk salınım genliği ${amp[0]} (sönümsüz ${a0})`);
  assert.ok(!x.ledOn('Bırakmaya hazır'));
  x.run(40);
  const amp2 = nums(x.out(), /genlik = ([\d.]+)/g);
  assert.ok(amp2.at(-1) < PEND.ready && x.ledOn('Bırakmaya hazır'), `genlik ${amp2.at(-1)}`);
});

test('BFS: en kısa yol JS BFS ile aynı uzunlukta, matris yasak hücreleri gösterir', () => {
  const { BFS, GRID } = M;
  const x = setup('BFS yol planlama: 8×8 LED matriste yasak bölgeler');
  x.run(1);
  assert.equal(nums(x.out(), /Yol uzunlugu: (\d+)/g)[0], BFS.steps);
  assert.equal(nums(x.out(), /Acilan hucre: (\d+)/g)[0], BFS.visited);
  const cells = [...x.out().matchAll(/(\d),(\d) /g)].map((m) => +m[1] * 8 + +m[2]);
  assert.deepEqual(cells.reverse(), BFS.path);
  for (const k of BFS.path) assert.equal(GRID[Math.floor(k / 8)][k % 8], '0', 'yol yasak hücreden geçmez');
  const st = x.sim.states.get(x.board.id).max7219;
  const rows = [...st.values()][0].devs[0].rows;
  rows.forEach((r, i) => assert.equal(r & parseInt(GRID[i], 2), parseInt(GRID[i], 2), `satır ${i}`));
});

test('ileri bakış: ψ = atan2(−e, L), servo ψ’yi gösterir, büyük sapmada hat kayıp', () => {
  const { LINE } = M;
  const x = setup('İleri bakışlı hat takibi: sapmadan dümen açısı');
  x.run(1);
  const e = LINE.e(LINE.pot);
  nearAbs(nums(x.out(), /psi:(-?[\d.]+)/g).at(-1), LINE.psi(e), 0.15, 'ψ');
  nearAbs(x.angle('Dümen (ψ)'), 90 + LINE.psi(e), 2, 'servo');
  nearAbs(nums(x.out(), /gorus:([\d.]+)/g).at(-1), LINE.w, 0.1, 'görüş genişliği');
  assert.ok(!x.ledOn('Hat kayıp'));
  x.set(x.lab('Yan sapma'), { position: 50 });
  x.run(0.5);
  assert.ok(x.ledOn('Hat ortada'));
  nearAbs(x.angle('Dümen (ψ)'), 90, 2, 'ortada düz');
});

test('kule: kutupsal noktalar ve atan2 yönü, iki kat', () => {
  const { TOWER } = M;
  const x = setup('Kule çevresinde kutupsal ara noktalar ve kamera yönü');
  x.run(7);
  const xs = nums(x.out(), /x=(-?[\d.]+)/g);
  const ys = nums(x.out(), /y=(-?[\d.]+)/g);
  const yaw = nums(x.out(), /yaw=(-?[\d.]+)/g);
  assert.ok(x.out().includes('Denetim bitti'), x.out().slice(-200));
  assert.equal(xs.length, TOWER.n * TOWER.z.length);
  for (let i = 0; i < xs.length; i++) {
    const p = TOWER.pt(i % TOWER.n);
    nearAbs(xs[i], p.x, 0.01, `x${i}`);
    nearAbs(ys[i], p.y, 0.01, `y${i}`);
    nearAbs(Math.abs(yaw[i]), Math.abs(p.yaw), 0.1, `yaw${i}`);
    nearAbs(Math.hypot(xs[i] - TOWER.cx, ys[i] - TOWER.cy), TOWER.R, 0.02, 'yarıçap');
  }
});

test('rüzgâr: ortalama rüzgâr anemometre eğrisinden, sürüklenme = w·h/v', () => {
  const { WIND } = M;
  const x = setup('Rüzgârda bırakma noktası: anemometre ortalaması');
  x.run(4);
  const w = nums(x.out(), /ruzgar ort:([\d.]+)/g);
  const d = nums(x.out(), /surukleme:([\d.]+)/g);
  assert.ok(w.length >= 3, x.out());
  const mean = w.reduce((a, b) => a + b, 0) / w.length;
  nearAbs(mean, WIND.w(WIND.pot), 0.4, 'ortalama rüzgâr');
  for (let i = 0; i < w.length; i++) nearAbs(d[i], w[i] * WIND.t, 0.1, 'sürüklenme');
  const spread = nums(x.out(), /anlik ([\d.]+)-([\d.]+)/g);
  assert.ok(spread.length > 0);
  assert.ok(!x.ledOn('Rüzgâr çok güçlü'));
  x.set(x.lab('Anemometre (0,4–2 V)'), { position: 30 });
  x.run(2);
  assert.ok(x.ledOn('Rüzgâr çok güçlü'), 'güçlü rüzgârda uyarı');
});
