// r4 yeni parçaların gerçek ölçülü 3B modelleri (r4a).
// Ölçüler üretici datasheet'lerinden (mm); terminal konumları parça tanımlarından (localTerminals) okunur,
// bacaklar terminalde y = 0'da biter.
import * as THREE from 'three';
import { mm, M, pbr, at, rbox, cylY, cylX, latheX, strip, printText, decal, filmBox, ledPackage, to92, axialLeads, radialLeads } from './kit.js';
import { addGlow } from '../common.js';
import { MODELS as BASE } from '../parts.js';
import { LED_COLORS } from '../../parts/semi.js';
import { localTerminals } from '../../parts/index.js';
import { jfetModel, rCode } from '../../parts/r4a.js';
import { surfStd } from './surface.js';

const T = (c) => localTerminals(c).map((p) => [p.x, p.z]);
const PI = Math.PI;
const ease = (cur, tgt, dt, k = 14) => cur + (tgt - cur) * Math.min(1, (dt || 0.016) * k);

/** Dikey (+z'ye bakan) yazı plakası */
function vtext(lines, w, h, { color = '#e8e8e8', weight = 700 } = {}) {
  return decal(w, h, (ctx, W, H) => {
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const n = lines.length;
    const maxLen = Math.max(...lines.map((l) => l.length), 1);
    ctx.font = `${weight} ${Math.min((H / n) * 0.7, (W / maxLen) * 1.6)}px Arial, sans-serif`;
    lines.forEach((l, i) => ctx.fillText(l, W / 2, (H / n) * (i + 0.5), W * 0.96));
  }, { px: Math.min(96, 1024 / (Math.max(w, h) * 5.08)) });
}

// ---------------------------------------------------------------- trimpot (Bourns 3362P)

/** 3362P: 6,6 × 7,0 mm gövde, 4,8 mm yükseklik; bacaklar üçgen (1–3 arası 5,08 mm, silici 2,54 mm geride) */
function trimpot(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const cx = 0;
  const cz = (pins[0][1] + pins[1][1]) / 2;
  const y0 = mm(0.6);
  const H = mm(3.9);
  g.add(at(rbox(mm(6.6), H, mm(7), pbr(0x1f54b8, { rough: 0.42 }), mm(0.35)), cx, y0 + H / 2, cz));
  const rotor = new THREE.Group();
  rotor.position.set(cx, y0 + H, cz + mm(0.3));
  rotor.add(at(cylY(mm(2.75), mm(2.85), mm(0.9), pbr(0xefe9da, { rough: 0.5 }), 28), 0, mm(0.45), 0));
  const slot = pbr(0x6c6a64, { rough: 0.7 });
  rotor.add(at(rbox(mm(3.8), mm(0.5), mm(0.7), slot, 0), 0, mm(0.75), 0), at(rbox(mm(0.7), mm(0.5), mm(3.8), slot, 0), 0, mm(0.75), 0));
  g.add(rotor);
  const lab = vtext([rCode(c.props.resistance), '3362P'], mm(4.6), mm(3), { color: '#e9eef8', weight: 800 });
  lab.position.set(cx, y0 + H / 2, cz + mm(3.51));
  g.add(lab);
  for (const [px, pz] of pins) g.add(strip([px, y0 + mm(0.3), pz], [px, 0, pz], mm(0.5), mm(0.25)));
  g.userData.knob = rotor;
  return g;
}

// ---------------------------------------------------------------- KTY81 (SOD70)

const ptc = (c) => to92(T(c), { marking: ['KTY81', '110', '33'] });

// ---------------------------------------------------------------- MKT film kondansatör

// WIMA MKS 2 (5 mm aralık) kutu ölçüleri: kalınlık × yükseklik (mm), uzunluk 7,2 mm
const FILM_BOX = {
  63: { 0.1: [2.5, 6.5], 0.22: [3, 7.5], 0.47: [3.5, 8.5], 1: [4.5, 9.5] },
  100: { 0.1: [3, 7.5], 0.22: [3.5, 8.5], 0.47: [4.5, 9.5], 1: [5.5, 11.5] },
};
function filmcap(c) {
  const p = c.props;
  const [t, h] = FILM_BOX[p.ratedVoltage]?.[p.capacitance] ?? [3, 7.5];
  const code = { 0.1: '104', 0.22: '224', 0.47: '474', 1: '105' }[p.capacitance] ?? '104';
  const g = filmBox([`${code}${p.tolerance === 10 ? 'K' : 'J'}`, `${p.ratedVoltage}V`], { w: 7.2, h, t, color: 0xc4302b, lift: mm(0.5) });
  const pins = T(c);
  radialLeads(g, pins, pins, mm(0.8), mm(0.3));
  return g;
}

// ---------------------------------------------------------------- şönt

// eksenel metal film / metal oksit güç direnci gövdesi (uzunluk × çap, mm)
const SHUNT_BODY = { 1: [11, 4.5], 2: [15.5, 5], 3: [17.5, 6.5] };
function shunt(c) {
  const g = new THREE.Group();
  const p = c.props;
  const half = Math.abs(localTerminals(c)[0].x);
  const [lMm, dMm] = SHUNT_BODY[p.ratedPower] ?? SHUNT_BODY[2];
  const L = mm(lMm);
  const R = mm(dMm) / 2;
  const y = R + mm(0.8);
  const prof = [[-L / 2, 0.0005], [-L / 2, R * 0.8], [-L / 2 + L * 0.03, R], [L / 2 - L * 0.03, R], [L / 2, R * 0.8], [L / 2, 0.0005]];
  const body = latheX(prof, pbr(0x8fa3b8, { rough: 0.45, clearcoat: 0.3 }), 28);
  body.position.y = y;
  g.add(body);
  const code = p.resistance >= 0.1 ? 'R100' : p.resistance >= 0.05 ? 'R050' : 'R010';
  g.add(at(printText([`${code} F`, `${p.ratedPower}W`], L * 0.6, R * 1.1, { color: '#1f2937', opacity: 0.9, weight: 700 }), 0, y + R + mm(0.02), 0));
  axialLeads(g, half, L / 2, y, mm(0.4));
  return g;
}

// ---------------------------------------------------------------- JFET

const jfet = (c) => to92(T(c), { marking: [...jfetModel(c).mark, '2341'] });

// ---------------------------------------------------------------- DB3 diyak (DO-35 cam, bantsız)

function diac(c) {
  const g = new THREE.Group();
  const half = Math.abs(localTerminals(c)[0].x);
  const L = mm(4);
  const R = mm(0.95);
  const y = mm(1.8);
  const glass = pbr(0xd08a52, { rough: 0.08, opacity: 0.6, noise: false });
  const body = latheX([[-L / 2, 0.001], [-L / 2, R * 0.85], [-L / 2 + mm(0.3), R], [L / 2 - mm(0.3), R], [L / 2, R * 0.85], [L / 2, 0.001]], glass);
  body.position.y = y;
  g.add(body);
  // simetrik iç yapı: iki uç slug arasında silisyum çip
  g.add(at(cylX(R * 0.45, L * 0.3, pbr(0xbfc3c8, { metal: 1, rough: 0.3 })), -L * 0.28, y, 0));
  g.add(at(cylX(R * 0.45, L * 0.3, pbr(0xbfc3c8, { metal: 1, rough: 0.3 })), L * 0.28, y, 0));
  g.add(at(rbox(mm(0.4), R * 0.9, R * 0.9, pbr(0x2b2d33, { rough: 0.4 }), 0), 0, y, 0));
  g.add(at(printText(['DB3'], L * 0.5, R * 0.8, { color: '#f3efe6', opacity: 0.8 }), 0, y + R + mm(0.02), 0));
  axialLeads(g, half, L / 2, y, mm(0.25));
  return g;
}

// ---------------------------------------------------------------- iki renkli LED

function bicolorled(c) {
  const g = ledPackage(T(c), { size: 5, color: 0xf3f1ea, lens: 'diffused' });
  const domeMat = g.userData.lensMat;
  domeMat.emissive = new THREE.Color(0xff2a2a);
  domeMat.emissiveIntensity = 0;
  const [cx, cz] = g.userData.center;
  addGlow(g, { y: g.userData.domeY, x: cx, z: cz, radius: g.userData.r, color: 0xffffff });
  Object.assign(g.userData, { domeMat, glow: { y: g.userData.topY, color: 0xffffff } });
  return g;
}

// ---------------------------------------------------------------- flaşör LED (şeffaf lens, içte osilatör çipi)

function flashled(c) {
  const p = c.props;
  const col = (LED_COLORS[p.color] || LED_COLORS.red).hex;
  const g = ledPackage(T(c), { size: 5, color: col, lens: 'clear' });
  const domeMat = g.userData.lensMat;
  domeMat.emissive = new THREE.Color(col);
  domeMat.emissiveIntensity = 0;
  const [cx, cz] = g.userData.center;
  // lensten görünen ikinci (siyah) çip: osilatör entegresi, örsün yanında
  g.add(at(rbox(mm(0.9), mm(0.35), mm(0.9), pbr(0x15161a, { rough: 0.4 }), 0), cx, mm(2) + mm(3.7), cz + mm(0.7)));
  addGlow(g, { y: g.userData.domeY, x: cx, z: cz, radius: g.userData.r, color: col, haloScale: 0.85 });
  Object.assign(g.userData, { domeMat, color: col, clear: true, glow: { y: g.userData.topY, color: col } });
  return g;
}

// ---------------------------------------------------------------- katı hal rölesi (Fotek SSR-25DA)

const WIRE_COL = [0x6b3e1f, 0x1f5fbf, 0xc81d22, 0x17181b];
function softWire(points, r, mat) {
  const curve = new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q)), false, 'centripetal');
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 28, r, 8, false), mat);
}
/** 62,5 × 45 mm alüminyum taban + siyah kapak (toplam ~23 mm), dört vidalı uç; kısa kablolar terminallere iner */
function ssr(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const Lx = mm(62.5);
  const Wz = mm(45);
  const base = mm(3);
  const H = mm(20);
  // taban: alüminyum, iki ucunda Ø4,5 mm montaj delikli kulak
  g.add(at(rbox(Lx, base, Wz * 0.62, M.alu(), mm(0.6)), 0, base / 2, 0));
  g.add(at(rbox(mm(47), base, Wz, M.alu(), mm(0.6)), 0, base / 2, 0));
  for (const s of [-1, 1]) g.add(at(cylY(mm(2.25), mm(2.25), base + mm(0.1), pbr(0x101113, { rough: 0.9 }), 16), s * mm(23.8), base / 2, 0));
  // kapak
  const top = base + H;
  g.add(at(rbox(mm(45), H, Wz, pbr(0x1a1b1e, { rough: 0.55 }), mm(1.2)), 0, base + H / 2, 0));
  // üst etiket
  const lab = decal(mm(30), mm(17), (ctx, W, Hh) => {
    ctx.fillStyle = '#e9eaec';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${Hh * 0.17}px Arial`;
    ctx.fillText('SSR-25 DA', W / 2, Hh * 0.18);
    ctx.font = `600 ${Hh * 0.095}px Arial`;
    ctx.fillText('LOAD 24-380VAC 25A', W / 2, Hh * 0.42);
    ctx.fillText('INPUT 3-32VDC', W / 2, Hh * 0.62);
    ctx.font = `600 ${Hh * 0.08}px Arial`;
    ctx.fillText('SOLID STATE RELAY  ZERO CROSS', W / 2, Hh * 0.84);
  }, { px: 40, opacity: 0.95 });
  lab.rotation.x = -PI / 2;
  lab.position.set(0, top + mm(0.02), 0);
  g.add(lab);
  // vidalar: 1 (sol arka), 2 (sağ arka), 3 + (sol ön), 4 − (sağ ön)
  const screws = [[-14, -9.5], [14, -9.5], [-14, 9.5], [14, 9.5]].map(([x, z]) => [mm(x), mm(z)]);
  const brass = M.nickel();
  for (const [sx, sz] of screws) {
    g.add(at(rbox(mm(8), mm(0.6), mm(8), M.nickel(), mm(0.3)), sx, top + mm(0.3), sz));
    const head = cylY(mm(3.4), mm(3.4), mm(2), brass, 20);
    g.add(at(head, sx, top + mm(1.6), sz));
    g.add(at(rbox(mm(5.5), mm(0.5), mm(0.8), pbr(0x2a2b2f, { rough: 0.6 }), 0), sx, top + mm(2.45), sz));
  }
  // giriş LED'i (kırmızı)
  const ledMat = surfStd({ color: 0xff5a4a, emissive: new THREE.Color(0xff2010), emissiveIntensity: 0, roughness: 0.3, transparent: true, opacity: 0.95 });
  g.add(at(cylY(mm(1.5), mm(1.5), mm(1), ledMat, 16), 0, top + mm(0.5), mm(9.5)));
  // kablolar: vidadan kapağın önüne, oradan terminale
  screws.forEach(([sx, sz], i) => {
    const [px, pz] = pins[i];
    const r = mm(0.8);
    const tipY = mm(3);
    const edge = Wz / 2 + mm(2.5);
    g.add(softWire([[sx, top + mm(2.2), sz], [sx, top + mm(4), sz + mm(3)], [sx * 0.7 + px * 0.3, top + mm(2), edge], [px, mm(9), pz - mm(1.5)], [px, tipY + mm(2), pz], [px, tipY, pz]], r, pbr(WIRE_COL[i], { rough: 0.45 })));
    g.add(at(cylY(r * 0.55, r * 0.55, tipY, M.tin(), 10), px, tipY / 2, pz));
  });
  g.userData.ledMat = ledMat;
  return g;
}

// ---------------------------------------------------------------- klavye anahtarı (Cherry MX)

const MX_STEM = { red: 0xc8202a, brown: 0x6b4423, blue: 0x1f5fd1 };
/** Kesik kare piramit (4 dilimli silindir, 45° döndürülmüş): alt/üst kenar uzunlukları */
function frustum(bottom, topW, h, mat) {
  const m = cylY(topW / Math.SQRT2, bottom / Math.SQRT2, h, mat, 4);
  m.rotation.y = PI / 4;
  return m;
}
function keyswitch(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const y0 = mm(1.5);
  const black = pbr(0x18191c, { rough: 0.55 });
  g.add(at(rbox(mm(14), mm(5), mm(14), black, mm(0.4)), 0, y0 + mm(2.5), 0));
  g.add(at(rbox(mm(15.6), mm(0.8), mm(15.6), black, mm(0.3)), 0, y0 + mm(5.4), 0));
  g.add(at(frustum(mm(14), mm(11), mm(5.4), pbr(0x26272b, { rough: 0.5 })), 0, y0 + mm(5.8) + mm(2.7), 0));
  // orta plastik direk ve bacaklar
  g.add(at(cylY(mm(1.9), mm(1.9), y0, black, 16), 0, y0 / 2, 0));
  for (const [px, pz] of pins) g.add(at(rbox(mm(0.9), y0 + mm(0.4), mm(1.5), M.tin(), 0), px, (y0 + mm(0.4)) / 2, pz));
  // hareketli kısım: sap (+ kesitli) ve tuş kapağı
  const mov = new THREE.Group();
  const stemM = pbr(MX_STEM[c.props.variant] ?? MX_STEM.red, { rough: 0.45 });
  mov.add(at(rbox(mm(4), mm(3.6), mm(1.3), stemM, 0), 0, mm(1.8), 0), at(rbox(mm(1.3), mm(3.6), mm(4), stemM, 0), 0, mm(1.8), 0));
  if (c.props.keycap !== 'bare') {
    const capM = pbr(0xd9d6cf, { rough: 0.75 });
    mov.add(at(frustum(mm(18), mm(13), mm(8), capM), 0, mm(3.2) + mm(4), 0));
    mov.add(at(printText(['A'], mm(6), mm(6), { color: '#3b3d42', opacity: 0.9, weight: 700 }), 0, mm(11.21), 0));
  }
  const restY = y0 + mm(11.2);
  mov.position.y = restY;
  g.add(mov);
  Object.assign(g.userData, { mov, restY });
  return g;
}

// ---------------------------------------------------------------- döner seçici (1K4P)

function rotswitch(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const y0 = mm(2.5);
  const H = mm(9);
  g.add(at(cylY(mm(10), mm(10), H, pbr(0x1b1c1f, { rough: 0.55 }), 40), 0, y0 + H / 2, 0));
  g.add(at(cylY(mm(10.2), mm(10.2), mm(1), M.steel(), 40), 0, y0 + H - mm(0.5), 0));
  // M9 dişli burç + somun
  const bushY = y0 + H;
  g.add(at(cylY(mm(4.5), mm(4.5), mm(7), pbr(0xc9ccd1, { metal: 1, rough: 0.35 }), 24), 0, bushY + mm(3.5), 0));
  g.add(at(cylY(mm(6), mm(6), mm(2), M.nickel(), 6), 0, bushY + mm(1), 0));
  // döner düğme: siyah, beyaz işaret çizgili
  const knob = new THREE.Group();
  knob.position.set(0, bushY + mm(7), 0);
  knob.add(at(cylY(mm(3), mm(3), mm(4), pbr(0xdcdfe3, { metal: 1, rough: 0.3 }), 16), 0, mm(2), 0));
  knob.add(at(cylY(mm(7), mm(7.6), mm(12), pbr(0x17181b, { rough: 0.5 }), 32), 0, mm(4) + mm(6), 0));
  knob.add(at(rbox(mm(1), mm(0.3), mm(6), pbr(0xf2f2f0, { rough: 0.5 }), 0), 0, mm(16.1), -mm(3.4)));
  g.add(knob);
  // kademe yazıları (gövde üstü, düğmenin çevresi)
  const ring = printText(['1   2   3   4'], mm(17), mm(3), { color: '#e5e7eb', opacity: 0.9 });
  ring.position.set(0, y0 + H + mm(0.02), -mm(7.5));
  g.add(ring);
  for (const [px, pz] of pins) g.add(strip([px, y0 + mm(0.2), pz], [px, 0, pz], mm(0.8), mm(0.3)));
  g.userData.knob = knob;
  return g;
}

// ---------------------------------------------------------------- yarıklı optik algılayıcı (H21A1)

/** H21A1: 24,5 × 6,3 mm, 10,8 mm yükseklik, 3,15 mm yarık; kolların iç yüzünde IR pencereleri */
function slotopto(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const cz = (pins[0][1] + pins[1][1]) / 2;
  const y0 = mm(1);
  const Hh = mm(10.8);
  const slot = mm(3.15);
  const armL = (mm(24.5) - slot) / 2;
  const bodyM = pbr(0x141518, { rough: 0.6 });
  for (const s of [-1, 1]) g.add(at(rbox(armL, Hh, mm(6.3), bodyM, mm(0.4)), s * (slot / 2 + armL / 2), y0 + Hh / 2, cz));
  g.add(at(rbox(slot + mm(0.4), mm(3.2), mm(6.3), bodyM, 0), 0, y0 + mm(1.6), cz));
  const win = pbr(0x3a0d12, { rough: 0.15, clearcoat: 0.6 });
  for (const s of [-1, 1]) g.add(at(rbox(mm(0.1), mm(1.2), mm(1.8), win, 0), s * (slot / 2 + mm(0.03)), y0 + mm(7.5), cz));
  g.add(at(printText(['H21A1'], armL * 0.85, mm(2.2), { color: '#d8dade', opacity: 0.85 }), slot / 2 + armL / 2, y0 + Hh + mm(0.02), cz));
  g.add(at(printText(['E'], mm(2), mm(2), { color: '#d8dade', opacity: 0.85 }), -(slot / 2 + armL / 2), y0 + Hh + mm(0.02), cz));
  // yarıktaki cisim (enkoder dişi / kâğıt): yalnız "cisim var" iken görünür
  const flag = rbox(mm(1.4), mm(9), mm(12), pbr(0xb9bcc2, { rough: 0.5 }), mm(0.2));
  flag.position.set(0, y0 + mm(3.2) + mm(4.5) + mm(1.5), cz);
  flag.visible = !!c.props.blocked;
  g.add(flag);
  for (const [px, pz] of pins) g.add(strip([px, y0 + mm(0.3), pz], [px, 0, pz], mm(0.5), mm(0.25)));
  g.userData.flag = flag;
  return g;
}

// ---------------------------------------------------------------- kayıt

export const MODELS = {
  trimpot: {
    build: trimpot,
    update(obj, c) {
      // ~260° mekanik dönüş
      obj.userData.knob.rotation.y = -((Number(c.props.position) || 0) / 100 - 0.5) * (260 / 180) * PI;
    },
  },
  ptc: { build: ptc },
  filmcap: { build: filmcap },
  shunt: { build: shunt },
  jfet: { build: jfet },
  diac: { build: diac },
  bicolorled: { build: bicolorled, update: BASE.rgbled.update },
  flashled: { build: flashled, update: BASE.led.update },
  ssr: {
    build: ssr,
    update(obj, c, r) {
      obj.userData.ledMat.emissiveIntensity = r?.cmd ? 2.4 : 0;
    },
  },
  keyswitch: {
    build: keyswitch,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.mov.position.y = ease(ud.mov.position.y, ud.restY - (c.props.pressed ? mm(4) : 0), dt, 28);
    },
  },
  rotswitch: {
    build: rotswitch,
    update(obj, c) {
      const k = Math.max(1, Math.min(4, Math.round(Number(c.props.pos) || 1)));
      obj.userData.knob.rotation.y = -(k - 2.5) * (PI / 6);
    },
  },
  slotopto: {
    build: slotopto,
    update(obj, c) {
      obj.userData.flag.visible = !!c.props.blocked;
    },
  },
};

