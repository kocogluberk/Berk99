// Yapay zekâ asistanı: arayüzün kurduğu Claude isteğini kullanıcının kendi anahtarıyla akışlı gönderir.
// Anahtar yalnızca ana süreçte kalır (vision.cjs ile aynı şifreli dosya); metin parçaları 'assistant:delta' ile gelir.
const { ipcMain } = require('electron');
const { readKey } = require('./vision.cjs');

const MODEL = 'claude-opus-5-5';
const streams = new Map(); // istek kimliği → akış (iptal için)

/** Arayüzden gelen gövdeyi sınırla: model ve beta sabit, boyut makul. */
function sanitize(body) {
  if (!body || typeof body !== 'object' || !Array.isArray(body.messages) || !body.messages.length) return null;
  if (JSON.stringify(body).length > 1_500_000) return null;
  return {
    model: MODEL,
    max_tokens: Math.min(Math.max(1024, body.max_tokens | 0), 64000),
    thinking: { type: 'adaptive' },
    output_config: { effort: ['low', 'medium', 'high'].includes(body.output_config?.effort) ? body.output_config.effort : 'medium' },
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: body.system,
    tools: Array.isArray(body.tools) ? body.tools : undefined,
    messages: body.messages,
  };
}

function register() {
  ipcMain.handle('assistant:hasKey', async () => !!(await readKey()));

  ipcMain.handle('assistant:cancel', (_e, id) => {
    streams.get(id)?.abort();
    return true;
  });

  ipcMain.handle('assistant:chat', async (e, req) => {
    const key = await readKey();
    if (!key) return { ok: false, code: 'nokey', message: 'Önce Anthropic API anahtarını gir.' };
    const id = typeof req?.id === 'string' ? req.id : '';
    const params = sanitize(req?.body);
    if (!id || !params) return { ok: false, message: 'Geçersiz istek.' };

    const Anthropic = require('@anthropic-ai/sdk').default;
    const client = new Anthropic({ apiKey: key, timeout: 600_000, maxRetries: 2 });
    let stream = null;
    try {
      stream = client.beta.messages.stream(params);
      streams.set(id, stream);
      stream.on('text', (text) => {
        if (!e.sender.isDestroyed()) e.sender.send('assistant:delta', { id, text });
      });
      const message = await stream.finalMessage();
      return { ok: true, message: { content: message.content, stop_reason: message.stop_reason, model: message.model, usage: message.usage } };
    } catch (err) {
      if (stream?.aborted || err instanceof Anthropic.APIUserAbortError) return { ok: false, code: 'aborted', message: 'İptal edildi.' };
      if (err instanceof Anthropic.AuthenticationError) return { ok: false, code: 'auth', message: 'API anahtarı geçersiz ya da iptal edilmiş.' };
      if (err instanceof Anthropic.PermissionDeniedError) return { ok: false, message: 'Bu anahtarın bu modele erişimi yok.' };
      if (err instanceof Anthropic.RateLimitError) return { ok: false, message: 'Kullanım sınırına ulaşıldı; biraz sonra tekrar dene.' };
      if (err instanceof Anthropic.BadRequestError) return { ok: false, message: `İstek reddedildi: ${err.message}` };
      if (err instanceof Anthropic.APIConnectionError) return { ok: false, message: 'İnternete bağlanılamadı.' };
      if (err instanceof Anthropic.APIError) return { ok: false, message: `API hatası (${err.status}): ${err.message}` };
      return { ok: false, message: err?.message || String(err) };
    } finally {
      streams.delete(id);
    }
  });
}

module.exports = { register, sanitize };
