// Mikro fare labirenti: 6 × 6 hücre, 40 cm hücre aralığı. Duvarlar tablodan üretilir.
// Hücre (c, r): c soldan sağa, r alttan yukarı; başlangıç (0, 0) sol altta, kuzeye (−z) bakar. Hedef: ortadaki 2 × 2.
const N = 6;
const CELL = 40;

// Kapalı kenarlar: "sütun satır yön" (N = hücrenin kuzey kenarı, E = doğu kenarı). Düzen, içinde döngüler
// bulunan ve keşif yolu (22 hücre) en kısa yoldan (10 hücre) belirgin biçimde uzun çıkan bir labirenttir.
const CLOSED = '00E 03E 11N 11E 12E 13E 14N 14E 20N 23N 25E 30N 31N 32E 33N 33E 34E 41E 42E 44N'.split(' ');

const key = (c, r, d) => `${c},${r},${d}`;
const SET = new Set(CLOSED.map((k) => key(+k[0], +k[1], k[2])));
const S = N * CELL;
const X = (c) => -S / 2 + c * CELL; // hücrenin sol kenarı
const Z = (r) => S / 2 - r * CELL; // hücrenin alt kenarı

/** (c, r) hücresinin d yönünde (0 K, 1 D, 2 G, 3 B) duvarı var mı? */
export function hasWall(c, r, d) {
  const [dc, dr] = [[0, 1], [1, 0], [0, -1], [-1, 0]][d];
  const [c2, r2] = [c + dc, r + dr];
  if (c2 < 0 || r2 < 0 || c2 >= N || r2 >= N) return true;
  return d === 0 ? SET.has(key(c, r, 'N')) : d === 1 ? SET.has(key(c, r, 'E')) : d === 2 ? SET.has(key(c, r2, 'N')) : SET.has(key(c2, r, 'E'));
}

const walls = [[-S / 2, -S / 2, S / 2, -S / 2], [S / 2, -S / 2, S / 2, S / 2], [S / 2, S / 2, -S / 2, S / 2], [-S / 2, S / 2, -S / 2, -S / 2]];
for (const k of SET) {
  const [c, r, d] = k.split(',');
  if (d === 'N') walls.push([X(+c), Z(+r + 1), X(+c + 1), Z(+r + 1)]);
  else walls.push([X(+c + 1), Z(+r), X(+c + 1), Z(+r + 1)]);
}

export const isGoal = (c, r) => (c === 2 || c === 3) && (r === 2 || r === 3);

/** Taşma algoritmasıyla (flood fill) hedefe en kısa hücre sayısı; ulaşılamıyorsa null. */
export function floodDist(wall = hasWall) {
  const d = Array.from({ length: N }, () => Array(N).fill(null));
  const q = [];
  for (const c of [2, 3]) for (const r of [2, 3]) (d[c][r] = 0), q.push([c, r]);
  while (q.length) {
    const [c, r] = q.shift();
    [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([dc, dr], k) => {
      if (wall(c, r, k) || d[c + dc][r + dr] != null) return;
      d[c + dc][r + dr] = d[c][r] + 1;
      q.push([c + dc, r + dr]);
    });
  }
  return d;
}

export const MAZE = {
  n: N, cell: CELL, size: S, walls,
  start: { x: X(0) + CELL / 2, z: Z(0) - CELL / 2, th: -Math.PI / 2 },
  goal: { x: 0, z: 0, r: 36 },
};
