// Seviye 1 videolu anlatımları (SVG animasyon sahneleri). Her draw(t) yalnızca sahne içi zamana bağlıdır.
import { el, ease, fade, along, rng, C } from '../../ui/lesson-video.js';

// ---------------------------------------------------------------- ortak çizim parçaları

const title = (main, sub, icon = 'bolt') => ({
  d: 5.5,
  cap: `<b>${main}</b> ${sub}`,
  build(g, k) {
    k.t = el(g, 'text', { x: 640, y: 330, 'text-anchor': 'middle', fill: C.text, 'font-size': 60, 'font-weight': 700 }, main);
    k.s = el(g, 'text', { x: 640, y: 390, 'text-anchor': 'middle', fill: C.muted, 'font-size': 30 }, sub);
    k.l = el(g, 'rect', { x: 540, y: 420, width: 0, height: 5, rx: 2.5, fill: C.orange });
    k.i =
      icon === 'bolt'
        ? el(g, 'path', { d: 'M650 150 l-40 70 h34 l-22 62 l58 -84 h-36 l26 -48 z', fill: C.orange })
        : el(g, 'text', { x: 640, y: 250, 'text-anchor': 'middle', 'font-size': 90 }, icon);
  },
  draw(t, g, k) {
    const a = ease(fade(t, 0.2, 1.2));
    k.t.setAttribute('opacity', a);
    k.t.setAttribute('transform', `translate(0 ${(1 - a) * 20})`);
    k.s.setAttribute('opacity', ease(fade(t, 0.8, 1.8)));
    k.l.setAttribute('width', 200 * ease(fade(t, 1.2, 2.2)));
    k.i.setAttribute('opacity', ease(fade(t, 1.4, 2.2)) * (0.8 + 0.2 * Math.sin(t * 5)));
  },
});

/** Dikdörtgen döngü üzerinde akan yükler (u = hız·t) */
function flow(g, loop, n, { r = 6, color = C.blue } = {}) {
  return Array.from({ length: n }, () => el(g, 'circle', { r, fill: color }));
}
function placeFlow(dots, loop, u, opacity = 1) {
  dots.forEach((d, i) => {
    const p = along(loop, u + i / dots.length);
    d.setAttribute('cx', p[0]);
    d.setAttribute('cy', p[1]);
    // pil kutusunun (x≈330, y≈370) üstünden geçenleri gizle
    const onBattery = Math.abs(p[0] - 330) < 34 && Math.abs(p[1] - 370) < 54;
    d.setAttribute('opacity', onBattery ? 0 : opacity);
  });
}
const battery = (g, x, y, label = '9V') => {
  el(g, 'rect', { x: x - 30, y: y - 50, width: 60, height: 100, rx: 8, fill: C.panel, stroke: C.orange, 'stroke-width': 4 });
  el(g, 'text', { x, y: y + 9, 'text-anchor': 'middle', fill: C.orange, 'font-size': 26, 'font-weight': 700 }, label);
};
const bulb = (g, x, y) => {
  const glow = el(g, 'circle', { cx: x, cy: y, r: 90, fill: '#fde68a', opacity: 0 });
  const b = el(g, 'circle', { cx: x, cy: y, r: 42, fill: C.dim, stroke: C.text, 'stroke-width': 4 });
  el(g, 'path', { d: `M${x - 18} ${y} q9 -22 18 0 q9 22 18 0`, fill: 'none', stroke: C.amber, 'stroke-width': 4 });
  return { glow, b, set: (v, t = 0) => { glow.setAttribute('opacity', v * (0.35 + 0.05 * Math.sin(t * 8))); b.setAttribute('fill', v > 0.1 ? '#fde68a' : C.dim); } };
};
const big = (g, x, y, size = 40, color = C.text) => el(g, 'text', { x, y, 'text-anchor': 'middle', fill: color, 'font-size': size, 'font-weight': 700 });
const summary = (rows, cap) => ({
  d: 10,
  cap,
  build(g, k) {
    k.rows = rows.map((r, i) => {
      const gg = el(g, 'g', { opacity: 0 });
      const y = 360 - (rows.length * 120) / 2 + i * 120;
      el(gg, 'rect', { x: 240, y, width: 800, height: 96, rx: 18, fill: C.panel, stroke: r[3], 'stroke-width': 3 });
      el(gg, 'text', { x: 290, y: y + 60, 'font-size': 38, fill: r[3] }, r[0]);
      el(gg, 'text', { x: 350, y: y + 60, 'font-size': 32, 'font-weight': 700, fill: C.text }, r[1]);
      el(gg, 'text', { x: 1010, y: y + 60, 'text-anchor': 'end', 'font-size': 27, fill: C.muted }, r[2]);
      return gg;
    });
  },
  draw(t, g, k) {
    k.rows.forEach((r, i) => {
      const a = ease(fade(t, 0.3 + i * 0.6, 1 + i * 0.6));
      r.setAttribute('opacity', a);
      r.setAttribute('transform', `translate(${(1 - a) * -40} 0)`);
    });
  },
});

const LOOP = [[330, 230], [950, 230], [950, 510], [330, 510]];

// ---------------------------------------------------------------- 1.1 Elektrik nedir?

const v11 = [
  title('Elektrik nedir?', 'Yük · Akım · Gerilim'),
  {
    d: 11,
    cap: 'Telin içinde serbestçe dolaşan küçük parçacıklar var: <b>elektronlar</b>. Her birinin bir <b>elektrik yükü</b> vardır.',
    build(g, k) {
      el(g, 'rect', { x: 140, y: 250, width: 1000, height: 150, rx: 75, fill: '#3b2a12', stroke: C.copper, 'stroke-width': 4 });
      el(g, 'text', { x: 640, y: 225, 'text-anchor': 'middle', fill: C.muted, 'font-size': 26 }, 'bakır telin içi (büyütülmüş)');
      for (let i = 0; i < 18; i++) for (let j = 0; j < 3; j++) el(g, 'circle', { cx: 190 + i * 53, cy: 280 + j * 45, r: 13, fill: '#7c5a2e', opacity: 0.8 });
      const R = rng(7);
      k.e = Array.from({ length: 40 }, () => ({ c: el(g, 'circle', { r: 6, fill: C.blue }), x: 170 + R() * 940, y: 270 + R() * 110, fx: 0.4 + R(), fy: 0.4 + R(), ph: R() * 6 }));
      k.l = el(g, 'text', { x: 640, y: 460, 'text-anchor': 'middle', fill: C.blue, 'font-size': 28, 'font-weight': 600 }, '● elektron (−) · rastgele hareket: net akım yok');
    },
    draw(t, g, k) {
      for (const e of k.e) {
        e.c.setAttribute('cx', e.x + 18 * Math.sin(t * e.fx * 2 + e.ph));
        e.c.setAttribute('cy', e.y + 12 * Math.cos(t * e.fy * 2 + e.ph));
      }
      k.l.setAttribute('opacity', ease(fade(t, 2, 3)));
    },
  },
  {
    d: 13,
    dy: -70,
    cap: 'Bir <b>pil</b>, su pompası gibi yükleri iter. Bu itme kuvvetine <b>gerilim</b> denir; birimi <b>volt (V)</b>.',
    build(g, k) {
      k.loop = [[300, 220], [980, 220], [980, 520], [300, 520]];
      el(g, 'path', { d: 'M300 220 H980 V520 H300 Z', fill: 'none', stroke: '#1e3a5f', 'stroke-width': 46, 'stroke-linejoin': 'round' });
      el(g, 'path', { d: 'M300 220 H980 V520 H300 Z', fill: 'none', stroke: '#0c4a6e', 'stroke-width': 34, 'stroke-linejoin': 'round' });
      k.d = flow(g, k.loop, 46, { r: 7 });
      el(g, 'rect', { x: 220, y: 300, width: 160, height: 140, rx: 20, fill: C.panel, stroke: C.orange, 'stroke-width': 4 });
      k.fan = el(g, 'g');
      for (let i = 0; i < 4; i++) el(k.fan, 'path', { d: 'M0 0 L46 -12 A48 48 0 0 1 46 12 Z', fill: C.orange, transform: `rotate(${i * 90})` });
      el(g, 'text', { x: 300, y: 470, 'text-anchor': 'middle', fill: C.orange, 'font-size': 26, 'font-weight': 700 }, 'POMPA = PİL');
      k.v = big(g, 640, 380, 44);
      k.v.textContent = 'Gerilim = itme (V)';
    },
    draw(t, g, k) {
      // hızlanan akış: konum = ∫ hız dt (yumuşak başlangıç)
      const ramp = (x) => (x < 2 ? (x * x) / 4 : x - 1);
      const u = 0.035 * ramp(Math.max(0, t - 0.5));
      placeFlow(k.d, k.loop, u);
      k.fan.setAttribute('transform', `translate(300 370) rotate(${u * 1400})`);
      k.v.setAttribute('opacity', ease(fade(t, 3, 4)));
    },
  },
  {
    d: 12,
    dy: -70,
    cap: 'Bir saniyede bir noktadan geçen yük miktarına <b>akım</b> denir; birimi <b>amper (A)</b>. Dar boru akışı zorlaştırır: buna <b>direnç</b> denir.',
    build(g, k) {
      k.loop = [[300, 220], [980, 220], [980, 520], [300, 520]];
      el(g, 'path', { d: 'M300 220 H980 V520 H300 Z', fill: 'none', stroke: '#0c4a6e', 'stroke-width': 34, 'stroke-linejoin': 'round' });
      el(g, 'rect', { x: 560, y: 196, width: 160, height: 48, fill: '#141414' });
      el(g, 'rect', { x: 560, y: 210, width: 160, height: 20, fill: '#0c4a6e' });
      el(g, 'rect', { x: 560, y: 196, width: 160, height: 48, fill: 'none', stroke: C.red, 'stroke-width': 3, 'stroke-dasharray': '8 6' });
      el(g, 'text', { x: 640, y: 176, 'text-anchor': 'middle', fill: C.red, 'font-size': 26, 'font-weight': 700 }, 'DİRENÇ (dar boru) · Ω');
      k.d = flow(g, k.loop, 34, { r: 7 });
      el(g, 'rect', { x: 220, y: 300, width: 160, height: 140, rx: 20, fill: C.panel, stroke: C.orange, 'stroke-width': 4 });
      el(g, 'text', { x: 300, y: 380, 'text-anchor': 'middle', fill: C.orange, 'font-size': 28, 'font-weight': 700 }, 'PİL');
      el(g, 'line', { x1: 980, y1: 330, x2: 980, y2: 410, stroke: C.green, 'stroke-width': 6 });
      k.cnt = el(g, 'text', { x: 1010, y: 380, fill: C.green, 'font-size': 30, 'font-weight': 700 });
      k.f = big(g, 640, 390, 40);
      k.f.textContent = 'I = Q / t';
    },
    draw(t, g, k) {
      const u = 0.13 * t;
      placeFlow(k.d, k.loop, u);
      k.cnt.textContent = `geçen yük: ${Math.floor(u * k.d.length)}`;
      k.f.setAttribute('opacity', ease(fade(t, 4, 5)));
    },
  },
  {
    d: 13,
    dy: -70,
    cap: 'Akım yalnızca <b>kapalı devrede</b> akar. Anahtar açıkken yol kopuktur; kapanınca akım akar ve <b>ampul yanar</b>.',
    build(g, k) {
      el(g, 'path', { d: 'M600 230 H330 V510 H950 V230 H680', fill: 'none', stroke: C.wire, 'stroke-width': 8, 'stroke-linejoin': 'round' });
      k.sw = el(g, 'line', { x1: 600, y1: 230, x2: 676, y2: 190, stroke: C.text, 'stroke-width': 8, 'stroke-linecap': 'round' });
      el(g, 'circle', { cx: 600, cy: 230, r: 9, fill: C.text });
      el(g, 'circle', { cx: 680, cy: 230, r: 9, fill: C.text });
      el(g, 'text', { x: 640, y: 175, 'text-anchor': 'middle', fill: C.muted, 'font-size': 24 }, 'anahtar');
      battery(g, 330, 370);
      k.b = bulb(g, 950, 370);
      k.d = flow(g, LOOP, 30);
      k.st = el(g, 'text', { x: 610, y: 395, 'text-anchor': 'middle', 'font-size': 32, 'font-weight': 700 });
    },
    draw(t, g, k) {
      const c = ease(fade(t, 5, 5.6));
      k.sw.setAttribute('x2', 676 + 4 * c);
      k.sw.setAttribute('y2', 190 + 40 * c);
      const closed = t > 5;
      k.st.textContent = closed ? 'KAPALI DEVRE → akım akar' : 'AÇIK DEVRE → akım yok';
      k.st.setAttribute('fill', closed ? C.green : C.red);
      placeFlow(k.d, LOOP, closed ? 0.18 * (t - 5) : 0, closed ? 1 : 0.35);
      k.b.set(ease(fade(t, 5.4, 6.4)), t);
    },
  },
  {
    d: 11,
    dy: -70,
    cap: 'Akımı <b>ampermetre</b> ile ölçeriz. Ampermetre devreye <b>seri</b> bağlanır: akım onun içinden geçmelidir.',
    build(g, k) {
      el(g, 'path', { d: 'M330 230 H950 V510 H330 Z', fill: 'none', stroke: C.wire, 'stroke-width': 8, 'stroke-linejoin': 'round' });
      battery(g, 330, 370);
      bulb(g, 950, 370).set(1);
      k.am = el(g, 'g');
      el(k.am, 'circle', { cx: 640, cy: 230, r: 58, fill: '#18181b', stroke: C.green, 'stroke-width': 5 });
      el(k.am, 'text', { x: 640, y: 222, 'text-anchor': 'middle', fill: C.green, 'font-size': 34, 'font-weight': 800 }, 'A');
      k.read = el(k.am, 'text', { x: 640, y: 258, 'text-anchor': 'middle', fill: C.text, 'font-size': 24, 'font-family': 'JetBrains Mono, monospace' });
      k.d = flow(g, LOOP, 30);
      k.ar = el(g, 'text', { x: 640, y: 140, 'text-anchor': 'middle', fill: C.green, 'font-size': 28, 'font-weight': 700 }, 'seri bağlı: akım içinden geçer ↓');
    },
    draw(t, g, k) {
      placeFlow(k.d, LOOP, 0.18 * t);
      k.read.textContent = `${(0.3 * ease(fade(t, 1, 3))).toFixed(2).replace('.', ',')} A`;
      k.am.setAttribute('opacity', ease(fade(t, 0.2, 1)));
      k.ar.setAttribute('opacity', ease(fade(t, 2.5, 3.5)));
    },
  },
  summary(
    [
      ['⚡', 'Gerilim · itme', 'volt (V)', C.orange],
      ['〰', 'Akım · saniyede geçen yük', 'amper (A)', C.blue],
      ['▭', 'Direnç · akışı zorlaştırır', 'ohm (Ω)', C.red],
    ],
    '<b>Özet:</b> Gerilim iter, akım akar, direnç zorlaştırır. Şimdi <b>Uygulama</b> sekmesinde devreyi kendin kur!',
  ),
];

// ---------------------------------------------------------------- 1.2 Açık, kapalı ve kısa devre

const v12 = [
  title('Açık, kapalı ve kısa devre', 'Akımın yolu ve sigorta'),
  {
    d: 11,
    dy: -60,
    cap: '<b>Açık devrede</b> yol bir yerden kopuktur: akım sıfırdır. Yol tamamlanınca devre <b>kapalı</b> olur ve akım yükten (ampulden) geçer.',
    build(g, k) {
      el(g, 'path', { d: 'M600 230 H330 V510 H950 V230 H680', fill: 'none', stroke: C.wire, 'stroke-width': 8, 'stroke-linejoin': 'round' });
      k.sw = el(g, 'line', { x1: 600, y1: 230, x2: 676, y2: 190, stroke: C.text, 'stroke-width': 8, 'stroke-linecap': 'round' });
      el(g, 'circle', { cx: 600, cy: 230, r: 9, fill: C.text });
      el(g, 'circle', { cx: 680, cy: 230, r: 9, fill: C.text });
      battery(g, 330, 370);
      k.b = bulb(g, 950, 370);
      k.d = flow(g, LOOP, 30);
      k.st = el(g, 'text', { x: 620, y: 390, 'text-anchor': 'middle', 'font-size': 32, 'font-weight': 700 });
      k.i = el(g, 'text', { x: 620, y: 440, 'text-anchor': 'middle', 'font-size': 26, fill: C.muted, 'font-family': 'JetBrains Mono, monospace' });
    },
    draw(t, g, k) {
      const c = ease(fade(t, 4.5, 5.1));
      k.sw.setAttribute('x2', 676 + 4 * c);
      k.sw.setAttribute('y2', 190 + 40 * c);
      const closed = t > 4.5;
      k.st.textContent = closed ? 'KAPALI DEVRE' : 'AÇIK DEVRE';
      k.st.setAttribute('fill', closed ? C.green : C.red);
      k.i.textContent = closed ? 'I = 0,30 A' : 'I = 0 A';
      placeFlow(k.d, LOOP, closed ? 0.18 * (t - 4.5) : 0, closed ? 1 : 0.3);
      k.b.set(ease(fade(t, 4.9, 5.8)), t);
    },
  },
  {
    d: 14,
    dy: -60,
    cap: '<b>Kısa devre:</b> akım ampulü atlayıp dirençsiz bir yoldan döner. Direnç neredeyse sıfır olduğu için <b>akım çok büyür</b>; kablolar ve pil ısınır.',
    build(g, k) {
      el(g, 'path', { d: 'M330 230 H950 V510 H330 Z', fill: 'none', stroke: C.wire, 'stroke-width': 8, 'stroke-linejoin': 'round' });
      battery(g, 330, 370);
      k.b = bulb(g, 950, 370);
      k.short = el(g, 'path', { d: 'M800 230 V510', stroke: C.red, 'stroke-width': 8, 'stroke-dasharray': '16 10', opacity: 0 });
      el(g, 'text', { x: 812, y: 380, fill: C.red, 'font-size': 24, 'font-weight': 700 }, '');
      k.loopS = [[330, 230], [800, 230], [800, 510], [330, 510]];
      k.d = flow(g, LOOP, 30);
      k.ds = flow(g, k.loopS, 60, { r: 7, color: C.red });
      k.heat = el(g, 'path', { d: 'M330 230 H800 V510 H330 Z', fill: 'none', stroke: '#ef4444', 'stroke-width': 18, opacity: 0, 'stroke-linejoin': 'round' });
      k.st = el(g, 'text', { x: 565, y: 390, 'text-anchor': 'middle', 'font-size': 30, 'font-weight': 700, fill: C.red });
      k.i = el(g, 'text', { x: 565, y: 440, 'text-anchor': 'middle', 'font-size': 28, 'font-family': 'JetBrains Mono, monospace' });
    },
    draw(t, g, k) {
      const s = ease(fade(t, 3, 3.8));
      k.short.setAttribute('opacity', s);
      const shorted = t > 3.6;
      placeFlow(k.d, LOOP, 0.18 * t, shorted ? 0 : 1);
      placeFlow(k.ds, k.loopS, shorted ? 0.6 * (t - 3.6) : 0, shorted ? 1 : 0);
      k.b.set(shorted ? 0 : 1, t);
      k.heat.setAttribute('opacity', shorted ? 0.25 + 0.2 * Math.sin(t * 10) * ease(fade(t, 4, 6)) : 0);
      k.st.textContent = shorted ? 'KISA DEVRE!' : '';
      k.i.textContent = shorted ? `I ≈ ${Math.round(2 + 28 * ease(fade(t, 3.6, 6)))} A` : 'I = 0,30 A';
      k.i.setAttribute('fill', shorted ? C.red : C.muted);
    },
  },
  {
    d: 13,
    dy: -60,
    cap: '<b>Sigorta</b> devreye seri bağlanır. Akım sınırını aşınca içindeki ince tel <b>erir</b> ve devreyi keserek pili ve kabloları korur.',
    build(g, k) {
      el(g, 'path', { d: 'M520 230 H330 V510 H950 V230 H680', fill: 'none', stroke: C.wire, 'stroke-width': 8, 'stroke-linejoin': 'round' });
      el(g, 'rect', { x: 520, y: 205, width: 160, height: 50, rx: 25, fill: 'rgba(255,255,255,0.08)', stroke: C.text, 'stroke-width': 3 });
      k.wireA = el(g, 'path', { d: 'M520 230 H596', stroke: C.amber, 'stroke-width': 4 });
      k.wireB = el(g, 'path', { d: 'M604 230 H680', stroke: C.amber, 'stroke-width': 4 });
      k.mid = el(g, 'path', { d: 'M596 230 H604', stroke: C.amber, 'stroke-width': 4 });
      el(g, 'text', { x: 600, y: 180, 'text-anchor': 'middle', fill: C.amber, 'font-size': 26, 'font-weight': 700 }, 'SİGORTA 0,5 A');
      battery(g, 330, 370);
      k.short = el(g, 'path', { d: 'M800 230 V510', stroke: C.red, 'stroke-width': 8, 'stroke-dasharray': '16 10' });
      k.loopS = [[330, 230], [800, 230], [800, 510], [330, 510]];
      k.ds = flow(g, k.loopS, 50, { r: 7, color: C.red });
      k.spark = el(g, 'circle', { cx: 600, cy: 230, r: 0, fill: '#fde68a' });
      k.st = el(g, 'text', { x: 620, y: 395, 'text-anchor': 'middle', 'font-size': 30, 'font-weight': 700 });
    },
    draw(t, g, k) {
      const blown = t > 3;
      placeFlow(k.ds, k.loopS, blown ? 0 : 0.6 * t, blown ? 0 : 1);
      k.mid.setAttribute('opacity', blown ? 0 : 1);
      const sp = fade(t, 3, 3.6);
      k.spark.setAttribute('r', blown && sp < 1 ? 40 * Math.sin(sp * Math.PI) : 0);
      k.wireA.setAttribute('d', blown ? 'M520 230 H590 l6 8' : 'M520 230 H596');
      k.wireB.setAttribute('d', blown ? 'M610 222 l-6 8 H680' : 'M604 230 H680');
      k.st.textContent = blown ? 'Sigorta attı: I = 0 A ✓' : 'Aşırı akım…';
      k.st.setAttribute('fill', blown ? C.green : C.red);
    },
  },
  {
    d: 9,
    cap: 'Sigorta attıysa <b>önce arızayı (kısa devreyi) bul ve gider</b>, sonra sigortayı değiştir. Yoksa yenisi de hemen atar.',
    build(g, k) {
      const steps = [['🔍', 'Arızayı bul', C.blue], ['🛠', 'Kısa devreyi gider', C.orange], ['🔁', 'Sigortayı değiştir', C.green]];
      k.s = steps.map((s, i) => {
        const gg = el(g, 'g', { opacity: 0 });
        const x = 260 + i * 380;
        el(gg, 'circle', { cx: x, cy: 330, r: 80, fill: C.panel, stroke: s[2], 'stroke-width': 4 });
        el(gg, 'text', { x, y: 350, 'text-anchor': 'middle', 'font-size': 60 }, s[0]);
        el(gg, 'text', { x, y: 460, 'text-anchor': 'middle', fill: C.text, 'font-size': 28, 'font-weight': 700 }, `${i + 1}. ${s[1]}`);
        if (i < 2) el(gg, 'text', { x: x + 190, y: 345, 'text-anchor': 'middle', fill: C.muted, 'font-size': 48 }, '→');
        return gg;
      });
    },
    draw(t, g, k) {
      k.s.forEach((s, i) => s.setAttribute('opacity', ease(fade(t, 0.4 + i * 0.9, 1.1 + i * 0.9))));
    },
  },
  summary(
    [
      ['○', 'Açık devre', 'akım = 0', C.red],
      ['●', 'Kapalı devre', 'akım yükten geçer', C.green],
      ['⚠', 'Kısa devre', 'akım çok büyür', C.amber],
      ['⧉', 'Sigorta', 'seri; aşırı akımda erir', C.blue],
    ],
    '<b>Özet:</b> Kısa devre tehlikelidir; sigorta devreyi korur. Uygulamada sigortayı kendin attır!',
  ),
];

// ---------------------------------------------------------------- 1.3 Multimetre

const meterFace = (g, x, y, mode, color) => {
  const gg = el(g, 'g');
  el(gg, 'rect', { x: x - 80, y: y - 110, width: 160, height: 220, rx: 18, fill: '#facc15', stroke: '#a16207', 'stroke-width': 3 });
  el(gg, 'rect', { x: x - 62, y: y - 92, width: 124, height: 56, rx: 6, fill: '#1f2937' });
  const read = el(gg, 'text', { x, y: y - 52, 'text-anchor': 'middle', fill: '#a3e635', 'font-size': 30, 'font-family': 'JetBrains Mono, monospace', 'font-weight': 700 });
  el(gg, 'circle', { cx: x, cy: y + 30, r: 38, fill: '#27272a' });
  el(gg, 'text', { x, y: y + 41, 'text-anchor': 'middle', fill: color, 'font-size': 32, 'font-weight': 800 }, mode);
  return { gg, read };
};

const v13 = [
  title('Multimetre kullanmayı öğren', 'Gerilim · Akım · Direnç', '🔧'),
  {
    d: 12,
    dy: -50,
    cap: '<b>Gerilim</b> iki nokta arasındaki farktır: multimetreyi <b>V</b> kademesine al ve ölçmek istediğin parçaya <b>paralel</b> bağla.',
    build(g, k) {
      el(g, 'path', { d: 'M330 230 H950 V510 H330 Z', fill: 'none', stroke: C.wire, 'stroke-width': 8, 'stroke-linejoin': 'round' });
      battery(g, 330, 370);
      bulb(g, 950, 370).set(1);
      k.d = flow(g, LOOP, 30);
      k.m = meterFace(g, 640, 380, 'V', C.orange);
      k.lead1 = el(g, 'path', { fill: 'none', stroke: C.red, 'stroke-width': 5 });
      k.lead2 = el(g, 'path', { fill: 'none', stroke: '#111', 'stroke-width': 5 });
      k.lbl = el(g, 'text', { x: 1050, y: 300, fill: C.orange, 'font-size': 26, 'font-weight': 700 }, 'paralel');
    },
    draw(t, g, k) {
      placeFlow(k.d, LOOP, 0.18 * t);
      const a = ease(fade(t, 1, 3));
      k.lead1.setAttribute('d', `M610 470 C ${700 + 200 * a} 520, ${900 + 50 * a} ${420 - 100 * a}, ${880 + 70 * a} ${330 - 10 * a}`);
      k.lead2.setAttribute('d', `M670 470 C 760 560, ${900 + 40 * a} ${520 - 10 * a}, ${880 + 70 * a} ${470 - 30 * a}`);
      k.m.read.textContent = a > 0.95 ? '8,94' : '0,00';
      k.lbl.setAttribute('opacity', ease(fade(t, 3, 4)));
    },
  },
  {
    d: 13,
    dy: -50,
    cap: '<b>Akım</b> ölçerken devreyi bir noktadan <b>aç</b> ve multimetreyi araya <b>seri</b> bağla (A kademesi). Akım aletin içinden geçmelidir.',
    build(g, k) {
      k.wire = el(g, 'path', { d: 'M330 230 H950 V510 H330 Z', fill: 'none', stroke: C.wire, 'stroke-width': 8, 'stroke-linejoin': 'round' });
      battery(g, 330, 370);
      k.b = bulb(g, 950, 370);
      k.m = meterFace(g, 640, 250, 'A', C.green);
      k.m.gg.setAttribute('opacity', 0);
      k.d = flow(g, LOOP, 30);
      k.gap = el(g, 'rect', { x: 600, y: 222, width: 80, height: 16, fill: '#141414', opacity: 0 });
      k.lbl = el(g, 'text', { x: 640, y: 560, 'text-anchor': 'middle', fill: C.green, 'font-size': 26, 'font-weight': 700 }, 'seri: devre multimetreden geçerek tamamlanır');
    },
    draw(t, g, k) {
      const open = t > 2 && t < 5;
      k.gap.setAttribute('opacity', t > 2 ? 1 : 0);
      k.m.gg.setAttribute('opacity', ease(fade(t, 4, 5)));
      const on = t <= 2 || t >= 5;
      placeFlow(k.d, LOOP, on ? 0.18 * t : 0, on ? 1 : 0.3);
      k.b.set(on ? 1 : 0, t);
      k.m.read.textContent = t >= 5 ? '0,300' : '0,000';
      k.lbl.setAttribute('opacity', ease(fade(t, 6, 7)));
      void open;
    },
  },
  {
    d: 11,
    cap: '<b>Direnç</b> mutlaka <b>enerjisiz</b> devrede ölçülür: pili çıkar, parçayı ayır, Ω kademesine al. Multimetre kendi küçük akımıyla ölçer.',
    build(g, k) {
      k.m = meterFace(g, 400, 380, 'Ω', C.blue);
      el(g, 'rect', { x: 760, y: 345, width: 140, height: 46, rx: 23, fill: '#d6c3a1' });
      [['#ef4444', 790], ['#ef4444', 815], ['#8b5a2b', 840], ['#d4af37', 875]].forEach(([c, x]) => el(g, 'rect', { x, y: 345, width: 12, height: 46, fill: c }));
      el(g, 'line', { x1: 700, y1: 368, x2: 760, y2: 368, stroke: '#a1a1aa', 'stroke-width': 4 });
      el(g, 'line', { x1: 900, y1: 368, x2: 960, y2: 368, stroke: '#a1a1aa', 'stroke-width': 4 });
      k.l1 = el(g, 'path', { fill: 'none', stroke: C.red, 'stroke-width': 5 });
      k.l2 = el(g, 'path', { fill: 'none', stroke: '#111', 'stroke-width': 5 });
      k.no = el(g, 'text', { x: 640, y: 560, 'text-anchor': 'middle', fill: C.red, 'font-size': 26, 'font-weight': 700 }, '⚠ Enerjili devrede direnç ölçme: yanlış sonuç, aleti bozabilir');
    },
    draw(t, g, k) {
      const a = ease(fade(t, 1, 3));
      k.l1.setAttribute('d', `M370 470 C 450 560, ${600 + 50 * a} 520, ${640 + 60 * a} 368`);
      k.l2.setAttribute('d', `M430 470 C 520 600, ${880 + 50 * a} 560, ${900 + 60 * a} 368`);
      k.m.read.textContent = a > 0.95 ? '218 Ω' : '----';
      k.no.setAttribute('opacity', ease(fade(t, 4, 5)));
    },
  },
  summary(
    [
      ['V', 'Gerilim', 'paralel bağla', C.orange],
      ['A', 'Akım', 'devreyi aç, seri bağla', C.green],
      ['Ω', 'Direnç', 'enerjisiz devrede', C.blue],
    ],
    '<b>Özet:</b> Doğru kademeyi ölçmeden önce seç. Şimdi uygulamada multimetreyle üçünü de ölç!',
  ),
];

// ---------------------------------------------------------------- 1.4 Direnç ve renk kodları

const COLORS = [['Siyah', '#111'], ['Kahverengi', '#8b5a2b'], ['Kırmızı', '#ef4444'], ['Turuncu', '#f97316'], ['Sarı', '#facc15'], ['Yeşil', '#22c55e'], ['Mavi', '#3b82f6'], ['Mor', '#a855f7'], ['Gri', '#9ca3af'], ['Beyaz', '#f4f4f5']];

const v14 = [
  title('Direnç ve renk kodları', 'R = ρ · L / A · 4 bantlı kod', '🎨'),
  {
    d: 12,
    cap: 'Bir telin direnci <b>uzunlukla artar</b>, <b>kalınlıkla azalır</b> ve malzemeye bağlıdır: <b>R = ρ · L / A</b>.',
    build(g, k) {
      k.w = el(g, 'rect', { x: 340, y: 280, height: 40, rx: 20, fill: C.copper });
      k.f = big(g, 640, 200, 44, C.text);
      k.f.textContent = 'R = ρ · L / A';
      k.r = el(g, 'text', { x: 640, y: 420, 'text-anchor': 'middle', fill: C.orange, 'font-size': 34, 'font-weight': 700, 'font-family': 'JetBrains Mono, monospace' });
      k.lbl = el(g, 'text', { x: 640, y: 480, 'text-anchor': 'middle', fill: C.muted, 'font-size': 26 });
    },
    draw(t, g, k) {
      // 0–5 s: uzunluk artar, 5–10 s: kalınlık artar
      const L = 300 + 300 * ease(fade(t, 1, 4));
      const A = 40 + 50 * ease(fade(t, 6, 9));
      k.w.setAttribute('width', L);
      k.w.setAttribute('x', 640 - L / 2);
      k.w.setAttribute('height', A);
      k.w.setAttribute('y', 300 - A / 2);
      const R = (L / 300) * (40 / A) * 1.0;
      k.r.textContent = `R = ${R.toFixed(2).replace('.', ',')} Ω`;
      k.lbl.textContent = t < 5 ? 'uzunluk 2 katı → direnç 2 katı' : 'kesit büyüdü → direnç azaldı';
    },
  },
  {
    d: 16,
    cap: '4 bantlı kod: <b>1. rakam – 2. rakam – çarpan – tolerans</b>. Kırmızı (2), Kırmızı (2), Kahverengi (×10), Altın (±%5) → <b>220 Ω</b>.',
    build(g, k) {
      el(g, 'line', { x1: 260, y1: 260, x2: 1020, y2: 260, stroke: '#a1a1aa', 'stroke-width': 8 });
      el(g, 'rect', { x: 420, y: 200, width: 440, height: 120, rx: 60, fill: '#d6c3a1' });
      const bands = [[480, '#ef4444', '2'], [560, '#ef4444', '2'], [640, '#8b5a2b', '×10'], [780, '#d4af37', '±%5']];
      k.b = bands.map(([x, c, v], i) => {
        const r = el(g, 'rect', { x, y: 200, width: 34, height: 120, fill: c });
        const lab = el(g, 'text', { x: x + 17, y: 380, 'text-anchor': 'middle', fill: C.text, 'font-size': 32, 'font-weight': 700, opacity: 0 }, v);
        const tag = el(g, 'text', { x: x + 17, y: i % 2 ? 150 : 180, 'text-anchor': 'middle', fill: C.muted, 'font-size': 20, opacity: 0 }, ['1. rakam', '2. rakam', 'çarpan', 'tolerans'][i]);
        return { r, lab, tag };
      });
      k.res = big(g, 640, 470, 46, C.orange);
      k.leg = el(g, 'g', { opacity: 0 });
      COLORS.forEach(([n, c], i) => {
        el(k.leg, 'rect', { x: 140 + i * 102, y: 540, width: 30, height: 30, rx: 6, fill: c, stroke: '#52525b' });
        el(k.leg, 'text', { x: 175 + i * 102, y: 563, fill: C.muted, 'font-size': 20 }, String(i));
      });
    },
    draw(t, g, k) {
      k.b.forEach((b, i) => {
        const a = ease(fade(t, 1 + i * 2, 2 + i * 2));
        b.lab.setAttribute('opacity', a);
        b.tag.setAttribute('opacity', a);
        b.r.setAttribute('stroke', a > 0 && a < 1 ? C.text : 'none');
        b.r.setAttribute('stroke-width', 4);
      });
      k.res.textContent = t > 9.5 ? '22 × 10 = 220 Ω  (±%5)' : '';
      k.leg.setAttribute('opacity', ease(fade(t, 11, 12)));
    },
  },
  {
    d: 11,
    cap: 'Gerçek değer toleransa göre sapabilir: 220 Ω ±%5 → <b>209–231 Ω</b>. Değerler <b>E12</b> gibi standart serilerden seçilir.',
    build(g, k) {
      el(g, 'line', { x1: 200, y1: 360, x2: 1080, y2: 360, stroke: C.dim, 'stroke-width': 4 });
      k.band = el(g, 'rect', { x: 640, y: 330, width: 0, height: 60, rx: 8, fill: 'rgba(245,158,11,0.25)', stroke: C.orange, 'stroke-width': 2 });
      el(g, 'line', { x1: 640, y1: 310, x2: 640, y2: 410, stroke: C.orange, 'stroke-width': 4 });
      el(g, 'text', { x: 640, y: 290, 'text-anchor': 'middle', fill: C.orange, 'font-size': 30, 'font-weight': 700 }, '220 Ω');
      k.lo = el(g, 'text', { x: 0, y: 450, 'text-anchor': 'middle', fill: C.text, 'font-size': 26 }, '209 Ω');
      k.hi = el(g, 'text', { x: 0, y: 450, 'text-anchor': 'middle', fill: C.text, 'font-size': 26 }, '231 Ω');
      k.e12 = el(g, 'text', { x: 640, y: 540, 'text-anchor': 'middle', fill: C.muted, 'font-size': 26, 'font-family': 'JetBrains Mono, monospace' }, 'E12: 10 12 15 18 22 27 33 39 47 56 68 82');
    },
    draw(t, g, k) {
      const w = 260 * ease(fade(t, 1, 3));
      k.band.setAttribute('x', 640 - w / 2);
      k.band.setAttribute('width', w);
      k.lo.setAttribute('x', 640 - w / 2);
      k.hi.setAttribute('x', 640 + w / 2);
      k.lo.setAttribute('opacity', ease(fade(t, 2.5, 3.2)));
      k.hi.setAttribute('opacity', ease(fade(t, 2.5, 3.2)));
      k.e12.setAttribute('opacity', ease(fade(t, 5, 6)));
    },
  },
  {
    d: 10,
    cap: 'Direnç üzerinde harcanan güç ısıya dönüşür: <b>P = I² · R</b>. Güç <b>anma gücünü</b> (genelde ¼ W) aşarsa direnç ısınır ve yanar.',
    build(g, k) {
      k.body = el(g, 'rect', { x: 500, y: 290, width: 280, height: 90, rx: 45, fill: '#d6c3a1' });
      k.heat = [0, 1, 2].map((i) => el(g, 'path', { d: `M${580 + i * 60} 270 q-15 -30 0 -60 q15 -30 0 -60`, fill: 'none', stroke: C.red, 'stroke-width': 5, opacity: 0 }));
      k.p = big(g, 640, 470, 38);
      k.smoke = el(g, 'circle', { cx: 640, cy: 230, r: 0, fill: '#52525b', opacity: 0.6 });
    },
    draw(t, g, k) {
      const P = 0.05 + 0.4 * ease(fade(t, 1, 7));
      k.p.textContent = `P = ${P.toFixed(2).replace('.', ',')} W  ${P > 0.25 ? '> ¼ W  ⚠' : '≤ ¼ W ✓'}`;
      k.p.setAttribute('fill', P > 0.25 ? C.red : C.green);
      const hot = clamp01((P - 0.15) / 0.3);
      k.body.setAttribute('fill', mix('#d6c3a1', '#7f1d1d', hot));
      k.heat.forEach((h, i) => h.setAttribute('opacity', hot * (0.5 + 0.5 * Math.sin(t * 5 + i))));
      k.smoke.setAttribute('r', P > 0.4 ? 60 * fade(t, 7, 9) : 0);
    },
  },
  summary(
    [
      ['ρL/A', 'Direnç', 'uzunlukla ↑, kalınlıkla ↓', C.orange],
      ['🎨', 'Renk kodu', 'rakam-rakam-çarpan-tolerans', C.blue],
      ['W', 'Anma gücü', 'aşılırsa direnç yanar', C.red],
    ],
    '<b>Özet:</b> Bantları okuyup değeri bul; gücü kontrol et. Uygulamada renk bantlarını kendin oku!',
  ),
];
function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}
function mix(a, b, f) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * f)).join(',')})`;
}

// ---------------------------------------------------------------- 1.5 Piller

const cell = (g, x, y, label = '1,5V', w = 60, h = 130) => {
  const gg = el(g, 'g');
  el(gg, 'rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 10, fill: '#27272a', stroke: C.orange, 'stroke-width': 3 });
  el(gg, 'rect', { x: x - 12, y: y - h / 2 - 10, width: 24, height: 10, rx: 3, fill: C.orange });
  el(gg, 'text', { x, y: y + 8, 'text-anchor': 'middle', fill: C.orange, 'font-size': 20, 'font-weight': 700 }, label);
  return gg;
};

const v15 = [
  title('Piller', 'Seri · Paralel · İç direnç', '🔋'),
  {
    d: 12,
    cap: 'Pilleri <b>seri</b> bağlayınca (artı ucu diğerinin eksisine) gerilimler <b>toplanır</b>: 4 × 1,5 V = <b>6 V</b>.',
    build(g, k) {
      k.c = [0, 1, 2, 3].map((i) => cell(g, 400 + i * 160, 330));
      k.links = [0, 1, 2].map((i) => el(g, 'path', { d: `M${430 + i * 160} 300 C ${470 + i * 160} 250, ${490 + i * 160} 250, ${530 + i * 160} 260`, fill: 'none', stroke: C.wire, 'stroke-width': 5, opacity: 0 }));
      k.v = big(g, 640, 480, 46, C.orange);
    },
    draw(t, g, k) {
      k.c.forEach((c, i) => c.setAttribute('opacity', ease(fade(t, 0.3 + i * 0.5, 0.8 + i * 0.5))));
      let n = 0;
      k.links.forEach((l, i) => {
        const a = ease(fade(t, 3 + i * 1.2, 3.8 + i * 1.2));
        l.setAttribute('opacity', a);
        if (a > 0.9) n++;
      });
      k.v.textContent = `${((n + 1) * 1.5).toFixed(1).replace('.', ',')} V`;
    },
  },
  {
    d: 11,
    cap: '<b>Paralel</b> bağlamada gerilim aynı kalır (1,5 V), ama <b>kapasite</b> toplanır: pil daha uzun dayanır.',
    build(g, k) {
      k.c = [0, 1, 2].map((i) => cell(g, 640, 210 + i * 0 + 0, '1,5V'));
      k.c.forEach((c, i) => c.setAttribute('transform', `translate(${(i - 1) * 200} 120)`));
      el(g, 'path', { d: 'M440 245 H840', stroke: C.red, 'stroke-width': 5, fill: 'none' });
      el(g, 'path', { d: 'M440 395 H840', stroke: C.wire, 'stroke-width': 5, fill: 'none' });
      k.v = big(g, 640, 500, 40, C.orange);
      k.cap = el(g, 'text', { x: 640, y: 560, 'text-anchor': 'middle', fill: C.green, 'font-size': 30, 'font-weight': 700 });
    },
    draw(t, g, k) {
      let n = 0;
      k.c.forEach((c, i) => {
        const a = ease(fade(t, 0.5 + i * 1.5, 1.2 + i * 1.5));
        c.setAttribute('opacity', a);
        if (a > 0.9) n++;
      });
      k.v.textContent = 'Gerilim: 1,5 V';
      k.cap.textContent = `Kapasite: ${Math.max(1, n) * 2000} mAh`;
    },
  },
  {
    d: 14,
    dy: -40,
    cap: 'Gerçek pil = ideal kaynak + <b>iç direnç (r)</b>. Akım arttıkça iç dirençte gerilim kaybolur: <b>V = E − I·r</b>.',
    build(g, k) {
      el(g, 'rect', { x: 230, y: 200, width: 300, height: 300, rx: 24, fill: 'none', stroke: C.orange, 'stroke-width': 3, 'stroke-dasharray': '10 8' });
      el(g, 'text', { x: 380, y: 185, 'text-anchor': 'middle', fill: C.orange, 'font-size': 24, 'font-weight': 700 }, 'gerçek pil');
      el(g, 'circle', { cx: 320, cy: 350, r: 50, fill: C.panel, stroke: C.text, 'stroke-width': 3 });
      el(g, 'text', { x: 320, y: 362, 'text-anchor': 'middle', fill: C.text, 'font-size': 30, 'font-weight': 700 }, 'E');
      el(g, 'rect', { x: 400, y: 330, width: 90, height: 40, rx: 6, fill: '#d6c3a1' });
      el(g, 'text', { x: 445, y: 315, 'text-anchor': 'middle', fill: C.muted, 'font-size': 22 }, 'r');
      el(g, 'path', { d: 'M530 350 H760 V250 H900 M760 350 V450 H900', fill: 'none', stroke: C.wire, 'stroke-width': 6 });
      k.load = el(g, 'rect', { x: 880, y: 250, width: 40, height: 200, rx: 10, fill: '#52525b' });
      k.v = el(g, 'text', { x: 640, y: 560, 'text-anchor': 'middle', fill: C.text, 'font-size': 32, 'font-weight': 700, 'font-family': 'JetBrains Mono, monospace' });
      k.bar = el(g, 'rect', { x: 980, y: 250, width: 40, height: 200, fill: C.green });
      el(g, 'rect', { x: 980, y: 250, width: 40, height: 200, fill: 'none', stroke: C.muted, 'stroke-width': 2 });
      el(g, 'text', { x: 1000, y: 480, 'text-anchor': 'middle', fill: C.muted, 'font-size': 20 }, 'V');
    },
    draw(t, g, k) {
      const I = 2 * ease(fade(t, 1.5, 9));
      const E = 9;
      const r = 1.5;
      const V = E - I * r;
      k.v.textContent = `I = ${I.toFixed(1).replace('.', ',')} A   →   V = 9 − ${I.toFixed(1).replace('.', ',')}·1,5 = ${V.toFixed(1).replace('.', ',')} V`;
      const h = (V / 9) * 200;
      k.bar.setAttribute('y', 450 - h);
      k.bar.setAttribute('height', h);
      k.bar.setAttribute('fill', V > 7 ? C.green : V > 5 ? C.amber : C.red);
      k.load.setAttribute('fill', mix('#52525b', '#f59e0b', I / 2));
    },
  },
  {
    d: 9,
    cap: '9 V pillerin iç direnci yüksektir; motor gibi <b>büyük akım</b> çeken yükler için uygun değildir. Bunlar için AA paketleri ya da Li-ion kullanılır.',
    build(g, k) {
      k.a = cell(g, 420, 340, '9V', 110, 160);
      k.b = el(g, 'g');
      [0, 1, 2, 3].forEach((i) => cell(k.b, 760 + i * 70, 340, 'AA', 56, 150));
      el(g, 'text', { x: 420, y: 470, 'text-anchor': 'middle', fill: C.red, 'font-size': 26, 'font-weight': 700 }, 'r ≈ 1–2 Ω');
      el(g, 'text', { x: 865, y: 470, 'text-anchor': 'middle', fill: C.green, 'font-size': 26, 'font-weight': 700 }, '4×AA: r ≈ 0,4 Ω');
    },
    draw(t, g, k) {
      k.a.setAttribute('opacity', ease(fade(t, 0.3, 1)));
      k.b.setAttribute('opacity', ease(fade(t, 1.5, 2.3)));
    },
  },
  summary(
    [
      ['＋', 'Seri', 'gerilimler toplanır', C.orange],
      ['∥', 'Paralel', 'kapasite toplanır', C.green],
      ['r', 'İç direnç', 'V = E − I·r', C.red],
    ],
    '<b>Özet:</b> Seri gerilim, paralel kapasite verir; büyük akımda pil gerilimi düşer. Uygulamada kendin dene!',
  ),
];

export const VIDEOS = {
  'l1-elektrik': { scenes: v11 },
  'l1-kisadevre': { scenes: v12 },
  'l1-multimetre': { scenes: v13 },
  'l1-direnc': { scenes: v14 },
  'l1-pil': { scenes: v15 },
};
