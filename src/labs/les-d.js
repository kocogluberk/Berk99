// Föy partisi les-d: seviye 22–26 dersleri (biçim: index.js).
// Koşullar derslerin adımlarındakilerden bilerek farklıdır: föy, adımlardaki hesap sorularının cevabını vermez.
// Kuram sütunu aşağıdaki formüllerden hesaplanır; Simülasyon sütunu ölçülmüştür (tests/labs-les-d.test.js yeniden ölçer).
const PI = Math.PI;
const n = (v, d = 2) => v.toFixed(d).replace('.', ',').replace('-', '−');
const q = (v, d, unit) => `${n(v, d)} ${unit}`;
const dg = (v, d = 1) => `${n(v, d)}°`;
const pct = (v, d = 1) => `%${n(v, d)}`;
const par = (a, b) => (a * b) / (a + b);
const dB = (k) => 20 * Math.log10(k);
const deg = (r) => (r * 180) / PI;
const HEAD = ['Ölçüm', 'Kuram', 'Simülasyon'];
const DES = ['Büyüklük', 'Değer', 'Nasıl seçildi'];

// ================================================================== 22: ölçme laboratuvarı
const RM = 10e6; // voltmetre
const div = (R, rm) => (12 * par(R, rm)) / (R + par(R, rm)); // 12 V, eşit iki direnç, alttakine rm paralel
const NTC = (t) => 10000 * Math.exp(3950 * (1 / (t + 273.15) - 1 / 298.15));
const bridge = (vs, r3, rx) => vs * (r3 / (10000 + r3) - rx / (10000 + rx));
const S4 = { f: 400, fc: 1 / (2 * PI * 10050 * 0.1e-6) };
S4.h = 1 / Math.hypot(1, S4.f / S4.fc);
S4.rms = (5 / Math.SQRT2) * S4.h;
const FC5 = 1 / (2 * PI * 1000 * 0.22e-6);
const lp = (f, fc) => 1 / Math.hypot(1, f / fc);

const L22 = {
  'l22-yukleme': {
    lab: {
      aim: 'Yüksek dirençli bir gerilim bölücüyü voltmetre ve osiloskopla, düşük dirençli bir kolu ampermetrenin iki ayrı jakıyla ölçmek; aletin okumayı ne kadar bozduğunu Thevenin eşdeğeriyle önceden hesaplayıp ölçümle karşılaştırmak.',
      theory: [
        'Voltmetre, ölçtüğü iki uç arasına kendi iç direncini (R_m = 10 MΩ) paralel bağlar. Uçlardan görülen Thevenin direnci R_th ise okunan değer V_th·R_m/(R_th + R_m) olur.',
        'Eşit iki dirençli bölücüde R_th = R/2’dir: 470 kΩ’luk çift için 235 kΩ, 4,7 MΩ’luk çift için 2,35 MΩ.',
        'Osiloskop girişi ×1 probda 1 MΩ, ×10 probda 10 MΩ’dur. Voltmetreyle aynı uçlara bağlanınca iki iç direnç paralel gelir ve yükleme büyür.',
        'Ampermetre kola seri girer: I = V/(R_yük + R_A). Bu multimetrede şönt 10A jakında 0,01 Ω, VΩmA jakında 0,1 Ω’dur (400 mA sigortalı).',
        'Yükleme sistematik bir hatadır: her tekrarda aynı yönde ve aynı oranda çıkar, bu yüzden R_th ve R_m bilinince hesapla düzeltilebilir.',
      ],
      design: [
        DES,
        ['R1 = R2', '470 kΩ, sonra 4,7 MΩ', 'R_th/R_m oranı önce %2 dolayında, sonra %20’yi aşacak kadar büyük olsun'],
        ['R_yük', '4,7 Ω', 'Akım 0,32 A dolayında kalır: iki jakla da 400 mA sigortası atmadan ölçülür'],
        ['Osiloskop', 'CH1, ×1 ve ×10', '1 MΩ ile 10 MΩ giriş direncini aynı noktada karşılaştırmak için'],
      ],
      procedure: [
        'Deney A: R1 ve R2’yi 470 kΩ yap (parçaya tıkla, Özellikler, Direnç: 470000). V_çıkış voltmetresini oku.',
        'R1 ve R2’yi 4,7 MΩ yap, voltmetreyi yeniden oku ve ideal 6 V’tan sapmayı yüzde olarak yaz.',
        'Dirençleri 470 kΩ’a geri al. Kitaplıktan bir Osiloskop ekle: CH1’i R2’nin üst ucuna, GND’yi alt ucuna bağla (prob ×1). Voltmetrenin yeni okumasını kaydet.',
        'Osiloskobun CH1 probunu ×10 yap; okumanın ne kadar toparlandığını yaz.',
        'Deney B: R_yük’ü 4,7 Ω yap. Kırmızı uç 10A jakındayken akımı oku.',
        'Kırmızı kabloyu 10A jakından VΩmA jakına taşı (eski kabloyu sil, yenisini çek) ve akımı yeniden oku.',
        'Her okuma için hatayı hem ölçümden hem Thevenin formülünden hesaplayıp yan yana yaz.',
      ],
      expected: [
        HEAD,
        ['V_çıkış, R1 = R2 = 470 kΩ', q(div(470e3, RM), 3, 'V'), '5,862 V'],
        ['V_çıkış, R1 = R2 = 4,7 MΩ', q(div(4.7e6, RM), 3, 'V'), '4,858 V'],
        ['V_çıkış, 470 kΩ + osiloskop ×1', q(div(470e3, par(RM, 1e6)), 3, 'V'), '4,768 V'],
        ['V_çıkış, 470 kΩ + osiloskop ×10', q(div(470e3, par(RM, 10e6)), 3, 'V'), '5,731 V'],
        ['Akım, 4,7 Ω, 10A jakı', q(1500 / 4.71, 1, 'mA'), '318,3 mA'],
        ['Akım, 4,7 Ω, VΩmA jakı', q(1500 / 4.8, 1, 'mA'), '312,3 mA'],
      ],
      errors: [
        'Yalnız R1’i değiştirip R2’yi unutmak → okuma 6 V yakınında değil, bambaşka bir değerde çıkar (bölme oranı bozulmuştur) → iki direnci de aynı değere getir.',
        'Osiloskobun GND ucunu bağlamamak → ekranda anlamsız ya da boş iz, voltmetre okuması hiç değişmez → GND’yi R2’nin alt ucuna bağla; yükleme yolu ancak o zaman kurulur.',
        'VΩmA jakındayken R_yük’ü yeniden 1,5 Ω yapmak → akım 400 mA’i aşar, ekranda FUSE yazar ve kol açılır → Özellikler’de sigortayı değiştir, büyük akımı 10A jakından ölç.',
        'Multimetreyi akım kademesinde pilin iki ucuna doğrudan bağlamak → şönt pili kısa devre eder → ampermetreyi daima yüke seri bağla.',
      ],
      questions: [
        '470 kΩ’luk bölücünün çıkışını voltmetre takılı değilken yalnız ×1 problu osiloskopla ölçseydin hata yüzde kaç olurdu?',
        '4,7 MΩ’luk bölücüde okuduğun 4,858 V’tan yüksüz gerçek gerilimi nasıl geri bulursun?',
        'Aynı 4,7 Ω’luk kolda iki jakın okumaları neden farklı? Hangisi gerçeğe daha yakın?',
        '×10 prob yüklemeyi azaltıyor. Gerçek bir osiloskopta bunun bedeli nedir?',
        'Elindeki voltmetrenin iç direncini, değeri bilinen büyük bir seri dirençle nasıl ölçersin?',
      ],
      answers: [
        `R_th = 235 kΩ, R_m = 1 MΩ → hata = 235/(235 + 1000) ≈ ${pct((235 / 1235) * 100)}. Okuma ${q(6 * (1000 / 1235), 2, 'V')} olurdu.`,
        `Düzeltme çarpanı (R_th + R_m)/R_m = 12,35/10 = 1,235’tir: 4,858 · 1,235 ≈ ${q(4.858 * 1.235, 2, 'V')}. Sistematik hata bilindiği için hesapla geri alınır.`,
        `Alet yokken akım 1,5/4,7 ≈ ${q(1500 / 4.7, 1, 'mA')} olurdu. 0,01 Ω’luk şönt bunu binde iki, 0,1 Ω’luk şönt yaklaşık %2 azaltır; 10A jakı gerçeğe daha yakındır.`,
        'Prob sinyali onda birine böler: osiloskobun gürültüsü ve en küçük çözülebilen gerilim giriş ucuna göre 10 kat büyür, probun frekansa göre ayarlanması (kompanzasyon) da gerekir.',
        'Kaynağı voltmetreye önce doğrudan, sonra seri R ile bağla. Okuma V′ ise R_m = R·V′/(V − V′). R, okuma yarıya inene kadar büyütülürse o andaki R doğrudan R_m’ye eşittir.',
      ],
      extend: [
        'R_yük’ü 47 Ω yapıp iki jakın okuma farkını yeniden ölç; küçük şöntün yalnız düşük dirençli kollarda önemli olduğunu göster.',
        'Bölücü çıkışı ile voltmetre arasına gerilim izleyici bağlı bir op-amp koy ve 4,7 MΩ’luk bölücüde yükleme hatasının kaybolduğunu ölç.',
        'R’yi 10 kΩ’dan 4,7 MΩ’a kadar beş değerde değiştirip hatayı R_th/R_m’ye karşı çiz.',
      ],
    },
    uses: [
      'Pille çalışan cihazlarda pil gerilimi, boşta akımı azaltmak için MΩ mertebesinde bölücüyle ADC’ye taşınır; ADC girişinin yüklemesi bu yüzden hesaba katılır.',
      'Servis teknisyeni, yüksek empedanslı bir düğümde şemadaki değerden düşük okuma görünce arıza aramadan önce aletin yükünü denetler.',
      'pH elektrotu ve piezo algılayıcı gibi çok yüksek dirençli kaynakların önüne giriş direnci GΩ mertebesinde yükselteçler konur.',
      'Kalibrasyon laboratuvarlarında akım ölçerin yük gerilimi (burden voltage), belirsizlik bütçesine ayrı bir kalem olarak yazılır.',
    ],
    extend: [
      'Gerilim–akım yöntemiyle bir direnç ölç: voltmetreyi bir kez yalnız R’nin uçlarına, bir kez ampermetre + R’nin uçlarına bağla ve hangi R değerinde iki bağlantının eşit hata verdiğini bul.',
      'Mühendislik analizi penceresinde bölücü çıkışını AC analizinde incele; çıkışa 10 pF ekleyip yüklemenin yüksek frekansta kapasiteyle nasıl büyüdüğünü gör.',
      'Wheatstone köprüsü dersine geç: dengedeki dedektörün iç direncinin neden hiç hata yapmadığını bu föydeki formülle açıkla.',
    ],
  },

  'l22-wheatstone': {
    lab: {
      aim: 'NTC’li Wheatstone köprüsünü üç farklı sıcaklıkta sapma yöntemiyle ölçmek, küçük değişim yaklaşımının nerede geçerli nerede geçersiz olduğunu görmek ve sıfır yönteminin kaynak geriliminden bağımsızlığını deneyle göstermek.',
      theory: [
        'Köprü çıkışı iki bölücünün farkıdır: V_AB = V_s·[R3/(R1 + R3) − R_x/(R2 + R_x)].',
        'Denge koşulu R3/R1 = R_x/R2’dir; V_s ortak çarpan olduğundan denge noktasını değiştirmez.',
        'NTC termistörün direnci sıcaklıkla azalır: R_x(T) = 10 kΩ·exp[3950·(1/T − 1/298,15)], T kelvin cinsindendir. Soğutunca V_AB eksi, ısıtınca artı çıkar.',
        'Dengenin çok yakınında |V_AB| ≈ V_s·|ΔR|/(4R) yaklaşımı kullanılır; ΔR/R %10’u aşınca doğrusallık bozulur ve tam ifade gerekir.',
        'Sapma yönteminde sonuç V_s’ye ve voltmetrenin doğruluğuna, sıfır yönteminde yalnız üç dirence bağlıdır.',
      ],
      design: [
        DES,
        ['R1 = R2', '10 kΩ', 'Eşit kollarda köprü duyarlılığı en büyüktür (V_s/4)'],
        ['R3', '10 kΩ', 'Köprü 25 °C’de dengede başlasın: ölçülen her gerilim sıcaklık farkını göstersin'],
        ['Sıcaklıklar', '0, 26 ve 60 °C', 'Biri küçük değişim (yaklaşım geçerli), ikisi büyük değişim'],
      ],
      procedure: [
        'R3’ü 10 kΩ yap; NTC 25 °C’deyken V_AB’nin sıfır olduğunu doğrula.',
        'NTC’nin Sıcaklık ayarını 26 °C yap ve V_AB’yi mV olarak kaydet. Bu değeri V_s·ΔR/(4R) yaklaşımıyla karşılaştır.',
        'Sıcaklığı 0 °C, sonra 60 °C yap; iki V_AB değerini işaretiyle kaydet.',
        '60 °C’de V_s kaynağını 10 V’tan 5 V’a indir. V_AB’nin tam yarıya düştüğünü gör.',
        'V_s = 5 V’ta kalarak R3’ü, V_AB sıfır olana kadar azalt. Bulduğun R3 değerini yaz: bu, 60 °C’deki R_x’tir.',
        'V_s’yi yeniden 10 V yap ve dengenin bozulmadığını doğrula.',
        'Üç sıcaklıktaki V_AB’den R_x’i geri hesapla ve termistör formülüyle karşılaştır.',
      ],
      expected: [
        HEAD,
        ['V_AB, 26 °C (R3 = 10 kΩ)', q(bridge(10, 10000, NTC(26)) * 1000, 1, 'mV'), '110,6 mV'],
        ['V_AB, 0 °C', q(bridge(10, 10000, NTC(0)), 3, 'V'), '−2,704 V'],
        ['V_AB, 60 °C, V_s = 10 V', q(bridge(10, 10000, NTC(60)), 3, 'V'), '3,007 V'],
        ['V_AB, 60 °C, V_s = 5 V', q(bridge(5, 10000, NTC(60)), 3, 'V'), '1,503 V'],
        ['Denge R3 değeri, 60 °C', q(NTC(60), 0, 'Ω'), '2486 Ω'],
      ],
      errors: [
        'Voltmetrenin + ve − uçlarını ters bağlamak → ısıtınca V_AB eksi çıkar → + uç A’da (R1–R3 düğümü), − uç B’de olmalı.',
        'Dengeyi ararken R3’ü yanlış yöne değiştirmek → V_AB büyür → V_AB artıyken R3’ü azalt, eksiyken artır.',
        'V_s·ΔR/(4R) yaklaşımını 60 °C’de kullanmak → hesap ölçümden yaklaşık %38 küçük çıkar → ΔR/R büyükse tam köprü ifadesini kullan.',
        'Sıcaklığı kelvine çevirmeden formüle yazmak → R_x için saçma bir sayı çıkar → 60 °C = 333,15 K.',
      ],
      questions: [
        '26 °C’deki ölçümü V_s·ΔR/(4R) yaklaşımıyla da hesapla. Fark ne kadar, neden?',
        '60 °C’de V_s 5 V’a inince V_AB değişti ama denge R3 değeri değişmedi. Neden?',
        'R1 = 1 kΩ, R2 = 10 kΩ seçilseydi 60 °C’deki denge R3 değeri ne olurdu? Bu seçim ne işe yarar?',
        'R1 ve R2 ±%1 toleranslıysa sıfır yöntemiyle bulunan R_x’in en kötü durum hatası ne kadar olur (R3 kusursuz)?',
        'NTC yerine sabit direnç takıp köprüyle ortam sıcaklığı değil, kablo direncini ölçmek isteseydin nelere dikkat ederdin?',
      ],
      answers: [
        `ΔR/R = ${pct((NTC(26) / 10000 - 1) * 100)} olduğundan yaklaşım ${q((10 * Math.abs(NTC(26) / 10000 - 1) * 1000) / 4, 1, 'mV')} verir; ölçüm 110,6 mV’tur. Yaklaşımın atladığı ikinci derece terim yaklaşık ΔR/(2R) kadar bağıl hata yapar.`,
        'V_s iki bölücüyü aynı çarpanla ölçekler: farkları da V_s ile orantılıdır. Fark sıfır olduğunda çarpanın değeri önemsizdir, bu yüzden denge yalnız direnç oranlarına bağlıdır.',
        `R3 = R_x·R1/R2 = ${n(NTC(60), 0)}/10 ≈ ${q(NTC(60) / 10, 0, 'Ω')}. Oran kolları, elde bulunan küçük değerli hassas bir direnç kutusuyla büyük dirençleri (ya da tersini) ölçmeyi sağlar.`,
        'R_x = R3·R2/R1: çarpım ve bölümde bağıl hatalar toplanır, en kötü durum %1 + %1 = ±%2’dir. Köprünün doğruluğu oran kollarının doğruluğunu aşamaz.',
        'Kablo direnci miliohm mertebesindedir; kontak ve bağlantı dirençleri aynı büyüklükte olduğundan iki uçlu köprü yanıltır. Kelvin (dört uçlu) köprü kullanılır.',
      ],
      extend: [
        'NTC yerine LDR koyup köprüyü oda ışığında dengele; ışık değişince V_AB’nin yönünü ve büyüklüğünü kaydet.',
        'R2’nin yerine de aynı tip bir NTC tak ve iki termistörü birlikte ısıt: ortak sıcaklık değişiminin köprüde görünmediğini göster.',
        'V_AB’yi enstrümantasyon yükselteci ya da fark yükselteciyle büyütüp Arduino’nun analog girişinden sıcaklığı yazdır.',
      ],
    },
    uses: [
      'Mutfak ve kantar tartılarındaki yük hücreleri, dört gerinim ölçerden oluşan tam Wheatstone köprüsüdür.',
      'Basınç sensörlerinin silikon diyaframındaki dört direnç köprü kurar; sensörün mV/V değeri köprü duyarlılığıdır.',
      'Endüstride Pt100 sıcaklık algılayıcıları, kablo direncini dengeleyen üç telli köprüyle okunur.',
      'Yeraltı kablo arızasında kopuk ya da kaçak noktanın uzaklığı Murray köprüsüyle bulunur.',
    ],
    extend: [
      'V_AB–sıcaklık eğrisini 0–60 °C arasında 10 °C aralıkla çıkar; hangi aralıkta doğru parçası gibi davrandığını belirle ve orada en iyi doğruyu geçir.',
      'Köprüyü 25 °C yerine 45 °C’de dengeleyip aynı aralıktaki doğrusallığı karşılaştır.',
      'Mühendislik analizi penceresinin Monte Carlo sekmesinde R1, R2 ve R3’e ±%1 verip dengedeki V_AB dağılımını çıkar; bunun kaç °C’lik ölçüm hatasına karşılık geldiğini hesapla.',
    ],
  },

  'l22-belirsizlik': {
    lab: {
      aim: 'Gerilim bölücüde direnç toleransının çıkışa nasıl yayıldığını, seçilmiş köşe değerlerini devreye elle girerek ve Monte Carlo analiziyle ölçmek; ortak sapma ile zıt sapmanın farkını göstermek.',
      theory: [
        'Mutlak hata ölçülen ile gerçek değerin farkı, bağıl hata bu farkın gerçek değere oranıdır.',
        'Bölücüde k = R2/(R1 + R2) için ΔV/V ≈ (1 − k)·(ε₂ − ε₁): iki direnç zıt yönde saparsa etkiler toplanır, aynı yönde saparsa sadeleşir.',
        'En kötü durum bütün sapmaların aynı anda en olumsuz yönde olduğu köşedir; güvenlidir ama gerçekleşme olasılığı düşüktür.',
        'Sapmalar bağımsızsa standart sapmalar karesel toplanır: σ_V = V·(1 − k)·√(σ₁² + σ₂²). ±t sınırları içinde düzgün dağılan bir değerin standart sapması t/√3’tür.',
        'Voltmetrenin 10 MΩ’u da küçük bir sistematik hata ekler: R_th = 5 kΩ iken okuma binde yarım kadar eksiktir.',
      ],
      design: [
        DES,
        ['±%2 köşesi', 'R1 = 9,8 kΩ, R2 = 10,2 kΩ', 'Zıt yönde sapma: iki direncin etkisi toplanır'],
        ['k = 0,25 bölücü', 'R1 = 30 kΩ, R2 = 10 kΩ', '(1 − k) = 0,75: aynı tolerans çıkışı daha çok oynatır'],
        ['Monte Carlo', '500 çalıştırma, düzgün dağılım, tohum 1', 'Aynı tohum aynı sonucu verir; sonuç yeniden üretilebilir'],
      ],
      procedure: [
        'R1 = 9,8 kΩ, R2 = 10,2 kΩ yap (±%2’lik dirençlerin en kötü köşesi). V_çıkış’ı oku ve anma değerinden sapmayı yüzdeye çevir.',
        'İki direnci de 10,5 kΩ yap (ikisi birden +%5). Okumanın değişmediğini gör.',
        'R1 = 30 kΩ, R2 = 10 kΩ yapıp k = 0,25’lik bölücünün anma çıkışını oku.',
        'R1 = 28,5 kΩ, R2 = 10,5 kΩ yap (±%5 köşesi) ve çıkışı yeniden oku.',
        'Dirençleri 10 kΩ’a geri al. Mühendislik analizi penceresinde Monte Carlo sekmesini aç: Çıkış V(V_çıkış), Dağılım Düzgün, 500 çalıştırma, tohum 1.',
        'Toleranslar bölümünde V_s’yi %0, R1 ve R2’yi %5 yap; Çalıştır’a bas ve Standart sapma ile En küçük – en büyük değerlerini kaydet.',
        'Histogramın biçimini çiz: iki düzgün dağılımın farkı neden üçgene benziyor, bir cümleyle yaz.',
      ],
      expected: [
        HEAD,
        ['V_çıkış, 9,8 kΩ + 10,2 kΩ', q((10 * 10.2) / 20, 3, 'V'), '5,097 V'],
        ['V_çıkış, 10,5 kΩ + 10,5 kΩ', q(5, 3, 'V'), '4,997 V'],
        ['V_çıkış, k = 0,25 anma', q(2.5, 3, 'V'), '2,498 V'],
        ['V_çıkış, k = 0,25, ±%5 köşesi', q((10 * 10.5) / 39, 3, 'V'), '2,690 V'],
        ['Monte Carlo standart sapması (±%5, düzgün)', q((5 * 0.5 * Math.SQRT2 * 0.05 * 1000) / Math.sqrt(3), 0, 'mV'), '103 mV'],
      ],
      errors: [
        'İki direnci aynı yönde değiştirip en kötü durumu aradığını sanmak → çıkış yerinden oynamaz → R1 azalırken R2 artmalı (ya da tersi).',
        'Tolerans alanını değiştirince okumanın değişmesini beklemek → voltmetre aynı kalır, çünkü simülasyonda direnç tam etiket değerindedir → sapmayı direnç değerine elle gir ya da Monte Carlo kullan.',
        'Monte Carlo’da kaynağın toleransını %1’de bırakmak → standart sapma biraz büyük çıkar → yalnız dirençleri incelerken V_s’yi %0 yap.',
        'Normal dağılımı seçmek → standart sapma düzgün dağılımdakinin yaklaşık yarısına iner → uygulama normal dağılımda toleransı 3σ kabul eder; hangi varsayımı kullandığını rapora yaz.',
      ],
      questions: [
        'k = 0,25’lik bölücüde ±%5 köşesinin bağıl hatası yüzde kaç? Birinci derece formülle karşılaştır.',
        'Monte Carlo’da 500 örnekte görülen en büyük değer, en kötü durum köşesine neden tam ulaşmadı?',
        'Aynı deneyi normal dağılımla yaparsan standart sapma neden yaklaşık 58 mV olur?',
        'Bölücünün çıkış hatasını yarıya indirmek için yalnız R2’yi hassas dirençle değiştirmek yeter mi?',
        'İki direncin ±%5’lik en kötü durum hatasını, voltmetrenin yükleme hatasıyla karşılaştır. Hangisini iyileştirmek önce gelir?',
      ],
      answers: [
        `(2,692 − 2,5)/2,5 ≈ ${pct(((10 * 10.5) / 39 / 2.5 - 1) * 100)}. Birinci derece: (1 − 0,25)·(5 + 5) = %7,5; aradaki fark ikinci derece terimlerdendir.`,
        'Köşeye ulaşmak için iki direncin aynı anda zıt sınırlarda olması gerekir. Düzgün dağılımda bile bu bölgenin olasılığı çok küçüktür; 500 örnekte köşenin yalnız yakınına gelinir.',
        `Normal dağılımda ±%5 = 3σ sayılır: σ_R = %1,67 → σ_V = 5·0,5·√2·0,0167 ≈ ${q((5 * 0.5 * Math.SQRT2 * 50) / 3, 0, 'mV')}. Dağılım ±3σ’da kesildiği ve örnek sayısı sınırlı olduğu için ölçüm birkaç mV sapar.`,
        'Yaklaşıma bağlı. En kötü durumda iki direncin katkısı eşit olduğundan birini hassas yapmak hatayı yarıya indirir. İstatistiksel bakışta katkılar karesel toplandığı için standart sapma yalnız √2 kat, yani %29 azalır; tam yarısı için iki direnç de değişmelidir.',
        'Yükleme hatası R_th/R_m = 5 kΩ/10 MΩ = %0,05’tir; ±%5’lik dirençlerin etkisi bunun onlarca katıdır. Belirsizlik bütçesinde önce en büyük kalem, yani tolerans küçültülür.',
      ],
      extend: [
        'Monte Carlo’ya alt sınır 4,9 V ve üst sınır 5,1 V gir; ±%5 ve ±%1 dirençlerle üretim verimini karşılaştır.',
        'R1’i sabit direnç + trimpot yapıp çıkışı tam 5,00 V’a ayarla; ayar aralığının hangi toleransı karşıladığını hesapla.',
      ],
    },
    uses: [
      'Seri üretimde güç kaynağının geri besleme bölücüsü, çıkış gerilimi toleransını doğrudan belirler; veri sayfasındaki ±%2 iddiası bu hesapla doğrulanır.',
      'Test mühendisi üretim hattındaki geçme/kalma sınırlarını Monte Carlo ve en kötü durum analizine göre koyar.',
      'Akredite kalibrasyon raporlarında her ölçüm, belirsizlik bütçesi ve genişletilmiş belirsizlikle birlikte verilir.',
      'Isıtma ve su sayaçlarında ölçüm toleransı doğrudan faturaya yansır; yönetmelikler izin verilen hatayı sınırlar.',
    ],
    extend: [
      'En kötü durum sekmesinde duyarlılık tablosunu incele; R1 ve R2’nin işaretlerinin neden ters olduğunu türevle açıkla.',
      'Üç dirençli bir bölücü kurup (örneğin 5 V ve 2,5 V çıkışlı) hangi direncin hangi çıkışı en çok etkilediğini duyarlılık tablosundan sırala.',
      'Aynı devrede RC süzgeç ekleyip kesim frekansının toleransını, R ve C toleranslarının karesel toplamıyla tahmin et ve Monte Carlo ile denetle.',
    ],
  },

  'l22-osiloskop': {
    lab: {
      aim: 'RC devresinde 400 Hz’lik sinüsün tepeden tepeye, etkin (RMS) ve faz değerlerini osiloskop ve multimetreyle birbirinden bağımsız ölçmek; DC kaymanın RMS’e katkısını karesel toplamla doğrulamak.',
      theory: [
        'Ekrandaki periyot sayısı 10·(zaman/bölme)·f’dir; zaman ölçmek için bu sayı 2–5 arasında tutulur.',
        'Sinüste V_rms = V_tt/(2√2). RMS, aynı dirençte aynı ısıyı üreten DC gerilimdir.',
        `RC alçak geçirende kazanç |H| = 1/√(1 + (f/f_c)²), faz gecikmesi φ = arctan(f/f_c)’dir. Jeneratörün 50 Ω’u dahil R = 10,05 kΩ, C = 100 nF için f_c ≈ ${q(S4.fc, 1, 'Hz')}.`,
        'Faz, aynı yöndeki sıfır geçişleri arasındaki süreden bulunur: φ = 360°·Δt/T.',
        'DC bileşen varsa V_rms = √(V_DC² + V_ac,rms²). Bu multimetrenin V∿ kademesi DC dahil gerçek etkin değeri gösterir.',
      ],
      procedure: [
        'Jeneratörü 400 Hz yap (genlik 5 V tepe, kayma 0). Osiloskobun zaman/bölme ayarını 1 ms seç: ekranda 4 periyot görünmeli.',
        'CH2’nin Vpp değerini ve V_C multimetresini oku; V_tt/(2√2) hesabıyla multimetreyi karşılaştır.',
        'Osiloskop panelindeki CH1 ve CH2 frekans değerlerinin aynı olduğunu doğrula: doğrusal devre frekansı değiştirmez.',
        'İki kanalın yukarı yönlü sıfır geçişleri arasındaki Δt’yi oku ve fazı hesapla.',
        'Jeneratörün DC kayma ayarını 3 V yap; multimetreyi yeniden oku. CH2’nin Vpp değerinin değişmediğini not et.',
        'Kaymayı sıfırla, dalgayı Kare yap ve CH2’deki üstel yay biçimini çiz.',
      ],
      expected: [
        HEAD,
        ['CH2 tepeden tepeye, 400 Hz', q(10 * S4.h, 2, 'V'), '3,64 V'],
        ['V_C (RMS), kayma 0', q(S4.rms, 3, 'V'), '1,290 V'],
        ['Faz gecikmesi, 400 Hz', dg(deg(Math.atan(S4.f / S4.fc))), '68,2°'],
        ['V_C (RMS), kayma 3 V', q(Math.hypot(3, S4.rms), 3, 'V'), '3,235 V'],
        ['CH2 tepeden tepeye, kayma 3 V', q(10 * S4.h, 2, 'V'), '3,64 V'],
      ],
      errors: [
        'Zaman tabanını 50 ms/bölmede bırakmak → ekran dolu bir bant gibi görünür, periyot okunamaz → 1 ms/bölme seç.',
        'Fazı tepelerden okumak → Δt birkaç derece şaşar, çünkü tepe yassıdır → sıfır geçişlerini karşılaştır.',
        'Kayma 3 V iken fazı 0 V çizgisinden okumak → CH2 sıfırdan hiç geçmez, Δt bulunamaz → dalganın orta seviyesini (3 V) referans al.',
        'Jeneratörün 5 V genliğini tepeden tepeye sanmak → bütün hesaplar yarıya iner → bu jeneratörde genlik tepe değeridir, V_tt = 10 V’tur.',
      ],
      questions: [
        'CH2 ölçümü kuramdan yaklaşık %1 küçük çıktı. Bu fark nereden geliyor?',
        'Kayma 3 V iken multimetre neden 3 + 1,3 = 4,3 V göstermiyor?',
        '400 Hz’de Δt kaç ms olmalı? 68°’yi bundan nasıl bulursun?',
        'Aynı devrede fazın 45° olması için frekans kaç Hz olmalı?',
        'Multimetre AC kuplajlı (DC’yi süzen) olsaydı kayma 3 V’ta ne okurdun?',
      ],
      answers: [
        'Osiloskobun 1 MΩ girişi kondansatöre paralel gelir ve 10 kΩ’luk kaynağı %1 kadar yükler: bir önceki dersteki voltmetre yüklemesinin aynısı.',
        `Etkin değerler doğrudan değil karesel toplanır: √(3² + ${n(S4.rms, 2)}²) ≈ ${q(Math.hypot(3, S4.rms), 2, 'V')}. Çapraz terim 2·V_DC·v_ac’nin bir periyottaki ortalaması sıfırdır.`,
        `T = 2,5 ms; Δt = T·φ/360 ≈ 2,5 · ${n(deg(Math.atan(S4.f / S4.fc)), 1)}/360 ≈ ${q((2.5 * deg(Math.atan(S4.f / S4.fc))) / 360, 2, 'ms')}. Ekranda yarım bölmeye yakın bir kaymadır.`,
        `arctan(f/f_c) = 45° → f = f_c ≈ ${q(S4.fc, 0, 'Hz')}. Aynı frekansta kazanç da 0,707’ye iner; iki koşul birbirini denetler.`,
        `Yalnız AC bileşeni: ≈ ${q(S4.rms, 2, 'V')}. Gerçek aletlerde toplam değeri bulmak için DC ve AC ayrı ayrı ölçülüp karesel toplanır.`,
      ],
      extend: [
        'CH2 probunu ×10 yapıp V_tt’yi yeniden ölç; %1’lik yükleme hatasının onda birine indiğini göster.',
        'Üçgen dalga ver ve multimetre okumasını jeneratör ucunda V_t/√3 ile karşılaştır.',
        '100 Hz, 200 Hz, 400 Hz ve 800 Hz’de fazı ölçüp arctan(f/f_c) eğrisinin üstüne işaretle.',
      ],
    },
    uses: [
      'Güç kaynağı tasarımcısı çıkıştaki dalgalanmayı tepeden tepeye, ısınmayı ise RMS değerle değerlendirir; iki sayı aynı dalgadan okunur.',
      'Ses yükselteçlerinde çıkış gücü, osiloskoptaki tepe değerden değil RMS gerilimden hesaplanır.',
      'Elektrik dağıtımında akım–gerilim faz farkı (cos φ) iki kanallı ölçümle bulunur; reaktif güç kompanzasyonu buna göre ayarlanır.',
      'Araç elektroniğinde krank ve kam sensörlerinin işaretleri arasındaki zaman farkı osiloskopla ölçülerek zamanlama arızası bulunur.',
    ],
    extend: [
      'Osiloskop panelindeki Frekans taraması (Bode) düğmesiyle 10 Hz–5 kHz arasını tara; elle ölçtüğün 400 Hz noktasını eğrinin üstünde bul.',
      'Faz ölçümünden C’yi bul: φ’yi üç frekansta ölç, C = tan φ/(2πf·R) ile hesaplayıp ortalamasını al.',
      'Kare dalga girişinde CH2’nin tepeden tepeye değerini 10·tanh(T/(4RC)) bağıntısıyla karşılaştır; bağıntıyı kendin türet.',
    ],
  },

  'l22-ikikapili': {
    lab: {
      aim: 'C = 220 nF’lık RC iki kapılının kazancını ve fazını köşe frekansında ve bir oktav üstünde ölçmek, aynı devreyi 1 kΩ ile sonlandırıp geçirme bandı kazancı ile köşenin nasıl kaydığını göstermek, sonuçları Bode taramasıyla denetlemek.',
      theory: [
        'Gerilim kazancı çıkış ve giriş kapısında aynı anda ölçülür: A = 20·log(V₂/V₁) dB. Giriş kapıda ölçüldüğü için jeneratörün 50 Ω’u orana girmez.',
        `Yüksüz devre birinci derece alçak geçirendir: f_c = 1/(2πRC). R = 1 kΩ, C = 220 nF için f_c ≈ ${q(FC5, 0, 'Hz')}.`,
        'Köşede kazanç −3,01 dB, faz −45°’dir; bir oktav üstünde (2·f_c) kazanç −6,99 dB olur.',
        'Çıkış R_yük = R ile sonlandırılınca geçirme bandı kazancı R_yük/(R + R_yük) = 1/2 olur; kondansatörün gördüğü direnç R ‖ R_yük = R/2’ye indiğinden köşe iki katına çıkar.',
        'Bir devrenin frekans cevabı ancak kaynak ve yük sonlandırması belirtilince tanımlıdır.',
      ],
      design: [
        DES,
        ['R, C', '1 kΩ, 220 nF', 'Köşe 1 kHz’in altında kalsın: periyot başına yeterli zaman adımı olur, ölçüm kurama yakın çıkar'],
        ['Ölçüm frekansları', `${n(FC5, 0)} Hz ve ${n(2 * FC5, 0)} Hz`, 'Yüksüz köşe ve bir oktav üstü; ikincisi yüklü devrenin köşesidir'],
        ['R_yük', '1 kΩ', 'R’ye eşit: kazancın tam yarıya inmesi kolay tanınır'],
      ],
      procedure: [
        'C’nin Kapasite değerini 0,22 µF yap; yük anahtarı açık kalsın.',
        `Jeneratörü ${n(FC5, 0)} Hz’e ayarla. V_giriş ve V_çıkış multimetrelerini oku, kazancı dB’ye çevir.`,
        'Osiloskopta zaman/bölmeyi 0,5 ms yap; iki kanalın sıfır geçişlerinden fazı bul.',
        `Frekansı ${n(2 * FC5, 0)} Hz yap ve kazancı yeniden hesapla.`,
        `Yük anahtarını kapat. Aynı ${n(2 * FC5, 0)} Hz’de kazancı ölç; sonra 100 Hz’e inip geçirme bandı kazancını kaydet.`,
        'Osiloskopu seçip Frekans taraması (Bode) düğmesine bas; yük anahtarı açık ve kapalıyken bulunan −3 dB frekanslarını yaz.',
        'Elle ölçtüğün dört noktayı dB–log f kâğıdına işaretle, Bode eğrisinin üstüne düşüp düşmediğine bak.',
      ],
      expected: [
        HEAD,
        [`Kazanç, yüksüz, ${n(FC5, 0)} Hz`, q(dB(lp(FC5, FC5)), 2, 'dB'), '−3,05 dB'],
        [`Faz gecikmesi, yüksüz, ${n(FC5, 0)} Hz`, dg(45), '45,2°'],
        [`Kazanç, yüksüz, ${n(2 * FC5, 0)} Hz`, q(dB(lp(2, 1)), 2, 'dB'), '−7,06 dB'],
        ['Kazanç, R_yük bağlı, 100 Hz', q(dB(0.5 * lp(100, 2 * FC5)), 2, 'dB'), '−6,05 dB'],
        [`Kazanç, R_yük bağlı, ${n(2 * FC5, 0)} Hz`, q(dB(0.5 * lp(1, 1)), 2, 'dB'), '−9,07 dB'],
        ['Bode taraması −3 dB frekansı, yüksüz', q(FC5, 0, 'Hz'), '722 Hz'],
        ['Bode taraması −3 dB frekansı, R_yük bağlı', q(2 * FC5, 0, 'Hz'), '1437 Hz'],
      ],
      errors: [
        'Kazancı jeneratör kadranındaki 5 V’a bölerek hesaplamak → kazanç yüksek frekansta kuramdan küçük çıkar → V₁’i her frekansta giriş kapısında yeniden ölç.',
        'dB hesabında 10·log kullanmak → köşede −3 yerine −1,5 dB bulunur → gerilim oranında 20·log kullanılır.',
        'Yük anahtarını kapalı unutup yüksüz ölçüm almak → alçak frekansta bile −6 dB okunur → anahtar konumunu her ölçüm satırına yaz.',
        'Kapasite alanına 220 yazmak → birim µF olduğundan 220 µF girilir, çıkış neredeyse sıfır olur → 0,22 yaz.',
      ],
      questions: [
        'R_yük bağlıyken köşe neden iki katına çıktı? Kondansatörün gördüğü dirençten açıkla.',
        'Yüklü devrede köşedeki kazanç neden −3 dB değil −9 dB?',
        '7,2 kHz’de (yüksüz köşenin 10 katı) kazanç kaç dB beklenir? Bu jeneratörle ölçebilir misin?',
        'Bode taraması neden köşeyi birkaç hertz sapmayla buldu?',
        'Çıkışı 1 kΩ’luk yüke bağlanacak bir süzgeçte köşenin yükten etkilenmemesi için ne yaparsın?',
      ],
      answers: [
        'Jeneratör tarafı kısa devre sayılınca kondansatör R ile R_yük’ü paralel görür: 500 Ω. f_c = 1/(2π·500·C) olduğundan köşe iki katıdır.',
        'Geçirme bandı kazancı zaten −6,02 dB’dir (direnç bölücüsü); köşede bunun üstüne 3,01 dB daha eklenir: −9,03 dB. Köşe, kendi geçirme bandı kazancına göre 3 dB düşüştür.',
        `20·log(1/√101) ≈ ${q(dB(1 / Math.sqrt(101)), 1, 'dB')}. Jeneratör en çok 5 kHz verir; oraya kadar ölçüp −20 dB/dekad eğimle uzatmak gerekir.`,
        'Tarama 24 logaritmik noktada yapılır ve −3 dB noktası iki komşu nokta arasında doğrusal ara değerle bulunur. Eğri köşede bükük olduğu için küçük bir sapma kalır.',
        'Süzgeç ile yük arasına gerilim izleyici (op-amp tampon) konur ya da süzgecin direnci yükün yüzde birinden küçük seçilir.',
      ],
      extend: [
        'R_yük’ü 10 kΩ yapıp köşeyi ve geçirme bandı kazancını önce hesapla, sonra taramayla bul.',
        'İkinci bir 1 kΩ + 220 nF kesimi ekle; ilk köşe frekansında kazancın neden −6 dB değil −9,5 dB dolayında çıktığını göster.',
        'R ile C’nin yerini değiştirip yüksek geçiren iki kapılı kur ve aynı ölçüm tablosunu doldur.',
      ],
    },
    uses: [
      'Hoparlör ayırıcı (crossover) süzgeçlerinin köşesi, sürücünün empedansına göre hesaplanır; yük değişirse ton dengesi bozulur.',
      'Haberleşmede her süzgeç 50 Ω ya da 75 Ω sonlandırma için tanımlanır; ağ analizörü iki kapılıyı bu sonlandırmayla ölçer.',
      'ADC önündeki örtüşme önleyici süzgeç, ADC giriş direnciyle sonlandığı düşünülerek tasarlanır.',
      'Uzun telefon ve kontrol hatlarında kablo iki kapılı olarak modellenir; zayıflama dB/km ile verilir.',
    ],
    extend: [
      'z parametrelerini ölç: çıkış açıkken V₁, I₁ ve V₂’den z₁₁ ile z₂₁’i tek frekansta büyüklük olarak bul (akım için girişe 10 Ω şönt ekle).',
      'Mühendislik analizi penceresindeki AC analiziyle 1 Hz–1 MHz arasını tara ve −20 dB/dekad eğimi 7 kHz’in çok üstünde doğrula.',
      'Aynı köşeyi R = 10 kΩ, C = 22 nF ile kur; 1 kΩ yük bağlayınca kazancın neden bu kez çok daha fazla düştüğünü açıkla.',
    ],
  },
};

// ================================================================== 23: sinyaller ve sistemler
const LTI = { tau: 1050 * 47e-6 };
LTI.pk = (A) => A * (1 - Math.exp(-0.01 / LTI.tau)); // 10 ms'lik darbenin sonundaki değer
const vR = (vk, f) => (vk * 10) / Math.hypot(61, 2 * PI * f * 0.1 - 1 / (2 * PI * f * 1e-6)); // L-C-R bant geçiren çıkışı
const four = (A, k, D = 0.5) => ((4 * A) / (k * PI)) * Math.abs(Math.sin(k * PI * D)); // ±A darbe dizisinin k. harmoniği
const FP = 1 / (2 * PI * 0.01); // R1 + R2 = 10 kΩ, C = 1 µF
const lead = (f, fz, fp) => Math.hypot(1, f / fz) / Math.hypot(1, f / fp);
const S2 = { w0: 1 / Math.sqrt(1 * 10e-6), z: (280 / 2) * Math.sqrt(10e-6) };
S2.wd = S2.w0 * Math.sqrt(1 - S2.z ** 2);
S2.mp = Math.exp((-PI * S2.z) / Math.sqrt(1 - S2.z ** 2));
S2.h = (f) => { const u = (2 * PI * f) / S2.w0; return 1 / Math.hypot(1 - u * u, 2 * S2.z * u); };
const fold = (f, fs) => Math.abs(f - fs * Math.round(f / fs));

const L23 = {
  'l23-lti': {
    lab: {
      aim: 'C = 47 µF’lık RC sistemin kısa darbeye ve adıma cevabını ölçmek; zaman sabitini sönüm eğrisinden bulmak, ölçekleme özelliğini 3 kat yüksek darbeyle sınamak ve dürtü yaklaşımının sınırını sayıyla göstermek.',
      theory: [
        `Sistemin zaman sabiti τ = R_toplam·C’dir. Jeneratörün 50 Ω’u dahil 1050 Ω ve 47 µF için τ ≈ ${q(LTI.tau * 1000, 2, 'ms')}.`,
        'Dürtü cevabı h(t) = (1/τ)·e^(−t/τ)’dir. Darbe süresi t_p, τ’nun çok altındaysa çıkış yaklaşık alan·h(t) olur.',
        'Darbenin sonundaki kesin değer A·(1 − e^(−t_p/τ))’dir. t_p/τ = 0,2 iken dürtü yaklaşımı A·t_p/τ bundan yaklaşık %10 büyük çıkar.',
        'Darbe bittikten sonra sistemin girişi sıfırdır; çıkış yalnız kendi durumuyla, τ ile üstel söner. Bu parça τ’yu ölçmek için kullanılır.',
        'Doğrusallık: giriş k katına çıkarsa çıkış her anda k katına çıkar. Zamanla değişmezlik: her periyottaki cevap aynıdır.',
        'Simülasyonun zaman adımı bu devrede 0,5 ms’dir; ekrandan okunan süreler bu kadar belirsizlik taşır.',
      ],
      design: [
        DES,
        ['C', '47 µF', 'τ darbe süresinin yaklaşık 5 katı: hem darbe gibi hem de yaklaşımın hatası görülebilir'],
        ['Darbe', '5 V × 10 ms, 1 Hz', 'Periyot τ’nun yaklaşık 20 katı: her darbe sıfır başlangıç koşuluyla gelir'],
        ['Büyük darbe', '15 V × 10 ms', 'Tam 3 kat: ölçekleme sınaması'],
      ],
      procedure: [
        'C’yi 47 µF yap, jeneratör ayarlarına dokunma (kare, 1 Hz, görev %1, genlik 2,5 V, kayma 2,5 V).',
        'Osiloskopta CH2’nin en büyük değerini oku. Bunu hem A·(1 − e^(−t_p/τ)) hem A·t_p/τ ile karşılaştır.',
        'Tepeden sonra CH2’nin 1/e’sine (tepenin %37’sine) indiği ana kadar geçen süreyi oku: bu τ’dur.',
        'Tepeden 50 ms sonraki gerilimi oku ve üstel sönümle hesapladığın değerle karşılaştır.',
        'Jeneratörü genlik 7,5 V, kayma 7,5 V yap (0–15 V darbe). Yeni tepeyi ilk tepeye böl.',
        'Genlik ve kaymayı 2,5 V’a, görev oranını %50’ye getir. Bu kez adım cevabını izle ve son değeri kaydet.',
        'Darbe ve adım cevaplarını alt alta çiz; darbe cevabının adım cevabının eğimine benzediğini göster.',
      ],
      expected: [
        HEAD,
        ['CH2 tepe değeri, 5 V darbe', q(LTI.pk(5), 3, 'V'), '0,904 V'],
        ['Tepeden 1/e’ye iniş süresi', q(LTI.tau * 1000, 1, 'ms'), '50,0 ms'],
        ['Tepeden 50 ms sonraki değer', q(LTI.pk(5) * Math.exp(-0.05 / LTI.tau), 3, 'V'), '0,331 V'],
        ['CH2 tepe değeri, 15 V darbe', q(LTI.pk(15), 2, 'V'), '2,71 V'],
        ['Adım cevabının son değeri', q(5, 2, 'V'), '4,99 V'],
      ],
      errors: [
        'Genliği 7,5 V yapıp kaymayı 2,5 V’ta unutmak → darbe −5 V’tan başlar, CH2 sıfıra değil eksi bir değere söner → kaymayı da 7,5 V yap; taban 0 V olsun.',
        'τ’yu R = 1 kΩ ile hesaplamak → hesap ölçümden %5 küçük çıkar → jeneratörün 50 Ω çıkış direncini ekle.',
        'Frekansı 10 Hz’e çıkarmak → görev oranı yüzde olduğundan darbe 1 ms’ye kısalır; tepe yaklaşık onda birine iner, sönüm de bitmeden yeni darbe gelir → 1 Hz’de kal: periyot en az 5τ olsun.',
        '1/e yerine yarı değere iniş süresini τ sanmak → sonuç %31 küçük çıkar → yarılanma süresi 0,693·τ’dur; ya 1/e’yi kullan ya da düzelt.',
      ],
      questions: [
        'Dürtü yaklaşımı tepeyi kaç volt verir, ölçümden yüzde kaç sapar?',
        '15 V’luk darbenin tepesi 5 V’luğun tam 3 katı mı? Bu, hangi özelliği gösterir?',
        'Yaklaşım hatasının %1’in altına inmesi için darbe süresi en çok kaç ms olmalı?',
        'Adım cevabı biliniyorsa 10 ms’lik darbenin cevabını üst üste bindirmeyle nasıl yazarsın?',
        'Kondansatör yerine bir diyot konsaydı ölçekleme sınaması neden tutmazdı?',
      ],
      answers: [
        `5·10/${n(LTI.tau * 1000, 2)} ≈ ${q((5 * 0.01) / LTI.tau, 2, 'V')}; ölçüm 0,904 V olduğundan yaklaşım yaklaşık %12 büyüktür. Darbe sırasında kondansatör dolmaya başladığı için eğim azalır, yaklaşım bunu görmez.`,
        '2,711/0,904 = 3,00: evet. Doğrusallığın ölçekleme (homojenlik) özelliğidir; R ve C’nin değeri gerilime bağlı olmadığı için sağlanır.',
        `Hata yaklaşık t_p/(2τ)’dur. %1 için t_p ≤ 0,02·τ ≈ ${q(0.02 * LTI.tau * 1000, 1, 'ms')} olmalıdır.`,
        'Darbe, u(t) − u(t − t_p) farkıdır: y(t) = 5·[s(t) − s(t − t_p)], s(t) = 1 − e^(−t/τ). t = t_p’de 5·(1 − e^(−t_p/τ)) çıkar, yani tablodaki kesin formül.',
        'Diyodun akım–gerilim bağıntısı üsteldir: giriş 3 katına çıkınca çıkış 3 katına çıkmaz, çünkü eşik gerilimi sabit kalır. Sistem doğrusal değildir ve tek bir h(t) ile tanımlanamaz.',
      ],
      extend: [
        'Darbeyi 5 V × 20 ms (görev %2) ve 10 V × 10 ms olarak ver; alanları eşit iki darbenin tepelerini karşılaştır ve farkı kesin formülle açıkla.',
        'R’yi 2,2 kΩ yapıp aynı darbede tepe ile τ’nun ters orantılı değiştiğini ölç.',
        'CH2’den iki noktayı okuyup τ = Δt/ln(V_a/V_b) ile bul; 1/e yöntemiyle karşılaştır.',
      ],
    },
    uses: [
      'Bir odanın yankı davranışı, balon patlatma ya da kısa ses darbesiyle ölçülen dürtü cevabından çıkarılır.',
      'Yapı mühendisliğinde ve makine teşhisinde darbe çekiciyle vurulup titreşim cevabı ölçülür; doğal frekans ve sönüm buradan bulunur.',
      'Radar ve ultrason alıcılarında yankı, vericinin darbesiyle ortamın dürtü cevabının evrişimidir.',
      'Fabrikada bir fırının sıcaklık denetimi için önce adım cevabı kaydedilir; PID katsayıları bu eğriden seçilir.',
    ],
    extend: [
      'Mühendislik analizinin Geçici hal sekmesinde aynı darbeyi 0,1 ms adımla çöz; tepe değerinin 0,904 V’tan 0,917 V’a yaklaştığını göster ve zaman adımı hatasını tartış.',
      'İkinci bir RC kesimi ekle ve toplam dürtü cevabını iki üstelin evrişimi olarak hesaplayıp ölçümle karşılaştır.',
      'Üçgen dalga girişine cevabı, girişi kısa darbelere bölerek (evrişim toplamı) elle beş noktada hesapla ve CH2’den denetle.',
    ],
  },

  'l23-fourier': {
    lab: {
      aim: 'f₀ ≈ 503 Hz’e akortlu LC süzgeci dalga çözümleyici gibi kullanıp kare ve %25’lik darbe dizisinin seçilmiş harmoniklerini ayırmak; harmonik genliklerini Fourier katsayısı × |H| çarpımıyla hesaplayıp geçici hal ve FFT analizinden okumak.',
      theory: [
        `Süzgeç R üzerinden alınan seri rezonans devresidir: |H(f)| = R/√(R_T² + (ωL − 1/(ωC))²). R_T = 50 + 1 + 10 = 61 Ω ve f₀ ≈ ${q(1 / (2 * PI * Math.sqrt(1e-7)), 1, 'Hz')}.`,
        '±A’lık kare dalgada yalnız tek harmonikler vardır: c_n = 4A/(nπ). Görev oranı D olan darbe dizisinde c_n = (4A/(nπ))·|sin(nπD)|.',
        'Doğrusal devrede her harmonik ayrı ayrı |H| ile çarpılır: v_R,n = c_n·|H(n·f)|.',
        'Temel frekans f₀/5 seçilirse 5. harmonik rezonansa düşer; genliği c₅ kadar küçük olmasına karşın çıkışta en büyük bileşen olur.',
        'Canlı simülasyonda zaman adımı yüksek harmonikleri bir miktar söndürür. Harmonik genliği bu yüzden Mühendislik analizi → Geçici hal ve FFT sekmesinden, küçük adımla okunur.',
      ],
      design: [
        DES,
        ['f = f₀/5', '100,7 Hz', '5. harmonik süzgecin tepesine gelsin'],
        ['f = f₀/2, D = %25', '251,6 Hz', '%50’lik kare dalgada bulunmayan 2. harmonik %25’te ortaya çıkar'],
        ['Sinüs genliği', '3 V tepe', 'Süzgecin tepe kazancını harmoniklerden bağımsız ölçmek için'],
      ],
      procedure: [
        'Jeneratörü sinüs, 503,3 Hz, 3 V tepe yap. V_R multimetresini oku; süzgecin tepe kazancını √2·V_R/3’ten bul.',
        'Jeneratörü kare, 5 V tepe, 100,7 Hz yap. Osiloskopta CH2’nin girişten 5 kat hızlı salındığını gör.',
        'Mühendislik analizi → Geçici hal ve FFT sekmesini aç. Çıkış olarak V(R)’yi seç, Süre’yi 10 periyot (99,3 ms), Kayıt adımı’nı bunun 1/2000’i, Temel frekans’ı 100,7 Hz yap ve Hesapla’ya bas.',
        'Harmonik tablosundan 1., 3. ve 5. harmoniğin tepe genliklerini kaydet.',
        'Jeneratörü 251,6 Hz, görev oranı %25 yap; Süre’yi yine 10 periyoda (39,7 ms), temel frekansı 251,6 Hz’e getirip 2. harmoniği oku.',
        'Her harmonik için c_n·|H(n·f)| çarpımını hesapla ve tabloyla karşılaştır.',
      ],
      expected: [
        HEAD,
        ['V_R (RMS), 3 V sinüs, 503,3 Hz', q(vR(3, 503.3) / Math.SQRT2, 3, 'V'), '0,344 V'],
        ['1. harmonik tepesi, kare 100,7 Hz', q(vR(four(5, 1), 100.7) * 1000, 1, 'mV'), '41,8 mV'],
        ['3. harmonik tepesi, kare 100,7 Hz', q(vR(four(5, 3), 302.1) * 1000, 1, 'mV'), '61,8 mV'],
        ['5. harmonik tepesi, kare 100,7 Hz', q(vR(four(5, 5), 503.5) * 1000, 0, 'mV'), '208 mV'],
        ['2. harmonik tepesi, %25 darbe, 251,6 Hz', q(vR(four(5, 2, 0.25), 503.2), 3, 'V'), '0,509 V'],
      ],
      errors: [
        'Frekansı 100,7 yerine 110 Hz yapmak → 5. harmonik 550 Hz’e kayar ve çıkış belirgin küçülür (süzgecin bant genişliği 97 Hz’dir) → frekansı f₀/5’e geri getir.',
        'FFT’de temel frekans alanını eski değerinde bırakmak → harmonik tablosunda sıralar karışır, THD anlamsız çıkar → temel frekansı jeneratörle aynı yap.',
        'Kayıt süresini periyodun tam katı seçmemek → spektrumda çizgiler yayılır (sızıntı) ve genlik eksik okunur → süreyi 10/f yap.',
        'Multimetredeki RMS’i harmoniğin tepe değeriyle karşılaştırmak → √2 kat fark çıkar → aynı türden değerleri karşılaştır; ayrıca RMS bütün harmoniklerin toplamıdır.',
      ],
      questions: [
        '100,7 Hz’lik kare dalgada 5. harmonik girişte 1. harmoniğin beşte biridir. Çıkışta neden onun yaklaşık 5 katı?',
        'Görev oranı %25 iken hangi harmonikler hiç görünmez? Formülden göster.',
        'Çıkıştaki 1., 3. ve 5. harmonikten V_R’nin yaklaşık RMS değerini bul.',
        'Aynı süzgeçle 7. harmoniği ölçmek isteseydin temel frekansı kaç Hz yapardın, tepesi kaç mV beklenir?',
        'R’yi 10 Ω’dan 47 Ω’a çıkarmak harmonik ayırma yeteneğini nasıl etkiler?',
      ],
      answers: [
        `Girişte c₅/c₁ = 0,2’dir ama süzgeç 503,5 Hz’i ${n(vR(1, 503.5), 3)}, 100,7 Hz’i ${n(vR(1, 100.7), 4)} kazançla geçirir: oran yaklaşık ${n(vR(1, 503.5) / vR(1, 100.7), 0)}. 0,2 · ${n(vR(1, 503.5) / vR(1, 100.7), 0)} ≈ ${n((0.2 * vR(1, 503.5)) / vR(1, 100.7), 1)}.`,
        'sin(nπ/4) = 0 olanlar: n = 4, 8, 12… Görev oranı 1/N olan darbe dizisinde N’nin katları bulunmaz.',
        `√[(41,9² + 62,0² + 208,7²)/2] ≈ ${q(Math.hypot(41.9, 62, 208.7) / Math.SQRT2, 0, 'mV')}. Harmonikler dik olduğundan karesel toplanır.`,
        `f = 503,3/7 ≈ ${q(503.3 / 7, 1, 'Hz')}; tepe = c₇·|H(f₀)| ≈ ${q(vR(four(5, 7), 503.3) * 1000, 0, 'mV')}.`,
        `Q = ω₀L/R_T, R_T = 98 Ω ile 5,2’den ${n((2 * PI * 503.3 * 0.1) / 98, 1)}’ye iner: bant genişler, komşu harmonikler daha az bastırılır. Çıkış genliği büyür ama ayırma kötüleşir.`,
      ],
      extend: [
        'Üçgen dalgayı 100,7 Hz’de ver; 5. harmoniğin c₅ = 8A/(25π²) ile uyumunu FFT’den denetle.',
        'Görev oranını %33’e getirip 3. harmoniğin neredeyse kaybolduğunu göster.',
        'Osiloskobun CH2’sinde 5. harmoniğin iki kare kenarı arasında sönümlendiğini ölç; sönüm hızından Q’yu tahmin et.',
      ],
    },
    uses: [
      'Radyo ve telsiz alıcısının akort devresi, antenden gelen çok sayıda istasyon arasından tek bir frekans bandını böyle seçer.',
      'Enerji kalitesi analizörleri şebeke akımının 3., 5. ve 7. harmoniklerini ölçerek trafo ve nötr iletkeni aşırı ısınmasını önceden gösterir.',
      'Frekans çoğaltıcılar, bir kristal osilatörün üst harmoniğini rezonans devresiyle süzerek daha yüksek frekans üretir.',
      'Rulman arızalarında titreşim sinyalinin harmonik deseni, hangi parçanın bozulduğunu söyler.',
    ],
    extend: [
      'Frekansı 90–110 Hz arasında 2 Hz adımla değiştirip V_R’yi kaydet; ortaya çıkan eğriden süzgecin bant genişliğini bul ve f₀/Q ile karşılaştır.',
      'Mühendislik analizinde V_R yerine C’nin gerilimini seç; aynı kare dalgada hangi harmoniğin öne çıktığını önceden kestir.',
      'Parseval bağıntısını dene: girişteki kare dalganın ilk 9 harmoniğinin güç toplamı, toplam gücün yüzde kaçıdır?',
    ],
  },

  'l23-bode': {
    lab: {
      aim: 'Bir kutup ve bir sıfırı olan R1–R2–C devresinin kazancını kutbun altında, kutup ile sıfır arasında ve sıfırın üstünde ölçmek; ölçümleri asimptotik Bode çizimine yerleştirip kalan sapmaları açıklamak.',
      theory: [
        'Transfer fonksiyonu H(s) = (1 + s·R2·C)/(1 + s·(R1 + R2)·C)’dir: kutup alçak, sıfır yüksek frekanstadır.',
        'Genlik |H| = √(1 + (f/f_z)²)/√(1 + (f/f_p)²), faz φ = arctan(f/f_z) − arctan(f/f_p) olur.',
        'f ≪ f_p iken kazanç 1’e, f ≫ f_z iken direnç bölücüsünün oranı R2/(R1 + R2)’ye gider; arada eğim −20 dB/dekaddır.',
        'Faz iki uçta sıfıra döner: geç yönde en büyük fazı kutup ile sıfırın geometrik ortalamasında verir. Devrenin adı geciktirici (lag) kompanzatördür.',
        'Kazanç CH2/CH1 oranından bulunursa jeneratörün 50 Ω’u hesaba girmez; osiloskobun 1 MΩ’u ise 9 kΩ’luk kolu alçak frekansta yaklaşık %1 yükler.',
      ],
      design: [
        DES,
        ['R1, R2, C', '9 kΩ, 1 kΩ, 1 µF', 'Kutup ile sıfır arasında tam bir dekat; ikisi de ölçüm aralığında'],
        ['Ölçüm noktaları', '5, 30, 300 Hz', 'Kutbun altı, eğimli bölge ve sıfırın üstü: her bölgeden bir nokta'],
        ['Değiştirilmiş R2', '4,7 kΩ', 'Yüksek frekans kazancı 1/10’dan yaklaşık 1/3’e çıkar'],
      ],
      procedure: [
        'Jeneratörü 5 Hz’e, osiloskobu 50 ms/bölmeye al. Üç periyot geçince CH2 ve CH1 Vpp oranını hesapla.',
        '30 Hz ve 10 ms/bölmede oranı ve iki dalganın sıfır geçişleri arasındaki fazı ölç.',
        '300 Hz ve 2 ms/bölmede aynı iki ölçümü tekrarla; fazın 30 Hz’dekinden küçük olduğuna dikkat et.',
        'Osiloskopta Frekans taraması (Bode) düğmesine bas; elle ölçtüğün noktaları eğride bul.',
        'R2’yi 4,7 kΩ yap, 1 kHz’de (1 ms/bölme) kazancı yeniden ölç.',
        'Dört ölçümü dB’ye çevir ve asimptotik çizimin üstüne işaretle; asimptottan en büyük sapmanın hangi noktada olduğunu yaz.',
      ],
      expected: [
        HEAD,
        ['Kazanç, 5 Hz', n(lead(5, FP * 10, FP), 3), '0,947'],
        ['Kazanç, 30 Hz', n(lead(30, FP * 10, FP), 3), '0,475'],
        ['Faz gecikmesi, 30 Hz', dg(deg(Math.atan(30 / FP) - Math.atan(30 / (10 * FP)))), '51,2°'],
        ['Kazanç, 300 Hz', n(lead(300, FP * 10, FP), 3), '0,113'],
        ['Faz gecikmesi, 300 Hz', dg(deg(Math.atan(300 / FP) - Math.atan(300 / (10 * FP)))), '24,7°'],
        ['Kazanç, 1 kHz, R2 = 4,7 kΩ', n(lead(1000, 1 / (2 * PI * 4.7e-3), 1 / (2 * PI * 13.7e-3)), 3), '0,342'],
      ],
      errors: [
        '5 Hz’e geçer geçmez okumak → ilk periyotlarda geçici hal sürer, CH2 orta çizgiden kaymış görünür → en az 3 periyot (0,6 s) bekle.',
        'Zaman tabanını 5 Hz’de 10 ms/bölmede bırakmak → ekranda yarım periyot vardır, Vpp eksik okunur → ekranda en az 2 periyot olsun.',
        'CH2’yi R2’nin alt ucuna bağlamak → yalnız kondansatör gerilimi ölçülür, yüksek frekansta kazanç 0,1’de durmayıp düşmeye devam eder → probu R1–R2 düğümüne al.',
        'Faz için CH1’i referans almamak → işaret karışır → CH2’nin CH1’den geç gelmesi gecikme (eksi faz) demektir.',
      ],
      questions: [
        '30 Hz’de asimptotik çizim kaç dB verir? Ölçümle fark kaç dB?',
        '5 Hz’deki ölçüm neden kuramdan yaklaşık %1 küçük?',
        'R2 = 4,7 kΩ iken kutup ve sıfır kaç Hz’e taşınır?',
        '300 Hz’de fazın 30 Hz’dekinden küçük olması neyi gösterir?',
        'Bu devrede kazanç hiçbir frekansta R2/(R1 + R2)’nin altına inmez. Nedenini kondansatörün empedansından açıkla.',
      ],
      answers: [
        `Asimptot f_p’den sonra −20·log(30/f_p) = ${q(-20 * Math.log10(30 / FP), 2, 'dB')}; ölçüm 20·log 0,475 ≈ ${q(dB(0.4745), 2, 'dB')}. Fark ${n(Math.abs(dB(0.4745) + 20 * Math.log10(30 / FP)), 1)} dB’dir: kırılma noktasına yakın olduğundan gerçek eğri asimptotun altından geçer.`,
        'Osiloskobun CH2 girişi (1 MΩ) çıkışa paraleldir. Alçak frekansta kondansatör neredeyse açık devre olduğundan 9 kΩ ile 1 MΩ bölücü yapar: 1/(1 + 0,009) ≈ 0,991.',
        `f_p = 1/(2π·13,7 kΩ·1 µF) ≈ ${q(1 / (2 * PI * 0.0137), 1, 'Hz')}, f_z = 1/(2π·4,7 kΩ·1 µF) ≈ ${q(1 / (2 * PI * 0.0047), 1, 'Hz')}. İkisi yaklaşır, geçiş bölgesi daralır.`,
        'Sıfırın öne getirici etkisi (+arctan f/f_z) kutbun gecikmesini geri almaya başlamıştır. Yalnız kutup olsaydı faz −90°’ye doğru büyümeyi sürdürürdü.',
        'Yüksek frekansta X_C → 0 olur ve R2–C kolunda yalnız R2 kalır: devre dirençli bölücüye döner. Kazanç bu yüzden sabit bir tabana oturur.',
      ],
      extend: [
        'C’yi R2 kolundan çıkarıp R1’e paralel bağla, R2’nin alt ucunu doğrudan GND’ye getir: öne getirici (lead) devrede CH2’nin CH1’den önce geldiğini ölç.',
        'CH2 probunu ×10 yapıp 5 Hz’deki sapmanın azaldığını göster.',
        'C’yi 0,1 µF yapıp Bode eğrisinin biçim değiştirmeden bir dekat sağa kaydığını doğrula.',
      ],
    },
    uses: [
      'Anahtarlamalı güç kaynağının geri besleme döngüsü, tam bu kutup–sıfır çiftiyle kararlı hâle getirilir.',
      'Ses cihazlarındaki bas ton denetimi, kazancı belirli bir köşenin altında ve üstünde iki ayrı düzeyde tutan aynı tür devredir.',
      'Servo ve robot kollarında geciktirici kompanzatör, kalıcı durum hatasını azaltırken faz payını korur.',
      'Osiloskop probunun ayar vidası, bir kutup ile bir sıfırı üst üste getirip düz frekans cevabı elde eder.',
    ],
    extend: [
      'Mühendislik analizinin AC sekmesinde 1 Hz–100 kHz arasını tara; faz eğrisinin tepe noktasını ve değerini bulup arcsin((a − 1)/(a + 1)) bağıntısıyla karşılaştır (a = f_z/f_p).',
      'Devrenin adım cevabını kare dalgayla ölç; başlangıç sıçramasının yüksek frekans kazancına, son değerin alçak frekans kazancına eşit olduğunu göster.',
      'Aynı transfer fonksiyonunu op-amp ile 0 dB’nin üstünde kazançla gerçekleştir ve iki devrenin Bode eğrilerini karşılaştır.',
    ],
  },

  'l23-ikinci': {
    lab: {
      aim: 'Seri R–L–C devresini R = 220 Ω ile orta sönümlü hâle getirip frekans cevabını (rezonans ve bir oktav üstü) ve adım cevabını (aşım, tepe süresi) ölçmek; iki cevabın tek bir ζ ile açıklandığını göstermek.',
      theory: [
        'Standart biçim H(s) = ω₀²/(s² + 2ζω₀s + ω₀²)’dir; ω₀ = 1/√(LC), ζ = (R_toplam/2)·√(C/L).',
        `R = 220 Ω için R_toplam = 220 + 50 + 10 = 280 Ω ve ζ ≈ ${n(S2.z, 3)} bulunur.`,
        'Doğal frekansta |H| = 1/(2ζ) = Q’dur; bu frekansta faz −90°’dir.',
        'Adım cevabında aşım M_p = e^(−πζ/√(1 − ζ²)), ilk tepeye varış süresi t_p = π/ω_d ve ω_d = ω₀·√(1 − ζ²)’dir.',
        'ζ ≥ 1 olunca kökler gerçeldir, aşım kaybolur ve cevap iki üstelin toplamı olur.',
        'Tepe süresi 0,5 ms’lik zaman adımıyla okunur; 11 ms dolayında bu, %5’e kadar okuma belirsizliği demektir.',
      ],
      design: [
        DES,
        ['R', '220 Ω', 'ζ 0,4–0,5 arasında: aşım hem görünür hem birkaç salınımda söner'],
        ['L, C', '1 H, 10 µF', 'f₀ şebeke frekansına yakın, periyot başına yeterli zaman adımı var'],
        ['Kare dalga', '5 Hz', 'Yarım periyot 100 ms: bir sonraki kenardan önce salınım biter'],
      ],
      procedure: [
        'R’yi 220 Ω yap. Jeneratör 50,3 Hz sinüste dursun; CH2’nin Vpp değerini kaydet.',
        'Frekansı 100 Hz yap, CH2’nin Vpp değerini yeniden oku. |H|’yi formülden hesapla.',
        'Jeneratörü kare, 5 Hz, osiloskobu 20 ms/bölme yap. CH2’nin en büyük değerini (ilk tepe) oku.',
        'Yükselen kenar ile ilk tepe arasındaki süreyi osiloskop çizgilerinden oku.',
        'Ölçtüğün aşımdan ζ’yi geri hesapla ve R_toplam’dan bulunanla karşılaştır.',
        'R’yi 1 kΩ yap: aşımın kaybolduğunu ve yükselmenin yavaşladığını gör, son değeri kaydet.',
      ],
      expected: [
        HEAD,
        ['CH2 tepeden tepeye, 50,3 Hz', q(5 * S2.h(50.3), 2, 'V'), '5,59 V'],
        ['CH2 tepeden tepeye, 100 Hz', q(5 * S2.h(100), 2, 'V'), '1,43 V'],
        ['Adım cevabının ilk tepesi', q(5 * (1 + S2.mp), 2, 'V'), '6,06 V'],
        ['İlk tepeye varış süresi', q((PI / S2.wd) * 1000, 1, 'ms'), '11,5 ms'],
        ['CH2 en büyük değeri, R = 1 kΩ, kare', q(5, 2, 'V'), '4,99 V'],
      ],
      errors: [
        'ζ hesabında yalnız R’yi kullanmak → ζ = 0,35 çıkar ve aşım ölçümden büyük tahmin edilir → 50 Ω kaynak ve 10 Ω sargı direncini ekle.',
        'Aşımı 0 V’tan değil tepeden tepeye ölçmek → değer hep büyük çıkar → aşımı 5 V’luk son değere göre hesapla: (V_tepe − 5)/5.',
        'Kare dalgayı 50 Hz’de bırakmak → salınım bitmeden yeni kenar gelir, tepeler birbirine karışır → 5 Hz’e in.',
        'C’yi 10 yerine 1 µF yapmak → f₀ yaklaşık 159 Hz’e çıkar, ζ üçte birine iner → değeri µF olarak denetle.',
      ],
      questions: [
        'Ölçülen 6,06 V’luk ilk tepeden ζ’yi geri hesapla.',
        'Rezonans tepesi tam f₀’da mı? Tepenin gerçek yerini bul.',
        '100 Hz’de R = 220 Ω ile R = 100 Ω arasındaki çıkış farkı neden küçük?',
        'R = 1 kΩ’da ζ kaç? Yükselmeyi hangi zaman sabiti belirler?',
        'Kritik sönüm (ζ = 1) için R kaç ohm olmalı?',
      ],
      answers: [
        `M_p = (6,06 − 5)/5 = 0,212; ln(0,212) = −1,551. ζ = 1,551/√(π² + 1,551²) ≈ ${n(1.551 / Math.hypot(PI, 1.551), 3)}; bileşen değerlerinden gelen ${n(S2.z, 3)} ile uyumludur.`,
        `Hayır: f_r = f₀·√(1 − 2ζ²) = 50,3·√(1 − 2·${n(S2.z, 3)}²) ≈ ${q(50.33 * Math.sqrt(1 - 2 * S2.z ** 2), 1, 'Hz')}. Sönüm büyüdükçe tepe sola kayar ve ζ > 0,707’de kaybolur.`,
        'f ≫ f₀ bölgesinde |H| ≈ (f₀/f)²’dir; bu asimptot ζ’den bağımsızdır. Sönüm asıl etkisini f₀ çevresinde gösterir.',
        `R_toplam = 1060 Ω → ζ = 530·√(10⁻⁵) ≈ ${n(530 * Math.sqrt(1e-5), 2)}. Yavaş kök s = −ω₀(ζ − √(ζ² − 1)) ≈ −${n(S2.w0 * (1.676 - Math.sqrt(1.676 ** 2 - 1)), 0)} s⁻¹: baskın zaman sabiti yaklaşık ${q(1000 / (S2.w0 * (1.676 - Math.sqrt(1.676 ** 2 - 1))), 1, 'ms')}, yani R_toplam·C’ye yakındır.`,
        `R_toplam = 2·√(L/C) = 2·√(10⁵) ≈ ${q(2 * Math.sqrt(1e5), 0, 'Ω')} → R ≈ ${q(2 * Math.sqrt(1e5) - 60, 0, 'Ω')}.`,
      ],
      extend: [
        'Çıkışı kondansatör yerine R üzerinden al: aynı devre bant geçiren olur; tepenin tam f₀’da ve kazancın R/R_toplam olduğunu ölç.',
        'R’yi 0’a yakın (1 Ω) yapıp kare dalgada art arda gelen tepelerin oranından logaritmik azalmayı ve ζ’yi bul.',
        'L’yi 0,25 H yapıp hem f₀’ın hem ζ’nin nasıl değiştiğini önce hesapla, sonra ölç.',
      ],
    },
    uses: [
      'Otomobil süspansiyonunda amortisör, kütle–yay sisteminin sönüm oranını ayarlar; düşük ζ tümsekten sonra sallanma demektir.',
      'Bas hoparlör kutularının tasarımında toplam Q değeri seçilir; 0,707 düz, daha büyüğü tepeli bas verir.',
      'Drone uçuş kontrolcüsünün PID ayarında açı cevabının aşımı ve yerleşme süresi ζ üzerinden değerlendirilir.',
      'Anahtarlamalı kaynakların LC çıkış süzgeci yük kalkınca aşım yapar; sönüm bu yüzden denetlenir.',
    ],
    extend: [
      'Bode taramasında R = 100, 220 ve 390 Ω için tepe değerlerini ve tepe frekanslarını tabloya dök; 1/(2ζ√(1 − ζ²)) ile karşılaştır.',
      'Mühendislik analizinin Geçici hal sekmesinde %2 yerleşme süresini bulup 4/(ζω₀) kuralının ne kadar isabetli olduğunu sına.',
      'İki aynı RC kesimini art arda bağlayarak ikinci derece sistem kur; bu devrede ζ’nin neden hiç 1’in altına inemediğini göster.',
    ],
  },

  'l23-ornekleme': {
    lab: {
      aim: 'Arduino’nun belirli aralıkla örneklediği sinüsün frekansını Nyquist sınırının altında ve üstünde ölçmek; örtüşen frekansları katlama formülüyle önceden hesaplayıp örnekleme hızını artırarak hatayı ortadan kaldırmak.',
      theory: [
        'Örnekleme periyodu T_s ise f_s = 1/T_s’dir; yalnız f_s/2’nin altındaki bileşenler doğru temsil edilir.',
        'Üstündeki frekanslar katlanır: f_görünen = |f − k·f_s|, k en yakın tam sayıdır. Sonuç daima 0 ile f_s/2 arasındadır.',
        'Program frekansı, 1 saniyede örneklerin 512 düzeyini yukarı doğru kaç kez geçtiğini sayarak bulur. Çözünürlük bu yüzden 1 Hz’dir.',
        'Örtüşme örnekleme anında oluşur; sayılar bir kez bozulunca yazılımla ayıklanamaz. Çare f_s’yi artırmak ya da ADC’den önce analog süzgeç koymaktır.',
      ],
      design: [
        DES,
        ['f_s', '100 Hz, sonra 250 Hz', 'Ts = 10 ve 4 ms: millis ile tam sayı olarak kurulabilen değerler'],
        ['Sinyal', '2 V tepe, 2,5 V kayma', '0,5–4,5 V arasında kalır: ADC girişinde kırpılma olmaz'],
        ['Deneme frekansları', '35, 85, 120, 190 Hz', 'Biri f_s = 100 Hz’de sınırın altında, ötekiler üstünde'],
      ],
      procedure: [
        'Ts = 10 iken jeneratörü 35 Hz yap, seri monitörü aç ve yazılan f değerini kaydet (değişiklikten sonra en az iki satır bekle).',
        'Jeneratörü 85 Hz, sonra 120 Hz yap. Her biri için önce görünen frekansı hesapla, sonra seri monitörden oku.',
        'Jeneratörü 100 Hz yap: programın neden 0’a yakın bir değer yazdığını açıkla.',
        'Kod penceresinde const int Ts = 4; yaz ve yükle (f_s = 250 Hz). 120 Hz’i yeniden ölç.',
        'Jeneratörü 190 Hz yap; yeni f_s için bir kez daha örtüşme gör.',
        'Altı ölçümü f – f_görünen eksenlerinde işaretle: zikzak (katlama) grafiği ortaya çıkmalı.',
      ],
      expected: [
        HEAD,
        ['Görünen f, 35 Hz, Ts = 10 ms', q(fold(35, 100), 0, 'Hz'), '35 Hz'],
        ['Görünen f, 85 Hz, Ts = 10 ms', q(fold(85, 100), 0, 'Hz'), '15 Hz'],
        ['Görünen f, 120 Hz, Ts = 10 ms', q(fold(120, 100), 0, 'Hz'), '20 Hz'],
        ['Görünen f, 120 Hz, Ts = 4 ms', q(fold(120, 250), 0, 'Hz'), '120 Hz'],
        ['Görünen f, 190 Hz, Ts = 4 ms', q(fold(190, 250), 0, 'Hz'), '60 Hz'],
      ],
      errors: [
        'Frekansı değiştirip ilk satırı okumak → değer iki frekansın karışımı çıkar, çünkü sayım penceresi değişimin ortasına denk gelmiştir → ikinci tam satırı bekle.',
        'Kodda Ts’yi değiştirip yüklememek → seri monitörde eski fs değeri yazmaya devam eder → satırdaki fs’yi denetle, kodu yeniden yükle.',
        'DC kaymayı 0 V yapmak → eksi yarı 0 okunur, eşik 512’nin geçilmesi için tepe 2,5 V’u aşamaz ve f = 0 yazar → kaymayı 2,5 V’a getir.',
        'Ts’yi 0 ya da ondalıklı yazmak → int tipi ondalığı atar, zamanlama bozulur → en küçük anlamlı değer 1 ms’dir.',
      ],
      questions: [
        '85 Hz ile 15 Hz’i yalnız örneklere bakarak ayırt edebilir misin? Neden?',
        'f_s = 250 Hz’de 60 Hz okunuyor. Gerçek frekans hangi değerler olabilir (ilk dördünü yaz)?',
        '100 Hz’lik sinyalde her örnek nereye düşer? Sonuç neden 0?',
        'Şebekeden gelen 50 Hz’lik parazitin veride hiç görünmemesi için f_s nasıl seçilebilir? Bu iyi bir çözüm müdür?',
        '0–40 Hz’lik titreşimi f_s = 250 Hz ile ölçüyorsun. Örtüşme önleyici süzgeç hangi frekanstan sonra iyi bastırmalı?',
      ],
      answers: [
        'Hayır. sin(2π·85·n/100) = −sin(2π·15·n/100): bütün örnekler bir işaret farkıyla aynıdır. Bilgi, iki örnek arasında ne olduğu bilinmediği için kaybolur.',
        '|f − k·250| = 60 → 60, 190, 310 ve 440 Hz. Örneklerden hangisi olduğu anlaşılamaz; analog süzgeç ya da ikinci bir örnekleme hızı gerekir.',
        'T_s sinyalin tam bir periyodudur: her örnek dalganın aynı noktasına denk gelir, sayılar sabit kalır. Eşik hiç geçilmediği için sayaç 0’da kalır.',
        'f_s = 50 Hz ya da tam böleni seçilirse parazit sabit bir kaymaya dönüşür; tam görünmez olmaz ve şebeke frekansı oynadıkça yavaş bir dalgalanma üretir. 20 ms boyunca ortalama almak daha sağlam çözümdür.',
        'Banda (0–40 Hz) katlanabilecek ilk frekans 250 − 40 = 210 Hz’dir. Süzgeç 40 Hz’i geçirip 210 Hz ve üstünü bastırmalıdır; arada geniş bir geçiş bandı kalır, düşük dereceli süzgeç yeter.',
      ],
      extend: [
        'A0’dan önce 1 kΩ + 10 µF alçak geçiren süzgeç koy; 85 Hz’lik sinyalde programın artık 15 yazıp yazmadığını, sinyal genliğini de seri monitöre yazdırarak incele.',
        'Üçgen dalgayı 15 Hz’de ver ve görünen frekansın neden değişmediğini, dalga biçiminin ise neden bozulabileceğini açıkla.',
        'Programı iki farklı Ts ile sırayla ölçüp gerçek frekansı 0–250 Hz arasında tek anlamlı bulacak şekilde geliştir.',
      ],
    },
    uses: [
      'Müzik kaydında 44,1 kHz ve 48 kHz örnekleme, 20 kHz’e kadar duyulan bandı örtüşmesiz taşımak için seçilmiştir.',
      'Drone jiroskopları motor titreşiminin uçuş bandına katlanmaması için birkaç kHz’de örneklenir ve önünde analog süzgeç bulunur.',
      'Sayısal osiloskoplarda yetersiz örnekleme hızı, var olmayan yavaş bir dalga gösterir; kullanıcı bunu zaman tabanını değiştirerek anlar.',
      'Stroboskop lambasıyla dönen milin duruyor gibi görünmesi, devir ölçümünde ve kayış denetiminde bilerek kullanılan örtüşmedir.',
    ],
    extend: [
      'Örtüşmeyi yararlı kullan: 5 kHz’e kadar çıkabilen jeneratörden 1003 Hz ver, f_s = 100 Hz’de görünen 3 Hz’lik dalgayı ölç ve alt örneklemeyle frekans düşürmenin ilkesini açıkla.',
      'Programa 20 örneklik kayan ortalama ekle; bunun örtüşen bileşeni neden silemediğini ama 50 Hz’i neden bastırabildiğini göster.',
      'Aynı sinyali kuantalama açısından incele: genliği 2 V’tan 20 mV’a indirince frekans ölçümünün hangi noktada bozulduğunu bul.',
    ],
  },
};

// ================================================================== 24: elektromanyetik
const share = (V, a, b) => (V * a) / (a + b); // kapalı sistemde yük paylaşımı
const lost = (V, a, b) => 0.5 * par(a, b) * 1e-6 * V * V * 1000; // mJ, C µF
const M5 = { X: 1 / (2 * PI * 500 * 0.22e-6) };
M5.i = (5 / Math.hypot(150, M5.X)) * 1000;

const L24 = {
  'l24-gauss': {
    lab: {
      aim: '12 V’a doldurulan 100 µF’lık kondansatörün yükünü 47 µF ve 220 µF’lık boş kondansatörlerle paylaştırmak; yük korunumunu son gerilimden, kaybolan alan enerjisini ölçülen gerilimlerden doğrulamak ve bu kaybın dirence bağlı olmadığını göstermek.',
      theory: [
        'Kapasitans geometriden gelir: C = ε₀ε_r·A/d. Üzerindeki yük Q = C·V, elektrik alanında depolanan enerji W = ½·C·V²’dir.',
        'S anahtarı B’ye alınınca C1 kaynaktan ayrılır. Üst plakaların oluşturduğu düğüme dışarıdan yük gelemez: Q toplamı sabittir.',
        'Son durumda iki gerilim eşittir: V_son = V₀·C1/(C1 + C2).',
        'Enerji korunmaz: ΔW = ½·(C1·C2/(C1 + C2))·V₀² kadarı R2’de ısıya dönüşür. İfadede R2 yoktur.',
        'R2 yalnız süreyi belirler: τ = R2·(C1·C2/(C1 + C2)), çünkü iki kondansatör akım yolunda seri durur.',
      ],
      design: [
        DES,
        ['V', '12 V', 'Kondansatörlerin 50 V anma geriliminin çok altında'],
        ['C2', '47 µF ve 220 µF', 'Biri C1’den küçük, biri büyük: son gerilim V₀/2’nin iki yanına düşer'],
        ['R2', '470 Ω, sonra 4,7 kΩ', 'Aynı son durumun 10 kat yavaş oluştuğunu görmek için'],
      ],
      procedure: [
        'V’yi 12 V, C2’yi 47 µF yap. S A’dayken C1 dolsun; V_C1’i kaydet.',
        'S’yi B’ye al ve iki voltmetre eşitlenince okunan son gerilimi yaz.',
        'Simülasyonu sıfırla (kondansatörler boşalır), C2’yi 220 µF yap ve deneyi yinele.',
        'Ölçülen gerilimlerden paylaşım öncesi ve sonrası enerjiyi hesapla; farkı ΔW formülüyle karşılaştır.',
        'Sıfırla, R2’yi 4,7 kΩ yap ve osiloskop ekle: CH1 C1’in, CH2 C2’nin üst ucuna, GND ortak uca; iki prob ×10, 100 ms/bölme.',
        'C1’i doldurup S’yi B’ye al. CH2’nin son değerinin %63’üne ulaşma süresini oku ve R2·C_seri ile karşılaştır.',
        'R2 değişmesine karşın son gerilimin aynı kaldığını tabloya not et.',
      ],
      expected: [
        HEAD,
        ['V_C1, dolu', q(12, 2, 'V'), '12,00 V'],
        ['V_son, C2 = 47 µF', q(share(12, 100, 47), 2, 'V'), '8,15 V'],
        ['V_son, C2 = 220 µF', q(share(12, 100, 220), 2, 'V'), '3,75 V'],
        ['Isıya dönüşen enerji, C2 = 220 µF', q(lost(12, 100, 220), 2, 'mJ'), '4,95 mJ'],
        ['CH2’nin %63’e çıkış süresi, R2 = 4,7 kΩ', q(4700 * par(100, 220) * 1e-3, 0, 'ms'), '322 ms'],
      ],
      errors: [
        'İkinci denemeden önce sıfırlamayı unutmak → C2 boş başlamaz, son gerilim hesaptan yüksek çıkar → her denemeden önce simülasyonu sıfırla ya da başlangıç yükünü de hesaba kat.',
        'C1 dolmadan S’yi B’ye almak → son gerilim küçük çıkar → R1·C1 = 47 ms olduğundan en az 0,3 s bekle.',
        'Enerji hesabında C’yi µF olarak bırakmak → sonuç milyon kat büyük çıkar → 100 µF = 10⁻⁴ F yaz.',
        'Son gerilimi seri kondansatör formülüyle bulmaya çalışmak → yanlış oran çıkar → son durumda kondansatörler paraleldir; seri birleşim yalnız τ hesabına girer.',
      ],
      questions: [
        'C2 = 220 µF için paylaşımdan sonra C2’de kaç µC bulunur? C1’dekiyle toplamı başlangıç yüküne eşit mi?',
        'R2 = 0,47 Ω yapılsaydı kaybolan enerji ve en büyük akım ne olurdu?',
        'R2 tam sıfır olsaydı kaybolan enerji nereye giderdi?',
        'C1’in enerjisini kayıpsıza yakın aktarmak için devreye hangi elemanı eklersin?',
        'C2 = 47 µF durumunda enerjinin yüzde kaçı kaybolur?',
      ],
      answers: [
        `Q2 = 220·3,75 = ${q(220 * 3.75, 0, 'µC')}, Q1 = 100·3,75 = 375 µC; toplam 1200 µC = 100 µF · 12 V. Yük korunur.`,
        `Enerji aynı kalır: ${q(lost(12, 100, 220), 2, 'mJ')}. İlk andaki akım 12/0,47 ≈ ${q(12 / 0.47, 1, 'A')} olur; kısa sürede çok büyük akım geçer, gerçek devrede anahtar kontağı zarar görür.`,
        'Gerçekte R sıfır olamaz: kablo ve kontak direncinde ısı, kalan endüktans yüzünden sönümlü salınım ve az miktarda ışıma olarak harcanır. Son denge yine aynı gerilimdedir, dolayısıyla kayıp da aynıdır.',
        'Seri bobin. Akım bobinde manyetik enerji olarak saklanır; anahtar akım sıfırdayken açılırsa enerji ısıya dönüşmeden C2’ye geçer. Anahtarlamalı dönüştürücüler bu ilkeyi kullanır.',
        `ΔW/W₀ = C2/(C1 + C2) = 47/147 ≈ ${pct((47 / 147) * 100, 0)}. C2 küçüldükçe oransal kayıp azalır.`,
      ],
      extend: [
        'C2’ye paralel ikinci bir 100 µF bağla ve üç kondansatörlü paylaşımda son gerilimi önce hesapla, sonra ölç.',
        'S’yi A–B arasında birkaç kez gidip getir; V_C2’nin her turda V’ye nasıl yaklaştığını tabloya dök (yük pompası ilkesi).',
        'R2’nin yerine 1 H’lik bobin + diyot koyup V_C2’nin V₀·C1/(C1 + C2) değerini aştığını gözle.',
      ],
    },
    uses: [
      'SAR tipi ADC’lerde (Arduino Uno’nunki gibi) örnekle-tut kondansatörü sinyali yük paylaşımıyla tutar ve karşılaştırır.',
      'Kapasitif dokunmatik ekran, parmağın eklediği birkaç pikofaradı sabit bir kondansatörle yük paylaştırarak algılar.',
      'Süperkapasitör bankalarında farklı gerilimli iki modül doğrudan paralel bağlanmaz; önce dirençle ya da dönüştürücüyle eşitlenir.',
      'MOSFET’in geçit yükü sürücünün besleme kondansatöründen paylaşılır; bootstrap kondansatörü bu hesapla seçilir.',
    ],
    extend: [
      'Mühendislik analizinin Geçici hal sekmesinde R2’nin akımını izle; ∫i²R dt’yi üçgen alanlarla kabaca hesaplayıp ΔW ile karşılaştır.',
      'C1 ve C2’nin ±%10 toleransını Monte Carlo ile inceleyip V_son dağılımını bul; hangi kondansatörün daha etkili olduğunu türevle açıkla.',
      'Kapasitansın geometriye bağlı olduğunu kullanan bir seviye ölçer düşün: su seviyesi yükselince C nasıl değişir, bunu bu devreyle gerilime nasıl çevirirsin?',
    ],
  },

  'l24-ampere': {
    lab: {
      aim: 'R–L devresinde akımın yükselişini R = 220 Ω ile ölçerek zaman sabitinden endüktansı bulmak, endüktansı iki katına çıkarınca zaman sabiti ile depolanan manyetik enerjinin nasıl değiştiğini sınamak.',
      theory: [
        'Uzun solenoidde H = N·I/l ve L = μ₀μ_r·N²·A/l’dir; endüktans sarım sayısının karesiyle artar.',
        'Bobin akımın ani değişmesine izin vermez: i(t) = I_son·(1 − e^(−t/τ)), τ = L/R_toplam.',
        'R_toplam = R + 50 Ω (jeneratör) + 10 Ω (sargı). R = 220 Ω için 280 Ω’dur.',
        'Kararlı hâlde bobin yalnız sargı direnci kadar gerilim düşürür: v_R = 5·220/280.',
        'Depolanan enerji W = ½·L·I²’dir. Kare dalga düşünce bu enerji dirençlerde ısıya dönüşür.',
        'Simülasyonda bir zaman adımı 0,5 ms’dir. τ = 7 ms ölçülürken bu, %4 kadar geç okumaya yol açar; τ büyüdükçe sapma azalır.',
      ],
      design: [
        DES,
        ['R', '220 Ω', 'τ, 100 ms’lik yarım periyodun onda birinin altında kalır: akım her kenarda yerine oturur'],
        ['L', '2 H, sonra 4 H', 'τ’nun L ile doğru orantılı olduğunu iki noktada sınamak için'],
        ['Kare dalga', '0–5 V, 5 Hz', 'Jeneratörün hazır ayarı; akım eksi yöne geçmez'],
      ],
      procedure: [
        'R’yi 220 Ω yap. Osiloskopta CH2’nin (v_R) oturduğu son değeri oku.',
        'CH1’in yükselen kenarından CH2’nin son değerin %63’üne ulaştığı ana kadar geçen süreyi ölç (20 ms/bölme).',
        'L’nin Endüktans değerini 4 H yap, sargı direncini 10 Ω’da bırak ve süreyi yeniden ölç.',
        'Ölçtüğün τ’dan L = τ·R_toplam ile endüktansı geri hesapla.',
        'v_R/220 ile kararlı akımı bul, W = ½·L·I² ile 4 H’lik bobindeki enerjiyi hesapla.',
        'Düşen kenarda v_R’nin aynı τ ile sönümlendiğini gör ve akımın yön değiştirmediğini not et.',
      ],
      expected: [
        HEAD,
        ['v_R son değeri', q((5 * 220) / 280, 2, 'V'), '3,93 V'],
        ['τ, L = 2 H', q(2000 / 280, 2, 'ms'), '7,41 ms'],
        ['τ, L = 4 H', q(4000 / 280, 1, 'ms'), '14,5 ms'],
        ['τ’dan bulunan endüktans, L = 4 H', q(4, 2, 'H'), '4,07 H'],
        ['Depolanan enerji, L = 4 H', q(0.5 * 4 * (5 / 280) ** 2 * 1000, 3, 'mJ'), '0,636 mJ'],
      ],
      errors: [
        'τ hesabında yalnız R’yi kullanmak → L yaklaşık %21 küçük bulunur → 50 Ω kaynak ve 10 Ω sargı direncini ekle.',
        '%63’ü 5 V’a göre almak → 3,15 V aranır ve süre fazla okunur → referans, CH2’nin kendi son değeridir.',
        'L alanına 4 yazmak → alan mH olduğundan 4 mH girilir ve yükseliş ani görünür → 4000 mH yaz.',
        'Sargı direncini sıfırlamak → son değer yükselir ve önceki ölçümle karşılaştırma bozulur → 10 Ω’da bırak.',
      ],
      questions: [
        'L iki katına çıkınca son akım neden değişmedi?',
        'Ölçülen 7,41 ms, 7,14 ms’lik hesaptan yaklaşık %4 büyük. Neden 4 H’te sapma daha az?',
        'Sarım sayısı %20 artırılırsa (boy ve kesit aynı, sargı direnci sabit) τ kaç katına çıkar?',
        '4 H’lik bobinde akım 0 → son değere giderken kaynağın verdiği enerji yalnız ½LI² midir?',
        'Akım akarken anahtarla kolu bir anda açsaydın bobinin uçlarında ne olurdu?',
      ],
      answers: [
        'Kararlı hâlde di/dt = 0 olduğundan v_L = L·di/dt = 0’dır. Son akım yalnız dirençlere bağlıdır: 5/280 A.',
        'Sapma 0,5 ms’lik zaman adımından gelir, yaklaşık 0,25 ms’dir ve τ’ya bağlı değildir. 7,1 ms’de bu %4, 14,3 ms’de %2’den az eder.',
        'L ∝ N² → 1,2² = 1,44 kat. R sabitse τ da 1,44 katına çıkar. (Gerçekte tel uzayacağı için R de artar, kat sayı 1,2’ye yaklaşır.)',
        'Hayır. Aynı sürede dirençlerde de ısı üretilir. Bobinde kalan pay ½LI²’dir; kaynağın verdiği toplam enerji bundan büyüktür ve akım kararlı hâlde de ısıya harcanmayı sürdürür.',
        'Akım aniden sıfırlanamayacağı için v = L·di/dt yüzlerce volta çıkar ve kontakta ark oluşturur. Bu yüzden bobine ters paralel serbest geçiş diyodu bağlanır.',
      ],
      extend: [
        'İki 2 H’lik bobini seri ve paralel bağlayıp τ’dan eşdeğer endüktansı bul.',
        'R’yi 100, 220 ve 470 Ω yapıp 1/τ’yu R_toplam’a karşı çiz; doğrunun eğiminden 1/L’yi oku.',
        'Kaynağı sinüse çevirip 5 Hz ve 50 Hz’de v_R genliğinden L’yi bir de reaktanstan bul.',
      ],
    },
    uses: [
      'Röle ve elektromanyetik valf bobinlerinde çekme gecikmesi L/R’den gelir; hızlı açılması gereken enjektörler bu yüzden yüksek gerilimle başlatılır.',
      'Anahtarlamalı kaynaklarda bobin, enerjiyi her çevrimde ½LI² olarak alıp verir; çekirdek bu enerjiye göre seçilir.',
      'MR görüntüleme cihazının ana mıknatısı bir süperiletken solenoiddir; endüktansı çok büyük olduğundan akımı yavaş bir rampayla yüklenir.',
      'Bobin üretiminde endüktans ve doyma akımı, darbe uygulanıp akım eğrisinin eğimine bakılarak ölçülür.',
    ],
    extend: [
      'Mühendislik analizinin Geçici hal sekmesinde aynı devreyi 50 µs adımla çöz; τ’nun 7,14 ms’ye yaklaştığını göster.',
      'Aynı τ’yu veren bir R–C devresi tasarla ve iki devrenin adım cevaplarını üst üste çizip hangi büyüklüklerin birbirine karşılık geldiğini tabloya yaz.',
      '4 H’i sağlayacak bir solenoidin N, A, l değerlerini μ_r = 1000 için seç ve I_son’da B’nin doyma sınırının altında kaldığını denetle.',
    ],
  },

  'l24-faraday': {
    lab: {
      safety: ['Trafo ters yönde kullanılırsa yükseltir: gerçek bir şebeke trafosunun sekonderine alçak AC uygulamak primerde 230 V dolayında tehlikeli gerilim üretir. Bu deneyde yalnız 6–24 V’luk kaynaklar kullanılır.'],
      aim: 'Trafonun DC’de yalnız sargı direnci gibi davrandığını, AC’de ise sekonder geriliminin dönüştürme oranıyla belirlendiğini n = 0,1 ve n = 1 için ölçmek; yük bağlanınca sargı dirençlerinin gerilimi ne kadar düşürdüğünü hesaplamak.',
      theory: [
        'Faraday yasası: e = −N·dΦ/dt. Akı sabitse (DC, kararlı hâl) sekonderde gerilim oluşmaz.',
        'İki sargı aynı akıyı paylaştığından ideal trafoda V_s/V_p = N₂/N₁ = n olur.',
        'DC’de primer yalnız 0,5 Ω’luk sargı direncidir: I_DC = 9 V/(R_s + 0,5 Ω).',
        'Yük altında primer direnci sekondere n² ile taşınır. V_s ≈ n·V·R_yük/(R_yük + R_s2 + n²·(R_p + R_kaynak)); burada R_p = 0,5 Ω, R_s2 = 0,2 Ω, kaynak direnci 0,2 Ω’dur.',
        'Sinüs biçimli akıda V_rms = 4,44·f·N·Φ_max; gerilim ve frekans çekirdekteki akıyı belirler.',
      ],
      design: [
        DES,
        ['R_s', '220 Ω', 'DC akımı 40 mA dolayında tutar: kaynak ve sargı zorlanmaz'],
        ['n', '1 ve 0,1', 'Yalıtım trafosu ve alçaltıcı; ikisi de listede hazır'],
        ['R_yük', '22 Ω, 10 W', 'Sargı dirençlerinin etkisini %4 dolayında görünür kılar'],
      ],
      procedure: [
        'S A’dayken R_s’yi 220 Ω yap. I_DC’yi ve kararlı hâlde V_s multimetresini oku.',
        'S’yi A’dan B’ye al ve trafonun dönüştürme oranını 1 yap. V_s’yi kaydet; osiloskopta iki dalganın aynı genlikte olduğunu gör.',
        'Oranı 0,1 yap ve V_s’yi yeniden oku.',
        'Oranı 1’e getir, R_yük’ü 22 Ω ve anma gücünü 10 W yap. Yükteki gerilimi oku.',
        'Yüksüz ve yüklü gerilimlerden yüzde gerilim düşümünü hesapla ve direnç taşıma formülüyle karşılaştır.',
        'S’yi yeniden A’ya al: geçiş anında osiloskopta kısa bir darbe görünüp kaybolduğunu gözle.',
      ],
      expected: [
        HEAD,
        ['I_DC, R_s = 220 Ω', q(9000 / 220.5, 1, 'mA'), '40,8 mA'],
        ['V_s, DC kararlı hâl', q(0, 2, 'V'), '0,00 V'],
        ['V_s, n = 1, 1 kΩ yük', q((12 * 1000) / 1000.9, 2, 'V'), '12,02 V'],
        ['V_s, n = 0,1, 1 kΩ yük', q((1.2 * 1000) / 1000.207, 2, 'V'), '1,20 V'],
        ['V_s, n = 1, 22 Ω yük', q((12 * 22) / 22.9, 2, 'V'), '11,55 V'],
      ],
      errors: [
        'DC’de sekonderde gerilim beklemek → V_s 0 V okunur, trafo arızalı sanılır → akı değişmiyorsa EMK yoktur; S’yi B’ye al.',
        'R_yük’ü 22 Ω yapıp anma gücünü 2 W’ta bırakmak → parça aşırı güç uyarısı verir (harcanan güç yaklaşık 6 W) → anma gücünü 10 W yap.',
        'Multimetreyi DC kademede bırakmak → AC’de 0 V dolayında okur → V∿ kademesini seç.',
        'n’yi N₁/N₂ sanmak → alçaltma yerine yükseltme beklenir → bu trafoda oran sekonder/primerdir.',
      ],
      questions: [
        'DC’de sekonder gerilimi neden yalnız anahtarlama anında ortaya çıkıyor?',
        'n = 1 ve 22 Ω yükte gerilim düşümü yüzde kaç? Formül ne veriyor?',
        'N₁ = 800 sarımlık primerde 12 V, 50 Hz için tepe akı kaç µWb olur?',
        'n = 0,1 iken 22 Ω’luk yükün primerden görünen direnci kaç ohmdur?',
        'Aynı trafo 230 V, 50 Hz için tasarlanmışsa 230 V, 25 Hz’e bağlamak neden tehlikelidir?',
      ],
      answers: [
        'Akı yalnız akım değişirken değişir. Primer akımı L/R süresinde yerine oturunca dΦ/dt sıfırlanır ve EMK kaybolur.',
        `(12,02 − 11,55)/12,02 ≈ ${pct(((12.02 - 11.55) / 12.02) * 100)}; formül 0,9/22,9 ≈ ${pct((0.9 / 22.9) * 100)}. Toplam 0,9 Ω’luk seri direnç gerilimin farkını açıklar.`,
        `Φ_max = 12/(4,44·50·800) ≈ ${q((12 / (4.44 * 50 * 800)) * 1e6, 1, 'µWb')}. Sarım arttıkça aynı gerilim daha küçük akıyla karşılanır.`,
        'R′ = R_yük/n² = 22/0,01 = 2200 Ω. Alçaltıcı trafo yükü primere büyütülmüş direnç olarak gösterir.',
        'Frekans yarıya inince aynı gerilim için tepe akı iki katına çıkar. Çekirdek doyar, mıknatıslanma akımı hızla büyür ve sargı aşırı ısınır.',
      ],
      extend: [
        'Kaynağın frekansını 60 Hz yapıp V_s’nin değişmediğini, buna karşılık çekirdek akısının %17 azaldığını hesapla göster.',
        'İki trafoyu ardışık bağla (n = 0,1 ve n = 1) ve toplam oranı ölç.',
        'Sekondere köprü doğrultucu ve kondansatör ekleyip DC besleme elde et; yük gerilimini n’ye göre tahmin et.',
      ],
    },
    uses: [
      'Elektrikli diş fırçası ve telefonun kablosuz şarjı, iki bobin arasındaki karşılıklı endüksiyonla enerji aktarır.',
      'Pens ampermetre, iletkenin çevresindeki değişen akıyı ölçer; bu yüzden basit modelleri DC akımı göremez.',
      'Hastanelerde ameliyathane prizleri 1:1 yalıtım trafosundan beslenir; tek hata durumunda toprağa akım yolu oluşmaz.',
      'İndüksiyon ocağı, tencere tabanında girdap akımı oluşturarak ısıyı doğrudan kapta üretir.',
    ],
    extend: [
      'Yük direncini 100, 47, 22 ve 10 Ω yapıp V_s–I_yük doğrusunu çiz; eğimden trafonun çıkış direncini bul ve 0,9 Ω ile karşılaştır.',
      'S’yi A’ya alma anını osiloskopta tek tek yakala: darbenin genişliğini mıknatıslanma endüktansı ve R_s ile tahmin et.',
      'Girişe jeneratörden üçgen dalga ver; sekonder gerilimin biçimini Faraday yasasından önceden çiz ve sonra bak.',
    ],
  },

  'l24-lorentz': {
    lab: {
      aim: 'Röle bobininin çekme–bırakma histerezisini ve elektromıknatısın tutma akımını 9 V beslemede ölçmek, elektromıknatısın hangi gerilimde tutmayı bıraktığını bulmak, Hall anahtarının LOW seviyesini milivolt düzeyinde kaydetmek.',
      theory: [
        'Elektromıknatısın çekme kuvveti akımın karesiyle orantılıdır: F ≈ B²·A/(2μ₀), B ∝ N·I/g.',
        'Röle çekince hava aralığı kapanır, aynı akım daha büyük kuvvet üretir. Bu yüzden bırakma akımı (20 mA) çekme akımından (45 mA) küçüktür.',
        'Bobin akımları DC’de Ohm yasasıyla bulunur: röle bobini 70 Ω, elektromıknatıs 40 Ω’dur.',
        'Simülatörde elektromıknatıs 0,15 A’in üstünde tutar. Eşik gerilimi bu yüzden 40·0,15 = 6 V’tur.',
        'Dijital Hall sensörü, V_H = I·B/(n·q·t) gerilimini yükseltip karşılaştırır; çıkışı açık kollektördür. Mıknatıs yokken çekme direnci çıkışı besleme gerilimine taşır.',
      ],
      design: [
        DES,
        ['V_bobin', '5 V', 'Rölenin anma gerilimi: akım çekme eşiğinin güvenle üstündedir'],
        ['V_güç', '9 V, sonra 6 V', '9 V’ta tutma akımı eşiğin 1,5 katı; 6 V’ta eşiğin hemen altı'],
        ['Hall çekme direnci', '10 kΩ', 'LOW durumunda sensörün taşıyacağı akımı 1 mA altında tutar'],
      ],
      procedure: [
        'V_bobin’i 5 V, V_güç’ü 9 V yap. I_bobin ve I_EM ampermetrelerini oku.',
        'I²·R ile elektromıknatısın gücünü hesapla; anma gücünü aşmadığını denetle.',
        'V_bobin’i 2 V’a indir (röle çekili kalır), sonra 0,02 V’luk adımlarla azalt. I_EM’nin sıfıra düştüğü gerilimi yaz.',
        'V_bobin’i yeniden 5 V yap. V_güç’ü 6 V’a indir ve elektromıknatısın tutup tutmadığını Özellikler panelinden gör.',
        'V_güç’ü 9 V’a geri al. Hall sensöründe mıknatıs uzaktayken V_Hall’i oku.',
        'Mıknatısı yaklaştır ve V_Hall’i milivolt olarak kaydet.',
      ],
      expected: [
        HEAD,
        ['I_bobin, 5 V', q(5000 / 70, 1, 'mA'), '71,4 mA'],
        ['I_EM, V_güç = 9 V', q(9000 / 40, 0, 'mA'), '225 mA'],
        ['Elektromıknatısın gücü, 9 V', q(81 / 40, 2, 'W'), '2,02 W'],
        ['Rölenin bıraktığı V_bobin', q(0.02 * 70, 2, 'V'), '1,40 V'],
        ['V_Hall, mıknatıs yakın', q((9 * 20 * 1000) / 10020, 1, 'mV'), '18,0 mV'],
        ['V_güç = 6 V’ta elektromıknatıs', 'eşikte: tutmaz', 'tutmaz'],
      ],
      errors: [
        'V_bobin’i doğrudan 2 V’a ayarlayıp rölenin çekmesini beklemek → I_EM sıfırda kalır → önce 5 V ile çektir, sonra indir; histerezis çekili durumdan başlar.',
        'Elektromıknatısı röle bobininin kaynağına bağlamak → 5 V’ta akım 125 mA olur, mıknatıs tutmaz → onu V_güç hattından kontak üzerinden besle.',
        'Hall çıkışını çekme dirençsiz ölçmek → mıknatıs yokken çıkış belirsiz kalır, HIGH okunmaz → çıkış ile besleme arasına 10 kΩ koy.',
        'Anma gücünü gözetmeden V_güç’ü 24 V yapmak → 40 Ω’da 14 W harcanır, parça yanma uyarısı verir → 5 W sınırı için en çok yaklaşık 14 V ver.',
      ],
      questions: [
        '9 V’ta elektromıknatısın çekme kuvveti, 12 V’takinin yüzde kaçıdır (aynı hava aralığı)?',
        'Bırakma gerilimi çekme geriliminin çok altında. Bu histerezis pratikte neden yararlıdır?',
        'Hall çıkışının LOW seviyesi neden tam 0 V değil? Değeri nasıl bulunur?',
        'I = 5 mA, B = 50 mT, t = 0,2 mm, n = 10²² m⁻³ olan levhada V_H kaç µV’tur?',
        'Röleyi çekili tutmak için bobin gerilimi 5 V’tan 2 V’a düşürülürse bobin gücü ne kadar azalır?',
      ],
      answers: [
        `F ∝ I² ∝ V² → (9/12)² = ${pct(56.25, 0)}. Gerilimdeki %25 azalma kuvvetin neredeyse yarısını götürür.`,
        'Besleme gerilimi eşik çevresinde dalgalansa bile röle titremez; bir kez çekince kararlı kalır. Ayrıca çektikten sonra gerilimi düşürüp enerji tasarrufu yapmayı sağlar.',
        `Çıkış transistörünün iletim direnci vardır (burada 20 Ω). 10 kΩ ile bölücü kurar: 9·20/10020 ≈ ${q((9 * 20 * 1000) / 10020, 0, 'mV')}.`,
        `V_H = 5·10⁻³·0,05/(10²²·1,602·10⁻¹⁹·2·10⁻⁴) ≈ ${q(((5e-3 * 0.05) / (1e22 * 1.602e-19 * 2e-4)) * 1e6, 0, 'µV')}. Bu yüzden dijital Hall sensörünün içinde yükselteç bulunur.`,
        `P ∝ V²: ${q((25 / 70) * 1000, 0, 'mW')}’tan ${q((4 / 70) * 1000, 0, 'mW')}’a, yani yaklaşık ${pct((1 - 4 / 25) * 100, 0)} azalır.`,
      ],
      extend: [
        'V_bobin yerine Arduino + transistör kullanıp röleyi önce tam gerilimle çektir, sonra PWM ile tutma akımına indir.',
        'Hall çıkışını Arduino’nun kesme girişine bağlayıp mıknatısın kaç kez yaklaştığını say (devir ölçer ilkesi).',
        'Bobine ters paralel diyot ekle; simülatörde bobin endüktansı modellenmediği için ölçümün değişmediğini not et ve gerçek devrede neden şart olduğunu yaz.',
      ],
    },
    uses: [
      'Manyetik kapı kilitleri (geçiş kontrol) 12 V elektromıknatısla kapıyı tutar; elektrik kesilince kapı güvenlik için açılır.',
      'Fırçasız motorlarda rotor konumu Hall anahtarlarıyla okunur ve fazların sırası buna göre seçilir.',
      'Hurdalıklarda vinç mıknatısı tonlarca demiri kaldırır; akım kesilince yük bırakılır, bu yüzden yedek akü bulunur.',
      'Araçlarda tekerlek hızı ve gaz pedalı konumu temassız Hall sensörleriyle ölçülür.',
    ],
    extend: [
      'V_güç’ü 1 V adımlarla değiştirip I_EM ve göreli kuvveti (I²) tabloya dök; tutma eşiğinin güvenlik katsayısını 9 V ve 12 V için hesapla.',
      'Rölenin çekme gerilimini 0,05 V adımlarla yukarı çıkarak ölç ve bırakma gerilimiyle birlikte histerezis döngüsünü çiz.',
      'Hall sensörü ve elektromıknatısı aynı devrede kullanarak “mıknatıs yakınsa tut, uzaksa bırak” mantığını MOSFET ile kur.',
    ],
  },

  'l24-maxwell': {
    lab: {
      aim: 'Kondansatörden geçen yer değiştirme akımını sinüs ve üçgen dalgada ölçmek; akımın gerilimin değişim hızıyla orantılı olduğunu, sinüste faz farkından ve üçgende sabit akım basamağından doğrulamak.',
      theory: [
        'Plakalar arasında taşıyıcı akmaz; ∂D/∂t terimi, tellerdeki iletim akımına eşit bir yer değiştirme akımı verir: i = C·dv/dt.',
        'Sinüste akımın tepe değeri V_m/√(R² + X_C²)’dir; burada R = 150 Ω (50 Ω kaynak + 100 Ω şönt), X_C = 1/(2πfC).',
        'CH1 jeneratörün ucunu gösterdiğinden iki kanal arasındaki faz arctan(X_C/100 Ω)’dur; X_C büyüdükçe 90°’ye yaklaşır.',
        'Üçgen dalgada gerilim sabit hızla değişir: |dv/dt| = 4·V_m·f. Akım bu yüzden kare biçimli olur ve genliği 4·C·V_m·f’dir.',
        'Üçgenin köşelerinde CH2’de görülen kısa sivri uçlar simülasyonun zaman adımından gelir; basamağın düz kısmı okunur.',
      ],
      design: [
        DES,
        ['C, sinüs deneyi', '220 nF', 'Akım 3 mA dolayında: CH2’de rahat okunur, faz 90°’ye yakın kalır'],
        ['C, üçgen deneyi', '100 nF', '500 Hz’de basamak tam 1 mA olsun: hesap elle denetlenebilir'],
        ['R_şönt', '100 Ω', 'v_R = 0,1 V/mA; X_C yanında küçük olduğundan akımı az etkiler'],
      ],
      procedure: [
        'C’yi 0,22 µF, jeneratörü sinüs 500 Hz yap; zaman/bölme 1 ms. CH2 tepe değerini 100 Ω’a bölüp akımı bul.',
        'İki kanalın sıfır geçişlerinden fazı ölç; hangisinin önde olduğunu yaz.',
        'C’yi 0,1 µF’a geri al, dalga biçimini Üçgen yap. CH2’nin kare biçimli olduğunu gör ve düz kısmın değerini oku.',
        'Frekansı 250 Hz’e indir; basamak yüksekliğinin yarıya düştüğünü kaydet.',
        'Jeneratörü Kare yap ve CH2’de yalnız kenarlarda darbe kaldığını gözle: dv/dt düz kısımlarda sıfırdır.',
        'Üç dalga biçiminde v ile i’yi alt alta çiz; i’nin v’nin eğimi olduğunu göster.',
      ],
      expected: [
        HEAD,
        ['Akımın tepe değeri, sinüs 500 Hz, 220 nF', q(M5.i, 2, 'mA'), '3,46 mA'],
        ['Faz (CH2, CH1’den önde), 500 Hz, 220 nF', dg(deg(Math.atan(M5.X / 100))), '86,0°'],
        ['Akım basamağı, üçgen 500 Hz, 100 nF', q(4 * 0.1e-6 * 5 * 500 * 1000, 2, 'mA'), '1,00 mA'],
        ['Akım basamağı, üçgen 250 Hz, 100 nF', q(4 * 0.1e-6 * 5 * 250 * 1000, 2, 'mA'), '0,50 mA'],
      ],
      errors: [
        'CH2’yi volt olarak akım sanmak → sonuç 100 kat yanlış çıkar → v_R’yi 100 Ω’a böl.',
        'Üçgende CH2’nin Vmaks değerini okumak → köşedeki sivri uç yüzünden yaklaşık %24 fazlalık çıkar → düz kısmın ortasını oku.',
        'C’yi değiştirip zaman tabanını 0,5 ms/bölmede bırakmak → 500 Hz’de 2,5 periyot görünür, faz okunabilir ama kaba kalır → faz için bir periyodu ekrana yay.',
        'Şöntü 10 kΩ yapmak → devre akımı artık R belirler, faz 90°’den uzaklaşır → R ≪ X_C kalsın.',
      ],
      questions: [
        'Kondansatörün içinden yük geçmediği hâlde ampermetre neden akım gösterir?',
        '500 Hz sinüste (220 nF) dirençler ihmal edilseydi akım kaç mA bulunurdu? Hata yüzde kaç?',
        'Üçgenin genliği 5 V’tan 2,5 V’a, frekansı 500 Hz’ten 1 kHz’e alınırsa basamak ne olur?',
        'Bu devrede 5 kHz’lik sinyalin dalga boyu kaç km’dir? Kablo boyunun etkisi neden görünmez?',
        'Akım basamağından C nasıl ölçülür?',
      ],
      answers: [
        'Bir plakaya gelen her yük, karşı plakadan aynı miktarda yük iter. Telde iletim akımı, arada değişen elektrik alanı (yer değiştirme akımı) vardır; ikisinin değeri her an eşittir.',
        `ωC·V_m = 2π·500·0,22·10⁻⁶·5 ≈ ${q((5 / M5.X) * 1000, 2, 'mA')}; dirençli hesap ${q(M5.i, 2, 'mA')}. X_C = ${n(M5.X, 0)} Ω yanında 150 Ω dik toplandığı için fark yalnız %${n((5000 / M5.X / M5.i - 1) * 100, 1)}’tir.`,
        'Değişmez: 4·C·V_m·f çarpımında V_m yarıya inerken f iki katına çıkar. Akım yalnız eğime bağlıdır.',
        'λ = 3·10⁸/5000 = 60 km. Metrelik devre dalga boyunun yanında çok küçük olduğundan gerilim her noktada aynı anda değişir; toplu parametreli model geçerlidir.',
        'C = I/(4·V_m·f): 1,00 mA/(4·5·500) = 100 nF. Birçok LCR ve multimetre kapasite kademesi benzer biçimde bilinen bir eğim ya da sabit akım kullanır.',
      ],
      extend: [
        'C’nin yerine 100 mH bobin koyup üçgen akım–kare gerilim ilişkisini v = L·di/dt için kurmaya çalış; hangi kaynak direncinin gerektiğini hesapla.',
        '100 nF’lık iki kondansatörü seri bağla; basamağın yarıya indiğini ölç.',
        'Bir türev alıcı op-amp devresi kurup üçgenden kare elde et ve bu föydeki RC sonucuyla karşılaştır.',
      ],
    },
    uses: [
      'Kapasitif yakınlık sensörleri ve dokunmatik tuşlar, parmağın değiştirdiği yer değiştirme akımını ölçer.',
      'Yalıtılmış sayısal haberleşme entegreleri sinyali ince bir yalıtkanın üzerinden kapasitif akımla karşıya geçirir.',
      'Yüksek gerilim hatlarının altında floresan lambanın hafifçe ışıması, havadaki yer değiştirme akımının sonucudur.',
      'Anten ve RF kablo tasarımında dalga boyu ve karakteristik empedans hesabı doğrudan Maxwell denklemlerinden gelir.',
    ],
    extend: [
      'Mühendislik analizinin Geçici hal sekmesinde üçgen dalgayı 1 µs adımla çöz; köşelerdeki sivri uçların kaybolup yerini 15 µs’lik üstel geçişe bıraktığını göster.',
      '100 Hz–5 kHz arasında akım genliğini ölçüp log–log çiz; eğimin hangi frekanstan sonra 1’den sapmaya başlayacağını hesapla.',
      'Bir metrelik koaksiyel kablonun toplam kapasitesini kondansatör olarak devreye ekle; hangi frekanstan sonra bu toplu modelin yetersiz kalacağını λ/10 kuralıyla belirle.',
    ],
  },
};

// ================================================================== 25: elektrik makineleri
const TR = (R) => { // 12 V, 50 Hz; n = 0,5; R_p 0,5 + şönt 1 + kaynak 0,2; R_s 0,2
  const v2 = (6 * R) / (R + 0.2 + 0.25 * 1.7), i2 = v2 / R;
  const i1 = Math.hypot(i2 / 2, 12 / (2 * PI * 50 * 2));
  return { v2, i2, i1, eta: (100 * v2 * i2) / (v2 * i2 + i1 * i1 * 0.5 + i2 * i2 * 0.2) };
};
const DC = (V, Ra, R) => ({ I: V / (Ra + R), E: (V * R) / (Ra + R) });
const H4 = { von: (12 * 10) / (10 + 2 * 1.6) };
H4.v = (hiz) => (hiz / 255) * H4.von;
const k3 = (v) => (v < 1e4 ? String(Math.round(v)) : String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '.')); // 11.666
const P5 = { d: 5.1, pitch: 4.3 };
const P3 = { d: 3, pitch: 3 };
/** Motor momenti K_t·(I − I₀) = pervane momenti k_Q·n² (n dev/s, üç kanat); pil 16 V, 28 mΩ yol direnci */
const bldc = (kv, rm, i0, p, D) => {
  const kq = ((0.045 * (p.pitch / p.d / 0.5) ** 1.3 * 1.5 ** 0.75) / (2 * PI)) * 1.225 * (p.d * 0.0254) ** 5;
  const kt = 60 / (2 * PI * kv);
  let vb = 16, o;
  for (let k = 0; k < 40; k++) {
    const v = 0.985 * D * vb, a = kq / 3600, b = kt / (rm * kv), c = kt * (v / rm - i0);
    const rpm = (-b + Math.sqrt(b * b + 4 * a * c)) / (2 * a);
    const I = (v - rpm / kv) / rm;
    o = { rpm, I, Ib: D * I, v, vb, kq, kt };
    vb = 16 - 0.028 * D * I;
  }
  return o;
};
const D35 = (1349 - 1020) / 980; // %35 pot → 1349 µs
const D70 = (1699 - 1020) / 980;
const B35 = bldc(2450, 0.052, 1.3, P5, D35);
const B70 = bldc(2450, 0.052, 1.3, P5, D70);
const B3 = bldc(2450, 0.052, 1.3, P3, D35);
const BL = bldc(1750, 0.07, 0.9, P5, D35);

const L25 = {
  'l25-trafo': {
    lab: {
      safety: ['Bu deneyin kaynağı 12 V’tur. Gerçek şebeke trafosunda primer 230 V taşır: ölçüm uçlarını enerji varken takma, şöntü sekonder tarafta ya da yalıtımlı ölçüm düzeniyle kullan.'],
      aim: 'Trafonun boşta akımının frekansla değişimini ölçmek; 22 Ω ve 3,3 Ω yüklerde sekonder gerilimi, primer akımını ve verimi bularak küçük yükten ağır yüke geçince bakır kaybının nasıl baskın hâle geldiğini göstermek.',
      theory: [
        'Boşta primer yalnız mıknatıslanma akımını çeker: I₀ ≈ V₁/(2πf·L_m). Frekans artınca I₀ ters orantılı azalır.',
        'I₀ gerilimden yaklaşık 90° geridedir. Yük akımının primere yansıyan bileşeni n·I₂ ise gerilimle aynı fazdadır: I₁ = √((n·I₂)² + I₀²).',
        'Primer devresindeki dirençler sekondere n² ile taşınır: R_eş = R_s + n²·(R_p + R_şönt + R_kaynak) = 0,2 + 0,25·1,7 = 0,625 Ω.',
        'Yük altında V₂ = n·V₁·R_yük/(R_yük + R_eş) olur; yük direnci küçüldükçe düşüm büyür.',
        'Verim η = P₂/(P₂ + I₁²·R_p + I₂²·R_s)’dir. Burada yalnız trafonun kendi sargı kayıpları sayılır, şöntteki kayıp ölçme düzenine aittir.',
      ],
      design: [
        DES,
        ['Şönt', '1 Ω', 'Primer akımı mV = mA olarak doğrudan okunur'],
        ['R_yük', '22 Ω ve 3,3 Ω', 'Biri hafif, biri ağır yük: verimdeki fark açıkça görülür'],
        ['Frekans', '60 Hz', 'I₀’ın frekansa bağlılığını sınayan ikinci nokta'],
      ],
      procedure: [
        'Yük şalteri açıkken kaynağın frekansını 60 Hz yap; okumalar oturana kadar 8–10 s bekle, I₁ multimetresini mA olarak yaz.',
        'Aynı durumda V₂’yi oku: bu, boşta sekonder gerilimidir.',
        'Frekansı 50 Hz’e al, R_yük’ü 22 Ω yap, Yük şalterini kapat. V₂ ve I₁’i oku.',
        'P₂ = V₂²/R_yük ve iki sargı kaybını hesapla; verimi bul.',
        'R_yük’ü 3,3 Ω yap, 5 s bekle ve aynı ölçümleri yinele.',
        'İki yük için toplam kaybın I² ile arttığını kontrol et: akım oranının karesini kayıp oranıyla karşılaştır.',
      ],
      expected: [
        HEAD,
        ['Boşta I₀, 60 Hz', q(12000 / (2 * PI * 60 * 2), 1, 'mA'), '15,9 mA'],
        ['Boşta V₂', q(6, 2, 'V'), '6,00 V'],
        ['V₂, R_yük = 22 Ω', q(TR(22).v2, 2, 'V'), '5,85 V'],
        ['I₁, R_yük = 22 Ω', q(TR(22).i1 * 1000, 0, 'mA'), '136 mA'],
        ['Verim, R_yük = 22 Ω', pct(TR(22).eta), '%98,5'],
        ['V₂, R_yük = 3,3 Ω', q(TR(3.3).v2, 2, 'V'), '5,06 V'],
        ['Verim, R_yük = 3,3 Ω', pct(TR(3.3).eta), '%91,0'],
      ],
      errors: [
        'Bağlantıdan hemen sonra I₀’ı okumak → ilk saniyede değer gerçeğin 1,5 katına varır ve sürekli azalır (ani mıknatıslanma akımı) → 8–10 s bekle; geçici bileşen söner.',
        'I₁’i n·I₂ ile I₀’ı doğrudan toplayarak hesaplamak → sonuç ölçümden %10 dolayında büyük çıkar → iki bileşen 90° farklıdır, karesel topla.',
        'Şalteri açık unutup verim hesaplamak → P₂ = 0 çıkar → sekonder akımının var olduğunu V₂/R_yük ile denetle.',
        'R_yük’ü 3,3 Ω yapıp anma gücünü 5 W’a indirmek → parça aşırı güç uyarısı verir (yaklaşık 7,7 W) → 10 W’ta bırak.',
      ],
      questions: [
        '22 Ω yükte n·I₂ ve I₀ değerlerinden I₁’i karesel toplamla bul.',
        'Regülasyon = (V₂,boş − V₂,yük)/V₂,yük. İki yük için hesapla.',
        '60 Hz’de boşta akım neden 50 Hz’dekinden küçük? Çekirdek kaybı bundan nasıl etkilenir?',
        'En yüksek verim hangi koşulda elde edilir? Bu modelde demir kaybı olmadığı için eğri nasıl görünür?',
        'Yük altında primerin gördüğü direnç 22 Ω için kaç ohmdur?',
      ],
      answers: [
        `n·I₂ = 0,5 · 5,85/22 = ${q(1000 * 0.5 * (5.85 / 22), 0, 'mA')}. 50 Hz’de boşta ölçtüğün I₀ bunun yanında küçüktür ve dik toplanır: √((n·I₂)² + I₀²) ≈ ${q(TR(22).i1 * 1000, 0, 'mA')}; ölçülen 136 mA ile %2 içinde uyumludur.`,
        `22 Ω: (6,00 − 5,85)/5,85 ≈ ${pct((0.152 / 5.848) * 100)}; 3,3 Ω: (6,00 − 5,06)/5,06 ≈ ${pct((0.944 / 5.056) * 100, 0)}. Düşüm yük akımıyla orantılı büyür.`,
        'X_m = 2πf·L_m frekansla artar, aynı gerilimde akım azalır; tepe akı da V/f ile küçülür. Gerçek çekirdekte histerezis kaybı akıyla azalır, girdap kaybı ise V sabitken yaklaşık aynı kalır.',
        'Gerçek trafoda bakır kaybı demir kaybına eşit olunca. Bu modelde demir kaybı olmadığından verim yük azaldıkça %100’e yaklaşır, ancak çok küçük yükte I₀’ın yaptığı bakır kaybı yüzünden yeniden düşer.',
        `(R_yük + R_s)/n² + R_p = 22,2/0,25 + 0,5 ≈ ${q(22.2 / 0.25 + 0.5, 0, 'Ω')} (mıknatıslanma kolu ihmal). 12 V/89 Ω ≈ 134 mA ile primer akımına yakındır.`,
      ],
      extend: [
        'R_yük’ü 47, 22, 10 ve 4,7 Ω yapıp verim–yük akımı eğrisini çiz.',
        'Kısa devre deneyi yap: kaynağı 6 V’a indirip sekondere 0,1 Ω bağla ve I₁ ile V₁’den toplam eşdeğer direnci bul.',
        'Osiloskopta boşta akım (şönt) ile primer geriliminin faz farkının 90°’ye yakın olduğunu, yükte sıfıra yaklaştığını göster.',
      ],
    },
    uses: [
      'Dağıtım trafolarının boşta ve kısa devre deneyleri fabrikada yapılır; ölçülen kayıplar trafonun etiketine ve enerji verimliliği sınıfına yazılır.',
      'Elektrik şirketi trafoyu, günün büyük bölümündeki yükte en verimli olacak biçimde seçer.',
      'Kaynak makineleri ve endüksiyon fırınlarında büyük akım, düşük gerilimli sekonderden alınır.',
      '60 Hz için yapılmış cihazların 50 Hz’de fazla ısınması, mıknatıslanma akımının artmasıyla açıklanır.',
    ],
    extend: [
      'Eşdeğer devreyi L_m, R_p, R_s ile çizip 5 Ω yük için V₂’yi hem tam hem yaklaşık (R_eş) yoldan hesapla ve farkı yüzde olarak ver.',
      'Mühendislik analizinin AC sekmesinde V₂/V₁ oranını 1 Hz–1 kHz arasında tara; alçak frekansta oranın neden düştüğünü L_m ile açıkla.',
      'Boşta akımın ilk saniyelerini osiloskopla kaydet; ani mıknatıslanma akımının sönme süresini L_m/(R_p + R_şönt) ile karşılaştır.',
    ],
  },

  'l25-zitemk': {
    lab: {
      aim: 'DC motorun eşdeğer devresini 3 V beslemede çalıştırıp kalkış akımını, mekanik zaman sabitini ve kararlı hâl akımını ölçmek; sürtünmeyi artırınca akımın yükselip zıt EMK’nın düştüğünü göstermek.',
      theory: [
        'Endüvi denklemi V = E + I_a·R_a, zıt EMK E = K·ω’dır. K = 0,02 V·s/rad için hız ω = E/K’dir.',
        'Motor dururken E = 0 olduğundan akımı yalnız R_a sınırlar: I_kalkış = V/R_a.',
        'Mekanik taraf devreye eşdeğer elemanla girer: atalet C = J/K², sürtünme R_B = K²/B. Kondansatör gerilimi E’dir, dolayısıyla hızı temsil eder.',
        'Kararlı hâlde C akım çekmez: I_a = V/(R_a + R_B). Bu akım yalnız sürtünmeyi yener.',
        'Hızlanma üsteldir; mekanik zaman sabiti τ_m = C·(R_a ‖ R_B)’dir.',
      ],
      design: [
        DES,
        ['V', '3 V', 'Kalkış akımı kaynağı ve R_a’yı zorlamayacak kadar küçük; süperkapasitörün 5,5 V sınırının altında'],
        ['R_B', '47,5 Ω, sonra 22 Ω', 'Sürtünme katsayısı B yaklaşık 2,2 katına çıkar'],
        ['C', '0,47 F', `J = C·K² ≈ ${n(0.47 * 4e-4 * 1e4, 2)}·10⁻⁴ kg·m²’lik ataletin karşılığı`],
      ],
      procedure: [
        'Şalter açıkken V’yi 3 V yap; Baypas kapalı kalsın.',
        'Şalteri kapat ve ampermetrenin gösterdiği ilk (en büyük) akımı yaz.',
        'E’nin son değerinin %63’üne ulaşma süresini ölç. Kaçırırsan simülasyonu sıfırlayıp yinele.',
        '8–10 s sonra kararlı hâl akımını ve E’yi oku; ω = E/K ile hızı dev/dk’ya çevir.',
        'R_B’yi 22 Ω yap (daha çok sürtünme), yeniden oturmasını bekle, I_a ve E’yi oku.',
        'Her iki durumda V = E + I_a·R_a eşitliğini sayılarla denetle.',
        'Kararlı hâlde güç dağılımını çıkar: V·I_a kaynak gücü, I_a²·R_a ısı, E·I_a mekanik güç.',
      ],
      expected: [
        HEAD,
        ['Kalkış akımı', q(3 / 2.5, 2, 'A'), '1,17 A'],
        ['Mekanik zaman sabiti', q(0.47 * par(2.5, 47.5), 2, 's'), '1,14 s'],
        ['Kararlı I_a, R_B = 47,5 Ω', q(1000 * DC(3, 2.5, 47.5).I, 1, 'mA'), '60,1 mA'],
        ['Zıt EMK, R_B = 47,5 Ω', q(DC(3, 2.5, 47.5).E, 2, 'V'), '2,85 V'],
        ['Kararlı I_a, R_B = 22 Ω', q(1000 * DC(3, 2.5, 22).I, 0, 'mA'), '122 mA'],
        ['Zıt EMK, R_B = 22 Ω', q(DC(3, 2.5, 22).E, 2, 'V'), '2,69 V'],
      ],
      errors: [
        'Kalkış akımını birkaç saniye sonra okumak → 1,2 A yerine birkaç yüz mA görülür → kondansatör boşken, şalter kapandığı anda oku ya da osiloskopla kaydet.',
        'Baypas’ı açık bırakmak → R_yol devrede kalır, kalkış akımı dörtte bire iner ve hızlanma uzar → Baypas’ın kapalı olduğunu denetle.',
        'Kararlı hâl beklemeden E okumak → hız düşük çıkar → 5τ_m ≈ 6 s bekle.',
        'Şalteri açınca E’nin hemen sıfırlanmasını beklemek → E yavaşça düşer → motor boşta dönmeyi sürdürür; bu, C’nin R_B üzerinden boşalmasıdır.',
      ],
      questions: [
        'R_B = 47,5 Ω’luk durumda motor kaç dev/dk döner?',
        'Kaynaktan çekilen gücün yüzde kaçı mekanik güce dönüşür (R_B = 47,5 Ω)?',
        'Ölçülen kalkış akımı neden tam 1,2 A değil?',
        'Rotor kilitli kalsaydı R_a’da kaç watt harcanırdı? Kararlı çalışmadakiyle karşılaştır.',
        'Şalter açıldıktan sonra hızın yarıya inmesi kaç saniye sürer (R_B = 47,5 Ω)?',
      ],
      answers: [
        `ω = 2,85/0,02 = ${q(2.85 / 0.02, 1, 'rad/s')} → n = 60ω/(2π) ≈ ${k3((142.5 * 60) / (2 * PI))} dev/dk.`,
        `E·I/(V·I) = E/V = 2,85/3 = ${pct(95, 0)}. Hafif yükte verim, zıt EMK’nın kaynağa oranıdır; burada mekanik güç sürtünmeye gider.`,
        'İki neden var: kaynak, şalter ve ampermetrenin toplam direnci R_a’ya yaklaşık 30 mΩ ekler; ayrıca okuma ilk ekran karesinden sonra yapılır, 17 ms içinde rotor hareket etmiş ve E 40 mV’u aşmıştır.',
        `V²/R_a = 9/2,5 = ${q(3.6, 1, 'W')}; kararlı hâlde I²·R_a = 0,06²·2,5 ≈ ${q(0.06 ** 2 * 2.5 * 1000, 0, 'mW')}. Kilitli rotor motoru bu yüzden kısa sürede yakar.`,
        `Kaynak ayrılınca C yalnız R_B’den boşalır: t = 0,693·0,47·47,5 ≈ ${q(0.693 * 0.47 * 47.5, 1, 's')}. Yavaşlama, hızlanmadan çok daha uzundur.`,
      ],
      extend: [
        'R_yol’u 5 Ω yapıp Baypas açıkken kalkış akımını hesapla ve ölç; hangi hızda baypaslamanın güvenli olduğunu belirle.',
        'Motor dönerken V’yi 3 V’tan 1,5 V’a indir: akımın yön değiştirdiğini (jeneratör çalışma) gözle.',
        'Şalterin yerine MOSFET ve Arduino koyup gerilimi PWM ile yavaşça artırarak yumuşak kalkış yap.',
      ],
    },
    uses: [
      'Vinç ve asansör motorlarında kalkış akımı yol verme direnci, yumuşak yol verici ya da sürücüyle sınırlanır.',
      'Akülü matkabın sıkışınca ısınması, hız düşünce zıt EMK’nın kaybolup akımın büyümesidir; elektroniği bu yüzden akımı keser.',
      'Elektrikli araçlarda frenleme, zıt EMK’nın aküden büyük tutulup enerjinin geri verilmesiyle yapılır.',
      'Motor sürücü sigortası, kararlı akıma göre değil kalkış akımının süresi dikkate alınarak seçilir.',
    ],
    extend: [
      'V = 1, 2, 3 ve 5 V için kararlı I_a ve E’yi ölç; V–I_a eğrisinin eğiminden R_a + R_B’yi bul.',
      'Kalkış sırasında R_a’da harcanan toplam ısıyı geçici hal çözümünden hesapla ve ½·C·E² ile karşılaştır.',
      'Gerçek bir küçük motorda K’yi nasıl ölçerdin? Motoru boşta çalıştırıp hız ve akımı ölçmeye dayanan bir deney planı yaz.',
    ],
  },

  'l25-hizmoment': {
    lab: {
      aim: '9 V beslemede iki farklı yükte akım ve hızı ölçerek motorun hız–moment doğrusunu çıkarmak, endüvi devresine eklenen direncin eğimi nasıl artırdığını göstermek ve en büyük mekanik gücün hangi yükte alındığını bulmak.',
      theory: [
        'Hız–moment bağıntısı doğrusaldır: ω = V/K − (R_a/K²)·T. Boşta hız V/K’ye, durma momenti K·V/R_a’ya eşittir.',
        'Moment akımla orantılıdır: T = K·I_a. K = 0,05 V·s/rad aynı zamanda 0,05 N·m/A demektir.',
        'Yük R_yük ile temsil edilir: I_a = V/(R_a + R_yük) ve E = V·R_yük/(R_a + R_yük).',
        'R_a’ya eklenen direnç boşta hızı değiştirmez, yalnız doğruyu dikleştirir; yük altında hız düşer, ısı artar.',
        'Mekanik güç E·I_a, R_yük = R_a iken en büyüktür (V²/(4R_a)). Bu noktada verim yalnız %50’dir.',
      ],
      design: [
        DES,
        ['V', '9 V, güç deneyinde 6 V', '6 V’ta 2 Ω’luk endüvide en çok 8 W harcanır: 10 W’lık parça sınırında kalınır'],
        ['R_yük', '15 Ω ve 6,8 Ω', 'Doğrunun iki noktası; 6,8 Ω’da akım yaklaşık 1 A'],
        ['R_a', '2 Ω, sonra 4 Ω', 'Endüviye 2 Ω seri direnç eklenmiş gibi davranır'],
      ],
      procedure: [
        'V’yi 9 V, R_yük’ü 15 Ω yap. I_a ve E’yi oku; ω = E/0,05 ve T = 0,05·I_a ile noktayı bul.',
        'R_yük’ü 6,8 Ω yap ve ikinci noktayı ölç.',
        'İki noktayı ω–T eksenlerine koy; doğruyu uzatıp boşta hızı ve durma momentini oku.',
        'R_a’yı 4 Ω yap ve 6,8 Ω yükte E’yi yeniden ölç: hızın ne kadar düştüğünü yaz.',
        'R_a’yı 2 Ω’a, V’yi 6 V’a getir. R_yük’ü sırayla 4, 2 ve 1 Ω yap; her birinde E·I_a’yı hesapla.',
        'Gücün en büyük olduğu yükte verimi E/V’den bul ve bu noktada sürekli çalışmanın neden istenmediğini yaz.',
      ],
      expected: [
        HEAD,
        ['I_a, 9 V, R_yük = 15 Ω', q(1000 * DC(9, 2, 15).I, 0, 'mA'), '529 mA'],
        ['E, 9 V, R_yük = 15 Ω', q(DC(9, 2, 15).E, 2, 'V'), '7,93 V'],
        ['I_a, 9 V, R_yük = 6,8 Ω', q(DC(9, 2, 6.8).I, 2, 'A'), '1,02 A'],
        ['E, 9 V, R_yük = 6,8 Ω', q(DC(9, 2, 6.8).E, 2, 'V'), '6,94 V'],
        ['E, 9 V, 6,8 Ω, R_a = 4 Ω', q(DC(9, 4, 6.8).E, 2, 'V'), '5,66 V'],
        ['Mekanik güç, 6 V, R_yük = 2 Ω', q(36 / 8, 2, 'W'), '4,45 W'],
        ['Mekanik güç, 6 V, R_yük = 4 Ω', q(4, 2, 'W'), '3,97 W'],
      ],
      errors: [
        'Hızı V/K ile hesaplayıp yük altındaki değer sanmak → hız ölçümden yüksek çıkar → yükte ω = E/K kullan; V/K yalnız boştadır.',
        'R_yük’ü küçültünce yükün azaldığını sanmak → akım beklenenin tersine artar → R_yük = K²/b’dir; küçük direnç büyük mekanik yük demektir.',
        '1 Ω yükte uzun süre çalıştırmak → R_a’da 8 W, toplamda 12 W harcanır, endüvi ısınır → ölçümü alıp yükü kaldır.',
        'E’yi C dolmadan okumak → hız düşük çıkar → R_yük değişince 1–2 s bekle.',
      ],
      questions: [
        'Ölçtüğün iki noktadan geçen doğruyla 9 V’taki boşta hızı bul.',
        '9 V’ta durma momenti kaç mN·m’dir?',
        'R_a = 4 Ω’da 6,8 Ω yükte hız yüzde kaç düştü? Boşta hız değişti mi?',
        '6 V’ta 4 Ω ve 1 Ω yüklerde mekanik güç aynı (4 W). Hangisini seçersin?',
        'Yük altında hızı 9 V’tayken 120 rad/s’ye düşürmek için gerilimi mi yoksa R_a’yı mı değiştirirsin? 6,8 Ω yük için gereken gerilimi bul.',
      ],
      answers: [
        `Noktalar: (26,4 mN·m; 158,6 rad/s) ve (51,0 mN·m; 138,7 rad/s). Eğim ≈ −0,81 (rad/s)/(mN·m) → boşta hız ≈ 158,6 + 0,81·26,4 ≈ ${q(180, 0, 'rad/s')} = 9/0,05.`,
        `T_d = K·V/R_a = 0,05·9/2 = ${q(225, 0, 'mN·m')}. Bu anda akım 4,5 A’dir; motor bu noktada yalnız çok kısa tutulabilir.`,
        `(6,94 − 5,66)/6,94 ≈ ${pct(((6.94 - 5.66) / 6.94) * 100, 0)}. Boşta hız V/K olduğundan değişmez; yalnız eğim iki katına çıkar.`,
        '4 Ω’u: akım 1 A, verim %67. 1 Ω’da aynı güç 2 A ile alınır, verim %33’tür ve endüvide 8 W ısı oluşur.',
        `Gerilimi. E = 120·0,05 = 6 V, I = 6/6,8 = 0,882 A → V = 6 + 0,882·2 ≈ ${q(6 + (6 / 6.8) * 2, 2, 'V')}. Direnç eklemek aynı hızı verirdi ama fazla gerilim ısıya giderdi.`,
      ],
      extend: [
        'V = 6, 9 ve 12 V için birer yük noktası ölçüp üç paralel hız–moment doğrusunu aynı grafikte çiz.',
        'Verimi (E/V) R_yük’e karşı çiz; en büyük güç ve yüksek verim noktalarını işaretle.',
        'R_a’nın 25 °C’den 100 °C’ye ısınınca yaklaşık %29 arttığını varsayıp 6,8 Ω yükte hızın ne kadar düşeceğini hesapla ve R_a’yı değiştirerek ölç.',
      ],
    },
    uses: [
      'Motor üreticisinin veri sayfasındaki boşta hız, durma momenti ve en büyük güç noktası, bu doğrunun üç özel noktasıdır.',
      'Elektrikli testere ve matkapta vites kutusu, motoru en büyük güç ya da verim noktasına yakın tutar.',
      'Robot tekerleği için motor seçerken gereken moment ve hız, hız–moment doğrusunun altında kalmalıdır.',
      'Eski tramvaylarda hız, endüviye seri dirençlerle ayarlanırdı; yerini kayıpsız kıyıcılar aldı.',
    ],
    extend: [
      'Vantilatör yükü (T ∝ ω²) için çalışma noktasını grafikle bul: üç ω değerinde gereken momenti hesapla ve hız–moment doğrusuyla kesiştir.',
      'Mühendislik analizinin En kötü durum sekmesinde R_a ve R_yük toleransının hıza etkisini çıkar; hangi parçanın baskın olduğunu yorumla.',
      'Sabit hız isteyen bir uygulama için E’yi ölçüp V’yi ayarlayan geri beslemeli bir devrenin blok şemasını çiz ve gereken kazancı tahmin et.',
    ],
  },

  'l25-pwm': {
    lab: {
      aim: '10 Ω’luk motoru L298N üzerinden iki farklı PWM değeriyle sürüp ortalama gerilim, ortalama akım ve gücü ölçmek; köprünün iç direncinin ağır yükte çıkış gerilimini nasıl düşürdüğünü göstermek.',
      theory: [
        'Kıyıcı çıkışının ortalaması doluluk oranıyla orantılıdır: V_ort = D·V_on, D = hiz/255.',
        'Köprüde her an iki anahtar seri iletimdedir: V_on = V_dc·R_a/(R_a + 2·R_on), R_on = 1,6 Ω.',
        'Motor direnci küçüldükçe köprüde kalan pay büyür: 10 Ω’luk motorda besleme geriliminin yaklaşık dörtte biri köprüde düşer.',
        'Dirençsel yükte ortalama güç D·V_on²/R_a’dır; V_ort²/R_a değildir, çünkü güç gerilimin karesinin ortalamasına bağlıdır.',
        'Gerçek motorda endüktans akımı düzleştirir ve serbest geçiş diyotları kesimde akıma yol verir. Bu derste motor bir dirençle temsil edilir.',
      ],
      design: [
        DES,
        ['Motor direnci', '10 Ω', 'Akım 1 A’in altında kalır: L298N’nin kanal başına 2 A sınırına uzak'],
        ['hiz', '64 ve 230', 'Düşük ve yüksek doluluk; ikisi de anahtarlama aralığının içinde'],
        ['V_dc', '12 V', 'Motor anma gerilimi; köprü düşümü bu değerden çıkar'],
      ],
      procedure: [
        'M motorunun direncini 10 Ω yap. Kod penceresinde hiz değerini 64 yaz ve yükle.',
        'V_ort multimetresini ve I_ort ampermetresini oku; D = 64/255 ile hesabı karşılaştır.',
        'Kodda hiz değerini 230 yap ve yeniden yükle. V_ort ve I_ort’u kaydet.',
        'Motoru seç; Özellikler panelindeki güç değerini oku ve D·V_on²/R_a ile karşılaştır.',
        'Aynı güç için V_ort·I_ort çarpımını da hesapla ve neden küçük çıktığını yaz.',
        'Köprüde kaybolan gücü D·I_on²·2R_on ile bul ve L298N’de soğutucu gerekip gerekmediğini tartış.',
      ],
      expected: [
        HEAD,
        ['V_ort, hiz = 64', q(H4.v(64), 2, 'V'), '2,28 V'],
        ['I_ort, hiz = 64', q(H4.v(64) * 100, 0, 'mA'), '228 mA'],
        ['V_ort, hiz = 230', q(H4.v(230), 2, 'V'), '8,18 V'],
        ['I_ort, hiz = 230', q(H4.v(230) * 100, 0, 'mA'), '818 mA'],
        ['Motorda ortalama güç, hiz = 230', q(((230 / 255) * H4.von ** 2) / 10, 2, 'W'), '7,43 W'],
      ],
      errors: [
        'V_ort’u D·12 V ile hesaplamak → hesap ölçümden %32 büyük çıkar → köprünün 2·R_on direncini kat; önce V_on’u bul.',
        'Kodda hiz’i 255’ten büyük yazmak → değer kırpılır ya da taşar, hız beklenmedik olur → 0–255 aralığında kal.',
        'V_ort multimetresini V∿ kademesine almak → darbenin etkin değeri okunur (√D·V_on), ortalamadan büyük çıkar → ortalama için DC kademe kullan.',
        'IN1 ve IN2’yi aynı seviyede bırakmak → motor frenlenir, V_ort 0 olur → yön için biri HIGH, öteki LOW olmalı.',
      ],
      questions: [
        'hiz = 230’da V_ort·I_ort kaç watt? Gerçek güçten neden küçük?',
        'hiz = 230’da köprüde kaç watt harcanır, köprünün verimi yüzde kaç?',
        '10 Ω’luk motorda V_ort = 6 V için hiz kaç yazılmalı?',
        'Aynı motoru R_DS(on) = 20 mΩ’luk MOSFET köprüyle sürseydin hiz = 230’da V_ort ne olurdu?',
        'PWM frekansı 5 numaralı pindeki yaklaşık 980 Hz yerine 20 kHz olsaydı gerçek motorda ne değişirdi?',
      ],
      answers: [
        `8,18 · 0,818 ≈ ${q(8.18 * 0.818, 2, 'W')}; gerçek güç 7,43 W’tır. Ortalamaların çarpımı, karenin ortalamasından D katı küçüktür: 7,43·0,902 ≈ 6,7.`,
        `I_on = 9,09/10 = 0,909 A → P_k = 0,902·0,909²·3,2 ≈ ${q((230 / 255) * 0.909 ** 2 * 3.2, 2, 'W')}. Verim 7,43/(7,43 + 2,38) ≈ ${pct((7.43 / 9.81) * 100, 0)}: L298N ağır yükte soğutucu ister.`,
        `D = 6/9,09 = 0,66 → hiz ≈ ${n((6 / H4.von) * 255, 0)}.`,
        `V_on = 12·10/10,04 = 11,95 V → V_ort ≈ ${q((230 / 255) * 11.952, 2, 'V')}. Köprü kaybı da yaklaşık 50 mW’a iner.`,
        'Akım dalgalanması yaklaşık 20 kat azalır, motor daha sessiz ve düzgün döner (20 kHz duyulmaz). Buna karşılık anahtarlama kayıpları artar; L298N bu hız için yavaştır.',
      ],
      extend: [
        'Seri monitöre hiz’i yazdırıp potansiyometreyle ayarlanan bir hız kontrolü yap.',
        'Osiloskobu motor uçlarına bağla; hiz = 64 ve 230 için darbe genişliklerini ölçüp D’yi doğrula.',
        'hiz’i her 50 ms’de 5 artıran bir rampa kodu yaz ve I_ort’un yumuşak yükseldiğini gözle.',
      ],
    },
    uses: [
      'Robot süpürge ve çizgi izleyen robotlarda iki tekerlek motorunun hızı ve yönü çift H-köprüyle ayarlanır.',
      'Araçlarda elektrikli cam ve koltuk motorları, akımı da izleyen tümleşik H-köprülerle sürülür; sıkışma akımdan anlaşılır.',
      '3B yazıcı ve küçük CNC’lerde step motor sürücülerinin her fazı bir H-köprüdür.',
      'Şarjlı aletlerde tetiğe basma miktarı PWM doluluğunu belirler; motor hızı kayıpsız ayarlanır.',
    ],
    extend: [
      'Motor direncini 5, 10, 20 ve 40 Ω yapıp V_on’u ölç; köprünün eşdeğer iç direncini V–I doğrusunun eğiminden bul.',
      'Kodu, üç hız kademesi ve yön değişimi arasında 200 ms bekleme bırakacak biçimde yaz; beklemenin gerçek motorda neyi önlediğini açıkla.',
      'Aynı yükü tek MOSFET’li (yön değiştiremeyen) bir kıyıcıyla sürüp köprü kaybıyla karşılaştır.',
    ],
  },

  'l25-bldc': {
    lab: {
      safety: [
        'Gerçek motoru masada denerken pervaneyi sök; 5 inçlik pervane %35 gazda bile saniyede yaklaşık 200 tur döner.',
        '4S LiPo pil kısa devrede yüzlerce amper verir: kutupları çıplak bırakma, zarar görmüş pili kullanma, bağlantıyı en son yap.',
      ],
      aim: 'ESC–BLDC düzeninde devir, motor akımı ve pil akımını %35 ve %70 gazda ölçmek; pervane ve KV değiştirildiğinde çalışma noktasının nasıl kaydığını motor–pervane moment dengesinden hesaplamak.',
      theory: [
        'Motor DC eşdeğeriyle modellenir: V_m = n/KV + I·R_m ve K_t = 60/(2π·KV).',
        'ESC kıyıcı gibi davranır: V_m ≈ 0,985·D·V_pil, I_pil ≈ D·I. Kısmi gazda pil akımı motor akımından küçüktür.',
        `ESC, 1020 µs altını sıfır sayar: D = (darbe − 1020 µs)/980 µs. %35 gaz D ≈ ${n(D35, 3)}, %70 gaz D ≈ ${n(D70, 3)} verir.`,
        `Çalışma noktası moment dengesidir: K_t·(I − I₀) = k_Q·n². 5×4,3×3 pervane için k_Q ≈ ${n(B35.kq * 1e7, 1)}·10⁻⁷ N·m·s² (n dev/s), 3×3×3 için yalnız ${n(B3.kq * 1e7, 2)}·10⁻⁷ N·m·s²’dir.`,
        'Pil gerilimi yük akımıyla düşer: V_pil = 16 V − I_pil·28 mΩ (pil iç direnci ve bağlantı).',
        'Moment n² ile, güç n³ ile arttığından gaz iki katına çıkınca akım iki kattan çok büyür.',
      ],
      design: [
        DES,
        ['Motor', '2207, 2450KV ve 1750KV', 'Aynı gövde, farklı sargı: KV’nin devir ve akıma etkisi ayrılabilir'],
        ['Pervane', '5×4,3×3 ve 3×3×3', 'Moment katsayıları arasında 11 kat fark var'],
        ['Gaz', '%35 ve %70', 'ESC’nin 30 A sınırına %70’te yaklaşılır; daha yukarısı bu ölçümde gereksizdir'],
      ],
      procedure: [
        'Gaz %0’dayken 3 s bekle; ESC’nin silahlandığını kartındaki durumdan gör.',
        'Gazı %35 yap, devir oturunca motor kartından dev/dk ve akımı, ESC kartından pil akımını oku.',
        'Gazı %70 yap ve aynı üç değeri kaydet. Akımın kaç katına çıktığını yaz.',
        'Gazı %35’e indir, motoru seçip Pervane’yi 3×3×3 (T3030) yap; devir ve akımı oku.',
        'Pervaneyi yeniden 5×4,3×3 yap, Motor’u 2207 1750KV seç ve ölçümü yinele.',
        'Her durumda E = n/KV ve I·R_m toplamını V_m ile karşılaştır.',
      ],
      expected: [
        HEAD,
        ['Devir, %35 gaz', `${k3(B35.rpm)} dev/dk`, '11.666 dev/dk'],
        ['Motor akımı, %35 gaz', q(B35.I, 2, 'A'), '9,60 A'],
        ['Pil akımı, %35 gaz', q(B35.Ib, 2, 'A'), '3,23 A'],
        ['Devir, %70 gaz', `${k3(B70.rpm)} dev/dk`, '21.879 dev/dk'],
        ['Motor akımı, %70 gaz', q(B70.I, 1, 'A'), '30,5 A'],
        ['Motor akımı, %35 gaz, 3×3×3 pervane', q(B3.I, 2, 'A'), '2,16 A'],
        ['Devir, %35 gaz, 1750KV', `${k3(BL.rpm)} dev/dk`, '8720 dev/dk'],
        ['Motor akımı, %35 gaz, 1750KV', q(BL.I, 2, 'A'), '4,21 A'],
      ],
      errors: [
        'Simülasyonu gaz %35’teyken başlatmak → kod ilk saniyelerde 1000 µs gönderip ESC’yi silahlandırır, ardından motor beklenmedik biçimde hızlanır → her başlatmadan önce potu %0’a indir.',
        'Pil akımını motor akımıyla aynı sanmak → verim %100’ün üstünde ya da saçma çıkar → güçleri V_pil·I_pil ve V_m·I olarak ayrı hesapla.',
        'Devri KV·V_pil ile bulmak → %35 gazda hesap ölçümün üç katı çıkar → V_m = 0,985·D·V_pil’i ve I·R_m düşümünü kullan.',
        '%70 gazda çıkan ESC uyarısını pil akımına bakıp yanlış sanmak → pil 21 A verir ama MOSFET’lerden motor akımı (≈ 30,5 A) geçer ve 30 A’lik sınırı aşar → ölçümü kısa tut; sürekli çalışma için daha büyük akımlı ESC seç.',
      ],
      questions: [
        '%35 gazda motora giren gücü V_m·I ve pilden çekilen gücü V_pil·I_pil ile hesapla; ikisi uyuşuyor mu?',
        '%70 gazda sargıda kaç watt ısı oluşur?',
        'Gaz iki katına çıkınca akım 3,2 katına çıktı. Neden tam 4 kat değil?',
        '3×3×3 pervanede devir neden yalnız %9 arttı, akım ise dörtte bire indi?',
        '1750KV motor aynı gazda daha az akım çekti. Bu, daha verimli olduğu anlamına gelir mi?',
      ],
      answers: [
        `V_m·I ≈ ${n(B35.v, 2)}·9,60 = ${q(B35.v * 9.6, 1, 'W')}; V_pil·I_pil ≈ ${n(B35.vb, 2)}·3,23 = ${q(B35.vb * 3.23, 1, 'W')}. Aradaki yaklaşık %1,5 ESC’nin anahtar düşümüdür.`,
        `I²·R_m = 30,5²·0,052 ≈ ${q(30.5 ** 2 * 0.052, 0, 'W')}. Motorun hava akımıyla soğuması bu yüzden önemlidir.`,
        'Akımın I₀ payı sabittir, yük arttıkça I·R_m düşümü ve pil gerilimindeki azalma devri sınırlar: devir 2 değil 1,88 katına çıkar, 1,88² ≈ 3,5 katı da yalnız momenti veren akıma uygulanır.',
        'Boştaki devir sınırı KV·V_m’dir ve motor zaten ona yakındır; yük azalınca devir yalnız I·R_m kadar yükselebilir. Akımı ise pervane momenti belirler ve bu 11 kat küçülmüştür.',
        'Hayır. Devir de düştüğü için itki azalır (itki n² ile orantılıdır). Aynı itkide karşılaştırmak gerekir: 1750KV’ye daha yüksek gerilim (6S) verilir, akım azalır, kablo ve ESC kaybı düşer.',
      ],
      extend: [
        '%35 gazda 6×3×3 ve 7×3,5×2 pervaneleri dene; akımı ve itkiyi tabloya dökerek gram/watt değerlerini karşılaştır.',
        'Gazı %10’luk adımlarla artırıp n–I eğrisini çıkar ve parabole ne kadar uyduğunu göster.',
        'Kodda gazın saniyede en çok %50 değişmesini sağlayan bir yumuşatma ekle; ani gazda pil akımındaki sıçramanın azaldığını gözle.',
      ],
    },
    uses: [
      'Drone üreticileri motor–pervane–ESC uyumunu itki sehpasında bu tabloyla seçer: devir, akım ve itki her gaz için kaydedilir.',
      'Elektrikli bisiklet göbek motorları düşük KV’li, çok kutuplu BLDC motorlardır; az devirde büyük moment verir.',
      'Buzdolabı ve klima kompresörlerinde BLDC motor, aç–kapa yerine hız ayarıyla çalışarak enerji tasarrufu sağlar.',
      'Bilgisayar fanları küçük BLDC motorlardır; anakart hızlarını PWM ile ayarlar ve devir çıkışından okur.',
    ],
    extend: [
      'En yüksek verim akımı I* = √(V_m·I₀/R_m)’yi %35 gaz için hesapla ve 5 inçlik pervanenin bu noktanın ne kadar uzağında çalıştırdığını yorumla.',
      '1300 mAh’lik pil dört motorla %35 gazda kaç dakika dayanır? Ölçtüğün pil akımından hesapla ve drone atölyesindeki tahminle karşılaştır.',
      'Dört kutuplu 50 Hz asenkron motorla 14 kutuplu BLDC’yi karşılaştır: aynı mekanik hız için gereken elektriksel frekansları bul.',
    ],
  },
};

// ================================================================== 26: güç elektroniği
const VM12 = 12 * Math.SQRT2;
const VM24 = 24 * Math.SQRT2;
/** Dirençli yükte, iletim yolunda iki diyot (toplam 1,4 V) olan bir alternansın ortalaması ve karesinin ortalaması */
const HALF = (() => {
  let a = 0, r2 = 0;
  for (let k = 0; k < 2000; k++) {
    const v = Math.max(0, VM12 * Math.sin((PI * (k + 0.5)) / 2000) - 1.4);
    a += v / 2000;
    r2 += (v * v) / 2000;
  }
  return { a, r2 };
})();
/** Köprü + kondansatör, 50 Hz: C·dv/dt = i_D − i_yük sayısal çözümü; diyot 0,5 A'de 0,75 V, n = 1,9 */
const rect = (vrms, C, rs, load) => {
  const N = 400, a = 2 * 1.9 * 0.02585, dt = 0.01 / N;
  let v = vrms * Math.SQRT2 - 1.4, y = -5, max = 0, min = 1e9, avg = 0, pk = 0;
  for (let k = 0; k < N * 24; k++) {
    const e = vrms * Math.SQRT2 * Math.abs(Math.sin((PI * (k + 1)) / N)) - v - 1.5;
    let id = 0;
    if (e > -1.5) {
      for (let j = 0; j < 12; j++) {
        const g = rs * 0.5 * Math.exp(y);
        y -= Math.max(-2, Math.min(2, (g + a * y - e) / (g + a)));
      }
      id = 0.5 * Math.exp(y);
    }
    v += ((id - load(v)) / C) * dt;
    if (k >= N * 20) {
      max = Math.max(max, v);
      min = Math.min(min, v);
      avg += v / (4 * N);
      pk = Math.max(pk, id);
    }
  }
  return { max, min, pp: max - min, avg, pk };
};
const F1 = rect(12, 470e-6, 1.2, (v) => v / 220);
const F2 = rect(12, 1000e-6, 1.2, (v) => v / 100);
const scr = (a) => { // ideal tristör, α derece
  const r = (a * PI) / 180;
  return { avg: (VM24 * (1 + Math.cos(r))) / (2 * PI), rms: (VM24 / 2) * Math.sqrt(1 - r / PI + Math.sin(2 * r) / (2 * PI)) };
};
const VC = 1.25 * (1 + 1500 / 240);
const IG = VC / 50 + 1.25 / 240; // yük + ayar bölücüsü akımı
const G24 = rect(24, 1000e-6, 0.2, () => IG);
const G12 = rect(12, 1000e-6, 0.2, () => IG);
const inv = (k, L) => ((36 / PI / k) * 24) / Math.hypot(24.5, 2 * PI * 50 * k * L); // v_R'nin k. harmoniği, V_DC = 9 V

const L26 = {
  'l26-dogrultucu': {
    lab: {
      safety: ['Kaynak burada düşük gerilimlidir. Gerçekte bu gerilim yalıtımlı bir trafonun sekonderinden alınır; köprüyü doğrudan 230 V şebekeye bağlama.'],
      aim: '12 V’luk kaynakta yarım ve tam dalga doğrultucunun ortalama, etkin ve tepe gerilimlerini ölçmek; diyot gerilim düşümünün düşük gerilimde neden göz ardı edilemeyeceğini ve 60 Hz’de dalgalanma frekansının ne olduğunu göstermek.',
      theory: [
        'İdeal ortalama yarım dalgada V_m/π, tam dalgada bunun iki katıdır. RMS değerler V_m/2 ve V_m/√2’dir.',
        'Köprüde her an iki diyot seri iletimdedir; çıkış anlık olarak v − 2V_D’dir. Burada 2V_D ≈ 1,4 V alınır.',
        'Diyotlar v > 2V_D olunca iletime geçer: θ₀ = arcsin(2V_D/V_m). Ortalama (alternans başına) V_ort = (1/π)·[V_m·cos θ₀ − 2V_D·(π/2 − θ₀)] ile bulunur, tam dalgada iki katıdır.',
        'Diyot kaybı sabit bir gerilim olduğundan 12 V’ta yüzde etkisi 24 V’takinin yaklaşık iki katıdır.',
        'Dalgalanma frekansı yarım dalgada f, tam dalgada 2f’dir. Süzgeç boyutu bu frekansla küçülür.',
      ],
      design: [
        DES,
        ['Kaynak', '12 V RMS', 'Diyot düşümünün etkisini büyütür: V_m = 17 V’un yanında 1,4 V'],
        ['Frekans', '50 Hz, sonra 60 Hz', 'Ortalama gerilimin frekanstan bağımsız, dalgalanma frekansının bağımlı olduğunu görmek için'],
        ['R_yük', '220 Ω', 'Diyot akımı 70 mA dolayında: 1 A’lik diyotlar için küçük'],
      ],
      procedure: [
        'Kaynağı 12 V yap, Tam dalga anahtarı açık kalsın. 6–8 s bekleyip V_ort ve V_rms multimetrelerini oku.',
        'Osiloskopta CH1’in en büyük değerini oku; kaynağın tepe değerinden farkını iki diyoda paylaştır.',
        'Tam dalga anahtarını kapat ve kaynağın frekansını 60 Hz yap.',
        'Göstergeler oturunca V_ort ve V_rms’yi kaydet.',
        'CH1’in frekansını osiloskop panelinden oku ve kaynağınkiyle karşılaştır.',
        'Yarım ve tam dalga için akımın geçtiği diyotları şemada işaretle; her alternansta tam iki diyodun iletimde olduğunu göster.',
        'Ölçümleri ideal formüllerle karşılaştır, diyotların payını yüzde olarak yaz.',
      ],
      expected: [
        HEAD,
        ['V_ort, yarım dalga, 50 Hz', q(HALF.a / 2, 2, 'V'), '4,77 V'],
        ['V_rms, yarım dalga', q(Math.sqrt(HALF.r2 / 2), 2, 'V'), '7,63 V'],
        ['CH1 en büyük değer', q(VM12 - 1.4, 1, 'V'), '15,6 V'],
        ['V_ort, tam dalga, 60 Hz', q(HALF.a, 2, 'V'), '9,50 V'],
        ['V_rms, tam dalga', q(Math.sqrt(HALF.r2), 2, 'V'), '10,77 V'],
        ['Dalgalanma frekansı, 60 Hz kaynak', q(120, 0, 'Hz'), '120 Hz'],
      ],
      errors: [
        'Göstergeyi hemen okumak → V_ort düşük çıkar, çünkü R_f–C_f ortalama alıcısının zaman sabiti 1 s’dir → en az 5 s bekle.',
        'V_rms’yi DC kademede okumak → ortalama değer görülür, iki gösterge aynı çıkar → true-RMS okuyan kademeyi (V∿) kullan.',
        'Köprüde bir diyodu ters bağlamak → bir alternansta kaynak iki diyotla kısa devre olur, akım çok büyür → dört diyodun okunu + çıkışa doğru denetle.',
        'Osiloskop GND’sini kaynağın bir ucuna bağlamak → gerçek osiloskopta topraklama yüzünden köprünün bir diyodu kısa devre olur → GND yalnız yükün eksi ucunda olsun; kaynağı ayrı ölç.',
      ],
      questions: [
        'Diyotlar ideal olsaydı 12 V’ta yarım dalga V_ort kaç volt olurdu? Diyotlar yüzde kaçını aldı?',
        'Yarım dalga ölçümlerinden biçim faktörünü (V_rms/V_ort) hesapla; ideal π/2 ile karşılaştır.',
        'Diyotlardan birinde ortalama güç kaç mW’tır (tam dalga, V_D ≈ 0,7 V)?',
        'Silisyum yerine Schottky diyot (V_D ≈ 0,35 V) kullanılsaydı tam dalga ortalaması kaç volt artardı?',
        'Yarım dalga doğrultucuyu şebeke trafosuna bağlamak trafoyu neden zorlar?',
      ],
      answers: [
        `V_m/π = 16,97/π ≈ ${q(VM12 / PI, 2, 'V')}. Ölçüm 4,77 V olduğundan kayıp ≈ ${pct((1 - 4.77 / (VM12 / PI)) * 100, 0)}.`,
        `7,63/4,77 ≈ ${n(7.63 / 4.77, 2)}; ideal ${n(PI / 2, 2)}. Diyotlar iletimi kısalttığı için akım biraz daha darbeli olur, faktör az büyür.`,
        `Her diyot akımın yarısını taşır: I_ort/2 = 9,50/220/2 ≈ 21,6 mA → P ≈ 0,7 · 21,6 ≈ ${q((0.7 * 9.5 * 1000) / 440, 0, 'mW')}.`,
        'Alternansın hemen tamamında 2V_D 1,4 V’tan 0,7 V’a iner; ortalama yaklaşık 0,7 · 0,95 ≈ 0,66 V artar. Düşük gerilimli kaynaklarda bu %7’lik kazançtır.',
        'Sekonder akımının DC bileşeni vardır; çekirdeği tek yönde mıknatıslar ve doymaya yaklaştırır. Mıknatıslanma akımı ve ısınma artar, bu yüzden tam dalga yeğlenir.',
      ],
      extend: [
        'D1–D4’ü 1N5819 Schottky ile değiştirip V_ort’taki artışı ölç.',
        'R_yük’ü 47 Ω yap (anma gücünü yükselterek) ve diyot düşümünün akımla ne kadar arttığını CH1’in tepesinden bul.',
        'Orta uçlu trafoyla iki diyotlu tam dalga doğrultucu tasarla; diyotların dayanması gereken ters gerilimi köprüyle karşılaştır.',
      ],
    },
    uses: [
      'Telefon ve bilgisayar adaptörlerinin girişinde ilk kat, şebekeyi doğrultan bir diyot köprüsüdür.',
      'Araç alternatörünün içindeki altı diyot, üç fazlı AC’yi aküyü dolduran DC’ye çevirir.',
      'Kaynak makinesi ve kaplama banyosu doğrultucuları yüzlerce amperi soğutuculu diyot modülleriyle verir.',
      'Alternatif gerilimi ölçen basit multimetreler önce doğrultur, sonra ortalamayı sinüse göre ölçekler.',
    ],
    extend: [
      '6, 12 ve 24 V kaynakla V_ort’un ideal değere oranını ölçüp diyot kaybının gerilime göre nasıl değiştiğini çiz.',
      'Mühendislik analizinin Geçici hal sekmesinde tam dalga çıkışının harmoniklerini bul; 100 Hz’lik bileşenin DC’ye oranını 2/3 değeriyle karşılaştır.',
      'Op-amp’lı hassas doğrultucu kurup 100 mV tepeli bir sinüsü diyot eşiğine takılmadan doğrult.',
    ],
  },

  'l26-filtre': {
    lab: {
      safety: [
        'Elektrolitik kondansatörü ters bağlama: ısınır, gaz çıkarıp patlayabilir. Eksi şeridi GND’ye gelmeli, anma gerilimi V_maks’ın üstünde olmalı.',
        'Kaynak kapandıktan sonra da kondansatör yüklüdür; devreye dokunmadan önce yük üzerinden boşalmasını bekle.',
      ],
      aim: 'Köprü doğrultucunun çıkışında iki farklı yük–kondansatör çiftiyle dalgalanmayı, tepe gerilimi ve köprü akım darbesini ölçmek; basit ΔV bağıntısının üst sınır olduğunu ve zaman adımının okumayı nasıl etkilediğini göstermek.',
      theory: [
        'Kondansatör tepe yakınında dolar, geri kalan sürede yükü tek başına besler: ΔV ≤ I_yük/(f_d·C), f_d = 100 Hz.',
        'Gerçek dalgalanma bundan küçüktür, çünkü boşalma süresi 10 ms değil 10 ms − t_c’dir. Kaynak ve diyot direnci iletim süresi t_c’yi uzatır.',
        'Tablodaki kuram değerleri C·dv/dt = i_D − v/R denkleminin sayısal çözümüdür: seri direnç 1,2 Ω (kaynak + şönt), köprüde iki diyot (0,5 A’de 0,75 V).',
        'Yükün aldığı yük (Q = I·T_d) kısa sürede geri konur; köprü akımının tepesi yük akımının birkaç katıdır.',
        'Canlı simülasyonun zaman adımı 0,5 ms’dir: dalganın vadisi iki nokta arasında kalır ve osiloskoptaki Vpp %8 kadar küçük okunur. Mühendislik analizinde küçük adımla çözülünce bu fark kaybolur.',
      ],
      design: [
        DES,
        ['Çift 1', '220 Ω, 470 µF', 'R·C ≈ 103 ms: boşalma yaklaşık doğrusal kalır'],
        ['Çift 2', '100 Ω, 1000 µF', 'R·C neredeyse aynı: dalgalanma yakın, akım darbesi iki kat'],
        ['C’nin anma gerilimi', '35 V', 'V_maks ≈ 15 V’un iki katından fazla'],
      ],
      procedure: [
        'R_yük’ü 220 Ω yap. 2 s bekle; CH1’in Vmaks ve Vpp değerlerini oku.',
        'CH2’nin Vpp değerinden köprü akımının tepesini bul (1 V = 1 A).',
        'Yük akımını ortalama gerilimden hesapla, I/(f_d·C) üst sınırıyla ölçülen ΔV’yi karşılaştır.',
        'Mühendislik analizi → Geçici hal sekmesinde Çıkış V(C), Süre 400 ms, Kayıt adımı 100 µs yapıp Hesapla’ya bas; grafiğin sonundan ΔV’yi yeniden oku.',
        'R_yük’ü 100 Ω, C’yi 1000 µF yap; üç ölçümü yinele.',
        'İki çiftin R·C çarpımını ve dalgalanmasını yan yana yaz; hangi büyüklüğün ΔV/V’yi belirlediğini söyle.',
      ],
      expected: [
        HEAD,
        ['V_maks, 220 Ω, 470 µF', q(F1.max, 1, 'V'), '15,2 V'],
        ['ΔV (osiloskop), 220 Ω, 470 µF', q(F1.pp, 2, 'V'), '1,02 V'],
        ['ΔV (Geçici hal, 100 µs adım), 220 Ω, 470 µF', q(F1.pp, 2, 'V'), '1,12 V'],
        ['Köprü akımının tepesi, 220 Ω, 470 µF', q(F1.pk, 2, 'A'), '0,49 A'],
        ['V_maks, 100 Ω, 1000 µF', q(F2.max, 1, 'V'), '14,7 V'],
        ['Köprü akımının tepesi, 100 Ω, 1000 µF', q(F2.pk, 2, 'A'), '0,86 A'],
      ],
      errors: [
        'C’yi 470 µF yerine 4,7 µF girmek → çıkış neredeyse filtresiz kalır, vadiler birkaç volta iner → birimi ve basamağı denetle.',
        'Kondansatörü köprüden önce, AC tarafına koymak → çıkış düzleşmez, elektrolitik ters gerilim görür → köprünün + ve − uçları arasına bağla.',
        'ΔV’yi V_maks’tan okunan CH2 ile karıştırmak → amper ve volt birbirine geçer → CH1 gerilim, CH2 1 Ω’luk şöntten akımdır.',
        'Yük akımını V_maks/R ile hesaplamak → üst sınır biraz büyük çıkar → ortalama gerilimi (V_maks − ΔV/2) kullan.',
      ],
      questions: [
        'Birinci çift için basit bağıntı ΔV’yi kaç volt verir? Gerçek değere göre fazlalığı yüzde kaç?',
        'Köprü akımının tepesi yük akımının kaç katı (220 Ω)?',
        'C dört katına çıkarılırsa dalgalanma ve tepe akımı hangi yönde değişir?',
        'Yük kaldırılırsa çıkış kaç volta yerleşir?',
        'Bu çıkıştan 12 V’luk LDO regülatör beslenebilir mi (en az 0,5 V pay ister)? İki çift için vadi gerilimine bak.',
      ],
      answers: [
        `I = 14,7/220 ≈ 67 mA → ΔV ≤ 0,067/(100·470·10⁻⁶) ≈ ${q(0.0669 / 0.047, 2, 'V')}. Ayrıntılı çözüm ${q(F1.pp, 2, 'V')} olduğundan fazlalık yaklaşık ${pct((0.0669 / 0.047 / F1.pp - 1) * 100, 0)}.`,
        `0,49/0,067 ≈ ${n(0.49 / 0.0669, 1)} kat. Diyot ve trafo ısısı bu darbenin RMS değeriyle belirlenir, yük akımıyla değil.`,
        'Dalgalanma yaklaşık dörtte bire iner; iletim süresi kısaldığı için akım darbesi daralıp yükselir. Bu yüzden C gereğinden büyük seçilmez.',
        `Akım kalmayınca diyot düşümü azalır ve C tepe değere yaklaşır: ${q(VM12, 1, 'V')} eksi iki diyodun çok küçük akımdaki düşümü, yaklaşık 16 V.`,
        `Vadi: ${q(F1.min, 1, 'V')} ve ${q(F2.min, 1, 'V')}. İkisi de 12,5 V’un üstündedir, regülatör çalışır. Şebeke %10 düşerse vadiler 1,7 V azalıp 12,4 ve 12,0 V’a iner; pay kalmaz, trafo bir kademe yükseltilmelidir.`,
      ],
      extend: [
        'Kaynağın frekansını 60 Hz yap; ΔV’nin yüzde kaç azalacağını önce kestir, sonra ölç.',
        'Kondansatörden sonra 1 Ω + ikinci 1000 µF koy (π süzgeç) ve dalgalanmanın kaç kat azaldığını bul.',
        'C ile seri 0,2 Ω ekleyerek kondansatörün iç direncini (ESR) taklit et; ΔV’deki artışı I_tepe·ESR ile karşılaştır.',
      ],
    },
    uses: [
      'Ses yükselteçlerinde büyük elektrolitikler dalgalanmayı azaltarak hoparlördeki 100 Hz uğultusunu giderir.',
      'Eskiyen adaptörlerde kondansatörün kapasitesi düşer; dalgalanma büyür ve cihaz kendi kendine yeniden başlar.',
      'Binlerce bilgisayarın darbeli akımı şebeke gerilimini bozar; bu yüzden büyük kaynaklarda güç katsayısı düzeltme katı bulunur.',
      'Endüstriyel sürücülerin DC barası açılışta büyük akım çeker; ön dolum direnci bu darbeyi sınırlar.',
    ],
    extend: [
      '100, 220, 470, 1000 ve 2200 µF için ΔV’yi Geçici hal sekmesinden okuyup log–log çiz; eğimin −1’den nerede saptığını bul.',
      'Köprü akımının RMS değerini ölç ve trafonun VA gücünü yük gücüyle karşılaştır; güç katsayısını hesapla.',
      'Dalgalanmayı 50 mV’a indiren iki çözümü karşılaştır: dev bir kondansatör mü, yoksa küçük kondansatör + LM317 mi? Maliyet ve kaybı tartış.',
    ],
  },

  'l26-scr': {
    lab: {
      safety: ['Bu devrenin gerçek uygulamaları (karartıcı, motor hız ayarı) 230 V’ta çalışır ve tetikleme devresi şebekeyle aynı potansiyeldedir. Kapı devresi optokuplör ya da darbe trafosuyla yalıtılmadan böyle bir devreye dokunma.'],
      aim: 'Tristörlü yarım dalga doğrultucuda tetikleme açısını 30°, 60° ve 120°’ye ayarlayıp ortalama ve etkin yük gerilimini ölçmek; ortalamanın açıyla nasıl azaldığını ve RMS’in ortalamadan neden yavaş düştüğünü göstermek.',
      theory: [
        'SCR, kapı darbesi gelene kadar pozitif gerilimi tutar; tetiklenince akım sıfıra inene dek iletimde kalır.',
        'Dirençli yükte V_ort = V_m·(1 + cos α)/(2π), V_rms = (V_m/2)·√(1 − α/π + sin 2α/(2π)) olur. V_m = 24·√2’dir.',
        'Rampa üreteci eşiği α ≈ 20°·(5,5 − V_kayma) anında aşar: kayma 4 V → 30°, 2,5 V → 60°, −0,5 V → 120°.',
        'Formüller ideal anahtar içindir. İletimdeki SCR’de yaklaşık 0,9 V kalır ve tetikleme anı 0,5 ms’lik (9°) zaman ızgarasına oturur; ölçümler bu yüzden %2–4 küçük çıkar.',
        'Ortalama DC yükleri (akü doldurma, DC motor), RMS ise ısıtıcı ve lambaları ilgilendirir.',
      ],
      design: [
        DES,
        ['V_kayma', '4 V, 2,5 V, −0,5 V', 'α = 30°, 60°, 120°: denetim aralığının iki ucuna yakın ve ortasına yakın noktalar'],
        ['R_yük', '220 Ω, 5 W', '24 V’ta en çok 1,3 W harcanır; tutma akımının da üstünde akım geçer'],
        ['R_G', '2 kΩ', 'Kapı akımını birkaç mA’de sınırlar'],
      ],
      procedure: [
        'Rampa üretecinin DC kaymasını 4 V yap. 7–8 s bekle, V_ort ve V_rms’yi oku.',
        'Osiloskopta CH2’nin sıfırdan yükseldiği anı kaynağın sıfır geçişine göre ölç; α = 360°·Δt/20 ms ile açıyı doğrula.',
        'Kaymayı 2,5 V yap ve üç ölçümü yinele.',
        'Kaymayı −0,5 V yap ve yeniden ölç.',
        'V_ort/V_ort(0°) ve V_rms/V_rms(0°) oranlarını α’ya karşı aynı grafikte çiz.',
        'Kaynağın negatif alternansında CH2’nin sıfır kaldığını ve SCR uçlarında ters gerilim biriktiğini not et.',
      ],
      expected: [
        HEAD,
        ['V_ort, α = 30°', q(scr(30).avg, 2, 'V'), '9,81 V'],
        ['V_rms, α = 30°', q(scr(30).rms, 1, 'V'), '16,2 V'],
        ['V_ort, α = 60°', q(scr(60).avg, 2, 'V'), '7,82 V'],
        ['V_rms, α = 60°', q(scr(60).rms, 1, 'V'), '14,7 V'],
        ['V_ort, α = 120°', q(scr(120).avg, 2, 'V'), '2,66 V'],
        ['V_rms, α = 120°', q(scr(120).rms, 2, 'V'), '7,31 V'],
      ],
      errors: [
        'Rampa frekansını 50 Hz yapmak → rampa pozitif alternansla hizalanmaz, α beklenen değerde çıkmaz → 100 Hz’de bırak, yalnız DC kaymayı değiştir.',
        'Kayma değişince göstergeyi hemen okumak → V_ort eski değere yakın kalır → ortalama alıcının 1 s’lik zaman sabiti için 5–8 s bekle.',
        'R_G’yi çok büyütmek (100 kΩ) → kapı akımı tetiklemeye yetmez, yük gerilimi 0 kalır → birkaç mA verecek değere dön.',
        'α’yı CH2’nin tepe noktasından ölçmek → 90°’den küçük bütün açılarda yanlış sonuç çıkar → ölçümü dik yükselen kenardan al.',
      ],
      questions: [
        'α 30°’den 120°’ye çıkınca V_ort ve V_rms kaçta kaça düştü? Neden aynı oranda değil?',
        '220 Ω yükte α = 60° iken harcanan güç kaç watt’tır? V_ort²/R neden yanlış sonuç verir?',
        'SCR’nin kapı sinyalini iletim sırasında kesersen yük akımı kesilir mi?',
        'V_ort = 5 V için α kaç derece, V_kayma kaç volt olmalı?',
        'Yük endüktif olsaydı (DC motor) SCR neden 180°’de sönmezdi, ne eklenir?',
      ],
      answers: [
        `V_ort ${n(2.661 / 9.814, 2)} katına, V_rms ${n(7.314 / 16.22, 2)} katına indi. RMS’te gerilimin karesi alındığı için tepeye yakın dar parça bile önemli katkı verir; ortalama ise alanla orantılı düşer.`,
        `V_rms²/R = 14,7²/220 ≈ ${q(14.71 ** 2 / 220, 2, 'W')}. V_ort²/R = ${q(7.824 ** 2 / 220, 2, 'W')} verirdi: güç anlık gerilimin karesinin ortalamasıdır, ortalamanın karesi değildir.`,
        'Hayır. SCR kilitlenir; akım tutma akımının altına inene kadar iletimde kalır. AC’de bu, kaynak sıfırdan geçince kendiliğinden olur.',
        `cos α = 2π·5/33,94 − 1 = ${n((2 * PI * 5) / VM24 - 1, 3)} → α ≈ ${dg(deg(Math.acos((2 * PI * 5) / VM24 - 1)), 0)}, V_kayma = 5,5 − α/20 ≈ ${q(5.5 - deg(Math.acos((2 * PI * 5) / VM24 - 1)) / 20, 2, 'V')}.`,
        'Endüktans akımı sürdürür, kaynak eksiye geçse de SCR iletimde kalır ve yük gerilimi eksiye iner. Yüke ters paralel serbest geçiş diyodu konur; akım oradan döner, SCR söner.',
      ],
      extend: [
        'R_yük’e paralel 47 µF koy ve SCR’nin iletim süresinin nasıl kısaldığını CH2’den izle (kondansatörün anma gerilimi 50 V olsun).',
        'V_kayma’yı 0,5 V adımlarla değiştirip V_ort–α eğrisinin tamamını çıkar; en dik bölgeyi bul.',
        'Rampa yerine Arduino ile sıfır geçişinden sonra gecikmeli darbe üret ve aynı α değerlerini elde et.',
      ],
    },
    uses: [
      'Ampul karartıcı ve elektrikli süpürge hız düğmesi, iki yönlü tristör (triyak) ile faz açısını değiştirir.',
      'Endüstriyel fırın ve plastik enjeksiyon makinelerinde rezistans gücü tristör modülleriyle ayarlanır.',
      'Yüksek gerilimli DC iletim (HVDC) istasyonlarında yüzlerce seri tristör, faz kontrolüyle megavatları çevirir.',
      'Büyük DC motorların (haddehane, asansör) hızı uzun yıllar tristörlü köprülerle denetlenmiştir.',
    ],
    extend: [
      'Dört SCR’li tam kontrollü köprü tasarla; α > 90°’de ortalamanın neden eksiye geçebileceğini endüktif yük için açıkla.',
      'Mühendislik analizinde yük geriliminin harmoniklerini α = 30° ve 120° için karşılaştır; hangisi şebekeyi daha çok kirletir?',
      'Aynı yükü PWM’li MOSFET ile sürüp iki yöntemin dalga biçimini, harmoniklerini ve denetim hızını karşılaştır.',
    ],
  },

  'l26-isil': {
    lab: {
      safety: [
        'Soğutucusuz LM317 birkaç watt’ta dakikalar içinde 100 °C’yi aşar: çalışırken metal kılıfa dokunma. Kılıf çıkış ucuna bağlıdır, soğutucuyu yalıtmadan şaseye vidalama.',
        'Elektrolitiğin kutbuna ve anma gerilimine dikkat et: 24 V’luk trafoda çıkış 32 V’u aşar.',
      ],
      aim: 'LM317’yi 9 V çıkışa ayarlayıp 24 V ve 12 V trafoda regülatör kaybını ölçmek; aynı yük için jonksiyon sıcaklığını ve soğutucu gereksinimini ısıl direnç modeliyle hesaplayarak giriş gerilimi seçiminin önemini göstermek.',
      theory: [
        'Çıkış V_ç = 1,25·(1 + R2/R1) ile kurulur; R1 = 240 Ω olduğundan bölücüden yaklaşık 5,2 mA akar.',
        'Regülatörün kaybı P_D = (V_g − V_ç)·I_g’dir; I_g yük akımı ile bölücü akımının toplamıdır.',
        'Isıl devre Ohm yasasına benzer: T_J = T_A + P_D·(θ_JC + θ_CS + θ_SA). TO-220 için θ_JC = 5, θ_CS = 1 °C/W; soğutucusuz θ_JA = 50 °C/W alınır.',
        'Verim yaklaşık V_ç/V_g’dir: doğrusal regülatörde fazla gerilim doğrudan ısıya gider.',
        'V_g dalgalıdır. Vadi gerilimi V_ç + 2,5–3 V’un altına inerse regülasyon bozulur; trafo bu koşula göre seçilir.',
      ],
      design: [
        DES,
        ['R2', '1,5 kΩ', 'V_ç = 1,25·(1 + 1500/240) ≈ 9,06 V'],
        ['R_yük', '50 Ω, 5 W', 'Yük akımı yaklaşık 0,18 A, yükte 1,6 W'],
        ['Trafo', '24 V ve 12 V', 'Aynı çıkış için kaybın dört kat değiştiğini görmek için'],
      ],
      procedure: [
        'R2’yi 1,5 kΩ, R_yük’ü 50 Ω yap. CH2’den V_ç’yi oku ve formülle karşılaştır.',
        'CH1’in Vmaks ve Vpp değerlerinden giriş ortalamasını bul: V_g = V_maks − Vpp/2.',
        'P_D’yi hesapla; LM317’yi seçip Özellikler panelindeki güç değeriyle denetle.',
        'Kaynağı 12 V’a düşür; V_ç’nin değişmediğini, V_g ve P_D’nin ne kadar azaldığını yaz.',
        'CH1’in vadi gerilimini bul (Vmaks − Vpp) ve V_ç ile arasındaki payı (dropout payı) hesapla.',
        'İki durum için soğutucusuz jonksiyon sıcaklığını bul; 125 °C sınırına göre soğutucu gerekip gerekmediğine karar ver.',
      ],
      expected: [
        HEAD,
        ['V_ç, R2 = 1,5 kΩ', q(VC, 2, 'V'), '9,07 V'],
        ['V_g ortalaması, 24 V trafo', q(G24.avg, 1, 'V'), '31,6 V'],
        ['Regülatör kaybı, 24 V trafo', q((G24.avg - VC) * IG, 2, 'W'), '4,20 W'],
        ['V_g ortalaması, 12 V trafo', q(G12.avg, 1, 'V'), '14,7 V'],
        ['Regülatör kaybı, 12 V trafo', q((G12.avg - VC) * IG, 2, 'W'), '1,06 W'],
        ['V_g’nin en küçük değeri, 12 V trafo', q(G12.min, 1, 'V'), '14,0 V'],
      ],
      errors: [
        'R1 ile R2’nin yerini karıştırmak → çıkış 1,45 V dolayında kalır → 240 Ω çıkış ile ADJ arasında, 1,5 kΩ ADJ ile GND arasında olmalı.',
        'P_D’yi V_g·I ile hesaplamak → regülatör kaybına yükün gücü de eklenir → regülatörün üzerindeki gerilim farkını kullan.',
        'V_g olarak V_maks’ı almak → kayıp biraz büyük bulunur → dalgalanmanın yarısını çıkar.',
        'Isıl hesapta °C/W ile °C’yi karıştırmak → anlamsız sıcaklık çıkar → θ gücü çarpar, ortam sıcaklığı en son eklenir.',
      ],
      questions: [
        '24 V trafoda soğutucusuz T_J kaç °C olurdu (T_A = 25 °C)? Regülatör bunu yaşar mı?',
        '24 V trafoda kalıp T_J ≤ 125 °C için soğutucunun θ_SA’sı en çok kaç olmalı?',
        '12 V trafoda soğutucusuz T_J kaç °C? Ortam 50 °C olursa ne değişir?',
        '12 V trafoda V_g’nin vadisi ile V_ç arasındaki pay kaç volt? 9 V trafo kullanılabilir miydi?',
        'Aynı işi %88 verimli bir anahtarlamalı dönüştürücü yapsaydı kayıp kaç watt olurdu?',
      ],
      answers: [
        `25 + 50·4,2 ≈ ${q(25 + 50 * 4.2, 0, '°C')}. Yaşamaz: LM317’nin ısıl koruması 150 °C’nin üzerinde devreye girip çıkışı kısar.`,
        `θ_JA ≤ (125 − 25)/4,2 = ${q(100 / 4.2, 1, '°C/W')}; θ_SA ≤ ${n(100 / 4.2, 1)} − 6 ≈ ${q(100 / 4.2 - 6, 1, '°C/W')}. Küçük bir kanatlı soğutucu yeter.`,
        `25 + 50·1,06 ≈ ${q(25 + 50 * 1.06, 0, '°C')}: soğutucusuz çalışır. Ortam 50 °C’de yaklaşık ${q(50 + 53, 0, '°C')} olur; sınırın altında ama ömrü kısaltacak kadar sıcaktır, küçük soğutucu önerilir.`,
        '14,0 − 9,07 ≈ 4,9 V: LM317’nin istediği 2,5–3 V’tan rahatça fazla. 9 V trafoda tepe 12,7 − 1,5 ≈ 11,2 V, vadi yaklaşık 10 V olur; pay 1 V’a iner ve regülasyon bozulur.',
        `P_ç = 9,07²/50 = ${q(9.07 ** 2 / 50, 2, 'W')} → kayıp = P_ç·(1/0,88 − 1) ≈ ${q((9.07 ** 2 / 50) * (1 / 0.88 - 1), 2, 'W')}. Giriş gerilimi ne olursa olsun kayıp yaklaşık aynı kalır.`,
      ],
      extend: [
        'LM317’nin önüne 22 Ω, 5 W’lık seri direnç koy (24 V trafo) ve kaybın bir bölümünün dirence geçtiğini ölç.',
        'R2’yi potansiyometreyle değiştirip 5–12 V arasında ayarlı kaynak yap; hangi ayarda P_D’nin en büyük olduğunu bul.',
        'Çıkışa 10 µF ekleyip yükü anahtarla açıp kapatarak çıkıştaki geçici sapmayı osiloskopla karşılaştır.',
      ],
    },
    uses: [
      'Laboratuvar güç kaynaklarında trafo kademesi röleyle değiştirilir; böylece çıkış düşükken regülatör gereksiz ısınmaz.',
      'Bilgisayar işlemcisinin soğutucusu tam bu ısıl zincirle seçilir: jonksiyon–kılıf, macun, soğutucu–hava.',
      'LED aydınlatmada ömür, LED’in jonksiyon sıcaklığına bağlıdır; alüminyum gövde soğutucunun kendisidir.',
      'Gürültüye duyarlı ölçüm devrelerinde önce anahtarlamalı, ardından küçük paylı doğrusal regülatör kullanılır.',
    ],
    extend: [
      'Mühendislik analizinin Zorlanma sekmesinde parçaların güç sınırlarını denetle; 24 V trafoda hangi parçanın önce sınırı aştığını bul.',
      'Yük akımını 0,05–0,5 A arasında değiştirip T_J’yi hesapla; 12 V trafo ve θ_SA = 10 °C/W için güvenli akım sınırını çiz.',
      'Aynı 9 V çıkışı bir buck dönüştürücüyle kur; iki çözümün verimini, dalgalanmasını ve parça sayısını tabloyla karşılaştır.',
    ],
  },

  'l26-evirici': {
    lab: {
      safety: ['H-köprünün aynı kolundaki iki anahtar birlikte iletime geçerse DC hattı kısa devre olur. Gerçek eviricide iki kapı sinyali arasına ölü süre konur, DC barada hızlı sigorta bulunur.'],
      aim: '9 V’luk H-köprü eviricinin kare dalga çıkışında etkin değeri ve akım harmoniklerini ölçmek; yük endüktansını 200 mH’ye çıkararak akımın sinüse yaklaşmasını tepe değer ve THD ile sayısallaştırmak.',
      theory: [
        'Köprü yükü sırayla +V_DC ve −V_DC’ye bağlar: V_rms = V_DC.',
        'Kare dalganın n. harmoniği V_n = 4V_DC/(nπ) (n tek) olduğundan 3., 5. ve 7. harmonikler temelin üçte, beşte ve yedide biridir.',
        'Her harmonik yük empedansıyla ayrı bölünür: I_n = V_n/√(R² + (2πf·n·L)²), R = 24 + 0,5 Ω. Endüktans yüksek harmonikleri daha çok bastırır.',
        'Kararlı hâlde akım üstel parçalardan oluşur; tepe değeri (V_DC/R)·tanh(T/(4τ)), τ = L/R’dir.',
        'THD = √(I₃² + I₅² + …)/I₁. Tabloda ilk 10 harmonik kullanılır; analiz penceresi de ilk 10 harmoniği sayar.',
      ],
      design: [
        DES,
        ['V_DC', '9 V', 'MOSFET kapıları sürücüyle güvenle doyuma girer; yük gücü 3,3 W’ta kalır'],
        ['L', '1 mH ve 200 mH', '50 Hz’de reaktans 0,3 Ω ve 63 Ω: biri etkisiz, biri R’den büyük'],
        ['Çıkış', 'v_R = 24 Ω·i', 'Akımın biçimini toprağa göre gerilim olarak verir'],
      ],
      procedure: [
        'V_DC’yi 9 V yap, L = 1 mH kalsın. V_yük multimetresini oku.',
        'Mühendislik analizi → Geçici hal ve FFT sekmesinde Çıkış V(R_yük), Süre 200 ms, Kayıt adımı 100 µs, Temel frekans 50 Hz yap; Hesapla’ya bas.',
        'Harmonik tablosundan 1., 3. ve 5. bileşenin tepe genliğini yaz; |Z_n|/24 ile çarpıp yük gerilimi harmoniklerine çevir.',
        'L’yi 200 mH yap (sargı direnci 0,5 Ω kalsın). Osiloskopta CH2’nin en büyük değerini oku.',
        'FFT’yi yineleyip THD değerini kaydet.',
        'CH1’in kare kaldığını, yalnız CH2’nin değiştiğini not et: endüktans akımı süzer, köprü gerilimini değiştirmez.',
      ],
      expected: [
        HEAD,
        ['V_yük (RMS), V_DC = 9 V', q(9, 2, 'V'), '8,98 V'],
        ['v_R 1. harmonik tepesi, L = 1 mH', q(inv(1, 1e-3), 1, 'V'), '11,2 V'],
        ['v_R 3. harmonik tepesi, L = 1 mH', q(inv(3, 1e-3), 2, 'V'), '3,73 V'],
        ['v_R 5. harmonik tepesi, L = 1 mH', q(inv(5, 1e-3), 2, 'V'), '2,24 V'],
        ['v_R en büyük değer, L = 200 mH', q(24 * (9 / 24.5) * Math.tanh((0.02 * 24.5) / (4 * 0.2)), 2, 'V'), '4,68 V'],
        ['Akım THD’si, L = 200 mH', pct((Math.hypot(inv(3, 0.2), inv(5, 0.2), inv(7, 0.2), inv(9, 0.2)) / inv(1, 0.2)) * 100), '%13,2'],
      ],
      errors: [
        'L alanına 0,2 yazmak → alan mH olduğundan 0,2 mH girilir ve akım kare kalır → 200 yaz.',
        'Harmonikleri RMS ile tepe arasında karıştırmak → √2 kat fark çıkar → analiz tablosu tepe genlik verir, multimetre RMS.',
        'Temel frekansı boş bırakmak → THD satırı hiç çıkmaz → 50 Hz yaz.',
        'Sürücünün DC kaymasını 0 yapmak → kapı en çok 6 V’a çıkar, üstteki P-kanal MOSFET tam kapanmaz ve aynı kolun iki anahtarı birlikte iletir: V_yük neredeyse aynı kalırken kaynak akımı 4 A’i aşar → kaymayı yeniden 6 V yap (0–12 V kapı işareti).',
      ],
      questions: [
        'L = 1 mH için ölçtüğün 5. harmonikten yük geriliminin 5. harmoniğini bul ve 4V_DC/(5π) ile karşılaştır.',
        'Kare dalga gerilimin THD’si yüzde kaçtır? Endüktans bunu değiştirir mi?',
        'L = 200 mH iken temel bileşenin akımı gerilimden kaç derece geridedir?',
        'L büyüyünce yük gücü ne oldu? Bunun bedelini açıkla.',
        'Aynı THD’yi küçük L ile elde etmek için sürücü nasıl değiştirilir?',
      ],
      answers: [
        `V₅ = 2,24·√(24,5² + (2π·250·0,001)²)/24 ≈ ${q((2.2386 * Math.hypot(24.5, 2 * PI * 0.25)) / 24, 2, 'V')}; formül ${q(36 / (5 * PI), 2, 'V')}. Fark %1’in altındadır.`,
        `√(V_rms² − V₁²)/V₁, V₁ = 4V_DC/(π√2) → √(π²/8 − 1) ≈ ${pct(Math.sqrt((PI * PI) / 8 - 1) * 100, 0)}. Köprü gerilimi aynı kaldığı için L bunu değiştirmez, yalnız akımın THD’sini azaltır.`,
        `φ = arctan(2π·50·0,2/24,5) ≈ ${dg(deg(Math.atan((2 * PI * 50 * 0.2) / 24.5)), 0)}. Akım sıfırdan geç geçer; bu sürede MOSFET’lerin gövde diyotları enerjiyi kaynağa geri verir.`,
        `I₁ ${n(inv(1, 1e-3) / 24, 2)} A’den ${n(inv(1, 0.2) / 24, 2)} A tepeye düştü, güç yaklaşık sekizde bire indi. Süzgeç reaktansı temel bileşeni de düşürür; bu yüzden gerçek eviricide L küçük, anahtarlama frekansı büyük seçilir.`,
        'Sinüs PWM uygulanır: anahtarlama 10–20 kHz’e çıkarılıp darbe genişliği sinüsle değiştirilir. Harmonikler anahtarlama frekansı çevresine taşınır, birkaç mH’lik bobin onları süzmeye yeter.',
      ],
      extend: [
        'L = 200 mH yanında R_yük’e paralel 47 µF film kondansatör koy ve v_R’nin THD’sini yeniden bul (LC süzgeç).',
        'Sürücü frekansını 100 Hz yapıp akımın tepe değerini tanh bağıntısıyla önceden hesapla, sonra ölç.',
        'Q1–Q4’ü ayrı sinyallerle sürüp çıkışa 60° sıfır aralığı ekle (yarı kare dalga) ve 3. harmoniğin kaybolduğunu FFT’den göster.',
      ],
    },
    uses: [
      'Güneş paneli eviricisi, panelin DC’sini şebekeyle eşzamanlı AC’ye bu köprüyle çevirir.',
      'Bilgisayar kesintisiz güç kaynaklarının ucuz modelleri değiştirilmiş kare dalga verir; bazı motor ve adaptörler bundan rahatsız olur.',
      'İnverterli klima ve çamaşır makinesinde üç kollu köprü, motorun hızını frekansla ayarlar.',
      'Araçtaki 12 V–230 V çevirici, yüksek frekanslı bir dönüştürücünün ardına bu H-köprüyü koyar.',
    ],
    extend: [
      'L’yi 50, 100, 200 ve 400 mH yapıp THD ve akım tepesini tabloya dök; hangi değerden sonra kazancın azaldığını yorumla.',
      'Arduino ile sinüs PWM üretip aynı köprüyü sür; 50 Hz bileşeni ve anahtarlama harmoniklerini FFT’de karşılaştır.',
      'MOSFET’lerin iletim ve anahtarlama kaybını 50 Hz ve 20 kHz için ayrı ayrı hesapla; hangi frekanstan sonra anahtarlama kaybının öne geçtiğini bul.',
    ],
  },
};

export default { ...L22, ...L23, ...L24, ...L25, ...L26 };
