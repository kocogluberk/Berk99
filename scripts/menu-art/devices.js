// "Cihazlar" menüsündeki 32 cihazın 3B modelleri (cm'ye yakın ölçüler). Anahtarlar src/devices/catalog.js kimlikleridir.
import { THREE, P, C, G, at, rb, bx, cy, cz, cx, sp, dome, la, tor, tube, rod, ex, blob, rrect, scr, pr, txt, seg7, rr, lit, glass, puff, disc } from './kit.js';

const PI = Math.PI;
const H = PI / 2;
const ledDot = (c, r = 0.12, k = 2.2) => sp(r, lit(c, k));
/** E27 duy vidası (y yukarı, uç aşağıda) */
export function e27(m = C.brushed) {
  const g = G(la([[0.35, 0], [0.55, 0.08], [0.6, 0.25]], C.black), at(cy(0.28, 0.2, 0.14, C.brass), 0, -0.02, 0));
  for (let i = 0; i < 6; i++) g.add(at(tor(1.26, 0.13, m), 0, 0.45 + i * 0.34, 0, H + 0.05));
  g.add(at(cy(1.26, 1.2, 2.2, m), 0, 1.4, 0));
  return g;
}
export function bulb(on = true) {
  const shell = on ? lit(0xffd9a0, 1.15, 0xfff4e2) : P(0xf8f7f2, 0.3, 0, { clearcoat: 0.6 });
  return G(e27(), at(la([[1.3, 0], [1.75, 0.5], [2.35, 1.9], [2.75, 3.2]], C.white, true), 0, 2.45, 0), at(la([[2.76, 0], [3.05, 1.0], [3.05, 2.0], [2.6, 3.3], [1.6, 4.25], [0, 4.6]], shell, true), 0, 5.6, 0));
}
/** Europlug / Schuko uçları (z yönünde) */
const pins = (z = 1) => G([-0.95, 0.95].map((x) => at(cz(0.22, 2, C.steel, 32), x, 0, z)), [-0.95, 0.95].map((x) => at(sp(0.22, C.steel), x, 0, z + 1)));
const usbc = (m = C.steel) => ex(rrect(0.9, 0.32, 0.15), 0.12, m, 0.02);
const btn = (r, h, m, x, y, z) => at(cz(r, h, m, 40), x, y, z);
const bg = (x, w, h, a, b) => {
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
};

export function phone(draw, { w = 7.2, h = 14.8, back = false } = {}) {
  const g = G(ex(rrect(w, h, 1), 0.82, P(0x3a3f4c, 0.28, 0.85), 0.14), at(ex(rrect(w - 0.12, h - 0.12, 0.95), 0.1, C.screen, 0.02), 0, 0, 0.38));
  g.add(at(scr(w - 0.5, h - 0.5, (x, W, HH) => {
    x.save();
    rr(x, 0, 0, W, HH, 0.75);
    x.clip();
    draw(x, W, HH);
    x.restore();
    x.fillStyle = '#05070c';
    rr(x, W / 2 - 0.85, 0.28, 1.7, 0.45, 0.22);
    x.fill();
  }), 0, 0, 0.445));
  if (back) {
    const b = -0.42;
    g.add(at(ex(rrect(w - 0.1, h - 0.1, 0.95), 0.06, P(0x5b66d8, 0.22, 0.2, { clearcoat: 1 }), 0.02), 0, 0, b));
    g.add(at(ex(rrect(3, 3, 0.8), 0.2, P(0x4b55bd, 0.3, 0.2, { clearcoat: 1 }), 0.05), 1.7, h / 2 - 2.1, b - 0.08));
    for (const [x, y] of [[1.05, 0.65], [2.35, 0.65], [1.05, -0.65]]) g.add(at(cz(0.55, 0.16, C.black), x, h / 2 - 2.1 + y, b - 0.2), at(cz(0.32, 0.2, P(0x1b2b55, 0.05, 0.4, { clearcoat: 1 })), x, h / 2 - 2.1 + y, b - 0.21));
    g.add(at(cz(0.22, 0.14, lit(0xfff2cf, 0.8)), 2.35, h / 2 - 2.75, b - 0.2));
  }
  return g;
}
const homeScreen = (x, w, h) => {
  bg(x, w, h, '#3b2f8f', '#0f7fb8');
  x.fillStyle = 'rgba(255,255,255,.95)';
  x.font = '600 1.7px Arial';
  x.textAlign = 'center';
  x.fillText('09:41', w / 2, 3);
  const cs = ['#ff6b6b', '#ffb84d', '#4dd07a', '#4da3ff', '#b27bff', '#f4f6fb', '#ff7ac6', '#33c9c9', '#ffd93d', '#7d8cff', '#5ee0a0', '#ff8f5a'];
  cs.forEach((c, i) => {
    x.fillStyle = c;
    rr(x, 0.62 + (i % 4) * 1.45, 5 + Math.floor(i / 4) * 1.75, 1.08, 1.08, 0.28);
    x.fill();
  });
  x.fillStyle = 'rgba(255,255,255,.22)';
  rr(x, 0.4, h - 2.1, w - 0.8, 1.6, 0.5);
  x.fill();
  ['#4dd07a', '#f4f6fb', '#4da3ff', '#ffb84d'].forEach((c, i) => {
    x.fillStyle = c;
    rr(x, 0.68 + i * 1.45, h - 1.85, 1.08, 1.08, 0.28);
    x.fill();
  });
};
const wheel = (r, w, tire = C.rubber, hub = C.steel) => G(cx(r * 0.62, w * 0.72, hub), (() => {
  const t = tor(r * 0.79, r * 0.21, tire);
  t.rotation.y = H;
  t.scale.z = w / (r * 0.42);
  return t;
})());
export function solarPanel(w, h, nx, ny) {
  const g = G(bx(w, h, 0.35, C.brushed));
  g.add(at(scr(w - 0.5, h - 0.5, (x, W, HH) => {
    x.fillStyle = '#c9d2e4';
    x.fillRect(0, 0, W, HH);
    const a = W / nx;
    const b = HH / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const q = x.createLinearGradient(i * a, j * b, (i + 1) * a, (j + 1) * b);
      q.addColorStop(0, '#1b3a86');
      q.addColorStop(1, '#0c1d4e');
      x.fillStyle = q;
      rr(x, i * a + 0.05, j * b + 0.05, a - 0.1, b - 0.1, Math.min(a, b) * 0.1);
      x.fill();
      x.strokeStyle = 'rgba(190,205,240,.55)';
      x.lineWidth = 0.035;
      for (const k of [0.33, 0.66]) {
        x.beginPath();
        x.moveTo((i + k) * a, j * b + 0.05);
        x.lineTo((i + k) * a, (j + 1) * b - 0.05);
        x.stroke();
      }
    }
  }, 0.55), 0, 0, 0.18), at(bx(w - 0.4, h - 0.4, 0.02, glass(0x9db8ff, 0.12)), 0, 0, 0.2));
  return g;
}
const lcdScr = (w, h, draw, tint = ['#b9d6a4', '#9cc088']) => scr(w, h, (x, W, HH) => {
  bg(x, W, HH, ...tint);
  draw(x, W, HH);
}, 0.8);

export const DEVICES = {
  'led-ampul': () => ({ o: G(bulb(), at(puff(17, '#ffcf7a', 0.55), 0, 7.6, -3)), dir: [0.3, 0.22, 1], fill: 0.86 }),

  'sarj-aleti': () => {
    const b = G(rb(4.6, 4.6, 3, 0.7, C.white), at(rb(4.4, 4.4, 0.5, 0.3, C.soft), 0, 0, 1.45), at(pins(2.5), 0, 0.2, 0));
    b.rotation.y = 2.45;
    b.position.set(-3.6, 2.3, 0);
    const port = G(at(usbc(C.black), 0, 0, 0));
    port.position.set(0, -0.2, -1.52);
    port.rotation.y = PI;
    b.add(port);
    const plug = G(rb(1.15, 0.62, 2.3, 0.28, C.white), at(rb(0.86, 0.3, 0.9, 0.14, C.steel), 0, 0, 1.45));
    plug.position.set(4.6, 0.32, 3.3);
    plug.rotation.y = 0.5;
    const coil = [];
    for (let i = 0; i <= 60; i++) {
      const a = 0.9 + (i / 60) * PI * 5.6;
      const r = 3.1 - (i / 60) * 0.55;
      coil.push([4.4 + Math.cos(a) * r, 0.25 + i * 0.008, -0.6 + Math.sin(a) * r * 0.86]);
    }
    return { o: G(b, tube(coil, 0.2, C.white, 260), plug, tube([[4.05, 0.32, 2.25], [3.3, 0.3, 1.2], [4.9, 0.24, 1.6], coil[4]].slice(0, 3), 0.2, C.white, 40)), dir: [0.15, 0.62, 1] };
  },

  kumanda: () => {
    const g = G(ex(rrect(4.6, 17.5, 1.5), 1.7, C.black, 0.45));
    const f = 0.86;
    g.add(btn(0.55, 0.3, C.red, -1.2, 7.3, f), at(txt('HD', 1.6, 0.8, { color: '#8a93a8' }), 1, 7.3, f + 0.02));
    for (let i = 0; i < 9; i++) g.add(at(rb(0.98, 0.72, 0.34, 0.2, P(0x4b5160, 0.5)), -1.3 + (i % 3) * 1.3, 5.7 - Math.floor(i / 3) * 1.12, f), at(txt(String(i + 1), 0.7, 0.55, { color: '#fff' }), -1.3 + (i % 3) * 1.3, 5.7 - Math.floor(i / 3) * 1.12, f + 0.18));
    g.add(at(cz(1.65, 0.24, P(0x3a3f4c, 0.45)), 0, 0.9, f), btn(0.72, 0.4, P(0x687086, 0.4), 0, 0.9, f + 0.04));
    for (const [a, c] of [[0, 0], [1, 0], [2, 0], [3, 0]]) g.add(at(ex([[-0.2, -0.12], [0.2, -0.12], [0, 0.16]], 0.04, C.soft, 0.005), Math.sin(a * H) * 1.2, 0.9 + Math.cos(a * H) * 1.2, f + 0.13, 0, 0, -a * H + c));
    for (const x of [-1.3, 1.3]) g.add(at(rb(0.98, 2.1, 0.36, 0.42, P(0x4b5160, 0.5)), x, -2.3, f));
    g.add(at(txt('+', 0.8, 0.8, { color: '#fff' }), -1.3, -1.7, f + 0.2), at(txt('–', 0.8, 0.8, { color: '#fff' }), -1.3, -2.9, f + 0.2), at(ex([[-0.2, -0.12], [0.2, -0.12], [0, 0.18]], 0.04, C.white, 0.005), 1.3, -1.7, f + 0.2), at(ex([[-0.2, 0.12], [0.2, 0.12], [0, -0.18]], 0.04, C.white, 0.005), 1.3, -2.9, f + 0.2));
    [0xd2342c, 0x2f9e58, 0xf2be1d, 0x2f64d6].forEach((c, i) => g.add(at(rb(0.72, 0.42, 0.3, 0.14, P(c, 0.4)), -1.35 + i * 0.9, -4.5, f)));
    for (let i = 0; i < 3; i++) g.add(btn(0.36, 0.3, P(0x4b5160, 0.5), -1.2 + i * 1.2, -5.9, f));
    g.rotation.set(-H, 0, 0);
    g.position.y = 0.85;
    const w = G(g);
    w.rotation.y = -0.75;
    return { o: w, dir: [0.12, 0.95, 1], fill: 0.9 };
  },

  buzdolabi: () => {
    const st = P(0xdfe3e8, 0.3, 0.45, { clearcoat: 0.5 });
    const g = G(rb(60, 122, 60, 2, st), at(rb(60, 60, 60, 2, st), 0, 92.5, 0), at(bx(59, 1.4, 57, C.dark), 0, 61.2, 0));
    g.children[0].position.y = 0;
    for (const [y, l] of [[20, 46], [84, 34]]) g.add(at(rb(2.4, l, 2.4, 1.1, C.brushed), 23, y, 34), at(cz(0.9, 4, C.brushed, 24), 23, y + l / 2 - 4, 32), at(cz(0.9, 4, C.brushed, 24), 23, y - l / 2 + 4, 32));
    g.add(at(scr(17, 9, (x, w, h) => {
      bg(x, w, h, '#0b1222', '#0b1222');
      seg7(x, '4', 4.2, 1.6, 5.8, '#7fd0ff');
      x.fillStyle = '#7fd0ff';
      x.font = '600 4px Arial';
      x.fillText('°C', 9, 5.4);
    }, 1.2), -10, 98, 30.15), at(txt('❄', 8, 8, { color: '#6aa9e0', font: 'DejaVu Sans' }), -22, 116, 30.15));
    for (const [x, z] of [[-24, 24], [24, 24]]) g.add(at(cy(2, 2, 3, C.black), x, -62, z));
    return { o: g, dir: [0.62, 0.3, 1], fill: 0.93 };
  },

  mikrodalga: () => {
    const g = G(rb(50, 29, 36, 1.6, P(0xd9dce1, 0.32, 0.55, { clearcoat: 0.4 })), at(rb(36.5, 26, 1.6, 0.8, C.black), -5.6, 0, 18.2), at(rb(10.8, 26, 1.6, 0.8, C.black), 18.6, 0, 18.2));
    g.add(at(scr(27.5, 17.5, (x, w, h) => {
      const q = x.createRadialGradient(w / 2, h * 0.35, 1, w / 2, h * 0.5, w * 0.62);
      q.addColorStop(0, '#ffd992');
      q.addColorStop(0.55, '#b06f28');
      q.addColorStop(1, '#2a1608');
      x.fillStyle = q;
      x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(255,240,210,.5)';
      x.beginPath();
      x.ellipse(w / 2, h * 0.83, 9.5, 1.7, 0, 0, 7);
      x.fill();
      x.fillStyle = '#e9edf5';
      x.beginPath();
      x.moveTo(w / 2 - 5, h * 0.42);
      x.lineTo(w / 2 + 5, h * 0.42);
      x.quadraticCurveTo(w / 2 + 4.4, h * 0.8, w / 2, h * 0.8);
      x.quadraticCurveTo(w / 2 - 4.4, h * 0.8, w / 2 - 5, h * 0.42);
      x.fill();
      x.fillStyle = '#c2542c';
      x.beginPath();
      x.ellipse(w / 2, h * 0.42, 5, 1.1, 0, 0, 7);
      x.fill();
      x.fillStyle = 'rgba(0,0,0,.28)';
      for (let i = 0.4; i < w; i += 0.75) for (let j = 0.4; j < h; j += 0.75) x.fillRect(i, j, 0.32, 0.32);
    }, 1), -7.4, 0, 19.05), at(rb(1.5, 21, 1.5, 0.7, C.steel), 9.8, 0, 20.4), at(cz(0.5, 2, C.steel, 20), 9.8, 8.5, 19.4), at(cz(0.5, 2, C.steel, 20), 9.8, -8.5, 19.4));
    g.add(at(scr(8.4, 3.6, (x, w, h) => {
      bg(x, w, h, '#04120f', '#04120f');
      seg7(x, '1:30', 1.5, 0.7, 2.2, '#5dffc4');
    }, 1.2), 18.6, 9.2, 19.05));
    for (let i = 0; i < 9; i++) g.add(at(rb(2.1, 1.7, 0.5, 0.3, P(0x3b404c, 0.5)), 16.1 + (i % 3) * 2.5, 5.2 - Math.floor(i / 3) * 2.3, 19.1));
    g.add(at(cz(2.7, 1.6, C.brushed), 18.6, -6.8, 19.6), at(bx(0.35, 2, 0.2, C.dark), 18.6, -5.4, 20.45));
    for (const x of [-21, 21]) g.add(at(cy(1.6, 1.4, 1.2, C.black), x, -15, 14));
    return { o: g, dir: [0.42, 0.34, 1], fill: 0.9 };
  },

  'sac-kurutma': () => {
    const body = P(0x3a4058, 0.34, 0.2, { clearcoat: 0.7 });
    const g = G(at(la([[0, -7], [3.4, -7], [4.7, -5.6], [5, -3], [4.6, 1.5], [3.7, 6]], body, true), 0, 0, 0, 0, 0, -H));
    g.add(at(cx(4.0, 0.7, P(0xe28a4a, 0.3, 0.9)), -6.2, 0, 0), at(cx(3.55, 0.3, C.black), -7.1, 0, 0));
    for (let i = 0; i < 5; i++) g.add(at(tor(0.6 + i * 0.62, 0.09, C.brushed), -7.28, 0, 0, 0, H));
    g.add(at(cx(3.72, 1.1, P(0xe28a4a, 0.3, 0.9)), 6.3, 0, 0), at(ex([[0, -2.6], [4.6, -0.9], [4.6, 0.9], [0, 2.6]], 6.6, C.black, 0.3), 6.7, 0, 0, H));
    const h = G(at(rb(3.1, 12.5, 2.9, 1.3, body), 0, -6, 0), at(rb(1.1, 3.4, 0.5, 0.24, P(0xe28a4a, 0.3, 0.9)), 0, -5, 1.42), at(rb(0.9, 1.2, 0.5, 0.24, C.white), 0, -4.4, 1.6), at(cy(0.9, 0.5, 2.4, C.rubber), 0, -13.2, 0));
    h.position.set(-1.8, -3.1, 0);
    h.rotation.z = -0.16;
    g.add(h, tube([[-3.9, -17.3, 0], [-4.3, -19.2, 0.4], [-1, -20.3, 1.4], [4, -20.4, 0.6], [9, -20.4, 1.6]], 0.36, C.rubber));
    return { o: g, dir: [0.5, 0.2, 1], fill: 0.9, ground: true };
  },

  'camasir-makinesi': () => {
    const g = G(rb(60, 85, 58, 1.4, C.white), at(bx(58, 12, 0.6, P(0xe6e8ea, 0.4)), 0, 35, 29), at(cz(19.5, 2.4, C.brushed), 0, -3, 29.6), at(cz(17, 2.2, C.dark), 0, -3, 30.4));
    g.add(at(disc(14.5, (x, w, h) => {
      const c = w / 2;
      x.fillStyle = '#10151f';
      x.beginPath();
      x.arc(c, c, c, 0, 7);
      x.fill();
      x.save();
      x.beginPath();
      x.arc(c, c, c - 1, 0, 7);
      x.clip();
      bg(x, w, h, '#24344e', '#5e97c9');
      for (const [X, Y, r, k] of [[9, 20, 6, '#e8506a'], [18, 22, 6.5, '#f3f5fa'], [14, 25, 6, '#4b7bea'], [22, 19, 4.5, '#ffc34d']]) {
        x.fillStyle = k;
        x.beginPath();
        x.ellipse(X, Y, r, r * 0.7, 0.5, 0, 7);
        x.fill();
      }
      x.fillStyle = 'rgba(255,255,255,.75)';
      for (let i = 0; i < 46; i++) {
        x.beginPath();
        x.arc((i * 7.3) % w, 12 + ((i * 3.7) % 9), 0.5 + (i % 4) * 0.32, 0, 7);
        x.fill();
      }
      x.restore();
    }, 0.75), 0, -3, 31.6), at(dome(15, glass(0xd8e8f5, 0.2), 0.3), 0, -3, 31.5, H), at(rb(3, 8, 2, 0.8, C.brushed), 17.6, -3, 31.6));
    g.add(at(rb(16, 7, 1, 0.6, C.soft), -19.5, 35, 29.4), at(cz(4, 2.6, C.brushed), 3, 35, 30.2), at(bx(0.6, 3, 0.4, C.red), 3, 37, 31.6), at(scr(14, 6, (x, w, h) => {
      bg(x, w, h, '#081020', '#081020');
      seg7(x, '0:45', 2.6, 1.1, 3.8, '#79c6ff');
    }, 1.1), 19.5, 35, 29.5));
    for (const x of [-25, 25]) g.add(at(cy(2, 2.4, 3, C.black), x, -44, 24));
    return { o: g, dir: [0.5, 0.26, 1], fill: 0.93 };
  },

  'akilli-telefon': () => {
    const a = at(phone(homeScreen), 1.6, 7.5, 1.6, -0.16, -0.32, 0.04);
    const b = at(phone(homeScreen, { back: true }), -5.4, 7.5, -3.2, 0.1, PI - 0.36, 0.02);
    return { o: G(a, b), dir: [0.08, 0.2, 1], fill: 0.92 };
  },

  kulaklik: () => {
    const body = P(0x2c3050, 0.34, 0.1, { clearcoat: 0.6 });
    const g = G(tor(8.1, 0.75, body, PI), at(tor(7.6, 0.72, P(0x4a4f68, 0.8), PI * 0.62), 0, 0, 0, 0, 0, PI * 0.19));
    g.children[0].scale.z = 2.1;
    g.children[1].scale.z = 2.3;
    for (const s of [-1, 1]) {
      const c = G(at(cx(4.1, 2.2, body), s * 1.3, 0, 0), at(cx(3.4, 0.4, P(0xc9a36a, 0.25, 0.95)), s * 2.5, 0, 0), at(cx(3.0, 0.4, body), s * 2.62, 0, 0), (() => {
        const t = at(tor(2.9, 1.25, P(0x1b1d26, 0.85)), -s * 0.7, 0, 0, 0, H);
        t.scale.z = 1.05;
        return t;
      })(), at(cx(2.2, 0.3, P(0x101218, 0.95)), -s * 0.2, 0, 0));
      c.scale.y = 1.12;
      c.position.set(s * 7.3, -4.4, 0);
      c.rotation.z = s * 0.08;
      g.add(c, at(rb(0.55, 4.6, 1.7, 0.25, C.brushed), s * 8.15, -1.2, 0));
    }
    g.add(at(sp(0.18, lit(0x4da3ff, 2.4)), 9.5, -7.6, 1.5));
    return { o: g, dir: [0.62, 0.22, 1], fill: 0.92 };
  },

  'dijital-termometre': () => {
    const s = blob([[-7.4, 0], [-7, 1.25], [-4, 1.45], [0, 1.2], [3.4, 0.6], [6.4, 0.42], [6.5, 0], [6.4, -0.42], [3.4, -0.6], [0, -1.2], [-4, -1.45], [-7, -1.25]]);
    const g = G(ex(s, 1.3, C.white, 0.42), at(cx(0.34, 1.9, C.steel), 7.1, 0, 0), at(sp(0.34, C.steel), 8.05, 0, 0), at(rb(4.9, 1.7, 0.3, 0.3, P(0x4c7df0, 0.4)), -3, 0, 0.58));
    g.add(at(lcdScr(4.1, 1.25, (x) => seg7(x, '36.6', 0.55, 0.2, 0.86, '#15241a')), -2.85, 0, 0.745), at(cz(0.42, 0.35, P(0x4c7df0, 0.4)), -6.35, 0, 0.62), at(txt('°C', 0.8, 0.6, { color: '#33415f' }), 0.15, 0, 0.66));
    const w = G(at(g, 0, 0.9, 0, -1.02, 0, 0));
    w.rotation.y = 0.42;
    return { o: w, dir: [0, 0.85, 1], fill: 0.92 };
  },

  'duman-dedektoru': () => {
    const d = G(la([[0, 0], [5.6, 0], [6, 0.35], [6, 1.1], [5.5, 1.5]], C.white), at(cy(4.9, 5.4, 0.9, P(0x3a3d46, 0.7)), 0, 1.9, 0), at(la([[5.4, 0], [5.2, 0.7], [4.2, 1.3], [2.4, 1.6], [0, 1.65]], C.white, true), 0, 2.2, 0));
    for (let i = 0; i < 26; i++) d.add(at(bx(0.28, 0.85, 0.5, C.white), Math.sin((i / 26) * 2 * PI) * 5.2, 1.88, Math.cos((i / 26) * 2 * PI) * 5.2, 0, (i / 26) * 2 * PI));
    d.add(at(cy(1.25, 1.3, 0.3, C.soft), 0, 3.95, 0), at(ledDot(0xff1414, 0.3, 1.2), 2.7, 3.72, 0.4), at(cy(0.5, 0.5, 0.1, P(0x5b606c, 0.7)), -2.6, 3.72, 0.4));
    d.rotation.x = 0.95;
    d.position.set(0, 5, 0);
    const s = [[-7.4, 2.4, 3.4], [-8.4, 4.8, 4.2], [-7.2, 7.4, 4.8], [-8.8, 9.6, 4.2], [-7.4, 11.6, 3.4]].map(([x, y, r]) => at(puff(r, '#98a2bb', 0.75), x, y, -2));
    return { o: G(d, s), dir: [0.22, 0.2, 1], fill: 0.88, ground: false };
  },

  'hareket-lambasi': () => {
    const back = at(rb(17, 20, 1.2, 0.8, P(0x39404f, 0.6)), 0, 0, -1);
    const head = G(rb(13, 8.4, 4.4, 1.2, C.dark), at(rb(11.4, 6.8, 0.6, 0.5, C.brushed), 0, 0, 2.1), at(rb(10.6, 6, 0.4, 0.4, lit(0xffe9bd, 1.25)), 0, 0, 2.35));
    const lamp = G(back, at(head, 0, 4.4, 2.8, 0.2), at(puff(15, '#ffdf9a', 0.4), 0, 4.2, 6));
    lamp.add(at(rb(3.2, 3.4, 3, 0.7, C.dark), 0, -3.4, 0.8), at(sp(2.15, P(0xf6f6f2, 0.35, 0, { clearcoat: 0.3 })), 0, -5.3, 2.4));
    for (let i = -2; i <= 2; i++) lamp.add(at(tor(2.17 * Math.cos(i * 0.36), 0.035, P(0xc9cbd0, 0.5)), 0, -5.3 + 2.17 * Math.sin(i * 0.36), 2.4, H));
    const arc = (r, o) => {
      const t = at(tor(r, 0.13, P(0x7c8cff, 0.4, 0, { transparent: true, opacity: o, emissive: 0x7c8cff, emissiveIntensity: 0.7 }), PI * 0.6), 0, -5.3, 2.4, H * 1.15, 0, -PI * 0.3 - H + PI);
      t.rotation.set(-H * 0.8, 0, -PI * 0.8);
      return t;
    };
    lamp.add(arc(4.2, 0.9), arc(6, 0.65), arc(7.8, 0.4));
    return { o: lamp, dir: [0.55, 0.12, 1], fill: 0.9, ground: false };
  },

  'kapi-zili': () => {
    const p = G(rb(6, 15.5, 2, 0.9, P(0x31363f, 0.35, 0.5, { clearcoat: 0.6 })), at(rb(5.4, 14.9, 0.3, 0.8, C.screen), 0, 0, 0.98), at(cz(1.35, 0.5, C.brushed), 0, 4.6, 1.1), at(cz(1.05, 0.56, P(0x101a30, 0.04, 0.3, { clearcoat: 1 })), 0, 4.6, 1.12));
    p.add(at(tor(1.75, 0.2, lit(0x5fb4ff, 2)), 0, -3.6, 1.16), at(cz(1.5, 0.4, C.white), 0, -3.6, 1.12), at(txt('🔔', 1.7, 1.7, { color: '#26304a', font: 'Noto Emoji, DejaVu Sans' }), 0, -3.6, 1.34));
    for (let i = 0; i < 5; i++) p.add(at(rb(2.4, 0.13, 0.1, 0.05, P(0x59606e, 0.5)), 0, 0.9 - i * 0.36, 1.14));
    p.position.set(-4.6, 7.8, 0);
    p.rotation.y = 0.3;
    // gong: iki yarım küre zil ve tokmak
    const b = G(at(cy(4.9, 5.1, 0.8, C.wood), 0, 0.4, 0), at(dome(4.1, C.brass, 0.85), 0, 1.2, 0), at(cy(0.45, 0.45, 1.1, C.steel), 0, 5.1, 0), at(sp(0.6, C.steel), 0, 5.6, 0));
    b.position.set(5.2, 0, 2);
    return { o: G(p, b), dir: [0.12, 0.3, 1], fill: 0.9 };
  },

  'otomatik-kapi': () => {
    const f = C.brushed;
    const g = G(at(bx(26, 2.6, 2.6, P(0x3a404e, 0.4, 0.4)), 0, 21.5, 0), at(bx(1.2, 21, 1.8, f), -12.4, 10.2, 0), at(bx(1.2, 21, 1.8, f), 12.4, 10.2, 0), at(bx(26, 0.4, 4, P(0x5a606d, 0.6)), 0, -0.2, 0));
    const pane = (x, z, w) => G(at(bx(w, 19.4, 0.25, glass(0xaed0ee, 0.34)), x, 10, z), [[-w / 2, 0.45, 19.4, 10], [w / 2, 0.45, 19.4, 10]].map(([dx, ww, h, y]) => at(bx(ww, h, 0.6, f), x + dx, y, z)), at(bx(w, 0.7, 0.6, f), x, 0.5, z), at(bx(w, 0.5, 0.6, f), x, 19.6, z));
    g.add(pane(-9, 0.6, 6), pane(9, 0.6, 6), pane(-9.6, -0.6, 5), pane(9.6, -0.6, 5));
    g.add(at(rb(3.4, 1.4, 1.6, 0.4, C.black), 0, 21.4, 2), at(ledDot(0x35e07a, 0.25, 3), 0.9, 21.5, 2.85));
    // algılama konisi
    const cone = new THREE.Mesh(new THREE.ConeGeometry(6, 19, 48, 1, true), P(0x7c8cff, 0.6, 0, { transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false, emissive: 0x5b6cff, emissiveIntensity: 0.5 }));
    cone.userData.noShadow = true;
    g.add(at(cone, 0, 11.4, 5.2, -0.2));
    // yaklaşan kişi (işaret figürü)
    const fig = P(0xf3a13b, 0.5, 0, { clearcoat: 0.4 });
    g.add(at(sp(1.35, fig), 0, 12, 7), at(rb(3.8, 5.6, 2, 0.95, fig), 0, 7.6, 7), at(rb(1.5, 5.4, 1.6, 0.7, fig), -0.95, 2.7, 7.3), at(rb(1.5, 5.4, 1.6, 0.7, fig), 0.95, 2.7, 6.6));
    return { o: g, dir: [0.5, 0.3, 1], fill: 0.9 };
  },

  'bahce-lambasi': () => {
    const st = P(0x3d4250, 0.32, 0.7);
    const g = G(at(cy(0.45, 0.45, 9, st), 0, 4.5, 0), at(cy(0.45, 0.05, 3, st), 0, -1, 0), at(cy(2.2, 1.2, 0.9, st), 0, 9.2, 0), at(cy(3.1, 2.6, 5.4, glass(0xffe2ac, 0.42)), 0, 12.2, 0), at(cy(0.9, 0.9, 2.6, lit(0xffc56b, 2.4)), 0, 11.6, 0));
    for (let i = 0; i < 6; i++) g.add(rod([Math.sin((i * PI) / 3) * 2.65, 9.5, Math.cos((i * PI) / 3) * 2.65], [Math.sin((i * PI) / 3) * 3.15, 14.9, Math.cos((i * PI) / 3) * 3.15], 0.14, st));
    const top = G(at(la([[0, 0], [4.7, 0], [4.8, 0.4], [3.6, 1.1], [0, 1.2]], st), 0, 0, 0));
    const pn = solarPanel(4.6, 4.6, 3, 3);
    pn.rotation.x = -H;
    pn.position.y = 1.3;
    top.add(pn);
    top.position.y = 15;
    g.add(top, at(cy(9, 9.4, 0.7, P(0x4f8a4a, 0.95)), 0, 0.05, 0));
    for (let i = 0; i < 90; i++) {
      const a = i * 2.4;
      const r = 1 + ((i * 37) % 80) / 10.5;
      g.add(rod([Math.cos(a) * r, 0.3, Math.sin(a) * r], [Math.cos(a) * r + Math.sin(i) * 0.4, 1.2 + (i % 5) * 0.28, Math.sin(a) * r + Math.cos(i) * 0.4], 0.1, P(i % 3 ? 0x5fa352 : 0x7dbb61, 0.9), 0.02));
    }
    return { o: g, dir: [0.4, 0.5, 1], fill: 0.93 };
  },

  scooter: () => {
    const fr = P(0x2f3442, 0.34, 0.5, { clearcoat: 0.5 });
    const g = G(at(rb(52, 3.4, 15, 1.4, fr), 0, 12, 0), at(rb(46, 0.5, 13, 0.2, C.rubber), 0, 13.8, 0));
    for (const x of [-36, 40]) {
      const w = G(tor(8.4, 2.1, C.rubber), cz(6.6, 2.6, fr), cz(2, 4.4, C.brushed));
      g.add(at(w, x, 10.4, 0));
    }
    g.add(rod([24, 13, 0], [36, 27, 0], 2.4, fr), rod([40, 13, 3.4], [37.4, 27, 2.2], 1.1, fr), rod([40, 13, -3.4], [37.4, 27, -2.2], 1.1, fr), rod([37.8, 25, 0], [28, 96, 0], 1.9, fr), at(cz(1.3, 46, fr), 27.6, 97, 0));
    for (const z of [-19, 19]) g.add(at(cz(1.75, 11, C.rubber), 27.6, 97, z), rod([30, 95, z * 0.7], [32.5, 94, z * 1.1], 0.5, C.steel));
    g.add(at(rb(5, 2.4, 8, 0.8, C.black), 27, 99, 0), at(sp(2, lit(0xfff3d0, 2)), 32.6, 88, 0), at(rb(4, 5, 5, 1, fr), 30.4, 88, 0), tube([[-27, 14, 0], [-36, 22.5, 0], [-46, 18, 0]], 1.5, fr), at(rb(1.4, 3, 6, 0.5, lit(0xff2b2b, 1.6)), -46.4, 17.4, 0), at(txt('⚡', 9, 9, { color: '#ffc93c', font: 'DejaVu Sans' }), -8, 12, 7.6), rod([-14, 11, 6], [-20, 1, 12], 0.7, C.steel));
    return { o: g, dir: [0.55, 0.32, 1], fill: 0.93 };
  },

  'su-isiticisi': () => {
    const st = P(0xd9dde3, 0.2, 0.95);
    const g = G(at(la([[0, 0], [8.4, 0], [8.8, 0.5], [8.6, 1.4], [0, 1.6]], C.black), 0, 0, 0), at(la([[7.6, 0], [7.9, 1.5], [7.5, 9], [6.2, 16.5], [5.6, 17.6]], st, true), 0, 1.8, 0), at(la([[5.8, 0], [5.4, 0.8], [3, 1.5], [0, 1.6]], C.black, true), 0, 19.2, 0), at(cy(0.7, 0.9, 1.4, C.black), 0, 21.2, 0), at(sp(1, C.black, 0.7), 0, 22, 0));
    g.add(at(ex([[0, -3], [0, 1.6], [-4.6, 2.2], [-4.4, 1.2]], 3, st, 0.4), -5.6, 16.6, 0));
    g.add(tube([[5.6, 18.8, 0], [10.6, 19.2, 0], [12.4, 15.5, 0], [11.8, 8.5, 0], [7.9, 5.2, 0]], 1.05, C.black));
    g.add(at(rb(2.4, 0.7, 1.4, 0.3, lit(0x4da3ff, 1.7)), 9.3, 3.4, 0), at(rb(1.3, 8.6, 0.5, 0.24, lit(0x79b7ff, 0.35, 0x9fcaff)), 0, 10.2, 7.55, -0.1));
    for (let i = 0; i < 4; i++) g.add(at(bx(0.7, 0.14, 0.05, C.dark), 0.2, 7.6 + i * 1.7, 8.06 - i * 0.17));
    for (const [x, y, r] of [[-11.4, 20.6, 3.2], [-12.6, 23.2, 4], [-11.8, 26, 4.4]]) g.add(at(puff(r, '#a9b4cc', 0.75), x, y, 0));
    return { o: g, dir: [0.28, 0.3, 1], fill: 0.93 };
  },

  'ekmek-kizartma': () => {
    const st = P(0xd5d9e0, 0.24, 0.9);
    const g = G(at(rb(28, 17, 16, 5, st), 0, 9.6, 0), at(rb(29, 2.4, 17, 1.1, C.black), 0, 1.6, 0), at(rb(19.5, 0.5, 3.2, 0.24, C.black), 0, 18, -2.9), at(rb(19.5, 0.5, 3.2, 0.24, C.black), 0, 18, 2.9));
    const br = blob([[-6, -5], [-6.2, 2], [-7, 4.2], [-5.4, 6.6], [0, 7.2], [5.4, 6.6], [7, 4.2], [6.2, 2], [6, -5], [0, -5.2]]);
    for (const z of [-2.9, 2.9]) g.add(at(ex(br, 1.9, P(0xb8752f, 0.85), 0.35), 0, 19.6, z), at(ex(blob([[-5.2, -4.4], [-5.4, 1.8], [-6, 4], [-4.8, 5.8], [0, 6.3], [4.8, 5.8], [6, 4], [5.4, 1.8], [5.2, -4.4], [0, -4.5]]), 1.96, P(0xe5b871, 0.95), 0.1), 0, 19.6, z));
    g.add(at(bx(0.5, 9, 1.4, C.black), 14, 10.4, 0), at(rb(2.6, 1.6, 4.6, 0.6, C.black), 15.2, 13.4, 0), at(cz(1.9, 1.4, C.black), 8.4, 5.6, 8.2), at(bx(0.3, 1.4, 0.2, C.white), 8.4, 6.5, 9), at(rb(2, 1.1, 0.5, 0.3, lit(0xff7a2b, 1.4)), 3.6, 5.6, 8.1));
    return { o: g, dir: [0.5, 0.36, 1], fill: 0.92 };
  },

  'induksiyon-ocak': () => {
    const g = G(at(rb(60, 1.6, 52, 0.7, C.screen), 0, 0.8, 0));
    const top = scr(58, 50, (x, w, h) => {
      x.fillStyle = '#0a0d15';
      x.fillRect(0, 0, w, h);
      const z = (X, Y, r, on) => {
        x.strokeStyle = on ? '#ff5a3c' : '#8a93a8';
        x.lineWidth = on ? 0.6 : 0.28;
        x.beginPath();
        x.arc(X, Y, r, 0, 7);
        x.stroke();
        x.lineWidth = 0.2;
        for (let i = 0; i < 4; i++) {
          x.beginPath();
          x.moveTo(X + Math.cos(i * H) * (r - 1.4), Y + Math.sin(i * H) * (r - 1.4));
          x.lineTo(X + Math.cos(i * H) * (r + 1.4), Y + Math.sin(i * H) * (r + 1.4));
          x.stroke();
        }
      };
      z(15.5, 14, 9.5, true);
      z(43, 13.5, 7.2);
      z(15, 34.5, 7.2, false);
      z(42.5, 33, 9);
      seg7(x, '7', 23, 44.6, 3, '#ff5a3c');
      x.fillStyle = '#8a93a8';
      for (let i = 0; i < 9; i++) {
        x.beginPath();
        x.arc(27.6 + i * 1.7, 46.2, i < 6 ? 0.5 : 0.3, 0, 7);
        x.fill();
      }
    }, 1.1);
    top.rotation.x = -H;
    g.add(at(top, 0, 1.63, 0));
    const pot = G(at(la([[0, 0], [9, 0], [9.4, 0.5], [9.5, 9.4], [9.9, 9.8]], P(0xcfd4db, 0.22, 0.95)), 0, 0, 0), at(la([[9.8, 0], [8.6, 1.3], [3, 2.5], [0, 2.6]], glass(0xcfe0ef, 0.45), true), 0, 9.8, 0), at(cy(1.2, 0.7, 1.4, C.black), 0, 13, 0), at(tor(9.8, 0.3, P(0xcfd4db, 0.22, 0.95)), 0, 9.8, 0, H));
    for (const s of [-1, 1]) pot.add(tube([[s * 9.3, 8.2, -2.6], [s * 12.4, 8.5, -2.2], [s * 12.4, 8.5, 2.2], [s * 9.3, 8.2, 2.6]], 0.6, C.black, 50));
    pot.position.set(-13.5, 1.7, -11);
    g.add(pot);
    return { o: g, dir: [0.25, 0.72, 1], fill: 0.93 };
  },

  klima: () => {
    const g = G(at(ex(blob([[-8, 13], [6, 13.4], [10, 10], [11, 4], [8.8, -2.5], [2, -6], [-8, -6]]), 82, C.white, 0.8), 0, 0, 0, 0, H));
    g.children[0].rotation.y = -H;
    g.children[0].scale.x = -1;
    const w = G(at(rb(82, 26, 17, 4.6, C.white), 0, 0, 0), at(rb(74, 5, 9, 1.4, C.black), 0, -9.6, 5.4), at(rb(75, 0.7, 7, 0.3, C.white), 0, -11.8, 10.2, 0.7), at(bx(74, 0.25, 0.3, P(0xb9bdc6, 0.5)), 0, -5.4, 8.4));
    w.add(at(scr(12, 5, (x) => {
      x.clearRect(0, 0, 12, 5);
      x.fillStyle = '#f3f3f0';
      x.fillRect(0, 0, 12, 5);
      seg7(x, '24', 1.6, 0.7, 3.6, '#2d7fe0');
      x.fillStyle = '#2d7fe0';
      x.font = '700 2.4px Arial';
      x.fillText('°C', 6.8, 2.8);
    }, 0.8), 28, 1.6, 8.62));
    const air = P(0x7cc4ff, 0.5, 0, { transparent: true, opacity: 0.55, emissive: 0x4aa8ff, emissiveIntensity: 0.6 });
    for (let i = -2; i <= 2; i++) {
      const t = tube([[i * 14, -13, 11], [i * 14 + 1.4, -17, 15], [i * 14 - 1.4, -21.5, 18], [i * 14 + 0.6, -26, 20]], 0.55, air, 40);
      t.userData.noShadow = true;
      w.add(t);
    }
    return { o: w, dir: [0.42, 0.06, 1], fill: 0.93, ground: false };
  },

  'bluetooth-hoparlor': () => {
    const mesh = P(0xffffff, 0.95, 0, {});
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#2f7f86';
    x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      x.fillStyle = (i + j) % 2 ? '#49a9ae' : '#1f5b62';
      x.fillRect(i * 8 + 1, j * 8 + 1, 6, 6);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(16, 12);
    t.colorSpace = THREE.SRGBColorSpace;
    mesh.map = t;
    const g = G(at(cx(4.2, 15, mesh), 0, 0, 0));
    for (const s of [-1, 1]) g.add(at(cx(4.35, 1.1, C.black), s * 7.9, 0, 0), at(cx(3.5, 0.3, P(0x3a3f4c, 0.6)), s * 8.5, 0, 0), at(cx(2.4, 0.5, C.brushed), s * 8.55, 0, 0), at(cx(1.1, 0.5, C.black), s * 8.7, 0, 0));
    g.add(at(rb(9, 0.5, 2.2, 0.24, C.black), 0, 4.15, 0.6), ['–', '○', '+'].map((k, i) => at(txt(k, 1.4, 1.4, { color: '#e7ecf6' }), -2.6 + i * 2.6, 4.43, 0.6, -H)), at(rb(7, 0.6, 3, 0.25, C.rubber), 0, -4.1, 0));
    g.add(at(txt('ᛒ', 2.6, 2.6, { color: '#ffffff', font: 'DejaVu Sans, Noto Sans Runic', weight: 700 }), 0, 0, 4.25));
    g.position.y = 4.4;
    const w = G(g);
    w.rotation.y = -0.5;
    return { o: w, dir: [0.05, 0.42, 1], fill: 0.88 };
  },

  powerbank: () => {
    const g = G(at(rb(7.4, 15, 2.5, 0.9, P(0x343a4c, 0.36, 0.55, { clearcoat: 0.5 })), 0, 7.5, 0), at(txt('20 000 mAh', 5.6, 0.9, { color: '#b9c4e6' }), 0, 2.2, 1.27));
    for (let i = 0; i < 4; i++) g.add(at(sp(0.2, lit(i < 3 ? 0x5fd0ff : 0x303848, i < 3 ? 2.4 : 0.1)), -1.05 + i * 0.7, 12.6, 1.27));
    g.add(at(rb(1.7, 0.7, 0.5, 0.3, P(0x59607a, 0.5)), 0, 11.4, 1.2));
    const usbA = (x) => G(at(rb(1.5, 0.3, 0.72, 0.1, C.steel), x, 15, 0), at(bx(1.25, 0.34, 0.5, C.black), x, 15.02, 0), at(bx(1.1, 0.36, 0.18, P(0x3a7be0, 0.5)), x, 15.03, -0.1));
    g.add(usbA(-2), at(rb(0.98, 0.3, 0.42, 0.18, C.steel), 0.5, 15, 0), at(bx(0.7, 0.34, 0.22, C.black), 0.5, 15.02, 0));
    const ph = phone((x, w, h) => {
      bg(x, w, h, '#0c1330', '#101b48');
      x.strokeStyle = '#4dd07a';
      x.lineWidth = 0.4;
      x.beginPath();
      x.arc(w / 2, h * 0.45, 2.1, -H, PI * 1.05);
      x.stroke();
      x.fillStyle = '#fff';
      x.font = '700 1.35px Arial';
      x.textAlign = 'center';
      x.fillText('78 %', w / 2, h * 0.45 + 0.5);
      x.fillStyle = '#4dd07a';
      x.font = '1.5px DejaVu Sans';
      x.fillText('⚡', w / 2, h * 0.72);
    }, { w: 6.8, h: 13.8 });
    const w = G(at(g, -5.2, 0, -0.6, 0, 0.35), at(ph, 5.4, 6.95, 0.6, -0.12, -0.28));
    w.add(tube([[-5, 15.2, -0.6], [-5, 18.4, -0.4], [0.2, 18, 1.8], [1.1, 9, 3.4], [2.5, 0.35, 3.4], [5.4, 0.2, 2.6]], 0.2, C.white, 140), at(rb(1.1, 1.7, 0.6, 0.25, C.white), -5, 15.9, -0.6, 0, 0.35));
    return { o: w, dir: [0.05, 0.3, 1], fill: 0.93 };
  },

  'oyun-kumandasi': () => {
    const s = blob([[-3, 3.6], [-5.8, 3.5], [-7.6, 1.2], [-8.6, -3.4], [-7.4, -5.2], [-5.6, -4.4], [-3.7, -1.9], [0, -1.7], [3.7, -1.9], [5.6, -4.4], [7.4, -5.2], [8.6, -3.4], [7.6, 1.2], [5.8, 3.5], [3, 3.6]]);
    const g = G(ex(s, 3.4, P(0xeceef4, 0.36, 0, { clearcoat: 0.4 }), 1.1));
    const f = 1.7;
    const stick = (x, y) => G(at(cz(1.35, 0.3, C.dark), x, y, f), at(cz(0.6, 0.9, C.black), x, y, f + 0.4), at(cz(1.05, 0.4, C.black, 48, 0.92), x, y, f + 0.95), at(tor(0.75, 0.1, C.rubber), x, y, f + 1.14));
    g.add(stick(-2.5, -0.3), stick(2.5, -0.3), at(rb(0.85, 2.5, 0.6, 0.2, C.dark), -5.2, 1.7, f), at(rb(2.5, 0.85, 0.6, 0.2, C.dark), -5.2, 1.7, f));
    [[0, 0.95, 0xf2be1d], [0.95, 0, 0xe0453b], [0, -0.95, 0x3fb768], [-0.95, 0, 0x3f79ef]].forEach(([x, y, c]) => g.add(at(cz(0.5, 0.5, P(c, 0.3, 0, { clearcoat: 0.8 })), 5.2 + x, 1.7 + y, f)));
    g.add(at(rb(2.6, 1.5, 0.3, 0.3, C.black), 0, 2, f), at(sp(0.42, lit(0x7c8cff, 2)), 0, 0.3, f - 0.1), at(rb(0.5, 0.24, 0.2, 0.1, C.dark), -1.9, 2.5, f), at(rb(0.5, 0.24, 0.2, 0.1, C.dark), 1.9, 2.5, f));
    for (const x of [-5, 5]) g.add(at(rb(3.6, 0.9, 1.4, 0.4, C.dark), x, 3.55, -0.2, 0, 0, x > 0 ? -0.1 : 0.1));
    g.rotation.x = -0.85;
    g.position.y = 4;
    return { o: g, dir: [0.18, 0.35, 1], fill: 0.93 };
  },

  'akilli-saat': () => {
    const strap = P(0x2c3a66, 0.7);
    const g = G(rb(4.6, 5.4, 1.2, 1.1, P(0x2b2f3a, 0.25, 0.85)), at(rb(4.3, 5.1, 0.5, 1, C.screen), 0, 0, 0.45), at(cx(0.32, 0.4, C.brushed), 2.42, 0.9, 0));
    g.add(at(scr(3.7, 4.5, (x, w, h) => {
      x.fillStyle = '#05070d';
      x.fillRect(0, 0, w, h);
      const ring = (r, c, k) => {
        x.strokeStyle = c;
        x.lineWidth = 0.27;
        x.lineCap = 'round';
        x.globalAlpha = 0.25;
        x.beginPath();
        x.arc(w / 2, 1.75, r, 0, 7);
        x.stroke();
        x.globalAlpha = 1;
        x.beginPath();
        x.arc(w / 2, 1.75, r, -H, -H + 2 * PI * k);
        x.stroke();
      };
      ring(1.4, '#ff4d6d', 0.78);
      ring(1.05, '#5ee06d', 0.6);
      ring(0.7, '#45c8ff', 0.45);
      x.fillStyle = '#fff';
      x.font = '700 0.72px Arial';
      x.textAlign = 'center';
      x.fillText('10:09', w / 2, 3.95);
      x.fillStyle = '#ff4d6d';
      x.font = '600 0.42px Arial';
      x.fillText('♥ 72', w / 2, 4.42);
    }, 1.15), 0, 0, 0.72));
    const sh = (s) => {
      const pts = [[0, s * 2.7, -0.1], [0, s * 4, -0.9], [0, s * 4.7, -3], [0, s * 3.9, -5.6], [0, s * 1.6, -7.2], [0, 0, -7.5]];
      const t = tube(pts, 0.33, strap, 60);
      t.scale.x = 5.4;
      return t;
    };
    g.add(sh(1), sh(-1));
    g.rotation.x = -0.35;
    const w = G(g);
    w.rotation.y = -0.55;
    return { o: w, dir: [0.12, 0.34, 1], fill: 0.93 };
  },

  'hirsiz-alarmi': () => {
    const siren = G(at(rb(11, 13, 4.6, 1.4, C.white), 0, 0, 0), at(rb(8, 3, 1.4, 0.7, lit(0xff1d1d, 0.75, 0xd81e1e)), 0, 3.9, 2.5));
    for (let i = 0; i < 6; i++) siren.add(at(rb(6.6, 0.42, 0.3, 0.14, P(0x5e6470, 0.6)), 0, 0.6 - i * 0.95, 2.3));
    for (const r of [7.6, 9.6]) for (const s of [0, 1]) {
      const a = at(tor(r, 0.2, P(0xff5a50, 0.5, 0, { transparent: true, opacity: 1 - (r - 6) * 0.17, emissive: 0xff3b30, emissiveIntensity: 0.8 }), PI * 0.32), 0, 3, 1.5, 0, 0, s ? PI - PI * 0.16 : -PI * 0.16);
      a.userData.noShadow = true;
      siren.add(a);
    }
    siren.position.set(-6.5, 8.5, 0);
    // pencere kenarı + manyetik kontak
    const win = G(at(bx(1.8, 19, 2.2, C.white), 8.2, 9, -0.6), at(bx(8, 1.8, 1.6, C.white), 14.4, 17.6, 0.2, 0, -0.5), at(bx(1.8, 19, 1.6, C.white), 10.6, 9, 0.2), at(bx(8.4, 16.4, 0.3, glass(0x9fd0f5, 0.32)), 15.4, 9, 0.2), at(bx(1.8, 19, 1.6, C.white), 20, 9, 0.2), at(bx(11, 1.8, 1.6, C.white), 15.3, 0.4, 0.2));
    win.remove(win.children[1]);
    win.add(at(bx(11, 1.8, 1.6, C.white), 15.3, 17.7, 0.2));
    win.add(at(rb(1.5, 5.4, 1.2, 0.35, C.soft), 8.1, 10, 1.1), at(rb(1.3, 3.6, 1.1, 0.35, C.soft), 10.5, 10, 1.5), at(ledDot(0xff1414, 0.24, 1.2), 8.1, 11.6, 1.75));
    return { o: G(siren, win), dir: [0.12, 0.2, 1], fill: 0.92 };
  },

  'park-sensoru': () => {
    const paint = P(0x3b6fe0, 0.25, 0.3, { clearcoat: 1, clearcoatRoughness: 0.08 });
    const body = blob([[-21, 5.5], [-21.5, 10], [-19, 11.6], [-13, 12.3], [-7, 17.8], [6, 18.2], [13, 13], [20, 11.2], [22, 8.4], [21.5, 5.2], [10, 4.4], [-10, 4.4]]);
    const g = G(ex(body, 17, paint, 1.8), at(ex([[-12, 12.6], [-6.6, 17], [-0.6, 17.2], [-0.6, 12.6]], 17.15, C.screen, 0.05), 0, 0, 0), at(ex([[0.6, 12.6], [0.6, 17.2], [5.6, 17.1], [11, 12.6]], 17.15, C.screen, 0.05), 0, 0, 0));
    g.add(at(bx(9.4, 0.2, 13.5, C.screen), -10.2, 15.05, 0, 0, 0, 0.745));
    for (const x of [-13, 13]) for (const z of [-7.6, 7.6]) g.add(at(G(tor(2.9, 1.05, C.rubber), cz(2.3, 1.9, C.brushed), cz(0.8, 2.3, C.dark)), x, 4, z));
    for (const z of [-6, 6]) g.add(at(rb(1.4, 1.7, 3.6, 0.5, lit(0xff3b30, 1.3)), -20.8, 9.8, z));
    g.add(at(rb(1, 2.2, 5.6, 0.2, C.white), -21.4, 7.8, 0));
    for (const z of [-6.4, -2.2, 2.2, 6.4]) g.add(at(cx(0.55, 0.4, C.black), -21.3, 5.9, z));
    [0x4ddc7a, 0xffc53d, 0xff4d42].reverse().forEach((c, i) => {
      const a = at(tor(5.5 + i * 3.4, 0.42, P(c, 0.5, 0, { emissive: c, emissiveIntensity: 0.9, transparent: true, opacity: 0.92 }), PI * 0.62), -20.5, 5.4, 0);
      a.rotation.set(H, 0, 0);
      a.rotation.z = PI - PI * 0.31;
      a.userData.noShadow = true;
      g.add(a);
    });
    return { o: g, dir: [-0.62, 0.55, 1], fill: 0.93 };
  },

  'su-baskin-alarmi': () => {
    const water = P(0x3f9be8, 0.04, 0, { transparent: true, opacity: 0.6, clearcoat: 1 });
    const pud = ex(blob([[-10, 1], [-7, 5], [-1, 5.8], [5, 5], [10, 3.4], [11, -0.6], [7, -4.6], [0, -5.4], [-6, -4.8], [-10.4, -2.6]]), 0.5, water, 0.2);
    const g = G(at(pud, 0, 0.2, 0, -H), at(la([[0, 0], [4, 0], [4.4, 0.4], [4.4, 1.7], [3.9, 2.3], [0, 2.5]], C.white), 0, 0.7, 0), at(tor(2.6, 0.16, lit(0xff4d42, 1.8)), 0, 3.12, 0, H), at(ex(blob([[0, 1.5], [0.75, 0.1], [0.55, -0.75], [0, -0.95], [-0.55, -0.75], [-0.75, 0.1]]), 0.1, lit(0x3f9be8, 0.9), 0.03), 0, 3.24, 0.1, -H));
    for (const a of [0.7, 2.4, 3.9, 5.5]) g.add(at(cy(0.3, 0.3, 0.8, C.brass), Math.cos(a) * 3.2, 0.5, Math.sin(a) * 3.2));
    const drop = (x, y, z, r) => at(la([[0, -1], [0.72, -0.66], [0.92, 0], [0.6, 0.75], [0.16, 1.6], [0, 2]], P(0x5fb4f5, 0.03, 0, { transparent: true, opacity: 0.8, clearcoat: 1 }), true), x, y, z);
    for (const [x, y, z, s] of [[-7, 5.2, -1, 0.85], [6.6, 7, -1.6, 1], [7.8, 3.4, 1, 0.65]]) {
      const d = drop(x, y, z);
      d.scale.setScalar(s);
      g.add(d);
    }
    return { o: g, dir: [0.15, 0.62, 1], fill: 0.9 };
  },

  'co-dedektoru': () => {
    const g = G(at(rb(13, 9, 3.4, 1.5, C.white), 0, 4.5, 0), at(rb(6.4, 3.6, 0.3, 0.4, C.screen), -2.1, 5.8, 1.66), at(cz(1.15, 0.5, P(0x4c7df0, 0.4)), 4, 5.8, 1.75));
    g.add(at(lcdScr(5.6, 2.7, (x) => {
      seg7(x, '35', 0.6, 0.5, 1.7, '#1a2517');
      x.fillStyle = '#1a2517';
      x.font = '700 0.8px Arial';
      x.fillText('ppm', 3.45, 1.9);
      x.font = '700 0.6px Arial';
      x.fillText('CO', 3.45, 1.05);
    }, ['#ffd7a0', '#ffb45e']), -2.1, 5.8, 1.83));
    [[0x46e07c, 0.2], [0xffc53d, 0.2], [0xff1a10, 1.2]].forEach(([c, k], i) => g.add(at(sp(0.26, lit(c, k)), -4.6 + i * 1.2, 2.5, 1.7)));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) g.add(at(cz(0.15, 0.1, C.dark, 16), 1.2 + j * 0.72, 3.2 - i * 0.6, 1.68));
    return { o: g, dir: [0.42, 0.24, 1], fill: 0.84 };
  },

  'gunes-sarj-kontrolcusu': () => {
    const pn = at(solarPanel(18, 12, 6, 4), -4, 8.4, -5, -0.5, 0.25);
    const leg = [rod([-10, 0, -9], [-9, 8, -5.8], 0.35, C.brushed), rod([4, 0, -11], [2, 8, -7.6], 0.35, C.brushed)];
    const c = G(at(rb(12, 7.4, 2.8, 0.7, P(0x2c4a9a, 0.42, 0, { clearcoat: 0.4 })), 0, 3.7, 0), at(rb(12.2, 1.6, 2.9, 0.3, C.black), 0, 0.8, 0), at(lcdScr(4.6, 2.7, (x) => {
      seg7(x, '13.8', 0.4, 0.55, 1.5, '#13203f');
      x.fillStyle = '#13203f';
      x.font = '700 0.8px Arial';
      x.fillText('V', 3.75, 2.05);
    }, ['#bfe0ff', '#93c3f2']), -2.3, 5, 1.42));
    for (let i = 0; i < 3; i++) c.add(at(cz(0.42, 0.4, C.white), 2 + i * 1.4, 5.6, 1.45));
    c.add(at(ledDot(0x46e07c, 0.2, 3), 2, 4.2, 1.42), at(ledDot(0xffc53d, 0.2, 1), 3.4, 4.2, 1.42));
    for (let i = 0; i < 6; i++) c.add(at(cz(0.34, 0.2, C.brass), -4.4 + i * 1.76, 0.85, 1.48));
    c.position.set(4.6, 0, 4.4);
    c.rotation.y = -0.2;
    const wires = [[C.red, -4.4], [C.black, -2.64]].map(([m, x]) => tube([[4.7 + x, 0.3, 5.2 + x * 0.2 + 0.7], [3 + x, 0.2, 7.6], [-5 + x * 0.6, 0.2, 6.5], [-7.5 + x * 0.3, 0.25, 0], [-6, 3.2, -5.4]], 0.22, m, 100));
    return { o: G(pn, leg, c, wires), dir: [0.22, 0.42, 1], fill: 0.93 };
  },

  ups: () => {
    const g = G(at(rb(11, 26, 30, 1, C.black), 0, 13, 0), at(rb(10.4, 25, 0.8, 0.8, P(0x2f3340, 0.5)), 0, 13, 15), at(rb(7.4, 5, 0.4, 0.4, C.screen), 0, 20, 15.4));
    g.add(at(scr(6.6, 4.2, (x, w, h) => {
      bg(x, w, h, '#0a2a5e', '#0d3a80');
      x.fillStyle = '#cfe4ff';
      x.font = '700 1.3px Arial';
      x.fillText('230 V', 0.5, 1.7);
      for (let i = 0; i < 5; i++) {
        x.fillStyle = i < 4 ? '#5ee08a' : '#27518f';
        rr(x, 0.5 + i * 1.12, 2.5, 0.9, 1.1, 0.15);
        x.fill();
      }
    }, 1.2), 0, 20, 15.65), at(cz(1.5, 0.5, C.brushed), 0, 14, 15.5), at(tor(0.75, 0.13, lit(0x46e07c, 2.4)), 0, 14, 15.8));
    for (let i = 0; i < 7; i++) g.add(at(rb(7, 0.4, 0.3, 0.14, P(0x14161c, 0.7)), 0, 9.6 - i * 0.95, 15.4));
    for (let i = 0; i < 6; i++) g.add(at(bx(0.1, 0.6, 12, P(0x0f1116, 0.7)), 5.52, 9 + i * 1.6, -2));
    // korunan yük: küçük monitör
    const mon = G(at(rb(23, 14, 1.2, 0.5, C.black), 0, 13, 0), at(scr(21.8, 12.8, (x, w, h) => {
      bg(x, w, h, '#251f63', '#1377ad');
      x.fillStyle = 'rgba(255,255,255,.9)';
      rr(x, 3, 2.4, 10, 7, 0.4);
      x.fill();
      x.fillStyle = '#6a74e8';
      x.fillRect(3, 2.4, 10, 1.1);
      ['#ff9d5c', '#4dd07a', '#4da3ff', '#b27bff'].forEach((c, i) => {
        x.fillStyle = c;
        x.fillRect(4.2 + i * 2, 8.6 - i * 1.1, 1.2, i * 1.1 + 0.6);
      });
    }, 1), 0, 13, 0.62), at(rb(3, 7, 1, 0.3, C.dark), 0, 4, -0.8), at(rb(10, 0.7, 7, 0.3, C.dark), 0, 0.4, 0));
    mon.position.set(20.5, 0, 0);
    mon.rotation.y = -0.22;
    g.add(mon, tube([[18, 1.2, -1.4], [13, 0.4, -4], [8, 0.4, -10], [5, 2, -14.5]], 0.45, C.rubber));
    return { o: g, dir: [0.28, 0.26, 1], fill: 0.93 };
  },

  'trafik-lambasi': () => {
    const b = P(0x2b2f38, 0.45, 0.1, { clearcoat: 0.3 });
    const g = G(at(cy(0.9, 0.9, 27, C.brushed), 0, 13.5, 0), at(cy(3.6, 4, 1, P(0x6a707c, 0.8)), 0, 0.5, 0), at(rb(6.6, 17, 4.6, 1, b), 0, 24.5, 1.4));
    [[0xff1a10, 1.05], [0xffb020, 0.06], [0x2ee06b, 0.06]].forEach(([c, k], i) => {
      const y = 29.8 - i * 5.3;
      const m = at(sp(2, lit(c, k, k > 1 ? c : [0, 0x6b5120, 0x1d5a36][i])), 0, y, 3.4);
      m.scale.z = 0.4;
      const v = at(cz(2.45, 2.6, b, 48), 0, y, 4.8);
      v.geometry = new THREE.CylinderGeometry(2.45, 2.45, 2.8, 48, 1, true, -PI * 0.62 + H * 2, PI * 1.24).rotateX(H);
      v.material = P(0x2b2f38, 0.5, 0, { side: THREE.DoubleSide });
      g.add(m, v);
    });
    g.add(at(rb(4, 6.6, 2.6, 0.7, C.yellow), 0, 9.6, 1.3), at(cz(1.15, 0.6, C.brushed), 0, 8.8, 2.8), at(cz(0.85, 0.7, lit(0x4da3ff, 0.7)), 0, 8.8, 2.85), at(txt('BAS', 2.6, 1, { color: '#1b1e26', weight: 800 }), 0, 11.6, 2.62));
    // yaya sinyali
    const y = G(at(rb(5.6, 9.6, 3.2, 0.8, b), 0, 0, 0), at(sp(0.75, lit(0x2ee06b, 2)), 0.1, 2.9, 1.7), at(rb(1.5, 2.6, 0.4, 0.4, lit(0x2ee06b, 2)), 0, 0.9, 1.7), at(rb(0.6, 2.9, 0.4, 0.2, lit(0x2ee06b, 2)), -0.7, -1.7, 1.7, 0, 0, -0.32), at(rb(0.6, 2.9, 0.4, 0.2, lit(0x2ee06b, 2)), 0.7, -1.7, 1.7, 0, 0, 0.32), at(rb(0.45, 2.2, 0.4, 0.2, lit(0x2ee06b, 2)), -1.25, 0.9, 1.7, 0, 0, -0.4), at(rb(0.45, 2.2, 0.4, 0.2, lit(0x2ee06b, 2)), 1.25, 0.9, 1.7, 0, 0, 0.4));
    g.add(at(y, 7.8, 22, 1), at(cx(0.5, 4, C.brushed), 4.2, 22, 0.4));
    return { o: g, dir: [0.36, 0.14, 1], fill: 0.95 };
  },

  'akilli-sayac': () => {
    const g = G(at(rb(13, 17.5, 5, 1, P(0xe9ebee, 0.4)), 0, 9.6, 0), at(rb(11.6, 9.2, 0.8, 0.7, P(0x3b4150, 0.4)), 0, 12.6, 2.4), at(rb(12.4, 4, 5.4, 0.5, P(0xc4c9d2, 0.5)), 0, 2.4, 0.1));
    g.add(at(lcdScr(9.6, 3.3, (x) => {
      seg7(x, '04817.6', 0.4, 0.5, 1.75, '#17231a');
      x.fillStyle = '#17231a';
      x.font = '700 0.78px Arial';
      x.fillText('kWh', 7.75, 2.95);
      x.fillText('T1', 0.45, 3.05);
    }), 0, 14.2, 2.82));
    g.add(at(ledDot(0xff1a10, 0.26, 1.2), -3.9, 11, 2.82), at(txt('1000 imp/kWh', 4.2, 0.6, { color: '#cfd6e6' }), -0.9, 11, 2.82), at(cz(0.62, 0.4, C.soft), 3.6, 11, 2.86));
    g.add(at(pr(5, 1.7, (x) => {
      x.fillStyle = '#fff';
      x.fillRect(0, 0, 5, 1.7);
      x.fillStyle = '#111';
      for (let i = 0; i < 34; i++) if ((i * 7) % 5 < 3) x.fillRect(0.3 + i * 0.13, 0.2, i % 3 ? 0.06 : 0.09, 1.3);
    }), 0, 6.6, 2.53));
    for (const [x, m] of [[-4.2, P(0x7a4a26, 0.5)], [-1.4, P(0x2f6fdc, 0.5)], [1.4, P(0x2f6fdc, 0.5)], [4.2, P(0x7a4a26, 0.5)]]) g.add(at(cz(0.45, 0.2, C.steel), x, 2.7, 2.85), tube([[x, 0.6, 1], [x, -2, 1.2], [x * 0.9, -4.4, 1.4]], 0.48, m, 24));
    return { o: g, dir: [0.42, 0.18, 1], fill: 0.93, ground: false };
  },
};
