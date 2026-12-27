// Devre derleyici (düğüm eşleme) ve MNA + Newton-Raphson çözücüsü.
import { getPart } from '../parts/index.js';

export const WIRE_RESISTANCE = 1e-3; // Ω
export const GMIN = 1e-11;
export const I_EPS = 1e-9;
export const FLOAT = -2; // hiçbir şeye bağlı olmayan (budanmış) düğüm
const GROUND = -1;

export function termKey(id, t) {
  return `${id}:${t}`;
}

/**
 * Devreyi çözülebilir bir ağ listesine derler:
 * - Terminaller birleşim-bul (union-find) ile düğümlere eşlenir (breadboard şeritleri, takılı bacaklar, iç bağlantılar).
 * - Hiçbir şeye bağlı olmayan kart pinleri / breadboard delikleri budanır.
 */
export function compile(circuit) {
  const keyIdx = new Map();
  const parent = [];
  const info = []; // { solid, attach, hole }
  const add = (key, kind) => {
    let i = keyIdx.get(key);
    if (i === undefined) {
      i = parent.length;
      keyIdx.set(key, i);
      parent.push(i);
      info.push({ solid: false, attach: 0, hole: false });
    }
    if (kind === 'hole') info[i].hole = true;
    else if (kind === 'solid') {
      info[i].solid = true;
      info[i].attach++;
    } else if (kind === 'soft') info[i].attach++;
    return i;
  };
  const find = (i) => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  const comps = circuit.components;
  const holeHash = new Map(); // "x,z" -> anahtar indeksi (breadboard delikleri)
  const boardTops = new Map(); // breadboard id -> üst yüzey yüksekliği

  // 1) Terminaller
  for (const c of comps) {
    const def = getPart(c.type);
    const terms = circuit.terminalsOf(c);
    const kind = def.breadboard ? 'hole' : def.prunable ? 'soft' : 'solid';
    terms.forEach((p, t) => {
      const i = add(termKey(c.id, t), kind);
      if (def.breadboard) holeHash.set(posKey(p.x, p.z), { i, comp: c, t, def });
    });
    if (def.breadboard) boardTops.set(c.id, def.topY);
  }

  // 2) İç bağlantılar (breadboard şeritleri, ortak katotlar, kart GND pinleri)
  for (const c of comps) {
    const def = getPart(c.type);
    const groups = def.links ? def.links(c) : null;
    if (!groups) continue;
    for (const g of groups) {
      const first = keyIdx.get(termKey(c.id, g[0]));
      for (let k = 1; k < g.length; k++) union(first, keyIdx.get(termKey(c.id, g[k])));
    }
  }

  // 2b) Bütün toprak sembolleri aynı düğümdür (şemadaki gibi; aralarında kablo gerekmez)
  let gnd0 = null;
  for (const c of comps) {
    if (!getPart(c.type).isGround) continue;
    const i = keyIdx.get(termKey(c.id, 0));
    if (i === undefined) continue;
    if (gnd0 == null) gnd0 = i;
    else union(gnd0, i);
  }

  // 3) Breadboard'a takılı bacaklar
  const elev = new Map();
  const inserted = new Map(); // termKey -> delik anahtarı
  if (holeHash.size) {
    for (const c of comps) {
      const def = getPart(c.type);
      if (def.breadboard) continue;
      const terms = circuit.terminalsOf(c);
      let top = 0;
      terms.forEach((p, t) => {
        const h = holeHash.get(posKey(p.x, p.z));
        if (!h) return;
        const i = keyIdx.get(termKey(c.id, t));
        // lehimlenebilir kart: bacak pede yalnız iyi bir eklemle bağlanır (soğuk eklem / lehimsiz = kopuk)
        if (!h.def.solderable || h.def.jointConnects(h.comp, h.t)) union(i, h.i);
        inserted.set(termKey(c.id, t), h.comp.id);
        top = Math.max(top, boardTops.get(h.comp.id) || 0);
      });
      if (top > 0) elev.set(c.id, top);
    }
  }

  // 4) Kablo uçları
  for (const w of circuit.wires) {
    const ia = keyIdx.get(termKey(w.a.id, w.a.t));
    const ib = keyIdx.get(termKey(w.b.id, w.b.t));
    if (ia === undefined || ib === undefined) continue;
    info[ia].attach++;
    info[ib].attach++;
  }

  // 5) Sınıf bilgilerini topla
  const cls = new Map(); // kök -> { solid, attach }
  for (let i = 0; i < parent.length; i++) {
    const r = find(i);
    let s = cls.get(r);
    if (!s) cls.set(r, (s = { solid: false, attach: 0 }));
    if (info[i].solid) s.solid = true;
    s.attach += info[i].attach;
  }
  const live = (r) => {
    const s = cls.get(r);
    return s.solid || s.attach >= 2;
  };

  // 6) Toprak seçimi
  let groundRoot = null;
  const pickGround = (pred) => {
    for (const c of comps) {
      const def = getPart(c.type);
      const gt = pred(def, c);
      if (gt == null) continue;
      groundRoot = find(keyIdx.get(termKey(c.id, gt)));
      return true;
    }
    return false;
  };
  pickGround((d) => (d.isGround ? 0 : null)) ||
    pickGround((d, c) => {
      if (d.groundTerm == null) return null;
      const t = typeof d.groundTerm === 'function' ? d.groundTerm(c) : d.groundTerm;
      return live(find(keyIdx.get(termKey(c.id, t)))) ? t : null;
    }) ||
    pickGround((d) => (d.sourceNeg != null ? d.sourceNeg : null)) ||
    pickGround((d, c) => (d.groundTerm != null ? (typeof d.groundTerm === 'function' ? d.groundTerm(c) : d.groundTerm) : null));

  // 7) Düğüm numaraları
  const rootNode = new Map();
  let n = 0;
  for (const r of cls.keys()) {
    if (r === groundRoot) rootNode.set(r, GROUND);
    else if (live(r)) rootNode.set(r, n++);
    else rootNode.set(r, FLOAT);
  }
  const nodeOfKey = (key) => {
    const i = keyIdx.get(key);
    return i === undefined ? FLOAT : rootNode.get(find(i));
  };

  // 8) Parça başına düğüm, iç düğüm ve kol (voltaj kaynağı) atamaları
  const compNodes = new Map();
  const pending = [];
  for (const c of comps) {
    const def = getPart(c.type);
    if (def.breadboard) continue;
    const terms = circuit.terminalsOf(c);
    const nodes = terms.map((_, t) => nodeOfKey(termKey(c.id, t)));
    const ni = def.internalNodes ? def.internalNodes(c) : 0;
    const nb = def.branches ? def.branches(c) : 0;
    const entry = { nodes, internal: [], branches: [], def, comp: c };
    pending.push([entry, ni, nb]);
    compNodes.set(c.id, entry);
  }
  let next = n;
  let nBranches = 0;
  for (const [entry, ni] of pending) for (let k = 0; k < ni; k++) entry.internal.push(next++);
  const nodeCount = next;
  for (const [entry, , nb] of pending) for (let k = 0; k < nb; k++) entry.branches.push(nodeCount + nBranches++);

  // lehimlenebilir karttaki kablo ucu da lehimlenmelidir
  const unsoldered = (end) => {
    const c = circuit.getComponent(end.id);
    const def = c && getPart(c.type);
    return !!def?.solderable && !def.jointConnects(c, end.t);
  };
  const wires = [];
  for (const w of circuit.wires) {
    wires.push({ id: w.id, n1: nodeOfKey(termKey(w.a.id, w.a.t)), n2: nodeOfKey(termKey(w.b.id, w.b.t)), broken: !!w.broken || unsoldered(w.a) || unsoldered(w.b) });
  }

  // Kablolarla birleşen düğümler aynı "ağ"dır (kablolar küçük dirençtir ama dijital olarak aynı noktadır)
  const wp = new Map();
  const wfind = (a) => {
    while (wp.has(a) && wp.get(a) !== a) a = wp.get(a);
    return a;
  };
  for (const w of wires) {
    if (w.broken || w.n1 === FLOAT || w.n2 === FLOAT) continue;
    const a = wfind(w.n1);
    const b = wfind(w.n2);
    if (a !== b) {
      // toprak (−1) her zaman kök kalsın
      if (a === GROUND) wp.set(b, a);
      else wp.set(a, b);
    }
  }
  const netOf = (n) => (n === FLOAT || n == null ? FLOAT : wfind(n));

  // Kod kenarlarını dinleyen dijital girişler: ağ -> [{comp, t}]
  const listeners = new Map();
  let maxFreq = 0;
  for (const e of compNodes.values()) {
    if (e.def.maxFreq) maxFreq = Math.max(maxFreq, e.def.maxFreq(e.comp) || 0);
    if (!e.def.onEdge || !e.def.edgeInputs) continue;
    for (const t of e.def.edgeInputs(e.comp)) {
      const n = netOf(e.nodes[t]);
      if (n === FLOAT) continue;
      if (!listeners.has(n)) listeners.set(n, []);
      listeners.get(n).push({ comp: e.comp, t });
    }
  }

  const hasGroundRoot = groundRoot != null;
  return {
    size: nodeCount + nBranches,
    nodeCount,
    compNodes,
    wires,
    nodeOfKey,
    elev,
    inserted,
    hasGround: hasGroundRoot,
    listeners,
    netOf,
    maxFreq,
    nodeUse: (() => {
      // her düğüme kaç eleman ucu / kablo ucu bağlı (kullanılmayan IC kanallarını atlamak için)
      const use = new Map();
      const add = (k) => k >= 0 && use.set(k, (use.get(k) || 0) + 1);
      for (const e of compNodes.values()) for (const k of e.nodes) add(k);
      for (const w of wires) {
        add(w.n1);
        add(w.n2);
      }
      return use;
    })(),
    switching: [...compNodes.values()].filter((e) => e.def.nextStep && (!e.def.switching || e.def.switching(e.comp))),
    nonlinear: [...compNodes.values()].some((e) => e.def.nonlinear),
    dynamic: [...compNodes.values()].some((e) => (typeof e.def.dynamic === 'function' ? e.def.dynamic(e.comp) : e.def.dynamic)),
  };
}

function posKey(x, z) {
  return `${Math.round(x * 4)},${Math.round(z * 4)}`;
}

/**
 * Tek bir zaman adımını (veya dt=null ile DC çalışma noktasını) Newton-Raphson ile çözer.
 * states: parça id -> durum nesnesi. env: { dt, time, x0, sim }.
 */
// Newton yinelemesi sınırları: doğrudan deneme ve sözde-zaman (pseudo-transient) yedeğindeki her alt çözüm
const MAX_ITER = 100;
const PT_ITER = 40;

export function solveNet(net, states, env) {
  const N = net.size;
  const x0 = env.x0 && env.x0.length === N ? Float64Array.from(env.x0) : new Float64Array(N);
  if (!net.nonlinear) return newton(net, states, env, x0, 1, 0, null);
  const r = newton(net, states, env, x0, MAX_ITER, 0, null);
  if (!r.ok || r.converged) return r;
  // Yakınsamadı: çoğunlukla rejeneratif anahtarlamada (ör. iki transistörlü multivibratör) eski çözüm dalı ortadan
  // kalkmış ve devre uzaktaki yeni dala "sıçramak" zorundadır. Tam Newton iki çözüm arasında gidip gelir; kabul edilen
  // yakınsamamış ara çözümler ise MW mertebesinde sahte güç üretip parçaları yakar. Sözde-zaman sürekliliği:
  // her düğümü bir önceki çözüme g iletkenliğiyle bağla (küçük bir parazitik kapasite gibi), devreyi bu "sanal zamanda"
  // yeni duruma doğru gevşet ve g'yi sıfıra indir.
  const pt = pseudoTransient(net, states, env, x0);
  if (pt) return { ...pt, iters: r.iters + pt.iters };
  return r;
}

function pseudoTransient(net, states, env, x0) {
  let anchor = Float64Array.from(x0);
  let g = 1e-2;
  let total = 0;
  for (let k = 0; k < 400; k++) {
    const r = newton(net, states, env, anchor, PT_ITER, g, anchor);
    total += r.iters;
    if (!r.ok) return null;
    if (r.converged) {
      // bağ zayıfken hâlâ aynı yerde duruyorsa sıfır bağla son çözümü dene
      anchor = r.x;
      if (g < 1e-9) {
        const fin = newton(net, states, env, anchor, MAX_ITER, 0, null);
        total += fin.iters;
        if (fin.ok && fin.converged) return { ...fin, iters: total };
        g = 1e-6;
        continue;
      }
      g /= 4;
    } else {
      g *= 16;
      if (g > 1e4) return null;
    }
  }
  return null;
}

/** Newton–Raphson. gpt > 0 ise her düğüm anchor gerilimine gpt iletkenliğiyle bağlanır (sözde-zaman adımı). */
function newton(net, states, env, xStart, maxIter, gpt, anchor) {
  const N = net.size;
  let x = Float64Array.from(xStart);
  let converged = !net.nonlinear;
  let iters = 0;
  // matris her adımda yeniden ayrılmasın (büyük devrelerde zamanın ~%15'i): ağ başına tek tampon
  if (!net._A || net._A.length !== N) net._A = Array.from({ length: N }, () => new Float64Array(N));
  const A = net._A;
  const z = new Float64Array(N);
  const envN = { ...env, nodeUse: net.nodeUse };
  for (; iters < maxIter; iters++) {
    for (let i = 0; i < N; i++) A[i].fill(0);
    z.fill(0);
    const ctx = makeCtx(A, z, x, envN);
    for (let i = 0; i < net.nodeCount; i++) A[i][i] += GMIN;
    if (gpt > 0) {
      for (let i = 0; i < net.nodeCount; i++) {
        A[i][i] += gpt;
        z[i] += gpt * anchor[i];
      }
    }
    for (const w of net.wires) if (!w.broken) ctx.g(w.n1, w.n2, 1 / WIRE_RESISTANCE);
    for (const e of net.compNodes.values()) {
      if (!e.def.stamp) continue;
      const f = faultOf(e);
      if (f === 'open') continue;
      if (f === 'short') {
        ctx.g(e.nodes[0], e.nodes[e.nodes.length - 1], 1 / WIRE_RESISTANCE);
        continue;
      }
      ctx.cur = e;
      e.def.stamp(ctx, e.comp, stateOf(states, e.comp), e);
    }
    // Hiçbir şeye bağlanmamış kol denklemleri tekil kalmasın
    for (let i = net.nodeCount; i < N; i++) if (rowEmpty(A[i])) A[i][i] = 1;
    const xn = gaussSolve(A, z, true);
    if (!xn) return { ok: false, x, iters };
    if (net.nonlinear) {
      // SPICE tarzı ölçüt: |Δ| ≤ mutlak (1 µV / 1 µA) + göreli (1e-3·|x|, SPICE RELTOL varsayılanı). Daha sıkı bir ölçüt,
      // 1 mΩ kablolarla pA sızıntıların yan yana olduğu düğümlerde yuvarlama gürültüsünü "yakınsamadı" sayar.
      let ok = true;
      for (let i = 0; i < N; i++) {
        if (Math.abs(xn[i] - x[i]) > 1e-6 + 1e-3 * Math.max(Math.abs(xn[i]), Math.abs(x[i]))) {
          ok = false;
          break;
        }
      }
      x = xn;
      if (ok && iters > 0 && !ctx.limited) {
        converged = true;
        break;
      }
    } else {
      x = xn;
    }
  }
  return { ok: true, x, iters, converged };
}

/** Parçanın arıza durumu: 'open' (kopuk/yanmış), 'short' (kısa devre) ya da null. */
export function faultOf(e) {
  const p = e.comp.props;
  if (p.fault === 'open' || p.fault === 'short') return p.fault;
  if (p.burned && !e.def.handlesBurn) return 'open';
  return null;
}

function rowEmpty(row) {
  for (let i = 0; i < row.length; i++) if (row[i] !== 0) return false;
  return true;
}

export function stateOf(states, comp) {
  let s = states.get(comp.id);
  if (!s) {
    const def = getPart(comp.type);
    s = def.initState ? def.initState(comp) : {};
    states.set(comp.id, s);
  }
  return s;
}

function makeCtx(A, z, x, env) {
  const ok = (a) => a !== FLOAT;
  return {
    dt: env.dt,
    time: env.time,
    sim: env.sim,
    /** düğüme bağlı uç sayısı (bilinmiyorsa çok sayılır) */
    uses(n) {
      return n === GROUND ? 99 : (env.nodeUse?.get(n) ?? 99);
    },
    cur: null,
    limited: false,
    v(n) {
      return n >= 0 ? x[n] : 0;
    },
    /** a ile b arasına iletkenlik */
    g(a, b, G) {
      if (!ok(a) || !ok(b) || !(G > 0)) return;
      if (a >= 0) A[a][a] += G;
      if (b >= 0) A[b][b] += G;
      if (a >= 0 && b >= 0) {
        A[a][b] -= G;
        A[b][a] -= G;
      }
    },
    /** a'dan b'ye eleman içinden akan I akım kaynağı */
    i(a, b, I) {
      if (!ok(a) || !ok(b)) return;
      if (a >= 0) z[a] -= I;
      if (b >= 0) z[b] += I;
    },
    /** np(+) ile nn(−) arasında V voltaj kaynağı, br kol indeksi */
    vsrc(br, np, nn, V) {
      if (ok(np) && np >= 0) {
        A[np][br] += 1;
        A[br][np] += 1;
      }
      if (ok(nn) && nn >= 0) {
        A[nn][br] -= 1;
        A[br][nn] -= 1;
      }
      z[br] = V;
    },
    /** Matrise doğrudan katkı (kontrollü kaynaklar için) */
    addA(r, c, v) {
      if (r >= 0 && c >= 0) A[r][c] += v;
    },
    /** Doğrusallaştırılmış çok uçlu eleman: I0[k] düğümden elemana giren akım, J[k][j] = dI_k/dv_j, Jv0[k] = Σ J v0 */
    nl(nodes, I0, J, Jv0) {
      for (let k = 0; k < nodes.length; k++) {
        const nk = nodes[k];
        if (nk < 0) continue;
        for (let j = 0; j < nodes.length; j++) {
          const nj = nodes[j];
          if (nj < 0) continue;
          A[nk][nj] += J[k][j];
        }
        z[nk] -= I0[k] - Jv0[k];
      }
    },
  };
}

/** Kısmi pivotlamalı Gauss eliminasyonu. Tekil matriste null döner. */
export function gaussSolve(A, b, inPlace = false) {
  const n = b.length;
  const M = inPlace ? A.slice() : A.map((row) => Float64Array.from(row));
  const x = Float64Array.from(b);
  let scale = 0;
  for (const row of M) for (let k = 0; k < n; k++) scale = Math.max(scale, Math.abs(row[k]));
  const tiny = Math.max(1e-300, scale * 1e-22);
  for (let col = 0; col < n; col++) {
    let piv = col;
    let best = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > best) {
        best = v;
        piv = r;
      }
    }
    if (!(best > tiny)) return null;
    if (piv !== col) {
      [M[piv], M[col]] = [M[col], M[piv]];
      [x[piv], x[col]] = [x[col], x[piv]];
    }
    const d = M[col][col];
    const Mc = M[col];
    // MNA matrisleri seyrek: pivot satırının son sıfır olmayan sütunundan ötesi değişmez
    let hi = n - 1;
    while (hi > col && Mc[hi] === 0) hi--;
    for (let r = col + 1; r < n; r++) {
      const f = M[r][col] / d;
      if (f === 0) continue;
      const Mr = M[r];
      for (let k = col; k <= hi; k++) Mr[k] -= f * Mc[k];
      x[r] -= f * x[col];
    }
  }
  for (let r = n - 1; r >= 0; r--) {
    let s = x[r];
    const Mr = M[r];
    for (let k = r + 1; k < n; k++) s -= Mr[k] * x[k];
    x[r] = s / Mr[r];
  }
  return x;
}
