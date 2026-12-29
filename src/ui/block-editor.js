// Blok düzenleyici: sürükle-bırak ya da dokunarak program kurma (robot ve drone). Üretilen C kodu src/blockcode/gen.js'te.
// Deyim blokları sürüklenir; sayı ve koşul yuvaları dokununca açılan listeden doldurulur (dokunmatikte küçük parçayı
// sürüklemekten kolay). Çalışan satırın bloğu setActive() ile parlar.
import { BLOCKS, CATS, CAT_ORDER, emptyProgram, make, usable } from '../blockcode/blocks.js';
import { ICON } from './icons.js';
import { t, lang } from '../i18n.js';
import './blockcode.css';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
};
const clone = (o) => JSON.parse(JSON.stringify(o));
const isEn = () => lang() === 'en';

export class BlockEditor {
  /** @param o { target:'robot'|'drone', profile, program, only?: string[] (izinli bloklar), onChange(program) } */
  constructor(host, o) {
    this.o = o;
    this.target = o.target;
    this.profile = o.profile || null;
    this.prog = o.program ? clone(o.program) : emptyProgram(o.target);
    this.only = o.only || null;
    this.sel = null;
    this.undoS = [];
    this.redoS = [];
    this.els = new Map(); // blok → öğe
    host.innerHTML = '';
    this.root = el('div', 'bk');
    this.root.innerHTML = `
      <div class="bk-side">
        <div class="bk-cats" role="tablist" aria-label="${t('Blok türleri')}"></div>
        <div class="bk-pal"></div>
      </div>
      <div class="bk-main">
        <div class="bk-tools" role="toolbar" aria-label="${t('Blok araçları')}">
          <button type="button" class="icon" data-a="undo" title="${t('Geri al')} (Ctrl+Z)" aria-label="${t('Geri al')}">${ICON.undo}</button>
          <button type="button" class="icon" data-a="redo" title="${t('Yinele')} (Ctrl+Y)" aria-label="${t('Yinele')}">${ICON.redo}</button>
          <span class="bk-sp"></span>
          <button type="button" class="icon" data-a="up" title="${t('Yukarı taşı')}" aria-label="${t('Yukarı taşı')}">${ICON.up}</button>
          <button type="button" class="icon" data-a="down" title="${t('Aşağı taşı')}" aria-label="${t('Aşağı taşı')}">${ICON.down}</button>
          <button type="button" class="icon" data-a="dup" title="${t('Çoğalt')}" aria-label="${t('Çoğalt')}">${ICON.copy}</button>
          <button type="button" class="icon" data-a="del" title="${t('Sil')} (Delete)" aria-label="${t('Sil')}">${ICON.trash}</button>
        </div>
        <div class="bk-ws"></div>
      </div>
      <div class="bk-menu" hidden></div>`;
    host.appendChild(this.root);
    this.$ = (s) => this.root.querySelector(s);
    this.cat = CAT_ORDER[this.target][0];
    this.$('.bk-tools').onclick = (e) => {
      const a = e.target.closest('button')?.dataset.a;
      if (a) this.act(a);
    };
    this._down = (e) => this._pointerDown(e);
    this.root.addEventListener('pointerdown', this._down);
    this.root.addEventListener('keydown', (e) => this._key(e));
    // dokunmatikte sürükleme başladıktan sonra sayfa kaymasın
    this.root.addEventListener('touchmove', (e) => this.drag?.on && e.preventDefault(), { passive: false });
    this._out = (e) => {
      if (!this.$('.bk-menu').hidden && !e.target.closest('.bk-menu') && !e.target.closest('.bk-slot')) this._closeMenu();
    };
    document.addEventListener('pointerdown', this._out);
    this.renderPalette();
    this.render();
  }

  destroy() {
    document.removeEventListener('pointerdown', this._out);
    this.root.remove();
  }

  get program() {
    return clone(this.prog);
  }

  /** Programı değiştir (geçmiş sıfırlanır). */
  setProgram(p, { keep = false } = {}) {
    if (keep) this._snap();
    else {
      this.undoS = [];
      this.redoS = [];
    }
    this.prog = p ? clone(p) : emptyProgram(this.target);
    this.sel = null;
    this.render();
    if (keep) this.o.onChange?.(this.program);
  }

  setProfile(p) {
    this.profile = p;
    this.renderPalette();
    this.render();
  }

  setOnly(list) {
    this.only = list || null;
    this.renderPalette();
  }

  /** Şu an çalışan blok (order[] içindeki nesne bu düzenleyicinin nesnesi değilse yol ile bulunur). */
  setActive(path) {
    const key = path || null;
    if (key === this._act) return;
    this._act = key;
    this.root.querySelector('.bk-b.run')?.classList.remove('run');
    if (key) this.root.querySelector(`.bk-b[data-p="${key}"]`)?.classList.add('run');
  }

  defs() {
    return BLOCKS[this.target];
  }

  label(d) {
    return isEn() ? d.en : d.label;
  }

  // ---------------------------------------------------------------- palet

  renderPalette() {
    const cats = CAT_ORDER[this.target].filter((c) => !this.only || c === 'bloklarim' || Object.entries(this.defs()).some(([k, d]) => d.cat === c && this.only.includes(k)));
    const vis = cats.filter((c) => c !== 'bloklarim' || !this.only || this.only.includes('cagir'));
    if (!vis.includes(this.cat)) this.cat = vis[0];
    const host = this.$('.bk-cats');
    host.innerHTML = vis.map((c) => `<button type="button" role="tab" aria-selected="${c === this.cat}" data-c="${c}" style="--c:${CATS[c].color}"><i></i>${esc(isEn() ? CATS[c].en : CATS[c].name)}</button>`).join('');
    host.querySelectorAll('button').forEach((b) => (b.onclick = () => {
      this.cat = b.dataset.c;
      this.renderPalette();
    }));
    const pal = this.$('.bk-pal');
    pal.innerHTML = '';
    const items = Object.entries(this.defs()).filter(([k, d]) => d.cat === this.cat && (!this.only || this.only.includes(k)));
    for (const [k, d] of items) {
      if (k === 'cagir') continue;
      const ok = usable(d, this.profile);
      const b = el('button', `bk-p ${d.kind}${ok ? '' : ' off'}`, this._labelText(d));
      b.type = 'button';
      b.dataset.t = k;
      b.style.setProperty('--c', CATS[d.cat].color);
      const val = d.kind === 'num' || d.kind === 'bool';
      b.title = !ok ? t('Bu blok için gereken parça devrede yok.') : val ? t('Değer bloğu: bir yuvaya dokununca açılan listeden seçilir.') : t('Sürükle ya da dokun: programa eklenir.');
      pal.appendChild(b);
    }
    if (this.cat === 'bloklarim') {
      for (const f of this.prog.fns || []) {
        const b = el('button', 'bk-p stmt', esc(f.name));
        b.type = 'button';
        b.dataset.t = 'cagir';
        b.dataset.f = f.name;
        b.style.setProperty('--c', CATS.bloklarim.color);
        pal.appendChild(b);
      }
      const add = el('button', 'bk-new', `${ICON.plus} ${t('Kendi bloğunu yap')}`);
      add.type = 'button';
      add.onclick = (e) => this._ask(add, t('Bloğun adı'), t('köşeyi dön'), (name) => this._addFn(name)) || e.stopPropagation();
      pal.appendChild(add);
      pal.appendChild(el('p', 'bk-hint', t('Sık yaptığın işi bir bloğa topla: “köşeyi dön” gibi. Programın her yerinde kullanılır.')));
    }
  }

  /** Palet yazısı: girişler varsayılan değerleriyle kutucuk olarak görünür. */
  _labelText(d) {
    return this.label(d).split(/(\{\w+\})/).map((p) => {
      const m = /^\{(\w+)\}$/.exec(p);
      if (!m) return esc(p);
      const s = d.args[m[1]];
      if (!s) return '';
      if (s.type === 'opt') return `<u>${esc(this._opt(s, s.def))}</u>`;
      if (s.type === 'bool') return '<u class="q"></u>';
      if (s.type === 'var') return '<u>x</u>';
      return `<u>${esc(String(s.def ?? 0).replace('.', isEn() ? '.' : ','))}</u>`;
    }).join('');
  }

  _opt(s, v) {
    const o = s.opts.find((x) => x[0] === v) || s.opts[0];
    return (isEn() && o[2]) || o[1];
  }

  // ---------------------------------------------------------------- çalışma alanı

  render() {
    const ws = this.$('.bk-ws');
    const top = ws.scrollTop;
    ws.innerHTML = '';
    this.els.clear();
    const stack = (key, title, sub, list, fn) => {
      const s = el('section', 'bk-stack');
      s.dataset.s = key;
      const h = el('header', '', `<b>${esc(title)}</b><small>${esc(sub)}</small>`);
      if (fn) {
        const x = el('button', 'icon', ICON.trash);
        x.type = 'button';
        x.title = t('Bu bloğu kaldır');
        x.setAttribute('aria-label', x.title);
        x.onclick = () => this._delFn(fn);
        h.appendChild(x);
      }
      s.append(h, this._list(list, key));
      ws.appendChild(s);
    };
    stack('start', t('Başlangıçta bir kez'), 'setup()', this.prog.start);
    stack('loop', t('Sürekli tekrarla'), 'loop()', this.prog.loop);
    (this.prog.fns || []).forEach((f, i) => stack(`f${i}`, f.name, t('kendi bloğun'), f.body, f));
    ws.scrollTop = top;
    this._syncTools();
    if (this._act) {
      const a = this._act;
      this._act = null;
      this.setActive(a);
    }
  }

  _list(list, path) {
    const ul = el('div', 'bk-list');
    ul._list = list;
    list.forEach((b, i) => ul.appendChild(this._block(b, `${path}.${i}`)));
    if (!list.length) ul.appendChild(el('p', 'bk-empty', path.includes('.') ? t('buraya blok bırak') : t('Bir bloğa dokun ya da buraya sürükle.')));
    return ul;
  }

  _block(b, path) {
    const d = this.defs()[b.t];
    const e = el('div', `bk-b ${d ? d.kind : 'stmt'}`);
    e._b = b;
    e.dataset.p = path;
    e.tabIndex = 0;
    this.els.set(b, e);
    if (!d) {
      e.textContent = t('Bilinmeyen blok');
      return e;
    }
    e.style.setProperty('--c', CATS[d.cat].color);
    if (!usable(d, this.profile)) {
      e.classList.add('off');
      e.title = t('Bu blok için gereken parça devrede yok.');
    }
    if (b === this.sel) e.classList.add('sel');
    const row = el('div', 'bk-row');
    this._fill(row, b, d);
    e.appendChild(row);
    if (b.b) e.appendChild(this._list(b.b, `${path}.b`));
    if (b.e) {
      e.appendChild(el('div', 'bk-row bk-else', esc(isEn() ? d.elsEn : d.els)));
      e.appendChild(this._list(b.e, `${path}.e`));
    }
    if (b.b) e.appendChild(el('div', 'bk-foot'));
    return e;
  }

  /** Blok yazısını ve giriş yuvalarını doldur. */
  _fill(row, b, d) {
    for (const p of this.label(d).split(/(\{\w+\})/)) {
      const m = /^\{(\w+)\}$/.exec(p);
      if (!m) {
        if (p.trim()) row.appendChild(el('span', '', esc(p.trim())));
        continue;
      }
      row.appendChild(this._slot(b, m[1], d.args[m[1]]));
    }
  }

  _slot(b, k, s) {
    const v = b.a[k];
    const set = (x, { render = true } = {}) => {
      this._snap();
      b.a[k] = x;
      if (render) this.render();
      this._changed();
    };
    if (s.type === 'opt') {
      const e = el('select', 'bk-sel', s.opts.map((o) => `<option value="${esc(o[0])}">${esc((isEn() && o[2]) || o[1])}</option>`).join(''));
      e.value = v ?? s.def;
      e.onchange = () => set(e.value, { render: false });
      return e;
    }
    if (s.type === 'text') {
      const e = el('input', 'bk-txt');
      e.type = 'text';
      e.value = v ?? '';
      e.maxLength = 40;
      const fit = () => (e.style.width = `${Math.max(4, Math.min(22, e.value.length + 2))}ch`);
      fit();
      e.oninput = () => {
        this._snapOnce(e);
        b.a[k] = e.value;
        fit();
        this._changed();
      };
      return e;
    }
    if (s.type === 'var' || s.type === 'fn') {
      const names = s.type === 'var' ? this._vars(v) : (this.prog.fns || []).map((f) => f.name);
      const e = el('select', 'bk-sel', names.map((n) => `<option>${esc(n)}</option>`).join('') + (s.type === 'var' ? `<option value="\u0001">＋ ${t('yeni değişken…')}</option>` : ''));
      e.value = v;
      e.onchange = () => {
        if (e.value !== '\u0001') return set(e.value, { render: false });
        e.value = v;
        this._ask(e, t('Değişkenin adı'), t('hız'), (name) => {
          if (!this.prog.vars.includes(name)) this.prog.vars.push(name);
          set(name);
        });
      };
      return e;
    }
    const wrap = el('span', `bk-slot ${s.type}`);
    if (v && typeof v === 'object') {
      const vd = this.defs()[v.t];
      const chip = el('span', `bk-v ${vd?.kind || 'num'}`);
      chip.style.setProperty('--c', CATS[vd?.cat]?.color || '#475569');
      if (vd) this._fill(chip, v, vd);
      const more = el('button', 'bk-car', ICON.chev);
      more.type = 'button';
      more.title = t('Değiştir ya da kaldır');
      more.setAttribute('aria-label', more.title);
      more.onclick = (e) => (e.stopPropagation(), this._valueMenu(more, s, v, set));
      chip.appendChild(more);
      wrap.appendChild(chip);
      return wrap;
    }
    if (s.type === 'bool') {
      const c = el('button', 'bk-cond', `${t('koşul seç')} ${ICON.chev}`);
      c.type = 'button';
      c.onclick = (e) => (e.stopPropagation(), this._valueMenu(c, s, v, set));
      wrap.appendChild(c);
      return wrap;
    }
    const inp = el('input', 'bk-num');
    inp.type = 'text';
    inp.inputMode = 'decimal';
    inp.autocomplete = 'off';
    const show = (x) => (isEn() ? String(x ?? 0) : String(x ?? 0).replace('.', ','));
    inp.value = show(v);
    const fit = () => (inp.style.width = `${Math.max(3, inp.value.length + 1.5)}ch`);
    fit();
    const read = () => {
      const x = Number(inp.value.replace(',', '.').trim());
      return inp.value.trim() !== '' && Number.isFinite(x) ? x : null;
    };
    inp.oninput = () => {
      fit();
      const x = read();
      inp.classList.toggle('bad', x == null);
      if (x == null) return;
      this._snapOnce(inp);
      b.a[k] = x;
      this._changed();
    };
    inp.onblur = () => {
      let x = read() ?? b.a[k] ?? s.def ?? 0;
      if (s.min != null) x = Math.max(s.min, x);
      if (s.max != null) x = Math.min(s.max, x);
      inp.classList.remove('bad');
      inp.value = show(x);
      fit();
      if (x !== b.a[k]) {
        b.a[k] = x;
        this._changed();
      }
    };
    inp.onkeydown = (e) => {
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && read() != null) {
        e.preventDefault();
        e.stopPropagation();
        const st = (s.step || 1) * (e.key === 'ArrowUp' ? 1 : -1);
        inp.value = show(Math.round((read() + st) * 1000) / 1000);
        inp.oninput();
      } else if (e.key === 'Enter') inp.blur();
    };
    const more = el('button', 'bk-car', ICON.chev);
    more.type = 'button';
    more.title = t('Sayı yerine sensör, değişken ya da işlem koy');
    more.setAttribute('aria-label', more.title);
    more.onclick = (e) => (e.stopPropagation(), this._valueMenu(more, s, v, set));
    wrap.append(inp, more);
    return wrap;
  }

  _vars(also) {
    const L = [...(this.prog.vars || [])];
    if (also && !L.includes(also)) L.push(also);
    if (!L.length) L.push('x');
    return L;
  }

  // ---------------------------------------------------------------- açılır listeler

  _place(menu, anchor) {
    menu.hidden = false;
    const r = anchor.getBoundingClientRect();
    const o = this.root.getBoundingClientRect();
    const w = menu.offsetWidth;
    const h = menu.offsetHeight;
    menu.style.left = `${Math.max(4, Math.min(r.left - o.left - 8, o.width - w - 4))}px`;
    const below = r.bottom - o.top + 4;
    menu.style.top = `${below + h <= o.height - 4 ? below : Math.max(4, r.top - o.top - h - 4)}px`;
  }

  _closeMenu() {
    this.$('.bk-menu').hidden = true;
  }

  /** Sayı/koşul yuvası için blok listesi. */
  _valueMenu(anchor, s, cur, set) {
    const m = this.$('.bk-menu');
    const kind = s.type === 'bool' ? 'bool' : 'num';
    const groups = new Map();
    for (const [k, d] of Object.entries(this.defs())) {
      if (d.kind !== kind || (this.only && !this.only.includes(k))) continue;
      if (!groups.has(d.cat)) groups.set(d.cat, []);
      groups.get(d.cat).push([k, d]);
    }
    let html = '';
    if (cur && typeof cur === 'object') html += `<button type="button" data-x="1">${ICON.close} ${kind === 'bool' ? t('Koşulu kaldır') : t('Yalnız sayı yaz')}</button>`;
    for (const [cat, list] of groups) {
      const rows = cat === 'degisken' ? this._vars().map((n) => `<button type="button" data-k="deger" data-v="${esc(n)}" style="--c:${CATS[cat].color}"><i></i>${esc(n)}</button>`).join('') : list.map(([k, d]) => {
        const ok = usable(d, this.profile);
        return `<button type="button" data-k="${k}" class="${ok ? '' : 'off'}" style="--c:${CATS[cat].color}"${ok ? '' : ` title="${t('Bu blok için gereken parça devrede yok.')}"`}><i></i><span>${this._labelText(d)}</span></button>`;
      }).join('');
      html += `<h5>${esc(isEn() ? CATS[cat].en : CATS[cat].name)}</h5>${rows}`;
    }
    m.innerHTML = html;
    m.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      this._closeMenu();
      if (b.dataset.x) return set(kind === 'bool' ? null : s.def ?? 0);
      const nv = make(this.target, b.dataset.k, b.dataset.v ? { v: b.dataset.v } : {});
      // sayıyı koru: "10" yuvasına işlem konursa ilk terim 10 olur
      if (kind === 'num' && typeof cur === 'number' && nv.a.a !== undefined) nv.a.a = cur;
      set(nv);
    };
    this._place(m, anchor);
    m.querySelector('button')?.focus({ preventScroll: true });
  }

  /** Küçük ad sorma kutusu. */
  _ask(anchor, title, ph, done) {
    const m = this.$('.bk-menu');
    m.innerHTML = `<form class="bk-ask"><label>${esc(title)}<input type="text" maxlength="24" placeholder="${esc(ph)}"></label><button type="submit" class="primary small">${t('Ekle')}</button></form>`;
    m.onclick = null;
    const f = m.querySelector('form');
    f.onsubmit = (e) => {
      e.preventDefault();
      const v = f.querySelector('input').value.trim();
      if (!v) return;
      this._closeMenu();
      done(v);
    };
    this._place(m, anchor);
    f.querySelector('input').focus();
    return true;
  }

  _addFn(name) {
    this.prog.fns ||= [];
    if (this.prog.fns.some((f) => f.name === name)) return;
    this._snap();
    this.prog.fns.push({ name, body: [] });
    this.renderPalette();
    this.render();
    this._changed();
    this.$('.bk-ws').scrollTop = 1e6;
  }

  _delFn(f) {
    this._snap();
    this.prog.fns = this.prog.fns.filter((x) => x !== f);
    // çağrıları da kaldır
    const strip = (L) => {
      for (let i = L.length - 1; i >= 0; i--) {
        if (L[i].t === 'cagir' && L[i].a.f === f.name) L.splice(i, 1);
        else (L[i].b && strip(L[i].b), L[i].e && strip(L[i].e));
      }
    };
    strip(this.prog.start);
    strip(this.prog.loop);
    this.prog.fns.forEach((x) => strip(x.body));
    this.renderPalette();
    this.render();
    this._changed();
  }

  // ---------------------------------------------------------------- değişiklik ve geçmiş

  _snap() {
    this.undoS.push(JSON.stringify(this.prog));
    if (this.undoS.length > 80) this.undoS.shift();
    this.redoS = [];
    this._once = null;
  }

  /** Bir kutuya yazarken tek geri alma adımı. */
  _snapOnce(e) {
    if (this._once === e) return;
    this._snap();
    this._once = e;
    this._syncTools();
  }

  _changed() {
    this._syncTools();
    this.o.onChange?.(this.program);
  }

  _syncTools() {
    const set = (a, on) => (this.root.querySelector(`[data-a="${a}"]`).disabled = !on);
    set('undo', this.undoS.length);
    set('redo', this.redoS.length);
    const at = this.sel && this._find(this.sel);
    set('up', !!at && at.i > 0);
    set('down', !!at && at.i < at.list.length - 1);
    set('dup', !!at);
    set('del', !!at);
  }

  /** Blok hangi listede, kaçıncı sırada? */
  _find(b) {
    const go = (L) => {
      for (let i = 0; i < L.length; i++) {
        if (L[i] === b) return { list: L, i };
        const r = (L[i].b && go(L[i].b)) || (L[i].e && go(L[i].e));
        if (r) return r;
      }
      return null;
    };
    for (const L of [this.prog.start, this.prog.loop, ...(this.prog.fns || []).map((f) => f.body)]) {
      const r = go(L);
      if (r) return r;
    }
    return null;
  }

  act(a) {
    if (a === 'undo' || a === 'redo') {
      const [from, to] = a === 'undo' ? [this.undoS, this.redoS] : [this.redoS, this.undoS];
      if (!from.length) return;
      to.push(JSON.stringify(this.prog));
      this.prog = JSON.parse(from.pop());
      this._once = null;
      this.sel = null;
      this.renderPalette();
      this.render();
      return this._changed();
    }
    const at = this.sel && this._find(this.sel);
    if (!at) return;
    this._snap();
    const { list, i } = at;
    if (a === 'del') {
      list.splice(i, 1);
      this.sel = list[Math.min(i, list.length - 1)] || null;
    } else if (a === 'dup') {
      const c = clone(this.sel);
      list.splice(i + 1, 0, c);
      this.sel = c;
    } else {
      const j = i + (a === 'up' ? -1 : 1);
      if (j < 0 || j >= list.length) return void this.undoS.pop();
      list.splice(i, 1);
      list.splice(j, 0, this.sel);
    }
    this.render();
    this._changed();
    this.els.get(this.sel)?.focus({ preventScroll: true });
  }

  select(b) {
    if (this.sel === b) return;
    this.els.get(this.sel)?.classList.remove('sel');
    this.sel = b;
    this.els.get(b)?.classList.add('sel');
    this._syncTools();
  }

  /** Paletten dokunarak ekle: seçili bloğun altına, yoksa ana döngünün (boşsa ve yalnız kurulum doluysa kurulumun) sonuna. */
  add(type, over = {}) {
    const d = this.defs()[type];
    if (!d || d.kind === 'num' || d.kind === 'bool') return;
    const b = make(this.target, type, over);
    if (over.f) b.a.f = over.f;
    if ('v' in d.args && d.args.v.type === 'var') {
      b.a.v = this._vars()[0];
      if (!this.prog.vars.includes(b.a.v)) this.prog.vars.push(b.a.v);
    }
    this._snap();
    const at = this.sel && this._find(this.sel);
    if (at) {
      // gövdeli ve boş blok seçiliyse içine
      if (this.sel.b && !this.sel.b.length) this.sel.b.push(b);
      else at.list.splice(at.i + 1, 0, b);
    } else (this.addTo === 'start' || (this.target === 'drone' && !this.prog.loop.length) ? this.prog.start : this.prog.loop).push(b);
    this.sel = b;
    this.render();
    this._changed();
    const e = this.els.get(b);
    e?.classList.add('new');
    e?.scrollIntoView({ block: 'nearest' });
  }

  _key(e) {
    if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) {
      if (e.key === 'Escape') this._closeMenu();
      return;
    }
    const z = (e.ctrlKey || e.metaKey) && !e.altKey;
    if (z && e.key.toLowerCase() === 'z') return e.preventDefault(), e.stopPropagation(), this.act(e.shiftKey ? 'redo' : 'undo');
    if (z && e.key.toLowerCase() === 'y') return e.preventDefault(), e.stopPropagation(), this.act('redo');
    if (e.key === 'Escape' && !this.$('.bk-menu').hidden) return e.stopPropagation(), this._closeMenu();
    const be = e.target.closest?.('.bk-b');
    if (!be) return;
    if (e.key === 'Delete' || e.key === 'Backspace') this.act('del');
    else if (e.altKey && e.key === 'ArrowUp') this.act('up');
    else if (e.altKey && e.key === 'ArrowDown') this.act('down');
    else return;
    e.preventDefault();
    e.stopPropagation();
  }

  // ---------------------------------------------------------------- sürükleme

  _pointerDown(e) {
    if (e.button || e.target.closest('input, select, .bk-car, .bk-cond, .bk-menu, .bk-tools, .bk-cats, .bk-new, header button')) return;
    const p = e.target.closest('.bk-p');
    const be = !p && e.target.closest('.bk-b');
    if (!p && !be) {
      const st = e.target.closest('.bk-stack');
      if (st) {
        this.addTo = st.dataset.s === 'start' ? 'start' : 'loop';
        this.select(null);
      }
      return;
    }
    if (p && (p.classList.contains('num') || p.classList.contains('bool'))) return;
    if (be) this.select(be._b);
    const touch = e.pointerType !== 'mouse';
    const D = (this.drag = { x0: e.clientX, y0: e.clientY, on: false, from: be ? be._b : null, type: p?.dataset.t, f: p?.dataset.f, id: e.pointerId, src: p || be });
    const start = () => {
      if (this.drag !== D || D.on) return;
      D.on = true;
      D.ghost = el('div', 'bk-ghost');
      const c = D.src.cloneNode(true);
      c.classList.remove('sel', 'run');
      D.ghost.appendChild(c);
      D.ghost.style.width = `${Math.min(280, D.src.offsetWidth)}px`;
      document.body.appendChild(D.ghost);
      D.src.classList.add('drag');
      D.mark = el('div', 'bk-mark');
      this.root.classList.add('dragging');
      if (touch) navigator.vibrate?.(12);
      move({ clientX: D.x, clientY: D.y });
    };
    D.x = e.clientX;
    D.y = e.clientY;
    if (touch) D.timer = setTimeout(start, 240);
    const move = (ev) => {
      D.x = ev.clientX;
      D.y = ev.clientY;
      const far = Math.hypot(D.x - D.x0, D.y - D.y0);
      if (!D.on) {
        if (touch) {
          if (far > 9) stop(false); // kaydırma: sürükleme değil
          return;
        }
        if (far < 5) return;
        start();
        return;
      }
      D.ghost.style.transform = `translate(${D.x + 8}px, ${D.y - 14}px)`;
      this._over(D);
    };
    const stop = (drop) => {
      clearTimeout(D.timer);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      this.root.classList.remove('dragging', 'trash');
      D.ghost?.remove();
      D.mark?.remove();
      D.src.classList.remove('drag');
      this.drag = null;
      if (drop) this._drop(D);
    };
    const up = () => {
      const tap = !D.on;
      stop(D.on);
      if (tap && p) this.add(D.type, D.f ? { f: D.f } : {});
    };
    const cancel = () => stop(false);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
  }

  /** İmlecin altındaki en iç listeyi ve ekleme sırasını bul. */
  _over(D) {
    const ws = this.$('.bk-ws');
    const r = ws.getBoundingClientRect();
    D.at = null;
    // kenarda kendiliğinden kaydır
    if (D.y > r.bottom - 28 && D.y < r.bottom + 20) ws.scrollTop += 10;
    else if (D.y < r.top + 28 && D.y > r.top - 20) ws.scrollTop -= 10;
    const inWs = D.x >= r.left - 4 && D.x <= r.right + 4 && D.y >= r.top - 4 && D.y <= r.bottom + 4;
    this.root.classList.toggle('trash', !inWs && !!D.from);
    if (!inWs) return void D.mark.remove();
    const own = D.from && this.els.get(D.from);
    let best = null;
    for (const L of ws.querySelectorAll('.bk-list')) {
      if (own && own.contains(L)) continue;
      const q = L.getBoundingClientRect();
      if (D.y < q.top - 8 || D.y > q.bottom + 8 || D.x < q.left - 6) continue;
      best = L; // belge sırasında sonraki eşleşme daha içtedir
    }
    if (!best) {
      // yığınların arası ya da en alt: en yakın yığının sonu
      const st = [...ws.querySelectorAll('.bk-stack')].filter((s) => s.getBoundingClientRect().top <= D.y).pop();
      best = st?.querySelector('.bk-list');
      if (!best) return void D.mark.remove();
    }
    const kids = [...best.children].filter((k) => k.classList.contains('bk-b'));
    let i = kids.findIndex((k) => {
      const q = k.querySelector('.bk-row').getBoundingClientRect();
      return D.y < q.top + q.height / 2;
    });
    // gövdeli bloğun içindeyken satırın altı içerideki listeye düşer; dışına bırakmak için sol kenara gelinir
    if (i < 0) i = kids.length;
    D.at = { list: best._list, i };
    if (i < kids.length) best.insertBefore(D.mark, kids[i]);
    else best.appendChild(D.mark);
  }

  _drop(D) {
    if (!D.at) {
      if (D.from) this.act('del'); // çalışma alanının dışına bırakıldı
      return;
    }
    const { list } = D.at;
    let { i } = D.at;
    if (D.from) {
      const at = this._find(D.from);
      if (at.list === list && (at.i === i || at.i === i - 1)) return;
      this._snap();
      at.list.splice(at.i, 1);
      if (at.list === list && at.i < i) i--;
      list.splice(i, 0, D.from);
      this.sel = D.from;
    } else {
      const b = make(this.target, D.type);
      if (D.f) b.a.f = D.f;
      if (this.defs()[D.type].args.v?.type === 'var') {
        b.a.v = this._vars()[0];
        if (!this.prog.vars.includes(b.a.v)) this.prog.vars.push(b.a.v);
      }
      this._snap();
      list.splice(i, 0, b);
      this.sel = b;
    }
    this.render();
    this._changed();
  }
}

/** Programdaki bir blok nesnesinin yolu ("loop.0.b.1"); generate() çıktısındaki satır eşlemesinden etkin bloğu bulmak için. */
export function blockPath(prog, b) {
  const go = (L, p) => {
    for (let i = 0; i < L.length; i++) {
      const q = `${p}.${i}`;
      if (L[i] === b) return q;
      const r = (L[i].b && go(L[i].b, `${q}.b`)) || (L[i].e && go(L[i].e, `${q}.e`));
      if (r) return r;
    }
    return null;
  };
  return go(prog.start, 'start') || go(prog.loop, 'loop') || (prog.fns || []).map((f, i) => go(f.body, `f${i}`)).find(Boolean) || null;
}
