// Görüntü kalitesi seçenekleri (saf yapılandırma; sahne src/scene.js içinde uygular).
// Yüksek: masaüstü; Dengeli: telefon/tablet; Pil tasarrufu: eski cihazlar.
// Otomatik (varsayılan): cihazın üst sınırından başlar, kare hızı düşerse kademe kademe iner.

export const QUALITY = {
  high: { label: 'Yüksek', pixelRatio: 2, shadows: true, shadowSize: 2048, softShadows: true, environment: true, envIntensity: 0.5, hemi: 0.3, lights: 6, antialias: true, transmission: true, aniso: 8 },
  balanced: { label: 'Dengeli', pixelRatio: 1.5, shadows: true, shadowSize: 1024, softShadows: false, environment: true, envIntensity: 0.45, hemi: 0.35, lights: 3, antialias: true, transmission: false, aniso: 4 },
  low: { label: 'Pil tasarrufu', pixelRatio: 1, shadows: false, shadowSize: 512, softShadows: false, environment: false, envIntensity: 0, hemi: 0.95, lights: 0, antialias: false, transmission: false, aniso: 1 },
};
export const AUTO = 'auto';
export const QUALITY_KEYS = Object.keys(QUALITY);
const STORE = 'devre3b.quality';

/** Dokunmatik (kaba işaretçili) cihazlarda dengeli, diğerlerinde yüksek */
export function defaultQuality(env = globalThis) {
  const coarse = typeof env.matchMedia === 'function' && env.matchMedia('(pointer: coarse)').matches;
  return coarse ? 'balanced' : 'high';
}

/** Kayıtlı seçim: 'auto' ya da sabit bir kalite. Kayıt yoksa otomatik. */
export function savedQuality(env = globalThis) {
  try {
    const q = env.localStorage?.getItem(STORE);
    if (q && (QUALITY[q] || q === AUTO)) return q;
  } catch {
    /* depolama yok */
  }
  return AUTO;
}

export function saveQuality(q, env = globalThis) {
  try {
    env.localStorage?.setItem(STORE, q);
  } catch {
    /* depolama yok */
  }
}

/** Cihazın piksel oranına göre uygulanacak gerçek oran (pr: kademe üst sınırı) */
export function pixelRatioFor(q, dpr = 1, pr = Infinity) {
  return Math.min(dpr || 1, (QUALITY[q] || QUALITY.high).pixelRatio, pr);
}

/** Otomatik kalite kademeleri: en pahalıdan en ucuza. */
export const AUTO_STEPS = [
  { q: 'high', pr: 2 },
  { q: 'balanced', pr: 1.5 },
  { q: 'balanced', pr: 1.25 },
  { q: 'low', pr: 1 },
];

/** Cihazın otomatik kipte başlayacağı (ve aşmayacağı) kademe */
export function autoCap(env = globalThis) {
  // Android/iOS uygulaması: yüksek DPI'lı küçük ekran, sınırlı GPU → 1,25 piksel oranından başla
  if (isNativeApp(env)) return 2;
  return defaultQuality(env) === 'high' ? 0 : 1;
}

/** Capacitor yerel uygulaması içinde mi? */
export function isNativeApp(env = globalThis) {
  try {
    return !!env.Capacitor?.isNativePlatform?.();
  } catch {
    return false;
  }
}

/**
 * Kare süresine göre kalite kademesi seçen saf denetleyici.
 * sample(ms) ardışık iki çizim arasındaki süreyle çağrılır; kademe değişirse yeni indeksi döndürür.
 * - üstel ortalama 2 sn boyunca downMs'in üstündeyse bir kademe iner;
 * - upHold sn boyunca upMs'in altındaysa bir kademe çıkar (cap'i aşmadan);
 * - inilen kademeye geri çıkmak her seferinde iki kat daha uzun bekletir (salınım olmasın).
 */
export class AutoQuality {
  constructor({ cap = 0, step = cap, min = AUTO_STEPS.length - 1, downMs = 22, upMs = 18, downHold = 2, upHold = 8 } = {}) {
    Object.assign(this, { cap, step: Math.max(cap, Math.min(min, step)), min, downMs, upMs, downHold, upHold });
    this.ema = 0;
    this.bad = 0;
    this.good = 0;
    this.penalty = new Map(); // kademe → o kademeye çıkmadan önce beklenecek ek süre (sn)
  }

  reset() {
    this.ema = 0;
    this.bad = 0;
    this.good = 0;
  }

  sample(ms) {
    if (!(ms > 0) || ms > 250) return null; // duraklama/arka plan boşluğu: ölçme
    this.ema = this.ema ? this.ema * 0.9 + ms * 0.1 : ms;
    const sec = ms / 1000;
    if (this.ema > this.downMs) {
      this.bad += sec;
      this.good = 0;
      if (this.bad >= this.downHold && this.step < this.min) {
        this.penalty.set(this.step, Math.min(240, (this.penalty.get(this.step) || 15) * 2));
        this.step++;
        this.reset();
        return this.step;
      }
    } else if (this.ema < this.upMs) {
      this.good += sec;
      this.bad = 0;
      const target = this.step - 1;
      if (target >= this.cap && this.good >= this.upHold + (this.penalty.get(target) || 0)) {
        this.step = target;
        this.reset();
        return this.step;
      }
    } else {
      this.bad = 0;
      this.good = 0;
    }
    return null;
  }
}
