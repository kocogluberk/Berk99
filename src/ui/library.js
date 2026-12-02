// Malzeme kütüphanesi: kategorili, aranabilir parça listesi (tıkla veya sahneye sürükle).
import { allParts, CATEGORIES } from '../parts/index.js';
import { SYMBOLS } from './schematic.js';
import { openDatasheet } from './datasheet.js';

const SYM_ALIAS = { irled: 'led', reed: 'switch', tilt: 'switch', spdt: 'switch', supercap: 'electrolytic', phototr: 'ldr', speaker: 'buzzer', dcsupply: 'battery', solar: 'battery' };

/** Kütüphane satırı için tek renkli şema sembolü (yoksa önek rozeti). */
export function partGlyph(p) {
  const key = SYMBOLS[p.type] ? p.type : SYM_ALIAS[p.type];
  if (key && SYMBOLS[key]) {
    const c = SYMBOLS[`${key}Circle`];
    const circ = c ? `<circle class="sym" cx="${c[0]}" cy="${c[1]}" r="${c[2]}" vector-effect="non-scaling-stroke"/>${c[3] ? `<text x="0" y="0.18" font-size="0.5" text-anchor="middle" fill="currentColor" font-family="monospace" font-weight="700">${c[3]}</text>` : ''}` : '';
    return `<svg viewBox="-1.1 -0.75 2.2 1.5"><path class="sym" d="${SYMBOLS[key]}" vector-effect="non-scaling-stroke"/>${circ}</svg>`;
  }
  if (p.type === 'ground') return '<svg viewBox="-1.1 -0.75 2.2 1.5"><path class="sym" d="M0 -0.7 V0 M-0.6 0 H0.6 M-0.38 0.25 H0.38 M-0.15 0.5 H0.15" vector-effect="non-scaling-stroke"/></svg>';
  return `<span class="badge">${p.prefix}</span>`;
}

export const ICONS = {
  note: '📝', spdt: '🔀', dipswitch: '🎚️', reed: '🧲', tilt: '📐', speaker: '🔈', bargraph: '📶', irled: '🟣', phototr: '👁️', lm35: '🌡', pmos: '🔻', tip120: '💪', lm317: '🔧', supercap: '🔋', cd4017: '🔟', hc74: '💾', l293d: '⚙️', battery: '🔋', dcsupply: '🔌', ground: '⏚', resistor: '▭', potentiometer: '🎛️', ldr: '☀️', ntc: '🌡️', capacitor: '🟡', electrolytic: '🥫',
  inductor: '🌀', fuse: '🧯', switch: '🔀', button: '🔘', relay: '🧲', lamp: '💡', motor: '⚙️', buzzer: '🔔', ammeter: 'Ⓐ', voltmeter: 'Ⓥ',
  diode: '▶|', schottky: '▶|', zener: '▶⌐', led: '🔴', rgbled: '🌈', sevenseg: '8️⃣', npn: '⊲', pnp: '⊳', nmos: '⧩', breadboard: '▦',
  uno: '🟦', nano: '🔷', esp32: '📶', rpi4: '🍓', pico: '🟩',
  funcgen: '〰️', acsource: '∿', transformer: '🧲', bridge: '◈', multimeter: '📟', scope: '📈', logicprobe: '🖊️',
  ne555: '⏱️', lm358: '△', hc00: '⊼', hc08: '∧', hc32: '∨', hc86: '⊕', hc04: '¬', hc595: '⇶', lm7805: '⎓', ams1117: '⎓', pc817: '💡',
  servo: '🦾', lcd: '🖥️', hcsr04: '🦇', dht11: '🌡️', pir: '🚶', neopixel: '🌈', joystick: '🕹️', stepper: '⚙️', soil: '🌱',
  mq2: '💨', soundsensor: '🎤', rain: '🌧️', flame: '🔥', acs712: '⚡', bmp280: '🌡️', bh1750: '🔆', hall: '🧲', irobstacle: '🚧', touch: '👆', l298n: '🛞', relaymod: '🔌', lm2596: '🔋', tp4056: '🔋', vibmotor: '📳', fan: '🌀', solenoid: '🔒', mosfetmod: '⚙️', trafficmod: '🚦', rgbstrip: '🌈', sevseg4: '🔢', slidepot: '🎚️', rc522: '💳', nrf24: '📡', ds3231: '⏰', sdcard: '💾', sw420: '〰️', qmc5883: '🧭', neo6m: '🛰️',
  oled: '🖼️', keypad: '🔢', encoder: '🎚️', irrecv: '📡', tm1637: '⏲️', max7219: '🔳', mpu6050: '🧭', hc05: '📱', solar: '☀️', logic8: '📊',
};

export function renderLibrary(root, { onAdd }) {
  let only = null; // tasarım görevi: yalnızca izin verilen türler
  let onlyLabel = '';
  root.innerHTML = `
    <div class="lib-filter" hidden></div>
    <input type="search" class="lib-search" placeholder="Parça ara… (ör. LED, Arduino, direnç)" aria-label="Parça ara" />
    <div class="lib-list"></div>
    <p class="hint">Tıkla: görünümün ortasına ekler. Sürükle: sahnede istediğin yere bırak.</p>`;
  const list = root.querySelector('.lib-list');
  const search = root.querySelector('.lib-search');
  const parts = allParts().filter((p) => !p.hidden);
  const draw = () => {
    const q = search.value.trim().toLocaleLowerCase('tr');
    list.innerHTML = '';
    for (const cat of CATEGORIES) {
      const items = parts.filter((p) => p.category === cat && (!only || only.has(p.type)) && (!q || `${p.name} ${p.desc || ''} ${p.type}`.toLocaleLowerCase('tr').includes(q)));
      if (!items.length) continue;
      const sec = document.createElement('section');
      sec.className = 'lib-cat';
      sec.innerHTML = `<h3>${cat}</h3><div class="lib-grid"></div>`;
      const grid = sec.querySelector('.lib-grid');
      for (const p of items) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'lib-card';
        b.dataset.type = p.type;
        b.draggable = true;
        b.title = p.desc || p.name;
        b.innerHTML = `<span class="lib-ico" aria-hidden="true">${partGlyph(p)}</span><span class="lib-name">${p.name}</span><span class="lib-info" role="button" tabindex="-1" title="Teknik bilgi kartı">ⓘ</span>`;
        b.addEventListener('click', (e) => {
          if (e.target.closest('.lib-info')) {
            e.stopPropagation();
            openDatasheet(p.type);
            return;
          }
          onAdd(p.type);
        });
        b.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData('text/x-part', p.type);
          e.dataTransfer.effectAllowed = 'copy';
        });
        grid.appendChild(b);
      }
      list.appendChild(sec);
    }
    if (!list.children.length) list.innerHTML = '<p class="muted">Eşleşen parça yok.</p>';
  };
  search.addEventListener('input', draw);
  const banner = root.querySelector('.lib-filter');
  const setFilter = (types, label = '') => {
    only = types ? new Set([...types, 'breadboard', 'multimeter']) : null;
    onlyLabel = label;
    banner.hidden = !only;
    banner.innerHTML = only ? `🎯 <b>${onlyLabel || 'Görev'}</b>: yalnızca izin verilen parçalar gösteriliyor. <button type="button" class="link">Tümünü göster</button>` : '';
    banner.querySelector('button')?.addEventListener('click', () => setFilter(null));
    draw();
  };
  draw();
  return { setFilter };
}
