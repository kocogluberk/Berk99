// Seviye 30 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l30.js içindedir.
import { plot, sketch, sym, ARROW_DEF } from './kit.js';
import { fmt, NVT, IS, fD, dfD, newtonD, VD1, N2, trapSin, simpSin, eulerV, rk4V, exactV, adcOf, TK, AK, lsq, FIT, lineT, interpT } from './l30.js';

const gaussFig = sketch(
  `${ARROW_DEF}${sym.battery(40, 95, '5 V')}${sym.wire([[40, 70], [40, 30], [70, 30]])}${sym.resistor(95, 30, 'R1')}${sym.dot(130, 30)}${sym.text(130, 20, 'd1', 'sk-p')}${sym.wire([[120, 30], [150, 30]])}${sym.resistor(175, 30, 'R2')}${sym.dot(210, 30)}${sym.text(210, 20, 'd2', 'sk-p')}${sym.wire([[200, 30], [230, 30]])}${sym.resistor(255, 30, 'R3')}${sym.dot(290, 30)}${sym.text(290, 20, 'd3', 'sk-p')}${sym.wire([[280, 30], [290, 30]])}${sym.wire([[130, 30], [130, 70]])}${sym.resistor(130, 95, 'R4', true)}${sym.wire([[130, 120], [130, 160]])}${sym.wire([[210, 30], [210, 70]])}${sym.resistor(210, 95, 'R5', true)}${sym.wire([[210, 120], [210, 160]])}${sym.wire([[290, 30], [290, 70]])}${sym.resistor(290, 95, 'R6', true)}${sym.wire([[290, 120], [290, 160]])}${sym.wire([[40, 120], [40, 160], [370, 160]])}${sym.wire([[290, 30], [320, 30]])}${sym.resistor(345, 30, 'R7')}${sym.wire([[370, 30], [385, 30]])}${sym.text(392, 34, '5 V', 'sk-t', 'start')}${sym.ground(210, 160)}`,
  430,
  185,
);

// ================================================================== konu anlatımı: örneklerin sayıları (hepsi kodla hesaplanır)
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };

/** 4,3·10⁻⁸ biçimi */
const sci = (v, d = 2) => {
  const [m, e] = v.toExponential(d).split('e');
  return `${m.replace('.', ',').replace('-', '−')}·10${String(Number(e)).replace(/[-\d]/g, (c) => SUP[c])}`;
};

const lg = (e) => Math.log10(Math.max(Math.abs(e), 1e-15));

// ---- 30.1 kök bulma
const newtonTrace = (R, v0, n) => {
  const out = [];
  let v = v0;
  for (let k = 0; k < n; k++) {
    const a = fD(v, R);
    const b = dfD(v, R);
    out.push({ v, f: a, d: b, dv: a / b });
    v -= a / b;
  }
  return out;
};

const bisTrace = (R, a, b, n) => {
  const out = [];
  for (let k = 1; k <= n; k++) {
    const c = (a + b) / 2;
    const s = fD(c, R);
    out.push({ k, a, b, c, s });
    if (s > 0) b = c;
    else a = c;
  }
  return out;
};

/** Korumalı Newton (Newton adımı aralıktan kaçarsa ikiye bölme): adım sayısı */
const guardedK = (R, a, b, v) => {
  for (let k = 0; k < 50; k++) {
    const fv = fD(v, R);
    if (fv > 0) b = v;
    else a = v;
    let y = v - fv / dfD(v, R);
    if (y <= a || y >= b) y = (a + b) / 2;
    if (Math.abs(y - v) < 1e-6) return { k: k + 1, v: y };
    v = y;
  }
  return { k: 50, v };
};

const K_R = 470;

const K_ROOT = newtonD(K_R).v;

const K_NT = newtonTrace(K_R, 0.7, 6);

const K_BT = bisTrace(K_R, 0.5, 0.7, 5);

const K_E = K_NT.map((r) => r.v - K_ROOT);

 // e_k = v_k − v*
const K_C = (IS / NVT / NVT) * Math.exp(K_ROOT / NVT) / (2 * dfD(K_ROOT, K_R));

 // f″/(2f′) kökte
const K_N23 = Math.ceil(Math.log2(5 / 1e-6));

const K_V1 = 0.1 - fD(0.1, 1000) / dfD(0.1, 1000);

 // v0 = 0,1 V'tan ilk Newton adımı
const K_K01 = newtonD(1000, 0.1).k;

const K_EST = Math.round((K_V1 - VD1) / NVT);

const K_G = guardedK(1000, 0, 1, 0.1);

const K_FIG_B = bisTrace(1000, 0, 1, 20).map((r) => [r.k, lg(r.c - VD1)]);

const K_FIG_N = newtonTrace(1000, 0.7, 9).map((r, k) => [k, lg(r.v - VD1)]).filter((q, i, a) => i === 0 || a[i - 1][1] > -14);

const K_VCRIT = NVT * Math.log(NVT / (Math.SQRT2 * IS));

const K_GUARD = `// Korumalı Newton: Newton adımı [a, b] dışına kaçarsa ikiye bölmeye düş
float guvenliNewton(float a, float b, float v) {
  for (int k = 0; k < 50; k++) {
    float fv = f(v);
    if (fv > 0) {
      b = v;                     // kök v'nin solunda
    } else {
      a = v;                     // kök v'nin sağında
    }
    float yeni = v - fv / df(v);
    if (yeni <= a || yeni >= b) {
      yeni = (a + b) / 2.0;      // teğet aralıktan kaçtı: ikiye böl
    }
    if (fabs(yeni - v) < 0.000001) {
      return yeni;
    }
    v = yeni;
  }
  return v;
}`;

const tangentFig = (() => {
  const R = 1000;
  const t = newtonTrace(R, 0.7, 2);
  const mA = (v) => 1000 * fD(v, R);
  return plot({
    series: [
      { fn: mA, label: 'f(v) (mA)' },
      { pts: [[t[0].v - t[0].dv, 0], [t[0].v, mA(t[0].v)]], label: 'v₀’daki teğet', dash: true },
      { pts: [[t[1].v - t[1].dv, 0], [t[1].v, mA(t[1].v)]], label: 'v₁’deki teğet', dash: true },
    ],
    x0: 0.55,
    x1: 0.71,
    y0: -10,
    y1: 80,
    xlabel: 'v (V)',
    ylabel: 'f(v) (mA)',
    hlines: [{ y: 0 }],
    marks: [
      { x: t[0].v, y: mA(t[0].v), label: 'v₀' },
      { x: t[1].v, y: mA(t[1].v), label: 'v₁' },
      { x: t[1].v - t[1].dv, y: 0, label: 'v₂' },
    ],
  });
})();

const convFig = plot({
  series: [
    { pts: K_FIG_B, label: 'İkiye bölme' },
    { pts: K_FIG_N, label: 'Newton (v₀ = 0,7 V)' },
  ],
  x0: 0,
  x1: 20,
  y0: -15,
  y1: 0,
  xlabel: 'adım k',
  ylabel: 'log₁₀ |v_k − v*|',
  ticksY: [-15, -12, -9, -6, -3, 0],
});

// ---- 30.2 Gauss eleme
// Örnek 1: 9 V → 1 kΩ → d1; d1–GND 3 kΩ; d1–d2 2 kΩ; d2–GND 6 kΩ
const G_A = [[1 / 1 + 1 / 2 + 1 / 3, -1 / 2], [-1 / 2, 1 / 2 + 1 / 6]];

const G_B = [9, 0];

const G_M = G_A[1][0] / G_A[0][0];

const G_U22 = G_A[1][1] - G_M * G_A[0][1];

const G_C2 = G_B[1] - G_M * G_B[0];

const G_X2 = G_C2 / G_U22;

const G_X1 = (G_B[0] - G_A[0][1] * G_X2) / G_A[0][0];

/** Kısmi pivotlamalı Gauss (3×3 örnek için iz tutar) */
function gaussPiv(A0, b0) {
  const A = A0.map((r) => r.slice());
  const b = b0.slice();
  const n = b.length;
  const log = [];
  for (let k = 0; k < n - 1; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i;
    if (p !== k) {
      [A[p], A[k]] = [A[k], A[p]];
      [b[p], b[k]] = [b[k], b[p]];
    }
    const ms = [];
    for (let i = k + 1; i < n; i++) {
      const m = A[i][k] / A[k][k];
      ms.push(m);
      for (let j = k; j < n; j++) A[i][j] -= m * A[k][j];
      b[i] -= m * b[k];
    }
    log.push({ k, p, ms, A: A.map((r) => r.slice()), b: b.slice() });
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j];
    x[i] = s / A[i][i];
  }
  return { log, x, U: A, c: b };
}

const nf = (v) => String(+v.toFixed(3)).replace('.', ',');

const rowS = (r, b) => `[${r.map(nf).join('; ')} | ${nf(b)}]`;

const P_A = [[0, 2, 1], [1, 1, 1], [2, 1, 3]];

const P_B = [7, 6, 13];

const P = gaussPiv(P_A, P_B);

// Örnek 3: ε pivotu
const EPS = 1e-20;

const NP_Y = (2 - 1 / EPS) / (1 - 1 / EPS);

const NP_X = (1 - NP_Y) / EPS;

const WP_Y = (1 - EPS * 2) / (1 - EPS);

const WP_X = 2 - WP_Y;

const opRows = [3, 10, 100, 1000].map((n) => [String(n), String(Math.round(n ** 3 / 3)), String(Math.round((n * n) / 2)), n === 3 ? 'el hesabı' : n === 10 ? 'küçük devre' : n === 100 ? 'orta boy devre' : 'büyük devre (seyrek yöntem gerekir)']);

const cell = (x, y, s, hl) => `${hl ? `<rect x="${x - 11}" y="${y - 12}" width="22" height="17" rx="3" style="fill:var(--accent);opacity:.25"/>` : ''}${sym.text(x, y, s, 'sk-t')}`;

const matSk = (ox, pat, title, hlCell) => {
  let s = `${sym.text(ox + 30, 22, title, 'sk-p')}<path class="sk-s" d="M${ox - 8} 34 h-4 v66 h4 M${ox + 68} 34 h4 v66 h-4"/>`;
  pat.forEach((row, i) => row.forEach((c, j) => (s += cell(ox + j * 30, 52 + i * 22, c, hlCell && hlCell[0] === i && hlCell[1] === j))));
  return s;
};

const elimFig = sketch(
  `${ARROW_DEF}${matSk(25, [['×', '×', '×'], ['×', '×', '×'], ['×', '×', '×']], 'başlangıç', [0, 0])}${sym.arrow(105, 70, 135, 70, 'k = 0')}${matSk(150, [['×', '×', '×'], ['0', '×', '×'], ['0', '×', '×']], '1. sütun', [1, 1])}${sym.arrow(230, 70, 260, 70, 'k = 1')}${matSk(275, [['×', '×', '×'], ['0', '×', '×'], ['0', '0', '×']], 'üst üçgen')}${sym.text(190, 135, 'vurgulu kutu: sıradaki pivot A[k][k]', 'sk-p')}`,
  380,
  150,
);

const PIV_CODE = `void pivotla(int k) {       // k. sütunda |A[i][k]| en büyük satırı k. satıra al
  int p = k;
  for (int i = k + 1; i < N; i++) {
    if (fabs(A[i][k]) > fabs(A[p][k])) {
      p = i;
    }
  }
  if (p != k) {               // satırları (sağ taraf dahil) değiş tokuş et
    for (int j = 0; j < N; j++) {
      float t = A[k][j];
      A[k][j] = A[p][j];
      A[p][j] = t;
    }
    float t = b[k];
    b[k] = b[p];
    b[p] = t;
  }
}
// ileriEleme() içinde, k döngüsünün başında:  pivotla(k);`;

// ---- 30.3 sayısal integral
const I_T2 = 0.5 * (1 / 2 + Math.exp(0.5) + Math.E / 2);

const I_S2 = (0.5 / 3) * (1 + 4 * Math.exp(0.5) + Math.E);

const I_EX = Math.E - 1;

const I_N = Math.ceil(Math.PI ** 1.5 / Math.sqrt(12e-4));

const I_NERR = 2 - trapSin(I_N);

const I_RMS8 = (() => {
  const v = Array.from({ length: 9 }, (_, i) => 1 + 3 * Math.sin((2 * Math.PI * i) / 8));
  let s = (v[0] ** 2 + v[8] ** 2) / 2;
  for (let i = 1; i < 8; i++) s += v[i] ** 2;
  return { v, rms: Math.sqrt(s / 8) };
})();

const I_NS = (() => {
  let n = 2;
  while (simpSin(n) - 2 >= 1e-4) n += 2;
  return n;
})();

const I_RICH = (4 * trapSin(16) - trapSin(8)) / 3;

const convI = plot({
  series: [
    { pts: [2, 4, 8, 16, 32, 64].map((n) => [Math.log10(n), lg(2 - trapSin(n))]), label: 'Yamuk (eğim −2)' },
    { pts: [2, 4, 8, 16, 32, 64].map((n) => [Math.log10(n), lg(simpSin(n) - 2)]), label: 'Simpson (eğim −4)' },
  ],
  x0: 0.2,
  x1: 1.9,
  y0: -9,
  y1: 0,
  xlabel: 'log₁₀ n',
  ylabel: 'log₁₀ |hata|',
  ticksX: [0.3, 0.6, 0.9, 1.2, 1.5, 1.8],
});

const simpFig = plot({
  series: [
    { fn: (q) => Math.sin(q), label: 'sin x' },
    { fn: (q) => (4 * q * (Math.PI - q)) / Math.PI ** 2, label: 'parabol (n = 2)', dash: true },
  ],
  x0: 0,
  x1: Math.PI,
  y0: 0,
  y1: 1.2,
  xlabel: 'x (rad)',
  ylabel: 'f(x)',
  ticksX: [0, 0.785, 1.571, 2.356, 3.142],
  marks: [{ x: 0, y: 0 }, { x: Math.PI / 2, y: 1 }, { x: Math.PI, y: 0 }],
});

// ---- 30.4 diferansiyel denklem
const E_FE = eulerV(0.025, 0.1, 0.1);

const E_EX = exactV(0.1, 0.1);

const beV = (h, tEnd, tau) => {
  let v = 0;
  for (let i = 0; i < Math.round(tEnd / h); i++) v = (v + (h / tau) * 5) / (1 + h / tau);
  return v;
};

const E_BE = beV(0.25, 1, 0.1);

const E_RK1 = rk4V(0.1, 0.1, 0.1);

/** Simülatörün kondansatör ayrıklaştırması (src/parts/basic.js gearCoef/gearCommit): ilk iki adım geri Euler, sonra BDF2 */
const gearV = (h, tEnd, tau, bdf2 = true) => {
  let x1 = 0;
  let x2 = 0;
  let n2 = false;
  let v = 0;
  for (let i = 0; i < Math.round(tEnd / h); i++) {
    const [a, hc] = bdf2 && n2 ? [1.5, 2 * x1 - 0.5 * x2] : [1, x1];
    v = (hc / h + 5 / tau) / (a / h + 1 / tau);
    x2 = x1;
    x1 = v;
    n2 = i >= 1;
  }
  return v;
};

const E_G2 = gearV(5e-4, 0.1, 0.1) - E_EX;

const E_G1 = gearV(5e-4, 0.1, 0.1, false) - E_EX;

const E_GR = E_G2 / (gearV(2.5e-4, 0.1, 0.1) - E_EX);

 // h yarıya inince hata oranı
const ampFig = plot({
  series: [
    { fn: (q) => Math.abs(1 - q), label: 'ileri Euler |1 − x|' },
    { fn: (q) => 1 / (1 + q), label: 'geri Euler 1/(1 + x)' },
    { fn: (q) => Math.abs(1 - q + (q * q) / 2 - q ** 3 / 6 + q ** 4 / 24), label: 'RK4' },
    { fn: (q) => Math.exp(-q), label: 'tam: e^(−x)', dash: true },
  ],
  x0: 0,
  x1: 3,
  y0: 0,
  y1: 2,
  xlabel: 'x = h/τ',
  ylabel: '|hata çarpanı|',
  hlines: [{ y: 1, label: 'kararlılık sınırı' }],
});

const compFig = sketch(
  `${ARROW_DEF}${sym.wire([[30, 40], [30, 60]])}${sym.cap(30, 85, 'C', true)}${sym.wire([[30, 110], [30, 130]])}${sym.text(30, 30, 'a', 'sk-p')}${sym.text(30, 146, 'b', 'sk-p')}${sym.arrow(80, 85, 130, 85, 'her adımda')}${sym.wire([[180, 40], [300, 40]])}${sym.wire([[180, 130], [300, 130]])}${sym.wire([[200, 40], [200, 60]])}${sym.resistor(200, 85, 'G = a·C/h', true)}${sym.wire([[200, 110], [200, 130]])}${sym.wire([[290, 40], [290, 70]])}<circle class="sk-s" cx="290" cy="85" r="14"/>${sym.arrow(290, 95, 290, 75)}${sym.wire([[290, 100], [290, 130]])}${sym.text(312, 89, 'I_geç', 'sk-t', 'start')}${sym.text(240, 30, 'a', 'sk-p')}${sym.text(240, 146, 'b', 'sk-p')}`,
  380,
  155,
);

// ---- 30.5 eğri uydurma
const F_X = [0, 1, 2, 3];

const F_Y = [1, 3, 4, 8];

const F1 = lsq(F_X, F_Y);

const F_S = F_X.reduce((s, x, i) => s + (F_Y[i] - F1.a * x - F1.b) ** 2, 0);

const F_A27 = adcOf(27);

const F_T27 = interpT(F_A27);

const rNtc = (adc) => 10000 * (1023 / adc - 1);

const F_B2 = Math.log(rNtc(AK[0]) / rNtc(AK[4])) / (1 / (TK[0] + 273.15) - 1 / (TK[4] + 273.15));

// 32 bit float yok olma: ders kitabı formülü ile ortalamadan sapma formülü (Beta verisi)
const F_XB = TK.map((t) => 1 / (t + 273.15));

const F_YB = AK.map((a) => Math.log(rNtc(a)));

const f32 = Math.fround;

const F_NAIVE = (() => {
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < 5; i++) {
    sx = f32(sx + f32(F_XB[i]));
    sy = f32(sy + f32(F_YB[i]));
    sxx = f32(sxx + f32(f32(F_XB[i]) * f32(F_XB[i])));
    sxy = f32(sxy + f32(f32(F_XB[i]) * f32(F_YB[i])));
  }
  const big = f32(5 * sxx);
  const den = f32(big - f32(sx * sx));
  return { big, den, a: f32(f32(5 * sxy) - f32(sx * sy)) / den };
})();

const F_CENT32 = (() => {
  let xo = 0;
  let yo = 0;
  for (let i = 0; i < 5; i++) {
    xo = f32(xo + f32(f32(F_XB[i]) / 5));
    yo = f32(yo + f32(f32(F_YB[i]) / 5));
  }
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < 5; i++) {
    const dx = f32(f32(F_XB[i]) - xo);
    const dy = f32(f32(F_YB[i]) - yo);
    sxy = f32(sxy + f32(dx * dy));
    sxx = f32(sxx + f32(dx * dx));
  }
  return sxy / sxx;
})();

const F_B64 = lsq(F_XB, F_YB).a;

const F_LOST = Math.log10(F_NAIVE.big / F_NAIVE.den);

const residFig = plot({
  series: [{ pts: Array.from({ length: 41 }, (_, i) => [i * 2, lineT(adcOf(i * 2)) - i * 2]), label: 'doğru modelinin hatası' }],
  x0: 0,
  x1: 80,
  y0: -20,
  y1: 4,
  xlabel: 'gerçek T (°C)',
  ylabel: 'T_dogru − T (°C)',
  hlines: [{ y: 0 }],
  vlines: [{ x: 20 }, { x: 40 }],
  marks: TK.map((t) => ({ x: t, y: lineT(adcOf(t)) - t })),
});

export const THEORY = {
  'l30-kok': [
      { h: 'Neden kök bulma?' },
      { box: 'life', text: 'Bu uygulamada diyot ya da transistör içeren her devre, ekranda bir sayı görünmeden önce bir **kök bulma** probleminden geçer. Güneş panelinin en büyük güç noktasını arayan şarj denetleyicisi de aynı işi yapar: f(x) = 0’ı sağlayan x’i arar.' },
      { p: 'Seri diyot–direnç devresinde KVL: **Vs = I·R + V_d**. Diyot akımı Shockley denklemiyle verilir; akımı yerine koyunca bilinmeyen V_d hem üstelin içinde hem dışında kalır. Bu **aşkın (transandant)** denklemin temel fonksiyonlarla yazılmış kapalı çözümü yoktur (tek diyotlu bu özel devre Lambert W adlı özel fonksiyonla yazılabilir, ama ikinci bir diyot ya da transistör eklenince o yol da kapanır); kökü sayısal yöntemle aranır. Devre simülatörleri (SPICE ve bu uygulama) her zaman adımında tam olarak bunu yapar.' },
      { p: 'Denklemi **f(v) = 0** biçimine getirmek ilk adımdır: f, “diyottan geçen akım eksi dirençten gelen akım” yani düğümdeki **KCL artığıdır**. Kökte artık sıfırdır; v kökten büyükse diyot fazla akım çeker ve f > 0, küçükse f < 0 olur. f’nin işareti bize kökün hangi tarafta kaldığını söyler; ikiye bölme bu bilgiyi, Newton ise ek olarak eğimi kullanır.' },
      { formula: 'f(v) = I_s·(e^(v / nV_T) − 1) − (V_s − v) / R = 0', where: `I_s: doyma akımı (A), n: ideallik katsayısı (1…2), V_T = kT/q: ısıl gerilim (≈ 25,85 mV, 27 °C), V_s: kaynak gerilimi, R: seri direnç. 1N4007 modeli: I_s = ${IS.toExponential(2).replace('.', ',')} A, n = 1,9 → nV_T = 1,9 · 25,85 = 49,115 mV. V_s = 5 V, R = 1 kΩ. f’nin birimi amperdir: kökte diyot akımı ile direnç akımı eşittir.` },
      {
        fig: plot({
          series: [
            { fn: (v) => IS * (Math.exp(v / NVT) - 1) * 1000, label: 'Diyot: I_s(e^(v/nV_T) − 1)' },
            { fn: (v) => 5 - v, label: 'Yük doğrusu: (V_s − v)/R' },
          ],
          x0: 0,
          x1: 1,
          y0: 0,
          y1: 8,
          xlabel: 'v (V)',
          ylabel: 'I (mA)',
          marks: [{ x: VD1, y: 5 - VD1, label: `Q: ${fmt(VD1, 3)} V` }],
        }),
        caption: 'Çalışma noktası Q, diyot eğrisi ile yük doğrusunun kesişimidir: f(v) = 0 tam bu noktada sağlanır.',
      },
      { h: 'İkiye bölme (bisection)' },
      { p: 'f sürekli ve f(a)·f(b) < 0 ise [a, b] içinde en az bir kök vardır. Aralığın ortası c hesaplanır; f(c)’nin işaretine göre kökü içeren yarı tutulur. Her adımda aralık **yarıya** iner: yöntem asla ıraksamaz ama yavaştır (doğrusal yakınsama).' },
      { p: '**Neden çalışır?** Ara değer teoremi: sürekli bir fonksiyon negatiften pozitife geçerken sıfırdan geçmek zorundadır. n adım sonra genişlik (b − a)/2ⁿ olur; bunu ε’dan küçük yapmak aşağıdaki koşulu verir. Adım sayısı fonksiyonun biçimine bağlı değildir, önceden kesin bilinir.' },
      { formula: 'n ≥ log₂((b − a) / ε)', where: 'ε: istenen aralık genişliği. [0, 2] V aralığını 1 mV’a indirmek için n = log₂(2000) = 10,97 → 11 adım; her adım yaklaşık bir ikilik basamak (bit) kazandırır.' },
      {
        example: {
          title: 'Örnek 1: R = 470 Ω için ikiye bölme',
          q: 'Diyot 470 Ω üzerinden 5 V’a bağlı. Kökü [0,5; 0,7] V aralığında ikiye bölmeyle ara: ilk beş adımda aralık nasıl daralır? [0; 5] V aralığından 1 µV duyarlığa kaç adımda inilir?',
          given: ['f(v) = I_s·(e^(v/nV_T) − 1) − (5 − v)/470', `I_s = ${sci(IS)} A, nV_T = 49,115 mV`],
          steps: [
            `Başlangıç: f(0,5) = ${sci(fD(0.5, K_R))} A < 0 ve f(0,7) = ${sci(fD(0.7, K_R))} A > 0. İşaret değişiyor, kök aralıkta.`,
            ...K_BT.slice(0, 3).map((r) => `k = ${r.k}: c = ${fmt(r.c, 5)} V, f(c) ${r.s > 0 ? '> 0 → b = c' : '< 0 → a = c'}.`),
            `k = 4 ve 5 aynı biçimde sürer. Beş adım sonra aralık 0,2 V / 2⁵ = ${fmt(6.25, 2)} mV genişliğinde: kök [${fmt(K_BT[4].s > 0 ? K_BT[4].a : K_BT[4].c, 5)}; ${fmt(K_BT[4].s > 0 ? K_BT[4].c : K_BT[4].b, 5)}] V içinde.`,
            `[0; 5] V’tan 1 µV’a: n ≥ log₂(5 / 10⁻⁶) = ${fmt(Math.log2(5e6), 2)} → ${K_N23} adım.`,
          ],
          result: `Gerçek kök ${fmt(K_ROOT, 4)} V. 5 V’luk aralıktan 1 µV’a ${K_N23} adımda, fonksiyon ne olursa olsun garantili inilir.`,
          verify: [K_N23, 23, 0],
        },
      },
      { h: 'Newton–Raphson' },
      { p: 'f, bulunulan noktada teğetiyle değiştirilir ve teğetin sıfırı yeni tahmin olur. Köke yakınken hata her adımda **karesiyle** küçülür (ikinci dereceden yakınsama): doğru basamak sayısı her adımda yaklaşık ikiye katlanır.' },
      { p: '**Türetme:** Taylor açılımı f(v_k + δ) ≈ f(v_k) + f′(v_k)·δ der. Sağ tarafı sıfır yapan düzeltme δ = −f(v_k)/f′(v_k)’dir. Bu, eğriyi v_k’daki teğet doğrusuyla değiştirmek demektir. Teğetin yerine kiriş (iki noktadan geçen doğru) konursa türev gerekmez: kiriş (secant) yöntemi.' },
      { formula: 'v_(k+1) = v_k − f(v_k) / f′(v_k)        f′(v) = (I_s / nV_T)·e^(v / nV_T) + 1/R', where: 'Durdurma ölçütü: |v_(k+1) − v_k| < ε (kodda 1 µV).' },
      { fig: tangentFig, caption: 'R = 1 kΩ, v₀ = 0,7 V: teğet ekseni v₁’de keser, v₁’deki teğet v₂’de. f dışbükey (konveks) olduğu ve v₀ kökün sağında kaldığı için teğetler kökü hiç aşmaz: tahminler hep sağdan iner.' },
      { p: `**Neden karesel?** Taylor’u kalan terimiyle yaz: 0 = f(v*) = f(v_k) + f′(v_k)(v* − v_k) + ½f″(ξ)(v* − v_k)². f′(v_k)’ya bölüp Newton adımını çıkarınca hata e_k = v_k − v* için **e_(k+1) = [f″(ξ) / 2f′(v_k)]·e_k²** kalır. Hata 10⁻³ ise bir sonraki adımda 10⁻⁶ mertebesine iner. Ama bu yalnızca e_k küçükken geçerlidir; uzakta teğet eğriyi temsil etmez ve garanti kalmaz.` },
      {
        example: {
          title: 'Örnek 2: R = 470 Ω için Newton yinelemesi',
          q: 'Aynı 470 Ω’luk devrede Newton’u v₀ = 0,7 V’tan başlat. Her adımdaki v_k ve dv’yi hesapla; son adımlarda hatanın karesiyle küçüldüğünü sayıyla göster.',
          given: ['v₀ = 0,7 V', 'f′(v) = (I_s/nV_T)·e^(v/nV_T) + 1/R'],
          steps: [
            `v₀ = 0,7 V: f = ${sci(K_NT[0].f, 3)} A, f′ = ${fmt(K_NT[0].d, 4)} S → dv = ${fmt(K_NT[0].dv, 5)} V.`,
            ...K_NT.slice(1).map((r, i) => `v${'₁₂₃₄₅'[i]} = ${fmt(r.v, 6)} V, dv = ${sci(r.dv)} V.`),
            `Hatalar e_k = v_k − v*: e₃ = ${sci(K_E[3])}, e₄ = ${sci(K_E[4])}, e₅ = ${sci(K_E[5])} V.`,
            `Oran e₅ / e₄² = ${fmt(K_E[5] / K_E[4] ** 2, 2)} V⁻¹; kökte kuramsal değer f″/(2f′) = ${fmt(K_C, 2)} V⁻¹.`,
          ],
          result: `Kök ${fmt(K_ROOT, 5)} V. İlk adımlar eğrinin dik bölgesinde 40 mV civarında ilerler; köke 5 mV kadar yaklaşınca dv her adımda kabaca karesine iner ve 6. adımda 1 µV’un altına düşer.`,
          verify: [K_NT[5].v - K_NT[5].dv, K_ROOT, 1e-6],
        },
      },
      { fig: convFig, caption: 'R = 1 kΩ, aynı kök: ikiye bölmenin hatası zikzak yapsa da ortalamada adım başına ×½ (log ekseninde ≈ 0,3 birim) iner; Newton önce yavaş, köke yaklaşınca dikleşen bir eğriyle birkaç adımda makine duyarlığına ulaşır.' },
      { table: { head: ['Yöntem', 'Gereken', 'Yakınsama', 'Zayıf yanı'], rows: [['İkiye bölme', 'İşaret değiştiren aralık', 'Doğrusal (adım başına 1 bit)', 'Yavaş'], ['Newton–Raphson', 'Türev + iyi başlangıç', 'İkinci dereceden', 'Kötü başlangıçta yavaşlar ya da ıraksar'], ['Kiriş (secant)', 'İki başlangıç noktası', 'Üstel ≈ 1,62', 'Türev gerekmez; garanti yok']] } },
      { h: 'Kötü başlangıç ve korumalı Newton' },
      { box: 'mistake', text: '**Kötü başlangıç:** v₀ küçükse diyot eğrisi neredeyse yataydır (f′ ≈ 1/R) ve ilk adım tahmini volt mertebesinde ileri fırlatır; oradan geri dönüş adım başına yalnızca ≈ nV_T (49 mV) olur. SPICE bu yüzden eklem gerilimi adımını sınırlar (pnjlim). v₀ = 0 seçilirse ilk adım ≈ 5 V’a gider; gerçek Uno’da 32 bit `float` e^102’yi tutamaz (taşma → `inf`, sonra `nan`).' },
      { box: 'tip', text: 'Simülatörde `float` ve `double` 64 bit hesaplanır; gerçek Uno’da ikisi de 32 bittir (≈ 7 anlamlı basamak). Bu yüzden durdurma toleransını 1 µV’tan küçük seçmenin gerçek kartta anlamı yoktur.' },
      {
        example: {
          title: 'Örnek 3: v₀ = 0,1 V ile adım sayısını önceden kestir',
          q: 'R = 1 kΩ’luk devrede Newton’u v₀ = 0,1 V’tan başlatırsan ilk adım nereye gider ve köke kabaca kaç adımda inersin? Tahminini gerçek sayımla karşılaştır.',
          given: ['R = 1 kΩ', 'v₀ = 0,1 V', 'nV_T = 49,115 mV'],
          steps: [
            `0,1 V’ta e^(0,1/0,0491) ≈ ${fmt(Math.exp(0.1 / NVT), 1)}: diyot akımı ≈ ${sci(fD(0.1, 1000) + (5 - 0.1) / 1000)} A, yok sayılır. f′ ≈ 1/R, teğet neredeyse yük doğrusudur.`,
            `Teğetin sıfırı: v₁ = 0,1 − f/f′ = ${fmt(K_V1, 3)} V. Diyot için çok büyük bir gerilim.`,
            'Orada f ≈ I_s·e^(v/nV_T) ve f′ ≈ f/nV_T olduğundan adım f/f′ ≈ nV_T = 49,1 mV’a sabitlenir: üstel bölgede Newton bir merdivenden basamak basamak iner.',
            `Basamak sayısı ≈ (v₁ − v*)/nV_T = (${fmt(K_V1, 3)} − ${fmt(VD1, 3)}) / 0,0491 ≈ ${K_EST}; köke yaklaşınca birkaç adım daha (karesel bölüm).`,
          ],
          result: `Tahmin ≈ ${K_EST} + birkaç adım; gerçek sayım ${K_K01} adım. Aşağıdaki korumalı Newton aynı başlangıçla ${K_G.k} adımda biter.`,
          verify: [K_K01, K_EST, 0.1],
        },
      },
      { p: '**Korumalı Newton:** kökü içeren [a, b] aralığını tut ve her adımda f’nin işaretine göre daralt. Newton noktası aralığın dışına düşerse reddet, ortayı al. İkiye bölmenin garantisi ile Newton’un hızı birleşir; kütüphanelerdeki Brent yöntemi bu fikrin gelişmiş biçimidir.' },
      { code: K_GUARD },
      { h: 'Simülatörün kendi Newton çözücüsü' },
      { p: 'Bu uygulamanın çözücüsü (src/sim/solver.js) devreyi **değiştirilmiş düğüm analiziyle (MNA)** yazar ve doğrusal olmayan her parçayı Newton adımında **doğrusallaştırır**. Diyot, o anki tahmin v_k’da teğetiyle değiştirilir: G = dI/dv iletkenliği ile ona paralel sabit bir akım kaynağı. Ortaya çıkan doğrusal sistem Gauss elemeyle çözülür (sonraki ders), yeni gerilimlerle diyot yeniden doğrusallaştırılır ve bu tekrarlanır.' },
      { formula: 'i_D ≈ G·v_d + (I(v_k) − G·v_k)        G = (I_s / nV_T)·e^(v_k / nV_T)', where: 'Diyotun Newton eşdeğeri (companion model): bir iletkenlik + bir akım kaynağı. Kirchhoff yasaları bu doğrusal devrede bir kez çözülünce yeni v_(k+1) bulunur; tek bilinmeyenli durumda bu tam olarak senin yazdığın v ← v − f/f′ adımıdır.' },
      {
        list: [
          '**Durma:** her bilinmeyende |Δx| ≤ 1 µV + 10⁻³·|x| (SPICE’ın RELTOL varsayılanı) ve o yinelemede sınırlama yapılmamış olmalı; en çok 100 yineleme.',
          `**Adım sınırlama (pnjlim):** eklem gerilimi v_crit ≈ ${fmt(K_VCRIT, 3)} V’un üstüne 2·nV_T’den büyük bir sıçrama isterse sıçrama v_eski + nV_T·ln(1 + Δv/nV_T) ile kısılır. Örnek 3’teki 5 V’luk fırlama böylece hiç oluşmaz.`,
          '**Yedekler:** yakınsamazsa düğümler önceki çözüme gevşetilen küçük bir iletkenlikle bağlanır (sözde zaman adımı); olmazsa zaman adımı ikiye bölünür (en çok 6 kez). Her düğüme 10⁻¹¹ S (GMIN) eklenir, matris tekil kalmaz.',
        ],
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: '**Türevi yanlış yazmak:** f′ içinde 1/R’yi unutmak ya da e^(v/nV_T) yerine e^v yazmak yöntemi bozmaz ama yavaşlatır: yanlış eğimle Newton yalnızca doğrusal hızda yakınsar, hatta ıraksar. Türevini, küçük bir h ile [f(v + h) − f(v)]/h hesaplayıp karşılaştırarak sına.' },
      { box: 'mistake', text: '**Yalnızca |dv| ile durmak:** katlı kökte adımlar küçülür ama hata adımdan büyük kalabilir. Sağlam kod |f(v)|’yi de denetler ve bir en çok adım sınırı koyar (kodda k < 200).' },
      { box: 'note', title: 'Simülatör ile gerçek kart', text: `Simülatörün C yorumlayıcısında \`float\` ve \`double\` 64 bitlik aynı sayıdır: v₀ = 0 ile e^(4,996/0,0491) ≈ 10⁴⁴ sorunsuz tutulur ve program ${newtonD(1000, 0).k} adımda köke iner. Gerçek Uno’da en büyük \`float\` ≈ 3,4·10³⁸ (e^88,7): aynı kod taşar, inf/nan basar.` },
      { recap: ['Doğrusal olmayan devre denklemi f(v) = 0 (KCL artığı) biçiminde yazılır; f’nin işareti kökün hangi yanda olduğunu söyler.', 'İkiye bölme: işaret değiştiren aralık gerekir, adım başına 1 bit kazanır, adım sayısı ⌈log₂((b − a)/ε)⌉ ile önceden bilinir.', 'Newton–Raphson teğetin sıfırına gider; köke yakınken e_(k+1) ≈ (f″/2f′)·e_k², yani karesel yakınsar.', 'Uzak başlangıçta Newton üstel bölgede adım başına ≈ nV_T iner ya da ıraksar; korumalı Newton ve pnjlim bunu önler.', 'Simülatör her yinelemede diyotu G + akım kaynağı eşdeğeriyle doğrusallaştırır, sistemi Gauss elemeyle çözer ve 1 µV + 10⁻³·|x| ölçütüyle durur.'] },
      {
        check: [
          { q: 'İkiye bölmede f(c) tam sıfır çıkarsa koddaki `if (f(c) > 0)` testi ne yapar, sonuç bozulur mu?', a: 'Sıfır “> 0” değildir, c sol uca (a) atanır. Kök aralığın ucunda kalır, aralık yine yarıya iner; sonuç bozulmaz.' },
          { q: 'R = 1 kΩ devresinde v₀ = 0,7 V için f(v₀)’ın işareti nedir ve ilk Newton adımı v’yi hangi yöne götürür?', a: '0,7 V kökten büyük, diyot dirençten gelenden fazla akım isterdi: f > 0. f′ > 0 olduğundan dv > 0 ve v azalır.' },
          { q: 'Simülatör neden eklem gerilimini Newton adımında sınırlar (pnjlim), senin programın neden buna ihtiyaç duymadan da doğru sonuç verir?', a: 'Büyük sıçrama üstel terimi devleştirir, yinelemeyi uzatır ya da taşırır; sınırlama onu logaritmik kısar. Senin programın 64 bit sayıyla ve 200 adım sınırıyla yavaş da olsa iner; gerçek karttaki 32 bit float taşabilir.' },
          { q: 'Bir kökte f′(v*) = 0 olsaydı (katlı kök) Newton’un yakınsama hızı ne olurdu?', a: 'Doğrusala düşer: e_(k+1)/e_k sabit bir orana (çift katlı kökte ½’ye) yaklaşır, çünkü hata formülündeki 2f′ paydası sıfıra gider.' },
          { q: 'Korumalı Newton’da Newton noktası aralığın dışına düşünce neden doğrudan ortaya geçilir?', a: 'Kökün [a, b] içinde olduğu kesin, dışarıdaki nokta kesinlikle yanlış. Orta nokta aralığı en az yarıya indirir; garanti korunur.' },
        ],
      },
    ],
  'l30-gauss': [
      { h: 'Neden önemli?' },
      { p: 'Simülatör ekranında gördüğün her gerilim, bir **doğrusal denklem sistemi** A·x = b’nin çözümüdür. Üç düğümlü bu devrede sistem 3×3’tür; bir Arduino, birkaç sensör ve modülden oluşan bir projede onlarca, bir tümleşik devrenin SPICE modelinde binlerce bilinmeyen olur. Üstelik doğrusal olmayan bir devrede bu sistem her Newton yinelemesinde (önceki ders), her zaman adımında yeniden kurulup çözülür. Sistemi hızlı ve sayısal olarak güvenli çözmek bu yüzden devre simülasyonunun kalbidir.' },
      { h: 'Düğüm denklemlerinden matrise' },
      { p: 'Her düğüme KCL yazılınca n bilinmeyenli n doğrusal denklem çıkar. Dirençli devrede katsayı matrisi **iletkenlik matrisi G**’dir ve gözle kurulabilir: köşegen eleman o düğüme bağlı **tüm** iletkenliklerin toplamı, köşegen dışı eleman iki düğüm arasındaki iletkenliğin **eksi** işaretlisidir. Sağ taraf, kaynaklardan düğüme giren akımdır.' },
      { fig: gaussFig, caption: 'Üç düğümlü devre: d1, d2, d3 bilinmeyen; kaynak 5 V hem R1 hem R7 üzerinden besliyor.' },
      { p: '**Satır nereden geliyor?** d1’den çıkan akımların toplamı sıfırdır: (V1 − 5)/R1 + (V1 − V2)/R2 + V1/R4 = 0. V1’i içeren terimleri topla: V1·(1/R1 + 1/R2 + 1/R4) − V2·(1/R2) = 5/R1. Bilinen kaynak terimi sağa geçer, böylece G’nin ilk satırı ve i’nin ilk elemanı oluşur. R2 hem d1’in hem d2’nin denkleminde aynı −1/R2 ile göründüğü için matris **simetriktir** (G₁₂ = G₂₁).' },
      { formula: 'G = [ 1/R1+1/R2+1/R4    −1/R2                 0\n      −1/R2                1/R2+1/R3+1/R5    −1/R3\n      0                    −1/R3                 1/R3+1/R6+1/R7 ]\ni = [ V_s/R1,  0,  V_s/R7 ]ᵀ', where: `kΩ ile çalışınca iletkenlik mS, akım mA çıkar. Bu devrede G₁₁ = ${fmt(N2.G[0][0], 4)} mS, G₂₂ = ${fmt(N2.G[1][1], 4)} mS, G₃₃ = ${fmt(N2.G[2][2], 4)} mS.` },
      {
        example: {
          title: 'Örnek 1: İki düğümlü devreyi elle çöz',
          q: '9 V kaynak 1 kΩ üzerinden d1’e bağlı; d1 toprağa 3 kΩ, d2’ye 2 kΩ ile bağlı; d2 toprağa 6 kΩ ile bağlı. G·v = i sistemini kur, Gauss elemeyle V1 ve V2’yi bul ve sonucu başka yoldan sağla.',
          given: ['kΩ → mS, V → mA', 'R_kaynak = 1 kΩ, R_d1 = 3 kΩ, R_12 = 2 kΩ, R_d2 = 6 kΩ'],
          steps: [
            `G₁₁ = 1/1 + 1/3 + 1/2 = ${fmt(G_A[0][0], 4)} mS, G₁₂ = G₂₁ = −0,5 mS, G₂₂ = 1/2 + 1/6 = ${fmt(G_A[1][1], 4)} mS; i = [9; 0] mA.`,
            `Çarpan m = G₂₁/G₁₁ = ${fmt(G_M, 4)}. 2. satır ← 2. satır − m·1. satır: U₂₂ = ${fmt(G_A[1][1], 4)} − (${fmt(G_M, 4)})(−0,5) = ${fmt(G_U22, 4)}, c₂ = 0 − (${fmt(G_M, 4)})·9 = ${fmt(G_C2, 4)}.`,
            `Geri yerine koyma: V2 = ${fmt(G_C2, 4)} / ${fmt(G_U22, 4)} = ${fmt(G_X2, 4)} V; V1 = (9 + 0,5·V2) / ${fmt(G_A[0][0], 4)} = ${fmt(G_X1, 4)} V.`,
            `Sağlama: d2, d1’den 2 k + 6 k bölücüsüyle beslenir: V2 = V1·6/8 = ${fmt(0.75 * G_X1, 4)} V. Aynı sonuç.`,
          ],
          result: `V1 = ${fmt(G_X1, 3)} V, V2 = ${fmt(G_X2, 3)} V. Elemenin tek bir çarpanı vardı; 3×3’te üç, n×n’de ≈ n²/2 çarpan hesaplanır.`,
          verify: [0.75 * G_X1, G_X2, 1e-9],
        },
      },
      { h: 'Gauss eleme' },
      { p: '**İleri eleme:** k. sütunda pivotun (A[k][k]) altındaki her eleman, pivot satırının **m = A[i][k]/A[k][k]** katı o satırdan çıkarılarak sıfırlanır; aynı işlem sağ tarafa da uygulanır. Sonuç üst üçgen bir sistemdir. **Geri yerine koyma:** son denklemde tek bilinmeyen kalır; bulunur, bir üst denklemde yerine konur ve yukarı doğru çıkılır.' },
      { formula: 'x_i = ( b_i − Σ_(j>i) A_ij·x_j ) / A_ii        i = n−1, …, 0', where: 'Eleme ≈ n³/3, geri yerine koyma ≈ n²/2 çarpma ister: n iki katına çıkınca süre 8 katına çıkar.' },
      { p: `Bu devrede ilk çarpan m₂₁ = G₂₁/G₁₁ = ${fmt(N2.G[1][0] / N2.G[0][0], 4)}; eleme sonunda son satır ${fmt(N2.U[2][2], 4)}·V3 = ${fmt(N2.c[2], 4)} olur. V3’ü bu satırdan, V2 ile V1’i geri yerine koymayla bulmak uygulamadaki görevin; sonucu voltmetrelerle karşılaştıracaksın.` },
      { fig: elimFig, caption: 'İleri eleme sütun sütun ilerler: k. adımda pivotun altı sıfırlanır. Sonunda kalan üst üçgen sistem, sondan başa doğru tek tek çözülür.' },
      { p: '**Neden çözüm değişmez?** Bir denklemin katını başka bir denklemden çıkarmak, iki denklemi birlikte sağlayan her x’i yine sağlar: sistem **eşdeğer** kalır. Eleme yalnızca bilinmeyenleri birbirinden ayıracak biçimde denklemleri “yeniden yazar”. Bu yüzden sağ taraf b’ye de **aynı** işlem uygulanmalıdır; yoksa başka bir sistemi çözmüş olursun.' },
      { box: 'mistake', text: '**Sıfır ya da çok küçük pivot:** A[k][k] = 0 ise bölme tanımsızdır; çok küçükse çarpan devleşir ve yuvarlama hatası büyür. Çare **kısmi pivotlama**: sütundaki mutlak değerce en büyük eleman pivot satırına alınır (satır değiş tokuşu). İletkenlik matrisi köşegen baskın olduğundan bu devrede pivotlama gerekmez.' },
      { box: 'tip', title: 'Köşegen baskınlık ne demek?', text: 'Her satırda köşegen elemanın mutlak değeri, aynı satırdaki diğer elemanların mutlak değerleri toplamından küçük değilse (|G_ii| ≥ Σ_(j≠i) |G_ij|) matris köşegen baskındır. Düğüm matrisinde bu kendiliğinden sağlanır: G_ii düğüme dokunan **bütün** iletkenliklerin toplamıdır, köşegen dışındakiler ise yalnız başka düğümlere giden kısmıdır; aradaki fark toprağa ya da kaynağa giden iletkenliktir. Eleme sırasında bu özellik korunur, pivot hiçbir zaman sıfıra yaklaşmaz ve |m| ≤ 1 kalır. Fiziksel anlamı: her düğüm, komşularından çok “kendi” iletkenliğiyle belirlenir.' },
      {
        example: {
          title: 'Örnek 2: Sıfır pivotla karşılaşınca satır değiştir',
          q: 'Sistem: 2y + z = 7, x + y + z = 6, 2x + y + 3z = 13. İlk satırın ilk katsayısı sıfır. Kısmi pivotlamayla çöz.',
          given: [`[A | b] = ${rowS(P_A[0], P_B[0])}, ${rowS(P_A[1], P_B[1])}, ${rowS(P_A[2], P_B[2])}`],
          steps: [
            'k = 0: A[0][0] = 0, m = A[i][0]/0 tanımsız. 1. sütundaki |0|, |1|, |2| içinde en büyüğü 3. satırda: 1. ve 3. satırlar yer değiştirir.',
            `m = ${nf(P.log[0].ms[0])} ve ${nf(P.log[0].ms[1])}: satırlar ${rowS(P.log[0].A[1], P.log[0].b[1])} ve ${rowS(P.log[0].A[2], P.log[0].b[2])} olur.`,
            `k = 1: 2. sütunda |${nf(P.log[0].A[1][1])}| ile |${nf(P.log[0].A[2][1])}| karşılaştırılır; büyük olan alttaki satır pivot olur, satırlar yine yer değiştirir. m = ${nf(P.log[1].ms[0])}: son satır ${rowS(P.log[1].A[2], P.log[1].b[2])}.`,
            `Geri yerine koyma: z = ${nf(P.c[2])} / ${nf(P.U[2][2])} = ${nf(P.x[2])}; y = (${nf(P.c[1])} − ${nf(P.U[1][2])}·z) / ${nf(P.U[1][1])} = ${nf(P.x[1])}; x = (${nf(P.c[0])} − ${nf(P.U[0][1])}·y − ${nf(P.U[0][2])}·z) / ${nf(P.U[0][0])} = ${nf(P.x[0])}.`,
          ],
          result: `x = ${nf(P.x[0])}, y = ${nf(P.x[1])}, z = ${nf(P.x[2])}. Denklemlerin sırası çözümü değiştirmez; satır değiş tokuşu yalnızca hesabı güvenli kılar ve tüm çarpanların |m| ≤ 1 kalmasını sağlar.`,
          verify: [P.x[0] + P.x[1] + P.x[2], 6, 1e-9],
        },
      },
      { code: PIV_CODE },
      {
        example: {
          title: 'Örnek 3: Çok küçük pivotun bedeli',
          q: 'ε = 10⁻²⁰ olmak üzere ε·x + y = 1 ve x + y = 2 sistemini 64 bit kayan noktayla, önce pivotlamadan, sonra pivotlayarak çöz. Gerçek çözüm x ≈ 1, y ≈ 1’dir.',
          given: ['ε = 10⁻²⁰', '64 bit double: ≈ 16 anlamlı basamak'],
          steps: [
            'Pivotsuz: m = 1/ε = 10²⁰. 2. satır: (1 − 10²⁰)·y = 2 − 10²⁰. Her iki tarafta da 1 ve 2, 10²⁰’nin yanında 16 basamağa sığmaz ve yuvarlanıp kaybolur.',
            `y = (−10²⁰)/(−10²⁰) = ${nf(NP_Y)}, ardından x = (1 − y)/ε = ${nf(NP_X)}: x tamamen yanlış.`,
            `Pivotlu: satırlar yer değiştirir, m = ε. 2. satır: (1 − ε)·y = 1 − 2ε → y = ${nf(WP_Y)}, x = 2 − y = ${nf(WP_X)}.`,
          ],
          result: 'Küçük pivot çarpanı devleştirir ve küçük sayıların bilgisi yuvarlamada yok olur. Pivotlamada |m| ≤ 1 olduğundan hata büyütülmez.',
          verify: [WP_X, 1, 1e-9],
        },
      },
      { table: { head: ['Yöntem', 'Tür', 'Ne zaman?'], rows: [['Gauss eleme / LU', 'Doğrudan', 'Küçük–orta, yoğun matris (devre simülatörleri)'], ['Gauss–Seidel, Jacobi', 'Yinelemeli', 'Çok büyük, seyrek, köşegen baskın sistemler'], ['Cramer kuralı', 'Determinant', 'Yalnız 2×2, 3×3 el hesabı (n! işlem)']] } },
      { box: 'tip', text: 'C’de `1 / 2` tamsayı bölmesidir ve **0** verir; `1 / R2` ifadesinde R2 `float` olduğu için bölme ondalıklıdır. Sabitleri `1.0` biçiminde yazmak bu tuzağı önler.' },
      { h: 'Simülatörün içindeki Gauss eleme' },
      { p: 'Simülatörün çözücüsü (src/sim/solver.js) senin yazdığın algoritmanın aynısını, **kısmi pivotlamayla** kullanır. Matris değiştirilmiş düğüm analiziyle (MNA) kurulur: her düğüm için bir KCL satırı, ayrıca her gerilim kaynağı için bir satır ve bir bilinmeyen (kaynağın akımı) eklenir. Kaynak satırında yalnızca ±1’ler vardır ve **köşegeni sıfırdır**; senin düğüm matrisinin köşegen baskınlığı burada yoktur. Pil, güç kaynağı ve sinyal jeneratörü böyle girdiği için pivotlama simülatörde zorunludur. (Arduino’nun 5 V ucu ise 0,05 Ω iç dirençli bir Norton eşdeğeri, yani iletkenlik + akım kaynağı olarak girer; bu dersin devresinde kaynak satırı yoktur.)' },
      {
        list: [
          'Doğrusal devrede sistem bir kez çözülür; diyot, transistör gibi parçalar varsa matris her Newton yinelemesinde yeniden kurulup yeniden çözülür.',
          'Her düğümün köşegenine 10⁻¹¹ S (GMIN) eklenir: hiçbir yere bağlanmamış bir düğüm bile matrisi tekil yapmaz.',
          'Bir kablo 1 mΩ (1000 S), bir voltmetre 10 MΩ (10⁻⁷ S): aynı matriste 10¹⁰ kat farklı sayılar yan yana durur. 64 bitlik double’ın ≈ 16 basamağı bunu taşır; 32 bitlik float’ın ≈ 7 basamağı taşımazdı.',
          'MNA matrisleri seyrektir (çoğu eleman sıfır): çözücü, pivot satırının son sıfır olmayan sütunundan sonrasını atlar. Büyük SPICE programları bunun yerine özel seyrek LU yöntemleri kullanır.',
        ],
      },
      { table: { head: ['n (bilinmeyen)', 'Eleme ≈ n³/3', 'Geri koyma ≈ n²/2', 'Örnek'], rows: opRows } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: '**Sağ tarafı unutmak:** `b[i] = b[i] - m * b[k]` satırı atlanırsa U doğru çıkar ama c yanlış olur ve çözüm sessizce yanlış gelir. Sonucu her zaman kalan r = b − A·x ile sına; bunun için **eleme öncesi** A ve b’nin bir kopyası gerekir, çünkü eleme onları yerinde değiştirir.' },
      { box: 'mistake', text: '**Geri yerine koymada sıra:** i döngüsü yukarıdan aşağı (i = 0’dan) koşarsa x[j] değerleri henüz hesaplanmamışken (0 iken) kullanılır. Döngü i = N − 1’den 0’a inmeli, iç döngü yalnızca j > i elemanlarını toplamalıdır.' },
      { box: 'note', title: 'Gerçek dünyayla fark', text: 'Düğüm gerilimlerini gerçek devrede ölçerken direnç toleransları (%1–%5) sonucu hesaptan saptırır; simülatörde dirençler varsayılan olarak tam yazılı değerlerindedir, bu yüzden hesap ve ölçüm milivolt içinde uyuşur. Voltmetrelerin 10 MΩ iç direnci ise her iki ortamda da düğümü çok az yükler.' },
      { recap: ['Düğüm analizinde G·v = i: köşegen düğüme dokunan iletkenliklerin toplamı, köşegen dışı −(ortak iletkenlik); G simetriktir.', 'Gauss eleme denklemleri eşdeğer kalacak biçimde birleştirir: ileri eleme üst üçgen yapar, geri yerine koyma sondan başa çözer.', 'Maliyet ≈ n³/3 çarpma: bilinmeyen sayısı iki katına çıkınca süre sekiz katına çıkar.', 'Sıfır ya da küçük pivot için kısmi pivotlama gerekir; MNA’daki gerilim kaynağı satırları bunu simülatörde zorunlu kılar.', 'Çözümü kalan r = b − A·x ile sına; 32 bit float’ta iletkenlikler arasındaki büyük oranlar basamak kaybettirir.'] },
      {
        check: [
          { q: 'Bu devreden R3’ü sökersen (d2 ile d3 arası açılır) G matrisinde hangi elemanlar değişir?', a: 'G₂₂ ve G₃₃’ten 1/R3 düşer, G₂₃ = G₃₂ = 0 olur. Matris blok köşegen hâle gelir: d3’ün denklemi d1–d2’den bağımsız çözülebilir.' },
          { q: `n = 200 bilinmeyenli bir sistemde eleme kabaca kaç çarpma ister? n = 100’e göre kaç kat?`, a: `200³/3 ≈ ${fmt(200 ** 3 / 3 / 1e6, 2)} milyon çarpma; (200/100)³ = 8 kat.` },
          { q: 'Düğüm matrisinde pivotlama gerekmezken simülatörün MNA matrisinde neden gerekir?', a: 'Gerilim kaynağı satırlarında köşegen sıfırdır (satırda yalnızca ±1’ler vardır). Pivotsuz eleme bu satıra gelince sıfıra böler.' },
          { q: 'Örnek 2’deki sistemi denklemlerin sırasını değiştirmeden pivotsuz çözmeye çalışırsan ilk satırda ne olur?', a: 'A[0][0] = 0 olduğu için m = A[1][0]/0 → float’ta sonsuz (inf), sonraki işlemlerde inf − inf = nan çıkar ve tüm çözüm bozulur.' },
        ],
      },
    ],
  'l30-integral': [
      { h: 'Neden önemli?' },
      { p: 'Evdeki elektrik sayacı faturanı **enerjiyle**, yani gücün zaman integraliyle (∫p dt) keser. Telefonunun pil yüzdesi, pilden çekilen akımın integralinden (∫i dt, coulomb sayma) gelir. Multimetrenin “gerçek RMS” göstergesi v²’nin integralini alır. Bunların hiçbirinde integral formülle alınmaz: elde yalnızca düzenli aralıklarla alınmış **ölçüm örnekleri** vardır ve integral bu sayılardan hesaplanır.' },
      { h: 'Alanı örneklerden bulmak' },
      { p: 'Mikrodenetleyici bir sinyali sürekli göremez; yalnızca h aralıklı **örnekleri** vardır. Ortalama, RMS, enerji, yük (∫i dt) gibi büyüklüklerin hepsi integraldir ve bu örneklerden yaklaşık hesaplanır. İki örnek arasını doğruyla birleştirmek **yamuk**, üç örnekten parabol geçirmek **Simpson** kuralını verir.' },
      { formula: 'Yamuk:    ∫ f dx ≈ h·[ f₀/2 + f₁ + f₂ + … + f_(n−1) + f_n/2 ]\nSimpson:  ∫ f dx ≈ (h/3)·[ f₀ + 4f₁ + 2f₂ + 4f₃ + … + 4f_(n−1) + f_n ]', where: 'h = (b − a)/n. Simpson için n **çift** olmalıdır (aralıklar ikişer ikişer parabolle kaplanır).' },
      {
        fig: plot({
          series: [
            { fn: (q) => Math.sin(q), label: 'sin x' },
            { pts: [0, 1, 2, 3, 4].map((i) => [(i * Math.PI) / 4, Math.sin((i * Math.PI) / 4)]), label: 'yamuk (n = 4)', dash: true },
          ],
          x0: 0,
          x1: Math.PI,
          y0: 0,
          y1: 1.2,
          xlabel: 'x (rad)',
          ylabel: 'f(x)',
          ticksX: [0, 0.785, 1.571, 2.356, 3.142],
          marks: [1, 2, 3].map((i) => ({ x: (i * Math.PI) / 4, y: Math.sin((i * Math.PI) / 4) })),
        }),
        caption: `∫₀^π sin x dx = 2. Dört yamuk eğrinin altında kalır: ${fmt(trapSin(4), 4)}. Aynı beş örnekle Simpson ${fmt(simpSin(4), 4)} verir.`,
      },
      { h: 'Formüller nereden geliyor?' },
      { p: '**Yamuk:** iki komşu örnek f_i ve f_(i+1) arasını doğruyla birleştir. Altındaki şerit bir yamuktur, alanı h·(f_i + f_(i+1))/2. Tüm şeritleri topla: iç noktalar iki şeride birden ait olduğu için katsayıları 1, iki uç nokta yalnız birer şeride ait olduğu için ½ olur.' },
      { p: '**Simpson:** üç örneğe (x = −h, 0, h) bir parabol p(x) = A + Bx + Cx² oturt. ∫ p dx (−h’den h’ye) = 2Ah + 2Ch³/3; tek dereceli Bx terimi simetrik aralıkta sıfırlanır. f₋₁ + f₁ = 2A + 2Ch² ve A = f₀ olduğundan Ch² = (f₋₁ − 2f₀ + f₁)/2 bulunur; yerine koyunca alan **(h/3)·(f₋₁ + 4f₀ + f₁)** çıkar. Her parabol iki aralığı kapladığı için n çift olmalıdır; ortadaki noktalar 4, parabollerin birleştiği noktalar 2 katsayısını alır.' },
      { fig: simpFig, caption: `n = 2 (tek parabol): parabol 0, π/2 ve π’den geçer. Alanı (π/6)·(0 + 4 + 0) = ${fmt(simpSin(2), 4)}; aynı üç noktayla yamuk ${fmt(trapSin(2), 4)} verir.` },
      { h: 'Kesme hatası' },
      { formula: 'E_yamuk ≈ −(b − a)·h²·f″(ξ) / 12        E_Simpson ≈ −(b − a)·h⁴·f⁗(ξ) / 180', where: 'h yarıya inerse yamuk hatası 4’e, Simpson hatası 16’ya bölünür. Bu, yöntemin bıraktığı **kesme** hatasıdır; sayıların sonlu basamakla tutulmasından gelen **yuvarlama** hatasından ayrıdır.' },
      { table: { head: ['n', 'Yamuk', 'Hata', 'Simpson', 'Hata'], rows: [4, 8, 16].map((n) => [String(n), fmt(trapSin(n), 5), fmt(2 - trapSin(n), 5), fmt(simpSin(n), 5), fmt(simpSin(n) - 2, 5)]) } },
      { p: '**Neden h² ve h⁴?** Taylor açılımıyla tek bir yamuk şeridinin hatası −h³·f″/12 bulunur. [a, b] aralığında (b − a)/h şerit olduğundan toplam hata (b − a)·h²·f″/12 olur: bir h kuvveti şerit sayısına “harcanır”. Simpson’da simetri yüzünden üçüncü dereceden terim de sadeleşir; parabol kübik bir fonksiyonu bile tam integre eder. Hata bu yüzden dördüncü türevle ve h⁴ ile orantılıdır.' },
      { fig: convI, caption: 'Log–log ölçekte hata: n her ikiye katlandığında (log₁₀ n’de +0,3) yamuk hatası 0,6, Simpson hatası 1,2 birim iner. Eğimler −2 ve −4, yani yöntemlerin dereceleri.' },
      { p: `**Richardson ekstrapolasyonu:** hatanın h² ile orantılı olduğunu bildiğimize göre iki yamuk sonucu birleştirip baş hata terimini yok edebiliriz: (4·T(h) − T(2h))/3. n = 16 ve 8 ile (4·${fmt(trapSin(16), 6)} − ${fmt(trapSin(8), 6)})/3 = ${fmt(I_RICH, 6)} çıkar; bu tam olarak n = 16’lık Simpson sonucudur. Simpson, yamuğun Richardson ile iyileştirilmiş hâlidir.` },
      {
        example: {
          title: 'Örnek 1: ∫₀¹ eˣ dx, yalnız üç örnekle',
          q: 'f(x) = eˣ fonksiyonunu [0, 1] aralığında n = 2 aralıkla (x = 0; 0,5; 1) yamuk ve Simpson kurallarıyla integre et. Tam değer e − 1’dir. Hataları karşılaştır.',
          given: ['h = 0,5', `f₀ = 1, f₁ = e^0,5 = ${fmt(Math.exp(0.5), 5)}, f₂ = e = ${fmt(Math.E, 5)}`],
          steps: [
            `Yamuk: 0,5·(1/2 + ${fmt(Math.exp(0.5), 5)} + ${fmt(Math.E, 5)}/2) = ${fmt(I_T2, 5)}.`,
            `Simpson: (0,5/3)·(1 + 4·${fmt(Math.exp(0.5), 5)} + ${fmt(Math.E, 5)}) = ${fmt(I_S2, 5)}.`,
            `Tam: e − 1 = ${fmt(I_EX, 5)}. Yamuk hatası ${fmt(I_T2 - I_EX, 5)}, Simpson hatası ${fmt((I_S2 - I_EX) * 1e4, 2)}·10⁻⁴.`,
            'eˣ dışbükey olduğu için kirişler eğrinin üstünde kalır: yamuk her zaman fazla bulur.',
          ],
          result: `Aynı üç örnekle Simpson ${fmt((I_T2 - I_EX) / (I_S2 - I_EX), 0)} kat daha doğru. Fazladan tek bir çarpma ve toplama bedeline.`,
          verify: [I_S2, I_EX, 1e-3],
        },
      },
      {
        example: {
          title: 'Örnek 2: Hedef hataya göre aralık sayısı seç',
          q: '∫₀^π sin x dx integralini yamuk kuralıyla 10⁻⁴’ten küçük hatayla hesaplamak için en az kaç aralık gerekir? Hata formülünü kullan, sonra gerçek hatayla sına.',
          given: ['|f″| = |sin x| ≤ 1', 'b − a = π', 'h = π/n'],
          steps: [
            '|E| ≤ (b − a)·h²·max|f″|/12 = π·(π/n)²/12 = π³/(12·n²).',
            `π³/(12·n²) ≤ 10⁻⁴ → n ≥ √(π³/(12·10⁻⁴)) = ${fmt(Math.PI ** 1.5 / Math.sqrt(12e-4), 1)} → n = ${I_N}.`,
            `Sınama: n = ${I_N} ile gerçek hata ${fmt(I_NERR * 1e5, 2)}·10⁻⁵.`,
          ],
          result: `${I_N} aralık yeter; gerçek hata sınırdan küçüktür, çünkü formül f″’nün en büyük değerini kullanır (kötü durum kestirimi). Simpson aynı hedefe ${I_NS} aralıkla ulaşır.`,
          verify: [I_NERR, 1e-4, 0.5],
        },
      },
      { h: 'Ortalama ve RMS' },
      { formula: 'V_ort = (1/T)·∫ v dt        V_rms = √[ (1/T)·∫ v² dt ]', where: 'T: pencere süresi. RMS’in fiziksel anlamı: bir dirençte aynı ortalama gücü (ısıyı) üreten DC gerilimdir, çünkü P = v²/R’nin ortalaması V_rms²/R’dir. Pencere T tam periyot(lar) olmalıdır. DC kayması V₀ ve tepe genliği V_m olan sinüs için V_rms = √(V₀² + V_m²/2).' },
      { box: 'tip', text: 'Periyodik bir sinyal **tam periyot** üzerinde eşit aralıklı örneklenirse yamuk kuralı beklenenden çok daha doğrudur: uç düzeltme terimleri birbirini götürür. Bu yüzden 20 örnekle bile ortalama neredeyse tam çıkar; hatayı belirleyen ADC’nin 4,9 mV’luk adımıdır.' },
      { box: 'mistake', text: 'Pencere tam periyot değilse (ör. 25 Hz’lik sinyalde 20 ms = yarım periyot) ortalama ve RMS yanlış çıkar. Ölçü aletleri bu yüzden pencereyi şebeke periyodunun tam katı seçer.' },
      {
        example: {
          title: 'Örnek 3: Sekiz örnekten RMS',
          q: 'v(t) = 1 V + 3 V·sin(ωt) sinyali bir periyot boyunca eşit aralıklı 8 aralıkla (9 örnek) örnekleniyor. v²’yi yamuk kuralıyla integre edip RMS’i bul ve kuramsal değerle karşılaştır.',
          given: ['V₀ = 1 V, V_m = 3 V', 'h = T/8', `örnekler: ${I_RMS8.v.map((q) => fmt(q, 3)).join(' · ')} V`],
          steps: [
            `Kareler: ${I_RMS8.v.map((q) => fmt(q * q, 3)).join(' · ')}.`,
            '(1/T)·∫ v² dt ≈ (1/8)·[v₀²/2 + v₁² + … + v₇² + v₈²/2]; T sadeleşir, h/T = 1/8.',
            `RMS = √(ortalama kare) = ${fmt(I_RMS8.rms, 4)} V.`,
            `Kuram: √(V₀² + V_m²/2) = √(1 + 4,5) = ${fmt(Math.sqrt(5.5), 4)} V.`,
          ],
          result: 'Yalnızca 9 örnekle sonuç kuramsal değerle aynı: tam periyotta eşit aralıklı yamuk kuralı sinüsün karesi gibi düşük frekanslı periyodik fonksiyonlar için tam sonuç verir.',
          verify: [I_RMS8.rms, Math.sqrt(5.5), 1e-9],
        },
      },
      { h: 'Simülatörde ve kartta' },
      { p: 'Multimetrenin V∿ kademesi de bir sayısal integral yapar: simülatör her zaman adımında v²·Δt’yi biriktirir ve son 0,1 s’lik pencerenin ortalamasının karekökünü gösterir (src/parts/instruments.js). Bu dikdörtgen (adım sonu) kuralıdır; 50 Hz’de pencere tam beş periyot olduğu için, yukarıdaki nedenle yamuk kadar doğrudur. Senin programın ise A0’ı 1 ms’de bir okur ve aynı integrali yamuk/Simpson ile hesaplar.' },
      {
        list: [
          'Sinyal kaynağı varken simülatörün zaman adımı en çok periyodun 1/40’ıdır: 50 Hz için 0,5 ms. 1 ms’lik örnekler bu adımların üstüne düşer.',
          '`analogRead` gerilimi 0…1023 aralığına **yuvarlar** (adım 5/1023 ≈ 4,9 mV). Bu nicemleme, Simpson’ın kesme hatasından çok daha büyüktür ve sonucun son basamağını belirler.',
          '`micros()` mikrosaniyeye aşağı yuvarlanmış zamandır; bekleme döngüsü örnekleri 1 ms’lik ızgaraya oturtur.',
        ],
      },
      { box: 'mistake', title: 'Gizli tamsayı taşması', text: 'Örnekleme döngüsündeki `i * 1000UL` ifadesindeki `UL` süs değildir. Uno’da `int` 16 bittir (en çok 32 767): `i * 1000` int olarak hesaplanır ve i ≥ 33 için taşar. Simülatör bu ara çarpımı taşırmaz (yalnızca bir `int` değişkene atanırken 16 bite sarar), bu yüzden hata simülasyonda görünmez ama gerçek kartta bekleme süreleri saçmalar.' },
      { box: 'mistake', text: 'Simpson için aralık sayısı **çift** olmalı. N = 21 aralık seçersen son aralık hiçbir parabolle kaplanmaz (kodun ağırlık deseni 4, 2, 4, … son noktada yanlış biter) ve pencere de 21 ms olur: hem yöntem hem periyot bozulur.' },
      { recap: ['İntegral, örneklerden hesaplanır: yamuk komşu örnekleri doğruyla, Simpson üçlü örnekleri parabolle birleştirir.', 'Yamuk hatası ∝ h²·f″, Simpson hatası ∝ h⁴·f⁗; Simpson n çift olmalıdır ve kübiklere kadar tamdır.', 'Richardson: (4·T(h) − T(2h))/3 baş hata terimini siler ve Simpson’ı verir.', 'Ortalama ve RMS birer integraldir; periyodik sinyal tam periyotta eşit aralıklı örneklenirse yamuk kuralı çok doğrudur.', 'Pratikte sonucu ADC nicemlemesi ve pencere seçimi belirler; simülatörün multimetresi de v²·Δt toplayarak RMS hesaplar.'] },
      {
        check: [
          { q: 'Simpson kuralını f(x) = x³ için [0, 2] aralığında n = 2 ile uygula. Sonuç tam mı?', a: 'h = 1: (1/3)·(0 + 4·1 + 8) = 4. Tam değer 2⁴/4 = 4. Simpson kübik polinomlar için tamdır.' },
          { q: 'Yamuk kuralı hangi fonksiyonlar için hiç kesme hatası yapmaz, neden?', a: 'Doğrusal fonksiyonlar için: f″ = 0, yani kiriş eğrinin kendisidir.' },
          { q: 'Bir akım sensörü 10 ms’de bir okunuyor. Bir saatlik kaydın yamuk integrali neyi verir, birimi nedir?', a: 'Toplam yükü, ∫i dt: amper·saniye = coulomb (3600’e bölünce A·h). Pilden çekilen yükü sayan “coulomb sayacı” budur.' },
          { q: 'Aynı 20 ms’lik pencereyi 1 ms yerine 2 ms’de bir (10 aralık) örnekleseydin RMS’in doğruluğu belirgin biçimde düşer miydi?', a: 'Hayır, pek düşmez: tam periyotta eşit aralıklı örneklemede yamuk kuralı sinüsün karesi için hâlâ tamdır. Sınırlayan ADC nicemlemesi olur; ancak sinyalde yüksek harmonikler varsa örnek sayısı önem kazanır.' },
        ],
      },
    ],
  'l30-euler': [
      { h: 'Neden önemli?' },
      { p: 'Bu uygulamada **Başlat** düğmesine bastığında kondansatörler dolar, motorlar hızlanır, drone havalanır. Bunların hepsi diferansiyel denklemdir ve hiçbiri formülle çözülmez: simülatör zamanı küçük adımlara böler ve her adımda “şimdiki durumdan bir sonrakine” geçer. Hangi geçiş kuralını seçtiğin hem doğruluğu hem de çözümün **patlayıp patlamayacağını** belirler.' },
      { h: 'Başlangıç değer problemi' },
      { p: 'Kondansatör akımı i = C·dv/dt ve dirençten geçen akım (V_s − v)/R eşitlenince birinci derece diferansiyel denklem çıkar. Bu denklemin kapalı çözümü bilinir (üstel), ama doğrusal olmayan ya da çok elemanlı devrelerde bilinmez; simülatörler zamanı h adımlarına bölüp çözümü **adım adım** ilerletir.' },
      { formula: 'dv/dt = f(v) = (V_s − v) / τ,   v(0) = 0,   τ = R·C        Tam çözüm: v(t) = V_s·(1 − e^(−t/τ))', where: 'R = 10 kΩ, C = 10 µF → τ = 0,1 s. t = τ’da v, V_s’nin %63’üne ulaşır.' },
      { p: '**Denklem nereden geliyor?** Kondansatör düğümünde KCL: dirençten gelen akım (V_s − v)/R, kondansatörün akımı C·dv/dt’ye eşittir. Her iki yanı C’ye bölünce dv/dt = (V_s − v)/(RC) olur. Sağ taraf yalnızca **şimdiki** v’ye bağlıdır: v’yi bilen, eğimi de bilir. Sayısal yöntemlerin hepsi bu eğimi kullanarak bir sonraki v’yi tahmin eder; farkları eğimi nerede ve kaç kez ölçtükleridir.' },
      { h: 'Euler yöntemi' },
      { formula: 'v_(n+1) = v_n + h·f(v_n)', where: 'Eğim adım boyunca sabit sayılır. Adım başına hata ∝ h², toplam (küresel) hata ∝ h: **1. derece** yöntem.' },
      { box: 'tip', text: 'Sezgi: Euler, bir arabanın şu anki hızına bakıp “h saniye boyunca bu hızla giderim” demektir. RC devresinde eğim (V_s − v)/τ, kondansatör doldukça azalır; Euler adımın tamamında başlangıçtaki (büyük) eğimi kullandığı için her adımda biraz fazla yükselir. τ = R·C ise devrenin “tepki süresidir”: kondansatörün, başlangıçtaki eğimle gitseydi V_s’ye ulaşacağı süre. h’yi τ’ya göre seçmek bu yüzden doğaldır (h/τ boyutsuzdur).' },
      { p: '**Türetme ve hata:** Taylor açılımı v(t + h) = v(t) + h·v′(t) + (h²/2)·v″(ξ) der. İlk iki terimi tutmak Euler’dir; atılan (h²/2)·v″ terimi adım başına **yerel hatadır**. t anına ulaşmak için t/h adım atıldığından hatalar birikir ve (t/h)·h² ∝ h kalır. h’yi yarıya indirmek hatayı ancak yarıya indirir; bedel iki kat adımdır.' },
      {
        fig: plot({
          series: [
            { fn: (t) => exactV(t, 0.1), label: 'Tam çözüm' },
            { pts: [0, 1, 2, 3, 4, 5, 6].map((i) => [i * 0.05, eulerV(0.05, i * 0.05, 0.1)]), label: 'Euler h = 0,05 s', dash: true },
            { pts: [0, 1, 2].map((i) => [i * 0.15, eulerV(0.15, i * 0.15, 0.1)]), label: 'Euler h = 0,15 s', dash: true },
          ],
          x0: 0,
          x1: 0.3,
          y0: 0,
          y1: 8,
          xlabel: 't (s)',
          ylabel: 'v (V)',
          hlines: [{ y: 5, label: 'V_s' }],
        }),
        caption: 'Euler, eğimi adımın başında alır: h büyüdükçe çözüm tam eğrinin üstüne taşar; h > τ olunca hedefi aşıp salınır.',
      },
      {
        example: {
          title: 'Örnek 1: h = τ/4 ile Euler',
          q: 'Aynı RC devresinde (τ = 0,1 s, V_s = 5 V, v(0) = 0) Euler’i h = 0,025 s ile dört adım çalıştır. v(0,1 s)’yi tam çözümle karşılaştır.',
          given: ['h/τ = 0,25', 'v_(n+1) = v_n + 0,25·(5 − v_n)'],
          steps: [
            'Yineleme v_(n+1) = 0,75·v_n + 1,25 biçimindedir; V_s’ye uzaklık her adımda 0,75 ile çarpılır: 5 − v_n = 5·0,75ⁿ.',
            `v₁ = 1,25 V, v₂ = ${fmt(eulerV(0.025, 0.05, 0.1), 4)} V, v₃ = ${fmt(eulerV(0.025, 0.075, 0.1), 4)} V, v₄ = ${fmt(E_FE, 4)} V.`,
            `Tam: 5·(1 − e⁻¹) = ${fmt(E_EX, 4)} V. Hata ${fmt(E_FE - E_EX, 4)} V (%${fmt((100 * (E_FE - E_EX)) / E_EX, 1)}).`,
            'Neden fazla? Doğru çarpan e^(−h/τ) = 0,7788 iken Euler 1 − h/τ = 0,75 kullanır: uzaklık her adımda biraz fazla küçülür.',
          ],
          result: `Euler v(0,1 s) = ${fmt(E_FE, 3)} V verir, tam değerin %${fmt((100 * (E_FE - E_EX)) / E_EX, 0)} üstünde. Hatayı %1’e indirmek için h’yi kabaca 8 kat daha küçültmek gerekir.`,
          verify: [E_FE, 5 * (1 - 0.75 ** 4), 1e-9],
        },
      },
      { h: 'Kararlılık' },
      { formula: 'e_(n+1) = (1 − h/τ)·e_n      →      |1 − h/τ| < 1   ⇔   h < 2τ', where: 'e = v − V_s. h > 2τ ise hata her adımda büyür ve işaret değiştirir: çözüm fiziksel olmayan biçimde ıraksar. τ’su çok küçük elemanlar içeren (katı / stiff) devrelerde bu sınır açık yöntemleri kullanışsız kılar; SPICE bu yüzden örtük (geri Euler, yamuk) yöntemler kullanır.' },
      { p: '**Geri (örtük) Euler:** eğimi adımın başında değil **sonunda** al: v_(n+1) = v_n + h·f(v_(n+1)). Bilinmeyen iki yanda da olduğu için her adımda bir denklem çözmek gerekir; RC için doğrusal olduğundan elle çözülür. Hata çarpanı 1/(1 + h/τ) her h için 1’den küçüktür: yöntem **koşulsuz kararlıdır**. Doğruluğu yine 1. derecedir.' },
      { formula: 'v_(n+1) = (v_n + (h/τ)·V_s) / (1 + h/τ)        e_(n+1) = e_n / (1 + h/τ)', where: 'Geri Euler, RC devresi için. Doğrusal olmayan devrede bu “denklem çözme” adımı Newton yinelemesidir (30.1).' },
      { fig: ampFig, caption: 'Hata çarpanı |g(h/τ)|: her adımda V_s’ye uzaklık bu sayıyla çarpılır. 1’in üstü ıraksama demektir. İleri Euler h/τ = 2’de, RK4 ≈ 2,79’da sınırı geçer; geri Euler hep altında kalır. Kesikli çizgi doğru cevaptır.' },
      {
        example: {
          title: 'Örnek 2: h = 2,5τ ile geri Euler',
          q: 'τ = 0,1 s, h = 0,25 s (h/τ = 2,5) seç ve 1 s boyunca (4 adım) geri Euler uygula. Aynı adımla ileri Euler ne yapardı?',
          given: ['h/τ = 2,5', 'v_(n+1) = (v_n + 2,5·5) / 3,5'],
          steps: [
            `v₁ = 12,5/3,5 = ${fmt(beV(0.25, 0.25, 0.1), 4)} V, v₂ = ${fmt(beV(0.25, 0.5, 0.1), 4)} V, v₃ = ${fmt(beV(0.25, 0.75, 0.1), 4)} V, v₄ = ${fmt(E_BE, 4)} V.`,
            `Uzaklık 5 − v her adımda 1/3,5 = ${fmt(1 / 3.5, 4)} ile çarpılır: salınım yok, aşma yok.`,
            'İleri Euler’de çarpan 1 − 2,5 = −1,5 olurdu: hata her adımda 1,5 katına çıkıp işaret değiştirir ve çözüm 0–5 V aralığından hızla kaçar (uygulamada bunu kendin göreceksin).',
          ],
          result: `Geri Euler ${fmt(E_BE, 3)} V verir (tam: ${fmt(exactV(1, 0.1), 3)} V). Büyük adımda doğruluk kaba ama çözüm fizikseldir; ileri Euler ise ıraksar.`,
          verify: [E_BE, 5 * (1 - (1 / 3.5) ** 4), 1e-9],
        },
      },
      { h: '4. derece Runge–Kutta (RK4)' },
      { formula: 'k₁ = f(v_n)      k₂ = f(v_n + h·k₁/2)      k₃ = f(v_n + h·k₂/2)      k₄ = f(v_n + h·k₃)\nv_(n+1) = v_n + h·(k₁ + 2k₂ + 2k₃ + k₄) / 6', where: 'Adım içinde dört eğim örneklenir ve Simpson benzeri ağırlıklarla ortalanır. Küresel hata ∝ h⁴.' },
      { table: { head: ['h (s)', 'Euler v(0,1 s)', 'Hata', 'RK4 v(0,1 s)', 'Hata'], rows: [0.05, 0.01, 0.001].map((h) => [fmt(h, 3), fmt(eulerV(h, 0.1, 0.1), 4), fmt(eulerV(h, 0.1, 0.1) - exactV(0.1, 0.1), 4), fmt(rk4V(h, 0.1, 0.1), 4), (rk4V(h, 0.1, 0.1) - exactV(0.1, 0.1)).toExponential(1).replace('.', ',')]) } },
      { p: '**Neden 1-2-2-1 ağırlıkları?** k₁ adımın başındaki, k₂ ve k₃ ortasındaki (iki farklı tahminle), k₄ sonundaki eğimdir. Ağırlıklar Simpson kuralının 1-4-1’idir (ortadaki 4, k₂ ve k₃ arasında 2 + 2 diye paylaşılır). Taylor açılımıyla h⁴’e kadar bütün terimler tam tutulur; yerel hata h⁵, küresel hata h⁴ ile orantılıdır. Adım başına 4 kez f hesaplanır, ama aynı doğruluk için Euler’den yüzlerce kat az adım yeter.' },
      {
        example: {
          title: 'Örnek 3: Tek RK4 adımı, h = τ',
          q: 'τ = 0,1 s, V_s = 5 V, v(0) = 0. Tek bir RK4 adımıyla (h = 0,1 s) v(0,1 s)’yi hesapla ve aynı adımlı Euler ile karşılaştır.',
          given: ['f(v) = (5 − v)/0,1 = 10·(5 − v)', 'h = 0,1 s'],
          steps: [
            'k₁ = f(0) = 50 V/s.',
            'k₂ = f(0 + 0,05·50) = f(2,5) = 25 V/s.',
            'k₃ = f(0 + 0,05·25) = f(1,25) = 37,5 V/s.',
            'k₄ = f(0 + 0,1·37,5) = f(3,75) = 12,5 V/s.',
            `v₁ = 0 + 0,1·(50 + 2·25 + 2·37,5 + 12,5)/6 = ${fmt(E_RK1, 4)} V.`,
          ],
          result: `RK4 tek adımda ${fmt(E_RK1, 3)} V (hata ${fmt((E_RK1 - E_EX) * 1000, 0)} mV); aynı adımla Euler 0 + 0,1·50 = 5 V bulurdu (hata ${fmt(5 - E_EX, 2)} V). h = τ gibi kaba bir adımda bile fark büyük.`,
          verify: [E_RK1, 3.125, 1e-9],
        },
      },
      { h: 'Simülatörün zaman adımı: geri Euler ve Gear-2' },
      { p: 'Simülatör bir kondansatörü her zaman adımında örtük bir formülle ayrıklaştırır (src/parts/basic.js). Geri Euler’de i = C·(v_n − v_(n−1))/h’dir: bu, **C/h iletkenliği** ile ona paralel, önceki gerilimden gelen bir **akım kaynağıdır** (Newton’daki diyot eşdeğerinin benzeri). Devre böylece her adımda yalnızca dirençlerden ve kaynaklardan oluşur; Newton ve Gauss eleme (30.1 ve 30.2) bu “anlık” devreyi çözer.' },
      { formula: 'Geri Euler:  i = (C/h)·(v_n − v_(n−1))\nGear-2 (BDF2):  i = (C/h)·(1,5·v_n − 2·v_(n−1) + 0,5·v_(n−2))', where: 'Adım boyu sabitse 2. dereceden Gear (BDF2) kullanılır; ilk adımlarda (geçmiş henüz yokken) ve adım boyu değiştiğinde geri Euler. İkisi de koşulsuz kararlıdır; BDF2 ayrıca AC sinyallerde geri Euler’in yapay sönümünü yok eder.' },
      { fig: compFig, caption: 'Kondansatörün her zaman adımındaki eşdeğeri: G = a·C/h iletkenliği ve geçmişten gelen akım kaynağı (geri Euler’de a = 1, Gear-2’de a = 1,5).' },
      {
        example: {
          title: 'Örnek 4: Simülatörün kendi hatası',
          q: 'Simülatörün temel adımı h = 0,5 ms. τ = 0,1 s’lik bu RC devresinde v(0,1 s)’yi geri Euler ve Gear-2 ile 200 adımda hesaplasaydık hata ne olurdu?',
          given: ['h = 0,5 ms, h/τ = 0,005', 'ilk iki adım geri Euler, sonra BDF2'],
          steps: [
            'Her adımda (a/h + 1/τ)·v_n = geçmiş/h + V_s/τ çözülür; geri Euler’de a = 1, geçmiş = v_(n−1); BDF2’de a = 1,5, geçmiş = 2·v_(n−1) − 0,5·v_(n−2).',
            `Yalnız geri Euler: hata ${fmt(E_G1 * 1000, 2)} mV (1. derece, h/τ ile orantılı).`,
            `Gear-2: hata ${fmt(E_G2 * 1e6, 1)} µV (2. derece, (h/τ)² ile orantılı).`,
            `Sağlama: h = 0,25 ms ile Gear-2 hatası ${fmt(E_GR, 1)} kat küçülür; 2. derece bir yöntemden beklenen 4 kat.`,
          ],
          result: `Simülatörün kondansatör geriliminde bıraktığı yöntem hatası mikrovolt mertebesindedir; voltmetrede gördüğün değeri belirleyen ADC adımı (4,9 mV) ve pin çıkış direncidir, ayrıklaştırma değil.`,
          verify: [E_GR, 4, 0.1],
        },
      },
      {
        list: [
          'Temel adım 0,5 ms’dir; devrede sinyal kaynağı varsa adım en çok periyodun 1/40’ına küçülür.',
          'Bir adımda Newton yakınsamazsa adım ikiye bölünüp yeniden denenir (en çok 6 kez, yani 64 parça).',
          'Örtük yöntem kararlılık sorununu çözer ama bedeli vardır: her adımda bir doğrusal (ya da Newton ile doğrusal olmayan) sistem çözülür.',
        ],
      },
      { box: 'tip', text: 'Karttaki program önce sayısal çözümü yazar, sonra **aynı deneyi devrede yapar**: kondansatörü 2 s boşaltır, pin 9’u 5 V yapar, tSon kadar bekler ve A0’ı okur. Pin çıkış direnci (25 Ω) ve ADC adımı (4,9 mV) yüzünden ölçüm, hesaptan birkaç mV sapabilir.' },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', title: 'Adım sayısını kesmek', text: '`int n = tSon / adim;` yazma. Kayan noktada 0,3/0,1 = 2,9999999999999996’dır ve `int`’e atanırken kesilir: 3 değil **2** adım atılır. Simülatörün yorumlayıcısı da gerçek C gibi keser. Koddaki `round(tSon / adim)` bu yüzden var.' },
      { box: 'mistake', text: '**Iraksamayı fiziğe yormak:** ileri Euler h > 2τ’da ±onlarca volt verir; devrede böyle bir şey yoktur. Sayısal sonuç fiziksel sınırların (burada 0…5 V) dışına çıkıyorsa önce adımı ve yöntemi sorgula.' },
      { box: 'note', title: 'Modellenmeyenler', text: 'Simülatördeki kondansatör ideal bir C’dir: kaçak akımı ve seri direnci (ESR) **modellenmez**. Gerçek bir 10 µF elektrolitikte kapasite toleransı ±%20 olabilir; bu, τ’yu ve ölçülen v(0,1 s)’yi sayısal yöntemin bütün hatalarından daha çok değiştirir.' },
      { recap: ['RC devresi dv/dt = (V_s − v)/τ verir; sayısal yöntemler eğimi kullanıp zamanı h adımlarıyla ilerletir.', 'İleri Euler: v ← v + h·f(v), hata ∝ h, kararlılık için h < 2τ.', 'Geri Euler: eğim adım sonunda alınır, her adımda denklem çözülür, her h için kararlıdır.', 'RK4: dört eğimin 1-2-2-1 ağırlıklı ortalaması, hata ∝ h⁴, kararlılık sınırı h/τ ≈ 2,79.', 'Simülatör kondansatörü Gear-2 (BDF2) ile ayrıklaştırır: her adımda C bir iletkenlik + akım kaynağına dönüşür ve hata 0,5 ms adımda mikrovolt mertebesindedir.'] },
      {
        check: [
          { q: 'τ = 2 ms olan bir RC devresinde ileri Euler h = 3 ms ile kararlı mıdır? Çözüm nasıl görünür?', a: 'h/τ = 1,5: çarpan 1 − 1,5 = −0,5, |−0,5| < 1. Kararlıdır ama işaret değiştirir: çözüm V_s’nin iki yanında salınarak söner.' },
          { q: `Euler ile h = 0,01 s’de v(0,1 s) hatası ${fmt((eulerV(0.01, 0.1, 0.1) - exactV(0.1, 0.1)) * 1000, 1)} mV. h = 0,005 s’de kabaca ne beklersin?`, a: `1. derece yöntem: yarısı, ≈ ${fmt(((eulerV(0.01, 0.1, 0.1) - exactV(0.1, 0.1)) * 1000) / 2, 1)} mV. Gerçek değer ${fmt((eulerV(0.005, 0.1, 0.1) - exactV(0.1, 0.1)) * 1000, 1)} mV.` },
          { q: 'Geri Euler neden h ne kadar büyük olursa olsun ıraksamaz?', a: 'Hata çarpanı 1/(1 + h/τ) her pozitif h için 0 ile 1 arasındadır; uzaklık her adımda küçülür ve işaret değiştirmez.' },
          { q: 'Simülatör neden açık (ileri) yöntem yerine örtük Gear-2 kullanır?', a: 'Devrede τ’ları çok farklı elemanlar (ns’lik ve s’lik) yan yana bulunur (katı sistem). Açık yöntemde en küçük τ adımı sınırlardı; örtük yöntemde adım yalnızca doğruluğa göre seçilir.' },
        ],
      },
    ],
  'l30-egri': [
      { h: 'Neden önemli?' },
      { p: 'Ucuz bir NTC termistörün direnci sıcaklıkla üstel değişir; mikrodenetleyici ise yalnızca 0–1023 arası bir sayı görür. O sayıyı “°C”ye çeviren bir **kalibrasyon** gerekir. 3B yazıcıların sıcak uç yazılımları bunu bir tablo ve tablo noktaları arasında doğrusal interpolasyonla yapar; laboratuvar cihazları ölçülen noktalara bir model uydurur. Hangisini, hangi modelle yaptığın, cihazının hangi sıcaklık aralığında güvenilir olduğunu belirler.' },
      { h: 'İnterpolasyon mu, eğri uydurma mı?' },
      { p: '**İnterpolasyon** eğriyi veri noktalarının tam üstünden geçirir; noktalar güvenilirse ve aradaki değer isteniyorsa kullanılır (tablo okuma). **Eğri uydurma (regresyon)** az parametreli bir modeli noktalara *en yakın* geçirir; ölçüm gürültülüyse ya da sensörün fiziksel modeli biliniyorsa tercih edilir.' },
      { formula: 'Doğrusal interpolasyon:  y = y_i + (y_(i+1) − y_i)·(x − x_i) / (x_(i+1) − x_i)', where: 'x_i ≤ x ≤ x_(i+1). Hata ∝ h²·f″: tablo sıklaştıkça hızla küçülür.' },
      {
        example: {
          title: 'Örnek 1: Tablodan 27 °C’yi okumak',
          q: `Kalibrasyon tablosunda 25 °C → ADC ${AK[1]}, 30 °C → ADC ${AK[2]}. NTC 27 °C’deyken kart ADC = ${F_A27} okuyor. Doğrusal interpolasyon kaç °C verir, hata nereden gelir?`,
          given: [`(x_i, y_i) = (${AK[1]}; 25), (x_(i+1), y_(i+1)) = (${AK[2]}; 30)`, `x = ${F_A27}`],
          steps: [
            `Eğim: (30 − 25)/(${AK[2]} − ${AK[1]}) = ${fmt(5 / (AK[2] - AK[1]), 4)} °C/ADC.`,
            `T = 25 + ${fmt(5 / (AK[2] - AK[1]), 4)}·(${F_A27} − ${AK[1]}) = ${fmt(F_T27, 2)} °C.`,
            `Hata ${fmt(F_T27 - 27, 2)} °C: biri eğrinin iki nokta arasındaki bükülmesi (kesme hatası, ∝ h²·f″), diğeri ADC’nin tamsayıya yuvarlanması (1 ADC ≈ ${fmt(5 / (AK[2] - AK[1]), 2)} °C).`,
          ],
          result: `İnterpolasyon ${fmt(F_T27, 2)} °C verir. Sık bir tabloda (5 °C aralık) eğrinin bükülmesi küçük kalır; tablo seyrekleşirse hata h² ile hızla büyür.`,
          verify: [F_T27, 27, 0.01],
        },
      },
      { h: 'En küçük kareler doğrusu' },
      { p: 'y = a·x + b doğrusu için hataların karelerinin toplamı S = Σ(y_i − a·x_i − b)² en küçük yapılır. ∂S/∂a = 0 ve ∂S/∂b = 0 koşulları iki doğrusal denklem (normal denklemler) verir:' },
      { formula: 'a = Σ(x_i − x̄)(y_i − ȳ) / Σ(x_i − x̄)²        b = ȳ − a·x̄', where: 'x̄, ȳ: ortalamalar. Doğru her zaman (x̄, ȳ) ağırlık merkezinden geçer.' },
      { p: '**Türetme:** ∂S/∂b = −2·Σ(y_i − a·x_i − b) = 0 → ȳ = a·x̄ + b: doğru ağırlık merkezinden geçer. Bunu b = ȳ − a·x̄ diye ∂S/∂a = −2·Σx_i·(y_i − a·x_i − b) = 0’a koyup düzenleyince Σ(x_i − x̄)(y_i − ȳ) = a·Σ(x_i − x̄)² kalır. Neden **kareler**? Kare, artı ve eksi sapmaların birbirini götürmesini engeller, türevi doğrusal olduğu için çözüm kapalı formda çıkar ve ölçüm gürültüsü normal dağılımlıysa en olası doğruyu verir. Bedeli: tek bir aykırı nokta doğruyu çok çeker.' },
      { table: { head: ['x', 'y', 'x − x̄', 'y − ȳ', '(x − x̄)(y − ȳ)', '(x − x̄)²'], rows: [...F_X.map((x, i) => [String(x), String(F_Y[i]), fmt(x - F1.xo, 1), fmt(F_Y[i] - F1.yo, 1), fmt((x - F1.xo) * (F_Y[i] - F1.yo), 2), fmt((x - F1.xo) ** 2, 2)]), [`Σ = ${F_X.reduce((q, x) => q + x, 0)}`, `Σ = ${F_Y.reduce((q, y) => q + y, 0)}`, 'Σ = 0', 'Σ = 0', `Σ = ${fmt(F1.a * F_X.reduce((q, x) => q + (x - F1.xo) ** 2, 0), 2)}`, `Σ = ${fmt(F_X.reduce((q, x) => q + (x - F1.xo) ** 2, 0), 2)}`]] } },
      {
        example: {
          title: 'Örnek 2: Dört noktaya en küçük kareler doğrusu',
          q: '(0, 1), (1, 3), (2, 4), (3, 8) ölçümlerine y = a·x + b doğrusunu uydur (yukarıdaki tablo). Kalan hata kareleri toplamı S nedir?',
          given: [`x̄ = ${fmt(F1.xo, 1)}, ȳ = ${fmt(F1.yo, 1)}`],
          steps: [
            `Sxy = Σ(x − x̄)(y − ȳ) = ${F_X.map((x, i) => fmt((x - F1.xo) * (F_Y[i] - F1.yo), 2)).join(' + ')} = ${fmt(F1.a * 5, 2)}; Sxx = ${F_X.map((x) => fmt((x - F1.xo) ** 2, 2)).join(' + ')} = 5.`,
            `a = Sxy/Sxx = ${fmt(F1.a, 2)}, b = ȳ − a·x̄ = ${fmt(F1.yo, 1)} − ${fmt(F1.a, 2)}·${fmt(F1.xo, 1)} = ${fmt(F1.b, 2)}.`,
            `Doğru üzerindeki değerler: ${F_X.map((x) => fmt(F1.a * x + F1.b, 1)).join(', ')}; sapmalar: ${F_X.map((x, i) => fmt(F_Y[i] - F1.a * x - F1.b, 1)).join(', ')}.`,
            `S = ${F_X.map((x, i) => fmt((F_Y[i] - F1.a * x - F1.b) ** 2, 2)).join(' + ')} = ${fmt(F_S, 2)}.`,
          ],
          result: `y = ${fmt(F1.a, 1)}·x + ${fmt(F1.b, 1)}. Doğru hiçbir noktadan geçmez; sapmaların toplamı sıfırdır ve kareleri toplamı ${fmt(F_S, 1)}, başka hiçbir doğruda bu kadar küçük olamaz.`,
          verify: [F1.a, 2.2, 1e-9],
        },
      },
      {
        fig: plot({
          series: [
            { pts: Array.from({ length: 41 }, (_, i) => [adcOf(i * 2), i * 2]), label: 'NTC bölücü (gerçek)' },
            { fn: lineT, label: 'En küçük kareler doğrusu', dash: true },
          ],
          x0: 200,
          x1: 950,
          y0: 0,
          y1: 80,
          xlabel: 'ADC',
          ylabel: 'T (°C)',
          marks: TK.map((t, i) => ({ x: AK[i], y: t })),
        }),
        caption: `Beş kalibrasyon noktası (20–40 °C) ve uydurulan doğru: T = ${fmt(FIT.a, 4)}·ADC ${FIT.b < 0 ? '−' : '+'} ${fmt(Math.abs(FIT.b), 2)}. Aralığın içinde iyi, dışında giderek kötü.`,
      },
      { fig: residFig, caption: 'Doğru modelinin hatası (T_dogru − T). 20–40 °C arasında birkaç onda bir derece; aralığın dışında model ile sensörün biçimi ayrışır ve hata hızla büyür. Dikey çizgiler kalibrasyon aralığının (20 °C ve 40 °C) sınırlarıdır; kalibrasyon noktaları (işaretler) yalnızca kapsadıkları aralık için bilgi taşır.' },
      { h: 'Doğrusallaştırma' },
      { formula: 'R(T) = R₀·e^(B·(1/T − 1/T₀))      →      ln R = B·(1/T) + c', where: 'T kelvin. x = 1/T, y = ln R alınırsa model **doğru** olur; eğim B (≈ 3950 K), kesim c = ln R₀ − B/T₀. Üstel, kuvvet (y = a·x^b) ve benzeri modeller böyle log dönüşümüyle doğrusal regresyona indirgenir.' },
      { p: 'Bölücüde NTC üstte, 10 kΩ alttadır: ADC = 1023·10k/(R + 10k) → R = 10 kΩ·(1023/ADC − 1). 25 °C’de R = 10 kΩ, gerilim 2,5 V, ADC ≈ 511.' },
      { p: 'Simülatördeki NTC tam olarak bu Beta modeliyle tanımlıdır (src/parts/basic.js): R = 10 kΩ·e^(3950·(1/T − 1/298,15)). Bu yüzden doğrusallaştırılmış uydurma burada neredeyse kusursuzdur; kalan küçük sapma yalnızca ADC değerlerinin tamsayıya yuvarlanmasından gelir. Gerçek termistörler Beta modelinden biraz sapar; geniş aralıkta Steinhart–Hart denklemi (1/T = A + B·ln R + C·(ln R)³) kullanılır ve bu da üç bilinmeyenli doğrusal bir en küçük kareler problemidir.' },
      {
        example: {
          title: 'Örnek 3: İki noktadan B katsayısı',
          q: `Tablonun uç noktalarını kullan: 20 °C → ADC ${AK[0]}, 40 °C → ADC ${AK[4]}. Her ADC’yi NTC direncine çevir ve ln R = B/T + c doğrusunun eğimini iki noktadan bul.`,
          given: ['R = 10 kΩ·(1023/ADC − 1)', 'T = t + 273,15 (kelvin)'],
          steps: [
            `R(20 °C) = 10 000·(1023/${AK[0]} − 1) = ${fmt(rNtc(AK[0]), 0)} Ω; R(40 °C) = 10 000·(1023/${AK[4]} − 1) = ${fmt(rNtc(AK[4]), 0)} Ω.`,
            `ln R: ${fmt(Math.log(rNtc(AK[0])), 4)} ve ${fmt(Math.log(rNtc(AK[4])), 4)}; 1/T: ${sci(1 / 293.15, 4)} ve ${sci(1 / 313.15, 4)} K⁻¹.`,
            `B = Δ(ln R) / Δ(1/T) = ${fmt(Math.log(rNtc(AK[0])) - Math.log(rNtc(AK[4])), 4)} / ${sci(1 / 293.15 - 1 / 313.15, 4)} = ${fmt(F_B2, 0)} K.`,
          ],
          result: `İki noktayla B ≈ ${fmt(F_B2, 0)} K (katalog değeri 3950 K). Fark ADC yuvarlamasından gelir; beş noktanın en küçük kareler uydurması bu tür rastgele hataların etkisini ortalar.`,
          verify: [F_B2, 3950, 0.01],
        },
      },
      { h: 'Hata türleri' },
      { table: { head: ['Hata', 'Kaynağı', 'Örnek', 'Nasıl azalır?'], rows: [['Kesme', 'Sonsuz işlemi sonlu kesmek', 'Taylor serisini 2 terimde bırakmak; integralde h', 'Daha küçük h, daha yüksek dereceli yöntem'], ['Yuvarlama', 'Sayının sonlu basamakla tutulması', '32 bit float ≈ 7 basamak; 0,1 tam yazılamaz', 'Yakın sayıları çıkarmaktan kaçın; double'], ['Model', 'Yanlış fonksiyon biçimi', 'Üstel sensöre doğru uydurmak', 'Fiziksel model, doğrusallaştırma'], ['Ölçüm', 'Gürültü, nicemleme', 'ADC adımı 4,9 mV', 'Ortalama alma, daha çok nokta']] } },
      { box: 'mistake', text: '**Yok olma (cancellation):** birbirine çok yakın iki sayı çıkarılınca baştaki basamaklar sadeleşir, geriye yuvarlama gürültüsü kalır. Ders kitaplarındaki a = (nΣxy − ΣxΣy)/(nΣx² − (Σx)²) biçimi tam da böyledir; bu yüzden kodda **ortalamadan sapmalarla** yazılmış eşdeğeri kullanılıyor.' },
      {
        example: {
          title: 'Örnek 4: 32 bit float’ta iki formül',
          q: 'Beta uydurmasındaki x_i = 1/T_i değerleri 3,19·10⁻³ ile 3,41·10⁻³ arasındadır. Gerçek bir Uno’daki 32 bit float ile ders kitabı formülünün paydası nΣx² − (Σx)² hesaplanırsa kaç basamak kaybolur?',
          given: ['32 bit float: ≈ 7 anlamlı basamak', 'n = 5'],
          steps: [
            `nΣx² = ${sci(F_NAIVE.big, 6)}; (Σx)² neredeyse aynı büyüklükte.`,
            `Fark (payda) = ${sci(F_NAIVE.den, 4)}: büyük terimlerden ≈ 10^${fmt(F_LOST, 1)} kat küçük, yani ≈ ${fmt(F_LOST, 1)} basamak sadeleşti; 7 basamaktan ≈ ${fmt(7 - F_LOST, 1)} güvenilir basamak kaldı.`,
            `Bu formülle bulunan eğim 64 bitlik sonuçtan ${fmt(Math.abs(F_NAIVE.a - F_B64), 2)} K sapar; ortalamadan sapmalarla yazılan formül 32 bitte bile ${fmt(Math.abs(F_CENT32 - F_B64), 3)} K içinde kalır.`,
          ],
          result: 'Önce ortalamayı çıkarmak, küçük farkları büyük sayıların gölgesinden kurtarır. Simülatör 64 bit hesapladığı için bu farkı göstermez; hesap burada Math.fround ile 32 bit taklit edilerek yapıldı.',
          verify: [F_CENT32, F_B64, 1e-5],
        },
      },
      { box: 'tip', text: 'Sayısal türevde iki hata çekişir: h küçüldükçe kesme hatası (∝ h) azalır ama f(x + h) − f(x) farkındaki yuvarlama hatası (∝ ε/h) büyür; en iyi h ≈ √ε civarındadır. Simülatörde `float` 64 bit hesaplandığı için 32 bitlik yuvarlama etkileri burada görünmez; gerçek Uno’da görünür.' },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: '**log ile log10’u karıştırmak:** C’de `log(x)` doğal logaritmadır (ln); on tabanlı olan `log10(x)`’tur. Beta modeli ln R ile yazılır; log10 kullanırsan eğim B/ln 10 ≈ B/2,303 çıkar.' },
      { box: 'mistake', text: '**Celsius ile 1/T:** 1/T dönüşümü yalnızca **kelvin** ile doğrudur. t Celsius iken 1/(t + 273,15) yerine 1/t yazarsan nokta çiftleri doğru üzerinde durmaz ve 0 °C’de sıfıra bölersin.' },
      { box: 'note', title: 'Modellenmeyenler', text: 'Simülatörde NTC’nin sıcaklığını ayar olarak sen verirsin; içinden geçen akımın onu ısıtması (öz ısınma) **modellenmez**. Gerçek devrede bölücü akımı NTC’yi birkaç onda bir derece ısıtabilir; bu yüzden ölçüm akımı küçük tutulur. ADC referansının (5 V) oynaması da gerçek kartta ek bir hata kaynağıdır.' },
      { recap: ['İnterpolasyon noktalardan geçer (tablo okuma), eğri uydurma az parametreli bir modeli noktalara en yakın geçirir.', 'En küçük kareler: S = Σ(y − a·x − b)² en küçük; a = Sxy/Sxx, b = ȳ − a·x̄, doğru ağırlık merkezinden geçer.', 'Üstel modeller log dönüşümüyle doğrusallaşır: ln R = B·(1/T) + c; doğru biçimli model aralık dışında da tutar.', 'Uydurmanın kalitesi yalnızca veri aralığında geçerlidir; yanlış biçimli modelle dışdeğerleme hızla bozulur.', 'Yakın sayıları çıkarmak 32 bit float’ta basamak yok eder: toplamları ortalamadan sapmalarla hesapla.'] },
      {
        check: [
          { q: 'Beş kalibrasyon noktasına 4. dereceden bir polinom uydurursan S ne olur? Bu iyi bir kalibrasyon mudur?', a: 'Beş parametre beş noktadan tam geçer, S = 0 olur (aslında interpolasyon). Ama polinom noktalar arasında ve özellikle dışında salınabilir; ölçüm gürültüsünü de “öğrenir”. Az parametreli, fiziğe uygun model daha güvenilirdir.' },
          { q: 'Doğru modelinin 20–40 °C içindeki en büyük hatası yaklaşık ne kadardır, 60 °C’de neden çok daha büyüktür?', a: `Aralık içinde ≈ ${fmt(Math.max(...[20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40].map((t) => Math.abs(lineT(adcOf(t)) - t))), 1)} °C. Dışarıda eğri büküldüğü hâlde doğru düz devam eder; hata dışdeğerleme mesafesiyle hızla büyür.` },
          { q: 'Kalibrasyon noktalarını neden ölçmek istediğin aralığın uçlarına da koymalısın?', a: 'Böylece her ölçüm iç değerleme olur. Uç noktası olmayan bir aralıkta ölçüm yapmak dışdeğerlemedir ve model hatası kontrolsüz büyür.' },
          { q: 'En küçük kareler doğrusunun sapmalarının toplamı neden her zaman sıfırdır?', a: '∂S/∂b = 0 koşulu tam olarak Σ(y_i − a·x_i − b) = 0 demektir: doğru, artı ve eksi sapmaları dengeleyecek biçimde ağırlık merkezinden geçer.' },
        ],
      },
    ],
};

// ================================================================== Derinleşme (üniversite düzeyi ekler)
// Her dersin özetinden (recap) önce eklenir; özet bir madde, kendini sına iki soru ile genişletilir.
// Tüm sayılar aşağıda kodla hesaplanır.

// ---- 30.1 kesen yöntemi (R = 2,2 kΩ; uygulamadaki dirençlerden farklı)
const D_R = 2200;

const D_ROOT = newtonD(D_R).v;

const secTrace = (R, a, b, n) => {
  const out = [];
  for (let k = 0; k < n; k++) {
    const fa = fD(a, R);
    const fb = fD(b, R);
    const c = b - (fb * (b - a)) / (fb - fa);
    out.push({ a, b, fa, fb, c });
    a = b;
    b = c;
  }
  return out;
};

const D_SEC = secTrace(D_R, 0.5, 0.55, 6);

const D_NEW = newtonTrace(D_R, 0.55, 5);

const mn = (q) => String(q).replace(/-/g, '−');

const eStr = (e) => (Math.abs(e) < 1e-13 ? '< 10⁻¹³' : sci(Math.abs(e), 1));

const D_SEC_ROWS = Array.from({ length: 5 }, (_, k) => [String(k + 1), eStr(D_SEC[k].c - D_ROOT), String(k + 3), eStr(D_NEW[k].v - D_NEW[k].dv - D_ROOT), String(2 * (k + 1))]);

// ---- 30.2 LU ayrıştırma ve koşul sayısı
const doolittle = (A) => {
  const n = A.length;
  const L = A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0)));
  const U = A.map((r) => r.map(() => 0));
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) U[i][j] = A[i][j] - L[i].slice(0, i).reduce((s, l, k) => s + l * U[k][j], 0);
    for (let j = i + 1; j < n; j++) L[j][i] = (A[j][i] - L[j].slice(0, i).reduce((s, l, k) => s + l * U[k][i], 0)) / U[i][i];
  }
  return { L, U };
};

const D_TRI = [[2, -1, 0], [-1, 2, -1], [0, -1, 2]];

const D_LU = doolittle(D_TRI);

// İki düğüm 1 Ω ile birbirine, her biri 10 kΩ ile toprağa; 1. düğüm kaynağa 10 kΩ ile bağlı (mS)
const D_GC = 1000;

const D_GA = [[0.1 + 0.1 + D_GC, -D_GC], [-D_GC, 0.1 + D_GC]];

const D_DET = D_GA[0][0] * D_GA[1][1] - D_GA[0][1] * D_GA[1][0];

const D_INV = [[D_GA[1][1] / D_DET, -D_GA[0][1] / D_DET], [-D_GA[1][0] / D_DET, D_GA[0][0] / D_DET]];

const rowNorm = (M) => Math.max(...M.map((r) => r.reduce((s, q) => s + Math.abs(q), 0)));

const D_NA = rowNorm(D_GA);

const D_NI = rowNorm(D_INV);

const D_KAPPA = D_NA * D_NI;

// bağımsız sınama: tersi kısmi pivotlamalı Gauss ile sütun sütun bul
const D_INV2 = (() => {
  const cols = [[1, 0], [0, 1]].map((e) => gaussPiv(D_GA, e).x);
  return [0, 1].map((r) => cols.map((c) => c[r]));
})();

const D_KAPPA2 = D_NA * rowNorm(D_INV2);

const D_DIG = Math.log10(D_KAPPA);

const D_F32 = -Math.log10(2 ** -24);

// ---- 30.3 Romberg tablosu ve Gauss–Legendre
const D_ROMB = (() => {
  const R = [];
  for (let k = 0; k < 4; k++) {
    R.push([trapSin(2 ** k)]);
    for (let j = 1; j <= k; j++) R[k].push((4 ** j * R[k][j - 1] - R[k - 1][j - 1]) / (4 ** j - 1));
  }
  return R;
})();

const D_I0 = 0.02;

const D_RR = 100;

const D_TAU = 1e-3;

const D_gx = (x) => Math.exp(-2 * x);

 // i²/I0², x = t/τ, aralık [0, 2]
const D_G2 = D_gx(1 - 1 / Math.sqrt(3)) + D_gx(1 + 1 / Math.sqrt(3));

const D_G3 = (8 / 9) * D_gx(1) + (5 / 9) * (D_gx(1 - Math.sqrt(0.6)) + D_gx(1 + Math.sqrt(0.6)));

const D_GEX = (1 - Math.exp(-4)) / 2;

const D_TR3 = 1 * ((D_gx(0) + D_gx(2)) / 2 + D_gx(1));

 // aynı üç noktayla yamuk
const D_SI3 = (1 / 3) * (D_gx(0) + 4 * D_gx(1) + D_gx(2));

const D_W = (q) => D_RR * D_I0 ** 2 * D_TAU * q * 1e6;

 // µJ

// ---- 30.4 sertlik (stiffness) ve yamuk yöntemi
const D_AMP = [0.1, 1, 2, 5, 10, 100].map((x) => [x, Math.exp(-x), 1 - x, 1 / (1 + x), (1 - x / 2) / (1 + x / 2)]);

const D_T1 = 10e-6;

const D_T2 = 10e-3;

const D_TEND = 50e-3;

const D_NFE = Math.ceil(D_TEND / (2 * D_T1));

const D_HBE = D_T2 / 50;

const D_NBE = Math.round(D_TEND / D_HBE);

const D_TRF = (1 - D_HBE / D_T1 / 2) / (1 + D_HBE / D_T1 / 2);

const D_TR10 = Math.abs(D_TRF) ** 10;

const D_BEF = 1 / (1 + D_HBE / D_T1);

// yavaş modda geri Euler'in en büyük mutlak hatası (başlangıç genliğine göre)
const D_BEERR = Math.max(...Array.from({ length: D_NBE + 1 }, (_, n) => Math.abs((1 + D_HBE / D_T2) ** -n - Math.exp((-n * D_HBE) / D_T2))));

// ---- 30.5 belirleme katsayısı, eğim belirsizliği, Runge olgusu
const D_XO = F_X.reduce((s, q) => s + q, 0) / F_X.length;

const D_YO = F_Y.reduce((s, q) => s + q, 0) / F_Y.length;

const D_SXX = F_X.reduce((s, q) => s + (q - D_XO) ** 2, 0);

const D_SYY = F_Y.reduce((s, q) => s + (q - D_YO) ** 2, 0);

const D_SXY = F_X.reduce((s, q, i) => s + (q - D_XO) * (F_Y[i] - D_YO), 0);

const D_R2 = 1 - F_S / D_SYY;

const D_R2B = D_SXY ** 2 / (D_SXX * D_SYY);

const D_SE = Math.sqrt(F_S / (F_X.length - 2));

const D_SA = D_SE / Math.sqrt(D_SXX);

const D_T975 = 4.303;

 // Student t, 2 serbestlik derecesi, %95 iki yanlı

const runge = (x) => 1 / (1 + 25 * x * x);

const lagr = (xs) => (x) => xs.reduce((s, xi, i) => s + runge(xi) * xs.reduce((p, xj, j) => (j === i ? p : (p * (x - xj)) / (xi - xj)), 1), 0);

const D_EQ = Array.from({ length: 11 }, (_, i) => -1 + i / 5);

const D_CH = Array.from({ length: 11 }, (_, i) => Math.cos(((2 * i + 1) * Math.PI) / 22));

const D_PEQ = lagr(D_EQ);

const D_PCH = lagr(D_CH);

const D_RMAX = Math.max(...Array.from({ length: 401 }, (_, i) => Math.abs(D_PEQ(-1 + i / 200) - runge(-1 + i / 200))));

const D_CMAX = Math.max(...Array.from({ length: 401 }, (_, i) => Math.abs(D_PCH(-1 + i / 200) - runge(-1 + i / 200))));

const rungeFig = plot({
  series: [
    { fn: runge, n: 200, label: 'f(x) = 1/(1 + 25x²)' },
    { fn: D_PEQ, n: 400, label: 'eşit aralıklı 11 nokta', dash: true },
    { fn: D_PCH, n: 400, label: 'Chebyshev 11 nokta' },
  ],
  x0: -1,
  x1: 1,
  y0: -0.5,
  y1: 2,
  xlabel: 'x',
  ylabel: 'y',
  hlines: [{ y: 0 }],
  marks: D_EQ.map((x) => ({ x, y: runge(x) })),
});

const DEEP = {
  'l30-kok': {
    blocks: [
      { h: 'Derinleşme: yakınsama kuramı ve denklem sistemleri' },
      { p: 'Newton yönteminin karesel yakınsaması bir **yerel** teoremdir: f iki kez sürekli türevlenebilir, kökte f′(v*) ≠ 0 ve başlangıç kökün yeterince yakınındaysa e_(k+1) ≈ C·e_k² olur. Üç koşuldan biri bozulursa garanti de gider: katlı kökte yakınsama doğrusala iner, başlangıç uzaksa yöntem ıraksayabilir ya da başka bir köke gidebilir. Bir yöntemin **yakınsama derecesi** (order of convergence) p, |e_(k+1)| ≈ C·|e_k|ᵖ bağıntısındaki üstür: ikiye bölmede p = 1 (C = ½), Newton’da p = 2.' },
      { p: '**Kesen yöntemi** (secant method), türevi son iki noktadan geçen doğrunun eğimiyle değiştirir. Türev formülü olmayan ya da pahalı olan durumlarda (ör. ölçülmüş bir eğri, tablo, kara kutu model) tercih edilir. İkiye bölmeden farklı olarak işaret değişimi istemez, bu yüzden garantisi de yoktur.' },
      { formula: 'v_(k+1) = v_k − f(v_k)·(v_k − v_(k−1)) / (f(v_k) − f(v_(k−1)))', where: 'İki başlangıç noktası gerekir; her adımda yalnız bir yeni f hesabı yapılır.' },
      { p: 'Hata analizi e_(k+1) ≈ C·e_k·e_(k−1) verir; bunun çözümü p = (1 + √5)/2 ≈ 1,618 (altın oran) derecesidir. Newton bir adımda iki değerlendirme (f ve f′) harcar; değerlendirme başına derecesi √2 ≈ 1,41’dir. f′ hesabı f kadar pahalıysa kesen yöntemi **değerlendirme başına** daha hızlıdır. Aşağıdaki tablo iki yöntemi aynı devrede (R = 2,2 kΩ) karşılaştırır.' },
      { table: { head: ['adım k', '|e| kesen', 'f hesabı (toplam)', '|e| Newton', 'f + f′ hesabı (toplam)'], rows: D_SEC_ROWS } },
      { caption: `Kesen: v₀ = 0,50 V, v₁ = 0,55 V; Newton: v₀ = 0,55 V. Kök v* ≈ ${fmt(D_ROOT, 4)} V. Newton’un hata üstü her adımda ikiye katlanır, kesenin üstü ≈ 1,6 ile çarpılır.` },
      { h: 'Derinleşme: çok değişkenli Newton ve sönümleme' },
      { p: 'Birden çok doğrusal olmayan eleman içeren devrede bilinmeyenler bir vektördür: F(x) = 0, F her düğümün KCL artığıdır. Tek değişkenli teğetin yerini **Jacobi matrisi** J_ij = ∂F_i/∂x_j alır.' },
      { formula: 'J(x_k)·Δx = −F(x_k),   x_(k+1) = x_k + λ·Δx', where: 'λ = 1 saf Newton; 0 < λ < 1 sönümlü (damped) Newton.' },
      { steps: ['Her diyot, o anki v_k’de teğetiyle değiştirilir: iletkenlik G_d = f′ ve paralel bir akım kaynağı (eşdeğer devre, companion model).', 'Bu doğrusallaştırılmış devrenin düğüm matrisi tam olarak J’dir; sağ taraf −F’dir. Yani her Newton yinelemesi **bir doğrusal düğüm analizi** = bir Gauss eleme demektir (30.2).', 'Δx bulunur, yeni çalışma noktası x_(k+1) hesaplanır, eşdeğer devre güncellenir.', 'Hem |Δx| hem |F| küçükse durulur; yalnız |Δx|’e bakmak düz bölgelerde (f′ küçük) erken durmaya yol açabilir.'] },
      { p: '**Sönümleme** (damping): λ, ‖F(x_k + λΔx)‖ < ‖F(x_k)‖ olacak biçimde 1, ½, ¼… denenerek seçilir (geri izleme, backtracking). Bu, korumalı Newton’un çok boyutlu karşılığıdır. SPICE türü çözücüler bunun yanında eklem gerilimi sınırlaması (pnjlim), **gmin adımlama** (her düğüme küçük iletkenlik ekleyip yavaşça kaldırmak) ve **kaynak adımlama** (kaynakları sıfırdan yavaşça büyütmek) gibi süreklilik (homotopy) yöntemleri kullanır. Bu uygulamanın çözücüsü eklem sınırlamasının yanında her düğüme sabit küçük bir iletkenlik (10⁻¹¹ S) ekler; Newton 100 yinelemede yakınsamazsa **sözde-zaman** (pseudo-transient) sürekliliğine geçer: her düğümü önceki çözüme bir iletkenlikle bağlar ve bu bağı adım adım sıfıra indirir. Kademeli gmin azaltma ve kaynak adımlama simülatörde modellenmez.' },
      { list: ['Katlı kökte doğrusal yakınsama, v_(k+1) = v_k − m·f/f′ ile (m: katlılık) yeniden karesele çıkarılabilir.', 'Durma ölçütü göreli + mutlak olmalıdır: |Δv| ≤ ε_a + ε_r·|v| (simülatörde 1 µV + 10⁻³·|x|).', 'Yuvarlama hatası bir taban oluşturur: f(v)’nin hesaplandığı duyarlılığın altında |f| küçültülemez.'] },
      { example: { title: 'Örnek 4: Kesen yöntemiyle R = 2,2 kΩ', q: `5 V kaynak, 2,2 kΩ direnç ve 1N4007 modelindeki diyot (n·V_T = ${fmt(NVT * 1000, 2)} mV) seri bağlı. Türev kullanmadan, kesen yöntemiyle v₀ = 0,50 V ve v₁ = 0,55 V’tan başlayarak iki adım at (v₂, v₃). Sonucu Newton’la bulunan kökle karşılaştır; hata üstünün nasıl büyüdüğünü yorumla.`, steps: [`f(v₀) = ${mn(fmt(D_SEC[0].fa * 1000, 4))} mA, f(v₁) = ${fmt(D_SEC[0].fb * 1000, 4)} mA: işaret değişiyor, kök arada.`, `v₂ = v₁ − f(v₁)·(v₁ − v₀)/(f(v₁) − f(v₀)) = 0,55 − ${fmt(D_SEC[0].fb * 1000, 4)}·0,05/${fmt((D_SEC[0].fb - D_SEC[0].fa) * 1000, 4)} = ${fmt(D_SEC[0].c, 5)} V.`, `f(v₂) = ${mn(fmt(D_SEC[1].fb * 1000, 4))} mA. v₃ = v₂ − f(v₂)·(v₂ − v₁)/(f(v₂) − f(v₁)) = ${fmt(D_SEC[1].c, 5)} V.`, `Newton kökü v* = ${fmt(D_ROOT, 5)} V. Hatalar: |e₂| = ${sci(Math.abs(D_SEC[0].c - D_ROOT), 1)} V, |e₃| = ${sci(Math.abs(D_SEC[1].c - D_ROOT), 1)} V, bir adım sonra |e₄| = ${sci(Math.abs(D_SEC[2].c - D_ROOT), 1)} V.`, `log₁₀|e| sırasıyla ≈ ${[0, 1, 2, 3, 4].map((k) => mn(fmt(lg(D_SEC[k].c - D_ROOT), 1))).join('; ')}: ardışık düşüşler her adımda büyür ve oranları kesen yönteminin derecesi olan ≈ 1,6’ya yaklaşır (ilk adımlarda henüz asimptotik bölgede değiliz).`], result: `v₃ ≈ ${fmt(D_SEC[1].c, 4)} V (kök ${fmt(D_ROOT, 4)} V); toplam üç f hesabıyla ≈ 1 mV doğruluk.`, verify: [D_SEC[1].c, D_ROOT, 0.005] } },
      { box: 'design', title: 'Güneş paneli için çalışma noktası çözücüsü', text: 'Bir güneş paneli tek diyot modeliyle I = I_L − I_s·(e^((V + I·R_s)/(n·V_T)) − 1) − (V + I·R_s)/R_sh olarak verilir ve akım her iki tarafta da geçer (kapalı biçimli değil). **İsterler:** 8 bitlik bir mikrodenetleyicide, verilen V için I’yı 0,1 mA duyarlıkla, her çağrıda en çok 10 f hesabıyla bulan bir fonksiyon yaz. **Kısıtlar:** 32 bit float, exp() pahalı, ıraksama kabul edilemez. **İpucu:** I için [0, I_L] her zaman bir köşeli aralıktır; korumalı Newton ya da kesen + ikiye bölme karışımı (Brent tipi) düşün; önceki çağrının sonucunu başlangıç olarak kullanmak adım sayısını ciddi azaltır.' },
      { box: 'read', text: 'Chapra–Canale, *Numerical Methods for Engineers*: köşeli (bracketing) ve açık yöntemler, Newton–Raphson, kesen yöntemi, doğrusal olmayan denklem sistemleri. Burden–Faires, *Numerical Analysis*: sabit nokta yinelemesi, yakınsama derecesi, Newton ve kesen yöntemlerinin hata analizi. Devre simülasyonundaki uygulaması için Vlach–Singhal, *Computer Methods for Circuit Analysis and Design*: doğrusal olmayan devrelerin Newton ile çözümü.' },
    ],
    recap: 'Kesen yöntemi türevsiz çalışır, derecesi ≈ 1,618’dir; çok değişkenli Newton’da her yineleme J·Δx = −F doğrusal sistemidir ve sönümleme (λ < 1) ile güvenli hâle getirilir.',
    check: [
      { q: 'Kesen yöntemi Newton’dan daha düşük dereceli olduğu hâlde neden bazen daha hızlı sonuç verir?', a: 'Adım başına yalnız bir f hesabı yapar. f′ hesabı f kadar pahalıysa değerlendirme başına derece kesende ≈ 1,618, Newton’da √2 ≈ 1,41’dir; aynı hesap bütçesiyle kesen daha çok basamak kazanır.' },
      { q: 'İki diyotlu bir devrede Newton yinelemesinin her adımında hangi doğrusal sistem çözülür, matrisin elemanları neyi temsil eder?', a: 'J·Δx = −F. J, diyotların o anki teğet iletkenlikleri (G_d = I_s/(nV_T)·e^(v/nV_T)) ve dirençlerin iletkenlikleriyle kurulan düğüm iletkenlik matrisidir; −F her düğümün KCL artığıdır.' },
    ],
  },
  'l30-gauss': {
    blocks: [
      { h: 'Derinleşme: LU ayrıştırma' },
      { p: 'Gauss elemenin ileri eleme aşaması, sağ taraftan bağımsız olarak A’yı iki üçgen matrisin çarpımına ayırır: **A = L·U**. U eleme sonunda kalan üst üçgen matristir; L’nin köşegeni 1, köşegen altı ise elemede kullanılan çarpanlar m_ik’dir (Doolittle biçimi). Pivotlama yapılırsa satır değişimleri bir permütasyon matrisiyle kaydedilir: P·A = L·U.' },
      { steps: ['Ayrıştır: A = L·U (≈ n³/3 çarpma, bir kez).', 'İleri yerine koyma: L·y = b’den y (≈ n²/2 çarpma).', 'Geri yerine koyma: U·x = y’den x (≈ n²/2 çarpma).', 'Yeni bir b için yalnız 2. ve 3. adımlar tekrarlanır.'] },
      { p: 'Bu ayrım pratikte büyük kazanç sağlar: aynı devrede farklı kaynak değerleri (DC tarama), geçici analizde matrisi değişmeyen doğrusal devrenin her zaman adımı ya da duyarlık analizi aynı L ve U’yu kullanır. Simetrik ve pozitif tanımlı matrislerde (yalnız direnç ve toprağa bağlı kaynaklardan oluşan düğüm matrisi böyledir) **Cholesky ayrıştırma** A = L·Lᵀ işi yarıya indirir ve pivotlama gerektirmez.' },
      { table: { head: ['satır', 'A (mS)', 'L', 'U'], rows: [0, 1, 2].map((i) => [String(i + 1), ...[D_TRI[i], D_LU.L[i], D_LU.U[i]].map((r) => mn(r.map(nf).join('  ')))]) } },
      { caption: 'Kaynak–d1–d2–d3–toprak zincirinin (her bağlantı 1 kΩ) iletkenlik matrisi ve Doolittle ayrıştırması, kodla hesaplandı. A üç köşegenli olduğu için L ve U’da yeni sıfır olmayan eleman (fill-in) oluşmaz; seyrek çözücüler bu yapıyı korumak için düğüm sırasını özenle seçer.' },
      { h: 'Derinleşme: koşul sayısı ve hata sınırı' },
      { p: 'Pivotlama algoritmanın kendi hatasını küçültür; ama problemin kendisi verideki küçük değişime duyarlıysa hiçbir algoritma bunu düzeltemez. Bu duyarlılığın ölçüsü **koşul sayısıdır** (condition number):' },
      { formula: 'κ(A) = ‖A‖·‖A⁻¹‖,   ‖δx‖/‖x‖ ≤ κ(A)·‖δb‖/‖b‖', where: '‖·‖∞ satır normu: satırlardaki mutlak değerler toplamının en büyüğü. κ ≥ 1.' },
      { p: 'Kural olarak κ ≈ 10ᵏ ise çözümde ≈ k ondalık basamak kaybedilir. 32 bit float ≈ 7,2, 64 bit double ≈ 16 basamak taşır. Devrede κ’yı büyüten tipik durum, aynı düğümlere bağlı **çok farklı büyüklükte iletkenliklerdir**: 1 Ω’luk bir bağlantı ve 10 kΩ’luk dirençler, 1 mΩ’luk akım ölçme direnci ya da kapalı bir anahtarın çok küçük direnci gibi. Simülatör bu yüzden ampermetreye sıfır değil sonlu bir direnç verir (multimetrenin mA girişinde 0,1 Ω, 10 A girişinde 0,01 Ω; src/parts/instruments.js), kabloları 1 mΩ sayar ve hesabı 64 bit sayılarla (double) yapar.' },
      { list: ['Kalan (artık) r = b − A·x küçük olabilir ama hata yine büyük olabilir: ‖δx‖/‖x‖ ≤ κ·‖r‖/‖b‖.', 'Satır ölçekleme (her denklemi en büyük katsayısına bölmek) pivot seçimini iyileştirir, κ’yı ise ancak sınırlı ölçüde değiştirir.', 'Kötü koşullu bir devrede çare çoğu zaman modeldedir: çok küçük direnci kısa devre (aynı düğüm) saymak bilinmeyen sayısını da azaltır.'] },
      { example: { title: 'Örnek 4: 1 Ω’luk köprünün koşul sayısı', q: 'İki düğüm birbirine 1 Ω ile bağlı; her biri 10 kΩ ile toprağa, 1. düğüm ayrıca 10 kΩ ile kaynağa bağlı. Düğüm matrisini mS cinsinden yaz, ‖·‖∞ normunda koşul sayısını hesapla ve 32 bit float ile çözülürse sonuçta kaç anlamlı basamak kalacağını kestir.', steps: [`G₁₁ = 0,1 + 0,1 + 1000 = ${nf(D_GA[0][0])} mS, G₂₂ = 0,1 + 1000 = ${nf(D_GA[1][1])} mS, G₁₂ = G₂₁ = −1000 mS.`, `det G = ${nf(D_GA[0][0])}·${nf(D_GA[1][1])} − 1000² = ${nf(D_DET)} mS²: köşegenlerin çarpımına (≈ 10⁶) göre çok küçük, matris neredeyse tekil.`, `G⁻¹ = (1/det)·[[G₂₂, 1000]; [1000, G₁₁]] → satır toplamları ${nf((D_GA[1][1] + D_GC) / D_DET)} ve ${nf((D_GA[0][0] + D_GC) / D_DET)} kΩ; ‖G⁻¹‖∞ = ${nf(D_NI)} kΩ.`, `‖G‖∞ = ${nf(D_GA[0][0])} + 1000 = ${nf(D_NA)} mS.`, `κ = ${nf(D_NA)}·${nf(D_NI)} ≈ ${fmt(D_KAPPA, 0)} → log₁₀ κ ≈ ${fmt(D_DIG, 1)} basamak kayıp.`, `float ≈ ${fmt(D_F32, 1)} basamak taşır: geriye ≈ ${fmt(D_F32 - D_DIG, 1)} anlamlı basamak kalır.`], result: `κ∞ ≈ ${fmt(D_KAPPA, 0)}; float ile ≈ ${fmt(D_F32 - D_DIG, 0)} basamak güvenilir. 1 Ω’u kısa devre sayıp iki düğümü birleştirmek problemi tek bilinmeyene indirir ve kötü koşulu ortadan kaldırır.`, verify: [D_KAPPA, D_KAPPA2, 1e-6] } },
      { box: 'design', title: 'Gömülü DC tarama çözücüsü', text: 'Bir mikrodenetleyici, 6 düğümlü dirençli bir sensör ağında kaynak gerilimini 0–5 V arasında 256 adımda tarayıp her adımda düğüm gerilimlerini hesaplayacak. **İsterler:** tarama 50 ms içinde bitsin, sonuçlar 1 mV duyarlı olsun. **Kısıtlar:** 2 kB SRAM, 32 bit float, ağdaki en küçük direnç 10 Ω, en büyüğü 1 MΩ. **İpucu:** matris taramada değişmiyor; LU’yu bir kez hesapla. Belleği L ve U’yu A’nın yerine yazarak koru. Koşul sayısını kabaca tahmin et; float yetmiyorsa ölçekleme ya da 10 Ω’luk düğümleri birleştirme seçeneklerini değerlendir.' },
      { box: 'read', text: 'Chapra–Canale, *Numerical Methods for Engineers*: Gauss eleme, LU ayrıştırma, matris tersi ve koşul sayısı. Burden–Faires, *Numerical Analysis*: pivotlama stratejileri, Cholesky ayrıştırma, hata sınırları ve yinelemeli iyileştirme. Vlach–Singhal, *Computer Methods for Circuit Analysis and Design*: düğüm ve değiştirilmiş düğüm (MNA) formülasyonu ve seyrek matris teknikleri.' },
    ],
    recap: 'A = L·U ayrıştırması bir kez yapılıp her yeni sağ taraf için n² işlemle kullanılır; κ(A) = ‖A‖·‖A⁻¹‖ ≈ 10ᵏ ise çözümde ≈ k basamak kaybolur.',
    check: [
      { q: 'Aynı dirençli devrede 1000 farklı kaynak gerilimi için çözüm istiyorsun (n = 100). Her seferinde Gauss eleme yerine LU kullanmak kabaca kaç kat iş kazandırır?', a: 'Gauss her seferinde ≈ n³/3 ≈ 3,3·10⁵ çarpma. LU: bir kez 3,3·10⁵, sonra her b için ≈ n² = 10⁴. Toplam ≈ 3,3·10⁸’e karşı ≈ 1,0·10⁷: yaklaşık 30 kat.' },
      { q: 'Kalan r = b − A·x’in çok küçük çıkması çözümün doğru olduğunu garanti eder mi?', a: 'Hayır. Göreli hata κ(A)·‖r‖/‖b‖ ile sınırlıdır; kötü koşullu bir sistemde (κ büyük) küçük kalanla büyük hata bir arada bulunabilir.' },
    ],
  },
  'l30-integral': {
    blocks: [
      { h: 'Derinleşme: hata terimleri ve Romberg integrali' },
      { p: 'Bileşik yamuk ve Simpson kurallarının hata terimleri Taylor açılımından ya da Euler–Maclaurin formülünden çıkar. [a, b] aralığı n eşit parçaya (h = (b − a)/n) bölündüğünde, aralıkta bir ξ noktası için:' },
      { formula: 'E_T = −(b − a)·h²·f″(ξ)/12,   E_S = −(b − a)·h⁴·f⁽⁴⁾(ξ)/180', where: 'E: tam değer eksi yaklaşım. ξ bilinmez; |f″| ya da |f⁽⁴⁾| için bir üst sınırla hata sınırı verilir.' },
      { p: 'Euler–Maclaurin formülü daha fazlasını söyler: düzgün bir f için yamuk hatası yalnız **çift kuvvetler** içerir, T(h) = I + c₂h² + c₄h⁴ + c₆h⁶ + … Bu yapı Richardson dışdeğerlemesini tekrar tekrar uygulamaya izin verir: **Romberg integrali**. h’yi her seferinde yarıya indirip R(k, 0) = T(h/2ᵏ) hesaplanır, sonra' },
      { formula: 'R(k, j) = (4ʲ·R(k, j − 1) − R(k − 1, j − 1)) / (4ʲ − 1)', where: 'j. sütun h^(2j+2) derecesindedir; j = 1 sütunu Simpson’a eşittir.' },
      { table: { head: ['k (n = 2ᵏ)', 'R(k,0) yamuk', 'R(k,1) Simpson', 'R(k,2)', 'R(k,3)'], rows: D_ROMB.map((r, k) => [`${k} (n = ${2 ** k})`, ...[0, 1, 2, 3].map((j) => (r[j] == null ? '—' : fmt(r[j], 8)))]) } },
      { caption: `∫₀^π sin x dx = 2 için Romberg tablosu (kodla). Yalnız 9 örnekle (n = 8) köşe değeri ${fmt(D_ROMB[3][3], 8)}; hata ${sci(Math.abs(D_ROMB[3][3] - 2), 1)}. Aynı örneklerle yamuk hatası ${sci(Math.abs(D_ROMB[3][0] - 2), 1)}.` },
      { h: 'Derinleşme: Gauss–Legendre kuadratürü' },
      { p: 'Newton–Cotes kuralları (yamuk, Simpson) eşit aralıklı noktalar kullanır; n nokta ile en çok n (n tek ise n − 1) dereceye kadar polinomları tam integre eder. Noktaların **yerini de** serbest bırakırsak 2n serbest parametre (n konum + n ağırlık) olur ve 2n − 1 dereceye kadar tamlık elde edilir. Bu noktalar Legendre polinomlarının kökleridir.' },
      { list: ['2 nokta (aralık [−1, 1]): x = ±1/√3, ağırlıklar 1 ve 1; kübiklere kadar tam.', '3 nokta: x = 0 (ağırlık 8/9) ve x = ±√0,6 (ağırlık 5/9); 5. dereceye kadar tam.', '[a, b] aralığına dönüşüm: t = (a + b)/2 + (b − a)/2·x, integral (b − a)/2 ile çarpılır.', 'Uç noktalar kullanılmaz: uçta tekillik (ör. 1/√t) olan integrallerde de çalışır.'] },
      { p: 'Ölçülen sinyallerde ise örnekler eşit aralıklıdır ve noktayı seçemezsin; Gauss kuadratürü bu yüzden daha çok **formülü bilinen** fonksiyonların (ör. bir model eğrisinin altında kalan enerji) hesabında, sonlu eleman yazılımlarında ve devre modellerinin ön hesaplarında kullanılır.' },
      { example: { title: 'Örnek 4: Dirençte harcanan enerji, üç yöntem', q: `Bir kondansatör deşarjında ${fmt(D_RR, 0)} Ω’luk dirençten i(t) = ${fmt(D_I0 * 1000, 0)} mA·e^(−t/τ) akıyor, τ = 1 ms. 0 ≤ t ≤ 2τ aralığında dirençte harcanan enerjiyi W = R·∫i²dt ile hesapla: (a) tam çözüm, (b) üç noktalı yamuk ve Simpson (t = 0, τ, 2τ), (c) 2 ve 3 noktalı Gauss–Legendre. Hataları karşılaştır.`, steps: [`x = t/τ değişkeniyle W = R·I₀²·τ·∫₀² e^(−2x) dx; R·I₀²·τ = ${fmt(D_RR * D_I0 ** 2 * D_TAU * 1e6, 0)} µJ.`, `Tam: ∫₀² e^(−2x) dx = (1 − e^(−4))/2 = ${fmt(D_GEX, 5)} → W = ${fmt(D_W(D_GEX), 3)} µJ.`, `Yamuk (h = 1): (1/2 + e^(−2) + e^(−4)/2) = ${fmt(D_TR3, 5)}, hata %${fmt((100 * Math.abs(D_TR3 - D_GEX)) / D_GEX, 1)}. Simpson: (1 + 4e^(−2) + e^(−4))/3 = ${fmt(D_SI3, 5)}, hata %${fmt((100 * Math.abs(D_SI3 - D_GEX)) / D_GEX, 1)}.`, `Gauss 2 nokta: orta nokta 1, yarı genişlik 1 → x = 1 ∓ 0,57735: e^(−0,8453) + e^(−3,1547) = ${fmt(D_G2, 5)}, hata %${fmt((100 * Math.abs(D_G2 - D_GEX)) / D_GEX, 1)}.`, `Gauss 3 nokta: (8/9)·e^(−2) + (5/9)·(e^(−0,4508) + e^(−3,5492)) = ${fmt(D_G3, 5)}, hata %${fmt((100 * Math.abs(D_G3 - D_GEX)) / D_GEX, 2)}.`], result: `W ≈ ${fmt(D_W(D_GEX), 2)} µJ. Aynı üç f hesabıyla Gauss–Legendre ≈ ${fmt(D_W(D_G3), 2)} µJ verir; hatası Simpson’ınkinden ≈ ${fmt(Math.abs(D_SI3 - D_GEX) / Math.abs(D_G3 - D_GEX), 0)} kat küçüktür.`, verify: [D_W(D_G3), D_W(D_GEX), 0.005] } },
      { box: 'design', title: 'Güç ölçer firmware’i', text: 'Bir priz tipi güç ölçer, 50 Hz şebekede gerilim ve akımı aynı anda örnekleyip etkin gücü P = (1/T)∫v·i dt ile hesaplayacak. **İsterler:** ±%0,5 doğruluk, her saniye yeni değer. **Kısıtlar:** 10 bit ADC, örnekleme 2 kHz’i aşamaz, iki kanal tek ADC’yi sırayla kullanıyor (kanallar arasında sabit zaman kayması var). **İpucu:** tam periyot üzerinden eşit aralıklı yamuk toplamı neden çok doğrudur? Şebeke frekansı 49,8 Hz olursa pencere ne olur; sıfır geçişlerine göre pencere seçmeyi düşün. Kanal kaymasının faz hatasını interpolasyonla düzeltmeyi değerlendir.' },
      { box: 'read', text: 'Chapra–Canale, *Numerical Methods for Engineers*: Newton–Cotes integrasyon formülleri, Romberg integrali ve Gauss kuadratürü. Burden–Faires, *Numerical Analysis*: bileşik kuralların hata terimleri, Richardson dışdeğerlemesi, uyarlamalı (adaptive) kuadratür.' },
    ],
    recap: 'Yamuk hatası yalnız h’nin çift kuvvetlerini içerir; Richardson’ı tekrarlayan Romberg tablosu az örnekle çok yüksek doğruluk verir. Gauss–Legendre n noktayla 2n − 1 dereceye kadar tamdır.',
    check: [
      { q: 'f(x) = x³ − x fonksiyonunu [0, 2] aralığında 2 noktalı Gauss–Legendre ile integre edersen hata ne olur? Neden?', a: 'Sıfır. 2 noktalı Gauss–Legendre 2·2 − 1 = 3. dereceye kadar her polinomu tam integre eder; x³ − x kübiktir.' },
      { q: 'Romberg tablosunda R(k, 1) sütunu hangi bilinen kurala eşittir ve neden?', a: 'Bileşik Simpson kuralına. (4·T(h/2) − T(h))/3 baş hata terimini (h²) siler; ağırlıklar açılınca 1-4-2-4-…-1 Simpson ağırlıkları çıkar.' },
    ],
  },
  'l30-euler': {
    blocks: [
      { h: 'Derinleşme: yerel ve global hata, A-kararlılık' },
      { p: 'Bir adımlı yöntemin **yerel kesme hatası** (local truncation error, LTE), tam çözümden başlayıp tek adım atınca yapılan hatadır. Yerel hata O(h^(p+1)) ise, T/h adım boyunca birikince **global hata** O(hᵖ) olur; p yöntemin derecesidir. İleri ve geri Euler için p = 1, RK4 için p = 4, yamuk (trapezoidal) yöntemi ve Gear-2 (BDF2) için p = 2.' },
      { p: 'Kararlılığı incelemek için test denklemi y′ = λy kullanılır (RC devresinde λ = −1/τ). Her yöntem bir adımda y’yi bir **büyütme çarpanı** R(z) ile çarpar, z = h·λ. Sayısal çözümün sönmesi için |R(z)| < 1 olmalıdır.' },
      { formula: 'İleri Euler: R = 1 + z,   geri Euler: R = 1/(1 − z),   yamuk: R = (1 + z/2)/(1 − z/2)', where: 'z = hλ; RC devresinde z = −h/τ. Tam çözüm e^z.' },
      { p: 'Sol yarı düzlemin tamamında (Re z < 0) |R| ≤ 1 olan yönteme **A-kararlı** denir: geri Euler, yamuk ve BDF2 A-kararlıdır; ileri Euler ve RK4 değildir. Ama A-kararlılık her şey değildir. Yamuk yönteminde z → −∞ iken R → −1: çok hızlı bir mod sönmez, her adımda işaret değiştirerek **salınır** (trapezoidal ringing). Geri Euler ve BDF2’de R → 0: hızlı modlar bir adımda silinir (L-kararlılık).' },
      { table: { head: ['x = h/τ', 'tam e^(−x)', 'ileri Euler 1 − x', 'geri Euler 1/(1 + x)', 'yamuk (1 − x/2)/(1 + x/2)'], rows: D_AMP.map((r) => [nf(r[0]), ...r.slice(1).map((q) => (Math.abs(q) < 1e-3 ? sci(q, 1) : mn(nf(q))))]) } },
      { caption: 'Büyütme çarpanları (kodla). x büyüdükçe yamuk −1’e yaklaşır: kararlı ama salınımlı; geri Euler 0’a gider.' },
      { h: 'Derinleşme: sert (stiff) sistemler ve adım denetimi' },
      { p: 'Bir devrede hem çok hızlı hem çok yavaş zaman sabitleri varsa (ör. 10 µs’lik bir parazit RC ile 10 ms’lik bir süzgeç) sisteme **sert** ya da katı (stiff) denir. Açık yöntemlerde adımı **en hızlı** mod sınırlar (h < 2τ_min), oysa doğruluk açısından yalnız yavaş modu izlemek yeterlidir. Örtük (implicit) yöntemler bu kısıtı kaldırır; her adımda bir denklem (doğrusal olmayan devrede Newton) çözmek gerekse de toplam iş çok daha azdır. Devre simülatörlerinin örtük yöntemleri seçmesinin nedeni budur.' },
      { list: ['SPICE türü programlar varsayılan olarak yamuk yöntemini, isteğe bağlı olarak Gear (BDF) yöntemlerini kullanır; bu uygulama Gear-2 kullanır.', '**Adım denetimi:** LTE, iki farklı dereceli tahminin farkından ya da bölünmüş farklardan kestirilir; LTE toleransı aşarsa adım reddedilip küçültülür, çok küçükse büyütülür.', 'Kesintili kaynaklarda (kare dalga kenarı) adım kenara denk getirilir; aksi hâlde kenar yuvarlanır.', 'Bu uygulamada adım LTE ile denetlenmez: temel adım 0,5 ms’dir; devrede AC kaynak varsa adım en yüksek frekansın periyodunun 1/40’ına (en az 10 µs) iner, Newton yakınsamazsa adım ikiye bölünüp yeniden denenir. LTE tabanlı adım reddi simülatörde modellenmez; sonucu adımı küçülterek sınamak iyi bir alışkanlıktır.'] },
      { example: { title: 'Örnek 5: Sert RC devresi', q: `Bir devrede τ₁ = ${fmt(D_T1 * 1e6, 0)} µs ve τ₂ = ${fmt(D_T2 * 1000, 0)} ms zaman sabitli iki bağımsız mod var; ${fmt(D_TEND * 1000, 0)} ms’lik bir benzetim yapılacak. (a) İleri Euler’le kararlılık için en az kaç adım gerekir? (b) Geri Euler’le h = τ₂/50 seçilirse kaç adım atılır, hızlı mod bir adımda ne kadar söner? (c) Aynı h ile yamuk yöntemi hızlı modu nasıl işler?`, steps: [`(a) Kararlılık: h < 2τ₁ = ${fmt(2 * D_T1 * 1e6, 0)} µs → N ≥ ${fmt(D_TEND * 1000, 0)} ms / ${fmt(2 * D_T1 * 1e6, 0)} µs = ${D_NFE} adım (doğruluk için bunun da birkaç katı).`, `(b) h = ${fmt(D_HBE * 1000, 1)} ms → N = ${D_NBE} adım. Hızlı mod için x = h/τ₁ = ${fmt(D_HBE / D_T1, 0)}: R = 1/(1 + ${fmt(D_HBE / D_T1, 0)}) = ${fmt(D_BEF, 4)}, ilk adımda %${fmt(100 * (1 - D_BEF), 1)} söner.`, `Yavaş mod için x = h/τ₂ = ${nf(D_HBE / D_T2)}: sayısal çözüm (1 + x)⁻ⁿ ≈ e^(−nx)·e^(nx²/2); göreli hata t/τ₂·x/2 kadar büyür, mutlak hatanın en büyüğü t = τ₂’de ≈ x/(2e), yani başlangıç genliğine göre %${fmt(100 * D_BEERR, 2)}.`, `(c) Yamuk: R = (1 − ${fmt(D_HBE / D_T1 / 2, 0)})/(1 + ${fmt(D_HBE / D_T1 / 2, 0)}) = ${fmt(D_TRF, 3).replace('-', '−')}. Hızlı mod her adımda işaret değiştirir; 10 adım sonra genliği hâlâ %${fmt(100 * D_TR10, 1)}.`], result: `İleri Euler ≥ ${D_NFE} adım, geri Euler ${D_NBE} adım (≈ ${fmt(D_NFE / D_NBE, 0)} kat az). Yamuk aynı adımda kararlı ama hızlı modu salınımlı bırakır; bu durumda BDF2 ya da birkaç geri Euler adımı tercih edilir.`, verify: [D_NFE, 2500, 1e-9] } },
      { box: 'design', title: 'Anahtarlamalı güç kaynağı benzetimi', text: '100 kHz’de anahtarlanan bir buck dönüştürücünün (L = 22 µH, C = 100 µF, yük 5 Ω) 20 ms’lik açılış geçici rejimini benzetecek bir program tasarla. **İsterler:** çıkış geriliminin ortalaması ±%0,5, dalgacık tepe-tepe ±%10 doğru. **Kısıtlar:** toplam adım sayısı 10⁶’yı geçmesin. **İpucu:** anahtarlama kenarları adım sınırına denk gelmeli; bir periyotta kaç adım gerekir? LC’nin doğal frekansı ile anahtarlama periyodunu karşılaştır; yamuk yönteminin kenarlardan sonra salınım üretme riskini nasıl azaltırsın (kenardan sonra bir-iki geri Euler adımı)?' },
      { box: 'read', text: 'Chapra–Canale, *Numerical Methods for Engineers*: Euler ve Runge–Kutta yöntemleri, adım denetimi, sert sistemler. Burden–Faires, *Numerical Analysis*: başlangıç değer problemleri, çok adımlı yöntemler, mutlak kararlılık bölgeleri. Vlach–Singhal, *Computer Methods for Circuit Analysis and Design*: zaman tanım bölgesi analizinde integrasyon yöntemleri ve kararlılık.' },
    ],
    recap: 'Kararlılık y′ = λy testindeki büyütme çarpanı R(hλ) ile incelenir; A-kararlı örtük yöntemler sert devrelerde adımı hızlı moddan bağımsız kılar; yamuk yöntemi büyük h/τ’da salınır (ringing), geri Euler ve BDF2 sönümler.',
    check: [
      { q: 'Yamuk yöntemi A-kararlı olduğu hâlde neden büyük h/τ değerlerinde sorun çıkarır?', a: 'Büyütme çarpanı (1 − x/2)/(1 + x/2), x → ∞ iken −1’e gider: hızlı mod sönmez, her adımda işaret değiştirip yavaş söner (ringing). Geri Euler’de çarpan 1/(1 + x) → 0 olduğu için bu görülmez.' },
      { q: 'Bir yöntemin yerel kesme hatası O(h³) ise global hatası hangi derecededir? Neden?', a: 'O(h²). Sabit bir aralığı geçmek için T/h adım gerekir; her adımda O(h³) hata birikince toplam (T/h)·O(h³) = O(h²) olur.' },
    ],
  },
  'l30-egri': {
    blocks: [
      { h: 'Derinleşme: normal denklemler ve uyum kalitesi' },
      { p: 'En küçük kareler matris biçiminde daha genel yazılır. Model y ≈ c₀·φ₀(x) + c₁·φ₁(x) + … (doğru için φ₀ = 1, φ₁ = x; polinom için φ_j = xʲ) ise m ölçüm satırından A matrisi kurulur, A_ij = φ_j(x_i). Artıkların karesi S = ‖y − A·c‖² en küçük olduğunda gradyan sıfırdır:' },
      { formula: 'AᵀA·c = Aᵀy   (normal denklemler)', where: 'Doğru için AᵀA = [[n, Σx]; [Σx, Σx²]], Aᵀy = [Σy; Σxy]; çözüm a = Sxy/Sxx, b = ȳ − a·x̄.' },
      { p: 'Normal denklemler hızlıdır ama AᵀA’nın koşul sayısı A’nınkinin **karesidir**; yüksek dereceli polinomlarda ve 30.5’te gördüğün gibi merkezlenmemiş verilerde basamak kaybı büyür. Sayısal kütüphaneler bu yüzden QR ayrıştırması ya da tekil değer ayrıştırması (SVD) kullanır.' },
      { p: 'Uyumun kalitesi iki sayıyla özetlenir. **Belirleme katsayısı** R² = 1 − S/S_yy, verideki değişimin modelce açıklanan kesridir (S_yy = Σ(y − ȳ)²). **Standart hata** s = √(S/(n − p)), p parametre sayısı (doğruda 2); eğimin belirsizliği s_a = s/√S_xx’tir. Ölçüm hatası bağımsız ve normal dağılımlıysa eğimin %95 güven aralığı a ± t·s_a olur; t, n − 2 serbestlik dereceli Student dağılımından okunur.' },
      { list: ['R² yüksek olması modelin doğru biçimli olduğunu göstermez: eğri bir veriye doğru uydurulsa da R² 0,99 çıkabilir; artıkların grafiğine (30.5’teki gibi) bakmak gerekir.', 'Parametre eklemek S’yi hep düşürür; n noktaya n − 1 dereceli polinom S = 0 verir (aşırı uyum, overfitting).', 'Ölçümlerin belirsizlikleri farklıysa ağırlıklı en küçük kareler kullanılır: her terim 1/σ_i² ile çarpılır.'] },
      { h: 'Derinleşme: Runge olgusu ve kübik eğri (spline)' },
      { p: 'Çok sayıda noktadan tek bir yüksek dereceli interpolasyon polinomu geçirmek tehlikelidir. Eşit aralıklı noktalarda polinom, noktalar arasında ve özellikle aralık uçlarına yakın yerlerde şiddetle salınır (**Runge olgusu**). Hata formülü f(x) − p(x) = f⁽ⁿ⁺¹⁾(ξ)/(n + 1)!·Π(x − x_i) bunun nedenini gösterir: Π(x − x_i) çarpımı eşit aralıklı noktalarda uçlarda çok büyür. Chebyshev noktaları x_i = cos((2i + 1)π/(2n + 2)) bu çarpımın en büyük değerini en aza indirir.' },
      { fig: rungeFig, caption: `1/(1 + 25x²) fonksiyonuna 10. dereceden interpolasyon (kodla). Eşit aralıklı noktalarla en büyük hata ≈ ${fmt(D_RMAX, 2)}, Chebyshev noktalarıyla ≈ ${fmt(D_CMAX, 2)}.` },
      { p: 'Pratikte daha iyi çözüm, parçalı düşük dereceli polinomlardır. **Kübik spline**, her aralıkta ayrı bir 3. derece polinom kullanır ve düğüm noktalarında fonksiyonun yanında birinci ve ikinci türevin de sürekli olmasını ister. Bu koşullar üç köşegenli bir doğrusal sisteme yol açar (30.2’deki gibi, fill-in olmadan O(n) işlemle çözülür). Termistör ve termokupl tabloları, motor sürücülerinin akım–tork eğrileri gibi kalibrasyon verileri genellikle böyle tutulur.' },
      { example: { title: 'Örnek 5: Uyumun kalitesi ve eğimin güven aralığı', q: `Örnek 2’deki dört nokta (x = ${F_X.join(', ')}; y = ${F_Y.join(', ')}) için en küçük kareler doğrusu y = ${nf(F1.a)}·x + ${nf(F1.b)} bulunmuştu. R²’yi, standart hatayı ve eğimin %95 güven aralığını hesapla (t₀,₀₂₅;₂ = ${nf(D_T975)}).`, steps: [`x̄ = ${nf(D_XO)}, ȳ = ${nf(D_YO)}; S_xx = ${nf(D_SXX)}, S_xy = ${nf(D_SXY)}, S_yy = ${nf(D_SYY)}.`, `Artık kareler toplamı S = S_yy − a·S_xy = ${nf(D_SYY)} − ${nf(F1.a)}·${nf(D_SXY)} = ${nf(F_S)} (Örnek 2 ile aynı).`, `R² = 1 − S/S_yy = 1 − ${nf(F_S)}/${nf(D_SYY)} = ${fmt(D_R2, 4)}.`, `s = √(S/(n − 2)) = √(${nf(F_S)}/2) = ${fmt(D_SE, 4)}; s_a = s/√S_xx = ${fmt(D_SA, 4)}.`, `%95 aralık: a ± t·s_a = ${nf(F1.a)} ± ${nf(D_T975)}·${fmt(D_SA, 4)} = ${nf(F1.a)} ± ${fmt(D_T975 * D_SA, 2)}.`], result: `R² ≈ ${fmt(D_R2, 3)}, eğim ${nf(F1.a)} ± ${fmt(D_T975 * D_SA, 2)} (%95). R² yüksek görünse de yalnız 2 serbestlik derecesi olduğu için eğim belirsizliği büyüktür: daha çok nokta gerekir.`, verify: [D_R2, D_R2B, 1e-9] } },
      { box: 'design', title: 'Termokupl doğrusallaştırma tablosu', text: 'K tipi termokuplun gerilim–sıcaklık eğrisi 0–400 °C aralığında hafifçe büküktür. Bir mikrodenetleyicide gerilimden sıcaklığa dönüşüm yapacaksın. **İsterler:** aralık boyunca ±0,5 °C model hatası. **Kısıtlar:** en çok 64 bayt tablo, kayan nokta yok (yalnız 16/32 bit tamsayı). **İpucu:** üç seçenek: tek bir yüksek dereceli polinom, eşit aralıklı parçalı doğrusal tablo, parçalı kübik. Her biri için gereken katsayı sayısını ve en kötü hatayı kestir; Runge olgusunu ve tamsayı ölçeklemesini (sabit nokta) unutma.' },
      { box: 'read', text: 'Chapra–Canale, *Numerical Methods for Engineers*: en küçük kareler regresyonu, genel doğrusal en küçük kareler, polinom interpolasyonu ve spline. Burden–Faires, *Numerical Analysis*: Lagrange interpolasyonu, Chebyshev noktaları, kübik spline ve ayrık en küçük kareler yaklaşımı.' },
    ],
    recap: 'Normal denklemler AᵀA·c = Aᵀy genel en küçük karelerdir; R², standart hata ve eğimin güven aralığı uyumun kalitesini verir. Eşit aralıklı yüksek dereceli interpolasyon Runge salınımı yapar; Chebyshev noktaları ya da kübik spline kullanılır.',
    check: [
      { q: 'Normal denklemler yerine QR ayrıştırması neden daha güvenli kabul edilir?', a: 'AᵀA’nın koşul sayısı A’nınkinin karesidir; normal denklemler kurulurken basamaklar iki kat hızlı kaybolur. QR doğrudan A üzerinde çalışır ve bu kareyi almaz.' },
      { q: '21 eşit aralıklı kalibrasyon noktasından 20. dereceden bir polinom geçirmek neden kötü bir fikirdir, ne önerirsin?', a: 'Runge olgusu: polinom noktalarda tam geçse de aralarda, özellikle uçlarda büyük salınım yapar ve ölçüm gürültüsünü büyütür. Parçalı doğrusal ya da kübik spline interpolasyon veya fiziğe uygun az parametreli bir modelle en küçük kareler kullanılmalı.' },
    ],
  },
};

for (const [id, d] of Object.entries(DEEP)) {
  const th = THEORY[id];
  const i = th.findIndex((b) => b.recap);
  th[i].recap.push(d.recap);
  th.splice(i, 0, ...d.blocks);
  th.find((b) => b.check).check.push(...d.check);
}
