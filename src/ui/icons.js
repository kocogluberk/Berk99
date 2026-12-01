// Arayüz ikonları: 16 px, 1,5 px çizgi kalınlığında, currentColor ile renklenen SVG'ler.
const svg = (d, extra = '') =>
  `<svg class="ico" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;

export const ICON = {
  logo: `<svg class="ico logo-ico" viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M9.5 1 3 9h4.5L6.5 15 13 7H8.5z" fill="currentColor"/></svg>`,
  shield: svg('<path d="M8 1.75 2.75 3.75v4c0 3.2 2.2 5.6 5.25 6.5 3.05-.9 5.25-3.3 5.25-6.5v-4z"/><path d="M5.75 8l1.6 1.6L10.5 6.4"/>'),
  search: svg('<circle cx="7" cy="7" r="4.6"/><path d="M10.5 10.5 14 14"/>'),
  new: svg('<path d="M4 1.75h5L12.25 5v9.25H4z"/><path d="M9 1.75V5h3.25"/><path d="M8 8v4M6 10h4"/>'),
  open: svg('<path d="M1.75 4.25v8.5h11l1.5-6H4.5l-1.5 6"/><path d="M1.75 4.25V3h4l1 1.25h5.5v2.5"/>'),
  save: svg('<path d="M2.25 2.25h9l2.5 2.5v9h-11.5z"/><path d="M5 2.25v3.5h5v-3.5M4.75 13.75v-4h6.5v4"/>'),
  undo: svg('<path d="M5.5 3.5 2.5 6.5l3 3"/><path d="M2.5 6.5h7a4 4 0 0 1 0 8H7"/>'),
  redo: svg('<path d="m10.5 3.5 3 3-3 3"/><path d="M13.5 6.5h-7a4 4 0 0 0 0 8H9"/>'),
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
  lessons: svg('<path d="M1 5.5 8 2.5l7 3-7 3z"/><path d="M4 7v3.5c1.25 1 2.5 1.5 4 1.5s2.75-.5 4-1.5V7M15 5.5v4"/>'),
  copy: svg('<rect x="5.25" y="5.25" width="9" height="9" rx="1"/><path d="M10.75 5.25v-3.5h-9v9h3.5"/>'),
  download: svg('<path d="M8 1.75v8.5M4.75 7 8 10.25 11.25 7M2.25 13.75h11.5"/>'),
};

/** Bir elemanın içeriğini ikon + (isteğe bağlı) yazı ile değiştirir. */
export function setIcon(el, name, text) {
  if (!el) return;
  el.innerHTML = `${ICON[name] || ''}${text ? `<span class="btxt">${text}</span>` : ''}`;
}
