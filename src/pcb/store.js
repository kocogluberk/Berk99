// PCB tasarımının dosyada saklanan biçimi (circuit.pcb): yerleşim, yollar, via'lar ve kart boyutu.
// Ayak izleri ve ağ listesi saklanmaz; devreden her açılışta yeniden üretilir. Bu modül ağır bağımlılık içermez
// (circuit.js'ten içe aktarılır).

const LIMIT = { tracks: 4000, pts: 400, vias: 2000 };
const fin = (v, lo = -2000, hi = 2000) => Number.isFinite(v) && v >= lo && v <= hi;
const r4 = (v) => Math.round(v * 1e4) / 1e4;
const netName = (s) => String(s ?? '').replace(/[^\w+.-]/g, '').slice(0, 24);

/** Dosyadan gelen veriyi doğrular; bozuksa null */
export function cleanPcb(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const b = raw.board;
  if (!b || !fin(b.w, 5, 500) || !fin(b.h, 5, 500)) return null;
  const place = {};
  for (const [id, p] of Object.entries(raw.place || {}).slice(0, 2000)) {
    if (!/^[\w-]{1,64}$/.test(id) || !p || !fin(p.x) || !fin(p.y)) continue;
    place[id] = { x: r4(p.x), y: r4(p.y), rot: (((p.rot | 0) % 4) + 4) % 4, ...(p.locked ? { locked: true } : {}) };
  }
  const tracks = [];
  for (const t of (Array.isArray(raw.tracks) ? raw.tracks : []).slice(0, LIMIT.tracks)) {
    if (!t || !Array.isArray(t.pts) || !fin(t.w, 0.1, 5)) continue;
    const pts = t.pts.slice(0, LIMIT.pts).filter((q) => Array.isArray(q) && fin(q[0]) && fin(q[1])).map((q) => [r4(q[0]), r4(q[1])]);
    if (pts.length < 2) continue;
    tracks.push({ net: netName(t.net), layer: t.layer === 'B' ? 'B' : 'F', w: r4(t.w), pts, ...(t.locked ? { locked: true } : {}) });
  }
  const vias = [];
  for (const v of (Array.isArray(raw.vias) ? raw.vias : []).slice(0, LIMIT.vias)) {
    if (!v || !fin(v.x) || !fin(v.y)) continue;
    vias.push({ net: netName(v.net), x: r4(v.x), y: r4(v.y), size: fin(v.size, 0.3, 3) ? r4(v.size) : 0.8, drill: fin(v.drill, 0.2, 2) ? r4(v.drill) : 0.4, ...(v.locked ? { locked: true } : {}) });
  }
  return { board: { w: r4(b.w), h: r4(b.h) }, place, tracks, vias, sig: String(raw.sig ?? '').slice(0, 20000), color: ['green', 'blue', 'red', 'black', 'white', 'purple', 'yellow'].includes(raw.color) ? raw.color : 'green', ...(raw.exported ? { exported: true } : {}) };
}

/** Çalışan tasarımı saklanacak biçime çevirir */
export function pcbToJSON(design) {
  const place = {};
  for (const p of design.parts) place[p.id] = { x: p.x, y: p.y, rot: p.rot | 0, ...(p.locked ? { locked: true } : {}) };
  return cleanPcb({ board: design.board, place, tracks: design.tracks, vias: design.vias, sig: design.sig, color: design.color, exported: design.exported });
}
