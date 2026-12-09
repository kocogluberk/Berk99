// r4a parçaları: pasifler, yarı iletkenler, giriş/çıkış elemanları — elektriksel davranış, kartlar, modeller.
import './helpers/canvas-stub.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { PARTS as R4A, ktyR, JFET_MODELS } from '../src/parts/r4a.js';
import { localTerminals } from '../src/parts/index.js';
import { datasheetOf } from '../src/parts/datasheets.js';
import { PRICES } from '../src/prices.js';
import { partNameEn } from '../src/i18n.js';
import { ICONS } from '../src/ui/library.js';
import { buildModel, modelBounds } from '../src/models/index.js';
import { checkSheet } from './sheet-rules.js';

const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≉ ${b} (±${tol})`);
const pin = (c, comp, name) => {
  const i = c.terminalsOf(comp).findIndex((p) => p.name === name);
  assert.ok(i >= 0, `${comp.type}: ${name} yok`);
  return { id: comp.id, t: i };
};
const T = (comp, t) => ({ id: comp.id, t });
let zz = 0;
function supply(V = 5, c = new Circuit()) {
  const bat = c.addComponent('battery', { voltage: V, internalR: 0.001 }, { x: -20, z: (zz += 7) });
  return { c, P: T(bat, 0), G: T(bat, 1), bat };
}
function res(c, a, b, R) {
  const r = c.addComponent('resistor', { resistance: R, ratedPower: 100 }, { x: 30, z: (zz += 5) });
  c.addWire(a, T(r, 0));
  c.addWire(T(r, 1), b);
  return r;
}
const TYPES = ['trimpot', 'ptc', 'filmcap', 'shunt', 'jfet', 'diac', 'bicolorled', 'flashled', 'ssr', 'keyswitch', 'rotswitch', 'slotopto'];

test('r4a: 12 parça; kart, fiyat, İngilizce ad, simge', () => {
  assert.deepEqual(R4A.map((p) => p.type), TYPES);
  for (const def of R4A) {
    const ds = datasheetOf(def.type);
    assert.ok(ds?.pins, `${def.type}: bilgi kartı/pinler`);
    const c = { type: def.type, props: def.defaults(), label: def.prefix };
    for (const t of localTerminals(c)) assert.ok(ds.pins[t.name], `${def.type}: ${t.name} ucu kartta açıklanmamış`);
    assert.ok(Number.isFinite(PRICES[def.type]) && PRICES[def.type] > 0, `${def.type}: fiyat`);
    assert.ok(partNameEn(def.type), `${def.type}: İngilizce ad`);
    assert.ok(ICONS[def.type], `${def.type}: simge`);
  }
});

test('r4a: ayrıntılı kartlar kurallara uyar', () => {
  for (const t of TYPES) assert.deepEqual(checkSheet(t), [], t);
});

test('r4a: 3B modeller tarayıcısız kurulur, sınırlar sonlu, ağ sayısı makul', () => {
  for (const t of TYPES) {
    const c = new Circuit();
    const comp = c.addComponent(t, {}, { x: 0, z: 0 });
    const g = buildModel(comp);
    const b = modelBounds(g);
    assert.ok([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite), `${t}: sınır`);
    assert.ok(b.min.y > -0.15, `${t}: zeminin altına taşıyor (${b.min.y})`);
    let meshes = 0;
    g.traverse((o) => o.isMesh && meshes++);
    assert.ok(meshes >= 2 && meshes <= 40, `${t}: ${meshes} ağ`);
  }
});

test('r4a: her parça beslenince çözüm hatasız', () => {
  for (const def of R4A) {
    const { c, P, G } = supply(5);
    const u = c.addComponent(def.type, {}, { x: 0, z: 0 });
    const n = localTerminals(u).length;
    res(c, P, T(u, 0), 1000);
    c.addWire(G, T(u, n - 1));
    const r = c.solve();
    assert.ok(r.comp.get(u.id), `${def.type}: sonuç yok`);
    assert.ok(!r.warnings.some((w) => /çözülemedi/.test(w)), `${def.type}: ${r.warnings.join(' | ')}`);
    const sim = new Simulation(c);
    for (let k = 0; k < 10; k++) sim.advance(1 / 60);
    assert.ok(!sim.result.warnings.some((w) => /çözülemedi/.test(w)), `${def.type} (zamanlı): ${sim.result.warnings.join(' | ')}`);
  }
});

test('trimpot: silici gerilimi konumla doğrusal', () => {
  for (const pos of [0, 25, 50, 80, 100]) {
    const { c, P, G } = supply(5);
    const u = c.addComponent('trimpot', { position: pos }, { x: 0, z: 0 });
    c.addWire(P, pin(c, u, '1'));
    c.addWire(G, pin(c, u, '3'));
    const r = c.solve().comp.get(u.id);
    near(r.wiper, 5 - (5 * pos) / 100, 0.01, `konum ${pos}`);
  }
});

test('PTC (KTY81-110): R25 = 1000 Ω, datasheet tablosu ve bölücü gerilimi', () => {
  near(ktyR(25), 1000, 0.01);
  near(ktyR(0), 815, 5);
  near(ktyR(100), 1696, 8);
  near(ktyR(-55), 490, 6);
  const out = (T0) => {
    const { c, P, G } = supply(5);
    const u = c.addComponent('ptc', { temperature: T0 }, { x: 0, z: 0 });
    const r = res(c, P, T(u, 0), 2700);
    c.addWire(T(u, 1), G);
    return c.solve().comp.get(u.id).V;
  };
  near(out(25), (5 * 1000) / 3700, 0.005);
  assert.ok(out(80) > out(25) + 0.3, 'sıcaklık artınca gerilim yükselir');
});

test('film kondansatör: RC şarjı τ = RC’de %63', () => {
  const { c, P, G } = supply(5);
  const u = c.addComponent('filmcap', { capacitance: 1 }, { x: 0, z: 0 });
  res(c, P, T(u, 0), 10000); // τ = 10 ms
  c.addWire(T(u, 1), G);
  const sim = new Simulation(c);
  sim.advance(0.01);
  near(sim.result.comp.get(u.id).V, 5 * (1 - Math.exp(-1)), 0.12);
  const over = c.addComponent('filmcap', { capacitance: 0.1, ratedVoltage: 63 }, { x: 0, z: 9 });
  const s2 = supply(80, c);
  c.addWire(s2.P, T(over, 0));
  c.addWire(s2.G, T(over, 1));
  assert.ok(c.solve().warnings.some((w) => /dayanma/.test(w)));
});

test('şönt: 1 A’de 0,1 Ω → 100 mV; aşırı güçte uyarı', () => {
  const { c, P, G } = supply(10);
  const u = c.addComponent('shunt', { resistance: 0.1 }, { x: 0, z: 0 });
  res(c, P, T(u, 0), 9.9);
  c.addWire(T(u, 1), G);
  const r = c.solve();
  near(r.comp.get(u.id).mv, 100, 1);
  near(r.comp.get(u.id).I, 1, 0.01);
  assert.ok(!r.warnings.some((w) => /şönt ısınıyor/.test(w)));
  const s = supply(10);
  const u2 = s.c.addComponent('shunt', { resistance: 0.1, ratedPower: 1 }, { x: 0, z: 0 });
  res(s.c, s.P, T(u2, 0), 1.9); // ~5 A → 2,5 W
  s.c.addWire(T(u2, 1), s.G);
  assert.ok(s.c.solve().warnings.some((w) => /şönt ısınıyor/.test(w)));
});

test('JFET: Vgs = 0 → Idss; Vgs = Vp → kesim; kare yasası', () => {
  for (const [model, m] of Object.entries(JFET_MODELS)) {
    const Id = (vgs) => {
      const { c, P, G } = supply(10);
      const q = c.addComponent('jfet', { model }, { x: 0, z: 0 });
      const am = c.addComponent('ammeter', {}, { x: 5, z: 0 });
      c.addWire(P, T(am, 0));
      c.addWire(T(am, 1), pin(c, q, 'D'));
      c.addWire(pin(c, q, 'S'), G);
      const g = supply(-vgs, c); // kapı: GND’ye göre vgs (bataryanın − ucu kapıya)
      c.addWire(g.P, G);
      c.addWire(g.G, pin(c, q, 'G'));
      return c.solve().comp.get(q.id).I;
    };
    const lam = 1 + 0.01 * 10;
    near(Id(0), m.idss * lam, m.idss * 0.03, `${model} Idss`);
    near(Id(m.vp / 2), (m.idss / 4) * lam, m.idss * 0.03, `${model} Vgs = Vp/2`);
    assert.ok(Math.abs(Id(m.vp - 0.2)) < 1e-6, `${model} kesim`);
  }
});

test('JFET: G–S kısa devre iki bacaklı sabit akım kaynağı', () => {
  for (const V of [5, 15]) {
    const { c, P, G } = supply(V);
    const q = c.addComponent('jfet', { model: '2N5457' }, { x: 0, z: 0 });
    const led = c.addComponent('led', {}, { x: 4, z: 0 });
    c.addWire(P, pin(c, q, 'D'));
    c.addWire(pin(c, q, 'S'), pin(c, q, 'G'));
    c.addWire(pin(c, q, 'S'), T(led, 0));
    c.addWire(T(led, 1), G);
    near(c.solve().comp.get(led.id).I, 0.003, 0.0004, `${V} V`);
  }
});

test('diyak: 32 V altında yalıtır, üstünde iletip geri düşer; RC gevşemeli osilatör', () => {
  const drive = (V) => {
    const { c, P, G } = supply(V);
    const d = c.addComponent('diac', {}, { x: 0, z: 0 });
    res(c, P, T(d, 0), 10000);
    c.addWire(T(d, 1), G);
    return c.solve().comp.get(d.id);
  };
  const off = drive(30);
  assert.ok(!off.on && Math.abs(off.I) < 1e-6, 'kırılmanın altında yalıtır');
  const on = drive(45);
  assert.ok(on.on, 'kırılmanın üstünde iletir');
  assert.ok(on.V < 32 - 4 && on.V > 20, `iletimde gerilim geri düşer: ${on.V}`);
  // ters yön: simetrik
  const { c, P, G } = supply(45);
  const d = c.addComponent('diac', {}, { x: 0, z: 0 });
  res(c, P, T(d, 1), 10000);
  c.addWire(T(d, 0), G);
  assert.ok(c.solve().comp.get(d.id).on, 'ters yönde de tetiklenir');
  // 50 V → 100 kΩ → 1 µF, diyak + 100 Ω kondansatörü boşaltır
  {
    const s = supply(50);
    const cap = s.c.addComponent('filmcap', { capacitance: 1, ratedVoltage: 100 }, { x: 0, z: 0 });
    res(s.c, s.P, T(cap, 0), 100000);
    s.c.addWire(T(cap, 1), s.G);
    const dd = s.c.addComponent('diac', {}, { x: 0, z: 6 });
    s.c.addWire(T(cap, 0), T(dd, 0));
    res(s.c, T(dd, 1), s.G, 100);
    const sim = new Simulation(s.c);
    let fires = 0;
    let prev = false;
    let vmax = 0;
    let vmin = 99;
    for (let k = 0; k < 400; k++) {
      sim.advance(1 / 1000);
      const r = sim.result.comp.get(dd.id);
      if (r.on && !prev) fires++;
      prev = r.on;
      if (k > 100) {
        vmax = Math.max(vmax, sim.result.comp.get(cap.id).V);
        vmin = Math.min(vmin, sim.result.comp.get(cap.id).V);
      }
    }
    assert.ok(fires >= 6, `ateşleme sayısı ${fires}`);
    assert.ok(vmax < 33.5 && vmax > 30.5, `tepe ${vmax}`);
    assert.ok(vmin > 22 && vmin < 28.5, `dip ${vmin}`);
  }
});

test('iki renkli LED: yön kırmızı/yeşil seçer, aşırı akımda yanar', () => {
  const run = (rev) => {
    const { c, P, G } = supply(5);
    const u = c.addComponent('bicolorled', {}, { x: 0, z: 0 });
    res(c, P, T(u, rev ? 1 : 0), 220);
    c.addWire(T(u, rev ? 0 : 1), G);
    return c.solve().comp.get(u.id);
  };
  const a = run(false);
  assert.ok(a.rgb[0] > 0.5 && a.rgb[1] === 0, 'A + → kırmızı');
  near(a.ir, (5 - 1.9) / 220, 0.002);
  const b = run(true);
  assert.ok(b.rgb[1] > 0.5 && b.rgb[0] === 0, 'B + → yeşil');
  const { c, P, G } = supply(5);
  const u = c.addComponent('bicolorled', {}, { x: 0, z: 0 });
  c.addWire(P, T(u, 1));
  c.addWire(T(u, 0), G);
  c.solve();
  assert.ok(u.props.burned, 'dirençsiz yanar');
});

test('flaşör LED: ~2 Hz yanıp söner, frekans seçilebilir', () => {
  for (const rate of [1.5, 2, 3]) {
    const { c, P, G } = supply(5);
    const u = c.addComponent('flashled', { rate }, { x: 0, z: 0 });
    res(c, P, T(u, 0), 150);
    c.addWire(T(u, 1), G);
    const sim = new Simulation(c);
    let edges = 0;
    let prev = null;
    let maxI = 0;
    let minI = 1;
    for (let k = 0; k < 240; k++) {
      sim.advance(1 / 120); // 2 s
      const r = sim.result.comp.get(u.id);
      const on = r.brightness > 0.3;
      if (prev !== null && on !== prev) edges++;
      prev = on;
      maxI = Math.max(maxI, r.I);
      minI = Math.min(minI, r.I);
    }
    near(edges, 2 * rate * 2, 1, `${rate} Hz kenar sayısı`);
    assert.ok(maxI > 0.01 && maxI < 0.025, `yanarken akım ${maxI}`);
    assert.ok(minI < 0.001, `sönükken akım ${minI}`);
    assert.ok(!u.props.burned);
  }
});

test('SSR: girişle AC yükü sürer, sıfır geçişte açılır, DC yükte kilitlenir', () => {
  const build = () => {
    const c = new Circuit();
    const ac = c.addComponent('acsource', { vrms: 230, freq: 50 }, { x: -20, z: 0 });
    const u = c.addComponent('ssr', {}, { x: 0, z: 0 });
    const load = res(c, T(ac, 0), pin(c, u, '1 ~'), 460); // ~0,5 A
    c.addWire(pin(c, u, '2 ~'), T(ac, 1));
    const ctl = c.addComponent('battery', { voltage: 5, internalR: 0.01 }, { x: -20, z: 30 });
    const sw = c.addComponent('switch', { closed: false }, { x: -10, z: 30 });
    c.addWire(T(ctl, 0), T(sw, 0));
    c.addWire(T(sw, 1), pin(c, u, '3 +'));
    c.addWire(pin(c, u, '4 −'), T(ctl, 1));
    return { c, u, load, sw, ac };
  };
  const { c, u, load, sw } = build();
  const sim = new Simulation(c);
  const rms = (n) => {
    let s = 0;
    for (let k = 0; k < n; k++) {
      sim.advance(1 / 1000);
      s += sim.result.comp.get(load.id).I ** 2;
    }
    return Math.sqrt(s / n);
  };
  assert.ok(rms(40) < 0.005, 'giriş yokken yük akımı ~0 (yalnız söndürücü kaçağı)');
  sw.props.closed = true;
  sim.changed?.();
  // tepe anında giriş verildi (t = 45 ms ~ negatif tepe değil; sıfır geçişi beklemeli)
  let firstOnV = null;
  for (let k = 0; k < 30 && firstOnV == null; k++) {
    sim.advance(1 / 2000);
    const r = sim.result.comp.get(u.id);
    if (r.on) firstOnV = Math.abs(sim.result.comp.get(load.id).V) + Math.abs(r.V);
  }
  assert.ok(firstOnV != null, 'açılmadı');
  assert.ok(firstOnV < 60, `sıfır geçişe yakın açılmalı (|V| = ${firstOnV})`);
  near(rms(100), 230 / 460, 0.03, 'iletimde yük akımı (RMS)');
  near(sim.result.comp.get(u.id).iin, 0.0075 * Math.tanh(3.2 / 0.8), 0.0005, 'giriş akımı');
  sw.props.closed = false;
  rms(30);
  assert.ok(rms(40) < 0.005, 'giriş kesilince bir sonraki sıfır geçişte söner');
  // DC yük: açılınca kapanmaz
  {
    const c2 = new Circuit();
    const dc = c2.addComponent('battery', { voltage: 12, internalR: 0.01 }, { x: -20, z: 0 });
    const s2 = c2.addComponent('ssr', {}, { x: 0, z: 0 });
    const l2 = res(c2, T(dc, 0), pin(c2, s2, '1 ~'), 100);
    c2.addWire(pin(c2, s2, '2 ~'), T(dc, 1));
    const ctl = c2.addComponent('battery', { voltage: 5, internalR: 0.01 }, { x: -20, z: 30 });
    const sw2 = c2.addComponent('switch', { closed: true }, { x: -10, z: 30 });
    c2.addWire(T(ctl, 0), T(sw2, 0));
    c2.addWire(T(sw2, 1), pin(c2, s2, '3 +'));
    c2.addWire(pin(c2, s2, '4 −'), T(ctl, 1));
    const sim2 = new Simulation(c2);
    for (let k = 0; k < 10; k++) sim2.advance(1 / 60);
    assert.ok(sim2.result.comp.get(l2.id).I > 0.1, '12 V DC sıfır geçiş penceresinde açılır');
    sw2.props.closed = false;
    for (let k = 0; k < 10; k++) sim2.advance(1 / 60);
    assert.ok(sim2.result.comp.get(l2.id).I > 0.1, 'DC yükte kilitli kalır');
    assert.ok(sim2.result.warnings.some((w) => /DC yükü kesemez/.test(w)));
  }
});

test('klavye anahtarı: basılınca kapanır; Arduino INPUT_PULLUP ile okunur', async () => {
  const { c, P, G } = supply(5);
  const u = c.addComponent('keyswitch', {}, { x: 0, z: 0 });
  const r = res(c, P, T(u, 0), 10000);
  c.addWire(T(u, 1), G);
  near(c.solve().comp.get(r.id).I, 0, 1e-6);
  u.props.pressed = true;
  near(c.solve().comp.get(r.id).I, 0.0005, 1e-5);
  // MCU: tuş D2 ile GND arasında, basılınca LED (D13) yanar
  const m = new Circuit();
  const code = 'void setup(){ pinMode(2, INPUT_PULLUP); pinMode(13, OUTPUT); }\nvoid loop(){ digitalWrite(13, digitalRead(2) == LOW ? HIGH : LOW); delay(5); }';
  const uno = m.addComponent('uno', { code }, { x: 0, z: 0 });
  const k = m.addComponent('keyswitch', {}, { x: 20, z: 0 });
  const led = m.addComponent('led', {}, { x: 25, z: 5 });
  const tp = (name) => pin(m, uno, name);
  m.addWire(tp('2'), T(k, 0));
  m.addWire(T(k, 1), tp('GND'));
  res(m, tp('13'), T(led, 0), 220);
  m.addWire(T(led, 1), tp('GND'));
  const sim = new Simulation(m);
  for (let i = 0; i < 20; i++) sim.advance(1 / 60);
  assert.ok(sim.result.comp.get(led.id).I < 0.001, 'bırakılıyken LED sönük');
  k.props.pressed = true;
  for (let i = 0; i < 20; i++) sim.advance(1 / 60);
  assert.ok(sim.result.comp.get(led.id).I > 0.005, 'basılıyken LED yanar');
});

test('döner anahtar: C yalnız seçili konuma bağlanır; kademe eylemi döner', () => {
  for (let pos = 1; pos <= 4; pos++) {
    const { c, P, G } = supply(5);
    const u = c.addComponent('rotswitch', { pos }, { x: 0, z: 0 });
    c.addWire(P, pin(c, u, 'C'));
    const loads = [1, 2, 3, 4].map((k) => res(c, pin(c, u, String(k)), G, 1000));
    const r = c.solve();
    loads.forEach((l, i) => near(r.comp.get(l.id).I, i + 1 === pos ? 0.005 : 0, 1e-5, `konum ${pos}, uç ${i + 1}`));
  }
  const c = new Circuit();
  const u = c.addComponent('rotswitch', { pos: 4 }, { x: 0, z: 0 });
  const def = R4A.find((p) => p.type === 'rotswitch');
  def.actions.step(u);
  assert.equal(u.props.pos, 1);
  def.actions.step(u);
  assert.equal(u.props.pos, 2);
});

test('yarıklı optik algılayıcı: yarık boşken çıkış LOW, cisim girince HIGH', () => {
  const { c, P, G } = supply(5);
  const u = c.addComponent('slotopto', {}, { x: 0, z: 0 });
  res(c, P, pin(c, u, 'A'), 220); // IF ≈ 17 mA
  c.addWire(pin(c, u, 'K'), G);
  const pu = res(c, P, pin(c, u, 'C'), 10000);
  c.addWire(pin(c, u, 'E'), G);
  const out = () => 5 - c.solve().comp.get(pu.id).V;
  const r0 = c.solve().comp.get(u.id);
  near(r0.IF, (5 - 1.2) / 220, 0.0015, 'LED akımı');
  assert.ok(out() < 0.5, `boş yarık: LOW (${out()})`);
  u.props.blocked = true;
  assert.ok(out() > 4.9, `cisim: HIGH (${out()})`);
});
