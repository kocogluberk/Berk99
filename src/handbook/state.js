// El Kitabı'nın bu cihazda saklanan durumu: açık bölüm, okunan kısımlar, yer imleri, notlar, kontrol listeleri, sınav sonuçları.
const KEY = 'devre3b.handbook';
const EMPTY = { open: null, last: null, read: {}, size: {}, marks: [], notes: {}, checks: {}, quiz: {} };

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
/** Kayıtlı JSON'u tanınan biçime getirir (bozuk ya da eski kayıt sorun çıkarmasın). */
export function clean(v) {
  const s = isObj(v) ? v : {};
  const lists = (o) => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([, x]) => Array.isArray(x)));
  return {
    open: typeof s.open === 'string' ? s.open : null,
    last: isObj(s.last) && typeof s.last.c === 'string' && typeof s.last.s === 'string' ? { c: s.last.c, s: s.last.s, t: typeof s.last.t === 'string' ? s.last.t : '' } : null,
    read: lists(s.read),
    size: Object.fromEntries(Object.entries(isObj(s.size) ? s.size : {}).filter(([, x]) => Number.isInteger(x) && x > 0)), // bölümün kısım sayısı (ilerleme için)
    marks: Array.isArray(s.marks) ? s.marks.filter((x) => typeof x === 'string') : [],
    notes: Object.fromEntries(Object.entries(isObj(s.notes) ? s.notes : {}).filter(([, x]) => typeof x === 'string' && x.trim())),
    checks: lists(s.checks),
    quiz: Object.fromEntries(Object.entries(isObj(s.quiz) ? s.quiz : {}).filter(([, x]) => isObj(x) && Number.isFinite(x.best))),
  };
}

let st = null;
export function hbState() {
  if (st) return st;
  try {
    st = clean(JSON.parse(localStorage.getItem(KEY) || '{}'));
  } catch {
    st = structuredClone(EMPTY);
  }
  return st;
}
export function hbSave() {
  try {
    localStorage.setItem(KEY, JSON.stringify(st));
  } catch {
    /* depolama yok */
  }
}
