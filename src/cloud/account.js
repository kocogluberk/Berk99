// Google hesabı: platforma göre giriş ve Drive isteği taşıyıcısı.
//  - Windows (Electron): window.devre.google (giriş tarayıcıda, anahtar ana süreçte)
//  - Android (Capacitor): cihaz kodu akışı; yenileme anahtarı uygulamanın kendi deposunda (Preferences)
//  - Tarayıcı: Google Identity Services (erişim anahtarı yalnız bellekte, ~1 saat)
// İstemci kimlikleri derlemede ortam değişkenlerinden gelir ya da uygulamada dosyadan yüklenir
// (bkz. README "Google hesabı ve Drive").
import { DriveClient } from './drive.js';
import { SCOPES, AuthError, startDevice, pollDevice, refreshAccess, hasDriveScope, checkClient, CLIENT_ID_RE } from './oauth.js';

const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};
export const GOOGLE_CONFIG = {
  web: env.VITE_GOOGLE_WEB_CLIENT_ID || '',
  desktop: { id: env.VITE_GOOGLE_DESKTOP_CLIENT_ID || '', secret: env.VITE_GOOGLE_DESKTOP_CLIENT_SECRET || '' },
  tv: { id: env.VITE_GOOGLE_TV_CLIENT_ID || '', secret: env.VITE_GOOGLE_TV_CLIENT_SECRET || '' },
};

const USER_KEY = 'devre3b.google.user';
const TOKEN_KEY = 'devre3b.google.token';
const CLIENT_KEY = 'devre3b.google.client'; // uygulamada yüklenen istemci kimliği (Android / tarayıcı)

/** Platform için yapılandırma tam mı */
export function configuredFor(platform, cfg = GOOGLE_CONFIG) {
  if (platform === 'electron') return CLIENT_ID_RE.test(cfg.desktop.id) && cfg.desktop.secret.length >= 8;
  if (platform === 'android' || platform === 'ios') return CLIENT_ID_RE.test(cfg.tv.id) && cfg.tv.secret.length >= 8;
  return CLIENT_ID_RE.test(cfg.web);
}

/**
 * @param o.platform 'electron' | 'android' | 'web'
 * @param o.prefs { get(k), set(k, v), remove(k) } (async)
 * @param o.post (url, form) → { status, json }   (Android: yerel HTTP; CORS'a takılmaz)
 * @param o.fetch window.fetch
 * @param o.openUrl (url) → sistem tarayıcısında aç
 * @param o.sleep (ms) → Promise
 */
export function createAccount(o) {
  const platform = o.platform;
  const built = o.config || GOOGLE_CONFIG;
  let cfg = built;
  const listeners = new Set();
  const state = { platform, configured: configuredFor(platform, cfg), custom: false, signedIn: false, user: null, busy: false, code: null };
  let token = null; // Android / tarayıcı: { access, expires, refresh }
  let abort = null;
  let gis = null;

  const emit = () => listeners.forEach((f) => f({ ...state }));
  const set = (patch) => {
    Object.assign(state, patch);
    emit();
  };

  // ---------------------------------------------------------- erişim anahtarı (Android / tarayıcı)
  async function accessToken(force = false) {
    if (!force && token?.access && Date.now() < token.expires) return token.access;
    if (platform === 'web') {
      // sessizce yenile (aynı oturumda daha önce izin verildiyse pencere açılmadan döner)
      token = await gisToken('');
      return token.access;
    }
    if (!token?.refresh) throw new AuthError('Google hesabı bağlı değil.', 'signedout');
    token = await refreshAccess(o.post, { clientId: cfg.tv.id, clientSecret: cfg.tv.secret, refresh: token.refresh });
    await o.prefs.set(TOKEN_KEY, JSON.stringify({ refresh: token.refresh }));
    return token.access;
  }

  // ---------------------------------------------------------- Drive isteği taşıyıcısı
  async function request(req) {
    if (platform === 'electron') return window.devre.google.request(req);
    for (let attempt = 0; attempt < 2; attempt++) {
      let a;
      try {
        a = await accessToken(attempt > 0);
      } catch (e) {
        if (e.code === 'revoked') await dropSession();
        return { status: 401, text: JSON.stringify({ error: { message: e.message } }) };
      }
      let r;
      try {
        r = await o.fetch(req.url, { method: req.method, headers: { ...(req.headers || {}), Authorization: `Bearer ${a}` }, body: req.body ?? undefined });
      } catch {
        return { status: 0, text: '' };
      }
      const text = await r.text();
      if (r.status === 401 && attempt === 0) continue;
      return { status: r.status, text };
    }
    return { status: 401, text: '' };
  }

  const drive = new DriveClient(request);

  // ---------------------------------------------------------- tarayıcı: Google Identity Services
  function loadGis() {
    if (gis) return gis;
    gis = new Promise((resolve, reject) => {
      if (window.google?.accounts?.oauth2) return resolve(window.google.accounts.oauth2);
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = () => resolve(window.google.accounts.oauth2);
      s.onerror = () => {
        gis = null;
        reject(new AuthError('Google giriş betiği yüklenemedi (internet bağlantısı?).', 'net'));
      };
      document.head.appendChild(s);
    });
    return gis;
  }
  async function gisToken(prompt) {
    const oauth2 = await loadGis();
    const hint = state.user?.email || undefined;
    return new Promise((resolve, reject) => {
      const client = oauth2.initTokenClient({
        client_id: cfg.web,
        scope: SCOPES.join(' '),
        hint,
        callback: (r) => {
          if (r.error) return reject(new AuthError(r.error === 'access_denied' ? 'Google’da izin verilmedi.' : `Google girişi başarısız (${r.error}).`, r.error));
          if (!hasDriveScope(r.scope)) return reject(new AuthError('Drive izni verilmedi; bağlanırken Drive kutusunu işaretli bırak.', 'scope'));
          resolve({ access: r.access_token, expires: Date.now() + Math.max(60, (Number(r.expires_in) || 3600) - 60) * 1000, refresh: null });
        },
        error_callback: (e) => reject(new AuthError(e?.type === 'popup_closed' ? 'Giriş penceresi kapatıldı.' : 'Google giriş penceresi açılamadı (açılır pencere engelleyicisi?).', 'popup')),
      });
      client.requestAccessToken({ prompt });
    });
  }

  // ---------------------------------------------------------- oturum
  async function loadUser() {
    const u = await drive.user();
    await o.prefs.set(USER_KEY, JSON.stringify(u));
    set({ signedIn: true, user: u });
    return u;
  }

  async function dropSession() {
    token = null;
    drive.folderId = null;
    await o.prefs.remove(TOKEN_KEY);
    await o.prefs.remove(USER_KEY);
    set({ signedIn: false, user: null, code: null });
  }

  // ---------------------------------------------------------- uygulamada yüklenen istemci kimliği
  const withClient = (c) => (platform === 'web' ? { ...built, web: c.id } : { ...built, tv: { id: c.id, secret: c.secret } });

  /** Google Cloud'dan alınan kimliği bu cihaza kaydet (derlemede kimlik yoksa ya da başkası kullanılacaksa) */
  async function setClient(client) {
    const c = checkClient(client, platform);
    if (state.signedIn) await signOut(); // eski oturum anahtarı eski istemciye bağlıdır
    if (platform === 'electron') {
      const r = await window.devre.google.saveClient({ clientId: c.id, clientSecret: c.secret });
      if (!r.ok) throw new AuthError(r.message, 'client');
    } else {
      await o.prefs.set(CLIENT_KEY, JSON.stringify(c));
      cfg = withClient(c);
    }
    set({ configured: true, custom: true });
  }

  /** Yüklenen kimliği sil; derlemede kimlik varsa ona dönülür */
  async function clearClient() {
    if (state.signedIn) await signOut();
    if (platform === 'electron') await window.devre.google.forgetClient();
    else await o.prefs.remove(CLIENT_KEY);
    cfg = built;
    set({ configured: configuredFor(platform, built), custom: false });
  }

  async function loadClient() {
    if (platform === 'electron') {
      if (configuredFor(platform, built)) await window.devre.google.configure({ clientId: built.desktop.id, clientSecret: built.desktop.secret });
      const st = await window.devre.google.status();
      Object.assign(state, { configured: st.configured, custom: !!st.custom });
      return st;
    }
    try {
      const c = checkClient(JSON.parse((await o.prefs.get(CLIENT_KEY)) || 'null') || {}, platform);
      cfg = withClient(c);
      Object.assign(state, { configured: true, custom: true });
    } catch {
      /* kayıtlı kimlik yok */
    }
    return null;
  }

  /** Açılışta: önceki oturumu geri getir (ağ gerekmez; kullanıcı bilgisi önbellekten) */
  async function init() {
    const st = await loadClient();
    if (!state.configured) return emit();
    let cached = null;
    try {
      cached = JSON.parse((await o.prefs.get(USER_KEY)) || 'null');
    } catch {
      /* bozuk */
    }
    if (platform === 'electron') {
      set({ signedIn: st.signedIn, user: st.signedIn ? cached : null });
    } else if (platform === 'web') {
      // tarayıcıda yenileme anahtarı yok: hesap adı hatırlanır, ilk Drive işleminde sessizce yeniden izin istenir
      set({ signedIn: false, user: cached });
    } else {
      let saved = null;
      try {
        saved = JSON.parse((await o.prefs.get(TOKEN_KEY)) || 'null');
      } catch {
        /* bozuk */
      }
      if (saved?.refresh) token = { refresh: saved.refresh, access: null, expires: 0 };
      set({ signedIn: !!saved?.refresh, user: saved?.refresh ? cached : null });
    }
  }

  /** Bağlan. onCode({ userCode, url }): Android'de gösterilecek kod */
  async function signIn({ onCode } = {}) {
    if (!state.configured) throw new AuthError('Google bağlantısı bu sürümde yapılandırılmamış.', 'config');
    if (state.busy) return;
    set({ busy: true, code: null });
    try {
      if (platform === 'electron') {
        const r = await window.devre.google.signIn();
        if (!r.ok) throw new AuthError(r.message, r.code);
      } else if (platform === 'web') {
        token = await gisToken('consent');
      } else {
        const d = await startDevice(o.post, cfg.tv.id);
        set({ code: { userCode: d.userCode, url: d.url, expires: Date.now() + d.expiresIn * 1000 } });
        onCode?.(d);
        abort = { aborted: false };
        token = await pollDevice(o.post, { clientId: cfg.tv.id, clientSecret: cfg.tv.secret, deviceCode: d.deviceCode, interval: d.interval, expiresIn: d.expiresIn, sleep: o.sleep, signal: abort });
        if (!hasDriveScope(token.scope)) {
          token = null;
          throw new AuthError('Drive izni verilmedi; bağlanırken Drive kutusunu işaretli bırak.', 'scope');
        }
        await o.prefs.set(TOKEN_KEY, JSON.stringify({ refresh: token.refresh }));
      }
      drive.folderId = null;
      return await loadUser();
    } finally {
      abort = null;
      set({ busy: false, code: null });
    }
  }

  function cancel() {
    if (abort) abort.aborted = true;
    if (platform === 'electron') window.devre.google.cancel();
  }

  async function signOut() {
    if (platform === 'electron') await window.devre.google.signOut();
    else if (token?.refresh || token?.access) o.post('https://oauth2.googleapis.com/revoke', { token: token.refresh || token.access }).catch(() => {});
    await dropSession();
  }

  /** Drive işlemi: tarayıcıda oturum yoksa önce sessiz izin dener */
  async function ensure() {
    if (state.signedIn) return;
    if (platform === 'web' && state.user) {
      token = await gisToken('');
      set({ signedIn: true });
      return;
    }
    throw new AuthError('Önce Google hesabını bağla.', 'signedout');
  }

  return {
    state,
    drive,
    init,
    signIn,
    cancel,
    signOut,
    setClient,
    clearClient,
    ensure,
    request,
    on: (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
  };
}
