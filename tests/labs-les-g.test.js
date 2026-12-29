// Föy partisi les-g (yeni dersler 21.15–21.21): "Simülasyon" sütunundaki sayılar yeniden ölçülür ve hücredekiyle karşılaştırılır.
// PRINT=1 node --test tests/labs-les-g.test.js → ölçülen değerleri yazar. ONLY=l21-harita → yalnız o ders.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import LABS from '../src/labs/les-g.js';
import { labNumber } from '../src/labs/num.js';
import { PRESETS } from '../src/drone/catalog.js';
import { MISSIONS, MissionRun } from '../src/drone/mission.js';

/** Kodda parça değiştir; parça yoksa test düşer. */
const degis = (code, ...pairs) => pairs.reduce((s, [a, b]) => {
  assert.ok(s.includes(a), `kodda yok: ${a}`);
  return s.replace(a, () => b);
}, code);

/** Drone görevi: 5" Freestyle ile örnek kodu (ya da değiştirilmişini) bitene dek uçurur. */
function mis(id, edit = (s) => s) {
  const run = new MissionRun(PRESETS.fs5, id, edit(MISSIONS[id].code));
  while (!run.result && run.t < 300) run.step(0.1);
  return { run, result: run.result, out: run.serial.map((q) => q.text) };
}

/** Ders → { 'Ölçüm adı': SI birimli sayı } */
const M = {
  'l21-harita': () => {
    const tara = (p) => {
      const r = mis('harita', (s) => degis(s, ['H = 10;', 'H = 8;'], ['ONDE = 0.70', `ONDE = ${p}`], ['YANDA = 0.55', 'YANDA = 0.50'], ['fotografCek();', 'fotografCek(); Serial.println(millis());']));
      const xs = r.out.join('\n').match(/Fotoğraf \d+: \(-?[\d.]+/g).map((q) => Number(q.split('(')[1]));
      const ts = r.out.filter((q) => /^\d+\s*$/.test(q)).map(Number);
      return { r, yol: (xs[10] - xs[1]) / 9, sure: (ts[10] - ts[1]) / 9000, pay: (100 * r.run.map.v.filter((v) => v >= 3).length) / r.run.map.v.length };
    };
    const a = tara('0.60');
    const b = tara('0.75');
    return { 'Toplam kare (önde 0,60)': a.r.run.shots.length, 'Kareler arası yol (önde 0,60)': a.yol, 'Kareler arası süre (önde 0,60)': a.sure, 'Üç karede görülen alan (önde 0,60)': a.pay, 'Toplam kare (önde 0,75)': b.r.run.shots.length, 'Üç karede görülen alan (önde 0,75)': b.pay };
  },
  'l21-enkisa': () => {
    const uc = (sira) => mis('dagitim', (s) => degis(s, ['hizAyarla(5)', 'hizAyarla(3)'], ['int d = tur[k];', `int d = ${sira};`]));
    const a = uc('tur[k]');
    const b = uc('k');
    const s = a.out.join('\n');
    const boy = (ad) => Number(s.match(new RegExp(`${ad}: ([\\d.]+)`))[1]);
    return { 'Listedeki sıra, tur boyu': boy('Listedeki sıra'), 'En yakın komşu, tur boyu': boy('En yakın komşu'), '2-opt sonrası, tur boyu': boy('2-opt sonrası'), 'Uçulan yol (2-opt, 3 m/s)': a.run.path, 'Süre farkı (liste − 2-opt, 3 m/s)': b.result.t - a.result.t, 'Durak başına süre (2-opt, 3 m/s)': (a.result.t - a.run.path / 3) / 7 };
  },
  'l21-egri': () => {
    const uc = (hiz) => {
      const r = mis('gosteri', (s) => degis(s, ['HIZ = 1.1', `HIZ = ${hiz}`],
        ['  isik(255, 40, 90);', '  isik(255, 40, 90);\n  unsigned long t0 = millis();\n  float toplam = 0;'],
        ['    yonel(egriX(u), DUZLEM, egriH(u));', '    toplam += sqrt((egriX(u) - x) * (egriX(u) - x) + (egriH(u) - h) * (egriH(u) - h));\n    yonel(egriX(u), DUZLEM, egriH(u));'],
        ['  isik(0, 0, 0);', '  isik(0, 0, 0);\n  Serial.print("isik "); Serial.print((millis() - t0) / 1000.0); Serial.print(" yol "); Serial.println(toplam);']));
      const [, isik, yol] = r.out.join('').match(/isik ([\d.]+) yol ([\d.]+)/).map(Number);
      return { isik, yol, e: r.run.shapeErr };
    };
    const a = uc('0.8');
    const b = uc('1.4');
    return { 'Eğrinin uzunluğu (toplam)': a.yol, 'Işığın yanma süresi (HIZ = 0,8)': a.isik, 'Işığın yanma süresi (HIZ = 1,4)': b.isik, 'Ortalama sapma (HIZ = 0,8)': a.e, 'Ortalama sapma (HIZ = 1,4)': b.e };
  },
};

/** Zamanlama ya da gürültü yüzünden %3'ten geniş tutulan satırlar: 'ders|ölçüm' → tolerans */
const TOL = { 'l21-egri|Ortalama sapma (HIZ = 1,4)': 0.06 };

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

if (!process.env.ONLY && !process.env.PRINT) test('les-g: her föyün en az bir sayısal satırı denetlenir', () => assert.deepEqual(Object.keys(LABS).filter((id) => !M[id]), []));
