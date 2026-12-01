// Rehberli kurulum: hazır bir projeyi adım adım kendin kur. Sıradaki parça sahnede yarı saydam "hayalet"
// olarak görünür; kablo adımlarında bağlanacak iki uç yanıp söner. Kontrol elektrikseldir (aynı ağ).
import { Circuit } from '../circuit.js';
import { Simulation } from '../sim/simulation.js';
import { getPart } from '../parts/index.js';
import { componentValueText } from '../format.js';

const BASE_TYPES = new Set(['breadboard', 'battery', 'dcsupply', 'acsource', 'funcgen', 'solar']);
const isBase = (c) => BASE_TYPES.has(c.type) || !!getPart(c.type).board;
const SKIP = new Set(['note', 'junction']);
/** Uçları yer değiştirse de aynı işi yapan iki uçlu parçalar (dönüş 0 ≡ 2, 1 ≡ 3) */
const SYMMETRIC = new Set(['resistor', 'capacitor', 'switch', 'lamp', 'ldr', 'ntc', 'inductor', 'fuse', 'motor', 'button', 'reed', 'tilt']);

/** Neden bu adım? (parça türüne göre kısa açıklama) */
const WHY = {
  resistor: 'Direnç akımı sınırlar; LED ya da pin zarar görmesin diye seri bağlanır.',
  led: 'LED’in uzun bacağı (anot, +) yüksek gerilim tarafına, kesik kenarı (katot, −) toprağa bakmalı.',
  button: 'Buton basılıyken iki ucunu birleştirir; breadboard’un ortadaki boşluğunun üstüne oturur.',
  switch: 'Anahtar devreyi açıp kapatır.',
  potentiometer: 'Uçlar besleme ve toprağa, orta uç (sürgü) ölçülecek noktaya gider: ayarlı gerilim bölücü.',
  capacitor: 'Kondansatör yükü depolar; gerilim değişimlerini yumuşatır.',
  electrolytic: 'Elektrolitik kutupludur: + bacağı yüksek gerilim tarafına!',
  ne555: 'Entegrenin çentiği sola bakmalı; breadboard ortasındaki kanalın iki yanına oturur.',
  lm358: 'Entegre ortadaki kanalın üstüne oturur; her bacak ayrı bir sütuna düşer.',
  npn: 'Transistörün C-B-E bacak sırası önemlidir: düz yüzü sana bakarken soldan C, B, E.',
  diode: 'Diyotun çizgili ucu katottur: akım anottan katoda akar.',
  buzzer: 'Buzzer’ın + ucu sinyal pinine, − ucu toprağa.',
};

function holeName(target, comp, t) {
  // hedef devrede bu uç bir breadboard deliğine oturuyorsa delik adı
  const p = target.terminalPos(comp, t);
  for (const bb of target.components.filter((k) => k.type === 'breadboard')) {
    const terms = target.terminalsOf(bb);
    for (let i = 0; i < terms.length; i++) {
      const q = target.terminalPos(bb, i);
      if (Math.abs(q.x - p.x) < 1e-3 && Math.abs(q.z - p.z) < 1e-3) return terms[i].name;
    }
  }
  return null;
}

export class Guide {
  /**
   * opts: { view, loadCircuit(c), getCtx() → {circuit, sim}, render(state|null), toast(msg, kind), record() }
   */
  constructor(opts) {
    this.opts = opts;
    this.active = false;
  }

  start(name, build) {
    const target = build();
    const tsim = new Simulation(target);
    tsim.ensureNet(); // breadboard yükseklikleri (elev) hesaplansın
    this.target = target;
    this.name = name;
    const base = target.components.filter(isBase);
    const start = Circuit.fromJSON({ components: base.map((c) => ({ ...c, props: structuredClone(c.props) })), wires: [] });
    this.map = new Map(base.map((c) => [c.id, c.id]));
    this.steps = [];
    for (const c of target.components) if (!isBase(c) && !SKIP.has(c.type)) this.steps.push({ kind: 'part', comp: c });
    for (const w of target.wires) this.steps.push({ kind: 'wire', wire: w });
    this.i = 0;
    this.active = true;
    this.warned = null;
    this.helped = false;
    this.loading = true;
    try {
      this.opts.loadCircuit(start);
    } finally {
      this.loading = false;
    }
    this.show();
  }

  stop() {
    this.active = false;
    this.opts.view.setGuide(null);
    this.opts.render(null);
  }

  get step() {
    return this.steps?.[this.i] || null;
  }

  /** Hedef parçanın kullanıcı devresindeki karşılığı */
  userOf(targetId) {
    const id = this.map.get(targetId);
    return id ? this.opts.getCtx().circuit.getComponent(id) : null;
  }

  stepText(s) {
    const t = this.target;
    if (s.kind === 'part') {
      const c = s.comp;
      const def = getPart(c.type);
      const val = componentValueText(c);
      const n = t.terminalsOf(c).length;
      const holes = [...Array(n).keys()].map((k) => holeName(t, c, k)).filter(Boolean);
      const where = holes.length ? `bacakları **${holes.join(' – ')}** deliklerine gelecek şekilde` : 'işaretli yere';
      return { title: `${def.name}${val ? ` (${val})` : ''} yerleştir`, text: `Parçalar sekmesinden **${def.name}** ekle ve ${where} sürükle (gerekirse **R** ile döndür). Mavi hayalet hedef konumu gösteriyor.`, why: WHY[c.type] || def.desc || '' };
    }
    const w = s.wire;
    const name = (ref) => {
      const comp = t.getComponent(ref.id);
      const h = comp.type === 'breadboard' ? t.terminalsOf(comp)[ref.t] : null;
      if (h) return `breadboard ${h.name}`;
      const u = this.userOf(ref.id);
      return `${u?.label || comp.label} ${t.terminalName(comp, ref.t)}`;
    };
    return { title: 'Kablo çek', text: `**Kablo** modunda (2) **${name(w.a)}** ile **${name(w.b)}** arasına kablo çek. Sarı noktalar uçları gösteriyor.`, why: 'Kablolar aynı gerilimde olması gereken noktaları birleştirir.' };
  }

  /** Bu adım tamamlandı mı? */
  isDone(s, ctx) {
    if (s.kind === 'part') {
      const tc = s.comp;
      const used = new Set(this.map.values());
      const cand = ctx.circuit.components.find((c) => {
        if (c.type !== tc.type || used.has(c.id)) return false;
        const d = Math.hypot(c.pos.x - tc.pos.x, c.pos.z - tc.pos.z);
        if (d > 0.25) return false; // delik aralığının (0,5) yarısından az: komşu deliğe takılan eşleşmesin
        return c.rot === tc.rot || (SYMMETRIC.has(c.type) && c.rot % 2 === tc.rot % 2);
      });
      if (cand) {
        // değerini hedefle eşitle (ör. direnç değeri); kod varsa koru
        for (const [k, v] of Object.entries(tc.props)) if (k !== 'code' || !cand.props.code) cand.props[k] = structuredClone(v);
        this.map.set(tc.id, cand.id);
        return true;
      }
      // yanlış yönde mi takılmış?
      const near = ctx.circuit.components.find((c) => c.type === tc.type && !used.has(c.id) && Math.hypot(c.pos.x - tc.pos.x, c.pos.z - tc.pos.z) <= 0.25);
      if (near && this.warned !== `${this.i}rot`) {
        this.warned = `${this.i}rot`;
        this.opts.toast('Yeri doğru ama yönü ters: parçayı seçip R ile döndür.', 'bad');
      }
      return false;
    }
    const w = s.wire;
    const a = this.userOf(w.a.id);
    const b = this.userOf(w.b.id);
    if (!a || !b || !ctx.sim.net) return false;
    const n1 = ctx.sim.netOfTerm(a, w.a.t);
    const n2 = ctx.sim.netOfTerm(b, w.b.t);
    return n1 != null && n1 >= -1 && n1 === n2;
  }

  /** Devre değiştikçe çağrılır: tamamlanan adımları geçer */
  check() {
    if (!this.active) return;
    const ctx = this.opts.getCtx();
    ctx.sim.ensureNet();
    let advanced = false;
    while (this.step && this.isDone(this.step, ctx)) {
      this.i++;
      advanced = true;
      ctx.sim.ensureNet();
    }
    if (advanced) {
      this.opts.changed?.();
      if (!this.step) {
        this.opts.toast('🎉 Tebrikler! Devreyi baştan sona kendin kurdun.', 'ok');
        this.opts.onDone?.(this.name, this.helped);
      }
      this.show();
    }
  }

  /** "Göster": sıradaki adımı program yapar */
  doStep() {
    const s = this.step;
    if (!s) return;
    const { circuit } = this.opts.getCtx();
    this.opts.record?.();
    if (s.kind === 'part') {
      const tc = s.comp;
      const c = circuit.addComponent(tc.type, structuredClone(tc.props), { ...tc.pos }, tc.rot);
      this.map.set(tc.id, c.id);
    } else {
      const a = this.userOf(s.wire.a.id);
      const b = this.userOf(s.wire.b.id);
      if (a && b) circuit.addWire({ id: a.id, t: s.wire.a.t }, { id: b.id, t: s.wire.b.t }, s.wire.color);
    }
    this.helped = true; // "göster" kullanıldı: rozet için tamamen kendi başına sayılmaz
    this.i++;
    this.opts.changed?.(true);
    this.show();
  }

  show() {
    const s = this.step;
    if (!s) {
      this.opts.view.setGuide(null);
      this.opts.render({ name: this.name, i: this.steps.length, n: this.steps.length, done: true });
      return;
    }
    const { circuit } = this.opts.getCtx();
    if (s.kind === 'part') this.opts.view.setGuide({ part: s.comp, y: this.target.elev?.get(s.comp.id) || 0 });
    else {
      const pts = [s.wire.a, s.wire.b].map((ref) => {
        const u = this.userOf(ref.id);
        const comp = u || this.target.getComponent(ref.id);
        const circ = u ? circuit : this.target;
        const p = circ.terminalPos(comp, ref.t);
        return { x: p.x, y: circ.terminalY(comp, ref.t), z: p.z };
      });
      this.opts.view.setGuide({ points: pts });
    }
    this.opts.render({ name: this.name, i: this.i, n: this.steps.length, ...this.stepText(s) });
  }
}
