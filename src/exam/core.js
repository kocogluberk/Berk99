// Sınav modu çekirdeği: soru havuzu, tohumlu seçim, puanlama, zayıf konu listesi. (Arayüz: ui/exam-view.js, kâğıt: paper.js)
//
// Soru türleri: test (ders sınavlarındaki çoktan seçmeli), num (cevabı tek sayı olan hesap sorusu, otomatik puanlanır),
// open (açık uçlu; öğrenci çözümle karşılaştırıp kendini puanlar).
import { LESSONS } from '../lessons/index.js';
import { examPool } from '../lessons/exams.js';
import { loadQLevel, qid } from '../qbank/index.js';

export const TYPES = { test: 'Test', num: 'Sayısal', open: 'Açık uçlu' };
/** Türe göre ağırlık (100 üzerinden puanlar bununla orantılı) ve önerilen dakika */
const WEIGHT = { test: 1, num: 1.5, open: 2 };
const MINUTES = { test: 1.5, num: 4, open: 6 };
export const PASS = 60;
export const WEAK = 0.6;

const strip = (s) => String(s ?? '').replace(/<[^>]*>/g, '').replace(/[*`]/g, '').trim();
const NUM = String.raw`[+−-]?\s?(?:\d{1,3}(?:[ \u00a0]\d{3})+|\d+)(?:,\d+)?`;
const ANSWER = new RegExp(String.raw`^(?:([^\d=≈~<>≤≥;,]{1,24}?)\s*[=≈]\s*)?[≈~]?\s*(%)?(${NUM})\s*([^\d\s;,=≈()×·^—]{0,8})$`);

/** "3,5" · "−2.35" · "17 280" → sayı (yoksa NaN) */
export function toNumber(s) {
  const t = String(s ?? '').replace(/[−–]/g, '-').replace(/[\s\u00a0%]/g, '').replace(',', '.');
  return t === '' ? NaN : Number(t);
}

/** Cevap metni tek bir sayıysa { sym, v, unit }, değilse null */
export function numericAnswer(text) {
  const m = ANSWER.exec(strip(text).replace(/\.$/, ''));
  if (!m) return null;
  if (/^\D*0\d/.test(m[3])) return null; // ikili sayı: "0011"
  const v = toNumber(m[3]);
  return Number.isFinite(v) ? { sym: m[1] || '', v, unit: m[2] ? '%' : m[4] } : null;
}

export const numOk = (given, v) => {
  const g = typeof given === 'number' ? given : toNumber(given);
  return Number.isFinite(g) && Math.abs(g - v) <= Math.max(Math.abs(v) * 0.03, 1e-12);
};

/** Kitaptaki bir önceki soruya dayanan soru ("Aynı devrede…") sınavda tek başına anlaşılmaz */
const DEPENDS = /^[\s*]*(Aynı|Bir önceki|Önceki|Yukarıdaki)|önceki (soru|tasarım|örnek|problem|devre)|yukarıdaki (soru|devre)|(^|[.:] )Aynı (devre|filtre|süzgeç|sistem|motor|ağ)/i;
export const standsAlone = (q) => !DEPENDS.test(strip(q.q));

/** Tohumlu rastgele sayı üreteci (aynı tohum → aynı sınav) */
export function rng(seed) {
  let s = Math.abs(Math.floor(seed)) % 2147483646 + 1;
  for (let i = 0; i < 4; i++) s = (s * 48271) % 2147483647;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}
function shuffle(a, rnd) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/**
 * Seçilen derslerin soru havuzu.
 * @param ids ders kimlikleri
 * @returns [{ id, type, lesson, level, diff, q, … }]
 */
export async function buildPool(ids) {
  const want = new Set(ids);
  const levels = [...new Set(LESSONS.filter((l) => want.has(l.id)).map((l) => l.level))];
  const pool = [];
  for (const n of levels) {
    const ls = LESSONS.filter((l) => l.level === n);
    const byTitle = new Map(ls.map((l) => [l.title, l]));
    const whole = ls.every((l) => want.has(l.id));
    examPool(n).forEach((q, k) => {
      const les = byTitle.get(q.from);
      if (les ? !want.has(les.id) : !whole) return; // seviyenin genel soruları yalnız bütün seviye seçilince
      pool.push({ id: `t${n}#${k}`, type: 'test', lesson: les?.id || null, level: n, diff: 0, q: q.q, options: q.options, answer: q.answer, explain: q.explain || '' });
    });
    const d = await loadQLevel(n);
    for (const L of d.lessons) {
      if (!want.has(L.id)) continue;
      L.questions.forEach((q, k) => {
        if (!standsAlone(q)) return;
        const num = ['hesap', 'devre'].includes(q.kind) ? numericAnswer(q.answer) : null;
        pool.push({ id: qid(L.id, k), type: num ? 'num' : 'open', kind: q.kind, lesson: L.id, level: n, diff: q.diff || 1, q: q.q, fig: q.fig, given: q.given, solution: q.solution, answer: q.answer, num });
      });
    }
  }
  return pool;
}

/**
 * Havuzdan sınav kurar: istenen tür sayıları, dersler arasında dengeli.
 * @param cfg { seed, counts: { test, num, open }, diffs: [1,2,3] }
 */
export function drawExam(pool, cfg) {
  const rnd = rng(cfg.seed);
  const out = [];
  const used = {}; // ders → seçilen soru sayısı (türler arasında da dengeli)
  for (const type of Object.keys(TYPES)) {
    const groups = new Map();
    for (const q of shuffle(pool.filter((p) => p.type === type && (type === 'test' || cfg.diffs.includes(p.diff))), rnd)) {
      const k = q.lesson || `L${q.level}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(q);
    }
    const order = shuffle([...groups.keys()], rnd);
    let left = cfg.counts[type] || 0;
    while (left > 0) {
      const k = order.filter((g) => groups.get(g).length).sort((a, b) => (used[a] || 0) - (used[b] || 0))[0];
      if (!k) break;
      out.push(groups.get(k).pop());
      used[k] = (used[k] || 0) + 1;
      left--;
    }
  }
  return withPoints(out);
}

/** 100 puanı ağırlığa göre dağıtır (tam sayı, toplam tam 100) */
export function withPoints(qs) {
  const W = qs.reduce((a, q) => a + WEIGHT[q.type], 0);
  if (!W) return [];
  const raw = qs.map((q) => (100 * WEIGHT[q.type]) / W);
  const pts = raw.map(Math.floor);
  let left = 100 - pts.reduce((a, b) => a + b, 0);
  raw
    .map((r, i) => [r - pts[i], i])
    .sort((a, b) => b[0] - a[0] || a[1] - b[1])
    .forEach(([, i]) => left-- > 0 && pts[i]++);
  return qs.map((q, i) => ({ ...q, pts: pts[i] }));
}

export const suggestMinutes = (counts) => Math.max(5, Math.ceil(Object.entries(counts).reduce((a, [k, n]) => a + MINUTES[k] * n, 0) / 5) * 5);

/** B kitapçığı: aynı sorular, tür içinde farklı sıra; şıklar da karışık */
export function bookletB(qs, seed) {
  const rnd = rng(seed + 7919);
  return Object.keys(TYPES).flatMap((type) =>
    shuffle(qs.filter((q) => q.type === type), rnd).map((q) => {
      if (type !== 'test') return q;
      const ord = shuffle(q.options.map((_, i) => i), rnd);
      return { ...q, options: ord.map((i) => q.options[i]), answer: ord.indexOf(q.answer) };
    }),
  );
}

/**
 * Puanlar.
 * @param answers { sıra: seçilen şık | yazılan metin }
 * @param self { sıra: 0 | 0.5 | 1 } açık uçlu soruların kendi puanı
 * @param penalty kaç yanlış bir doğruyu götürür (0: götürmez; yalnız test)
 */
export function grade(qs, answers = {}, self = {}, penalty = 0) {
  const per = qs.map((q, i) => {
    const a = answers[i];
    const blank = a == null || String(a).trim() === '';
    if (q.type === 'test') return { s: a === q.answer ? 1 : 0, blank, wrong: !blank && a !== q.answer };
    if (q.type === 'num') {
      const s = !blank && numOk(a, q.num.v) ? 1 : 0;
      return { s, blank, wrong: !blank && !s };
    }
    return { s: self[i] ?? 0, blank, wrong: false, pending: self[i] == null };
  });
  let score = per.reduce((a, r, i) => a + r.s * qs[i].pts, 0);
  if (penalty) score -= per.reduce((a, r, i) => a + (qs[i].type === 'test' && r.wrong ? qs[i].pts / penalty : 0), 0);
  score = Math.max(0, Math.round(score * 10) / 10);
  const by = new Map();
  qs.forEach((q, i) => {
    const k = q.lesson || `L${q.level}`;
    const e = by.get(k) || { lesson: q.lesson, level: q.level, got: 0, max: 0, n: 0 };
    e.got += per[i].s * q.pts;
    e.max += q.pts;
    e.n++;
    by.set(k, e);
  });
  const lessons = [...by.values()].map((e) => ({ ...e, pct: e.max ? e.got / e.max : 0 })).sort((a, b) => a.pct - b.pct);
  return {
    score,
    passed: score >= PASS,
    per,
    right: per.filter((r) => r.s === 1).length,
    wrong: per.filter((r) => r.wrong).length,
    blank: per.filter((r) => r.blank).length,
    pending: per.filter((r) => r.pending).length,
    lessons,
    weak: lessons.filter((l) => l.pct < WEAK),
  };
}
