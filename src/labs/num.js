// Föy tablosundaki yazılı değeri sayıya çevirir: "≈ 22,7 Hz" → { v: 22.7, unit: 'Hz' }, "4,7 kΩ" → { v: 4700, unit: 'Ω' }.
const P = { p: 1e-12, n: 1e-9, µ: 1e-6, μ: 1e-6, u: 1e-6, m: 1e-3, k: 1e3, M: 1e6, G: 1e9 };
const UNITS = 'VA|VAR|Wh|Ah|Hz|rad/s|cm/s|m/s|°C|dB|lx|Pa|V|A|Ω|W|F|H|s|T|N|J|g|m|C'.split('|');

/** Elle numaralanmış listede ("1. …", "2. …") numaraları atar; yalnız hepsi sıralıysa, "3. ve 4. kolu aç" bozulmasın */
export const steps = (xs) => {
  const list = (xs || []).map(String);
  const own = list.length > 0 && list.every((x, i) => new RegExp(`^${i + 1}[.)]\\s`).test(x));
  return own ? list.map((x) => x.replace(/^\d+[.)]\s*/, '')) : list;
};

/** @returns {{v:number, unit:string}|null} metinde tek ve anlaşılır bir sayı yoksa null */
export function labNumber(text) {
  const s = String(text ?? '').replace(/[−–]/g, '-').replace(/\u00a0/g, ' ').trim();
  const m = /^[≈~±\s]*(%\s*)?([+-]?\s?\d{1,3}(?:\.\d{3})+(?:,\d+)?|[+-]?\s?\d+(?:[.,]\d+)?)(?:\s*[·x×]\s*10\^?\(?(-?\d+)\)?)?\s*(.*)$/.exec(s);
  if (!m) return null;
  let raw = m[2].replace(/\s/g, '');
  raw = /^[+-]?\d{1,3}(\.\d{3})+(,|$)/.test(raw) ? raw.replace(/\./g, '').replace(',', '.') : raw.replace(',', '.');
  let v = Number(raw) * (m[3] ? 10 ** Number(m[3]) : 1);
  const rest = (m[4] || '').replace(/\([^)]*\)/g, '').trim();
  if (/\d/.test(rest)) return null; // "3,00 V ideal / 2,63 V", "1,5–2 V" gibi birden çok sayı
  let unit = m[1] ? '%' : rest.replace(/[;,.]+$/, '');
  unit = unit.split(/\s/)[0] || '';
  if (!UNITS.includes(unit) && P[unit[0]] && UNITS.includes(unit.slice(1))) {
    v *= P[unit[0]];
    unit = unit.slice(1);
  } else if (['k', 'M'].includes(unit)) {
    v *= P[unit];
    unit = '';
  }
  return Number.isFinite(v) ? { v, unit } : null;
}

/** Ölçülenin kurama göre bağıl hatası (%); karşılaştırılamıyorsa null. Birimi yazılmamış ölçüm kuramın yazıldığı birimde sayılır. */
export function labError(theory, measured) {
  const a = labNumber(theory);
  const b = labNumber(measured);
  if (!a || !b || a.v === 0) return null;
  if (!b.unit && a.unit) {
    const shown = labNumber(String(theory).replace(/[^\d.,+\-−–≈~±%\s].*$/, '')); // kuramdaki çıplak sayı
    if (!shown || !shown.v) return null;
    b.v *= a.v / shown.v;
  } else if (a.unit !== b.unit) return null;
  return ((b.v - a.v) / Math.abs(a.v)) * 100;
}
