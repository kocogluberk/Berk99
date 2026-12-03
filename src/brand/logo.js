// Pinova marka kaynağı: devre izli küp işareti ve uygulama ikonları (saf SVG dizgeleri; tarayıcı ve Node ortak).
// Küpün üstünde bir LED yanar; LED'in iki bacağı bakır iz olarak küpün yan yüzlerinden aşağı iner ve lehim pedinde biter.

export const BRAND = { name: 'Pinova', tagline: '3B devre atölyesi', taglineEn: '3D circuit workshop', bg: '#10122a', bg2: '#2b2f8f' };

/** Küp + izler + LED (viewBox 0 0 100 100 içinde). id: gradyan kimlikleri çakışmasın diye önek. small: 16–24 px için kalın/sade */
export function markShapes(id = 'pn', { small = false } = {}) {
  const sw = small ? 5 : 3.3;
  const pad = small ? 4.6 : 3.6;
  const trace = small
    ? 'M50 32 L34.5 41 V58 M50 32 L65.5 41 V58'
    : 'M50 32 L34.5 41 V55 L42.5 59.6 V69 M50 32 L65.5 41 V55 L57.5 59.6 V69 M26 46.6 V60 L30 62.3';
  const pads = small ? [[34.5, 60], [65.5, 60]] : [[42.5, 70.5], [57.5, 70.5], [30.5, 63.6], [26, 46]];
  return `<defs>
<linearGradient id="${id}-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a5a6ff"/><stop offset="1" stop-color="#7f80f5"/></linearGradient>
<linearGradient id="${id}-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6466f1"/><stop offset="1" stop-color="#4a4bd8"/></linearGradient>
<linearGradient id="${id}-r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4045c9"/><stop offset="1" stop-color="#2c2f9e"/></linearGradient>
<linearGradient id="${id}-cu" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fcd34d"/><stop offset="1" stop-color="#f59e0b"/></linearGradient>
<radialGradient id="${id}-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#6ee7b7" stop-opacity="0.95"/><stop offset="0.45" stop-color="#34d399" stop-opacity="0.45"/><stop offset="1" stop-color="#34d399" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}-led" cx="0.38" cy="0.32" r="0.7"><stop offset="0" stop-color="#ecfdf5"/><stop offset="0.35" stop-color="#6ee7b7"/><stop offset="1" stop-color="#059669"/></radialGradient>
</defs>
<g stroke-linejoin="round" stroke-linecap="round">
<path d="M50 14 L81 32 L50 50 L19 32 Z" fill="url(#${id}-top)"/>
<path d="M19 32 L50 50 V86 L19 68 Z" fill="url(#${id}-l)"/>
<path d="M50 50 L81 32 V68 L50 86 Z" fill="url(#${id}-r)"/>
<path d="M50 14 L81 32 V68 L50 86 L19 68 V32 Z M19 32 L50 50 L81 32 M50 50 V86" fill="none" stroke="#c7c8ff" stroke-opacity="0.55" stroke-width="${small ? 2 : 1.4}"/>
<path d="${trace}" fill="none" stroke="url(#${id}-cu)" stroke-width="${sw}"/>
${pads.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${pad}" fill="url(#${id}-cu)"/>${small ? '' : `<circle cx="${x}" cy="${y}" r="1.3" fill="#3b2a07" fill-opacity="0.75"/>`}`).join('')}
<circle cx="50" cy="29" r="${small ? 15 : 17}" fill="url(#${id}-glow)"/>
<ellipse cx="50" cy="33.2" rx="${small ? 7.4 : 6.6}" ry="${small ? 3.4 : 3}" fill="#065f46"/>
<path d="M${small ? 42.6 : 43.4} 33 V26.5 A${small ? 7.4 : 6.6} ${small ? 7.4 : 6.6} 0 0 1 ${small ? 57.4 : 56.6} 26.5 V33 Z" fill="url(#${id}-led)"/>
<ellipse cx="47.2" cy="24.6" rx="1.8" ry="2.6" fill="#fff" fill-opacity="0.85"/>
</g>`;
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
<text x="${cx}" y="${cy + m * 0.78}" text-anchor="middle" font-family="'Segoe UI', Roboto, Arial, sans-serif" font-weight="700" font-size="${m * 0.32}" letter-spacing="${-m * 0.006}" fill="#eef0ff">Pinova</text>
<text x="${cx}" y="${cy + m * 1.02}" text-anchor="middle" font-family="'Segoe UI', Roboto, Arial, sans-serif" font-weight="500" font-size="${m * 0.1}" letter-spacing="${m * 0.01}" fill="#9a9cf5">3B DEVRE ATÖLYESİ</text></svg>`;
}
