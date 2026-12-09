// Ayrıntılı teknik bilgi kartı içerikleri (mod2). Biçim: ./index.js başındaki açıklama.
export const MORE = {
  relaymod: {
    overview: [
      'Röle modülü, mikrodenetleyicinin birkaç miliamperlik pin akımıyla, devreden tamamen yalıtılmış bir mekanik kontağı açıp kapatmayı sağlar. Kontak tarafı bir anahtar gibi davrandığı için AC ya da DC, yüksek gerilimli ya da düşük gerilimli hemen her yükü sürebilir: lamba, pompa, kombi termostat hattı, kapı kilidi, fan.',
      'Kart üzerinde genellikle şunlar bulunur: SRD-05VDC-SL-C tipi 5 V röle (bobin direnci ≈ 70 Ω, ≈ 71 mA), bobini süren bir NPN transistör (ör. S8050), bobine ters paralel flyback diyot (1N4007), durum LED’i ve çoğu modülde bir optokuplör (PC817). IN ucu optokuplörün LED’ini sürer; bu yüzden pinden çekilen akım yalnızca birkaç mA’dir, bobin akımı ise VCC’den gelir. Bazı kartlarda JD-VCC atlama teli vardır: teli çıkarıp bobini ayrı bir 5 V kaynaktan beslemek, gerçek galvanik yalıtım sağlar.',
      'Çoğu modül “LOW ile tetiklenir”: IN = LOW iken optokuplör LED’i yanar ve röle çeker. Simülatörde Tetikleme ayarı ile LOW ya da HIGH tetiklemeli modül seçilebilir. Kontak üçlüsü COM (ortak), NO (normalde açık) ve NC (normalde kapalı) uçlarıdır; yük çoğunlukla COM–NO arasına bağlanır, böylece kart kapalıyken ya da reset sırasında yük kapalı kalır.',
    ],
    specsMore: [
      ['Röle tipi', 'SRD-05VDC-SL-C (Songle) ya da eşdeğeri, 1 Form C (SPDT)'],
      ['Bobin', '5 V, ≈ 70 Ω, ≈ 0,36 W'],
      ['IN giriş akımı', '≈ 2 – 4 mA (optokuplörlü modülde)'],
      ['Çekme / bırakma süresi', '≤ 10 ms / ≤ 5 ms'],
    ],
    absmax: [
      ['Kontak akımı (rezistif)', '10 A @ 250 V AC · 10 A @ 30 V DC'],
      ['Kontak anahtarlama gerilimi', '250 V AC / 30 V DC (DC’de ark nedeniyle daha yükseğe çıkma)'],
      ['Bobin gerilimi (VCC)', '≈ 6,5 V sürekli (anma 5 V’un %130’u)'],
      ['Kontak–bobin yalıtımı', '≈ 1500 V AC, 1 dk (PCB yol aralığı bu değeri düşürebilir)'],
      ['Çalışma sıcaklığı', '−25 … +70 °C'],
    ],
    elec: [
      ['Bobin akımı', 'VCC = 5 V', '—', '71', '—', 'mA'],
      ['Çekme gerilimi (pick-up)', '25 °C', '—', '—', '3,75', 'V'],
      ['Bırakma gerilimi (drop-out)', '25 °C', '0,5', '—', '—', 'V'],
      ['Kontak direnci', 'yeni kontak, 1 A', '—', '—', '100', 'mΩ'],
      ['Mekanik ömür', 'yüksüz', '—', '10⁷', '—', 'çevrim'],
      ['Elektriksel ömür', 'anma yükü', '—', '10⁵', '—', 'çevrim'],
    ],
    package: [
      ['Kart boyutu (1 kanal)', '≈ 50 × 26 × 18 mm'],
      ['Kontrol konnektörü', '3 pinli 2,54 mm erkek pin (IN, VCC, GND)'],
      ['Yük klemensi', '3’lü vidalı klemens, 5,0 mm aralık (NO, COM, NC)'],
      ['Montaj deliği', '4 × Ø3 mm'],
    ],
    formulas: [
      { name: 'Bobin akımı', expr: 'Ibobin = VCC / Rbobin', note: '5 V / 70 Ω ≈ 71 mA; bu akım Arduino’nun 5 V hattından çekilir.' },
      { name: 'Optokuplör giriş akımı', expr: 'IIN = (VCC − VF(LED) − VOL) / Rseri', note: 'VF ≈ 1,2 V, seri direnç ≈ 1 kΩ → ≈ 3,6 mA.' },
      { name: 'Yük akımı', expr: 'Iyük = Pyük / V', note: 'Motor, trafo ve lamba gibi yüklerde kalkış akımı anma akımının 5 – 10 katı olabilir.' },
      { name: 'Endüktif yük payı', expr: 'Iizin(endüktif) ≈ 0,3 – 0,5 · Iizin(rezistif)', note: 'Kıvılcım kontakları aşındırır; motor ve bobinlerde akım değerini düşürerek seç.' },
    ],
    example: {
      title: 'Arduino ile 12 V / 24 W su pompasını röleyle açmak',
      given: ['Pompa: 12 V DC, 24 W (endüktif yük)', 'Röle kontağı: 10 A @ 30 V DC (rezistif)', 'Modül VCC: Arduino 5 V hattı'],
      steps: [
        'Pompa akımı: I = 24 W / 12 V = 2 A.',
        'Endüktif yük için kontak değerini %40’a düşür: 10 A · 0,4 = 4 A > 2 A → uygun.',
        'Bobin akımı ≈ 5 V / 70 Ω ≈ 71 mA ve IN akımı ≈ 3,6 mA; USB’den beslenen Uno için toplam bütçe rahat.',
        'Pompanın iki ucuna ters paralel 1N4007 (ya da 1N5819) koy; kontak açılırken oluşan ark ve gerilim sıçraması azalır.',
        'Bağlantı: 12 V kaynak + → COM, NO → pompa +, pompa − → kaynak −. Arduino GND ile 12 V kaynağın eksisini birleştirmek gerekmez (kontak yalıtımlıdır).',
      ],
      result: 'Röle yükü rahat taşır (2 A < 4 A); kontak ömrünü korumak için pompaya diyot konur.',
    },
    code: {
      lang: 'cpp',
      title: 'LOW tetiklemeli röleyle fanı 5 s aç, 5 s kapat',
      src: `const int ROLE = 7;          // modülün IN ucu

void setup() {
  digitalWrite(ROLE, HIGH);  // önce HIGH: açılışta röle kısa süre çekmesin
  pinMode(ROLE, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(ROLE, LOW);   // LOW tetiklemeli modülde röle çeker
  Serial.println("Fan acik");
  delay(5000);
  digitalWrite(ROLE, HIGH);  // röle bırakır, COM tekrar NC'ye döner
  Serial.println("Fan kapali");
  delay(5000);
}`,
    },
    test: [
      'Modülü yalnızca VCC ve GND ile besle (yük bağlama); IN’i GND’ye dokundur: “tık” sesi duyulmalı ve LED yanmalı (LOW tetiklemeli modülde).',
      'Multimetreyi süreklilik (bip) kademesine al: röle bırakmışken COM–NC bip vermeli, COM–NO açık (OL) olmalı; çekince tersi olmalı.',
      'VCC hattındaki akımı ölç: röle çekiliyken ≈ 70 – 80 mA, bırakmışken birkaç mA olmalı.',
      'IN ucundan çekilen akımı seri ampermetreyle ölç: optokuplörlü modülde ≈ 2 – 4 mA’i geçmemeli.',
    ],
    trouble: [
      ['Röle tık sesi çıkarıyor ama yük çalışmıyor', 'Yük yanlış uçlara bağlı (COM–NC yerine COM–NO olmalı) ya da kontak aşınmış; süreklilik testiyle kontağı kontrol et.'],
      ['Arduino röle çekince resetleniyor', 'Bobin akımı ya da yükün oluşturduğu parazit 5 V hattını çöktürüyor: JD-VCC telini çıkarıp bobini ayrı 5 V kaynaktan besle, VCC–GND arasına 100 µF koy.'],
      ['Röle program başlarken bir an çekiyor', 'Pin açılışta giriş (boşta) kalıyor ya da LOW başlıyor: pinMode’dan önce digitalWrite(pin, HIGH) yaz.'],
      ['Röle hiç çekmiyor, LED yanıyor', 'VCC 5 V değil (3,3 V kartta bobin çekmez) ya da transistör arızalı; VCC’yi ölç, 3,3 V kartta 5 V beslemeli modül kullan.'],
      ['Kontaklar yapışık kaldı', 'Kalkış akımı yüksek yük (motor, kompresör, LED sürücü) kontağı kaynatmış: kontaktör ya da SSR kullan, yükü sınır değerinin altında tut.'],
    ],
    equiv: [
      ['Katı hal rölesi (SSR, ör. G3MB-202P)', 'Sessiz, kıvılcımsız, çok uzun ömürlü; yalnızca AC yükler (triyak çıkış) ve kapalıyken de ≈ 1 mA kaçak akım vardır.'],
      ['MOSFET sürücü modülü', 'DC yüklerde PWM ile hız/parlaklık ayarı; yalıtım yoktur, AC sürmez.'],
      ['2/4/8 kanallı röle kartı', 'Aynı devrenin çoklu hâli; ev otomasyonunda birden çok yük.'],
      ['Kontaktör', '230 V motor ve ısıtıcı gibi 16 A üstü yükler için; bobini röle modülüyle sürülür.'],
    ],
    sim: 'Simülatör IN girişini optokuplör LED’ine eşdeğer 1 kΩ’luk bir yük olarak modeller (LOW tetiklemede VCC’ye, HIGH tetiklemede GND’ye) ve girişi süren pinin seviyesine göre röleyi çeker ya da bırakır. Röle çekiliyken VCC’den ≈ 70 mA bobin akımı çekilir; kontaklar 50 mΩ’luk bir iletkenlikle COM’u NO’ya ya da NC’ye bağlar. Kontak yalnız bobin beslenirken (VCC > 3,5 V) çeker; VCC bağlı değilse IN ne olursa olsun COM–NC kapalı kalır. Çekme/bırakma gecikmesi, kontak sıçraması (bounce), ark, kontak akım sınırı ve aşınma modellenmez.',
  },
  lm2596: {
    overview: [
      'LM2596 modülü, yüksek bir DC gerilimi daha düşük ve ayarlanabilir bir DC gerilime verimli biçimde düşüren hazır bir anahtarlamalı (buck) regülatördür. 12 V adaptörden ya da 3S LiPo’dan Arduino, Raspberry Pi, servo ve LED şerit için 5 V ya da 3,3 V üretmek en yaygın kullanımıdır.',
      'Modülün kalbinde TI (eski National) LM2596-ADJ entegresi vardır: içindeki güç transistörü 150 kHz sabit frekansta açılıp kapanır, harici Schottky diyot (SS34 ya da 1N5824), 33 – 47 µH’lik güç bobini ve giriş/çıkış elektrolitik kondansatörleri bu darbeleri düzgün DC’ye çevirir. Çıkış, FB ucundaki 1,23 V referansa göre çok turlu trimpot ve sabit bir dirençle ayarlanır. Bazı kartlarda gerilim göstergesi (voltmetre) de bulunur.',
      'Doğrusal regülatörde (7805) fazla gerilim ısıya dönüşür; buck dönüştürücüde ise güç korunur: giriş akımı, çıkış akımından küçüktür. Buna karşılık çıkışta birkaç on mV’luk anahtarlama dalgalanması (ripple) bulunur ve hassas analog devrelerde ek LC süzgeç gerekebilir. Entegrenin kendi akım sınırı (≈ 3 – 4,5 A) ve aşırı ısı koruması vardır; ama ters bağlanmaya karşı koruması yoktur.',
    ],
    specsMore: [
      ['Referans gerilimi (FB)', '1,23 V (±%2)'],
      ['Anahtarlama frekansı', '150 kHz (±%15)'],
      ['Çıkış dalgalanması', '≈ 30 – 100 mV tepe-tepe (yüke ve kondansatöre bağlı)'],
      ['Boşta akım', '≈ 5 – 10 mA'],
    ],
    absmax: [
      ['Giriş gerilimi (VIN)', '45 V (çalışma için 40 V’u aşma; modüldeki 50 V kondansatörlere dikkat)'],
      ['Çıkış akımı', '≈ 3 A (soğutucusuz modülde sürekli 2 A önerilir)'],
      ['Eklem sıcaklığı', '150 °C (ısıl kapanma ≈ 125 – 150 °C)'],
      ['Ters kutup', 'Korumasız — ters bağlanırsa entegre ve kondansatörler yanar'],
    ],
    elec: [
      ['Giriş gerilimi', 'çalışma', '4,5', '—', '40', 'V'],
      ['Çıkış gerilimi (ADJ)', 'VIN − 1,5 V’a kadar', '1,23', '—', '37', 'V'],
      ['Geri besleme referansı', 'VIN = 12 V, Iout = 0,5 A', '1,193', '1,230', '1,267', 'V'],
      ['Verim', 'VIN = 12 V, Vout = 5 V, 3 A', '—', '≈ 80', '—', '%'],
      ['Verim (modül, orta yük)', 'VIN = 12 V, Vout = 5 V, 1 A', '—', '≈ 85', '—', '%'],
      ['Akım sınırı (anahtar)', 'tepe akım', '3,6', '4,5', '6,9', 'A'],
      ['Düşüm gerilimi (dropout)', 'Iout = 3 A', '—', '≈ 1,5', '—', 'V'],
    ],
    package: [
      ['Entegre kılıfı', 'TO-263-5 (D²PAK), karta lehimli'],
      ['Modül boyutu', '≈ 43 × 21 × 14 mm'],
      ['Bağlantı', 'IN+ / IN− ve OUT+ / OUT− lehim pedleri (2,54 mm pin ya da kablo)'],
      ['Ayar', '10 kΩ çok turlu trimpot (≈ 25 tur)'],
    ],
    formulas: [
      { name: 'Çıkış gerilimi', expr: 'Vout = 1,23 V · (1 + R2 / R1)', note: 'R2 trimpot, R1 sabit direnç; trimpot saat yönünde çevrilince çoğu kartta gerilim artar.' },
      { name: 'Doluluk oranı', expr: 'D ≈ Vout / Vin', note: '12 V → 5 V için D ≈ 0,42 (diyot düşümü ihmal).' },
      { name: 'Giriş akımı (güç korunumu)', expr: 'Iin = Vout · Iout / (η · Vin)', note: 'Doğrusal regülatörde Iin ≈ Iout olurdu.' },
      { name: 'Kayıp güç', expr: 'Pkayıp = Pout · (1/η − 1)', note: 'Bu ısı entegre, diyot ve bobin arasında paylaşılır.' },
      { name: 'En düşük giriş', expr: 'Vin(min) ≈ Vout + 1,5 V', note: 'Altında çıkış girişi izler, regülasyon kaybolur.' },
    ],
    example: {
      title: '12 V adaptörden 5 V / 1,5 A besleme',
      given: ['Giriş: 12 V', 'Çıkış: 5 V, 1,5 A (Raspberry Pi + sensörler)', 'Verim: η ≈ %85'],
      steps: [
        'Çıkış gücü: Pout = 5 V · 1,5 A = 7,5 W.',
        'Giriş gücü: Pin = 7,5 / 0,85 ≈ 8,82 W → giriş akımı Iin = 8,82 / 12 ≈ 0,735 A.',
        'Kayıp: 8,82 − 7,5 ≈ 1,32 W; soğutucusuz modül için kabul edilebilir (ılık).',
        'Aynı işi 7805 yapsaydı: (12 − 5) · 1,5 = 10,5 W ısı → büyük soğutucu gerekirdi.',
        'R1 = 1 kΩ kabul edilirse ayar direnci: R2 = (5 / 1,23 − 1) · 1 kΩ ≈ 3,07 kΩ.',
      ],
      result: 'Adaptörden ≈ 0,74 A çekilir, modül ≈ 1,3 W ısıtır; 12 V / 1 A adaptör yeterlidir.',
    },
    code: {
      lang: 'cpp',
      title: 'Bölücüyle giriş geriliminin izlenmesi (düşük pil uyarısı)',
      src: `// IN+ → 30 kΩ → A0 → 7,5 kΩ → GND  (bölme oranı 5: 25 V'a kadar ölçer)
const float ORAN = (30.0 + 7.5) / 7.5;

void setup() {
  Serial.begin(9600);
}

void loop() {
  float vin = analogRead(A0) * 5.0 / 1023.0 * ORAN;
  Serial.print("Giris: ");
  Serial.print(vin, 2);
  Serial.println(" V");
  if (vin < 6.5) Serial.println("Uyari: giris 5 V cikis icin cok dusuk!");
  delay(1000);
}`,
    },
    test: [
      'Yük bağlamadan girişe 12 V ver; OUT+ ile OUT− arasını multimetreyle ölçerek trimpotu istenen gerilime ayarla.',
      'Bilinen bir yük (ör. 10 Ω / 5 W direnç → 0,5 A) bağla ve çıkışın 0,1 V’tan fazla düşmediğini kontrol et.',
      'Aynı anda giriş akımını ölç: Iin ≈ Vout · Iout / (0,85 · Vin) olmalı; çok yüksekse diyot ya da bobin arızalıdır.',
      'Girişi yavaşça düşür: çıkış, giriş ≈ Vout + 1,5 V’a inene kadar sabit kalmalı.',
    ],
    trouble: [
      ['Çıkış giriş ile aynı (ayar tutmuyor)', 'Trimpot ayarı uçta ya da entegre kısa devre olmuş (anahtar transistör yanmış): trimpotu birkaç tur çevir; değişmiyorsa modülü değiştir — bağlı devre aşırı gerilim görebilir.'],
      ['Yük bağlanınca çıkış çöküyor', 'Giriş kaynağı yetersiz ya da giriş − çıkış farkı 1,5 V’tan az; kaynağın akımını ve gerilimini kontrol et.'],
      ['Modül çok ısınıyor', 'Akım 2 A’i aşıyor ya da giriş çok yüksek: entegreye soğutucu ekle, akımı düşür ya da XL4015 gibi 5 A’lik modüle geç.'],
      ['Mikrodenetleyicide ADC okumaları gürültülü', 'Anahtarlama dalgalanması: çıkışa 100 µF + 100 nF, gerekirse 10 µH + 100 µF LC süzgeç ekle.'],
      ['Modül ilk bağlantıda duman çıkardı', 'Giriş ters bağlanmış: girişe seri Schottky diyot ya da P-MOSFET ters kutup koruması koy.'],
    ],
    equiv: [
      ['MP1584EN mini modül', 'Çok küçük (22 × 17 mm), 1,5 MHz, ≈ 3 A tepe; 28 V’a kadar giriş.'],
      ['XL4015 modülü', '5 A’e kadar çıkış, çoğu kartta ayarlı akım sınırı (CC/CV); LED ve pil şarjı için.'],
      ['7805 / AMS1117 (doğrusal)', 'Gürültüsüz ama verimsiz; giriş − çıkış farkı küçük ve akım düşükse tercih edilir.'],
      ['MT3608 (yükseltici)', 'Tersi gereken durumda: 3,7 V pilden 5 – 12 V üretmek için boost modül.'],
    ],
    sim: 'Simülatör modülü davranışsal bir kaynak olarak çözer: çıkış, ayarlanan gerilime ya da (giriş − 1,5 V) değerinden küçük olanına yumuşak geçişle oturur, çıkış direnci ≈ 30 mΩ’dur. Giriş akımı güç korunumundan hesaplanır (Pout / (0,85 · Vin) + ≈ 5 mA boşta akım); IN− ile OUT− ortak topraktır. Giriş 40 V’u aşarsa ya da ayarlı çıkıştan 1,5 V yüksek değilse uyarı verir. Anahtarlama dalgalanması, akım sınırı, ısıl kapanma ve yüke bağlı verim değişimi modellenmez.',
  },
  tp4056: {
    overview: [
      'TP4056 modülü, tek hücreli Li-ion ya da LiPo pili (3,7 V nominal, 4,2 V dolu) USB’den güvenle şarj eden ucuz ve yaygın bir karttır. 18650 hücreli taşınabilir projeler, güneş enerjili sensörler ve el cihazlarında kullanılır. Çıkışlı (B+/B− ve OUT+/OUT−) sürümde pil koruma devresi de vardır.',
      'TP4056 doğrusal bir şarj entegresidir: pil gerilimi 2,9 V’un altındaysa önce ayarlanan akımın onda biriyle ön şarj (trickle) yapar, sonra sabit akımla (CC) doldurur, pil 4,2 V’a ulaşınca sabit gerilime (CV) geçer ve akım ayarlanan değerin onda birine düşünce şarjı bitirir. Şarj akımı PROG ucundaki dirençle ayarlanır (modülde 1,2 kΩ → 1 A); kırmızı LED şarjı, mavi/yeşil LED tamamlanmayı gösterir. Entegre sıcaklık arttığında akımı kendiliğinden azaltır (ısıl regülasyon).',
      'Koruma devresi DW01A koruma entegresi ve FS8205A çift MOSFET’ten oluşur: pil ≈ 2,4 V’a inince yükü keser (aşırı deşarj), ≈ 4,3 V’u aşarsa şarjı keser, çıkış kısa devre olursa ya da ≈ 3 A aşılırsa bağlantıyı açar. Yük OUT uçlarına bağlanır; pil doğrudan B+/B− uçlarına lehimlenir.',
    ],
    specsMore: [
      ['Ön şarj (trickle) eşiği', '2,9 V altında, ayarlanan akımın %10’u'],
      ['Şarj sonu akımı', 'Ayarlanan akımın %10’u (C/10)'],
      ['Yeniden şarj eşiği', '≈ 4,05 V'],
      ['Koruma eşikleri (DW01A)', '≈ 4,3 V aşırı şarj · ≈ 2,4 V aşırı deşarj'],
    ],
    absmax: [
      ['Giriş gerilimi (VCC)', '−0,3 … 8 V'],
      ['BAT ucu gerilimi', '−0,3 … 8 V'],
      ['Şarj akımı', '1 A (Rprog = 1,2 kΩ)'],
      ['Eklem sıcaklığı', '145 °C (ısıl regülasyon ≈ 120 °C’de akımı azaltır)'],
      ['Çalışma sıcaklığı', '−40 … +85 °C (pil 0 – 45 °C arasında şarj edilmeli)'],
    ],
    elec: [
      ['Giriş gerilimi', 'çalışma', '4,0', '5,0', '8,0', 'V'],
      ['Şarj sonu gerilimi', '25 °C', '4,137', '4,2', '4,263', 'V'],
      ['Şarj akımı', 'Rprog = 1,2 kΩ', '—', '1000', '—', 'mA'],
      ['Şarj akımı', 'Rprog = 10 kΩ', '—', '130', '—', 'mA'],
      ['Ön şarj eşiği', 'BAT yükselirken', '2,8', '2,9', '3,0', 'V'],
      ['Boşta pil kaçak akımı', 'VCC yok', '—', '< 2', '—', 'µA'],
    ],
    package: [
      ['Entegre', 'TP4056, SOP-8 (alt yüzde ısı pedi)'],
      ['Kart boyutu', '≈ 26 × 17 mm (korumalı sürüm)'],
      ['Giriş', 'Micro-USB ya da USB-C + IN+/IN− pedleri'],
      ['Pil / yük', 'B+ / B− ve OUT+ / OUT− lehim pedleri'],
    ],
    formulas: [
      { name: 'Şarj akımı ayarı', expr: 'Ibat = 1200 / Rprog   (Ibat: mA, Rprog: kΩ)', note: 'Datasheet tablosu: 1,2 kΩ → 1 A, 2,4 kΩ → 0,5 A, 10 kΩ → 130 mA.' },
      { name: 'Entegre ısısı', expr: 'P = (Vin − Vbat) · Ibat', note: 'Doğrusal şarj: en çok ısı pil boşken çıkar.' },
      { name: 'Şarj süresi (yaklaşık)', expr: 't ≈ (0,8 · C) / Ibat + 0,5 … 1 saat (CV evresi)', note: 'C pil kapasitesi (mAh).' },
      { name: 'Akım sınırı (C oranı)', expr: 'Ibat ≤ 0,5 … 1 · C', note: 'Küçük LiPo pillerde (ör. 300 mAh) 1 A çok yüksektir; Rprog’u büyüt.' },
    ],
    example: {
      title: '2000 mAh 18650 hücreyi şarj etmek',
      given: ['Pil: 2000 mAh, boşken 3,7 V', 'Giriş: USB 5 V', 'Seçenekler: Rprog = 1,2 kΩ (1 A) ya da 2,4 kΩ (0,5 A)'],
      steps: [
        '1 A ile entegre ısısı: P = (5 − 3,7) · 1 = 1,3 W → SOP-8 kılıf çok ısınır, ısıl regülasyon akımı düşürür.',
        '0,5 A ile: P = (5 − 3,7) · 0,5 = 0,65 W → ılık, kararlı çalışma.',
        '1 A’de CC evresi ≈ 0,8 · 2000 / 1000 = 1,6 saat, CV ile toplam ≈ 2,1 – 2,6 saat.',
        '0,5 A’de CC evresi ≈ 0,8 · 2000 / 500 = 3,2 saat, toplam ≈ 3,7 – 4,2 saat.',
      ],
      result: 'Hız gerekiyorsa 1 A (kartı havalandır), uzun pil ömrü ve serin çalışma için 0,5 A seçilir.',
    },
    code: {
      lang: 'cpp',
      title: 'Pil gerilimini okuyup doluluk yüzdesi hesaplamak',
      src: `// B+ → 10 kΩ → A0 → 10 kΩ → GND (bölme oranı 2)
void setup() {
  Serial.begin(9600);
}

void loop() {
  float vbat = analogRead(A0) * 5.0 / 1023.0 * 2.0;
  // kaba yaklaşım: 3,3 V = %0, 4,2 V = %100 (doğrusal değil, gösterge amaçlı)
  int yuzde = constrain((vbat - 3.3) / (4.2 - 3.3) * 100, 0, 100);
  Serial.print("Pil: ");
  Serial.print(vbat, 2);
  Serial.print(" V  ~%");
  Serial.println(yuzde);
  delay(2000);
}`,
    },
    test: [
      'Pil takmadan USB ver: B+ – B− arasında ≈ 4,2 V ölçülmeli, LED’ler hızlı yanıp sönebilir (normal).',
      'Boş bir pil bağla ve seri ampermetreyle şarj akımını ölç: ayarlanan değere yakın olmalı (1,2 kΩ → ≈ 1 A).',
      'Pil 4,2 V’a yaklaştıkça akımın azaldığını, ≈ %10’a inince mavi/yeşil LED’in yandığını gözle.',
      'Koruma testi: OUT+ – OUT− arasını kısa süre ampermetreyle kısa devre et; koruma birkaç ms içinde açılmalı (akım sıfıra düşmeli).',
    ],
    trouble: [
      ['Kırmızı ve mavi LED birlikte yanıp sönüyor', 'Pil bağlı değil ya da bağlantı kopuk; B+/B− lehimini kontrol et.'],
      ['Şarj hiç bitmiyor', 'Pil eskimiş (iç direnci yüksek) ya da yük OUT ucundan sürekli akım çekiyor: şarj sırasında yükü ayır, pil kapasitesini ölç.'],
      ['Modül çok ısınıyor ve akım düşük kalıyor', 'Isıl regülasyon devrede: Rprog’u büyüt (0,5 A) ya da kartı soğut; giriş gerilimini 5 V’ta tut.'],
      ['Yük çalışmıyor, pil dolu', 'Koruma aşırı akım ya da kısa devrede kilitlenmiş: girişe kısa süre USB vererek korumayı sıfırla.'],
      ['Pil 3 V’un altına inmiş, şarj başlamıyor', 'Ön şarj modu düşük akımla devam ediyor; 30 dk sonra gerilim yükselmiyorsa pil hasarlıdır, kullanma.'],
    ],
    equiv: [
      ['MCP73831', 'SOT-23-5, 500 mA’e kadar; küçük LiPo’lu tasarımlarda karta gömülü şarj.'],
      ['IP5306 / güç bankası modülü', 'Şarj + 5 V yükseltici tek kartta; projeyi pilden 5 V ile besler.'],
      ['TP5100', 'Anahtarlamalı, 2 A, 1 ya da 2 hücre (4,2 / 8,4 V); daha serin çalışır.'],
      ['BQ24074', 'Güç yolu yönetimli (yük ve şarj ayrı), güneş paneli girişi; profesyonel tasarımlar.'],
    ],
    sim: 'Simülatör şarjı IN ≥ 4,4 V olduğunda B+ ucuna akan bir akım kaynağıyla modeller: akım, seçilen değerden (1 A, 0,5 A, 130 mA) başlar ve pil 4,2 V’a yaklaştıkça yumuşakça sıfıra iner (CC/CV). Akım 20 mA’in altına düşünce “dolu” sayılır. B+ → OUT+ ve B− → OUT− yolları koruma MOSFET’lerine eşdeğer 30 ve 20 mΩ’luk dirençlerdir. Entegrede harcanan güç 1,5 W’ı aşarsa uyarı verilir; ancak ısıl regülasyonla akım azaltılması, ön şarj (trickle), yeniden şarj eşiği ve DW01A koruma eşikleri (aşırı deşarj/aşırı akım kesmesi) modellenmez.',
  },
  mosfetmod: {
    overview: [
      'IRF520 MOSFET sürücü modülü, Arduino’nun PWM pininden 12 – 24 V’luk DC yükleri (LED şerit, küçük motor, fan, solenoid, pompa) açıp kapatmak ya da hızını/parlaklığını ayarlamak için kullanılan basit bir karttır. Kart üzerinde bir N kanallı güç MOSFET’i (IRF520N), kapı direnci, kapı-toprak direnci ve bir durum LED’i vardır.',
      'Devre “alt taraf anahtarlama” (low-side) yapar: yükün artı ucu doğrudan güç kaynağının artısına (V+ = VIN), eksi ucu ise MOSFET’in savak (drain) ucuna (V−) bağlanır. SIG HIGH olunca MOSFET iletime geçer ve V− ucunu toprağa çeker. Bu yüzden Arduino GND’si ile güç kaynağının eksisi kart üzerinde birleşir; yük ile kontrol devresi arasında yalıtım yoktur.',
      'Modülün zayıf noktası IRF520’nin mantık seviyeli (logic-level) olmamasıdır: kapı eşiği 2 – 4 V’tur ve datasheet’teki 0,2 – 0,27 Ω’luk açık direnç (IRF520N / IRF520) 10 V kapı geriliminde ölçülmüştür. 5 V kapı ile MOSFET yalnızca kısmen açılır; 1 A’in üstünde belirgin ısınır, 3,3 V’luk kartlarda (ESP32, Pico) çoğu zaman hiç iletmez. Endüktif yüklerde (motor, solenoid) karta ayrıca flyback diyot eklenmelidir.',
    ],
    specsMore: [
      ['MOSFET', 'IRF520N, N kanal, TO-220'],
      ['Kapı devresi', 'Seri direnç ≈ 1 kΩ, kapı–toprak ≈ 10 kΩ (karta göre değişir)'],
      ['Önerilen yük', '≤ 24 V, 5 V kapıyla ≤ ≈ 1 A (soğutucusuz)'],
      ['PWM frekansı', 'Arduino 490 / 980 Hz rahatça; > 20 kHz için kapı sürücüsü gerekir'],
    ],
    absmax: [
      ['Savak-kaynak gerilimi (VDS)', '100 V (modül için pratikte ≤ 24 V)'],
      ['Sürekli savak akımı (ID)', '9,7 A @ Tc = 25 °C (soğutucuyla, 10 V kapı)'],
      ['Kapı-kaynak gerilimi (VGS)', '±20 V'],
      ['Güç kaybı (PD)', '48 W @ Tc = 25 °C · soğutucusuz ≈ 2 W'],
      ['Eklem sıcaklığı', '175 °C'],
    ],
    elec: [
      ['Kapı eşik gerilimi VGS(th)', 'ID = 250 µA', '2,0', '—', '4,0', 'V'],
      ['Açık direnç RDS(on)', 'VGS = 10 V, ID = 5,7 A', '—', '—', '0,20', 'Ω'],
      ['Açık direnç (5 V kapı)', 'VGS = 5 V, ID ≈ 1 A', '—', '≈ 0,3 – 1', '—', 'Ω'],
      ['Giriş kapasitesi Ciss', 'VDS = 25 V', '—', '330', '—', 'pF'],
      ['Gövde diyodu ileri gerilimi', 'IS = 9 A', '—', '—', '1,3', 'V'],
      ['Isıl direnç, eklem-ortam', 'soğutucusuz TO-220', '—', '62', '—', '°C/W'],
    ],
    package: [
      ['MOSFET kılıfı', 'TO-220, metal sırt savağa bağlı'],
      ['Kart boyutu', '≈ 33 × 24 mm'],
      ['Kontrol', '3 pinli 2,54 mm (SIG, VCC, GND)'],
      ['Güç / yük', '2 + 2 vidalı klemens (VIN, GND ve V+, V−)'],
    ],
    formulas: [
      { name: 'İletim kaybı', expr: 'P = I² · RDS(on)', note: 'PWM’de I yerine yükün etkin (RMS) akımı kullanılır.' },
      { name: 'Sıcaklık artışı', expr: 'ΔT = P · RθJA', note: 'Soğutucusuz TO-220’de RθJA ≈ 62 °C/W.' },
      { name: 'PWM ortalama gerilim', expr: 'Vort = D · VIN', note: 'D = analogWrite değeri / 255.' },
      { name: 'Kapı şarj süresi (kaba)', expr: 'τ ≈ Rkapı · Ciss', note: '1 kΩ · 330 pF ≈ 0,33 µs; Miller etkisiyle gerçek geçiş daha uzundur.' },
    ],
    example: {
      title: '12 V / 2 A LED şeridi 5 V PWM ile sürmek',
      given: ['Yük: 12 V LED şerit, 2 A', 'Kapı: Arduino 5 V PWM', 'IRF520’nin 5 V’ta açık direnci ≈ 0,25 Ω kabul edilirse (iyimser)'],
      steps: [
        'Tam parlaklıkta kayıp: P = 2² · 0,25 = 1 W.',
        'Soğutucusuz sıcaklık artışı: ΔT = 1 W · 62 °C/W = 62 °C → 25 °C ortamda eklem ≈ 87 °C (sıcak ama sınırda değil).',
        'Gerçek RDS(on) 5 V’ta daha yüksek olabilir; kart ısınırsa küçük bir soğutucu ekle.',
        'Mantık seviyeli IRLZ44N (VGS = 5 V’ta ≈ 0,025 Ω) ile kayıp: 2² · 0,025 = 0,1 W → neredeyse hiç ısınmaz.',
      ],
      result: '2 A yük IRF520 ile çalışır ama ≈ 1 W ısı üretir; 2 A üstü için IRLZ44N gibi mantık seviyeli MOSFET seç.',
    },
    code: {
      lang: 'cpp',
      title: 'Potansiyometreyle LED şerit parlaklığı',
      src: `const int SIG = 9;            // MOSFET modülünün SIG ucu (PWM pini)

void setup() {
  pinMode(SIG, OUTPUT);
}

void loop() {
  int pot = analogRead(A0);              // 0 – 1023
  int pwm = map(pot, 0, 1023, 0, 255);   // doluluk oranı
  analogWrite(SIG, pwm);                 // V− ucu bu oranla toprağa çekilir
  delay(20);
}`,
    },
    test: [
      'Güç kaynağını VIN/GND’ye, yükü V+/V−’ye bağla; SIG boşta iken yük kapalı olmalı (kapı–toprak direnci).',
      'SIG’i 5 V’a bağla: yük yanmalı; V− ile GND arasındaki gerilimi ölç (yük akımında birkaç yüz mV normal, 1 V üstü MOSFET’in tam açılmadığını gösterir).',
      'MOSFET sökülmüşse multimetre diyot kademesinde kaynak (+) → savak (−) yönünde ≈ 0,5 V gövde diyodu okunmalı; ters yönde açık olmalı.',
      'Savak–kaynak arası her iki yönde de 0 Ω ölçülüyorsa MOSFET kısa devre olmuştur.',
    ],
    trouble: [
      ['Yük tam parlak yanmıyor, MOSFET ısınıyor', '5 V kapı IRF520’yi tam açamıyor: IRLZ44N / IRL540N gibi mantık seviyeli MOSFET kullan ya da kapıyı 10 V ile süren bir transistör katı ekle.'],
      ['ESP32 / Pico ile hiç çalışmıyor', '3,3 V kapı eşiğin hemen üstünde: mantık seviyeli (VGS(th) < 2 V) MOSFET ya da sürücü transistör gerekir.'],
      ['Motor durunca MOSFET yandı', 'Bobinin ters EMF’i savakta yüksek gerilim sıçraması yaptı: motor uçlarına ters paralel Schottky diyot koy.'],
      ['Yük SIG bağlı değilken de hafif yanıyor', 'Kapı boşta ve kart üstü kapı–toprak direnci eksik: SIG ile GND arasına 10 kΩ ekle.'],
      ['Arduino GND bağlanmadan çalışmıyor', 'Kontrol sinyalinin referansı yok: Arduino GND’sini modülün GND ucuna bağla.'],
    ],
    equiv: [
      ['IRLZ44N / IRL540N modülü', 'Mantık seviyeli: 5 V (ve çoğu 3,3 V) kapıyla tam açılır, büyük akımda serin kalır.'],
      ['Çift MOSFET modülü (D4184 / AOD4184)', '15 A’e kadar, 3,3 – 5 V kapı, PWM’e uygun; LED şerit ve pompa için.'],
      ['TIP120 Darlington', 'Daha yavaş ve ≈ 1 – 2 V düşümlü; küçük akımlarda basit alternatif.'],
      ['Röle modülü', 'AC yük ya da galvanik yalıtım gerektiğinde; PWM yapamaz.'],
    ],
    sim: 'Simülatör modülü bir anahtar olarak çözer: VIN ile V+ ve iki toprak ucu 10 mΩ ile bağlıdır, SIG ucunda 10 kΩ’luk kapı–toprak direnci vardır. SIG’i süren pinin seviyesi ya da PWM doluluğu okunur; MOSFET açıkken V− ucu GNDP’ye 0,25 Ω’luk açık direnç üzerinden bağlanır (PWM’de anlık faz ya da doluluk oranıyla ağırlıklı). Kapı eşiği, 3,3 V kapıda iletmeme, MOSFET ısınması, gövde diyodu ve anahtarlama geçişleri modellenmez; VCC ucu kullanılmaz.',
  },
  rc522: {
    overview: [
      'RC522 modülü, NXP MFRC522 okuyucu entegresi ve karta basılmış bir anten bobininden oluşan 13,56 MHz RFID/NFC okuyucusudur. MIFARE Classic kartları, anahtarlıkları ve NTAG etiketlerini birkaç santimetreden okur; kapı kilidi, yoklama sistemi, ödünç alma takibi gibi projelerde kullanılır.',
      'Okuyucu anteni 13,56 MHz’lik bir manyetik alan üretir. Pasif kart bu alandan enerji toplar ve yükünü değiştirerek (yük modülasyonu) yanıt gönderir. İlk adımda kartın benzersiz kimliği (UID, genellikle 4 bayt) okunur; MIFARE Classic 1K kartta ayrıca 16 sektör × 4 bloktan oluşan 1 KB bellek vardır ve her sektör anahtarlarla (Crypto1) korunur.',
      'Entegre SPI, I2C ve UART arayüzlerini destekler; modül SPI’ye kablolanmıştır (en çok 10 Mbit/s). Besleme ve mantık seviyesi 3,3 V’tur: VCC’ye 5 V verilmemeli, 5 V’luk Arduino’nun SPI çıkışları için seviye dönüştürücü önerilir (birçok kişi doğrudan bağlar ama bu entegrenin sınırlarının dışındadır). UID kopyalanabilir; tek başına güvenli kimlik doğrulama sayılmaz.',
    ],
    specsMore: [
      ['Entegre', 'NXP MFRC522'],
      ['Desteklenen standart', 'ISO/IEC 14443 A (MIFARE Classic, Ultralight, NTAG)'],
      ['Haberleşme hızı (kart)', '106 kbit/s (848 kbit/s’e kadar)'],
      ['FIFO', '64 bayt'],
    ],
    absmax: [
      ['Besleme gerilimi (VDD)', '−0,5 … 4,0 V'],
      ['Giriş pin gerilimi', '−0,5 … VDD + 0,5 V'],
      ['Toplam güç kaybı', '200 mW'],
      ['Depolama sıcaklığı', '−55 … +150 °C'],
    ],
    elec: [
      ['Besleme gerilimi', 'çalışma', '2,5', '3,3', '3,6', 'V'],
      ['Akım (okuma, anten açık)', 'VDD = 3,3 V', '—', '≈ 13 – 26', '≈ 100', 'mA'],
      ['Akım (yumuşak güç kesme)', 'soft power-down', '—', '10', '—', 'µA'],
      ['SPI saat frekansı', '—', '—', '—', '10', 'MHz'],
      ['Okuma mesafesi', 'kredi kartı boyutu etiket', '—', '≈ 3', '≈ 5', 'cm'],
      ['Taşıyıcı frekans', '—', '—', '13,56', '—', 'MHz'],
    ],
    package: [
      ['Entegre kılıfı', 'HVQFN32 (5 × 5 mm)'],
      ['Kart boyutu', '≈ 60 × 40 mm (anten dahil)'],
      ['Konnektör', '8 pin, 2,54 mm (SDA, SCK, MOSI, MISO, IRQ, GND, RST, 3.3V)'],
      ['Birlikte gelen', 'Beyaz MIFARE kart + mavi anahtarlık (1K)'],
    ],
    formulas: [
      { name: 'UID’yi sayıya çevirme', expr: 'id = b0·2²⁴ + b1·2¹⁶ + b2·2⁸ + b3', note: '4 baytlık UID’yi tek bir unsigned long olarak karşılaştırmak için.' },
      { name: 'Seviye bölücü', expr: 'V3,3 = 5 V · R2 / (R1 + R2)', note: 'R1 = 1 kΩ, R2 = 2 kΩ → 3,33 V; SCK, MOSI, SDA ve RST hatlarına.' },
      { name: 'Bellek adresi', expr: 'blok = sektör · 4 + i   (i = 0 … 3)', note: 'Her sektörün 4. bloğu (sektör kuyruğu) anahtarları ve erişim bitlerini tutar.' },
    ],
    example: {
      title: '5 V Uno ile RC522’yi güvenli bağlamak',
      given: ['Arduino Uno: SPI çıkışları 5 V', 'RC522: 3,3 V mantık', 'Bölücü: 1 kΩ (seri) + 2 kΩ (toprağa)'],
      steps: [
        'Bölücü çıkışı: 5 · 2 / (1 + 2) ≈ 3,33 V → MFRC522 giriş sınırı (VDD + 0,5 = 3,8 V) içinde.',
        'Bölücü 13 (SCK), 11 (MOSI), 10 (SDA/SS) ve 9 (RST) hatlarına uygulanır.',
        'MISO doğrudan Uno’nun 12. pinine gider: 3,3 V, Uno’nun HIGH eşiği (≈ 3 V) üstündedir.',
        'Besleme Uno’nun 3V3 pininden: modül ≈ 13 – 26 mA çeker, Uno’nun 3,3 V regülatörü (≈ 150 mA) yeterlidir.',
      ],
      result: 'Bölücülerle tüm hatlar 3,3 V sınırında kalır; modül Uno’nun 3V3 pininden güvenle beslenir.',
    },
    code: {
      lang: 'cpp',
      title: 'Kart UID’sini okuyup yetkili kartla karşılaştırmak',
      src: `// RC522: SDA→10, SCK→13, MOSI→11, MISO→12, RST→9, 3.3V→3V3
MFRC522 rfid(10, 9);
const String YETKILI = "A35F1C0B";

void setup() {
  Serial.begin(9600);
  SPI.begin();
  rfid.PCD_Init();
  pinMode(7, OUTPUT);
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent()) return;
  if (!rfid.PICC_ReadCardSerial()) return;
  String id = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) id += "0";
    id += String(rfid.uid.uidByte[i], HEX);
  }
  id.toUpperCase();
  Serial.println(id);
  digitalWrite(7, id == YETKILI);   // yetkili kartta yeşil LED
  rfid.PICC_HaltA();                 // aynı kartı tekrar tekrar okuma
}`,
    },
    test: [
      'VCC (3.3V) – GND arasını ölç: 3,2 – 3,4 V olmalı; 5 V ise hemen ayır.',
      'PCD_DumpVersionToSerial() ile sürüm oku: 0x91 ya da 0x92 (klonlarda 0x12 ya da 0xB2) dönmeli; 0x00 ya da 0xFF kablo/SDA hatasıdır.',
      'Kartı antenin ortasına, 1 cm’den yaklaştır: UID seri monitörde görünmeli.',
      'Okuma mesafesi 1 cm’nin altına düştüyse anten bobini ya da besleme gürültüsü sorunludur; 3,3 V hattına 10 µF ekleyip tekrar dene.',
    ],
    trouble: [
      ['“Firmware Version: 0x0” ya da “Communication failure”', 'SPI kablolarında hata, SDA pini koddakiyle aynı değil ya da 3,3 V yok: pin eşlemesini ve beslemeyi kontrol et.'],
      ['Kart bazen okunuyor bazen okunmuyor', 'Gevşek breadboard teli ya da metal yüzey yakınlığı: antenin arkasında metal olmamalı, pin başlıklarını lehimle.'],
      ['Aynı kart sürekli tekrar okunuyor', 'PICC_HaltA() çağrılmıyor: okumadan sonra kartı durdur ve kısa bir bekleme ekle.'],
      ['Modül ısındı, artık çalışmıyor', 'VCC’ye 5 V verilmiş (sınır 4 V): modül büyük olasılıkla hasarlı, değiştir ve 3,3 V kullan.'],
      ['SD kartla birlikte çalışmıyor', 'İki SPI aygıtı aynı anda seçili: her birinin SS/CS pini ayrı olmalı, kullanılmayanın CS’si HIGH tutulmalı.'],
    ],
    equiv: [
      ['PN532 modülü', 'NFC okuma/yazma, telefonla eşler arası (P2P), I2C/SPI/UART; daha pahalı, daha yetenekli.'],
      ['RDM6300 (125 kHz)', 'EM4100 tipi eski kartlar; yalnız UID okur, UART çıkışlı, 5 V.'],
      ['PN5180', 'ISO 15693 (kütüphane kartları) dahil çok standart, daha uzun okuma mesafesi.'],
    ],
    sim: 'Simülatörde modül, 3.3V ucundan ≈ 13 mA çeken bir yüktür; besleme 3,8 V’u aşarsa uyarı verir. MFRC522 kütüphanesi, SDA ucu kodda verilen SS pinine bağlı ve en az 2,5 V ile beslenen modülü bulur; özelliklerden seçilen kartın UID’si PICC_IsNewCardPresent / PICC_ReadCardSerial ile okunur, PICC_HaltA aynı kartın tekrar okunmasını kart çekilene kadar engeller. Kart türü hep “MIFARE 1KB” döner. Kart belleği (blok okuma/yazma, kimlik doğrulama), okuma mesafesi, anten ve SPI zamanlaması modellenmez; RST ve IRQ uçları kullanılmaz.',
  },
  nrf24: {
    overview: [
      'nRF24L01+ modülü, Nordic Semiconductor’ın 2,4 GHz ISM bandında çalışan düşük güçlü telsiz alıcı-verici entegresini taşır. İki ya da daha fazla Arduino arasında kablosuz kumanda, uzaktan sensör ve robot telemetrisi için çok ucuz ve yaygın bir çözümdür. Standart sürümde PCB anten vardır (açık alanda ≈ 100 m); PA+LNA’lı ve harici antenli sürüm (nRF24L01+PA+LNA) yüzlerce metreye ulaşır.',
      'Entegre GFSK modülasyonuyla 250 kbit/s, 1 Mbit/s ya da 2 Mbit/s hava hızında çalışır ve 2400 – 2525 MHz arasında 1 MHz aralıklı 126 kanaldan birini kullanır. Donanımsal “Enhanced ShockBurst” protokolü paket başına adres, 1 – 32 bayt yük ve CRC ekler; alıcı paketi doğru alırsa otomatik onay (ACK) gönderir, verici onay gelmezse belirtilen sayıda yeniden dener. Alıcı aynı anda 6 farklı adresi (pipe) dinleyebilir.',
      'Mikrodenetleyiciyle SPI (en çok 10 MHz) ve iki ek uçla haberleşir: CE alım/gönderimi başlatır, CSN SPI seçme ucudur, IRQ kesme bildirir. Besleme kesinlikle 1,9 – 3,6 V olmalıdır, ama SPI ve kontrol girişleri 5 V’a dayanıklıdır; bu yüzden 5 V Arduino’ya seviye dönüştürücüsüz bağlanabilir. Gönderim anında kısa akım darbeleri çektiği için VCC–GND arasına 10 – 100 µF kondansatör koymak neredeyse zorunludur.',
    ],
    specsMore: [
      ['Kanal sayısı', '126 (2400 – 2525 MHz, 1 MHz adım)'],
      ['Çıkış gücü', '0 / −6 / −12 / −18 dBm (PA_MAX … PA_MIN)'],
      ['Alıcı adresleri (pipe)', '6 adet, 3 – 5 bayt adres'],
      ['Otomatik yeniden deneme', '0 – 15 kez, 250 – 4000 µs aralıkla'],
    ],
    absmax: [
      ['Besleme gerilimi (VDD)', '−0,3 … 3,6 V'],
      ['Giriş pin gerilimi', '−0,3 … 5,25 V (5 V’a dayanıklı)'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
      ['Depolama sıcaklığı', '−40 … +125 °C'],
    ],
    elec: [
      ['Besleme gerilimi', 'çalışma', '1,9', '3,0', '3,6', 'V'],
      ['Gönderim akımı', '0 dBm', '—', '11,3', '—', 'mA'],
      ['Alım akımı', '2 Mbit/s', '—', '13,5', '—', 'mA'],
      ['Bekleme akımı', 'Standby-I', '—', '26', '—', 'µA'],
      ['Güç kesik akımı', 'power-down', '—', '0,9', '—', 'µA'],
      ['Alıcı hassasiyeti', '250 kbit/s', '—', '−94', '—', 'dBm'],
      ['Alıcı hassasiyeti', '2 Mbit/s', '—', '−82', '—', 'dBm'],
    ],
    package: [
      ['Entegre kılıfı', 'QFN20 (4 × 4 mm)'],
      ['Kart boyutu', '≈ 29 × 15 mm (PCB antenli)'],
      ['Konnektör', '2 × 4 pin, 2,54 mm (breadboard’a doğrudan takılmaz)'],
      ['Anten', 'Kart üstü PCB anten ya da SMA (PA+LNA sürümü)'],
    ],
    formulas: [
      { name: 'Kanal frekansı', expr: 'f = 2400 MHz + kanal', note: 'Varsayılan kanal 76 → 2476 MHz; Wi-Fi’nin yoğun olduğu 1, 6, 11 kanallarından uzak dur.' },
      { name: 'Paket süresi', expr: 't = (8·(1 + A + L + C) + 9) / hız', note: 'A adres, L yük, C CRC bayt sayısı; 9 bit paket kontrol alanı.' },
      { name: 'Serbest uzay kaybı', expr: 'FSPL(dB) = 20·log10(d_km) + 20·log10(f_MHz) + 32,44', note: '2,4 GHz’de 100 m’de ≈ 80 dB.' },
    ],
    example: {
      title: '32 baytlık paketin havada kalma süresi',
      given: ['Hava hızı: 1 Mbit/s', 'Önsöz 1 bayt, adres 5 bayt, yük 32 bayt, CRC 2 bayt', 'Paket kontrol alanı 9 bit'],
      steps: [
        'Toplam bit: 8 + 40 + 9 + 256 + 16 = 329 bit.',
        'Süre: 329 bit / 1 Mbit/s = 329 µs.',
        'Vericinin hazırlanma süresi (≈ 130 µs) eklenince ≈ 460 µs; ACK paketi de ≈ 130 + 97 µs sürer.',
        'Kabaca paket başına ≈ 0,7 ms → saniyede birkaç yüz paket gönderilebilir.',
      ],
      result: '32 baytlık paket havada ≈ 0,33 ms kalır; onaylı gönderimle saniyede ≈ 1000’e yakın paket mümkündür.',
    },
    code: {
      lang: 'cpp',
      title: 'Joystick değerini kablosuz gönderen verici',
      src: `// nRF24L01: CE→9, CSN→10, SCK→13, MOSI→11, MISO→12, VCC→3V3
RF24 radio(9, 10);
const byte adres[6] = "ROBOT";

void setup() {
  Serial.begin(9600);
  radio.begin();
  radio.setChannel(100);           // Wi-Fi'den uzak kanal
  radio.openWritingPipe(adres);
  radio.setPALevel(RF24_PA_LOW);
  radio.stopListening();           // verici kipi
}

void loop() {
  int x = analogRead(A0);
  bool ok = radio.write(&x, sizeof(x));
  Serial.println(ok ? "gonderildi" : "ACK yok");
  delay(50);
}`,
    },
    test: [
      'VCC – GND arasını ölç: 3,0 – 3,6 V olmalı; 3,3 V hattına 10 µF (tercihen 100 µF) kondansatör ekle.',
      'radio.begin() sonrası isChipConnected() 1 dönmeli ve printDetails() çıktısında RF_CH ayarladığın kanal görünmeli.',
      'İki modülü 1 m arayla aynı kanal ve adresle çalıştır: write() true dönüyorsa ACK alınıyordur.',
      'Mesafeyi artırırken ACK oranını izle; birkaç metrede kopuyorsa besleme gürültüsü ya da PA ayarı sorunludur (PA_LOW ile dene).',
    ],
    trouble: [
      ['write() hep false dönüyor', 'Alıcı dinlemiyor (startListening yok), adres/kanal farklı ya da hava hızları uyuşmuyor; iki tarafta aynı ayarları kullan.'],
      ['Yakında çalışıyor, birkaç metrede kopuyor', 'Gönderim darbesinde 3,3 V çöküyor: VCC’ye 10 – 100 µF koy, Uno’nun 3V3 pini yerine ayrı bir 3,3 V regülatör (AMS1117) kullan.'],
      ['isChipConnected() 0 dönüyor', 'CE/CSN pinleri koddakinden farklı, MISO/MOSI yer değiştirmiş ya da modül 5 V ile beslenip yanmış.'],
      ['Veriler bozuk geliyor', 'Verici ve alıcıda farklı veri tipi/boyutu (int 2 bayt Uno’da, 4 bayt ESP32’de): sabit boyutlu türler (int16_t) ya da struct kullan.'],
      ['Wi-Fi açıkken paket kaybı artıyor', 'Kanal çakışması: setChannel(100 – 125) ile Wi-Fi bandının üstüne çık.'],
    ],
    equiv: [
      ['nRF24L01+PA+LNA', 'Aynı entegre + güç yükselteci ve harici anten: ≈ 500 – 1000 m, daha çok akım çeker.'],
      ['HC-12 (433 MHz)', 'UART üzerinden saydam seri bağlantı, 1 km’ye kadar; çok daha düşük hız.'],
      ['ESP-NOW (ESP32)', 'Ek modül gerektirmez; ESP32’ler arası 250 bayt paket, Wi-Fi ile aynı bantta.'],
      ['LoRa (SX1276)', 'Kilometrelerce menzil, çok düşük hız; uzak sensör ağları için.'],
    ],
    sim: 'Simülatörde modül VCC’den ≈ 12 mA çeken bir yüktür; besleme 3,8 V’u aşarsa uyarı verir. RF24 kütüphanesi, CE ucu koddaki CE pinine bağlı ve en az 1,9 V ile beslenen modülü bulur. Aynı devredeki tüm kartların modülleri ortak bir “hava” paylaşır: write(), aynı kanalı dinleyen (startListening) ve yazma adresini openReadingPipe ile açmış alıcılara paketi kopyalar, en az bir alıcı varsa ACK (true) döner; alıcının kuyruğu 3 paketle sınırlıdır (donanım FIFO’su gibi). Mesafe, güç seviyesi (setPALevel), hava hızı, paket kaybı, girişim ve yeniden deneme modellenmez; IRQ ucu kullanılmaz.',
  },
  ds3231: {
    overview: [
      'DS3231, Analog Devices’ın (eski Maxim) sıcaklık telafili kristal osilatörlü (TCXO) gerçek zaman saati entegresidir. Saniye, dakika, saat, gün, tarih, ay ve yılı (2100’e kadar artık yıl düzeltmeli) tutar; ana besleme kesilince CR2032 pile geçerek saymayı sürdürür. Zaman damgalı veri kaydı, alarm saati, zamanlı sulama ve kayıt cihazlarında kullanılır.',
      'Ucuz DS1307’den farkı, 32,768 kHz kristalin entegrenin içinde olması ve her 64 saniyede bir ölçülen sıcaklığa göre kristal yük kapasitesinin ayarlanmasıdır. Böylece 0 – 40 °C arasında ±2 ppm (yılda ≈ 1 dakika) doğruluk sağlanır. Entegrede ayrıca 0,25 °C çözünürlüklü bir sıcaklık sensörü, iki programlanabilir alarm, kare dalga/kesme çıkışı (SQW/INT) ve 32 kHz çıkışı vardır.',
      'Yaygın ZS-042 modülünde DS3231SN’nin yanında 4 KB’lık AT24C32 EEPROM (I2C 0x57), I2C pull-up dirençleri ve pil yuvası bulunur. Bu karttaki “şarj devresi” (200 Ω + diyot) şarj edilemeyen CR2032 pili 5 V beslemede zorlar; CR2032 kullanılıyorsa diyot ya da direncin sökülmesi önerilir.',
    ],
    specsMore: [
      ['Doğruluk (0 – 40 °C)', '±2 ppm (≈ ±63 s/yıl)'],
      ['Doğruluk (−40 – 85 °C)', '±3,5 ppm'],
      ['Sıcaklık sensörü', '0,25 °C çözünürlük, ±3 °C doğruluk'],
      ['Ek bellek (ZS-042)', 'AT24C32 EEPROM, 4 KB, I2C 0x57'],
    ],
    absmax: [
      ['VCC ve VBAT gerilimi', '−0,3 … 6,0 V'],
      ['Giriş pin gerilimi', '−0,3 … VCC + 0,3 V'],
      ['Çalışma sıcaklığı', '−40 … +85 °C (endüstriyel sürüm)'],
      ['Depolama sıcaklığı', '−40 … +85 °C'],
    ],
    elec: [
      ['Besleme gerilimi (VCC)', 'çalışma', '2,3', '3,3', '5,5', 'V'],
      ['Pil gerilimi (VBAT)', 'çalışma', '2,3', '3,0', '5,5', 'V'],
      ['Etkin akım (VCC)', 'I2C haberleşirken, 5 V', '—', '—', '200', 'µA'],
      ['Bekleme akımı (VCC)', 'I2C boşta, 3,3 V', '—', '≈ 110', '—', 'µA'],
      ['Pil akımı (zaman tutma)', 'VBAT = 3 V, EOSC açık', '—', '0,84', '3,0', 'µA'],
      ['I2C hızı', 'hızlı kip', '—', '—', '400', 'kHz'],
    ],
    package: [
      ['Entegre kılıfı', 'SO-16 (DS3231SN) ya da SO-8 (DS3231M, MEMS rezonatörlü)'],
      ['Modül (ZS-042)', '≈ 38 × 22 × 14 mm, pil yuvası arkada'],
      ['Konnektör', '6 pin (32K, SQW, SCL, SDA, VCC, GND) + 4 pin I2C geçiş'],
      ['Pil', 'CR2032 (ya da şarj edilebilir LIR2032)'],
    ],
    formulas: [
      { name: 'Sapma (drift)', expr: 'Δt = ppm · 10⁻⁶ · t', note: '±2 ppm ile bir yılda (31 536 000 s) ≈ ±63 s.' },
      { name: 'Pil ömrü', expr: 't = C / Ipil', note: 'CR2032 ≈ 220 mAh; pilin kendi kendine boşalması ömrü ≈ 8 – 10 yılla sınırlar.' },
      { name: 'Unix zamanı', expr: 'unix = gün sayısı · 86400 + sa · 3600 + dk · 60 + sn', note: 'DateTime.unixtime() hazır verir; iki olay arasındaki süre farkla bulunur.' },
      { name: 'BCD kodlama', expr: 'kayıt = (onlar << 4) | birler', note: 'Entegre değerleri BCD tutar: 45 dakika → 0x45; kütüphane bunu otomatik çevirir.' },
    ],
    example: {
      title: 'Saat doğruluğu ve pil ömrü hesabı',
      given: ['Doğruluk: ±2 ppm', 'Pil: CR2032, ≈ 220 mAh', 'Zaman tutma akımı: en kötü 3 µA'],
      steps: [
        'Yıllık sapma: 2 · 10⁻⁶ · 31 536 000 s ≈ 63 s → yılda en çok ≈ 1 dakika.',
        'Pil ömrü (yalnız saat): 220 mAh / 0,003 mA ≈ 73 333 saat.',
        '73 333 / 8760 ≈ 8,4 yıl; pratikte pilin kendi kendine boşalması da benzer bir sınır koyar.',
        'Karşılaştırma: ±20 ppm’lik DS1307 kristali yılda ≈ 10 dakika sapabilir.',
      ],
      result: 'DS3231 yılda ≈ 1 dakikadan az sapar, CR2032 ile ≈ 8 yıl zaman tutar.',
    },
    code: {
      lang: 'cpp',
      title: 'Saati ayarlayıp her saniye saat ve sıcaklık yazdırmak',
      src: `// DS3231: SDA→A4, SCL→A5, VCC→5V, GND→GND
RTC_DS3231 rtc;

void setup() {
  Serial.begin(9600);
  if (!rtc.begin()) Serial.println("RTC bulunamadi!");
  // bir kez çalıştır, sonra satırı yorum yap:
  // rtc.adjust(DateTime(2026, 1, 1, 9, 0, 0));
}

void loop() {
  DateTime t = rtc.now();
  Serial.print(t.hour()); Serial.print(':');
  Serial.print(t.minute()); Serial.print(':');
  Serial.print(t.second()); Serial.print("  ");
  Serial.print(rtc.getTemperature()); Serial.println(" C");
  delay(1000);
}`,
    },
    test: [
      'I2C tarayıcı çalıştır: ZS-042 modülünde 0x68 (DS3231) ve 0x57 (EEPROM) görünmeli.',
      'Pil gerilimini ölç: CR2032 için 2,8 – 3,2 V olmalı; 2,5 V’un altındaysa değiştir.',
      'Saati ayarla, kartın beslemesini 1 dakika kes ve geri ver: saat kesinti boyunca saymaya devam etmiş olmalı.',
      'SQW ucunu kütüphaneyle 1 Hz’e ayarlayıp multimetrenin frekans kademesiyle ya da bir LED ile gözle.',
    ],
    trouble: [
      ['Tarih 2165.165.165 gibi anlamsız değerler', 'Modül I2C hattında yok: SDA/SCL’nin yerini, beslemeyi ve ortak toprağı kontrol et.'],
      ['Elektrik gidince saat sıfırlanıyor', 'Pil bitmiş ya da takılı değil; pil yuvası temasını ve pil gerilimini ölç.'],
      ['CR2032 pil şişti / çabuk bitti', 'ZS-042’nin şarj devresi pili zorluyor: karttaki 200 Ω direnci ya da diyotu sök veya LIR2032 kullan.'],
      ['Saat her açılışta aynı tarihe dönüyor', 'rtc.adjust() setup’ta her seferinde çalışıyor: saati bir kez ayarla ve satırı yorum yap ya da lostPower() ile koşula bağla.'],
      ['Sıcaklık okuması ortamdan yüksek', 'Sensör entegrenin içindedir ve 64 s’de bir güncellenir; yakındaki regülatör ısısından etkilenir — ortam termometresi olarak kullanma.'],
    ],
    equiv: [
      ['DS1307', 'Harici kristalli, ±20 ppm ve üstü (ayda ≈ 1 dk sapma), 5 V; daha ucuz, 56 bayt RAM.'],
      ['PCF8563', 'Çok düşük akım (≈ 0,25 µA), 1,0 – 5,5 V; harici kristal, doğruluğu kristale bağlı.'],
      ['DS3231M', 'MEMS rezonatörlü, ±5 ppm; SO-8 kılıf, darbeye daha dayanıklı.'],
      ['ESP32 + NTP', 'İnternet varsa saati ağdan alır; kesintisiz zaman için yine RTC gerekebilir.'],
    ],
    sim: 'Simülatörde modül ≈ 0,2 mA çeken bir yüktür. RTClib uyumlu RTC_DS3231 (ve RTC_DS1307) sınıfı, I2C hattı karta bağlı ve beslenen modülü bulur; saat, özelliklerde seçilen başlangıçtan (bilgisayar saati ya da hazır tarih) itibaren simülasyon zamanıyla ilerler, adjust() ile değiştirilebilir. getTemperature() ortam sıcaklığı ayarını 0,25 °C adımla döndürür. Modül yoksa I2C’den 0xFF okunmuş gibi anlamsız bir tarih gelir. Kristal sapması, pil yedeği (lostPower hep 0 döner), alarmlar, SQW/32K çıkışları ve EEPROM modellenmez.',
  },
  sdcard: {
    overview: [
      'SD kart modülü, microSD karta SPI üzerinden dosya yazıp okumayı sağlayan basit bir arayüz kartıdır. Veri kaydedici (datalogger), ayar dosyası okuma, ses ve görüntü dosyası oynatma gibi işlerde kullanılır. Kartın kendisi 3,3 V ile çalışır; modül üzerindeki AMS1117-3.3 regülatör ve 74LVC125A seviye dönüştürücü sayesinde 5 V’luk Arduino’ya doğrudan bağlanır.',
      'SD kartlar açılışta kendi yerel SD arayüzüyle başlar; CS LOW iken gönderilen CMD0 komutuyla SPI kipine geçer. Bundan sonra veri 512 baytlık bloklar hâlinde okunur ve yazılır. Arduino SD kütüphanesi bu blokların üzerine FAT16/FAT32 dosya sistemini kurar: dosya açma, ekleme, okuma, silme işlemleri bu katmanda yapılır. Dosya adları 8.3 biçimindedir (en çok 8 karakter ad, 3 karakter uzantı).',
      'Kart yazma sırasında kısa süreli 50 – 100 mA akım darbeleri çeker ve dahili silme/yazma işlemleri birkaç yüz milisaniyeye kadar gecikebilir. Bu yüzden besleme sağlam olmalı, her yazmadan sonra dosya close() ya da flush() ile kapatılmalı ve kart yazma sırasında çıkarılmamalıdır. 32 GB’a kadar SDHC kartlar FAT32 ile biçimlendirilerek kullanılır; SDXC (64 GB ve üstü) kartlar exFAT ile geldiği için yeniden biçimlendirilmelidir.',
    ],
    specsMore: [
      ['Desteklenen kart', 'microSD (SDSC ≤ 2 GB), microSDHC (≤ 32 GB)'],
      ['Dosya sistemi', 'FAT16 / FAT32, 8.3 dosya adı (SD kütüphanesi)'],
      ['Blok boyutu', '512 bayt'],
      ['Kart üstü parçalar', 'AMS1117-3.3 regülatör, 74LVC125A tampon'],
    ],
    absmax: [
      ['Modül besleme (VCC)', '≈ 4,5 – 5,5 V (regülatörlü sürüm); 3,3 V’luk sürümde 3,6 V'],
      ['Kart besleme gerilimi', '3,6 V (SD standardı; kart üstü regülatör sağlar)'],
      ['SPI giriş gerilimi', '5,5 V (74LVC125A girişleri 5 V’a dayanıklı)'],
      ['Çalışma sıcaklığı', '−25 … +85 °C (kart sınıfına bağlı)'],
    ],
    elec: [
      ['Besleme gerilimi', 'VCC', '4,5', '5,0', '5,5', 'V'],
      ['Akım (boşta)', 'kart takılı', '—', '≈ 1 – 5', '—', 'mA'],
      ['Akım (yazma)', 'tepe değer', '—', '≈ 50', '100', 'mA'],
      ['SPI saat (SD standardı)', '—', '—', '—', '25', 'MHz'],
      ['SPI saat (Uno, SD kütüphanesi)', '—', '—', '4', '8', 'MHz'],
      ['Yazma gecikmesi', 'blok silme/programlama', '—', '≈ 1 – 10', '≈ 250', 'ms'],
    ],
    package: [
      ['Kart boyutu', '≈ 42 × 24 mm'],
      ['Kart yuvası', 'Push-push microSD yuvası'],
      ['Konnektör', '6 pin, 2,54 mm (GND, VCC, MISO, MOSI, SCK, CS)'],
      ['Montaj', '4 × Ø2,2 mm delik'],
    ],
    formulas: [
      { name: 'Günlük veri miktarı', expr: 'B = satır uzunluğu · (86400 / kayıt aralığı)', note: 'Saniyede bir 16 baytlık satır → ≈ 1,32 MB/gün.' },
      { name: 'Kart doluluk süresi', expr: 't = kapasite / B', note: 'FAT32’de tek dosya en çok 4 GB olabilir.' },
      { name: 'Seviye dönüştürme', expr: 'VOH(tampon) ≈ 3,3 V   ·   VIH(kart) ≥ 0,625 · VDD', note: '74LVC125A 3,3 V’tan beslenir, 5 V girişleri 3,3 V’a çevirir.' },
    ],
    example: {
      title: 'Saniyede bir kayıt yapan veri kaydedicinin kart ömrü',
      given: ['Satır: "123456789,1023\\r\\n" ≈ 16 bayt', 'Kayıt aralığı: 1 s', 'Kart: 8 GB microSDHC (FAT32)'],
      steps: [
        'Günlük veri: 16 · 86 400 = 1 382 400 bayt ≈ 1,32 MB.',
        'Kartın dolma süresi: 8 · 10⁹ / 1 382 400 ≈ 5787 gün ≈ 15,9 yıl.',
        'FAT32’nin 4 GB dosya sınırına tek dosyayla ≈ 8,5 yılda ulaşılır; günlük dosya açmak daha güvenlidir.',
        'Yazma başına ≈ 50 mA, ≈ 10 ms → ortalama akıma katkısı ≈ 0,5 mA; besleme açısından sorun yok.',
      ],
      result: '8 GB kart yıllarca yeter; pratik sınır dosya boyutu ve güç kesintisinde veri kaybıdır, her satırdan sonra close() yap.',
    },
    code: {
      lang: 'cpp',
      title: 'A0 değerini zaman damgasıyla CSV dosyasına eklemek',
      src: `// SD modülü: CS→4, SCK→13, MOSI→11, MISO→12, VCC→5V
const int CS = 4;

void setup() {
  Serial.begin(9600);
  if (!SD.begin(CS)) {
    Serial.println("SD kart baslatilamadi");
    while (true) { }
  }
}

void loop() {
  File f = SD.open("log.csv", FILE_WRITE);   // dosya yoksa oluşturur, sona ekler
  if (f) {
    f.print(millis());
    f.print(",");
    f.println(analogRead(A0));
    f.close();                                 // veriyi karta kesin olarak yaz
  }
  delay(1000);
}`,
    },
    test: [
      'Kartı bilgisayarda FAT32 olarak biçimlendir (32 GB’a kadar), bir deneme dosyası koyup modüle tak.',
      'VCC – GND arasını ölç (5 V) ve kart yuvasının yanındaki 3,3 V regülatör çıkışını kontrol et.',
      'SD kütüphanesinin CardInfo örneğiyle kart türünü ve bölümü oku; “initialization failed” varsa kablo ya da CS pini yanlıştır.',
      'Birkaç satır yazdıktan sonra kartı bilgisayarda aç: dosya ve satırlar eksiksiz görünmeli.',
    ],
    trouble: [
      ['SD.begin() başarısız', 'CS pini koddakinden farklı, kart FAT32 değil, MISO/MOSI ters ya da kart takılı değil; CS pinini ve biçimlendirmeyi kontrol et.'],
      ['Dosya oluşuyor ama içi boş', 'close() ya da flush() çağrılmadan güç kesildi; her yazmadan sonra dosyayı kapat.'],
      ['Uzun dosya adı açılmıyor', 'SD kütüphanesi 8.3 adlarını destekler: "sicaklik_verisi.csv" yerine "SICAK.CSV" kullan.'],
      ['RFID ya da Ethernet ile birlikte çalışmıyor', 'Paylaşılan SPI hattında birden çok CS LOW kalıyor ya da bir modülün MISO’su hattı serbest bırakmıyor; her aygıtın CS’sini ayrı pinle sür.'],
      ['Rastgele resetler, yazma hataları', 'Yazma akımı darbeleri beslemeyi düşürüyor: VCC–GND’ye 47 – 100 µF ekle, uzun kabloları kısalt.'],
    ],
    equiv: [
      ['3,3 V’luk SD modülü (regülatörsüz)', 'ESP32 / Pico gibi 3,3 V kartlar için; daha az parça ve akım.'],
      ['SdFat kütüphanesi', 'Aynı donanımla daha hızlı erişim, uzun dosya adı ve exFAT desteği (gerçek kartta).'],
      ['Harici SPI flash (W25Q32)', 'Lehimli, çıkarılamaz 4 MB bellek; titreşimli ortamda daha güvenilir.'],
      ['EEPROM (AT24C32)', 'Birkaç KB ayar/sayaç için; dosya sistemi gerekmez.'],
    ],
    sim: 'Simülatörde modül VCC’den boşta ≈ 2 mA, yazma sırasında ≈ 60 mA çeker. SD kütüphanesi, CS ucu SD.begin()’e verilen pine bağlı ve en az 3 V ile beslenen modülü bulur; kart “çıkarılmış” ise begin() başarısız olur. Dosyalar modülün özelliklerinde saklanır (devreyle birlikte kaydedilir, panelden indirilebilir); FILE_WRITE sona ekler, okuma, seek, size, exists ve remove desteklenir. Her dosya 200 KB ile sınırlıdır. Dosya adı uzunluğu (8.3) denetlenmez; FAT biçimi, blok gecikmesi, kart kapasitesi ve güç kesintisinde veri kaybı modellenmez.',
  },
  sw420: {
    overview: [
      'SW-420 titreşim sensörü modülü, normalde kapalı (NC) yaylı bir titreşim anahtarı ile LM393 karşılaştırıcıdan oluşan basit bir darbe/sarsıntı algılayıcıdır. Hırsız alarmı, kapı vurma algılama, makine çalışıyor mu izleme ve deprem deneyleri için kullanılır. Ölçüm değil, yalnızca “sarsıntı var / yok” bilgisini verir.',
      'SW-420 anahtarının içinde iki kontak arasında duran küçük bir yay vardır. Durgun hâlde kontak kapalıdır; titreşimde yay kısa süreler için kontaktan ayrılır. Anahtar, kart üstü dirençle bir gerilim bölücü oluşturur; LM393 bu noktayı trimpotla ayarlanan eşikle karşılaştırır ve titreşim sırasında DO çıkışını HIGH yapar, kart üstündeki LED de durumu gösterir.',
      'Titreşim darbeleri genellikle birkaç milisaniyeliktir ve sarsıntı boyunca art arda gelir. Bu yüzden DO ucu ya sık sık okunmalı ya da kesme (attachInterrupt) ile sayılmalıdır; belirli bir zaman penceresindeki darbe sayısı sarsıntının şiddeti hakkında kaba bir fikir verir. Trimpot hassasiyeti, yani hangi büyüklükteki kopmaların çıkışa yansıyacağını ayarlar.',
    ],
    specsMore: [
      ['Anahtar', 'SW-420, normalde kapalı yaylı titreşim anahtarı'],
      ['Karşılaştırıcı', 'LM393 (açık kollektör + kart üstü pull-up)'],
      ['Çıkış', 'Durgun: LOW · titreşim: HIGH darbeleri'],
      ['Göstergeler', 'Güç LED’i + DO LED’i'],
    ],
    absmax: [
      ['Besleme gerilimi (VCC)', '≈ 5,5 V (modül) · LM393 entegresi 36 V’a dayanır'],
      ['DO çıkış akımı', '≈ 16 mA (LM393 çıkış akımı sınırı)'],
      ['Mekanik darbe', 'Düşürme ve sert vuruş yay ayarını kalıcı bozabilir'],
      ['Çalışma sıcaklığı', '≈ −10 … +70 °C'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '3,3', '5,0', '5,5', 'V'],
      ['Besleme akımı', 'VCC = 5 V', '—', '≈ 4', '≈ 15', 'mA'],
      ['DO LOW gerilimi', 'Isink = 4 mA', '—', '0,2', '0,4', 'V'],
      ['DO darbe süresi', 'tipik sarsıntı', '—', '≈ 1 – 20', '—', 'ms'],
    ],
    package: [
      ['Kart boyutu', '≈ 32 × 14 mm'],
      ['Konnektör', '3 pin, 2,54 mm (VCC, GND, DO)'],
      ['Montaj', '1 × Ø3 mm delik — sert yüzeye vidalanmalı'],
    ],
    formulas: [
      { name: 'Yoklamayla yakalama olasılığı', expr: 'p ≈ tdarbe / tdöngü', note: '2 ms’lik darbe, 50 ms’lik döngüde ≈ %4 olasılıkla görülür → kesme kullan.' },
      { name: 'Sarsıntı şiddeti (kaba)', expr: 'şiddet ≈ darbe sayısı / pencere süresi', note: 'Pencere ör. 500 ms; eşik deneyle seçilir.' },
      { name: 'Karşılaştırıcı eşiği', expr: 'Veşik = VCC · Ralt / (Rüst + Ralt)', note: 'Trimpotun orta ucu bu gerilimi belirler.' },
    ],
    example: {
      title: 'Kısa titreşim darbelerini kaçırmamak',
      given: ['Darbe süresi: ≈ 2 ms', 'loop() içinde delay(50) var', 'Pencere: 500 ms içinde ≥ 5 darbe = alarm'],
      steps: [
        'Yoklamayla bir darbeyi görme olasılığı: 2 / 50 = 0,04 → yalnızca ≈ %4.',
        'Kesme ile her yükselen kenar sayılır; döngü gecikmesi önemsizleşir.',
        'Her 500 ms’de sayaç okunup sıfırlanır; 5 ve üstü darbe gerçek sarsıntı, 1 – 2 darbe tek tıklama sayılır.',
      ],
      result: 'Kesmeyle sayım ve 500 ms’lik pencere, kısa darbeleri kaçırmadan yanlış alarmları ayıklar.',
    },
    code: {
      lang: 'cpp',
      title: 'Kesmeyle darbe sayan sarsıntı alarmı',
      src: `// SW-420: DO → 2, buzzer → 8
volatile int darbe = 0;

void say() { darbe++; }

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);
  pinMode(8, OUTPUT);
  attachInterrupt(digitalPinToInterrupt(2), say, RISING);
}

void loop() {
  delay(500);
  noInterrupts(); int n = darbe; darbe = 0; interrupts();
  Serial.println(n);
  if (n >= 5) tone(8, 2500, 300);   // güçlü sarsıntı
}`,
    },
    test: [
      'Modülü besle: güç LED’i yanmalı, durgun hâlde DO LED’i sönük ve DO ≈ 0 V olmalı.',
      'Modüle parmakla vur ya da masayı sars: DO LED’i titremeli, DO ucu kısa HIGH darbeleri vermeli.',
      'Trimpotu çevirerek hassasiyeti ayarla; çok hassasta LED sürekli yanar, çok kabada hiç yanmaz.',
      'Sökülmüş SW-420 anahtarı multimetrenin süreklilik kademesinde durgunken kapalı (bip) olmalı.',
    ],
    trouble: [
      ['DO LED’i sürekli yanıyor', 'Trimpot aşırı hassas ya da modül eğik monte edilmiş (anahtar açık kalıyor): trimpotu geri çevir, modülü düz ve sert yüzeye vidala.'],
      ['Hiç tetiklenmiyor', 'Hassasiyet çok düşük ya da modül yumuşak bir yüzeye (köpük, kablo) asılı, titreşim iletilmiyor: sert yüzeye sabitle.'],
      ['Seri monitörde sarsıntılar kaçıyor', 'digitalRead ile seyrek yoklama: attachInterrupt kullan ya da delay’leri kaldır.'],
      ['Tek bir vuruş onlarca alarm üretiyor', 'Darbe dizisi tek tek sayılıyor: zaman penceresi ve eşik kullan ya da alarmdan sonra kısa bir bekleme süresi ekle.'],
    ],
    equiv: [
      ['801S titreşim sensörü', 'Daha hassas, analog çıkışlı; hafif titreşimleri de algılar.'],
      ['Piezo disk + direnç', 'Darbe şiddetiyle orantılı gerilim üretir (analog); kapı vurma ve davul pedi.'],
      ['MPU6050 / ADXL345 ivmeölçer', 'Titreşimi g cinsinden ölçer, frekans analizi yapılabilir; daha karmaşık.'],
      ['SW-18010P', 'Yay tipi, normalde açık anahtar; çok yönlü titreşim algılama.'],
    ],
    sim: 'Simülatörde modül VCC’den ≈ 4 mA çeken bir yüktür ve DO ucu bir dijital çıkış olarak 100 Ω üzerinden VCC’ye (titreşim var) ya da GND’ye (durgun) bağlanır. Titreşim, özelliklerdeki Salla düğmesiyle ya da telefonun hareket sensörüyle açılıp kapanır; titreşim sürdükçe DO kesintisiz HIGH kalır. Gerçek sensördeki kısa darbe dizisi, trimpot eşiği, titreşim şiddeti ve yönü modellenmez.',
  },
  qmc5883: {
    overview: [
      'QMC5883L, QST firmasının 3 eksenli manyetorezistif manyetometresidir; GY-271 adıyla satılan pusula modüllerinin çoğunda bulunur. Dünya’nın manyetik alanının X, Y ve Z bileşenlerini 16 bit çözünürlükle ölçer; robotlarda, drone’larda ve dijital pusulalarda yön (azimut) bulmak için kullanılır.',
      'Algılayıcı, manyetik alanla direnci değişen anizotropik manyetorezistif (AMR) köprülerden oluşur; entegre içindeki yükselteç ve 16 bitlik ADC bu değişimi sayıya çevirir. Ölçüm aralığı ±2 ya da ±8 gauss, veri hızı 10 – 200 Hz arasında seçilebilir. Dünya’nın alanı Türkiye’de ≈ 0,5 gauss’tur ve yatay bileşeni ≈ 0,25 – 0,3 gauss kadardır; yön, yatay bileşenlerden atan2(Y, X) ile hesaplanır.',
      'Dikkat: Eski GY-271 modüllerinde Honeywell HMC5883L (I2C 0x1E) vardı; bugünkü modüllerin çoğunda adresi 0x0D olan QMC5883L bulunur ve kayıt haritası farklıdır, bu yüzden HMC5883L kütüphanesi çalışmaz. Modül eğik tutulursa ya da yakında mıknatıs, motor veya demir parça varsa ölçüm bozulur; kalibrasyon (sert ve yumuşak demir düzeltmesi) ve gerekirse ivmeölçerle eğim telafisi gerekir.',
    ],
    specsMore: [
      ['Algılayıcı tipi', 'AMR (anizotropik manyetorezistif), 3 eksen'],
      ['Hassasiyet', '12 000 LSB/G (±2 G) · 3000 LSB/G (±8 G)'],
      ['Veri hızı', '10 / 50 / 100 / 200 Hz'],
      ['Yön doğruluğu', '≈ 1 – 2° (kalibrasyondan sonra, yatay)'],
    ],
    absmax: [
      ['Besleme gerilimi (entegre VDD)', '−0,3 … 3,6 V (GY-271’deki regülatör sayesinde VCC 5 V olabilir)'],
      ['I/O gerilimi', '−0,3 … VDD + 0,3 V'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
      ['Güçlü mıknatısa maruz kalma', 'Algılayıcıyı mıknatıslayıp kaymaya yol açabilir (yeniden kalibre et)'],
    ],
    elec: [
      ['Besleme gerilimi (VDD)', 'entegre', '2,16', '3,3', '3,6', 'V'],
      ['Ölçüm aralığı', 'RNG ayarı', '±2', '—', '±8', 'G'],
      ['Ortalama akım', 'ODR = 10 Hz', '—', '≈ 75', '—', 'µA'],
      ['Bekleme akımı', 'standby', '—', '≈ 3', '—', 'µA'],
      ['I2C hızı', '—', '—', '—', '400', 'kHz'],
      ['Gürültü', '±2 G, OSR = 512', '—', '≈ 2', '—', 'mG'],
    ],
    package: [
      ['Entegre kılıfı', 'LGA-16, 3 × 3 × 0,9 mm'],
      ['Modül (GY-271)', '≈ 18 × 14 mm, 3,3 V regülatörlü'],
      ['Konnektör', '5 pin, 2,54 mm (VCC, GND, SCL, SDA, DRDY)'],
      ['Eksen işareti', 'Kart üstünde X ve Y okları basılıdır'],
    ],
    formulas: [
      { name: 'Yön açısı (azimut)', expr: 'θ = atan2(Y, X) · 180 / π   (θ < 0 ise + 360)', note: 'Kart yatay tutulmalı; X oku kuzeyi gösterince 0°.' },
      { name: 'Gerçek kuzey', expr: 'θgerçek = θmanyetik + sapma (deklinasyon)', note: 'Ankara’da sapma doğuya doğru ≈ +6°.' },
      { name: 'Sert demir düzeltmesi', expr: 'Xd = X − (Xmax + Xmin) / 2', note: 'Sensörü bütün yönlerde döndürüp en büyük ve en küçük değerleri kaydet.' },
      { name: 'Alan büyüklüğü', expr: 'B = √(X² + Y² + Z²) / hassasiyet', note: '±2 G’de hassasiyet 12 000 LSB/G.' },
    ],
    example: {
      title: 'Ham X, Y değerlerinden yön bulmak',
      given: ['Okunan değerler: X = −600, Y = 1039 (kalibre)', 'Manyetik sapma: ≈ +6° (doğu)'],
      steps: [
        'θ = atan2(1039, −600) · 180 / π ≈ 120,0°.',
        'Açı pozitif olduğu için 360 eklemeye gerek yok: manyetik yön ≈ 120° (güneydoğu).',
        'Gerçek kuzeye göre: 120 + 6 ≈ 126°.',
      ],
      result: 'Robot gerçek kuzeye göre ≈ 126° yönüne bakıyor.',
    },
    code: {
      lang: 'cpp',
      title: 'Yönü derece ve 16 rüzgâr yönü sektörü olarak yazdırmak',
      src: `// QMC5883L: SDA → A4, SCL → A5, VCC → 5V, GND → GND
QMC5883LCompass pusula;

void setup() {
  Serial.begin(9600);
  pusula.init();
}

void loop() {
  pusula.read();
  int x = pusula.getX(), y = pusula.getY();
  int a = pusula.getAzimuth();        // 0 – 359°, 0 = kuzey
  Serial.print("X: "); Serial.print(x);
  Serial.print("  Y: "); Serial.print(y);
  Serial.print("  Yon: "); Serial.print(a);
  Serial.print("  Sektor: "); Serial.println(pusula.getBearing(a));
  delay(250);
}`,
    },
    test: [
      'I2C tarayıcı çalıştır: QMC5883L 0x0D, HMC5883L 0x1E adresinde görünür; hangi çip olduğunu buna göre anla.',
      'Kartı yatay tut ve yavaşça 360° döndür: açı 0 → 359 sürekli ve düzgün artmalı.',
      'Bir telefon pusulasıyla karşılaştır; fark sabitse sapma/montaj farkıdır, yönle değişiyorsa kalibrasyon gerekir.',
      'Yakına bir mıknatıs getir: değerler belirgin değişmeli (sensör çalışıyor demektir), sonra uzaklaştır.',
    ],
    trouble: [
      ['Her yönde aynı değer ya da 0 okunuyor', 'Kütüphane uyuşmuyor (HMC5883L kodu QMC çipinde): I2C adresine bak, QMC5883LCompass kullan.'],
      ['Açı yalnızca dar bir aralıkta değişiyor', 'Sert demir etkisi (yakın vida, motor mıknatısı): sensörü uzaklaştır, min/maks kalibrasyonu yap.'],
      ['Motorlar çalışınca yön kayıyor', 'Motor akımının manyetik alanı: sensörü direkle 10 cm yukarı al, güç kablolarını birbirine bük.'],
      ['Eğilince yön değişiyor', 'Eğim telafisi yok: kartı yatay tut ya da MPU6050 ile eğim düzeltmesi uygula.'],
    ],
    equiv: [
      ['HMC5883L', 'Orijinal Honeywell çipi (0x1E), artık üretilmiyor; farklı kütüphane.'],
      ['QMC5883P', 'Yeni sürüm; farklı kayıt haritası ve adres.'],
      ['LIS3MDL / MMC5883MA', 'Daha düşük gürültü ve sıcaklık kayması; uçuş kartlarında yaygın.'],
      ['MPU9250 / ICM-20948', 'İvmeölçer + jiroskop + manyetometre tek çipte; eğim telafili yön için.'],
    ],
    sim: 'Simülatörde modül ≈ 2,6 mA çeken bir yüktür. QMC5883LCompass kütüphanesi I2C hattı karta bağlı ve beslenen modülü bulur; özelliklerdeki yön açısından (ya da telefonun pusulasından) getX = 1200·cos θ, getY = 1200·sin θ, getZ = −420 ve getAzimuth = θ üretilir. Kalibrasyon ve sapma fonksiyonları kabul edilir ama etkisizdir. Manyetik bozulma, eğim, gürültü, aralık/veri hızı ayarları ve DRDY ucu modellenmez.',
  },
  neo6m: {
    overview: [
      'NEO-6M, u-blox firmasının 6. nesil GPS alıcı modülüdür; GY-NEO6MV2 kartında seramik yama anten, 3,3 V regülatör, yedek pil ve ayarların saklandığı EEPROM ile birlikte gelir. Araç takip, koşu kaydedici, hava istasyonu, drone ve doğru saat gerektiren projelerde konum, hız, yükseklik ve UTC saat bilgisi verir.',
      'GPS uyduları sürekli olarak zaman damgalı sinyal yayınlar. Alıcı en az dört uydunun sinyalinin varış zamanlarını ölçerek kendi konumunu (enlem, boylam, yükseklik) ve saat hatasını çözer. İlk açılışta uydu yörünge bilgisi (almanak/efemeris) olmadığı için soğuk başlangıç ≈ 27 s ve üstü sürer; yedek pil sayesinde kısa kesintiden sonra sıcak başlangıç ≈ 1 s’dir.',
      'Modül sonuçları UART üzerinden NMEA 0183 metin cümleleriyle gönderir: varsayılan 9600 baud, saniyede bir ($GPRMC konum-hız-tarih, $GPGGA konum-uydu sayısı-yükseklik, $GPGSV, $GPGSA …). TinyGPSPlus gibi kütüphaneler bu cümleleri ayrıştırır. Anten gökyüzünü görmelidir; kapalı mekânda, metal kutuda ya da pencereden uzakta konum bulunamayabilir.',
    ],
    specsMore: [
      ['Alıcı', 'u-blox NEO-6M, 50 kanal, GPS L1 C/A (1575,42 MHz)'],
      ['Güncelleme hızı', '1 Hz (varsayılan), en çok 5 Hz'],
      ['Hız doğruluğu', '0,1 m/s'],
      ['Zaman darbesi (PPS)', '30 ns RMS doğruluk (modülde LED’e bağlı)'],
    ],
    absmax: [
      ['Besleme gerilimi (NEO-6M VCC)', '−0,5 … 3,6 V (kart regülatörlüdür: 3,3 – 5 V verilebilir)'],
      ['RX giriş gerilimi', '−0,5 … 3,6 V (5 V kartta seri direnç ya da bölücü önerilir)'],
      ['Anten girişi', '≈ +15 dBm RF giriş gücü'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
    ],
    elec: [
      ['Besleme akımı (ilk arama)', 'modül, 5 V', '—', '≈ 45', '≈ 67', 'mA'],
      ['Besleme akımı (izleme)', 'sürekli kip', '—', '≈ 37', '—', 'mA'],
      ['Konum doğruluğu', 'CEP, açık gökyüzü', '—', '2,5', '—', 'm'],
      ['Soğuk başlangıç (TTFF)', '—', '—', '27', '—', 's'],
      ['Sıcak başlangıç (TTFF)', '—', '—', '1', '—', 's'],
      ['İzleme hassasiyeti', '—', '—', '−161', '—', 'dBm'],
    ],
    package: [
      ['Alıcı modülü', 'NEO-6M, 16 × 12,2 × 2,4 mm'],
      ['Kart (GY-NEO6MV2)', '≈ 36 × 25 mm'],
      ['Anten', '25 × 25 mm seramik yama, U.FL konnektörle'],
      ['Konnektör', '4 pin, 2,54 mm (VCC, RX, TX, GND)'],
    ],
    formulas: [
      { name: 'NMEA koordinatı', expr: 'derece = DD + MM.mmmm / 60', note: '3955.248,N → 39 + 55,248 / 60 ≈ 39,9208°.' },
      { name: 'Kısa mesafe (düz yaklaşım)', expr: 'd ≈ √((Δφ · 111 320)² + (Δλ · 111 320 · cos φ)²)', note: 'Δφ, Δλ derece; birkaç km’ye kadar yeterince doğru.' },
      { name: 'Hız dönüşümü', expr: 'km/sa = knot · 1,852', note: '$GPRMC hızı knot cinsinden verir.' },
      { name: 'Haversine (uzun mesafe)', expr: 'd = 2R · asin(√(sin²(Δφ/2) + cos φ1 · cos φ2 · sin²(Δλ/2)))', note: 'R ≈ 6371 km.' },
    ],
    example: {
      title: 'İki ardışık konumdan hız bulmak',
      given: ['Enlem: 39,9208° → 39,9209° (Δφ = 0,0001°)', 'Boylam: 32,8541° → 32,8542° (Δλ = 0,0001°)', 'Ölçüm aralığı: 1 s'],
      steps: [
        'Kuzey-güney mesafesi: 0,0001 · 111 320 ≈ 11,13 m.',
        'Doğu-batı mesafesi: 0,0001 · 111 320 · cos(39,92°) ≈ 8,54 m.',
        'Toplam: √(11,13² + 8,54²) ≈ 14,03 m.',
        'Hız: 14,03 m/s · 3,6 ≈ 50,5 km/sa.',
      ],
      result: 'Araç ≈ 14 m/s (≈ 50 km/sa) hızla kuzeydoğuya gidiyor; 2,5 m’lik konum hatası düşük hızlarda bu hesabı belirgin bozar.',
    },
    code: {
      lang: 'cpp',
      title: 'Konum, uydu sayısı ve UTC saatini yazdırmak',
      src: `// NEO-6M: TX → 4 (SoftwareSerial RX), RX → 3, VCC → 5V
SoftwareSerial gpsSeri(4, 3);
TinyGPSPlus gps;

void setup() {
  Serial.begin(9600);
  gpsSeri.begin(9600);
}

void loop() {
  while (gpsSeri.available() > 0) gps.encode(gpsSeri.read());
  if (gps.location.isUpdated()) {
    Serial.print(gps.location.lat(), 6); Serial.print(", ");
    Serial.print(gps.location.lng(), 6);
    Serial.print("  uydu: "); Serial.print(gps.satellites.value());
    Serial.print("  UTC "); Serial.print(gps.time.hour());
    Serial.print(':'); Serial.println(gps.time.minute());
  }
}`,
    },
    test: [
      'Modülü besle ve TX ucunu USB-seri dönüştürücüyle bilgisayara bağla (9600 baud): saniyede bir $GPRMC, $GPGGA … cümleleri akmalı.',
      'Açık havada ya da pencere önünde bekle: $GPRMC’deki durum alanı V’den A’ya dönmeli ve modüldeki PPS LED’i saniyede bir yanıp sönmeli.',
      'Uydu sayısını ($GPGGA 7. alan) izle: konum için en az 4, iyi doğruluk için 6 ve üstü uydu gerekir.',
      'Besleme akımını ölç: arama sırasında ≈ 45 mA civarında olmalı.',
    ],
    trouble: [
      ['Seri monitörde hiç veri yok', 'TX/RX çaprazlanmamış (modülün TX’i kartın RX’ine gitmeli) ya da baud hızı 9600 değil.'],
      ['Cümleler geliyor ama konum boş (V)', 'Uydu bulunamadı: anteni gökyüzüne çevir, ilk açılışta 1 – 5 dakika bekle, metal kutudan çıkar.'],
      ['Konum birkaç metre zıplıyor', 'Normal GPS gürültüsü (≈ 2,5 m CEP); hareketsizken ortalama al ya da hız eşiği koy.'],
      ['Her açılış soğuk başlangıç', 'Karttaki yedek pil boşalmış: modülü daha uzun süre beslemede tut ya da pili değiştir.'],
      ['SoftwareSerial’de karakter kaybı', 'loop() içinde uzun delay var: gps.encode() döngüsünü sık çalıştır, uzun işleri millis() ile zamanla.'],
    ],
    equiv: [
      ['NEO-M8N', 'GPS + GLONASS + Galileo + BeiDou, 10 Hz’e kadar, daha hızlı ve doğru konum; drone’larda yaygın.'],
      ['BN-220 / BN-880', 'Küçük, anten dahil M8 tabanlı modüller; BN-880 pusula da içerir.'],
      ['NEO-7M', 'GLONASS destekli, 10 Hz; NEO-6M ile aynı bağlantı.'],
      ['ATGM336H', 'Ucuz, GPS + BeiDou; NMEA uyumlu, düşük akım.'],
    ],
    sim: 'Simülatörde modül VCC’den ≈ 45 mA çeker ve en az 2,7 V ile beslendiğinde saniyede bir $GPRMC ve $GPGGA cümlesi üretir; cümleler TX ucunun bağlı olduğu kart pinine (donanım ya da SoftwareSerial RX) iletilir. Konum, hız ve uydu durumu özelliklerden ya da telefonun konumundan gelir; uydu sayısı 8, HDOP 0,9 ve yükseklik 900 m sabittir, saat bilgisayar saatinden (UTC) türetilir. İlk konum bulma süresi, konum gürültüsü, anten/gökyüzü koşulları, RX ucuna gönderilen yapılandırma komutları ve PPS çıkışı modellenmez.',
  },
  tcrt5000: {
    overview: [
      'TCRT5000 modülü, Vishay TCRT5000 yansımalı optik sensörünü (950 nm IR LED + fototransistör aynı kılıfta) ve LM393 karşılaştırıcıyı bir araya getirir. Zemine 1 – 8 mm yakın tutulduğunda beyaz ve siyah yüzeyi ayırt eder; çizgi izleyen robotların temel sensörüdür. Dönen bir mile yapıştırılan yansıtıcı bantla devir sayma ya da kâğıt/nesne algılama için de kullanılır.',
      'IR LED sürekli yanar; ışık açık renkli yüzeyden güçlü, mat siyah yüzeyden çok zayıf yansır. Fototransistörün akımı yansıyan ışıkla artar ve bir yük direnci üzerinde gerilime çevrilir. LM393 bu gerilimi trimpotla ayarlanan eşikle karşılaştırır: beyaz zeminde çıkış LOW, siyah çizgide HIGH olur ve kart üstü LED algılama durumunu gösterir. Bazı kartlarda karşılaştırıcı öncesi analog çıkış (AO) da bulunur.',
      'Sensörün en iyi çalıştığı mesafe ≈ 2,5 mm’dir; mesafe arttıkça yansıyan ışık hızla azalır ve 10 – 15 mm’den sonra beyaz ile siyah ayırt edilemez. Kılıftaki gün ışığı süzgeci görünür ışığı keser, ama güneş ve akkor lamba ciddi miktarda IR içerdiği için ortam ışığı yine de algılamayı bozabilir.',
    ],
    specsMore: [
      ['Algılayıcı', 'Vishay TCRT5000, 950 nm IR LED + fototransistör'],
      ['En iyi çalışma mesafesi', '2,5 mm (0,2 – 15 mm aralığı)'],
      ['Karşılaştırıcı', 'LM393, eşik trimpotla ayarlanır'],
      ['Göstergeler', 'Güç LED’i + algılama LED’i'],
    ],
    absmax: [
      ['IR LED ileri akımı (IF)', '60 mA (sürekli)'],
      ['IR LED ters gerilimi (VR)', '5 V'],
      ['Fototransistör VCEO', '70 V'],
      ['Fototransistör kollektör akımı', '100 mA'],
      ['Toplam güç kaybı', '200 mW @ 25 °C'],
    ],
    elec: [
      ['LED ileri gerilimi', 'IF = 60 mA', '—', '1,25', '1,5', 'V'],
      ['Kollektör akımı (yansıyan)', 'IF = 10 mA, VCE = 5 V, standart yansıtıcı', '0,5', '1', '2,1', 'mA'],
      ['Karanlık akım', 'VCE = 20 V, IF = 0', '—', '10', '200', 'nA'],
      ['Modül besleme akımı', 'VCC = 5 V', '—', '≈ 20', '—', 'mA'],
      ['Tepe dalga boyu', 'LED', '—', '950', '—', 'nm'],
    ],
    package: [
      ['Sensör kılıfı', 'Delikli, 10,2 × 5,8 × 7 mm, 4 bacak'],
      ['Modül boyutu', '≈ 32 × 14 mm'],
      ['Konnektör', '3 pin (VCC, GND, OUT); bazı kartlarda 4 pin (+AO)'],
      ['Montaj', '1 × Ø3 mm delik'],
    ],
    formulas: [
      { name: 'LED seri direnci', expr: 'R = (VCC − VF) / IF', note: '(5 − 1,2) / 20 mA = 190 Ω → 220 Ω seçilir.' },
      { name: 'Fototransistör çıkışı', expr: 'Vout = VCC − IC · RL', note: 'Beyaz zeminde IC büyük → gerilim düşük; siyahta VCC’ye yakın.' },
      { name: 'Akım aktarım oranı', expr: 'CTR = IC / IF', note: 'Yansımalı sensörde mesafeye ve yüzeye bağlıdır (2,5 mm’de ≈ %10).' },
    ],
    example: {
      title: 'Sensörün LED ve çıkış direncini seçmek',
      given: ['VCC = 5 V', 'LED: VF ≈ 1,2 V, istenen IF ≈ 20 mA', 'Fototransistör akımı beyaz zeminde ≈ 1 mA, siyahta ≈ 0,02 mA', 'Yük direnci RL = 10 kΩ'],
      steps: [
        'LED direnci: (5 − 1,2) / 0,02 = 190 Ω → 220 Ω; gerçek akım (5 − 1,2) / 220 ≈ 17,3 mA.',
        'Beyaz: 1 mA · 10 kΩ = 10 V > 5 V → fototransistör doyuma girer, çıkış ≈ 0,2 V.',
        'Siyah: 0,02 mA · 10 kΩ = 0,2 V düşüm → çıkış ≈ 4,8 V.',
        'Karşılaştırıcı eşiği ≈ 2,5 V’a ayarlanınca iki durum rahatça ayrılır.',
      ],
      result: '220 Ω ve 10 kΩ ile beyaz ≈ 0,2 V, siyah ≈ 4,8 V; eşik ortada tutulur.',
    },
    code: {
      lang: 'cpp',
      title: 'Tek sensörle siyah çizgiyi algılamak',
      src: `// TCRT5000: OUT → 2 (beyaz: LOW, siyah: HIGH)
const int SENSOR = 2;

void setup() {
  Serial.begin(9600);
  pinMode(SENSOR, INPUT);
  pinMode(13, OUTPUT);
}

void loop() {
  bool siyah = digitalRead(SENSOR) == HIGH;
  digitalWrite(13, siyah);                 // çizgi üstünde LED yanar
  Serial.println(siyah ? "cizgi" : "zemin");
  // robot: siyahta sola, beyazda sağa hafif dön → çizginin kenarını izler
  delay(20);
}`,
    },
    test: [
      'Modülü besle, sensörü beyaz kâğıdın 3 mm üstüne tut: algılama LED’i yanmalı ve OUT ≈ 0 V olmalı.',
      'Siyah elektrik bandının üstüne getir: LED sönmeli ve OUT ≈ VCC olmalı.',
      'IR LED’in çalıştığını telefon kamerasıyla bak: LED mor/beyaz parlıyor görünmeli.',
      'Trimpotu çevirerek eşiği zemine göre ayarla; beyaz ve siyah arasında net geçiş olmalı.',
    ],
    trouble: [
      ['Her zeminde aynı çıkış', 'Sensör zemine çok uzak (> 10 mm) ya da trimpot uçta: yüksekliği 2 – 5 mm’ye indir, eşiği yeniden ayarla.'],
      ['Güneşte ya da lamba altında yanlış algılama', 'Ortam IR ışığı fototransistörü doyuruyor: sensörün etrafını kapat, analog okumada LED açık/kapalı farkını kullan.'],
      ['Parlak siyah zeminde beyaz algılıyor', 'Parlak yüzey ayna gibi yansıtıyor: mat siyah bant kullan ya da sensörü hafif eğik monte et.'],
      ['Robot hızlanınca çizgiyi kaçırıyor', 'Okuma aralığı uzun: loop’taki gecikmeleri azalt, birden çok sensör ya da 5’li dizi kullan.'],
    ],
    equiv: [
      ['5’li çizgi sensörü dizisi', 'Beş TCRT5000 tek kartta, analog çıkışlı; PID ile yumuşak çizgi takibi.'],
      ['QRE1113', 'Çok küçük (SMD) yansımalı sensör; analog ya da dijital kart sürümleri.'],
      ['IR engel sensörü (FC-51)', 'Aynı devre, ayrı LED ve alıcı; 2 – 30 cm’de engel algılama.'],
      ['QTR-8RC (Pololu)', '8 sensörlü, zaman ölçümlü (RC) dizi; yarış robotları için.'],
    ],
    sim: 'Simülatörde TCRT5000, IR engel sensörüyle aynı modeli kullanır: VCC’den ≈ 20 mA çeker ve OUT ucu 100 Ω üzerinden beyaz zeminde GND’ye (LOW), siyah çizgide VCC’ye (HIGH) bağlanır. Zemin rengi özelliklerden (çift tıkla) ya da robot dünyasında sensörün altındaki zeminden gelir. Trimpot eşiği, sensör yüksekliği, ortam ışığı ve analog geçiş bölgesi modellenmez.',
  },
  waterlevel: {
    overview: [
      'Su seviye sensörü, üzerinde birbirine paralel açık bakır izler bulunan ince bir karttır. İzlerin bir kısmı besleme hattına, diğer kısmı bir NPN transistörün (genellikle S8050) tabanına bağlıdır. Kart suya battıkça su izleri birbirine köprüler, tabana akan küçük akım artar ve transistör S çıkışındaki gerilimi yükseltir. Bitki saksısı, küçük depo, akvaryum ve yağmur/taşma alarmı projelerinde kullanılır.',
      'Ölçülen şey aslında suyun iletkenliğidir; bu yüzden çıkış yalnızca batma derinliğine değil, suyun içindeki tuz ve mineral miktarına, sıcaklığa ve izlerin temizliğine de bağlıdır. Musluk suyunda tam batık kartın çıkışı VCC’nin ≈ %60 – 70’ine çıkar; saf (damıtık) suda çok daha düşük kalır. Çıkış derinlikle doğrusal değildir: ilk milimetrelerde hızlı, sonra yavaş artar. Sonuç ölçüm değil, kalibrasyonla anlam kazanan göreli bir değerdir.',
      'Sürekli doğru akımla beslenen bakır izler elektroliz nedeniyle birkaç gün ya da hafta içinde korozyona uğrar, kararır ve okuma kayar. Bu yüzden sensör yalnız okuma anında beslenmelidir: + ucunu bir dijital pine bağlayıp okumadan 10 ms önce HIGH yapmak, sonra LOW’a çekmek ömrü büyük ölçüde uzatır. Kartın üst kısmındaki elektronik (transistör, LED) suya batırılmamalıdır.',
    ],
    specsMore: [
      ['Algılama alanı', '≈ 40 × 16 mm, 10 paralel iz'],
      ['Çıkış katı', 'NPN transistör (S8050) + 1 kΩ / 100 Ω dirençler'],
      ['Çıkış aralığı (musluk suyu)', '≈ 0 V (kuru) … ≈ %70 VCC (tam batık)'],
      ['Gösterge', 'Güç LED’i'],
    ],
    absmax: [
      ['Besleme gerilimi', '≈ 5,5 V'],
      ['Batırma sınırı', 'Yalnız iz bölgesi (≈ 40 mm); elektronik kısım suya girmemeli'],
      ['Sürekli besleme', 'Önerilmez: elektroliz izleri haftalar içinde aşındırır'],
      ['Çalışma sıcaklığı', '≈ 10 … 30 °C (su sıcaklığı iletkenliği değiştirir)'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '3,0', '5,0', '5,0', 'V'],
      ['Besleme akımı', 'tam batık, 5 V', '—', '≈ 3', '< 20', 'mA'],
      ['Çıkış gerilimi (kuru)', 'VCC = 5 V', '—', '≈ 0,1', '—', 'V'],
      ['Çıkış gerilimi (tam batık)', 'musluk suyu, VCC = 5 V', '—', '≈ 3,5', '—', 'V'],
      ['Yerleşme süresi', 'beslendikten sonra', '—', '≈ 10', '—', 'ms'],
    ],
    package: [
      ['Kart boyutu', '≈ 62 × 20 × 8 mm'],
      ['Konnektör', '3 pin, 2,54 mm (S, +, −)'],
      ['Montaj', '1 × Ø3 mm delik (üst kısım)'],
    ],
    formulas: [
      { name: 'ADC → gerilim', expr: 'V = okunan · VCC / 1023', note: '10 bitlik Uno ADC’si için.' },
      { name: 'Göreli seviye', expr: '%seviye = (okunan − kuru) / (dolu − kuru) · 100', note: '“kuru” ve “dolu” değerleri o suyla bir kez ölçülerek bulunur.' },
      { name: 'Kalibrasyon eğrisi (simülatör)', expr: 'V / VCC = 0,02 + 0,68 · √(d / 40 mm)', note: 'Ters çözüm: d = 40 · ((V/VCC − 0,02) / 0,68)²; gerçek sensörde eğri ölçülerek çıkarılır.' },
      { name: 'Elektroliz yükü', expr: 'Q = I · t', note: 'Yalnız okurken beslemek (ör. 10 ms / 1 s) korozyonu ≈ 100 kat azaltır.' },
    ],
    example: {
      title: 'Okunan değerden batma derinliğini bulmak',
      given: ['VCC = 5 V, analogRead = 500', 'Kalibrasyon eğrisi: V/VCC = 0,02 + 0,68 · √(d / 40 mm)'],
      steps: [
        'Gerilim: 500 · 5 / 1023 ≈ 2,44 V → oran 2,44 / 5 ≈ 0,489.',
        'Kök terimi: (0,489 − 0,02) / 0,68 ≈ 0,689.',
        'Derinlik: d = 40 · 0,689² ≈ 19,0 mm.',
      ],
      result: 'Kart ≈ 19 mm suya batmış (algılama alanının yaklaşık yarısı).',
    },
    code: {
      lang: 'cpp',
      title: 'Sensörü yalnız okurken besleyerek seviye ölçmek',
      src: `// Su sensörü: + → 7 (dijital pin), − → GND, S → A0
const int GUC = 7;

void setup() {
  Serial.begin(9600);
  pinMode(GUC, OUTPUT);
  digitalWrite(GUC, LOW);      // boştayken beslemesiz: korozyon azalır
}

void loop() {
  digitalWrite(GUC, HIGH);
  delay(10);                   // çıkışın oturmasını bekle
  int deger = analogRead(A0);
  digitalWrite(GUC, LOW);
  Serial.println(deger);
  if (deger > 400) Serial.println("Seviye yuksek!");
  delay(1000);
}`,
    },
    test: [
      'Kart kuru iken besle: S ucu ≈ 0 – 0,2 V olmalı.',
      'Islak parmakla iki komşu ize dokun: S gerilimi belirgin şekilde yükselmeli.',
      'Kartı bir bardak musluk suyuna kademeli batır ve analogRead değerlerini not et: derinlikle artan bir kalibrasyon tablosu elde edersin.',
      'İzleri büyüteçle incele: kararma ya da yeşilimsi korozyon varsa okuma kayar, kartı değiştir.',
    ],
    trouble: [
      ['Okumalar günler içinde sürekli düşüyor', 'İzler korozyona uğradı: sensörü yalnız okurken besle, kartı değiştir ya da paslanmaz çelik elektrotlu sensöre geç.'],
      ['Saf suda neredeyse hiç değişim yok', 'Damıtık suyun iletkenliği çok düşük: bu sensör iletkenliğe dayanır, şamandıralı anahtar ya da kapasitif sensör kullan.'],
      ['Değer kart kuruyken bile yüksek', 'İzlerde su damlası ya da kir köprüsü kalmış: kartı kurula, gerekirse alkol ile temizle.'],
      ['Okuma sürekli zıplıyor', 'Yeni beslenmiş sensör oturmamış ya da su dalgalı: okumadan önce 10 ms bekle, birkaç okumanın ortalamasını al.'],
    ],
    equiv: [
      ['Kapasitif toprak/sıvı sensörü', 'Elektrotlar kaplamalıdır, korozyon olmaz; uzun süreli kullanım için.'],
      ['Şamandıralı anahtar', 'Tek seviyede kesin açık/kapalı bilgisi; pompa ve depo kontrolünde en güvenilir yol.'],
      ['Ultrasonik mesafe sensörü (HC-SR04)', 'Depo üstünden temassız seviye ölçümü; büyük depolarda.'],
      ['Yağmur sensörü kartı', 'Aynı iletkenlik ilkesi, geniş yüzey; damla algılama.'],
    ],
    sim: 'Simülatörde sensör, VCC’den ≈ 3 mA çeken bir yük ve S ucunda 2 kΩ iç dirençli bir Thévenin kaynağıdır. Çıkış oranı batma derinliği ayarına bağlıdır: V/VCC = 0,02 + 0,68 · √(d / 40 mm), yani çıkış beslemeyle orantılıdır (beslenmezse 0 V). Suyun iletkenliği, sıcaklık, korozyon ve yerleşme süresi modellenmez.',
  },
  mq135: {
    overview: [
      'MQ-135, Hanwei (Winsen) firmasının ısıtmalı yarı iletken (metal oksit) gaz sensörüdür; amonyak (NH₃), azot oksitler (NOx), alkol, benzen, duman ve CO₂ gibi birçok gaza birlikte duyarlıdır. Modül kartında sensörün yanında yük direnci, LM393 karşılaştırıcı, eşik trimpotu ve LED bulunur; AO analog çıkışı ve DO eşik çıkışı sağlar. İç ortam hava kalitesi göstergesi ve havalandırma otomasyonu için kullanılır.',
      'Sensörün içinde bir seramik tüp üzerine kaplanmış kalay dioksit (SnO₂) tabakası ve bunu ≈ 200 – 300 °C’ye ısıtan bir ısıtıcı tel vardır. Temiz havada SnO₂ yüzeyine bağlanan oksijen elektronları tutar ve direnç (Rs) yüksektir. İndirgen gazlar bu oksijenle tepkimeye girince elektronlar serbest kalır ve Rs düşer. Rs ile seri yük direnci (RL) bir gerilim bölücü oluşturur; gaz yoğunluğu arttıkça AO gerilimi yükselir.',
      'Sensör seçici değildir: CO₂, alkol ya da amonyak artışı aynı yönde etki eder; ayrıca sıcaklık ve nem okumayı belirgin değiştirir. Bu yüzden “ppm” değeri ancak kalibrasyon ve datasheet eğrileriyle kaba bir tahmindir; gerçek CO₂ ölçümü için NDIR sensör gerekir. İlk kullanımda ısıtıcının 24 saat (tercihen 48 saat) çalıştırılması, her açılışta da birkaç dakika ısınma beklenmesi önerilir.',
    ],
    specsMore: [
      ['Algılama malzemesi', 'SnO₂ (kalay dioksit), ısıtmalı'],
      ['Isıtıcı direnci (RH)', '33 Ω ±%5'],
      ['Ölçüm aralığı (datasheet)', '10 – 1000 ppm (NH₃, benzen, alkol)'],
      ['Kart yük direnci (RL)', '≈ 1 kΩ (karta göre 1 – 20 kΩ)'],
    ],
    absmax: [
      ['Isıtıcı gerilimi (VH)', '5,0 V ±0,1 V (AC ya da DC)'],
      ['Isıtıcı gücü', '≤ 800 mW'],
      ['Devre gerilimi (VC)', '≤ 24 V DC (modülde VCC = 5 V)'],
      ['Çalışma sıcaklığı / nem', '−10 … +45 °C · ≤ %95 RH'],
    ],
    elec: [
      ['Isıtıcı akımı', 'VH = 5 V', '—', '≈ 150', '—', 'mA'],
      ['Isıtıcı gücü', 'VH = 5 V', '—', '≈ 760', '800', 'mW'],
      ['Algılama direnci Rs', '100 ppm NH₃', '30', '—', '200', 'kΩ'],
      ['Hassasiyet Rs(100 ppm)/Rs(300 ppm)', 'NH₃', '—', '≥ 1,65', '—', '—'],
      ['Ön ısınma (ilk kez)', '—', '24', '48', '—', 'saat'],
      ['Isınma (her açılış)', '—', '—', '≈ 2 – 3', '—', 'dk'],
    ],
    package: [
      ['Sensör', 'Ø20 × 15 mm metal kafesli bakalit gövde, 6 bacak'],
      ['Modül boyutu', '≈ 32 × 22 × 27 mm'],
      ['Konnektör', '4 pin, 2,54 mm (VCC, GND, DO, AO)'],
      ['Göstergeler', 'Güç LED’i + DO LED’i'],
    ],
    formulas: [
      { name: 'Sensör direnci', expr: 'Rs = RL · (VC − Vout) / Vout', note: 'Vout = AO gerilimi; RL kart üstündeki yük direnci.' },
      { name: 'Göreli değişim', expr: 'oran = Rs / R0', note: 'R0, temiz havada (ya da bilinen yoğunlukta) ölçülen dirençtir.' },
      { name: 'Yoğunluk eğrisi', expr: 'ppm ≈ a · (Rs / R0)^b', note: 'a, b her gaz için datasheet’in log-log eğrisinden okunur (b < 0); sonuç kaba tahmindir.' },
      { name: 'Isıtıcı gücü', expr: 'PH = VH² / RH', note: '5² / 33 ≈ 0,76 W → ≈ 150 mA.' },
    ],
    example: {
      title: 'AO geriliminden direnç oranını bulmak',
      given: ['VC = 5 V, RL = 1 kΩ', 'Temiz havada AO = 1,0 V', 'Odada AO = 1,5 V'],
      steps: [
        'Temiz hava: Rs = 1 kΩ · (5 − 1,0) / 1,0 = 4 kΩ → R0 olarak kaydedilir.',
        'Oda: Rs = 1 kΩ · (5 − 1,5) / 1,5 ≈ 2,33 kΩ.',
        'Oran: Rs / R0 = 2,33 / 4 ≈ 0,58 → kirletici yoğunluğu temiz havaya göre belirgin artmış.',
        'Isıtıcı bütçesi: 5² / 33 ≈ 0,76 W, ≈ 150 mA; USB’den beslenen Uno’da diğer yüklerle birlikte 500 mA sınırını izle.',
      ],
      result: 'Rs/R0 ≈ 0,58: hava kalitesi kötüleşmiş; ppm’e çevirmek için gaz eğrisi ve kalibrasyon gerekir.',
    },
    code: {
      lang: 'cpp',
      title: 'AO’dan Rs/R0 oranı ve DO’dan alarm',
      src: `// MQ-135: AO → A0, DO → 7, VCC → 5V
const float RL = 1.0;      // kΩ, kart üstü yük direnci
float R0 = 4.0;            // kΩ, temiz havada ölçülen değer

void setup() {
  Serial.begin(9600);
  pinMode(7, INPUT);
}

void loop() {
  float v = analogRead(A0) * 5.0 / 1023.0;
  float rs = RL * (5.0 - v) / max(v, 0.01);
  Serial.print("Rs/R0 = ");
  Serial.println(rs / R0, 2);
  if (digitalRead(7) == LOW) Serial.println("Esik asildi: havalandir!");
  delay(1000);
}`,
    },
    test: [
      'Modülü besle: sensör birkaç dakikada elle dokunulamayacak kadar ısınmalı; VCC akımı ≈ 150 mA olmalı.',
      'Sensör ısıtıcısını (H uçları) sökülmüş hâlde ölç: ≈ 33 Ω okunmalı; açık devre ise ısıtıcı kopmuştur.',
      'Isındıktan sonra AO’yu temiz havada ölç ve not et; ardından yakına alkollü pamuk getir: AO belirgin yükselmeli.',
      'Trimpotla DO eşiğini ayarla: alkol yaklaşınca DO LED’i yanmalı, uzaklaşınca bir süre sonra sönmeli.',
    ],
    trouble: [
      ['Değerler sürekli yavaşça değişiyor', 'Isınma tamamlanmadı: ilk kullanımda 24 – 48 saat, her açılışta birkaç dakika bekle.'],
      ['Arduino resetleniyor ya da USB kopuyor', 'Isıtıcı ≈ 150 mA çekiyor: sensörü ayrı bir 5 V kaynaktan besle, toprakları birleştir.'],
      ['Ppm değerleri anlamsız', 'Sensör seçici değil ve R0 kalibre edilmemiş: eğilim göstergesi olarak kullan, gerçek CO₂ için NDIR sensör (MH-Z19, SCD40) seç.'],
      ['Nemli günlerde okuma değişiyor', 'Sıcaklık/nem etkisi: DHT22 ile ölçüp datasheet’teki düzeltme eğrisini uygula.'],
    ],
    equiv: [
      ['MQ-2', 'LPG, propan, metan ve dumana duyarlı; gaz kaçağı alarmı.'],
      ['MQ-7', 'Karbon monoksite odaklı, döngülü ısıtıcı ister.'],
      ['SGP30 / ENS160', 'I2C dijital VOC ve eşdeğer CO₂ sensörü; düşük akım, kalibrasyonlu.'],
      ['MH-Z19 / SCD40', 'NDIR ya da fotoakustik gerçek CO₂ ölçümü (400 – 5000 ppm).'],
    ],
    sim: 'Simülatör MQ-135’i genel analog + dijital sensör modeliyle çözer: VCC’den sürekli ≈ 150 mA çekilir, AO ucu 1 kΩ iç dirençli bir kaynak olarak V/VCC = 0,1 + 0,8 · √((ppm − 400) / 4600) üretir (beslemeyle orantılı). Kirletici oranı trimpot eşiğini (yüzde olarak) aşınca DO LOW olur. Besleme 3 V’un altındaysa uyarı verir. Isınma süresi, gazlar arası farklı duyarlılık, sıcaklık/nem etkisi ve tepki gecikmesi modellenmez.',
  },
  mq7: {
    overview: [
      'MQ-7, karbon monoksite (CO) duyarlı ısıtmalı SnO₂ gaz sensörüdür. Kombi, şömine, soba ve otopark gibi ortamlarda CO artışını izlemek, eğitim amaçlı alarm devreleri kurmak için kullanılır. Modül kartı MQ-135 ile aynıdır: yük direnci, LM393 karşılaştırıcı, eşik trimpotu, AO ve DO çıkışları.',
      'MQ-7’nin özelliği ısıtıcının iki evreli çalıştırılmasıdır: 5 V’ta 60 saniye yüksek sıcaklık evresi yüzeydeki emilmiş gazları temizler; ardından 1,4 V’ta 90 saniye düşük sıcaklık evresinde sensör CO’ya seçici duyarlı hâle gelir ve ölçüm bu evrenin sonunda alınır. Ucuz modüllerin çoğu ısıtıcıyı sürekli 5 V ile besler; bu durumda sensör kaba bir “gaz var/yok” göstergesi olur ve hidrojen ile alkole de tepki verir.',
      'Isıtıcı döngüsü bir MOSFET ve PWM ile kurulabilir: 1,4 V ortalamanın karşılığı ≈ %28 doluluktur. CO ölümcül bir gazdır; bu sensörle yapılan devreler hayati güvenlik için kullanılmamalı, evlerde EN 50291 sertifikalı CO dedektörü bulunmalıdır.',
    ],
    specsMore: [
      ['Hedef gaz', 'CO (karbon monoksit), 20 – 2000 ppm'],
      ['Isıtıcı döngüsü', '5,0 V × 60 s (temizleme) + 1,4 V × 90 s (ölçüm)'],
      ['Isıtıcı direnci (RH)', '33 Ω ±%5'],
      ['Ölçüm anı', 'Düşük sıcaklık evresinin sonu'],
    ],
    absmax: [
      ['Isıtıcı gerilimi (yüksek)', '5,0 V ±0,2 V'],
      ['Isıtıcı gerilimi (düşük)', '1,4 V ±0,1 V'],
      ['Isıtıcı gücü', '≤ 350 mW (döngü ortalaması)'],
      ['Devre gerilimi (VC)', '≤ 10 V DC (modülde VCC = 5 V)'],
      ['Çalışma sıcaklığı', '−20 … +50 °C'],
    ],
    elec: [
      ['Algılama direnci Rs', '100 ppm CO', '2', '—', '20', 'kΩ'],
      ['Hassasiyet Rs(100)/Rs(300)', 'CO', '—', '≥ 5', '—', '—'],
      ['Isıtıcı akımı (5 V evresi)', '—', '—', '≈ 150', '—', 'mA'],
      ['Isıtıcı akımı (1,4 V evresi)', '—', '—', '≈ 42', '—', 'mA'],
      ['Ön ısınma (ilk kez)', '—', '48', '—', '—', 'saat'],
    ],
    package: [
      ['Sensör', 'Ø20 × 15 mm metal kafesli gövde, 6 bacak'],
      ['Modül boyutu', '≈ 32 × 22 × 27 mm'],
      ['Konnektör', '4 pin, 2,54 mm (VCC, GND, DO, AO)'],
    ],
    formulas: [
      { name: 'Isıtıcı gücü', expr: 'PH = VH² / RH', note: '5 V’ta ≈ 0,76 W, 1,4 V’ta ≈ 0,06 W.' },
      { name: 'PWM ile 1,4 V', expr: 'D = 1,4 / 5 = 0,28  →  analogWrite ≈ 71', note: 'Isıtıcının ısıl ataleti PWM’i ortalar.' },
      { name: 'Ortalama ısıtıcı gücü', expr: 'Port = (P5V · 60 + P1,4V · 90) / 150', note: 'Döngü 150 s.' },
      { name: 'Sensör direnci', expr: 'Rs = RL · (VC − Vout) / Vout', note: 'Ölçümü 90 s’lik evrenin sonunda al.' },
    ],
    example: {
      title: 'Isıtıcı döngüsünün PWM ve güç hesabı',
      given: ['RH = 33 Ω, besleme 5 V', 'Döngü: 60 s @ 5 V, 90 s @ 1,4 V'],
      steps: [
        '5 V evresi gücü: 5² / 33 ≈ 0,758 W (≈ 150 mA).',
        '1,4 V evresi için doluluk: 1,4 / 5 = 0,28 → analogWrite(…, 71).',
        '1,4 V evresi gücü (etkin değer yaklaşımıyla): 1,4² / 33 ≈ 0,059 W.',
        'Döngü ortalaması: (0,758 · 60 + 0,059 · 90) / 150 ≈ 0,339 W → datasheet sınırı 350 mW’ın altında.',
      ],
      result: 'Isıtıcı 60 s tam, 90 s %28 PWM ile sürülür; ortalama güç ≈ 0,34 W.',
    },
    code: {
      lang: 'cpp',
      title: 'Isıtıcı döngüsü ve ölçüm anında AO okuma',
      src: `// Isıtıcı MOSFET ile 9. pinden sürülür (modülde ısıtıcı ayrıysa); AO → A0
const int ISITICI = 9;

void setup() {
  Serial.begin(9600);
  pinMode(ISITICI, OUTPUT);
}

void loop() {
  analogWrite(ISITICI, 255);   // 5 V: temizleme evresi
  delay(60000);
  analogWrite(ISITICI, 71);    // ≈ 1,4 V: ölçüm evresi
  delay(90000);
  int co = analogRead(A0);     // evrenin sonunda oku
  Serial.print("CO ham degeri: ");
  Serial.println(co);
}`,
    },
    test: [
      'Isıtıcı uçları arasında ≈ 33 Ω ölç (sensör sökülmüşken).',
      'Modülü besle ve sensörün ısındığını doğrula; VCC akımı 5 V evresinde ≈ 150 mA olmalı.',
      'Temiz havada AO’yu birkaç döngü boyunca kaydet: evre sonlarındaki değerler birbirine yakın olmalı.',
      'Yakında kısa süre çakmak gazı (söndürülmüş) tut: AO yükselmeli (sensör seçici değildir, H₂ ve hidrokarbonlara da tepki verir).',
    ],
    trouble: [
      ['Değer sürekli yüksek ve kararsız', 'Sensör sürekli 5 V’ta ve ısınmamış: 48 saat ön ısıtma yap, ölçümü döngülü ısıtıcıyla al.'],
      ['Döngülü sürmede ısıtıcı ısınmıyor', 'Modülde ısıtıcı doğrudan VCC’ye bağlı: kartı değiştir ya da ısıtıcı hattını ayırıp MOSFET ekle.'],
      ['Alkol ve deodorantta da alarm', 'SnO₂ sensör seçici değil: CO eğrisi düşük sıcaklık evresinde geçerlidir, okumayı yalnız evre sonunda al.'],
      ['Uno USB’den beslenirken kararsız', 'Isıtıcı akımı: ayrı 5 V kaynak kullan, topraklar ortak olsun.'],
    ],
    equiv: [
      ['MQ-9', 'CO ve yanıcı gazlar (metan, LPG), benzer döngülü ısıtıcı.'],
      ['Elektrokimyasal CO hücresi (ör. ZE07-CO)', 'Seçici, doğrusal, düşük akımlı; gerçek ppm ölçümü.'],
      ['MQ-135', 'Genel hava kalitesi; CO’ya özgü değil.'],
      ['Sertifikalı CO dedektörü', 'Can güvenliği gereken her yerde zorunlu tercih.'],
    ],
    sim: 'Simülatör MQ-7’yi genel analog + dijital sensör modeliyle çözer: VCC’den sürekli ≈ 150 mA çekilir (ısıtıcı döngüsü yok), AO ucu 1 kΩ iç dirençli bir kaynak olarak V/VCC = 0,06 + 0,86 · √(ppm / 2000) üretir. CO oranı trimpot eşiğini (yüzde olarak) aşınca DO LOW olur; besleme 3 V’un altındaysa uyarı verir. Isıtıcı evreleri, ısınma süresi, diğer gazlara duyarlılık ve tepki gecikmesi modellenmez.',
  },
  ldrmod: {
    overview: [
      'Işık sensörü modülü (KY-018 tipi), bir LDR (fotodirenç, genellikle GL5528) ile 10 kΩ sabit direnci tek kartta gerilim bölücü olarak birleştirir. S ucu doğrudan analogRead() ile okunur; gece lambası, otomatik perde, güneş takip sistemi ve basit ışık ölçümü için en kolay sensörlerden biridir.',
      'LDR, kadmiyum sülfür (CdS) gibi ışığa duyarlı bir yarı iletkenden yapılmıştır: ışık düştükçe serbest yük taşıyıcıları artar ve direnç düşer. GL5528’in direnci 10 lx’te ≈ 10 – 20 kΩ, karanlıkta 1 MΩ’un üstündedir; direnç, aydınlıkla yaklaşık R ∝ E^−γ (γ ≈ 0,7) üstel bir ilişkiyle değişir. Bu yüzden lux’e çevirmek için logaritmik bir formül gerekir. Tepe duyarlılığı ≈ 540 nm’dir (yeşil, insan gözüne yakın).',
      'Bu modülde LDR bölücünün alt kolunda, 10 kΩ üst koldadır: karanlıkta S gerilimi yükselir, aydınlıkta düşer. (Bazı KY-018 kartlarında bağlantı terstir; ilk iş el ile kapatıp değişim yönünü kontrol etmektir.) LDR yavaştır: ışık arttığında ≈ 20 ms’de, azaldığında ≈ 30 ms’de yerleşir; flaşlı ışık ya da hızlı veri iletimi için fotodiyot/fototransistör tercih edilir.',
    ],
    specsMore: [
      ['LDR', 'GL5528 (CdS), 5 mm'],
      ['Aydınlık direnci (10 lx)', '≈ 10 – 20 kΩ'],
      ['Karanlık direnci', '≥ 1 MΩ'],
      ['γ katsayısı', '≈ 0,7 (log R – log E eğimi)'],
    ],
    absmax: [
      ['LDR en yüksek gerilimi', '150 V DC'],
      ['LDR güç kaybı', '100 mW'],
      ['Modül besleme', '≈ 5,5 V'],
      ['Çalışma sıcaklığı', '−30 … +70 °C'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '3,3', '5,0', '5,5', 'V'],
      ['LDR direnci', '10 lx, 2856 K', '10', '—', '20', 'kΩ'],
      ['LDR karanlık direnci', '10 s karanlık sonrası', '1', '—', '—', 'MΩ'],
      ['Yükselme süresi', 'ışık artarken', '—', '20', '—', 'ms'],
      ['Düşme süresi', 'ışık azalırken', '—', '30', '—', 'ms'],
      ['Tepe dalga boyu', '—', '—', '540', '—', 'nm'],
    ],
    package: [
      ['LDR', 'Ø5 mm disk, 2 bacak, epoksi kaplı'],
      ['Modül boyutu', '≈ 21 × 15 mm'],
      ['Konnektör', '3 pin, 2,54 mm (S, +, −)'],
    ],
    formulas: [
      { name: 'Bölücü çıkışı', expr: 'VS = VCC · RLDR / (RLDR + 10 kΩ)', note: 'LDR alt kolda: karanlıkta VS büyür.' },
      { name: 'LDR direnci (ölçümden)', expr: 'RLDR = 10 kΩ · VS / (VCC − VS)', note: 'VS = okunan · VCC / 1023.' },
      { name: 'Aydınlık (yaklaşık)', expr: 'E ≈ 10 lx · (RLDR / R10)^(−1/γ)', note: 'R10: 10 lx’teki direnç (≈ 10 kΩ), γ ≈ 0,7; her LDR için kalibre et.' },
      { name: 'En iyi sabit direnç', expr: 'Rsabit ≈ √(Rmin · Rmax)', note: 'İlgilenilen aydınlık aralığında en büyük gerilim değişimini verir.' },
    ],
    example: {
      title: 'Okunan değerden yaklaşık aydınlığı bulmak',
      given: ['VCC = 5 V, analogRead = 200', 'R10 = 10 kΩ, γ = 0,7', 'Sabit direnç 10 kΩ (üst kol)'],
      steps: [
        'Gerilim: 200 · 5 / 1023 ≈ 0,978 V.',
        'LDR direnci: 10 kΩ · 0,978 / (5 − 0,978) ≈ 2,43 kΩ.',
        'Aydınlık: 10 · (2,43 / 10)^(−1/0,7) ≈ 75 lx (aydınlık bir oda).',
        'Karşılaştırma: 10 lx’te RLDR = 10 kΩ → VS = 2,5 V; 300 lx’te ≈ 0,92 kΩ → VS ≈ 0,42 V.',
      ],
      result: 'analogRead = 200 ≈ 75 lx; GL5528 eğrisi ve parça farkları yüzünden sonuç ±%30 içinde bir tahmindir.',
    },
    code: {
      lang: 'cpp',
      title: 'Karanlıkta LED yakan gece lambası (histerezisli)',
      src: `// KY-018: S → A0, + → 5V, − → GND; LED → 9
bool acik = false;

void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
}

void loop() {
  int d = analogRead(A0);            // karanlık → büyük değer
  if (!acik && d > 700) acik = true; // iki eşik: titreşmeyi önler
  if (acik && d < 600) acik = false;
  digitalWrite(9, acik);
  Serial.println(d);
  delay(100);
}`,
    },
    test: [
      'Modülü besle, S ucunu multimetreyle ölç: oda ışığında 0,3 – 1,5 V civarında olmalı.',
      'LDR’yi parmağınla kapat: S gerilimi belirgin şekilde yükselmeli (ters kartta düşer).',
      'Telefon fenerini yaklaştır: S gerilimi 0,1 – 0,2 V’a inmeli.',
      'Sökülmüş LDR’yi Ω kademesinde ölç: aydınlıkta birkaç kΩ, kapatınca yüzlerce kΩ – MΩ okunmalı.',
    ],
    trouble: [
      ['Değer ışıkla ters yönde değişiyor', 'Kart bölücüyü ters kurmuş: kodda eşik yönünü çevir ya da değeri 1023 − okunan olarak kullan.'],
      ['Lamba eşik civarında yanıp sönüyor', 'Tek eşik + LED’in kendi ışığı sensöre düşüyor: histerezis ekle, LED’i sensörden uzak tut.'],
      ['Floresan altında değer titriyor', '100 Hz şebeke titreşimi: birkaç okumanın ortalamasını al.'],
      ['Çok karanlıkta değişim yok', '10 kΩ sabit direnç düşük ışık için küçük kalıyor: 100 kΩ ile kendi bölücünü kur.'],
    ],
    equiv: [
      ['BH1750 (I2C)', 'Doğrudan lux ölçer (1 – 65535 lx), kalibrasyon gerektirmez.'],
      ['TEMT6000 / fototransistör', 'Hızlı tepkili, göz eğrisine yakın analog ışık sensörü.'],
      ['Fotodiyot', 'Mikrosaniye düzeyinde hızlı; optik haberleşme ve ölçüm.'],
      ['LM393’lü LDR modülü', 'Aynı LDR + karşılaştırıcı; DO ile hazır karanlık/aydınlık çıkışı.'],
    ],
    sim: 'Simülatörde modül VCC’den ≈ 3 mA çeken bir yük ve S ucunda 2 kΩ iç dirençli bir kaynaktır. LDR direnci ortam ışığı ayarından RLDR = 10 kΩ · (E / 10 lx)^−0,7 (en çok 1 MΩ) olarak hesaplanır ve S = VCC · RLDR / (RLDR + 10 kΩ) üretilir; yani karanlıkta S yükselir. LDR’nin tepki gecikmesi, sıcaklık etkisi, parça farkları ve renk duyarlılığı modellenmez.',
  },
  max4466: {
    overview: [
      'MAX4466 mikrofon modülü, bir elektret kondenser mikrofonu ve Analog Devices (eski Maxim) MAX4466 düşük gürültülü op-amp’ı tek kartta birleştirir. Mikrofonun birkaç milivoltluk sinyalini 25 – 125 kat (arka yüzdeki trimpotla) yükseltir; ses seviyesi göstergesi, alkış anahtarı, ses kaydı ve FFT ile frekans analizi için uygundur.',
      'Elektret kapsülün içinde kalıcı yüklü bir diyafram ve küçük bir JFET bulunur; ses basıncı diyaframı titreştirerek kapasiteyi, dolayısıyla JFET çıkışını değiştirir. MAX4466 tek beslemeyle çalıştığı için çıkış VCC/2 civarında kutuplanmıştır: sessizlikte OUT ≈ VCC/2’de durur, ses dalgası bunun etrafında yukarı aşağı salınır. Op-amp raydan raya çıkışlıdır; yüksek seste çıkış 0 V ve VCC’de kırpılır.',
      'Mikrodenetleyiciyle kullanırken tek bir analogRead() anlamlı değildir; ses seviyesi için ≈ 50 ms’lik bir pencerede en büyük ve en küçük değer bulunup tepe-tepe genliği hesaplanır. Analog beslemenin gürültüsü doğrudan çıkışa geçtiğinden Arduino’nun daha temiz olan 3,3 V pini önerilir; o zaman ADC referansına göre ölçek dikkate alınmalıdır.',
    ],
    specsMore: [
      ['Mikrofon', 'Elektret kapsül, ≈ −44 dBV/Pa (≈ 6,3 mV/Pa)'],
      ['Op-amp', 'MAX4466, 200 kHz kazanç-bant genişliği, raydan raya çıkış'],
      ['Kazanç', '25 – 125× (trimpot)'],
      ['Çıkış kutuplaması', 'VCC / 2'],
    ],
    absmax: [
      ['Besleme gerilimi (VCC)', '6 V'],
      ['Giriş pin gerilimi', '−0,3 … VCC + 0,3 V'],
      ['Çıkış kısa devre süresi', 'sürekli (akım sınırlı)'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '2,4', '3,3', '5,5', 'V'],
      ['Op-amp boşta akımı', '—', '—', '24', '—', 'µA'],
      ['Modül akımı (mikrofon dahil)', 'VCC = 3,3 V', '—', '≈ 0,3', '—', 'mA'],
      ['Kazanç-bant genişliği', 'G ≥ 5', '—', '200', '—', 'kHz'],
      ['Ses bandı', '−3 dB', '20', '—', '20 000', 'Hz'],
      ['Çıkış salınımı', 'RL = 10 kΩ', '0,01', '—', 'VCC − 0,01', 'V'],
    ],
    package: [
      ['Op-amp kılıfı', 'SC70-5 ya da SOT23-5'],
      ['Modül boyutu', '≈ 20 × 14 mm (Ø10 mm mikrofon)'],
      ['Konnektör', '3 pin (OUT, GND, VCC)'],
      ['Ayar', 'Arka yüzde küçük kazanç trimpotu'],
    ],
    formulas: [
      { name: 'Ses basıncı seviyesi', expr: 'SPL = 20 · log10(p / 20 µPa)', note: '1 Pa ≈ 94 dB SPL.' },
      { name: 'Mikrofon çıkışı', expr: 'Vmik = S · p   (S ≈ 6,3 mV/Pa)', note: '−44 dBV/Pa = 10^(−44/20) V/Pa.' },
      { name: 'Tepe-tepe çıkış', expr: 'Vpp = 2√2 · G · Vmik(rms)', note: 'VCC’yi aşarsa kırpılır.' },
      { name: 'Göreli seviye', expr: 'dB = 20 · log10(Vpp / Vpp,ref)', note: 'Mutlak dB SPL için bilinen bir ses kaynağıyla kalibre et.' },
    ],
    example: {
      title: '94 dB seste en yüksek kazançta çıkış genliği',
      given: ['Ses: 94 dB SPL (1 Pa, yüksek sesle konuşma yakından)', 'Mikrofon: ≈ 6,3 mV/Pa', 'Kazanç: 125×, VCC = 3,3 V'],
      steps: [
        'Mikrofon çıkışı: 6,3 mV (rms).',
        'Yükseltilmiş: 6,3 mV · 125 ≈ 0,79 V (rms).',
        'Tepe-tepe: 0,79 · 2√2 ≈ 2,23 V → VCC/2 = 1,65 V çevresinde ±1,11 V; 3,3 V sınırına yaklaşır.',
        'Kazanç 25× olsaydı: ≈ 0,45 V tepe-tepe → kırpılmadan geniş pay kalır.',
      ],
      result: '125× kazanç yüksek seste kırpılmaya yakındır; gürültülü ortamda trimpotu kısarak 25 – 50× kullan.',
    },
    code: {
      lang: 'cpp',
      title: '50 ms pencerede tepe-tepe ses genliği',
      src: `// MAX4466: OUT → A0, VCC → 3.3V, GND → GND
void setup() {
  Serial.begin(9600);
}

void loop() {
  unsigned long bas = millis();
  int enBuyuk = 0, enKucuk = 1023;
  while (millis() - bas < 50) {          // 50 ms ≈ 20 Hz'in bir periyodu
    int s = analogRead(A0);
    if (s > enBuyuk) enBuyuk = s;
    if (s < enKucuk) enKucuk = s;
  }
  float vpp = (enBuyuk - enKucuk) * 5.0 / 1023.0;
  Serial.println(vpp, 3);                // seri çizicide ses seviyesi
}`,
    },
    test: [
      'Modülü 3,3 V ile besle, sessiz ortamda OUT’u ölç: ≈ 1,65 V (VCC/2) olmalı.',
      'Multimetrenin AC kademesinde OUT’u ölçerken mikrofona konuş ya da ıslık çal: AC gerilim artmalı.',
      'Seri çizicide örnekleri izle: sessizlikte ≈ 338 (3,3 V beslemede, 5 V ADC referansıyla) çevresinde düz bir çizgi, seste salınım görünmeli.',
      'Trimpotu çevirerek kazancın değiştiğini gözle; aşırı kazançta dalganın tepeleri düzleşir (kırpılma).',
    ],
    trouble: [
      ['Sessizde bile büyük gürültü', 'Besleme gürültülü (USB 5 V): 3,3 V pinini kullan, VCC–GND’ye 10 µF ekle, kabloyu kısa tut.'],
      ['Seviye ölçümü anlamsız', 'Tek analogRead okunuyor: pencere içinde tepe-tepe ya da RMS hesapla.'],
      ['Yüksek seste dalga düzleşiyor', 'Çıkış kırpılıyor: trimpotla kazancı düşür.'],
      ['ESP32’de değerler kayık', 'ESP32 ADC’si doğrusal değil ve 3,3 V referanslı: analogReadMilliVolts kullan, kazancı ona göre ayarla.'],
    ],
    equiv: [
      ['MAX9814 modülü', 'Otomatik kazanç kontrollü (AGC); değişken ortam seslerinde kırpılmaz.'],
      ['KY-038 / LM393 ses sensörü', 'Basit eşik çıkışı (alkış algılama); ses kalitesi zayıf.'],
      ['INMP441 (I2S)', 'Dijital MEMS mikrofon; ESP32 ile ses kaydı ve FFT için.'],
      ['SPH0645 (I2S)', 'Düşük gürültülü I2S MEMS mikrofon.'],
    ],
    sim: 'Simülatörde modül VCC’den ≈ 3 mA çeken bir yük ve OUT ucunda 200 Ω iç dirençli bir kaynaktır. Çıkış bir ses dalgası değil, ses şiddeti ayarına bağlı bir doğru gerilimdir: V/VCC = 0,5 + 0,45 · (dB − 30) / 80, yani 30 dB’de VCC/2, 110 dB’de ≈ %95 VCC. Ses dalgası salınımı, kazanç trimpotu, kırpılma, gürültü ve frekans yanıtı modellenmez; bu yüzden tepe-tepe hesabı simülatörde ≈ 0 verir, seviye doğrudan analogRead’den okunur.',
  },
  uvsensor: {
    overview: [
      'GY-ML8511 modülü, LAPIS (ROHM) ML8511 UV sensörünü taşır. Entegre, 280 – 390 nm (UV-B ve UV-A) aralığına duyarlı bir fotodiyot ile dahili bir yükselteci birleştirir ve UV şiddetiyle doğrusal artan bir analog gerilim verir. Güneş kremi hatırlatıcısı, UV indeksi göstergesi, UV lamba testi ve hava istasyonlarında kullanılır.',
      'Çıkış, UV yokken ≈ 1 V’tur ve 3,3 V beslemede ≈ 0,12 – 0,13 V/(mW/cm²) eğimle artar; ≈ 15 mW/cm²’de ≈ 2,8 V’a ulaşır. Entegrenin EN (etkinleştirme) ucu LOW yapılınca bekleme kipine geçip ≈ 0,1 µA çeker; modülde EN genellikle 3,3 V’a bağlıdır. Sensör görünür ışığa da az da olsa duyarlıdır, bu yüzden düşük değerler güneş dışı ışık altında sıfıra tam inmeyebilir.',
      'Çıkış 3,3 V’a göre ölçeklenmiştir, ama Arduino Uno’nun ADC referansı 5 V’tur ve USB 5 V hattı oynaktır. Bu nedenle modülün 3,3 V’u aynı zamanda bir ADC girişine bağlanır ve UV gerilimi bu bilinen referansla oranlanarak hesaplanır. UV indeksi, şiddetten doğrudan doğrusal türetilemez (eritemal ağırlıklandırma gerekir); kaba göstergeler kalibrasyonla yapılır.',
    ],
    specsMore: [
      ['Sensör', 'ML8511 (LAPIS/ROHM), fotodiyot + yükselteç'],
      ['Duyarlı dalga boyu', '280 – 390 nm, tepe ≈ 365 nm'],
      ['Çıkış', '≈ 1,0 V (0 mW/cm²) … ≈ 2,8 V (15 mW/cm²)'],
      ['Bekleme kipi', 'EN = LOW, ≈ 0,1 µA'],
    ],
    absmax: [
      ['Besleme gerilimi (VDD)', '−0,3 … 4,6 V'],
      ['EN giriş gerilimi', '−0,3 … VDD + 0,3 V'],
      ['Çalışma sıcaklığı', '−20 … +70 °C'],
      ['Depolama sıcaklığı', '−30 … +85 °C'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '2,7', '3,3', '3,6', 'V'],
      ['Çalışma akımı', 'VDD = 3,3 V', '—', '300', '500', 'µA'],
      ['Bekleme akımı', 'EN = LOW', '—', '0,1', '1', 'µA'],
      ['Karanlık çıkış', '0 mW/cm²', '0,9', '1,0', '1,1', 'V'],
      ['Çıkış (10 mW/cm², 365 nm)', 'VDD = 3,3 V', '—', '≈ 2,2', '—', 'V'],
    ],
    package: [
      ['Entegre kılıfı', 'WQFN16 (4 × 4 × 0,8 mm), üst yüzde optik pencere'],
      ['Modül boyutu', '≈ 18 × 12 mm'],
      ['Konnektör', '3 – 5 pin (VIN, GND, OUT; bazı kartlarda 3V3 ve EN)'],
    ],
    formulas: [
      { name: 'Oranlı gerilim ölçümü', expr: 'VUV = 3,3 V · okunanUV / okunan3V3', note: 'İki okuma da aynı ADC referansıyla alınır, referans hatası birbirini götürür.' },
      { name: 'UV şiddeti', expr: 'E = (VUV − 0,99) · 15 / (2,8 − 0,99)   [mW/cm²]', note: 'Datasheet eğrisinin doğrusal yaklaşımı (yaygın kullanılan eşleme).' },
      { name: 'Eğim', expr: 'k ≈ (2,8 − 0,99) / 15 ≈ 0,12 V/(mW/cm²)', note: 'Sıcaklıkla birkaç yüzde değişir.' },
    ],
    example: {
      title: 'Uno ile oranlı ölçümden UV şiddeti',
      given: ['OUT → A0, modülün 3,3 V’u → A1', 'Okunan: A0 = 368, A1 = 675', 'Eşleme: 0,99 V → 0, 2,8 V → 15 mW/cm²'],
      steps: [
        'UV gerilimi: 3,3 · 368 / 675 ≈ 1,80 V.',
        'Şiddet: (1,80 − 0,99) · 15 / 1,81 ≈ 6,71 mW/cm².',
        'Bu değer açık havada öğle güneşinde orta düzey bir UV ışınımına karşılık gelir.',
      ],
      result: 'UV şiddeti ≈ 6,7 mW/cm²; 5 V referanstaki oynamadan bağımsız ölçülür.',
    },
    code: {
      lang: 'cpp',
      title: 'Oranlı ölçümle UV şiddeti',
      src: `// ML8511: OUT → A0, modülün 3,3 V'u → A1, VIN → 3.3V
float esle(float x, float a, float b, float c, float d) {
  return (x - a) * (d - c) / (b - a) + c;
}

void setup() {
  Serial.begin(9600);
}

void loop() {
  int uv = analogRead(A0);
  int ref = analogRead(A1);
  float v = 3.3 * uv / ref;                     // gerçek çıkış gerilimi
  float siddet = esle(v, 0.99, 2.8, 0.0, 15.0); // mW/cm²
  Serial.print(v, 2); Serial.print(" V  ");
  Serial.print(max(siddet, 0.0), 2); Serial.println(" mW/cm2");
  delay(500);
}`,
    },
    test: [
      'Modülü 3,3 V ile besle, kapalı odada OUT’u ölç: ≈ 1,0 V olmalı.',
      'Güneş ışığına ya da UV el fenerine (365 nm) tut: çıkış birkaç yüz mV ile 1 V arası yükselmeli.',
      'Cam pencerenin arkasında tekrarla: cam UV-B’yi süzdüğü için değer düşmeli.',
      'VIN’e yanlışlıkla 5 V verildiyse karanlık çıkışını yeniden ölç; 1 V’tan çok saptıysa entegre hasar görmüş olabilir.',
    ],
    trouble: [
      ['Değerler beklenenden yüksek ve oynak', 'Uno’nun 5 V referansı değişiyor: 3,3 V’u ayrı bir ADC girişinde ölçüp oranlı hesapla.'],
      ['İç mekânda bile sıfır olmuyor', 'Karanlık çıkışı ≈ 0,9 – 1,1 V arasında değişir: kendi sensörünün sıfır noktasını ölçüp formüle koy.'],
      ['Çıkış hiç değişmiyor', 'EN ucu LOW kalmış (bekleme kipi) ya da sensör penceresi kapalı: EN’i 3,3 V’a bağla, koruyucu bandı çıkar.'],
      ['5 V verildikten sonra garip değerler', 'Entegre 3,6 V’a kadar çalışır: 3,3 V kullan, sensörü değiştir.'],
    ],
    equiv: [
      ['VEML6075 (I2C)', 'UV-A ve UV-B ayrı kanallı, dijital; UV indeksi hesaplanabilir (üretimi durdu).'],
      ['GUVA-S12SD', 'Analog UV fotodiyot modülü (240 – 370 nm), basit ve ucuz.'],
      ['LTR390 (I2C)', 'UV + ortam ışığı sensörü, UV indeksi çıkışı.'],
      ['SI1145', 'Görünür + IR ışıktan UV indeksi tahmini (gerçek UV ölçmez).'],
    ],
    sim: 'Simülatörde modül VCC’den ≈ 3 mA çeken bir yük ve OUT ucunda 2 kΩ iç dirençli bir kaynaktır. Çıkış UV şiddeti ayarına bağlı ve beslemeyle orantılıdır: V/VCC = 0,3 + 0,55 · E / 15 mW/cm², yani 3,3 V’ta ≈ 0,99 V … 2,8 V. 5 V verilirse çıkış da orantılı büyür ve aşırı gerilim uyarısı yoktur. Görünür ışık duyarlılığı, sıcaklık etkisi, EN bekleme kipi ve tepki süresi modellenmez.',
  },
  adxl335: {
    overview: [
      'ADXL335, Analog Devices’ın üç eksenli, analog çıkışlı ±3 g MEMS ivmeölçeridir; GY-61 modülünde 3,3 V regülatör ve çıkış süzgeç kondansatörleriyle birlikte gelir. Her eksen için ayrı bir analog gerilim verir; eğim ölçme, sarsıntı/düşme algılama, adım sayar ve basit hareket kontrolü için kullanılır. Dijital arayüzü olmadığı için doğrudan analogRead() ile okunur.',
      'Silikon yonganın içinde yaylarla asılı küçük bir kütle ve onun çevresinde sabit plakalar vardır. İvme kütleyi yerinden oynatınca plakalar arasındaki diferansiyel kapasite değişir; entegre bunu demodüle edip gerilime çevirir. Çıkış oranlıdır (ratiometric): 0 g çıkışı VCC/2, hassasiyet ≈ VCC/10 V/g’dir (3 V beslemede 300 mV/g, 3,3 V’ta ≈ 330 mV/g). Yerçekimi de bir ivme olduğu için sensör masada düz dururken Z ekseni +1 g gösterir.',
      'Bant genişliği her eksen çıkışındaki kondansatörle ayarlanır: çıkış direnci 32 kΩ’dur ve f−3dB = 1 / (2π · 32 kΩ · C). GY-61’de 0,1 µF ile ≈ 50 Hz’dir. Çıkışlar yüksek empedanslı olduğundan uzun kablo ve çok kanallı ADC çoklayıcısı ölçümü bozabilir. Sensör 3,6 V’u aşmamalıdır; modülün VCC’sine 5 V verilebilir ama çıkışlar 3,3 V’a göre ölçeklidir.',
    ],
    specsMore: [
      ['Ölçüm aralığı', '±3 g (tipik ±3,6 g)'],
      ['Hassasiyet', '≈ VCC/10 V/g (3,3 V’ta ≈ 330 mV/g)'],
      ['0 g çıkışı', 'VCC / 2'],
      ['Çıkış direnci', '32 kΩ (bant genişliği kondansatörle seçilir)'],
    ],
    absmax: [
      ['Besleme gerilimi (entegre)', '−0,3 … 3,6 V'],
      ['Mekanik şok (güç verilmişken)', '10 000 g'],
      ['Düşme dayanımı', '1,2 m beton zemine'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
    ],
    elec: [
      ['Besleme gerilimi', 'entegre', '1,8', '3,0', '3,6', 'V'],
      ['Besleme akımı', 'VS = 3 V', '—', '350', '—', 'µA'],
      ['Hassasiyet', 'VS = 3 V', '270', '300', '330', 'mV/g'],
      ['0 g çıkışı (X, Y)', 'VS = 3 V', '1,35', '1,5', '1,65', 'V'],
      ['Gürültü yoğunluğu (X, Y)', '—', '—', '150', '—', 'µg/√Hz'],
      ['Bant genişliği (C yok)', 'X, Y / Z', '—', '1600 / 550', '—', 'Hz'],
    ],
    package: [
      ['Entegre kılıfı', 'LFCSP-16, 4 × 4 × 1,45 mm'],
      ['Modül (GY-61)', '≈ 21 × 16 mm'],
      ['Konnektör', '5 pin, 2,54 mm (VCC, X, Y, Z, GND)'],
      ['Eksen işareti', 'Kart üstünde X, Y oklarıyla basılı'],
    ],
    formulas: [
      { name: 'İvme', expr: 'a = (Vçıkış − VCC/2) / (VCC/10)   [g]', note: 'Oranlı çıkış: VCC değişse de g değeri korunur.' },
      { name: 'Tek eksenli eğim', expr: 'θ = asin(a) · 180 / π', note: '|a| ≤ 1 g için; 90° yakınında hassasiyet düşer.' },
      { name: 'İki eksenli eğim', expr: 'pitch = atan2(ax, √(ay² + az²))   ·   roll = atan2(ay, az)', note: 'Tüm açılarda kararlı.' },
      { name: 'Bant genişliği', expr: 'f−3dB = 1 / (2π · 32 kΩ · C)', note: '0,1 µF → ≈ 50 Hz.' },
    ],
    example: {
      title: 'X ekseni geriliminden eğim açısı',
      given: ['Modül 3,3 V ile besleniyor (Uno ADC referansı 5 V)', 'X çıkışı: 1,815 V', '0 g = 1,65 V, hassasiyet = 0,33 V/g'],
      steps: [
        'İvme: (1,815 − 1,65) / 0,33 = 0,5 g.',
        'Eğim: asin(0,5) = 30°.',
        'Uno’da analogRead karşılığı: 1,815 / 5 · 1023 ≈ 371.',
      ],
      result: 'Kart X ekseni yönünde ≈ 30° eğik.',
    },
    code: {
      lang: 'cpp',
      title: 'Üç eksen g değeri ve eğim açıları',
      src: `// ADXL335 (GY-61): X → A0, Y → A1, Z → A2, VCC → 3.3V
const float VCC = 3.3;

float g(int pin) {
  float v = analogRead(pin) * 5.0 / 1023.0;   // Uno ADC referansı 5 V
  return (v - VCC / 2) / (VCC / 10);
}

void setup() { Serial.begin(9600); }

void loop() {
  float ax = g(A0), ay = g(A1), az = g(A2);
  float pitch = atan2(ax, sqrt(ay * ay + az * az)) * 180 / PI;
  float roll = atan2(ay, az) * 180 / PI;
  Serial.print(pitch, 1); Serial.print("  ");
  Serial.println(roll, 1);
  delay(100);
}`,
    },
    test: [
      'Kartı masaya düz koy: X ve Y ≈ VCC/2 (3,3 V’ta ≈ 1,65 V), Z ≈ VCC/2 + 0,33 V (≈ 1,98 V) olmalı.',
      'Kartı ters çevir: Z ≈ 1,32 V’a (−1 g) inmeli.',
      'Kartı X ekseni aşağı bakacak şekilde dik tut: X ≈ +1 g ya da −1 g, diğerleri ≈ 0 g olmalı.',
      'Altı yüzdeki ±1 g değerlerinden her eksenin sıfır kaymasını ve hassasiyetini hesapla (altı yüz kalibrasyonu).',
    ],
    trouble: [
      ['Düz dururken X/Y sıfır değil', 'Sıfır kayması (±150 mV’a kadar) normaldir: altı yüz kalibrasyonuyla her eksenin ortasını ölç.'],
      ['Değerler 5 V referansla kayık', 'Çıkış 3,3 V’a göre: ADC referansını hesapta kullan ya da AREF’e 3,3 V bağlayıp analogReference(EXTERNAL) seç (gerçek kartta).'],
      ['Okumalar çok gürültülü', 'Bant genişliği yüksek ya da kablo uzun: çıkış kondansatörünü büyüt, birkaç okumanın ortalamasını al.'],
      ['Titreşimde açı sapıyor', 'İvmeölçer doğrusal ivmeyi de görür: hareketli sistemlerde jiroskopla birleştir (MPU6050, tamamlayıcı süzgeç).'],
    ],
    equiv: [
      ['ADXL345 (I2C/SPI)', 'Dijital, ±2/4/8/16 g, 13 bit; serbest düşme ve tık algılama kesmeleri.'],
      ['MPU6050', 'İvmeölçer + jiroskop; titreşimde kararlı açı için.'],
      ['ADXL337', 'Aynı ailenin ±3 g düşük güçlü sürümü.'],
      ['ADXL377', '±200 g; darbe ve çarpışma ölçümü.'],
    ],
    sim: 'Simülatörde modül VCC’den ≈ 0,35 mA çeker; her eksen çıkışı 32 kΩ iç dirençli bir kaynak olarak V = VCC · (0,5 + 0,1 · a) üretir (a, ayarlanan ivme, ±3 g’de sınırlanır). Çıkışlar oranlıdır: hangi besleme verilirse ona göre ölçeklenir ve 3,6 V üstü için uyarı yoktur. Gürültü, sıfır kayması, eksenler arası etkileşim, bant genişliği ve sıcaklık kayması modellenmez.',
  },
  flex: {
    overview: [
      'Esneklik (flex) sensörü, büküldükçe direnci artan ince ve esnek bir şerittir. Spectra Symbol’ün 2,2" (56 mm) modeli en yaygın olanıdır. Robot el eldivenleri, parmak hareketi algılama, kapı/kapak açısı, oyun kontrolcüleri ve giyilebilir projelerde kullanılır.',
      'Şeridin bir yüzüne karbon içeren iletken mürekkep basılmıştır. Düz dururken direnci ≈ 25 kΩ’dur; mürekkepli yüz dışarıda kalacak şekilde büküldüğünde mürekkep tabakası gerilir, iletken parçacıklar arasında mikro çatlaklar açılır ve direnç artar (90°’de ≈ 100 kΩ civarı). Ters yöne bükmek direnci çok az değiştirir ve sensöre zarar verebilir. Tepki yaklaşık doğrusaldır ama sensörden sensöre ±%30’a varan fark ve histerezis vardır.',
      'Mikrodenetleyiciyle okumak için sabit bir dirençle gerilim bölücü kurulur; sabit direnç sensörün çalışma aralığının ortasına yakın seçilir (ör. 47 kΩ). Bacakların sensöre girdiği bölge en zayıf noktadır: burası bükülmemeli, ısı daralan makaron ya da sert bir destekle korunmalıdır.',
    ],
    specsMore: [
      ['Model', 'Spectra Symbol 2,2" (SEN-10264 benzeri)'],
      ['Etkin uzunluk', '≈ 56 mm (toplam ≈ 74 mm)'],
      ['Düz direnç', '25 kΩ ±%30'],
      ['Bükülme direnci (90°)', '≈ 2 – 4 × düz direnç (≈ 100 kΩ)'],
    ],
    absmax: [
      ['Güç (sürekli / tepe)', '0,5 W / 1 W'],
      ['Bükülme yönü', 'Yalnız mürekkepli yüz dışarıda; ters bükme hasar verir'],
      ['Bacak bölgesi', 'Bükülmez — iletken mürekkep kopar'],
      ['Çalışma sıcaklığı', '−35 … +80 °C'],
    ],
    elec: [
      ['Düz direnç', '0°', '17,5', '25', '32,5', 'kΩ'],
      ['Bükülü direnç', '90°', '—', '≈ 100', '—', 'kΩ'],
      ['Ömür', 'bükülme çevrimi', '1 000 000', '—', '—', 'çevrim'],
      ['Histerezis', '—', '—', '≈ %7', '—', '—'],
    ],
    package: [
      ['Kalınlık', '≈ 0,43 mm'],
      ['Genişlik', '≈ 6,35 mm'],
      ['Bacaklar', '2 adet, 2,54 mm aralıklı, krimp tipi'],
    ],
    formulas: [
      { name: 'Bölücü çıkışı', expr: 'Vout = VCC · Rsabit / (Rsabit + Rflex)', note: 'Flex üst kolda: büküldükçe Vout düşer.' },
      { name: 'Flex direnci', expr: 'Rflex = Rsabit · (VCC − Vout) / Vout', note: 'Vout ölçülerek direnç geri hesaplanır.' },
      { name: 'Açı (doğrusal yaklaşım)', expr: 'θ ≈ 90° · (Rflex − Rdüz) / (R90 − Rdüz)', note: 'Rdüz ve R90 her sensör için ölçülerek kalibre edilir.' },
    ],
    example: {
      title: '47 kΩ bölücüyle çözünürlük',
      given: ['VCC = 5 V, Rsabit = 47 kΩ (alt kol)', 'Rflex: 0° → 25 kΩ, 90° → 100 kΩ', 'Uno ADC: 10 bit'],
      steps: [
        'Düz: Vout = 5 · 47 / (47 + 25) ≈ 3,26 V.',
        '90°: Vout = 5 · 47 / (47 + 100) ≈ 1,60 V.',
        'ADC farkı: (3,26 − 1,60) / 5 · 1023 ≈ 341 basamak.',
        'Çözünürlük: 341 / 90 ≈ 3,8 basamak/derece.',
      ],
      result: '47 kΩ ile 0 – 90° arası ≈ 341 ADC basamağına yayılır; bir derecelik değişim bile algılanır.',
    },
    code: {
      lang: 'cpp',
      title: 'Bükülme açısını servo açısına aktarmak',
      src: `// 5V → Flex → A0 → 47 kΩ → GND; servo → 9
Servo parmak;
const int DUZ = 667, BUKULU = 327;   // kalibrasyonla ölçülen değerler

void setup() {
  Serial.begin(9600);
  parmak.attach(9);
}

void loop() {
  int d = analogRead(A0);
  int aci = constrain(map(d, DUZ, BUKULU, 0, 90), 0, 90);
  parmak.write(aci);                  // robot parmağı aynı açıda bükülür
  Serial.println(aci);
  delay(30);
}`,
    },
    test: [
      'Sensörü düz bırakıp iki ucu arasını Ω kademesinde ölç: ≈ 20 – 30 kΩ olmalı.',
      'Mürekkepli yüz dışarıda olacak şekilde yavaşça 90° bük: direnç düzenli şekilde artmalı (≈ 2 – 4 kat).',
      'Sensörü yeniden düzleştir: değer başlangıca birkaç kΩ farkla dönmeli (histerezis).',
      'Okuma aniden sonsuz (OL) oluyorsa bacak bölgesinde kopma vardır.',
    ],
    trouble: [
      ['Bükünce değer çok az değişiyor', 'Sensör ters yöne bükülüyor: mürekkepli yüz dışarıda olmalı; ya da sabit direnç çok farklı seçilmiş (47 kΩ dene).'],
      ['Okuma ara sıra sonsuz oluyor', 'Bacak dibinde çatlak: o bölgeyi sert bir destekle ve makaronla sabitle; lehim yerine krimp konnektör kullan.'],
      ['Aynı açıda farklı değerler', 'Histerezis ve sıcaklık etkisi: birkaç okumanın ortalamasını al, kalibrasyonu kullanım koşulunda yap.'],
      ['İki sensörün değerleri çok farklı', 'Parça farkı ±%30’a varır: her sensörü ayrı kalibre et.'],
    ],
    equiv: [
      ['Flex sensör 4,5"', 'Aynı ilke, daha uzun (≈ 112 mm); kol/dirsek bükülmesi.'],
      ['Potansiyometre + mafsal', 'Doğrusal, tekrarlanabilir açı ölçümü; mekanik bağlantı gerekir.'],
      ['IMU (MPU6050) parmakta', 'Açıyı doğrudan ölçer, daha karmaşık.'],
      ['İletken kumaş/iplik sensör', 'Giyilebilir projelerde dikilebilir alternatif.'],
    ],
    sim: 'Simülatör esneklik sensörünü iki uçlu doğrusal bir direnç olarak çözer: R = 25 kΩ + 75 kΩ · (θ / 90°), yani düzken 25 kΩ, 90°’de 100 kΩ. Bükülme açısı özelliklerden ayarlanır. Bükülme yönü, histerezis, parça farkı, sıcaklık etkisi ve mekanik kopma modellenmez.',
  },
  fsr: {
    overview: [
      'FSR402, Interlink Electronics’in kuvvete duyarlı direncidir (Force Sensitive Resistor): 18 mm çaplı yuvarlak bir aktif alana bastırıldıkça direnci düşer. Dokunmatik tuş, oturma/ağırlık algılama, robot tutucu kuvvet geri bildirimi, elektronik davul pedi ve oyun kontrolcülerinde kullanılır.',
      'Sensör iki ince polimer filmden oluşur: birinde iç içe geçmiş iletken parmak elektrotlar, diğerinde yarı iletken mürekkep vardır; aralarında ince bir boşluk bırakan yapışkan ara katman bulunur. Kuvvet uygulandıkça mürekkep elektrotlara daha geniş alanda değer ve direnç düşer. Dokunulmadığında direnç 10 MΩ’un üstündedir; ≈ 0,2 N civarında “açılır” ve ≈ 10 kg (100 N) civarında birkaç yüz ohma iner. Direnç ile kuvvet arasındaki ilişki log-log ölçekte yaklaşık doğrusaldır (R ∝ F^−1).',
      'FSR hassas bir tartı değildir: parçadan parçaya ±%6 – 25 fark, ≈ %10 histerezis ve sürekli yük altında yavaş kayma (creep) gösterir. Basma, aktif alanın ortasına ve düz bir yüzey üzerinden yapılmalıdır; keskin ya da küçük uçlu bir cisimle bastırmak okumaları büyük ölçüde değiştirir. Bacaklar ısıya duyarlıdır, lehim yerine krimp ya da vidalı konnektör önerilir.',
    ],
    specsMore: [
      ['Model', 'Interlink FSR 402 (Ø18,3 mm aktif alan)'],
      ['Açılma kuvveti', '≈ 0,2 N'],
      ['Kuvvet aralığı', '≈ 0,2 – 100 N'],
      ['Histerezis', '≈ %10 (ortalama)'],
    ],
    absmax: [
      ['Akım', '≈ 1 mA/cm² uygulanan kuvvet alanı (sürekli)'],
      ['Kuvvet', '≈ 100 N üstünde doyum; aşırı yük filmleri kalıcı ezebilir'],
      ['Lehimleme', 'Önerilmez (film erir); krimp konnektör kullan'],
      ['Çalışma sıcaklığı', '−30 … +70 °C'],
    ],
    elec: [
      ['Dokunulmamış direnç', 'F = 0', '10', '—', '—', 'MΩ'],
      ['Direnç', 'F ≈ 1 N', '—', '≈ 30', '—', 'kΩ'],
      ['Direnç', 'F ≈ 100 N', '—', '≈ 250', '—', 'Ω'],
      ['Tekrarlanabilirlik (aynı parça)', '—', '—', '±2', '—', '%'],
      ['Parçalar arası fark', 'aynı üretim partisi', '—', '±6', '—', '%'],
      ['Tepki süresi', 'mekanik', '—', '< 3', '—', 'µs'],
    ],
    package: [
      ['Toplam uzunluk', '≈ 56 mm (kuyruk dahil)'],
      ['Kalınlık', '≈ 0,45 mm'],
      ['Bacaklar', '2 adet, 2,54 mm aralıklı (dişi konnektöre takılır)'],
    ],
    formulas: [
      { name: 'Bölücü çıkışı', expr: 'Vout = VCC · Rsabit / (Rsabit + RFSR)', note: 'FSR üst kolda: bastırdıkça Vout yükselir.' },
      { name: 'FSR direnci', expr: 'RFSR = Rsabit · (VCC − Vout) / Vout', note: 'Ölçülen Vout’tan hesaplanır.' },
      { name: 'Kuvvet (log-log yaklaşım)', expr: 'F ≈ (k / RFSR)^(1/n)   (n ≈ 1)', note: 'k ve n bilinen ağırlıklarla kalibre edilir; simülatörde k = 30 000, n = 1,05.' },
      { name: 'İletkenlik', expr: 'G = 1 / RFSR ∝ F', note: 'Doğrusala daha yakın bir ölçek; ağırlık göstergelerinde kullanılır.' },
    ],
    example: {
      title: '10 kΩ bölücüyle 10 N’luk basma',
      given: ['VCC = 5 V, Rsabit = 10 kΩ (alt kol)', 'Model: RFSR = 30 000 / F^1,05 Ω'],
      steps: [
        'Direnç: 30 000 / 10^1,05 ≈ 2674 Ω.',
        'Çıkış: 5 · 10 / (10 + 2,674) ≈ 3,95 V.',
        'Karşılaştırma: 1 N’da RFSR = 30 kΩ → Vout = 5 · 10 / 40 = 1,25 V.',
      ],
      result: '10 N (≈ 1 kg) basmada çıkış ≈ 3,95 V; hafif dokunuştan sıkıca basmaya kadar geniş bir gerilim aralığı elde edilir.',
    },
    code: {
      lang: 'cpp',
      title: 'Basma kuvvetini üç seviyede göstermek',
      src: `// 5V → FSR → A0 → 10 kΩ → GND
void setup() {
  Serial.begin(9600);
}

void loop() {
  int d = analogRead(A0);
  float v = d * 5.0 / 1023.0;
  if (d < 10) Serial.println("Dokunma yok");
  else {
    float r = 10000.0 * (5.0 - v) / v;          // FSR direnci (Ω)
    Serial.print("R = "); Serial.print(r, 0);
    Serial.println(d < 300 ? "  hafif" : d < 700 ? "  orta" : "  guclu");
  }
  delay(200);
}`,
    },
    test: [
      'Sensöre dokunmadan Ω kademesinde ölç: açık devre (OL) ya da > 10 MΩ okunmalı.',
      'Parmakla hafifçe bastır: direnç onlarca kΩ’a, sıkıca basınca birkaç yüz Ω – 1 kΩ’a inmeli.',
      'Bilinen ağırlıkları (100 g, 500 g, 1 kg) düz bir disk üzerinden koyup değerleri kaydet: kendi kalibrasyon eğrini çıkar.',
      'Aynı ağırlıkla tekrar ölç: değerler ±%2 – 5 içinde tekrarlanmalı.',
    ],
    trouble: [
      ['Ağırlık sabitken değer yavaşça değişiyor', 'Kayma (creep) olağandır: ölçümü kuvvet uygulandıktan hemen sonra al, hassas tartı için yük hücresi kullan.'],
      ['Aynı kuvvette farklı değerler', 'Kuvvet aktif alanın farklı yerlerine geliyor: alandan biraz küçük, düz bir basma diski (puck) kullan.'],
      ['Hafif dokunuşta hiç değişim yok', 'Açılma kuvvetinin (≈ 0,2 N) altında; daha büyük sabit direnç (47 – 100 kΩ) hassasiyeti artırır.'],
      ['Bacakları lehimledikten sonra çalışmıyor', 'Isı filmi bozdu: krimp ya da dişi konnektör kullan, sensörü değiştir.'],
    ],
    equiv: [
      ['FSR 406 (kare, 38 mm)', 'Daha geniş alan; oturma ve ayak basıncı algılama.'],
      ['Yük hücresi + HX711', 'Gram düzeyinde hassas ve doğrusal ağırlık ölçümü.'],
      ['Velostat levha', 'Kendi şekline kesilebilen ucuz basınç malzemesi; giyilebilir projeler.'],
      ['Kapasitif dokunmatik (TTP223)', 'Yalnız dokunma var/yok; kuvvet ölçmez.'],
    ],
    sim: 'Simülatör FSR’yi iki uçlu bir direnç olarak çözer: kuvvet 0,2 N’un altındayken 10 MΩ, üstünde R = 30 000 / F^1,05 Ω (250 Ω – 10 MΩ arasında sınırlı); ≈ 100 N’da ≈ 250 Ω’a iner. Kuvvet özelliklerden ayarlanır. Histerezis, kayma (creep), parça farkı, basma alanı etkisi ve sıcaklık modellenmez.',
  },
  wheelenc: {
    overview: [
      'Tekerlek enkoderi, motor miline takılan 20 delikli plastik bir disk ile bu diskin iki yanını saran optik çatal sensörden (IR LED + fototransistör, ör. ITR9608 / H206) oluşur. Disk döndükçe ışık deliklerden geçip kesilir; LM393 karşılaştırıcı bunu temiz bir kare dalgaya çevirir. Robot arabalarda gidilen yolu, hızı ve dönüş açısını ölçmenin en ucuz yoludur (odometri).',
      'Her delik bir darbe üretir: 20 delikli diskte bir tekerlek turu 20 darbedir. Darbeler mikrodenetleyicide kesme (attachInterrupt) ile sayılır; tur = darbe / 20, yol = tur · tekerlek çevresi. Hem yükselen hem düşen kenar (CHANGE) sayılırsa çözünürlük iki katına (40 kenar/tur) çıkar. Belirli bir sürede sayılan darbe hızı verir; sol ve sağ tekerleklerin farkı robotun ne kadar döndüğünü gösterir.',
      'Bu sensör tek kanallıdır: dönüş yönünü bilemez, yön motor komutundan çıkarılır. Tekerlek kayarsa, disk milde boşluklu oturursa ya da darbe sınırda titrerse (diskin kenarı tam ışık yolunda durursa) sayım hatalı olur. Daha hassas uygulamalarda iki kanallı (kuadratür) manyetik ya da optik enkoderli motorlar kullanılır.',
    ],
    specsMore: [
      ['Disk', '20 yuva (delik), Ø ≈ 25 mm'],
      ['Optik çatal aralığı', '≈ 5 mm'],
      ['Karşılaştırıcı', 'LM393, D0 dijital çıkış + A0 analog çıkış'],
      ['Çözünürlük (Ø66 mm teker)', '≈ 10,4 mm/darbe (CHANGE ile ≈ 5,2 mm)'],
    ],
    absmax: [
      ['Besleme gerilimi', '≈ 5,5 V'],
      ['IR LED akımı (sensör)', '≈ 50 mA (kart üstü dirençle sınırlı)'],
      ['D0 çıkış akımı', '≈ 16 mA (LM393)'],
      ['Darbe frekansı', 'Fototransistör yükselme süresiyle sınırlı (≈ birkaç kHz)'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '3,3', '5,0', '5,5', 'V'],
      ['Besleme akımı', 'VCC = 5 V', '—', '≈ 12', '≈ 20', 'mA'],
      ['D0 LOW gerilimi', 'Isink = 4 mA', '—', '0,2', '0,4', 'V'],
      ['Darbe sayısı', 'bir tur', '—', '20', '—', 'darbe'],
      ['En yüksek ölçülebilir hız', '20 darbe/tur, ≈ 2 kHz', '—', '≈ 6000', '—', 'dev/dk'],
    ],
    package: [
      ['Kart boyutu', '≈ 32 × 14 mm, çatal yüksekliği ≈ 11 mm'],
      ['Konnektör', '4 pin, 2,54 mm (VCC, GND, D0, A0)'],
      ['Montaj', '1 × Ø3 mm delik, şasiye diskin hizasında'],
    ],
    formulas: [
      { name: 'Gidilen yol', expr: 's = (darbe / N) · π · D', note: 'N = 20 delik, D = tekerlek çapı.' },
      { name: 'Hız', expr: 'v = (Δdarbe / N) · π · D / Δt', note: 'Δt ör. 100 ms; düşük hızda pencereyi büyüt ya da darbe arası süreyi ölç.' },
      { name: 'Yerinde 90° dönüş', expr: 'darbe = (π · W / 4) / (π · D / N)', note: 'W iki tekerlek arası açıklık (iz genişliği).' },
      { name: 'Dönüş açısı (odometri)', expr: 'Δθ = (ssağ − ssol) / W', note: 'Radyan; derece için · 180 / π.' },
    ],
    example: {
      title: 'Tam 1 m gitmek ve yerinde 90° dönmek',
      given: ['Tekerlek: Ø66 mm (TT motor tekeri)', 'Disk: 20 delik', 'İz genişliği W = 130 mm'],
      steps: [
        'Çevre: π · 66 ≈ 207,3 mm → darbe başına 207,3 / 20 ≈ 10,37 mm.',
        '1 m için: 1000 / 10,37 ≈ 96,5 → 97 darbe.',
        'Yerinde 90° dönüşte her tekerleğin yolu: π · 130 / 4 ≈ 102,1 mm → 102,1 / 10,37 ≈ 9,8 → 10 darbe (bir tekerlek ileri, diğeri geri).',
        'Hız: 0,5 s’de 20 darbe → 2 tur/s → 2 · 0,2073 ≈ 0,41 m/s.',
      ],
      result: '1 m ≈ 97 darbe, 90° dönüş ≈ 10 darbe/tekerlek; ±1 darbe hata ≈ ±1 cm ya da ≈ ±9°’ye karşılık gelir.',
    },
    code: {
      lang: 'cpp',
      title: 'Kesmeyle darbe sayıp yol ve hız hesaplamak',
      src: `// Enkoder D0 → 2 (kesme pini), VCC → 5V
volatile long darbe = 0;
void say() { darbe++; }

const float CEVRE = 3.1416 * 66.0;   // mm
long onceki = 0;

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);
  attachInterrupt(digitalPinToInterrupt(2), say, RISING);
}

void loop() {
  delay(500);
  noInterrupts(); long n = darbe; interrupts();
  float yol = n / 20.0 * CEVRE / 10.0;                 // cm
  float hiz = (n - onceki) / 20.0 * CEVRE / 0.5;       // mm/s
  onceki = n;
  Serial.print(yol); Serial.print(" cm  ");
  Serial.print(hiz); Serial.println(" mm/s");
}`,
    },
    test: [
      'Modülü besle, çatalın arasına bir kâğıt sok ve çıkar: D0 LED’i ve D0 ucu her geçişte değişmeli.',
      'Diski elle yavaşça bir tur çevirirken seri monitörde sayacı izle: tam olarak 20 darbe (CHANGE ile 40) artmalı.',
      'A0 ucunu ölç: delik hizasında ve dolu kısımda belirgin farklı iki gerilim okunmalı.',
      'Motoru sabit hızda döndürüp hız okumasının kararlı olduğunu (± 1 darbe) doğrula.',
    ],
    trouble: [
      ['Bir turda 20’den fazla darbe', 'Kenar titremesi (disk ışık yolunun sınırında): kesme içinde 1 ms’den kısa aralıklı darbeleri yok say ya da D0’a 10 nF kondansatör ekle.'],
      ['Hiç darbe gelmiyor', 'D0 kesme pinine (Uno: 2 ya da 3) bağlı değil ya da disk çatalın içinden geçmiyor: hizalamayı kontrol et.'],
      ['Robot 1 m yerine 95 cm gidiyor', 'Tekerlek çapı gerçekte farklı ya da kayıyor: 10 tur atıp ölçülen yolla çevreyi kalibre et.'],
      ['Seri yazdırırken sayaç bozuluyor', 'Çok baytlı değişken kesmeyle aynı anda okunuyor: noInterrupts / interrupts arasında kopyala, değişkeni volatile yap.'],
    ],
    equiv: [
      ['Kuadratür enkoderli motor (N20 / JGA25)', 'İki kanal: yön bilgisi ve yüzlerce darbe/tur çözünürlük.'],
      ['Hall etkili tekerlek enkoderi', 'Mıknatıslı disk; tozdan ve ortam ışığından etkilenmez.'],
      ['AS5600 manyetik açı sensörü', 'Mutlak açı, 12 bit; tek tur içinde hassas konum.'],
      ['Optik fare sensörü (PMW3901)', 'Zemine bakarak kaymadan bağımsız yer değiştirme ölçer.'],
    ],
    sim: 'Simülatörde enkoder VCC’den ≈ 12 mA çeker. Disk, özelliklerdeki “bir delik / bir tur çevir” düğmeleriyle ya da robot dünyasında tekerleğin dönüşüyle ilerler; her delik iki kenar (HIGH ve LOW) üretir, kenarlar arası en az 0,25 ms’dir (en çok 4 kHz). D0 ucu 220 Ω üzerinden VCC’ye ya da GND’ye bağlanır, A0 ucu ışık geçerken VCC’nin %92’sini, kesilince %8’ini verir. Yön, kenar titremesi, tekerlek kayması ve trimpot eşiği modellenmez.',
  },
  linearray5: {
    overview: [
      '5’li çizgi sensörü dizisi, aynı kart üzerinde 16 mm aralıklarla dizilmiş beş TCRT5000 yansımalı IR sensör taşır. Her sensörün kendi analog çıkışı vardır; böylece robot yalnızca “çizgi var/yok” değil, çizginin sensör dizisine göre tam olarak nerede olduğunu da bilir. PID kontrollü hızlı çizgi izleyen yarış robotlarının standart sensörüdür.',
      'Her kanalda IR LED zemine ışık gönderir, fototransistör yansıyanı ölçer. Bu kartta çıkış, siyah çizgi üstünde yüksek (≈ 4,5 V), beyaz zeminde düşük (≈ 0,5 V) olacak şekilde düzenlenmiştir. Çizginin konumu, kanalların ağırlıklı ortalamasıyla −2 … +2 arasında sürekli bir değer olarak bulunur; bu “hata” değeri PID denetleyiciye verilir ve iki motorun hız farkı buna göre ayarlanır.',
      'Gerçek zeminde her kanalın beyaz ve siyah değerleri biraz farklıdır; bu yüzden açılışta robot çizginin üzerinde birkaç kez sağa sola gezdirilerek her kanalın en küçük ve en büyük değeri kaydedilir (kalibrasyon) ve okumalar 0 – 1000 arasına ölçeklenir. Sensörlerin zemine yüksekliği (≈ 5 – 15 mm) sabit tutulmalı, güneş ışığı ve parlak zeminlerden kaçınılmalıdır.',
    ],
    specsMore: [
      ['Sensör sayısı', '5 × TCRT5000'],
      ['Sensör aralığı', '16 mm (toplam açıklık 64 mm)'],
      ['Çıkış', '5 analog kanal (S1 en sol … S5 en sağ)'],
      ['Çıkış aralığı (5 V)', '≈ 0,5 V (beyaz) … ≈ 4,5 V (siyah)'],
    ],
    absmax: [
      ['Besleme gerilimi', '≈ 5,5 V'],
      ['Toplam IR LED akımı', '≈ 5 × 20 mA (kart üstü dirençlerle sınırlı)'],
      ['TCRT5000 LED akımı', '60 mA (kanal başına)'],
      ['Çalışma sıcaklığı', '−25 … +85 °C'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '4,5', '5,0', '5,5', 'V'],
      ['Besleme akımı', '5 LED açık', '—', '≈ 100', '—', 'mA'],
      ['Çıkış (beyaz zemin)', 'yükseklik ≈ 8 mm', '—', '≈ 0,5', '—', 'V'],
      ['Çıkış (siyah çizgi)', 'yükseklik ≈ 8 mm', '—', '≈ 4,5', '—', 'V'],
      ['Önerilen yükseklik', '—', '5', '8', '15', 'mm'],
    ],
    package: [
      ['Kart boyutu', '≈ 80 × 20 mm'],
      ['Konnektör', '7 pin, 2,54 mm (VCC, GND, S1 … S5)'],
      ['Montaj', '2 × Ø3 mm delik, sensörler aşağı bakacak şekilde'],
    ],
    formulas: [
      { name: 'Kalibre okuma', expr: 'ni = 1000 · (vi − mini) / (maxi − mini)', note: 'Her kanal için beyaz (min) ve siyah (max) değerleriyle.' },
      { name: 'Çizgi konumu', expr: 'x = Σ(ni · pi) / Σ ni   (pi = −2, −1, 0, 1, 2)', note: '0 = ortada; işaret, çizginin hangi tarafta kaldığını verir.' },
      { name: 'PID düzeltmesi', expr: 'u = Kp · e + Ki · Σe · Δt + Kd · Δe / Δt', note: 'e = x; sol motor = taban + u, sağ motor = taban − u.' },
      { name: 'Konum (mm)', expr: 'xmm = x · 16 mm', note: 'Sensör aralığı 16 mm.' },
    ],
    example: {
      title: 'Ağırlıklı ortalamayla çizgi konumu ve P düzeltmesi',
      given: ['Kalibre okumalar: S1…S5 = 100, 200, 900, 600, 100', 'Konum ağırlıkları: −2, −1, 0, +1, +2', 'Kp = 60, taban hız = 150 (PWM)'],
      steps: [
        'Pay: 100·(−2) + 200·(−1) + 900·0 + 600·1 + 100·2 = 400.',
        'Payda: 100 + 200 + 900 + 600 + 100 = 1900.',
        'Konum: x = 400 / 1900 ≈ +0,21 → çizgi ortanın ≈ 3,4 mm sağında.',
        'P düzeltmesi: u = 60 · 0,21 ≈ 12,6 → sol motor ≈ 163, sağ motor ≈ 137: robot sağa döner.',
      ],
      result: 'Çizgi hafif sağda (x ≈ +0,21); sağ motor yavaşlatılarak robot çizgiye geri döndürülür.',
    },
    code: {
      lang: 'cpp',
      title: 'Beş kanaldan çizgi konumu hesaplamak',
      src: `// S1…S5 → A0…A4, VCC → 5V
const int PIN[5] = {A0, A1, A2, A3, A4};
const int AGIRLIK[5] = {-2, -1, 0, 1, 2};
const int BEYAZ = 100, SIYAH = 900;   // kalibrasyon değerleri

void setup() { Serial.begin(9600); }

void loop() {
  long pay = 0, payda = 0;
  for (int i = 0; i < 5; i++) {
    int n = constrain(map(analogRead(PIN[i]), BEYAZ, SIYAH, 0, 1000), 0, 1000);
    pay += (long)n * AGIRLIK[i];
    payda += n;
  }
  if (payda < 200) Serial.println("Cizgi kayboldu");
  else Serial.println((float)pay / payda, 2);   // −2 … +2
  delay(20);
}`,
    },
    test: [
      'Kartı beyaz zeminin 8 mm üstüne tut: beş çıkış da ≈ 0,5 V (analogRead ≈ 100) civarında olmalı.',
      'Siyah bandı her sensörün altından sırayla geçir: yalnız o kanal ≈ 4,5 V’a çıkmalı.',
      'IR LED’leri telefon kamerasıyla kontrol et: beşi de parlamalı.',
      'Bandı yavaşça soldan sağa kaydırırken hesaplanan konumun −2’den +2’ye düzgün değiştiğini izle.',
    ],
    trouble: [
      ['Bir kanal hep farklı okuyor', 'Sensör eğik lehimlenmiş ya da LED’i zayıf: kalibrasyonla her kanalı ayrı ölçekle, gerekirse sensörü düzelt.'],
      ['Robot çizgi üzerinde zikzak çiziyor', 'Kp çok büyük ya da Kd yok: Kp’yi azalt, salınımı sönümlemek için Kd ekle.'],
      ['Keskin virajda çizgiyi kaybediyor', 'Çizgi tüm sensörlerin dışına çıktı: son bilinen konumun işaretini sakla ve o yöne sert dön.'],
      ['Güneşli ortamda okumalar yükseliyor', 'Ortam IR ışığı: sensörlerin etrafına ışık kalkanı yap, yüksekliği azalt.'],
    ],
    equiv: [
      ['Pololu QTR-8A / QTR-8RC', '8 sensörlü; RC sürümü dijital pinle zaman ölçerek okur.'],
      ['Tek TCRT5000 modülleri (2 – 3 adet)', 'Daha ucuz, yalnız dijital; basit açık/kapalı çizgi izleme.'],
      ['Renk sensörü (TCS34725)', 'Renkli işaretleri ve kavşak kodlarını ayırt etmek için ek sensör.'],
      ['Kamera (OpenMV, ESP32-CAM)', 'Çizgiyi ileriden görür; çok hızlı robotlarda ön görüş.'],
    ],
    sim: 'Simülatörde dizi VCC’den ≈ 100 mA çeker; her kanal 4,7 kΩ iç dirençli bir kaynak olarak V = VCC · (0,1 + 0,8 · siyahlık) üretir (beyaz %0 → ≈ 0,5 V, siyah %100 → ≈ 4,5 V, 5 V beslemede). Siyahlık değerleri özelliklerden ya da robot dünyasında her sensörün altındaki zeminden gelir. Sensör yüksekliği, ortam ışığı, kanal farkları ve gürültü modellenmez.',
  },
  sharpir: {
    overview: [
      'Sharp GP2Y0A21YK0F, 10 – 80 cm arasındaki mesafeyi kızılötesi üçgenlemeyle ölçen analog çıkışlı bir mesafe sensörüdür. Sumo ve labirent robotlarında rakip/duvar algılama, el hareketiyle kontrol ve seviye ölçümü için kullanılır. Ultrasonik sensörlere göre ışını dardır, yüzeyin sert ya da yumuşak olmasından etkilenmez ve yazılım tarafında tetikleme gerektirmez.',
      'Sensörün içinde bir IR LED ve bir konum algılayıcı (PSD, position sensitive detector) vardır. LED karşıdaki yüzeye bir ışık noktası düşürür; yansıyan ışık mercekten geçip PSD üzerinde bir noktaya odaklanır. Cisim yaklaştıkça açı büyür ve nokta PSD üzerinde kayar; sensör bu konumu gerilime çevirir. Ölçüm yansıyan ışığın şiddetine değil açısına dayandığı için yüzey rengi sonucu çok az etkiler.',
      'Çıkış mesafeyle ters orantılı ve doğrusal değildir: 10 cm’de ≈ 2,3 V, 80 cm’de ≈ 0,4 V; yaklaşık d ≈ 27,7 · V^−1,2 (cm) eğrisiyle mesafeye çevrilir. 10 cm’nin altında gerilim yeniden düşer, yani 5 cm’deki cisim 20 cm’deki ile aynı değeri verebilir. Sensör ölçümü ≈ 38 ms’de bir yeniler ve LED darbeleri sırasında ≈ 30 mA’in üstünde akım darbeleri çeker; VCC’ye 10 µF kondansatör konması önerilir.',
    ],
    specsMore: [
      ['Ölçüm ilkesi', 'IR LED + PSD, üçgenleme'],
      ['Ölçüm aralığı', '10 – 80 cm'],
      ['Yenileme süresi', '38,3 ± 9,6 ms'],
      ['Mesafe eğrisi', 'd ≈ 27,7 · V^−1,2 cm (yaklaşık)'],
    ],
    absmax: [
      ['Besleme gerilimi', '−0,3 … 7 V'],
      ['Çıkış ucu gerilimi', '−0,3 … VCC + 0,3 V'],
      ['Çalışma sıcaklığı', '−10 … +60 °C'],
      ['Depolama sıcaklığı', '−40 … +70 °C'],
    ],
    elec: [
      ['Besleme gerilimi', 'çalışma', '4,5', '5,0', '5,5', 'V'],
      ['Ortalama akım', '—', '—', '30', '40', 'mA'],
      ['Çıkış (80 cm)', 'beyaz yansıtıcı, %90', '0,25', '0,4', '0,55', 'V'],
      ['Çıkış değişimi (80 → 10 cm)', '—', '1,65', '1,9', '2,15', 'V'],
      ['Ölçüm yenileme süresi', '—', '28,7', '38,3', '47,9', 'ms'],
    ],
    package: [
      ['Gövde', '≈ 29,5 × 13 × 13,5 mm, iki montaj kulağı (Ø3,2 mm)'],
      ['Konnektör', 'JST PH 3 pin (VO, GND, VCC)'],
      ['Ağırlık', '≈ 3,5 g'],
    ],
    formulas: [
      { name: 'Mesafe (güç eğrisi)', expr: 'd ≈ 27,728 · V^−1,2045   [cm]', note: '10 – 80 cm arasında geçerli; kendi sensörünle birkaç noktada doğrula.' },
      { name: 'Ters orantı yaklaşımı', expr: '1 / (d + k) ≈ a · V + b', note: 'Datasheet grafiği 1/d’ye karşı neredeyse doğrusaldır; a, b kalibrasyonla bulunur.' },
      { name: 'ADC → gerilim', expr: 'V = okunan · 5 / 1023', note: 'Uno, 5 V referans.' },
    ],
    example: {
      title: 'Okunan değerden mesafe hesabı',
      given: ['analogRead = 205 (5 V referans)', 'Eğri: d = 27,728 · V^−1,2045'],
      steps: [
        'Gerilim: 205 · 5 / 1023 ≈ 1,00 V.',
        'Mesafe: 27,728 · 1,00^−1,2045 ≈ 27,7 cm.',
        'Karşılaştırma: 2,0 V → 27,728 · 2,0^−1,2045 ≈ 12,0 cm.',
      ],
      result: 'Engel ≈ 28 cm uzakta; gerilim iki katına çıkınca mesafe ≈ 12 cm’ye iner (doğrusal değil).',
    },
    code: {
      lang: 'cpp',
      title: 'Ortalama alınmış mesafe ölçümü',
      src: `// Sharp GP2Y0A21: VO → A0, VCC → 5V (VCC–GND'ye 10 µF)
float mesafe() {
  long t = 0;
  for (int i = 0; i < 5; i++) { t += analogRead(A0); delay(10); }
  float v = t / 5.0 * 5.0 / 1023.0;
  if (v < 0.35) return 99;              // 80 cm'den uzak
  return 27.728 * pow(v, -1.2045);      // cm
}

void setup() { Serial.begin(9600); }

void loop() {
  float d = mesafe();
  Serial.print(d, 1);
  Serial.println(" cm");
  delay(100);
}`,
    },
    test: [
      'Sensörü 5 V ile besle ve VO’yu ölç: önü boşken ≈ 0,3 – 0,4 V olmalı.',
      'Beyaz bir kartonu 10, 20, 40, 80 cm’ye koyup gerilimleri not et: ≈ 2,3 / 1,3 / 0,75 / 0,4 V civarında olmalı.',
      'Kartonu 10 cm’den 3 cm’ye yaklaştır: gerilimin yeniden düştüğünü gör (belirsiz bölge).',
      'Osiloskop varsa VCC’de ≈ 38 ms aralıklı akım darbelerini ve VO’daki küçük basamakları gözle.',
    ],
    trouble: [
      ['Okuma sürekli zıplıyor', 'LED akım darbeleri beslemeyi oynatıyor: VCC–GND’ye 10 – 100 µF koy, 5 okumanın ortalamasını ya da ortancasını al.'],
      ['Çok yakındaki cisim uzakta görünüyor', '10 cm altındaki belirsiz bölge: sensörü robot gövdesinin ≈ 10 cm gerisine yerleştir.'],
      ['Cam ya da parlak yüzeyi göremiyor', 'Işık yansımayıp saçılıyor ya da geçiyor: ultrasonik sensörle destekle.'],
      ['Güneşte yanlış değerler', 'Güçlü ortam IR’si PSD’yi şaşırtıyor: sensörü gölgele ya da ToF lazer sensöre (VL53L0X) geç.'],
    ],
    equiv: [
      ['GP2Y0A02YK0F', '20 – 150 cm aralıklı uzun menzilli Sharp sürümü.'],
      ['GP2Y0A41SK0F', '4 – 30 cm kısa menzilli sürüm; sumo ve yakın algılama.'],
      ['VL53L0X / VL53L1X (ToF)', 'Lazer uçuş süresi, I2C, 2 – 400 cm, doğrusal sonuç.'],
      ['HC-SR04', 'Ultrasonik, 2 – 400 cm, geniş ışın; cam ve şeffaf yüzeyleri de görür.'],
    ],
    sim: 'Simülatörde sensör VCC’den ≈ 30 mA çeker ve VO ucu 200 Ω iç dirençli bir kaynaktır. Gerilim mesafe ayarından (ya da robot dünyasındaki engelden) hesaplanır: 10 cm üstünde V = (27,728 / d)^(1/1,2045), en çok 2,4 V; 10 cm altında 0,35 V’tan 2,33 V’a doğrusal yükselir (belirsiz bölge). Değer 5 V’a göre hesaplanıp beslemeyle oranlanır. 38 ms’lik yenileme, akım darbeleri, gürültü ve yüzey/ortam ışığı etkisi modellenmez.',
  },
  tcs34725: {
    overview: [
      'TCS34725, ams (eski TAOS) firmasının I2C arayüzlü renk sensörüdür. 3 × 4’lük bir fotodiyot dizisinde kırmızı, yeşil, mavi süzgeçli ve süzgeçsiz (clear) kanallar bulunur; her kanalın ışık miktarı 16 bitlik bir sayıya çevrilir. Yonganın üstündeki IR engelleyici süzgeç, renk ölçümünü kızılötesi ışıktan korur. Robotlarda renkli işaret ve kavşak algılama, renk ayıklama, ortam ışığının renk sıcaklığı ve lux ölçümü için kullanılır.',
      'Ölçüm iki ayarla kontrol edilir: entegrasyon süresi (2,4 ms – 614 ms; ışığın ne kadar süre biriktirileceği) ve analog kazanç (1×, 4×, 16×, 60×). Uzun süre ve yüksek kazanç karanlıkta hassasiyet sağlar, aydınlıkta ise kanalların doymasına (65535 sınırına dayanmasına) yol açar. Renk, mutlak değerlerden değil kanalların birbirine oranından (ör. R/C, G/C, B/C) çıkarılır; böylece ışık şiddeti değişse de renk kararı tutarlı kalır.',
      'Adafruit tipi modülde 3,3 V regülatör, I2C seviye dönüştürücü ve nesneyi aydınlatan nötr beyaz bir LED vardır; LED ucu LOW yapılınca LED söner. Sensör, nesneye 3 – 10 mm mesafede, dış ışıktan korunarak ve LED açık tutularak en tekrarlanabilir sonucu verir. I2C adresi sabittir (0x29), aynı hatta ikinci bir TCS34725 için I2C çoklayıcı gerekir.',
    ],
    specsMore: [
      ['Dinamik aralık', '3 800 000 : 1'],
      ['Entegrasyon süresi', '2,4 – 614 ms (2,4 ms · (256 − ATIME))'],
      ['Kazanç', '1× / 4× / 16× / 60×'],
      ['Kart üstü', '3,3 V regülatör, seviye dönüştürücü, beyaz LED'],
    ],
    absmax: [
      ['Besleme gerilimi (VDD, entegre)', '3,8 V (modülde VIN 3,3 – 5 V regülatörle)'],
      ['Dijital çıkış akımı', '−1 … 20 mA'],
      ['Giriş pin gerilimi', '−0,5 … 3,8 V (modülde seviye dönüştürücü 5 V’u karşılar)'],
      ['Çalışma sıcaklığı', '−30 … +70 °C'],
    ],
    elec: [
      ['Besleme gerilimi (VDD)', 'entegre', '2,7', '3,0', '3,6', 'V'],
      ['Etkin akım', 'ölçüm sırasında', '—', '235', '330', 'µA'],
      ['Bekleme (wait) akımı', '—', '—', '65', '—', 'µA'],
      ['Uyku akımı', '—', '—', '2,5', '10', 'µA'],
      ['I2C hızı', '—', '—', '—', '400', 'kHz'],
      ['Modül akımı (LED açık)', 'VIN = 5 V', '—', '≈ 20', '—', 'mA'],
    ],
    package: [
      ['Entegre kılıfı', 'DFN-6, 2,0 × 2,4 mm, optik pencereli'],
      ['Modül boyutu', '≈ 20 × 20 mm'],
      ['Konnektör', '7 pin (LED, INT, SDA, SCL, 3V3, GND, VIN)'],
    ],
    formulas: [
      { name: 'Entegrasyon süresi', expr: 't = 2,4 ms · (256 − ATIME)', note: 'ATIME = 0xEB → 50,4 ms; 0xC0 → 153,6 ms.' },
      { name: 'En büyük sayım', expr: 'Cmax = min(65535, 1024 · (256 − ATIME))', note: '50 ms’de ≈ 21 504; 154 ms’de 65535 (doyum sınırı).' },
      { name: 'Renk oranı (kromatiklik)', expr: 'r = R / (R + G + B),  g = G / (R + G + B),  b = 1 − r − g', note: 'Parlaklıktan bağımsız renk kararı.' },
      { name: 'Normalleştirme (0 – 255)', expr: 'R8 = 255 · R / C', note: 'Açık kanala bölerek ışık şiddetini düzeltir.' },
    ],
    example: {
      title: 'Entegrasyon süresi seçimi ve renk oranı',
      given: ['ATIME = 0xEB (235) ya da 0xC0 (192)', 'Okunan: R = 2000, G = 1500, B = 500'],
      steps: [
        '0xEB: t = 2,4 · (256 − 235) = 50,4 ms, en büyük sayım = 1024 · 21 = 21 504.',
        '0xC0: t = 2,4 · 64 = 153,6 ms, en büyük sayım 65 536 → 65 535 ile sınırlı.',
        'Toplam: 2000 + 1500 + 500 = 4000 → r = 0,50, g = 0,375, b = 0,125.',
        'Kırmızı oranı en büyük ve mavi çok düşük: renk turuncu/kırmızı tarafında.',
      ],
      result: '50 ms ile ≈ 20 ölçüm/s alınır; r = 0,50, g = 0,375 → nesne turuncu-kırmızı.',
    },
    code: {
      lang: 'cpp',
      title: 'Ham kanallardan basit renk kararı',
      src: `// TCS34725: SDA → A4, SCL → A5, VIN → 5V, GND → GND
Adafruit_TCS34725 renk;

void setup() {
  Serial.begin(9600);
  if (!renk.begin()) Serial.println("TCS34725 bulunamadi");
}

void loop() {
  long r = renk.readRed(), g = renk.readGreen(), b = renk.readBlue();
  long top = r + g + b;
  Serial.print(r); Serial.print(' '); Serial.print(g); Serial.print(' '); Serial.print(b);
  if (r * 2 > top) Serial.println("  KIRMIZI");
  else if (g * 2 > top) Serial.println("  YESIL");
  else if (b * 2 > top) Serial.println("  MAVI");
  else Serial.println("  belirsiz / beyaz / siyah");
  delay(200);
}`,
    },
    test: [
      'I2C tarayıcı çalıştır: 0x29 adresinde görünmeli.',
      'LED’in yandığını gözle; LED ucunu GND’ye bağlayınca sönmeli.',
      'Sensörü sırayla beyaz, kırmızı, yeşil, mavi kâğıdın 5 mm üstüne tut: ilgili kanal diğerlerine göre belirgin artmalı.',
      'Siyah yüzeyde tüm kanallar düşük, beyazda hepsi yüksek ve birbirine yakın olmalı.',
    ],
    trouble: [
      ['begin() başarısız', 'SDA/SCL ters ya da VIN beslemesi yok; I2C tarayıcıyla 0x29’u ara.'],
      ['Tüm kanallar 65535’te', 'Doyum: entegrasyon süresini ya da kazancı azalt, sensörü biraz uzaklaştır.'],
      ['Renk ışığa göre değişiyor', 'Ortam ışığı karışıyor: sensörün etrafını kapat, LED’i açık tut ve oranlarla karar ver.'],
      ['Yeşil ile mavi karışıyor', 'Eşikler sabit sayıya göre: kromatiklik oranlarıyla ve her renk için örnek alınarak kalibre et.'],
    ],
    equiv: [
      ['TCS3200 / TCS230', 'Frekans çıkışlı, süzgeç seçme pinli eski renk sensörü; I2C yok.'],
      ['APDS-9960', 'Renk + yakınlık + el hareketi sensörü, I2C.'],
      ['AS7341', '11 kanallı spektral sensör; daha hassas renk ölçümü.'],
      ['ISL29125', 'Yalnız RGB, düşük akım; ortam ışığı renk ölçümü.'],
    ],
    sim: 'Simülatörde modül VIN’den ≈ 20 mA çeker. Adafruit_TCS34725 kütüphanesi, I2C hattı karta bağlı ve en az 2,7 V ile beslenen modülü bulur; sensörün gördüğü renk özelliklerdeki hazır renklerden ya da robot dünyasındaki zeminden alınır (0 – 255). readRed/Green/Blue = renk · 40 + 30, readClear ≈ üç kanalın toplamı · 30 + 60 döner; red8/green8/blue8 doğrudan 0 – 255 değerini verir. Entegrasyon süresi ve kazanç ayarları kabul edilir ama etkisizdir; LED ucu, INT, doyum, ortam ışığı ve mesafe modellenmez.',
  },
  esc: {
    overview: [
      'ESC (elektronik hız kontrolcüsü), pilden aldığı doğru akımı üç fazlı darbelere çevirerek fırçasız (BLDC) motoru döndürür. Drone, RC uçak ve araçların motorlarını sürer; itki test standında Arduino ile gaz vermek için de kullanılır. Simülatördeki model 30 A’lik bir BLHeli_S ESC’dir; sürekli akım değeri 20, 30 ve 45 A olarak seçilebilir.',
      'Kartın üzerinde bir mikrodenetleyici (BLHeli_S ESC’lerde genellikle SiLabs EFM8BB21), MOSFET kapı sürücüleri ve üç yarım köprü oluşturan altı (çoğu zaman paralel bağlı daha fazla) N kanallı MOSFET bulunur. Rotorun konumu sensörsüz yöntemle, o an boşta kalan fazdaki geri EMF’nin sıfırdan geçişinden bulunur; MOSFET’ler yaklaşık 24 – 48 kHz’lik PWM ile anahtarlanarak motora uygulanan ortalama gerilim, dolayısıyla devir ayarlanır.',
      'Gaz bilgisi SİN ucuna servo darbesi olarak verilir: 1000 µs dur, 2000 µs tam gaz (50 – 490 Hz). Ayrıca Oneshot125 ve DShot gibi hızlı dijital protokoller desteklenir. Güvenlik için ESC, açılışta gaz en düşükte değilse silahlanmaz (arming); açılışta tam gaz görürse kalibrasyon kipine girip en yüksek ve en düşük darbeyi öğrenir. Bazı modellerde 5 V çıkışlı BEC bulunur ve alıcıyı ya da Arduino’yu besleyebilir.',
    ],
    specsMore: [
      ['Yazılım', 'BLHeli_S (açık kaynak), sensörsüz BLDC sürüş'],
      ['Gaz protokolleri', 'PWM 1000 – 2000 µs, Oneshot125, DShot150/300/600'],
      ['Anahtarlama frekansı', '≈ 24 kHz (48 kHz seçilebilir)'],
      ['Akım seçenekleri (simülatör)', '20 A / 30 A / 45 A sürekli'],
    ],
    absmax: [
      ['Pil gerilimi', '2 – 6S LiPo (en çok 25,2 V)'],
      ['Sürekli akım', '30 A (anlık 40 A, 10 s)'],
      ['SİN girişi', '3,3 – 5 V mantık seviyesi'],
      ['BEC çıkış akımı', '≈ 2 A (doğrusal BEC’te pil gerilimi arttıkça ısıl sınır düşer)'],
      ['MOSFET sıcaklığı', '≈ 100 °C üstünde kalıcı hasar riski'],
    ],
    elec: [
      ['Gaz darbesi (dur)', 'kalibre edilmemiş', '—', '1000', '—', 'µs'],
      ['Gaz darbesi (tam gaz)', 'kalibre edilmemiş', '—', '2000', '—', 'µs'],
      ['Darbe tekrar frekansı', 'PWM girişi', '50', '—', '490', 'Hz'],
      ['Silahlanma süresi', 'gaz en düşükte', '—', '≈ 0,3 – 2', '—', 's'],
      ['BEC çıkışı', 'pil ≥ 7 V', '4,8', '5,0', '5,2', 'V'],
      ['Boşta akım', 'motor duruyor', '—', '≈ 3 – 30', '—', 'mA'],
    ],
    package: [
      ['Boyut', '≈ 45 × 24 × 7 mm (makaronlu)'],
      ['Ağırlık', '≈ 25 g (kablolarla)'],
      ['Güç kabloları', '16 AWG kırmızı/siyah (pil), 3 × motor kablosu'],
      ['Sinyal kablosu', '3 telli servo kablosu (sinyal, 5 V BEC, GND)'],
    ],
    formulas: [
      { name: 'Gaz oranı', expr: 'gaz = (t − tmin) / (tmax − tmin)', note: 't darbe genişliği; 1500 µs ≈ %50.' },
      { name: 'Doğrusal BEC kaybı', expr: 'PBEC = (Vpil − 5 V) · IBEC', note: 'Yüksek pil geriliminde BEC hızla ısınır.' },
      { name: 'Motor gücü', expr: 'P = Vpil · Ipil', note: 'ESC akım değeri en yüksek motor akımının ≥ %20 üstünde seçilir.' },
      { name: 'MOSFET iletim kaybı', expr: 'P ≈ I² · RDS(on) · 2', note: 'Her an iki MOSFET (üst + alt) iletimde.' },
    ],
    example: {
      title: 'Servo darbesinden gaz ve BEC ısı hesabı',
      given: ['Arduino: Servo.writeMicroseconds(1500)', 'Kalibrasyon: 1000 – 2000 µs', 'Pil: 4S (16 V), BEC yükü 0,5 A (Arduino + sensörler)'],
      steps: [
        'Gaz oranı: (1500 − 1000) / (2000 − 1000) = %50 (simülatör 20 µs ölü bölgeyle ≈ %49 hesaplar).',
        'Doğrusal BEC kaybı: (16 − 5) · 0,5 = 5,5 W → küçük doğrusal regülatör için çok fazla; BEC aşırı ısınır.',
        'Çözüm: BEC yükünü 0,2 A’in altında tut ya da Arduino’yu ayrı bir buck dönüştürücüyle (LM2596, MP1584) besle.',
      ],
      result: '1500 µs ≈ yarım gaz; 4S’te doğrusal BEC’ten 0,5 A çekmek ≈ 5,5 W ısı demektir — ayrı 5 V regülatör kullan.',
    },
    code: {
      lang: 'cpp',
      title: 'Potansiyometreyle güvenli gaz verme (silahlanma dahil)',
      src: `// ESC SİN → 9, ESC GND → Arduino GND; pot → A0. Pervaneyi takma!
Servo esc;

void setup() {
  esc.attach(9);
  esc.writeMicroseconds(1000);   // açılışta en düşük gaz: ESC silahlanır
  delay(2000);                   // "bip bip" bekle
  Serial.begin(9600);
}

void loop() {
  int us = map(analogRead(A0), 0, 1023, 1000, 2000);
  esc.writeMicroseconds(us);
  Serial.println(us);
  delay(20);
}`,
    },
    test: [
      'Pervanesiz motoru bağla, önce Arduino’yu çalıştırıp 1000 µs ver, sonra pili tak: ESC açılış melodisi ve silahlanma bipleri çalmalı.',
      'Gazı yavaşça artır: motor ≈ 1050 – 1100 µs civarında dönmeye başlamalı ve gazla düzgün hızlanmalı.',
      'Pil akımını (watt-metre ya da pens ampermetre) ölç: ESC’nin sürekli akım değerinin altında kalmalı.',
      'BEC çıkışını ölç: pil takılıyken ≈ 5 V olmalı.',
    ],
    trouble: [
      ['ESC sürekli bip bip ediyor, motor dönmüyor', 'Gaz en düşükte değil ya da sinyal yok: açılışta 1000 µs (ya da kalibre min.) ver, SİN ve GND bağlantısını kontrol et.'],
      ['Motor titriyor, düzgün dönmüyor', 'Bir faz kablosu temassız ya da lehim soğuk: üç faz bağlantısını kontrol et.'],
      ['Motor ters dönüyor', 'Herhangi iki faz kablosunun yerini değiştir (ya da BLHeli ayarından yönü çevir).'],
      ['Gaz aralığı dar / tam gaza ulaşmıyor', 'ESC farklı bir aralığa kalibre: kalibrasyonu yap (açılışta tam gaz, bip sonrası en düşük).'],
      ['ESC ısınıp kesiyor', 'Motor + pervane akımı ESC değerini aşıyor: daha küçük pervane, daha düşük KV ya da 45 A ESC seç.'],
    ],
    equiv: [
      ['BLHeli_32 ESC', '32 bit işlemci, daha yüksek PWM frekansı, telemetri (akım, sıcaklık).'],
      ['4’ü 1 arada ESC (4in1)', 'Dört motor tek kartta; drone uçuş kartıyla istiflenir.'],
      ['Fırçalı DC ESC', 'RC araçlardaki fırçalı motorlar için; iki kablolu çıkış.'],
      ['ODrive / VESC', 'Sensörlü FOC sürüş, düşük hızda yüksek tork; robotik ve e-kaykay.'],
    ],
    sim: 'Simülatör ESC’yi bir durum makinesiyle modeller: SİN ucundaki servo darbesini (Servo kütüphanesi ya da 40 – 500 Hz PWM) µs olarak okur. Pil 5,5 V’un altındaysa kapalıdır; açılışta 0,5 s içinde (en yüksek − 100 µs) üstü darbe görürse kalibrasyon kipine girer, en düşük + 50 µs altındaki darbe 0,3 s sürerse silahlanır. Silahlıyken gaz = (t − tmin − 20) / (aralık − 20); sinyal kesilirse motor durur ve yeniden silahlanma gerekir. Aynı faz ağındaki BLDC motora gaz ve pil gerilimi iletilir, motorun pil akımı ESC üzerinden çekilir; pil 6 V’un üstündeyse BEC 50 mΩ iç dirençli 5 V kaynaktır. 26 V üstü gerilimde ve seçilen akım değeri aşıldığında uyarı verir. Faz dalga biçimleri, MOSFET ısınması, BEC akım sınırı ve Oneshot/DShot protokolleri modellenmez.',
  },
  hx711: {
    overview: [
      'HX711, Avia Semiconductor’ın yük hücresi (load cell) ve diğer köprü tipi sensörler için tasarladığı 24 bitlik, düşük gürültülü bir ADC’sidir. Modül, çoğunlukla 1 – 50 kg’lık alüminyum çubuk tipi bir yük hücresiyle birlikte satılır; mutfak terazisi, kargo tartısı, motor itki standı ve kuvvet/tork ölçümü için kullanılır.',
      'Yük hücresinin üzerine yapıştırılmış dört gerinim ölçer (strain gauge) bir Wheatstone köprüsü oluşturur. Çubuk yük altında eğildiğinde iki ölçer uzar, ikisi kısalır ve köprü çıkışında besleme geriliminin yalnızca binde biri kadar (1 mV/V) bir gerilim oluşur: 5 kg’lık hücrede tam yükte ≈ 4 – 5 mV. HX711 bu sinyali 128 kat yükseltir ve 24 bit sigma-delta ADC ile sayıya çevirir; köprüyü de kendi kararlı E+ (AVDD) çıkışıyla besler.',
      'Haberleşme I2C ya da SPI değildir: DT (veri) ucu hazır olunca LOW’a iner, mikrodenetleyici SCK ucuna 25 – 27 darbe vererek veriyi bit bit okur; darbe sayısı bir sonraki ölçümün kanalını ve kazancını seçer (A/128, B/32, A/64). SCK 60 µs’den uzun HIGH kalırsa entegre güç tasarrufu kipine girer. Ölçüm 10 ya da 80 örnek/s hızındadır; kalibrasyon için önce boşta sıfır (tare), sonra bilinen bir ağırlıkla katsayı bulunur.',
    ],
    specsMore: [
      ['ADC', '24 bit sigma-delta, ikiye tümleyen çıkış'],
      ['Kanallar / kazanç', 'A: 128 ya da 64 · B: 32'],
      ['Örnekleme hızı', '10 örnek/s (RATE = 0) ya da 80 örnek/s (RATE = 1)'],
      ['Yük hücresi (simülatör)', '5 kg, ≈ 1 mV/V, alüminyum çubuk'],
    ],
    absmax: [
      ['Besleme gerilimi (DVDD, AVDD)', '−0,5 … 5,5 V (çalışma için ≤ 5,5 V)'],
      ['Analog giriş gerilimi', '−0,5 … AVDD + 0,5 V'],
      ['Yük hücresi aşırı yük', '≈ %120 güvenli, ≈ %150 kırılma öncesi (hücreye bağlı)'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
    ],
    elec: [
      ['Besleme gerilimi', 'DVDD', '2,6', '—', '5,5', 'V'],
      ['Çalışma akımı', 'normal', '—', '1,4', '—', 'mA'],
      ['Güç kesik akımı', 'SCK > 60 µs HIGH', '—', '0,5', '1', 'µA'],
      ['Tam ölçek giriş', 'kazanç 128', '—', '±0,5 · AVDD / 128', '—', 'V'],
      ['Giriş gürültüsü', 'kazanç 128, 10 SPS', '—', '50', '—', 'nV rms'],
      ['Çıkış veri hızı', 'RATE = 0 / 1', '—', '10 / 80', '—', 'Hz'],
    ],
    package: [
      ['Entegre kılıfı', 'SOP-16'],
      ['Modül boyutu', '≈ 24 × 16 mm (yeşil kart)'],
      ['Bağlantılar', 'E+, E−, A−, A+, B−, B+ (hücre) · VCC, GND, DT, SCK (kart)'],
      ['Yük hücresi', '≈ 80 × 12,7 × 12,7 mm, M4/M5 dişli delikler'],
    ],
    formulas: [
      { name: 'Köprü çıkışı', expr: 'Vköprü = hassasiyet (mV/V) · Vuyarma · (m / mtam)', note: '1 mV/V, 4,3 V uyarma, 5 kg tam yük → 5 kg’da 4,3 mV.' },
      { name: 'Ham değer / gram', expr: 'k = (S · 128 / 0,5) · 2²³ / mtam', note: 'S = 1 mV/V = 0,001 için AVDD sadeleşir: k ≈ 0,256 · 8 388 608 / 5000 g ≈ 429,5.' },
      { name: 'Gram', expr: 'm = (ham − sıfır kayması) / k', note: 'HX711 kütüphanesinde tare() sıfırı, set_scale(k) katsayıyı ayarlar.' },
      { name: 'Katsayı (kalibrasyon)', expr: 'k = (hambilinen − sıfır) / mbilinen', note: 'Ör. 500 g’lık bir ağırlıkla.' },
    ],
    example: {
      title: '5 kg / 1 mV/V hücre için kuramsal katsayı',
      given: ['Yük hücresi: 5000 g, 1 mV/V', 'HX711: A kanalı, kazanç 128, tam ölçek ±0,5 · AVDD / 128', 'ADC: 24 bit (en büyük pozitif değer 2²³ − 1 = 8 388 607)'],
      steps: [
        'Tam yükte köprü çıkışı: 0,001 · AVDD.',
        'Tam ölçeğe oranı: (0,001 · AVDD) / (0,5 · AVDD / 128) = 0,256 → AVDD sadeleşir.',
        'Tam yükte sayım: 0,256 · 8 388 608 ≈ 2 147 484 → gram başına 2 147 484 / 5000 ≈ 429,5.',
        'Simülatörün varsayılanı 420 ham/gram; gürültü ±160 ham ≈ ±0,4 g olduğu için get_units(5) ile ortalama alınır.',
      ],
      result: 'Katsayı ≈ 430 ham/gram; gerçek değer hücrenin ±%10 – 15 hassasiyet toleransı yüzünden bilinen ağırlıkla bulunur.',
    },
    code: {
      lang: 'cpp',
      title: 'Tare, kalibrasyon katsayısı ve gram okuma',
      src: `// HX711: DT → 3, SCK → 2, VCC → 5V
HX711 tarti;
const float KATSAYI = 420.0;     // ham değer / gram (bilinen ağırlıkla bul)

void setup() {
  Serial.begin(9600);
  tarti.begin(3, 2);
  tarti.set_scale(KATSAYI);
  tarti.tare(10);                // boşta sıfırla (10 okuma ortalaması)
  Serial.println("Hazir: uzerine agirlik koy");
}

void loop() {
  float g = tarti.get_units(5);  // 5 okumanın ortalaması
  Serial.print(g, 1);
  Serial.println(" g");
  delay(200);
}`,
    },
    test: [
      'Yük hücresini bağlamadan önce kablolarını ölç: E+–E− ve A+–A− arası ≈ 1 kΩ, çapraz ölçümler ≈ 750 Ω civarında olmalı (köprü sağlam).',
      'Modülü besle ve E+–E− arasını ölç: ≈ 4,2 – 4,4 V (modülün AVDD’si) olmalı.',
      'Boşta read() değerini birkaç kez oku: birkaç yüz ham değer içinde kararlı kalmalı.',
      'Bilinen bir ağırlık koy, katsayıyı hesapla; sonra farklı bir ağırlıkla doğrula (hata < %1 olmalı).',
    ],
    trouble: [
      ['Okuma hep 0 ya da sabit −1', 'DT/SCK pinleri ters ya da HX711 beslemesiz: begin(DT, SCK) sırasını ve VCC’yi kontrol et.'],
      ['Ağırlık konunca değer azalıyor', 'Hücre ters monte edilmiş ya da A+/A− ters: kabloları değiştir ya da negatif katsayı kullan.'],
      ['Değer sürekli kayıyor (drift)', 'Isınma ve sünme: açtıktan sonra birkaç dakika bekle, hücreyi doğru monte et (yalnız bir uç sabit, diğer uç serbest).'],
      ['Okumalar çok gürültülü', 'Uzun kablolar ve titreşim: kabloları kısalt ve büküm yap, get_units ile ortalama al, 10 SPS kipini kullan.'],
      ['Yük hücresi kalıcı eğildi', '5 kg sınırı aşıldı (ya da darbe): daha büyük kapasiteli hücre seç, mekanik durdurucu ekle.'],
    ],
    equiv: [
      ['NAU7802', 'I2C arayüzlü 24 bit köprü ADC’si; programlanabilir kazanç, daha esnek.'],
      ['ADS1232 / ADS1220', 'TI hassas köprü ADC’leri; endüstriyel teraziler.'],
      ['FSR 402', 'Çok ucuz, ama doğrusal ve hassas değil; yalnız kaba kuvvet algılama.'],
      ['S tipi yük hücresi', 'Çekme ve basmada ölçüm; itki ve vinç uygulamalarında.'],
    ],
    sim: 'Simülatörde HX711 VCC’den ≈ 1,5 mA çeker; DT ve SCK uçları yüksek empedanslıdır. HX711 kütüphanesi, DT ucu begin()’e verilen pine bağlı ve en az 2,6 V ile beslenen modülü bulur. Ölçülen kütle, üstüne konan kütle ayarı ile devredeki fırçasız motorların itkisinin toplamıdır; ham değer = 84 213 + gram · (ham/gram ayarı, varsayılan 420) + ±160’lık sözde rastgele gürültü. tare, set_scale, get_units, read_average desteklenir. 5 kg aşılırsa uyarı verir. SCK zamanlaması, kanal/kazanç seçimi, örnekleme hızı, sıcaklık kayması ve sünme modellenmez.',
  },
};
