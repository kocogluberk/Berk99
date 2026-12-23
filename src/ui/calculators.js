// Araçlar sekmesi: elektronik hesaplayıcıları. Üstte saf hesap fonksiyonları (test edilir), altta panel.
import { fmt } from '../format.js';
import { plot } from '../lessons/kit.js';
import { FIG_PRINT } from './blocks.js';

// ---------------------------------------------------------------- saf hesaplar

/** "4k7", "10k", "2.2M", "100n", "4,7 µ", "0.5" → sayı (SI önekleri) */
export function parseSI(s) {
  if (typeof s === 'number') return s;
  let t = String(s ?? '').trim().replace(/\s/g, '').replace(',', '.').replace(/Ω|ohm|F|V|A|W|Hz|s$/gi, '');
  if (!t) return NaN;
  const P = { p: 1e-12, n: 1e-9, u: 1e-6, µ: 1e-6, μ: 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9, R: 1 };
  // 4k7 biçimi
  const mid = /^(\d+)([pnuµμmkKMGR])(\d+)$/.exec(t);
  if (mid) return Number(`${mid[1]}.${mid[3]}`) * P[mid[2]];
  const m = /^([-+]?\d*\.?\d+(?:e[-+]?\d+)?)([pnuµμmkKMGR]?)$/.exec(t);
  if (!m) return NaN;
  return Number(m[1]) * (m[2] ? P[m[2]] : 1);
}

export const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
export const E24 = [1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];

/** En yakın standart değer. mode: 'near' | 'up' (güvenli taraf: büyüğe yuvarla) */
export function nearestE(value, series = E12, mode = 'near') {
  if (!(value > 0)) return NaN;
  const dec = Math.floor(Math.log10(value));
  const cands = [];
  for (const d of [dec - 1, dec, dec + 1]) for (const b of series) cands.push(Number((b * 10 ** d).toPrecision(3)));
  if (mode === 'up') return cands.filter((c) => c >= value * 0.9999).sort((a, b) => a - b)[0];
  return cands.reduce((best, c) => (Math.abs(Math.log(c / value)) < Math.abs(Math.log(best / value)) ? c : best));
}

export const COLOR_NAMES = ['Siyah', 'Kahverengi', 'Kırmızı', 'Turuncu', 'Sarı', 'Yeşil', 'Mavi', 'Mor', 'Gri', 'Beyaz'];
export const COLOR_CSS = ['#111', '#7a4a1e', '#d62828', '#f77f00', '#f5d000', '#2a9d4a', '#1d4ed8', '#7b2cbf', '#8d8d8d', '#f5f5f5'];
const TOL = { 1: ['Kahverengi', '#7a4a1e'], 2: ['Kırmızı', '#d62828'], 5: ['Altın', '#c9a227'], 10: ['Gümüş', '#bfc3c8'] };

/** Direnç değerinden renk bantları: [{ name, css, role }] */
export function colorCode(R, bands = 4, tol = 5) {
  const digits = bands === 5 ? 3 : 2;
  if (!(R > 0)) return [];
  let exp = Math.floor(Math.log10(R)) - (digits - 1);
  let sig = Math.round(R / 10 ** exp);
  if (sig >= 10 ** digits) {
    sig = Math.round(sig / 10);
    exp += 1;
  }
  const out = String(sig)
    .padStart(digits, '0')
    .split('')
    .map((d, i) => ({ name: COLOR_NAMES[d], css: COLOR_CSS[d], role: `${i + 1}. hane (${d})` }));
  if (exp === -1) out.push({ name: 'Altın', css: '#c9a227', role: 'çarpan ×0,1' });
  else if (exp === -2) out.push({ name: 'Gümüş', css: '#bfc3c8', role: 'çarpan ×0,01' });
  else out.push({ name: COLOR_NAMES[exp], css: COLOR_CSS[exp], role: `çarpan ×${(10 ** exp).toLocaleString('tr-TR')}` });
  const [tn, tc] = TOL[tol] || TOL[5];
  out.push({ name: tn, css: tc, role: `tolerans ±%${tol}` });
  return out;
}

/** Bant hanelerinden değer: digits [d1, d2(, d3)], çarpan üssü (−2..9) */
export function decodeBands(digits, exp) {
  return Number(digits.join('')) * 10 ** exp;
}

/** LED seri direnci */
export function ledResistor(Vs, Vf, I) {
  const R = (Vs - Vf) / I;
  const Rstd = nearestE(R, E12, 'up');
  const Iact = (Vs - Vf) / Rstd;
  const P = (Vs - Vf) * Iact;
  return { R, Rstd, Iact, P, Pstd: P <= 0.125 ? 0.125 : P <= 0.25 ? 0.25 : P <= 0.5 ? 0.5 : 1 };
}

/** Gerilim bölücü */
export function divider(Vin, R1, R2) {
  const Vout = (Vin * R2) / (R1 + R2);
  return { Vout, I: Vin / (R1 + R2), ratio: R2 / (R1 + R2) };
}

/** Hedef çıkış için R2 (R1 verili) */
export function dividerR2(Vin, Vout, R1) {
  return (Vout * R1) / (Vin - Vout);
}

/** Ohm/güç çarkı: V, I, R, P'den herhangi ikisi → hepsi */
export function ohm({ V, I, R, P }) {
  const has = (x) => Number.isFinite(x) && x !== null;
  if (has(V) && has(I)) return { V, I, R: V / I, P: V * I };
  if (has(V) && has(R)) return { V, R, I: V / R, P: (V * V) / R };
  if (has(V) && has(P)) return { V, P, I: P / V, R: (V * V) / P };
  if (has(I) && has(R)) return { I, R, V: I * R, P: I * I * R };
  if (has(I) && has(P)) return { I, P, V: P / I, R: P / (I * I) };
  if (has(R) && has(P)) return { R, P, V: Math.sqrt(P * R), I: Math.sqrt(P / R) };
  return null;
}

/** RC zaman sabiti */
export function rc(R, C) {
  const tau = R * C;
  return { tau, t63: tau, t99: 5 * tau, fc: 1 / (2 * Math.PI * tau) };
}

/** 555 kararsız */
export function astable555(R1, R2, C) {
  const tH = 0.693 * (R1 + R2) * C;
  const tL = 0.693 * R2 * C;
  return { f: 1 / (tH + tL), duty: tH / (tH + tL), tH, tL };
}

/** Hedef frekans için R2 (R1 ve C verili) */
export function astable555R2(f, R1, C) {
  return (1.44 / (f * C) - R1) / 2;
}

export function seriesR(list) {
  return list.reduce((s, x) => s + x, 0);
}
export function parallelR(list) {
  return 1 / list.reduce((s, x) => s + 1 / x, 0);
}

/** Pil ömrü (saat) */
export function batteryLife(mAh, mA, eff = 0.8) {
  return (mAh * eff) / mA;
}

/** ADC */
export function adcToV(value, bits = 10, vref = 5) {
  return (value * vref) / (2 ** bits - 1);
}
export function vToAdc(V, bits = 10, vref = 5) {
  return Math.round((V / vref) * (2 ** bits - 1));
}

// ---------------------------------------------------------------- panel

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const f3 = (v, u) => fmt(v, u);

/**
 * Her hesaplayıcı: { id, title, icon, fields: [{k, label, def, unit, kind?: 'select', options?}], run(vals) → { html, apply? } }
 * apply: { type, props, label } → seçili parça o türdeyse "Seçili parçaya uygula" düğmesi çıkar.
 */
export const CALCS = [
  {
    id: 'color',
    title: 'Direnç renk kodu',
    icon: '🎨',
    fields: [
      { k: 'R', label: 'Direnç', def: '4k7', unit: 'Ω' },
      { k: 'bands', label: 'Bant', kind: 'select', options: [['4', '4 bant (karbon)'], ['5', '5 bant (metal film)']], def: '4' },
      { k: 'tol', label: 'Tolerans', kind: 'select', options: [['5', '±%5'], ['1', '±%1'], ['2', '±%2'], ['10', '±%10']], def: '5' },
    ],
    run: (v) => {
      const R = parseSI(v.R);
      if (!(R > 0)) return { html: '<p class="muted">Geçerli bir direnç gir (ör. 220, 4k7, 1M).</p>' };
      const bands = colorCode(R, Number(v.bands), Number(v.tol));
      const std = nearestE(R, Number(v.bands) === 5 ? E24 : E12);
      return {
        html: `<div class="cc-bar">${bands.map((b) => `<span class="cc-band" style="background:${b.css}" title="${esc(b.name)}"></span>`).join('')}</div>
          <ol class="cc-list">${bands.map((b) => `<li><span class="cc-dot" style="background:${b.css}"></span><b>${esc(b.name)}</b> — ${esc(b.role)}</li>`).join('')}</ol>
          ${Math.abs(std - R) / R > 0.001 ? `<p class="ex-t ex-note">${f3(R, 'Ω')} standart bir değer değil; en yakın standart: <b>${f3(std, 'Ω')}</b>.</p>` : '<p class="ex-t ex-ok">Standart (E-serisi) bir değer.</p>'}`,
        apply: { type: 'resistor', props: { resistance: R, tolerance: Number(v.tol), kind: Number(v.bands) === 5 ? 'metal' : 'carbon' }, label: `${f3(R, 'Ω')} uygula` },
      };
    },
  },
  {
    id: 'led',
    title: 'LED seri direnci',
    icon: '💡',
    fields: [
      { k: 'Vs', label: 'Besleme', def: '5', unit: 'V' },
      { k: 'Vf', label: 'LED eşiği (Vf)', kind: 'select', options: [['1.9', 'Kırmızı 1,9 V'], ['2.05', 'Sarı 2,05 V'], ['2.2', 'Yeşil 2,2 V'], ['3.1', 'Mavi/Beyaz 3,1 V']], def: '1.9' },
      { k: 'I', label: 'İstenen akım', def: '15m', unit: 'A' },
    ],
    run: (v) => {
      const Vs = parseSI(v.Vs);
      const Vf = Number(v.Vf);
      const I = parseSI(v.I);
      if (!(Vs > Vf) || !(I > 0)) return { html: '<p class="ex-t ex-warn">Besleme LED eşiğinden büyük, akım pozitif olmalı.</p>' };
      const r = ledResistor(Vs, Vf, I);
      return {
        html: `<div class="ex-f">R = (V_kaynak − V_f) / I = (${Vs} − ${Vf}) / ${f3(I, 'A')} = ${f3(r.R, 'Ω')}</div>
          <p class="ex-t">Standart değere <b>yukarı</b> yuvarla (akım biraz azalsın, LED korunsun): <b>${f3(r.Rstd, 'Ω')}</b></p>
          <div class="ex-f">Gerçek akım = (${Vs} − ${Vf}) / ${f3(r.Rstd, 'Ω')} = ${f3(r.Iact, 'A')}\nDirençteki güç = ${f3(r.P, 'W')} → ${r.Pstd} W direnç yeterli</div>`,
        apply: { type: 'resistor', props: { resistance: r.Rstd }, label: `${f3(r.Rstd, 'Ω')} uygula` },
      };
    },
  },
  {
    id: 'div',
    title: 'Gerilim bölücü',
    icon: '➗',
    fields: [
      { k: 'Vin', label: 'Giriş', def: '9', unit: 'V' },
      { k: 'R1', label: 'R1 (üst)', def: '10k', unit: 'Ω' },
      { k: 'R2', label: 'R2 (alt)', def: '4k7', unit: 'Ω' },
      { k: 'target', label: 'Hedef çıkış (isteğe bağlı)', def: '', unit: 'V' },
    ],
    run: (v) => {
      const Vin = parseSI(v.Vin);
      const R1 = parseSI(v.R1);
      const R2 = parseSI(v.R2);
      if (!(R1 > 0 && R2 > 0)) return { html: '<p class="muted">R1 ve R2 gir.</p>' };
      const d = divider(Vin, R1, R2);
      let html = `<div class="ex-f">V_çıkış = V_giriş · R2 / (R1 + R2) = ${Vin} × ${f3(R2, 'Ω')} / ${f3(R1 + R2, 'Ω')} = ${f3(d.Vout, 'V')}</div>
        <p class="ex-t">Bölücüden ${f3(d.I, 'A')} akım geçer. Çıkışa bağlanan yük, R2’den çok küçük değilse çıkışı düşürür (yükleme etkisi).</p>`;
      const T = parseSI(v.target);
      let apply;
      if (T > 0 && T < Vin) {
        const r2 = dividerR2(Vin, T, R1);
        const std = nearestE(r2, E24);
        html += `<div class="ex-f">Hedef ${f3(T, 'V')} için: R2 = V_çıkış · R1 / (V_giriş − V_çıkış) = ${f3(r2, 'Ω')} → standart ${f3(std, 'Ω')} (çıkış ${f3(divider(Vin, R1, std).Vout, 'V')})</div>`;
        apply = { type: 'resistor', props: { resistance: std }, label: `R2 = ${f3(std, 'Ω')} uygula` };
      }
      return { html, apply };
    },
  },
  {
    id: 'ohm',
    title: 'Ohm ve güç çarkı',
    icon: '⚡',
    hint: 'Herhangi iki değeri gir, diğerleri hesaplansın (boş bırakılanlar bilinmeyen).',
    fields: [
      { k: 'V', label: 'Gerilim V', def: '9', unit: 'V' },
      { k: 'I', label: 'Akım I', def: '', unit: 'A' },
      { k: 'R', label: 'Direnç R', def: '330', unit: 'Ω' },
      { k: 'P', label: 'Güç P', def: '', unit: 'W' },
    ],
    run: (v) => {
      const vals = Object.fromEntries(['V', 'I', 'R', 'P'].map((k) => [k, v[k] === '' ? null : parseSI(v[k])]));
      const known = Object.entries(vals).filter(([, x]) => Number.isFinite(x));
      if (known.length < 2) return { html: '<p class="muted">En az iki değer gir.</p>' };
      const r = ohm(Object.fromEntries(known.slice(0, 2)));
      return {
        html: `<div class="ohm-grid">${['V', 'I', 'R', 'P'].map((k) => `<div><span>${k}</span><b>${f3(r[k], { V: 'V', I: 'A', R: 'Ω', P: 'W' }[k])}</b></div>`).join('')}</div>
          <div class="ex-f">V = I·R   I = V/R   R = V/I\nP = V·I = I²·R = V²/R</div>`,
      };
    },
  },
  {
    id: 'rc',
    title: 'RC zaman sabiti',
    icon: '⏱',
    fields: [
      { k: 'R', label: 'Direnç', def: '10k', unit: 'Ω' },
      { k: 'C', label: 'Kapasite', def: '100u', unit: 'F' },
      { k: 'V', label: 'Besleme', def: '5', unit: 'V' },
    ],
    run: (v) => {
      const R = parseSI(v.R);
      const C = parseSI(v.C);
      const V = parseSI(v.V) || 5;
      if (!(R > 0 && C > 0)) return { html: '<p class="muted">R ve C gir (ör. 10k ve 100u).</p>' };
      const r = rc(R, C);
      const pts = Array.from({ length: 61 }, (_, i) => {
        const t = (i / 60) * 5 * r.tau;
        return [t, V * (1 - Math.exp(-t / r.tau))];
      });
      return {
        html: `<div class="ex-f">τ = R · C = ${f3(R, 'Ω')} × ${f3(C, 'F')} = ${f3(r.tau, 's')}\n1τ → %63 dolu, 5τ = ${f3(r.t99, 's')} → %99 dolu\nf_kesim = 1 / (2π·τ) = ${f3(r.fc, 'Hz')}</div>
          <figure class="ls-fig">${plot({ series: [{ pts, label: 'V_C (dolma)' }], x0: 0, x1: 5 * r.tau, y0: 0, y1: V * 1.05, xlabel: 't (s)', ylabel: 'V_C (V)', vlines: [{ x: r.tau, label: '1τ' }], hlines: [{ y: V * 0.632, label: '%63' }], w: 320, h: 160 })}${FIG_PRINT}</figure>`,
        apply: { type: 'capacitor', props: { capacitance: C * 1e6 }, label: `C = ${f3(C, 'F')} uygula` },
      };
    },
  },
  {
    id: '555',
    title: '555 kararsız (astable)',
    icon: '〰',
    fields: [
      { k: 'R1', label: 'R1', def: '1k', unit: 'Ω' },
      { k: 'R2', label: 'R2', def: '47k', unit: 'Ω' },
      { k: 'C', label: 'C', def: '10u', unit: 'F' },
      { k: 'f', label: 'Hedef frekans (isteğe bağlı)', def: '', unit: 'Hz' },
    ],
    run: (v) => {
      const R1 = parseSI(v.R1);
      const R2 = parseSI(v.R2);
      const C = parseSI(v.C);
      if (!(R1 > 0 && R2 > 0 && C > 0)) return { html: '<p class="muted">R1, R2 ve C gir.</p>' };
      const a = astable555(R1, R2, C);
      let html = `<div class="ex-f">t_yüksek = 0,693·(R1+R2)·C = ${f3(a.tH, 's')}\nt_düşük = 0,693·R2·C = ${f3(a.tL, 's')}\nf = 1,44 / ((R1 + 2·R2)·C) = ${f3(a.f, 'Hz')}\nDoluluk = %${(a.duty * 100).toFixed(1)}</div>`;
      const F = parseSI(v.f);
      let apply;
      if (F > 0) {
        const r2 = astable555R2(F, R1, C);
        if (r2 > 0) {
          const std = nearestE(r2, E24);
          html += `<div class="ex-f">${f3(F, 'Hz')} için R2 = (1,44 / (f·C) − R1) / 2 = ${f3(r2, 'Ω')} → standart ${f3(std, 'Ω')} (f ≈ ${f3(astable555(R1, std, C).f, 'Hz')})</div>`;
          apply = { type: 'resistor', props: { resistance: std }, label: `R2 = ${f3(std, 'Ω')} uygula` };
        } else html += '<p class="ex-t ex-warn">Bu C ile o frekansa ulaşılamaz; C’yi küçült.</p>';
      }
      return { html, apply };
    },
  },
  {
    id: 'sp',
    title: 'Seri / paralel direnç',
    icon: '⫴',
    fields: [{ k: 'list', label: 'Dirençler (virgül/boşluk ile)', def: '220 330 470', unit: '' }],
    run: (v) => {
      const list = String(v.list)
        .split(/[\s;]+|,(?=\s|\d*[a-zA-Zµ]?\s*$)/)
        .map(parseSI)
        .filter((x) => x > 0);
      if (list.length < 2) return { html: '<p class="muted">En az iki direnç gir (ör. 220 330 470).</p>' };
      const s = seriesR(list);
      const p = parallelR(list);
      return {
        html: `<div class="ex-f">Seri: R = ${list.map((x) => f3(x, 'Ω')).join(' + ')} = ${f3(s, 'Ω')}\nParalel: 1/R = ${list.map((x) => `1/${f3(x, 'Ω')}`).join(' + ')} → R = ${f3(p, 'Ω')}</div>
          <p class="ex-t ex-note">Paralel eşdeğer her zaman en küçük dirençten de küçüktür; seri eşdeğer en büyüğünden de büyüktür.</p>`,
      };
    },
  },
  {
    id: 'bat',
    title: 'Pil ömrü',
    icon: '🔋',
    fields: [
      { k: 'cap', label: 'Pil kapasitesi', def: '2000', unit: 'mAh' },
      { k: 'I', label: 'Ortalama akım', def: '25', unit: 'mA' },
    ],
    run: (v) => {
      const cap = parseSI(v.cap);
      const I = parseSI(v.I);
      if (!(cap > 0 && I > 0)) return { html: '<p class="muted">Kapasite ve akım gir.</p>' };
      const h = cap / I;
      const hr = batteryLife(cap, I);
      return {
        html: `<div class="ex-f">t = kapasite / akım = ${cap} mAh / ${I} mA = ${h.toFixed(1)} saat (ideal)\nGerçekçi (%80 verim): ≈ ${hr.toFixed(1)} saat ≈ ${(hr / 24).toFixed(1)} gün</div>
          <p class="ex-t ex-note">Yüksek akımda piller daha az kapasite verir; uyku modu ve PWM ömrü uzatır.</p>`,
      };
    },
  },
  {
    id: 'adc',
    title: 'ADC ↔ gerilim',
    icon: '📶',
    fields: [
      { k: 'bits', label: 'Çözünürlük', kind: 'select', options: [['10', '10 bit (Uno: 0–1023)'], ['12', '12 bit (ESP32: 0–4095)'], ['16', '16 bit (Pico read_u16)']], def: '10' },
      { k: 'vref', label: 'Referans', def: '5', unit: 'V' },
      { k: 'val', label: 'Okunan değer', def: '512', unit: '' },
      { k: 'V', label: 'ya da gerilim', def: '', unit: 'V' },
    ],
    run: (v) => {
      const bits = Number(v.bits);
      const vref = parseSI(v.vref);
      const max = 2 ** bits - 1;
      let html = `<div class="ex-f">1 basamak = V_ref / ${max} = ${f3(vref / max, 'V')}</div>`;
      const val = parseSI(v.val);
      if (Number.isFinite(val)) html += `<div class="ex-f">V = değer × V_ref / ${max} = ${val} × ${vref} / ${max} = ${f3(adcToV(val, bits, vref), 'V')}</div>`;
      const V = parseSI(v.V);
      if (Number.isFinite(V)) html += `<div class="ex-f">değer = V / V_ref × ${max} = ${vToAdc(V, bits, vref)}</div>`;
      return { html };
    },
  },
];

/** Araçlar paneli. opts: { selected() → comp|null, apply(comp, props), openGlossary?(), openFormulas?() } */
export class ToolsPanel {
  constructor(root, opts = {}) {
    this.root = root;
    this.opts = opts;
    this.vals = {};
    this.calcs = opts.calcs || CALCS;
    if (opts.storageKey) {
      try {
        this.vals = JSON.parse(localStorage.getItem(opts.storageKey) || '{}') || {};
      } catch {
        this.vals = {};
      }
    }
    this.open = new Set([opts.firstOpen || this.calcs[0].id]);
    this.active = [...this.open][0];
    this.render();
  }

  render() {
    const anyExtra = this.opts.openGlossary || this.opts.openFormulas || this.opts.openData || this.opts.openPhoto || this.opts.openPcb || this.opts.openEng || this.opts.openRobot || this.opts.openDrone;
    const extra = !anyExtra ? '' : `<div class="tools-top">
        ${this.opts.openGlossary ? '<button type="button" class="small" data-gl="1">📖 Sözlük</button>' : ''}
        ${this.opts.openFormulas ? '<button type="button" class="small" data-fm="1">🧾 Formül kartları</button>' : ''}
        ${this.opts.openData ? '<button type="button" class="small" data-dl="1">📈 Veri analizi</button>' : ''}
        ${this.opts.openEng ? '<button type="button" class="small" data-eng="1">📐 Mühendislik analizi</button>' : ''}
        ${this.opts.openPhoto ? '<button type="button" class="small" data-ph="1">📷 Fotoğraftan kur</button>' : ''}
        ${this.opts.openPcb ? '<button type="button" class="small" data-pcb="1">🟩 PCB tasarla</button>' : ''}
        ${this.opts.openRobot ? '<button type="button" class="small" data-robot="1">🤖 Robot dünyası</button>' : ''}
        ${this.opts.openDrone ? '<button type="button" class="small" data-drone="1">🛩 Drone atölyesi</button>' : ''}
      </div>`;
    this.root.innerHTML = `<div class="tools">
      <h2 class="pane-title">${esc(this.opts.title || 'Araçlar')}</h2>
      <p class="hint">${this.opts.hint || 'Hesaplayıcılar formülü ve ara adımları gösterir. Bir parça seçiliyken sonucu tek tıkla ona uygulayabilirsin. Değerleri <code>4k7</code>, <code>100n</code>, <code>2,2M</code> gibi yazabilirsin.'}</p>
      ${extra}
      ${this.calcs.map(
        (c) => `<details class="calc" data-id="${c.id}" ${this.open.has(c.id) ? 'open' : ''}>
        <summary><span class="calc-ico">${c.icon}</span>${esc(c.title)}</summary>
        <div class="calc-body">
          ${c.hint ? `<p class="hint">${esc(c.hint)}</p>` : ''}
          <div class="calc-fields">${c.fields.map((f) => this.fieldHTML(c, f)).join('')}</div>
          <div class="calc-out"></div>
        </div></details>`,
      ).join('')}
      ${this.opts.footer || ''}
    </div>`;
    this.root.querySelector('[data-gl]')?.addEventListener('click', () => this.opts.openGlossary());
    this.root.querySelector('[data-fm]')?.addEventListener('click', () => this.opts.openFormulas());
    this.root.querySelector('[data-dl]')?.addEventListener('click', () => this.opts.openData());
    this.root.querySelector('[data-eng]')?.addEventListener('click', () => this.opts.openEng());
    this.root.querySelector('[data-pcb]')?.addEventListener('click', () => this.opts.openPcb());
    this.root.querySelector('[data-robot]')?.addEventListener('click', () => this.opts.openRobot());
    this.root.querySelector('[data-drone]')?.addEventListener('click', () => this.opts.openDrone());
    this.root.querySelector('[data-ph]')?.addEventListener('click', () => this.opts.openPhoto());
    for (const d of this.root.querySelectorAll('details.calc')) {
      const calc = this.calcs.find((c) => c.id === d.dataset.id);
      // açık ama önizlemede gösterilmeyen bir kısmın başlığına tıklamak onu kapatmaz, öne alır
      d.querySelector('summary').addEventListener('click', (e) => {
        if (!d.open || this.active === calc.id || !this.opts.onUpdate) return;
        e.preventDefault();
        this.active = calc.id;
        this.update(calc, d);
      });
      d.addEventListener('toggle', () => {
        if (d.open) this.open.add(calc.id);
        else this.open.delete(calc.id);
        // açılan hesaplayıcı önizlemede gösterilir; kapanınca açık kalan son hesaplayıcıya dönülür
        if (d.open) this.active = calc.id;
        else if (this.active === calc.id) this.active = [...this.open].pop() || null;
        const a = this.active && this.root.querySelector(`details.calc[data-id="${this.active}"]`);
        if (a) this.update(this.calcs.find((c) => c.id === this.active), a);
        else this.opts.onUpdate?.(null, null, null);
      });
      d.querySelectorAll('[data-k]').forEach((inp) => {
        inp.addEventListener('input', () => {
          this.active = calc.id;
          // seçim başka alanları doldurabilir (ör. armatür modeli → ışık akısı ve güç)
          const fill = calc.fields.find((f) => f.k === inp.dataset.k)?.fills?.(inp.value, (k) => d.querySelector(`[data-k="${k}"]`)?.value);
          if (fill) for (const [k, val] of Object.entries(fill)) {
            const t = d.querySelector(`[data-k="${k}"]`);
            if (t) t.value = val;
          }
          this.update(calc, d);
        });
        inp.addEventListener('focus', () => {
          if (this.active === calc.id) return;
          this.active = calc.id;
          this.update(calc, d);
        });
      });
      // alan düğmesi (ör. oda planını çiz): değerleri okur, dönüşte alanları doldurup yeniden hesaplar
      d.querySelectorAll('[data-act]').forEach((b) =>
        b.addEventListener('click', (e) => {
          e.preventDefault();
          const f = calc.fields.find((x) => x.k === b.dataset.act);
          const vals = {};
          d.querySelectorAll('[data-k]').forEach((inp) => (vals[inp.dataset.k] = inp.value));
          f?.action?.run(vals, (patch) => {
            for (const [k, val] of Object.entries(patch)) {
              const t = d.querySelector(`[data-k="${k}"]`);
              if (t) t.value = val;
            }
            this.active = calc.id;
            this.update(calc, d);
          });
        }),
      );
      this.update(calc, d);
    }
  }

  fieldHTML(c, f) {
    const v = this.vals[c.id]?.[f.k] ?? f.def;
    if (f.kind === 'hidden') return `<input type="hidden" data-k="${f.k}" value="${esc(v)}"/>`;
    if (f.kind === 'select')
    {
      // seçenekler düz [değer, ad] ya da gruplu { group, options: [[değer, ad], …] } olabilir
      const opt = ([ov, on]) => `<option value="${ov}" ${String(ov) === String(v) ? 'selected' : ''}>${esc(on)}</option>`;
      const body = f.options.map((o) => (Array.isArray(o) ? opt(o) : `<optgroup label="${esc(o.group)}">${o.options.map(opt).join('')}</optgroup>`)).join('');
      const act = f.action ? `<button type="button" class="small calc-act" data-act="${f.k}">${esc(f.action.label)}</button>` : '';
      return `<label class="pfield">${esc(f.label)}${act ? `<span class="calc-sel-act"><select data-k="${f.k}">${body}</select>${act}</span>` : `<select data-k="${f.k}">${body}</select>`}</label>`;
    }
    return `<label class="pfield">${esc(f.label)}<span class="r-num"><input type="text" data-k="${f.k}" value="${esc(v)}" spellcheck="false" autocomplete="off"/><span>${esc(f.unit || '')}</span></span></label>`;
  }

  update(calc, d) {
    const vals = {};
    d.querySelectorAll('[data-k]').forEach((inp) => (vals[inp.dataset.k] = inp.value));
    this.vals[calc.id] = vals;
    if (this.opts.storageKey) {
      try {
        localStorage.setItem(this.opts.storageKey, JSON.stringify(this.vals));
      } catch {
        /* depolama yok */
      }
    }
    let res;
    try {
      res = calc.run(vals);
    } catch {
      res = { html: '<p class="ex-t ex-warn">Hesaplanamadı; değerleri kontrol et.</p>' };
    }
    const out = d.querySelector('.calc-out');
    const sel = this.opts.selected?.();
    let btn = '';
    if (res.apply) {
      const ok = sel && sel.type === res.apply.type;
      btn = `<button type="button" class="small ${ok ? 'primary' : ''}" data-apply="1" ${ok ? '' : 'disabled'} title="${ok ? `${esc(sel.label)} parçasına uygula` : `Önce sahnede bir ${res.apply.type === 'resistor' ? 'direnç' : 'kondansatör'} seç`}">↳ ${esc(res.apply.label)}${ok ? ` → ${esc(sel.label)}` : ''}</button>`;
    }
    out.innerHTML = res.html + btn;
    if (this.opts.onUpdate) for (const x of this.root.querySelectorAll('details.calc')) x.classList.toggle('shown', x.dataset.id === this.active);
    if (calc.id === this.active) this.opts.onUpdate?.(calc, vals, res);
    out.querySelector('[data-apply]')?.addEventListener('click', () => {
      const s = this.opts.selected?.();
      if (s && s.type === res.apply.type) this.opts.apply?.(s, res.apply.props);
      this.update(calc, d);
    });
  }

  /** seçim değişince "uygula" düğmelerini tazele */
  refresh() {
    for (const d of this.root.querySelectorAll('details.calc[open]')) this.update(this.calcs.find((c) => c.id === d.dataset.id), d);
  }
}
