// SPICE netlist dışa aktarma: devreyi LTspice / ngspice ile açılabilecek .cir metnine çevirir.
// Toprak düğümü 0'dır. Desteklenmeyen parçalar (entegreler, modüller, kartlar) yorum satırı olarak yazılır.
import { compile } from '../sim/solver.js';
import { getPart } from '../parts/index.js';
import { LED_COLORS, BJT_MODELS, NMOS_MODELS } from '../parts/semi.js';

const GROUND = -1;
const FLOAT = -2;

/** SPICE sayı biçimi (mühendislik ön ekleriyle). */
export function spiceNum(v) {
  if (!Number.isFinite(v)) return '0';
  if (v === 0) return '0';
  const a = Math.abs(v);
  const units = [
    [1e9, 'G'],
    [1e6, 'Meg'],
    [1e3, 'k'],
    [1, ''],
    [1e-3, 'm'],
    [1e-6, 'u'],
    [1e-9, 'n'],
    [1e-12, 'p'],
  ];
  for (const [m, s] of units) {
    if (a >= m * 0.9999) return `${Number((v / m).toPrecision(4))}${s}`;
  }
  return v.toExponential(3);
}

const MODELS = {
  D1N4007: '.model D1N4007 D(Is=7.6n Rs=0.034 N=1.94 BV=1000 IBV=5u Cjo=10p)',
  D1N5819: '.model D1N5819 D(Is=31.7u Rs=0.05 N=1.37 BV=40 Cjo=110p)',
  BC547: '.model BC547 NPN(Is=1.8f Bf=400 Br=35 Vaf=63 Cjc=6p Cje=13p)',
  BC557: '.model BC557 PNP(Is=2f Bf=250 Br=10 Vaf=50 Cjc=6p Cje=13p)',
};

/**
 * Devreden SPICE metni üretir.
 * @returns {string}
 */
export function toSpice(circuit, { title = 'Devre 3B', tran } = {}) {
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
  const lines = [`* ${title}`, '* Devre 3B tarafından oluşturuldu — SPICE netlist', ''];
  const models = new Set();
  const skipped = [];
  let hasAC = false;
  let maxF = 0;
  const id = (prefix, c) => {
    const lab = String(c.label).replace(/[^A-Za-z0-9_]/g, '');
    return lab.toUpperCase().startsWith(prefix) ? lab : `${prefix}${lab}`;
  };

  for (const [cid, e] of net.compNodes) {
    const c = e.comp;
    const p = c.props;
    const def = getPart(c.type);
    if (c.type === 'junction' || c.type === 'ground' || c.type === 'note' || def.breadboard) continue;
    const ns = e.nodes.map(nodeName);
    const two = () => ns[0] && ns[1];
    const fault = p.fault || (p.burned || p.blown ? 'open' : null);
    if (fault === 'open') {
      lines.push(`* ${c.label} (${def.name}) bozuk — açık devre, yazılmadı`);
      continue;
    }
    if (fault === 'short') {
      if (two()) lines.push(`${id('R', c)}_KISA ${ns[0]} ${ns[1]} 1m`);
      continue;
    }
    switch (c.type) {
      case 'resistor':
        if (two()) lines.push(`${id('R', c)} ${ns[0]} ${ns[1]} ${spiceNum(p.resistance)}`);
        break;
      case 'lamp':
      case 'motor':
        if (two()) lines.push(`${id('R', c)} ${ns[0]} ${ns[1]} ${spiceNum(p.resistance)} ; ${def.name}`);
        break;
      case 'potentiometer': {
        const R = p.resistance;
        const a = Math.max(1e-3, (R * p.position) / 100);
        const b = Math.max(1e-3, R - a);
        if (ns[0] && ns[1]) lines.push(`${id('R', c)}A ${ns[0]} ${ns[1]} ${spiceNum(a)}`);
        if (ns[1] && ns[2]) lines.push(`${id('R', c)}B ${ns[1]} ${ns[2]} ${spiceNum(b)}`);
        break;
      }
      case 'capacitor':
      case 'electrolytic':
        if (two()) lines.push(`${id('C', c)} ${ns[0]} ${ns[1]} ${spiceNum(p.capacitance * 1e-6)}`);
        break;
      case 'inductor':
        if (two()) lines.push(`${id('L', c)} ${ns[0]} ${ns[1]} ${spiceNum(p.inductance * 1e-3)} Rser=${spiceNum(p.resistance || 0)}`);
        break;
      case 'battery':
      case 'dcsupply':
        if (two()) lines.push(`${id('V', c)} ${ns[0]} ${ns[1]} DC ${spiceNum(p.voltage)}${p.internalR ? ` Rser=${spiceNum(p.internalR)}` : ''}`);
        break;
      case 'funcgen':
        if (two()) {
          maxF = Math.max(maxF, p.freq);
          hasAC = true;
          if (p.waveform === 'square') {
            const T = 1 / p.freq;
            lines.push(`${id('V', c)} ${ns[0]} ${ns[1]} PULSE(${spiceNum(p.offset - p.amplitude)} ${spiceNum(p.offset + p.amplitude)} 0 ${spiceNum(T / 1000)} ${spiceNum(T / 1000)} ${spiceNum(T / 2)} ${spiceNum(T)}) AC 1`);
          } else lines.push(`${id('V', c)} ${ns[0]} ${ns[1]} SIN(${spiceNum(p.offset)} ${spiceNum(p.amplitude)} ${spiceNum(p.freq)}) AC 1`);
        }
        break;
      case 'acsource':
        if (two()) {
          maxF = Math.max(maxF, p.freq);
          hasAC = true;
          lines.push(`${id('V', c)} ${ns[0]} ${ns[1]} SIN(0 ${spiceNum(p.vrms * Math.SQRT2)} ${spiceNum(p.freq)}) AC 1`);
        }
        break;
      case 'switch':
      case 'button': {
        const on = c.type === 'switch' ? p.closed : p.pressed;
        if (two()) lines.push(`${id('R', c)} ${ns[0]} ${ns[1]} ${on ? '10m' : '1G'} ; ${def.name} (${on ? 'kapalı' : 'açık'})`);
        break;
      }
      case 'spdt':
        if (ns[1] && ns[p.toB ? 2 : 0]) lines.push(`${id('R', c)} ${ns[1]} ${ns[p.toB ? 2 : 0]} 10m ; SPDT COM→${p.toB ? 'B' : 'A'}`);
        break;
      case 'reed':
      case 'tilt': {
        const on = c.type === 'reed' ? p.magnet : !p.tilted;
        if (two()) lines.push(`${id('R', c)} ${ns[0]} ${ns[1]} ${on ? '10m' : '1G'} ; ${def.name}`);
        break;
      }
      case 'speaker':
        if (two()) lines.push(`${id('R', c)} ${ns[0]} ${ns[1]} 8 ; hoparlör`);
        break;
      case 'supercap':
        if (two()) lines.push(`${id('C', c)} ${ns[0]} ${ns[1]} ${spiceNum(p.capacitance * 1e-6)}`);
        break;
      case 'irled':
        if (two()) lines.push(`${id('D', c)} ${ns[0]} ${ns[1]} LED_IR`);
        models.add('.model LED_IR D(Is=1e-12 N=1.8 Rs=1 BV=5)');
        break;
      case 'fuse':
        if (two()) lines.push(`${id('R', c)} ${ns[0]} ${ns[1]} 50m ; sigorta ${p.rating} A`);
        break;
      case 'ammeter':
        if (two()) lines.push(`${id('V', c)} ${ns[0]} ${ns[1]} DC 0 ; ampermetre (akım ölçümü)`);
        break;
      case 'voltmeter':
      case 'multimeter':
      case 'scope':
      case 'logic8':
      case 'logicprobe':
        lines.push(`* ${c.label}: ölçü aleti (${def.name}) — netlist'e katılmaz`);
        break;
      case 'diode': {
        const m = `D${p.model || '1N4007'}`;
        if (two()) lines.push(`${id('D', c)} ${ns[0]} ${ns[1]} ${m}`);
        models.add(MODELS[m] || (m === 'D1N4148' ? '.model D1N4148 D(Is=2.5n Rs=0.6 N=1.75 BV=100 Cjo=4p TT=6n)' : '.model D1N5408 D(Is=63n Rs=0.014 N=1.7 BV=1000 Cjo=53p)'));
        break;
      }
      case 'schottky':
        if (two()) lines.push(`${id('D', c)} ${ns[0]} ${ns[1]} D1N5819`), models.add('D1N5819');
        break;
      case 'zener': {
        const m = `DZ${String(p.vz).replace('.', 'V')}`;
        if (two()) lines.push(`${id('D', c)} ${ns[0]} ${ns[1]} ${m}`);
        models.add(`.model ${m} D(Is=1n Rs=5 BV=${p.vz} IBV=5m N=1.5)`);
        break;
      }
      case 'led': {
        const col = LED_COLORS[p.color] ? p.color : 'red';
        const m = `LED_${col.toUpperCase()}`;
        const vf = LED_COLORS[col].vf;
        // Vf ≈ n·Vt·ln(If/Is) olacak şekilde 10 mA'de seçilmiş Is
        const n = 2;
        const is = 0.01 / Math.exp(vf / (n * 0.02585));
        if (two()) lines.push(`${id('D', c)} ${ns[0]} ${ns[1]} ${m}`);
        models.add(`.model ${m} D(Is=${is.toExponential(3)} N=${n} Rs=5 BV=5)`);
        break;
      }
      case 'npn':
      case 'pnp':
        if (ns[0] && ns[1] && ns[2]) {
          const m = p.model || (c.type === 'npn' ? 'BC547' : 'BC557');
          const P = BJT_MODELS[c.type][m] || Object.values(BJT_MODELS[c.type])[0];
          lines.push(`${id('Q', c)} ${ns[0]} ${ns[1]} ${ns[2]} Q${m}`);
          models.add(`.model Q${m} ${c.type.toUpperCase()}(Is=${P.Is} Bf=${P.bf} Br=${P.br} Vaf=60)`);
        }
        break;
      case 'nmos':
        if (ns[0] && ns[1] && ns[2]) {
          // D G S B sırası
          const mm = NMOS_MODELS[p.model] ? p.model : 'IRLZ44N';
          lines.push(`${id('M', c)} ${ns[1]} ${ns[0]} ${ns[2]} ${ns[2]} M${mm}`);
          models.add(`.model M${mm} NMOS(Vto=${p.vth} Kp=${spiceNum(p.k)})`);
        }
        break;
      default: {
        skipped.push(c);
        const pins = e.nodes
          .map((n, t) => [circuit.terminalName(c, t), nodeName(n)])
          .filter(([, nn]) => nn)
          .map(([nm, nn]) => `${nm}=${nn}`)
          .join(' ');
        lines.push(`* ${c.label}: ${def.name} — SPICE modeli yok. Bağlantılar: ${pins || '(yok)'}`);
      }
    }
  }

  if (models.size) {
    lines.push('', '* Modeller');
    for (const m of models) lines.push(MODELS[m] || m);
  }
  lines.push('', '* Analiz');
  lines.push('.op');
  const tstop = tran ?? (maxF ? 5 / maxF : 0.01);
  lines.push(`.tran ${spiceNum(tstop / 1000)} ${spiceNum(tstop)}`);
  if (hasAC) lines.push('* .ac dec 20 1 100k   ; frekans taraması için yorumu kaldır');
  lines.push('.end', '');
  return lines.join('\n');
}
