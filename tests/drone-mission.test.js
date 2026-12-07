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
