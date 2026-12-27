// Google hesabı (Windows / masaüstü): sistem tarayıcısında giriş, yerel geri dönüş adresi (127.0.0.1) ve PKCE.
// Yenileme anahtarı yalnızca ana süreçte, işletim sisteminin şifreli deposuyla (safeStorage) saklanır;
// arayüz Drive isteklerini 'google:request' ile buraya yollar, yetki başlığını ana süreç ekler.
const { app, ipcMain, safeStorage, shell } = require('electron');
const crypto = require('node:crypto');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const REVOKE_URL = 'https://oauth2.googleapis.com/revoke';
const SCOPES = 'openid email profile https://www.googleapis.com/auth/drive.file';
const CLIENT_ID_RE = /^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/;
const LOGIN_TIMEOUT = 5 * 60 * 1000;

let cfg = null; // { clientId, clientSecret } kullanılan kimlik: yüklenen dosya varsa o, yoksa derlemede gömülen
let built = null; // derlemede gömülen (arayüzden bir kez gelir)
let own; // kullanıcının yüklediği (undefined: henüz okunmadı, null: yok)
let tok = null; // { access, expires, refresh }
let pending = null; // süren giriş (iptal için)

const tokenFile = () => path.join(app.getPath('userData'), 'google.token');
const clientFile = () => path.join(app.getPath('userData'), 'google.client');
const b64url = (buf) => buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** PKCE doğrulayıcı ve meydan okuma (S256) */
function pkce() {
  const verifier = b64url(crypto.randomBytes(48));
  const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
  return { verifier, challenge };
}

function authUrl({ clientId, redirect, challenge, state, hint }) {
  const p = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirect,
    response_type: 'code',
    scope: SCOPES,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    state,
    access_type: 'offline',
    prompt: 'consent',
  });
  if (hint) p.set('login_hint', hint);
  return `${AUTH_URL}?${p}`;
}

/** Yalnız Drive ve kullanıcı bilgisi uçlarına izin verilir */
function allowedUrl(u) {
  let url;
  try {
    url = new URL(u);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' || url.hostname !== 'www.googleapis.com') return false;
  return /^\/(drive\/v3\/|upload\/drive\/v3\/|oauth2\/v3\/userinfo$)/.test(url.pathname);
}

async function post(url, form) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form).toString() });
  let json = null;
  try {
    json = await r.json();
  } catch {
    /* boş yanıt */
  }
  return { status: r.status, json };
}

async function saveRefresh(refresh) {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Bu bilgisayarda şifreli saklama kullanılamıyor; Google oturumu kaydedilemedi.');
  await fs.writeFile(tokenFile(), safeStorage.encryptString(refresh));
}

async function readRefresh() {
  try {
    const buf = await fs.readFile(tokenFile());
    return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(buf) : null;
  } catch {
    return null;
  }
}

const validClient = (c) => !!c && CLIENT_ID_RE.test(String(c.clientId || '')) && typeof c.clientSecret === 'string' && c.clientSecret.length >= 8 && c.clientSecret.length < 200;

/** Yüklenen istemci kimliği (şifreli dosyadan, bir kez) */
async function loadClient() {
  if (own === undefined) {
    own = null;
    try {
      const c = JSON.parse(safeStorage.decryptString(await fs.readFile(clientFile())));
      if (validClient(c)) own = c;
    } catch {
      /* dosya yok ya da başka bir Windows kullanıcısına ait */
    }
  }
  cfg = own || built;
}

/** Geçerli erişim anahtarı (gerekirse yenilenir) */
async function access(force = false) {
  if (!force && tok?.access && Date.now() < tok.expires) return tok.access;
  await loadClient();
  const refresh = tok?.refresh || (await readRefresh());
  if (!refresh || !cfg) return null;
  const r = await post(TOKEN_URL, { client_id: cfg.clientId, client_secret: cfg.clientSecret, refresh_token: refresh, grant_type: 'refresh_token' });
  if (r.status === 200 && r.json?.access_token) {
    tok = { access: r.json.access_token, expires: Date.now() + Math.max(60, (r.json.expires_in || 3600) - 60) * 1000, refresh };
    return tok.access;
  }
  if (r.json?.error === 'invalid_grant') {
    // izin geri alınmış ya da oturum sona ermiş
    await forgetSession();
    const e = new Error('Google oturumu sona ermiş; yeniden bağlan.');
    e.code = 'revoked';
    throw e;
  }
  throw new Error(`Google oturumu yenilenemedi (${r.json?.error || r.status}).`);
}

/** Tarayıcıda giriş: yerel sunucu Google'ın yönlendirdiği kodu yakalar */
function login() {
  return new Promise((resolve, reject) => {
    const { verifier, challenge } = pkce();
    const state = b64url(crypto.randomBytes(16));
    let done = false;
    const server = http.createServer(async (req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1');
      if (u.pathname !== '/') {
        res.writeHead(404).end();
        return;
      }
      const page = (ok, msg) => {
        res.writeHead(ok ? 200 : 400, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(
          `<!doctype html><meta charset="utf-8"><title>Arcyra</title><body style="font:16px system-ui;background:#10122a;color:#eef1ff;display:grid;place-items:center;height:100vh;margin:0"><div style="text-align:center"><h2>${ok ? '✓ Google hesabın bağlandı' : 'Bağlanamadı'}</h2><p>${msg}</p></div></body>`,
        );
      };
      if (u.searchParams.get('state') !== state) return page(false, 'Geçersiz istek. Arcyra’dan yeniden dene.');
      const err = u.searchParams.get('error');
      if (err) {
        page(false, err === 'access_denied' ? 'İzin verilmedi. Bu pencereyi kapatabilirsin.' : `Google: ${err}`);
        return finish(new Error(err === 'access_denied' ? 'Google’da izin verilmedi.' : `Google girişi başarısız (${err}).`));
      }
      const code = u.searchParams.get('code');
      if (!code) return page(false, 'Kod gelmedi.');
      try {
        const r = await post(TOKEN_URL, { code, client_id: cfg.clientId, client_secret: cfg.clientSecret, redirect_uri: redirect(), grant_type: 'authorization_code', code_verifier: verifier });
        if (r.status !== 200 || !r.json?.access_token) throw new Error(`Google girişi tamamlanamadı (${r.json?.error || r.status}).`);
        const scope = String(r.json.scope || '');
        if (!scope.split(' ').includes('https://www.googleapis.com/auth/drive.file')) throw new Error('Drive izni verilmedi; bağlanırken Drive kutusunu işaretli bırak.');
        tok = { access: r.json.access_token, expires: Date.now() + Math.max(60, (r.json.expires_in || 3600) - 60) * 1000, refresh: r.json.refresh_token || (await readRefresh()) };
        if (tok.refresh) await saveRefresh(tok.refresh);
        page(true, 'Arcyra’ya dönebilirsin; bu sekmeyi kapatabilirsin.');
        finish(null, true);
      } catch (e) {
        page(false, e.message);
        finish(e);
      }
    });
    const redirect = () => `http://127.0.0.1:${server.address().port}`;
    const timer = setTimeout(() => finish(new Error('Süre doldu; giriş tamamlanmadı.')), LOGIN_TIMEOUT);
    function finish(err, val) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      pending = null;
      setTimeout(() => server.close(), 500);
      if (err) reject(err);
      else resolve(val);
    }
    pending = { cancel: () => finish(Object.assign(new Error('Bağlanma iptal edildi.'), { code: 'aborted' })) };
    server.on('error', (e) => finish(e));
    server.listen(0, '127.0.0.1', () => {
      shell.openExternal(authUrl({ clientId: cfg.clientId, redirect: redirect(), challenge, state }));
    });
  });
}

/** Kayıtlı oturumu sil (oturum anahtarı, alındığı istemci kimliğine bağlıdır) */
async function forgetSession() {
  tok = null;
  await fs.rm(tokenFile(), { force: true });
}

function register() {
  ipcMain.handle('google:configure', (_e, c) => {
    if (!validClient(c)) return false;
    built = { clientId: c.clientId, clientSecret: c.clientSecret };
    return true;
  });

  // Google Cloud'dan indirilen kimlik: Windows'un şifreli deposuyla saklanır, arayüze geri verilmez
  ipcMain.handle('google:saveClient', async (_e, c) => {
    if (!validClient(c)) return { ok: false, message: 'Google istemci kimliği geçersiz.' };
    if (!safeStorage.isEncryptionAvailable()) return { ok: false, message: 'Bu bilgisayarda şifreli saklama kullanılamıyor; kimlik kaydedilemedi.' };
    await fs.writeFile(clientFile(), safeStorage.encryptString(JSON.stringify({ clientId: c.clientId, clientSecret: c.clientSecret })));
    own = undefined;
    await loadClient();
    await forgetSession();
    return { ok: true };
  });

  ipcMain.handle('google:forgetClient', async () => {
    await fs.rm(clientFile(), { force: true });
    own = null;
    cfg = built;
    await forgetSession();
    return true;
  });

  ipcMain.handle('google:status', async () => {
    await loadClient();
    return { configured: !!cfg, custom: !!own, signedIn: !!cfg && !!(tok?.refresh || (await readRefresh())) };
  });

  ipcMain.handle('google:signIn', async () => {
    await loadClient();
    if (!cfg) return { ok: false, message: 'Google bağlantısı bu sürümde yapılandırılmamış.' };
    if (pending) pending.cancel();
    try {
      await login();
      return { ok: true };
    } catch (e) {
      return { ok: false, code: e.code || '', message: e.message };
    }
  });

  ipcMain.handle('google:cancel', () => {
    pending?.cancel();
    return true;
  });

  ipcMain.handle('google:signOut', async () => {
    const t = tok?.refresh || (await readRefresh());
    await forgetSession();
    if (t) post(REVOKE_URL, { token: t }).catch(() => {});
    return true;
  });

  // Drive / kullanıcı bilgisi isteği: yetki başlığını burada ekle; 401'de bir kez yenileyip yeniden dene
  ipcMain.handle('google:request', async (_e, req) => {
    if (!req || !allowedUrl(req.url) || !['GET', 'POST', 'PATCH', 'DELETE'].includes(req.method)) return { status: 400, text: '{"error":{"message":"izin verilmeyen istek"}}' };
    if (req.body != null && (typeof req.body !== 'string' || req.body.length > 8 * 1024 * 1024)) return { status: 413, text: '' };
    const headers = {};
    for (const [k, v] of Object.entries(req.headers || {})) if (/^content-type$/i.test(k) && typeof v === 'string') headers['Content-Type'] = v;
    for (let attempt = 0; attempt < 2; attempt++) {
      let a;
      try {
        a = await access(attempt > 0);
      } catch (e) {
        return { status: 401, text: JSON.stringify({ error: { message: e.message } }) };
      }
      if (!a) return { status: 401, text: '' };
      try {
        const r = await fetch(req.url, { method: req.method, headers: { ...headers, Authorization: `Bearer ${a}` }, body: req.body ?? undefined });
        const text = await r.text();
        if (r.status === 401 && attempt === 0) continue;
        return { status: r.status, text };
      } catch {
        return { status: 0, text: '' };
      }
    }
    return { status: 401, text: '' };
  });
}

module.exports = { register, pkce, authUrl, allowedUrl };
