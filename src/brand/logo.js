// Arcyra marka kaynağı: çift ark + kıvılcım işareti ve uygulama ikonları (saf SVG dizgeleri; tarayıcı ve Node ortak).
// Bir küreyi andıran iki hilal (ark) çapraz durur: sol üstteki koyu indigo, sağ alttaki açık lavanta.
// Aralarındaki beyaz mercekte altın renkli, X biçiminde dallanan bir kıvılcım (elektrik arkı) parlar; hilal uçlarında turkuaz parıltı.

export const BRAND = { name: 'Arcyra', tagline: '3B devre atölyesi', taglineEn: '3D circuit workshop', bg: '#10122a', bg2: '#2b2f8f' };

// Hilal: dış yay (r 46, merkez 50,50) 151°→318°; iç kenar iki yaydan oluşur ve kıvılcım ucunda (33,42) köşe yapar. Alt hilal bunun 180° döndürülmüşü.
const CRESCENT = 'M9.77 72.3 A46 46 0 0 1 84.18 19.22 A40.98 40.98 0 0 0 33 42 A61.19 61.19 0 0 0 9.77 72.3 Z';
const INNER = 'M84.18 19.22 A40.98 40.98 0 0 0 33 42 A61.19 61.19 0 0 0 9.77 72.3';
// Ana kıvılcım iki hilal ucunu merkezden geçerek birleştirir; ikinci köşegen ve ince dallar ondan ayrılır.
const SPARK = 'M33 42 L36.8 44.6 L40.2 45.6 L43.4 48.8 L49 50.2 L53.6 52.6 L56.4 55.6 L61.4 56 L67 58';
const SPARK2 = 'M49 50.4 L52.4 47.4 L54.4 43.8 L58.8 42.6 L61.4 38.8 L67 37.4 L73.6 33.4 M49 50.4 L45.6 53.4 L43.8 57.2 L39 58.4 L36 62 L28.4 64.6';
const TWIGS = 'M58.8 42.6 L60.4 37.6 L62.8 34.8 M67 37.4 L71.6 38.4 M39 58.4 L37.6 63.4 L38.6 67 M36 62 L31.2 61.6 M54.4 43.8 L55.2 39.4';

/** Çift ark + kıvılcım (viewBox 0 0 100 100 içinde). id: gradyan kimlikleri çakışmasın diye önek. small: 16–24 px için sade */
export function markShapes(id = 'pn', { small = false } = {}) {
  const lower = 'transform="rotate(180 50 50)"';
  if (small) {
    return `<defs>
<linearGradient id="${id}-arcA" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#3a3bc0"/><stop offset="1" stop-color="#7072f0"/></linearGradient>
<linearGradient id="${id}-arcB" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#8f80ec"/><stop offset="1" stop-color="#c9bfff"/></linearGradient>
</defs>
<circle cx="50" cy="50" r="45" fill="#fff8e6"/>
<path d="${CRESCENT}" fill="url(#${id}-arcA)"/>
<path d="${CRESCENT}" fill="url(#${id}-arcB)" ${lower}/>
<path d="M33 42 L49 50 L67 58 M73 34 L49 50 L28 64" fill="none" stroke="#f59e0b" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return `<defs>
<linearGradient id="${id}-arcA" x1="0.1" y1="0.9" x2="0.8" y2="0.05"><stop offset="0" stop-color="#2a2b8f"/><stop offset="0.45" stop-color="#4f50d8"/><stop offset="1" stop-color="#8586f6"/></linearGradient>
<linearGradient id="${id}-arcB" x1="0.2" y1="0.95" x2="0.9" y2="0.1"><stop offset="0" stop-color="#9c8be8"/><stop offset="0.55" stop-color="#a99cf5"/><stop offset="1" stop-color="#d6ccff"/></linearGradient>
<radialGradient id="${id}-lens" cx="0.49" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff1c8"/><stop offset="0.35" stop-color="#fffaf0"/><stop offset="0.85" stop-color="#ffffff"/><stop offset="1" stop-color="#ebe8ff"/></radialGradient>
<radialGradient id="${id}-warm" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffc94a" stop-opacity="0.55"/><stop offset="1" stop-color="#ffc94a" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}-tip" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ecfffb"/><stop offset="0.3" stop-color="#5eead4" stop-opacity="0.9"/><stop offset="1" stop-color="#2dd4bf" stop-opacity="0"/></radialGradient>
<linearGradient id="${id}-spark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe066"/><stop offset="1" stop-color="#f5a30b"/></linearGradient>
<linearGradient id="${id}-shine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.5"/><stop offset="0.6" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
<clipPath id="${id}-clip"><path d="${CRESCENT}"/></clipPath>
<filter id="${id}-blur" x="-0.5" y="-0.5" width="2" height="2"><feGaussianBlur stdDeviation="1.3"/></filter>
</defs>
<circle cx="50" cy="50" r="46" fill="url(#${id}-lens)"/>
<circle cx="49" cy="50" r="22" fill="url(#${id}-warm)"/>
<g>
<path d="${CRESCENT}" fill="url(#${id}-arcA)"/>
<g clip-path="url(#${id}-clip)"><path d="${INNER}" fill="none" stroke="#8f90ff" stroke-width="4.5"/><path d="${INNER}" fill="none" stroke="#c9caff" stroke-width="1.4"/>
<path d="M11 60 A44 44 0 0 1 72 10" fill="none" stroke="url(#${id}-shine)" stroke-width="5" stroke-linecap="round"/></g>
</g>
<g ${lower}>
<path d="${CRESCENT}" fill="url(#${id}-arcB)"/>
<g clip-path="url(#${id}-clip)"><path d="${INNER}" fill="none" stroke="#7d6fdc" stroke-width="4.5"/><path d="${INNER}" fill="none" stroke="#efeaff" stroke-width="1.4"/></g>
</g>
<circle cx="50" cy="50" r="46.4" fill="none" stroke="#c7c8ff" stroke-opacity="0.5" stroke-width="0.8"/>
<g fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="${SPARK} ${SPARK2}" stroke="#ffb300" stroke-width="4" stroke-opacity="0.7" filter="url(#${id}-blur)"/>
<path d="${SPARK}" stroke="url(#${id}-spark)" stroke-width="2.4"/>
<path d="${SPARK2}" stroke="url(#${id}-spark)" stroke-width="1.5"/>
<path d="${TWIGS}" stroke="#f7b733" stroke-width="0.6"/>
<path d="${SPARK}" stroke="#fffbe6" stroke-width="0.7"/><path d="${SPARK2}" stroke="#fff4c2" stroke-width="0.45"/>
</g>
<circle cx="33" cy="42" r="5" fill="url(#${id}-tip)"/>
<circle cx="67" cy="58" r="5" fill="url(#${id}-tip)"/>`;
}

/** Zeminsiz işaret (üst çubuk, favicon) */
export function logoMark({ id = 'pn', size = 26, small = false, cls = 'logo-mark' } = {}) {
  return `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="8 8 84 84" width="${size}" height="${size}" aria-hidden="true">${markShapes(id, { small })}</svg>`;
}

function bgGradient(id) {
  return `<linearGradient id="${id}-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1c1f55"/><stop offset="0.55" stop-color="${BRAND.bg}"/><stop offset="1" stop-color="#090a1c"/></linearGradient>
<radialGradient id="${id}-halo" cx="0.5" cy="0.4" r="0.6"><stop offset="0" stop-color="#5b5cf0" stop-opacity="0.45"/><stop offset="1" stop-color="#5b5cf0" stop-opacity="0"/></radialGradient>`;
}

/** Tam uygulama ikonu (yuvarlatılmış kare ya da daire), viewBox 0 0 100 100 */
export function appIcon({ id = 'ai', round = false, size = 1024 } = {}) {
  const shape = round ? '<circle cx="50" cy="50" r="50"' : '<rect width="100" height="100" rx="22"';
  const k = round ? 0.7 : 0.78;
  const t = (100 - 100 * k) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}"><defs>${bgGradient(id)}</defs>${shape} fill="url(#${id}-bg)"/>${shape} fill="url(#${id}-halo)"/><g transform="translate(${t} ${t + 1}) scale(${k})">${markShapes(id)}</g></svg>`;
}

/** Android uyarlanır ikon ön katmanı (108 birim tuval, işaret 66'lık güvenli alanda) */
export function iconForeground({ id = 'fg', size = 432 } = {}) {
  const k = 0.62;
  const t = (100 - 100 * k) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}"><g transform="translate(${t} ${t + 1}) scale(${k})">${markShapes(id)}</g></svg>`;
}

/** Android uyarlanır ikon arka katmanı */
export function iconBackground({ id = 'bg', size = 432 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}"><defs>${bgGradient(id)}</defs><rect width="100" height="100" fill="url(#${id}-bg)"/><rect width="100" height="100" fill="url(#${id}-halo)"/></svg>`;
}

/** Açılış ekranı: ortada işaret + isim + alt başlık */
export function splash({ w = 2732, h = 2732, id = 'sp' } = {}) {
  const m = Math.min(w, h) * 0.26;
  const cx = w / 2;
  const cy = h / 2 - m * 0.25;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs>${bgGradient(id)}</defs><radialGradient id="${id}-soft" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#5b5cf0" stop-opacity="0.4"/><stop offset="1" stop-color="#5b5cf0" stop-opacity="0"/></radialGradient><rect width="${w}" height="${h}" fill="${BRAND.bg}"/><circle cx="${cx}" cy="${cy}" r="${m * 1.4}" fill="url(#${id}-soft)"/>
<g transform="translate(${cx - m / 2} ${cy - m / 2}) scale(${m / 100})">${markShapes(id)}</g>
<text x="${cx}" y="${cy + m * 0.78}" text-anchor="middle" font-family="'Segoe UI', Roboto, Arial, sans-serif" font-weight="700" font-size="${m * 0.32}" letter-spacing="${-m * 0.006}" fill="#ece9ff">Arcyra</text>
<text x="${cx}" y="${cy + m * 1.02}" text-anchor="middle" font-family="'Segoe UI', Roboto, Arial, sans-serif" font-weight="500" font-size="${m * 0.1}" letter-spacing="${m * 0.01}" fill="#9a9cf5">3B DEVRE ATÖLYESİ</text></svg>`;
}
