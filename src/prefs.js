// Kullanıcı tercihleri (Ayarlar penceresi): tek yerde, tarayıcıda/uygulamada kalıcı.
// Okuma ve yazma try/catch içinde: gizli pencerede ya da depolama kapalıyken varsayılanlarla çalışır.

const KEY = 'devre3b.prefs';

export const PREF_DEFAULTS = {
  labelSize: 'normal', // 'small' | 'normal' | 'large'
  declutter: true, // yakın parçaların etiketleri üst üste binmesin
  viewCube: true, // Android: görünüm küpü
  avoidOverlap: true, // yeni / yapıştırılan parça boş yere konsun
  dropNudge: true, // başka parçanın üstüne bırakılan parça yanına kaysın
  carryRiders: true, // breadboard taşınınca takılı parçalar da gelsin
  damping: true, // kamera yumuşak (sönümlü) dönsün
  haptics: true, // dokunmatikte titreşimli geri bildirim
};

let cache = null;

function load() {
  if (cache) return cache;
  cache = { ...PREF_DEFAULTS };
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (raw) {
      const v = JSON.parse(raw);
      for (const k of Object.keys(PREF_DEFAULTS)) if (typeof v[k] === typeof PREF_DEFAULTS[k]) cache[k] = v[k];
    }
  } catch {
    /* depolama yok: varsayılanlar */
  }
  return cache;
}

const listeners = new Set();

export function pref(k) {
  return load()[k];
}

export function setPref(k, v) {
  const p = load();
  if (p[k] === v) return;
  p[k] = v;
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(p));
  } catch {
    /* kalıcı olmasa da oturum boyunca geçerli */
  }
  for (const fn of listeners) fn(k, v);
}

export function resetPrefs() {
  for (const k of Object.keys(PREF_DEFAULTS)) setPref(k, PREF_DEFAULTS[k]);
}

/** Bir tercih değişince çağrılır: fn(anahtar, değer) */
export function onPref(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
