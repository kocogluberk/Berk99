// Google Drive istemcisi (Drive API v3, yalnız "drive.file" izni: uygulamanın kendi oluşturduğu dosyalar).
// Devreler Drive'da "Arcyra" klasöründe .devre dosyası olarak durur; böylece aynı Google hesabıyla
// giriş yapılan her cihazda (Windows, Android, tarayıcı) açılabilir.
//
// Ağ isteği platforma göre değişir, bu yüzden dışarıdan verilir:
//   request({ method, url, headers, body }) → Promise<{ status, text }>
// (Windows'ta ana süreç yetki başlığını kendisi ekler; Android'de ve tarayıcıda erişim anahtarı JS'tedir.)

export const DRIVE = 'https://www.googleapis.com/drive/v3';
export const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
export const USERINFO = 'https://www.googleapis.com/oauth2/v3/userinfo';
export const FOLDER_NAME = 'Arcyra';
export const FOLDER_MIME = 'application/vnd.google-apps.folder';
export const FILE_MIME = 'application/json';
export const EXT = '.devre';
const FIELDS = 'id,name,modifiedTime,version,size,appProperties';

export class DriveError extends Error {
  constructor(message, { status = 0, code = '' } = {}) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Drive sorgusu için tek tırnaklı dizgi */
export const q = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

/** Kullanıcının verdiği addan güvenli dosya adı (uzantı eklenir) */
export function driveFileName(name) {
  const base =
    String(name || '')
      .replace(/\.devre$/i, '')
      .replace(/[\u0000-\u001f/\\<>:"|?*]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 100) || 'Devre';
  return base + EXT;
}

/** Dosya adından gösterilecek ad (uzantısız) */
export const displayName = (fileName) => String(fileName || '').replace(/\.devre$/i, '');

/** multipart/related gövdesi: önce JSON üst veri, sonra içerik (Drive "multipart" yükleme biçimi) */
export function multipartBody(metadata, content, boundary = 'arcyra' + Math.random().toString(36).slice(2, 12)) {
  const body =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\nContent-Type: ${FILE_MIME}; charset=UTF-8\r\n\r\n${content}\r\n` +
    `--${boundary}--`;
  return { body, contentType: `multipart/related; boundary=${boundary}` };
}

/** Hata yanıtını kullanıcıya gösterilecek Türkçe iletiye çevirir */
export function errorFrom(status, text) {
  let reason = '';
  let msg = '';
  try {
    const j = JSON.parse(text);
    reason = j?.error?.errors?.[0]?.reason || j?.error?.status || '';
    msg = j?.error?.message || '';
  } catch {
    /* JSON değil */
  }
  if (status === 401) return new DriveError('Google oturumunun süresi doldu; yeniden bağlan.', { status, code: 'auth' });
  if (status === 403 && /storageQuota|quotaExceeded/i.test(reason)) return new DriveError('Google Drive depolama alanın dolu.', { status, code: 'quota' });
  if (status === 403 && /accessNotConfigured|SERVICE_DISABLED/i.test(reason + msg)) return new DriveError('Bu uygulamanın Google Cloud projesinde Drive API açık değil.', { status, code: 'config' });
  if (status === 403 && /insufficient|PERMISSION/i.test(reason + msg)) return new DriveError('Drive izni verilmemiş; bağlanırken Drive iznini onayla.', { status, code: 'scope' });
  if (status === 403 || status === 429) return new DriveError('Google şu an çok fazla istek alıyor; biraz sonra tekrar dene.', { status, code: 'rate' });
  if (status === 404) return new DriveError('Dosya Drive’da bulunamadı (silinmiş ya da çöpe atılmış olabilir).', { status, code: 'notfound' });
  if (status === 0) return new DriveError('İnternete bağlanılamadı.', { status, code: 'net' });
  return new DriveError(`Drive hatası (${status})${msg ? ': ' + msg : ''}`, { status, code: 'http' });
}

export class DriveClient {
  /** @param request ({method,url,headers,body}) → {status,text} */
  constructor(request) {
    this.request = request;
    this.folderId = null;
  }

  async call(method, url, { headers = {}, body, raw = false } = {}) {
    let r;
    try {
      r = await this.request({ method, url, headers, body });
    } catch (e) {
      if (e instanceof DriveError) throw e;
      throw new DriveError(e?.message || 'İnternete bağlanılamadı.', { code: 'net' });
    }
    if (!r || r.status < 200 || r.status >= 300) throw errorFrom(r?.status || 0, r?.text || '');
    if (raw) return r.text;
    if (!r.text) return {};
    try {
      return JSON.parse(r.text);
    } catch {
      throw new DriveError('Drive’dan beklenmeyen yanıt geldi.', { code: 'parse' });
    }
  }

  /** Oturum açan hesabın adı, e-postası, resmi */
  async user() {
    const u = await this.call('GET', USERINFO);
    return { email: u.email || '', name: u.name || u.email || '', picture: u.picture || '' };
  }

  /** "Arcyra" klasörü: yoksa oluşturur (yalnız uygulamanın oluşturduğu klasör görünür) */
  async folder() {
    if (this.folderId) return this.folderId;
    const query = `name = ${q(FOLDER_NAME)} and mimeType = ${q(FOLDER_MIME)} and trashed = false`;
    const r = await this.call('GET', `${DRIVE}/files?q=${encodeURIComponent(query)}&spaces=drive&fields=files(id,name)&pageSize=10`);
    if (r.files?.length) return (this.folderId = r.files[0].id);
    const c = await this.call('POST', `${DRIVE}/files?fields=id`, {
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ name: FOLDER_NAME, mimeType: FOLDER_MIME, appProperties: { arcyra: 'folder' } }),
    });
    return (this.folderId = c.id);
  }

  /** Klasördeki devreler, en son değişen önce */
  async list() {
    const folder = await this.folder();
    const query = `${q(folder)} in parents and trashed = false and mimeType != ${q(FOLDER_MIME)}`;
    const out = [];
    let token = '';
    for (let page = 0; page < 10; page++) {
      const r = await this.call('GET', `${DRIVE}/files?q=${encodeURIComponent(query)}&orderBy=modifiedTime desc&pageSize=100&fields=nextPageToken,files(${FIELDS})${token ? '&pageToken=' + encodeURIComponent(token) : ''}`);
      out.push(...(r.files || []));
      if (!r.nextPageToken) break;
      token = r.nextPageToken;
    }
    return out.filter((f) => /\.devre$/i.test(f.name) || f.appProperties?.arcyra === 'circuit');
  }

  async meta(id) {
    return this.call('GET', `${DRIVE}/files/${encodeURIComponent(id)}?fields=${FIELDS},trashed`);
  }

  /** Dosyayı indir: { text, meta } */
  async download(id) {
    const meta = await this.meta(id);
    if (meta.trashed) throw new DriveError('Dosya Drive’da çöp kutusunda.', { code: 'notfound', status: 404 });
    if (Number(meta.size) > 5 * 1024 * 1024) throw new DriveError('Dosya çok büyük.', { code: 'size' });
    const text = await this.call('GET', `${DRIVE}/files/${encodeURIComponent(id)}?alt=media`, { raw: true });
    return { text, meta };
  }

  /**
   * Kaydet. id varsa günceller, yoksa klasörde yeni dosya açar.
   * baseVersion: dosya bu cihazda açıldığında/son kaydedildiğinde Drive'daki sürüm. Drive'daki sürüm
   * bundan yeniyse (başka cihazda değişmiş) "conflict" hatası verilir; force ile üzerine yazılır.
   */
  async save({ id = null, name, text, baseVersion = null, force = false }) {
    const fileName = driveFileName(name);
    if (id) {
      if (!force && baseVersion != null) {
        const m = await this.meta(id);
        if (m.trashed) throw new DriveError('Dosya Drive’da çöp kutusunda.', { code: 'notfound', status: 404 });
        if (Number(m.version) > Number(baseVersion)) {
          const e = new DriveError('Bu devre başka bir cihazda değiştirilmiş.', { code: 'conflict' });
          e.remote = m;
          throw e;
        }
      }
      const { body, contentType } = multipartBody({ name: fileName }, text);
      return this.call('PATCH', `${UPLOAD}/files/${encodeURIComponent(id)}?uploadType=multipart&fields=${FIELDS}`, { headers: { 'Content-Type': contentType }, body });
    }
    const folder = await this.folder();
    const { body, contentType } = multipartBody({ name: fileName, parents: [folder], mimeType: FILE_MIME, appProperties: { arcyra: 'circuit' } }, text);
    return this.call('POST', `${UPLOAD}/files?uploadType=multipart&fields=${FIELDS}`, { headers: { 'Content-Type': contentType }, body });
  }

  async rename(id, name) {
    return this.call('PATCH', `${DRIVE}/files/${encodeURIComponent(id)}?fields=${FIELDS}`, {
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ name: driveFileName(name) }),
    });
  }

  /** Çöp kutusuna taşır (Drive'dan 30 gün içinde geri alınabilir) */
  async trash(id) {
    return this.call('PATCH', `${DRIVE}/files/${encodeURIComponent(id)}?fields=id`, {
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ trashed: true }),
    });
  }
}
