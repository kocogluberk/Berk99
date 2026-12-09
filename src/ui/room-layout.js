// Mekân önizlemesinde mobilya yerleşimi (saf mantık, three.js yok; testlerde Node ile çalışır).
// Oda merkezli koordinatlar (metre): x sağa (−L/2 … L/2), z öne (−W/2 arka duvar … W/2 ön duvar).
// Kapı ön duvarın (S) solunda, pencere arka duvarda (N), pano ve zayıf akım kutusu sol duvarda (W),
// anahtar kapının sağında. Mobilya bunların önünü kapatmaz; kullanıcı taşıdığı eşyanın yerini korur.

export const GAP = 0.02; // eşyalar arası en az boşluk
const STEP = 0.05;

/**
 * Daire tablosunun (sigorta kutusu) bulunduğu mekânlar. Elektrik İç Tesisleri Yönetmeliği md. 51:
 * dağıtım tabloları merdiven başı gibi umuma açık yerlere değil, ait olduğu bağımsız bölümün içine konur;
 * uygulamada girişte (antre/hol), kolay erişilen kuru bir yere. Oda, banyo ve mutfakta tablo yoktur;
 * hatlar antredeki tablodan gelir. Tek mekânlı işyerinde (mağaza, atölye, depo) tablo girişin yanındadır.
 * Okulda tablo sınıfta değil, koridorda / elektrik odasındadır.
 */
export const PANEL_ROOMS = ['corridor', 'shop', 'workshop', 'store'];
export const hasPanel = (room) => PANEL_ROOMS.includes(room);

/** Kapı (ön duvar solu) — roomInstall ile aynı ölçüler */
export function doorFor(L) {
  return { x0: -L / 2 + 0.2, x1: -L / 2 + 1.1, h: 2.05 };
}

/**
 * Pencere: arka duvarda. Mutfakta evyenin üstüne (üst dolaplar ve davlumbaz pencereyi kapatmasın),
 * diğer odalarda ortada.
 */
export function windowFor(room, L, H) {
  const y0 = 0.9;
  const y1 = Math.min(2.2, H - 0.45);
  if (room === 'kitchen') {
    const k = kitchenRun(L);
    // Pencere evyenin üstüne ortalanır ama ocak/davlumbaz (±0,35 m) ile çakışmaz.
    const lo = -L / 2 + 0.15;
    const hi = k.stoveX - 0.35;
    const w = Math.max(0.6, Math.min(1.2, hi - lo));
    const c = Math.min(Math.max(k.sinkX, lo + w / 2), hi - w / 2);
    return { x0: c - w / 2, x1: c + w / 2, y0, y1 };
  }
  const w = Math.min(1.8, L * 0.4);
  return { x0: -w / 2, x1: w / 2, y0, y1 };
}

/** Mutfak tezgâhı: [buzdolabı] [tezgâh] [fırın kolonu (tesisattan, L/2 − 0,6)] */
export function kitchenRun(L) {
  const hasFridge = L >= 3.6;
  const x1 = L / 2 - 0.92;
  const kl = Math.min(x1 - (-L / 2 + (hasFridge ? 0.7 : 0.1)), 4.2);
  const n = Math.max(2, Math.floor(kl / 0.6));
  const w = n * 0.6;
  const x0 = x1 - w;
  return { hasFridge, x0, x1, w, n, len: kl, sinkX: x0 + 0.6, stoveX: x1 - 0.9 };
}

/**
 * Önü boş kalması gereken alanlar.
 * floor: zemindeki yasak dikdörtgenler { x0, x1, z0, z1, maxH } — maxH'den yüksek eşya giremez (0: hiçbiri)
 * wall: duvardaki yasak alanlar { face, a0, a1, y0, y1 } — duvar eşyası (tablo, saat) üstüne binmez
 */
export function clearances(room, L, W, H, { window: win = true, door = true } = {}) {
  const floor = [];
  const wall = [];
  if (door) {
    const d = doorFor(L);
    // kapının açılma alanı ve geçiş
    floor.push({ id: 'door', x0: d.x0 - 0.05, x1: d.x1 + 0.05, z0: W / 2 - 1.0, z1: W / 2 + 1, maxH: 0 });
    wall.push({ id: 'door', face: 'S', a0: d.x0 - 0.1, a1: d.x1 + 0.1, y0: 0, y1: d.h + 0.15 });
    // anahtar (kapının sağında, 1,05 m)
    const swX = d.x1 + 0.18;
    floor.push({ id: 'switch', x0: swX - 0.2, x1: swX + 0.2, z0: W / 2 - 0.45, z1: W / 2 + 1, maxH: 0.95 });
    wall.push({ id: 'switch', face: 'S', a0: swX - 0.12, a1: swX + 0.12, y0: 0.9, y1: 1.25 });
  }
  if (win) {
    const w = windowFor(room, L, H);
    // pencere önüne yalnız denizlik altında kalan alçak eşya
    floor.push({ id: 'window', x0: w.x0 - 0.05, x1: w.x1 + 0.05, z0: -W / 2 - 1, z1: -W / 2 + 0.6, maxH: w.y0 - 0.02, soft: true });
    wall.push({ id: 'window', face: 'N', a0: w.x0 - 0.12, a1: w.x1 + 0.12, y0: w.y0 - 0.05, y1: w.y1 + 0.15 });
  }
  // sigorta kutusu (daire tablosu) yalnız antrede ve tek mekânlı işyerinde; önü erişilebilir kalır
  if (hasPanel(room)) {
    const pz = W / 2 - 0.5;
    floor.push({ id: 'panel', x0: -L / 2 - 1, x1: -L / 2 + 0.7, z0: pz - 0.3, z1: pz + 0.3, maxH: 0 });
    wall.push({ id: 'panel', face: 'W', a0: pz - 0.3, a1: pz + 0.3, y0: 1.35, y1: 2.05 });
    if (room === 'shop') {
      const zb = pz - 0.55;
      floor.push({ id: 'weak', x0: -L / 2 - 1, x1: -L / 2 + 0.5, z0: zb - 0.22, z1: zb + 0.22, maxH: 1.2 });
      wall.push({ id: 'weak', face: 'W', a0: zb - 0.22, a1: zb + 0.22, y0: 1.45, y1: 1.95 });
    }
  }
  if (room === 'kitchen') {
    // fırın kolonu (tesisat çiziminde)
    floor.push({ id: 'oven', x0: L / 2 - 0.92, x1: L / 2 - 0.28, z0: -W / 2 - 1, z1: -W / 2 + 0.62, maxH: 0 });
    wall.push({ id: 'oven', face: 'N', a0: L / 2 - 0.92, a1: L / 2 - 0.28, y0: 0, y1: 2.2 });
  } else if (!['bath', 'corridor', 'workshop', 'store'].includes(room)) {
    // klima iç ünitesi (sağ duvar üstü)
    wall.push({ id: 'ac', face: 'E', a0: -0.55, a1: 0.55, y0: H - 0.75, y1: H });
  }
  return { floor, wall };
}

/** Yerel kutuyu (dönüşsüz) ry ile döndürüp (x, z)'ye taşınmış zemin dikdörtgeni */
export function footprint(it, x = it.x, z = it.z, ry = it.ry || 0) {
  const b = it.box;
  const q = (((Math.round(ry / (Math.PI / 2)) % 4) + 4) % 4);
  // 90°'lik dönüşler: (bx, bz) → döndürülmüş
  const pts = [
    [b.x0, b.z0],
    [b.x1, b.z1],
  ].map(([px, pz]) => (q === 0 ? [px, pz] : q === 1 ? [pz, -px] : q === 2 ? [-px, -pz] : [-pz, px]));
  return {
    x0: x + Math.min(pts[0][0], pts[1][0]),
    x1: x + Math.max(pts[0][0], pts[1][0]),
    z0: z + Math.min(pts[0][1], pts[1][1]),
    z1: z + Math.max(pts[0][1], pts[1][1]),
  };
}

const overlap = (a, b, g = 0) => a.x0 < b.x1 + g && a.x1 > b.x0 - g && a.z0 < b.z1 + g && a.z1 > b.z0 - g;
const overlap1 = (a0, a1, b0, b1, g = 0) => a0 < b1 + g && a1 > b0 - g;

/** Duvar eşyasının duvardaki aralığı */
export function wallSpan(it, along = it.along) {
  return { a0: along - it.w / 2, a1: along + it.w / 2, y0: it.y, y1: it.y + it.h };
}

/** Duvar boyunca koordinatı (N/S: x, W/E: z) ve duvara uzaklık */
function wallCoord(face, r, L, W) {
  if (face === 'N') return { a0: r.x0, a1: r.x1, dist: r.z0 + W / 2 };
  if (face === 'S') return { a0: r.x0, a1: r.x1, dist: W / 2 - r.z1 };
  if (face === 'W') return { a0: r.z0, a1: r.z1, dist: r.x0 + L / 2 };
  return { a0: r.z0, a1: r.z1, dist: L / 2 - r.x1 };
}

export const wallLength = (face, L, W) => (face === 'N' || face === 'S' ? L : W);

/**
 * Bir eşyanın verilen konumda geçerli olup olmadığı ve neden.
 * placed: zaten yerleşmiş eşyalar (kendisi hariç)
 */
export function check(it, pos, placed, ctx) {
  const { L, W, zones } = ctx;
  if (it.type === 'wall') {
    const len = wallLength(pos.face, L, W);
    const s = wallSpan(it, pos.along);
    if (s.a0 < -len / 2 + 0.05 || s.a1 > len / 2 - 0.05) return 'bounds';
    for (const z of zones.wall) if (z.face === pos.face && overlap1(s.a0, s.a1, z.a0, z.a1) && overlap1(s.y0, s.y1, z.y0, z.y1)) return z.id;
    for (const o of placed) {
      if (o.type === 'wall') {
        if (o.pos.face === pos.face) {
          const t = wallSpan(o, o.pos.along);
          if (overlap1(s.a0, s.a1, t.a0, t.a1, 0.06) && overlap1(s.y0, s.y1, t.y0, t.y1, 0.06)) return o.id;
        }
      } else if (o.type === 'floor') {
        // duvara dayalı yüksek eşya tablonun / saatin önünü kapatır
        const c = wallCoord(pos.face, footprint(o, o.pos.x, o.pos.z, o.pos.ry), L, W);
        if (c.dist < 0.5 && overlap1(s.a0, s.a1, c.a0, c.a1) && o.box.h > (it.blockH ?? s.y0 - 0.05)) return o.id;
      }
    }
    return null;
  }
  const r = footprint(it, pos.x, pos.z, pos.ry);
  if (r.x0 < -L / 2 - 1e-6 || r.x1 > L / 2 + 1e-6 || r.z0 < -W / 2 - 1e-6 || r.z1 > W / 2 + 1e-6) return 'bounds';
  if (it.type === 'rug') {
    // halı kapının önüne serilebilir ama başka halının üstüne binmez
    for (const o of placed) if (o.type === 'rug' && overlap(r, footprint(o, o.pos.x, o.pos.z, o.pos.ry))) return o.id;
    return null;
  }
  for (const z of zones.floor) if (it.box.h > z.maxH && !(z.soft && ctx.soft) && overlap(r, z)) return z.id;
  for (const o of placed) {
    if (o.type === 'floor' && overlap(r, footprint(o, o.pos.x, o.pos.z, o.pos.ry), GAP)) return o.id;
    if (o.type === 'wall') {
      // duvara takılı eşyanın önüne yüksek eşya gelmez
      const c = wallCoord(o.pos.face, r, L, W);
      const t = wallSpan(o, o.pos.along);
      if (c.dist < 0.5 && overlap1(c.a0, c.a1, t.a0, t.a1) && it.box.h > (o.blockH ?? t.y0 - 0.05)) return o.id;
    }
  }
  return null;
}

/** Zemin eşyasının dayandığı duvar (varsa) */
export function hugWall(r, L, W, tol = 0.06) {
  if (r.z0 <= -W / 2 + tol) return 'N';
  if (r.z1 >= W / 2 - tol) return 'S';
  if (r.x0 <= -L / 2 + tol) return 'W';
  if (r.x1 >= L / 2 - tol) return 'E';
  return null;
}

/** Duvara dayalı eşyanın o duvara bakacak dönüşü (eşyanın arkası −z yönündeyse) */
export const FACE_RY = { N: 0, E: -Math.PI / 2, S: Math.PI, W: Math.PI / 2 };

/** Geçerli en yakın konumu bul: önce aynı duvar boyunca, sonra zeminde halka halka, sonra diğer duvarlar */
export function findSpot(it, want, placed, ctx) {
  if (!check(it, want, placed, ctx)) return want;
  const { L, W } = ctx;
  if (it.type === 'wall') {
    const faces = [want.face, ...['N', 'E', 'S', 'W'].filter((f) => f !== want.face)];
    for (const face of faces) {
      const len = wallLength(face, L, W);
      const start = face === want.face ? want.along : 0;
      for (let k = 1; k <= Math.ceil(len / STEP); k++) {
        for (const sgn of [1, -1]) {
          const along = start + sgn * k * STEP;
          if (Math.abs(along) > len / 2) continue;
          const p = { ...want, face, along };
          if (!check(it, p, placed, ctx)) return p;
        }
      }
    }
    return null;
  }
  const r0 = footprint(it, want.x, want.z, want.ry);
  const hug = it.type === 'floor' ? hugWall(r0, L, W) : null;
  if (hug) {
    // duvar boyunca kaydır
    const maxK = Math.ceil(Math.max(L, W) / STEP);
    for (let k = 1; k <= maxK; k++)
      for (const sgn of [1, -1]) {
        const d = sgn * k * STEP;
        const p = hug === 'N' || hug === 'S' ? { ...want, x: want.x + d } : { ...want, z: want.z + d };
        if (!check(it, p, placed, ctx)) return p;
      }
    // başka duvara dayanarak dene (arka duvara bakacak biçimde döndür)
    for (const face of ['E', 'W', 'N', 'S'].filter((f) => f !== hug)) {
      const ry = FACE_RY[face] + (want.ry - FACE_RY[hug]);
      const probe = footprint(it, 0, 0, ry);
      const len = wallLength(face, L, W);
      for (let k = 0; k <= Math.ceil(len / STEP); k++)
        for (const sgn of [1, -1]) {
          const a = sgn * k * STEP;
          const p = { ...want, ry };
          if (face === 'N') Object.assign(p, { x: a, z: -W / 2 - probe.z0 });
          if (face === 'S') Object.assign(p, { x: a, z: W / 2 - probe.z1 });
          if (face === 'W') Object.assign(p, { x: -L / 2 - probe.x0, z: a });
          if (face === 'E') Object.assign(p, { x: L / 2 - probe.x1, z: a });
          if (!check(it, p, placed, ctx)) return p;
        }
    }
  }
  // zeminde halka halka ara
  const maxR = Math.ceil(Math.max(L, W) / STEP);
  for (let k = 1; k <= maxR; k++) {
    for (let i = -k; i <= k; i++)
      for (const [dx, dz] of [
        [i, -k],
        [i, k],
        [-k, i],
        [k, i],
      ]) {
        const p = { ...want, x: want.x + dx * STEP, z: want.z + dz * STEP };
        if (!check(it, p, placed, ctx)) return p;
      }
  }
  return null;
}

/**
 * Yerleşimi çöz. items: [{ id, type: 'floor'|'rug'|'wall', box:{x0,x1,z0,z1,h} (zemin) | w,h,y (duvar), x, z, ry | face, along }]
 * saved: kullanıcının taşıdığı eşyalar { id: {x,z,ry} | {face,along} }
 * Dönen: { id: pos | null } — null: odaya sığmadı (gizlenir)
 */
export function resolveLayout(items, { L, W, H, room, saved = {}, zones = clearances(room, L, W, H) }) {
  const ctx = { L, W, zones };
  const placed = [];
  const out = {};
  // önce kullanıcının yerleştirdikleri, sonra zemin eşyaları (büyükten küçüğe), halılar, en son duvar eşyaları
  const area = (it) => (it.box ? (it.box.x1 - it.box.x0) * (it.box.z1 - it.box.z0) : 0);
  const rank = (it) => (it.fixed ? -1 : it.anchor ? -0.5 : saved[it.id] ? 0 : it.type === 'floor' ? 1 : it.type === 'rug' ? 2 : 3);
  const order = [...items].sort((a, b) => rank(a) - rank(b) || area(b) - area(a));
  for (const it of order) {
    // kullanıcının kaldırdığı eşya
    if (saved[it.id]?.hidden) {
      out[it.id] = null;
      continue;
    }
    const base = it.type === 'wall' ? { face: it.face, along: it.along } : { x: it.x, z: it.z, ry: it.ry || 0 };
    const { kind: _k, ...sv } = saved[it.id] || {};
    const want = { ...base, ...sv };
    if (it.type !== 'wall') {
      // oda küçülmüşse içeri al
      const r = footprint(it, want.x, want.z, want.ry);
      if (r.x0 < -L / 2) want.x += -L / 2 - r.x0;
      if (r.x1 > L / 2) want.x -= r.x1 - L / 2;
      if (r.z0 < -W / 2) want.z += -W / 2 - r.z0;
      if (r.z1 > W / 2) want.z -= r.z1 - W / 2;
    }
    // küçük odada sığmazsa son çare: pencere önü serbest (kapı, pano önü yine boş kalır)
    const pos = it.fixed ? want : findSpot(it, want, placed, ctx) || findSpot(it, want, placed, { ...ctx, soft: true });
    out[it.id] = pos;
    if (pos) placed.push({ ...it, pos });
  }
  return out;
}

/** Sürüklerken: duvara yakınsa duvara yasla, 5 cm ızgaraya oturt */
export function snapFloor(it, x, z, ry, L, W, snap = 0.15) {
  x = Math.round(x / STEP) * STEP;
  z = Math.round(z / STEP) * STEP;
  const r = footprint(it, x, z, ry);
  if (r.x0 - -L / 2 < snap) x += -L / 2 - r.x0;
  else if (L / 2 - r.x1 < snap) x += L / 2 - r.x1;
  if (r.z0 - -W / 2 < snap) z += -W / 2 - r.z0;
  else if (W / 2 - r.z1 < snap) z += W / 2 - r.z1;
  return { x, z, ry };
}

// ---------------------------------------------------------------- kayıt (tarayıcıda)

const KEY = 'devre3b.roomLayout';

export function loadSaved(room) {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}')?.[room] || {};
  } catch {
    return {};
  }
}

export function storeSaved(room, map) {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
    if (map && Object.keys(map).length) all[room] = map;
    else delete all[room];
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* depolama yok */
  }
}
