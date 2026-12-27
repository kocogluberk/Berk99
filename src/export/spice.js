// SPICE netlist dışa aktarma (ngspice ve LTspice ile açılır). Toprak düğümü 0'dır.
// Modeller simülatörün kendi denklemleriyle aynı değerlerden üretilir; böylece iki programın sonucu karşılaştırılabilir.
// Entegreler davranışsal alt devre (.subckt) olarak yazılır. Modeli olmayan parçalar yorum satırı olur (bkz. unsupported).
import { compile } from '../sim/solver.js';
import { getPart } from '../parts/index.js';
import { LED_COLORS, NMOS_MODELS, bjtModel, DIODE_MODELS } from '../parts/semi.js';
import { MM_SHUNT_MA, MM_SHUNT_10A, scopeRin } from '../parts/instruments.js';
import { GBW, BJT_HF, MOS_C } from '../analysis/ac.js';
import { smpsSub } from './spice-smps.js';

const GROUND = -1;
const FLOAT = -2;
const VT = 0.02585; // simülatörün ısıl gerilimi (300 K)

/** SPICE sayı biçimi (mühendislik ön ekleriyle). */
export function spiceNum(v, digits = 6) {
  if (!Number.isFinite(v) || v === 0) return '0';
  const a = Math.abs(v);
  for (const [m, s] of [[1e9, 'G'], [1e6, 'Meg'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'u'], [1e-9, 'n'], [1e-12, 'p']])
    if (a >= m * 0.9999) return `${Number((v / m).toPrecision(digits))}${s}`;
  return v.toExponential(4);
}
const num = spiceNum;
const ascii = (s) =>
  String(s).replace(/[ıİğĞüÜşŞöÖçÇ]/g, (c) => ({ ı: 'i', İ: 'I', ğ: 'g', Ğ: 'G', ü: 'u', Ü: 'U', ş: 's', Ş: 'S', ö: 'o', Ö: 'O', ç: 'c', Ç: 'C' })[c]);

const INSTRUMENT = new Set(['logic8', 'logicprobe']);
const CAPS = new Set(['capacitor', 'electrolytic', 'filmcap', 'tantalum', 'supercap', 'x2cap']);
const R_GEN = { funcgen: 50, acsource: 0.2 }; // Ω — kaynak iç direnci (simülatördeki gibi)
const OPEN = '1e15'; // açık anahtar
const POTS = new Set(['potentiometer', 'trimpot', 'slidepot']);

const diodeCard = (name, p) => `.model ${name} D(Is=${p.Is.toExponential(5)} N=${(p.nVt / VT).toFixed(4)})`;

/** Op-amp / karşılaştırıcı alt devresi: tanh doyumlu, tek kutuplu (GBW) model */
function ampSub(type, a) {
  const name = `X_${type.toUpperCase()}`;
  const hi = `V(vp)-${a.hiDrop}`;
  const lo = `V(vn)+${a.loDrop}`;
  const minSpan = a.kind === 'oc' ? 1 : 0.1;
  const span = `max(${hi}-(${lo}),${minSpan})`;
  const L = [`.subckt ${name} inp inn vp vn out${a.emit != null ? ' em' : ''}`];
  if (a.inR) L.push(`Rip inp vn ${num(a.inR)}`, `Rin inn vn ${num(a.inR)}`);
  else L.push('Rip inp vn 1T', 'Rin inn vn 1T');
  L.push(`Bd d 0 V=${a.aol}*V(inp,inn)/${span}`);
  if (a.kind === 'oc') {
    const e = a.emit != null ? 'em' : 'vn';
    L.push('Rd d 0 1Meg', `Bo out ${e} I=V(out,${e})*(0.5*(1-tanh(max(min(V(d),20),-20)))/${a.rsat ?? 30}+1e-8)`);
    if (a.iq) L.push(`Iq vp vn ${num(a.iq)}`);
  } else {
    const fp = GBW[type] ? GBW[type] / (a.aol / 2) : 0;
    if (fp) L.push('Rf d f 1k', `Cf f 0 ${(1 / (2 * Math.PI * 1000 * fp)).toExponential(5)}`);
    else L.push('Rf d f 1k');
    L.push(`Bt t 0 V=${lo}+${span}*0.5*(1+tanh(max(min(V(f),20),-20)))`, 'Vs t s 0', `Ro s out ${num(a.rout)}`);
    // çıkış akımı besleme uçlarından alınır (akım dengesi)
    L.push('Bp vp 0 I=max(I(Vs),0)', 'Bn 0 vn I=max(-I(Vs),0)');
    if (a.iq) L.push(`Iq vp vn ${num(a.iq)}`);
    if (a.rq) L.push(`Rq vp vn ${num(a.rq)}`);
  }
  L.push(`.ends ${name}`);
  return L.join('\n');
}

// Alt devrelerde toprak ucu "com" adını taşır: ngspice "gnd" adını alt devre içinde bile 0 düğümü sayar.
const regSub = (type, r) =>
  [
    `.subckt X_${type.toUpperCase()} in com out`,
    `Bt t com V=max(0,min(${r.vnom},V(in,com)-${r.drop}))`,
    'Vs t s 0',
    'Ro s out 0.05',
    'Bi in com I=max(I(Vs),0)',
    'Bg com 0 I=0',
    `Bq in com I=${r.iq}*tanh(max(V(in,com),0)/0.5)`,
    `.ends X_${type.toUpperCase()}`,
  ].filter((l) => !l.startsWith('Bg')).join('\n');

const LM317_SUB = `.subckt X_LM317 adj out in
Bt t 0 V=max(min(V(adj)+1.25,V(in)-1.6),0)
Vs t s 0
Ro s out 0.05
Bi in 0 I=max(I(Vs),0)
Ba in adj I=5e-5*tanh(max(V(in,out),0)/0.3)
.ends X_LM317`;

const NE555_SUB = `.subckt X_NE555 com trig out rst ctl thr dis vcc
R1 vcc ctl 5k
R2 ctl m 5k
R3 m com 5k
Rq vcc com 1.5k
Rt trig com 1G
Rh thr com 1G
Rr rst vcc 1G
Bq x 0 V=(V(rst,com)<0.7) ? 0 : ((V(trig,com)<V(m,com)) ? 1 : ((V(thr,com)>V(ctl,com)) ? 0 : ((V(q)>0.5) ? 1 : 0)))
Rx x q 1k
Cx q 0 100p
Bh vcc out I=V(vcc,out)*(V(q)>0.5 ? 0.125 : 1e-9)
Bl out com I=V(out,com)*(V(q)>0.5 ? 1e-9 : 0.125)
Bd dis com I=V(dis,com)*(V(q)>0.5 ? 1e-9 : 0.125)
.ends X_NE555`;

/**
 * Netlist ve eşleme bilgisi.
 * @param o { title, tran, step, analysis: 'tran'|'op'|'ac'|string[], ac: {source, f1, f2} }
 * @returns {{ text, unsupported: comp[], nodeOf: (id, t) => string|null, refs: Map<string, string> }}
 */
export function spiceNetlist(circuit, { title = 'Arcyra', tran, step, analysis = null, ac = null, shunt = false } = {}) {
  const net = compile(circuit);
  const names = new Map();
  let k = 1;
  const nodeName = (n) => {
    if (n === GROUND) return '0';
    if (n === FLOAT || n == null) return null;
    const r = net.netOf(n);
    if (r === GROUND) return '0';
    if (!names.has(r)) names.set(r, `N${String(k++).padStart(3, '0')}`);
    return names.get(r);
  };
  const lines = [`* ${ascii(title).replace(/[\r\n]+/g, ' ')}`, '* Arcyra tarafindan olusturuldu - SPICE netlist (ngspice / LTspice)', ''];
  const models = new Map();
  const unsupported = [];
  const refs = new Map();
  const used = new Set();
  let maxF = 0;
  let hasAC = false;
  const id = (prefix, c) => {
    const lab = ascii(c.label).replace(/[^A-Za-z0-9_]/g, '') || c.id;
    let out = lab.toUpperCase().startsWith(prefix) ? lab : `${prefix}${lab}`;
    for (let i = 2; used.has(out.toUpperCase()) && refs.get(c.id) !== out; i++) out = `${prefix}${lab}_${i}`;
    used.add(out.toUpperCase());
    refs.set(c.id, out);
    return out;
  };
  let nc = 0;

  for (const [, e] of net.compNodes) {
    const c = e.comp;
    const p = c.props;
    const def = getPart(c.type);
    if (c.type === 'junction' || c.type === 'ground' || c.type === 'note' || def.breadboard) continue;
    const ns = e.nodes.map(nodeName);
    const two = ns[0] && ns[1];
    const nn = (t) => ns[t] || `NC${++nc}`;
    const put = (prefix, rest, a = 0, b = 1) => ns[a] && ns[b] && lines.push(`${id(prefix, c)} ${ns[a]} ${ns[b]} ${rest}`);
    const fault = p.fault || (p.burned || p.blown ? 'open' : null);
    if (fault === 'open') {
      lines.push(`* ${ascii(c.label)} (${ascii(def.name)}) bozuk - acik devre, yazilmadi`);
      continue;
    }
    if (fault === 'short') {
      if (two) lines.push(`${id('R', c)}_KISA ${ns[0]} ${ns[1]} 1m`);
      continue;
    }
    // iki düğüm arasında seri iç dirençli kaynak
    const source = (val, r) => {
      if (!two) return;
      const nm = id('V', c);
      lines.push(`${nm} ${nm}_i ${ns[1]} ${val}`, `R${nm} ${nm}_i ${ns[0]} ${num(Math.max(r || 0, 1e-4))}`);
    };
    const acTag = ac ? (ac.source === c.id ? ' AC 1' : '') : ' AC 1';
    if (def.amp) {
      const a = def.amp;
      models.set(c.type, ampSub(c.type, a));
      a.amps.forEach(([o, m, q], i) => {
        if (!ns[o] || [o, m, q].every((t) => net.nodeUse.get(e.nodes[t]) <= 1)) return;
        lines.push(`X${id('U', c)}${a.amps.length > 1 ? 'ABCD'[i] : ''} ${nn(q)} ${nn(m)} ${nn(a.vcc)} ${nn(a.gnd)} ${ns[o]}${a.emit != null ? ` ${nn(a.emit)}` : ''} X_${c.type.toUpperCase()}`);
      });
      continue;
    }
    if (def.reg) {
      models.set(c.type, regSub(c.type, def.reg));
      lines.push(`X${id('U', c)} ${def.reg.pins.map(nn).join(' ')} X_${c.type.toUpperCase()}`);
      continue;
    }
    const smps = smpsSub(c, (t) => net.nodeUse.get(e.nodes[t]) > 1, (a, b) => !!ns[a] && ns[a] === ns[b]);
    if (smps) {
      models.set(smps.name, smps.text);
      lines.push(`X${id('U', c)} ${ns.map((_, t) => nn(t)).join(' ')} ${smps.name}`);
      continue;
    }
    if (CAPS.has(c.type)) {
      put('C', num(p.capacitance * 1e-6));
      continue;
    }
    if (POTS.has(c.type)) {
      const a = Math.max(0.5, (p.resistance * p.position) / 100);
      const b = Math.max(0.5, p.resistance * (1 - p.position / 100));
      const nm = id('R', c);
      if (ns[0] && ns[1]) lines.push(`${nm}A ${ns[0]} ${ns[1]} ${num(a)}`);
      if (ns[1] && ns[2]) lines.push(`${nm}B ${ns[1]} ${ns[2]} ${num(b)}`);
      continue;
    }
    switch (c.type) {
      case 'resistor':
      case 'shunt':
      case 'lamp':
      case 'motor':
        put('R', num(p.resistance));
        break;
      case 'inductor':
        if (two) {
          const nm = id('L', c);
          lines.push(`${nm} ${nm}_i ${ns[1]} ${num(p.inductance * 1e-3)}`, `R${nm} ${ns[0]} ${nm}_i ${num(Math.max(p.resistance || 0, 1e-3))}`);
        }
        break;
      case 'battery':
      case 'dcsupply':
        source(`DC ${num(p.voltage)}${ac?.source === c.id ? ' AC 1' : ''}`, p.internalR);
        break;
      case 'funcgen':
      case 'acsource': {
        const off = p.offset || 0;
        const amp = c.type === 'acsource' ? p.vrms * Math.SQRT2 : p.amplitude;
        maxF = Math.max(maxF, p.freq);
        hasAC = true;
        const T = 1 / p.freq;
        const lo = num(off - amp);
        const hi = num(off + amp);
        const w = p.waveform || 'sine';
        const gen = (val) => source(val, R_GEN[c.type]);
        if (w === 'square' || w === 'pulse') {
          const d = (p.duty ?? 50) / 100;
          gen(`DC ${num(off)}${acTag} PULSE(${lo} ${hi} 0 ${num(T / 1000)} ${num(T / 1000)} ${num(T * d)} ${num(T)})`);
        } else if (w === 'triangle') gen(`DC ${num(off)}${acTag} PULSE(${lo} ${hi} 0 ${num(T / 2)} ${num(T / 2)} ${num(T * 1e-6)} ${num(T)})`);
        else if (w === 'saw' || w === 'sawtooth') gen(`DC ${num(off)}${acTag} PULSE(${lo} ${hi} 0 ${num(T * 0.999)} ${num(T * 0.001)} 0 ${num(T)})`);
        else gen(`DC ${num(off)}${acTag} SIN(${num(off)} ${num(amp)} ${num(p.freq)})`);
        break;
      }
      case 'switch':
      case 'button':
      case 'reed':
      case 'tilt': {
        const on = { switch: p.closed, button: p.pressed, reed: p.magnet, tilt: !p.tilted }[c.type];
        put('R', on ? '10m' : OPEN);
        break;
      }
      case 'spdt':
        put('R', '10m', 1, p.toB ? 2 : 0);
        break;
      case 'speaker':
        put('R', '8');
        break;
      case 'fuse':
        put('R', '50m');
        break;
      case 'ammeter':
        put('V', 'DC 0');
        break;
      case 'diode':
      case 'schottky':
      case 'led':
      case 'zener': {
        const m = c.type === 'diode' ? `D${p.model || '1N4007'}` : c.type === 'schottky' ? 'D1N5819' : c.type === 'led' ? `LED_${(LED_COLORS[p.color] ? p.color : 'red').toUpperCase()}` : `DZ${String(p.vz).replace('.', 'V')}`;
        const q = def.diode(c);
        if (!two) break;
        const nm = id('D', c);
        lines.push(`${nm} ${ns[0]} ${ns[1]} ${m}`);
        models.set(m, diodeCard(m, q));
        // zener kırılması: ayrı ters diyot + referans (simülatördeki üstel kırılma)
        if (q.bv) {
          lines.push(`${nm}Z ${ns[1]} ${nm}_z ${m}_Z`, `V${nm}Z ${nm}_z ${ns[0]} DC ${num(q.bv)}`);
          models.set(`${m}_Z`, `.model ${m}_Z D(Is=${q.Isb.toExponential(5)} N=${(q.nb / VT).toFixed(4)})`);
        }
        break;
      }
      case 'bridge': {
        if (ns.some((n) => !n)) break;
        models.set('DBRIDGE', diodeCard('DBRIDGE', def.diode(c)));
        const nm = id('D', c);
        [[1, 0], [2, 0], [3, 1], [3, 2]].forEach(([a, b], i) => lines.push(`${nm}_${i + 1} ${ns[a]} ${ns[b]} DBRIDGE`));
        break;
      }
      case 'npn':
      case 'pnp': {
        const P = bjtModel(c);
        const m = `Q${p.model}`;
        const hf = BJT_HF[p.model];
        lines.push(`${id('Q', c)} ${nn(0)} ${nn(1)} ${nn(2)} ${m}`);
        models.set(m, `.model ${m} ${c.type.toUpperCase()}(Is=${P.Is} Bf=${P.bf} Br=${P.br}${hf ? ` Cjc=${hf[1]} Mjc=0 Tf=${(1 / (2 * Math.PI * hf[0])).toExponential(4)}` : ''})`);
        break;
      }
      case 'nmos':
      case 'pmos': {
        const n = c.type === 'nmos';
        const mm = n ? (NMOS_MODELS[p.model] ? p.model : 'IRLZ44N') : 'IRF9540';
        const m = `M${mm}_${num(p.vth).replace('.', 'V')}`;
        const nm = id('M', c);
        lines.push(`${nm} ${nn(1)} ${nn(0)} ${nn(2)} ${ns[2] || `NC${nc}`} ${m}`); // D G S B
        models.set(m, `.model ${m} ${n ? 'NMOS' : 'PMOS'}(Level=1 Vto=${n ? p.vth : -p.vth} Kp=${num(p.k)} Lambda=0.01)`);
        if (ns[1] && ns[2]) {
          lines.push(`D${nm}_B ${n ? `${ns[2]} ${ns[1]}` : `${ns[1]} ${ns[2]}`} DBODY${n ? 'N' : 'P'}`);
          const [ci, co, cr] = MOS_C[mm] || MOS_C.pmos;
          if (ns[0]) lines.push(`C${nm}_gd ${ns[0]} ${ns[1]} ${num(cr)}`, `C${nm}_gs ${ns[0]} ${ns[2]} ${num(ci - cr)}`);
          lines.push(`C${nm}_ds ${ns[1]} ${ns[2]} ${num(co - cr)}`);
          models.set(`DBODY${n ? 'N' : 'P'}`, diodeCard(`DBODY${n ? 'N' : 'P'}`, n ? DIODE_MODELS['1N4007'].p : { Is: 0.1 / Math.exp(0.8 / (1.9 * VT)), nVt: 1.9 * VT }));
        }
        break;
      }
      case 'tip120': {
        if (ns.some((n) => !n)) break;
        const nm = id('Q', c);
        lines.push(`D${nm} ${ns[0]} ${nm}_e DDARL`, `V${nm} ${nm}_e ${ns[2]} DC 0`);
        lines.push(`B${nm} ${ns[1]} ${ns[2]} I=max(I(V${nm}),0)*${p.beta}*0.5*(1+tanh(max((V(${ns[1]})-V(${ns[2]})-0.75)/0.12,-20)))`);
        models.set('DDARL', diodeCard('DDARL', def.diode(c)));
        break;
      }
      case 'transformer': {
        if (ns.some((n) => !n)) break;
        const nm = id('T', c);
        const r = p.ratio;
        lines.push(
          `R${nm}1 ${ns[0]} ${nm}_p 0.5`,
          `L${nm} ${nm}_p ${ns[1]} 2`,
          `E${nm} ${nm}_a ${ns[3]} ${nm}_p ${ns[1]} ${r}`,
          `V${nm} ${nm}_a ${nm}_s DC 0`,
          `F${nm} ${nm}_p ${ns[1]} V${nm} ${r}`,
          `R${nm}2 ${nm}_s ${ns[2]} 0.2`,
          `R${nm}3 ${ns[3]} ${ns[1]} 100Meg`,
        );
        break;
      }
      case 'lm317':
        models.set('lm317', LM317_SUB);
        lines.push(`X${id('U', c)} ${nn(0)} ${nn(1)} ${nn(2)} X_LM317`);
        break;
      case 'ne555':
        models.set('ne555', NE555_SUB);
        lines.push(`X${id('U', c)} ${ns.map((_, t) => nn(t)).join(' ')} X_NE555`);
        break;
      // ölçü aletlerinin iç direnci devreyi yükler; simülatördeki değerlerle yazılır
      case 'voltmeter':
        put('R', '10Meg');
        break;
      case 'scope': {
        const g = ns[2];
        const nm = id('R', c);
        if (g) [0, 1].forEach((t) => ns[t] && ns[t] !== g && lines.push(`${nm}_CH${t + 1} ${ns[t]} ${g} ${num(scopeRin(p[`probe${t + 1}`]))}`));
        break;
      }
      case 'multimeter': {
        const nm = id('R', c);
        const ohm = /^(ohm|cont)$/.test(p.mode);
        if (ns[1] && ns[2]) lines.push(`${nm}_10A ${ns[2]} ${ns[1]} ${num(MM_SHUNT_10A)}`);
        if (two) lines.push(`${nm} ${ns[0]} ${ns[1]} ${p.mode === 'a' ? num(MM_SHUNT_MA) : ohm ? '100Meg' : '10Meg'}`);
        if (two && ohm) lines.push(`I${nm} ${ns[1]} ${ns[0]} DC 1m`);
        break;
      }
      default: {
        if (INSTRUMENT.has(c.type)) {
          lines.push(`* ${ascii(c.label)}: olcu aleti (${ascii(def.name)}) - netlist'e katilmaz`);
          break;
        }
        if (ns.some((n, t) => n && net.nodeUse.get(e.nodes[t]) > 1)) unsupported.push(c);
        const pins = e.nodes
          .map((n, t) => [circuit.terminalName(c, t), nodeName(n)])
          .filter(([, q]) => q)
          .map(([nm, q]) => `${ascii(nm)}=${q}`)
          .join(' ');
        lines.push(`* ${ascii(c.label)}: ${ascii(def.name)} - SPICE modeli yok. Baglantilar: ${pins || '(yok)'}`);
      }
    }
  }

  if (models.size) lines.push('', '* Modeller (Arcyra simulatorunun degerleri)', ...models.values());
  lines.push('', '* Analiz', `.options temp=26.85 tnom=26.85${shunt ? ' rshunt=1e11' : ''}`);
  const tstop = tran ?? (maxF ? 5 / maxF : 0.01);
  const kinds = [].concat(analysis ?? ['op', 'tran']);
  if (kinds.includes('op')) lines.push('.op');
  if (kinds.includes('tran')) lines.push(`.tran ${num(step ?? tstop / 1000)} ${num(tstop)} 0 ${num(step ?? tstop / 1000)}${analysis ? ' uic' : ''}`);
  if (kinds.includes('ac')) lines.push(`.ac dec 20 ${num(ac?.f1 ?? 1)} ${num(ac?.f2 ?? 1e6)}`);
  else if (hasAC) lines.push('* .ac dec 20 1 100k');
  lines.push('.end', '');
  return { text: lines.join('\n'), unsupported, refs, nodeOf: (cid, t) => nodeName(net.compNodes.get(cid)?.nodes[t]) };
}

/** Devreden SPICE metni üretir. */
export const toSpice = (circuit, o) => spiceNetlist(circuit, o).text;
