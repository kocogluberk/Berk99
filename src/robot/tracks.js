// Kullanıcı pistleri, yarış kayıtları (skor tablosu) ve hayalet tur. Saf JS; depolama dışarıdan verilir
// (tarayıcıda localStorage, testte bellek). Anahtarlar: devre3b.tracks, devre3b.leader, devre3b.ghosts.

const num = (v, d = 0, lo = -1e4, hi = 1e4) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
};
const pt = (p, W, H) => [num(p?.[0], 0, -W / 2, W / 2), num(p?.[1], 0, -H / 2, H / 2)];
const str = (s, n = 60) => String(s ?? '').replace(/[<>]/g, '').slice(0, n);
const color = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#9ed3ff');

export const TRACK_LIMITS = { maxSize: 600, minSize: 80, maxLines: 8, maxPts: 400, maxWalls: 300, maxZones: 30, maxRamps: 10, maxChecks: 20 };

/** Hex renk → [r,g,b] (renk sensörü için). */
export function hexRgb(hex) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [158, 211, 255];
}

/** Dikdörtgen engel → 4 duvar parçası. */
export function boxWalls(x, z, w, h) {
  const a = [x - w / 2, z - h / 2];
  const b = [x + w / 2, z - h / 2];
  const c = [x + w / 2, z + h / 2];
  const d = [x - w / 2, z + h / 2];
  return [
    [...a, ...b],
    [...b, ...c],
    [...c, ...d],
    [...d, ...a],
  ];
}

/**
 * Pist verisini doğrula ve temizle (içe aktarma güvenli olsun). Editör biçimi:
 * { name, kind: 'line'|'arena', size:{w,h}, lines:[{pts,closed,dash?}], walls:[[x1,z1,x2,z2]], boxes:[{x,z,w,h}],
 *   zones:[{x,z,w,h,color,mu?,label?}], ramps:[{x,z,w,d,h,dir}], start:{x,z,th}, goal:{x,z,r}|null, checks:[{x,z,r}] }
 */
export function sanitizeTrack(t, id) {
  const L = TRACK_LIMITS;
  const W = num(t?.size?.w, 300, L.minSize, L.maxSize);
  const H = num(t?.size?.h, 200, L.minSize, L.maxSize);
  const kind = t?.kind === 'arena' ? 'arena' : 'line';
  const lines = (Array.isArray(t?.lines) ? t.lines : [])
    .slice(0, L.maxLines)
    .map((l) => ({ pts: (Array.isArray(l?.pts) ? l.pts : []).slice(0, L.maxPts).map((p) => pt(p, W, H)), closed: !!l?.closed, ...(Array.isArray(l?.dash) ? { dash: [num(l.dash[0], 20, 2, 100), num(l.dash[1], 6, 2, 100)] } : {}) }))
    .filter((l) => l.pts.length >= 2);
  const walls = (Array.isArray(t?.walls) ? t.walls : []).slice(0, L.maxWalls).map((w) => [...pt([w?.[0], w?.[1]], W, H), ...pt([w?.[2], w?.[3]], W, H)]);
  const boxes = (Array.isArray(t?.boxes) ? t.boxes : []).slice(0, 60).map((b) => ({ x: num(b?.x, 0, -W / 2, W / 2), z: num(b?.z, 0, -H / 2, H / 2), w: num(b?.w, 20, 2, W), h: num(b?.h, 20, 2, H) }));
  const zones = (Array.isArray(t?.zones) ? t.zones : []).slice(0, L.maxZones).map((z) => {
    const out = { x: num(z?.x, 0, -W / 2, W / 2), z: num(z?.z, 0, -H / 2, H / 2), w: num(z?.w, 20, 2, W), h: num(z?.h, 20, 2, H), color: color(z?.color) };
    if (z?.mu != null) out.mu = num(z.mu, 0.9, 0.05, 1.5);
    if (z?.label) out.label = str(z.label, 20);
    return out;
  });
  const ramps = (Array.isArray(t?.ramps) ? t.ramps : []).slice(0, L.maxRamps).map((r) => ({ x: num(r?.x, 0, -W / 2, W / 2), z: num(r?.z, 0, -H / 2, H / 2), w: num(r?.w, 60, 10, W), d: num(r?.d, 40, 10, H), h: num(r?.h, 5, 0.5, 15), dir: num(r?.dir, 0, -Math.PI * 2, Math.PI * 2) }));
  const s = t?.start || {};
  const start = { x: num(s.x, 0, -W / 2, W / 2), z: num(s.z, 0, -H / 2, H / 2), th: num(s.th, 0, -Math.PI * 4, Math.PI * 4) };
  const goal = t?.goal ? { x: num(t.goal.x, 0, -W / 2, W / 2), z: num(t.goal.z, 0, -H / 2, H / 2), r: num(t.goal.r, 14, 4, 60) } : null;
  const checks = (Array.isArray(t?.checks) ? t.checks : []).slice(0, L.maxChecks).map((c) => ({ x: num(c?.x, 0, -W / 2, W / 2), z: num(c?.z, 0, -H / 2, H / 2), r: num(c?.r, 15, 4, 60) }));
  return { id: id || t?.id || newTrackId(), name: str(t?.name, 40) || 'Adsız pist', kind, size: { w: W, h: H }, lines, walls, boxes, zones, ramps, start, goal, checks, custom: true };
}

export function newTrackId() {
  return `u_${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

/** Editör verisinden robot dünyasının pist nesnesi (dış çerçeve + kutu duvarları + renkli bölgeler). */
export function toWorldTrack(t) {
  const s = sanitizeTrack(t, t.id);
  const { w, h } = s.size;
  const walls = [...boxWalls(0, 0, w, h), ...s.walls, ...s.boxes.flatMap((b) => boxWalls(b.x, b.z, b.w, b.h))];
  const zones = s.zones.map((z) => ({ ...z, rgb: z.mu == null ? hexRgb(z.color) : undefined, name: z.label }));
  const nC = s.checks.length;
  const goalText = s.goal ? `${nC ? `${nC} kontrol noktasından sırayla geçip ` : ''}hedefe ulaş` : s.lines.some((l) => l.closed) ? `${nC ? `${nC} kontrol noktasıyla ` : ''}bir tur at` : 'Serbest sürüş';
  return { ...s, walls, zones, editor: s, goalText, kind: s.kind };
}

// ---------------------------------------------------------------- depolama

const K_TRACKS = 'devre3b.tracks';
const K_LEADER = 'devre3b.leader';
const K_GHOST = 'devre3b.ghosts';

const read = (store, k, d) => {
  try {
    const v = JSON.parse(store?.getItem(k) || 'null');
    return v ?? d;
  } catch {
    return d;
  }
};
const write = (store, k, v) => {
  try {
    store?.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
};

export function loadTracks(store) {
  const list = read(store, K_TRACKS, []);
  return Array.isArray(list) ? list.slice(0, 50).map((t) => sanitizeTrack(t, t?.id)) : [];
}

export function saveTrack(store, t) {
  const clean = sanitizeTrack(t, t.id);
  const list = loadTracks(store).filter((x) => x.id !== clean.id);
  list.unshift(clean);
  write(store, K_TRACKS, list.slice(0, 50));
  return clean;
}

export function deleteTrack(store, id) {
  write(
    store,
    K_TRACKS,
    loadTracks(store).filter((x) => x.id !== id),
  );
  const lb = read(store, K_LEADER, {});
  delete lb[id];
  write(store, K_LEADER, lb);
  const gh = read(store, K_GHOST, {});
  delete gh[id];
  write(store, K_GHOST, gh);
}

/** JSON dışa aktarım (indirilebilir metin). */
export function exportTrack(t) {
  const { custom, ...rest } = sanitizeTrack(t, t.id);
  void custom;
  return JSON.stringify({ format: 'devre3b-track', version: 1, track: rest }, null, 1);
}

/** JSON içe aktarım: yeni kimlikle temiz pist ya da hata fırlatır. */
export function importTrack(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Dosya JSON değil');
  }
  const t = data?.format === 'devre3b-track' ? data.track : data;
  if (!t || typeof t !== 'object' || !t.size) throw new Error('Pist verisi bulunamadı');
  return sanitizeTrack(t, newTrackId());
}

// ---------------------------------------------------------------- skor tablosu

/** Bir koşu sonucunu kaydet; ilk 10'u (süreye göre artan) döndürür ve sıralamayı verir. */
export function addResult(store, trackId, r) {
  const lb = read(store, K_LEADER, {});
  const list = Array.isArray(lb[trackId]) ? lb[trackId] : [];
  const entry = { time: Math.round(num(r.time, 0, 0, 1e5) * 100) / 100, date: r.date || new Date().toISOString().slice(0, 10), robot: str(r.robot, 40), code: str(r.code, 60), energy: Math.round(num(r.energy, 0, 0, 1e6) * 10) / 10, collisions: num(r.collisions, 0, 0, 1e4) };
  list.push(entry);
  list.sort((a, b) => a.time - b.time || a.collisions - b.collisions);
  const top = list.slice(0, 10);
  lb[trackId] = top;
  write(store, K_LEADER, lb);
  const rank = top.indexOf(entry);
  return { top, rank: rank >= 0 ? rank + 1 : null };
}

export function leaderboard(store, trackId) {
  const lb = read(store, K_LEADER, {});
  return Array.isArray(lb[trackId]) ? lb[trackId] : [];
}

/** Koddan kısa özet: ilk yorum satırı ya da ilk kod satırı. */
export function codeSummary(code) {
  const lines = String(code || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const c = lines.find((l) => l.startsWith('//'));
  return (c ? c.replace(/^\/\/\s*/, '') : lines[0] || '').slice(0, 60);
}

// ---------------------------------------------------------------- hayalet tur

/** Koşu kaydedici: her 0,05 s'de bir [t, x, z, θ]. */
export class GhostRecorder {
  constructor() {
    this.samples = [];
    this.next = 0;
  }

  reset() {
    this.samples = [];
    this.next = 0;
  }

  push(t, R) {
    if (t + 1e-9 < this.next) return;
    this.next = t + 0.05;
    if (this.samples.length < 12000) this.samples.push([Math.round(t * 100) / 100, Math.round(R.x * 10) / 10, Math.round(R.z * 10) / 10, Math.round(R.th * 1000) / 1000]);
  }
}

/** Kayıttan t anındaki konum (doğrusal ara değer, açı en kısa yoldan). */
export function ghostAt(samples, t) {
  if (!samples?.length) return null;
  if (t <= samples[0][0]) return { x: samples[0][1], z: samples[0][2], th: samples[0][3] };
  const last = samples[samples.length - 1];
  if (t >= last[0]) return { x: last[1], z: last[2], th: last[3], ended: true };
  let lo = 0;
  let hi = samples.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (samples[m][0] <= t) lo = m;
    else hi = m;
  }
  const a = samples[lo];
  const b = samples[hi];
  const k = (t - a[0]) / (b[0] - a[0] || 1);
  let dth = b[3] - a[3];
  dth = Math.atan2(Math.sin(dth), Math.cos(dth));
  return { x: a[1] + (b[1] - a[1]) * k, z: a[2] + (b[2] - a[2]) * k, th: a[3] + dth * k };
}

/** Daha hızlıysa hayaleti sakla. Dönen: kaydedildi mi. */
export function saveGhost(store, trackId, time, samples) {
  const gh = read(store, K_GHOST, {});
  const old = gh[trackId];
  if (old && old.time <= time) return false;
  gh[trackId] = { time, samples: samples.slice(0, 12000) };
  // en fazla 12 pistin hayaleti (depolama sınırı)
  const ids = Object.keys(gh);
  if (ids.length > 12) delete gh[ids[0] === trackId ? ids[1] : ids[0]];
  return write(store, K_GHOST, gh);
}

export function loadGhost(store, trackId) {
  const g = read(store, K_GHOST, {})[trackId];
  return g && Array.isArray(g.samples) ? g : null;
}

/** Bellek içi depolama (testler ve depolama kapalıyken). */
export function memoryStore() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
