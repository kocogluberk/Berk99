// Föy partisi les-f (Seviye 20: 20.17–20.23): "Simülasyon" sütunundaki sayılar yeniden ölçülür ve hücredekiyle karşılaştırılır.
// PRINT=1 node --test tests/labs-les-f.test.js → ölçülen değerleri yazar. ONLY=l20-rota → yalnız o ders.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import LABS from '../src/labs/les-f.js';
import { labNumber } from '../src/labs/num.js';
import { LESSONS } from '../src/lessons/index.js';
import { wallRms } from '../src/lessons/l20.js';
import { advanceWithRobot, applyMotors, autoMap, worldOpts } from '../src/robot/bind.js';
import { createWorld } from '../src/robot/world.js';
import { Simulation } from '../src/sim/simulation.js';

/** Kodda parça değiştir; parça yoksa test düşer. */
const edit = (code, ...pairs) =>
  pairs.reduce((s, [a, b]) => {
    assert.ok(s.includes(a), `kodda yok: ${a}`);
    return s.replace(a, () => b);
  }, code);

/** Robot dersi: devreyi kendi pistinde verilen kodla çalıştırır. iz: 25 Hz'lik kayıt. */
function robo(id, code) {
  const l = LESSONS.find((q) => q.id === id);
  const c = l.setup();
  const uno = c.components.find((k) => k.type === 'uno');
  uno.props.code = code;
  const sim = new Simulation(c);
  const map = autoMap(c);
  const w = createWorld(l.world.robot, worldOpts(map));
  applyMotors(w, c, map);
  const r = {
    c, sim, map, w, iz: [], ser: [],
    run(s, stop) {
      for (let i = 0; i < Math.round(s * 25); i++) {
        advanceWithRobot(sim, 1 / 25, w, c, map, { budgetMs: 1e9 });
        const st = sim.states.get(uno.id);
        assert.ok(!st.error, `satır ${st.error?.line}: ${st.error?.message}`);
        const R = w.robot;
        r.iz.push({ t: w.stats.time, x: R.x, z: R.z, th: R.th, v: R.v, w: R.w });
        r.ser = (st.serial || []).map(String);
        if (stop?.(w, r)) break;
      }
      return r;
    },
  };
  return r;
}
/** Dersin n. kod görevinin çözümü. */
const cozum = (id, n = 0) => LESSONS.find((q) => q.id === id).steps.filter((s) => s.code)[n].solution;
const avg = (a) => a.reduce((s, q) => s + q, 0) / a.length;

/** Tabloda ders → { 'Ölçüm adı': sayı (tablodaki birimin SI karşılığı; cm ve cm/s olduğu gibi) } */
const M = {
  'l20-duvar': () => {
    const ada = (...p) => edit(cozum('l20-duvar'), ...p);
    const top = (r) => r.iz.filter((q) => q.z < -49 && q.z > -95 && q.x > 0 && q.x < 60);
    const a = robo('l20-duvar', ada(['KD = 90', 'KD = 600'], ['HIZ = 140', 'HIZ = 120'], ['Serial.println(sag);', 'static int n = 0; if (++n % 10 == 0) Serial.println(micros());']));
    const T = [];
    a.run(12, (w, r) => {
      const R = w.robot;
      if (R.z < -49 && R.x > 0 && R.x < 60 && T.at(-1) !== r.ser.at(-1)) T.push(r.ser.at(-1));
      return R.x > 62;
    });
    const us = T.slice(1).map(Number);
    const b = robo('l20-duvar', ada(['KP = 5, KD = 90', 'KP = 3, KD = 0'])).run(9.5);
    const s = b.iz.filter((q) => q.z < -49 && q.x > -20 && q.x < 66);
    const lo = s.reduce((p, q) => (q.z > p.z ? q : p));
    const hi = s.filter((q) => q.t > lo.t).reduce((p, q) => (q.z < p.z ? q : p));
    const rms = (kd) => wallRms(robo('l20-duvar', ada(['KD = 90', `KD = ${kd}`])).run(10).w);
    const r300 = rms(300);
    assert.ok(r300 < rms(90), 'KD = 300, 90’dan az sapmalı');
    return {
      'Düz duvarda hız (HIZ = 120, KD = 600)': avg(top(a).map((q) => q.v)),
      'Döngü süresi, üst duvarda (HIZ = 120, KD = 600)': (us.at(-1) - us[0]) / (us.length - 1) / 10 / 1e6,
      'Yarım dalga süresi (KP = 3, KD = 0)': hi.t - lo.t,
      '20 cm’den sapma, RMS (KP = 5, KD = 300)': r300,
    };
  },
  'l20-profil': () => {
    const dur = (w) => w.stats.still > 0.7 && w.stats.distance > 100;
    const run = (ks) => {
      const D = [];
      const V = [];
      const r = robo('l20-profil', edit(cozum('l20-profil'), ['VMAX = 42', 'VMAX = 50'], ['IVME = 45', 'IVME = 60'], ['KS = 45', `KS = ${ks}`])).run(9, (w, q) => {
        const [p, e] = String(q.ser.at(-1) || '0,0').split(',').map(Number);
        if (p > 120 && p < 160) { D.push(e - p); V.push(w.robot.v); }
        return dur(w);
      });
      return { D: avg(D), V: avg(V), err: r.w.stats.stopErr, t: r.w.stats.time - r.w.stats.still };
    };
    const a = run(45);
    const b = run(8);
    const s = robo('l20-profil', LESSONS.find((q) => q.id === 'l20-profil').setup().components.find((k) => k.type === 'uno').props.code).run(0.4);
    const q = s.iz.find((p) => p.v > 0 && p.t >= 0.159);
    return {
      'Profilsiz kalkışta gövde ivmesi (ilk 0,16 s)': q.v / q.t,
      'Sabit bölümde hız (VMAX = 50)': a.V,
      'Planın önünde gidilen fark (KS = 45)': a.D,
      'Durma süresi (VMAX = 50, İVME = 60)': a.t,
      'Durma hatası, KS = 45': a.err,
      'Durma hatası, KS = 8': b.err,
    };
  },
  'l20-izgara': () => {
    const hedef = [['{ {3, 1}, {1, 3}, {4, 2}, {0, 0} }', '{ {2, 3}, {4, 0}, {0, 0} }'], ['HEDEF_SAYISI = 4', 'HEDEF_SAYISI = 3']];
    const run = (code) => {
      const T = []; // [koordinat, an]
      const r = robo('l20-izgara', code).run(26, (w, q) => {
        const k = q.ser.filter((s) => s.startsWith('('));
        while (T.length < k.length) T.push([k[T.length].trim(), w.stats.time]);
        return String(q.ser.at(-1)).startsWith('HEDEF 0,0');
      });
      assert.equal(r.w.stats.collisions, 0);
      return { r, T };
    };
    const a = run(edit(cozum('l20-izgara'), ...hedef));
    const b = run(edit(cozum('l20-izgara', 1), ...hedef, ['HIZ = 130', 'HIZ = 110']));
    const at = (k) => b.T.filter((q) => q[0] === k).at(0)[1];
    return {
      'Görev süresi (HIZ = 130, duruşlu)': a.r.w.stats.time,
      'Gidilen yol': a.r.w.stats.distance,
      'Sayılan kavşak': a.T.length,
      'Bir aralığın süresi (HIZ = 110, duruşsuz)': (at('(2,3)') - at('(2,1)')) / 2,
    };
  },
  'l20-fare': () => {
    const T = []; // [x, y, an]
    const r = robo('l20-fare', edit(cozum('l20-fare'), ['tur(true, 150)', 'tur(true, 130)'], ['tur(false, 200)', 'tur(false, 150)'])).run(60, (w, q) => {
      const k = q.ser.filter((s) => s.includes('uzaklik'));
      while (T.length < k.length) T.push([...k[T.length].split(' ')[0].split(',').map(Number), w.stats.time]);
      return w.done() && q.ser.some((s) => s.startsWith('Hizli tur'));
    });
    const say = (ad) => Number(r.ser.find((s) => s.startsWith(ad)).match(/(\d+) hucre/)[1]);
    const at = (x, y) => T.find((q) => q[0] === x && q[1] === y)[2];
    return {
      'Keşifte gezilen hücre': say('Kesif'),
      'Hızlı turda geçilen hücre': say('Hizli tur'),
      'Bir düz hücrenin süresi (PWM 130)': avg([at(1, 4) - at(1, 3), at(2, 5) - at(1, 5), at(5, 5) - at(4, 5), at(5, 3) - at(5, 4), at(4, 1) - at(4, 2)]),
      'Keşif süresi (PWM 130)': r.w.stats.run1,
      'Hızlı tur süresi (PWM 150)': r.w.stats.run2,
    };
  },
  'l20-rota': () => {
    const kod = cozum('l20-rota');
    const c = robo('l20-rota', edit(kod, ['float egrilik = 2 * yana / L2;', 'float egrilik = 0.04;'])).run(6);
    const X = c.iz.filter((q) => q.t > 1).map((q) => q.x);
    const Z = c.iz.filter((q) => q.t > 1).map((q) => q.z);
    assert.equal(c.w.stats.collisions, 0);
    const uzak = robo('l20-rota', edit(kod, ['ILERI = 22', 'ILERI = 30'])).run(14, (w) => w.done()).w.stats;
    const yavas = robo('l20-rota', edit(kod, ['int v = 130', 'int v = 110'])).run(16, (w) => w.done()).w.stats;
    return {
      'Çemberin yarıçapı (egrilik = 0,04)': (Math.max(...X) - Math.min(...X) + Math.max(...Z) - Math.min(...Z)) / 4,
      'Ortalama sapma (ILERI = 30)': uzak.pathErr,
      'En büyük sapma (ILERI = 30)': uzak.pathMax,
      'Varış süresi (v = 110, ILERI = 22)': yavas.goalTime,
    };
  },
  'l20-durum': () => {
    const G = []; // [an, durum]
    const r = robo('l20-durum', edit(cozum('l20-durum', 1), ['HIZ = 135', 'HIZ = 120'], ['t - giris > 2000', 't - giris > 3000'])).run(60, (w, q) => {
      const k = q.ser.filter((s) => s.startsWith('→'));
      while (G.length < k.length) G.push([w.stats.time, k[G.length].slice(2)]);
      return w.done();
    });
    assert.equal(r.w.stats.violations + r.w.stats.collisions, 0);
    const son = (ad, n = 0) => { const i = G.map((q, j) => [q[1], j]).filter((q) => q[0] === ad)[n][1]; return [G[i][0], G[i + 1]?.[0]]; };
    const [a, b] = son('ISTASYON');
    return {
      'ISTASYON’da kalma süresi': b - a,
      'Işıktan kalkış anı': son('ISIK')[1],
      'Yayadan sonra kalkış anı': son('YAYA')[1],
      'Durak 2 → durak 1 ortalama hız': (190 + Math.PI * 50) / (son('ISTASYON', 2)[0] - son('ISTASYON', 1)[1]),
      'Görev süresi': r.w.stats.time,
    };
  },
  'l20-twiddle': () => {
    const T = [];
    const r = robo('l20-twiddle', edit(cozum('l20-twiddle', 1), ['K[] = {200, 0}', 'K[] = {120, 0}'])).run(95, (w, q) => q.ser.filter((s) => s.startsWith('KP=')).length >= 6);
    for (const s of r.ser.filter((q) => q.startsWith('KP='))) T.push(s.match(/KP=([\d.]+) KD=(\d+) hata=([\d.]+)/).slice(1).map(Number));
    const L = r.w.stats.lapRms;
    return {
      '2. turda denenen KP': T[1][0],
      '3. turda denenen KP': T[2][0],
      '5. turda denenen KP': T[4][0],
      '6. turda denenen KD': T[5][1],
      'İlk turun sapması (HUD)': L[0],
      'En küçük tur sapması (HUD)': Math.min(...L),
    };
  },
};

/** %3'ten geniş tutulan satırlar: 'ders|ölçüm' → tolerans */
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

if (!process.env.ONLY && !process.env.PRINT) test('les-f: her föyün en az bir sayısal satırı denetlenir', () => assert.deepEqual(Object.keys(LABS).filter((id) => !M[id]), []));
