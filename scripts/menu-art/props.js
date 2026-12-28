// Ders, El Kitabı ve Araçlar kapaklarında kullanılan nesneler: ölçü aletleri, el aletleri, pano, motor, kitap…
import { THREE, P, C, G, at, rb, bx, cy, cz, cx, sp, dome, la, tor, tube, rod, ex, blob, rrect, scr, pr, txt, seg7, rr, lit, glass, puff, norm } from './kit.js';
import { buildModel, updateModel } from '../../src/models/index.js';
import { getPart } from '../../src/parts/index.js';

const PI = Math.PI;
const H = PI / 2;

/** Uygulamadaki parça modeli (uç işaretleri gizli); rep: çalışır görünüm için simülasyon değerleri */
export function part(type, props = {}, rep = null, state = {}) {
  const def = getPart(type);
  const c = { id: 'm', type, label: def.prefix || '', props: { ...structuredClone(def.defaults()), ...props }, pos: { x: 0, z: 0 }, rot: 0 };
  const o = buildModel(c);
  if (rep) for (let i = 0; i < 4; i++) updateModel(o, c, rep, 0.5, { state, t: 1, running: true });
  o.traverse((m) => {
    if (m.name === 'terminal' || m.isSprite || m.isLight) m.visible = false;
  });
  for (const m of [...o.children]) if (!m.visible) o.remove(m);
  return o;
}

/** Soldan sağa dizilim: [[nesne, boy, { z, ry, y, gap, axis }], …] — kutular birbirine girmez */
export function row(items, gap = 1) {
  const g = G();
  let x = 0;
  for (const [o, size, k = {}] of items) {
    const n = norm(o, size, k.axis);
    const w = G(n);
    if (k.rx) n.rotation.x = k.rx;
    w.rotation.y = k.ry ?? 0;
    w.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(w);
    x += k.gap ?? (g.children.length ? gap : 0);
    w.position.set(x - b.min.x, (k.y ?? 0) - b.min.y, k.z ?? 0);
    x += b.max.x - b.min.x;
    g.add(w);
  }
  return g;
}

// ------------------------------------------------------------------ çizimler
export const COL = { bg: '#0c1430', grid: 'rgba(140,165,230,.22)', a: '#ffd34d', b: '#52d6ff', c: '#ff6f91', d: '#6fe39a', ink: '#dfe7ff' };
/** Izgaralı grafik: eğriler f(0..1) → 0..1 (0 alt) */
export const graph = (fs, { bg = COL.bg, axis = true, lw = 0.02, nx = 10, ny = 6, label } = {}) => (x, w, h) => {
  x.fillStyle = bg;
  x.fillRect(0, 0, w, h);
  x.strokeStyle = COL.grid;
  x.lineWidth = h * 0.004;
  for (let i = 1; i < nx; i++) {
    x.beginPath();
    x.moveTo((i * w) / nx, 0);
    x.lineTo((i * w) / nx, h);
    x.stroke();
  }
  for (let i = 1; i < ny; i++) {
    x.beginPath();
    x.moveTo(0, (i * h) / ny);
    x.lineTo(w, (i * h) / ny);
    x.stroke();
  }
  if (axis) {
    x.strokeStyle = 'rgba(200,215,255,.6)';
    x.beginPath();
    x.moveTo(w * 0.06, h * 0.05);
    x.lineTo(w * 0.06, h * 0.92);
    x.lineTo(w * 0.97, h * 0.92);
    x.stroke();
  }
  const X0 = axis ? 0.06 : 0;
  x.lineWidth = h * lw;
  x.lineJoin = 'round';
  x.lineCap = 'round';
  fs.forEach(([f, c]) => {
    x.strokeStyle = c;
    x.beginPath();
    for (let i = 0; i <= 260; i++) {
      const u = i / 260;
      const y = h * (0.92 - f(u) * 0.84);
      const X = w * (X0 + u * (0.97 - X0));
      if (i) x.lineTo(X, y);
      else x.moveTo(X, y);
    }
    x.stroke();
  });
  if (label) {
    x.fillStyle = COL.ink;
    x.font = `700 ${h * 0.11}px Arial`;
    x.textAlign = 'right';
    x.fillText(label, w * 0.96, h * 0.15);
    x.textAlign = 'left';
  }
};
export const sin = (n, a = 0.42, ph = 0, m = 0.5) => (u) => m + a * Math.sin(2 * PI * n * u + ph);

// ------------------------------------------------------------------ aletler
/** Yatık multimetre + ölçü uçları (y=0 masada) */
export function multimeter(text = '230', unit = 'V~') {
  const g = G(at(rb(9, 3, 17, 1.2, C.yellow), 0, 1.5, 0), at(rb(7.8, 3.1, 15.6, 0.9, P(0x2b2e36, 0.5)), 0, 1.62, 0));
  const flat = (o, x, y, z) => at(o, x, y, z, -H);
  g.add(flat(scr(6.6, 3.6, (x, w, h) => {
    x.fillStyle = '#c3dcb0';
    x.fillRect(0, 0, w, h);
    seg7(x, text, 0.7, 0.75, 2.1, '#15241a');
    x.fillStyle = '#15241a';
    x.font = '700 0.95px Arial';
    x.fillText(unit, 5, 2.75);
  }, 0.85), 0, 3.2, -5));
  g.add(at(cy(2.6, 2.7, 0.5, C.black), 0, 3.3, 1), at(rb(0.9, 0.8, 4.4, 0.35, C.grey), 0, 3.8, 1, 0, 0.7), at(bx(0.16, 0.06, 1.4, C.white), 0.96, 4.21, -0.15, 0, 0.7));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * PI;
    g.add(at(cy(0.17, 0.17, 0.05, P([0xffffff, 0xffc53d, 0x6fe39a][i % 3], 0.5)), Math.sin(a) * 3.2, 3.19, 1 - Math.cos(a) * 3.2));
  }
  for (const [x, m] of [[-2.4, C.orange], [0, C.black], [2.4, C.red]]) g.add(at(tor(0.55, 0.17, m), x, 3.2, 6.1, H), at(cy(0.42, 0.42, 0.05, C.black), x, 3.2, 6.1));
  for (const [x, m, X] of [[0, C.black, 7.6], [2.4, C.red, 9.8]]) {
    g.add(at(cy(0.5, 0.5, 1.6, m), x, 3.9, 6.1), tube([[x, 4.6, 6.1], [x + 0.4, 5.6, 7.4], [X - 1.6, 1.2, 10], [X, 0.35, 7], [X - 0.2, 0.6, 3.4]], 0.22, m, 90));
    g.add(rod([X - 0.2, 0.7, 3.6], [X + 0.1, 0.7, -3.4], 0.5, m, 0.42), rod([X + 0.1, 0.7, -3.4], [X + 0.17, 0.7, -5.6], 0.12, C.steel, 0.05), at(tor(0.55, 0.14, m), X + 0.06, 0.7, -2.4));
  }
  return g;
}
/** Duvar tipi (bullet) kamera */
export function bulletCam() {
  const g = G(at(cz(2.7, 10, C.white), 0, 8, 2), at(cz(2.45, 0.6, C.black), 0, 8, 7), at(cz(1.2, 0.5, P(0x2b4a9a, 0.05, 0.4, { clearcoat: 1 })), 0, 8, 7.3), at(rb(6.4, 0.6, 12, 0.3, C.white), 0, 11, 2.6), rod([0, 6, 0], [0, 2.4, -2], 0.8, C.white), at(cy(2.8, 3, 1.2, C.white), 0, 1.6, -2));
  for (let i = 0; i < 10; i++) g.add(at(sp(0.22, lit(0xff3b30, 0.8)), Math.sin((i / 10) * 2 * PI) * 1.85, 8 + Math.cos((i / 10) * 2 * PI) * 1.85, 7.35));
  return g;
}
export function scope(draw) {
  const g = G(at(rb(30, 17, 11, 1.2, P(0xdfe3ea, 0.42)), 0, 9.4, 0), at(rb(29, 16, 0.8, 1, P(0x39404f, 0.5)), 0, 9.4, 5.4), at(rb(18.6, 12.8, 0.5, 0.5, C.black), -4.6, 9.9, 5.8), at(scr(17, 11.2, draw, 1.05), -4.6, 9.9, 6.1));
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) g.add(at(cz(1.05, 1.2, P(0x8b95a8, 0.4)), 8 + i * 3.6, 14.4 - j * 3.1, 6.2), at(bx(0.18, 0.7, 0.1, C.white), 8 + i * 3.6, 14.9 - j * 3.1, 6.85));
  ['#ffd34d', '#52d6ff'].forEach((c, i) => g.add(at(rb(2, 0.9, 0.5, 0.3, lit(new THREE.Color(c), 0.7)), 8 + i * 3.6, 5.6, 6), at(cz(0.95, 1.4, C.steel), 8 + i * 3.6, 3.6, 6.3), at(cz(0.35, 1.6, C.black), 8 + i * 3.6, 3.6, 6.3)));
  for (let i = 0; i < 5; i++) g.add(at(rb(2, 0.6, 0.4, 0.2, P(0x8b95a8, 0.4)), -11 + i * 3.2, 2.6, 5.9));
  for (const x of [-12, 12]) g.add(at(rb(3, 1.2, 8, 0.4, C.rubber), x, 0.5, 0));
  return g;
}
/** Ayaklı grafik levhası (akrilik) */
export function plate(draw, w = 24, h = 15, tilt = -0.14) {
  const p = G(rb(w + 1, h + 1, 0.8, 0.4, P(0x2a3358, 0.3, 0.2, { clearcoat: 1 })), at(scr(w, h, draw, 1.05), 0, 0, 0.42));
  p.rotation.x = tilt;
  p.position.y = h / 2 + 1;
  return G(p, [-w * 0.32, w * 0.32].map((x) => at(rb(1.4, 1.1, 6, 0.4, C.brushed), x, 0.5, 0)));
}
export function laptop(draw) {
  const m = P(0xc3c8d2, 0.32, 0.8);
  const g = G(at(rb(31, 1.2, 21, 0.6, m), 0, 0.6, 0), at(bx(26.4, 0.08, 9.6, P(0x1f2330, 0.6)), 0, 1.22, -3.6), at(rb(9.4, 0.1, 5.6, 0.04, P(0xaab0bc, 0.4, 0.5)), 0, 1.22, 6));
  for (let r = 0; r < 5; r++) for (let i = 0; i < 13; i++) g.add(at(rb(1.7, 0.2, 1.55, 0.1, P(0x3a4153, 0.6), 2), -12 + i * 2, 1.34, -7.4 + r * 1.9));
  const s = G(rb(31, 20.4, 0.7, 0.5, m), at(rb(30, 19.4, 0.2, 0.4, C.black), 0, 0, 0.32), at(scr(28.4, 17.6, draw, 1.05), 0, 0.2, 0.46));
  s.position.set(0, 10.6, -12.4);
  s.rotation.x = -0.22;
  g.add(s);
  return g;
}
export const codeScreen = (x, w, h) => {
  x.fillStyle = '#10162c';
  x.fillRect(0, 0, w, h);
  x.fillStyle = '#1b2447';
  x.fillRect(0, 0, w, h * 0.09);
  ['#ff6b6b', '#ffd34d', '#6fe39a'].forEach((c, i) => {
    x.fillStyle = c;
    x.beginPath();
    x.arc(w * 0.03 + i * w * 0.03, h * 0.045, h * 0.018, 0, 7);
    x.fill();
  });
  const L = [[[0, 9, '#c792ea'], [10, 8, '#82aaff'], [19, 3, '#dfe7ff']], [[2, 8, '#82aaff'], [11, 3, '#f78c6c'], [15, 7, '#ffcb6b']], [[0, 1, '#dfe7ff']], [], [[0, 5, '#c792ea'], [6, 5, '#82aaff'], [12, 3, '#dfe7ff']], [[2, 13, '#82aaff'], [16, 3, '#f78c6c'], [20, 5, '#ffcb6b']], [[2, 6, '#82aaff'], [9, 4, '#f78c6c']], [[2, 13, '#82aaff'], [16, 3, '#f78c6c'], [20, 4, '#ffcb6b']], [[2, 6, '#82aaff'], [9, 4, '#f78c6c']], [[0, 1, '#dfe7ff']]];
  L.forEach((l, i) => {
    const y = h * (0.15 + i * 0.082);
    x.fillStyle = '#4b5a8c';
    x.fillRect(w * 0.025, y, w * 0.018, h * 0.03);
    for (const [a, n, c] of l) {
      x.fillStyle = c;
      rr(x, w * (0.075 + a * 0.028), y, w * n * 0.028, h * 0.036, h * 0.015);
      x.fill();
    }
  });
};
/** Kâğıda devre şeması çizimi */
export const schematic = (x, w, h) => {
  x.fillStyle = '#f7f6f0';
  x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(90,130,210,.22)';
  x.lineWidth = w * 0.002;
  for (let i = 1; i < 24; i++) {
    x.beginPath();
    x.moveTo((i * w) / 24, 0);
    x.lineTo((i * w) / 24, h);
    x.moveTo(0, (i * w) / 24);
    x.lineTo(w, (i * w) / 24);
    x.stroke();
  }
  const u = w / 20;
  x.strokeStyle = '#1c2a55';
  x.lineWidth = u * 0.16;
  x.lineJoin = 'round';
  const L = (...p) => {
    x.beginPath();
    p.forEach(([a, b], i) => (i ? x.lineTo(a * u, b * u) : x.moveTo(a * u, b * u)));
    x.stroke();
  };
  L([3, 5.4], [3, 2.5], [6, 2.5]);
  const z = [[6, 2.5]];
  for (let i = 0; i < 6; i++) z.push([6.25 + i * 0.5, i % 2 ? 3.1 : 1.9]);
  L(...z, [9, 2.5], [12, 2.5], [12, 4.6]);
  L([10.9, 4.6], [13.1, 4.6]);
  L([10.9, 5.3], [13.1, 5.3]);
  L([12, 5.3], [12, 9], [3, 9], [3, 6.2]);
  L([2, 5.4], [4, 5.4]);
  L([2.5, 6.2], [3.5, 6.2]);
  L([12, 2.5], [16.5, 2.5], [16.5, 4.3]);
  x.beginPath();
  x.arc(16.5 * u, 5.4 * u, 1.1 * u, 0, 7);
  x.stroke();
  L([15.7, 4.6], [17.3, 6.2]);
  L([17.3, 4.6], [15.7, 6.2]);
  L([16.5, 6.5], [16.5, 9], [12, 9]);
  x.fillStyle = '#c2342c';
  x.font = `700 ${u * 1.15}px Arial`;
  x.fillText('R₁', 6.8 * u, 1.45 * u);
  x.fillText('C', 13.5 * u, 5.4 * u);
  x.fillText('9 V', 4.3 * u, 6.2 * u);
  x.fillStyle = '#1c2a55';
  for (const [a, b] of [[12, 2.5], [12, 9]]) {
    x.beginPath();
    x.arc(a * u, b * u, u * 0.22, 0, 7);
    x.fill();
  }
};
export function notebook(draw = schematic, w = 20, d = 14) {
  const pg = scr(w, d, draw, 0.92);
  pg.rotation.x = -H;
  const g = G(at(rb(w + 1, 0.5, d + 1, 0.2, P(0x2f4aa0, 0.6)), 0, 0.25, 0), at(bx(w, 0.7, d, C.white), 0, 0.75, 0), at(pg, 0, 1.12, 0));
  for (let i = 0; i < 9; i++) g.add(at(tor(0.55, 0.11, C.steel), -w / 2 - 0.1, 0.9, -d / 2 + 1.2 + i * ((d - 2.4) / 8)));
  return g;
}
export function pencil(m = C.yellow, l = 15) {
  const g = G(at(cx(0.5, l, m, 6), 0, 0.5, 0), at(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.5, 1.7, 6).rotateZ(-H), P(0xe6c79a, 0.7)), l / 2 + 0.85, 0.5, 0), at(sp(0.13, C.dark), l / 2 + 1.7, 0.5, 0), at(cx(0.52, 0.8, C.steel, 32), -l / 2 - 0.3, 0.5, 0), at(cx(0.48, 1, P(0xe58b96, 0.8), 32), -l / 2 - 1.1, 0.5, 0));
  return g;
}
/** Asenkron motor: kanatlı gövde, kapaklar, mil, klemens kutusu */
export function motor(body = P(0x2f64b8, 0.42, 0.1, { clearcoat: 0.4 })) {
  const g = G(cx(6.2, 16, body));
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * 2 * PI;
    if (Math.sin(a) < -0.8) continue;
    g.add(at(bx(15.4, 1.5, 0.34, body), 0, Math.sin(a) * 6.7, Math.cos(a) * 6.7, H - a + H));
  }
  g.add(at(cx(7.2, 1.8, body), 8.4, 0, 0), at(cx(4.2, 1.6, body, 48, 5.6), 9.8, 0, 0), at(cx(1.1, 5, C.steel), 12.6, 0, 0), at(rb(3, 0.5, 0.6, 0.1, C.brushed), 13, 1.05, 0), at(cx(7.3, 4.2, P(0x274f93, 0.5)), -9.4, 0, 0));
  for (let i = 0; i < 5; i++) g.add(at(tor(1.2 + i * 1.2, 0.16, C.dark), -11.55, 0, 0, 0, H));
  g.add(at(rb(6, 3.6, 5.6, 0.6, body), 1, 8.4, 0), at(rb(6.4, 0.5, 6, 0.2, P(0x274f93, 0.5)), 1, 10.3, 0), at(rb(12, 1.2, 14, 0.3, body), 0, -7.6, 0), at(bx(8, 2.4, 1.6, body), 0, -6.4, 4.4), at(bx(8, 2.4, 1.6, body), 0, -6.4, -4.4));
  g.add(at(pr(5, 2.7, (x, w, h) => {
    x.fillStyle = '#d6dae2';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#1c2238';
    x.font = '700 0.6px Arial';
    x.fillText('3~  400 V', 0.3, 0.8);
    x.fillText('2,2 kW', 0.3, 1.55);
    x.fillText('1430 d/dk', 0.3, 2.3);
  }), -2.4, 0.4, 7.52));
  return g;
}
export function screwdriver(col = C.red, tip = 'flat', l = 11) {
  return G(at(cx(0.34, l, C.steel, 24), l / 2, 1.3, 0), at(tip === 'flat' ? rb(1.2, 0.16, 0.8, 0.05, C.steel) : cx(0.34, 0.9, C.dark, 4, 0.06), l + 0.4, 1.3, 0), at(la([[0.5, 0], [0.9, 0.4], [1.3, 2.4], [1.05, 4.2], [1.3, 6.4], [1.1, 7.8], [0, 8.1]], col, true), 0, 1.3, 0, 0, 0, H), at(cx(0.95, 0.7, C.black), -0.3, 1.3, 0));
}
export function pliers(grip = C.red) {
  const g = G();
  const half = (s) => {
    const jaw = ex([[0, s * 0.05], [1, s * 0.04], [6.2, s * 0.06], [6.6, s * 0.6], [3.2, s * 1.45], [0, s * 1.5]], 1.2, C.brushed, 0.14);
    const h = tube([[-0.6, -s * 0.5, 0], [-3.4, -s * 1.7, 0], [-8, -s * 2.8, 0], [-13, -s * 2.4, 0]], 0.78, grip, 60);
    h.scale.z = 0.9;
    return G(jaw, h, at(rod([1, s * 0.3, 0], [-1.4, -s * 0.9, 0], 0.7, C.brushed), 0, 0, 0));
  };
  g.add(half(1), half(-1), cz(1.35, 1.5, C.brushed), cz(0.6, 1.7, C.dark));
  g.rotation.x = -H;
  g.position.y = 0.9;
  return G(g);
}
/** Tel ucu soyulmuş çok damarlı kablo */
export function cable(cores, { l = 16, r = 1.7, sheath = P(0xe9e9e4, 0.6), fan = 0.9 } = {}) {
  const g = G(cx(r, l, sheath));
  const n = cores.length;
  cores.forEach((c, i) => {
    const a = n === 1 ? 0 : (i / n) * 2 * PI + 0.5;
    const R = n === 1 ? 0 : r * 0.52;
    const y = Math.sin(a) * R;
    const z = Math.cos(a) * R;
    const m = Array.isArray(c) ? P(c[0], 0.45) : P(c, 0.45);
    const k = r * (n > 3 ? 0.34 : 0.42);
    const e = 1 + fan * 2;
    g.add(tube([[l / 2 - 1, y, z], [l / 2 + 1.6, y * 1.1, z * 1.1], [l / 2 + 5, y * e, z * e], [l / 2 + 7.4, y * e * 1.15, z * e * 1.15]], k, m, 40));
    if (Array.isArray(c)) {
      const s = tube([[l / 2 - 1, y, z], [l / 2 + 1.6, y * 1.1, z * 1.1], [l / 2 + 5, y * e, z * e], [l / 2 + 7.4, y * e * 1.15, z * e * 1.15]].map(([p, q, w]) => [p, q + k * 0.55, w]), k * 0.6, P(c[1], 0.45), 40);
      g.add(s);
    }
    g.add(rod([l / 2 + 7.2, y * e * 1.15, z * e * 1.15], [l / 2 + 9.6, y * e * 1.2, z * e * 1.2], k * 0.55, C.copper));
  });
  return g;
}
export const PEN = [0x3f9a3a, 0xf0c419];
export function switchPlate() {
  return G(rb(8.4, 8.4, 0.9, 0.8, C.white), at(rb(5.6, 5.6, 0.9, 0.4, C.white), 0, 0, 0.4, 0.1), at(bx(4.8, 0.06, 0.04, P(0xb9bcc4, 0.6)), 0, 0.02, 0.88));
}
export function socketPlate() {
  const g = G(ex((() => {
    const s = rrect(8.4, 8.4, 0.8);
    const h = new THREE.Path();
    h.absarc(0, 0, 2.15, 0, PI * 2, true);
    s.holes.push(h);
    return s;
  })(), 0.9, C.white, 0.12, 40), at(cz(2.2, 0.3, P(0xe4e4df, 0.5)), 0, 0, -1.2), at((() => {
    const c = cz(2.18, 1.6, P(0xeeeeea, 0.45, 0, { side: THREE.BackSide }));
    return c;
  })(), 0, 0, -0.5));
  for (const s of [-1, 1]) g.add(at(cz(0.27, 0.2, C.black, 24), s * 0.95, 0, -1.02), at(bx(0.8, 0.35, 1.2, C.steel), 0, s * 1.95, -0.5));
  return g;
}
export function mcbRow(items) {
  const g = G();
  let x = 0;
  for (const [w, lab, col, kind] of items) {
    const b = G(rb(w * 1.75, 8.4, 5, 0.25, P(0xf0f0ec, 0.42)), at(rb(w * 1.75 - 0.1, 4.6, 2, 0.25, P(0xf0f0ec, 0.42)), 0, 0, 3), at(rb(Math.min(w, 2) * 0.62, 1.9, 1.5, 0.2, P(col, 0.4)), 0, 0.5, 4.5, -0.35), at(txt(lab, w * 1.7, 0.95, { color: '#1b2448', size: 0.72, weight: 700 }), 0, -1.6, 4.02));
    if (kind === 'rcd') b.add(at(rb(0.9, 0.9, 0.5, 0.2, P(0xf2be1d, 0.4)), 1.1, 0.6, 4.2), at(txt('T', 0.7, 0.7, { color: '#111' }), 1.1, 0.6, 4.47));
    for (let i = 0; i < Math.round(w); i++) for (const s of [-1, 1]) b.add(at(cz(0.42, 0.2, C.dark, 24), (i - (Math.round(w) - 1) / 2) * 1.75, s * 3.4, 2.52));
    b.position.x = x + (w * 1.75) / 2;
    x += w * 1.75 + 0.06;
    g.add(b);
  }
  for (const c of g.children) c.position.x -= x / 2;
  return g;
}
export function panel() {
  const g = G(rb(34, 40, 6, 1.2, C.white), at(rb(30, 36, 0.6, 0.6, P(0xd9dce2, 0.5)), 0, 0, 2.9));
  const rows = [
    [[4, 'KAKR 30 mA', 0x2f64d6, 'rcd'], [1, 'B10', 0x2b2e36], [1, 'B10', 0x2b2e36], [1, 'B16', 0x2b2e36], [1, 'B16', 0x2b2e36], [1, 'B16', 0x2b2e36], [1, 'B16', 0x2b2e36], [1, 'B20', 0x2b2e36], [1, 'C16', 0x2b2e36], [2, 'ANA 40', 0xd2342c]],
    [[2, 'C25', 0x2b2e36], [1, 'B16', 0x2b2e36], [1, 'B16', 0x2b2e36], [1, 'B16', 0x2b2e36], [1, 'B10', 0x2b2e36], [1, 'B10', 0x2b2e36], [1, 'B6', 0x2b2e36], [3, 'PARAFUDR', 0x2f9e58], [1, 'B16', 0x2b2e36], [1, 'B16', 0x2b2e36]],
  ];
  rows.forEach((r, i) => {
    const m = mcbRow(r);
    m.scale.setScalar(0.98);
    g.add(at(m, 0, 8.4 - i * 15, 2.4), at(bx(29, 1.6, 0.4, C.brushed), 0, 8.4 - i * 15, 3));
  });
  for (let i = 0; i < 2; i++) g.add(at(pr(26, 2, (x, w, h) => {
    x.fillStyle = '#fff';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#39456f';
    for (let k = 0; k < 10; k++) x.fillRect(0.6 + k * 2.55, 0.7, 1.7, 0.5);
  }), 0, 1.6 - i * 15, 3.25));
  const door = G(at(rb(34, 40, 0.8, 0.8, glass(0x9fb4d8, 0.22)), 17, 0, 0), at(rb(1.2, 5, 1, 0.3, C.dark), 32, 0, 0.8));
  door.position.set(-17, 0, 3.6);
  door.rotation.y = -1.9;
  g.add(door);
  return g;
}
export function hardhat(m = C.yellow) {
  const g = G(at(dome(10, m, 0.86), 0, 0, 0), at(la([[10, 0], [11.6, -0.3], [11.8, -0.7], [10, -0.6]], m), 0, 0, 0), at(ex(blob([[-7, 0], [-5.4, 3.2], [0, 4.6], [5.4, 3.2], [7, 0], [0, 1]]), 0.6, m, 0.2), 0, -0.4, 9.2, H));
  for (const x of [-3.1, 0, 3.1]) {
    const t = at(tor(10 * Math.cos(Math.asin(x / 10)) + 0.05, 0.55, m, PI), x, 0, 0, 0, H);
    t.scale.y = 0.88;
    g.add(t);
  }
  return g;
}
export function padlock() {
  return G(at(rb(7, 7.4, 3, 0.8, C.red), 0, 3.7, 0), at(tor(2.4, 0.55, C.steel, PI), 0, 8.4, 0), rod([-2.4, 7, 0], [-2.4, 8.5, 0], 0.55, C.steel), rod([2.4, 7, 0], [2.4, 8.5, 0], 0.55, C.steel), at(txt('KİLİTLİ', 6, 1.6, { color: '#fff', size: 1.4, weight: 800 }), 0, 4.4, 1.52), at(cz(0.7, 0.2, C.dark), 0, 2.2, 1.5));
}
export function tag() {
  const w = 7.4;
  const h = 11;
  return G(ex(rrect(w, h, 0.7), 0.3, C.white, 0.06), at(pr(w - 0.5, h - 0.5, (x, W, HH) => {
    x.fillStyle = '#d2342c';
    x.fillRect(0, 1.5, W, 2.6);
    x.fillStyle = '#fff';
    x.font = '800 1.5px Arial';
    x.textAlign = 'center';
    x.fillText('TEHLİKE', W / 2, 3.35);
    x.fillStyle = '#1b2036';
    x.font = '800 1.15px Arial';
    x.fillText('ÇALIŞMA VAR', W / 2, 6, W - 0.6);
    x.font = '700 0.95px Arial';
    x.fillText('ENERJİ VERME', W / 2, 7.6, W - 0.6);
    x.fillStyle = '#9aa3bd';
    x.fillRect(0.8, 8.7, W - 1.6, 0.16);
    x.fillRect(0.8, 9.5, W - 1.6, 0.16);
  }), 0, 0, 0.17), at(tor(0.5, 0.14, C.brass), 0, h / 2 - 0.9, 0.16));
}
export function clipboard(draw, w = 15, h = 20) {
  return G(rb(w, h, 0.7, 0.6, P(0x8a5c34, 0.6)), at(bx(w - 1.6, h - 2.6, 0.2, C.white), 0, -0.6, 0.42), at(scr(w - 1.8, h - 2.8, draw, 0.92), 0, -0.6, 0.55), at(rb(6, 1.6, 0.9, 0.3, C.steel), 0, h / 2 - 0.7, 0.8), at(tor(0.7, 0.2, C.steel), 0, h / 2 + 0.6, 0.6));
}
export const checklist = (x, w, h) => {
  x.fillStyle = '#fbfaf5';
  x.fillRect(0, 0, w, h);
  x.fillStyle = '#2f4aa0';
  x.fillRect(w * 0.08, h * 0.05, w * 0.6, h * 0.045);
  for (let i = 0; i < 7; i++) {
    const y = h * (0.16 + i * 0.115);
    x.strokeStyle = '#5a6485';
    x.lineWidth = w * 0.012;
    x.strokeRect(w * 0.08, y, w * 0.07, w * 0.07);
    if (i < 5) {
      x.strokeStyle = '#1fa05a';
      x.lineWidth = w * 0.026;
      x.beginPath();
      x.moveTo(w * 0.09, y + w * 0.035);
      x.lineTo(w * 0.115, y + w * 0.065);
      x.lineTo(w * 0.17, y - w * 0.015);
      x.stroke();
    }
    x.fillStyle = '#aab2ca';
    x.fillRect(w * 0.22, y + w * 0.022, w * (0.62 - (i % 3) * 0.12), h * 0.018);
  }
};
export function calculator() {
  const g = G(at(rb(9, 15, 1.6, 0.9, C.dark), 0, 0, 0), at(scr(7.4, 2.8, (x, w, h) => {
    x.fillStyle = '#b9d6a4';
    x.fillRect(0, 0, w, h);
    seg7(x, '14.48', 1.7, 0.5, 1.8, '#15241a');
  }, 0.85), 0, 5, 0.83));
  for (let r = 0; r < 5; r++) for (let i = 0; i < 4; i++) g.add(at(rb(1.5, 1.3, 0.5, 0.25, i === 3 ? C.orange : r === 0 ? C.grey : P(0x565d70, 0.5)), -2.85 + i * 1.9, 2.1 - r * 1.9, 0.9));
  return g;
}
export function magnifier() {
  const g = G(tor(5.4, 0.6, C.brushed), at(cz(5.2, 0.3, glass(0xcfe6ff, 0.25)), 0, 0, 0), rod([3.9, -3.9, 0], [5.6, -5.6, 0], 0.6, C.brushed), rod([5.3, -5.3, 0], [11, -11, 0], 0.95, C.black, 1.15));
  return g;
}
export function house() {
  // kesit ev: iki duvar, zemin, boru içinde hat, anahtar, priz, lamba
  const wall = P(0xe9e4d8, 0.85);
  const g = G(at(bx(30, 1, 22, P(0xb98a5a, 0.6)), 0, -0.5, 0), at(bx(30, 20, 1, wall), 0, 10, -10.5), at(bx(1, 20, 22, P(0xdcd6c8, 0.85)), -14.5, 10, 0), at(bx(30, 0.8, 0.5, C.white), 0, 0.4, -9.8), at(bx(0.5, 0.8, 21, C.white), -13.8, 0.4, 0));
  const con = P(0xe8862e, 0.5);
  const pipe = (p) => tube(p, 0.5, con, 80, 0.05);
  g.add(pipe([[-10, 17.4, -9.7], [0, 17.4, -9.7], [11, 17.4, -9.7]]), pipe([[-10, 17.4, -9.7], [-10, 14, -9.7], [-10, 10.4, -9.7]]), pipe([[8, 17.4, -9.7], [8, 10, -9.7], [8, 4.4, -9.7]]), at(cz(1.5, 0.8, C.soft), -10, 17.4, -9.5), at(cz(1.5, 0.8, C.soft), 8, 17.4, -9.5));
  const k = (o, x, y, s = 0.42) => {
    o.scale.setScalar(s);
    return at(o, x, y, -9.6);
  };
  g.add(k(switchPlate(), -10, 9.4), k(socketPlate(), 8, 3.4), k(socketPlate(), 11.6, 3.4));
  g.add(rod([4, 20, 0], [4, 15, 0], 0.12, C.dark), at(la([[0.6, 2.6], [1.2, 2.4], [3.6, 0], [3.4, 0]], P(0x2f64b8, 0.4, 0, { side: THREE.DoubleSide, clearcoat: 0.5 })), 4, 12.6, 0), at(sp(1.3, lit(0xffd99a, 1.6)), 4, 12.7, 0), at(puff(13, '#ffdf9a', 0.5), 4, 12, 1));
  // küçük pano
  g.add(at(rb(0.8, 7, 5.4, 0.3, C.white), -13.7, 11.5, 2), at(bx(0.3, 1.8, 4.2, C.dark), -13.2, 12.4, 2), at(bx(0.3, 1.8, 4.2, C.dark), -13.2, 9.8, 2));
  return g;
}
export function groundRod() {
  const soil = P(0x6b4a30, 0.95);
  const g = G(at(cy(9, 8.4, 7, soil), 0, -3.5, 0), at(cy(9.1, 9, 0.8, P(0x4f8a4a, 0.95)), 0, 0.1, 0), at(cy(0.75, 0.75, 13, C.copper), 0, 3, 0), at(rb(3.2, 2, 2.6, 0.4, C.brass), 0, 6.4, 0), at(cz(0.45, 3.4, C.steel, 6), 1.1, 6.4, 0));
  g.add(tube([[-1.2, 6.4, 0], [-5, 7.4, 1], [-9, 5.6, 2.6], [-12, 8.4, 1.2], [-15, 12, -1]], 0.62, P(PEN[0], 0.45), 100));
  const pts = [[-1.2, 6.4, 0], [-5, 7.4, 1], [-9, 5.6, 2.6], [-12, 8.4, 1.2], [-15, 12, -1]].map(([a, b, c]) => [a, b + 0.28, c + 0.2]);
  g.add(tube(pts, 0.42, P(PEN[1], 0.45), 100));
  const sign = G(at(cz(3, 0.4, P(0x2f9e58, 0.4)), 0, 0, 0), at(bx(0.35, 1.7, 0.1, C.white), 0, 1, 0.25), [[3.2, 0.1], [2, -0.65], [0.9, -1.4]].map(([w, y]) => at(bx(w, 0.35, 0.1, C.white), 0, y, 0.25)));
  g.add(at(sign, 6.4, 8.2, -2), rod([6.4, 0, -2.2], [6.4, 6, -2.2], 0.3, C.brushed));
  return g;
}
export function wallbox() {
  const g = G(at(rb(12, 17, 4.6, 2, C.white), 0, 0, 0), at(rb(9.6, 7, 0.4, 0.8, C.screen), 0, 3.6, 2.3), at(tor(2.1, 0.26, lit(0x46e07c, 1.6), PI * 1.5), 0, 3.6, 2.6), at(txt('⚡', 3, 3, { color: '#7dffb0', font: 'DejaVu Sans' }), 0, 3.6, 2.6), at(cz(2.2, 2, C.dark), 0, -4, 2.8));
  const plug = G(at(cz(1.7, 3, C.dark), 0, 0, 0), at(rb(1.8, 6, 2, 0.8, C.dark), 0, -3.4, 0.6, 0.35));
  g.add(at(plug, 0, -4, 5), tube([[0, -10, 3.6], [0, -13.4, 3], [6, -14.6, 3], [10, -10, 2], [8.4, -4.6, 0.6], [6, -6, -0.6]], 0.6, C.rubber, 90));
  return g;
}
export function router() {
  const g = G(at(rb(18, 2.6, 11, 1, C.dark), 0, 1.6, 0));
  for (const x of [-7.4, 0, 7.4]) g.add(rod([x, 2, -5], [x * 1.12, 12, -6.6], 0.5, C.black, 0.42));
  for (let i = 0; i < 5; i++) g.add(at(sp(0.22, lit(i < 4 ? 0x46e07c : 0xffb020, 1.8)), -3 + i * 1.5, 1.9, 5.5));
  return g;
}
export function rj45(col = P(0x2f64d6, 0.5)) {
  const g = G(at(rb(1.9, 1.3, 3.6, 0.15, glass(0xdfeaf5, 0.5)), 0, 0.8, 2.2), at(rb(2, 1.5, 3, 0.5, col), 0, 0.8, -0.8), at(rb(0.8, 0.15, 2.6, 0.06, glass(0xdfeaf5, 0.6)), 0, 1.75, 1.6, 0.18));
  for (let i = 0; i < 8; i++) g.add(at(bx(0.12, 0.7, 0.5, C.brass), -0.77 + i * 0.22, 0.7, 3.8), at(bx(0.13, 0.14, 2.6, P([0xf0a35e, 0xe07b1c, 0xbfe3c4, 0x2f64d6, 0xbcd0f5, 0x2f9e58, 0xd9b99a, 0x7a4a26][i], 0.5)), -0.77 + i * 0.22, 0.75, 2.2));
  return g;
}
export function camera() {
  const g = G(at(rb(16, 10, 6, 1.4, C.dark), 0, 5, 0), at(rb(16.1, 5, 6.1, 1, C.black), 0, 4.4, 0), at(rb(6, 2.6, 5, 0.9, C.dark), 0, 10.6, 0), at(cy(1.2, 1.2, 1, C.brushed), -5.6, 10.4, 0.5), at(cy(1.5, 1.5, 0.9, C.black), 5.4, 10.3, 0));
  g.add(at(cz(4.3, 3, C.black), 0, 4.9, 4), at(cz(4, 1.6, C.brushed), 0, 4.9, 6), at(cz(3.6, 1.6, C.black), 0, 4.9, 7), at(cz(2.9, 0.3, P(0x243b86, 0.03, 0.5, { clearcoat: 1 })), 0, 4.9, 7.8), at(cz(1.3, 0.34, P(0x6b4fd6, 0.03, 0.5, { clearcoat: 1 })), 0, 4.9, 7.82), at(rb(2.6, 1.4, 0.4, 0.3, lit(0xfff3d8, 0.8)), 5, 8.4, 3), at(sp(0.32, lit(0xff1a10, 1)), -6.2, 8.4, 3));
  return g;
}
export function book(col, w = 15, h = 3, d = 20, title = '') {
  const m = P(col, 0.5, 0, { clearcoat: 0.3 });
  return G(at(rb(w, 0.45, d, 0.2, m), 0, 0.22, 0), at(rb(w, 0.45, d, 0.2, m), 0, h - 0.22, 0), at(rb(0.6, h, d, 0.28, m), -w / 2 + 0.2, h / 2, 0), at(bx(w - 1, h - 0.8, d - 0.8, P(0xf5f1e4, 0.9)), 0, h / 2, 0), title ? at(txt(title, w * 0.8, w * 0.34, { color: '#fff', weight: 800, size: w * 0.24 }), 0.3, h + 0.02, -2, -H) : null);
}
export function card3(title, body, col) {
  return G(rb(11, 15, 0.35, 0.16, C.white, 2), at(pr(10.6, 14.6, (x, w, h) => {
    x.fillStyle = col;
    rr(x, 0, 0, w, 3.4, 0.7);
    x.fill();
    x.fillStyle = '#fff';
    x.font = '700 1.7px Arial';
    x.textAlign = 'center';
    x.fillText(title, w / 2, 2.3);
    x.fillStyle = '#1b2448';
    x.font = 'italic 700 2.7px Georgia, DejaVu Serif, serif';
    x.fillText(body, w / 2, 8.4, w - 0.8);
    x.fillStyle = '#c3cade';
    for (let i = 0; i < 3; i++) x.fillRect(1.6, 10.8 + i * 1.1, w - 3.2 - (i === 2 ? 2.6 : 0), 0.3);
  }), 0, 0, 0.19));
}
export function dish() {
  const pts = [];
  for (let i = 0; i <= 16; i++) pts.push([(i / 16) * 9, ((i / 16) * 9) ** 2 / 26]);
  const b = at(la(pts, P(0xeef0f5, 0.35, 0, { side: THREE.DoubleSide, clearcoat: 0.4 })), 0, 0, 0, H * 0.72, 0, 0);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 2 * PI + 0.4;
    b.add(rod([Math.cos(a) * 6.6, 1.7, Math.sin(a) * 6.6], [0, 8.4, 0], 0.16, C.brushed));
  }
  b.add(at(cy(0.7, 1, 1.8, C.dark), 0, 8.6, 0));
  const g = G(at(b, 0, 12, 0), rod([0, 0, -1.4], [0, 12, -0.6], 0.8, C.brushed), at(cy(4, 4.4, 1, C.grey), 0, 0.5, -1.4));
  return g;
}
export function emWave() {
  const g = G(rod([-15, 0, 0], [16, 0, 0], 0.22, C.brushed), at(new THREE.Mesh(new THREE.CylinderGeometry(0, 0.75, 2, 24).rotateZ(-H), C.brushed), 16.6, 0, 0));
  const E = P(0xff5c6c, 0.4, 0, { emissive: 0xff3b50, emissiveIntensity: 0.35 });
  const B = P(0x4da3ff, 0.4, 0, { emissive: 0x2f7bff, emissiveIntensity: 0.35 });
  const n = 41;
  const e = [];
  const b = [];
  for (let i = 0; i <= n; i++) {
    const x = -14 + (i / n) * 28;
    const s = Math.sin((i / n) * 2 * PI * 2) * 6;
    e.push([x, s, 0]);
    b.push([x, 0, s]);
    if (Math.abs(s) > 0.5) g.add(rod([x, 0, 0], [x, s, 0], 0.1, E), rod([x, 0, 0], [x, 0, s], 0.1, B));
  }
  g.add(tube(e, 0.3, E, 240), tube(b, 0.3, B, 240));
  return g;
}
export function coil() {
  // bobin ve mıknatıs alanı
  const pts = [];
  for (let i = 0; i <= 220; i++) {
    const a = (i / 220) * 2 * PI * 9;
    pts.push([-7 + (i / 220) * 14, Math.cos(a) * 3.4, Math.sin(a) * 3.4]);
  }
  const g = G(tube(pts, 0.42, C.copper, 700), at(cx(1.7, 19, C.brushed), 0, 0, 0));
  for (const s of [1, -1]) for (const k of [1, 1.55]) {
    const l = tube([[8.6, s * 0.8, 0], [12 * k ** 0.5, s * 3.6 * k, 0], [6.4, s * 7 * k, 0], [0, s * 7.7 * k, 0], [-6.4, s * 7 * k, 0], [-12 * k ** 0.5, s * 3.6 * k, 0], [-8.6, s * 0.8, 0]], 0.16, P(0x7c8cff, 0.4, 0, { emissive: 0x5b6cff, emissiveIntensity: 0.6 }), 160);
    g.add(l, at(new THREE.Mesh(new THREE.CylinderGeometry(0, 0.6, 1.5, 20).rotateZ(H), l.material), 0, s * 7.7 * k, 0));
  }
  return g;
}
export function solderIron() {
  // istasyon + ayakta havya
  const st = G(at(rb(12, 9, 11, 0.9, P(0x2f64b8, 0.42)), 0, 4.6, 0), at(rb(11, 8, 0.6, 0.6, C.dark), 0, 4.6, 5.4), at(scr(6.4, 3, (x, w, h) => {
    x.fillStyle = '#12060a';
    x.fillRect(0, 0, w, h);
    seg7(x, '350', 1, 0.5, 2, '#ff6a3c');
  }, 1.2), -1.4, 6.2, 5.75), at(cz(1.3, 1.2, C.brushed), 3.6, 3, 5.9), at(sp(0.3, lit(0xff7a1c, 1.6)), -3.6, 3, 5.75));
  const spring = [];
  for (let i = 0; i <= 160; i++) {
    const a = (i / 160) * 2 * PI * 11;
    spring.push([Math.cos(a) * 1.5, (i / 160) * 9, Math.sin(a) * 1.5]);
  }
  const iron = G(at(cy(1.05, 0.85, 8, C.black), 0, 10.5, 0), at(cy(1.35, 1.35, 1.6, P(0x2f64b8, 0.5)), 0, 6.4, 0), at(cy(0.5, 0.5, 5, C.steel), 0, 3.4, 0), at(cy(0.42, 0.06, 1.8, C.copper), 0, 0.2, 0), tube(spring, 0.13, C.steel, 500), tube([[0, 14.4, 0], [0.4, 17, 0], [-4, 18.2, -1], [-9, 12, -3], [-12, 4, -1]], 0.4, C.rubber));
  iron.rotation.z = -0.55;
  iron.position.set(11.6, 2.4, 2);
  const base = at(rb(9, 1.2, 9, 0.5, C.dark), 14, 0.6, 2);
  const w = G();
  for (let i = 0; i < 6; i++) w.add(at(tor(1.7, 0.22, P(0xc9ced6, 0.25, 1)), 0, 0.3 + i * 0.4, 0, H));
  w.add(at(cy(2.5, 2.5, 0.3, P(0x2f64b8, 0.5)), 0, 0, 0), at(cy(2.5, 2.5, 0.3, P(0x2f64b8, 0.5)), 0, 2.8, 0));
  w.position.set(3.6, 0.2, 11);
  return G(st, iron, base, w);
}
export function heatsinkFet() {
  const g = G(at(bx(14, 11, 1, P(0x3a4152, 0.4, 0.7)), 0, 5.5, -2));
  for (let i = 0; i < 9; i++) g.add(at(bx(0.5, 11, 4, P(0x3a4152, 0.4, 0.7)), -6.4 + i * 1.6, 5.5, -4.2));
  for (const x of [-3.6, 3.6]) g.add(at(bx(4.2, 6.6, 0.5, C.steel), x, 6.8, -1.2), at(rb(4.2, 4, 1.4, 0.2, C.epoxy ?? C.black), x, 4.6, -0.7), at(cz(0.7, 0.5, C.brushed, 6), x, 9, -0.7), [-1.2, 0, 1.2].map((d) => at(bx(0.4, 3.4, 0.3, C.steel), x + d, 1.2, -0.6)));
  return g;
}
export function spotlights() {
  const g = G(at(rb(26, 1.2, 15, 0.4, C.white), 0, 12.6, 0), at(rb(12, 0.7, 11, 0.2, lit(0xffffff, 1.15)), -5.6, 11.9, 0));
  for (const z of [-3.6, 3.6]) g.add(at(cy(2, 2, 0.7, C.brushed), 6.8, 11.9, z), at(cy(1.5, 1.5, 0.3, lit(0xffe6ba, 1.7)), 6.8, 11.5, z), (() => {
    const c = at(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 4.4, 11, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd98c, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })), 6.8, 6, z);
    c.userData.noShadow = true;
    return c;
  })());
  return g;
}
