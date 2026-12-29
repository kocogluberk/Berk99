// Föy partisi les-g (yeni dersler 21.15–21.21): "Simülasyon" sütunundaki sayılar yeniden ölçülür ve hücredekiyle karşılaştırılır.
// PRINT=1 node --test tests/labs-les-g.test.js → ölçülen değerleri yazar. ONLY=l21-harita → yalnız o ders.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import LABS from '../src/labs/les-g.js';
import { labNumber } from '../src/labs/num.js';
import { PRESETS } from '../src/drone/catalog.js';
import { MISSIONS, MissionRun } from '../src/drone/mission.js';
import { PROJECTS as DRONE2, CF_CODE, MX_CODE } from '../src/presets-drone2.js';
import { Simulation } from '../src/sim/simulation.js';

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

/** Masa projesi: kod ve potlar verilir; run(s) çalıştırır, out() seri satırları döndürür */
function masa(name, { code, pots = {} } = {}) {
  const c = DRONE2.find((p) => p.name.startsWith(name)).build();
  const uno = c.components.find((x) => x.type === 'uno');
  if (code) uno.props.code = code;
  for (const [ad, v] of Object.entries(pots)) c.components.find((x) => x.label === ad).props.position = v;
  const sim = new Simulation(c);
  const k = {
    c,
    sim,
    run(s) {
      for (let i = 0; i < Math.round(s * 60); i++) sim.advance(1 / 60);
      const err = sim.states.get(uno.id).error;
      assert.ok(!err, `satır ${err?.line}: ${err?.message}`);
      return k;
    },
    out: () => (sim.states.get(uno.id).serial || []).map(String),
  };
  return k;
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
  'l21-gpssiz': () => {
    const olc = (K) => {
      const r = mis('kanyon', () => `const float K_YAN = ${K};
float orta() { float sag = mesafeYon(90), sol = mesafeYon(-90); return (sag - sol) / 2; }
void setup() {
  Serial.begin(9600);
  kalkis(2.5);
  hizVer(1, 0, 0, 0);
  while (mesafeYon(90) > 3.9 || mesafeYon(-90) > 3.9) bekle(50);
  bekle(2500);
  hizVer(0, 0.5, 0, 0);
  while (orta() > 0) bekle(50);
  hizVer(0, 0, 0, 0);
  bekle(2000);
  float e0 = orta();
  bekle(4000);
  Serial.print("kayma "); Serial.println((orta() - e0) / 4);
  unsigned long t0 = millis();
  while (millis() - t0 < 10000) { hizVer(0, constrain(K_YAN * orta(), -0.8, 0.8), 0, 0); bekle(50); }
  Serial.print("kalan "); Serial.println(orta());
  in();
}
void loop() {}`);
      const s = r.out.join('');
      return { b: Number(s.match(/kayma ([-\d.]+)/)[1]), e: Number(s.match(/kalan ([-\d.]+)/)[1]) };
    };
    const [a, b, c] = ['0.3', '0.6', '1.2'].map(olc);
    return { 'Kayma hızı (komut 0)': a.b, 'Ortadan kalan uzaklık (K = 0,3)': a.e, 'Ortadan kalan uzaklık (K = 0,6)': b.e, 'Ortadan kalan uzaklık (K = 1,2)': c.e };
  },
  'l21-kural': () => {
    const dus = (h, sel = 'fs5') => {
      const run = new MissionRun(PRESETS[sel], 'yasak', `void setup() { hizAyarla(5); kalkis(${h}); bekle(1500); motorKapat(); bekle(9000); } void loop() {}`);
      while (!run.result && run.t < 100) run.step(0.02);
      return Number(run.result.text.match(/\(([\d.]+)/)[1]);
    };
    return { 'Çarpma hızı (5", 5 m)': dus(5), 'Çarpma hızı (5", 15 m)': dus(15), 'Çarpma hızı (5", 25 m)': dus(25), 'Çarpma hızı (F450, 15 m)': dus(15, 'f450') };
  },
  'l21-mikser': () => {
    const kirpan = degis(MX_CODE,
      ['  if (enCok - enAz > TAM - BOSTA) olcek = (TAM - BOSTA) / (enCok - enAz);\n', ''],
      ['  if (taban + enCok * olcek > TAM) taban = TAM - enCok * olcek;       // toplu gazı düşür\n', ''],
      ['  if (taban + enAz * olcek < BOSTA) taban = BOSTA - enAz * olcek;     // toplu gazı kaldır (airmode)\n', ''],
      ['round(taban + fark[i] * olcek);', 'constrain(round(taban + fark[i]), BOSTA, TAM);']);
    const olc = (pots, code) => {
      const k = masa('Motor mikseri', { code, pots }).run(0.6);
      const s = k.out().filter((q) => q.startsWith('M1:')).at(-1);
      return { m: [...s.matchAll(/M\d:(\d+)/g)].map((q) => Number(q[1])), taban: Number(s.match(/taban:(\d+)/)[1]) };
    };
    const a = olc({ Gaz: 60, Yatış: 50, Yunuslama: 70, Sapma: 50 });
    const B = { Gaz: 90, Yatış: 80, Yunuslama: 80, Sapma: 50 };
    const b = olc(B);
    const kb = olc(B, kirpan);
    const c = olc({ Gaz: 8, Yatış: 50, Yunuslama: 100, Sapma: 50 });
    return { 'M2 PWM (A noktası)': a.m[1], 'M4 PWM (A noktası)': a.m[3], 'Toplu gaz, taban (B noktası)': b.taban, 'M3 ile M1 farkı (B noktası)': b.m[2] - b.m[0], 'M3 ile M1 farkı (B noktası, kırpan kod)': kb.m[2] - kb.m[0], 'Toplu gaz, taban (C noktası)': c.taban };
  },
  'l21-fuzyon': () => {
    const olc = (...e) => {
      const k = masa('Tümler filtre', { code: degis(CF_CODE, ...e) }).run(30.4);
      const s = k.out().filter((q) => q.startsWith('RMS')).at(-1);
      return Object.fromEntries([...s.matchAll(/(\w+)=(-?[\d.]+)/g)].map((q) => [q[1], Number(q[2])]));
    };
    const S3 = ['SAPMA = 1.5', 'SAPMA = 3'];
    const A95 = ['ALFA = 0.98', 'ALFA = 0.95'];
    const satir = 'aci = ALFA * (aci + jiroHiz * dt) + (1 - ALFA) * ivmeAci;';
    const a = olc(S3, A95);
    const b = olc(S3, ['ALFA = 0.98', 'ALFA = 0.99']);
    const c = olc(S3, A95, [satir, 'aci = ALFA * aci + (1 - ALFA) * ivmeAci;']);
    const d = olc(S3, ['float jiroAci = 0, aci = 0;', 'const float KI = 0.5;\nfloat sapma = 0;\nfloat jiroAci = 0, aci = 0;'],
      [satir, 'sapma += KI * (ivmeAci - aci) * dt;\n  aci = ALFA * (aci + (jiroHiz + sapma) * dt) + (1 - ALFA) * ivmeAci;'],
      ['Serial.println(sqrt(topA / say), 2);', 'Serial.print(sqrt(topA / say), 2); Serial.print(" sapma="); Serial.println(sapma, 2);']);
    return { 'Yalnız ivmeölçer hatası (RMS)': a.ivme, 'Yalnız jiroskop hatası (RMS, 25–30 s)': a.jiro, 'Tümler filtre hatası, ALFA = 0,95': a.tumler, 'Tümler filtre hatası, ALFA = 0,99': b.tumler, 'Jiroskopsuz ortalama hatası, ALFA = 0,95': c.tumler, 'Öğrenilen jiroskop düzeltmesi': d.sapma };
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
