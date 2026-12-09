// Elektrikçinin El Kitabı: bölüm listesi. Bölüm içerikleri açılınca yüklenir (başlangıç paketini küçük tutar).
// Bölüm <id> içeriği ./ch-<id>.js dosyasındadır:  export default { sections: [{ id, title, blocks: [...] }] } — blok biçimi src/ui/blocks.js.
export const CHAPTERS = [
  { id: 'guvenlik', icon: '🦺', title: 'İş güvenliği ve ilk yardım', summary: 'Beş altın kural, kilitle-etiketle, kişisel koruyucu donanım, elektrik çarpmasının vücuda etkisi, ark tehlikesi ve olay anında yapılacaklar.' },
  { id: 'aletler', icon: '🧰', title: 'El aletleri ve ölçü aletleri', summary: 'Pense, kablo soyucu, pabuç pensesi, tork tornavida; multimetre, pens ampermetre, izolasyon ve topraklama ölçerler, tesisat test cihazı. Doğru kullanım ve CAT sınıfları.' },
  { id: 'temel', icon: '⚡', title: 'Sahada temel elektrik', summary: 'Gerilim, akım, güç, enerji; faz-nötr-toprak, 230/400 V, güç katsayısı, tek ve üç fazda akım hesabı, fatura okuma.' },
  { id: 'kablolar', icon: '🧵', title: 'Kablolar ve kesit seçimi', summary: 'Kablo tipleri ve kodları, renk kodları, akım taşıma kapasitesi, düzeltme katsayıları, gerilim düşümü hesabı, döşeme ve ek yapma.' },
  { id: 'koruma', icon: '🛡️', title: 'Sigortalar, kaçak akım ve aşırı gerilim', summary: 'Otomatik sigorta eğrileri, kesme kapasitesi, kablo-sigorta uyumu, kaçak akım rölesi tipleri, seçicilik, parafudr ve ark hatası koruması.' },
  { id: 'topraklama', icon: '🌍', title: 'Topraklama ve eşpotansiyel', summary: 'TN-S, TN-C-S, TT sistemleri; temel topraklaması, çubuk elektrot, topraklama direnci, ana ve tamamlayıcı eşpotansiyel bağlantı.' },
  { id: 'konut', icon: '🏠', title: 'Konut iç tesisatı: projeden teslime', summary: 'Proje okuma, linye dağılımı, boru ve buat yerleşimi, kablo çekme, montaj yükseklikleri, mutfak, banyo ve klima hatları; iş sırası.' },
  { id: 'baglantilar', icon: '🔀', title: 'Anahtar, priz ve aydınlatma bağlantıları', summary: 'Adi, komütatör, vavien, ara (kronik) anahtar, impuls röle, merdiven otomatı, hareket sensörü, dimmer ve priz bağlantıları şemalarıyla.' },
  { id: 'pano', icon: '🗄️', title: 'Dağıtım panosu', summary: 'Pano seçimi, yerleşim, bara ve klemensler, faz dengeleme, kablo düzeni, sıkma torku, etiketleme ve pano şeması.' },
  { id: 'ucfaz', icon: '⚙️', title: 'Üç faz, motorlar ve kumanda', summary: 'Yıldız-üçgen bağlantı, motor etiketi, kontaktör-termik devresi, mühürleme, yön değiştirme, yıldız-üçgen yol verme, sürücüler ve yumuşak yol vericiler.' },
  { id: 'aydinlatma', icon: '💡', title: 'Aydınlatma tesisatı', summary: 'Aydınlık düzeyleri, LED ve sürücüler, armatür seçimi, IP/IK sınıfları, acil aydınlatma, dış ve bahçe aydınlatması.' },
  { id: 'test', icon: '📋', title: 'Ölçüm, test ve devreye alma', summary: 'Gözle kontrol, koruma iletkeni sürekliliği, yalıtım direnci, polarite, çevrim empedansı, kaçak akım testi, faz sırası ve test raporu.' },
  { id: 'ariza', icon: '🔎', title: 'Arıza bulma ve onarım', summary: 'Sistematik arıza arama, sigorta ve kaçak akım atması, nötr kopması, ısınan bağlantılar, titreşen ışıklar, çalışmayan prizler; vaka örnekleri.' },
  { id: 'ozel', icon: '🏗️', title: 'Özel yerler ve sistemler', summary: 'Banyo bölgeleri, havuz, dış mekân, şantiye, güneş enerjisi (FV), elektrikli araç şarjı, jeneratör ve UPS geçişi.' },
  { id: 'zayif', icon: '📶', title: 'Zayıf akım tesisatı', summary: 'Data (Cat6) ve fiber, TV/uydu dağıtımı, diyafon ve görüntülü interkom, yangın ve hırsız alarmı, kamera, akıllı ev temelleri.' },
  { id: 'meslek', icon: '📜', title: 'Mevzuat, meslek ve iş yönetimi', summary: 'Yönetmelikler ve standartlar, yetki belgeleri, keşif ve metraj, malzeme listesi, fiyat verme, müşteriyle iletişim, teslim belgeleri.' },
  { id: 'tablolar', icon: '📊', title: 'Hızlı başvuru: tablolar ve hesap araçları', summary: 'Kesit-akım-sigorta tablosu, güç-akım dönüşümü, gerilim düşümü, motor akımları, boru doluluk, yükseklikler; canlı hesap araçları.' },
];

const cache = new Map();
/** Bölümün içeriğini yükler (önbellekli). */
export function loadChapter(id) {
  const ch = CHAPTERS.find((c) => c.id === id);
  if (!ch) return Promise.reject(new Error(`Bölüm yok: ${id}`));
  // değişken yollu içe aktarma: Vite ch-*.js dosyalarını ayrı parçalar olarak paketler, Node da doğrudan yükler
  if (!cache.has(id)) cache.set(id, import(`./ch-${id}.js`).then((m) => m.default, (e) => (cache.delete(id), Promise.reject(e))));
  return cache.get(id);
}
export const chapterReady = (id) => cache.has(id);
export const loadAll = () => Promise.all(CHAPTERS.map((c) => loadChapter(c.id).then((d) => [c, d])));

/** Bir bölümün düz metni (arama için). */
export function sectionText(sec) {
  const out = [sec.title];
  const add = (v, k) => {
    if (k === 'fig' || k === 'out') return;
    if (typeof v === 'string') out.push(v.replace(/<[^>]*>/g, ' ').replace(/[*`]/g, ''));
    else if (Array.isArray(v)) v.forEach((x) => add(x));
    else if (v && typeof v === 'object') for (const [kk, x] of Object.entries(v)) add(x, kk);
  };
  add(sec.blocks);
  return out.join(' ').replace(/\s+/g, ' ');
}
