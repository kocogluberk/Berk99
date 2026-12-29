// Kod bölmesi: aynı program iki biçimde — bloklar ve C kodu. Robot penceresi ile drone görevi aynı bölmeyi kullanır.
// Bloklardan C üretilir; C elle değiştirilirse ayrı bir kopya olarak saklanır, bloklar silinmez.
import { BlockEditor, blockPath } from './block-editor.js';
import { blockAtLine, generate, lint } from '../blockcode/gen.js';
import { cleanProgram, emptyProgram } from '../blockcode/blocks.js';
import { attachComplete } from './code-complete.js';
import { highlight as hlC } from './editor.js';
import { ICON } from './icons.js';
import { t } from '../i18n.js';


export class CodePane {
  /**
   * @param o {
   *   target:'robot'|'drone', profile, state:{mode,prog,own}, only?, starter():program,
   *   original?: string (projenin ya da görevin kendi kodu), highlight?, completions?,
   *   onChange(state, code), onRun(code, state), runLabel?, blocksOnly?
   * }
   */
  constructor(host, o) {
    this.host = host;
    this.o = o;
    this.S = { mode: 'blok', prog: null, own: null, ...o.state };
    this.S.prog = cleanProgram(this.S.prog, o.target);
    host.innerHTML = `<div class="cp">
      <div class="cp-head">
        <div class="seg2 cp-seg" role="group" aria-label="${t('Kodlama biçimi')}">
          <button type="button" data-m="blok">${ICON.parts} ${t('Blok')}</button>
          <button type="button" data-m="kod">${ICON.code} ${t('C kodu')}</button>
        </div>
        <span class="cp-sp"></span>
        <button type="button" class="cp-regen" hidden title="${t('C kodunu bloklardan yeniden üret')}">${ICON.reset} ${t('Bloklardan üret')}</button>
        <button type="button" class="cp-orig" hidden>${ICON.undo} ${o.target === 'drone' ? t('Örnek kod') : t('Projenin kodu')}</button>
      </div>
      <div class="cp-body">
        <div class="cp-blocks"></div>
        <div class="cp-text">
          <div class="ed-wrap"><div class="ed-hl" aria-hidden="true"></div><pre class="ed-code" aria-hidden="true"></pre><textarea class="ed-text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="${t('C kodu')}"></textarea></div>
        </div>
      </div>
      <details class="cp-c"><summary>${t('Bu blokların C karşılığı')}</summary><pre class="cp-gen no-i18n"></pre></details>
      <p class="cp-msg" role="status" hidden></p>
      <div class="cp-foot"><button type="button" class="primary cp-run">${ICON.play} <span>${o.runLabel || t('Yükle ve çalıştır')}</span></button></div>
      <div class="cp-serial" hidden><div class="cp-serial-h">${ICON.chart} ${t('Seri ekran')}</div><pre class="no-i18n"></pre></div>
    </div>`;
    this.$ = (s) => host.querySelector(s);
    this.ed = new BlockEditor(this.$('.cp-blocks'), {
      target: o.target,
      profile: o.profile,
      program: this.S.prog || emptyProgram(o.target),
      only: o.only,
      onChange: (p) => {
        this.S.prog = p;
        this._regen();
        this._changed();
      },
    });
    this.ed.root.addEventListener('pointerup', () => setTimeout(() => this._markC(), 0));
    this.ta = this.$('.ed-text');
    this.ta.oninput = () => {
      this.S.own = this.ta.value;
      this._paint();
      this._heads();
      this._changed();
    };
    this.ta.onscroll = () => (this._paint(), this.ac?.place());
    if (o.completions) this.ac = attachComplete(this.ta, () => this.ta.oninput(), o.completions);
    this.ta.onkeydown = (e) => {
      if (this.ac?.key(e)) return;
      if (e.key === 'Tab') {
        e.preventDefault();
        this.ta.setRangeText('  ', this.ta.selectionStart, this.ta.selectionEnd, 'end');
        this.ta.oninput();
      } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        this.run();
      }
    };
    this.$('.cp-seg').onclick = (e) => {
      const m = e.target.closest('button')?.dataset.m;
      if (m) this.setMode(m);
    };
    this.$('.cp-run').onclick = () => this.run();
    this.$('.cp-regen').onclick = () => {
      this.S.own = null;
      this._fillText();
      this._heads();
      this._changed();
    };
    this.$('.cp-orig').onclick = () => {
      this.S.own = o.original;
      this.S.mode = 'kod';
      this._show();
      this._changed();
    };
    this.$('.cp-c').addEventListener('toggle', () => this._markC());
    this._show();
  }

  destroy() {
    this.ed.destroy();
    document.querySelectorAll('body > .dw-ac').forEach((b) => b.remove());
    this.host.innerHTML = '';
  }

  get code() {
    return this.S.mode === 'kod' && this.S.own != null ? this.S.own : this._gen().code;
  }

  get state() {
    return { mode: this.S.mode, prog: this.S.prog, own: this.S.own };
  }

  _gen() {
    if (!this.res) this.res = generate((this._genProg = this.S.prog || emptyProgram(this.o.target)), this.o.profile);
    return this.res;
  }

  /** Dışarıdan durum yükle (okul adımı, çözüm, başka devre). */
  load(state, { profile, only, original } = {}) {
    if (profile !== undefined) this.o.profile = profile;
    if (only !== undefined) this.o.only = only;
    if (original !== undefined) this.o.original = original;
    this.S = { mode: 'blok', prog: null, own: null, ...state };
    this.S.prog = cleanProgram(this.S.prog, this.o.target);
    this.ed.profile = this.o.profile;
    this.ed.only = this.o.only || null;
    this.ed.setProgram(this.S.prog || emptyProgram(this.o.target));
    this.ed.renderPalette();
    this.error(null);
    this.running = null;
    this._show();
  }

  setProfile(p) {
    if (JSON.stringify(p) === JSON.stringify(this.o.profile)) return;
    this.o.profile = p;
    this.res = null;
    this.ed.setProfile(p);
    this._show();
  }

  setMode(m) {
    if (m === this.S.mode) return;
    // bloklara ilk geçiş: elle yazılmış C bloklara çevrilemez, devreye uygun bir örnekle başla
    if (m === 'blok' && !this.S.prog) {
      this.S.prog = this.o.starter?.() || emptyProgram(this.o.target);
      this.ed.setProgram(this.S.prog);
      this.S.prog = this.ed.program;
      this.note(t('Bloklar için hazır bir başlangıç programı kondu. Elle yazılmış kod “C kodu” bölümünde duruyor.'));
    }
    this.S.mode = m;
    this._show();
    this._changed();
  }

  _changed() {
    this.o.onChange?.(this.state, this.code);
  }

  _regen() {
    this.res = null;
    const g = this._gen();
    this._renderGen(g);
    if (this.S.mode === 'kod') this._fillText();
    this._heads();
  }

  _renderGen(g) {
    const hl = (this.o.highlight || ((c) => hlC(c, 'c')))(g.code);
    this.$('.cp-gen').innerHTML = splitLines(hl).map((l, i) => `<span class="ln" data-n="${i + 1}">${l || ' '}</span>`).join('');
    this._markC();
  }

  /** Seçili bloğun C satırlarını işaretle. */
  _markC() {
    const pre = this.$('.cp-gen');
    pre.querySelectorAll('.on').forEach((x) => x.classList.remove('on'));
    if (!this.$('.cp-c').open || !this.ed.sel) return;
    const path = blockPath(this.ed.prog, this.ed.sel);
    const g = this._gen();
    const m = g.lines.find((l) => blockPath(this._genProg, g.order[l.id]) === path);
    if (!m) return;
    let first = null;
    for (let n = m.from; n <= m.to; n++) {
      const e = pre.children[n - 1];
      e?.classList.add('on');
      first ||= e;
    }
    if (first) pre.scrollTop = Math.max(0, first.offsetTop - pre.clientHeight / 2);
  }

  _fillText() {
    this.ta.value = this.S.own ?? this._gen().code;
    this._paint();
  }

  _paint() {
    const pre = this.$('.ed-code');
    pre.innerHTML = (this.o.highlight || ((c) => hlC(c, 'c')))(this.ta.value);
    pre.scrollTop = this.ta.scrollTop;
    pre.scrollLeft = this.ta.scrollLeft;
    this.$('.ed-hl').style.transform = `translateY(${-this.ta.scrollTop}px)`;
  }

  _heads() {
    const kod = this.S.mode === 'kod';
    this.$('.cp-regen').hidden = !(kod && this.S.own != null && this.S.prog);
    this.$('.cp-orig').hidden = !this.o.original || this.S.own === this.o.original;
  }

  _show() {
    const kod = this.S.mode === 'kod';
    this.host.querySelectorAll('.cp-seg button').forEach((b) => {
      b.classList.toggle('on', b.dataset.m === this.S.mode);
      b.setAttribute('aria-pressed', b.dataset.m === this.S.mode);
    });
    this.$('.cp-blocks').hidden = kod;
    this.$('.cp-text').hidden = !kod;
    this.$('.cp-c').hidden = kod;
    this.res = null;
    if (kod) this._fillText();
    else this._renderGen(this._gen());
    this._heads();
  }

  note(msg, kind = '') {
    const m = this.$('.cp-msg');
    m.hidden = !msg;
    m.className = `cp-msg ${kind}`;
    m.textContent = msg || '';
  }

  run() {
    const code = this.code;
    if (this.S.mode === 'blok') {
      const L = lint(this.S.prog || emptyProgram(this.o.target));
      const g = this._gen();
      if (L.length) this.note(t(L[0].m), 'warn');
      else if (g.warn.length) this.note(t('Bazı bloklar için gereken parça devrede yok; o bloklar etkisiz kalır.'), 'warn');
      else this.note('');
    } else this.note('');
    this.error(null);
    this.running = code;
    this.o.onRun?.(code, this.state);
  }

  /** Çalışma hatası: C satırı ve varsa bloğu işaretlenir. */
  error(err) {
    const hl = this.$('.ed-hl');
    const key = err ? `${err.line}|${err.message}` : '';
    if (key === this._errKey) return;
    this._errKey = key;
    hl.innerHTML = '';
    this.host.querySelectorAll('.bk-b.err').forEach((b) => b.classList.remove('err'));
    if (!err) return;
    this.note(`${t('Hata')}${err.line ? ` (${t('satır')} ${err.line})` : ''}: ${err.message}`, 'bad');
    if (err.line) hl.innerHTML = `<i class="err" style="top:${(err.line - 1) * 1.5}em"></i>`;
    if (this.S.mode === 'blok' && err.line) {
      const b = blockAtLine(this._gen(), err.line);
      const p = b && blockPath(this._genProg, b);
      if (p) this.host.querySelector(`.bk-b[data-p="${p}"]`)?.classList.add('err');
    }
  }

  /** C kodunda satır aralığını göster (rehberdeki “Kodda göster”). */
  showLines(from, to) {
    if (this.S.mode !== 'kod') this.setMode('kod');
    const lh = parseFloat(getComputedStyle(this.ta).lineHeight) || 19.5;
    this.ta.scrollTop = Math.max(0, (from - 3) * lh);
    this._paint();
    const L = this.ta.value.split('\n');
    const a = L.slice(0, from - 1).join('\n').length + (from > 1 ? 1 : 0);
    this.ta.focus({ preventScroll: true });
    this.ta.setSelectionRange(a, a + L.slice(from - 1, to).join('\n').length);
  }

  /** O an çalışan C satırı (yalnız yüklü kod ekrandakiyle aynıysa). */
  exec(line) {
    if (!line || this.running == null || this.running !== this.code) return this.ed.setActive(null);
    if (this.S.mode === 'blok') {
      const b = blockAtLine(this._gen(), line);
      if (b) this.ed.setActive(blockPath(this._genProg, b));
    }
  }

  serial(lines) {
    const box = this.$('.cp-serial');
    const txt = lines.slice(-60).join('\n');
    if (txt === this._ser) return;
    this._ser = txt;
    box.hidden = !txt;
    const pre = box.querySelector('pre');
    pre.textContent = txt;
    pre.scrollTop = pre.scrollHeight;
  }
}

/** Renklendirilmiş HTML'i satırlara böl (birden çok satıra yayılan etiketler her satırda yeniden açılır). */
function splitLines(html) {
  const out = [];
  let open = '';
  for (const line of html.split('\n')) {
    let l = open + line;
    const opens = [...line.matchAll(/<span[^>]*>|<\/span>/g)];
    for (const m of opens) open = m[0] === '</span>' ? '' : m[0];
    if (open) l += '</span>';
    out.push(l);
  }
  return out;
}

