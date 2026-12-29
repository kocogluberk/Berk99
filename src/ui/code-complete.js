// Yazma alanına hafif kod tamamlama (drone görev kodu ve robot penceresindeki kod düzenleyici).
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * Textarea'ya hafif kod tamamlama: yazılan sözcüğe uyan komutlar imlecin altında listelenir.
 * ↑/↓ seç, Enter/Tab yerleştir, Esc kapat. Dönüş: { key(e) → olayı tükettiyse true, hide() }
 */
export function attachComplete(ta, onChange, LIST) {
  // gövdeye takılır (editör kutusu taşanı keser); önceki editörden kalan liste silinir
  document.querySelectorAll('body > .dw-ac').forEach((b) => b.remove());
  const box = document.createElement('div');
  box.className = 'dw-ac';
  box.setAttribute('role', 'listbox');
  box.hidden = true;
  document.body.appendChild(box);
  let items = [];
  let idx = 0;
  let from = 0;
  let charW = 0;
  const hide = () => {
    box.hidden = true;
    items = [];
  };
  const word = () => {
    const pos = ta.selectionStart;
    if (pos !== ta.selectionEnd) return null;
    const before = ta.value.slice(0, pos);
    const m = /[A-Za-z_][\w.]*$/.exec(before);
    if (!m) return null;
    // yorum ve metin içinde önerme
    const line = before.slice(before.lastIndexOf('\n') + 1);
    if (line.includes('//') || (line.split('"').length - 1) % 2) return null;
    return { text: m[0], start: pos - m[0].length };
  };
  const render = () => {
    box.innerHTML = items
      .map(
        (c, i) =>
          `<div role="option" class="dw-aci${i === idx ? ' on' : ''}" data-i="${i}" aria-selected="${i === idx}"><code>${esc(c.sig)}</code><small>${esc(c.desc)}</small></div>`,
      )
      .join('');
    box.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  };
  const place = () => {
    const cs = getComputedStyle(ta);
    if (!charW) {
      const g = document.createElement('canvas').getContext('2d');
      g.font = `${cs.fontSize} ${cs.fontFamily}`;
      charW = g.measureText('MMMMMMMMMM').width / 10 || 7.5;
    }
    const before = ta.value.slice(0, from);
    const line = before.split('\n').length;
    const col = before.length - before.lastIndexOf('\n') - 1;
    const lh = parseFloat(cs.lineHeight) || 19;
    const r = ta.getBoundingClientRect();
    const x = r.left + parseFloat(cs.paddingLeft) + col * charW - ta.scrollLeft;
    const y = r.top + parseFloat(cs.paddingTop) + line * lh - ta.scrollTop;
    const W = innerWidth;
    const H = innerHeight;
    box.style.left = `${Math.max(4, Math.min(x, W - Math.min(300, W - 8) - 4))}px`;
    // alt kenara sığmazsa satırın üstüne aç
    if (H - y < 150 && y - lh > 150) {
      box.style.top = '';
      box.style.bottom = `${H - y + lh + 2}px`;
    } else {
      box.style.bottom = '';
      box.style.top = `${Math.min(y + 2, H - 60)}px`;
    }
  };
  const update = () => {
    const w = word();
    if (!w || w.text.length < 2) return hide();
    const q = w.text.toLowerCase();
    const list = LIST.filter((c) => c.name.toLowerCase().startsWith(q) && c.name !== w.text);
    const more = LIST.filter((c) => !c.kw && !list.includes(c) && c.name.toLowerCase().includes(q) && q.length >= 3);
    items = [...list, ...more].slice(0, 8);
    if (!items.length) return hide();
    from = w.start;
    idx = 0;
    box.hidden = false;
    render();
    place();
  };
  const accept = (c) => {
    const pos = ta.selectionStart;
    ta.setRangeText(c.ins, from, pos, 'end');
    // ()'yi tamamla: argümansız komutta kapat
    if (c.ins.endsWith('(') && /\(\)$/.test(c.sig) && ta.value[ta.selectionStart] !== ')') ta.setRangeText(')', ta.selectionStart, ta.selectionStart, 'end');
    hide();
    onChange();
    ta.focus();
  };
  box.addEventListener('mousedown', (e) => {
    const el = e.target.closest('.dw-aci');
    if (!el) return;
    e.preventDefault();
    accept(items[+el.dataset.i]);
  });
  ta.addEventListener('input', update);
  ta.addEventListener('blur', () => setTimeout(hide, 120));
  ta.addEventListener('click', hide);
  return {
    hide,
    place: () => !box.hidden && place(),
    key(e) {
      if (box.hidden || !items.length) return false;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        idx = (idx + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
        render();
      } else if (e.key === 'Enter' || e.key === 'Tab') accept(items[idx]);
      else if (e.key === 'Escape') hide();
      else return false;
      e.preventDefault();
      e.stopPropagation();
      return true;
    },
  };
}
