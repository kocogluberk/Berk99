// "Gerçek karta yükle" penceresi: simülatördeki kodu arduino-cli ile derleyip USB'deki karta yükler,
// ardından gerçek kartın seri çıkışını gösterir. Masaüstü sürümü dışında .ino olarak indirme sunar.
import { prepareSketch, sketchName, BOARD_FQBN } from '../mcu/arduinoExport.js';
import { ICON } from './icons.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
let modal = null;
let unsub = [];

function close() {
  if (!modal) return;
  modal.hidden = true;
  for (const u of unsub) u();
  unsub = [];
  window.devre?.arduino?.monitorStop();
}

function ensureModal() {
  if (modal) return modal;
  modal = document.createElement('div');
  modal.className = 'modal';
  modal.hidden = true;
  document.body.appendChild(modal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal || e.target.closest('.ds-close')) close();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hidden) close();
  });
  return modal;
}

function downloadIno(name, text) {
  const blob = new Blob([text], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${name}.ino`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/**
 * @param c kart bileşeni (uno / nano)
 * @param opts { editCode(c, line), toast(msg, kind), saveFile?(opts) }
 */
export function openUpload(c, opts = {}) {
  const m = ensureModal();
  const api = window.devre?.arduino;
  const info = BOARD_FQBN[c.type];
  const name = sketchName(c.label);
  let cpu = c.type === 'nano' ? 'atmega328' : undefined;
  const prep = () => prepareSketch(c.props.code, c.type, { cpu });
  let P = prep();
  const headerLines = () => P.ino.split('\n').length - String(c.props.code).replace(/\r\n?/g, '\n').split('\n').length;

  m.innerHTML = `<div class="modal-card up-card" role="dialog" aria-modal="true" aria-label="Gerçek karta yükle">
    <div class="modal-head"><h2>${ICON.plug} Gerçek ${esc(info?.name || 'karta')} yükle <span class="muted">${esc(c.label)}</span></h2><button class="ds-close" title="Kapat (Esc)">${ICON.close}</button></div>
    <div class="up-body">
      <div class="up-col">
        <div class="up-checks"></div>
        ${
          api
            ? `<div class="up-row"><label class="pfield">Port<select class="up-port"><option value="">— kart aranıyor —</option></select></label><button type="button" class="small up-refresh" title="Portları yenile" aria-label="Portları yenile">${ICON.reset}</button></div>
               ${info?.cpuOptions ? `<label class="pfield">İşlemci / bootloader<select class="up-cpu">${info.cpuOptions.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select></label>` : ''}
               <div class="up-actions"><button type="button" class="small up-compile">${ICON.flask} Yalnızca derle</button><button type="button" class="primary small up-go">Derle ve yükle</button><button type="button" class="small up-ino">${ICON.save} .ino kaydet</button></div>
               <div class="up-setup hint"></div>`
            : `<p class="hint">Gerçek karta yükleme <b>masaüstü (Windows) sürümünde</b> çalışır. Burada kodu <b>.ino</b> dosyası olarak indirip Arduino IDE ile yükleyebilirsin.</p>
               <div class="up-actions"><button type="button" class="primary small up-ino">${ICON.save} .ino indir</button></div>`
        }
        <details class="up-steps"><summary>Nasıl bağlarım?</summary><ol>
          <li>Kartı USB kablosuyla bilgisayara tak (veri aktaran kablo olmalı).</li>
          <li>Port listesinde kart görünmezse Yenile düğmesine bas. Klon Nano’larda CH340 sürücüsü gerekebilir.</li>
          <li>Simülasyondaki devreyi gerçek breadboard’da aynı pinlerle kur — LED’lere seri direnci unutma!</li>
          <li><b>Derle ve yükle</b>: ilk kullanımda derleyici (~100 MB) bir kez indirilir.</li>
        </ol></details>
      </div>
      <div class="up-col">
        <h3>Çıktı</h3>
        <pre class="up-log" aria-live="polite"></pre>
        ${
          api
            ? `<div class="up-mon" hidden><h3>Gerçek kartın seri monitörü</h3>
            <div class="up-row"><select class="up-baud">${[9600, 19200, 57600, 115200].map((b) => `<option ${b === 9600 ? 'selected' : ''}>${b}</option>`).join('')}</select><button type="button" class="small up-mstart">${ICON.play} Başlat</button><button type="button" class="small up-mstop">${ICON.stop} Durdur</button></div>
            <pre class="up-serial"></pre>
            <div class="up-row"><input type="text" class="up-sin" placeholder="Karta gönder…" /><button type="button" class="small up-send">Gönder</button></div></div>`
            : ''
        }
      </div>
    </div></div>`;
  m.hidden = false;
  const $ = (s) => m.querySelector(s);
  const logEl = $('.up-log');
  const addLog = (l) => {
    logEl.textContent += `${l}\n`;
    logEl.scrollTop = logEl.scrollHeight;
  };

  const renderChecks = () => {
    P = prep();
    const items = [
      ...P.errors.map((t) => `<li class="no">✗ ${esc(t)}</li>`),
      ...P.warnings.map((t) => `<li class="warn">${ICON.warn} ${esc(t)}</li>`),
      P.libs.length ? `<li>${ICON.book} Kurulacak kütüphaneler: ${P.libs.map(esc).join(', ')}</li>` : '<li class="ok">✓ Ek kütüphane gerekmiyor.</li>',
      P.ino !== c.props.code ? '<li class="ok">✓ Gerekli <code>#include</code> satırları eklenecek.</li>' : '',
    ];
    $('.up-checks').innerHTML = `<ul class="ch-checks">${items.join('')}</ul>`;
    m.querySelectorAll('.up-go, .up-compile').forEach((b) => (b.disabled = P.errors.length > 0));
  };
  renderChecks();

  $('.up-ino').onclick = async () => {
    P = prep();
    if (window.devre?.saveFile) await window.devre.saveFile({ data: P.ino, defaultPath: `${name}.ino`, title: '.ino kaydet', filters: [{ name: 'Arduino çizimi', extensions: ['ino'] }] });
    else downloadIno(name, P.ino);
  };
  if (!api) return;

  unsub.push(api.onLog(addLog));
  const portSel = $('.up-port');
  const refresh = async () => {
    portSel.innerHTML = '<option value="">— aranıyor… —</option>';
    const ports = await api.ports();
    if (!ports.length) {
      portSel.innerHTML = '<option value="">Kart bulunamadı — USB’ye tak ve yenile</option>';
      return;
    }
    portSel.innerHTML = ports.map((p) => `<option value="${esc(p.address)}">${esc(p.label)}${p.board ? ` — ${esc(p.board)}` : ''}</option>`).join('');
    const match = ports.find((p) => p.fqbn && p.fqbn.startsWith(P.fqbn?.split(':cpu')[0] || '___'));
    if (match) portSel.value = match.address;
  };
  $('.up-refresh').onclick = refresh;
  $('.up-cpu')?.addEventListener('change', (e) => {
    cpu = e.target.value;
    renderChecks();
  });

  const setupInfo = $('.up-setup');
  api.status().then((s) => {
    if (s.cli && s.core) setupInfo.textContent = `Derleyici hazır (${s.cli === 'own' ? 'Arcyra' : 'bilgisayardaki Arduino IDE'}).`;
    else setupInfo.textContent = 'İlk yüklemede derleyici ve Arduino AVR paketi indirilecek (~100 MB, bir kez). İnternet bağlantısı gerekir.';
    if (s.cli) refresh();
    else portSel.innerHTML = '<option value="">Önce derleyici kurulacak — “Derle ve yükle”</option>';
  });

  const go = async (compileOnly) => {
    P = prep();
    const port = portSel.value;
    if (!compileOnly && !port) {
      // derleyici yoksa önce kur, sonra portları ara
      const st = await api.status();
      if (!st.cli || !st.core) {
        addLog('Derleyici kuruluyor…');
        const r = await api.setup();
        if (!r.ok) return opts.toast?.(`Kurulum başarısız: ${r.message}`, 'bad');
        await refresh();
      }
      if (!portSel.value) return opts.toast?.('Kart bulunamadı: USB’ye tak, listeyi yenile ve portu seç.', 'bad');
    }
    m.querySelectorAll('.up-go, .up-compile').forEach((b) => (b.disabled = true));
    logEl.textContent = '';
    const r = await api.upload({ ino: P.ino, name, fqbn: P.fqbn, core: P.core, libs: P.libs, port: portSel.value, compileOnly });
    m.querySelectorAll('.up-go, .up-compile').forEach((b) => (b.disabled = P.errors.length > 0));
    if (r.ok) {
      const sz = r.size ? ` (${r.size.bytes} bayt, belleğin %${r.size.pct}’i)` : '';
      addLog(compileOnly ? `✓ Derleme başarılı${sz}.` : `✓ Kart programlandı${sz}.`);
      opts.toast?.(compileOnly ? '✓ Kod gerçek derleyiciden geçti.' : 'Program gerçek karta yüklendi!', 'ok');
      if (!compileOnly) {
        $('.up-mon').hidden = false;
        startMon();
      }
    } else {
      if (r.errors?.length) {
        const off = headerLines();
        addLog('— Derleme hataları (simülatördeki satır numaralarıyla) —');
        for (const e of r.errors) addLog(`satır ${Math.max(1, e.line - off)}: ${e.message}`);
        const first = r.errors[0];
        opts.toast?.(`Derleme hatası, satır ${Math.max(1, first.line - off)}: ${first.message}`, 'bad');
      } else opts.toast?.(r.message || 'Başarısız', 'bad');
    }
  };
  $('.up-go').onclick = () => go(false);
  $('.up-compile').onclick = () => go(true);

  // gerçek kartın seri monitörü
  const serEl = $('.up-serial');
  unsub.push(
    api.onSerial((l) => {
      if (l == null) return;
      serEl.textContent += `${l}\n`;
      if (serEl.textContent.length > 20000) serEl.textContent = serEl.textContent.slice(-15000);
      serEl.scrollTop = serEl.scrollHeight;
    }),
  );
  const startMon = async () => {
    try {
      await api.monitorStart({ port: portSel.value, baud: Number($('.up-baud').value) });
      serEl.textContent = '';
    } catch (e) {
      opts.toast?.(`Seri monitör açılamadı: ${e.message}`, 'bad');
    }
  };
  $('.up-mstart').onclick = startMon;
  $('.up-mstop').onclick = () => api.monitorStop();
  const send = () => {
    const inp = $('.up-sin');
    api.monitorSend(`${inp.value}\n`);
    inp.value = '';
  };
  $('.up-send').onclick = send;
  $('.up-sin').addEventListener('keydown', (e) => e.key === 'Enter' && send());
}
