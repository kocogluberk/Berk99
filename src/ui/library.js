// Malzeme kütüphanesi: kategorili, aranabilir parça listesi (tıkla veya sahneye sürükle).
import { allParts, CATEGORIES } from '../parts/index.js';

export const ICONS = {
  note: '📝', spdt: '🔀', dipswitch: '🎚️', reed: '🧲', tilt: '📐', speaker: '🔈', bargraph: '📶', irled: '🟣', phototr: '👁️', lm35: '🌡', pmos: '🔻', tip120: '💪', lm317: '🔧', supercap: '🔋', cd4017: '🔟', hc74: '💾', l293d: '⚙️', battery: '🔋', dcsupply: '🔌', ground: '⏚', resistor: '▭', potentiometer: '🎛️', ldr: '☀️', ntc: '🌡️', capacitor: '🟡', electrolytic: '🥫',
  inductor: '🌀', fuse: '🧯', switch: '🔀', button: '🔘', relay: '🧲', lamp: '💡', motor: '⚙️', buzzer: '🔔', ammeter: 'Ⓐ', voltmeter: 'Ⓥ',
  diode: '▶|', schottky: '▶|', zener: '▶⌐', led: '🔴', rgbled: '🌈', sevenseg: '8️⃣', npn: '⊲', pnp: '⊳', nmos: '⧩', breadboard: '▦',
  uno: '🟦', nano: '🔷', esp32: '📶', rpi4: '🍓', pico: '🟩',
  funcgen: '〰️', acsource: '∿', transformer: '🧲', bridge: '◈', multimeter: '📟', scope: '📈', logicprobe: '🖊️',
  ne555: '⏱️', lm358: '△', hc00: '⊼', hc08: '∧', hc32: '∨', hc86: '⊕', hc04: '¬', hc595: '⇶', lm7805: '⎓', ams1117: '⎓', pc817: '💡',
  servo: '🦾', lcd: '🖥️', hcsr04: '🦇', dht11: '🌡️', pir: '🚶', neopixel: '🌈', joystick: '🕹️', stepper: '⚙️', soil: '🌱',
  oled: '🖼️', keypad: '🔢', encoder: '🎚️', irrecv: '📡', tm1637: '⏲️', max7219: '🔳', mpu6050: '🧭', hc05: '📱', solar: '☀️', logic8: '📊',
};

export function renderLibrary(root, { onAdd }) {
  root.innerHTML = `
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
      const items = parts.filter((p) => p.category === cat && (!q || `${p.name} ${p.desc || ''} ${p.type}`.toLocaleLowerCase('tr').includes(q)));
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
        b.innerHTML = `<span class="lib-ico" aria-hidden="true">${ICONS[p.type] || '◻'}</span><span class="lib-name">${p.name}</span>`;
        b.addEventListener('click', () => onAdd(p.type));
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
  draw();
}
