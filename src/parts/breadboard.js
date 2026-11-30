// Breadboard: delikler terminaldir; 5'li şeritler ve güç rayları içten bağlıdır.

export const BB_PITCH = 0.5;
export const BB_TOP = 0.3; // delik ağızlarının yüksekliği
export const BB_ROWS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
const ROW_Z = { a: -3, b: -2.5, c: -2, d: -1.5, e: -1, f: 0.5, g: 1, h: 1.5, i: 2, j: 2.5 };
const RAILS = [
  { key: 'top-', name: 'üst −', z: -4.5, polarity: '-' },
  { key: 'top+', name: 'üst +', z: -4, polarity: '+' },
  { key: 'bot+', name: 'alt +', z: 3.5, polarity: '+' },
  { key: 'bot-', name: 'alt −', z: 4, polarity: '-' },
];

const cache = new Map();

/** Breadboard yerleşimi: terminaller, şerit grupları ve çizim bilgisi. */
export function breadboardLayout(size) {
  if (cache.has(size)) return cache.get(size);
  const cols = size === 'full' ? 63 : 30;
  const off = Math.floor(cols / 2);
  const terms = [];
  const groups = [];
  const colX = (c) => (c - off) * BB_PITCH;
  for (let c = 0; c < cols; c++) {
    const top = [];
    const bot = [];
    for (const r of BB_ROWS) {
      const idx = terms.length;
      terms.push({ x: colX(c), z: ROW_Z[r], name: `${r}${c + 1}`, row: r, col: c });
      (ROW_Z[r] < 0 ? top : bot).push(idx);
    }
    groups.push(top, bot);
  }
  for (const rail of RAILS) {
    const g = [];
    for (let c = 1; c < cols - 1; c++) {
      if ((c - 1) % 6 === 5) continue; // 5'li gruplar arasında boşluk
      g.push(terms.length);
      terms.push({ x: colX(c), z: rail.z, name: `${rail.name} ${c}`, rail: rail.key, polarity: rail.polarity });
    }
    groups.push(g);
  }
  const width = cols * BB_PITCH + 0.6;
  const layout = {
    cols,
    terms,
    groups,
    width,
    depth: 10.4,
    centerX: (colX(0) + colX(cols - 1)) / 2,
    centerZ: -0.25,
    rails: RAILS,
    rowZ: ROW_Z,
    colX,
  };
  cache.set(size, layout);
  return layout;
}

export const PARTS = [
  {
    type: 'breadboard',
    name: 'Breadboard',
    prefix: 'BB',
    category: 'Montaj',
    desc: 'Lehimsiz devre tahtası. Aynı sütundaki 5 delik (a–e, f–j) birbirine bağlıdır; kenardaki + / − rayları boydan boya bağlıdır. Parçaları deliklere sürükleyerek tak.',
    breadboard: true,
    topY: BB_TOP,
    termY: BB_TOP,
    terminals: (c) => breadboardLayout(c.props.size).terms,
    links: (c) => breadboardLayout(c.props.size).groups,
    defaults: () => ({ size: 'half' }),
    schema: [
      {
        key: 'size',
        label: 'Boyut',
        kind: 'select',
        options: [
          ['half', 'Yarım (400 delik)'],
          ['full', 'Tam (830 delik)'],
        ],
      },
    ],
  },
];
