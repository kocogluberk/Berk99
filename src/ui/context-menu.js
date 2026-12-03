// Sağ tık / uzun basma menüsü: ekran konumunda açılır, dışarı tıklayınca, Esc ya da kaydırmayla kapanır.
// items: [{ icon, label, kbd?, run, danger?, disabled?, checked? } | { sep: true } | { head, sub? } | { swatches: [{ color, title, on, run }] }]
import { setIcon } from './icons.js';

let menu = null;
let cleanup = null;

export function closeContextMenu() {
  cleanup?.();
  cleanup = null;
  menu?.remove();
  menu = null;
}

export function isContextMenuOpen() {
  return !!menu;
}

export function openContextMenu(x, y, items) {
  closeContextMenu();
  menu = document.createElement('div');
  menu.className = 'ctx-menu pop menu';
  menu.setAttribute('role', 'menu');
  // menüyü açan dokunuşun bırakılması bir seçime tıklama sayılmasın: menüde yeni bir basma (ya da klavye) gerekir
  let armed = false;
  menu.addEventListener('pointerdown', () => (armed = true));
  const ok = (e) => armed || e.detail === 0;
  const buttons = [];
  const touch = document.documentElement.classList.contains('aland') || matchMedia('(pointer: coarse)').matches;
  for (const it of items) {
    if (!it) continue;
    if (it.sep) {
      menu.appendChild(document.createElement('hr'));
      continue;
    }
    if (it.head) {
      const h = document.createElement('div');
      h.className = 'ctx-head';
      h.innerHTML = `<b></b><span></span>`;
      h.querySelector('b').textContent = it.head;
      h.querySelector('span').textContent = it.sub || '';
      menu.appendChild(h);
      continue;
    }
    if (it.swatches) {
      const row = document.createElement('div');
      row.className = 'ctx-swatches';
      for (const s of it.swatches) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `ctx-sw${s.on ? ' on' : ''}`;
        b.style.background = s.color;
        b.title = s.title;
        b.setAttribute('aria-label', s.title);
        b.addEventListener('click', (e) => {
          if (!ok(e)) return;
          closeContextMenu();
          s.run();
        });
        row.appendChild(b);
      }
      menu.appendChild(row);
      continue;
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', it.checked != null ? 'menuitemcheckbox' : 'menuitem');
    if (it.checked != null) b.setAttribute('aria-checked', String(!!it.checked));
    if (it.danger) b.classList.add('danger');
    b.disabled = !!it.disabled;
    setIcon(b, it.icon, it.label);
    if (it.kbd && !touch) {
      const k = document.createElement('kbd');
      k.textContent = it.kbd;
      b.appendChild(k);
    }
    // menü kapandıktan sonra çalıştır: açılan pencere aynı tıklamayla kapanmasın
    b.addEventListener('click', (e) => {
      if (!ok(e)) return;
      closeContextMenu();
      setTimeout(it.run, 0);
    });
    menu.appendChild(b);
    buttons.push(b);
  }
  document.body.appendChild(menu);
  // ekrana sığdır
  const r = menu.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  menu.style.left = `${Math.max(6, Math.min(x, vw - r.width - 6))}px`;
  menu.style.top = `${Math.max(6, y + r.height > vh - 6 ? y - r.height : y)}px`;
  if (r.height > vh - 12) {
    menu.style.top = '6px';
    menu.style.maxHeight = `${vh - 12}px`;
  }
  const focusAt = (i) => buttons[(i + buttons.length) % buttons.length]?.focus();
  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeContextMenu();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const i = buttons.indexOf(document.activeElement);
      focusAt(i < 0 ? (e.key === 'ArrowDown' ? 0 : -1) : i + (e.key === 'ArrowDown' ? 1 : -1));
    }
  };
  const onDown = (e) => {
    if (!menu?.contains(e.target)) closeContextMenu();
  };
  const onClose = () => closeContextMenu();
  // açan sağ tıkın kendisi menüyü kapatmasın
  setTimeout(() => {
    if (!menu) return;
    document.addEventListener('pointerdown', onDown, true);
    window.addEventListener('wheel', onClose, { passive: true });
  }, 0);
  document.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', onClose);
  window.addEventListener('blur', onClose);
  cleanup = () => {
    document.removeEventListener('pointerdown', onDown, true);
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('wheel', onClose);
    window.removeEventListener('resize', onClose);
    window.removeEventListener('blur', onClose);
  };
  return menu;
}
