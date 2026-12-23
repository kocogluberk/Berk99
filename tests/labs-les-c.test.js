// Föy partisi les-c (seviye 14–21): "Simülasyon" sütunundaki sayılar yeniden ölçülür ve hücredekiyle karşılaştırılır.
// PRINT=1 node --test tests/labs-les-c.test.js → ölçülen değerleri yazar. ONLY=l14 → yalnız o dersler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import LABS from '../src/labs/les-c.js';
import { labNumber } from '../src/labs/num.js';
import { LESSONS } from '../src/lessons/index.js';
import { byLabel, comps, scopePP } from '../src/lessons/kit.js';
import { avgPower, phaseDeg } from '../src/lessons/l16.js';
import { scopeGain, scopeMinMax } from '../src/lessons/l17.js';
import { scopeFreq } from '../src/lessons/l18.js';
import { ROBOT_CODE } from '../src/presets-robot.js';
import { armFK } from '../src/robot/arm.js';
import { advanceWithRobot, applyMotors, armAngles, autoMap, worldOpts } from '../src/robot/bind.js';
import { createWorld } from '../src/robot/world.js';
import { PRESETS } from '../src/drone/catalog.js';
import { analyze } from '../src/drone/design.js';
import { DroneBody } from '../src/drone/dynamics.js';
import { FlightController, stepFlight } from '../src/drone/fc.js';
import { MISSIONS, MissionRun } from '../src/drone/mission.js';
import { runManeuver } from '../src/drone/tune.js';
import { Simulation } from '../src/sim/simulation.js';

/** Ders devresini kurar. Parça: etiketiyle ya da türüyle (aynı türden ikincisi 'tür#1'). */
function open(id) {
  const c = LESSONS.find((l) => l.id === id).setup();
  const sim = new Simulation(c);
  const x = { circuit: c, sim };
  const part = (name) => {
    const [type, n] = name.split('#');
    const p = byLabel(x, name) ?? comps(x, type)[Number(n || 0)];
    assert.ok(p, `${id}: parça yok: ${name}`);
    return p;
  };
  const rep = (name) => sim.result.comp.get(part(name).id);
  const k = {
    x, c, sim, part,
    set: (name, props) => (Object.assign(part(name).props, props), sim.changed(), k),
    run: (s) => {
      for (let i = 0; i < Math.round(s * 60); i++) sim.advance(1 / 60);
      return k;
    },
    V: (name) => rep(name).V,
    I: (name) => rep(name).I,
    mm: (name) => rep(name).reading.value,
    P: (name) => Math.abs(rep(name).V * rep(name).I),
    wire: (a, ta, b, tb) => {
      const T = (p, t) => ({ id: p.id, t: typeof t === 'number' ? t : c.terminalsOf(p).findIndex((q) => q.name === t || q.name.startsWith(t)) });
      c.addWire(T(part(a), ta), T(part(b), tb));
      return k;
    },
    add: (type, props, label) => {
      const p = c.addComponent(type, props, { x: 0, z: 20 });
      if (label) p.label = label;
      return p;
    },
    scope: () => comps(x, 'scope')[0],
    buf: () => sim.states.get(comps(x, 'scope')[0].id).buf,
    pp: (ch) => scopePP(x, comps(x, 'scope')[0], ch),
  };
  return k;
}

/** CH1'in son tam yükselen kenarından CH2'nin v düzeyine çıkışına dek geçen süre (doğrusal ara değerli). */
function riseTo(k, v, { ch = 2, edge = 2.5 } = {}) {
  const b = k.buf();
  for (let i = b.length - 1; i > 0; i--) {
    if (!(b[i - 1][1] < edge && b[i][1] >= edge)) continue;
    for (let j = i; j < b.length; j++)
      if (b[j][ch] >= v && b[j - 1][ch] < v) {
        const f = (v - b[j - 1][ch]) / (b[j][ch] - b[j - 1][ch]);
        return b[j - 1][0] + f * (b[j][0] - b[j - 1][0]) - (b[i - 1][0] + b[i][0]) / 2;
      }
  }
  return NaN;
}

/** Robot dersi: devreyi kendi pistinde çalıştırır. edit: yeni kod ya da (kod) => yeni kod. */
function robo(id, edit) {
  const l = LESSONS.find((q) => q.id === id);
  const c = l.setup();
  const uno = c.components.find((k) => k.type === 'uno');
  const before = uno.props.code;
  uno.props.code = typeof edit === 'function' ? edit(before) : edit;
  const sim = new Simulation(c);
  const map = autoMap(c);
  const w = createWorld(l.world.robot, worldOpts(map));
  if (!w.isArm) applyMotors(w, c, map);
  const r = {
    c, sim, map, w,
    get ser() {
      return String(sim.states.get(uno.id).serial ?? '');
    },
    run(s, stop) {
      for (let i = 0; i < Math.round(s * 25); i++) {
        advanceWithRobot(sim, 1 / 25, w, c, map, { budgetMs: 1e9 });
        if (stop?.(w)) break;
      }
      return r;
    },
  };
  return r;
}

/** Drone görevi: 5" Freestyle ile örnek kodu (ya da değiştirilmişini) bitene dek uçurur. */
function mis(id, edit) {
  const code = edit(MISSIONS[id].code);
  const run = new MissionRun(PRESETS.fs5, id, code);
  while (!run.result && run.t < 300) run.step(0.1);
  return { run, result: run.result, out: run.serial.map((q) => q.text) };
}
/** Metindeki ilk eşleşen sayı */
const num1 = (text, re) => Number(text.match(re)?.[1]);

/** Tabloda ders → (aç) → { 'Ölçüm adı': SI birimli sayı } */
const M = {
  'l14-dugum': () => {
    const k = open('l14-dugum').set('dcsupply#1', { voltage: 3 }).run(0.1);
    const out = { 'V_A (V2 = 3 V)': k.V('V_A'), 'V_B (V2 = 3 V)': k.V('V_B'), 'R3 akımı, A’dan B’ye (V2 = 3 V)': k.I('R3') };
    k.set('dcsupply#1', { voltage: 9 }).set('R3', { resistance: 10000 }).run(0.1);
    return { ...out, 'V_A (R3 = 10 kΩ)': k.V('V_A'), 'V_B (R3 = 10 kΩ)': k.V('V_B') };
  },
  'l14-cevre': () => {
    const k = open('l14-cevre').set('R3', { resistance: 4700 }).run(0.1);
    const out = { 'A1, sol kol (R3 = 4,7 kΩ)': k.I('A1 (sol)'), 'A2, sağ kol (R3 = 4,7 kΩ)': k.I('A2 (sağ)'), 'A3, orta kol (R3 = 4,7 kΩ)': k.I('A3 (orta)') };
    k.set('R3', { resistance: 1000 }).run(0.1);
    assert.ok(Math.abs(k.I('A2 (sağ)')) < 3e-8, 'denge: sağ kolda akım yok');
    return { ...out, 'A1, sol kol (R3 = 1 kΩ)': k.I('A1 (sol)') };
  },
  'l14-superpozisyon': () => {
    const k = open('l14-superpozisyon').set('R3', { resistance: 2200 }).run(0.1);
    const out = { 'I₃, iki kaynak açık': k.I('ammeter'), 'R3 gücü, iki kaynak açık': k.P('R3') };
    k.set('V2', { voltage: 0 }).run(0.1);
    out['I₃′, yalnız V1'] = k.I('ammeter');
    const p1 = k.P('R3');
    k.set('V1', { voltage: 0 }).set('V2', { voltage: 6 }).run(0.1);
    out['I₃″, yalnız V2'] = k.I('ammeter');
    out['P₃′ + P₃″ (yanlış toplam)'] = p1 + k.P('R3');
    return out;
  },
  'l14-thevenin': () => {
    const k = open('l14-thevenin').set('R1', { resistance: 10000 }).run(0.1);
    const voc = k.V('voltmeter');
    k.set('switch', { closed: true }).run(0.1);
    const isc = k.I('ammeter');
    const out = { 'V_oc (R1 = 10 kΩ)': voc, 'I_sc (R1 = 10 kΩ)': isc, 'R_th = V_oc / I_sc': voc / isc };
    k.set('R3', { resistance: 10000 }).run(0.1);
    out['I_sc (R1 = R3 = 10 kΩ)'] = k.I('ammeter');
    k.set('switch', { closed: false }).run(0.1);
    out['V_oc (R1 = R3 = 10 kΩ)'] = k.V('voltmeter');
    return out;
  },
  'l14-maxguc': () => {
    const k = open('l14-maxguc').set('R_L (yük)', { resistance: 470 }).run(0.1);
    const eta = () => (k.V('voltmeter') / k.V('dcsupply')) * 100;
    const out = { 'P_L (R_L = 470 Ω)': k.V('voltmeter') * k.I('ammeter'), 'Verim (R_L = 470 Ω)': Math.abs(eta()) };
    k.set('R_L (yük)', { resistance: 2200 }).run(0.1);
    return { ...out, 'P_L (R_L = 2,2 kΩ)': k.V('voltmeter') * k.I('ammeter'), 'Verim (R_L = 2,2 kΩ)': Math.abs(eta()) };
  },
  'l15-rc': () => {
    const k = open('l15-rc').set('R', { resistance: 2200 }).run(0.6);
    const out = { '%63’e varış süresi, 3,16 V (R = 2,2 kΩ)': riseTo(k, 5 * (1 - Math.exp(-1))), 'Yarı değere varış, 2,5 V (R = 2,2 kΩ)': riseTo(k, 2.5), '%10–%90 yükselme süresi (R = 2,2 kΩ)': riseTo(k, 4.5) - riseTo(k, 0.5) };
    k.set('funcgen', { freq: 20 }).run(0.5);
    out['CH2 tepe-tepe (R = 2,2 kΩ, 20 Hz)'] = k.pp(2);
    return out;
  },
  'l15-rl': () => {
    const k = open('l15-rl').set('R', { resistance: 2200 }).run(0.6);
    const out = { 'CH2’nin %63’e varış süresi (R = 2,2 kΩ)': riseTo(k, k.pp(2) * (1 - Math.exp(-1)), { edge: 5 }), 'CH2 tepe-tepe (R = 2,2 kΩ)': k.pp(2) };
    k.set('R', { resistance: 220 }).run(1);
    out['CH2 tepe-tepe (R = 220 Ω)'] = k.pp(2);
    out['Akım tepe-tepe (R = 220 Ω)'] = k.pp(2) / 220;
    return out;
  },
  'l15-rlc': () => {
    const k = open('l15-rlc').set('C', { capacitance: 10 }).set('funcgen', { freq: 0.5 }).set('scope', { timeDiv: 0.1 }).run(5);
    const b = k.buf();
    let e = b.length - 1;
    while (!(b[e - 1][1] < 2.5 && b[e][1] >= 2.5 && b[b.length - 1][0] - b[e][0] > 0.5)) e--;
    const peaks = [];
    for (let i = e + 1; i < b.length - 1 && peaks.length < 3; i++) if (b[i][2] > b[i - 1][2] && b[i][2] >= b[i + 1][2] && b[i][2] > 5) peaks.push(b[i]);
    return { 'İlk tepe gerilimi (C = 10 µF)': peaks[0][2], 'İlk tepeye varış süresi (C = 10 µF)': peaks[0][0] - b[e][0], 'Salınım periyodu (C = 10 µF)': peaks[1][0] - peaks[0][0], 'İkinci tepe gerilimi (C = 10 µF)': peaks[1][2] };
  },
  'l15-sonum': () => {
    const k = open('l15-sonum').set('scope', { timeDiv: 0.1 }).set('R', { resistance: 470 }).run(3);
    const mx = Math.max(...k.buf().filter((s) => s[0] > 1).map((s) => s[2]));
    const out = { 'CH2 Vmaks (R = 470 Ω)': mx, 'CH2 tepe-tepe (R = 470 Ω)': k.pp(2), '2,5 V’a varış süresi (R = 470 Ω)': riseTo(k, 2.5) };
    k.set('R', { resistance: 2200 }).run(3);
    out['CH2 tepe-tepe (R = 2,2 kΩ)'] = k.pp(2);
    out['3,16 V’a varış süresi (R = 2,2 kΩ)'] = riseTo(k, 3.16);
    return out;
  },
  'l15-laplace': () => {
    const step = (R) => {
      const k = open('l15-laplace').set('R', { resistance: R });
      k.add('scope', { timeDiv: 0.01 });
      k.wire('scope', 'CH1', 'switch', 1).wire('scope', 'CH2', 'C', '+').wire('scope', 'GND', 'C', '−').run(0.05).set('switch', { closed: true }).run(0.09);
      return k;
    };
    const at = (k, dt) => {
      const b = k.buf();
      const t0 = b.find((s) => s[1] > 5)[0];
      return b.find((s) => s[0] >= t0 + dt)[2];
    };
    let k = step(1000);
    const out = { '6,32 V’a varış süresi (R = 1 kΩ)': riseTo(k, 6.32, { edge: 5 }), 'v_C, kapanmadan 20 ms sonra (R = 1 kΩ)': at(k, 0.02) };
    k = step(330);
    const mx = k.buf().reduce((a, s) => (s[2] > a[2] ? s : a));
    out['En büyük v_C (R = 330 Ω)'] = mx[2];
    out['Tepeye varış süresi (R = 330 Ω)'] = mx[0] - k.buf().find((s) => s[1] > 5)[0];
    return out;
  },
  'l16-fazor': () => {
    const k = open('l16-fazor').set('funcgen', { freq: 50 }).set('scope', { timeDiv: 0.005 }).run(1.5);
    const out = { 'V_R (RMS), 50 Hz': k.mm('V_R (RMS)'), 'Faz farkı, 50 Hz': phaseDeg(k.x, k.scope(), 50) };
    k.set('funcgen', { freq: 500 }).set('scope', { timeDiv: 0.001 }).run(1.5);
    return { ...out, 'V_R (RMS), 500 Hz': k.mm('V_R (RMS)'), 'Faz farkı, 500 Hz': phaseDeg(k.x, k.scope(), 500) };
  },
  'l16-rezonans': () => {
    const k = open('l16-rezonans').set('C', { capacitance: 0.47 });
    const at = (f) => k.set('funcgen', { freq: f }).run(1);
    const out = {};
    at(734);
    out['V_R (RMS), 734 Hz (rezonans)'] = k.mm('V_R (RMS)');
    out['V_C (RMS), 734 Hz (rezonans)'] = k.mm('V_C (RMS)');
    at(624);
    out['V_R (RMS), 624 Hz (alt −3 dB)'] = k.mm('V_R (RMS)');
    at(864);
    out['V_R (RMS), 864 Hz (üst −3 dB)'] = k.mm('V_R (RMS)');
    at(400);
    out['V_R (RMS), 400 Hz'] = k.mm('V_R (RMS)');
    return out;
  },
  'l16-guc': () => {
    const k = open('l16-guc').set('R', { resistance: 22 }).run(1);
    const v = k.mm('V_R (RMS)');
    return { 'V_R (RMS), R = 22 Ω': v, 'Akım (V_R / 22 Ω)': v / 22, 'CH2’nin gecikmesi': -phaseDeg(k.x, k.scope(), 50), 'Ortalama güç, v·i (R = 22 Ω)': avgPower(k.x, k.scope(), 50, 22) };
  },
  'l16-pf': () => {
    const k = open('l16-pf').set('R', { resistance: 33 });
    k.add('multimeter', { mode: 'vac' }, 'V_R');
    k.wire('V_R', 0, 'R', 0).wire('V_R', 1, 'R', 1).run(1);
    const src = () => k.mm('Kaynak akımı (V/1 Ω)');
    const out = { 'Kaynak akımı, kondansatörsüz (R = 33 Ω)': src(), 'V_R (RMS), kondansatörsüz (R = 33 Ω)': k.mm('V_R') };
    k.set('C_pf', { capacitance: 22 }).set('Kompanzasyon', { closed: true }).run(1);
    out['Kaynak akımı (R = 33 Ω, C_pf = 22 µF)'] = src();
    k.set('C_pf', { capacitance: 47 }).run(1);
    out['Kaynak akımı (R = 33 Ω, C_pf = 47 µF)'] = src();
    out['V_R (RMS) (R = 33 Ω, C_pf = 47 µF)'] = k.mm('V_R');
    k.set('C_pf', { capacitance: 100 }).run(1);
    out['Kaynak akımı (R = 33 Ω, C_pf = 100 µF)'] = src();
    return out;
  },
  'l16-trafo': () => {
    const k = open('l16-trafo').set('R_yük', { resistance: 90 });
    k.add('multimeter', { mode: 'vac' }, 'V_kaynak');
    k.wire('V_kaynak', 0, 'R_kaynak', 0).wire('V_kaynak', 1, 'R_kaynak', 1).run(1.5);
    const out = { 'V_yük (90 Ω, oran 1)': k.mm('V_yük (RMS)'), 'P_yük (90 Ω, oran 1)': k.mm('V_yük (RMS)') ** 2 / 90 };
    k.set('transformer', { ratio: 1.5 }).run(1.5);
    return { ...out, 'V_yük (90 Ω, oran 1,5)': k.mm('V_yük (RMS)'), 'P_yük (90 Ω, oran 1,5)': k.mm('V_yük (RMS)') ** 2 / 90, 'Primer akımı (90 Ω, oran 1,5)': k.mm('V_kaynak') / 40 };
  },
  'l17-diyot': () => {
    const k = open('l17-diyot').set('R', { resistance: 10000 }).set('dcsupply', { voltage: 12 }).run(0.1);
    const v1 = k.V('voltmeter');
    const i1 = k.I('ammeter');
    k.set('dcsupply', { voltage: 13 }).run(0.1);
    const out = { 'I_D (12 V, 10 kΩ)': i1, 'V_D (12 V, 10 kΩ)': v1, 'r_d = ΔV/ΔI (12 V → 13 V, 10 kΩ)': (k.V('voltmeter') - v1) / (k.I('ammeter') - i1) };
    k.set('R', { resistance: 100 }).set('dcsupply', { voltage: 5 }).run(0.1);
    return { ...out, 'I_D (5 V, 100 Ω)': k.I('ammeter'), 'V_D (5 V, 100 Ω)': k.V('voltmeter') };
  },
  'l17-kirpici': () => {
    const k = open('l17-kirpici').set('funcgen', { amplitude: 8 }).set('V_bias', { voltage: 2 }).run(0.3);
    const m = scopeMinMax(k.x, k.scope(), 2);
    const top = k.buf().reduce((a, s) => (s[2] > a[2] ? s : a));
    return { 'CH2 Vmaks (8 V tepe, V_bias = 2 V)': m.hi, 'CH2 en küçük değer': m.lo, 'CH2 tepe-tepe': k.pp(2), 'D1 tepe akımı': (top[1] - top[2]) / 1000 };
  },
  'l17-bjt-kutup': () => {
    const k = open('l17-bjt-kutup').set('R_E', { resistance: 1000 }).run(0.2);
    const out = { 'I_C (BC547, R_E = 1 kΩ)': k.I('ammeter'), 'V_CE (BC547, R_E = 1 kΩ)': k.V('V_CE') };
    k.set('npn', { model: '2N2222' }).run(0.2);
    return { ...out, 'I_C (2N2222, R_E = 1 kΩ)': k.I('ammeter'), 'V_E (2N2222, R_E = 1 kΩ)': Math.abs(k.V('R_E')) };
  },
  'l17-ce': () => {
    const k = open('l17-ce').set('R_E', { resistance: 1000 }).run(1);
    const out = { 'Kazanç, baypaslı (R_E = 1 kΩ)': scopeGain(k.x), 'CH2 tepe-tepe, baypaslı': k.pp(2) };
    k.set('Baypas', { closed: false }).run(1);
    return { ...out, 'Kazanç, baypassız (R_E = 1 kΩ)': scopeGain(k.x), 'Kollektör DC gerilimi (R_E = 1 kΩ)': k.buf().slice(-2000).reduce((a, s, i, b) => a + s[2] / b.length, 0) };
  },
  'l17-mosfet': () => {
    const k = open('l17-mosfet').set('R_S', { resistance: 1000 }).run(6);
    const out = { 'I_D (R_S = 1 kΩ)': k.I('ammeter'), 'Kaynak ucu gerilimi V_S (R_S = 1 kΩ)': Math.abs(k.V('R_S')) };
    k.set('funcgen', { amplitude: 0.01 }).run(1);
    return { ...out, 'Kazanç, baypaslı (R_S = 1 kΩ)': scopeGain(k.x) };
  },
  'l18-opamp': () => {
    const k = open('l18-opamp').set('R_f', { resistance: 22000 }).set('v_g', { voltage: 1.5 }).run(0.1);
    const out = { 'v_çıkış (R_f = 22 kΩ, v_g = 1,5 V)': k.V('v_çıkış'), 'R_g akımı': Math.abs(k.I('R_g')), 'R_f akımı': Math.abs(k.I('R_f')) };
    k.set('v_g', { voltage: 5 }).run(0.1);
    return { ...out, 'v_çıkış, doymuş (v_g = 5 V)': k.V('v_çıkış'), 'V−, doymuş (v_g = 5 V)': k.V('V− (sanal toprak)') };
  },
  'l18-toplayici': () => {
    const k = open('l18-toplayici').set('v₁', { voltage: 2 }).set('v₂', { voltage: 3 }).set('v_b', { voltage: 4 }).run(0.1);
    const out = { 'Toplayıcı çıkışı (v₁ = 2 V, v₂ = 3 V)': k.V('Toplayıcı çıkışı'), 'Fark çıkışı (v_a = 2 V, v_b = 4 V)': k.V('Fark çıkışı') };
    k.set('v₁', { voltage: 5 }).set('v_b', { voltage: 7 }).run(0.1);
    out['Fark çıkışı (v_a = 5 V, v_b = 7 V)'] = k.V('Fark çıkışı');
    k.set('v_b', { voltage: 5 }).set('resistor#5', { resistance: 11000 }).run(0.1);
    out['Fark çıkışı, 11 kΩ uyumsuz (v_a = v_b = 5 V)'] = k.V('Fark çıkışı');
    return out;
  },
  'l18-integrator': () => {
    const k = open('l18-integrator').set('R', { resistance: 22000 }).set('funcgen', { freq: 250 }).set('scope', { timeDiv: 0.002 }).run(1.5);
    const out = { 'CH2 tepe-tepe, 250 Hz kare (R = 22 kΩ)': k.pp(2) };
    k.set('funcgen', { waveform: 'sine' }).run(1.5);
    out['CH2 tepe-tepe, 250 Hz sinüs (R = 22 kΩ)'] = k.pp(2);
    k.set('funcgen', { waveform: 'square', freq: 125 }).run(1.5);
    out['CH2 tepe-tepe, 125 Hz kare (R = 22 kΩ)'] = k.pp(2);
    k.set('funcgen', { freq: 250 }).set('R_p', { resistance: 10000 }).run(1);
    out['CH2 tepe-tepe, 250 Hz kare (R_p = 10 kΩ)'] = k.pp(2);
    return out;
  },
  'l18-sallenkey': () => {
    const k = open('l18-sallenkey').set('C₁', { capacitance: 0.1 });
    const at = (f) => (k.set('funcgen', { freq: f }).set('scope', { timeDiv: 0.001 }).run(0.6), k.pp(2) / k.pp(1));
    return { 'Kazanç, 250 Hz (C₁ = 100 nF)': at(250), 'Kazanç, 503 Hz (C₁ = 100 nF)': at(503), 'Kazanç, 1006 Hz (C₁ = 100 nF)': at(1006), 'Kazanç, 2 kHz (C₁ = 100 nF)': at(2000) };
  },
  'l18-osilator': () => {
    const k = open('l18-osilator').set('R₂', { resistance: 4700 }).run(1);
    const m = scopeMinMax(k.x, k.scope(), 2);
    const b = k.buf().slice(-3000);
    const up = [];
    const dn = [];
    for (let i = 1; i < b.length; i++) {
      if (b[i - 1][1] < 0 && b[i][1] >= 0) up.push(b[i][0]);
      if (b[i - 1][1] >= 0 && b[i][1] < 0) dn.push(b[i][0]);
    }
    const T = (up.at(-1) - up[0]) / (up.length - 1);
    return { 'Frekans (R₂ = 4,7 kΩ)': scopeFreq(k.x, k.scope(), 1), 'CH2 tepe-tepe (R₂ = 4,7 kΩ)': k.pp(2), 'Üst eşik, CH2 Vmaks': m.hi, 'Alt eşik, CH2 en küçük': m.lo, 'CH1’in yüksek kalma oranı': (100 * ((dn.find((t) => t > up[0]) - up[0]) % T)) / T };
  },
  'l19-karnaugh': () => {
    const k = open('l19-karnaugh');
    k.add('voltmeter', {}, 'V_F');
    k.wire('V_F', '+', 'U2 (VEYA)', '2Y').wire('V_F', '−', 'ground', 0);
    const at = (s1, s2, s3) => k.set('dipswitch', { s1, s2, s3 }).run(0.2);
    at(true, false, false);
    assert.ok(k.V('V_F') < 0.05 && Math.abs(k.I('F')) < 1e-4, 'tek giriş 1: F = 0');
    at(true, true, false);
    const out = { 'F çıkışı, 2Y (A = B = 1, C = 0)': k.V('V_F'), 'LED akımı (A = B = 1, C = 0)': Math.abs(k.I('F')), 'A hattının 10 kΩ akımı (A = 1)': Math.abs(k.I('resistor#0')) };
    at(true, true, true);
    return { ...out, 'LED akımı (A = B = C = 1)': Math.abs(k.I('F')) };
  },
  'l19-sayici': () => {
    const k = open('l19-sayici').set('Saat', { freq: 8 }).set('scope', { timeDiv: 0.2 });
    k.add('scope', { timeDiv: 0.2 }, 'SC2');
    k.wire('SC2', 'CH2', 'hc74', 4).wire('SC2', 'GND', 'ground', 0).run(3);
    const out = { 'Q₁ frekansı (saat 8 Hz)': scopeFreq(k.x, k.part('SC2'), 2), 'Q₂ frekansı (saat 8 Hz)': scopeFreq(k.x, k.scope(), 2) };
    k.set('Saat', { duty: 20 }).run(3);
    const b = k.buf().filter((s) => s[0] > k.buf().at(-1)[0] - 2);
    out['Q₂’nin yüksek kalma oranı (saat görev oranı %20)'] = (100 * b.filter((s) => s[2] > 2.5).length) / b.length;
    k.set('Saat', { freq: 0.2 });
    let i = 0;
    while (Math.abs(k.I('Q₁ (LSB)')) < 1e-3 && i++ < 400) k.run(1 / 30);
    out['Q₁ LED akımı (Q₁ = 1)'] = Math.abs(k.I('Q₁ (LSB)'));
    return out;
  },
  'l19-buck': () => {
    const k = open('l19-buck');
    const at = (p) => (k.set('PWM sürücü', p).run(0.6), scopeMinMax(k.x, k.scope(), 2));
    const mid = (m) => (m.hi + m.lo) / 2;
    let m = at({ duty: 50 });
    const out = { 'V_ç (D = %50)': mid(m), 'CH2 dalgalanması, Vpp (D = %50, 500 Hz)': m.hi - m.lo };
    m = at({ duty: 75 });
    out['V_ç (D = %75)'] = mid(m);
    out['Yük gücü (D = %75)'] = mid(m) ** 2 / 10;
    m = at({ duty: 50, freq: 1000 });
    out['CH2 dalgalanması, Vpp (D = %50, 1 kHz)'] = m.hi - m.lo;
    return out;
  },
  'l19-boost': () => {
    const k = open('l19-boost');
    const at = (p) => {
      k.set('PWM sürücü', p).run(1.2);
      let s = 0;
      const m = scopeMinMax(k.x, k.scope(), 2);
      for (let i = 0; i < 600; i++) (k.sim.advance(1 / 60 / 7), (s += Math.abs(k.I('V_g'))));
      return { v: (m.hi + m.lo) / 2, i: s / 600, d: m.hi - m.lo };
    };
    const a = at({ duty: 40 });
    const b = at({ duty: 60 });
    return { 'V_ç (D = %40)': a.v, 'Ortalama giriş akımı (D = %40)': a.i, 'CH2 dalgalanması, Vpp (D = %40)': a.d, 'V_ç (D = %60)': b.v, 'Ortalama giriş akımı (D = %60)': b.i };
  },
  'l19-pid': () => {
    const go = (Kp, Ki, hedef, s = 4) => {
      const k = open('l19-pid');
      const u = k.part('uno');
      u.props.code = u.props.code.replace('Kp = 2.0', `Kp = ${Kp}`).replace('Ki = 0.0', `Ki = ${Ki}`).replace('hedef = 400', `hedef = ${hedef}`);
      k.sim.changed();
      k.run(s);
      const st = k.sim.boards?.get?.(u.id) ?? k.sim.states.get(u.id);
      const ys = [...String(st.serial ?? '').matchAll(/y=(\d+)/g)].map((m) => Number(m[1]));
      const tail = ys.slice(-25);
      return { y: tail.reduce((a, b) => a + b, 0) / tail.length, max: Math.max(...ys), v: Math.abs(k.V('C')) };
    };
    const a = go('4.0', '0.0', 400);
    const b = go('1.0', '0.0', 300);
    const c = go('2.0', '2.0', 300, 8);
    const d = go('2.0', '10.0', 300, 6);
    return { 'y (Kp = 4, Ki = 0, hedef 400)': a.y, 'A0 gerilimi (Kp = 4, Ki = 0, hedef 400)': a.v, 'y (Kp = 1, Ki = 0, hedef 300)': b.y, 'y (Kp = 2, Ki = 2, hedef 300)': c.y, 'y’nin tepe değeri (Kp = 2, Ki = 10, hedef 300)': d.max };
  },
  'l20-motor': () => {
    const at = (p) => robo('l20-motor', (s) => s.replace('HIZ = 255', `HIZ = ${p}`)).run(1.4).w.robot;
    assert.equal(at(80).v, 0, 'PWM 80 eşiğin altında: robot kımıldamaz');
    const a = at(120);
    const b = at(180);
    return { 'Kararlı hız (HIZ = 120)': a.v, 'Kararlı hız (HIZ = 180)': b.v, 'Motor başına akım, sabit hızda (HIZ = 180)': b.wl.I };
  },
  'l20-enkoder': () => {
    const r = robo('l20-enkoder', (s) => s.replace('ileri(100)', 'ileri(50)').replace('sagaDon(90)', 'sagaDon(120)'));
    const p0 = { ...r.w.robot };
    r.run(5, () => /Sol: \d+ sag: \d+/.test(r.ser) && r.w.robot.v === 0);
    const out = { 'Sol darbe sayısı (50 cm)': Number(r.ser.match(/Sol: (\d+)/)[1]) };
    r.run(0.2);
    out['Gerçek yol (50 cm)'] = r.w.stats.distance;
    r.run(5, () => /Tamam/.test(r.ser)).run(0.5);
    out['Gerçek dönüş açısı (120°)'] = ((r.w.robot.th - p0.th) * 180) / Math.PI;
    return out;
  },
  'l20-pid': () => {
    const go = (kp, kd, tb) => robo('l20-pid', ROBOT_CODE.pidLine.replace('Kp = 0.07', `Kp = ${kp}`).replace('Kd = 0.9', `Kd = ${kd}`).replace('TABAN = 150', `TABAN = ${tb}`)).run(15, (w) => w.stats.goal).w.stats;
    const a = go('0.1', '1.5', 180);
    const b = go('0.15', '0.0', 150);
    return { 'Hedefe varış süresi (Kp = 0,1, Kd = 1,5, TABAN = 180)': a.goalTime, 'Gidilen yol (Kp = 0,1, Kd = 1,5)': a.distance / 100, 'Hedefe varış süresi (Kp = 0,15, Kd = 0, TABAN = 150)': b.goalTime };
  },
  'l20-kol': () => {
    const r = robo('l20-kol', ROBOT_CODE.armAuto.replace(/  tasi\(16[\s\S]*?git\(12, 12, 0\);/, '  git(14, 10, 8);')).run(1.5);
    const a = armAngles(r.sim, r.map);
    const tip = armFK(a).tip;
    return { 'Taban servosu (hedef 14, 10, 8)': a.base, 'Omuz servosu': a.shoulder, 'Dirsek servosu': a.elbow, 'Uç yüksekliği y': tip[1], 'Uç uzaklığı r': Math.hypot(tip[0], tip[2]) };
  },
  'l20-denge': () => {
    const go = (kp, ki, kd) => robo('l20-denge', ROBOT_CODE.balance.replace('Kp = 150', `Kp = ${kp}`).replace('Ki = 40', `Ki = ${ki}`).replace('Kd = 6', `Kd = ${kd}`));
    const out = { 'Devrilme süresi (Kp = Ki = Kd = 0)': go(0, 0, 0).run(2, (w) => w.stats.fallen).w.stats.upright };
    const steady = (r) => {
      let m = 0;
      r.run(10, (w) => (w.stats.time > 4 && (m = Math.max(m, Math.abs(w.robot.tilt))), false));
      assert.equal(r.w.stats.fallen, false, 'denge: 10 s ayakta');
      return (m * 180) / Math.PI;
    };
    out['En büyük eğim, 4–10 s arası (Kp = 80, Kd = 4)'] = steady(go(80, 40, 4));
    out['En büyük eğim, 4–10 s arası (Kp = 200, Kd = 8)'] = steady(go(200, 40, 8));
    return out;
  },
  'l20-sumo': () => {
    const turn = (p) => {
      const r = robo('l20-sumo', ROBOT_CODE.sumo.replace('motorlar(150, -150)', `motorlar(${p}, -${p})`).replace('d < 70', 'd < 0')).run(1.5);
      return { T: (2 * Math.PI) / r.w.robot.w, I: Math.abs(r.w.robot.wl.I) };
    };
    const win = (p) => robo('l20-sumo', ROBOT_CODE.sumo.replaceAll('255, 255', `${p}, ${p}`)).run(10, (w) => w.stats.sumo.wins >= 1).w.stats.time;
    return { 'Bir tam dönüş (±150 PWM)': turn(150).T, 'Bir tam dönüş (±200 PWM)': turn(200).T, 'İlk rauntu kazanma (saldırı 255 PWM)': win(255), 'İlk rauntu kazanma (saldırı 180 PWM)': win(180) };
  },
  'l20-labirent': () => {
    const r = robo('l20-labirent', ROBOT_CODE.lineMaze.replace('HIZ = 110', 'HIZ = 100').replace('t0 < 260', 't0 < 330'));
    let v = 0;
    r.run(45, (w) => ((v = Math.max(v, w.robot.v)), w.stats.goal));
    return { 'Düz yolda hız (HIZ = 100)': v, 'Geçilen kavşak sayısı': (r.ser.match(/Kavşak/g) || []).length, 'Girilen çıkmaz sayısı': (r.ser.match(/Çıkmaz/g) || []).length, 'Bitişe varış süresi (HIZ = 100)': r.w.stats.goalTime };
  },
  'l20-engel': () => {
    const stop = (h) => {
      const r = robo('l20-engel', ROBOT_CODE.lineBlock.replace('HIZ = 140', `HIZ = ${h}`).replace('ENGEL = 18', 'ENGEL = 30').replace('dolas(); return;', 'motorlar(0, 0); delay(500); Serial.print("son: "); Serial.println(mesafe(TRIG, ECHO)); while (true) {}'));
      r.run(12, () => /son: \d+\D/.test(`${r.ser} `) && /son: \d/.test(r.ser));
      return { d: Number(r.ser.match(/son: (\d+)/)[1]), v: r.w.stats.distance / (r.w.stats.time - 0.6) };
    };
    const a = stop(140);
    const b = stop(200);
    return { 'Durduktan sonra ön sonar (HIZ = 140, ENGEL = 30)': a.d, 'Durduktan sonra ön sonar (HIZ = 200, ENGEL = 30)': b.d, 'Çizgi izlerken ortalama hız (HIZ = 200)': b.v };
  },
  'l20-koridor': () => {
    const go = (kp, kd) => robo('l20-koridor', ROBOT_CODE.corridor.replace('KP = 2.5, KD = 150.0', `KP = ${kp}, KD = ${kd}`));
    const a = go('2.5', '75.0').run(15, (w) => w.stats.goal).w.stats;
    const b = go('5.0', '0.0').run(15, (w) => w.stats.collisions > 0).w.stats;
    assert.equal(a.collisions, 0, 'koridor: çarpma yok');
    return { 'Koridoru bitirme süresi (KP = 2,5, KD = 75)': a.goalTime, 'Ortalama sapma (KP = 2,5, KD = 75)': a.centerErr, 'En büyük sapma (KP = 2,5, KD = 75)': a.centerMax, 'İlk çarpmaya kadar süre (KP = 5, KD = 0)': b.time };
  },
  'l20-konvoy': () => {
    const go = (kp, ki, kd) => robo('l20-konvoy', ROBOT_CODE.convoy.replace('KP = 5.0, KI = 3.0, KD = 2.0', `KP = ${kp}, KI = ${ki}, KD = ${kd}`));
    const g = [];
    go('8.0', '0.0', '0.0').run(4.5, (w) => (w.stats.time > 2.5 && g.push(w.stats.follow.gap), false));
    const out = { 'Aralık, lider 25 cm/s iken (KP = 8, KI = KD = 0)': g.reduce((t, q) => t + q, 0) / g.length };
    const q = go('4.0', '2.0', '1.5').run(20).w.stats;
    assert.equal(q.collisions, 0, 'konvoy: çarpma yok');
    return { ...out, 'Aralık hatası, karesel ortalama (KP = 4, KI = 2, KD = 1,5)': q.follow.rms, 'En yakın aralık (KP = 4, KI = 2, KD = 1,5)': q.follow.min };
  },
  'l20-odometri': () => {
    const go = (m) => {
      const r = robo('l20-odometri', ROBOT_CODE.odometry.replaceAll('CHANGE', m).replace(/  git\(120[\s\S]*?ev\n/, ''));
      r.run(6, () => /Tahmin.*θ/s.test(r.ser) && r.w.robot.v < 0.1).run(0.4);
      return { d: r.w.stats.distance, x: Number(r.ser.match(/x=(-?[\d.]+)/)[1]) };
    };
    const a = go('CHANGE');
    const b = go('RISING');
    return { 'Gerçek yol, CHANGE (hedef 80 cm)': a.d, 'Kodun tahmini x, CHANGE': a.x, 'Gerçek yol, RISING (hedef 80 cm)': b.d, 'Kodun tahmini x, RISING': b.x };
  },
  'l20-park': () => {
    const go = (e, g) => {
      const r = robo('l20-park', ROBOT_CODE.parking.replace('GEREKEN = 25', `GEREKEN = ${g}`).replace('ESIK = 30', `ESIK = ${e}`));
      r.run(8, () => (r.ser.match(/Bosluk: [\d.]+ cm/g) || []).length >= 2);
      return [...r.ser.matchAll(/Bosluk: ([\d.]+) cm/g)].map((m) => Number(m[1]));
    };
    const a = go(25, 20);
    const b = go(35, 20);
    return { 'Dar boşluk (30 cm), ESIK = 25': a[0], 'Geniş boşluk (50 cm), ESIK = 25': a[1], 'Dar boşluk (30 cm), ESIK = 35': b[0], 'Geniş boşluk (50 cm), ESIK = 35': b[1] };
  },
  'l20-jiro': () => {
    const go = (j, d) => {
      const r = robo('l20-jiro', ROBOT_CODE.gyro.replace('JIRO = true', `JIRO = ${j}`).replace(/  for \(int k = 0; k < 4[\s\S]*?\n  \}\n/, `  sagaDon(${d});\n  Serial.println("bitti");\n`));
      const t0 = r.w.robot.th;
      let a = 0;
      let p = t0;
      r.run(6, (w) => {
        a += Math.atan2(Math.sin(w.robot.th - p), Math.cos(w.robot.th - p));
        p = w.robot.th;
        return /bitti/.test(r.ser);
      });
      return (a * 180) / Math.PI;
    };
    return { 'Gerçek dönüş, enkoderle (istenen 45°)': go(false, 45), 'Gerçek dönüş, enkoderle (istenen 180°)': go(false, 180), 'Gerçek dönüş, jiroskopla (istenen 45°)': go(true, 45), 'Gerçek dönüş, jiroskopla (istenen 180°)': go(true, 180) };
  },
  'l20-isik': () => {
    const r = robo('l20-isik', (s) => s.replaceAll(/motorlar\((?!int)[^;]*;/g, 'motorlar(0, 0);')).run(0.5);
    const [, l, g] = r.ser.split(/[\r\n]+/).map((s) => s.match(/^(\d+),(\d+)$/)).filter(Boolean).at(-1) ?? [...r.ser.matchAll(/(\d+),(\d+)/g)].at(-1);
    const lx = r.c.components.filter((c) => c.type === 'ldr').map((c) => c.props.lux);
    const s = robo('l20-isik', ROBOT_CODE.light.replace('BAZ = 130', 'BAZ = 170')).run(15, (w) => w.stats.checkpoints >= 3).w.stats;
    return { 'Sol gözün ışığı (başlangıçta)': lx[0], 'Sağ gözün ışığı (başlangıçta)': lx[1], 'Sol göz, analogRead(A0)': Number(l), 'Sağ göz, analogRead(A1)': Number(g), 'Üç lambaya ulaşma süresi (BAZ = 170)': s.time };
  },
  'l20-supurge': () => {
    const r = robo('l20-supurge', ROBOT_CODE.vacuum.replace('RASTGELE = 150', 'RASTGELE = 0')).run(6);
    const out = { 'Kapsama, spiral sonunda (6 s)': 100 * r.w.stats.cleaned };
    r.run(14);
    return { ...out, 'Kapsama, 20 s (RASTGELE = 0)': 100 * r.w.stats.cleaned, 'Gidilen yol, 20 s': r.w.stats.distance / 100 };
  },
  'l20-hiz': () => {
    const go = (kp, il) => {
      const at = { duz: [], cik: [], in: [] };
      const r = robo('l20-hiz', ROBOT_CODE.hillspeed.replace('KP = 6.0, KI = 15.0', `KP = ${kp}, KI = 0.0`).replace('ILERI = 95', `ILERI = ${il}`));
      r.run(14, (w) => {
        const { x, v } = w.robot;
        if (x > -110 && x < -90) at.duz.push(v);
        if (x > -55 && x < -28) at.cik.push(v);
        if (x > 60 && x < 82) at.in.push(v);
        return w.stats.goal;
      });
      const avg = (a) => a.reduce((s, q) => s + q, 0) / a.length;
      return { duz: avg(at.duz), cik: avg(at.cik), in: avg(at.in) };
    };
    const a = go('0.0', 140);
    const b = go('6.0', 95);
    return { 'Düzlükte hız (KP = KI = 0, ILERI = 140)': a.duz, 'Yokuşta hız (KP = KI = 0, ILERI = 140)': a.cik, 'İnişte hız (KP = KI = 0, ILERI = 140)': a.in, 'Yokuşta ortalama hız (KP = 6, KI = 0, ILERI = 95)': b.cik };
  },
  'l21-itki': () => {
    const k = open('l21-itki').run(2.5);
    const at = (p) => {
      k.set('Gaz', { position: p }).run(1.5);
      const m = k.sim.states.get(k.part('bldc').id);
      return { rpm: m.rpm, T: m.thrustG, I: Math.abs(k.I('lipo4s')) };
    };
    const a = at(30);
    const b = at(60);
    return { 'Devir, gaz %30': a.rpm, 'İtki, gaz %30': a.T, 'Devir, gaz %60': b.rpm, 'İtki, gaz %60': b.T, 'Pil akımı, gaz %60': b.I };
  },
  'l21-kv': () => {
    const k = open('l21-kv').run(4.7);
    const press = (n) => {
      for (let i = 0; i < n; i++) {
        k.set('button', { pressed: true }).run(0.15);
        k.set('button', { pressed: false }).run(0.6);
      }
      k.run(0.5);
      return { rpm: k.sim.states.get(k.part('bldc').id).rpm, V: k.V('lipo4s'), I: Math.abs(k.I('lipo4s')) };
    };
    const a = press(2);
    const b = press(3);
    return { 'Devir, gaz %20': a.rpm, 'Devir, gaz %50': b.rpm, 'Pil akımı, gaz %50': b.I, 'Pil gerilimi, gaz %50': b.V };
  },
  'l21-tasarim': () => {
    const A = analyze({ ...PRESETS.f450, payload: 300 });
    return { 'Kalkış ağırlığı (F450 + 300 g yük)': A.weight.total, 'İtki/ağırlık (F450 + 300 g yük)': A.tw, 'Askı akımı (F450 + 300 g yük)': A.hover.Ibat, 'Uçuş süresi, askıda (F450 + 300 g yük)': A.tHover };
  },
  'l21-pid': () => {
    const go = (kind, roll) => runManeuver(PRESETS.fs5, kind, roll ? { roll: { p: 45, i: 80, d: 30, ff: 120, ...roll } } : null, { profile: 'dengeli' }).metrics;
    return {
      'Yükselme süresi, 30° yatış adımı': go('roll').rise,
      'Yükselme süresi, yaw 90° dönüş': go('yaw').rise,
      'Aşım, irtifa basamağı +2 m': go('alt').overshoot,
      'Aşım, oran darbesi (roll FF = 0)': go('rate', { ff: 0 }).overshoot,
      'Aşım, oran darbesi (roll P = 60, D = 15)': go('rate', { p: 60, d: 15 }).overshoot,
    };
  },
  'l21-mod': () => {
    const fly = (mode, w) => {
      const body = new DroneBody(PRESETS.f450, { noise: 1, seed: 3, wind: [0, 0, 0], gust: 0 });
      const fc = new FlightController(PRESETS.f450, { gps: true });
      const run = (s, rc) => {
        for (let i = 0; i < s * 50; i++) {
          if (rc) fc.setRC({ thr: 0.5, roll: 0, pitch: 0, yaw: 0 });
          stepFlight(body, fc, 0.02);
        }
      };
      run(1);
      fc.takeoff(3);
      run(6);
      fc.setMode(mode);
      run(3, true);
      const thr = fc.out.reduce((a, b) => a + b, 0) / fc.out.length;
      body.opts.wind = [w, 0, 0];
      run(5, true);
      return { thr: 100 * thr, v: Math.hypot(body.vel[0], body.vel[2]) };
    };
    const a = fly('alt', 4);
    const p = fly('pos', 6);
    assert.ok(p.v < 0.5, 'konum tut: hız sıfıra yakın');
    return { 'Askı gazı (F450)': a.thr, 'Sürüklenme hızı, 5 s sonra (İrtifa, 4 m/s)': a.v, 'Sürüklenme hızı, 5 s sonra (İrtifa, 6 m/s)': fly('alt', 6).v };
  },
  'l21-gorev': () => {
    const t = (v) => Number(mis('halka', () => `void setup() { Serial.begin(9600); kalkis(9); hizAyarla(${v}); bekle(3000); unsigned long t0 = millis(); git(0, 30, 9); Serial.println((millis() - t0) / 1000.0); in(); } void loop() {}`).out[0]);
    const r = mis('inis', (s) => s.replace('bekle(1500)', 'bekle(4000)'));
    return { '30 m uçuş süresi (3 m/s)': t(3), '30 m uçuş süresi (6 m/s)': t(6), 'Hassas inişte merkeze uzaklık (4 s bekleme)': num1(r.result.text, /uzaklık ([\d.]+)/) };
  },
  'l21-engel': () => {
    const d = (v) => {
      const r = mis('kesif', () => `void setup() { Serial.begin(9600); kalkis(9); hizAyarla(${v}); yonel(0, 60, 9); bekle(6000); float y0 = konumY(); yonel(konumX(), y0, 9); float m = 0; for (int i = 0; i < 200; i++) { m = max(m, konumY() - y0); bekle(20); } Serial.println(m); in(); } void loop() {}`);
      return Number(r.out[0]);
    };
    return { 'Durma yolu (1 m/s)': d(1), 'Durma yolu (3 m/s)': d(3), 'Durma yolu (4 m/s)': d(4) };
  },
  'l21-platform': () => {
    const code = `void setup() { Serial.begin(9600); kalkis(4); while (millis() < 15450) bekle(10); olc(); while (millis() < 31150) bekle(10); olc(); in(); }
void olc() { float x0 = hedefX(), y0 = hedefY(); unsigned long t0 = millis(); bekle(500); float dt = (millis() - t0) / 1000.0; float vx = (hedefX() - x0) / dt, vy = (hedefY() - y0) / dt; Serial.println(sqrt(vx * vx + vy * vy)); } void loop() {}`;
    const v = mis('platform', () => code).out.map(Number);
    const go = (o) => {
      const r = mis('platform', (s) => s.replaceAll('* 0.6', `* ${o}`));
      return r.result.ok ? num1(r.result.text, /uzaklık ([\d.]+)/) : null;
    };
    assert.equal(go('0.0'), null, 'öngörüsüz inilemez');
    return { 'Aracın hızı, ovalin yan ucunda (t = 15,7 s)': v[0], 'Aracın hızı, ovalin kuzey ucunda (t = 31,4 s)': v[1], 'İşarete uzaklık (öngörü 0,8 s)': go('0.8') };
  },
  'l21-aski': () => {
    const sw = (v) => (mis('aski', (s) => s.replace('hizAyarla(2)', `hizAyarla(${v})`)).run.body.sling.maxSwing * 180) / Math.PI;
    return { 'En büyük salınım (1 m/s)': sw(1), 'En büyük salınım (2 m/s)': sw(2), 'En büyük salınım (4 m/s)': sw(4) };
  },
  'l21-yasak': () => {
    const r = mis('yasak', (s) => s.replace('PAY = 1.5', 'PAY = 2.0'));
    const pts = [[0, 0], ...r.out.map((t) => t.match(/^Ara nokta: ([-\d.]+), ([-\d.]+)/)).filter(Boolean).map((m) => [Number(m[1]), Number(m[2])])];
    let L = 0;
    for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return { 'Izgara yolu (PAY = 2)': num1(r.out.join('\n'), /Izgara yolu: (\d+)/), 'Ara nokta sayısı (PAY = 2)': pts.length - 1, 'Ara noktaların toplam uzunluğu (PAY = 2)': L, 'Uçulan yol (PAY = 2)': num1(r.result.text, /Yol ([\d.]+)/) };
  },
  'l21-hat': () => {
    const g = mis('hat', () => 'void setup() { Serial.begin(9600); hizAyarla(2); kalkis(12); git(0, 10, 12); bekle(1000); float x = 0; float son = 0; while (hatGor() && x < 9) { x = x + 0.1; yonel(-x, 10, 12); bekle(250); son = hatX(); } Serial.println(son); eveDon(); } void loop() {}');
    const go = (v, il) => {
      const r = mis('hat', (s) => s.replace('ILERI = 3.0', `ILERI = ${il}`).replace('hizAyarla(2)', `hizAyarla(${v})`).replace('  while (!hatSonu()) {', '  unsigned long t0 = millis();\n  while (!hatSonu()) {').replace('  Serial.println("Hattın', '  Serial.println((millis() - t0) / 1000.0);\n  Serial.println("Hattın'));
      return { t: Number(r.out[0]), e: num1(r.result.text, /sapma ([\d.]+)/) };
    };
    const a = go(1.5, '3.0');
    return { 'Hattın kaybolduğu yana uzaklık (12 m)': Number(g.out[0]), 'İzleme süresi (1,5 m/s, ILERI = 3)': a.t, 'Ortalama sapma (1,5 m/s, ILERI = 3)': a.e, 'Ortalama sapma (3 m/s, ILERI = 5)': go(3, '5.0').e };
  },
  'l21-kule': () => {
    const r = mis('kule', (s) => s.replace('R = 7;', 'R = 6;'));
    const f = r.out.map((t) => t.match(/Fotoğraf \d: \(([-\d.]+), ([-\d.]+)\) h ([\d.]+)/)).filter(Boolean).map((m) => m.slice(1).map(Number));
    return { '1. fotoğrafın x koordinatı (doğu)': f[0][0], '2. fotoğrafın y koordinatı (kuzey)': f[1][1], '5. fotoğrafın yüksekliği': f[4][2], 'Geçerli fotoğraf sayısı': num1(r.result.text, /^(\d)\/8/) };
  },
  'l21-cati': () => {
    const r = mis('cati', (s) => s.replace('AGL = 3', 'AGL = 2.5').replace('    bool duvar = onMesafe()', '    Serial.print(konumY(), 1); Serial.print(" "); Serial.println(yuzey, 2);\n    bool duvar = onMesafe()'));
    const over = (a, b) => {
      const v = r.out.map((t) => t.split(' ').map(Number)).filter(([y]) => y > a && y < b).map((q) => q[1]);
      return v.reduce((s, q) => s + q, 0) / v.length;
    };
    return { '1. binanın yüksekliği (irtifa − lidar)': over(8, 12), '3. binanın yüksekliği (irtifa − lidar)': over(24, 28), '4. binanın yüksekliği (irtifa − lidar)': over(32, 36), 'Bantta geçen yol (AGL = 2,5)': num1(r.result.text, /%(\d+)/) };
  },
  'l21-ikmal': () => {
    const r = mis('ikmal', (s) => s.replace('H = 14', 'H = 18'));
    const w = r.out.join('\n').match(/Rüzgâr ([-\d.]+), ([-\d.]+) m\/s → bırakma noktası ([-\d.]+), ([-\d.]+)/).slice(1).map(Number);
    const n = mis('ikmal', (s) => s.replace('H = 14', 'H = 18').replace('TX - wx * t, by = TY - wy * t', 'TX, by = TY'));
    return { 'Rüzgârın doğu bileşeni (4 s ortalama)': w[0], 'Bırakma noktasının x koordinatı (H = 18 m)': w[2], 'Hedefe uzaklık, düzeltmesiz (H = 18 m)': num1(n.result.text, /hedefe ([\d.]+)/), 'Hedefe uzaklık, düzeltmeli (H = 18 m)': num1(r.result.text, /hedefe ([\d.]+)/) };
  },
};

/** Zamanlama ya da gürültü yüzünden %3'ten geniş tutulan satırlar: 'ders|ölçüm' → tolerans */
const TOL = {};

for (const [id, f] of Object.entries(M)) {
  if (process.env.ONLY && !id.startsWith(process.env.ONLY)) continue;
  test(id, async () => {
    const got = await f();
    if (process.env.PRINT) {
      console.log(id);
      for (const [n, v] of Object.entries(got)) console.log('  ', n, '=', Number(v.toPrecision(5)));
      return;
    }
    const rows = LABS[id].lab.expected.slice(1);
    assert.ok(Object.keys(got).length, `${id}: ölçüm yok`);
    for (const [name, v] of Object.entries(got)) {
      const row = rows.find((r) => r[0] === name);
      assert.ok(row, `${id}: satır yok: ${name}`);
      const cell = labNumber(row[2]);
      assert.ok(cell, `${id}: sayı okunamadı: ${name}: ${row[2]}`);
      const tol = TOL[`${id}|${name}`] ?? 0.03;
      assert.ok(Math.abs(cell.v - v) <= tol * Math.abs(v) + 1e-12, `${id}: ${name}: yazılan ${row[2]} (${cell.v}), ölçülen ${v}`);
    }
    // sayısal her satır ya burada ölçülür ya da hücre sayı değildir
    for (const r of rows) if (!(r[0] in got)) assert.equal(labNumber(r[2]), null, `${id}: denetlenmeyen sayı: ${r[0]}: ${r[2]}`);
  });
}

if (!process.env.ONLY && !process.env.PRINT) test('les-c: her föyün en az bir sayısal satırı denetlenir', () => assert.deepEqual(Object.keys(LABS).filter((id) => !M[id]), []));
