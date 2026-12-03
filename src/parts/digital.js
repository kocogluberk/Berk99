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

/** DIP satır yarı aralığı: 0,3" (7,62 mm) gövde → ±0,75 birim; breadboard'da e ve f sıralarına oturur. */
export const DIP_HALF = 0.75;
/** DIP paket terminalleri: n bacak, varsayılan 0,3" satır aralığı (JEDEC MS-001). Pin 1 sol alt. half: satır yarı aralığı (0,6" için 1,5). */
export function dip(names, half = DIP_HALF) {
  const n = names.length;
  const out = [];
  // alt sıra: 1..n/2 soldan sağa (z = +half), üst sıra: n/2+1..n sağdan sola (z = −half)
  for (let i = 0; i < n / 2; i++) out.push({ x: (i - Math.floor((n / 2 - 1) / 2)) * 0.5, z: half, name: names[i], pin: i + 1 });
  for (let i = 0; i < n / 2; i++) out.push({ x: (n / 2 - 1 - i - Math.floor((n / 2 - 1) / 2)) * 0.5, z: -half, name: names[n / 2 + i], pin: n / 2 + i + 1 });
  return out;
}
