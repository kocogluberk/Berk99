// Föy partisi prj-u: föyü zaten olan 86 üniversite projesinin hatalar / cevaplar / ileri çalışma ekleri.
// Aşağıdaki tablo, cevaplarda yazan hesap sonuçlarını metinden okur ve İKİNCİ bir yoldan (düğüm denklemleri,
// sayısal çözüm, benzetim ya da doğruluk tablosu taraması) bulunan değerle karşılaştırır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../src/projects.js';
import LABS from '../src/labs/prj-u.js';
import { Simulation } from '../src/sim/simulation.js';

const { PI, sqrt, log, log10, exp, abs, cos, sin, atan2, hypot, acos, max, min, floor } = Math;
const TOL = 0.03;
const VT = 0.02585;

// --- sayısal araçlar ---------------------------------------------------------------------------------------
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cdiv = (a, b) => {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
};
const csub = (a, b) => [a[0] - b[0], a[1] - b[1]];

/**
 * Değiştirilmiş düğüm analizi (f = 0: doğru akım). Elemanlar: ['R'|'C'|'L', a, b, değer], ['V', a, b, V],
 * ['I', a, b, I] (a'dan b'ye), ['G', a, b, c, d, gm] (a'dan b'ye gm·v_cd), ['O', çıkış, artı, eksi] ideal op-amp.
 * Düğüm 0 topraktır. v(düğüm) ve i(k) (k. gerilim kaynağının akımı) döner.
 */
function mna(f, els) {
  const id = new Map([[0, -1]]);
  for (const e of els) for (const n of e[0] === 'G' ? e.slice(1, 5) : e[0] === 'O' ? e.slice(1, 4) : e.slice(1, 3)) if (!id.has(n)) id.set(n, id.size - 1);
  const N = id.size - 1;
  const src = els.filter((e) => e[0] === 'V' || e[0] === 'O');
  const n = N + src.length;
  const A = Array.from({ length: n }, () => Array.from({ length: n + 1 }, () => [0, 0]));
  const add = (r, c, v) => {
    if (r < 0 || c < 0) return;
    A[r][c] = [A[r][c][0] + v[0], A[r][c][1] + v[1]];
  };
  const w = 2 * PI * f;
  for (const e of els) {
    const [a, b] = [id.get(e[1]), id.get(e[2])];
    if ('RCL'.includes(e[0])) {
      const y = e[0] === 'R' ? [1 / e[3], 0] : e[0] === 'C' ? [0, w * e[3]] : [0, -1 / (w * e[3])];
      add(a, a, y);
      add(b, b, y);
      add(a, b, [-y[0], -y[1]]);
      add(b, a, [-y[0], -y[1]]);
    } else if (e[0] === 'I') {
      add(a, n, [-e[3], 0]);
      add(b, n, [e[3], 0]);
    } else if (e[0] === 'G') {
      const [c, d] = [id.get(e[3]), id.get(e[4])];
      add(a, c, [e[5], 0]);
      add(a, d, [-e[5], 0]);
      add(b, c, [-e[5], 0]);
      add(b, d, [e[5], 0]);
    }
  }
  src.forEach((e, k) => {
    const r = N + k;
    if (e[0] === 'V') {
      const [a, b] = [id.get(e[1]), id.get(e[2])];
      add(a, r, [1, 0]);
      add(b, r, [-1, 0]);
      add(r, a, [1, 0]);
      add(r, b, [-1, 0]);
      add(r, n, [e[3], 0]);
    } else {
      add(id.get(e[1]), r, [1, 0]);
      add(r, id.get(e[2]), [1, 0]);
      add(r, id.get(e[3]), [-1, 0]);
    }
  });
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let r = k + 1; r < n; r++) if (hypot(...A[r][k]) > hypot(...A[p][k])) p = r;
    [A[k], A[p]] = [A[p], A[k]];
    for (let r = 0; r < n; r++) {
      if (r === k) continue;
      const m = cdiv(A[r][k], A[k][k]);
      if (!m[0] && !m[1]) continue;
      for (let c = k; c <= n; c++) A[r][c] = csub(A[r][c], cmul(m, A[k][c]));
    }
  }
  const x = A.map((r, k) => cdiv(r[n], r[k]));
  const v = (q) => (id.get(q) < 0 ? [0, 0] : x[id.get(q)]);
  return { v, mag: (q) => hypot(...v(q)), arg: (q) => (atan2(v(q)[1], v(q)[0]) * 180) / PI, dc: (q) => v(q)[0], i: (k) => x[N + k] };
}

/** x′ = f(x, t) — klasik RK4; her adımda cb(t, x), false dönerse durur */
function rk(f, x0, T, n, cb) {
  let x = [...x0];
  const h = T / n;
  const ax = (k, s) => x.map((v, i) => v + s * k[i]);
  for (let s = 0; s < n; s++) {
    const t = s * h;
    const k1 = f(x, t);
    const k2 = f(ax(k1, h / 2), t + h / 2);
    const k3 = f(ax(k2, h / 2), t + h / 2);
    const k4 = f(ax(k3, h), t + h);
    x = x.map((v, i) => v + (h * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) / 6);
    if (cb && cb(t + h, x) === false) break;
  }
  return x;
}

/** f’nin [lo, hi] içindeki kökü (ikiye bölme) */
const root = (f, lo, hi) => {
  const s = f(lo) > 0;
  for (let k = 0; k < 80; k++) {
    const m = (lo + hi) / 2;
    if (f(m) > 0 === s) lo = m;
    else hi = m;
  }
  return lo;
};
/** n noktalı tarama ile en büyük f; [x, f(x)] */
const peak = (f, lo, hi, n = 4000) => {
  let b = [lo, -Infinity];
  for (let k = 0; k <= n; k++) {
    const x = lo + ((hi - lo) * k) / n;
    const y = f(x);
    if (y > b[1]) b = [x, y];
  }
  return b;
};
const mean = (f, n = 20000) => {
  let s = 0;
  for (let k = 0; k < n; k++) s += f((k + 0.5) / n);
  return s / n;
};
/** Gerçel katsayılı polinomun kökleri (Durand–Kerner); katsayılar en yüksek dereceden */
function roots(c) {
  const n = c.length - 1;
  let z = Array.from({ length: n }, (_, k) => {
    const r = 1 + abs(c[n] / c[0]) ** (1 / n);
    return [r * cos(2.1 * k + 0.4), r * sin(2.1 * k + 0.4)];
  });
  for (let it = 0; it < 500; it++)
    z = z.map((x, i) => {
      let p = [1, 0];
      for (let k = 1; k <= n; k++) p = cmul(p, x).map((v, j) => v + (j ? 0 : c[k] / c[0]));
      let q = [1, 0];
      z.forEach((y, j) => j !== i && (q = cmul(q, csub(x, y))));
      return csub(x, cdiv(p, q));
    });
  return z;
}
/** Tekrarlanabilir düzgün dağılımlı rastgele sayı */
const rng = (s = 12345) => () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;

/** Projeyi kurar, before ile değiştirir, s saniye çalıştırır; read(etiket) alet okuması */
function sim(name, s, before) {
  const c = PROJECTS.find((p) => p.name === name).build();
  before?.(c);
  const m = new Simulation(c);
  for (let k = 0; k < Math.round(s * 60); k++) m.advance(1 / 60);
  return (label) => {
    const x = c.components.find((q) => q.label === label) ?? assert.fail(`${name}: ${label} yok (${c.components.map((q) => q.label).join(', ')})`);
    const r = m.result.comp.get(x.id);
    return abs(r.reading ? r.reading.value : r.V);
  };
}

// --- yinelenen devreler ------------------------------------------------------------------------------------
const opamp = (rs, r3, r4) => mna(0, [['V', 'g', 0, 1], ['R', 'g', 'a', rs || 1e-6], ['R', 'a', 'm', r3], ['R', 'm', 'o', r4], ['O', 'o', 0, 'm']]).mag('o');
const tee = (f, dc = 1) => mna(f, [['V', 'i', 0, 1], ['R', 'i', 'a', 1e4], ['R', 'a', 'o', 1e4], ['C', 'a', 0, 30e-9], ['C', 'i', 'b', 15e-9 * dc], ['C', 'b', 'o', 15e-9], ['R', 'b', 0, 5e3]]).mag('o');
const ladder = (code, msb) => {
  const els = [['R', 'n0', 0, 2]];
  for (let k = 0; k < 6; k++) {
    els.push(['V', `b${k}`, 0, (code >> k) & 1], ['R', `b${k}`, `n${k}`, k === 5 ? msb : 2]);
    if (k) els.push(['R', `n${k - 1}`, `n${k}`, 1]);
  }
  return mna(0, els).dc('n5') * 64;
};
const butter = (n, x) => {
  // çarpanlarına ayrılmamış Butterworth polinomu, s = jx
  const c = { 3: [1, 2, 2, 1], 4: [1, 2.613126, 3.414214, 2.613126, 1] }[n];
  let p = [0, 0];
  for (const k of c) p = cmul(p, [0, x]).map((v, j) => v + (j ? 0 : k));
  return 1 / hypot(...p);
};
const rlcStep = (z, w, T, cb) => rk(([x, v]) => [v, w * w * (1 - x) - 2 * z * w * v], [0, 0], T, 20000, cb);
/** Durum geçiş fonksiyonunda, geçerli kümeye girmek için gereken en çok saat darbesi */
const recover = (next, bad, good) =>
  max(
    ...bad.map((s) => {
      let k = 0;
      while (!good.includes(s)) {
        s = next(s);
        if (++k > 50) return Infinity;
      }
      return k;
    }),
  );
const agm = (k) => {
  // tam eliptik integraller K(k), E(k) — aritmetik-geometrik ortalama
  let [a, b, c, s, p] = [1, sqrt(1 - k * k), k, (k * k) / 2, 1];
  while (abs(c) > 1e-15) {
    [a, b, c] = [(a + b) / 2, sqrt(a * b), (a - b) / 2];
    s += p * c * c;
    p *= 2;
  }
  const K = PI / (2 * a);
  return [K, K * (1 - s)];
};
const alpha = (V, a) => (V / (2 * PI)) * (1 + cos((a * PI) / 180));
const bridge = (R4) =>
  mna(0, [['V', 'e', 0, 5], ['R', 'e', 'a', 1e3], ['R', 'a', 'b', 2200], ['R', 'a', 'c', 3300], ['R', 'b', 0, 2200], ['R', 'c', 0, R4], ['R', 'b', 'c', 1e3]]);
const ledI = (k = 1) => root((i) => 5 - 330 * i - 1.9 * VT * log(i / (4.3e-9 * k) + 1) - 2 * VT * log(i / (2.1903e-18 * k) + 1), 1e-7, 0.015);

/**
 * { 'proje adı': [[soru sırası, /sayıyı yakalayan ifade/, () => ikinci yoldan değer, tolerans?], …] }
 * Tolerans verilmezse %3'tür; daha geniş olanların gerekçesi satır sonundadır.
 */
const T = {
  'Ortak emetörlü BJT yükselteç (BC547)': [
    [3, /tepede %(\d+) artar/, () => (exp(0.01 / VT) / mean((x) => exp((0.01 * sin(2 * PI * x)) / VT)) - 1) * 100],
    [4, /r_π de katılınca ≈ (\d+(?:,\d+)?)/, () => {
      const gm = 2.93e-3 / VT;
      return mna(0, [['V', 'b', 0, 1], ['R', 'b', 'e', 250 / gm], ['G', 'c', 'e', 'b', 'e', gm], ['R', 'e', 0, 100], ['R', 'c', 0, 2200], ['R', 'c', 0, 1e4]]).mag('c');
    }],
  ],
  'Enstrümantasyon yükselteci ve NTC köprüsü': [
    [1, /R4\/\(R3 \+ 5 kΩ\) ≈ (\d+(?:,\d+)?)/, () => opamp(5e3, 1e4, 1e5)],
    [2, /− 1 ≈ (\d+(?:,\d+)?) olur/, () => mna(0, [['V', 'g', 0, 1], ['R', 'g', 'm', 1e4], ['R', 'm', 'o', 1e4], ['R', 'g', 'p', 1e4], ['R', 'p', 0, 10100], ['O', 'o', 'p', 'm']]).mag('o')],
  ],
  'Sallen–Key Butterworth alçak geçiren süzgeç': [
    [1, /olduğundan (−\d+(?:,\d+)?) dB/, () => 20 * log10(mna(968, [['V', 'i', 0, 1], ['R', 'i', 'a', 15e3], ['R', 'a', 'p', 8200], ['C', 'a', 'o', 10e-9], ['C', 'p', 0, 22e-9], ['O', 'o', 'p', 'o']]).mag('o'))],
    [5, /ilk kat (\d+(?:,\d+)?)/, () => {
      // (s² + as + 1)(s² + bs + 1): a + b = 2,6131, ab = 1,4142
      const a = root((x) => x * (2.613126 - x) - 1.414214, 1.31, 2.6);
      return 1 / a;
    }],
  ],
  'Op-amp gevşemeli osilatör (Schmitt + RC)': [
    [1, /simetrik durumdaki (\d+(?:,\d+)?) ms/, () => {
      const b = (4.7 / 14.7) * 10.5;
      let t = 0;
      rk(([v]) => [(10.5 - v) / 0.033], [-b], 0.05, 20000, (s, [v]) => ((t = s), v < b));
      return 2 * t * 1e3;
    }],
  ],
  'Seri RLC rezonans: Q ve bant genişliği': [
    [2, /≈ (\d+) Hz \(f₀/, () => peak((f) => mna(f, [['V', 'i', 0, 1], ['R', 'i', 'a', 170], ['L', 'a', 'c', 0.1], ['C', 'c', 0, 0.22e-6]]).mag('c'), 1000, 1150, 1500)[0], 0.002],
  ],
  'Op-amp integratör: kareden üçgen dalga': [
    [5, /yarım periyot içinde %(\d+) azalır/, () => (1 - rk(([v]) => [1 - v / 0.1], [0], 0.025, 500, null).reduce((_, v) => 1 - v / 0.1, 0)) * 100],
  ],
  'Ayrık buck dönüştürücü (5 kHz)': [
    [3, /K = 2L·f_s\/R = 0,1 ile ≈ (\d+(?:,\d+)?) V/, () => {
      let [i, v] = [0, 9];
      const h = 5e-7;
      for (let k = 0; k < 6e5; k++) {
        const on = k % 400 < 200;
        i = max(0, i + ((on ? 12 - v : i > 0 ? -v : 0) / 4.7e-3) * h);
        v += ((i - v / 470) / 1e-4) * h;
      }
      return v;
    }],
  ],
  'Ayrık boost dönüştürücü (5 kHz)': [[1, /≈ (\d+(?:,\d+)?) kat tepe/, () => peak((D) => 1 / (1 - D + 0.003 / (1 - D)), 0.5, 0.999)[1]]],
  'Köprü doğrultucu, filtre ve 7805 regülasyonu': [
    [2, /ancak ≈ (\d+(?:,\d+)?) A’de/, () => root((I) => 15.4 - rk(() => [I / 1e-3], [0], 0.01, 100)[0] - 7, 0.1, 2)],
  ],
  'Arduino ile dijital PI denetimi (RC tesis)': [
    [1, /sanal kısım ω_d (\d+(?:,\d+)?)/, () => abs(roots([0.235, 1 + 2.006 * 0.5, 2.006 * 5])[0][1])],
  ],
  'R-2R merdiven DAC ile dalga üreteci (6 bit)': [[1, /basamak \+1 yerine (−\d+(?:,\d+)?) LSB/, () => ladder(32, 2.1) - ladder(31, 2.1)]],
  '3 bit senkron yukarı sayıcı (74HC74)': [
    [3, /en çok (iki) saat/, () => {
      const nx = (s) => {
        const [q0, q1, q2] = [s & 1, (s >> 1) & 1, s >> 2];
        return (1 - q0) | (((1 - q2) * (1 - q1) * q0) | (q1 * (1 - q0))) << 1 | ((q1 * q0) | (q2 * (1 - q0))) << 2;
      };
      for (let s = 0; s < 6; s++) assert.equal(nx(s), (s + 1) % 6);
      return recover(nx, [6, 7], [0, 1, 2, 3, 4, 5]);
    }, 0],
  ],
  'Thevenin eşdeğeri ve maksimum güç aktarımı': [
    [2, /yerine (\d+(?:,\d+)?) mA/, () => -mna(0, [['V', 's', 0, 12], ['R', 's', 'x', 1e3], ['R', 'x', 0, 2200], ['R', 'x', 'a', 470], ['R', 'a', 0, 10]]).dc('a') * -100, 0.005],
    [4, /P_max ≈ (\d+(?:,\d+)?) mW/, () => {
      const v = mna(0, [['V', 's', 0, 12], ['R', 's', 'x', 1e3], ['R', 'x', 0, 2200], ['R', 'x', 'a', 470], ['R', 'a', 0, 578.75]]).dc('a');
      return (v * v) / 578.75 * 1e3;
    }],
  ],
  'Villard–Greinacher gerilim katlayıcı': [[2, /Simülasyonda ≈ (\d+(?:,\d+)?) V/, () => sim('Villard–Greinacher gerilim katlayıcı', 1, (c) => (c.components.find((x) => x.label === 'R_L').props.resistance = 1e4))('R_L')]],
  'Op-amp ağırlıklı toplayıcı: 3 bitlik DAC': [
    [3, /ideal basamak (\d+(?:,\d+)?) V/, () => {
      const v = (b) => mna(0, [['V', 'r', 0, 5], ...[40200, 2e4, 1e4].flatMap((R, k) => ((b >> k) & 1 ? [['R', 'r', 'm', R]] : [['R', 0, 'm', R]])), ['R', 'm', 'o', 1e4], ['O', 'o', 0, 'm']]).mag('o');
      return v(4) - v(3);
    }, 0.005],
  ],
  'Twin-T çentik süzgeci': [
    [2, /bandı (\d+)–/, () => root((f) => tee(f) - Math.SQRT1_2, 50, 1000)],
    [4, /en derin nokta ≈ (\d+) Hz/, () => peak((f) => -tee(f, 1.1), 950, 1150, 1000)[0], 0.01],
  ],
  'Ortak kaynaklı MOSFET yükselteç (2N7000)': [
    [2, /1,65 mA’den (\d+(?:,\d+)?) mA/, () => {
      const VG = (12 * 330) / 1330;
      const Vth = VG - 1.65e-3 * 470 - 0.101;
      return root((i) => 0.5 * ((2 * 1.65e-3) / 0.101 ** 2) * max(0, VG - 470 * i - Vth - 0.1) ** 2 - i, 0, 1.65e-3) * 1e3;
    }],
  ],
  'Ters çeviren buck-boost dönüştürücü (5 kHz)': [[3, /%95’te ≈ (\d+) V/, () => peak((D) => ((12 * D) / (1 - D) - 0.4) / (1 + 0.003 / (1 - D) ** 2), 0.5, 0.999)[1]]],
  'LM317 regülatör: kayıp, verim ve soğutucu': [
    [1, /1\/0,85 − 1\) ≈ (\d+(?:,\d+)?) W/, () => root((p) => 5.19 ** 2 / 22 / (5.19 ** 2 / 22 + p) - 0.85, 0.01, 1)],
    [2, /2,4 kΩ’da bu (\d+(?:,\d+)?) mA/, () => mna(0, [['V', 'o', 'j', 1.25], ['R', 'o', 'j', 2400], ['R', 'j', 0, 7500]]).i(0)[0] * -1e3],
  ],
  'Güç faktörü düzeltme (RL yük + kondansatör)': [
    [1, /\)² ≈ (\d+(?:,\d+)?)/, () => {
      const I = (C) => hypot(...mna(50, [['V', 'i', 0, 12], ['R', 'i', 'a', 1], ['R', 'a', 'b', 49], ['L', 'b', 0, 0.15], ['C', 'a', 0, C]]).i(0));
      return (I(33e-6) / I(1e-15)) ** 2;
    }],
  ],
  'Histerezisli aç-kapa denetim (Arduino + RC tesis)': [
    [1, /5 ms ile T ≈ (\d+) ms/, () => {
      let [y, on, wait, last, per] = [380, true, -1, 0, 0];
      const h = 1e-5;
      for (let t = 0; t < 3; t += h) {
        y += (((on ? 503 : 0) - y) / 0.5) * h;
        if (wait < 0 && (on ? y >= 410 : y <= 350)) wait = 0.005;
        else if (wait >= 0 && (wait -= h) < 0) {
          on = !on;
          if (on) [per, last] = [t - last, t];
        }
      }
      return per * 1e3;
    }],
  ],
  'Birinci derece tesis tanılama: K ve τ': [
    [1, /olur ve K ≈ (\d+(?:,\d+)?)/, () => (mna(0, [['V', 'i', 0, 1], ['R', 'i', 'y', 22025], ['R', 'y', 0, 47e3], ['R', 'y', 0, 1e6], ['R', 'y', 0, 1e7]]).dc('y') * 1023) / 255, 0.01],
  ],
  '1 bitlik tam toplayıcı (74HC86/08/32)': [
    [3, /4 \+ 4 \+ 1 = (\d+) kapı/, () => {
      let n = 0;
      const nand = (a, b) => (n++, 1 - a * b);
      for (let k = 0; k < 8; k++) {
        const [a, b, c] = [k & 1, (k >> 1) & 1, k >> 2];
        const n1 = nand(a, b);
        const p = nand(nand(a, n1), nand(b, n1));
        const n5 = nand(p, c);
        const s = nand(nand(p, n5), nand(c, n5));
        assert.equal(s + 2 * nand(n1, n5), a + b + c);
      }
      return n / 8;
    }, 0],
  ],
  '4 bitlik Johnson sayıcı (74HC164)': [
    [1, /en çok (\d+) saat darbesinde/, () => {
      const good = [0, 8, 12, 14, 15, 7, 3, 1]; // Q_A en yüksek bit
      const nx = (s) => {
        const [a, c, d] = [s >> 3, (s >> 1) & 1, s & 1];
        return (((1 - d) & (1 - (1 - a) * c)) << 3) | (s >> 1);
      };
      good.forEach((s, k) => assert.equal(nx(s), good[(k + 1) % 8]));
      return recover(nx, [...Array(16).keys()].filter((s) => !good.includes(s)), good);
    }, 0],
  ],
  'Arduino ADC: niceleme ve çözünürlük': [
    [4, /7,6τ ≈ (\d+) µs/, () => {
      let t = 0;
      rk(([e]) => [-e / 3.5], [1024], 60, 6000, (s, [e]) => ((t = s), e > 0.5));
      return t;
    }],
  ],
  'Kesme ile frekans ölçer (attachInterrupt)': [[1, /≈ ±(\d+(?:,\d+)?) Hz/, () => 1 / (1 / 37 - 4e-6) - 37]],
  'Karnaugh ile çoğunluk devresi (yalnız NAND)': [
    [3, /= (\d+(?:,\d+)?) olur/, () => {
      let p = 0;
      for (let k = 0; k < 8; k++) {
        const n = (k & 1) + ((k >> 1) & 1) + (k >> 2);
        if (n >= 2) p += 0.95 ** n * 0.05 ** (3 - n);
      }
      return p;
    }, 0.001],
  ],
  'Wheatstone köprüsüyle PT100 ölçümü: düğüm analizi': [
    [2, /48 °C’de ≈ (\d+(?:,\d+)?) mV/, () => {
      const v = (t) => mna(0, [['V', 's', 0, 5], ['R', 's', 'b', 100], ['R', 'b', 0, 100 + 0.385 * t]]).dc('b') - 2.5;
      return peak((t) => v(t) - (v(100) * t) / 100, 0, 100, 400)[1] * 1e3;
    }],
  ],
  'Paralel iki akü: çevre akımlarıyla akım paylaşımı': [
    [1, /V ≈ (\d+(?:,\d+)?) V/, () => mna(0, [['V', 'a', 0, 12.6], ['R', 'a', 'x', 0.49], ['V', 'b', 0, 12.4], ['R', 'b', 'x', 1.02], ['R', 'x', 0, 22]]).dc('x'), 0.001],
  ],
  'Süperpozisyonla ADC seviye kaydırıcı (±10 V → 0–5 V)': [
    [2, /= (\d+(?:,\d+)?) kΩ’dur; istenen/, () => mna(0, [['I', 0, 'n', 1e-3], ['R', 'n', 0, 2e4], ['R', 'n', 0, 1e4], ['R', 'n', 0, 2e4]]).dc('n')],
    [3, /en çok (\d+(?:,\d+)?) mV/, () => {
      let m = 0;
      for (let k = 0; k < 8; k++) {
        const e = (b) => ((k >> b) & 1 ? 1.01 : 0.99);
        const v = mna(0, [['V', 'r', 0, 5], ['R', 'n', 0, 2e4 * e(0)], ['R', 'r', 'n', 1e4 * e(1)], ['R', 'n', 0, 2e4 * e(2)]]).dc('n');
        m = max(m, abs(v - 2.5));
      }
      return m * 1e3;
    }],
  ],
  'Bölücü çıkışında yükleme hatası: Thevenin ile iki yük yöntemi': [
    [3, /%76’dan %(\d+)/, () => {
      const v = (R) => mna(0, [['V', 's', 0, 12], ['R', 's', 'n', 4700], ['R', 'n', 0, 1e4], ['R', 'n', 0, R]]).dc('n');
      return (1 - v(1e4) / v(1e12)) * 100;
    }],
  ],
  'Araç tavan lambası gecikmesi: RC deşarjı ve MOSFET eşiği': [
    [4, /1 V’a çıkar ve süre %(\d+) kısalır/, () => {
      const t = (Ik) => {
        let s = 0;
        rk(([v]) => [-(v / 1e6 + Ik) / 8.6e-6], [11.99], 30, 30000, (q, [v]) => ((s = q), v > 2.1));
        return s;
      };
      return (1 - t(1e-6) / t(0)) * 100;
    }],
  ],
  'Solenoit sürücü: RL akım yükselişi ve serbest geçiş diyotu': [
    [2, /iniş ≈ (\d+) ms, tam/, () => {
      let t = 0;
      rk(([i]) => [-(24.8 + 20 * i) / 2], [0.599], 0.1, 20000, (s, [i]) => ((t = s), i > 0.599 * exp(-1)));
      return t * 1e3;
    }],
  ],
  'Sönümlü salınımdan bobin ölçümü: L ve sargı direnci': [
    [4, /altına inmesi ≈ (\d+(?:,\d+)?) s/, () => {
      let last = 0;
      rk(([v, i]) => [i / 22e-6, -(v + 56 * i) / 10], [1, 0], 3, 60000, (t, [v, i]) => {
        if (0.5 * 22e-6 * v * v + 0.5 * 10 * i * i > 0.5 * 22e-6 * 1e-4) last = t; // enerji zarfı: genlik %1 → enerji %0,01
      });
      return last;
    }, 0.04], // metin iki haneye yuvarlı (1,64 → 1,6)
  ],
  'Kritik sönüm tasarımı: aşmasız en hızlı oturma': [
    [2, /%2 oturma ≈ (\d+) ms/, () => {
      let last = 0;
      rlcStep(Math.SQRT1_2, 100, 0.2, (t, [x]) => {
        if (abs(x - 1) > 0.02) last = t;
      });
      return last * 1e3;
    }],
  ],
  'Laplace ile iki katlı RC süzgeç: kutuplar ve kısmi kesirler': [
    [1, /2\/e\) ≈ (\d+(?:,\d+)?) V/, () => rk(([a, b]) => [(10 - a) / 0.1, (a - b) / 0.1], [0, 0], 0.1, 500)[1]],
    [5, /f ≈ (\d+(?:,\d+)?) Hz/, () => root((f) => mna(f, [['V', 'i', 0, 1], ['R', 'i', 'a', 1e4], ['C', 'a', 0, 1e-5], ['R', 'a', 'b', 1e4], ['C', 'b', 0, 1e-5]]).mag('b') - Math.SQRT1_2, 0.1, 5)],
  ],
  'Fazörle RC faz kaydırma ağı: 180° ve 1/29': [
    [3, /≈ (\d+(?:,\d+)?) kHz/, () => {
      const g = (f) => mna(f, [['V', 'i', 0, 1], ['R', 'i', 'a', 1e4], ['C', 'a', 0, 1e-8], ['R', 'a', 'b', 1e4], ['C', 'b', 0, 1e-8], ['R', 'b', 'c', 1e4], ['C', 'c', 0, 1e-8]]);
      return root((f) => g(f).v('c')[1], 2500, 6000) / 1e3;
    }],
  ],
  'Üç voltmetre yöntemiyle bobinin aktif gücü': [
    [2, /P’de ≈ %(\d+)/, () => {
      const g = mna(50, [['V', 'i', 0, 12], ['R', 'i', 'z', 10], ['R', 'z', 'q', 15], ['L', 'q', 0, 0.1]]);
      const VR = hypot(...csub(g.v('i'), g.v('z')));
      const P = (V) => V * V - VR * VR - g.mag('z') ** 2;
      return (P(12 * 1.01) / P(12) - 1) * 100;
    }],
  ],
  'Trafo ile hoparlör empedans uydurma (800 Ω → 8 Ω)': [
    [1, /15,62 mW’tan (\d+(?:,\d+)?) mW/, () => {
      const g = mna(1000, [['V', 'i', 0, 10 / sqrt(2)], ['R', 'i', 'p', 800.5], ['L', 'p', 0, 2], ['R', 'p', 's', 20], ['R', 's', 0, 800]]);
      return (g.mag('s') ** 2 / 800) * 1e3;
    }, 0.01],
  ],
  '1N4148 I–V karakterizasyonu: I_S, n ve dinamik direnç': [
    [4, /49 Ω → (\d+(?:,\d+)?)/, () => {
      const v = (i) => 1.9 * VT * log(i / 4.3e-9 + 1);
      const rd = (v(1.001e-3) - v(0.999e-3)) / 2e-6;
      return rd / (4700 + rd);
    }, 0.04], // metin iki haneye yuvarlı (0,0103 → 0,010)
  ],
  'BJT sabit akımlı LED sürücü: β’dan bağımsız Q noktası': [[5, /√\(2I\/k\) ≈ (\d+(?:,\d+)?) V/, () => root((v) => 0.15 * v * v - 20.35e-3, 0, 2)]],
  'Mod-3 senkron sayıcı: ÷3 frekans bölücü (74HC74 + 74HC08)': [
    [3, /= %(\d+(?:,\d+)?) olur/, () => {
      let [q1, q0, n] = [0, 0, 0];
      for (let k = 0; k < 300; k++) {
        n += q1 | q0;
        [q1, q0] = [q0, (1 - q1) * (1 - q0)];
      }
      return n / 3;
    }],
  ],
  'PI ile bozucu bastırma: anahtarlı yükte RC tesis': [[5, /s ≈ −6,4 ± j(\d+(?:,\d+)?)/, () => abs(roots([0.235, 1 + 2.006, 2.006 * 5])[0][1]), 0.05]], // iki yakın sayının farkının kökü: yuvarlama payı
  'Tampon op-amp ile yükleme hatasını giderme': [
    [1, /R1 = R2 ≤ (\d+(?:,\d+)?) kΩ/, () => root((R) => {
      const v = (L) => mna(0, [['V', 's', 0, 10], ['R', 's', 'n', R], ['R', 'n', 0, R], ['R', 'n', 0, L]]).dc('n');
      return v(99e3) / v(1e13) - 0.99;
    }, 100, 1e4) / 1e3],
  ],
  'Tolerans taraması: seri üretimden dört bölücü': [
    [2, /√3 ≈ (\d+) mV/, () => {
      const r = rng(7);
      let [s, q] = [0, 0];
      const n = 200000;
      for (let k = 0; k < n; k++) {
        const [a, b] = [1 + 0.05 * (2 * r() - 1), 1 + 0.01 * (2 * r() - 1)];
        const v = (10 * b) / (a + b);
        s += v;
        q += v * v;
      }
      return sqrt(q / n - (s / n) ** 2) * 1e3;
    }],
  ],
  'Darbe dalgasında görev oranı, ortalama ve gerçek RMS': [
    [1, /D\)\) = (\d+(?:,\d+)?) V/, () => sqrt(mean((x) => ((x < 0.25 ? 5 : 0) - 1.25) ** 2))],
    [2, /T\/τ ≈ (\d+(?:,\d+)?) V/, () => {
      let [lo, hi] = [9, 0];
      rk(([v], t) => [((t % 0.01 < 0.0025 - 1e-9 ? 5 : 0) - v) / 0.02], [1.25], 0.3, 60000, (t, [v]) => {
        if (t > 0.28) [lo, hi] = [min(lo, v), max(hi, v)];
      });
      return hi - lo;
    }],
  ],
  'Wien ağı: f₀’da 1/3 kazanç ve sıfır faz': [
    [1, /f₁ ≈ (\d+(?:,\d+)?) Hz/, () => root((f) => mna(f, [['V', 'i', 0, 1], ['R', 'i', 'a', 1e4], ['C', 'a', 'o', 1e-7], ['R', 'o', 0, 1e4], ['C', 'o', 0, 1e-7]]).mag('o') - 1 / (3 * Math.SQRT2), 5, 159), 0.005],
  ],
  'Hareketli ortalama FIR süzgeci: adım ve dürtü cevabı': [
    [2, /en çok (\d+(?:,\d+)?) sayım düşük/, () => max(...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (n * 1023) / 8 - floor((n * 1023) / 8))), 0],
  ],
  'Kare dalgadan sinüs: LC süzgeçle temel harmoniği ayıklama': [
    [2, /3\. derece ≈ %(\d+(?:,\d+)?)/, () => {
      let s = 0;
      for (let n = 3; n < 60; n += 2) s += (butter(3, n) / n) ** 2;
      return (sqrt(s) / butter(3, 1)) * 100;
    }],
  ],
  'Faz ilerletici (lead) ağ: Bode genlik ve faz ölçümü': [
    [1, /f_m ≈ (\d+) Hz/, () => 10 ** peak((x) => mna(10 ** x, [['V', 'i', 0, 1], ['R', 'i', 'o', 1e4], ['C', 'i', 'o', 1e-7], ['R', 'o', 0, 1e3], ['R', 'o', 0, 1e3]]).arg('o'), 2, 4)[0], 0.01],
  ],
  'Süspansiyonun elektriksel benzeşimi: RLC ile sönüm seçimi': [
    [4, /≈ %(\d+)’lük ikincisi/, () => {
      const pk = [];
      let [a, b] = [0, 0];
      rlcStep(0.154, 100, 0.3, (t, [x]) => {
        if (b > a && b > x && b > 1) pk.push(b - 1);
        [a, b] = [b, x];
      });
      return pk[1] * 100;
    }],
  ],
  'Örtüşme önleyici RC süzgeç: 93 Hz parazitin 7 Hz’e katlanması': [
    [1, /3\. derece ≈ (\d+(?:,\d+)?) sayım/, () => 409 * butter(3, 93 / 15.85), 0.04], // f_c iki haneye yuvarlı, üs 3
    [5, /farkının ≈ %(\d+)/, () => rk(([v]) => [-v / 14], [1], 12, 200)[0] * 100],
  ],
  'Kapasitif sıvı seviye sensörü: eş eksenli silindirin sığası': [
    [1, /ln\(1,1\) ≈ (\d+) pF/, () => 1e12 / mean((x) => 0.001 / (2 * PI * 8.8542e-12 * (0.01 + 0.001 * x)))],
  ],
  'Ferrit çubuklu bobin: Ampère yasasıyla tasarım ve reaktans ölçümü': [
    [1, /l = d’de K ≈ (\d+(?:,\d+)?)/, () => {
      const k = sqrt(1 / 2); // k² = d²/(d² + l²), l = d
      const [K, E] = agm(k);
      return (4 / (3 * PI * sqrt(1 - k * k))) * (((1 - k * k) / (k * k)) * K - ((1 - 2 * k * k) / (k * k)) * E - k);
    }],
  ],
  'Akım trafosu (SCT-013-000) ile AC yük akımını yalıtımlı ölçme': [
    [5, /hata %(\d+(?:,\d+)?), 5 Hz’te %(\d+)/, () => {
      const g = (f) => mna(f, [['I', 0, 'a', 1], ['L', 'a', 0, 2], ['R', 'a', 0, 133]]).mag('a') / 133;
      return (1 - g(50)) * 100;
    }],
  ],
  'Hall etkili akım ölçümü: ACS712 ile elektromıknatıs akımı': [[1, /yalnız ≈ (\d+(?:,\d+)?) nV/, () => ((1e-3 * 0.05) / (8.5e28 * 1.602177e-19 * 1e-6)) * 1e9]],
  'Kapasitif besleme: X2 kondansatörün yer değiştirme akımıyla LED sürme': [
    [4, /≈ (\d+(?:,\d+)?) mA’e düşer/, () => {
      // C ile seri köprü: köprü girişi ±V_dc′’ye kenetlenir, akım yalnız kaynak kondansatörü izletirken akar
      let [vc, q] = [0, 0];
      const n = 20000;
      for (let k = 0; k < 6 * n; k++) {
        const v = 120 * sqrt(2) * sin((2 * PI * k) / n);
        const nv = min(max(vc, v - 10.1), v + 10.1);
        if (k >= 4 * n) q += abs(nv - vc);
        vc = nv;
      }
      return ((q / 2) * 0.22e-6 * 60) * 1e3;
    }],
  ],
  'Trafo ile empedans uydurma: 8 Ω hoparlöre en çok güç': [
    [3, /≈ (\d+(?:,\d+)?) Hz\. Bu modelde/, () => {
      const g = (f) => mna(f, [['V', 'i', 0, 1], ['R', 'i', 'p', 50.5], ['L', 'p', 0, 2], ['R', 'p', 0, 32.8]]).mag('p');
      return root((f) => g(f) / g(1e6) - Math.SQRT1_2, 0.1, 50);
    }],
  ],
  'DC motorda dinamik frenleme: zıt EMK ve fren direnci': [
    [3, /≈ (−\d+(?:,\d+)?) A/, () => mna(0, [['V', 'v', 0, -5], ['R', 'v', 'a', 2], ['V', 'a', 0, 4.76]]).i(1)[0]],
  ],
  'Reostatik mi, gerilimle mi? DC motor hız denetiminin karşılaştırılması': [
    [5, /ω ≈ (\d+) rad\/s/, () => mna(0, [['V', 'v', 0, 12], ['R', 'v', 'e', 5.72], ['R', 'e', 0, 47], ['R', 'e', 0, 15]]).dc('e') / 0.05],
  ],
  'PWM ile motor akımı: serbest geçiş diyotu ve akım dalgalanması': [
    [5, /L ≈ (\d+(?:,\d+)?) mH/, () => root((L) => {
      // sıfırdan başlayan akım bir periyodun sonunda tam sıfıra iniyorsa sınırdadır
      const on = rk(([i]) => [(12 - 5.5 * i) / L], [0], 0.25e-3, 400)[0];
      return rk(([i]) => [(-0.45 - 5.5 * i) / L], [on], 0.75e-3, 1200)[0];
    }, 1e-4, 2e-2) * 1e3],
  ],
  'Fırçasız motorun KV sabitini yük altında ölçme (920KV, 4S)': [
    [3, /= (\d+(?:,\d+)?)·10⁻³ N·m\/A/, () => (1 * 1) / ((2 * PI * 920) / 60) * 1e3], // 1 V·1 A = T·ω
  ],
  'Doğrultuculu akü şarj cihazı: iletim açısı ve şarj akımı': [
    [1, /100°’den (\d+)°/, () => mean((x) => (15 * sqrt(2) * sin(PI * x) > 16.1 ? 180 : 0))],
    [1, /268 mA’den ≈ (\d+) mA/, () => mean((x) => max(0, 15 * sqrt(2) * sin(PI * x) - 16.1) / 10.2) * 1e3],
  ],
  'RC faz kaydırmalı tristör dimmer (ısıtıcı güç ayarı)': [[5, /V_ort’ta ±(\d+(?:,\d+)?) V/, () => alpha(24 * sqrt(2), 62 - 9) - alpha(24 * sqrt(2), 62)]],
  'Rezonans süzgeçli H-köprü evirici: kareden sinüse': [
    [4, /V₁ ≈ (\d+(?:,\d+)?) V/, () => {
      const f0 = 1 / (2 * PI * sqrt(1e-5));
      return mna(1.1 * f0, [['V', 'i', 0, (4 / PI) * 12], ['R', 'i', 'a', 5], ['L', 'a', 'b', 1], ['C', 'b', 'o', 1e-5], ['R', 'o', 0, 100]]).mag('o');
    }],
  ],
  'Tip 1 izleme sistemi: rampa hatası ve K_v': [[2, /1 s sonra ≈ (\d+) mV/, () => (1 - rk(([y], t) => [20 * (t * t - y)], [0], 1, 2000)[0]) * 1e3]],
  'Takometre geri beslemeli konum servosu: ζ ayarı': [
    [1, /ζ = 0,25’te %\d+ → %(\d+)/, () => peak((x) => -exp(-0.25 * x) * (cos(sqrt(0.9375) * x) - (0.25 / sqrt(0.9375)) * sin(sqrt(0.9375) * x)), 0.1, 6)[1] * 100],
    [5, /20 kΩ’da ≈ (\d+) mV/, () => {
      // iki integratör (τ = 47 ms), konum ve hız geri beslemesi; r = 0,5·t
      const [v, p] = rk(([a, b], t) => [(0.5 * t - b - 0.5 * a) / 0.047, a / 0.047], [0, 0], 3, 6000);
      return v && (1.5 - p) * 1e3;
    }],
  ],
  'Faz kaydırmalı RC osilatör: kritik kazanç 29': [
    [3, /olursa σ ≈ (−\d+(?:,\d+)?)/, () => roots([27.9, 6, 5, 1]).sort((a, b) => b[1] - a[1])[0][0] / 0.01],
    [1, /≈ (\d+) Hz/, () => root((f) => mna(f, [['V', 'i', 0, 1], ['R', 'i', 'a', 1e4], ['C', 'a', 0, 1e-6], ['R', 'a', 'b', 1e4], ['C', 'b', 0, 1e-6], ['R', 'b', 'c', 1e4], ['C', 'c', 0, 1e-6]]).v('c')[1], 25, 60)],
  ],
  '74HC138 kod çözücüyle tam toplayıcı': [
    [1, /9→(\d+) kod/, () => {
      const s = new Set();
      for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) for (let c = 0; c < 2; c++) s.add(`${a},${b},${c}`);
      // aynı anda çoklayıcı tablosu (5. cevap): S = [C, C̅, C̅, C], C_o = [0, C, C, 1]
      for (let k = 0; k < 8; k++) {
        const [A, B, C] = [k >> 2, (k >> 1) & 1, k & 1];
        assert.equal([C, 1 - C, 1 - C, C][2 * A + B] + 2 * [0, C, C, 1][2 * A + B], A + B + C);
      }
      return s.size;
    }, 0],
  ],
  'Yarışma butonu: ilk basan kilitler (74HC74)': [
    [3, /toplam (\d+) NOR/, () => {
      const nor = (a, b) => 1 - (a | b);
      let gates = 0;
      const settle = (st, b1, b2, rst) => {
        for (let k = 0; k < 8; k++) {
          gates = 0;
          const g = (a, b) => (gates++, nor(a, b));
          const [s1, s2] = [g(1 - b1, st.q2), g(1 - b2, st.q1)];
          st.n1 = g(s1, st.q1);
          st.q1 = g(rst, st.n1);
          st.n2 = g(s2, st.q2);
          st.q2 = g(rst, st.n2);
        }
        return [st.q1, st.q2];
      };
      const st = { q1: 0, q2: 0, n1: 1, n2: 1 };
      assert.deepEqual(settle(st, 0, 0, 1), [0, 0]);
      assert.deepEqual(settle(st, 0, 1, 0), [0, 1]);
      assert.deepEqual(settle(st, 1, 1, 0), [0, 1], 'öteki kilitli');
      assert.deepEqual(settle(st, 0, 0, 0), [0, 1], 'tutar');
      assert.deepEqual(settle(st, 0, 0, 1), [0, 0]);
      return gates;
    }, 0],
  ],
  'Howland akım kaynağı: op-amp ile GKAK': [
    [2, /1 mA yerine ≈ (\d+(?:,\d+)?) ya da/, () => {
      let m = 9;
      for (let k = 0; k < 16; k++) {
        const e = (b) => 1000 * ((k >> b) & 1 ? 1.01 : 0.99);
        const v = (R1) => mna(0, [['V', 'i', 0, 1], ['R', 'i', 'l', R1], ['R', 'o', 'l', e(1)], ['R', 'm', 0, e(2)], ['R', 'o', 'm', e(3)], ['R', 'l', 0, 4700], ['O', 'o', 'l', 'm']]).dc('l');
        m = min(m, (v(e(0)) / 4700) * e(0)); // kısa devre akımı V_in/R1’e göre
      }
      return m;
    }],
  ],
  '50 Ω T zayıflatıcı (6 dB) ve kaskad bağlantı': [
    [1, /2K\) = (\d+(?:,\d+)?) Ω/, () => root((R) => mna(0, [['V', 'i', 0, 1], ['R', 'i', 0, 150.5], ['R', 'i', 'o', R], ['R', 'o', 0, 150.5], ['R', 'o', 0, 50]]).dc('o') - 10 ** -0.3, 1, 200), 0.005],
    [3, /Z_giriş 50 yerine (\d+(?:,\d+)?) Ω/, () => mna(0, [['I', 0, 'i', 1], ['R', 'i', 'x', 16.5], ['R', 'x', 0, 66.5], ['R', 'x', 'o', 16.5], ['R', 'o', 0, 50]]).dc('i'), 0.001],
  ],
  'Üç fazlı yarım dalga (3 darbeli) doğrultucu': [
    [4, /V_ort ≈ \d+(?:,\d+)? → (\d+(?:,\d+)?) V/, () => {
      const v = (off) =>
        sim('Üç fazlı yarım dalga (3 darbeli) doğrultucu', 1.6, (c) => {
          const d = c.components.filter((x) => x.type === 'diode');
          assert.equal(d.length, 3);
          if (off) c.wires = c.wires.filter((w) => w.a.c !== d[0].id && w.b.c !== d[0].id && w.a.comp !== d[0].id && w.b.comp !== d[0].id && w.a.id !== d[0].id && w.b.id !== d[0].id);
        })('C_ort');
      const full = v(false);
      assert.ok(abs(full / 3.47 - 1) < TOL, `1. cevap: 3,47 V, benzetim ${full}`);
      return v(true);
    }],
  ],
  'Nokta kuralı: iki sekonderle orta uçlu tam dalga doğrultucu': [
    [3, /≈ 0,65 Ω\) ≈ (\d+) A/, () => mna(0, [['V', 'a', 0, 6], ['R', 'a', 'x', 0.325], ['R', 'x', 'b', 0.325], ['V', 'b', 0, -6]]).i(1)[0]],
  ],
  'Newton–Raphson ile diyot–LED zincirinin akımı': [
    [2, /(\d+) adımda iner/, () => {
      const F = (i) => 5 - 330 * i - 1.9 * VT * log(max(i, 1e-7) / 4.3e-9 + 1) - 2 * VT * log(max(i, 1e-7) / 2.1903e-18 + 1);
      let [a, b, n] = [1e-3, 2e-3, 0];
      do {
        [a, b] = [b, b - (F(b) * (b - a)) / (F(b) - F(a))];
        n++;
      } while (abs(b - a) > 1e-9);
      return n;
    }, 0],
    [4, /yeni kök ≈ (\d+(?:,\d+)?) mA/, () => ledI(10) * 1e3],
  ],
  'Gauss eleme ile dengesiz Wheatstone köprüsü': [
    [3, /≈ (−\d+(?:,\d+)?) µA’e gider/, () => {
      const g = bridge(3333);
      assert.ok(abs(bridge(3300).dc('b') - bridge(3300).dc('c')) < 1e-12);
      return (g.dc('b') - g.dc('c')) * 1e3;
    }],
  ],
  'Sayısal integralle coulomb sayacı (yamuk ve Simpson)': [
    [4, /→ (\d+(?:,\d+)?) µC/, () => 500 * (1 - exp(-400 / 102.5)), 1e-4],
    [2, /akım ≈ (\d+) µA’e indiği/, () => rk(([v]) => [(5 - v) / 0.1025], [0], 0.4, 2000).map((v) => ((5 - v) / 1025) * 1e6)[0]],
  ],
  'RK4 ile iki katlı RC merdiveninin basamak cevabı': [
    [1, /Euler hatası ≈ (\d+) mV/, () => {
      // özdeğer ayrışımı: her kip Euler’de (1 + hs)ⁿ, gerçekte e^(sT)
      const [a, b] = [(-3 + sqrt(5)) * 5, (-3 - sqrt(5)) * 5];
      const v2 = (E) => 5 * (1 + (b * E(a) - a * E(b)) / (a - b));
      return (v2((s) => (1 + 0.02 * s) ** 10) - v2((s) => exp(0.2 * s))) * 1e3;
    }],
    [5, /= (\d+(?:,\d+)?) V, yani/, () => mna(0, [['V', 'i', 0, 5], ['R', 'i', 'a', 1e4], ['R', 'a', 'b', 1e4], ['R', 'b', 0, 1e6]]).dc('b')],
  ],
  'En küçük karelerle LED diyot modeli: n ve I_s': [
    [1, /I_s ≈ (\d+(?:,\d+)?) katına/, () => {
      // aynı ağırlık merkezinden geçen, eğimi %2,75 büyük doğru
      const I = [470, 1000, 2200, 4700, 1e4, 22e3].map((R) => root((i) => 5 - i * (R + 1025) - 2 * VT * log(i / 2.19e-18), 1e-6, 1e-2));
      const xo = I.reduce((s, i) => s + log(i), 0) / 6;
      const yo = I.reduce((s, i) => s + 2 * VT * log(i / 2.19e-18), 0) / 6;
      const Is = (a) => exp(-(yo - a * xo) / a);
      return Is(2.055 * VT) / Is(2 * VT);
    }],
  ],
  'Tek zaman tabanıyla üç frekanslı kaymasız üreteç': [
    [5, /f = (\d+(?:,\d+)?) Hz/, () => {
      let b = 0;
      for (const N of [1, 8, 32, 64, 128, 256, 1024]) for (let o = 0; o < 256; o++) if (abs(16e6 / (2 * N * (1 + o)) - 50) < abs(b - 50)) b = 16e6 / (2 * N * (1 + o));
      return b;
    }, 0.001],
  ],
  'İki Arduino arasında yazılımsal UART (8E1, 1200 baud)': [
    [3, /10,5·0,04 = (\d+(?:,\d+)?)·T/, () => (10.5 * 1.02) / 0.98 - 10.5], // verici %2 hızlı, alıcı %2 yavaş: örnek anı / bit süresi
  ],
  'Anahtarlamalı AM modülatör (CD4066) ve zarf dedektörü': [
    [2, /→ (\d+(?:,\d+)?) dB söner/, () => {
      const h = (f) => mna(f, [['V', 'i', 0, 1], ['R', 'i', 't', 4700], ['R', 't', 'q', 10], ['L', 'q', 0, 0.1], ['C', 't', 0, 68e-9], ['R', 't', 0, 5e4], ['R', 't', 0, 1e6]]).mag('t');
      return 20 * log10(h(2000) / h(6000));
    }],
  ],
  'LC tanklı iki kanallı alıcı ve S-metre': [
    [1, /≈ (\d+(?:,\d+)?) kΩ’a çıkarılır/, () => {
      const Q = (R) => {
        const g = (f) => mna(f, [['V', 'i', 0, 1], ['R', 'i', 't', R], ['R', 't', 'q', 10], ['L', 'q', 0, 0.1], ['C', 't', 0, 62.8e-9], ['R', 't', 0, 5e5], ['R', 't', 0, 1e6]]).mag('t');
        const [f0, m] = peak(g, 1900, 2100, 400);
        return f0 / (root((f) => g(f) - m / Math.SQRT2, f0, 3000) - root((f) => g(f) - m / Math.SQRT2, 1200, f0));
      };
      return root((R) => Q(R) - 12.4, 1e4, 4e4) / 1e3;
    }],
  ],
  'PWM telemetri: karşılaştırıcıyla modülasyon, Arduino ile demodülasyon': [
    [3, /50 Hz’i (\d+(?:,\d+)?) katına/, () => mna(50, [['V', 'i', 0, 1], ['R', 'i', 'o', 1e4], ['C', 'o', 0, 1e-6]]).mag('o')],
    [2, /yerine (\d+(?:,\d+)?) V bulunur/, () => 0.5 + (4 * mean((x) => (x < 0.425 ? 4.95 : 0))) / 5, 0.002],
  ],
  'Bell 202 tonlarıyla FSK modem (periyot ölçen demodülatör)': [
    [1, /1,288\/40 = %(\d+(?:,\d+)?)/, () => {
      // 25 Hz kare veri; veriyle kilitli tonların yükselen kenarları → periyot → karar
      const e = [];
      for (let b = 0; b < 50; b++) {
        const f = b % 2 ? 2200 : 1200;
        for (let k = 0; k < f / 50; k++) e.push(b * 0.02 + k / f);
      }
      let [bit, ok] = [0, 0];
      for (let k = 1; k < e.length - 1; k++) {
        bit = e[k] - e[k - 1] > 644e-6 ? 1 : 0;
        const data = floor(e[k] / 0.02 + 1e-9) % 2 ? 0 : 1;
        if (bit === data) ok += e[k + 1] - e[k];
      }
      return (ok / (e.at(-1) - e[1])) * 100;
    }, 0.003],
  ],
  'Gürültülü kanalda bit hata oranı (BER) ölçümü': [
    [1, /≈ (\d+(?:,\d+)?)\. Yani/, () => {
      const r = rng(99);
      let n = 0;
      for (let k = 0; k < 400000; k++) if (0.705 * sqrt(-2 * log(r() + 1e-12)) * cos(2 * PI * r()) > 1.25) n++;
      return n / 400000;
    }],
    [4, /1’lerde BER \d+(?:,\d+)? → (\d+(?:,\d+)?)/, () => mean((x) => (2.5 + 3.3 * 0.4988 * sin(2 * PI * x) < 1.5 ? 1 : 0))],
    [5, /≈ (\d+) bit\/s\. Gönderilen/, () => (250 * log(1 + 1.25 ** 2 / mean((x) => (3.3 * 0.4988 * sin(2 * PI * x)) ** 2))) / Math.LN2],
  ],
};

const WORD = { bir: 1, iki: 2, üç: 3, dört: 4, beş: 5 };
const parse = (s) => WORD[s] ?? Number(s.replace('−', '-').replace(',', '.'));

test('prj-u: 86 föyün hepsi var ve proje adlarıyla eşleşiyor', () => {
  const names = Object.keys(LABS);
  assert.equal(names.length, 86);
  for (const n of names) assert.ok(PROJECTS.some((p) => p.name === n), n);
});

test('prj-u: her föyün en az bir cevabı ikinci yoldan denetleniyor', () => {
  assert.deepEqual(Object.keys(LABS).filter((n) => !T[n]), []);
  assert.deepEqual(Object.keys(T).filter((n) => !LABS[n]), []);
});

test('prj-u: cevaplardaki hesap sonuçları ikinci yoldan bulunanla uyuşuyor', () => {
  const bad = [];
  for (const [ad, rows] of Object.entries(T))
    for (const [q, re, fn, tol = TOL] of rows) {
      const m = LABS[ad]?.answers[q - 1]?.match(re);
      if (!m) {
        bad.push(`${ad} / ${q}: ${re} cevapta bulunamadı`);
        continue;
      }
      const yazan = parse(m.slice(1).find((x) => x != null));
      const bulunan = fn();
      if (process.env.LAB_LOG) console.log(`${ad.slice(0, 40)} / ${q}: ${yazan} ~ ${bulunan}`);
      if (!(abs(yazan - bulunan) <= tol * abs(bulunan) + 1e-12)) bad.push(`${ad} / ${q}: yazan ${yazan}, bulunan ${bulunan}`);
    }
  assert.deepEqual(bad, []);
});
