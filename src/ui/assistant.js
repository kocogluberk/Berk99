// Yapay zekâ asistanı paneli (sağ sütun): sohbet, öneri çipleri, araç sonuçları, anahtar girişi.
// İlk açılışta yüklenir. Claude isteği window.devre.assistant köprüsünden gider (masaüstü / Android).
import { runAgent, userMessage } from '../assistant/agent.js';
import { applyTool } from '../assistant/tools.js';
import { mdToHtml } from '../assistant/markdown.js';
import { ICON } from './icons.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

const CHIPS = {
  tr: ['Devrem neden çalışmıyor?', 'Bu devreyi açıkla', 'Koddaki hatayı bul ve düzelt', 'LED yakıp söndüren bir Arduino devresi kur'],
  en: ['Why isn’t my circuit working?', 'Explain this circuit', 'Find and fix the bug in the code', 'Build an Arduino circuit that blinks an LED'],
};
const TX = {
  tr: {
    title: 'Asistan',
    sub: 'Claude · devreni görür, açıklar, düzeltir',
    ph: 'Devren hakkında sor… (Enter: gönder, Shift+Enter: yeni satır)',
    send: 'Gönder',
    stop: 'Durdur',
    reset: 'Yeni sohbet',
    close: 'Kapat',
    thinking: 'Düşünüyor…',
    undo: 'Değişiklikleri geri al',
    undone: 'Geri alındı',
    noBridge: 'Asistan <b>masaüstü</b> ve <b>Android</b> sürümlerinde çalışır (kendi Anthropic API anahtarınla).',
    keyHint: 'Asistan için kendi <b>Anthropic API anahtarın</b> gerekir (console.anthropic.com → API Keys). Fotoğraftan tanıma ile aynı anahtardır; cihazında saklanır, başka yere gönderilmez. Kullanım ücreti anahtarın hesabına yazılır.',
    save: 'Kaydet',
    saved: 'Anahtar kaydedildi.',
    forget: 'anahtarı sil',
    foot: 'Yanıtlar hatalı olabilir; değişiklikler Ctrl+Z ile geri alınır.',
    changes: (n) => `${n} değişiklik`,
    capped: 'Adım sınırına ulaşıldı; devam etmesi için “devam et” yazabilirsin.',
    cut: 'Yanıt uzunluk sınırında kesildi.',
  },
  en: {
    title: 'Assistant',
    sub: 'Claude · sees, explains and fixes your circuit',
    ph: 'Ask about your circuit… (Enter: send, Shift+Enter: new line)',
    send: 'Send',
    stop: 'Stop',
    reset: 'New chat',
    close: 'Close',
    thinking: 'Thinking…',
    undo: 'Undo changes',
    undone: 'Undone',
    noBridge: 'The assistant works in the <b>desktop</b> and <b>Android</b> apps (with your own Anthropic API key).',
    keyHint: 'The assistant needs your own <b>Anthropic API key</b> (console.anthropic.com → API Keys). It is the same key used for photo recognition; it stays on this device. Usage is billed to the key’s account.',
    save: 'Save',
    saved: 'Key saved.',
    forget: 'forget key',
    foot: 'Answers can be wrong; changes can be undone with Ctrl+Z.',
    changes: (n) => `${n} change${n === 1 ? '' : 's'}`,
    capped: 'Step limit reached; type “continue” to let it go on.',
    cut: 'The answer was cut off at the length limit.',
  },
};

/**
 * el: #ai-panel; o: { app (tools arayüzü), summary(), lang(), undo(), toast(m,k), onShow() }
 */
export class AssistantPanel {
  constructor(el, o) {
    this.el = el;
    this.o = o;
    this.messages = [];
    this.busy = false;
    this.signal = null;
    this.bridge = window.devre?.assistant || null;
    this.keyBridge = window.devre?.vision || null;
    this.render();
  }

  get tx() {
    return TX[this.o.lang() === 'en' ? 'en' : 'tr'];
  }

  render() {
    const T = this.tx;
    this.el.innerHTML = `
      <div class="ai-head">
        <div class="ai-title"><span class="ai-spark" aria-hidden="true">✦</span><div><h2>${T.title}</h2><small>${T.sub}</small></div></div>
        <div class="ai-actions"><button type="button" class="ib ai-reset" title="${T.reset}" aria-label="${T.reset}">⟲</button><button type="button" class="ib ai-close" title="${T.close}" aria-label="${T.close}">${ICON.close}</button></div>
      </div>
      <div class="ai-log no-i18n" aria-live="polite"></div>
      <div class="ai-key"></div>
      <div class="ai-chips no-i18n"></div>
      <form class="ai-form">
        <textarea class="ai-input no-i18n" rows="2" placeholder="${T.ph}" aria-label="${T.ph}"></textarea>
        <button type="submit" class="primary small ai-send">${T.send}</button>
      </form>
      <p class="ai-foot hint">${T.foot}</p>`;
    this.log = this.el.querySelector('.ai-log');
    this.input = this.el.querySelector('.ai-input');
    this.sendBtn = this.el.querySelector('.ai-send');
    this.el.querySelector('.ai-close').addEventListener('click', () => this.close());
    this.el.querySelector('.ai-reset').addEventListener('click', () => this.reset());
    this.el.querySelector('.ai-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.busy) this.cancel();
      else this.ask(this.input.value);
    });
    this.input.addEventListener('keydown', (e) => {
      e.stopPropagation(); // sahne kısayolları (R, Del…) yazarken çalışmasın
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        if (!this.busy) this.ask(this.input.value);
      }
    });
    this.renderChips();
    this.renderKey();
  }

  renderChips() {
    const box = this.el.querySelector('.ai-chips');
    box.hidden = this.messages.length > 0;
    const en = this.o.lang() === 'en';
    const chips = [...CHIPS[en ? 'en' : 'tr'], ...(globalThis.__droneShop ? [en ? 'Explain my drone design' : 'Drone tasarımımı açıkla'] : [])];
    box.innerHTML = chips.map((c) => `<button type="button" class="chip">${esc(c)}</button>`).join('');
    box.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => this.ask(b.textContent)));
  }

  async renderKey() {
    const box = this.el.querySelector('.ai-key');
    const T = this.tx;
    if (!this.bridge) {
      box.innerHTML = `<p class="hint">${ICON.robot} ${T.noBridge}</p>`;
      this.setEnabled(false);
      return;
    }
    const has = await this.bridge.hasKey().catch(() => false);
    this.hasKey = has;
    this.setEnabled(has);
    if (has) {
      box.innerHTML = '';
      return;
    }
    box.innerHTML = `<p class="hint">${ICON.key} ${T.keyHint}</p>
      <div class="ai-keyrow"><input type="password" class="ai-keyin" placeholder="sk-ant-…" autocomplete="off" aria-label="API key"/><button type="button" class="small ai-savekey">${T.save}</button></div>`;
    const inp = box.querySelector('.ai-keyin');
    inp.addEventListener('keydown', (e) => e.stopPropagation());
    box.querySelector('.ai-savekey').addEventListener('click', async () => {
      const r = await this.keyBridge?.setKey(inp.value);
      if (!r?.ok) return this.o.toast(r?.message || 'Anahtar kaydedilemedi.', 'bad');
      this.o.toast(T.saved, 'ok');
      this.renderKey();
    });
  }

  setEnabled(on) {
    this.input.disabled = !on;
    this.sendBtn.disabled = !on;
    this.el.querySelectorAll('.ai-chips .chip').forEach((b) => (b.disabled = !on));
  }

  open(prompt) {
    this.o.onShow?.();
    this.el.hidden = false;
    if (prompt) {
      this.input.value = prompt;
      this.input.focus();
      this.input.setSelectionRange(prompt.length, prompt.length);
    } else if (!this.input.disabled) this.input.focus({ preventScroll: true });
  }

  close() {
    this.el.hidden = true;
    this.o.onHide?.();
  }

  reset() {
    if (this.busy) this.cancel();
    this.messages = [];
    this.log.innerHTML = '';
    this.renderChips();
  }

  cancel() {
    if (this.signal) this.signal.cancelled = true;
    this.bridge?.cancel();
  }

  bubble(cls, html) {
    const d = document.createElement('div');
    d.className = `ai-msg ${cls}`;
    d.innerHTML = html;
    this.log.append(d);
    this.log.scrollTop = this.log.scrollHeight;
    return d;
  }

  setBusy(on) {
    this.busy = on;
    this.sendBtn.textContent = on ? this.tx.stop : this.tx.send;
    this.sendBtn.classList.toggle('danger', on);
    this.el.classList.toggle('busy', on);
  }

  async ask(text) {
    const q = String(text ?? '').trim();
    if (!q || this.busy || !this.bridge) return;
    if (!this.hasKey) {
      await this.renderKey();
      if (!this.hasKey) return;
    }
    const T = this.tx;
    this.input.value = '';
    this.el.querySelector('.ai-chips').hidden = true;
    this.bubble('user', esc(q).replace(/\n/g, '<br>'));
    const keep = this.messages.length;
    this.messages.push(userMessage(q, this.o.summary()));
    const card = this.bubble('bot', `<div class="ai-tools"></div><div class="ai-text"><span class="ai-dots">${T.thinking}</span></div>`);
    const toolsBox = card.querySelector('.ai-tools');
    const textBox = card.querySelector('.ai-text');
    let buf = '';
    let raf = 0;
    const paint = () => {
      raf = 0;
      textBox.innerHTML = buf ? mdToHtml(buf) : `<span class="ai-dots">${T.thinking}</span>`;
      const nearEnd = this.log.scrollHeight - this.log.scrollTop - this.log.clientHeight < 120;
      if (nearEnd) this.log.scrollTop = this.log.scrollHeight;
    };
    const queue = () => (raf ||= requestAnimationFrame(paint));
    let changes = 0;
    this.signal = { cancelled: false };
    this.setBusy(true);
    let r;
    try {
      r = await runAgent({
        chat: (body, onDelta) => this.bridge.chat(body, onDelta),
        applyTool: (name, input) => applyTool(this.o.app, name, input),
        messages: this.messages,
        lang: this.o.lang(),
        hooks: {
          signal: this.signal,
          onTurn: (k) => {
            if (k > 0 && buf && !buf.endsWith('\n\n')) buf += '\n\n';
          },
          onText: (d) => {
            buf += d;
            queue();
          },
          onTool: ({ name, result }) => {
            if (result.ok && result.changed) changes++;
            const chip = document.createElement('div');
            chip.className = `ai-tool ${result.ok ? 'ok' : 'bad'}`;
            chip.textContent = `${result.ok ? '✓' : '✕'} ${result.label || name}${result.ok ? '' : ` — ${String(result.text).slice(0, 140)}`}`;
            toolsBox.append(chip);
            this.log.scrollTop = this.log.scrollHeight;
          },
        },
      });
    } catch (e) {
      r = { ok: false, message: e.message || String(e) };
    }
    this.setBusy(false);
    this.signal = null;
    if (raf) cancelAnimationFrame(raf);
    paint();
    if (!r.ok) {
      // başarısız tur geçmişi bozmasın: bu sorudan önceki duruma dön
      if (!changes) this.messages.length = keep;
      if (r.stop === 'nokey' || r.stop === 'auth') this.renderKey();
      if (!buf) textBox.innerHTML = '';
      this.bubble('err', `${ICON.warn} ${esc(r.message)}`);
    } else if (r.stop === 'max_turns') textBox.insertAdjacentHTML('beforeend', `<p class="hint">${T.capped}</p>`);
    else if (r.stop === 'max_tokens') textBox.insertAdjacentHTML('beforeend', `<p class="hint">${T.cut}</p>`);
    if (!buf && r.ok) textBox.innerHTML = '';
    if (changes) {
      const row = document.createElement('div');
      row.className = 'ai-undo';
      row.innerHTML = `<span>${T.changes(changes)}</span><button type="button" class="small link">${ICON.undo} ${T.undo}</button>`;
      row.querySelector('button').addEventListener('click', (e) => {
        for (let i = 0; i < changes; i++) this.o.undo();
        e.currentTarget.disabled = true;
        e.currentTarget.textContent = `✓ ${T.undone}`;
      });
      card.append(row);
    }
    this.log.scrollTop = this.log.scrollHeight;
  }
}
