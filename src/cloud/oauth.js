// Google OAuth 2.0 yardımcıları (platformdan bağımsız, ağ isteği dışarıdan verilir).
//  - Cihaz kodu akışı (Android): uygulama kısa bir kod gösterir, kullanıcı google.com/device'ta onaylar.
//    Google, uygulama içi tarayıcıda (WebView) girişe izin vermediği ve yerel giriş imza anahtarı
//    gerektirdiği için telefonda bu yol kullanılır.
//  - Yenileme anahtarıyla yeni erişim anahtarı alma.
// post(url, form) → Promise<{ status, json }>  (form: düz nesne, application/x-www-form-urlencoded gönderilir)

export const SCOPES = ['openid', 'email', 'profile', 'https://www.googleapis.com/auth/drive.file'];
export const DEVICE_URL = 'https://oauth2.googleapis.com/device/code';
export const TOKEN_URL = 'https://oauth2.googleapis.com/token';
export const REVOKE_URL = 'https://oauth2.googleapis.com/revoke';
export const CLIENT_ID_RE = /^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/;

export class AuthError extends Error {
  constructor(message, code = '') {
    super(message);
    this.code = code;
  }
}

/**
 * Google Cloud'dan indirilen istemci dosyası (client_secret_….json) → { id, secret }.
 * Masaüstü ve TV istemcileri "installed", web istemcisi "web" başlığıyla gelir.
 */
export function parseClientFile(text, platform) {
  let j;
  try {
    j = JSON.parse(String(text).replace(/^\uFEFF/, ''));
  } catch {
    throw new AuthError('Bu dosya okunamadı. Google Cloud’dan indirdiğin client_secret….json dosyasını seç.', 'file');
  }
  if (j?.type === 'service_account') throw new AuthError('Bu bir hizmet hesabı anahtarı. OAuth istemcisi gerekir (Clients → Create client).', 'file');
  const web = platform === 'web';
  const c = web ? j?.web : j?.installed;
  if (!c) {
    if (!web && j?.web) throw new AuthError('Bu dosya “Web application” türünde. Bu cihaz için doğru türde yeni bir istemci oluştur.', 'file');
    if (web && j?.installed) throw new AuthError('Tarayıcı sürümü “Web application” türünde bir istemci ister.', 'file');
    throw new AuthError('Bu dosyada Google istemci kimliği yok.', 'file');
  }
  return checkClient({ id: c.client_id, secret: c.client_secret }, platform);
}

/** Elle yazılan ya da dosyadan gelen kimlik çifti geçerli mi */
export function checkClient({ id, secret } = {}, platform) {
  const c = { id: String(id || '').trim(), secret: String(secret || '').trim() };
  if (!CLIENT_ID_RE.test(c.id)) throw new AuthError('İstemci kimliği geçersiz; “….apps.googleusercontent.com” ile bitmeli.', 'client');
  if (platform !== 'web' && (c.secret.length < 8 || /\s/.test(c.secret))) throw new AuthError('İstemci gizli anahtarı (client secret) eksik ya da hatalı.', 'client');
  return c;
}

export const formBody = (o) =>
  Object.entries(o)
    .filter(([, v]) => v != null)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');

/** Erişim anahtarı yanıtını saklanacak biçime çevirir (bitişten 60 s önce eskimiş sayılır) */
export function tokenFrom(json, now = Date.now(), prev = {}) {
  if (!json?.access_token) throw new AuthError('Google’dan geçerli bir yanıt gelmedi.', 'bad');
  return {
    access: json.access_token,
    expires: now + Math.max(60, (json.expires_in || 3600) - 60) * 1000,
    refresh: json.refresh_token || prev.refresh || null,
    scope: json.scope || prev.scope || '',
  };
}

/** Verilen izinlerde Drive var mı (kullanıcı onay ekranında Drive kutusunu kaldırmış olabilir) */
export const hasDriveScope = (scope) => String(scope || '').split(/\s+/).includes('https://www.googleapis.com/auth/drive.file');

/** 1) Kod iste: { userCode, url, deviceCode, interval, expiresIn } */
export async function startDevice(post, clientId) {
  const r = await post(DEVICE_URL, { client_id: clientId, scope: SCOPES.join(' ') });
  if (r.status !== 200 || !r.json?.device_code) {
    const err = r.json?.error;
    if (err === 'invalid_client' || err === 'unauthorized_client') throw new AuthError('Google istemci kimliği bu giriş türü için ayarlanmamış (TV ve sınırlı giriş cihazları türü gerekir).', 'config');
    if (err === 'invalid_scope') throw new AuthError('Google bu izni cihaz koduyla vermiyor.', 'config');
    throw new AuthError(`Google giriş kodu alınamadı${err ? ` (${err})` : ''}.`, 'http');
  }
  const j = r.json;
  return { userCode: j.user_code, url: j.verification_url || j.verification_uri || 'https://www.google.com/device', deviceCode: j.device_code, interval: Math.max(1, j.interval || 5), expiresIn: j.expires_in || 1800 };
}

/**
 * 2) Kullanıcı onaylayana kadar bekle. Dönen: tokenFrom(...)
 * sleep(ms) ve iptal (signal.aborted) dışarıdan verilir; testte beklemeden çalışır.
 */
export async function pollDevice(post, { clientId, clientSecret, deviceCode, interval = 5, expiresIn = 1800, sleep, signal, now = Date.now }) {
  let wait = interval;
  const end = now() + expiresIn * 1000;
  while (now() < end) {
    await sleep(wait * 1000);
    if (signal?.aborted) throw new AuthError('Bağlanma iptal edildi.', 'aborted');
    const r = await post(TOKEN_URL, { client_id: clientId, client_secret: clientSecret, device_code: deviceCode, grant_type: 'urn:ietf:params:oauth:grant-type:device_code' });
    if (r.status === 200 && r.json?.access_token) return tokenFrom(r.json, now());
    const err = r.json?.error;
    if (err === 'authorization_pending') continue;
    if (err === 'slow_down') {
      wait += 5;
      continue;
    }
    if (err === 'access_denied') throw new AuthError('Google’da izin verilmedi.', 'denied');
    if (err === 'expired_token') throw new AuthError('Kodun süresi doldu; yeniden dene.', 'expired');
    if (err === 'invalid_client') throw new AuthError('Google istemci bilgileri hatalı.', 'config');
    throw new AuthError(`Google girişi tamamlanamadı${err ? ` (${err})` : ''}.`, 'http');
  }
  throw new AuthError('Kodun süresi doldu; yeniden dene.', 'expired');
}

/** Yenileme anahtarıyla yeni erişim anahtarı */
export async function refreshAccess(post, { clientId, clientSecret, refresh, now = Date.now() }) {
  const r = await post(TOKEN_URL, { client_id: clientId, client_secret: clientSecret, refresh_token: refresh, grant_type: 'refresh_token' });
  if (r.status === 200 && r.json?.access_token) return tokenFrom(r.json, now, { refresh });
  if (r.json?.error === 'invalid_grant') throw new AuthError('Google oturumu sona ermiş ya da izin geri alınmış; yeniden bağlan.', 'revoked');
  if (r.status === 0) throw new AuthError('İnternete bağlanılamadı.', 'net');
  throw new AuthError(`Google oturumu yenilenemedi${r.json?.error ? ` (${r.json.error})` : ''}.`, 'http');
}
