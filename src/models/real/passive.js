// Gerçek ölçülü modeller: dirençler, kondansatörler, diyotlar, LED'ler, transistörler, regülatörler ve DIP entegreler.
// Ölçüler üretici datasheet'lerinden (mm); terminal konumları parça tanımlarından alınır.
import * as THREE from 'three';
import { mm, M, pbr, at, rbox, cylY, cylX, latheX, lathe, axialLeads, printText, decal, do35, do41, radialLeads, electrolyticCan, capSize, ceramicDisc, mlccRadial, filmBox, ledPackage, to92, to220, to126, dip, wirePath, extrudeXZ } from './kit.js';
import { addGlow } from '../common.js';
import { bandColors } from '../detail.js';
import { MODELS as BASE } from '../parts.js';
import { MODELS as V5 } from '../v5.js';
import { LED_COLORS, BJT_MODELS, NMOS_MODELS } from '../../parts/semi.js';
import { localTerminals } from '../../parts/index.js';
import { surfStd } from './surface.js';

const T = (c) => localTerminals(c).map((p) => [p.x, p.z]);

// ---------------------------------------------------------------- direnç

// gövde ölçüleri (uzunluk × çap, mm): Yageo CFR/MFR serileri
const R_BODY = { 0.125: [3.3, 1.8], 0.25: [6.3, 2.4], 0.5: [9, 3.2], 1: [11.5, 4.5], 2: [15.5, 5] };

function fmtR(v) {
  if (v >= 1e6) return `${+(v / 1e6).toPrecision(3)}M`;
  if (v >= 1e3) return `${+(v / 1e3).toPrecision(3)}K`;
  return `${+v.toPrecision(3)}R`;
}

function resistor(c) {
  const g = new THREE.Group();
  const p = c.props;
  const half = Math.abs(localTerminals(c)[0].x);
  if (p.kind === 'wire' || p.ratedPower >= 5) {
    // tel sargılı seramik (SQP 5 W: 22 × 9,5 × 9 mm; 10 W: 48 × 9,5 × 9)
    const L = mm(p.ratedPower >= 10 ? 26 : 22);
    const s = mm(9.5);
    const bodyMat = surfStd({ color: 0xf3f1ea, roughness: 0.92 });
    const y = s / 2 + mm(1);
    g.add(at(rbox(L, s, s, bodyMat, mm(0.8)), 0, y, 0));
    g.add(at(printText([`${p.ratedPower}W ${fmtR(p.resistance)}J`], L * 0.8, s * 0.5, { color: '#1f2937', opacity: 0.95 }), 0, y + s / 2 + mm(0.02), 0));
    axialLeads(g, half, L / 2, y, mm(0.4));
    Object.assign(g.userData, { bodyMat, bandKey: 'wire' });
    return g;
  }
  const [lMm, dMm] = R_BODY[p.ratedPower] ?? R_BODY[0.25];
  const metalFilm = p.kind === 'metal';
  const L = mm(lMm);
  const R = mm(dMm) / 2;
  const bodyMat = surfStd({ color: metalFilm ? 0x5f95d6 : 0xd8c29a, roughness: 0.4, surf: 'lacquer' }); // vernikli gövde
  // köpek kemiği profili: uç kapakları gövdeden %10 kalın
  const prof = [
    [-L / 2, 0.0005],
    [-L / 2, R * 0.75],
    [-L / 2 + L * 0.03, R * 1.04],
    [-L / 2 + L * 0.2, R * 1.06],
    [-L / 2 + L * 0.27, R * 0.93],
    [L / 2 - L * 0.27, R * 0.93],
    [L / 2 - L * 0.2, R * 1.06],
    [L / 2 - L * 0.03, R * 1.04],
    [L / 2, R * 0.75],
    [L / 2, 0.0005],
  ];
  const y = R + mm(0.6);
  const body = latheX(prof, bodyMat, 36);
  body.position.y = y;
  g.add(body);
  const bands = new THREE.Group();
  bands.position.y = y;
  g.add(bands);
  axialLeads(g, half, L / 2, y, mm(lMm >= 9 ? 0.4 : 0.3));
  Object.assign(g.userData, { bodyMat, bands, L, R, metalFilm });
  drawBands(g, p);
  return g;
}

function drawBands(g, p) {
  const ud = g.userData;
  ud.bands.clear();
  const cols = bandColors(p.resistance, ud.metalFilm ? 3 : 2, p.tolerance);
  const n = cols.length;
  const { L, R } = ud;
  cols.forEach((col, i) => {
    const last = i === n - 1;
    const x = last ? L / 2 - L * 0.12 : -L / 2 + L * 0.13 + i * L * (ud.metalFilm ? 0.12 : 0.14);
    const onCap = Math.abs(x) > L / 2 - L * 0.27;
    const metal = col === 0xc9a227 || col === 0xbfc3c8;
    const b = cylX((onCap ? R * 1.065 : R * 0.94) + mm(0.01), L * 0.075, pbr(col, { metal: metal ? 0.9 : 0, rough: metal ? 0.3 : 0.55 }), 32);
    b.position.x = x;
    ud.bands.add(b);
  });
  ud.bandKey = `${p.resistance}|${p.tolerance}`;
}

// ---------------------------------------------------------------- kondansatörler

function capCode(uF) {
  const pF = Math.round(uF * 1e6);
  if (pF < 100) return String(pF);
  const e = Math.floor(Math.log10(pF)) - 1;
  return `${Math.round(pF / 10 ** e)}${e}`;
}

function capacitor(c) {
  const p = c.props;
  const pins = T(c);
  let g;
  if (p.kind === 'film') {
    const uF = p.capacitance;
    const lines = [`${uF >= 1 ? uF : capCode(uF)}${uF >= 1 ? 'µ' : 'K'} ${p.ratedVoltage}V`, 'MKT'];
    g = filmBox(lines, uF >= 0.47 ? { w: 7.2, h: 8.5, t: 4.5 } : {});
    radialLeads(g, pins, [[-mm(2.5), 0], [mm(2.5), 0]], mm(0.3), mm(0.3));
  } else if (p.capacitance >= 1) {
    g = mlccRadial(capCode(p.capacitance));
    radialLeads(g, pins, [[-mm(1.27), 0], [mm(1.27), 0]], mm(2.6), mm(0.25));
  } else {
    const d = p.capacitance >= 0.47 ? 7 : p.capacitance >= 0.1 ? 5.5 : 4.5;
    g = ceramicDisc(capCode(p.capacitance), { dMm: d });
    radialLeads(g, pins, [[-mm(1.27), 0], [mm(1.27), 0]], mm(2.7), mm(0.25));
  }
  return g;
}

function electrolytic(c) {
  const p = c.props;
  const pins = T(c);
  const g = new THREE.Group();
  const can = electrolyticCan(p.capacitance, p.ratedVoltage, { sleeve: p.capacitance >= 1000 ? '#141a22' : '#1c2c74', stripe: '#c9ccd3' });
  // eksi şeridi − bacak (+x) tarafında olsun
  can.rotation.y = 0;
  g.add(can);
  const { pitch } = capSize(p.capacitance, p.ratedVoltage);
  const pp = Math.min(pitch, Math.abs(pins[1][0] - pins[0][0]));
  radialLeads(g, pins, [[-pp / 2, 0], [pp / 2, 0]], mm(0.6), mm(0.25));
  // patlama dumanı (temel güncelleme kullanır)
  const smoke = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshBasicMaterial({ color: 0x9ca3af, transparent: true, opacity: 0.3, depthWrite: false }));
    s.userData.phase = i / 6;
    smoke.add(s);
  }
  smoke.position.y = can.userData.topY;
  smoke.visible = false;
  g.add(smoke);
  const bodyMat = can.userData.can.material;
  Object.assign(g.userData, { can: can.userData.can, bodyMat, smoke });
  return g;
}

// ---------------------------------------------------------------- diyotlar

function diode(c) {
  const half = Math.abs(localTerminals(c)[0].x);
  // katot +x tarafında (terminal 1)
  if (c.type === 'zener') return do35(half, { band: 0x111111 });
  if (c.type === 'schottky') return do41(half, { marking: '1N5819' });
  const m = c.props.model || '1N4007';
  if (m === '1N4148') return do35(half);
  if (m === '1N5408') return do41(half, { marking: '1N5408', L: mm(9.5), R: mm(2.7), y: mm(3.2), lead: mm(1.2) });
  return do41(half, { marking: '1N4007' });
}

// ---------------------------------------------------------------- LED

function led(c) {
  const p = c.props;
  const info = LED_COLORS[p.color] || LED_COLORS.red;
  const col = info.hex;
  const g = ledPackage(T(c), { size: p.size || 5, color: col, lens: p.lens });
  const domeMat = g.userData.lensMat;
  domeMat.emissive = new THREE.Color(col);
  domeMat.emissiveIntensity = 0;
  const [cx, cz] = g.userData.center;
  addGlow(g, { y: g.userData.domeY, x: cx, z: cz, radius: g.userData.r, color: col, haloScale: p.lens === 'clear' ? 0.85 : 1 });
  Object.assign(g.userData, { domeMat, color: col, clear: p.lens === 'clear', glow: { y: g.userData.topY, color: col } });
  return g;
}

function irled(c) {
  const g = ledPackage(T(c), { size: 5, color: 0x2a2f4a, lens: 'clear' });
  const domeMat = g.userData.lensMat;
  domeMat.color.set(0x8b93c9);
  domeMat.emissive = new THREE.Color(0x3b0a5c);
  domeMat.emissiveIntensity = 0;
  Object.assign(g.userData, { domeMat });
  return g;
}

function phototr(c) {
  const g = ledPackage(T(c), { size: 5, color: 0x1a1a1a, lens: 'diffused' });
  g.userData.lensMat.color.set(0x15151a);
  g.userData.lensMat.opacity = 0.97;
  return g;
}

// ---------------------------------------------------------------- transistörler

function bjt(c) {
  const models = c.type === 'pnp' ? BJT_MODELS.pnp : BJT_MODELS.npn;
  const name = c.props.model || (c.type === 'pnp' ? 'BC557' : 'BC547');
  const info = models?.[name];
  const pins = T(c);
  if (info?.pkg === 'TO-126') return to126(pins, { marking: [name, 'ST 3J'] });
  const mk = name.startsWith('BC') ? [name.slice(0, 2), name.slice(2) + 'B', '2J'] : [name.replace(/^2N/, ''), '2N', '41'];
  return to92(pins, { marking: name.startsWith('BC') ? [name, 'B 331'] : [name, 'H 3J'] || mk });
}

function nmos(c) {
  const name = c.props.model || 'IRLZ44N';
  const pins = T(c);
  if (NMOS_MODELS?.[name]?.pkg === 'TO-92') return to92(pins, { marking: ['2N', '7000', 'F 23'] });
  return to220(pins, { marking: [name, 'IR  328P'] });
}

export const pkg220 = (lines) => (c) => to220(T(c), { marking: lines });
export const pkg92 = (lines) => (c) => to92(T(c), { marking: lines });

// ---------------------------------------------------------------- köprü diyot (KBP / DB107 tarzı yassı)

function bridge(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const W = mm(15);
  const H = mm(11);
  const Tt = mm(3.6);
  const y0 = mm(2);
  g.add(at(rbox(W, H, Tt, M.epoxy(), mm(0.5)), 0, y0 + H / 2, 0));
  const t = decal(W * 0.9, H * 0.7, (ctx, w, h) => {
    ctx.fillStyle = '#d6d8dc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${h * 0.22}px Arial`;
    ctx.fillText('+   ~   ~   −', w / 2, h * 0.2);
    ctx.font = `600 ${h * 0.2}px Arial`;
    ctx.fillText('KBP307', w / 2, h * 0.55);
    ctx.fillText('3A 700V', w / 2, h * 0.8);
  }, { opacity: 0.85 });
  g.add(at(t, 0, y0 + H * 0.55, Tt / 2 + mm(0.02)));
  pins.forEach(([px, pz], i) => {
    const sx = (i - 1.5) * mm(3.8);
    g.add(wirePath([[sx, y0 + mm(0.5), 0], [sx, y0 - mm(0.6), 0], [px, mm(0.8), pz], [px, 0, pz]], mm(0.4)));
  });
  return g;
}

// ---------------------------------------------------------------- DIP entegreler

const DIP_MARK = {
  ne555: { lines: ['NE555P'], sub: '2347 9A', logo: 'TI' },
  lm358: { lines: ['LM358N'], sub: '2341 HK', logo: 'TI' },
  hc00: { lines: ['SN74HC00N'], sub: 'K2336' },
  hc08: { lines: ['SN74HC08N'], sub: 'K2336' },
  hc32: { lines: ['SN74HC32N'], sub: 'K2338' },
  hc86: { lines: ['SN74HC86N'], sub: 'K2335' },
  hc04: { lines: ['SN74HC04N'], sub: 'K2339' },
  hc74: { lines: ['SN74HC74N'], sub: 'K2344' },
  hc595: { lines: ['SN74HC595N'], sub: 'E4 2338' },
  cd4017: { lines: ['CD4017BE'], sub: '2329' },
  l293d: { lines: ['L293D'], sub: 'GG9 MYS', logo: 'ST' },
  pc817: { lines: ['PC817'], sub: 'C 239', color: 0xf2f2ee, text: '#2b2b2b' },
};

/** Verilen işaret tablosuyla DIP modeli (yeni entegreler bunu kullanır). */
export const dipWith = (marks) => (c) => dipModel(c, marks);

function dipModel(c, marks = DIP_MARK) {
  const k = marks[c.type] || { lines: [c.type.toUpperCase()] };
  const pins = localTerminals(c);
  const g = dip(pins, { marking: [...k.lines, k.sub].filter(Boolean), logo: k.logo, color: k.color });
  if (k.text) {
    g.traverse((o) => {
      if (o.material?.map && o.material.transparent) o.material.color?.set(0x333333);
    });
  }
  return g;
}

// ---------------------------------------------------------------- kayıt

const ledUpdate = BASE.led.update;

export const MODELS = {
  resistor: {
    build: resistor,
    update(obj, c, r) {
      const ud = obj.userData;
      if (ud.bands && ud.bandKey !== `${c.props.resistance}|${c.props.tolerance}`) drawBands(obj, c.props);
      const rated = c.props.ratedPower || 0.25;
      const heat = r ? Math.max(0, Math.min(1, r.P / rated - 0.5)) : 0;
      ud.bodyMat.emissive.setRGB(heat * 0.9, heat * 0.15, 0);
    },
  },
  capacitor: { build: capacitor },
  electrolytic: {
    build: electrolytic,
    update(obj, c, r, dt) {
      BASE.electrolytic.update(obj, c, r, dt);
      if (!c.props.blown) obj.userData.bodyMat.color.set(0xffffff);
    },
  },
  diode: { build: diode },
  schottky: { build: diode },
  zener: { build: diode },
  led: { build: led, update: ledUpdate },
  irled: { build: irled, update: V5.irled?.update },
  phototr: { build: phototr },
  npn: { build: bjt },
  pnp: { build: bjt },
  nmos: { build: nmos },
  pmos: { build: pkg220(['IRF9540N', 'IR 312A']) },
  tip120: { build: pkg220(['TIP120', 'ST  GK']) },
  lm7805: { build: pkg220(['L7805CV', 'GK 327']) },
  lm317: { build: pkg220(['LM317T', 'CHN 336']) },
  ams1117: { build: pkg220(['AMS1117', '3.3  2330']) },
  lm35: { build: pkg92(['LM35', 'DZ', '42AH']) },
  bridge: { build: bridge },
  ...Object.fromEntries(Object.keys(DIP_MARK).map((k) => [k, { build: dipModel }])),
};

void cylY;
void lathe;
void extrudeXZ;
