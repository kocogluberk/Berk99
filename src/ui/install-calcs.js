// Tesisat sekmesi: iç aydınlatma ve elektrik tesisatı hesapları (230/400 V, konut ve küçük işyeri).
// Üstte saf hesap fonksiyonları (test edilir), altta ToolsPanel'e verilen hesaplayıcı tanımları.

// ---------------------------------------------------------------- yardımcılar

/** "2,5" / "2.5" / " 12 " → sayı; boş ya da geçersizse NaN */
export function num(s) {
  if (typeof s === 'number') return s;
  const t = String(s ?? '')
    .trim()
    .replace(/\s/g, '')
    .replace(',', '.');
  return t === '' ? NaN : Number(t);
}

/** Türkçe sayı biçimi: 1234,5 → "1.234,5" */
export function nf(x, d = 1) {
  if (!Number.isFinite(x)) return '—';
  return x.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: d });
}

import { t as tr } from '../i18n.js';
import { FIXTURE_TYPES, fixtureById, fixtureOptions, fixtureWarnings, beamM } from './fixtures.js';
import { SOCKET_MODELS, socketById, socketOptions } from './sockets.js';
import { SHAPE_PRESETS, lampLayout, makeShape, parsePlan, presetPoints, validate } from './room-shape.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

// ---------------------------------------------------------------- aydınlatma (lümen yöntemi)

/** Mekâna göre önerilen ortalama aydınlık düzeyi (lüks), EN 12464-1 ve yaygın uygulamaya göre yuvarlatılmış */
export const LUX_PRESETS = [
  ['living', 'Oturma odası / salon', 150],
  ['kitchen', 'Mutfak (genel; tezgâha dolap altı ışık)', 200],
  ['bed', 'Yatak odası', 100],
  ['bath', 'Banyo / WC', 200],
  ['child', 'Çocuk odası (genel; ders için masa lambası)', 150],
  ['study', 'Çalışma odası / ev ofisi (genel; masaya masa lambası)', 300],
  ['class', 'Sınıf', 300],
  ['corridor', 'Antre / koridor (sigorta kutusu burada)', 100],
  ['shop', 'Mağaza satış alanı', 500],
  ['workshop', 'Atölye (ince iş)', 750],
  ['store', 'Depo / otopark', 75],
];

/** Oda indeksi k = L·W / (hm·(L+W)); hm: armatür ile çalışma düzlemi arası yükseklik */
export function roomIndex(L, W, hm) {
  return (L * W) / (hm * (L + W));
}

const K_STEPS = [0.6, 0.8, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5];
/** Doğrudan ışık veren tipik LED tavan armatürü için kullanım faktörü (tavan/duvar/zemin yansıtma) */
export const UF_TABLE = {
  light: [0.45, 0.53, 0.59, 0.65, 0.69, 0.75, 0.79, 0.82, 0.86, 0.88], // 0,7 / 0,5 / 0,2
  medium: [0.38, 0.45, 0.51, 0.57, 0.61, 0.67, 0.71, 0.74, 0.78, 0.8], // 0,5 / 0,3 / 0,2
  dark: [0.33, 0.4, 0.45, 0.51, 0.55, 0.61, 0.65, 0.68, 0.72, 0.75], // 0,3 / 0,1 / 0,1
};

/** Oda indeksinden kullanım faktörü (tablo arası doğrusal ara değer) */
export function utilization(k, refl = 'medium') {
  const row = UF_TABLE[refl] || UF_TABLE.medium;
  if (!(k > K_STEPS[0])) return row[0];
  if (k >= K_STEPS[K_STEPS.length - 1]) return row[row.length - 1];
  let i = 1;
  while (K_STEPS[i] < k) i++;
  const t = (k - K_STEPS[i - 1]) / (K_STEPS[i] - K_STEPS[i - 1]);
  return row[i - 1] + t * (row[i] - row[i - 1]);
}

/** N armatürü L×W odaya en düzgün dağıtan ızgara: nx (uzun kenar boyunca) × ny */
export function gridFor(N, L, W) {
  let best = null;
  for (let nx = 1; nx <= N; nx++) {
    const ny = Math.ceil(N / nx);
    const total = nx * ny;
    // armatür aralıkları iki yönde de birbirine yakın olsun; fazladan armatür cezalı
    const sx = L / nx;
    const sy = W / ny;
    const score = Math.abs(Math.log(sx / sy)) + (total - N) * 0.35;
    if (!best || score < best.score - 1e-9) best = { nx, ny, total, score };
  }
  return { nx: best.nx, ny: best.ny, total: best.total };
}

/**
 * Lümen (verim) yöntemi: N = E·A / (Φ·UF·MF)
 * @returns {{A, hm, k, uf, Nexact, N, nx, ny, Eact, P, wpm2, sx, sy, spacingOk}}
 */
export function lumenMethod({ L, W, H, work = 0.75, E, flux, watt = 0, refl = 'medium', mf = 0.8, shape = null, n = 0, maxN = Infinity }) {
  // dikdörtgen olmayan planda alan ve çevre çokgenden: k = 2·A / (hm·P) (dikdörtgende L·W / (hm·(L+W)))
  const poly = shape && !shape.rect ? shape : null;
  const A = poly ? poly.A : L * W;
  const hm = Math.max(0.3, H - work);
  const k = poly ? (2 * A) / (hm * poly.P) : roomIndex(L, W, hm);
  const uf = utilization(k, refl);
  const Nexact = (E * A) / (flux * uf * mf);
  // hedefin %90'ı kabul edilir (lümen yöntemi ±%10 kesinliktedir; fazladan armatür eklemek yerine yuvarlanır),
  // dekoratif ana armatür (avize) oda başına sınırlı; elle girilen sayı her şeyin önüne geçer
  const Nauto = Math.min(maxN, Math.max(1, Math.ceil(Nexact * 0.9 - 1e-9)));
  const manual = n >= 1;
  const N0 = manual ? Math.round(n) : Nauto;
  if (poly) {
    // armatürler plan parçalarına alanla orantılı dağıtılır, her parçada düzgün ızgara
    const lay = lampLayout(poly, N0);
    const N = lay.pts.length;
    let sx = 0;
    for (const q of lay.parts) sx = Math.max(sx, (q.r.x1 - q.r.x0) / q.nx, (q.r.z1 - q.r.z0) / q.ny);
    const Eact = (N * flux * uf * mf) / A;
    const P = N * watt;
    return { A, hm, k, uf, Nexact, Nauto, manual, N, nx: N, ny: 1, Eact, P, wpm2: P / A, sx, sy: sx, spacingOk: sx <= 1.5 * hm + 1e-9, lamps: lay.pts, parts: lay.parts };
  }
  const g = lampRows(N0, L, W);
  const N = g.lamps.length;
  const Eact = (N * flux * uf * mf) / A;
  const P = N * watt;
  // düzgünlük için armatür aralığı ≲ 1,5·hm (tipik geniş açılı armatür)
  return { A, hm, k, uf, Nexact, Nauto, manual, N, nx: g.nx, ny: g.ny, rows: g.rows, Eact, P, wpm2: P / A, sx: g.sx, sy: g.sy, spacingOk: Math.max(g.sx, g.sy) <= 1.5 * hm + 1e-9, lamps: g.lamps };
}

/**
 * N armatürü L×W odaya sıralar hâlinde dağıt: sıra sayısı aralıkları kareye yakın tutar, sıralardaki adetler en çok 1 farklıdır
 * (ör. 5 → 3 + 2, kaydırmalı). Tam ızgara için fazladan armatür eklenmez.
 * @returns { lamps: [[x, z]], rows: [adet], nx, ny, sx, sy }
 */
export function lampRows(N, L, W) {
  const alongX = L >= W;
  const long = alongX ? L : W;
  const short = alongX ? W : L;
  let best = null;
  for (let ny = 1; ny <= N; ny++) {
    const base = Math.floor(N / ny);
    if (base < 1) break;
    const sx = long / Math.ceil(N / ny);
    const sy = short / ny;
    const score = Math.abs(Math.log(sx / sy));
    if (!best || score < best.score - 1e-9) best = { ny, score };
  }
  const ny = best.ny;
  const rows = Array.from({ length: ny }, (_, j) => Math.floor(N / ny) + (j < N % ny ? 1 : 0));
  // fazla armatürlü sıralar ortada olsun (simetri): 3+2 → 2,3? sıralama ortadan dışa
  rows.sort((a, b) => b - a);
  const order = [];
  for (let j = 0; j < ny; j++) order[j % 2 ? ny - 1 - Math.floor(j / 2) : Math.floor(j / 2)] = rows[j];
  const lamps = [];
  for (let j = 0; j < ny; j++) {
    const c = order[j];
    const v = -short / 2 + ((j + 0.5) / ny) * short;
    for (let i = 0; i < c; i++) {
      const u = -long / 2 + ((i + 0.5) / c) * long;
      lamps.push(alongX ? [u, v] : [v, u]);
    }
  }
  const nx = Math.max(...order);
  return { lamps, rows: order, nx, ny, sx: long / nx, sy: short / ny };
}

/**
 * Konutta oda türüne ve alana göre önerilen priz sayısı (yaygın asgari donanım; çift priz tek nokta sayılır).
 * Mutfakta tezgâh prizleri; fırın, bulaşık makinesi gibi sabit cihazlar ayrı hattan beslenir ve sayılmaz.
 */
export function socketCount(room, A) {
  const by = (steps) => steps.find(([a]) => A <= a)?.[1] ?? steps[steps.length - 1][1];
  switch (room) {
    case 'living':
      return by([[12, 3], [20, 4], [30, 5], [Infinity, 6]]);
    case 'bed':
    case 'child':
      return by([[12, 3], [20, 4], [Infinity, 5]]);
    case 'study':
      return by([[12, 4], [Infinity, 5]]);
    case 'kitchen':
      return by([[8, 3], [15, 4], [Infinity, 5]]);
    case 'bath':
      return 1;
    case 'corridor':
      return A <= 6 ? 1 : 2;
    case 'class':
      return Math.max(4, Math.min(10, Math.round(A / 10)));
    case 'shop':
    case 'workshop':
      return Math.max(3, Math.min(10, Math.round(A / 12)));
    case 'store':
      return 2;
    default:
      return by([[12, 3], [20, 4], [Infinity, 5]]);
  }
}

// ---------------------------------------------------------------- kablo, sigorta, gerilim düşümü

/** Standart bakır iletken kesitleri (mm²) */
export const SECTIONS = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95];
/** Boru içinde PVC yalıtımlı bakır iletken taşıma akımı (A), IEC 60364-5-52 B1 yöntemi, 30 °C */
export const IZ_CU = {
  1: [17.5, 24, 32, 41, 57, 76, 101, 125, 151, 192, 232], // 2 yüklü iletken (tek faz)
  3: [15.5, 21, 28, 36, 50, 68, 89, 110, 134, 171, 207], // 3 yüklü iletken (üç faz)
};
/** Alüminyum taşıma akımı ≈ bakırın %78'i */
export const AL_FACTOR = 0.78;
/** Minyatür devre kesici (otomatik sigorta) anma akımları (A) */
export const MCB = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125];
/** İletkenlik κ (m / Ω·mm²) */
export const KAPPA = { cu: 56, al: 35 };

/** Yük akımı: tek faz I = P/(U·cosφ), üç faz I = P/(√3·U·cosφ) */
export function loadCurrent(P, { phase = 1, U = phase === 3 ? 400 : 230, cos = 1 } = {}) {
  return phase === 3 ? P / (Math.sqrt(3) * U * cos) : P / (U * cos);
}

/** Yüzde gerilim düşümü: tek faz %e = 200·L·P/(κ·S·U²), üç faz %e = 100·L·P/(κ·S·U²) */
export function voltageDropPct(P, L, S, { phase = 1, U = phase === 3 ? 400 : 230, kappa = KAPPA.cu } = {}) {
  return ((phase === 3 ? 100 : 200) * L * P) / (kappa * S * U * U);
}

/** Yük akımından büyük ya da eşit en küçük sigorta */
export function pickMCB(I) {
  return MCB.find((x) => x >= I - 1e-9) ?? null;
}

/** İletkenin taşıma akımı */
export function ampacity(S, { phase = 1, mat = 'cu' } = {}) {
  const i = SECTIONS.indexOf(S);
  if (i < 0) return NaN;
  return IZ_CU[phase === 3 ? 3 : 1][i] * (mat === 'al' ? AL_FACTOR : 1);
}

/**
 * Kesit seçimi: Ib ≤ In ≤ Iz (sigorta kabloyu korur) ve %e ≤ sınır.
 * @returns {{I, In, S, Iz, drop, rows: [{S, Iz, drop, ok, why}]}}
 */
export function cableSize({ P, L, phase = 1, U, cos = 1, mat = 'cu', limit = 3, minS = 1.5, minIn = 0 }) {
  const opt = { phase, U: U ?? (phase === 3 ? 400 : 230) };
  const I = loadCurrent(P, { ...opt, cos });
  const In = pickMCB(Math.max(I, minIn));
  const rows = [];
  let pick = null;
  for (const S of SECTIONS) {
    if (S < minS) continue;
    const Iz = ampacity(S, { phase, mat });
    const drop = voltageDropPct(P, L, S, { ...opt, kappa: KAPPA[mat] });
    let why = '';
    if (In == null) why = 'yük çok büyük';
    else if (Iz < In) why = `taşıma akımı ${nf(Iz)} A < sigorta ${In} A`;
    else if (drop > limit) why = `gerilim düşümü %${nf(drop, 2)} > %${nf(limit, 1)}`;
    const ok = !why;
    rows.push({ S, Iz, drop, ok, why });
    if (ok) {
      pick = { S, Iz, drop };
      break;
    }
  }
  return { I, In, S: pick?.S ?? null, Iz: pick?.Iz ?? null, drop: pick?.drop ?? null, rows };
}

// ---------------------------------------------------------------- talep gücü ve enerji

/** Konut talep gücü (eşzamanlılık): ilk 8 kW'ın %60'ı + kalanın %40'ı */
export function residentialDemand(kW) {
  if (!(kW > 0)) return 0;
  return Math.min(kW, 8) * 0.6 + Math.max(0, kW - 8) * 0.4;
}

/** Lamba tiplerine göre tipik ışık verimi (lm/W) */
export const LAMP_EFFICACY = { incandescent: 12, halogen: 16, cfl: 60, led: 100 };

/** Günlük/aylık/yıllık tüketim ve maliyet */
export function energyCost({ W, count = 1, hours, days = 30, price }) {
  const kWhDay = (W * count * hours) / 1000;
  const kWhMonth = kWhDay * days;
  const kWhYear = (kWhMonth * 365) / days;
  return { kWhDay, kWhMonth, kWhYear, costMonth: kWhMonth * price, costYear: kWhYear * price };
}

/** Aynı ışık (lümen) için LED karşılığı güç */
export function ledEquivalentW(W, type) {
  const eff = LAMP_EFFICACY[type] || LAMP_EFFICACY.led;
  return (W * eff) / LAMP_EFFICACY.led;
}

// ---------------------------------------------------------------- görsel: oda planı

function roomPlanSVG(L, W, r) {
  const long = Math.max(L, W);
  const short = Math.min(L, W);
  const { nx, ny, sx, sy } = r;
  const maxW = 300;
  const sc = Math.min(maxW / long, 170 / short);
  const w = long * sc;
  const h = short * sc;
  const pad = 22;
  let dots = '';
  const rad = Math.max(7, Math.min(w / nx, h / ny) * 0.36).toFixed(1);
  for (const [lx, lz] of r.lamps) {
    // plan uzun kenar yatay çizilir
    const [u, v] = L >= W ? [lx, lz] : [lz, lx];
    const x = pad + (u / long + 0.5) * w;
    const y = pad + (v / short + 0.5) * h;
    dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad}" fill="url(#rpg)"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" class="rp-lamp"/>`;
  }
  return `<svg class="room-plan" viewBox="0 0 ${(w + pad * 2).toFixed(0)} ${(h + pad * 2).toFixed(0)}" role="img" aria-label="Oda planı: ${r.lamps.length} armatür">
    <defs><radialGradient id="rpg"><stop offset="0" stop-color="#ffd27a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>
    <rect x="${pad}" y="${pad}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" class="rp-room"/>
    ${dots}
    <text x="${(pad + w / 2).toFixed(1)}" y="${pad - 7}" class="rp-dim" text-anchor="middle">${nf(long, 2)} m</text>
    <text x="${pad - 7}" y="${(pad + h / 2).toFixed(1)}" class="rp-dim" text-anchor="middle" transform="rotate(-90 ${pad - 7} ${(pad + h / 2).toFixed(1)})">${nf(short, 2)} m</text>
    <text x="${(pad + w / 2).toFixed(1)}" y="${(pad + h + 15).toFixed(1)}" class="rp-dim" text-anchor="middle">${tr(`aralık ${nf(sx, 2)} × ${nf(sy, 2)} m · kenara ${nf(sx / 2, 2)} / ${nf(sy / 2, 2)} m`)}</text>
  </svg>`;
}

/** Çokgen oda planı: duvarlar, duvar boyları ve armatürler */
function polyPlanSVG(sh, lamps) {
  const maxW = 300;
  const sc = Math.min(maxW / sh.L, 190 / sh.W);
  const pad = 26;
  const X = (x) => pad + (x + sh.L / 2) * sc;
  const Y = (z) => pad + (z + sh.W / 2) * sc;
  const d = sh.pts.map(([x, z], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(z).toFixed(1)}`).join(' ') + 'Z';
  const r = Math.max(7, Math.min(22, Math.sqrt(sh.A / Math.max(1, lamps.length)) * sc * 0.36));
  const dots = lamps.map(([x, z]) => `<circle cx="${X(x).toFixed(1)}" cy="${Y(z).toFixed(1)}" r="${r.toFixed(1)}" fill="url(#rpg)"/><circle cx="${X(x).toFixed(1)}" cy="${Y(z).toFixed(1)}" r="4" class="rp-lamp"/>`).join('');
  const dims = sh.edges
    .filter((e) => e.len * sc > 26)
    .map((e) => {
      const ns = e.face === 'N' || e.face === 'S';
      const mid = (e.a0 + e.a1) / 2;
      const o = 9 * (e.face === 'N' || e.face === 'W' ? -1 : 1);
      const x = ns ? X(mid) : X(e.c) + o;
      const y = ns ? Y(e.c) + o + 3 : Y(mid);
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="rp-dim" text-anchor="middle"${ns ? '' : ` transform="rotate(-90 ${x.toFixed(1)} ${y.toFixed(1)})"`}>${nf(e.len, 2)}</text>`;
    })
    .join('');
  return `<svg class="room-plan" viewBox="0 0 ${(sh.L * sc + pad * 2).toFixed(0)} ${(sh.W * sc + pad * 2 + 14).toFixed(0)}" role="img" aria-label="Oda planı: ${lamps.length} armatür">
    <defs><radialGradient id="rpg"><stop offset="0" stop-color="#ffd27a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>
    <path d="${d}" class="rp-room"/>
    ${dots}${dims}
    <text x="${(pad + (sh.L * sc) / 2).toFixed(1)}" y="${(pad + sh.W * sc + 22).toFixed(1)}" class="rp-dim" text-anchor="middle">${tr(`A = ${nf(sh.A, 2)} m² · çevre ${nf(sh.P, 2)} m · ölçüler m`)}</text>
  </svg>`;
}

/**
 * Hesaplayıcı değerlerinden oda planı: dikdörtgende null; hazır planlar (L, T, U) L × W kutusuna,
 * çizilmiş plan ölçeklenerek L × W kutusuna oturur. Geçersizse { err }.
 */
export function roomShapeFrom(v, L, W) {
  const kind = v.shape || 'rect';
  if (kind === 'rect') return { sh: null };
  let pts;
  if (kind === 'custom') {
    const pl = parsePlan(v.plan);
    if (!pl) return { sh: null };
    const xs = pl.pts.map((q) => q[0]);
    const zs = pl.pts.map((q) => q[1]);
    const bl = Math.max(...xs) - Math.min(...xs);
    const bw = Math.max(...zs) - Math.min(...zs);
    pts = pl.pts.map(([x, z]) => [(x * L) / bl, (z * W) / bw]);
  } else pts = presetPoints(kind, L, W);
  const sh = makeShape(pts);
  const err = validate(sh.pts);
  return err ? { sh: null, err } : { sh };
}

/** Plan çizim penceresini aç (tembel yüklenir); kaydedince şekil, plan ve dış ölçüler alanlara yazılır */
function openPlanFor(v, set) {
  const L = num(v.L) > 0 ? num(v.L) : 5;
  const W = num(v.W) > 0 ? num(v.W) : 4;
  const cur = roomShapeFrom(v, L, W).sh;
  return import('./plan-editor.js').then((m) =>
    m.openPlanEditor({
      pts: cur ? cur.pts : presetPoints('rect', L, W),
      onSave: (pts) => {
        const sh = makeShape(pts);
        const fmt = (x) => String(+x.toFixed(2)).replace('.', ',');
        set({ shape: sh.rect ? 'rect' : 'custom', plan: sh.rect ? '' : JSON.stringify({ kind: 'custom', pts: sh.pts }), L: fmt(sh.L), W: fmt(sh.W) });
      },
    }),
  );
}

// ---------------------------------------------------------------- hesaplayıcılar (ToolsPanel biçimi)

const bad = (msg) => ({ html: `<p class="ex-t ex-warn">${esc(msg)}</p>` });
const LIMITS = [
  ['1.5', 'Aydınlatma %1,5'],
  ['3', 'Priz / güç %3'],
  ['5', 'Motor kalkışı yok, uzun hat %5'],
];

export const INSTALL_CALCS = [
  {
    id: 'lux',
    title: 'Mekân tasarımı: oda, aydınlatma ve prizler',
    icon: 'house',
    hint: 'Odayı, armatürü ve prizi tek yerden tasarla. Armatür sayısı lümen yöntemiyle (N = E·A / (Φ·UF·MF)), priz sayısı oda türü ve alanına göre önerilir; istersen ikisini de elle gir. Önizlemedeki Armatür ve Priz düğmeleriyle seçtiğin modelleri odadan çıkmadan yakından inceleyebilirsin.',
    fields: [
      { k: 'L', label: 'Oda uzunluğu', def: '5', unit: 'm' },
      { k: 'W', label: 'Oda genişliği', def: '4', unit: 'm' },
      {
        k: 'shape',
        label: 'Oda şekli',
        kind: 'select',
        options: SHAPE_PRESETS,
        def: 'rect',
        // plan çizim penceresi (duvarları sürükle, girinti ekle); kaydedince uzunluk ve genişlik planın dış ölçüsü olur
        action: {
          label: 'Planı çiz', icon: 'edit',
          run: (v, set) => openPlanFor(v, set),
        },
      },
      { k: 'plan', kind: 'hidden', def: '' },
      { k: 'H', label: 'Tavan yüksekliği', def: '2,8', unit: 'm' },
      { k: 'room', label: 'Mekân', kind: 'select', options: LUX_PRESETS.map(([k, n, e]) => [k, `${n} — ${e} lx`]), def: 'living' },
      { k: 'E', label: 'ya da hedef aydınlık', def: '', unit: 'lx' },
      {
        k: 'fixture',
        label: 'Armatür türü ve modeli',
        kind: 'select',
        options: [['custom', 'Kendi değerlerim (aşağıdaki akı ve güç)'], ...fixtureOptions({ luxOnly: true })],
        def: 'dl-15',
        fills: (id) => {
          const f = fixtureById(id);
          return f ? { flux: String(f.lm), watt: String(f.W) } : null;
        },
      },
      { k: 'flux', label: 'Armatür ışık akısı', def: '1400', unit: 'lm' },
      { k: 'watt', label: 'Armatür gücü', def: '15', unit: 'W' },
      { k: 'count', label: 'Armatür sayısı (boş = önerilen)', def: '', unit: 'adet' },
      {
        k: 'refl',
        label: 'Duvar / tavan rengi',
        kind: 'select',
        options: [
          ['light', 'Açık (beyaz tavan, açık duvar)'],
          ['medium', 'Orta'],
          ['dark', 'Koyu'],
        ],
        def: 'light',
      },
      {
        k: 'mf',
        label: 'Bakım faktörü',
        kind: 'select',
        options: [
          ['0.8', 'Temiz ortam 0,8'],
          ['0.7', 'Normal 0,7'],
          ['0.6', 'Tozlu 0,6'],
        ],
        def: '0.8',
      },
      { k: 'socket', label: 'Priz modeli', kind: 'select', options: [['auto-room', 'Mekâna göre (banyoda IP44, çocuk odasında çocuk korumalı…)'], ...socketOptions({ powerOnly: true })], def: 'auto-room' },
      { k: 'sockets', label: 'Priz sayısı (boş = önerilen)', def: '', unit: 'adet' },
    ],
    run: (v) => {
      const L = num(v.L);
      const W = num(v.W);
      const H = num(v.H);
      const flux = num(v.flux);
      const watt = num(v.watt) || 0;
      const preset = LUX_PRESETS.find(([k]) => k === v.room);
      const E = num(v.E) > 0 ? num(v.E) : preset[2];
      if (!(L > 0 && W > 0)) return bad('Oda uzunluğu ve genişliğini metre olarak gir.');
      if (!(H > 1.5)) return bad('Tavan yüksekliği en az 1,5 m olmalı.');
      if (!(flux > 0)) return bad('Armatürün ışık akısını (lümen) gir; kutusunda “lm” olarak yazar.');
      const { sh, err } = roomShapeFrom(v, L, W);
      if (err) return bad(`Oda planı bu ölçülere sığmıyor: ${err} Uzunluğu / genişliği büyüt ya da planı yeniden çiz.`);
      const fx = fixtureById(v.fixture);
      // dolaylı ışık veren armatürlerde (şerit, avize, opal küre) ışığın bir kısmı yüzeylerde kaybolur
      const ufMul = fx?.ufMul || 1;
      const nIn = num(v.count);
      if (String(v.count ?? '').trim() !== '' && !(nIn >= 1 && nIn <= 200)) return bad('Armatür sayısını 1 ile 200 arasında gir ya da önerilen sayı için boş bırak.');
      const Aplan = sh ? sh.A : L * W;
      // avize dekoratif ana armatürdür: odaya bir tane (büyük salonda ~25 m² başına bir); eksik ışık ek armatürle tamamlanır
      const maxN = fx?.type === 'chandelier' ? Math.max(1, Math.round(Aplan / 25)) : Infinity;
      const r0 = lumenMethod({ L, W, H, E, flux: flux * ufMul, watt, refl: v.refl, mf: num(v.mf) || 0.8, shape: sh, n: nIn >= 1 ? nIn : 0, maxN });
      const r = { ...r0, uf: r0.uf * ufMul, Nexact: r0.Nexact };
      const lpw = watt > 0 ? flux / watt : NaN;
      let html = `<div class="ohm-grid">
          <div><span>Armatür</span><b>${r.N} adet${r.manual ? ' ✎' : ''}</b></div>
          <div><span>${sh ? 'Alan' : 'Yerleşim'}</span><b>${sh ? `${nf(r.A, 1)} m²` : r.rows.every((c) => c === r.rows[0]) ? `${r.nx} × ${r.ny}` : r.rows.join(' + ')}</b></div>
          <div><span>Ortalama</span><b>${nf(r.Eact, 0)} lx</b></div>
          <div><span>Toplam güç</span><b>${nf(r.P, 0)} W</b></div>
        </div>
        ${fx ? fixtureCard(fx) : ''}
        ${sh ? polyPlanSVG(sh, r.lamps) : roomPlanSVG(L, W, r)}
        <div class="ex-f">${sh ? `A = ${nf(r.A, 2)} m² (plan alanı) · çevre P = ${nf(sh.P, 2)} m` : `A = ${nf(L, 2)} × ${nf(W, 2)} = ${nf(r.A, 2)} m²`}
hm = ${nf(H, 2)} − 0,75 (çalışma düzlemi) = ${nf(r.hm, 2)} m
${sh ? `Oda indeksi k = 2·A / (hm·P) = ${nf(r.k, 2)}` : `Oda indeksi k = L·W / (hm·(L+W)) = ${nf(r.k, 2)}`} → kullanım faktörü UF ≈ ${nf(r.uf, 2)}
N = E·A / (Φ·UF·MF) = ${nf(E, 0)} × ${nf(r.A, 2)} / (${nf(flux, 0)} × ${nf(r.uf, 2)} × ${nf(num(v.mf) || 0.8, 2)}) = ${nf(r.Nexact, 2)} → ${r.manual ? `önerilen ${r.Nauto}, seçilen ${r.N}` : `${r.N} armatür`}
Gerçek ortalama = ${nf(r.Eact, 0)} lx (hedef ${nf(E, 0)} lx)
Güç yoğunluğu = ${nf(r.wpm2, 1)} W/m²${Number.isFinite(lpw) ? ` · armatür verimi ${nf(lpw, 0)} lm/W` : ''}</div>`;
      if (sh) html += `<p class="ex-t ex-note">Plan dikdörtgen değil: armatürler planın ${r.parts.length} dikdörtgen bölümüne alanlarıyla orantılı dağıtıldı. Girintili köşelerde ışık duvara daha çok çarpar; kenar bölgeler için lümen yöntemi ortalamayı biraz iyimser verir.</p>`;
      if (!r.manual && r.N < Math.ceil(r.Nexact - 1e-9) && r.N >= r.Nexact * 0.9 - 1e-9) html += `<p class="ex-t ex-note">${nf(r.Nexact, 2)} armatür ${r.N}'e yuvarlandı: ortalama hedefin %${nf((100 * r.Eact) / E, 0)}'i. Lümen yöntemi ±%10 kesinliktedir; bir armatür daha eklemek gerekmez.</p>`;
      if (fx?.type === 'chandelier' && !r.manual) html += `<p class="ex-t ex-note"><span>${`Avize dekoratif ana armatürdür; odaya ${r.N} adet konur.`}</span> ${r.Eact < E * 0.85 ? `<span>${`Ortalama ${nf(r.Eact, 0)} lx hedefin altında: kalan ışığı gizli LED şerit, spot ya da lambaderle tamamla.`}</span>` : ''}</p>`;
      if (r.manual && r.Eact < E * 0.85) html += `<p class="ex-t ex-warn">${r.N} armatürle ortalama ${nf(r.Eact, 0)} lx olur; hedef ${nf(E, 0)} lx için önerilen ${r.Nauto}.</p>`;
      if (r.manual && r.Eact > E * 1.5) html += `<p class="ex-t ex-note">${r.N} armatür hedefin çok üstünde ışık verir (${nf(r.Eact, 0)} lx); önerilen ${r.Nauto}.</p>`;
      if (!r.spacingOk) html += `<p class="ex-t ex-warn">Armatür aralığı (${nf(Math.max(r.sx, r.sy), 2)} m) yüksekliğe göre geniş; arada karanlık bölgeler kalabilir. Daha düşük lümenli, daha çok armatür kullan.</p>`;
      if (Number.isFinite(lpw) && lpw < 50) html += `<p class="ex-t ex-note">Armatür verimi düşük (${nf(lpw, 0)} lm/W). LED armatürler genelde 90–130 lm/W verir.</p>`;
      if (r.Eact > E * 1.6) html += '<p class="ex-t ex-note">Aydınlık hedefin çok üstünde; daha düşük lümenli armatür seçebilirsin.</p>';
      for (const w of fixtureWarnings(fx, { H, room: v.room })) html += `<p class="ex-t ex-warn">${esc(w)}</p>`;
      if (fx && (Math.abs(fx.lm - flux) > 1 || Math.abs(fx.W - watt) > 0.01)) html += `<p class="ex-t ex-note">Akı/güç değerleri seçilen modelden (${nf(fx.lm, 0)} lm, ${nf(fx.W, 0)} W) farklı; hesapta senin girdiğin değerler kullanıldı.</p>`;
      html += '<p class="ex-t ex-note">Sonuç ortalama değerdir. Çalışma tezgâhı, ayna önü gibi yerlere ek lokal aydınlatma düşün.</p>';
      if (fx) html += fixtureInfo(fx);
      // prizler
      const sk = socketFor(v.socket, v.room);
      const sAuto = socketCount(v.room, Aplan);
      const sIn = num(v.sockets);
      if (String(v.sockets ?? '').trim() !== '' && !(sIn >= 0 && sIn <= 30)) return bad('Priz sayısını 0 ile 30 arasında gir ya da önerilen sayı için boş bırak.');
      const sN = String(v.sockets ?? '').trim() === '' ? sAuto : Math.round(sIn);
      html += `<h4 class="calc-sub">Prizler</h4>
        <div class="ohm-grid">
          <div><span>Priz</span><b>${sN} adet${sN !== sAuto ? ' ✎' : ''}</b></div>
          <div><span>Önerilen</span><b>${sAuto} adet</b></div>
          <div><span>Model</span><b>${esc(sk.name)}</b></div>
          <div><span>Montaj</span><b>${nf(sk.h, 2)} m</b></div>
        </div>
        <p class="ex-t ex-note"><span>${`Önerilen sayı oda türüne ve alana (${nf(Aplan, 1)} m²) göre konutta yaygın asgari donanımdır; çift priz tek nokta sayılır.`}</span> ${v.room === 'kitchen' ? '<span>Tezgâh prizleri sayılır; fırın, ocak ve bulaşık makinesi ayrı hattan beslenir.</span> ' : ''}${v.room === 'bath' ? '<span>Banyoda priz duş/küvet bölgelerinin dışında, lavabo yanında ve IP44 olmalı.</span> ' : ''}<span>Bir priz linyesine en çok 7 priz bağlanması önerilir.</span></p>`;
      if (sN > 7) html += `<p class="ex-t ex-warn">${sN} priz tek linyeye fazla; prizleri iki linyeye böl.</p>`;
      if (v.room === 'bath' && sN > 2) html += '<p class="ex-t ex-warn">Banyoda priz sayısını az tut; nemli bölgelerde priz bulunmaz.</p>';
      html += socketInfo(sk);
      return {
        html,
        sim: { kind: 'lux', L, W, H, nx: r.nx, ny: r.ny, flux: flux * ufMul, E, Eact: r.Eact, work: 0.75, P: r.P, room: v.room, fixture: fx?.id || null, m: beamM(fx?.beam ?? 120), refl: v.refl, shape: sh ? sh.pts : null, lamps: r.lamps, socket: sk.id, sockets: sN },
      };
    },
  },
  {
    id: 'line',
    title: 'Linye planlayıcı (lamba / priz devresi)',
    icon: 'plug',
    hint: 'Bir sigortadan beslenen tek devre: toplam güç, akım, sigorta, kablo kesiti ve gerilim düşümü.',
    fields: [
      {
        k: 'type',
        label: 'Devre türü',
        kind: 'select',
        options: [
          ['light', 'Aydınlatma'],
          ['socket', 'Priz'],
          ['special', 'Özel hat (fırın, klima, şofben)'],
        ],
        def: 'light',
      },
      { k: 'n', label: 'Kullanım noktası (adet)', def: '6', unit: '' },
      { k: 'w', label: 'Nokta başı güç', def: '15', unit: 'W' },
      { k: 'len', label: 'Sigortadan en uzak noktaya', def: '18', unit: 'm' },
      {
        k: 'lamp',
        label: 'Armatür modeli (aydınlatma linyesi)',
        kind: 'select',
        options: fixtureOptions({ luxOnly: true }),
        def: 'dl-15',
        fills: (id, get) => {
          const f = fixtureById(id);
          return f && get('type') === 'light' ? { w: String(f.W) } : null;
        },
      },
      { k: 'socket', label: 'Priz modeli (priz linyesi)', kind: 'select', options: socketOptions({ powerOnly: true }), def: 'schuko' },
      {
        k: 'cos',
        label: 'Güç katsayısı cosφ',
        kind: 'select',
        options: [
          ['1', '1 (rezistif: ısıtıcı, akkor)'],
          ['0.95', '0,95 (LED sürücü, elektronik)'],
          ['0.85', '0,85 (motorlu: klima, buzdolabı)'],
        ],
        def: '0.95',
      },
    ],
    run: (v) => {
      const n = Math.round(num(v.n));
      const w = num(v.w);
      const len = num(v.len);
      const cos = num(v.cos) || 1;
      if (!(n >= 1 && w > 0)) return bad('Nokta sayısı ve nokta başı gücü gir. Priz için proje hesaplarında genelde nokta başı 300 W alınır.');
      if (!(len > 0)) return bad('Hat uzunluğunu metre olarak gir.');
      const P = n * w;
      const type = v.type;
      const limit = type === 'light' ? 1.5 : 3;
      const minS = type === 'light' ? 1.5 : 2.5;
      // yük gerçek uçta toplanmaz, hat boyunca dağılır: en uzak nokta için güvenli tarafta kalarak tüm yükü uçta varsay
      // yaygın uygulama: aydınlatmada en az B10, prizde en az B16 (2,5 mm²)
      const minIn = type === 'light' ? 10 : type === 'socket' ? 16 : 0;
      const c = cableSize({ P, L: len, phase: 1, cos, limit, minS, minIn });
      if (c.In == null || c.S == null) return bad(`Bu yük (${nf(P, 0)} W) tek bir linye için çok büyük; devreyi böl.`);
      if (type !== 'special' && c.In > 20) return bad(`Bu linyenin akımı ${nf(c.I, 1)} A; ${type === 'light' ? 'aydınlatma' : 'priz'} devresi için çok yüksek. Noktaları iki ayrı linyeye böl.`);
      const { In, S } = c;
      let html = `<div class="ohm-grid">
          <div><span>Toplam güç</span><b>${nf(P, 0)} W</b></div>
          <div><span>Akım</span><b>${nf(c.I, 2)} A</b></div>
          <div><span>Sigorta</span><b>B${In}</b></div>
          <div><span>Kablo</span><b>3 × ${nf(S, 1)} mm²</b></div>
        </div>
        <div class="ex-f">P = ${n} × ${nf(w, 0)} W = ${nf(P, 0)} W
I = P / (U·cosφ) = ${nf(P, 0)} / (230 × ${nf(cos, 2)}) = ${nf(c.I, 2)} A
Sigorta: I ≤ In → B${In} A · kablo taşıma akımı ${nf(ampacity(S), 1)} A ≥ ${In} A
%e = 200·L·P / (κ·S·U²) = 200 × ${nf(len, 1)} × ${nf(P, 0)} / (56 × ${nf(S, 1)} × 230²) = %${nf(c.drop, 2)} (sınır %${nf(limit, 1)})</div>`;
      if (type === 'light' && n > 9) html += '<p class="ex-t ex-warn">Bir aydınlatma linyesine genelde en çok 9 lamba bağlanması önerilir; ikiye böl.</p>';
      if (type === 'socket' && n > 7) html += '<p class="ex-t ex-warn">Bir priz linyesine genelde en çok 7 priz bağlanması önerilir; ikiye böl.</p>';
      if (type === 'special' && n > 1) html += '<p class="ex-t ex-note">Fırın, klima, çamaşır makinesi gibi büyük cihazlara genelde ayrı (tek cihazlık) linye çekilir.</p>';
      if (type === 'socket' && w < 200) html += '<p class="ex-t ex-note">Priz hesaplarında nokta başı en az 200–300 W kabul edilir.</p>';
      html += '<p class="ex-t ex-note">3 damar: faz (kahverengi), nötr (mavi), koruma/toprak (yeşil-sarı). Priz ve banyo devreleri 30 mA kaçak akım rölesi (KAR) arkasında olmalı.</p>';
      const sk = socketById(v.socket);
      if (type === 'socket' && sk) html += `<p class="ex-t ex-note"><b>${esc(sk.name)}</b> (${esc(sk.std)}, ${esc(sk.ip)}): önerilen montaj yüksekliği ${nf(sk.h, 2)} m. ${esc(sk.tips[0])}</p>`;
      const lf = fixtureById(v.lamp);
      if (type === 'light' && lf && Math.abs(lf.W - w) > 0.01) html += `<p class="ex-t ex-note">Seçilen armatür ${nf(lf.W, 0)} W; hesapta nokta başı ${nf(w, 0)} W kullanıldı.</p>`;
      return { html, sim: { kind: 'line', type, n, w, len, P, I: c.I, In, S, drop: c.drop, limit, lamp: lf?.id || null, socket: sk?.id || 'schuko' } };
    },
  },
  {
    id: 'cable',
    title: 'Kablo kesiti ve gerilim düşümü',
    icon: 'wire',
    hint: 'Herhangi bir yük için: önce sigorta (Ib ≤ In), sonra kablonun sigortayı taşıması (In ≤ Iz), en son gerilim düşümü sınırı kontrol edilir.',
    fields: [
      { k: 'P', label: 'Yük gücü', def: '3500', unit: 'W' },
      { k: 'len', label: 'Hat uzunluğu (tek yön)', def: '25', unit: 'm' },
      {
        k: 'phase',
        label: 'Sistem',
        kind: 'select',
        options: [
          ['1', 'Tek faz 230 V'],
          ['3', 'Üç faz 400 V'],
        ],
        def: '1',
      },
      {
        k: 'cos',
        label: 'Güç katsayısı cosφ',
        kind: 'select',
        options: [
          ['1', '1'],
          ['0.95', '0,95'],
          ['0.9', '0,9'],
          ['0.85', '0,85'],
          ['0.8', '0,8'],
        ],
        def: '1',
      },
      {
        k: 'mat',
        label: 'İletken',
        kind: 'select',
        options: [
          ['cu', 'Bakır (Cu)'],
          ['al', 'Alüminyum (Al)'],
        ],
        def: 'cu',
      },
      { k: 'limit', label: 'Gerilim düşümü sınırı', kind: 'select', options: LIMITS, def: '3' },
    ],
    run: (v) => {
      const P = num(v.P);
      const len = num(v.len);
      const phase = Number(v.phase) === 3 ? 3 : 1;
      if (!(P > 0 && len > 0)) return bad('Yük gücünü (W) ve hat uzunluğunu (m) gir.');
      const c = cableSize({ P, L: len, phase, cos: num(v.cos) || 1, mat: v.mat, limit: num(v.limit) });
      const U = phase === 3 ? 400 : 230;
      if (c.In == null) return bad(`Akım ${nf(c.I, 1)} A; bu hesaplayıcının kapsamı 125 A'e kadar.`);
      const rows = c.rows
        .map((r) => `<tr class="${r.ok ? 'ok' : ''}"><td>${nf(r.S, 1)} mm²</td><td>${nf(r.Iz, 1)} A</td><td>%${nf(r.drop, 2)}</td><td>${r.ok ? '✓ uygun' : esc(r.why)}</td></tr>`)
        .join('');
      let html = '';
      if (c.S != null)
        html += `<div class="ohm-grid">
          <div><span>Akım</span><b>${nf(c.I, 2)} A</b></div>
          <div><span>Sigorta</span><b>${c.In} A</b></div>
          <div><span>Kesit</span><b>${nf(c.S, 1)} mm²</b></div>
          <div><span>Gerilim düşümü</span><b>%${nf(c.drop, 2)}</b></div>
        </div>`;
      else html += '<p class="ex-t ex-warn">95 mm²’ye kadar uygun kesit bulunamadı; hattı kısalt ya da yükü böl.</p>';
      html += `<div class="ex-f">I = P / (${phase === 3 ? '√3·' : ''}U·cosφ) = ${nf(P, 0)} / (${phase === 3 ? '1,732 × ' : ''}${U} × ${nf(num(v.cos) || 1, 2)}) = ${nf(c.I, 2)} A → sigorta ${c.In} A
%e = ${phase === 3 ? 100 : 200}·L·P / (κ·S·U²), κ = ${KAPPA[v.mat] || 56}</div>
        <table class="mini-table"><thead><tr><th>Kesit</th><th>Iz</th><th>%e</th><th>Durum</th></tr></thead><tbody>${rows}</tbody></table>
        <p class="ex-t ex-note">Taşıma akımları boru içinde PVC yalıtımlı iletken, 30 °C ortam içindir. Toplu döşemede ve sıcak ortamda azaltma katsayısı uygulanır.</p>`;
      if (v.mat === 'al' && c.S != null && c.S < 16) html += '<p class="ex-t ex-warn">Bina içinde 16 mm²’den küçük alüminyum iletken kullanılmaz; bakır seç.</p>';
      return { html, sim: { kind: 'cable', P, len, phase, I: c.I, In: c.In, S: c.S, drop: c.drop, limit: num(v.limit), mat: v.mat } };
    },
  },
  {
    id: 'demand',
    title: 'Daire / konut talep gücü',
    icon: 'power',
    hint: 'Kurulu güç: tüm lamba, priz (nokta başı 300 W) ve sabit cihazların toplamı. Hepsi aynı anda çalışmayacağı için eşzamanlılık uygulanır.',
    fields: [
      { k: 'lamps', label: 'Lamba sayısı', def: '14', unit: '' },
      { k: 'lampW', label: 'Lamba başı', def: '60', unit: 'W' },
      { k: 'sockets', label: 'Priz sayısı', def: '18', unit: '' },
      { k: 'socketW', label: 'Priz başı', def: '300', unit: 'W' },
      { k: 'fixed', label: 'Sabit cihazlar (fırın, klima, şofben)', def: '6000', unit: 'W' },
      {
        k: 'phase',
        label: 'Besleme',
        kind: 'select',
        options: [
          ['1', 'Tek faz 230 V'],
          ['3', 'Üç faz 400 V'],
        ],
        def: '1',
      },
    ],
    run: (v) => {
      const items = [
        [num(v.lamps) || 0, num(v.lampW) || 0, 'Aydınlatma'],
        [num(v.sockets) || 0, num(v.socketW) || 0, 'Priz'],
        [1, num(v.fixed) || 0, 'Sabit cihazlar'],
      ];
      const installed = items.reduce((s, [n, w]) => s + n * w, 0) / 1000;
      if (!(installed > 0)) return bad('En az bir yük gir.');
      const demand = residentialDemand(installed);
      const phase = Number(v.phase) === 3 ? 3 : 1;
      const I = loadCurrent(demand * 1000, { phase, cos: 0.95 });
      const In = pickMCB(I);
      let html = `<div class="ohm-grid">
          <div><span>Kurulu güç</span><b>${nf(installed, 2)} kW</b></div>
          <div><span>Talep gücü</span><b>${nf(demand, 2)} kW</b></div>
          <div><span>Akım</span><b>${nf(I, 1)} A</b></div>
          <div><span>Ana sigorta</span><b>${In ? `${In} A` : '—'}</b></div>
        </div>
        <div class="ex-f">${items
          .filter(([n, w]) => n * w > 0)
          .map(([n, w, name]) => `${name}: ${n} × ${nf(w, 0)} W = ${nf(n * w, 0)} W`)
          .join('\n')}
Kurulu güç = ${nf(installed, 2)} kW
Talep = ilk 8 kW × 0,6${installed > 8 ? ' + kalan × 0,4' : ''} = ${nf(Math.min(installed, 8), 2)} × 0,6${installed > 8 ? ` + ${nf(installed - 8, 2)} × 0,4` : ''} = ${nf(demand, 2)} kW
I = P / (${phase === 3 ? '√3·400' : '230'} × 0,95) = ${nf(I, 1)} A</div>`;
      if (phase === 1 && demand > 10) html += '<p class="ex-t ex-note">Talep 10 kW’ın üstünde: üç faz besleme düşün (akım fazlara bölünür, kablo incelir).</p>';
      html += '<p class="ex-t ex-note">Eşzamanlılık katsayıları konut iç tesisleri için yaygın kabuldür; abonelik gücü ve sayaç için dağıtım şirketinin koşullarına bak.</p>';
      return {
        html,
        sim: { kind: 'demand', lamps: Math.round(num(v.lamps) || 0), lampW: num(v.lampW) || 0, sockets: Math.round(num(v.sockets) || 0), socketW: num(v.socketW) || 0, fixed: num(v.fixed) || 0, installed, demand, I, In, phase },
      };
    },
  },
  {
    id: 'energy',
    title: 'Enerji tüketimi ve fatura',
    icon: 'file',
    hint: 'Bir cihazın ya da lamba grubunun aylık tüketimi ve maliyeti; eski lambalar için LED’e geçince ne kadar tasarruf edeceğini de gösterir.',
    fields: [
      {
        k: 'type',
        label: 'Cihaz / lamba tipi',
        kind: 'select',
        options: [
          ['led', 'LED lamba'],
          ['incandescent', 'Akkor (klasik) ampul'],
          ['halogen', 'Halojen'],
          ['cfl', 'Kompakt floresan (tasarruflu)'],
          ['other', 'Başka bir cihaz'],
        ],
        def: 'incandescent',
      },
      { k: 'W', label: 'Güç (tanesi)', def: '60', unit: 'W' },
      { k: 'count', label: 'Adet', def: '8', unit: '' },
      { k: 'hours', label: 'Günde çalışma', def: '5', unit: 'saat' },
      { k: 'price', label: 'Birim fiyat (faturandaki)', def: '3', unit: 'TL/kWh' },
    ],
    run: (v) => {
      const W = num(v.W);
      const count = Math.max(1, Math.round(num(v.count) || 1));
      const hours = num(v.hours);
      const price = num(v.price);
      if (!(W > 0 && hours > 0)) return bad('Gücü (W) ve günlük çalışma süresini gir.');
      if (!(hours <= 24)) return bad('Günde en çok 24 saat çalışabilir.');
      const e = energyCost({ W, count, hours, price: price > 0 ? price : 0 });
      let html = `<div class="ohm-grid">
          <div><span>Günlük</span><b>${nf(e.kWhDay, 2)} kWh</b></div>
          <div><span>Aylık</span><b>${nf(e.kWhMonth, 1)} kWh</b></div>
          <div><span>Aylık fatura</span><b>${price > 0 ? `${nf(e.costMonth, 0)} TL` : '—'}</b></div>
          <div><span>Yıllık</span><b>${price > 0 ? `${nf(e.costYear, 0)} TL` : `${nf(e.kWhYear, 0)} kWh`}</b></div>
        </div>
        <div class="ex-f">E = P × adet × saat = ${nf(W, 0)} W × ${count} × ${nf(hours, 1)} h = ${nf(e.kWhDay * 1000, 0)} Wh/gün = ${nf(e.kWhDay, 2)} kWh/gün
Aylık (30 gün) = ${nf(e.kWhMonth, 1)} kWh${price > 0 ? ` × ${nf(price, 2)} TL = ${nf(e.costMonth, 0)} TL` : ''}</div>`;
      if (v.type in LAMP_EFFICACY && v.type !== 'led') {
        const ledW = ledEquivalentW(W, v.type);
        const led = energyCost({ W: ledW, count, hours, price: price > 0 ? price : 0 });
        const lm = W * LAMP_EFFICACY[v.type];
        html += `<div class="ex-f">Bu lamba ≈ ${nf(lm, 0)} lm ışık verir. Aynı ışığı ≈ ${nf(ledW, 1)} W LED verir.
LED ile aylık ${nf(led.kWhMonth, 1)} kWh${price > 0 ? ` (${nf(led.costMonth, 0)} TL)` : ''} → yılda ${nf(e.kWhYear - led.kWhYear, 0)} kWh${price > 0 ? `, ${nf(e.costYear - led.costYear, 0)} TL` : ''} tasarruf</div>`;
      } else if (v.type === 'led') html += `<p class="ex-t ex-note">Bu LED’ler ≈ ${nf(W * LAMP_EFFICACY.led, 0)} lm verir; aynı ışık için akkor ampul ≈ ${nf((W * LAMP_EFFICACY.led) / LAMP_EFFICACY.incandescent, 0)} W olurdu.</p>`;
      return { html, sim: { kind: 'energy', type: v.type, W, count, hours, price: price > 0 ? price : 0, kWhDay: e.kWhDay, lm: v.type in LAMP_EFFICACY ? W * LAMP_EFFICACY[v.type] : 0 } };
    },
  },
];

/** Mekâna göre priz modeli (oda türüne uygun varsayılan ya da kullanıcının seçtiği) */
export function socketFor(id, room) {
  if (id && id !== 'auto-room' && socketById(id)) return socketById(id);
  const look = room === 'bath' ? 'ip44' : room === 'child' || room === 'class' ? 'schuko-child' : room === 'study' ? 'usb' : room === 'workshop' || room === 'store' ? 'surface-ip54' : 'schuko';
  return socketById(look) || socketById('schuko');
}

/** Seçili armatürün türü hakkında açılır bilgi (eski katalog kısmının içeriği) */
function fixtureInfo(f) {
  const t = FIXTURE_TYPES.find((q) => q.id === f.type);
  if (!t) return '';
  return `<details class="calc-more"><summary><b>${esc(f.typeName)}</b> · <span>ne, nerede, nasıl takılır?</span></summary>
    ${fixtureCard(f, true)}
    <p class="ex-t">${esc(t.desc)}</p>
    <p class="ex-t"><b>Nerede:</b> ${esc(t.use)}</p>
    <div class="fx-pc"><div><b>Artıları</b><ul>${t.pros.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div><b>Dikkat</b><ul>${t.cons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
    <p class="ex-t"><b>Montaj:</b> ${esc(t.install)}</p>
    <table class="fx-table"><thead><tr><th>Model</th><th>Güç</th><th>Akı</th><th>lm/W</th><th>Açı</th><th>IP</th></tr></thead><tbody>${t.models
      .map((m) => `<tr${m.id === f.id ? ' class="on"' : ''}><td>${esc(m.name)}</td><td>${m.W} W</td><td>${nf(m.lm, 0)} lm</td><td>${nf(m.lm / m.W, 0)}</td><td>${m.beam > 180 ? 'her yöne' : `${m.beam}°`}</td><td>${esc(m.ip)}</td></tr>`)
      .join('')}</tbody></table>
    <p class="ex-t ex-note">Renk sıcaklığı: 2700–3000 K sıcak beyaz (yatak odası, salon), 4000 K nötr beyaz (mutfak, ofis, sınıf), 5000–6500 K soğuk beyaz (atölye, depo). CRI (renk sunumu) 80 genel kullanım, 90 ve üstü mağaza, mutfak, sanat işi için.</p>
  </details>`;
}

/** Seçili priz hakkında açılır bilgi */
function socketInfo(sk) {
  const kind = { power: '230 V priz linyesi (3×2,5 mm², B16, 30 mA KAR)', '3p': '400 V trifaze hat (5×2,5 mm², C16 3 kutuplu)', weak: 'Zayıf akım (ayrı boru, ayrı kutu)' }[sk.circuit];
  return `<details class="calc-more"><summary><b>${esc(sk.name)}</b> · <span>standart, koruma, montaj</span></summary>
    <div class="ohm-grid">
      <div><span>Standart</span><b>${esc(sk.std)}</b></div>
      <div><span>Koruma</span><b>${esc(sk.ip)}</b></div>
      <div><span>Montaj</span><b>${nf(sk.h, 2)} m</b></div>
      <div><span>Hesap yükü</span><b>${sk.w ? `${nf(sk.w, 0)} W` : '—'}</b></div>
    </div>
    <p class="ex-t">${esc(sk.desc)}</p>
    <p class="ex-t"><b>Nerede:</b> ${esc(sk.use)}</p>
    <p class="ex-t"><b>Besleme:</b> ${esc(kind)}</p>
    <ul class="ex-t">${sk.tips.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <table class="fx-table"><thead><tr><th>Priz</th><th>IP</th><th>Yükseklik</th></tr></thead><tbody>${SOCKET_MODELS.map((m) => `<tr${m.id === sk.id ? ' class="on"' : ''}><td>${esc(m.name)}</td><td>${esc(m.ip)}</td><td>${nf(m.h, 2)} m</td></tr>`).join('')}</tbody></table>
    <p class="ex-t ex-note">Yükseklikler bitmiş döşemeden priz merkezine yaygın uygulamadır: oda 0,3–0,4 m, tezgâh üstü 1,1 m, banyo lavabo yanı 1,1–1,2 m, anahtar 1,05–1,1 m.</p>
  </details>`;
}

/** Armatür bilgi kartı (lümen yönteminde ve katalogda) */
function fixtureCard(f, full = false) {
  return `<div class="fx-card"><div class="fx-head"><b>${esc(f.typeName)}</b><span>${esc(f.name)}</span></div>
    <div class="ohm-grid">
      <div><span>Güç / akı</span><b>${f.W} W · ${nf(f.lm, 0)} lm</b></div>
      <div><span>Verim</span><b>${nf(f.lm / f.W, 0)} lm/W</b></div>
      <div><span>Işın açısı</span><b>${f.beam > 180 ? 'her yöne' : `${f.beam}°`}</b></div>
      <div><span>Renk / CRI</span><b>${f.cct} K · Ra ${f.cri}</b></div>
      ${full ? `<div><span>Koruma</span><b>${esc(f.ip)}</b></div><div><span>Ölçü</span><b>${esc(f.size)}</b></div>${f.ugr ? `<div><span>Kamaşma</span><b>UGR ${esc(f.ugr)}</b></div>` : ''}` : ''}
    </div></div>`;
}

export const INSTALL_HINT =
  'Ev ve küçük işyeri iç tesisatı için ön hesaplar: oda aydınlatması, linye (devre) planı, kablo kesiti, sigorta ve fatura. Ondalık için virgül ya da nokta kullanabilirsin.';

export const INSTALL_SAFETY = `<section class="install-safety">
  <h3>Güvenlik notları</h3>
  <ul>
    <li><b>Sigorta kabloyu korur:</b> sigorta akımı, kablonun taşıma akımını geçmemeli (1,5 mm² → en çok 10–16 A, 2,5 mm² → 16–20 A).</li>
    <li><b>Kaçak akım rölesi:</b> priz, banyo ve dış mekân devreleri 30 mA KAR arkasında olmalı; ayda bir test düğmesine bas.</li>
    <li><b>Topraklama:</b> her prizin ve metal gövdeli armatürün koruma iletkeni (yeşil-sarı) bağlı olmalı.</li>
    <li><b>Banyo:</b> küvet/duş çevresinde priz ve anahtar bulunmaz; armatürler en az IP44 olmalı.</li>
    <li>Bu hesaplar ön boyutlandırma ve öğrenme içindir. Gerçek tesisatı yetkili elektrikçi yapmalı ve proje yürürlükteki yönetmeliğe göre onaylanmalı.</li>
  </ul>
</section>`;
