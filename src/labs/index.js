// Laboratuvar föyleri: her proje ve her ders için. İçerik ayrı dosyalarda, föy açılınca yüklenir.
//
//   prj-<parti>.js:  export default { 'Proje adı': LAB, … }
//   les-<parti>.js:  export default { 'ders-kimliği': { lab: LAB, uses: ['nerede kullanılır…'], extend: ['daha ileri…'] }, … }
//
// LAB = {
//   aim: 'amaç',
//   safety?: ['güvenlik notu'],
//   theory: ['kuram maddesi'],
//   design?: [['Büyüklük', 'Değer', 'Nasıl seçildi'], [...]],
//   procedure: ['adım'],                                     // başına numara yazılmaz
//   expected: [['Ölçüm', 'Kuram', 'Simülasyon'], [...]],     // sayılar koddan; simülasyon sütunu testte denetlenir
//   errors: ['sık yapılan hata ve belirtisi'],
//   questions: ['rapor sorusu'], answers: ['kısa cevap'],    // aynı sırada, aynı sayıda
//   extend: ['projeyi geliştirme fikri'],
// }
// Üniversite projelerinin föyü META[ad].report içindedir; prj-u.js onlara errors/answers/extend ekler.
import { META, PROJECTS } from '../projects.js';
import { LESSONS } from '../lessons/index.js';
import { PROJECTS as SMPS } from '../presets-smps.js';
import { PROJECTS as DRONE2 } from '../presets-drone2.js';

const G = {
  a: ['Temel', 'Breadboard', 'Arduino', 'Raspberry Pi'],
  b: ['Entegreler', 'Modüller', 'Ölçüm', 'Modüller 2'],
  c: ['IoT ve güç', 'Telefon sensörleri', 'Mini projeler', 'Güç elektroniği', 'Lehim atölyesi'],
  d: ['Analog devreler', 'Arduino oyun ve otomasyon', 'ESP32 ve Pico', 'Yeni parçalarla'],
  e: ['Robotlar', 'Drone'],
};
const L = { a: [1, 2, 3, 4, 5, 6], b: [7, 8, 9, 10, 11, 12, 13], c: [14, 15, 16, 17, 18, 19, 20, 21], d: [22, 23, 24, 25, 26], e: [27, 28, 29, 30, 31, 32] };

const FILES = {
  'prj-a': () => import('./prj-a.js'),
  'prj-b': () => import('./prj-b.js'),
  'prj-c': () => import('./prj-c.js'),
  'prj-d': () => import('./prj-d.js'),
  'prj-e': () => import('./prj-e.js'),
  'prj-u': () => import('./prj-u.js'),
  'prj-s': () => import('./prj-s.js'),
  'prj-g': () => import('./prj-g.js'),
  'les-a': () => import('./les-a.js'),
  'les-b': () => import('./les-b.js'),
  'les-c': () => import('./les-c.js'),
  'les-d': () => import('./les-d.js'),
  'les-e': () => import('./les-e.js'),
  'les-f': () => import('./les-f.js'),
  'les-g': () => import('./les-g.js'),
};
/** Projenin / dersin föy dosyası */
const IN_S = new Set(SMPS.map((p) => p.name)); // anahtarlamalı kaynak entegreleri: iki gruba dağılır, föyleri bir dosyada
const IN_G = new Set(DRONE2.map((p) => p.name)); // drone masa projeleri (presets-drone2.js)
export const projectBatch = (p) => IN_S.has(p.name) ? 'prj-s' : IN_G.has(p.name) ? 'prj-g' : `prj-${Object.keys(G).find((k) => G[k].includes(p.group)) || 'u'}`;
/** Seviye 20 ve 21'e sonradan eklenen dersler ayrı dosyada */
const LATE = {
  'les-f': ['l20-duvar', 'l20-profil', 'l20-izgara', 'l20-durum', 'l20-rota', 'l20-fare', 'l20-twiddle'],
  'les-g': ['l21-mikser', 'l21-fuzyon', 'l21-harita', 'l21-enkisa', 'l21-egri', 'l21-gpssiz', 'l21-kural'],
};
export const lessonBatch = (l) => Object.keys(LATE).find((k) => LATE[k].includes(l.id)) || `les-${Object.keys(L).find((k) => L[k].includes(l.level))}`;

const load = (k) => FILES[k]().then((m) => m.default);

/** Projenin föyü (yoksa null) */
export async function loadProjectLab(name) {
  const p = PROJECTS.find((q) => q.name === name);
  if (!p) return null;
  const extra = (await load(projectBatch(p)))[name];
  const base = META[name]?.report;
  return base || extra ? { ...base, ...extra } : null;
}

/** Dersin eki: { lab, uses, extend } (yoksa null) */
export async function loadLessonExtra(id) {
  const l = LESSONS.find((q) => q.id === id);
  return l ? ((await load(lessonBatch(l)))[id] ?? null) : null;
}
