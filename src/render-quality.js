// Görüntü kalitesi seçenekleri (saf yapılandırma; sahne src/scene.js içinde uygular).
// Yüksek: masaüstü ve güçlü telefon/tablet; Dengeli: orta sınıf telefon; Pil tasarrufu: eski cihazlar.
// Otomatik (varsayılan): ekran kartının sınıfına göre başlar, kare hızı düşerse kademe kademe iner, düzelince geri çıkar.

export const QUALITY = {
  high: { label: 'Yüksek', pixelRatio: 2, shadows: true, shadowSize: 2048, softShadows: true, environment: true, envIntensity: 0.36, hemi: 0.12, lights: 6, antialias: true, transmission: true, aniso: 16 },
  balanced: { label: 'Dengeli', pixelRatio: 1.5, shadows: true, shadowSize: 1024, softShadows: true, environment: true, envIntensity: 0.36, hemi: 0.12, lights: 3, antialias: true, transmission: false, aniso: 4 },
  low: { label: 'Pil tasarrufu', pixelRatio: 1, shadows: false, shadowSize: 512, softShadows: false, environment: false, envIntensity: 0, hemi: 1.2, lights: 0, antialias: false, transmission: false, aniso: 1 },
};
export const AUTO = 'auto';
export const QUALITY_KEYS = Object.keys(QUALITY);
const STORE = 'devre3b.quality';
const STORE_AUTO = 'devre3b.quality.auto';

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

/** Otomatik kalite basamakları: en pahalıdan en ucuza. */
export const AUTO_STEPS = [
  { q: 'high', pr: 2 },
  { q: 'high', pr: 1.5 },
  { q: 'balanced', pr: 1.5 },
  { q: 'balanced', pr: 1.25 },
  { q: 'low', pr: 1 },
];

// ------------------------------------------------------------------ ekran kartı sınıfı

/**
 * Ekran kartı adından (WEBGL_debug_renderer_info) kaba güç sınıfı: 'strong' | 'mid' | 'weak'.
 * Yalnız otomatik kipin nereden başlayıp nereye kadar çıkabileceğini belirler; asıl kararı ölçülen kare hızı verir.
 */
export function gpuClass(name) {
  const s = String(name || '').toLowerCase();
  if (!s) return 'mid';
  // yazılım çizici (ekran kartı yok ya da sürücü engelli)
  if (/swiftshader|llvmpipe|softpipe|software|basic render/.test(s)) return 'weak';
  let m = s.match(/adreno[^0-9]*(\d{3,4})/);
  if (m) {
    const n = +m[1];
    if (n >= 640) return 'strong'; // 640 ve üstü (Snapdragon 855+), 7xx, 8xx
    return n >= 530 ? 'mid' : 'weak';
  }
  if (/immortalis/.test(s)) return 'strong';
  m = s.match(/mali-?\s*g(\d{2,3})/);
  if (m) {
    const n = +m[1];
    if (n >= 600 || n === 77 || n === 78) return 'strong'; // G610/G615/G710/G715/G720…, G77, G78
    if (n === 76 || n === 72 || n === 68 || n === 57) return 'mid';
    return 'weak'; // G31, G51, G52, G71
  }
  if (/mali-?\s*(t|4|3)\d/.test(s)) return 'weak';
  m = s.match(/xclipse\s*(\d{3})/);
  if (m) return +m[1] >= 900 ? 'strong' : 'mid';
  if (/powervr/.test(s)) return /bxm|gm ?9/.test(s) ? 'mid' : 'weak';
  if (/apple/.test(s)) return 'strong';
  if (/nvidia|geforce|quadro|rtx|gtx|radeon|amd|arc\b/.test(s)) return 'strong';
  if (/intel|iris|uhd|hd graphics/.test(s)) return 'mid';
  return 'mid';
}

let _gpu = null;
/** Ekran kartının adı (geçici bir bağlamdan bir kez okunur); okunamazsa '' */
export function gpuName(env = globalThis) {
  if (_gpu != null) return _gpu;
  _gpu = '';
  try {
    const c = env.document?.createElement('canvas');
    const gl = c?.getContext('webgl2') || c?.getContext('webgl');
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      _gpu = String((ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    /* WebGL yok */
  }
  return _gpu;
}

/**
 * Otomatik kipin basamak aralığı: cap = çıkabileceği en iyi basamak, start = ilk açılışta başlayacağı basamak.
 * Masaüstü en üstten başlar. Dokunmatik cihazlarda ekran kartı sınıfı belirler: güçlü telefon/tablet Yüksek'e çıkabilir.
 */
export function autoRange(env = globalThis, gpu = '') {
  const cls = gpuClass(gpu);
  if (defaultQuality(env) === 'high') return { cap: 0, start: cls === 'weak' ? 2 : 0 };
  if (cls === 'strong') return { cap: 0, start: 1 };
  if (cls === 'mid') return { cap: 1, start: 2 };
  return { cap: 2, start: 3 };
}

/** Bu ekran kartında daha önce oturan otomatik basamak (yoksa null) */
export function savedAutoStep(gpu = '', env = globalThis) {
  try {
    const o = JSON.parse(env.localStorage?.getItem(STORE_AUTO) || 'null');
    if (o && o.g === gpu && Number.isInteger(o.s) && o.s >= 0 && o.s < AUTO_STEPS.length) return o.s;
  } catch {
    /* depolama yok ya da bozuk kayıt */
  }
  return null;
}

export function saveAutoStep(step, gpu = '', env = globalThis) {
  try {
    env.localStorage?.setItem(STORE_AUTO, JSON.stringify({ g: gpu, s: step }));
  } catch {
    /* depolama yok */
  }
}

/** Otomatik kipin bu cihazdaki başlangıcı: { cap, step } (hatırlanan basamak aralığa çekilir) */
export function autoStart(env = globalThis, gpu = gpuName(env)) {
  const { cap, start } = autoRange(env, gpu);
  const saved = savedAutoStep(gpu, env);
  return { cap, step: saved == null ? start : Math.max(cap, saved) };
}

// ana sahnenin o anki otomatik basamağı: robot/drone pencereleri aynı kademeyle açılır
let _live = null;
export function setLiveStep(i) {
  _live = Number.isInteger(i) ? i : null;
}
export function liveStep() {
  return _live;
}

/** Robot/drone penceresinin açılacağı basamak: sabit seçim ya da ana sahnenin o anki otomatik basamağı */
export function worldStep(env = globalThis) {
  const q = savedQuality(env);
  if (q !== AUTO && QUALITY[q]) return { q, pr: QUALITY[q].pixelRatio };
  return AUTO_STEPS[_live ?? autoStart(env).step];
}

// ------------------------------------------------------------------ kare zamanlaması

const HZ60 = 1000 / 60;

/**
 * Ekranın yenileme aralığını rAF çağrılarından kestirir (60 / 90 / 120 Hz).
 * tick(now, idle) her rAF çağrısında çağrılır; idle: son iki çağrıda çizim yapılmadı (GPU boşta).
 * Çizim sırasında ölçülen aralık yavaş ekranla yavaş GPU'yu ayırt edemez: 60 Hz'den yavaş bir ekran yalnız
 * boştayken de aynı aralık ölçülüyorsa kabul edilir (pil tasarrufunda 30 kareye sınırlanan cihazlar).
 */
export class RefreshMeter {
  constructor() {
    this.period = HZ60;
    this.last = 0;
    this.all = [];
    this.idle = [];
    this.n = 0;
  }

  /** Ekran 60 Hz'den yavaş görünüyor: ölçüm güvenilir değil, kalite yükseltilmez */
  get slow() {
    return this.period > 20;
  }

  tick(now, idle = false) {
    const dt = now - this.last;
    this.last = now;
    if (!(dt > 3 && dt < 70)) return this.period; // ilk çağrı ya da duraklama
    push(this.all, dt, 48);
    if (idle) push(this.idle, dt, 24);
    if (++this.n % 12 === 0) {
      const a = median(this.all);
      const i = this.idle.length >= 12 ? median(this.idle) : 0;
      if (i > 20 && a >= i * 0.9) this.period = i;
      else this.period = Math.max(4, Math.min(HZ60, a, i || Infinity));
    }
    return this.period;
  }
}

function push(a, v, max) {
  a.push(v);
  if (a.length > max) a.shift();
}

function median(a) {
  return [...a].sort((x, y) => x - y)[a.length >> 1];
}

/**
 * Kare hızı sınırı `budget` ms iken, yenileme aralığı `period` olan ekranda iki çizim arasında beklenen süre.
 * 60 Hz sınırıyla 90 Hz ekranda kareler 22,2 ms arayla gelir (iki yenilemede bir): bu yavaşlık değildir.
 */
export function expectedInterval(budget = HZ60, period = HZ60) {
  return Math.max(1, Math.ceil((budget - 1.5) / period - 0.02)) * period;
}

/**
 * Kare süresine göre kalite basamağı seçen saf denetleyici.
 * sample(ms, expect, climb) ardışık iki çizim arasındaki süreyle çağrılır; basamak değişirse yeni indeksi döndürür.
 *   expect: bu ekranda ve bu kare hızı sınırında beklenen aralık (expectedInterval); süre 60 Hz'e göre ölçeklenir
 *   climb: false ise kare hızı bilerek sınırlanmıştır (dokunmatikte simülasyon sürerken 30 kare): sınırı tutturan
 *          kare ne iyi ne kötü sayılır, yalnız sınırı da tutturamayan kare "yavaş"tır
 * - üstel ortalama 2 sn boyunca downMs'in üstündeyse bir basamak iner;
 * - upHold sn boyunca upMs'in altındaysa bir basamak çıkar (cap'i aşmadan);
 * - inilen basamağa geri çıkmak her seferinde iki kat daha uzun bekletir (salınım olmasın);
 * - aynı basamakta settle sn kalınınca `settled` true olur (basamak hatırlanabilir).
 */
export class AutoQuality {
  constructor({ cap = 0, step = cap, min = AUTO_STEPS.length - 1, downMs = 22, upMs = 18, downHold = 2, upHold = 8, settle = 20 } = {}) {
    Object.assign(this, { cap, step: Math.max(cap, Math.min(min, step)), min, downMs, upMs, downHold, upHold, settle });
    this.ema = 0;
    this.bad = 0;
    this.good = 0;
    this.stable = 0; // bu basamakta ölçülen toplam süre (sn)
    this.penalty = new Map(); // basamak → o basamağa çıkmadan önce beklenecek ek süre (sn)
  }

  get settled() {
    return this.stable >= this.settle;
  }

  reset() {
    this.ema = 0;
    this.bad = 0;
    this.good = 0;
  }

  sample(ms, expect = HZ60, climb = true) {
    if (!(ms > 0) || ms > 250) return null; // duraklama/arka plan boşluğu: ölçme
    const sec = ms / 1000;
    const norm = (ms * HZ60) / Math.max(expect, 1);
    this.stable += sec;
    if (!climb && norm <= this.downMs) {
      // sınırlı kare hızını tutturuyor: yukarı çıkmak için kanıt değil, aşağı inmek için de sebep değil
      this.ema = this.ema ? this.ema * 0.9 + Math.min(this.ema, this.downMs) * 0.1 : 0;
      this.bad = Math.max(0, this.bad - sec);
      this.good = 0;
      return null;
    }
    this.ema = this.ema ? this.ema * 0.9 + norm * 0.1 : norm;
    if (this.ema > this.downMs) {
      this.bad += sec;
      this.good = 0;
      if (this.bad >= this.downHold && this.step < this.min) {
        this.penalty.set(this.step, Math.min(240, (this.penalty.get(this.step) || 15) * 2));
        return this._go(this.step + 1);
      }
    } else if (this.ema < this.upMs) {
      this.good += sec;
      this.bad = 0;
      const target = this.step - 1;
      if (target >= this.cap && this.good >= this.upHold + (this.penalty.get(target) || 0)) return this._go(target);
    } else {
      this.bad = 0;
      this.good = 0;
    }
    return null;
  }

  _go(step) {
    this.step = step;
    this.stable = 0;
    this.reset();
    return step;
  }
}
