// Bütün parça modelleri tarayıcısız kurulur: çökme yok, sınırlar sonlu, ağ (çizim çağrısı) ve üçgen sayıları
// kayıtlı başlangıç çizgisinin yakınında. Bir değişiklik sayıları bilerek değiştiriyorsa çizgi yenilenir:
//   UPDATE_BASELINE=1 node --test tests/models-build.test.js
import './helpers/canvas-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const { Circuit } = await import('../src/circuit.js');
const { buildModel, modelBounds } = await import('../src/models/index.js');
const { allParts, localTerminals } = await import('../src/parts/index.js');

const FILE = new URL('./fixtures/models-baseline.json', import.meta.url);

function build(type) {
  const c = new Circuit();
  const comp = c.addComponent(type, {}, { x: 0, z: 0 }, 0);
  return { comp, group: buildModel(comp) };
}

function measure(group) {
  let meshes = 0;
  let tris = 0;
  const mats = new Set();
  group.traverse((o) => {
    if (!o.isMesh) return;
    meshes++;
    const geo = o.geometry;
    tris += ((geo.index ? geo.index.count : geo.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1);
    for (const m of [].concat(o.material)) mats.add(m);
  });
  return { meshes, tris: Math.round(tris), mats };
}

/**
 * Sıkı malzeme denetimi: her yüzey bir yüzey sınıfı taşır (mikro doku + doğru yansıma). İzinli ışıksız yüzeyler
 * yalnız efekt katmanlarıdır: derinliğe yazmayan saydam katman (ışıma, ışın, duman, ses halkası) ve kendi ışıyan
 * gösterge dokusu (map + toneMapped: false). Yarım metal (0,15–0,85) yasak: yüzey ya metaldir ya değildir.
 */
function auditMaterial(m) {
  if (!m?.isMaterial) return null;
  if (m.isSurfMaterial) {
    if (!m.surf?.cls) return 'yüzey sınıfı yok';
    if (m.metalness > 0.15 && m.metalness < 0.85) return `yarım metal (${m.metalness})`;
    return null;
  }
  if (m.isMeshBasicMaterial) {
    if (m.transparent && !m.depthWrite) return null;
    if (m.map && m.toneMapped === false) return null;
    return 'ışıksız yüzey (efekt katmanı değil)';
  }
  return `sınıfsız malzeme (${m.type})`;
}
const audit = [];

const types = allParts().map((p) => p.type);
const now = {};
const failures = [];
for (const type of types) {
  try {
    const { group } = build(type);
    const m = measure(group);
    now[type] = [m.meshes, m.tris];
    const b = modelBounds(group);
    const finite = [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite);
    if (!finite && m.meshes > 0 && type !== 'junction') failures.push(`${type}: sınırlar sonsuz`);
    for (const mat of m.mats) {
      const why = auditMaterial(mat);
      if (why) audit.push(`${type}: ${why}`);
      if (!mat?.isMaterial) failures.push(`${type}: malzeme değil`);
      else if (mat.color && ![mat.color.r, mat.color.g, mat.color.b].every(Number.isFinite)) failures.push(`${type}: renk sayı değil`);
    }
  } catch (e) {
    failures.push(`${type}: ${e.message}`);
  }
}

if (process.env.UPDATE_BASELINE) writeFileSync(FILE, JSON.stringify(now, null, 0).replace(/\],/g, '],\n') + '\n');

test('bütün parçalar tarayıcısız kurulur', () => {
  assert.ok(types.length >= 189, `parça sayısı ${types.length}`);
  assert.deepEqual(failures, []);
  for (const t of types) assert.ok(now[t][0] >= 1, `${t}: ağ yok`);
});

test('her parçanın her yüzeyi bir yüzey sınıfı taşır; ışıksız ya da yarım metal yüzey yok', () => {
  assert.deepEqual(audit, []);
});

test('ağ ve üçgen sayıları başlangıç çizgisini aşmaz', () => {
  assert.ok(existsSync(FILE), 'başlangıç çizgisi yok: UPDATE_BASELINE=1 ile üret');
  const base = JSON.parse(readFileSync(FILE, 'utf8'));
  const sum = (o, i) => Object.values(o).reduce((s, v) => s + v[i], 0);
  const common = types.filter((t) => base[t]);
  const pick = (o) => Object.fromEntries(common.map((t) => [t, o[t]]));
  const [m0, t0] = [sum(pick(base), 0), sum(pick(base), 1)];
  const [m1, t1] = [sum(pick(now), 0), sum(pick(now), 1)];
  // ağ sayısı = çizim çağrısı: telefonda kare süresini doğrudan belirler
  assert.ok(m1 <= m0 * 1.05, `ağ sayısı ${m0} → ${m1} (en çok +%5)`);
  assert.ok(t1 <= t0 * 1.1, `üçgen sayısı ${t0} → ${t1} (en çok +%10)`);
  const worse = common.filter((t) => now[t][0] > Math.max(base[t][0] + 4, base[t][0] * 1.5)).map((t) => `${t}: ${base[t][0]} → ${now[t][0]} ağ`);
  assert.deepEqual(worse, [], 'tek parçada çizim çağrısı patlaması');
  const fat = common.filter((t) => now[t][1] > Math.max(base[t][1] + 600, base[t][1] * 2)).map((t) => `${t}: ${base[t][1]} → ${now[t][1]} üçgen`);
  assert.deepEqual(fat, [], 'tek parçada üçgen patlaması');
});

test('breadboard delikleri: tek çoğaltılmış ağ, örnek sırası = uç sırası (tıklama algısı buna bağlı)', () => {
  const { comp, group } = build('breadboard');
  const holes = [];
  group.traverse((o) => o.name === 'holes' && holes.push(o));
  assert.equal(holes.length, 1);
  assert.ok(holes[0].isInstancedMesh);
  assert.equal(holes[0].count, localTerminals(comp).length);
  assert.equal(group.userData.holes, holes[0]);
});
