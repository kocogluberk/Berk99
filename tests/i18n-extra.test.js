import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage ??= { getItem() {}, setItem() {} };
globalThis.document ??= { documentElement: {}, body: { childNodes: [], nodeType: 1, tagName: 'BODY', closest: () => null, hasAttribute: () => false } };
globalThis.MutationObserver ??= class { observe() {} disconnect() {} };

const i18n = await import('../src/i18n.js');
const { TPL_EN } = await import('../src/i18n-extra.js');
i18n.setLang('en');
await i18n.ready();

test('sayı + kelime ve kalıplı hesap satırları çevrilir', () => {
  assert.equal(i18n.t('17 bölüm'), '17 chapters');
  assert.equal(i18n.t('3 parça ·'), '3 parts ·');
  assert.equal(i18n.t('32 bölüm · 199 ders'), '32 chapters · 199 lessons');
  const multi = i18n.t('Gerçek akım = (5 − 1.9) / 220 Ω = 14,1 mA\nDirençteki güç = 43,7 mW → 0.125 W direnç yeterli');
  assert.match(multi, /^Actual current = \(5 − 1\.9\) \/ 220 Ω = 14,1 mA\nPower in the resistor = 43,7 mW/);
});

test('Araçlar hesaplayıcılarının başlığı, alanları ve sonuç satırları çevrilir', async () => {
  const { CALCS } = await import('../src/ui/calculators.js');
  const out = [];
  for (const c of CALCS) {
    const html = c.run(Object.fromEntries(c.fields.map((f) => [f.k, f.def]))).html.replace(/<svg[\s\S]*?<\/svg>/g, '');
    const lines = [c.title, c.hint || '', ...c.fields.map((f) => f.label), ...html.split(/<[^>]*>/)].map((s) => s.trim());
    for (const s of lines) if (/[a-zçğıöşü]{3}/i.test(s) && i18n.t(s) === s) out.push(`${c.id}: ${s}`);
  }
  assert.deepEqual(out, []);
});

test('kalıp tablosunda iki taraftaki # sayısı eşit', () => {
  for (const [k, v] of Object.entries(TPL_EN)) assert.equal((k.match(/#/g) || []).length, (v.match(/#/g) || []).length, k);
});

test('cihaz ve el kitabı özetlerinin İngilizcesi var', async () => {
  const D = await import('../src/devices/catalog.js');
  const list = Object.values(D).find(Array.isArray);
  for (const d of list) for (const s of [d.name, d.summary]) assert.notEqual(i18n.t(s), s, s);
});

test('yalın sayılar değişmez; ders listesindeki alt başlık ve parça etiketleri İngilizceye çevrilir', async () => {
  for (const n of ['1', '2', '5', '10']) assert.equal(i18n.t(n), n);
  assert.equal(i18n.t('±%1'), '±1%');
  assert.equal(i18n.t('%5'), '5%');
  const { LESSONS } = await import('../src/lessons/index.js');
  const tr = /[çğışöüÇĞİŞÖÜ]|\b(ve|ile|pil|kaynak|bobin|diyot|anahtar|direnci?|trafo|buton|ampermetre|voltmetre|multimetre|sigorta|besleme)\b/i;
  const out = [];
  for (const l of LESSONS) for (const s of [l.tagline, ...(l.parts || []).slice(0, 3)]) if (s && tr.test(s) && i18n.t(s) === s) out.push(`${l.id}: ${s}`);
  assert.deepEqual(out, []);
});

test('bütün proje, uçuş görevi ve robot pistlerinin adı ve açıklaması çevrili', async () => {
  const { PROJECTS, META } = await import('../src/projects.js');
  const { MISSIONS, MISSION_API } = await import('../src/drone/mission.js');
  const { TRACKS } = await import('../src/robot/world.js');
  const same = new Set(['Blink', 'Pico Blink', 'Pico servo', 'Pi LED (RPi.GPIO)']); // iki dilde aynı
  const out = [];
  const need = (where, s) => s && /[a-zçğıöşü]/i.test(s) && !same.has(s) && i18n.t(s) === s && out.push(`${where}: ${s}`);
  for (const p of PROJECTS) for (const s of [p.name, META[p.name]?.desc || p.desc]) need('proje', s);
  for (const [k, m] of Object.entries(MISSIONS)) for (const s of [m.name, m.desc]) need(k, s);
  for (const r of MISSION_API) need(r[0], r[2]);
  for (const [k, t] of Object.entries(TRACKS)) for (const s of [t.name, t.goalText]) need(k, s);
  assert.deepEqual(out, []);
});

test('yeni uçuş görevlerinin sonuç satırları çevrilir', () => {
  assert.equal(i18n.t('48 kare: alanın %100’ü görüldü, %97’si en az üç karede; eve inilmedi'), '48 photos: 100% of the area seen, 97% in at least three photos; did not land at home');
  assert.equal(i18n.t('7/7 teslimat, yol 126 m (en kısa tur 109 m)'), '7/7 deliveries, 126 m flown (shortest tour 109 m)');
  assert.equal(i18n.t('Kanyon geçildi: duvara en yakın 1,2 m, piste 0,3 m'), 'Canyon passed: closest to the wall 1,2 m, 0,3 m from the pad');
});

test('İngilizce arayüzde proje ve cihaz araması İngilizce adla da bulur', async () => {
  const { PROJECTS, filterProjects } = await import('../src/projects.js');
  const { DEVICES, filterDevices } = await import('../src/devices/catalog.js');
  const { EXTRA_EN } = await import('../src/i18n-extra.js');
  const en = (s) => EXTRA_EN[s] ?? s;
  assert.equal(filterProjects(PROJECTS, { q: 'pen robot' }).length, 0);
  assert.ok(filterProjects(PROJECTS, { q: 'pen robot', tr: en }).some((p) => p.name.startsWith('Kalemli robot')));
  assert.ok(filterProjects(PROJECTS, { q: 'kalemli', tr: en }).length, 'Türkçe ad da çalışır');
  i18n.setLang?.('en');
  const d = DEVICES[0];
  const ad = i18n.t(d.name);
  assert.notEqual(ad, d.name);
  assert.ok(filterDevices(DEVICES, { q: ad, tr: i18n.t }).includes(d));
});
