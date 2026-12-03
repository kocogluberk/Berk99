// Detaylı 3B modeller: gerçek parçalara yakın gövde şekilleri, baskılar, bacaklar ve varyantlara göre boyut.
// Diğer model dosyalarındaki aynı türlerin yerine geçer (index.js'de en son kaydedilir).
import * as THREE from 'three';
import { mat, metal, blackPlastic, box, cyl, hcyl, wireSeg, mergeStatic, addGlow } from './common.js';
import { MODELS as BASE } from './parts.js';
import { LED_COLORS, BJT_MODELS, NMOS_MODELS } from '../parts/semi.js';
import { localTerminals } from '../parts/index.js';

const LEAD = mat(0xd4d7dc, 0.95, 0.25); // kalaylı bacak
const LEAD_R = 0.028;

// ---------------------------------------------------------------- yardımcılar

/** Kanvas dokusu: draw(ctx, w, h). */
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Yüzeye yatırılmış baskı (birden çok satır). */
function print(lines, w, h, { color = '#e5e7eb', weight = 700, px = 512, rot = 0, align = 'center', family = 'Arial, sans-serif' } = {}) {
  const ch = Math.round((px * h) / w);
  const tex = canvasTex(px, ch, (ctx, W, H) => {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    const n = lines.length;
    const size = Math.min((H / n) * 0.78, (W / Math.max(...lines.map((l) => l.length), 1)) * 1.6);
    ctx.font = `${weight} ${size}px ${family}`;
    lines.forEach((l, i) => ctx.fillText(l, align === 'center' ? W / 2 : 8, (H / n) * (i + 0.5) + 1));
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.set(-Math.PI / 2, 0, rot);
  return m;
}

/** Eksenel parçanın bacakları: gövde ucundan aşağı kıvrımlı. */
function axialLegs(g, half, bodyHalf, y) {
  for (const s of [-1, 1]) {
    g.add(wireSeg([s * bodyHalf, y, 0], [s * (half - 0.12), y, 0], LEAD_R, LEAD));
    g.add(wireSeg([s * (half - 0.12), y, 0], [s * half, y - 0.12, 0], LEAD_R, LEAD));
    g.add(wireSeg([s * half, y - 0.12, 0], [s * half, 0, 0], LEAD_R, LEAD));
  }
}

/** Dönel gövde (yatay, x ekseni boyunca): profil [[x, r], ...]. */
function latheX(profile, material, seg = 28) {
  const pts = profile.map(([x, r]) => new THREE.Vector2(Math.max(r, 0.001), x));
  const geo = new THREE.LatheGeometry(pts, seg);
  geo.rotateZ(-Math.PI / 2);
  return new THREE.Mesh(geo, material);
}

// ---------------------------------------------------------------- direnç

const BAND = [0x111111, 0x7a4a1e, 0xd62828, 0xf77f00, 0xf5d000, 0x2a9d4a, 0x1d4ed8, 0x7b2cbf, 0x8d8d8d, 0xf5f5f5];
const GOLD = 0xc9a227;
const SILVER = 0xbfc3c8;
const TOL_BAND = { 1: BAND[1], 2: BAND[2], 5: GOLD, 10: SILVER };

/** Renk bantları: 4 bant (karbon) ya da 5 bant (metal film, 3 hane). */
export function bandColors(value, digits, tol) {
  const out = [];
  if (!(value > 0)) return [BAND[0], BAND[0], BAND[0], TOL_BAND[tol] ?? GOLD];
  let exp = Math.floor(Math.log10(value)) - (digits - 1);
  let sig = Math.round(value / 10 ** exp);
  if (sig >= 10 ** digits) {
    sig = Math.round(sig / 10);
    exp += 1;
  }
  const s = String(sig).padStart(digits, '0');
  for (const ch of s) out.push(BAND[Number(ch)]);
  out.push(exp === -1 ? GOLD : exp === -2 ? SILVER : BAND[Math.min(9, Math.max(0, exp))]);
  out.push(TOL_BAND[tol] ?? GOLD);
  return out;
}

const R_SCALE = { 0.125: 0.78, 0.25: 1, 0.5: 1.22, 1: 1.5, 2: 1.85 };

function resistor(c) {
  const g = new THREE.Group();
  const p = c.props;
  const wire = p.kind === 'wire' || p.ratedPower >= 5;
  if (wire) {
    // tel sargılı: beyaz seramik dikdörtgen gövde, baskılı değer
    const L = p.ratedPower >= 10 ? 1.9 : 1.6;
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf1efe9, roughness: 0.9 });
    g.add(box(L, 0.42, 0.42, bodyMat, 0, 0.36, 0));
    const lab = print([`${p.ratedPower}W ${fmtR(p.resistance)} J`], L * 0.9, 0.3, { color: '#2b2b2b' });
    lab.position.set(0, 0.575, 0);
    g.add(lab);
    axialLegs(g, 1, L / 2, 0.36);
    Object.assign(g.userData, { bodyMat, bands: new THREE.Group(), kind: 'wire' });
    return g;
  }
  const k = R_SCALE[p.ratedPower] ?? 1;
  const metalFilm = p.kind === 'metal';
  const bodyMat = new THREE.MeshStandardMaterial({ color: metalFilm ? 0x6a9fd8 : 0xd9c39a, roughness: 0.55 });
  const L = 0.62 * k;
  const R = 0.12 * k;
  // "köpek kemiği" profili: uç kapakları gövdeden biraz kalın
  const prof = [
    [-L, 0.001],
    [-L, R * 0.7],
    [-L * 0.96, R * 1.05],
    [-L * 0.72, R * 1.08],
    [-L * 0.6, R * 0.92],
    [L * 0.6, R * 0.92],
    [L * 0.72, R * 1.08],
    [L * 0.96, R * 1.05],
    [L, R * 0.7],
    [L, 0.001],
  ];
  const y = 0.3;
  const body = latheX(prof, bodyMat);
  body.position.y = y;
  g.add(body);
  const bands = new THREE.Group();
  bands.position.y = y;
  g.add(bands);
  axialLegs(g, 1, L, y);
  Object.assign(g.userData, { bodyMat, bands, L, R, metalFilm });
  drawBands(g, p);
  return g;
}

function drawBands(g, p) {
  const ud = g.userData;
  ud.bands.clear();
  const cols = bandColors(p.resistance, ud.metalFilm ? 3 : 2, p.tolerance);
  const n = cols.length;
  const xs = cols.map((_, i) => (i < n - 1 ? -ud.L * 0.62 + i * ud.L * 0.26 : ud.L * 0.62));
  cols.forEach((col, i) => {
    const r = Math.abs(xs[i]) > ud.L * 0.58 ? ud.R * 1.1 : ud.R * 0.94;
    const b = hcyl(r, ud.L * 0.11, mat(col, col === GOLD || col === SILVER ? 0.85 : 0.05, col === GOLD || col === SILVER ? 0.3 : 0.55), 24);
    b.position.x = xs[i];
    ud.bands.add(b);
  });
  ud.bandKey = `${p.resistance}|${p.tolerance}`;
}

function fmtR(v) {
  if (v >= 1e6) return `${+(v / 1e6).toPrecision(3)}M`;
  if (v >= 1e3) return `${+(v / 1e3).toPrecision(3)}K`;
  return `${+v.toPrecision(3)}R`;
}

// ---------------------------------------------------------------- kondansatörler

/** Seramik kondansatör EIA kodu (pF cinsinden 2 hane + üs): 100 nF → "104". */
export function capCode(uF) {
  const pF = uF * 1e6;
  if (!(pF > 0)) return '000';
  if (pF < 10) return `${+pF.toPrecision(2)}`.replace('.', 'R');
  let exp = Math.floor(Math.log10(pF)) - 1;
  let sig = Math.round(pF / 10 ** exp);
  if (sig >= 100) {
    sig = Math.round(sig / 10);
    exp += 1;
  }
  return `${sig}${exp}`;
}

function capacitor(c) {
  const g = new THREE.Group();
  const p = c.props;
  if (p.kind === 'film') {
    // polyester film (MKT) kutu
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xb8322a, roughness: 0.35 });
    g.add(box(1.0, 0.75, 0.42, bodyMat, 0, 0.62, 0));
    const lab = print(['MKT', `${capCode(p.capacitance)}J ${p.ratedVoltage || 100}V`], 0.9, 0.36, { color: '#f4e9d8' });
    lab.rotation.set(0, 0, 0);
    lab.position.set(0, 0.64, 0.215);
    g.add(lab);
    for (const s of [-1, 1]) g.add(wireSeg([s * 0.35, 0.25, 0], [s * 0.5, 0.12, 0], LEAD_R, LEAD), wireSeg([s * 0.5, 0.12, 0], [s * 0.5, 0, 0], LEAD_R, LEAD));
    return g;
  }
  // seramik disk: daldırma kaplama (şişkin kenar)
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd08a2c, roughness: 0.45 });
  const pts = [[0, 0.001], [0.06, 0.2], [0.1, 0.31], [0.08, 0.36], [0, 0.37]].map(([z, r]) => new THREE.Vector2(r, z));
  const half = new THREE.LatheGeometry(pts, 32);
  half.rotateX(Math.PI / 2);
  const disc = new THREE.Group();
  const a = new THREE.Mesh(half, bodyMat);
  const b = new THREE.Mesh(half, bodyMat);
  b.rotation.y = Math.PI;
  disc.add(a, b);
  disc.position.y = 0.78;
  g.add(disc);
  const code = print([capCode(p.capacitance)], 0.42, 0.2, { color: '#3b2200' });
  code.rotation.set(0, 0, 0);
  code.position.set(0, 0.8, 0.11);
  g.add(code);
  // kıvrımlı (kinked) bacaklar
  for (const s of [-1, 1]) {
    g.add(wireSeg([s * 0.12, 0.5, 0], [s * 0.12, 0.4, 0], LEAD_R, LEAD));
    g.add(wireSeg([s * 0.12, 0.4, 0], [s * 0.5, 0.25, 0], LEAD_R, LEAD));
    g.add(wireSeg([s * 0.5, 0.25, 0], [s * 0.5, 0, 0], LEAD_R, LEAD));
  }
  g.userData.label = code;
  return g;
}

function electrolytic(c) {
  const g = new THREE.Group();
  const p = c.props;
  // boyut kapasite × gerilimle büyür
  const vol = Math.max(1, p.capacitance * Math.max(6.3, p.ratedVoltage || 16));
  const r = Math.min(0.62, Math.max(0.26, 0.17 + 0.075 * Math.log10(vol)));
  const h = Math.min(2.0, Math.max(0.75, 0.45 + 0.24 * Math.log10(vol)));
  const can = new THREE.Group();
  can.position.y = 0.22;
  const label = `${fmtC(p.capacitance)}  ${p.ratedVoltage}V  105°C`;
  const sleeveTex = canvasTex(512, 256, (ctx, W, H) => {
    ctx.fillStyle = '#173b8f';
    ctx.fillRect(0, 0, W, H);
    // − şeridi
    ctx.fillStyle = '#d7dde6';
    ctx.fillRect(W * 0.62, 0, W * 0.14, H);
    ctx.fillStyle = '#173b8f';
    ctx.font = `bold ${H * 0.16}px Arial`;
    ctx.textAlign = 'center';
    for (let i = 0; i < 4; i++) ctx.fillText('−', W * 0.69, H * (0.2 + i * 0.22));
    ctx.fillStyle = '#e8ecf2';
    ctx.font = `bold ${H * 0.13}px Arial`;
    ctx.save();
    ctx.translate(W * 0.3, H * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(label, 0, 0);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, H * 0.02, W, H * 0.04);
  });
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: sleeveTex, roughness: 0.35, metalness: 0.15 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40, 1, true), bodyMat);
  body.position.y = h / 2;
  body.rotation.y = -Math.PI * 0.2; // şerit +x (katot) tarafına
  can.add(body);
  // alüminyum üst kapak ve emniyet çentikleri (K)
  const topTex = canvasTex(128, 128, (ctx, W) => {
    const gr = ctx.createRadialGradient(W / 2, W / 2, 4, W / 2, W / 2, W / 2);
    gr.addColorStop(0, '#d9dde2');
    gr.addColorStop(1, '#9ea4ab');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, W);
    ctx.strokeStyle = '#6b7178';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(W / 2, 14);
    ctx.lineTo(W / 2, W / 2);
    ctx.lineTo(W * 0.18, W * 0.78);
    ctx.moveTo(W / 2, W / 2);
    ctx.lineTo(W * 0.82, W * 0.78);
    ctx.stroke();
  });
  const top = new THREE.Mesh(new THREE.CircleGeometry(r * 0.97, 40), new THREE.MeshStandardMaterial({ map: topTex, metalness: 0.6, roughness: 0.35 }));
  top.rotation.x = -Math.PI / 2;
  top.position.y = h + 0.003;
  can.add(top);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.985, 0.025, 8, 40), bodyMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = h;
  can.add(rim);
  const bottom = cyl(r * 0.95, r * 0.95, 0.06, mat(0x222222, 0, 0.8), 32);
  bottom.position.y = 0.03;
  can.add(bottom);
  g.add(can);
  for (const s of [-1, 1]) g.add(wireSeg([s * r * 0.4, 0.25, 0], [s * 0.5, 0.14, 0], LEAD_R, LEAD), wireSeg([s * 0.5, 0.14, 0], [s * 0.5, 0, 0], LEAD_R, LEAD));
  const smoke = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const pm = new THREE.Mesh(new THREE.SphereGeometry(0.18 + i * 0.04, 10, 8), new THREE.MeshBasicMaterial({ color: 0x555555, transparent: true, opacity: 0.35, depthWrite: false }));
    pm.userData.phase = i / 6;
    smoke.add(pm);
  }
  smoke.visible = false;
  smoke.position.y = h + 0.6;
  g.add(smoke);
  Object.assign(g.userData, { can, bodyMat, smoke, sleeveColor: 0xffffff });
  return g;
}

function fmtC(uF) {
  if (uF >= 1000) return `${+(uF / 1000).toPrecision(3)}mF`;
  if (uF >= 1) return `${+uF.toPrecision(3)}µF`;
  return `${+(uF * 1000).toPrecision(3)}nF`;
}

// ---------------------------------------------------------------- LED

const LED_R = { 3: 0.15, 5: 0.25, 10: 0.5 };

function led(c) {
  const g = new THREE.Group();
  const p = c.props;
  const R = LED_R[p.size] ?? 0.25;
  const H = R * 2.1;
  const color = (LED_COLORS[p.color] || LED_COLORS.red).hex;
  const clear = p.lens === 'clear';
  const domeMat = new THREE.MeshPhysicalMaterial({
    color,
    transparent: true,
    opacity: clear ? 0.42 : 0.82,
    roughness: clear ? 0.05 : 0.45,
    transmission: 0,
    clearcoat: 1,
    emissive: color,
    emissiveIntensity: 0,
  });
  const dome = new THREE.Group();
  const baseY = 0.62;
  dome.position.y = baseY;
  const body = cyl(R, R, H, domeMat, 32);
  body.position.y = H / 2;
  dome.add(body);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  cap.position.y = H;
  dome.add(cap);
  // kenarlık (flanş) — katot tarafı düz
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.16, R * 1.16, 0.06, 32, 1, false, 0.35, Math.PI * 2 - 0.7), domeMat);
  flange.rotation.y = -Math.PI / 2;
  flange.position.y = 0.03;
  dome.add(flange);
  // iç yapı: katot örsü (büyük) ve anot direği — şeffaf lenste belirgin
  const inner = mat(0x8a8f96, 0.9, 0.3);
  const anvil = box(R * 0.55, R * 0.7, 0.04, inner, R * 0.22, R * 0.6, 0);
  const post = box(R * 0.2, R * 0.9, 0.04, inner, -R * 0.3, R * 0.55, 0);
  dome.add(anvil, post);
  g.add(dome);
  // bacaklar: anot (−x) uzun, bükülü; katot (+x) kısa
  g.add(wireSeg([-R * 0.35, baseY, 0], [-R * 0.35, 0.42, 0], LEAD_R, LEAD), wireSeg([-R * 0.35, 0.42, 0], [-0.5, 0.3, 0], LEAD_R, LEAD), wireSeg([-0.5, 0.3, 0], [-0.5, 0, 0], LEAD_R, LEAD));
  g.add(wireSeg([R * 0.35, baseY, 0], [0.5, baseY - 0.12, 0], LEAD_R, LEAD), wireSeg([0.5, baseY - 0.12, 0], [0.5, 0, 0], LEAD_R, LEAD));
  addGlow(g, { y: baseY + H * 0.6, radius: R, color, haloScale: clear ? 0.85 : 1 });
  Object.assign(g.userData, { domeMat, color, clear, glow: { y: baseY + H, color } });
  return g;
}

// ---------------------------------------------------------------- diyotlar

const DIODE_LOOK = {
  '1N4007': { len: 0.62, r: 0.16, body: 0x1a1a1a, band: 0xd6d9de, text: '#c9ccd1', glass: false },
  '1N5408': { len: 0.95, r: 0.27, body: 0x1a1a1a, band: 0xd6d9de, text: '#c9ccd1', glass: false },
  '1N4148': { len: 0.42, r: 0.1, body: 0xd9822b, band: 0x111111, text: null, glass: true },
  '1N5819': { len: 0.62, r: 0.16, body: 0x202020, band: 0xd6d9de, text: '#c9ccd1', glass: false },
  zener: { len: 0.42, r: 0.1, body: 0xc4762a, band: 0x111111, text: null, glass: true },
};

function diode(c) {
  const key = c.type === 'zener' ? 'zener' : c.type === 'schottky' ? '1N5819' : c.props.model || '1N4007';
  const L = DIODE_LOOK[key] || DIODE_LOOK['1N4007'];
  const g = new THREE.Group();
  const y = 0.3;
  const bodyMat = L.glass
    ? new THREE.MeshPhysicalMaterial({ color: L.body, transparent: true, opacity: 0.8, roughness: 0.1, clearcoat: 1 })
    : mat(L.body, 0.1, 0.45);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(L.r, L.len * 2 - 2 * L.r, 8, 24).rotateZ(Math.PI / 2), bodyMat);
  body.position.y = y;
  g.add(body);
  const band = hcyl(L.r * 1.02, L.len * 0.28, mat(L.band, 0.2, 0.5), 24);
  band.position.set(L.len * 0.68, y, 0); // katot +x
  g.add(band);
  if (L.glass) {
    const die = box(L.len * 0.5, L.r * 0.5, L.r * 0.5, mat(0x9aa0a6, 0.9, 0.3), 0, y, 0);
    g.add(die);
  }
  if (L.text) {
    const lab = print([key], L.len * 1.1, L.r * 0.9, { color: L.text, weight: 600 });
    lab.position.set(-L.len * 0.1, y + L.r + 0.002, 0);
    g.add(lab);
  }
  axialLegs(g, 1, L.len, y);
  return g;
}

// ---------------------------------------------------------------- transistör kılıfları

function to92(lines) {
  const g = new THREE.Group();
  const bodyMat = mat(0x141414, 0.05, 0.5);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.62, 32, 1, false, -Math.PI / 2, Math.PI), bodyMat);
  body.position.set(0, 0.82, 0);
  g.add(body);
  g.add(box(0.6, 0.62, 0.012, bodyMat, 0, 0.82, 0));
  const t = print(lines, 0.5, 0.36, { color: '#cfd3d8', weight: 600 });
  t.rotation.set(0, 0, 0);
  t.position.set(0, 0.84, 0.008);
  g.add(t);
  for (const x of [-0.5, 0, 0.5]) g.add(wireSeg([x * 0.36, 0.51, 0], [x * 0.36, 0.38, 0], LEAD_R, LEAD), wireSeg([x * 0.36, 0.38, 0], [x, 0.18, 0], LEAD_R, LEAD), wireSeg([x, 0.18, 0], [x, 0, 0], LEAD_R, LEAD));
  return g;
}

function to126(lines) {
  const g = new THREE.Group();
  g.add(box(0.8, 1.05, 0.26, mat(0x161616, 0.05, 0.5), 0, 0.92, 0));
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 16).rotateX(Math.PI / 2), mat(0x050505, 0, 1));
  hole.position.set(0, 1.2, 0);
  g.add(hole);
  const t = print(lines, 0.7, 0.4, { color: '#cfd3d8', weight: 600 });
  t.rotation.set(0, 0, 0);
  t.position.set(0, 0.72, 0.135);
  g.add(t);
  for (const x of [-0.5, 0, 0.5]) g.add(wireSeg([x * 0.5, 0.4, 0], [x, 0.2, 0], 0.04, LEAD), wireSeg([x, 0.2, 0], [x, 0, 0], 0.04, LEAD));
  return g;
}

function to220(lines) {
  const g = new THREE.Group();
  g.add(box(0.95, 1.0, 0.32, mat(0x121212, 0.05, 0.5), 0, 0.86, 0));
  const tab = box(0.95, 0.72, 0.1, mat(0xc7ccd2, 0.9, 0.28), 0, 1.7, -0.11);
  g.add(tab);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 20).rotateX(Math.PI / 2), mat(0x0b0e13, 0, 1));
  hole.position.set(0, 1.74, -0.11);
  g.add(hole);
  const t = print(lines, 0.85, 0.42, { color: '#d1d5db', weight: 600 });
  t.rotation.set(0, 0, 0);
  t.position.set(0, 0.9, 0.165);
  g.add(t);
  for (const x of [-0.5, 0, 0.5]) g.add(wireSeg([x * 0.5, 0.36, 0], [x * 0.5, 0.28, 0], 0.05, LEAD), wireSeg([x * 0.5, 0.28, 0], [x, 0.14, 0], 0.045, LEAD), wireSeg([x, 0.14, 0], [x, 0, 0], 0.045, LEAD));
  return g;
}

function bjtModel(c) {
  const m = BJT_MODELS[c.type];
  const key = m[c.props.model] ? c.props.model : Object.keys(m)[0];
  return { key, ...m[key] };
}

function transistor(c) {
  const m = bjtModel(c);
  return m.pkg === 'TO-126' ? to126([m.key, '·25']) : to92([m.key, 'C·331']);
}

function mosfet(c) {
  const key = NMOS_MODELS[c.props.model] ? c.props.model : 'IRLZ44N';
  return NMOS_MODELS[key].pkg === 'TO-92' ? to92([key, '·D3']) : to220([key, 'Z 412']);
}

// ---------------------------------------------------------------- piller

function batteryModel(c) {
  const m = c.props.model;
  const g = new THREE.Group();
  const leads = (y, xa, xb) => {
    g.add(wireSeg([xa, y, 0], [-1.5, y, 0], 0.04, mat(0xb91c1c, 0.1, 0.5)), wireSeg([-1.5, y, 0], [-1.5, 0, 0], 0.04, mat(0xb91c1c, 0.1, 0.5)));
    g.add(wireSeg([xb, y, 0], [1.5, y, 0], 0.04, mat(0x111111, 0.1, 0.5)), wireSeg([1.5, y, 0], [1.5, 0, 0], 0.04, mat(0x111111, 0.1, 0.5)));
  };
  if (m === '9v') {
    // dikdörtgen 9 V pil, üstte çıtçıt kontaklar (+ küçük yuvarlak, − altıgen)
    const tex = canvasTex(512, 256, (ctx, W, H) => {
      ctx.fillStyle = '#121417';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#c9772a';
      ctx.fillRect(0, 0, W * 0.32, H);
      ctx.fillStyle = '#f2f3f5';
      ctx.font = `bold ${H * 0.3}px Arial`;
      ctx.textAlign = 'center';
      ctx.fillText('9V', W * 0.66, H * 0.48);
      ctx.font = `600 ${H * 0.12}px Arial`;
      ctx.fillText('ALKALINE · 6LR61', W * 0.66, H * 0.72);
    });
    const side = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.2 });
    const plain = mat(0x121417, 0.2, 0.45);
    const blk = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.7, 1.1), [plain, plain, side, plain, plain, plain]);
    blk.position.y = 0.36;
    g.add(blk);
    const plus = cyl(0.12, 0.12, 0.14, metal(), 16);
    plus.rotation.z = Math.PI / 2;
    plus.position.set(-1.07, 0.36, 0.15);
    const minus = cyl(0.16, 0.16, 0.14, metal(), 6);
    minus.rotation.z = Math.PI / 2;
    minus.position.set(-1.07, 0.36, -0.18);
    g.add(plus, minus);
    g.add(wireSeg([-1.15, 0.36, 0.15], [-1.5, 0.36, 0.15], 0.04, mat(0xb91c1c, 0.1, 0.5)), wireSeg([-1.5, 0.36, 0.15], [-1.5, 0, 0], 0.04, mat(0xb91c1c, 0.1, 0.5)));
    g.add(wireSeg([-1.15, 0.36, -0.18], [-1.3, 0.5, -0.4], 0.04, mat(0x111111, 0.1, 0.5)), wireSeg([-1.3, 0.5, -0.4], [1.5, 0.5, -0.4], 0.04, mat(0x111111, 0.1, 0.5)), wireSeg([1.5, 0.5, -0.4], [1.5, 0, 0], 0.04, mat(0x111111, 0.1, 0.5)));
    return g;
  }
  if (m === 'cr2032') {
    const coin = cyl(0.62, 0.62, 0.16, mat(0xc7ccd2, 0.9, 0.25), 48);
    coin.position.y = 0.12;
    g.add(coin);
    const t = print(['CR2032', '3V'], 0.8, 0.45, { color: '#3b4048', weight: 700 });
    t.position.set(0, 0.205, 0);
    g.add(t);
    leads(0.12, -0.6, 0.55);
    return g;
  }
  if (m === 'pack4aa') {
    g.add(box(2.6, 0.5, 1.6, mat(0x1b1c1f, 0.05, 0.6), 0, 0.25, 0));
    for (let i = 0; i < 4; i++) {
      const cell = hcyl(0.17, 2.1, mat(i % 2 ? 0xc9772a : 0x151618, 0.3, 0.45), 20);
      cell.position.set(0, 0.55, -0.55 + i * 0.37);
      g.add(cell);
    }
    leads(0.3, -1.3, 1.3);
    return g;
  }
  // silindirik hücre: AA / AAA / Li-ion 18650 / özel
  const liion = m === 'liion';
  const aaa = m === 'aaa';
  const len = liion ? 2.3 : aaa ? 1.6 : 1.85;
  const r = liion ? 0.36 : aaa ? 0.21 : 0.28;
  // silindir dokusunda u = çevre, v = boy: yazıyı boy yönünde (dikey) çiz
  const tex = canvasTex(256, 512, (ctx, W, H) => {
    ctx.fillStyle = liion ? '#1e7a4c' : '#141518';
    ctx.fillRect(0, 0, W, H);
    if (!liion) {
      ctx.fillStyle = '#c9772a';
      ctx.fillRect(0, H * 0.7, W, H * 0.3);
    }
    for (const u of [0.25, 0.75]) {
      ctx.save();
      ctx.translate(W * u, H / 2);
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = liion ? '#e8f5ee' : '#f2f3f5';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `bold ${W * 0.13}px Arial`;
      ctx.fillText(liion ? '18650  3.7V  3000mAh' : m === 'custom' ? `${c.props.voltage}V` : aaa ? '1.5V  AAA' : '1.5V  AA', 0, 0);
      ctx.restore();
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  const bodyMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.25 });
  const geo = new THREE.CylinderGeometry(r, r, len, 40, 1, true);
  geo.rotateZ(Math.PI / 2);
  const body = new THREE.Mesh(geo, bodyMat);
  body.rotation.x = -Math.PI * 0.35;
  body.position.y = r + 0.02;
  g.add(body);
  const capR = hcyl(r * 0.98, 0.04, metal(), 32);
  capR.position.set(len / 2, r + 0.02, 0);
  const capL = hcyl(r * 0.98, 0.04, metal(), 32);
  capL.position.set(-len / 2, r + 0.02, 0);
  const nub = hcyl(r * 0.36, 0.1, metal(), 20);
  nub.position.set(-len / 2 - 0.06, r + 0.02, 0); // + uç (−x)
  g.add(capR, capL, nub);
  // yuva (klips)
  g.add(box(len + 0.3, 0.06, r * 1.6, mat(0x1b1c1f, 0.05, 0.6), 0, 0.03, 0));
  for (const s of [-1, 1]) g.add(box(0.05, r * 1.3, r * 1.2, metal(), s * (len / 2 + 0.13), r * 0.65, 0));
  leads(r + 0.02, -len / 2 - 0.15, len / 2 + 0.15);
  return g;
}

// ---------------------------------------------------------------- buton, potansiyometre

function tactile() {
  const g = new THREE.Group();
  g.add(box(1.0, 0.26, 1.0, mat(0x1b1c1f, 0.05, 0.6), 0, 0.2, 0));
  const frame = box(1.02, 0.04, 1.02, mat(0xc7ccd2, 0.9, 0.3), 0, 0.35, 0);
  g.add(frame);
  const capG = new THREE.Group();
  capG.position.y = 0.55;
  const capm = cyl(0.3, 0.32, 0.28, mat(0x2b2f36, 0.1, 0.5), 32);
  capm.position.y = -0.05;
  capG.add(capm);
  g.add(capG);
  for (const sx of [-1, 1]) for (const sz of [-0.38, 0.38]) g.add(wireSeg([sx * 0.42, 0.2, sz], [sx * 1, 0.12, sz * 0.15], 0.035, LEAD), wireSeg([sx * 1, 0.12, sz * 0.15], [sx * 1, 0, 0], 0.035, LEAD));
  g.userData.capG = capG;
  return g;
}

function potentiometer(c) {
  const g = new THREE.Group();
  if (c.props.style === 'trimmer') {
    g.add(box(1.1, 0.5, 1.0, mat(0x1d4fbf, 0.1, 0.45), 0, 0.4, -0.35));
    const knob = new THREE.Group();
    knob.position.set(0, 0.68, -0.35);
    knob.add(cyl(0.34, 0.34, 0.08, mat(0xf2f2f2, 0.1, 0.5), 32));
    knob.add(box(0.5, 0.05, 0.08, mat(0x333333, 0, 0.7), 0, 0.05, 0), box(0.08, 0.05, 0.5, mat(0x333333, 0, 0.7), 0, 0.05, 0));
    g.add(knob);
    const t = print(['103'], 0.5, 0.18, { color: '#e8edf8' });
    t.rotation.set(0, 0, 0);
    t.position.set(0, 0.4, 0.152);
    g.add(t);
    for (const x of [-1, 0, 1]) g.add(wireSeg([x * 0.4, 0.2, -0.1], [x, 0.1, 0], 0.035, LEAD), wireSeg([x, 0.1, 0], [x, 0, 0], 0.035, LEAD));
    g.userData.knob = knob;
    return g;
  }
  // döner: metal gövde + yivli mil + plastik düğme
  const housing = cyl(0.62, 0.62, 0.36, mat(0xa9afb6, 0.85, 0.3), 32);
  housing.position.set(0, 0.42, -0.65);
  g.add(housing);
  const bush = cyl(0.2, 0.2, 0.22, mat(0xc9a227, 0.9, 0.25), 20);
  bush.position.set(0, 0.71, -0.65);
  g.add(bush);
  const knob = new THREE.Group();
  knob.position.set(0, 1.0, -0.65);
  const kn = cyl(0.42, 0.46, 0.36, mat(0x16181b, 0.1, 0.55), 24);
  knob.add(kn);
  for (let i = 0; i < 24; i++) {
    const rib = box(0.04, 0.34, 0.05, mat(0x22252a, 0.1, 0.55), 0, 0, 0);
    const a = (i / 24) * Math.PI * 2;
    rib.position.set(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45);
    rib.rotation.y = -a;
    knob.add(rib);
  }
  knob.add(box(0.05, 0.02, 0.3, mat(0xf2f2f2, 0, 0.5), 0, 0.19, -0.2));
  g.add(knob);
  for (const x of [-1, 0, 1]) g.add(wireSeg([x * 0.35, 0.3, -0.1], [x * 0.35, 0.25, -0.05], 0.04, LEAD), wireSeg([x * 0.35, 0.25, -0.05], [x, 0.12, 0], 0.04, LEAD), wireSeg([x, 0.12, 0], [x, 0, 0], 0.04, LEAD));
  g.userData.knob = knob;
  return g;
}

// ---------------------------------------------------------------- DIP entegre baskısı

const IC_TEXT = {
  ne555: ['NE555P', '2347 ⋅ 9A'], lm358: ['LM358N', '2341'], hc00: ['74HC00N', 'HC00 2338'], hc08: ['74HC08N', '2336'], hc32: ['74HC32N', '2340'],
  hc86: ['74HC86N', '2342'], hc04: ['74HC04N', '2339'], hc595: ['74HC595N', '2345'], pc817: ['PC817', 'C 349'], cd4017: ['CD4017BE', '2329'],
  hc74: ['74HC74N', '2344'], l293d: ['L293D', '2318 ⋅ MYS'],
};

function dip(c) {
  const g = new THREE.Group();
  const terms = localTerminals(c);
  const xs = terms.map((t) => t.x);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const len = x1 - x0 + 0.5;
  const cx = (x0 + x1) / 2;
  const body = mat(0x17181b, 0.05, 0.55);
  g.add(box(len, 0.4, 2.3, body, cx, 0.56, 0));
  // kenar pahı
  g.add(box(len - 0.06, 0.04, 2.36, mat(0x1d1f23, 0.05, 0.5), cx, 0.38, 0));
  const notch = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 16, 1, false, 0, Math.PI), mat(0x050505, 0, 1));
  notch.rotation.y = -Math.PI / 2;
  notch.position.set(x0 - 0.25, 0.765, 0);
  g.add(notch);
  const dot = cyl(0.07, 0.07, 0.01, mat(0x3a3d43, 0, 1), 12);
  dot.position.set(x0 + 0.02, 0.765, 0.72);
  g.add(dot);
  const lines = IC_TEXT[c.type] || [c.type.toUpperCase()];
  const t = print(lines, Math.min(len - 0.3, 3.2), 0.8, { color: '#c3c7cd', weight: 600 });
  t.position.set(cx + 0.1, 0.768, -0.05);
  g.add(t);
  for (const tt of terms) {
    const zEdge = Math.sign(tt.z) * 1.15;
    g.add(box(0.14, 0.04, Math.abs(tt.z) - 1.15 + 0.06, LEAD, tt.x, 0.44, (tt.z + zEdge) / 2));
    g.add(box(0.14, 0.12, 0.04, LEAD, tt.x, 0.36, tt.z));
    g.add(box(0.07, 0.32, 0.035, LEAD, tt.x, 0.14, tt.z));
  }
  return mergeStatic(g);
}

// ---------------------------------------------------------------- kayıt

export const MODELS = {
  resistor: {
    build: resistor,
    update(obj, c, r) {
      const ud = obj.userData;
      if (ud.L && ud.bandKey !== `${c.props.resistance}|${c.props.tolerance}`) drawBands(obj, c.props);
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
      // temel güncelleme gövde rengini maviye çevirir; doku kullandığımız için beyaza döndür
      if (!c.props.blown) obj.userData.bodyMat.color.set(0xffffff);
    },
  },
  led: { build: led, update: BASE.led.update },
  diode: { build: diode },
  schottky: { build: diode },
  zener: { build: diode },
  npn: { build: transistor },
  pnp: { build: transistor },
  nmos: { build: mosfet },
  battery: { build: batteryModel },
  button: { build: tactile, update: BASE.button.update },
  potentiometer: { build: potentiometer, update: BASE.potentiometer.update },
  ne555: { build: dip },
  lm358: { build: dip },
  hc00: { build: dip },
  hc08: { build: dip },
  hc32: { build: dip },
  hc86: { build: dip },
  hc04: { build: dip },
  hc595: { build: dip },
  pc817: { build: dip },
  cd4017: { build: dip },
  hc74: { build: dip },
  l293d: { build: dip },
};

void blackPlastic;
