// Kart kodu düzenleyici (modal): satır numaraları, örnekler, hata satırı vurgusu.
import { examplesFor } from '../mcu/examples.js';
import { parseC } from '../mcu/cparser.js';
import { parsePy } from '../mcu/pyparser.js';

let modal = null;

function ensureModal() {
  if (modal) return modal;
  const el = document.createElement('div');
  el.className = 'modal';
  el.hidden = true;
  el.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="ed-title">
      <header class="modal-head">
        <div>
          <h2 id="ed-title">Kod düzenleyici</h2>
          <p class="muted" id="ed-sub"></p>
        </div>
        <button type="button" class="icon ed-close" aria-label="Kapat">✕</button>
      </header>
      <div class="ed-toolbar">
        <label>Örnek program
          <select class="ed-examples"><option value="">— seç —</option></select>
        </label>
        <span class="ed-lang"></span>
      </div>
      <div class="ed-body">
        <pre class="ed-gutter" aria-hidden="true"></pre>
        <div class="ed-wrap">
          <div class="ed-hl" aria-hidden="true"></div>
          <textarea class="ed-text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Program kodu"></textarea>
        </div>
      </div>
      <p class="ed-error error" role="alert"></p>
      <footer class="modal-foot">
        <span class="muted ed-help"></span>
        <div class="actions">
          <button type="button" class="ed-check">Kontrol et</button>
          <button type="button" class="primary small ed-run">Yükle ve çalıştır (Ctrl+S)</button>
        </div>
      </footer>
    </div>`;
  document.body.appendChild(el);
  modal = el;
  return el;
}

/**
 * Düzenleyiciyi açar. opts: { title, spec, code, onRun(code), error }
 */
export function openEditor(opts) {
  const el = ensureModal();
  const ta = el.querySelector('.ed-text');
  const gutter = el.querySelector('.ed-gutter');
  const hl = el.querySelector('.ed-hl');
  const err = el.querySelector('.ed-error');
  const sel = el.querySelector('.ed-examples');
  const spec = opts.spec;
  el.querySelector('#ed-title').textContent = `${opts.title} — kod düzenleyici`;
  el.querySelector('#ed-sub').textContent = spec.desc;
  el.querySelector('.ed-lang').textContent = spec.lang === 'c' ? 'Dil: Arduino C/C++' : spec.family === 'pico' ? 'Dil: MicroPython' : 'Dil: Python 3';
  el.querySelector('.ed-help').textContent =
    spec.lang === 'c'
      ? 'setup() bir kez, loop() sürekli çalışır. Desteklenen: pinMode, digitalWrite/Read, analogWrite/Read, delay, millis, tone, Serial…'
      : spec.family === 'pico'
        ? 'machine.Pin, PWM, ADC ve time.sleep desteklenir. print() çıktısı seri port ekranında görünür.'
        : 'RPi.GPIO, gpiozero (LED, PWMLED, Button, Buzzer) ve time.sleep desteklenir.';
  sel.innerHTML = '<option value="">— seç —</option>' + examplesFor(spec.family).map((e) => `<option value="${e.id}">${e.name}</option>`).join('');
  ta.value = opts.code || '';
  let errLine = null;

  const lines = () => ta.value.split('\n').length;
  const render = () => {
    const n = lines();
    let g = '';
    for (let i = 1; i <= n; i++) g += `${i}\n`;
    gutter.textContent = g;
    hl.innerHTML = errLine ? `<div class="ed-errline" style="top:${(errLine - 1) * 1.5}em"></div>` : '';
    gutter.scrollTop = ta.scrollTop;
    hl.style.transform = `translateY(${-ta.scrollTop}px)`;
  };
  const showErr = (e) => {
    if (!e) {
      err.textContent = '';
      errLine = null;
    } else {
      err.textContent = `Satır ${e.line ?? '?'}: ${e.message}`;
      errLine = e.line;
    }
    render();
  };
  const check = () => {
    try {
      if (spec.lang === 'c') parseC(ta.value, { intBits: spec.intBits });
      else parsePy(ta.value);
      showErr(null);
      return true;
    } catch (e) {
      showErr({ message: e.message, line: e.line });
      return false;
    }
  };

  ta.oninput = () => {
    errLine = null;
    render();
  };
  ta.onscroll = render;
  ta.onkeydown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const s = ta.selectionStart;
      const ind = spec.lang === 'c' ? '  ' : '    ';
      ta.setRangeText(ind, s, ta.selectionEnd, 'end');
      render();
    } else if (e.key === 'Enter') {
      // önceki satırın girintisini koru, ':' veya '{' sonrası bir seviye artır
      e.preventDefault();
      const s = ta.selectionStart;
      const before = ta.value.slice(0, s);
      const lineStart = before.lastIndexOf('\n') + 1;
      const cur = before.slice(lineStart);
      let ind = /^\s*/.exec(cur)[0];
      if (/[:{]\s*$/.test(cur)) ind += spec.lang === 'c' ? '  ' : '    ';
      ta.setRangeText(`\n${ind}`, s, ta.selectionEnd, 'end');
      render();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      run();
    } else if (e.key === 'Escape') close();
  };
  sel.onchange = () => {
    const ex = examplesFor(spec.family).find((x) => x.id === sel.value);
    if (ex && (ta.value.trim() === '' || confirm('Mevcut kod örnek programla değiştirilsin mi?'))) {
      ta.value = ex.code;
      showErr(null);
    }
    sel.value = '';
  };
  const run = () => {
    if (!check()) return;
    opts.onRun(ta.value);
    close();
  };
  const close = () => {
    el.hidden = true;
    opts.onClose?.();
  };
  el.querySelector('.ed-run').onclick = run;
  el.querySelector('.ed-check').onclick = () => {
    if (check()) err.textContent = '✓ Sözdizimi hatası yok.';
  };
  el.querySelector('.ed-close').onclick = close;
  el.onclick = (e) => {
    if (e.target === el) close();
  };
  el.hidden = false;
  showErr(opts.error || null);
  render();
  ta.focus();
}

export function editorOpen() {
  return modal && !modal.hidden;
}
