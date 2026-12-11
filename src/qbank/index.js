// Soru Bankası: her seviye bir bölüm, her ders bir kısım. İçerik ./q<seviye>.js dosyalarında, açılınca yüklenir.
//
// q<N>.js biçimi:
//   export default {
//     level: N,
//     lessons: [{
//       id: 'l14-dugum',              // src/lessons içindeki ders kimliği
//       intro: [blok…],               // konu özeti (src/ui/blocks.js blok biçimi: h, p, list, formula, fig, table, box …)
//       questions: [{
//         kind: 'kavram' | 'hesap' | 'yorum' | 'tasarim' | 'turetme' | 'devre' | 'kod',
//         diff: 1 | 2 | 3,            // kolay / orta / zor
//         q: 'soru metni (md)',
//         fig?: '<svg…>',             // isteğe bağlı şekil
//         given?: ['verilen…'],
//         hint?: 'ipucu',
//         solution: ['adım 1', 'adım 2', …],  // adım adım çözüm (md)
//         answer: 'kısa sonuç (md)',
//         verify?: [[hesaplanan, beklenen, bağıl tolerans], …], // sayısal denetim (testte kontrol edilir)
//       }],
//     }],
//   };
import { LESSONS, LEVELS } from '../lessons/index.js';

export const KINDS = {
  kavram: ['💭', 'Kavram'],
  hesap: ['🧮', 'Hesap'],
  yorum: ['🔍', 'Yorum'],
  tasarim: ['🛠️', 'Tasarım'],
  turetme: ['∂', 'Türetme'],
  devre: ['🔌', 'Devre'],
  kod: ['⌨️', 'Kod'],
};
/** Açık uçlu sayılan türler (tek bir sayıyla cevaplanmayan) */
export const OPEN_KINDS = ['kavram', 'yorum', 'tasarim', 'turetme', 'kod'];
export const DIFF = { 1: 'Kolay', 2: 'Orta', 3: 'Zor' };

/** Seviye sırası: derslerdeki LEVELS sırası (okul seviyeleri, robot/drone, sonra üniversite). */
export const QB_LEVELS = LEVELS.map((lv) => ({ ...lv, lessons: LESSONS.filter((l) => l.level === lv.n) }));

const cache = new Map();
/** Seviyenin soru bankasını yükler (önbellekli). Dosya yoksa reddedilir. */
export function loadQLevel(n) {
  if (!QB_LEVELS.some((l) => l.n === n)) return Promise.reject(new Error(`Seviye yok: ${n}`));
  if (!cache.has(n)) cache.set(n, import(`./q${n}.js`).then((m) => m.default, (e) => (cache.delete(n), Promise.reject(e))));
  return cache.get(n);
}
export const loadAllQ = () => Promise.all(QB_LEVELS.map((lv) => loadQLevel(lv.n).then((d) => [lv, d], () => [lv, null])));

/** Bir sorunun kalıcı kimliği: <ders kimliği>#<sıra> */
export const qid = (lessonId, k) => `${lessonId}#${k + 1}`;

/** Sorunun düz metni (arama için). */
export function questionText(q) {
  const strip = (s) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/[*`]/g, '');
  return [q.q, ...(q.given || []), q.hint, ...(q.solution || []), q.answer].map(strip).join(' ');
}
