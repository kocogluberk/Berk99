// Mobil (iOS / Android, Capacitor) platform katmanı.
// Masaüstündeki window.devre arayüzünün telefonda karşılığını kurar; uygulamanın geri kalanı değişmeden çalışır:
//  - kaydet / dışa aktar → dosya önbelleğe yazılır, sistemin paylaş menüsüyle (Dosyalar, Drive, WhatsApp…) gönderilir
//  - aç → sistemin dosya seçicisi
//  - fotoğraftan tanıma → kullanıcının kendi Anthropic anahtarıyla doğrudan API'ye istek
//  - Android geri tuşu → açık pencereyi / paneli kapatır
import { Capacitor, CapacitorHttp, registerPlugin } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { App } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Preferences } from '@capacitor/preferences';
import { closeContextMenu, isContextMenuOpen } from '../ui/context-menu.js';

export const isNative = Capacitor.isNativePlatform();
export const mobilePlatform = isNative ? Capacitor.getPlatform() : null; // 'ios' | 'android' | null

/** Dosya adını güvenli hâle getirir (dizin ayırıcı ve denetim karakteri yok) */
export function safeFileName(name, fallback = 'dosya') {
  const s = String(name || '')
    .split(/[\\/]/)
    .pop()
    .replace(/[\u0000-\u001f<>:"|?*]/g, '_')
    .trim();
  return s && s !== '.' && s !== '..' ? s.slice(0, 120) : fallback;
}

async function shareFile(name, data, encoding) {
  const path = `paylas/${safeFileName(name)}`;
  const w = await Filesystem.writeFile({
    path,
    data,
    directory: Directory.Cache,
    recursive: true,
    ...(encoding === 'base64' ? {} : { encoding: Encoding.UTF8 }),
  });
  try {
    await Share.share({ title: name, files: [w.uri], dialogTitle: name });
  } catch (e) {
    // kullanıcı paylaş menüsünü kapattı
    if (/cancel/i.test(String(e?.message))) return { canceled: true };
    throw e;
  }
  return { canceled: false, filePath: name };
}

function pickFile(accept) {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = accept;
    inp.style.display = 'none';
    document.body.appendChild(inp);
    const done = (v) => {
      inp.remove();
      resolve(v);
    };
    inp.addEventListener('change', () => done(inp.files?.[0] || null));
    inp.addEventListener('cancel', () => done(null));
    inp.click();
  });
}

const KEY_RE = /^sk-ant-[A-Za-z0-9_-]{20,}$/;
const KEY_PREF = 'devre3b.anthropicKey';
const MEDIA = new Set(['image/jpeg', 'image/png', 'image/webp']);

/** Claude API isteği (masaüstündeki electron/vision.cjs ile aynı ayarlar) */
export function visionRequestBody(req) {
  return {
    model: 'claude-opus-5-5',
    max_tokens: 16000,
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
  };
}

/** API yanıtını masaüstüyle aynı { ok, spec | message } biçimine çevirir */
export function parseVisionResponse(status, body) {
  if (status === 401) return { ok: false, message: 'API anahtarı geçersiz ya da iptal edilmiş.' };
  if (status === 403) return { ok: false, message: 'Bu anahtarın bu modele erişimi yok.' };
  if (status === 429) return { ok: false, message: 'Kullanım sınırına ulaşıldı; biraz sonra tekrar dene.' };
  if (status >= 400) return { ok: false, message: `API hatası (${status}): ${body?.error?.message || 'bilinmeyen hata'}` };
  if (body?.stop_reason === 'refusal') return { ok: false, message: 'Görüntü işlenemedi (model isteği reddetti). Yarı otomatik modla devam edebilirsin.' };
  if (body?.stop_reason === 'max_tokens') return { ok: false, message: 'Yanıt yarım kaldı (devre çok kalabalık). Fotoğrafı kırpıp tekrar dene.' };
  const text = (body?.content || [])
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('');
  try {
    return { ok: true, spec: JSON.parse(text), model: body.model, usage: { input: body.usage?.input_tokens, output: body.usage?.output_tokens } };
  } catch {
    return { ok: false, message: 'Yanıt anlaşılamadı; tekrar dene.' };
  }
}

const readKey = async () => (await Preferences.get({ key: KEY_PREF })).value || null;

const vision = {
  hasKey: async () => !!(await readKey()),
  setKey: async (key) => {
    const k = typeof key === 'string' ? key.trim() : '';
    if (!KEY_RE.test(k)) return { ok: false, message: 'Anahtar “sk-ant-” ile başlamalı (console.anthropic.com → API Keys).' };
    await Preferences.set({ key: KEY_PREF, value: k });
    return { ok: true };
  },
  clearKey: async () => {
    await Preferences.remove({ key: KEY_PREF });
    return true;
  },
  recognize: async (req) => {
    const key = await readKey();
    if (!key) return { ok: false, message: 'Önce Anthropic API anahtarını gir.' };
    if (!req || typeof req.imageB64 !== 'string' || req.imageB64.length > 7_000_000) return { ok: false, message: 'Geçersiz görüntü (en fazla ~5 MB).' };
    if (!MEDIA.has(req.mediaType)) return { ok: false, message: 'Görüntü JPEG, PNG ya da WebP olmalı.' };
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'anthropic-beta': 'server-side-fallback-2026-07-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify(visionRequestBody(req)),
      });
      let body = null;
      try {
        body = await res.json();
      } catch {
        /* gövde yok */
      }
      return parseVisionResponse(res.status, body);
    } catch {
      return { ok: false, message: 'İnternete bağlanılamadı.' };
    }
  },
};

// Yapay zekâ asistanı: Anthropic SDK ilk kullanımda yüklenir; aynı anahtar, akışlı yanıt.
let chatStream = null;
const assistant = {
  hasKey: async () => !!(await readKey()),
  chat: async (body, onDelta) => {
    const key = await readKey();
    if (!key) return { ok: false, code: 'nokey', message: 'Önce Anthropic API anahtarını gir.' };
    const { default: Anthropic } = await import('@anthropic-ai/sdk');
    const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, timeout: 600_000, maxRetries: 2 });
    const stream = (chatStream = client.beta.messages.stream({ ...body, betas: ['server-side-fallback-2026-07-01'] }));
    stream.on('text', (text) => onDelta?.(text));
    try {
      const m = await stream.finalMessage();
      return { ok: true, message: { content: m.content, stop_reason: m.stop_reason, model: m.model, usage: m.usage } };
    } catch (e) {
      if (stream.aborted || e instanceof Anthropic.APIUserAbortError) return { ok: false, code: 'aborted', message: 'İptal edildi.' };
      if (e instanceof Anthropic.AuthenticationError) return { ok: false, code: 'auth', message: 'API anahtarı geçersiz ya da iptal edilmiş.' };
      if (e instanceof Anthropic.PermissionDeniedError) return { ok: false, message: 'Bu anahtarın bu modele erişimi yok.' };
      if (e instanceof Anthropic.RateLimitError) return { ok: false, message: 'Kullanım sınırına ulaşıldı; biraz sonra tekrar dene.' };
      if (e instanceof Anthropic.BadRequestError) return { ok: false, message: `İstek reddedildi: ${e.message}` };
      if (e instanceof Anthropic.APIConnectionError) return { ok: false, message: 'İnternete bağlanılamadı.' };
      if (e instanceof Anthropic.APIError) return { ok: false, message: `API hatası (${e.status}): ${e.message}` };
      return { ok: false, message: e?.message || String(e) };
    } finally {
      if (chatStream === stream) chatStream = null;
    }
  },
  cancel: async () => {
    chatStream?.abort();
    return true;
  },
};

/** Material Design 3 görünümü (Android) + dokunuşta dalgalanma efekti */
export function enableMd3() {
  const root = document.documentElement;
  if (root.classList.contains('md3-ready')) return;
  root.classList.add('md3', 'md3-ready');
  document.addEventListener(
    'pointerdown',
    (e) => {
      const b = e.target.closest?.('button, .chip, .strip-card');
      if (!b || b.disabled) return;
      b.classList.add('md-ripple-host');
      const r = b.getBoundingClientRect();
      const d = Math.max(r.width, r.height) * 2;
      const s = document.createElement('span');
      s.className = 'md-ripple';
      Object.assign(s.style, { width: `${d}px`, height: `${d}px`, left: `${e.clientX - r.left - d / 2}px`, top: `${e.clientY - r.top - d / 2}px` });
      b.appendChild(s);
      setTimeout(() => s.remove(), 500);
    },
    true,
  );
}

const HtmlPrint = registerPlugin('HtmlPrint'); // android/…/HtmlPrintPlugin.java

/** Mobilde window.devre'yi kurar (masaüstünde ve tarayıcıda hiçbir şey yapmaz) */
export function installMobilePlatform() {
  if (!isNative || window.devre) return;
  document.documentElement.classList.add('native', `native-${mobilePlatform}`);
  if (mobilePlatform === 'android') enableMd3();
  const menuHandlers = [];
  window.devre = {
    mobile: true,
    platform: mobilePlatform,
    saveCircuit: (json) => shareFile('devre.devre', json, 'utf8'),
    openCircuit: async () => {
      const f = await pickFile('.devre,.json,application/json,application/octet-stream');
      if (!f) return { canceled: true };
      if (f.size > 20 * 1024 * 1024) throw new Error('dosya çok büyük');
      return { canceled: false, filePath: f.name, content: await f.text() };
    },
    saveFile: (opts) => shareFile(opts.defaultPath, opts.data, opts.encoding),
    // Android'in yazdırma penceresi (yazıcı ya da "PDF olarak kaydet"); iOS'ta sayfa kendi içinden yazdırılır
    ...(mobilePlatform === 'android' ? { printHtml: (html, o) => HtmlPrint.print({ html, ...o }).then(() => ({}), (e) => ({ error: e.message })) } : {}),
    onMenu: (cb) => menuHandlers.push(cb),
    vision,
    assistant,
  };
  // iOS: içerik durum çubuğunun altına uzanır (CSS env(safe-area-inset-*) ile boşluk bırakılır);
  // Android: durum çubuğu ayrı şerit, rengi temaya uyar
  StatusBar.setOverlaysWebView({ overlay: mobilePlatform === 'ios' }).catch(() => {});
  // durum çubuğu rengi uygulamanın MD3 yüzey rengiyle aynı (tema değişince CSS değişkeninden okunur)
  const syncBar = () => {
    const light = document.documentElement.dataset.theme === 'light';
    StatusBar.setStyle({ style: light ? Style.Light : Style.Dark }).catch(() => {});
    if (mobilePlatform !== 'android') return;
    requestAnimationFrame(() => {
      const css = getComputedStyle(document.documentElement).getPropertyValue('--md-surface').trim();
      const color = /^#[0-9a-f]{6}$/i.test(css) ? css : light ? '#f6f6fd' : '#10122a';
      StatusBar.setBackgroundColor({ color }).catch(() => {});
    });
  };
  new MutationObserver(syncBar).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  syncBar();
  // Android geri tuşu: önce açık katmanı kapat, yoksa uygulamayı arka plana al
  App.addListener('backButton', () => {
    // en üstteki küçük katmanlar önce: bağlam menüsü, açılır menüler (⋮, proje, ayarlar), PCB 3B görünümü
    if (isContextMenuOpen()) {
      closeContextMenu();
      return;
    }
    const pop = [...document.querySelectorAll('.pop:not([hidden])')].find((p) => p.getClientRects().length);
    if (pop) {
      pop.hidden = true;
      return;
    }
    const pcb3d = document.querySelector('#pcb-modal:not([hidden]) .pcb-3d:not([hidden]) .pcb-3d-close');
    if (pcb3d) {
      pcb3d.click();
      return;
    }
    const esc = () => document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })) ?? window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    // Android yatay düzeni: açık yan sayfa (Dersler, Projeler…) önce kapanır
    if (document.documentElement.classList.contains('aland') && document.getElementById('app')?.classList.contains('drawer-open') && !document.querySelector('.cmdk:not([hidden]), .modal:not([hidden])')) {
      window.dispatchEvent(new CustomEvent('devre:close-sheet'));
      return;
    }
    const layer = document.querySelector('.cmdk:not([hidden]), .modal:not([hidden]), body.sheet-open');
    if (layer) {
      if (document.body.classList.contains('sheet-open') && !document.querySelector('.cmdk:not([hidden]), .modal:not([hidden])')) {
        window.dispatchEvent(new CustomEvent('devre:close-sheet'));
        return;
      }
      const close = layer.querySelector?.('.ds-close, [data-close]');
      if (close) close.click();
      else esc();
      return;
    }
    App.minimizeApp();
  });
}

/**
 * Google hesabı için platform uyarlayıcıları (src/cloud/account.js).
 * Android'de OAuth uçlarına yerel HTTP ile gidilir (WebView'in CORS kısıtına takılmaz);
 * dış adresler sistem tarayıcısında açılır.
 */
export function cloudAdapters() {
  const platform = window.devre?.google ? 'electron' : isNative ? mobilePlatform : 'web';
  const form = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v != null)).toString();
  const prefs = isNative
    ? {
        get: async (k) => (await Preferences.get({ key: k })).value,
        set: (k, v) => Preferences.set({ key: k, value: v }),
        remove: (k) => Preferences.remove({ key: k }),
      }
    : {
        get: async (k) => {
          try {
            return localStorage.getItem(k);
          } catch {
            return null;
          }
        },
        set: async (k, v) => {
          try {
            localStorage.setItem(k, v);
          } catch {
            /* depolama kapalı */
          }
        },
        remove: async (k) => {
          try {
            localStorage.removeItem(k);
          } catch {
            /* depolama kapalı */
          }
        },
      };
  const post = isNative
    ? async (url, o) => {
        try {
          const r = await CapacitorHttp.request({ url, method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, data: form(o), responseType: 'json' });
          const json = typeof r.data === 'string' ? JSON.parse(r.data || 'null') : r.data;
          return { status: r.status, json };
        } catch {
          return { status: 0, json: null };
        }
      }
    : async (url, o) => {
        try {
          const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form(o) });
          let json = null;
          try {
            json = await r.json();
          } catch {
            /* boş */
          }
          return { status: r.status, json };
        } catch {
          return { status: 0, json: null };
        }
      };
  const openUrl = (url) => {
    if (!/^https:\/\//.test(url)) return;
    if (isNative) {
      // Capacitor uygulama dışı adrese gidişi yakalayıp sistem tarayıcısında açar
      const a = document.createElement('a');
      a.href = url;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else window.open(url, '_blank', 'noopener');
  };
  return { platform, prefs, post, openUrl, fetch: (...a) => fetch(...a), sleep: (ms) => new Promise((r) => setTimeout(r, ms)) };
}

installMobilePlatform();
// tarayıcıda önizleme: ?md3 ile Android görünümü
if (!isNative && /[?&]md3\b/.test(globalThis.location?.search || '')) enableMd3();
