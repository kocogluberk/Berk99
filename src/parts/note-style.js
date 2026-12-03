// Not kartı biçimi: kağıt/mürekkep renkleri, kart boyları ve metin sığdırma (Three.js'siz, test edilebilir)
// Kağıt ve mürekkep renkleri (özellik paneli ve şema da kullanır)
export const NOTE_PAPERS = [
  ['yellow', 'Sarı', '#fde68a'],
  ['orange', 'Turuncu', '#fdba74'],
  ['peach', 'Şeftali', '#fed7aa'],
  ['pink', 'Pembe', '#fbcfe8'],
  ['red', 'Kırmızı', '#fca5a5'],
  ['purple', 'Mor', '#c4b5fd'],
  ['lavender', 'Lavanta', '#e9d5ff'],
  ['blue', 'Mavi', '#bfdbfe'],
  ['teal', 'Turkuaz', '#99f6e4'],
  ['green', 'Yeşil', '#bbf7d0'],
  ['mint', 'Nane', '#d1fae5'],
  ['white', 'Beyaz', '#f8fafc'],
  ['gray', 'Gri', '#d1d5db'],
  ['black', 'Siyah (karatahta)', '#1f2a24'],
  ['kraft', 'Kraft (kahve kağıt)', '#c8a26b'],
];
export const NOTE_INKS = [
  ['auto', 'Otomatik', null],
  ['black', 'Siyah', '#111827'],
  ['charcoal', 'Koyu gri', '#374151'],
  ['white', 'Beyaz', '#f8fafc'],
  ['red', 'Kırmızı', '#dc2626'],
  ['blue', 'Mavi', '#1d4ed8'],
  ['green', 'Yeşil', '#15803d'],
  ['purple', 'Mor', '#7c3aed'],
  ['orange', 'Turuncu', '#ea580c'],
];
/** Kart boyları (dünya birimi) */
export const NOTE_SIZES = { small: [2, 1.15], medium: [2.8, 1.6], large: [3.6, 2.1], wide: [4.4, 1.6] };

export function paperColor(key) {
  return (NOTE_PAPERS.find((p) => p[0] === key) || NOTE_PAPERS[0])[2];
}

export function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** Mürekkep rengi; 'auto' ise kağıda göre koyu ya da açık */
export function inkColor(ink, paper) {
  const e = NOTE_INKS.find((i) => i[0] === ink);
  if (e && e[2]) return e[2];
  return luminance(paperColor(paper)) < 0.25 ? '#f8fafc' : '#1f2937';
}

/** Metni genişliğe göre satırlara böler; sığmayan uzun kelimeleri harf harf böler. measure(text) → genişlik */
export function wrapText(measure, text, maxW) {
  const lines = [];
  for (const para of String(text ?? '').split('\n')) {
    let line = '';
    for (let word of para.split(/\s+/).filter(Boolean)) {
      while (measure(word) > maxW && word.length > 1) {
        // kelimeyi sığan en uzun parçaya böl
        let k = word.length - 1;
        while (k > 1 && measure((line ? line + ' ' : '') + word.slice(0, k)) > maxW) k--;
        if (line && measure(line + ' ' + word.slice(0, k)) > maxW) {
          lines.push(line);
          line = '';
          continue;
        }
        lines.push((line ? line + ' ' : '') + word.slice(0, k));
        line = '';
        word = word.slice(k);
      }
      const t = line ? `${line} ${word}` : word;
      if (measure(t) > maxW && line) {
        lines.push(line);
        line = word;
      } else line = t;
    }
    lines.push(line);
  }
  return lines;
}

const FIXED = { small: 0.07, medium: 0.1, large: 0.14 };

/**
 * Yazı boyutunu ve satırları seçer. measureAt(px, text) → genişlik.
 * fontSize 'auto': bütün metin sığana kadar küçülür; sabit boyda sığmayan son satır '…' ile biter.
 */
export function fitLines(measureAt, text, W, H, fontSize = 'auto', pad = 0.06) {
  const maxW = W * (1 - 2 * pad);
  const maxH = H * (1 - 2 * pad);
  const lay = (px) => {
    const lines = wrapText((t) => measureAt(px, t), text, maxW);
    return { px, lines, lh: px * 1.18 };
  };
  let r;
  if (fontSize === 'auto') {
    let px = Math.round(H * 0.17);
    const min = Math.max(14, Math.round(H * 0.05));
    r = lay(px);
    while (r.lines.length * r.lh > maxH && px > min) {
      px = Math.max(min, Math.round(px * 0.9));
      r = lay(px);
    }
  } else r = lay(Math.round(H * (FIXED[fontSize] || FIXED.medium)));
  const fit = Math.max(1, Math.floor(maxH / r.lh));
  if (r.lines.length > fit) {
    r.lines = r.lines.slice(0, fit);
    let last = r.lines[fit - 1];
    while (last && measureAt(r.px, last + '…') > maxW) last = last.slice(0, -1);
    r.lines[fit - 1] = last + '…';
    r.cut = true;
  }
  return r;
}

export function noteKey(p) {
  return [p.text, p.color, p.ink, p.fontSize, p.bold, p.align].join('|');
}
