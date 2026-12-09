import { edgeFor, longestEdge, mainEdge, rectInside, rectShape } from './room-shape.js';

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
 * Odanın kapı, anahtar, pencere, tablo, klima ve fırın yerleri. Oda dikdörtgen değilse (L, T, U… plan)
 * kapı en öndeki ön duvarın soluna, pencere en arkadaki arka duvarın ortasına, tablo kapının yanındaki
 * duvara, klima en uzun sağ duvara gelir. Dikdörtgende eski ölçülerle aynıdır.
 */
export function roomGeo(room, L, W, H, shape = null) {
  const sh = shape && !shape.rect ? shape : rectShape(L, W);
  const n = sh.edges.length;
  const dE = mainEdge(sh, 'S');
  const dw = dE.len >= 1.4 ? 0.9 : Math.max(0.6, dE.len - 0.3);
  const dx0 = dE.len >= 1.4 ? dE.a0 + 0.2 : (dE.a0 + dE.a1) / 2 - dw / 2;
  const door = { edge: dE.i, face: 'S', c: dE.c, x0: dx0, x1: dx0 + dw, h: 2.05 };
  let swA = door.x1 + 0.18;
  if (swA > dE.a1 - 0.1) swA = door.x0 - 0.18;
  const sw = { edge: dE.i, face: 'S', c: dE.c, along: swA };
  const wE = mainEdge(sh, 'N');
  const mid = (wE.a0 + wE.a1) / 2;
  const w0 = windowFor(room, wE.len, H);
  const win = { edge: wE.i, face: 'N', c: wE.c, x0: w0.x0 + mid, x1: w0.x1 + mid, y0: w0.y0, y1: w0.y1, mid, len: wE.len };
  // tablo / antreden gelen hat: kapının yanındaki duvarda (çevre sırasında kapı duvarından sonraki)
  const pE = sh.edges[(dE.i + 1) % n];
  const pd = Math.min(0.5, pE.len / 2);
  const ns = pE.face === 'N' || pE.face === 'S';
  const panel = { edge: pE.i, face: pE.face, c: pE.c, s: pE.s0 + pd, along: (ns ? pE.a[0] + pE.d[0] * pd : pE.a[1] + pE.d[1] * pd), dir: ns ? pE.d[0] : pE.d[1] };
  const aE = longestEdge(sh, 'E');
  const ac = { edge: aE.i, face: 'E', c: aE.c, along: (aE.a0 + aE.a1) / 2 };
  const oven = { edge: wE.i, face: 'N', c: wE.c, a0: wE.a1 - 0.92, a1: wE.a1 - 0.28 };
  return { sh, door, sw, win, panel, ac, oven, kit: room === 'kitchen' ? shiftRun(kitchenRun(wE.len), mid) : null };
}

const shiftRun = (k, d) => ({ ...k, x0: k.x0 + d, x1: k.x1 + d, sinkX: k.sinkX + d, stoveX: k.stoveX + d });

/** Duvarın önündeki zemin şeridi (depth: odaya doğru, back: duvarın arkasına) */
function frontRect(face, c, a0, a1, depth, back = 1) {
  if (face === 'N') return { x0: a0, x1: a1, z0: c - back, z1: c + depth };
  if (face === 'S') return { x0: a0, x1: a1, z0: c - depth, z1: c + back };
  if (face === 'W') return { x0: c - back, x1: c + depth, z0: a0, z1: a1 };
  return { x0: c - depth, x1: c + back, z0: a0, z1: a1 };
}

/**
 * Önü boş kalması gereken alanlar.
 * floor: zemindeki yasak dikdörtgenler { x0, x1, z0, z1, maxH } — maxH'den yüksek eşya giremez (0: hiçbiri)
 * wall: duvardaki yasak alanlar { face, c, a0, a1, y0, y1 } — duvar eşyası (tablo, saat) üstüne binmez
 */
export function clearances(room, L, W, H, { window: win = true, door = true, shape = null } = {}) {
  const g = roomGeo(room, L, W, H, shape);
  const floor = [];
  const wall = [];
  if (door) {
    const d = g.door;
    // kapının açılma alanı ve geçiş
    floor.push({ id: 'door', ...frontRect('S', d.c, d.x0 - 0.05, d.x1 + 0.05, 1.0), maxH: 0 });
    wall.push({ id: 'door', face: 'S', c: d.c, a0: d.x0 - 0.1, a1: d.x1 + 0.1, y0: 0, y1: d.h + 0.15 });
    // anahtar (kapının yanında, 1,05 m)
    const a = g.sw.along;
    floor.push({ id: 'switch', ...frontRect('S', d.c, a - 0.2, a + 0.2, 0.45), maxH: 0.95 });
    wall.push({ id: 'switch', face: 'S', c: d.c, a0: a - 0.12, a1: a + 0.12, y0: 0.9, y1: 1.25 });
  }
  if (win) {
    const w = g.win;
    // pencere önüne yalnız denizlik altında kalan alçak eşya
    floor.push({ id: 'window', ...frontRect('N', w.c, w.x0 - 0.05, w.x1 + 0.05, 0.6), maxH: w.y0 - 0.02, soft: true });
    wall.push({ id: 'window', face: 'N', c: w.c, a0: w.x0 - 0.12, a1: w.x1 + 0.12, y0: w.y0 - 0.05, y1: w.y1 + 0.15 });
  }
  // sigorta kutusu (daire tablosu) yalnız antrede ve tek mekânlı işyerinde; önü erişilebilir kalır
  if (hasPanel(room)) {
    const p = g.panel;
    floor.push({ id: 'panel', ...frontRect(p.face, p.c, p.along - 0.3, p.along + 0.3, 0.7), maxH: 0 });
    wall.push({ id: 'panel', face: p.face, c: p.c, a0: p.along - 0.3, a1: p.along + 0.3, y0: 1.35, y1: 2.05 });
    if (room === 'shop') {
      const zb = p.along + p.dir * 0.55;
      floor.push({ id: 'weak', ...frontRect(p.face, p.c, zb - 0.22, zb + 0.22, 0.5), maxH: 1.2 });
      wall.push({ id: 'weak', face: p.face, c: p.c, a0: zb - 0.22, a1: zb + 0.22, y0: 1.45, y1: 1.95 });
    }
  }
  if (room === 'kitchen') {
    // fırın kolonu (tesisat çiziminde)
    const o = g.oven;
    floor.push({ id: 'oven', ...frontRect('N', o.c, o.a0, o.a1, 0.62), maxH: 0 });
    wall.push({ id: 'oven', face: 'N', c: o.c, a0: o.a0, a1: o.a1, y0: 0, y1: 2.2 });
  } else if (!['bath', 'corridor', 'workshop', 'store'].includes(room)) {
    // klima iç ünitesi (sağ duvar üstü)
    wall.push({ id: 'ac', face: 'E', c: g.ac.c, a0: g.ac.along - 0.55, a1: g.ac.along + 0.55, y0: H - 0.75, y1: H });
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

/** Duvar boyunca koordinatı (N/S: x, W/E: z) ve c'deki duvara uzaklık */
function wallCoord(face, r, c) {
  if (face === 'N') return { a0: r.x0, a1: r.x1, dist: r.z0 - c };
  if (face === 'S') return { a0: r.x0, a1: r.x1, dist: c - r.z1 };
  if (face === 'W') return { a0: r.z0, a1: r.z1, dist: r.x0 - c };
  return { a0: r.z0, a1: r.z1, dist: c - r.x1 };
}

/** Bağlamın plan çokgeni (verilmemişse L × W dikdörtgen) */
const shapeOf = (ctx) => (ctx.shape && !ctx.shape.rect ? ctx.shape : (ctx._rect ||= rectShape(ctx.L, ctx.W)));
/** Duvar eşyasının takılı olduğu duvar kenarı */
const edgeOfWallItem = (sh, it, pos) => edgeFor(sh, pos.face, pos.along - it.w / 2 + 0.05 - 1e-6, pos.along + it.w / 2 - 0.05 + 1e-6) || edgeFor(sh, pos.face, pos.along);
const sameWall = (z, e) => z.c == null || Math.abs(z.c - e.c) < 1e-6;

export const wallLength = (face, L, W) => (face === 'N' || face === 'S' ? L : W);

/**
 * Bir eşyanın verilen konumda geçerli olup olmadığı ve neden.
 * placed: zaten yerleşmiş eşyalar (kendisi hariç)
 */
export function check(it, pos, placed, ctx) {
  const { zones } = ctx;
  const sh = shapeOf(ctx);
  if (it.type === 'wall') {
    const s = wallSpan(it, pos.along);
    const e = edgeFor(sh, pos.face, s.a0 - 0.05, s.a1 + 0.05);
    if (!e) return 'bounds';
    for (const z of zones.wall) if (z.face === pos.face && sameWall(z, e) && overlap1(s.a0, s.a1, z.a0, z.a1) && overlap1(s.y0, s.y1, z.y0, z.y1)) return z.id;
    for (const o of placed) {
      if (o.type === 'wall') {
        if (o.pos.face === pos.face) {
          const oe = edgeOfWallItem(sh, o, o.pos);
          const t = wallSpan(o, o.pos.along);
          if ((!oe || Math.abs(oe.c - e.c) < 1e-6) && overlap1(s.a0, s.a1, t.a0, t.a1, 0.06) && overlap1(s.y0, s.y1, t.y0, t.y1, 0.06)) return o.id;
        }
      } else if (o.type === 'floor') {
        // duvara dayalı yüksek eşya tablonun / saatin önünü kapatır
        const c = wallCoord(pos.face, footprint(o, o.pos.x, o.pos.z, o.pos.ry), e.c);
        if (c.dist > -0.05 && c.dist < 0.5 && overlap1(s.a0, s.a1, c.a0, c.a1) && o.box.h > (it.blockH ?? s.y0 - 0.05)) return o.id;
      }
    }
    return null;
  }
  const r = footprint(it, pos.x, pos.z, pos.ry);
  if (!rectInside(sh, r, 1e-6)) return 'bounds';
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
      const oe = edgeOfWallItem(sh, o, o.pos);
      if (!oe) continue;
      const c = wallCoord(o.pos.face, r, oe.c);
      const t = wallSpan(o, o.pos.along);
      if (c.dist > -0.05 && c.dist < 0.5 && overlap1(c.a0, c.a1, t.a0, t.a1) && it.box.h > (o.blockH ?? t.y0 - 0.05)) return o.id;
    }
  }
  return null;
}

/** Zemin eşyasının dayandığı duvar (varsa); shape verilirse çokgenin duvarları */
export function hugWall(r, L, W, tol = 0.06, shape = null) {
  if (!shape || shape.rect) {
    if (r.z0 <= -W / 2 + tol) return 'N';
    if (r.z1 >= W / 2 - tol) return 'S';
    if (r.x0 <= -L / 2 + tol) return 'W';
    if (r.x1 >= L / 2 - tol) return 'E';
    return null;
  }
  for (const f of ['N', 'S', 'W', 'E'])
    for (const e of shape.edges) {
      if (e.face !== f) continue;
      const c = wallCoord(f, r, e.c);
      if (Math.abs(c.dist) <= tol && overlap1(c.a0, c.a1, e.a0, e.a1)) return f;
    }
  return null;
}

/** Duvara dayalı eşyanın o duvara bakacak dönüşü (eşyanın arkası −z yönündeyse) */
export const FACE_RY = { N: 0, E: -Math.PI / 2, S: Math.PI, W: Math.PI / 2 };

/** Geçerli en yakın konumu bul: önce aynı duvar boyunca, sonra zeminde halka halka, sonra diğer duvarlar */
export function findSpot(it, want, placed, ctx) {
  if (!check(it, want, placed, ctx)) return want;
  const { L, W } = ctx;
  const sh = shapeOf(ctx);
  const edgesOf = (face) => sh.edges.filter((e) => e.face === face);
  if (it.type === 'wall') {
    const faces = [want.face, ...['N', 'E', 'S', 'W'].filter((f) => f !== want.face)];
    for (const face of faces)
      for (const e of edgesOf(face)) {
        const mid = (e.a0 + e.a1) / 2;
        const own = face === want.face && want.along >= e.a0 - 1e-6 && want.along <= e.a1 + 1e-6;
        const start = own ? want.along : mid;
        for (let k = own ? 1 : 0; k <= Math.ceil(e.len / STEP); k++) {
          for (const sgn of k ? [1, -1] : [1]) {
            const along = start + sgn * k * STEP;
            if (Math.abs(along - mid) > e.len / 2) continue;
            const p = { ...want, face, along };
            if (!check(it, p, placed, ctx)) return p;
          }
        }
      }
    return null;
  }
  const r0 = footprint(it, want.x, want.z, want.ry);
  const hug = it.type === 'floor' ? hugWall(r0, L, W, 0.06, sh) : null;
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
    for (const face of ['E', 'W', 'N', 'S'].filter((f) => f !== hug))
      for (const e of edgesOf(face)) {
        const ry = FACE_RY[face] + (want.ry - FACE_RY[hug]);
        const probe = footprint(it, 0, 0, ry);
        const mid = (e.a0 + e.a1) / 2;
        for (let k = 0; k <= Math.ceil(e.len / STEP); k++)
          for (const sgn of [1, -1]) {
            const a = mid + sgn * k * STEP;
            const p = { ...want, ry };
            if (face === 'N') Object.assign(p, { x: a, z: e.c - probe.z0 });
            if (face === 'S') Object.assign(p, { x: a, z: e.c - probe.z1 });
            if (face === 'W') Object.assign(p, { x: e.c - probe.x0, z: a });
            if (face === 'E') Object.assign(p, { x: e.c - probe.x1, z: a });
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
export function resolveLayout(items, { L, W, H, room, saved = {}, shape = null, zones = clearances(room, L, W, H, { shape }) }) {
  const ctx = { L, W, zones, shape };
  const poly = shape && !shape.rect;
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
    const { kind: _k, color: _c, scale: _s, ...sv } = saved[it.id] || {};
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
    // çokgen planda sabit eşya da (mutfak tezgâhı) planın dışına taşıyorsa yer arar
    const pos = it.fixed && !(poly && check(it, want, placed, ctx)) ? want : findSpot(it, want, placed, ctx) || findSpot(it, want, placed, { ...ctx, soft: true });
    out[it.id] = pos;
    if (pos) placed.push({ ...it, pos });
  }
  return out;
}

/** Sürüklerken: duvara yakınsa duvara yasla, 5 cm ızgaraya oturt */
export function snapFloor(it, x, z, ry, L, W, snap = 0.15, shape = null) {
  x = Math.round(x / STEP) * STEP;
  z = Math.round(z / STEP) * STEP;
  const r = footprint(it, x, z, ry);
  if (!shape || shape.rect) {
    if (r.x0 - -L / 2 < snap) x += -L / 2 - r.x0;
    else if (L / 2 - r.x1 < snap) x += L / 2 - r.x1;
    if (r.z0 - -W / 2 < snap) z += -W / 2 - r.z0;
    else if (W / 2 - r.z1 < snap) z += W / 2 - r.z1;
    return { x, z, ry };
  }
  // çokgen: eşyanın değdiği / yakın olduğu en yakın duvara yasla
  let dx = null;
  let dz = null;
  for (const e of shape.edges) {
    const c = wallCoord(e.face, r, e.c);
    if (!overlap1(c.a0, c.a1, e.a0, e.a1) || Math.abs(c.dist) >= snap) continue;
    const d = e.face === 'N' ? e.c - r.z0 : e.face === 'S' ? e.c - r.z1 : e.face === 'W' ? e.c - r.x0 : e.c - r.x1;
    if (e.face === 'N' || e.face === 'S') {
      if (dz == null || Math.abs(d) < Math.abs(dz)) dz = d;
    } else if (dx == null || Math.abs(d) < Math.abs(dx)) dx = d;
  }
  return { x: x + (dx || 0), z: z + (dz || 0), ry };
}

/** Eşyayı planın içine al (sınır kutusuna göre) */
export function clampIn(it, p, L, W) {
  const r = footprint(it, p.x, p.z, p.ry);
  if (r.x0 < -L / 2) p.x += -L / 2 - r.x0;
  if (r.x1 > L / 2) p.x -= r.x1 - L / 2;
  if (r.z0 < -W / 2) p.z += -W / 2 - r.z0;
  if (r.z1 > W / 2) p.z -= r.z1 - W / 2;
  return p;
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

// ---------------------------------------------------------------- zemin / duvar seçimi (oda türüne göre)

const FKEY = 'devre3b.roomFinish';

export function loadFinish(room) {
  try {
    return JSON.parse(localStorage.getItem(FKEY) || '{}')?.[room] || null;
  } catch {
    return null;
  }
}

export function storeFinish(room, v) {
  try {
    const all = JSON.parse(localStorage.getItem(FKEY) || '{}') || {};
    if (v && (v.floor || v.wall)) all[room] = v;
    else delete all[room];
    localStorage.setItem(FKEY, JSON.stringify(all));
  } catch {
    /* depolama yok */
  }
}
