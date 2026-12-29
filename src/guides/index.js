// Robot ve drone projelerinin kod rehberleri: nasıl çalışır, akış, kodun açıklaması, ayar deneyleri.
// Parçalar tembel yüklenir. Biçim: src/ui/guide-view.js · denetim: tests/guides.test.js
const PARTS = import.meta.glob ? import.meta.glob('./g-*.js') : null;

let all = null;
/** Bütün rehberler: { proje adı ya da 'mis:<görev>': rehber } */
export function loadGuides() {
  return (all ||= Promise.all(Object.values(PARTS || {}).map((f) => f())).then((L) => Object.assign({}, ...L.map((m) => m.default))));
}

export const loadGuide = async (key) => (await loadGuides())[key] || null;
