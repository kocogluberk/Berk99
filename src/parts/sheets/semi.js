// Ayrıntılı teknik bilgi kartı içerikleri (semi). Biçim: ./index.js başındaki açıklama.
export const MORE = {
  diode: {
    overview: [
      'Doğrultma diyotu, akımın yalnızca anottan katoda akmasına izin veren tek yönlü bir vanadır. Şebeke trafosundan gelen AC’yi DC’ye çevirmek, pil ters takıldığında devreyi korumak, röle ve motor bobinlerinin kapanırken ürettiği ters gerilimi söndürmek (serbest geçiş, flyback) ve iki kaynağı birbirinden ayırmak (OR-lama) en yaygın görevleridir.',
      'Simülatördeki üç model farklı işler içindir. 1N4007 (DO-41), 1 A ortalama akım ve 1000 V ters gerilimle genel amaçlı doğrultucudur; yavaştır (ters toparlanma ≈ 2 µs), bu yüzden yalnız 50/60 Hz için uygundur. 1N5408 (DO-201AD) aynı ailenin 3 A’lik büyük kardeşidir. 1N4148 (DO-35) ise 4 ns’lik ters toparlanması ve ≈ 4 pF eklem kapasitesiyle sinyal diyotudur: mantık kapıları, kırpıcılar, kHz–MHz anahtarlama ve küçük akımlı korumalar içindir, güç doğrultmak için değil.',
      'İleri gerilim sabit değildir: akım arttıkça logaritmik olarak büyür (1N4007’de 10 mA’de ≈ 0,65 V, 1 A’de ≈ 0,9 – 1,1 V) ve sıcaklık her °C için ≈ 2 mV düşürür. Diyotta harcanan güç P ≈ Vf · Iort’tur; 1 A’de 1N4007 yaklaşık 1 W ısıtır ve bacaklarından soğutulur.',
    ],
    specsMore: [
      ['Ters toparlanma (trr)', '1N4148: 4 ns · 1N4007/1N5408: ≈ 2 µs'],
      ['Tepe darbe akımı (IFSM)', '1N4148: 4 A (1 µs), 1 A (1 s) · 1N4007: 30 A · 1N5408: 200 A (8,3 ms yarım sinüs)'],
    ],
    absmax: [
      ['Tekrarlı ters tepe gerilimi (VRRM)', '1N4007 / 1N5408: 1000 V · 1N4148: 100 V'],
      ['Ortalama ileri akım (IF(AV))', '1N4007: 1 A · 1N5408: 3 A · 1N4148: 200 mA'],
      ['Tek darbe akımı (IFSM, yarım sinüs 8,3 ms)', '1N4007: 30 A · 1N5408: 200 A'],
      ['Eklem sıcaklığı', '1N4007: −50 … +150 °C · 1N4148: en çok 175 °C'],
    ],
    elec: [
      ['İleri gerilim (1N4007)', 'IF = 1 A', '—', '≈ 0,93', '1,1', 'V'],
      ['İleri gerilim (1N4148)', 'IF = 10 mA', '—', '≈ 0,72', '1,0', 'V'],
      ['İleri gerilim (1N5408)', 'IF = 3 A', '—', '≈ 0,95', '1,2', 'V'],
      ['Ters kaçak akım (1N4007)', 'VR = 1000 V, 25 °C', '—', '—', '5', 'µA'],
      ['Ters kaçak akım (1N4148)', 'VR = 20 V, 25 °C', '—', '—', '25', 'nA'],
      ['Eklem kapasitesi', 'VR = 4 V', '—', '1N4148: 4 · 1N4007: 15', '—', 'pF'],
      ['Vf sıcaklık katsayısı', 'sabit akım', '—', '≈ −2', '—', 'mV/°C'],
    ],
    package: [
      ['1N4148', 'DO-35 cam, Ø1,9 × 4 mm; siyah bant katot'],
      ['1N4007', 'DO-41 plastik, Ø2,7 × 5,2 mm; gri/beyaz bant katot'],
      ['1N5408', 'DO-201AD, Ø5,3 × 9,5 mm; bacak Ø1,3 mm (breadboard’a zor girer)'],
    ],
    formulas: [
      { name: 'Diyot denklemi (Shockley)', expr: 'I = Is · (e^(V / (n·VT)) − 1),  VT ≈ 25,9 mV (25 °C)', note: 'Akım 10 kat artınca Vf yaklaşık n · 60 mV artar.' },
      { name: 'Harcanan güç', expr: 'P ≈ Vf · Iort', note: 'Doğrultucuda ortalama akımla hesaplanır.' },
      { name: 'Yarım dalga çıkışı (kondansatörlü)', expr: 'Vtepe = √2 · VRMS − Vf   ·   ΔV ≈ Iyük / (f · C)', note: 'Ortalama çıkış ≈ Vtepe − ΔV / 2.' },
      { name: 'Ters tepe gerilimi (yarım dalga + C)', expr: 'PIV ≈ 2 · √2 · VRMS', note: 'Kondansatör dolu iken diyot hem kaynağın negatif tepesini hem kondansatör gerilimini görür.' },
    ],
    example: {
      title: '12 V trafo ile yarım dalga doğrultucu',
      given: ['Trafo çıkışı: 12 V RMS, 50 Hz', 'Diyot: 1N4007 (Vf ≈ 0,9 V)', 'Filtre: 1000 µF', 'Yük akımı: 100 mA'],
      steps: [
        'Tepe gerilimi: 12 · √2 ≈ 16,97 V; diyot düşümü çıkınca kondansatör ≈ 16,07 V’a dolar.',
        'Dalgalanma: ΔV ≈ I / (f · C) = 0,1 / (50 · 0,001) = 2,0 V (yarım dalgada her periyotta bir dolum).',
        'Ortalama çıkış ≈ 16,07 − 2,0 / 2 ≈ 15,07 V.',
        'Diyotun ters tepe gerilimi ≈ 16,97 + 16,07 ≈ 33 V; 1N4007’nin 1000 V’u fazlasıyla yeterli. Ortalama akım 0,1 A, 1 A sınırının çok altında.',
      ],
      result: 'Çıkış ≈ 15 V DC, 2 V tepeden tepeye dalgalanma; daha düz çıkış için tam dalga (köprü) ya da daha büyük C.',
    },
    test: [
      'Multimetreyi diyot (→|) kademesine al; kırmızı prob anoda, siyah prob banta (katot) değsin.',
      'Sağlam silisyum diyot 0,5 – 0,7 V okutur (1N4148 ≈ 0,6 V, 1N4007 ≈ 0,55 V).',
      'Probları ters çevir: ekranda OL (açık devre) görünmeli.',
      'İki yönde de ≈ 0 V okunuyorsa diyot kısa devre, iki yönde de OL ise kopuktur. Devre içinde ölçerken paralel yollar sonucu bozar; bir bacağı sök.',
    ],
    trouble: [
      ['Devre hiç çalışmıyor', 'Diyot ters takılmış: bantlı uç (katot) akımın çıktığı tarafa, yani daha düşük gerilime bakmalı.'],
      ['Diyot çok ısınıyor', 'Ortalama akım sınırına yakın: P ≈ Vf · I hesapla; 1N4007 yerine 1N5408 ya da Schottky kullan.'],
      ['Yüksek frekansta doğrultma bozuk, diyot ısınıyor', '1N4007 kHz üstünde ters toparlanma yüzünden ters yönde de akım geçirir; hızlı (UF4007) ya da Schottky diyot seç.'],
      ['Röleyi kapatınca transistör bozuldu', 'Bobine ters paralel serbest geçiş diyotu yok: katot +V tarafına gelecek şekilde 1N4007 ekle.'],
      ['Ters polarite korumalı devrede gerilim düşük', 'Seri diyot ≈ 0,7 – 1 V düşürür; düşük kayıp için Schottky ya da P-MOSFET ile koruma yap.'],
    ],
    equiv: [
      ['1N4001 … 1N4006', 'Aynı 1 A aile, yalnız VRRM farklı (50 … 800 V); 1N4007 hepsinin yerine geçer.'],
      ['UF4007 / FR107', '1 A 1000 V ama hızlı (50 – 500 ns): anahtarlamalı kaynak ve flyback için.'],
      ['1N914 / 1N4448', '1N4148’in neredeyse aynısı küçük sinyal diyotları.'],
      ['1N5819 (Schottky)', 'Daha düşük Vf (≈ 0,3 – 0,45 V), çok hızlı; ama yalnız 40 V ve kaçak akımı büyük.'],
    ],
    sim: 'Simülatör diyotu Shockley denklemiyle (model Vf’sinden üretilen Is ve n ile) Newton yöntemiyle çözer; ileri gerilim akımla logaritmik artar. Akım modelin sınırını (1N4007: 1 A, 1N4148: 0,2 A, 1N5408: 3 A) aşarsa uyarı verir, ama parça yanmaz. Ters kırılma (VRRM), ters toparlanma süresi, eklem kapasitesi ve sıcaklık etkisi modellenmez: ters yönde yalnızca çok küçük bir kaçak akım geçer.',
  },

  schottky: {
    overview: [
      '1N5819, P-N eklemi yerine metal–yarı iletken (Schottky) eklemi kullanan 1 A’lik, 40 V’luk bir güç diyotudur. Bu eklemde azınlık taşıyıcı depolanmadığı için ters toparlanma neredeyse sıfırdır ve ileri gerilim silisyum diyotun yarısı kadardır. Bu iki özellik onu anahtarlamalı regülatörlerin (buck/boost) çıkış diyotu, güneş paneli–akü arasındaki geri akış engelleyicisi ve düşük gerilimli devrelerde ters polarite koruyucusu yapar.',
      'Düşük Vf’nin bedeli ters kaçak akımdır: 1N5819’un oda sıcaklığında 40 V’ta kaçak akımı 1 mA’e kadar çıkabilir ve sıcaklıkla her ≈ 10 °C’de iki katına yaklaşır. Bu yüzden µA seviyesinde akımla çalışan pil devrelerinde ya da 100 °C’ye yaklaşan ortamda dikkatle seçilmelidir. Ters gerilim sınırı da düşüktür: 1N5817 20 V, 1N5818 30 V, 1N5819 40 V’tur.',
      '3,3 V ya da 5 V gibi düşük gerilimlerde 0,4 V ile 0,8 V arasındaki fark çok şey değiştirir: 5 V’tan diyotla beslenen bir devre silisyumla ≈ 4,2 V, Schottky ile ≈ 4,6 V görür. Aynı akımda ısı da yaklaşık yarıya iner.',
    ],
    absmax: [
      ['Tekrarlı ters tepe gerilimi (VRRM)', '40 V'],
      ['Ortalama ileri akım (IF(AV))', '1 A'],
      ['Tek darbe akımı (IFSM, 8,3 ms yarım sinüs)', '25 A'],
      ['Eklem sıcaklığı', '−65 … +125 °C'],
    ],
    elec: [
      ['İleri gerilim', 'IF = 0,1 A', '—', '≈ 0,32', '—', 'V'],
      ['İleri gerilim', 'IF = 1 A', '—', '≈ 0,45', '0,6', 'V'],
      ['İleri gerilim', 'IF = 3 A', '—', '—', '0,9', 'V'],
      ['Ters kaçak akım', 'VR = 40 V, 25 °C', '—', '—', '1', 'mA'],
      ['Ters kaçak akım', 'VR = 40 V, 100 °C', '—', '—', '10', 'mA'],
      ['Eklem kapasitesi', 'VR = 4 V', '—', '≈ 110', '—', 'pF'],
    ],
    package: [
      ['Kılıf', 'DO-41, Ø2,7 × 5,2 mm; bant katot'],
      ['Bacak', 'Ø0,8 mm; breadboard’a doğrudan girer'],
    ],
    formulas: [
      { name: 'Harcanan güç', expr: 'P ≈ Vf · Iort', note: '1N5819’da 1 A’de ≈ 0,45 W (1N4007’de ≈ 0,9 W).' },
      { name: 'Kaçağın sıcaklıkla artışı', expr: 'IR(T) ≈ IR(25 °C) · 2^((T − 25) / 10)', note: 'Kaba kural; kesin değer için üretici eğrisine bak.' },
      { name: 'Geri akış engelleyicide kalan gerilim', expr: 'Vyük = Vkaynak − Vf', note: 'Düşük gerilimli kaynaklarda Vf farkı verimin büyük kısmını belirler.' },
    ],
    example: {
      title: 'Güneş paneli ile akü arasında geri akış diyotu',
      given: ['Panel: 6 V, en çok 300 mA', 'Seçenek A: 1N5819 (0,3 A’de Vf ≈ 0,35 V)', 'Seçenek B: 1N4007 (0,3 A’de Vf ≈ 0,85 V)'],
      steps: [
        'Schottky kaybı: P = 0,35 · 0,3 ≈ 0,105 W.',
        'Silisyum diyot kaybı: P = 0,85 · 0,3 ≈ 0,255 W; aküye 0,5 V daha düşük gerilim ulaşır.',
        'Geceleyin panel 0 V iken diyot ters kutuplanır; akü (≈ 4 V) üzerinden geçen kaçak 25 °C’de µA seviyesindedir, aküyü boşaltmaz.',
      ],
      result: '1N5819 ile kayıp ≈ 105 mW, aküye ≈ 0,5 V daha fazla gerilim ulaşır; panel yeterince güneş almadığında bu fark şarjın başlayıp başlamamasını belirler.',
    },
    test: [
      'Diyot kademesinde ileri yönde 0,15 – 0,3 V okunur (silisyumdan belirgin düşük).',
      'Ters yönde OL görünmeli. Bazı multimetreler büyük kaçak nedeniyle ters yönde yüksek bir değer gösterebilir; bu tek başına arıza değildir.',
      'Ω kademesinde ters yönde birkaç yüz Ω ya da daha az okunuyorsa diyot delinmiştir.',
    ],
    trouble: [
      ['Pil devresi kapalıyken bile boşalıyor', 'Schottky’nin ters kaçağı (sıcakken mA seviyesi) aküden akıyor olabilir; düşük kaçaklı Schottky ya da silisyum diyot seç.'],
      ['Diyot ters gerilimde ısınıp kısa devre oldu', 'Ters gerilim 40 V’u aşmış ya da sıcakta kaçak artıp ısıl kaçak başlamış; daha yüksek VRRM’li (ör. SS16, 60 V) diyot seç.'],
      ['Buck dönüştürücü verimi düşük', 'Çıkış diyotu silisyum ya da yavaş tip olabilir; Schottky kullan ve kısa, geniş yollarla bağla.'],
      ['Diyot 1 A altında bile çok ısınıyor', 'Ortam sıcak ya da bacaklar kısa kesilmiş; DO-41 ısıyı bacaklardan atar, bacakları en az 10 mm bırak.'],
    ],
    equiv: [
      ['1N5817 / 1N5818', 'Aynı aile, VRRM 20 V / 30 V; Vf biraz daha düşük.'],
      ['SS14 / SS34 (SMD)', '1 A / 3 A, 40 V Schottky, SMA/SMC yüzey montaj kılıfı.'],
      ['1N5822', '3 A, 40 V Schottky (DO-201AD); büyük akımlı regülatörler için.'],
      ['BAT85 / BAT43', 'Küçük sinyal Schottky (200 mA, 30 V); kırpma ve RF algılama için.'],
    ],
    sim: 'Simülatör 1N5819’u Shockley denklemiyle ve 0,1 A’de ≈ 0,35 V verecek parametrelerle modeller; doyma akımı büyük olduğu için ters yönde µA seviyesinde bir kaçak da görünür. Akım ve güç sınırı için uyarı ya da yanma yoktur, ters kırılma (40 V), eklem kapasitesi ve kaçağın sıcaklıkla artışı modellenmez.',
  },

  zener: {
    overview: [
      'Zener diyot, ters yönde belirli bir gerilimde (Vz) kontrollü biçimde iletime geçecek şekilde katkılanmış bir silisyum diyottur. Seri bir dirençle beslendiğinde Vz’yi oldukça sabit tutar; bu yüzden basit referans kaynağı, küçük akımlı regülatör, giriş koruması (bir pinin gerilimini sınırlamak) ve gerilim kaydırıcı olarak kullanılır. İleri yönde normal bir diyot gibi ≈ 0,7 V düşürür.',
      'Kartta seçilen 3,3 – 12 V değerleri, 0,5 W’lık BZX55 / 1N52xx ailesine karşılık gelir; Vz, 5 mA test akımında ve ±%5 toleransla verilir. 5 V’un altındaki zenerlerde kırılma yumuşaktır ve sıcaklık katsayısı negatiftir; 6 V üstündekilerde çığ etkisi baskındır ve katsayı pozitiftir. 5,1 – 5,6 V civarında iki etki birbirini dengeler ve en kararlı değerler elde edilir.',
      'Zener regülatör basittir ama verimsizdir: yük çekmese bile seri dirençten sürekli akım akar ve fazlası zenerde ısıya dönüşür. Birkaç on mA’den büyük yükler için 78xx, LM317 ya da TL431 gibi aktif regülatörler daha uygundur.',
    ],
    absmax: [
      ['Toplam güç (Ptot, 25 °C ortam)', '500 mW'],
      ['En büyük zener akımı (IZM)', '≈ Ptot / Vz (ör. 5,1 V için ≈ 95 mA)'],
      ['Eklem sıcaklığı', 'en çok 175 °C'],
    ],
    elec: [
      ['Zener gerilimi toleransı', 'IZ = 5 mA', '−5', '—', '+5', '%'],
      ['Dinamik direnç (5,1 V)', 'IZ = 5 mA', '—', '≈ 30', '60', 'Ω'],
      ['Dinamik direnç (3,3 V)', 'IZ = 5 mA', '—', '≈ 75', '95', 'Ω'],
      ['Diz akımı (regülasyon başlar)', '—', '≈ 1', '—', '—', 'mA'],
      ['İleri gerilim', 'IF = 100 mA', '—', '—', '1,0', 'V'],
    ],
    package: [
      ['Kılıf', 'DO-35 cam, Ø1,9 × 4 mm (1 W tipler DO-41)'],
      ['İşaret', 'Siyah bant katot; gövdede kod (ör. C5V1 = 5,1 V ±%5)'],
    ],
    formulas: [
      { name: 'Seri direnç', expr: 'R = (Vgiriş,min − Vz) / (Iyük,max + Iz,min)', note: 'Iz,min ≈ 5 mA alınır; en kötü durum en düşük giriş ve en büyük yük.' },
      { name: 'Zener gücü (yük yokken)', expr: 'Pz = Vz · (Vgiriş,max − Vz) / R', note: 'Yük kalkınca tüm akım zenerden akar; Ptot’un yarısının altında kalsın.' },
      { name: 'Çıkış değişimi', expr: 'ΔVçıkış ≈ ΔIz · rz', note: 'rz dinamik direnç; düşük gerilimli zenerlerde büyüktür.' },
      { name: 'Direnç gücü', expr: 'PR = (Vgiriş − Vz)² / R', note: '' },
    ],
    example: {
      title: '9 V pilden 5,1 V referans',
      given: ['Giriş: 9 V', 'Zener: 5,1 V, 0,5 W', 'Yük akımı: 0 – 10 mA', 'Zener’de en az 5 mA kalsın'],
      steps: [
        'Gereken toplam akım: 10 + 5 = 15 mA → R = (9 − 5,1) / 0,015 = 260 Ω.',
        'Biraz pay için E24’ten 240 Ω seçilir: I = 3,9 / 240 ≈ 16,25 mA; tam yükte zenerde 6,25 mA kalır.',
        'Yük yokken zener gücü: 5,1 · 0,01625 ≈ 0,083 W (0,5 W’ın altında, rahat).',
        'Direnç gücü: 3,9 · 0,01625 ≈ 0,063 W; 1/4 W direnç yeterli.',
      ],
      result: 'R = 240 Ω → çıkış ≈ 5,1 V, zener gücü en çok ≈ 83 mW',
    },
    test: [
      'Diyot kademesinde ileri yönde 0,6 – 0,7 V, ters yönde OL okunur (multimetre zener gerilimine ulaşamaz).',
      'Gerçek Vz’yi ölçmek için: Vz’den en az 3 V yüksek bir kaynak, 1 kΩ seri direnç ve ters bağlı zener kur.',
      'Zenerin uçlarındaki gerilim nominal değerin ±%5’i içinde olmalı (5,1 V → 4,85 – 5,36 V).',
      'Gerilim çok düşükse ya da 0 V ise zener kısa devre olmuştur (aşırı güçte zenerler genellikle kısa devre bozulur).',
    ],
    trouble: [
      ['Çıkış Vz’den belirgin düşük', 'Seri direnç büyük, zener diz akımının altında kalıyor; yük akımı artınca R’yi küçült.'],
      ['Zener çok ısınıyor', 'Yük yokken tüm akım zenerden geçiyor: Pz = Vz · I hesapla, R’yi büyüt ya da 1 W zener kullan.'],
      ['Çıkış ≈ 0,7 V', 'Zener ileri yönde takılmış; bantlı uç (katot) + tarafa bağlanmalı.'],
      ['Çıkış sıcaklıkla kayıyor', 'Düşük Vz’li zenerlerin sıcaklık katsayısı büyüktür; 5,6 V civarı ya da TL431 kullan.'],
      ['Yük değişince çıkış birkaç yüz mV oynuyor', 'Dinamik direnç etkisi; zeneri tampon transistörle (emiter izleyici) güçlendir ya da regülatör entegresi kullan.'],
    ],
    equiv: [
      ['1N4728 … 1N4742 (1 W)', 'Aynı gerilimler, iki kat güç; DO-41 kılıf.'],
      ['TL431', 'Ayarlanabilir hassas referans (2,5 – 36 V), çok düşük dinamik direnç.'],
      ['LM4040 / LM336', 'Hassas iki uçlu referans diyotları (±%0,1 – 1).'],
      ['78L05 / AMS1117', 'Daha büyük yük akımı ve daha iyi regülasyon gerekiyorsa.'],
    ],
    sim: 'Simülatör zeneri ileri yönde normal diyot, ters yönde Vz’de üstel kırılma olarak modeller (5 mA’de tam Vz). Kırılma gerçekten daha keskindir: dinamik direnç birkaç ohm kadardır, yani gerçek zenerden daha iyi regülasyon görünür. Güç sınırı için uyarı, ısınma ya da yanma yoktur; tolerans ve sıcaklık katsayısı da modellenmez. Pz = Vz · Iz’yi kendin kontrol et.',
  },

  led: {
    overview: [
      'Işık yayan diyot (LED), P-N eklemi üzerinden geçen akımın bir kısmını doğrudan ışığa çeviren yarı iletkendir. Renk, yarı iletken malzemenin bant aralığıyla belirlenir: kırmızı, turuncu ve sarı için AlGaInP, yeşil (sarımsı) için GaP, mavi ve gerçek yeşil için InGaN kullanılır; beyaz LED, mavi bir çip ve üzerine sürülmüş sarı fosfordan oluşur. Bant aralığı büyüdükçe ileri gerilim de büyür: kırmızı ≈ 1,9 V, mavi ve beyaz ≈ 3,0 – 3,2 V.',
      'LED akımla sürülür, gerilimle değil. İleri gerilimin üstünde akım çok hızla arttığı için LED her zaman bir seri direnç (ya da sabit akım sürücüsü) ile kullanılır. Parlaklık akımla yaklaşık doğru orantılıdır; göz parlaklığı logaritmik algıladığı için 5 mA ile 20 mA arasındaki fark beklenenden azdır. Mikrodenetleyicide parlaklık PWM ile ayarlanır: LED tam akımla yanıp söner, ortalama ışık görev oranıyla değişir.',
      'Kartta seçilebilen boyut (3 / 5 / 10 mm) ve lens tipi ışığın dağılımını belirler: difüz (renkli, buzlu) lens ≈ 50 – 60° gibi geniş bir açıyla göstergeye uygundur; şeffaf lens ışığı ≈ 20 – 30°’ye toplar ve aynı akımda eksende çok daha parlak görünür.',
    ],
    specsMore: [
      ['Tepe dalga boyu', 'Kırmızı ≈ 625 – 660 · Turuncu ≈ 605 · Sarı ≈ 590 · Yeşil ≈ 570 (GaP) · Mavi ≈ 465 – 470 nm'],
      ['Işıma açısı (2θ½)', 'Difüz ≈ 50 – 60° · Şeffaf ≈ 20 – 30°'],
    ],
    absmax: [
      ['Sürekli ileri akım', '20 – 30 mA (renge ve üreticiye göre)'],
      ['Darbeli ileri akım', '≈ 100 mA (görev oranı 1/10, darbe 0,1 ms)'],
      ['Ters gerilim', '5 V'],
      ['Güç kaybı', '≈ 60 – 120 mW'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
    ],
    elec: [
      ['İleri gerilim (kırmızı)', 'IF = 20 mA', '1,8', '≈ 1,9 – 2,0', '2,5', 'V'],
      ['İleri gerilim (yeşil GaP)', 'IF = 20 mA', '—', '≈ 2,1 – 2,2', '2,6', 'V'],
      ['İleri gerilim (mavi / beyaz)', 'IF = 20 mA', '2,8', '≈ 3,0 – 3,2', '3,6', 'V'],
      ['Ters kaçak akım', 'VR = 5 V', '—', '—', '10', 'µA'],
      ['Işık şiddeti (5 mm kırmızı difüz)', 'IF = 20 mA', '—', '≈ 50 – 200', '—', 'mcd'],
      ['Vf sıcaklık katsayısı', 'IF sabit', '—', '≈ −2', '—', 'mV/°C'],
    ],
    package: [
      ['5 mm (T-1¾)', 'Gövde Ø5 × 8,6 mm, flanş Ø5,8 mm'],
      ['3 mm (T-1)', 'Gövde Ø3 × 5,3 mm'],
      ['Bacak aralığı', '2,54 mm; anot (uzun) ≈ 27 mm, katot ≈ 25 mm'],
      ['Katot işareti', 'Flanştaki düz kenar ve gövde içindeki büyük örs'],
    ],
    formulas: [
      { name: 'Seri direnç', expr: 'R = (Vkaynak − n · Vf) / I', note: 'n: seri bağlı LED sayısı. Bir üstteki E24 değeri seçilir.' },
      { name: 'Direnç gücü', expr: 'PR = I² · R', note: '' },
      { name: 'LED gücü', expr: 'PLED = Vf · I', note: '20 mA kırmızıda ≈ 40 mW.' },
      { name: 'PWM ortalama akımı', expr: 'Iort = Itepe · D', note: 'D: görev oranı (analogWrite / 255).' },
    ],
    example: {
      title: '12 V’tan üç beyaz LED’i seri sürmek',
      given: ['Besleme: 12 V', 'Beyaz LED: Vf ≈ 3,1 V (her biri)', 'İstenen akım: 15 mA', 'Üç LED seri'],
      steps: [
        'LED’lerin toplam düşümü: 3 · 3,1 = 9,3 V; dirençte kalan 12 − 9,3 = 2,7 V.',
        'R = 2,7 / 0,015 = 180 Ω (E24 değeri): akım tam 15 mA.',
        'Direnç gücü: 0,015² · 180 ≈ 0,041 W; 1/4 W direnç yeterli.',
        'Dikkat: dirençte yalnız 2,7 V kaldığı için Vf’deki ±0,2 V’luk sapma akımı belirgin değiştirir; besleme 11 V’a düşerse akım ≈ 9,4 mA’e iner.',
      ],
      result: '180 Ω ile üç LED ≈ 15 mA; dirençte en az 2 – 3 V bırakmak akımı kararlı tutar.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino UNO: pin 9’daki LED’i PWM ile yavaşça yakıp söndür (220 Ω seri dirençle)',
      src: `const int LED = 9;  // PWM pini (3, 5, 6, 9, 10, 11)

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  // parlaklığı 0'dan 255'e çıkar, sonra geri indir
  for (int d = 0; d <= 255; d += 5) {
    analogWrite(LED, d);
    delay(20);
  }
  for (int d = 255; d >= 0; d -= 5) {
    analogWrite(LED, d);
    delay(20);
  }
}`,
    },
    test: [
      'Multimetreyi diyot kademesine al: kırmızı prob uzun bacağa (anot), siyah prob kısa bacağa.',
      'Kırmızı/sarı/yeşil LED genellikle 1,6 – 2,0 V okutur ve hafifçe parlar; mavi/beyaz LED’lerde ölçüm akımı yetmeyebilir (OL görünebilir).',
      'Daha güvenilir test: 5 V, 1 kΩ seri direnç ve LED; ≈ 3 mA ile LED açıkça yanmalı.',
      'Ters yönde OL görünmeli. Her iki yönde de 0 V ise LED kısa devre olmuştur.',
    ],
    trouble: [
      ['LED hiç yanmıyor', 'Ters takılmış olabilir (uzun bacak +’ya); değilse seri direnç çok büyük ya da LED yanmış.'],
      ['LED bir an parlayıp söndü', 'Seri direnç yoktu ya da çok küçüktü; akım 40 mA’i aştı. Yeni LED ile R = (V − Vf) / I hesabını yap.'],
      ['Paralel LED’lerden biri çok parlak, öteki sönük', 'Ortak tek dirençle paralel bağlanmış; Vf farkı akımı dengesiz böler. Her LED’e ayrı direnç koy.'],
      ['Mavi LED 3,3 V’ta çok sönük', 'Vf ≈ 3,0 – 3,2 V; dirence neredeyse gerilim kalmıyor. 5 V’tan sür ya da direnci küçült.'],
      ['PWM ile titreşiyor', 'Frekans çok düşük (100 Hz altı) ya da kamerayla bakılıyor; analogWrite ≈ 490 / 980 Hz’tir, gözle görülmez.'],
    ],
    equiv: [
      ['Yüksek verimli (high-brightness) LED', 'Aynı akımda birkaç kat parlak; 2 – 5 mA gösterge akımı yeter.'],
      ['SMD 0805 / 1206 LED', 'Aynı elektriksel değerler, yüzey montaj; Vf ve akım hesapları aynıdır.'],
      ['Dirençli LED (5 V / 12 V)', 'Gövde içinde seri direnç vardır; doğrudan besleme gerilimine bağlanır.'],
      ['WS2812B (adreslenebilir)', 'Kendi sürücüsü olan RGB LED; tek veri hattıyla zincir hâlinde sürülür.'],
    ],
    sim: 'Simülatör LED’i seçilen renge ait Vf (20 mA’de) ile Shockley diyot denkleminden çözer; parlaklık akımın 20 mA’e oranıyla çizilir. 25 mA üstünde uyarı verir, güvenlik panelinde 30 mA üstü işaretlenir, 40 mA’i aşınca LED yanar ve açık devre olur (“LED’i değiştir” ile yenilenir). Boyut ve lens yalnızca görünümü değiştirir. Ters kırılma (5 V), sıcaklığın Vf’ye etkisi ve renge göre ışık verimi modellenmez.',
  },

  rgbled: {
    overview: [
      'RGB LED, kırmızı, yeşil ve mavi üç LED çipini tek bir difüz gövdede birleştirir. Üç rengin akımları ayrı ayrı ayarlanarak göz, karışımı tek bir renk olarak algılar: kırmızı + yeşil sarı, yeşil + mavi camgöbeği, üçü birlikte beyaza yakın bir renk verir. Mikrodenetleyicinin üç PWM çıkışıyla her kanal 0 – 255 arası sürülerek yaklaşık 16 milyon renk tonu elde edilir.',
      'Simülatördeki parça ortak katotludur: en uzun bacak katottur ve GND’ye gider, diğer üç bacak renk anotlarıdır; pin HIGH olunca o renk yanar. Ortak anotlu türler de yaygındır: orada uzun bacak +V’a bağlanır ve renk, pin LOW olunca yanar (yazılımda 255 − değer kullanılır). Satın alırken hangi türün geldiğini kontrol etmek gerekir.',
      'Üç çipin ileri gerilimleri farklıdır (kırmızı ≈ 1,9 – 2,0 V, yeşil ve mavi InGaN ≈ 3,0 – 3,2 V) ve ışık verimleri de aynı değildir; eşit akımda genellikle yeşil en parlak, kırmızı en sönük görünür. Bu yüzden her kanala ayrı direnç hesaplanır ve beyaz dengesi için dirençler ya da yazılımdaki katsayılar ayarlanır.',
    ],
    absmax: [
      ['Sürekli ileri akım (kanal başına)', '20 – 30 mA'],
      ['Darbeli ileri akım', '≈ 100 mA (1/10 görev, 0,1 ms)'],
      ['Ters gerilim (kanal başına)', '5 V'],
      ['Toplam güç kaybı', '≈ 150 – 200 mW (üç kanal birlikte)'],
      ['Çalışma sıcaklığı', '−25 … +85 °C'],
    ],
    elec: [
      ['İleri gerilim (kırmızı)', 'IF = 20 mA', '1,8', '≈ 2,0', '2,6', 'V'],
      ['İleri gerilim (yeşil)', 'IF = 20 mA', '—', '≈ 3,0 – 3,2', '3,6', 'V'],
      ['İleri gerilim (mavi)', 'IF = 20 mA', '—', '≈ 3,0 – 3,2', '3,6', 'V'],
      ['Tepe dalga boyu', 'IF = 20 mA', '—', 'K ≈ 625 · Y ≈ 520 · M ≈ 465', '—', 'nm'],
      ['Ters kaçak akım', 'VR = 5 V', '—', '—', '10', 'µA'],
    ],
    package: [
      ['Kılıf', '5 mm difüz (buzlu) gövde, 4 bacak'],
      ['Bacak sırası (düz kenar solda)', 'Kırmızı – Ortak (en uzun) – Yeşil – Mavi'],
      ['Bacak aralığı', '2,54 mm'],
    ],
    formulas: [
      { name: 'Kanal direnci', expr: 'Rk = (Vpin − Vf,k) / Ik', note: 'Her renk için ayrı hesaplanır.' },
      { name: 'PWM ile kanal akımı', expr: 'Iort,k = Ik · (değer / 255)', note: 'analogWrite değeri 0 – 255.' },
      { name: 'Ortak uç akımı', expr: 'Iortak = Ik + Iy + Im', note: 'Ortak katot ucu üç kanalın toplamını taşır; tek bir pinden sürülecekse sınırı aşabilir.' },
    ],
    example: {
      title: '5 V Arduino pinleriyle her kanala ≈ 10 mA',
      given: ['Pin gerilimi: 5 V', 'Vf: kırmızı 1,9 V, yeşil 2,2 V, mavi 3,0 V (simülatör değerleri)', 'Hedef akım: ≈ 10 mA / kanal'],
      steps: [
        'Kırmızı: (5 − 1,9) / 0,01 = 310 Ω → 330 Ω seçilir: I ≈ 9,39 mA.',
        'Yeşil: (5 − 2,2) / 0,01 = 280 Ω → 270 Ω seçilir: I ≈ 10,37 mA.',
        'Mavi: (5 − 3,0) / 0,01 = 200 Ω → 200 Ω: I = 10,0 mA.',
        'Üç kanal tam açıkken ortak katottan ≈ 29,8 mA akar; GND’ye doğrudan bağlandığı için sorun değildir.',
      ],
      result: '330 Ω (K), 270 Ω (Y), 200 Ω (M) → her kanal ≈ 10 mA; beyaz dengesi yazılımla ince ayarlanır.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino UNO: ortak katotlu RGB LED ile renk döngüsü (pin 9, 10, 11 PWM)',
      src: `const int R = 9, G = 10, B = 11;

void renk(int r, int g, int b) {
  // ortak katot: büyük değer = parlak
  analogWrite(R, r);
  analogWrite(G, g);
  analogWrite(B, b);
}

void setup() {
  pinMode(R, OUTPUT);
  pinMode(G, OUTPUT);
  pinMode(B, OUTPUT);
}

void loop() {
  renk(255, 0, 0);   delay(500);  // kırmızı
  renk(255, 160, 0); delay(500);  // sarı
  renk(0, 255, 0);   delay(500);  // yeşil
  renk(0, 120, 255); delay(500);  // camgöbeği
  renk(150, 0, 255); delay(500);  // mor
}`,
    },
    test: [
      'Multimetre diyot kademesinde siyah probu en uzun bacağa (ortak katot), kırmızı probu sırayla diğer üç bacağa değdir.',
      'Kırmızı kanalda ≈ 1,6 – 1,9 V okunur ve kanal hafifçe parlar; yeşil/mavide ölçüm akımı yetmeyebilir.',
      'Kesin test: 5 V, 1 kΩ dirençle her anotu ayrı ayrı besle; her renk ayrı yanmalı.',
      'Hiçbir kanal yanmıyorsa ortak anotlu tür olabilir: uzun bacağı +5 V’a, anotları dirençle GND’ye bağlayarak dene.',
    ],
    trouble: [
      ['Renkler yazılımdakinin tersi', 'Ortak anotlu LED kullanılıyor; değerleri 255 − x yap ya da ortak bacağı +V’a bağla.'],
      ['Beyaz yerine pembe/mavimsi renk', 'Kanal parlaklıkları dengesiz; yeşil ve mavi direncini büyüt ya da yazılımda katsayı kullan.'],
      ['Bir renk hiç yanmıyor', 'O kanalın direnci kopuk, pin PWM değil ya da kanal aşırı akımla yanmış.'],
      ['Renkler ayrı ayrı görünüyor, karışmıyor', 'Şeffaf lensli RGB LED; difüz model kullan ya da önüne buzlu kapak koy.'],
    ],
    equiv: [
      ['Ortak anotlu RGB LED', 'Aynı çipler; ortak uç +V’a, kanal LOW iken yanar.'],
      ['WS2812B / NeoPixel', 'Dahili sürücülü; tek veri hattı, direnç ve 3 PWM pini gerekmez.'],
      ['KY-016 RGB modülü', 'Dirençleri kart üzerinde olan ortak katot RGB LED.'],
      ['Üç ayrı LED', 'Renkler gövdede karışmaz ama her biri ayrı konumlanabilir.'],
    ],
    sim: 'Simülatörde RGB LED ortak katotlu üç ayrı diyottan oluşur (kırmızı 1,9 V, yeşil 2,2 V, mavi 3,0 V; 20 mA’de); her kanalın parlaklığı kendi akımının 20 mA’e oranıyla karıştırılarak gövde rengi çizilir. Herhangi bir kanaldan 40 mA’den fazla akarsa tüm LED yanar. Güvenlik paneli 30 mA üstünü işaretler. Ortak anot türü, renklerin farklı ışık verimi ve ters kırılma modellenmez.',
  },

  irled: {
    overview: [
      'Kızılötesi LED (IR LED), 940 nm civarında göze görünmeyen ışık yayan GaAs/GaAlAs bir diyottur. Televizyon kumandaları, IR engel ve çizgi sensörleri, optik bariyerler ve nabız ölçerler bu ışığı kullanır. Gözle görülmez ama çoğu telefonun ön kamerasında mor-beyaz bir parıltı olarak görünür; bu en kolay çalışma testidir.',
      'Bant aralığı küçük olduğu için ileri gerilimi düşüktür (20 mA’de ≈ 1,2 V, 100 mA’de ≈ 1,35 V). Görünür LED’lerin aksine IR LED’ler sürekli 100 mA’e, kısa darbelerde 1 A’e kadar akım kaldırır; kumandalarda menzil bu yüzden darbeli yüksek akımla elde edilir. Bu akımlar bir mikrodenetleyici pininin çok üstündedir, bir transistör ya da MOSFET üzerinden sürülür.',
      'Kumanda sinyalleri 38 kHz’lik bir taşıyıcıyla modüle edilir (NEC, RC5 gibi protokoller); alıcı tarafında TSOP38238 / VS1838B gibi modüller yalnız bu frekanstaki ışığa tepki verir ve gün ışığını yok sayar. Engel sensörlerinde ise IR LED ile bir fototransistör ya da fotodiyot yan yana konur ve yansıyan ışık ölçülür.',
    ],
    absmax: [
      ['Sürekli ileri akım', '100 mA'],
      ['Tepe ileri akım (tp ≤ 100 µs, görev ≤ %1)', '≈ 1 A'],
      ['Ters gerilim', '5 V'],
      ['Güç kaybı', '≈ 150 – 200 mW (25 °C)'],
      ['Eklem sıcaklığı', '≈ 100 °C'],
    ],
    elec: [
      ['İleri gerilim', 'IF = 20 mA', '—', '≈ 1,2', '1,5', 'V'],
      ['İleri gerilim', 'IF = 100 mA', '—', '≈ 1,35', '1,6', 'V'],
      ['Tepe dalga boyu', 'IF = 100 mA', '—', '940', '—', 'nm'],
      ['Spektral genişlik', 'IF = 100 mA', '—', '≈ 50', '—', 'nm'],
      ['Yarım şiddet açısı', '—', '—', '≈ ±17 – 25', '—', '°'],
      ['Yükselme / düşme süresi', 'IF = 100 mA', '—', '≈ 0,8', '—', 'µs'],
    ],
    package: [
      ['Kılıf', '5 mm şeffaf ya da mavimsi gövde (T-1¾)'],
      ['Bacaklar', 'Uzun bacak anot; flanştaki düz kenar katot'],
      ['Bacak aralığı', '2,54 mm'],
    ],
    formulas: [
      { name: 'Seri direnç', expr: 'R = (Vkaynak − Vf − Vce(sat)) / I', note: 'Transistörle sürülürken Vce(sat) ≈ 0,2 V düşülür.' },
      { name: 'Baz direnci (zorlanmış β ≈ 10)', expr: 'Rb = (Vpin − Vbe) / (I / 10)', note: 'Transistörün tam doyuma girmesini sağlar.' },
      { name: 'Ortalama akım (darbeli)', expr: 'Iort = Itepe · D', note: '38 kHz taşıyıcıda D ≈ 1/3, ayrıca protokol boşlukları vardır.' },
    ],
    example: {
      title: 'Arduino ve 2N2222 ile ≈ 90 mA IR LED sürmek',
      given: ['Besleme: 5 V', 'IR LED: Vf ≈ 1,4 V (≈ 100 mA)', '2N2222: Vce(sat) ≈ 0,2 V, Vbe ≈ 0,7 V', 'Hedef: ≈ 100 mA’in biraz altı'],
      steps: [
        'R = (5 − 1,4 − 0,2) / 0,1 = 34 Ω → bir üstteki 39 Ω seçilir: I = 3,4 / 39 ≈ 87,2 mA.',
        'Baz akımı ≈ 87 / 10 ≈ 8,7 mA → Rb = (5 − 0,7) / 0,0087 ≈ 494 Ω; 470 Ω ile Ib ≈ 9,04 mA (pin sınırı 20 mA’in altında).',
        'Sürekli açıkken direnç gücü: 0,0872² · 39 ≈ 0,296 W → 1/2 W direnç kullan. Kumanda gibi darbeli kullanımda ortalama güç birkaç kat küçüktür.',
      ],
      result: '39 Ω (1/2 W) + 470 Ω baz direnci → IR LED ≈ 87 mA',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino UNO: IR LED (pin 3) ve fototransistör (A0) ile ortam ışığını çıkararak yansıma ölç',
      src: `const int IR = 3;

void setup() {
  pinMode(IR, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(IR, LOW);
  delay(2);
  int ortam = analogRead(A0);   // yalnız ortam ışığı
  digitalWrite(IR, HIGH);
  delay(2);
  int yansima = analogRead(A0); // ortam + IR yansıması
  digitalWrite(IR, LOW);
  Serial.println(yansima - ortam); // büyük değer = engel yakın
  delay(100);
}`,
    },
    test: [
      'LED’i 5 V’tan 220 Ω ile besle ve telefon kamerasıyla bak: mor-beyaz parıltı görülmeli (bazı arka kameralarda IR filtresi vardır; ön kamerayı dene).',
      'Diyot kademesinde ileri yönde ≈ 1,0 – 1,2 V okunur; görünür LED’lerden belirgin düşüktür.',
      'Ters yönde OL görünmeli.',
      'Kumanda vericisi test ediliyorsa bir IR alıcı modülünün (VS1838B) çıkışını LED’e bağla: tuşa basınca yanıp sönmeli.',
    ],
    trouble: [
      ['Kumanda menzili çok kısa', 'Akım düşük (pinden doğrudan ≈ 20 mA); transistörle 100 mA ve üstü darbeli sür.'],
      ['Alıcı hiçbir şey algılamıyor', 'Taşıyıcı frekansı yanlış ya da hiç yok; alıcı 38 kHz modülasyon ister, sürekli ışığa tepki vermez.'],
      ['Engel sensörü güneşte çalışmıyor', 'Güneş ışığı güçlü IR içerir; IR açık/kapalı farkını ölç (koddaki yöntem) ya da modüle edilmiş ışık kullan.'],
      ['LED ısınıp zayıfladı', 'Sürekli akım 100 mA’i aştı; direnç değerini ve görev oranını kontrol et.'],
    ],
    equiv: [
      ['TSAL6200 / TSAL6100', '940 nm, 100 mA; dar (±17°) ve çok dar ışıma açılı Vishay modelleri.'],
      ['850 nm IR LED', 'Kameralar ve silisyum sensörler için daha hassas; gözle çok hafif kırmızı görülebilir.'],
      ['TCRT5000', 'IR LED ile fototransistörün tek kılıfta olduğu yansıma sensörü.'],
      ['KY-005 IR verici modülü', 'Dirençli hazır modül; doğrudan pine bağlanır ama menzili kısadır.'],
    ],
    sim: 'Simülatörde IR LED, 20 mA’de 1,25 V düşüren bir diyot olarak çözülür; gövdedeki parıltı akımın 20 mA’e oranıyla çizilir. 100 mA’i aşan akımda LED yanar ve açık devre olur, güvenlik paneli 30 mA üstünü işaretler. Yayılan ışık başka parçalara (fototransistör, fotodiyot, IR alıcı) ulaşmaz; onların ışık değeri kendi ayarlarından gelir. Dalga boyu, ışıma açısı ve darbeli akım sınırları modellenmez.',
  },

  npn: {
    overview: [
      'NPN bipolar transistör, iki N bölgesi arasına sıkıştırılmış ince bir P baz katmanından oluşur. Baz–emiter eklemi ≈ 0,65 V ile iletime geçince emiterden baza giren elektronların çoğu ince bazı geçip kollektöre ulaşır; böylece küçük bir baz akımı, hFE (β) katı kadar büyük bir kollektör akımını denetler. Aktif bölgede yükselteç, doyumda ise kapalı bir anahtar gibi davranır; baz akımı kesilince transistör kesime girer.',
      'Simülatördeki modeller farklı akım sınıflarını temsil eder. BC547 (45 V, 100 mA) Avrupa’nın klasik küçük sinyal transistörüdür ve kazanç grubu harfle belirtilir (A: 110 – 220, B: 200 – 450, C: 420 – 800). 2N3904 (40 V, 200 mA) onun Amerikan karşılığıdır. 2N2222 (40 V, 600 – 800 mA) röle, küçük motor ve LED gruplarını anahtarlamak için daha dayanıklıdır. BD139 (80 V, 1,5 A, TO-126) ise orta güç sınıfındadır ve soğutucuya vidalanabilir.',
      'Anahtar olarak kullanırken amaç transistörü tam doyuma sokmaktır: baz akımı, kollektör akımının β ile değil “zorlanmış β ≈ 10 – 20” ile bölünmesiyle seçilir. Böylece Vce(sat) 0,1 – 0,3 V’ta kalır ve transistörde harcanan güç küçük olur. Bacak sırası modele göre değişir: BC547 düz yüz önde C-B-E, 2N2222 ve 2N3904 (TO-92) E-B-C, BD139 ise E-C-B’dir.',
    ],
    absmax: [
      ['Kollektör–emiter gerilimi (VCEO)', 'BC547: 45 V · 2N3904 / 2N2222: 40 V · BD139: 80 V'],
      ['Emiter–baz gerilimi (VEBO)', 'BC547 / 2N2222 / 2N3904: 6 V · BD139: 5 V'],
      ['Kollektör akımı (IC)', 'BC547: 100 mA · 2N3904: 200 mA · 2N2222: 600 – 800 mA · BD139: 1,5 A'],
      ['Güç kaybı (25 °C ortam)', 'BC547: 500 mW · 2N2222 / 2N3904: 625 mW · BD139: 1,25 W (kılıf 25 °C’de 12,5 W)'],
      ['Eklem sıcaklığı', '150 °C'],
    ],
    elec: [
      ['DC akım kazancı hFE (BC547B)', 'IC = 2 mA, VCE = 5 V', '200', '≈ 290', '450', '—'],
      ['DC akım kazancı hFE (2N3904)', 'IC = 10 mA, VCE = 1 V', '100', '—', '300', '—'],
      ['DC akım kazancı hFE (2N2222A)', 'IC = 150 mA, VCE = 10 V', '100', '—', '300', '—'],
      ['Vce(sat) (BC547)', 'IC = 100 mA, IB = 5 mA', '—', '≈ 0,2', '0,6', 'V'],
      ['Vce(sat) (2N2222A)', 'IC = 500 mA, IB = 50 mA', '—', '—', '1,0', 'V'],
      ['Vbe(on)', 'IC = 2 mA, VCE = 5 V', '0,58', '≈ 0,66', '0,70', 'V'],
      ['Geçiş frekansı fT', 'IC = 10 mA', '—', '≈ 300', '—', 'MHz'],
    ],
    package: [
      ['TO-92 (BC547, 2N2222, 2N3904)', '4,8 × 3,8 × 4,8 mm; bacak aralığı 1,27 mm (breadboard için hafifçe açılır)'],
      ['TO-126 (BD139)', '8 × 3 × 11 mm, vida deliği; metal arka yüz kollektöre bağlı'],
    ],
    formulas: [
      { name: 'Akım kazancı', expr: 'IC = β · IB   ·   IE = IC + IB', note: 'Yalnız aktif bölgede geçerli.' },
      { name: 'Anahtarlama için baz direnci', expr: 'RB = (Vsürme − VBE) / (IC / βzorlanmış),  βzorlanmış ≈ 10 – 20', note: 'Doyumu garanti eder.' },
      { name: 'Harcanan güç', expr: 'P = VCE · IC + VBE · IB', note: 'Doyumda VCE(sat) küçük olduğu için güç azdır.' },
      { name: 'Küçük sinyal geçiş iletkenliği', expr: 'gm = IC / VT ≈ IC / 25,9 mV', note: 'Ortak emiter kazancı ≈ −gm · RC.' },
    ],
    example: {
      title: 'Arduino ile 12 V / 200 mA yükü 2N2222 ile anahtarlamak',
      given: ['Yük: 12 V, 200 mA (yük kollektör ile +12 V arasında)', 'Sürme: Arduino pini, 5 V', '2N2222: VBE(sat) ≈ 0,85 V', 'Zorlanmış β = 20'],
      steps: [
        'Gereken baz akımı: 200 mA / 20 = 10 mA.',
        'RB = (5 − 0,85) / 0,01 = 415 Ω → E24’ten bir alttaki 390 Ω: IB ≈ 10,64 mA (pin sınırı 20 mA’in altında).',
        'Doyumda VCE(sat) ≈ 0,3 V → transistör gücü ≈ 0,3 · 0,2 = 0,06 W; TO-92 rahatça taşır.',
        'Yük endüktifse (röle, motor) yüke ters paralel 1N4007 eklenir.',
      ],
      result: 'RB = 390 Ω → IB ≈ 10,6 mA, transistör doyumda, kayıp ≈ 60 mW',
    },
    test: [
      'Multimetre diyot kademesinde: kırmızı prob baza, siyah prob sırayla emiter ve kollektöre → ikisi de 0,6 – 0,7 V okunmalı (B–E biraz daha yüksek).',
      'Siyah prob baza, kırmızı prob E ve C’ye → iki yönde de OL.',
      'C ile E arasında iki yönde de OL okunmalı; düşük değer kısa devre (delinmiş) transistör demektir.',
      'hFE soketli multimetrede kazancı ölç: modelin hFE aralığında olmalı.',
    ],
    trouble: [
      ['Yük tam yanmıyor, transistör ısınıyor', 'Baz akımı yetersiz, transistör aktif bölgede kalıyor: RB’yi küçült (zorlanmış β ≈ 10 – 20).'],
      ['Transistör hiç iletmiyor', 'Bacak sırası yanlış (BC547: C-B-E, 2N2222: E-B-C) ya da emiter GND’ye bağlı değil.'],
      ['Röleyi kapatınca transistör bozuldu', 'Bobinin ters gerilimi VCEO’yu aştı; bobine ters paralel diyot ekle.'],
      ['Yük kapalıyken bile hafif çalışıyor', 'Baz boşta kalıyor ya da pin INPUT; baz ile emiter arasına 10 – 100 kΩ koy.'],
      ['BC547 kısa sürede bozuldu', 'Akım 100 mA’i aşmış; 2N2222, BD139 ya da MOSFET kullan.'],
    ],
    equiv: [
      ['BC337 / BC338', '45 V, 800 mA TO-92; BC547 bacak düzeniyle daha büyük akım.'],
      ['2N4401 / PN2222A', '2N2222’nin TO-92 eşdeğerleri; bacak düzenine dikkat.'],
      ['TIP120 (Darlington)', 'Amper seviyesinde yük; çok küçük baz akımı ister ama VCE(sat) ≈ 1 V.'],
      ['IRLZ44N (MOSFET)', 'Büyük akımlarda kaybı çok daha düşük, gate akım çekmez.'],
    ],
    sim: 'Simülatör NPN’i Ebers–Moll taşıma modeliyle (Is, ileri β ve ters β) çözer; durum raporunda kesim, aktif ve doyum bölgesi gösterilir. Kollektör akımı modelin sınırını aşarsa ya da güç anma değerini geçerse uyarı verir; güç uzun süre aşılırsa ısıl model parçayı ısıtır ve sonunda yanar (açık devre). Early etkisi, kapasiteler (anahtarlama hızı), VCEO kırılması ve β’nın akım ve sıcaklıkla değişimi modellenmez.',
  },

  pnp: {
    overview: [
      'PNP transistör, NPN’in tümleyenidir: katmanlar P-N-P sırasındadır, akımlar ve gerilimler ters yöndedir. Emiter genellikle pozitif beslemeye bağlanır; baz emiterden ≈ 0,65 V daha düşük çekilince transistör iletir ve akım emiterden kollektöre, oradan yüke akar. Bu yüzden PNP en çok yükü artı taraftan anahtarlamak (high-side), akım aynası ve tümleyen (push-pull) çıkış katları için kullanılır.',
      'Simülatördeki modeller NPN modellerinin eşleridir: BC557 ↔ BC547, 2N3906 ↔ 2N3904, 2N2907 ↔ 2N2222, BD140 ↔ BD139. Değerleri (VCEO, IC, güç) eşlerine çok yakındır ve bacak düzenleri de aynıdır; bu sayede push-pull katlarında eşleşmiş çiftler olarak kullanılırlar.',
      'High-side anahtarlamada en sık hata, bazı kapatmak için yalnızca “LOW değil” sinyal vermektir: PNP’nin kesime girmesi için bazın emiter gerilimine (ör. 12 V) çekilmesi gerekir. Yük gerilimi mikrodenetleyici geriliminden yüksekse baz, araya konan küçük bir NPN ile sürülür; baz–emiter arasına bir çekme direnci (10 kΩ) eklenir.',
    ],
    absmax: [
      ['Kollektör–emiter gerilimi (VCEO)', 'BC557: −45 V · 2N3906: −40 V · 2N2907A: −60 V · BD140: −80 V'],
      ['Emiter–baz gerilimi (VEBO)', '−5 V'],
      ['Kollektör akımı (IC)', 'BC557: −100 mA · 2N3906: −200 mA · 2N2907A: −600 mA · BD140: −1,5 A'],
      ['Güç kaybı (25 °C ortam)', 'BC557: 500 mW · 2N3906 / 2N2907A: 625 mW · BD140: 1,25 W'],
      ['Eklem sıcaklığı', '150 °C'],
    ],
    elec: [
      ['DC akım kazancı hFE (BC557B)', 'IC = −2 mA, VCE = −5 V', '200', '≈ 290', '450', '—'],
      ['DC akım kazancı hFE (2N3906)', 'IC = −10 mA, VCE = −1 V', '100', '—', '300', '—'],
      ['DC akım kazancı hFE (2N2907A)', 'IC = −150 mA, VCE = −10 V', '100', '—', '300', '—'],
      ['Vce(sat) (2N3906)', 'IC = −50 mA, IB = −5 mA', '—', '—', '−0,4', 'V'],
      ['Vbe(on)', 'IC = −2 mA', '−0,6', '≈ −0,65', '−0,75', 'V'],
      ['Geçiş frekansı fT (2N3906)', 'IC = −10 mA', '250', '—', '—', 'MHz'],
    ],
    package: [
      ['TO-92 (BC557, 2N3906, 2N2907)', 'Bacak düzeni NPN eşiyle aynı (BC557: C-B-E, 2N3906: E-B-C)'],
      ['TO-126 (BD140)', 'E-C-B; metal arka yüz kollektöre bağlı'],
    ],
    formulas: [
      { name: 'İletim koşulu', expr: 'VEB = VE − VB ≥ ≈ 0,65 V', note: 'Baz emiterden düşük olmalı.' },
      { name: 'Baz direnci (high-side anahtar)', expr: 'RB = (VE − VEB − Vsürme,LOW) / (IC / βzorlanmış)', note: 'Vsürme,LOW ≈ 0 V (pin LOW ya da NPN doyumda).' },
      { name: 'Kollektör gücü', expr: 'P = VEC · IC', note: '' },
    ],
    example: {
      title: '5 V’luk yükü 2N3906 ile artı taraftan anahtarlamak',
      given: ['Besleme ve emiter: 5 V', 'Yük: 100 mA, kollektör ile GND arasında', 'Sürme: Arduino pini (LOW = 0 V)', 'Zorlanmış β = 20, VEB(sat) ≈ 0,8 V'],
      steps: [
        'Gereken baz akımı: 100 / 20 = 5 mA.',
        'RB = (5 − 0,8 − 0) / 0,005 = 840 Ω → 820 Ω: IB ≈ 5,12 mA.',
        'Pin HIGH (5 V) olunca VEB ≈ 0 V olur ve transistör kesime girer; baz–emiter arasına 10 kΩ çekme direnci boşta kalmayı önler.',
        'Yük 12 V’tan besleniyorsa pin 12 V’u veremez; baz bir NPN üzerinden GND’ye çekilir.',
      ],
      result: 'RB = 820 Ω + 10 kΩ çekme → pin LOW iken yük açık, HIGH iken kapalı (ters mantık)',
    },
    test: [
      'Diyot kademesinde siyah prob baza, kırmızı prob emiter ve kollektöre → ikisi de 0,6 – 0,7 V (NPN’in tersi).',
      'Kırmızı prob bazdayken E ve C’ye → OL.',
      'C–E arası iki yönde OL olmalı.',
      'hFE soketinde PNP yuvasını kullan.',
    ],
    trouble: [
      ['Yük hiç kapanmıyor', 'Baz emiter gerilimine çekilemiyor (ör. emiter 12 V, pin en çok 5 V); NPN ile sür ya da 10 kΩ çekme direnci ekle.'],
      ['Yük hiç açılmıyor', 'Transistör ters takılmış ya da NPN yerine konmuş; emiter +V’a gelmeli.'],
      ['Transistör ısınıyor', 'Baz akımı yetersiz; RB’yi küçült, doyumu sağla.'],
      ['NPN gibi bağlayınca çalışmadı', 'PNP’de akım emiterden girer, kollektörden çıkar; emiteri GND’ye değil +V’a bağla.'],
    ],
    equiv: [
      ['BC327 / BC328', '45 V, 800 mA; BC557 düzeninde daha büyük akım.'],
      ['2N4403', '2N2907’nin TO-92 eşdeğeri.'],
      ['TIP125 / TIP127', 'PNP Darlington, 5 A; TIP120’nin tümleyeni.'],
      ['IRF9540 (P-MOSFET)', 'Büyük akımlı high-side anahtarda daha düşük kayıp.'],
    ],
    sim: 'Simülatör PNP’yi NPN ile aynı Ebers–Moll modeliyle, gerilim ve akım yönleri ters çevrilmiş olarak çözer; bölge (kesim / aktif / doyum) raporlanır. Kollektör akımı ya da güç sınırı aşılırsa uyarı verir, ısıl model uzun süreli aşırı güçte parçayı yakar. Early etkisi, kapasiteler, kırılma gerilimleri ve β’nın akımla değişimi modellenmez.',
  },

  nmos: {
    overview: [
      'N kanallı MOSFET, gerilimle denetlenen bir anahtardır. Gate, ince bir oksit katmanıyla kanaldan yalıtılmıştır: gate–source gerilimi eşik değerini (Vgs(th)) aşınca oksidin altında bir N kanalı oluşur ve drain–source arası birkaç miliohm’luk bir dirence (Rds(on)) iner. Gate yalnızca açılıp kapanırken gate kapasitesini doldurmak için akım çeker; durağan durumda akım çekmez. Bu yüzden büyük akımları mikrodenetleyiciden neredeyse güç harcamadan anahtarlar.',
      'Model seçimi gate gerilimine bağlıdır. IRLZ44N “mantık seviyeli”dir: 4 – 5 V gate geriliminde tam iletir (Rds(on) 5 V’ta ≤ 25 mΩ), Arduino ile doğrudan sürülür. IRF540N standart seviyelidir: Rds(on) 10 V’ta verilir; 5 V ile yarı iletir ve ısınır. 2N7000 ise küçük sinyal MOSFET’idir (200 mA): seviye çevirici, LED ve küçük röle sürmek için. Datasheet’teki Vgs(th), MOSFET’in yalnızca 250 µA geçirdiği eşiktir; tam iletim için çok daha yüksek gerilim gerekir.',
      'Her güç MOSFET’inin içinde source’tan drain’e doğru bir gövde diyotu vardır; ters akımı engellemez. Motor gibi endüktif yüklerde yüke ters paralel serbest geçiş diyotu, gate’e seri 100 – 220 Ω ve gate ile source arasına 100 kΩ çekme direnci standart bağlantıdır.',
    ],
    absmax: [
      ['Drain–source gerilimi (VDSS)', 'IRLZ44N: 55 V · IRF540N: 100 V · 2N7000: 60 V'],
      ['Gate–source gerilimi (VGS)', 'IRLZ44N: ±16 V · IRF540N / 2N7000: ±20 V'],
      ['Sürekli drain akımı (kılıf 25 °C)', 'IRLZ44N: 47 A · IRF540N: 33 A · 2N7000: 200 mA'],
      ['Darbeli drain akımı', 'IRLZ44N: 160 A · IRF540N: 110 A · 2N7000: 500 mA'],
      ['Güç kaybı', 'TO-220 soğutucusuz ≈ 2 – 3 W (kılıf 25 °C’de IRLZ44N 110 W) · 2N7000: 400 mW'],
      ['Eklem sıcaklığı', 'TO-220: 175 °C · 2N7000: 150 °C'],
    ],
    elec: [
      ['Vgs(th) (IRLZ44N)', 'ID = 250 µA', '1,0', '—', '2,0', 'V'],
      ['Vgs(th) (IRF540N)', 'ID = 250 µA', '2,0', '—', '4,0', 'V'],
      ['Vgs(th) (2N7000)', 'ID = 1 mA', '0,8', '≈ 2,1', '3,0', 'V'],
      ['Rds(on) (IRLZ44N)', 'VGS = 5 V', '—', '—', '0,025', 'Ω'],
      ['Rds(on) (IRLZ44N)', 'VGS = 10 V', '—', '—', '0,022', 'Ω'],
      ['Rds(on) (IRF540N)', 'VGS = 10 V', '—', '—', '0,044', 'Ω'],
      ['Rds(on) (2N7000)', 'VGS = 10 V, ID = 0,5 A', '—', '—', '5', 'Ω'],
      ['Toplam gate yükü Qg (IRLZ44N)', 'VGS = 5 V', '—', '—', '48', 'nC'],
    ],
    package: [
      ['TO-220 (IRLZ44N, IRF540N)', 'Bacaklar G-D-S (önden); metal sekme drain’e bağlı'],
      ['TO-92 (2N7000)', 'Düz yüz önde S-G-D'],
      ['Isıl direnç (TO-220, soğutucusuz)', 'RθJA ≈ 62 °C/W'],
    ],
    formulas: [
      { name: 'İletim kaybı', expr: 'P = ID² · Rds(on)', note: 'Rds(on) sıcakta ≈ 1,5 – 1,7 kat artar.' },
      { name: 'Eklem sıcaklığı', expr: 'Tj = Tortam + P · RθJA', note: 'Soğutucuyla RθJA yerine RθJC + RθCS + RθSA kullanılır.' },
      { name: 'Gate doldurma süresi', expr: 't ≈ Qg / Ig,   Ig ≈ Vsürme / Rgate', note: 'PWM frekansı yükseldikçe anahtarlama kaybı artar.' },
      { name: 'Doyma bölgesi (kare yasası)', expr: 'ID ≈ (k / 2) · (VGS − Vth)²', note: 'Lineer bölgede MOSFET ayarlı bir direnç gibidir.' },
    ],
    example: {
      title: 'Arduino ile 12 V / 2 A LED şeridi IRLZ44N ile sürmek',
      given: ['Yük: 12 V LED şerit, 2 A (drain ile +12 V arasında)', 'Gate: Arduino pini 5 V, 220 Ω seri', 'Rds(on) (5 V) ≤ 0,025 Ω', 'RθJA ≈ 62 °C/W (soğutucusuz)'],
      steps: [
        'İletim kaybı: P = 2² · 0,025 = 0,1 W.',
        'Sıcaklık artışı: 0,1 · 62 ≈ 6,2 °C; soğutucu gerekmez.',
        'Gate akımı tepe değeri ≈ 5 / 220 ≈ 22,7 mA; Qg = 48 nC → anahtarlama ≈ 48 nC / 22,7 mA ≈ 2,1 µs. 490 Hz PWM için yeterince hızlı.',
        'Gate–source arasına 100 kΩ: Arduino resetlenirken gate boşta kalmaz.',
      ],
      result: 'Kayıp ≈ 0,1 W, ısınma ≈ 6 °C; IRLZ44N soğutucusuz rahat çalışır.',
    },
    test: [
      'Önce gate–source’u kısa devre ederek gate’i boşalt.',
      'Diyot kademesinde kırmızı prob source’a, siyah prob drain’e: gövde diyotu ≈ 0,4 – 0,6 V okunur. Ters yönde OL.',
      'Siyah prob source’tayken kırmızı probla kısa süre gate’e dokun (multimetre gate’i ≈ 2 – 3 V’a doldurur); sonra drain–source ölçümü ≈ 0 V’a düşer (mantık seviyeli modellerde belirgin).',
      'Gate–source’u tekrar kısa devre et: MOSFET kapanır, D–S yine OL. Gate’ten herhangi bir uca düşük direnç okunuyorsa oksit delinmiştir.',
    ],
    trouble: [
      ['MOSFET 5 V ile ısınıyor, yük tam çalışmıyor', 'Standart seviyeli model (IRF540N) kullanılıyor; IRLZ44N gibi mantık seviyeli MOSFET seç ya da gate’i 10 V ile sür.'],
      ['Yük, pin bağlı değilken kendiliğinden açılıyor', 'Gate boşta ve statik yükle doluyor; gate ile source arasına 100 kΩ koy.'],
      ['Motor kapanınca MOSFET bozuldu', 'Endüktif gerilim sıçraması VDSS’yi aştı; motora ters paralel diyot ekle.'],
      ['Yük ters yönde de akım çekiyor', 'Gövde diyotu iletiyor; drain ve source ters bağlanmış olabilir.'],
      ['Yüksek frekans PWM’de ısınma', 'Gate yavaş doluyor; gate direncini küçült ya da gate sürücü (TC4420) kullan.'],
    ],
    equiv: [
      ['IRLB8721 / IRLZ34N', 'Mantık seviyeli TO-220; daha düşük Rds(on) ya da daha küçük akım.'],
      ['AO3400 (SOT-23)', '30 V, 5,7 A mantık seviyeli SMD; 2,5 V gate ile bile iletir.'],
      ['BS170', '2N7000’in 500 mA’lik eşdeğeri; bacak düzeni farklı (D-G-S).'],
      ['TIP120 (Darlington)', 'Bipolar alternatif: daha ucuz ama VCE(sat) ≈ 1 V, çok daha fazla ısı.'],
    ],
    sim: 'Simülatör N-MOSFET’i seçilen modelin eşik gerilimi ve kazanç katsayısıyla kare yasası modeliyle çözer (kanal boyu modülasyonu λ = 0,01). Rds(on) tablodan değil, gate geriliminden hesaplandığı için datasheet değerinden farklı çıkabilir. Gövde diyotu modellenir. Drain akımı model sınırını aşarsa uyarı verir; güç, soğutucusuz anma değerini (IRLZ44N / IRF540N 3 W, 2N7000 0,4 W) uzun süre aşarsa parça ısınıp yanar. Gate kapasitesi ve anahtarlama süreleri, VDSS / VGS kırılması ve sıcaklık etkisi modellenmez.',
  },

  pmos: {
    overview: [
      'P kanallı MOSFET, N-MOSFET’in tümleyenidir: gate source’tan yeterince DÜŞÜK olunca (negatif Vgs) iletir. Source pozitif beslemeye, drain yüke bağlanır; böylece yük, artı taraftan anahtarlanır ve yükün eksi ucu doğrudan GND’de kalır. Akü ile çalışan cihazlarda güç anahtarı, yük paylaşımı ve ters polarite koruması P-MOSFET’in tipik işleridir.',
      'Simülatördeki model IRF9540’tır: −100 V, −19 A, Rds(on) ≤ 0,2 Ω (Vgs = −10 V). Delikler elektronlardan daha yavaş hareket ettiği için aynı boyuttaki bir N-MOSFET’e göre Rds(on) 2 – 3 kat büyüktür; çok büyük akımlarda high-side için N-MOSFET ve gate sürücüsü tercih edilir.',
      'Gate’i kapatmak için source gerilimine çekmek gerekir. Besleme mikrodenetleyici geriliminden büyükse gate, küçük bir NPN ya da N-MOSFET üzerinden GND’ye çekilir, gate–source arasına 10 kΩ çekme direnci konur. Besleme 20 V’u aşıyorsa gate–source gerilimi bir direnç bölücü ya da zener ile ±20 V sınırının altında tutulmalıdır.',
    ],
    absmax: [
      ['Drain–source gerilimi (VDSS)', '−100 V'],
      ['Gate–source gerilimi (VGS)', '±20 V'],
      ['Sürekli drain akımı (kılıf 25 °C)', '−19 A'],
      ['Darbeli drain akımı', '≈ −72 A'],
      ['Güç kaybı', 'Soğutucusuz ≈ 2 – 3 W · kılıf 25 °C’de 150 W'],
      ['Eklem sıcaklığı', '−55 … +175 °C'],
    ],
    elec: [
      ['Vgs(th)', 'ID = −250 µA', '−2,0', '—', '−4,0', 'V'],
      ['Rds(on)', 'VGS = −10 V, ID = −11 A', '—', '—', '0,20', 'Ω'],
      ['Toplam gate yükü Qg', 'VGS = −10 V', '—', '—', '≈ 61', 'nC'],
      ['Giriş kapasitesi Ciss', 'VDS = −25 V', '—', '≈ 1400', '—', 'pF'],
    ],
    package: [
      ['Kılıf', 'TO-220; önden G-D-S, metal sekme drain’e bağlı'],
      ['Isıl direnç (soğutucusuz)', 'RθJA ≈ 62 °C/W'],
    ],
    formulas: [
      { name: 'İletim koşulu', expr: 'VGS = VG − VS ≤ −|Vth| (tam iletim için ≈ −10 V)', note: '' },
      { name: 'İletim kaybı', expr: 'P = ID² · Rds(on)', note: '' },
      { name: 'Gate bölücüsü (VS > 20 V)', expr: 'VGS = −VS · R2 / (R1 + R2)', note: 'R2 gate–source arasında, R1 gate ile sürücü transistör arasında.' },
    ],
    example: {
      title: '12 V / 1 A yükü IRF9540 ile artı taraftan anahtarlamak',
      given: ['Besleme: 12 V (source)', 'Yük: 1 A, drain ile GND arasında', 'Gate: 10 kΩ ile source’a, 2N7000 / BC547 ile GND’ye çekiliyor', 'Rds(on) ≤ 0,2 Ω (VGS = −10 V)'],
      steps: [
        'Sürücü transistör iletince gate ≈ 0 V olur: VGS ≈ −12 V (±20 V sınırı içinde), MOSFET tam iletir.',
        'İletim kaybı: P = 1² · 0,2 = 0,2 W; soğutucusuz sıcaklık artışı ≈ 0,2 · 62 ≈ 12 °C.',
        'Sürücü kapalıyken 10 kΩ gate’i 12 V’a çeker: VGS = 0, yük kapalı.',
      ],
      result: 'Kayıp ≈ 0,2 W; Arduino’nun 5 V’u, ara transistör sayesinde 12 V’luk yükü anahtarlar.',
    },
    test: [
      'Gate ile source’u kısa devre ederek boşalt.',
      'Diyot kademesinde kırmızı prob drain’e, siyah prob source’a: gövde diyotu ≈ 0,4 – 0,6 V; ters yönde OL.',
      'Kırmızı prob source’tayken siyah probla gate’e kısa süre dokun (gate negatif dolar); ardından D–S düşük değer okumalı.',
      'Gate’i source ile tekrar kısa devre et: D–S yeniden OL olmalı.',
    ],
    trouble: [
      ['Yük hiç kapanmıyor', 'Gate source gerilimine çekilmiyor; 10 kΩ gate–source direnci ekle, gate’i doğrudan 5 V pinle sürme.'],
      ['Yük hiç açılmıyor', 'Source ile drain yer değiştirmiş ya da VGS yetersiz (−4 V’tan küçük); gate’i GND’ye çekebildiğini kontrol et.'],
      ['MOSFET ısınıyor', 'VGS yalnızca −4 … −5 V; tam iletim için ≈ −10 V gerekir. Mantık seviyeli P-MOSFET seç.'],
      ['24 V devrede gate bozuldu', 'VGS −20 V sınırını aştı; gate–source arasına 15 V zener ya da bölücü koy.'],
    ],
    equiv: [
      ['IRF9540N', 'Daha yeni sürüm: −23 A, Rds(on) ≤ 0,117 Ω.'],
      ['IRF9Z34N', '−55 V, −19 A, Rds(on) ≤ 0,1 Ω; daha düşük gerilimli işler için.'],
      ['AO3401 (SOT-23)', '−30 V, −4 A mantık seviyeli SMD; pil devrelerinde ters polarite koruması.'],
      ['N-MOSFET + gate sürücü', 'Büyük akımda daha düşük kayıp; bootstrap ya da şarj pompası gerekir.'],
    ],
    sim: 'Simülatör P-MOSFET’i, gerilimleri ve akımı ters çevrilmiş kare yasası N-MOSFET modeliyle çözer (Vth = 2 V); gövde diyotu drain’den source’a modellenir. Rds(on) gate geriliminden hesaplanır, tablodaki 0,2 Ω kullanılmaz; −12 V gate ile simülatördeki direnç gerçek değerden belirgin küçüktür. Güç 3 W’ı uzun süre aşarsa parça ısınıp yanar. Akım sınırı uyarısı, gate kapasitesi, anahtarlama süreleri ve kırılma gerilimleri modellenmez.',
  },

  tip120: {
    overview: [
      'TIP120, tek kılıfta iki NPN transistörün Darlington bağlantısıdır: birincinin emiteri ikincinin bazını sürer, böylece toplam akım kazancı iki kazancın çarpımına (en az 1000) çıkar. Birkaç mA’lik baz akımıyla amperlerce kollektör akımı denetlenebildiği için Arduino pininden doğrudan motor, solenoid, röle grubu ve LED şerit sürmek için yıllarca standart parça olmuştur.',
      'Bedeli gerilim düşümüdür: iki baz–emiter ekleminin seri olması VBE(on)’u ≈ 1,4 V’a çıkarır ve çıkış transistörü hiçbir zaman tam doyuma giremediği için VCE(sat) 1 A’de ≈ 0,9 – 1 V, 3 A’de 2 V’a kadar çıkar. Aynı akımda bir mantık seviyeli MOSFET’ten 10 – 50 kat fazla ısı üretir; 1 A’in üstünde soğutucu neredeyse her zaman gerekir.',
      'Kılıfın içinde iki kaçak direnci (B–E arası ≈ 8 kΩ ve ≈ 120 Ω) ile emiterden kollektöre bağlı bir koruma diyotu bulunur. Bu dahili diyot, endüktif yükün ters gerilimini kırpmaz; motor ve röle için yüke ters paralel ayrı bir serbest geçiş diyotu yine gerekir. Tümleyeni PNP Darlington TIP125’tir.',
    ],
    absmax: [
      ['Kollektör–emiter gerilimi (VCEO)', '60 V'],
      ['Emiter–baz gerilimi (VEBO)', '5 V'],
      ['Kollektör akımı', '5 A sürekli · 8 A tepe'],
      ['Baz akımı', '120 mA'],
      ['Güç kaybı', '2 W (25 °C ortam, soğutucusuz) · 65 W (kılıf 25 °C)'],
      ['Eklem sıcaklığı', '−65 … +150 °C'],
    ],
    elec: [
      ['DC akım kazancı hFE', 'IC = 0,5 A ve 3 A, VCE = 3 V', '1000', '—', '—', '—'],
      ['VCE(sat)', 'IC = 3 A, IB = 12 mA', '—', '—', '2,0', 'V'],
      ['VCE(sat)', 'IC = 5 A, IB = 20 mA', '—', '—', '4,0', 'V'],
      ['VBE(on)', 'IC = 3 A, VCE = 3 V', '—', '≈ 1,4 – 1,8', '2,5', 'V'],
      ['Isıl direnç (eklem–ortam)', '—', '—', '62,5', '—', '°C/W'],
      ['Isıl direnç (eklem–kılıf)', '—', '—', '1,92', '—', '°C/W'],
    ],
    package: [
      ['Kılıf', 'TO-220; önden B-C-E'],
      ['Metal sekme', 'Kollektöre bağlı: soğutucu başka bir potansiyeldeyse mika ve yalıtkan burç kullan'],
    ],
    formulas: [
      { name: 'Darlington kazancı', expr: 'β ≈ β1 · β2', note: '' },
      { name: 'Baz direnci', expr: 'RB = (Vpin − VBE(on)) / (IC / βzorlanmış),  βzorlanmış ≈ 250', note: 'Datasheet doyum değerleri IC / IB = 250 ile verilir.' },
      { name: 'Harcanan güç', expr: 'P ≈ VCE(sat) · IC', note: '' },
      { name: 'Eklem sıcaklığı', expr: 'Tj = Tortam + P · RθJA', note: 'Soğutucusuz RθJA = 62,5 °C/W.' },
    ],
    example: {
      title: 'Arduino ile 12 V / 1,5 A motoru TIP120 ile sürmek',
      given: ['Motor akımı: 1,5 A (12 V)', 'Pin: 5 V', 'VBE(on) ≈ 1,4 V, VCE(sat) ≈ 1,0 V', 'Zorlanmış β = 250'],
      steps: [
        'Baz akımı: 1,5 / 250 = 6 mA → RB = (5 − 1,4) / 0,006 = 600 Ω; 560 Ω ile IB ≈ 6,43 mA.',
        'Harcanan güç: 1,0 · 1,5 = 1,5 W.',
        'Soğutucusuz eklem sıcaklığı: 25 + 1,5 · 62,5 ≈ 119 °C; 150 °C sınırına yakın ve motor kalkış akımında aşılır → küçük bir TO-220 soğutucu gerekir.',
        'Motora ters paralel 1N4007 (ya da 1N5819) serbest geçiş diyotu eklenir.',
      ],
      result: 'RB = 560 Ω, soğutuculu TIP120; kayıp ≈ 1,5 W (aynı işte IRLZ44N ≈ 0,06 W ısıtır).',
    },
    test: [
      'Diyot kademesinde kırmızı prob B, siyah prob E: iki seri eklem ve iç dirençler nedeniyle ölçü aletine göre değişen bir değer (≈ 0,6 – 1,2 V) okunur.',
      'Kırmızı prob E, siyah prob C: dahili koruma diyotu ≈ 0,5 – 0,7 V gösterir; ters yönde OL.',
      'C–E’ye 12 V ve 100 Ω yük bağla; baza 1 kΩ üzerinden 5 V verince yük gerilimi neredeyse tamamen görülmeli, baz açılınca kesilmeli.',
    ],
    trouble: [
      ['Yük tam güç almıyor', 'VCE(sat) ≈ 1 – 2 V düşüyor; bu Darlington’ın doğasıdır. 5 V yükler için MOSFET kullan.'],
      ['Transistör çok ısınıyor', 'P = VCE · IC; 1 A üstünde soğutucu tak ya da MOSFET’e geç.'],
      ['Soğutucu takınca devre kısa devre oldu', 'Metal sekme kollektördür; soğutucu GND’ye değiyorsa mika ve burç kullan.'],
      ['Motor kapanınca transistör bozuldu', 'Dahili diyot yüke değil transistöre paraleldir; motora ayrıca ters paralel diyot ekle.'],
    ],
    equiv: [
      ['TIP121 / TIP122', 'Aynı aile, VCEO 80 V / 100 V.'],
      ['TIP125 / TIP127', 'PNP Darlington tümleyenler (high-side).'],
      ['ULN2003', '7 kanallı Darlington dizisi (500 mA / kanal), dahili serbest geçiş diyotlu.'],
      ['IRLZ44N', 'Mantık seviyeli MOSFET: aynı akımda çok daha düşük kayıp.'],
    ],
    sim: 'Simülatör TIP120’yi baz–emiter arasında ≈ 1,35 V düşüren bir diyot ve kollektörde β = 1000 ile çarpılan, VCE ≈ 0,75 V civarında yumuşakça doyuma giren bir akım kaynağı olarak modeller; bölge (kesim / aktif / doyum) raporlanır. Güç 2 W’ı (soğutucusuz) uzun süre aşarsa ısıl model parçayı yakar. Dahili koruma diyotu ve kaçak dirençleri, 5 A akım sınırı uyarısı, soğutucu ve VCEO kırılması modellenmez.',
  },

  scr: {
    overview: [
      'Tristör (SCR, silisyum kontrollü doğrultucu), P-N-P-N dört katmanlı bir anahtardır. İç yapısı birbirini besleyen bir PNP ve bir NPN transistör gibidir: kapıya (G) küçük bir akım darbesi verilince iki transistör birbirini iletime sokar ve tristör anottan katoda iletir. Bundan sonra kapı sinyali kesilse bile iletim sürer (mandallama); tristör ancak anot akımı tutma akımının (IH) altına inince söner.',
      'Bu davranış iki ana kullanım doğurur. DC devrelerde tek tetiklemeyle sürekli çalışan bir mandal elde edilir: alarm devresinde sensör bir kez tetikleyince siren, reset butonuyla akım kesilene kadar çalmaya devam eder; aşırı gerilim korumasında (crowbar) tristör beslemeyi kısa devre edip sigortayı attırır. AC devrelerde ise akım her yarım periyodun sonunda sıfıra indiği için tristör kendiliğinden söner; tetikleme açısı değiştirilerek yüke giden güç ayarlanır (faz kontrolü).',
      'Simülatördeki model 2N5060’tır: TO-92 kılıfta, 30 V ve 0,8 A’lik, kapısı çok hassas (IGT ≤ 200 µA) bir tristördür; bu yüzden mikrodenetleyici pininden ya da bir sensörden doğrudan tetiklenebilir. Hassas kapı gürültüye de duyarlıdır: datasheet değerleri kapı ile katot arasında 1 kΩ direnç (RGK) ile verilir ve bu direnç istenmeyen tetiklemeyi önler.',
    ],
    absmax: [
      ['Tepe tekrarlı kesim gerilimi (VDRM, VRRM)', '30 V (2N5064: 200 V)'],
      ['RMS iletim akımı (IT(RMS))', '0,8 A'],
      ['Tek darbe akımı (ITSM, 60 Hz yarım periyot)', '10 A'],
      ['Kapı tepe gücü (PGM)', '0,1 W'],
      ['Kapı ters gerilimi (VRGM)', '5 V'],
      ['Eklem sıcaklığı', '−40 … +125 °C'],
    ],
    elec: [
      ['Kapı tetikleme akımı (IGT)', 'VAK = 7 V, RL = 100 Ω', '—', '—', '200', 'µA'],
      ['Kapı tetikleme gerilimi (VGT)', 'VAK = 7 V, RL = 100 Ω', '—', '—', '0,8', 'V'],
      ['Tutma akımı (IH)', 'RGK = 1 kΩ', '—', '—', '5', 'mA'],
      ['İletim gerilimi (VTM)', 'ITM = 1,2 A', '—', '—', '1,7', 'V'],
      ['Kesimde kaçak (IDRM)', 'VDRM, 25 °C, RGK = 1 kΩ', '—', '—', '10', 'µA'],
    ],
    package: [
      ['Kılıf', 'TO-92; düz yüz önde K – G – A'],
      ['Bacak aralığı', '1,27 mm'],
    ],
    formulas: [
      { name: 'Kapı direnci', expr: 'RG = (Vtetik − VGT) / IG', note: 'IG, IGT’nin 2 – 5 katı seçilir; RGK akımı da hesaba katılır.' },
      { name: 'Söndürme koşulu', expr: 'IA < IH', note: 'DC’de anot akımı kesilir ya da tristör kısa devre edilir.' },
      { name: 'İletim kaybı', expr: 'P ≈ VT · IA', note: 'VT ≈ 0,9 – 1,7 V.' },
      { name: 'Faz kontrollü yarım dalga', expr: 'Vort = Vm · (1 + cos α) / 2π', note: 'α: tetikleme açısı.' },
    ],
    example: {
      title: 'Kapı sensörlü alarm mandalı (12 V, 30 mA buzzer)',
      given: ['Yük: 12 V buzzer, 30 mA (anot ile +12 V arasında)', 'Tetik: 5 V sinyal, RG = 3,9 kΩ', 'Kapı–katot direnci RGK = 1 kΩ', 'VGT ≈ 0,65 V'],
      steps: [
        'RG’den gelen akım: (5 − 0,65) / 3900 ≈ 1,115 mA.',
        'RGK’ye giden: 0,65 / 1000 = 0,65 mA; kapıya kalan ≈ 0,465 mA > IGT = 200 µA → tetiklenir.',
        'Anot akımı 30 mA, tutma akımının (5 mA) çok üstünde: tetik sinyali kalksa da buzzer çalmaya devam eder.',
        'Söndürmek için anot hattına seri normalde kapalı bir buton konur; basılınca akım sıfıra iner ve mandal çözülür.',
      ],
      result: 'RG = 3,9 kΩ + RGK = 1 kΩ ile güvenilir tetikleme; tristör kaybı ≈ 0,9 V · 30 mA ≈ 27 mW.',
    },
    test: [
      'Diyot kademesinde kırmızı prob G, siyah prob K: ≈ 0,5 – 0,7 V (kapı eklemi). Ters yönde OL ya da RGK benzeri yüksek değer.',
      'A–K arası iki yönde de OL olmalı.',
      'Basit test devresi: 9 V – 470 Ω – LED – anot, katot GND. Kapıya 10 kΩ ile kısa süre 9 V dokundur: LED yanar ve kapı ayrılınca da yanık kalır.',
      'Pil bağlantısını bir an kesince LED söner ve yeniden tetiklenene kadar sönük kalır.',
    ],
    trouble: [
      ['Tristör kendiliğinden tetikleniyor', 'Hassas kapı gürültü topluyor; kapı ile katot arasına 1 kΩ ve gerekirse 10 – 100 nF koy.'],
      ['Tetik kalkınca yük de sönüyor', 'Anot akımı tutma akımının (5 mA) altında; yükü artır ya da anoda paralel bir direnç ekle.'],
      ['DC’de hiç sönmüyor', 'Mandallama normaldir; anot akımını kesen bir reset butonu ya da söndürme devresi gerekir.'],
      ['Tristör ısınıp bozuldu', 'Akım 0,8 A RMS’yi aştı; daha büyük tristör (TYN612, BT151) seç.'],
    ],
    equiv: [
      ['2N5064', 'Aynı kılıf ve kapı hassasiyeti, 200 V; şebeke altı uygulamalar.'],
      ['MCR100-6', '0,8 A, 400 V hassas kapılı TO-92 tristör.'],
      ['BT151 / TYN612', '12 A, 500 – 600 V TO-220 güç tristörleri; kapı akımı mA seviyesinde.'],
      ['Triyak (BT136)', 'AC’de iki yönde iletmesi gerekiyorsa.'],
    ],
    sim: 'Simülatörde tristör iki durumlu bir eleman olarak modellenir: kapı–katot eklemi bir diyottur; kapı akımı 200 µA’i aşar ve anot–katot gerilimi 0,5 V’un üstündeyse tetiklenir ve ≈ 0,95 V düşüren bir diyot gibi iletir. Anot akımı 5 mA’in altına inince (ve kapı akımı yoksa) söner. 0,8 A üstünde uyarı verir. Kırılma ile kendiliğinden iletim (VDRM), dv/dt ile tetiklenme, açılma/kapanma süreleri ve ısınma modellenmez.',
  },

  triac: {
    overview: [
      'Triyak (TRIAC), ters paralel bağlı iki tristöre eşdeğer, iki yönde iletebilen bir AC anahtarıdır. Ana uçları MT1 ve MT2, kontrol ucu G’dir; kapı akımı MT1’e göre pozitif ya da negatif olabilir. Bir kez tetiklenince akım sıfıra inene kadar iletir; şebekede her yarım periyodun sonunda (100 Hz’de bir) kendiliğinden söner ve yeniden tetiklenmeyi bekler.',
      'Lamba dimmerleri, fan hız ayarı, ısıtıcı kontrolü ve katı hal röleleri (SSR) triyakın tipik kullanımıdır. Dimmerde bir RC zamanlayıcı ve DIAC, her yarım periyotta belirli bir açıda kapıyı tetikler; mikrodenetleyiciyle sürmede ise MOC3021 (rastgele faz) ya da MOC3041 (sıfır geçiş) gibi bir optotriyak hem tetikler hem de düşük gerilim tarafını şebekeden yalıtır.',
      'Simülatördeki model BT136-600E’dir: TO-220 kılıfta 600 V, 4 A RMS. “E” sürümü hassas kapılıdır (1., 2. ve 3. kadranda IGT ≤ 10 mA). Metal sekme MT2’ye bağlıdır ve şebeke potansiyelindedir; soğutucuya yalıtılarak bağlanmalıdır. Endüktif yüklerde (motor) akım ile gerilim arasındaki faz farkı yanlış tetiklemeye yol açtığı için MT1–MT2 arasına RC söndürücü (snubber) konur.',
    ],
    absmax: [
      ['Tepe tekrarlı kesim gerilimi (VDRM)', '600 V'],
      ['RMS iletim akımı (IT(RMS))', '4 A (sekme ≤ 107 °C)'],
      ['Tek darbe akımı (ITSM, 20 ms)', '25 A'],
      ['Kapı tepe akımı (IGM)', '2 A'],
      ['Kapı ortalama gücü (PG(AV))', '0,5 W'],
      ['Eklem sıcaklığı', 'en çok 125 °C'],
    ],
    elec: [
      ['Kapı tetikleme akımı (IGT), 1. – 3. kadran', 'VD = 12 V', '—', '—', '10', 'mA'],
      ['Kapı tetikleme akımı (IGT), 4. kadran', 'VD = 12 V', '—', '—', '25', 'mA'],
      ['Kapı tetikleme gerilimi (VGT)', 'VD = 12 V', '—', '≈ 0,7', '1,5', 'V'],
      ['Tutma akımı (IH)', 'VD = 12 V', '—', '—', '15', 'mA'],
      ['İletim gerilimi (VT)', 'IT = 5 A', '—', '≈ 1,4', '1,7', 'V'],
      ['Kritik dv/dt', 'VDM = 402 V, kapı açık', '—', '≈ 50', '—', 'V/µs'],
      ['Isıl direnç (eklem–ortam)', 'serbest hava', '—', '60', '—', '°C/W'],
    ],
    package: [
      ['Kılıf', 'TO-220; önden MT1 – MT2 – G'],
      ['Metal sekme', 'MT2’ye bağlı (şebeke potansiyeli!)'],
    ],
    formulas: [
      { name: 'Yük akımı', expr: 'I = P / VRMS', note: 'Rezistif yük için.' },
      { name: 'Triyak kaybı (yaklaşık)', expr: 'P ≈ VT · Iort ≈ VT · 0,9 · IRMS', note: 'Kabaca VT · IRMS ile üst sınır alınabilir.' },
      { name: 'Optotriyak kapı direnci', expr: 'RG ≥ Vtepe / ITSM(opto)', note: 'MOC3021 için ITSM = 1 A → 230 V’ta ≥ 325 Ω.' },
      { name: 'Faz kontrollü RMS gerilim', expr: 'VRMS(α) = V · √(1 − α/π + sin 2α / 2π)', note: 'α radyan; dimmer çıkışı.' },
    ],
    example: {
      title: '230 V / 100 W lambayı MOC3021 + BT136 ile anahtarlamak',
      given: ['Şebeke: 230 V RMS', 'Yük: 100 W akkor lamba', 'BT136: VT ≈ 1,1 V, RθJA = 60 °C/W', 'Optotriyak: MOC3021 (ITSM 1 A)'],
      steps: [
        'Yük akımı: 100 / 230 ≈ 0,435 A RMS (4 A sınırının çok altında).',
        'Triyak kaybı ≈ 1,1 · 0,435 ≈ 0,48 W → soğutucusuz sıcaklık artışı ≈ 0,48 · 60 ≈ 29 °C; soğutucu gerekmez.',
        'Kapı direnci: 230 · √2 / 1 A ≈ 325 Ω → 330 Ω (1/2 W).',
        'MOC3021 LED’i Arduino pininden 5 V – 1,2 V / 330 Ω ≈ 11,5 mA ile sürülür (MOC3021 en az 15 mA ister; 220 Ω ile ≈ 17 mA seçilir).',
      ],
      result: 'RG = 330 Ω, LED direnci 220 Ω; triyak ≈ 0,5 W harcar, soğutucusuz çalışır. Şebeke tarafı yalnız deneyimli kişilerce kurulmalıdır.',
    },
    test: [
      'Ω kademesinde MT1–MT2 arası iki yönde de çok yüksek (OL) olmalı.',
      'G–MT1 arası iki yönde birkaç on – birkaç yüz Ω okunur (kapı eklemi); G–MT2 arası OL.',
      'Güvenli test: 12 V AC (trafo) – 12 V ampul – MT2, MT1 trafoya. Kapıya 1 kΩ ile MT2’den kısa süre gerilim ver: ampul yanar ve kapı ayrılınca söner (AC’de her yarım periyotta yeniden tetik gerekir).',
      'Şebekede test etme; yalıtım trafosu ve sigorta olmadan çalışmak hayati tehlikedir.',
    ],
    trouble: [
      ['Motor yükünde triyak kapanmıyor', 'Komütasyon dv/dt’si aşılıyor; MT1–MT2’ye RC snubber (ör. 39 Ω + 47 nF X2) ekle ya da snubber’sız (BTA16-600BW) triyak kullan.'],
      ['Lamba titreşiyor', 'Kapı akımı sınırda (özellikle 4. kadranda 25 mA gerekir); kapı direncini küçült ya da 1. – 3. kadranda tetikle.'],
      ['Triyak sürekli iletimde kaldı', 'Kısa devre olmuş (aşırı akım/ısı) ya da DC ile denenmiş; DC’de akım sıfıra inmediği için söndürmez.'],
      ['Soğutucuya dokununca çarpıyor', 'Sekme MT2’dir; yalıtkan altlık ve burç kullan ya da BTA serisi (yalıtılmış sekme) seç.'],
    ],
    equiv: [
      ['BTA16-600B', '16 A, 600 V; yalıtılmış sekmeli (BTA) ve snubber’sız sürümleri (BW) vardır.'],
      ['BT137-600E', '8 A sürüm; aynı kılıf ve bacak düzeni.'],
      ['MOC3041 + triyak', 'Sıfır geçişte anahtarlama: ısıtıcı ve lamba açma/kapama için daha az parazit.'],
      ['Katı hal rölesi (SSR-25DA)', 'Optotriyak, triyak ve snubber hazır modülde; 3 – 32 V DC girişle sürülür.'],
    ],
    sim: 'Simülatörde triyak iki yönlü kapı diyotu ve iletimde ters paralel iki diyot (≈ 1,1 V, 1 A’de) olarak modellenir: kapı akımı iki yönde de 10 mA’i aşar ve MT2–MT1 gerilimi 0,5 V’tan büyükse tetiklenir, akım 10 mA’in altına inince söner. 4 A üstünde uyarı verir. Kadranlara göre farklı IGT, dv/dt ve komütasyon sorunları, ısınma ve 600 V kırılması modellenmez.',
  },

  tvs: {
    overview: [
      'TVS (geçici gerilim bastırıcı) diyotu, büyük alanlı ve çığ kırılmasına göre tasarlanmış bir zener diyottur. Normal çalışma geriliminde (VRWM) yalnızca µA seviyesinde kaçak geçirir; bir sıçrama kırılma gerilimini (VBR) aşınca pikosaniyeler içinde iletime geçer ve fazla enerjiyi ısıya çevirerek hattı kenetleme gerilimine (VC) sınırlar. Elektrostatik boşalma (ESD), endüktif yüklerin kapanması, yıldırım kaynaklı indüksiyon ve araç elektriğindeki “load dump” darbeleri tipik tehditlerdir.',
      'Simülatördeki P6KE…CA ailesi 10/1000 µs darbede 600 W tepe güç taşır; “CA” eki çift yönlü (iki sırt sırta zener) olduğunu gösterir, bu yüzden AC hatlarda ve kutup yönü önemsiz yerlerde kullanılır. Kartta seçilebilen 6,8 – 33 V değerleri, parçanın adındaki nominal kırılma gerilimidir (ör. P6KE15CA: VBR ≈ 15 V, VRWM 12,8 V).',
      'Seçimde üç değer birlikte düşünülür: VRWM, hattın en yüksek normal geriliminden büyük olmalı; VC (tepe darbe akımında kenetleme), korunan devrenin dayanabileceği gerilimden küçük olmalı; tepe güç, beklenen darbenin enerjisini karşılamalı. VC her zaman VBR’den belirgin büyüktür (≈ 1,4 – 1,6 kat). TVS sürekli aşırı gerilimi taşıyamaz: önüne bir sigorta ya da polyfuse konur.',
    ],
    absmax: [
      ['Tepe darbe gücü (PPPM, 10/1000 µs)', '600 W'],
      ['Sürekli güç (PM, bacak sıcaklığı 75 °C)', '5 W'],
      ['Eklem sıcaklığı', '−55 … +175 °C'],
      ['Tepe darbe akımı (IPP)', 'Modele göre: 6,8 V ≈ 57 A · 15 V ≈ 28 A · 33 V ≈ 13 A'],
    ],
    elec: [
      ['Ters çalışma gerilimi VRWM (P6KE6.8CA)', '—', '—', '5,8', '—', 'V'],
      ['Kırılma gerilimi VBR (P6KE6.8CA)', 'IT = 10 mA', '6,45', '6,8', '7,14', 'V'],
      ['Kenetleme gerilimi VC (P6KE6.8CA)', 'IPP ≈ 57 A', '—', '—', '10,5', 'V'],
      ['VRWM / VC (P6KE12CA)', 'IPP ≈ 36 A', '—', '10,2 / —', '16,7', 'V'],
      ['VRWM / VC (P6KE15CA)', 'IPP ≈ 28 A', '—', '12,8 / —', '21,2', 'V'],
      ['VRWM / VC (P6KE24CA)', 'IPP ≈ 18 A', '—', '20,5 / —', '33,2', 'V'],
      ['VRWM / VC (P6KE33CA)', 'IPP ≈ 13 A', '—', '28,2 / —', '45,7', 'V'],
    ],
    package: [
      ['Kılıf', 'DO-15 (DO-204AC), Ø3,5 × 7,6 mm'],
      ['İşaret', 'Çift yönlü (CA) gövdede bant yoktur; tek yönlü (A) türde bant katottur'],
    ],
    formulas: [
      { name: 'Seçim koşulu', expr: 'VRWM ≥ Vhat,max   ve   VC ≤ Vkorunan,max', note: '' },
      { name: 'Tepe darbe gücü', expr: 'PPP = VC · IPP', note: 'Darbe süresi kısaldıkça taşınabilen güç artar.' },
      { name: 'Kaynak dirençli darbede akım', expr: 'IPP ≈ (Vdarbe − VC) / Rkaynak', note: 'Kaynak direnci büyükse TVS’in akımı ve gücü azalır.' },
    ],
    example: {
      title: '12 V besleme girişini korumak',
      given: ['Hat: 12 V (en çok 12,6 V)', 'Korunan devre: girişte 35 V’a dayanan regülatör', 'Aday: P6KE15CA (VRWM 12,8 V, VC 21,2 V @ 28 A)'],
      steps: [
        'VRWM = 12,8 V ≥ 12,6 V: normal çalışmada TVS iletmez, kaçak µA seviyesinde kalır.',
        'En kötü darbede kenetleme 21,2 V; regülatörün 35 V sınırının altında.',
        'Tepe güç: 21,2 · 28 ≈ 594 W → 600 W sınırına uygun.',
        'Önüne 1 A polyfuse konur: uzun süreli aşırı gerilimde TVS ısınıp kısa devre olursa sigorta açar.',
      ],
      result: 'P6KE15CA + polyfuse; darbede giriş ≈ 21 V’ta kenetlenir.',
    },
    test: [
      'Ω kademesinde iki yönde de çok yüksek direnç (OL) okunmalı; düşük direnç kısa devre olmuş TVS demektir (aşırı yüklenen TVS genellikle kısa devre bozulur).',
      'Kırılma gerilimini ölçmek için: VBR’den yüksek ayarlı bir kaynak, 1 kΩ seri direnç ve TVS. Uçlarında ≈ VBR (6,8 V model için 6,45 – 7,14 V) görülmeli; çift yönlüde iki yönde de aynı.',
      'Diyot kademesi çift yönlü TVS’de iki yönde de OL gösterir; bu normaldir.',
    ],
    trouble: [
      ['Normal çalışmada TVS ısınıyor', 'VRWM hat geriliminin altında; bir üst değeri seç (12 V hat için 15 V model).'],
      ['Koruma olmasına rağmen devre bozuldu', 'VC korunan parçanın sınırından büyük ya da TVS bağlantı yolu uzun (endüktans); TVS’i konnektörün dibine, kısa yolla koy.'],
      ['Sigorta sürekli atıyor', 'TVS kısa devre olmuş; ölç ve değiştir. Sürekli aşırı gerilimin kaynağını bul.'],
      ['Veri hattında sinyal bozuluyor', 'P6KE’nin kapasitesi (yüzlerce – binlerce pF) hızlı hatlar için büyük; düşük kapasiteli ESD dizisi (TPD4E05, PESD) kullan.'],
    ],
    equiv: [
      ['P6KE…A (tek yönlü)', 'DC hatlarda; ters yönde normal diyot gibi iletir ve ters polariteyi de kenetler.'],
      ['SMBJ / SMAJ serisi', 'Aynı işlev, 600 W / 400 W yüzey montaj kılıf.'],
      ['1.5KE serisi', '1500 W; daha güçlü darbeler için.'],
      ['Varistör (MOV)', 'Daha büyük enerji, daha ucuz; ama yavaş, yıpranır ve kenetleme gerilimi daha yüksektir.'],
    ],
    sim: 'Simülatör TVS’i iç düğümde sırt sırta iki zener diyot olarak modeller: iki yönde de seçilen kırılma geriliminde keskin biçimde iletir. Akım 0,5 A’i aşarsa uyarı verir, ancak parça ısınmaz ve yanmaz; darbe gücü/enerji sınırı, kenetleme geriliminin akımla yükselmesi (VC), eklem kapasitesi ve tepki süresi modellenmez.',
  },

  mov: {
    overview: [
      'Metal oksit varistör (MOV), sıkıştırılmış çinko oksit taneciklerinden yapılmış, gerilime bağlı bir dirençtir. Tanecik sınırları küçük diyotlar gibi davranır; anma geriliminin altında direnç megaohm seviyesindedir, eşik aşılınca birkaç dekat düşer ve sıçramayı kırpar. İki yönde aynı davrandığı için hem AC hem DC hatlarda kullanılır ve kutupsuzdur.',
      'Kartta seçilen değer, 1 mA’de ölçülen varistör gerilimidir (07D220K = 7 mm disk, 22 V, ±%10). Varistör gerilimiyle birlikte iki sınır verilir: sürekli uygulanabilecek en yüksek AC ve DC gerilim (22 V model için ≈ 14 V AC / 18 V DC) ile tepe akımda kenetleme gerilimi (≈ 43 V). Kenetleme, TVS diyota göre çok daha yumuşaktır: akım arttıkça gerilim belirgin biçimde yükselir.',
      'MOV’un üstünlüğü, boyutuna göre çok büyük enerji soğurabilmesidir; şebeke girişlerinde, priz koruyucularında ve röle kontaklarında yaygındır. Her büyük darbede biraz yıpranır, kaçak akımı artar ve ömrünün sonunda ısınıp kısa devre olabilir. Bu yüzden mutlaka bir sigortanın arkasına, yükle paralel bağlanır; şebeke uygulamalarında termal sigortalı türler tercih edilir.',
    ],
    absmax: [
      ['En yüksek sürekli gerilim (22 V model)', '≈ 14 V AC (RMS) · ≈ 18 V DC'],
      ['Tepe darbe akımı (8/20 µs, 7 mm, düşük gerilimli)', '≈ 250 A (bir kez)'],
      ['Soğurulan enerji (10/1000 µs, 22 V model)', '≈ 1 J'],
      ['Ortalama güç kaybı', '≈ 0,02 W (7 mm)'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
    ],
    elec: [
      ['Varistör gerilimi (07D220K)', 'I = 1 mA DC', '19,8', '22', '24,2', 'V'],
      ['Kenetleme gerilimi (07D220K)', 'Ip ≈ 2,5 A, 8/20 µs', '—', '—', '≈ 43', 'V'],
      ['Varistör gerilimi toleransı (K)', '1 mA', '−10', '—', '+10', '%'],
      ['Kapasite (7 mm, düşük gerilim)', '1 kHz', '—', '≈ 1 – 3', '—', 'nF'],
      ['Tepki süresi', '—', '—', '< 25', '—', 'ns'],
    ],
    package: [
      ['Kılıf', 'Ø7 mm disk (07D), mavi epoksi kaplama, radyal'],
      ['Bacak aralığı', '5 mm'],
      ['Kod', '07D220K: 07 = disk çapı (mm), 22 × 10⁰ = 22 V, K = ±%10'],
    ],
    formulas: [
      { name: 'Seçim koşulu', expr: 'VDC,max(MOV) ≥ 1,1 – 1,2 · Vhat,max', note: 'AC hatta VRMS,max ile karşılaştırılır.' },
      { name: 'Akım–gerilim ilişkisi', expr: 'I ≈ k · V^α,  α ≈ 20 – 50', note: 'TVS diyotta α çok daha büyüktür (daha keskin).' },
      { name: 'Darbe enerjisi', expr: 'E ≈ VC · Ip · t', note: 'Dikdörtgene yakın darbe için kaba tahmin.' },
    ],
    example: {
      title: '12 V DC adaptör girişine MOV seçmek',
      given: ['Adaptör: 12 V, en çok %10 fazla (13,2 V)', 'Aday: 07D220K (VDC,max ≈ 18 V, VC ≈ 43 V)', 'Korunan devre: 50 V’a dayanan regülatör girişi'],
      steps: [
        'En yüksek hat gerilimi: 12 · 1,1 = 13,2 V; 18 V’luk sürekli sınırın altında, MOV normalde iletmez.',
        'Bir alt model 07D180K’nın DC sınırı ≈ 14 V; pay çok az kalır, 22 V seçilir.',
        'Darbede kenetleme ≈ 43 V < 50 V: regülatör korunur. Daha düşük kenetleme gerekirse paralel TVS (P6KE18CA) eklenir.',
      ],
      result: '07D220K + önünde sigorta; normalde akım çekmez, darbede hattı ≈ 43 V’a sınırlar.',
    },
    test: [
      'Ω kademesinde iki yönde de çok yüksek direnç (OL ya da MΩ) okunmalı.',
      'Birkaç kΩ ya da daha düşük okunuyorsa MOV yıpranmış ya da kısa devre olmuştur; değiştir.',
      'Gövdede çatlak, kararma ya da şişme varsa ölçüm iyi çıksa bile MOV değiştirilir.',
      'Varistör gerilimini ölçmek için: 1 mA’e sınırlı ayarlı kaynakla gerilimi artır; 1 mA’de nominal değerin ±%10’u okunmalı.',
    ],
    trouble: [
      ['Sigorta açılışta atıyor', 'MOV gerilimi hat için düşük ya da MOV kısa devre olmuş; sürekli gerilim sınırını kontrol et.'],
      ['MOV ısınıyor', 'Hat gerilimi sürekli sınıra çok yakın; bir üst değere geç.'],
      ['MOV patladı/çatladı', 'Darbe enerjisi sınırı aşıldı; daha büyük çaplı (10D, 14D, 20D) MOV seç ve sigortayı kontrol et.'],
      ['Koruma var ama hassas devre yine bozuldu', 'MOV’un kenetleme gerilimi yüksek; ikinci kademe olarak seri direnç + TVS ekle.'],
    ],
    equiv: [
      ['10D / 14D / 20D serisi', 'Aynı gerilimler, daha büyük disk: darbe akımı ve enerji birkaç kat artar.'],
      ['14D471K', 'Şebeke (230 V AC) için standart değer: 470 V varistör gerilimi.'],
      ['TVS diyot (P6KE)', 'Daha keskin ve hızlı kenetleme, yıpranmaz; ama enerji kapasitesi daha küçük.'],
      ['Gaz deşarj tüpü (GDT)', 'Çok büyük darbe akımı (kA), çok düşük kapasite; telekom hatları için.'],
    ],
    sim: 'Simülatör varistörü, TVS ile aynı sırt sırta zener yapısıyla ama çok daha yumuşak bir kırılma eğrisiyle modeller: seçilen gerilimin civarında akım yavaşça artar. Akım 1 A’i aşarsa uyarı verir; ısınma, darbe enerjisi sınırı, her darbede yıpranma, kapasite ve yanma modellenmez.',
  },

  photodiode: {
    overview: [
      'Fotodiyot, eklem bölgesine düşen ışığın elektron–delik çiftleri ürettiği ve bu çiftlerin ters yönde bir akım (fotoakım) oluşturduğu bir diyottur. Fotoakım ışık şiddetiyle birkaç dekat boyunca doğrusal artar; bu doğrusallık ve hız onu LDR ve fototransistörden ayırır. Işık ölçerler, optik veri alıcıları, nabız oksimetreleri, barkod okuyucular ve optik enkoderler fotodiyot kullanır.',
      'BPW34, P ile N bölgeleri arasında katkısız geniş bir “I” katmanı olan PIN tipidir. 7,5 mm²’lik geniş ışık alanı sayesinde 1000 lx’te ≈ 50 µA üretir ve yükselme süresi ≈ 100 ns’dir. Spektral duyarlılığı 430 – 1100 nm arasındadır ve 900 nm civarında en yüksektir; yani görünür ışığın yanında kızılötesine de duyarlıdır.',
      'İki çalışma biçimi vardır. Fotovoltaik modda diyot kutuplanmaz, akım bir transempedans yükseltecine verilir: karanlık akım sıfırdır ve en düşük gürültü elde edilir. Fotoiletken modda katot pozitife bağlanarak ters kutuplanır: eklem kapasitesi azalır, tepki hızlanır ve basit bir yük direnciyle akım gerilime çevrilir. Simülatördeki bağlantı ikincisidir.',
    ],
    absmax: [
      ['Ters gerilim (VR)', '32 V (Vishay sürümü 60 V)'],
      ['Güç kaybı', '≈ 150 mW'],
      ['Çalışma sıcaklığı', '−40 … +100 °C'],
    ],
    elec: [
      ['Fotoakım (ters)', 'EA = 1 klx (standart ışık A), VR = 5 V', '—', '≈ 50', '—', 'µA'],
      ['Karanlık akım', 'VR = 10 V', '—', '≈ 2', '30', 'nA'],
      ['Açık devre gerilimi', 'EA = 1 klx', '—', '≈ 350', '—', 'mV'],
      ['Eklem kapasitesi', 'VR = 0 V', '—', '≈ 70', '—', 'pF'],
      ['Eklem kapasitesi', 'VR = 3 V', '—', '≈ 25', '—', 'pF'],
      ['Yükselme / düşme süresi', 'RL = 1 kΩ, VR = 10 V', '—', '≈ 100', '—', 'ns'],
      ['Yarım duyarlılık açısı', '—', '—', '±65', '—', '°'],
    ],
    package: [
      ['Kılıf', 'DIL plastik, 5,4 × 4,3 × 3,2 mm; ışık alanı 2,65 × 2,65 mm'],
      ['Bacak aralığı', '5,08 mm'],
      ['Katot işareti', 'Gövde üstündeki çentik / işaretli bacak'],
    ],
    formulas: [
      { name: 'Fotoakım', expr: 'Iph ≈ 50 µA · (E / 1000 lx)', note: 'Işık kaynağının spektrumuna bağlıdır.' },
      { name: 'Yük dirençli çıkış', expr: 'Vçıkış = Iph · RL', note: 'Vçıkış, besleme geriliminin birkaç yüz mV altında doyar.' },
      { name: 'Transempedans yükselteci', expr: 'Vçıkış = Iph · Rf', note: 'Diyot 0 V’ta kalır; doğrusallık ve hız en iyidir.' },
      { name: 'Bant genişliği', expr: 'f−3dB ≈ 1 / (2π · RL · Cj)', note: 'Büyük RL duyarlılığı artırır ama yavaşlatır.' },
    ],
    example: {
      title: 'Arduino ile 0 – 5000 lx ışık ölçümü',
      given: ['Besleme: 5 V; katot 5 V’a, anot RL üzerinden GND’ye', 'Duyarlılık: 50 µA / 1000 lx', 'Arduino ADC: 10 bit, 5 V'],
      steps: [
        '5000 lx’te fotoakım: 5 · 50 µA = 250 µA. Tam ölçek için RL = 5 V / 250 µA = 20 kΩ.',
        'Doyuma pay için 18 kΩ seçilir: 5000 lx’te Vçıkış = 250 µA · 18 kΩ = 4,5 V.',
        'ADC adımı 5 / 1023 ≈ 4,89 mV → 4,89 mV / 18 kΩ ≈ 0,27 µA → ≈ 5,4 lx çözünürlük.',
        'Bant genişliği: Cj ≈ 25 pF ile f ≈ 1 / (2π · 18 kΩ · 25 pF) ≈ 350 kHz; ADC’den çok daha hızlı.',
      ],
      result: 'RL = 18 kΩ → 0 – 5000 lx için 0 – 4,5 V, ≈ 5 lx çözünürlük',
    },
    test: [
      'Multimetreyi µA DC kademesine al ve doğrudan fotodiyodun iki ucuna bağla (fotovoltaik kısa devre akımı).',
      'Oda ışığında birkaç – birkaç on µA, lambaya tutunca yüzlerce µA, karanlıkta ≈ 0 okunmalı.',
      'Gerilim kademesinde açık devre gerilimi ışıkta ≈ 0,3 – 0,4 V olmalı.',
      'Diyot kademesinde karanlıkta ileri yönde ≈ 0,4 – 0,6 V, ters yönde OL görülür.',
    ],
    trouble: [
      ['Çıkış ışıkla değişmiyor', 'Diyot ileri yönde bağlanmış; katot + beslemeye, anot yük direncine gitmeli.'],
      ['Çıkış hep beslemede (doyumda)', 'RL çok büyük ya da ışık çok güçlü; RL’yi küçült.'],
      ['50/100 Hz dalgalanma var', 'Floresan / LED lambaların titreşimi ölçülüyor; ortalama al ya da RC filtre ekle.'],
      ['Sinyal çok küçük, gürültülü', 'Akım nA – µA seviyesinde; op-amp transempedans yükselteci kullan, kabloları kısa ve ekranlı tut.'],
      ['Gün ışığında değerler beklenenden büyük', 'BPW34 kızılötesine de duyarlı; gün ışığı lüks başına daha fazla akım üretir. Gerekirse IR filtreli fotodiyot (BPW21R) seç.'],
    ],
    equiv: [
      ['BPW34S / BPV10', 'Aynı sınıf, farklı kılıf ya da daha hızlı (BPV10: ≈ 2,5 ns).'],
      ['BPW21R', 'Göz duyarlılığına uygun filtreli; lüksmetre için doğru spektrum.'],
      ['Fototransistör', 'Yüzlerce kat fazla akım ama daha yavaş ve daha az doğrusal.'],
      ['BH1750 / TSL2561', 'Dijital (I²C) ışık sensörleri; doğrudan lüks verir.'],
    ],
    sim: 'Simülatör fotodiyodu bir diyot (1 mA’de ≈ 0,55 V) ile ona paralel, katottan anoda akan ve ayarlanan ışıkla doğru orantılı bir akım kaynağı (50 µA / 1000 lx) olarak modeller; fotovoltaik ve ters kutuplu kullanım ikisi de doğru sonuç verir. Eklem kapasitesi, tepki süresi, spektral duyarlılık, karanlık akımın sıcaklıkla artışı ve ters kırılma modellenmez; ışık başka parçalardan (LED) gelmez, yalnız ayardan okunur.',
  },

  bridge: {
    overview: [
      'Köprü diyot, dört doğrultma diyotunu tek kılıfta Graetz köprüsü olarak birleştirir. AC girişin (~) her iki yarım periyodunda da iki diyot iletir ve akım yükten hep aynı yönde geçer; böylece tam dalga doğrultma elde edilir. Çıkışta ardışık tepeler arası süre yarım periyottur (50 Hz şebekede 100 Hz), bu da yarım dalgaya göre aynı kondansatörle dalgalanmayı yarıya indirir.',
      'Her an iki diyot seri iletimde olduğu için toplam kayıp iki diyot düşümüdür (yük akımına göre ≈ 1,4 – 2 V). Ters yönde her diyot, giriş geriliminin tepe değerini görür. Tipik küçük köprüler (DB107, W10M, 2W10, KBP210) 1 – 2 A ve 1000 V değerindedir; birkaç amperden sonra soğutuculu KBU/GBU kılıfları kullanılır.',
      'Köprü ile güç kaynağı yaparken çıkışa mutlaka bir filtre kondansatörü konur. Kondansatör yalnızca tepe noktalarına yakın kısa sürelerde dolduğu için diyot akımı ortalama yük akımının birkaç katı tepe yapar; trafo ve köprü bu tepe akımlara göre seçilmelidir. Girişte DC uygulanırsa köprü kutup koruması gibi çalışır: hangi yönde bağlanırsa bağlansın çıkış doğru kutupta olur.',
    ],
    absmax: [
      ['Tekrarlı ters tepe gerilimi (diyot başına)', '1000 V'],
      ['Ortalama çıkış akımı', '1 – 2 A (modele göre; 2W10 / KBP210: 2 A)'],
      ['Tek darbe akımı (IFSM, 8,3 ms)', '≈ 50 – 60 A'],
      ['Eklem sıcaklığı', '−55 … +150 °C'],
    ],
    elec: [
      ['İleri gerilim (diyot başına)', 'IF = 1 A', '—', '≈ 0,9', '1,1', 'V'],
      ['Toplam köprü düşümü', 'IF = 1 A', '—', '≈ 1,8', '2,2', 'V'],
      ['Ters kaçak akım (diyot başına)', 'VR = 1000 V, 25 °C', '—', '—', '≈ 10', 'µA'],
      ['Çıkış dalgalanma frekansı', '50 Hz giriş', '—', '100', '—', 'Hz'],
    ],
    package: [
      ['DB107', 'DIP-4 benzeri, ≈ 8,3 × 6,5 mm'],
      ['W10M / 2W10', 'Yuvarlak WOB, Ø9 mm; bacak aralığı ≈ 5 mm, uzun bacak +'],
      ['KBP210', 'Tek sıralı yassı (SIP-4), bacak aralığı ≈ 3,8 mm'],
      ['İşaret', 'Gövdede + ve ~ ~ − sembolleri'],
    ],
    formulas: [
      { name: 'Tepe çıkış gerilimi', expr: 'Vtepe = √2 · VRMS − 2 · Vf', note: '' },
      { name: 'Dalgalanma (tam dalga)', expr: 'ΔV ≈ Iyük / (2 · f · C)', note: '' },
      { name: 'Ortalama çıkış', expr: 'Vort ≈ Vtepe − ΔV / 2', note: '' },
      { name: 'Köprü kaybı', expr: 'P ≈ 2 · Vf · Iyük', note: '' },
    ],
    example: {
      title: '12 V trafo + köprü + 2200 µF, 0,5 A yük',
      given: ['Trafo: 12 V RMS, 50 Hz', 'Köprü: Vf ≈ 0,9 V (diyot başına)', 'Filtre: 2200 µF', 'Yük: 0,5 A'],
      steps: [
        'Tepe: 12 · √2 ≈ 16,97 V; iki diyot düşümüyle 16,97 − 1,8 ≈ 15,17 V.',
        'Dalgalanma: 0,5 / (2 · 50 · 0,0022) ≈ 2,27 V.',
        'Ortalama çıkış ≈ 15,17 − 2,27 / 2 ≈ 14,03 V.',
        'Köprü kaybı ≈ 2 · 0,9 · 0,5 = 0,9 W; diyot başına ters gerilim ≈ 17 V (1000 V sınırının çok altında).',
      ],
      result: 'Çıkış ≈ 14 V DC, ≈ 2,3 V dalgalanma; ardından 7805 ile 5 V’a regüle edilebilir.',
    },
    test: [
      'Diyot kademesinde siyah prob +, kırmızı prob sırayla iki ~ ucuna: her biri ≈ 0,5 – 0,6 V.',
      'Kırmızı prob −, siyah prob sırayla iki ~ ucuna: her biri ≈ 0,5 – 0,6 V.',
      'Bu ölçümlerin tersi (ör. kırmızı +, siyah ~) OL olmalı.',
      'Kırmızı prob −, siyah prob + arasında ≈ 1 – 1,2 V (iki seri diyot) okunur. Herhangi bir ölçüm ≈ 0 V ise o diyot kısa devredir.',
    ],
    trouble: [
      ['Çıkış dalgalanması 50 Hz ve büyük', 'Köprünün bir diyotu kopuk, devre yarım dalga çalışıyor; dört diyodu ayrı ayrı ölç.'],
      ['Sigorta açılışta atıyor', 'Bir diyot kısa devre ya da + ile − ters bağlanmış; köprüyü sökerek ölç.'],
      ['Köprü ısınıyor', 'P ≈ 2 · Vf · I; 1 A üstünde soğutuculu (KBU) köprü kullan.'],
      ['Osiloskopla trafo ucu ve çıkış aynı anda ölçülünce kısa devre', 'Osiloskop toprakları ortak; köprüde AC giriş ile DC çıkışın referansları farklıdır, diferansiyel ölçüm yap.'],
    ],
    equiv: [
      ['4 × 1N4007', 'Ayrık diyotlarla aynı köprü; breadboard’da kolay kurulur.'],
      ['DB107 / DB107S', '1 A, 1000 V; DIP ve SMD sürümleri.'],
      ['KBU810 / GBU8M', '8 A, soğutucuya vidalanabilir köprüler.'],
      ['Schottky köprü (ör. 4 × SS34)', 'Düşük gerilimli kaynaklarda daha az kayıp; ters gerilim sınırı düşük.'],
    ],
    sim: 'Simülatör köprüyü dört ayrı Shockley diyotu (her biri 0,5 A’de ≈ 0,75 V) olarak çözer; giriş AC kaynak, trafo ya da sinyal jeneratörüyle beslenebilir ve çıkış dalga biçimi osiloskopta görülür. Raporlanan güç kaba bir tahmindir (|I| · 1,5 V). Akım sınırı uyarısı, ısınma, ters kırılma ve ters toparlanma modellenmez.',
  },

  switch: {
    overview: [
      'Aç-kapa anahtarı (SPST: tek kutup, tek konum), bir devreyi kalıcı olarak açan ya da kapatan en basit mekanik elemandır. İçinde bir yay mekanizması hareketli bir kontak dilini sabit kontağa bastırır ya da ondan ayırır; konum, kol bırakılınca da korunur. Güç anahtarı, mod seçici, kalibrasyon ve test girişleri tipik kullanımlardır.',
      'Mini toggle (MTS-101), rocker (KCD1) ve sürgülü (SS-12D00) anahtarlar aynı işlevi farklı gövdelerde yapar. Gövdedeki “250 V / 3 A” gibi değerler AC içindir: DC’de akım sıfırdan geçmediği için kontaklar açılırken oluşan ark sönmez ve DC değerleri çok daha düşüktür (çoğu zaman 30 V altı ile sınırlıdır). Kapalı kontak direnci miliohm’lar seviyesindedir; akımla ısınma P = I² · R ile hesaplanır.',
      'Mikrodenetleyiciye giriş olarak bağlanırken anahtarın bir ucu GND’ye, diğeri pine gider ve pin INPUT_PULLUP ile çekilir: kapalı = LOW, açık = HIGH. Mekanik kontaklar kapanırken birkaç milisaniye sıçrar (bounce); kısa süreli olaylar sayılıyorsa yazılımla süzülür.',
    ],
    absmax: [
      ['Kontak anma değeri (mini toggle, AC)', '≈ 3 A 250 V AC · 6 A 125 V AC'],
      ['Kontak anma değeri (DC)', 'Üreticiye göre; çoğu küçük anahtarda ≈ 2 – 5 A 28 – 30 V DC'],
      ['Yalıtım dayanımı', '≈ 1000 – 1500 V AC, 1 dk'],
      ['Çalışma sıcaklığı', '≈ −20 … +85 °C'],
    ],
    elec: [
      ['Kontak direnci (yeni)', '—', '—', '≈ 10 – 20', '50', 'mΩ'],
      ['Yalıtım direnci', '500 V DC', '100', '—', '—', 'MΩ'],
      ['Sıçrama süresi', 'kapanırken', '—', '≈ 1 – 5', '10', 'ms'],
      ['Mekanik ömür', '—', '≈ 10 000', '—', '—', 'konum değişimi'],
    ],
    package: [
      ['Mini toggle (MTS-101)', 'Gövde 13 × 8 mm, Ø6 mm burçla panele vidalanır; lehim uçlu'],
      ['Sürgülü (SS-12D00)', '3 bacak, 2,54 mm aralık; breadboard’a takılır (SPDT, bir ucu boş bırakılarak SPST olur)'],
    ],
    formulas: [
      { name: 'Kontak düşümü ve ısınma', expr: 'Vk = I · Rk   ·   Pk = I² · Rk', note: '' },
      { name: 'Pull-up akımı (kapalıyken)', expr: 'I = Vcc / Rpu', note: 'INPUT_PULLUP ≈ 20 – 50 kΩ → ≈ 0,1 – 0,25 mA.' },
      { name: 'Endüktif yükte kapanma gerilimi', expr: 'V = L · di/dt', note: 'Bobin akımı aniden kesilince kontaklarda ark çıkar; RC söndürücü ya da diyot kullan.' },
    ],
    example: {
      title: '12 V motoru doğrudan anahtarla açıp kapamak',
      given: ['Motor: 12 V, çalışma akımı 2 A, sargı direnci 2,4 Ω', 'Anahtar: kontak direnci ≤ 50 mΩ, DC değeri 5 A 28 V'],
      steps: [
        'Çalışırken kontak düşümü: 2 · 0,05 = 0,1 V; kontak ısısı 2² · 0,05 = 0,2 W.',
        'Kalkış (durma) akımı: 12 / 2,4 = 5 A — anahtarın DC sınırında; kısa sürdüğü için kabul edilebilir.',
        'Kapatırken motor endüktansı ark yapar: motora ters paralel diyot ve/veya kontaklara 100 Ω + 100 nF söndürücü eklenir.',
      ],
      result: 'Anahtar uygun ama sınırda; sık açılıp kapanacaksa röle ya da MOSFET ile anahtarla.',
    },
    test: [
      'Multimetreyi süreklilik (bip) ya da 200 Ω kademesine al, anahtarın iki ucuna bağla.',
      'Kapalı konumda < 0,1 Ω (ölçü aleti probları dahil ≈ 0,2 – 0,3 Ω) okunmalı ve bip sesi gelmeli.',
      'Açık konumda OL görünmeli.',
      'Kolu birkaç kez oynatarak ölçümün kararlı olduğunu kontrol et; dalgalanan değer oksitlenmiş kontak demektir.',
    ],
    trouble: [
      ['Anahtar kapalıyken devre ara ara kesiliyor', 'Kontaklar oksitlenmiş ya da yıpranmış; anahtarı değiştir ya da kontak temizleyici kullan.'],
      ['Anahtar ısınıyor', 'Akım anma değerinin üstünde ya da DC yük AC değerine göre seçilmiş; daha büyük anahtar ya da röle kullan.'],
      ['Mikrodenetleyici bir konum değişimini birkaç kez sayıyor', 'Kontak sıçraması; 20 – 50 ms yazılımsal gecikme ya da RC filtre ekle.'],
      ['Açıkken pin rastgele okuyor', 'Giriş boşta; INPUT_PULLUP kullan ya da 10 kΩ pull-up/pull-down ekle.'],
    ],
    equiv: [
      ['SPDT anahtar', 'Üç uçlu; iki devre arasında seçim yapar, SPST olarak da kullanılabilir.'],
      ['Rocker anahtar (KCD1)', 'Panel tipi güç anahtarı; bazılarında ışıklı gösterge vardır.'],
      ['Röle', 'Düşük gerilimli sinyalle büyük yükü uzaktan anahtarlar.'],
      ['MOSFET', 'Hareketli parçası yok, sıçramasız ve sessiz; elektronik anahtarlama.'],
    ],
    sim: 'Simülatörde anahtar kapalıyken 1 mΩ’luk bir iletkenlik, açıkken hiç bağlantı yoktur; konum, 3B sahnede iki kez tıklayarak ya da özellik panelinden değiştirilir. Kontak sıçraması, ark, akım/gerilim sınırı, kontak ısınması ve yıpranma modellenmez: anahtardan ne kadar akım geçerse geçsin bozulmaz.',
  },

  button: {
    overview: [
      'Buton (tact switch), basılı tutulduğu sürece iki ucu birleştiren, bırakınca yay etkisiyle açılan anlık bir anahtardır. 6 × 6 mm’lik standart tact switch’in içinde metal bir kubbe (dome) bulunur: basınca kubbe çöker, alttaki iki kontağı birleştirir ve parmağa “tık” hissi verir. Dört bacağı vardır; karşılıklı ikişer bacak iç tarafta zaten bağlıdır, buton bu iki çifti birbirine bağlar.',
      'Butonun en sık kullanımı mikrodenetleyici girişidir. Basılmadığında pinin tanımsız (boşta) kalmaması için bir pull-up ya da pull-down direnci gerekir; Arduino’nun dahili pull-up’ı (INPUT_PULLUP, ≈ 20 – 50 kΩ) en kolay yoldur: buton pin ile GND arasına bağlanır, basılıyken LOW okunur. Tact switch’ler yalnız sinyal akımı içindir (≈ 50 mA, 12 – 24 V DC); yük anahtarlamak için kullanılmaz.',
      'Mekanik kontak kapanırken ve açılırken birkaç milisaniye boyunca titreşir (sıçrama, bounce). Mikrodenetleyici bu titreşimi birkaç ayrı basış olarak okuyabilir. Çözüm ya yazılımsal (durum ≈ 20 – 50 ms değişmeden kalınca kabul etmek) ya da donanımsaldır (RC filtre ve gerekirse Schmitt tetikleyici, ör. 74HC14).',
    ],
    absmax: [
      ['Kontak anma değeri', '≈ 50 mA 12 – 24 V DC (direnç yükü)'],
      ['Çalışma kuvveti', '≈ 1,0 – 2,5 N (modele göre 100 – 260 gf)'],
      ['Yalıtım dayanımı', '≈ 250 V AC, 1 dk'],
      ['Çalışma sıcaklığı', '≈ −25 … +70 °C'],
    ],
    elec: [
      ['Kontak direnci', 'yeni', '—', '—', '100', 'mΩ'],
      ['Yalıtım direnci', '100 V DC', '100', '—', '—', 'MΩ'],
      ['Sıçrama süresi', 'basma / bırakma', '—', '≈ 1 – 5', '10', 'ms'],
      ['Strok', '—', '—', '≈ 0,25', '—', 'mm'],
      ['Ömür', '—', '≈ 100 000', '—', '—', 'basış'],
    ],
    package: [
      ['Gövde', '6 × 6 mm, yükseklik 4,3 – 13 mm (düğme boyuna göre)'],
      ['Bacak aralığı', '6,5 mm × 4,5 mm; breadboard ortasındaki oluğun üzerine takılır'],
      ['İç bağlantı', 'Uzun kenardaki karşılıklı bacaklar içeride bağlı'],
    ],
    formulas: [
      { name: 'Pull-up akımı (basılıyken)', expr: 'I = Vcc / Rpu', note: '10 kΩ ve 5 V’ta 0,5 mA.' },
      { name: 'RC debounce zaman sabiti', expr: 'τ = R · C', note: '' },
      { name: 'Bırakınca eşiğe ulaşma süresi', expr: 't = −τ · ln(1 − VIH / Vcc)', note: 'ATmega328P’de VIH = 0,6 · Vcc.' },
    ],
    example: {
      title: '10 kΩ pull-up ve 100 nF ile donanımsal debounce',
      given: ['Vcc = 5 V, pull-up 10 kΩ, pin ile GND arasında 100 nF', 'Giriş eşiği VIH = 0,6 · Vcc = 3 V'],
      steps: [
        'Basılıyken pull-up akımı: 5 / 10 000 = 0,5 mA.',
        'Zaman sabiti: τ = 10 kΩ · 100 nF = 1 ms; basınca kondansatör buton üzerinden hemen boşalır (LOW).',
        'Bırakınca HIGH eşiğine ulaşma: t = −1 ms · ln(1 − 0,6) ≈ 0,92 ms; bu sürenin altındaki sıçramalar süzülür.',
        'Daha uzun sıçramalar için τ büyütülür (ör. 10 kΩ + 1 µF → ≈ 9 ms) ya da yazılımsal gecikme eklenir.',
      ],
      result: 'τ = 1 ms → bırakmada ≈ 0,92 ms gecikme; yavaş kenar için Schmitt tetikli giriş önerilir.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino UNO: pin 2’deki buton (GND’ye) ile LED’i aç/kapa, 30 ms yazılımsal debounce',
      src: `const int BTN = 2, LED = 13;
bool ledDurum = false;
int sonOkuma = HIGH, kararli = HIGH;
unsigned long degisimZamani = 0;

void setup() {
  pinMode(BTN, INPUT_PULLUP); // basılıyken LOW
  pinMode(LED, OUTPUT);
}

void loop() {
  int okuma = digitalRead(BTN);
  if (okuma != sonOkuma) degisimZamani = millis();
  if (millis() - degisimZamani > 30 && okuma != kararli) {
    kararli = okuma;
    if (kararli == LOW) {          // yeni basış
      ledDurum = !ledDurum;
      digitalWrite(LED, ledDurum);
    }
  }
  sonOkuma = okuma;
}`,
    },
    test: [
      'Multimetreyi süreklilik kademesine al; bacakları birbirine bağlı çiftleri bul (basmadan bip veren çiftler iç bağlıdır).',
      'Bağlı olmayan iki bacak arasında basılmadan OL, basılıyken bip ve < 0,1 Ω okunmalı.',
      'Basılıyken değer dalgalanıyorsa kubbe yıpranmıştır.',
    ],
    trouble: [
      ['Buton hep basılı okunuyor', 'Breadboard’da yanlış yönde takılmış: iç bağlı bacaklar devreyi sürekli kısa devre ediyor. Butonu 90° çevir ya da çapraz bacakları kullan.'],
      ['Basılmadan rastgele değerler okunuyor', 'Pull-up/pull-down yok; INPUT_PULLUP kullan.'],
      ['Bir basış birkaç kez sayılıyor', 'Kontak sıçraması; 20 – 50 ms debounce uygula.'],
      ['Ters mantık kafa karıştırıyor', 'INPUT_PULLUP ile basılı = LOW’dur; koşulu “== LOW” olarak yaz.'],
    ],
    equiv: [
      ['12 × 12 mm büyük buton', 'Kapaklı, daha büyük basma yüzeyi; aynı elektriksel değerler.'],
      ['Mikro anahtar (microswitch)', 'Daha büyük akım (≈ 5 A), NO/NC uçlu; limit anahtarı olarak.'],
      ['Kapasitif dokunmatik (TTP223)', 'Mekanik parça yok, sıçrama yok; dijital çıkış verir.'],
      ['Membran tuş takımı (4 × 4)', 'Çok sayıda buton; satır/sütun taramasıyla az pinle okunur.'],
    ],
    sim: 'Simülatörde buton basılıyken 1 mΩ, bırakılmışken açık devredir; 3B sahnede üzerine basılı tutulur, çift tıklayınca basılı kilitlenir. Sıçrama (bounce) modellenmez: her basış tek temiz bir kenar üretir, bu yüzden debounce kodu simülatörde gereksiz görünse de gerçek kartta gereklidir. Kontak direnci, akım sınırı ve dört bacaklı iç bağlantı (simülatörde iki uç vardır) modellenmez.',
  },

  relay: {
    overview: [
      'Elektromekanik röle, bir bobin, demir çekirdek ve yaylı bir kontak grubundan oluşur. Bobinden akım geçince çekirdek mıknatıslanır, hareketli dili (armatür) çeker ve ortak kontak (COM) normalde kapalı (NC) uçtan normalde açık (NO) uca geçer; akım kesilince yay dili geri iter. Kontrol devresi ile yük devresi arasında hiçbir elektriksel bağlantı yoktur; bu yalıtım sayesinde 5 V’luk bir sinyal şebeke gerilimindeki bir yükü güvenle anahtarlayabilir.',
      'Hobi projelerinin standart rölesi SRD-05VDC-SL-C’dir: 5 V bobin, ≈ 70 Ω (≈ 71 mA, 0,36 W) ve 10 A 250 V AC / 10 A 30 V DC kontak. Bobin bir mikrodenetleyici pininin taşıyabileceğinden fazla akım çeker; bu yüzden bir NPN transistör ya da MOSFET ile sürülür. Bobin bir endüktanstır: akımı kesilince yüzlerce voltluk ters gerilim üretir, bu yüzden bobine ters paralel bir diyot zorunludur.',
      'Rölenin çekme gerilimi anma geriliminin ≈ %75’i, bırakma gerilimi ≈ %10’udur; bu histerezis sayesinde gerilim dalgalandığında kontak titremez. Hazır röle modülleri transistör, diyot, LED ve çoğu zaman optokuplörü kart üzerinde barındırır. Endüktif ve kapasitif yüklerde (motor, LED sürücü) kontak ömrü belirgin kısalır; ark söndürücü (RC ya da varistör) önerilir.',
    ],
    absmax: [
      ['Kontak anma değeri', '10 A 250 V AC · 10 A 30 V DC (direnç yükü)'],
      ['En yüksek bobin gerilimi', '≈ %130 anma (5 V bobin için ≈ 6,5 V)'],
      ['Bobin–kontak yalıtım dayanımı', '≈ 1500 V AC, 1 dk'],
      ['Kontaklar arası yalıtım dayanımı', '≈ 1000 V AC, 1 dk'],
      ['Çalışma sıcaklığı', '−25 … +70 °C'],
    ],
    elec: [
      ['Bobin direnci (5 V model)', '25 °C', '≈ 63', '70', '≈ 77', 'Ω'],
      ['Bobin akımı / gücü', '5 V', '—', '71 / 360', '—', 'mA / mW'],
      ['Çekme gerilimi', '25 °C', '—', '—', '3,75', 'V'],
      ['Bırakma gerilimi', '25 °C', '0,5', '—', '—', 'V'],
      ['Kontak direnci', 'yeni, 1 A 6 V DC', '—', '—', '100', 'mΩ'],
      ['Çekme / bırakma süresi', 'anma gerilimi', '—', '—', '10 / 5', 'ms'],
      ['Elektriksel ömür', 'anma yükü', '≈ 100 000', '—', '—', 'işlem'],
    ],
    package: [
      ['Gövde', '19 × 15,5 × 15 mm, 5 bacak'],
      ['Bacak düzeni', 'Bobin uçları yan yana, COM tek başına bir uçta, NO ve NC karşı uçta'],
      ['Ağırlık', '≈ 10 g'],
    ],
    formulas: [
      { name: 'Bobin akımı ve gücü', expr: 'Ib = Vbobin / Rbobin   ·   P = Vbobin² / Rbobin', note: '' },
      { name: 'Sürücü transistör baz direnci', expr: 'RB = (Vpin − VBE) / (Ib / βzorlanmış),  βzorlanmış ≈ 10 – 20', note: '' },
      { name: 'Diyotsuz kapanma gerilimi', expr: 'V = L · di/dt', note: 'Diyot ile bobin gerilimi ≈ −0,7 V’ta kenetlenir.' },
    ],
    example: {
      title: 'SRD-05VDC rölesini Arduino ve 2N2222 ile sürmek',
      given: ['Bobin: 5 V, 70 Ω', 'Sürücü: 2N2222, VBE ≈ 0,75 V, baz direnci 1 kΩ', 'Arduino pini: 5 V'],
      steps: [
        'Bobin akımı: 5 / 70 ≈ 71,43 mA; güç 5 · 0,0714 ≈ 0,357 W.',
        'Baz akımı: (5 − 0,75) / 1000 = 4,25 mA → zorlanmış β ≈ 71,4 / 4,25 ≈ 16,8: transistör doyumda.',
        'Pin yalnızca 4,25 mA verir (sınır 20 mA); bobin akımını transistör taşır.',
        'Bobine ters paralel 1N4007 (katot +5 V’a) eklenir; bırakma süresi biraz uzar ama transistör korunur.',
      ],
      result: '1 kΩ baz direnci + 2N2222 + 1N4007 → röle ≈ 71 mA ile güvenle çeker.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino UNO: pin 7’deki transistör üzerinden röleyi 2 saniyede bir aç/kapa',
      src: `const int ROLE = 7;

void setup() {
  pinMode(ROLE, OUTPUT);
  digitalWrite(ROLE, LOW);   // açılışta röle bırakılmış
}

void loop() {
  digitalWrite(ROLE, HIGH);  // bobin enerjili: COM -> NO
  delay(2000);
  digitalWrite(ROLE, LOW);   // bobin enerjisiz: COM -> NC
  delay(2000);
}`,
    },
    test: [
      'Ω kademesinde bobin uçları arası ≈ 70 Ω (5 V model) okunmalı; OL ise bobin kopuktur.',
      'Enerjisizken COM–NC < 0,2 Ω (bip), COM–NO OL olmalı.',
      'Bobine 5 V ver: “tık” sesi duyulmalı; COM–NO kapanmalı, COM–NC açılmalı.',
      'Kontak direnci yüksek ya da dalgalı ise kontaklar ark yüzünden aşınmıştır.',
    ],
    trouble: [
      ['Röle tıklıyor ama yük çalışmıyor', 'Yük NO yerine NC’ye bağlanmış ya da kontaklar yanmış; COM–NO sürekliliğini ölç.'],
      ['Arduino röle çekince resetleniyor', 'Bobin akımı ve diyotsuz ters gerilim beslemeyi bozuyor; bobine diyot, beslemeye 100 µF ekle, röleyi ayrı beslemeyle çalıştır.'],
      ['Röle çekmiyor', 'Pin doğrudan bağlanmış (71 mA veremez) ya da transistör doyuma girmiyor; sürücü devresini kontrol et.'],
      ['Sürücü transistör bozuldu', 'Bobine ters paralel diyot yok; kapanma sıçraması VCEO’yu aştı.'],
      ['Kontaklar yapışıp kaldı', 'Motor/kapasitif yükün kalkış akımı kontakları kaynattı; daha büyük röle, NTC ya da SSR kullan.'],
    ],
    equiv: [
      ['Röle modülü (1 / 2 / 4 kanal)', 'Transistör, diyot ve LED hazır; doğrudan pinle sürülür (bazıları LOW ile çeker).'],
      ['SRD-12VDC / 24VDC', 'Aynı kontak, 12 V (≈ 400 Ω) ve 24 V bobin.'],
      ['Katı hal rölesi (SSR)', 'Sessiz, kıvılcımsız, ömürsüz; ama AC’de ≈ 1 V düşüm, ısınır ve küçük kaçak akım geçirir.'],
      ['Reed röle', 'Çok küçük akım ve hızlı anahtarlama (≈ 0,5 ms); sinyal düzeyindeki işler için.'],
    ],
    sim: 'Simülatörde röle bobini 70 Ω’luk bir dirençtir; bobin akımı 45 mA’i (≈ 3,15 V) aşınca kontak COM → NO’ya geçer, 20 mA’in (≈ 1,4 V) altına inince COM → NC’ye döner; çekmede “tık” olayı yazılır. Bobin endüktansı modellenmediği için diyotsuz kapanma sıçraması ve bunun transistöre zararı görünmez. Kontaklar ideal (1 mΩ) olup akım/gerilim sınırı, ark, sıçrama ve çekme/bırakma gecikmesi yoktur; bobin kutbu fark etmez.',
  },

  spdt: {
    overview: [
      'SPDT (tek kutup, iki konum) anahtarın üç ucu vardır: ortak uç (COM) bir konumda A’ya, diğerinde B’ye bağlanır. Böylece tek bir hat iki devre arasında yönlendirilir: iki farklı kaynaktan birini seçmek, bir kondansatörü önce doldurup sonra boşaltmak, bir motoru iki hızdan birinde çalıştırmak ya da bir sinyali iki çıkıştan birine göndermek gibi.',
      'Evdeki merdiven otomatiği (vavien) iki SPDT anahtarla kurulur: iki anahtarın A ve B uçları kendi aralarında bağlanır, biri COM’dan beslenir, diğerinin COM’u lambaya gider. Hangi anahtar çevrilirse çevrilsin lambanın durumu değişir; bu, mantıktaki XOR işlevinin anahtarlarla kurulmuş hâlidir.',
      'Breadboard’da en yaygın SPDT, üç bacaklı mini sürgülü anahtardır (SS-12D00): yalnızca sinyal ve küçük akımlar içindir. Daha büyük akımlar için toggle (MTS-102) ya da rocker türleri kullanılır. Çoğu anahtar “önce aç, sonra kapat” (break-before-make) yapısındadır: geçiş sırasında COM kısa bir an hiçbir uca bağlı değildir.',
    ],
    absmax: [
      ['Kontak anma değeri (mini sürgülü SS-12D00)', '≈ 0,3 – 0,5 A, 50 V DC'],
      ['Kontak anma değeri (mini toggle MTS-102)', '≈ 3 A 250 V AC · 6 A 125 V AC'],
      ['Yalıtım dayanımı', '≈ 500 V AC, 1 dk (sürgülü)'],
      ['Çalışma sıcaklığı', '≈ −20 … +85 °C'],
    ],
    elec: [
      ['Kontak direnci', 'yeni', '—', '≈ 20 – 30', '50', 'mΩ'],
      ['Yalıtım direnci', '500 V DC', '100', '—', '—', 'MΩ'],
      ['Sıçrama süresi', 'konum değişiminde', '—', '≈ 1 – 5', '10', 'ms'],
      ['Mekanik ömür (sürgülü)', '—', '≈ 10 000', '—', '—', 'konum değişimi'],
    ],
    package: [
      ['Mini sürgülü (SS-12D00)', '8,6 × 3,6 mm gövde, 3 bacak, 2,54 mm aralık (breadboard uyumlu)'],
      ['Mini toggle (MTS-102)', 'Ø6 mm burçlu panel tipi, 3 lehim ucu'],
    ],
    formulas: [
      { name: 'Seçici ile LED akımı', expr: 'IA = (V − Vf) / RA   ·   IB = (V − Vf) / RB', note: 'COM LED’e, A ve B farklı dirençlere bağlanırsa.' },
      { name: 'Vavien mantığı', expr: 'Lamba = S1 ⊕ S2', note: 'İki anahtardan biri değişince çıkış değişir.' },
      { name: 'Kontak kaybı', expr: 'P = I² · Rk', note: '' },
    ],
    example: {
      title: 'Bir LED için iki parlaklık seviyesi seçmek',
      given: ['Besleme 5 V, kırmızı LED Vf ≈ 2,0 V', 'COM → LED anodu; A ucu 220 Ω, B ucu 1 kΩ üzerinden 5 V’a'],
      steps: [
        'A konumunda: I = (5 − 2,0) / 220 ≈ 13,6 mA (parlak).',
        'B konumunda: I = (5 − 2,0) / 1000 = 3 mA (sönük, gece modu).',
        'Geçiş sırasında COM kısa bir an boşta kalır; LED o anda söner, devreye zarar vermez.',
      ],
      result: 'A: ≈ 13,6 mA, B: 3 mA; tek anahtarla iki parlaklık',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino UNO: COM pin 4’e, A ucu GND’ye, B ucu boşta — mod seçimi',
      src: `const int SEC = 4;

void setup() {
  pinMode(SEC, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  // A konumu: COM GND'ye bağlı -> LOW; B konumu: boşta -> pull-up ile HIGH
  if (digitalRead(SEC) == LOW) Serial.println("Mod A");
  else Serial.println("Mod B");
  delay(500);
}`,
    },
    test: [
      'Multimetreyi süreklilik kademesine al; probun biri COM’da (ortadaki bacak) dursun.',
      'Bir konumda COM–A bip vermeli, COM–B OL; diğer konumda tersi.',
      'A–B arası her iki konumda da OL olmalı.',
      'Ortadaki bacak her modelde COM olmayabilir; ölçerek doğrula.',
    ],
    trouble: [
      ['Anahtar iki konumda da aynı sonucu veriyor', 'COM sanılan uç aslında A ya da B; ortak ucu süreklilik ölçümüyle bul.'],
      ['Geçiş anında mikrodenetleyici kararsız okuyor', 'Break-before-make sırasında giriş boşta; pull-up/pull-down ekle.'],
      ['Sürgülü anahtar ısındı', 'Akım 0,5 A’i aşıyor; yük için toggle ya da röle kullan.'],
      ['Vavien çalışmıyor', 'A–A ve B–B bağlantıları çaprazlanmış ya da COM’lar yanlış yerde; iki COM biri kaynağa, biri lambaya gitmeli.'],
    ],
    equiv: [
      ['DPDT anahtar', 'İki bağımsız SPDT tek kolda; motor yön değiştirme gibi işler için.'],
      ['SPDT mikro anahtar', 'Yaylı, anlık; limit anahtarı (NO / NC / COM).'],
      ['Röle', 'Aynı COM / NO / NC yapısı, elektrikle kumanda.'],
      ['Analog anahtar (CD4053)', 'Elektronik SPDT; sinyal yönlendirme için, akım kapasitesi küçük.'],
    ],
    sim: 'Simülatörde COM, seçili uca (A ya da B) 1 mΩ ile bağlanır, diğer uç tamamen açıktır; konum çift tıklamayla ya da özellik panelinden değiştirilir. Geçiş anlıktır: break-before-make aralığı, kontak sıçraması, akım sınırı ve ısınma modellenmez.',
  },

  dipswitch: {
    overview: [
      'DIP anahtar, tek bir DIP kılıfta yan yana dizilmiş küçük SPST anahtarlardan oluşur. Her anahtar, alt sıradaki bacağı karşısındaki üst bacağa bağlar. Bir kez ayarlanıp uzun süre değiştirilmeyen ayarlar için kullanılır: cihaz adresi (I²C, RS-485, kablosuz modül kanalı), çalışma modu, baud hızı, test ve fabrika ayarları gibi.',
      'Simülatördeki 4’lü DIP anahtar bir yarım bayt (0 – 15) ifade eder. Anahtarlar ortak bir uç (çoğunlukla GND) ile mikrodenetleyici pinleri arasına bağlanır ve pinler INPUT_PULLUP ile çekilir: ON konumu LOW (mantıksal 1 olarak yorumlanır), OFF konumu HIGH okunur. Gövdede ON yönü ve anahtar numaraları basılıdır.',
      'DIP anahtarlar yalnızca sinyal düzeyindeki akımlar içindir (anahtarlama ≈ 25 mA 24 V DC); kontak alanları küçüktür ve az sayıda konum değişimine göre tasarlanmıştır. Ayar, cihaz enerjiliyken değiştirilirse yazılımın bunu yalnızca açılışta okuyup okumadığına dikkat edilir.',
    ],
    absmax: [
      ['Anahtarlama değeri', '≈ 25 mA, 24 V DC'],
      ['Taşıma değeri (anahtarlamadan)', '≈ 100 mA, 50 V DC'],
      ['Yalıtım dayanımı', '≈ 500 V AC, 1 dk'],
    ],
    elec: [
      ['Kontak direnci', 'yeni', '—', '—', '50', 'mΩ'],
      ['Yalıtım direnci', '100 V DC', '100', '—', '—', 'MΩ'],
      ['Ara kapasite', 'komşu anahtarlar', '—', '≈ 5', '—', 'pF'],
      ['Mekanik ömür', 'anahtar başına', '≈ 1000 – 2000', '—', '—', 'konum değişimi'],
    ],
    package: [
      ['Kılıf', 'DIP-8 (4 anahtar); 2,54 mm bacak aralığı, sıralar arası 7,62 mm'],
      ['Takma', 'Breadboard’ın orta oluğunun üzerine, entegre gibi'],
    ],
    formulas: [
      { name: 'İkili değer', expr: 'N = 8·b1 + 4·b2 + 2·b3 + 1·b4', note: 'Simülatörde 1 numaralı anahtar en anlamlı bittir; ON = 1.' },
      { name: 'Pull-up akımı (ON iken)', expr: 'I = Vcc / Rpu', note: 'Dahili ≈ 35 kΩ ile 5 V’ta ≈ 0,14 mA.' },
      { name: 'Olası ayar sayısı', expr: '2^n', note: '4 anahtar → 16 ayar.' },
    ],
    example: {
      title: 'DIP anahtarla 4 bitlik cihaz adresi okumak',
      given: ['Anahtarlar ortak uçla GND’ye, diğer uçlarla D4 – D7 pinlerine', 'Pinler INPUT_PULLUP (≈ 35 kΩ)', 'Anahtar 1 ve 3 ON, 2 ve 4 OFF'],
      steps: [
        'Okunan pinler: D4 = LOW, D5 = HIGH, D6 = LOW, D7 = HIGH; LOW = 1 kabul edilince bitler 1010.',
        'N = 8·1 + 4·0 + 2·1 + 1·0 = 10.',
        'ON anahtarlarından akan akım: 5 V / 35 kΩ ≈ 0,143 mA; toplamda yaklaşık 0,29 mA.',
      ],
      result: 'Adres = 10 (ikili 1010); 4 anahtarla 0 – 15 arası 16 adres seçilebilir.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino UNO: 4’lü DIP anahtardan adres oku (anahtar 1 → D4, … anahtar 4 → D7, ortak uç GND)',
      src: `const int PIN[4] = {4, 5, 6, 7};

void setup() {
  for (int i = 0; i < 4; i++) pinMode(PIN[i], INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  int adres = 0;
  for (int i = 0; i < 4; i++) {
    adres = adres * 2;                      // bir bit sola kaydır
    if (digitalRead(PIN[i]) == LOW) adres += 1; // ON = LOW = 1
  }
  Serial.print("Adres: ");
  Serial.println(adres);
  delay(500);
}`,
    },
    test: [
      'Multimetreyi süreklilik kademesine al; her anahtarın iki bacağı (alt sıra k ile üst sıra k′) arasını ölç.',
      'ON konumunda bip ve < 0,1 Ω, OFF konumunda OL okunmalı.',
      'Komşu anahtarların bacakları arasında her durumda OL olmalı.',
      'Anahtar sert hareket ediyor ya da ara konumda kalıyorsa, kontak belirsizdir; değiştir.',
    ],
    trouble: [
      ['Okunan değer ters (15 − beklenen)', 'ON = LOW mantığı ters yorumlanmış; LOW’u 1 say ya da ortak ucu Vcc’ye alıp pull-down kullan.'],
      ['Bit sırası ters', 'Anahtar 1 en anlamlı bit kabul edilmiş ama kablolama tersine yapılmış; yazılımda sırayı düzelt.'],
      ['Ayar değiştirildi ama cihaz eski değeri kullanıyor', 'Program anahtarları yalnızca açılışta (setup) okuyor; yeniden başlat ya da loop içinde oku.'],
      ['Bazı anahtarlar okunmuyor', 'Breadboard’da oluğa oturmamış; DIP anahtarı oluğun iki yanına tam bastır.'],
    ],
    equiv: [
      ['8’li DIP anahtar', 'Bir bayt (0 – 255); DIP-16 kılıf.'],
      ['Döner kodlu anahtar (BCD / Hex)', 'Tek düğmeyle 0 – 9 ya da 0 – F seçimi; 4 bit çıkış.'],
      ['Jumper (köprü) ve pin başlığı', 'En ucuz ayar yöntemi; az sayıda seçenek için.'],
      ['EEPROM’da ayar', 'Mekanik parça yok; ayar menü ya da seri port ile değiştirilir.'],
    ],
    sim: 'Simülatörde her anahtar ON iken kendi bacak çiftini (k ↔ k′) 1 mΩ ile bağlar, OFF iken açık bırakır. Durum raporunda dört bit ve 1 numaralı anahtarın en anlamlı bit olduğu ikili değer (0 – 15) gösterilir. Kontak direnci, sıçrama, akım sınırı ve yıpranma modellenmez.',
  },

  reed: {
    overview: [
      'Reed anahtar, içinde inert gaz bulunan ince bir cam tüpün içine yerleştirilmiş iki ferromanyetik (nikel-demir) dilden oluşur. Bir mıknatıs yaklaşınca diller mıknatıslanıp birbirini çeker ve uçlarındaki rodyum ya da rutenyum kaplı kontaklar değer; mıknatıs uzaklaşınca dillerin kendi esnekliği onları ayırır. Kontaklar dış ortamdan yalıtıldığı için oksitlenmez ve düşük akımda çok uzun ömürlüdür.',
      'Kapı ve pencere alarmları, bisiklet hız ölçerleri, sıvı seviye şamandıraları, su sayaçları ve dizüstü bilgisayarların kapak algılayıcıları reed anahtar kullanır. Hiçbir güç harcamaz: devre yalnızca kontak kapandığında pull-up direncinin küçük akımını çeker. Duyarlılık amper-sarım (AT) ile verilir; düşük AT daha zayıf mıknatısla, daha uzaktan çalışma demektir.',
      'Çalışma mesafesi mıknatısın gücüne, boyuna ve yönüne bağlıdır: tüpe paralel duran bir çubuk mıknatıs, dik duran bir mıknatıstan farklı (bazen iki ayrı noktada) çalıştırır. Tipik küçük bir neodimyum mıknatısla 10 – 20 mm’lik mesafe elde edilir. Kontaklar küçüktür; anahtarlama gücü ≈ 10 W ile sınırlıdır ve endüktif ya da kapasitif yük kontakları kolayca kaynatır.',
    ],
    absmax: [
      ['Anahtarlama gücü', '≈ 10 W (direnç yükü)'],
      ['Anahtarlama akımı', '≈ 0,5 A'],
      ['Anahtarlama gerilimi', '≈ 100 V DC'],
      ['Kırılma (yalıtım) gerilimi', '≈ 150 – 200 V DC'],
      ['Çalışma sıcaklığı', '≈ −40 … +125 °C'],
    ],
    elec: [
      ['Kontak direnci', 'kapalı, yeni', '—', '≈ 50 – 100', '150', 'mΩ'],
      ['Yalıtım direnci', 'açık', '10⁹', '—', '—', 'Ω'],
      ['Duyarlılık (çekme)', '—', '≈ 10', '—', '≈ 40', 'AT'],
      ['Çekme süresi (sıçrama dahil)', '—', '—', '≈ 0,5', '1', 'ms'],
      ['Bırakma süresi', '—', '—', '≈ 0,05', '—', 'ms'],
      ['Ömür', 'düşük akımda (≤ 5 V, 10 mA)', '≈ 10⁷', '—', '—', 'işlem'],
    ],
    package: [
      ['Cam tüp', '≈ Ø2,2 × 14 mm (küçük boy), eksenel bacaklı'],
      ['Toplam uzunluk', '≈ 50 – 60 mm (bacaklarla)'],
      ['Montaj', 'Bacakları camdan en az 2 – 3 mm uzakta, pense ile tutarak bük'],
    ],
    formulas: [
      { name: 'Anahtarlama gücü sınırı', expr: 'P = V · I ≤ Pmax', note: '100 V’ta 0,1 A, 10 V’ta 0,5 A (akım sınırı) gibi.' },
      { name: 'Hız ölçümü (tekerlek)', expr: 'v = Çevre / T', note: 'T: art arda iki kapanma arası süre.' },
      { name: 'Pull-up akımı', expr: 'I = Vcc / Rpu', note: '' },
    ],
    example: {
      title: 'Bisiklet hız ölçer',
      given: ['Tekerlek çevresi: 2,1 m', 'Teker başına bir mıknatıs, reed anahtar çatalda', 'Art arda iki kapanma arası: 0,3 s'],
      steps: [
        'Hız: v = 2,1 / 0,3 = 7 m/s.',
        'km/sa’e çevir: 7 · 3,6 = 25,2 km/sa.',
        '60 km/sa’te darbe frekansı: (60 / 3,6) / 2,1 ≈ 7,9 Hz → darbeler arası ≈ 126 ms; 20 – 30 ms’lik debounce bu hıza rahatça uyar.',
      ],
      result: 'v ≈ 25,2 km/sa; kod, millis() ile iki kapanma arasını ölçer.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino UNO: kapı alarmı — reed anahtar pin 2 ile GND arasında, kapı açılınca pin 8’deki buzzer öter',
      src: `const int REED = 2, BUZZER = 8;

void setup() {
  pinMode(REED, INPUT_PULLUP); // mıknatıs yakın (kapı kapalı) -> LOW
  pinMode(BUZZER, OUTPUT);
}

void loop() {
  if (digitalRead(REED) == HIGH) {   // mıknatıs uzaklaştı: kapı açık
    digitalWrite(BUZZER, HIGH);
  } else {
    digitalWrite(BUZZER, LOW);
  }
  delay(20);
}`,
    },
    test: [
      'Multimetreyi süreklilik kademesine al ve reed anahtarın iki ucuna bağla.',
      'Mıknatıs uzaktayken OL (normalde açık tür) okunmalı.',
      'Mıknatısı tüpe paralel yaklaştır: belirli bir mesafede bip sesi gelmeli; uzaklaştırınca kesilmeli.',
      'Cam tüpte çatlak ya da dillerin yapışık kaldığını görürsen anahtar bozulmuştur.',
    ],
    trouble: [
      ['Mıknatıs yaklaşınca çalışmıyor', 'Mıknatıs zayıf ya da yanlış yönde; tüpe paralel, ortasına doğru getir ya da daha güçlü mıknatıs kullan.'],
      ['Kontak kapalı kaldı (yapıştı)', 'Akım ya da güç sınırı aşıldı, kontaklar kaynadı; yükü transistör/röle ile sür.'],
      ['Bacak bükerken cam kırıldı', 'Bacakları gövdenin dibinden büktün; pense ile tutup camdan birkaç mm uzakta bük.'],
      ['Tek geçişte birden çok darbe sayılıyor', 'Kontak sıçraması ya da mıknatısın iki çalışma noktası; 20 – 50 ms debounce uygula.'],
    ],
    equiv: [
      ['Hazır kapı sensörü (MC-38)', 'Reed anahtar ve mıknatıs plastik muhafazada; vidalanarak takılır.'],
      ['Normalde kapalı / SPDT reed', 'Mıknatıs yaklaşınca açılan ya da iki yönlü türler.'],
      ['Hall etkili sensör (A3144, US1881)', 'Hareketli parça yok, sıçramasız, çok hızlı; ama besleme ister.'],
      ['Reed röle', 'Reed anahtar ve bobin tek gövdede; sinyal anahtarlama için.'],
    ],
    sim: 'Simülatörde reed anahtar “Mıknatıs” ayarı açıkken 1 mΩ ile kapanan, kapalıyken açık olan iki uçlu bir anahtardır. Mesafe, mıknatıs yönü ve gücü, sıçrama, kontak direnci, anahtarlama gücü sınırı ve kontak kaynaması modellenmez.',
  },

  tilt: {
    overview: [
      'Bilyeli eğim anahtarı (ör. SW-520D), küçük bir metal silindirin içinde serbestçe yuvarlanan bir ya da iki iletken bilyeden oluşur. Gövde dik dururken bilye dibe oturur ve iki kontağı birleştirir; gövde belirli bir açının ötesine eğilince bilye kayar ve devre açılır. Basit bir yön ya da devrilme algılayıcıdır: ivmeölçer kadar hassas değildir ama hiç güç harcamaz ve çok ucuzdur.',
      'Devrilme alarmları (ısıtıcı, robot, oyuncak), sallandığında uyanan cihazlar, basit hareket algılayıcıları ve el fenerlerinin eğim anahtarları bu parçayı kullanır. Eski cıva anahtarlarının yerini almıştır; cıva içermediği için güvenlidir.',
      'Bilye kontak üzerinde yuvarlandığı için kontak direnci miliohm’larla sınırlı değildir ve titreşimde kısa süreli açılıp kapanmalar olur. Bu yüzden eğim anahtarı her zaman pull-up direnciyle ve yazılımsal süzgeçle okunur: durum ≈ 50 – 200 ms boyunca kararlı kalmadıkça değişim kabul edilmez. Akım kapasitesi küçüktür; yük doğrudan anahtarlanmaz.',
    ],
    absmax: [
      ['Anahtarlama değeri', '≈ 12 V DC, 20 mA'],
      ['Yalıtım direnci (açık)', '≈ 10 MΩ ve üstü'],
      ['Çalışma sıcaklığı', '≈ −20 … +70 °C'],
    ],
    elec: [
      ['Kontak direnci (dik)', '—', '—', '≈ birkaç Ω', '≈ 50', 'Ω'],
      ['Açılma açısı', 'dik konumdan', '—', '≈ 15 – 45', '—', '°'],
      ['Sıçrama / titreşim süresi', 'konum değişiminde', '—', '≈ 1 – 20', '—', 'ms'],
      ['Ömür', '—', '≈ 100 000', '—', '—', 'işlem'],
    ],
    package: [
      ['Gövde', 'Silindir ≈ Ø5 × 12 mm (SW-520D), iki bacak'],
      ['Bacak aralığı', '≈ 2,5 mm; bacaklar aşağıda iken dik konum “kapalı”'],
    ],
    formulas: [
      { name: 'Pull-up akımı', expr: 'I = Vcc / Rpu', note: '' },
      { name: 'Kontak direncinin etkisi', expr: 'VLOW = Vcc · Rk / (Rpu + Rk)', note: 'Rk birkaç on Ω olsa bile LOW eşiğinin çok altında kalır.' },
      { name: 'Kararlılık süzgeci', expr: 'kabul ⇔ durum, t ≥ tsüzgeç boyunca değişmedi', note: 'tsüzgeç ≈ 50 – 200 ms.' },
    ],
    example: {
      title: 'Eğim anahtarını Arduino dahili pull-up’ı ile okumak',
      given: ['Vcc = 5 V, INPUT_PULLUP ≈ 35 kΩ', 'Kötü durumda kontak direnci 50 Ω', 'ATmega328P LOW eşiği VIL = 0,3 · Vcc = 1,5 V'],
      steps: [
        'Dikken akan akım: 5 / 35 000 ≈ 0,143 mA.',
        'Kontak üzerinde kalan gerilim: 0,143 mA · 50 Ω ≈ 7,1 mV; 1,5 V eşiğinin çok altında, LOW güvenle okunur.',
        'Titreşimde kısa açılmalar olacağından durum 100 ms kararlı kalınca kabul edilir.',
      ],
      result: 'Dahili pull-up yeterli; LOW ≈ 7 mV, süzgeçle güvenilir devrilme algılama.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino UNO: eğim anahtarı pin 3 ile GND arasında; 100 ms kararlı devrilmede LED yanar',
      src: `const int TILT = 3, LED = 13;
int kararli = LOW, son = LOW;
unsigned long t0 = 0;

void setup() {
  pinMode(TILT, INPUT_PULLUP); // dik: LOW, eğik: HIGH
  pinMode(LED, OUTPUT);
}

void loop() {
  int o = digitalRead(TILT);
  if (o != son) { t0 = millis(); son = o; }
  if (millis() - t0 > 100) kararli = o;  // 100 ms değişmediyse kabul et
  digitalWrite(LED, kararli);           // eğikse (HIGH) LED yanar
}`,
    },
    test: [
      'Multimetreyi süreklilik kademesine al; anahtarı bacakları aşağıda dik tut: bip (kapalı) gelmeli.',
      'Anahtarı yavaşça yatır: belirli bir açıda bip kesilmeli (OL).',
      'Hafifçe salla: bip sesinin kesik kesik gelmesi normaldir (bilye yuvarlanıyor).',
      'Dik konumda hiç bip gelmiyorsa bilye ya da kontaklar oksitlenmiştir.',
    ],
    trouble: [
      ['Durum sürekli titriyor', 'Titreşim; okumayı 50 – 200 ms kararlılık süzgeciyle yap.'],
      ['Dikken açık, eğikken kapalı', 'Anahtar ters (bacaklar yukarıda) takılmış ya da yazılımda mantık ters.'],
      ['Hiç değişmiyor', 'Pull-up yok, pin boşta; INPUT_PULLUP kullan.'],
      ['Açı hassasiyeti yetersiz', 'Bilyeli anahtar yalnızca kaba eğimi algılar; açı ölçmek için ivmeölçer (MPU6050) kullan.'],
    ],
    equiv: [
      ['SW-200D / SW-460D', 'Farklı boy ve açı değerli bilyeli eğim anahtarları.'],
      ['KY-020 eğim modülü', 'Pull-up direnci ve LED kart üzerinde; dijital çıkış.'],
      ['Titreşim anahtarı (SW-18010P)', 'Yaylı; eğimden çok sarsıntıya tepki verir.'],
      ['İvmeölçer (MPU6050, ADXL345)', 'Açıyı ve hareketi sayısal olarak ölçer; besleme ve I²C ister.'],
    ],
    sim: 'Simülatörde eğim anahtarı dik konumdayken 1 mΩ ile kapalı, “Eğ” ayarıyla açıktır; açı sürekli değil iki durumludur. Bilyenin titreşimi, kontak direnci, açılma açısı ve akım sınırı modellenmez; bu yüzden süzgeç kodu simülatörde fark yaratmaz ama gerçek parçada gereklidir.',
  },

  phototr: {
    overview: [
      'Fototransistör, baz bölgesi ışığa açık bırakılmış bir NPN transistördür. Baz–kollektör ekleminde ışığın ürettiği fotoakım baz akımı yerine geçer ve transistörün kazancıyla (≈ 100 – 1000 kat) yükseltilerek kollektörden emitere akar. Bu sayede aynı ışıkta bir fotodiyottan yüzlerce kat daha büyük akım verir ve doğrudan bir yük direnciyle mikrodenetleyiciye bağlanabilir. Çoğu modelin baz ucu dışarı çıkarılmaz; yalnızca kollektör ve emiter bacakları vardır.',
      'Kızılötesi (850 – 940 nm) için üretilen modeller, karanlık filtreli (siyah ya da koyu mavi) gövdeleriyle görünür ışığı büyük ölçüde süzer; IR LED ile birlikte ışık bariyeri, yansımalı engel ve çizgi sensörü, optik enkoder ve sayaç olarak kullanılır. Şeffaf gövdeli türler görünür ışığa da duyarlıdır ve basit ışık seviyesi algılamada LDR’nin yerine geçer: LDR’den çok daha hızlıdır (µs’ler), ama sıcaklığa ve birimler arası kazanç farkına daha duyarlıdır.',
      'En yaygın bağlantı ortak kollektördür: kollektör besleme gerilimine, emiter bir dirençle GND’ye gider ve emiterdeki gerilim ışıkla artar. Direnç büyüdükçe duyarlılık artar ama transistör daha düşük ışıkta doyuma girer (çıkış beslemeye yaklaşınca artık değişmez) ve tepki yavaşlar.',
    ],
    absmax: [
      ['Kollektör–emiter gerilimi (VCEO)', '≈ 30 V'],
      ['Emiter–kollektör gerilimi (VECO)', '≈ 5 V'],
      ['Kollektör akımı', '≈ 20 mA'],
      ['Güç kaybı', '≈ 75 mW (25 °C)'],
      ['Çalışma sıcaklığı', '≈ −25 … +85 °C'],
    ],
    elec: [
      ['Işık akımı', 'VCE = 5 V, 1000 lx', '—', '≈ 1,5', '—', 'mA'],
      ['Karanlık akım (ICEO)', 'VCE = 20 V, karanlık', '—', '—', '100', 'nA'],
      ['Doyum gerilimi VCE(sat)', 'IC = 1 mA', '—', '≈ 0,2', '0,4', 'V'],
      ['Tepe duyarlılık dalga boyu', '—', '—', '≈ 880 – 940', '—', 'nm'],
      ['Yükselme / düşme süresi', 'VCE = 5 V, RL = 1 kΩ', '—', '≈ 15', '—', 'µs'],
      ['Yarım duyarlılık açısı', '—', '—', '≈ ±10 – 20', '—', '°'],
    ],
    package: [
      ['Kılıf', '3 mm ya da 5 mm LED gövdesi (şeffaf, siyah ya da koyu mavi)'],
      ['Bacak aralığı', '2,54 mm'],
      ['Bacak tanıma', 'Simülatördeki modelde uzun bacak emiter, kısa bacak kollektör; üreticiye göre değişebilir, ölçerek doğrula'],
    ],
    formulas: [
      { name: 'Işık akımı (simülatör modeli)', expr: 'IL ≈ 1,5 mA · (E / 1000 lx)', note: 'Gerçekte kazanç birimden birime ±%50 değişir.' },
      { name: 'Ortak kollektör çıkışı', expr: 'Vçıkış = IL · RE   (Vçıkış < Vcc − VCE(sat))', note: '' },
      { name: 'Doyuma girdiği ışık', expr: 'Emax ≈ (Vcc − VCE(sat)) / (RE · 1,5 µA/lx)', note: '' },
      { name: 'Tepki süresi', expr: 't ≈ 2,2 · RE · Cçıkış', note: 'Büyük RE yavaşlatır.' },
    ],
    example: {
      title: 'Arduino’ya ışık seviyesi girişi (ortak kollektör)',
      given: ['Vcc = 5 V; kollektör 5 V’a, emiter RE = 2,2 kΩ ile GND’ye', 'Duyarlılık: 1,5 mA / 1000 lx', 'VCE(sat) ≈ 0,2 V'],
      steps: [
        '1000 lx’te: V = 1,5 mA · 2,2 kΩ = 3,3 V.',
        '300 lx’te: V = 0,45 mA · 2,2 kΩ ≈ 0,99 V.',
        'Doyum: (5 − 0,2) / (2,2 kΩ · 1,5 µA/lx) ≈ 1455 lx; bunun üstünde çıkış ≈ 4,8 V’ta sabit kalır.',
        'Daha parlak ortamlar için RE küçültülür (ör. 1 kΩ → ≈ 3200 lx’e kadar).',
      ],
      result: 'RE = 2,2 kΩ → 0 – ≈ 1450 lx arası 0 – 4,8 V, ≈ 3,3 mV/lx',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino UNO: emiterdeki gerilimi A0’dan oku, eşik altında LED’i yak (gece lambası)',
      src: `const int LED = 13;

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int ham = analogRead(A0);              // 0 - 1023
  float v = ham * 5.0 / 1023.0;
  float lux = v / 2200.0 / 0.0000015;    // 1,5 µA/lx, RE = 2,2 kΩ
  Serial.println(lux);
  if (lux < 100) digitalWrite(LED, HIGH); // karanlık: LED yanar
  else digitalWrite(LED, LOW);
  delay(200);
}`,
    },
    test: [
      'Multimetreyi Ω kademesine al; ölçü aletinin kendi gerilimiyle C–E arası ölç (kırmızı prob kollektöre).',
      'Karanlıkta (bacakları elle kapat) çok yüksek direnç ya da OL, ışığa tutunca direnç belirgin düşmeli.',
      'Ters yönde ışıktan bağımsız olarak yüksek direnç görülür; bacakları bu şekilde ayırt edebilirsin.',
      'IR modellerini test ederken TV kumandasının ışığını kullan; görünür ışığa az tepki vermesi normaldir.',
    ],
    trouble: [
      ['Çıkış hep beslemeye yakın', 'Doyumda: ışık güçlü ya da RE büyük; RE’yi küçült.'],
      ['Çıkış hep ≈ 0 V', 'Bacaklar ters (emiter–kollektör yer değiştirmiş) ya da IR filtreli model görünür ışıkla deneniyor.'],
      ['Ölçümde 100 Hz dalgalanma', 'Şebeke lambalarının titreşimi; yazılımda ortalama al ya da RE’ye paralel kondansatör koy.'],
      ['İki sensör aynı ışıkta farklı değer veriyor', 'Kazanç birimden birime değişir; yazılımla kalibre et.'],
    ],
    equiv: [
      ['LDR (fotodirenç)', 'Daha yavaş (ms), göze benzer spektrum; basit ışık seviyesi için.'],
      ['Fotodiyot (BPW34)', 'Daha doğrusal ve hızlı, ama akımı yüzlerce kat küçük.'],
      ['TCRT5000 / ITR9909', 'IR LED + fototransistör tek kılıfta yansıma sensörü.'],
      ['TEPT5700', 'Göz duyarlılığına uygun (görünür ışık) ortam ışığı fototransistörü.'],
    ],
    sim: 'Simülatör fototransistörü kollektörden emitere akan, ayarlanan ışıkla doğru orantılı (1,5 mA / 1000 lx, en az 10 nA karanlık akım) ve VCE ≈ 0,15 V’un altında yumuşakça sıfıra inen bir akım kaynağı olarak modeller; böylece doyum doğal olarak ortaya çıkar. Ters yönde akım geçmez. Spektral duyarlılık, tepki süresi, kazançtaki birim farkı, sıcaklık etkisi ve güç sınırı modellenmez; ışık başka parçalardan (IR LED) gelmez, yalnız ayardan okunur.',
  },

  lm35: {
    overview: [
      'LM35, çıkış gerilimi santigrat sıcaklıkla doğrudan orantılı olan hassas bir analog sıcaklık sensörüdür: her 1 °C için 10 mV (25 °C’de 250 mV). Çıkışı Kelvin’e göre değil Celsius’a göre ayarlandığı için ofset çıkarmaya gerek yoktur; bir ADC ile okunan gerilim 100 ile çarpılınca doğrudan °C elde edilir. İçinde iki transistörün baz–emiter gerilimleri arasındaki sıcaklıkla orantılı fark (PTAT) yükseltilerek kullanılır ve fabrikada lazerle kalibre edilir.',
      'Ailenin üyeleri aralık ve doğrulukla ayrılır: LM35 ve LM35A −55 … +150 °C, LM35C −40 … +110 °C, hobi pazarında en yaygın olan TO-92 kılıflı LM35DZ ise 0 … +100 °C içindir (25 °C’de tipik ±0,6 °C). Tek beslemeyle (4 – 30 V) çıkış 0 °C’nin altına inemez; negatif sıcaklık ölçmek için çıkış bir dirençle negatif gerilime çekilir ya da iki diyotla GND kaydırılır.',
      'Çok az akım çeker (≈ 60 µA), bu yüzden kendi kendini ısıtması durgun havada yalnızca ≈ 0,08 °C’dir. Çıkışı küçük kapasitif yükleri iyi sürmez: uzun kabloda salınım görülebilir; çıkışa seri 75 Ω ve GND’ye 1 µF ile önlenir. Ölçtüğü şey, gövdesinin ve bacaklarının sıcaklığıdır; bacaklar bakır yollarla ısıyı hızla taşır.',
    ],
    absmax: [
      ['Besleme gerilimi', '−0,2 … +35 V'],
      ['Çıkış gerilimi', '−1 … +6 V'],
      ['Çıkış akımı', '10 mA'],
      ['Depolama sıcaklığı (TO-92)', '−60 … +150 °C'],
      ['Eklem sıcaklığı', '150 °C'],
    ],
    elec: [
      ['Ölçek katsayısı', 'Vs = 5 V', '9,8', '10', '10,2', 'mV/°C'],
      ['Doğruluk (LM35DZ)', 'TA = 25 °C', '−1,5', '±0,6', '+1,5', '°C'],
      ['Doğruluk (LM35A)', 'TA = 25 °C', '−0,5', '±0,2', '+0,5', '°C'],
      ['Doğrusal olmama', 'tüm aralık', '—', '≈ ±0,2', '±0,5', '°C'],
      ['Sessiz akım', 'Vs = 5 V, 25 °C', '—', '≈ 56', '≈ 80', 'µA'],
      ['Çıkış empedansı', 'IL = 0 – 1 mA', '—', '≈ 0,1', '—', 'Ω'],
      ['Kendi kendini ısıtma', 'durgun hava', '—', '0,08', '—', '°C'],
    ],
    package: [
      ['Kılıf', 'TO-92 (LM35DZ / LM35CZ); düz yüz önde +Vs – Vout – GND'],
      ['Diğer kılıflar', 'TO-46 metal (LM35H, LM35AH), SO-8, TO-220'],
    ],
    formulas: [
      { name: 'Sıcaklık', expr: 'T (°C) = Vout / 10 mV', note: '' },
      { name: 'Arduino ADC dönüşümü (5 V ref)', expr: 'T = ADC · 500 / 1023', note: 'Bir ADC adımı ≈ 0,49 °C.' },
      { name: '1,1 V iç referansla', expr: 'T = ADC · 110 / 1023', note: 'Adım ≈ 0,108 °C, ama en çok 110 °C.' },
      { name: 'Kendi kendini ısıtma', expr: 'ΔT = Vs · IQ · θJA', note: 'θJA ≈ 180 °C/W (TO-92, durgun hava).' },
    ],
    example: {
      title: '37 °C’yi Arduino UNO ile okumak',
      given: ['LM35 beslemesi 5 V', 'Arduino ADC: 10 bit, 5 V referans', 'Gerçek sıcaklık 37 °C'],
      steps: [
        'Çıkış: 37 · 10 mV = 370 mV.',
        'ADC adımı 5 / 1023 ≈ 4,888 mV → 370 / 4,888 ≈ 75,7; ADC 75 ya da 76 okur.',
        'T = 76 · 500 / 1023 ≈ 37,15 °C (75 okunursa ≈ 36,66 °C): çözünürlük ≈ 0,49 °C.',
        'Gerçek kartta analogReference(INTERNAL) (1,1 V) ile adım ≈ 0,108 °C’ye iner (simülatörde bu işlev yok).',
      ],
      result: 'Okuma ≈ 36,7 – 37,2 °C; ±0,5 °C’lik ADC adımı sensör hatasıyla aynı mertebede.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino UNO: LM35 çıkışı A0’da — sıcaklığı seri porta yaz (8 okumanın ortalaması)',
      src: `void setup() {
  Serial.begin(9600);
}

void loop() {
  long toplam = 0;
  for (int i = 0; i < 8; i++) {   // gürültüyü azaltmak için ortalama
    toplam += analogRead(A0);
    delay(5);
  }
  float ham = toplam / 8.0;
  float sicaklik = ham * 500.0 / 1023.0;  // 10 mV/°C, 5 V referans
  Serial.print("Sicaklik: ");
  Serial.print(sicaklik);
  Serial.println(" C");
  delay(1000);
}`,
    },
    test: [
      'LM35’i 5 V ile besle (düz yüz sana bakarken sol +Vs, orta Vout, sağ GND).',
      'Vout ile GND arasını multimetrenin 2 V DC kademesinde ölç: oda sıcaklığında ≈ 0,20 – 0,25 V okunmalı.',
      'Sensörü parmaklarınla tut: gerilim birkaç saniye içinde yükselmeli (≈ 0,30 – 0,34 V).',
      'Çıkış besleme gerilimine yakınsa ya da sensör ısınıyorsa +Vs ile GND ters bağlanmıştır; hemen beslemeyi kes.',
    ],
    trouble: [
      ['Değerler birkaç derece oynuyor', 'ADC gürültüsü ve 0,49 °C’lik adım; ölçümleri ortala, çıkışa 100 nF koy ya da 1,1 V referans kullan.'],
      ['Sensör çok ısınıyor, çıkış anlamsız', 'Bacaklar ters takılmış (GND ile +Vs yer değiştirmiş); bacak sırasını kontrol et.'],
      ['0 °C altında hep 0 okunuyor', 'Tek beslemede çıkış negatife inemez; negatif kaydırma devresi kur ya da DS18B20 kullan.'],
      ['Uzun kabloda okumalar kararsız', 'Çıkış kapasitif yükte salınıyor; çıkışa seri 75 Ω + GND’ye 1 µF ekle, ekranlı kablo kullan.'],
      ['Okunan sıcaklık ortamdan yüksek', 'Sensör kart üzerindeki regülatör ya da işlemcinin ısısını ölçüyor; sensörü ısı kaynaklarından uzak tut.'],
    ],
    equiv: [
      ['TMP36', '2,7 – 5,5 V; 500 mV ofsetle −40 °C’ye kadar tek beslemeyle ölçer (Vout = 0,5 V + 10 mV/°C).'],
      ['LM335', 'Kelvin çıkışlı (10 mV/K) iki uçlu sensör; zener gibi bağlanır.'],
      ['DS18B20', 'Dijital (1-Wire), ±0,5 °C, −55 … +125 °C; uzun kabloda gürültüye dayanıklı.'],
      ['NTC termistör (10 kΩ)', 'Ucuz ve hızlı, ama doğrusal değil; Steinhart–Hart hesabı gerekir.'],
    ],
    sim: 'Simülatörde LM35, besleme ile GND arasında ≈ 80 kΩ’luk iç tüketim ve çıkışta 50 Ω iç dirençli, 10 mV/°C’lik bir gerilim kaynağı olarak modellenir; sıcaklık ayardan okunur. Besleme 4 V’un altındaysa çıkış devre dışı kalır ve 0,5 – 4 V arası beslemede uyarı verilir. Negatif sıcaklıklar 0 V verir (tek besleme davranışı). Doğruluk hatası, doğrusal olmama, kendi kendini ısıtma, tepki süresi ve kapasitif yükte salınım modellenmez.',
  },

  slidepot: {
    overview: [
      'Sürgülü potansiyometre (fader), döner potansiyometrenin doğrusal hareketli sürümüdür: uzun bir direnç izinin üzerinde bir silici (sürgü) kayar ve orta uç, iki uç arasındaki gerilimi sürgünün konumuna göre böler. Ses masalarındaki kanal seviyeleri, ışık masaları, synthesizer ve MIDI denetleyicileri, oyun kontrolleri gibi konumun bir bakışta görülmesi gereken yerlerde kullanılır.',
      'Simülatördeki parça doğrusal eğrili (B tipi) 10 kΩ değerindedir ve ≈ 30 mm stroka sahiptir; değer özellik panelinden değiştirilebilir. Ses uygulamalarında kulağın logaritmik algısına uygun A tipi (logaritmik) faderler kullanılır; mikrodenetleyiciye bağlanacak bir kontrol için doğrusal tip doğrudur. Profesyonel motorlu faderler, konumu yazılımla da değiştirebilen bir DC motor ve dokunma algılayıcı içerir.',
      'Gerilim bölücü olarak kullanırken uçlardan biri Vcc’ye, diğeri GND’ye, orta uç ADC girişine bağlanır. Sürgü yalnızca ölçüm akımı taşıyacak şekilde tasarlanmıştır: potansiyometre reosta (ayarlı seri direnç) olarak bir LED ya da motor akımını taşıtılırsa ince direnç izi yanar. Mekanik ömür sınırlıdır ve toz, sürgüde “cızırtı” denilen ani sıçramalara yol açar.',
    ],
    absmax: [
      ['Anma gücü (doğrusal, 70 °C ortam)', '≈ 0,05 – 0,25 W (boy ve stroka göre)'],
      ['En yüksek çalışma gerilimi', '≈ 100 – 200 V DC'],
      ['Sürgü akımı', 'birkaç mA (ölçüm amaçlı)'],
      ['Çalışma sıcaklığı', '≈ −10 … +60 °C'],
    ],
    elec: [
      ['Toplam direnç toleransı', '25 °C', '−20', '—', '+20', '%'],
      ['Uç (kalıntı) direnci', 'sürgü uçta', '—', '—', '≈ 1', '% (R’nin)'],
      ['Doğrusallık', 'B eğrisi', '—', '≈ ±10', '—', '%'],
      ['Mekanik ömür', '—', '≈ 15 000', '—', '—', 'tam hareket'],
    ],
    package: [
      ['Strok', '≈ 30 mm (15, 20, 45, 60, 100 mm türleri de var)'],
      ['Bacaklar', '3 elektrik bacağı (iki uç ve sürgü) + gövde tutma tırnakları; bazı türlerde stereo (çift) iz'],
      ['Kumanda', 'Düz kol; kapak (knob) takılır'],
    ],
    formulas: [
      { name: 'Yüksüz çıkış', expr: 'Vçıkış = Vgiriş · x,   x = konum (0 – 1)', note: '' },
      { name: 'Yüklü çıkış', expr: 'Vçıkış = Vgiriş · (x·R ∥ RL) / ((1 − x)·R + (x·R ∥ RL))', note: 'RL: çıkışa bağlanan yük.' },
      { name: 'Çıkış empedansı', expr: 'Zçıkış = x · (1 − x) · R,  en çok R / 4 (orta konumda)', note: 'ADC için ≤ 10 kΩ önerilir.' },
      { name: 'Toplam güç', expr: 'P = Vgiriş² / R', note: '5 V ve 10 kΩ’da 2,5 mW.' },
    ],
    example: {
      title: 'Faderin çıkışını 10 kΩ’luk bir yük ile yüklemek',
      given: ['Fader: 10 kΩ, uçlar 5 V ve GND’de', 'Sürgü ortada (x = 0,5)', 'Çıkışa 10 kΩ yük bağlı'],
      steps: [
        'Alt yarı (5 kΩ) yükle paralel: 5 kΩ ∥ 10 kΩ ≈ 3,333 kΩ.',
        'Çıkış: 5 · 3,333 / (5 + 3,333) ≈ 2,0 V (yüksüz 2,5 V yerine).',
        'Yük olmadan çıkış empedansı en çok 10 kΩ / 4 = 2,5 kΩ’dur; Arduino ADC’si (≈ 100 MΩ) çıkışı yüklemez.',
      ],
      result: 'Yüklü çıkış ≈ 2,0 V (%20 hata); yük, fader direncinin en az 10 katı olmalı ya da araya op-amp tamponu konmalı.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino UNO: sürgü A0’da — konuma göre pin 9’daki LED parlaklığı',
      src: `const int LED = 9;

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int konum = analogRead(A0);          // 0 - 1023
  int pwm = map(konum, 0, 1023, 0, 255);
  analogWrite(LED, pwm);
  Serial.println(konum * 100.0 / 1023.0); // yüzde olarak konum
  delay(50);
}`,
    },
    test: [
      'Ω kademesinde iki uç arası (1 – 3) ölç: anma değerinin ±%20’si içinde olmalı (10 kΩ → 8 – 12 kΩ).',
      'Bir prob uçta, diğeri sürgüde iken sürgüyü yavaşça kaydır: direnç kesintisiz ve düzgün değişmeli.',
      'Ani sıçramalar ya da OL’a atlama, kirli ya da aşınmış iz demektir.',
      'İki uçtaki kalıntı direnç birkaç on Ω’u geçmemeli.',
    ],
    trouble: [
      ['Okunan değer titriyor, cızırtı var', 'Sürgü kirlenmiş ya da aşınmış; kontak spreyi kullan, yazılımda ortalama al, çıkışa 100 nF koy.'],
      ['Değer sürgünün yalnızca bir kısmında değişiyor', 'Logaritmik (A tipi) fader kullanılıyor; doğrusal (B) tipe geç.'],
      ['Uçlarda 0 ve 1023’e ulaşılmıyor', 'Kalıntı direnç; yazılımda kalibre et (en küçük ve en büyük değeri kaydet).'],
      ['Fader ısındı, değer kalıcı bozuldu', 'Reosta olarak yük akımı taşıtıldı; potansiyometreyi yalnızca bölücü olarak kullan.'],
    ],
    equiv: [
      ['Döner potansiyometre', 'Aynı elektrik modeli; daha az yer kaplar, konum bir bakışta daha zor görülür.'],
      ['Motorlu fader', 'Yazılımla konum değiştirme; DAW denetleyicileri için.'],
      ['Döner enkoder', 'Sonsuz döner, dijital çıkış; mutlak konum vermez.'],
      ['Yumuşak (membran) potansiyometre', 'İnce şerit; parmakla dokunulan noktayı verir.'],
    ],
    sim: 'Simülatörde sürgülü potansiyometre, döner potansiyometreyle aynı elektrik modelini kullanır: konum ayarına göre bölünmüş iki doğrusal direnç (her parça en az 0,5 Ω). Konum özellik panelinden ya da 3B sahnede değiştirilir. Logaritmik eğri, tolerans, kalıntı direnç, sürgü gürültüsü, güç sınırı ve yanma modellenmez.',
  },

  logicprobe: {
    overview: [
      'Mantık probu, dijital bir devrede bir noktanın mantık seviyesini tek bakışta gösteren kalem biçimli bir test aletidir. Ucunun gerilimini iki eşikle karşılaştırır: yüksek eşiğin üstü HIGH (kırmızı LED), düşük eşiğin altı LOW (yeşil LED), arası ya da boşta kalan uç belirsiz olarak gösterilir. Multimetreden farkı, sayıya değil mantık durumuna odaklanması ve hızlı darbeleri yakalayabilmesidir.',
      'Gerçek problar beslemelerini test edilen devreden alır (kırmızı klips Vcc, siyah klips GND) ve bir TTL / CMOS seçicisi taşır: TTL’de eşikler 0,8 V ve 2,0 V, CMOS’ta beslemenin ≈ %30’u ve %70’idir. Çoğunda bir “darbe” LED’i ve darbe uzatıcı vardır: birkaç on nanosaniyelik tek bir darbe bile LED’i ≈ 50 ms yakarak görünür kılar; bellek (memory) konumu ilk darbeyi kalıcı olarak gösterir.',
      'Simülatördeki prob TTL eşiklerini kullanır (> 2 V HIGH, < 0,8 V LOW) ve sarı ile belirsiz ya da boşta durumu gösterir. Boşta (floating) giriş, açık kalmış bir pin ya da kopuk bir kablo bulmanın en hızlı yoludur: sağlam bir çıkış her zaman HIGH ya da LOW gösterir.',
    ],
    absmax: [
      ['Besleme gerilimi (tipik el probu)', '≈ 4 – 18 V DC (devreden)'],
      ['Uç giriş gerilimi', '≈ besleme ± birkaç V; bazı modeller ±50 V’a kadar korumalı'],
      ['Ters besleme koruması', 'Çoğu modelde var (diyotla)'],
    ],
    elec: [
      ['HIGH eşiği (TTL)', '—', '—', '2,0', '—', 'V'],
      ['LOW eşiği (TTL)', '—', '—', '0,8', '—', 'V'],
      ['HIGH / LOW eşiği (CMOS)', 'Vcc’ye göre', '—', '%70 / %30', '—', '—'],
      ['Giriş direnci', '—', '—', '≈ 1', '—', 'MΩ'],
      ['Yakalanan en kısa darbe', '—', '—', '≈ 10 – 30', '—', 'ns'],
      ['Darbe uzatma süresi', '—', '—', '≈ 50', '—', 'ms'],
    ],
    formulas: [
      { name: 'Seviye kararı (simülatör)', expr: 'V > 2 V → HIGH · V < 0,8 V → LOW · arası → belirsiz', note: '' },
      { name: 'Probun yükleme etkisi', expr: 'Vuç = Vkaynak · Rprob / (Rkaynak + Rprob)', note: 'Rprob ≈ 1 MΩ.' },
      { name: 'CMOS eşikleri', expr: 'VIH ≈ 0,7 · Vcc · VIL ≈ 0,3 · Vcc', note: '' },
    ],
    example: {
      title: '100 kΩ pull-up’lı bir girişi probla kontrol etmek',
      given: ['Hat: 5 V’a 100 kΩ pull-up ile çekilmiş, sürücü yok', 'Prob giriş direnci: 1 MΩ'],
      steps: [
        'Prob ve pull-up bir bölücü oluşturur: V = 5 · 1 MΩ / (100 kΩ + 1 MΩ) ≈ 4,545 V.',
        '4,545 V > 2 V → prob HIGH (kırmızı) gösterir; yükleme hatası ≈ %9, mantık sonucu değişmez.',
        'Pull-up yoksa hat boştadır ve prob belirsiz (sarı) gösterir; pull-up eksikliği böylece bulunur.',
      ],
      result: 'Prob HIGH gösterir; 1 MΩ’luk giriş zayıf pull-up’ları bile bozmaz.',
    },
    test: [
      'Probun GND’sini devrenin GND’sine bağla (gerçek probda besleme klipslerini de).',
      'Ucu 5 V’a değdir: HIGH; GND’ye değdir: LOW gösterilmeli.',
      'Ucu boşta bırak: belirsiz (sarı) görünmeli.',
      'Gerçek probda bir 555 osilatörünün çıkışına değdirerek darbe LED’inin yanıp söndüğünü kontrol et.',
    ],
    trouble: [
      ['Her yerde belirsiz gösteriyor', 'Probun GND’si devreye bağlı değil; referans olmadan ölçüm anlamsız.'],
      ['Çıkış pini belirsiz gösteriyor', 'Pin çıkış olarak ayarlanmamış (pinMode) ya da 0,8 – 2 V arasında bir gerilim var (yük çok ağır ya da iki çıkış çakışıyor).'],
      ['3,3 V devrede HIGH sınırda', 'TTL eşikleri 3,3 V için de geçerlidir (3,3 > 2 V), ama CMOS modunda eşik değişir; doğru modu seç.'],
      ['Hızlı sinyalde sürekli iki renk birden', 'Sinyal kare dalgadır; frekans ve görev oranı için osiloskop ya da mantık analizörü kullan.'],
    ],
    equiv: [
      ['Multimetre (V DC)', 'Gerçek gerilimi sayı olarak verir; hızlı darbeleri göremez.'],
      ['Mantık analizörü', 'Çok kanalın zamanla değişimini kaydeder.'],
      ['Osiloskop', 'Analog dalga biçimini, yükselme süresini ve gürültüyü gösterir.'],
      ['LED + direnç', 'En basit gösterge; yalnız HIGH’ı gösterir, boşta durumu ayırt edemez.'],
    ],
    sim: 'Simülatörde mantık probu, ucu ile GND arasında 1 MΩ’luk bir yük olarak devreye girer ve uç gerilimini her adımda okur: > 2 V HIGH, < 0,8 V LOW, arası belirsiz; uç hiçbir yere bağlı değilse boşta (sarı) gösterir. TTL/CMOS seçimi, darbe yakalama ve uzatma, bellek konumu ve probun kendi beslemesi modellenmez; çok hızlı değişimler yalnızca simülasyon adımında görülür.',
  },

  funcgen: {
    overview: [
      'Sinyal (fonksiyon) jeneratörü, frekansı, genliği ve DC kayması ayarlanabilen periyodik dalga biçimleri üretir: sinüs, kare, üçgen ve testere dişi. Filtrelerin frekans cevabını ölçmek, yükselteçlerin kazancını ve bozulmasını görmek, bir RC devresinin dolma-boşalmasını izlemek ya da bir mikrodenetleyiciye saat ve test sinyali vermek için osiloskopla birlikte en temel laboratuvar aletidir.',
      'Günümüzün jeneratörleri DDS (doğrudan sayısal sentez) kullanır: bir faz akümülatörü ve dalga tablosu, yüksek hızlı bir DAC ile analog sinyale çevrilir; frekans çözünürlüğü µHz seviyesine iner. Çıkış katı 50 Ω iç dirençlidir. Önemli bir ayrıntı: ekrandaki genlik çoğu cihazda 50 Ω yük için ayarlanır, açık devrede çıkış iki katı olur. Simülatördeki jeneratörde ayarlanan değer açık devre (yüksüz) tepe genliğidir.',
      'Kare dalgada görev oranı (duty) ayarlanarak PWM benzeri sinyaller üretilebilir; DC kayma ile sinyal tamamen pozitif tarafa taşınabilir (ör. 0 – 5 V mantık sinyali için genlik 2,5 V, kayma 2,5 V). Jeneratörün GND ucu çoğu masaüstü cihazda şebeke toprağına bağlıdır; osiloskopla birlikte kullanılırken ortak toprak bağlantısı unutulmamalıdır.',
    ],
    absmax: [
      ['Çıkışa dışarıdan uygulanan gerilim', '≈ ±10 V üstü çıkış katına zarar verebilir (modele göre; çoğu cihazda koruma sınırlıdır)'],
      ['Çıkış kısa devresi', 'Çoğu cihaz sürekli kısa devreye dayanır (50 Ω iç direnç akımı sınırlar)'],
      ['En büyük çıkış', 'Tipik: 20 V tepeden tepeye açık devre (50 Ω yükte 10 V)'],
    ],
    elec: [
      ['Çıkış iç direnci (simülatör)', '—', '—', '50', '—', 'Ω'],
      ['Frekans aralığı (simülatör)', '—', '0,1', '—', '5000', 'Hz'],
      ['Tepe genlik (simülatör, açık devre)', '—', '0', '—', '20', 'V'],
      ['DC kayma (simülatör)', '—', '−20', '—', '+20', 'V'],
      ['Kare dalga görev oranı (simülatör)', '—', '1', '50', '99', '%'],
    ],
    formulas: [
      { name: 'Yükteki genlik', expr: 'Vyük = Vayar · RL / (50 Ω + RL)', note: '50 Ω yükte yarıya iner.' },
      { name: 'RMS değerler (tepe genlik A)', expr: 'Sinüs A/√2 · Kare A · Üçgen ve testere A/√3', note: 'DC kayma yokken.' },
      { name: 'Periyot ve frekans', expr: 'T = 1 / f', note: '' },
      { name: 'RC alçak geçiren kesim frekansı', expr: 'fc = 1 / (2π · R · C)', note: 'Jeneratörle taranarak ölçülür.' },
    ],
    example: {
      title: '5 V tepe sinüsü 100 Ω yüke uygulamak',
      given: ['Ayar: sinüs, 1 kHz, genlik 5 V (açık devre tepe), kayma 0', 'Yük: 100 Ω', 'Jeneratör iç direnci: 50 Ω'],
      steps: [
        'Yükteki tepe gerilim: 5 · 100 / (50 + 100) ≈ 3,333 V.',
        'Açık devre RMS: 5 / √2 ≈ 3,536 V; aynı ayarda üçgen dalga 5 / √3 ≈ 2,887 V RMS olurdu.',
        'Yükteki RMS: 3,333 / √2 ≈ 2,357 V; multimetrenin V∿ kademesi bu değeri gösterir.',
      ],
      result: 'Yükte ≈ 3,33 V tepe (≈ 2,36 V RMS); iç direnç nedeniyle düşük empedanslı yüklerde genlik belirgin azalır.',
    },
    test: [
      'Çıkışı osiloskoba (1 MΩ) bağla; seçilen dalga biçimi, frekans ve genlik ekranda doğrulanmalı.',
      'Çıkışa 50 Ω yük bağla: genlik açık devre değerinin yarısına inmeli (iç direncin 50 Ω olduğunu gösterir).',
      'DC kaymayı değiştir: dalga dikey eksende kaymalı, biçimi değişmemeli.',
      'Multimetrenin V∿ kademesi sinüste genlik / √2 göstermeli (yüksek frekansta multimetre doğruluğu düşer).',
    ],
    trouble: [
      ['Genlik ayardan düşük', 'Yük empedansı küçük; 50 Ω iç dirençle bölünüyor. Yüksek empedanslı yük kullan ya da genliği artır.'],
      ['Osiloskopta dalga kayıyor, duraksamıyor', 'Osiloskop tetiklemesi yanlış kanalda ya da seviyesi dalganın dışında; tetik seviyesini dalganın ortasına getir.'],
      ['Mikrodenetleyici girişi bozuldu', 'Sinyal negatife iniyordu ya da 5 V’u aştı; mantık girişleri için genlik ve kaymayı 0 – 5 V aralığına ayarla.'],
      ['Kare dalgada aşma ve çınlama', 'Uzun kablo ve uyumsuz sonlandırma; kısa kablo ya da 50 Ω sonlandırma kullan.'],
    ],
    equiv: [
      ['DDS modülü (AD9833)', 'Mikrodenetleyiciyle sürülen küçük sinüs/üçgen/kare üreteci (0 – 12,5 MHz).'],
      ['NE555 astable', 'Basit sabit kare dalga; ayarı RC ile yapılır.'],
      ['Arduino tone() / PWM', 'Kare dalga ve PWM; genlik sabit (0 – 5 V).'],
      ['Ses kartı + yazılım', 'Ses bandında (20 Hz – 20 kHz) düşük maliyetli sinyal kaynağı.'],
    ],
    sim: 'Simülatörde jeneratör, 50 Ω seri iç dirençli zamanla değişen ideal bir gerilim kaynağıdır: dalga = kayma + genlik · biçim(f · t); kare dalgada görev oranı ayarlanabilir. Frekans 0,1 Hz – 5 kHz, genlik 0 – 20 V tepe (açık devre), kayma ±20 V arasındadır. Simülasyon zaman adımı yüksek frekansta dalgayı kaba örnekleyebilir. Çıkış koruması, aşırı yük, harmonik bozulma, yükselme süresi ve modülasyon (AM/FM/tarama) modellenmez.',
  },

  multimeter: {
    overview: [
      'Dijital multimetre (DMM), gerilim, akım ve direnç ölçümünü tek bir alette toplar. İçinde bir hassas gerilim bölücü (kademeler), akım ölçmek için küçük şönt dirençler, direnç ölçmek için bir sabit akım kaynağı ve bunların hepsini okuyan çift eğimli ya da sigma-delta bir ADC bulunur. Elektronikte en çok kullanılan ölçü aletidir; arıza bulmanın ilk adımı neredeyse her zaman multimetredir.',
      'Gerilim ölçerken alet devreye paralel bağlanır ve ≈ 10 MΩ giriş direnciyle devreyi çok az yükler. Akım ölçerken devre açılıp alet seri bağlanır; bu sırada probun doğru jakta olması hayatidir: VΩmA jakı küçük akımlar için ≈ 400 mA sigortalıdır, 10A jakı ise COM’a neredeyse kısa devredir ve yalnız büyük akımlar içindir. Prob 10A jakında unutulup gerilim ölçülmeye çalışılırsa kaynak kısa devre olur. Direnç ve süreklilik ölçümleri yalnızca enerjisiz devrede yapılır.',
      'AC gerilimde “true RMS” aletler bozuk dalga biçimlerinin de gerçek etkin değerini okur; ucuz aletler sinüs varsayarak ortalama değeri ölçeklendirir ve kare ya da PWM sinyallerde yanılır. Güvenlik sınıfı (CAT II, III, IV) aletin hangi ortamda ve hangi geçici gerilime dayanacağını belirtir: priz ve dağıtım panosu ölçümleri için en az CAT III 600 V gerekir.',
    ],
    absmax: [
      ['Güvenlik sınıfı (tipik el multimetresi)', 'CAT III 600 V / CAT II 1000 V'],
      ['En yüksek giriş gerilimi (V jakı)', '≈ 600 – 1000 V DC veya AC RMS (sınıfına göre)'],
      ['mA jakı sigortası', '≈ 400 mA hızlı (yüksek kesme kapasiteli, ≥ 600 V)'],
      ['10A jakı', '10 A (ölçüm ≤ 10 – 30 s, ardından birkaç dakika ara); 10 A / ≥ 600 V sigorta'],
      ['Ω ve süreklilik koruması', '≈ 250 – 600 V (kısa süre)'],
    ],
    elec: [
      ['V⎓ giriş direnci', 'tüm kademeler', '—', '10', '—', 'MΩ'],
      ['V⎓ doğruluk (tipik 6000 sayımlı)', '25 °C', '—', '±(%0,5 + 2 hane)', '—', '—'],
      ['mA jakı şönt direnci (simülatör)', '—', '—', '0,1', '—', 'Ω'],
      ['10A jakı şönt direnci (simülatör)', '—', '—', '0,01', '—', 'Ω'],
      ['Ω ölçüm akımı (simülatör)', '—', '—', '1', '—', 'mA'],
      ['Süreklilik bip eşiği (simülatör)', '—', '—', '50', '—', 'Ω'],
      ['AC (RMS) ortalama penceresi (simülatör)', '—', '—', '100', '—', 'ms'],
    ],
    formulas: [
      { name: 'Voltmetrenin yükleme etkisi', expr: 'Vokunan = VTh · Rm / (RTh + Rm)', note: 'Rm ≈ 10 MΩ; RTh: ölçülen noktanın Thevenin direnci.' },
      { name: 'Akım ölçümünde yük gerilimi (burden)', expr: 'Vyük = I · Rşönt', note: 'Devrede ölçülen akımı biraz azaltır.' },
      { name: 'Direnç ölçümü', expr: 'R = Vuç / Iölçüm', note: 'Devrede enerji varsa bu ilişki bozulur.' },
      { name: 'RMS', expr: 'VRMS = √(ortalama(v²))', note: 'Sinüste Vtepe / √2.' },
    ],
    example: {
      title: 'Yüksek dirençli bir bölücüde voltmetre hatası',
      given: ['10 V, 1 MΩ + 1 MΩ gerilim bölücü (orta nokta gerçek değeri 5 V)', 'Multimetre giriş direnci: 10 MΩ'],
      steps: [
        'Orta noktanın Thevenin eşdeğeri: VTh = 5 V, RTh = 1 MΩ ∥ 1 MΩ = 500 kΩ.',
        'Okunan: 5 · 10 / (0,5 + 10) ≈ 4,762 V.',
        'Hata: (5 − 4,762) / 5 ≈ %4,76; 10 kΩ’luk bir bölücüde bu hata ≈ %0,05’e iner.',
      ],
      result: 'Multimetre ≈ 4,76 V okur; MΩ seviyesindeki devrelerde voltmetrenin yükleme etkisi hesaba katılmalıdır.',
    },
    test: [
      'Probları kısa devre et, Ω kademesinde ≈ 0,1 – 0,3 Ω (prob direnci) okunmalı; süreklilikte bip gelmeli.',
      'Bilinen bir pili ve bilinen bir direnci (ör. %1’lik 10 kΩ) ölçerek doğruluğu kontrol et.',
      'mA sigortasını kontrol et: akım kademesinde aleti 5 V – 1 kΩ devresine seri bağla; ≈ 5 mA okunmalı. 0 okunuyorsa sigorta atmıştır.',
      'Probların kablosunu bükerek ölçümün titremediğini kontrol et; kopuk prob en sık arızadır.',
    ],
    trouble: [
      ['Akım kademesinde hep 0 okunuyor', 'Sigorta atmış (akım kademesinde kaynağa paralel bağlanmış olabilir); “Sigortayı değiştir” ile onar ve seri bağla.'],
      ['Gerilim ölçerken kaynak kısa devre oldu', 'Kırmızı prob 10A jakında ya da kademe A’da; gerilim için kırmızı probu VΩmA jakına, kademeyi V’ye al.'],
      ['Direnç ölçümü anlamsız', 'Devre enerjili ya da paralel yollar var; enerjiyi kes, parçanın bir bacağını sök.'],
      ['AC gerilim PWM sinyalde yanlış', 'Ortalama okuyan (true RMS olmayan) alet ya da frekans aletin bandının dışında; osiloskopla ölç.'],
      ['Okumalar yavaşça değişiyor', 'Pil zayıf; ekranda pil işaretine bak ve pili değiştir.'],
    ],
    equiv: [
      ['Pens ampermetre', 'Devreyi açmadan kablo etrafından akım ölçer (AC; Hall etkili türlerde DC).'],
      ['Masaüstü multimetre (5½ hane)', 'Çok daha yüksek doğruluk ve çözünürlük; laboratuvar ölçümleri için.'],
      ['Osiloskop', 'Zamanla değişen sinyalin biçimini gösterir; tek sayı yerine dalga.'],
      ['INA219 akım/gerilim modülü', 'Mikrodenetleyiciyle sürekli akım ve güç kaydı.'],
    ],
    sim: 'Simülatördeki multimetre üç jaklıdır: V⎓ ve V∿ kademelerinde 10 MΩ giriş direnci; A kademesinde VΩmA jakı 0,1 Ω şönt (400 mA sigorta), 10A jakı her kademede COM’a 0,01 Ω şönt (10 A sigorta); Ω ve süreklilikte 1 mA ölçüm akımı (2 MΩ üstü OL, 50 Ω altı bip). V∿ son 100 ms’nin gerçek RMS’ini (DC bileşen dahil) gösterir. Sigorta aşımında “FUSE” görünür; prob 10A jakında unutulursa ve devrede enerjiliyken Ω ölçülürse uyarı verir. Kademe doğruluğu, sayım/çözünürlük, frekans sınırı ve güvenlik sınıfı modellenmez.',
  },

  scope: {
    overview: [
      'Osiloskop, bir ya da daha çok noktadaki gerilimi zamanın fonksiyonu olarak çizer. Yatay eksen zaman/bölme (time/div), dikey eksen volt/bölme (V/div) ile ölçeklenir; ekrandaki ızgaradan tepe gerilim, periyot, frekans, yükselme süresi, faz farkı ve gürültü doğrudan okunur. Multimetre bir sayı verirken osiloskop sinyalin biçimini gösterir: PWM görev oranı, kondansatör dolma eğrisi, doğrultucu dalgalanması ya da bir yükselteçteki kırpılma ancak onunla görülür.',
      'Ekranın sabit durması için tetikleme gerekir: alet, seçilen kanaldaki sinyal belirli bir seviyeyi belirli yönde (ör. yükselen kenar) geçtiğinde çizime başlar. Giriş tipik olarak 1 MΩ ∥ ≈ 15 pF’tır; ×10 prob bunu 10 MΩ ∥ ≈ 12 pF’a çıkarır, devreyi daha az yükler ve bant genişliğini korur ama sinyali 10’a böler (alet ekranda geri çarpar). ×1 konumu yalnızca birkaç MHz’e kadar uygundur.',
      'Masaüstü osiloskoplarda tüm kanalların GND klipsi ortaktır ve şebeke toprağına bağlıdır. Bu yüzden GND klipsi yalnızca devrenin toprağına bağlanır; topraklı bir cihazda farklı bir noktaya bağlanırsa o nokta kısa devre olur. İki nokta arasındaki gerilim, iki kanalın farkı (CH1 − CH2) alınarak ya da diferansiyel probla ölçülür.',
    ],
    absmax: [
      ['Giriş gerilimi (×1 prob, tipik giriş katı)', '≈ 300 V RMS CAT I/II (modele göre; yüksek frekansta düşer)'],
      ['×10 prob sınırı', '≈ 300 – 600 V (probun üzerindeki değer)'],
      ['GND klipsi', 'Şebeke toprağına bağlı: yalnızca toprak potansiyelindeki noktaya bağlanır'],
    ],
    elec: [
      ['Kanal sayısı (simülatör)', '—', '—', '2', '—', '—'],
      ['Zaman / bölme (simülatör)', '10 yatay bölme', '0,5 ms', '—', '0,5 s', '—'],
      ['V / bölme (simülatör)', '8 dikey bölme (±4)', '0,1', '—', '50', 'V'],
      ['Giriş direnci ×1 / ×10', '—', '—', '1 / 10', '—', 'MΩ'],
      ['Giriş kapasitesi (gerçek alet)', '×1 prob', '—', '≈ 15', '—', 'pF'],
      ['Bant genişliği (gerçek, ×1 prob)', '—', '—', '≈ 6 – 10', '—', 'MHz'],
    ],
    formulas: [
      { name: 'Periyot ve frekans', expr: 'T = bölme sayısı · zaman/bölme   ·   f = 1 / T', note: '' },
      { name: 'Gerilim', expr: 'V = bölme sayısı · V/bölme', note: '×10 prob ekranda zaten düzeltilir.' },
      { name: 'Yükselme süresi – bant genişliği', expr: 'tr ≈ 0,35 / BW', note: 'Ölçülebilecek en kısa yükselme süresi.' },
      { name: 'Faz farkı', expr: 'φ = 360° · Δt / T', note: 'İki kanal arasındaki zaman kayması.' },
    ],
    example: {
      title: 'Ekrandan frekans ve genlik okumak',
      given: ['Zaman/bölme: 5 ms, V/bölme: 2 V', 'Bir periyot yatayda 4 bölme', 'Tepeden tepeye 3,2 bölme'],
      steps: [
        'Periyot: 4 · 5 ms = 20 ms → f = 1 / 0,02 = 50 Hz.',
        'Tepeden tepeye: 3,2 · 2 V = 6,4 V → tepe genlik 3,2 V.',
        'Sinüs ise RMS ≈ 3,2 / √2 ≈ 2,26 V; multimetrenin V∿ kademesiyle karşılaştırılabilir.',
      ],
      result: 'f = 50 Hz, 6,4 V tepeden tepeye (≈ 2,26 V RMS)',
    },
    test: [
      'Gerçek osiloskopta probu önündeki kalibrasyon çıkışına (1 kHz, ≈ 3 – 5 V kare) bağla.',
      'Kare dalganın köşeleri düz olmalı; yuvarlak ya da sivri köşeler ×10 probun dengelenmesi gerektiğini gösterir (prob üzerindeki trimmeri ayarla).',
      'Simülatörde sinyal jeneratörünü (50 Hz, 5 V sinüs) CH1’e bağla: zaman/bölme 5 ms iken bir periyot 4 bölme, tepe 5 V görünmeli.',
      'İki kanala aynı sinyali vererek kanalların aynı genliği gösterdiğini kontrol et.',
    ],
    trouble: [
      ['Ekran düz çizgi', 'GND klipsi bağlı değil, V/bölme çok büyük ya da zaman/bölme çok uzun; ayarları sinyale göre küçült.'],
      ['Dalga ekranda kayıyor', 'Tetik seviyesi dalganın dışında ya da tetik yanlış kanalda; seviyeyi dalganın ortasına getir.'],
      ['Ölçülen genlik 10 kat yanlış', 'Prob ×10 ama alet ×1 ayarında (ya da tersi); prob ayarını eşleştir.'],
      ['GND klipsi bağlanınca devre kısa devre oldu', 'Klips toprağa bağlı olmayan bir noktaya takıldı; yalnız devre toprağına bağla, farkı iki kanalla ölç.'],
      ['Yüksek frekansta genlik düşük', 'Bant genişliği ya da ×1 prob sınırı; ×10 prob kullan.'],
    ],
    equiv: [
      ['USB osiloskop / el osiloskobu', 'Taşınabilir, bilgisayara bağlanır; bant genişliği genellikle düşük.'],
      ['Mantık analizörü', 'Çok sayıda dijital kanal ve protokol çözme; analog biçim göstermez.'],
      ['Multimetre', 'Tek sayısal değer; dalga biçimi göstermez.'],
      ['Arduino seri çizici', 'ADC ile birkaç kHz’e kadar çok basit bir “osiloskop”.'],
    ],
    sim: 'Simülatördeki osiloskop iki kanallıdır; her kanal ucu ile ortak GND arasında 1 MΩ (×1) ya da 10 MΩ (×10) yük oluşturur. Gerilim her simülasyon adımında örneklenir, ekranda 10 yatay ve ±4 dikey bölme vardır; CH1’in 0 V’u yükselen yönde geçtiği noktaya tetiklenir (tetik seviyesi sabittir; hiç 0 V’u geçmeyen sinyaller ekranda kayabilir). Ekranda prob oranından bağımsız gerçek gerilim gösterilir. Giriş kapasitesi, bant genişliği, AC kuplaj, prob dengelemesi ve GND klipsinin şebeke toprağına bağlantısı modellenmez; yüksek frekanslar zaman adımıyla sınırlıdır.',
  },

  logic8: {
    overview: [
      'Mantık analizörü, birçok dijital hattın aynı anda HIGH / LOW durumunu yüksek hızda örnekleyip zaman ekseninde gösterir. Osiloskoptan farkı, gerilimin biçimini değil yalnızca mantık seviyesini kaydetmesi, buna karşılık çok sayıda kanalı uzun süre boyunca izleyebilmesidir. SPI, I²C, UART, shiftOut, servo darbeleri ve PWM gibi sinyallerin zamanlamasını, sırasını ve içeriğini görmek için kullanılır; yazılımla protokol çözücüler baytları doğrudan okunur hâle getirir.',
      'Hobi dünyasında en yaygın olanı, 8 kanallı ve 24 MHz örnekleme hızlı, USB’ye bağlanan küçük analizörlerdir; ücretsiz yazılımlarla (PulseView/sigrok) kullanılır. Doğru sonuç için örnekleme hızı, ölçülen en hızlı sinyalin en az 4 – 10 katı olmalıdır. Örneğin 1 MHz SPI saatini güvenle görmek için ≥ 4 MS/s gerekir.',
      'Simülatördeki analizör 8 kanallıdır; tel renkleri direnç renk kodu sırasını izler (D0 siyah … D7 mor) ve gri tel GND’dir. Kodla üretilen hızlı kenarları (shiftOut, servo darbeleri) doğrudan yakalar. GND’si devrenin toprağına bağlanmadan alınan kayıtlar anlamsızdır.',
    ],
    absmax: [
      ['Giriş gerilimi (ucuz 24 MHz klonlar)', '≈ 0 – 5 V (çoğunda koruma sınırlı; 5,5 V üstü ve negatif gerilim zarar verebilir)'],
      ['Giriş gerilimi (korumalı ticari modeller)', '≈ ±25 V'],
      ['GND', 'USB üzerinden bilgisayarın toprağına bağlıdır: yalnızca devre toprağına bağla'],
    ],
    elec: [
      ['Kanal sayısı', '—', '—', '8', '—', '—'],
      ['HIGH eşiği (simülatör)', '—', '—', '2,0', '—', 'V'],
      ['LOW eşiği (simülatör)', '—', '—', '0,8', '—', 'V'],
      ['Giriş direnci (simülatör)', '—', '—', '10', '—', 'MΩ'],
      ['Zaman / bölme (simülatör)', '—', '0,1 ms', '—', '0,5 s', '—'],
      ['Örnekleme hızı (tipik USB klon)', '—', '—', '24', '—', 'MS/s'],
      ['Kayıt sınırı (simülatör)', '—', '—', '20 000', '—', 'kenar'],
    ],
    formulas: [
      { name: 'Gerekli örnekleme hızı', expr: 'fs ≥ 4 … 10 · fsinyal', note: '' },
      { name: 'PWM görev oranı', expr: 'D = tHIGH / T', note: '' },
      { name: 'Seri bit süresi (UART)', expr: 'tbit = 1 / baud', note: '9600 baud → ≈ 104,2 µs.' },
    ],
    example: {
      title: 'analogWrite(9, 64) sinyalini ölçmek',
      given: ['Arduino UNO pin 9: PWM frekansı ≈ 490 Hz', 'analogWrite değeri: 64 / 255', 'Analizör D0 → pin 9, GND → GND'],
      steps: [
        'Periyot: T = 1 / 490 ≈ 2,041 ms.',
        'Beklenen HIGH süresi: 64 / 255 · 2,041 ≈ 0,512 ms (görev oranı ≈ %25,1).',
        'Zaman/bölme 0,5 ms seçilirse bir periyot ≈ 4 bölme, HIGH kısmı ≈ 1 bölme görünür.',
      ],
      result: 'D ≈ %25, HIGH ≈ 0,51 ms, periyot ≈ 2,04 ms',
    },
    test: [
      'GND telini devrenin GND’sine, D0’ı bilinen bir sinyale (ör. 1 Hz yanıp sönen LED pini) bağla.',
      'Kayıtta düzenli HIGH/LOW geçişleri ve doğru periyot görülmeli.',
      'D0’ı 5 V’a ve GND’ye sırayla bağlayarak kanalın HIGH ve LOW okuduğunu doğrula.',
      'Her kanalı sırayla aynı sinyale bağlayarak tüm kanalları test et.',
    ],
    trouble: [
      ['Tüm kanallar rastgele değişiyor', 'GND bağlı değil; gri teli devrenin GND’sine bağla.'],
      ['Kenarlar kayıtta yok ya da birleşmiş', 'Zaman/bölme çok büyük; daha küçük ölçek seç. Gerçek alette örnekleme hızını artır.'],
      ['3,3 V sinyal HIGH görünmüyor', 'Eşik ayarı 5 V CMOS için yapılmış; düşük eşik (≈ 1,2 – 1,6 V) seç.'],
      ['Protokol çözücü anlamsız baytlar veriyor', 'Baud hızı, bit sırası ya da saat kenarı (CPOL/CPHA) yanlış; ayarları kontrol et.'],
    ],
    equiv: [
      ['Osiloskop', 'Analog biçim ve gürültü görülür; kanal sayısı az.'],
      ['Mantık probu', 'Tek noktada anlık seviye; zaman kaydı yok.'],
      ['Saleae Logic 8', 'Ticari, korumalı girişli, ayarlanabilir eşikli 8 kanal analizör.'],
      ['Raspberry Pi Pico + sigrok', 'Ucuz kendin yap analizör.'],
    ],
    sim: 'Simülatördeki analizör her kanalda GND’ye 10 MΩ’luk bir yük oluşturur; kanalı > 2 V’ta HIGH, < 0,8 V’ta LOW sayar, arada bir önceki seviyeyi korur (histerezis). Simülasyon adımlarında örneklemenin yanı sıra kodla üretilen pin kenarlarını gerçek zamanlarıyla kaydeder; en çok 20 000 kenar tutulur. Boşta kanallar kaydedilmez. Protokol çözücü, ayarlanabilir eşik, giriş kapasitesi ve örnekleme hızı sınırı modellenmez.',
  },
};
