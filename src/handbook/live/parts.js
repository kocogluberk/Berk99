// Canlı şema parçaları: uçlar (yerel koordinat), elektriksel model, zaman davranışı, çizim.
// terms(p) → { ad: [x, y] }; stamp(ctx, p, s, dev); step(sim, p, s, dev, dt) → durum değişti mi; act(...); draw(p, s, dev, sim) → SVG.
import { cx } from './cx.js';

const RC = 0.01; // kapalı kontak (Ω)
const U0 = 230;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const fmt = (v, d = 1) => {
  const s = Number(v).toFixed(d);
  return (d ? s.replace(/\.?0+$/, '') : s).replace('.', ',').replace(/^-0$/, '0');
};
const T = (x, y, s, cls = 'hl-t', a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}" class="${cls}">${esc(s)}</text>`;
const L = (d, cls = 'hl-s') => `<path class="${cls}" d="${d}"/>`;
const R = (x, y, w, h, r = 4, cls = 'hl-b') => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const C = (x, y, r, cls = 'hl-s') => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
/** Basılabilen bölge: klavyeyle de çalışır (view.js bağlar). act: eylem; hold: basılı tutulan buton */
const hit = (inner, act, label, o = {}) =>
  `<g class="hl-hit" role="button" tabindex="0" data-act="${act}"${o.hold ? ' data-hold="1"' : ''}${o.v !== undefined ? ` data-v="${esc(o.v)}"` : ''}${o.pressed !== undefined ? ` aria-pressed="${o.pressed}"` : ''} aria-label="${esc(label)}">${inner}</g>`;

const I2 = (sim, p, a, b, r = RC) => cx.scale(cx.sub(sim.V(`${p.id}.${a}`), sim.V(`${p.id}.${b}`)), 1 / r);
const amp = (sim, p, a, b, r = RC) => cx.abs(I2(sim, p, a, b, r));
const Uab = (sim, p, a, b) => sim.U(`${p.id}.${a}`, `${p.id}.${b}`);

// ---------------------------------------------------------------- kaynaklar

const PH = [0, -120, 120];
const srcDraw = (p, s, w, names) =>
  `${R(0, 0, w, 50, 6, 'hl-b')}${T(w / 2, 14, p.label || 'Şebeke', 'hl-t hl-strong')}${T(w / 2, 26, s.on ? p.sub || '230 V 50 Hz' : p.offText || 'kesik', `hl-n${s.on ? '' : ' hl-bad'}`)}${names.map((n, i) => T(p.t0 + i * p.dt, 39, n, `hl-n hl-c-${n}`)).join('')}`;

const source = (phases) => ({
  terms: (p) => {
    const o = {};
    p.t0 ??= 18;
    p.dt ??= 30;
    [...(phases === 1 ? ['L'] : ['L1', 'L2', 'L3']), 'N', ...(p.noPE ? [] : ['PE'])].forEach((n, i) => (o[n] = [p.t0 + i * p.dt, 50]));
    return o;
  },
  init: () => ({ on: true }),
  stamp(ctx, p, s) {
    const S = `${p.id}._S`;
    ctx.r(S, 'E', 1);
    if (s.on) {
      const names = phases === 1 ? ['L'] : ['L1', 'L2', 'L3'];
      names.forEach((n, i) => ctx.src(`${p.id}.${n}`, S, cx.polar(U0, PH[i] + (p.deg || 0)), p.zs || 0.3));
      ctx.r(`${p.id}.N`, S, 0.1);
    }
    if (!p.noPE) p.sys === 'TT' ? ctx.r(`${p.id}.PE`, 'E', p.RA || 40) : ctx.r(`${p.id}.PE`, S, 0.1);
  },
  act: (sim, p, s, _d, a) => {
    if (a !== 'supply') return;
    s.on = !s.on;
    sim.say(`${p.label || 'Şebeke'}: ${s.on ? 'enerji var' : 'enerji kesildi'}`);
  },
  draw(p, s) {
    const n = Object.keys(this.terms(p));
    const w = p.t0 * 2 + (n.length - 1) * p.dt;
    const g = srcDraw(p, s, w, n);
    return p.canCut ? hit(g, 'supply', `${p.label || 'Şebeke'}: ${s.on ? 'kes' : 'ver'}`, { pressed: s.on }) : g;
  },
});

// ---------------------------------------------------------------- koruma

const mcb = {
  terms: (p) => Object.fromEntries(Array.from({ length: p.poles || 1 }, (_, i) => [[`i${i + 1}`, [14 + i * 30, 0]], [`o${i + 1}`, [14 + i * 30, 64]]]).flat()),
  init: () => ({ on: true, trip: false, heat: 0 }),
  stamp(ctx, p, s) {
    if (s.on) for (let i = 1; i <= (p.poles || 1); i++) ctx.r(`${p.id}.i${i}`, `${p.id}.o${i}`, RC);
  },
  step(sim, p, s, _d, dt) {
    if (!s.on) return false;
    const mag = { B: 5, C: 10, D: 20 }[p.curve || 'B'];
    let Imax = 0;
    for (let i = 1; i <= (p.poles || 1); i++) Imax = Math.max(Imax, amp(sim, p, `i${i}`, `o${i}`));
    if (Imax > mag * p.In) {
      s.on = false;
      s.trip = true;
      sim.say(`${p.name || 'Sigorta'} attı: kısa devre akımı ≈ ${fmt(Imax, 0)} A`, 'bad');
      return true;
    }
    // termik açma hızlandırılmıştır (gerçekte dakikalar sürebilir)
    s.heat = Imax > 1.13 * p.In ? s.heat + (dt * ((Imax / p.In) ** 2 - 1.2)) / 4 : Math.max(0, s.heat - dt / 5);
    if (s.heat > 1) {
      s.on = false;
      s.trip = true;
      s.heat = 0;
      sim.say(`${p.name || 'Sigorta'} attı: aşırı yük (${fmt(Imax, 1)} A)`, 'bad');
      return true;
    }
    return false;
  },
  busy: (_sim, _p, s) => s.on && s.heat > 0,
  act(sim, p, s, _d, a) {
    if (a !== 'toggle') return;
    s.on = !s.on;
    s.trip = false;
    s.heat = 0;
    sim.say(`${p.name || 'Sigorta'}: ${s.on ? 'açık (enerji var)' : 'kapatıldı'}`);
  },
  draw(p, s) {
    const n = p.poles || 1;
    const w = 28 + (n - 1) * 30;
    const ly = s.on ? 22 : s.trip ? 29 : 34;
    const g = `${R(0, 6, w, 52, 4, 'hl-mod')}${R(5, 18, w - 10, 26, 3, 'hl-slot')}${R(7, ly, w - 14, 8, 2, `hl-lever ${s.on ? 'on' : s.trip ? 'trip' : 'off'}`)}${T(w / 2, 15.5, `${p.curve || 'B'}${p.In}`, 'hl-n')}${T(w / 2, 54, s.on ? 'I' : s.trip ? 'ATTI' : 'O', `hl-n${s.trip ? ' hl-bad' : ''}`)}`;
    return hit(g, 'toggle', `${p.name || 'Otomatik sigorta'} ${s.on ? 'kapat' : 'kaldır'}`, { pressed: s.on });
  },
};

const rcd = {
  terms: () => ({ L: [16, 0], N: [48, 0], L2: [16, 70], N2: [48, 70] }),
  init: () => ({ on: true, trip: false, test: 0, bypass: false }),
  stamp(ctx, p, s) {
    if (s.on) {
      ctx.r(`${p.id}.L`, `${p.id}.L2`, RC);
      ctx.r(`${p.id}.N`, `${p.id}.N2`, RC);
      if (s.test > 0) ctx.r(`${p.id}.L2`, `${p.id}.N`, 4000);
    }
  },
  residual: (sim, p) => cx.abs(cx.add(I2(sim, p, 'L', 'L2'), I2(sim, p, 'N', 'N2'))),
  step(sim, p, s, _d, dt) {
    let ch = false;
    if (s.test > 0) {
      s.test -= dt;
      if (s.test <= 0) ch = true;
    }
    if (!s.on || s.bypass) return ch;
    const ir = this.residual(sim, p);
    if (ir >= 0.75 * (p.IdN || 0.03)) {
      s.on = false;
      s.trip = true;
      s.test = 0;
      sim.say(`Kaçak akım rölesi açtı: fark akımı ${fmt(ir * 1000, 0)} mA`, 'bad');
      return true;
    }
    return ch;
  },
  busy: (_sim, _p, s) => s.test > 0,
  act(sim, _p, s, _d, a) {
    if (a === 'toggle') {
      s.on = !s.on;
      s.trip = false;
      sim.say(`Kaçak akım rölesi: ${s.on ? 'kaldırıldı' : 'kapatıldı'}`);
    }
    if (a === 'test') s.test = 0.2;
  },
  draw(p, s) {
    const ly = s.on ? 22 : s.trip ? 29 : 34;
    return `${hit(`${R(0, 6, 64, 58, 4, 'hl-mod')}${R(6, 18, 24, 26, 3, 'hl-slot')}${R(8, ly, 20, 8, 2, `hl-lever ${s.on ? 'on' : s.trip ? 'trip' : 'off'}`)}${T(32, 15.5, `RCD ${fmt((p.IdN || 0.03) * 1000, 0)} mA`, 'hl-n')}${T(32, 59, s.bypass ? 'KÖPRÜLÜ' : s.on ? 'I' : s.trip ? 'ATTI' : 'O', `hl-n${s.trip || s.bypass ? ' hl-bad' : ''}`)}`, 'toggle', `Kaçak akım rölesi ${s.on ? 'kapat' : 'kaldır'}`, { pressed: s.on })}${hit(`${R(36, 21, 20, 18, 3, 'hl-test')}${T(46, 34, 'T', 'hl-t hl-strong')}`, 'test', 'Test butonu')}`;
  },
};

// ---------------------------------------------------------------- anahtarlar

const rocker = (x, y, w, h, on) =>
  `${R(x, y, w, h, 5, 'hl-rock')}<rect class="hl-press" x="${x + 2}" y="${on ? y + h / 2 : y + 2}" width="${w - 4}" height="${h / 2 - 2}" rx="4"/>${C(x + w / 2, on ? y + h * 0.75 : y + h * 0.25, 2, on ? 'hl-led on' : 'hl-led')}`;
const pt = (x, y) => C(x, y, 2.4, 'hl-d');

const sw1 = {
  terms: () => ({ L: [16, 0], 1: [56, 0] }),
  init: () => ({ on: false }),
  stamp: (ctx, p, s) => s.on && !s.open && ctx.r(`${p.id}.L`, `${p.id}.1`, RC),
  act(sim, p, s, _d, a) {
    if (a === 'toggle') s.on = !s.on;
  },
  draw(p, s) {
    return `${R(0, 8, 72, 84, 10)}${L('M16 0 V26 M56 0 V26')}${L(s.on ? 'M16 26 H56' : 'M16 26 L51 13', 'hl-s hl-arm')}${pt(16, 26)}${pt(56, 26)}${hit(rocker(14, 40, 44, 42, s.on), 'toggle', `${p.label || 'Anahtar'} ${s.on ? 'kapat' : 'aç'}`, { pressed: s.on })}${p.label ? T(36, 104, p.label) : ''}`;
  },
};

const sw2 = {
  terms: () => ({ L: [16, 0], 1: [46, 0], 2: [76, 0] }),
  init: () => ({ a: false, b: false }),
  stamp(ctx, p, s) {
    if (s.a && !s.openA) ctx.r(`${p.id}.L`, `${p.id}.1`, RC);
    if (s.b && !s.openB) ctx.r(`${p.id}.L`, `${p.id}.2`, RC);
  },
  act(_sim, _p, s, _d, a) {
    if (a === 'a') s.a = !s.a;
    if (a === 'b') s.b = !s.b;
  },
  draw(p, s) {
    return `${R(0, 8, 92, 84, 10)}${L('M16 0 V34 M16 20 H20 M16 34 H20 M46 0 V20 H42 M76 0 V34 H42')}${L(s.a ? 'M20 20 H42' : 'M20 20 L40 12', 'hl-s hl-arm')}${L(s.b ? 'M20 34 H42' : 'M20 34 L40 26', 'hl-s hl-arm')}${pt(20, 20)}${pt(42, 20)}${pt(20, 34)}${pt(42, 34)}${hit(rocker(10, 44, 34, 40, s.a), 'a', `Anahtar 1 ${s.a ? 'kapat' : 'aç'}`, { pressed: s.a })}${hit(rocker(48, 44, 34, 40, s.b), 'b', `Anahtar 2 ${s.b ? 'kapat' : 'aç'}`, { pressed: s.b })}${p.label ? T(46, 104, p.label) : ''}`;
  },
};

const swv = {
  terms: (p) => {
    const m = (x) => (p.mirror ? 92 - x : x);
    return { P: [m(16), 0], 1: [m(46), 0], 2: [m(76), 0] };
  },
  init: () => ({ pos: 0 }),
  stamp: (ctx, p, s) => ctx.r(`${p.id}.P`, `${p.id}.${s.pos ? 2 : 1}`, RC),
  act(_sim, _p, s, _d, a) {
    if (a === 'toggle') s.pos = s.pos ? 0 : 1;
  },
  draw(p, s) {
    const m = (x) => (p.mirror ? 92 - x : x);
    return `${R(0, 8, 92, 84, 10)}${L(`M${m(16)} 0 V27 M${m(46)} 0 V19 M${m(76)} 0 V35 H${m(46)}`)}${L(`M${m(16)} 27 L${m(46)} ${s.pos ? 35 : 19}`, 'hl-s hl-arm')}${pt(m(16), 27)}${pt(m(46), 19)}${pt(m(46), 35)}${hit(rocker(24, 44, 44, 40, !!s.pos), 'toggle', `${p.label || 'Vavien'}: konum değiştir`, { pressed: !!s.pos })}${p.label ? T(46, 104, p.label) : ''}`;
  },
};

const swx = {
  terms: () => ({ 1: [16, 0], 2: [44, 0], 4: [80, 0], 3: [108, 0] }),
  init: () => ({ pos: 0 }),
  stamp(ctx, p, s) {
    const c = s.pos ? [['1', '4'], ['2', '3']] : [['1', '3'], ['2', '4']];
    for (const [a, b] of c) ctx.r(`${p.id}.${a}`, `${p.id}.${b}`, RC);
  },
  act(_sim, _p, s, _d, a) {
    if (a === 'toggle') s.pos = s.pos ? 0 : 1;
  },
  draw(p, s) {
    return `${R(0, 8, 124, 84, 10)}${L('M16 0 V35 H44 M44 0 V19 M80 0 V19 M108 0 V35 H80')}${L(s.pos ? 'M44 35 L80 19 M44 19 L80 35' : 'M44 35 H80 M44 19 H80', 'hl-s hl-arm')}${pt(44, 19)}${pt(44, 35)}${pt(80, 19)}${pt(80, 35)}${hit(rocker(40, 44, 44, 40, !!s.pos), 'toggle', `${p.label || 'Ara anahtar'}: konum değiştir`, { pressed: !!s.pos })}${p.label ? T(62, 104, p.label) : ''}`;
  },
};

/** Duvar tipi buton (basılı tutulur) */
const push = {
  terms: () => ({ a: [14, 0], b: [46, 0] }),
  init: () => ({ on: false }),
  stamp: (ctx, p, s) => s.on && !s.open && ctx.r(`${p.id}.a`, `${p.id}.b`, RC),
  act(_sim, _p, s, _d, a) {
    s.on = a === 'down';
  },
  draw(p, s) {
    return `${R(0, 8, 60, 62, 10)}${L('M14 0 V22 M46 0 V22')}${L(s.on ? 'M10 22 H50' : 'M10 16 H50', 'hl-s hl-arm')}${pt(14, 22)}${pt(46, 22)}${hit(`${C(30, 48, 15, 'hl-rock')}${C(30, 48, s.on ? 9 : 11, `hl-cap${s.on ? ' on' : ''}`)}`, 'press', `${p.label || 'Buton'}: bas`, { hold: true, pressed: s.on })}${p.label ? T(30, 82, p.label) : ''}`;
  },
};

/** Panjur anahtarı: yukarı / aşağı; interlock varsa ikisi birden basılamaz */
const swup = {
  terms: () => ({ L: [16, 0], U: [46, 0], D: [76, 0] }),
  init: () => ({ u: false, d: false, interlock: true }),
  stamp(ctx, p, s) {
    if (s.u) ctx.r(`${p.id}.L`, `${p.id}.U`, RC);
    if (s.d) ctx.r(`${p.id}.L`, `${p.id}.D`, RC);
  },
  act(_sim, _p, s, _d, a) {
    if (a === 'up') {
      s.u = !s.u;
      if (s.u && s.interlock) s.d = false;
    }
    if (a === 'down1') {
      s.d = !s.d;
      if (s.d && s.interlock) s.u = false;
    }
  },
  draw(p, s) {
    const b = (x, on, act, lab, d) => hit(`${R(x, 44, 36, 40, 5, 'hl-rock')}${on ? R(x + 2, 46, 32, 36, 4, 'hl-press on') : ''}<path class="hl-ico${on ? ' on' : ''}" d="${d}"/>`, act, lab, { pressed: on });
    return `${R(0, 8, 92, 84, 10)}${L('M16 0 V34 M16 20 H20 M16 34 H20 M46 0 V20 H42 M76 0 V34 H42')}${L(s.u ? 'M20 20 H42' : 'M20 20 L40 12', 'hl-s hl-arm')}${L(s.d ? 'M20 34 H42' : 'M20 34 L40 26', 'hl-s hl-arm')}${pt(20, 20)}${pt(42, 20)}${pt(20, 34)}${pt(42, 34)}${b(8, s.u, 'up', 'Yukarı', 'M18 68 L26 58 L34 68 Z')}${b(48, s.d, 'down1', 'Aşağı', 'M58 59 L66 69 L74 59 Z')}${p.label ? T(46, 104, p.label) : ''}`;
  },
};

/** 1-0-2 seçici anahtar (şema sembolü değil, pano kapağı düğmesi) */
const sel3 = {
  terms: () => ({ c: [20, 0], 1: [8, 58], 2: [32, 58] }),
  init: () => ({ pos: 1 }),
  stamp: (ctx, p, s) => s.pos && ctx.r(`${p.id}.c`, `${p.id}.${s.pos}`, RC),
  act(sim, p, s, _d, a, v) {
    s.pos = v !== undefined ? Number(v) : { 1: 0, 0: 2, 2: 1 }[s.pos];
    sim.say(`${p.label || 'Seçici'}: ${(p.names || ['0', '1', '2'])[s.pos]}`);
  },
  draw(p, s) {
    const a = { 0: 0, 1: -45, 2: 45 }[s.pos];
    const n = p.names || ['0', '1', '2'];
    return `${L('M20 0 V10 M8 58 V48 M32 58 V48')}${hit(`${C(20, 29, 17, 'hl-rock')}<g transform="rotate(${a} 20 29)">${R(17, 13, 6, 24, 3, 'hl-knob')}</g>`, 'sel', `${p.label || 'Seçici'}: ${n[s.pos]}`)}${T(-2, 20, n[1], `hl-n${s.pos === 1 ? ' hl-strong' : ''}`, 'end')}${T(42, 20, n[2], `hl-n${s.pos === 2 ? ' hl-strong' : ''}`, 'start')}${T(26, 8, n[0], `hl-n${s.pos === 0 ? ' hl-strong' : ''}`, 'start')}`;
  },
};

// ---------------------------------------------------------------- yükler

const lampStep = (sim, s, key, u, name, dt) => {
  if (s[key]) return false;
  const k = `${key}T`;
  s[k] = u > 268 ? (s[k] || 0) + dt : 0;
  if (s[k] > 1.5) {
    s[key] = true;
    sim.say(`${name} aşırı gerilimden yandı (${fmt(u, 0)} V)`, 'bad');
    return true;
  }
  return false;
};
const bulb = (x, y, u, burnt) => {
  const k = burnt ? 0 : Math.min(1.3, (u / U0) ** 2);
  return `${k > 0.02 ? `<circle class="hl-glow" cx="${x}" cy="${y}" r="${24 + 8 * k}" style="opacity:${fmt(Math.min(1, k * 0.75), 3).replace(',', '.')}"/>` : ''}<circle class="hl-bulb${k > 0.5 ? ' on' : k > 0.02 ? ' dim' : ''}${burnt ? ' burnt' : ''}" cx="${x}" cy="${y}" r="14"/>${L(`M${x - 9.9} ${y - 9.9} L${x + 9.9} ${y + 9.9} M${x - 9.9} ${y + 9.9} L${x + 9.9} ${y - 9.9}`)}`;
};

const lamp = {
  terms: (p) => {
    const m = (x) => (p.flip ? 100 - x : x);
    return p.noPE ? { N: [m(20), 58], L: [m(80), 58] } : { PE: [m(10), 58], N: [50, 58], L: [m(90), 58] };
  },
  init: () => ({ burnt: false }),
  stamp: (ctx, p, s) => !s.burnt && ctx.r(`${p.id}.L`, `${p.id}.N`, (U0 * U0) / (p.W || 40)),
  step(sim, p, s, _d, dt) {
    return lampStep(sim, s, 'burnt', Uab(sim, p, 'L', 'N'), p.label || 'Lamba', dt);
  },
  busy: (_sim, _p, s) => s.burntT > 0 && !s.burnt,
  lit: (sim, p, s) => !s.burnt && Uab(sim, p, 'L', 'N') > 160,
  draw(p, s, _d, sim) {
    const u = Uab(sim, p, 'L', 'N');
    return `${R(2, 38, 96, 14, 4)}${bulb(50, 20, u, s.burnt)}${L(Object.values(this.terms(p)).map(([x]) => `M${x} 52 V58`).join(' '))}${p.label ? T(50, -6 - (u > 100 ? 6 : 0), p.label) : ''}${sim.quiet ? '' : T(74, 24, `${fmt(u, 0)} V`, 'hl-n', 'start')}`;
  },
};

/** İki gruplu avize (komütatör için) */
const avize = {
  terms: () => ({ PE: [10, 58], N: [48, 58], L1: [104, 58], L2: [134, 58] }),
  init: () => ({ b1: false, b2: false }),
  stamp(ctx, p, s) {
    if (!s.b1) ctx.r(`${p.id}.L1`, `${p.id}.N`, (U0 * U0) / 40);
    if (!s.b2) ctx.r(`${p.id}.L2`, `${p.id}.N`, (U0 * U0) / 80);
  },
  draw(p, s, _d, sim) {
    const u1 = Uab(sim, p, 'L1', 'N');
    const u2 = Uab(sim, p, 'L2', 'N');
    return `${R(2, 38, 140, 14, 4)}${bulb(26, 20, u1, s.b1)}${bulb(84, 20, u2, s.b2)}${bulb(120, 20, u2, s.b2)}${L('M10 52 V58 M48 52 V58 M104 52 V58 M134 52 V58')}${T(26, -8, '1. grup', 'hl-n hl-halo')}${T(102, -8, '2. grup', 'hl-n hl-halo')}`;
  },
};

const j = {
  terms: () => ({ t: [0, 0] }),
  draw: (p) => (p.klemens === false ? C(0, 0, 3, 'hl-d') : `${R(-6, -6, 12, 12, 2, 'hl-kl')}${L('M-3 -3 L3 3', 'hl-s hl-thin')}`) + (p.label ? T(p.lx ?? 10, p.ly ?? 4, p.label, 'hl-n', p.la || 'start') : ''),
};

const box = { terms: () => ({}), draw: (p) => `<rect class="hl-dash" x="0" y="0" width="${p.w}" height="${p.h}" rx="10"/>${T(8, p.h - 6, p.label || '', 'hl-n', 'start')}` };
/** Süs çizimi (boru vb.) */
const art = { terms: () => ({}), draw: (p) => p.svg };
const note = { terms: () => ({}), draw: (p) => [].concat(p.text).map((s, i) => T(0, i * 13, s, p.cls || 'hl-n', p.a || 'start')).join('') };

// ---------------------------------------------------------------- pano tipi röleler (gövdeli)

const impuls = {
  terms: () => ({ A1: [14, 0], A2: [44, 0], 1: [14, 76], 2: [44, 76] }),
  init: () => ({ closed: false, prev: false }),
  stamp(ctx, p, s) {
    if (!s.dead) ctx.r(`${p.id}.A1`, `${p.id}.A2`, 5000);
    if (s.closed) ctx.r(`${p.id}.1`, `${p.id}.2`, RC);
  },
  step(sim, p, s) {
    const on = !s.dead && Uab(sim, p, 'A1', 'A2') > 160;
    const edge = on && !s.prev;
    s.prev = on;
    if (edge && !s.stuck) {
      s.closed = !s.closed;
      sim.say(`İmpuls röle konum değiştirdi: kontak ${s.closed ? 'kapalı' : 'açık'}`);
      return true;
    }
    return false;
  },
  draw(p, s, _d, sim) {
    const on = Uab(sim, p, 'A1', 'A2') > 160;
    return `${R(0, 8, 58, 60, 4, 'hl-mod')}${L('M14 0 V16 M44 0 V16')}${R(12, 16, 34, 13, 2, `hl-coil${on ? ' on' : ''}`)}${L('M14 76 V60 M44 76 V60')}${L(s.closed ? 'M14 60 V50 H44 V60' : 'M14 60 V52 L40 40 M44 60 V50', 'hl-s hl-arm')}${T(10, 38, 'A1 A2', 'hl-n', 'start')}${T(29, 88, '', 'hl-n')}`;
  },
};

const merdiven = {
  terms: () => ({ L: [14, 0], N: [40, 0], B: [66, 0], Y: [40, 76] }),
  init: () => ({ left: 0 }),
  stamp(ctx, p, s) {
    ctx.r(`${p.id}.B`, `${p.id}.N`, 20000);
    if (s.left > 0) ctx.r(`${p.id}.L`, `${p.id}.Y`, RC);
  },
  step(sim, p, s, _d, dt) {
    const was = s.left > 0;
    const sup = Uab(sim, p, 'L', 'N') > 160;
    if (sup && Uab(sim, p, 'B', 'N') > 160) s.left = p.sec || 6;
    else if (s.left > 0) s.left = sup ? Math.max(0, s.left - dt) : 0;
    const on = s.left > 0;
    if (on !== was) sim.say(on ? 'Merdiven otomatı çekti, süre başladı' : 'Süre doldu, merdiven otomatı bıraktı');
    return on !== was;
  },
  busy: (_sim, _p, s) => s.left > 0,
  draw(p, s) {
    const f = s.left / (p.sec || 6);
    const a = f * 2 * Math.PI;
    const arc = f > 0.995 ? 'M40 26 A14 14 0 1 1 39.9 26 Z' : f > 0 ? `M40 40 L40 26 A14 14 0 ${f > 0.5 ? 1 : 0} 1 ${(40 + 14 * Math.sin(a)).toFixed(1)} ${(40 - 14 * Math.cos(a)).toFixed(1)} Z` : '';
    return `${R(0, 8, 80, 60, 4, 'hl-mod')}${L('M14 0 V8 M40 0 V8 M66 0 V8 M40 68 V76')}${T(14, 18, 'L', 'hl-n')}${T(40, 18, 'N', 'hl-n')}${T(66, 18, 'B', 'hl-n')}${C(40, 40, 14, 'hl-slot')}${arc ? `<path class="hl-pie" d="${arc}"/>` : ''}${T(47, 65, 'çıkış', 'hl-n', 'start')}${T(40, 44, s.left > 0 ? `${Math.ceil(s.left)}` : '0', 'hl-t hl-strong')}`;
  },
};

const pir = {
  terms: () => ({ L: [14, 78], N: [44, 78], Y: [74, 78] }),
  init: () => ({ left: 0, night: true }),
  stamp(ctx, p, s) {
    ctx.r(`${p.id}.L`, `${p.id}.N`, 53000);
    if (s.left > 0) ctx.r(`${p.id}.L`, `${p.id}.Y`, RC);
  },
  step(sim, p, s, _d, dt) {
    const was = s.left > 0;
    if (s.left > 0) s.left = Uab(sim, p, 'L', 'N') > 160 ? Math.max(0, s.left - dt) : 0;
    if (was && s.left <= 0) sim.say('Sensörün süresi doldu, lamba söndü');
    return was !== s.left > 0;
  },
  busy: (_sim, _p, s) => s.left > 0,
  act(sim, p, s, _d, a) {
    if (a === 'night') {
      s.night = !s.night;
      sim.say(s.night ? 'Ortam karanlık' : 'Ortam aydınlık: LUX eşiğinin üstünde, sensör çalışmaz');
    }
    if (a === 'move') {
      if (Uab(sim, p, 'L', 'N') < 160) sim.say('Sensörün beslemesi yok (L–N arasında 230 V olmalı)', 'warn');
      else if (!s.night) sim.say('Hareket var ama ortam aydınlık: sensör kontağı kapatmadı');
      else {
        s.left = p.sec || 6;
        sim.say('Hareket algılandı, kontak kapandı');
      }
    }
  },
  draw(p, s) {
    return `${R(0, 0, 88, 70, 10)}<path class="hl-dome${s.left > 0 ? ' on' : ''}" d="M22 34 A22 22 0 0 1 66 34 Z"/>${L('M22 34 H66 M33 14 V34 M44 12 V34 M55 14 V34', 'hl-s hl-thin')}${L('M14 70 V78 M44 70 V78 M74 70 V78')}${T(14, 66, 'L', 'hl-n')}${T(44, 66, 'N', 'hl-n')}${T(74, 66, 'L’', 'hl-n')}${hit(`${R(6, 40, 38, 16, 8, 'hl-btn')}${T(25, 51.5, 'hareket', 'hl-n hl-strong')}`, 'move', 'Sensörün önünden geç')}${hit(`${R(48, 40, 34, 16, 8, 'hl-btn')}${T(65, 51.5, s.night ? 'gece' : 'gündüz', 'hl-n hl-strong')}`, 'night', 'Gece / gündüz')}`;
  },
};

// ---------------------------------------------------------------- kumanda sembolleri (dikey, 40 birim)

const coilP = {
  terms: () => ({ A1: [0, 0], A2: [0, 40] }),
  init: () => ({ burnt: false }),
  stamp: (ctx, p, s) => !s.burnt && ctx.r(`${p.id}.A1`, `${p.id}.A2`, 5000),
  step(sim, p, s, dev, dt) {
    const u = s.burnt ? 0 : Uab(sim, p, 'A1', 'A2');
    const un = p.Un || U0;
    const on = dev.on ? u > 0.45 * un : u > 0.75 * un;
    let ch = false;
    if (on !== dev.on) {
      dev.on = on;
      dev.t = 0;
      if (!p.timer) sim.say(`${p.dev} ${on ? 'çekti' : 'bıraktı'}`);
      ch = true;
    }
    if (p.timer) {
      if (dev.on && !dev.out && !dev.fail) {
        dev.t += dt;
        if (dev.t >= p.timer) {
          dev.out = true;
          sim.say(`${p.dev}: süre doldu (${p.timer} s), kontaklar yer değiştirdi`);
          ch = true;
        }
      }
      if (!dev.on && dev.out) {
        dev.out = false;
        ch = true;
      }
    }
    return ch;
  },
  busy: (_sim, p, _s, dev) => !!p.timer && dev.on && !dev.out && !dev.fail,
  draw(p, s, dev) {
    return `${L('M0 0 V12 M0 28 V40')}${R(-14, 12, 28, 16, 2, `hl-coil${dev.on ? ' on' : ''}`)}${p.timer ? `${R(-14, 12, 8, 16, 0, 'hl-coil')}${L('M-14 12 L-6 28 M-6 12 L-14 28', 'hl-s hl-thin')}` : ''}${T(20, 24, p.dev, 'hl-t hl-strong', 'start')}${p.timer ? T(20, 36, dev.on && !dev.out ? `${fmt(p.timer - dev.t, 1)} s` : `${p.timer} s`, 'hl-n', 'start') : ''}${T(-5, 9, 'A1', 'hl-n', 'end')}${T(-5, 38, 'A2', 'hl-n', 'end')}`;
  },
};

const closedOf = (p, s, dev) => {
  if (s.stuck === 'open') return false;
  if (s.stuck === 'closed') return true;
  const act = p.kind === 'timer' ? dev.out : p.kind === 'thermal' ? dev.trip : dev.on;
  return p.nc ? !act : !!act;
};
/** Yardımcı kontak: dev'in durumunu izler. nc: normalde kapalı; kind: aux | timer | thermal */
const contact = {
  terms: () => ({ a: [0, 0], b: [0, 40] }),
  init: () => ({}),
  stamp: (ctx, p, s, dev) => closedOf(p, s, dev) && ctx.r(`${p.id}.a`, `${p.id}.b`, RC),
  draw(p, s, dev, sim) {
    const c = closedOf(p, sim.quiet ? {} : s, dev);
    const arm = p.nc ? (c ? 'M0 28 L8 11' : 'M0 28 L16 14') : c ? 'M0 28 L0 12' : 'M0 28 L-10 13';
    const side = p.nc ? (p.kind === 'timer' ? 28 : 20) : 8;
    return `${L(`M0 0 V12 M0 28 V40${p.nc ? ' M0 12 H9' : ''}`)}${L(arm, `hl-s hl-arm${c ? ' on' : ''}`)}${p.kind === 'timer' ? L(p.nc ? 'M16 22 A7 7 0 0 0 16 10' : 'M-16 24 A7 7 0 0 1 -16 12', 'hl-s hl-thin') : ''}${T(side, 21, p.dev, 'hl-t hl-halo', 'start')}${T(side, 32, (p.no || ['', '']).join('–'), 'hl-n hl-halo', 'start')}`;
  },
};

/** Kumanda butonu (NO/NC) ve sıfırlama; basılı tutulur */
const button = {
  terms: () => ({ a: [0, 0], b: [0, 40] }),
  init: () => ({ on: false }),
  stamp: (ctx, p, s) => {
    const c = s.stuck === 'open' ? false : s.stuck === 'closed' ? true : p.nc ? !s.on : s.on;
    if (c) ctx.r(`${p.id}.a`, `${p.id}.b`, RC);
  },
  act(_sim, _p, s, _d, a) {
    s.on = a === 'down';
  },
  draw(p, s, _d, sim) {
    const c = s.stuck && !sim.quiet ? s.stuck === 'closed' : p.nc ? !s.on : s.on;
    const arm = p.nc ? (c ? 'M0 28 L8 11' : 'M0 28 L-4 11') : c ? 'M0 28 L0 12' : 'M0 28 L-9 13';
    return `${L(`M0 0 V12 M0 28 V40${p.nc ? ' M0 12 H9' : ''}`)}${L(arm, `hl-s hl-arm${c ? ' on' : ''}`)}${L(`M${p.nc ? 0 : -4} 20 H${-20 + (s.on ? 4 : 0)}`, 'hl-s hl-thin')}${hit(`<circle class="hl-area" cx="-31" cy="20" r="17"/>${C(-31 + (s.on ? 3 : 0), 20, 11, `hl-cap ${p.color || 'green'}${s.on ? ' on' : ''}`)}`, 'press', `${p.label}: bas`, { hold: true, pressed: s.on })}${T(p.nc ? 14 : 8, 18, p.name || '', 'hl-t', 'start')}${T(p.nc ? 14 : 8, 30, p.label, 'hl-n', 'start')}`;
  },
};

/** Güç kontakları (2 ya da 3 kutup): 1-2, 3-4, 5-6 */
const main = {
  terms: (p) => Object.fromEntries(Array.from({ length: p.poles || 3 }, (_, i) => [[String(2 * i + 1), [i * 30, 0]], [String(2 * i + 2), [i * 30, 44]]]).flat()),
  init: () => ({}),
  closed: (s, dev) => (s.weld ? true : !!dev.on),
  stamp(ctx, p, s, dev) {
    if (!this.closed(s, dev)) return;
    for (let i = 0; i < (p.poles || 3); i++) if (s.miss !== i) ctx.r(`${p.id}.${2 * i + 1}`, `${p.id}.${2 * i + 2}`, RC);
  },
  draw(p, s, dev, sim) {
    const on = this.closed(sim.quiet ? {} : s, dev);
    const n = p.poles || 3;
    let o = '';
    for (let i = 0; i < n; i++) o += `${L(`M${i * 30} 0 V14 M${i * 30} 30 V44`)}${L(on ? `M${i * 30} 30 V14` : `M${i * 30} 30 L${i * 30 - 9} 14`, `hl-s hl-arm${on ? ' on' : ''}`)}<path class="hl-s hl-thin" d="M${i * 30 - 4} 14 A4 4 0 0 0 ${i * 30 + 4} 14"/>`;
    return `${o}${L(`M${on ? 0 : -5} 22 H${(n - 1) * 30 + (on ? 0 : -5)}`, 'hl-dashl')}${T((n - 1) * 30 + 9, 26, p.dev, 'hl-t hl-strong', 'start')}`;
  },
};

/** Termik röle: akım ayarının üstünde (hızlandırılmış) ısınır, 95–96 kontağını açar */
const thermal = {
  terms: () => ({ 1: [0, 0], 2: [0, 40], 3: [30, 0], 4: [30, 40], 5: [60, 0], 6: [60, 40] }),
  init: () => ({}),
  stamp(ctx, p) {
    for (const [a, b] of [[1, 2], [3, 4], [5, 6]]) ctx.r(`${p.id}.${a}`, `${p.id}.${b}`, RC);
  },
  step(sim, p, _s, dev, dt) {
    const I = Math.max(amp(sim, p, '1', '2'), amp(sim, p, '3', '4'), amp(sim, p, '5', '6'));
    dev.I = I;
    if (dev.trip) return false;
    const k = I / p.Iset;
    dev.heat = Math.max(0, Math.min(1.2, dev.heat + (dt * (k > 1.12 ? k * k - 1.1 : -0.6)) / 24));
    if (dev.heat >= 1) {
      dev.trip = true;
      sim.say(`Termik attı: motor akımı ${fmt(I, 1)} A, ayar ${fmt(p.Iset, 1)} A`, 'bad');
      return true;
    }
    return false;
  },
  busy: (_sim, _p, _s, dev) => !dev.trip && dev.heat > 0,
  act(sim, p, _s, dev, a) {
    if (a !== 'reset') return;
    dev.trip = false;
    dev.heat = 0;
    sim.say('Termik sıfırlandı (gerçekte soğumasını bekle ve nedenini bul)');
  },
  draw(p, _s, dev) {
    const e = (x) => L(`M${x} 0 V11 M${x} 29 V40 M${x} 11 V15 H${x + 5} V25 H${x} V29`);
    const g = `${R(-10, 9, 80, 22, 3, `hl-mod${dev.trip ? ' trip' : ''}`)}${e(0)}${e(30)}${e(60)}`;
    return `${dev.trip ? hit(`${g}${R(74, 14, 44, 16, 8, 'hl-btn')}${T(96, 25.5, 'sıfırla', 'hl-n hl-strong')}`, 'reset', 'Termiği sıfırla') : g}${T(75, dev.trip ? 9 : 24, `${p.dev} ${fmt(p.Iset, 1)} A`, `hl-n hl-halo${dev.trip ? ' hl-bad' : ''}`, 'start')}`;
  },
};

// ---------------------------------------------------------------- motorlar

// Eşdeğer devre (birim değer): R1, X1, X2, R2, Xm — çift sargı gerilimi 400 V
const MP = { R1: 0.04, X1: 0.085, X2: 0.085, R2: 0.035, Xm: 2.2 };
const zOf = (s) => {
  const sl = Math.abs(s) < 1e-3 ? 1e-3 * (s < 0 ? -1 : 1) : s;
  const rot = [MP.R2 / sl, MP.X2];
  const par = cx.inv(cx.add(cx.inv([0, MP.Xm]), cx.inv(rot)));
  return { z: cx.add([MP.R1, MP.X1], par), rot, par };
};
const torque = (u, s) => {
  // u: sargı gerilimi (birim); s: kayma → moment (birim)
  const { z, rot, par } = zOf(s);
  const I = cx.div([u, 0], z);
  const Ir = cx.div(cx.mul(I, par), rot);
  return cx.abs(Ir) ** 2 * rot[0];
};
const A120 = cx.polar(1, 120);
const A240 = cx.polar(1, 240);

const motor3 = {
  terms: (p) => ({
    U1: [0, 0],
    V1: [30, 0],
    W1: [60, 0],
    ...(p.link ? {} : { W2: [0, 100], U2: [30, 100], V2: [60, 100] }),
    ...(p.pe ? { PE: [78, 50] } : {}),
  }),
  init: (p) => ({ n: 0, open: null, load: p.load ?? 0.6 }),
  ends(p) {
    const t = (k) => `${p.id}.${k}`;
    if (p.link === 'D') return [[t('U1'), t('V1')], [t('V1'), t('W1')], [t('W1'), t('U1')]];
    if (p.link === 'Y') return [[t('U1'), t('_Y')], [t('V1'), t('_Y')], [t('W1'), t('_Y')]];
    return [[t('U1'), t('U2')], [t('V1'), t('V2')], [t('W1'), t('W2')]];
  },
  zb: (p) => (p.Uw || 400) / (p.In / (p.link === 'Y' ? 1 : Math.sqrt(3))), // sargı baz empedansı
  stamp(ctx, p, s) {
    const e = this.ends(p);
    const zb = this.zb(p);
    const Y1 = cx.scale(cx.inv(zOf(1 - s.n).z), 1 / zb);
    const Y2 = cx.scale(cx.inv(zOf(1 + s.n).z), 1 / zb);
    const Yz = cx.scale(cx.inv([MP.R1, MP.X1 + 0.1]), 1 / zb);
    // simetrili bileşenlerden 3×3 dolanım matrisi: Yk = (Y0 + a^(-k)... )/3
    const mix = (c1, c2) => cx.scale(cx.add(Yz, cx.add(cx.mul(c1, Y1), cx.mul(c2, Y2))), 1 / 3);
    const d0 = mix([1, 0], [1, 0]);
    const dp = mix(A120, A240); // bir sonraki sargı
    const dm = mix(A240, A120); // bir önceki sargı
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 3; k++) {
        if (s.open === i || s.open === k) continue;
        ctx.vccs(e[i][0], e[i][1], e[k][0], e[k][1], i === k ? d0 : (k - i + 3) % 3 === 1 ? dp : dm);
      }
    if (s.leak) ctx.r(e[0][0], p.pe ? `${p.id}.PE` : 'E', s.leak);
  },
  seq(sim, p) {
    const e = this.ends(p);
    const v = e.map(([a, b]) => cx.scale(cx.sub(sim.V(a), sim.V(b)), 1 / (p.Uw || 400)));
    const v1 = cx.scale(cx.add(v[0], cx.add(cx.mul(A120, v[1]), cx.mul(A240, v[2]))), 1 / 3);
    const v2 = cx.scale(cx.add(v[0], cx.add(cx.mul(A240, v[1]), cx.mul(A120, v[2]))), 1 / 3);
    return { v1: cx.abs(v1), v2: cx.abs(v2), v };
  },
  step(sim, p, s, _d, dt) {
    const { v1, v2 } = this.seq(sim, p);
    const n0 = s.n;
    const k = 1.05;
    let Tm = k * (torque(v1, 1 - s.n) - torque(v2, 1 + s.n));
    const TL = s.load * (0.25 + 0.75 * s.n * s.n);
    if (Math.abs(s.n) < 0.004 && Math.abs(Tm) < TL * 0.9 + 0.01) {
      s.n = 0;
      Tm = 0;
    } else s.n += ((Tm - Math.sign(s.n || Tm) * TL) * dt) / 0.45;
    if (Tm === 0 || (n0 !== 0 && Math.sign(n0) !== Math.sign(s.n) && Math.abs(Tm) < 0.05)) s.n = Math.abs(s.n) < 0.03 ? 0 : s.n;
    s.v = Math.max(v1, v2);
    s.mov = Math.abs(s.n - n0) > 1e-5;
    return s.mov;
  },
  busy: (_sim, _p, s) => s.mov,
  current(sim, p) {
    // hat akımı: U1 ucuna giren akım (telden okunur)
    const w = sim.scene.wires.filter((x) => x.to.startsWith(`${p.id}.`) || x.from.startsWith(`${p.id}.`));
    return Math.max(0, ...w.map((x) => cx.abs(sim.wireI(x.id))));
  },
  draw(p, s) {
    const run = Math.abs(s.n) > 0.03;
    const sp = Math.abs(s.n) > 0.7 ? 'fast' : Math.abs(s.n) > 0.25 ? 'mid' : 'slow';
    const hum = !run && s.v > 0.2;
    const b = p.link ? 74 : 100;
    return `${L(`M0 0 V22 M30 0 V14 M60 0 V22${p.link ? '' : ` M0 ${b} V78 M30 ${b} V86 M60 ${b} V78`}`)}${C(30, 50, 36, `hl-mot${run ? ' on' : ''}${hum ? ' hum' : ''}`)}${p.pe ? L('M66 50 H78') : ''}<g class="hl-rot ${run ? `spin ${sp} ${s.n < 0 ? 'ccw' : 'cw'}` : ''}" style="transform-origin:30px 50px"><path class="hl-fan" d="M30 50 C22 40 26 28 34 26 C38 34 36 44 30 50 Z M30 50 C43 48 51 57 49 65 C40 64 32 59 30 50 Z M30 50 C25 62 13 64 7 58 C12 51 21 47 30 50 Z"/>${C(30, 50, 4, 'hl-d')}</g>${p.link ? T(30, 102, `${p.label || 'M1'} ${p.kW ? `${fmt(p.kW, 1)} kW` : ''}`, 'hl-t hl-strong') : `${T(72, 30, p.label || 'M1', 'hl-t hl-strong', 'start')}${T(72, 42, `${fmt(p.kW, 1)} kW`, 'hl-n', 'start')}${['W2', 'U2', 'V2'].map((n, i) => T(i * 30 + 4, 97, n, 'hl-n hl-halo', 'start')).join('')}`}${['U1', 'V1', 'W1'].map((n, i) => T(i * 30 + 4, 10, n, 'hl-n hl-halo', 'start')).join('')}${run ? `<path class="hl-dir" d="${s.n > 0 ? 'M-14 64 A46 46 0 0 1 -6 24 l-7 3 m7 -3 l2 8' : 'M-6 24 A46 46 0 0 0 -14 64 l-5 -6 m5 6 l5 -6'}"/>` : ''}${hum ? T(74, 84, 'uğulduyor', 'hl-n hl-bad', 'start') : ''}`;
  },
};

/** Tek fazlı pompa: suyu depoya basar (tank: ilgili depo parçası) */
const pump = {
  terms: () => ({ L: [10, 0], N: [40, 0], PE: [70, 0] }),
  init: () => ({ run: false }),
  stamp: (ctx, p, s) => {
    ctx.z(`${p.id}.L`, `${p.id}.N`, [52, 32]);
    if (s.leak) ctx.r(`${p.id}.L`, `${p.id}.PE`, s.leak);
  },
  step(sim, p, s, _d, dt) {
    const run = Uab(sim, p, 'L', 'N') > 170;
    const ch = run !== s.run;
    s.run = run;
    const tk = sim.s[p.tank];
    if (run) tk.level = Math.min(1, tk.level + 0.13 * dt);
    if (ch) sim.say(run ? 'Pompa çalışıyor' : 'Pompa durdu');
    return ch;
  },
  busy: (_sim, _p, s) => s.run,
  draw(p, s) {
    return `${L('M10 0 V14 M40 0 V14 M70 0 V14')}${R(0, 14, 80, 44, 8)}${C(20, 36, 14, `hl-mot${s.run ? ' on' : ''}`)}<g class="hl-rot ${s.run ? 'spin mid cw' : ''}" style="transform-origin:20px 36px">${L('M20 25 V47 M9 36 H31', 'hl-s')}</g>${T(58, 34, 'pompa', 'hl-n')}${T(58, 46, s.run ? 'çalışıyor' : 'duruyor', `hl-n${s.run ? ' hl-good' : ''}`)}`;
  },
};

/** Su deposu ve şamandıra: seviye düşünce kapanır, dolunca açılır (kontak dev üzerinden) */
const tank = {
  terms: () => ({}),
  init: () => ({ level: 0.55, tap: false }),
  step(sim, _p, s, dev, dt) {
    if (s.tap) s.level = Math.max(0, s.level - 0.05 * dt);
    const was = dev.on;
    if (s.level < 0.3) dev.on = true;
    if (s.level > 0.9) dev.on = false;
    if (dev.on !== was) sim.say(dev.on ? 'Şamandıra indi: kontak kapandı' : 'Depo doldu: şamandıra kontağı açıldı');
    if (s.level >= 1 && !s.over) {
      s.over = true;
      sim.say('Depo taşıyor! Pompa durmadı', 'bad');
    }
    if (s.level < 0.95) s.over = false;
    return dev.on !== was;
  },
  busy: (_sim, _p, s) => s.tap && s.level > 0,
  act(sim, _p, s, _d, a) {
    if (a !== 'tap') return;
    s.tap = !s.tap;
    sim.say(s.tap ? 'Musluk açıldı' : 'Musluk kapandı');
  },
  draw(_p, s) {
    const h = 86 * s.level;
    const y = 96 - h;
    return `${R(0, 6, 92, 92, 6, 'hl-b')}<rect class="hl-water" x="2" y="${y.toFixed(1)}" width="88" height="${h.toFixed(1)}" rx="4"/><circle class="hl-float" cx="46" cy="${(y - 1).toFixed(1)}" r="8"/>${L(`M46 6 V${(y - 9).toFixed(1)}`, 'hl-s hl-thin')}${L('M4 18 H12 M4 70 H12', 'hl-s hl-thin')}${T(15, 21, 'üst', 'hl-n', 'start')}${T(15, 73, 'alt', 'hl-n', 'start')}${T(78, 60, `%${Math.round(s.level * 100)}`, 'hl-n')}${hit(`${R(14, 104, 64, 18, 9, `hl-btn${s.tap ? ' on' : ''}`)}${T(46, 116.5, s.tap ? 'musluk açık' : 'musluğu aç', 'hl-n hl-strong')}`, 'tap', 'Musluk', { pressed: s.tap })}`;
  },
};

const tube = {
  terms: () => ({ D: [12, 0], U: [40, 0], N: [68, 0], PE: [96, 0] }),
  init: () => ({ pos: 0.4, hot: 0, burnt: false }),
  stamp(ctx, p, s) {
    if (s.burnt) return;
    if (s.pos < 1) ctx.z(`${p.id}.U`, `${p.id}.N`, [260, 150]);
    if (s.pos > 0) ctx.z(`${p.id}.D`, `${p.id}.N`, [260, 150]);
  },
  step(sim, p, s, _d, dt) {
    const u = !s.burnt && s.pos < 1 && Uab(sim, p, 'U', 'N') > 170;
    const d = !s.burnt && s.pos > 0 && Uab(sim, p, 'D', 'N') > 170;
    const p0 = s.pos;
    const was = s.dir;
    s.dir = u && d ? 'both' : u ? 'up' : d ? 'down' : '';
    if (s.dir === 'both') {
      s.hot += dt;
      if (s.hot < 0.05) sim.say('İki sargı aynı anda enerjili: motor kilitlendi, ısınıyor!', 'bad');
      if (s.hot > 3) {
        s.burnt = true;
        sim.say('Motor sargısı yandı', 'bad');
        return true;
      }
    } else {
      s.hot = Math.max(0, s.hot - dt);
      if (u) s.pos = Math.min(1, s.pos + dt / 5);
      if (d) s.pos = Math.max(0, s.pos - dt / 5);
    }
    const lim = (s.pos === 1 && p0 < 1) || (s.pos === 0 && p0 > 0);
    if (lim) sim.say(`Sınır anahtarı açtı: panjur tam ${s.pos ? 'açık' : 'kapalı'}`);
    return lim || was !== s.dir;
  },
  busy: (_sim, _p, s) => !!s.dir || s.hot > 0,
  draw(_p, s) {
    const h = 74 * (1 - s.pos);
    let slats = '';
    for (let y = 0; y < h; y += 8) slats += `<rect class="hl-slat" x="6" y="${(40 + y).toFixed(1)}" width="96" height="${Math.min(7, h - y).toFixed(1)}"/>`;
    return `${L('M12 0 V14 M40 0 V14 M68 0 V14 M96 0 V14')}<rect class="hl-win" x="4" y="38" width="100" height="78"/>${L('M54 38 V116 M4 77 H104', 'hl-s hl-thin')}${slats}${R(0, 14, 108, 24, 6, `hl-tube${s.dir === 'both' ? ' trip' : s.dir ? ' on' : ''}`)}${T(12, 30, '▼', 'hl-n')}${T(40, 30, '▲', 'hl-n')}${T(68, 30, 'N', 'hl-n')}${T(96, 30, 'PE', 'hl-n')}${T(54, 130, s.burnt ? 'sargı yanık' : s.dir === 'both' ? 'KİLİTLİ, ısınıyor' : s.dir === 'up' ? 'açılıyor' : s.dir === 'down' ? 'kapanıyor' : `açıklık %${Math.round(s.pos * 100)}`, `hl-n${s.dir === 'both' || s.burnt ? ' hl-bad' : ''}`)}`;
  },
};

// ---------------------------------------------------------------- insan, metal gövdeli cihaz, daire yükü

const appl = {
  terms: () => ({ L: [14, 0], N: [44, 0], PE: [74, 0] }),
  init: () => ({ leak: 0, on: true }),
  stamp(ctx, p, s) {
    if (s.on) ctx.r(`${p.id}.L`, `${p.id}.N`, (U0 * U0) / (p.W || 1800));
    if (s.leak) ctx.r(`${p.id}.L`, `${p.id}.PE`, s.leak);
  },
  act: (sim, _p, s, _d, a) => {
    if (a === 'leak') {
      s.leak = s.leak ? 0 : 5;
      sim.say(s.leak ? 'Isıtıcının yalıtımı bozuldu: faz gövdeye değiyor' : 'Yalıtım onarıldı');
    }
  },
  draw(p, s, _d, sim) {
    const u = sim.U(`${p.id}.PE`);
    return `${L('M14 0 V12 M44 0 V12 M74 0 V12')}${R(0, 12, 90, 104, 8, `hl-metal${u > 50 ? ' live' : ''}`)}${R(8, 18, 74, 14, 3, 'hl-slot')}${C(45, 68, 26, 'hl-drum')}${C(45, 68, 17, 'hl-slot')}${T(45, 28.5, p.label || 'metal gövde', 'hl-n')}${T(45, 109, `gövde ${fmt(u, 0)} V`, `hl-n${u > 50 ? ' hl-bad' : ''}`)}${hit(`${R(4, 122, 82, 18, 9, `hl-btn${s.leak ? ' bad' : ''}`)}${T(45, 134.5, s.leak ? 'yalıtım bozuk' : 'yalıtımı boz', 'hl-n hl-strong')}`, 'leak', 'Yalıtım arızası', { pressed: !!s.leak })}`;
  },
};

const BODY = 1500; // el–ayak yolu, ayakkabı dâhil örnek değer (Ω)
export const shock = (mA) => (mA < 0.5 ? ['hissedilmez', ''] : mA < 10 ? ['karıncalanma', 'warn'] : mA < 30 ? ['kas kasılması, bırakamama', 'bad'] : ['ölüm tehlikesi', 'bad']);
const person = {
  terms: () => ({}),
  init: (p) => ({ touch: !!p.always, mA: 0, peak: 0 }),
  stamp: (ctx, p, s) => s.touch && ctx.r(p.target, 'E', BODY),
  step(sim, p, s) {
    s.mA = s.touch ? (sim.U(p.target) / BODY) * 1000 : 0;
    if (s.mA > s.peak) s.peak = s.mA;
    return false;
  },
  act(sim, p, s, _d, a) {
    if (a !== 'touch') return;
    s.touch = !s.touch;
    s.peak = 0;
    if (s.touch) {
      sim.solve();
      const mA = (sim.U(p.target) / BODY) * 1000;
      s.peak = mA;
      sim.say(`Dokundu: vücuttan ${fmt(mA, mA < 10 ? 1 : 0)} mA geçti (${shock(mA)[0]})`, shock(mA)[1]);
    }
  },
  draw(p, s) {
    const [txt, cls] = shock(s.mA);
    const hand = p.reach || [-34, 34];
    const g = `${C(20, 12, 9, `hl-man ${s.touch ? cls : ''}`)}<path class="hl-man ${s.touch ? cls : ''}" d="M20 21 V58 M20 58 L10 92 M20 58 L30 92 M20 30 L34 50 ${s.touch ? `M20 30 L${hand[0]} ${hand[1]}` : 'M20 30 L6 50'}"/>`;
    return `${p.always ? g : hit(`<rect class="hl-area" x="-4" y="-2" width="48" height="98"/>${g}`, 'touch', s.touch ? 'Elini çek' : 'Gövdeye dokun', { pressed: s.touch })}${L('M-2 96 H42', 'hl-s hl-thin')}${T(20, 110, s.touch ? `${fmt(s.mA, s.mA < 10 ? 1 : 0)} mA` : p.idle || 'dokun', `hl-t hl-strong${s.touch && cls ? ` hl-${cls}` : ''}`)}${s.touch ? T(20, 122, txt, `hl-n${cls ? ` hl-${cls}` : ''}`) : ''}`;
  },
};

const LOADS = [100, 500, 1500, 3000];
const apt = {
  terms: () => ({ L: [20, 0], N: [80, 0] }),
  init: (p) => ({ W: p.W || 500, burnt: false, hot: 0 }),
  stamp: (ctx, p, s) => !s.burnt && ctx.r(`${p.id}.L`, `${p.id}.N`, (U0 * U0) / s.W),
  step(sim, p, s, _d, dt) {
    if (s.burnt) return false;
    const u = Uab(sim, p, 'L', 'N');
    s.hot = u > 265 ? s.hot + dt : 0;
    if (s.hot > 3) {
      s.burnt = true;
      sim.say(`${p.label}: ${fmt(u, 0)} V altında cihazlar yandı`, 'bad');
      return true;
    }
    return false;
  },
  busy: (_sim, _p, s) => s.hot > 0 && !s.burnt,
  act(_sim, _p, s, _d, a) {
    if (a === 'load') s.W = LOADS[(LOADS.indexOf(s.W) + 1) % LOADS.length];
    if (a === 'fix') s.burnt = false;
    s.hot = 0;
  },
  draw(p, s, _d, sim) {
    const u = Uab(sim, p, 'L', 'N');
    const bad = u > 253 || (u < 207 && u > 1);
    return `${L('M20 0 V12 M80 0 V12')}${R(0, 12, 100, 78, 8, `hl-b${s.burnt ? ' trip' : ''}`)}${T(50, 28, p.label, 'hl-t hl-strong')}${T(50, 50, s.burnt ? 'yandı' : `${fmt(u, 0)} V`, `hl-big${bad || s.burnt ? ' hl-bad' : ' hl-good'}`)}${hit(`${R(10, 62, 80, 20, 10, 'hl-btn')}${T(50, 75.5, s.burnt ? 'onar' : `yük ${s.W >= 1000 ? `${fmt(s.W / 1000, 1)} kW` : `${s.W} W`}`, 'hl-n hl-strong')}`, s.burnt ? 'fix' : 'load', s.burnt ? 'Cihazları onar' : `${p.label} yükünü değiştir`)}`;
  },
};

/** Kesilebilen nötr köprüsü (nötr kopması sahnesi) */
const link = {
  terms: () => ({ a: [0, 0], b: [0, 44] }),
  init: () => ({ on: true }),
  stamp: (ctx, p, s) => s.on && ctx.r(`${p.id}.a`, `${p.id}.b`, RC),
  act(sim, p, s, _d, a) {
    if (a !== 'toggle') return;
    s.on = !s.on;
    sim.say(s.on ? `${p.label} onarıldı` : `${p.label} koptu!`, s.on ? '' : 'bad');
  },
  draw(p, s) {
    return hit(`<rect class="hl-area" x="-14" y="0" width="${p.tw || 96}" height="44"/>${s.on ? L('M0 0 V44', 'hl-nut') : `${L('M0 0 V13 M0 31 V44', 'hl-nut')}${L('M-7 13 L-2 17 L3 12 L7 17 M-7 31 L-3 27 L2 32 L7 27', 'hl-s hl-bads')}`}${T(12, 20, p.label, 'hl-t', 'start')}${T(12, 33, s.on ? 'koparmak için dokun' : 'KOPUK (onar)', `hl-n${s.on ? '' : ' hl-bad'}`, 'start')}`, 'toggle', `${p.label}: ${s.on ? 'kopar' : 'onar'}`, { pressed: s.on });
  },
};

// ---------------------------------------------------------------- transfer şalteri ve kompanzasyon

const transfer = {
  terms: () => ({ L1: [16, 0], N1: [46, 0], L2: [96, 0], N2: [126, 0], L: [56, 96], N: [86, 96] }),
  init: () => ({ pos: 1, bridge: false }),
  stamp(ctx, p, s) {
    const t = (k) => `${p.id}.${k}`;
    if (s.pos === 1 || s.bridge) {
      ctx.r(t('L1'), t('L'), RC);
      ctx.r(t('N1'), t('N'), RC);
    }
    if (s.pos === 2 || s.bridge) {
      ctx.r(t('L2'), t('L'), RC);
      ctx.r(t('N2'), t('N'), RC);
    }
  },
  act(sim, _p, s, _d, a, v) {
    if (a !== 'pos') return;
    s.pos = Number(v);
    sim.say(`Transfer şalteri: ${['0 (açık)', 'I (şebeke)', 'II (jeneratör)'][s.pos]}`);
  },
  draw(_p, s) {
    const b = (x, v, l) => hit(`${R(x, 52, 30, 22, 5, `hl-btn${s.pos === v ? ' on' : ''}`)}${T(x + 15, 67, l, 'hl-t hl-strong')}`, 'pos', `Konum ${l}`, { v, pressed: s.pos === v });
    const arm = (x1, x2, xo) => (s.pos === 1 ? `M${xo} 40 L${x1} 22` : s.pos === 2 ? `M${xo} 40 L${x2} 22` : `M${xo} 40 V24`);
    return `${R(0, 8, 142, 80, 6, 'hl-mod')}${L('M16 0 V22 M46 0 V22 M96 0 V22 M126 0 V22 M56 40 V48 M86 40 V48 M56 96 V88 M86 96 V88')}${L(`${arm(16, 96, 56)} ${arm(46, 126, 86)}`, 'hl-s hl-arm')}${[16, 46, 96, 126].map((x) => pt(x, 22)).join('')}${pt(56, 40)}${pt(86, 40)}${b(14, 1, 'I')}${b(56, 0, '0')}${b(98, 2, 'II')}${s.bridge ? T(71, 84, 'KİLİTLEME YOK', 'hl-n hl-bad') : ''}`;
  },
};

/** Endüktif yük (faz başına P, Q); düğmeyle devreye girer */
const zload = {
  terms: () => ({ a: [35, 0], b: [35, 74] }),
  init: () => ({ on: true }),
  stamp(ctx, p, s) {
    if (s.on) ctx.y(`${p.id}.a`, `${p.id}.b`, p.P / 3 / U0 ** 2, -p.Q / 3 / U0 ** 2);
  },
  act: (_sim, _p, s, _d, a) => {
    if (a === 'toggle') s.on = !s.on;
  },
  draw(p, s) {
    return hit(`${L('M35 0 V10 M35 64 V74')}${C(35, 37, 27, `hl-mot${s.on ? ' on' : ''}`)}${T(35, 34, 'M 3~', 'hl-t hl-strong')}${T(35, 47, `${fmt(p.P / 1000, 1)} kW`, 'hl-n')}`, 'toggle', `${p.label} ${s.on ? 'durdur' : 'çalıştır'}`, { pressed: s.on });
  },
};
const cap = {
  terms: () => ({ a: [0, 0], b: [0, 100] }),
  init: () => ({ on: false }),
  stamp(ctx, p, s) {
    if (s.on) ctx.y(`${p.id}.a`, `${p.id}.b`, 1e-9, p.Q / 3 / U0 ** 2);
  },
  act(_sim, _p, s, _d, a) {
    if (a === 'toggle') s.on = !s.on;
  },
  draw(p, s) {
    return hit(`<rect class="hl-area" x="-20" y="0" width="44" height="100"/>${L('M0 0 V12 M0 28 V58 M0 66 V100')}${L(s.on ? 'M0 28 V12' : 'M0 28 L-9 13', `hl-s hl-arm${s.on ? ' on' : ''}`)}${L('M-12 58 H12 M-12 66 H12')}${T(8, 25, p.label, 'hl-t', 'start')}${T(16, 65, `${fmt(p.Q / 1000, 1)}`, 'hl-n', 'start')}${T(16, 76, 'kVAr', 'hl-n', 'start')}`, 'toggle', `Kademe ${p.label} ${s.on ? 'çıkar' : 'ekle'}`, { pressed: s.on });
  },
};
/** Reaktif güç rölesi: akım trafosundan ölçer, otomatikte kademe ekler/çıkarır */
const varrole = {
  terms: () => ({ i: [0, 0], o: [0, 60] }),
  init: () => ({ auto: false, wait: 0 }),
  stamp: (ctx, p) => ctx.r(`${p.id}.i`, `${p.id}.o`, RC),
  meas(sim, p) {
    const I = I2(sim, p, 'i', 'o');
    const V = sim.V(`${p.id}.o`);
    const n = sim.V(p.ref);
    const u = cx.sub(V, n);
    const S = cx.scale([u[0] * I[0] + u[1] * I[1], u[1] * I[0] - u[0] * I[1]], 3);
    const P = Math.max(0, S[0]);
    const Q = Math.abs(S[1]) < 1 ? 0 : S[1];
    const SS = Math.hypot(P, Q);
    return { P, Q, S: SS, pf: SS > 5 ? P / SS : 1, I: cx.abs(I), ratio: P > 5 ? (Math.abs(Q) / P) * 100 : 0, kind: Q >= 0 ? 'endüktif' : 'kapasitif' };
  },
  step(sim, p, s, _d, dt) {
    if (!s.auto) return false;
    const m = this.meas(sim, p);
    const caps = p.caps.map((id) => [sim.byId[id], sim.s[id]]);
    let best = null;
    for (const [c, cs] of caps) {
      const after = m.Q + (cs.on ? c.Q : -c.Q);
      if (Math.abs(after) < Math.abs(m.Q) - 200 && (!best || Math.abs(after) < best.v)) best = { cs, v: Math.abs(after), c };
    }
    s.need = !!best;
    if (!best) {
      s.wait = 0;
      return false;
    }
    s.wait += dt;
    if (s.wait < 1.2) return false;
    s.wait = 0;
    best.cs.on = !best.cs.on;
    sim.say(`Röle ${best.c.label} kademesini ${best.cs.on ? 'devreye aldı' : 'çıkardı'}`);
    return true;
  },
  busy: (_sim, _p, s) => s.auto && s.need !== false,
  act(sim, _p, s, _d, a) {
    if (a !== 'auto') return;
    s.auto = !s.auto;
    s.need = undefined;
    sim.say(`Reaktif güç rölesi: ${s.auto ? 'otomatik' : 'elle'}`);
  },
  draw(p, s, _d, sim) {
    const m = this.meas(sim, p);
    return `${L('M0 0 V60')}<ellipse class="hl-s" cx="0" cy="30" rx="13" ry="6"/>${L('M13 30 H34', 'hl-dashl')}${R(34, -8, 150, 76, 6, 'hl-mod')}${R(42, 0, 134, 40, 4, 'hl-lcd')}${T(50, 15, `cos φ ${m.pf.toFixed(2).replace('.', ',')}`, 'hl-lcdt', 'start')}${T(50, 32, `%${fmt(m.ratio, 0)} ${m.Q === 0 ? '' : m.kind}`, 'hl-lcdt', 'start')}${hit(`${R(42, 46, 134, 17, 8, `hl-btn${s.auto ? ' on' : ''}`)}${T(109, 58, s.auto ? 'otomatik' : 'elle (otomatiğe al)', 'hl-n hl-strong')}`, 'auto', 'Reaktif güç rölesi: otomatik/elle', { pressed: s.auto })}`;
  },
};

export const PARTS = {
  src1: source(1),
  src3: source(3),
  mcb,
  rcd,
  sw1,
  sw2,
  swv,
  swx,
  push,
  swup,
  sel3,
  lamp,
  avize,
  j,
  box,
  note,
  art,
  impuls,
  merdiven,
  pir,
  coil: coilP,
  contact,
  button,
  main,
  thermal,
  motor3,
  pump,
  tank,
  tube,
  appl,
  person,
  apt,
  link,
  transfer,
  zload,
  cap,
  varrole,
};
