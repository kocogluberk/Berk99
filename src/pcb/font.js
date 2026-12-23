// İpek baskı için küçük çizgi (stroke) yazı tipi: her karakter 4×6'lık ızgarada çoklu çizgilerden oluşur.
// Gerber'e çizgi olarak yazılır; SVG ve 3B önizlemede de aynı çizgiler kullanılır.

const F = {
  A: '0,6 0,2 2,0 4,2 4,6;0,4 4,4',
  B: '0,6 0,0 3,0 4,1 4,2 3,3 0,3;3,3 4,4 4,5 3,6 0,6',
  C: '4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5',
  D: '0,0 0,6 3,6 4,5 4,1 3,0 0,0',
  E: '4,0 0,0 0,6 4,6;0,3 3,3',
  F: '4,0 0,0 0,6;0,3 3,3',
  G: '4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5 4,3 2,3',
  H: '0,0 0,6;4,0 4,6;0,3 4,3',
  I: '1,0 3,0;2,0 2,6;1,6 3,6',
  J: '4,0 4,5 3,6 1,6 0,5',
  K: '0,0 0,6;4,0 0,4;1,3 4,6',
  L: '0,0 0,6 4,6',
  M: '0,6 0,0 2,3 4,0 4,6',
  N: '0,6 0,0 4,6 4,0',
  O: '1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0',
  P: '0,6 0,0 3,0 4,1 4,2 3,3 0,3',
  Q: '1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0;2,4 4,6',
  R: '0,6 0,0 3,0 4,1 4,2 3,3 0,3;2,3 4,6',
  S: '4,1 3,0 1,0 0,1 0,2 1,3 3,3 4,4 4,5 3,6 1,6 0,5',
  T: '0,0 4,0;2,0 2,6',
  U: '0,0 0,5 1,6 3,6 4,5 4,0',
  V: '0,0 2,6 4,0',
  W: '0,0 1,6 2,3 3,6 4,0',
  X: '0,0 4,6;4,0 0,6',
  Y: '0,0 2,3 4,0;2,3 2,6',
  Z: '0,0 4,0 0,6 4,6',
  0: '1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0;0,5 4,1',
  1: '1,1 2,0 2,6;1,6 3,6',
  2: '0,1 1,0 3,0 4,1 4,2 0,6 4,6',
  3: '0,1 1,0 3,0 4,1 4,2 3,3 1,3;3,3 4,4 4,5 3,6 1,6 0,5',
  4: '3,6 3,0 0,4 4,4',
  5: '4,0 0,0 0,3 3,3 4,4 4,5 3,6 0,6',
  6: '3,0 1,0 0,1 0,5 1,6 3,6 4,5 4,4 3,3 0,3',
  7: '0,0 4,0 1,6',
  8: '1,0 3,0 4,1 4,2 3,3 1,3 0,2 0,1 1,0;1,3 0,4 0,5 1,6 3,6 4,5 4,4 3,3',
  9: '4,3 1,3 0,2 0,1 1,0 3,0 4,1 4,5 3,6 1,6',
  '+': '2,1 2,5;0,3 4,3',
  '-': '0,3 4,3',
  '.': '2,5.6 2,6',
  '/': '4,0 0,6',
  _: '0,6 4,6',
  '(': '3,0 2,1 2,5 3,6',
  ')': '1,0 2,1 2,5 1,6',
  ':': '2,1.6 2,2;2,4.6 2,5',
  '=': '0,2 4,2;0,4 4,4',
  '%': '0,6 4,0;0,0.5 0.5,0.5;3.5,5.5 4,5.5',
  ' ': '',
};

const TR = { Ç: 'C', Ğ: 'G', İ: 'I', Ö: 'O', Ş: 'S', Ü: 'U', Ω: 'O', µ: 'U', '·': '.', '−': '-' };

/**
 * Metni çizgi parçalarına çevirir.
 * @param {string} text
 * @param {number} x sol kenar (mm)
 * @param {number} y üst kenar (mm)
 * @param {number} h yazı yüksekliği (mm)
 * @returns {number[][][]} çoklu çizgiler: [[ [x,y], [x,y], … ], …]
 */
export function textStrokes(text, x, y, h = 1.2) {
  const s = h / 6;
  const out = [];
  let cx = x;
  for (const raw of String(text).toUpperCase()) {
    // alt/üst simge rakamlar (R₁, C²) düz rakam olarak basılır
    const ch = TR[raw] ?? raw.normalize('NFKC');
    const def = F[ch] ?? F['-'];
    if (def) {
      for (const poly of def.split(';')) {
        const pts = poly
          .trim()
          .split(/\s+/)
          .map((p) => p.split(',').map(Number))
          .map(([a, b]) => [cx + a * s, y + b * s]);
        if (pts.length >= 2) out.push(pts);
      }
    }
    cx += 5.5 * s;
  }
  return out;
}

/** Metnin genişliği (mm) */
export function textWidth(text, h = 1.2) {
  const n = [...String(text)].length;
  return n ? (n * 5.5 - 1.5) * (h / 6) : 0;
}
