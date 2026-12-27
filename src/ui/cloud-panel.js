// Google Drive penceresi: hesabı bağla, devreyi Drive'a kaydet, Drive'daki devreleri aç, otomatik eşitle.
// Bağlantı (açık devrenin Drive'daki dosyası) bellekte tutulur ve otomatik kayıtla birlikte saklanır;
// başka bir devre yüklenince bağlantı kopar. Böylece yeni bir devre yanlışlıkla eski dosyanın üzerine yazılmaz.
import { displayName, DriveError } from '../cloud/drive.js';
import { parseClientFile } from '../cloud/oauth.js';
import { ICON } from './icons.js';

/** Kurulum adımları: Google Cloud sayfaları ve platforma göre istemci türü */
const CONSOLE = 'https://console.cloud.google.com';
const CLIENT_KIND = { electron: 'Desktop app', android: 'TVs and Limited Input devices', ios: 'TVs and Limited Input devices', web: 'Web application' };

const AUTO_KEY = 'devre3b.cloud.auto';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Kısa içerik özeti (değişti mi?) */
export function hashText(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36) + ':' + s.length;
}

/** Bağlantı kaydı geçerli mi (otomatik kayıttan geri gelirken) */
export function validLink(l) {
  return !!l && typeof l.id === 'string' && /^[\w-]{10,200}$/.test(l.id) && typeof l.name === 'string' && Number.isFinite(Number(l.version));
}

export class CloudPanel {
  /**
   * @param o.account createAccount(...) sonucu
   * @param o.getText () => devre dosyası metni (JSON)
   * @param o.getName () => devrenin adı
   * @param o.isEmpty () => devre boş mu
   * @param o.load (text, name) => devreyi yükle (hata fırlatabilir)
   * @param o.toast (msg, kind)
   * @param o.t çeviri
   */
  constructor(o) {
    this.o = o;
    this.t = o.t || ((s) => s);
    this.acc = o.account;
    this.link = null; // { id, name, version, hash, at }
    this.files = null;
    this.busy = false;
    this.conflict = null;
    this.lastError = '';
    this.syncing = false;
    try {
      this.auto = localStorage.getItem(AUTO_KEY) !== '0';
    } catch {
      this.auto = true;
    }
    this.modal = document.createElement('div');
    this.modal.id = 'cloud-modal';
    this.modal.className = 'modal';
    this.modal.hidden = true;
    document.body.appendChild(this.modal);
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
      const b = e.target.closest('[data-act]');
      if (b && !b.disabled) this.act(b.dataset.act, b.dataset.id);
    });
    this.modal.addEventListener('change', (e) => {
      if (e.target.matches('[data-clientfile]')) {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (f) this.loadClientFile(f);
        return;
      }
      if (e.target.matches('[data-auto]')) {
        this.auto = e.target.checked;
        try {
          localStorage.setItem(AUTO_KEY, this.auto ? '1' : '0');
        } catch {
          /* depolama kapalı */
        }
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.modal.hidden) this.close();
    });
    this.acc.on(() => {
      if (!this.modal.hidden) this.render();
      this.o.onState?.(this.badge());
    });
    // otomatik eşitleme: 20 s'de bir, devre değiştiyse
    setInterval(() => this.autoSync(), 20000);
  }

  /** Durum rozetinin metni (proje menüsü / başlık için) */
  badge() {
    const s = this.acc.state;
    if (!s.configured) return null;
    if (this.conflict) return { kind: 'bad', text: this.t('Drive: çakışma') };
    if (this.syncing) return { kind: 'busy', text: this.t('Drive: eşitleniyor…') };
    if (this.link && s.signedIn) return { kind: 'ok', text: this.t('Drive’da') };
    return null;
  }

  open() {
    this.modal.hidden = false;
    this.render();
    if (this.acc.state.signedIn && !this.files) this.refresh();
  }

  close() {
    this.modal.hidden = true;
  }

  /** Başka bir devre yüklendi: Drive bağlantısını kopar */
  unlink() {
    this.link = null;
    this.conflict = null;
    this.o.onState?.(this.badge());
  }

  setLink(l) {
    this.link = validLink(l) ? { id: l.id, name: String(l.name), version: Number(l.version), hash: String(l.hash || ''), at: Number(l.at) || 0 } : null;
    this.o.onState?.(this.badge());
  }

  // -------------------------------------------------------------- işlemler

  async act(a, id) {
    const t = this.t;
    try {
      if (a === 'signin') {
        await this.acc.signIn({ onCode: () => this.render() });
        this.o.toast(t('Google hesabı bağlandı.'));
        await this.refresh();
      } else if (a === 'cancel') this.acc.cancel();
      else if (a === 'signout') {
        if (!confirm(t('Google hesabının bağlantısı kesilsin mi? Drive’daki dosyaların silinmez.'))) return;
        await this.acc.signOut();
        this.files = null;
        this.unlink();
        this.render();
      } else if (a === 'copy') {
        await navigator.clipboard?.writeText(this.acc.state.code?.userCode || '');
        this.o.toast(t('Kod kopyalandı.'));
      } else if (a === 'openurl') this.o.openUrl(this.acc.state.code?.url || 'https://www.google.com/device');
      else if (a === 'save') await this.save({});
      else if (a === 'saveas') await this.save({ asNew: true });
      else if (a === 'refresh') await this.refresh();
      else if (a === 'open') await this.openFile(id);
      else if (a === 'rename') await this.rename(id);
      else if (a === 'trash') await this.trash(id);
      else if (a === 'link') this.o.openUrl(CONSOLE + id);
      else if (a === 'client-file') this.modal.querySelector('[data-clientfile]')?.click();
      else if (a === 'client-save') {
        const v = (k) => this.modal.querySelector(`[data-client="${k}"]`)?.value;
        await this.saveClient({ id: v('id'), secret: v('secret') });
      } else if (a === 'client-clear') {
        if (!confirm(t('Yüklenen Google kimliği bu cihazdan silinsin mi? Hesabın bağlantısı da kesilir; Drive’daki dosyaların silinmez.'))) return;
        await this.acc.clearClient();
        this.files = null;
        this.unlink();
        this.render();
      } else if (a === 'c-overwrite') await this.save({ force: true });
      else if (a === 'c-copy') await this.save({ asNew: true });
      else if (a === 'c-theirs') await this.openFile(this.link?.id, { skipAsk: true });
    } catch (e) {
      this.fail(e);
    }
  }

  async loadClientFile(file) {
    try {
      if (file.size > 20000) throw new Error('Bu dosya okunamadı. Google Cloud’dan indirdiğin client_secret….json dosyasını seç.');
      await this.saveClient(parseClientFile(await file.text(), this.acc.state.platform));
    } catch (e) {
      this.fail(e);
    }
  }

  async saveClient(c) {
    await this.acc.setClient(c);
    this.lastError = '';
    this.o.toast(this.t('Google kimliği kaydedildi. Şimdi hesabını bağlayabilirsin.'));
    this.render();
  }

  /** Kimlik yokken gösterilen kurulum adımları */
  setupHtml() {
    const t = this.t;
    const p = this.acc.state.platform;
    const link = (path, label) => `<button type="button" class="cl-link in" data-act="link" data-id="${path}">${esc(label)} ↗</button>`;
    const kind = CLIENT_KIND[p] || CLIENT_KIND.web;
    return `<div class="cl-setup">
      <p>${esc(t('Google ile giriş için bir kez Google’dan ücretsiz bir uygulama kimliği alman gerekiyor. Bunu yalnız hesabın sahibi yapabilir.'))}</p>
      <ol>
        <li>${esc(t('Google Cloud’da bir proje oluştur ve Drive API’yi aç (Enable).'))} ${link('/apis/library/drive.googleapis.com', 'Google Drive API')}</li>
        <li>${esc(t('Uygulama bilgilerini doldur: ad “Arcyra”, kitle “External”. “Audience → Test users” listesine kendi Gmail adresini ekle.'))} ${link('/auth/overview', 'Google Auth Platform')}</li>
        <li>${esc(t('“Create client” ile istemci oluştur. Tür:'))} <b>${esc(kind)}</b>. ${esc(t('Çıkan pencerede “Download JSON” ile dosyayı indir; gizli anahtar sonradan bir daha gösterilmez.'))} ${link('/auth/clients', 'Clients')}</li>
        <li>${esc(t('İndirdiğin dosyayı burada seç:'))}</li>
      </ol>
      <div class="cl-row"><button type="button" class="primary" data-act="client-file">${ICON.file} ${esc(t('Kimlik dosyasını seç (.json)'))}</button><input type="file" accept=".json,application/json" data-clientfile hidden></div>
      <details ${this.manual ? 'open' : ''}><summary>${esc(t('Dosya yerine elle yaz'))}</summary>
        <label>${esc(t('İstemci kimliği (Client ID)'))}<input type="text" data-client="id" autocomplete="off" spellcheck="false" placeholder="1234-abc.apps.googleusercontent.com"></label>
        ${p === 'web' ? '' : `<label>${esc(t('Gizli anahtar (Client secret)'))}<input type="password" data-client="secret" autocomplete="off"></label>`}
        <div class="cl-row"><button type="button" data-act="client-save">${esc(t('Kaydet'))}</button></div>
      </details>
      <p class="muted">${esc(p === 'electron' ? t('Kimlik bu bilgisayarda şifreli saklanır; yalnız giriş sırasında Google’a gönderilir.') : t('Kimlik yalnız bu cihazda saklanır.'))} ${esc(t('Google Cloud’daki uygulama “Testing” durumundayken Google 7 günde bir yeniden giriş ister; “Publish app” deyince bu kalkar.'))}</p>
    </div>`;
  }

  fail(e) {
    if (e?.code === 'aborted') return this.render();
    if (e?.code === 'auth' || e?.code === 'revoked') this.acc.signOut().catch(() => {});
    this.lastError = this.t(e?.message || String(e));
    this.o.toast(this.lastError, 'bad');
    this.render();
  }

  async run(fn) {
    if (this.busy) return;
    this.busy = true;
    this.lastError = '';
    this.render();
    try {
      await this.acc.ensure();
      return await fn();
    } finally {
      this.busy = false;
      this.render();
    }
  }

  async refresh() {
    await this.run(async () => {
      this.files = await this.acc.drive.list();
    });
  }

  async save({ asNew = false, force = false }) {
    const t = this.t;
    if (this.o.isEmpty()) return this.o.toast(t('Kaydedilecek bir devre yok.'), 'bad');
    await this.run(async () => {
      const text = this.o.getText();
      const name = asNew && this.link ? `${this.o.getName() || 'Devre'} (${t('kopya')})` : this.o.getName() || t('Adsız devre');
      const useId = asNew ? null : this.link?.id;
      try {
        const f = await this.acc.drive.save({ id: useId, name: useId ? this.link.name : name, text, baseVersion: useId ? this.link.version : null, force });
        this.link = { id: f.id, name: displayName(f.name), version: Number(f.version), hash: hashText(text), at: Date.now() };
        this.conflict = null;
        this.o.toast(asNew ? t('Drive’a yeni dosya olarak kaydedildi.') : t('Drive’a kaydedildi.'));
        this.files = await this.acc.drive.list();
      } catch (e) {
        if (e.code === 'conflict') {
          this.conflict = { remote: e.remote };
          return;
        }
        if (e.code === 'notfound' && useId) {
          // Drive'da silinmiş: bağlantıyı kopar, yeni dosya önermek için kullanıcıya bildir
          this.link = null;
          throw new DriveError(t('Drive’daki dosya silinmiş; “Drive’a kaydet” ile yeniden kaydedebilirsin.'), { code: 'notfound' });
        }
        throw e;
      } finally {
        this.o.onState?.(this.badge());
      }
    });
  }

  async openFile(id, { skipAsk = false } = {}) {
    const t = this.t;
    if (!id) return;
    if (!skipAsk && !this.o.isEmpty() && this.link?.id !== id && !confirm(t('Açık devre kapatılıp Drive’daki devre açılsın mı? (Ctrl+Z ile geri alabilirsin)'))) return;
    await this.run(async () => {
      const { text, meta } = await this.acc.drive.download(id);
      this.o.load(text, displayName(meta.name));
      this.link = { id, name: displayName(meta.name), version: Number(meta.version), hash: hashText(this.o.getText()), at: Date.now() };
      this.conflict = null;
      this.o.onState?.(this.badge());
      this.o.toast(`${t('Drive’dan açıldı:')} ${displayName(meta.name)}`);
      this.close();
    });
  }

  async rename(id) {
    const f = this.files?.find((q) => q.id === id);
    const n = prompt(this.t('Yeni ad'), displayName(f?.name));
    if (!n || !n.trim()) return;
    await this.run(async () => {
      const r = await this.acc.drive.rename(id, n);
      if (this.link?.id === id) Object.assign(this.link, { name: displayName(r.name), version: Number(r.version) });
      this.files = await this.acc.drive.list();
    });
  }

  async trash(id) {
    const f = this.files?.find((q) => q.id === id);
    if (!confirm(`${this.t('Çöp kutusuna taşınsın mı? (Drive’dan 30 gün içinde geri alınabilir)')}\n\n${displayName(f?.name)}`)) return;
    await this.run(async () => {
      await this.acc.drive.trash(id);
      if (this.link?.id === id) this.unlink();
      this.files = await this.acc.drive.list();
    });
  }

  /** Bağlı devre değiştiyse sessizce Drive'a yaz (çakışmada durur ve kullanıcıya sorar) */
  async autoSync() {
    const s = this.acc.state;
    if (!this.auto || !this.link || !s.signedIn || this.busy || this.syncing || this.conflict || this.o.isEmpty()) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const text = this.o.getText();
    const h = hashText(text);
    if (h === this.link.hash) return;
    this.syncing = true;
    this.o.onState?.(this.badge());
    try {
      const f = await this.acc.drive.save({ id: this.link.id, name: this.link.name, text, baseVersion: this.link.version });
      Object.assign(this.link, { version: Number(f.version), hash: h, at: Date.now() });
      this.lastError = '';
    } catch (e) {
      if (e.code === 'conflict') {
        this.conflict = { remote: e.remote };
        this.o.toast(this.t('Bu devre başka bir cihazda değiştirilmiş; otomatik eşitleme durdu. Google Drive penceresinden seç.'), 'bad');
      } else if (e.code === 'notfound') {
        this.unlink();
        this.o.toast(this.t('Drive’daki dosya silinmiş; otomatik eşitleme durdu.'), 'bad');
      } else if (e.code === 'auth' || e.code === 'revoked') {
        this.acc.signOut().catch(() => {});
      } else this.lastError = e.message; // ağ hatası: sonraki turda yeniden denenir
    } finally {
      this.syncing = false;
      this.o.onState?.(this.badge());
      if (!this.modal.hidden) this.render();
    }
  }

  // -------------------------------------------------------------- çizim

  render() {
    if (this.modal.hidden) return;
    this.manual = !!this.modal.querySelector('.cl-setup details[open]');
    const t = this.t;
    const s = this.acc.state;
    const loc = document.documentElement.lang || undefined;
    const when = (iso) => {
      const d = new Date(iso);
      return Number.isNaN(+d) ? '' : d.toLocaleString(loc, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    };
    let body = '';
    if (!s.configured) {
      body = this.setupHtml();
    } else if (!s.signedIn) {
      if (s.code) {
        body = `<div class="cl-code">
          <p>${esc(t('1) Telefonda ya da bilgisayarda şu adresi aç:'))}</p>
          <button class="cl-url" data-act="openurl">${esc((s.code.url || '').replace(/^https?:\/\//, ''))} ↗</button>
          <p>${esc(t('2) Bu kodu gir ve Google hesabını seç:'))}</p>
          <div class="cl-big" aria-live="polite">${esc(s.code.userCode)}</div>
          <div class="cl-row"><button data-act="copy">${esc(t('Kodu kopyala'))}</button><button data-act="cancel">${esc(t('Vazgeç'))}</button></div>
          <p class="muted"><span class="cl-spin"></span> ${esc(t('Onay bekleniyor… Onaylayınca bu pencere kendiliğinden güncellenir.'))}</p>
        </div>`;
      } else {
        body = `<div class="cl-intro">
          <p>${esc(t('Google hesabını bağla: devrelerin Google Drive’ında “Arcyra” klasörüne kaydedilir ve aynı hesapla girdiğin her cihazda (Windows, Android) açılır.'))}</p>
          <ul class="muted">
            <li>${esc(t('Arcyra yalnız kendi oluşturduğu dosyaları görür; Drive’daki diğer dosyalarına erişemez.'))}</li>
            <li>${esc(t('Açık devre değiştikçe Drive’a otomatik eşitlenir; başka cihazda değiştiyse sana sorulur.'))}</li>
            <li>${esc(t('Bağlantıyı istediğin an kesebilirsin; Drive’daki dosyaların silinmez.'))}</li>
          </ul>
          ${s.user ? `<p class="muted">${esc(t('Son kullanılan hesap:'))} ${esc(s.user.email)}</p>` : ''}
          <button class="cl-google" data-act="signin" ${s.busy ? 'disabled' : ''}><span class="g-logo">G</span>${esc(s.busy ? t('Tarayıcıda onay bekleniyor…') : t('Google ile bağlan'))}</button>
          ${s.busy && s.platform === 'electron' ? `<button class="cl-link" data-act="cancel">${esc(t('Vazgeç'))}</button>` : ''}
          ${s.custom && !s.busy ? `<p class="muted cl-own">${esc(t('Yüklediğin Google kimliği kullanılıyor.'))} <button class="cl-link in" data-act="client-clear">${esc(t('Kimliği sil'))}</button></p>` : ''}
        </div>`;
      }
    } else {
      const u = s.user || {};
      const avatar = u.picture && /^https:\/\/[\w.-]+\.googleusercontent\.com\//.test(u.picture) ? `<img src="${esc(u.picture)}" alt="" referrerpolicy="no-referrer">` : `<span>${esc((u.name || u.email || '?').slice(0, 1).toUpperCase())}</span>`;
      const l = this.link;
      const conflict = this.conflict
        ? `<div class="cl-conflict"><b>${esc(t('Bu devre başka bir cihazda değiştirilmiş.'))}</b><p>${esc(t('Drive’daki sürüm:'))} ${esc(when(this.conflict.remote?.modifiedTime))}</p>
          <div class="cl-row"><button data-act="c-theirs">${esc(t('Drive’dakini aç'))}</button><button data-act="c-overwrite">${esc(t('Benimkiyle üzerine yaz'))}</button><button data-act="c-copy">${esc(t('Ayrı kopya kaydet'))}</button></div></div>`
        : '';
      const cur = `<section class="cl-cur"><h3>${esc(t('Açık devre'))}</h3>
        <div class="cl-curname"><b>${esc(this.o.getName() || t('Adsız devre'))}</b><span class="muted">${l ? `${esc(t('Drive’da:'))} ${esc(l.name)}${l.at ? ' · ' + esc(t('son eşitleme')) + ' ' + esc(new Date(l.at).toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' })) : ''}` : esc(t('Henüz Drive’da değil'))}</span></div>
        ${conflict}
        <div class="cl-row">
          <button class="primary" data-act="save" ${this.busy || this.o.isEmpty() ? 'disabled' : ''}>${esc(l ? t('Şimdi eşitle') : t('Drive’a kaydet'))}</button>
          ${l ? `<button data-act="saveas" ${this.busy ? 'disabled' : ''}>${esc(t('Ayrı kopya kaydet'))}</button>` : ''}
          <label class="cl-auto"><input type="checkbox" data-auto ${this.auto ? 'checked' : ''}> ${esc(t('Değişiklikleri otomatik eşitle'))}</label>
        </div></section>`;
      const list =
        this.files == null
          ? `<p class="muted">${esc(this.busy ? t('Yükleniyor…') : '')}</p>`
          : this.files.length
            ? `<ul class="cl-files">${this.files
                .map(
                  (f) => `<li class="${l?.id === f.id ? 'on' : ''}"><button class="cl-f" data-act="open" data-id="${esc(f.id)}" ${this.busy ? 'disabled' : ''}><b>${esc(displayName(f.name))}</b><span class="muted">${esc(when(f.modifiedTime))}${f.size ? ' · ' + Math.max(1, Math.round(f.size / 1024)) + ' KB' : ''}</span></button>
                  <button class="ib" data-act="rename" data-id="${esc(f.id)}" title="${esc(t('Yeniden adlandır'))}">${ICON.edit}</button><button class="ib" data-act="trash" data-id="${esc(f.id)}" title="${esc(t('Çöp kutusuna taşı'))}">${ICON.trash}</button></li>`,
                )
                .join('')}</ul>`
            : `<p class="muted">${esc(t('Drive’da henüz devre yok. Açık devreyi “Drive’a kaydet” ile ekle.'))}</p>`;
      body = `<div class="cl-acct">${avatar}<div><b>${esc(u.name || '')}</b><span class="muted">${esc(u.email || '')}</span></div><button class="cl-link" data-act="signout">${esc(t('Bağlantıyı kes'))}</button></div>
        ${cur}
        <section><h3>${esc(t('Drive’daki devrelerim'))} <button class="ib" data-act="refresh" title="${esc(t('Yenile'))}" ${this.busy ? 'disabled' : ''}>↻</button></h3>${list}</section>`;
    }
    const err = this.lastError ? `<p class="cl-err">${esc(this.lastError)}</p>` : '';
    this.modal.innerHTML = `<div class="modal-card cloud-card" role="dialog" aria-modal="true" aria-label="Google Drive">
      <div class="modal-head"><h2>${ICON.cloud} Google Drive</h2><button class="ds-close" data-act="close" title="${esc(t('Kapat (Esc)'))}">${ICON.close}</button></div>
      <div class="cloud-body">${err}${body}</div></div>`;
    this.modal.querySelector('.ds-close').onclick = () => this.close();
  }
}
