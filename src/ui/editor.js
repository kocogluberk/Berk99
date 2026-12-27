// Kart kodu düzenleyici (modal): renkli sözdizimi, otomatik tamamlama, kesme noktaları, hata ve çalışan satır vurgusu.
import { examplesFor } from '../mcu/examples.js';
import { parseC } from '../mcu/cparser.js';
import { parsePy } from '../mcu/pyparser.js';
import { ICON } from './icons.js';

let modal = null;
let current = null; // açık düzenleyicinin durumu (dışarıdan çalışan satırı güncellemek için)

const C_KEYWORDS = new Set('if else for while do switch case default break continue return void int long short char byte word bool boolean float double unsigned signed const static volatile String true false HIGH LOW INPUT OUTPUT INPUT_PULLUP LED_BUILTIN sizeof'.split(' '));
const PY_KEYWORDS = new Set('if elif else for while in def return import from as global try except finally pass break continue and or not is True False None lambda with class'.split(' '));

const C_WORDS = [
  'pinMode', 'digitalWrite', 'digitalRead', 'analogRead', 'analogWrite', 'delay', 'delayMicroseconds', 'millis', 'micros', 'tone', 'noTone', 'map',
  'constrain', 'random', 'randomSeed', 'pulseIn', 'shiftOut', 'shiftIn', 'attachInterrupt', 'detachInterrupt', 'digitalPinToInterrupt', 'Serial', 'Serial.begin',
  'Serial.print', 'Serial.println', 'Serial.available', 'Serial.read', 'Serial.readStringUntil', 'Serial.parseInt', 'Serial.printf', 'INPUT_PULLUP',
  'LED_BUILTIN', 'HIGH', 'LOW', 'OUTPUT', 'INPUT', 'RISING', 'FALLING', 'CHANGE', 'setup', 'loop', 'Servo', 'attach', 'write', 'LiquidCrystal_I2C',
  'setCursor', 'backlight', 'clear', 'print', 'println', 'DHT', 'readTemperature', 'readHumidity', 'Adafruit_NeoPixel', 'setPixelColor', 'show',
  'Color', 'ColorHSV', 'setBrightness', 'Stepper', 'setSpeed', 'step', 'Adafruit_SSD1306', 'clearDisplay', 'display', 'setTextSize', 'setTextColor',
  'drawLine', 'drawRect', 'fillRect', 'drawCircle', 'fillCircle', 'drawPixel', 'SSD1306_WHITE', 'SSD1306_SWITCHCAPVCC', 'Keypad', 'makeKeymap',
  'getKey', 'TM1637Display', 'showNumberDec', 'showNumberDecEx', 'LedControl', 'setLed', 'setRow', 'shutdown', 'setIntensity', 'MPU6050',
  'getAngleX', 'getAngleY', 'update', 'SoftwareSerial', 'IrReceiver', 'decode', 'resume', 'decodedIRData', 'command', 'NEO_GRB', 'NEO_KHZ800',
  'WiFi', 'WiFi.begin', 'WiFi.status', 'WiFi.localIP', 'WiFi.softAP', 'WiFi.mode', 'WL_CONNECTED', 'WIFI_STA', 'WIFI_AP', 'WebServer', 'handleClient',
  'onNotFound', 'send', 'arg', 'hasArg', 'uri', 'HTTP_GET', 'HTTP_POST', 'WiFiClient', 'PubSubClient', 'setServer', 'setCallback', 'connect', 'connected',
  'subscribe', 'publish', 'PROGMEM',
];
const PY_WORDS = [
  'print', 'range', 'len', 'int', 'float', 'str', 'input', 'time', 'sleep', 'sleep_ms', 'ticks_ms', 'machine', 'Pin', 'Pin.OUT', 'Pin.IN',
  'Pin.PULL_UP', 'PWM', 'ADC', 'I2C', 'read_u16', 'duty_u16', 'freq', 'value', 'toggle', 'irq', 'Pin.IRQ_FALLING', 'Pin.IRQ_RISING', 'GPIO',
  'GPIO.setmode', 'GPIO.BCM', 'GPIO.setup', 'GPIO.OUT', 'GPIO.IN', 'GPIO.output', 'GPIO.input', 'GPIO.HIGH', 'GPIO.LOW', 'GPIO.PWM', 'GPIO.cleanup',
  'GPIO.PUD_UP', 'gpiozero', 'LED', 'Button', 'PWMLED', 'Buzzer', 'Servo', 'AngularServo', 'DistanceSensor', 'MotionSensor', 'when_pressed',
  'is_pressed', 'distance', 'neopixel', 'NeoPixel', 'dht', 'DHT11', 'measure', 'temperature', 'humidity', 'ssd1306', 'SSD1306_I2C', 'text',
  'fill', 'while', 'True', 'False',
];

const esc = (s) => s.replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[ch]);

/** Basit sözdizimi renklendirici (HTML). */
export function highlight(code, lang) {
  const kw = lang === 'c' ? C_KEYWORDS : PY_KEYWORDS;
  const words = new Set(lang === 'c' ? C_WORDS : PY_WORDS);
  const re =
    lang === 'c'
      ? /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(#\s*\w+[^\n]*)|(\b\d+(?:\.\d+)?[fFuUlL]*\b|\b0[xXbB][0-9a-fA-F]+\b)|([A-Za-z_]\w*)/g
      : /(#[^\n]*)|([fFrRbB]?"(?:\\.|[^"\\\n])*"|[fFrRbB]?'(?:\\.|[^'\\\n])*')|(@\w+)|(\b\d+(?:\.\d+)?\b|\b0[xXbB][0-9a-fA-F_]+\b)|([A-Za-z_]\w*)/g;
  let out = '';
  let last = 0;
  let m;
  while ((m = re.exec(code))) {
    out += esc(code.slice(last, m.index));
    const [tok, com, str, pre, num, id] = m;
    if (com) out += `<span class="tk-com">${esc(com)}</span>`;
    else if (str) out += `<span class="tk-str">${esc(str)}</span>`;
    else if (pre) out += `<span class="tk-pre">${esc(pre)}</span>`;
    else if (num) out += `<span class="tk-num">${esc(num)}</span>`;
    else if (id) {
      if (kw.has(id)) out += `<span class="tk-kw">${id}</span>`;
      else if (words.has(id)) out += `<span class="tk-fn">${id}</span>`;
      else out += id;
    } else out += esc(tok);
    last = m.index + tok.length;
  }
  out += esc(code.slice(last));
  return `${out}\n`;
}

function ensureModal() {
  if (modal) return modal;
  const el = document.createElement('div');
  el.className = 'modal ed-modal';
  el.hidden = true;
  el.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="ed-title">
      <header class="modal-head">
        <div>
          <h2 id="ed-title">Kod düzenleyici</h2>
          <p class="muted" id="ed-sub"></p>
        </div>
        <button type="button" class="icon ed-close" aria-label="Kapat">${ICON.close}</button>
      </header>
      <div class="ed-toolbar">
        <label>Örnek program
          <select class="ed-examples"><option value="">— seç —</option></select>
        </label>
        <span class="ed-lang"></span>
      </div>
      <div class="ed-body">
        <div class="ed-gutter" aria-label="Satır numaraları — kesme noktası için tıkla"></div>
        <div class="ed-wrap">
          <div class="ed-hl" aria-hidden="true"></div>
          <pre class="ed-code" aria-hidden="true"></pre>
          <textarea class="ed-text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Program kodu"></textarea>
          <ul class="ed-ac" hidden role="listbox"></ul>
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
 * Düzenleyiciyi açar. opts: { title, spec, code, onRun(code), error, breakpoints: number[], onBreakpoints(lines), execLine }
 */
export function openEditor(opts) {
  const el = ensureModal();
  const ta = el.querySelector('.ed-text');
  const gutter = el.querySelector('.ed-gutter');
  const hl = el.querySelector('.ed-hl');
  const codeEl = el.querySelector('.ed-code');
  const ac = el.querySelector('.ed-ac');
  const err = el.querySelector('.ed-error');
  const sel = el.querySelector('.ed-examples');
  const spec = opts.spec;
  const lang = spec.lang;
  const bps = new Set(opts.breakpoints || []);
  el.querySelector('#ed-title').textContent = `${opts.title} — kod düzenleyici`;
  el.querySelector('#ed-sub').textContent = spec.desc;
  el.querySelector('.ed-lang').textContent = lang === 'c' ? 'Dil: Arduino C/C++' : spec.family === 'pico' ? 'Dil: MicroPython' : 'Dil: Python 3';
  el.querySelector('.ed-help').textContent =
    'Satır numarasına tıkla: kesme noktası (●). Yazarken öneriler çıkar: Tab/Enter ile seç. ' +
    (lang === 'c' ? 'setup() bir kez, loop() sürekli çalışır.' : 'print() çıktısı seri port ekranında görünür.');
  sel.innerHTML = '<option value="">— seç —</option>' + examplesFor(spec.family).map((e) => `<option value="${e.id}">${e.name}</option>`).join('');
  ta.value = opts.code || '';
  let errLine = null;
  let execLine = opts.execLine || null;
  let acItems = [];
  let acIndex = 0;

  const render = () => {
    const n = ta.value.split('\n').length;
    let g = '';
    for (let i = 1; i <= n; i++) g += `<div class="ln${bps.has(i) ? ' bp' : ''}${i === execLine ? ' ex' : ''}" data-line="${i}">${i}</div>`;
    gutter.innerHTML = g;
    codeEl.innerHTML = highlight(ta.value, lang);
    let marks = '';
    if (errLine) marks += `<div class="ed-errline" style="top:${(errLine - 1) * 1.5}em"></div>`;
    if (execLine) marks += `<div class="ed-execline" style="top:${(execLine - 1) * 1.5}em"></div>`;
    hl.innerHTML = marks;
    sync();
  };
  const sync = () => {
    gutter.scrollTop = ta.scrollTop;
    const tr = `translate(${-ta.scrollLeft}px, ${-ta.scrollTop}px)`;
    hl.style.transform = `translateY(${-ta.scrollTop}px)`;
    codeEl.style.transform = tr;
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
      if (lang === 'c') parseC(ta.value, { intBits: spec.intBits });
      else parsePy(ta.value);
      showErr(null);
      return true;
    } catch (e) {
      showErr({ message: e.message, line: e.line });
      return false;
    }
  };

  // ---------------------------------------------------------------- otomatik tamamlama
  const wordBefore = () => {
    const s = ta.selectionStart;
    const m = /[A-Za-z_][\w.]*$/.exec(ta.value.slice(0, s));
    return m ? m[0] : '';
  };
  const closeAc = () => {
    ac.hidden = true;
    acItems = [];
  };
  const openAc = () => {
    const w = wordBefore();
    if (w.length < 2) return closeAc();
    const ids = new Set(ta.value.match(/[A-Za-z_]\w{2,}/g) || []);
    const pool = [...new Set([...(lang === 'c' ? C_WORDS : PY_WORDS), ...ids])];
    acItems = pool.filter((x) => x.toLowerCase().startsWith(w.toLowerCase()) && x !== w).slice(0, 8);
    if (!acItems.length) return closeAc();
    acIndex = 0;
    // imleç konumu
    const before = ta.value.slice(0, ta.selectionStart);
    const line = before.split('\n').length - 1;
    const col = before.length - before.lastIndexOf('\n') - 1;
    const cw = 7.8;
    ac.style.left = `${12 + col * cw - ta.scrollLeft}px`;
    ac.style.top = `${10 + (line + 1) * 19.5 - ta.scrollTop}px`;
    drawAc();
    ac.hidden = false;
  };
  const drawAc = () => {
    ac.innerHTML = acItems.map((x, i) => `<li role="option" class="${i === acIndex ? 'on' : ''}" data-i="${i}">${esc(x)}</li>`).join('');
  };
  const acceptAc = () => {
    const w = wordBefore();
    const pick = acItems[acIndex];
    const s = ta.selectionStart;
    ta.setRangeText(pick, s - w.length, s, 'end');
    closeAc();
    render();
  };
  ac.onmousedown = (e) => {
    const li = e.target.closest('li');
    if (!li) return;
    e.preventDefault();
    acIndex = Number(li.dataset.i);
    acceptAc();
  };

  gutter.onclick = (e) => {
    const ln = e.target.closest('.ln');
    if (!ln) return;
    const n = Number(ln.dataset.line);
    if (bps.has(n)) bps.delete(n);
    else bps.add(n);
    opts.onBreakpoints?.([...bps].sort((a, b) => a - b));
    render();
  };

  ta.oninput = () => {
    errLine = null;
    render();
    openAc();
  };
  ta.onscroll = sync;
  ta.onkeydown = (e) => {
    if (!ac.hidden && acItems.length) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        acIndex = (acIndex + (e.key === 'ArrowDown' ? 1 : acItems.length - 1)) % acItems.length;
        drawAc();
        return;
      }
      if (e.key === 'Tab' || e.key === 'Enter') {
        e.preventDefault();
        acceptAc();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        closeAc();
        return;
      }
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const s = ta.selectionStart;
      ta.setRangeText(lang === 'c' ? '  ' : '    ', s, ta.selectionEnd, 'end');
      render();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const s = ta.selectionStart;
      const before = ta.value.slice(0, s);
      const cur = before.slice(before.lastIndexOf('\n') + 1);
      let ind = /^\s*/.exec(cur)[0];
      if (/[:{]\s*$/.test(cur)) ind += lang === 'c' ? '  ' : '    ';
      ta.setRangeText(`\n${ind}`, s, ta.selectionEnd, 'end');
      render();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      run();
    } else if ((e.ctrlKey || e.metaKey) && e.key === ' ') {
      e.preventDefault();
      openAc();
    } else if (e.key === 'Escape') close();
  };
  ta.onblur = () => setTimeout(closeAc, 150);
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
    current = null;
    closeAc();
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
  current = {
    setExecLine(n) {
      execLine = n;
      render();
      if (n) {
        const y = (n - 1) * 19.5;
        if (y < ta.scrollTop || y > ta.scrollTop + ta.clientHeight - 40) ta.scrollTop = Math.max(0, y - 100);
        sync();
      }
    },
  };
  showErr(opts.error || null);
  render();
  ta.focus();
}

export function editorOpen() {
  return modal && !modal.hidden;
}

/** Açık düzenleyicide çalışan (duraklatılan) satırı vurgular. */
export function setEditorExecLine(n) {
  current?.setExecLine(n);
}
