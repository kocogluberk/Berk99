// Ayrıntılı teknik bilgi kartı kuralları (tests/datasheets-more.test.js ve yazım sırasında denetim için).
import { getPart } from '../src/parts/index.js';
import { datasheetOf } from '../src/parts/datasheets.js';
import { MORE } from '../src/parts/sheets/index.js';

const NO_ELEC = new Set(['note', 'junction', 'ground', 'breadboard', 'perfboard', 'stripboard', 'pcbkit']);
const str = (v) => typeof v === 'string' && v.trim().length > 0;
const bad = (v) => /undefined|NaN/.test(v) || /<\/?[a-zA-Z][^>]*>/.test(v.replace(/#include\s*<[\w./]+>/g, ''));

/** Bir parçanın kartındaki eksik/hatalı alanları döndürür (boş dizi = geçerli). */
export function checkSheet(type) {
  const out = [];
  const def = getPart(type);
  const ds = datasheetOf(type);
  const m = MORE[type];
  if (!ds) return ['temel kart yok'];
  if (!m) return ['ayrıntılı kart (MORE) yok'];
  const elecPart = !NO_ELEC.has(type) && def.category !== 'Montaj';
  const all = JSON.stringify(m);
  if (bad(all)) out.push('metinde undefined/NaN/HTML var');
  const ov = (m.overview || []).filter(str);
  if (ov.length < 2 || ov.join('').length < 450) out.push(`overview kısa (${ov.length} paragraf, ${ov.join('').length} karakter; en az 2 paragraf, 450 karakter)`);
  if (!str(ds.principle) && !NO_ELEC.has(type)) out.push('principle yok');
  const rows = (a, n, w) => Array.isArray(a) && a.length >= n && a.every((r) => Array.isArray(r) && r.length === w && r.every((x) => str(String(x))));
  if (elecPart) {
    if (!rows(m.absmax, 2, 2)) out.push('absmax en az 2 satır [ad, değer]');
    if (!Array.isArray(m.formulas) || m.formulas.length < 1 || !m.formulas.every((f) => str(f.name) && str(f.expr))) out.push('formulas en az 1 {name, expr}');
    const ex = m.example;
    if (!ex || !str(ex.title) || !Array.isArray(ex.steps) || ex.steps.length < 2 || !str(ex.result)) out.push('example {title, given, steps≥2, result}');
    if (m.elec && !rows(m.elec, 1, 6)) out.push('elec satırları 6 sütunlu olmalı');
  }
  if (!rows(m.trouble, 3, 2)) out.push('trouble en az 3 satır [belirti, çözüm]');
  if (!Array.isArray(m.test) || m.test.length < 2 || !m.test.every(str)) out.push('test en az 2 adım');
  if (!rows(m.equiv, 1, 2)) out.push('equiv en az 1 satır [parça, fark]');
  if (!str(m.sim) || m.sim.length < 60) out.push('sim açıklaması yok/kısa');
  if (m.package && !rows(m.package, 1, 2)) out.push('package satırları [ad, değer]');
  if (m.specsMore && !rows(m.specsMore, 1, 2)) out.push('specsMore satırları [ad, değer]');
  if (def.category === 'Modüller' || def.category === 'Kartlar') {
    if (!m.code || !['cpp', 'python'].includes(m.code.lang) || !str(m.code.src) || m.code.src.split('\n').length < 5) out.push('code {lang, src ≥5 satır} (modül/kart)');
  }
  return out;
}
