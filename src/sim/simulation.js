// Zaman tabanlı simülasyon: derleme, adım atma, parça durumları ve sonuç raporu.
import { compile, solveNet, stateOf, termKey, I_EPS, FLOAT, faultOf, WIRE_RESISTANCE } from './solver.js';
import { tolerance } from '../parts/util.js';
import { thermalStep } from './thermal.js';
import { getPart } from '../parts/index.js';

/** Anahtarlamalı devrede anlık değil ortalama değer gösteren aletler (gerçekteki gibi) ve zaman sabiti (s) */
const AVG_METERS = new Set(['ammeter', 'voltmeter', 'multimeter', 'dcsupply']);
const AVG_TAU = 5e-4;
const SHORT_CIRCUIT_CURRENT = 20; // A (yüksek akımlı kaynak kendi sınırını verir: def.maxCurrent)
const MAX_STEPS_PER_ADVANCE = 80;
const MAX_FINE_STEPS = 4000;
// Newton bir zaman adımında yakınsamazsa adım ikiye bölünüp yeniden denenir (en çok 2^MAX_SPLIT parça).
// Yakınsamamış bir çözüm kabul edilirse ara akımlar fiziksel olmayan değerlere (MW) çıkabilir ve parçaları yakar.
const MAX_SPLIT = 6;
// Anahtarlamalı güç kaynağı entegreleri (def.nextStep) adımı bir sonraki anahtarlama anına kilitler: darbe genişliği
// adım uzunluğuna yuvarlanmaz. En kısa adım:
const MIN_EVENT_STEP = 2e-9;
const EVENT_DT0 = 1e-7; // ilk çalışma noktası / anlık görünüm için adım (bobin akımı sıçramasın)

export class Simulation {
  constructor(circuit) {
    this.h = 0.5e-3; // s — temel zaman adımı
    this.timeBudget = Infinity; // ms — bir advance() çağrısında harcanabilecek en uzun süre (arayüz 14 ms verir)
    this.slowed = false;
    this.setCircuit(circuit);
  }

  setCircuit(circuit) {
    this.circuit = circuit;
    this.states = new Map();
    this.pAvg = new Map(); // anahtarlamalı devrede parça gücünün kısa süreli ortalaması (ısınma uyarıları için)
    this.pAvgT = 0;
    this.meterAvg = new Map(); // aletlerin süzülmüş okuması (V, I)
    this.time = 0;
    this.net = null;
    this.x = null;
    this.dirty = true;
    this.result = null;
    this.driven = new Map();
  }

  /** Yapı, konum veya özellik değiştiğinde çağrılır. */
  changed() {
    this.dirty = true;
    this.needSolve = true;
  }

  /** Kondansatörleri boşaltır, programları yeniden başlatır, süreyi sıfırlar. */
  reset() {
    for (const c of this.circuit.components) {
      const def = getPart(c.type);
      if (def.onReset) def.onReset(c, this.states.get(c.id));
    }
    this.states = new Map();
    this.pAvg = new Map(); // anahtarlamalı devrede parça gücünün kısa süreli ortalaması (ısınma uyarıları için)
    this.pAvgT = 0;
    this.meterAvg = new Map(); // aletlerin süzülmüş okuması (V, I)
    this.time = 0;
    this.x = null;
    this.dirty = true;
    this.driven = new Map();
  }

  ensureNet() {
    if (!this.dirty && this.net) return this.net;
    this.net = compile(this.circuit);
    this.circuit.elev = this.net.elev;
    this.circuit.inserted = this.net.inserted;
    const ids = new Set(this.circuit.components.map((c) => c.id));
    for (const id of [...this.states.keys()]) if (!ids.has(id)) this.states.delete(id);
    if (this.x && this.x.length !== this.net.size) this.x = null;
    this.driven = new Map();
    this.dirty = false;
    return this.net;
  }

  /** Süre ilerletmeyen çözümlerin (ilk nokta, anlık görünüm) sanal adımı */
  get _dt0() {
    return this.net.switching.length ? Math.min(this.h, EVENT_DT0) : this.h;
  }

  get dynamic() {
    return this.ensureNet().dynamic;
  }

  /** Süreyi ilerletmeden mevcut durumu çözer (düzenleme sonrası anlık görünüm). */
  refresh() {
    tolerance.on = !!this.circuit.settings?.tolerances;
    const net = this.ensureNet();
    this.needSolve = false;
    return this._solve(net.dynamic ? this._dt0 : null, false);
  }

  /** Simülasyonu simDt saniye ilerletir. */
  advance(simDt) {
    const net = this.ensureNet();
    if (!net.dynamic) {
      if (!this.result || this.needSolve) this.refresh();
      const ev = thermalStep(this, simDt);
      if (ev.length) {
        this.refresh();
        this.result.events = [...(this.result.events || []), ...ev];
      }
      return this.result;
    }
    // İlk adımdan önce başlangıç çalışma noktası (programlar modüllerin beslemesini görebilsin)
    const initEvents = !this.x ? this._solve(this._dt0, false).events : [];
    const fine = net.maxFreq > 0;
    const base = fine ? Math.min(this.h, Math.max(1e-5, 1 / (40 * net.maxFreq))) : this.h;
    let steps = Math.ceil(simDt / base - 1e-9);
    let h = base;
    if (!fine && steps > MAX_STEPS_PER_ADVANCE) {
      steps = MAX_STEPS_PER_ADVANCE;
      h = Math.min(simDt / steps, simDt > 1 ? 0.25 : 5e-3);
    }
    if (fine) steps = Math.min(steps, MAX_FINE_STEPS);
    const allEvents = [...initEvents];
    const t0 = performance.now();
    if (net.switching.length) return this._advanceEvents(net, simDt, base, allEvents, t0);
    this.slowed = fine && Math.ceil(simDt / base - 1e-9) > MAX_FINE_STEPS;
    for (let k = 0; k < Math.max(1, steps); k++) {
      const r = this._step(h);
      allEvents.push(...r.events);
      if (k > 0 && performance.now() - t0 > this.timeBudget) {
        this.slowed = true;
        break;
      }
    }
    this.result.events = allEvents;
    this.result.slowed = this.slowed;
    return this.result;
  }

  /** Anahtarlamalı devre: adımlar anahtarlama anlarında biter; sığmayan süre sonraki çağrıya kalır (yavaş çekim). */
  _advanceEvents(net, simDt, base, allEvents, t0) {
    const end = this.time + simDt;
    this.slowed = false;
    // ekran karesi gibi uzun ilerlemede aletler ortalamayı gösterir; çözümlemelerin küçük adımlarında anlık değer kalır
    const avg = simDt >= 1e-3 ? this._meterStart() : null;
    for (let k = 0; end - this.time > 1e-3 * MIN_EVENT_STEP + 1e-12 * end; k++) {
      let h = Math.min(base, end - this.time);
      for (const e of net.switching) h = Math.min(h, Math.max(MIN_EVENT_STEP, e.def.nextStep(e.comp, stateOf(this.states, e.comp), this)));
      const t1 = this.time;
      const r = this._step(Math.min(h, end - this.time));
      if (avg) this._meterAdd(avg, r, this.time - t1);
      if (r.events.length) allEvents.push(...r.events);
      if (r.ok === false) {
        this.time = end;
        break;
      }
      if (this.dirty) net = this.ensureNet(); // yanan parça vb. ağı değiştirdi
      if (k > 0 && performance.now() - t0 > this.timeBudget) {
        this.slowed = end - this.time > 1e-12;
        break;
      }
    }
    if (avg) this._meterShow(avg);
    this.result.events = allEvents;
    this.result.slowed = this.slowed;
    return this.result;
  }

  _meterStart() {
    const list = this.circuit.components.filter((c) => AVG_METERS.has(c.type));
    return { T: 0, power: 0, m: list.map((c) => ({ id: c.id, V: 0, I: 0 })) };
  }

  _meterAdd(a, r, h) {
    a.T += h;
    // bobin ve kondansatör enerjiyi geri verdiğinden toplam, parçalardan değil kaynağın V·I'sından alınır
    if (r.summary) a.power += r.summary.voltage * Math.abs(r.summary.current) * h;
    for (const m of a.m) {
      const q = r.comp.get(m.id);
      m.V += (q?.V || 0) * h;
      m.I += (q?.I || 0) * h;
    }
  }

  /** Ortalamaları üstel süzgeçten geçirip son sonuca yazar */
  _meterShow(a) {
    if (!(a.T > 0)) return;
    const res = this.result;
    const w = 1 - Math.exp(-a.T / AVG_TAU);
    const filt = (id, now) => {
      const old = this.meterAvg.get(id) ?? now;
      const out = Object.fromEntries(Object.keys(now).map((k) => [k, old[k] + (now[k] - old[k]) * w]));
      this.meterAvg.set(id, out);
      return out;
    };
    for (const m of a.m) {
      const q = res.comp.get(m.id);
      if (!q) continue;
      const { V, I } = filt(m.id, { V: m.V / a.T, I: m.I / a.T });
      const out = { ...q, V, I };
      if (q.reading?.value != null && ['V', 'A'].includes(q.reading.unit)) out.reading = { ...q.reading, value: q.reading.unit === 'V' ? V : I };
      res.comp.set(m.id, out);
    }
    if (res.summary) {
      const src = this.circuit.components.find((c) => getPart(c.type).source);
      const { power } = filt('Σ', { power: a.power / a.T });
      const I = AVG_METERS.has(src?.type) ? res.comp.get(src.id).I : res.summary.current;
      const cur = Math.sign(res.summary.current || 1) * Math.abs(I);
      res.summary = { ...res.summary, power, current: cur, Req: cur ? res.summary.voltage / cur - (src.props.internalR || 0) : Infinity };
    }
  }

  /** Bir programın pine yazdığı anda (adım beklemeden) aynı ağdaki dijital entegrelere kenar bildirir. */
  notifyDigital(comp, t, level, time) {
    const net = this.ensureNet();
    const n = net.netOf(net.nodeOfKey(termKey(comp.id, t)));
    if (n === FLOAT) return;
    this.driven.set(n, level);
    const ls = net.listeners.get(n);
    if (!ls) return;
    for (const { comp: c, t: ct } of ls) {
      const def = getPart(c.type);
      def.onEdge(c, stateOf(this.states, c), ct, level, this, time);
    }
  }

  /** Bir parça terminalinin bağlı olduğu ağ (kablolarla birleşmiş düğüm). */
  netOfTerm(comp, t) {
    const net = this.ensureNet();
    return net.netOf(net.nodeOfKey(termKey(comp.id, t)));
  }

  /** Bir ağa bağlı kart pinleri: [{board, st, spec, g, ps}] */
  boardPinsOnNet(n) {
    const out = [];
    if (n === FLOAT || n == null) return out;
    for (const b of this.circuit.components) {
      const def = getPart(b.type);
      if (!def.board) continue;
      const st = this.states.get(b.id);
      def.spec.pins.forEach((p, t) => {
        if (p.kind !== 'gpio') return;
        if (this.netOfTerm(b, t) !== n) return;
        out.push({ board: b, st, spec: def.spec, g: p.gpio, ps: st?.pins?.get(p.gpio), t });
      });
    }
    return out;
  }

  /**
   * "Şu an böyle olsaydı": parça durumları geçici değiştirilmişken devreyi bir kez çözer ve terminalin toprağa göre
   * gerilimini verir. Süren çözüme, zamana ve sonuca dokunmaz.
   */
  probe(comp, t) {
    const net = this.ensureNet();
    const n = net.nodeOfKey(termKey(comp.id, t));
    if (n === FLOAT) return null;
    const sol = solveNet(net, this.states, { dt: net.dynamic ? this._dt0 : null, time: this.time, x0: this.x, sim: this });
    return sol.ok ? (n >= 0 ? sol.x[n] : 0) : null;
  }

  /** Bir düğümün dijital seviyesi: kod tarafından sürülüyorsa o seviye, değilse gerilim eşikleri. */
  nodeLevel(n, vcc) {
    if (n === FLOAT || n == null) return null;
    const w = this.net ? this.net.netOf(n) : n;
    if (this.driven.has(w)) return this.driven.get(w);
    const v = n >= 0 ? this.x?.[n] ?? 0 : 0;
    return v > 0.6 * vcc ? 1 : v < 0.3 * vcc ? 0 : null;
  }

  _step(h) {
    const comps = this.circuit.components;
    tolerance.on = !!this.circuit.settings?.tolerances;
    for (const c of comps) {
      const def = getPart(c.type);
      if (def.tick) def.tick(c, stateOf(this.states, c), this, this.time + h);
    }
    const r = this._solveStep(h, 0);
    this.time += h;
    r.time = this.time;
    const ev = thermalStep(this, h);
    if (ev.length) r.events.push(...ev);
    return r;
  }

  /** Bir zaman adımını çözer; Newton yakınsamazsa adımı ikiye bölerek yeniden dener. */
  _solveStep(h, depth) {
    const r = this._solve(h, true, depth < MAX_SPLIT);
    if (r) return r;
    const t0 = this.time;
    const a = this._solveStep(h / 2, depth + 1);
    this.time = t0 + h / 2;
    const b = this._solveStep(h / 2, depth + 1);
    this.time = t0;
    b.events = [...a.events, ...b.events];
    return b;
  }

  /** PWM fazları: farklı doluluk oranlarına göre zaman dilimleri [{m: faz ortası, w: ağırlık}]. */
  _phases() {
    const duties = new Set();
    for (const c of this.circuit.components) {
      if (!getPart(c.type).board || !c.props.running) continue;
      const st = this.states.get(c.id);
      if (!st?.pins) continue;
      for (const p of st.pins.values()) if (p.mode === 'out' && p.duty != null && p.duty > 0 && p.duty < 1) duties.add(p.duty);
    }
    if (!duties.size) return [{ m: null, w: 1 }];
    const b = [0, ...[...duties].sort((x, y) => x - y), 1];
    const out = [];
    for (let i = 0; i < b.length - 1; i++) if (b[i + 1] - b[i] > 1e-9) out.push({ m: (b[i] + b[i + 1]) / 2, w: b[i + 1] - b[i] });
    return out;
  }

  /** canSplit: yakınsamayan adımda hiçbir şeyi değiştirmeden null döner (çağıran adımı böler). */
  _solve(dt, commit, canSplit = false) {
    const net = this.ensureNet();
    const events = [];
    let x;
    let reports;
    let ok = true;
    let converged = true;
    for (let pass = 0; pass < 12; pass++) {
      const phases = this._phases();
      const parts = [];
      for (const ph of phases) {
        this.pwmPhase = ph.m;
        const sol = solveNet(net, this.states, { dt, time: commit && dt ? this.time + dt : this.time, x0: this.x, sim: this });
        if (!sol.ok) {
          ok = false;
          break;
        }
        if (sol.converged === false) {
          if (canSplit && pass === 0) {
            this.pwmPhase = null;
            return null;
          }
          converged = false;
        }
        parts.push({ x: sol.x, reports: this._reports(net, sol.x, dt), w: ph.w });
      }
      this.pwmPhase = null;
      if (!ok) break;
      if (parts.length === 1) {
        x = parts[0].x;
        reports = parts[0].reports;
      } else {
        x = new Float64Array(net.size);
        for (const p of parts) for (let i = 0; i < x.length; i++) x[i] += p.w * p.x[i];
        reports = new Map();
        for (const id of parts[0].reports.keys()) {
          reports.set(id, blend(parts.map((p) => p.reports.get(id)), parts.map((p) => p.w)));
        }
      }
      let changed = false;
      for (const e of net.compNodes.values()) {
        if (!e.def.check) continue;
        const st = stateOf(this.states, e.comp);
        if (e.def.check(e.comp, st, reports.get(e.comp.id), view(e, x, dt), { dt, commit, events })) changed = true;
      }
      if (!changed) break;
      this.x = x;
    }

    if (!ok) {
      const res = emptyResult(this.circuit, 'Devre çözülemedi (birbirine kısa devre edilmiş kaynaklar olabilir).');
      res.events = events;
      this.result = res;
      return res;
    }

    if (commit) {
      for (const e of net.compNodes.values()) {
        if (e.def.commit) e.def.commit(e.comp, stateOf(this.states, e.comp), view(e, x, dt, this), dt, reports.get(e.comp.id));
      }
    }
    this.x = x;
    const res = this._buildResult(net, { x, converged }, reports);
    res.events = events;
    this.result = res;
    return res;
  }

  _reports(net, x, dt) {
    const reports = new Map();
    for (const e of net.compNodes.values()) {
      const st = stateOf(this.states, e.comp);
      const S = view(e, x, dt, this);
      let rep;
      const f = faultOf(e);
      if (f && e.nodes.length >= 2) {
        const V = S.v(0) - S.v(e.nodes.length - 1);
        const I = f === 'short' ? snap(V / WIRE_RESISTANCE) : 0;
        reports.set(e.comp.id, { V, I, P: 0, fault: f });
        continue;
      }
      if (e.def.report) rep = e.def.report(e.comp, st, S);
      else if (e.nodes.length === 2) {
        const V = S.v(0) - S.v(1);
        const I = e.def.current ? snap(e.def.current(e.comp, st, S)) : 0;
        rep = { V, I, P: Math.abs(V * I) };
      } else rep = { V: 0, I: 0, P: 0 };
      reports.set(e.comp.id, rep);
    }
    return reports;
  }

  _buildResult(net, sol, reports) {
    const x = sol.x;
    const circuit = this.circuit;
    const res = {
      ok: true,
      converged: sol.converged !== false,
      comp: reports,
      wire: new Map(),
      warnings: [],
      compWarnings: [], // [{ id, msg }] — hangi parçadan geldiğiyle (güvenlik modu için)
      summary: null,
      time: this.time,
      dynamic: net.dynamic,
      nodeV: {
        get: (key) => {
          const n = net.nodeOfKey(key);
          return n === FLOAT ? null : n >= 0 ? x[n] : 0;
        },
        values: () => [0, ...x.subarray(0, net.nodeCount)],
      },
    };
    for (const w of net.wires) {
      const v1 = w.n1 >= 0 ? x[w.n1] : 0;
      const v2 = w.n2 >= 0 ? x[w.n2] : 0;
      res.wire.set(w.id, w.broken || w.n1 === FLOAT || w.n2 === FLOAT ? 0 : snap((v1 - v2) / 1e-3));
    }
    for (const c of circuit.components) if (!res.comp.has(c.id)) res.comp.set(c.id, { V: 0, I: 0, P: 0 });
    for (const [id, r] of res.comp) {
      const h = this.states.get(id)?.heat;
      if (h) r.heat = h;
    }

    if (!sol.converged) res.warnings.push('Çözüm tam yakınsamadı; gösterilen değerler yaklaşık olabilir.');

    // Anahtarlamalı devrede ilk 1 ms: boş giriş/çıkış kondansatörleri dolarken akan sivri akım kısa devre değildir
    const inrush = net.switching.length > 0 && this.time < 1e-3;
    // Özet: ilk güç kaynağına göre
    const src = circuit.components.find((c) => getPart(c.type).source);
    if (src) {
      const r = reports.get(src.id);
      const def = getPart(src.type);
      const V = def.source(src);
      const Iout = r.output ?? 0;
      const Req = Iout !== 0 ? V / Iout - (src.props.internalR || 0) : Infinity;
      let power = 0;
      for (const c of circuit.components) {
        const d = getPart(c.type);
        if (d.source || d.board) continue;
        power += reports.get(c.id)?.P || 0;
      }
      res.summary = { voltage: V, current: Iout, Req, power, source: src.label };
      if (!inrush && Math.abs(Iout) > (def.maxCurrent ?? SHORT_CIRCUIT_CURRENT)) {
        res.warnings.push(`Kısa devre! ${src.label} kaynağından ${Math.abs(Iout).toFixed(1)} A çekiliyor. Bir direnç veya yük ekleyin.`);
        res.shortCircuit = true;
      } else if (Iout === 0 && !net.dynamic) {
        res.warnings.push('Devreden akım geçmiyor: devre açık (anahtar açık, kopuk kablo ya da yanmış parça olabilir).');
      }
    } else if (!circuit.components.some((c) => getPart(c.type).board)) {
      res.ok = false;
      res.noSource = true;
      res.warnings.push('Devrede güç kaynağı (pil, güç kaynağı veya kart) yok.');
    }

    // Darbeli akımda anlık güç yerine ≈ 0,5 ms'lik ortalaması ısıtır
    const kAvg = net.switching.length ? 1 - Math.exp(-Math.max(0, this.time - this.pAvgT) / 5e-4) : 0;
    this.pAvgT = this.time;
    for (const e of net.compNodes.values()) {
      if (!e.def.warn || (inrush && e.def.type === 'ammeter')) continue;
      let rep = reports.get(e.comp.id);
      if (net.switching.length && rep?.P) {
        const P = (this.pAvg.get(e.comp.id) ?? 0) * (1 - kAvg) + rep.P * kAvg;
        this.pAvg.set(e.comp.id, P);
        rep = { ...rep, P };
      }
      const w = e.def.warn(e.comp, stateOf(this.states, e.comp), rep);
      if (w) {
        res.warnings.push(w);
        res.compWarnings.push({ id: e.comp.id, msg: w });
      }
    }
    return res;
  }

  /** Bir parçanın t numaralı terminalinin anlık gerilimi (kartların giriş pinleri için). */
  terminalVoltage(comp, t) {
    if (!this.x || !this.net) return 0;
    const n = this.net.nodeOfKey(termKey(comp.id, t));
    if (n === FLOAT) return null;
    return n >= 0 ? this.x[n] : 0;
  }
}

function view(e, x, dt, sim) {
  const vn = (n) => (n >= 0 ? x[n] : 0);
  return {
    dt,
    sim,
    v: (t) => vn(e.nodes[t]),
    floating: (t) => e.nodes[t] === FLOAT,
    vn,
    int: (k) => vn(e.internal[k]),
    br: (k) => x[e.branches[k]],
  };
}

/** Faz sonuçlarını ağırlıklı ortalama ile birleştirir (vmax: tepe değer, fazların en büyüğü). */
export function blend(vals, ws) {
  const v0 = vals[0];
  const n = vals.length;
  if (typeof v0 === 'number') {
    let s = 0;
    let same = true; // değişmeyen değer (ör. I2C adresi) yuvarlama hatası almasın
    for (let i = 0; i < n; i++) {
      s += (vals[i] ?? 0) * ws[i];
      if (vals[i] !== v0) same = false;
    }
    return same ? v0 : s;
  }
  if (typeof v0 === 'boolean') {
    let s = 0;
    for (let i = 0; i < n; i++) if (vals[i]) s += ws[i];
    return s >= 0.25;
  }
  if (v0 === null || v0 === undefined || typeof v0 !== 'object') return v0;
  if (Array.isArray(v0)) return v0.map((_, k) => blend(vals.map((v) => v[k]), ws));
  if (v0 instanceof Map) {
    const m = new Map();
    for (const key of v0.keys()) m.set(key, blend(vals.map((v) => v.get(key)), ws));
    return m;
  }
  // düz nesne: sayısal alanlar ara dizi kurmadan (her adımda her parça için çağrılır)
  const o = {};
  for (const key of Object.keys(v0)) {
    if (typeof v0[key] === 'number') {
      const a = v0[key];
      let s = 0;
      let same = true;
      for (let i = 0; i < n; i++) {
        const v = vals[i][key];
        s += (v ?? 0) * ws[i];
        if (v !== a) same = false;
      }
      o[key] = same ? a : s;
      if (key === 'vmax') o[key] = Math.max(...vals.map((v) => v[key]));
    } else o[key] = blend(vals.map((v) => v[key]), ws);
  }
  return o;
}

function snap(I) {
  return Math.abs(I) < I_EPS ? 0 : I;
}

function emptyResult(circuit, msg) {
  const comp = new Map();
  for (const c of circuit.components) comp.set(c.id, { V: 0, I: 0, P: 0 });
  const wire = new Map();
  for (const w of circuit.wires) wire.set(w.id, 0);
  return {
    ok: false,
    comp,
    wire,
    warnings: [msg],
    summary: null,
    nodeV: { get: () => 0, values: () => [0] },
  };
}

export { snap };
