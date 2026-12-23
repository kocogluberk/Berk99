// Analiz verisini dışa aktarma: CSV, MATLAB/Octave (.m) ve Python (NumPy) betiği.
import { toCSV } from '../ui/data-core.js';

const TR = { ı: 'i', İ: 'I', ğ: 'g', Ğ: 'G', ü: 'u', Ü: 'U', ş: 's', Ş: 'S', ö: 'o', Ö: 'O', ç: 'c', Ç: 'C' };
/** Geçerli ve benzersiz değişken adları */
function idents(cols) {
  const used = new Set();
  return cols.map((c) => {
    let s = c.name.replace(/[ıİğĞüÜşŞöÖçÇ]/g, (k) => TR[k]).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'x';
    if (/^\d/.test(s)) s = `x${s}`;
    let o = s;
    for (let i = 2; used.has(o); i++) o = `${s}_${i}`;
    used.add(o);
    return o;
  });
}
const lit = (v, nan) => (v == null || !Number.isFinite(v) ? nan : String(Number(v.toPrecision(9))));
const wrap = (list, sep, cont) => {
  const out = [];
  for (let i = 0; i < list.length; i += 8) out.push(list.slice(i, i + 8).join(sep));
  return out.join(cont);
};
const clean = (s) => String(s).replace(/[\r\n]+/g, ' ');

/**
 * @param cols { name, unit, data: number[] }[] — ilk sütun yatay eksen
 * @param o { title, logX }
 */
export function exportData(kind, cols, { title = 'Arcyra', logX = false, decimal = ',' } = {}) {
  const n = Math.max(...cols.map((c) => c.data.length));
  if (kind === 'csv') return toCSV(cols.map((c) => (c.unit ? `${c.name} (${c.unit})` : c.name)), Array.from({ length: n }, (_, i) => cols.map((c) => c.data[i])), decimal);
  const id = idents(cols);
  const lab = cols.map((c) => clean(c.unit ? `${c.name} (${c.unit})` : c.name));
  if (kind === 'm') {
    const s = (v) => `'${clean(v).replace(/'/g, "''")}'`;
    return [
      `% ${clean(title)} - Arcyra analiz verisi`,
      ...cols.map((c, i) => `${id[i]} = [${wrap(c.data.map((v) => lit(v, 'NaN')), ' ', ' ...\n  ')}];`),
      'figure;',
      ...cols.slice(1).map((_, i) => `subplot(${cols.length - 1},1,${i + 1}); ${logX ? 'semilogx' : 'plot'}(${id[0]}, ${id[i + 1]}); grid on; xlabel(${s(lab[0])}); ylabel(${s(lab[i + 1])});`),
      '',
    ].join('\n');
  }
  const s = (v) => JSON.stringify(clean(v));
  return [
    `# ${clean(title)} - Arcyra analiz verisi`,
    'import numpy as np',
    'import matplotlib.pyplot as plt',
    '',
    ...cols.map((c, i) => `${id[i]} = np.array([${wrap(c.data.map((v) => lit(v, 'np.nan')), ', ', ',\n    ')}])`),
    '',
    `fig, axs = plt.subplots(${cols.length - 1}, 1, sharex=True, squeeze=False)`,
    ...cols.slice(1).flatMap((_, i) => [`axs[${i}, 0].${logX ? 'semilogx' : 'plot'}(${id[0]}, ${id[i + 1]})`, `axs[${i}, 0].set_ylabel(${s(lab[i + 1])})`, `axs[${i}, 0].grid(True, which="both", alpha=0.4)`]),
    `axs[-1, 0].set_xlabel(${s(lab[0])})`,
    'plt.tight_layout()',
    'plt.show()',
    '',
  ].join('\n');
}
