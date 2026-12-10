// r5a 3B modelleri (gerçek ölçülü). Ölçüler üretici datasheet'lerinin mekanik çizimlerinden (mm);
// terminal konumları parça tanımlarından (localTerminals) okunur, bacaklar terminalde y = 0'da biter.
import * as THREE from 'three';
import { mm, M, pbr, at, rbox, cylY, cylX, latheX, lathe, strip, wirePath, printText, decal, extrudeXZ, circlePts, to92, to220, dip, filmBox, axialLeads, radialLeads } from './kit.js';
import { localTerminals } from '../../parts/index.js';
import { trimcapModel, X2_SIZES, toroidModel, cmModel } from '../../parts/r5a.js';

const T = (c) => localTerminals(c).map((p) => [p.x, p.z]);
const PI = Math.PI;

/** Dikey (+z'ye bakan) yazı plakası */
function vtext(lines, w, h, { color = '#e8e8e8', weight = 700, opacity = 0.9 } = {}) {
  return decal(w, h, (ctx, W, H) => {
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const n = lines.length;
    const maxLen = Math.max(...lines.map((l) => l.length), 1);
    ctx.font = `${weight} ${Math.min((H / n) * 0.7, (W / maxLen) * 1.6)}px Arial, sans-serif`;
    lines.forEach((l, i) => ctx.fillText(l, W / 2, (H / n) * (i + 0.5), W * 0.96));
  }, { opacity });
}

/** Halka (toroid) üzerine helis sargı: çekirdek xy düzleminde (ekseni z), merkez (cx, cy). a: düzlem içi, b: kalınlık yönü yarı çap */
class ToroidHelix extends THREE.Curve {
  constructor(R, a, b, turns, phi0, phi1) {
    super();
    Object.assign(this, { R, a, b, turns, phi0, phi1 });
  }
  getPoint(t, out = new THREE.Vector3()) {
    const phi = this.phi0 + (this.phi1 - this.phi0) * t;
    const th = 2 * PI * this.turns * t;
    const r = this.R + this.a * Math.cos(th);
    return out.set(r * Math.cos(phi), r * Math.sin(phi), this.b * Math.sin(th));
  }
}
function winding(R, a, b, turns, phi0, phi1, wireR, mat) {
  const curve = new ToroidHelix(R, a, b, turns, phi0, phi1);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.round(turns * 9), wireR, 5, false), mat);
  m.userData.curve = curve;
  return m;
}
/** Dikdörtgen kesitli halka çekirdek (ekseni z): iç/dış yarıçap, kalınlık */
function ringCore(rIn, rOut, h, mat, seg = 48) {
  const e = Math.min(mm(0.5), (rOut - rIn) / 4);
  const prof = [[rIn + e, -h / 2], [rOut - e, -h / 2], [rOut, -h / 2 + e], [rOut, h / 2 - e], [rOut - e, h / 2], [rIn + e, h / 2], [rIn, h / 2 - e], [rIn, -h / 2 + e], [rIn + e, -h / 2]];
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  g.rotateX(PI / 2);
  return new THREE.Mesh(g, mat);
}

// ---------------------------------------------------------------- varikap (MV2109, TO-92 2 bacaklı)

const varicap = (c) => to92(T(c), { marking: ['MV', '2109', '3A'] });

// ---------------------------------------------------------------- seramik rezonatör (3 bacaklı, daldırma epoksi)

/** Murata CSTLS / ZTT tipi: ≈ 8,0 × 6,5 × 3,2 mm turuncu epoksi daldırma gövde, 3 bacak 2,5 mm aralık */
function resonator(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const W = mm(8);
  const H = mm(6.5);
  const D = mm(3.2);
  const y0 = mm(1.6);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), pbr(0xc9782f, { rough: 0.45, clearcoat: 0.35 }));
  body.scale.set(W / 2, H / 2, D / 2);
  // daldırma gövde: elipsoit yerine biraz kare (ölçekli küre + kutu birleşimi gibi görünür)
  body.geometry.attributes.position.array.forEach((v, i, arr) => {
    if (i % 3 === 0) arr[i] = Math.sign(v) * Math.pow(Math.abs(v), 0.6);
    if (i % 3 === 1) arr[i] = Math.sign(v) * Math.pow(Math.abs(v), 0.7);
  });
  body.geometry.computeVertexNormals();
  body.position.set(0, y0 + H / 2, 0);
  g.add(body);
  const lab = vtext([`${Number(c.props.freq).toFixed(2)}MT`, 'ZTT'], W * 0.8, H * 0.5, { color: '#2a1a0d', weight: 700 });
  lab.position.set(0, y0 + H * 0.52, D / 2 + mm(0.04));
  g.add(lab);
  for (const [px, pz] of pins) g.add(wirePath([[px, y0 + mm(1), pz], [px, 0, pz]], mm(0.25)));
  g.userData.topY = y0 + H;
  return g;
}

// ---------------------------------------------------------------- toroid güç bobini (Micrometals T80-26 tipi)

/** T80-26: dış Ø 20,2, iç Ø 12,6, yükseklik 6,35 mm; sarı (-26 karışım) boya, bir yüzü beyaz */
const TOROID_CORE = { 47: [17.5, 9.4, 6.35, 26], 100: [20.2, 12.6, 6.35, 36], 220: [23.9, 14.2, 7.9, 44] };
function toroid(c) {
  const g = new THREE.Group();
  const m = toroidModel(c);
  const [od, id, ht, turns] = TOROID_CORE[Math.round(m.L * 1e6)] ?? TOROID_CORE[100];
  const rOut = mm(od) / 2;
  const rIn = mm(id) / 2;
  const h = mm(ht);
  const wr = mm(m.irated >= 4 ? 0.55 : m.irated >= 3 ? 0.5 : 0.4);
  const cy = rOut + wr * 2 + mm(1.2);
  const core = new THREE.Group();
  core.add(ringCore(rIn, rOut, h, pbr(0xd9c23c, { rough: 0.7 })));
  core.add(at(ringCore(rIn + mm(0.2), rOut - mm(0.2), mm(0.1), pbr(0xeeeee6, { rough: 0.7 })), 0, 0, h / 2 + mm(0.01)));
  const R = (rIn + rOut) / 2;
  const a = (rOut - rIn) / 2 + wr;
  const b = h / 2 + wr;
  // sargı alttan (φ = −90°) başlayıp ~300° döner; iki uç altta
  const gap = (30 * PI) / 180;
  const wnd = winding(R, a, b, turns, -PI / 2 + gap, (3 * PI) / 2 - gap, wr, M.copper());
  core.add(wnd);
  core.position.y = cy;
  g.add(core);
  const half = Math.abs(localTerminals(c)[0].x);
  const curve = wnd.userData.curve;
  for (const [t, s] of [[0, 1], [1, -1]]) {
    const p = curve.getPoint(t);
    const x = p.x;
    const y = p.y + cy;
    g.add(wirePath([[x, y, p.z], [x + s * mm(1.2), Math.max(y - mm(1.5), mm(1)), 0], [s * half, mm(1), 0], [s * half, 0, 0]], wr * 0.9, M.copper(), 6));
  }
  g.userData.topY = cy + rOut + wr;
  return g;
}

// ---------------------------------------------------------------- trimer kondansatör (6 mm seramik)

// gövde rengi kapasite aralığını gösterir (üreticiye göre değişir)
const TRIMCAP_COLOR = { 10: 0x2a5bd7, 20: 0x1e9a4b, 30: 0xd8c84a, 40: 0x8a3fb5 };
function trimcap(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const m = trimcapModel(c);
  const y0 = mm(0.8);
  const base = rbox(mm(6), mm(1.6), mm(5.2), pbr(TRIMCAP_COLOR[m.cmax] ?? 0xd8c84a, { rough: 0.5 }), mm(0.4));
  g.add(at(base, 0, y0 + mm(0.8), 0));
  // seramik stator diski ve metal rotor
  g.add(at(cylY(mm(2.8), mm(2.8), mm(0.6), M.ceramic(), 32), 0, y0 + mm(1.9), 0));
  const rotor = new THREE.Group();
  rotor.position.set(0, y0 + mm(2.2), 0);
  rotor.add(at(cylY(mm(2.2), mm(2.3), mm(0.8), M.nickel(), 28), 0, mm(0.4), 0));
  const slot = pbr(0x3b3d42, { rough: 0.8 });
  rotor.add(at(rbox(mm(3.2), mm(0.35), mm(0.6), slot, 0), 0, mm(0.75), 0));
  g.add(rotor);
  const lab = vtext([m.name.replace(' – ', '-').replace(' pF', 'p')], mm(5), mm(1.2), { color: '#f4f4f0', weight: 800 });
  lab.position.set(0, y0 + mm(0.8), mm(2.62));
  g.add(lab);
  for (const [px, pz] of pins) g.add(strip([px, y0 + mm(0.3), pz], [px, 0, pz], mm(0.8), mm(0.25)));
  g.userData.knob = rotor;
  return g;
}

// ---------------------------------------------------------------- X2 güvenlik kondansatörü (sarı MKP kutu)

function x2cap(c) {
  const p = c.props;
  const s = X2_SIZES[p.capacitance] ?? X2_SIZES[0.1];
  const [L, H, Tt] = s.box;
  const code = { 0.047: '473K', 0.1: '104K', 0.22: '224K', 0.47: '474K', 1: '105K' }[p.capacitance] ?? '104K';
  const g = filmBox(['MKP X2', `${code} 275V~`, '40/110/56/B'], { w: L, h: H, t: Tt, color: 0xe5c524, text: '#1b1b1b', lift: mm(0.6) });
  // onay işaretleri (ENEC, UL) ikinci satır gibi yan yüzde
  const marks = vtext(['ENEC  cUL  CQC'], mm(L * 0.7), mm(H * 0.13), { color: '#2a2a2a', weight: 600, opacity: 0.8 });
  marks.position.set(0, mm(0.6) + mm(H) * 0.14, mm(Tt) / 2 + mm(0.03));
  g.add(marks);
  const pins = T(c);
  radialLeads(g, pins, pins, mm(0.8), mm(0.4));
  return g;
}

// ---------------------------------------------------------------- akım sınırlayıcı NTC (MF72 5D-9 disk)

/** MF72 5D-9: Ø ≈ 10 mm (en çok 11), kalınlık ≈ 5 mm, siyah epoksi kaplama, beyaz baskı; bacak aralığı 5 mm */
function inrushntc(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const r = mm(10) / 2;
  const t = mm(5);
  const y0 = mm(3);
  const geo = new THREE.SphereGeometry(1, 32, 20);
  geo.scale(r, r, t / 2);
  const mat = pbr(0x1c1d20, { rough: 0.5, clearcoat: 0.3 });
  g.add(at(new THREE.Mesh(geo, mat), 0, y0 + r, 0));
  const neck = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10).scale(r * 0.5, mm(2), t * 0.32), mat);
  neck.position.set(0, y0 + mm(0.6), 0);
  g.add(neck);
  const lab = vtext(['5D-9'], r * 1.3, r * 0.55, { color: '#f2f2ee', weight: 800 });
  lab.position.set(0, y0 + r * 1.05, t / 2 + mm(0.05));
  g.add(lab);
  radialLeads(g, pins, pins.map(([x, z]) => [x, z]), y0 + mm(0.8), mm(0.3));
  g.userData.topY = y0 + 2 * r;
  return g;
}

// ---------------------------------------------------------------- termal sigorta (eksenel metal kılıf)

/** Tipik Tf 115 °C 10 A 250 V: Ø 4 × 11 mm nikel kılıf, bir uçta seramik burç + epoksi conta, Ø 1 mm bacak */
function thermalfuse(c) {
  const g = new THREE.Group();
  const half = Math.abs(localTerminals(c)[0].x);
  const L = mm(11);
  const R = mm(2);
  const y = R + mm(1);
  const body = latheX([[-L / 2, 0.001], [-L / 2, R * 0.92], [-L / 2 + mm(0.4), R], [L / 2 - mm(0.3), R], [L / 2, R * 0.96], [L / 2, 0.001]], M.nickel(), 28);
  body.position.y = y;
  g.add(body);
  // izolasyonlu uç: beyaz seramik burç + kahverengi epoksi
  g.add(at(cylX(R * 0.8, mm(1.6), M.ceramic(), 20), L / 2 + mm(0.8), y, 0));
  g.add(at(cylX(R * 0.45, mm(0.8), pbr(0x7a4a1c, { rough: 0.5 }), 16), L / 2 + mm(1.9), y, 0));
  // kılıf ucunda kıvrık (sıkma) halka
  g.add(at(cylX(R * 1.03, mm(0.5), M.nickel(), 28), -L / 2 + mm(0.9), y, 0));
  g.add(at(printText([`Tf${c.props.tf}°C`, '10A 250V'], L * 0.62, R * 1.2, { color: '#2a2c30', opacity: 0.85, weight: 700 }), mm(0.3), y + R + mm(0.01), 0));
  // bacaklar: sol uç kılıftan, sağ uç seramik burçtan çıkar
  for (const [s, from] of [[-1, L / 2 - mm(0.3)], [1, L / 2 + mm(2.2)]]) {
    const bend = Math.max(from + mm(1.2), half - mm(0.8));
    g.add(wirePath([[s * from, y, 0], [s * (bend - mm(0.4)), y, 0], [s * half, y - mm(0.6), 0], [s * half, 0, 0]], mm(0.5)));
  }
  return g;
}

// ---------------------------------------------------------------- ortak mod bobini (dikey toroid, plastik taban)

const CM_CORE = { 1: [12.5, 7.5, 5, 9], 10: [16, 9.6, 6.3, 14], 27: [20, 12, 6.4, 18] };
function cmchoke(c) {
  const g = new THREE.Group();
  const m = cmModel(c);
  const key = Math.round(m.L * 1e3);
  const [od, id, ht, turns] = CM_CORE[key] ?? CM_CORE[10];
  const rOut = mm(od) / 2;
  const rIn = mm(id) / 2;
  const h = mm(ht);
  const wr = mm(m.irated >= 2 ? 0.45 : m.irated >= 1 ? 0.35 : 0.25);
  const pins = T(c);
  // siyah PBT taban: 15 × 12 mm, 3 mm, ortasında ayırıcı
  const baseY = mm(0.8);
  const baseH = mm(3);
  const plastic = pbr(0x17181b, { rough: 0.55 });
  g.add(at(rbox(mm(15.5), baseH, mm(12), plastic, mm(0.6)), 0, baseY + baseH / 2, 0));
  const cy = baseY + baseH + rOut + wr * 2;
  const core = new THREE.Group();
  core.add(ringCore(rIn, rOut, h, pbr(0x2a2d33, { rough: 0.45, clearcoat: 0.3 })));
  const R = (rIn + rOut) / 2;
  const a = (rOut - rIn) / 2 + wr;
  const b = h / 2 + wr;
  const span = (150 * PI) / 180;
  // A sargısı solda (φ ≈ 180°), B sağda (φ ≈ 0°); ikisi de alttan başlar
  const wa = winding(R, a, b, turns, PI + span / 2, PI - span / 2, wr, M.copper());
  const wb = winding(R, a, b, turns, -span / 2, span / 2, wr, M.copper());
  core.add(wa, wb);
  // ortadaki plastik ayırıcı (iki sargıyı yalıtır)
  core.add(at(rbox(mm(0.8), rIn * 2 + mm(1), h + mm(1.6), plastic, mm(0.2)), 0, 0, 0));
  core.position.y = cy;
  g.add(core);
  // sargı uçları tabana, oradan bacaklara
  const leads = [[wa, 0, 0], [wa, 1, 1], [wb, 0, 2], [wb, 1, 3]];
  for (const [w, t, k] of leads) {
    const p = w.userData.curve.getPoint(t);
    const [px, pz] = pins[k];
    const top = [p.x, p.y + cy, p.z];
    const down = [px * 0.92, baseY + baseH + mm(0.3), pz * 0.8];
    g.add(wirePath([top, [top[0] * 1.02, Math.max(top[1] - mm(2), down[1] + mm(1)), top[2] * 0.5 + pz * 0.5], down], wr * 0.9, M.copper(), 5));
    g.add(strip([px, baseY + mm(0.4), pz], [px, 0, pz], mm(0.7), mm(0.7)));
  }
  g.add(at(printText(['10mH'.replace('10', String(key))], mm(6), mm(2.4), { color: '#e6e6e0', weight: 700 }), 0, baseY + baseH + mm(0.01), mm(4.6)));
  g.userData.topY = cy + rOut + wr;
  return g;
}

// ---------------------------------------------------------------- gaz deşarj tüpü (Bourns 2027 tipi)

/** Ø 8 × 6 mm seramik tüp, kalaylı uç kapakları, eksenel Ø 0,8 mm bacak */
function gdt(c) {
  const g = new THREE.Group();
  const half = Math.abs(localTerminals(c)[0].x);
  const L = mm(6);
  const R = mm(4);
  const y = R + mm(0.8);
  g.add(at(cylX(R * 0.97, L - mm(1.6), M.ceramic(), 32), 0, y, 0));
  for (const s of [-1, 1]) {
    g.add(at(cylX(R, mm(0.8), M.tin(), 32), s * (L / 2 - mm(0.4)), y, 0));
    g.add(at(cylX(R * 0.55, mm(0.3), M.tin(), 20), s * (L / 2 + mm(0.15)), y, 0));
  }
  g.add(at(printText(['B 90', '2027'], L * 0.62, R * 1.2, { color: '#2b2d31', weight: 700, opacity: 0.85 }), 0, y + R * 0.97 + mm(0.01), 0));
  axialLeads(g, half, L / 2 + mm(0.3), y, mm(0.4));
  return g;
}

// ---------------------------------------------------------------- IGBT / TIP125 (TO-220)

const igbt = (c) => to220(T(c), { marking: ['IRG4BC30U', 'IR  415P'] });
const tip125 = (c) => to220(T(c), { marking: ['TIP125', 'ST  GK 3'] });

// ---------------------------------------------------------------- 2N3055 (TO-3 / TO-204AA)

/** Dışbükey zarf (monoton zincir), xz noktaları */
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [];
  for (const q of p) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const up = [];
  for (const q of p.reverse()) {
    while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

/**
 * TO-3: flanş 39 × 26,7 mm, 1,5 mm kalınlık, Ø 4,1 mm delikler 30,15 mm arayla; kap Ø 22 mm × 7 mm;
 * B ve E pimleri Ø 1 mm, 10,92 mm arayla (breadboard ızgarasında 10,16 mm). Kollektör = kılıf: sağ
 * deliğe vidalı pirinç ara parça (C ucu). Sol delikte de taşıyıcı ara parça vardır.
 */
function q2n3055(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const hx = pins[2][0];
  const y0 = mm(7);
  const tF = mm(1.5);
  const steel = M.nickel();
  const pts = [];
  for (const [cx, r] of [[0, mm(13.35)], [-hx, mm(4.6)], [hx, mm(4.6)]]) for (let i = 0; i < 40; i++) pts.push([cx + r * Math.cos((i / 40) * 2 * PI), r * Math.sin((i / 40) * 2 * PI)]);
  const outline = hull(pts);
  const holes = [circlePts(-hx, 0, mm(2.05), 20), circlePts(hx, 0, mm(2.05), 20)];
  const flange = extrudeXZ(outline.map(([x, z]) => [x, z]), tF, steel, holes);
  flange.position.y = y0;
  g.add(flange);
  // kap: alt etek + gövde + yuvarlatılmış tepe
  const R = mm(11);
  const Hc = mm(7);
  const prof = [[mm(0.01), 0], [R + mm(0.5), 0], [R + mm(0.5), mm(0.6)], [R, mm(0.8)], [R, Hc - mm(1.6)], [R - mm(0.5), Hc - mm(0.6)], [R - mm(1.6), Hc], [mm(0.01), Hc]];
  const can = lathe(prof, steel, 40);
  can.position.y = y0 + tF;
  g.add(can);
  g.add(at(printText(['2N3055', 'ST  MAL 9A'], R * 1.3, R * 0.75, { color: '#2b2e33', weight: 700, opacity: 0.85 }), 0, y0 + tF + Hc + mm(0.01), 0));
  // B, E pimleri (alttan)
  for (const [px, pz] of pins.slice(0, 2)) g.add(at(cylY(mm(0.5), mm(0.5), y0, steel, 12), px, y0 / 2, pz));
  // vidalar + altıgen pirinç ara parçalar (sağdaki = kollektör ucu)
  for (const s of [-1, 1]) {
    const x = s * hx;
    g.add(at(cylY(mm(3.2), mm(3.2), y0, M.brass(), 6), x, y0 / 2, 0));
    g.add(at(cylY(mm(2.7), mm(2.7), mm(1.8), M.steel(), 20), x, y0 + tF + mm(0.9), 0));
    g.add(at(rbox(mm(4), mm(0.4), mm(0.7), pbr(0x2a2b2e, { rough: 0.8 }), 0), x, y0 + tF + mm(1.82), 0));
  }
  g.userData.topY = y0 + tF + Hc;
  return g;
}

// ---------------------------------------------------------------- 4N35 (DIP-6)

const opto4n35 = (c) => dip(localTerminals(c), { marking: ['4N35', 'V 2341'], logo: 'VISHAY' });

// ---------------------------------------------------------------- UJT 2N2646 (TO-18 metal kap)

/** TO-18: kap Ø 4,8 × 5 mm, flanş Ø 5,6 mm, kılavuz tırnak; bacaklar Ø 2,54 mm daire üzerinde */
function ujt(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const y0 = mm(3.5);
  const can = lathe([[0, mm(0.01)], [0, mm(2.8)], [mm(0.5), mm(2.8)], [mm(0.5), mm(2.4)], [mm(4.6), mm(2.4)], [mm(5), mm(2.0)], [mm(5), mm(0.01)]].map(([yy, r]) => [r, yy]), M.nickel(), 32);
  can.position.y = y0;
  g.add(can);
  // tırnak (emiterin yanında, 45°)
  const tab = rbox(mm(1), mm(0.5), mm(0.8), M.nickel(), mm(0.1));
  tab.position.set(-mm(2.9) * Math.SQRT1_2, y0 + mm(0.25), mm(2.9) * Math.SQRT1_2);
  tab.rotation.y = PI / 4;
  g.add(tab);
  g.add(at(printText(['2N', '2646'], mm(3.4), mm(2.6), { color: '#2b2e33', weight: 700 }), 0, y0 + mm(5) + mm(0.01), 0));
  // bacaklar: Ø 2,54 mm daire üzerinde (E sol-ön, B1 arka, B2 sağ-ön)
  const rc = mm(1.27);
  const starts = [[-rc * 0.8, rc * 0.6], [0, -rc], [rc * 0.8, rc * 0.6]];
  pins.forEach(([px, pz], i) => {
    const [sx, sz] = starts[i];
    g.add(wirePath([[sx, y0, sz], [sx, y0 - mm(1.2), sz], [px, mm(0.8), pz], [px, 0, pz]], mm(0.23), M.tin(), 6));
  });
  g.userData.topY = y0 + mm(5);
  return g;
}

// ---------------------------------------------------------------- PUT 2N6027 (TO-92)

const put = (c) => to92(T(c), { marking: ['2N', '6027', 'G 31'] });

// ---------------------------------------------------------------- kayıt

export const MODELS = {
  varicap: { build: varicap },
  resonator: { build: resonator },
  toroid: { build: toroid },
  trimcap: {
    build: trimcap,
    update(obj, c) {
      // yarım tur (180°) mekanik dönüş
      obj.userData.knob.rotation.y = -((Number(c.props.position) || 0) / 100) * PI;
    },
  },
  x2cap: { build: x2cap },
  inrushntc: { build: inrushntc },
  thermalfuse: { build: thermalfuse },
  cmchoke: { build: cmchoke },
  gdt: { build: gdt },
  igbt: { build: igbt },
  q2n3055: { build: q2n3055 },
  tip125: { build: tip125 },
  opto4n35: { build: opto4n35 },
  ujt: { build: ujt },
  put: { build: put },
};
