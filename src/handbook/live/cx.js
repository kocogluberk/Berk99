// Karmaşık sayı işlemleri (fazör hesabı)
/** Karmaşık sayı: [re, im] */
export const cx = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => {
    const d = b[0] * b[0] + b[1] * b[1];
    return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
  },
  inv: (b) => cx.div([1, 0], b),
  scale: (a, k) => [a[0] * k, a[1] * k],
  abs: (a) => Math.hypot(a[0], a[1]),
  polar: (r, deg) => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)],
};
