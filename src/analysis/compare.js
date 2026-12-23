// Simülatör sonucu ile ngspice sonucunu karşılaştırma (saf işlevler; ngspice'ı electron/ngspice.cjs çalıştırır).

/** "v(n001) = 1.2e+00" satırları → Map */
export function parseOp(log) {
  const m = new Map();
  for (const x of log.matchAll(/^v\((\w+)\)\s*=\s*([-+0-9.eE]+)/gim)) m.set(x[1].toUpperCase(), Number(x[2]));
  return m;
}

/** wrdata tablosu (wr_singlescale): x, sonra her düğüm için 1 (tran) ya da 2 (ac: re im) sütun */
export function parseTable(text, count, complex) {
  const x = [];
  const y = Array.from({ length: count }, () => []);
  for (const line of String(text || '').split('\n')) {
    const v = line.trim().split(/\s+/).map(Number);
    if (v.length < 1 + count * (complex ? 2 : 1) || v.some((k) => !Number.isFinite(k))) continue;
    x.push(v[0]);
    for (let i = 0; i < count; i++) y[i].push(complex ? Math.hypot(v[1 + 2 * i], v[2 + 2 * i]) : v[1 + i]);
  }
  return { x, y };
}

/** Artan xs üzerinde doğrusal ara değer */
export function interp(xs, ys, x) {
  if (!xs.length || x < xs[0] || x > xs[xs.length - 1] * (1 + 1e-9)) return null;
  let lo = 0;
  let hi = xs.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (xs[m] <= x) lo = m;
    else hi = m;
  }
  const d = xs[hi] - xs[lo];
  return d ? ys[lo] + ((ys[hi] - ys[lo]) * (x - xs[lo])) / d : ys[lo];
}

/** İki eğri arasındaki fark: RMS, en büyük ve %95'lik fark (dik kenarlardaki tek nokta kaymaları p95'e girmez), eğrinin tepe değerine (en az floor) oranla */
export function curveError(x, y, rx, ry, floor = 1e-6) {
  let s = 0;
  let n = 0;
  let max = 0;
  const all = [];
  let pk = 0;
  for (let i = 0; i < x.length; i++) {
    const r = interp(rx, ry, x[i]);
    if (r == null || !Number.isFinite(y[i])) continue;
    const d = Math.abs(y[i] - r);
    s += d * d;
    all.push(d);
    n++;
    max = Math.max(max, d);
    pk = Math.max(pk, Math.abs(r));
  }
  if (!n) return null;
  const k = Math.max(pk, floor);
  return { rms: Math.sqrt(s / n) / k, max: max / k, p95: all.sort((a, b) => a - b)[Math.floor(0.95 * (n - 1))] / k, peak: pk };
}
