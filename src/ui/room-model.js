// Tesisat önizlemesinin (room-sim.js) çizimden bağımsız hesapları: çalışma düzlemindeki aydınlık dağılımı,
// linye güzergâhı, daire planı, lamba çalışma takvimi. Node testlerinde de çalışır (Three.js gerektirmez).

import { roomGeo } from './room-layout.js';
import { contains, perimAt, perimOf, perimRun } from './room-shape.js';

/** Armatür ızgarası konumları (oda merkezi orijinde, x boyu L, z boyu W) */
export function lampGrid(L, W, nx, ny) {
  const out = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) out.push([-L / 2 + ((i + 0.5) / nx) * L, -W / 2 + ((j + 0.5) / ny) * W]);
  return out;
}

/**
 * Çalışma düzlemindeki aydınlık (lx) ızgarası. Her armatür aşağı bakan cos-üs dağılımlı kaynak sayılır:
 * I(θ) = I0·cosᵐθ, I0 = Φ(m+1)/2π (m = 1 Lambert; dar ışınlı spotta m büyür), E = I(θ)·cosθ / d².
 * Duvar yansımaları ve bakım faktörü, ortalama lümen yöntemi sonucuna (Eact) eşitlenerek hesaba katılır;
 * böylece desen doğrudan ışıktan, düzey lümen yönteminden gelir.
 *  drop: sarkıt armatürlerde tavandan sarkma (m)
 * @returns { nx, nz, vals: Float32Array (z satır, x sütun), min, max, avg, u0 }
 */
export function luxGrid({ L, W, H, nx, ny, flux, work = 0.75, Eact, m = 1, drop = 0, lamps: lp = null, shape = null }, res = 48) {
  const h = Math.max(0.3, H - drop - work);
  const I0 = (flux * (m + 1)) / (2 * Math.PI);
  const lamps = lp || lampGrid(L, W, nx, ny);
  // dikdörtgen olmayan planda plan dışındaki hücreler hesaba girmez (NaN: çizimde boş)
  const poly = shape && !shape.rect;
  let cells = 0;
  const gx = Math.max(8, Math.round(res * Math.min(1, L / Math.max(L, W))));
  const gz = Math.max(8, Math.round(res * Math.min(1, W / Math.max(L, W))));
  const vals = new Float32Array(gx * gz);
  let sum = 0;
  for (let k = 0; k < gz; k++)
    for (let i = 0; i < gx; i++) {
      const x = -L / 2 + ((i + 0.5) / gx) * L;
      const z = -W / 2 + ((k + 0.5) / gz) * W;
      if (poly && !contains(shape, x, z)) {
        vals[k * gx + i] = NaN;
        continue;
      }
      cells++;
      let e = 0;
      for (const [lx, lz] of lamps) {
        const d = Math.hypot(x - lx, z - lz, h);
        const c = h / d;
        e += (I0 * c ** (m + 1)) / (d * d);
      }
      vals[k * gx + i] = e;
      sum += e;
    }
  const raw = sum / Math.max(1, cells);
  const k = Eact > 0 && raw > 0 ? Eact / raw : 1;
  let min = Infinity;
  let max = 0;
  for (let i = 0; i < vals.length; i++) {
    if (Number.isNaN(vals[i])) continue;
    vals[i] *= k;
    min = Math.min(min, vals[i]);
    max = Math.max(max, vals[i]);
  }
  const avg = raw * k;
  return { nx: gx, nz: gz, vals, min, max, avg, u0: avg > 0 ? min / avg : 0, direct: raw };
}

/** Aydınlık renk ölçeği: 0 → koyu lacivert, 1 → sıcak beyaz */
const HEAT = [
  [0, [11, 29, 81]],
  [0.25, [31, 111, 181]],
  [0.5, [43, 179, 154]],
  [0.75, [242, 209, 75]],
  [1, [255, 247, 214]],
];
export function heatRGB(t) {
  const x = Math.min(1, Math.max(0, t));
  for (let i = 1; i < HEAT.length; i++) {
    const [b, cb] = HEAT[i];
    const [a, ca] = HEAT[i - 1];
    if (x <= b) {
      const f = (x - a) / (b - a);
      return ca.map((c, j) => Math.round(c + (cb[j] - c) * f));
    }
  }
  return HEAT[HEAT.length - 1][1];
}

/** Gerilim düşümünün sınıra oranına göre hat sonu rengi: rahat (yeşil) → sınıra yakın (sarı/turuncu) → aşıldı (kırmızı) */
export function dropColor(drop, limit) {
  const r = limit > 0 ? drop / limit : 0;
  if (r >= 1) return '#ef4444';
  if (r >= 0.8) return '#f97316';
  if (r >= 0.5) return '#eab308';
  return '#22c55e';
}

/** Yol boyunca (çoklu doğru parçası) toplam uzunluk */
export function pathLength(pts) {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
  return s;
}

/** Yol üzerinde baştan s uzaklıktaki nokta */
export function pointAt(pts, s) {
  let left = Math.max(0, s);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (left <= d || i === pts.length - 1) {
      const f = d > 0 ? Math.min(1, left / d) : 0;
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    }
    left -= d;
  }
  return pts[pts.length - 1].slice();
}

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/**
 * Linye planlayıcı sahnesi: oda ölçüsü hat uzunluğundan türetilir; pano sol duvarda, kablo tesisat bölgelerinden geçer.
 * Aydınlatmada lambalar tavanda ızgara, prizde duvar boyunca, özel hatta tek cihaz.
 * @returns { L, W, H, panel:[x,y,z], points:[{p:[x,y,z], kind, face}], path:[[x,y,z]...], inst }
 */
export function lineLayout({ type = 'light', n = 1, len = 10, socketH = 0.4 }) {
  const L = clamp(len * 0.55, 3.5, 12);
  const W = clamp(L * 0.62, 3, 6);
  const H = 2.8;
  const count = Math.max(1, Math.min(type === 'special' ? 1 : 24, Math.round(n)));
  let inst;
  const points = [];
  if (type === 'light') {
    const nx = Math.min(count, Math.max(1, Math.ceil(Math.sqrt((count * L) / W))));
    const ny = Math.ceil(count / nx);
    const lamps = [];
    for (let k = 0; k < count; k++) {
      const j = Math.floor(k / nx);
      const inRow = j === ny - 1 ? count - nx * (ny - 1) : nx;
      const i = k % nx;
      lamps.push([-L / 2 + ((i + 0.5) / inRow) * L, -W / 2 + ((j + 0.5) / ny) * W]);
    }
    inst = roomInstall({ L, W, H, lamps, circuits: ['light'] });
    for (const [x, z] of inst.lamps) points.push({ p: [x, H - 0.03, z], kind: 'lamp' });
  } else if (type === 'socket') {
    inst = roomInstall({ L, W, H, lamps: [], sockets: count, socketH, circuits: ['socket'] });
    for (const q of inst.sockets) points.push({ p: q.p, kind: 'socket', face: q.face });
  } else {
    inst = roomInstall({ L, W, H, lamps: [], special: 'firin', circuits: ['special'] });
    points.push({ p: [inst.special.p[0], 0, inst.special.p[2] + 0.32], kind: 'appliance', face: 'N' });
  }
  return { L, W, H, panel: inst.panel.p, points, path: inst.circuits[0].main, inst };
}

/** Daire planı (m): oda dikdörtgenleri [x0, z0, x1, z1] */
export const APARTMENT = [
  { id: 'salon', name: 'Salon', r: [-5, -4, 1, 0.5] },
  { id: 'kitchen', name: 'Mutfak', r: [1, -4, 5, 0.5] },
  { id: 'bed', name: 'Yatak odası', r: [-5, 0.5, 0, 4] },
  { id: 'bath', name: 'Banyo', r: [0, 0.5, 2.5, 4] },
  { id: 'hall', name: 'Antre', r: [2.5, 0.5, 5, 4] },
];
const area = (r) => (r[2] - r[0]) * (r[3] - r[1]);

/** n adedi oda alanlarıyla orantılı paylaştırır (her odaya en az 1, toplam tam n; n < oda sayısıysa büyükten küçüğe) */
export function shareByArea(n, rooms = APARTMENT) {
  const out = Object.fromEntries(rooms.map((q) => [q.id, 0]));
  if (n <= 0) return out;
  const sorted = [...rooms].sort((a, b) => area(b.r) - area(a.r));
  if (n < rooms.length) {
    for (let i = 0; i < n; i++) out[sorted[i].id] = 1;
    return out;
  }
  const tot = rooms.reduce((s, q) => s + area(q.r), 0);
  let used = 0;
  const rest = [];
  for (const q of rooms) {
    const x = 1 + ((n - rooms.length) * area(q.r)) / tot;
    out[q.id] = Math.floor(x);
    used += out[q.id];
    rest.push([x - Math.floor(x), q.id]);
  }
  rest.sort((a, b) => b[0] - a[0]);
  for (let i = 0; used < n; i++, used++) out[rest[i % rest.length][1]]++;
  return out;
}

/** Sabit cihazların odalara dağılımı (güç payı) */
export const FIXED_SPLIT = [
  ['Fırın / ocak', 'kitchen', 0.4],
  ['Klima', 'salon', 0.3],
  ['Şofben', 'bath', 0.3],
];

/** Daire sahnesi: her odaya lamba konumları (tavan ızgarası), priz konumları (duvar dibi) ve sabit cihazlar */
export function apartmentLayout({ lamps = 0, sockets = 0, fixed = 0 }) {
  const lc = shareByArea(Math.min(60, lamps));
  const sc = shareByArea(Math.min(80, sockets));
  return APARTMENT.map((room) => {
    const [x0, z0, x1, z1] = room.r;
    const w = x1 - x0;
    const d = z1 - z0;
    const nl = lc[room.id];
    const nxl = Math.max(1, Math.round(Math.sqrt((nl * w) / d)));
    const nzl = Math.max(1, Math.ceil(nl / nxl));
    const lampsAt = [];
    for (let k = 0; k < nl; k++) {
      const i = k % nxl;
      const j = Math.floor(k / nxl);
      lampsAt.push([x0 + ((i + 0.5) / nxl) * w, z0 + ((j + 0.5) / nzl) * d]);
    }
    const ring = [
      [x0 + 0.08, 0.3, z0 + 0.08],
      [x1 - 0.08, 0.3, z0 + 0.08],
      [x1 - 0.08, 0.3, z1 - 0.08],
      [x0 + 0.08, 0.3, z1 - 0.08],
      [x0 + 0.08, 0.3, z0 + 0.08],
    ];
    const per = pathLength(ring);
    const socketsAt = [];
    for (let k = 0; k < sc[room.id]; k++) socketsAt.push(pointAt(ring, ((k + 0.5) / sc[room.id]) * per));
    const appliances = fixed > 0 ? FIXED_SPLIT.filter(([, r]) => r === room.id).map(([name, , f]) => ({ name, W: fixed * f })) : [];
    return { ...room, lampsAt, socketsAt, appliances };
  });
}

/** Lambalar her gün `hours` saat, 23:30'da bitecek biçimde yanar (gündüz kalanı sabaha sarar). t: 0–24 saat */
export function lampsOn(t, hours) {
  const h = Math.min(24, Math.max(0, hours));
  if (h >= 24) return true;
  if (h <= 0) return false;
  const end = 23.5;
  const start = end - h;
  const x = ((t % 24) + 24) % 24;
  return start >= 0 ? x >= start && x < end : x >= start + 24 || x < end;
}

/** Güneş yüksekliği (0 gece … 1 öğle), 06:00–20:00 arası gündüz */
export function daylight(t) {
  const x = ((t % 24) + 24) % 24;
  if (x <= 6 || x >= 20) return 0;
  return Math.sin(((x - 6) / 14) * Math.PI);
}

/** saat (ondalık) → "SS:DD" */
export function clockText(t) {
  const x = ((t % 24) + 24) % 24;
  const hh = Math.floor(x);
  const mm = Math.floor((x - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/** Gün başından (00:00) t saatine kadar lambaların yandığı toplam süre (saat); lampsOn ile aynı takvim */
export function onHoursUntil(t, hours) {
  const h = Math.min(24, Math.max(0, hours));
  const x = Math.min(24, Math.max(0, t));
  if (h >= 24) return x;
  const end = 23.5;
  const start = end - h;
  if (start >= 0) return Math.min(h, Math.max(0, Math.min(x, end) - start));
  return Math.min(x, end) + Math.max(0, x - (start + 24));
}

// ---------------------------------------------------------------- tesisat güzergâhları
// Kablolar duvarda gelişigüzel değil, "tesisat bölgeleri"nden geçer (DIN 18015-3, yaygın uygulama):
//  yatay üst bölge: tavandan 15–45 cm aşağı (burada 30 cm) · yatay alt bölge: döşemeden 15–45 cm yukarı
//  dikey bölgeler: köşelerden, kapı ve pencere kenarlarından 10–30 cm
// Böylece duvara çivi/matkap çakarken kablonun nerede olabileceği tahmin edilir.

const ZONE_TOP = 0.3; // tavandan aşağı
const SLACK = 0.3; // her kutuda bırakılan pay (m)
export const CIRCUIT_COLORS = { light: '#f5b942', socket: '#4f8bff', special: '#ff5d73', weak: '#34d399' };

/**
 * Oda çevresi parametresi s (m): ön-sol köşeden başlar → sol duvar → arka duvar → sağ duvar → ön duvar.
 * face: duvarın adı (W sol, N arka, E sağ, S ön). e > 0 odanın içine, e < 0 duvarın içine kaydırır.
 */
export function wallAt(L, W, s, e = 0) {
  const P = 2 * (L + W);
  let t = ((s % P) + P) % P;
  const hx = L / 2 - e;
  const hz = W / 2 - e;
  if (t <= W) return { x: -hx, z: hz - (t / W) * 2 * hz, face: 'W' };
  t -= W;
  if (t <= L) return { x: -hx + (t / L) * 2 * hx, z: -hz, face: 'N' };
  t -= L;
  if (t <= W) return { x: hx, z: -hz + (t / W) * 2 * hz, face: 'E' };
  t -= W;
  return { x: hx - (t / L) * 2 * hx, z: hz, face: 'S' };
}

/** Çevre boyunca s0 → s1 yatay yol (köşeler dahil), y yüksekliğinde */
export function wallRun(L, W, s0, s1, y, e = 0, shortest = true) {
  const P = 2 * (L + W);
  // en kısa yön (köşeyi dolanarak geri gitmek daha kısaysa öyle)
  if (shortest && Math.abs(s1 - s0) > P / 2) s1 += s1 > s0 ? -P : P;
  const corners = [-1, 0, 1, 2].flatMap((k) => [k * P, k * P + W, k * P + W + L, k * P + 2 * W + L]);
  const pts = [];
  const push = (s) => {
    const q = wallAt(L, W, s, e);
    pts.push([q.x, y, q.z]);
  };
  const dir = s1 >= s0 ? 1 : -1;
  push(s0);
  const inner = corners.filter((c) => (dir > 0 ? c > s0 && c < s1 : c < s0 && c > s1));
  if (dir < 0) inner.reverse();
  for (const c of inner) push(c);
  push(s1);
  return pts;
}

/** Duvardaki noktanın s parametresi (en yakın duvar) */
function sOf(L, W, x, z) {
  const d = [Math.abs(x + L / 2), Math.abs(z + W / 2), Math.abs(x - L / 2), Math.abs(z - W / 2)];
  const i = d.indexOf(Math.min(...d));
  if (i === 0) return W / 2 - z;
  if (i === 1) return W + (x + L / 2);
  if (i === 2) return W + L + (z + W / 2);
  return 2 * W + L + (L / 2 - x);
}

const join = (...parts) => {
  const out = [];
  for (const p of parts)
    for (const q of p) {
      const l = out[out.length - 1];
      if (!l || Math.hypot(l[0] - q[0], l[1] - q[1], l[2] - q[2]) > 1e-6) out.push(q);
    }
  return out;
};

/** Lambaları yılan sırasıyla dizer: ön sıradan (kapı/buat tarafı) başlar, her sırada yön değiştirir */
export function serpentine(lamps) {
  const rows = new Map();
  for (const p of lamps) {
    const k = p[1].toFixed(3);
    if (!rows.has(k)) rows.set(k, []);
    rows.get(k).push(p);
  }
  const keys = [...rows.keys()].sort((a, b) => Number(b) - Number(a));
  const out = [];
  keys.forEach((k, i) => {
    const r = rows.get(k).sort((a, b) => a[0] - b[0]);
    out.push(...(i % 2 ? r.reverse() : r));
  });
  return out;
}

/**
 * Bir odanın elektrik tesisatı: pano, kapı yanında anahtar + tavan buatı, lambalar, prizler, özel hat, zayıf akım.
 * @param o { L, W, H, lamps: [[x,z]], drop (sarkıt), sockets: adet, socketH, special: 'klima'|'firin'|null, weak: bool, circuits: ['light','socket',...] }
 * @returns { door, window, panel, weakBox, switch, buat, lamps, sockets, special, weakOut, circuits: [{ id, name, cable, breaker, color, main, branches, len }] }
 */
export function roomInstall(o) {
  const { L, W, H } = o;
  const want = new Set(o.circuits || ['light', 'socket', 'special', 'weak']);
  const yTop = H - ZONE_TOP;
  const ein = -0.015; // kablo sıvanın 1,5 cm içinde
  // kapı, pencere, tablo ve klima yerleri (dikdörtgen olmayan planda çokgenin duvarlarına göre)
  const g = roomGeo(o.room || 'living', L, W, H, o.shape);
  const sh = g.sh;
  const poly = !sh.rect;
  // çevre parametresi: dikdörtgende eski (ölçekli) yol, çokgende kenar kenar
  const at = (s, e = 0) => (poly ? perimAt(sh, s, e) : wallAt(L, W, s, e));
  const run = (s0, s1, y, e = 0, shortest = true) => (poly ? perimRun(sh, s0, s1, y, e, shortest) : wallRun(L, W, s0, s1, y, e, shortest));
  const sAt = (x, z) => (poly ? perimOf(sh, x, z) : sOf(L, W, x, z));
  const P = poly ? sh.P : 2 * (L + W);
  const xz = (s, e = 0) => {
    const q = at(s, e);
    return [q.x, q.z];
  };
  const door = { x0: g.door.x0, x1: g.door.x1, h: g.door.h, c: g.door.c };
  const window = { x0: g.win.x0, x1: g.win.x1, y0: g.win.y0, y1: g.win.y1, c: g.win.c };
  // Daire tablosu (sigorta kutusu) her odada olmaz: ETİY md. 51 gereği bağımsız bölümün içinde, girişte
  // (antre) durur. Tablosuz odalarda hatlar antredeki tablodan duvar içinden üst tesisat bölgesine,
  // köşe yanındaki geçiş buatına gelir.
  const hasPanel = o.panel !== false;
  const pE = sh.edges[g.panel.edge];
  const sPanel = pE.s0 + Math.min(hasPanel ? 0.5 : 0.3, pE.len / 2);
  const [px, pz] = xz(sPanel);
  const panel = hasPanel ? { p: [px, 1.7, pz], face: pE.face, h: 0.5, w: 0.36 } : null;
  const feed = hasPanel ? null : { p: [px, yTop, pz], face: pE.face };
  const swX = g.sw.along;
  const sw = { p: [swX, 1.05, g.sw.c], face: 'S' };
  const sSw = sAt(swX, g.sw.c);
  const buat = [{ p: [swX, yTop, g.sw.c], face: 'S', kind: 'light' }];
  const circuits = [];
  const pIn = (p, e = ein) => {
    // duvar yüzeyindeki noktayı duvarın içine kaydır
    const [x, z] = xz(sAt(p[0], p[2]), e);
    return [x, p[1], z];
  };
  // hat başı: tablodan (üstten 1,95 m / alttan 1,45 m) ya da antreden gelen geçişten y yüksekliğine
  const src = (y, s = sPanel) => {
    const [x, z] = xz(s);
    if (hasPanel) return [pIn([x, y < 1.7 ? 1.45 : 1.95, z]), pIn([x, y, z])];
    const y0 = Math.max(y, yTop);
    const [ox, oz] = xz(s, -0.14);
    return [[ox, y0, oz], pIn([x, y0, z]), pIn([x, y, z])];
  };
  // tavanda iki nokta arası: önce bir eksen sonra diğeri; çokgende plan dışına çıkmayan dönüş seçilir
  const yC = H + 0.03; // döşeme (tavan betonu) içinde
  const inPlan = (a, b) => {
    for (let k = 1; k < 8; k++) {
      const t = k / 8;
      if (!contains(sh, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) return false;
    }
    return true;
  };
  const ceilLeg = (a, b) => {
    if (Math.abs(a[1] - b[1]) < 1e-6 || Math.abs(a[0] - b[0]) < 1e-6) return [[b[0], yC, b[1]]];
    const c1 = [a[0], b[1]];
    const c2 = [b[0], a[1]];
    const ok1 = !poly || (inPlan(a, c1) && inPlan(c1, b));
    const ok2 = poly && inPlan(a, c2) && inPlan(c2, b);
    const c = ok1 || !ok2 ? c1 : c2;
    return [[c[0], yC, c[1]], [b[0], yC, b[1]]];
  };

  // 1) aydınlatma: pano → üst bölge → kapı üstündeki buat → tavana çıkış → lambalar (yılan) ; buat → anahtar (dikey)
  const lampsOut = serpentine(o.lamps || []);
  if (want.has('light') && lampsOut.length) {
    const up = src(yTop);
    const wr = run(sPanel, sSw, yTop, ein);
    const b0 = pIn(buat[0].p);
    const first = lampsOut[0];
    const ceil = [[b0[0], yC, b0[2]], ...ceilLeg([b0[0], b0[2]], first)];
    for (let i = 1; i < lampsOut.length; i++) ceil.push(...ceilLeg(lampsOut[i - 1], lampsOut[i]));
    const main = join(up, wr, ceil);
    const branch = [pIn(buat[0].p), pIn([swX, 1.12, g.sw.c])];
    circuits.push({ id: 'light', name: 'Aydınlatma linyesi', cable: 'NYM 3×1,5 mm²', breaker: 'B10', color: CIRCUIT_COLORS.light, main, branches: [branch] });
  }

  // 2) priz: tablodan başlayıp çevre boyunca, köşelerden, kapı ve tablo çevresinden uzak, eşit aralıklı
  const sockets = [];
  const n = Math.max(0, Math.round(o.sockets || 0));
  const h = o.socketH ?? 0.4;
  if (want.has('socket') && n > 0) {
    const ivs = [];
    const m = sh.edges.length;
    // dikdörtgende çevre 0'dan (tablo duvarı) başlar; çokgende tablo duvarından başlatılır
    const order = poly ? Array.from({ length: m }, (_, k) => (g.panel.edge + k) % m) : [0, 1, 2, 3];
    let wrap = 0;
    order.forEach((i, k) => {
      if (k && i === 0) wrap = P;
      const e = sh.edges[i];
      let a = e.s0 + wrap + 0.3;
      let b = e.s1 + wrap - 0.3;
      if (i === g.panel.edge) a = Math.max(a, sPanel + 0.45);
      if (i === g.door.edge) b = Math.min(b, sAt(swX + 0.35, g.sw.c) + wrap);
      if (b - a > 0.05) ivs.push([a, b]);
    });
    const tot = ivs.reduce((t, [a, b]) => t + (b - a), 0);
    for (let k = 0; k < n && tot > 0; k++) {
      let left = ((k + 0.5) / n) * tot;
      let s = ivs[ivs.length - 1][1];
      for (const [a, b] of ivs) {
        if (left <= b - a) {
          s = a + left;
          break;
        }
        left -= b - a;
      }
      const q = at(s, 0);
      sockets.push({ p: [q.x, h, q.z], face: q.face, s });
    }
    if (sockets.length) {
      let main;
      if (h <= 0.5) {
        // alt bölgeden: pano altından inip priz yüksekliğinde duvar boyunca
        main = join(src(h), run(sPanel, sockets[sockets.length - 1].s, h, ein, false));
      } else {
        // üst bölgeden: her prize dikey iniş ve geri dönüş (kutudan kutuya)
        main = src(yTop - 0.06);
        let s0 = sPanel;
        for (const sk of sockets) {
          main = join(main, run(s0, sk.s, yTop - 0.06, ein, false));
          const q = at(sk.s, ein);
          main = join(main, [[q.x, h + 0.06, q.z], [q.x, yTop - 0.06, q.z]]);
          s0 = sk.s;
        }
      }
      circuits.push({ id: 'socket', name: 'Priz linyesi', cable: 'NYM 3×2,5 mm²', breaker: 'B16 + 30 mA KAR', color: CIRCUIT_COLORS.socket, main, branches: [] });
    }
  }

  // 3) özel hat: klima (sağ duvar üstü) ya da fırın/ocak (arka duvar sağı, tezgâh altı)
  let special = null;
  if (want.has('special') && o.special) {
    const klima = o.special === 'klima';
    const p = klima ? [g.ac.c, H - 0.5, g.ac.along] : [g.oven.a1 - 0.32, 0.6, g.oven.c];
    special = { p, face: klima ? 'E' : 'N', kind: o.special, name: klima ? 'Klima iç ünitesi' : 'Ankastre fırın / ocak' };
    const sEnd = sAt(p[0], p[2]);
    const yR = yTop - 0.12;
    const q = at(sEnd, ein);
    const main = join(src(yR), run(sPanel, sEnd, yR, ein), [[q.x, p[1] + (klima ? 0.15 : 0), q.z]]);
    circuits.push({ id: 'special', name: klima ? 'Klima hattı' : 'Fırın / ocak hattı', cable: 'NYM 3×2,5 mm²', breaker: 'B20', color: CIRCUIT_COLORS.special, main, branches: [] });
  }

  // 4) zayıf akım (TV / data): ayrı kutu ve boru, güç kablolarından 10 cm uzakta
  let weakBox = null;
  let weakOut = null;
  if (want.has('weak') && o.weak) {
    const sB = sPanel + (hasPanel ? 0.55 : 0.2); // güç hatlarından ayrı geçiş
    const [bx, bz] = xz(sB);
    if (hasPanel) weakBox = { p: [bx, 1.7, bz], face: at(sB).face };
    const sEnd = sAt(g.ac.c, g.ac.along) + 0.45;
    const q = at(sEnd, 0);
    weakOut = { p: [q.x, 0.4, q.z], face: q.face };
    const yW = H - 0.18;
    const qi = at(sEnd, ein);
    const [ox, oz] = xz(sB, -0.14);
    const main = join(hasPanel ? [pIn([bx, 1.9, bz]), pIn([bx, yW, bz])] : [[ox, yW, oz], pIn([bx, yW, bz])], run(sB, sEnd, yW, ein), [[qi.x, 0.46, qi.z]]);
    circuits.push({ id: 'weak', name: 'TV / data (zayıf akım)', cable: 'Cat6 + RG6 koaksiyel', breaker: '—', color: CIRCUIT_COLORS.weak, main, branches: [] });
  }

  // ayrıntılar: boru çapı, damar renkleri, bağlı nokta sayısı
  const CORES = ['#7a4a26', '#2f6fdc', '#9bc53d'];
  const meta = {
    light: { conduit: 'Ø16 mm spiral boru', cores: CORES, points: [[lampsOut.length, 'armatür'], [1, 'anahtar'], [buat.length, 'buat']] },
    socket: { conduit: 'Ø20 mm spiral boru', cores: CORES, points: [[sockets.length, 'priz']] },
    special: { conduit: 'Ø20 mm spiral boru', cores: CORES, points: [[1, 'çıkış']] },
    weak: { conduit: 'Ø20 mm ayrı boru', cores: ['#3b82f6', '#f97316', '#111827'], points: [[1, 'TV + data prizi']] },
  };
  for (const c of circuits) Object.assign(c, meta[c.id]);
  for (const c of circuits) c.len = pathLength(c.main) + c.branches.reduce((t, b) => t + pathLength(b), 0) + SLACK * (1 + (c.id === 'light' ? lampsOut.length + 1 : c.id === 'socket' ? sockets.length : 1));
  return { L, W, H, door, window, panel, feed, weakBox, switch: sw, buat, lamps: lampsOut, sockets, special, weakOut, circuits, zones: { top: yTop, bottom: 0.3 } };
}
