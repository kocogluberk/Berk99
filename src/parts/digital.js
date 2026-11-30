// Davranışsal (dijital / karma) entegreler için ortak yardımcılar.

export const OUT_R = 40; // Ω — CMOS çıkış direnci

/** Entegre besleme gerilimi (VCC − GND); beslenmiyorsa 0. */
export function supplyV(S, vccT, gndT) {
  if (S.floating(vccT) || S.floating(gndT)) return 0;
  return S.v(vccT) - S.v(gndT);
}

/** Bir girişin mantık seviyesi: 1, 0 ya da null (belirsiz / boşta). */
export function inLevel(S, t, gndT, vcc, prev = 0) {
  if (S.floating(t)) return null;
  const v = S.v(t) - S.v(gndT);
  if (v > 0.7 * vcc) return 1;
  if (v < 0.3 * vcc) return 0;
  return prev;
}

/** Dijital çıkış: HIGH ise VCC'ye, LOW ise GND'ye R üzerinden bağlanır (level null = yüksek empedans). */
export function stampOut(ctx, n, ng, nv, level, R = OUT_R) {
  if (level == null) return;
  ctx.g(n, level ? nv : ng, 1 / R);
}

/** Çıkış değişti mi? (check() döngüsü için) */
export function sameOut(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/** DIP paket terminalleri: n bacak, 0,3" genişlik (breadboard ortasına oturur). Pin 1 sol alt. */
export function dip(names) {
  const n = names.length;
  const half = n / 2;
  const out = [];
  // alt sıra: 1..half soldan sağa (z = +1.5), üst sıra: half+1..n sağdan sola (z = −1.5)
  for (let i = 0; i < half; i++) out.push({ x: (i - Math.floor((half - 1) / 2)) * 0.5, z: 1.5, name: names[i], pin: i + 1 });
  for (let i = 0; i < half; i++) out.push({ x: (half - 1 - i - Math.floor((half - 1) / 2)) * 0.5, z: -1.5, name: names[half + i], pin: half + i + 1 });
  return out;
}
