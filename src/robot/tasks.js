// Görev pistleri: trafik ışığı, istasyonlar, mumlar, itilen kutular, kalem, masa kenarı, mikro fare labirenti…
// Pist nesnesindeki alanlar davranışı belirler; world.js aşağıdaki kancaları çağırır (three.js yok, testte de çalışır):
//   taskInit(w)   reset()            taskPush(w, s, h)  alt adım: itme ve direk çarpması
//   taskTick(w, dt)  her adım        taskDone(w)        görev tamam mı?
import { MAZE } from './maze-cells.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;
const R_BODY = 9;

const box = (x, z, w, h) => {
  const a = x - w / 2;
  const b = z - h / 2;
  return [[a, b, a + w, b], [a + w, b, a + w, b + h], [a + w, b + h, a, b + h], [a, b + h, a, b]];
};
const border = (w, h) => box(0, 0, w, h);

/** Yuvarlatılmış dikdörtgen çizgi (saat yönünde, sol üst köşeden). */
function roundRect(w, h, r, n = 10) {
  const pts = [];
  for (const [cx, cz, a0] of [[w / 2 - r, -h / 2 + r, -Math.PI / 2], [w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, Math.PI / 2], [-w / 2 + r, -h / 2 + r, Math.PI]])
    for (let i = 0; i <= n; i++) {
      const a = a0 + (i / n) * (Math.PI / 2);
      pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
    }
  return pts;
}
const circle = (r, n = 72, x = 0, z = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * TAU), z + r * Math.sin((i / n) * TAU)]);

/** Catmull–Rom eğrisi (açık), düzgün rota için. */
function spline(P, n = 14) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[i - 1] || P[i];
    const [p1, p2] = [P[i], P[i + 1]];
    const p3 = P[i + 2] || p2;
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const f = (j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(P[P.length - 1]);
  return out;
}

function distToPath(pts, x, z) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1];
    const dx = pts[i][0] - ax;
    const dz = pts[i][1] - az;
    const L = dx * dx + dz * dz || 1e-9;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1);
    best = Math.min(best, (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2);
  }
  return Math.sqrt(best);
}

// ---------------------------------------------------------------- trafik ışığı

export const LIGHT_RGB = { red: [225, 40, 40], yellow: [235, 190, 40], green: [40, 200, 90] };

/** Işığın t anındaki durumu: yeşil → sarı → kırmızı → yeşil … */
export function lightState(L, t) {
  const [g, y, r] = L.times || [5, 1.5, 5];
  const p = (((t + (L.phase || 0)) % (g + y + r)) + g + y + r) % (g + y + r);
  return p < g ? 'green' : p < g + y ? 'yellow' : 'red';
}

/** Işıklı zemin panelinin rengi (renk sensörü bunu okur). */
export function taskColorAt(w, x, z) {
  for (const L of w.track.lights || []) if (Math.abs(x - L.x) <= L.w / 2 && Math.abs(z - L.z) <= L.h / 2) return LIGHT_RGB[lightState(L, w.stats.time)];
  return null;
}

// ---------------------------------------------------------------- kancalar

const PUCK_R = 3.4;

export function taskInit(w) {
  const tr = w.track;
  const st = w.stats;
  w.act = { pen: null, fan: false };
  w.fell = false;
  w.ink = [];
  w.flames = (tr.flames || []).map((f) => ({ x: f.x, z: f.z, r: 3, lit: true, heat: 1 }));
  w.pucks = (tr.pucks || []).map((p) => ({ x: p[0], z: p[1], r: PUCK_R, out: false, n: 0 }));
  w.posts = (tr.posts || []).map((p) => ({ ...p }));
  if (w.flames.length || w.pucks.length || w.posts.length) w.obstacles = [...w.flames, ...w.pucks, ...w.posts.filter((p) => !p.off)];
  if (tr.lights) Object.assign(st, { violations: 0, passes: 0 });
  if (tr.orders) Object.assign(st, { served: 0, dwell: 0 });
  if (tr.flames) st.out = 0;
  if (tr.pucks) st.out = 0;
  if (tr.template) {
    // şablon 2 cm arayla örneklenir; kalem 4 cm’den yakın geçerse o nokta çizilmiş sayılır
    w.tpl = [];
    for (const line of tr.template)
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1], line[i]];
        const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
        for (let k = 0; k < n; k++) w.tpl.push({ x: a[0] + ((b[0] - a[0]) * k) / n, z: a[1] + ((b[1] - a[1]) * k) / n, ok: false });
      }
    Object.assign(st, { drawn: 0, inkLen: 0, strayLen: 0 });
  }
  if (tr.lapRms) Object.assign(st, { lapRms: [], _sq: 0, _T: 0, _lap: 0 });
  w._still = 0;
  w._lightU = {};
}

/** Daire–daire itme: a sabit pay ka ile, b (1−ka) ile yer değiştirir. Çakışma derinliği döner. */
function separate(a, b, ra, rb, ka) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const d = Math.hypot(dx, dz) || 1e-6;
  const gap = ra + rb - d;
  if (gap <= 0) return 0;
  a.x -= (dx / d) * gap * ka;
  a.z -= (dz / d) * gap * ka;
  b.x += (dx / d) * gap * (1 - ka);
  b.z += (dz / d) * gap * (1 - ka);
  return gap;
}

/** Alt adım: kutular itilir (hafif, sürtünmeli), mum ve direkler sabittir. */
export function taskPush(w, s, h) {
  const R = w.robot;
  for (const p of w.pucks) {
    if (Math.abs(p.x - R.x) > 20 || Math.abs(p.z - R.z) > 20) continue;
    if (w.track.scoop) {
      // öndeki V biçimli kepçe: kutu yana kaçmaz, yavaşça ortaya kayar
      const c = Math.cos(R.th);
      const sn = Math.sin(R.th);
      const u = (p.x - R.x) * c + (p.z - R.z) * sn;
      let v = -(p.x - R.x) * sn + (p.z - R.z) * c;
      if (u > 4 && Math.abs(v) < 8.5) {
        if (u >= R_BODY + p.r) continue;
        v *= Math.exp(-4 * h);
        const f = R_BODY + p.r;
        p.x = R.x + c * f - sn * v;
        p.z = R.z + sn * f + c * v;
        s.v *= Math.exp(-0.6 * h);
        for (const q of w.pucks) if (q !== p) separate(p, q, p.r, q.r, 0.1);
        continue;
      }
    }
    if (separate(R, p, R_BODY, p.r, 0.02)) {
      s.v *= Math.exp(-0.6 * h); // kutunun sürtünmesi robotu biraz yavaşlatır
      for (const q of w.pucks) if (q !== p) separate(p, q, p.r, q.r, 0.1);
    }
  }
  for (const list of [w.flames, w.posts])
    for (const p of list) {
      if (p.off) continue;
      const hit = separate(p, R, p.r, R_BODY, 0) > 0;
      if (hit) {
        const ux = (R.x - p.x) / (Math.hypot(R.x - p.x, R.z - p.z) || 1);
        const uz = (R.z - p.z) / (Math.hypot(R.x - p.x, R.z - p.z) || 1);
        const c = Math.cos(R.th);
        const sn = Math.sin(R.th);
        const vn = (c * s.v - sn * s.vy) * ux + (sn * s.v + c * s.vy) * uz;
        if (vn < 0) {
          s.v -= vn * (c * ux + sn * uz);
          s.vy -= vn * (-sn * ux + c * uz);
        }
        if (!p.touch) {
          w.stats.collisions++;
          if (list === w.flames && p.lit) w.stats.knocked = (w.stats.knocked || 0) + 1;
          w.events.push({ type: 'hit', x: p.x + ux * p.r, z: p.z + uz * p.r, speed: 0.3, t: w.stats.time });
        }
      }
      p.touch = hit;
    }
}

export function taskTick(w, dt) {
  const tr = w.track;
  const st = w.stats;
  const R = w.robot;
  const still = Math.abs(R.v) < 1.2 && Math.abs(R.w) < 0.2;
  w._still = still ? w._still + dt : 0;
  st.still = w._still;

  if (tr.table) {
    // düşme: tekerleklerden biri ya da sarhoş teker masanın dışına çıkarsa robot devrilir
    const c = Math.cos(R.th);
    const s = Math.sin(R.th);
    for (const [a, b] of [[0, 6.5], [0, -6.5], [-8, 0]]) {
      const x = R.x + c * a - s * b;
      const z = R.z + s * a + c * b;
      if (Math.abs(x) > tr.table.w / 2 || Math.abs(z) > tr.table.h / 2) {
        w.fell = true;
        st.fell = true;
        st.fellAt = st.time;
        Object.assign(R, { v: 0, vy: 0, w: 0, vl: 0, vr: 0 });
        w.events.push({ type: 'fell', t: st.time });
        break;
      }
    }
  }

  for (const L of tr.lights || []) {
    // dur çizgisi: panelin çıkış kenarı. Tekerlek ekseni kırmızıda geçerse ihlal
    const u = (R.x - L.x) * L.dx + (R.z - L.z) * L.dz;
    const lat = Math.abs(-(R.x - L.x) * L.dz + (R.z - L.z) * L.dx);
    const e = (L.dx ? L.w : L.h) / 2;
    const prev = w._lightU[L.id];
    if (lat < 14 && prev != null && prev < e && u >= e && u - prev < 8) {
      const s = lightState(L, st.time);
      st.passes++;
      if (s === 'red') st.violations++;
      w.events.push({ type: 'light', id: L.id, state: s, ok: s !== 'red', t: st.time });
    }
    w._lightU[L.id] = lat < 14 ? u : null;
  }

  if (tr.orders && st.served < tr.orders.length) {
    const S = tr.stations.find((q) => q.n === tr.orders[st.served]);
    const near = Math.hypot(R.x - S.x, R.z - S.z) < 14;
    st.dwell = near && still ? st.dwell + dt : 0;
    if (st.dwell >= (tr.dwell || 1.5)) {
      st.served++;
      st.dwell = 0;
      w.events.push({ type: 'station', n: S.n, k: st.served, of: tr.orders.length, t: st.time });
    }
  }

  for (const f of w.flames) {
    if (!f.lit) continue;
    // fan önde: 38 cm’den yakın ve ±18° içindeyse alev 1 s’de söner; değilse yeniden canlanır
    const dx = f.x - R.x;
    const dz = f.z - R.z;
    const a = Math.atan2(dz, dx) - R.th;
    const hit = w.act.fan && Math.hypot(dx, dz) < 38 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < (18 * Math.PI) / 180;
    f.heat = clamp(f.heat + (hit ? -dt : dt * 0.5), 0, 1);
    if (f.heat <= 0) {
      f.lit = false;
      st.out++;
      w.events.push({ type: 'fire', k: st.out, of: w.flames.length, t: st.time });
    }
  }

  if (w.pucks.length && tr.dohyo) {
    for (const p of w.pucks)
      if (!p.out && Math.hypot(p.x, p.z) > tr.dohyo + 2) {
        p.out = true;
        st.out++;
        w.events.push({ type: 'puck', k: st.out, of: w.pucks.length, t: st.time });
      }
    if (Math.hypot(R.x, R.z) > tr.dohyo + 12) st.left = true;
  }

  if (tr.template) {
    const down = w.act.pen == null ? true : w.act.pen;
    const last = w.ink[w.ink.length - 1];
    if (!down) {
      if (last?.open) last.open = false;
    } else if (!last?.open) w.ink.push({ open: true, pts: [[R.x, R.z]] });
    else {
      const p = last.pts[last.pts.length - 1];
      const d = Math.hypot(R.x - p[0], R.z - p[1]);
      if (d > 0.8) {
        last.pts.push([R.x, R.z]);
        st.inkLen += d;
        let best = Infinity;
        for (const q of w.tpl) {
          const e = Math.hypot(q.x - R.x, q.z - R.z);
          if (e < best) best = e;
          if (e < 4 && !q.ok) {
            q.ok = true;
            st.drawn += 1 / w.tpl.length;
          }
        }
        if (best > 5) st.strayLen += d;
      }
    }
    st.penDown = down;
  }

  if (tr.path) {
    const d = distToPath(tr.path, R.x, R.z);
    if (!st.goal && st.distance > 5) {
      st.pathSq = (st.pathSq || 0) + d * d * dt;
      st.pathT = (st.pathT || 0) + dt;
      st.pathErr = Math.sqrt(st.pathSq / st.pathT);
      st.pathMax = Math.max(st.pathMax || 0, d);
    }
  }

  if (tr.stopAt) st.stopErr = R.x - tr.stopAt.x;

  if (tr.lapRms && w._lines[0]) {
    // turun yanal hatası: sensör çubuğunun ortasının çizgiye uzaklığı (karesel ortalama)
    const n = w._nearest(...w.local(9, 0)).d;
    st._sq += n * n * dt;
    st._T += dt;
    if (st.laps > st._lap) {
      st._lap = st.laps;
      st.lapRms.push(Math.sqrt(st._sq / st._T));
      st._sq = 0;
      st._T = 0;
    }
    st.rmsNow = st._T > 0.5 ? Math.sqrt(st._sq / st._T) : null;
  }

  for (const p of w.posts) {
    if (!p.show) continue;
    // zamanlı engel (yaya): görünürken yolda durur
    const on = p.show.some(([a, b]) => st.time >= a && st.time < b);
    if (on === !p.off) continue;
    if (on && Math.hypot(p.x - R.x, p.z - R.z) < p.r + R_BODY + 12) continue; // robotun üstüne çıkmaz
    p.off = !on;
    w.obstacles = [...w.flames, ...w.pucks, ...w.posts.filter((q) => !q.off)];
  }
}

export function taskDone(w) {
  const tr = w.track;
  const st = w.stats;
  return !!tr.done?.(st, w, tr);
}

/** i. alev sensörünün (n tane; soldan sağa, ±25°) gördüğü alev şiddeti: 0–100. */
export function flameLevel(w, i = 0, n = 1) {
  const R = w.robot;
  const off = n === 1 ? 0 : ((i - (n - 1) / 2) * 50 * Math.PI) / 180 / Math.max(1, (n - 1) / 1);
  const [ox, oz] = w.local(8, n === 1 ? 0 : (i - (n - 1) / 2) * 6);
  let sum = 0;
  for (const f of w.flames) {
    if (!f.lit) continue;
    const dx = f.x - ox;
    const dz = f.z - oz;
    const d = Math.hypot(dx, dz);
    const a = Math.atan2(dz, dx);
    const rel = a - R.th - off;
    const c = Math.cos(rel);
    if (c <= 0.17) continue; // görüş açısı ±80°
    // duvar arkasındaki alev görünmez
    if (w.wallDistance(ox, oz, a) < d - f.r) continue;
    sum += (100 * c * c * (0.6 + 0.4 * f.heat)) / (1 + (d / 45) ** 2);
  }
  return Math.round(clamp(sum, 0, 100));
}

// ---------------------------------------------------------------- pistler

const LINE = 'line';
const ARENA = 'arena';

// istasyonlu depo hattı: kapalı çizgi + çizgiyi dik kesen 5 istasyon şeridi
const DEPOT = roundRect(220, 120, 40);
const ST = [
  { n: 1, x: -40, z: -60, dx: 1, dz: 0 },
  { n: 2, x: 50, z: -60, dx: 1, dz: 0 },
  { n: 3, x: 110, z: 0, dx: 0, dz: 1 },
  { n: 4, x: 30, z: 60, dx: -1, dz: 0 },
  { n: 5, x: -60, z: 60, dx: -1, dz: 0 },
];
const bars = (list, half = 7) => list.map((s) => ({ pts: [[s.x - s.dz * half, s.z - s.dx * half], [s.x + s.dz * half, s.z + s.dx * half]], closed: false }));

// ızgara: 5 × 4 kavşak, 40 cm aralık. Kavşak (0,0) sol altta (+x sağa, +y yukarı = −z)
const GX = (c) => -80 + c * 40;
const GZ = (r) => 60 - r * 40;
const GRID = [
  ...Array.from({ length: 4 }, (_, r) => ({ pts: [[GX(0) - (r === 0 ? 24 : 0), GZ(r)], [GX(4), GZ(r)]], closed: false })),
  ...Array.from({ length: 5 }, (_, c) => ({ pts: [[GX(c), GZ(0)], [GX(c), GZ(3)]], closed: false })),
];

const ROUTE = spline([[-120, 60], [-70, 55], [-40, 0], [0, -50], [50, -40], [60, 10], [100, 50], [130, 0], [120, -60]]);
const TUNE = Array.from({ length: 96 }, (_, i) => {
  const a = (i / 96) * TAU;
  const r = 1 + 0.16 * Math.cos(3 * a);
  return [112 * r * Math.cos(a), 66 * r * Math.sin(a)];
});

const L_ISLAND = [[-60, -40], [70, -40], [70, 10], [10, 10], [10, 50], [-60, 50]];
const polyWalls = (P) => P.map((p, i) => [...p, ...P[(i + 1) % P.length]]);

export const TASK_TRACKS = {
  kalem: {
    name: 'Kalemli robot: ev çizimi', kind: ARENA, size: { w: 260, h: 240 }, lines: [], walls: border(260, 240),
    paper: true,
    // ev: dış çizgi ve kapı tek seferde; çatı altındaki kiriş için kalem kalkıp başka yere gider
    template: [[[-40, 60], [-40, -20], [0, -60], [40, -20], [40, 60], [10, 60], [10, 20], [-10, 20], [-10, 60], [-40, 60]], [[-40, -20], [40, -20]]],
    start: { x: -40, z: 60, th: -Math.PI / 2 },
    goalText: 'Kalemi indirip kaldırarak kesikli çizgiyle gösterilen evi çiz: duvarlar, çatı, kapı ve kiriş',
    done: (s) => s.drawn >= 0.92 && s.strayLen <= 0.1 * s.inkLen && s.still > 0.5,
  },
  masa: {
    name: 'Masa kenarı: düşmeden temizle', kind: ARENA, size: { w: 170, h: 120 }, lines: [], walls: [],
    table: { w: 170, h: 120, y: 75 },
    sensorSpan: 15, // kenar sensörleri ön köşelere takılır: robot kenara eğik gelse de tekerlekten önce görür
    clean: { cell: 4, target: 0.6, limit: 120 },
    start: { x: -40, z: 10, th: 0.5 },
    goalText: 'Masadan düşmeden yüzeyin %60’ını süpür (en çok 120 s)',
    done: (s, w, tr) => !s.fell && (s.cleaned || 0) >= tr.clean.target && s.time <= tr.clean.limit,
  },
  trafik: {
    name: 'Trafik ışıklı yol', kind: LINE, size: { w: 320, h: 200 },
    lines: [{ pts: roundRect(240, 130, 50), closed: true }], walls: border(320, 200),
    lights: [
      { id: 'A', x: 20, z: -65, w: 18, h: 20, dx: 1, dz: 0, times: [5, 2, 4], phase: 0 },
      { id: 'B', x: -20, z: 65, w: 18, h: 20, dx: -1, dz: 0, times: [6, 2, 7], phase: 0 }, // kırmızı 8–15. s: robot ilk turda buraya 10–13. saniyede varır
    ],
    start: { x: -60, z: -65, th: 0 },
    goalText: 'İki tur at: ışıklı panel kırmızıyken geçme, yeşilde devam et',
    done: (s) => s.laps >= 2 && s.violations === 0,
  },
  yangin: {
    name: 'İtfaiye robotu: üç mum', kind: ARENA, size: { w: 300, h: 220 }, lines: [],
    walls: [...border(300, 220), ...box(-20, -60, 10, 70), ...box(50, 55, 10, 80)],
    flames: [{ x: 90, z: -60 }, { x: 110, z: 70 }, { x: -70, z: -70 }],
    start: { x: -110, z: 60, th: 0 },
    goalText: 'Üç mumu bul, yaklaş ve fanla söndür (mumlara çarpma)',
    done: (s, w) => s.out >= w.flames.length && !s.knocked,
  },
  mikrofare: {
    name: 'Mikro fare labirenti (6 × 6)', kind: 'maze', size: { w: MAZE.size, h: MAZE.size }, lines: [], walls: MAZE.walls,
    start: MAZE.start, goal: MAZE.goal, runs: 2, cells: MAZE.n,
    goalText: 'Ortadaki hedefe ulaş ve dur; başa taşınınca öğrendiğin haritayla en kısa yoldan yeniden git',
    done: (s) => s.goal && s.run2 != null && s.run2 < s.run1,
  },
  depo: {
    name: 'Depo hattı: 5 istasyon', kind: LINE, size: { w: 300, h: 190 },
    lines: [{ pts: DEPOT, closed: true }, ...bars(ST)], walls: border(300, 190),
    stations: ST, orders: [3, 1, 4], dwell: 1.5,
    start: { x: -85, z: -58, th: -0.2 },
    goalText: 'İstasyonları say ve siparişleri sırayla götür: 3 → 1 → 4 (her birinde en az 1,5 s dur)',
    done: (s, w, tr) => s.served >= tr.orders.length,
  },
  kutular: {
    name: 'Ringi boşalt: 6 kutu', kind: ARENA, size: { w: 240, h: 200 },
    lines: [{ pts: circle(70), closed: true }], walls: border(240, 200), dohyo: 70, scoop: true,
    pucks: [[38, 8], [10, -42], [-34, -28], [-44, 16], [-6, 44], [30, 38]],
    start: { x: 0, z: 0, th: 0 },
    goalText: 'Altı kutunun hepsini siyah çizginin dışına it; kendin ringden çıkma',
    done: (s, w) => s.out >= w.pucks.length && !s.left,
  },
  izgara: {
    name: 'Izgara: koordinata git', kind: LINE, size: { w: 260, h: 200 },
    lines: GRID, walls: border(260, 200),
    start: { x: GX(0) - 22, z: GZ(0), th: 0 },
    checks: [{ x: GX(3), z: GZ(1), r: 9, label: '3,1' }, { x: GX(1), z: GZ(3), r: 9, label: '1,3' }, { x: GX(4), z: GZ(2), r: 9, label: '4,2' }],
    goal: { x: GX(0), z: GZ(0), r: 9 },
    goalText: 'Kavşakları sayarak (3,1) → (1,3) → (4,2) koordinatlarına git, sonra (0,0) noktasına dön ve dur',
    done: (s) => s.goal && s.still > 0.5 && s.collisions === 0,
  },
  ada: {
    name: 'Duvar izleme: L biçimli ada', kind: ARENA, size: { w: 300, h: 240 }, lines: [],
    walls: [...border(300, 240), ...polyWalls(L_ISLAND)],
    // robot sağındaki duvarı izler: ada saat yönünde dolaşılır
    checks: [{ x: -87, z: 0, r: 22, label: '1' }, { x: 0, z: -67, r: 22, label: '2' }, { x: 97, z: -15, r: 22, label: '3' }, { x: 38, z: 38, r: 24, label: '4' }],
    goal: { x: -25, z: 77, r: 14 },
    start: { x: -25, z: 77, th: Math.PI }, wallTarget: 20,
    goalText: 'Sağdaki duvarı 20 cm uzaktan izleyerek adanın çevresini dön ve başladığın yere gel',
    done: (s) => s.goal && s.collisions === 0,
  },
  rota: {
    name: 'Rota takibi (çizgisiz)', kind: ARENA, size: { w: 320, h: 200 }, lines: [], walls: border(320, 200),
    path: ROUTE,
    start: { x: ROUTE[0][0], z: ROUTE[0][1], th: 0 },
    goal: { x: ROUTE.at(-1)[0], z: ROUTE.at(-1)[1], r: 8 },
    goalText: 'Yerdeki mavi rotayı sensörle göremezsin: konumunu hesaplayıp rotayı izle (ortalama sapma 6 cm’den az)',
    done: (s) => s.goal && s.collisions === 0 && (s.pathErr ?? 99) < 6,
  },
  cetvel: {
    name: 'Cetvel: 200 cm’de dur', kind: ARENA, size: { w: 340, h: 120 }, lines: [], walls: border(340, 120),
    zones: [{ x: 0, z: 0, w: 330, h: 110, mu: 0.32, color: '#c9e6fb', label: 'cilalı zemin (μ 0,32)' }],
    stopAt: { x: 60, tol: 2.5, t: 7 }, ruler: { x0: -140, x1: 100 },
    start: { x: -140, z: 0, th: 0 },
    goalText: 'Cilalı zeminde tekerlek kaydırmadan 200 cm git: 7 s içinde, en çok 2,5 cm hatayla dur',
    done: (s, w, tr) => s.still > 0.6 && s.distance > 100 && Math.abs(s.stopErr) <= tr.stopAt.tol && s.time - s.still <= tr.stopAt.t,
  },
  kosu: {
    name: 'Dar koridor: 3 m düz git', kind: ARENA, size: { w: 360, h: 60 }, lines: [], walls: [...border(360, 60), [-180, -18, 180, -18], [-180, 18, 180, 18]],
    start: { x: -155, z: 0, th: 0 }, goal: { x: 145, z: 0, r: 12 },
    goalText: 'Sağ motor soldan güçsüz: 36 cm’lik koridorda duvara değmeden 3 m git',
    done: (s) => s.goal && s.collisions === 0,
  },
  ayar: {
    name: 'Ayar pisti: tur başına hata', kind: LINE, size: { w: 330, h: 220 },
    lines: [{ pts: TUNE, closed: true }, ...bars([{ x: TUNE[24][0], z: TUNE[24][1], dx: 1, dz: 0 }])], walls: border(330, 220), lapRms: true, // enine şerit: başlangıç
    start: { x: TUNE[24][0], z: TUNE[24][1], th: Math.atan2(TUNE[23][1] - TUNE[25][1], TUNE[23][0] - TUNE[25][0]) },
    goalText: 'Robot kendi PID kazançlarını denesin: en iyi turun hatası ilk turun %70’ine insin',
    done: (s) => s.lapRms.length >= 2 && Math.min(...s.lapRms.slice(1)) <= 0.7 * s.lapRms[0],
  },
  teslimat: {
    name: 'Final: teslimat görevi', kind: LINE, size: { w: 340, h: 220 },
    lines: [{ pts: roundRect(260, 140, 50), closed: true }, ...bars([{ x: -70, z: -70, dx: 1, dz: 0 }, { x: 60, z: 70, dx: -1, dz: 0 }])], walls: border(340, 220),
    stations: [{ n: 1, x: -70, z: -70, dx: 1, dz: 0, label: 'Yükle' }, { n: 2, x: 60, z: 70, dx: -1, dz: 0, label: 'Teslim' }],
    orders: [1, 2, 1, 2], dwell: 1.5,
    // kırmızı 3–10. s: robot ışığa 6. saniyede varır, 10'da kalkar ve yola çıkmış yayaya rastlar
    lights: [{ id: 'A', x: 50, z: -70, w: 18, h: 20, dx: 1, dz: 0, times: [6, 2, 7], phase: 5 }],
    posts: [{ x: 130, z: 10, r: 4, kind: 'yaya', off: true, show: [[9, 18], [48, 58], [78, 88], [108, 118]] }],
    start: { x: -115, z: -58, th: -0.55 },
    goalText: 'Yükle (1) → Teslim (2), iki sefer: kırmızıda dur, yaya geçerken bekle, kimseye çarpma',
    done: (s, w, tr) => s.served >= tr.orders.length && s.violations === 0 && s.collisions === 0,
  },
};

for (const [id, tr] of Object.entries(TASK_TRACKS)) {
  tr.id = id;
  tr.task = true;
}
