// Laboratuvar föyleri: Seviye 20'nin yeni dersleri (20.17–20.23). Biçim: index.js · denetim: tests/labs-les-f.test.js
// Kuram sütunu burada formülden hesaplanır; simülasyon sütunu ölçülmüştür. Föyler, dersin adımlarında sorulan
// çalışma noktasını değil başka değerleri kullanır.
import { D17, D17_VC, OLC, TRACK, speedAt, wn17, zeta17, D18, brake18, grip18, pwmFor, time18, D19 } from '../lessons/l20.js';

/** Sayı + birim: 5.331 → "5,33 mA" */
const f = (v, d = 2, u = '') => `${v.toFixed(d).replace('-', '−').replace('.', ',')}${u ? ` ${u}` : ''}`;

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
        ['Planın önünde gidilen fark (KS = 45)', f((182.5 - pwmFor(50)) / D18.KP, 2, 'cm'), '4,20 cm'],
        ['Durma süresi (VMAX = 50, İVME = 60)', f(time18(200, 50, 60), 2, 's'), '4,60 s'],
        ['Durma hatası, KS = 45', 'sınırın (2,5 cm) üstünde olabilir', '2,70 cm'],
        ['Durma hatası, KS = 8', 'sınırın içinde', '−1,41 cm'],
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
};
