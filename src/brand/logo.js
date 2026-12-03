// Arcyra marka kaynağı: mor kesme taş + altın şimşek işareti ve uygulama ikonları (saf SVG dizgeleri; tarayıcı ve Node ortak).
// 45° döndürülmüş, köşeleri yuvarlatılmış bir taş: dört eğimli yüz (sol üst açık lavanta, sağ alt koyu indigo) ve ortada
// düz bir tabla. Tablada altın renkli parlayan bir şimşek; şimşeğin ucundan ince bir altın tel alt köşedeki lehim pedine iner.
// Şimşeğin üst ucunda küçük bir kıvılcım.

export const BRAND = { name: 'Arcyra', tagline: '3B devre atölyesi', taglineEn: '3D circuit workshop', bg: '#10122a', bg2: '#2b2f8f' };

// Taşın dış hatları (köşeleri 5 birim yuvarlatılmış eşkenar dörtgen) ve iç tabla
const OUTER = 'M46.46 7.54 Q50 4 53.54 7.54 L92.46 46.46 Q96 50 92.46 53.54 L53.54 92.46 Q50 96 46.46 92.46 L7.54 53.54 Q4 50 7.54 46.46 Z';
const T = [50, 4], R = [96, 50], B = [50, 96], L = [4, 50];
const t = [50, 17], r = [83, 50], b = [50, 83], l = [17, 50];
const poly = (...p) => `M${p.map((q) => q.join(' ')).join(' L')} Z`;
const FACE_TL = poly(L, T, t, l);
const FACE_TR = poly(T, R, r, t);
const FACE_BR = poly(R, B, b, r);
const FACE_BL = poly(B, L, l, b);
const TABLE = poly(t, r, b, l);
// Şimşek (üst sol kenar → sağ çentik → alt uç → sol çentik)
const BOLT = 'M55.5 26.5 L66.5 26.5 L57.5 45 L68.5 45 L44 78 L49.5 57.5 L36.5 57.5 Z';
const WIRE = 'M44.6 76 L47.6 88.2';
const CRACK = 'M64.6 27.6 L67.4 24.4 L69.2 24.9 L72.4 20.6 M67.4 24.4 L66.6 21.6 M69.2 24.9 L72.2 25.6';

/** Taş + şimşek (viewBox 0 0 100 100 içinde). id: gradyan kimlikleri çakışmasın diye önek. small: 16–24 px için sade */
export function markShapes(id = 'pn', { small = false } = {}) {
  if (small) {
    return `<defs>
<linearGradient id="${id}-arcA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a48ff7"/><stop offset="1" stop-color="#4d43b8"/></linearGradient>
</defs>
<path d="${OUTER}" fill="url(#${id}-arcA)"/>
<path d="${TABLE}" fill="#6a5bd8"/>
<path d="${BOLT}" fill="#ffc533" stroke="#ffc533" stroke-width="2.5" stroke-linejoin="round"/>`;
  }
  return `<defs>
<linearGradient id="${id}-arcA" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stop-color="#8f7cf2"/><stop offset="0.55" stop-color="#6c5edc"/><stop offset="1" stop-color="#4c43bd"/></linearGradient>
<linearGradient id="${id}-tl" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#9a86f4"/><stop offset="1" stop-color="#c6b8ff"/></linearGradient>
<linearGradient id="${id}-tr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ab98fb"/><stop offset="1" stop-color="#7e6ae6"/></linearGradient>
<linearGradient id="${id}-br" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5c4fcc"/><stop offset="1" stop-color="#3a3398"/></linearGradient>
<linearGradient id="${id}-bl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7464dc"/><stop offset="1" stop-color="#4a40b2"/></linearGradient>
<radialGradient id="${id}-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffd25a" stop-opacity="0.55"/><stop offset="0.6" stop-color="#ffb000" stop-opacity="0.12"/><stop offset="1" stop-color="#ffb000" stop-opacity="0"/></radialGradient>
<linearGradient id="${id}-bolt" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset="0.5" stop-color="#ffc21f"/><stop offset="1" stop-color="#f2a100"/></linearGradient>
<radialGradient id="${id}-pad" cx="0.4" cy="0.35" r="0.65"><stop offset="0" stop-color="#ffe9a0"/><stop offset="0.6" stop-color="#f6b623"/><stop offset="1" stop-color="#b97a06"/></radialGradient>
<radialGradient id="${id}-spark" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffffff"/><stop offset="0.35" stop-color="#ffe9a6" stop-opacity="0.9"/><stop offset="1" stop-color="#ffb300" stop-opacity="0"/></radialGradient>
<linearGradient id="${id}-shine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.35"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
<clipPath id="${id}-clip"><path d="${OUTER}"/></clipPath>
<filter id="${id}-blur" x="-0.5" y="-0.5" width="2" height="2"><feGaussianBlur stdDeviation="1.6"/></filter>
</defs>
<g clip-path="url(#${id}-clip)">
<path d="${OUTER}" fill="url(#${id}-arcA)"/>
<path d="${FACE_TL}" fill="url(#${id}-tl)"/>
<path d="${FACE_TR}" fill="url(#${id}-tr)"/>
<path d="${FACE_BR}" fill="url(#${id}-br)"/>
<path d="${FACE_BL}" fill="url(#${id}-bl)"/>
<path d="${TABLE}" fill="url(#${id}-arcA)"/>
<path d="${TABLE}" fill="url(#${id}-shine)"/>
<path d="M${l.join(' ')} L${t.join(' ')} L${r.join(' ')}" fill="none" stroke="#e2d9ff" stroke-opacity="0.55" stroke-width="0.8" stroke-linejoin="round"/>
<path d="M${r.join(' ')} L${b.join(' ')} L${l.join(' ')}" fill="none" stroke="#2f2a80" stroke-opacity="0.45" stroke-width="0.8" stroke-linejoin="round"/>
<path d="M${L.join(' ')} L${T.join(' ')} L${R.join(' ')}" fill="none" stroke="#efeaff" stroke-opacity="0.5" stroke-width="1.6"/>
</g>
<path d="${OUTER}" fill="none" stroke="#b9a9ff" stroke-opacity="0.45" stroke-width="0.7"/>
<circle cx="52" cy="52" r="24" fill="url(#${id}-glow)"/>
<path d="${WIRE}" stroke="#f6b623" stroke-width="1.3" stroke-linecap="round"/>
<circle cx="47.9" cy="89.6" r="3.6" fill="url(#${id}-pad)" stroke="#a86d05" stroke-width="0.6"/>
<circle cx="47.9" cy="89.6" r="1.5" fill="none" stroke="#a86d05" stroke-opacity="0.6" stroke-width="0.4"/>
<path d="${BOLT}" fill="#ffb300" stroke="#ffb300" stroke-width="3" stroke-linejoin="round" opacity="0.55" filter="url(#${id}-blur)"/>
<path d="${BOLT}" fill="url(#${id}-bolt)" stroke="url(#${id}-bolt)" stroke-width="1.6" stroke-linejoin="round"/>
<path d="${CRACK}" fill="none" stroke="#ffd45a" stroke-width="0.55" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="64.8" cy="27.4" r="4" fill="url(#${id}-spark)"/>`;
}

/** Zeminsiz işaret (üst çubuk, favicon) */
export function logoMark({ id = 'pn', size = 26, small = false, cls = 'logo-mark' } = {}) {
  return `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="2 2 96 96" width="${size}" height="${size}" aria-hidden="true">${markShapes(id, { small })}</svg>`;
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
