import { yuzde, yuzdede } from '../src/drone/ek.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MissionRun, MISSIONS, MISSION_API } from '../src/drone/mission.js';
import { PRESETS } from '../src/drone/catalog.js';

const finish = (r, max = 400) => {
  while (!r.result && r.t < max) r.step(0.1);
  return r.result;
};

test('drone görevi: her haritanın örnek kodu 5" drone ile başarılı', () => {
  for (const id of Object.keys(MISSIONS)) {
    const r = new MissionRun(PRESETS.fs5, id, MISSIONS[id].code);
    const res = finish(r);
    assert.ok(res.ok, `${id}: ${res.text}`);
    assert.ok(res.score > 40 && res.stars >= 1, id);
  }
});

test('drone görevi: halka parkuru sırayı sayar, F450 ile de biter', () => {
  const r = new MissionRun(PRESETS.f450, 'halka', MISSIONS.halka.code);
  const res = finish(r);
  assert.deepEqual(r.rings.slice(0, 4), [1, 2, 3, 4]);
  assert.ok(res.ok, res.text);
  assert.equal(r.notes.length, 0, 'F450 tasarımında GPS zaten var');
  assert.ok(new MissionRun(PRESETS.fs5, 'halka', '').notes.some((n) => /GPS/.test(n)));
});

test('drone görevi: İngilizce adlar, Serial ve okuma fonksiyonları', () => {
  const code = `void setup() {
  Serial.begin(9600);
  takeoff(4);
  Serial.print("h=");
  Serial.println(altitude());
  goTo(5, 5, 4);
  Serial.println(posX());
  Serial.println(battery());
  land();
}
void loop() {}`;
  const r = new MissionRun(PRESETS.fs5, 'kare', code);
  finish(r);
  const out = r.serial.map((s) => s.text);
  const h = Number(out[0].slice(2));
  assert.ok(Math.abs(h - 4) < 0.4, out[0]);
  assert.ok(Math.abs(Number(out[1]) - 5) < 0.6, out[1]);
  assert.ok(Number(out[2]) > 80 && Number(out[2]) <= 100);
  assert.ok(!r.fc.armed && !r.body.crashed);
});

test('drone görevi: yük bırakınca kütle azalır', () => {
  const r = new MissionRun(PRESETS.fs5, 'teslimat', MISSIONS.teslimat.code);
  const m0 = r.body.mass;
  assert.ok(r.body.extraMass > 0.05);
  finish(r);
  assert.equal(r.drops.length, 1);
  assert.ok(r.body.mass < m0 - 0.05);
});

test('drone görevi: kod hataları satırıyla bildirilir', () => {
  const syn = new MissionRun(PRESETS.fs5, 'kare', 'void setup() { kalkis(3) }\nvoid loop() {}');
  assert.ok(syn.error && syn.result == null);
  const rt = new MissionRun(PRESETS.fs5, 'kare', 'void setup() {\n  git(3, 3, 3);\n}\nvoid loop() {}');
  const res = finish(rt, 20);
  assert.match(rt.error.message, /kalkis/);
  assert.equal(rt.error.line, 2);
  assert.equal(res.ok, false);
});

test('drone görevi: süre sınırı ve API listesi', () => {
  const r = new MissionRun(PRESETS.fs5, 'kare', 'void setup() { kalkis(2); }\nvoid loop() { bekle(1000); }', { limit: 12 });
  const res = finish(r);
  assert.equal(res.ok, false);
  assert.match(res.text, /Süre doldu/);
  assert.ok(MISSION_API.length >= 15);
});

test('görev skor tablosu: puana göre sıralı, eşitlikte kısa süre önde, en çok 10 kayıt', async () => {
  const { rankScore } = await import('../src/drone/mission.js');
  let list = [];
  for (let i = 0; i < 12; i++) list = rankScore(list, { score: 50 + i, t: 30, date: i }).list;
  assert.equal(list.length, 10);
  assert.equal(list[0].score, 61);
  assert.equal(list.at(-1).score, 52);
  const e = { score: 61, t: 20, date: 99 };
  const r = rankScore(list, e);
  assert.equal(r.rank, 1, 'aynı puanda daha kısa süre önde');
  assert.equal(rankScore(r.list, { score: 10, t: 5, date: 100 }).rank, 0, 'tabloya giremeyen 0');
  assert.equal(rankScore(undefined, { score: 1, t: 1, date: 1 }).rank, 1);
});

test('drone görevi: ön ToF sensörü engeli görür, orman geçidi örnek kodu başarılı', async () => {
  const { DroneBody } = await import('../src/drone/dynamics.js');
  const b = new DroneBody(PRESETS.fs5, { noise: 0 });
  b.pos = [0, 3, 0];
  b.obstacles = [{ type: 'tree', x: 3, z: 0, h: 7, r: 1.5, trunk: 2.45 }];
  const d = b.rayFront(4);
  assert.ok(d > 1 && d < 2.2, `ağaç önde: ${d}`);
  assert.equal(b.rayFront(4, Math.PI / 2), 4, 'yana bakınca boş');
  b.obstacles = [{ type: 'box', x: 0, z: -3, w: 2, d: 2, h: 5 }];
  assert.ok(Math.abs(b.rayFront(4, Math.PI / 2) - 1.7) < 0.05, 'kuzeye (sola) bakan ışın kutuyu görür');
  const r = new MissionRun(PRESETS.f450, 'orman', MISSIONS.orman.code);
  const res = finish(r);
  assert.ok(res.ok, res.text);
  assert.ok(r.notes.some((n) => /ToF/.test(n)), 'ToF tasarıma eklendi');
  const cheat = new MissionRun(PRESETS.fs5, 'orman', 'void setup(){ kalkis(9); git(0,32,9); in(); } void loop(){}');
  const c = finish(cheat);
  assert.ok(!c.ok && /Taçların/.test(c.text), c.text);
});

test('drone görevi: araç takibi — yonel() beklemez, örnek kod aracın üstünde kalır, hover eden drone kalır', () => {
  const M = MISSIONS.takip;
  // araç elips üstünde ~2 m/s, 60 s'de durur
  const a = M.mover(10);
  const b = M.mover(10.1);
  const v = Math.hypot(b.X - a.X, b.Y - a.Y) / 0.1;
  assert.ok(v > 1.2 && v < 2.6, `araç hızı ${v.toFixed(2)} m/s`);
  assert.deepEqual(M.mover(70), { ...M.mover(60), vx: 0, vy: 0 });
  const r = new MissionRun({ ...PRESETS.f450 }, 'takip', M.code);
  const res = finish(r);
  assert.ok(res.ok && res.stars >= 2, res.text);
  // aracın merkezinde bekleyen drone takip etmiş sayılmaz
  const lazy = `void setup(){ kalkis(5); git(0, 15, 5); bekle(50000); eveDon(); } void loop(){}`;
  const r2 = finish(new MissionRun({ ...PRESETS.f450 }, 'takip', lazy));
  assert.ok(!r2.ok, r2.text);
  assert.match(r2.text, /%\d+ \(en az %60\)/);
  // İngilizce adlar
  const en = `void setup(){ takeoff(4); float x = targetX(); steerTo(x, targetY(), 4); wait(200); land(); } void loop(){}`;
  const r3 = new MissionRun({ ...PRESETS.f450 }, 'takip', en);
  finish(r3);
  assert.equal(r3.error, null);
});

test('drone görevi: pil bütçeli devriye — yıpranmış pil, örnek kod zamanında döner, hesapsız kod pilde kalır', () => {
  const naive = `float px[] = {14, 22, 12, -2, -14, -22, -18, -6}; float py[] = {4, 14, 24, 28, 20, 8, -6, -12};
void setup(){ hizAyarla(5); kalkis(10); for (int i = 0; i < 8; i++) git(px[i], py[i], 10); eveDon(); } void loop(){}`;
  for (const id of ['fs5', 'f450']) {
    const r = new MissionRun({ ...PRESETS[id] }, 'devriye', MISSIONS.devriye.code);
    assert.match(r.notes.join(' '), /Yıpranmış pil/);
    const res = finish(r);
    assert.ok(res.ok && r.visited.size >= 4 && r.visited.size < 8, `${id}: ${res.text}`);
    assert.ok(r.serial.some((l) => /eve dönüyorum/.test(l.text)));
    const bad = finish(new MissionRun({ ...PRESETS[id] }, 'devriye', naive));
    assert.ok(!bad.ok, `${id} hesapsız: ${bad.text}`);
  }
});

test('drone görevi: hareketli araca iniş — güverte zemin olur, örnek kod işarete iner, yüksekten bırakmak çarpar', () => {
  const M = MISSIONS.platform;
  for (const id of ['fs5', 'hex']) {
    const r = new MissionRun({ ...PRESETS[id] }, 'platform', M.code);
    const res = finish(r);
    assert.ok(res.ok && res.stars === 3, `${id}: ${res.text}`);
    assert.ok(r.body.onPlatform && Math.abs(r.body.pos[1] - M.deck.top) < 0.01);
    // indikten sonra araçla birlikte gider
    const v = Math.hypot(r.body.vel[0], r.body.vel[2]);
    assert.ok(Math.abs(v - Math.hypot(M.mover(r.t).vx, M.mover(r.t).vy)) < 0.2, `hız ${v}`);
  }
  // aracın başladığı yere inmek: araç gitmiş olur
  const naive = `void setup(){ kalkis(4); git(0, 5, 4); in(); } void loop(){}`;
  const r2 = finish(new MissionRun({ ...PRESETS.fs5 }, 'platform', naive));
  assert.ok(!r2.ok, r2.text);
  // 3 m'den motor kapatmak: düşer
  const drop = `void setup(){ kalkis(3); motorKapat(); } void loop(){}`;
  const r3 = finish(new MissionRun({ ...PRESETS.fs5 }, 'platform', drop));
  assert.ok(!r3.ok && /Kaza/.test(r3.text), r3.text);
});

test('drone görevi: arama-kurtarma — kazazede tohuma göre değişir, örnek tarama bulur, yanlış işaret geçmez', () => {
  const M = MISSIONS.arama;
  const pos = new Set();
  for (const seed of [1, 2, 3]) {
    const r = new MissionRun({ ...PRESETS.fs5 }, 'arama', M.code, { victimSeed: seed });
    const v = r.victim;
    assert.ok(v.X > M.search.x0 && v.X < M.search.x1 && v.Y > M.search.y0 && v.Y < M.search.y1);
    pos.add(`${v.X.toFixed(1)},${v.Y.toFixed(1)}`);
    const res = finish(r);
    assert.ok(res.ok && res.stars >= 2, `tohum ${seed}: ${res.text}`);
  }
  assert.equal(pos.size, 3, 'konumlar farklı olmalı');
  const wrong = `void setup(){ kalkis(10); git(0, 20, 10); isaretle(); eveDon(); } void loop(){}`;
  const r2 = finish(new MissionRun({ ...PRESETS.fs5 }, 'arama', wrong, { victimSeed: 2 }));
  assert.ok(!r2.ok, r2.text);
});

test('drone görevi: askılı yük — ip gerilince yükü taşır, sarkaç periyodu √(L/g) ile uyumlu, havadan bırakan kod geçmez', async () => {
  const { DroneBody } = await import('../src/drone/dynamics.js');
  // sabit tutulan gövdede (pos ve hız sıfırlanır) serbest sarkaç: T = 2π√(L/g)
  const b = new DroneBody({ ...PRESETS.fs5 }, { noise: 0 });
  b.pos = [0, 10, 0];
  const S = b.attachSling(3, 0.15);
  S.p = [3 * Math.sin(0.15), 10 - 3 * Math.cos(0.15), 0];
  S.v = [0, 0, 0];
  S.onGround = false;
  const cross = [];
  let prev = S.p[0];
  for (let i = 0; i < 20000; i++) {
    b.vel = [0, 0, 0];
    b._slingStep(0.0005, [0, 0, 0]);
    if (prev > 0 && S.p[0] <= 0) cross.push(i * 0.0005);
    prev = S.p[0];
  }
  const T = cross[1] - cross[0];
  const T0 = 2 * Math.PI * Math.sqrt(3 / 9.81);
  assert.ok(Math.abs(T - T0) / T0 < 0.03, `periyot ${T.toFixed(2)} s, beklenen ${T0.toFixed(2)} s`);
  assert.ok(Math.abs(S.tension - 0.15 * 9.81) < 0.6, `gerilme ${S.tension}`);
  // örnek kod: paket alanda, yerde bırakılır, yumuşak değer
  const r = finish(new MissionRun({ ...PRESETS.f450 }, 'aski', MISSIONS.aski.code));
  assert.ok(r.ok && r.stars === 3, r.text);
  // havadan bırakan, hızlı uçan kod
  const rough = `void setup(){ hizAyarla(8); kalkis(6); git(14, 12, 6); yukBirak(); eveDon(); } void loop(){}`;
  const r2 = finish(new MissionRun({ ...PRESETS.fs5 }, 'aski', rough));
  assert.ok(!r2.ok || r2.stars < 2, r2.text);
});

test('drone görevi: yasak bölgeler — BFS örnek kodu bölgelere girmeden hedefe iner, düz uçuş bölgeye girer', () => {
  const r = new MissionRun({ ...PRESETS.fs5 }, 'yasak', MISSIONS.yasak.code);
  const res = finish(r);
  assert.ok(res.ok && res.stars === 3, res.text);
  assert.ok(!r.zoneT, 'bölgeye girilmemeli');
  assert.ok(r.serial.some((l) => /Ara nokta/.test(l.text)), 'ara noktalar yazılmalı');
  const api = new MissionRun({ ...PRESETS.fs5 }, 'yasak', 'void setup(){ Serial.begin(9600); Serial.println(bolgeSayisi()); Serial.println(yasakMi(8, 4, 0)); Serial.println(yasakMi(0, 0, 1.5)); Serial.println(bolgeX2(1)); } void loop(){}');
  for (let k = 0; k < 20; k++) api.step(0.1);
  assert.deepEqual(api.serial.map((l) => l.text.trim()), ['3', '1', '0', '30.00']); // bolgeX2 ondalıklı: Arduino gibi iki basamak
  const straight = finish(new MissionRun({ ...PRESETS.fs5 }, 'yasak', 'void setup(){ kalkis(10); git(26, 24, 10); in(); } void loop(){}'));
  assert.ok(!straight.ok && /Yasak bölgeye girildi: Hastane/.test(straight.text), straight.text);
});

test('drone görevi: boru hattı — kamera API’si ve örnek kod hattı %90+ izleyip eve iner', async () => {
  const { nearestOnPath } = await import('../src/drone/mission.js');
  const n = nearestOnPath([[0, 0], [10, 0], [10, 10]], 4, 2);
  assert.ok(Math.abs(n.d - 2) < 1e-9 && n.qx === 4 && n.qy === 0 && Math.abs(n.s - 4) < 1e-9 && n.total === 20);
  assert.ok(Math.abs(nearestOnPath([[0, 0], [10, 0], [10, 10]], 12, 5).dir - Math.PI / 2) < 1e-9);
  const r = new MissionRun({ ...PRESETS.fs5 }, 'hat', MISSIONS.hat.code);
  const res = finish(r);
  assert.ok(res.ok && res.stars === 3, res.text);
  assert.ok(r.pipeT.cells.size >= 52 && Math.sqrt(r.pipeT.sq / r.pipeT.n) < 0.9, res.text);
  const lazy = finish(new MissionRun({ ...PRESETS.fs5 }, 'hat', 'void setup(){ kalkis(8); git(0, 6, 8); git(-18, 20, 8); eveDon(); } void loop(){}'));
  assert.ok(!lazy.ok && /izlendi \(en az %90\)/.test(lazy.text), lazy.text);
});

test('hizVer: ileri/sağ/yukarı hız ve dönüş komutu yeni komuta dek sürer', () => {
  const r = new MissionRun(PRESETS.fs5, 'kare', `void setup() {
  kalkis(4);
  hizVer(2, 0, 0, 0);
  bekle(4000);
  Serial.println(konumX());
  Serial.println(hiz());
  float y0 = konumY();
  hizVer(0, 1, 0.5, 0);
  bekle(4000);
  Serial.println(konumY() - y0);
  Serial.println(irtifa());
  hizVer(0, 0, 0, 30);
  bekle(3000);
  Serial.println(yon());
  in();
}
void loop() {}`);
  finish(r, 90);
  const [x, v, y, h, yaw] = r.serial.map((s) => Number(s.text));
  assert.ok(x > 5 && x < 9, `4 s × 2 m/s: ${x}`);
  assert.ok(Math.abs(v - 2) < 0.4, `hız ${v}`);
  assert.ok(y < -2 && y > -4.6, `doğuya bakarken sağ = güney: ${y}`);
  assert.ok(h > 5 && h < 6.8, `yükseklik ${h}`);
  assert.ok(Math.abs(((yaw + 540) % 360) - 180 + 85) < 20, `sağa ~90°: ${yaw}`); // 3 s × 30°/s, rampa payı
});

test('yeni görevler: donanımı olmayan görevde komut anlaşılır hata verir, kanyonda GPS yoktur', () => {
  const run = (id, body) => {
    const r = new MissionRun(PRESETS.fs5, id, `void setup() { kalkis(2.5); ${body} }\nvoid loop() {}`);
    finish(r, 60);
    return JSON.stringify([r.error, r.result?.text, r.serial]);
  };
  assert.match(run('kare', 'pompa(1);'), /bu görevde bu donanım yok/);
  assert.match(run('kare', 'teslimEt();'), /bu görevde bu donanım yok/);
  assert.match(run('kanyon', 'git(5, 0, 2);'), /GPS sinyali yok/);
});

test('dağıtım: listedeki sıra en kısa turdan çok daha uzundur ve daha az puan alır', async () => {
  const { shortestTour } = await import('../src/drone/missions2.js');
  const M = MISSIONS.dagitim;
  const S = [[0, 0], ...M.stops, [0, 0]];
  const listed = S.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - S[i][0], p[1] - S[i][1]), 0);
  assert.ok(listed > shortestTour() * 1.6, `${listed.toFixed(0)} m / ${shortestTour().toFixed(0)} m`);
  const r = new MissionRun(PRESETS.fs5, 'dagitim', `void setup() { hizAyarla(4); kalkis(3);
  for (int i = 0; i < durakSayisi(); i++) { git(durakX(i), durakY(i), 3); bekle(1200); teslimEt(); }
  eveDon(); }
void loop() {}`);
  const res = finish(r, 300);
  const best = finish(new MissionRun(PRESETS.fs5, 'dagitim', M.code), 300);
  assert.ok(res.score < best.score - 10, `${res.score} / ${best.score}`);
});

test('kare: başladığın yere inmeyen kod geçmez; örnek kod geçer', () => {
  const kod = MISSIONS.kare.code;
  const tam = new MissionRun(PRESETS.fs5, 'kare', kod);
  while (!tam.result && tam.t < 120) tam.step(0.1);
  assert.ok(tam.result.ok, tam.result.text);
  const eksik = new MissionRun(PRESETS.fs5, 'kare', kod.replace('i < 4', 'i < 3'));
  while (!eksik.result && eksik.t < 120) eksik.step(0.1);
  assert.equal(eksik.result.ok, false);
  assert.match(eksik.result.text, /başladığın yere inilmedi/);
});

test('sonuç metninde yüzde eki okunuşa uyar', () => {
  assert.deepEqual([86, 3, 100, 10, 30, 97, 51, 0, 20, 40].map(yuzde), ['%86’sı', '%3’ü', '%100’ü', '%10’u', '%30’u', '%97’si', '%51’i', '%0’ı', '%20’si', '%40’ı']);
  assert.deepEqual([64, 85, 100, 40, 9].map(yuzdede), ['%64’ünde', '%85’inde', '%100’ünde', '%40’ında', '%9’unda']);
});
