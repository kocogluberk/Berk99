// Föy partisi les-a (seviye 1–6): "Simülasyon" sütunundaki her sayı devrede yeniden ölçülür, metin satırları gözlenir.
// Ölçülen değerleri görmek için: OLC=1 node --test tests/labs-les-a.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import LABS from '../src/labs/les-a.js';
import { labNumber } from '../src/labs/num.js';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { Bench } from '../src/presets.js';
import { runBode, cutoff } from '../src/ui/bode.js';

/** Dersin başlangıç devresi + ölçüm yardımcıları */
function kit(id) {
  const c = LESSONS.find((q) => q.id === id).setup();
  const sim = new Simulation(c);
  let far = 40; // eklenen parçalar masanın uzağına konur (breadboard deliklerine denk gelmesin)
  const k = { c, sim };
  /** s saniye ilerler; zamanla değişen devrede ölçü simülasyon saatidir (advance adımı 0,5 ms’ye yukarı yuvarlar) */
  k.run = (s) => {
    const t0 = sim.time;
    for (let i = 0; i < Math.round(s * 60) && sim.time - t0 < s - 1e-6; i++) sim.advance(1 / 60);
  };
  k.find = (type, i = 0) => c.components.filter((x) => x.type === type)[i];
  k.set = (x, props) => {
    Object.assign(x.props, props);
    sim.changed();
  };
  k.P = (x, n) => {
    if (typeof n === 'number') return { id: x.id, t: n };
    const t = c.terminalsOf(x).findIndex((p) => p.name === n || p.name.startsWith(n));
    assert.ok(t >= 0, `${x.type}: ${n} ucu`);
    return { id: x.id, t };
  };
  k.add = (type, props = {}) => c.addComponent(type, props, { x: (far += 8), z: 40 }, 0);
  /** [parça, uç, parça, uç] dörtlülerini kabloyla bağlar */
  k.wire = (...list) => {
    for (const [a, ta, b, tb] of list) c.addWire(k.P(a, ta), k.P(b, tb));
    sim.changed();
  };
  /** İki parça arasındaki kabloları siler (b verilmezse a'nın o ucundaki bütün kabloları) */
  k.cut = (a, ta, b) => {
    const p = k.P(a, ta);
    const on = (e, q) => e.id === q.id && e.t === q.t;
    const n = c.wires.length;
    c.wires = c.wires.filter((w) => !((on(w.a, p) && (!b || w.b.id === b.id)) || (on(w.b, p) && (!b || w.a.id === b.id))));
    assert.ok(c.wires.length < n, `${a.type} ${ta}: silinecek kablo yok`);
    sim.changed();
  };
  k.remove = (x) => {
    c.removeComponent(x.id);
    sim.changed();
  };
  k.rep = (x) => sim.result.comp.get(x.id);
  k.I = (x) => Math.abs(k.rep(x).I);
  k.V = (x) => Math.abs(k.rep(x).V);
  k.Pw = (x) => Math.abs(k.rep(x).P);
  k.read = (x) => k.rep(x).reading.value;
  /** Araya (x'in t ucu ile o uçtaki kablo arasına) girmeden iki noktaya voltmetre */
  k.vm = (a, ta, b, tb) => {
    const v = k.add('voltmeter');
    k.wire([v, '+', a, ta], [v, '−', b, tb]);
    return v;
  };
  k.buf = (sc) => {
    const b = sim.states.get(sc.id).buf;
    const t1 = b.at(-1)[0];
    return b.filter((q) => q[0] >= t1 - sc.props.timeDiv * 10);
  };
  /** Osiloskop panelindeki ölçüler: en küçük, en büyük, tepe-tepe, frekans */
  k.scope = (sc, ch = 1) => {
    const b = k.buf(sc).filter((q) => q[ch] != null);
    const v = b.map((q) => q[ch]);
    const lo = Math.min(...v);
    const hi = Math.max(...v);
    const mid = (lo + hi) / 2;
    const up = [];
    const dn = [];
    for (let i = 1; i < b.length; i++) {
      const [a, z] = [b[i - 1][ch], b[i][ch]];
      const t = b[i - 1][0] + ((mid - a) / (z - a || 1)) * (b[i][0] - b[i - 1][0]);
      if (a < mid && z >= mid) up.push(t);
      if (a >= mid && z < mid) dn.push(t);
    }
    const T = up.length > 1 ? (up.at(-1) - up[0]) / (up.length - 1) : NaN;
    const d0 = dn.find((t) => t > up[0]);
    return { lo, hi, pp: hi - lo, avg: v.reduce((x, y) => x + y, 0) / v.length, T, f: 1 / T, tH: d0 - up[0], tL: T - (d0 - up[0]) };
  };
  k.board = () => c.components.find((x) => getPart(x.type).board);
  k.code = (fn) => {
    const b = k.board();
    b.props.code = fn(b.props.code);
    const st = sim.states.get(b.id);
    if (st) Object.assign(st, { rt: null, serial: [], error: null });
    sim.changed();
  };
  k.st = () => sim.states.get(k.board().id);
  k.serial = () => (k.st()?.serial || []).map(String);
  k.send = (s) => {
    const st = k.st();
    if (st.rt.rxSet) st.rt.rxSet(s);
    else st.rx.push(...s);
  };
  k.pin = (g) => k.st().pins.get(g);
  k.press = (b) => {
    k.set(b, { pressed: true });
    k.run(0.12);
    k.set(b, { pressed: false });
    k.run(0.12);
  };
  k.R = (ohm) => c.components.find((x) => x.type === 'resistor' && x.props.resistance === ohm);
  /** Koşul sağlanana kadar ilerler, geçen süreyi döndürür */
  k.until = (cond, max = 30, step = 1 / 240) => {
    const t0 = sim.time;
    while (!cond()) {
      assert.ok(sim.time - t0 < max, 'süre doldu');
      sim.advance(step);
    }
    return sim.time - t0;
  };
  return k;
}

const near = (a, b, tol, m) => assert.ok(Number.isFinite(a) && Math.abs(a - b) <= tol, `${m}: ${a} ≉ ${b}`);

/** ders → (kit) => { 'Ölçüm adı': ölçülen sayı }; metin satırları işlevin içinde assert ile gözlenir */
const M = {
  'l1-elektrik': (k) => {
    const [bat, lamp, am, sw] = ['battery', 'lamp', 'ammeter', 'switch'].map((t) => k.find(t));
    k.set(lamp, { resistance: 25 });
    k.set(bat, { voltage: 3 });
    k.run(0.1);
    near(k.I(am), 0, 1e-9, 'anahtar açıkken akım');
    k.set(sw, { closed: true });
    k.run(0.1);
    const i3 = k.I(am);
    k.set(bat, { voltage: 6 });
    k.run(0.1);
    const i6 = k.I(am);
    const p6 = k.Pw(lamp);
    let q = 0;
    for (let n = 0; n < 1800; n++) {
      k.sim.advance(1 / 60);
      q += k.I(am) / 60;
    }
    k.set(lamp, { resistance: 50 });
    k.run(0.1);
    return { 'Akım (3 V, 25 Ω ampul)': i3, 'Akım (6 V, 25 Ω ampul)': i6, 'Akım (6 V, 50 Ω ampul)': k.I(am), 'Ampulün gücü (6 V, 25 Ω)': p6, '30 s’de geçen yük (6 V, 25 Ω)': q };
  },
  'l1-kisadevre': (k) => {
    const [bat, fuse, lamp] = ['battery', 'fuse', 'lamp'].map((t) => k.find(t));
    const [s1, s2] = [k.find('switch', 0), k.find('switch', 1)];
    k.set(bat, { voltage: 6 });
    k.set(lamp, { resistance: 12 });
    k.set(fuse, { rating: 1 });
    const v = k.vm(s1, 0, s1, 1);
    k.run(0.1);
    const open = k.V(v);
    near(k.I(lamp), 0, 1e-5, 'açık devre akımı');
    k.set(s1, { closed: true });
    k.run(0.1);
    const i = k.I(lamp);
    k.set(s2, { closed: true });
    k.run(0.1);
    assert.ok(fuse.props.blown, '1 A sigorta atar');
    k.set(fuse, { blown: false, rating: 15 });
    k.run(0.1);
    assert.ok(!fuse.props.blown && k.I(lamp) < 0.05, 'ampul söner, 15 A sigorta dayanır');
    return { 'Açık S1’in uçları arasındaki gerilim': open, 'Normal çalışma akımı': i, 'Kısa devre akımı (15 A sigortayla)': k.I(fuse), 'Kısa devrede pilin uç gerilimi': k.V(bat) };
  },
  'l1-multimetre': (k) => {
    const [bat, r1, r2, mm] = [k.find('battery'), k.find('resistor', 0), k.find('resistor', 1), k.find('multimeter')];
    k.set(r1, { resistance: 4700 });
    k.set(r2, { resistance: 3300 });
    const go = (a, ta, b, tb) => {
      k.c.wires = k.c.wires.filter((w) => w.a.id !== mm.id && w.b.id !== mm.id);
      k.wire([mm, 0, a, ta], [mm, 1, b, tb]);
      k.run(0.2);
      return k.read(mm);
    };
    const v1 = go(r1, 0, r1, 1);
    const v2 = go(r2, 0, r2, 1);
    k.set(mm, { mode: 'a' });
    k.cut(r1, 1, r2);
    const i = go(r1, 1, r2, 0);
    k.set(mm, { mode: 'ohm' });
    k.cut(r1, 0, bat);
    k.cut(r2, 1, bat);
    const ohm1 = go(r1, 0, r1, 1);
    k.wire([r1, 1, r2, 0]);
    const ohm = go(r1, 0, r2, 1);
    return { 'R1’in gerilimi (V ⎓, paralel)': v1, 'R2’nin gerilimi (V ⎓, paralel)': v2, 'Devre akımı (A, araya seri)': i, 'R1 (Ω, devreden ayrık)': ohm1, 'R1 + R2 (Ω, pil ayrık)': ohm };
  },
  'l1-direnc': (k) => {
    const rs = [0, 1, 2].map((i) => k.find('resistor', i));
    const mm = k.find('multimeter');
    [680, 12000, 330000].forEach((v, i) => k.set(rs[i], { resistance: v }));
    const go = (a, ta, b, tb) => {
      k.c.wires = k.c.wires.filter((w) => w.a.id !== mm.id && w.b.id !== mm.id);
      k.wire([mm, 0, a, ta], [mm, 1, b, tb]);
      k.run(0.2);
      return k.read(mm);
    };
    const [a, b, c3] = rs.map((r) => go(r, 0, r, 1));
    k.wire([rs[0], 1, rs[1], 0]);
    const seri = go(rs[0], 0, rs[1], 1);
    k.c.settings = { ...k.c.settings, tolerances: true };
    const tol = go(rs[1], 0, rs[1], 1);
    assert.ok(tol >= 11400 && tol <= 12600 && Math.abs(tol - 12000) > 1, `tolerans açık: ${tol}`);
    k.c.settings.tolerances = false;
    k.run(0.1);
    return { 'Mavi – gri – kahverengi – altın': a, 'Kahverengi – kırmızı – turuncu – altın': b, 'Turuncu – turuncu – sarı – altın': c3, 'İlk ikisi uç uca (seri)': seri };
  },
  'l1-pil': (k) => {
    const [b1, b2, lamp] = [k.find('battery', 0), k.find('battery', 1), k.find('lamp')];
    k.set(lamp, { resistance: 5 });
    k.wire([b1, '−', b2, '+']);
    const v = k.vm(b1, '+', b2, '−');
    k.run(0.1);
    const e = k.V(v);
    k.wire([b1, '+', lamp, 0], [b2, '−', lamp, 1]);
    k.run(0.1);
    const vs = k.V(lamp);
    const r = (e - vs) / k.I(lamp);
    k.cut(b1, '−', b2);
    k.wire([b1, '−', b2, '−'], [b1, '+', b2, '+']);
    k.run(0.1);
    return { 'Boşta seri iki pil': e, 'Seri iki pil, 5 Ω ampulün gerilimi': vs, 'Ölçümden bulunan toplam iç direnç': r, 'Paralel iki pil, 5 Ω ampulün gerilimi': k.V(lamp), 'Paralelde bir pilin verdiği akım': k.I(b1) };
  },
  'l2-ohm': (k) => {
    const [ps, r, am] = ['dcsupply', 'resistor', 'ammeter'].map((t) => k.find(t));
    k.set(r, { resistance: 330 });
    const at = (v) => {
      k.set(ps, { voltage: v });
      k.run(0.1);
      return k.I(am);
    };
    const [a, b, d] = [2, 4, 8].map(at);
    k.set(r, { resistance: 1250 });
    return { 'Akım (2 V, 330 Ω)': a, 'Akım (4 V, 330 Ω)': b, 'Akım (8 V, 330 Ω)': d, 'I–V doğrusunun eğiminden direnç': 6 / (d - a), 'Akım (5 V, 1,25 kΩ)': at(5) };
  },
  'l2-seri': (k) => {
    const rs = [0, 1, 2].map((i) => k.find('resistor', i));
    const bat = k.find('battery');
    k.set(bat, { voltage: 9 });
    [150, 330, 470].forEach((v, i) => k.set(rs[i], { resistance: v }));
    k.run(0.1);
    const i = k.I(rs[0]);
    near(k.I(rs[2]), i, 1e-6, 'her yerde aynı akım');
    const v = rs.map((r) => k.V(r));
    k.cut(rs[1], 1, rs[2]);
    const m = k.vm(rs[1], 1, rs[2], 0);
    k.run(0.1);
    return { 'Akım (her noktada)': i, 'R1’in gerilimi (150 Ω)': v[0], 'R2’nin gerilimi (330 Ω)': v[1], 'R3’ün gerilimi (470 Ω)': v[2], 'Üç gerilimin toplamı': v[0] + v[1] + v[2], 'R2–R3 kablosu sökülünce boşluğun gerilimi': k.V(m) };
  },
  'l2-paralel': (k) => {
    const lp = [0, 1, 2].map((i) => k.find('lamp', i));
    const am = k.find('ammeter');
    [60, 30, 15].forEach((v, i) => k.set(lp[i], { resistance: v }));
    k.run(0.1);
    const i = k.I(am);
    const il = lp.map((l) => k.I(l));
    const req = k.V(k.find('battery')) / i;
    k.remove(lp[2]);
    k.run(0.1);
    return { 'Ana hat akımı': i, '15 Ω’luk ampulün akımı': il[2], '30 Ω’luk ampulün akımı': il[1], '60 Ω’luk ampulün akımı': il[0], 'Eşdeğer direnç (6 V / ana akım)': req, 'Ana akım (15 Ω’luk ampul sökülünce)': k.I(am) };
  },
  'l2-bolucu': (k) => {
    const [bat, r1, r2, vm, pot] = [k.find('battery'), k.find('resistor', 0), k.find('resistor', 1), k.find('voltmeter'), k.find('potentiometer')];
    k.set(bat, { voltage: 12 });
    k.set(r1, { resistance: 22000 });
    k.set(r2, { resistance: 10000 });
    k.run(0.1);
    const v0 = k.V(vm);
    const i0 = k.I(r1);
    const y = k.add('resistor', { resistance: 100000 });
    k.wire([y, 0, r2, 0], [y, 1, r2, 1]);
    k.run(0.1);
    const v100 = k.V(vm);
    k.set(y, { resistance: 10000 });
    k.run(0.1);
    const v10 = k.V(vm);
    for (const r of [r1, r2, y]) k.remove(r);
    k.wire([pot, 0, bat, '−'], [pot, 2, bat, '+'], [vm, '+', pot, 1]);
    if (!k.c.wires.some((w) => [w.a, w.b].some((e) => e.id === vm.id && e.t === 1) && [w.a, w.b].some((e) => e.id === bat.id))) k.wire([vm, '−', bat, '−']);
    k.set(pot, { position: 70 });
    k.run(0.1);
    return { 'Yüksüz çıkış': v0, 'Bölücünün çektiği akım': i0, 'Çıkış (100 kΩ yük)': v100, 'Çıkış (10 kΩ yük)': v10, 'Potansiyometre çıkışı (%70)': k.V(vm) };
  },
  'l2-kirchhoff': (k) => {
    const rs = [0, 1, 2].map((i) => k.find('resistor', i));
    k.set(k.find('battery'), { voltage: 10 });
    [220, 470, 1000].forEach((v, i) => k.set(rs[i], { resistance: v }));
    k.run(0.1);
    return { 'Toplam akım (R1’den geçen)': k.I(rs[0]), 'R1’in gerilimi': k.V(rs[0]), 'Paralel grubun gerilimi': k.V(rs[2]), 'R2’nin akımı': k.I(rs[1]), 'R3’ün akımı': k.I(rs[2]), 'R1’in gücü': k.Pw(rs[0]) };
  },
  'l2-guc': (k) => {
    const [ps, r] = [k.find('dcsupply'), k.find('resistor')];
    k.set(r, { resistance: 270 });
    k.set(ps, { voltage: 6 });
    k.run(8);
    const p6 = k.Pw(r);
    k.set(ps, { voltage: 12 });
    k.run(12);
    assert.ok(!r.props.burned, '12 V’ta yanmaz');
    const p12 = k.Pw(r);
    assert.ok(k.rep(r).heat > 1.5, 'duman');
    k.set(ps, { voltage: 15 });
    k.run(12);
    assert.ok(r.props.burned, '15 V’ta yanar');
    near(k.I(r), 0, 1e-6, 'yanan direnç açık devre');
    k.set(r, { burned: false, ratedPower: 2 });
    k.run(12);
    assert.ok(!r.props.burned, '2 W dayanır');
    return { 'Güç (6 V, 270 Ω)': p6, 'Güç (12 V, 270 Ω)': p12, 'Güç (15 V, 270 Ω, 2 W’lık direnç)': k.Pw(r), 'Akım (15 V, 270 Ω, 2 W’lık direnç)': k.I(r) };
  },
  'l3-breadboard': (k) => {
    k.remove(k.find('resistor'));
    k.remove(k.find('led'));
    const B = Bench.onBoard(k.c, k.find('breadboard'));
    const bat = k.find('battery');
    const r1 = B.put('resistor', { resistance: 680 }, 'c6', 'c10');
    const l1 = B.put('led', { color: 'red' }, 'd10', 'd12');
    B.wire('a6', B.rail('top+', 6), 'red');
    B.wire('a12', B.rail('top-', 12), 'black');
    const vm = k.add('voltmeter');
    k.c.addWire(k.P(vm, '+'), B.rail('bot+', 28).ref);
    k.c.addWire(k.P(vm, '−'), B.rail('bot-', 27).ref);
    k.sim.changed();
    k.run(0.2);
    const out = { 'Alt raylar arasındaki gerilim (sağ uç)': k.V(vm), 'Kırmızı LED kolunun akımı (680 Ω)': k.I(r1), 'Kırmızı LED’in gerilimi': k.V(l1) };
    const r2 = B.put('resistor', { resistance: 1000 }, 'c16', 'c20');
    const l2 = B.put('led', { color: 'green' }, 'd20', 'd22');
    B.wire('a16', B.rail('top+', 16), 'red');
    B.wire('a22', B.rail('top-', 22), 'black');
    k.sim.changed();
    k.run(0.2);
    assert.ok(k.I(l2) > 0.005 && k.I(l1) > 0.005, 'iki LED de yanar');
    return { ...out, 'Yeşil LED kolunun akımı (1 kΩ)': k.I(r2), 'Pilin verdiği toplam akım': k.I(bat) };
  },
  'l3-diyot': (k) => {
    const [bat, r, d, vm] = ['battery', 'resistor', 'diode', 'voltmeter'].map((t) => k.find(t));
    k.set(bat, { voltage: 9 });
    k.set(r, { resistance: 470 });
    k.run(0.1);
    const [i1, v1] = [k.I(d), k.V(vm)];
    k.set(bat, { voltage: 3 });
    k.set(r, { resistance: 4700 });
    k.run(0.1);
    const [i2, v2] = [k.I(d), k.V(vm)];
    k.set(bat, { voltage: 9 });
    k.set(r, { resistance: 470 });
    k.cut(d, 'Anot', r);
    k.cut(d, 'Katot', bat);
    k.wire([r, 1, d, 'Katot'], [d, 'Anot', bat, '−']);
    k.run(0.1);
    near(k.I(d), 0, 1e-6, 'ters akım');
    return { 'Akım (9 V, 470 Ω)': i1, 'Diyot gerilimi (9 V, 470 Ω)': v1, 'Akım (3 V, 4,7 kΩ)': i2, 'Diyot gerilimi (3 V, 4,7 kΩ)': v2, 'Ters bağlı diyotun gerilimi (9 V)': k.V(d) };
  },
  'l3-led': (k) => {
    const [bat, r, led] = ['battery', 'resistor', 'led'].map((t) => k.find(t));
    k.set(bat, { voltage: 12 });
    k.set(led, { color: 'green' });
    k.run(0.1);
    const [i1, v1, p1] = [k.I(led), k.V(led), k.Pw(r)];
    k.set(led, { color: 'blue' });
    k.run(0.1);
    const i2 = k.I(led);
    k.set(led, { color: 'yellow' });
    k.set(r, { resistance: 820 });
    k.run(0.1);
    return { 'Yeşil LED akımı (12 V, 1 kΩ)': i1, 'Yeşil LED’in gerilimi': v1, 'Direncin gücü (yeşil LED)': p1, 'Mavi LED akımı (12 V, 1 kΩ)': i2, 'Sarı LED akımı (12 V, 820 Ω)': k.I(led) };
  },
  'l3-kondansator': (k) => {
    const [bat, sw, r, cap, vm] = ['battery', 'spdt', 'resistor', 'electrolytic', 'voltmeter'].map((t) => k.find(t));
    k.set(bat, { voltage: 6 });
    k.set(r, { resistance: 15000 });
    k.set(cap, { capacitance: 220 });
    k.run(0.5);
    near(k.V(vm), 0, 1e-3, 'başta boş');
    k.set(sw, { toB: false });
    k.sim.advance(1e-3);
    const i0 = k.I(r);
    const tau = k.until(() => k.V(vm) >= 6 * (1 - Math.exp(-1)));
    const t2 = k.until(() => k.sim.time >= 0.5 + 6.6) && k.V(vm);
    k.run(20);
    const full = k.V(vm);
    k.set(sw, { toB: true });
    k.run(3.3);
    return { 'İlk andaki akım': i0, '%63’e (3,79 V) ulaşma süresi': tau, '6,6 s sonra gerilim': t2, 'Uzun süre sonra gerilim': full, 'Boşalmada 3,3 s sonra gerilim': k.V(vm) };
  },
  'l3-bobin': (k) => {
    const [ps, sw, r, ind, am] = ['dcsupply', 'switch', 'resistor', 'inductor', 'ammeter'].map((t) => k.find(t));
    k.set(ps, { voltage: 6 });
    k.set(r, { resistance: 18 });
    k.set(ind, { inductance: 20000, resistance: 2 });
    k.run(0.2);
    k.set(sw, { closed: true });
    k.sim.advance(1e-3);
    const vl = k.V(ind);
    const tau = k.until(() => k.I(am) >= 0.3 * (1 - Math.exp(-1)));
    k.run(2 - tau);
    const i2 = k.I(am);
    k.run(8);
    return { 'Anahtar kapandığı anda bobinin gerilimi': vl, 'Akımın %63’e (190 mA) ulaşma süresi': tau, '2 s sonra akım': i2, 'Oturmuş akım': k.I(am), 'Oturunca bobinin gerilimi': k.V(ind) };
  },
  'l3-sensor': (k) => {
    const [ldr, lm, v1, v2, r] = [k.find('ldr'), k.find('lm35'), k.find('voltmeter', 0), k.find('voltmeter', 1), k.find('resistor')];
    const lux = (l) => {
      k.set(ldr, { lux: l });
      k.run(0.1);
      return k.V(v1);
    };
    const [a, b] = [lux(30), lux(60)];
    k.set(lm, { temperature: 60 });
    k.run(0.1);
    const t60 = k.V(v2);
    k.remove(ldr);
    const ntc = k.add('ntc', { temperature: 40 });
    k.wire([r, 1, ntc, 0], [ntc, 1, k.find('battery'), '−'], [v1, '+', ntc, 0], [v1, '−', ntc, 1]);
    k.run(0.1);
    return { 'LDR bölücüsü (30 lx)': a, 'LDR bölücüsü (60 lx)': b, 'LM35 çıkışı (60 °C)': t60, 'NTC bölücüsü (40 °C)': k.V(v1) };
  },
  'l3-anahtar': (k) => {
    const [s1, s2, lamp, reed, tilt, bz] = [k.find('spdt', 0), k.find('spdt', 1), k.find('lamp'), k.find('reed'), k.find('tilt'), k.find('buzzer')];
    k.set(lamp, { resistance: 45 });
    const out = {};
    for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
      k.set(s1, { toB: !!a });
      k.set(s2, { toB: !!b });
      k.run(0.1);
      assert.equal(k.I(lamp) > 0.1, a === b, `vavien ${a}${b}`);
      if (!a && !b) Object.assign(out, { 'Ampul akımı (iki anahtar da A’da)': k.I(lamp), 'Ampulün gücü': k.Pw(lamp) });
    }
    const see = (m, t) => {
      k.set(reed, { magnet: m });
      k.set(tilt, { tilted: t });
      k.run(0.1);
      return !!k.rep(bz).sounding;
    };
    assert.deepEqual([see(false, false), see(true, false), see(true, true), see(false, true)], [false, true, false, false], 'buzzer tablosu');
    see(true, false);
    return { ...out, 'Buzzer’ın gerilimi (mıknatıs yakın, dik)': k.V(bz) };
  },
  'l4-transistor-anahtar': (k) => {
    const [sw, q, led] = [k.find('switch'), k.find('npn'), k.find('led')];
    const [rb, rc] = [k.R(10000), k.R(470)];
    k.set(rb, { resistance: 22000 });
    k.set(rc, { resistance: 680 });
    const vm = k.vm(q, 'C', q, 'E');
    k.set(sw, { closed: true });
    k.run(0.1);
    const [ib, ic, vce] = [k.I(rb), k.I(led), k.V(vm)];
    assert.ok(vce < 0.15, `doyum ${vce}`);
    k.set(rb, { resistance: 1.5e6 });
    k.run(0.1);
    return { 'Baz akımı (R_B = 22 kΩ)': ib, 'Kollektör akımı (R_B = 22 kΩ)': ic, 'I_C / I_B (doyumda)': ic / ib, 'Kollektör akımı (R_B = 1,5 MΩ)': k.I(led), 'V_CE (R_B = 1,5 MΩ)': k.V(vm) };
  },
  'l4-kazanc': (k) => {
    const [q, ab, ac, vm] = [k.find('npn'), k.find('ammeter', 0), k.find('ammeter', 1), k.find('voltmeter')];
    const [rb, rc] = [k.R(220000), k.R(470)];
    k.set(q, { model: '2N3904' });
    k.set(rb, { resistance: 390000 });
    k.run(0.1);
    const [ib, ic, v] = [k.I(ab), k.I(ac), k.V(vm)];
    k.set(rc, { resistance: 1000 });
    k.run(0.1);
    return { 'Baz akımı (390 kΩ)': ib, 'Kollektör akımı (2N3904)': ic, 'β = I_C / I_B': ic / ib, 'V_CE (R_C = 470 Ω)': v, 'V_CE (R_C = 1 kΩ)': k.V(vm) };
  },
  'l4-motor': (k) => {
    const [bat, sw, rb, q, m, d] = ['battery', 'switch', 'resistor', 'tip120', 'motor', 'diode'].map((t) => k.find(t));
    k.set(bat, { voltage: 9 });
    k.set(m, { resistance: 30 });
    k.set(rb, { resistance: 3300 });
    k.set(sw, { closed: true });
    k.run(0.2);
    const out = { 'TIP120’nin baz akımı': k.I(rb), 'Motor akımı (TIP120)': k.I(m), 'TIP120’nin gücü': k.Pw(q) };
    k.remove(q);
    k.set(rb, { resistance: 1000 });
    const f = k.add('nmos', { model: 'IRLZ44N' });
    const pd = k.add('resistor', { resistance: 100000 });
    k.wire([rb, 1, f, 'Gate'], [f, 'Drain', m, 1], [f, 'Drain', d, 'Anot'], [f, 'Source', bat, '−'], [pd, 0, f, 'Gate'], [pd, 1, bat, '−']);
    k.run(0.2);
    Object.assign(out, { 'Motor akımı (IRLZ44N)': k.I(m), 'IRLZ44N’nin gücü': k.Pw(f) });
    k.set(sw, { closed: false });
    k.run(0.2);
    near(k.I(m), 0, 1e-4, 'MOSFET kesimde');
    return out;
  },
  'l4-regulator': (k) => {
    const [ps, u, load, vm] = ['dcsupply', 'lm7805', 'resistor', 'voltmeter'].map((t) => k.find(t));
    k.set(load, { resistance: 68 });
    k.set(ps, { voltage: 10 });
    k.run(0.1);
    const out = { '7805 çıkışı (giriş 10 V)': k.V(vm), 'Yük akımı (68 Ω)': k.I(load), '7805’in gücü (giriş 10 V)': k.Pw(u) };
    k.set(ps, { voltage: 6.5 });
    k.run(0.1);
    out['7805 çıkışı (giriş 6,5 V)'] = k.V(vm);
    k.remove(u);
    k.set(ps, { voltage: 10 });
    const x = k.add('lm317');
    const r1 = k.add('resistor', { resistance: 240 });
    const r2 = k.add('resistor', { resistance: 680 });
    k.wire([ps, '+', x, 'IN'], [x, 'OUT', load, 0], [r1, 0, x, 'OUT'], [r1, 1, x, 'ADJ'], [r2, 0, x, 'ADJ'], [r2, 1, ps, '−']);
    k.run(0.1);
    return { ...out, 'LM317 çıkışı (240 Ω / 680 Ω)': k.V(vm) };
  },
  'l4-opamp': (k) => {
    const [u, ldr, pot, led] = ['lm358', 'ldr', 'potentiometer', 'led'].map((t) => k.find(t));
    const minus = k.find('battery');
    const vp = k.vm(u, 'IN1+', minus, '−');
    const vn = k.vm(u, 'IN1−', minus, '−');
    const vo = k.vm(u, 'OUT1', minus, '−');
    const lux = (l) => {
      k.set(ldr, { lux: l });
      k.run(0.1);
      return k.V(vp);
    };
    const [a, b] = [lux(20), lux(40)];
    // 20 lx’te potu 1’er 1’er çevirip LED’in yandığı eşik
    lux(20);
    let p = 0;
    const yandı = (q) => {
      k.set(pot, { position: q });
      k.run(1 / 30);
      return k.I(led) > 1e-3;
    };
    assert.ok(!yandı(0), 'konum 0’da LED sönük');
    while (!yandı(p) && p < 100) p++;
    const eşik = k.V(vn);
    yandı(70);
    k.run(0.1);
    const [von, i] = [k.V(vo), k.I(led)];
    const v70 = k.V(vn);
    lux(40);
    assert.ok(k.I(led) < 1e-3 && k.V(vo) < 0.1, 'konum %70, 40 lx: LED söner');
    return { 'V₊ (20 lx)': a, 'V₊ (40 lx)': b, 'LED’in yandığı ilk eşik gerilimi (20 lx)': eşik, 'Eşik gerilimi (konum %70)': v70, 'Çıkış gerilimi (HIGH)': von, 'LED akımı (HIGH)': i };
  },
  'l4-555': (k) => {
    const [t, cap] = [k.find('ne555'), k.find('electrolytic')];
    const [r1, r2] = [k.R(1000), k.R(47000)];
    k.set(r1, { resistance: 10000 });
    k.set(r2, { resistance: 15000 });
    k.set(cap, { capacitance: 22 });
    const sc = k.add('scope', { timeDiv: 0.5, vDiv1: 2, vDiv2: 2 });
    k.wire([sc, 'CH1', t, 'OUT'], [sc, 'CH2', cap, '+'], [sc, 'GND', cap, '−']);
    k.run(7);
    const s = k.scope(sc, 1);
    const c = k.scope(sc, 2);
    return { 'Frekans': s.f, 'HIGH süresi (LED yanık)': s.tH, 'LOW süresi (LED sönük)': s.tL, 'Doluluk oranı': (s.tH / s.T) * 100, 'Kondansatörün en düşük gerilimi': c.lo, 'Kondansatörün en yüksek gerilimi': c.hi };
  },
  'l5-ac': (k) => {
    const [ac, sc, mm] = ['acsource', 'scope', 'multimeter'].map((t) => k.find(t));
    const r2 = k.find('resistor', 1);
    k.set(ac, { vrms: 6, freq: 60 });
    k.set(r2, { resistance: 200 });
    k.set(sc, { timeDiv: 0.005 });
    k.run(0.5);
    const vs = k.read(mm);
    const s = k.scope(sc);
    k.cut(mm, 0, ac);
    k.cut(mm, 1, ac);
    k.wire([mm, 0, r2, 0], [mm, 1, r2, 1]);
    k.run(0.5);
    const v2 = k.read(mm);
    return { 'Kaynağın RMS gerilimi (multimetre)': vs, 'Tepe değer (osiloskopta Vmaks)': s.hi, 'Periyot (60 Hz)': s.T, '200 Ω’luk direncin RMS gerilimi': v2, '200 Ω’luk direncin ortalama gücü': (v2 * v2) / 200 };
  },
  'l5-osiloskop': (k) => {
    const [fg, r, sc] = ['funcgen', 'resistor', 'scope'].map((t) => k.find(t));
    k.set(fg, { freq: 200, amplitude: 3 });
    k.set(sc, { timeDiv: 0.001 });
    const mm = k.add('multimeter', { mode: 'vac' });
    k.wire([mm, 0, fg, 'Çıkış'], [mm, 1, fg, 'GND']);
    k.run(0.3);
    const s = k.scope(sc);
    const sin = k.read(mm);
    k.set(fg, { waveform: 'square' });
    k.run(0.3);
    const kare = k.read(mm);
    k.set(fg, { waveform: 'triangle' });
    k.run(0.3);
    const uc = k.read(mm);
    k.set(fg, { waveform: 'sine' });
    k.set(r, { resistance: 100 });
    k.run(0.3);
    return { 'Sinüs frekansı': s.f, 'Tepe-tepe gerilim (1 kΩ yük)': s.pp, 'Sinüsün RMS değeri (multimetre)': sin, 'Kare dalganın RMS değeri': kare, 'Üçgen dalganın RMS değeri': uc, 'Tepe-tepe gerilim (100 Ω yük)': k.scope(sc).pp };
  },
  'l5-dogrultma': (k) => {
    const [tr, cap, sc] = ['transformer', 'electrolytic', 'scope'].map((t) => k.find(t));
    const load = k.c.components.find((x) => x.type === 'resistor' && x.props.ratedPower === 1);
    k.set(tr, { ratio: 0.0261 });
    k.set(load, { resistance: 470 });
    k.set(cap, { capacitance: 220 });
    const mm = k.add('multimeter', { mode: 'vac' });
    k.wire([mm, 0, tr, 2], [mm, 1, tr, 3]);
    k.run(1);
    const s = k.scope(sc, 1);
    return { 'Sekonder gerilimi (RMS)': k.read(mm), 'Kondansatörün en yüksek gerilimi': s.hi, 'Dalgalanma (tepe-tepe)': s.pp, 'Dalgalanmanın frekansı': s.f, 'Yük direncinin ortalama akımı': s.avg / 470 };
  },
  'l5-filtre': async (k) => {
    const [fg, r, cap, sc] = ['funcgen', 'resistor', 'capacitor', 'scope'].map((t) => k.find(t));
    k.set(r, { resistance: 2200 });
    k.set(cap, { capacitance: 0.47 });
    const at = (f, td) => {
      k.set(fg, { freq: f });
      k.set(sc, { timeDiv: td });
      k.run(0.4);
      return k.scope(sc, 2).pp / k.scope(sc, 1).pp;
    };
    const [a, b, d] = [at(50, 0.005), at(154, 0.002), at(1000, 0.0005)];
    const fc = cutoff(await runBode(k.c.toJSON(), { fgId: fg.id, scopeId: sc.id }));
    return { 'Çıkış / giriş oranı (50 Hz)': a, 'Çıkış / giriş oranı (154 Hz)': b, 'Çıkış / giriş oranı (1 kHz)': d, 'Kazanç (1 kHz)': 20 * Math.log10(d), 'Bode taramasındaki −3 dB frekansı': fc };
  },
  'l6-kapilar': (k) => {
    const [u, sa, sb, led] = [k.find('hc08'), k.find('switch', 0), k.find('switch', 1), k.find('led')];
    const [ra, r] = [k.find('resistor', 0), k.R(330)];
    k.set(r, { resistance: 680 });
    k.set(ra, { resistance: 4700 });
    const bat = k.find('battery');
    const vy = k.vm(u, '1Y', bat, '−');
    const va = k.vm(u, '1A', bat, '−');
    for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
      k.set(sa, { closed: !!a });
      k.set(sb, { closed: !!b });
      k.run(0.1);
      assert.equal(k.I(led) > 1e-3, !!(a && b), `AND ${a}${b}`);
      if (!a) near(k.V(va), 0, 1e-3, 'aşağı çekilmiş giriş');
    }
    return { '1A girişinin gerilimi (A kapalı)': k.V(va), 'Aşağı çekme direncinin akımı (4,7 kΩ)': k.I(ra), '1Y çıkışının gerilimi (HIGH)': k.V(vy), 'LED akımı (680 Ω)': k.I(led) };
  },
  'l6-flipflop': (k) => {
    const [u, sd, bc, led, bat] = ['hc74', 'switch', 'button', 'led', 'battery'].map((t) => k.find(t));
    k.set(k.R(330), { resistance: 680 });
    k.remove(bc);
    k.remove(sd);
    const fg = k.add('funcgen', { waveform: 'square', freq: 100, amplitude: 2.5, offset: 2.5 });
    const sc = k.add('scope', { timeDiv: 0.02 });
    // CLK1 ← jeneratör, Q̅1 → D1; Q̅1 → CLK2, Q̅2 → D2 (iki kademeli bölücü)
    k.wire([fg, 'Çıkış', u, 2], [fg, 'GND', bat, '−'], [u, 5, u, 1], [u, 5, u, 10], [u, 7, u, 11], [u, 12, bat, '+'], [u, 9, bat, '+']);
    k.wire([sc, 'CH1', u, 4], [sc, 'CH2', u, 8], [sc, 'GND', bat, '−']);
    k.run(1);
    const [a, b] = [k.scope(sc, 1), k.scope(sc, 2)];
    k.until(() => k.rep(u).q[0] === 1 && k.I(led) > 1e-3);
    return { '1Q çıkışının frekansı': a.f, '2Q çıkışının frekansı': b.f, '1Q çıkışının gerilimi (HIGH)': a.hi, 'LED akımı (1Q = 1, 680 Ω)': k.I(led) };
  },
  'l6-sayici': (k) => {
    const [u, t, cap, bar, bat] = ['cd4017', 'ne555', 'electrolytic', 'bargraph', 'battery'].map((q) => k.find(q));
    k.set(k.R(22000), { resistance: 27000 });
    k.set(cap, { capacitance: 4.7 });
    const sc = k.add('scope', { timeDiv: 0.5 });
    k.wire([sc, 'CH1', t, 'OUT'], [sc, 'CH2', u, 'Q0'], [sc, 'GND', bat, '−']);
    k.run(8);
    const [f, T] = [k.scope(sc, 1).f, k.scope(sc, 2).T];
    const vq = k.scope(sc, 2).hi;
    k.cut(u, 'RST', bat);
    k.cut(u, 'Q7', bar);
    k.wire([u, 'Q7', u, 'RST']);
    k.run(8);
    return { 'Saat frekansı (555 çıkışı)': f, 'On adımlık tur süresi': T, 'Yedi adımlık tur süresi (Q7 → RST)': k.scope(sc, 2).T, 'Yanan çıkışın gerilimi (Q0)': vq };
  },
  'l6-blink': (k) => {
    const [uno, led] = [k.find('uno'), k.find('led')];
    k.set(k.R(220), { resistance: 330 });
    let n = 0;
    k.code((c) => c.replace(/delay\(500\)/g, () => (n++ ? 'delay(340)' : 'delay(60)')));
    assert.equal(n, 2);
    const sc = k.add('scope', { timeDiv: 0.2 });
    k.wire([sc, 'CH1', uno, '13'], [sc, 'GND', uno, 'GND']);
    k.run(3);
    const s = k.scope(sc);
    k.until(() => k.I(led) > 1e-3);
    return { 'Yanıp sönme frekansı': s.f, 'Doluluk oranı': (s.tH / s.T) * 100, 'Pin 13’ün gerilimi (HIGH)': s.hi, 'LED akımı (330 Ω)': k.I(led) };
  },
  'l6-buton': (k) => {
    const [uno, btn, led] = [k.find('uno'), k.find('button'), k.find('led')];
    const vm = k.vm(uno, '2', uno, 'GND');
    k.run(0.3);
    const v = k.V(vm);
    for (let i = 0; i < 5; i++) k.press(btn);
    const n = Number(/(\d+)/.exec(k.serial().filter((s) => /Basma/.test(s)).at(-1))[1]);
    k.code((c) => c.replace('INPUT_PULLUP);', 'INPUT);'));
    const r = k.add('resistor', { resistance: 10000 });
    k.wire([r, 0, uno, '5V'], [r, 1, uno, '2']);
    k.run(0.3);
    near(k.V(vm), 5, 0.05, 'dış pull-up, bırakılmış');
    k.set(btn, { pressed: true });
    k.run(0.2);
    const out = { 'Pin 2’nin gerilimi (buton bırakılmış)': v, '5 kısa basıştan sonra sayaç': n, 'Dış pull-up’lı girişte akım (10 kΩ, basılı)': k.I(r), 'Mavi LED’in akımı (basılı)': k.I(led) };
    return out;
  },
  'l6-adc': (k) => {
    const [uno, pot] = [k.find('uno'), k.find('potentiometer')];
    const vm = k.vm(uno, 'A0', uno, 'GND');
    const at = (p) => {
      k.set(pot, { position: p });
      k.run(0.5);
      const m = /A0 = (\d+) +\(([\d.]+) V/.exec(k.serial().filter((s) => /A0 =/.test(s)).at(-1));
      return { n: Number(m[1]), v: Number(m[2]), vm: k.V(vm), duty: k.pin(9).duty * 100 };
    };
    const [a, b] = [at(30), at(80)];
    return { 'A0 gerilimi (pot %30, voltmetre)': a.vm, 'analogRead değeri (pot %30)': a.n, 'analogRead değeri (pot %80)': b.n, 'Programın yazdığı gerilim (pot %80)': b.v, 'Pin 9’un doluluk oranı (pot %80)': b.duty };
  },
  'l6-pwm': (k) => {
    const [mm, led] = [k.find('multimeter'), k.find('led')];
    k.code((c) => c.replace('analogWrite(9, 64)', 'analogWrite(9, 204)'));
    k.run(0.5);
    const [d, v, i] = [k.pin(9).duty * 100, k.read(mm), k.I(led)];
    k.code((c) => c.replace('analogWrite(9, 204)', 'analogWrite(9, 38)'));
    k.run(0.5);
    return { 'Doluluk oranı (204)': d, 'Ortalama pin gerilimi (204)': v, 'LED’in ortalama akımı (204)': i, 'Ortalama pin gerilimi (38)': k.read(mm) };
  },
  'l6-seri': (k) => {
    const [uno, led] = [k.find('uno'), k.find('led')];
    const mm = k.add('multimeter', { mode: 'vdc' });
    k.wire([mm, 0, uno, '9'], [mm, 1, uno, 'GND']);
    k.run(0.3);
    k.send('ac\n');
    k.run(0.3);
    assert.ok(k.serial().some((s) => s.includes('LED acildi')));
    const [i, v] = [k.I(led), k.read(mm)];
    k.send('parlak 90\n');
    k.run(0.3);
    assert.ok(k.serial().some((s) => s.includes('Parlaklik: 90')));
    const [d, v90] = [k.pin(9).duty * 100, k.read(mm)];
    k.send('dans\n');
    k.run(0.3);
    assert.ok(k.serial().some((s) => s.includes('Bilinmeyen komut: dans')));
    k.send('parlak90\n');
    k.run(0.3);
    assert.ok(k.serial().at(-1).includes('Parlaklik: 0'), 'boşluksuz komut');
    return { 'LED akımı (ac)': i, 'Pin 9’un gerilimi (ac)': v, 'Doluluk oranı (parlak 90)': d, 'Pin 9’un ortalama gerilimi (parlak 90)': v90 };
  },
  'l6-kesme': (k) => {
    const [uno, enc] = [k.find('uno'), k.find('encoder')];
    const mm = k.add('multimeter', { mode: 'vdc' });
    k.wire([mm, 0, uno, '9'], [mm, 1, uno, 'GND']);
    k.run(0.5);
    const turn = (n, d) => {
      for (let i = 0; i < n; i++) getPart('encoder').turn(enc, k.sim.states.get(enc.id), d);
      k.run(0.5);
      return Number(k.serial().at(-1));
    };
    const a = turn(1, 1);
    const [da, va] = [k.pin(9).duty * 100, k.read(mm)];
    const b = turn(4, -1);
    const db = k.pin(9).duty * 100;
    return { 'Seviye (1 tık sağa)': a, 'Pin 9’un doluluk oranı (1 tık sağa)': da, 'Pin 9’un ortalama gerilimi (1 tık sağa)': va, 'Seviye (ardından 4 hızlı tık sola)': b, 'Pin 9’un doluluk oranı (4 tık sola)': db, 'Seviye (ardından 10 tık sağa)': turn(10, 1) };
  },
  'l6-sensor': (k) => {
    const lm = k.find('lm35');
    k.code((c) => c.replace('  Serial.print("Sicaklik: ");', '  Serial.print("okunan = ");\n  Serial.println(okunan);\n  Serial.print("Sicaklik: ");'));
    const at = (t) => {
      k.set(lm, { temperature: t });
      k.run(1.3);
      const g = (re) => Number(re.exec(k.serial().filter((s) => re.test(s)).at(-1))[1]);
      return [g(/okunan = (\d+)/), g(/Sicaklik: ([\d.]+)/)];
    };
    const [a, b] = [at(62), at(12)];
    return { 'analogRead değeri (62 °C)': a[0], 'Seri porttaki sıcaklık (62 °C)': a[1], 'analogRead değeri (12 °C)': b[0], 'Seri porttaki sıcaklık (12 °C)': b[1] };
  },
  'l6-debug': (k) => {
    const [uno, pot] = [k.find('uno'), k.find('potentiometer')];
    k.set(pot, { position: 65 });
    const line = uno.props.code.split('\n').findIndex((l) => /Serial\.print\("A0/.test(l)) + 1;
    k.run(0.3);
    k.set(uno, { breakpoints: [line] });
    k.run(1);
    const rt = k.st().rt;
    assert.ok(rt.paused);
    const lines = k.serial().length;
    k.run(1);
    assert.equal(k.serial().length, lines, 'durmuş program yazmaz');
    const v = Object.fromEntries(rt.snapshotVars().map((x) => [x.name, x.value]));
    return { 'deger değişkeni': Number(v.deger), 'parlaklik değişkeni': Number(v.parlaklik), 'volt değişkeni': Number(v.volt) };
  },
  'l6-rpi': (k) => {
    const [pi, btn, led] = [k.find('rpi4'), k.find('button'), k.find('led')];
    k.set(k.R(220), { resistance: 330 });
    k.set(led, { color: 'red' });
    const gnd = k.c.terminalsOf(pi).findIndex((p) => p.name === 'GND');
    const v2 = k.vm(pi, 'GPIO2', pi, gnd);
    const v17 = k.vm(pi, 'GPIO17', pi, gnd);
    k.run(0.4);
    const v = k.V(v2);
    k.set(btn, { pressed: true });
    k.run(0.3);
    near(k.V(v2), 0, 0.01, 'basılıyken GPIO2');
    const out = { 'GPIO2’nin gerilimi (buton bırakılmış)': v, 'GPIO17’nin gerilimi (LED yanık)': k.V(v17), 'LED akımı (kırmızı, 330 Ω)': k.I(led) };
    // yoklama aralığı 1 s: iki yoklama arasına denk gelen 0,3 s’lik basış kaçar
    k.set(btn, { pressed: false });
    k.code((c) => c.replace('sleep(0.02)', 'sleep(1)'));
    k.run(1.3);
    k.set(btn, { pressed: true });
    k.run(0.3);
    k.set(btn, { pressed: false });
    let on = 0;
    for (let i = 0; i < 90; i++) {
      k.run(1 / 60);
      on = Math.max(on, k.I(led));
    }
    assert.ok(on < 1e-4, 'kısa basış kaçar');
    return out;
  },
};

/** Ölçüm adı → izin verilen bağıl sapma (varsayılan %3) */
const TOL = {};

test('les-a: 40 ders, her sayısal satırın ölçümü var', () => {
  const ids = LESSONS.filter((l) => l.level <= 6).map((l) => l.id);
  assert.equal(ids.length, 40);
  assert.deepEqual(Object.keys(LABS).sort(), [...ids].sort());
  assert.deepEqual(Object.keys(M).sort(), [...ids].sort());
});

for (const id of Object.keys(M))
  test(`föy ölçümleri: ${id}`, async () => {
    const got = await M[id](kit(id));
    if (process.env.OLC) return console.log(id, got);
    const rows = LABS[id].lab.expected.slice(1);
    let n = 0;
    for (const [name, , cell] of rows) {
      const want = labNumber(cell);
      if (!want) {
        assert.ok(!(name in got), `${id}: "${name}" hücresi sayı değil: ${cell}`);
        continue;
      }
      assert.ok(name in got, `${id}: "${name}" ölçülmüyor`);
      near(got[name], want.v, Math.max(Math.abs(want.v) * (TOL[`${id}: ${name}`] ?? 0.03), 1e-9), `${id}: ${name}`);
      n++;
    }
    assert.equal(n, Object.keys(got).length, `${id}: föyde olmayan ölçüm`);
    assert.ok(n >= 1, `${id}: en az bir sayısal satır`);
  });
