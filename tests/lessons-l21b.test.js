// Seviye 21, yeni dersler (21.15–21.21): "yap" adımları çözüm koduyla geçer; ilk adımdaki bozuk kod sorunu gösterir;
// çözülmemiş örnek kod son görevi geçmez. Anlatım ve soruların okuduğu ölçülmüş değerler (OLC21) yeniden ölçülür.
// ONLY=l21-harita → yalnız o ders. PRINT=1 → ölçülen değerleri yazar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../src/lessons/index.js';
import { OLC21, COZ21, DURAK21, turBoyu21, enYakin21, ikiOpt21, durus21, DUS21, vDus21 } from '../src/lessons/l21.js';
import { PRESETS } from '../src/drone/catalog.js';
import { DroneBody } from '../src/drone/dynamics.js';
import { FlightController, stepFlight } from '../src/drone/fc.js';
import { Simulation } from '../src/sim/simulation.js';
import { MISSIONS, MissionRun } from '../src/drone/mission.js';
import { shortestTour } from '../src/drone/missions2.js';

const L = (id) => LESSONS.find((l) => l.id === id);
const only = process.env.ONLY;
const lessonTest = (id, name, fn) => (only && !id.startsWith(only) ? null : test(`${id}: ${name}`, async () => {
  try { await fn(L(id)); } finally { delete globalThis.__droneShop; }
}));

/** Kodda parça değiştir; parça yoksa test düşer. */
const edit = (code, pairs) => pairs.reduce((s, [a, b]) => {
  assert.ok(s.includes(a), `kodda yok: ${a}`);
  return s.replace(a, () => b);
}, code);
const near = (got, want, tol, what) => {
  if (process.env.PRINT) return console.log(what, '=', Number(got.toPrecision(5)), 'yazılan', want);
  assert.ok(Math.abs(got - want) <= tol, `${what}: ölçülen ${got}, yazılan ${want}`);
};

/** Örnek kodu değiştirip görevi bitene dek uçurur; drone atölyesi globalThis.__droneShop olarak görünür (ders adımları okur). */
function ucur(id, pairs = [], sel = 'fs5', dur = null) {
  const code = edit(MISSIONS[id].code, pairs);
  const run = new MissionRun(PRESETS[sel], id, code);
  while (!run.result && run.t < 300 && !dur?.(run)) run.step(0.1);
  assert.ok(run.result || dur, `${id}: görev bitmedi`);
  const mission = { id, ...run.result };
  globalThis.__droneShop = { misRun: run, lessonStats: () => ({ mission }), challengeState: () => ({ codes: { [id]: code } }) };
  return run;
}
const yap = (l) => l.steps.filter((s) => s.check);
const TASARIM = ['fs5', 'f450', 'hex', 'lr7'];

lessonTest('l21-harita', 'az bindirme kalır, üç şeritli plan geçer, ölçülen değerler tutar', (l) => {
  const [ilk, son] = yap(l);
  const o = OLC21.harita;
  const pay = (r) => (100 * r.map.v.filter((v) => v >= 3).length) / r.map.v.length;
  const ornek = ucur('harita');
  assert.ok(ornek.result.ok && !ilk.check() && !son.check(), 'örnek kod iki adımı da geçmemeli');
  near(ornek.map.v.reduce((s, v) => s + v, 0) / ornek.map.v.length, o.ort, 0.1, 'ortalama görüş');
  for (const [p, w] of Object.entries(o.onde)) {
    const r = ucur('harita', [['ONDE = 0.70', `ONDE = ${p}`]]);
    assert.equal(r.shots.length, w.n, `ONDE ${p}: kare`);
    near(pay(r), w.c3, 0.5, `ONDE ${p}: üç görüş`);
    if (p === '0.30') assert.ok(ilk.check() && !son.check(), 'ONDE = 0.30 ilk adımın sorununu göstermeli');
  }
  for (const [p, w] of Object.entries(o.yanda)) {
    const r = ucur('harita', [['YANDA = 0.55', `YANDA = ${p}`]]);
    assert.equal(r.shots.length, w.n, `YANDA ${p}: kare`);
    assert.ok(r.serial.some((q) => q.text.startsWith(`${w.serit} serit`)), `YANDA ${p}: şerit`);
    near(pay(r), w.c3, 0.5, `YANDA ${p}: üç görüş`);
    near(r.result.t, w.t, 1, `YANDA ${p}: süre`);
    assert.ok(!son.check(), `YANDA ${p} son görevi geçmemeli`);
  }
  for (const t of TASARIM) {
    ucur('harita', COZ21.harita, t);
    assert.ok(son.check(), `çözüm ${t} ile geçmeli`);
  }
  const c = ucur('harita', COZ21.harita);
  assert.equal(c.shots.length, o.coz.n);
  near(pay(c), o.coz.c3, 0.5, 'çözüm: üç görüş');
  near(c.result.t, o.coz.t, 1, 'çözüm: süre');
  const t = ucur('harita', [['H = 10;', 'H = 11;'], ...COZ21.harita.slice(1)]);
  assert.equal(t.serial.filter((q) => q.text.includes('Fotoğraf ')).length, o.tavan.cek);
  assert.equal(t.shots.length, o.tavan.n);
  near(pay(t), o.tavan.c3, 0.5, 'H = 11: üç görüş');
  assert.ok(!t.result.ok && !son.check());
});

lessonTest('l21-enkisa', 'liste sırası puanı düşürür, yeni duraklarda 2-opt kazandırır, alçaktan uçan plan süreye yetişir', (l) => {
  const [ilk, yeni, son] = yap(l);
  const o = OLC21.dagitim;
  const ornek = ucur('dagitim');
  assert.ok(!ilk.check() && !yeni.check() && !son.check(), 'örnek kod hiçbir adımı geçmemeli');
  const olc = (r, w, ad) => { near(r.result.t, w.t, 1, `${ad}: süre`); near(r.path, w.yol, 1.5, `${ad}: yol`); near(r.result.mah, w.mah, 3, `${ad}: mAh`); };
  olc(ornek, o.ornek, 'örnek');
  assert.equal(ornek.result.score, o.ornek.puan);
  const liste = ucur('dagitim', [['int d = tur[k];', 'int d = k;']]);
  assert.ok(ilk.check() && !son.check(), 'liste sırası ilk adımın sorununu göstermeli');
  olc(liste, o.liste, 'liste');
  assert.equal(liste.result.score, o.liste.puan);
  // yeni duraklar: yalnız hesap; return’den sonra süre dolana dek yerde bekler
  const y = ucur('dagitim', [['const int N = 7;', 'const int N = 6;\nfloat yeniX[6] = {1, 24, 13, 10, 5, 22};\nfloat yeniY[6] = {10, 10, 11, 0, 18, 5};'], ['x[i + 1] = durakX(i); y[i + 1] = durakY(i);', 'x[i + 1] = yeniX[i]; y[i + 1] = yeniY[i];'], ['  hizAyarla(5);', '  return;\n  hizAyarla(5);']]);
  assert.ok(yeni.check() && !son.check(), 'yeni duraklar adımı geçmeli');
  assert.ok(y.serial.some((q) => q.text.includes('93.95')));
  assert.deepEqual(DURAK21.slice(1), [[1, 10], [24, 10], [13, 11], [10, 0], [5, 18], [22, 5]]);
  assert.ok(Math.abs(shortestTour(DURAK21.slice(1)) - turBoyu21(DURAK21, ikiOpt21(DURAK21, enYakin21(DURAK21)).t)) < 1e-6, '2-opt yeni kümede en kısayı bulmalı');
  for (const t of TASARIM) {
    ucur('dagitim', COZ21.dagitim, t);
    assert.ok(son.check(), `çözüm ${t} ile geçmeli`);
  }
  olc(ucur('dagitim', COZ21.dagitim), o.coz, 'çözüm');
  // 1000 rastgele küme
  let s = 1;
  const R = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const top = { liste: 0, nn: 0, nnTam: 0, opt: 0, optTam: 0 };
  for (let k = 0; k < 1000; k++) {
    const P = [[0, 0], ...Array.from({ length: 7 }, () => [R() * 40 - 20, R() * 40 - 20])];
    const best = shortestTour(P.slice(1));
    const t = enYakin21(P);
    const [a, b, c] = [P.map((_, i) => i), t, ikiOpt21(P, t).t].map((q) => turBoyu21(P, q));
    top.liste += a / best; top.nn += b / best; top.opt += c / best;
    top.nnTam += b < best + 0.01; top.optTam += c < best + 0.01;
  }
  for (const [k, v] of Object.entries(top)) near(v / 1000, o.rast[k], 0.001, `rastgele ${k}`);
});

lessonTest('l21-egri', 'sabit u adımı kalbi bozar, sabit hız yetişmez, düşey sınırlı plan geçer', (l) => {
  const [ilk, son] = yap(l);
  const o = OLC21.gosteri;
  const U = '    u += HIZ * 0.05 / max(ds, 0.6);';
  const olc = (r, w, ad) => {
    near(r.result.t, w.t, 1, `${ad}: süre`);
    near(r.light.length * 0.05, w.isik, 0.3, `${ad}: ışık`);
    near(r.shapeErr, w.sapma, 0.012, `${ad}: sapma`);
    near(Number(r.result.text.match(/%(\d+)/)[1]), w.cizilen, 1.5, `${ad}: çizilen`);
  };
  olc(ucur('gosteri'), o.ornek, 'örnek');
  assert.ok(!ilk.check() && !son.check(), 'örnek kod iki adımı da geçmemeli');
  olc(ucur('gosteri', [[U, '    u += 0.02;']]), o.sabitDu, 'du = 0,02');
  assert.ok(ilk.check() && !son.check(), 'sabit u adımı ilk adımın sorununu göstermeli');
  const y = ucur('gosteri', [[U, '    u += 0.01;']]);
  near(y.light.length * 0.05, o.yavasDu.isik, 0.3, 'du = 0,01: ışık');
  near(y.result.score, o.yavasDu.puan, 1, 'du = 0,01: puan');
  assert.ok(!son.check());
  for (const [v, e] of Object.entries(o.hiz)) {
    const r = ucur('gosteri', [['HIZ = 1.1', `HIZ = ${v}`]]);
    near(r.shapeErr, e, 0.012, `HIZ ${v}: sapma`);
    assert.ok(!son.check(), `sabit ${v} m/s son görevi geçmemeli`);
    if (v === '1.7') olc(r, o.hizli, 'HIZ 1,7');
  }
  for (const t of TASARIM) {
    ucur('gosteri', COZ21.gosteri, t);
    assert.ok(son.check(), `çözüm ${t} ile geçmeli`);
  }
  olc(ucur('gosteri', COZ21.gosteri), o.coz, 'çözüm');
});

lessonTest('l21-gpssiz', 'dönüşsüz kod çarpar, sıfır hız komutunda drone kayar, görüşe bağlı hız geçer', (l) => {
  const [ilk, son] = yap(l);
  const o = OLC21.kanyon;
  const seri = (r) => r.serial.map((q) => q.text).join('');
  const ornek = ucur('kanyon');
  near(ornek.result.t, o.ornek.t, 0.5, 'örnek: süre');
  near(ornek.near, o.ornek.yakin, 0.05, 'örnek: en yakın');
  near(ornek.result.score, o.ornek.puan, 1, 'örnek: puan');
  assert.ok(!ilk.check() && !son.check(), 'örnek kod iki adımı da geçmemeli');
  const d = ucur('kanyon', [['K_DON = 22', 'K_DON = 0']]);
  near(d.result.t, o.donmez.t, 0.5, 'dönüşsüz: süre');
  assert.ok(d.body.crashed && ilk.check() && !son.check(), 'dönüşsüz drone çarpmalı');
  for (const [v, w] of Object.entries(o.hizli)) {
    const r = ucur('kanyon', [['ILERI = 1.6', `ILERI = ${v}`]]);
    near(r.result.t, w.t, 0.5, `ILERI ${v}: süre`);
    near(r.near, w.yakin, 0.05, `ILERI ${v}: en yakın`);
    near(r.result.score, w.puan, 1, `ILERI ${v}: puan`);
    assert.ok(!son.check(), 'sabit hız son görevi geçmemeli (hız ölçümden hesaplanmalı)');
  }
  near(ucur('kanyon', [['ILERI = 1.6', `ILERI = ${o.carpan.v}`]]).result.t, o.carpan.t, 0.5, 'ILERI 4: çarpma anı');
  for (const t of TASARIM) {
    ucur('kanyon', COZ21.kanyon, t);
    assert.ok(son.check(), `çözüm ${t} ile geçmeli`);
  }
  const c = ucur('kanyon', COZ21.kanyon);
  near(c.result.t, o.coz.t, 0.5, 'çözüm: süre');
  near(c.near, o.coz.yakin, 0.05, 'çözüm: en yakın');
  near(c.result.score, o.coz.puan, 1, 'çözüm: puan');
  // duruş yolu: komut sıfırlanınca hız 0,2 m/s'nin altına inene dek alınan yol
  for (const [v, want] of Object.entries(o.fren)) {
    const r = new MissionRun(PRESETS.fs5, 'kanyon', `void setup() { kalkis(2.5); don(180); hizVer(${v}, 0, 0, 0); bekle(5000); hizVer(0, 0, 0, 0); bekle(6000); } void loop() {}`);
    let once = false;
    let p0 = null;
    let yol = null;
    while (!r.result && r.t < 40 && yol === null) {
      r.step(0.02);
      const cmd = r.fc.target?.vel?.f;
      if (cmd === Number(v)) once = true;
      if (once && cmd === 0 && !p0) p0 = [...r.body.pos];
      if (p0 && Math.hypot(r.body.vel[0], r.body.vel[2]) < 0.2) yol = Math.hypot(r.body.pos[0] - p0[0], r.body.pos[2] - p0[2]);
    }
    near(yol, want, 0.06, `${v} m/s: duruş yolu`);
    near(durus21(Number(v)), want, 0.06, `${v} m/s: formül`);
  }
  // Örnek 2: ortada, burun 10° sola dönükken çaprazlar
  const r = new MissionRun(PRESETS.fs5, 'kanyon', 'void setup() {} void loop() {}');
  const D = Math.PI / 180;
  r.body.pos = [8, 2.5, 0];
  r.body.q = [Math.cos(5 * D), 0, Math.sin(5 * D), 0];
  near(r.body.rayFront(4, -40 * D), 4, 0.03, 'sağ çapraz');
  near(r.body.rayFront(4, 40 * D), 2.5 / Math.sin(50 * D), 0.04, 'sol çapraz');
  assert.ok(seri(ornek).includes('Çıkış'));
});

lessonTest('l21-kural', 'paysız plan ihlal eder, düşüş hızları formüle uyar, denetim hem ret hem onay verir', (l) => {
  const [ihlal, dus, ret, son] = yap(l);
  const o = OLC21.yasak;
  const Z = MISSIONS.yasak.zones;
  const yakin = (r) => Math.min(...r.trail.flatMap((p) => Z.map((z) => Math.hypot(Math.max(z.X1 - p.X, 0, p.X - z.X2), Math.max(z.Y1 - p.Y, 0, p.Y - z.Y2)))));
  ucur('yasak');
  assert.ok(yap(l).every((s) => !s.check()), 'örnek kod hiçbir adımı geçmemeli');
  for (const [p, w] of Object.entries(o.pay)) {
    const r = ucur('yasak', [['PAY = 1.5', `PAY = ${p}`]]);
    if (w.ihlal) {
      near(Number(r.result.text.match(/Hastane \(([\d,]+)/)[1].replace(',', '.')), w.ihlal, 0.05, 'ihlal süresi');
      assert.ok(ihlal.check() && !son.check());
      continue;
    }
    near(Number(r.result.text.match(/Yol ([\d.]+)/)[1]), w.yol, 0.6, `PAY ${p}: yol`);
    near(yakin(r), w.yakin, 0.1, `PAY ${p}: en yakın`);
    near(r.result.score, w.puan, 1, `PAY ${p}: puan`);
    assert.ok(!ihlal.check());
  }
  ucur('yasak', [['  kalkis(10);', '  kalkis(10); motorKapat(); bekle(4000);']]);
  assert.ok(dus.check(), 'motor kapatma adımı');
  // düşüş hızları: ölçüm = yazılan = formül; kütle ve sürükleme alanı gövde modeliyle aynı
  for (const [t, hs] of Object.entries(o.dusus)) {
    for (const [h, v] of Object.entries(hs)) {
      const r = new MissionRun(PRESETS[t], 'yasak', `void setup() { hizAyarla(5); kalkis(${h}); bekle(1500); motorKapat(); bekle(9000); } void loop() {}`);
      while (!r.result && r.t < 100) r.step(0.02);
      near(Number(r.result.text.match(/\(([\d.]+)/)[1]), v, 0.15, `${t} ${h} m: çarpma`);
      near(vDus21(DUS21[t], Number(h)), v, 0.2, `${t} ${h} m: formül`);
      near(r.body.m.mass, DUS21[t].m, 0.005, `${t}: kütle`);
      near(r.body.m.cda, DUS21[t].cda, 0.0005, `${t}: sürükleme alanı`);
    }
  }
  const redKod = COZ21.yasak.map(([a, b]) => [a, b.replace('EN_AZ_PIL = 60', 'EN_AZ_PIL = 101')]);
  for (const t of TASARIM) {
    ucur('yasak', redKod, t, (r) => r.t > 5);
    assert.ok(ret.check() && !son.check(), `${t}: ret yolu`);
    ucur('yasak', COZ21.yasak, t);
    assert.ok(son.check() && !ret.check(), `${t}: onay yolu`);
  }
  // rüzgâr koşulu tek başına da ret vermeli
  ucur('yasak', COZ21.yasak.map(([a, b]) => [a, b.replace('EN_COK_RUZGAR = 8', 'EN_COK_RUZGAR = 0')]), 'fs5', (r) => r.t > 5);
  assert.ok(ret.check(), 'rüzgâr koşulu');
});

/** Dersin devresi: kod ve potlar verilir, s saniye çalışır. Dönüş: ders adımlarının okuduğu { circuit, sim } */
function devre(l, code, pots = {}, s = 0.6) {
  const circuit = l.setup();
  const uno = circuit.components.find((k) => k.type === 'uno');
  if (code) uno.props.code = code;
  for (const [ad, v] of Object.entries(pots)) circuit.components.find((k) => k.label === ad).props.position = v;
  const sim = new Simulation(circuit);
  for (let i = 0; i < Math.round(s * 60); i++) sim.advance(1 / 60);
  const err = sim.states.get(uno.id).error;
  assert.ok(!err, `satır ${err?.line}: ${err?.message}`);
  return { circuit, sim };
}
const kodlar = (l) => l.steps.filter((q) => q.code).map((q) => q.solution);
const stubOk = (l, solution) => {
  const code = l.setup().components.find((k) => k.type === 'uno').props.code;
  assert.notEqual(code, solution, 'başlangıç kodu çözümle aynı');
  assert.match(code, /TODO/, 'başlangıç kodunda TODO yok');
};

lessonTest('l21-mikser', 'boş tablo yatırmaz, kırpan kod isteği bozar, kaydıran kod korur; airmode ölçümleri tutar', (l) => {
  const [bos, tablo, doy, kay, dip] = yap(l);
  const [k1, k2] = kodlar(l);
  stubOk(l, k1);
  assert.notEqual(k1, k2);
  const a = devre(l);
  assert.ok(bos.check(a) && !tablo.check(a) && !doy.check(a) && !kay.check(a), 'başlangıç kodu ilk adımın sorununu göstermeli');
  const P = { Yatış: 70, Yunuslama: 65, Sapma: 40 };
  assert.ok(!tablo.check(devre(l, null, P)), 'boş tablo ilk kod görevini geçmemeli');
  assert.ok(tablo.check(devre(l, k1, P)) && !bos.check(devre(l, k1)), 'dolu tablo');
  assert.ok(!tablo.check(devre(l, k1.replace('{-1, -1, 1}', '{-1, -1, -1}'), P)), 'tek ters işaret yakalanmalı');
  const S = { Gaz: 100, Yatış: 100 };
  const b = devre(l, k1, S);
  assert.ok(doy.check(b) && !kay.check(b), 'kırpan kod farkı yarıya indirmeli');
  const c = devre(l, k2, S);
  assert.ok(kay.check(c) && !doy.check(c), 'kaydıran kod farkı korumalı');
  assert.ok(!dip.check(devre(l, k1, { Gaz: 8, Yatış: 100 })) && dip.check(devre(l, k2, { Gaz: 8, Yatış: 100 })), 'düşük gaz');
  // ipucundaki iki satır da aynı işi görür
  const ip = edit(k1, [['  float taban = gaz;\n', '  float taban = gaz;\n  if (taban + enCok > TAM) taban = TAM - enCok;\n  if (taban + enAz < BOSTA) taban = BOSTA - enAz;\n']]);
  assert.ok(kay.check(devre(l, ip, S)) && dip.check(devre(l, ip, { Gaz: 8, Yatış: 100 })), 'ipucu çözümü');
  for (const [gaz, w] of Object.entries(OLC21.mikser.airmode)) {
    for (const [acik, want] of [[true, w.acik], [false, w.kapali]]) {
      const body = new DroneBody(PRESETS.fs5, { noise: 1, seed: 5, wind: [0, 0, 0], gust: 0 });
      const fc = new FlightController(PRESETS.fs5, { gps: true });
      stepFlight(body, fc, 0.1);
      fc.takeoff(20);
      stepFlight(body, fc, 20);
      fc.airmode = acik;
      fc.setMode('acro');
      let aci = 0;
      let t = 0;
      for (; Math.abs(aci) < 90 && t < 1; t += 0.002) {
        fc.setRC({ thr: Number(gaz), roll: 1, pitch: 0, yaw: 0 });
        stepFlight(body, fc, 0.002);
        aci += (body.w[0] * 0.002 * 180) / Math.PI;
      }
      near(t, want, 0.006, `airmode ${acik}, gaz ${gaz}: 90° süresi`);
    }
  }
});

/** Seri ekrandaki son hata özeti: { ivme, jiro, tumler } */
const ozet = (x) => {
  const uno = x.circuit.components.find((k) => k.type === 'uno');
  const s = x.sim.states.get(uno.id).serial.map(String).filter((q) => q.startsWith('RMS')).at(-1);
  const m = s.match(/ivme=([\d.]+) jiro=([\d.]+) tumler=([\d.]+)/);
  return { ivme: Number(m[1]), jiro: Number(m[2]), tumler: Number(m[3]) };
};

lessonTest('l21-fuzyon', 'jiroskop kayar, filtre düzeltir, büyük ALFA kaymayı bırakır, kestirim onu da siler', (l) => {
  const [kayma, filtre, buyuk, kest] = yap(l);
  const [k1, k2] = kodlar(l);
  stubOk(l, k1);
  const olcum = l.steps.find((q) => q.kind === 'measure');
  const a = devre(l, null, {}, 9);
  assert.ok(kayma.check(a) && !filtre.check(a) && !kest.check(a), 'başlangıç kodu kaymayı göstermeli');
  near(olcum.answer(a), 3.5, 0.1, 'ivmeölçer hatası');
  const alfa = (code, v) => edit(code, [['ALFA = 0.98', `ALFA = ${v}`]]);
  const w = OLC21.fuzyon;
  const olc = (code) => devre(l, code, {}, 30.4);
  const b = olc(k1);
  assert.ok(filtre.check(b) && !kayma.check(b) && !buyuk.check(b) && !kest.check(b), 'çözüm 1');
  near(ozet(b).ivme, w.ivme, 0.02, 'ivme');
  near(ozet(b).jiro, w.jiro, 0.1, 'jiro');
  near(ozet(b).tumler, w.alfa[0.98], 0.02, 'α 0,98');
  for (const v of [0.9, 0.95, 0.96, 0.99, 0.995]) {
    const c = olc(alfa(k1, v));
    near(ozet(c).tumler, w.alfa[v], 0.02, `α ${v}`);
    assert.ok(!kest.check(c), `α ${v} tek başına son görevi geçmemeli`);
    assert.equal(buyuk.check(c), v === 0.995, `α ${v}`);
  }
  const satir = 'aci = ALFA * (aci + jiroHiz * dt) + (1 - ALFA) * ivmeAci;';
  const ort = olc(edit(k1, [[satir, 'aci = ALFA * aci + (1 - ALFA) * ivmeAci;']]));
  near(ozet(ort).tumler, w.ort, 0.03, 'jiroskopsuz ortalama');
  assert.ok(!filtre.check(ort));
  const c = olc(k2);
  assert.ok(kest.check(c), 'çözüm 2');
  near(ozet(c).tumler, w.kest, 0.02, 'kestirimli filtre');
  assert.ok(!kest.check(devre(l, edit(k1, [['SAPMA = 1.5', 'SAPMA = 0']]), {}, 10.4)), 'sapmayı sıfırlamak sayılmaz');
});
