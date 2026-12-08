// Cihaz kataloğundaki ilk 16 cihazın ayrıntılı anlatımı (catalog.js'de cihaza eklenir).
// detail: paragraflar; specs: [özellik, tipik değer]; faults: [belirti, neden / ne yapılır]; tips: bilinçli kullanım önerileri.
export const DEVICE_DETAILS = {
  'led-ampul': {
    detail: [
      'Bir LED, elektriği doğrudan ışığa çeviren bir yarı iletkendir; ama şebekenin 230 V alternatif gerilimine doğrudan bağlanamaz. Tek bir beyaz LED yaklaşık 3 V’ta ve birkaç on miliamperle çalışır, akım biraz artarsa hızla ısınıp bozulur. Bu yüzden ampulün içindeki sürücü devrenin asıl işi gerilimi değil, akımı sınırlamak ve sabit tutmaktır.',
      'Ucuz ampullerde bu işi “kapasitif düşürücü” yapar. Kondansatör AC’de bir direnç gibi davranır; bu “sanal dirence” kapasitif reaktans denir ve Xc = 1/(2πfC) ile hesaplanır. 50 Hz’de 0,47 µF’lık bir kondansatörün reaktansı yaklaşık 6,8 kΩ’dur; 230 V’ta en fazla ~34 mA akıtır. Gerçek bir direnç bu akımda ~8 W ısı üretirdi, kondansatör ise enerjiyi bir yarım periyotta depolayıp diğerinde geri verdiği için neredeyse hiç ısınmaz.',
      'Köprü diyot akımı tek yöne çevirir; ama ortaya çıkan gerilim saniyede 100 kez sıfıra inip çıkar. Elektrolitik kondansatör bu çukurları doldurur, böylece LED’ler gözün fark etmediği ama kameranın yakalayabildiği titreşimden (flicker) kurtulur. Kaliteli ampullerde ise küçük bir anahtarlamalı sabit akım entegresi, şebeke gerilimi 200 V’a düşse de 250 V’a çıksa da LED akımını aynı tutar.',
      'LED’ler seri bağlanır: örneğin 24–80 adet küçük LED arka arkaya dizilerek toplamda ~70–240 V’luk bir zincir oluşturulur. Hepsinden aynı akım geçtiği için eşit parlarlar. Ancak bir tanesi kopuk devre olursa bütün dizi söner; arızalı LED ampullerin çoğunun aniden tamamen kararmasının nedeni budur.',
      'LED’in ömrünü belirleyen en önemli şey sıcaklıktır. Elektriğin yaklaşık %30–40’ı ışığa, gerisi ısıya dönüşür; bu ısı alüminyum kart ve gövde üzerinden havaya atılmazsa LED’in fosfor kaplaması sararır, ışık zayıflar. Kapalı, havasız armatürlerde LED ampullerin daha erken bozulması bu yüzdendir.',
    ],
    specs: [
      ['Giriş gerilimi', '220–240 V AC, 50 Hz'],
      ['Güç', '5–15 W (9 W ≈ 806 lümen)'],
      ['Işık verimi', '80–120 lümen/W (akkor ampulde ~12 lm/W)'],
      ['LED akımı', '20–100 mA (sürücüye göre)'],
      ['Renk sıcaklığı', '2700 K (sarı-sıcak) – 6500 K (beyaz-soğuk)'],
      ['Renk sadakati (CRI)', '80 ve üzeri'],
      ['Ömür', '15.000–25.000 saat (yaklaşık 10–15 yıl normal kullanım)'],
    ],
    faults: [
      ['Ampul titriyor ya da yanıp sönüyor', 'Filtre elektrolitik kondansatörü kurumuş olabilir ya da devrede ışık ayarlı (dimmer) anahtar vardır. Dimmer varsa “dimmable” yazan ampul kullan; ampulü açmaya çalışma, yenisiyle değiştir.'],
      ['Kapalıyken hafifçe parlıyor (hayalet ışık)', 'Anahtar faz yerine nötr hattı kesiyordur ya da ışıklı anahtardan küçük bir akım sızar; kondansatör bu akımla dolup LED’leri sönük yakar. Tesisatı bir elektrikçiye kontrol ettir.'],
      ['Aniden tamamen söndü', 'Seri dizideki bir LED kopmuş ya da sigorta direnci açmıştır. İçi şebeke gerilimlidir; ampul tamir edilmez, geri dönüşüm kutusuna atılıp değiştirilir.'],
      ['Işığı zamanla sararıp zayıfladı', 'Kapalı armatürde aşırı ısınma LED fosforunu yaşlandırmıştır. Havalandırmalı armatür ya da “kapalı armatüre uygun” ibareli ampul seç.'],
    ],
    tips: [
      'Ampul alırken watta değil lümene bak: 806 lm, eski 60 W akkor ampule denktir.',
      'Kapalı cam fanuslu armatürlerde ısıya dayanıklı modeller kullan; sıcaklık ömrün en büyük düşmanıdır.',
      'Odanın işine göre renk sıcaklığı seç: çalışma masasında 4000 K, yatak odasında 2700 K göz yormaz.',
      'Ampul değiştirirken anahtarı kapat ve ampulün soğumasını bekle.',
    ],
  },

  'sarj-aleti': {
    detail: [
      'Telefonun bataryası yaklaşık 3,7–4,2 V ile çalışır, USB standardı ise 5 V verir. Şebekede ise 230 V AC vardır. Adaptörün iki görevi vardır: gerilimi düşürmek ve, daha da önemlisi, kullanıcıyı şebekeden elektriksel olarak yalıtmak. Bu yalıtımı her iki tipte de trafo sağlar: birincil ve ikincil sargı arasında tel bağlantısı yoktur, enerji yalnızca manyetik alanla aktarılır.',
      'Eski tip adaptörde trafo şebekenin 50 Hz’iyle çalışır. Düşük frekansta yeterli manyetik akı taşımak için çekirdeğin kalın, sargıların çok turlu olması gerekir; bu yüzden bu adaptörler ağırdır. Ardından köprü diyot ve kondansatör doğru gerilim üretir, 7805 gibi doğrusal regülatör de fazla gerilimi ısı olarak harcayarak çıkışı 5 V’ta tutar. 9 V’tan 5 V’a düşürürken gücün neredeyse yarısı ısıya gider; verim %40–60 civarındadır.',
      'Anahtarlamalı güç kaynağı (SMPS) bu sorunu frekansı yükselterek çözer. Şebeke önce doğrultulup ~325 V DC yapılır, sonra bir MOSFET bu gerilimi saniyede 65.000 ile 100.000 kez açıp kapar. Trafonun bir turda taşıması gereken enerji frekansla ters orantılı olduğu için, 50 Hz yerine 65 kHz’de çalışan trafo yüzlerce kat daha küçük bir çekirdekle aynı gücü aktarabilir. Sonuç: başparmak boyunda bir trafo ve %85–92 verim.',
      'Çıkış gerilimini sabit tutmak için ikincil taraf sürekli ölçülür. Ölçüm sonucu, içinde bir LED ve bir fototransistör bulunan optokuplör aracılığıyla ışıkla birincil tarafa iletilir; böylece yalıtım bozulmadan geri bildirim yapılır. Denetleyici entegre çıkış düşerse MOSFET’i daha uzun açık tutar, yükselirse kısaltır (darbe genişlik modülasyonu, PWM).',
      'Hızlı şarj adaptörleri (USB Power Delivery, Quick Charge) telefonla kablo üzerinden “konuşur”: telefon izin verirse gerilimi 9 V, 12 V hatta 20 V’a çıkarır. Aynı akımda gerilimi artırmak gücü artırır (P = V·I); kablodaki kayıp ise akımın karesiyle büyüdüğü için yüksek gerilimle güç taşımak daha verimlidir.',
    ],
    specs: [
      ['Giriş', '100–240 V AC, 50/60 Hz'],
      ['Çıkış (standart USB)', '5 V DC, 1–3 A (5–15 W)'],
      ['Hızlı şarj (USB-PD)', '9 / 15 / 20 V, 18–65 W ve üzeri'],
      ['Anahtarlama frekansı (SMPS)', '50–150 kHz (GaN modellerde birkaç yüz kHz)'],
      ['Verim', 'SMPS %85–92; eski trafolu tip %40–60'],
      ['Boşta tüketim', '0,1 W’ın altında (modern adaptör)'],
      ['Yalıtım dayanımı', 'Birincil–ikincil arası ~3000 V AC'],
    ],
    faults: [
      ['Telefon çok yavaş şarj oluyor', 'Kablo yıpranmış ya da yalnız 5 V veren eski adaptör kullanılıyordur; telefon hızlı şarjı anlaşamıyordur. Önce başka bir kaliteli kabloyu dene.'],
      ['Adaptör aşırı ısınıyor ya da vızıldıyor', 'İçteki kondansatörler yaşlanmış ya da yük fazladır. Hemen prizden çek ve kullanma; şebeke tarafı tehlikelidir, açmaya çalışma, yenisiyle değiştir.'],
      ['Telefon şarj olup kesiliyor', 'USB soketi tozla dolmuş ya da kablonun ucu gevşemiştir. Soketi plastik/ahşap kürdanla nazikçe temizle, metal sokma.'],
      ['Adaptör hiç çalışmıyor', 'İçteki sigorta ya da birincil taraf arızalanmıştır. Tamir için yetkili servise götür ya da sertifikalı yeni adaptör al.'],
    ],
    tips: [
      'Yalnızca CE işaretli, tanınmış markalı adaptör kullan; çok ucuz taklitlerde yalıtım mesafesi yetersiz olabilir.',
      'Kabloyu bükerek değil fişinden tutarak çıkar; kırılan kablo kısa devre ve ısınma yapar.',
      'Telefonu yastık altında ya da battaniye üstünde şarj etme; ısı hem pili hem adaptörü yıpratır.',
      'İş bitince adaptörü prizden çek; az da olsa boşta enerji harcar ve ömrü kısalır.',
    ],
  },

  kumanda: {
    detail: [
      'Kumanda, aslında bir tuş takımı, minik bir bilgisayar ve görünmez bir “el feneri”nden oluşur. Tuşların altındaki karbon katkılı kauçuk, basıldığında kart üzerindeki iç içe geçmiş iki bakır ped arasında köprü kurar. Mikrodenetleyici tuşları satır ve sütun hâlinde tarar; hangi satır-sütun kesişiminin birleştiğini bularak az sayıda bacakla onlarca tuşu okuyabilir.',
      'Kızılötesi LED 940 nm dalga boyunda ışık yayar; insan gözü yaklaşık 380–750 nm arasını gördüğü için bu ışığı göremeyiz. Telefon kameralarının sensörü ise bu dalga boyuna biraz duyarlıdır, bu yüzden kamera ekranında LED’in mor-beyaz yanıp söndüğü görülür.',
      'Odada güneş, lamba ve ısıtıcılardan gelen bol miktarda kızılötesi ışık vardır. Kumandanın sinyali bunlarla karışmasın diye ışık 38 kHz’lik bir taşıyıcıyla “titreştirilir”: LED saniyede 38.000 kez yanıp söner. TV’deki alıcı modülün içindeki filtre yalnız bu frekansta yanıp sönen ışığa tepki verir; sabit ışığı ya da farklı frekanslıyı yok sayar. Bu, radyonun tek bir istasyonu seçmesine benzer.',
      'NEC protokolünde her basış 9 ms’lik bir başlangıç darbesi ve 4,5 ms’lik boşlukla başlar, ardından 32 bit gelir: 8 bit cihaz adresi, onun tersi, 8 bit komut ve onun tersi. Ters kopyalar hata denetimi içindir. “0” biti toplam 1,125 ms, “1” biti 2,25 ms sürer; aradaki fark boşluğun uzunluğundadır. Tuşu basılı tutarsan kumanda her ~110 ms’de kısa bir “tekrar” kodu yollar.',
      'LED’i süren transistör, darbe anında LED’e 100–500 mA gibi büyük bir akım verir; bu sayede sinyal 8–10 metreye ulaşır. Ama bu darbeler çok kısa olduğu ve işlemci geri kalan zamanda mikroamper düzeyinde akım çeken uyku modunda beklediği için iki AA pil 1–2 yıl dayanabilir.',
    ],
    specs: [
      ['Besleme', '2 × AA veya AAA pil, 3 V'],
      ['IR dalga boyu', '940 nm (bazen 850 nm)'],
      ['Taşıyıcı frekans', '38 kHz (bazı markalarda 36–40 kHz)'],
      ['LED darbe akımı', '100–500 mA (çok kısa sürelerle)'],
      ['Uyku akımı', '1–10 µA'],
      ['Menzil', '7–10 m, yaklaşık ±30° açıyla'],
      ['Pil ömrü', 'Tipik kullanımda 1–2 yıl'],
    ],
    faults: [
      ['Bazı tuşlar çalışmıyor', 'Tuşların altındaki karbon kaplama aşınmış ya da yapışkan kir birikmiştir. Pilleri çıkarıp kumandanın yüzeyini hafif nemli bezle sil; içine sıvı kaçırma.'],
      ['Kumanda hiç çalışmıyor', 'Önce pilleri değiştir. Telefon kamerasıyla LED’e bak: ışık görünüyorsa sorun TV tarafındadır, görünmüyorsa kumandadadır.'],
      ['Ancak çok yakından çalışıyor', 'Piller zayıflamıştır ya da TV’nin alıcı penceresinin önünde engel veya güçlü güneş/floresan ışığı vardır.'],
      ['Pil yuvası yeşil-beyaz tozla kaplı', 'Eski pil akmıştır. Eldivenle pilleri çıkar, yuvayı kuru bezle temizle; akıntıya çıplak elle dokunma.'],
    ],
    tips: [
      'Uzun süre kullanmayacaksan pilleri çıkar; akan pil kartı kalıcı bozabilir.',
      'Aynı anda iki pili birlikte, aynı marka ve tipte değiştir.',
      'Kumandanın tuşuna sürekli basılı kalacak biçimde üstüne eşya koyma; pil hızla biter.',
    ],
  },

  buzdolabi: {
    detail: [
      'Buzdolabı ısı “üretmez”, ısıyı içeriden dışarı taşır. Kompresör soğutucu gazı (çoğu yeni modelde R600a izobütan) sıkıştırır; gaz ısınır ve arkadaki ızgarada (kondenser) bu ısıyı odaya verip sıvılaşır. Sonra ince bir kılcal borudan geçip basıncı düşen sıvı, iç taraftaki evaporatörde buharlaşırken çevresinden ısı çeker; tıpkı ıslak elin rüzgârda üşümesi gibi. Bu yüzden buzdolabının arkası ılıktır.',
      'Termostatın gözü NTC termistördür. NTC’nin direnci sıcaklık arttıkça düşer ve bu ilişki doğrusal değil, üstel bir eğridir. Örneğin 25 °C’de 10 kΩ olan tipik bir NTC (B = 3950) 4 °C’de yaklaşık 27 kΩ, −18 °C’de ise yaklaşık 93 kΩ olur. NTC, 10 kΩ’luk sabit bir dirençle gerilim bölücü kurduğunda 3,3 V beslemede çıkış 25 °C’de 1,65 V, 4 °C’de ~2,4 V olur; yani sıcaklık bir gerilime dönüşür.',
      'Karşılaştırıcı (op-amp) bu gerilimi ayar düğmesinin verdiği eşikle karşılaştırır. Eğer tek bir eşik olsaydı sıcaklık eşiğin çevresinde titreştiğinde kompresör saniyeler içinde defalarca açılıp kapanırdı; bu hem motoru hem röleyi yıpratır. Histerezis bunun için iki eşik kullanır: örneğin kompresör 5 °C’de çalışır, 2 °C’ye inince durur. Aradaki 2–3 °C’lik “ölü bant” motora dinlenme süresi verir.',
      'Klasik kompresör ya tam güçte çalışır ya da hiç çalışmaz. Her kalkışta motor kısa süre normalin birkaç katı akım çeker ve sıcaklık dar bir aralıkta inip çıkar. İnverter kart ise şebekeyi önce DC’ye, sonra istenen frekansta AC’ye çevirerek motorun hızını ayarlar: soğutma ihtiyacı azaldığında motor durmak yerine yavaşça çalışmaya devam eder. Sık kalkış kayıpları ortadan kalkar, iç sıcaklık daha sabit kalır.',
      'Kapı her açıldığında içerideki soğuk ve ağır hava aşağıdan dışarı dökülür, yerine sıcak ve nemli oda havası girer. Bu nem evaporatörde buz olarak birikir; buz kalınlaştıkça ısı geçişini engelleyen bir yalıtkan gibi davranır. “No-frost” modellerde bir fan ve zamanlı çalışan bir rezistans bu buzu düzenli olarak eritir.',
    ],
    specs: [
      ['Besleme', '220–240 V AC, 50 Hz'],
      ['Kompresör gücü', '70–150 W (çalışırken)'],
      ['Yıllık tüketim', '150–350 kWh (sınıf ve hacme göre)'],
      ['Soğutucu bölme', '+3 ile +5 °C (önerilen 4 °C)'],
      ['Dondurucu', '−18 °C ve altı'],
      ['Termostat histerezisi', '2–3 °C'],
      ['NTC sensör', '10 kΩ @ 25 °C, B ≈ 3950'],
    ],
    faults: [
      ['Kompresör çok sık açılıp kapanıyor', 'Arkadaki kondenser tozlanmış ya da buzdolabı duvara çok yakındır; ısı atılamıyordur. Fişi çekip arka ızgarayı yumuşak fırçayla temizle, arkada en az 5–10 cm boşluk bırak.'],
      ['İçi yeterince soğumuyor, motor hep çalışıyor', 'Kapı contası kaçırıyor ya da gaz kaçağı vardır. Contayı kâğıt testiyle kontrol et (kâğıdı kapıya sıkıştırıp çek; kolay çıkıyorsa conta kaçırır). Gaz kaçağı için yetkili servis çağır.'],
      ['Arka duvarda kalın buz birikiyor', 'Kapı sık ya da uzun açık kalıyor, sıcak yemek konuyordur ya da no-frost rezistansı arızalanmıştır. Sorun sürerse yetkili servise başvur.'],
      ['Buzdolabı hiç çalışmıyor, ışık yanıyor', 'Termostat, röle ya da kompresör kalkış devresi arızalı olabilir. Kart ve kompresör şebeke gerilimiyle çalışır; kendin açma, yetkili servise götür.'],
    ],
    tips: [
      'Sıcak yemeği oda sıcaklığına inmeden buzdolabına koyma; kompresör boş yere uzun çalışır.',
      'Termostatı gereğinden soğuğa ayarlama: soğutucu bölmede 4 °C yeterlidir, her 1 °C daha soğuk ayar tüketimi birkaç yüzde artırır.',
      'Kapıyı ne alacağını düşünerek aç, uzun süre açık tutma.',
      'Buzdolabını fırın, kalorifer ya da doğrudan güneş alan yerin yanına koyma.',
    ],
  },

  mikrodalga: {
    detail: [
      'Mikrodalga, cep telefonu ve Wi-Fi sinyalleriyle aynı aileden bir elektromanyetik dalgadır. 2,45 GHz frekansındaki dalganın boyu λ = c/f = 3·10⁸ / 2,45·10⁹ ≈ 12,2 cm’dir. Bu dalga iyonlaştırıcı değildir: atomları parçalamaz, yemeği “radyoaktif” yapmaz; yalnızca moleküllerin hareketini artırarak ısıtır.',
      'Su molekülü bir ucu hafif artı, diğer ucu hafif eksi yüklü bir “dipoldür”. Mikrodalganın elektrik alanı saniyede milyarlarca kez yön değiştirir ve su moleküllerini her seferinde kendine göre hizalamaya, yani döndürmeye çalışır. Moleküller bu dönüş sırasında birbirine sürtünür ve çarpışır; bu düzensiz hareket ısıdır. Bu yüzden sulu yiyecekler hızlı ısınır, kuru tabak ise az ısınır.',
      'Magnetron, bir vakum tüpüdür. Ortadaki ısıtılmış katottan çıkan elektronlar yaklaşık 4000 V ile dıştaki anoda doğru çekilir; ama güçlü mıknatıslar onları düz gitmek yerine döndürür. Dönen elektron bulutu, anodun içindeki rezonans boşluklarının önünden geçerken tıpkı şişenin ağzına üflemenin ses çıkarması gibi 2,45 GHz’de titreşim üretir. Bu enerji anten ve dalga kılavuzuyla pişirme bölmesine aktarılır.',
      'Gereken yüksek gerilim için trafo şebekeyi ~2000 V AC’ye yükseltir; yüksek gerilim kondansatörü ve diyotu bir yarım dalgada kondansatörü doldurup diğer yarım dalgada trafo gerilimine ekleyerek tepe değeri yaklaşık iki katına çıkarır (yarım dalga gerilim katlayıcı). Fırının şebekeden çektiği ~1200–1500 W’ın yaklaşık 700–1000 W’ı mikrodalgaya dönüşür, gerisi magnetronun ısısı olarak fan ile atılır.',
      'Fırın içindeki dalgalar metal duvarlardan yansıyıp üst üste biner ve “duran dalga” oluşturur: bazı noktalarda enerji yoğun, bazılarında zayıftır. Döner tabla yemeği bu sıcak ve soğuk noktalar arasında gezdirerek eşit ısıtır. Kapıdaki metal ızgaranın birkaç milimetrelik delikleri 12 cm’lik dalga için “kapalı duvar” gibidir, ama dalga boyu yarım mikron civarında olan görünür ışık rahatça geçer.',
      'Düşük güç kademesi magnetronu zayıflatmaz; magnetron ya tam güçte çalışır ya da hiç çalışmaz. Örneğin %50 güçte kontrol kartı magnetronu birkaç saniye açar, birkaç saniye kapatır. Bu sırada ısı yemeğin içine yavaş yavaş yayılır.',
    ],
    specs: [
      ['Besleme', '230 V AC, 50 Hz'],
      ['Şebekeden çekilen güç', '1200–1500 W'],
      ['Mikrodalga çıkış gücü', '700–1000 W'],
      ['Frekans / dalga boyu', '2,45 GHz / ≈12,2 cm'],
      ['Magnetron anot gerilimi', 'Yaklaşık 4000 V (katlanmış)'],
      ['Verim (elektrik → mikrodalga)', '%55–70'],
      ['Sızıntı sınırı', '5 cm uzakta 5 mW/cm²’nin altında (sağlam kapıda çok daha düşük)'],
    ],
    faults: [
      ['Çalışıyor ama ısıtmıyor', 'Magnetron, yüksek gerilim diyotu ya da kondansatörü arızalıdır. İçeride fişten çekilse bile ölümcül yük kalabilir; asla kendin açma, yetkili servise götür.'],
      ['İçeride kıvılcım çakıyor', 'Metal kap, alüminyum folyo ya da yaldızlı tabak konmuştur veya dalga kılavuzunun önündeki mika plaka kirlenip yanmıştır. Hemen durdur; mika plaka değişimi için servise başvur.'],
      ['Kapı açıkken lamba yanmıyor ya da cihaz hiç çalışmıyor', 'Kapı emniyet anahtarlarından biri ya da sigorta atmıştır. Bu bir güvenlik sistemidir; anahtarlara müdahale etme, servise götür.'],
      ['Tabla dönmüyor', 'Tabla tekerleği yerinden çıkmış ya da tabla motoru arızalanmıştır. Tekerlek halkasını yerine oturt; düzelmezse servise götür.'],
    ],
    tips: [
      'Yalnızca “mikrodalgaya uygun” cam, porselen ve plastik kullan; metal ve yaldızlı kap koyma.',
      'Suyu uzun süre ısıtırken içine tahta kaşık koy; kabarcık oluşmadan aşırı ısınan su (kaynama gecikmesi) birden fışkırabilir.',
      'Kabuklu yumurta ve kapalı kapları ısıtma; içerideki buhar onları patlatır.',
      'İçini düzenli sil: yağ ve yemek artıkları yanıp mika plakaya zarar verir.',
      'Kapısı eğilmiş ya da contası bozuk fırını kullanma.',
    ],
  },

  'sac-kurutma': {
    detail: [
      'Saç kurutma makinesinin kalbi, krom-nikel (nikrom) alaşımından yapılmış bir rezistans telidir. Bu alaşım bakıra göre yaklaşık 60 kat daha dirençlidir ve yüksek sıcaklıkta oksitlenip yanmaz. İçinden akım geçtiğinde elektronlar atomlara çarparak enerjilerini ısıya çevirir; bu ısı gücü P = I²·R ya da P = V²/R ile bulunur.',
      '2000 W’lık bir kurutma makinesi 230 V’ta yaklaşık I = P/V = 8,7 A akım çeker; bu da telin direncinin R = V²/P ≈ 26 Ω olması demektir. Bu, evdeki çoğu cihazdan çok daha büyük bir akımdır. Bu yüzden kablonun ve prizin sağlam olması, uzatma kablolarıyla çok sayıda yüksek güçlü cihazın birlikte çalıştırılmaması gerekir.',
      'Fan motoru çoğunlukla 12–24 V’luk küçük bir DC motordur. Ayrı bir trafo yerine, rezistans telinin bir bölümü gerilim düşürücü olarak kullanılır ve küçük bir köprü diyot bu gerilimi doğru akıma çevirir. Böylece fan ve ısıtıcı birbirine bağlıdır: ısıtıcı çalışırken fanın da dönmesi garanti altına alınır.',
      '“Düşük” kademesindeki tek diyot, AC’nin yalnızca bir yarım dalgasını geçirir. Akım zamanın yarısında aktığı için ortalama güç tam olarak yarıya iner: 2000 W’lık makine 1000 W’a düşer. Bu, ek ısı üretmeden gücü azaltmanın çok ucuz ve verimli bir yoludur.',
      'Hava akışı kesilirse (örneğin emiş ızgarası saçla tıkanırsa) telin ürettiği ısı taşınamaz ve sıcaklık hızla yükselir. Bimetal anahtar, farklı oranda genleşen iki metal şeritten oluşur; ısınınca bükülüp kontağı açar, soğuyunca kendiliğinden kapatır. Termik sigorta ise son güvenlik katmanıdır: belirli bir sıcaklıkta kalıcı olarak erir ve cihazı tamamen devre dışı bırakır.',
    ],
    specs: [
      ['Besleme', '220–240 V AC, 50 Hz'],
      ['Güç', '1200–2400 W'],
      ['Çekilen akım (2000 W)', 'Yaklaşık 8,7 A'],
      ['Rezistans direnci (2000 W)', 'Yaklaşık 26 Ω (sıcakken)'],
      ['Çıkış havası sıcaklığı', '50–100 °C (kademeye göre)'],
      ['Bimetal açma sıcaklığı', 'Tipik 100–130 °C'],
      ['Fan motoru', '12–24 V DC, 15.000–20.000 dev/dk'],
    ],
    faults: [
      ['Kısa süre çalışıp kendiliğinden kapanıyor', 'Emiş ızgarası saç ve tozla tıkanmış, bimetal aşırı ısınmayı algılıyordur. Fişten çekip arka filtreyi temizle.'],
      ['Fan dönüyor ama sıcak hava gelmiyor', 'Rezistans teli kopmuş ya da termik sigorta atmıştır. Cihaz şebeke gerilimiyle çalışır; kendin açma, yetkili servise götür.'],
      ['Yanık kokusu ya da kıvılcım', 'İçeriye kaçmış saç rezistansa değip yanıyordur ya da kablo içten kırılmıştır. Hemen fişten çek ve kullanma; servise götür.'],
      ['Kablonun sapa girdiği yer ısınıyor', 'Kablo sürekli bükülmekten içten kopmaya başlamıştır. Bu ciddi yangın riskidir; cihazı kullanmayı bırak.'],
    ],
    tips: [
      'Kabloyu cihazın etrafına sıkıca sarma; kablo girişinde iç teller zamanla kırılır.',
      'Arka filtreyi ayda bir temizle: hava akışı iyi olursa hem saç daha hızlı kurur hem cihaz daha az ısınır.',
      'Saçı önce havluyla iyice kurula; makineyi daha kısa çalıştırmak enerji tasarrufu sağlar.',
      'Banyoda kullanıyorsan prizin kaçak akım rölesine (30 mA) bağlı olduğundan emin ol; cihazı lavabo ve küvetten uzak tut.',
    ],
  },

  'camasir-makinesi': {
    detail: [
      'Çamaşır makinesi aslında programlanmış bir robottur. Kontrol kartındaki mikrodenetleyici seçilen programı bir adım listesi gibi yürütür: kapıyı kilitle, su al, ısıt, yıka, boşalt, durula, sık. Her adımda sensörlerden gelen bilgiyle bir sonraki adıma ne zaman geçeceğine karar verir; örneğin su istenen seviyeye gelmeden ısıtıcıyı açmaz, çünkü havada çalışan rezistans birkaç saniyede yanar.',
      'Su seviyesi doğrudan ölçülmez. Kazanın altından çıkan ince bir hortumun içinde hava hapsolur; su yükseldikçe bu havayı sıkıştırır ve basınç sensörü (presostat) bu basınç artışını ölçer. Su sıcaklığı ise kazana yerleştirilmiş NTC ile izlenir. 12 litre suyu 15 °C’den 40 °C’ye ısıtmak için Q = m·c·ΔT ≈ 1,26 MJ, yani yaklaşık 0,35 kWh enerji gerekir; 2000 W’lık bir rezistansla bu yaklaşık 10–11 dakika sürer.',
      'Bir yıkama programında enerjinin büyük bölümü suyu ısıtmaya gider, motor ise daha az harcar. Bu yüzden 60 °C yerine 30 °C’de yıkamak tüketimi yarıdan fazla azaltabilir. Modern deterjanlar düşük sıcaklıkta da etkili olacak biçimde enzim içerir.',
      'Tambur motoru, kayışlı klasik modellerde fırçalı bir “üniversal” motordur ve triyakla hızı ayarlanır; yön değişimi rölelerle yapılır. İnverter modellerde ise kalıcı mıknatıslı fırçasız motor doğrudan tambura bağlıdır ve sürücü kart bobinleri sırayla besleyerek hem hızı hem yönü hassasça kontrol eder. Hall sensörü ya da takojeneratör tamburun gerçek hızını bildirir; kart, hız istenen değerden düşükse motora daha fazla güç verir (geri beslemeli kontrol).',
      'Sıkmada tambur dakikada 1000–1400 devir döner. Bu hızda merkezkaç kuvveti suyu kumaştan dışarı fırlatır. Ama çamaşırlar bir tarafa toplanırsa tambur dengesiz döner ve makine sallanır; bu yüzden kart sıkmadan önce tamburu yavaşça döndürüp motor akımındaki dalgalanmadan dengesizliği tahmin eder, gerekirse çamaşırları yeniden dağıtmayı dener.',
    ],
    specs: [
      ['Besleme', '230 V AC, 50 Hz, 10–16 A sigorta'],
      ['Isıtıcı gücü', '1800–2300 W'],
      ['Motor gücü', 'Yıkamada 150–300 W, sıkmada 400–600 W'],
      ['Sıkma hızı', '800–1400 dev/dk'],
      ['Su tüketimi', '40–60 L / program'],
      ['Enerji tüketimi', '0,4–1,2 kWh / program (sıcaklığa göre)'],
      ['Su giriş basıncı', '0,5–10 bar (1 bar = 10 m su sütunu)'],
    ],
    faults: [
      ['Su boşaltmıyor', 'Tahliye pompasının önündeki filtre bozuk para, toka gibi şeylerle tıkanmıştır. Makineyi kapatıp fişini çek, kılavuzdaki gibi alt kapaktaki filtreyi temizle (bir miktar su akacağına hazırlıklı ol).'],
      ['Sıkmada çok sallanıp yürüyor', 'Makinenin ayakları düz değil ya da nakliye cıvataları sökülmemiştir; bazen de çamaşırlar bir yerde toplanmıştır. Ayakları ayarla, yükü dengele.'],
      ['Su ısınmıyor, çamaşır soğuk çıkıyor', 'Rezistans kireçlenip yanmış ya da NTC arızalanmıştır. Su ve şebeke bir arada olduğu için kendin açma, yetkili servise götür.'],
      ['Kapı açılmıyor', 'Program bittikten sonra PTC’li kapı kilidi soğuyana kadar 1–2 dakika kilitli kalır; bu normaldir. Uzun süre açılmıyorsa içeride su kalmıştır ya da kilit arızalıdır, servise başvur.'],
    ],
    tips: [
      'Hafif kirli çamaşırları 30 °C’de yıka; enerjinin çoğu suyu ısıtmaya gider.',
      'Makineyi tam ama sıkıştırmadan doldur; yarım yük de neredeyse aynı enerji ve suyu harcar.',
      'Ayda bir pompa filtresini ve deterjan çekmecesini temizle; kapıyı yıkamadan sonra aralık bırakıp küf oluşumunu önle.',
      'Makineyi mutlaka topraklı prize tak, uzatma kablosu kullanma.',
    ],
  },

  'akilli-telefon': {
    detail: [
      'Akıllı telefon, bir masaüstü bilgisayarın neredeyse bütün parçalarını avuç içine sığdırır. Ana işlemci “yonga üstünde sistem” (SoC, System on Chip) olarak adlandırılır: aynı küçük silikon parçasında birden fazla işlemci çekirdeği, grafik işlemcisi (GPU), yapay zekâ hızlandırıcısı, görüntü işlemcisi ve çoğu zaman modem bulunur. Bu çiplerde milyarlarca transistör vardır ve transistörler o kadar küçüktür ki birkaç nanometre ile ölçülür.',
      'Li-ion pil 3,0–4,4 V arasında çalışır ama telefonun içindeki her bölüm farklı bir gerilim ister: işlemci çekirdekleri 1 V’un altında, bellek ~1,1 V’ta, ekran ve sensörler başka gerilimlerde çalışır. Güç yönetim entegresi (PMIC) içindeki onlarca küçük anahtarlamalı dönüştürücüyle bu gerilimlerin her birini üretir ve kullanılmayan bölümlerin gücünü tamamen keser. Telefonun bir günden fazla dayanmasının sırrı, çoğu parçanın çoğu zaman uykuda olmasıdır.',
      'İvmeölçer ve jiroskop MEMS (mikro elektromekanik sistem) teknolojisiyle yapılır. Silikonun içinde yaylarla asılı, saçtan ince bir kütle vardır; telefon eğildiğinde ya da hızlandığında bu kütle bir miktar kayar. Kütle ile sabit plakalar arasındaki mesafe değiştiği için aradaki kapasite değişir ve devre bunu ölçer. Jiroskop ise titreşen bir kütleye dönme sırasında etkiyen Coriolis kuvvetini algılar.',
      'Dokunmatik ekranın camının altında saydam iletkenlerden (ITO) oluşan ince bir ızgara vardır. Parmağın vücuttaki suyla iletken olması, dokunduğu noktada ızgaranın kapasitesini değiştirir. Denetleyici ızgarayı saniyede yüzlerce kez tarayarak bu değişimin hangi satır ve sütunda olduğunu bulur. Eldivenle ya da kalemle dokunmanın çalışmamasının nedeni, bunların iletken olmamasıdır.',
      'GPS alıcısı en az dört uydudan gelen sinyallerin yola çıkış zamanlarını karşılaştırır. Işık hızında giden sinyallerin varış farkından her uydunun uzaklığı, bu uzaklıklardan da konum hesaplanır. Uydulardaki saatler o kadar hassastır ki görelilik kuramının öngördüğü küçük zaman farkları bile düzeltilmezse konum günde kilometrelerce kayardı.',
    ],
    specs: [
      ['Pil', 'Li-ion / Li-polimer, 3,85 V nominal, 3500–5500 mAh (≈13–21 Wh)'],
      ['Şarj gerilimi / gücü', '5–9 V (USB-PD ile daha yüksek), 15–65 W'],
      ['İşlemci gerilimi', 'Yaklaşık 0,6–1,1 V, saat hızı 2–3,5 GHz'],
      ['Ekran', '6–7 inç, 60–120 Hz yenileme'],
      ['Kablosuz', 'Wi-Fi 2,4 / 5 GHz, Bluetooth 2,4 GHz, 4G/5G, GPS 1575 MHz'],
      ['Pil ömrü', '500–1000 tam şarj döngüsünde kapasite ~%80’e iner'],
      ['Çalışma sıcaklığı', '0–35 °C önerilir'],
    ],
    faults: [
      ['Pil çok çabuk bitiyor', 'Pil yaşlanmış (kapasite %80’in altına düşmüş) ya da arka planda çalışan bir uygulama enerji harcıyordur. Ayarlardan pil sağlığını kontrol et; düşükse yetkili serviste pil değiştir.'],
      ['Arka kapak kabardı, ekran yerinden kalkıyor', 'Li-ion pil şişmiştir; içinde gaz birikmiştir ve yangın riski vardır. Telefonu şarj etme, delme, bastırma; hemen yetkili servise götür.'],
      ['Şarj olmuyor ya da kablo oynayınca kesiliyor', 'Şarj soketine tüy ve toz dolmuştur. Telefonu kapatıp soketi plastik kürdanla nazikçe temizle; düzelmezse servise götür.'],
      ['Telefon çok ısınıp yavaşlıyor', 'İşlemci yoğun yükte ısınınca kendini korumak için hızını düşürür (thermal throttling). Kılıfı çıkar, şarjdayken ağır oyun oynama, güneşte bırakma.'],
    ],
    tips: [
      'Pili sürekli %100’de ya da %0’da tutma; %20–80 arası pil ömrünü uzatır. Birçok telefonun “optimize şarj” ayarını aç.',
      'Telefonu sıcak arabada ya da güneş altında bırakma; yüksek sıcaklık pili kalıcı yaşlandırır.',
      'Yalnızca sertifikalı şarj aleti ve kablo kullan.',
      'Ekran parlaklığını otomatik yap ve karanlık temayı kullan; OLED ekranlarda siyah pikseller neredeyse hiç enerji harcamaz.',
    ],
  },

  kulaklik: {
    detail: [
      'Telefondaki müzik dosyası aslında bir sayı dizisidir: ses dalgası saniyede 44.100 ya da 48.000 kez ölçülmüş ve her ölçüm bir sayı olarak kaydedilmiştir. Bu ham veri Bluetooth için fazla büyüktür, bu yüzden telefon onu SBC, AAC ya da aptX gibi bir codec ile sıkıştırır. Sıkıştırma, insan kulağının duyamayacağı ya da başka bir ses tarafından örtülen ayrıntıları atarak veriyi 5–10 kat küçültür.',
      'Kulaklıktaki Bluetooth radyosu bu veriyi 2,4 GHz bandında alır. Aynı bantta Wi-Fi ve mikrodalga fırınlar da olduğu için Bluetooth saniyede 1600 kez kanal değiştirir (frekans atlama); bir kanalda parazit varsa bir sonrakinde veri yine ulaşır. Ses işlemcisi sıkıştırılmış veriyi açar, DAC (dijitalden analoğa çevirici) bu sayıları sürekli değişen bir gerilime dönüştürür.',
      'Hoparlör (sürücü) bir kalıcı mıknatıs, ona yapışık hafif bir zar ve zarın arkasındaki ince bir bobinden oluşur. Bobinden akan akım bir manyetik alan oluşturur; bu alan mıknatısın alanıyla itişip çekişerek bobini ve zarı ileri geri hareket ettirir. Zar havayı iterek basınç dalgaları, yani sesi üretir. Kulak içi kulaklıkların sürücü çapı yalnızca 6–12 mm’dir.',
      'Aktif gürültü engellemede (ANC) dış mikrofon ortam sesini dinler, işlemci bu sesin tam tersini (180° ters fazını) hesaplayıp hoparlöre ekler. İki dalga kulakta üst üste binince tepe ile çukur karşılaşır ve birbirini sönümler. Bu yöntem uçak ve otobüs uğultusu gibi düşük frekanslı, düzenli seslerde çok iyi çalışır; konuşma gibi hızlı değişen seslerde daha az etkilidir. İçeriye bakan ikinci bir mikrofon kalan gürültüyü ölçüp düzeltme yapar.',
      'Her kulaklıkta yalnızca 40–70 mAh’lik küçük bir Li-ion pil bulunur. Şarj kutusunun içinde ise 300–600 mAh’lik daha büyük bir pil vardır; kulaklıklar kutuya her konduğunda bu pilden yeniden dolar. Kutunun kapağındaki mıknatısı algılayan Hall sensörü sayesinde kapak açılınca kulaklıklar uyanıp telefona bağlanır, kapanınca kapanır.',
    ],
    specs: [
      ['Bluetooth', 'Sürüm 5.x, 2,4 GHz, menzil ~10 m'],
      ['Ses codec’i', 'SBC, AAC, aptX, LDAC (cihaza göre)'],
      ['Kulaklık pili', '40–70 mAh, 3,7 V Li-ion'],
      ['Şarj kutusu pili', '300–600 mAh'],
      ['Dinleme süresi', '5–8 saat (ANC açıkken daha az); kutuyla 20–30 saat'],
      ['Sürücü çapı', '6–12 mm'],
      ['Frekans aralığı', '20 Hz – 20 kHz'],
    ],
    faults: [
      ['Bir kulaklık şarj olmuyor', 'Kulaklık ile kutu arasındaki metal şarj temas noktaları kulak kiriyle kirlenmiştir. Kuru pamuklu çubukla nazikçe sil; sıvı kullanma.'],
      ['Ses kesik kesik geliyor', 'Telefon cepte vücudun arkasında kalmış (insan vücudu 2,4 GHz’i soğurur) ya da ortamda çok fazla Wi-Fi ve Bluetooth cihazı vardır. Telefonu yakına al, eşleşmeyi silip yeniden eşleştir.'],
      ['Ses kısık ya da boğuk', 'Hoparlör ızgarası kulak kiriyle tıkanmıştır. Yumuşak, kuru fırçayla temizle; sivri cisim sokma.'],
      ['Dinleme süresi çok kısaldı', 'Küçük Li-ion pil yüzlerce döngü sonunda yaşlanmıştır. Pil genellikle değiştirilemez; garanti kapsamında servise başvur, pili kurcalama.'],
    ],
    tips: [
      '%60 kuralına uy: sesin en fazla %60’ı, bir seferde en fazla 60 dakika. Gürültü engelleme açıkken sesi daha düşük tutabilirsin.',
      'Kulak içi uçları ve ızgarayı düzenli temizle; hem hijyen hem ses kalitesi için önemlidir.',
      'Trafikte ya da yolda yürürken gürültü engellemeyi kapat veya “ortam sesi” moduna al.',
      'Kulaklıkları uzun süre kullanmayacaksan kutuyu yarı dolu (%40–60) bırak; tamamen boş kalan Li-ion pil zarar görebilir.',
    ],
  },

  'dijital-termometre': {
    detail: [
      'Çoğu dijital ateş ölçerin ucunda küçük bir NTC termistör bulunur. Termistörün direnci sıcaklıkla belirgin biçimde değişir; ölçüm devresi bu direnci bilinen bir dirençle gerilim bölücüye bağlayarak sıcaklığa bağlı bir gerilim elde eder. Vücut sıcaklığının ilgilendiği dar aralıkta (32–43 °C) bu değişim neredeyse doğrusal kabul edilebilir, ama doğru sonuç için yazılım yine de bir tablo veya formül kullanır.',
      'Mikrodenetleyicinin ADC’si (analogdan dijitale çevirici) bu gerilimi sayıya çevirir. 0,1 °C’lik farkı ayırt edebilmek için ADC’nin çok küçük gerilim değişimlerini ölçebilmesi gerekir; bu yüzden ölçüm referansı pil geriliminden bağımsız, sabit bir iç gerilimden alınır. Aksi hâlde pil zayıfladıkça cihaz yanlış ölçerdi.',
      'Termometre ölçüme başladığında uç oda sıcaklığındadır ve vücuttan ısı alarak yavaşça ısınır. Sensörün sıcaklığı üstel bir eğriyle vücut sıcaklığına yaklaşır: ilk saniyelerde hızlı, sonra giderek yavaş. Cihaz birkaç saniyede bir okuma yapar; iki okuma arasındaki fark belirli bir değerin (ör. 0,1 °C) altına düşünce dengeye gelindiğine karar verip bip sesi çıkarır. Bazı “hızlı” modeller ise eğrinin başından son değeri tahmin eder.',
      'Temassız kızılötesi termometreler farklı çalışır. Her cisim sıcaklığına bağlı olarak kızılötesi ışınım yayar; 37 °C’lik vücut en çok yaklaşık 9–10 µm dalga boyunda yayar. Cihazdaki termopil sensörü bu ışınımı toplar ve küçük bir gerilim üretir. Alın yüzeyi vücut içinden daha serin olduğu için cihaz bir düzeltme ekler; terli ya da rüzgâr almış alın sonucu yanıltabilir.',
    ],
    specs: [
      ['Ölçüm aralığı', '32,0–42,9 °C'],
      ['Doğruluk', '±0,1 °C (35,5–42,0 °C arası)'],
      ['Çözünürlük', '0,1 °C'],
      ['Ölçüm süresi', '10–60 s (temassız modelde ~1 s)'],
      ['Besleme', '1,5 V düğme pil (LR41 / LR44)'],
      ['Pil ömrü', 'Yaklaşık 1000–3000 ölçüm'],
      ['Otomatik kapanma', '~10 dakika sonra'],
    ],
    faults: [
      ['Ekranda “Lo” ya da hep düşük değer', 'Uç tam temas etmemiş ya da ağız açık nefes alınmıştır. Ucu dilin altına ya da koltuk altına iyice yerleştir, bip sesini bekle.'],
      ['Ekran soluk, rakamlar silik', 'Düğme pil bitmek üzeredir. Aynı tipte yeni pille değiştir; eski pili küçük çocukların ulaşamayacağı yere at, çünkü yutulursa çok tehlikelidir.'],
      ['Temassız modelde ölçümler birbirini tutmuyor', 'Ölçüm mesafesi farklıdır ya da alın terli, saçlı veya dışarıdan yeni gelinmiştir. Kişiyi birkaç dakika oda sıcaklığında beklet, kılavuzdaki mesafeden ölç.'],
    ],
    tips: [
      'Sıcak ya da soğuk bir şey yiyip içtikten sonra ağızdan ölçüm için 15 dakika bekle.',
      'Ucu her kullanımdan sonra alkollü pamukla sil; cihazı suya batırma (su geçirmez değilse).',
      'Ateş şüphesi varsa ölçümü aynı yöntemle birkaç dakika arayla tekrarla; tek ölçüme güvenme.',
    ],
  },

  'duman-dedektoru': {
    detail: [
      'Optik duman dedektörünün içinde ışığın dışarıdan giremeyeceği, labirent biçimli siyah bir odacık bulunur. Odacığın bir ucunda kızılötesi LED, ona doğrudan bakmayan bir açıda da bir fotodiyot (ya da fototransistör) vardır. Hava temizken LED’in ışığı karşı duvara gider, fotodiyota ulaşmaz. Duman parçacıkları odacığa girince ışığı her yöne saçar; saçılan ışığın bir kısmı fotodiyota çarpar ve küçük bir akım oluşur. Bu, güneş ışığının tozlu odada görünür hâle gelmesiyle aynı olaydır.',
      'Pilin uzun dayanması için LED sürekli yanmaz: devre yaklaşık her 8–10 saniyede bir LED’i çok kısa bir darbeyle yakıp ölçüm yapar. Karşılaştırıcı fotodiyot sinyalini eşikle karşılaştırır; tek bir ölçüm yerine arka arkaya birkaç ölçüm eşiği aşarsa alarm verilir. Bu sayede bir böcek ya da toz zerresi yüzünden boş yere ötme azalır.',
      'Gaz dedektörlerindeki MQ serisi sensörün kalbi, ısıtılmış kalay dioksit (SnO₂) tabakasıdır. Temiz havada bu tabakanın yüzeyine oksijen tutunur ve elektronları yakalar; direnç yüksektir. Metan, propan ya da karbon monoksit gibi indirgen bir gaz gelince oksijenle tepkimeye girer, serbest kalan elektronlar akımı kolaylaştırır ve direnç düşer. Tepkimenin hızlı olması için sensör içindeki bir ısıtıcıyla 200–400 °C’de tutulur; bu yüzden MQ sensörlü dedektörler genellikle prizden beslenir.',
      'Buzzer genellikle piezoelektrik bir diske sahiptir: gerilim uygulandığında disk bükülür. Disk yaklaşık 3 kHz’de titreştirilir; bu frekans insan kulağının en hassas olduğu bölgeye denk geldiği için 3 metreden 85 dB gibi yüksek bir ses düşük güçle elde edilir. Pil zayıflayınca dedektör dakikada bir kısa “cıvıltı” yaparak haber verir.',
    ],
    specs: [
      ['Besleme', '9 V pil ya da 3 V lityum pil (10 yıllık modeller); gaz tipinde 230 V adaptör'],
      ['Bekleme akımı', '5–20 µA (pilli optik tip)'],
      ['Alarm sesi', '3 m’de ≥85 dB, ~3 kHz'],
      ['IR LED dalga boyu', '850–940 nm'],
      ['MQ sensör ısıtıcısı', '5 V, ~150 mA (yaklaşık 0,75 W)'],
      ['Ölçüm aralığı', 'Her 8–10 saniyede bir'],
      ['Ömür', 'Dedektör 10 yılda bir değiştirilmeli'],
    ],
    faults: [
      ['Dakikada bir kısa ötüyor', 'Pil zayıflamıştır. Pili hemen değiştir ve test düğmesiyle dene.'],
      ['Mutfakta ya da duştan sonra boş yere ötüyor', 'Yemek buharı ve su buharı da ışığı saçar. Dedektörü ocaktan ve banyo kapısından en az 3 m uzağa taşı; asla pilini çıkarıp susturma.'],
      ['Test düğmesine basınca ses çıkmıyor', 'Pil bitmiş, buzzer ya da devre arızalanmıştır. Pili değiştir; yine çalışmazsa dedektörü yenile.'],
      ['Toz yüzünden sık yanlış alarm', 'Odacığa toz ve örümcek ağı girmiştir. Dış ızgarayı elektrik süpürgesinin fırça ucuyla nazikçe temizle; dedektörü açma.'],
    ],
    tips: [
      'Ayda bir test düğmesine bas, pili yılda bir değiştir; dedektörü 10 yılda bir tamamen yenile.',
      'Duman yükselir: dedektörü tavana, duvar köşesinden en az 50 cm uzağa monte et.',
      'Doğalgazlı evlerde ayrıca karbon monoksit dedektörü kullan; CO kokusuz ve renksizdir.',
      'Gaz kokusu alırsan pencereleri aç, elektrik düğmelerine dokunma, binayı terk edip 187 doğalgaz acil hattını ara.',
    ],
  },

  'hareket-lambasi': {
    detail: [
      'Her sıcak cisim kızılötesi ışınım yayar; ne kadar sıcaksa o kadar fazla. Yaklaşık 37 °C’deki insan vücudu en çok 9–10 µm dalga boyunda ışınım yayar (Wien yasasına göre λ ≈ 2898/T µm, T = 310 K için ≈ 9,3 µm). PIR sensörünün penceresi yalnız 8–14 µm arasını geçiren bir filtredir; böylece görünür ışık ve lamba ışığı sensörü etkilemez, sadece vücut ısısı gibi ışınımlar içeri girer.',
      'Sensörün içindeki piroelektrik kristal ilginç bir özelliğe sahiptir: sıcaklığı değiştiği anda yüzeyinde elektrik yükü oluşur, ama sıcaklık sabit kalırsa bu yük kısa sürede boşalır. Yani kristal sıcaklığı değil, sıcaklığın değişimini algılar. Sensörde bu kristalden iki tane vardır ve ters bağlanmıştır. Odanın tamamı ısınırsa (örneğin güneş girerse) ikisi aynı anda etkilenir ve sinyalleri birbirini götürür; ama bir insan önünden geçerken önce birine, sonra diğerine ısı düşer ve artı-eksi bir sinyal çıkar.',
      'Kubbe biçimli beyaz plastik kapak aslında bir Fresnel merceğidir. Normal bir mercek kalın ve ağır olurdu; Fresnel merceği aynı kırma etkisini ince eş merkezli halkalarla sağlar. Kapak onlarca küçük mercek bölümünden oluşur ve her biri odanın farklı bir bölgesini sensöre odaklar. Kişi yürüdükçe bir bölgeden diğerine geçer, sensör tekrar tekrar “sıcak-soğuk” görür ve hareket kesin olarak algılanır.',
      'Piroelektrik sinyal çok zayıftır (milivolt düzeyinde). Sensör kartındaki entegre bu sinyali binlerce kez yükseltir, bir pencere karşılaştırıcıyla “yeterince büyük mü” diye bakar ve öyleyse çıkışı ayarlanan süre boyunca HIGH tutar. Süre dolmadan yeni hareket gelirse sayaç baştan başlar; bu yüzden odada hareket ettiğin sürece lamba yanık kalır.',
      'LDR, gündüz ışığında direnci düştüğü için devreyi “gündüz” konumunda tutar ve lambanın boşuna yanmasını engeller. Röle bobini kapandığında bobindeki manyetik enerji ani ve yüksek bir ters gerilim darbesi üretir; bobine ters paralel bağlı diyot bu darbeyi kendi üzerinden söndürerek transistörü korur.',
    ],
    specs: [
      ['Algılanan dalga boyu', '8–14 µm (vücut ısısı ~9,3 µm’de en yüksek)'],
      ['Algılama mesafesi', '5–12 m'],
      ['Algılama açısı', '110°–180° (tavan tipinde 360°)'],
      ['Yanık kalma süresi', '10 s – 15 dk (ayarlanabilir)'],
      ['Işık eşiği (LDR)', 'Yaklaşık 3–2000 lüks arası ayarlanabilir'],
      ['Besleme (duvar tipi)', '230 V AC; sensör modülü 3,3–12 V DC'],
      ['Bekleme tüketimi', '0,5 W’ın altında'],
    ],
    faults: [
      ['Kimse yokken yanıp sönüyor', 'Sensör kalorifer, klima çıkışı ya da rüzgârda sallanan bir ağaca bakıyordur; hızlı sıcaklık değişimleri hareket gibi görünür. Sensörün açısını değiştir ya da hassasiyeti düşür.'],
      ['Gündüz de yanıyor', 'LDR ayarı fazla aydınlık seviyeye getirilmiş ya da LDR gölgede kalmıştır. Işık ayar düğmesini (ay/güneş simgeli) gece tarafına çevir.'],
      ['Hiç yanmıyor', 'Lamba yanmış, ışık eşiği çok düşük ya da sensör arızalıdır. Duvar tipi modeller şebekeye bağlıdır: önce sigortayı kapatıp ampulü değiştir; düzelmezse bir elektrikçiye kontrol ettir.'],
      ['Ancak çok yakından algılıyor', 'Fresnel merceği tozlanmış ya da kirlenmiştir veya hassasiyet ayarı düşüktür. Kapağı kuru bezle sil.'],
    ],
    tips: [
      'Sensörü yürüme yoluna dik bakacak şekilde yerleştir: PIR, önünden yan geçen hareketi doğrudan üstüne gelen hareketten daha iyi algılar.',
      'Yanık kalma süresini ihtiyacından uzun ayarlama; 1–2 dakika merdiven ve koridor için genellikle yeterlidir.',
      'Sensörlü lambalarda LED ampul kullan; sık açılıp kapanma LED’in ömrünü kısaltmaz.',
      'Duvara montajı sigortayı kapatarak yap ya da bir elektrikçiye yaptır.',
    ],
  },

  'kapi-zili': {
    detail: [
      'Klasik mekanik zilde düğmeye basıldığında akım bir bobinden geçer ve bobin bir elektromıknatısa dönüşür. Bobinin ortasındaki demir çekirdek (piston) manyetik alanla içeri çekilir ve hızla gidip bir metal çubuğa ya da çana çarpar: “ding”. Düğme bırakılınca yay pistonu geri iter ve piston bu kez diğer taraftaki, farklı uzunluktaki ikinci çubuğa çarpar: “dong”. Uzun çubuk daha yavaş titreştiği için daha kalın (pes) ses çıkarır.',
      'Eski apartmanlardaki ziller genellikle 230 V’u 8–12 V AC’ye düşüren küçük bir zil trafosuyla beslenir. Böylece düğmeye giden kablolarda tehlikeli gerilim bulunmaz. Ancak trafonun kendisi şebekeye bağlıdır ve sigorta panosunun yakınına monte edilir.',
      'Elektronik zillerde düğme yalnızca bir “tetik” sinyali verir. Melodi entegresinin belleğinde notaların frekansları ve süreleri kayıtlıdır; entegre bu notaları sırayla kare dalga olarak üretir, küçük bir amfi de hoparlörü sürer. Örneğin la notası saniyede 440 titreşimdir; entegre çıkışını saniyede 440 kez açıp kapatırsa hoparlörden la sesi gelir.',
      'Kablosuz zillerde düğmenin içinde küçük bir pil ve radyo verici vardır. Basıldığında genellikle 433 MHz bandında, içinde o düğmeye özgü bir kimlik kodu bulunan kısa bir sinyal gönderir. İçerideki alıcı yalnızca kendi kodunu tanıdığında çalar; bu sayede komşunun zili seninkini çaldırmaz. Verici yalnızca basıldığı anda enerji harcadığı için pil yıllarca dayanabilir; bazı modeller ise basma hareketinin mekanik enerjisinden kendi elektriğini üretir ve hiç pil gerektirmez.',
    ],
    specs: [
      ['Mekanik zil beslemesi', '8–12 V AC (zil trafosuyla) ya da 2 × 1,5 V pil'],
      ['Bobin akımı', '0,5–1 A (yalnız basılıyken)'],
      ['Kablosuz frekans', '433 MHz (bazı modellerde 868 MHz veya 2,4 GHz)'],
      ['Kablosuz menzil', 'Açık alanda 100–300 m, evde 20–50 m'],
      ['Ses seviyesi', '75–90 dB'],
      ['Düğme pili (kablosuz)', '12 V A23 ya da CR2032; ömür 1–2 yıl'],
    ],
    faults: [
      ['Düğmeye basınca hiç ses yok', 'Pilli modelde pil bitmiştir; kablolu modelde düğme kontakları oksitlenmiş ya da zil trafosu arızalanmıştır. Pili değiştir; trafo şebekeye bağlı olduğu için trafo arızasında elektrikçi çağır.'],
      ['Mekanik zil “tık” diye vuruyor ama çınlamıyor', 'Piston kir ve tozla sıkışmış ya da trafo zayıflamıştır. Zilin kapağını sigortayı kapattıktan sonra açıp pistonu kuru bezle silebilirsin; yağlama.'],
      ['Kablosuz zil kendiliğinden çalıyor', 'Yakındaki başka bir cihaz aynı kodu kullanıyordur. Kılavuzdaki gibi alıcı ile düğmeyi yeniden eşleştir ya da kodu değiştir.'],
      ['Kablosuz zil arada bir çalmıyor', 'Düğme pili zayıflamış ya da arada beton duvar ve metal kapı sinyali zayıflatıyordur. Pili yenile, alıcıyı düğmeye daha yakın prize tak.'],
    ],
    tips: [
      'Dış mekândaki düğmeyi yağmurdan koruyan bir siperlik altına yerleştir.',
      'Kablosuz zil düğmesinin pilini kışın soğukta daha sık kontrol et; soğuk pil kapasitesini düşürür.',
      'Eski trafo beslemeli zil tesisatında değişiklik yapmadan önce sigortayı kapat ya da elektrikçiye danış.',
    ],
  },

  'otomatik-kapi': {
    detail: [
      'Mağaza kapılarının üzerindeki sensörlerin çoğu mikrodalga radardır ve genellikle 24 GHz civarında çalışır. Radar odaya sürekli dalga yollar; dalga bir cisimden yansıyıp geri döner. Cisim duruyorsa dönen dalganın frekansı değişmez, ama cisim yaklaşıyorsa dalga “sıkışır” ve frekansı biraz yükselir. Ambulans sireninin yaklaşırken incelmesine yol açan bu olaya Doppler etkisi denir. 1,4 m/s hızla yürüyen bir kişi 24 GHz’lik dalgada yaklaşık Δf = 2·v·f/c ≈ 225 Hz’lik bir kayma oluşturur; sensör bu küçük farkı ölçerek hareketi ve yönü anlar.',
      'Radar hareketi çok iyi görür ama kapının önünde hareketsiz duran birini fark etmez. Bu yüzden kapı eşiğinde ayrıca bir güvenlik sensörü vardır: kızılötesi bariyer ya da kızılötesi “perde”. Bir taraftaki LED’in ışığı karşı taraftaki alıcıya ulaşır; arada biri durursa ışık kesilir ve kart kapıyı kapatmaz. Bu sensör, kapının bir insanın üstüne kapanmasını önleyen asıl güvenlik önlemidir.',
      'Kapıyı hareket ettiren genellikle 24 V’luk bir DC motordur. Motor bir dişli kutusu üzerinden yüksek hızı düşürüp kuvveti artırır ve bir kayışla kapı kanatlarını çeker. Kontrol kartı motoru ani başlatıp durdurmaz: kapı yavaş başlar, ortada hızlanır, sona yaklaşınca yavaşlar. Bu “yumuşak kalkış ve duruş”, hem mekanizmayı korur hem kapının sarsılarak çarpmasını engeller.',
      'Kart ayrıca motor akımını sürekli izler. Kapı kapanırken bir engele çarparsa motorun dönmesi zorlaşır ve akımı yükselir; kart bunu fark edince kapıyı hemen durdurup geri açar. Uç anahtarlar ya da motordaki konum sensörü kapının nerede olduğunu bildirir; böylece kart kapının tam açıldığını veya kapandığını bilir.',
      'Elektrik kesilirse birçok otomatik kapı bir yedek akü ile son bir kez açılır ya da kilidini bırakarak elle itilebilir hâle gelir. Acil durumlarda kapıdan çıkışın engellenmemesi yasal bir zorunluluktur.',
    ],
    specs: [
      ['Radar frekansı', '24,0–24,25 GHz (K bandı)'],
      ['Algılama alanı', 'Kapı önünde yaklaşık 2–4 m'],
      ['Motor', '24 V DC, 60–100 W, dişli kutulu'],
      ['Açılma hızı', '0,3–0,7 m/s (kanat başına)'],
      ['Açık kalma süresi', '0–30 s (ayarlanabilir, tipik 2–5 s)'],
      ['Kontrol kartı beslemesi', '230 V AC giriş, iç devreler 24 V DC'],
      ['Yedek güç', '12–24 V akü (isteğe bağlı)'],
    ],
    faults: [
      ['Kapı kimse yokken açılıp kapanıyor', 'Radar sensörü rüzgârda sallanan afiş, kapı önündeki yağmur ya da titreşim görüyordur. Sensörün açısı ve hassasiyeti teknik servisçe yeniden ayarlanmalıdır.'],
      ['Kapı kapanmıyor, açık bekliyor', 'Eşikteki kızılötesi bariyerin merceği kirlenmiş ya da önüne bir eşya konmuştur. Önündeki engeli kaldır, mercek camını kuru bezle sil.'],
      ['Kapı sarsılarak ya da yavaş açılıyor', 'Raydaki kir, aşınmış tekerlekler ya da gevşemiş kayış motoru zorluyordur. Bakım için yetkili servis çağır.'],
      ['Kapı hiç çalışmıyor', 'Elektrik kesintisi, sigorta ya da kart arızası olabilir. Kontrol kartı şebekeye bağlıdır; kapağı açma, yetkili servise başvur.'],
    ],
    tips: [
      'Kapı eşiğinde oyalanma ve oynama; özellikle küçük çocukları kanatlardan uzak tut.',
      'Kapı kanadını elle zorlayarak açıp kapatma; dişli kutusu ve kayış zarar görür.',
      'Güvenlik sensörlerinin önüne eşya, paspas ya da tabela koyma.',
    ],
  },

  'bahce-lambasi': {
    detail: [
      'Güneş paneli silisyumdan yapılmış bir yarı iletken diyottur. Işık (foton) silisyuma çarptığında elektronları yerinden koparır; panelin içindeki p-n birleşiminin iç elektrik alanı bu elektronları bir yöne iter ve dış devrede akım oluşur. Tek bir silisyum hücre ışık alınca yaklaşık 0,5–0,6 V üretir; bahçe lambasındaki küçük panelde birkaç hücre seri bağlanarak 2–6 V elde edilir.',
      'Panel karanlıkta bir diyot gibi davranır ve pilin enerjisini kendi üzerinden boşaltabilir. Araya konan Schottky diyot akımın yalnızca panelden pile doğru akmasına izin verir. Schottky seçilmesinin nedeni, üzerinde düşen gerilimin (~0,3 V) normal silisyum diyottan (~0,7 V) yaklaşık yarısı kadar olmasıdır; zaten az olan güneş enerjisinin daha azı boşa gider.',
      'Çoğu lambada 1,2 V’luk tek bir NiMH pil (600–1000 mAh) bulunur, ama beyaz LED’in yanması için en az ~2,8–3 V gerekir. “Joule thief” devresi bu sorunu bir bobinle çözer: transistör bobinden akım geçirir, bobin manyetik alanında enerji depolar; transistör aniden kapanınca bobin akımın kesilmesine direnir ve kendi uçlarında yüksek bir gerilim üretir. Bu gerilim pilinkiyle toplanır ve LED’i yakar. Döngü saniyede on binlerce kez tekrarlandığı için göz ışığı sürekli görür.',
      'Gece-gündüz algılama için birçok lamba ayrı bir LDR yerine panelin kendisini kullanır: panel gerilimi belirli bir değerin altına düşünce hava karardı demektir ve devre LED’i açar. Enerji hesabı basittir: 1,2 V × 0,6 Ah ≈ 0,72 Wh’lik bir pil, birkaç on miliamperlik LED’i 6–8 saat yakmaya yeter; ama pilin tamamen dolması için panelin gün boyunca birkaç saat doğrudan güneş alması gerekir.',
    ],
    specs: [
      ['Güneş paneli', '2–6 V, 50–150 mA (0,2–0,8 W)'],
      ['Pil', '1,2 V NiMH, AA veya AAA, 600–1000 mAh'],
      ['LED', 'Beyaz, ~3 V, 10–30 mA'],
      ['Gece yanma süresi', 'Yazın 6–10 saat, kışın 2–4 saat'],
      ['Schottky diyot gerilim düşümü', '≈0,3 V'],
      ['Tam şarj için gereken güneş', '6–8 saat doğrudan güneş'],
      ['Pil ömrü', '1–2 yıl (300–500 döngü)'],
    ],
    faults: [
      ['Lamba gece çok kısa yanıyor', 'Panel tozlu ya da gölgede kalıyordur veya NiMH pil yaşlanmıştır. Paneli nemli bezle sil, lambayı güneş alan yere taşı; düzelmezse pili aynı tip (NiMH, aynı boy) yenisiyle değiştir.'],
      ['Lamba hiç yanmıyor', 'Pil tamamen bitmiş, pil kutbu ters takılmış ya da kapaktaki açma/kapama anahtarı kapalı kalmıştır. Anahtarı ve pilin yönünü kontrol et.'],
      ['Gündüz de yanıyor', 'Işık algılayıcı (LDR ya da panel) bozulmuş, kirlenmiş ya da devre arızalanmıştır; devre gündüzü algılayamıyordur. Paneli ve varsa LDR’yi sil; düzelmezse lambayı değiştir.'],
      ['İçi buğulanmış, kontaklar paslanmış', 'Contadan su girmiştir. Pil yuvasını kuruttuktan sonra kuru bezle temizle; paslı pili değiştir.'],
    ],
    tips: [
      'Yeni lambayı ilk kullanımdan önce kapalı konumda 1–2 gün güneşte bekletip pili tamamen doldur.',
      'Pil değiştirirken alkalin pil değil, şarj edilebilir NiMH pil kullan; alkalin pil şarj olmaz ve akabilir.',
      'Paneli ayda bir sil; toz tabakası üretimi belirgin biçimde düşürür.',
      'Kışın uzun süre güneş almayacaksa lambayı kapalı konuma getir.',
    ],
  },

  scooter: {
    detail: [
      'Elektrikli scooterın enerji deposu, onlarca küçük Li-ion hücreden oluşan bir paketidir. Tek bir hücre 3,6 V nominal gerilim verir; 10 hücre seri bağlanarak 36 V elde edilir, birkaç bu dizi paralel bağlanarak da kapasite artırılır. Örneğin 36 V ve 10,4 Ah’lik bir paket 36 × 10,4 ≈ 374 Wh enerji depolar; km başına ~15 Wh tüketimle bu yaklaşık 25 km menzil demektir. Rüzgâr, yokuş, sürücü ağırlığı ve soğuk hava bu değeri belirgin biçimde azaltır.',
      'Gaz kolundaki Hall sensörü, kolun içindeki küçük bir mıknatısın ne kadar yaklaştığını ölçer ve yaklaşık 0,8 V (kapalı) ile 4,2 V (tam gaz) arasında bir gerilim verir. Mekanik bir potansiyometreye göre üstünlüğü, sürtünen bir parça olmadığı için aşınmamasıdır.',
      'Kontrolcü motoru doğrudan bataryaya bağlamaz; MOSFET’leri saniyede 15.000–20.000 kez açıp kapatır (PWM). MOSFET zamanın %50’sinde açık kalırsa motor ortalama olarak 36 V’un yarısını, yani 18 V’u “görür” ve daha yavaş döner. Anahtar ya tam açık ya tam kapalı olduğu için üzerinde çok az güç kaybı olur; gerilimi bir dirençle düşürmeye göre çok daha verimlidir.',
      'Tekerlek içi fırçasız (BLDC) motorda mıknatıslar dönen dış kasadadır, bobinler ise sabit iç gövdededir. Fırçasız olduğu için mekanik olarak akımı yönlendiren bir parça yoktur; bu işi kontrolcü elektronik olarak yapar. Üç Hall sensörü rotordaki mıknatısların konumunu bildirir; kontrolcü de üç bobin grubunu doğru sırayla besleyerek mıknatısları sürekli “önden çeker”. Bu yapı sessiz, verimli ve bakım gerektirmeyen bir sürüş sağlar.',
      'Frenlemede kontrolcü motoru jeneratör gibi çalıştırır: dönen mıknatıslar bobinlerde gerilim üretir ve bu enerji bataryaya geri yollanır; aynı anda tekerleği yavaşlatan bir kuvvet oluşur. Batarya yönetim sistemi (BMS) her hücre grubunun gerilimini ve sıcaklığını izler; aşırı şarj, aşırı boşalma, kısa devre ya da aşırı ısınmada bataryayı devreden çıkarır. Li-ion hücreler 4,2 V’un üstüne çıkarsa ya da hasar görürse “ısıl kaçak” denen, kendi kendini besleyen bir yanma tepkimesi başlayabilir; BMS bunu önlemek için vardır.',
    ],
    specs: [
      ['Batarya', '36 V nominal (10S Li-ion), 7,8–15 Ah (≈280–540 Wh)'],
      ['Tam dolu / boş gerilim', '42 V / ~30 V'],
      ['Motor', 'Tekerlek içi fırçasız DC, 250–500 W nominal'],
      ['Azami hız', '25 km/s (yasal sınır)'],
      ['Menzil', '20–40 km (koşullara göre)'],
      ['PWM frekansı', '15–20 kHz'],
      ['Şarj süresi', '4–8 saat (42 V, 1,5–2 A şarj aleti)'],
    ],
    faults: [
      ['Menzil zamanla çok kısaldı', 'Hücreler yaşlanmış ya da biri diğerlerinden zayıf düşmüştür; BMS en zayıf hücreye göre kestiği için tüm paket erken biter. Bataryayı açıp kurcalama; yetkili serviste kontrol ettir.'],
      ['Gaz verince motor tekliyor ya da titriyor', 'Motordaki Hall sensörlerinden biri arızalı ya da motor kablosu konnektörü gevşemiş olabilir. Sürmeyi bırak ve servise götür.'],
      ['Yokuşta ya da kalkışta aniden kapanıyor', 'Batarya düşük, soğuk ya da yaşlıdır; yüksek akımda gerilim çöker ve BMS korumaya geçer. Bataryayı doldur; sorun sürerse servise başvur.'],
      ['Batarya bölmesi şişmiş, ısınıyor ya da koku geliyor', 'Hücre hasarı ve yangın riski vardır. Scooterı kullanma ve şarj etme, yanıcı maddelerden uzak, açık bir alana çıkar; yetkili servise ya da üreticiye başvur.'],
    ],
    tips: [
      'Yalnızca orijinal şarj aletini kullan ve şarjı gözetimsiz, gece boyunca ya da kapı çıkışını kapatacak bir yerde yapma.',
      'Uzun süre kullanmayacaksan bataryayı %50–70 dolulukta, serin ve kuru bir yerde sakla; ayda bir kontrol et.',
      'Lastik basıncını düzenli kontrol et: düşük basınç menzili azaltır ve yol tutuşu bozar.',
      'Kask tak, yağmurda ve su birikintilerinde sürme; yaya yollarında yavaşla.',
    ],
  },
};
