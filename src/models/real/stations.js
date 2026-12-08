// Ölçü aleti ve kaynak uçlarının "bağlantı istasyonu": renk kodlu küçük bir direk ve zemine basılı uç adı.
// Parça tanımında etiketli (tag) her uç için çizilir; kablo direğin tepesine (termY) oturur, aletin kendi
// prob ucu / timsahı direğin gövdesini tutar. Böylece hangi ucun ne olduğu fareyle üzerine gelmeden okunur.
import * as THREE from 'three';
import { mm, UNIT_MM, M, pbr, at, cylY, decal } from './kit.js';
import { POST_Y } from '../../parts/util.js';

/** Direk üzerinde prob ucunun / timsah ağzının tuttuğu yükseklikler */
export const PROBE_Y = mm(1.7);
export const CROC_Y = mm(0.45);

const inkOf = (hex) => {
  const c = new THREE.Color(hex);
  const l = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
  // koyu roller (siyah, kahverengi) açık gri; diğerleri kendi renginin açık tonu
  return `#${(l < 0.12 ? new THREE.Color(0xe6e8eb) : c.lerp(new THREE.Color(0xffffff), 0.45)).getHexString()}`;
};

/**
 * Etiketli uçlara direk + ad plakası ekler (mergeStatic'ten önce çağrılır).
 * terms: yerel terminaller [{x, z, tag, color, lab?: [dx, dz]}]
 */
export function addStations(g, def, terms) {
  const tagged = terms.filter((t) => t.tag);
  if (!tagged.length) return;
  const H = def.termY ?? POST_Y;
  const brass = M.brass();
  const mats = new Map();
  const colMat = (hex) => {
    if (!mats.has(hex)) mats.set(hex, pbr(hex, { rough: 0.42 }));
    return mats.get(hex);
  };
  // komşu uçlar sıkışıksa plakalar birbirine değmesin
  let pitch = Infinity;
  for (const a of tagged) for (const b of tagged) if (a !== b && Math.abs(a.z - b.z) < 0.4) pitch = Math.min(pitch, Math.abs(a.x - b.x));
  const d = mm(1.9);
  const labels = [];
  for (const t of tagged) {
    const cm = colMat(t.color ?? 0x9aa0a6);
    g.add(at(cylY(mm(1.3), mm(1.6), mm(0.55), cm, 20), t.x, mm(0.275), t.z));
    g.add(at(cylY(mm(0.42), mm(0.42), H - mm(0.5), brass, 12), t.x, mm(0.5) + (H - mm(0.5)) / 2 - 0.06, t.z));
    g.add(at(cylY(mm(0.82), mm(0.82), mm(0.6), cm, 16), t.x, H - 0.06 - mm(0.3), t.z));
    const [dx, dz] = t.lab ?? [0, mm(3.4)];
    labels.push({ x: t.x + dx, z: t.z + dz, w: Math.min(Math.max(mm(3), mm(1.05 * t.tag.length + 1.4)), pitch - mm(0.35)), text: t.tag, ink: inkOf(t.color ?? 0x9aa0a6) });
  }
  // bütün ad plakaları tek baskı (tek çizim çağrısı): zemine yatık, koyu plaka üstünde rol renginde yazı
  const x0 = Math.min(...labels.map((l) => l.x - l.w / 2));
  const x1 = Math.max(...labels.map((l) => l.x + l.w / 2));
  const z0 = Math.min(...labels.map((l) => l.z - d / 2));
  const z1 = Math.max(...labels.map((l) => l.z + d / 2));
  const W = x1 - x0;
  const D = z1 - z0;
  const print = decal(W, D, (ctx, w, h) => {
    const k = w / W;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const l of labels) {
      const cx = (l.x - x0) * k;
      const cz = (l.z - z0) * k;
      const pw = l.w * k;
      const ph = d * k;
      ctx.fillStyle = 'rgba(18,20,23,0.92)';
      ctx.beginPath();
      ctx.roundRect(cx - pw / 2, cz - ph / 2, pw, ph, ph * 0.28);
      ctx.fill();
      ctx.fillStyle = l.ink;
      let size = ph * 0.66;
      ctx.font = `800 ${size}px Arial, Helvetica, sans-serif`;
      const tw = ctx.measureText(l.text).width;
      if (tw > pw * 0.86) {
        size *= (pw * 0.86) / tw;
        ctx.font = `800 ${size}px Arial, Helvetica, sans-serif`;
      }
      ctx.fillText(l.text, cx, cz + size * 0.04);
    }
  }, { px: Math.min(96, 1400 / (Math.max(W, D) * UNIT_MM)) });
  print.rotation.x = -Math.PI / 2;
  print.renderOrder = 1;
  g.add(at(print, (x0 + x1) / 2, 0.012, (z0 + z1) / 2));
}
