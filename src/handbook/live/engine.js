// Canlı bağlantı şemalarının motoru (DOM yok): 50 Hz fazör düğüm çözümü + zamanla değişen parçalar
// (kontaktör, zaman rölesi, termik, sigorta, kaçak akım rölesi, motor). Toprak = 0 V başvuru.
//
// Sahne: { id, w, h, parts: [{ id, type, x, y, … }], wires: [{ id, kind, from, to, path }], faults, tasks }
// Uç adı: 'parça.uç'. Her tel küçük bir dirençtir; böylece telin akımı da bilinir ve tel koparılabilir.
import { PARTS } from './parts.js';
import { cx } from './cx.js';

export const DT = 0.02;
const RW = 0.02; // tel direnci (Ω)
const GLEAK = 1e-9; // her düğümden toprağa sızıntı (S): boşta kalan tel tekillik yapmasın

/** Karmaşık doğrusal denklem takımı (kısmi eksen seçimli Gauss). A: n×n satırlar, b: n; ikisi de [re, im] çiftleri düz dizide. */
function solve(A, b, n) {
  const W = 2 * n;
  for (let k = 0; k < n; k++) {
    let p = k;
    let best = -1;
    for (let r = k; r < n; r++) {
      const m = Math.abs(A[r * W + 2 * k]) + Math.abs(A[r * W + 2 * k + 1]);
      if (m > best) {
        best = m;
        p = r;
      }
    }
    if (best < 1e-15) return null;
    if (p !== k) {
      for (let c = 2 * k; c < W; c++) {
        const t = A[k * W + c];
        A[k * W + c] = A[p * W + c];
        A[p * W + c] = t;
      }
      for (let c = 0; c < 2; c++) {
        const t = b[2 * k + c];
        b[2 * k + c] = b[2 * p + c];
        b[2 * p + c] = t;
      }
    }
    const kr = A[k * W + 2 * k];
    const ki = A[k * W + 2 * k + 1];
    const d = kr * kr + ki * ki;
    for (let r = k + 1; r < n; r++) {
      const ar = A[r * W + 2 * k];
      const ai = A[r * W + 2 * k + 1];
      if (ar === 0 && ai === 0) continue;
      const fr = (ar * kr + ai * ki) / d;
      const fi = (ai * kr - ar * ki) / d;
      for (let c = k + 1; c < n; c++) {
        const xr = A[k * W + 2 * c];
        const xi = A[k * W + 2 * c + 1];
        if (xr === 0 && xi === 0) continue;
        A[r * W + 2 * c] -= fr * xr - fi * xi;
        A[r * W + 2 * c + 1] -= fr * xi + fi * xr;
      }
      b[2 * r] -= fr * b[2 * k] - fi * b[2 * k + 1];
      b[2 * r + 1] -= fr * b[2 * k + 1] + fi * b[2 * k];
    }
  }
  const x = new Float64Array(2 * n);
  for (let k = n - 1; k >= 0; k--) {
    let sr = b[2 * k];
    let si = b[2 * k + 1];
    for (let c = k + 1; c < n; c++) {
      const ar = A[k * W + 2 * c];
      const ai = A[k * W + 2 * c + 1];
      sr -= ar * x[2 * c] - ai * x[2 * c + 1];
      si -= ar * x[2 * c + 1] + ai * x[2 * c];
    }
    const kr = A[k * W + 2 * k];
    const ki = A[k * W + 2 * k + 1];
    const d = kr * kr + ki * ki;
    x[2 * k] = (sr * kr + si * ki) / d;
    x[2 * k + 1] = (si * kr - sr * ki) / d;
  }
  return x;
}

export class LiveSim {
  constructor(scene) {
    this.scene = scene;
    this.parts = scene.parts;
    this.byId = Object.fromEntries(scene.parts.map((p) => [p.id, p]));
    this.quiet = false; // arıza avı: çizim gizli arızayı ele vermesin
    this.reset();
  }

  /** Her şeyi ilk haline getir (keepFault: seçili arıza kalsın). */
  reset(keepFault = false) {
    const f = keepFault ? this.fault : null;
    this.t = 0;
    this.s = {}; // parça durumları
    this.dev = {}; // birkaç sembolde görünen aygıtlar (kontaktör, zaman rölesi, termik)
    this.log = [];
    this.fault = null;
    this.broken = new Set(); // kopuk teller
    this.shorts = []; // [uç, uç, Ω]
    this.swapped = {}; // tel → yeni bitiş ucu
    this.from = {};
    this.last = null; // son ölçüm
    this.memo = {}; // sahnenin kendi notları (denenecekler için)
    for (const p of this.parts) this.s[p.id] = { ...(PARTS[p.type].init?.(p) || {}), ...(p.state || {}) };
    for (const p of this.parts) if (p.dev && !this.dev[p.dev]) this.dev[p.dev] = { on: false, t: 0, out: false, trip: false, heat: 0 };
    if (f) this.setFault(f.id);
    this.solve();
    this.settle();
  }

  setFault(id) {
    const f = this.scene.faults?.find((x) => x.id === id) || null;
    this.fault = f;
    this.broken = new Set(f?.open || []);
    this.shorts = f?.short ? [f.short] : [];
    this.swapped = f?.swap || {};
    this.from = f?.swapFrom || {}; // tel → yeni başlangıç ucu
    for (const [pid, v] of Object.entries(f?.set || {})) Object.assign(this.s[pid], v);
    for (const [d, v] of Object.entries(f?.dev || {})) Object.assign(this.dev[d], v);
    return f;
  }

  partDef(pid) {
    return PARTS[this.byId[pid].type];
  }

  say(msg, kind = '') {
    if (this.log.at(-1)?.msg === msg && this.t - this.log.at(-1).t < 1) return;
    this.log.push({ t: this.t, msg, kind });
    if (this.log.length > 30) this.log.shift();
    this.events = (this.events || 0) + 1;
  }

  node(name) {
    let i = this.nodes.get(name);
    if (i === undefined) {
      i = this.nodes.size;
      this.nodes.set(name, i);
    }
    return i;
  }

  /** Devreyi kur ve çöz. probe: ölçü aletinin yükü [uç, uç]; dead: kaynaklar kapalı (Ω ölçümü), inject: [uç, uç, A]. */
  build({ dead = false, probe = null, inject = null } = {}) {
    const st = []; // [a, b, gre, gim] iletkenlik
    const vc = []; // gerilim denetimli akım kaynağı [aç, bç, ag, bg, yre, yim]
    const is = []; // akım kaynağı [düğüm, re, im]
    this.nodes = new Map([['E', -1]]);
    const id = (n) => (n === 'E' ? -1 : this.node(n));
    this.nodes.delete('E');
    const ctx = {
      dead,
      sim: this,
      y: (a, b, g, bi = 0) => st.push([id(a), id(b), g, bi]),
      r: (a, b, ohm) => st.push([id(a), id(b), 1 / ohm, 0]),
      z: (a, b, z) => {
        const y = cx.inv(z);
        st.push([id(a), id(b), y[0], y[1]]);
      },
      vccs: (ao, bo, ag, bg, y) => vc.push([id(ao), id(bo), id(ag), id(bg), y[0], y[1]]),
      src: (a, b, v, ohm) => {
        st.push([id(a), id(b), 1 / ohm, 0]);
        if (!dead) {
          is.push([id(a), v[0] / ohm, v[1] / ohm]);
          is.push([id(b), -v[0] / ohm, -v[1] / ohm]);
        }
      },
    };
    for (const p of this.parts) {
      for (const k of Object.keys(PARTS[p.type].terms(p))) this.node(`${p.id}.${k}`);
      PARTS[p.type].stamp?.(ctx, p, this.s[p.id], this.dev[p.dev]);
    }
    for (const w of this.scene.wires) if (!this.broken.has(w.id)) ctx.r(this.from[w.id] || w.from, this.swapped[w.id] || w.to, RW);
    for (const [a, b, r] of this.shorts) ctx.r(a, b, r);
    if (probe) ctx.r(probe[0], probe[1], 10e6);
    if (inject) {
      is.push([id(inject[0]), inject[2], 0]);
      is.push([id(inject[1]), -inject[2], 0]);
    }
    const n = this.nodes.size;
    const A = new Float64Array(2 * n * n);
    const b = new Float64Array(2 * n);
    const add = (r, c, re, im) => {
      if (r < 0 || c < 0) return;
      A[r * 2 * n + 2 * c] += re;
      A[r * 2 * n + 2 * c + 1] += im;
    };
    for (let i = 0; i < n; i++) add(i, i, GLEAK, 0);
    for (const [i, j, g, h] of st) {
      add(i, i, g, h);
      add(j, j, g, h);
      add(i, j, -g, -h);
      add(j, i, -g, -h);
    }
    for (const [ao, bo, ag, bg, g, h] of vc) {
      add(ao, ag, g, h);
      add(ao, bg, -g, -h);
      add(bo, ag, -g, -h);
      add(bo, bg, g, h);
    }
    for (const [i, re, im] of is)
      if (i >= 0) {
        b[2 * i] += re;
        b[2 * i + 1] += im;
      }
    return solve(A, b, n);
  }

  solve() {
    this.x = this.build();
  }

  /** Ucun toprağa göre fazörü */
  V(name) {
    if (name === 'E' || !this.x) return [0, 0];
    const i = this.nodes.get(name);
    return i === undefined ? [0, 0] : [this.x[2 * i], this.x[2 * i + 1]];
  }
  /** İki uç arasındaki etkin gerilim (V) */
  U(a, b = 'E') {
    return cx.abs(cx.sub(this.V(a), this.V(b)));
  }
  /** Telin akımı (A, etkin; fazör) */
  wireI(id) {
    const w = this.scene.wires.find((x) => x.id === id);
    if (!w || this.broken.has(id)) return [0, 0];
    return cx.scale(cx.sub(this.V(this.from[id] || w.from), this.V(this.swapped[id] || w.to)), 1 / RW);
  }

  /** Multimetre: { mode: 'V'|'R', value, live } — V: volt, R: ohm (Infinity = açık devre) */
  measure(a, b, mode) {
    if (mode === 'V') {
      const x = this.build({ probe: [a, b] });
      const keep = this.x;
      this.x = x;
      const v = this.U(a, b);
      this.x = keep;
      this.solve();
      return { mode, value: v };
    }
    const live = Math.max(this.U(a), this.U(b), this.U(a, b)) > 5;
    if (live) return { mode, live: true, value: NaN };
    const keepNodes = this.nodes;
    const x = this.build({ dead: true, inject: [a, b, 1e-3] });
    const keep = this.x;
    this.x = x;
    const v = x ? this.U(a, b) : Infinity;
    this.x = keep;
    this.nodes = keepNodes;
    this.solve();
    const r = v / 1e-3;
    return { mode, value: r > 2e7 ? Infinity : r };
  }

  /** Bir zaman adımı. Durum değiştiyse true. */
  step(dt = DT) {
    this.t += dt;
    let ch = false;
    for (const p of this.parts) if (PARTS[p.type].step?.(this, p, this.s[p.id], this.dev[p.dev], dt)) ch = true;
    if (ch) this.solve();
    return ch;
  }

  /** Zamanla değişen bir şey var mı? (yoksa çizim döngüsü durur) */
  busy() {
    return this.parts.some((p) => PARTS[p.type].busy?.(this, p, this.s[p.id], this.dev[p.dev]));
  }

  /** Hemen gerçekleşen değişimleri (bobin çekmesi, sigorta atması) sonuçlandır. */
  settle(max = 30) {
    for (let i = 0; i < max; i++) if (!this.step(DT)) return;
  }

  /** sn kadar ilerlet (testler ve hızlı sarma) */
  run(sec) {
    const n = Math.round(sec / DT);
    for (let i = 0; i < n; i++) this.step(DT);
  }

  /** Kullanıcı eylemi: parça, eylem adı, değer */
  act(pid, name, value) {
    const p = this.byId[pid];
    const def = PARTS[p.type];
    def.act?.(this, p, this.s[pid], this.dev[p.dev], name, value);
    this.solve();
    this.step(DT);
  }
}
