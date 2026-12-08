// Tesisat önizlemesinin (room-sim.js) çizimden bağımsız hesapları: çalışma düzlemindeki aydınlık dağılımı,
// linye güzergâhı, daire planı, lamba çalışma takvimi. Node testlerinde de çalışır (Three.js gerektirmez).

/** Armatür ızgarası konumları (oda merkezi orijinde, x boyu L, z boyu W) */
export function lampGrid(L, W, nx, ny) {
  const out = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) out.push([-L / 2 + ((i + 0.5) / nx) * L, -W / 2 + ((j + 0.5) / ny) * W]);
  return out;
}

/**
 * Çalışma düzlemindeki aydınlık (lx) ızgarası. Her armatür Lambert dağılımlı tavan armatürü sayılır:
 * I0 = Φ/π (cd), E = I0·cos³θ / h² = I0·h / d³. Duvar yansımaları ve bakım faktörü, ortalama lümen yöntemi
 * sonucuna (Eact) eşitlenerek hesaba katılır; böylece desen doğrudan ışıktan, düzey lümen yönteminden gelir.
 * @returns { nx, nz, vals: Float32Array (z satır, x sütun), min, max, avg, u0 }
 */
export function luxGrid({ L, W, H, nx, ny, flux, work = 0.75, Eact }, res = 48) {
  const h = Math.max(0.3, H - work);
  const I0 = flux / Math.PI;
  const lamps = lampGrid(L, W, nx, ny);
  const gx = Math.max(8, Math.round(res * Math.min(1, L / Math.max(L, W))));
  const gz = Math.max(8, Math.round(res * Math.min(1, W / Math.max(L, W))));
  const vals = new Float32Array(gx * gz);
  let sum = 0;
  for (let k = 0; k < gz; k++)
    for (let i = 0; i < gx; i++) {
      const x = -L / 2 + ((i + 0.5) / gx) * L;
      const z = -W / 2 + ((k + 0.5) / gz) * W;
      let e = 0;
      for (const [lx, lz] of lamps) {
        const d = Math.hypot(x - lx, z - lz, h);
        e += (I0 * h) / d ** 3;
      }
      vals[k * gx + i] = e;
      sum += e;
    }
  const raw = sum / vals.length;
  const k = Eact > 0 && raw > 0 ? Eact / raw : 1;
  let min = Infinity;
  let max = 0;
  for (let i = 0; i < vals.length; i++) {
    vals[i] *= k;
    min = Math.min(min, vals[i]);
    max = Math.max(max, vals[i]);
  }
  const avg = raw * k;
  return { nx: gx, nz: gz, vals, min, max, avg, u0: avg > 0 ? min / avg : 0 };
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
 * Linye planlayıcı sahnesi: oda ölçüsü hat uzunluğundan türetilir; pano sol duvarda.
 * Aydınlatmada lambalar tavanda oda ekseninde, prizde duvar diplerinde (0,3 m), özel hatta tek cihaz.
 * @returns { L, W, H, panel:[x,y,z], points:[{p:[x,y,z], kind}], path:[[x,y,z]...] }
 */
export function lineLayout({ type = 'light', n = 1, len = 10 }) {
  const L = clamp(len * 0.55, 3.5, 12);
  const W = clamp(L * 0.62, 3, 6);
  const H = 2.8;
  const panel = [-L / 2 + 0.07, 1.6, -W / 2 + 0.6];
  const points = [];
  let path;
  const count = Math.max(1, Math.min(type === 'special' ? 1 : 24, Math.round(n)));
  if (type === 'light') {
    const y = H - 0.03;
    for (let i = 0; i < count; i++) points.push({ p: [-L / 2 + ((i + 0.5) / count) * L, y, 0], kind: 'lamp' });
    path = [panel, [panel[0], y - 0.02, panel[2]], [panel[0], y - 0.02, 0], ...points.map((q) => [q.p[0], y - 0.02, 0])];
  } else if (type === 'socket') {
    const y = 0.3;
    const per = [
      [-L / 2 + 0.03, -W / 2 + 0.03],
      [L / 2 - 0.03, -W / 2 + 0.03],
      [L / 2 - 0.03, W / 2 - 0.03],
      [-L / 2 + 0.03, W / 2 - 0.03],
    ];
    const ring = per.map(([x, z]) => [x, y, z]);
    const total = pathLength(ring);
    for (let i = 0; i < count; i++) {
      const s = ((i + 0.5) / count) * total;
      const p = pointAt(ring, s);
      // 0: arka duvar (+z'ye bakar), 1: sağ duvar (−x), 2: ön duvar (−z)
      const seg = s <= L - 0.06 ? 0 : s <= L - 0.06 + W - 0.06 ? 1 : 2;
      points.push({ p, kind: 'socket', face: seg });
    }
    const last = ((count - 0.5) / count) * total;
    path = [panel, [panel[0], y, panel[2]], [-L / 2 + 0.03, y, -W / 2 + 0.03]];
    let acc = 0;
    for (let i = 1; i < ring.length; i++) {
      const d = pathLength([ring[i - 1], ring[i]]);
      if (acc + d >= last) {
        path.push(pointAt(ring, last));
        break;
      }
      path.push(ring[i]);
      acc += d;
    }
  } else {
    const y = 0.3;
    const p = [L / 2 - 0.45, 0, -W / 2 + 0.45];
    points.push({ p, kind: 'appliance' });
    path = [panel, [panel[0], y, panel[2]], [panel[0], y, -W / 2 + 0.03], [p[0], y, -W / 2 + 0.03], [p[0], y, p[2] - 0.32]];
  }
  return { L, W, H, panel, points, path };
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
