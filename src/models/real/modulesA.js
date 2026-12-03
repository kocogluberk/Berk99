// Gerçek ölçülü modeller (modulesA): servo, LCD, HC-SR04, DHT11, PIR, NeoPixel, joystick, step motor,
// toprak nemi, OLED, tuş takımı, enkoder, IR alıcı, TM1637, MAX7219, MPU6050, HC-05, MQ-2, ses ve yağmur modülleri.
// Ölçüler üretici datasheet'lerinden ve gerçek kartların ölçümünden (mm); terminal konumları parça tanımlarından alınır.
// Hareketsiz alt ağlar malzemeye göre birleştirilir (çok modüllü sahnelerde çizim çağrısı az kalsın).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mm, M, MASK, pbr, at, rbox, cylY, lathe, extrudeXZ, roundRectPts, canvasTex, decal, printText, pcb, silkText, silkRect, silkPad, trace, headerDown, smd, crystalHC49 } from './kit.js';
import { screen } from '../common.js';
import { localTerminals } from '../../parts/index.js';
import { KEYPAD_KEYS, NEC_KEYS } from '../../parts/modules2.js';
import { MODELS as EXTRA } from '../extra.js';
import { MODELS as MOD2 } from '../modules2.js';

const T = (c) => localTerminals(c).map((p) => [p.x, p.z]);
const HB = mm(2.5); // başlık plastiği yüksekliği: kart alt yüzü
const PT = mm(1.6); // FR-4 kalınlığı
const TOP = HB + PT;

// ---------------------------------------------------------------- ortak yardımcılar

/** Statik grubu malzemeye göre tek ağlara birleştirir (userData.keep, saydam ve çok malzemeli ağlar ayrı kalır) */
function bake(s) {
  s.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(s.matrixWorld).invert();
  const buckets = new Map();
  s.traverse((o) => {
    if (!o.isMesh || o.userData.keep || Array.isArray(o.material) || o.material.transparent) return;
    if (!buckets.has(o.material)) buckets.set(o.material, []);
    buckets.get(o.material).push(o);
  });
  const mtx = new THREE.Matrix4();
  for (const [mat, list] of buckets) {
    if (list.length < 2) continue;
    const geos = list.map((m) => {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (!g.attributes.normal) g.computeVertexNormals();
      g.clearGroups();
      return g.applyMatrix4(mtx.multiplyMatrices(inv, m.matrixWorld));
    });
    const merged = mergeGeometries(geos, false);
    if (!merged) continue;
    for (const m of list) m.parent.remove(m);
    s.add(new THREE.Mesh(merged, mat));
  }
  return s;
}

function every(ud, dt, period, fn) {
  ud._t = (ud._t || 0) + dt;
  if (ud._t < period && ud._drawn) return;
  ud._t = 0;
  ud._drawn = true;
  fn();
}

/** Kanvas boyutu sınırı: büyük kartlarda doku 1024 pikseli aşmasın */
const pxFor = (w, d, max = 1024) => Math.min(140, max / Math.max(w, d));

/** Işık alan, kanvasla boyanmış yatay yüzey (etiket, maske, membran baskısı). draw(ctx, S) — S pcb ile aynı dönüşüm */
function facePlane(w, d, draw, { px, rough = 0.5, metal = 0, max = 512 } = {}) {
  const p = px ?? Math.min(140, max / Math.max(w, d));
  const S = { px: p, w, d, x: (u) => (u + w / 2) * p, z: (u) => (u + d / 2) * p, r: (u) => u * p, silk: '#f2f2ee', padCol: '#d4d7dc' };
  const tex = canvasTex(w * p, d * p, (ctx) => draw(ctx, S));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: rough, metalness: metal, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  m.rotation.x = -Math.PI / 2;
  m.userData.keep = true;
  return m;
}

/** Yumuşak eğri boyunca yuvarlak kablo (Catmull-Rom) */
function cable(points, r, mat, seg = 40) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  return new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r, 6, false), mat);
}

/** Durum LED'i (0805/0603): sabit gövde statik gruba, renkli kubbe dinamik malzemeyle ana gruba */
function ledSmd(s, g, x, y, z, color, { rot = 0, size = 0.8 } = {}) {
  const body = rbox(mm(2 * size), mm(0.45), mm(1.25 * size), pbr(0xeee7d2, { rough: 0.5 }), mm(0.05));
  body.rotation.y = rot;
  s.add(at(body, x, y + mm(0.22), z));
  const m = new THREE.MeshStandardMaterial({ color: 0xd9d2c4, emissive: color, emissiveIntensity: 0, roughness: 0.25 });
  const lens = rbox(mm(1.3 * size), mm(0.35), mm(1.0 * size), m, mm(0.1));
  lens.rotation.y = rot;
  g.add(at(lens, x, y + mm(0.6), z));
  return { m, color, lens };
}
function setLed(l, on, k = 2.2) {
  if (!l) return;
  l.m.emissiveIntensity = on ? k : 0;
  l.m.color.setHex(on ? l.color : 0xd9d2c4);
}

/** 0805 direnç/kondansatör (kalaylı uçlu); tür: 'r' siyah, 'c' kahverengi */
function chip0805(s, x, z, y, kind = 'r', rot = 0) {
  s.add(smd('chip', x, z, y, { w: 2, d: 1.25, h: 0.5, color: kind === 'r' ? 0x17181a : 0xa87d52, rot }));
}

/**
 * Modül kartı: tek sıra erkek başlık terminallerde (pinler aşağı), kart başlığın üstünde ve terminallerin arkasında (−z).
 * edge: pin sırasının kartın ön kenarına uzaklığı. Dönüş: { s (statik), cx, cz, top, loc (kart yerel pin konumları), P(x,z) }
 */
function board(c, w, d, { color = 'blue', edge = mm(2.5), holes = [], draw, labels, labelDz = -mm(2.4), labelH = 1.05, labelRot = 0, solderTop = true, finish } = {}) {
  const pins = T(c);
  const xs = pins.map((p) => p[0]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cz = edge - d / 2;
  const loc = pins.map(([x, z]) => [x - cx, z - cz]);
  const s = new THREE.Group();
  const pc = pcb(w, d, {
    color,
    finish,
    holes,
    px: pxFor(w, d),
    draw(ctx, S) {
      loc.forEach(([x, z], i) => silkPad(ctx, S, x, z, 0.85, i === 0));
      if (labels) loc.forEach(([x, z], i) => silkText(ctx, S, labels[i], x, z + labelDz, labelH, { rot: labelRot, align: labelRot ? 'left' : 'center' }));
      draw?.(ctx, S, loc);
    },
  });
  pc.position.set(cx, HB, cz);
  s.add(pc);
  s.add(headerDown(pins, HB));
  if (solderTop) for (const [x, z] of pins) s.add(at(cylY(mm(0.4), mm(0.95), mm(0.6), M.solder(), 10), x, TOP + mm(0.3), z));
  return { s, cx, cz, top: TOP, loc, w, d, P: (lx, lz) => [cx + lx, cz + lz] };
}

/** 3296W çok turlu trimpot: mavi gövde 9,5 × 4,8 × 10 mm, üstte pirinç ayar vidası */
function pot3296(s, x, z, y, rot = 0) {
  const g = new THREE.Group();
  g.add(at(rbox(mm(9.5), mm(10), mm(4.8), pbr(0x1f55c8, { rough: 0.45 }), mm(0.35)), 0, mm(5), 0));
  g.add(at(cylY(mm(1.1), mm(1.1), mm(0.8), M.brass(), 16), mm(3.2), mm(10.2), 0));
  g.add(at(rbox(mm(1.9), mm(0.3), mm(0.35), pbr(0x3a2f18, { rough: 0.6 }), 0), mm(3.2), mm(10.62), 0));
  const t = printText(['103'], mm(4), mm(2), { color: '#f1f1ee', opacity: 0.9 });
  g.add(at(t, -mm(1.6), mm(10.01), 0));
  g.position.set(x, y, z);
  g.rotation.y = rot;
  s.add(g);
}

/** SOIC/SOT kılıfları (smd sarmalayıcı, yerel kart koordinatı) */
const ic = (B, kind, lx, lz, opts) => {
  const [x, z] = B.P(lx, lz);
  return smd(kind, x, z, B.top, opts);
};

/** Telli bacaklı DIP gövde (yalnız görünüm): n bacak, uzun eksen x */
function dipBody(s, n, x, z, y, marking) {
  const L = mm((n / 2) * 2.54 + 0.6);
  s.add(at(rbox(L, mm(3.3), mm(6.35), M.epoxy(), mm(0.35)), x, y + mm(0.6) + mm(1.65), z));
  s.add(at(cylY(mm(0.8), mm(0.8), mm(0.2), pbr(0x0d0d0f, { rough: 0.8 }), 16), x - L / 2 + mm(0.1), y + mm(3.85), z));
  for (let i = 0; i < n / 2; i++) {
    for (const sz of [-1, 1]) {
      const lx = x + (i - (n / 2 - 1) / 2) * mm(2.54);
      s.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(1.2), mm(0.25), mm(0.9)), M.tin()), lx, y + mm(2), z + sz * mm(3.55)));
      s.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.5), mm(2), mm(0.25)), M.tin()), lx, y + mm(1), z + sz * mm(3.95)));
    }
  }
  if (marking) {
    const t = printText(marking, L * 0.8, mm(4), { color: '#c9cbd0', opacity: 0.85 });
    s.add(at(t, x, y + mm(3.91), z));
  }
}

let _mesh = null;
/** İnce tel örgü dokusu (ultrasonik transdüser ve gaz sensörü kapağı) */
function meshTex() {
  if (_mesh) return _mesh;
  _mesh = canvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#1b1d21';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#b8bec6';
    ctx.lineWidth = 1.6;
    for (let i = 0; i <= 128; i += 5) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 128);
      ctx.moveTo(0, i);
      ctx.lineTo(128, i);
      ctx.stroke();
    }
  });
  _mesh.wrapS = _mesh.wrapT = THREE.RepeatWrapping;
  return _mesh;
}
const meshMat = (rep = 2) => {
  const key = `mesh${rep}`;
  if (meshMat[key]) return meshMat[key];
  const t = meshTex().clone();
  t.repeat.set(rep, rep);
  t.needsUpdate = true;
  meshMat[key] = new THREE.MeshStandardMaterial({ map: t, metalness: 0.6, roughness: 0.45 });
  return meshMat[key];
};

// ---------------------------------------------------------------- SG90 servo

// TowerPro SG90: gövde 22,5 × 12,2 mm, kulaklarla 32,3 mm; gövde 22,7 mm + dişli kulesi; kulak kalınlığı 2,5 mm
function servo(c) {
  const g = new THREE.Group();
  const s = new THREE.Group();
  const pins = T(c);
  const blue = pbr(0x2b63d6, { rough: 0.3, clearcoat: 0.5 });
  const dark = pbr(0x0c0d10, { rough: 0.8 });
  const zb = -mm(30);
  const L = mm(22.5);
  const D = mm(12.2);
  const sx = -L / 2 + mm(5.9); // çıkış mili gövde ucundan 5,9 mm
  s.add(at(rbox(L - mm(0.25), mm(4.6), D - mm(0.25), blue, mm(0.7)), 0, mm(2.3), zb));
  s.add(at(rbox(L, mm(11.2), D, blue, mm(0.5)), 0, mm(10.2), zb));
  s.add(at(rbox(mm(32.3), mm(2.5), D, blue, mm(0.5)), 0, mm(17.05), zb));
  s.add(at(rbox(L - mm(0.25), mm(4.4), D - mm(0.25), blue, mm(0.6)), 0, mm(20.5), zb));
  // vida delikli kulaklar (yarık kenara açılır)
  for (const k of [-1, 1]) {
    s.add(at(cylY(mm(1), mm(1), mm(2.6), dark, 12), k * mm(13.8), mm(17.05), zb));
    s.add(at(rbox(mm(2.4), mm(2.6), mm(0.9), dark, 0), k * mm(15.1), mm(17.05), zb));
  }
  // dişli kulesi + ikinci dişli göbeği
  s.add(at(cylY(mm(5.9), mm(5.9), mm(3.8), blue, 32), sx, mm(24.6), zb));
  s.add(at(cylY(mm(2.8), mm(2.8), mm(2.2), blue, 20), sx + mm(7.2), mm(23.8), zb));
  s.add(at(cylY(mm(2.35), mm(2.35), mm(2.4), pbr(0xf1f1ec, { rough: 0.5 }), 18), sx, mm(27.6), zb));
  // alt kapak vidaları
  // kablo çıkışı (gerilim tutucu)
  s.add(at(rbox(mm(1.6), mm(2.2), mm(4.2), blue, mm(0.4)), L / 2 + mm(0.6), mm(5.6), zb));
  // etiket (ön yüz)
  const st = decal(mm(20), mm(9.6), (ctx, W, H) => {
    ctx.fillStyle = 'rgba(16,30,80,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f4f6ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `italic 800 ${H * 0.3}px Arial`;
    ctx.fillText('TowerPro', W / 2, H * 0.27, W * 0.92);
    ctx.font = `700 ${H * 0.2}px Arial`;
    ctx.fillText('MICRO SERVO 9g', W / 2, H * 0.58, W * 0.92);
    ctx.font = `800 ${H * 0.22}px Arial`;
    ctx.fillText('SG90', W / 2, H * 0.84);
  });
  st.position.set(0, mm(10.2), zb + D / 2 + mm(0.03));
  s.add(st);
  // dişi JR konnektör (3 × 2,54 mm) ve altındaki erkek başlık
  s.add(headerDown(pins, HB, { above: mm(5) }));
  const cxp = (pins[0][0] + pins[2][0]) / 2;
  s.add(at(rbox(mm(7.9), mm(14), mm(2.9), M.black(), mm(0.3)), cxp, HB + mm(7), 0));
  s.add(at(rbox(mm(7.9), mm(0.6), mm(3.3), M.black(), mm(0.2)), cxp, HB + mm(12.5), 0));
  for (const [x] of pins) s.add(at(rbox(mm(1.2), mm(2.2), mm(0.2), pbr(0x2a2b30, { rough: 0.7 }), 0), x, HB + mm(4), mm(1.5)));
  // yassı 3 damarlı kablo: kahverengi (GND), kırmızı (+), turuncu (sinyal)
  const cols = [0x6a3b1f, 0xc9231d, 0xf08a1c];
  pins.forEach(([x], i) => {
    const o = (i - 1) * mm(1.05);
    const pts = [
      [L / 2 + mm(1), mm(5.6), zb + o],
      [L / 2 + mm(5), mm(4.2), zb + o],
      [L / 2 + mm(7.5), mm(1.2), zb * 0.6 + o],
      [mm(8) + x * 0.5, mm(1.4), -mm(11) + o * 0.5],
      [x, mm(9), -mm(5.5)],
      [x, mm(21), -mm(1.2)],
      [x, mm(16.4), 0],
    ];
    s.add(cable(pts, mm(0.55), pbr(cols[i], { rough: 0.45 }), 56));
  });
  g.add(bake(s));
  // çıkış kolu (tek kollu beyaz horn): göbek Ø7, kol 16 mm, 6 delik
  const horn = new THREE.Group();
  horn.position.set(sx, mm(28.2), zb);
  const wm = pbr(0xf4f4ef, { rough: 0.5 });
  horn.add(at(cylY(mm(3.5), mm(3.5), mm(3.8), wm, 24), 0, mm(1.9), 0));
  const arm = [];
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI / 2 + (i / 10) * Math.PI;
    arm.push([Math.cos(a) * mm(3.5), Math.sin(a) * mm(3.5)]);
  }
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI / 2 + (i / 8) * Math.PI;
    arm.push([mm(16) + Math.cos(a) * mm(2), Math.sin(a) * mm(2)]);
  }
  const armM = extrudeXZ(arm, mm(1.5), wm);
  armM.position.y = mm(2.3);
  horn.add(armM);
  for (let i = 0; i < 6; i++) horn.add(at(cylY(mm(0.45), mm(0.45), mm(0.05), dark, 8), mm(6 + i * 2), mm(3.83), 0));
  horn.add(at(cylY(mm(1.6), mm(1.6), mm(0.2), dark, 16), 0, mm(3.75), 0));
  horn.add(at(cylY(mm(1.1), mm(1.1), mm(0.3), M.steel(), 16), 0, mm(3.85), 0));
  g.add(bake(horn));
  g.userData.horn = horn;
  return g;
}

// ---------------------------------------------------------------- 16×2 / 20×4 LCD + PCF8574 I2C sırt kartı

const LCD_DIM = {
  16: { w: 80, d: 36, bw: 71.3, bd: 26.4, vw: 64.5, vd: 16.4, aw: 56.2, ad: 11.5, hx: 37.5, hz: 15.5, pin1: -32 },
  20: { w: 98, d: 60, bw: 97, bd: 40, vw: 76, vd: 25.2, aw: 70.4, ad: 20.8, hx: 46.5, hz: 27.5, pin1: -38 },
};

function lcd(c) {
  const g = new THREE.Group();
  const s = new THREE.Group();
  const wide = c.props.cols === 20;
  const D = LCD_DIM[wide ? 20 : 16];
  const pins = T(c);
  const xs = pins.map((p) => p[0]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  // sırt kartı (42 × 19 mm, siyah): 4 pinli I2C başlığı ön kenarda, LCD'nin altından 6 mm taşar
  const bw = mm(42);
  const bd = mm(19);
  const bcz = mm(2.5) - bd / 2;
  const back = pcb(bw, bd, {
    color: 'black',
    px: pxFor(bw, bd),
    draw(ctx, S) {
      const names = ['GND', 'VCC', 'SDA', 'SCL'];
      pins.forEach(([x], i) => {
        silkPad(ctx, S, x - cx, -bcz, 0.85, i === 0);
        silkText(ctx, S, names[i], x - cx, -bcz - mm(2.3), 0.9);
      });
      silkPad(ctx, S, mm(12), -bcz, 0.8, true);
      silkPad(ctx, S, mm(14.54), -bcz, 0.8);
      silkText(ctx, S, 'LED', mm(13.3), -bcz - mm(2.3), 0.9);
      silkText(ctx, S, 'I2C', -mm(14), -bcz - mm(1.4), 1.1);
    },
  });
  back.position.set(cx, HB, bcz);
  s.add(back);
  s.add(headerDown(pins, HB));
  for (const [x, z] of pins) s.add(at(cylY(mm(0.4), mm(0.95), mm(0.6), M.solder(), 10), x, TOP + mm(0.3), z));
  // arka ışık köprüsü (jumper)
  for (const dx of [12, 14.54]) s.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.64), mm(7), mm(0.64)), M.gold()), cx + mm(dx), TOP + mm(2.5), 0));
  s.add(at(rbox(mm(5.1), mm(5.8), mm(2.5), M.black(), mm(0.3)), cx + mm(13.27), TOP + mm(3.6), 0));
  s.add(smd('soic', cx, bcz - mm(3), TOP, { w: 10, d: 7.5, h: 1.5, n: 16, marking: ['PCF8574T'] }));
  s.add(at(rbox(bw - mm(2), mm(2.5), mm(2.5), M.nylon(), mm(0.3)), cx, TOP + mm(1.25), bcz - bd / 2 + mm(1.6)));
  // LCD kartı: yeşil, 4 montaj deliği, üst kenarda 16 lehim pedi
  const ly = TOP + mm(2.5);
  const W = mm(D.w);
  const Dd = mm(D.d);
  const lz = -mm(3.5) - Dd / 2;
  const holes = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) holes.push([sx * mm(D.hx), sz * mm(D.hz), mm(1.25)]);
  const padZ = -Dd / 2 + mm(2.5);
  const lp = pcb(W, Dd, {
    color: 'green',
    holes,
    px: pxFor(W, Dd),
    draw(ctx, S) {
      for (let i = 0; i < 16; i++) silkPad(ctx, S, mm(D.pin1 + i * 2.54), padZ, 0.9, i === 0);
      silkText(ctx, S, '1', mm(D.pin1 - 2.4), padZ, 1.3);
      silkText(ctx, S, '16', mm(D.pin1 + 15 * 2.54 + 3), padZ, 1.3);
      silkRect(ctx, S, 0, 0, mm(D.bw + 1.2), mm(D.bd + 1.2), 0.2);
      silkText(ctx, S, wide ? 'LCD2004A' : 'LCD1602A', W / 2 - mm(9), Dd / 2 - mm(2.2), 1.4);
      trace(ctx, S, [[mm(D.pin1), padZ], [mm(D.pin1), padZ + mm(3)], [mm(D.pin1 + 20), padZ + mm(3)]], 0.3);
    },
  });
  lp.position.set(cx, ly, lz);
  s.add(lp);
  const ltop = ly + PT;
  for (let i = 0; i < 16; i++) s.add(at(cylY(mm(0.4), mm(1.0), mm(0.6), M.solder(), 10), cx + mm(D.pin1 + i * 2.54), ltop + mm(0.3), lz + padZ));
  // arka ışık LED tırnakları (A, K)
  for (const dz of [-2.2, 2.2]) s.add(at(rbox(mm(2.2), mm(0.6), mm(3), M.solder(), mm(0.2)), cx + mm(D.bw / 2 + 2.2), ltop + mm(0.3), lz + mm(dz)));
  // metal çerçeve (kalaylı sac): pencere = görüş alanı
  const bezH = mm(7);
  const bez = extrudeXZ(roundRectPts(mm(D.bw), mm(D.bd), mm(0.8)), bezH, pbr(0xc3c8ce, { metal: 0.85, rough: 0.32 }), [roundRectPts(mm(D.vw + 1), mm(D.vd + 1), mm(0.4)).reverse()]);
  bez.position.set(cx, ltop, lz);
  s.add(bez);
  // kenar sabitleme tırnakları
  for (const sx of [-1, 1]) s.add(at(rbox(mm(3), mm(1.2), mm(0.6), pbr(0xc3c8ce, { metal: 0.85, rough: 0.32 }), 0), cx + sx * mm(D.bw / 3), ltop + mm(0.6), lz + mm(D.bd / 2 + 0.3)));
  // iç siyah çerçeve (görüş alanı ile metal pencere arası)
  s.add(at(rbox(mm(D.vw + 1), mm(5.2), mm(D.vd + 1), pbr(0x101214, { rough: 0.7 }), 0), cx, ltop + mm(2.6), lz));
  g.add(bake(s));
  const disp = screen(mm(D.vw), mm(D.vd), 512);
  disp.position.set(cx, ltop + mm(5.25), lz);
  disp.userData.keep = true;
  g.add(disp);
  g.add(at(rbox(mm(D.vw), mm(0.2), mm(D.vd), M.glass(), 0), cx, ltop + mm(5.45), lz));
  Object.assign(g.userData, { disp, lcdDim: D });
  return g;
}

function lcdUpdate(obj, c, r, dt) {
  every(obj.userData, dt, 0.15, () => {
    const D = obj.userData.lcdDim;
    const cols = c.props.cols === 20 ? 20 : 16;
    const n = cols === 20 ? 4 : 2;
    const rows = r?.rows?.length ? r.rows : null;
    const lines = rows ? rows.slice(0, n).map((l) => String(l).padEnd(cols).slice(0, cols)) : Array(n).fill(' '.repeat(cols));
    const lit = !!r?.bl;
    obj.userData.disp.userData.draw((ctx, w, h) => {
      const gr = ctx.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, lit ? '#3a6bff' : '#152246');
      gr.addColorStop(1, lit ? '#2149e0' : '#101a38');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
      // etkin alan: görüş alanı içinde ortalı
      const ax = ((D.vw - D.aw) / 2 / D.vw) * w;
      const ay = ((D.vd - D.ad) / 2 / D.vd) * h;
      const aw = (D.aw / D.vw) * w;
      const ah = (D.ad / D.vd) * h;
      const cw = aw / cols;
      const ch = ah / n;
      ctx.font = `bold ${Math.round(ch * 0.86)}px ui-monospace, "Courier New", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      lines.forEach((l, i) => {
        for (let k = 0; k < cols; k++) {
          const x = ax + cw * k;
          const y = ay + ch * i;
          ctx.fillStyle = lit ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.04)';
          ctx.fillRect(x + cw * 0.06, y + ch * 0.05, cw * 0.88, ch * 0.9);
          if (l[k] && l[k] !== ' ') {
            ctx.fillStyle = lit ? '#f3f6ff' : 'rgba(205,214,240,0.55)';
            ctx.fillText(l[k], x + cw / 2, y + ch * 0.53, cw * 0.95);
          }
        }
      });
    });
  });
}

// ---------------------------------------------------------------- HC-SR04 ultrasonik mesafe sensörü

// 45 × 20 × 1,6 mm mavi kart dik durur; Ø16 mm transdüserler 12 mm öne (−z) çıkar, 4 pin alt kenardan aşağı.
function hcsr04(c) {
  const g = new THREE.Group();
  const s = new THREE.Group();
  const pins = T(c);
  const xs = pins.map((p) => p[0]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const W = mm(45);
  const H = mm(20);
  const y0 = mm(4);
  const yc = y0 + H / 2;
  const zBack = -mm(1.25);
  const zFront = zBack - PT;
  const pinY = mm(6.5);
  const lzPin = -(pinY - yc); // kart yerel z (aşağı +)
  const pc = pcb(W, H, {
    color: 'blue',
    px: pxFor(W, H),
    holes: [[-W / 2 + mm(1.8), -H / 2 + mm(1.8), mm(0.8)], [W / 2 - mm(1.8), -H / 2 + mm(1.8), mm(0.8)], [-W / 2 + mm(1.8), H / 2 - mm(1.8), mm(0.8)], [W / 2 - mm(1.8), H / 2 - mm(1.8), mm(0.8)]],
    draw(ctx, S) {
      const names = ['Vcc', 'Trig', 'Echo', 'Gnd'];
      pins.forEach(([x], i) => {
        silkPad(ctx, S, x - cx, lzPin, 0.85, i === 0);
        silkText(ctx, S, names[i], x - cx, lzPin - mm(2.6), 0.8, { family: 'Arial Narrow, Arial, sans-serif' });
      });
      for (const k of [-1, 1]) for (const d of [-1.6, 1.6]) silkPad(ctx, S, k * mm(13.5) + mm(d), -mm(6.8), 0.8);
      trace(ctx, S, [[-mm(18), mm(1)], [-mm(6), mm(1)], [-mm(6), -mm(5)], [mm(6), -mm(5)]], 0.3);
      trace(ctx, S, [[mm(18), mm(2.5)], [mm(4), mm(2.5)], [mm(4), lzPin]], 0.3);
      silkText(ctx, S, 'U1', -mm(5), -mm(7), 1);
      silkText(ctx, S, 'U2', -mm(17.5), -mm(3), 1);
      silkText(ctx, S, 'U3', mm(17.5), -mm(3), 1);
    },
  });
  pc.rotation.x = Math.PI / 2;
  pc.position.set(cx, yc, zFront);
  s.add(pc);
  // arka yüz elemanları (yerel: y dışarı +z, z aşağı)
  const backL = new THREE.Group();
  backL.rotation.x = Math.PI / 2;
  backL.position.set(cx, yc, zBack);
  backL.add(smd('soic', -mm(10.5), mm(0.5), 0, { w: 9.9, d: 3.9, h: 1.5, n: 16, marking: ['MAX232'] }));
  backL.add(smd('soic', mm(10.5), mm(0.5), 0, { w: 8.7, d: 3.9, h: 1.5, n: 14, marking: ['LM324'] }));
  backL.add(smd('soic', 0, -mm(4.6), 0, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['EM78'] }));
  for (const [x, z, k] of [[-3, 2.5, 'r'], [-3, 5, 'c'], [3, 2.5, 'r'], [3.2, 5, 'r'], [-17, 5.5, 'c'], [17, 5.5, 'r'], [-6.5, -7.6, 'c'], [6.5, -7.6, 'r'], [16, -6.6, 'c']]) chip0805(backL, mm(x), mm(z), 0, k);
  for (const k of [-1, 1]) for (const d of [-1.6, 1.6]) backL.add(at(cylY(mm(0.35), mm(0.8), mm(0.6), M.solder(), 10), k * mm(13.5) + mm(d), mm(0.3), -mm(6.8)));
  s.add(backL);
  // ön yüz: maske + serigrafi, transdüserler ve kristal (yerel: y dışarı −z, z aşağı, x aynalı)
  const frontL = new THREE.Group();
  frontL.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0)));
  frontL.position.set(cx, yc, zFront);
  frontL.add(at(facePlane(W - mm(0.2), H - mm(0.2), (ctx, S) => {
    ctx.fillStyle = '#' + new THREE.Color(MASK.blue).getHexString();
    ctx.fillRect(0, 0, S.w * S.px, S.d * S.px);
    silkText(ctx, S, 'HC-SR04', 0, mm(7.6), 1.7);
    silkText(ctx, S, 'T', -mm(13.5), mm(9), 1.4);
    silkText(ctx, S, 'R', mm(13.5), mm(9), 1.4);
    pins.forEach(([x]) => silkPad(ctx, S, -(x - cx), -lzPin, 0.85));
    for (const [hx, hz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.fillStyle = S.padCol;
      ctx.beginPath();
      ctx.arc(S.x(hx * (W / 2 - mm(1.8))), S.z(hz * (H / 2 - mm(1.8))), S.r(mm(1.4)), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(S.x(hx * (W / 2 - mm(1.8))), S.z(hz * (H / 2 - mm(1.8))), S.r(mm(0.8)), 0, Math.PI * 2);
      ctx.fill();
    }
  }), 0, mm(0.02), 0));
  const can = pbr(0xc9ced4, { metal: 0.85, rough: 0.3 });
  for (const k of [-1, 1]) {
    const tr = lathe([[mm(0.01), 0], [mm(7.9), 0], [mm(8), mm(0.4)], [mm(8), mm(10.8)], [mm(7.85), mm(11.6)], [mm(7.3), mm(12)], [mm(6.6), mm(11.9)], [mm(6.5), mm(11.3)]], can, 40);
    tr.position.set(k * mm(13.5), 0, 0);
    frontL.add(tr);
    const net = new THREE.Mesh(new THREE.CircleGeometry(mm(6.5), 32), meshMat(3));
    net.rotation.x = -Math.PI / 2;
    net.position.set(k * mm(13.5), mm(11.3), 0);
    frontL.add(net);
  }
  const xt = crystalHC49('4.000', { lift: 0 });
  xt.scale.set(0.85, 1, 0.85);
  xt.position.set(0, 0, -mm(6.6));
  frontL.add(xt);
  s.add(frontL);
  // dik açılı başlık: plastik arka yüze yaslanır, pinler aşağı iner ve karta 90° girer
  for (const [x] of pins) {
    s.add(at(rbox(mm(2.5), mm(2.5), mm(2.5), M.nylon(), mm(0.25)), x, pinY, 0));
    s.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.64), pinY + mm(3.3), mm(0.64)), M.gold()), x, (pinY + mm(0.3) - mm(3)) / 2, 0));
    s.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.64), mm(0.64), mm(3.8)), M.gold()), x, pinY, zFront + mm(0.3)));
  }
  g.add(bake(s));
  // engel (hedef) ve ses demeti: güncellemede mesafeye göre konumlanır
  const target = new THREE.Group();
  target.add(at(rbox(4.4, 3.6, 0.25, pbr(0xa0743d, { rough: 0.8 }), 0.03), 0, 1.8, 0));
  g.add(target);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.9, 1, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
  beam.rotation.x = Math.PI / 2;
  beam.userData.keep = true;
  g.add(beam);
  Object.assign(g.userData, { target, beam, cx, yc, zF: zFront - mm(12) });
  return g;
}

// ---------------------------------------------------------------- DHT11 / DHT22 modülü

function gridTex(white) {
  const key = white ? 'w' : 'b';
  gridTex[key] ||= canvasTex(white ? 160 : 128, white ? 264 : 166, (ctx, W, H) => {
    ctx.fillStyle = white ? '#eeeeea' : '#3f8fe0';
    ctx.fillRect(0, 0, W, H);
    const cols = white ? 5 : 4;
    const rows = white ? 9 : 5;
    const gx = W * 0.12;
    const gy = H * 0.07;
    const cw = (W - 2 * gx) / cols;
    const rh = (H * (white ? 0.8 : 0.72) - gy) / rows;
    ctx.fillStyle = white ? '#2a2c30' : '#0b1e38';
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) ctx.fillRect(gx + k * cw + cw * 0.14, gy + r * rh + rh * 0.18, cw * 0.72, rh * 0.64);
    ctx.fillStyle = white ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.18)';
    ctx.fillRect(W * 0.1, H * 0.86, W * 0.8, H * 0.02);
  });
  return gridTex[key];
}

function dht(c) {
  const g = new THREE.Group();
  const white = c.props.model === 'DHT22';
  const sw = mm(white ? 15.1 : 12);
  const sl = mm(white ? 25.1 : 15.5);
  const sh = mm(white ? 7.7 : 5.5);
  const w = mm(white ? 18 : 14.5);
  const d = mm(7.5) + sl + mm(2);
  const B = board(c, w, d, {
    color: 'blue',
    labels: ['+', 'out', '-'],
    labelDz: -mm(2.3),
    labelH: 1.2,
    draw(ctx, S, loc) {
      for (let i = 0; i < 4; i++) silkPad(ctx, S, (i - 1.5) * mm(2.54), loc[0][1] - mm(5), 0.7);
      silkText(ctx, S, white ? 'AM2302' : 'DHT11', 0, S.d / 2 - mm(1.3), 1.0);
      trace(ctx, S, [[loc[1][0], loc[1][1]], [loc[1][0], loc[1][1] - mm(3)]], 0.35);
    },
  });
  const { s, top } = B;
  const [sx, sz] = B.P(0, B.loc[0][1] - mm(6.2) - sl / 2);
  // gövde: alt taban + ızgaralı ön kapak (yüz yukarı)
  const bodyCol = white ? 0xeeeeea : 0x3f8fe0;
  s.add(at(rbox(sw, sh, sl, pbr(bodyCol, { rough: 0.55 }), mm(0.5)), sx, top + mm(0.3) + sh / 2, sz));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(sw - mm(0.9), sl - mm(0.9)), new THREE.MeshStandardMaterial({ map: gridTex(white), roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -1 }));
  face.rotation.x = -Math.PI / 2;
  face.userData.keep = true;
  g.add(at(face, sx, top + mm(0.3) + sh + mm(0.01), sz));
  // sensör bacakları (4 × 2,54) karta iner
  for (let i = 0; i < 4; i++) {
    const x = sx + (i - 1.5) * mm(2.54);
    s.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.5), mm(0.3), mm(1.6)), M.tin()), x, top + mm(1.2), sz + sl / 2 + mm(0.7)));
    s.add(at(cylY(mm(0.35), mm(0.7), mm(0.5), M.solder(), 8), x, top + mm(0.25), sz + sl / 2 + mm(1.2)));
  }
  chip0805(s, ...B.P(-w / 2 + mm(2.2), B.loc[0][1] - mm(4)), top, 'r', Math.PI / 2);
  chip0805(s, ...B.P(w / 2 - mm(2.2), B.loc[0][1] - mm(4)), top, 'c', Math.PI / 2);
  const [lx, lz] = B.P(w / 2 - mm(2.2), B.loc[0][1] - mm(1.6));
  const pwr = ledSmd(s, g, lx, top, lz, 0xff3030, { rot: Math.PI / 2 });
  g.add(bake(s));
  g.userData.pwr = pwr;
  return g;
}

const pwrUpdate = (obj, c, r) => setLed(obj.userData.pwr, (r?.V || 0) > 2.5);

// ---------------------------------------------------------------- HC-SR501 PIR

let _fresnel = null;
function fresnelTex() {
  if (_fresnel) return _fresnel;
  _fresnel = canvasTex(256, 128, (ctx, W, H) => {
    ctx.fillStyle = '#f4f2ec';
    ctx.fillRect(0, 0, W, H);
    // Fresnel mercek yüzleri: halka bantları ve dilimler (gölgelemeli)
    const bands = [0, 0.18, 0.36, 0.55, 0.75, 1];
    const cells = [6, 10, 14, 16, 18];
    for (let b = 0; b < bands.length - 1; b++) {
      const y0 = bands[b] * H;
      const y1 = bands[b + 1] * H;
      const n = cells[b];
      for (let k = 0; k < n; k++) {
        const x0 = (k / n) * W;
        const gr = ctx.createLinearGradient(x0, y0, x0 + W / n, y1);
        gr.addColorStop(0, 'rgba(255,255,255,0.65)');
        gr.addColorStop(1, 'rgba(150,150,140,0.35)');
        ctx.fillStyle = gr;
        ctx.fillRect(x0 + 1, y0 + 1, W / n - 2, y1 - y0 - 2);
      }
      ctx.fillStyle = 'rgba(120,118,110,0.45)';
      ctx.fillRect(0, y1 - 1.5, W, 3);
    }
  });
  return _fresnel;
}

function pir(c) {
  const g = new THREE.Group();
  const w = mm(32.3);
  const d = mm(24.3);
  const B = board(c, w, d, {
    color: 'green',
    edge: mm(2.6),
    holes: [[-w / 2 + mm(2.2), 0, mm(1)], [w / 2 - mm(2.2), 0, mm(1)]],
    solderTop: true,
    draw(ctx, S) {
      silkRect(ctx, S, 0, 0, mm(24.6), mm(24.6), 0.2);
    },
  });
  const { s, top } = B;
  const [cx, cz] = B.P(0, 0);
  // lens tabanı (kare beyaz çerçeve) ve Fresnel kubbe Ø23
  const lensWhite = pbr(0xf4f2ec, { rough: 0.6 });
  s.add(at(rbox(mm(24.2), mm(3.2), mm(24.2), lensWhite, mm(0.6)), cx, top + mm(1.6), cz));
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: fresnelTex(), roughness: 0.55, emissive: 0xff2222, emissiveIntensity: 0 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(mm(11.5), 40, 18, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.position.set(cx, top + mm(3.1), cz);
  g.add(dome);
  // kartın altı: BISS0001, Sx/Tx turuncu trimpotlar, mod jumper'ı
  const under = HB - mm(0.05);
  s.add(smd('soic', cx - mm(3), cz - mm(2), under - mm(1.6), { w: 9.9, d: 3.9, h: 1.5, n: 16 }));
  for (const k of [-1, 1]) {
    s.add(at(rbox(mm(6), mm(2), mm(6), pbr(0xef8a1e, { rough: 0.5 }), mm(0.4)), cx + k * mm(9), under - mm(1), cz - mm(4)));
    s.add(at(cylY(mm(1.6), mm(1.6), mm(0.3), pbr(0xf6f2e6, { rough: 0.5 }), 16), cx + k * mm(9), mm(0.1), cz - mm(4)));
  }
  s.add(at(rbox(mm(7.6), mm(2.2), mm(2.5), M.nylon(), mm(0.2)), cx + mm(9), under - mm(1.1), cz + mm(5)));
  s.add(at(rbox(mm(5), mm(2), mm(2.6), pbr(0xf2c21b, { rough: 0.5 }), mm(0.3)), cx + mm(10.3), under - mm(1.1), cz + mm(5)));
  g.add(bake(s));
  Object.assign(g.userData, { domeMat, glow: { x: cx, y: top + mm(10), z: cz, color: 0xff2222 } });
  return g;
}

// ---------------------------------------------------------------- WS2812B NeoPixel (çubuk/halka)

let _px5050 = null;
function ws2812Tex() {
  if (_px5050) return _px5050;
  _px5050 = canvasTex(64, 64, (ctx) => {
    ctx.fillStyle = '#f4f2ea';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#e9e0c2';
    ctx.beginPath();
    ctx.arc(32, 32, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c8b98a';
    ctx.fillRect(16, 26, 32, 12);
    ctx.fillStyle = '#26272b';
    ctx.fillRect(28, 38, 9, 8);
    for (const [x, y] of [[20, 28], [30, 28], [40, 28]]) {
      ctx.fillStyle = '#dcdcdc';
      ctx.fillRect(x, y, 4, 4);
    }
    ctx.fillStyle = '#26272b';
    ctx.beginPath();
    ctx.moveTo(4, 4);
    ctx.lineTo(12, 4);
    ctx.lineTo(4, 12);
    ctx.fill();
  });
  return _px5050;
}

const RING = { 8: [32, 18], 12: [37, 23], 16: [44.5, 31.75], 24: [65.6, 52.3] };

function neopixel(c) {
  const g = new THREE.Group();
  const s = new THREE.Group();
  const n = c.props.count;
  const ring = c.props.shape === 'ring';
  const pins = T(c);
  const xs = pins.map((p) => p[0]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const leds = [];
  const ledPos = [];
  const caps = [];
  const pitch = mm(6.35);
  let gx;
  let gz;
  if (ring) {
    const [od, id] = RING[n] || RING[16];
    const rm = mm((od + id) / 4);
    gx = cx;
    gz = -rm;
    const outer = [];
    const inner = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      outer.push([Math.cos(a) * mm(od / 2), Math.sin(a) * mm(od / 2)]);
      inner.unshift([Math.cos(a) * mm(id / 2), Math.sin(a) * mm(id / 2)]);
    }
    const ringM = extrudeXZ(outer, PT, pbr(MASK.black, { rough: 0.45 }), [inner]);
    ringM.position.set(gx, HB, gz);
    s.add(ringM);
    for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 + ((i + 0.5) / n) * Math.PI * 2;
      ledPos.push([gx + Math.cos(a) * rm, gz + Math.sin(a) * rm, -a + Math.PI / 2]);
      const b = a + Math.PI / n;
      caps.push([gx + Math.cos(b) * rm, gz + Math.sin(b) * rm, -b]);
    }
  } else {
    const L = mm(10.2) + n * pitch + mm(1.5);
    const x0 = cx - mm(5.1);
    const d = mm(10.2);
    gz = mm(2.5) - d / 2;
    gx = x0 + L / 2;
    const st = pcb(L, d, {
      color: 'black',
      px: pxFor(L, d, 1536),
      draw(ctx, S) {
        const names = ['5V', 'DIN', 'GND'];
        pins.forEach(([x], i) => {
          silkPad(ctx, S, x - gx, -gz - mm(0.2), 0.95, i === 0);
          silkText(ctx, S, names[i], x - gx, -gz - mm(3.6), 1.0);
        });
        for (let i = 0; i < n; i++) silkRect(ctx, S, -L / 2 + mm(10.2) + (i + 0.5) * pitch, 0, mm(5.6), mm(5.6), 0.15);
        silkText(ctx, S, 'WS2812B', -L / 2 + mm(5), mm(3.4), 0.9);
      },
    });
    st.position.set(gx, HB, gz);
    s.add(st);
    for (let i = 0; i < n; i++) ledPos.push([x0 + mm(10.2) + (i + 0.5) * pitch, gz, 0]);
  }
  // pinler kartın altından (lehim arka yüzde), üstte delik görünmez
  s.add(headerDown(pins, HB, { above: mm(1) }));
  const bodyMat = pbr(0xf4f2ea, { rough: 0.4 });
  ledPos.forEach(([x, z, rot]) => {
    const b = rbox(mm(5), mm(1.5), mm(5), bodyMat, mm(0.3));
    b.rotation.y = rot;
    s.add(at(b, x, TOP + mm(0.75), z));
    if (!ring) chip0805(s, x, z - mm(3.9), TOP, 'c');
    const m = new THREE.MeshStandardMaterial({ color: 0xf8fafc, map: ws2812Tex(), emissive: 0x000000, emissiveIntensity: 2.2, roughness: 0.25 });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(mm(4.4), mm(4.4)), m);
    top.rotation.set(-Math.PI / 2, 0, rot);
    top.userData.keep = true;
    g.add(at(top, x, TOP + mm(1.52), z));
    leds.push(m);
  });
  for (const [x, z, r] of caps) s.add(smd('chip', x, z, TOP, { w: 1.6, d: 0.8, h: 0.45, color: 0xa87d52, rot: r }));
  g.add(bake(s));
  Object.assign(g.userData, { leds, glow: { x: gx, y: TOP + mm(8), z: gz, color: 0xffffff } });
  return g;
}

/** Eski güncellemeyle aynı veri; yanan LED'in dağınık rengi koyulaşır ki ışık doygun görünsün */
function neopixelUpdate(obj, c, r) {
  const ud = obj.userData;
  const cols = r?.colors || [];
  let sr = 0;
  let sg = 0;
  let sb = 0;
  ud.leds.forEach((m, i) => {
    const [R, G, B] = cols[i] || [0, 0, 0];
    const mx = Math.max(R, G, B) / 255;
    m.emissive.setRGB(R / 255, G / 255, B / 255);
    if (mx > 0) m.color.setRGB(0.35 + (R / 255) * 0.5, 0.35 + (G / 255) * 0.5, 0.35 + (B / 255) * 0.5);
    else m.color.setRGB(1, 1, 1);
    sr += R;
    sg += G;
    sb += B;
  });
  const m = Math.max(sr, sg, sb);
  ud.glowLevel = Math.min(1.2, m / 255 / 3);
  if (m > 0) ud.glow.color = new THREE.Color(sr / m, sg / m, sb / m).getHex();
}

// ---------------------------------------------------------------- KY-023 joystick

function joystick(c) {
  const g = new THREE.Group();
  const w = mm(26);
  const d = mm(34);
  const B = board(c, w, d, {
    color: 'black',
    labels: ['GND', '+5V', 'VRx', 'VRy', 'SW'],
    labelRot: -Math.PI / 2,
    labelDz: -mm(2),
    labelH: 1.15,
    holes: [[-w / 2 + mm(3), -d / 2 + mm(3), mm(1.5)], [w / 2 - mm(3), -d / 2 + mm(3), mm(1.5)], [-w / 2 + mm(3), d / 2 - mm(3), mm(1.5)], [w / 2 - mm(3), d / 2 - mm(3), mm(1.5)]],
    draw(ctx, S) {
      silkRect(ctx, S, 0, -mm(4), mm(17), mm(17), 0.2);
    },
  });
  const { s, top } = B;
  const [jx, jz] = B.P(0, -mm(4));
  const steel = pbr(0xbfc4ca, { metal: 0.9, rough: 0.35 });
  // sac çerçeve (16 × 16 mm taban) + iki yarık boyunduruk (gimbal)
  s.add(at(rbox(mm(16), mm(0.8), mm(16), steel, mm(0.2)), jx, top + mm(0.4), jz));
  // pot tarafında yüksek, karşı tarafta alçak sac kulaklar
  s.add(at(rbox(mm(0.8), mm(9), mm(12), steel, 0), jx + mm(7.6), top + mm(4.5), jz));
  s.add(at(rbox(mm(12), mm(9), mm(0.8), steel, 0), jx, top + mm(4.5), jz - mm(7.6)));
  s.add(at(rbox(mm(0.8), mm(5), mm(8), steel, 0), jx - mm(7.6), top + mm(2.5), jz));
  s.add(at(rbox(mm(8), mm(5), mm(0.8), steel, 0), jx, top + mm(2.5), jz + mm(7.6)));
  s.add(at(rbox(mm(13), mm(3.5), mm(13), pbr(0x26282c, { rough: 0.6 }), mm(1)), jx, top + mm(2.5), jz));
  const yokeGeo = new THREE.TorusGeometry(mm(6.3), mm(0.7), 6, 20, Math.PI);
  const yoke1 = new THREE.Mesh(yokeGeo, steel);
  yoke1.position.set(jx, top + mm(7.5), jz);
  s.add(yoke1);
  const yoke2 = new THREE.Mesh(yokeGeo, steel);
  yoke2.rotation.y = Math.PI / 2;
  yoke2.position.set(jx, top + mm(7.5), jz);
  s.add(yoke2);
  // X ve Y potansiyometreleri (siyah gövde) + basma anahtarı
  s.add(at(rbox(mm(3.4), mm(10), mm(10), M.black(), mm(0.4)), jx + mm(9.9), top + mm(5), jz));
  s.add(at(rbox(mm(10), mm(10), mm(3.4), M.black(), mm(0.4)), jx, top + mm(5), jz - mm(9.9)));
  s.add(at(rbox(mm(6), mm(4), mm(3), pbr(0x2b2d31, { rough: 0.5 }), mm(0.3)), jx - mm(9.6), top + mm(2), jz + mm(2)));
  for (const k of [-1, 1]) chip0805(s, ...B.P(k * mm(8.5), B.loc[0][1] - mm(7.5)), top, 'r', Math.PI / 2);
  g.add(bake(s));
  // kol: kubbe + mil + başlık (tutma yüzü içbükey)
  const stick = new THREE.Group();
  const stickY = top + mm(8);
  stick.position.set(jx, stickY, jz);
  const blk = pbr(0x16171a, { rough: 0.75 });
  stick.add(new THREE.Mesh(new THREE.SphereGeometry(mm(6.2), 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), blk));
  stick.add(at(cylY(mm(2), mm(2), mm(8), blk, 12), 0, mm(6), 0));
  stick.add(lathe([[mm(0.01), mm(9.6)], [mm(3), mm(9.6)], [mm(8.6), mm(11)], [mm(9.6), mm(13)], [mm(9.9), mm(16.2)], [mm(9.4), mm(17)], [mm(7.5), mm(16.7)], [mm(0.01), mm(15.9)]], blk, 32));
  // tutma yüzü kenarındaki tırtıllar
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = rbox(mm(0.8), mm(3.6), mm(1.2), blk, 0);
    r.rotation.y = -a;
    stick.add(at(r, Math.cos(a) * mm(9.75), mm(14.4), Math.sin(a) * mm(9.75)));
  }
  g.add(bake(stick));
  Object.assign(g.userData, { stick, stickY });
  return g;
}

function joystickUpdate(obj, c) {
  const ud = obj.userData;
  ud.stick.rotation.z = -((c.props.x - 50) / 50) * 0.45;
  ud.stick.rotation.x = ((c.props.y - 50) / 50) * 0.45;
  ud.stick.position.y = ud.stickY - (c.props.pressed ? mm(1.2) : 0);
}

// ---------------------------------------------------------------- 28BYJ-48 step motor + ULN2003 sürücü

function stepper(c) {
  const g = new THREE.Group();
  const w = mm(35);
  const d = mm(32);
  const B = board(c, w, d, {
    color: 'green',
    labels: ['IN1', 'IN2', 'IN3', 'IN4', '+', '-'],
    labelRot: -Math.PI / 2,
    labelDz: -mm(2),
    labelH: 1.1,
    holes: [[-w / 2 + mm(2.6), -d / 2 + mm(2.6), mm(1.5)], [w / 2 - mm(2.6), -d / 2 + mm(2.6), mm(1.5)], [-w / 2 + mm(2.6), d / 2 - mm(2.6), mm(1.5)], [w / 2 - mm(2.6), d / 2 - mm(2.6), mm(1.5)]],
    draw(ctx, S) {
      silkText(ctx, S, 'ULN2003', -mm(4), -mm(5.5), 1.4);
      ['A', 'B', 'C', 'D'].forEach((t, i) => silkText(ctx, S, t, mm(9.6), -mm(4.5) + i * mm(3.2), 1.1));
      silkText(ctx, S, '5-12V', mm(11), mm(9.5), 1.0);
      silkRect(ctx, S, -mm(4), -mm(12.5), mm(13.5), mm(6.8), 0.18);
      for (let i = 0; i < 5; i++) silkPad(ctx, S, -mm(4) + (i - 2) * mm(2.5), -mm(12.5), 0.7);
    },
  });
  const { s, top } = B;
  const [ux, uz] = B.P(-mm(4), -mm(1.5));
  dipBody(s, 16, ux, uz, top, ['ULN2003AN']);
  // 4 × 3 mm kırmızı LED (A–D): dinamik malzeme
  const leds = [];
  for (let i = 0; i < 4; i++) {
    const [x, z] = B.P(mm(12.6), -mm(4.5) + i * mm(3.2));
    const m = new THREE.MeshStandardMaterial({ color: 0x7a1d1d, emissive: 0xff2020, emissiveIntensity: 0, roughness: 0.35 });
    const led = lathe([[mm(0.01), 0], [mm(1.75), 0], [mm(1.75), mm(0.9)], [mm(1.5), mm(0.9)], [mm(1.5), mm(3.4)], [mm(1.2), mm(4.4)], [mm(0.6), mm(4.85)], [mm(0.01), mm(5)]], m, 16);
    led.userData.keep = true;
    g.add(at(led, x, top + mm(1), z));
    leds.push(m);
  }
  for (let i = 0; i < 4; i++) chip0805(s, ...B.P(mm(5.6), -mm(4.5) + i * mm(3.2)), top, 'r');
  // güç jumper'ı ve 100 nF kondansatör
  const [jx, jz] = B.P(mm(13), mm(6.5));
  for (const dx of [-1.27, 1.27]) s.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.64), mm(8), mm(0.64)), M.gold()), jx + mm(dx), top + mm(3), jz));
  s.add(at(rbox(mm(5.1), mm(6), mm(2.5), M.black(), mm(0.3)), jx, top + mm(4.3), jz));
  chip0805(s, ...B.P(-mm(12.5), mm(2)), top, 'c', Math.PI / 2);
  // beyaz JST-XH 5 pin soket + takılı fiş
  const [kx, kz] = B.P(-mm(4), -mm(12.5));
  const wht = pbr(0xf2efe6, { rough: 0.55 });
  s.add(at(rbox(mm(14.9), mm(1.2), mm(5.75), wht, mm(0.2)), kx, top + mm(0.6), kz));
  for (const k of [-1, 1]) s.add(at(rbox(mm(14.9), mm(7), mm(0.7), wht, mm(0.15)), kx, top + mm(3.5), kz + k * mm(2.5)));
  for (const k of [-1, 1]) s.add(at(rbox(mm(0.7), mm(7), mm(5.75), wht, mm(0.15)), kx + k * mm(7.1), top + mm(3.5), kz));
  s.add(at(rbox(mm(12.6), mm(6), mm(4.2), wht, mm(0.3)), kx, top + mm(5.5), kz));
  // motor: Ø28 × 19 mm çelik gövde, 35 mm aralıklı kulaklar, 8 mm kaçık mil, yanda mavi kablo kutusu
  const motorZ = B.cz - d / 2 - mm(9) - mm(14);
  const mx = B.cx;
  const can = pbr(0xc4c9cf, { metal: 0.85, rough: 0.38 });
  s.add(at(cylY(mm(14), mm(14), mm(19), can, 40), mx, mm(9.5), motorZ));
  s.add(at(cylY(mm(13.6), mm(13.6), mm(0.2), pbr(0x9aa0a8, { metal: 0.85, rough: 0.5 }), 40), mx, mm(19.1), motorZ));
  const ear = [];
  for (const k of [-1, 1]) {
    for (let i = 0; i <= 10; i++) {
      const a = (k > 0 ? -Math.PI / 2 : Math.PI / 2) + (i / 10) * Math.PI;
      ear.push([k * mm(17.5) + Math.cos(a) * mm(3.5), Math.sin(a) * mm(3.5) * -k]);
    }
  }
  const earPts = [ear.slice(0, 11), ear.slice(11)].flat();
  const ears = extrudeXZ(earPts.map(([x, z]) => [x, z]), mm(0.8), can, [
    roundRectPts(mm(4.2), mm(4.2), mm(2.1), 4).map(([x, z]) => [x - mm(17.5), z]).reverse(),
    roundRectPts(mm(4.2), mm(4.2), mm(2.1), 4).map(([x, z]) => [x + mm(17.5), z]).reverse(),
  ]);
  ears.position.set(mx, mm(18.4), motorZ);
  s.add(ears);
  const blue = pbr(0x2f62c8, { rough: 0.45 });
  s.add(at(rbox(mm(14.6), mm(16.5), mm(4), blue, mm(0.6)), mx, mm(8.6), motorZ + mm(14.4)));
  s.add(at(cylY(mm(4.6), mm(4.6), mm(1.5), can, 24), mx, mm(19.8), motorZ - mm(8)));
  // 5 renkli kablo: mavi, pembe, sarı, turuncu, kırmızı
  const wc = [0x2f5bd8, 0xf06aa8, 0xf2d21b, 0xf0841c, 0xd42020];
  wc.forEach((col, i) => {
    const o = (i - 2) * mm(1.1);
    const pts = [
      [mx + o, mm(4), motorZ + mm(16.2)],
      [mx + o, mm(3), motorZ + mm(19)],
      [mx + o * 1.2, mm(6), motorZ + mm(23)],
      [kx + o * 2.3, top + mm(16), kz - mm(4)],
      [kx + (i - 2) * mm(2.5), top + mm(12), kz],
      [kx + (i - 2) * mm(2.5), top + mm(8.4), kz],
    ];
    s.add(cable(pts, mm(0.5), pbr(col, { rough: 0.45 }), 40));
  });
  g.add(bake(s));
  // mil (iki düzlemli, pirinç) + kırmızı gösterge kolu
  const rotor = new THREE.Group();
  rotor.position.set(mx, mm(20.5), motorZ - mm(8));
  const flat = [];
  for (let i = 0; i <= 16; i++) {
    const a = -0.93 + (i / 16) * 1.86;
    flat.push([Math.cos(a) * mm(2.5), Math.sin(a) * mm(2.5)]);
  }
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI - 0.93 + (i / 16) * 1.86;
    flat.push([Math.cos(a) * mm(2.5), Math.sin(a) * mm(2.5)]);
  }
  rotor.add(at(cylY(mm(2.5), mm(2.5), mm(2.5), M.brass(), 20), 0, mm(1.25), 0));
  const sh = extrudeXZ(flat, mm(6.5), M.brass());
  sh.position.y = mm(2.5);
  rotor.add(sh);
  const arm = rbox(mm(12), mm(1.6), mm(3), pbr(0xd8312a, { rough: 0.45 }), mm(0.6));
  rotor.add(at(arm, mm(4), mm(7.5), 0));
  g.add(bake(rotor));
  Object.assign(g.userData, { rotor, leds, shown: 0 });
  return g;
}

// ---------------------------------------------------------------- toprak nemi çatalı

function soil(c) {
  const g = new THREE.Group();
  const w = mm(20);
  const d = mm(16);
  const B = board(c, w, d, {
    color: 'blue',
    labels: ['VCC', 'GND', 'AO'],
    labelDz: -mm(2.6),
    labelH: 1.0,
    draw(ctx, S) {
      silkText(ctx, S, 'SOIL', -mm(5), -mm(6), 1.2);
      silkText(ctx, S, 'MOISTURE', mm(3), -mm(6), 1.0);
      trace(ctx, S, [[-mm(5), -S.d / 2], [-mm(5), -mm(4)], [mm(0), -mm(3)]], 0.4);
    },
  });
  const { s, top } = B;
  chip0805(s, ...B.P(-mm(6.5), -mm(3.6)), top, 'r');
  chip0805(s, ...B.P(mm(6.5), -mm(3.6)), top, 'r');
  s.add(ic(B, 'sot23', mm(1.5), -mm(3.4), { w: 2.9, d: 1.3, h: 1 }));
  const [lx, lz] = B.P(mm(7), mm(0.3));
  const pwr = ledSmd(s, g, lx, top, lz, 0xff3030, { rot: Math.PI / 2 });
  // iki uçlu çatal (45 mm, ENIG kaplı elektrotlar)
  const fork = pbr(MASK.blue, { rough: 0.45 });
  const goldM = pbr(0xdcbc62, { metal: 1, rough: 0.28 });
  const z0 = B.cz - d / 2 + mm(0.5);
  for (const k of [-1, 1]) {
    const x = B.cx + k * mm(6.2);
    const shape = [[-mm(3), 0], [mm(3), 0], [mm(3), -mm(40)], [0, -mm(45)], [-mm(3), -mm(40)]];
    const p = extrudeXZ(shape.map(([px, pz]) => [px, -pz]), PT, fork);
    p.position.set(x, HB, z0);
    s.add(p);
    const gp = extrudeXZ([[-mm(2.2), mm(2)], [mm(2.2), mm(2)], [mm(2.2), mm(39.5)], [0, mm(43.2)], [-mm(2.2), mm(39.5)]], mm(0.05), goldM);
    gp.position.set(x, TOP, z0);
    s.add(gp);
  }
  g.add(bake(s));
  g.userData.pwr = pwr;
  return g;
}

// ---------------------------------------------------------------- 0,96" SSD1306 OLED

function oled(c) {
  const g = new THREE.Group();
  const w = mm(27.3);
  const d = mm(27.8);
  const B = board(c, w, d, {
    color: 'blue',
    labels: ['GND', 'VCC', 'SCL', 'SDA'],
    labelDz: -mm(2),
    labelH: 0.9,
    holes: [[-w / 2 + mm(2), -d / 2 + mm(1.9), mm(1)], [w / 2 - mm(2), -d / 2 + mm(1.9), mm(1)], [-w / 2 + mm(2), d / 2 - mm(2.4), mm(1)], [w / 2 - mm(2), d / 2 - mm(2.4), mm(1)]],
  });
  const { s, top } = B;
  // cam modül 26,7 × 19,26 × 1,4 mm: üst cam + sürücü çıkıntısı, FPC kartın arka kenarından dolanır
  const gz = B.cz - d / 2 + mm(3) + mm(19.26) / 2;
  const glass = pbr(0x0b0c0f, { rough: 0.12, metal: 0.25 });
  s.add(at(rbox(mm(26.7), mm(0.7), mm(19.26), glass, mm(0.1)), B.cx, top + mm(0.25) + mm(0.35), gz));
  s.add(at(rbox(mm(26.7), mm(0.7), mm(16.4), glass, mm(0.1)), B.cx, top + mm(0.95) + mm(0.35), gz + mm(1.43)));
  s.add(at(rbox(mm(13), mm(0.4), mm(0.9), pbr(0x2a2c31, { metal: 0.4, rough: 0.3 }), 0), B.cx, top + mm(1.15), gz - mm(8.3)));
  const fpc = pbr(0xc87c24, { rough: 0.35 });
  s.add(at(rbox(mm(12), mm(0.12), mm(3.6), fpc, 0), B.cx, top + mm(0.62), B.cz - d / 2 + mm(1.2)));
  const bend = new THREE.Mesh(new THREE.CylinderGeometry(mm(1.4), mm(1.4), mm(12), 16, 1, true, Math.PI, Math.PI), fpc);
  bend.rotation.z = Math.PI / 2;
  bend.position.set(B.cx, HB + mm(0.8), B.cz - d / 2 - mm(0.2));
  s.add(bend);
  s.add(at(rbox(mm(12), mm(0.12), mm(5), fpc, 0), B.cx, HB - mm(0.62), B.cz - d / 2 + mm(2.3)));
  // kart altı: regülatör ve pasifler görünmez; üstte iki 0603 (I2C çekme)
  chip0805(s, ...B.P(-mm(9.5), -mm(3.8)), top, 'r');
  chip0805(s, ...B.P(mm(9.5), -mm(3.8)), top, 'r');
  g.add(bake(s));
  // etkin alan 21,74 × 10,86 mm (cam üstünde, sürücü tarafının karşısına kaçık)
  const disp = screen(mm(21.74), mm(10.86), 256);
  disp.position.set(B.cx, top + mm(1.66), gz + mm(1.9));
  disp.userData.keep = true;
  g.add(disp);
  g.userData.disp = disp;
  return g;
}

// ---------------------------------------------------------------- 4×4 membran tuş takımı

const KP_COL = { A: '#d3302b', B: '#d3302b', C: '#d3302b', D: '#d3302b', '*': '#2459d6', '#': '#2459d6' };

function keypad(c) {
  const g = new THREE.Group();
  const s = new THREE.Group();
  const pins = T(c);
  const xs = pins.map((p) => p[0]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const KW = mm(69);
  const KD = mm(76.9);
  const kz = -mm(26) - KD / 2;
  const pX = mm(16);
  const pZ = mm(17.6);
  const kw = mm(12.6);
  const kd = mm(13.4);
  const keyPos = (i) => [((i % 4) - 1.5) * pX, (Math.floor(i / 4) - 1.5) * pZ + mm(1.6)];
  // membran gövdesi (0,8 mm) + üst baskı
  s.add(at(rbox(KW, mm(0.8), KD, pbr(0x141416, { rough: 0.5 }), mm(0.4)), cx, mm(0.4), kz));
  const face = facePlane(KW - mm(0.4), KD - mm(0.4), (ctx, S) => {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, S.w * S.px, S.d * S.px);
    KEYPAD_KEYS.forEach((k, i) => {
      const [x, z] = keyPos(i);
      const x0 = S.x(x - kw / 2);
      const z0 = S.z(z - kd / 2);
      const W = S.r(kw);
      const H = S.r(kd);
      ctx.fillStyle = '#3b3b40';
      ctx.beginPath();
      ctx.roundRect(x0 - 3, z0 - 3, W + 6, H + 6, 8);
      ctx.fill();
      const gr = ctx.createLinearGradient(0, z0, 0, z0 + H);
      const base = KP_COL[k] || '#ecebe6';
      gr.addColorStop(0, base);
      gr.addColorStop(1, KP_COL[k] ? base : '#d4d3cd');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.roundRect(x0, z0, W, H, 6);
      ctx.fill();
      ctx.fillStyle = KP_COL[k] ? '#ffffff' : '#1c1c1f';
      ctx.font = `700 ${H * 0.55}px Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(k, x0 + W / 2, z0 + H * 0.54);
    });
  }, { rough: 0.35, max: 512 });
  g.add(at(face, cx, mm(0.81), kz));
  // basılı tuş gölgesi (yalnız basılıyken görünür)
  const keys = new Map();
  const pressMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false });
  KEYPAD_KEYS.forEach((k, i) => {
    const [x, z] = keyPos(i);
    const ov = new THREE.Mesh(new THREE.PlaneGeometry(kw, kd), pressMat);
    ov.rotation.x = -Math.PI / 2;
    ov.position.set(cx + x, mm(0.84), kz + z);
    ov.visible = false;
    ov.userData.keep = true;
    g.add(ov);
    keys.set(k, ov);
  });
  // erkek başlık + 8'li dişi konnektör, şeffaf şerit kablo (gümüş yollar)
  s.add(headerDown(pins, HB, { above: mm(5) }));
  const FW = mm(20.3);
  s.add(at(rbox(FW + mm(0.2), mm(8.5), mm(2.6), M.black(), mm(0.3)), cx, HB + mm(4.25), 0));
  s.add(at(rbox(FW - mm(1), mm(3), mm(1.2), pbr(0x26272b, { rough: 0.6 }), mm(0.2)), cx, HB + mm(9.5), 0));
  g.add(bake(s));
  const ribbonTex = canvasTex(256, 32, (ctx, W, H) => {
    ctx.fillStyle = '#d8d3c4';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#9aa0a8';
    for (let i = 0; i < 8; i++) ctx.fillRect((i + 0.5) * (W / 8) - W / 40, 0, W / 20, H);
  });
  const curve = new THREE.CatmullRomCurve3([
    [0, HB + mm(10.5), 0],
    [0, HB + mm(14), -mm(0.5)],
    [0, HB + mm(14.5), -mm(5)],
    [0, mm(9), -mm(11)],
    [0, mm(2), -mm(19)],
    [0, mm(0.85), -mm(24)],
    [0, mm(0.85), -mm(27)],
  ].map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const N = 40;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= N; i++) {
    const p = curve.getPoint(i / N);
    for (const k of [0, 1]) {
      pos.push(cx + (k - 0.5) * FW, p.y, p.z);
      uv.push(k, i / N);
    }
    if (i < N) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  rg.setIndex(idx);
  rg.computeVertexNormals();
  const rib = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: ribbonTex, roughness: 0.4, side: THREE.DoubleSide }));
  rib.userData.keep = true;
  g.add(rib);
  g.userData.keys = keys;
  return g;
}

function keypadUpdate(obj, c) {
  for (const [k, ov] of obj.userData.keys) ov.visible = c.props.key === k;
}

// ---------------------------------------------------------------- KY-040 döner enkoder

function encoder(c) {
  const g = new THREE.Group();
  const w = mm(18.5);
  const d = mm(26.5);
  const B = board(c, w, d, {
    color: 'blue',
    labels: ['GND', '+', 'SW', 'DT', 'CLK'],
    labelRot: -Math.PI / 2,
    labelDz: -mm(2),
    labelH: 1.05,
    holes: [[-w / 2 + mm(2.4), -d / 2 + mm(2.4), mm(1.5)], [w / 2 - mm(2.4), -d / 2 + mm(2.4), mm(1.5)]],
  });
  const { s, top } = B;
  for (let i = 0; i < 3; i++) chip0805(s, ...B.P((i - 1) * mm(4.2), -mm(1.2)), top, 'r', Math.PI / 2);
  const [ex, ez] = B.P(0, -mm(5.6));
  // EC11: siyah taban, metal kapak + yan tırnaklar, M7 dişli burç
  s.add(at(rbox(mm(12.4), mm(1.6), mm(13.2), M.black(), mm(0.3)), ex, top + mm(0.8), ez));
  const steel = pbr(0xc6cbd1, { metal: 0.9, rough: 0.33 });
  s.add(at(rbox(mm(12), mm(5), mm(12.4), steel, mm(0.3)), ex, top + mm(4.1), ez));
  for (const k of [-1, 1]) s.add(at(rbox(mm(0.4), mm(3), mm(2.4), steel, 0), ex + k * mm(6.2), top + mm(1.5), ez));
  const prof = [[mm(3.5), 0]];
  for (let i = 0; i < 7; i++) prof.push([mm(3.5), mm(i + 0.3)], [mm(3.2), mm(i + 0.6)], [mm(3.5), mm(i + 0.9)]);
  prof.push([mm(3.5), mm(7)], [mm(0.01), mm(7)]);
  s.add(at(lathe(prof, pbr(0xd7d9dc, { metal: 0.9, rough: 0.3 }), 24), ex, top + mm(6.6), ez));
  g.add(bake(s));
  // düğme (Ø15 × 14 mm, tırtıllı) beyaz çizgili; basınca 0,5 mm iner
  const knob = new THREE.Group();
  const knobY = top + mm(13.8);
  knob.position.set(ex, knobY, ez);
  const blk = pbr(0x18191c, { rough: 0.55 });
  knob.add(at(cylY(mm(7.2), mm(7.5), mm(13), blk, 30), 0, mm(6.5), 0));
  knob.add(at(cylY(mm(6.6), mm(7.2), mm(1), blk, 30), 0, mm(13.5), 0));
  knob.add(at(rbox(mm(0.9), mm(0.2), mm(5), pbr(0xf2f2ee, { rough: 0.5 }), 0), 0, mm(14.02), -mm(3.4)));
  g.add(bake(knob));
  Object.assign(g.userData, { knob, knobY });
  return g;
}

function encoderUpdate(obj, c, r, dt, env) {
  const ud = obj.userData;
  const target = -(((env?.state?.angle || 0) * Math.PI) / 180);
  ud.knob.rotation.y += (target - ud.knob.rotation.y) * Math.min(1, dt * 15);
  ud.knob.position.y = ud.knobY - (c.props.pressed ? mm(0.6) : 0);
}

// ---------------------------------------------------------------- VS1838B IR alıcı + kumanda

function irrecv(c) {
  const g = new THREE.Group();
  const s = new THREE.Group();
  const pins = T(c);
  const epo = pbr(0x141518, { rough: 0.35 });
  const by = mm(5);
  // gövde 6,0 × 7,0 × 4,0 mm, ön yüzde (−z) Ø5 mercek kabarıklığı
  s.add(at(rbox(mm(6), mm(7), mm(4), epo, mm(0.6)), 0, by + mm(3.5), 0));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(mm(2.5), 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), epo);
  dome.rotation.x = -Math.PI / 2;
  dome.scale.set(1, 0.9, 1);
  dome.position.set(0, by + mm(4.6), -mm(2));
  s.add(dome);
  for (const [x] of pins) {
    s.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.5), by + mm(0.2), mm(0.4)), M.tin()), x, by / 2, 0));
  }
  // "Car MP3" kumanda (86 × 40 × 6,5 mm), IR LED alıcıya dönük (+z)
  const rz = -mm(78);
  const rw = mm(40);
  const rl = mm(86);
  s.add(at(rbox(rw, mm(6.5), rl, pbr(0x16171a, { rough: 0.55 }), mm(2)), 0, mm(3.25), rz));
  const face = facePlane(rw - mm(3), rl - mm(4), (ctx, S) => {
    ctx.fillStyle = '#1c1d21';
    ctx.fillRect(0, 0, S.w * S.px, S.d * S.px);
    const cols = { 0: '#d6302b', 1: '#2a62d8', 2: '#7a45c8' };
    NEC_KEYS.forEach(([name], i) => {
      const r = Math.floor(i / 3);
      const k = i % 3;
      // kumanda ters döndü: üst sıra +z (alıcıya) tarafında
      const x = (1 - k) * mm(10.5);
      const z = (3 - r) * mm(10.2) + mm(4);
      ctx.fillStyle = cols[r] || '#d8d8d4';
      ctx.beginPath();
      ctx.ellipse(S.x(x), S.z(z), S.r(mm(4.4)), S.r(mm(3.8)), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(S.x(x), S.z(z));
      ctx.rotate(Math.PI);
      ctx.fillStyle = cols[r] ? '#ffffff' : '#1a1a1a';
      ctx.font = `700 ${S.r(mm(name.length > 2 ? 2.4 : 3.2))}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, 0, 0);
      ctx.restore();
    });
  }, { rough: 0.45 });
  g.add(at(face, 0, mm(6.52), rz));
  g.add(bake(s));
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x5a5560, emissive: 0xff2020, emissiveIntensity: 0, roughness: 0.2, transparent: true, opacity: 0.85 });
  const led = new THREE.Mesh(new THREE.SphereGeometry(mm(1.8), 14, 10), ledMat);
  led.position.set(0, mm(3.5), rz + rl / 2 + mm(0.4));
  led.userData.keep = true;
  g.add(led);
  Object.assign(g.userData, { ledMat });
  return g;
}

// ---------------------------------------------------------------- TM1637 4 haneli 0,36" gösterge

const SEG = [
  [0, -1, 1], // a üst
  [1, -0.5, 0], // b sağ üst
  [1, 0.5, 0], // c sağ alt
  [0, 1, 1], // d alt
  [-1, 0.5, 0], // e sol alt
  [-1, -0.5, 0], // f sol üst
  [0, 0, 1], // g orta
];
const DISP_COL = { red: 0xff2a2a, blue: 0x3b82f6, green: 0x22ff44, white: 0xf8fafc };

function tm1637(c) {
  const g = new THREE.Group();
  const w = mm(42);
  const d = mm(24);
  const B = board(c, w, d, {
    color: 'blue',
    labels: ['CLK', 'DIO', 'VCC', 'GND'],
    labelRot: -Math.PI / 2,
    labelDz: -mm(1.9),
    labelH: 0.9,
    holes: [[-w / 2 + mm(2.2), -d / 2 + mm(2.2), mm(1.1)], [w / 2 - mm(2.2), -d / 2 + mm(2.2), mm(1.1)], [-w / 2 + mm(2.2), d / 2 - mm(2.2), mm(1.1)], [w / 2 - mm(2.2), d / 2 - mm(2.2), mm(1.1)]],
    draw(ctx, S) {
      silkText(ctx, S, '4-Digit Display', mm(12), S.d / 2 - mm(2.2), 0.9);
    },
  });
  const { s, top } = B;
  const color = DISP_COL[c.props.color] || DISP_COL.red;
  const [dx, dz] = B.P(0, -mm(2.2));
  const dh = mm(7.2);
  s.add(at(rbox(mm(30.2), dh, mm(14), pbr(0x121315, { rough: 0.6 }), mm(0.2)), dx, top + dh / 2, dz));
  for (const sx of [-1, 1]) chip0805(s, ...B.P(sx * mm(17.5), mm(5.5)), top, 'c');
  g.add(bake(s));
  // segmentler: 9,1 mm hane, 10° eğik
  const digits = [];
  const slant = Math.tan((10 * Math.PI) / 180);
  const fy = top + dh + mm(0.02);
  const hx = mm(1.9);
  const hz = mm(2.15);
  const offM = 0x3d3a38;
  const geoH = new THREE.BoxGeometry(mm(2.9), mm(0.05), mm(0.95));
  const geoV = new THREE.BoxGeometry(mm(0.95), mm(0.05), mm(3.4));
  for (let k = 0; k < 4; k++) {
    const segs = [];
    const ox = dx + [-10.9, -3.9, 3.9, 10.9][k] * mm(1);
    for (const [sx, sz, horiz] of SEG) {
      const m = new THREE.MeshStandardMaterial({ color: offM, emissive: color, emissiveIntensity: 0, roughness: 0.5 });
      const mesh = new THREE.Mesh(horiz ? geoH : geoV, m);
      const z = sz * hz * 2;
      mesh.position.set(ox + sx * hx - z * slant, fy, dz + z);
      if (!horiz) mesh.rotation.y = -Math.atan(slant);
      mesh.userData.keep = true;
      g.add(mesh);
      segs.push(m);
    }
    digits.push(segs);
  }
  const colon = new THREE.MeshStandardMaterial({ color: offM, emissive: color, emissiveIntensity: 0, roughness: 0.5 });
  for (const z of [-1.4, 1.4]) {
    const dot = new THREE.Mesh(new THREE.CylinderGeometry(mm(0.55), mm(0.55), mm(0.05), 12), colon);
    dot.position.set(dx - mm(z) * slant, fy, dz + mm(z));
    dot.userData.keep = true;
    g.add(dot);
  }
  Object.assign(g.userData, { digits, colon, glow: { x: dx, y: fy + mm(6), z: dz, color } });
  return g;
}

// ---------------------------------------------------------------- MAX7219 8×8 nokta matris

function max7219(c) {
  const g = new THREE.Group();
  const w = mm(32);
  const d = mm(50);
  const B = board(c, w, d, {
    color: 'green',
    labels: ['VCC', 'GND', 'DIN', 'CS', 'CLK'],
    labelRot: -Math.PI / 2,
    labelDz: -mm(2),
    labelH: 1.0,
    draw(ctx, S, loc) {
      loc.forEach(([x], i) => silkPad(ctx, S, x, S.d / 2 - mm(47.5), 0.85, i === 0));
      ['VCC', 'GND', 'DOUT', 'CS', 'CLK'].forEach((t, i) => silkText(ctx, S, t, loc[i][0], -S.d / 2 + mm(5.2), 0.9, { rot: -Math.PI / 2, align: 'right' }));
      silkRect(ctx, S, 0, -mm(1), mm(32), mm(32), 0.2);
    },
  });
  const { s, top } = B;
  const [mx, mz] = B.P(0, -mm(1));
  // dişi soket şeritleri (matris 8,5 mm yükselir), altındaki DIP-24
  for (const k of [-1, 1]) s.add(at(rbox(mm(20.4), mm(8.5), mm(2.5), M.nylon(), mm(0.3)), mx, top + mm(4.25), mz + k * mm(13.5)));
  dipBody(s, 24, mx, mz, top, ['MAX7219CNG']);
  // 10 µF elektrolitik ve 100 nF
  const [ex, ez] = B.P(mm(9), -mm(20.5));
  s.add(at(cylY(mm(2.5), mm(2.5), mm(5.5), pbr(0x1d2a6b, { rough: 0.4 }), 20), ex, top + mm(2.85), ez));
  s.add(at(cylY(mm(2.2), mm(2.2), mm(0.1), M.alu(), 20), ex, top + mm(5.62), ez));
  const [kx, kz] = B.P(-mm(9), -mm(20.5));
  s.add(at(rbox(mm(4), mm(3.5), mm(2.5), pbr(0xd9922c, { rough: 0.4 }), mm(1)), kx, top + mm(2), kz));
  // 1088AS matris 32 × 32 × 8 mm
  const my = top + mm(8.5);
  s.add(at(rbox(mm(32), mm(7.8), mm(32), pbr(0x15161a, { rough: 0.6 }), mm(0.3)), mx, my + mm(3.9), mz));
  g.add(bake(s));
  const mapC = document.createElement('canvas');
  const emC = document.createElement('canvas');
  mapC.width = mapC.height = emC.width = emC.height = 128;
  const mapT = new THREE.CanvasTexture(mapC);
  mapT.colorSpace = THREE.SRGBColorSpace;
  const emT = new THREE.CanvasTexture(emC);
  emT.colorSpace = THREE.SRGBColorSpace;
  const fm = new THREE.MeshStandardMaterial({ map: mapT, emissive: 0xffffff, emissiveMap: emT, emissiveIntensity: 1, roughness: 0.45 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(mm(31.6), mm(31.6)), fm);
  face.rotation.x = -Math.PI / 2;
  face.position.set(mx, my + mm(7.82), mz);
  face.userData.keep = true;
  g.add(face);
  Object.assign(g.userData, { mapC, emC, mapT, emT, fm, mKey: null, glow: { x: mx, y: my + mm(14), z: mz, color: 0xff2020 } });
  drawMatrix(g.userData, [], 8);
  return g;
}

function drawMatrix(ud, rows, intensity) {
  const key = rows.join(',') + '|' + intensity;
  if (ud.mKey === key) return;
  ud.mKey = key;
  const a = ud.mapC.getContext('2d');
  const e = ud.emC.getContext('2d');
  a.fillStyle = '#141519';
  a.fillRect(0, 0, 128, 128);
  e.fillStyle = '#000';
  e.fillRect(0, 0, 128, 128);
  const k = 0.35 + ((intensity ?? 8) / 15) * 0.65;
  for (let r = 0; r < 8; r++) {
    for (let col = 0; col < 8; col++) {
      const on = ((rows[r] || 0) >> (7 - col)) & 1;
      const x = 8 + col * 16;
      const y = 8 + r * 16;
      a.fillStyle = on ? '#ff3424' : '#d9d5cb';
      a.beginPath();
      a.arc(x, y, 6, 0, Math.PI * 2);
      a.fill();
      if (on) {
        e.fillStyle = `rgba(255,${40 + 60 * k},${30 + 30 * k},${k})`;
        e.beginPath();
        e.arc(x, y, 6.4, 0, Math.PI * 2);
        e.fill();
      }
    }
  }
  ud.mapT.needsUpdate = true;
  ud.emT.needsUpdate = true;
}

function max7219Update(obj, c, r) {
  const ud = obj.userData;
  const rows = r?.rows || [];
  drawMatrix(ud, rows, r?.intensity ?? 8);
  ud.fm.emissiveIntensity = rows.some((v) => v) ? 1.6 + ((r?.intensity ?? 8) / 15) * 1.6 : 0;
  let lit = 0;
  for (const v of rows) for (let b = 0; b < 8; b++) lit += ((v || 0) >> b) & 1;
  ud.glowLevel = Math.min(0.8, lit / 40);
}

// ---------------------------------------------------------------- GY-521 MPU6050

function mpu(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const x0 = pins[0][0];
  const pitch = mm(2.54);
  const w = mm(21.2);
  const d = mm(16.4);
  const bcx = x0 + 3.5 * pitch;
  const bcz = mm(2.3) - d / 2;
  const names = ['VCC', 'GND', 'SCL', 'SDA', 'XDA', 'XCL', 'AD0', 'INT'];
  // kart grubu eğim için merkezden döner; başlık sabit kalır
  const board = new THREE.Group();
  board.position.set(bcx, HB, bcz);
  const bs = new THREE.Group();
  const pc = pcb(w, d, {
    color: 'blue',
    px: pxFor(w, d),
    holes: [[-w / 2 + mm(2.6), -d / 2 + mm(2.6), mm(1.5)], [w / 2 - mm(2.6), -d / 2 + mm(2.6), mm(1.5)]],
    draw(ctx, S) {
      for (let i = 0; i < 8; i++) {
        const x = (i - 3.5) * pitch;
        silkPad(ctx, S, x, d / 2 - mm(2.3), 0.85, i === 0);
        silkText(ctx, S, names[i], x, d / 2 - mm(4.4), 0.8, { rot: -Math.PI / 2, align: 'left' });
      }
      silkText(ctx, S, 'GY-521', 0, -d / 2 + mm(1.6), 1.3);
      // eksen okları
      ctx.strokeStyle = S.silk;
      ctx.lineWidth = S.r(mm(0.25));
      ctx.beginPath();
      ctx.moveTo(S.x(mm(4)), S.z(-mm(1)));
      ctx.lineTo(S.x(mm(8.5)), S.z(-mm(1)));
      ctx.moveTo(S.x(mm(4)), S.z(-mm(1)));
      ctx.lineTo(S.x(mm(4)), S.z(-mm(5.5)));
      ctx.stroke();
      silkText(ctx, S, 'X', mm(9.4), -mm(1), 1);
      silkText(ctx, S, 'Y', mm(4), -mm(6.2), 1);
      silkRect(ctx, S, 0, -mm(1.5), mm(5), mm(5), 0.15);
    },
  });
  bs.add(pc);
  const bt = PT;
  bs.add(smd('qfn', 0, -mm(1.5), bt, { w: 4, d: 4, h: 0.9, n: 24, marking: ['MPU', '6050'] }));
  bs.add(smd('sot23', -mm(6.5), -mm(3), bt, { w: 2.9, d: 1.6, h: 1.1, marking: ['662K'] }));
  for (const [x, z, k, r] of [[-3.8, 2, 'c', 0], [3.8, 2, 'c', 0], [-6.5, 0.5, 'c', 0], [6.8, -3.8, 'r', Math.PI / 2], [7.6, 0.4, 'r', Math.PI / 2], [-3.6, -5.2, 'c', 0], [3.6, -5.2, 'r', 0]]) chip0805(bs, mm(x), mm(z), bt, k, r);
  const pwr = ledSmd(bs, board, -mm(7.8), bt, mm(0.6), 0x22dd55, { rot: Math.PI / 2 });
  board.add(bake(bs));
  g.add(board);
  const s = new THREE.Group();
  s.add(headerDown(pins, HB));
  for (const [x, z] of pins) s.add(at(cylY(mm(0.4), mm(0.95), mm(0.6), M.solder(), 10), x, TOP + mm(0.3), z));
  g.add(bake(s));
  Object.assign(g.userData, { board, pwr });
  return g;
}

// ---------------------------------------------------------------- HC-05 (ZS-040 taşıyıcı kart)

function hc05(c) {
  const g = new THREE.Group();
  const w = mm(15.5);
  const d = mm(37.3);
  const B = board(c, w, d, {
    color: 'blue',
    labels: ['STATE', 'RXD', 'TXD', 'GND', 'VCC', 'EN'],
    labelRot: -Math.PI / 2,
    labelDz: -mm(1.9),
    labelH: 0.85,
    draw(ctx, S) {
      silkText(ctx, S, 'ZS-040', -mm(4.5), -S.d / 2 + mm(1.3), 0.9);
      silkText(ctx, S, 'LEVEL:3.3V', mm(4), S.d / 2 - mm(11.6), 0.75);
    },
  });
  const { s, top } = B;
  const [lx, lz] = B.P(mm(5.8), B.loc[0][1] - mm(7.4));
  const ledMat = new THREE.MeshStandardMaterial({ color: 0xd9d2c4, emissive: 0xff2020, emissiveIntensity: 0, roughness: 0.25 });
  s.add(at(rbox(mm(1.6), mm(0.45), mm(1), pbr(0xeee7d2, { rough: 0.5 }), mm(0.05)), lx, top + mm(0.22), lz));
  const lens = rbox(mm(1.0), mm(0.3), mm(0.8), ledMat, mm(0.08));
  g.add(at(lens, lx, top + mm(0.55), lz));
  // KEY düğmesi, 3,3 V regülatör (SOT-23-5), pasifler
  const [bx, bz] = B.P(-mm(4.5), B.loc[0][1] - mm(7.2));
  s.add(at(rbox(mm(4.2), mm(1.6), mm(3.2), pbr(0xeeeeea, { rough: 0.5 }), mm(0.3)), bx, top + mm(0.8), bz));
  s.add(at(rbox(mm(2), mm(0.6), mm(1.2), M.black(), mm(0.2)), bx, top + mm(1.8), bz));
  s.add(ic(B, 'sot23', mm(1), B.loc[0][1] - mm(7.2), { w: 2.9, d: 1.6, h: 1.1, marking: ['LM'] }));
  chip0805(s, ...B.P(mm(4.2), B.loc[0][1] - mm(5)), top, 'r');
  chip0805(s, ...B.P(-mm(1.5), B.loc[0][1] - mm(4.8)), top, 'c');
  // yeşil HC-05 modülü 27 × 13 mm (yarım delikli kenar pedleri, PCB anten ucu)
  const mw = mm(13);
  const md = mm(27);
  const mz = B.cz - d / 2 + mm(0.3) + md / 2;
  const mod = pcb(mw, md, {
    color: 'green',
    t: mm(0.8),
    px: pxFor(mw, md),
    draw(ctx, S) {
      for (let i = 0; i < 13; i++) {
        for (const k of [-1, 1]) {
          ctx.fillStyle = '#e2c36b';
          ctx.fillRect(S.x(k * (mw / 2) - mm(0.8)), S.z(-md / 2 + mm(9) + i * mm(1.5)) - S.r(mm(0.4)), S.r(mm(1.6)), S.r(mm(0.8)));
        }
      }
      // menderes anten
      ctx.strokeStyle = '#d7b85c';
      ctx.lineWidth = S.r(mm(0.5));
      ctx.beginPath();
      let x = -mw / 2 + mm(1.2);
      ctx.moveTo(S.x(x), S.z(-md / 2 + mm(6.5)));
      for (let i = 0; i < 6; i++) {
        ctx.lineTo(S.x(x), S.z(-md / 2 + mm(1.2)));
        x += mm(1);
        ctx.lineTo(S.x(x), S.z(-md / 2 + mm(1.2)));
        ctx.lineTo(S.x(x), S.z(-md / 2 + mm(5.5)));
        x += mm(1);
        ctx.lineTo(S.x(x), S.z(-md / 2 + mm(5.5)));
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(S.x(-mw / 2), S.z(-md / 2 + mm(7.2)), S.r(mw), S.r(mm(0.4)));
    },
  });
  mod.position.set(B.cx, top + mm(0.05), mz);
  s.add(mod);
  const mt = top + mm(0.85);
  s.add(smd('qfn', B.cx, mz + mm(1.5), mt, { w: 6.5, d: 6.5, h: 1, n: 0, marking: ['BC417'] }));
  s.add(smd('soic', B.cx, mz + mm(8.4), mt, { w: 4.9, d: 3.9, h: 1.2, n: 8 }));
  s.add(at(rbox(mm(3.2), mm(0.8), mm(2.5), M.nickel(), mm(0.2)), B.cx + mm(3.4), mt + mm(0.4), mz - mm(3.8)));
  for (const [x, z] of [[-4.2, -3.2], [-4.2, 5.2], [4.3, 5.2], [-4.4, 11.4], [4.4, 11.4], [0, -4.4]]) chip0805(s, B.cx + mm(x), mz + mm(z), mt, 'c', Math.PI / 2);
  g.add(bake(s));
  Object.assign(g.userData, { ledMat });
  return g;
}

// ---------------------------------------------------------------- MQ-2 / KY-038 ses / YL-83 yağmur (LM393 karşılaştırıcı kartları)

const FC = {
  mq2: { w: 22, d: 33, color: 'blue' },
  soundsensor: { w: 15, d: 35, color: 'red' },
  rain: { w: 16, d: 30, color: 'blue' },
};

function fcModule(kind) {
  return (c) => {
    const g = new THREE.Group();
    const D = FC[kind];
    const w = mm(D.w);
    const d = mm(D.d);
    const B = board(c, w, d, {
      color: D.color,
      labels: ['VCC', 'GND', 'DO', 'AO'],
      labelDz: -mm(2.2),
      labelH: 0.9,
      holes: kind === 'mq2' ? [[-w / 2 + mm(2), -d / 2 + mm(2), mm(1.2)], [w / 2 - mm(2), -d / 2 + mm(2), mm(1.2)]] : kind === 'soundsensor' ? [[0, -d / 2 + mm(15.5), mm(1.5)]] : [[0, -mm(1.8), mm(1.5)]],
      draw(ctx, S) {
        const ledZ = S.d / 2 - mm(2.5);
        silkText(ctx, S, 'PWR', -S.w / 2 + mm(2), ledZ - mm(2.4), 0.75, { align: 'left' });
        silkText(ctx, S, 'DO', S.w / 2 - mm(2), ledZ - mm(2.4), 0.75, { align: 'right' });
        if (kind === 'rain') {
          silkPad(ctx, S, -mm(1.27), -S.d / 2 + mm(2.4), 0.85, true);
          silkPad(ctx, S, mm(1.27), -S.d / 2 + mm(2.4), 0.85);
        }
        trace(ctx, S, [[-mm(3), S.d / 2 - mm(4)], [-mm(3), -mm(4)], [mm(2), -mm(6)]], 0.3);
      },
    });
    const { s, top } = B;
    const z0 = B.loc[0][1];
    const [p1x, p1z] = B.P(-w / 2 + mm(2), d / 2 - mm(2.5));
    const [p2x, p2z] = B.P(w / 2 - mm(2), d / 2 - mm(2.5));
    const pwr = ledSmd(s, g, p1x, top, p1z, 0xff2a2a, { rot: Math.PI / 2 });
    const det = ledSmd(s, g, p2x, top, p2z, 0x22dd44, { rot: Math.PI / 2 });
    const pot = (lx, lz, rot = 0) => {
      const [x, z] = B.P(lx, lz);
      pot3296(s, x, z, top, rot);
    };
    if (kind === 'mq2') {
      pot(-mm(3.5), z0 - mm(5.6));
      s.add(ic(B, 'soic', mm(6.6), z0 - mm(6), { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['LM393'], rot: Math.PI / 2 }));
      chip0805(s, ...B.P(mm(9.5), z0 - mm(2.6)), top, 'r', Math.PI / 2);
      chip0805(s, ...B.P(-mm(9.5), z0 - mm(5.6)), top, 'r', Math.PI / 2);
      // MQ-2: bakalit taban Ø19,8 + çift katlı paslanmaz örgü kapak, toplam 16 mm
      const [sx, sz] = B.P(0, -d / 2 + mm(10.5));
      s.add(at(cylY(mm(9.9), mm(9.9), mm(6.2), pbr(0x3d2a1c, { rough: 0.7 }), 40), sx, top + mm(3.1), sz));
      s.add(at(cylY(mm(9.7), mm(9.7), mm(1.2), M.steel(), 40), sx, top + mm(6.6), sz));
      const capSide = new THREE.Mesh(new THREE.CylinderGeometry(mm(8.6), mm(8.6), mm(8.6), 40, 1, true), meshMat(6));
      capSide.position.set(sx, top + mm(11.5), sz);
      s.add(capSide);
      s.add(at(cylY(mm(8.6), mm(8.6), mm(0.1), meshMat(3), 40), sx, top + mm(15.8), sz));
      s.add(at(new THREE.Mesh(new THREE.TorusGeometry(mm(8.6), mm(0.5), 6, 40).rotateX(Math.PI / 2), M.steel()), sx, top + mm(15.8), sz));
      s.add(at(new THREE.Mesh(new THREE.TorusGeometry(mm(8.6), mm(0.45), 6, 40).rotateX(Math.PI / 2), M.steel()), sx, top + mm(7.3), sz));
    } else if (kind === 'soundsensor') {
      pot(mm(3), -mm(1), Math.PI / 2);
      s.add(ic(B, 'soic', -mm(3.6), -mm(1.6), { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['LM393'], rot: Math.PI / 2 }));
      for (const [x, z] of [[-4.5, 6.8], [0, 7], [4.5, 7.2], [-4.8, -7.6]]) chip0805(s, ...B.P(mm(x), mm(z)), top, 'r', Math.PI / 2);
      // elektret mikrofon Ø9,7 × 6,7 mm, üstü siyah keçe
      const [mx, mz] = B.P(0, -d / 2 + mm(6));
      s.add(at(cylY(mm(4.85), mm(4.85), mm(6.4), pbr(0xb9bec5, { metal: 0.85, rough: 0.35 }), 32), mx, top + mm(0.6) + mm(3.2), mz));
      s.add(at(cylY(mm(4.3), mm(4.3), mm(0.1), pbr(0x101010, { rough: 0.95 }), 32), mx, top + mm(7.05), mz));
      s.add(at(new THREE.Mesh(new THREE.TorusGeometry(mm(4.55), mm(0.3), 6, 32).rotateX(Math.PI / 2), pbr(0xb9bec5, { metal: 0.85, rough: 0.35 })), mx, top + mm(7), mz));
      for (const k of [-1, 1]) s.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.5), mm(0.8), mm(0.5)), M.tin()), mx + k * mm(1.27), top + mm(0.3), mz));
    } else {
      pot(-mm(2.5), z0 - mm(6));
      s.add(ic(B, 'soic', mm(2.6), -mm(5.2), { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['LM393'], rot: Math.PI / 2 }));
      for (const [x, z] of [[-5.2, -5], [5.6, 0.6], [-5.2, -8], [5.4, -9]]) chip0805(s, ...B.P(mm(x), mm(z)), top, 'r', Math.PI / 2);
      // plaka bağlantısı: 2 pin başlık (yukarı), dişi jumper'lar
      const [hx, hz] = B.P(0, -d / 2 + mm(2.4));
      const plateZ = hz - mm(14) - mm(20);
      const plateX = B.cx;
      const pw = mm(54);
      const pd = mm(40);
      const plate = pcb(pw, pd, {
        color: 'blue',
        px: pxFor(pw, pd),
        holes: [[-pw / 2 + mm(3), -pd / 2 + mm(3), mm(1.5)], [pw / 2 - mm(3), -pd / 2 + mm(3), mm(1.5)]],
        draw(ctx, S) {
          // iç içe geçmiş iki tarak (nikel kaplı)
          ctx.fillStyle = '#d3d6db';
          const x0 = -pw / 2 + mm(5);
          const x1 = pw / 2 - mm(5);
          const za = -pd / 2 + mm(6);
          const zb = pd / 2 - mm(4.5);
          ctx.fillRect(S.x(x0), S.z(za), S.r(mm(1.4)), S.r(zb - za));
          ctx.fillRect(S.x(x1 - mm(1.4)), S.z(za), S.r(mm(1.4)), S.r(zb - za));
          let k = 0;
          for (let z = za; z <= zb - mm(1); z += mm(2.2)) {
            const left = k % 2 === 0;
            ctx.fillRect(S.x(left ? x0 : x0 + mm(3)), S.z(z), S.r(x1 - x0 - mm(3)), S.r(mm(1.1)));
            k++;
          }
          ctx.fillRect(S.x(-mm(1.27) - mm(0.6)), S.z(zb), S.r(mm(1.2)), S.r(mm(2.8)));
          silkPad(ctx, S, -mm(1.27), pd / 2 - mm(2), 0.85, true);
          silkPad(ctx, S, mm(1.27), pd / 2 - mm(2), 0.85);
        },
      });
      plate.position.set(plateX, 0, plateZ);
      s.add(plate);
      const ptop = PT;
      const pins2 = [[hx - mm(1.27), hz, top], [hx + mm(1.27), hz, top]];
      const pins3 = [[plateX - mm(1.27), plateZ + pd / 2 - mm(2), ptop], [plateX + mm(1.27), plateZ + pd / 2 - mm(2), ptop]];
      const wc = [0xc9231d, 0x1b1b1e];
      for (const set of [pins2, pins3]) {
        for (const [x, z, y] of set) {
          s.add(at(rbox(mm(2.5), mm(2.5), mm(2.5), M.nylon(), mm(0.25)), x, y + mm(1.25), z));
          s.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.64), mm(8), mm(0.64)), M.gold()), x, y + mm(3.5), z));
          s.add(at(rbox(mm(2.5), mm(14), mm(2.5), M.black(), mm(0.3)), x, y + mm(2.5) + mm(7), z));
        }
      }
      pins2.forEach(([x, z, y], i) => {
        const [x2, z2, y2] = pins3[i];
        s.add(cable([[x, y + mm(16.5), z], [x, y + mm(26), z - mm(6)], [(x + x2) / 2, mm(24), (z + z2) / 2], [x2, y2 + mm(24), z2 + mm(6)], [x2, y2 + mm(16.5), z2]], mm(0.7), pbr(wc[i], { rough: 0.45 }), 40));
      });
    }
    g.add(bake(s));
    Object.assign(g.userData, { pwr, det });
    return g;
  };
}

function statusUpdate(obj, c, r) {
  const ud = obj.userData;
  const on = (r?.V || 0) > 2.5;
  setLed(ud.pwr, on);
  setLed(ud.det, on && !!r?.detect);
}

// ---------------------------------------------------------------- kayıt

export const MODELS = {
  servo: { build: servo, update: EXTRA.servo.update },
  lcd: { build: lcd, update: lcdUpdate },
  hcsr04: {
    build: hcsr04,
    update(obj, c) {
      const ud = obj.userData;
      const d = Math.min(12, 1.5 + c.props.distance / 25);
      ud.target.position.set(ud.cx, 0, ud.zF - d);
      ud.beam.scale.set(1, d, 1);
      ud.beam.position.set(ud.cx, ud.yc, ud.zF - d / 2);
    },
  },
  dht11: { build: dht, update: pwrUpdate },
  pir: { build: pir, update: EXTRA.pir.update },
  neopixel: { build: neopixel, update: neopixelUpdate },
  joystick: { build: joystick, update: joystickUpdate },
  stepper: { build: stepper, update: EXTRA.stepper.update },
  soil: { build: soil, update: pwrUpdate },
  oled: { build: oled, update: MOD2.oled.update },
  keypad: { build: keypad, update: keypadUpdate },
  encoder: { build: encoder, update: encoderUpdate },
  irrecv: { build: irrecv, update: MOD2.irrecv.update },
  tm1637: { build: tm1637, update: MOD2.tm1637.update },
  max7219: { build: max7219, update: max7219Update },
  mpu6050: {
    build: mpu,
    update(obj, c, r) {
      MOD2.mpu6050.update(obj, c, r);
      pwrUpdate(obj, c, r);
    },
  },
  hc05: { build: hc05, update: MOD2.hc05.update },
  mq2: { build: fcModule('mq2'), update: statusUpdate },
  soundsensor: { build: fcModule('soundsensor'), update: statusUpdate },
  rain: { build: fcModule('rain'), update: statusUpdate },
};
