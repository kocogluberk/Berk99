// Ayak izleri (footprint): parçanın 3B modelindeki gerçek uç konumlarından (1 birim = 5,08 mm) delikli pedler,
// ipek baskı dış hattı ve kaplama alanı (courtyard) üretir. Kart dışında duran parçalar (pil, motor, lamba …)
// 2,54 mm adımlı bağlantı başlığına (konnektör) dönüşür. Birim: mm. Yerel eksenler: x sağa, y aşağı (üstten görünüm).
import { getPart, localTerminals } from '../parts/index.js';

export const UNIT_MM = 5.08;
export const PITCH = 2.54;

/** Kartın üzerine konmayıp kabloyla bağlanan parçalar → konnektör */
const OFF_BOARD = new Set([
  'battery', 'dcsupply', 'solar', 'lipo', 'acsource', 'motor', 'lamp', 'fan', 'pump', 'solenoid', 'peltier',
  'electromagnet', 'ttmotor', 'speaker', 'rgbstrip', 'vibmotor', 'laser', 'servo', 'stepper', 'transformer', 'ssr',
]);

/** Ayak izinin türü: 'tht' (parça doğrudan karta), 'header' (modül/kart başlıkla takılır), 'conn' (kart dışı, kabloyla) */
export function footprintKind(type) {
  if (OFF_BOARD.has(type)) return 'conn';
  const def = getPart(type);
  if (def.board || def.category === 'Modüller') return 'header';
  return 'tht';
}

const snap = (v, g = 0.01) => Math.round(v / g) * g;

/**
 * @returns {{ kind, pads: {t, name, x, y, size, drill, shape}[], silk: number[][], court: {x0,y0,x1,y1}, label: {x, y} }}
 */
export function footprintOf(comp) {
  const kind = footprintKind(comp.type);
  const terms = localTerminals(comp);
  let pts;
  if (kind === 'conn') {
    const n = terms.length;
    pts = terms.map((p, i) => ({ t: i, name: p.name ?? String(i + 1), x: snap((i - (n - 1) / 2) * PITCH), y: 0 }));
  } else {
    pts = terms.map((p, i) => ({ t: i, name: p.name ?? String(i + 1), x: snap(p.x * UNIT_MM), y: snap(p.z * UNIT_MM) }));
  }
  // en yakın iki ped arası → ped çapı (dar aralıkta küçülür)
  let minD = Infinity;
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) minD = Math.min(minD, Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y));
  const many = pts.length >= 6 || kind !== 'tht';
  let size = many ? 1.6 : 1.8;
  let drill = many ? 0.8 : 0.9;
  if (['relay', 'lm7805', 'lm7809', 'lm7812', 'lm7905', 'lm317', 'lm2575', 'tda2030', 'shunt', 'tip120', 'bridge', 'fuse', 'term2', 'term3', 'barreljack', 'transformer', 'triac', 'scr'].includes(comp.type)) {
    size = 2;
    drill = 1;
  }
  if (Number.isFinite(minD)) size = Math.max(1.1, Math.min(size, minD - 0.5));
  drill = Math.min(drill, size - 0.5);
  const pads = pts.map((p, i) => ({ ...p, size: snap(size), drill: snap(drill), shape: i === 0 && pts.length > 1 ? 'rect' : 'circle' }));

  // kaplama alanı: pedler + gövde payı
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of pads) {
    x0 = Math.min(x0, p.x - p.size / 2);
    y0 = Math.min(y0, p.y - p.size / 2);
    x1 = Math.max(x1, p.x + p.size / 2);
    y1 = Math.max(y1, p.y + p.size / 2);
  }
  const body = kind === 'tht' && pads.length === 2 ? 1.2 : 0.6;
  // iki uçlu parçada gövde, pedleri birleştiren eksene dik yönde genişler
  if (pads.length === 2 && Math.abs(pads[0].y - pads[1].y) < 0.01) {
    y0 -= body;
    y1 += body;
  } else if (pads.length === 2 && Math.abs(pads[0].x - pads[1].x) < 0.01) {
    x0 -= body;
    x1 += body;
  }
  const m = 0.4;
  const court = { x0: snap(x0 - m), y0: snap(y0 - m), x1: snap(x1 + m), y1: snap(y1 + m) };
  // ipek baskı: kaplama alanının biraz içinde dikdörtgen + 1. pin işareti
  const s = 0.2;
  const sx0 = court.x0 + s;
  const sy0 = court.y0 + s;
  const sx1 = court.x1 - s;
  const sy1 = court.y1 - s;
  const silk = [
    [sx0, sy0, sx1, sy0],
    [sx1, sy0, sx1, sy1],
    [sx1, sy1, sx0, sy1],
    [sx0, sy1, sx0, sy0],
  ];
  const p1 = pads[0];
  if (p1 && pads.length > 2) {
    // 1. pinin yanına kısa çentik
    const cx = p1.x < (sx0 + sx1) / 2 ? sx0 : sx1;
    const cy = p1.y < (sy0 + sy1) / 2 ? sy0 : sy1;
    const dx = cx === sx0 ? 1 : -1;
    const dy = cy === sy0 ? 1 : -1;
    silk.push([cx + dx * 1.2, cy, cx, cy + dy * 1.2]);
  }
  return { kind, pads, silk, court, label: { x: (court.x0 + court.x1) / 2, y: court.y0 - 1.2 } };
}

/** Yerel noktayı yerleşim dönüşümüne göre çevirir (Circuit.terminalsOf ile aynı yön) */
export function xform(pl, x, y) {
  const a = ((pl.rot | 0) * Math.PI) / 2;
  const ca = Math.round(Math.cos(a));
  const sa = Math.round(Math.sin(a));
  return { x: pl.x + x * ca + y * sa, y: pl.y - x * sa + y * ca };
}

/** Yerleşmiş ayak izinin kart koordinatlarındaki kaplama kutusu */
export function courtOf(pl, fp) {
  const a = xform(pl, fp.court.x0, fp.court.y0);
  const b = xform(pl, fp.court.x1, fp.court.y1);
  return { x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) };
}
