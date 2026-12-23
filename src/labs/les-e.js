// Föy partisi les-e: seviye 27–32 dersleri (biçim: index.js)
// Kuram sütunu buradaki formüllerden hesaplanır; Simülasyon sütunu tests/labs-les-e.test.js içinde yeniden ölçülür.
// Ders adımlarındaki soruların cevabı burada verilmez: ölçümler başka parça değerleriyle yapılır.
const n = (v, d = 2) => v.toFixed(d).replace('.', ',').replace('-', '−');
const u = (v, d, unit) => `${n(v, d)} ${unit}`;
const pct = (v, d = 1) => `%${n(v, d)}`;
const par = (...r) => 1 / r.reduce((s, x) => s + 1 / x, 0);
const HEAD = ['Ölçüm', 'Kuram', 'Simülasyon'];
const DHEAD = ['Büyüklük', 'Değer', 'Nasıl seçildi'];

// ------------------------------------------------------------------ Seviye 27: kontrol sistemleri

// 27.1: v_g = 1 V · R_b/(R_a + R_b); A ≈ 100.000
const VG = 10 / (100000 + 10);
const A741 = 1e5;
const loopT = (rf, rg) => (A741 * rg) / (rg + rf);
const aCl = (rf, rg) => A741 / (1 + loopT(rf, rg));
// 27.2: jeneratörün 50 Ω iç direnci R1'e eklenir
const R1S = 1050;
const tau2 = (r2, c) => par(R1S, r2) * c;
// 27.4: ζ/√(1 − ζ²) = 1/√K
const mp4 = (k) => 100 * Math.exp(-Math.PI / Math.sqrt(k));
// 27.5: üç özdeş kutup, τ = 10 ms
const wt5 = 2 * Math.PI * 10 * 0.01;
const wc5 = Math.sqrt(4 ** (2 / 3) - 1);
const deg = (r) => (r * 180) / Math.PI;
const [T51, T52] = [0.022, 0.01];
const kkr5 = (T51 + 2 * T52) * (1 / T51 + 2 / T52) - 1;
const fkr5 = Math.sqrt((T51 + 2 * T52) / (T51 * T52 * T52)) / (2 * Math.PI);

const L27 = {
  'l27-geribesleme': {
    lab: {
      aim: 'µA741 evirmeyen yükselteci bir kontrol çevrimi olarak okumak; R_f ve R_g değiştikçe çevrim kazancının ve ideal kazançtan sapmanın nasıl değiştiğini ölçmek.',
      theory: [
        'Blok karşılığı: ileri yol G = A (simülatörün µA741 modelinde çıkış sıfır civarındayken ≈ 100.000), geri besleme yolu H = β = R_g/(R_g + R_f), toplama noktası op-amp’ın fark girişidir.',
        'Kapalı çevrim kazancı A_cl = A/(1 + Aβ) = (1/β)·T/(1 + T); T = Aβ çevrim kazancıdır.',
        'İdeal kazanç 1/β’dan bağıl sapma 1/(1 + T). R_f büyüdükçe ideal kazanç artar, T aynı oranda azalır ve sapma büyür.',
        'A’daki küçük bir değişim çıkışa S = 1/(1 + T) kat küçülerek geçer; β’daki değişim ise neredeyse olduğu gibi geçer.',
        'Çıkış v_çıkış = A_cl·v_g; giriş, 1 V kaynağın R_a = 100 kΩ ve R_b = 10 Ω ile bölünmüş halidir.',
      ],
      design: [
        DHEAD,
        ['v_g', u(VG * 1e6, 1, 'µV'), '1 V · R_b/(R_a + R_b): yüksek kazançta bile çıkış ±9 V beslemenin çok altında kalır'],
        ['T (R_f = 100 kΩ, R_g = 100 Ω)', n(loopT(1e5, 100), 1), 'A·β = 100.000/1001'],
        ['T (R_f = 330 kΩ, R_g = 100 Ω)', n(loopT(3.3e5, 100), 1), 'A·β = 100.000/3301'],
        ['T (R_f = 220 kΩ, R_g = 1 kΩ)', n(loopT(2.2e5, 1000), 0), 'A·β = 100.000/221'],
      ],
      procedure: [
        'Dersi aç, simülasyonu çalıştır. Üç besleme kaynağının (+9 V, −9 V, 1 V) aynı GND düğümünde buluştuğunu izle; v_g ve v_çıkış voltmetrelerini oku.',
        'R_f’ye tıkla, Özellikler’den direncini 100 kΩ yap. R_g = 100 Ω kalsın. v_çıkış değerini yaz.',
        'Ölçülen kazancı v_çıkış/v_g olarak hesapla, 1 + R_f/R_g ile karşılaştır ve aradaki bağıl farkı bul.',
        'R_f = 330 kΩ yap; aynı iki hesabı tekrarla. Sapmanın hangi yönde değiştiğini kaydet.',
        'R_f = 220 kΩ, R_g = 1 kΩ yap; v_çıkış’ı yaz. İdeal kazanç küçülürken sapmanın neden voltmetrede fark edilmez hale geldiğini açıkla.',
        'Dört satırlık bir tablo hazırla: R_f, R_g, T = Aβ, ölçülen kazanç, 1/(1 + T). Sapmayı T’ye karşı logaritmik eksende çiz.',
        'Son olarak R_f’yi %5 artır (ör. 105 kΩ) ve çıkıştaki değişimi oku: geri besleme elemanının hatasının A’daki hata gibi bastırılmadığını göster.',
      ],
      expected: [
        HEAD,
        ['v_çıkış (R_f = 100 kΩ, R_g = 100 Ω)', u(aCl(1e5, 100) * VG * 1e3, 1, 'mV'), '99,1 mV'],
        ['Kazancın idealden sapması (R_f = 100 kΩ)', pct(100 / (1 + loopT(1e5, 100)), 2), '%0,99'],
        ['v_çıkış (R_f = 330 kΩ, R_g = 100 Ω)', u(aCl(3.3e5, 100) * VG * 1e3, 0, 'mV'), '320 mV'],
        ['v_çıkış (R_f = 220 kΩ, R_g = 1 kΩ)', u(aCl(2.2e5, 1000) * VG * 1e3, 2, 'mV'), '22,05 mV'],
      ],
      errors: [
        'Geri beslemeyi IN+ ucuna bağlamak → pozitif geri besleme oluşur, çıkış bir besleme sınırına yapışır ve v_g’den bağımsız kalır → R_f–R_g düğümü IN− ucuna, giriş işareti IN+ ucuna gitmeli.',
        'Kaynakların eksi uçlarını ortak GND’ye bağlamayı unutmak → voltmetreler anlamsız ya da sıfır okur → +9 V’un eksisi, −9 V’un artısı ve 1 V’un eksisi aynı toprakta buluşmalı.',
        'T = A alıp β ile çarpmamak → sapma on binde bir çıkar, ölçüm ise yüzde birler gösterir → çevrim kazancı her zaman T = Aβ’dır.',
        'v_g’yi tam 100 µV sayıp kazancı 1 + R_f/R_g almak → iki küçük hata üst üste biner ve sapma yanlış bulunur → kazancı, voltmetrede okunan v_g’ye bölerek hesapla.',
      ],
      questions: [
        'R_f = 330 kΩ’daki sapma, R_f = 100 kΩ’dakinin yaklaşık kaç katıdır ve neden?',
        'R_f = 220 kΩ, R_g = 1 kΩ yerine R_f = 22 kΩ, R_g = 100 Ω kullanılsaydı çıkış değişir miydi?',
        'A’sı 200.000 olan bir op-amp ile R_f = 330 kΩ, R_g = 100 Ω devresinin sapması ne olur?',
        'R_f ve R_g %5 toleranslı dirençlerse, R_f = 100 kΩ devresinde baskın hata kaynağı hangisidir?',
        'Bu deneyi gerçek bir µA741 ile masada yaptığında sonuç neden aynı çıkmaz?',
      ],
      answers: [
        `Yaklaşık 3,2 katıdır: T ${n(loopT(1e5, 100), 1)}’den ${n(loopT(3.3e5, 100), 1)}’e düşer, sapma 1/(1 + T) ${pct(100 / (1 + loopT(1e5, 100)))}’den ${pct(100 / (1 + loopT(3.3e5, 100)))}’e çıkar.`,
        'Hayır. β yalnızca R_g/(R_g + R_f) oranına bağlıdır ve oran aynıdır. Değişen, geri besleme kolunun çektiği akımdır: küçük dirençler op-amp çıkışını on kat fazla yükler.',
        `T iki katına, ${n(2 * loopT(3.3e5, 100), 1)}’e çıkar; sapma 1/(1 + T) ≈ ${pct(100 / (1 + 2 * loopT(3.3e5, 100)))} olur. Yani A iki katına çıkınca sapma yaklaşık yarıya iner.`,
        'Dirençler. En kötü durumda oran yaklaşık %10 kayar, sonlu A’nın hatası ise %1’dir. Geri besleme A’yı gizler ama β’yı gizlemez; doğruluk için hassas geri besleme direnci gerekir.',
        'Gerçek op-amp’ın giriş ofset gerilimi milivolt mertebesindedir, 0,1 mV’luk girişten büyüktür ve aynı kazançla yükselir. Simülatör modeli ofseti ve bant genişliğini içermez.',
      ],
      extend: [
        'İkinci bir µA741 ekleyip toplam kazancı iki kademeye böl (her kademe ≈ 33); aynı toplam kazançta tek kademeye göre sapmanın ne kadar küçüldüğünü ölç.',
        'R_f’yi 22 kΩ’dan 1 MΩ’a altı değerde değiştirip ölçülen kazanç–ideal kazanç eğrisini çiz; eğrinin A = 100.000’e doğru neden büküldüğünü yorumla.',
        '1 V kaynağı sinyal jeneratörüyle değiştir (sinüs, 1 V, 100 Hz) ve osiloskopla kazancın alternatif işarette de aynı kaldığını göster.',
      ],
    },
    uses: [
      'Terazi, basınç ve sıcaklık vericilerinin ön yükselteçleri: kazanç, op-amp’ın değişken A’sına değil iki hassas direncin oranına bağlanır.',
      'Doğrusal gerilim regülatörleri: içteki hata yükselteci çıkışı bölücüyle ölçer; yük değişince çıkışın milivoltlar içinde kalması 1/(1 + T) sayesindedir.',
      'Servo motor sürücüleri: akım çevrimi hız çevriminin, hız çevrimi konum çevriminin içindedir ve her biri aynı G/(1 + GH) formülüyle indirgenir.',
      'Ses güç yükselteçleri: çıkış katının bozulması geri besleme ile 1 + T kat bastırılır.',
    ],
    extend: [
      'Kazanç–bant genişliği çarpımı: op-amp’ı A(s) = A₀/(1 + s/ω_a) ile modelle, kapalı çevrim bandının 1 + T₀ kat genişlediğini türet.',
      'Bozucu ve sensör gürültüsü için S(s) = 1/(1 + L) ve T(s) = L/(1 + L) fonksiyonlarını yaz, S + T = 1 kısıtının tasarımda ne anlama geldiğini incele.',
      'Mason kazanç kuralıyla iki iç çevrimli bir motor sürücüsünün akış grafiğini tek adımda çöz, blok indirgemeyle karşılaştır.',
    ],
  },

  'l27-birinci': {
    lab: {
      aim: 'R1 – (R2 ‖ C) sürecinin adım cevabından statik kazancı ve zaman sabitini çıkarmak; R2 ve C değişince hangi parametrenin değiştiğini osiloskopta göstermek.',
      theory: [
        'Süreç G(s) = K/(τs + 1); adım cevabı y(t) = K·Δu·(1 − e^(−t/τ)). Tek kutup s = −1/τ’dadır, aşım olmaz.',
        'Doğru akımda kondansatör açık devredir: K = R2/(R1′ + R2). R1′, 1 kΩ’a jeneratörün 50 Ω iç direncinin eklenmiş halidir (1050 Ω).',
        'Kondansatörün gördüğü direnç R1′ ‖ R2 olduğundan τ = (R1′ ‖ R2)·C. R2 hem K’yi hem τ’yu, C ise yalnızca τ’yu değiştirir.',
        'τ, çıkışın toplam değişimin %63,2’sine ulaştığı süredir; %10–%90 yükselme süresi t_r = τ·ln 9’dur.',
      ],
      design: [
        DHEAD,
        ['Kare dalga', '0–5 V ; 0,5 Hz', 'Yarım periyot 1 s: en yavaş ayarda bile τ’nun sekiz katından uzun, çıkış tam oturur'],
        ['K (R2 = 2,2 kΩ)', n(2200 / (R1S + 2200), 3), 'R2/(R1′ + R2)'],
        ['τ (R2 = 2,2 kΩ, C = 100 µF)', u(tau2(2200, 1e-4) * 1e3, 1, 'ms'), '(R1′ ‖ R2)·C'],
        ['τ (R2 = 1 kΩ, C = 220 µF)', u(tau2(1000, 2.2e-4) * 1e3, 1, 'ms'), 'C, 2,2 katına çıkınca τ da 2,2 katına çıkar'],
      ],
      procedure: [
        'Simülasyonu çalıştır; osiloskopta CH1 (giriş u) ve CH2’yi (çıkış y) aynı anda gör. Zaman tabanı 0,2 s/bölme; ilk tam yükselen adım için birkaç saniye bekle.',
        'R2’ye tıkla, direncini 2,2 kΩ yap ve iki tam periyot bekle.',
        'Yükselen adımın sonunda CH2’nin oturduğu düzeyi oku; Δu = 5 V’a bölerek K’yi bul.',
        'Zaman tabanını 0,05 s/bölme yap. Kenardan itibaren çıkışın son değerin 0,632 katını kestiği anı oku: bu τ’dur.',
        'Aynı ekranda son değerin 0,1 ve 0,9 katlarını kestiği anları işaretle; aradaki süreyi t_r olarak yaz ve t_r/τ oranını hesapla.',
        'R2’yi 1 kΩ’a geri al, C’yi 220 µF yap. Son değerin aynı kaldığını, yalnızca hızın değiştiğini göster ve yeni τ’yu ölç.',
        'Her iki durum için kutbu s = −1/τ olarak s düzleminde işaretle.',
      ],
      expected: [
        HEAD,
        ['Son değer y(∞) (R2 = 2,2 kΩ)', u((5 * 2200) / (R1S + 2200), 2, 'V'), '3,38 V'],
        ['t₆₃ (R2 = 2,2 kΩ)', u(tau2(2200, 1e-4) * 1e3, 1, 'ms'), '71,3 ms'],
        ['%10–%90 yükselme süresi (R2 = 2,2 kΩ)', u(tau2(2200, 1e-4) * Math.log(9) * 1e3, 0, 'ms'), '156 ms'],
        ['t₆₃ (R2 = 1 kΩ, C = 220 µF)', u(tau2(1000, 2.2e-4) * 1e3, 0, 'ms'), '113 ms'],
      ],
      errors: [
        'Jeneratörün 50 Ω iç direncini hesaba katmamak → K ve τ birkaç yüzde yüksek ya da düşük çıkar → R1′ = 1050 Ω kullan ya da girişi CH1’den, yani direncin ucundan ölç.',
        'τ’yu R1·C diye hesaplamak → hesap ölçümün üç katına yakın çıkar → kondansatörün uçlarından bakınca R1′ ile R2 paraleldir.',
        'Elektrolitik C’yi ters bağlamak → gerçek devrede kaçak artar, kondansatör ısınıp patlayabilir → eksi şeritli bacak GND’ye gitmeli.',
        'İlk (yarım) adımı ölçmek → başlangıç değeri sıfır olmadığından %63 noktası kayar → en az bir tam periyot geçmesini bekle.',
      ],
      questions: [
        'R2 2,2 kΩ yapılınca neden hem kazanç hem zaman sabiti büyüdü?',
        'Aynı süreçte kare dalga 5 Hz yapılsaydı K’yi osiloskoptan doğrudan okuyabilir miydin?',
        'Ölçülen t_r/τ oranı neden R ve C’den bağımsızdır?',
        'Çıkışa 1 kΩ’luk bir yük bağlanırsa (R2 = 2,2 kΩ iken) τ ne olur?',
      ],
      answers: [
        'K = R2/(R1′ + R2) bölücü oranıdır ve R2 ile artar; τ = (R1′ ‖ R2)·C’deki paralel direnç de R2 ile artar. İki parametre de aynı dirence bağlı olduğundan birlikte değişir.',
        `Hayır. Yarım periyot 100 ms, yani ancak ${n(0.1 / tau2(2200, 1e-4), 1)} τ olur; çıkış son değerine varmadan giriş geri döner. K’yi okumak için yarım periyot en az 4–5 τ olmalıdır.`,
        '%10 ve %90 anları τ·ln(1/0,9) ve τ·ln(1/0,1)’dir; farkları τ·ln 9 ≈ 2,2τ eder. Üstel eğrinin biçimi aynıdır, R ve C yalnızca zaman eksenini ölçekler.',
        `R1′ ‖ 2,2 kΩ ‖ 1 kΩ ≈ ${n(par(R1S, 2200, 1000), 0)} Ω, τ ≈ ${n(tau2(par(2200, 1000), 1e-4) * 1e3, 1)} ms: yük süreci hızlandırır ama kazancı da düşürür.`,
      ],
      extend: [
        'C’nin önüne ikinci bir RC kademesi ekle; adımın başındaki eğimin sıfırlaştığını (S biçimli cevap) ve birinci derece modelin nerede bozulduğunu göster.',
        'Kare dalganın görev oranını %20 yap; kısa darbede çıkışın hangi tepeye ulaşacağını önce hesapla, sonra ölç.',
        'Ölçtüğün üç noktadan ln(1 − y/y(∞)) – t grafiğini çiz ve τ’yu doğrunun eğiminden bul.',
      ],
    },
    uses: [
      'Fırın, boyler ve oda ısıtma otomasyonunda sürecin adım cevabı kaydedilir; PID ayarı ölçülen K ve τ’dan hesaplanır.',
      'Sıcaklık ve gaz sensörlerinin veri sayfalarındaki “cevap süresi t₆₃” aynı tanımdır.',
      'Doğru akım motorunun hızı küçük gerilim adımlarında yaklaşık birinci derecedir; sürücü devreye alma yazılımları K ve τ’yu otomatik tanılar.',
      'Sinyal giriş süzgeçlerinde yükselme zamanından bant genişliği bulunur (f_3dB ≈ 0,35/t_r).',
    ],
    extend: [
      'Ölü zamanlı birinci derece modeli (K, τ, L) incele ve Ziegler–Nichols tepki eğrisi yöntemiyle PID katsayılarına geç.',
      'Adım yerine rampa ve sinüs girişle aynı K ve τ’yu bul; frekans cevabındaki −3 dB noktasını 1/(2πτ) ile karşılaştır.',
      'Gürültülü ölçümden τ’yu en küçük kareler yöntemiyle kestir (30.5’teki eğri uydurma) ve iki nokta yöntemiyle hata payını karşılaştır.',
    ],
  },

  'l27-kalici': {
    lab: {
      aim: 'LM358 ile kurulu P ve PI denetleyicide kalıcı durum hatasının kazanca, referansa ve geri besleme oranına bağlılığını ölçmek; integral etkisinin hangi hatayı sıfırlayıp hangisini sıfırlayamadığını göstermek.',
      theory: [
        'Evirici toplayıcının kazancı K = R_f/R_y. Süreç R_s = 10 kΩ, C_s = 10 µF (statik kazanç 1, τ = 0,1 s) ve LM358’in ikinci yarısı izleyicidir.',
        'Tip 0 çevrimde adım girişe hata e_ss = r/(1 + K). Hata r ile orantılıdır: bağıl hata referanstan bağımsızdır.',
        'Anahtar açılınca C_i devreye girer: Z_f = R_f + 1/(sC_i), denetleyici K·(1 + 1/(T_i·s)), T_i = R_f·C_i. Açık çevrimde s = 0’da bir kutup oluşur, sistem tip 1 olur.',
        'İntegral, toplama noktasının akımını sıfırlar: r/R_r = y/R_y. Dirençler eşit değilse y = r·R_y/R_r olur; integral, ölçme oranındaki hatayı düzeltemez.',
        'Son değer teoremi e_ss = lim s·E(s) ancak kapalı çevrim kararlıysa kullanılır.',
      ],
      design: [
        DHEAD,
        ['K (R_f = 100 kΩ)', '10', 'R_f/R_y = 100 kΩ/10 kΩ'],
        ['Hata beklentisi (r = 1 V)', u(1 / 11, 3, 'V'), 'r/(1 + K)'],
        ['T_i (R_f = 100 kΩ, C_i = 1 µF)', '100 ms', 'R_f·C_i: süreç zaman sabitine eşit seçilince PI’nin sıfırı süreç kutbunu götürür'],
        ['Besleme', '±9 V', 'u ve y iki yönde de doyuma girmeden hareket edebilsin'],
      ],
      procedure: [
        'Anahtar kapalı (P denetim) iken R_f’yi 100 kΩ yap. Bir saniye bekle, y ve u voltmetrelerini oku; e = 1 V − y değerini hesapla.',
        'Kontrol et: u ≈ K·e olmalı. Bu eşitlik, süreci ayakta tutanın hata olduğunu gösterir.',
        'Referans kaynağını 2 V yap (toplayıcıya −2 V girer). Yeni hatayı bul; bağıl hatanın değişip değişmediğini yaz.',
        'Referansı 1 V’a geri al, R_y’yi 20 kΩ yap. K = R_f/R_y artık başkadır; anahtar kapalıyken y’yi kaydet.',
        'İntegral anahtarını aç, birkaç saniye bekle. y’nin 1 V’a değil başka bir değere oturduğunu gör; r/R_r ile y/R_y akımlarını hesaplayıp eşit olduklarını doğrula.',
        'R_y’yi 10 kΩ’a geri al ve çıkışın yeniden yerleşmesini izle.',
        'Osiloskop ekleyip CH1’i u’ya, CH2’yi y’ye bağla; anahtarı kapatıp açarak P ile PI arasındaki geçişi kaydet.',
      ],
      expected: [
        HEAD,
        ['y (P, R_f = 100 kΩ, r = 1 V)', u(10 / 11, 3, 'V'), '0,909 V'],
        ['e = r − y (P, R_f = 100 kΩ, r = 2 V)', u((2 / 11) * 1e3, 0, 'mV'), '182 mV'],
        ['y (PI, R_y = 20 kΩ, r = 1 V)', u(2, 2, 'V'), '2,00 V'],
        ['u (PI, R_y = 20 kΩ, r = 1 V)', u(2, 2, 'V'), '2,00 V'],
      ],
      errors: [
        'Referans kaynağını artı uçla toplayıcıya vermek → y eksi değere oturur → devrede toplayıcı evirici olduğundan referans −r olarak girer.',
        'Anahtarı açtıktan hemen sonra okumak → y hâlâ değişmektedir, hata sıfırlanmamış görünür → en az 5–10 zaman sabiti bekle.',
        'R_f’yi büyütürken R_y’yi de büyütmek → K değişmez, hata aynı kalır → kazanç R_f/R_y oranıdır.',
        'U1’in −9 V beslemesini bağlamamak → çıkış eksiye inemez, toplayıcı düğümü 0 V’ta tutulamaz ve referans izlenmez → LM358’in GND ucu −9 V hattına gitmeli.',
      ],
      questions: [
        'r = 1 V ve r = 2 V için bağıl hata neden aynıdır?',
        'P denetimde hatayı binde bire indirmek için K kaç olmalı ve bu değer pratikte neden sorunludur?',
        'R_y = 20 kΩ iken PI denetim “hatayı sıfırladı” ama y referansa eşit değil. Çelişki var mı?',
        'C_i hiç boşalmadan uzun süre hata biriktirirse ne olur? Bu soruna ne ad verilir?',
        'T_i = τ seçilince kapalı çevrimin zaman sabiti ne olur? (R_f = 100 kΩ, C_i = 1 µF)',
      ],
      answers: [
        `e_ss/r = 1/(1 + K) yalnızca kazanca bağlıdır: K = 10’da her iki referansta da ${pct(100 / 11)}. Çevrim doğrusal olduğundan referans iki katına çıkınca her gerilim iki katına çıkar.`,
        'K ≥ 999 gerekir. Bu kazançta küçük bir gürültü bile çıkışı doyuma götürür; gerçek süreçteki ek gecikmeler de çevrimi kararsız yapar.',
        'Yok. Sıfırlanan, toplama noktasındaki hatadır: r/R_r = y/R_y. Geri besleme oranı yarıya indiği için y = 2r olunca ölçülen işaret referansa eşit görünür; sensör oranındaki hata doğrudan çıkışa geçer.',
        'İntegratör op-amp doyana kadar gerilim biriktirir; referans yön değiştirdiğinde önce bu birikimin boşalması gerekir ve büyük aşım oluşur. Buna integral birikmesi (windup) denir.',
        'Sıfır süreç kutbunu götürür, L(s) = K/(T_i·s) kalır ve kapalı çevrim zaman sabiti T_i/K = 100 ms/10 = 10 ms olur: süreçten on kat hızlı.',
      ],
      extend: [
        'C_s’ye paralel 10 kΩ direnç ekle (süreç kazancı 0,5 olur); P ve PI’de hatanın nasıl değiştiğini ölç.',
        'Referansı sinyal jeneratörünün üçgen dalgasıyla değiştirip PI denetimde rampa izleme hatasını osiloskopta gör.',
        'C_i’yi 0,1 µF yap; çıkışın salınımlı yerleşmesini izle ve T_i küçülünce aşımın neden arttığını tartış.',
      ],
    },
    uses: [
      'Araç hız sabitleyicisi: yokuşta yalnız P denetimle hız hep hedefin altında kalır, integral terim farkı kapatır.',
      'Endüstriyel sıcaklık denetleyicileri: “offset” ya da “manuel reset” ayarı, P denetimin kalıcı hatasını elle giderme yöntemidir; PI bunu kendiliğinden yapar.',
      'Drone yükseklik tutma: pil boşaldıkça gereken itki değişir, integral terim artan gazı üstlenir.',
      'Anahtarlamalı güç kaynakları: çıkış geriliminin yükten bağımsız kalması için hata yükseltecinde integral etkili kompanzasyon kullanılır.',
    ],
    extend: [
      'Tip 2 çevrimlerin ivmeli referansı nasıl izlediğini ve neden ek faz ilerletme gerektirdiğini araştır.',
      'İntegral birikmesine karşı yöntemleri (koşullu integral, geri hesaplama) Arduino üzerinde sayısal PI yazarak dene.',
      'Bozucunun çevrime girdiği yere göre (süreç girişinde ya da çıkışında) kalıcı hatasını son değer teoremiyle ayrı ayrı çıkar.',
    ],
  },

  'l27-ikinci': {
    lab: {
      aim: 'İki RC kademeli kapalı çevrimde kazancın sönüm oranını, aşımı, tepe zamanını ve kalıcı değeri nasıl değiştirdiğini K = 2 ve K = 5 için hesaplayıp osiloskopla ölçmek.',
      theory: [
        'Açık çevrim L(s) = K/(τs + 1)², τ = 10 kΩ · 10 µF = 0,1 s, K = 1 + R_f/R_g. Kademeler arasındaki izleyiciler birbirini yüklemelerini önler.',
        'Karakteristik denklem (τs + 1)² + K = 0; kutuplar s = −1/τ ± j√K/τ. Gerçek kısım kazançla değişmez, yalnızca sanal kısım büyür.',
        'Standart biçimle karşılaştırınca ω_n = √(1 + K)/τ ve ζ = 1/√(1 + K).',
        'Yüzde aşım M_p = 100·exp(−πζ/√(1 − ζ²)); bu çevrimde ζ/√(1 − ζ²) = 1/√K olduğundan M_p = 100·exp(−π/√K).',
        'Tepe zamanı t_p = π/ω_d = πτ/√K; kalıcı değer y_ss = r·K/(1 + K).',
      ],
      design: [
        DHEAD,
        ['Referans', '0–0,5 V ; 0,5 Hz', 'Yarım periyot 1 s = 10τ: geçici durum tamamen söner; genlik, op-amp doyumundan uzak'],
        ['ζ (K = 5 ; K = 2)', `${n(1 / Math.sqrt(6), 3)} ; ${n(1 / Math.sqrt(3), 3)}`, '1/√(1 + K)'],
        ['ω_n (K = 5 ; K = 2)', `${n(Math.sqrt(6) * 10, 1)} ; ${n(Math.sqrt(3) * 10, 1)} rad/s`, '√(1 + K)/τ'],
        ['Fark yükselteci', '4 × 100 kΩ', 'Eşit dirençler: e = r − y, ortak kazanç 1'],
      ],
      procedure: [
        'Simülasyonu çalıştır; CH1’de referansı, CH2’de çıkışı gör. Zaman tabanı 0,2 s/bölme.',
        'R_f’yi 40 kΩ yap: K = 1 + 40/10 = 5. Yeni bir yükselen adımın tamamlanması için 3–4 s bekle.',
        'Zaman tabanını 0,05 s/bölme yap; kenardan ilk tepeye kadar geçen süreyi (t_p) ve tepe değerini oku.',
        'Adımın sonundaki düz bölümden y_ss’yi oku; M_p = (tepe − y_ss)/y_ss hesabını yap.',
        'R_f’yi 10 kΩ yap (K = 2); aynı ölçümleri tekrarla. Hangi büyüklüğün küçüldüğünü, hangisinin bozulduğunu yaz.',
        'İki kazanç için kutupları s düzleminde çiz: gerçek kısımların aynı düşey doğru üzerinde kaldığını göster.',
        'R_f’yi 0 Ω’a yakın (ör. 100 Ω) yap; K ≈ 1’de bile küçük bir aşım kaldığını gör.',
      ],
      expected: [
        HEAD,
        ['Yüzde aşım (K = 5)', pct(mp4(5)), '%24,5'],
        ['Tepe zamanı t_p (K = 5)', u((Math.PI * 100) / Math.sqrt(5), 0, 'ms'), '141 ms'],
        ['Son değer y_ss (K = 5)', u((500 * 5) / 6, 0, 'mV'), '416 mV'],
        ['Yüzde aşım (K = 2)', pct(mp4(2)), '%10,8'],
      ],
      errors: [
        'Aşımı referansa (500 mV) göre hesaplamak → aşım olduğundan küçük, hatta negatif çıkar → payda çıkışın kendi son değeridir.',
        'K = R_f/R_g almak → ölçülen aşım hesaptan büyük çıkar → evirmeyen kademede kazanç 1 + R_f/R_g’dir.',
        'Kademeler arasındaki izleyiciyi atlayıp RC’leri doğrudan art arda bağlamak → kademeler birbirini yükler, kutuplar ayrılır ve aşım azalır → her RC’den sonra tampon kullan.',
        'Parça değiştirdikten sonraki ilk yarım adımı ölçmek → çıkış henüz eski değerinden geldiği için aşım yanlış okunur → bir tam periyot bekle.',
      ],
      questions: [
        'K arttıkça yerleşme süresi neden kısalmaz?',
        'K = 5’teki kalıcı hata yüzde kaçtır ve aşımla ilişkisi nedir?',
        'Aşımın %5’in altında kalması için K en çok kaç olabilir?',
        'Çevrime integral terim eklemeden hem hatayı hem aşımı küçültmek için ne yapılabilir?',
        'τ iki katına çıkarılsaydı (C = 22 µF civarı) aşım ve tepe zamanı nasıl değişirdi?',
      ],
      answers: [
        'Zarf e^(−t/τ) ile söner: kutupların gerçek kısmı −1/τ sabittir. Kazanç yalnızca salınım frekansını büyütür, bu yüzden daha hızlı ama daha çok sallanan bir cevap görülür.',
        `e_ss = 1/(1 + K) = ${pct(100 / 6)}; aynı anda aşım ${pct(mp4(5))}. K büyütülürse birincisi küçülür, ikincisi büyür: P denetimin ödünleşimi budur.`,
        `exp(−π/√K) ≤ 0,05 → √K ≤ π/ln 20 → K ≤ ${n((Math.PI / Math.log(20)) ** 2, 2)}. Bu kazançta kalıcı hata neredeyse yarıya yakındır; yalnız P ile iki istek birlikte sağlanamaz.`,
        'Türev (faz ilerletme) etkisi eklenir: kutupların gerçek kısmı sola kayar, aynı ω_n’de sönüm artar. Böylece K büyütülürken aşım sınırlı tutulur.',
        'Aşım değişmez, çünkü yalnızca K’ye bağlıdır; tepe zamanı τ ile orantılı olarak iki katına çıkar.',
      ],
      extend: [
        'R_g’ye paralel bir seri R–C kolu bağlayıp (faz ilerletme) K = 5’te aşımı ölç; türev etkisinin sönümü nasıl artırdığını göster.',
        'C2’yi 1 µF yap (kutupları ayır) ve aynı K = 5 için aşımın azaldığını ölç; baskın kutup kavramını tartış.',
        'K’yi 1, 2, 5, 10 ve 20 yapıp M_p–K grafiğini kuram eğrisiyle birlikte çiz.',
      ],
    },
    uses: [
      'Otomobil süspansiyonu: amortisör sönüm oranı, konfor ile yol tutuş arasında ζ ≈ 0,2–0,4 gibi değerlerde seçilir.',
      'Robot kol ve CNC eksenleri: aşım parçaya çarpmak demektir; konum çevrimleri ζ ≈ 1 civarında ayarlanır.',
      'Drone açı denetimi: P kazancı artırıldıkça gövdede görülen titreme, sönüm oranının düştüğünü gösterir.',
      'Osiloskop probu kompanzasyonu ve hızlı sayısal hatlardaki çınlama aynı ζ–aşım ilişkisiyle okunur.',
    ],
    extend: [
      'Köklerin yer eğrisini K = 0 → 100 için çiz; bu sistemin P denetimle neden hiç kararsız olmadığını göster.',
      'Aşım yerine ITAE gibi bir başarım ölçütünü sayısal integralle (30.3) hesaplayıp en iyi K’yi ara.',
      'Üçüncü bir küçük kutup eklendiğinde ikinci derece yaklaşımının hangi oranda geçerli kaldığını (baskın kutup kuralı) incele.',
    ],
  },

  'l27-kararlilik': {
    lab: {
      aim: 'Üç tamponlu RC sürecinin açık çevrim genlik ve fazını ölçmek, K = 4 için faz payını okumak; zaman sabitlerinden biri değişince kritik kazancın ve salınım frekansının kaydığını Routh–Hurwitz ile öngörüp doğrulamak.',
      theory: [
        'Süreç G(jω) = 1/(1 + jωτ)³, τ = 10 kΩ · 1 µF = 10 ms: genlik (1 + ω²τ²)^(−3/2), faz −3·arctan(ωτ).',
        'Kazanç geçiş frekansında |K·G| = 1’dir; faz payı PM = 180° + ∠G(jω_c). Faz payı küçüldükçe kapalı çevrim daha çok sallanır.',
        'Farklı zaman sabitleri için karakteristik denklem (τ₁s + 1)(τ₂s + 1)(τ₃s + 1) + K = 0. Routh koşulu K_kr = (τ₁ + τ₂ + τ₃)(1/τ₁ + 1/τ₂ + 1/τ₃) − 1.',
        'Sınırda salınım frekansı ω_kr = √((τ₁ + τ₂ + τ₃)/(τ₁τ₂τ₃)). Kutuplar birbirinden uzaklaştıkça K_kr büyür: özdeş kutuplar en kötü durumdur.',
        'K > K_kr’de genlik üstel büyür; doğrusal model burada biter, op-amp’ın doyumu genliği sınırlar.',
      ],
      design: [
        DHEAD,
        ['K = R_f/R_i', '4', 'R_f = 40 kΩ, R_i = 10 kΩ; R_r = 40 kΩ olduğundan açık çevrimde u ile jeneratör eşit genliktedir'],
        ['f_c (K = 4)', u(wc5 / (2 * Math.PI * 0.01), 1, 'Hz'), '(1 + ω²τ²)^(3/2) = 4 → ωτ = √(4^(2/3) − 1)'],
        ['τ₁ (R1 = 22 kΩ)', '22 ms', 'R1·C1; diğer iki kademe 10 ms’de kalır'],
        ['K_kr (R1 = 22 kΩ)', n(kkr5, 2), '(42 ms)·(1/22 ms + 2/10 ms) − 1'],
      ],
      procedure: [
        'Çevrim anahtarı açık, jeneratör 1 V ve 10 Hz iken CH1 (u) ve CH2’nin (y) genliklerini oku; oranlarını yaz.',
        'Aynı ekranda iki işaretin sıfır geçişleri arasındaki süreyi ölç, 360°·Δt·f ile faz farkına çevir.',
        `Jeneratörü ${n(wc5 / (2 * Math.PI * 0.01), 1)} Hz yap. Genlik oranının 1/4’e indiğini doğrula; faz gecikmesinden PM = 180° − gecikme hesabını yap.`,
        'R1’i 22 kΩ yap. Çevrim anahtarını kapat, jeneratör genliğini 0,1 V’a indir.',
        'R_f’yi 85 kΩ yap (K = 8,5) ve çıkışın büyümediğini birkaç saniye izle. Aynı kazancı R1 = 10 kΩ iken de dene, farkı yaz; sonra R1’i yeniden 22 kΩ yap.',
        'R_f’yi 100 kΩ yap (K = 10). Salınımın büyüyüp doyumla sınırlandığını izle; CH2’de on periyotluk süreyi ölçerek frekansı bul.',
        'R_f’yi 60 kΩ’a indir ve salınımın söndüğünü kaydet.',
      ],
      expected: [
        HEAD,
        ['Süreç kazancı |y|/|u| (10 Hz)', n((1 + wt5 ** 2) ** -1.5, 3), '0,607'],
        ['Süreç fazı (10 Hz)', `${n(-3 * deg(Math.atan(wt5)), 1)}°`, '−96,5°'],
        ['Faz payı (K = 4, f = 19,6 Hz)', `${n(180 - 3 * deg(Math.atan(wc5)), 1)}°`, '27,1°'],
        ['Salınım frekansı (R1 = 22 kΩ, K = 10)', u(fkr5, 1, 'Hz'), '21,9 Hz'],
        ['Çıkış (R1 = 22 kΩ, K = 8,5)', 'kararlı: K < K_kr', 'salınım büyümez, yalnızca küçük zorlanmış sinüs kalır'],
      ],
      errors: [
        'Süreç kazancını CH2’nin jeneratör genliğine oranı saymak → R_f değişince oran da değişir, süreç değişmiş gibi görünür → sürecin girişi CH1’deki u’dur; oranı CH2/CH1 olarak al.',
        'Faz farkını yarım periyottan büyük gecikmede ters yönde okumak → gecikme 260° yerine 100° gibi yorumlanır → düşük frekanstan başlayıp fazı sürekli izle.',
        'Jeneratör genliğini 1 V’ta bırakıp çevrimi kapatmak → çıkışta zorlanmış 10 Hz sinüs görülür ve kararsızlık sanılır → genliği 0,1 V’a indir ya da 0 yap.',
        'Kararsız çevrimde genliği K ile hesaplamaya çalışmak → sonuç ölçümle ilgisiz çıkar → sınırdan sonra genliği doyum belirler, doğrusal formül geçmez.',
      ],
      questions: [
        'K = 4’te faz payı kapalı çevrimin sönümü hakkında ne söyler?',
        `R1 = 22 kΩ iken kritik kazanç neden arttı? K = 8,5 için kazanç payı kaç dB’dir?`,
        'τ₁ çok büyütülürse (ör. 1 s) K_kr nereye gider? Bu yaklaşımın pratikteki adı nedir?',
        'Doyuma girmiş salınımın frekansı neden hesaplanan ω_kr’den biraz düşük çıkabilir?',
        'Çevrime 5 ms’lik saf gecikme eklenseydi kritik kazanç hangi yönde değişirdi?',
      ],
      answers: [
        'PM ≈ 27° düşüktür; kaba kural ζ ≈ PM/100 ile sönüm oranı ≈ 0,27 çıkar, yani adım cevabında belirgin aşım ve birkaç salınım beklenir. Tasarımda genellikle 45–60° hedeflenir.',
        `Kutuplar ayrılınca fazın −180°’ye indiği frekansta genlik daha çok zayıflamış olur. K_kr = ${n(kkr5, 2)}, kazanç payı 20·log(${n(kkr5, 2)}/8,5) ≈ ${n(20 * Math.log10(kkr5 / 8.5), 1)} dB: çok dar bir pay.`,
        `K_kr ≈ (1 + 0,02)(1/1 + 200) − 1 ≈ ${n((1 + 0.02) * (1 + 200) - 1, 0)} olur. Bir kutbu baskın yapıp çevrimi kararlı kılmaya baskın kutup kompanzasyonu denir; op-amp’ların iç kondansatörü bunu yapar.`,
        'Doyum tepeleri kırpar ve işaretin temel bileşeni için etkin kazancı düşürür; ayrıca kırpılmış dalganın harmonikleri fazı değiştirir. Etkin kazanç tam K_kr’ye inene kadar genlik artar.',
        'Küçülür. Gecikme genliği değiştirmeden fazı ω·5 ms kadar daha düşürür; −180° daha düşük frekansta, süreç kazancının büyük olduğu yerde oluşur.',
      ],
      extend: [
        'Frekansı 2, 5, 10, 20, 40 Hz yapıp süreç için Bode genlik ve faz eğrilerini çıkar; K = 4 ve K = 6 için payları eğriden oku.',
        'C2’yi 0,1 µF yapıp Routh formülüyle yeni K_kr’yi hesapla ve R_f’yi değiştirerek sınırı deneyle bul.',
        'R_i’ye paralel küçük bir kondansatörle faz ilerletme dene; hangi yönde pay kazandığını ölç.',
      ],
    },
    uses: [
      'Anahtarlamalı güç kaynağı tasarımında çevrim, ağ çözümleyiciyle açılıp faz payı ölçülür; dar pay, yük değişiminde çınlama demektir.',
      'Salon ses düzenindeki uğultu (akustik geri besleme), çevrim kazancının kritik değeri aşmasıdır.',
      'Drone ve gimbal PID ayarında kazanç, sürekli salınım başlayana kadar artırılıp geri çekilir (Ziegler–Nichols sınır yöntemi).',
      'Faz kaydırmalı RC osilatör, bu üç kademeli çevrimi bilerek kritik kazançta çalıştırır.',
    ],
    extend: [
      'Nyquist ölçütünü üç kutuplu sürece uygula; −1 noktasının çevrelenmesini K = 6 ve K = 10 için çiz.',
      'Tanımlayıcı fonksiyon yöntemiyle doyumlu çevrimin salınım genliğini öngör ve simülasyondaki genlikle karşılaştır.',
      'Saf gecikmeli süreçlerde Padé yaklaşımıyla Routh ölçütünün nasıl kullanılacağını araştır.',
    ],
  },
};

// ------------------------------------------------------------------ Seviye 28: sayısal elektronik

// 74HC çıkışı ≈ 40 Ω, seri direnç 330 Ω; V_f: kırmızı 1,9 V, yeşil 2,2 V, mavi 3,0 V (20 mA'deki değerler)
const RO = 40;
const iLed = (vf) => (5 - vf) / (330 + RO);
const vOut = (vf) => 5 - RO * iLed(vf);
const IPD = 5 / 10000; // açık bir DIP kolunun 10 kΩ pull-down akımı
const ICQ = 5 / 50000; // bir entegrenin boşta akımı (model)

const L28 = {
  'l28-toplayici': {
    lab: {
      aim: '74HC86, 74HC08 ve 74HC32 ile kurulu iki bitlik toplayıcıda elde yolunun etkisini, eldesi kopuk ve onarılmış halin toplamlarını karşılaştırarak göstermek; çıkış LED’lerinin ve kaynağın akımını hesapla doğrulamak.',
      theory: [
        'Bit 0 yarım toplayıcıdır: S₀ = A₀ ⊕ B₀, C₀ = A₀·B₀. Bit 1 tam toplayıcıdır: S₁ = A₁ ⊕ B₁ ⊕ C_gir, C = A₁·B₁ + C_gir·(A₁ ⊕ B₁).',
        'Elde girişi GND’ye bağlıyken C_gir hep 0’dır: C₀ = 1 olan her toplamda sonuç 2 eksik görünür, C₀ = 0 olan toplamlarda hata fark edilmez.',
        'Sonucun onluk değeri 4·C + 2·S₁ + S₀’dır; n bitlik iki sayının toplamı n + 1 bitle her zaman gösterilir.',
        'Mantık 1’deki LED akımı I ≈ (5 V − V_f)/(330 Ω + R_çıkış); 74HC çıkışının iç direnci yaklaşık 40 Ω’dur.',
        'Açık her DIP kolu, 10 kΩ’luk pull-down direncinden 0,5 mA geçirir; bu akım kaynağın toplam akımına eklenir.',
      ],
      design: [
        DHEAD,
        ['Pull-down R1–R4', '10 kΩ', 'Kol kapalıyken girişi 0 V’ta tutar; akım yarım miliamperdir'],
        ['LED direnci R5–R7', '330 Ω', `Kırmızı LED’de ≈ ${n(iLed(1.9) * 1e3, 1)} mA: 74HC çıkışının sınırının (25 mA) çok altında`],
        ['Kullanılmayan girişler', 'GND', 'Boşta kalan CMOS girişi belirsiz seviyede salınır'],
        ['Kapı sayısı', '3 XOR + 3 VE + 1 VEYA', 'Bir yarım + bir tam toplayıcı'],
      ],
      procedure: [
        'Kablolamaya dokunmadan DIP anahtarda A = 11, B = 01 yap (1., 2. ve 4. kol açık). LED’lerin gösterdiği sayıyı ve gerçek toplamı yan yana yaz.',
        'A ve B’nin 16 birleşiminden hangilerinde C₀ = 1 olduğunu kâğıtta işaretle; bu devrenin tam olarak hangi toplamlarda yanlış göstereceğini önceden listele.',
        'Listenden üç satırı uygulamada deneyerek öngörünü doğrula.',
        'Dersin onarım adımını uygula: elde girişindeki GND kablosunu kaldır, C₀’ı elde girişine bağla.',
        'A = 11, B = 01 ve A = 10, B = 11 toplamlarını yeniden oku.',
        'Kırmızı C LED’ini yakan bir toplamda LED’e tıklayıp akımını oku; ardından güç kaynağının akımını okuyup kolların, LED’in ve üç entegrenin akımlarının toplamıyla karşılaştır.',
        'Onarılmış devrede 16 birleşimin tamamını gezerek doğruluk tablosunu tamamla.',
      ],
      expected: [
        HEAD,
        ['Görünen toplam (A = 11, B = 01, elde kopuk)', n(3 + 1 - 2, 0), '2'],
        ['Toplam (A = 11, B = 01, elde bağlı)', n(3 + 1, 0), '4'],
        ['Toplam (A = 10, B = 11, elde bağlı)', n(2 + 3, 0), '5'],
        ['C LED’inin akımı', u(iLed(1.9) * 1e3, 2, 'mA'), '8,50 mA'],
        ['Kaynak akımı (A = 11, B = 01, elde bağlı)', u((3 * IPD + iLed(1.9) + 3 * ICQ) * 1e3, 1, 'mA'), '10,3 mA'],
      ],
      errors: [
        'Onarımda eski GND kablosunu silmeden C₀’ı bağlamak → C₀ = 1 olunca kapı çıkışı toprağa kısa devre olur, sonuç hâlâ yanlış ve kapı ısınır → önce siyah kabloyu sil, sonra yenisini çek.',
        'A₁ ile A₀ kollarını karıştırmak → 01 + 01 yerine 10 + 01 toplanır, sonuç “tutmaz” → not kâğıdındaki sıraya göre 1. kol A₁, 2. kol A₀’dır.',
        'Elde yolunda VEYA yerine ikinci VE çıkışını doğrudan LED’e bağlamak → A₁ = B₁ = 1 iken C yanmaz → iki elde kaynağı (A₁B₁ ve C_gir·(A₁ ⊕ B₁)) VEYA ile birleşmelidir.',
        'Kullanılmayan kapı girişlerini boşta bırakmak → gerçek devrede akım artar ve komşu çıkışlar titrer → boş girişleri GND’ye bağla.',
      ],
      questions: [
        'Eldesi kopuk devre 16 birleşimin kaçında yanlış sonuç verir?',
        'A = 11, B = 01 toplamında elde bağlanınca C neden 1 oldu? Bu örnekte C’yi hangi terim üretti?',
        'Aynı devreyi A − B yapacak hale getirmek için hangi iki değişiklik gerekir? A = 10, B = 01 için sonucu yaz.',
        'LED’ler sökülürse kaynak akımı A = 11, B = 01 için kaç miliampere iner?',
        'Bu yapıyı 8 bite genişletirsen hangi bit en geç kararlı hale gelir ve neden?',
      ],
      answers: [
        'Dördünde. C₀ = A₀·B₀ yalnızca A₀ = B₀ = 1 iken 1’dir; üst bitlerin dört birleşimi vardır: 1 + 1, 1 + 3, 3 + 1 ve 3 + 3.',
        'Bit 0’daki 1 + 1 elde üretti (C_gir = 1). A₁ ⊕ B₁ = 1 olduğundan bu elde geçti: C’yi C_gir·(A₁ ⊕ B₁) terimi 1 yaptı, A₁·B₁ ise 0’dı.',
        'B bitlerini tersle (XOR’un diğer ucuna 1 ver) ve bit 0’ın elde girişine 1 uygula; bunun için bit 0 da tam toplayıcı olmalıdır. 10 + 10 + 1 = 101: en üst elde atılır, sonuç 01 = 1.',
        `Yalnızca pull-down ve boşta akımları kalır: 3 · 0,5 mA + 3 · 0,1 mA = ${n((3 * IPD + 3 * ICQ) * 1e3, 1)} mA. Tüketimin büyük bölümünü LED yapar.`,
        'En yüksek değerlikli bit ve son elde. Elde her katta iki kapıdan geçerek ilerlediğinden gecikme bit sayısıyla doğrusal birikir.',
      ],
      extend: [
        'Bir 74HC86 daha ekleyip B girişlerini “topla/çıkar” anahtarıyla XOR’la; bit 0’ı da tam toplayıcıya çevirerek toplayıcı–çıkarıcı yap.',
        'Mantık analizörünü A₀, B₀, C₀ ve S₁’e bağla; kolları değiştirirken doğruluk tablosunu zaman diyagramı olarak kaydet.',
        'C, S₁ ve S₀’ı bir CD4511 ve 7 parçalı göstergeyle rakam olarak göster (en üst giriş 0).',
      ],
    },
    uses: [
      'İşlemci ALU’su: toplama, çıkarma, karşılaştırma ve adres hesabı aynı toplayıcıdan geçer.',
      'FPGA mantık hücrelerinde özel hızlı elde hatları bulunur; sayaç ve toplayıcılar bu hatlara yerleştirilir.',
      'Dijital terazi ve enerji sayaçlarında ardışık ölçümler donanımda biriktirilir (toplayıcı + yazmaç).',
      'Hata denetimi: sağlama toplamları (checksum) ikiye tümleyen toplamayla hesaplanır.',
    ],
    extend: [
      'Elde öngörülü toplayıcı için G ve P sinyallerini kur; dört bit için eldeleri iki kapı katında üret.',
      'İşaretli taşma bayrağını V = C_n ⊕ C_(n−1) olarak türet ve hangi toplamlarda işaretsiz eldeden farklı olduğunu göster.',
      'Toplayıcıyı Verilog ya da VHDL ile yaz; sentez aracının elde zincirini nasıl yerleştirdiğini incele.',
    ],
  },

  'l28-mux': {
    lab: {
      aim: 'Tek 74HC00 ile kurulan 2→1 çoklayıcının ve 74HC04 + 74HC08 ile kurulan 2→4 kod çözücünün doğruluk tablolarını çıkarmak; çıkış gerilimi ve akımlarını hesapla karşılaştırmak.',
      theory: [
        'Çoklayıcı Y = S̅·D₀ + S·D₁. De Morgan ile Y = NAND(NAND(S̅, D₀), NAND(S, D₁)) olur; S̅ da girişleri birleştirilmiş bir NAND’dir.',
        'Kod çözücünün çıkışları mintermlerdir: Y₀ = A̅₁A̅₀, Y₁ = A̅₁A₀, Y₂ = A₁A̅₀, Y₃ = A₁A₀. Her girişte bunlardan tam olarak biri 1’dir.',
        'S ile A₀ aynı DIP koludur (3. kol): seçme hattı değişince hem çoklayıcı hem kod çözücü yanıt verir.',
        'Mavi LED’in ileri gerilimi yaklaşık 3,0 V’tur; aynı 330 Ω dirençle akımı kırmızı ve yeşilden küçüktür. Çıkış gerilimi 5 V − R_çıkış·I kadar düşer.',
      ],
      design: [
        DHEAD,
        ['Y LED’i (mavi)', u(iLed(3) * 1e3, 1, 'mA'), '(5 V − 3,0 V)/(330 Ω + 40 Ω)'],
        ['Y₀ LED’i (yeşil)', u(iLed(2.2) * 1e3, 1, 'mA'), '(5 V − 2,2 V)/(330 Ω + 40 Ω)'],
        ['Kod çözücü kapıları', '2 DEĞİL + 4 VE', 'Her minterm için bir VE; evirme iki giriş için ortak'],
      ],
      procedure: [
        'Başlangıç durumunda (yalnız 1. kol açık) mavi Y LED’inin ve güç kaynağının akımını oku.',
        'Üç girişli (D₀, D₁, S) boş doğruluk tablosu çiz; sekiz satırı DIP anahtarla gezip Y’yi doldur.',
        'D₀ = D₁ = 1 iken S’yi aç ve kapat: çıkışın sabit kaldığını not et.',
        '3. ve 4. kolu birlikte aç (A₁A₀ = 11); yanan kod çözücü LED’inin numarasını ve kaç LED’in yandığını yaz.',
        'Y çıkışına bir voltmetre bağla (U1’in 4Y bacağı ile GND arası). LED’in yükü altında 5 V’tan ne kadar düştüğünü oku ve R_çıkış’ı hesapla.',
        'Kod çözücünün dört girişini sırayla uygula; 4 × 4’lük çıkış tablosunun köşegen biçiminde olduğunu göster.',
        'Mantık probunu U1’in 1Y, 2Y ve 3Y bacaklarında gezdirerek NAND–NAND yapısının ara değerlerini tabloya ekle.',
      ],
      expected: [
        HEAD,
        ['Y LED’inin akımı (mavi)', u(iLed(3) * 1e3, 2, 'mA'), '5,58 mA'],
        ['Kaynak akımı (D₀ = 1, diğer kollar kapalı)', u((IPD + iLed(3) + iLed(2.2) + 3 * ICQ) * 1e3, 1, 'mA'), '14,1 mA'],
        ['Y çıkışının gerilimi (LED yükünde)', u(vOut(3), 2, 'V'), '4,78 V'],
        ['Etkin kod çözücü çıkışı (A₁A₀ = 11)', '3', '3'],
        ['Aynı anda yanan kod çözücü LED’i (A₁A₀ = 11)', '1', '1'],
      ],
      errors: [
        'D₀ ile D₁’i yer değiştirmek → S = 0 iken çıkış D₁’i izler, tablo ters görünür → S̅ yolu D₀’ın kapısına (U1 2. kapı) gitmeli.',
        'Seçme ile kod çözücünün A₀’ının ortak olduğunu unutmak → S’yi değiştirince “istemeden” başka LED yanar → bu bir hata değildir, 3. kol iki devreye birden bağlıdır.',
        'NAND–NAND yerine son katta VE kullanmak → Y’nin bütün tablosu tersine döner → son kapı da NAND olmalı.',
        'Kod çözücü çıkışında iki LED’in yanması → A₁ ya da A₀’ın evirilmiş hattı yanlış VE’ye gitmiştir → her VE kapısının iki girişini minterm ifadesiyle karşılaştır.',
      ],
      questions: [
        'Veri girişlerine D₀ = B ve D₁ = B̅ bağlanırsa çoklayıcı hangi iki değişkenli fonksiyonu üretir?',
        'Gerçek 74HC00’da D₀ = D₁ = 1 iken S değişince çıkışta kısa bir 0 darbesi oluşabilir. Nedeni nedir, burada neden görünmez?',
        'Bu kod çözücü ve bir VEYA kapısıyla XOR fonksiyonunu nasıl kurarsın?',
        '74HC00 çıkışına mavi LED yerine kırmızı LED takılırsa çıkış gerilimi yükselir mi, düşer mi?',
        '16→1 çoklayıcıyı yalnızca 4→1 çoklayıcılarla kurmak için kaç tane gerekir?',
      ],
      answers: [
        'Y = S̅·B + S·B̅ = S ⊕ B: XOR. Çoklayıcı, veri girişlerine değişkenin kendisi ya da tersi verilerek iki değişkenli her fonksiyonu üretir.',
        'S̅ yolu bir kapı daha uzundur; S değişirken iki terim kısa süre birlikte 0 olabilir (statik tehlike). Simülatörde kapı gecikmesi modellenmediğinden darbe oluşmaz.',
        'XOR = Y₁ + Y₂: yalnız bir girişin 1 olduğu iki minterm VEYA’lanır.',
        `Biraz düşer. Kırmızı LED ${n(iLed(1.9) * 1e3, 1)} mA çeker; 40 Ω üzerindeki düşüm büyür ve çıkış ≈ ${n(vOut(1.9), 2)} V olur.`,
        'Beş tane: dördü 16 girişi dörderli gruplar halinde ikişer seçme hattıyla indirger, beşincisi kalan iki seçme hattıyla bu dört çıkıştan birini seçer.',
      ],
      extend: [
        'D₁’i DIP’ten ayırıp U2’nin boş bir eviricisiyle D₀’ın tersine bağla; aynı NAND çoklayıcıyla XOR kapısı elde ettiğini doğruluk tablosuyla göster.',
        'D₀ ve D₁’e iki sinyal jeneratörü (2 Hz ve 8 Hz kare dalga) ver; S ile hangi frekansın LED’e ulaştığını seç: zaman paylaşımlı iletimin çekirdeği.',
        'Kod çözücünün VE kapılarına üçüncü bir “etkin” girişi (EN) ekle; EN = 0 iken bütün çıkışların söndüğünü göster.',
      ],
    },
    uses: [
      'Mikrodenetleyicinin ADC’si: tek dönüştürücü, analog çoklayıcı ile sekiz pinden seçilen birine bağlanır.',
      'Bellek yongaları: adres bitleri satır ve sütun kod çözücülerinden geçerek tek bir hücreyi seçer.',
      'FPGA: her mantık hücresi, veri girişleri yapılandırma belleğinden gelen bir çoklayıcıdır (LUT).',
      'Çok haneli göstergeler ve tuş takımları: tarama hatları kod çözücüyle sürülür, böylece az pinle çok eleman yönetilir.',
    ],
    extend: [
      'Dört değişkenli bir fonksiyonu 8→1 çoklayıcı (74HC151) ile gerçekle; Shannon açılımını iki kez uygula.',
      'Statik tehlikeyi yok eden fazlalık terimini Karnaugh haritasında bul ve NAND devresine ekle.',
      '74HC138 kod çözücü ile bir mikroişlemci adres haritası (RAM, ROM, G/Ç) tasarla.',
    ],
  },

  'l28-mandal': {
    lab: {
      aim: 'NOR kapılı SR mandalın ve 74HC74 D flip-flop’un belleğini gözlemek; D = Q̅ bağlantısıyla flip-flop’un saati ikiye böldüğünü osiloskopta ölçmek.',
      theory: [
        'Çapraz bağlı iki NOR iki kararlı durumludur. Karakteristik denklem Q⁺ = S + R̅·Q; S = R = 1 girişi kullanılmaz.',
        'D flip-flop yalnız yükselen kenarda örnekler: Q⁺ = D. Kenarlar arasında D’deki değişim çıkışa geçmez.',
        'D = Q̅ bağlanırsa her kenarda Q⁺ = Q̅ olur (T flip-flop’un T = 1 hali): çıkış iki saat kenarında bir tur atar, f_Q = f_saat/2.',
        'Kenar aralıkları eşit olduğundan bölünmüş çıkışın görev oranı, saatin görev oranı ne olursa olsun %50’dir.',
        `Q = 1 iken çıkış, yeşil LED’i (5 V − V_f)/(330 Ω + R_çıkış) akımıyla sürer; R_çıkış ≈ 40 Ω yüzünden gerilimi 5 V’un biraz altına iner.`,
      ],
      design: [
        DHEAD,
        ['Saat (ek deney)', '10 Hz ; 0–5 V kare', 'Osiloskopta birkaç periyot görülecek kadar hızlı, LED’de titreme olarak seçilecek kadar yavaş'],
        ['CLR̅ ve PRE̅', '5 V', 'Etkin düşük girişler: boşta bırakılırsa flip-flop rastgele silinebilir'],
        ['LED akımı', u(iLed(2.2) * 1e3, 1, 'mA'), '330 Ω ile; mandal çıkışı aynı anda diğer NOR’un girişini de sürer'],
      ],
      procedure: [
        'Mandalı kur (S = 1), ardından S = 0 yap. Yeşil Q LED’inin akımını ve U1’in 1Y bacağının gerilimini voltmetreyle oku.',
        'R’yi bir kez aç-kapat; Q’nun 0’da kaldığını, yani son komutun hatırlandığını gör. Bu iki durumu zaman çizelgesine geçir.',
        'Alt devreye geç: U2’nin 1D bacağına gelen DIP kablosunu sök ve 1D’yi 1Q̅ (6. bacak) ile birleştir.',
        '1CLK bacağındaki DIP kablosunu da sök. Sinyal jeneratörü ekle: kare dalga, 10 Hz, genlik 2,5 V, DC kayma 2,5 V; çıkışı 1CLK’ya, GND’si devrenin GND’sine bağla.',
        'Osiloskop ekle: CH1 jeneratör çıkışı, CH2 1Q bacağı, GND ortak. Zaman tabanı 0,2 s/bölme.',
        'CH2’nin frekansını ve görev oranını ölç; CH2’nin yalnızca CH1’in yükselen kenarlarında değiştiğini işaretle.',
        'Jeneratörün görev oranını %20 yap; CH2’nin biçiminin değişmediğini kaydet.',
      ],
      expected: [
        HEAD,
        ['Q LED’inin akımı (Q = 1)', u(iLed(2.2) * 1e3, 2, 'mA'), '7,70 mA'],
        ['Q çıkışının gerilimi (LED yükünde)', u(vOut(2.2), 2, 'V'), '4,69 V'],
        ['Q_D frekansı (D = Q̅, saat 10 Hz)', u(10 / 2, 1, 'Hz'), '5,0 Hz'],
        ['Q_D görev oranı', pct(50, 0), '%50'],
        ['Saatin görev oranı %20 yapılınca', 'Q_D değişmez: yalnız yükselen kenar etkilidir', 'dalga biçimi aynı kalır'],
      ],
      errors: [
        'Çapraz kablolardan birini unutmak → Q tuş bırakılınca söner, devre bellek değil yalnızca evirici gibi davranır → 1Y–2B ve 2Y–1B bağlantılarının ikisi de olmalı.',
        'S = R = 1’den iki kolu aynı anda bırakmak → gerçek devrede hangi durumun kalacağı belirsizdir → önce birini, sonra diğerini 0 yap.',
        'CLR̅ ya da PRE̅’yi GND’ye bağlamak → Q sürekli 0 ya da 1’de kalır, saat etkisiz görünür → kullanılmayan etkin düşük girişler 5 V’a bağlanır.',
        'Jeneratörün GND’sini bağlamamak → saat seviyeleri tanımsız kalır, Q_D değişmez → bütün kaynakların GND’si ortak olmalı.',
      ],
      questions: [
        'D = Q̅ bağlantısı kapılı (seviye duyarlı) mandalla yapılsaydı ne olurdu?',
        'Elle basılan DIP kolu saat girişinde kullanıldığında gerçek devrede hangi sorun çıkar? Üstteki mandal bu soruna nasıl çare olur?',
        'İkinci flip-flop’u da D = Q̅ yapıp saatini birincinin Q̅’sinden alırsan 10 Hz’ten hangi frekans elde edilir?',
        'Q çıkışına aynı anda iki LED (ikisi de 330 Ω’lu yeşil) bağlanırsa çıkış gerilimi yaklaşık ne olur?',
      ],
      answers: [
        'Saat 1 olduğu sürece mandal saydamdır; Q değişince Q̅ ve dolayısıyla D değişir, çıkış kapı gecikmesi hızında salınır. Kenar tetikleme bu yarışı keser.',
        'Mekanik kontak birkaç milisaniye sıçrar ve tek basışta birçok kenar üretir. İki konumlu anahtarın uçları S ve R’ye bağlanırsa mandal ilk temasta kurulur, sıçramalarda durumunu korur.',
        'İkinci kat da ikiye böler: 10/4 = 2,5 Hz. Bu, dalgacık (ripple) sayıcının ilk iki katıdır.',
        `Toplam akım yaklaşık iki katına çıkar (≈ ${n((2 * 2.8) / (330 + 2 * RO) * 1e3, 1)} mA), 40 Ω üzerindeki düşüm büyür ve çıkış ≈ ${n(5 - (RO * 2 * 2.8) / (330 + 2 * RO), 2)} V’a iner; hâlâ geçerli bir mantık 1’dir.`,
      ],
      extend: [
        'U2’nin ikinci flip-flop’unu da D = Q̅ yapıp zincirle; iki LED’in 2 bitlik ikilik sayım yaptığını göster.',
        'S ve R’yi iki butona bağla; başlat/durdur mandalı yap ve bir MOSFET ile küçük bir motoru sür.',
        'Mantık analizöründe D, CLK ve Q’yu birlikte kaydet; D’yi rastgele değiştirip hangi değerlerin yakalandığını işaretle.',
      ],
    },
    uses: [
      'Makine başlat/durdur devreleri: kontaktörün mühürleme kontağı, SR mandalın elektromekanik karşılığıdır.',
      'Saat bölme: kuvars saatlerde 32.768 Hz, art arda 15 ikiye bölücüyle 1 Hz’e indirilir.',
      'Mikrodenetleyici girişlerinde iki flip-flop’lu eşzamanlayıcı, dış dünyadan gelen işareti saat alanına alır.',
      'SRAM hücresi: çapraz bağlı iki evirici, işlemci önbelleğinde milyonlarca kez tekrarlanır.',
    ],
    extend: [
      'JK ve T flip-flop’ları 74HC74 ve kapılarla kur; karakteristik denklemlerini karşılaştır.',
      'Kurulma ve tutma sürelerinden en yüksek saat frekansını hesapla; saat kaymasının etkisini ekle.',
      'Yarı kararlılık için ortalama hatasız çalışma süresi (MTBF) formülünü incele ve iki katlı eşzamanlayıcının kazancını hesapla.',
    ],
  },

  'l28-kaydirma': {
    lab: {
      aim: 'Dört D flip-flop’luk kaydırmalı yazmacı farklı geri beslemelerle sayıcıya çevirmek; çıkış frekansının saat frekansına ve geri besleme alınan kata nasıl bağlı olduğunu osiloskopta ölçmek.',
      theory: [
        'Bütün flip-flop’lar aynı saati alır ve Dᵢ = Qᵢ₋₁’dir: her yükselen kenarda veri bir kat ilerler; komşu iki kat arasındaki gecikme tam bir saat periyodudur.',
        'Son katın tersi başa verilirse (Johnson sayıcı) önce 1’ler dolar, sonra 0’lar: n kat için çevrim 2n saat sürer, f_Q = f_saat/(2n) ve görev oranı %50’dir.',
        'Geri besleme daha önceki bir kattan alınırsa etkin uzunluk o kata kadar olan kat sayısıdır; sonraki katlar aynı dalgayı gecikmeli tekrarlar.',
        'Son katın kendisi başa verilirse (halka sayıcı) çevrim n saat sürer; ama başlangıçta içeride en az bir 1 bulunmalıdır.',
      ],
      design: [
        DHEAD,
        ['Saat', '10 Hz', 'Osiloskopun 5 s’lik penceresine altıdan fazla çıkış periyodu sığar'],
        ['Johnson, 4 kat', u(10 / 8, 2, 'Hz'), 'f_saat/(2·4)'],
        ['Johnson, 3 kat (D₀ = Q̅₂)', u(10 / 6, 2, 'Hz'), 'f_saat/(2·3)'],
        ['Katlar arası kayma', '100 ms', '1/f_saat'],
      ],
      procedure: [
        'Saat jeneratörünü 10 Hz yap. Seri girişi (1. kol) kısa süre açıp kapat; tek bir “ışık grubunun” soldan sağa ilerleyip çıktığını izle.',
        'Dersteki Johnson bağlantısını kur (D₀ ← Q̅₃). 5–6 s bekle, CH2’den Q₃’ün frekansını ve görev oranını ölç.',
        'CH1’i saatten söküp Q₂’ye (U2 1Q, 5. bacak) bağla; Q₂ ile Q₃’ün yükselen kenarları arasındaki süreyi ölç.',
        'D₀’ın kablosunu Q̅₃’ten söküp Q̅₂’ye (U2 1Q̅, 6. bacak) bağla. LED deseninin nasıl değiştiğini yaz ve Q₃’ün yeni frekansını ölç.',
        'İki durum için LED’lerden geçen dizileri dörtlü bit grupları olarak kaydet, her birinin durum sayısını say.',
        'Saati 20 Hz yap; iki yapıda da frekansın orantılı değiştiğini göster.',
        'Son olarak D₀’ı doğrudan Q₃’e bağla (halka). Yazmaç boşken hiçbir LED’in yanmadığını gör ve nedenini açıkla.',
      ],
      expected: [
        HEAD,
        ['Q₃ frekansı (Johnson, saat 10 Hz)', u(10 / 8, 2, 'Hz'), '1,25 Hz'],
        ['Q₃ görev oranı (Johnson)', pct(50, 0), '%50'],
        ['Q₂ → Q₃ gecikmesi (saat 10 Hz)', u(1000 / 10, 0, 'ms'), '100 ms'],
        ['Q₃ frekansı (D₀ = Q̅₂, saat 10 Hz)', u(10 / 6, 2, 'Hz'), '1,67 Hz'],
        ['Halka bağlantı (D₀ = Q₃), yazmaç boş', 'hep 0000: sayım başlamaz', 'LED’ler sönük kalır'],
      ],
      errors: [
        'D₀’a Q̅₃ yerine Q₃ bağlamak → sayıcı hiç başlamaz, bütün LED’ler sönük kalır → Johnson için U2’nin 8. bacağı (2Q̅) kullanılır.',
        'DIP kablosunu sökmeden Q̅₃’ü bağlamak → pull-down ya da 5 V çıkışla çakışır, sayım bozulur ve anahtar açıkken kısa devre olur → önce eski kabloyu sil.',
        'Flip-flop’lardan birinin saatini bir önceki katın çıkışından almak → yazmaç kaymaz, dalgacık bölücü gibi sayar → dört saat ucu da aynı hatta olmalı.',
        'Frekansı yeni bağlantıdan hemen sonra okumak → ekranda eski dalga da bulunduğundan ortalama bir değer çıkar → 5 s’lik pencerenin yenilenmesini bekle.',
      ],
      questions: [
        'D₀ = Q̅₂ bağlantısında dördüncü katın işlevi nedir?',
        '12 V’luk iki fazlı bir adım motoru için birbirinden çeyrek periyot kaymış iki kare dalga gerekiyor. Johnson sayıcının hangi iki çıkışını kullanırsın?',
        'Johnson sayıcıda 0101 durumuna düşülürse sonraki dört durum nedir? Döngüye dönülür mü?',
        'Saat 10 Hz iken 8 katlı bir Johnson sayıcının çıkış frekansı ve kullanılmayan durum sayısı nedir?',
        'n bitlik veriyi seri göndermenin paralel göndermeye göre kazancı ve bedeli nedir?',
      ],
      answers: [
        'Yalnızca Q₂’yi bir saat geciktirir; sayım döngüsü ilk üç kattadır. Bu yüzden Q₃ de aynı frekanstadır.',
        'Periyot 8 saattir, çeyreği 2 saat eder: aralarında iki kat bulunan çıkışlar, ör. Q₀ ve Q₂ (ya da Q₁ ve Q₃).',
        '0101 → 0010 → 1001 → 0100 → 1010: geçerli döngüye (0000, 1000, 1100 …) dönülmez, sayıcı ikinci bir sekizli döngüde kalır. Bu yüzden açılışta sıfırlama gerekir.',
        'f = 10/16 = 0,625 Hz; 2⁸ = 256 durumun 16’sı kullanılır, 240’ı kullanılmaz.',
        'Kazanç: tek veri hattı ve bir saat yeter. Bedel: n saat süre. 74HC595 gibi yongalar bu değiş tokuşla üç pinden sekiz çıkış üretir.',
      ],
      extend: [
        'D₀’a Q₂ ile Q₃’ün XOR’unu (74HC86) bağla; seri girişle bir 1 yükleyip 15 durumlu sözde rastgele diziyi kaydet.',
        'CLR̅ uçlarını bir butona bağla ve kilitlenen halka sayıcıyı PRE̅ ile 1000’dan başlatan açılış devresi kur.',
        '74HC595 ile aynı işi Arduino’dan shiftOut komutuyla yap; ayrı parçalarla kurduğun yazmaçla pin sayısını karşılaştır.',
      ],
    },
    uses: [
      'LED tabela ve matris sürücüleri: 74HC595 zincirleri, üç hatla yüzlerce çıkışı besler.',
      'SPI haberleşmesi: her iki uçta birer kaydırmalı yazmaç bulunur ve bitler aynı saatle yer değiştirir.',
      'Üç fazlı eviricilerde altı adımlı sürme sırası, üç katlı Johnson sayıcının çıkışlarıdır.',
      'Test tezgâhları ve haberleşmede LFSR ile sözde rastgele bit dizisi üretilir.',
    ],
    extend: [
      'LFSR için ilkel polinomları araştır; 4 ve 8 bit için en uzun diziyi veren bağlantıları karşılaştır.',
      'CRC hesabının aslında geri beslemeli kaydırmalı yazmaç olduğunu göster (32.5 ile bağla).',
      'Johnson sayıcıyı kendini düzelten hale getiren kapı mantığını durum tablosundan türet.',
    ],
  },

  'l28-senkron': {
    lab: {
      aim: 'Mod-4 senkron sayıcıyı ve uyarma denklemleri değiştirilmiş mod-3 halini aynı 10 Hz saatle çalıştırmak; çıkış frekansı ve görev oranlarını durum dizisinden öngörüp ölçmek.',
      theory: [
        'Senkron devrede bütün flip-flop’lar aynı kenarda değişir. D flip-flop için uyarma girişi doğrudan sonraki durumdur: D = Q⁺.',
        'Mod-4 için D₀ = Q̅₀, D₁ = Q₁ ⊕ Q₀: durumlar 00 → 01 → 10 → 11 → 00.',
        'Bir çıkışın frekansı, saat frekansının tur başına gereken saat sayısına bölümüdür; görev oranı, o bitin 1 olduğu durum sayısının toplam durum sayısına oranıdır.',
        'Q₀ mod-4’te her saatte tersine döner ve iki saatte bir tur atar.',
        'Kullanılmayan durum (mod-3’te 11) için seçilen farketmez değerleri, o durumdan nereye gidileceğini belirler.',
      ],
      design: [
        DHEAD,
        ['Saat', '10 Hz', 'Kare dalga 0–5 V; 5 s’lik ekranda onlarca durum görülür'],
        ['Q₁ (mod-4)', u(10 / 4, 2, 'Hz'), 'f_saat/4, dört durumun ikisinde 1'],
        ['Q₁ (mod-3)', u(10 / 3, 2, 'Hz'), 'f_saat/3, üç durumun birinde 1'],
        ['Z çözücüsü', '1 NOR', 'Yalnız 00 durumunda 1: turun başladığı anı gösterir'],
      ],
      procedure: [
        'Saat jeneratörünü 10 Hz yap; mod-4 sayıcıda CH2’den Q₁’in frekansını ölç.',
        'CH2’yi Q₁’den söküp Q₀’a (U1 1Q, 5. bacak) bağla; frekansı yeniden ölç. İki frekansın oranını yorumla.',
        'Kâğıtta mod-3 için durum tablosunu ve iki Karnaugh haritasını çiz, uyarma denklemlerini kendin bul; sonra dersin 4. ve 5. adımlarındaki kablo değişikliğini yap.',
        'CH2’yi Q₁’e geri al, 5–6 s bekle; frekansı ve görev oranını ölç.',
        'Saati yavaşlat (1 Hz) ve LED’lerden durum dizisini yaz; Z LED’inin turun hangi durumunda yandığını işaretle.',
        'Durum diyagramını 11 durumunu da içerecek biçimde tamamla: yeni denklemlere 11’i koyup sonraki durumu hesapla.',
      ],
      expected: [
        HEAD,
        ['Q₁ frekansı (mod-4, saat 10 Hz)', u(10 / 4, 2, 'Hz'), '2,50 Hz'],
        ['Q₀ frekansı (mod-4, saat 10 Hz)', u(10 / 2, 2, 'Hz'), '5,00 Hz'],
        ['Q₁ frekansı (mod-3, saat 10 Hz)', u(10 / 3, 2, 'Hz'), '3,33 Hz'],
        ['Q₁ görev oranı (mod-3)', pct(100 / 3), '%33,3'],
      ],
      errors: [
        'Yalnız D₁’i değiştirip D₀’ı eski haliyle bırakmak → sayıcı 01 ↔ 10 arasında gidip gelir, frekans saatin yarısı çıkar → iki uyarma denklemi birlikte uygulanmalı.',
        'Q₁ ile Q₀’ı karıştırıp D₁’e Q̅₀ bağlamak → sayım sırası bozulur → 74HC74’te ilk flip-flop Q₀ (5. bacak), ikincisi Q₁’dir (9. bacak).',
        'Eski XOR kablosunu sökmeden Q₀’ı 2D’ye bağlamak → iki çıkış birbirine bağlanır, seviye belirsizleşir ve akım artar → her giriş yalnız bir çıkıştan sürülür.',
        'Ölçümü saatten (CH1) okumak → frekans mod’dan bağımsız 10 Hz görünür → mod, Q çıkışlarından (CH2) ölçülür.',
      ],
      questions: [
        'Mod-3 devrede sayıcı bir gürültüyle 11’e düşerse sonraki kenarda nereye gider?',
        'Mod-4’te Q₁’in görev oranı neden %50, mod-3’te neden değil?',
        'Aynı iki flip-flop’la 00 → 01 → 11 → 10 (Gray) sırasını sayan devrenin uyarma denklemleri nedir?',
        'Mod-3 yapısında hangi kapı gereksiz kalır ve bu neyi gösterir?',
        '10 Hz yerine 100 MHz saat kullanılsaydı bu devrenin çalışmasını hangi süreler sınırlardı?',
      ],
      answers: [
        'D₁ = Q₀ = 1 ve D₀ = (Q₁ + Q₀)̅ = 0 verir: 11 → 10 → 00. Sayıcı en çok iki kenarda döngüye döner, kendiliğinden toparlar.',
        'Mod-4’te Q₁ dört durumun ikisinde 1’dir; mod-3’te üç durumun yalnız birinde (10) 1’dir. Tek sayılı modlarda basit çıkışların görev oranı %50 olamaz.',
        'D₁ = Q₀ ve D₀ = Q̅₁. Bu, iki katlı Johnson sayıcıdır; tek bir adımda yalnız bir bit değiştiği için ek kapı gerekmez.',
        '74HC86 (XOR). Farketmez durumları kullanmak denklemi sadeleştirir: D₁ için kapıya hiç gerek kalmaz.',
        'Saat → Q gecikmesi, NOR kapısının gecikmesi ve kurulma süresinin toplamı saat periyodundan (10 ns) küçük olmalıdır; 74HC ailesinde bu toplam onlarca nanosaniye olduğundan devre çalışmaz.',
      ],
      extend: [
        'Gray sayıcıyı kur (D₁ = Q₀, D₀ = Q̅₁) ve mantık analizöründe her geçişte tek bitin değiştiğini göster.',
        'DIP anahtarla bir yön girişi (YUKARI/AŞAĞI) ekle; mod-4 için D₁ denklemini üç değişkenli Karnaugh haritasıyla yeniden türet.',
        'Mod-3 çıkışını ikinci bir 74HC74 ile ikiye bölerek mod-6 elde et ve görev oranının %50 olduğunu doğrula.',
      ],
    },
    uses: [
      'Trafik ışığı, asansör ve çamaşır makinesi denetimi: her çalışma aşaması bir durum, geçişler sensör ve zamanlayıcı koşuludur.',
      'Haberleşme alıcıları: başlangıç biti, veri, parite ve durma bitini izleyen denetleyici küçük bir durum makinesidir.',
      'Frekans sentezleyicileri: PLL geri besleme yolundaki bölücüler programlanabilir modlu senkron sayıcılardır.',
      'İşlemcinin denetim birimi, komut getir–çöz–yürüt aşamalarını senkron durum makinesiyle sürdürür.',
    ],
    extend: [
      '“1011” dizisini yakalayan Mealy ve Moore makinelerini tasarla; durum sayılarını karşılaştır.',
      'Durum indirgemeyi eşdeğerlik (gerektirme) tablosuyla uygula; bire-bir (one-hot) kodlamayla flip-flop–kapı değiş tokuşunu incele.',
      'Mod-3 sayıcıyı donanım tanımlama diliyle yaz ve sentez sonucunu elle bulduğun denklemlerle karşılaştır.',
    ],
  },
};

// ------------------------------------------------------------------ Seviye 29: devre teorisi 2, ileri konular

// 29.1: a düğümündeki iletkenlik; op-amp çıkışı −K·v_a, K = R_f/R_g
const gth = (rf) => 1 / 2000 + 1 / 10000 + (1 + rf / 10000) / 5000;
// 29.2: birinci katta R_c = 1 kΩ, ikinci katta 3 kΩ
const tNet = (ra, rb, rc) => ({ A: 1 + ra / rc, B: ra + rb + (ra * rb) / rc, C: 1 / rc, D: 1 + rb / rc });
const TA = tNet(1000, 2000, 1000);
const TB = tNet(1000, 2000, 3000);
const A29 = TA.A * TB.A + TA.B * TB.C;
// 29.3: V_f = 5/√2; iletkenliklerle (mS) fazör toplamı
const VF = 5 / Math.SQRT2;
const nPh = (ga, gb, gc) => Math.hypot(ga - (gb + gc) / 2, ((gc - gb) * Math.sqrt(3)) / 2);
// 29.4: n = 0,1 → L₂ = n²·L₁, M = n·L₁
const W50 = 2 * Math.PI * 50;
const [LP, NT] = [2, 0.1];
const LS = NT * NT * LP;
const MT = NT * LP;
const RSER = 10.7;
const iSer = (l) => 12 / Math.hypot(RSER, W50 * l);
// 29.5: çentik; X = ωL − 1/(ωC)
const notch = (f, R, C, L = 1, r = 10) => {
  const x = 2 * Math.PI * f * L - 1 / (2 * Math.PI * f * C);
  return Math.hypot(r, x) / Math.hypot(R + r, x);
};
const fRes = (L, C) => 1 / (2 * Math.PI * Math.sqrt(L * C));
const Q29 = Math.sqrt(1 / 1e-5) / 110;

const L29 = {
  'l29-bagimli': {
    lab: {
      aim: 'Op-amp ile gerçeklenen bağımlı kaynaklı devrenin a–toprak uçlarındaki Thevenin eşdeğerini üç ayrı deneyle bulmak ve kazanç (R_f) değiştikçe eşdeğer direncin nasıl kaydığını ölçmek.',
      theory: [
        'Evirici op-amp a düğümünün gerilimini ölçüp çıkışında −K·v_a üretir (K = R_f/R_g). Bu, gerilim kontrollü gerilim kaynağıdır; değeri devredeki başka bir gerilime bağlıdır.',
        'a düğümü denklemi: (v_a − V_s)/R₁ + v_a/R_g + (v_a + K·v_a)/R₃ = 0. v_a’nın katsayısı Thevenin iletkenliğidir: G_th = 1/R₁ + 1/R_g + (1 + K)/R₃.',
        'R₃’ün iki ucundaki gerilim v_a değil (1 + K)·v_a olduğundan R₃, a düğümünden R₃/(1 + K) gibi görünür.',
        'Thevenin direnci iki yolla ölçülür: R_th = V_ad/I_kd ya da bağımsız kaynaklar sıfırlanıp R_th = V_t/I_t. Bağımlı kaynak hiçbir zaman sıfırlanmaz.',
        'Kısa devrede v_a = 0 olur; bağımlı kaynak da sıfıra iner ve I_kd = V_s/R₁ yalnız bağımsız koldan gelir.',
      ],
      design: [
        DHEAD,
        ['G_th (R_f = 20 kΩ)', u(gth(20000) * 1e3, 2, 'mS'), '0,5 + 0,1 + 3/5 mS (K = 2)'],
        ['G_th (R_f = 30 kΩ)', u(gth(30000) * 1e3, 2, 'mS'), '0,5 + 0,1 + 4/5 mS (K = 3)'],
        ['Besleme ±12 V', '±12 V', 'Op-amp çıkışı −K·v_a birkaç voltta kalır; doyuma girmez'],
        ['Test kaynağı', '1 V', 'R_th = 1 V/I_t: akımın tersi doğrudan direnci verir'],
      ],
      procedure: [
        'İki anahtar açıkken R_f’yi 20 kΩ yap; V_a voltmetresinden açık devre gerilimini oku.',
        'V_s’yi 6 V yap ve “Kısa devre” anahtarını kapat. I_kd’yi oku; V_ad’nin de iki katına çıkacağını düşünerek R_th = V_ad/I_kd hesapla.',
        '“Kısa devre” anahtarını aç, V_s’yi 0 V yap, sonra “Test” anahtarını kapat. I_t’yi oku ve ikinci yoldan R_th’yi bul.',
        'R_f’yi 30 kΩ yap; I_t’nin yeni değerinden R_th’yi hesapla.',
        'Aynı ölçümü R_f = 1 Ω gibi çok küçük bir dirençle (K ≈ 0) tekrarla; bu durumda R₃’ün sanki toprağa bağlı gibi davrandığını göster.',
        'Ölçtüğün noktaları G_th–K grafiğine yerleştir; doğrunun eğiminin 1/R₃ olduğunu doğrula.',
        'Deneyi bitirirken “Test” anahtarını aç, V_s’yi 3 V’a geri al.',
      ],
      expected: [
        HEAD,
        ['V_ad (R_f = 20 kΩ, V_s = 3 V)', u(3 / 2000 / gth(20000), 2, 'V'), '1,25 V'],
        ['I_kd (R_f = 20 kΩ, V_s = 6 V)', u((6 / 2000) * 1e3, 2, 'mA'), '3,00 mA'],
        ['I_t (R_f = 20 kΩ, V_t = 1 V)', u(gth(20000) * 1e3, 2, 'mA'), '1,20 mA'],
        ['R_th = V_t/I_t (R_f = 30 kΩ)', u(1 / gth(30000), 0, 'Ω'), '714 Ω'],
      ],
      errors: [
        'V_s’yi sıfırlarken op-amp beslemesini de kapatmak → bağımlı kaynak yok olur, ölçülen direnç büyük çıkar → yalnız bağımsız işaret kaynağı (V_s) sıfırlanır.',
        '“Kısa devre” ile “Test” anahtarını birlikte kapatmak → 1 V’luk test kaynağı kısa devre olur, I_t amperler düzeyine fırlar → önce birini aç, sonra ötekini kapat.',
        'R₁, R_g ve R₃’ü doğrudan paralel saymak → hesap ölçümden büyük çıkar → R₃’ün diğer ucu toprakta değil, −K·v_a’dadır.',
        'V_s = 0 V yerine V_s kaynağını sökmek → R₁’in ucu boşta kalır ve R_th’den çıkar → gerilim kaynağını sıfırlamak kısa devre etmektir.',
      ],
      questions: [
        'V_s iki katına çıkınca V_ad, I_kd ve R_th nasıl değişir?',
        'R_f = 30 kΩ iken a–toprak arasına 714 Ω’luk bir yük bağlanırsa (V_s = 3 V) yük gerilimi kaç volt olur?',
        'Op-amp evirmeyen bağlanıp çıkışı +K·v_a olsaydı (K = 2) R₃ a düğümünden nasıl görünürdü?',
        'Bağımsız kaynağı olmayan bir devrede V_ad/I_kd yöntemi neden işe yaramaz?',
        'Bu deneydeki “R₃/(1 + K)” etkisinin elektronikteki adı nedir?',
      ],
      answers: [
        'V_ad ve I_kd iki katına çıkar, R_th değişmez: Thevenin direnci kaynak değerine değil, devrenin yapısına ve kazanca bağlıdır.',
        `V_ad = V_s/(R₁·G_th), G_th = ${n(gth(30000) * 1e3, 1)} mS → V_ad ≈ ${n(1.5 / (gth(30000) * 1e3), 2)} V. Yük R_th’ye eşit olduğundan gerilim yarıya iner: ≈ ${n(1.5 / (gth(30000) * 1e3) / 2, 2)} V.`,
        'Akım (v_a − 2v_a)/R₃ = −v_a/R₃ olur: R₃, −5 kΩ gibi negatif bir direnç görünür ve G_th küçülür. Negatif iletkenlik öbürlerini geçerse devre kararsızlaşır.',
        'İkisi de sıfır çıkar, 0/0 belirsizdir. Böyle devrede tek yol, uçlara test kaynağı bağlayıp V_t/I_t oranını almaktır.',
        'Miller etkisi: bir evirici yükseltecin girişi ile çıkışı arasındaki eleman, girişten 1 + K kat büyük bir iletkenlik (ya da kapasite) gibi görünür.',
      ],
      extend: [
        'R₃ yerine 1 µF kondansatör koyup V_s’yi sinüs jeneratörüyle değiştir; girişten görülen etkin kapasiteyi ölçerek Miller etkisini kondansatörde göster.',
        'Op-amp’ı evirmeyen yükselteç olarak yeniden bağla ve R₃’ün negatif dirence dönüştüğünü test kaynağıyla göster (kazancı küçük tut).',
        'a–toprak arasına potansiyometre bağla; en büyük güç aktarımının R_th’de olduğunu iki farklı R_f için doğrula.',
      ],
    },
    uses: [
      'Transistör ve MOSFET küçük işaret modelleri bağımlı akım kaynağı içerir; yükselteçlerin giriş/çıkış dirençleri test kaynağıyla bulunur.',
      'Geniş bantlı yükselteç tasarımında Miller kapasitesi bant genişliğini belirler; kaskod devre bu etkiyi azaltmak için kullanılır.',
      'Gerilim regülatörlerinin çok küçük çıkış direnci, geri beslemenin eşdeğer direnci küçültmesinin sonucudur.',
      'Etkin empedans sentezi: mikrofon ve sensör arayüzlerinde istenen giriş direnci op-amp ile “üretilir”.',
    ],
    extend: [
      'Bağımlı kaynaklı devrelerde düğüm ve çevre çözümlemesinin matris biçimini (SPICE’taki değiştirilmiş düğüm analizi) incele.',
      'Blackman empedans formülünü öğren; geri beslemeli bir yükseltecin giriş ve çıkış direncini tek adımda hesapla.',
      'Jiratör devresiyle op-amp, direnç ve kondansatörden bobin elde etmeyi aynı test kaynağı yöntemiyle çözümle.',
    ],
  },

  'l29-ikikapili': {
    lab: {
      aim: 'R_c = 1 kΩ yapılmış T ağının z, h ve ABCD parametrelerini açık ve kısa devre deneylerinden çıkarmak; farklı iki katın kaskad bağlantısında çıkış gerilimini matris çarpımıyla öngörmek.',
      theory: [
        'z parametreleri açık devre deneyinden: z₁₁ = V₁/I₁ ve z₂₁ = V₂/I₁ (I₂ = 0). T ağında z₁₁ = R_a + R_c, z₂₂ = R_b + R_c, z₁₂ = z₂₁ = R_c.',
        'h parametreleri kısa devre deneyinden: h₁₁ = V₁/I₁, h₂₁ = I₂/I₁ (V₂ = 0). Akımlar devreye giren yönde pozitif sayılır.',
        'İletim parametreleri: V₁ = A·V₂ − B·I₂, I₁ = C·V₂ − D·I₂. T ağında A = 1 + R_a/R_c, B = R_a + R_b + R_aR_b/R_c, C = 1/R_c, D = 1 + R_b/R_c.',
        'Karşılıklı devrelerde AD − BC = 1’dir; ölçülen dört sayı bu eşitlikle denetlenir.',
        'Kaskadda matrisler çarpılır: A_top = A₁A₂ + B₁C₂. İkinci terim, ikinci katın birinciyi yüklemesini içerir.',
      ],
      design: [
        DHEAD,
        ['1. kat A ; B', `${n(TA.A, 0)} ; ${n(TA.B / 1000, 0)} kΩ`, 'R_a = 1 kΩ, R_b = 2 kΩ, R_c = 1 kΩ'],
        ['2. kat A ; C', `${n(TB.A, 3)} ; ${n(TB.C * 1e3, 3)} mS`, 'R_c2 = 3 kΩ (değiştirilmez)'],
        ['A_top', n(A29, 3), 'A₁A₂ + B₁C₂'],
        ['AD − BC (1. kat)', n(TA.A * TA.D - TA.B * TA.C, 0), 'Karşılıklılık denetimi'],
      ],
      procedure: [
        'R_c’yi 1 kΩ yap; iki anahtar açıkken I₁ ve V₂’yi oku. z₁₁ ve z₂₁’i hesapla.',
        'Aynı okumalardan A = V₁/V₂ ve C = I₁/V₂’yi çıkar.',
        '“Kısa devre” anahtarını kapat; I₁ ve |I₂|’yi oku. h₁₁, h₂₁ (işaretiyle), B ve D’yi bul.',
        'AD − BC çarpım farkını hesapla. 1’den sapıyorsa hangi okumanın hatalı olduğunu ara.',
        '“Kısa devre”yi aç, “Kaskad”ı kapat. V₃’ü ölçmeden önce A_top’tan öngör, sonra voltmetreyle karşılaştır.',
        'V₂’nin kaskad bağlanınca neden düştüğünü, ikinci katın giriş direncini kullanarak hesapla.',
        'Yükleme etkisini azaltmak için ikinci katın dirençlerini 10 kat büyüt (10 kΩ, 20 kΩ, 30 kΩ) ve V₃’ün A₁A₂ çarpımına yaklaştığını göster.',
      ],
      expected: [
        HEAD,
        ['I₁ (kapı 2 açık)', u(12 / 2, 2, 'mA'), '6,00 mA'],
        ['V₂ (kapı 2 açık)', u(12 / TA.A, 2, 'V'), '6,00 V'],
        ['|I₂| (kapı 2 kısa devre)', u((12 / TA.B) * 1e3, 2, 'mA'), '2,40 mA'],
        ['V₃ (kaskad, R_c2 = 3 kΩ)', u(12 / A29, 2, 'V'), '2,77 V'],
      ],
      errors: [
        'I₂’yi devreden çıkan yönde pozitif alıp formüle öylece koymak → h₂₁ artı çıkar, AD − BC = 1 tutmaz → tanımda iki akım da devreye girer; ampermetrenin yönüne dikkat et.',
        'Kısa devre anahtarı kapalıyken kaskadı da kapatmak → V₃ = 0 okunur → iki deney ayrı ayrı yapılır.',
        'Kaskadda A₁·A₂ ile yetinmek → öngörülen V₃ ölçülenden büyük çıkar → B₁C₂ terimi yüklemeyi temsil eder ve atlanamaz.',
        'z parametresi için kapı 2’yi kısa devre etmek → ölçülen, z₁₁ değil h₁₁’dir → z açık devre, y ve h₁₁ kısa devre deneyidir.',
      ],
      questions: [
        'R_c 3 kΩ’dan 1 kΩ’a inince A neden büyüdü? Zayıflatma desibel olarak nedir?',
        'Bu T ağı kapı 2’den beslenseydi (I₂ girişi, kapı 1 açık) V₁/I₂ oranı kaç olurdu?',
        'Kapı 2’ye 2 kΩ’luk bir yük bağlanırsa V₂ kaç volt olur? ABCD ile hesapla.',
        'İki özdeş kat paralel bağlanmak istense hangi parametre takımı toplanır?',
        'h₂₁ bir transistörde yaklaşık 200, burada ise 1’den küçük. Bu fark ne anlatır?',
      ],
      answers: [
        `A = 1 + R_a/R_c olduğundan enine kol küçüldükçe zayıflatma artar: A = ${n(TA.A, 0)}, 20·log 2 ≈ ${n(20 * Math.log10(2), 1)} dB.`,
        'z₁₂ = R_c = 1 kΩ. Pasif ve doğrusal ağlarda z₁₂ = z₂₁’dir (karşılıklılık): kaynak ile ölçü aleti yer değiştirince aktarım direnci aynı kalır.',
        `V₁ = A·V₂ + B·V₂/R_y → V₂ = 12/(${n(TA.A, 0)} + 5/2) = ${n(12 / (TA.A + TA.B / 2000), 2)} V. Aynı sonuç Thevenin ile de çıkar: 6 V ve 2,5 kΩ.`,
        'y parametreleri: kapı gerilimleri ortak, akımlar toplanır. Seri bağlantıda z, kaskadda ABCD kullanılır.',
        'Pasif ağ akımı yalnız böler. Transistörde h₂₁ = β, bağımlı akım kaynağını temsil eder; enerjiyi beslemeden alarak akımı yükseltir.',
      ],
      extend: [
        'T ağını, aynı ABCD parametrelerini veren π ağına (yıldız–üçgen dönüşümü) çevirip ayrı kur; iki kutunun dışarıdan ayırt edilemediğini göster.',
        'R_c yerine kondansatör koyup kaynağı sinüs jeneratörüyle değiştir; A(jω)’yı üç frekansta ölçerek parametrelerin karmaşık hale geldiğini gör.',
        'Giriş ve çıkış direnci 1 kΩ, zayıflatması 6 dB olan simetrik bir T zayıflatıcı tasarla ve uygulamada doğrula.',
      ],
    },
    uses: [
      'Enerji iletim hatları ABCD sabitleriyle modellenir; hat başı ve sonu gerilimleri bu matrisle hesaplanır.',
      'Radyo frekansında ağ çözümleyici, aynı düşüncenin yansıma dalgalarına uyarlanmış biçimi olan S parametrelerini ölçer.',
      'Transistör veri sayfalarındaki h_fe, h parametrelerinden h₂₁’in kendisidir.',
      'Ses ve ölçü aletlerindeki kademeli zayıflatıcılar art arda bağlanan T ya da π ağlarıdır.',
    ],
    extend: [
      'z, y, h ve ABCD takımları arasındaki dönüşüm formüllerini türet; z takımının var olmadığı bir devre örneği bul.',
      'Karakteristik (imaj) empedans kavramını incele: sonsuz sayıda özdeş kat bağlandığında giriş direnci ne olur?',
      'S parametrelerine geçiş yapıp 50 Ω’luk sistemde bir zayıflatıcının S₂₁’ini hesapla.',
    ],
  },

  'l29-ucfaz': {
    lab: {
      aim: 'Üç fazlı yıldız yükte nötr akımının ve nötr koptuğunda faz gerilimlerinin yük dağılımına bağlılığını, farklı direnç birleşimleri için fazör hesabıyla öngörüp ölçmek.',
      safety: [
        'Bu deney 5 V tepe değerli model kaynakla yapılır. Aynı bağıntılar 230/400 V şebekede de geçerlidir; şebeke panosunda ölçüm ve bağlantı yalnızca yetkili elektrikçi tarafından, enerji kesilip doğrulandıktan sonra yapılır.',
        'Gerçek tesisatta nötr iletkenine sigorta ya da tek kutuplu anahtar konmaz: nötrün kopması hafif yüklü fazlarda tehlikeli gerilim yükselmesine yol açar.',
      ],
      theory: [
        'Dengeli kaynakta üç faz gerilimi eşit genlikli ve 120° aralıklıdır; fazör toplamları sıfırdır. Hat gerilimi V_h = √3·V_f.',
        'Nötr bağlıyken her yük kendi faz gerilimini görür: I_N = V_f·(G_A∠0° + G_B∠−120° + G_C∠120°). Yalnız fark akımı nötrden döner.',
        'B ve C eşitse bu ifade I_N = V_f·|G_A − G_B| olur: üçüncü fazın farkı kadar.',
        'Nötr koparsa yıldız noktası kayar (Millman): V_N′N = Σ(G·V)/ΣG. İletkenliği küçük (hafif yüklü) fazın gerilimi yükselir.',
        'Devrede fazlar op-amp’lı tüm geçiren katlarla üretilir; her kat genliği değiştirmeden 120° geciktirir.',
      ],
      design: [
        DHEAD,
        ['V_f', u(VF, 2, 'V'), '5 V tepe/√2'],
        ['Σ fazör (0,5 ; 1 ; 1 mS)', u(nPh(0.5, 1, 1), 2, 'mS'), 'R_A = 2 kΩ: B ve C dengeli çiftin A’ya göre fazlası'],
        ['Σ fazör (2 ; 0,5 ; 1 mS)', u(nPh(2, 0.5, 1), 3, 'mS'), 'Üç yük de farklı: karmaşık toplam gerekir'],
        ['Nötr şöntü', '1 Ω', '1 mV = 1 mA okunur; yük dirençlerinin yanında ihmal edilir'],
      ],
      procedure: [
        'Nötr anahtarı kapalıyken R_A’yı 2 kΩ yap; I_N multimetresini oku (1 mV = 1 mA).',
        'Bu akımı fazör diyagramında göster: I_B + I_C ile I_A’yı ayrı ayrı çiz.',
        '“Nötr” anahtarını aç. V_AN′ multimetresinin yükseldiğini kaydet; Millman formülüyle beklenen değeri hesapla.',
        'Anahtarı kapat. R_A = 500 Ω, R_B = 2 kΩ, R_C = 1 kΩ yap; nötr akımını önce fazörle hesapla, sonra ölç.',
        'R_B ile R_C’yi yer değiştir (R_B = 1 kΩ, R_C = 2 kΩ). Akımın büyüklüğünün değişmediğini, yalnızca açısının değiştiğini tartış.',
        'Jeneratör genliğini 4 V yap; V_AB ve V_AN′ okumalarının oranının korunduğunu göster.',
        'Üç yükü yeniden 1 kΩ yap ve “Nötr” anahtarını açıp kapat; dengeli yükte okumaların değişmediğini doğrula.',
      ],
      expected: [
        HEAD,
        ['I_N (R_A = 2 kΩ, nötr bağlı)', u(VF * nPh(0.5, 1, 1), 2, 'mA'), '1,73 mA'],
        ['V_AN′ (R_A = 2 kΩ, nötr kopuk)', u(VF * (1 - (0.5 - 1) / 2.5), 2, 'V'), '4,22 V'],
        ['I_N (500 Ω, 2 kΩ, 1 kΩ)', u(VF * nPh(2, 0.5, 1), 2, 'mA'), '4,70 mA'],
        ['V_AB (jeneratör genliği 4 V)', u((4 / Math.SQRT2) * Math.sqrt(3), 2, 'V'), '4,91 V'],
      ],
      errors: [
        'Nötr akımını I_A + I_B + I_C büyüklüklerini toplayarak bulmak → sonuç birkaç kat büyük çıkar → akımlar 120° aralıklıdır, fazör toplamı alınır.',
        'Multimetreyi DC kademesine almak → üç fazda da ≈ 0 V okunur → sinüs için AC (RMS) kademesi gerekir.',
        'Şönt gerilimini voltmetreden doğrudan amper saymak → 1,7 mV, “1,7 A” sanılır → I = V/1 Ω, yani mV değeri mA’dir.',
        'Nötr kopukken Millman’da dirençleri ağırlık almak → yıldız noktası ters yöne kayar → ağırlıklar iletkenliktir (1/R).',
      ],
      questions: [
        'R_A = 2 kΩ iken nötr koparsa B ve C fazlarının yük gerilimleri yaklaşık kaç volt olur?',
        'Bir apartmanda nötr kopunca neden bazı dairelerin cihazları yanar, bazılarınınki az çalışır?',
        'Aynı üç direnç üçgen bağlansaydı hat akımı yıldıza göre nasıl değişirdi?',
        'Üç faza dengeli dağıtılmış LED sürücüleri ve bilgisayar güç kaynaklarında nötr akımı neden yine de sıfır olmayabilir?',
        'R_B ile R_C yer değiştirince nötr akımının büyüklüğü neden aynı kalır?',
      ],
      answers: [
        `V_N′N = −0,2·V_f (A fazı doğrultusunda). V_BN′ = |−0,5 + 0,2 ∓ j0,866|·V_f = ${n(Math.hypot(0.3, Math.sqrt(3) / 2), 3)}·V_f ≈ ${n(VF * Math.hypot(0.3, Math.sqrt(3) / 2), 2)} V: ağır yüklü iki faz bir miktar düşer.`,
        'Yıldız noktası ağır yüklü faza doğru kayar. Az yük çeken dairelerin fazında gerilim 230 V’un çok üstüne çıkar, çok yük çekenlerinkinde düşer.',
        'Her direnç √3 kat büyük gerilim görür, akımı √3 kat artar; hat akımı ayrıca √3 ile çarpılır. Sonuçta hat akımı ve güç üç katına çıkar.',
        'Bu yükler sinüs değil darbe biçimli akım çeker. 3. ve 3’ün katı harmonikler üç fazda aynı fazdadır; birbirini götürmek yerine nötrde toplanır.',
        'Fazör toplamı gerçel eksene göre aynalanır: gerçel kısım aynı, sanal kısım ters işaretli olur; büyüklük değişmez.',
      ],
      extend: [
        'Yükleri üçgen bağla (R_A: A–B, R_B: B–C, R_C: C–A) ve hat akımını ampermetreyle ölçüp yıldızla karşılaştır.',
        'R_C’ye seri bir kondansatör ekle; dirençler eşit olsa bile nötr akımının oluştuğunu göster.',
        'Osiloskopun iki kanalıyla V_AN′ ve V_BN′’yi izleyip nötr açılınca faz farkının da 120°’den saptığını ölç.',
      ],
    },
    uses: [
      'Bina panolarında tek fazlı yükler üç faza dengeli dağıtılır; amaç nötr akımını ve gerilim kaymasını küçültmektir.',
      'Asenkron motorlar üç telle, nötrsüz beslenir; dengeli yükte nötr akımı olmadığı için iletken tasarrufu sağlanır.',
      'Enerji iletim hatları üç iletkenlidir: aynı güç, tek faza göre daha az bakırla taşınır.',
      'Faz koruma ve gerilim izleme röleleri, nötr kopması ve faz dengesizliğini algılayıp yükü ayırır.',
    ],
    extend: [
      'Simetrili bileşenler yöntemini öğren; dengesiz üçlüyü doğru, ters ve sıfır bileşenlere ayır, nötr akımının 3·I₀ olduğunu göster.',
      'İki wattmetre yöntemiyle üç telli sistemde toplam gücü ve güç katsayısını hesapla.',
      'Harmonikli yüklerde nötr iletkeni kesitinin nasıl seçildiğini araştır.',
    ],
  },

  'l29-baglasim': {
    lab: {
      aim: '10:1 oranlı trafonun sargılarını seri yardımlaşan ve karşıt bağlayarak eşdeğer endüktansları ölçmek; karşılıklı endüktans M’yi iki bağımsız deneyden bulup karşılaştırmak.',
      safety: [
        'Deney 12 V kaynakla yapılır; kaynağı 230 V’a çevirme. Gerçek trafoda sargı uçlarını şebekeye bağlamak öldürücüdür ve yalnız yetkili kişilerce yapılır.',
        'Karşıt seri bağlantıda eşdeğer endüktans çok küçülebilir ve akım büyür: gerçek devrede sigorta ya da akım sınırlı kaynak kullan.',
      ],
      theory: [
        'Bağlaşımlı bobinler: V₁ = jωL₁I₁ + jωM·I₂, V₂ = jωM·I₁ + jωL₂I₂. Akımların ikisi de noktalı uçtan giriyorsa M’li terimler artıdır.',
        'Sekonder açıkken I₂ = 0: V₂ = ωM·I₁; buradan M doğrudan ölçülür.',
        'Seri bağlantıda L = L₁ + L₂ ± 2M. İki ölçümün farkı M’yi verir: M = (L_yard − L_karşıt)/4.',
        'Simülatörün trafo modelinde primer mıknatıslanma endüktansı L₁ = 2 H, bağlaşım k = 1’dir; sarım oranı n için L₂ = n²·L₁, M = n·L₁.',
        'Akım I = V/√(R² + (ωL)²); R ≈ 10,7 Ω (şönt + sargı dirençleri) endüktif reaktansın yanında küçüktür.',
      ],
      design: [
        DHEAD,
        ['Sarım oranı', '10:1 (n = 0,1)', 'Dersteki 2:1 yerine; Özellikler listesindeki hazır seçenek'],
        ['L₂ ; M', `${n(LS, 2)} H ; ${n(MT, 1)} H`, 'n²·L₁ ; n·L₁'],
        ['L yardımlaşan ; karşıt', `${n(LP + LS + 2 * MT, 2)} H ; ${n(LP + LS - 2 * MT, 2)} H`, 'L₁ + L₂ ± 2M'],
        ['Şönt', '10 Ω', 'I = V/10 Ω; reaktansların en küçüğünden bile çok daha küçük'],
      ],
      procedure: [
        'Trafoya tıkla, sarım oranını 10:1 yap. Anahtarlar S_a = A, S_b = B konumunda (sekonder açık) kalsın.',
        'V₂’yi ve şönt gerilimini oku; I₁ = V/10 Ω ve M = V₂/(ω·I₁) hesapla.',
        'S_b’yi A konumuna al (yardımlaşan). Akımı oku, L_yard = 12 V/(ω·I) hesapla.',
        'S_a ve S_b’yi B konumuna al (karşıt). Akımı oku, L_karşıt’ı hesapla.',
        'M = (L_yard − L_karşıt)/4 formülüyle ikinci kez M’yi bul ve ilk sonuçla karşılaştır.',
        'L₁ + L₂ = (L_yard + L_karşıt)/2 eşitliğini kullanarak L₂’yi hesapla; k = M/√(L₁L₂) değerini bul.',
        'Sargıların nokta işaretleri silinmiş olsaydı bu iki akım ölçümüyle hangi ucun noktalı olduğunu nasıl bulacağını adım adım yaz.',
      ],
      expected: [
        HEAD,
        ['V₂ (sekonder açık, n = 0,1)', u(12 * NT, 2, 'V'), '1,20 V'],
        ['Yardımlaşan seri akım (n = 0,1)', u(iSer(LP + LS + 2 * MT) * 1e3, 1, 'mA'), '15,8 mA'],
        ['Karşıt seri akım (n = 0,1)', u(iSer(LP + LS - 2 * MT) * 1e3, 1, 'mA'), '23,6 mA'],
        ['M = (L_yard − L_karşıt)/4', u(MT, 3, 'H'), '0,199 H'],
      ],
      errors: [
        'Oranı ters okumak (n = 10 almak) → V₂ 120 V beklenir, 1,2 V ölçülür → uygulamadaki oran Ns/Np’dir.',
        'Karşıt ile yardımlaşanı akıma bakmadan adlandırmak → M eksi çıkar → daha küçük akım (büyük L) her zaman yardımlaşan bağlantıdır.',
        'Multimetreyi DC’de bırakmak → şönt gerilimi sıfır okunur → AC kademesini seç.',
        'ω yerine f kullanmak → endüktanslar 6,28 kat büyük bulunur → ω = 2π·50 ≈ 314 rad/s.',
      ],
      questions: [
        'Trafo 1:1 seçilip karşıt bağlanırsa eşdeğer endüktans ve akım ne olur? Neden tehlikelidir?',
        'M’yi seri bağlantıdan bulmak, n küçükken neden açık devre yönteminden daha hatalıdır?',
        'k = 1 yerine k = 0,95 olsaydı (n = 0,1) L_yard kaç henry olurdu?',
        'Noktası bilinmeyen gerçek bir trafoda aynı deneyi güvenle nasıl yaparsın?',
        'Yardımlaşan bağlantıda sekonder uçlarındaki gerilim primerinkiyle aynı fazda mıdır?',
      ],
      answers: [
        `L = 2 + 2 − 2·2 = 0: akımı yalnızca dirençler sınırlar, I ≈ 12/${n(RSER, 1)} ≈ ${n(12 / RSER, 1)} A. 10 Ω’luk şönt 12 W’tan fazla ısınır, gerçek sargı yanabilir.`,
        `Fark küçüktür: ${n(LP + LS + 2 * MT, 2)} H ile ${n(LP + LS - 2 * MT, 2)} H’nin farkı 0,8 H’dir ve her birindeki %1’lik okuma hatası M’ye birkaç yüzde olarak geçer. Açık devrede M tek orandan bulunur.`,
        `M = 0,95·√(2 · 0,02) = ${n(0.95 * Math.sqrt(LP * LS), 2)} H, L_yard = 2,02 + 0,38 = ${n(LP + LS + 2 * 0.95 * Math.sqrt(LP * LS), 2)} H: fark ancak hassas ölçümle görülür.`,
        'Küçük bir AC gerilimle (ör. 6–12 V, akım sınırlı) besleyip sargıları seri bağlarsın ve toplam gerilimi ölçersin: toplam büyüyorsa uçlar yardımlaşandır.',
        'Evet. Aynı akı iki sargıyı da kestiği için gerilimler noktalara göre aynı fazdadır ve sarım sayılarıyla orantılıdır; seri bağlantıda toplanırlar.',
      ],
      extend: [
        'Sekonder açıkken uçlarına 100 Ω bağlayıp primer akımının nasıl değiştiğini ölç; yansıyan empedans R/n²’yi doğrula.',
        'Kaynağı 60 Hz yap ve akımların 50/60 oranında azaldığını göster; endüktansların değişmediğini doğrula.',
        'Trafoyu 1:2 yapıp oto-trafo gibi seri bağla; hangi bağlantıda çıkışın girişten büyük olduğunu bul.',
      ],
    },
    uses: [
      'Trafo imalatında polarite deneyi: paralel bağlanacak iki trafonun noktaları yanlışsa sekonderlerde kısa devre akımı dolaşır.',
      'Kablosuz şarj: iki bobin arasındaki k küçük olduğundan kapasitörlerle rezonansa getirilip güç aktarılır.',
      'Ortak mod bobini: iki sargı, fark akımı için karşıt (L ≈ 0), gürültü akımı için yardımlaşan (büyük L) davranır.',
      'Akım trafoları ve pens ampermetreler, iletkenin akısını bağlaşımla ölçme devresine aktarır.',
    ],
    extend: [
      'Kaçak endüktans ve mıknatıslanma endüktansını içeren T eşdeğer devresini L₁, L₂ ve M’den türet.',
      'Trafonun açık ve kısa devre deneylerinden eşdeğer devre parametrelerini bulma yöntemini incele.',
      'Rezonanslı bağlaşımda (kablosuz güç) kritik bağlaşım katsayısını ve frekans yarılmasını araştır.',
    ],
  },

  'l29-suzgec': {
    lab: {
      aim: 'Bobinli çentik süzgecinde R’nin bant genişliğini, C’nin merkez frekansını nasıl değiştirdiğini ölçmek; tasarım formüllerinin sayısal ölçümle uyuştuğu ve ayrıldığı yerleri belirlemek.',
      theory: [
        'Çıkış L + C kolundan alındığında |H| = |r + jX|/|R + r + jX|, X = ωL − 1/(ωC). Rezonansta X = 0 olur ve |H| en küçük değerini alır.',
        'Merkez frekansı f₀ = 1/(2π√(LC)); C küçülürse çentik yukarı kayar.',
        'Q = √(L/C)/(R + r), bant genişliği BG = f₀/Q = (R + r)/(2πL). R yarıya inince çentik daralır ama dibi sığlaşır.',
        'Dip derinliği r/(R + r) ile sınırlıdır; ideal (r = 0) bobinle sıfır olurdu.',
        'Çentik dibinde kazanç eğrisi çok diktir: frekanstaki onda bir hertzlik fark ve benzetimin zaman adımından gelen küçük faz hatası, ölçülen dibi kuramdan biraz yüksek ve biraz kaymış gösterir.',
      ],
      design: [
        DHEAD,
        ['Q (R = 100 Ω, C = 10 µF)', n(Q29, 2), '√(L/C)/(R + r) = 316/110'],
        ['BG (R = 100 Ω)', u(110 / (2 * Math.PI), 1, 'Hz'), '(R + r)/(2πL)'],
        ['Alt kesim (R = 100 Ω)', u(fRes(1, 1e-5) * (Math.sqrt(1 + 1 / (4 * Q29 * Q29)) - 1 / (2 * Q29)), 1, 'Hz'), 'f₀·(√(1 + 1/(4Q²)) − 1/(2Q))'],
        ['f₀ (C = 4,7 µF)', u(fRes(1, 4.7e-6), 1, 'Hz'), '1/(2π√(LC)), L = 1 H'],
      ],
      procedure: [
        'R’yi 100 Ω yap, C = 10 µF kalsın. Jeneratörü 30 Hz’e ayarla; iki multimetrenin okuması oturunca |H| = V_çıkış/V_giriş hesapla.',
        `Jeneratörü ${n(fRes(1, 1e-5) * (Math.sqrt(1 + 1 / (4 * Q29 * Q29)) - 1 / (2 * Q29)), 1)} Hz yap ve |H| ≈ 0,707 olduğunu doğrula; dersteki 200 Ω’luk halinin alt kesimiyle karşılaştır.`,
        'R = 100 Ω kalsın; C’yi 4,7 µF yap ve çentiğin hangi yöne kayacağını önceden yaz.',
        'Frekansı 72 Hz’ten başlayıp 0,2 Hz adımlarla artırarak V_çıkış’ın en küçük olduğu noktayı bul; frekansı ve |H|’yi yaz.',
        'Bu frekansın iki yanında 5’er nokta daha alıp |H|–f grafiğini logaritmik frekans ekseninde çiz.',
        'Multimetreyi R’nin uçlarına taşı ve aynı frekansta R üzerindeki gerilimi ölç: burada bant geçiren çıkışın en büyük olduğunu göster.',
        'Bobinin sargı direncini 1 Ω yap; dibin derinleştiğini, kesim frekanslarının ise neredeyse yerinde kaldığını kaydet.',
      ],
      expected: [
        HEAD,
        ['|H| (30 Hz, R = 100 Ω)', n(notch(30, 100, 1e-5), 3), '0,950'],
        ['|H| (42,3 Hz, R = 100 Ω)', n(notch(42.3, 100, 1e-5), 3), '0,707'],
        ['Çentik merkezi (C = 4,7 µF)', u(fRes(1, 4.7e-6), 1, 'Hz'), '72,8 Hz'],
        ['Çentik dibi |H| (C = 4,7 µF)', pct(1000 / 110), '%9,8'],
      ],
      errors: [
        'Frekansı değiştirir değiştirmez okumak → RMS henüz oturmadığı için değer dalgalanır → her noktada yaklaşık bir saniye bekle.',
        'V_giriş’i jeneratörün 5 V tepe değeri saymak → |H| 0,7 kat küçük çıkar → iki okuma da RMS olmalı ve giriş, jeneratörün ucunda ölçülmeli.',
        'BG’yi R ile değil yalnız L ve C ile hesaplamak → kesimler tutmaz → BG = (R + r)/(2πL), C’ye bağlı değildir.',
        'Bobinin sargı direncini unutmak → dibin sıfıra ineceği sanılır → gerçek bobinde r, çentiğin derinliğini sınırlar.',
      ],
      questions: [
        'R’yi 200 Ω’dan 100 Ω’a indirmek 50 Hz uğultusunu bastırmada kazanç mı kayıp mı getirir?',
        'C = 4,7 µF iken bant genişliği C = 10 µF’a göre değişir mi? Q ne olur?',
        'Çentiğin yeri ve dibi kuramdan neden küçük bir farkla ölçüldü?',
        '50 Hz için 1 H’lik bobin pratikte büyük ve ağırdır. Aynı çentik bobinsiz nasıl elde edilir?',
        'Süzgecin çıkışına 1 kΩ’luk yük bağlanırsa geçirme bandındaki kazanç yaklaşık ne olur (R = 100 Ω)?',
      ],
      answers: [
        `İkisi birden: bant 110/210 oranında daralır, komşu frekanslar daha az etkilenir; ama dip r/(R + r) aynı oranda büyüyüp ${pct(1000 / 110)}’e çıkar, yani uğultu daha az bastırılır.`,
        `Bant genişliği aynı kalır (yalnız R + r ve L’ye bağlı), Q ise √(L/C) büyüdüğü için ${n(Q29, 2)}’den ${n(Math.sqrt(1 / 4.7e-6) / 110, 2)}’e çıkar (R = 100 Ω): merkez yukarı, bant sabit.`,
        'Dipte X yalnız sıfıra yakındır, tam sıfır değildir; 0,2 Hz’lik frekans adımı ve benzetimin sonlu zaman adımı birkaç ohm’luk artık reaktans bırakır ve bu, 10 Ω’luk r’ye dik olarak eklenir.',
        'Op-amp’lı çentikle: ikiz-T RC ağı ya da benzetilmiş bobin (jiratör) kullanılır; bobin yerine op-amp, direnç ve kondansatör girer.',
        'Rezonanstan uzakta L + C kolu yüksek empedanslıdır; kazanç 1000/(1000 + 100) ≈ 0,91 olur. Yük geçirme bandını düşürür, çentiğin merkezini kaydırmaz.',
      ],
      extend: [
        'İkinci bir çentik katı ekleyip 50 Hz ve 100 Hz’i birlikte söndüren süzgeç kur; katların birbirini yüklemesini op-amp izleyiciyle önle.',
        'Jeneratörü kare dalgaya çevirip temel bileşeni çentikle; osiloskopta harmoniklerden oluşan kalan dalgayı incele.',
        'Aynı çentiği empedans ölçeklemeyle R = 1 kΩ için yeniden tasarla ve iki noktada |H|’yi ölçerek eğrinin aynı kaldığını göster.',
      ],
    },
    uses: [
      'EKG ve EEG cihazlarında 50 Hz şebeke uğultusu çentik süzgeciyle bastırılır.',
      'Ses sistemlerinde belirli bir frekanstaki uğultu ya da geri besleme ötmesi dar çentikle kesilir.',
      'Güç sistemlerinde harmonik süzgeçler, 5. ve 7. harmonik için seri LC kollarıyla akımı toprağa yönlendirir.',
      'Radyo alıcılarında güçlü komşu istasyonu zayıflatan tuzak (trap) devreleri aynı yapıdadır.',
    ],
    extend: [
      'Butterworth ve Chebyshev alçak geçiren ilk örneklerinden bant durduran süzgece frekans dönüşümünü incele.',
      'Etkin ikiz-T çentikte pozitif geri beslemeyle Q’nun nasıl artırıldığını çözümle.',
      'Aynı çentiği sayısal IIR süzgeç olarak tasarla; örnekleme hızının katsayılara etkisini hesapla.',
    ],
  },
};

// ------------------------------------------------------------------ Seviye 30: sayısal yöntemler

// 30.1: diyot denklemi f(v) = Is·(e^(v/nVT) − 1) − (Vs − v)/R; programla aynı sabitler
const [IS30, NVT] = [4.3e-8, 0.049115];
function newton30(R, v0) {
  let [v, dv, k] = [v0, 1, 0];
  while (Math.abs(dv) > 1e-6 && k < 200) {
    const e = IS30 * Math.exp(v / NVT);
    dv = (e - IS30 - (5 - v) / R) / (e / NVT + 1 / R);
    v -= dv;
    k++;
  }
  return { v, k };
}
const K470 = newton30(470, 0.8);
const I470 = (5 - K470.v) / 470;
// 30.2: düğüm denklemleri (kΩ, mS, mA), R6 = 1 kΩ
function gauss3(A, b) {
  const [a, y] = [A.map((r) => [...r]), [...b]];
  for (let k = 0; k < 2; k++)
    for (let i = k + 1; i < 3; i++) {
      const m = a[i][k] / a[k][k];
      for (let j = k; j < 3; j++) a[i][j] -= m * a[k][j];
      y[i] -= m * y[k];
    }
  const x = [0, 0, 0];
  for (let i = 2; i >= 0; i--) x[i] = (y[i] - (i < 2 ? a[i][2] * x[2] : 0) - (i < 1 ? a[i][1] * x[1] : 0)) / a[i][i];
  return x;
}
const [V1g, V2g, V3g] = gauss3(
  [[1 + 1 / 2.2 + 1 / 4.7, -1 / 2.2, 0], [-1 / 2.2, 1 / 2.2 + 1 + 1 / 3.3, -1], [0, -1, 1 + 1 + 1 / 4.7]],
  [5, 0, 5 / 4.7],
);
const iGir = 5 - V1g + (5 - V3g) / 4.7;
// 30.3: ∫ sin x dx (0…π), n aralık
const sinY = (nA) => Array.from({ length: nA + 1 }, (_, i) => Math.sin((i * Math.PI) / nA));
const yamuk = (nA) => (sinY(nA).reduce((s, y) => s + y, 0) * Math.PI) / nA;
const simpson = (nA) => (sinY(nA).reduce((s, y, i) => s + y * (i === 0 || i === nA ? 1 : i % 2 ? 4 : 2), 0) * Math.PI) / nA / 3;
const rmsSin = Math.sqrt(2.5 ** 2 + 1.5 ** 2 / 2);
const rmsTri = Math.sqrt(2.5 ** 2 + 2 ** 2 / 3);
// 30.4: τ = 0,1 s; Euler ve RK4 büyütme çarpanları
const eul = (h, t) => 5 * (1 - (1 - h / 0.1) ** Math.round(t / h));
const rk4c = (z) => 1 - z + z ** 2 / 2 - z ** 3 / 6 + z ** 4 / 24;
const tam = (t) => 5 * (1 - Math.exp(-t / 0.1));
// 30.5: NTC (10 kΩ, B = 3950) + 10 kΩ bölücü; kalibrasyon tablosu programdakiyle aynı
const adc30 = (tc) => Math.round(1023 / (1 + Math.exp(3950 * (1 / (tc + 273.15) - 1 / 298.15))));
const [TK, AK] = [[20, 25, 30, 35, 40], [454, 511, 567, 620, 669]];
const xo = AK.reduce((s, x) => s + x, 0) / 5;
const eg30 = AK.reduce((s, x, i) => s + (x - xo) * (TK[i] - 30), 0) / AK.reduce((s, x) => s + (x - xo) ** 2, 0);
const dogru30 = (a) => 30 + eg30 * (a - xo);

const L30 = {
  'l30-kok': {
    lab: {
      aim: 'Seri dirençli 1N4007’nin çalışma noktasını R = 470 Ω için iki sayısal yöntemle bulmak; sonucu voltmetreyle karşılaştırmak ve yöntemlerin kaç adımda bittiğini açıklamak.',
      theory: [
        'Diyot akımı üstel (Shockley), direnç akımı doğrusaldır; ikisinin eşit olduğu gerilim f(v) = I_s·(e^(v/nV_T) − 1) − (V_s − v)/R = 0 denkleminin köküdür ve kapalı biçimde yazılamaz.',
        'f artan bir fonksiyondur ve [0, 1] V aralığının iki ucunda işareti farklıdır: tek kök vardır, ikiye bölme onu mutlaka bulur.',
        'İkiye bölmede aralık her adımda yarıya iner; b − a ≤ ε olması için k ≥ log₂((b − a)₀/ε) adım gerekir. Adım sayısı devreye bağlı değildir.',
        'Newton adımı v ← v − f(v)/f′(v). Tahmin kökün üstündeyse üstel terim baskındır ve f/f′ ≈ nV_T olur: her adım yalnız ≈ 49 mV iner.',
        'Köke birkaç milivolt kalınca hata her adımda yaklaşık karesiyle küçülür (karesel yakınsama).',
      ],
      design: [
        DHEAD,
        ['R', '470 Ω', 'Akımı dersin başlangıç değerinin yaklaşık iki katına çıkarır; Arduino 5 V ucu için güvenlidir'],
        ['Durma ölçütü (ikiye bölme)', '0,1 mV', 'A0’ın bir basamağından (≈ 4,9 mV) çok küçük: sayısal hata ölçümü gölgelemez'],
        ['Başlangıç tahmini v₀', '0,8 V', 'Kökün üstünde bir nokta: üstel terim adımı nV_T ile sınırlar'],
        ['Diyot gücü', u(K470.v * I470 * 1e3, 1, 'mW'), 'V_D·I_D; 1N4007 için önemsiz ısınma'],
      ],
      procedure: [
        'Dersin ilk görevindeki Newton satırlarının programda yazılı olduğunu denetle; program derlenip Seri monitöre iki yöntemi de yazmalıdır.',
        'Simülasyonu durdur, devredeki R’yi 470 Ω yap ve programdaki R değerini 470.0 olarak güncelle.',
        'ikiyeBolme() içindeki durma koşulunu 0.0001 yap; v0 değerini 0.8 yap.',
        'Çalıştır; Seri monitörden iki yöntemin V_D değerini ve adım sayısını not et.',
        'Voltmetrede V_D’yi oku; Newton sonucuyla farkını milivolt olarak yaz.',
        'Diyot akımını (V_s − V_D)/R ile hesapla; istersen devreye seri bir ampermetre bağlayarak doğrula.',
        'newton() döngüsüne v değerini her adımda yazdıran bir satır ekle; adımların önce ≈ 49 mV’luk, sonra hızla küçülen değişimlerini izle.',
      ],
      expected: [
        HEAD,
        ['V_D, voltmetre (R = 470 Ω)', u(K470.v, 3, 'V'), '0,604 V'],
        ['V_D, Newton (R = 470 Ω)', u(K470.v, 4, 'V'), '0,6036 V'],
        ['Diyot akımı (R = 470 Ω)', u(I470 * 1e3, 2, 'mA'), '9,35 mA'],
        ['Newton adımı (v₀ = 0,8 V)', `${K470.k}`, '8'],
        ['İkiye bölme adımı (durma 0,1 mV)', `${Math.ceil(Math.log2(1 / 1e-4))}`, '14'],
      ],
      errors: [
        'Devrede R’yi değiştirip programdakini eski bırakmak → Newton sonucu voltmetreden onlarca milivolt sapar → iki R’yi birlikte güncelle.',
        'Türevde 1/R terimini unutmak → düşük gerilimde f′ çok küçük kalır, adım çok büyür ve üstel taşar → df(v) içine 1.0 / R ekle.',
        'Döngünün üst adım sınırını kaldırmak → yakınsama olmazsa program kilitlenir, Seri monitöre hiçbir şey gelmez → k < 200 koşulunu koru.',
        'Durma ölçütünü 1e-9 gibi bir değere çekmek → 32 bit float yaklaşık 7 anlamlı basamak taşır, |dv| sıfırlanmayabilir ve döngü sınıra dayanır → ölçütü 1e-6 V dolayında tut.',
      ],
      questions: [
        'Durma ölçütü 0,1 mV yerine 0,01 mV olsaydı ikiye bölme kaç adım sürerdi?',
        'v₀ = 0,8 V’tan başlayan Newton’un 8 adımını “eşit adımlı” ve “karesel” bölümlere ayır.',
        'Diyodun doyma akımı ısınma yüzünden iki katına çıkarsa V_D yaklaşık kaç milivolt değişir?',
        'Program voltmetreyle neredeyse aynı sonucu veriyor. Gerçek bir 1N4007’de bu kadar iyi uyuşma bekler misin?',
      ],
      answers: [
        `k ≥ log₂(1/10⁻⁵) = ${n(Math.log2(1e5), 1)} → ${Math.ceil(Math.log2(1e5))} adım. Ölçüt 10 kat küçülünce yalnız 3–4 adım eklenir.`,
        `Kök 0,604 V, başlangıç 0,196 V yukarıda. Her adım ≈ 49 mV indiğinden ilk ≈ 4 adım bu yolu alır; kalan ≈ 4 adım köke yakın karesel bölümdür.`,
        `Akım neredeyse aynı kalacağından V_D, nV_T·ln 2 ≈ ${n(NVT * Math.log(2) * 1e3, 0)} mV azalır.`,
        'Hayır. Programdaki I_s ve nV_T simülatör modelinin değerleridir. Gerçek diyotta bunlar parçadan parçaya ve sıcaklıkla değişir; önce iki noktadan ölçülüp uydurulmaları gerekir.',
      ],
      extend: [
        'Programa sekant yöntemini ekle (türev yerine son iki noktanın eğimi) ve adım sayısını Newton’la karşılaştır.',
        'R’yi programda 100 Ω–10 kΩ arasında bir döngüyle değiştirip V_D–I_D tablosu yazdır; ln I_D–V_D doğrusunun eğiminden nV_T’yi geri bul.',
        'Diyot yerine iki seri diyot koy; denklemi nV_T’yi iki kat alarak düzenle ve voltmetreyle doğrula.',
      ],
    },
    uses: [
      'SPICE türü devre simülatörleri her zaman adımında doğrusal olmayan elemanları Newton–Raphson ile çözer; bu uygulamanın simülatörü de öyle.',
      'Güneş paneli denetleyicileri en büyük güç noktasını ararken aynı “işaret değişimi” düşüncesini kullanır.',
      'Mikrodenetleyicide logaritma ve karekök kitaplık işlevlerinin çoğu Newton benzeri yinelemelere dayanır.',
      'Güç sistemlerinde yük akışı, binlerce bilinmeyenli bir Newton yinelemesidir.',
    ],
    extend: [
      'Sönümlü Newton (adım sınırlama) yöntemini ve SPICE’taki pnjlim fikrini incele.',
      'Çok değişkenli Newton için Jacobi matrisini öğren; iki diyotlu bir devreyi iki bilinmeyenle çöz.',
      'Yakınsama mertebesinin ispatını yap: f″ sıfır olmadığında hatanın neden karesiyle küçüldüğünü Taylor açılımından çıkar.',
    ],
  },
  'l30-gauss': {
    lab: {
      aim: 'Üç düğümlü devrenin iletkenlik matrisini R6 değiştikten sonra yeniden kurmak, Gauss elemesiyle çözmek ve düğüm gerilimlerini voltmetrelerle ve akım dengesiyle doğrulamak.',
      theory: [
        'Düğüm yöntemi: köşegen eleman o düğüme bağlı bütün iletkenliklerin toplamı, köşegen dışı eleman iki düğüm arasındaki iletkenliğin eksi işaretlisidir. Pasif devrede matris simetriktir.',
        'kΩ ile çalışılırsa iletkenlikler mS, akımlar mA olur; çözüm doğrudan volt çıkar.',
        'İleri eleme matrisi üst üçgene çevirir; geri yerine koyma sondan başlayarak x₃, x₂, x₁ sırasıyla bilinmeyenleri bulur.',
        'R6, d3 düğümünden toprağa giden dirençtir: değişince yalnız A[2][2] elemanı değişir, ama üç düğüm geriliminin hepsi kayar.',
        'Sağlama: kaynaktan giren toplam akım, toprağa dönen toplam akıma eşit olmalıdır.',
      ],
      design: [
        DHEAD,
        ['R6', '1 kΩ', 'd3’ü toprağa daha güçlü çeker; V3 belirgin düşer ve R5 ile karışmaz'],
        ['G₃₃ = 1/R3 + 1/R6 + 1/R7', u(2 + 1 / 4.7, 3, 'mS'), 'Yalnız bu eleman değişir'],
        ['b vektörü', `5 · 0 · ${n(5 / 4.7, 3)} mA`, 'V_s/R1, 0 ve V_s/R7'],
        ['Kaynak akımı', u(iGir, 2, 'mA'), '(V_s − V1)/R1 + (V_s − V3)/R7; Arduino 5 V ucu için küçük'],
      ],
      procedure: [
        'geriYerineKoyma() işlevinin dolu olduğunu ve ilk devrede voltmetrelerle uyuştuğunu denetle.',
        'Devrede R6’yı 1 kΩ yap; program eski değerle çalışırken Seri monitördeki sonuçların voltmetrelerden nasıl ayrıldığını gör.',
        'Programda R6 = 1.0 yaz ve yeniden çalıştır.',
        'VM1, VM2 ve VM3’ü oku; Seri monitördeki V1, V2, V3 ile milivolt düzeyinde karşılaştır.',
        'Ölçtüğün gerilimlerden kaynağa bağlı iki direncin (R1, R7) akımını topla.',
        'Toprağa giden üç direncin (R4, R5, R6) akımını topla; iki toplamın eşit olduğunu göster.',
        'Olcum satırındaki ADC değerlerini de yaz; voltmetreden farkın bir ADC basamağını aşmadığını denetle.',
      ],
      expected: [
        HEAD,
        ['V1 (VM1, R6 = 1 kΩ)', u(V1g, 3, 'V'), '3,424 V'],
        ['V2 (VM2, R6 = 1 kΩ)', u(V2g, 3, 'V'), '1,560 V'],
        ['V3 (VM3, R6 = 1 kΩ)', u(V3g, 3, 'V'), '1,186 V'],
        ['V3, seri monitör (Gauss)', u(V3g, 3, 'V'), '1,186 V'],
      ],
      errors: [
        'Köşegen dışı elemanı artı işaretle yazmak → gerilimler besleme geriliminin dışına çıkabilir ya da sıraları bozulur → komşu düğüm terimleri eksi işaretlidir.',
        'Dirençleri ohm, akımları mA yazmak → bütün gerilimler 1000 kat yanlış çıkar → kΩ–mS–mA takımını birlikte kullan.',
        'Geri yerine koymayı i = 0’dan başlatmak → henüz hesaplanmamış x[j] sıfır alınır, V1 ve V2 yanlış, yalnız V3 doğru çıkar → döngüyü N − 1’den 0’a indir.',
        'Elemede b[i] satırını güncellemeyi unutmak → matris üçgen olur ama sağ taraf eski kalır, V3 en çok sapar → b[i] = b[i] − m·b[k] satırını ekle.',
      ],
      questions: [
        'R6 değişince A matrisinin kaç elemanı ve b vektörünün kaç elemanı değişti?',
        'Ölçülen gerilimlerle kaynaktan çekilen ve toprağa dönen akımları hesapla; fark var mı?',
        'R6 sonsuz (açık devre) yapılırsa matris tekil olur mu? Neden?',
        'n düğümlü bir devrede işlem sayısı kabaca n³/3 ile büyür. 3 düğümden 30 düğüme geçince hesap süresi kaç katına çıkar?',
        'Arduino Uno’da float ile çözülen sistemin milivolt düzeyinde doğru çıkması neden şaşırtıcı değildir?',
      ],
      answers: [
        'Yalnız A[2][2] değişti; R6 toprağa gittiği için ne köşegen dışı elemanlarda ne de b’de yer alır.',
        `Giren: ${n(5 - V1g, 3)} + ${n((5 - V3g) / 4.7, 3)} = ${n(iGir, 3)} mA. Dönen: V1/4,7 + V2/3,3 + V3/1 = ${n(V1g / 4.7 + V2g / 3.3 + V3g, 3)} mA. Eşittir; fark yalnız yuvarlamadandır.`,
        'Hayır. d3 hâlâ R3 ve R7 ile bağlıdır, G₃₃ sıfırdan büyük kalır. Tekillik ancak bir düğüm devrenin geri kalanından tümüyle kopunca oluşur.',
        '10³ = 1000 katına. Büyük devrelerde bu yüzden sıfırların atlandığı seyrek matris yöntemleri kullanılır.',
        'Matris köşegen baskındır (köşegen eleman satırdaki öbürlerinin toplamından büyük): eleme çarpanları birden küçük kalır ve yuvarlama hatası büyümez. 7 basamaklık float fazlasıyla yeter.',
      ],
      extend: [
        'Programa kısmi pivotlama ekle: k. sütunda mutlak değerce en büyük elemanın satırını yukarı taşı; satırları karıştırılmış bir sistemle dene.',
        'Aynı devreyi Gauss–Seidel yinelemesiyle çöz ve 1 mV doğruluğa kaç turda ulaştığını say.',
        'V_s’yi 0 yapıp d2’ye 1 mA’lik kaynak bağlayarak d2’den görülen Thevenin direncini programla ve ölçümle bul.',
      ],
    },
    uses: [
      'Devre simülatörleri her adımda aynı G·v = i sistemini çözer; bu uygulamanın çekirdeği de budur.',
      'Isı iletimi ve yapı mühendisliğindeki sonlu elemanlar yöntemi aynı biçimde büyük bir doğrusal sisteme iner.',
      'Elektrik şebekelerinde doğru akım yük akışı, düğüm açılarının Gauss elemesiyle bulunmasıdır.',
      'Dirençsel dokunmatik yüzey ve basınç matlarında temas noktası, benzer bir direnç ağının çözümünden bulunur.',
    ],
    extend: [
      'LU ayrıştırmasını öğren: aynı devre için birden çok kaynak değerini tek elemeyle çöz.',
      'Gerilim kaynağı iki düğüm arasında olduğunda kullanılan değiştirilmiş düğüm analizini (MNA) incele.',
      'Koşul sayısı kavramını araştır; dirençleri 1 Ω ile 10 MΩ arasında karıştırarak float ve double sonuçlarını bilgisayarda karşılaştır.',
    ],
  },
  'l30-integral': {
    lab: {
      aim: 'Yamuk ve Simpson kurallarının hatasını 6 aralıklı bir sınama integralinde karşılaştırmak; aynı kuralla sinüs ve üçgen dalganın RMS değerini hesaplayıp multimetreyle doğrulamak.',
      theory: [
        'Yamuk kuralı komşu örnekleri doğruyla, Simpson kuralı üç örneği bir parabolle birleştirir. Simpson için aralık sayısı çift olmalıdır.',
        'Yamuk hatası h² ile, Simpson hatası h⁴ ile küçülür: aralık yarıya inince hata yaklaşık 4 ve 16 kat azalır.',
        'Bir periyodun RMS değeri √[(1/T)·∫v²dt]’dir. DC kayma V₀ varsa kareler toplanır: V_rms = √(V₀² + V_ac²).',
        'AC bölümün RMS’i dalga biçimine bağlıdır: sinüste V_m/√2, üçgende V_m/√3.',
        'Program 50 Hz’lik bir periyodu 1 ms aralıkla 21 noktada örnekler; pencere tam periyot olduğu için başlangıç anının önemi yoktur.',
      ],
      design: [
        DHEAD,
        ['Sınama aralığı NA', '6', 'Çift sayı (Simpson koşulu); h = π/6'],
        ['Örnekleme adımı', '1 ms', '20 ms / 20 aralık; ADC çevrimi (≈ 0,1 ms) rahatça sığar'],
        ['Kayma 2,5 V, genlik ≤ 2 V', '0,5–4,5 V', 'A0 yalnız 0–5 V okur; sinyal kırpılmaz'],
        ['Üçgenin AC RMS’i', u(2 / Math.sqrt(3), 3, 'V'), 'V_m/√3, V_m = 2 V'],
      ],
      procedure: [
        'simpson() işlevinin dolu olduğunu denetle; programın başındaki NA değerini 6 yap.',
        'Çalıştır; Seri monitörün ilk iki satırından Yamuk(6) ve Simpson(6) değerlerini oku. Her birinin 2’den farkını yaz.',
        'Sinyal jeneratörünün genliğini 1,5 V yap (kayma 2,5 V, 50 Hz kalsın). Seri monitördeki RMS ile multimetreyi karşılaştır.',
        'Dalgayı üçgen, genliği 2 V yap. Multimetreyi ve Seri monitördeki RMS’i oku.',
        'Tepe değerleri aynı olan sinüs ile üçgenin RMS değerlerini sırala; farkın nedenini AC bölümle açıkla.',
        'Frekansı 60 Hz yap; Ort ve RMS satırlarının artık her ölçümde değiştiğini gözle. Sonra 50 Hz’e dön.',
      ],
      expected: [
        HEAD,
        ['Yamuk(6) = ∫ sin x dx', n(yamuk(6), 4), '1,9541'],
        ['Simpson(6) = ∫ sin x dx', n(simpson(6), 4), '2,0009'],
        ['RMS, seri monitör (sinüs, genlik 1,5 V)', u(rmsSin, 3, 'V'), '2,715 V'],
        ['RMS, multimetre (üçgen, genlik 2 V)', u(rmsTri, 3, 'V'), '2,754 V'],
      ],
      errors: [
        'NA’yı tek sayı yapmak → Simpson’da son çift aralık eksik kalır, sonuç belirgin sapar → NA her zaman çift olmalıdır.',
        'Simpson’da 4 ve 2 katsayılarını yer değiştirmek → sınama integrali 2’den yüzde onlarca sapar → tek indisli iç noktalar 4, çift indisliler 2 ile çarpılır.',
        'RMS için örnekleri değil ortalamayı karelemek → sonuç 2,5 V’ta kalır, genlikten etkilenmez → önce her örneğin karesi alınır, sonra integral.',
        'Kaymayı 0 V bırakmak → negatif yarım dalga A0’da 0 okunur, RMS küçük çıkar → sinyali 0–5 V aralığına taşı.',
        'Pencereyi periyodun tam katı seçmemek → ortalama başlangıç anına göre oynar → pencereyi 20 ms (50 Hz) tut.',
      ],
      questions: [
        'NA = 6’daki yamuk ve Simpson hatalarını hesapla; hangisi kaç kat daha iyi?',
        'NA 12 yapılırsa iki hatayı yaklaşık olarak kestir.',
        'Aynı tepe değerinde üçgenin RMS’i neden sinüsünkinden küçüktür?',
        '2,5 V kaymalı üçgende RMS’in yalnız küçük bir bölümü AC’den gelir. AC gücünün payı yüzde kaçtır?',
        '60 Hz’lik sinyalde Ort değerinin oynaması nasıl giderilir?',
      ],
      answers: [
        `Yamuk: ${n(2 - yamuk(6), 4)}; Simpson: ${n(simpson(6) - 2, 5)}. Simpson yaklaşık ${n((2 - yamuk(6)) / (simpson(6) - 2), 0)} kat daha iyidir; ikisi de aynı 7 örneği kullanır.`,
        `Yamuk ≈ ${n((2 - yamuk(6)) / 4, 4)} (4 kat), Simpson ≈ ${n((simpson(6) - 2) / 16, 6)} (16 kat) kalır.`,
        'Üçgen tepe değerinin yakınında çok kısa süre kalır; karelerin ortalaması V_m²/3’tür. Sinüs tepede oyalanır, ortalaması V_m²/2’dir.',
        `(V_m²/3)/V_rms² = ${n(4 / 3, 3)}/${n(rmsTri ** 2, 3)} ≈ ${pct((100 * (4 / 3)) / rmsTri ** 2, 0)}. Geri kalanı DC bileşenin gücüdür.`,
        'Pencere 1/60 s’nin tam katı seçilir: örneğin adım aynı kalıp 50 aralık alınırsa (50 ms = 3 periyot) ortalama yeniden sabitlenir.',
      ],
      extend: [
        'Kare dalga dene (genlik 2 V); Simpson ile yamuk sonucunu karşılaştır ve sıçramalı sinyalde Simpson’un üstünlüğünün neden kaybolduğunu açıkla.',
        'Programa form faktörü (V_rms/ortalama mutlak değer) hesabını ekle ve sinüs, üçgen, kare için kuramsal değerlerle karşılaştır.',
        'Romberg yöntemini yaz: NA ve 2·NA yamuk sonuçlarını (4·Y₂ − Y₁)/3 ile birleştir; sonucun Simpson(2·NA) ile aynı olduğunu göster.',
      ],
    },
    uses: [
      'Gerçek RMS multimetreler ve elektrik sayaçları gerilim ile akımı örnekleyip karelerini ve çarpımlarını sayısal olarak toplar.',
      'Pil göstergeleri akımın zamana göre integralini alarak kalan yükü hesaplar.',
      'İvmeölçerden hız ve konum bulmak iki kez sayısal integral almaktır; küçük kayma hataları hızla büyür.',
      'Tıpta ilaç yoğunluğu eğrisinin altındaki alan (AUC) yamuk kuralıyla hesaplanır.',
    ],
    extend: [
      'Gauss–Legendre integralini öğren: 3 noktayla sınama integralinin hatasını yamuk ve Simpson’la karşılaştır.',
      'Periyodik sinyallerde yamuk kuralının neden beklenenden çok daha doğru olduğunu (Euler–Maclaurin) araştır.',
      'Aynı 21 örnekten 50 Hz bileşenin genliğini ayrık Fourier toplamıyla hesaplayan bir işlev yaz.',
    ],
  },
  'l30-euler': {
    lab: {
      aim: 'RC devresinin dolmasını farklı zaman adımlarıyla Euler ve RK4 yöntemleriyle hesaplamak; sonuçları kondansatörde ölçülen gerilimle karşılaştırmak ve büyük adımda çıkan salınımı görmek.',
      theory: [
        'Devre denklemi dv/dt = (V_s − v)/(R·C); tam çözüm v(t) = V_s·(1 − e^(−t/τ)), τ = R·C.',
        'Euler her adımda V_s’ye olan farkı (1 − h/τ) ile çarpar; n adım sonra v = V_s·[1 − (1 − h/τ)ⁿ].',
        'RK4’te çarpan 1 − z + z²/2 − z³/6 + z⁴/24 (z = h/τ) olur; bu, e^(−z)’nin ilk beş terimidir.',
        'Çarpanın mutlak değeri 1’den küçükse sonuç yakınsar. Euler’de τ < h < 2τ iken çarpan negatiftir: sonuç V_s’nin iki yanında sönerek salınır.',
        'Adım küçüldükçe Euler’in toplam hatası h ile, RK4’ünki h⁴ ile azalır.',
      ],
      design: [
        DHEAD,
        ['τ = R·C', '0,1 s', '10 kΩ · 10 µF'],
        ['h = 0,02 s → çarpan', n(1 - 0.02 / 0.1, 2), 'Pozitif: düzgün yaklaşır'],
        ['h = 0,16 s → çarpan', n(1 - 0.16 / 0.1, 2), 'Negatif, mutlak değeri 1’den küçük: söner ama salınır'],
        ['RK4, h = 0,1 s → çarpan', n(rk4c(1), 3), `Tam değer e^(−1) ≈ ${n(Math.exp(-1), 3)}: tek adımda ≈ %2 fark`],
      ],
      procedure: [
        'rk4() işlevinin dolu olduğunu denetle; devrede R = 10 kΩ, C = 10 µF ve programda aynı değerler bulunsun.',
        'adim = 0.02 ve tSon = 0.2 yap, çalıştır. Euler satırını hemen, Olcum satırını yaklaşık 2,2 s sonra oku.',
        'adim = 0.1, tSon = 0.2 yap; bu kez yalnız iki adım atılır. RK4 satırını oku ve Olcum değeriyle karşılaştır.',
        'adim = 0.16, tSon = 0.48 yap; Euler sonucunun 5 V’un üstüne çıktığını gör.',
        'Aynı üç adımı kâğıtta yap: her adımda V_s’ye olan farkı −0,6 ile çarp.',
        'Voltmetrede kondansatörün dolma sırasındaki değerini izle; hesaplanan üç değerin hangisinin fiziksel olamayacağını yaz.',
      ],
      expected: [
        HEAD,
        ['Euler (h = 0,02 s, t = 0,2 s)', u(eul(0.02, 0.2), 3, 'V'), '4,463 V'],
        ['Devrede ölçüm (t = 0,2 s)', u(tam(0.2), 3, 'V'), '4,316 V'],
        ['RK4 (h = 0,1 s, t = 0,2 s)', u(5 * (1 - rk4c(1) ** 2), 3, 'V'), '4,297 V'],
        ['Euler (h = 0,16 s, t = 0,48 s)', u(eul(0.16, 0.48), 3, 'V'), '6,080 V'],
      ],
      errors: [
        'tSon/adim oranını tam sayı seçmemek → round() yanlış ana denk gelir, sonuç tutarsız görünür → tSon, adim’ın tam katı olsun.',
        'rk4() içinde k2’yi v yerine k1 ile hesaplamak → sonuç Euler’den bile kötü çıkar → türev her zaman ara gerilimde (v + h·k1/2) alınır.',
        'Devrede R’yi değiştirip programda bırakmak → Tam ile Olcum satırları ayrılır → R ve C iki yerde de aynı olmalıdır.',
        'Boşaltma beklemesini (2000 ms) kısaltmak → kondansatör sıfırdan başlamaz, Olcum hesaptan büyük çıkar → en az 5τ bekle.',
        'Kondansatörü 10 µF yerine 10 olarak farad girmek → üstel terim donar, v hep 0’a yakın çıkar → C = 0.00001 F.',
      ],
      questions: [
        'h = 0,02 s ile bulunan Euler sonucunun tam çözümden sapması kaç voltta kalıyor? h = 0,01 s olsaydı?',
        'h = 0,16 s ile üç adımın her birindeki gerilimi yaz.',
        'RK4 h = 0,1 s’de adım başına dört, Euler h = 0,02 s’de bir türev hesaplar. 0,2 s için hangisi daha az işlemle daha doğru sonuç verir?',
        'Devrede iki zaman sabiti olsaydı (1 ms ve 100 ms) açık Euler için adımı hangisi belirlerdi?',
        'Ölçülen gerilimin kuramdan birkaç milivolt küçük olmasının nedenleri neler olabilir?',
      ],
      answers: [
        `Sapma ${n(eul(0.02, 0.2) - tam(0.2), 3)} V. h yarıya inince ≈ ${n(eul(0.01, 0.2) - tam(0.2), 3)} V: birinci mertebeden bir yöntemde hata h ile orantılıdır.`,
        `v₁ = ${n(eul(0.16, 0.16), 2)} V, v₂ = ${n(eul(0.16, 0.32), 2)} V, v₃ = ${n(eul(0.16, 0.48), 2)} V: 5 V’un iki yanında giderek küçülen salınım.`,
        'RK4: 2 adım × 4 = 8 türev; Euler: 10 adım = 10 türev. RK4 daha az türevle hatayı ≈ 26 mV’a indirir, Euler’de hata ≈ 140 mV’tur.',
        'Küçük olanı: kararlılık h < 2·1 ms ister, oysa çözüm 100 ms ölçeğinde değişir. Böyle “katı” denklemlerde geri Euler ya da yamuk yöntemi kullanılır.',
        'Boşalmadan sonra kondansatörde kalan küçük gerilim, ADC’nin aşağı yuvarlaması (≈ 5 mV), pinin iç direnci ve A0’ın okunma anındaki küçük zaman kayması.',
      ],
      extend: [
        'Programa geri Euler ekle: v = (v + h·V_s/τ)/(1 + h/τ). h = 2,5τ ile de taşmadığını göster.',
        'Kaynağı sabit 5 V yerine sin(2πft) yap ve RK4 sonucunu genlik–faz formülüyle karşılaştır.',
        'Araya ikinci bir RC katı koy; iki durumlu denklemi (v₁, v₂) RK4 ile çözüp ikinci kondansatörü A1’den ölç.',
      ],
    },
    uses: [
      'Devre simülatörleri kondansatör ve bobin denklemlerini kararlı kapalı yöntemlerle (geri Euler, yamuk) adım adım çözer.',
      'Drone ve robot denetleyicilerinde konum, her döngüde aynı biçimde hızdan hesaplanır.',
      'Hava tahmini ve yörünge hesapları RK4 ve benzeri çok adımlı yöntemlerle yürütülür.',
      'Oyun fiziği motorları kararlılık için yarı kapalı Euler kullanır; büyük kare süresinde “patlama” bu deneydeki salınımın aynısıdır.',
    ],
    extend: [
      'Uyarlamalı adım seçen RK45 yöntemini incele; hata kestirimine göre adımın nasıl büyüyüp küçüldüğünü öğren.',
      'A-kararlılık kavramını ve katı denklemlerde neden kapalı yöntemlere geçildiğini araştır.',
      'RLC devresini iki durumlu denklem olarak yazıp Euler’in sönümsüz devrede enerjiyi neden sürekli artırdığını göster.',
    ],
  },
  'l30-egri': {
    lab: {
      aim: 'NTC kalibrasyonunda üç modeli (tablo içi interpolasyon, en küçük kareler doğrusu, Beta modeli) kalibrasyon aralığının içinde ve soğuk tarafında karşılaştırmak.',
      theory: [
        'NTC direnci R = R₂₅·e^(B·(1/T − 1/298,15)) ile değişir (T kelvin). 10 kΩ’luk bölücüde ADC = 1023·10k/(10k + R_NTC): sıcaklık arttıkça ADC de artar.',
        'Doğrusal interpolasyon yalnız iki komşu tablo noktasını kullanır; nokta aralığı dar (5 °C) olduğu için aralık içinde hatası küçüktür.',
        'En küçük kareler doğrusu, beş noktaya olan düşey uzaklıkların kareleri toplamını en küçük yapar; hiçbir noktadan geçmesi gerekmez.',
        'ln R ile 1/T arasındaki bağıntı doğrusaldır. Beta modeli bu dönüşümden sonra aynı ekk() işlevini kullanır ve fiziğe dayandığı için aralık dışında da geçerli kalır.',
        'ADC tam sayıdır: hesaplanan sıcaklık da küçük basamaklarla değişir ve bundan daha ince bir ayrıntı veremez.',
      ],
      design: [
        DHEAD,
        ['Bölücü direnci', '10 kΩ', '25 °C’de R_NTC’ye eşit: duyarlık oda sıcaklığı çevresinde en büyük'],
        ['İç nokta', '37 °C', 'Tablonun 35–40 °C aralığında; interpolasyonu sınar'],
        ['Dış nokta', '10 °C', 'Tablonun 10 °C altında; modellerin dışa uzatma başarısını sınar'],
        ['Beklenen ADC (10 °C)', `${adc30(10)}`, '1023/(1 + R_NTC/10k)'],
      ],
      procedure: [
        'ekk() işlevini ve setup() içindeki doğrusallaştırmayı tamamladığını denetle; Seri monitörde üç sıcaklık değeri de yazmalıdır.',
        'NTC’nin sıcaklığını 37 °C yap. ADC ve T_interp değerlerini oku.',
        'Tablodaki 35 °C ve 40 °C satırlarını kullanarak aynı interpolasyonu elle yap ve programla karşılaştır.',
        'T_dogru ve T_beta’yı da oku; 37 °C’de üç modelin hatasını bir tabloya yaz.',
        'NTC’yi 10 °C’ye getir. T_dogru ve T_beta’yı oku; gerçek sıcaklıktan farkları yaz.',
        '10 °C’de T_interp’in ne yaptığına bak: son iki nokta değil, ilk iki tablo noktasının doğrusu uzatılır.',
        'NTC’yi dersin başlangıç sıcaklığına geri getir.',
      ],
      expected: [
        HEAD,
        ['ADC (NTC 37 °C)', `${adc30(37)}`, '640'],
        ['T_interp (NTC 37 °C)', u(35 + (5 * (adc30(37) - 620)) / 49, 2, '°C'), '37,04 °C'],
        ['T_dogru (NTC 10 °C)', u(dogru30(adc30(10)), 2, '°C'), '9,13 °C'],
        ['T_beta (NTC 10 °C)', '10,0 °C', '10,1 °C'],
      ],
      errors: [
        'Beta modelinde sıcaklığı °C olarak kullanmak → B anlamsız çıkar, T_beta yüzlerce derece sapar → 273,15 ekleyerek kelvine çevir.',
        'ekk() çağrısında x ve y dizilerini yer değiştirmek → doğru ADC’den sıcaklık değil, sıcaklıktan ADC hesaplar; T_dogru binlerce çıkar → ilk dizi ADC (bağımsız), ikinci dizi sıcaklıktır.',
        'NTC ile 10 kΩ’un yerini değiştirmek → ADC ısındıkça azalır, bütün modeller ters yönde çalışır → tablo hangi bağlantıyla alındıysa öyle ölç.',
        'Sxx yerine Sxx/n kullanıp Sxy’yi bölmemek → eğim 5 kat büyük çıkar → iki toplam aynı biçimde bölünmeli ya da hiç bölünmemelidir.',
      ],
      questions: [
        '10 °C’de T_dogru ile T_beta’nın hatasını hesapla; hangisi dışa uzatmada güvenilir?',
        'Isınınca duyarlık (°C başına ADC değişimi) 35–40 °C aralığında 20–25 °C aralığına göre nasıl değişiyor? Tablodan hesapla.',
        'Kalibrasyon noktalarından birinde 10 basamaklık okuma hatası olsaydı interpolasyon mu, doğru uydurma mı daha çok etkilenirdi?',
        'Kalibrasyon neden iki uçtan birer noktayla değil de beş noktayla yapılır?',
      ],
      answers: [
        `T_dogru: ${n(dogru30(adc30(10)) - 10, 2)} °C; T_beta: ≈ 0,05 °C. Beta modeli fiziksel bağıntıya uyduğu için aralık dışında da güvenilirdir; doğru yalnız uydurulduğu bölgede iyidir.`,
        '20–25 °C: (511 − 454)/5 = 11,4 basamak/°C; 35–40 °C: (669 − 620)/5 = 9,8 basamak/°C. Eğri yatıklaştığı için duyarlık ≈ %14 azalır.',
        'İnterpolasyon: o noktaya komşu aralıklarda hatanın tamamı sonuca geçer. En küçük kareler hatayı beş noktaya yayar; sonuç daha az oynar.',
        'İki nokta yalnız bir doğru verir ve ölçüm hatasını ele vermez. Fazla nokta hem rastgele hatayı ortalar hem de artıklardan modelin uygun olup olmadığını gösterir.',
      ],
      extend: [
        'Programa artıkların karekök ortalamasını (RMS hata) hesaplayan bir satır ekle; doğru ve Beta modeli için karşılaştır.',
        'Doğru yerine ikinci dereceden bir çok terimli uydur: 3 × 3 normal denklemleri 30.2’deki Gauss işlevinle çöz.',
        'Bölücü direncini 4,7 kΩ yap, tabloyu beş sıcaklıkta yeniden ölç ve en duyarlı bölgenin hangi yöne kaydığını bul.',
      ],
    },
    uses: [
      'Dijital termometre, buzdolabı ve 3B yazıcı ucu gibi NTC’li ürünlerde tablo ya da Beta/Steinhart–Hart modeli kullanılır.',
      'Tartı ve basınç sensörleri üretimde birkaç bilinen yükle ölçülür; eğim ve kesim belleğe yazılır.',
      'Analitik kimyada derişim, bilinen örneklere uydurulan kalibrasyon doğrusundan okunur.',
      'Pil göstergelerinde gerilim–doluluk eğrisi parça parça doğrusal bir tabloyla temsil edilir.',
    ],
    extend: [
      'Steinhart–Hart denklemini öğren; üç kalibrasyon noktasından üç katsayıyı çöz ve Beta modeliyle farkını geniş aralıkta karşılaştır.',
      'Kübik eğri (spline) interpolasyonunu incele ve beş noktalı tabloda doğrusal interpolasyonla farkını hesapla.',
      'Belirleme katsayısı R² ve artık grafiğinin model seçiminde nasıl kullanıldığını araştır.',
    ],
  },
};

// ------------------------------------------------------------------ Seviye 31: mikrodenetleyici mimarisi

// 31.1: çıkış pini 25 Ω, kırmızı LED ≈ 1,8 V; iç pull-up simülatör modelindeki değer
const iPin = (vf) => (5 - vf) / (25 + 470);
const vPu = (rt) => (5 * rt) / (rt + 35000);
// 31.3: 2 ms aralıklı sıçramada R_f–C_f çıkışı
const TAU31 = 10000 * 2.2e-6;
const E2 = Math.exp(-0.002 / TAU31);
let vSic = 5;
for (const hedef of [0, 5, 0, 5]) vSic = hedef + (vSic - hedef) * E2;
const tDus = 0.008 + TAU31 * Math.log(vSic / 1.5);
// 31.4: 10 bit, 5 V
const LSB31 = 5 / 1024;
const vBol = (r2) => (5 * r2) / (10000 + r2);
// 31.5: hedef 4800 baud
const TB48 = 1 / 4800;

const L31 = {
  'l31-port': {
    lab: {
      aim: 'Çıkış pininin iç direncini R0 = 470 Ω yükte yeniden doğrulamak, iç pull-up’ın iki farklı dirençle oluşturduğu gerilimi ölçmek ve ÖZEL VEYA maskesinin yalnız istenen bitleri çevirdiğini göstermek.',
      theory: [
        'HIGH seviyesindeki çıkış, 5 V ile pin arasında küçük bir dirençtir (R_çıkış = 25 Ω). Pin gerilimi V = 5 − I·R_çıkış: akım arttıkça düşer.',
        'LED akımı I = (5 − V_F)/(R_çıkış + R0). Kırmızı LED’in V_F’si birkaç miliamperde ≈ 1,8 V alınır.',
        'INPUT_PULLUP kipindeki pin, 5 V’a büyük bir iç dirençle (R_pu) bağlıdır; R_test ile birlikte V = 5·R_test/(R_test + R_pu) bölücüsünü kurar.',
        'Giriş, 1,5 V’un altında 0, 3 V’un üstünde 1 okunur; arası belirsizdir. Dış direnç küçüldükçe pin güvenle 0’a çekilir.',
        'Maskeyle ÖZEL VEYA: maskede 1 olan bit terslenir, 0 olan bit değişmez. Aynı maske ikinci kez uygulanırsa başlangıç değeri geri gelir.',
      ],
      design: [
        DHEAD,
        ['R0', '470 Ω', 'LED akımını yaklaşık yarıya indirir; pin gerilimi 5 V’a yaklaşır'],
        ['Pin akımı', u(iPin(1.8) * 1e3, 1, 'mA'), '(5 − 1,8)/(25 + 470); 20 mA önerilen sınırın çok altında'],
        ['R_test', '22 kΩ ve 4,7 kΩ', 'Biri belirsiz bölgeye düşer, öteki kesin 0 verir'],
        ['Maske', '0b0101', 'bit 0 ve bit 2’yi çevirir, bit 1 ve bit 3’e dokunmaz'],
      ],
      procedure: [
        'Başlangıç programı çalışırken R0’ı 470 Ω yap; V_pin8 multimetresini oku.',
        '(5 − V_pin8)/25 Ω ile pin akımını hesapla.',
        'R_test’i 22 kΩ yap; V_pin4’ü oku. Bu gerilimin 1,5–3 V arasında kaldığını ve Seri monitördeki PD4 değerine güvenilemeyeceğini not et.',
        'R_test’i 4,7 kΩ yap; V_pin4’ü yeniden oku ve pinin artık kesin 0 olduğunu gör.',
        'Programda portb başlangıç değerini 0b1100 yap ve setup() içinde portYaz() satırından önce portb ^= 0b0101; satırını ekle.',
        'Çalıştır; Seri monitördeki PORTB değerini ve hangi LED’lerin yandığını yaz.',
        'Aynı satırı bir kez daha ekleyip PORTB’nin 1100’e döndüğünü gözle.',
      ],
      expected: [
        HEAD,
        ['V_pin8 (R0 = 470 Ω, LED0 yanık)', u(5 - 25 * iPin(1.8), 2, 'V'), '4,84 V'],
        ['LED0 akımı (R0 = 470 Ω)', u(iPin(1.8) * 1e3, 2, 'mA'), '6,38 mA'],
        ['V_pin4 (R_test = 22 kΩ)', u(vPu(22000), 2, 'V'), '1,93 V'],
        ['V_pin4 (R_test = 4,7 kΩ)', u(vPu(4700), 3, 'V'), '0,592 V'],
        ['PORTB (0b1100 ^ 0b0101)', (0b1100 ^ 0b0101).toString(2), '1001'],
      ],
      errors: [
        'portb = 0b0101 yazmak → istenen bitler kurulur ama öbürleri de silinir → yalnız |=, &= ~ ve ^= ile maskele.',
        'portb değişkenini değiştirip portYaz() çağırmamak → Seri monitör yeni değeri yazar, LED’ler eski halinde kalır → her değişiklikten sonra portYaz() çağır.',
        'INPUT_PULLUP yerine INPUT kullanmak → R_test pini 0 V’a çeker, V_pin4 hep 0 V çıkar → pinMode(4, INPUT_PULLUP) olmalı.',
        'LED’i dirençsiz bağlamak → pin akımı yalnız 25 Ω ile sınırlanır, 100 mA’yı aşar ve pin sınırı (40 mA) aşılır → her LED’e seri direnç koy.',
      ],
      questions: [
        'R0 220 Ω’dan 470 Ω’a çıkınca pinin iç direncinde harcanan güç nasıl değişir? 470 Ω için hesapla.',
        'R_test = 22 kΩ iken PD4 neden kimi gerçek kartta 0, kiminde 1 okunabilir?',
        'bit 3’ü kurup aynı satırda bit 2’yi temizleyen tek bir C ifadesi yaz (portb üzerinde).',
        '0b1100 ^ 0b0101 işlemini bit bit yaz; hangi bitler değişti?',
        'Pull-up direnci küçük (ör. 1 kΩ) seçilseydi pile bağlı bir düğmeli devrede ne kaybedilirdi?',
      ],
      answers: [
        `P = I²·25 Ω ≈ (${n(iPin(1.8) * 1e3, 1)} mA)²·25 Ω ≈ ${n(iPin(1.8) ** 2 * 25 * 1e3, 1)} mW. Akım yaklaşık yarıya indiği için güç yaklaşık dörtte birine iner.`,
        '1,93 V, V_IL = 1,5 V ile V_IH = 3 V arasındadır. Gerçek eşik bu bölgede bir yerdedir ve parçadan parçaya, sıcaklığa göre değişir; gürültü de sonucu değiştirir.',
        'portb = (portb & ~(1 << 2)) | (1 << 3); Önce temizleme VE’si, sonra kurma VEYA’sı uygulanır; öbür bitler korunur.',
        '1^0 = 1, 1^1 = 0, 0^0 = 0, 0^1 = 1 → 1001. Yalnız maskede 1 olan bit 2 ve bit 0 terslendi.',
        'Düğme basılıyken pull-up üzerinden 5 V/1 kΩ = 5 mA akar; pil boşuna tükenir. Büyük direnç akımı mikroamperlere indirir, ama gürültüye duyarlılığı artırır.',
      ],
      extend: [
        'Çıkışı LOW yapıp LED’i 5 V’a bağla (akım pine girer); pin gerilimini ölç ve iç direncin bu yönde de benzer olduğunu göster.',
        'portYaz() yerine yalnız değişen bitleri yazan bir sürüm hazırla: degisen = eski ^ yeni; döngüde degisen bitini sınayıp digitalWrite çağır.',
        'D4 yerine bir düğme bağla, pini maskeyle sına ve düğmeye her basışta bit 1’i çeviren programı yaz.',
      ],
    },
    uses: [
      'Tuş takımı ve LED matrisi tarayan her programda satırlar maskeyle kurulur, sütunlar maskeyle sınanır.',
      'I2C hattındaki dış pull-up dirençleri aynı bölücü ve eşik hesabıyla seçilir; iç pull-up çoğu zaman yetersiz kalır.',
      'Kaçak akım izleme: nemli bir kablo pull-up’lı girişi belirsiz bölgeye çekebilir; bu yüzden dış ortamda daha küçük pull-up kullanılır.',
      'Röle ve sürücü kartlarında tek yazmaca yazarak bütün çıkışların aynı anda değişmesi sağlanır.',
    ],
    extend: [
      'Gerçek kartta DDRB, PORTB ve PINB yazmaçlarını doğrudan kullanan programı yaz; digitalWrite ile süre farkını osiloskopla ölç.',
      'ATmega328P veri sayfasındaki çıkış gerilimi–akım eğrilerinden 5 V ve 3 V beslemede R_çıkış’ı kestir.',
      'Kesme içinde ve ana döngüde aynı PORT yazmacına maskeyle yazmanın yol açtığı yarış durumunu ve sbi/cbi komutlarının neden güvenli olduğunu araştır.',
    ],
  },
  'l31-zamanlayici': {
    lab: {
      aim: 'delayMicroseconds() ile üretilen dalganın iki yarısının neden eşit olmadığını mantık analizöründe ölçmek; planlanan ana ekleme yönteminin farklı yarım periyotlarda doğru frekansı koruduğunu göstermek.',
      theory: [
        'Beklemeli dalgada her yarı, bekleme süresi + o yarıda yürütülen deyimlerin süresi kadardır. Simülatörde her deyim ≈ 4 µs sayılır.',
        'Başlangıç programında yüksek yarıda 2, alçak yarıda 5 deyim vardır: alçak yarı daha uzundur ve görev oranı %50’nin altına iner.',
        'Donanım karşılığı CTC kipidir: OC pini her eşleşmede çevrilirse f = f_clk/[2·N·(1 + OCR)] olur.',
        'Planlanan ana ekleme (sonraki += YARIM) her kenarı bir öncekinin planına göre kurar. Kenarlar birkaç mikrosaniye seğirebilir ama ortalama periyot tam 2·YARIM’dır.',
        'YARIM çok küçülürse döngü bir yarım periyoda yetişemez; sınırı döngünün en uzun süren turu belirler.',
      ],
      design: [
        DHEAD,
        ['Bekleme', '200 µs', 'Dersteki 500 µs’den kısa: deyim sürelerinin payı büyür ve kolay görülür'],
        ['YARIM = 250 µs', u(1e6 / 500, 0, 'Hz'), '1/(2·250 µs)'],
        ['YARIM = 100 µs', u(1e6 / 200, 0, 'Hz'), '1/(2·100 µs); analizörde 0,1 ms/bölme uygun olur'],
        ['Donanım karşılığı (5 kHz, N = 8)', 'OCR = 199', '16 MHz/(2·8·5000) − 1'],
      ],
      procedure: [
        'Başlangıç programındaki iki delayMicroseconds(500) satırını 200 yap ve çalıştır; Seri monitörden Periyot değerini oku.',
        'Analizörün zaman ölçeğini 0,1 ms/bölmeye getir; D0’ın yüksek ve alçak bölümlerinin süresini bölme çizgilerinden oku. Aradaki küçük fark için birkaç periyodu karşılaştır.',
        'Yüksek ve alçak süreleri topla; Seri monitördeki periyotla aynı olduğunu göster.',
        'Birinci görevde yazdığın karşılaştırmalı programa geç; YARIM değerini 250 yap ve periyodu oku.',
        'YARIM değerini 100 yap; analizörden frekansı bul.',
        'Analizörde kenarların bölme çizgilerine göre konumunu izle: tek tek kenarlar birkaç mikrosaniye seğirse de dalganın genel ritminin kaymadığını gör.',
      ],
      expected: [
        HEAD,
        ['Periyot (delayMicroseconds(200) ile)', '428 µs', '428 µs'],
        ['Yüksek seviyede kalma süresi (analizör)', u(200 + 2 * 4, 0, 'µs'), '208 µs'],
        ['Alçak seviyede kalma süresi (analizör)', u(200 + 5 * 4, 0, 'µs'), '220 µs'],
        ['Periyot (planlanan ana ekleme, YARIM = 250)', u(2 * 250, 0, 'µs'), '500 µs'],
        ['Frekans (planlanan ana ekleme, YARIM = 100)', u(1e6 / 200, 0, 'Hz'), '5000 Hz'],
      ],
      errors: [
        'Değişkenleri int tanımlamak → micros() birkaç on milisaniyede int sınırını aşar, dalga düzensizleşir → zaman değişkenleri unsigned long olmalı.',
        'if (micros() >= sonraki) yazmak → micros() yaklaşık 70 dakikada sıfırlanınca karşılaştırma bozulur → farkı işaretli sayıya çevirip sıfırla karşılaştır.',
        'Döngüye uzun bir Serial.print dizisi eklemek → yarım periyot kaçırılır, analizörde ara sıra çok kısa darbeler görünür → yazdırmayı seyrek ve kısa tut.',
        'Analizörde zaman ölçeğini geniş bırakmak → darbeler üst üste görünür, süre okunamaz → 0,1 ms/bölmeye in.',
      ],
      questions: [
        '200 µs’lik beklemeli dalganın görev oranını ölçtüğün sürelerden hesapla.',
        'Beklemeyi kısaltarak periyodu 400 µs’ye ayarlamak mümkündür. Bu çözüm neden kırılgandır?',
        'Timer1 ile aynı 2 kHz dalga N = 8’de hangi OCR1A değeriyle elde edilir?',
        'Planlanan ana ekleme yönteminde bir kenar 12 µs geç kalırsa bir sonraki kenar da geç mi olur?',
        '16 MHz’de N = 1 seçilirse 16 bitlik Timer1 ile çevirme kipinde inilebilecek en düşük frekans yaklaşık kaç hertzdir?',
      ],
      answers: [
        `208/(208 + 220) = ${pct((100 * 208) / 428, 1)}. Yarılar eşit bekleme içerse de alçak yarıda daha çok deyim yürütülür.`,
        'Programa bir satır eklendiğinde ya da derleyici kodu farklı ürettiğinde deyim süresi değişir ve ayar bozulur. Zamanlamayı program yükünden bağımsız kılmak gerekir.',
        `OCR1A = 16 000 000/(2·8·2000) − 1 = ${16e6 / (2 * 8 * 2000) - 1}.`,
        'Hayır. Bir sonraki eşleşme anı gecikmeye değil plana göre kuruludur; o kenar yalnız kendi gecikmesi kadar kayar. Yanlış olan tek aralık kısalır, ortalama korunur.',
        `f = 16 MHz/(2·65 536) ≈ ${n(16e6 / 2 / 65536, 0)} Hz. Daha düşük frekans için ön bölücü büyütülür.`,
      ],
      extend: [
        'İki ayrı sonraki değişkeniyle D8’de 2 kHz, D9’da 500 Hz üret; analizörün iki kanalında bağımsız olduklarını göster.',
        'Yüksek ve alçak yarı için ayrı süreler kullanarak %25 görev oranlı dalga üret (yazılımsal PWM) ve analizörde doğrula.',
        'Her kenarda micros() − sonraki farkının en büyüğünü sakla ve saniyede bir yazdır; seğirmeyi programın kendisine ölçtür.',
      ],
    },
    uses: [
      'Adım motoru sürücüleri adım darbelerini zamanlayıcı eşleşmesiyle üretir; seğirme titreşim ve ses olarak duyulur.',
      'millis() tabanlı “beklemesiz” programlar planlanan ana ekleme kalıbını kullanır; ölçüm aralığı aylarca kaymaz.',
      'Gerçek zamanlı işletim sistemlerinde vTaskDelayUntil çağrısı tam olarak aynı düşüncedir.',
      'Kızılötesi kumandaların 38 kHz taşıyıcısı CTC kipinde bir zamanlayıcıyla üretilir.',
    ],
    extend: [
      'Timer1’in giriş yakalama birimini (ICP1) öğren; dış bir işaretin periyodunu 62,5 ns çözünürlükle ölçmeyi planla.',
      'Hızlı PWM ve faz doğru PWM kiplerini karşılaştır; motor sürmede hangisinin neden seçildiğini araştır.',
      'Kristal ile seramik rezonatörün frekans hatasını ppm olarak karşılaştır ve bir günde kaç saniye kayma yaptıklarını hesapla.',
    ],
  },
  'l31-kesme': {
    lab: {
      aim: 'R_f–C_f süzgecinin sıçrama sırasındaki gerilimini osiloskopla izlemek, C_f = 2,2 µF’ın getirdiği gecikmeyi ölçmek ve yazılımla gidermede daha kısa bir sakinlik süresinin de çalıştığını sınamak.',
      theory: [
        'Emülatör her basışta hattı 2 ms aralıklarla birkaç kez aç–kapa yapar; süzgeç bu kısa darbelerde gerilimi ancak e^(−2 ms/τ) oranında değiştirebilir.',
        'Simülatörde Uno girişi 1,5 V’un altına inince 0, 3 V’un üstüne çıkınca 1 okur. Süzülmüş hat bu eşikleri yalnız gerçek basışta ve bırakışta geçer.',
        `τ = R_f·C_f = 10 kΩ · 2,2 µF = ${n(TAU31 * 1e3, 0)} ms. İlk 2 ms’lik darbede D2 yalnız 5·e^(−2/22) ≈ ${n(5 * E2, 2)} V’a iner.`,
        'Süzgecin bedeli gecikmedir: sıçrama bittikten sonra hattın 1,5 V’a inmesi τ·ln(V/1,5) sürer.',
        'Yazılımda aynı iş zaman damgasıyla yapılır: son kenardan sonra belirlenen süre boyunca yeni kenar gelmezse seviye “kararlı” kabul edilir.',
      ],
      design: [
        DHEAD,
        ['C_f', '2,2 µF', 'Sıçrama rahat bastırılır; gecikmesi de osiloskopta kolay ölçülecek kadar uzundur'],
        ['En uzun kabul edilebilir τ', '80 ms’den epey kısa', 'Basış ≈ 88 ms sürer; hat bu sürede 1,5 V’un altına inmelidir'],
        ['BEKLE', '5 ms', 'Sıçrama aralığından (2 ms) uzun, basış süresinden kısa'],
        ['Osiloskop', '50 ms/bölme, 1 V/bölme', 'Bir ekranda 500 ms: birkaç basış ve bırakış görünür'],
      ],
      procedure: [
        'Osiloskop ekle; CH1’i emülatörün D8’ine, CH2’yi ölçen Uno’nun D2’sine, GND’yi ortak toprağa bağla. 50 ms/bölme seç.',
        'C_f’yi 2,2 µF yap ve çalıştır. Bir basışın başlangıcını ekranda yakala.',
        'CH2’nin ilk sıçrama darbesinde kaç volta kadar indiğini oku.',
        'CH1’in ilk düşen kenarından CH2’nin 1,5 V’a inmesine kadar geçen süreyi ölç.',
        'Seri monitörden Suzgec sayacını oku; ardışık üç satırın aynı kaldığını denetle.',
        'Yazılımla giderme görevindeki programı yükle; BEKLE sabitini 5 yap ve Ham sayacını oku.',
        'BEKLE’yi 1 yap; sayacın yeniden büyüdüğünü gör ve nedenini osiloskoptaki 2 ms’lik darbelerle açıkla.',
      ],
      expected: [
        HEAD,
        ['D2’nin ilk sıçramadaki dibi', u(5 * E2, 2, 'V'), '4,55 V'],
        ['İlk kenardan D2’nin 1,5 V’a inmesine kadar', u(tDus * 1e3, 1, 'ms'), '31,0 ms'],
        ['Suzgec sayacı (C_f = 2,2 µF, 1 s)', '5', '5'],
        ['Ham sayacı (yazılımla, BEKLE = 5 ms, 1 s)', '5', '5'],
      ],
      errors: [
        'ISR içinde Serial.print ya da delay kullanmak → kesmeler uzar, öbür kenarlar kaçar ya da program kilitlenir → ISR’de yalnız bayrak ve zaman damgası tut.',
        'Paylaşılan değişkeni volatile tanımlamamak → derleyici değeri yazmaçta tutabilir, ana döngü değişikliği hiç görmez → volatile ekle.',
        'C_f’yi çok büyütmek (ör. 22 µF) → hat basış boyunca 1,5 V’a inemez, Suzgec 0 kalır → τ’yu basış süresinin çok altında tut.',
        'BEKLE’yi basış süresinden uzun seçmek → basış ve bırakış birbirine karışır, sayım eksilir → sıçrama süresi < BEKLE < basış süresi olmalı.',
      ],
      questions: [
        'Dört darbelik sıçrama bittiğinde D2 gerilimi kaç volttur? Adım adım hesapla.',
        'Süzgeç gecikmesi bir otomatın acil durdurma düğmesinde sorun olur mu?',
        'Süzgeçli hatta giriş eşiğinin histerezisi olmasaydı ne gözlenebilirdi?',
        'BEKLE = 5 ms ile basışın algılanması kaç milisaniye gecikir? RC çözümüyle karşılaştır.',
        'millis() ISR içinde artmaz. Zaman damgası yine de neden doğru çalışır?',
      ],
      answers: [
        `5 → ${n(5 * E2, 2)} (2 ms alçak) → ${n(5 - (5 - 5 * E2) * E2, 2)} (2 ms yüksek) → … dört darbe sonunda ≈ ${n(vSic, 2)} V. Hat neredeyse hiç yerinden oynamaz.`,
        'Birkaç on milisaniye insan için fark edilmez, ama hızlı makinelerde önemlidir. Acil durdurma zaten mikrodenetleyiciye bırakılmaz; gücü doğrudan kesen kontaklı bir devre kullanılır.',
        'Hat eşikten yavaş geçtiği için küçük bir gürültü onu eşiğin iki yanına taşır; tek basışta birkaç kesme oluşur. Histerezis (1,5 V/3 V) bunu engeller.',
        `Son sıçrama ilk kenardan ≈ 8 ms sonradır; üzerine 5 ms eklenince ≈ 13 ms. RC çözümünde ölçülen gecikme ≈ ${n(tDus * 1e3, 0)} ms’dir: yazılım daha hızlıdır.`,
        'ISR çok kısadır; millis() kesmeden hemen önceki değerini korur ve en çok 1 ms eskidir. Milisaniyelik karşılaştırmalar için bu yeterlidir.',
      ],
      extend: [
        'Bırakış anındaki yükselen kenarın gecikmesini de ölç (3 V eşiği) ve düşen kenarla farkını hesapla.',
        'Süzgeç ile girişin arasına 74HC14 Schmitt evirici koy; kesme kenarını RISING yaparak sayımı karşılaştır.',
        'Programa uzun basış algılaması ekle: hat 50 ms’den uzun LOW kalırsa ayrı bir sayaç artsın.',
      ],
    },
    uses: [
      'Klavye, asansör ve otomat düğmelerinin hepsinde sıçrama giderme vardır; çoğu yazılımda 5–20 ms’lik bekleme kullanılır.',
      'Rüzgâr ve yağmur ölçerlerin manyetik anahtarları sıçrar; kesme sayacı süzgeçsiz kullanılırsa yağış fazla görünür.',
      'Motor kodlayıcıları kesmeyle sayılır; ISR süresi en yüksek dönüş hızını sınırlar.',
      'Pilli cihazlarda işlemci uyur ve düğme kesmesiyle uyanır; yoklama yapılsaydı pil haftalar yerine günler dayanırdı.',
    ],
    extend: [
      'ATmega328P’de pin değişim kesmesini (PCINT) ve INT0/INT1’den farkını öğren; 20 pinin hepsinden kesme alma yöntemini planla.',
      'Halka tampon (ring buffer) ile ISR–ana döngü veri aktarımını yaz ve tek üretici–tek tüketici durumunda neden kilit gerekmediğini açıkla.',
      'Kesme gecikmesini etkileyen etkenleri (öncelik, noInterrupts bölümleri, uzun ISR) bir zaman çizelgesinde göster.',
    ],
  },
  'l31-adc': {
    lab: {
      aim: 'Farklı bölücü oranlarında ADC kodunu hesaplayıp ölçmek, daha küçük bir uğultunun kaç basamaklık yayılım yaptığını bulmak ve tam periyot ortalamasının genlikten bağımsız çalıştığını göstermek.',
      theory: [
        'Kod, girişin referansa oranının 2ᴺ basamağa bölünmüş halidir: N_kod = ⌊V·1024/V_ref⌋; bir basamak V_ref/1024’tür.',
        'R1–R2 bölücüsü referansla aynı 5 V’tan beslenir: kod yalnız R2/(R1 + R2) oranına bağlıdır, 5 V’un tam değeri sonuçtan düşer.',
        'Tek örneklerle okunan uğultunun yayılımı, tepe-tepe gerilimin basamak sayısıdır: 2·A/LSB.',
        'Uğultunun tam bir periyoduna eşit aralıklarla yayılan örneklerin ortalamasında sinüs terimleri birbirini götürür; sonuç genlikten bağımsız olarak DC değerdir.',
        'Multimetrenin 10 MΩ’luk girişi ve pinlerin iç direnci bölücüyü çok az yükler; okunan kod hesaptan bir basamak farklı çıkabilir.',
      ],
      design: [
        DHEAD,
        ['R2 = 2,2 kΩ', u(vBol(2200), 3, 'V'), 'Ölçeğin alt bölümü: bir basamağın payı büyür'],
        ['R2 = 15 kΩ', u(vBol(15000), 2, 'V'), 'Ölçeğin ortasının üstü'],
        ['Kaynak direnci (R1 ‖ R2)', u(par(10000, 15000) / 1e3, 1, 'kΩ'), 'ADC için önerilen 10 kΩ sınırının altında'],
        ['Uğultu', '0,1 V tepe, 50 Hz', 'Dersteki genliğin yarısı: yayılımın genlikle doğru orantılı olduğunu gösterir'],
      ],
      procedure: [
        'R2’yi 2,2 kΩ yap; V_A0 multimetresini ve Seri monitördeki Kod değerini oku.',
        'Ölçtüğün gerilimden beklenen kodu hesapla ve okunanla karşılaştır.',
        '“Sensör + uğultu” jeneratörünün genliğini 0,1 V yap; Tepe-tepe değerini oku.',
        'R2’yi 15 kΩ yap; kodu yeniden hesapla ve oku.',
        'Derste yazdığın ortalamalı oku() işlevini yükle; uğultu genliğini 0,5 V’a çıkar.',
        'Tepe-tepe değerinin yine birkaç basamağı geçmediğini gör.',
        'Uğultu frekansını 60 Hz yap; ortalamanın artık uğultuyu bastıramadığını gözle ve 50 Hz’e dön.',
      ],
      expected: [
        HEAD,
        ['V_A0 (R2 = 2,2 kΩ)', u(vBol(2200), 3, 'V'), '0,901 V'],
        ['Kod (R2 = 2,2 kΩ)', `${Math.floor(vBol(2200) / LSB31)}`, '184'],
        ['Tepe-tepe (uğultu 0,1 V, tek örnek)', `${Math.round(0.2 / LSB31)} LSB`, '41'],
        ['Kod (R2 = 15 kΩ)', `${Math.floor(vBol(15000) / LSB31)}`, '613'],
      ],
      errors: [
        'V_ref olarak 5,00 V varsaymak, oysa USB 4,7 V vermek → mutlak gerilim hesabı %6 sapar ama bölücünün kodu değişmez → oranlı ölçüm kullan ya da V_ref’i ölç.',
        'Sensör toprağını Uno toprağına bağlamamak → kodlar rastgele oynar → bütün GND’leri birleştir.',
        'Örnekleri beklemeden art arda almak → ortalama yalnız o anki gerilimi verir, yayılım azalmaz → örnekleri tam periyoda yay.',
        'toplam değişkenini int tanımlamak → 16 örnekte taşmaz ama 64 örnekte 32 767’yi aşar, sonuç negatif çıkar → long kullan.',
        '10 kΩ’dan çok büyük bölücü dirençleri seçmek → örnekle-tut kondansatörü dolamaz, gerçek kartta kod düşük çıkar → dirençleri küçült ya da izleyici op-amp ekle.',
      ],
      questions: [
        'R2 = 2,2 kΩ’da bir basamaklık hata ölçülen gerilimin yüzde kaçıdır? R2 = 15 kΩ’da?',
        'Uğultu 0,5 V tepe olsaydı tek örneklerin yayılımı kaç basamak olurdu?',
        'V_ref olarak 1,1 V iç referans seçilirse bir basamak kaç milivolt olur ve A0’daki 0,9 V’luk işaret hangi kodu verir?',
        '60 Hz uğultuda aynı ortalama neden işe yaramaz? 50 Hz ve 60 Hz’in ikisini birden bastıracak pencere kaç milisaniyedir?',
        'Rastgele (beyaz) gürültüde 16 örneğin ortalaması gürültüyü kaç kat azaltır?',
      ],
      answers: [
        `1 LSB/${n(vBol(2200), 3)} V ≈ ${pct((100 * LSB31) / vBol(2200), 2)}; 1 LSB/3,00 V ≈ ${pct((100 * LSB31) / vBol(15000), 2)}. Küçük işaretlerde bağıl hata büyür.`,
        `Tepe-tepe 1 V, ölçeğin beşte biridir: 1024/5 ≈ ${Math.round(1 / LSB31)} basamak.`,
        `1,1 V/1024 = ${n((1.1 / 1024) * 1e3, 2)} mV. Kod ≈ ${n(vBol(2200) / 1.1, 2)} · 1024 ≈ ${Math.floor((vBol(2200) / 1.1) * 1024)}: aynı işaret 4,5 kat daha ince okunur.`,
        '20 ms, 60 Hz’in 1,2 periyodudur; artık 0,2 periyotluk bölüm götürülmeden kalır. 100 ms seçilirse 50 Hz’in 5, 60 Hz’in 6 tam periyodu sığar ve ikisi de sıfırlanır.',
        '√16 = 4 kat (gürültünün RMS değeri). Periyodik uğultudaki tam yok olmadan farklı olarak rastgele gürültü yalnız azalır.',
      ],
      extend: [
        'Programa hareketli ortalama ekle: son 16 örneği halka tamponda tut ve her yeni örnekte toplamı güncelle.',
        'Aşırı örnekleme dene: 16 örneğin toplamını 4’e bölerek 12 bitlik bir kod üret; uğultunun buna neden yardım ettiğini açıkla.',
        'R2 yerine NTC koyup kodu sıcaklığa çevir (30.5 dersindeki Beta modeli).',
      ],
    },
    uses: [
      'Potansiyometre ve NTC gibi oranlı sensörler referansla aynı kaynaktan beslenir; besleme oynasa da okuma değişmez.',
      'Tartı ve multimetrelerin çevrim süresi 20 ms’nin (ve 16,7 ms’nin) katı seçilir; şebeke uğultusu böyle sıfırlanır.',
      'Pil gerilimi izleme devrelerinde bölücü direnci ile kaçak akım arasında bu deneydeki ödünleşim yapılır.',
      'Ses kartları ve osiloskoplarda bit sayısı en küçük görülebilir işareti belirler.',
    ],
    extend: [
      'Sigma–delta çeviricinin çalışma ilkesini öğren ve SAR ile hız–çözünürlük bakımından karşılaştır.',
      'ATmega328P’nin gürültü azaltma uykusunu (ADC Noise Reduction) araştır; hangi gürültüyü neden azalttığını açıkla.',
      'Örtüşme (aliasing): ADC girişine neden alçak geçiren süzgeç konduğunu ve köşe frekansının nasıl seçildiğini hesapla.',
    ],
  },
  'l31-uart': {
    lab: {
      aim: 'Yazılımsal UART vericiyi 4800 baud’a uyarlamak: bit süresini ölçüp hız hatasını bulmak, beklemeyi düzelterek hatayı küçültmek ve çerçeve süresini doğrulamak.',
      theory: [
        `Bir bit 1/baud sürer: 4800 baud’da T_bit = ${n(TB48 * 1e6, 1)} µs. 8N1 çerçeve 10 bittir (başlangıç + 8 veri + bitiş).`,
        'digitalWrite ve döngü deyimleri de süre harcar: gerçek bit süresi, BIT_US ile bu eklentinin toplamıdır. Eklenti baud’a bağlı değildir.',
        'Bağıl hız hatası = T_gerçek/T_bit − 1. Alıcı yalnız başlangıç kenarında eşzamanlandığı için hata bit bit birikir.',
        'Düzeltme: BIT_US = T_bit − eklenti. Eklentiyi tahmin etmek yerine ölç: ölçülen bit süresi − BIT_US.',
        'Donanım UART’ında bit süresini UBRR bölücüsü belirler; tam sayıya yuvarlama küçük bir hata bırakır.',
      ],
      design: [
        DHEAD,
        ['Hedef hız', '4800 baud', 'Dersteki hızın yarısı: deyim sürelerinin payı küçülür'],
        ['İlk bekleme', '208 µs', 'T_bit’in yuvarlanmışı; eklenti hesaba katılmamış'],
        ['Düzeltilmiş bekleme', '196 µs', 'Ölçülen 12 µs’lik eklenti düşüldü'],
        ['Donanım UBRR (16 MHz)', `${Math.round(16e6 / 16 / 4800 - 1)}`, '16 MHz/(16·4800) − 1, en yakın tam sayı'],
      ],
      procedure: [
        'Başlangıç programında BIT_US sabitini 208 yap ve çalıştır.',
        'Analizörde (0,1 ms/bölme) 0x55 çerçevesinin ardışık iki kenarı arasındaki bölmeleri say; bit süresini Seri monitördeki Bit satırıyla kesinleştir.',
        'Ölçülen bit süresinden BIT_US’yi çıkar: döngünün eklediği süreyi bul.',
        'Hız hatasını yüzde olarak hesapla; 9,5 bit sonunda kaç bitlik kayma olduğunu yaz.',
        'BIT_US’yi 196 yap; bit süresini yeniden ölç.',
        'Seri monitördeki Bit değerini 10 ile çarparak çerçeve süresini bul ve 10·T_bit ile karşılaştır.',
        'Karakteri U yerine başka bir harf yapıp analizördeki dalgadan veri bitlerini en düşük anlamlı bitten başlayarak oku.',
      ],
      expected: [
        HEAD,
        ['Bit süresi (BIT_US = 208)', u(208 + 3 * 4, 0, 'µs'), '220 µs'],
        ['Hız hatası (hedef 4800 baud, BIT_US = 208)', pct((220e-6 / TB48 - 1) * 100, 1), '%5,6'],
        ['Bit süresi (BIT_US = 196)', u(196 + 3 * 4, 0, 'µs'), '208 µs'],
        ['Çerçeve süresi (8N1, BIT_US = 196)', u(10 * TB48 * 1e3, 2, 'ms'), '2,09 ms'],
      ],
      errors: [
        'Verici ile alıcıda farklı hız seçmek → Seri monitörde anlamsız karakterler çıkar → iki tarafta da aynı baud ve aynı çerçeve biçimi olsun.',
        'Bitleri en anlamlıdan başlayarak göndermek → 0x55 yerine ters sıralı bayt (0xAA) okunur → UART en düşük anlamlı biti önce gönderir.',
        'Hattı boştayken LOW bırakmak → alıcı sürekli başlangıç biti görür, ilk karakter bozulur → setup() içinde TX’i HIGH yap.',
        'Bit döngüsünün içine Serial.print eklemek → bit süresi yüzlerce mikrosaniye uzar, çerçeve bozulur → ölçüm yazdırmayı çerçeve bittikten sonra yap.',
      ],
      questions: [
        'BIT_US = 208 ile 9,5 bit sonunda kayma kaç bittir? Alıcı için güvenli mi?',
        'BIT_US = 196 ile kalan hata yüzde kaçtır?',
        'Aynı 12 µs’lik eklenti 1200 baud’da düzeltilmezse hata yüzde kaç olur? Neden yavaş hızlarda sorun çıkmaz?',
        '8N1 ile 4800 baud’da saniyede en çok kaç karakter gönderilebilir? Eşlik biti eklenirse?',
        '0x55 karakteri baud ölçümü için neden kullanışlıdır?',
      ],
      answers: [
        `9,5 · ${n((220e-6 / TB48 - 1) * 100, 1)}/100 ≈ ${n(9.5 * (220e-6 / TB48 - 1), 2)} bit. Yarım biti aştığı için bitiş biti yanlış yerden örneklenir: güvenli değildir.`,
        `(208 − 208,33)/208,33 ≈ ${pct(-(208e-6 / TB48 - 1) * 100, 2)} (negatif yönde): bit çok az kısa, çerçeve sonunda kayma bitin yüzde ikisinden küçüktür.`,
        `T_bit = 833,3 µs → 12/833,3 ≈ ${pct((100 * 12) / (1e6 / 1200), 1)}. Eklenti sabit kaldığı için bit uzadıkça payı küçülür.`,
        `4800/10 = 480 karakter/s; 11 bitlik çerçevede 4800/11 ≈ ${Math.floor(4800 / 11)} karakter/s.`,
        'İkili karşılığı 01010101’dir; başlangıç ve bitiş bitleriyle birlikte her bit sınırında bir kenar oluşur, kenar aralığı doğrudan bit süresidir. Otomatik baud algılama da bunu kullanır.',
      ],
      extend: [
        'Vericiyi planlanan ana ekleme (31.2) ile yeniden yaz: BIT_US düzeltmesi gerekmeden doğru bit süresini elde et.',
        'İkinci bir Uno’yu alıcı yap: başlangıç kenarını kesmeyle yakala, 1,5 bit sonra örneklemeye başla ve gelen karakteri yazdır.',
        'Vericiyi 8N2 (iki bitiş biti) yap ve çerçeve süresindeki artışı analizörden ölç.',
      ],
    },
    uses: [
      'GPS alıcıları, Bluetooth ve GSM modülleri mikrodenetleyiciyle UART üzerinden konuşur; çoğu 9600 ya da 115200 baud kullanır.',
      'SoftwareSerial kitaplığı bu deneydeki düzeltmeyi derleyici ayarlarına göre önceden hesaplanmış tablolarla yapar.',
      'RS-485 ile çalışan sanayi cihazları (Modbus) aynı çerçeveyi uzun kablolarda farksal gerilimle taşır.',
      'Bootloader’lar otomatik baud algılama için bilinen bir karakterin kenarlarını ölçer.',
    ],
    extend: [
      'Kristal hatası ve UBRR yuvarlamasını birlikte hesaba katarak 115200 baud’un 16 MHz’de neden sorunlu olduğunu hesapla.',
      'Alıcıların 16 kat aşırı örnekleme ve çoğunluk oylaması yöntemini incele.',
      'Eşlik biti ile CRC-8’i karşılaştır: hangisi kaç bitlik hatayı yakalar? Modbus’ın CRC-16 seçiminin gerekçesini araştır.',
    ],
  },
};

// ------------------------------------------------------------------ Seviye 32: haberleşme kuramı

// 32.2: seri L–C–R; döngüde sargı 10 Ω ve iki jeneratörün 2 × 50 Ω iç direnci vardır
const RT2 = 390 + 10 + 100;
const CK2 = 0.12e-6;
const f2 = (c) => 1 / (2 * Math.PI * Math.sqrt(1 * c));
const q2 = (c) => Math.sqrt(1 / c) / RT2;
const vR2 = (f, c) => (2 * 390) / RT2 / Math.hypot(1, q2(c) * (f / f2(c) - f2(c) / f));
// 32.3: üçgen 0,5–4,5 V; süzgeç 10 kΩ – 0,47 µF, osiloskop girişi 1 MΩ
const D3 = (2 - 0.5) / 4;
const OSC3 = 1e6 / 1.01e6;
const fk3 = 1 / (2 * Math.PI * par(10000, 1e6) * 0.47e-6);
const mes3 = (1.6 * 1.25 * OSC3) / Math.hypot(1, 10 / fk3);
const dV3 = (5 * D3 * (1 - D3) * 1e-3) / (10000 * 0.47e-6);
// 32.4: tank L = 100 mH, C_t = 47 nF, R_s = 10 kΩ; kare dalganın temel bileşeni (4/π)·2,5 V
const [L4, C4, RE4] = [0.1, 47e-9, par(47000, 1e6)];
const f04 = 1 / (2 * Math.PI * Math.sqrt(L4 * C4));
const Z4 = Math.sqrt(L4 / C4);
const RP4 = par(RE4 / 2, 1e6, Z4 ** 2 / 1);
const vTank4 = ((4 / Math.PI) * 2.5 * RP4) / (RP4 + 10000);
const vZarf4 = vTank4 - 0.5;
const TAU4 = RE4 * 0.1e-6;
const tankH = (f) => {
  const b = 10000 * (2 * Math.PI * f * C4 - 1 / (2 * Math.PI * f * L4));
  const a = 1 + 10000 / par(1e6, Z4 ** 2);
  return { m: 1 / Math.hypot(a, b), p: -Math.atan2(b, a) };
};
const harm4 = (f, k) => ((4 / Math.PI) * 2.5 * tankH(k * f).m) / k;
const vSpace4 = Math.max(
  ...Array.from({ length: 2000 }, (_, i) => {
    let v = 0;
    for (let k = 1; k < 30; k += 2) v += harm4(900, k) * Math.sin((2 * Math.PI * k * i) / 2000 + tankH(900 * k).p);
    return v;
  }),
);
// 32.5: R_giriş = 10 kΩ + iki jeneratörün iç direnci
const RG5 = 10100;
const vUE = 2.5 * (1 + RG5 / 100000);
const vAE = 2.5 - (2.5 * RG5) / 101000;

const L32 = {
  'l32-am': {
    lab: {
      aim: 'Taşıyıcı 3 V ve yan bantlar 0,6 V ile kurulan AM dalgasının zarfını ölçmek, zarf dedektörünün çıkışını hesapla karşılaştırmak ve tek yan bant kapatıldığında zarfa ne olduğunu görmek.',
      theory: [
        'Seri bağlı üç sinüs toplanır: taşıyıcı A_c ve iki yan bant A_yb. Modülasyon indeksi m = 2·A_yb/A_c’dir.',
        `Zarfın sınırları A_c·(1 + m) ve A_c·(1 − m)’dir. A_c = 3 V, A_yb = 0,6 V için m = 0,4; zarf ${n(3 * 1.4, 1)} V ile ${n(3 * 0.6, 1)} V arasında 25 Hz ile salınır.`,
        'Dedektör çıkışının değişen bölümü zarfın tepe-tepesidir: 2·m·A_c. Diyot düşümü zarfın bütününü aşağı kaydırır, değişen bölümü az etkiler.',
        'Zaman sabiti taşıyıcı periyodundan (0,5 ms) çok uzun, zarfın en hızlı inişinden kısa olmalıdır: RC ≤ √(1 − m²)/(2π·f_m·m).',
        'Diyot yalnız pozitif tepelerde iletir. Üç jeneratörün 50 Ω’luk iç dirençleri (toplam 150 Ω) bu akım darbelerinde gerilim düşürür: CH1’in pozitif tepesi negatif tepesinden ≈ %8 küçük ölçülür.',
      ],
      design: [
        DHEAD,
        ['Modülasyon indeksi', n((2 * 0.6) / 3, 1), '2·0,6 V/3 V'],
        ['Zarfın izlenebildiği en büyük RC', u((Math.sqrt(1 - 0.16) / (2 * Math.PI * 25 * 0.4)) * 1e3, 1, 'ms'), '√(1 − m²)/(2π·25·m), m = 0,4'],
        ['C = 0,33 µF → RC', u(10000 * 0.33e-6 * 1e3, 1, 'ms'), 'Taşıyıcı periyodunun ≈ 7 katı ve üst sınırın altında'],
        ['Osiloskop', '10 ms/bölme', 'Bir ekranda 100 ms: 2,5 zarf periyodu'],
      ],
      procedure: [
        'Taşıyıcının genliğini 3 V, iki yan bandın genliğini 0,6 V yap; C’yi 0,33 µF seç.',
        'CH1’de dalganın en geniş olduğu yerde negatif tepeyi ve pozitif tepeyi ayrı ayrı oku.',
        'CH1’in en dar yerindeki genliği de oku; (V_max − V_min)/(V_max + V_min) ile m’yi hesapla (negatif tepeleri kullan).',
        'CH2’nin tepe-tepe değerini ölç ve 2·m·A_c ile karşılaştır.',
        'Alt yan bandın genliğini 0 V yap; CH1’in negatif tepesini yeniden oku.',
        'Tek yan bantlı dalganın zarfına bak: hâlâ 25 Hz ile salınır mı, genliği ne kadar değişti?',
        'Alt yan bandı 0,6 V’a geri al.',
      ],
      expected: [
        HEAD,
        ['CH1 negatif tepe (A_c = 3 V, yan bant 0,6 V)', u(3 * 1.4, 2, 'V'), '4,20 V'],
        ['CH1 pozitif tepe (dedektör bağlıyken)', u(3 * 1.4, 2, 'V'), '3,84 V'],
        ['CH2 tepe-tepe (C = 0,33 µF)', u(2 * 0.4 * 3, 2, 'V'), '2,35 V'],
        ['CH1 negatif tepe (alt yan bant kapalı)', u(3 + 0.6, 2, 'V'), '3,60 V'],
      ],
      errors: [
        'Yan bantların frekansını taşıyıcıya göre bakışımsız seçmek → zarf mesaj frekansında temiz salınmaz, iki ayrı vuru görünür → f_c − f_m ve f_c + f_m değerlerini kullan.',
        'Diyodu ters çevirmek → CH2 negatif zarfı verir → katot R ve C’ye bakmalıdır.',
        'C’yi çok küçük bırakmak → CH2 taşıyıcının yarım dalgalarını izler, sıfıra iner → RC’yi taşıyıcı periyodunun en az birkaç katı yap.',
        'Zaman ölçeğini 0,5 ms/bölmede bırakmak → yalnız taşıyıcı görünür, zarf fark edilmez → önce 10 ms/bölme ile zarfa, sonra kısa ölçekle taşıyıcıya bak.',
      ],
      questions: [
        'CH1’in pozitif tepesi neden kuramsal değerin ≈ %8 altında, negatif tepesi ise tam yerindedir?',
        'm = 0,4 iken toplam gücün yüzde kaçı yan bantlarda, yani mesajdadır?',
        'Alt yan bant kapatılınca zarfın sınırları ne olur? Alıcı yine de mesajı duyar mı?',
        'Mesaj 100 Hz olsaydı RC = 3,3 ms uygun kalır mıydı?',
        'CH2’nin en büyük değeri neden 4,2 V’tan küçüktür?',
      ],
      answers: [
        'Pozitif tepede diyot iletip kondansatörü doldurur; birkaç miliamperlik akım darbesi 150 Ω’luk toplam kaynak direncinde ≈ 0,36 V düşürür. Negatif tepede diyot kesimdedir, kaynak yüksüzdür.',
        `m²/(2 + m²) = 0,16/2,16 ≈ ${pct((100 * 0.16) / 2.16, 1)}. Gücün büyük bölümü bilgi taşımayan taşıyıcıdadır.`,
        'Zarf 3 + 0,6 = 3,6 V ile 3 − 0,6 = 2,4 V arasında kalır; salınım yarıya iner ama 25 Hz’lik mesaj duyulur. Zarf artık tam sinüs değildir, küçük bir bozulma oluşur.',
        `Üst sınır √(1 − 0,16)/(2π·100·0,4) ≈ ${n((Math.sqrt(0.84) / (2 * Math.PI * 100 * 0.4)) * 1e3, 1)} ms: 3,3 ms sınırın hemen altındadır; daha büyük m’de köşegen kırpılma başlar.`,
        'Schottky diyodun ileri düşümü (birkaç yüz milivolt) ve kaynak dirençlerindeki düşüm tepeden çıkar; kondansatör ancak bu kalan değere dolar.',
      ],
      extend: [
        'Schottky yerine 1N4007 koy; CH2’nin dibinin ve tepesinin ne kadar kaydığını ve küçük zarflarda bozulmanın nasıl arttığını ölç.',
        'CH2’nin ardına bir kondansatör–direnç yüksek geçiren ekle; DC kaymayı at ve yalnız mesajı göster.',
        'Taşıyıcıyı 0 V yap (çift yan bant, bastırılmış taşıyıcı); zarf dedektörünün neden mesajı 50 Hz olarak verdiğini açıkla.',
      ],
    },
    uses: [
      'Orta dalga radyo yayınları ve uçak–kule haberleşmesi hâlâ AM kullanır; alıcıları basit ve sağlamdır.',
      'Radyo kristal alıcısı bu devrenin aynısıdır: anten, LC, diyot, kulaklık; pil gerekmez.',
      'RFID kartları okuyucunun taşıyıcısını yükleyerek genliğini değiştirir; okuyucu zarfı izleyerek veriyi alır.',
      'Zarf dedektörü ses kompresörlerinde ve titreşim çözümlemesinde (rulman arızası) genlik değişimini çıkarmak için kullanılır.',
    ],
    extend: [
      'Eşevreli (senkron) demodülasyonu öğren: AM dalgasını yerel taşıyıcıyla çarpıp alçak geçirenden geçirmek m > 1’de neden çalışır?',
      'Tek yan bant (SSB) iletimin güç ve bant kazancını AM ile sayısal olarak karşılaştır.',
      'Bir AM dalgasının anlık gücünü hesapla ve vericinin tepe gücünün neden (1 + m)² ile büyüdüğünü göster.',
    ],
  },
  'l32-kanal': {
    lab: {
      aim: 'R = 390 Ω ile seri LC kanal seçicinin frekans yanıtını tek istasyonla nokta nokta ölçmek; bant genişliğini yarı güç noktasından bulmak ve C ile ayarın bant genişliğini değiştirmediğini göstermek.',
      theory: [
        'Seri devrede akımı R_t = R + R_sargı + iç dirençler sınırlar: 390 + 10 + 2·50 = 500 Ω.',
        'Rezonansta bobin ve kondansatörün reaktansları birbirini götürür; çıkış 2 V·R/R_t’ye çıkar.',
        'Rezonans dışında yanıt 1/√(1 + Q²·(f/f₀ − f₀/f)²) kadar küçülür; Q = √(L/C)/R_t.',
        'Yarı güç (−3 dB) noktalarında çıkış tepe değerinin 0,707 katıdır; iki nokta arasındaki uzaklık BW = R_t/(2πL)’dir.',
        'BW’de C yoktur: C ile başka bir frekansa ayar yapılırken bant genişliği sabit kalır, Q frekansla birlikte artar.',
      ],
      design: [
        DHEAD,
        ['R', '390 Ω', 'Toplam direnç tam 500 Ω olur; hesap kolaylaşır'],
        ['BW', u(RT2 / (2 * Math.PI), 1, 'Hz'), 'R_t/(2πL), L = 1 H'],
        ['C = 0,12 µF', u(f2(CK2), 0, 'Hz'), '1/(2π√(LC)); standart kondansatörle A’nın biraz altına ayarlı birinci kanal'],
        ['Q (C = 0,12 µF)', n(q2(CK2), 2), '√(L/C)/R_t = 2887/500'],
        ['f₀ (C = 68 nF)', u(f2(68e-9), 0, 'Hz'), 'İkinci kanal; R değişmediği için BW aynı kalmalı'],
      ],
      procedure: [
        'İstasyon B’nin genliğini 0 V yap; ölçüm sırasında yalnız A çalışsın. R’yi 390 Ω, C’yi 0,12 µF yap.',
        'İstasyon A’nın frekansını 460 Hz yap; CH2’nin tepe değerini oku (V₀).',
        'Frekansı 500 Hz’e, sonra 550 Hz’e çıkar; her birinde CH2’nin tepe değerini oku.',
        'Ölçümleri V₀’a böl ve yanıt eğrisini çiz. 0,707 düzeyine karşılık gelen frekansı bul.',
        'Üst yarı güç noktası ile f₀ arasını ikiyle çarparak bant genişliğini kestir.',
        'C’yi 68 nF yap (0,068 µF); A’yı 610 Hz’e ayarla ve tepe değerini oku.',
        'B’nin genliğini 2 V’a geri alıp iki istasyon birlikteyken CH2’nin görünüşünü izle.',
      ],
      expected: [
        HEAD,
        ['V_R tepe, 460 Hz (C = 0,12 µF)', u(vR2(460, CK2), 2, 'V'), '1,56 V'],
        ['V_R tepe, 500 Hz (C = 0,12 µF)', u(vR2(500, CK2), 2, 'V'), '1,10 V'],
        ['V_R tepe, 550 Hz (C = 0,12 µF)', u(vR2(550, CK2), 3, 'V'), '0,666 V'],
        ['V_R tepe, 610 Hz (C = 68 nF)', u(vR2(610, 68e-9), 2, 'V'), '1,55 V'],
      ],
      errors: [
        'Kaynakların 50 Ω’luk iç dirençlerini hesaba katmamak → hesaplanan Q ve genlik ölçülenden büyük çıkar → R_t’ye 2 × 50 Ω ekle.',
        'Frekansı değiştirir değiştirmez okumak → devre dar bantlı olduğundan genlik birkaç on milisaniyede oturur, okuma yanlış olur → dalga sabitlenene kadar bekle.',
        'C’yi µF yerine nF olarak girmek (68 µF) → rezonans 20 Hz’e düşer, CH2’de neredeyse hiç işaret kalmaz → 0,068 µF yaz.',
        'İki istasyon açıkken tepe-tepe okumak → komşu kanalın kalıntısı okumaya karışır → yanıt eğrisini tek istasyonla ölç.',
      ],
      questions: [
        '500 Hz ölçümünden V/V₀ oranını hesapla; bu nokta yarı güç noktasına ne kadar yakın?',
        '550 Hz’deki zayıflama kaç desibeldir?',
        'C = 68 nF ile Q kaç olur? BW değişti mi?',
        'Aynı devrede L yarıya (0,5 H), C iki katına çıkarılırsa f₀ ve BW nasıl değişir?',
        'Bir müzik yayını için 10 kHz bant gerekiyorsa 500 kHz’lik taşıyıcıda hangi Q uygundur?',
      ],
      answers: [
        `V/V₀ ≈ ${n(vR2(500, CK2) / vR2(460, CK2), 2)}. 0,707’ye çok yakın: üst yarı güç noktası ≈ ${n(f2(CK2) * (Math.sqrt(1 + 1 / (4 * q2(CK2) ** 2)) + 1 / (2 * q2(CK2))), 0)} Hz’tir.`,
        `20·log₁₀(V/V₀) ≈ ${n(20 * Math.log10(vR2(550, CK2) / 1.56), 1)} dB.`,
        `Q = √(1/68·10⁻⁹)/500 ≈ ${n(q2(68e-9), 2)}. BW = ${n(RT2 / (2 * Math.PI), 1)} Hz ile aynı kaldı; Q, 5,77’den yalnız f₀ büyüdüğü için arttı.`,
        'LC çarpımı değişmediğinden f₀ aynı kalır; BW = R_t/(2πL) iki katına çıkar, Q yarıya iner.',
        'Q = f₀/BW = 500/10 = 50. Daha büyük Q müziğin tiz bölümünü keser, daha küçüğü komşu istasyonu geçirir.',
      ],
      extend: [
        'R’yi 100 Ω yapıp aynı üç frekansta yeniden ölç; iki eğriyi üst üste çizerek seçiciliği karşılaştır.',
        'C’ye bir anahtarla ikinci bir kondansatör paralel bağla; tek anahtarla iki istasyon arasında geçen bir kanal seçici kur.',
        'İki LC devresini arka arkaya bağla (aralarında op-amp izleyici ile); 550 Hz’deki bastırmanın desibel olarak iki katına çıktığını göster.',
      ],
    },
    uses: [
      'Radyo ve televizyon alıcılarının giriş katı, istenen istasyonu bu tür bir LC devresiyle ayırır.',
      'Kablosuz şarj ve RFID bobinleri rezonansa ayarlanır; Q büyük olduğunda menzil artar ama veri hızı düşer.',
      'Elektrik hatlarında harmonik süzgeçleri belirli bir harmoniğe ayarlanmış seri LC kollarıdır.',
      'Metal dedektörü ve endüktif sensörlerde yakındaki metal, bobinin L ve Q değerini değiştirerek algılanır.',
    ],
    extend: [
      'Süperheterodin alıcıyı incele: ayarlı süzgeç yerine sabit ara frekans kullanmanın seçicilik sorununu nasıl çözdüğünü açıkla.',
      'Kristal ve seramik süzgeçlerin eşdeğer devresini (seri L–C–R + paralel C) öğren; Q değerlerini LC devresiyle karşılaştır.',
      'Tek LC devresinin yerine Butterworth ve Chebyshev bant geçirenlerin basamak ve komşu kanal başarımını karşılaştır.',
    ],
  },
  'l32-pwm': {
    lab: {
      aim: 'Üçgen–karşılaştırıcı modülatörün doluluk oranını 2,0 V mesajda ölçmek, C = 0,47 µF’lık süzgecin ortalamasını ve dalgacığını hesapla karşılaştırmak ve 10 Hz’lik bir mesajın ne kadar zayıfladığını bulmak.',
      theory: [
        'Mesaj 0,5–4,5 V’luk üçgenle karşılaştırılır: D = (v_m − 0,5)/4. Darbe dizisinin ortalaması D·5 V’tur.',
        'R–C alçak geçiren, taşıyıcının (1 kHz) büyük bölümünü atar. Kalan dalgacık ΔV ≈ 5·D·(1 − D)·T/(RC) olur.',
        'Mesaj da köşe frekansına göre biraz zayıflar: 1/√(1 + (f_m/f_k)²). C büyüdükçe dalgacık küçülür ama mesaj da zayıflar.',
        'Osiloskobun 1 MΩ’luk girişi R = 10 kΩ ile küçük bir bölücü kurar; CH2 ≈ %1 küçük okunur.',
        'Op-amp’ın yükselme hızı darbe kenarlarını yaklaşık 10 µs’ye yayar ve simülatörün zaman adımı dalgacığın sivri uçlarını yuvarlar: ölçülen dalgacık formülden ≈ %7 küçük çıkar.',
      ],
      design: [
        DHEAD,
        ['C', '0,47 µF', 'Dersteki başlangıç değerinin yaklaşık iki katı: dalgacık yarıya iner'],
        ['Köşe frekansı', u(1 / (2 * Math.PI * 10000 * 0.47e-6), 0, 'Hz'), '1/(2πRC); 10 Hz mesajın üstünde, 1 kHz taşıyıcının çok altında'],
        ['D (mesaj 2,0 V)', pct(100 * D3, 1), '(2,0 − 0,5)/4'],
        ['Mesaj 1,6 V tepe, 2,5 V kayma', '0,9–4,1 V', 'Üçgenin sınırları içinde: aşırı modülasyon yok'],
      ],
      procedure: [
        'C’yi 0,47 µF, mesajın DC kaymasını 2,0 V yap (genlik 0 V kalsın).',
        'CH1’de (0,5 ms/bölme) darbe genişliğini ve periyodu oku; doluluk oranını hesapla.',
        'CH2’nin ortalamasını oku ve D·5 V ile karşılaştır.',
        'CH2’nin V/bölme ayarını küçülterek dalgacığın tepe-tepesini ölç.',
        'Mesajı 10 Hz sinüs, genlik 1,6 V, kayma 2,5 V yap; 20 ms/bölmeye geç.',
        'CH2’deki 10 Hz’lik dalganın genliğini, dalgacığın ortasından geçirdiğin çizgiyle oku.',
        'Ölçtüğün genliği 1,25·1,6 V ile karşılaştır; aradaki kaybı köşe frekansıyla açıkla.',
      ],
      expected: [
        HEAD,
        ['CH1 doluluk oranı (mesaj 2,0 V)', pct(100 * D3, 1), '%37,5'],
        ['CH2 ortalaması (mesaj 2,0 V)', u(5 * D3 * OSC3, 2, 'V'), '1,86 V'],
        ['CH2 dalgacığı, tepe-tepe (C = 0,47 µF)', u(dV3, 3, 'V'), '0,232 V'],
        ['CH2’de 10 Hz genliği (mesaj 1,6 V)', u(mes3, 2, 'V'), '1,85 V'],
      ],
      errors: [
        'Mesaj genliğini 2 V’un üstüne çıkarmak → mesaj üçgenin dışına taşar, darbeler kaybolur ve CH2’nin tepeleri kırpılır → mesajı 0,5–4,5 V içinde tut.',
        'Mesajı (−), üçgeni (+) girişe bağlamak → çıkış tersine döner: mesaj artarken ortalama azalır → mesaj (+) girişe gider.',
        'Dalgacığı 20 ms/bölmede okumak → dalgacık kalın bir bant gibi görünür, tepe-tepe yanlış okunur → 0,5 ms/bölmeye in.',
        'C’yi birkaç mikrofarada çıkarmak → dalgacık kaybolur ama mesaj da belirgin zayıflar ve gecikir → köşe frekansını mesajın birkaç katında bırak.',
      ],
      questions: [
        'Ölçülen dalgacık neden formülden biraz küçüktür?',
        'Mesaj 2,5 V’a getirilse dalgacık büyür mü, küçülür mü?',
        '10 Hz’lik mesajın köşe frekansından ötürü kaybı yüzde kaçtır? 30 Hz olsaydı?',
        'Taşıyıcı 1 kHz yerine 10 kHz yapılırsa aynı C ile dalgacık ne olur? Op-amp açısından yeni sorun nedir?',
        'PWM’in anahtarı neden az ısınır da doğrusal bir yükselteç ısınır?',
      ],
      answers: [
        'Formül sıfır sürede geçen kenarlar varsayar. MCP6002’nin yükselme hızı (≈ 0,6 V/µs) 5 V’luk geçişi ≈ 8 µs’ye yayar; simülatör adımı da uçları yuvarlar. İkisi birlikte ≈ %7 azaltır.',
        `Büyür: D = %50 olur ve D·(1 − D) en büyük değerine (0,25) çıkar. ΔV ≈ ${n((5 * 0.25 * 1e-3) / 0.0047, 2)} V.`,
        `10 Hz: 1 − 1/√(1 + (10/${n(fk3, 0)})²) ≈ ${pct(100 * (1 - 1 / Math.hypot(1, 10 / fk3)), 0)}. 30 Hz: ≈ ${pct(100 * (1 - 1 / Math.hypot(1, 30 / fk3)), 0)}.`,
        'T on kat küçüldüğü için dalgacık on kat küçülür. Ancak 8 µs’lik kenarlar 100 µs’lik periyodun önemli bölümünü kaplar; çok dar ve çok geniş darbeler bozulur. Daha hızlı bir karşılaştırıcı gerekir.',
        'Anahtar açıkken gerilimi, kapalıyken akımı sıfıra yakındır; V·I çarpımı iki durumda da küçüktür. Doğrusal yükselteçte ikisi aynı anda büyüktür.',
      ],
      extend: [
        'Süzgeci iki kademeli yap (10 kΩ – 0,22 µF iki kez); aynı mesaj kaybında dalgacığın ne kadar azaldığını ölç.',
        'Üçgen yerine sinüs taşıyıcı kullan; D ile v_m arasındaki doğrusallığın bozulduğunu beş DC noktada göster.',
        'CH1 noktasını mantık düzeyinde bir MOSFET’in kapısına bağlayıp yükü sür (12 V lamba) ve mesajla parlaklık ayarı yap; MOSFET’in ısınmasını doğrusal sürmeyle karşılaştır.',
      ],
    },
    uses: [
      'D sınıfı ses yükselteçleri müziği yüzlerce kilohertzlik üçgenle karşılaştırıp darbelere çevirir; hoparlör ve LC süzgeç ortalamayı alır.',
      'Motor sürücüleri ve inverterler sinüs mesajla üçgen taşıyıcıyı karşılaştırarak (SPWM) değişken frekanslı akım üretir.',
      'Mikrodenetleyicide DAC olmayan kartlarda PWM + RC süzgeç yavaş değişen analog gerilim üretmek için kullanılır.',
      'Optik yalıtılmış ölçüm devreleri gerilimi darbe genişliğine çevirip optokuplörden geçirir; optokuplörün doğrusal olmaması sonucu bozmaz.',
    ],
    extend: [
      'PWM spektrumunu öğren: taşıyıcı ve katlarının çevresindeki yan bantların genliği m’ye nasıl bağlıdır?',
      'Sigma–delta modülatörünü incele ve gürültü biçimlendirmenin PWM’e göre üstünlüğünü araştır.',
      'Ölü zamanın yarım köprü inverterlerde çıkış gerilimine etkisini hesapla.',
    ],
  },
  'l32-fsk': {
    lab: {
      aim: 'FSK alıcısının tankını C_t = 47 nF ile yeni bir mark frekansına taşımak; tank ve zarf gerilimlerini, C_e = 0,1 µF’ın düşen kenar gecikmesini ölçmek ve space harmoniklerinin tanka etkisini görmek.',
      theory: [
        `Tank rezonansı f₀ = 1/(2π√(L·C_t)); C_t = 47 nF ile ${n(f04, 0)} Hz. Mark bu frekansa ayarlanır, space 900 Hz’de kalır.`,
        'Kare dalganın temel bileşeni (4/π)·2,5 V ≈ 3,18 V’tur. Rezonansta tank bir direnç gibi görünür ve R_s ile bölücü kurar.',
        'Tankı yükleyen asıl eleman dedektördür: tepe dedektörü girişten ≈ R_e/2 gibi görünür. Ona bobin kaybı ve osiloskop girişi paraleldir.',
        'Mark bitince zarf τ = (R_e ‖ 1 MΩ)·C_e ile boşalır; çıkış V_TL ≈ 1,08 V’ta değişir: t ≈ τ·ln(V_H/V_TL). Zarftaki dalgacık yüzünden tek tek kenarlar bu değerin ≈ %10 çevresinde dağılır.',
        `Space kare dalgasının üçüncü harmoniği 2700 Hz, yeni tank frekansına yakındır; tankta temel bileşenden daha büyük bir gerilim (≈ ${n(harm4(900, 3), 2)} V) üretir.`,
      ],
      design: [
        DHEAD,
        ['Mark frekansı', u(f04, 0, 'Hz'), 'C_t = 47 nF, L = 100 mH için tank rezonansı'],
        ['Tank Q’su', n(10000 / Z4, 1), `R_s/√(L/C_t) = 10 kΩ/${n(Z4, 0)} Ω`],
        ['Zarf zaman sabiti', u(TAU4 * 1e3, 2, 'ms'), '(47 kΩ ‖ 1 MΩ)·0,1 µF'],
        ['τ·f₀', n(TAU4 * f04, 0), 'Zarf, taşıyıcının ≈ 10 periyodu kadar tutar: dalgacık küçük kalır'],
      ],
      procedure: [
        'C_t’yi 47 nF (0,047 µF), C_e’yi 0,1 µF yap; Mark jeneratörünü 2322 Hz’e ayarla. Space 900 Hz’de kalsın.',
        '“Tank / Zarf” osiloskobunda mark sırasındaki tank tepesini (CH1) ve zarf tepesini (CH2) oku.',
        'İki tepe arasındaki farkı diyodun ileri düşümüyle karşılaştır.',
        '“Veri / Çıkış” osiloskobunda verinin düşen kenarı ile çıkışın düşen kenarı arasındaki süreyi ölç. Süre, kesilmenin taşıyıcının hangi anına denk geldiğine göre biraz oynar; birkaç kenarın ortalamasını al.',
        'Veri jeneratörünün genliğini ve kaymasını 0 V yap: verici sürekli space gönderir. Tank tepesini oku.',
        'Space sırasındaki tank dalgasının biçimine bak; 900 Hz’lik periyodun içinde üç tepe gör ve üçüncü harmonikle ilişkilendir.',
        'Veri jeneratörünü 2,5 V genlik ve 2,5 V kaymaya geri al; çıkışın veriyi yeniden izlediğini doğrula.',
      ],
      expected: [
        HEAD,
        ['Tank tepe gerilimi (mark, C_t = 47 nF)', u(vTank4, 2, 'V'), '2,25 V'],
        ['Zarf tepe değeri (mark, C_t = 47 nF)', u(vZarf4, 2, 'V'), '1,73 V'],
        ['Düşen kenar gecikmesi (C_e = 0,1 µF)', u(TAU4 * Math.log(vZarf4 / 1.0794) * 1e3, 2, 'ms'), '2,08 ms'],
        ['Tank tepe gerilimi (veri sürekli 0, space 900 Hz)', u(vSpace4, 2, 'V'), '0,56 V'],
      ],
      errors: [
        'C_t’yi değiştirip mark frekansını eski bırakmak → tank rezonansta olmaz, zarf eşiğe çıkamaz ve çıkış hiç değişmez → f₀’ı yeniden hesapla.',
        'C_e’yi çok küçültmek → zarfta taşıyıcı dalgacığı büyür, çıkış eşik çevresinde titrer → τ’yu taşıyıcı periyodunun en az birkaç katı tut.',
        'Space frekansını tankın üçte biri dolayına koymak → üçüncü harmonik tankı rezonansta uyarır, space sırasında da zarf yükselir ve karar payı erir → 3·f_space’i f₀’dan uzak seç.',
        'Çıkışı LM393’ün çekme direnci olmadan ölçmek → açık kolektör çıkışı HIGH’a çıkamaz → R6 ve R7’yi yerinde tut.',
      ],
      questions: [
        'Space sırasında 900 Hz ve 2700 Hz bileşenleri tankta ayrı ayrı kaç volttur?',
        'Bu iki bileşenin toplamı eşiğe (1,42 V) göre güvenli midir? Ne kadar pay kalır?',
        'Space 900 Hz yerine f₀/3 ≈ 774 Hz’e ayarlansaydı ne olurdu?',
        'Hesaplanan space tepe değeri ölçülenden neden ≈ %8 büyüktür?',
        'C_e = 0,1 µF ile ölçtüğün gecikme, saniyede 100 bitlik bir hızda bit süresinin yüzde kaçı olurdu?',
      ],
      answers: [
        `900 Hz: 3,18 V · ${n(tankH(900).m, 3)} ≈ ${n(harm4(900, 1), 2)} V. 2700 Hz: 3,18/3 V · ${n(tankH(2700).m, 2)} ≈ ${n(harm4(900, 3), 2)} V: harmonik, temel bileşenden iki kat büyüktür.`,
        'Tankın 0,56 V’luk tepesi diyot düşümünden sonra zarfta neredeyse sıfır bırakır. Eşiğe kadar ≈ 1,4 V pay vardır; karar güvenlidir.',
        'Üçüncü harmonik tam rezonansa düşerdi. Kaynaktaki 3,18/3 ≈ 1,06 V’luk bileşen tanka çok az zayıflayarak geçer, zarf yükselir ve eşiğe kalan pay belirgin azalır. Frekans çifti seçilirken harmonikler de denetlenmelidir.',
        'Hesapta tank yalnız bobin kaybı ve osiloskopla yüklü varsayıldı. Tepeler 0,5 V’u aşınca diyot az da olsa iletip tankı yükler; NAND çıkışının iç direnci de R_s’ye eklenir.',
        `Bit süresi 10 ms olurdu; 2,08/10 ≈ ${pct(20.8, 0)}. Yükselen kenarın daha uzun gecikmesiyle birlikte “1” bitleri belirgin kısalır; daha hızlı iletim için C_e küçültülmelidir.`,
      ],
      extend: [
        'İkinci bir tank–dedektör kolu ekleyip space’e ayarla; iki zarfı karşılaştıran gerçek bir FSK alıcısı kur.',
        'Mark ve space jeneratörlerini sinüs yap; space sırasındaki tank geriliminin yalnız temel bileşene indiğini göster.',
        'Mark frekansını f₀ ± 100 Hz kaydırarak zarfın eşiğin altına indiği sınırları bul; alıcının frekans hatasına dayanıklılığını yaz.',
      ],
    },
    uses: [
      'Araba kumandaları ve kablosuz sensörler 433 MHz ve 868 MHz’de OOK ya da FSK kullanır.',
      'Bluetooth’un temel kipi, kenarları yumuşatılmış FSK’dır (GFSK).',
      'Telefonla arayan numara bilgisi, 1200 bit/s FSK ile iki zil arasında gönderilir.',
      'Amatör telsizde APRS konum paketleri ses bandında 1200/2200 Hz FSK ile iletilir.',
    ],
    extend: [
      'Faz kilitli çevrimle (CD4046) FSK çözmeyi öğren: zarf dedektörü yerine frekansı doğrudan gerilime çevirmenin üstünlüğü nedir?',
      'BPSK ve QPSK’da bit hata oranının SNR ile değişimini FSK ile karşılaştır.',
      'Minimum kaydırmalı anahtarlama (MSK) için Δf = R_b/2 koşulunun nereden geldiğini araştır.',
    ],
  },
  'l32-gurultu': {
    lab: {
      aim: 'Sinyal ve gürültüyü küçülterek SNR’yi yeniden ölçmek, R_f = 100 kΩ histerezisinin iki eşiğini osiloskoptan bulmak ve bu histerezisin hangi gürültüye yettiğini göstermek.',
      theory: [
        'İki sinüsün RMS oranı tepe oranına eşittir: SNR_dB = 20·log₁₀(A_s/A_n).',
        'Çıkış LOW iken R_f, + girişi aşağı çeker; sinyalin çıkışı çevirebilmesi için V_ÜE = V_eşik·(1 + R_in/R_f)’e çıkması gerekir.',
        'Çıkış HIGH iken (5 V, R4 üzerinden) V_AE = V_eşik − (5 V − V_eşik)·R_in/(R_f + R4)’e inmesi gerekir.',
        'İki eşiğin farkı histerezis ΔV_H’dir. Gürültünün tepe-tepe değeri ΔV_H’den küçükse sinyal eşikten her geçişte çıkış bir kez değişir.',
        'Çift eşlik biti, veri ile eşliğin toplam 1 sayısını çift yapar: verideki 1’lerin sayısı tekse eşlik biti 1’dir.',
      ],
      design: [
        DHEAD,
        ['Histerezis (R_f = 100 kΩ)', u(vUE - vAE, 2, 'V'), 'V_ÜE − V_AE; jeneratör iç dirençleri R_in’e eklenir'],
        ['Gürültü tepe-tepe', '0,4 V', '2 × 0,2 V: histerezisin altında'],
        ['Sinyal genliği', '1 V', '1,5–3,5 V arasında salınır; iki eşiği de rahatça aşar'],
        ['Sınama baytı', '0x57', '0101 0111: beş tane 1, tek sayı'],
      ],
      procedure: [
        'Sinyal genliğini 1 V, gürültü genliğini 0,2 V, R_f’yi 100 kΩ yap.',
        'Multimetreden gürültünün RMS değerini oku ve SNR’yi hesapla.',
        'CH2’de 100 ms’lik ekranda yükselen kenarları say.',
        'Gürültünün genliğini 0 V yap. CH2’nin yükseldiği anda CH1’in değerini oku: V_ÜE.',
        'CH2’nin düştüğü anda CH1’in değerini oku: V_AE. Farkı (ΔV_H) hesapla.',
        'Gürültüyü yavaşça büyüt; kenar sayısının ne zaman artmaya başladığını bul ve ΔV_H ile karşılaştır.',
        'Arduino programında VERI değerini 0x57 yap ve Seri monitördeki eşlik bitini oku.',
      ],
      expected: [
        HEAD,
        ['Gürültü RMS (tepe 0,2 V)', u(0.2 / Math.SQRT2, 3, 'V'), '0,141 V'],
        ['SNR (sinyal tepe 1 V, gürültü tepe 0,2 V)', u(20 * Math.log10(1 / 0.2), 1, 'dB'), '14,0 dB'],
        ['CH2 yükselen kenar, 100 ms (R_f = 100 kΩ)', '5', '5'],
        ['Üst eşik V_ÜE (R_f = 100 kΩ)', u(vUE, 2, 'V'), '2,75 V'],
        ['Alt eşik V_AE (R_f = 100 kΩ)', u(vAE, 2, 'V'), '2,24 V'],
        ['Eşlik biti (VERI = 0x57)', '1', '1'],
      ],
      errors: [
        'Multimetreyi V⎓ kademesinde bırakmak → gürültü 0 V okunur → V∿ (gerçek RMS) seç.',
        'R_f’yi (−) girişe bağlamak → geri besleme negatif olur, histerezis oluşmaz ve çıkış titrer → R_f çıkıştan (+) girişe gitmelidir.',
        'R4 çekme direncini kaldırmak → LM393 çıkışı HIGH’a çıkamaz, CH2 sabit kalır → 1 kΩ’u 5 V’a bağla.',
        'SNR hesabında desibel değerini doğrudan Shannon formülüne koymak → kapasite çok küçük çıkar → önce 10^(dB/10) ile güç oranına çevir.',
        'Eşlik işlevini gönderilen bayt yerine sabit bir sayıya uygulamak → hata hiç sezilmez → alıcı, aldığı baytın eşliğini hesaplamalıdır.',
      ],
      questions: [
        'Ölçtüğün eşiklerden ΔV_H’yi hesapla. Gürültü tepesi en çok kaç volt olursa çıkışın temiz kalacağı garantidir?',
        'Bu SNR ile bant genişliği 1 kHz olan bir kanalın Shannon kapasitesi kaç kbit/s’dir?',
        'Histerezis çıkış darbelerini sinyale göre kaydırır. V_ÜE’ye ulaşma gecikmesi kaç milisaniyedir?',
        '0x57 baytında iletim sırasında iki bit bozulursa eşlik denetimi ne der?',
        'Kapasiteyi iki katına çıkarmak için bant genişliğini mi, SNR’yi mi büyütmek daha ucuzdur?',
      ],
      answers: [
        `ΔV_H = 2,75 − 2,24 ≈ ${n(vUE - vAE, 2)} V. Tepe-tepe bundan küçük olmalı: gürültü tepesi en çok ≈ ${n((vUE - vAE) / 2, 2)} V.`,
        `14 dB → güç oranı 25. C = 1000·log₂(26) ≈ ${n(Math.log2(26), 1)} kbit/s.`,
        `sin(2π·50·t) = (2,75 − 2,5)/1 → t = ${n((Math.asin(vUE - 2.5) / (2 * Math.PI * 50)) * 1e3, 2)} ms. Düşen kenar da benzer kadar gecikir, darbe genişliği korunur.`,
        'Hata yok der: iki bozulma 1’lerin sayısının çift/tek durumunu değiştirmez. Çift sayıda hatayı yakalamak için CRC gibi daha uzun denetim kodları gerekir.',
        'SNR yüksekken bant genişliğini iki katına çıkarmak kapasiteyi yaklaşık ikiye katlar. SNR ile aynı sonuca ulaşmak için güç oranının karesini almak gerekir (25 → ≈ 675): bant varsa o daha ucuzdur.',
      ],
      extend: [
        'Gürültü frekansını 50 Hz’in tam katı yapma ve yapmama durumlarını karşılaştır; kenar sayısının neden değiştiğini açıkla.',
        'Karşılaştırıcının önüne R–C alçak geçiren koy; aynı gürültüde gereken histerezisin azaldığını göster ve eklenen gecikmeyi ölç.',
        'Programı iki boyutlu eşliğe genişlet: dört bayt için satır ve sütun eşliği üret, tek bit hatasının yerini bulup düzelt.',
      ],
    },
    uses: [
      'Uzaktan kumanda alıcıları ve sayısal girişler, Schmitt tetikleyici ile gürültülü yavaş işaretleri temiz darbelere çevirir.',
      'Wi-Fi ve hücresel ağlar SNR düştükçe daha az bit taşıyan modülasyona geçer; hız göstergesinin düşmesi budur.',
      'Bellek modüllerinde ve disk sistemlerinde eşlik ve hata düzelten kodlar (ECC) bozulan bitleri yakalar.',
      'Termostatlar histerezis kullanır: ısıtıcı eşik çevresinde sürekli açılıp kapanmaz.',
    ],
    extend: [
      'Hamming(7,4) kodunu öğren: üç eşlik bitiyle tek bit hatasının yerinin nasıl bulunduğunu göster.',
      'CRC-8 hesaplayan bir Arduino işlevi yaz ve rastgele hatalarda eşlik bitiyle yakalama oranını karşılaştır.',
      'Gauss gürültüsünde bit hata olasılığının Q işleviyle hesabını incele; 14 dB SNR için yaklaşık hata oranını bul.',
    ],
  },
};

export default { ...L27, ...L28, ...L29, ...L30, ...L31, ...L32 };
