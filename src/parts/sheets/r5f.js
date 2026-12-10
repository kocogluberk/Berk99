// r5f — şebeke/pano elemanları, elektromekanik parçalar ve bağlantı elemanları: ayrıntılı kartlar
export const MORE = {
  mcb: {
    overview: [
      'Otomatik sigorta (MCB, minyatür devre kesici), bir hattı aşırı yüke ve kısa devreye karşı koruyan, attıktan sonra kolu kaldırılarak yeniden kurulan şalterdir. Evdeki sigorta kutusundaki her “W16” ya da “B16” yazan modül birer MCB’dir. Eriyen tel sigortadan farkı, değiştirmeye gerek kalmaması ve iki ayrı açma mekanizmasıdır. Gövde 35 mm DIN rayına oturur; tek kutuplu modelin genişliği bir modül, yani 17,5 mm’dir.',
      'İçeride iki koruma seri durur. Termik kısım, akımla ısınan bir bimetal şerittir: akım anma değerinin (In) biraz üstündeyse şerit dakikalar içinde bükülüp mandalı bırakır; bu, kablonun yavaş ısınmasına karşı korumadır. Manyetik kısım bir bobin ve pistondur: akım In’in birkaç katını aşınca piston milisaniyeler içinde mandala vurur. Açılan kontaklar arasındaki ark, ark hücresindeki metal plakalarla bölünüp söndürülür.',
      'Eğri harfi manyetik eşiği gösterir: B eğrisi 3 – 5 In (konut prizleri ve aydınlatma), C eğrisi 5 – 10 In (motor, trafo gibi kalkış akımı yüksek yükler), D eğrisi 10 – 20 In. IEC 60898’e göre 1,13 In’de bir saat içinde açmaması, 1,45 In’de bir saat içinde açması gerekir. Sigorta kabloyu korur, insanı değil: elle dokunmada akan 30 – 200 mA’i fark edemez; bunun için kaçak akım rölesi gerekir.',
    ],
    absmax: [
      ['Anma gerilimi Ue', '230/400 V AC (tek kutup 230 V)'],
      ['Kısa devre kesme kapasitesi Icn', '6000 A (6 kA), 230 V'],
      ['Darbe dayanım gerilimi Uimp', '4 kV'],
      ['Çalışma sıcaklığı', '−25 … +55 °C (kalibrasyon 30 °C)'],
      ['Bağlantı', 'En çok 25 mm² kablo, vida torku 2 – 2,5 N·m'],
    ],
    elec: [
      ['Anma akımı In', 'seçilebilir', '6', '16', '32', 'A'],
      ['Termik: açmaz', '1,13 In, soğuk', '1', '—', '—', 'saat'],
      ['Termik: açar', '1,45 In, sıcak', '—', '—', '1', 'saat'],
      ['Termik: 2,55 In', 'soğuk başlangıç', '1', '—', '60', 's'],
      ['Manyetik eşik (B)', 'anlık açma', '3', '—', '5', '× In'],
      ['Manyetik eşik (C)', 'anlık açma', '5', '—', '10', '× In'],
      ['Manyetik açma süresi', 'eşik üstünde', '—', '5', '10', 'ms'],
      ['Kutup direnci', 'In = 16 A', '—', '8', '—', 'mΩ'],
    ],
    package: [
      ['Gövde', '1 modül DIN: 17,5 × 85 × 70 mm, kendinden sönen termoplastik'],
      ['Montaj', '35 mm DIN rayı (TS35, EN 60715), alttan yaylı kilit'],
      ['Terminal', 'Üstte giriş 1, altta çıkış 2; asansör tipi kafes klemens'],
      ['Etiket', 'Eğri + akım (ör. B16), 6000, sınıf 3, IEC/EN 60898-1'],
    ],
    formulas: [
      { name: 'Termik açma süresi (model)', expr: 't = τ · ln(k² / (k² − 1,3²)),  k = I / In,  τ = 120 s', note: 'k ≤ 1,3 ise açmaz; 2,55 In → ~36 s, 1,45 In → ~3 dk.' },
      { name: 'Manyetik açma koşulu', expr: 'Î > √2 · m · In  (m: B = 4, C = 7,5)', note: 'Akımın tepe değeri eşiği geçerse yarım periyot içinde açar.' },
      { name: 'Kısa devre akımı', expr: 'Ik = U / Zdöngü', note: 'Zdöngü: trafo + faz + nötr kablosu. Ik > m · In olmalı ki sigorta anında açsın.' },
      { name: 'Kablo döngü direnci', expr: 'R = ρ · 2L / A,  ρCu = 0,0175 Ω·mm²/m', note: 'Gidiş ve dönüş iletkeni birlikte.' },
    ],
    example: {
      title: 'Uzun bir priz hattında B16 kısa devrede anında açar mı?',
      given: ['Sigorta: B16 (manyetik eşik en çok 5 In)', 'Kablo: 2,5 mm² bakır, 40 m', 'Şebeke iç empedansı: 0,4 Ω', 'U = 230 V'],
      steps: [
        'Kablo döngü direnci: R = 0,0175 · 2 · 40 / 2,5 = 0,56 Ω.',
        'Toplam döngü: Z = 0,4 + 0,56 = 0,96 Ω.',
        'Kısa devre akımı: Ik = 230 / 0,96 ≈ 239,6 A.',
        'B eğrisi için gereken: 5 · 16 = 80 A. 239,6 A > 80 A, sigorta manyetik olarak anında açar.',
        'Aynı hatta C16 olsaydı 10 · 16 = 160 A gerekirdi; o da sağlanır ama pay azalır.',
      ],
      result: 'Ik ≈ 240 A ≥ 80 A: B16 ilk yarım periyotta (< 10 ms) açar.',
    },
    test: [
      'Enerjiyi kes; kol yukarıdayken 1–2 arası ölçülen direnç birkaç mΩ (ölçü aletinde ~0 Ω) olmalı, kol aşağıdayken açık devre.',
      'Kol kalkıp tutmuyorsa ve hatta yük yoksa mekanizma bozuktur; yük varken tutmuyorsa hatta kısa devre aranır.',
      'Termik kontrol için bilinen yükle (ör. 2 kW ısıtıcı, ~8,7 A) B6 sigorta birkaç dakika içinde açmalı.',
      'Simülatörde B16’ya 23 Ω (10 A) yük bağla: açmamalı; 1,4 Ω (≈ 10 In) bağla: anında açmalı ve olay günlüğüne “manyetik” yazmalı.',
    ],
    trouble: [
      ['Kol kaldırılır kaldırılmaz düşüyor', 'Hatta kısa devre ya da topraklama hatası var. Yükleri tek tek çıkar; kol yine düşüyorsa kablo hasarlıdır.'],
      ['Birkaç dakika sonra atıyor', 'Termik açma: hat sürekli aşırı yükte (ör. aynı prizde ısıtıcı + su ısıtıcısı). Yükleri farklı hatlara dağıt; sigortayı büyütmek kabloyu yakar.'],
      ['Motor/trafo açılırken atıyor', 'Kalkış akımı B eğrisinin manyetik eşiğini aşıyor. Kablo uygunsa C eğrisi kullanılır.'],
      ['Sigorta ısınıyor, kokuyor', 'Gevşek klemens vidası: temas direnci ısınır. Enerjiyi kesip uygun torkla sık; kararmış klemens varsa sigortayı değiştir.'],
      ['Elektrik çarptı ama sigorta atmadı', 'Normaldir: vücuttan geçen akım (≈ 0,1 A) sigortanın göremeyeceği kadar küçüktür. Hatta 30 mA kaçak akım rölesi olmalı.'],
    ],
    equiv: [
      ['Cam/seramik eriyen sigorta', 'Ucuz, hızlı; attıktan sonra değiştirilir, termik/manyetik ayrımı yok.'],
      ['Polyfuse (PTC)', 'Düşük gerilim kartlarında kendiliğinden kurulan koruma; şebeke için değildir.'],
      ['RCBO', 'MCB + 30 mA kaçak akım koruması tek gövdede.'],
      ['Motor koruma şalteri (MPCB)', 'Ayarlı termik + manyetik; motor devrelerinde.'],
    ],
    sim: 'Kutup, In’e göre küçük bir direnç (0,13 V / In) olarak modellenir. Termik kısım (I/In)² değerini 120 s zaman sabitiyle süzen bir ısı değişkenidir; 1,3²’yi geçince kol düşer (1,13 In açmaz, 1,45 In birkaç dakikada, 2,55 In ~36 s’de açar). Manyetik kısım her adımda akımın anlık değerini √2 · m · In ile karşılaştırır (B: 4, C: 7,5) ve yarım periyot içinde açar. Kontak yayılması, ark ve kesme kapasitesi sınırı modellenmez; şebeke tepe gerilimi 70 V’u geçince güvenlik uyarısı verilir.',
  },

  rcd: {
    overview: [
      'Kaçak akım rölesi (RCD, Türkiye’de “hayat kurtaran”), fazdan çıkan akımla nötrden dönen akımın eşit olup olmadığını izler. Normal bir cihazda bu iki akım birebir aynıdır. Biri fazlı bir tele dokunduğunda ya da ıslak bir cihazın gövdesine kaçak olduğunda akımın bir kısmı topraktan döner; aradaki fark eşik değerini (IΔn) aşınca röle iki kutbu birden açar. Konutlarda IΔn = 30 mA’dir; bu değer, vücuttan geçen akımın kalbi durduracak süreye ulaşmasını önler.',
      'İçinde bir toroidal akım trafosu vardır: faz ve nötr iletkenleri aynı nüveden geçer. Akımlar eşitse manyetik alanlar birbirini götürür; fark varsa sekonder sargıda gerilim oluşur ve hassas bir açma rölesi mandalı bırakır. Bu yüzden RCD ne aşırı yükü ne de faz–nötr kısa devresini görür; önünde ya da arkasında mutlaka MCB bulunmalıdır. Gövdedeki “T” (test) butonu, içerideki bir direnç üzerinden yapay bir kaçak oluşturur.',
      'IEC 61008’e göre genel tip bir RCD, IΔn’de en geç 300 ms, 2 × IΔn’de 150 ms, 5 × IΔn’de 40 ms içinde açmalı; 0,5 × IΔn’de açmamalıdır. Tip AC yalnız sinüs kaçakları, tip A darbeli DC kaçakları da algılar. Bu parça iki kutuplu (2P, 2 modül = 35 mm) bir RCD’dir; test butonuna ayda bir basılması önerilir.',
    ],
    absmax: [
      ['Anma gerilimi', '230 V AC (2 kutup)'],
      ['Anma akımı In', '25 / 40 / 63 A (aşırı yük koruması yok)'],
      ['Koşullu kısa devre akımı Inc', '6 kA (önünde ≤ 63 A sigortayla)'],
      ['Çalışma sıcaklığı', '−5 … +40 °C (tip AC)'],
    ],
    elec: [
      ['Anma kaçak akımı IΔn', 'seçilebilir', '10', '30', '300', 'mA'],
      ['Açmama sınırı', '0,5 × IΔn', '—', '—', '∞', 's'],
      ['Açma süresi', '1 × IΔn', '—', '36', '300', 'ms'],
      ['Açma süresi', '2 × IΔn', '—', '24', '150', 'ms'],
      ['Açma süresi', '5 × IΔn', '—', '17', '40', 'ms'],
      ['Test devresi akımı', 'T butonu, 230 V', '—', '59', '—', 'mA'],
      ['Kutup direnci', 'In = 40 A', '—', '2', '—', 'mΩ'],
    ],
    package: [
      ['Gövde', '2 modül DIN: 35 × 85 × 70 mm'],
      ['Uçlar', 'Üstte L ve N giriş, altta L ve N çıkış (N işaretli)'],
      ['Ön yüz', 'Tek kol (iki kutbu birlikte açar), sarı/gri T test butonu, açık/kapalı penceresi'],
      ['Etiket', 'In / IΔn (ör. 40 A / 0,03 A), tip AC veya A sembolü, IEC 61008-1'],
    ],
    formulas: [
      { name: 'Kaçak (fark) akımı', expr: 'IΔ = |iL − iN|', note: 'Faz ve nötr akımlarının anlık farkı; röle bunun etkin değerine bakar.' },
      { name: 'Dokunma akımı', expr: 'I = U / (Rvücut + Rzemin)', note: 'Kuru el ~2 kΩ, ıslak el ~500 – 1000 Ω.' },
      { name: 'Açma süresi (model)', expr: 't = 12 ms + 24 ms / (IΔ / IΔn)', note: 'Standart sınırların içinde: 1× 36 ms, 2× 24 ms, 5× 17 ms.' },
    ],
    example: {
      title: 'Islak elle fazlı tele dokunma: RCD ne kadar sürede açar?',
      given: ['U = 230 V', 'Islak el + ayak yolunun toplam direnci: 1000 Ω', 'RCD: IΔn = 30 mA', 'Model: t = 12 + 24 / k ms'],
      steps: [
        'Vücut akımı: I = 230 / 1000 = 0,23 A = 230 mA.',
        'Kat sayısı: k = 230 / 30 ≈ 7,67 × IΔn (5 × IΔn’den büyük, standart en çok 40 ms ister).',
        'Model açma süresi: t = 12 + 24 / 7,67 ≈ 15,1 ms.',
        '230 mA’de kalp fibrilasyonu için tehlikeli süre ~200 ms’dir; 15 ms bunun çok altındadır.',
      ],
      result: '≈ 15 ms’de açar; sigorta (MCB) bu akımı hiç fark etmezdi.',
    },
    test: [
      'Enerji varken T butonuna bas: kol hemen düşmeli. Düşmüyorsa röle arızalıdır, değiştir.',
      'RCD test cihazıyla 1 × IΔn akıtılır, açma süresi ≤ 300 ms okunmalı; 0,5 × IΔn’de açmamalı.',
      'Simülatörde çıkış L ucundan kaynağın nötrüne 7,7 kΩ (≈ 30 mA) bağla: kol 300 ms içinde düşmeli; 19 kΩ (≈ 12 mA) bağla: düşmemeli.',
    ],
    trouble: [
      ['Kol hemen düşüyor, kurulmuyor', 'Çıkışta nötr–toprak teması ya da büyük kaçak var. Tüm yükleri çıkar; yine düşüyorsa nötr başka bir hattın nötrüyle karışmıştır.'],
      ['Ara sıra sebepsiz atıyor', 'Nemli priz/buat, eskimiş ısıtıcı rezistansı ya da çok sayıda filtreli cihazın toplam kaçağı (her biri ~1 mA). Hatları ayrı RCD’lere böl.'],
      ['T butonu kolu düşürmüyor', 'Röle mekanik olarak sıkışmış ya da test direnci kopmuş; koruma yok sayılmalı, hemen değiştir.'],
      ['Kısa devrede RCD açmadı, sigorta açtı', 'Normaldir: faz–nötr kısa devresi fark akımı oluşturmaz. RCD yalnız kaçak akıma bakar.'],
      ['Nötr ortak bağlanınca atıyor', 'Her RCD’nin nötrü yalnız kendi çıkış hatlarına gitmeli; başka bir RCD’nin nötrüyle birleşirse akımlar dengesiz görünür.'],
    ],
    equiv: [
      ['RCBO', 'RCD + MCB tek gövdede, hat başına ayrı koruma.'],
      ['Tip A RCD', 'Darbeli DC kaçakları da algılar; çamaşır makinesi, inverterli cihazlar için önerilir.'],
      ['300 mA yangın koruma RCD', 'Can güvenliği değil, yangın koruması içindir; ana girişte kullanılır.'],
    ],
    sim: 'Faz ve nötr yolları ayrı 0 V ölçüm kaynaklarıyla (dal akımı) modellenir; fark akımı iL − iN her adımda hesaplanır. Farkın karesi 25 ms zaman sabitiyle süzülerek etkin değer bulunur; bu değer 0,8 × IΔn’yi geçince bir sayaç işler ve t = 12 + 24 / k ms’ye ulaşınca iki kutup birden açılır (k = IΔ/IΔn). T butonu çıkış fazından giriş nötrüne 3,9 kΩ (30 mA modelde) bağlar. Aşırı yük ve kısa devreyi kesmez; anma akımını aşan yükte ve şebeke geriliminde uyarı verir. Tip A/AC ayrımı ve DC kaçak modellenmez.',
  },

  contactor: {
    overview: [
      'Kontaktör, büyük yükleri (motor, ısıtıcı, aydınlatma grubu) küçük bir kumanda akımıyla açıp kapatan, pano tipi bir güç rölesidir. A1–A2 arasındaki bobine gerilim verilince elektromıknatıs hareketli nüveyi çeker; nüveye bağlı köprü kontaklar üç ana kutbu (L1–T1, L2–T2, L3–T3) ve bir yardımcı NO kontağı (13–14) aynı anda kapatır. Gerilim kesilince yay kontakları açar.',
      'Röleden farkı boyut ve güçtür: ana kontaklar çift kesmeli gümüş alaşım köprülerdir, açılırken oluşan ark ark odalarında söndürülür. Bu parça 9 A’lik (AC-3, 4 kW / 400 V motor) bir modeldir; AC-1 (dirençli yük) sınırı 25 A’dir. AC bobinli kontaktörlerde nüvede bakır gölge halka bulunur; sıfır geçişlerde titremeyi (vızıltı) önler. Bobin 0,8 – 1,1 Uc aralığında güvenle çeker, ~0,45 Uc altında bırakır.',
      'Mühürleme (self-holding) devresinde 13–14 yardımcı kontağı START butonuna paralel bağlanır: butona bir kez basınca kontaktör kendi bobinini beslemeye devam eder, STOP (NC) butonu ya da termik rölenin 95–96 kontağı devreyi keser. Bu, motor kontrolünün temel şemasıdır.',
    ],
    absmax: [
      ['Ana kontak yalıtım gerilimi Ui', '690 V AC'],
      ['AC-1 akımı (dirençli yük)', '25 A'],
      ['AC-3 akımı (motor)', '9 A (400 V’ta 4 kW)'],
      ['Bobin gerilim aralığı', '0,8 – 1,1 Uc (sürekli)'],
      ['Mekanik ömür', '≈ 10 milyon çevrim'],
    ],
    elec: [
      ['Bobin gerilimi Uc', 'seçilebilir', '24', '230', '230', 'V'],
      ['Çekme gerilimi', 'AC bobin', '—', '0,8', '—', '× Uc'],
      ['Bırakma gerilimi', 'AC bobin', '0,3', '0,45', '0,6', '× Uc'],
      ['Bobin gücü (tutma)', '230 V AC', '—', '7,5', '—', 'VA'],
      ['Kapanma süresi', 'Uc uygulanınca', '10', '20', '30', 'ms'],
      ['Açılma süresi', 'Uc kesilince', '4', '14', '20', 'ms'],
      ['Kontak direnci', 'yeni, ana kutup', '—', '1,5', '—', 'mΩ'],
    ],
    package: [
      ['Gövde', '45 × 74 × 80 mm, 35 mm DIN rayına ya da vidayla'],
      ['Üst sıra', 'A1, 1/L1, 3/L2, 5/L3, 13 NO'],
      ['Alt sıra', 'A2, 2/T1, 4/T2, 6/T3, 14 NO'],
      ['Ön yüz', 'Konum göstergeli hareketli kızak, IEC 60947-4-1 etiketi'],
    ],
    formulas: [
      { name: 'Üç fazlı motor akımı', expr: 'I = P / (√3 · U · cosφ · η)', note: 'Kontaktör AC-3 değeri bu akımdan büyük seçilir.' },
      { name: 'Bobin etkin direnci (model)', expr: 'Rbobin = Uc² / Sbobin', note: '230 V, 7,5 VA → ~7 kΩ.' },
      { name: 'Kontak kaybı', expr: 'P = 3 · I² · Rkontak', note: '9 A’de 3 · 81 · 0,0015 ≈ 0,36 W.' },
    ],
    example: {
      title: '4 kW motor için kontaktör seçimi',
      given: ['P = 4 kW, U = 400 V (üç faz)', 'cosφ = 0,85, η = 0,87', 'Kontaktör: 9 A AC-3'],
      steps: [
        'Payda: √3 · 400 · 0,85 · 0,87 ≈ 512,3.',
        'Motor akımı: I = 4000 / 512,3 ≈ 7,81 A.',
        '7,81 A < 9 A (AC-3): kontaktör uygundur.',
        'Kontak kaybı: 3 · 7,81² · 0,0015 ≈ 0,27 W.',
      ],
      result: 'I ≈ 7,8 A; 9 A AC-3 kontaktör yeterli, termik röle 7,8 A’e ayarlanır.',
    },
    test: [
      'Enerjisiz: A1–A2 arası direnç 230 V AC bobinde ~0,2 – 2 kΩ (bakır direnci) olmalı; sonsuzsa bobin kopuk.',
      'Kızağı elle bastır: L1–T1, L2–T2, L3–T3 ve 13–14 kısa devre olmalı; bırakınca açık.',
      'Bobine anma gerilimi ver: net bir “tak” sesiyle çekmeli; sürekli vızıltı gölge halka kırığı ya da kirli nüve demektir.',
    ],
    trouble: [
      ['Kontaktör vızıldıyor/titreşiyor', 'Bobin gerilimi düşük (< 0,8 Uc) ya da nüve yüzeyi kirli. Kumanda gerilimini ölç, nüveyi temizle.'],
      ['Çekiyor ama motor çalışmıyor', 'Ana kontaklar yanmış ya da bir faz yok. Kontak çıkışlarında üç fazı ayrı ayrı ölç.'],
      ['Kontaklar yapışık kalıyor', 'Aşırı akım ya da sık açma-kapama kontakları kaynatmış. Kontaktörü değiştir, AC-3 değeri yeterli mi kontrol et.'],
      ['Bobin yandı', '24 V bobine 230 V verilmiş ya da DC bobine AC uygulanmış. Bobin etiketini (Uc) mutlaka kontrol et.'],
    ],
    equiv: [
      ['Güç rölesi (10 A)', 'Küçük yükler için; tek kutup, ark söndürme yok.'],
      ['SSR (katı hal rölesi)', 'Sessiz, sık anahtarlamaya uygun; ısınır, soğutucu ister, sızıntı akımı vardır.'],
      ['Modüler kontaktör (DIN, 2 modül)', 'Sessiz; sigorta kutusunda aydınlatma/ısıtma için.'],
    ],
    sim: 'Bobin A1–A2 arası sabit bir direnç (230 V AC: 7,05 kΩ, 24 V AC: 82 Ω, 24 V DC: 192 Ω) olarak modellenir; bobin geriliminin etkin değeri 8 ms zaman sabitiyle süzülür. 0,8 Uc’nin üstünde 6 ms kalınca çeker, 0,45 Uc’nin altında bırakır. Ana kutuplar ve 13–14 kapalıyken 1,5 mΩ, açıkken yalıtkandır. Bobin 1,1 Uc’yi aşınca, 0,8 Uc altında titreyecek kadar düşük kalınca, kutup akımı 25 A’i geçince ve şebeke geriliminde uyarı verir. Ark, kontak aşınması ve vızıltı modellenmez.',
  },

  overload: {
    overview: [
      'Termik aşırı yük rölesi, kontaktörün altına takılan ve motoru uzun süreli aşırı akıma karşı koruyan bir bimetal rölesidir. Her faz kendi bimetal ısıtıcısından geçer; akım ayar değerinin (Ir) üstünde kalırsa bimetaller bükülür ve bir mandal 95–96 (NC) kontağını açar, 97–98 (NO) kontağını kapatır. Röle ana akımı kendisi kesmez: 95–96, kontaktörün bobin devresine seri bağlanır ve kontaktörü düşürür.',
      'Açma süresi sınıfla belirlenir. Class 10’da soğuk röle 7,2 × Ir’de 4 – 10 s içinde açar; normal kalkışta (5 – 7 × Ir, birkaç saniye) açmaz. IEC 60947-4-1’e göre 1,05 Ir’de 2 saat içinde açmamalı, 1,2 Ir’de 2 saat içinde açmalıdır. Ön yüzdeki kadranla Ir motor etiketindeki anma akımına ayarlanır; bu parçanın ayar aralığı 4 – 6 A’dir.',
      'Attıktan sonra bimetaller soğumadan kurulamaz. Mavi RESET butonu el ile kurmayı sağlar; bazı modellerde otomatik kurma seçilebilir, ama otomatik kurmada motor kendiliğinden yeniden kalkacağından tehlikelidir. Yeşil/kırmızı bayrak durumu, “Test” düğmesi mekanik açmayı dener.',
    ],
    absmax: [
      ['Yalıtım gerilimi Ui', '690 V AC'],
      ['Ana kutup sürekli akımı', '≤ 1,5 × Ir üst ayar (6 A modelde 9 A)'],
      ['Yardımcı kontak (95–96, 97–98)', 'AC-15: 230 V, 3 A'],
      ['Ortam sıcaklığı', '−20 … +60 °C (kompanzasyonlu)'],
    ],
    elec: [
      ['Ayar aralığı Ir', 'kadran', '4', '5', '6', 'A'],
      ['Açmama sınırı', '1,05 Ir, soğuk', '2', '—', '—', 'saat'],
      ['Açma', '1,2 Ir, sıcak', '—', '—', '2', 'saat'],
      ['Açma süresi (class 10)', '7,2 Ir, soğuk', '4', '5,9', '10', 's'],
      ['Kutup direnci', 'her faz', '—', '20', '—', 'mΩ'],
      ['Yardımcı kontak direnci', 'yeni', '—', '10', '—', 'mΩ'],
    ],
    package: [
      ['Gövde', '45 × 80 × 75 mm, kontaktör altına doğrudan geçme'],
      ['Üst', 'L1, L2, L3 sert pimleri (kontaktörün T uçlarına)'],
      ['Alt', '97, 98, 2/T1, 4/T2, 6/T3, 95, 96 klemensleri'],
      ['Ön yüz', 'Ir kadranı, mavi RESET, kırmızı test, durum bayrağı'],
    ],
    formulas: [
      { name: 'Açma süresi (model)', expr: 't = τ · ln(k² / (k² − 1,12²)),  k = I / Ir,  τ = 240 s', note: 'k ≤ 1,12 açmaz; 7,2 Ir → ~5,9 s.' },
      { name: 'Ayar değeri', expr: 'Ir = Imotor (etiket)', note: 'Servis faktörü yoksa etiket akımı doğrudan ayarlanır.' },
    ],
    example: {
      title: '7,8 A motorda kilitli rotor: röle ne zaman açar?',
      given: ['Motor anma akımı: 7,8 A (ayar aralığı uygun röle)', 'Kilitli rotor akımı: 7,2 × Ir', 'Model: τ = 240 s, eşik 1,12'],
      steps: [
        'k² = 7,2² = 51,84; eşik² = 1,12² = 1,2544.',
        'Oran: 51,84 / (51,84 − 1,2544) ≈ 1,0248.',
        't = 240 · ln(1,0248) ≈ 240 · 0,0245 ≈ 5,88 s.',
        '5,88 s, class 10 aralığında (4 – 10 s).',
      ],
      result: 'Röle ~5,9 s’de açar, 95–96 kontaktörü düşürür.',
    },
    test: [
      'Kırmızı test düğmesine bas: bayrak değişmeli, 95–96 açılmalı, 97–98 kapanmalı (ohmmetreyle).',
      'RESET’e bas: 95–96 yeniden kapanmalı.',
      'Simülatörde 5 A ayarlı röleden 36 A geçir: 4 – 10 s’de bayrak kalkmalı, ana akım kesilmemeli.',
    ],
    trouble: [
      ['Motor kalkarken röle atıyor', 'Ayar çok düşük ya da kalkış uzun (ağır yük). Ayarı etiket akımına getir; uzun kalkışlarda class 20 röle kullan.'],
      ['Motor yandı, röle atmadı', 'Ayar etiket akımından çok yüksek ya da 95–96 bobin devresine bağlanmamış.'],
      ['RESET kurmuyor', 'Bimetaller hâlâ sıcak; birkaç dakika bekle.'],
      ['Tek faz kopunca motor ısınıyor', 'Faz kopukluğu duyarlı (diferansiyel) röle kullan; bu model yalnız toplam ısınmaya bakar.'],
    ],
    equiv: [
      ['Motor koruma şalteri (MPCB)', 'Termik + manyetik + kesme tek gövdede; kontaktörden ayrı.'],
      ['Elektronik aşırı yük rölesi', 'Akım trafolu, geniş ayar aralığı, faz kopukluğu koruması.'],
    ],
    sim: 'Üç kutup her zaman iletken 20 mΩ dirençlerdir; röle akımı kesmez. En büyük faz akımının (I/Ir)² değeri 240 s zaman sabitiyle süzülür, 1,12²’yi geçince röle atar: 95–96 açılır, 97–98 kapanır, olay günlüğüne yazılır. RESET (eylem) atmış röleyi kurar; ısı soğumadan yeniden atar. Faz kopukluğu, ortam sıcaklığı kompanzasyonu ve otomatik kurma modellenmez.',
  },

  timerelay: {
    overview: [
      'Zaman rölesi, beslemesi uygulandıktan belli bir süre sonra (çekmede gecikme) ya da belli bir süre boyunca (aralık) kontağını değiştiren, DIN raylı bir zamanlayıcıdır. Merdiven otomatiği, yıldız-üçgen yol verme, fan gecikmeli kapatma, pompa koruması gibi pano işlerinde kullanılır. Ön yüzdeki kadranla süre, seçici anahtarla çalışma modu ayarlanır.',
      'İçeride bir besleme devresi, bir mikrodenetleyici ya da RC zamanlayıcı ve küçük bir güç rölesi vardır. Çok gerilimli (12 – 240 V AC/DC) modeller A1–A2’ye uygulanan gerilimi doğrultup kendi beslemesine çevirir. Çıkış bir değiştirme (CO) kontağıdır: 15 ortak, 16 NC (normalde kapalı), 18 NO (normalde açık). Yeşil LED beslemeyi, sarı LED rölenin çektiğini gösterir.',
      'Çekmede gecikme (mod E): A1–A2 beslenince süre başlar, süre bitince 15–18 kapanır ve besleme kesilene kadar kalır. Aralık (mod Wu): besleme gelince röle hemen çeker, süre sonunda bırakır. Besleme kısa bir an kesilse süre baştan başlar.',
    ],
    absmax: [
      ['Besleme A1–A2', '12 – 240 V AC/DC (çok gerilimli)'],
      ['Çıkış kontağı', '16 A / 250 V AC (AC-1)'],
      ['Süre aralığı', '0,1 s – 100 saat (modele göre)'],
      ['Çalışma sıcaklığı', '−20 … +55 °C'],
    ],
    elec: [
      ['Çalışma gerilimi', 'A1–A2', '12', '—', '240', 'V'],
      ['Giriş direnci (model)', 'A1–A2', '—', '47', '—', 'kΩ'],
      ['Süre ayarı (bu parça)', 'kadran', '0,5', '2', '60', 's'],
      ['Süre doğruluğu', 'tam skala', '—', '±1', '±5', '%'],
      ['Sıfırlanma süresi', 'besleme kesilince', '—', '—', '100', 'ms'],
      ['Kontak direnci', '15–18 veya 15–16', '—', '20', '—', 'mΩ'],
    ],
    package: [
      ['Gövde', '1 modül DIN: 17,5 × 90 × 64 mm'],
      ['Üst', 'A1, A2 (besleme)'],
      ['Alt', '15 (ortak), 16 (NC), 18 (NO)'],
      ['Ön yüz', 'Süre kadranı, mod seçici, yeşil “U” ve sarı “R” LED’leri'],
    ],
    formulas: [
      { name: 'Çekmede gecikme', expr: '15–18: t < T → açık, t ≥ T → kapalı', note: 't: beslemeden bu yana geçen süre.' },
      { name: 'Aralık modu', expr: '15–18: t < T → kapalı, t ≥ T → açık', note: 'Merdiven otomatiğinde lambayı T süre yakar.' },
      { name: 'RC zamanlayıcı karşılığı', expr: 'T ≈ 1,1 · R · C', note: '555 tabanlı eski tiplerde.' },
    ],
    example: {
      title: 'Merdiven otomatiği: 60 W ampul, 2 dakika',
      given: ['Mod: aralık (Wu), T = 120 s', 'Yük: 60 W akkor lamba, 230 V', 'Kontak: 16 A AC-1'],
      steps: [
        'Lamba akımı: I = 60 / 230 ≈ 0,26 A.',
        'Akkor lambanın soğuk anı ~10 × akım: ≈ 2,6 A tepe; 16 A kontak için sorun değil.',
        'Günde 50 kez çalışırsa enerji: 60 W · 120 s · 50 = 360 kJ = 0,1 kWh.',
      ],
      result: '0,26 A yük, günde ~0,1 kWh; kontak büyük pay bırakır.',
    },
    test: [
      'Yük yokken A1–A2’ye besleme ver: yeşil LED yanmalı, ayarlanan süre sonunda sarı LED yanıp röle tıklamalı.',
      'Ohmmetreyle 15–16 ve 15–18 arasını ölç: rölenin durumuna göre biri kısa, diğeri açık olmalı.',
      'Simülatörde 24 V ile 2 s gecikme ayarla: 15–18 tam 2 s sonra kapanmalı.',
    ],
    trouble: [
      ['Süre bitmeden sıfırlanıyor', 'Besleme kısa süreliğine kesiliyor (gevşek klemens, buton). A1–A2 gerilimini izle.'],
      ['Hiç çekmiyor', 'Mod seçici yanlış ya da besleme alt sınırın (12 V) altında.'],
      ['Süre çok sapıyor', 'Kadran ölçeği (s/dk/saat) yanlış seçilmiş.'],
    ],
    equiv: [
      ['Merdiven otomatiği (tek fonksiyonlu)', 'Yalnız aralık modu, butonla yeniden başlar.'],
      ['Arduino + röle kartı', 'Programla istenen her zamanlama; pano standardı değil.'],
      ['PLC zamanlayıcısı (TON/TOF)', 'Yazılımda aynı fonksiyonlar.'],
    ],
    sim: 'A1–A2 arası 47 kΩ’luk bir giriş direncidir; gerilimin etkin değeri 9 V’u aşınca röle beslenmiş, 6 V’un altına inince beslemesiz sayılır (AC ve DC çalışır). Çekmede gecikme modunda süre dolunca 15–18 kapanır, 15–16 açılır; aralık modunda besleme gelir gelmez çeker, süre dolunca bırakır. Besleme kesilince zaman sıfırlanır. Kontaklar 20 mΩ’dur. Kadran doğruluk hatası, iç güç tüketimi ve diğer modlar (kapanmada gecikme, flaşör) modellenmez.',
  },

  ksd301: {
    overview: [
      'KSD301, metal kapaklı küçük bir bimetal disk termostattır. İçindeki çanak biçimli bimetal disk belirli bir sıcaklıkta “klik” sesiyle ters döner ve kontağı açar (NC tipte) ya da kapatır (NO tipte). Su ısıtıcıları, kahve makineleri, fan ısıtıcılar, yazıcı ısıtıcı tablaları ve motor sargıları için ucuz ve güvenilir aşırı sıcaklık koruyucusudur.',
      'Disk, kapağa değen yüzeyin sıcaklığını algılar; bu yüzden ısı kaynağına iyi temas etmesi (vidalı flanş, termal macun) önemlidir. Açma sıcaklığı etiketlidir (ör. 85 °C); sıcaklık yaklaşık 10 – 20 °C düşünce disk geri döner ve kontak yeniden kapanır (otomatik kurmalı tip). Elle kurmalı tiplerde üstteki butona basmak gerekir.',
      'Kontak doğrudan 250 V AC / 10 A taşıyabilir; ısıtıcıyı doğrudan keser. Tel sigortadan (termal sigorta) farkı, soğuyunca yeniden çalışmasıdır; bu yüzden asıl güvenlikte ikisi birlikte kullanılır. Bu parçanın sıcaklığı özellik panelinden verilir.',
    ],
    absmax: [
      ['Kontak', '250 V AC, 10 A (dirençli)'],
      ['Ayar sıcaklıkları', '40 … 120 °C (5 °C adımlarla)'],
      ['Gövde sıcaklığı', 'en çok 150 °C (bakalit tip)'],
      ['Ömür', '≈ 100 000 çevrim'],
    ],
    elec: [
      ['Açma sıcaklığı', 'etiket değeri', '−5', '85', '+5', '°C'],
      ['Histerezis', 'açma − kapama', '10', '15', '20', '°C'],
      ['Kontak direnci', 'kapalı', '—', '50', '—', 'mΩ'],
      ['Yalıtım direnci', '500 V DC', '100', '—', '—', 'MΩ'],
    ],
    package: [
      ['Gövde', 'TO-220 benzeri metal kapak, Ø15 mm, vidalı flanşlı veya flanşsız'],
      ['Uçlar', '2 × 6,3 mm faston, yalıtım bakalit'],
    ],
    formulas: [
      { name: 'Kapanma sıcaklığı', expr: 'Tkapama = Tdisk − histerezis', note: 'Ör. 85 °C − 15 °C = 70 °C.' },
      { name: 'Isıtıcı akımı', expr: 'I = P / U', note: 'Termostat akımı 10 A sınırını aşmamalı.' },
    ],
    example: {
      title: '2000 W ısıtıcıda KSD301 kontağı',
      given: ['P = 2000 W, U = 230 V', 'Kontak 10 A, 50 mΩ'],
      steps: [
        'I = 2000 / 230 ≈ 8,7 A < 10 A: kontak yeterli.',
        'Kontak kaybı: P = 8,7² · 0,05 ≈ 3,78 W.',
        'Bu ısı termostatı da ısıtır; flanşın iyi soğuyan bir yüzeye oturması gerekir.',
      ],
      result: '8,7 A, kontakta ~3,8 W kayıp; sınırda, 15 A tip daha güvenli.',
    },
    test: [
      'Oda sıcaklığında NC tipte iki uç arası ~0 Ω olmalı.',
      'Isı tabancası veya sıcak su ile ısıt: etiket sıcaklığında “klik” sesi ve açık devre görmeli; soğuyunca yeniden kapanmalı.',
      'Simülatörde 85 °C NC modelde sıcaklığı 86 °C yap: akım kesilir; 75 °C’de hâlâ açık, 69 °C’de kapanır.',
    ],
    trouble: [
      ['Isıtıcı hiç çalışmıyor', 'Termostat açık kalmış (kontak yanmış) ya da elle kurmalı tipte buton basılmamış.'],
      ['Isıtıcı aşırı ısınıyor, termostat açmıyor', 'Termostat ısı kaynağına temas etmiyor; ya da kontaklar yapışmış.'],
      ['Sık sık açıp kapıyor (çatırtı)', 'Histerezis küçük ya da sıcaklık sınırda dolaşıyor; daha yüksek değerli termostat seç.'],
    ],
    equiv: [
      ['Termal sigorta (TCO)', 'Tek kullanımlık, kurulmaz; son güvenlik katmanı.'],
      ['NTC + röle (elektronik)', 'Ayarlanabilir, ölçüm de verir; daha karmaşık.'],
      ['Kılcal borulu termostat', 'Ayarlı kadranlı; fırın ve kombilerde.'],
    ],
    sim: 'İki uç arası kapalıyken 0,05 Ω, açıkken yalıtkandır. Sıcaklık özellik panelindeki değerdir; NC tipte etiket sıcaklığına ulaşınca açar, 15 °C soğuyunca kapanır (histerezis), NO tipte tersi. Akım 10 A’i aşınca uyarı verir. Diskin ısıl gecikmesi, kontak ısınması ve elle kurmalı tip modellenmez.',
  },

  dimmer: {
    overview: [
      'Işık dimmerı, akkor ve halojen lambaların parlaklığını şebekenin her yarım periyodunun bir kısmını keserek ayarlayan bir triyak devresidir. Düğme çevrilince sıfır geçişinden sonra triyakın tetiklenme anı (α, ateşleme açısı) değişir: erken tetikleme lambaya neredeyse tam sinüs verir, geç tetikleme yalnız yarım dalganın kuyruğunu geçirir. Buna faz kesme (leading-edge, “ön kenar”) denir.',
      'Devre basittir: potansiyometre + kondansatör bir RC gecikmesi oluşturur, kondansatör gerilimi diyak eşiğini (~32 V) aşınca triyak tetiklenir ve akım sıfıra düşene kadar iletimde kalır. Triyak iletimdeyken ~1 – 1,5 V düşürür, bu yüzden 300 W üstünde soğutucu gerekir. Ani akım değişimi radyo parazitine yol açtığından girişte küçük bir bobin (choke) vardır.',
      'Faz kesme, dirençli yüklerde (akkor lamba, ısıtıcı) sorunsuz çalışır. Sıradan LED ve kompakt floresan lambalar titrer veya bozulur; “dimlenebilir” işaretli LED’ler ve faz kesmeye uygun sürücüler gerekir. Motor (fan) hızına da etki eder ama vızıltı yapar. Bu parça bir anahtar kutusuna takılan iki uçlu (faz giriş / lamba) dimmer’dır; nötr gerekmez.',
    ],
    absmax: [
      ['Gerilim', '230 V AC, 50 Hz'],
      ['Yük gücü', '40 – 600 W (akkor/halojen)'],
      ['Triyak', 'BT136/BT137 sınıfı, 4 – 8 A, 600 V'],
      ['Ortam sıcaklığı', '0 … +35 °C (gömme kutuda)'],
    ],
    elec: [
      ['Ateşleme açısı α', 'düğme %100 … %1', '30', '—', '164', '°'],
      ['İletim gerilimi', 'triyak, 1 A', '—', '1,2', '1,5', 'V'],
      ['Tutma akımı IH', 'triyak', '—', '15', '30', 'mA'],
      ['Kapalıyken sızıntı', '230 V', '—', '0,2', '1', 'mA'],
      ['Minimum yük', 'kararlı çalışma', '25', '40', '—', 'W'],
    ],
    package: [
      ['Gövde', 'Gömme anahtar mekanizması, 71 × 71 mm çerçeve, Ø6 mm mil + döner düğme'],
      ['Uçlar', 'L (faz giriş) ve lamba çıkışı, vidalı klemens'],
    ],
    formulas: [
      { name: 'Dirençli yükte güç oranı', expr: 'P / P₀ = 1 − α/π + sin(2α) / (2π)', note: 'α radyan; α = 90° → 0,5.' },
      { name: 'Çıkış etkin gerilimi', expr: 'Vrms = V · √(P / P₀)', note: 'Sabit dirençli yük için.' },
      { name: 'Triyak kaybı', expr: 'P ≈ VT · Iort', note: '1,2 V · yük akımının ortalaması.' },
    ],
    example: {
      title: '60 W lamba, α = 120°: güç ne kadar?',
      given: ['P₀ = 60 W (sabit direnç kabulüyle)', 'α = 120° = 2,094 rad'],
      steps: [
        'α/π = 120/180 ≈ 0,6667.',
        'sin(2α) = sin(240°) ≈ −0,8660; bölü 2π: −0,8660 / 6,2832 ≈ −0,1378.',
        'Oran: 1 − 0,6667 − 0,1378 ≈ 0,1955.',
        'Güç: 60 · 0,1955 ≈ 11,7 W. Gerçek lamba soğudukça direnci düştüğünden biraz daha fazla çeker.',
      ],
      result: 'P ≈ 11,7 W (sabit dirençle); ışık çok daha az, çünkü flaman kızıla döner.',
    },
    test: [
      'Enerji yokken L–Lamba arası ohmmetrede açık devre (MΩ) görünmeli; kısa devre triyak delinmiş demektir.',
      '60 W akkor lambayla düğmeyi çevir: parlaklık pürüzsüz değişmeli, en düşükte lamba sönmeli.',
      'Simülatörde düğmeyi %50’ye al ve lamba gücünü ölç: ~25 – 35 W olmalı.',
    ],
    trouble: [
      ['LED lamba titriyor ya da sönmüyor', 'LED dimlenebilir değil ya da minimum yük altında. Dimlenebilir LED ve kenar kesmeli (trailing-edge) dimmer kullan.'],
      ['Lamba hep tam parlak', 'Triyak kısa devre olmuş (aşırı yük veya ani akım). Dimmer’ı değiştir.'],
      ['Radyoda cızırtı', 'Faz kesmenin ani akım sıçraması; dimmer’ın girişindeki choke yok ya da kalitesiz.'],
      ['Dimmer ısınıyor', 'Yük gücü sınırda; gömme kutularda 400 W üstünde ısı birikir.'],
    ],
    equiv: [
      ['Kenar kesme (trailing-edge) dimmer', 'MOSFET’li, sessiz; LED sürücüler ve elektronik trafolar için.'],
      ['Arduino + triyak modülü', 'Sıfır geçiş algılayıcılı; programla faz açısı kontrolü.'],
      ['Varyak (ayarlı trafo)', 'Gerçek sinüs, parazit yok; büyük ve pahalı.'],
    ],
    sim: 'Triyak iletimde 1 Ω, kesimde 1 MΩ’dur. Uçlar arası gerilimden sıfır geçişleri bulunur, her yarım periyotta düğme konumuna göre α = 165° − 1,35° · seviye kadar beklenip triyak tetiklenir; akım 15 mA tutma akımının altına inince kesime geçer. Bu yüzden lamba gerçek faz kesmeli dalga görür. Diyak/RC gecikmesinin sıcaklığa ve yüke bağlı kayması, histerezis, parazit ve triyak ısınması modellenmez; şebekede güvenlik uyarısı verir.',
  },

  e27bulb: {
    overview: [
      'Akkor ampul, bir tungsten telin (flaman) akımla ~2700 K’e kadar ısıtılıp ışık saçması ilkesiyle çalışır. Cam balon içi argon–azot karışımıyla doludur; bu gaz tungstenin buharlaşmasını yavaşlatır. E27, Edison vida duyunun 27 mm çapını gösterir. 60 W bir ampul ~710 lm verir; ışığa dönüşen enerji yalnızca %2 civarındadır, gerisi ısıdır.',
      'Tungstenin direnci sıcaklıkla güçlü biçimde artar: soğuk flamanın direnci sıcak hâlinin yaklaşık 1/15’idir. Bu yüzden ampul anahtarlandığında ilk birkaç milisaniyede anma akımının 10 – 15 katı akım çeker (ani akım). Ampullerin çoğu bu yüzden açılırken patlar. Flaman ısındıkça akım düşer ve ~50 – 100 ms’de denge kurulur. Bu özellik ampulü aynı zamanda doğal bir akım sınırlayıcı yapar (eski osilatörlerde ve seri test lambalarında kullanılır).',
      'Işık akısı gerilimin yaklaşık 3,4. kuvvetiyle değişir, ömür ise 13. kuvvetiyle ters orantılıdır: %5 fazla gerilim ömrü yarıya indirir. Dimmer ile gerilim düşünce ışık hızla azalır ve renk sıcaklığı kızıla kayar. Akkor lambalar AB’de satıştan kalksa da deney, ısıtma (kuluçka) ve “seri lamba” test düzeneklerinde hâlâ kullanılır.',
    ],
    absmax: [
      ['Anma gerilimi', '230 V AC/DC (±%10)'],
      ['Flaman sıcaklığı', '≈ 2700 K (230 V’ta); > 3300 K’de kopar'],
      ['Balon sıcaklığı', '60 W’ta ~120 °C — çıplak elle tutma'],
      ['Duy', 'E27, en çok 250 V / 4 A'],
    ],
    elec: [
      ['Güç', '230 V', '25', '60', '100', 'W'],
      ['Sıcak direnç', '60 W, 230 V', '—', '882', '—', 'Ω'],
      ['Soğuk direnç', '60 W, 20 °C', '—', '59', '—', 'Ω'],
      ['Ani akım tepe', '60 W, tepede açılış', '—', '5,5', '—', 'A'],
      ['Işık akısı', '60 W, 230 V', '—', '710', '—', 'lm'],
      ['Isınma süresi', '%90 ışığa', '—', '60', '—', 'ms'],
      ['Ömür', 'anma gerilimi', '—', '1000', '—', 'saat'],
    ],
    package: [
      ['Balon', 'A60: Ø60 × 105 mm şeffaf cam'],
      ['Duy', 'E27 vida (Ø27 mm), merkez kontak L, vida gövdesi N'],
      ['Flaman', 'Çift sarmal tungsten, molibden destek telleri'],
    ],
    formulas: [
      { name: 'Sıcak direnç', expr: 'Rsıcak = U² / P', note: '230² / 60 ≈ 882 Ω.' },
      { name: 'Direnç–sıcaklık', expr: 'R(T) = Rsıcak · (T / 2700 K)^1,215', note: 'Tungsten için yaklaşık üstel model.' },
      { name: 'Işık akısı', expr: 'Φ ≈ Φ₀ · (U / U₀)^3,4', note: 'Gerilim yarıya inerse ışık ~%10’a düşer.' },
      { name: 'Ömür', expr: 'L ≈ L₀ · (U₀ / U)^13', note: '%5 aşırı gerilim ömrü ~yarıya indirir.' },
    ],
    example: {
      title: '60 W ampulün açılış akımı',
      given: ['U = 230 V, tepe 325 V', 'Rsoğuk ≈ 59 Ω, Rsıcak ≈ 882 Ω'],
      steps: [
        'Sürekli akım: I = 60 / 230 ≈ 0,261 A (tepe ≈ 0,369 A).',
        'Gerilim tepesinde açılırsa ilk akım: 325 / 59 ≈ 5,5 A.',
        'Oran: 5,5 / 0,369 ≈ 14,9 kat.',
        'Sıfır geçişinde açılırsa flaman gerilim yükselirken ısınır; tepe akım ~6 – 8 kat kalır.',
      ],
      result: 'Ani akım ≈ 5,5 A tepe (~15 ×); B6 sigortanın manyetik eşiğinin (≈ 34 A) çok altında.',
    },
    test: [
      'Ohmmetreyle duy ucu ile vida gövdesi arası: 60 W’ta ~50 – 70 Ω (soğuk) okunmalı; sonsuzsa flaman kopuk.',
      'Duyda 230 V ile yak; sonra multimetreyle akımı ölç: ~0,26 A.',
      'Simülatörde gerilimi 115 V’a düşür: ışık ~%10’a iner, flaman kızıl görünür.',
    ],
    trouble: [
      ['Ampul açılırken patlıyor', 'Ani akım ve eskimiş incelmiş flaman; normaldir. Çok sıksa şebeke gerilimi yüksek olabilir.'],
      ['Işık soluk ve kızıl', 'Gerilim düşük (dimmer, uzun kablo, gevşek bağlantı).'],
      ['Duy kararmış', 'Gevşek kontak ısınıyor ya da duy gücü yetersiz; ampulü sök, duyu değiştir.'],
    ],
    equiv: [
      ['LED ampul 8 W (E27)', 'Aynı ışık için 1/7 güç; ani akım sürücüye bağlı, dimmer’la uyumlu olmayabilir.'],
      ['Halojen ampul', 'Biraz daha verimli ve beyaz; çok sıcak.'],
      ['Kızılötesi ısıtma lambası', 'Daha düşük sıcaklıkta flaman, ısı ağırlıklı.'],
    ],
    sim: 'Flaman sıcaklığa bağlı bir dirençtir: R(T) = U₀²/P · (T/2700)^1,215. Her adımda ısı denklemi C·dT/dt = V²/R − k·(T⁴ − T₀⁴) 1 ms alt adımlarla çözülür (ışınımla soğuma); böylece soğuk açılıştaki 10 – 15 kat ani akım, ~60 ms ısınma ve dimmer altında kızıllaşma görülür. Işık akısı sıcaklıktan hesaplanır ve görselde parlaklık olarak gösterilir. Flaman 3300 K’i aşınca kopar (onarılabilir). 250 V etkin üstünde ve şebeke geriliminde uyarı verir. Gaz konveksiyonu ve tungsten buharlaşması modellenmez.',
  },

  neon: {
    overview: [
      'NE-2 tipi neon lamba, iki nikel elektrodun neon gazıyla dolu küçük bir cam tüpe kapatılmasından oluşur. Elektrotlar arası gerilim ateşleme değerini (~90 V) aşınca gaz iyonlaşır ve negatif elektrodun (katot) çevresinde turuncu bir parıltı oluşur. Bir kez ateşlendikten sonra gerilim yaklaşık 60 V’ta (sürdürme gerilimi) kalır; akım seri dirençle sınırlanır.',
      'Neon lamba negatif dirençli bir elemandır: akım arttıkça üzerindeki gerilim artmaz, hatta düşer. Seri direnç olmadan bağlanırsa akım yalnız kaynak iç direnciyle sınırlanır, ark oluşur ve elektrotlar kararır. 230 V şebekede tipik değer 150 – 220 kΩ’dur; akım 0,5 – 1 mA, lamba ömrü 25 000 saati bulur.',
      'AC’de iki elektrot sırayla katot olduğundan ikisi de ışır; DC’de yalnız biri ışır, bu yüzden basit bir polarite göstergesi olarak da kullanılır. Prizlerin, uzatma kablolarının ve “şebeke var” anahtarlarının içindeki turuncu ışıklar bu lambalardır. Kondansatör ile birlikte gevşeme osilatörü (flaşör) kurulabilir.',
    ],
    absmax: [
      ['Akım (sürekli)', '≤ 2 mA (NE-2: 0,5 mA önerilen)'],
      ['Seri direnç (230 V)', '≥ 100 kΩ, 0,5 W'],
      ['Çalışma sıcaklığı', '−40 … +70 °C'],
    ],
    elec: [
      ['Ateşleme gerilimi VS', 'DC, aydınlıkta', '65', '90', '100', 'V'],
      ['Sürdürme gerilimi VM', '0,5 mA', '55', '60', '65', 'V'],
      ['Dinamik direnç', 'akım yönünde', '—', '2', '—', 'kΩ'],
      ['Önerilen akım', 'uzun ömür', '0,3', '0,5', '1', 'mA'],
      ['Ömür', '0,5 mA', '—', '25000', '—', 'saat'],
    ],
    package: [
      ['Tüp', 'Ø6 × 17 mm cam, iki paralel elektrot'],
      ['Uçlar', '2 × 25 mm Dumet tel'],
    ],
    formulas: [
      { name: 'Seri direnç', expr: 'R = (U − VM) / I', note: 'AC’de U yerine etkin değer yaklaşık sonuç verir.' },
      { name: 'Direnç gücü', expr: 'P = I² · R', note: 'Aslında gerilim de önemlidir: 230 V’a dayanıklı (≥ 350 V) direnç seç.' },
      { name: 'Gevşeme osilatörü periyodu', expr: 'T ≈ R · C · ln((U − VM) / (U − VS))', note: 'DC beslemede R–C ile yanıp söner.' },
    ],
    example: {
      title: '230 V şebeke göstergesi için direnç',
      given: ['U = 230 V', 'VM = 60 V', 'İstenen akım: 0,75 mA'],
      steps: [
        'R = (230 − 60) / 0,00075 ≈ 226,7 kΩ → standart 220 kΩ.',
        'Akım: (230 − 60) / 220 000 ≈ 0,77 mA.',
        'Direnç gücü: 0,00077² · 220 000 ≈ 0,13 W → 0,25 W yeter, gerilim dayanımı için 0,5 W seç.',
      ],
      result: '220 kΩ / 0,5 W; akım ≈ 0,77 mA (tepe), ortalama ~0,7 mA.',
    },
    test: [
      'Ohmmetrede açık devre görünür (gaz yalıtkan); kısa devre ya da düşük direnç varsa lamba bozuk.',
      '100 V DC kaynak + 100 kΩ ile yak: üzerindeki gerilim ~60 V ölçülmeli, yalnız bir elektrot ışımalı.',
      'Simülatörde 230 V + 220 kΩ: iki elektrot sırayla ışır, ortalama akım ~0,7 mA.',
    ],
    trouble: [
      ['Lamba yanmıyor', 'Gerilim 90 V’un altında ya da seri direnç çok büyük. Karanlık yerde ateşleme gecikebilir (birkaç saniye).'],
      ['Lamba kararmış, zayıf', 'Akım çok yüksek; elektrotlar püskürtmeyle kararmış. Direnci büyüt.'],
      ['Kapalıyken hafif yanıyor', 'Anahtar nötrü kesiyor ya da uzun kablolarda kapasitif kaçak; anahtar fazı kesmeli.'],
    ],
    equiv: [
      ['LED + 2 × 100 kΩ + diyot', 'Daha parlak, renk seçimi; direnç daha çok ısınır.'],
      ['NE-51 (vidalı)', 'Daha büyük, panel göstergeleri için.'],
      ['Neon kontrol kalemi', 'Aynı lamba + 1 MΩ, vücut kapasitesiyle faz algılama.'],
    ],
    sim: 'Kapalıyken lamba yalıtkandır (10⁻¹⁰ S). Uç gerilimi 90 V’u aşınca ateşler ve 60 V’luk bir kaynak + 2 kΩ dinamik direnç (Norton eşdeğeri) olur; akım yönü (hangi elektrodun ışıyacağı) kaydedilir. Akım sıfırın altına inince söner; her zaman adımında en çok bir geçiş yapılır, bu yüzden AC’de her yarım periyotta yeniden ateşler. Ortalama akım 5 mA’i 0,2 s aşarsa lamba bozulur; 2 mA üstünde uyarı verir. Aydınlık etkisi, ateşleme gecikmesi ve yaşlanma modellenmez.',
  },

  reedrelay: {
    overview: [
      'Reed röle, cam bir tüpe kapatılmış iki esnek ferromanyetik dilden (reed) ve tüpün çevresine sarılmış bir bobinden oluşan küçük bir röledir. Bobin akım taşıyınca dillerin uçları zıt kutuplar gibi mıknatıslanır ve birbirine yapışır; akım kesilince yay etkisiyle ayrılır. Kontaklar soy gazla dolu tüpte olduğundan oksitlenmez; milyarlarca çevrim çalışabilir.',
      'Bobin akımı çok küçüktür (5 V’ta ~10 mA), bu yüzden mikrodenetleyici pini doğrudan sürebilir; ancak bobin kesilirken ters gerilim (flyback) üretir. Bazı modellerde koruma diyotu içeridedir; bu durumda bobin polariteli olur ve ters bağlanırsa diyot iletime geçip kısa devre yapar. Bu parça SIL-4 kılıflı (tek sıra, 2,54 mm), 1 Form A (NO) bir reed röledir: 1 ve 7 kontak, 2 ve 6 bobin.',
      'Kontaklar düşük akımlı sinyaller (0,5 A, 10 W) içindir; yüksek akım veya endüktif yük dilleri kaynatır. Hızlıdır (~0,5 ms çekme), sessizdir ve mekanik röleye göre yalıtımı yüksektir. Test cihazlarında, çoklayıcılarda, sinyal anahtarlamada kullanılır.',
    ],
    absmax: [
      ['Bobin gerilimi', '≤ 7,5 V (5 V model)'],
      ['Kontak anahtarlama gücü', '10 W / 10 VA'],
      ['Kontak akımı', '0,5 A anahtarlama, 1 A taşıma'],
      ['Kontak gerilimi', '100 V DC'],
      ['Bobin–kontak yalıtımı', '1,5 kV DC'],
    ],
    elec: [
      ['Bobin direnci', '25 °C', '450', '500', '550', 'Ω'],
      ['Bobin akımı', '5 V', '—', '10', '—', 'mA'],
      ['Çekme akımı', 'kontak kapanır', '—', '7,5', '—', 'mA'],
      ['Bırakma akımı', 'kontak açılır', '1', '1,5', '—', 'mA'],
      ['Kontak direnci', 'yeni', '—', '150', '200', 'mΩ'],
      ['Çekme süresi', 'anma gerilimi', '—', '0,3', '0,5', 'ms'],
    ],
    package: [
      ['Kılıf', 'SIL-4: 19,8 × 5 × 7,5 mm, 2,54 mm adım'],
      ['Uçlar', '1 kontak · 2 bobin + · 6 bobin − · 7 kontak (diyotlu sürüm polariteli)'],
    ],
    formulas: [
      { name: 'Bobin akımı', expr: 'I = V / Rbobin', note: '5 V / 500 Ω = 10 mA.' },
      { name: 'Çekme gerilimi', expr: 'Vçekme = Içekme · Rbobin', note: '7,5 mA · 500 Ω = 3,75 V.' },
      { name: 'Kontak gücü sınırı', expr: 'U · I ≤ 10 W', note: '24 V’ta en çok ~0,42 A.' },
    ],
    example: {
      title: 'Arduino pini reed röleyi sürebilir mi?',
      given: ['Pin: 5 V, en çok 20 mA (önerilen)', 'Bobin: 500 Ω', 'Pin iç direnci ≈ 25 Ω'],
      steps: [
        'Akım: 5 / (500 + 25) ≈ 9,5 mA < 20 mA.',
        'Bobin gerilimi: 9,5 mA · 500 Ω ≈ 4,76 V > 3,75 V (çekme): röle çeker.',
        'Kesilirken flyback için bobine ters paralel 1N4148 gerekir (diyotlu modelde içeride).',
      ],
      result: '≈ 9,5 mA ile doğrudan sürülür; diyot şart.',
    },
    test: [
      'Ohmmetreyle bobin (2–6): ~500 Ω. Kontak (1–7) açık devre.',
      'Bobine 5 V ver: tık sesi yoktur ama kontak 1–7 kısa devreye geçmeli.',
      'Bobinin yanına mıknatıs yaklaştır: kontak bobinsiz de kapanmalı (reed çalışıyor).',
    ],
    trouble: [
      ['Kontak kapalı kalıyor', 'Diller yüksek akım veya kapasitif ani akımla kaynamış. Seri direnç/akım sınırı ekle, röleyi değiştir.'],
      ['Yakındaki mıknatısla kendiliğinden çekiyor', 'Reed manyetik alana duyarlıdır; röleyi hoparlör, motor ve mıknatıslardan uzak tut veya ekranlı model kullan.'],
      ['Diyotlu modelde kaynak kısa devre', 'Bobin ters bağlı: diyot iletime geçti. 2 numaralı ucu +’ya bağla.'],
    ],
    equiv: [
      ['SRD-05VDC mekanik röle', '10 A anahtarlar; bobin ~70 mA, transistör ister.'],
      ['Fotomos (PhotoMOS) röle', 'Hareketli parça yok, LED ile sürülür; tutma direnci daha yüksek.'],
      ['Reed anahtar + mıknatıs', 'Bobinsiz; kapı/pencere sensörü.'],
    ],
    sim: 'Bobin 2–6 arası 500 Ω’dur; bobin akımı 7,5 mA’i aşınca kontak 1–7 kapanır (0,15 Ω), 1,5 mA’in altına inince açılır (histerezis). Diyotlu sürümde bobine ters paralel bir diyot eklenir; bobin ters beslenirse diyot iletir ve uyarı verilir. Kontaktan 0,5 A’den fazla akım geçince uyarı verilir. Çekme süresi, kontak sekmesi ve dış manyetik alan modellenmez.',
  },

  latchrelay: {
    overview: [
      'Mandallı (bistable, latching) röle, bobine kısa bir darbe verildiğinde konum değiştiren ve enerji kesildiğinde o konumda kalan bir röledir. İçindeki küçük kalıcı mıknatıs armatürü son konumunda tutar. Tek bobinli modelde polarite yönü belirler: Bobin+’ya + darbe kontağı SET (COM–NO), ters darbe RESET (COM–NC) yapar. Çift bobinli modellerde set ve reset ayrı sargılardır.',
      'Asıl avantajı enerji tasarrufudur: normal bir röle kapalı kaldığı sürece bobin akımı çeker (5 V’ta ~70 mA, 0,36 W); mandallı röle yalnız 10 – 20 ms’lik darbede enerji harcar. Pille çalışan sayaçlar, akıllı prizler, sulama vanaları ve güç kesildiğinde konumunu hatırlaması gereken devreler için idealdir.',
      'Tek bobinli sürüm için polariteyi değiştirebilen bir sürücü gerekir: H köprüsü (L9110, DRV8833) ya da iki GPIO pini ile bobinin iki ucunu sürmek. Darbe çok kısa (< 10 ms) olursa armatür tam yer değiştiremez; çok uzun olması ise boşa enerji harcar ve bobini ısıtır.',
    ],
    absmax: [
      ['Bobin gerilimi', '≤ 1,3 × anma (5 V modelde 6,5 V)'],
      ['Darbe süresi', '≥ 10 ms, sürekli enerji verilmemeli'],
      ['Kontak', '5 A / 250 V AC, 5 A / 30 V DC'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
    ],
    elec: [
      ['Bobin direnci', '25 °C', '—', '70', '—', 'Ω'],
      ['Set/Reset gerilimi', 'darbe', '3,75', '5', '6,5', 'V'],
      ['Darbe süresi', 'güvenli değişim', '10', '20', '100', 'ms'],
      ['Kontak direnci', 'yeni', '—', '50', '100', 'mΩ'],
      ['Darbe enerjisi', '5 V, 20 ms', '—', '7', '—', 'mJ'],
    ],
    package: [
      ['Gövde', '20 × 10 × 15 mm, PCB lehimleme'],
      ['Uçlar', 'COM, NO, NC, Bobin+, Bobin−'],
    ],
    formulas: [
      { name: 'Darbe akımı', expr: 'I = V / Rbobin', note: '5 V / 70 Ω ≈ 71 mA.' },
      { name: 'Darbe enerjisi', expr: 'E = V · I · t', note: 'Her konum değişiminde harcanan enerji.' },
      { name: 'Normal röleyle karşılaştırma', expr: 'Etasarruf = P · tkapalı − E', note: 'Uzun süre kapalı kalan röleler için çok büyük fark.' },
    ],
    example: {
      title: 'Günde iki kez anahtarlama: normal röle mi, mandallı mı?',
      given: ['Röle günde 12 saat kapalı (SET)', 'Normal röle: 5 V, 70 Ω sürekli', 'Mandallı: 5 V, 70 Ω, 20 ms darbe, günde 2 darbe'],
      steps: [
        'Normal röle gücü: 5² / 70 ≈ 0,357 W; 12 saat = 43 200 s → 0,357 · 43 200 ≈ 15 429 J.',
        'Mandallı darbe enerjisi: 5 · 0,0714 · 0,02 ≈ 7,14 mJ; günde 2 darbe ≈ 14,3 mJ.',
        'Oran: 15 429 / 0,0143 ≈ 1 080 000 kat daha az enerji.',
      ],
      result: 'Mandallı röle günde ~14 mJ, normal röle ~15,4 kJ harcar.',
    },
    test: [
      'Ohmmetreyle bobin: ~70 Ω. COM–NC veya COM–NO’dan biri kısa olmalı (son konum).',
      'Bobine 5 V darbe ver (Bobin+ = +): COM–NO kapanmalı; gerilimi kesince de kapalı kalmalı.',
      'Ters darbe ver: COM–NC’ye dönmeli.',
    ],
    trouble: [
      ['Röle konum değiştirmiyor', 'Darbe çok kısa (< 10 ms) veya sürücü akımı yetersiz (GPIO pini 70 mA veremez); H köprüsü kullan.'],
      ['Hep aynı yöne gidiyor', 'Polarite değişmiyor: tek bobinli modelde bobini ters yönde süren devre yok.'],
      ['Bobin ısınıyor', 'Darbe yerine sürekli gerilim verilmiş; kod darbeden sonra pinleri LOW yapmalı.'],
    ],
    equiv: [
      ['Çift bobinli mandallı röle', 'Set/reset ayrı bobinler; tek yönlü sürücü yeterli.'],
      ['Normal röle (SRD-05)', 'Sürekli akım çeker, enerji kesilince bırakır (güvenli konum).'],
      ['Darbe (impuls) rölesi, DIN', 'Her darbede konum değiştirir; aydınlatma kontrolünde.'],
    ],
    sim: 'Bobin Bobin+ – Bobin− arası 70 Ω’dur. Bobin akımı, 5 V / 70 Ω akımının 0,75 katını en az 10 ms aşarsa röle akım yönüne göre SET (COM–NO) ya da RESET (COM–NC) olur; konum kaydedilir ve enerji kesilince korunur. Kontak 0,05 Ω’dur. Bobine 2 s’den uzun gerilim verilince ve bobin gerilimi 7 V’u aşınca uyarı verir. Kalıcı mıknatıs gücü, kontak sekmesi ve çift bobinli sürüm modellenmez.',
  },

  relay4: {
    overview: [
      '4 kanallı röle kartı, dört adet 5 V SRD-05VDC röleyi, her biri için optokuplör, sürücü transistör, flyback diyotu ve durum LED’iyle tek bir kartta birleştirir. Arduino, ESP32 veya Raspberry Pi pinleriyle 230 V AC’ye kadar dört ayrı yük (lamba, pompa, fan, priz) kontrol edilir. Her kanalın çıkışında üç vidalı klemens vardır: NO (normalde açık), COM (ortak), NC (normalde kapalı).',
      'Girişler aktif düşüktür (low-level trigger): INx pini LOW yapılınca optokuplör LED’i yanar, transistör röle bobinini sürer, röle çeker. Bu yüzden kodda başlangıçta pinler önce HIGH yazılmalı; aksi hâlde açılışta tüm röleler bir an çeker. Bazı kartlarda jumper ile tetik seviyesi değiştirilebilir. VCC–JD-VCC jumper’ı çıkarılırsa röle bobinleri ayrı bir 5 V beslemeden beslenir ve kontrol tarafı tam yalıtılır.',
      'Her röle ~72 mA çeker; dört kanal birlikte ~0,3 A eder. Arduino’nun USB’den gelen 5 V’u buna yetse de motorlu yüklerde gürültü kartı sıfırlayabilir; harici besleme önerilir. Kontaklar 10 A / 250 V AC olarak işaretlidir, ama kart izleri ve klemensler pratikte 5 – 7 A ile sınırlıdır. 230 V tarafı açıkta olduğundan kart kapalı bir kutuya konmalıdır.',
    ],
    absmax: [
      ['VCC', '5 V ± %10'],
      ['IN girişleri', '0 – 5 V (3,3 V ile çoğu kart çalışır)'],
      ['Kontak', '10 A / 250 V AC, 10 A / 30 V DC (etiket); pratikte ≤ 7 A'],
      ['Yalıtım (bobin–kontak)', '1,5 kV AC'],
    ],
    elec: [
      ['Kanal başına bobin akımı', 'VCC = 5 V', '—', '72', '—', 'mA'],
      ['Toplam akım', '4 kanal çekili', '—', '290', '—', 'mA'],
      ['IN tetik seviyesi', 'aktif düşük', '—', '—', '1,5', 'V'],
      ['IN giriş akımı', 'LOW iken', '—', '2', '4', 'mA'],
      ['Röle çekme süresi', '5 V', '—', '10', '15', 'ms'],
      ['Kontak direnci', 'yeni', '—', '50', '100', 'mΩ'],
    ],
    package: [
      ['Kart', '75 × 55 × 19 mm, 4 × M3 delik'],
      ['Kontrol başlığı', 'GND, IN1, IN2, IN3, IN4, VCC (2,54 mm erkek pin)'],
      ['Çıkışlar', 'Her kanalda NO / COM / NC vidalı klemens (5 mm)'],
      ['Ek', 'JD-VCC–VCC jumper’ı, kanal başına kırmızı LED, PC817 optokuplör'],
    ],
    formulas: [
      { name: 'Toplam besleme akımı', expr: 'Itoplam = n · Ibobin + n · ILED', note: '4 · 72 mA ≈ 290 mA.' },
      { name: 'Kontak yük akımı', expr: 'I = P / U', note: 'Endüktif yükte kalkış akımını da hesaba kat.' },
    ],
    example: {
      title: 'USB beslemeli Arduino dört röleyi taşır mı?',
      given: ['USB 5 V, en çok 500 mA', 'Arduino kendi tüketimi ≈ 50 mA', 'Röle başına 72 mA'],
      steps: [
        'Dört röle: 4 · 72 = 288 mA.',
        'Toplam: 288 + 50 = 338 mA < 500 mA.',
        'Pay 162 mA; sensörler ve modüller eklenirse sınır aşılır, harici 5 V gerekir.',
      ],
      result: '≈ 338 mA; sınırda değil ama harici besleme daha güvenli.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: dört kanalı sırayla aç/kapat (aktif düşük)',
      src: '// IN1..IN4 → pin 4..7, VCC → 5V, GND → GND\nconst int RELAY[4] = {4, 5, 6, 7};\n\nvoid setup() {\n  for (int i = 0; i < 4; i++) {\n    pinMode(RELAY[i], OUTPUT);\n    digitalWrite(RELAY[i], HIGH);   // HIGH = röle bırakık (aktif düşük kart)\n  }\n}\n\nvoid loop() {\n  for (int i = 0; i < 4; i++) {\n    digitalWrite(RELAY[i], LOW);    // kanal çeker: COM–NO kapanır\n    delay(1000);\n    digitalWrite(RELAY[i], HIGH);   // bırakır: COM–NC kapanır\n  }\n}',
    },
    test: [
      'Yalnız VCC ve GND bağla: hiçbir LED yanmamalı (IN’ler boşta HIGH).',
      'IN1’i bir telle GND’ye değdir: LED1 yanmalı, röle tıklamalı, COM1–NO1 ohmmetrede kısa olmalı.',
      'Simülatörde koddaki pinleri sırayla LOW yap: ilgili kanalın LED’i ve yükü açılmalı.',
    ],
    trouble: [
      ['Açılışta tüm röleler bir an çekiyor', 'Pinler pinMode sonrasında LOW başlıyor. pinMode’dan hemen sonra digitalWrite(pin, HIGH) yaz.'],
      ['LED yanıyor ama röle çekmiyor', 'JD-VCC jumper’ı takılı değil ya da besleme akımı yetmiyor.'],
      ['Röle çekince Arduino sıfırlanıyor', 'Bobin akımı 5 V’u çöktürüyor veya yükün paraziti. Jumper’ı çıkarıp röleleri ayrı 5 V ile besle; endüktif yüke RC söndürücü koy.'],
      ['3,3 V kart (ESP32) röleyi kapatamıyor', 'HIGH = 3,3 V optokuplör LED’ini tam söndürmüyor; JD-VCC ayrı besleme ve VCC = 3,3 V kullan.'],
    ],
    equiv: [
      ['1 kanallı röle modülü', 'Tek yük için aynı devre.'],
      ['SSR modülü (4 kanal)', 'Sessiz, ark yok; yalnız AC yük, sızıntı akımı var.'],
      ['ULN2803 + çıplak röleler', 'Kendi kartını tasarlarken daha kompakt.'],
    ],
    sim: 'Kontrol tarafı VCC–GND arası, çekili her röle için 69 Ω’luk yük (5 V’ta 72 mA) olarak modellenir. Her kanal INx pininin dijital seviyesini (karttan sürülüyorsa o seviye, değilse gerilim eşikleri) okur; düşük tetikte LOW, yüksek tetikte HIGH ile ve VCC 3,5 V’un üstündeyse röle çeker: COM–NO 0,05 Ω, COM–NC açık. IN girişleri 1 kΩ ile VCC’ye çekilidir (boşta bırakılınca röle çekmez). VCC 4,5 V’un altına inince ve kontaklarda şebeke gerilimi olunca uyarı verir. Optokuplör akımı, çekme süresi, kontak sekmesi ve JD-VCC ayrı beslemesi modellenmez.',
  },

  estop: {
    overview: [
      'Acil stop butonu, makinelerde tehlike anında enerjiyi kesmek için kullanılan, kırmızı mantar başlıklı ve sarı zeminli bir butondur. Basıldığında mekanik olarak kilitlenir (basılı kalır); yeniden çalışma için başlığı saat yönünde çevirmek veya çekmek gerekir. Böylece biri makineyi durdurduysa, aynı kişi kilidi açmadan makine yeniden çalışamaz.',
      'Kontak bloğunda zorunlu açılan (positive opening) bir NC kontak bulunur: kontak bir yayla değil, butonun mekanik itmesiyle açılır, yani kaynamış kontak bile zorla ayrılır. Bu parçada 11–12 NC (güvenlik devresi) ve 13–14 NO (PLC’ye “acil stop basıldı” sinyali) vardır. Standart: IEC 60947-5-5, ISO 13850.',
      'Acil stop bir yazılım girişi olarak değil, doğrudan güç devresini kesecek biçimde (kontaktör bobini veya güvenlik rölesi) bağlanmalıdır. Arduino projelerinde de motor sürücüsünün beslemesi NC kontak üzerinden geçirilir; aynı anda NO kontak bir pine bağlanarak program durumdan haberdar edilir.',
    ],
    absmax: [
      ['Kontak', '10 A termik, AC-15: 6 A / 230 V'],
      ['Yalıtım gerilimi', '600 V'],
      ['Mekanik ömür', '≈ 100 000 çevrim'],
      ['Koruma', 'IP65 (ön yüz)'],
    ],
    elec: [
      ['Kontak akımı', 'AC-15, 230 V', '—', '—', '6', 'A'],
      ['Kontak direnci', 'yeni', '—', '10', '50', 'mΩ'],
      ['Basma kuvveti', 'kilitlenme', '—', '20', '—', 'N'],
      ['Montaj deliği', 'pano', '—', '22,5', '—', 'mm'],
    ],
    package: [
      ['Başlık', 'Ø40 mm kırmızı mantar, döndürmeli kilit açma'],
      ['Gövde', 'Ø22 mm pano deliğine, sarı acil stop etiketi (Ø60 mm)'],
      ['Kontak bloğu', '11–12 NC (zorunlu açılan), 13–14 NO'],
    ],
    formulas: [
      { name: 'Kontaktör bobin akımı', expr: 'I = S / U', note: 'NC kontak bobin akımını taşır; 7,5 VA / 230 V ≈ 33 mA.' },
      { name: 'Kontak düşümü', expr: 'ΔU = I · Rkontak', note: 'Bobin devresinde ihmal edilebilir.' },
    ],
    example: {
      title: 'Acil stopla 4 kW motorun durdurulması',
      given: ['Kontaktör bobini: 230 V, 7,5 VA', 'Acil stop NC: 11–12, 6 A AC-15', 'Motor: 7,8 A (kontaktör ana kontaklarında)'],
      steps: [
        'NC kontaktan geçen akım: 7,5 / 230 ≈ 0,033 A = 33 mA.',
        '33 mA ≪ 6 A: kontak rahat yeter; motor akımı (7,8 A) acil stoptan geçmez.',
        'Butona basınca bobin düşer, kontaktör 4 – 20 ms içinde motoru keser.',
      ],
      result: 'Acil stop yalnız 33 mA bobin akımını keser; motor kontaktörle durur.',
    },
    test: [
      'Bırakık durumda 11–12 kısa, 13–14 açık olmalı.',
      'Bas: buton kilitlenmeli, 11–12 açık, 13–14 kısa olmalı.',
      'Başlığı çevirerek aç: kontaklar ilk duruma dönmeli.',
    ],
    trouble: [
      ['Basılınca makine durmuyor', 'NC yerine NO kontak bağlanmış veya acil stop yalnız yazılıma bağlı. Güç devresini doğrudan kessin.'],
      ['Buton kilitlenmiyor', 'Mekanizma kırık; acil stop olarak kullanılamaz, değiştir.'],
      ['Ara sıra makine duruyor', 'Kontak bloğu gevşek veya titreşimde açılıyor; bloğu yeniden kilitle.'],
    ],
    equiv: [
      ['Mantar buton (kilitsiz)', 'Basınca geri döner; acil stop yerine kullanılamaz.'],
      ['Güvenlik rölesi + çift kanallı acil stop', 'Kablo kopuğu ve kaynağı da algılar (PL d/e).'],
      ['Anahtarlı acil stop', 'Kilidi yalnız anahtarla açılır.'],
    ],
    sim: 'Dört uç iki ayrı kontak oluşturur: 11–12 bırakıkken 1 mΩ, basılıyken açık; 13–14 tersi. Basma durumu kilitlidir (toggle), tekrar tıklayınca başlık çevrilip açılmış sayılır. Kontaklarda şebeke gerilimi varsa güvenlik uyarısı verir. Zorunlu açılma mekaniği, kontak sekmesi ve çift kanal izleme modellenmez.',
  },

  floatswitch: {
    overview: [
      'Şamandıra anahtarı, bir su deposunda veya akvaryumda sıvı seviyesini algılayan basit bir sensördür. Plastik bir gövdenin içinde bir reed anahtar, çevresindeki yüzer halkada ise kalıcı bir mıknatıs vardır. Su yükseldikçe halka gövde boyunca yukarı kayar; mıknatıs reed anahtarın hizasına gelince kontak durumunu değiştirir.',
      'Halka ters takılarak (şamandıra baş aşağı çevrilerek) aynı sensör NO veya NC olarak kullanılabilir: NO montajda su gelince kontak kapanır (taşma alarmı), NC montajda su gelince açılır (pompanın kuru çalışmasını önleme). Gövde yatay veya dikey monte edilen modelleri vardır; bu parça M10 dişli, dikey yan/üst montajlı polipropilen tiptir.',
      'Reed kontak en çok 0,5 A ve 10 W anahtarlar; pompa ve vana gibi yükleri doğrudan değil, bir röle veya MOSFET üzerinden sürmek gerekir. Mikrodenetleyiciye bağlarken bir uç GND’ye, diğeri INPUT_PULLUP pinine bağlanır; kontak kapanınca pin LOW okunur.',
    ],
    absmax: [
      ['Kontak gücü', '10 W'],
      ['Kontak akımı', '0,5 A'],
      ['Kontak gerilimi', '100 V DC'],
      ['Sıvı sıcaklığı', '−10 … +85 °C (PP gövde)'],
    ],
    elec: [
      ['Kontak direnci', 'kapalı', '—', '0,2', '—', 'Ω'],
      ['Anahtarlama akımı', '10 W sınırında', '—', '—', '0,5', 'A'],
      ['Yalıtım direnci', '100 V DC', '100', '—', '—', 'MΩ'],
      ['Şamandıra yolu', 'açık–kapalı geçişi', '—', '8', '—', 'mm'],
    ],
    package: [
      ['Gövde', 'Polipropilen, 52 mm boy, M10 dişli, 2 somun + conta'],
      ['Şamandıra', 'Ø24 mm halka, içinde mıknatıs'],
      ['Kablo', '2 damar, ~35 cm'],
    ],
    formulas: [
      { name: 'Kontak gücü sınırı', expr: 'U · I ≤ 10 W', note: '12 V’ta en çok ~0,83 A, ama akım sınırı 0,5 A.' },
      { name: 'Pull-up akımı', expr: 'I = VCC / Rpullup', note: '5 V / 35 kΩ ≈ 0,14 mA (INPUT_PULLUP).' },
    ],
    example: {
      title: '12 V pompayı doğrudan sürebilir mi?',
      given: ['Pompa: 12 V, 4,8 W', 'Kontak: 0,5 A, 10 W'],
      steps: [
        'Pompa akımı: 4,8 / 12 = 0,4 A < 0,5 A.',
        'Güç: 12 · 0,4 = 4,8 W < 10 W.',
        'Ama motorun kalkış akımı 3 – 5 kat (1,2 – 2 A) olur: reed kontak kaynar. Röle veya MOSFET kullan.',
      ],
      result: 'Kâğıt üstünde sınırda uygun; kalkış akımı nedeniyle röleyle sürmek gerekir.',
    },
    test: [
      'Şamandırayı elle yukarı it: ohmmetrede kontak durumu değişmeli.',
      'Halkayı ters çevir: davranış tersine dönmeli (NO ↔ NC).',
      'Simülatörde suyu ver (tıkla): NO montajda 1–2 iletime geçmeli.',
    ],
    trouble: [
      ['Kontak hiç değişmiyor', 'Şamandıra kir veya kireçle sıkışmış ya da reed kontak kaynamış.'],
      ['Ters çalışıyor', 'Halka ters takılı; çıkarıp çevirerek tak.'],
      ['Dalgalanmada sürekli açıp kapanıyor', 'Yazılımda gecikme (debounce) ekle veya iki şamandıralı (alt–üst) histerezis kullan.'],
    ],
    equiv: [
      ['Kapasitif seviye sensörü', 'Hareketli parça yok, kabın dışından algılar.'],
      ['Ultrasonik mesafe sensörü', 'Seviyeyi sürekli ölçer.'],
      ['Elektrotlu iletkenlik sondası', 'Ucuz; suyu elektrolizle kirletir, elektrotlar paslanır.'],
    ],
    sim: 'İki uç arasındaki reed kontak, NO montajda su varken, NC montajda su yokken 0,2 Ω, diğer durumlarda açıktır. Su durumu tıklama ile değiştirilir ve görselde şamandıra halkası yükselir. Kontak akımı 0,5 A’i geçince uyarı verir. Dalgalanma, mıknatıs histerezisi ve sıvı yoğunluğu modellenmez.',
  },

  xt60: {
    overview: [
      'XT60, drone, RC model ve elektrikli bisiklet pillerinde kullanılan sarı naylon gövdeli, iki pimli bir güç konnektörüdür. 3,5 mm altın kaplı pirinç pimler yaylı soketlere oturur; sürekli 30 A, kısa sürede 60 A taşır. Gövdenin bir köşesi pahlı olduğundan ters takılamaz; pahlı tarafta − (negatif) bulunur.',
      'Pil tarafında dişi konnektör (soketler gövde içinde, korumalı), cihaz tarafında erkek konnektör (pimler açıkta) kullanılır; böylece pil cebinde iki kutbu yanlışlıkla kısa devre olmaz. Kablolar 12 AWG silikon kablo olup lehimle bağlanır; lehim kaplarının üstüne ısıyla daralan makaron geçirilir.',
      'Yük altında ayırmak kontaklar arasında kıvılcım (ark) oluşturur; pimler zamanla kararır ve temas direnci artar. Büyük kondansatörlü ESC’lerde takarken de ani akım kıvılcımı olur; XT60-AS (anti-spark) sürümü bu sorunu dirençli öncü pimle çözer.',
    ],
    test: [
      'Konnektörü tak ve ohmmetreyle A+ – B+ arasını ölç: ~0 Ω (birkaç mΩ) olmalı.',
      'Yük altında (10 A) iki taraftaki gerilim farkı < 20 mV olmalı.',
      'Simülatörde 20 A yükte konnektörü ayır: olay günlüğünde kıvılcım uyarısı çıkmalı.',
    ],
    trouble: [
      ['Konnektör ısınıyor', 'Lehim soğuk veya pimler aşınmış; temas direnci artmış. Lehimi yenile, konnektörü değiştir.'],
      ['Takarken kıvılcım', 'ESC kondansatörlerinin ani dolma akımı; anti-spark sürüm veya ön şarj direnci kullan.'],
      ['Gevşek oturuyor', 'Dişi soket yayı genişlemiş; tornavidayla hafifçe sıkıştır ya da değiştir.'],
    ],
    equiv: [
      ['XT30', 'Daha küçük, 15 A; küçük droneler.'],
      ['XT90', '40 A sürekli, büyük piller.'],
      ['Deans (T-plug)', 'Eski standart, benzer akım; ters takma riski var.'],
    ],
    package: [
      ['Gövde', '15,5 × 8 × 16 mm sarı naylon (PA), 120 °C'],
      ['Pim', 'Ø3,5 mm altın kaplı pirinç'],
      ['Kablo', '12 AWG silikon (bu çiftte A uçları bir taraf, B uçları diğer taraf)'],
    ],
    specsMore: [
      ['Sürekli akım', '30 A'],
      ['Kısa süreli akım', '60 A'],
      ['Temas direnci', '≈ 0,5 – 1 mΩ'],
      ['Takma ömrü', '≈ 1000 çevrim'],
    ],
    sim: 'Takılıyken her kutup 1 mΩ direnç (A+ – B+, A− – B−), ayrılınca yalıtkandır. 30 A’i aşan akımda ısınma uyarısı verir; 5 A’den fazla akım varken ayrılırsa olay günlüğüne kıvılcım yazar. Görselde erkek yarım ayrılınca kayar. Ani akım kıvılcımı, pim aşınması ve sıcaklık modellenmez.',
  },

  jstxh: {
    overview: [
      'JST-XH, Japon JST firmasının 2,50 mm adımlı tel–kart konnektör ailesidir. Beyaz bir başlık (header) karta lehimlenir; karşılığı olan kilitli yuvaya (housing) krimp pinli kablolar takılır. Lityum pil balans uçları, 3D yazıcı motorları ve sensörler, fanlar ve küçük modüllerin besleme kablolarında çok yaygındır.',
      'Başlığın bir yüzündeki kılavuz yuvalar ve yuvanın sırtındaki çıkıntı, konnektörün ters takılmasını engeller. Yuvanın üstündeki tırnak, başlığa yerleşince hafif bir kilit sağlar; çıkarırken kablodan değil yuvadan çekilmelidir. 2 – 16 pin arası sürümleri vardır; bu parça 2 pinlidir.',
      'Pin başına 3 A ve 250 V anma değerine sahiptir, ancak bu akım 22 AWG kablo ile geçerlidir; yaygın 26 AWG kablolarda pratik sınır 1 – 2 A’dir. Pinler kablo ucuna özel bir krimp pensesiyle sıkıştırılır; pensesiz lehimlemek pinin yuvaya oturmasını bozar.',
    ],
    test: [
      'Takılıyken 1–K1 ve 2–K2 arası ~30 mΩ (ölçü aletinde ~0 Ω), 1–2 arası açık olmalı.',
      'Kabloyu hafifçe çekerek ölçümü tekrarla: değer değişiyorsa krimp gevşek.',
      'Simülatörde 6 A geçir: ısınma uyarısı çıkmalı.',
    ],
    trouble: [
      ['Bağlantı kesik kesik', 'Krimp gevşek veya pin yuvaya tam oturmamış (kilit dili kalkmış).'],
      ['Konnektör eriyip sararmış', 'Akım 3 A sınırını aşmış ya da ince kablo. Daha büyük konnektöre (VH, XT30) geç.'],
      ['Ters takılmış', 'Kılavuz kırılmış veya başlık ters lehimlenmiş; polarite kartta 1 işaretiyle kontrol et.'],
    ],
    equiv: [
      ['JST-PH (2,0 mm)', 'Daha küçük, 2 A; LiPo tek hücre pilleri.'],
      ['Dupont (2,54 mm)', 'Kilitsiz, breadboard ve prototip.'],
      ['Molex KK 254', 'Benzer boyut, sürtmeli kilit.'],
    ],
    package: [
      ['Başlık', 'B2B-XH-A: 2 pin, 2,50 mm adım, 7,4 × 5,75 × 7 mm'],
      ['Yuva', 'XHP-2 + SXH-001T krimp pin'],
      ['Kablo', '26 – 22 AWG'],
    ],
    specsMore: [
      ['Akım', '3 A (22 AWG)'],
      ['Gerilim', '250 V'],
      ['Temas direnci', '≤ 10 mΩ (model: 30 mΩ pin + krimp)'],
      ['Takma ömrü', '≈ 30 çevrim'],
    ],
    sim: 'Takılıyken her pin 0,03 Ω direnç (1–K1, 2–K2), ayrılınca yalıtkandır. 3 A’i aşan akımda ısınma uyarısı verir; 1 A’den fazla akım varken ayrılırsa kıvılcım olayı yazar. Görselde yuva yukarı kalkar. Krimp kalitesi ve kablo kesiti modellenmez.',
  },
};
