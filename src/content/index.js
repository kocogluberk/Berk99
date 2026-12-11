// İçerik paketi: yalnız masaüstü (Windows) sürümüyle gelen büyük dosyalar — proje videoları, çevrimdışı PDF'ler,
// yüksek çözünürlüklü dokular. `npm run content` üretir (scripts/content), electron-builder `resources/content`
// altına koyar. Paket yoksa (web, Android, içeriksiz derleme) her şey sessizce eski davranışa döner.
//
// Adres kökü:
//  - Electron: preload `devre.content.base` → arcyra-content://pack/
//  - Vite geliştirme sunucusu: depo kökündeki content/ klasörü (/content/)
//  - diğerleri: ./content/ (yoksa manifest bulunamaz → null)

let _manifest;

function base() {
  const b = globalThis.devre?.content?.base;
  if (b) return b;
  if (import.meta.env?.DEV) return '/content/';
  return './content/';
}

/** İçerik paketindeki bir dosyanın adresi (manifest'teki göreli yol). */
export function contentURL(rel) {
  return base() + String(rel).replace(/^\/+/, '');
}

/** manifest.json (önbellekli). Paket yoksa null. */
export function contentManifest() {
  if (_manifest === undefined) {
    _manifest = fetch(contentURL('manifest.json'), { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((m) => (m && m.format === 1 ? m : null))
      .catch(() => null);
  }
  return _manifest;
}

/** Kategori içinde bir öğenin göreli yolu: kind = 'video' | 'pdf' | 'texture'; grup ve anahtar. */
export async function contentItem(kind, group, key) {
  const m = await contentManifest();
  return m?.[kind]?.[group]?.[key] ?? null;
}

/** PDF'yi aç: Electron'da sistemin PDF görüntüleyicisiyle, tarayıcıda yeni sekmede. */
export async function openContentPDF(rel) {
  const api = globalThis.devre?.content;
  if (api?.openFile) return api.openFile(rel);
  window.open(contentURL(rel), '_blank', 'noopener');
  return true;
}

/** Proje adından kararlı, dosya adına uygun anahtar (ör. "Kronometre (TM1637)" → "kronometre-tm1637-1a2b3c4d"). */
export function contentKey(name) {
  const tr = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
  const s = String(name)
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşüâîû]/g, (c) => tr[c])
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  let h = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 0x01000193) >>> 0;
  return `${s || 'x'}-${h.toString(16).padStart(8, '0')}`;
}

/** Testler için önbelleği boşalt. */
export function _resetContentCache() {
  _manifest = undefined;
}
