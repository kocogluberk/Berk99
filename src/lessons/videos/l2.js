// Seviye 2 videolu anlatımları: Ohm yasası, seri/paralel devre, gerilim bölücü, karma devre, güç ve enerji.
import { el, ease, fade, C } from '../../ui/lesson-video.js';
import { title, flow, placeFlow, battery, bulb, big, summary, mix, resistor, meterBadge, tr } from './common.js';

const LOOP = [[330, 230], [950, 230], [950, 510], [330, 510]];

// ---------------------------------------------------------------- 2.1 Ohm yasası

const v21 = [
  title('Ohm yasası', 'V = I · R', '⚖️'),
  {
    d: 11,
    cap: 'Ohm üçgeni: bulmak istediğin büyüklüğü kapat, kalan ikisi formülü verir. <b>V = I·R</b>, <b>I = V/R</b>, <b>R = V/I</b>.',
    build(g, k) {
      el(g, 'path', { d: 'M640 130 L860 470 H420 Z', fill: C.panel, stroke: C.orange, 'stroke-width': 4, 'stroke-linejoin': 'round' });
      el(g, 'line', { x1: 500, y1: 345, x2: 780, y2: 345, stroke: C.orange, 'stroke-width': 3 });
      el(g, 'line', { x1: 640, y1: 345, x2: 640, y2: 470, stroke: C.orange, 'stroke-width': 3 });
      k.V = el(g, 'text', { x: 640, y: 300, 'text-anchor': 'middle', fill: C.orange, 'font-size': 64, 'font-weight': 800 }, 'V');
      k.I = el(g, 'text', { x: 565, y: 430, 'text-anchor': 'middle', fill: C.blue, 'font-size': 56, 'font-weight': 800 }, 'I');
      k.R = el(g, 'text', { x: 715, y: 430, 'text-anchor': 'middle', fill: C.red, 'font-size': 56, 'font-weight': 800 }, 'R');
      k.hand = el(g, 'circle', { r: 52, fill: 'rgba(250,250,250,0.18)', stroke: C.text, 'stroke-width': 3, opacity: 0 });
      k.f = el(g, 'text', { x: 1040, y: 320, 'text-anchor': 'middle', fill: C.text, 'font-size': 46, 'font-weight': 700, 'font-family': 'JetBrains Mono, monospace' });
    },
    draw(t, g, k) {
      const steps = [[640, 280, 'V = I · R'], [565, 410, 'I = V / R'], [715, 410, 'R = V / I']];
      const i = Math.min(2, Math.floor(Math.max(0, t - 1) / 3.2));
      const a = t > 1 ? ease(fade((t - 1) % 3.2, 0, 0.5)) : 0;
      const [x, y, f] = steps[i];
      k.hand.setAttribute('cx', x);
      k.hand.setAttribute('cy', y);
      k.hand.setAttribute('opacity', a);
      k.f.textContent = t > 1 ? f : '';
      k.f.setAttribute('opacity', a);
    },
  },
  {
    d: 12,
    dy: -60,
    cap: '<b>R sabitken</b> gerilimi artırırsan akım da aynı oranda artar: 1 kΩ’da 3 V → 3 mA, 6 V → 6 mA, 9 V → 9 mA.',
    build(g, k) {
      el(g, 'path', { d: 'M560 230 H330 V510 H950 V230 H720', fill: 'none', stroke: C.wire, 'stroke-width': 7, 'stroke-linejoin': 'round' });
      resistor(g, 640, 230, '1 kΩ');
      el(g, 'line', { x1: 590, y1: 230, x2: 560, y2: 230, stroke: C.wire, 'stroke-width': 7 });
      el(g, 'line', { x1: 690, y1: 230, x2: 720, y2: 230, stroke: C.wire, 'stroke-width': 7 });
      el(g, 'rect', { x: 290, y: 320, width: 80, height: 100, rx: 10, fill: C.panel, stroke: C.orange, 'stroke-width': 4 });
      k.bat2 = el(g, 'text', { x: 330, y: 380, 'text-anchor': 'middle', fill: C.orange, 'font-size': 26, 'font-weight': 700 });
      k.m = meterBadge(g, 950, 370);
      k.d = flow(g, LOOP, 30);
      k.note = big(g, 640, 390, 34, C.blue);
    },
    draw(t, g, k) {
      const V = t < 4 ? 3 : t < 8 ? 6 : 9;
      k.bat2.textContent = `${V} V`;
      k.m.read.textContent = `${V} mA`;
      const sp = V * 0.035;
      placeFlow(k.d, LOOP, sp * t);
      k.note.textContent = `I = ${V} V / 1 kΩ = ${V} mA`;
    },
  },
  {
    d: 12,
    dy: -60,
    cap: '<b>V sabitken</b> direnci büyütürsen akım küçülür: 9 V’ta 1 kΩ → 9 mA, 3 kΩ → 3 mA. Akım dirençle <b>ters orantılıdır</b>.',
    build(g, k) {
      el(g, 'path', { d: 'M560 230 H330 V510 H950 V230 H720', fill: 'none', stroke: C.wire, 'stroke-width': 7, 'stroke-linejoin': 'round' });
      k.r = resistor(g, 640, 230, '');
      k.rl = el(g, 'text', { x: 640, y: 200, 'text-anchor': 'middle', fill: C.red, 'font-size': 28, 'font-weight': 700 });
      el(g, 'line', { x1: 590, y1: 230, x2: 560, y2: 230, stroke: C.wire, 'stroke-width': 7 });
      el(g, 'line', { x1: 690, y1: 230, x2: 720, y2: 230, stroke: C.wire, 'stroke-width': 7 });
      battery(g, 330, 370, '9 V');
      k.m = meterBadge(g, 950, 370);
      k.d = flow(g, LOOP, 30);
      k.note = big(g, 640, 390, 34, C.blue);
    },
    draw(t, g, k) {
      const R = t < 4 ? 1 : t < 8 ? 2 : 3;
      k.rl.textContent = `${R} kΩ`;
      k.r.body.setAttribute('stroke-width', 3 + R * 1.5);
      k.r.body.setAttribute('stroke', R === 1 ? C.text : R === 2 ? C.amber : C.red);
      const I = 9 / R;
      k.m.read.textContent = `${tr(I, I % 1 ? 1 : 0)} mA`;
      placeFlow(k.d, LOOP, I * 0.035 * t);
      k.note.textContent = `I = 9 V / ${R} kΩ = ${tr(I, I % 1 ? 1 : 0)} mA`;
    },
  },
  {
    d: 12,
    cap: 'Akımı gerilime karşı çizersek <b>düz bir çizgi</b> elde ederiz: bu parça <b>omiktir</b>. Çizginin eğimi 1/R’dir; dik çizgi = küçük direnç.',
    build(g, k) {
      const X0 = 300, Y0 = 520, Wd = 640, Hd = 380;
      k.ax = { X0, Y0, Wd, Hd };
      el(g, 'line', { x1: X0, y1: Y0, x2: X0 + Wd, y2: Y0, stroke: C.muted, 'stroke-width': 3 });
      el(g, 'line', { x1: X0, y1: Y0, x2: X0, y2: Y0 - Hd, stroke: C.muted, 'stroke-width': 3 });
      el(g, 'text', { x: X0 + Wd, y: Y0 + 62, 'text-anchor': 'end', fill: C.muted, 'font-size': 26 }, 'Gerilim V (V)');
      el(g, 'text', { x: X0 - 20, y: Y0 - Hd - 14, fill: C.muted, 'font-size': 26 }, 'Akım I (mA)');
      for (let v = 3; v <= 9; v += 3) el(g, 'text', { x: X0 + (v / 10) * Wd, y: Y0 + 30, 'text-anchor': 'middle', fill: C.muted, 'font-size': 20 }, String(v));
      k.l1 = el(g, 'path', { fill: 'none', stroke: C.blue, 'stroke-width': 6, 'stroke-linecap': 'round' });
      k.l2 = el(g, 'path', { fill: 'none', stroke: C.red, 'stroke-width': 6, 'stroke-linecap': 'round' });
      k.t1 = el(g, 'text', { fill: C.blue, 'font-size': 26, 'font-weight': 700 }, 'R = 1 kΩ (dik)');
      k.t2 = el(g, 'text', { fill: C.red, 'font-size': 26, 'font-weight': 700 }, 'R = 3 kΩ (yatık)');
      k.dots = [3, 6, 9].map(() => el(g, 'circle', { r: 8, fill: C.blue, opacity: 0 }));
    },
    draw(t, g, k) {
      const { X0, Y0, Wd, Hd } = k.ax;
      const P = (v, i) => [X0 + (v / 10) * Wd, Y0 - (i / 10) * Hd];
      const a = ease(fade(t, 0.5, 4));
      const b = ease(fade(t, 5, 8.5));
      const [x1, y1] = P(9 * a, 9 * a);
      const [x2, y2] = P(10 * b, (10 / 3) * b);
      k.l1.setAttribute('d', `M${X0} ${Y0} L${x1} ${y1}`);
      k.l2.setAttribute('d', `M${X0} ${Y0} L${x2} ${y2}`);
      k.t1.setAttribute('x', x1 + 14);
      k.t1.setAttribute('y', y1);
      k.t1.setAttribute('opacity', a);
      k.t2.setAttribute('x', x2 - 210);
      k.t2.setAttribute('y', y2 - 16);
      k.t2.setAttribute('opacity', b);
      k.dots.forEach((d, i) => {
        const v = (i + 1) * 3;
        const [x, y] = P(v, v);
        d.setAttribute('cx', x);
        d.setAttribute('cy', y);
        d.setAttribute('opacity', a * 9 >= v ? 1 : 0);
      });
    },
  },
  {
    d: 9,
    cap: 'Pratik kısayol: akımı <b>mA</b>, direnci <b>kΩ</b> yazarsan sonuç doğrudan <b>volt</b> çıkar: 2 mA × 4,7 kΩ = 9,4 V.',
    build(g, k) {
      k.a = big(g, 640, 300, 60, C.text);
      k.b = big(g, 640, 400, 34, C.muted);
    },
    draw(t, g, k) {
      k.a.textContent = t < 3 ? 'mA × kΩ = V' : '2 mA × 4,7 kΩ = 9,4 V';
      k.a.setAttribute('fill', t < 3 ? C.orange : C.text);
      k.b.textContent = t < 3 ? '(10⁻³ × 10³ = 1)' : '0,002 A × 4700 Ω = 9,4 V ✓';
      k.b.setAttribute('opacity', ease(fade(t, 0.8, 1.6)));
    },
  },
  summary(
    [
      ['V', 'V = I · R', 'iki büyüklük → üçüncüsü', C.orange],
      ['↗', 'R sabit', 'V ↑ → I ↑ (doğru orantı)', C.blue],
      ['↘', 'V sabit', 'R ↑ → I ↓ (ters orantı)', C.red],
    ],
    '<b>Özet:</b> Ohm yasası elektroniğin temelidir. Uygulamada gerilimi ve direnci değiştirip akımı ölç!',
  ),
];

// ---------------------------------------------------------------- 2.2 Seri devre ve KGY

const v22 = [
  title('Seri devre', 'Kirchhoff gerilim yasası (KGY)', '🔗'),
  {
    d: 11,
    dy: -60,
    cap: 'Seri devrede akımın gidebileceği <b>tek bir yol</b> vardır: devrenin her noktasındaki ampermetre <b>aynı akımı</b> gösterir.',
    build(g, k) {
      el(g, 'path', { d: 'M330 230 H950 V510 H330 Z', fill: 'none', stroke: C.wire, 'stroke-width': 7, 'stroke-linejoin': 'round' });
      battery(g, 330, 370, '9 V');
      resistor(g, 520, 230, '1 kΩ');
      resistor(g, 780, 230, '2 kΩ');
      k.ms = [[640, 230], [950, 370], [640, 510]].map(([x, y]) => meterBadge(g, x, y));
      k.d = flow(g, LOOP, 34);
    },
    draw(t, g, k) {
      placeFlow(k.d, LOOP, 0.1 * t);
      k.ms.forEach((m, i) => {
        const a = ease(fade(t, 1 + i * 1.2, 1.8 + i * 1.2));
        m.gg.setAttribute('opacity', a);
        m.read.textContent = '3 mA';
      });
    },
  },
  {
    d: 10,
    dy: -60,
    cap: 'Seri dirençler <b>toplanır</b>: R_eş = R₁ + R₂ = 1 kΩ + 2 kΩ = <b>3 kΩ</b>. Akım = 9 V / 3 kΩ = 3 mA.',
    build(g, k) {
      k.r1 = resistor(g, 520, 330, '1 kΩ');
      k.r2 = resistor(g, 760, 330, '2 kΩ');
      k.plus = big(g, 640, 345, 44, C.orange);
      k.plus.textContent = '+';
      k.eq = big(g, 640, 470, 48, C.orange);
    },
    draw(t, g, k) {
      const m = ease(fade(t, 2, 5));
      k.r1.gg.setAttribute('transform', `translate(${520 + 120 * m} 330)`);
      k.r1.lab.setAttribute('x', 520 + 120 * m);
      k.r2.gg.setAttribute('transform', `translate(${760 - 120 * m} 330)`);
      k.r2.lab.setAttribute('x', 760 - 120 * m);
      k.r1.lab.setAttribute('opacity', 1 - m);
      k.r2.lab.setAttribute('opacity', 1 - m);
      k.plus.setAttribute('opacity', 1 - m);
      k.eq.textContent = m > 0.95 ? 'R_eş = 3 kΩ' : '';
    },
  },
  {
    d: 13,
    dy: -40,
    cap: 'Kaynağın gerilimi dirençlere <b>paylaşılır</b>; büyük direnç büyük pay alır. Payların toplamı kaynağa eşittir: <b>3 V + 6 V = 9 V</b> (KGY).',
    build(g, k) {
      const bar = (x, label, color) => {
        el(g, 'rect', { x, y: 180, width: 120, height: 360, rx: 10, fill: 'none', stroke: C.dim, 'stroke-width': 3 });
        const fill = el(g, 'rect', { x, y: 540, width: 120, height: 0, rx: 10, fill: color });
        const val = el(g, 'text', { x: x + 60, y: 160, 'text-anchor': 'middle', fill: color, 'font-size': 30, 'font-weight': 700 });
        el(g, 'text', { x: x + 60, y: 580, 'text-anchor': 'middle', fill: C.muted, 'font-size': 24 }, label);
        return { fill, val };
      };
      k.b1 = bar(380, 'R₁ = 1 kΩ', C.blue);
      k.b2 = bar(580, 'R₂ = 2 kΩ', C.red);
      k.b3 = bar(800, 'Pil', C.orange);
      k.eq = big(g, 640, 120, 36, C.green);
    },
    draw(t, g, k) {
      const set = (b, v, a) => {
        const h = (v / 9) * 360 * a;
        b.fill.setAttribute('y', 540 - h);
        b.fill.setAttribute('height', h);
        b.val.textContent = a > 0.05 ? `${tr(v * a, 1)} V` : '';
      };
      set(k.b3, 9, ease(fade(t, 0.3, 1.5)));
      set(k.b1, 3, ease(fade(t, 2, 4)));
      set(k.b2, 6, ease(fade(t, 4, 6)));
      k.eq.textContent = t > 7 ? 'V₁ + V₂ = 3 + 6 = 9 V = V_pil ✓' : '';
    },
  },
  {
    d: 10,
    dy: -60,
    cap: 'Seri devrenin zayıf yanı: <b>bir parça koparsa</b> tek yol kesilir ve <b>tüm devre durur</b> (eski yılbaşı ampulleri gibi).',
    build(g, k) {
      el(g, 'path', { d: 'M330 230 H950 V510 H330 Z', fill: 'none', stroke: C.wire, 'stroke-width': 7, 'stroke-linejoin': 'round' });
      battery(g, 330, 370, '9 V');
      k.b = [500, 640, 780].map((x) => bulb(g, x, 230));
      k.cut = el(g, 'path', { d: 'M620 205 l40 50 M660 205 l-40 50', stroke: C.red, 'stroke-width': 8, opacity: 0 });
      k.d = flow(g, LOOP, 30);
    },
    draw(t, g, k) {
      const broken = t > 4;
      k.cut.setAttribute('opacity', ease(fade(t, 4, 4.4)));
      k.b.forEach((b, i) => b.set(broken ? 0 : 1, t + i));
      placeFlow(k.d, LOOP, broken ? 0 : 0.12 * t, broken ? 0.25 : 1);
    },
  },
  summary(
    [
      ['＝', 'Akım', 'her noktada aynı', C.blue],
      ['＋', 'R_eş', 'R₁ + R₂ + …', C.orange],
      ['Σ', 'KGY', 'gerilimler toplamı = kaynak', C.green],
    ],
    '<b>Özet:</b> Seri devrede akım tek yoldan akar, gerilim paylaşılır. Uygulamada payları voltmetreyle ölç!',
  ),
];

// ---------------------------------------------------------------- 2.3 Paralel devre ve KAY

const PAR = {
  // ana hat ve kollar: üst ray y=200, alt ray y=520, kollar x = 560 / 760 / 960
  build(g, k, n = 2) {
    el(g, 'path', { d: 'M300 200 H960 M300 520 H960', fill: 'none', stroke: C.wire, 'stroke-width': 7 });
    el(g, 'line', { x1: 300, y1: 200, x2: 300, y2: 520, stroke: C.wire, 'stroke-width': 7 });
    battery(g, 300, 360, '9 V');
    k.arms = [560, 760, 960].slice(0, n).map((x) => {
      el(g, 'line', { x1: x, y1: 200, x2: x, y2: 520, stroke: C.wire, 'stroke-width': 7 });
      return x;
    });
  },
};

const v23 = [
  title('Paralel devre', 'Kirchhoff akım yasası (KAY)', '🔀'),
  {
    d: 12,
    dy: -50,
    cap: 'Paralel devrede akım <b>düğümde ayrılır</b> ve sonra yeniden birleşir. Düğüme giren akım = çıkan akımların toplamı: <b>9 mA = 3 mA + 6 mA</b>.',
    build(g, k) {
      PAR.build(g, k, 2);
      resistor(g, 560, 360, '3 kΩ', { vertical: true });
      resistor(g, 760, 360, '1,5 kΩ', { vertical: true });
      k.main = [[300, 200], [560, 200], [560, 520], [300, 520]];
      k.a1 = [[560, 200], [560, 520]];
      k.a2 = [[560, 200], [760, 200], [760, 520], [560, 520]];
      k.d0 = flow(g, k.main, 16);
      k.d2 = flow(g, k.a2, 16, { color: C.amber });
      k.node = el(g, 'circle', { cx: 560, cy: 200, r: 14, fill: C.orange });
      k.t0 = el(g, 'text', { x: 430, y: 180, 'text-anchor': 'middle', fill: C.blue, 'font-size': 28, 'font-weight': 700 }, '9 mA →');
      k.t1 = el(g, 'text', { x: 520, y: 290, 'text-anchor': 'end', fill: C.blue, 'font-size': 26, 'font-weight': 700 }, '3 mA ↓');
      k.t2 = el(g, 'text', { x: 800, y: 290, fill: C.amber, 'font-size': 26, 'font-weight': 700 }, '↓ 6 mA');
      k.eq = big(g, 640, 600, 32, C.green);
    },
    draw(t, g, k) {
      placeFlow(k.d0, k.main, 0.12 * t);
      placeFlow(k.d2, k.a2, 0.1 * t);
      [k.t0, k.t1, k.t2].forEach((x, i) => x.setAttribute('opacity', ease(fade(t, 1.5 + i, 2.2 + i))));
      k.node.setAttribute('r', 14 + 4 * Math.sin(t * 4));
      k.eq.textContent = t > 6 ? 'Giren = çıkan: 9 = 3 + 6 ✓' : '';
    },
  },
  {
    d: 10,
    dy: -50,
    cap: 'Her kol kaynağın iki ucuna doğrudan bağlıdır: paralel kolların hepsinde gerilim <b>aynıdır</b> (burada 9 V).',
    build(g, k) {
      PAR.build(g, k, 3);
      k.ms = k.arms.map((x) => meterBadge(g, x, 360, 'V', C.orange));
    },
    draw(t, g, k) {
      k.ms.forEach((m, i) => {
        m.gg.setAttribute('opacity', ease(fade(t, 1 + i * 1.2, 1.8 + i * 1.2)));
        m.read.textContent = '9 V';
      });
    },
  },
  {
    d: 13,
    dy: -50,
    cap: 'Her yeni kol, akıma <b>yeni bir yol</b> açar: toplam akım artar, <b>eşdeğer direnç azalır</b> ve hep en küçük koldan da küçüktür.',
    build(g, k) {
      PAR.build(g, k, 3);
      k.rs = k.arms.map((x) => {
        const r = resistor(g, x, 360, '3 kΩ', { vertical: true });
        r.gg.setAttribute('opacity', 0);
        r.lab.setAttribute('opacity', 0);
        return r;
      });
      k.m = meterBadge(g, 430, 200, 'A', C.green, 44);
      k.req = el(g, 'text', { x: 640, y: 600, 'text-anchor': 'middle', fill: C.orange, 'font-size': 32, 'font-weight': 700, 'font-family': 'JetBrains Mono, monospace' });
    },
    draw(t, g, k) {
      let n = 0;
      k.rs.forEach((r, i) => {
        const a = ease(fade(t, 0.5 + i * 3.5, 1.2 + i * 3.5));
        r.gg.setAttribute('opacity', a);
        r.lab.setAttribute('opacity', a);
        if (a > 0.9) n++;
      });
      n = Math.max(1, n);
      k.m.read.textContent = `${3 * n} mA`;
      k.req.textContent = `${n} kol → R_eş = 3 kΩ / ${n} = ${tr(3 / n, n === 3 ? 0 : 1)} kΩ`;
    },
  },
  {
    d: 10,
    dy: -50,
    cap: 'Kollar birbirinden <b>bağımsızdır</b>: bir lamba bozulsa bile diğerleri yanmaya devam eder. Evlerdeki prizler ve lambalar paralel bağlıdır.',
    build(g, k) {
      PAR.build(g, k, 3);
      k.b = k.arms.map((x) => bulb(g, x, 360));
      k.cut = el(g, 'path', { d: 'M740 250 l40 40 M780 250 l-40 40', stroke: C.red, 'stroke-width': 8, opacity: 0 });
    },
    draw(t, g, k) {
      const broken = t > 4;
      k.cut.setAttribute('opacity', ease(fade(t, 4, 4.4)));
      k.b.forEach((b, i) => b.set(broken && i === 1 ? 0 : 1, t + i));
    },
  },
  summary(
    [
      ['∥', 'Gerilim', 'her kolda aynı', C.orange],
      ['Σ', 'KAY', 'giren akım = çıkan akımlar', C.blue],
      ['÷', 'R_eş', '1/R_eş = 1/R₁ + 1/R₂ + …', C.green],
    ],
    '<b>Özet:</b> Paralel kollarda gerilim aynı, akım paylaşılır. Uygulamada kol ekleyip toplam akımı izle!',
  ),
];

// ---------------------------------------------------------------- 2.4 Gerilim bölücü

const v24 = [
  title('Gerilim bölücü', 'Vç = Vg · R₂ / (R₁ + R₂)', '➗'),
  {
    d: 12,
    cap: 'İki seri direncin ortasından gerilim alırsak <b>daha küçük</b> bir gerilim elde ederiz. 9 V, R₁ = R₂ = 10 kΩ → çıkış <b>4,5 V</b>.',
    build(g, k) {
      el(g, 'line', { x1: 500, y1: 130, x2: 500, y2: 560, stroke: C.wire, 'stroke-width': 7 });
      el(g, 'text', { x: 470, y: 140, 'text-anchor': 'end', fill: C.orange, 'font-size': 30, 'font-weight': 700 }, '9 V');
      el(g, 'text', { x: 470, y: 565, 'text-anchor': 'end', fill: C.muted, 'font-size': 30, 'font-weight': 700 }, '0 V');
      k.r1 = resistor(g, 500, 240, 'R₁', { vertical: true });
      k.r2 = resistor(g, 500, 450, 'R₂', { vertical: true });
      k.r1v = el(g, 'text', { x: 560, y: 250, fill: C.muted, 'font-size': 24 });
      k.r2v = el(g, 'text', { x: 560, y: 460, fill: C.muted, 'font-size': 24 });
      el(g, 'line', { x1: 500, y1: 345, x2: 720, y2: 345, stroke: C.wire, 'stroke-width': 7 });
      el(g, 'circle', { cx: 500, cy: 345, r: 10, fill: C.orange });
      k.out = el(g, 'text', { x: 740, y: 356, fill: C.green, 'font-size': 40, 'font-weight': 800 });
      k.f = el(g, 'text', { x: 900, y: 200, 'text-anchor': 'middle', fill: C.text, 'font-size': 26, 'font-family': 'JetBrains Mono, monospace' });
    },
    draw(t, g, k) {
      const R2 = t < 6 ? 10 : 10 + 10 * ease(fade(t, 6, 8));
      const R1 = 10;
      const V = (9 * R2) / (R1 + R2);
      k.r1v.textContent = `${R1} kΩ`;
      k.r2v.textContent = `${Math.round(R2)} kΩ`;
      k.out.textContent = `Vç = ${tr(V, 1)} V`;
      k.f.textContent = `9 × ${Math.round(R2)} / (${R1} + ${Math.round(R2)})`;
      k.f.setAttribute('opacity', ease(fade(t, 2, 3)));
    },
  },
  {
    d: 12,
    cap: '<b>Potansiyometre</b> ayarlı bir gerilim bölücüdür: silici (orta uç) kaydıkça R₁ ve R₂ değişir, çıkış 0 V ile 9 V arasında ayarlanır.',
    build(g, k) {
      el(g, 'rect', { x: 340, y: 300, width: 600, height: 50, rx: 25, fill: '#3b2a12', stroke: C.copper, 'stroke-width': 4 });
      el(g, 'text', { x: 330, y: 335, 'text-anchor': 'end', fill: C.orange, 'font-size': 28, 'font-weight': 700 }, '9 V');
      el(g, 'text', { x: 950, y: 335, fill: C.muted, 'font-size': 28, 'font-weight': 700 }, '0 V');
      k.w = el(g, 'path', { fill: C.orange });
      k.line = el(g, 'line', { y1: 260, y2: 180, stroke: C.orange, 'stroke-width': 5 });
      k.out = el(g, 'text', { y: 160, 'text-anchor': 'middle', fill: C.green, 'font-size': 40, 'font-weight': 800 });
      k.pos = el(g, 'text', { x: 640, y: 440, 'text-anchor': 'middle', fill: C.muted, 'font-size': 28 });
    },
    draw(t, g, k) {
      const p = 0.5 + 0.45 * Math.sin((t - 1) * 0.8);
      const x = 340 + 600 * p;
      k.w.setAttribute('d', `M${x - 18} 260 h36 l-18 34 z`);
      k.line.setAttribute('x1', x);
      k.line.setAttribute('x2', x);
      k.out.setAttribute('x', x);
      k.out.textContent = `${tr(9 * (1 - p), 1)} V`;
      k.pos.textContent = `silici konumu: %${Math.round(p * 100)}`;
    },
  },
  {
    d: 12,
    cap: 'Çıkışa bir <b>yük</b> bağlanınca yük R₂’ye paralel olur ve çıkış <b>düşer</b>. Kural: yük direnci R₂’den <b>en az 10 kat</b> büyük olmalı.',
    build(g, k) {
      el(g, 'line', { x1: 500, y1: 130, x2: 500, y2: 560, stroke: C.wire, 'stroke-width': 7 });
      el(g, 'text', { x: 470, y: 140, 'text-anchor': 'end', fill: C.orange, 'font-size': 30, 'font-weight': 700 }, '9 V');
      resistor(g, 500, 240, 'R₁ 10 kΩ', { vertical: true });
      resistor(g, 500, 450, 'R₂ 10 kΩ', { vertical: true });
      el(g, 'line', { x1: 500, y1: 345, x2: 800, y2: 345, stroke: C.wire, 'stroke-width': 7 });
      el(g, 'line', { x1: 500, y1: 560, x2: 800, y2: 560, stroke: C.wire, 'stroke-width': 7 });
      k.load = resistor(g, 800, 450, '', { vertical: true, color: C.red });
      k.ll = el(g, 'text', { x: 840, y: 455, fill: C.red, 'font-size': 26, 'font-weight': 700 });
      k.out = el(g, 'text', { x: 640, y: 325, 'text-anchor': 'middle', fill: C.green, 'font-size': 38, 'font-weight': 800 });
      k.ok = el(g, 'text', { x: 1000, y: 300, 'text-anchor': 'middle', 'font-size': 28, 'font-weight': 700 });
    },
    draw(t, g, k) {
      const RL = t < 5 ? 10 : 100;
      const par = (10 * RL) / (10 + RL);
      const V = (9 * par) / (10 + par);
      k.ll.textContent = `yük ${RL} kΩ`;
      k.out.textContent = `Vç = ${tr(V, 2)} V`;
      k.ok.textContent = RL >= 100 ? '✓ 10× kuralı' : '✗ çıkış düştü';
      k.ok.setAttribute('fill', RL >= 100 ? C.green : C.red);
    },
  },
  summary(
    [
      ['➗', 'Bölücü', 'Vç = Vg·R₂/(R₁+R₂)', C.orange],
      ['🎛', 'Potansiyometre', 'ayarlı bölücü', C.blue],
      ['⚠', 'Yük', 'R_yük ≥ 10 · R₂', C.red],
    ],
    '<b>Özet:</b> Bölücüler ölçüm ve sinyal içindir; güç beslemek için regülatör kullanılır. Uygulamada 3,3 V elde et!',
  ),
];

// ---------------------------------------------------------------- 2.5 Karma devre

const v25 = [
  title('Karma devre çözümü', 'Sadeleştir → çöz → geri dön → sağla', '🧩'),
  {
    d: 14,
    cap: '<b>1. adım — sadeleştir:</b> paralel R₂ ∥ R₃ = 6 kΩ ∥ 3 kΩ = <b>2 kΩ</b>. Sonra seri R₁ ile toplanır: 1 kΩ + 2 kΩ = <b>3 kΩ</b>.',
    build(g, k) {
      k.full = el(g, 'g');
      el(k.full, 'path', { d: 'M260 200 H700 M700 200 V520 M260 520 H900 M900 200 V520 M700 200 H900', fill: 'none', stroke: C.wire, 'stroke-width': 6 });
      el(k.full, 'line', { x1: 260, y1: 200, x2: 260, y2: 520, stroke: C.wire, 'stroke-width': 6 });
      battery(k.full, 260, 360, '9 V');
      resistor(k.full, 470, 200, 'R₁ 1 kΩ');
      k.p = el(k.full, 'g');
      resistor(k.p, 700, 360, 'R₂ 6 kΩ', { vertical: true });
      resistor(k.p, 900, 360, 'R₃ 3 kΩ', { vertical: true });
      k.p2 = el(g, 'g', { opacity: 0 });
      resistor(k.p2, 800, 360, '2 kΩ', { vertical: true, color: C.orange });
      k.eq = big(g, 640, 120, 36, C.orange);
    },
    draw(t, g, k) {
      const a = ease(fade(t, 3, 5));
      k.p.setAttribute('opacity', 1 - a);
      k.p2.setAttribute('opacity', a);
      const b = ease(fade(t, 8, 10));
      k.full.setAttribute('opacity', 1 - b * 0.7);
      k.eq.textContent = t < 5 ? '6 · 3 / (6 + 3) = 2 kΩ' : b > 0.5 ? 'R_toplam = 1 + 2 = 3 kΩ' : '6 ∥ 3 = 2 kΩ';
    },
  },
  {
    d: 11,
    cap: '<b>2. adım — toplam akım:</b> I = 9 V / 3 kΩ = <b>3 mA</b>. Bu akım R₁’den geçer: V₁ = 3 mA × 1 kΩ = <b>3 V</b>.',
    build(g, k) {
      k.a = big(g, 640, 250, 48, C.blue);
      k.b = big(g, 640, 360, 44, C.text);
      k.c = big(g, 640, 460, 36, C.muted);
    },
    draw(t, g, k) {
      k.a.textContent = 'I = 9 V / 3 kΩ = 3 mA';
      k.a.setAttribute('opacity', ease(fade(t, 0.5, 1.5)));
      k.b.textContent = 'V₁ = 3 mA × 1 kΩ = 3 V';
      k.b.setAttribute('opacity', ease(fade(t, 3.5, 4.5)));
      k.c.textContent = 'Paralel kısmın gerilimi = 9 − 3 = 6 V';
      k.c.setAttribute('opacity', ease(fade(t, 6.5, 7.5)));
    },
  },
  {
    d: 12,
    cap: '<b>3. adım — geri dön:</b> paralel kolların ikisinde de 6 V var. I₂ = 6 V / 6 kΩ = <b>1 mA</b>, I₃ = 6 V / 3 kΩ = <b>2 mA</b>.',
    build(g, k) {
      el(g, 'path', { d: 'M400 180 H880 M400 540 H880', fill: 'none', stroke: C.wire, 'stroke-width': 6 });
      el(g, 'line', { x1: 520, y1: 180, x2: 520, y2: 540, stroke: C.wire, 'stroke-width': 6 });
      el(g, 'line', { x1: 760, y1: 180, x2: 760, y2: 540, stroke: C.wire, 'stroke-width': 6 });
      resistor(g, 520, 360, 'R₂ 6 kΩ', { vertical: true });
      resistor(g, 760, 360, 'R₃ 3 kΩ', { vertical: true });
      el(g, 'text', { x: 380, y: 190, 'text-anchor': 'end', fill: C.orange, 'font-size': 28, 'font-weight': 700 }, '6 V');
      k.i2 = el(g, 'text', { x: 500, y: 280, 'text-anchor': 'end', fill: C.blue, 'font-size': 30, 'font-weight': 700 }, '1 mA ↓');
      k.i3 = el(g, 'text', { x: 790, y: 280, fill: C.blue, 'font-size': 30, 'font-weight': 700 }, '↓ 2 mA');
      k.d2 = flow(g, null, 6);
      k.d3 = flow(g, null, 12);
    },
    draw(t, g, k) {
      k.i2.setAttribute('opacity', ease(fade(t, 2, 3)));
      k.i3.setAttribute('opacity', ease(fade(t, 4, 5)));
      placeFlow(k.d2, [[520, 180], [520, 540], [520, 541], [520, 181]], 0.06 * t);
      placeFlow(k.d3, [[760, 180], [760, 540], [760, 541], [760, 181]], 0.12 * t);
    },
  },
  {
    d: 9,
    cap: '<b>4. adım — sağlama:</b> KAY: 1 + 2 = 3 mA ✓. KGY: 3 V + 6 V = 9 V ✓. Simülasyon da aynı yasaları kullanır.',
    build(g, k) {
      k.l1 = big(g, 640, 300, 44, C.blue);
      k.l2 = big(g, 640, 400, 44, C.orange);
    },
    draw(t, g, k) {
      k.l1.textContent = 'KAY: I₂ + I₃ = 1 + 2 = 3 mA ✓';
      k.l1.setAttribute('opacity', ease(fade(t, 0.5, 1.5)));
      k.l2.textContent = 'KGY: V₁ + V₂ = 3 + 6 = 9 V ✓';
      k.l2.setAttribute('opacity', ease(fade(t, 2.5, 3.5)));
    },
  },
  summary(
    [
      ['1', 'Sadeleştir', 'paralel → seri → tek direnç', C.orange],
      ['2', 'Toplam akım', 'I = V / R_toplam', C.blue],
      ['3', 'Geri dön + sağla', 'KAY ve KGY ile kontrol', C.green],
    ],
    '<b>Özet:</b> Her karma devre bu dört adımla çözülür. Uygulamada sonuçlarını simülasyonla karşılaştır!',
  ),
];

// ---------------------------------------------------------------- 2.6 Güç ve enerji

const v26 = [
  title('Güç, enerji ve ısınma', 'P = V · I   ·   E = P · t', '🔥'),
  {
    d: 11,
    cap: 'Güç, saniyede harcanan enerjidir: <b>P = V · I</b> (watt). Ohm yasasıyla iki biçim daha elde edilir: <b>P = I²·R</b> ve <b>P = V²/R</b>.',
    build(g, k) {
      k.f = [['P = V · I', C.orange], ['P = I² · R', C.blue], ['P = V² / R', C.red]].map(([s, c], i) => {
        const e = big(g, 640, 230 + i * 110, 54, c);
        e.textContent = s;
        e.setAttribute('opacity', 0);
        return e;
      });
      k.ex = el(g, 'text', { x: 640, y: 580, 'text-anchor': 'middle', fill: C.muted, 'font-size': 26, 'font-family': 'JetBrains Mono, monospace' });
    },
    draw(t, g, k) {
      k.f.forEach((f, i) => f.setAttribute('opacity', ease(fade(t, 0.5 + i * 2, 1.3 + i * 2))));
      k.ex.textContent = t > 7 ? '9 V, 100 Ω → P = 81 / 100 = 0,81 W' : '';
    },
  },
  {
    d: 13,
    cap: 'Dirençte harcanan güç <b>ısıya</b> dönüşür. Güç anma gücünü aşarsa direnç ısınır, kararır ve yanar. Güvenli kural: <b>anma gücünün yarısı</b>.',
    build(g, k) {
      k.body = el(g, 'rect', { x: 500, y: 280, width: 280, height: 90, rx: 45, fill: '#d6c3a1' });
      k.heat = [0, 1, 2].map((i) => el(g, 'path', { d: `M${580 + i * 60} 260 q-15 -30 0 -60 q15 -30 0 -60`, fill: 'none', stroke: C.red, 'stroke-width': 5, opacity: 0 }));
      el(g, 'rect', { x: 380, y: 440, width: 520, height: 26, rx: 13, fill: C.dim });
      k.bar = el(g, 'rect', { x: 380, y: 440, height: 26, rx: 13, fill: C.green });
      el(g, 'line', { x1: 380 + 260, y1: 430, x2: 380 + 260, y2: 476, stroke: C.amber, 'stroke-width': 4 });
      el(g, 'text', { x: 640, y: 505, 'text-anchor': 'middle', fill: C.amber, 'font-size': 22 }, '%50 (güvenli sınır)');
      el(g, 'text', { x: 900, y: 425, 'text-anchor': 'end', fill: C.red, 'font-size': 22 }, 'anma gücü ¼ W');
      k.p = big(g, 640, 565, 36);
    },
    draw(t, g, k) {
      const P = 0.25 * 1.3 * ease(fade(t, 1, 9));
      const f = Math.min(1, P / 0.25);
      k.bar.setAttribute('width', 520 * f);
      k.bar.setAttribute('fill', f < 0.5 ? C.green : f < 1 ? C.amber : C.red);
      k.p.textContent = `P = ${tr(P, 3)} W`;
      k.p.setAttribute('fill', f < 0.5 ? C.green : f < 1 ? C.amber : C.red);
      const hot = Math.max(0, (f - 0.4) / 0.6);
      k.body.setAttribute('fill', mix('#d6c3a1', '#7f1d1d', Math.min(1, hot)));
      k.heat.forEach((h, i) => h.setAttribute('opacity', hot * (0.5 + 0.5 * Math.sin(t * 5 + i))));
    },
  },
  {
    d: 12,
    cap: '<b>Enerji = güç × zaman</b>: E = P · t. Faturadaki birim <b>kWh</b>’dir: 10 W’lık LED ampul günde 5 saat → ayda <b>1,5 kWh</b>.',
    build(g, k) {
      k.b = bulb(g, 380, 330);
      k.clock = el(g, 'g', { transform: 'translate(640 330)' });
      el(k.clock, 'circle', { r: 70, fill: C.panel, stroke: C.text, 'stroke-width': 4 });
      k.hand = el(k.clock, 'line', { x1: 0, y1: 0, x2: 0, y2: -55, stroke: C.orange, 'stroke-width': 6, 'stroke-linecap': 'round' });
      k.e = el(g, 'text', { x: 900, y: 320, 'text-anchor': 'middle', fill: C.green, 'font-size': 44, 'font-weight': 800 });
      k.f = el(g, 'text', { x: 900, y: 380, 'text-anchor': 'middle', fill: C.muted, 'font-size': 24 });
      k.calc = big(g, 640, 520, 30, C.text);
    },
    draw(t, g, k) {
      k.b.set(1, t);
      const h = 5 * 30 * ease(fade(t, 0.5, 8));
      k.hand.setAttribute('transform', `rotate(${h * 12})`);
      k.e.textContent = `${tr((10 * h) / 1000, 2)} kWh`;
      k.f.textContent = `${Math.round(h)} saat yandı`;
      k.calc.textContent = t > 8.5 ? '10 W × 5 sa × 30 gün = 1500 Wh = 1,5 kWh' : '';
    },
  },
  summary(
    [
      ['P', 'Güç', 'V·I = I²R = V²/R (W)', C.orange],
      ['🔥', 'Isınma', 'anma gücünün yarısında çalış', C.red],
      ['E', 'Enerji', 'E = P·t (kWh)', C.green],
    ],
    '<b>Özet:</b> Güç ısıya dönüşür, enerji zamanla birikir. Uygulamada direncin gücünü hesapla ve ölç!',
  ),
];

export const VIDEOS = {
  'l2-ohm': { scenes: v21 },
  'l2-seri': { scenes: v22 },
  'l2-paralel': { scenes: v23 },
  'l2-bolucu': { scenes: v24 },
  'l2-kirchhoff': { scenes: v25 },
  'l2-guc': { scenes: v26 },
};

