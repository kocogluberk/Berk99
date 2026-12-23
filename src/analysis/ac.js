// Küçük sinyal AC analizi ve gürültü. Parçaların damgaları (stamp) aynen kullanılır: çalışma noktasında dt → 1/s
// için damgalanan iletkenlik matrisi, geri Euler'de x' ≈ (x − x_eski)/dt olduğundan s'nin rasyonel işlevidir.
// Her parçanın yerel matrisindeki zamana bağlı terimler üç farklı dt'den (a + b·s)/(d + c·s) biçimine oturtulur,
// dördüncü dt ile sınanır; sonra s = jω konup karmaşık matris çözülür. Böylece bütün devre bir kez doğrusallaştırılır.
import { stateOf, faultOf, GMIN, WIRE_RESISTANCE, FLOAT, termKey } from '../sim/solver.js';
import { getPart } from '../parts/index.js';
import { operatingPoint, AnalysisError, db, isSource } from './core.js';

/** Kazanç–bant genişliği çarpımı (Hz, tipik üretici değerleri) — tek kutuplu op-amp modeli */
export const GBW = { lm358: 7e5, lm324: 1e6, lm741: 1e6, tl072: 3e6, tl074: 3e6, mcp6002: 1e6, ne5532: 1e7, ca3140: 4.5e6, lm386: 3e5 * 20, tda2030: 3e6 };
/** Op-amp giriş gürültü gerilimi (V/√Hz, 1 kHz, tipik) */
export const EN = { lm358: 40e-9, lm324: 35e-9, lm741: 25e-9, tl072: 18e-9, tl074: 18e-9, mcp6002: 28e-9, ne5532: 5e-9, ca3140: 40e-9 };

const AMP_OF = {
  ne5532: { amps: [[0, 1, 2], [6, 5, 4]] },
  ca3140: { amps: [[5, 1, 2]] },
  tda2030: { amps: [[3, 1, 0]] },
};
export const ampsOf = (type) => (getPart(type).amp?.kind === 'oc' ? null : getPart(type).amp?.amps) || AMP_OF[type]?.amps || null;

/** BJT: geçiş frekansı (Hz) ve kollektör–baz kapasitesi (F); MOSFET: Ciss, Coss, Crss (F) — tipik üretici değerleri */
export const BJT_HF = { BC547: [3e8, 3.5e-12], '2N2222': [3e8, 8e-12], '2N3904': [3e8, 4e-12], BD139: [1.9e8, 1e-11], BC557: [1.5e8, 4.5e-12], '2N2907': [2e8, 8e-12], '2N3906': [2.5e8, 4.5e-12], BD140: [1.6e8, 1e-11] };
export const MOS_C = { IRLZ44N: [1.7e-9, 4e-10, 1.5e-10], IRF540N: [1.96e-9, 2.5e-10, 4e-11], '2N7000': [2e-11, 1.1e-11, 4e-12], pmos: [1.4e-9, 5.9e-10, 1.4e-10] };

const K0 = 1.380649e-23;
const Q0 = 1.602176634e-19;
const T0 = 300; // K (simülatörün VT = 25,85 mV değerine karşılık)
const S0 = 1e5; // ölçek
const PTS = [1e-3, 1, 1e3];
const PCHK = 31.6;

/** Tek parçanın yerel matrisini ve sağ tarafını toplar (uçlar yerel numaralı: aynı düğüme bağlı uçlar ayrılır) */
function capture(sim, e, dt, time = 0) {
  const L = [...e.nodes, ...e.internal, ...e.branches];
  const nT = e.nodes.length;
  const nI = e.internal.length;
  const loc = {
    ...e,
    nodes: e.nodes.map((n, i) => (n === FLOAT ? FLOAT : i)),
    internal: e.internal.map((_, i) => nT + i),
    branches: e.branches.map((_, i) => nT + nI + i),
  };
  const A = new Map();
  const z = new Float64Array(L.length);
  const W = L.length;
  const add = (r, c, v) => {
    if (r < 0 || c < 0 || !v) return;
    const k = r * W + c;
    A.set(k, (A.get(k) || 0) + v);
  };
  const ok = (a) => a !== FLOAT;
  const ctx = {
    dt,
    time,
    sim,
    cur: e,
    limited: false,
    uses: (n) => (n < 0 ? 99 : L[n] < 0 ? 99 : (sim.net.nodeUse.get(L[n]) ?? 99)),
    v: (n) => (n >= 0 && L[n] >= 0 ? sim.x[L[n]] : 0),
    g(a, b, G) {
      if (!ok(a) || !ok(b) || !(G > 0)) return;
      add(a, a, G);
      add(b, b, G);
      add(a, b, -G);
      add(b, a, -G);
    },
    i(a, b, I) {
      if (!ok(a) || !ok(b)) return;
      if (a >= 0) z[a] -= I;
      if (b >= 0) z[b] += I;
    },
    vsrc(br, np, nn, V) {
      if (ok(np)) add(np, br, 1), add(br, np, 1);
      if (ok(nn)) add(nn, br, -1), add(br, nn, -1);
      z[br] = V;
    },
    addA: add,
    nl(nodes, I0, J, Jv0) {
      nodes.forEach((nk, k) => {
        if (nk < 0) return;
        nodes.forEach((nj, j) => add(nk, nj, J[k][j]));
        z[nk] -= I0[k] - Jv0[k];
      });
    },
  };
  e.def.stamp(ctx, e.comp, { ...stateOf(sim.states, e.comp) }, loc);
  return { A, z, W, L };
}

/** f(σ) = (a + bσ)/(d + cσ), üç noktadan; σ = s/S0 */
function mobius(f) {
  const m = Math.max(...f.map(Math.abs));
  if (!m) return null;
  const [y0, y1, y2] = f.map((v) => v / m);
  if (Math.abs(y0 - y1) < 1e-12 && Math.abs(y1 - y2) < 1e-12) return { a: f[1], b: 0, c: 0, d: 1 };
  // satırlar: [1, σ, −y, −σy]·[a b d c] = 0 → boş uzay (Gauss–Jordan, tam pivot)
  const M = PTS.map((s, i) => {
    const y = [y0, y1, y2][i];
    const r = [1, s, -y, -s * y];
    const k = Math.max(...r.map(Math.abs));
    return r.map((v) => v / k);
  });
  const cols = [0, 1, 2, 3];
  for (let i = 0; i < 3; i++) {
    let pr = i;
    let pc = i;
    for (let r = i; r < 3; r++) for (let c = i; c < 4; c++) if (Math.abs(M[r][c]) > Math.abs(M[pr][pc])) (pr = r), (pc = c);
    [M[i], M[pr]] = [M[pr], M[i]];
    if (pc !== i) {
      for (const r of M) [r[i], r[pc]] = [r[pc], r[i]];
      [cols[i], cols[pc]] = [cols[pc], cols[i]];
    }
    const p = M[i][i];
    if (Math.abs(p) < 1e-15) return null;
    for (let c = i; c < 4; c++) M[i][c] /= p;
    for (let r = 0; r < 3; r++) {
      if (r === i) continue;
      const k = M[r][i];
      for (let c = i; c < 4; c++) M[r][c] -= k * M[i][c];
    }
  }
  const x = [0, 0, 0, 0];
  for (let i = 0; i < 3; i++) x[cols[i]] = -M[i][3];
  x[cols[3]] = 1;
  return { a: x[0] * m, b: x[1] * m, d: x[2], c: x[3] };
}
const evalReal = (m, s) => (m.a + m.b * s) / (m.d + m.c * s);

/** Bağımsız kaynağın birim (1 V) uyarımı: sağ tarafın kaynak gerilimine göre türevi */
function excitation(sim, e) {
  const c = e.comp;
  const p = c.props;
  const keep = { ...p };
  const at = (fn, time = 0) => {
    Object.assign(p, keep);
    fn();
    const z = capture(sim, e, 1, time).z;
    Object.assign(p, keep);
    return z;
  };
  let a;
  let b;
  let k = 1;
  if (c.type === 'acsource') {
    const t = 0.25 / Math.max(p.freq || 50, 1e-9);
    a = at(() => (p.vrms = 0), t);
    b = at(() => (p.vrms = Math.SQRT1_2), t);
  } else {
    const key = c.type === 'funcgen' ? 'offset' : 'voltage';
    if (typeof p[key] !== 'number') throw new AnalysisError(`${c.label}: AC girişi olarak kullanılamıyor.`);
    const v = p[key];
    a = at(() => (p[key] = v));
    b = at(() => (p[key] = v * 1.001 + 0.001));
    k = v * 0.001 + 0.001;
  }
  return Array.from(b, (v, i) => (v - a[i]) / k);
}

/** Doğrusallaştırılmış devre: { N, constA, varA, sources } */
export function linearize(src) {
  const op = operatingPoint(src);
  const { sim, circuit } = op;
  const net = sim.net;
  const N = net.size;
  const con = new Map();
  const vars = [];
  const poles = []; // op-amp tek kutup: { r, c, v, fp }
  const warnings = [...op.warnings];
  const add = (r, c, v) => {
    if (r < 0 || c < 0 || !v) return;
    const k = r * N + c;
    con.set(k, (con.get(k) || 0) + v);
  };
  const addG = (a, b, g) => {
    if (a === FLOAT || b === FLOAT) return;
    add(a, a, g);
    add(b, b, g);
    add(a, b, -g);
    add(b, a, -g);
  };
  for (let i = 0; i < net.nodeCount; i++) add(i, i, GMIN);
  for (const w of net.wires) if (!w.broken) addG(w.n1, w.n2, 1 / WIRE_RESISTANCE);
  for (const e of net.compNodes.values()) {
    if (!e.def.stamp) continue;
    const fault = faultOf(e);
    if (fault === 'open') continue;
    if (fault === 'short') {
      addG(e.nodes[0], e.nodes.at(-1), 1 / WIRE_RESISTANCE);
      continue;
    }
    const caps = [...PTS, PCHK].map((s) => capture(sim, e, 1 / (s * S0)));
    const { W, L } = caps[0];
    const keys = new Set(caps.flatMap((c) => [...c.A.keys()]));
    // op-amp: çıkış akımının girişlere göre türevi tek kutupla azalır (fp = GBW / A0)
    const amps = GBW[e.comp.type] ? ampsOf(e.comp.type) : null;
    const lag = new Map();
    for (const [o, m, p] of amps || []) {
      const gout = caps[0].A.get(o * W + o) || 0;
      const gm = Math.abs(caps[0].A.get(o * W + p) || 0);
      if (!gout || gm / gout < 1) continue;
      const fp = GBW[e.comp.type] / (gm / gout);
      for (const c of [m, p]) for (let r = 0; r < W; r++) if (r !== c) lag.set(r * W + c, fp);
    }
    // B/AB sınıfı çıkışta besleme akımı yük akımının işaretine göre bir raydan ötekine geçer. Çıkış akımı ≈ 0 iken
    // sayısal türev iki yöne farklı pay verir; bu durumda değişim iki raya eşit bölüştürülür.
    const A = getPart(e.comp.type).amp;
    if (A && amps)
      for (const [o, m, p] of amps) {
        const fr = [m, p].map((c) => (caps[0].A.get(A.vcc * W + c) || 0) / -(caps[0].A.get(o * W + c) || 1));
        if (Math.abs(fr[0] - fr[1]) < 1e-3) continue;
        for (const q of caps) for (const c of [o, m, p]) for (const r of [A.vcc, A.gnd]) q.A.set(r * W + c, -(q.A.get(o * W + c) || 0) / 2);
        for (const c of [m, p]) for (const r of [A.vcc, A.gnd]) keys.add(r * W + c);
      }
    let bad = false;
    for (const k of keys) {
      const r = L[Math.floor(k / W)];
      const c = L[k % W];
      if (r < 0 || c < 0) continue;
      const f = caps.map((q) => q.A.get(k) || 0);
      const m = mobius(f.slice(0, 3));
      if (!m) continue;
      if (!m.b && !m.c) {
        if (lag.has(k)) poles.push({ r, c, v: m.a, fp: lag.get(k) });
        else add(r, c, m.a);
      } else {
        const chk = evalReal(m, PCHK);
        if (!(Math.abs(chk - f[3]) <= 1e-3 * Math.abs(f[3]) + 1e-12)) bad = true;
        vars.push({ r, c, m });
      }
    }
    const addC = (a, b, C) => {
      if (a === FLOAT || b === FLOAT || !(C > 0)) return;
      const m = (v) => ({ a: 0, b: v * S0, c: 0, d: 1 });
      vars.push({ r: a, c: a, m: m(C) }, { r: b, c: b, m: m(C) }, { r: a, c: b, m: m(-C) }, { r: b, c: a, m: m(-C) });
    };
    const t = e.comp.type;
    if (BJT_HF[e.comp.props.model] && (t === 'npn' || t === 'pnp')) {
      const [fT, Cmu] = BJT_HF[e.comp.props.model];
      const gm = Math.abs(sim.result.comp.get(e.comp.id)?.I || 0) / 0.02585;
      addC(e.nodes[1], e.nodes[0], Cmu);
      addC(e.nodes[1], e.nodes[2], Math.max(gm / (2 * Math.PI * fT) - Cmu, 5e-12));
    } else if (t === 'nmos' || t === 'pmos') {
      const [ci, co, cr] = MOS_C[t === 'pmos' ? 'pmos' : e.comp.props.model] || MOS_C.IRLZ44N;
      addC(e.nodes[0], e.nodes[1], cr);
      addC(e.nodes[0], e.nodes[2], ci - cr);
      addC(e.nodes[1], e.nodes[2], co - cr);
    }
    if (bad) warnings.push(`${e.comp.label}: zamana bağlı modeli AC’ye tam çevrilemedi; sonuç yaklaşıktır.`);
    if (/Entegre|Modül/.test(e.def.category || '') && !amps && !/^(lm78|lm79|lm317|ams1117|l78l05|lp2950|lm2940|tl431|pc817)/.test(e.comp.type))
      warnings.push(`${e.comp.label} (${e.def.name}): frekans davranışı modellenmiyor, çalışma noktasındaki durumuyla sabit alındı.`);
  }
  return { op, sim, circuit, net, N, con, vars, poles, warnings };
}

/** Karmaşık matris LU çarpanları (kısmi pivot). Re/Im satır dizileri. */
function cfactor(R, I) {
  const n = R.length;
  const P = Array.from({ length: n }, (_, i) => i);
  for (let c = 0; c < n; c++) {
    let p = c;
    let best = -1;
    for (let r = c; r < n; r++) {
      const v = R[r][c] * R[r][c] + I[r][c] * I[r][c];
      if (v > best) (best = v), (p = r);
    }
    if (!(best > 1e-300)) throw new AnalysisError('AC matrisi tekil: boşta kalan bir düğüm ya da ideal kaynak döngüsü var.');
    if (p !== c) {
      [R[p], R[c]] = [R[c], R[p]];
      [I[p], I[c]] = [I[c], I[p]];
      [P[p], P[c]] = [P[c], P[p]];
    }
    const Rc = R[c];
    const Ic = I[c];
    const dr = Rc[c] / best;
    const di = -Ic[c] / best;
    const nz = [];
    for (let k = c + 1; k < n; k++) if (Rc[k] || Ic[k]) nz.push(k);
    for (let r = c + 1; r < n; r++) {
      const a = R[r][c];
      const b = I[r][c];
      if (!a && !b) continue;
      const fr = a * dr - b * di;
      const fi = a * di + b * dr;
      R[r][c] = fr;
      I[r][c] = fi;
      for (const k of nz) {
        R[r][k] -= fr * Rc[k] - fi * Ic[k];
        I[r][k] -= fr * Ic[k] + fi * Rc[k];
      }
    }
  }
  return { R, I, P, n };
}
/** A·x = b */
function csolve({ R, I, P, n }, br, bi) {
  const x = Float64Array.from(P, (p) => br[p]);
  const y = Float64Array.from(P, (p) => (bi ? bi[p] : 0));
  for (let r = 0; r < n; r++)
    for (let k = 0; k < r; k++) {
      const a = R[r][k];
      const b = I[r][k];
      if (!a && !b) continue;
      x[r] -= a * x[k] - b * y[k];
      y[r] -= a * y[k] + b * x[k];
    }
  for (let r = n - 1; r >= 0; r--) {
    for (let k = r + 1; k < n; k++) {
      const a = R[r][k];
      const b = I[r][k];
      if (!a && !b) continue;
      x[r] -= a * x[k] - b * y[k];
      y[r] -= a * y[k] + b * x[k];
    }
    const d = R[r][r] ** 2 + I[r][r] ** 2;
    const xr = (x[r] * R[r][r] + y[r] * I[r][r]) / d;
    y[r] = (y[r] * R[r][r] - x[r] * I[r][r]) / d;
    x[r] = xr;
  }
  return [x, y];
}

/** f frekansındaki karmaşık sistem matrisi (transpose: gürültü için eşlenik ağ) */
function matrixAt(lin, f, transpose = false) {
  const { N } = lin;
  const R = Array.from({ length: N }, () => new Float64Array(N));
  const I = Array.from({ length: N }, () => new Float64Array(N));
  const put = (r, c, a, b) => {
    if (transpose) [r, c] = [c, r];
    R[r][c] += a;
    I[r][c] += b;
  };
  for (const [k, v] of lin.con) put(Math.floor(k / N), k % N, v, 0);
  const w = (2 * Math.PI * f) / S0;
  for (const { r, c, m } of lin.vars) {
    if (r < 0 || c < 0) continue;
    const d = m.d * m.d + (m.c * w) ** 2;
    if (d < 1e-300) continue;
    put(r, c, (m.a * m.d + m.b * w * m.c * w) / d, (m.b * w * m.d - m.a * m.c * w) / d);
  }
  for (const { r, c, v, fp } of lin.poles) {
    const q = f / fp;
    put(r, c, v / (1 + q * q), (-v * q) / (1 + q * q));
  }
  for (let i = lin.net.nodeCount; i < N; i++) if (R[i].every((v) => !v) && I[i].every((v) => !v)) R[i][i] = 1;
  return cfactor(R, I);
}

/** Çıkışın düğüm çifti: { p, n } (n = −1 toprak) */
function outNodes(lin, o) {
  const node = (id, t) => lin.net.nodeOfKey(termKey(id, t));
  if (o.kind === 'N') return { p: node(o.comp, o.t), n: -1 };
  const e = lin.net.compNodes.get(o.comp);
  if (o.kind !== 'V' || !e) throw new AnalysisError('AC çıkışı bir düğüm ya da parça gerilimi olmalı.');
  return { p: e.nodes[0], n: e.nodes.length === 2 ? e.nodes[1] : -1 };
}

export function logSpace(f1, f2, perDec = 20) {
  const n = Math.max(2, Math.round(Math.log10(f2 / f1) * perDec) + 1);
  return Array.from({ length: n }, (_, i) => f1 * (f2 / f1) ** (i / (n - 1)));
}

/**
 * AC taraması.
 * @param spec { source: parça id, out: outputs() öğesi, f1, f2, perDec }
 * @returns {{ points: {f, re, im, mag, db, phase}[], warnings, lin }}
 */
export function acSweep(src, spec) {
  const lin = spec.lin || linearize(src);
  const e = lin.net.compNodes.get(spec.source);
  if (!e || !isSource(e.comp)) throw new AnalysisError('AC giriş kaynağını seç.');
  const ex = excitation(lin.sim, e);
  const L = [...e.nodes, ...e.internal, ...e.branches];
  const b = new Float64Array(lin.N);
  ex.forEach((v, i) => L[i] >= 0 && (b[L[i]] += v));
  const { p, n } = outNodes(lin, spec.out);
  const points = [];
  let last = null;
  for (const f of logSpace(spec.f1 ?? 1, spec.f2 ?? 1e6, spec.perDec ?? 20)) {
    const [x, y] = csolve(matrixAt(lin, f), b);
    const at = (v, k) => (k >= 0 ? v[k] : 0);
    const re = at(x, p) - at(x, n);
    const im = at(y, p) - at(y, n);
    const mag = Math.hypot(re, im);
    let ph = (Math.atan2(im, re) * 180) / Math.PI;
    // fazı sürekli kıl
    if (last != null) while (ph - last > 180) ph -= 360;
    if (last != null) while (ph - last < -180) ph += 360;
    last = ph;
    points.push({ f, re, im, mag, db: Math.max(db(mag), -200), phase: ph });
  }
  return { points, warnings: [...new Set(lin.warnings)], lin };
}

/** Eğriden okunan büyüklükler: tepe, −3 dB noktaları, bant genişliği, birim kazanç ve o noktadaki faz */
export function acMetrics(points) {
  if (points.length < 2) return {};
  let pk = points[0];
  for (const q of points) if (q.db > pk.db) pk = q;
  const cross = (level, from, step) => {
    for (let i = from; i + step >= 0 && i + step < points.length; i += step) {
      const a = points[i];
      const b = points[i + step];
      if (a.db >= level && b.db < level) {
        const k = (a.db - level) / (a.db - b.db);
        return { f: a.f * (b.f / a.f) ** k, phase: a.phase + (b.phase - a.phase) * k };
      }
    }
    return null;
  };
  const ip = points.indexOf(pk);
  const hi = cross(pk.db - 3.0103, ip, 1);
  const lo = cross(pk.db - 3.0103, ip, -1);
  const unity = pk.db > 0 ? cross(0, ip, 1) : null;
  return { peakDb: pk.db, peakF: pk.f, fLow: lo?.f ?? null, fHigh: hi?.f ?? null, bw: hi ? hi.f - (lo?.f ?? 0) : null, unityF: unity?.f ?? null, unityPhase: unity?.phase ?? null };
}

/** Gürültü kaynakları: { ref, kind, a, b, psd(f) → A²/Hz } ya da op-amp için { en, o, … } */
function noiseSources(lin) {
  const out = [];
  const { sim, net } = lin;
  for (const e of net.compNodes.values()) {
    const c = e.comp;
    if (faultOf(e)) continue;
    const r = sim.result.comp.get(c.id) || {};
    const kt = 4 * K0 * T0;
    if (['resistor', 'shunt', 'lamp', 'ldr', 'ntc', 'ptc', 'potentiometer', 'trimpot', 'slidepot'].includes(c.type)) {
      // yerel matrisin köşegen dışı terimleri doğrudan iletkenliktir
      const { A, W, L } = capture(sim, e, 1);
      for (let i = 0; i < W; i++) for (let j = i + 1; j < W; j++) {
        const g = -(A.get(i * W + j) || 0);
        if (g > 0) out.push({ ref: c.label, a: L[i], b: L[j], psd: kt * g });
      }
    } else if (['diode', 'schottky', 'zener', 'led', 'irled', 'photodiode'].includes(c.type)) out.push({ ref: c.label, a: e.nodes[0], b: e.nodes[1], psd: 2 * Q0 * Math.abs(r.I || 0) });
    else if (c.type === 'npn' || c.type === 'pnp') {
      out.push({ ref: c.label, a: e.nodes[0], b: e.nodes[2], psd: 2 * Q0 * Math.abs(r.I || 0) });
      out.push({ ref: c.label, a: e.nodes[1], b: e.nodes[2], psd: 2 * Q0 * Math.abs(r.Ib || 0) });
    } else if (c.type === 'nmos' || c.type === 'pmos') {
      const { A, W, L } = capture(sim, e, 1);
      const gm = Math.abs(A.get(1 * W + 0) || 0);
      if (gm) out.push({ ref: c.label, a: L[1], b: L[2], psd: kt * (2 / 3) * gm });
    } else if (EN[c.type]) {
      const { A, W, L } = capture(sim, e, 1);
      for (const [o, , p] of ampsOf(c.type)) {
        const gm = A.get(o * W + p) || 0;
        const gout = A.get(o * W + o) || 0;
        if (gm && gout) out.push({ ref: c.label, a: L[o], b: -1, psd: (EN[c.type] * gm) ** 2, fp: GBW[c.type] / Math.abs(gm / gout) });
      }
    }
  }
  return out;
}

/**
 * Gürültü analizi: çıkış gürültü yoğunluğu (V/√Hz), girişe indirgenmiş yoğunluk ve bant içi toplam (V rms).
 * Dirençlerde ısıl, eklemlerde atış, op-amplarda tipik beyaz giriş gerilim gürültüsü; 1/f gürültüsü yok.
 */
export function noiseSweep(src, spec) {
  const ac = acSweep(src, spec);
  const { lin } = ac;
  const srcs = noiseSources(lin);
  const { p, n } = outNodes(lin, spec.out);
  const e = new Float64Array(lin.N);
  if (p >= 0) e[p] += 1;
  if (n >= 0) e[n] -= 1;
  const by = new Map();
  const points = [];
  let prev = null;
  let total = 0;
  for (const q of ac.points) {
    const [x, y] = csolve(matrixAt(lin, q.f, true), e);
    let s2 = 0;
    const part = new Map();
    for (const s of srcs) {
      if (s.a === FLOAT || s.b === FLOAT) continue;
      const hr = (s.a >= 0 ? x[s.a] : 0) - (s.b >= 0 ? x[s.b] : 0);
      const hi = (s.a >= 0 ? y[s.a] : 0) - (s.b >= 0 ? y[s.b] : 0);
      const v = (hr * hr + hi * hi) * (s.fp ? s.psd / (1 + (q.f / s.fp) ** 2) : s.psd);
      s2 += v;
      part.set(s.ref, (part.get(s.ref) || 0) + v);
    }
    if (prev) {
      const df = q.f - prev.f;
      total += ((s2 + prev.s2) / 2) * df;
      for (const [k, v] of part) by.set(k, (by.get(k) || 0) + ((v + (prev.part.get(k) || 0)) / 2) * df);
    }
    prev = { f: q.f, s2, part };
    points.push({ f: q.f, out: Math.sqrt(s2), in: q.mag > 0 ? Math.sqrt(s2) / q.mag : null });
  }
  const contrib = [...by].map(([ref, v]) => ({ ref, share: total ? v / total : 0 })).sort((a, b) => b.share - a.share);
  return { points, totalRms: Math.sqrt(total), contrib, warnings: ac.warnings, ac: ac.points };
}
