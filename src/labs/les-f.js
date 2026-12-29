// Laboratuvar föyleri: Seviye 20'nin yeni dersleri (20.17–20.23). Biçim: index.js · denetim: tests/labs-les-f.test.js
// Kuram sütunu burada formülden hesaplanır; simülasyon sütunu ölçülmüştür. Föyler, dersin adımlarında sorulan
// çalışma noktasını değil başka değerleri kullanır.
import { D17, D17_VC, OLC, TRACK, speedAt, wn17, zeta17, D18, brake18, grip18, pwmFor, time18, D19, D21, fark21, rmin21, twiddle23 } from '../lessons/l20.js';
import { TASK_TRACKS } from '../robot/tasks.js';

/** Sayı + birim: 5.331 → "5,33 mA" */
const f = (v, d = 2, u = '') => `${v.toFixed(d).replace('-', '−').replace('.', ',')}${u ? ` ${u}` : ''}`;

/** Rota pistindeki eğrinin boyu (cm) */
const ROTA_BOY = TASK_TRACKS.rota.path.reduce((s, p, i, a) => (i ? s + Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) : 0), 0);
/** Twiddle föyü (KP = 120, KD = 0): kötü, iyi, iyi, iyi, … hatalarla denenecek [KP, KD] sırası. Ölçülen hatalar aynı kararları verir. */
const AYAR_SIRA = twiddle23([120, 0], [20, 200], [0.28, 0.59, 0.27, 0.034, 0.017, 0.016]).denenen;
/** Teslimat pistinde durak 2'den durak 1'e çizgi boyu (cm): 260 × 140, köşe yarıçapı 50 */
const YARIM_TUR = 140 + 40 + 10 + Math.PI * 50;
/** Mikro fare: bir düz hücre (40 cm): 26 cm tam hızla, 14 cm PWM 105 ile, 90 ms duruş (s) */
const T_HUCRE = (pwm) => 26 / speedAt(pwm) + 14 / speedAt(105) + 0.09;

export default {
  'l20-duvar': {
    lab: {
      aim: 'Duvar izleyen robotta yalpalama süresini, döngü süresini ve düz gidiş hızını ölçüp hesapla karşılaştırmak; KD arttıkça duvardan sapmanın nasıl değiştiğini görmek.',
      theory: [
        'Sağ sonar robot merkezinin 6 cm sağındadır. 20 cm’lik okumada merkez duvardan 26 cm uzaktadır.',
        `Yalnız P ile sapma yay gibi salınır: ω = √(v·c·KP). Bu robotta v·c ≈ ${f(D17_VC, 2)} (PWM 140), KP = 3 için ω ≈ ${f(wn17(3), 2, 'rad/s')}.`,
        'Yarım dalga süresi π/ω’dır: uzaklığın en küçük olduğu andan en büyük olduğu ana kadar geçen süre.',
        'D terimi sönüm ekler. Koddaki türev döngü başına değişimdir; bu yüzden sönüm döngü süresine de bağlıdır.',
        'Döngü süresi iki parçadan oluşur: delay(15) ve pulseIn’in iki yankıyı beklediği süre. Ses 1 cm’lik gidiş dönüşü 58 µs’de alır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Hedef okuma', '20 cm', 'gövde ile duvar arasında 17 cm pay bırakır'],
        ['Ön eşik', `${D17.ON} cm`, 'yerinde dönüşe başlayana dek kayma payı'],
        ['Dönüş hızı kazancı c', `${f((2 * (speedAt(160) - speedAt(120))) / 40 / TRACK, 4)} rad/s / PWM`, '2k/b; k = PWM başına hız'],
        ['Sönüm oranı, KD = 300', f(zeta17(5, 300), 2), 'KD’·v·c/(2ω)'],
      ],
      procedure: [
        'Dersin çözüm kodunu yükle, Duvar izleme pistini seç.',
        'KD = 600, HIZ = 120 yap. Üst duvar boyunca HUD’daki hızı oku.',
        'PD dalındaki Serial.println(sag) satırının yerine, on döngüde bir micros() yazdıran iki satır koy. Art arda iki değerin farkını 10’a böl: döngü süresi.',
        'HIZ = 140, KP = 3, KD = 0 yap. Seri çizicide üst duvardaki dalganın dibi ile tepesi arasındaki süreyi ölç.',
        'KP = 5 yap; KD’yi sırayla 0, 90, 300 ve 600 dene. Her birinde dalganın en küçük ve en büyük okumasını yaz.',
        'KD = 850 ile yinele. Dalga neden yeniden büyüdü? Seri çizicideki basamaklara bak.',
        'Bulduğun değerleri tabloya yaz, hesapla farkını yüzde olarak bul.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Düz duvarda hız (HIZ = 120, KD = 600)', f(speedAt(120), 1, 'cm/s'), '39,1 cm/s'],
        ['Döngü süresi, üst duvarda (HIZ = 120, KD = 600)', f(15 + (83 + 20) * 0.058, 1, 'ms'), '21,4 ms'],
        ['Yarım dalga süresi (KP = 3, KD = 0)', f(Math.PI / wn17(3), 2, 's'), '1,36 s'],
        ['20 cm’den sapma, RMS (KP = 5, KD = 300)', 'KD = 90’dakinden küçük', `${f(OLC.duvar.rms[300], 1)} cm (KD = 90’da ${f(OLC.duvar.rms[90], 1)} cm)`],
      ],
      errors: [
        'Sensörler yer değiştirir (sağ sonar 11/12’ye takılır) → robot düz duvarda döner, köşede çarpar → TRIG/ECHO pinlerini koddaki sırayla eşle.',
        'else if yerine art arda if yazılır → iki dal birden çalışır, son yazılan motor komutu kazanır → zincir kur.',
        'KP büyütülerek salınım durdurulmaya çalışılır → dalga hızlanır, sönmez → KD’yi artır.',
        'Döngüye uzun Serial yazıları eklenir → döngü yavaşlar, aynı KD farklı davranır → yazmayı seyrelt.',
      ],
      questions: [
        'KP = 3’te ölçülen yarım dalga hesaptan uzun çıktı. İki neden yaz.',
        'Ön sonarın gördüğü uzaklık 50 cm’den 110 cm’ye çıkınca döngü süresi kaç ms değişir?',
        `Sönüm oranının KD = 300’de ${f(zeta17(5, 300), 2)} olması ne demektir? Dalga bir periyotta kaçta kaçına iner?`,
        'delay(15) satırını silersen aynı KD ile sönüm nasıl değişir?',
      ],
      answers: [
        'Motorlar komuta gecikmeli uyar ve robot yalpalarken yavaşlar. İkisi de dalgayı uzatır; hesap ikisini de saymaz.',
        `60 · 0,058 = ${f(60 * 0.058, 1)} ms artar.`,
        `Genlik bir periyotta e^(−2πζ) katına iner: e^(−${f(2 * Math.PI * zeta17(5, 300), 2)}) ≈ ${f(Math.exp(-2 * Math.PI * zeta17(5, 300)), 2)}. Dalganın yaklaşık dörtte biri kalır.`,
        'Döngü süresi 21 ms’den 6 ms’ye iner; döngü başına değişim de küçülür. Aynı KD yaklaşık üçte bir sönüm verir, KD’yi büyütmek gerekir.',
      ],
      extend: [
        'Son üç okumanın ortancasını alan bir süzgeç yaz; KD = 850 ile sapmayı yeniden ölç.',
        'Türevi döngü başına değil saniye başına hesapla (dt’yi millis() ile ölç). delay değişince ayarın bozulup bozulmadığını dene.',
        'Dış köşe kavisini (165, 72) yerine (165, 110) yap; robotun köşede duvardan ne kadar uzaklaştığını izle.',
      ],
    },
    uses: [
      'Robot süpürgelerin duvar dibi ve süpürgelik boyunca temizliği.',
      'Boru ve tünel denetim robotlarında kenarla sabit uzaklığı koruma.',
      'Tarım araçlarında bitki sırası ya da çit boyunca ilerleme.',
    ],
    extend: [
      'İkinci bir yan sonar ekle: iki okumanın farkından robotun duvarla açısını bul ve türev yerine bu açıyı kullan.',
      'Motor gecikmesini (birinci derece, τ) denkleme koy; hangi KP’den sonra P denetiminin kararsız olduğunu göster.',
      'Aynı robotla “sağ el kuralı”nı uygulayıp duvarlı bir labirentin çıkışını bul.',
    ],
  },
  'l20-profil': {
    lab: {
      aim: 'Yamuk hız profilinin süresini, sabit bölümdeki hızı ve robotun planın ne kadar önünde gittiğini ölçmek; ileri beslemeyi düzeltip durma hatasını küçültmek.',
      theory: [
        'Fren yolu v²/(2a)’dır; kalan yol buna inince plan yavaşlamaya başlar.',
        `Profilin süresi T = D/v + v/a. VMAX = 50 ve İVME = 60 için ${f(200 / 50, 2)} + ${f(50 / 60, 2)} = ${f(time18(200, 50, 60), 2, 's')}.`,
        `Lastiğin verebildiği en büyük ivme (μ · 0,8 − 0,03) · g’dir: μ = 0,32 için ${f(grip18(0.32), 0, 'cm/s²')}. Profilsiz kalkışta gövde bu ivmeyle hızlanır, tekerlek ise daha hızlı döner.`,
        `Sabit bölümde ff − KP · fark = gereken PWM olur. 50 cm/s için gereken PWM ≈ ${f(pwmFor(50), 0)}, ff = 45 + 2,75 · 50 = 182,5; fark ≈ ${f((182.5 - pwmFor(50)) / D18.KP, 1, 'cm')}.`,
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['VMAX', '50 cm/s', 'dersteki 42’den farklı bir çalışma noktası'],
        ['İVME', '60 cm/s²', `kayma sınırının (${f(grip18(0.32), 0)} cm/s²) yaklaşık dörtte biri`],
        ['Fren yolu', f(brake18(50, 60), 1, 'cm'), 'v²/(2a)'],
        ['Düzeltilmiş KS', '8', `${f(pwmFor(50), 0)} − 2,75 · 50 ≈ ${f(pwmFor(50) - 137.5, 0)}; bir adım yukarı yuvarlandı`],
      ],
      procedure: [
        'Dersin ilk çözüm kodunu yükle (KS = 45, KP = 9), Cetvel pistini seç.',
        'Başlangıç kodunu (profilsiz) bir kez çalıştır; ilk 0,2 saniyede HUD’daki hızın artışından gövdenin ivmesini hesapla.',
        'Çözüm kodunda VMAX = 50, İVME = 60 yap. Robotun durduğu anı ve durma hatasını yaz.',
        'Seri çizicide iki eğri vardır: planlanan yol ve ölçülen yol. Orta bölümde ölçülen eğri kaç cm yukarıda?',
        'KS = 8 yap ve ölçümü yinele. İki eğri üst üste geldi mi?',
        'Durma hatasını iki ayar için karşılaştır; ±2,5 cm sınırını hangisi tutturuyor?',
        'Hesaplanan ve ölçülen süreyi karşılaştır. Robot neden plandan biraz önce duruyor?',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Profilsiz kalkışta gövde ivmesi (ilk 0,16 s)', f(grip18(0.32), 0, 'cm/s²'), '221 cm/s²'],
        ['Sabit bölümde hız (VMAX = 50)', '50 cm/s', '49,9 cm/s'],
        ['Planın önünde gidilen fark (KS = 45)', f((182.5 - pwmFor(50)) / D18.KP, 2, 'cm'), '4,30 cm'],
        ['Durma süresi (VMAX = 50, İVME = 60)', f(time18(200, 50, 60), 2, 's'), '4,60 s'],
        ['Durma hatası, KS = 45', 'sınırın (2,5 cm) üstünde olabilir', '2,81 cm'],
        ['Durma hatası, KS = 8', 'sınırın içinde', '−1,28 cm'],
      ],
      errors: [
        'dt hesaplanırken 1000000.0 yerine 1000 yazılır → plan bin kat hızlı ilerler → micros() mikrosaniye verir.',
        'Fren koşulu VMAX denetiminden sonra yazılır → robot frene hiç geçmez → fren koşulu en üstte olmalı.',
        'IVME * IVME ya da parantezsiz “/ 2 * IVME” yazılır → fren yolu yanlış çıkar → (2 * IVME) parantezini koru.',
        'Enkoder kesmesi RISING, adım CHANGE’e göre hesaplanır → robot iki kat yol gider → ikisini eşleştir.',
      ],
      questions: [
        'Durma süresi hesaptan neden yaklaşık 0,2 s kısa çıktı?',
        'KS = 45 iken KP’yi 9’dan 18’e çıkarırsan fark kaç cm’ye iner?',
        'Kalkışta tekerlek gövdeden hızlı dönerken enkoder yolu fazla mı eksik mi sayar?',
        'VMAX’ı 50’den 100’e çıkarırsan bu pistte yamuk kalır mı?',
      ],
      answers: [
        'Robot planın önünde gider ve küçük PWM’de motor plan bitmeden durur. Plan son birkaç cm’yi yavaşça tamamlarken robot çoktan durmuştur.',
        `Yarıya: (182,5 − ${f(pwmFor(50), 0)}) / 18 ≈ ${f((182.5 - pwmFor(50)) / 18, 1, 'cm')}.`,
        'Fazla sayar. Enkoder tekerleğin dönüşünü ölçer, gövdenin yolunu değil.',
        `Fren ve hızlanma birlikte v²/a = 100²/60 ≈ ${f(10000 / 60, 0, 'cm')} ister. 200 cm’den kısa olduğu için yamuk kalır, ama sabit bölüm yalnız ${f(200 - 10000 / 60, 0, 'cm')}’dir.`,
      ],
      extend: [
        'Robotu 200 cm ileri, sonra aynı profille geri getir; başladığı yere kaç cm yakın durduğunu ölç.',
        'İleri beslemeyi iki parçalı yaz: planHiz sıfırdan büyükse en az 85 PWM ver. İVME = 45 ile durma hatasını ölç.',
        'İvmeyi de yumuşatan S eğrisini dene: IVME’yi her döngüde hedef ivmeye doğru küçük adımlarla değiştir.',
      ],
    },
    uses: [
      'Asansör ve metro duruşları: kapı eşikle hizalanır, yolcu sarsılmaz.',
      '3B yazıcı ve CNC eksenleri: motor adım kaçırmadan hızlanıp yavaşlar.',
      'Depo robotları: yük devrilmeden ve tekerlek kaymadan istasyonda durma.',
    ],
    extend: [
      'Pil gerilimini A0’dan ölç ve ileri beslemeyi 7,4 / ölçülen gerilim ile çarp; dolu ve yarı dolu pilde durma hatasını karşılaştır.',
      'Konum denetimine küçük bir I terimi ekle: planın önünde gitme farkı kayboluyor mu, duruşta aşma büyüyor mu?',
      'Aynı profili MPU6050 ile ölçülen açıya uygula ve yerinde 90° dönüşün hatasını ölç.',
    ],
  },
  'l20-izgara': {
    lab: {
      aim: 'Izgarada kavşak sayarak gezen robotun aralık süresini ve toplam görev süresini önceden hesaplamak, ölçmek; duruşları kaldırmanın ve hızı düşürmenin etkisini görmek.',
      theory: [
        'Yön 0–3 arasında bir sayıdır. Sağa dönüş (yon + 1) % 4, sola dönüş (yon + 3) % 4 yapar; sola dönüşte −1 yazılmaz çünkü C’de eksi sayının kalanı eksidir.',
        'İki kavşak arası en kısa yol |Δx| + |Δy| aralıktır.',
        `Durmadan geçilen bir aralığın süresi ${D19.ARA} cm / v’dir. HIZ = 110 için v ≈ ${f(speedAt(110), 1, 'cm/s')}.`,
        `Görev süresi: 0,8 + ${f(OLC.izgara.blok)} · N + ${f(OLC.izgara.donus)} · dönüş + 0,6 · bekleme (s). Katsayılar HIZ = 130 ile dersin görevinde ölçüldü.`,
      ],
      design: [
        ['Bacak', 'Aralık', 'Dönüş'],
        ['(0,0) → (2,3)', '5', '1 (doğu → kuzey)'],
        ['(2,3) → (4,0)', '5', '2 (kuzey → doğu → güney)'],
        ['(4,0) → (0,0)', '4', '1 (güney → batı)'],
        ['Toplam', '14', '4, bekleme 2'],
      ],
      procedure: [
        'Dersin ilk çözüm kodunu yükle. HEDEF listesini { {2, 3}, {4, 0}, {0, 0} }, HEDEF_SAYISI’nı 3 yap.',
        'Başlatmadan önce tasarım tablosundan görev süresini hesapla ve yaz.',
        'Çalıştır. Seri monitörde “HEDEF 0,0” yazdığı anı HUD’daki süreden oku; aynı anda gidilen yolu da yaz.',
        'Seri monitördeki koordinat satırlarını say: (0,0) ile birlikte kaç kavşak geçildi?',
        'Dersin ikinci çözümünü (duruşsuz) yükle, aynı hedef listesini yaz ve HIZ’ı 110 yap. Düz geçilen iki kavşak arasındaki süreyi ölç.',
        'Bu pist görevi üç dersteki hedefi sırayla ister; HUD’daki “görev tamam” yazısını bekleme, seri monitörü izle.',
        'Hesapla ölçümü karşılaştır; farkı yüzde olarak yaz.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Görev süresi (HIZ = 130, duruşlu)', f(0.8 + 14 * OLC.izgara.blok + 4 * OLC.izgara.donus + 1.2, 1, 's'), '20,4 s'],
        ['Gidilen yol', `${14 * D19.ARA + 22} cm`, '596 cm'],
        ['Sayılan kavşak', '15', '15'],
        ['Bir aralığın süresi (HIZ = 110, duruşsuz)', f(D19.ARA / speedAt(110), 2, 's'), '1,18 s'],
      ],
      errors: [
        'Başlangıç x = 0 yazılır → ilk kavşak (1,0) sayılır, robot bir kavşak eksik gider → robot (0,0)’ın bir adım solunda başlar: x = −1.',
        'Kavşaktan çıkma döngüsü silinir → aynı kavşak iki kez sayılır → önce while (kavsak()) ile çık.',
        '(h - yon) % 4 yazılır → fark eksi çıkar, sola dönüş yerine üç kez sağa dönülür → farka 4 ekle.',
        'Eşik (400) ışığa göre ayarlanmaz → bütün zemin siyah görünür ve robot durmadan kavşak sayar → deger[] sayılarını yazdırıp eşiği ortadan seç.',
      ],
      questions: [
        'Ölçülen yol hesaptan neden biraz uzun?',
        'Hedef sırasını (4,0), (2,3), (0,0) yapsan aralık sayısı ve dönüş sayısı değişir mi?',
        'HIZ’ı 110’dan 130’a çıkarmak 14 aralıkta kaç saniye kazandırır? (duruşsuz)',
        'Dönüşlerin toplam süredeki payı yüzde kaçtır? (HIZ = 130, duruşlu)',
      ],
      answers: [
        'Robot çizgiyi izlerken hafifçe salınır ve dönüşlerde merkez tam yerinde kalmaz. İkisi de yola birkaç santimetre ekler.',
        'Aralık yine 14 (4 + 5 + 5). Dönüşler: (4,0)’da doğudan batıya geri dönüş (2), batıdan kuzeye 1, (2,3)’te kuzeyden batıya 1, batıdan güneye 1; toplam 5. Bir dönüş fazladır.',
        `14 · (${f(40 / speedAt(110), 2)} − ${f(40 / speedAt(130), 2)}) ≈ ${f(14 * (40 / speedAt(110) - 40 / speedAt(130)), 1, 's')}.`,
        `4 · ${f(OLC.izgara.donus)} / ${f(0.8 + 14 * OLC.izgara.blok + 4 * OLC.izgara.donus + 1.2, 1)} ≈ %${f((400 * OLC.izgara.donus) / (0.8 + 14 * OLC.izgara.blok + 4 * OLC.izgara.donus + 1.2), 0)}.`,
      ],
      extend: [
        '210 ms’lik ek ilerlemeyi enkoder sayımıyla değiştir (9 cm) ve HIZ’ı 150 yap; kavşaklar yine doğru sayılıyor mu?',
        'Her hedef için “önce x” ve “önce y” yollarının dönüş sayısını hesaplayıp azını seçen kodu yaz.',
        'Bir aralığı kapalı ilan et (yasak[x][y][yon]) ve robotu onun çevresinden dolaştır.',
      ],
    },
    uses: [
      'Depo robotları: zemindeki işaretli karelerde raf taşıma.',
      'Otomatik otopark sistemleri: aracı sütun ve sıra numarasıyla yerleştirme.',
      'Sera ve laboratuvar robotları: tepsiler arasında ızgara üstünde gezme.',
    ],
    extend: [
      'Dokuz hedefi en kısa turla gezen bir sıra bul: önce en yakın komşu, sonra bütün sıraları deneyen yöntemle karşılaştır.',
      'İki robotu aynı ızgarada çalıştır ve aynı kavşağa aynı anda girmelerini önleyen bir “yol verme” kuralı yaz.',
      'Kavşakta konumu, kavşaklar arasında enkoderi kullanan birleşik konum kestirimini yaz.',
    ],
  },
  'l20-fare': {
    lab: {
      aim: 'Taşma algoritmasıyla labirent çözen robotun kaç hücre gezdiğini ve kaç saniyede bitirdiğini ölçmek; hızı değiştirince hangi bölümün kısaldığını görmek.',
      theory: [
        'Taşma hedeften başlar ve kuyrukla yayılır. Bir hücreye yazılan sayı, bilinen duvarlara göre en kısa hücre uzaklığıdır.',
        'Görülmemiş kenar açık sayılır. Robot her hücrede üç sonarla bakar, duvarları iki hücreye birden yazar ve taşmayı baştan çalıştırır.',
        'Bir düz hücrenin 26 cm’si tam hızla, son 14 cm’si PWM 105 ile geçilir; ardından 90 ms durulur.',
        `Tur süresi ≈ hücre · t_düz + dönüş · ${f(OLC.fare.donus)} s. Dönüş hızı tur hızından bağımsızdır (PWM 150).`,
      ],
      design: [
        ['Büyüklük', 'Değer', 'Açıklama'],
        ['Keşif hızı', 'PWM 130', 'derstekinden (150) düşük; duvara daha düzgün hizalanır'],
        ['Hızlı tur', 'PWM 150', 'derstekinden (200) düşük'],
        ['Keşif', `${OLC.fare.h1} hücre, ${OLC.fare.d1} dönüş`, 'kâğıt üzerinde taşmayla bulunur'],
        ['Hızlı tur', `${OLC.fare.h2} hücre, 6 dönüş`, 'öğrenilen haritada en kısa yol'],
      ],
      procedure: [
        'Labirenti kâğıda çiz, gerçek duvarlarla taşmayı elle yap ve başlangıç hücresinin sayısını bul.',
        'Dersin ilk çözüm kodunu yükle. setup() içinde tur(true, 130) ve tur(false, 150) yaz.',
        'Çalıştır. Seri monitörde her satırın geldiği anı izle: aynı yönde art arda iki hücre arasındaki süre, bir düz hücrenin süresidir.',
        '“Kesif:” satırındaki hücre sayısını ve HUD’daki 1. tur süresini yaz.',
        'Robot başa taşınınca “Hizli tur:” satırını ve 2. tur süresini yaz.',
        'Robotun keşifte hiç girmediği ama hızlı turda geçtiği hücreleri çizimde işaretle.',
        'Hesaplanan ve ölçülen keşif süresini karşılaştır.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Keşifte gezilen hücre', String(OLC.fare.h1), '22'],
        ['Hızlı turda geçilen hücre', String(OLC.fare.h2), '10'],
        ['Bir düz hücrenin süresi (PWM 130)', f(T_HUCRE(130), 2, 's'), '1,22 s'],
        ['Keşif süresi (PWM 130)', f(OLC.fare.h1 * T_HUCRE(130) + OLC.fare.d1 * OLC.fare.donus, 1, 's'), '38,5 s'],
        ['Hızlı tur süresi (PWM 150)', 'keşfin yarısından kısa', '16,3 s'],
      ],
      errors: [
        'Sağ ve sol sonar yer değiştirir → duvarlar ters tarafa yazılır, robot açık yolu kapalı sanır → A0/A1 sağ, A2/A3 sol.',
        '1 << d yerine d yazılır → kuzey duvarı (d = 0) hiç kaydedilmez → biti kaydırarak üret.',
        'Komşunun biti yazılmaz → robot iki hücre arasında gidip gelir → (d + 2) % 4 satırını ekle.',
        'uzak dizisi her taşmadan önce 255 ile doldurulmaz → eski sayılar kalır → döngünün başında temizle.',
      ],
      questions: [
        'Ölçülen keşif süresi hesaptan neden biraz uzun?',
        'Hızlı turun yolunda robotun keşifte girmediği kaç hücre var? Bu neden riskli?',
        'Keşif hızını 130’dan 150’ye çıkarınca süre kaç saniye kısaldı? (Derste 35,3 s ölçüldü.)',
        'Labirentin bir duvarı kaldırılırsa başlangıç hücresinin sayısı büyüyebilir mi?',
      ],
      answers: [
        'Robot her duruştan sonra yeniden hızlanır ve üç sonarın yankısını bekler. Hesap bu süreleri saymaz.',
        'Beş hücre: (1,1), (1,0), (2,0), (3,0), (4,0). Robot oradaki duvarları görmedi; harita açık varsaydı. Bir duvar olsaydı robot ona çarpardı.',
        `38,5 − 35,3 ≈ ${f(38.46 - OLC.fare.kesif, 1)} s. Hız %15 arttı ama süre yalnız %8 kadar kısaldı; dönüşler ve son 14 cm aynı kaldı.`,
        'Hayır. Duvar kaldırmak yeni yollar açar, eskileri kapatmaz; en kısa uzaklık ya aynı kalır ya küçülür.',
      ],
      extend: [
        'enIyiYon içindeki sırayı {0, 3, 1, 2} yap (sol önce). Keşifte gezilen hücre sayısı değişiyor mu?',
        'Hedefe varınca (0,0)’a taşmayla geri dönen bir üçüncü tur ekle ve haritada bilinen kenarları say.',
        'Uzaklığa dönüş cezası ekle: yönü de tutan bir harita kur ve en hızlı yolu bul.',
      ],
    },
    uses: [
      'Robot süpürgelerin odadan odaya en kısa yolu bulması.',
      'Oyunlarda düşmanların oyuncuya engellerin çevresinden dolaşarak gelmesi.',
      'Depo robotlarında kapanan koridora göre yolun yeniden hesaplanması.',
    ],
    extend: [
      '16 × 16’lık bir labirent için bellek hesabı yap ve kuyruğu bayt dizisine çevir.',
      'Kuyruk yerine en küçüğü seçen bir sıra kullanarak Dijkstra yaz; düz hücre ve dönüşe ayrı maliyet ver.',
      'Dönüşleri yerinde değil yay çizerek yapan bir sürüm yaz ve hızlı tur süresini karşılaştır.',
    ],
  },
  'l20-rota': {
    lab: {
      aim: 'Eğriliğin robotun çizdiği çemberin yarıçapını belirlediğini ölçmek; bakış uzaklığı ve hız değişince rotadan sapmanın ve varış süresinin nasıl değiştiğini görmek.',
      theory: [
        'Yayın eğriliği κ = 2 · yana / L², yarıçapı R = 1/κ’dır. Sabit κ verilen robot bir çember çizer.',
        `Teker farkı v · κ · b / 2 PWM’dir; ±${D21.SINIR} sınırı en dar yarıçapı ${f(rmin21, 1, 'cm')} yapar.`,
        'Bakış uzaklığı büyüdükçe robot virajı içeriden keser: sapma artar, yol kısalır.',
        'Sapma, robotun gerçek konumunun rotaya en kısa uzaklığıdır. HUD ortalamayı karekök ortalaması olarak verir.',
        `Rota yaklaşık ${f(ROTA_BOY, 0, 'cm')} uzundur. Varış süresi ≈ yol / hız.`,
      ],
      design: [
        ['Deney', 'Ayar', 'Beklenen'],
        ['Çember', 'egrilik = 0.04', `fark = ${f(fark21(0.04), 1)} PWM, R = ${f(1 / 0.04, 0)} cm`],
        ['Uzak bakış', 'ILERI = 30', 'viraj kesilir, sapma artar'],
        ['Yavaş robot', 'v = 110, ILERI = 22', `v ≈ ${f(speedAt(110), 1)} cm/s`],
      ],
      procedure: [
        'Dersin ilk çözüm kodunu yükle, Rota takibi pistini seç.',
        'egrilik satırını float egrilik = 0.04; yap ve çalıştır. Robot sola doğru bir çember çizer; HUD’daki izden çemberin çapını cetvelle oku, yarıya böl.',
        'Satırı eski hâline getir. ILERI = 30 yap; varışta ortalama ve en büyük sapmayı yaz.',
        'ILERI = 22’ye dön, v = 110 yap; varış süresini ve ortalama sapmayı yaz.',
        'Seri monitördeki x,y değerlerini rotanın son noktasıyla (240, 120) karşılaştır: robot nerede olduğunu sanıyor?',
        'Üç koşunun izini aynı kâğıda çiz; hangi virajda ayrıldıklarını işaretle.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Çemberin yarıçapı (egrilik = 0,04)', f(1 / 0.04, 1, 'cm'), '24,5 cm'],
        ['Ortalama sapma (ILERI = 30)', 'ILERI = 22’dekinden büyük', `${f(OLC.rota[30].err, 2, 'cm')} (22’de ${f(OLC.rota[22].err, 2)} cm)`],
        ['En büyük sapma (ILERI = 30)', 'viraj kesilen yerde', f(OLC.rota[30].max, 1, 'cm')],
        ['Varış süresi (v = 110, ILERI = 22)', f(ROTA_BOY / speedAt(110), 1, 's'), '13,2 s'],
      ],
      errors: [
        'sin ve cos’a derece verilir → robot ilk virajda savrulur → radians() ile çevir.',
        'yana’nın işareti ters yazılır → robot rotadan kaçar → θ = 0’da yana = dy olmalı.',
        'Enkoder farkı alınıp a0, b0 güncellenmez → konum üst üste eklenir, robot kendini çok ileride sanır → her döngüde eski sayımı yenile.',
        'Rota noktaları L’den seyrek → bakış noktası sıçrar → ara noktaları böl ya da nokta ekle.',
      ],
      questions: [
        'egrilik = −0,04 yazarsan robot ne çizer?',
        'ILERI = 30’da varış süresi 22’dekinden neden biraz kısa?',
        'v = 110’da hesaplanan süre ölçülenden uzun çıktı. Robot rotanın tamamını gitmedi mi?',
        'egrilik = 0,12 yazsan robot 8,3 cm yarıçaplı çember çizer mi?',
      ],
      answers: [
        'Aynı yarıçapta ama sağa dönen bir çember.',
        'Virajların içinden geçer, gittiği yol rotadan kısadır.',
        'Robot virajları biraz keser ve hedefe 8 cm kala varmış sayılır. Gittiği yol rotadan yaklaşık 20–30 cm kısadır.',
        `Hayır. fark = 130 · 0,12 · 6,5 ≈ ${f(fark21(0.12), 0)} çıkar, sınır ${D21.SINIR}’a kırpar; yarıçap ${f(rmin21, 1, 'cm')} dolayında kalır.`,
      ],
      extend: [
        'Bakış uzaklığını eğriliğe bağla: düz bölümde 30, virajda 12 cm. Ortalama sapmayı ve süreyi karşılaştır.',
        'Rotayı tersten koşturacak biçimde dizileri çevir; robotu hedeften başlangıca geri getir.',
        'Jiroskop okumasına bilerek 3° ekle ve izin nereye kaydığını ölç.',
      ],
    },
    uses: [
      'Otomatik dümenli traktörlerin tarlada paralel şerit izlemesi.',
      'Depo araçlarının zemine çizgi çekilmeden programlanan rotada gitmesi.',
      'Çim biçme ve saha çizgisi çizme robotları.',
    ],
    extend: [
      'Stanley yöntemini araştır ve yaz: ön tekerin rotaya uzaklığı ile yön hatasını toplar. Aynı rotada sapmaları karşılaştır.',
      'Rota noktalarını iki noktayla değil üçüncü dereceden bir eğriyle birleştir; bakış noktasının sıçraması azalıyor mu?',
      'Zemine üç adet işaret koy ve robot üstünden geçince hesapladığı konumu düzelt.',
    ],
  },
  'l20-durum': {
    lab: {
      aim: 'Durum geçişlerini seri monitörden zamanlayıp her durumda ne kadar kalındığını ölçmek; geçişleri zamanın mı yoksa dış dünyanın mı belirlediğini ayırmak.',
      theory: [
        'gec() her geçişi seri monitöre yazar. İki satır arasındaki süre, o durumda kalınan süredir.',
        'ISTASYON’un süresini kod belirler: t − giris > bekleme.',
        'ISIK ve YAYA’nın süresini dış dünya belirler: ışık 10. saniyede yeşile döner, yaya 18. saniyede yoldan çekilir. Robot ne zaman gelirse gelsin çıkış anı aynıdır.',
        `Düz giderken hız ${f(speedAt(120), 1, 'cm/s')} olur (PWM 120). Çizgi düzeltmeleri ve virajlar ortalamayı düşürür.`,
        'Sensörler aralıklı okunur (renk 40 ms, sonar 60 ms). Geçişler olaydan en çok bu kadar sonra gelir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Açıklama'],
        ['Hız', 'PWM 120', 'dersteki 135’ten yavaş'],
        ['İstasyonda bekleme', '3000 ms', 'dersteki 2000 ms yerine'],
        ['Durak 2 → durak 1 yolu', f(YARIM_TUR, 0, 'cm'), 'düz 140 + 40 + 10 cm ve iki çeyrek çember (r = 50 cm)'],
        ['Işık', 'yeşil 10. s', 'pist programı'],
        ['Yaya', '9–18. s arası yolda', 'pist programı'],
      ],
      procedure: [
        'Dersin ikinci çözüm kodunu yükle. HIZ = 120 ve istasyon koşulunu t - giris > 3000 yap.',
        'Boş bir çizelge hazırla: geçiş, an, durumda kalma süresi.',
        'Çalıştır. Her “→” satırı geldiğinde HUD’daki süreyi çizelgeye yaz.',
        'Art arda iki satırın farkını al; ISTASYON, ISIK ve YAYA sürelerini bul.',
        'Durak 2’den çıkış ile bir sonraki ISTASYON arasındaki süreyi ölç; yolu bu süreye bölüp ortalama hızı bul.',
        'Görev bitince toplam süreyi, ihlal ve çarpma sayısını yaz.',
        'HIZ = 135’teki ders sonucuyla karşılaştır: ışıktan ve yayadan çıkış anları değişti mi?',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['ISTASYON’da kalma süresi', f(3, 2, 's'), '3,00 s'],
        ['Işıktan kalkış anı', f(10, 2, 's'), '10,04 s'],
        ['Yayadan sonra kalkış anı', f(18, 2, 's'), '18,04 s'],
        ['Durak 2 → durak 1 ortalama hız', `${f(speedAt(120), 1)} cm/s’ten az`, '32,0 cm/s'],
        ['Görev süresi', 'dersteki 48,3 s’den uzun', '52,0 s'],
      ],
      errors: [
        'Durum gec() ile değil doğrudan değiştirilir → giriş anı eski kalır, bekleme hiç olmaz → yalnız gec() kullan.',
        'case sonundaki break unutulur → alttaki durumun satırları da çalışır → her case’i break ile bitir.',
        'Süre int değişkende tutulur → 32,7 saniyeden sonra eksiye döner → unsigned long kullan.',
        'Yaya koşulu ışık ve istasyonun altına yazılır → aynı anda iki olay olunca yaya görülmez → en üste al.',
      ],
      questions: [
        'Işıktan kalkış anı neden tam 10,00 s değil?',
        'Robot yavaşladı ama ışıktan kalkış anı değişmedi. Neden?',
        'İstasyon beklemeleri birer saniye uzadı ve robot yavaşladı. Işıktaki bekleme neden kısaldı?',
        'Bütün beklemeleri delay() ile yazsan bu koşu kazasız biter miydi?',
      ],
      answers: [
        'Renk sensörü 40 ms’de bir okunur; yeşil en geç bir sonraki okumada görülür.',
        'Robot daha geç geldi ve daha az bekledi. Çıkışı ışığın saati belirler.',
        'Robot ışığa 6,0 yerine 8,4. saniyede vardı; yeşil yine 10. saniyede yandı. Geç gelen daha az bekler, bu yüzden gecikmenin bir bölümü kendiliğinden kapanır.',
        'Bu koşuda robot istasyonda zaten duruyordu, kaza olmazdı. Ama ışıkta ya da yayada ne kadar bekleneceği önceden bilinmez; delay oraya yazılamaz.',
      ],
      extend: [
        'Her durumda geçen toplam süreyi bir dizide topla ve görev sonunda yazdır.',
        'İstasyonda düğme bekleyen bir sürüm yaz: düğmeye basılana dek kal, 10 saniyede basılmazsa uyar.',
        'Işık döngüsünün süresini ölçen bir bölüm ekle: robot sarıda mı yoksa kırmızıda mı durduğunu ayrı saysın.',
      ],
    },
    uses: [
      'Asansör, çamaşır makinesi ve otomat denetimi.',
      'Fabrikada taşıyıcı robotların yük alma, bekleme ve yol verme sırası.',
      'Oyun karakterlerinin devriye, kovalama ve kaçma davranışları.',
    ],
    extend: [
      'Durumları bir dizide tablo olarak tut (şimdiki durum, koşul numarası, yeni durum) ve switch’siz bir makine yaz.',
      'İç içe durum makinesi kur: SUR durumunun içinde düz, viraj ve çizgi arama alt durumları olsun.',
      'İki robotlu bir kavşak düşün: durumları ve birbirlerine gönderecekleri iletileri tabloya yaz.',
    ],
  },
  'l20-twiddle': {
    lab: {
      aim: 'Robotun kazançlarını kendi kendine aramasını tur tur kaydetmek; her kararı elle yürütülen kuralla karşılaştırmak ve toplam iyileşmeyi ölçmek.',
      theory: [
        'Hata, bir turdaki konum okumalarının karelerinin ortalamasıdır.',
        'Kural: bir kazancı bir adım artır. Hata azaldıysa tut, adımı 1,3 ile çarp. Azalmadıysa azaltmayı dene. O da olmazsa eski değere dön, adımı yarıya indir.',
        'Kazançlar sırayla denenir: KP, KD, KP, KD.',
        'Hatalar bilinince denenecek bütün kazançlar kâğıt üzerinde bulunur. Robotun seri çıktısı bu sırayla aynı olmalıdır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Açıklama'],
        ['Başlangıç', 'KP = 120, KD = 0', 'derstekilerden (18 ve 200) farklı'],
        ['Adımlar', '20 ve 200', 'dersteki gibi'],
        ['Tur sayısı', '6', `yaklaşık ${f(6 * OLC.ayar.tur, 0)} s`],
        ['2. tur', `KP = ${AYAR_SIRA[1][0]}`, '120 + 20'],
        ['3. tur', `KP = ${AYAR_SIRA[2][0]}`, '2. tur kötüyse: 120 − 20'],
      ],
      procedure: [
        'Dersin ikinci çözüm kodunu yükle, K[] = {120, 0} yap.',
        'Bir çizelge hazırla: tur, KP, KD, hata, karar.',
        'Çalıştır. Her “KP=” satırını çizelgeye yaz ve sıradaki denemeyi robottan önce sen tahmin et.',
        'HUD’daki tur sapmasını (cm) da her tur için kaydet.',
        'Altı tur sonunda en küçük hatayı ilk turun hatasına böl.',
        'Tur sürelerini yaz: hangi turda robot en yavaştı?',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['2. turda denenen KP', f(AYAR_SIRA[1][0], 0), '140'],
        ['3. turda denenen KP', f(AYAR_SIRA[2][0], 0), '100'],
        ['5. turda denenen KP', f(AYAR_SIRA[4][0], 0), '126'],
        ['6. turda denenen KD', f(AYAR_SIRA[5][1], 0), '460'],
        ['İlk turun sapması (HUD)', 'KD = 0: salınır', '0,83 cm'],
        ['En küçük tur sapması (HUD)', 'ilk turunkinden küçük', '0,18 cm'],
      ],
      errors: [
        'hata < enIyi yerine hata < onceki yazılır → kötü bir turdan sonra sıradan bir tur “iyi” sayılır → hep en iyiyle karşılaştır.',
        'kare ve adet her tur sonunda sıfırlanmaz → hata bütün turların ortalaması olur ve hiç hızlı değişmez → degerlendir’den sonra ikisini de 0 yap.',
        'Şerit üstünde iki kez tur sayılır → 3 saniyelik en kısa tur süresi koy.',
        'D için okumalar eşit aralıklı değil → türev oynar → döngüde sabit delay(10) kullan.',
      ],
      questions: [
        '2. turda hata büyüdü. Robot neden hemen 120’ye dönmedi?',
        '3. turda hata ilk turdan yalnız biraz küçüktü. Bu deneme yine de tutuldu mu?',
        '5. turda KP neden 120 değil de 126 oldu?',
        'KP = 18’den ve KP = 120’den başlayan aramalar aynı kazançlara mı vardı?',
      ],
      answers: [
        'Kural önce öbür yönü dener: artırmak yaramadıysa azaltmak yarayabilir. Eski değere ancak ikisi de başarısız olunca dönülür.',
        'Evet. Kural yalnız daha küçük olup olmadığına bakar. Ölçüm oynamasını hesaba katmak için bir eşik eklemek gerekir.',
        'KP = 100’de tutulmuştu ve adım 20 · 1,3 = 26’ya büyümüştü: 100 + 26 = 126.',
        'Hayır. Derste beşinci turda KP = 64, KD = 460; burada KP = 126. Arama yerel bir en iyiye iner, başlangıç sonucu etkiler.',
      ],
      extend: [
        'iyi koşulunu hata < 0.95 * enIyi yap. Hangi kararlar değişiyor?',
        'Büyütme katsayısını 1,3 yerine 2 yap ve altı turdaki en küçük hatayı karşılaştır.',
        'HIZ’ı 160 yap, aramayı yeniden çalıştır. Bulunan KD büyüdü mü?',
      ],
    },
    uses: [
      'Üç boyutlu yazıcıların uç ve tabla ısıtıcısını kendi kendine ayarlaması (PID autotune).',
      'Fabrikada motor sürücülerinin yük değişince kazançlarını yeniden bulması.',
      'Makine öğrenmesinde ayar aramanın en basit biçimi: her seferinde bir ayarı değiştir, sonucu ölç.',
    ],
    extend: [
      'Aramayı üç ayrı başlangıçtan yap, en iyi sonucu EEPROM’a yaz (çok başlangıçlı arama).',
      'Ziegler–Nichols yöntemini araştır: KP’yi salınım başlayana dek artır, kazançları salınım süresinden hesapla. Twiddle’ın bulduğuyla karşılaştır.',
      'Ölçüte tur süresini ekle ve hızı da üçüncü kazanç olarak ara.',
    ],
  },
};
