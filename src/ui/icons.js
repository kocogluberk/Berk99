import { logoMark } from '../brand/logo.js';

// Arayüz ikonları: 16 px, 1,5 px çizgi kalınlığında, currentColor ile renklenen SVG'ler.
const svg = (d, extra = '') =>
  `<svg class="ico" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;

export const ICON = {
  logo: logoMark({ id: 'brand', size: 30, cls: 'ico logo-ico' }),
  iron: svg('<path d="M2 14l3.25-3.25"/><path d="M4.5 9.75 9.75 4.5l1.75 1.75-5.25 5.25z"/><path d="M10.6 5.4 13.75 2.25"/><path d="M12.5 9.5c.9.9.9 2.1 0 3M14 8.75c1.5 1.5 1.5 3.5 0 5" opacity=".6"/>'),
  spark: svg('<path d="M8 1.75 9.4 6.6 14.25 8 9.4 9.4 8 14.25 6.6 9.4 1.75 8 6.6 6.6z"/><path d="M13 1.75v2.5M11.75 3h2.5" opacity=".7"/>'),
  cloud: svg('<path d="M4.5 12.75h7.25a2.75 2.75 0 0 0 .35-5.48A3.75 3.75 0 0 0 4.9 6.1 3.35 3.35 0 0 0 4.5 12.75z"/>'),
  folder: svg('<path d="M1.75 3.25h4.5L7.75 5h6.5v8.25H1.75z"/>'),
  chev: svg('<path d="M4.5 6.25 8 9.75l3.5-3.5"/>'),
  gear: svg('<circle cx="8" cy="8" r="2.25"/><path d="M8 1.5v1.75M8 12.75v1.75M14.5 8h-1.75M3.25 8H1.5M12.6 3.4l-1.25 1.25M4.65 11.35 3.4 12.6M12.6 12.6l-1.25-1.25M4.65 4.65 3.4 3.4"/>'),
  help: svg('<circle cx="8" cy="8" r="6.25"/><path d="M6.25 6.25a1.85 1.85 0 1 1 2.6 1.7c-.55.25-.85.6-.85 1.2v.35M8 11.6v.15"/>'),
  home: svg('<path d="M2 7.25 8 2.25l6 5"/><path d="M3.75 6v7.75h8.5V6"/>'),
  center: svg('<circle cx="8" cy="8" r="2"/><path d="M8 1.25v2.5M8 12.25v2.5M1.25 8h2.5M12.25 8h2.5"/>'),
  plus: svg('<path d="M8 3v10M3 8h10"/>'),
  minus: svg('<path d="M3 8h10"/>'),
  full: svg('<path d="M2 5.5V2h3.5M10.5 2H14v3.5M14 10.5V14h-3.5M5.5 14H2v-3.5"/>'),
  rotate: svg('<path d="M13.25 7.5A5.25 5.25 0 1 1 11.6 3.75"/><path d="M11.75 1.25v2.75H9"/>'),
  note: svg('<path d="M3.5 3h9M8 3v10.5M5.75 13.5h4.5"/>'),
  trash: svg('<path d="M2.5 4h11M6.25 4V2.5h3.5V4M4 4l.75 9.75h6.5L12 4M6.75 6.75v4.5M9.25 6.75v4.5"/>'),
  cube: svg('<path d="M8 1.5 13.75 4.75v6.5L8 14.5l-5.75-3.25v-6.5z"/><path d="M2.25 4.75 8 8l5.75-3.25M8 8v6.5"/>'),
  code: svg('<path d="M3.75 1.75h6l2.5 2.5v10h-8.5z"/><path d="M9.5 1.75v2.75h2.75M6 8.25 4.75 9.5 6 10.75M10 8.25l1.25 1.25L10 10.75"/>'),
  pulse: svg('<path d="M1 8.5h3l1.5-4 2.5 8 2-6 1.25 2H15"/>'),
  more: svg('<circle cx="3.5" cy="8" r=".6" fill="currentColor"/><circle cx="8" cy="8" r=".6" fill="currentColor"/><circle cx="12.5" cy="8" r=".6" fill="currentColor"/>'),
  edit: svg('<path d="M10.25 2.5 13.5 5.75 5.5 13.75H2.25V10.5z"/><path d="M8.75 4 12 7.25"/>'),
  playline: svg('<path d="M4.5 2.75v10.5L13 8z"/>'),
  bolt: svg('<path d="M9 1.5 3.5 9h4L7 14.5 12.5 7h-4z"/>'),
  gauge: svg('<path d="M2.25 11.5a5.75 5.75 0 1 1 11.5 0"/><path d="M8 11.5 10.75 6.5"/>'),
  shield: svg('<path d="M8 1.75 2.75 3.75v4c0 3.2 2.2 5.6 5.25 6.5 3.05-.9 5.25-3.3 5.25-6.5v-4z"/><path d="M5.75 8l1.6 1.6L10.5 6.4"/>'),
  search: svg('<circle cx="7" cy="7" r="4.6"/><path d="M10.5 10.5 14 14"/>'),
  new: svg('<path d="M4 1.75h5L12.25 5v9.25H4z"/><path d="M9 1.75V5h3.25"/><path d="M8 8v4M6 10h4"/>'),
  open: svg('<path d="M1.75 4.25v8.5h11l1.5-6H4.5l-1.5 6"/><path d="M1.75 4.25V3h4l1 1.25h5.5v2.5"/>'),
  save: svg('<path d="M2.25 2.25h9l2.5 2.5v9h-11.5z"/><path d="M5 2.25v3.5h5v-3.5M4.75 13.75v-4h6.5v4"/>'),
  undo: svg('<path d="M5.5 3.5 2.5 6.5l3 3"/><path d="M2.5 6.5h7a4 4 0 0 1 0 8H7"/>'),
  redo: svg('<path d="m10.5 3.5 3 3-3 3"/><path d="M13.5 6.5h-7a4 4 0 0 0 0 8H9"/>'),
  close: svg('<path d="M4 4l8 8M12 4l-8 8"/>'),
  area: svg('<path d="M2 5V2.5h2.5M7 2.5h2M11.5 2.5H14V5M14 7.5v1.5M14 11.5V14h-2.5M9 14H7M4.5 14H2v-2.5M2 9V7.5"/><path d="M6.5 6.5 12 9l-2.25.75L9 12z"/>'),
  select: svg('<path d="M3 2.25 12.5 7.5l-4 1.25L7 13z"/><path d="m8.5 8.75 3.5 4"/>'),
  wire: svg('<circle cx="3" cy="12.5" r="1.5"/><circle cx="13" cy="3.5" r="1.5"/><path d="M4.5 12.5H8V3.5h3.5"/>'),
  probe: svg('<path d="M10.25 1.75 14.25 5.75 7 13 3 9z"/><path d="M3 9l-1.25 5.25L7 13M6.5 5.5l4 4"/>'),
  play: svg('<path d="M4.5 2.75v10.5L13 8z" fill="currentColor" stroke="none"/>'),
  pause: svg('<path d="M5 3v10M11 3v10" stroke-width="2.25"/>'),
  reset: svg('<path d="M2.75 8a5.25 5.25 0 1 0 1.6-3.8"/><path d="M2.5 2.5v3h3"/>'),
  fit: svg('<path d="M2 5.5V2h3.5M10.5 2H14v3.5M14 10.5V14h-3.5M5.5 14H2v-3.5"/><rect x="5.25" y="5.25" width="5.5" height="5.5"/>'),
  schematic: svg('<path d="M1.5 8h2.5l1-2.5 2 5 2-5 1 2.5h4.5"/><path d="M1.5 3h13M1.5 13h13" stroke-opacity=".45"/>'),
  camera: svg('<path d="M1.75 4.75h3l1.25-2h4l1.25 2h3v8.5H1.75z"/><circle cx="8" cy="8.75" r="2.5"/>'),
  export: svg('<path d="M8 10.5V1.75M4.75 5 8 1.75 11.25 5"/><path d="M2.25 9.5v4.75h11.5V9.5"/>'),
  theme: svg('<circle cx="8" cy="8" r="5.75"/><path d="M8 2.25a5.75 5.75 0 0 0 0 11.5z" fill="currentColor"/>'),
  flow: svg('<path d="M1.5 8h11M9.5 5l3 3-3 3"/><circle cx="4" cy="8" r=".9" fill="currentColor"/>'),
  label: svg('<path d="M1.75 3.25h7.5l5 4.75-5 4.75h-7.5z"/><circle cx="5" cy="8" r="1"/>'),
  volt: svg('<path d="M3 3l5 10 5-10"/>'),
  sound: svg('<path d="M2 6h2.5L8 3v10L4.5 10H2z"/><path d="M10.5 5.5a3.5 3.5 0 0 1 0 5M12.5 3.5a6.25 6.25 0 0 1 0 9"/>'),
  parts: svg('<rect x="1.75" y="1.75" width="5" height="5"/><rect x="9.25" y="1.75" width="5" height="5"/><rect x="1.75" y="9.25" width="5" height="5"/><rect x="9.25" y="9.25" width="5" height="5"/>'),
  build: svg('<path d="M2 4h5M10 4h4M7 2.5v3M2 12h2M7 12h7M4 10.5v3M2 8h8M13 8h1M10 6.5v3"/>'),
  projects: svg('<path d="M1.75 3h4.5l1.25 1.5h6.75v8.75H1.75z"/>'),
  tools: svg('<rect x="2.75" y="1.75" width="10.5" height="12.5" rx="1.25"/><path d="M5 4.5h6M5.25 7.5h.5M7.75 7.5h.5M10.25 7.5h.5M5.25 10h.5M7.75 10h.5M10.25 10v2.25M5.25 12.25h.5M7.75 12.25h.5"/>'),
  device: svg('<rect x="4.25" y="1.25" width="7.5" height="13.5" rx="1.5"/><path d="M7 12.5h2"/><path d="M6.25 5.25h3.5v3.5h-3.5zM6.25 4v1.25M9.75 4v1.25M6.25 8.75V10M9.75 8.75V10"/>'),
  house: svg('<path d="M1.75 7.25 8 2l6.25 5.25"/><path d="M3.25 6v8.25h9.5V6"/><path d="M8 7.25 6.75 10h2.5L8 12.75"/>'),
  wrench: svg('<path d="M10.25 1.9a3.4 3.4 0 0 0-3.1 4.6L2.1 11.55a1.4 1.4 0 0 0 2 2l5.05-5.05a3.4 3.4 0 0 0 4.6-3.1l-2 1.15-1.6-.95-.15-1.85z"/>'),
  book: svg('<path d="M8 3.5C6.5 2.5 4.25 2 1.75 2.25v10.5C4.25 12.5 6.5 13 8 14c1.5-1 3.75-1.5 6.25-1.25V2.25C11.75 2 9.5 2.5 8 3.5z"/><path d="M8 3.5V14M10 6.25l1.25-2.5.75 1.5h1.25M3.75 6h2.5M3.75 8.25h2.5"/>'),
  lessons: svg('<path d="M1 5.5 8 2.5l7 3-7 3z"/><path d="M4 7v3.5c1.25 1 2.5 1.5 4 1.5s2.75-.5 4-1.5V7M15 5.5v4"/>'),
  copy: svg('<rect x="5.25" y="5.25" width="9" height="9" rx="1"/><path d="M10.75 5.25v-3.5h-9v9h3.5"/>'),
  layers: svg('<path d="M8 1.75 14.25 5 8 8.25 1.75 5z"/><path d="M1.75 8 8 11.25 14.25 8M1.75 11 8 14.25 14.25 11"/>'),
  download: svg('<path d="M8 1.75v8.5M4.75 7 8 10.25 11.25 7M2.25 13.75h11.5"/>'),
};

/** Bir elemanın içeriğini ikon + (isteğe bağlı) yazı ile değiştirir. */
export function setIcon(el, name, text) {
  if (!el) return;
  el.innerHTML = `${ICON[name] || ''}${text ? `<span class="btxt">${text}</span>` : ''}`;
}
