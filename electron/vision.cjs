// Fotoğraftan devre tanıma: kullanıcının kendi Anthropic API anahtarıyla Claude'a sorar.
// Anahtar yalnızca ana süreçte, işletim sisteminin şifreli deposuyla (safeStorage) saklanır; arayüze hiç gönderilmez.
const { app, ipcMain, safeStorage } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');

const keyFile = () => path.join(app.getPath('userData'), 'anthropic.key');

async function readKey() {
  try {
    const buf = await fs.readFile(keyFile());
    return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(buf) : null;
  } catch {
    return null;
  }
}

const KEY_RE = /^sk-ant-[A-Za-z0-9_-]{20,}$/;
const MEDIA = new Set(['image/jpeg', 'image/png', 'image/webp']);

function register() {
  ipcMain.handle('vision:hasKey', async () => !!(await readKey()));

  ipcMain.handle('vision:setKey', async (_e, key) => {
    const k = typeof key === 'string' ? key.trim() : '';
    if (!KEY_RE.test(k)) return { ok: false, message: 'Anahtar “sk-ant-” ile başlamalı (console.anthropic.com → API Keys).' };
    if (!safeStorage.isEncryptionAvailable()) return { ok: false, message: 'Bu bilgisayarda şifreli saklama kullanılamıyor; anahtar kaydedilmedi.' };
    await fs.writeFile(keyFile(), safeStorage.encryptString(k));
    return { ok: true };
  });

  ipcMain.handle('vision:clearKey', async () => {
    await fs.rm(keyFile(), { force: true });
    return true;
  });

  ipcMain.handle('vision:recognize', async (_e, req) => {
    const key = await readKey();
    if (!key) return { ok: false, message: 'Önce Anthropic API anahtarını gir.' };
    if (!req || typeof req.imageB64 !== 'string' || req.imageB64.length > 7_000_000 || !/^[A-Za-z0-9+/=]+$/.test(req.imageB64.slice(0, 200))) return { ok: false, message: 'Geçersiz görüntü (en fazla ~5 MB).' };
    if (!MEDIA.has(req.mediaType)) return { ok: false, message: 'Görüntü JPEG, PNG ya da WebP olmalı.' };
    if (typeof req.prompt !== 'string' || req.prompt.length > 20000 || typeof req.schema !== 'object' || !req.schema) return { ok: false, message: 'Geçersiz istek.' };

    const Anthropic = require('@anthropic-ai/sdk').default;
    const client = new Anthropic({ apiKey: key, timeout: 240_000 });
    try {
      const res = await client.beta.messages.create({
        model: 'claude-opus-5-5',
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'high', format: { type: 'json_schema', schema: req.schema } },
        messages: [
          {
            role: 'user',
            content: [
              { type: 'image', source: { type: 'base64', media_type: req.mediaType, data: req.imageB64 } },
              { type: 'text', text: req.prompt },
            ],
          },
        ],
      });
      if (res.stop_reason === 'refusal') return { ok: false, message: 'Görüntü işlenemedi (model isteği reddetti). Yarı otomatik modla devam edebilirsin.' };
      if (res.stop_reason === 'max_tokens') return { ok: false, message: 'Yanıt yarım kaldı (devre çok kalabalık). Fotoğrafı kırpıp tekrar dene.' };
      const text = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
      let spec;
      try {
        spec = JSON.parse(text);
      } catch {
        return { ok: false, message: 'Yanıt anlaşılamadı; tekrar dene.' };
      }
      return { ok: true, spec, model: res.model, usage: { input: res.usage?.input_tokens, output: res.usage?.output_tokens } };
    } catch (e) {
      if (e instanceof Anthropic.AuthenticationError) return { ok: false, message: 'API anahtarı geçersiz ya da iptal edilmiş.' };
      if (e instanceof Anthropic.PermissionDeniedError) return { ok: false, message: 'Bu anahtarın bu modele erişimi yok.' };
      if (e instanceof Anthropic.RateLimitError) return { ok: false, message: 'Kullanım sınırına ulaşıldı; biraz sonra tekrar dene.' };
      if (e instanceof Anthropic.BadRequestError) return { ok: false, message: `İstek reddedildi: ${e.message}` };
      if (e instanceof Anthropic.APIConnectionError) return { ok: false, message: 'İnternete bağlanılamadı.' };
      if (e instanceof Anthropic.APIError) return { ok: false, message: `API hatası (${e.status}): ${e.message}` };
      return { ok: false, message: e.message || String(e) };
    }
  });
}

module.exports = { register, readKey };
