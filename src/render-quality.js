// Görüntü kalitesi seçenekleri (saf yapılandırma; sahne src/scene.js içinde uygular).
// Yüksek: masaüstü; Dengeli: telefon/tablet varsayılanı; Pil tasarrufu: eski cihazlar.

export const QUALITY = {
  high: { label: 'Yüksek', pixelRatio: 2, shadows: true, shadowSize: 2048, softShadows: true, environment: true, envIntensity: 0.5, hemi: 0.3 },
  balanced: { label: 'Dengeli', pixelRatio: 1.5, shadows: true, shadowSize: 1024, softShadows: false, environment: true, envIntensity: 0.45, hemi: 0.35 },
  low: { label: 'Pil tasarrufu', pixelRatio: 1, shadows: false, shadowSize: 512, softShadows: false, environment: false, envIntensity: 0, hemi: 0.95 },
};
export const QUALITY_KEYS = Object.keys(QUALITY);
const STORE = 'devre3b.quality';

/** Dokunmatik (kaba işaretçili) cihazlarda dengeli, diğerlerinde yüksek */
export function defaultQuality(env = globalThis) {
  const coarse = typeof env.matchMedia === 'function' && env.matchMedia('(pointer: coarse)').matches;
  return coarse ? 'balanced' : 'high';
}

export function savedQuality(env = globalThis) {
  try {
    const q = env.localStorage?.getItem(STORE);
    if (q && QUALITY[q]) return q;
  } catch {
    /* depolama yok */
  }
  return defaultQuality(env);
}

export function saveQuality(q, env = globalThis) {
  try {
    env.localStorage?.setItem(STORE, q);
  } catch {
    /* depolama yok */
  }
}

/** Cihazın piksel oranına göre uygulanacak gerçek oran */
export function pixelRatioFor(q, dpr = 1) {
  return Math.min(dpr || 1, (QUALITY[q] || QUALITY.high).pixelRatio);
}
