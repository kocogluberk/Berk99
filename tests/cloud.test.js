import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import crypto from 'node:crypto';
import { DriveClient, driveFileName, displayName, multipartBody, errorFrom, q, FOLDER_MIME, UPLOAD, DRIVE } from '../src/cloud/drive.js';
import { startDevice, pollDevice, refreshAccess, tokenFrom, hasDriveScope, formBody, SCOPES } from '../src/cloud/oauth.js';
import { configuredFor } from '../src/cloud/account.js';
import { hashText, validLink } from '../src/ui/cloud-panel.js';

const require = createRequire(import.meta.url);

/** Sahte Drive: dosyaları bellekte tutar, gelen istekleri kaydeder */
function fakeDrive({ folder = false } = {}) {
  const files = new Map();
  const log = [];
  let n = 0;
  if (folder) files.set('fold1234567', { id: 'fold1234567', name: 'Arcyra', mimeType: FOLDER_MIME, version: 1, parents: [] });
  const ok = (o) => ({ status: 200, text: JSON.stringify(o) });
  const request = async ({ method, url, headers, body }) => {
    log.push({ method, url, headers, body });
    const u = new URL(url);
    const id = decodeURIComponent(u.pathname.split('/files/')[1] || '');
    if (u.pathname.endsWith('/oauth2/v3/userinfo')) return ok({ email: 'a@b.c', name: 'Ada', picture: '' });
    if (method === 'GET' && u.pathname === '/drive/v3/files') {
      const query = u.searchParams.get('q');
      let list = [...files.values()];
      if (query.includes(`mimeType = '${FOLDER_MIME}'`)) list = list.filter((f) => f.mimeType === FOLDER_MIME && f.name === 'Arcyra');
      else {
        const parent = /'([^']+)' in parents/.exec(query)[1];
        list = list.filter((f) => f.parents?.includes(parent) && f.mimeType !== FOLDER_MIME && !f.trashed);
      }
      return ok({ files: list.map(({ content, ...m }) => m) });
    }
    if (method === 'POST' && u.pathname === '/drive/v3/files') {
      const m = JSON.parse(body);
      const f = { id: `fold${++n}xxxxxxx`, ...m, version: 1 };
      files.set(f.id, f);
      return ok({ id: f.id });
    }
    if (method === 'GET' && id) {
      const f = files.get(id);
      if (!f) return { status: 404, text: '{"error":{"message":"nf"}}' };
      if (u.searchParams.get('alt') === 'media') return { status: 200, text: f.content };
      const { content, ...m } = f;
      return ok({ ...m, size: String(content?.length || 0) });
    }
    if (u.pathname.startsWith('/upload/drive/v3/files')) {
      const boundary = /boundary=(.+)$/.exec(headers['Content-Type'])[1];
      const parts = body.split(`--${boundary}`);
      const meta = JSON.parse(parts[1].split('\r\n\r\n')[1]);
      const content = parts[2].split('\r\n\r\n').slice(1).join('\r\n\r\n').replace(/\r\n$/, '');
      if (method === 'POST') {
        const f = { id: `file${++n}xxxxxxx`, ...meta, content, version: 1, modifiedTime: '2026-12-09T10:00:00Z' };
        files.set(f.id, f);
        const { content: _, ...m } = f;
        return ok(m);
      }
      const f = files.get(id);
      Object.assign(f, meta, { content, version: f.version + 1 });
      const { content: _, ...m } = f;
      return ok(m);
    }
    if (method === 'PATCH' && id) {
      const f = files.get(id);
      Object.assign(f, JSON.parse(body));
      f.version++;
      const { content, ...m } = f;
      return ok(m);
    }
    return { status: 400, text: '' };
  };
  return { files, log, request };
}

test('drive: dosya adı, sorgu kaçışı, multipart gövdesi', () => {
  assert.equal(driveFileName('LED / direnç: deneme'), 'LED direnç deneme.devre');
  assert.equal(driveFileName(''), 'Devre.devre');
  assert.equal(driveFileName('x.devre'), 'x.devre');
  assert.equal(displayName('Robot.devre'), 'Robot');
  assert.equal(q("Ali'nin"), "'Ali\\'nin'");
  const { body, contentType } = multipartBody({ name: 'a.devre' }, '{"x":1}', 'BND');
  assert.equal(contentType, 'multipart/related; boundary=BND');
  assert.ok(body.startsWith('--BND\r\nContent-Type: application/json'));
  assert.ok(body.includes('\r\n\r\n{"name":"a.devre"}\r\n--BND\r\n'));
  assert.ok(body.endsWith('{"x":1}\r\n--BND--'));
});

test('drive: hata iletileri Türkçe ve türlü', () => {
  assert.equal(errorFrom(401, '').code, 'auth');
  assert.equal(errorFrom(403, JSON.stringify({ error: { errors: [{ reason: 'storageQuotaExceeded' }] } })).code, 'quota');
  assert.equal(errorFrom(403, JSON.stringify({ error: { errors: [{ reason: 'accessNotConfigured' }], message: 'Drive API has not been used' } })).code, 'config');
  assert.equal(errorFrom(404, '').code, 'notfound');
  assert.equal(errorFrom(0, '').code, 'net');
  assert.equal(errorFrom(429, '').code, 'rate');
});

test('drive: klasör oluşturma, kaydet, listele, indir, yeniden adlandır, çöpe at', async () => {
  const fd = fakeDrive();
  const d = new DriveClient(fd.request);
  assert.deepEqual(await d.user(), { email: 'a@b.c', name: 'Ada', picture: '' });
  const f = await d.save({ name: 'İlk devre', text: '{"app":"devre-3b"}' });
  assert.equal(f.name, 'İlk devre.devre');
  const folder = [...fd.files.values()].find((x) => x.mimeType === FOLDER_MIME);
  assert.ok(folder && folder.name === 'Arcyra');
  assert.deepEqual(fd.files.get(f.id).parents, [folder.id]);
  assert.equal(fd.files.get(f.id).appProperties.arcyra, 'circuit');
  // ikinci kayıtta klasör yeniden oluşturulmaz
  await d.save({ name: 'İkinci', text: '{}' });
  assert.equal([...fd.files.values()].filter((x) => x.mimeType === FOLDER_MIME).length, 1);
  const list = await d.list();
  assert.equal(list.length, 2);
  const got = await d.download(f.id);
  assert.equal(got.text, '{"app":"devre-3b"}');
  assert.equal(got.meta.name, 'İlk devre.devre');
  const r = await d.rename(f.id, 'Yeni ad');
  assert.equal(r.name, 'Yeni ad.devre');
  await d.trash(f.id);
  assert.equal((await d.list()).length, 1);
  await assert.rejects(d.download(f.id), (e) => e.code === 'notfound');
  // yalnız Drive ve kullanıcı bilgisi uçları kullanıldı
  assert.ok(fd.log.every((l) => l.url.startsWith(DRIVE) || l.url.startsWith(UPLOAD) || l.url.includes('/oauth2/v3/userinfo')));
});

test('drive: başka cihazda değişen dosya çakışma verir; force ile üzerine yazılır', async () => {
  const fd = fakeDrive({ folder: true });
  const a = new DriveClient(fd.request);
  const b = new DriveClient(fd.request);
  const f = await a.save({ name: 'Ortak', text: 'v1' });
  // B cihazı dosyayı açıp değiştirir
  const opened = await b.download(f.id);
  const fb = await b.save({ id: f.id, name: 'Ortak', text: 'v2-B', baseVersion: opened.meta.version });
  assert.equal(Number(fb.version), 2);
  // A cihazı eski sürüme dayanarak yazmak isterse durdurulur
  await assert.rejects(a.save({ id: f.id, name: 'Ortak', text: 'v2-A', baseVersion: f.version }), (e) => e.code === 'conflict' && Number(e.remote.version) === 2);
  assert.equal(fd.files.get(f.id).content, 'v2-B');
  // kullanıcı "üzerine yaz" derse
  await a.save({ id: f.id, name: 'Ortak', text: 'v2-A', baseVersion: f.version, force: true });
  assert.equal(fd.files.get(f.id).content, 'v2-A');
  // ağ hatası DriveError'a çevrilir
  const broken = new DriveClient(async () => {
    throw new Error('Failed to fetch');
  });
  await assert.rejects(broken.list(), (e) => e.code === 'net');
});

test('oauth: cihaz kodu akışı (bekle → yavaşla → onay)', async () => {
  const calls = [];
  const replies = [{ error: 'authorization_pending' }, { error: 'slow_down' }, { access_token: 'AT', refresh_token: 'RT', expires_in: 3599, scope: SCOPES.join(' ') }];
  const post = async (url, form) => {
    calls.push({ url, form });
    if (url.endsWith('/device/code')) return { status: 200, json: { device_code: 'DC', user_code: 'ABCD-EFGH', verification_url: 'https://www.google.com/device', interval: 5, expires_in: 1800 } };
    const r = replies.shift();
    return { status: r.access_token ? 200 : 428, json: r };
  };
  const d = await startDevice(post, '123-abc.apps.googleusercontent.com');
  assert.equal(d.userCode, 'ABCD-EFGH');
  assert.equal(calls[0].form.scope, 'openid email profile https://www.googleapis.com/auth/drive.file');
  const waits = [];
  let clock = 0;
  const tok = await pollDevice(post, { clientId: 'x', clientSecret: 'y', deviceCode: d.deviceCode, interval: d.interval, expiresIn: d.expiresIn, sleep: async (ms) => waits.push(ms), now: () => clock });
  assert.deepEqual(waits, [5000, 5000, 10000]);
  assert.equal(tok.access, 'AT');
  assert.equal(tok.refresh, 'RT');
  assert.ok(hasDriveScope(tok.scope));
  assert.equal(calls[1].form.grant_type, 'urn:ietf:params:oauth:grant-type:device_code');
});

test('oauth: reddetme, süre dolması, iptal, yenileme', async () => {
  const deny = async () => ({ status: 428, json: { error: 'access_denied' } });
  await assert.rejects(pollDevice(deny, { deviceCode: 'D', sleep: async () => {} }), (e) => e.code === 'denied');
  let clock = 0;
  const pending = async () => ({ status: 428, json: { error: 'authorization_pending' } });
  await assert.rejects(
    pollDevice(pending, {
      deviceCode: 'D',
      interval: 5,
      expiresIn: 12,
      sleep: async (ms) => {
        clock += ms;
      },
      now: () => clock,
    }),
    (e) => e.code === 'expired',
  );
  const sig = { aborted: true };
  await assert.rejects(pollDevice(pending, { deviceCode: 'D', sleep: async () => {}, signal: sig }), (e) => e.code === 'aborted');
  const bad = await startDevice(async () => ({ status: 401, json: { error: 'invalid_client' } }), 'x').catch((e) => e);
  assert.equal(bad.code, 'config');
  // yenileme: yeni yenileme anahtarı gelmezse eskisi korunur
  const t1 = await refreshAccess(async () => ({ status: 200, json: { access_token: 'A2', expires_in: 3600 } }), { refresh: 'R1', now: 1000 });
  assert.equal(t1.refresh, 'R1');
  assert.equal(t1.expires, 1000 + 3540 * 1000);
  await assert.rejects(refreshAccess(async () => ({ status: 400, json: { error: 'invalid_grant' } }), { refresh: 'R1' }), (e) => e.code === 'revoked');
  assert.throws(() => tokenFrom({}), /geçerli/);
  assert.equal(formBody({ a: 'b c', d: null, e: 'ş' }), 'a=b%20c&e=%C5%9F');
  assert.equal(hasDriveScope('openid email'), false);
});

test('hesap: platforma göre yapılandırma denetimi', () => {
  const cfg = { web: '123-abc.apps.googleusercontent.com', desktop: { id: '123-def.apps.googleusercontent.com', secret: 'GOCSPX-xxxxxxxx' }, tv: { id: 'bad', secret: '' } };
  assert.equal(configuredFor('web', cfg), true);
  assert.equal(configuredFor('electron', cfg), true);
  assert.equal(configuredFor('android', cfg), false);
  assert.equal(configuredFor('electron', { ...cfg, desktop: { id: cfg.desktop.id, secret: '' } }), false);
});

test('Windows: PKCE, giriş adresi ve yalnız Drive uçlarına izin', () => {
  const g = require('../electron/google.cjs');
  const { verifier, challenge } = g.pkce();
  assert.ok(verifier.length >= 43 && verifier.length <= 128 && /^[\w-]+$/.test(verifier));
  assert.equal(challenge, crypto.createHash('sha256').update(verifier).digest('base64url'));
  const u = new URL(g.authUrl({ clientId: 'C', redirect: 'http://127.0.0.1:5000', challenge, state: 'S' }));
  assert.equal(u.origin + u.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.equal(u.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(u.searchParams.get('access_type'), 'offline');
  assert.equal(u.searchParams.get('scope'), 'openid email profile https://www.googleapis.com/auth/drive.file');
  for (const ok of ['https://www.googleapis.com/drive/v3/files?q=x', 'https://www.googleapis.com/upload/drive/v3/files/abc?uploadType=multipart', 'https://www.googleapis.com/oauth2/v3/userinfo']) assert.ok(g.allowedUrl(ok), ok);
  for (const no of ['http://www.googleapis.com/drive/v3/files', 'https://evil.com/drive/v3/files', 'https://www.googleapis.com/gmail/v1/users/me/messages', 'https://www.googleapis.com.evil.com/drive/v3/', 'https://www.googleapis.com/oauth2/v3/userinfo/x', 'not a url']) assert.ok(!g.allowedUrl(no), no);
});

test('Drive bağlantısı: içerik özeti ve geri yüklenen kaydın denetimi', () => {
  assert.equal(hashText('abc'), hashText('abc'));
  assert.notEqual(hashText('abc'), hashText('abd'));
  assert.ok(validLink({ id: '1AbC-dEf_ghIJ', name: 'x', version: 3 }));
  assert.ok(!validLink({ id: '../../etc', name: 'x', version: 3 }));
  assert.ok(!validLink({ id: '1AbCdEfghIJ', name: 'x', version: 'abc' }));
  assert.ok(!validLink(null));
});
