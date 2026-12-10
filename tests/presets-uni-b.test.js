// Üniversite projeleri (B): güç elektroniği/kontrol ve sayısal/gömülü. Her proje kurulur, simüle edilir ve
// kuramsal büyüklüğü ölçülerek doğrulanır; föydeki "Simülasyon" sütunu (SIM) ölçümle tutarlı olmalı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UNI_B_PROJECTS, UNI_B_META, SIM, BUCK, BOOST, RECT, PIP, DAC, CNT, buckVo, buckDV, boostVo, boostDV, rectDV, piModel } from '../src/presets-uni-b.js';
import { Simulation } from '../src/sim/simulation.js';
import { scopeStats } from '../src/lessons/l26.js';

const LOG = !!process.env.UNI_LOG;
const log = (...a) => LOG && console.log(...a);

function setup(name) {
  const p = UNI_B_PROJECTS.find((q) => q.name === name);
  assert.ok(p, name);
  const c = p.build();
  const sim = new Simulation(c);
  const find = (type, i = 0) => c.components.filter((x) => x.type === type)[i];
  const all = (type) => c.components.filter((x) => x.type === type);
  const label = (l) => c.components.find((x) => x.label === l);
  const run = (s, each) => {
    for (let k = 0; k < Math.round(s * 60); k++) {
      sim.advance(1 / 60);
      if (each) each();
    }
  };
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const stats = (ch, f) => scopeStats({ sim }, find('scope'), ch, f);
  const I = (comp) => sim.result.comp.get(comp.id)?.I ?? 0;
  return { c, sim, find, all, label, run, set, stats, I };
}

/** Osiloskop kaydında ch kanalının eşik üstüne çıkış anları */
function rises(x, ch, thr) {
  const buf = x.sim.states.get(x.find('scope').id).buf;
  const out = [];
  for (let i = 1; i < buf.length; i++) if (buf[i - 1][ch] < thr && buf[i][ch] >= thr) out.push(buf[i][0]);
  return out;
}
const freqOf = (ts) => (ts.length >= 2 ? (ts.length - 1) / (ts.at(-1) - ts[0]) : 0);
const near = (a, b, rel, what) => assert.ok(Math.abs(a - b) <= rel * Math.abs(b), `${what}: ${a} ≉ ${b} (±%${rel * 100})`);

test('üniversite B: projeler gruplu, benzersiz adlı ve föyleri eksiksiz', () => {
  assert.ok(UNI_B_PROJECTS.length >= 6 && UNI_B_PROJECTS.length <= 7);
  const groups = new Set(UNI_B_PROJECTS.map((p) => p.group));
  assert.deepEqual([...groups].sort(), ['Üniversite: güç elektroniği ve kontrol', 'Üniversite: sayısal ve gömülü sistemler']);
  assert.equal(new Set(UNI_B_PROJECTS.map((p) => p.name)).size, UNI_B_PROJECTS.length);
  for (const p of UNI_B_PROJECTS) {
    const m = UNI_B_META[p.name];
    assert.ok(m, p.name);
    assert.equal(m.lvl, 3);
    assert.ok(m.desc.length > 30 && m.lesson, `${p.name} desc/lesson`);
    const r = m.report;
    assert.ok(r.aim.length > 20, `${p.name} aim`);
    assert.ok(r.theory.length >= 3, `${p.name} theory`);
    assert.ok(r.design.length >= 3 && r.design.every((row) => row.length === 3), `${p.name} design`);
    assert.ok(r.procedure.length >= 5, `${p.name} procedure`);
    assert.ok(r.expected.length >= 2 && r.expected.every((row) => row.length === 3), `${p.name} expected`);
    assert.ok(r.questions.length >= 4, `${p.name} questions`);
    const text = JSON.stringify(r);
    assert.ok(!/NaN|undefined|Infinity/.test(text), `${p.name}: föyde hesaplanmamış değer`);
  }
});

test('üniversite B: hepsi 1 sn hatasız, kısa devresiz ve yanmadan çalışır; parçalar üst üste binmez', () => {
  for (const p of UNI_B_PROJECTS) {
    const x = setup(p.name);
    x.run(1);
    const r = x.sim.result;
    assert.equal(r.ok, true, `${p.name} çözüldü`);
    for (const k of x.c.components) assert.ok(!k.props.burned && !k.props.blown, `${p.name}: ${k.type} yandı`);
    const bad = (r.warnings || []).filter((w) => /çözülemedi|Kısa devre|zarar|yetersiz/.test(w));
    assert.deepEqual(bad, [], p.name);
    for (const b of x.all('uno')) assert.ok(!x.sim.states.get(b.id)?.error, `${p.name}: program hatası ${x.sim.states.get(b.id)?.error}`);
    const ps = x.c.components.filter((k) => k.type !== 'note');
    for (const k of ps) assert.ok(Math.abs(k.pos.x) <= 17 && Math.abs(k.pos.z) <= 11, `${p.name}: ${k.type} masanın dışında`);
    for (let i = 0; i < ps.length; i++)
      for (let j = i + 1; j < ps.length; j++) {
        const d = Math.hypot(ps[i].pos.x - ps[j].pos.x, ps[i].pos.z - ps[j].pos.z);
        assert.ok(d >= 2.9, `${p.name}: ${ps[i].label || ps[i].type} ile ${ps[j].label || ps[j].type} çok yakın (${d.toFixed(1)})`);
      }
  }
});

test('buck: V_o–D bağıntısı (kayıplı model ±%5) ve çıkış dalgalanması ΔI_L/(8fC) (±%15)', () => {
  const x = setup('Ayrık buck dönüştürücü (5 kHz)');
  const fg = x.find('funcgen');
  const out = {};
  for (const D of [0.5, 0.25, 0.75]) {
    x.set(fg, { duty: D * 100 });
    x.run(0.3);
    const s = x.stats(2, BUCK.f);
    out[D] = s;
    log('buck', D, s.avg, s.pp);
    near(s.avg, buckVo(D), 0.05, `V_o (D = ${D})`);
    near(s.avg, D * BUCK.Vg, 0.15, `V_o ideal (D = ${D})`);
  }
  near(out[0.5].pp, buckDV(0.5), 0.15, 'ΔV_o');
  near(out[0.25].avg, SIM.buck.vo25, 0.02, 'föy V_o(0,25)');
  near(out[0.5].avg, SIM.buck.vo50, 0.02, 'föy V_o(0,5)');
  near(out[0.75].avg, SIM.buck.vo75, 0.02, 'föy V_o(0,75)');
  near(out[0.5].pp, SIM.buck.dv50, 0.1, 'föy ΔV_o');
  const sw = x.stats(1, BUCK.f);
  assert.ok(sw.max > 11.5 && sw.min < -0.2, 'anahtarlama düğümü 12 V ↔ −V_F');
});

test('boost: V_o = V_g/(1 − D) (kayıplı model ±%5) ve ΔV_o = I_o·D/(fC) (±%15)', () => {
  const x = setup('Ayrık boost dönüştürücü (5 kHz)');
  const fg = x.find('funcgen');
  const out = {};
  for (const D of [0.5, 0.25]) {
    x.set(fg, { duty: D * 100 });
    x.run(0.3);
    const s = x.stats(2, BOOST.f);
    out[D] = s;
    log('boost', D, s.avg, s.pp);
    near(s.avg, boostVo(D), 0.05, `V_o (D = ${D})`);
    near(s.avg, BOOST.Vg / (1 - D), 0.1, `V_o ideal (D = ${D})`);
  }
  near(out[0.5].pp, boostDV(0.5), 0.15, 'ΔV_o');
  near(out[0.25].avg, SIM.boost.vo25, 0.02, 'föy V_o(0,25)');
  near(out[0.5].avg, SIM.boost.vo50, 0.02, 'föy V_o(0,5)');
  near(out[0.5].pp, SIM.boost.dv50, 0.1, 'föy ΔV_o');
});

test('doğrultucu: dalgalanma I/(2fC) üst sınırının altında ve akımla orantılı; 7805 çıkışı 5 V ±%4', () => {
  const x = setup('Köprü doğrultucu, filtre ve 7805 regülasyonu');
  x.run(1.2);
  const full = x.stats(1, RECT.f);
  const voFull = x.stats(2, RECT.f);
  x.set(x.label('Tam yük'), { closed: false });
  x.run(1.2);
  const light = x.stats(1, RECT.f);
  const voLight = x.stats(2, RECT.f);
  log('rect', full, light, voFull.avg, voLight.avg);
  near(full.max, RECT.Vm - 1.5, 0.05, 'C_f tepe');
  assert.ok(full.pp < rectDV(RECT.Ifull) && full.pp > 0.6 * rectDV(RECT.Ifull), `ΔV tam yük ${full.pp}`);
  near(light.pp / full.pp, (RECT.Ilight + 0.005) / (RECT.Ifull + 0.005), 0.15, 'ΔV ∝ I');
  assert.ok(full.min > 7, 'regülasyon payı korunur');
  near(voFull.avg, 5, 0.04, 'V_o tam yük');
  near(voLight.avg, 5, 0.04, 'V_o yarım yük');
  assert.ok(voFull.pp < 0.01, 'regülatör dalgalanmayı bastırır');
  near(full.max, SIM.rect.vmax, 0.02, 'föy tepe');
  near(full.pp, SIM.rect.dvFull, 0.06, 'föy ΔV tam');
  near(light.pp, SIM.rect.dvLight, 0.06, 'föy ΔV yarım');
  near(voFull.avg, SIM.rect.voFull, 0.01, 'föy V_o tam');
  near(voLight.avg, SIM.rect.voLight, 0.01, 'föy V_o yarım');
});

/** PI basamak yanıtı: Seri port satırlarından y(t) */
function piStep(Ki) {
  const x = setup('Arduino ile dijital PI denetimi (RC tesis)');
  const uno = x.find('uno');
  x.set(uno, { code: uno.props.code.replace(/float Ki = [\d.]+;/, `float Ki = ${Ki};`) });
  const ys = [];
  x.run(PIP.tStep + 3, () => {
    const m = /y:(\d+)/.exec(x.sim.states.get(uno.id)?.serial?.at(-1) || '');
    if (m) ys.push([x.sim.time, +m[1]]);
  });
  assert.ok(!x.sim.states.get(uno.id)?.error);
  const before = ys.filter(([t]) => t > PIP.tStep - 0.5 && t < PIP.tStep);
  const after = ys.filter(([t]) => t > PIP.tStep + 0.05);
  const peak = Math.max(...after.map((a) => a[1]));
  const span = PIP.r2 - PIP.r1;
  let ts = 0;
  for (const [t, y] of after) if (Math.abs(y - PIP.r2) > 0.02 * span) ts = t - PIP.tStep;
  const tail = after.filter(([t]) => t > PIP.tStep + 2).map((a) => a[1]);
  return { y0: before.at(-1)[1], os: (100 * (peak - PIP.r2)) / span, ts, ess: Math.max(...tail.map((y) => Math.abs(PIP.r2 - y))) };
}

test('PI denetimi: sıfır kalıcı hata; aşım ayrık modelle (±%15) uyuşur ve Ki ile büyür', () => {
  const a = piStep(PIP.Ki);
  const b = piStep(PIP.Ki2);
  const ma = piModel(PIP.Kp, PIP.Ki);
  const mb = piModel(PIP.Kp, PIP.Ki2);
  log('pi', a, ma, b, mb);
  assert.ok(Math.abs(a.y0 - PIP.r1) <= 1, 'ilk ayar noktası');
  assert.ok(a.ess <= 1 && b.ess <= 1, 'kalıcı hata ≤ 1 LSB');
  near(a.os, ma.os, 0.15, 'aşım (Ki = 5)');
  near(b.os, mb.os, 0.15, 'aşım (Ki = 15)');
  near(a.ts, ma.ts, 0.15, 'yerleşme süresi');
  assert.ok(b.os > a.os + 10, 'Ki artınca aşım büyür');
  near(a.os, SIM.pi.os1, 0.1, 'föy aşım 1');
  near(b.os, SIM.pi.os2, 0.1, 'föy aşım 2');
  near(a.ts, SIM.pi.ts1, 0.1, 'föy yerleşme');
  // yalnız P: e_ss = r/(1 + K·Kp)
  const p = piStep(0);
  log('pi P', p);
  near(p.ess, PIP.r2 / (1 + PIP.K * PIP.Kp), 0.03, 'P kalıcı hata');
  assert.ok(Math.abs(p.ess - SIM.pi.essP) <= 1, 'föy P kalıcı hata');
});

test('R-2R DAC: 64 seviye, LSB = 5/64 V (±%5), tam ölçek ve testere frekansı', () => {
  const x = setup('R-2R merdiven DAC ile dalga üreteci (6 bit)');
  x.run(0.7);
  const buf = x.sim.states.get(x.find('scope').id).buf;
  const vs = buf.map((s) => s[1]).sort((p, q) => p - q);
  const levels = [];
  for (const v of vs) if (!levels.length || v - levels.at(-1) > DAC.lsb / 3) levels.push(v);
  const steps = levels.slice(1).map((v, i) => v - levels[i]);
  const lsb = (levels.at(-1) - levels[0]) / (levels.length - 1);
  const f = freqOf(rises(x, 2, 2.5));
  log('dac', levels.length, lsb, levels.at(-1), f, Math.min(...steps), Math.max(...steps));
  assert.equal(levels.length, 64, 'seviye sayısı');
  near(lsb, DAC.lsb, 0.05, 'LSB');
  assert.ok(steps.every((d) => Math.abs(d - lsb) < 0.5 * lsb), 'DNL < 0,5 LSB');
  near(levels.at(-1), DAC.fs * DAC.kLoad, 0.01, 'tam ölçek (ölçü yükü dahil)');
  near(lsb, DAC.lsb * DAC.kLoad, 0.01, 'LSB (ölçü yükü dahil)');
  near(f, DAC.fSaw, 0.05, 'testere frekansı');
  near(lsb, SIM.dac.lsb, 0.02, 'föy LSB');
  near(levels.at(-1), SIM.dac.fs, 0.01, 'föy tam ölçek');
  near(f, SIM.dac.f, 0.03, 'föy frekans');
  assert.equal(SIM.dac.levels, 64);
  // sinüs kipi: tepe-tepe ≈ 63 LSB, frekans 32 örnek × 2 ms
  const uno = x.find('uno');
  x.set(uno, { code: uno.props.code.replace('int dalga = 0;', 'int dalga = 1;') });
  x.sim.reset();
  x.run(0.6);
  const s = x.stats(1, DAC.fSin);
  log('dac sin', s);
  near(s.pp, DAC.fs, 0.05, 'sinüs tepe-tepe');
  near(s.avg, DAC.Vref * 31.5 / 64, 0.05, 'sinüs ortası');
});

test('senkron sayıcı: durum dizisi 0 → 7 birebir, saat 555 formülüyle (±%15)', () => {
  const x = setup('3 bit senkron yukarı sayıcı (74HC74)');
  const leds = ['Q₀ (LSB)', 'Q₁', 'Q₂ (MSB)'].map(x.label);
  const seq = [];
  x.run(8, () => {
    const v = leds.reduce((s, l, i) => s + ((Math.abs(x.I(l)) > 0.003 ? 1 : 0) << i), 0);
    if (seq.at(-1) !== v) seq.push(v);
  });
  log('cnt', seq.join(' '));
  assert.ok(seq.length >= 9, 'en az bir tam tur');
  for (let i = 1; i < seq.length; i++) assert.equal(seq[i], (seq[i - 1] + 1) % 8, `geçiş ${seq[i - 1]} → ${seq[i]}`);
  assert.ok(seq.includes(7) && seq.includes(0));
  const f = freqOf(rises(x, 1, 2.5));
  log('cnt f', f);
  near(f, CNT.f, 0.15, 'saat frekansı');
  near(f, SIM.cnt.f, 0.05, 'föy saat');
  const f2 = freqOf(rises(x, 2, 2.5));
  log('cnt Q2', f2);
  near(f2, f / 8, 0.05, 'Q₂ = f_saat/8');
  assert.equal(SIM.cnt.seq, '0→1→2→3→4→5→6→7→0');
});
