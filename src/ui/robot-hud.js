// Robot penceresinin üst bilgi satırı: dar ekranda hangi bilgilerin kalacağı ve İngilizcesi.
// Değerler " · " ile ayrılmış parçalardan oluşur; her parça ayrı çevrilir.
import { t, lang } from '../i18n.js';

/** Dar ekranda gösterilecek bilgilerin önceliği (ilk üçü kalır). */
export const HUD_KEYS = ['Süre', 'Sumo', 'Denge', 'Mum', 'Kutular', 'Sipariş', 'Işık', 'Çizim', 'Mesafe', 'Tur hatası', 'Masa', 'Rota', 'Kutu', 'Turlar', 'Park', 'Takip', 'Hız hedefi', 'Temizlik', 'Nokta', 'Varış', 'Tutucu', 'Tur', 'Çarpma', 'Yol'];

const KEY_EN = {
  Sumo: 'Sumo', Denge: 'Balance', Nokta: 'Points', 'Hız hedefi': 'Target speed', Temizlik: 'Cleaning', Işık: 'Light', Varış: 'Finish', Harita: 'Map', Park: 'Parking', Dönüş: 'Return',
  Sapma: 'Offset', Turlar: 'Runs', Sonar: 'Sonar', 'Çizgi dizisi': 'Line array', IR: 'IR', Enkoder: 'Encoder', Eklem: 'Joints', Tutucu: 'Gripper', Kutu: 'Boxes', Mum: 'Candles', Sipariş: 'Orders', Çarpma: 'Hits', Tur: 'Laps',
};
const DIR = { ön: 'front', sağ: 'right', sol: 'left' };
const RULES = [
  [/^raunt (\S+)$/, 'round $1'], [/^KAZANDIN$/, 'YOU WON'], [/^kaybettin$/, 'you lost'], [/^bitti$/, 'over'],
  [/^rakip arıyor$/, 'searching'], [/^rakip saldırıyor$/, 'attacking'], [/^rakip kenardan kaçıyor$/, 'avoiding the edge'],
  [/^DÜŞTÜ$/, 'FELL'], [/^ayakta (.+)$/, 'upright $1'], [/^en iyi (.+)$/, 'best $1'], [/^hedef (\S+ cm\/s)$/, 'target $1'], [/^sapma (.+)$/, 'deviation $1'],
  [/^%([\d,]+) süpürüldü$/, '$1% swept'], [/^keşif %(\d+)$/, 'explored $1%'], [/^engel (\d+) hücre$/, 'obstacle $1 cells'], [/^isabet %(\d+)$/, 'accuracy $1%'],
  [/^park yerinde$/, 'in the bay'], [/^dışarıda$/, 'outside'], [/^açı (.+)$/, 'angle $1'], [/^başlangıca (.+)$/, '$1 from the start'],
  [/^lider (.+)$/, 'leader $1'], [/^aralık (\d+ cm) \(hedef (\d+)\)$/, 'gap $1 (target $2)'], [/^hata (.+)$/, 'error $1'], [/^en yakın (.+)$/, 'closest $1'],
  [/^ortadan sapma (.+)$/, 'off centre by $1'], [/^en çok (.+)$/, 'at most $1'], [/^1\. tur (.+)$/, 'run 1 $1'], [/^2\. tur sürüyor$/, 'run 2 in progress'], [/^2\. tur (.+)$/, 'run 2 $1'],
  [/^tutuyor: (.+)$/, 'holding: $1'], [/^çene (.+)$/, 'jaw $1'], [/^(\d+ \/ \d+) yerinde$/, '$1 in place'], [/^(\d+) yanlış katta$/, '$1 on the wrong level'], [/^(\d+) yanlış kutuda$/, '$1 in the wrong box'],
  [/^%(\d+)$/, '$1%'],
];

export const hudKey = (k) => (lang() === 'en' ? (KEY_EN[k] ?? t(k)) : k);

function part(s) {
  const d = s.match(/^(ön|sağ|sol) (.+)$/);
  if (d) return `${DIR[d[1]]} ${d[2]}`;
  for (const [re, out] of RULES) if (re.test(s)) return s.replace(re, out);
  return t(s);
}
export const hudValue = (v) => (lang() === 'en' ? String(v).split(' · ').map(part).join(' · ') : v);
