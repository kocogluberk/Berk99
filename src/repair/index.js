// Tamir Atölyesi: elektronik cihazların arıza türleri, teşhis ve tamir yöntemleri.
// Her arızanın anlatımı ayrı dosyadadır (f-<id>.js, açılınca yüklenir); 3B canlandırma senaryosu scenes.js içindedir.
// board: 3B tezgâhta açılan kart/nesne (boards.js). sim: simülatörde aynı arızayı ölçerek bulmak için hazır proje + arıza.

export const GROUPS = [
  ['genel', 'Temel yöntem'],
  ['guc', 'Güç kartı arızaları'],
  ['kart', 'Kontrol kartı arızaları'],
  ['elmek', 'Kablo, batarya, motor ve aydınlatma'],
];

export const FAULTS = [
  // ---------------------------------------------------------------- temel
  { id: 'yontem', group: 'genel', icon: 'compass', board: 'psu', title: 'Sistematik arıza bulma yöntemi', summary: 'Bilgi toplama, gözle inceleme, koku, akım sınırlı besleme, ölçüm sırası, şema okuma ve kayıt: her tamirde aynı yol.' },
  { id: 'guvenlik', group: 'genel', icon: 'shield', board: 'psu', title: 'Tamirde güvenlik', summary: 'Şebeke gerilimi, yüklü kondansatörü güvenle boşaltma, ayırma trafosu, seri lamba, ESD, lityum batarya ve lehim dumanı.' },
  { id: 'aletler', group: 'genel', icon: 'tools', board: 'ctrl', title: 'Tamir aletleri ve ölçüm teknikleri', summary: 'Multimetrenin gerilim, direnç, süreklilik ve diyot kipleri; ESR ölçer, ayarlı güç kaynağı, havya, sıcak hava, osiloskop, termal kamera.' },
  // ---------------------------------------------------------------- güç kartı
  { id: 'sigorta', group: 'guc', icon: 'fuse', board: 'psu', title: 'Sigorta atmış: cihaz hiç açılmıyor', summary: 'Sigorta neden atar, yerine yenisini takmadan önce hangi parçaların kısa devresi aranır, doğru değer ve tip nasıl seçilir.', sim: { preset: 'Sigorta ve ters polarite koruması', type: 'fuse', kind: 'open' } },
  { id: 'kondansator', group: 'guc', icon: 'capacitor', board: 'psu', title: 'Şişmiş veya kurumuş elektrolitik kondansatör', summary: 'Açılıp kapanma, vızıltı, titreyen ekran: şişme belirtileri, ESR ölçümü, doğru gerilim/sıcaklık/kutup ile değiştirme.', sim: { preset: 'Trafo + doğrultucu (osiloskop)', type: 'electrolytic', kind: 'open' } },
  { id: 'mosfet', group: 'guc', icon: 'bolt', board: 'psu', title: 'Kısa devre MOSFET, transistör ve köprü diyot', summary: 'Güç yarı iletkenlerinin diyot kipinde test edilmesi, kısa devrenin zincirleme sebepleri, soğutucu ve termal ped ile değiştirme.', sim: { preset: '555 ile motor hız kontrolü (PWM)', type: 'nmos', kind: 'short' } },
  { id: 'direnc', group: 'guc', icon: 'resistor', board: 'psu', title: 'Yanmış veya değeri kaçmış direnç', summary: 'Kararmış direnç, renk kodu okunamazsa değeri bulma, devre içinde/dışında ölçüm ve direnci yakan asıl nedeni bulma.', sim: { preset: 'LED + direnç', type: 'resistor', kind: 'open' } },
  { id: 'trafo', group: 'guc', icon: 'magnet', board: 'psu', title: 'Trafo ve bobin sargısı arızası', summary: 'Kopuk sargı, kısa devre spir, ısınan bobin: süreklilik, sargı direnci, endüktans ölçümü ve değiştirme.', sim: { preset: 'Trafo + doğrultucu (osiloskop)', type: 'transformer', kind: 'open' } },
  // ---------------------------------------------------------------- kontrol kartı
  { id: 'regulator', group: 'kart', icon: 'sliders', board: 'ctrl', title: 'Regülatör arızası: besleme yok veya yanlış', summary: '5 V / 3,3 V hattının ölçülmesi, giriş-çıkış-toprak kontrolü, yükün kısa devresini ayırma ve doğru regülatörle değiştirme.', sim: { preset: '7805 regülatör', type: 'lm7805', kind: 'open' } },
  { id: 'lehim', group: 'kart', icon: 'iron', board: 'ctrl', title: 'Soğuk ve çatlak lehim', summary: 'Dokununca çalışan, ısınınca kesilen cihaz: büyüteçle çatlak halka arama, flux ve taze lehimle yeniden lehimleme.', sim: { preset: '555 yanıp sönen LED', type: 'wire', kind: 'broken' } },
  { id: 'yol', group: 'kart', icon: 'wire', board: 'ctrl', title: 'Kopmuş yol ve kalkmış ped', summary: 'Kart yolundaki kopukluğun süreklilikle bulunması, lakın kazınması, köprü teli ile onarım ve pedi sabitleme.', sim: { preset: 'LED + direnç', type: 'wire', kind: 'broken' } },
  { id: 'korozyon', group: 'kart', icon: 'drop', board: 'ctrl', title: 'Sıvı teması ve korozyon', summary: 'İlk müdahale (fişi çek, bataryayı ayır), izopropil alkol ile temizlik, korozyonun yediği yolları bulma ve kurutma.' },
  { id: 'port', group: 'kart', icon: 'plug', board: 'ctrl', title: 'Gevşek veya kırık şarj soketi ve konnektör', summary: 'Kıpırdatınca kesilen şarj: soketin kontrolü, kırık bacak ve kalkmış ped, eski soketi sökme ve yenisini sağlam lehimleme.' },
  { id: 'role', group: 'kart', icon: 'schematic', board: 'ctrl', title: 'Röle arızası: yapışmış kontak, kopuk bobin', summary: 'Tık sesi gelip yük çalışmıyorsa ya da hiç kapanmıyorsa: bobin direnci, kontak direnci, sürücü transistör ve serbest geçiş diyodu.', sim: { preset: 'Akıllı ev ışığı (PIR + LDR + röle)', type: 'relaymod', kind: 'open' } },
  { id: 'buton', group: 'kart', icon: 'target', board: 'ctrl', title: 'Buton ve anahtar arızası', summary: 'Basmayı algılamayan ya da kendiliğinden basan tuşlar: kontak direnci, kir/oksit temizliği, mikroswitch değiştirme.', sim: { preset: 'Transistörle motor', type: 'button', kind: 'open' } },
  { id: 'entegre', group: 'kart', icon: 'parts', board: 'ctrl', title: 'Entegre (IC) arızası, ESD ve ısınan çip', summary: 'Hattı kısa devreye çeken çipi bulma: akım sınırlı besleme, termal kamera/alkol testi, sıcak hava ile sökme ve takma.' },
  { id: 'isinma', group: 'kart', icon: 'heat', board: 'cooler', title: 'Aşırı ısınma: toz, kurumuş termal macun, fan', summary: 'Kendiliğinden kapanan, yavaşlayan cihaz: soğutucu temizliği, termal macun yenileme, fan kontrolü ve sıcaklık ölçümü.' },
  // ---------------------------------------------------------------- elektromekanik ve diğer
  { id: 'kablo', group: 'elmek', icon: 'flow', board: 'cord', title: 'Kopuk güç kablosu ve fiş', summary: 'Kablonun kıvrıldığı yerde kopma: süreklilik testi, kablo kısaltma, doğru damar bağlama ve gerilme önleyici.', sim: { preset: 'Transistörle motor', type: 'wire', kind: 'broken' } },
  { id: 'batarya', group: 'elmek', icon: 'battery', board: 'pack', title: 'Batarya arızası: ölü hücre, şişme, BMS', summary: 'Çabuk biten ya da hiç şarj olmayan paket: hücre gerilimleri, iç direnç, dengesizlik, BMS koruması ve şişmiş pilde güvenlik.', sim: { preset: 'LED + direnç', type: 'battery', kind: 'dead' } },
  { id: 'motor', group: 'elmek', icon: 'motor', board: 'fan', title: 'Motor ve fan arızası', summary: 'Dönmeyen, zorlanan, ses yapan motor: fırça ve kolektör, rulman/yatak, sargı, kalkış kondansatörü ve sürücü kontrolü.', sim: { preset: 'Transistörle motor', type: 'motor', kind: 'open' } },
  { id: 'led', group: 'elmek', icon: 'bulb', board: 'led', title: 'LED aydınlatma arızası', summary: 'Yanmayan, göz kırpan LED ampul ve şerit: seri LED dizisinde bozuk LED’i bulma, sürücü kontrolü ve köprüleme hatası.', sim: { preset: 'LED + direnç', type: 'led', kind: 'open' } },
];

export const faultById = (id) => FAULTS.find((f) => f.id === id) || null;

const cache = new Map();
/** Arıza anlatımını yükler (önbellekli). Vite her dosyayı ayrı parça olarak paketler. */
export function loadFault(id) {
  if (!cache.has(id)) {
    const p = import(`./f-${id}.js`).then((m) => m.default);
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return cache.get(id);
}

export async function loadAllFaults() {
  const out = {};
  for (const f of FAULTS) {
    try {
      out[f.id] = await loadFault(f.id);
    } catch {
      /* henüz yazılmamış */
    }
  }
  return out;
}
