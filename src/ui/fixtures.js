// İç tesisat kataloğu: armatür türleri ve modelleri. Saf veri + küçük yardımcılar (Node testlerinde de çalışır).
// Değerler piyasadaki tipik ürünlerin ortalamasıdır; marka/model değil, sınıf temsil eder.
//  beam: yarı-şiddet ışın açısı (°) → ışık dağılımı I(θ) = I0·cosᵐθ
//  ufMul: dolaylı / dağınık ışık veren armatürlerde lümen yöntemindeki kullanım faktörü çarpanı
//  mount: recessed (gömme) · surface (sıva üstü) · pendant (sarkıt) · track (ray) · cove (gizli) · wall (duvar)

/** Işın açısından cos-üs dağılım katsayısı: cosᵐ(açı/2) = 0,5. 120° ≈ Lambert (m = 1). */
export function beamM(beam) {
  const half = Math.min(80, Math.max(4, beam / 2));
  return Math.max(0.6, Math.log(0.5) / Math.log(Math.cos((half * Math.PI) / 180)));
}

export const FIXTURE_TYPES = [
  {
    id: 'downlight',
    name: 'Gömme LED downlight',
    mount: 'recessed',
    icon: '◎',
    desc: 'Alçıpan ya da asma tavana açılan yuvarlak deliğe yaylı tırnaklarla oturan, yüzeyi tavanla aynı hizada kalan armatür. Konut salonları, koridorlar ve mağazalarda genel aydınlatmanın en yaygın çözümüdür.',
    use: 'Salon, koridor, mutfak, otel odası, mağaza genel aydınlatması',
    pros: ['Tavanda sade, düz bir görünüm', 'Işığı aşağı yönlü verir; kullanım faktörü yüksektir', 'Sürücüsü ayrı kutudadır, değiştirmesi kolaydır'],
    cons: ['Tavan arasında en az 6–10 cm boşluk ister', 'Sık yerleştirilmezse tavanda "benekli" ışık oluşur', 'Kesim çapı modele göre değişir; değiştirirken aynı ölçüyü bul'],
    install: 'Kesim çapına uygun panç ile delik açılır. Sürücü tavan arasına yatırılır; besleme buattan 3×1,5 mm² ile getirilir. Aralık yaklaşık tavan yüksekliği kadar, duvara uzaklık bunun yarısı alınır.',
    models: [
      { id: 'dl-9', name: 'Ø12 cm downlight', W: 9, lm: 850, cct: 3000, cri: 80, ip: 'IP20', beam: 100, size: 'Ø120 mm · kesim Ø105 mm' },
      { id: 'dl-15', name: 'Ø17 cm downlight', W: 15, lm: 1400, cct: 4000, cri: 80, ip: 'IP20', beam: 100, size: 'Ø170 mm · kesim Ø150 mm' },
      { id: 'dl-24', name: 'Ø22 cm downlight', W: 24, lm: 2200, cct: 4000, cri: 80, ip: 'IP20', beam: 100, size: 'Ø225 mm · kesim Ø205 mm' },
      { id: 'dl-ip44', name: 'Banyo downlight IP44', W: 12, lm: 1050, cct: 4000, cri: 80, ip: 'IP44', beam: 100, size: 'Ø145 mm · kesim Ø120 mm' },
    ],
  },
  {
    id: 'panel',
    name: 'LED panel (modüler tavan)',
    mount: 'recessed',
    icon: '▢',
    desc: 'Asma tavan ızgarasına (60×60 modül) ya da alçıpana gömülen ince, kare/dikdörtgen armatür. Opal ya da mikroprizmatik difüzörü ışığı geniş ve yumuşak dağıtır. Ofis, okul, hastane koridorlarının standardıdır.',
    use: 'Ofis, sınıf, toplantı odası, poliklinik, mağaza arkası',
    pros: ['Yüksek lümen, geniş ve düzgün dağılım', 'Mikroprizmatik modellerde kamaşma düşüktür (UGR < 19, ekranlı çalışmaya uygun)', 'Asma tavan karosu yerine doğrudan oturur'],
    cons: ['Konut tavanında büyük ve "ofis gibi" görünür', 'Opal modeller ekranlı çalışmada yansıma yapabilir', 'Sıva üstü kullanım için ayrı kasa gerekir'],
    install: 'Asma tavanda karonun yerine bırakılır; askı teli ile tavana ayrıca bağlanması önerilir. Alçıpanda tırnaklı çerçeve kullanılır. Çalışma masalarında ışık yandan gelecek biçimde sıralanır.',
    models: [
      { id: 'pn-3030', name: '30×30 cm panel', W: 18, lm: 1800, cct: 4000, cri: 80, ip: 'IP20', beam: 120, size: '295×295 mm', ugr: '< 22' },
      { id: 'pn-6060', name: '60×60 cm panel', W: 36, lm: 3600, cct: 4000, cri: 80, ip: 'IP20', beam: 120, size: '595×595 mm', ugr: '< 22' },
      { id: 'pn-6060-mp', name: '60×60 cm mikroprizmatik', W: 40, lm: 4400, cct: 4000, cri: 90, ip: 'IP20', beam: 90, size: '595×595 mm', ugr: '< 19' },
      { id: 'pn-30120', name: '30×120 cm panel', W: 40, lm: 4000, cct: 4000, cri: 80, ip: 'IP20', beam: 120, size: '295×1195 mm', ugr: '< 22' },
    ],
  },
  {
    id: 'surface',
    name: 'Sıva üstü plafonyer',
    mount: 'surface',
    icon: '◯',
    desc: 'Doğrudan beton/sıva tavana vidalanan, opal kapaklı armatür. Tavan arası gerektirmez; eski binalarda ve asma tavan olmayan odalarda tek noktadan aydınlatma için kullanılır. Etanj (IP65) sürümleri nemli yerler içindir.',
    use: 'Yatak odası, çocuk odası, mutfak, banyo, balkon, merdiven',
    pros: ['Tavan arası gerekmez; mevcut tavan çıkışına takılır', 'Opal kapak kamaşmayı azaltır', 'IP65 modeller su ve toza dayanıklıdır'],
    cons: ['Tek nokta büyük odayı düzgün aydınlatmaz', 'Tavandan 8–12 cm sarkar', 'Kapak içinde böcek ve toz birikir'],
    install: 'Tavan çıkışındaki (buat) kablo klemens ile bağlanır; gövde dübel ve vidayla tavana tutturulur. Topraklama iletkeni (yeşil-sarı) gövdeye mutlaka bağlanır.',
    models: [
      { id: 'sf-24', name: 'Ø40 cm opal plafonyer', W: 24, lm: 2200, cct: 4000, cri: 80, ip: 'IP20', beam: 120, size: 'Ø400 × 80 mm' },
      { id: 'sf-36', name: '50×50 cm kare plafonyer', W: 36, lm: 3400, cct: 4000, cri: 80, ip: 'IP20', beam: 120, size: '500×500 × 70 mm' },
      { id: 'sf-ip65', name: 'Etanj yuvarlak IP65', W: 18, lm: 1600, cct: 4000, cri: 80, ip: 'IP65', beam: 120, size: 'Ø280 × 90 mm' },
    ],
  },
  {
    id: 'spot',
    name: 'Gömme spot (GU10 / COB)',
    mount: 'recessed',
    icon: '◉',
    desc: 'Dar açılı, yönlendirilebilir küçük gömme armatür. Işığı bir noktaya toplar: tablo, raf, tezgâh ya da duvar dokusunu vurgular. Tek başına genel aydınlatma için çok sayıda gerekir.',
    use: 'Vurgu aydınlatması, mutfak tezgâhı, vitrin, tablo, otel koridoru',
    pros: ['Dar ışın: zemin/duvarda belirgin, dramatik ışık', 'GU10 ampul değiştirilebilir', 'Yönlendirilebilir (±30°)'],
    cons: ['Genel aydınlatmada düzgünlük düşüktür', 'Dar açılı spotlar kamaşma yapar; göz hizasına bakmamalı', 'Isınır; kapalı yalıtım içine gömülmemeli'],
    install: 'Ø75–85 mm kesime yaylı çerçeveyle oturur. 230 V GU10 duy ya da sürücülü COB modül kullanılır. Duvar vurgusunda duvardan 0,5–0,8 m içeri, 30° eğimle yerleştirilir.',
    models: [
      { id: 'sp-gu10-36', name: 'GU10 spot 36°', W: 5, lm: 400, cct: 3000, cri: 80, ip: 'IP20', beam: 36, size: 'Ø82 mm · kesim Ø75 mm' },
      { id: 'sp-gu10-60', name: 'GU10 spot 60°', W: 7, lm: 600, cct: 3000, cri: 80, ip: 'IP20', beam: 60, size: 'Ø82 mm · kesim Ø75 mm' },
      { id: 'sp-cob-24', name: 'COB spot 24°', W: 10, lm: 900, cct: 3000, cri: 90, ip: 'IP20', beam: 24, size: 'Ø90 mm · kesim Ø80 mm' },
    ],
  },
  {
    id: 'track',
    name: 'Ray spot',
    mount: 'track',
    icon: '⊸',
    desc: 'Tavana monte edilen akım rayına istenen noktadan takılan, döndürülebilir projektör. Mağaza, galeri ve showroomlarda ürün değiştikçe ışığın da yerinin değişmesi gereken yerlerde kullanılır.',
    use: 'Mağaza, galeri, müze, restoran, loft daire',
    pros: ['Armatür ray üstünde kaydırılır, kablo değişmez', 'Yüksek renk sunumu (CRI ≥ 90) ürünleri doğal gösterir', '3 devreli raylarda gruplar ayrı yakılır'],
    cons: ['Görünür teknik bir görünüm', 'Dar ışınlar genel aydınlatmada benekli sonuç verir', 'Ray ve armatür aynı sistemde (1 / 3 faz adaptör) olmalı'],
    install: 'Ray, uç beslemesinden 3×1,5 (3 devreli rayda 5×1,5) mm² ile beslenir. Projektörler adaptörle oturtulur ve 30° eğimle hedefe çevrilir.',
    models: [
      { id: 'tr-20', name: 'Ray spot 20 W · 24°', W: 20, lm: 1900, cct: 3000, cri: 90, ip: 'IP20', beam: 24, size: 'Ø75 × 170 mm' },
      { id: 'tr-30', name: 'Ray spot 30 W · 36°', W: 30, lm: 2900, cct: 4000, cri: 90, ip: 'IP20', beam: 36, size: 'Ø90 × 200 mm' },
    ],
  },
  {
    id: 'pendant',
    name: 'Sarkıt armatür',
    mount: 'pendant',
    icon: '⌒',
    desc: 'Tavandan kablo ya da çelik askıyla sarkıtılan armatür. Masaya, tezgâha ya da yemek alanına yakın olduğu için ışığı verimli kullanır; mekâna dekoratif bir odak katar. Lineer modeller ofiste aşağı-yukarı (direkt/endirekt) ışık verir.',
    use: 'Yemek masası, mutfak adası, bar, ofis çalışma adası, yüksek tavanlı salon',
    pros: ['Işık kaynağı çalışma düzlemine yakın: aynı ışığı daha az güçle verir', 'Endirekt pay tavanı aydınlatıp mekânı ferah gösterir', 'Dekoratif'],
    cons: ['Alçak tavanlarda başa çarpar (alt ucu yerden en az 2,1 m, masa üstünde ~0,7 m)', 'Kubbe tipler masayı aydınlatır ama odayı karanlık bırakabilir', 'Yerleşim mobilyaya bağlıdır'],
    install: 'Tavan buatından askı rozetine bağlanır; askı boyu masa üstünden 65–75 cm kalacak biçimde ayarlanır. Ağır modellerde ayrı dübelli askı kancası şarttır.',
    models: [
      { id: 'pd-dome', name: 'Kubbe sarkıt Ø40 (E27 LED)', W: 12, lm: 1520, cct: 2700, cri: 80, ip: 'IP20', beam: 80, size: 'Ø400 mm · askı 1 m', drop: 0.75 },
      { id: 'pd-glass', name: 'Opal cam küre Ø30', W: 9, lm: 806, cct: 2700, cri: 80, ip: 'IP20', beam: 160, ufMul: 0.85, size: 'Ø300 mm · askı 1 m', drop: 0.6 },
      { id: 'pd-linear', name: 'Lineer sarkıt 120 cm (direkt/endirekt)', W: 40, lm: 4400, cct: 4000, cri: 90, ip: 'IP20', beam: 110, ufMul: 0.88, size: '1200×70 × 60 mm', drop: 0.7 },
    ],
  },
  {
    id: 'batten',
    name: 'Bant / etanj armatür',
    mount: 'surface',
    icon: '▭',
    desc: 'Uzun, dar gövdeli sıva üstü armatür; etanj (IP65) sürümünde conta ve klipsli kapakla suya, toza karşı kapalıdır. Floresan "çubuk" armatürlerin LED karşılığıdır.',
    use: 'Otopark, depo, atölye, kazan dairesi, garaj, teknik hacim',
    pros: ['Ucuz, verimli (≈ 120 lm/W)', 'IP65 modeller tozlu/nemli yerde güvenle çalışır', 'Montajı kolay: iki klips'],
    cons: ['Yaşam alanında soğuk, endüstriyel görünür', 'Çıplak LED\'li modeller kamaşma yapar', 'Uzun gövde ışığı tek yönde uzatır'],
    install: 'Uzun ekseni çalışma yönüne paralel sıralanır. Etanj modelde kablo rakorla girmeli, rakor sıkılmazsa IP sınıfı kaybolur.',
    models: [
      { id: 'bt-120', name: 'LED bant 120 cm', W: 36, lm: 4000, cct: 4000, cri: 80, ip: 'IP20', beam: 120, size: '1200×60 × 40 mm' },
      { id: 'bt-150-ip65', name: 'Etanj 150 cm IP65', W: 50, lm: 6000, cct: 4000, cri: 80, ip: 'IP65', beam: 120, size: '1500×90 × 75 mm' },
    ],
  },
  {
    id: 'strip',
    name: 'LED şerit (gizli ışık)',
    mount: 'cove',
    icon: '〰',
    desc: 'Kartonpiyer, asma tavan boşluğu ya da dolap altına yapıştırılan esnek LED şerit. Işığı tavana ya da duvara vurdurup yansıtarak verir (dolaylı aydınlatma); gölgesiz ve yumuşak bir ortam ışığı oluşturur.',
    use: 'Salon tavan çevresi (gizli ışık), dolap altı tezgâh, TV arkası, merdiven basamağı',
    pros: ['Görünmez kaynak, kamaşmasız yumuşak ışık', 'İstenen boyda kesilir (her 5–10 cm\'de bir)', '24 V düşük gerilim; dimmerle kısılır'],
    cons: ['Dolaylı olduğu için verimi düşüktür (ışığın yarısı yüzeylerde kaybolur)', 'Ayrı 24 V sürücü gerekir; sürücü havalandırılmalı', 'Alüminyum profil olmadan ısınıp erken ölür'],
    install: 'Şerit alüminyum profile yapıştırılır, sürücü ulaşılabilir bir yere konur. 230 V hat sürücüye kadar gelir; 24 V tarafında uzun şeritler iki uçtan beslenir.',
    models: [
      { id: 'st-96', name: 'LED şerit 9,6 W/m · 5 m', W: 48, lm: 5000, cct: 3000, cri: 90, ip: 'IP20', beam: 120, ufMul: 0.45, size: '5 m makara, 10 mm genişlik' },
      { id: 'st-144', name: 'LED şerit 14,4 W/m · 5 m', W: 72, lm: 7500, cct: 4000, cri: 90, ip: 'IP20', beam: 120, ufMul: 0.45, size: '5 m makara, 10 mm genişlik' },
    ],
  },
  {
    id: 'chandelier',
    name: 'Avize',
    mount: 'pendant',
    icon: '✺',
    desc: 'Birden çok duylu, dekoratif tavan armatürü. Işığı her yöne yayar; salon ve yemek odasında odak noktasıdır. Genel aydınlatma için tek başına çoğu zaman yetmez, ek downlight ya da gizli ışıkla tamamlanır.',
    use: 'Salon, yemek odası, giriş holü, otel lobisi',
    pros: ['Mekâna karakter katar', 'Her yöne ışık: tavan da aydınlanır', 'Duylu modellerde ampul seçimi serbest'],
    cons: ['Ağırdır; tavana çelik dübelli kanca gerekir', 'Işığın önemli kısmı tavana gider, kullanım faktörü düşüktür', 'Kristal modellerin temizliği zordur'],
    install: 'Tavan kancasına asılır; ağırlığı kablo değil zincir/çubuk taşır. Çok kollu avizelerde iki ayrı anahtar (komütatör) ile kollar gruplanabilir.',
    models: [
      { id: 'ch-5', name: '5 kollu avize (5 × E14 LED)', W: 25, lm: 2350, cct: 2700, cri: 80, ip: 'IP20', beam: 200, ufMul: 0.8, size: 'Ø600 mm · askı 0,6 m', drop: 0.65 },
      { id: 'ch-8', name: '8 kollu avize (8 × E14 LED)', W: 40, lm: 3760, cct: 2700, cri: 80, ip: 'IP20', beam: 200, ufMul: 0.8, size: 'Ø800 mm · askı 0,8 m', drop: 0.85 },
    ],
  },
  {
    id: 'highbay',
    name: 'Yüksek tavan (UFO) armatür',
    mount: 'pendant',
    icon: '⬤',
    desc: 'Çok yüksek ışık akılı, alüminyum soğutuculu, yuvarlak endüstriyel armatür. 5–12 m tavan yüksekliğindeki fabrika, depo ve spor salonlarında kullanılır. Alçak tavanda ciddi kamaşma yapar.',
    use: 'Fabrika, lojistik depo, spor salonu, hangar',
    pros: ['Tek armatürle 15 000–25 000 lm', 'IP65: toz ve neme dayanıklı', 'Lensle 60° / 90° / 120° dağılım seçilebilir'],
    cons: ['4–5 m altındaki tavanlarda kamaşma', 'Ağır (5–8 kg): çelik askı zinciri gerekir', 'Pahalı; konutta kullanılmaz'],
    install: 'Çelik halat ya da zincirle asılır; düşmeye karşı ikinci emniyet halatı takılır. Hat 3×2,5 mm² ile beslenir, sürücü gövdenin üstündedir.',
    models: [
      { id: 'hb-100', name: 'UFO 100 W · 90°', W: 100, lm: 15000, cct: 5000, cri: 80, ip: 'IP65', beam: 90, size: 'Ø280 × 140 mm', drop: 0.4 },
      { id: 'hb-150', name: 'UFO 150 W · 90°', W: 150, lm: 22500, cct: 5000, cri: 80, ip: 'IP65', beam: 90, size: 'Ø320 × 150 mm', drop: 0.4 },
    ],
  },
  {
    id: 'wall',
    name: 'Duvar apliği',
    mount: 'wall',
    icon: '◐',
    lux: false,
    desc: 'Duvara, genellikle 1,7–1,9 m yüksekliğe monte edilen armatür. Aşağı-yukarı modeller duvarda ışık şeritleri çizer; ayna apliği yüzü gölgesiz aydınlatır. Genel aydınlatmayı değil, atmosferi ve yönlendirmeyi tamamlar.',
    use: 'Koridor, yatak başı, ayna üstü, merdiven, dış cephe',
    pros: ['Duvar yüzeyini aydınlatarak mekânı geniş gösterir', 'Yatak başında okuma ışığı olur', 'Dış mekân modelleri IP54–65'],
    cons: ['Tek başına odayı aydınlatmaz', 'Yerleşimi mobilyadan önce belirlenmeli (kablo duvardan gelir)', 'Göz hizasında çıplak kaynak kamaşma yapar'],
    install: 'Kablo, tesisat bölgesinden dikey inişle aplik buatına getirilir. Yatak başında 1,2–1,5 m, koridorda 1,8 m, ayna üstünde aynanın üst kenarı hizası önerilir.',
    models: [
      { id: 'wl-updown', name: 'Aşağı-yukarı aplik 2 × 6 W', W: 12, lm: 900, cct: 3000, cri: 80, ip: 'IP54', beam: 40, size: '100×100 × 150 mm' },
      { id: 'wl-mirror', name: 'Ayna üstü aplik 60 cm', W: 12, lm: 1100, cct: 4000, cri: 90, ip: 'IP44', beam: 120, size: '600×40 × 90 mm' },
    ],
  },
];

/** id → { ...model, type } */
export const FIXTURES = Object.fromEntries(FIXTURE_TYPES.flatMap((t) => t.models.map((m) => [m.id, { ...m, type: t.id, mount: t.mount, typeName: t.name, lux: t.lux !== false }])));

export function fixtureById(id) {
  return FIXTURES[id] || null;
}

/** Lümen yönteminde kullanılabilen modeller için gruplu seçim listesi */
export function fixtureOptions({ luxOnly = false } = {}) {
  return FIXTURE_TYPES.filter((t) => !luxOnly || t.lux !== false).map((t) => ({
    group: t.name,
    options: t.models.map((m) => [m.id, `${m.name} · ${m.W} W · ${m.lm.toLocaleString('tr-TR')} lm`]),
  }));
}

/** Seçilen armatüre göre uyarılar (mekân yüksekliği, nem, kamaşma) */
export function fixtureWarnings(f, { H, room }) {
  const out = [];
  if (!f) return out;
  if (f.type === 'highbay' && H < 4.5) out.push(`UFO armatür 5 m ve üzeri tavanlar içindir; ${H.toLocaleString('tr-TR')} m tavanda ciddi kamaşma yapar. Panel ya da bant armatür seç.`);
  if (f.mount === 'pendant' && f.type !== 'highbay' && H - (f.drop || 0.6) < 2.1) out.push(`Sarkıtın alt ucu yerden ${(H - (f.drop || 0.6)).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} m yükseklikte kalıyor; geçiş alanında en az 2,1 m olmalı (masa üstündeyse sorun değil).`);
  if (room === 'bath' && !/IP(4[4-9]|[5-6]\d)/.test(f.ip)) out.push(`Banyoda en az IP44 armatür kullan; seçilen model ${f.ip}.`);
  if (f.type === 'spot' || f.type === 'track') out.push('Dar açılı spotlar genel aydınlatmada benekli sonuç verir; ısı haritasında düzgünlüğe (Emin/Eort) bak.');
  if (f.type === 'strip') out.push('LED şerit dolaylı ışık verir; lümen yönteminde etkisi yaklaşık yarıya indirildi (UF × 0,45).');
  if ((room === 'study' || room === 'class') && f.type === 'panel' && !String(f.ugr || '').includes('19')) out.push('Ekranlı çalışma alanında kamaşma sınırı UGR < 19\'dur; mikroprizmatik panel tercih et.');
  return out;
}
