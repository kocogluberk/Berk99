// Parça tanımları için ortak yardımcılar ve yarı iletken denklemleri.

export const VT = 0.02585; // 25 °C termal gerilim

/** Simetrik iki uçlu parça terminalleri (yerel x ekseni boyunca). */
export function twoTerm(half, names = ['1', '2']) {
  return [
    { x: -half, z: 0, name: names[0] },
    { x: half, z: 0, name: names[1] },
  ];
}

/** Ölçü aleti / kaynak uçlarının rol renkleri (bağlantı direği, uç diski ve şema için ortak). */
export const TERM_HEX = { red: 0xd42a2a, black: 0x1b1b1d, orange: 0xe2711d, yellow: 0xe6c229, cyan: 0x22c7d8, brown: 0x7a4a24, blue: 0x1d4fb8, gray: 0x9aa0a6 };
/** Alet uçlarının bağlantı direği yüksekliği (birim): kablo direğin tepesine oturur. */
export const POST_Y = 0.6;
/**
 * Uçlara rol rengi ve sahnede basılı kısa etiket ekler: specs[i] = [renk, etiket].
 * Etiketli uçlar sahnede renkli bir bağlantı direği ve zemine basılı adla çizilir.
 */
export function tagTerms(terms, specs) {
  return terms.map((t, i) => (specs[i] ? { ...t, color: TERM_HEX[specs[i][0]] ?? specs[i][0], tag: specs[i][1] } : t));
}

/** Taşmaya karşı korumalı üstel fonksiyon (80'in üstünde doğrusal devam eder). */
export function sexp(a) {
  if (a > 80) return Math.exp(80) * (1 + a - 80);
  return Math.exp(a);
}

/** SPICE pnjlim: Newton adımında p-n eklem gerilimini sınırlar. */
export function pnjlim(vnew, vold, vt, vcrit) {
  if (vnew > vcrit && Math.abs(vnew - vold) > 2 * vt) {
    if (vold > 0) {
      const arg = 1 + (vnew - vold) / vt;
      vnew = arg > 0 ? vold + vt * Math.log(arg) : vcrit;
    } else {
      vnew = vt * Math.log(vnew / vt);
    }
  }
  return vnew;
}

export function vcritOf(Is, nVt) {
  return nVt * Math.log(nVt / (Math.SQRT2 * Is));
}

/**
 * Diyot modeli: p = { Is, nVt, bv?, Isb?, nb? } (bv: ters kırılma gerilimi, zener).
 * Dönüş: { I, G } — anottan katoda akım ve türevi.
 */
export function diodeIV(vd, p) {
  const e = sexp(vd / p.nVt);
  let I = p.Is * (e - 1);
  let G = (p.Is * e) / p.nVt;
  if (p.bv) {
    const eb = sexp(-(vd + p.bv) / p.nb);
    I -= p.Isb * eb;
    G += (p.Isb * eb) / p.nb;
  }
  // GMIN gerçek bir paralel iletkenlik olarak eklenir (yalnız türeve değil akıma da): yalnızca sızıntıyla
  // bağlı düğümlerin gerilimi böylece belirli olur ve Newton gürültüde gezinmez.
  return { I: I + 1e-12 * vd, G: G + 1e-12 };
}

/** Newton sınırlaması uygulanmış diyot gerilimi. */
export function limitDiode(vd, vold, p) {
  let v = pnjlim(vd, vold, p.nVt, p.vcrit);
  if (p.bv) {
    // ters kırılma bölgesi için aynı sınırlamayı aynalanmış gerilime uygula
    const u = pnjlim(-v - p.bv, -vold - p.bv, p.nb, p.vcritb);
    v = -u - p.bv;
  }
  return v;
}

/** Diyot parametrelerini ileri gerilim (Vf, If'de) üzerinden üretir. */
export function diodeParams({ vf = 0.7, ifwd = 0.01, n = 1.8, bv = 0, izt = 0.005, nb = 0.02 }) {
  const nVt = n * VT;
  const Is = ifwd / Math.exp(vf / nVt);
  const p = { Is, nVt, vcrit: vcritOf(Is, nVt) };
  if (bv) Object.assign(p, { bv, Isb: izt, nb, vcritb: vcritOf(izt, nb) });
  return p;
}

/** Diyotu (anot a, katot c) devreye damgalar. st.vd Newton durumunu tutar. */
export function stampDiode(ctx, a, c, st, key, p) {
  const raw = ctx.v(a) - ctx.v(c);
  const old = st[key] ?? 0;
  const vd = limitDiode(raw, old, p);
  if (Math.abs(vd - raw) > 1e-9 + 1e-6 * Math.abs(raw)) ctx.limited = true;
  st[key] = vd;
  const { I, G } = diodeIV(vd, p);
  ctx.g(a, c, G);
  ctx.i(a, c, I - G * vd);
}

export function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

/**
 * Ultrasonik sensörün ECHO çıkışı (≈ 100 Ω): boşta LOW, yankı darbesi boyunca besleme gerilimi.
 * st.echo = { t0, t1 }: ölçüm yapan kütüphane yazar (mcu/libs.js). Darbe, bittiği anı gören ilk adım işlenince
 * (echoDone) silinir; böylece adımdan kısa darbe de devrede en az bir adım HIGH görünür.
 */
export function echoOut(ctx, st, echo, vcc, gnd) {
  const e = st.echo;
  if (e) e.at = ctx.time;
  ctx.g(echo, e && e.at > e.t0 ? vcc : gnd, 1 / 100);
}

/** ECHO veren parçanın commit'i: bitmiş ve çözüme girmiş darbeyi sil. */
export function echoDone(c, st) {
  if (st.echo && st.echo.at >= st.echo.t1) st.echo = null;
}

/**
 * Sayısal türevli genel doğrusal olmayan eleman damgası.
 * fn(v[]) → I[]: her düğümden elemana giren akımlar (toplamı 0 olmalı).
 */
export function stampNumeric(ctx, nodes, fn, v0In) {
  const v0 = v0In || nodes.map((n) => ctx.v(n));
  const I0 = fn(v0);
  const J = nodes.map(() => new Array(nodes.length).fill(0));
  for (let j = 0; j < nodes.length; j++) {
    if (nodes[j] < 0) continue; // toprak / boşta: türev gerekmez
    const h = 1e-6 * Math.max(1, Math.abs(v0[j]));
    const v1 = v0.slice();
    v1[j] += h;
    const I1 = fn(v1);
    for (let k = 0; k < nodes.length; k++) J[k][j] = (I1[k] - I0[k]) / h;
  }
  const Jv0 = J.map((row) => row.reduce((s, x, j) => s + x * v0[j], 0));
  ctx.nl(nodes, I0, J, Jv0);
  return I0;
}

/** Yumuşak minimum (Newton için türevlenebilir). */
export function softmin(a, b, k = 0.05) {
  const m = Math.min(a, b);
  return m - k * Math.log(Math.exp((m - a) / k) + Math.exp((m - b) / k));
}

export function softmax(a, b, k = 0.05) {
  return -softmin(-a, -b, k);
}

// ---------------------------------------------------------------- toleranslar

/** Simülasyon toleransları uygularken true (Simulation ayarlar). */
export const tolerance = { on: false };

function hash01(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

/** Parçanın gerçek değeri: tolerans açıksa id'ye bağlı sabit sapma uygulanır. */
export function actual(c, key) {
  const v = c.props[key];
  if (!tolerance.on || !c.props.tolerance) return v;
  return v * (1 + (c.props.tolerance / 100) * (2 * hash01(`${c.id}:${key}`) - 1));
}
