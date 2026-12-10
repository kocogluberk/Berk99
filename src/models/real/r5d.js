// r5d 3B modelleri (gerçek ölçülü): 1,8" ST7735 ve 2,2" ILI9341 TFT kartları, Nokia 5110, 1,3" SH1106 OLED, 1088AS matris,
// FS90R sürekli servo, N20 enkoderli motor, NEMA17 (17HS4401) + GT2 kasnak, A4988 / DRV8825 StepStick kartları, IBT-2 (BTS7960),
// DRV8833 ve L9110S sürücü kartları, DFPlayer Mini. Ölçüler üretici çizimlerinden ve yaygın klon kartlardan (mm);
// terminal konumları parça tanımlarından (localTerminals) okunur, pinler / bacaklar terminalde y = 0'da biter.
import * as THREE from 'three';
import { mm, M, pbr, at, rbox, cylY, cylX, lathe, latheX, wirePath, extrudeXZ, roundRectPts, pcb, silkText, silkRect, silkPad, trace, headerDown, smd, screwTerminal, printText, decal, canvasTex } from './kit.js';
import { moduleBoard, ledChip, setLed, r0603, c0603, ptext } from './newparts.js';
import { screen } from '../common.js';
import { surfStd } from './surface.js';
import { localTerminals } from '../../parts/index.js';
import { MODELS as MODA } from './modulesA.js';
import { MATRIX1088 } from '../../parts/r5d.js';

const T = (c) => localTerminals(c).map((p) => [p.x, p.z]);
const PI = Math.PI;
const L = (v) => mm(v);
const BY = mm(2.5); // modül kartı alt yüzü (başlık plastiği üstü)

function every(ud, dt, period, fn) {
  ud._t = (ud._t || 0) + dt;
  if (ud._t < period && ud._drawn) return;
  ud._t = 0;
  ud._drawn = true;
  fn();
}

// ---------------------------------------------------------------- grafik ekran çizici

/**
 * Kütüphanenin çizim listesini (ops) ekran dokusuna çizer. o: { W, H (fiziksel piksel), kind: 'tft' | 'oled' | 'lcd' }
 * r: { on, bl, ops, rot, invert, contrast }
 */
export function paintGfx(ctx, cw, ch, r, o) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  const bl = r?.bl ?? 0;
  const powered = (r?.V ?? 0) > 2.5;
  // renkler
  let onC;
  let offC;
  if (o.kind === 'oled') {
    onC = '#e9f4ff';
    offC = '#000000';
  } else if (o.kind === 'lcd') {
    // yansıtıcı STN: arka ışık sönükken gri-yeşil, yanınca mavimsi beyaz
    const c = r?.contrast ?? 50;
    const k = clamp01((c - 20) / 40);
    offC = bl > 0.05 ? mix('#5f6f62', '#bfe3ef', bl) : '#5d6a5c';
    onC = c > 85 ? '#0f1512' : mix(offC, '#121915', 0.25 + 0.75 * k);
    if (c > 75) offC = mix(offC, '#121915', clamp01((c - 75) / 30) * 0.8);
  }
  if (o.kind === 'tft') {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, cw, ch);
    if (!powered || bl <= 0) return;
    if (!r?.on) {
      // başlatılmamış TFT: arka ışık açık, panel beyaz
      ctx.fillStyle = mix('#000000', '#e8eef2', bl);
      ctx.fillRect(0, 0, cw, ch);
      return;
    }
  } else {
    ctx.fillStyle = offC;
    ctx.fillRect(0, 0, cw, ch);
    if (!r?.on) return;
  }
  const sx = cw / o.W;
  const sy = ch / o.H;
  ctx.scale(sx, sy);
  const rot = r.rot || 0;
  if (rot === 1) {
    ctx.translate(o.W, 0);
    ctx.rotate(PI / 2);
  } else if (rot === 2) {
    ctx.translate(o.W, o.H);
    ctx.rotate(PI);
  } else if (rot === 3) {
    ctx.translate(0, o.H);
    ctx.rotate(-PI / 2);
  }
  const C = (v) => (o.kind === 'tft' ? v : v ? onC : offC);
  ctx.lineWidth = 1;
  for (const p of r.ops || []) {
    const col = p.color == null ? null : C(p.color);
    if (col) {
      ctx.fillStyle = col;
      ctx.strokeStyle = col;
    }
    switch (p.op) {
      case 'fill':
        ctx.fillRect(-2, -2, Math.max(o.W, o.H) + 4, Math.max(o.W, o.H) + 4);
        break;
      case 'px':
        ctx.fillRect(p.x, p.y, 1, 1);
        break;
      case 'line':
        ctx.beginPath();
        ctx.moveTo(p.x0 + 0.5, p.y0 + 0.5);
        ctx.lineTo(p.x1 + 0.5, p.y1 + 0.5);
        ctx.stroke();
        break;
      case 'rect':
      case 'rrect':
        rr(ctx, p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1, p.op === 'rrect' ? p.r : 0);
        ctx.stroke();
        break;
      case 'frect':
      case 'frrect':
        rr(ctx, p.x, p.y, p.w, p.h, p.op === 'frrect' ? p.r : 0);
        ctx.fill();
        break;
      case 'circ':
      case 'fcirc':
        ctx.beginPath();
        ctx.arc(p.x + 0.5, p.y + 0.5, p.r + (p.op === 'fcirc' ? 0.5 : 0), 0, PI * 2);
        if (p.op === 'circ') ctx.stroke();
        else ctx.fill();
        break;
      case 'tri':
      case 'ftri': {
        const q = p.pts;
        ctx.beginPath();
        ctx.moveTo(q[0] + 0.5, q[1] + 0.5);
        ctx.lineTo(q[2] + 0.5, q[3] + 0.5);
        ctx.lineTo(q[4] + 0.5, q[5] + 0.5);
        ctx.closePath();
        if (p.op === 'tri') ctx.stroke();
        else ctx.fill();
        break;
      }
      case 'text': {
        const n = p.s.length;
        if (p.bg != null) {
          ctx.fillStyle = C(p.bg);
          ctx.fillRect(p.x, p.y, n * 6 * p.size, 8 * p.size);
        }
        ctx.fillStyle = C(p.fg);
        ctx.font = `bold ${8 * p.size}px ui-monospace, "Courier New", monospace`;
        ctx.textBaseline = 'top';
        for (let i = 0; i < n; i++) ctx.fillText(p.s[i], p.x + i * 6 * p.size, p.y + 0.5 * p.size, 5.6 * p.size);
        break;
      }
      default:
        break;
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (r.invert) {
    ctx.globalCompositeOperation = 'difference';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (o.kind === 'tft' && bl < 1) {
    ctx.globalAlpha = 1 - bl;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, cw, ch);
    ctx.globalAlpha = 1;
  }
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));
function mix(a, b, k) {
  const A = new THREE.Color(a);
  const B = new THREE.Color(b);
  return `#${A.lerp(B, clamp01(k)).getHexString()}`;
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (!r) {
    ctx.rect(x, y, w, h);
    return;
  }
  const q = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + q, y);
  ctx.arcTo(x + w, y, x + w, y + h, q);
  ctx.arcTo(x + w, y + h, x, y + h, q);
  ctx.arcTo(x, y + h, x, y, q);
  ctx.arcTo(x, y, x + w, y, q);
  ctx.closePath();
}

/** Ekran güncelleyici: içerik değişince yeniden çizer */
function gfxUpdate(o) {
  return (obj, c, r, dt) => {
    const ud = obj.userData;
    every(ud, dt, 0.08, () => {
      const key = `${r?.ver}|${r?.on}|${(r?.bl ?? 0).toFixed(2)}|${r?.rot}|${r?.invert}|${r?.contrast}|${(r?.V ?? 0) > 2.5}`;
      if (key === ud.key) return;
      ud.key = key;
      ud.disp.userData.draw((ctx, w, h) => paintGfx(ctx, w, h, r, o));
    });
  };
}

/** Ekran camı + çerçeve: (cx, cz) merkez, gövde w × d × h; etkin alan aw × ad, merkezden dz kayık */
function lcdGlass(g, s, { cx, cz, y, w, d, h, aw, ad, dz = 0, px, bezel = 0x101114, frame }) {
  s.add(at(rbox(w, h, d, pbr(bezel, { rough: 0.35 }), mm(0.2)), cx, y + h / 2, cz));
  if (frame) frame(s);
  const disp = screen(aw, ad, px);
  disp.position.set(cx, y + h + mm(0.02), cz + dz);
  disp.userData.keep = true;
  g.add(disp);
  return disp;
}

// ---------------------------------------------------------------- 1,8" ST7735 (KMR-1.8 SPI kırmızı kart)

function st7735(c) {
  const { g, top, P, cx, cz } = moduleBoard(c, {
    w: 34.5,
    d: 58.5,
    color: 'red',
    edge: 1.6,
    holes: [[-14.2, -26.2, 1.5], [14.2, -26.2, 1.5], [-14.2, 26.2, 1.5], [14.2, 26.2, 1.5]],
    labelOff: -2.3,
    draw: (ctx, S) => {
      silkText(ctx, S, '1.8 TFT SPI 128*160', 0, L(22.6), 1.3);
      silkText(ctx, S, 'V1.1', L(11), L(-27.2), 1);
      trace(ctx, S, [[L(-8), L(24)], [L(-8), L(19)], [L(8), L(19)]], 0.3);
    },
  });
  const s = new THREE.Group();
  // cam modül 34 × 45,83 × 2,45 mm; etkin alan 28,03 × 35,04 mm (FPC tarafına 1,9 mm kayık)
  const gz = cz - mm(4.2);
  const disp = lcdGlass(g, s, { cx, cz: gz, y: top + mm(0.15), w: mm(34), d: mm(45.83), h: mm(2.45), aw: mm(28.03), ad: mm(35.04), dz: -mm(1.9), px: 256 });
  // çerçevenin iç kenarı (gri metal-boyalı) ve FPC dönüşü
  s.add(at(rbox(mm(30.2), mm(0.06), mm(39.2), pbr(0x2b2d31, { rough: 0.5 }), 0), cx, top + mm(2.58), gz - mm(1.9)));
  const fpc = pbr(0xc87c24, { rough: 0.35 });
  s.add(at(rbox(mm(16), mm(0.12), mm(3), fpc, 0), cx, top + mm(0.2), gz - mm(24.2)));
  // kart altı ön kısım: 3,3 V regülatör (SOT-23-5 / 662K), dirençler, kapasitör
  g.add(smd('sot23', ...P(-9.5, 23.6), top, { w: 2.9, d: 1.6, h: 1.1, marking: ['662K'] }));
  for (const lx of [-4.5, -2.4, 6.2]) g.add(r0603(...P(lx, 23.8), top, 0));
  g.add(c0603(...P(9.6, 23.8), top, 0));
  g.add(s);
  g.userData.disp = disp;
  return g;
}

// ---------------------------------------------------------------- 2,2" ILI9341 (9 pin, kırmızı kart)

function ili9341(c) {
  const { g, top, P, cx, cz } = moduleBoard(c, {
    w: 44,
    d: 67,
    color: 'red',
    edge: 1.6,
    holes: [[-19, -30.5, 1.5], [19, -30.5, 1.5], [-19, 30.5, 1.5], [19, 30.5, 1.5]],
    draw: (ctx, S) => {
      silkText(ctx, S, '2.2inch SPI Module ILI9341 SKU:MSP2202', 0, L(27), 1.2);
      silkText(ctx, S, 'J1', L(15.5), L(30), 1);
    },
  });
  const s = new THREE.Group();
  // cam modül 40,4 × 55,6 × 2,4 mm; etkin alan 33,84 × 45,12 mm
  const gz = cz - mm(4);
  const disp = lcdGlass(g, s, { cx, cz: gz, y: top + mm(0.15), w: mm(40.4), d: mm(55.6), h: mm(2.4), aw: mm(33.84), ad: mm(45.12), dz: -mm(2), px: 360 });
  s.add(at(rbox(mm(36), mm(0.06), mm(49), pbr(0x2b2d31, { rough: 0.5 }), 0), cx, top + mm(2.53), gz - mm(2)));
  const fpc = pbr(0xc87c24, { rough: 0.35 });
  s.add(at(rbox(mm(20), mm(0.12), mm(3), fpc, 0), cx, top + mm(0.2), gz - mm(29.2)));
  g.add(smd('sot23', ...P(-12, 28.4), top, { w: 2.9, d: 1.6, h: 1.1, marking: ['J3Y'] }));
  g.add(smd('sot23', ...P(12, 25.6), top, { w: 6.5, d: 3.5, h: 1.6, marking: ['AMS1117', '3.3'] }));
  for (const lx of [-6, -3.8, 3.6]) g.add(r0603(...P(lx, 28.4), top, 0));
  // J1 lehim köprüsü (3,3 V'ta kısa devre)
  g.add(at(rbox(mm(2.4), mm(0.1), mm(1.2), M.solder(), mm(0.1)), ...pAt(P(15.5, 31.4), top + mm(0.05))));
  g.add(s);
  g.userData.disp = disp;
  return g;
}
const pAt = ([x, z], y) => [x, y, z];

// ---------------------------------------------------------------- Nokia 5110 (PCD8544)

function nokia5110(c) {
  const { g, top, P, cx, cz } = moduleBoard(c, {
    w: 43.6,
    d: 43.1,
    color: 'red',
    edge: 1.5,
    holes: [[-19.3, -18.9, 1.25], [19.3, -18.9, 1.25], [-19.3, 18.9, 1.25], [19.3, 18.9, 1.25]],
    draw: (ctx, S) => {
      // alt sıradaki ikinci başlık pedleri (kullanılmayan)
      for (let i = 0; i < 8; i++) silkPad(ctx, S, L(-8.89 + i * 2.54), L(-19.6), 0.8, i === 0);
      silkText(ctx, S, 'Nokia 5110', 0, L(16.8), 1.2);
    },
  });
  const s = new THREE.Group();
  // LCD camı + iletken lastik (zebra) yükseltici, üstte paslanmaz çelik çerçeve (4 kıvrık tırnak)
  const gz = cz - mm(1.2);
  const fy = top + mm(2.6);
  s.add(at(rbox(mm(38.8), mm(2.6), mm(32.8), pbr(0xeef0f0, { rough: 0.6 }), mm(0.3)), cx, top + mm(1.3), gz));
  const steel = M.steel();
  const frame = extrudeXZ(roundRectPts(mm(40), mm(33.6), mm(0.6)), mm(0.4), steel, [roundRectPts(mm(32.4), mm(24.2), mm(0.3)).map(([x, z]) => [x, z + mm(0.6)])]);
  frame.position.set(cx, fy, gz);
  s.add(frame);
  for (const [dx, dz] of [[-12, -17], [12, -17], [-12, 17], [12, 17]]) s.add(at(rbox(mm(3.2), mm(3), mm(0.4), steel, 0), cx + mm(dx), top + mm(1.4), gz + mm(dz)));
  // cam (etkin alan 30 × 22 mm)
  const disp = screen(mm(31.6), mm(23.6), 252);
  disp.position.set(cx, fy + mm(0.02), gz + mm(0.6));
  disp.userData.keep = true;
  g.add(disp);
  // kart üstü: 4 arka ışık direnci (görünür), 0805 kapasitör
  for (const lx of [-15.5, -13.3]) g.add(r0603(...P(lx, 17.6), top, PI / 2));
  g.add(c0603(...P(15.4, 17.6), top, PI / 2));
  g.add(s);
  g.userData.disp = disp;
  return g;
}

// ---------------------------------------------------------------- 1,3" SH1106 OLED

function sh1106(c) {
  const { g, top, P, cx, cz } = moduleBoard(c, {
    w: 35.4,
    d: 33.5,
    color: 'black',
    edge: 1.6,
    holes: [[-15.2, -14.25, 1], [15.2, -14.25, 1], [-15.2, 14.25, 1], [15.2, 14.25, 1]],
    draw: (ctx, S) => {
      silkText(ctx, S, '1.3 OLED', L(-9), L(14.6), 1.1);
      silkText(ctx, S, 'IIC', L(9), L(14.6), 1.1);
    },
  });
  const s = new THREE.Group();
  // cam 34,5 × 23 × 1,45 mm (sürücü kısmı FPC tarafında), etkin alan 29,42 × 14,7 mm
  const gz = cz - mm(2.4);
  const glass = pbr(0x0b0c0f, { rough: 0.12, surf: 'screenGlass' });
  s.add(at(rbox(mm(34.5), mm(0.7), mm(23), glass, mm(0.1)), cx, top + mm(0.6), gz));
  s.add(at(rbox(mm(34.5), mm(0.75), mm(19.6), glass, mm(0.1)), cx, top + mm(1.3), gz + mm(1.7)));
  s.add(at(rbox(mm(16), mm(0.4), mm(1), pbr(0x2a2c31, { metal: 1, rough: 0.3 }), 0), cx, top + mm(1.2), gz - mm(10.2)));
  const fpc = pbr(0xc87c24, { rough: 0.35 });
  s.add(at(rbox(mm(13), mm(0.12), mm(3.5), fpc, 0), cx, top + mm(0.3), gz - mm(12.4)));
  // kart: 662K regülatör + I2C çekme dirençleri + kapasitörler (pin tarafında)
  g.add(smd('sot23', ...P(-6, 12.2), top, { w: 2.9, d: 1.6, h: 1.1, marking: ['662K'] }));
  for (const lx of [2.5, 4.5]) g.add(r0603(...P(lx, 12.2), top, PI / 2));
  for (const lx of [-11.5, 8.5]) g.add(c0603(...P(lx, 12.2), top, PI / 2));
  const disp = screen(mm(29.42), mm(14.7), 256);
  disp.position.set(cx, top + mm(1.7), gz + mm(2.2));
  disp.userData.keep = true;
  g.add(disp);
  g.add(s);
  g.userData.disp = disp;
  return g;
}

// ---------------------------------------------------------------- 1088AS 8×8 matris (sürücüsüz)

function matrix1088(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const xs = pins.map((p) => p[0]);
  const zs = pins.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const lift = mm(0.6);
  const H = mm(7.8);
  // gövde: beyaz yan duvarlar, siyah ön yüz; bacaklar 0,5 mm kalaylı
  g.add(at(rbox(mm(32), H, mm(32), pbr(0xe6e3dc, { rough: 0.55 }), mm(0.3)), cx, lift + H / 2, cz));
  for (const [x, z] of pins) g.add(at(rbox(mm(0.5), lift + mm(3.5), mm(0.25), M.tin(), 0), x, (lift - mm(3.5) + lift) / 2 + mm(1.5), z));
  const side = decal(mm(14), mm(2.4), (ctx, w, h) => {
    ctx.fillStyle = '#2a2b30';
    ctx.font = `700 ${h * 0.75}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1088AS', w / 2, h / 2);
  });
  side.position.set(cx, lift + H * 0.45, cz + mm(16.02));
  g.add(side);
  const mapC = document.createElement('canvas');
  const emC = document.createElement('canvas');
  mapC.width = mapC.height = emC.width = emC.height = 128;
  const mapT = new THREE.CanvasTexture(mapC);
  mapT.colorSpace = THREE.SRGBColorSpace;
  const emT = new THREE.CanvasTexture(emC);
  emT.colorSpace = THREE.SRGBColorSpace;
  const fm = surfStd({ map: mapT, emissive: 0xffffff, emissiveMap: emT, emissiveIntensity: 1, roughness: 0.45 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(mm(31.6), mm(31.6)), fm);
  face.rotation.x = -PI / 2;
  face.position.set(cx, lift + H + mm(0.02), cz);
  face.userData.keep = true;
  g.add(face);
  Object.assign(g.userData, { mapC, emC, mapT, emT, mKey: null, glow: { x: cx, y: lift + H + mm(6), z: cz, color: 0xff2020 } });
  drawDots(g.userData, []);
  return g;
}

function drawDots(ud, lit) {
  const key = lit.map((v) => Math.round(Math.min(1.4, v) * 10)).join('');
  if (ud.mKey === key) return;
  ud.mKey = key;
  const a = ud.mapC.getContext('2d');
  const e = ud.emC.getContext('2d');
  a.fillStyle = '#141519';
  a.fillRect(0, 0, 128, 128);
  e.fillStyle = '#000';
  e.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 8; r++) {
    for (let k = 0; k < 8; k++) {
      const v = Math.min(1, lit[r * 8 + k] || 0);
      const x = 8 + k * 16;
      const y = 8 + r * 16;
      a.fillStyle = v > 0.03 ? mix('#d9d5cb', '#ff3424', Math.min(1, v * 3)) : '#d9d5cb';
      a.beginPath();
      a.arc(x, y, 6, 0, PI * 2);
      a.fill();
      if (v > 0.03) {
        e.fillStyle = `rgba(255,${60 + 60 * v},${40 + 20 * v},${0.3 + 0.7 * v})`;
        e.beginPath();
        e.arc(x, y, 6.4, 0, PI * 2);
        e.fill();
      }
    }
  }
  ud.mapT.needsUpdate = true;
  ud.emT.needsUpdate = true;
}

// ---------------------------------------------------------------- FS90R (SG90 gövdesi, siyah kasa)

function fs90r(c) {
  const g = MODA.servo.build(c);
  const blue = pbr(0x2b63d6, { rough: 0.3, clearcoat: 0.5 });
  const black = pbr(0x18191c, { rough: 0.35, clearcoat: 0.4 });
  g.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material === blue) o.material = black;
    else if (o.material?.map && o.material.transparent && Math.abs(o.position.y - mm(10.2)) < 1e-6) {
      // etiket: FEETECH FS90R
      const lbl = decal(mm(20), mm(9.6), (ctx, W, H) => {
        ctx.fillStyle = 'rgba(232,232,226,0.92)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#141414';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `800 ${H * 0.27}px Arial`;
        ctx.fillText('FEETECH', W / 2, H * 0.26, W * 0.9);
        ctx.font = `800 ${H * 0.3}px Arial`;
        ctx.fillText('FS90R', W / 2, H * 0.58);
        ctx.font = `600 ${H * 0.15}px Arial`;
        ctx.fillText('360° CONTINUOUS', W / 2, H * 0.86, W * 0.9);
      });
      o.material = lbl.material;
    }
  });
  return g;
}

// ---------------------------------------------------------------- N20 enkoderli redüktörlü motor

function n20enc(c) {
  const g = new THREE.Group();
  const s = new THREE.Group();
  const pins = T(c);
  const x0 = (pins[0][0] + pins[5][0]) / 2;
  const zb = -mm(26); // motor ekseni
  const yb = mm(6); // eksen yüksekliği (gövde 10 mm kalın, yere yakın)
  // motor kutusu: 12 × 10 mm yassı silindir (D kesitli), 15 mm; dişli kutusu 12 × 10 × 9 mm
  const can = pbr(0xc9ccd1, { metal: 1, rough: 0.35 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(mm(6), mm(6), mm(15), 28), can);
  body.rotation.z = PI / 2;
  body.scale.set(1, 1, 10 / 12);
  body.position.set(x0 + mm(4), yb, zb);
  s.add(body);
  // arka kapak (siyah plastik) + fırça tutucu
  s.add(at(rbox(mm(2), mm(9.6), mm(11.4), pbr(0x1b1c1f, { rough: 0.5 }), mm(0.8)), x0 + mm(12.5), yb, zb));
  // dişli kutusu: iki pirinç plaka arasında açık dişliler
  const plate = pbr(0xd4b26a, { metal: 1, rough: 0.35 });
  for (const dx of [-3.6, -12.4]) s.add(at(rbox(mm(0.8), mm(10), mm(12), plate, mm(0.2)), x0 + mm(dx), yb, zb));
  s.add(at(rbox(mm(8.4), mm(9.2), mm(11), pbr(0xb9bcc2, { metal: 1, rough: 0.45 }), mm(0.4)), x0 - mm(8), yb, zb));
  for (const dz of [-3.8, 3.8]) s.add(at(cylX(mm(0.6), mm(9.6), M.steel(), 10), x0 - mm(8), yb + mm(3.2), zb + mm(dz)));
  // çıkış mili yatağı
  s.add(at(cylX(mm(2), mm(1.4), plate, 20), x0 - mm(13.4), yb, zb));
  // enkoder kartı (motor arkasında, yeşil, 2 Hall + 6 pin konnektör)
  const ex = x0 + mm(14.2);
  s.add(at(rbox(mm(1.2), mm(14), mm(14), pbr(0x0f6b3a, { rough: 0.45 }), mm(0.6)), ex, yb + mm(1.5), zb));
  for (const dz of [-2.5, 2.5]) s.add(at(rbox(mm(0.9), mm(1.4), mm(2.1), M.epoxy(), mm(0.1)), ex + mm(1.05), yb + mm(3.2), zb + mm(dz)));
  s.add(at(rbox(mm(4), mm(5.2), mm(11), pbr(0xf2efe4, { rough: 0.55 }), mm(0.3)), ex + mm(2.6), yb + mm(5.6), zb));
  // 6 damarlı kablo: konnektörden başlığa (kırmızı M1, siyah GND, sarı C1, yeşil C2, mavi VCC, beyaz M2)
  const cols = [0xc42222, 0x18191b, 0xe3b81f, 0x2d9a3e, 0x1f4fb4, 0xe9e9e4];
  pins.forEach(([x, z], i) => {
    const o = (i - 2.5) * mm(1.4);
    const pts = [
      [ex + mm(4.6), yb + mm(5.6), zb + o],
      [ex + mm(9), yb + mm(4), zb + o * 1.1],
      [ex + mm(8) + o * 0.3, mm(2.2), zb + mm(12)],
      [x + o * 0.2, mm(5), z - mm(8)],
      [x, mm(14.5), z - mm(1.2)],
      [x, mm(13.6), z],
    ];
    s.add(wirePath(pts, mm(0.5), pbr(cols[i], { rough: 0.45, clearcoat: 0.3 }), 6));
  });
  // Dupont konnektör (6 × 2,54) başlık pinlerinin üstünde
  s.add(headerDown(pins, BY, { above: mm(4) }));
  const cxp = (pins[0][0] + pins[5][0]) / 2;
  s.add(at(rbox(mm(15.4), mm(13), mm(2.6), M.black(), mm(0.3)), cxp, BY + mm(6.5), pins[0][1]));
  g.add(s);
  // dönen kısımlar: çıkış mili (Ø3 D), enkoder mıknatıs diski (motor mili, 100 kat hızlı)
  const shaft = new THREE.Group();
  shaft.position.set(x0 - mm(14.1), yb, zb);
  shaft.add(at(cylX(mm(1.5), mm(10), M.steel(), 16), -mm(5), 0, 0));
  shaft.add(at(rbox(mm(8), mm(0.6), mm(2.6), M.steel(), 0), -mm(6), mm(1.25), 0));
  g.add(shaft);
  const mag = new THREE.Group();
  mag.position.set(ex - mm(1.4), yb + mm(1.5), zb);
  mag.add(at(cylX(mm(3), mm(1.4), pbr(0x2a2b2f, { rough: 0.5 }), 20), 0, 0, 0));
  mag.add(at(rbox(mm(1.5), mm(0.3), mm(5.6), pbr(0xb03030, { rough: 0.5 }), 0), -mm(0.2), mm(0.3), 0));
  mag.children[1].rotation.x = 0;
  g.add(mag);
  Object.assign(g.userData, { shaft, mag });
  return g;
}

// ---------------------------------------------------------------- NEMA17 (17HS4401) + GT2 20 diş kasnak

function nema17(c) {
  const g = new THREE.Group();
  const s = new THREE.Group();
  const pins = T(c);
  const x0 = (pins[0][0] + pins[3][0]) / 2;
  const bz = -mm(38); // motor ekseni (dik duruyor, mil yukarı)
  const A = mm(42.3);
  const ch = mm(5); // köşe pahı (31 mm delik aralığı)
  const sq = (a, k) => [[-a / 2 + k, -a / 2], [a / 2 - k, -a / 2], [a / 2, -a / 2 + k], [a / 2, a / 2 - k], [a / 2 - k, a / 2], [-a / 2 + k, a / 2], [-a / 2, a / 2 - k], [-a / 2, -a / 2 + k]];
  const cap = pbr(0x16171a, { rough: 0.45 }); // siyah eloksal alüminyum kapaklar
  const lam = pbr(0xaeb2b8, { metal: 1, rough: 0.4 }); // silisyumlu sac paket
  const lift = mm(1);
  // alt kapak 9 mm, stator 22 mm (sac çizgileri), üst kapak 9 mm
  const capB = extrudeXZ(sq(A, ch), mm(9), cap);
  capB.position.set(x0, lift, bz);
  s.add(capB);
  const st = extrudeXZ(sq(A - mm(0.4), ch + mm(0.3)), mm(22), lam);
  st.position.set(x0, lift + mm(9), bz);
  s.add(st);
  for (let i = 1; i < 11; i++) s.add(at(rbox(A - mm(0.3), mm(0.12), A - mm(0.3), pbr(0x7d8187, { metal: 1, rough: 0.5 }), 0), x0, lift + mm(9 + i * 2), bz));
  const capT = extrudeXZ(sq(A, ch), mm(9), cap);
  capT.position.set(x0, lift + mm(31), bz);
  s.add(capT);
  const topY = lift + mm(40);
  // ön yüz: Ø22 × 2 mm merkezleme göbeği, 4 × M3 delik (31 mm), uzun bağlantı cıvataları kapağa gömülü
  s.add(at(cylY(mm(11), mm(11), mm(2), pbr(0x1e1f22, { rough: 0.4 }), 40), x0, topY + mm(1), bz));
  for (const [dx, dz] of [[-15.5, -15.5], [15.5, -15.5], [-15.5, 15.5], [15.5, 15.5]]) {
    s.add(at(cylY(mm(1.6), mm(1.6), mm(0.1), pbr(0x050506, { rough: 0.9 }), 14), x0 + mm(dx), topY + mm(0.02), bz + mm(dz)));
  }
  // etiket (yan yüz, +z'ye bakar)
  const lbl = decal(mm(30), mm(14), (ctx, W, H) => {
    ctx.fillStyle = '#f1f1ec';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1b1b1b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${H * 0.22}px Arial`;
    ctx.fillText('17HS4401', W / 2, H * 0.22);
    ctx.font = `600 ${H * 0.13}px Arial`;
    ctx.fillText('1.8°  1.7A  1.5Ω', W / 2, H * 0.5);
    ctx.fillText('STEPPING MOTOR', W / 2, H * 0.74);
  }, { transparent: false });
  lbl.position.set(x0, lift + mm(20), bz + A / 2 - mm(0.15) + mm(0.25));
  s.add(lbl);
  // arka kapakta 6 pinli JST-PH konnektör (+z yüzü) ve 4 damarlı kablo (siyah A+, yeşil A−, kırmızı B+, mavi B−)
  const jz = bz + A / 2;
  s.add(at(rbox(mm(13), mm(6), mm(5.6), pbr(0xf2efe4, { rough: 0.55 }), mm(0.3)), x0, lift + mm(4.5), jz + mm(2.6)));
  const cols = [0x18191b, 0x2d9a3e, 0xc42222, 0x1f4fb4];
  pins.forEach(([x, z], i) => {
    const o = (i - 1.5) * mm(2);
    const pts = [
      [x0 + o, lift + mm(4.5), jz + mm(5.4)],
      [x0 + o, lift + mm(3.5), jz + mm(9)],
      [x + o * 0.2, mm(3), z - mm(11)],
      [x, mm(9), z - mm(4)],
      [x, mm(14.5), z - mm(1)],
      [x, mm(13.6), z],
    ];
    s.add(wirePath(pts, mm(0.6), pbr(cols[i], { rough: 0.45, clearcoat: 0.3 }), 6));
  });
  s.add(headerDown(pins, BY, { above: mm(4) }));
  s.add(at(rbox(mm(10.3), mm(13), mm(2.6), M.black(), mm(0.3)), x0, BY + mm(6.5), pins[0][1]));
  g.add(s);
  // dönen kısım: Ø5 D milli şaft (24 mm) + GT2 20 diş alüminyum kasnak (Ø16 flanş, 2 × M3 sabitleme vidası)
  const rot = new THREE.Group();
  rot.position.set(x0, topY + mm(2), bz);
  rot.add(at(cylY(mm(2.5), mm(2.5), mm(22), M.steel(), 20), 0, mm(11), 0));
  const alu = pbr(0xc4c8ce, { metal: 1, rough: 0.3 });
  rot.add(at(cylY(mm(6.5), mm(6.5), mm(7.5), alu, 28), 0, mm(9), 0)); // göbek
  rot.add(at(cylY(mm(8), mm(8), mm(1), alu, 32), 0, mm(13.2), 0)); // alt flanş
  // 20 diş (GT2, 2 mm adım): diş halkası
  const teeth = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * PI * 2;
    const r = i % 2 ? mm(6.0) : mm(6.37);
    teeth.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const tg = extrudeXZ(teeth, mm(7), alu);
  tg.position.y = mm(13.7);
  rot.add(tg);
  rot.add(at(cylY(mm(8), mm(8), mm(1), alu, 32), 0, mm(21.2), 0)); // üst flanş
  // sabitleme vidası (siyah, göbeğin +x yüzünde) — dönüşü gösterir
  const scr = cylX(mm(1.5), mm(1.2), pbr(0x101012, { metal: 1, rough: 0.45 }), 12);
  rot.add(at(scr, mm(6.6), mm(8.5), 0));
  g.add(rot);
  g.userData.rot = rot;
  return g;
}

// ---------------------------------------------------------------- StepStick kartları (A4988 / DRV8825)

/** İki sıra başlıklı kart: pinler +z ve −z kenarlarında, kart ortası pinlerin ortası */
function dualRow(c, { w, d, color, draw, labelRot = -PI / 2 }) {
  const pins = T(c);
  const names = localTerminals(c).map((p) => p.name);
  const xs = pins.map((p) => p[0]);
  const zs = pins.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const g = new THREE.Group();
  const board = pcb(mm(w), mm(d), {
    color,
    px: Math.min(140, 512 / Math.max(mm(w), mm(d))),
    draw: (ctx, S) => {
      if (draw) draw(ctx, S);
      pins.forEach(([x, z], i) => silkPad(ctx, S, x - cx, z - cz, 0.85, i === 0));
      names.forEach((n, i) => {
        const [x, z] = pins[i];
        const off = z < cz ? mm(1.9) : -mm(1.9);
        silkText(ctx, S, n.replace('GND2', 'GND'), x - cx, z - cz + off, 0.75, { rot: labelRot, align: z < cz ? 'left' : 'right' });
      });
    },
  });
  board.position.set(cx, BY, cz);
  g.add(board);
  g.add(headerDown(pins, BY));
  const top = BY + mm(1.6);
  for (const [x, z] of pins) g.add(at(lathe([[mm(0.95), 0], [mm(0.8), mm(0.25)], [mm(0.42), mm(0.75)], [mm(0.33), mm(0.8)]], M.solder(), 16), x, top, z));
  return { g, top, P: (lx, lz) => [cx + mm(lx), cz + mm(lz)], cx, cz };
}

/** Küçük SMD trimpot (3 × 3 mm, Bourns 3303 benzeri): beyaz gövde, metal rotor */
function trimSmd(x, z, y) {
  const g = new THREE.Group();
  g.add(at(rbox(mm(3.4), mm(1.2), mm(3.6), pbr(0xefede6, { rough: 0.5 }), mm(0.2)), 0, mm(0.6), 0));
  g.add(at(cylY(mm(1.25), mm(1.25), mm(0.5), M.steel(), 20), 0, mm(1.45), 0));
  g.add(at(rbox(mm(1.9), mm(0.2), mm(0.4), pbr(0x3a3d42, { metal: 1, rough: 0.5 }), 0), 0, mm(1.72), 0));
  g.position.set(x, y, z);
  return g;
}

function a4988(c) {
  const { g, top, P } = dualRow(c, {
    w: 15.2,
    d: 20.3,
    color: 'green',
    draw: (ctx, S) => {
      silkText(ctx, S, 'A4988', 0, -L(2.4), 0.9);
      trace(ctx, S, [[-L(3), L(2.5)], [L(3), L(2.5)]], 0.25);
    },
  });
  // A4988 QFN-28 (5 × 5 mm), ortada
  g.add(smd('qfn', ...P(0, 0.6), top, { w: 5, d: 5, h: 0.9, n: 28, marking: ['A4988', 'SETT'] }));
  // akım algılama dirençleri R100 (1206) ve trimpot (kartın STEP/DIR tarafında)
  for (const lx of [-4.8, 4.8]) {
    g.add(smd('chip', ...P(lx, 0.6), top, { w: 3.2, d: 1.6, h: 0.55, color: 0x141414 }));
    g.add(at(ptext(['R100'], mm(2.2), mm(1.2), { color: '#e6e6e6' }), ...pAt(P(lx, 0.6), top + mm(0.56))));
  }
  g.add(trimSmd(...P(4.4, -4.6), top));
  for (const lx of [-4.6, -2.4]) g.add(c0603(...P(lx, -4.6), top, PI / 2));
  g.add(r0603(...P(-0.2, -4.6), top, PI / 2));
  return g;
}

function drv8825(c) {
  const { g, top, P } = dualRow(c, {
    w: 15.2,
    d: 20.3,
    color: 'purple',
    draw: (ctx, S) => {
      silkText(ctx, S, 'DRV8825', 0, L(3.4), 0.8);
      silkText(ctx, S, 'pololu.com', 0, L(4.6), 0.55);
    },
  });
  // DRV8825 HTSSOP-28 (9,7 × 4,4 mm) üstünde küçük alüminyum soğutucu
  g.add(smd('tssop', ...P(0, -0.8), top, { w: 9.7, d: 4.4, h: 1.1, n: 28, marking: ['DRV8825'] }));
  const hs = pbr(0x24262a, { metal: 1, rough: 0.4 });
  const hy = top + mm(1.3);
  const [hx, hz] = P(0, -0.8);
  g.add(at(rbox(mm(9), mm(1.2), mm(9), hs, mm(0.2)), hx, hy + mm(0.6), hz));
  for (let i = 0; i < 5; i++) g.add(at(rbox(mm(0.9), mm(4), mm(9), hs, mm(0.1)), hx - mm(3.6) + i * mm(1.8), hy + mm(3.2), hz));
  // trimpot STEP/DIR'in karşı tarafında (A4988'den farklı) ve R100'ler
  g.add(trimSmd(...P(-4.4, 4.6), top));
  for (const lx of [3.4, 5.6]) {
    g.add(smd('chip', ...P(lx, 4.4), top, { w: 2, d: 1.25, h: 0.5, color: 0x141414, rot: PI / 2 }));
  }
  g.add(c0603(...P(-1.4, 4.6), top, PI / 2));
  return g;
}

// ---------------------------------------------------------------- IBT-2 (BTS7960 × 2)

function bts7960(c) {
  const g = new THREE.Group();
  const s = new THREE.Group();
  const all = T(c);
  const head = all.slice(0, 8);
  const scr = all.slice(8);
  const cx = (head[0][0] + head[7][0]) / 2;
  const zH = head[0][1];
  const zS = scr[0][1];
  const W = mm(50);
  const D = Math.abs(zH - zS) + mm(9);
  const cz = (zH + zS) / 2;
  const board = pcb(W, D, {
    color: 'red',
    px: Math.min(140, 512 / Math.max(W, D)),
    holes: [[-W / 2 + mm(3), -D / 2 + mm(3), mm(1.6)], [W / 2 - mm(3), -D / 2 + mm(3), mm(1.6)], [-W / 2 + mm(3), D / 2 - mm(3), mm(1.6)], [W / 2 - mm(3), D / 2 - mm(3), mm(1.6)]],
    draw: (ctx, S) => {
      head.forEach(([x, z], i) => silkPad(ctx, S, x - cx, z - cz, 0.85, i === 0));
      localTerminals(c)
        .slice(0, 8)
        .forEach((p, i) => silkText(ctx, S, p.name, head[i][0] - cx, head[i][1] - cz - mm(2.2), 0.85, { rot: -PI / 2, align: 'right' }));
      ['M+', 'M−', 'B+', 'B−'].forEach((n, i) => silkText(ctx, S, n, scr[i][0] - cx, zS - cz + mm(5.4), 1.3));
      silkText(ctx, S, 'IBT-2', -W / 2 + mm(7), 0, 1.4, { rot: -PI / 2 });
    },
  });
  board.position.set(cx, BY, cz);
  s.add(board);
  s.add(headerDown(head, BY));
  const top = BY + mm(1.6);
  // vidalı klemens (4 kutup, 5,08 mm) ve kart altından terminale inen lehim pinleri
  s.add(screwTerminal(4, scr[0][0], zS - mm(0.4), top, { color: 0x1f6fd1, dir: -1 }));
  s.add(headerDown(scr, BY, { housing: false, gold: false, above: mm(1) }));
  // 74HC244 tampon (SOIC-20), LED, dirençler (başlık tarafında)
  g.add(smd('soic', cx + mm(6), zH - mm(7), top, { w: 12.8, d: 7.5, h: 2.3, n: 20, marking: ['74HC244D'] }));
  for (let i = 0; i < 4; i++) g.add(r0603(cx - mm(10) + i * mm(2.2), zH - mm(7), top, PI / 2));
  g.add(ledChip(cx - mm(17), zH - mm(7), top, 0xff2020));
  // büyük siyah eloksal soğutucu (40 × 26 × 22 mm, kanatlar z yönünde) — BTS7960'lar altında
  const hs = pbr(0x18191c, { metal: 1, rough: 0.45 });
  const hz = cz + mm(0.8);
  s.add(at(rbox(mm(40), mm(4), mm(24), hs, mm(0.3)), cx, top + mm(2.6), hz));
  for (let i = 0; i < 9; i++) s.add(at(rbox(mm(1.6), mm(18), mm(24), hs, mm(0.2)), cx - mm(19.2) + i * mm(4.8), top + mm(13.6), hz));
  for (const k of [-1, 1]) s.add(at(rbox(mm(10), mm(2.4), mm(5.2), M.epoxy(), mm(0.3)), cx + k * mm(12), top + mm(0.6) - mm(0.6), hz + mm(14)));
  // dev elektrolitik (B+ filtre) 470 µF 35 V
  s.add(at(cylY(mm(5), mm(5), mm(13), pbr(0x1d2a6b, { rough: 0.4 }), 24), cx + mm(18), top + mm(6.5), zS + mm(11)));
  s.add(at(cylY(mm(4.6), mm(4.6), mm(0.1), M.alu(), 24), cx + mm(18), top + mm(13.05), zS + mm(11)));
  g.add(s);
  return g;
}

// ---------------------------------------------------------------- DRV8833 kartı

function drv8833(c) {
  const { g, top, P } = dualRow(c, {
    w: 18.5,
    d: 20.5,
    color: 'red',
    labelRot: 0,
    draw: (ctx, S) => {
      silkText(ctx, S, 'DRV8833', 0, -L(3.4), 1);
      silkRect(ctx, S, 0, L(0.6), L(7.4), L(6.4), 0.15);
    },
  });
  // DRV8833 HTSSOP-16 (5 × 4,4 mm)
  g.add(smd('tssop', ...P(0, 0.6), top, { w: 5, d: 4.4, h: 1.1, n: 16, marking: ['DRV8833'] }));
  for (const lx of [-6, 6]) g.add(c0603(...P(lx, 0.6), top, PI / 2));
  g.add(r0603(...P(-6, 3.4), top, PI / 2));
  g.add(smd('chip', ...P(6, 3.4), top, { w: 3.2, d: 1.6, h: 1.5, color: 0xc49a5a, rot: PI / 2 }));
  return g;
}

// ---------------------------------------------------------------- L9110S kartı

function l9110s(c) {
  const g = new THREE.Group();
  const s = new THREE.Group();
  const all = T(c);
  const head = all.slice(0, 6);
  const scr = all.slice(6);
  const cx = (head[0][0] + head[5][0]) / 2;
  const zH = head[0][1];
  const zS = scr[0][1];
  const W = mm(29);
  const D = mm(25.4);
  const cz = zH - D / 2 + mm(1.6);
  const board = pcb(W, D, {
    color: 'green',
    px: Math.min(140, 512 / Math.max(W, D)),
    holes: [[-W / 2 + mm(2.5), D / 2 - mm(6), mm(1.5)], [W / 2 - mm(2.5), D / 2 - mm(6), mm(1.5)]],
    draw: (ctx, S) => {
      head.forEach(([x, z], i) => silkPad(ctx, S, x - cx, z - cz, 0.85, i === 0));
      localTerminals(c)
        .slice(0, 6)
        .forEach((p, i) => silkText(ctx, S, p.name, head[i][0] - cx, head[i][1] - cz - mm(2), 0.75, { rot: -PI / 2, align: 'right' }));
      silkText(ctx, S, 'MOTOR B', L(-7.6), zS - cz + mm(5.4), 0.9);
      silkText(ctx, S, 'MOTOR A', L(7.6), zS - cz + mm(5.4), 0.9);
    },
  });
  board.position.set(cx, BY, cz);
  s.add(board);
  s.add(headerDown(head, BY));
  const top = BY + mm(1.6);
  s.add(screwTerminal(2, scr[0][0], zS - mm(0.6), top, { dir: -1 }));
  s.add(screwTerminal(2, scr[2][0], zS - mm(0.6), top, { dir: -1 }));
  s.add(headerDown(scr, BY, { housing: false, gold: false, above: mm(1) }));
  g.add(s);
  // iki L9110S (SOP-8), LED, 100 µF ve 100 nF
  for (const k of [-1, 1]) g.add(smd('soic', cx + k * mm(7.6), cz + mm(1.8), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['L9110S'], rot: PI / 2 }));
  g.add(ledChip(cx, cz + mm(7.4), top, 0xff2020));
  g.add(r0603(cx + mm(2.4), cz + mm(7.4), top, 0));
  g.add(at(cylY(mm(2.5), mm(2.5), mm(5.4), pbr(0x15161a, { rough: 0.4 }), 20), cx, top + mm(2.7), cz + mm(1.2)));
  g.add(at(cylY(mm(2.3), mm(2.3), mm(0.1), M.alu(), 20), cx, top + mm(5.45), cz + mm(1.2)));
  const led = g.children[g.children.length - 4];
  g.userData.led = led;
  return g;
}

// ---------------------------------------------------------------- DFPlayer Mini

function dfplayer(c) {
  const { g, top, P } = dualRow(c, {
    w: 20.8,
    d: 20.8,
    color: 'black',
    labelRot: 0,
    draw: (ctx, S) => {
      silkText(ctx, S, 'DFPlayer Mini', 0, L(5.6), 0.9);
    },
  });
  // microSD yuvası (push-push, paslanmaz kapak): 14,5 × 15,2 × 1,9 mm
  const sx = P(0, -0.8);
  const steel = M.steel();
  g.add(at(rbox(mm(14.5), mm(1.8), mm(14.2), steel, mm(0.15)), sx[0], top + mm(0.95), sx[1]));
  for (let i = 0; i < 4; i++) g.add(at(rbox(mm(12.6), mm(0.08), mm(0.6), pbr(0x9aa0a8, { metal: 1, rough: 0.5 }), 0), sx[0], top + mm(1.88), sx[1] - mm(4.5) + i * mm(3)));
  g.add(at(ptext(['micro SD'], mm(8), mm(1.6), { color: '#3a3d42' }), sx[0], top + mm(1.9), sx[1] + mm(4.2)));
  // takılı kart (siyah, 11 × 15 mm, kenarı yuvadan çıkıntılı)
  g.add(at(rbox(mm(11), mm(0.8), mm(2.8), pbr(0x1a1b1f, { rough: 0.5 }), mm(0.2)), sx[0], top + mm(0.9), sx[1] - mm(8.2)));
  // 8002 yükselteç (SOP-8) ve kapasitörler
  g.add(smd('soic', ...P(-3.2, 7.4), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['8002A'], rot: PI / 2 }));
  for (const lx of [2.2, 4.4]) g.add(c0603(...P(lx, 7.4), top, PI / 2));
  return g;
}

// ---------------------------------------------------------------- kayıt

const motorAnim = (key, k = 1) => (obj, c, r, dt) => {
  const ud = obj.userData;
  const target = ((r?.angle ?? 0) * PI) / 180;
  ud._shown = ud._shown ?? target;
  const maxStep = 25 * dt;
  ud._shown += Math.max(-maxStep, Math.min(maxStep, target - ud._shown));
  if (key === 'rot') ud.rot.rotation.y = -ud._shown * k;
};

export const MODELS = {
  st7735: { build: st7735, update: gfxUpdate({ W: 128, H: 160, kind: 'tft' }) },
  ili9341: { build: ili9341, update: gfxUpdate({ W: 240, H: 320, kind: 'tft' }) },
  nokia5110: { build: nokia5110, update: gfxUpdate({ W: 84, H: 48, kind: 'lcd' }) },
  sh1106: { build: sh1106, update: gfxUpdate({ W: 128, H: 64, kind: 'oled' }) },
  matrix1088: {
    build: matrix1088,
    update(obj, c, r) {
      const lit = r?.lit || [];
      drawDots(obj.userData, lit);
      obj.userData.glowLevel = Math.min(0.8, lit.reduce((a, v) => a + (v > 0.05 ? 1 : 0), 0) / 40);
    },
  },
  fs90r: { build: fs90r, update: MODA.servo.update },
  n20enc: {
    build: n20enc,
    update(obj, c, r) {
      const a = ((r?.angle ?? 0) * PI) / 180;
      obj.userData.shaft.rotation.x = a;
      obj.userData.mag.rotation.x = (a * 100) % (2 * PI);
    },
  },
  nema17: { build: nema17, update: motorAnim('rot') },
  a4988: { build: a4988 },
  drv8825: { build: drv8825 },
  bts7960: { build: bts7960 },
  drv8833: { build: drv8833 },
  l9110s: {
    build: l9110s,
    update(obj, c, r) {
      setLed(obj.userData.led, (r?.V ?? 0) > 2.2);
    },
  },
  dfplayer: { build: dfplayer },
};
void canvasTex;
void printText;
void cylY;
void latheX;
void silkRect;
