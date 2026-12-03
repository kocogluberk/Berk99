// Rozetler, beceri haritası ve başarı sertifikası. Saf fonksiyonlar: ilerleme özetinden hesaplanır.
import { LESSONS, LEVELS } from '../lessons/index.js';
import { CHALLENGES } from '../lessons/challenges.js';

/**
 * Özet: { done:Set<lessonId>, exams:{[n]:{best,passed}}, ch:{[id]:stars}, stats:{lookups:[], faults, guides, guidesSolo} }
 */
export function summarize(progress, isDone) {
  const done = new Set(LESSONS.filter((l) => isDone(l)).map((l) => l.id));
  return { done, exams: progress.__exam || {}, ch: progress.__ch || {}, stats: progress.__stats || {} };
}

const levelLessons = (n) => LESSONS.filter((l) => l.level === n);
const levelComplete = (S, n) => levelLessons(n).every((l) => S.done.has(l.id));

export const BADGES = [
  { id: 'ilk-adim', icon: '👣', title: 'İlk adım', desc: 'İlk dersini tamamla.', earned: (S) => S.done.size >= 1 },
  ...LEVELS.map((lv) => ({ id: `lv${lv.n}`, icon: ['', '🔌', '⚖️', '🧩', '🔺', '〰️', '🔢', '💻', '📡', '🌐', '🔋', '📐', '🚀', '🔥', '🧮', '⏱️', '🌀', '🔬', '📶', '🎛️'][lv.n] || '🎓', title: `Seviye ${lv.n}: ${lv.title}`, desc: `Seviye ${lv.n} sınavını en az %70 ile geç.`, earned: (S) => !!S.exams[lv.n]?.passed, level: lv.n })),
  { id: 'kusursuz', icon: '💯', title: 'Kusursuz', desc: 'Bir seviye sınavından %100 al.', earned: (S) => Object.values(S.exams).some((e) => e.best >= 1) },
  { id: 'yari-yol', icon: '🌗', title: 'Yarı yol', desc: 'Derslerin yarısını tamamla.', earned: (S) => S.done.size >= Math.ceil(LESSONS.length / 2) },
  { id: 'tam-kurs', icon: '🏆', title: 'Tam kurs', desc: 'Tüm dersleri tamamla.', earned: (S) => S.done.size >= LESSONS.length },
  { id: 'kodcu', icon: '⌨️', title: 'Kodcu', desc: 'Seviye 7’nin (Arduino programlama) tüm derslerini bitir.', earned: (S) => levelComplete(S, 7) },
  { id: 'tasarimci', icon: '🎯', title: 'Tasarımcı', desc: '5 tasarım görevini başar.', earned: (S) => Object.values(S.ch).filter((v) => v >= 1).length >= 5 },
  { id: 'muhendis', icon: '⭐', title: 'Mühendis', desc: '10 tasarım görevinden 3 yıldız al.', earned: (S) => Object.values(S.ch).filter((v) => v >= 3).length >= 10 },
  { id: 'kurucu', icon: '🧭', title: 'Kurucu', desc: 'Bir projeyi rehberli kurulumla baştan sona kur.', earned: (S) => (S.stats.guides || 0) >= 1 },
  { id: 'kendi-basina', icon: '🛠️', title: 'Kendi başına', desc: 'Rehberli kurulumu “Göster”e hiç basmadan tamamla.', earned: (S) => (S.stats.guidesSolo || 0) >= 1 },
  { id: 'dedektif', icon: '🔍', title: 'Arıza dedektifi', desc: 'Arıza bulma oyununda 3 arıza bul.', earned: (S) => (S.stats.faults || 0) >= 3 },
  { id: 'kelime-avcisi', icon: '📖', title: 'Kelime avcısı', desc: 'Sözlükte 20 farklı terime bak.', earned: (S) => (S.stats.lookups || []).length >= 20 },
];

export function earnedBadges(S) {
  return BADGES.filter((b) => {
    try {
      return b.earned(S);
    } catch {
      return false;
    }
  });
}

/** Beceri haritası satırları */
export function skillMap(S) {
  return LEVELS.map((lv) => {
    const ls = levelLessons(lv.n);
    const d = ls.filter((l) => S.done.has(l.id)).length;
    return { n: lv.n, title: lv.title, done: d, total: ls.length, exam: S.exams[lv.n] || null };
  });
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

/** Yazdırılabilir (A4 yatay) başarı sertifikası */
export function certificateHTML(name, S, date = new Date()) {
  const rows = skillMap(S);
  const passed = rows.filter((r) => r.exam?.passed);
  const badges = earnedBadges(S);
  const stars = Object.values(S.ch).reduce((a, b) => a + b, 0);
  const d = date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  return `<!doctype html><html><head><meta charset="utf-8"><title>Arcyra başarı sertifikası</title><style>
    @page { size: A4 landscape; margin: 0; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Georgia, 'Times New Roman', serif; color: #1e293b; background: #fff; }
    .page { width: 297mm; height: 210mm; padding: 14mm; }
    .frame { height: 100%; border: 3px solid #1d4ed8; outline: 1px solid #93c5fd; outline-offset: -9px; padding: 14mm 18mm; display: flex; flex-direction: column; align-items: center; text-align: center; }
    .logo { font: 700 14px system-ui, sans-serif; letter-spacing: 0.2em; color: #1d4ed8; }
    h1 { font-size: 34px; margin: 6mm 0 2mm; letter-spacing: 0.04em; }
    .sub { font: 13px system-ui, sans-serif; color: #475569; }
    .name { font-size: 40px; font-style: italic; margin: 8mm 0 2mm; border-bottom: 1px solid #94a3b8; padding: 0 12mm 2mm; min-width: 60%; }
    .what { font-size: 15px; margin: 4mm 0; max-width: 80%; line-height: 1.5; }
    table { border-collapse: collapse; font: 12px system-ui, sans-serif; margin: 4mm auto; }
    td, th { border: 1px solid #cbd5e1; padding: 3px 10px; }
    th { background: #eff6ff; }
    .badges { font: 13px system-ui, sans-serif; margin-top: 3mm; max-width: 85%; }
    .foot { margin-top: auto; display: flex; justify-content: space-between; width: 100%; font: 12px system-ui, sans-serif; color: #475569; }
  </style></head><body><div class="page"><div class="frame">
    <div class="logo">ARCYRA · 3B DEVRE ATÖLYESİ</div>
    <h1>BAŞARI SERTİFİKASI</h1>
    <div class="sub">Bu belge aşağıda adı geçen öğrencinin</div>
    <div class="name">${esc(name || 'İsimsiz öğrenci')}</div>
    <div class="what">Arcyra eğitim programında <b>${S.done.size} / ${LESSONS.length}</b> dersi ve <b>${passed.length}</b> seviye sınavını başarıyla tamamladığını, tasarım görevlerinde <b>${stars} / ${CHALLENGES.length * 3}</b> yıldız kazandığını belgeler.</div>
    <table><thead><tr><th>Seviye</th><th>Konu</th><th>Dersler</th><th>Sınav</th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td>${r.n}</td><td style="text-align:left">${esc(r.title)}</td><td>${r.done}/${r.total}</td><td>${r.exam ? `${r.exam.passed ? '✓' : '✗'} %${Math.round(r.exam.best * 100)}` : '—'}</td></tr>`).join('')}
    </tbody></table>
    ${badges.length ? `<div class="badges"><b>Rozetler:</b> ${badges.map((b) => `${b.icon} ${esc(b.title)}`).join(' · ')}</div>` : ''}
    <div class="foot"><span>Tarih: ${d}</span><span>Arcyra</span></div>
  </div></div></body></html>`;
}
