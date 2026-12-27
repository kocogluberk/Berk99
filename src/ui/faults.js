// Arıza bulma oyunu: hazır bir devreye gizli bir arıza yerleştirir; ölçerek bulmaya çalışırsın.
import { getPart } from '../parts/index.js';
import { Simulation } from '../sim/simulation.js';
import { ICON } from './icons.js';

const CANDIDATES = ['LED + direnç', 'Transistörle motor', 'Zener regülatör', '555 yanıp sönen LED', 'Gece lambası (LDR + LM358)', 'AND kapısı', '7805 regülatör', 'RC şarj / deşarj'];

const KINDS = {
  resistor: ['open', 'short'],
  led: ['open'],
  lamp: ['open'],
  diode: ['open', 'short'],
  zener: ['open'],
  capacitor: ['short'],
  electrolytic: ['short'],
  potentiometer: ['open'],
  ldr: ['open'],
  button: ['open'],
};

/** Devrenin "parmak izi": ışık/akım veren parçaların akımları ve kaynak akımı. */
function signature(c, prep) {
  const sim = new Simulation(c);
  prep?.(sim);
  for (let k = 0; k < 40; k++) sim.advance(1 / 60);
  const out = [];
  for (const comp of c.components) {
    const r = sim.result.comp.get(comp.id);
    if (!r) continue;
    out.push(Math.round((r.I || 0) * 1e4) / 1e4, Math.round((r.V || 0) * 100) / 100);
  }
  return out.join(',');
}

function cloneRestore(c) {
  return JSON.parse(JSON.stringify(c.toJSON()));
}

/** Rastgele, devrenin davranışını gerçekten değiştiren bir arıza seçer ve uygular. */
export function injectFault(circuit, rnd = Math.random) {
  const pressAll = (sim) => {
    for (const comp of sim.circuit.components) if (comp.type === 'button') comp.props.pressed = true;
    sim.changed();
  };
  const base = signature(circuit, pressAll);
  const options = [];
  for (const comp of circuit.components) {
    for (const k of KINDS[comp.type] || []) options.push({ kind: k, id: comp.id, target: 'comp' });
    if (comp.type === 'battery') options.push({ kind: 'dead', id: comp.id, target: 'comp' });
  }
  for (const w of circuit.wires) options.push({ kind: 'broken', id: w.id, target: 'wire' });
  for (let tries = 0; tries < 40 && options.length; tries++) {
    const o = options.splice(Math.floor(rnd() * options.length), 1)[0];
    const snap = cloneRestore(circuit);
    if (o.target === 'wire') circuit.getWire(o.id).broken = true;
    else circuit.getComponent(o.id).props.fault = o.kind;
    const sig = signature(circuit, pressAll);
    for (const comp of circuit.components) if (comp.type === 'button') comp.props.pressed = false;
    if (sig !== base) return o;
    // davranışı değiştirmedi: geri al
    if (o.target === 'wire') circuit.getWire(o.id).broken = false;
    else delete circuit.getComponent(o.id).props.fault;
    void snap;
  }
  return null;
}

/**
 * Belirli bir arızayı uygular (Tamir Atölyesi → "Simülatörde dene"). spec: { type, kind }.
 * type 'wire': devrenin davranışını gerçekten değiştiren bir kabloyu kopuk yapar. Uygulanan arızayı döndürür (yoksa null).
 */
export function applyFault(circuit, spec) {
  if (spec.type === 'wire') {
    const pressAll = (sim) => {
      for (const comp of sim.circuit.components) if (comp.type === 'button') comp.props.pressed = true;
      sim.changed();
    };
    const base = signature(circuit, pressAll);
    for (const w of circuit.wires) {
      w.broken = true;
      const sig = signature(circuit, pressAll);
      for (const comp of circuit.components) if (comp.type === 'button') comp.props.pressed = false;
      if (sig !== base) return { kind: 'broken', id: w.id, target: 'wire' };
      w.broken = false;
    }
    return null;
  }
  const comp = circuit.components.find((c) => c.type === spec.type);
  if (!comp) return null;
  comp.props.fault = spec.kind;
  return { kind: spec.kind, id: comp.id, target: 'comp' };
}

export function describeFault(circuit, f) {
  if (!f) return '';
  if (f.target === 'wire') return 'kopuk bir kablo';
  const c = circuit.getComponent(f.id);
  const name = c ? `${c.label} (${getPart(c.type).name})` : 'bir parça';
  return { open: `${name} içten kopuk (açık devre)`, short: `${name} kısa devre olmuş`, dead: `${name} bitmiş` }[f.kind] || name;
}

export class FaultGame {
  constructor(root, { presets, load, toast, getSelection, onChange }) {
    this.root = root;
    this.presets = presets;
    this.load = load;
    this.toast = toast;
    this.getSelection = getSelection;
    this.onChange = onChange;
    this.state = null;
    this.best = null;
    this.render();
  }

  start() {
    const names = CANDIDATES.filter((n) => this.presets.some((p) => p.name === n));
    for (let k = 0; k < 10; k++) {
      const name = names[Math.floor(Math.random() * names.length)];
      const preset = this.presets.find((p) => p.name === name);
      const c = preset.build();
      const f = injectFault(c);
      if (!f) continue;
      this.circuit = c;
      this.state = { fault: f, name, start: performance.now(), tries: 0, solved: false };
      this.load(c);
      this.render();
      this.toast(`“${name}” devresinde gizli bir arıza var. Multimetre/ölç aracıyla bul, sonra parçayı seçip “Bu bozuk!” de.`);
      return;
    }
    this.toast('Arıza oluşturulamadı, tekrar dene.', 'bad');
  }

  guess() {
    const st = this.state;
    if (!st || st.solved) return;
    const sel = this.getSelection();
    if (!sel) return this.toast('Önce şüphelendiğin parçayı ya da kabloyu seç.', 'bad');
    st.tries++;
    const ok = sel.id === st.fault.id && (sel.kind === 'wire') === (st.fault.target === 'wire');
    if (ok) {
      st.solved = true;
      const secs = Math.round((performance.now() - st.start) / 1000);
      this.toast(`Buldun! Arıza: ${describeFault(this.circuit, st.fault)}. ${secs} sn, ${st.tries} deneme.`);
      window.dispatchEvent(new CustomEvent('devre3b:achievement', { detail: { kind: 'fault' } }));
      this.best = this.best == null ? secs : Math.min(this.best, secs);
      this.repair();
    } else {
      const hint =
        st.tries >= 3
          ? st.fault.target === 'wire'
            ? ' İpucu: arıza bir kabloda.'
            : ` İpucu: arızalı parça bir ${getPart(this.circuit.getComponent(st.fault.id).type).name.toLowerCase()}.`
          : ' Gerilimleri ölçmeye devam et.';
      this.toast(`✗ O değil.${hint}`, 'bad');
    }
    this.render();
  }

  giveUp() {
    const st = this.state;
    if (!st || st.solved) return;
    st.solved = true;
    this.toast(`Arıza şuydu: ${describeFault(this.circuit, st.fault)}.`);
    this.repair();
    this.render();
  }

  repair() {
    const f = this.state?.fault;
    if (!f || !this.circuit) return;
    if (f.target === 'wire') {
      const w = this.circuit.getWire(f.id);
      if (w) w.broken = false;
    } else {
      const c = this.circuit.getComponent(f.id);
      if (c) delete c.props.fault;
    }
    this.onChange?.();
  }

  render() {
    const st = this.state;
    this.root.innerHTML = `
      <h3>${ICON.search} Arıza bulma oyunu</h3>
      <p class="hint">Rastgele bir devrede gizli bir arıza (kopuk/kısa devre parça, kopuk kablo, bitmiş pil) oluşur. Ölçerek bul!</p>
      ${st && !st.solved ? `<p class="hint"><b>${st.name}</b> · deneme: ${st.tries}</p>` : ''}
      ${this.best != null ? `<p class="hint">En iyi süre: ${this.best} sn</p>` : ''}
      <div class="chips">
        <button type="button" class="chip fg-new">${st && !st.solved ? `${ICON.reset} Başka arıza` : `${ICON.play} Yeni arıza`}</button>
        ${st && !st.solved ? '<button type="button" class="chip fg-guess">' + ICON.target + ' Seçili parça bozuk!</button><button type="button" class="chip fg-give">Pes et</button>' : ''}
      </div>`;
    this.root.querySelector('.fg-new').onclick = () => this.start();
    this.root.querySelector('.fg-guess')?.addEventListener('click', () => this.guess());
    this.root.querySelector('.fg-give')?.addEventListener('click', () => this.giveUp());
  }
}
