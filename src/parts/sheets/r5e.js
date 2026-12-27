// Ayrıntılı teknik bilgi kartı içerikleri (r5e: güç ve haberleşme modülleri). Biçim: ./index.js başındaki açıklama.
export const MORE = {
  xl6009: {
    overview: [
      'XL6009 modülü, XLSEMI’nin XL6009E1 entegresiyle kurulmuş güçlü bir yükseltici (boost) DC-DC dönüştürücüdür. 5 V USB’den 12 V, tek Li-ion hücreden 9 V ya da 12 V aküden 19 – 24 V elde etmek için kullanılır. Çıkış, kart üstündeki mavi çok turlu trimpotla 5 – 35 V arasında ayarlanır; entegre 400 kHz’de anahtarlar ve 4 A’lik iç MOSFET’e sahiptir.',
      'Anahtar iletimdeyken 47 µH’lik bobin girişten akım çekerek enerji depolar; anahtar kesilince bobin gerilimi girişin üstüne çıkar ve SS34 Schottky diyot üzerinden çıkış kondansatörünü doldurur. FB ucu çıkışı bir bölücüyle 1,25 V referansla karşılaştırır ve görev oranını ayarlar. Enerji korunduğu için çıkış gücü, girişten daha büyük bir akımla karşılanır: Iin ≈ Pout / (η · Vin).',
      'Sınırlayıcı olan çıkış akımı değil anahtar akımıdır: ortalama giriş akımı ≈ 3,4 A’i (4 A tepe) aşamaz, bu yüzden ulaşılabilecek en büyük çıkış gücü kabaca Vin · 3,4 A · 0,9’dur. 5 V girişte 12 V’tan ≈ 1,3 A, 24 V’tan ≈ 0,65 A alınabilir. Yükseltici gerilimi düşüremez: trimpot girişin altına ayarlanırsa çıkış ≈ Vin − 0,45 V olur. Simülatör bu sınırları ve verimi (yük ve orana göre %86 – 94) modeller.',
    ],
    absmax: [
      ['Giriş gerilimi', '32 V (entegre en çok 36 V)'],
      ['Çıkış gerilimi', '35 V (çıkış kondansatörü 35 V)'],
      ['Anahtar akımı', '4 A tepe (iç sınır)'],
      ['Jonksiyon sıcaklığı', '125 °C (ısıl kapatma)'],
    ],
    elec: [
      ['Giriş gerilimi', 'modül', '3', '—', '32', 'V'],
      ['Geri besleme gerilimi', '—', '1,213', '1,25', '1,287', 'V'],
      ['Anahtarlama frekansı', '—', '320', '400', '480', 'kHz'],
      ['Anahtar akımı sınırı', '—', '—', '4', '—', 'A'],
      ['Verim', '5 V → 12 V, 0,5 A', '—', '≈ 93', '94', '%'],
      ['Boşta akım (modül)', 'yüksüz', '—', '≈ 4', '—', 'mA'],
    ],
    package: [
      ['Entegre kılıfı', 'TO-263-5 (D²PAK)'],
      ['Modül', '43 × 21 × 14 mm'],
      ['Bobin', '47 µH ekranlı güç bobini'],
      ['Diyot', 'SS34 Schottky (3 A, 40 V)'],
    ],
    formulas: [
      { name: 'Çıkış ayarı', expr: 'Vout = 1,25 V · (1 + R1 / R2)', note: 'R1 trimpot; çok turlu, ≈ 25 tur.' },
      { name: 'Giriş akımı', expr: 'Iin = Vout · Iout / (η · Vin)' },
      { name: 'Görev oranı (ideal)', expr: 'D = 1 − Vin / Vout' },
      { name: 'En büyük çıkış akımı (≈)', expr: 'Iout,max ≈ 3,4 A · Vin · 0,92 / Vout', note: 'Ortalama anahtar akımı sınırından.' },
      { name: 'Yükseltmeme durumu', expr: 'Vout ≈ Vin − 0,45 V (Vayar < Vin)' },
    ],
    example: {
      title: 'USB’den 12 V / 0,5 A',
      given: ['Vin = 5 V', 'Vout = 12 V, Iout = 0,5 A', 'η ≈ %93'],
      steps: ['Çıkış gücü: Pout = 12 · 0,5 = 6 W.', 'Giriş akımı: Iin = 6 / (0,93 · 5) ≈ 1,29 A.', 'İdeal görev oranı: D = 1 − 5 / 12 ≈ 0,58.', 'Bu oranda en büyük çıkış akımı ≈ 3,4 · 5 · 0,92 / 12 ≈ 1,3 A; 0,5 A rahatça verilir.', 'Geri besleme: R2 = 2,2 kΩ ise R1 = (12 / 1,25 − 1) · 2,2 kΩ ≈ 18,9 kΩ.'],
      result: 'USB’den ≈ 1,3 A çekilir — bilgisayar portu (0,5 A) yetmez, en az 2 A’lik USB adaptör gerekir',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: XL6009 çıkışını bölücüyle izlemek',
      src: `// OUT+ → 47 kΩ → A0 → 10 kΩ → GND (oran 5,7; 24 V → 4,2 V)
const float ORAN = (47.0 + 10.0) / 10.0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  float vout = analogRead(A0) * 5.0 / 1023.0 * ORAN;
  Serial.print("Cikis: ");
  Serial.print(vout);
  Serial.println(" V");
  if (vout < 11.0) Serial.println("Uyari: akim siniri ya da zayif kaynak");
  delay(500);
}`,
    },
    test: ['Yüksüz çıkışı multimetreyle ölçerek trimpotu istenen gerilime getir (saat yönü genelde artırır).', 'Yükü bağla ve girişten çekilen akımı ölç: Pout / (0,9 · Vin) civarında olmalı.', 'Yükü artırırken çıkışın birden düştüğü noktayı not et: anahtar akımı sınırıdır.'],
    trouble: [
      ['Çıkış girişten ≈ 0,5 V düşük, ayar değişmiyor', 'Trimpot en alttadır ya da entegre çalışmıyor; giriş 3 V’un altında olabilir. Trimpotu birkaç tur çıkışı artıran yöne çevir.'],
      ['Yük bağlanınca çıkış çöküyor', 'Anahtar akımı sınırı (≈ 3,4 A ortalama) aşıldı ya da kaynak giriş akımını veremiyor. Daha yüksek giriş gerilimi ya da daha küçük yük kullan.'],
      ['Modül çok ısınıyor', '15 W üstünde soğutucu gerekir; yükseltme oranı yüksekse kayıp artar.'],
      ['Çıkış 35 V üstüne çıktı, kondansatör şişti', 'Ayar 35 V’u geçmemeli; çıkış kondansatörlerini daha yüksek gerilimlisiyle değiştir.'],
    ],
    equiv: [['MT3608', 'Daha küçük, 2 A anahtar, 28 V’a kadar'], ['XL6019', 'Aynı kılıf, 5 A anahtar; buck-boost (SEPIC) kartlarında da kullanılır'], ['LM2577', 'Eski, 52 kHz, 3 A anahtar']],
    sim: 'Simülatör girişten çekilen akımı Pout / (η · Vin) ile, kayıpları diyot düşümü, bobin direnci ve anahtarlama kaybıyla hesaplar. Ortalama giriş akımı ≈ 3,4 A’de çıkış ayarın altına iner; 3 V altında çalışmaz, ayar girişten düşükse çıkış Vin − 0,45 V olur.',
  },

  xl4015: {
    overview: [
      'XL4015 modülü 5 A’e kadar akım verebilen düşürücü (buck) bir DC-DC dönüştürücüdür ve iki ayar trimpotuyla hem çıkış gerilimini (CV) hem de çıkış akımı sınırını (CC) ayarlamaya izin verir. Bu sayede ayarlı bir laboratuvar kaynağı, Li-ion / kurşun asit akü şarj cihazı ya da güç LED’i için sabit akım sürücüsü olarak kullanılır.',
      'XL4015E1 entegresi 180 kHz’de yüksek taraf anahtarı açıp kapatır; anahtar kesikken bobin akımı SS54 Schottky diyot üzerinden döner. Gerilim döngüsü FB ucunu 1,25 V’ta tutar. Akım döngüsü ise çıkıştaki 0,05 Ω şönt direnci üzerindeki gerilimi bir LM358 op-amp ile ölçer; akım ayarı aşılınca op-amp FB’yi yukarı çekip çıkış gerilimini düşürür ve kart sabit akım (CC) kipine geçer, kırmızı LED yanar.',
      'Düşürücü yükseltemez: çıkış en çok girişten ≈ 0,3 V + 0,15 Ω · I eksik olabilir. Giriş akımı çıkıştan küçüktür: Iin ≈ Vout · Iout / (η · Vin). Verim 12 V → 5 V, 2 A’de ≈ %89 olup 4,5 A üstünde kayıp 4 – 5 W’a çıkar; soğutucu ve fan gerekir. Simülatör CC/CV geçişini, düşümü ve verimi modeller.',
    ],
    absmax: [
      ['Giriş gerilimi', '38 V (önerilen 36 V)'],
      ['Çıkış akımı', '5 A (4,5 A üstünde soğutma)'],
      ['Çıkış gücü', '≈ 75 W'],
      ['Jonksiyon sıcaklığı', '125 °C'],
    ],
    elec: [
      ['Giriş gerilimi', '—', '8', '—', '36', 'V'],
      ['Çıkış gerilimi', 'CV trimpotu', '1,25', '—', '32', 'V'],
      ['Akım sınırı', 'CC trimpotu', '≈ 0', '—', '5', 'A'],
      ['Anahtarlama frekansı', '—', '—', '180', '—', 'kHz'],
      ['Verim', '12 V → 5 V, 2 A', '—', '≈ 89', '96', '%'],
      ['Boşta akım (modül + LED)', 'yüksüz', '—', '≈ 12', '—', 'mA'],
    ],
    package: [['Entegre kılıfı', 'TO-263-5'], ['Modül', '51 × 26 × 14 mm'], ['Bobin', '33 µH, 6 A'], ['Şönt', '0,05 Ω (R050, 2512)']],
    formulas: [
      { name: 'Çıkış ayarı (CV)', expr: 'Vout = 1,25 V · (1 + R1 / R2)' },
      { name: 'Akım sınırı (CC)', expr: 'Ilim = Vayar / 0,05 Ω', note: 'LM358 karşılaştırma gerilimi trimpotla ayarlanır.' },
      { name: 'Giriş akımı', expr: 'Iin = Vout · Iout / (η · Vin)' },
      { name: 'Düşüm', expr: 'Vin,min ≈ Vout + 0,3 V + 0,15 Ω · Iout' },
    ],
    example: {
      title: '12 V’tan Li-ion hücre şarjı (4,2 V / 1 A)',
      given: ['Vin = 12 V', 'CV = 4,2 V, CC = 1 A', 'Hücre 3,6 V’ta, η ≈ %85'],
      steps: ['Hücre 4,2 V’un altında olduğundan kart CC kipindedir: Iout = 1 A.', 'Çıkış gücü: Pout = 3,6 · 1 = 3,6 W.', 'Giriş gücü: Pin = 3,6 / 0,85 ≈ 4,24 W; giriş akımı ≈ 4,24 / 12 ≈ 0,35 A.', 'Hücre 4,2 V’a ulaşınca CV kipine geçer ve akım kendiliğinden azalır.'],
      result: 'Şarj 1 A sabit akımla başlar, 12 V kaynaktan ≈ 0,35 A çekilir',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: CC/CV kipini çıkış geriliminden izlemek',
      src: `// OUT+ → 10 kΩ → A0 → 10 kΩ → GND (oran 2)
const float AYAR = 5.0;   // CV ayarı

void setup() {
  Serial.begin(9600);
}

void loop() {
  float v = analogRead(A0) * 5.0 / 1023.0 * 2.0;
  Serial.print("Vout = ");
  Serial.print(v);
  if (v < AYAR - 0.2) Serial.println(" V  (CC: akim sinirinda)");
  else Serial.println(" V  (CV)");
  delay(500);
}`,
    },
    test: ['Yüksüz çıkışı CV trimpotuyla istenen gerilime ayarla.', 'Çıkışı ampermetreyle kısa devre et ve CC trimpotuyla akım sınırını ayarla; kırmızı LED yanmalı.', 'Gerçek yükü bağla; akım sınırın altındaysa çıkış ayarlı gerilimde kalmalı.'],
    trouble: [
      ['Çıkış ayarlanandan düşük, kırmızı LED yanıyor', 'Kart CC kipinde: yük akım sınırından fazla çekiyor. CC trimpotunu artır ya da yükü azalt.'],
      ['Çıkış girişe yakın ve ayar etkisiz', 'Giriş, çıkış + ≈ 1 V’tan düşük; düşürücü yükseltemez.'],
      ['Mavi “FULL” LED’i hiç yanmıyor', 'Şarj akımı CC ayarının ≈ %10’unun altına inmeden yanmaz; şarj sürüyor demektir.'],
      ['Modül 3 A üstünde aşırı ısınıyor', 'Bobin ve diyot ısınır; soğutucu ekle ya da 3 A altında kullan.'],
    ],
    equiv: [['LM2596 modülü', '3 A, CC yok, 150 kHz'], ['XL4016', '8 A, iki diyot + soğutuculu'], ['DPS5005', 'Ekranlı ayarlı kaynak modülü']],
    sim: 'Simülatör gerilim ve akım döngüsünü yumuşak minimumla birleştirir: yük akımı CC ayarına ulaşınca çıkış gerilimi düşer (mod CC). Düşüm 0,3 V + 0,15 Ω · I, verim diyot, bobin direnci ve anahtarlama kaybından hesaplanır; giriş 4,5 V altında çıkış kapanır.',
  },

  mp1584: {
    overview: [
      'MP1584EN, Monolithic Power Systems’in 3 A’lik küçük düşürücü (buck) entegresidir; bu modül 22 × 17 mm’lik bir kartta 4,5 – 28 V girişten ayarlı 0,8 – 20 V çıkış verir. Drone ve RC araçlarda 3S LiPo’dan 5 V, Raspberry Pi ya da ESP32 beslemek ve SIM800L için 4 V üretmek gibi yer ve ağırlığın önemli olduğu yerlerde kullanılır.',
      'Entegre içinde 150 mΩ’luk yüksek taraf MOSFET’i vardır ve 1,5 MHz’e kadar yüksek frekansta anahtarlar; bu sayede bobin ve kondansatörler küçüktür. Akım modlu denetim her çevrimde bobin akımını ölçer ve ≈ 3,5 A’de sınırlar. FB ucu 0,8 V referansa göre ayarlanır; hafif yükte darbe atlama kipiyle boşta akım yalnız ≈ 0,1 mA’dir.',
      'En büyük görev oranı ≈ %92 olduğundan çıkış en çok Vin · 0,92 − ≈ 0,5 V olabilir: 5 V çıkış için girişin en az ≈ 6 V olması gerekir. Küçük kart, kayıp ≈ 1,5 W’ı aşınca çok ısınır; sürekli 2 A üstünde soğutma önerilir. Simülatör verimi, düşümü ve 3,5 A akım sınırını modeller.',
    ],
    absmax: [['Giriş gerilimi', '28 V (entegre mutlak 30 V)'], ['Çıkış akımı', '3 A sürekli, 3,5 A tepe'], ['Jonksiyon sıcaklığı', '150 °C (ısıl kapatma)']],
    elec: [
      ['Giriş gerilimi', '—', '4,5', '—', '28', 'V'],
      ['Geri besleme gerilimi', '—', '0,78', '0,8', '0,82', 'V'],
      ['Akım sınırı', 'çevrim çevrim', '—', '3,5', '—', 'A'],
      ['Üst MOSFET direnci', '—', '—', '150', '—', 'mΩ'],
      ['Verim', '12 V → 5 V, 1 A', '—', '≈ 90', '92', '%'],
      ['Boşta akım', 'yüksüz', '—', '0,1', '—', 'mA'],
    ],
    package: [['Entegre kılıfı', 'SOIC-8E (açık pedli)'], ['Modül', '22 × 17 × 4 mm'], ['Bobin', '10 µH, 4 A']],
    formulas: [
      { name: 'Çıkış ayarı', expr: 'Vout = 0,8 V · (1 + R1 / R2)' },
      { name: 'Görev oranı', expr: 'D = Vout / Vin (≤ 0,92)' },
      { name: 'Giriş akımı', expr: 'Iin = Vout · Iout / (η · Vin)' },
      { name: 'Kayıp', expr: 'Pkayıp = Vout · Iout · (1 / η − 1)' },
    ],
    example: {
      title: '3S LiPo’dan (12 V) 5 V / 1 A',
      given: ['Vin = 12 V', 'Vout = 5 V, Iout = 1 A', 'η ≈ %90'],
      steps: ['Giriş gücü: Pin = 5 / 0,903 ≈ 5,54 W.', 'Giriş akımı: Iin = 5,54 / 12 ≈ 0,46 A.', 'Kayıp: 5,54 − 5 ≈ 0,54 W (kart ılık).', 'Görev oranı: D = 5 / 12 ≈ 0,42; geri besleme R2 = 10 kΩ ise R1 = (5 / 0,8 − 1) · 10 kΩ = 52,5 kΩ.'],
      result: 'Pilden ≈ 0,46 A çekilir; kayıp ≈ 0,5 W ile soğutucu gerekmez',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: MP1584 çıkışını izlemek',
      src: `// OUT+ → 10 kΩ → A0 → 10 kΩ → GND
void setup() {
  Serial.begin(9600);
}

void loop() {
  float v = analogRead(A0) * 5.0 / 1023.0 * 2.0;
  Serial.print("Cikis: ");
  Serial.println(v);
  if (v < 4.75) Serial.println("Dusuk: giris yetersiz ya da 3 A sinir");
  delay(1000);
}`,
    },
    test: ['Yüksüz çıkışı ölçerek trimpotu çok yavaş çevir (küçük trimpot çok hassastır).', 'Yükü bağla, çıkışın ±%2 içinde kaldığını doğrula.', 'Girişi yavaşça düşürerek çıkışın düşmeye başladığı gerilimi bul (≈ Vout + 1 V).'],
    trouble: [
      ['Çıkış girişten ≈ 1 V düşük ve ayar etkisiz', 'Giriş yetersiz (en büyük görev oranı %92). Girişi yükselt.'],
      ['Yükte çıkış birden düşüyor', '3,5 A akım sınırı; yükü azalt.'],
      ['Kart çok ısınıyor', 'Kayıp 1,5 W’ı aştı; akımı azalt veya hava akışı sağla.'],
      ['Trimpotu çevirince çıkış 20 V üstüne fırladı', 'Trimpot ters yöne çevrildi; yük bağlamadan ayarla.'],
    ],
    equiv: [['Mini-360 (MP2307)', '1,8 A, daha küçük'], ['LM2596 modülü', '3 A, daha büyük ve düşük verimli']],
    sim: 'Simülatör düşürücüyü en büyük görev oranı %92, düşüm 0,5 V + 0,2 Ω · I ve 3,5 A çevrim sınırıyla modeller; giriş akımı ve verim kayıp bileşenlerinden hesaplanır.',
  },

  bms: {
    overview: [
      'Li-ion koruma kartı (BMS), seri bağlı 2 ya da 3 hücreli 18650 paketini aşırı şarja, aşırı deşarja, aşırı akıma ve kısa devreye karşı korur. Paketin uçları B− / B+ ile, hücrelerin ara noktaları BM (2S) ya da B1, B2 (3S) ile karta lehimlenir; yük ve şarj cihazı P+ / P− uçlarına bağlanır. P+ doğrudan B+’ya bağlıdır; kesme P− yolunda yapılır.',
      'Her hücrenin gerilimini bir koruma entegresi (ör. HY2120) ayrı ayrı izler. Bir hücre 4,25 V’u aşarsa şarj MOSFET’i açılır (şarj kesilir, deşarj gövde diyotundan sürebilir); bir hücre 2,8 V altına inerse deşarj MOSFET’i açılır. Akım, MOSFET’lerin Rds(on) üzerindeki gerilimle ölçülür ve ≈ 10 A’de çıkış kesilir. Yük söküldüğünde (P− serbest kalınca) koruma kendini sıfırlar.',
      'Bu kartlar dengeleme (balans) yapmaz ya da yalnız çok küçük akımla yapar: hücreler bağlanmadan önce aynı gerilime getirilmelidir. Şarj cihazı CC/CV olmalı, gerilimi 2S’te 8,4 V, 3S’te 12,6 V’u geçmemelidir. Simülatör hücre gerilimlerini, eşikleri ve aşırı akım kesmesini modeller.',
    ],
    absmax: [['Hücre gerilimi', '4,3 V (aşırı şarj eşiği 4,25 V)'], ['Sürekli akım', '≈ 10 A (karta göre 5 – 20 A)'], ['Şarj gerilimi', '2S: 8,4 V, 3S: 12,6 V']],
    elec: [
      ['Aşırı şarj kesme', 'hücre başına', '4,20', '4,25', '4,30', 'V'],
      ['Aşırı şarj dönüş', 'hücre başına', '—', '4,15', '—', 'V'],
      ['Aşırı deşarj kesme', 'hücre başına', '2,7', '2,8', '2,9', 'V'],
      ['Aşırı deşarj dönüş', 'hücre başına', '—', '3,0', '—', 'V'],
      ['Aşırı akım', '—', '—', '≈ 10', '—', 'A'],
      ['Yol direnci', 'MOSFET çifti', '—', '≈ 20', '—', 'mΩ'],
    ],
    package: [['Kart', '≈ 42 × 16 mm, 5 / 6 lehim pedi'], ['MOSFET', '4 × 8205A (TSSOP-8)'], ['Koruma entegresi', 'HY2120 (SOT-23-6), hücre başına bir']],
    formulas: [
      { name: 'Paket gerilimi', expr: 'Vpaket = Σ Vhücre' },
      { name: 'Yol kaybı', expr: 'P = I² · Rds(on)' },
      { name: 'Deşarj kesme (paket)', expr: 'Vpaket,min ≈ n · 2,8 V', note: 'Hücreler dengesizse ilk düşen hücre keser.' },
    ],
    example: {
      title: '2S paketle 3 A motor',
      given: ['2 × 18650, 3,7 V', 'Yük akımı 3 A', 'Rds(on) ≈ 0,02 Ω'],
      steps: ['Paket gerilimi: 2 · 3,7 = 7,4 V.', 'Kart üstünde kayıp: P = 3² · 0,02 = 0,18 W (ılık).', 'Paket ≈ 5,6 V’a (hücre başına 2,8 V) inince deşarj kesilir.', '3 A, 10 A aşırı akım sınırının altındadır.'],
      result: 'Motor 7,4 V ile çalışır, kart ≈ 0,18 W ısınır; hücreler 2,8 V’a inince BMS keser',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: 2S paket gerilimini izlemek',
      src: `// P+ → 20 kΩ → A0 → 10 kΩ → GND (oran 3; 8,4 V → 2,8 V)
void setup() {
  Serial.begin(9600);
}

void loop() {
  float paket = analogRead(A0) * 5.0 / 1023.0 * 3.0;
  Serial.print("Paket: ");
  Serial.print(paket);
  Serial.println(" V");
  if (paket < 6.4) Serial.println("Pil zayif: sarj et");
  delay(1000);
}`,
    },
    test: ['Hücreleri bağlamadan önce her birinin gerilimini ölç; aralarındaki fark 0,05 V’tan az olmalı.', 'B−, ara uçlar ve B+ sırasıyla bağlandıktan sonra P+ / P− arasında paket gerilimi görülmeli.', 'Bazı kartlar ilk bağlantıdan sonra çıkışı kapalı başlatır; şarj cihazını kısa süre bağlayarak etkinleştir.'],
    trouble: [
      ['P+ / P− arasında gerilim yok', 'Koruma devrede (aşırı deşarj / akım) ya da kart etkinleştirilmedi; şarj cihazını bağla, yükü sök.'],
      ['Motor kalkışında çıkış kesiliyor', 'Kalkış akımı aşırı akım eşiğini geçiyor; daha yüksek akımlı BMS seç.'],
      ['Paket tam dolmuyor', 'Hücreler dengesiz; biri 4,25 V’a ulaşınca şarj kesilir. Hücreleri tek tek dengele.'],
      ['Kart ısınıyor', 'Akım × Rds(on) kaybı; sürekli akımı karta göre seç.'],
    ],
    equiv: [['TP4056 + DW01', 'Tek hücre (1S) şarj + koruma'], ['Balanslı 3S BMS', 'Dengeleme dirençli, daha pahalı']],
    sim: 'Simülatör her hücre gerilimini eşiklerle karşılaştırır: aşırı şarjda şarj yolu, aşırı deşarj ve aşırı akımda deşarj yolu kesilir (durum kilitlenir), yük kaldırılınca ya da gerilim dönüş eşiğine gelince sıfırlanır. Yol direnci ≈ 20 mΩ’dur.',
  },

  mb102: {
    overview: [
      'MB102 güç modülü, 830 delikli breadboard’ların bir ucuna takılan ve iki güç rayına aynı anda 5 V ya da 3,3 V veren küçük bir besleme kartıdır. Girişi 5,5 × 2,1 mm DC jak (6,5 – 12 V adaptör) ya da USB-A’dır; açma-kapama düğmesi ve yeşil güç LED’i vardır. Her rayın jumper’ı 5 V, 3,3 V ya da kapalı konumuna alınabilir.',
      'Jak girişi önce ters kutup koruma diyotundan (≈ 0,85 V) geçer, sonra AMS1117-5.0 doğrusal regülatörüyle 5 V’a düşürülür; 3,3 V ise 5 V’tan ikinci bir AMS1117-3.3 ile elde edilir. USB girişinde 5 V regülatörü atlayarak doğrudan 5 V rayına gelir. Doğrusal regülatörün kaybı (Vgiriş − Vçıkış) · I olduğundan 12 V adaptörden 300 mA çekmek ≈ 2 W ısı yapar.',
      'AMS1117’nin düşümü ≈ 1,1 – 1,3 V’tur: 5 V’un tam çıkması için jak girişi en az ≈ 7 V olmalıdır; 6,5 V’ta 5 V rayı ≈ 4,5 V’a düşer. Toplam akım ≈ 700 mA ile sınırlıdır. Simülatör diyotu, regülatör düşümünü, akım sınırını ve kayıpları modeller.',
    ],
    absmax: [['Giriş gerilimi (jak)', '12 V (AMS1117 en çok 15 V)'], ['Toplam çıkış akımı', '≈ 700 mA (regülatör sınırı 1 A)'], ['Regülatör kaybı', '≈ 1 W (SOT-223, soğutucusuz)']],
    elec: [
      ['Jak giriş gerilimi', '—', '6,5', '9', '12', 'V'],
      ['5 V rayı', '9 V giriş, 300 mA', '4,9', '5,0', '5,1', 'V'],
      ['3,3 V rayı', '100 mA', '3,23', '3,3', '3,37', 'V'],
      ['AMS1117 düşümü', '0,5 A', '—', '1,1', '1,3', 'V'],
      ['Koruma diyotu düşümü', '0,3 A', '—', '≈ 0,85', '—', 'V'],
      ['Boşta akım', 'LED dahil', '—', '≈ 7', '—', 'mA'],
    ],
    package: [['Kart', '53 × 33 mm'], ['Regülatörler', '2 × AMS1117 (SOT-223)'], ['Girişler', 'DC jak 5,5 × 2,1 mm + USB-A dişi']],
    formulas: [
      { name: 'Regülatör kaybı', expr: 'P = (Vgiriş − 0,85 V − 5 V) · I5V' },
      { name: '3,3 V regülatör kaybı', expr: 'P = (5 V − 3,3 V) · I3,3V' },
      { name: 'En düşük giriş', expr: 'Vgiriş,min ≈ 5 V + 1,1 V + 0,85 V ≈ 7 V' },
    ],
    example: {
      title: '9 V adaptörle karışık devre',
      given: ['Vgiriş = 9 V', '5 V rayından 200 mA, 3,3 V rayından 100 mA'],
      steps: ['AMS1117-5.0 her iki rayın akımını taşır: 300 mA.', 'Kayıp: (9 − 0,85 − 5) · 0,3 ≈ 0,95 W.', 'AMS1117-3.3 kaybı: (5 − 3,3) · 0,1 = 0,17 W.', 'Toplam 300 mA, 700 mA sınırının altında.'],
      result: '5 V regülatörü ≈ 0,95 W ile ısınır ama çalışır; 12 V adaptörde bu ≈ 1,9 W’a çıkardı',
    },
    test: ['Modülü takmadan girişi bağla, düğmeye bas, yeşil LED yanmalı.', 'Jumper’ları istenen gerilime al; her rayı multimetreyle ölç.', 'Breadboard’a takarken + / − işaretlerinin raylarla aynı yönde olduğunu kontrol et.'],
    trouble: [
      ['5 V rayı 4,5 V civarında', 'Adaptör gerilimi düşük (6,5 V); en az 7 V – 9 V kullan.'],
      ['Regülatör çok ısınıyor, çıkış kesiliyor', '12 V girişte yüksek akım: ısıl kapatma. 9 V adaptör ya da USB girişi kullan.'],
      ['Bir rayda gerilim yok', 'O rayın jumper’ı “OFF” konumunda ya da çıkarılmış.'],
      ['USB’de LED yanıyor ama 3,3 V yok', '3,3 V jumper’ı takılı mı kontrol et; AMS1117-3.3 yine 5 V’tan beslenir.'],
    ],
    equiv: [['YwRobot güç modülü', 'Aynı tasarım, farklı kart rengi'], ['LM2596 modülü', 'Anahtarlamalı, 3 A; breadboard’a takılmaz']],
    sim: 'Simülatör jak girişini 0,85 V diyot ve AMS1117 düşümü (1,05 V + 0,35 Ω · I, ≈ 1,1 A sınır) ile 5 V’a, oradan 3,3 V’a düşürür; USB’de 5 V doğrudan gelir. Raylar jumper seçimine göre bağlanır, regülatör kayıpları raporlanır.',
  },

  cn3791: {
    overview: [
      'CN3791 modülü, bir güneş panelinden tek hücreli Li-ion / LiPo pili şarj eden, MPPT (en büyük güç noktası izleme) özellikli bir şarj denetleyicisidir. Anahtarlamalı (düşürücü) yapıda olduğundan 9 – 18 V’luk paneli verimli biçimde 4,2 V’a çevirir ve 2 A’e kadar şarj akımı verir. Kartta kırmızı “şarj ediliyor” ve yeşil “doldu” LED’leri bulunur.',
      'Güneş paneli, akımı arttıkça gerilimi düşen bir kaynaktır; en çok gücü Voc’nin ≈ %75 – 80’i olan Vmp geriliminde verir. CN3791’in VMPPT ucu panel gerilimini bir bölücüyle 1,205 V referansla karşılaştırır: panel gerilimi ayarlı noktanın altına inmeye başlayınca şarj akımını azaltır. Böylece bulutlu havada panel çökmez, mümkün olan en büyük güç pile aktarılır.',
      'Şarj üç evrelidir: pil 2,9 V altındaysa ön şarj (%17,5 akım), ardından sabit akım (CC) ve 4,2 V’a ulaşınca sabit gerilim (CV). Akım ≈ C/10’a inince şarj biter; pil 4,05 V’a düşerse yeniden başlar. Modüller 6, 9, 12 ve 18 V MPPT sürümleriyle satılır; panelin Vmp’sine uygun olanı seçilmelidir. Simülatör panel–MPPT–pil etkileşimini modeller.',
    ],
    absmax: [['Panel gerilimi', '28 V'], ['Şarj akımı', '2 A (RCS = 0,06 Ω)'], ['Pil gerilimi', '4,2 V tek hücre']],
    elec: [
      ['Giriş gerilimi', '—', '4,5', '—', '28', 'V'],
      ['Şarj gerilimi (CV)', '—', '4,158', '4,2', '4,242', 'V'],
      ['MPPT referansı', 'VMPPT ucu', '1,18', '1,205', '1,23', 'V'],
      ['Ön şarj eşiği', '—', '—', '2,9', '—', 'V'],
      ['Yeniden şarj eşiği', '—', '—', '4,05', '—', 'V'],
      ['Anahtarlama frekansı', '—', '—', '300', '—', 'kHz'],
    ],
    package: [['Entegre', 'CN3791, SSOP-10'], ['Anahtar', 'AO4407 P-MOSFET (SOP-8)'], ['Kart', '≈ 40 × 26 mm, 2 vida klemensi']],
    formulas: [
      { name: 'MPPT ayarı', expr: 'Vmppt = 1,205 V · (1 + R1 / R2)' },
      { name: 'Şarj akımı', expr: 'Ich = 0,12 V / RCS' },
      { name: 'Güç dengesi', expr: 'Vpanel · Ipanel · η = Vpil · Ich' },
    ],
    example: {
      title: '5 W panelle 1 hücre şarjı',
      given: ['Panel Voc ≈ 12 V, 5 W', 'MPPT = 9 V', 'Pil 3,7 V'],
      steps: ['MPPT bölücüsü: R2 = 10 kΩ ise R1 = (9 / 1,205 − 1) · 10 kΩ ≈ 64,7 kΩ.', 'Panel ≈ 9 V’ta tutulur, ≈ 0,52 A verir: Pin ≈ 9,04 · 0,516 ≈ 4,67 W.', 'Pil tarafı: Ich ≈ 1,1 A, Pout = 3,7 · 1,1 ≈ 4,07 W.', 'Verim: 4,07 / 4,67 ≈ %87.'],
      result: 'Tam güneşte pil ≈ 1,1 A ile şarj olur; 2 A sınırına ulaşmaz',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: pil gerilimiyle şarj durumunu izlemek',
      src: `// BAT+ → 10 kΩ → A0 → 10 kΩ → GND (oran 2)
void setup() {
  Serial.begin(9600);
}

void loop() {
  float vbat = analogRead(A0) * 5.0 / 1023.0 * 2.0;
  Serial.print("Pil: ");
  Serial.print(vbat);
  Serial.println(" V");
  if (vbat >= 4.15) Serial.println("Dolmak uzere (CV)");
  delay(2000);
}`,
    },
    test: ['Pili bağla, sonra paneli bağla; kırmızı LED yanmalı.', 'Paneli gölgeleyince panel geriliminin MPPT değerinin altına inmediğini, akımın azaldığını gözle.', 'Pil 4,2 V’a ulaşıp akım düşünce yeşil LED yanmalı.'],
    trouble: [
      ['Şarj başlamıyor', 'Panel gerilimi MPPT ayarına ulaşamıyor (6 V panel + 9 V sürüm). Daha düşük MPPT sürümü seç.'],
      ['Şarj akımı çok düşük', 'Işık zayıf ya da MPPT ayarı panelin Vmp’sinden yüksek.'],
      ['Yeşil LED hemen yanıyor', 'Pil zaten dolu ya da bağlı değil.'],
      ['Pil 4,2 V’un üstüne çıkıyor', 'Modül 1S içindir; 2S pile bağlama.'],
    ],
    equiv: [['TP4056', 'USB’den 1 A doğrusal şarj, MPPT yok'], ['CN3065', 'Küçük güneş şarj entegresi, doğrusal, 1 A']],
    sim: 'Simülatör paneli diyotlu akım kaynağı olarak çözer; şarj akımı CC sınırı, CV (4,2 V) ve panel geriliminin MPPT noktasının altına düşmemesi koşullarından en küçüğüdür. Ön şarj, “doldu” kilidi ve 4,05 V yeniden şarj eşiği modellenir.',
  },

  panelvolt: {
    overview: [
      '3 haneli panel voltmetre, 0,36 inçlik kırmızı 7 segment göstergesiyle 0 – 100 V DC gerilim ölçen küçük bir modüldür. Ayarlı güç kaynaklarının ön paneline, akü ve güneş sistemlerinin kutularına takılır. Üç kablosu vardır: kırmızı (gösterge beslemesi), siyah (ortak toprak) ve sarı (ölçülen gerilim).',
      'Ölçüm girişi ≈ 100 kΩ’luk bir bölücüyle küçük bir mikrodenetleyicinin ADC’sine gelir; yazılım değeri ondalık noktası kayan 3 haneye çevirir: 10 V altında 0,01 V, 10 – 99,9 V arasında 0,1 V çözünürlük. Gösterge beslemesi ayrı olduğundan 0 V’a yakın gerilimler de okunabilir; 2 telli sürümlerde ise ölçülen gerilim modülü de besler ve ≈ 3,5 V altında çalışmaz.',
      'Ortak toprak zorunludur: ölçülen devrenin − ucu modülün siyah kablosuna bağlanmalıdır. Simülatör giriş direncini, besleme akımını ve gösterge biçimini modeller.',
    ],
    absmax: [['Ölçüm girişi', '100 V DC'], ['Besleme', '30 V'], ['Ters besleme', 'Korumasız']],
    elec: [
      ['Besleme gerilimi', '—', '3,5', '—', '30', 'V'],
      ['Besleme akımı', 'göstergeler yanık', '—', '≈ 16', '20', 'mA'],
      ['Ölçüm aralığı', '—', '0', '—', '99,9', 'V'],
      ['Giriş direnci', '—', '—', '≈ 100', '—', 'kΩ'],
      ['Doğruluk', '—', '—', '±1 % ±1 hane', '—', '—'],
    ],
    package: [['Gövde', '26 × 17,5 mm çerçeve, 22,5 × 14,5 mm kesit'], ['Kablo', '3 telli, ≈ 15 cm']],
    formulas: [
      { name: 'Giriş akımı', expr: 'Igiriş = Völç / 100 kΩ' },
      { name: 'Besleme gücü', expr: 'P = Vbesleme · 16 mA' },
    ],
    example: {
      title: '12 V aküyü izlemek',
      given: ['Völç = 12,6 V', 'Besleme akünün kendisi'],
      steps: ['Giriş akımı: 12,6 V / 100 kΩ ≈ 126 µA.', 'Besleme gücü: 12 · 0,016 ≈ 0,19 W.', '10 V üstünde gösterge “12.6” biçimindedir (0,1 V adım).'],
      result: 'Gösterge “12.6” okur; aküden toplam ≈ 16 mA çekilir',
    },
    test: ['Kırmızı ve siyahı 5 – 12 V’a bağla: gösterge yanmalı ve “0.00” okumalı.', 'Sarıyı ölçülen gerilime bağla, multimetreyle karşılaştır.'],
    trouble: [
      ['Gösterge yanmıyor', 'Besleme 3,5 V altında ya da kırmızı/siyah ters.'],
      ['Okuma rastgele', 'Ölçülen devreyle toprak ortak değil.'],
      ['Okuma ±0,2 V hatalı', 'Arkadaki kalibrasyon trimpotu (varsa) ile düzelt.'],
    ],
    equiv: [['2 telli voltmetre', '4,5 – 30 V, kendini ölçtüğü gerilimden besler'], ['Volt-ampermetre', '4 – 5 kablo, şöntle akım da ölçer']],
    sim: 'Simülatör göstergeyi ölçüm ucundaki gerilimden 3 haneye çevirir (10 V altı 0,01 V, üstü 0,1 V); giriş 100 kΩ yük, besleme ≈ 16 mA çeker ve ≈ 3,2 V altında gösterge söner.',
  },

  usbttl: {
    overview: [
      'USB-TTL dönüştürücü, bilgisayarın USB portunu mikrodenetleyicilerin kullandığı lojik seviyeli seri porta (UART) çevirir. Bilgisayarda bir COM portu olarak görünür; Seri Monitör, PuTTY gibi bir terminalden yazılan karakterler TXD ucundan çıkar, RXD ucuna gelen karakterler ekrana düşer. Kart, Arduino Pro Mini ve ESP-01 programlamak ya da GPS, HC-05, SIM800L gibi modüllerle bilgisayardan AT komutuyla konuşmak için kullanılır.',
      'CH340G sürümünde 12 MHz kristal, CP2102 sürümünde kristalsiz tek yonga vardır. VCC ucundan USB’nin 5 V’u ya da jumper ile 3,3 V çıkar; lojik seviyeler de bu jumper’a göre 5 V ya da 3,3 V olur. DTR ucu, bilgisayar portu açtığında kısa bir LOW darbesi verir; 100 nF kondansatörle Pro Mini’nin RESET ucuna bağlanınca otomatik yükleme sağlar.',
      'Bağlantı çaprazdır: dönüştürücünün TXD’si hedefin RX’ine, RXD’si hedefin TX’ine gider ve toprak ortak olmalıdır. İki tarafın baud hızı aynı olmalıdır; farklıysa “⸮ÿ” gibi çöp karakterler görünür. Simülatörde kartın “Gönder” düğmesi bilgisayar terminali gibi veri yollar, gelen satırlar kayıtta görünür.',
    ],
    absmax: [['RXD / TXD gerilimi', 'VCC + 0,3 V (3,3 V kipte 5 V uygulama)'], ['VCC çıkış akımı', '5 V: USB portu ≈ 500 mA; 3,3 V: ≈ 100 mA']],
    elec: [
      ['Baud hızı', 'CH340G', '50', '—', '2 000 000', 'bps'],
      ['Çıkış HIGH', '5 V kip', '4,5', '—', '5', 'V'],
      ['Çıkış LOW', '4 mA', '—', '—', '0,5', 'V'],
      ['Giriş eşiği', '5 V kip', '—', '≈ 2,5', '—', 'V'],
      ['Çalışma akımı', '—', '—', '≈ 12', '—', 'mA'],
    ],
    package: [['Kart', '≈ 36 × 17,5 mm'], ['Bağlantı', 'USB-A erkek, 6 pin 2,54 mm başlık'], ['Entegre', 'CH340G (SOIC-16) / CP2102 (QFN-28)']],
    formulas: [
      { name: 'Karakter süresi', expr: 't = 10 bit / baud', note: '8N1: 1 başlangıç + 8 veri + 1 dur biti.' },
      { name: 'Mesaj süresi', expr: 'T = n · 10 / baud' },
    ],
    example: {
      title: '64 baytlık satır ne kadar sürer?',
      given: ['Baud = 9600', 'Mesaj 64 karakter'],
      steps: ['Bir karakter: 10 / 9600 ≈ 1,04 ms.', '64 karakter: 64 · 1,04 ≈ 66,7 ms.', '115200 baud’da karakter süresi ≈ 86,8 µs olur.'],
      result: '9600 baud’da satır ≈ 67 ms sürer; 115200’de ≈ 5,6 ms',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: bilgisayardan gelen komutu işlemek (Serial)',
      src: `// Dönüştürücü TXD → Arduino D0 (RX), RXD → D1 (TX), GND ortak
void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
}

void loop() {
  if (Serial.available()) {
    String s = Serial.readStringUntil('\\n');
    s.trim();
    if (s == "LED1 ON") digitalWrite(13, HIGH);
    if (s == "LED1 OFF") digitalWrite(13, LOW);
    Serial.print("Arduino aldi: ");
    Serial.println(s);
  }
}`,
    },
    test: ['TXD ile RXD’yi birbirine bağla (geri döngü); terminalde yazdığın her şey geri gelmeli.', 'Hedefe bağla; baud hızlarının aynı olduğundan emin ol.'],
    trouble: [
      ['Hiçbir şey gelmiyor', 'TX / RX çapraz bağlanmadı ya da toprak ortak değil.'],
      ['Çöp karakterler geliyor', 'Baud hızı farklı; iki tarafı da aynı hıza ayarla.'],
      ['Bilgisayar portu görmüyor', 'CH340 / CP210x sürücüsünü kur; şarj-yalnız USB kablosu olabilir.'],
      ['3,3 V modül ısındı', 'Jumper 5 V’ta kaldı; 3,3 V’a al.'],
    ],
    equiv: [['FT232RL', 'FTDI yongası, daha pahalı, DTR/RTS tam'], ['PL2303', 'Eski, sürücü sorunları yaygın']],
    sim: 'Simülatör VCC ucunda 5 V / 3,3 V kaynak, TXD’de boşta HIGH çıkış modeller. “Gönder” ile yazılan metin TXD ağındaki kart pinlerine ve modüllere iletilir; RXD’ye gelen karakterler satır satır kayda düşer, baud farkı çöp karakter üretir.',
  },

  max485: {
    overview: [
      'MAX485 modülü, mikrodenetleyicinin UART sinyalini RS-485 diferansiyel hattına çevirir. RS-485’te veri iki tel arasındaki gerilim farkıyla taşınır (A > B: lojik 1, A < B: lojik 0); ortak mod gürültüsü iki tele eşit bindiği için fark değişmez. Böylece bükümlü çift kabloyla 1200 m’ye kadar mesafede ve gürültülü endüstriyel ortamlarda güvenilir haberleşme sağlanır.',
      'Entegre yarı çift yönlüdür (half-duplex): DE (sürücü etkin) HIGH iken DI’daki veri A/B’ye sürülür, RE (alıcı etkin, aktif LOW) LOW iken hattaki veri RO’dan okunur. Çoğu kullanımda DE ve RE birleştirilip tek pinle sürülür: göndermeden önce HIGH, gönderim bitince LOW. Hatta aynı anda yalnız bir verici konuşmalıdır; Modbus RTU gibi protokoller sırayı ana birim belirleyerek sağlar.',
      'Kartta 120 Ω sonlandırma direnci (R7) ve A’yı VCC’ye, B’yi GND’ye çeken ≈ 20 kΩ kutuplama dirençleri vardır. Sonlandırma hattın yalnız iki ucunda olmalıdır. Simülatörde aynı A/B hattına bağlı tüm MAX485’ler birbirini duyar; A ve B ters bağlanırsa veri bozulur.',
    ],
    absmax: [['VCC', '7 V'], ['A, B hat gerilimi', '−8 … +12,5 V'], ['DI, DE, RE', '−0,5 … VCC + 0,5 V']],
    elec: [
      ['Besleme', '—', '4,75', '5', '5,25', 'V'],
      ['Diferansiyel çıkış', '54 Ω yük', '1,5', '≈ 2', '5', 'V'],
      ['Alıcı eşiği', '—', '−0,2', '—', '+0,2', 'V'],
      ['Veri hızı', '—', '—', '—', '2,5', 'Mbps'],
      ['Boşta akım', 'DE = 0, RE = 0', '—', '0,3', '0,5', 'mA'],
      ['Giriş direnci (alıcı)', 'birim yük', '12', '—', '—', 'kΩ'],
    ],
    package: [['Entegre', 'MAX485CSA, SOIC-8'], ['Kart', '44 × 14 mm, 2 × 4 pin + 2’li klemens']],
    formulas: [
      { name: 'Hat yükü', expr: 'Rhat = 120 Ω ∥ 120 Ω = 60 Ω' },
      { name: 'Sürücü akımı', expr: 'I ≈ Vod / Rhat' },
      { name: 'Bit süresi', expr: 'tb = 1 / baud' },
    ],
    example: {
      title: 'İki uçta sonlandırılmış hat',
      given: ['Vod ≈ 2 V', 'Her iki uçta 120 Ω'],
      steps: ['Hat yükü: 120 ∥ 120 = 60 Ω.', 'Sürücü akımı: 2 / 60 ≈ 33 mA.', '9600 baud’da bit süresi ≈ 104 µs; 1200 m kablonun gecikmesi (≈ 5 ns/m) ≈ 6 µs ile çok küçüktür.'],
      result: 'Sürücü ≈ 33 mA verir; 9600 baud 1200 m’de rahat çalışır',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: RS-485 ile gönderen düğüm',
      src: `#include <SoftwareSerial.h>
// RO → D2, DI → D3, DE + RE → D4
SoftwareSerial rs(2, 3);
const int YON = 4;
int n = 0;

void setup() {
  pinMode(YON, OUTPUT);
  rs.begin(9600);
}

void loop() {
  digitalWrite(YON, HIGH);   // gönder
  rs.print("SAYI ");
  rs.println(n++);
  digitalWrite(YON, LOW);    // dinle
  delay(500);
}`,
    },
    test: ['İki modülün A’sını A’ya, B’sini B’ye bağla; bir modülü gönderici, diğerini alıcı yap.', 'Gönderici DE’yi HIGH yaptığında A − B ≈ +1,5 … +3 V (boşta 1) olmalı.', 'Alıcıda RE LOW iken RO’dan veri gelmeli.'],
    trouble: [
      ['Çöp veri geliyor', 'A ve B ters bağlı ya da baud hızları farklı.'],
      ['Hiç veri yok', 'Göndericide DE LOW kaldı ya da alıcıda RE HIGH.'],
      ['Son baytlar kayboluyor', 'DE çok erken LOW yapıldı; donanım Serial’de Serial.flush() ile gönderimin bitmesini bekle.'],
      ['Uzun hatta hatalar', 'Sonlandırma yalnız iki uçta olsun; ara düğümlerde R7’yi sök, toprak teli çek.'],
    ],
    equiv: [['MAX3485 / SP3485', '3,3 V sürümü'], ['TTL-RS485 otomatik yönlü modül', 'DE/RE’yi kendisi sürer']],
    sim: 'Simülatör DI’ya gelen seri veriyi, DE HIGH ve besleme 4 V üstündeyse aynı A/B ağına bağlı ve RE LOW olan tüm MAX485’lerin RO ucuna iletir. A/B ters bağlıysa veri bozulur; 120 Ω sonlandırma ve kutuplama dirençleri hat gerilimini belirler.',
  },

  hc12: {
    overview: [
      'HC-12, SI4463 radyo yongası ve bir STM8 mikrodenetleyiciden oluşan 433 MHz’lik kablosuz seri port modülüdür. RXD ucuna yazılan veri, aynı kanaldaki bütün HC-12’lerin TXD ucundan aynen çıkar; kullanıcı için iki kart arasında görünmez bir seri kablo gibidir. Açık alanda varsayılan kipte ≈ 1 km, FU4 kipinde ≈ 1,8 km menzil verir.',
      'SET ucu LOW yapılınca modül AT komut kipine geçer: AT+C001 … AT+C127 ile kanal (433,4 MHz + 400 kHz adım), AT+P1 … P8 ile verici gücü (−1 … +20 dBm), AT+FU1 … FU4 ile iletim kipi, AT+B9600 gibi komutlarla baud hızı ayarlanır; AT+RX bütün ayarları listeler. SET serbest bırakılınca (iç pull-up) şeffaf iletime döner. Ayarlar kalıcı olarak saklanır.',
      'İki modülün kanal, FU kipi ve baud hızı aynı olmalıdır. Verici gücü düşürüldükçe ve mesafe arttıkça bağlantı kopar. Simülatörde modüller kanal, kip ve menzili kontrol ederek birbirine veri iletir.',
    ],
    absmax: [['Besleme', '6 V (önerilen 3,2 – 5,5 V)'], ['Lojik uçlar', '5 V toleranslı'], ['Verici gücü', '+20 dBm (100 mW)']],
    elec: [
      ['Besleme', '—', '3,2', '—', '5,5', 'V'],
      ['Alıcı akımı', 'FU3', '—', '16', '—', 'mA'],
      ['Verici akımı', '+20 dBm', '—', '≈ 100', '—', 'mA'],
      ['Duyarlılık', 'FU3', '—', '−117', '—', 'dBm'],
      ['Kanal aralığı', '—', '—', '400', '—', 'kHz'],
      ['Seri hız', '8N1', '1200', '9600', '115200', 'bps'],
    ],
    package: [['Modül', '27,4 × 13,2 mm, metal kalkanlı'], ['Anten', 'Yay anten ya da IPEX konnektör']],
    formulas: [
      { name: 'Kanal frekansı', expr: 'f = 433,4 MHz + (k − 1) · 0,4 MHz' },
      { name: 'Güç (mW)', expr: 'P = 10^(dBm / 10) mW' },
      { name: 'Menzil ölçekleme (≈)', expr: 'd ≈ d20 · 10^((dBm − 20) / 27)' },
    ],
    example: {
      title: 'Kanal 5 ve P4 gücü',
      given: ['AT+C005', 'AT+P4 (8 dBm)'],
      steps: ['Frekans: 433,4 + 4 · 0,4 = 435,0 MHz.', 'Güç: 10^(8/10) ≈ 6,3 mW.', 'FU3 menzili ≈ 1000 · 10^((8 − 20) / 27) ≈ 360 m.'],
      result: 'Modül 435,0 MHz’te ≈ 6,3 mW ile yayın yapar, menzil ≈ 360 m’ye iner',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: HC-12 ile sayaç gönderen düğüm',
      src: `#include <SoftwareSerial.h>
// HC-12 TXD → D2, RXD → D3, SET → D4
SoftwareSerial hc(2, 3);
int n = 0;

void setup() {
  Serial.begin(9600);
  hc.begin(9600);
  pinMode(4, OUTPUT);
  digitalWrite(4, HIGH);   // şeffaf kip
}

void loop() {
  hc.print("T=");
  hc.println(n++);
  while (hc.available()) Serial.write(hc.read());
  delay(1000);
}`,
    },
    test: ['SET’i LOW yap, “AT” gönder: “OK” gelmeli.', '“AT+RX” ile iki modülün kanal, kip ve hızını karşılaştır.', 'SET’i serbest bırak, bir modüle yazılanın diğerinden çıktığını gör.'],
    trouble: [
      ['AT komutlarına yanıt yok', 'SET LOW değil ya da baud hızı farklı (AT kipinde modülün ayarlı hızı geçerli).'],
      ['Modüller birbirini duymuyor', 'Kanal veya FU kipi farklı; menzil yetersiz.'],
      ['Verirken modül resetleniyor', 'Besleme 100 mA darbeyi veremiyor; 100 µF kondansatör ekle.'],
      ['Çöp karakterler', 'Modülün baud hızı kodla aynı değil.'],
    ],
    equiv: [['HC-05', 'Bluetooth, ≈ 10 m, telefonla eşleşir'], ['LoRa Ra-02', 'Daha uzun menzil, SPI ile paket tabanlı']],
    sim: 'Simülatör RXD’ye gelen veriyi, aynı kanal ve FU kipinde, menzil içindeki (FU3 ≈ 1000 m · güç ölçeği) ve SET’i HIGH olan bütün HC-12’lerin TXD ucuna hava süresi gecikmesiyle iletir. SET LOW iken AT komutlarını yanıtlar ve ayarları değiştirir.',
  },

  sx1278: {
    overview: [
      'Ra-02, Ai-Thinker’ın Semtech SX1278 yongalı 433 MHz LoRa modülüdür. LoRa, “chirp” yayılı spektrum modülasyonu sayesinde gürültü seviyesinin altındaki sinyalleri bile çözebilir: düşük veri hızında kilometrelerce menzil ve çok düşük güç tüketimi sağlar. Uzak tarla sensörleri, su seviyesi ölçerler ve şebeke olmayan yerlerdeki telemetri için idealdir.',
      'Modül SPI ile sürülür (NSS, SCK, MOSI, MISO), DIO0 paket alındı / gönderildi kesmesini verir. Arduino LoRa kütüphanesiyle LoRa.begin(433E6) ile başlatılır; LoRa.beginPacket(), LoRa.print() ve LoRa.endPacket() paket gönderir, LoRa.parsePacket() gelen paketin boyunu döndürür. Yayılma katsayısı (SF 6 – 12), bant genişliği ve kodlama oranı menzil ile hız arasındaki dengeyi belirler: SF bir artınca hava süresi yaklaşık iki katına çıkar, duyarlılık ≈ 2,5 dB iyileşir.',
      'Ra-02 yalnız 3,3 V ile çalışır; lojik uçları da 3,3 V’tur. İki tarafın frekans, SF, bant genişliği ve senkron sözcüğü aynı olmalıdır. Simülatör bağlantı bütçesini (yol kaybı, RSSI, SNR) ve hava süresini hesaplar.',
    ],
    absmax: [['Besleme', '3,9 V (önerilen 1,8 – 3,7 V)'], ['Lojik uçlar', 'VCC + 0,3 V (5 V toleranslı değil)'], ['RF giriş', '+10 dBm']],
    elec: [
      ['Besleme', '—', '1,8', '3,3', '3,7', 'V'],
      ['Verici akımı', '+17 dBm', '—', '≈ 90 – 120', '—', 'mA'],
      ['Alıcı akımı', '—', '—', '11,5', '—', 'mA'],
      ['Uyku akımı', '—', '—', '0,2', '1', 'µA'],
      ['Duyarlılık', 'SF12, 125 kHz', '—', '−136', '—', 'dBm'],
      ['Duyarlılık', 'SF7, 125 kHz', '—', '−123', '—', 'dBm'],
    ],
    package: [['Modül', '17 × 16 mm, 1,27 mm yarım delikli'], ['Anten', 'IPEX konnektör (+ yay anten)']],
    formulas: [
      { name: 'Sembol süresi', expr: 'Ts = 2^SF / BW' },
      { name: 'Yol kaybı (≈)', expr: 'PL = 25,2 + 30 · log10(d) dB (433 MHz, yer seviyesi)' },
      { name: 'Alınan güç', expr: 'RSSI = Ptx − PL' },
      { name: 'Gürültü tabanı', expr: 'N = −174 + 10 · log10(BW) + 6 dB ≈ −117 dBm (125 kHz)' },
    ],
    example: {
      title: '5 km’de SF7 bağlantısı',
      given: ['Ptx = 17 dBm', 'd = 5000 m', 'SF7, BW 125 kHz'],
      steps: ['Yol kaybı: 25,2 + 30 · log10(5000) ≈ 136 dB.', 'RSSI = 17 − 136 ≈ −119 dBm.', 'SNR = −119 − (−117) ≈ −2 dB; SF7 sınırı −7,5 dB, bağlantı var.', '10 baytlık paketin hava süresi SF7’de ≈ 36 ms, SF12’de ≈ 991 ms.'],
      result: '5 km’de SF7 yeter (RSSI ≈ −119 dBm); 10 km için SF12 gerekir',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: LoRa paket alıcısı',
      src: `#include <SPI.h>
#include <LoRa.h>
// NSS → D10, RST → D9, DIO0 → D2, SPI: D11 / D12 / D13

void setup() {
  Serial.begin(9600);
  if (!LoRa.begin(433E6)) {
    Serial.println("LoRa bulunamadi");
    return;
  }
  Serial.println("Dinleniyor");
}

void loop() {
  int boy = LoRa.parsePacket();
  if (boy) {
    String s = "";
    while (LoRa.available()) s += (char)LoRa.read();
    Serial.print(s);
    Serial.print("  RSSI ");
    Serial.println(LoRa.packetRssi());
  }
}`,
    },
    test: ['Önce 3,3 V beslemeyi ölç; sonra LoRa.begin() 1 döndürmeli.', 'İki modülü yakın mesafede deneyip RSSI’yi not et.', 'Mesafeyi artırınca paketler kayboluyorsa SF’yi büyüt.'],
    trouble: [
      ['LoRa.begin() 0 döndürüyor', 'SPI uçları, NSS pini ya da 3,3 V besleme yanlış.'],
      ['Paket gelmiyor', 'İki taraf farklı SF / BW / senkron sözcüğüyle ayarlı ya da sinyal duyarlılığın altında.'],
      ['Modül ısındı, çalışmıyor', '5 V’a bağlanmış olabilir; yonga hasar görmüş olabilir.'],
      ['Gönderim çok yavaş', 'Yüksek SF’de hava süresi uzundur; SF’yi düşür.'],
    ],
    equiv: [['RFM95W', '868/915 MHz SX1276'], ['E32-433T', 'UART’lı LoRa modülü, AT ayarlı']],
    sim: 'Simülatörde gönderen düğümün paketi, aynı frekans, SF, BW ve senkron sözcüğündeki diğer Ra-02’lere hava süresi (Semtech formülü) kadar gecikmeyle ulaşır. Alınan güç log-mesafe yol kaybıyla (n = 3) hesaplanır; RSSI ve SNR duyarlılık sınırının altındaysa paket kaybolur.',
  },

  esp01: {
    overview: [
      'ESP-01, Espressif’in ESP8266EX Wi-Fi yongası ile 1 MB flaşı taşıyan, 2 × 4 pinli küçük bir modüldür. Fabrikadan AT komut yazılımıyla gelir: Arduino seri porttan “AT+CWJAP” ile Wi-Fi ağına bağlanır, “AT+CIPSTART” ile TCP bağlantısı açar, “AT+CIPSEND” ile veri gönderir ve gelen veriyi “+IPD” satırıyla alır. Böylece Wi-Fi’si olmayan bir Arduino Uno internete veya yerel ağdaki bir sunucuya bağlanabilir.',
      'Modül yalnız 3,0 – 3,6 V ile çalışır; Wi-Fi yayını sırasında 170 – 300 mA tepe akım çeker. Arduino Uno’nun 3V3 ucu ≈ 50 mA verebildiği için yetmez, modül sürekli resetlenir; ayrı bir 3,3 V regülatör (AMS1117-3.3) gerekir. RX ucu 5 V toleranslı değildir: 5 V Arduino’nun TX’i 1 kΩ / 2 kΩ bölücü ya da seviye dönüştürücüyle bağlanmalıdır.',
      'EN (CH_PD) ucu HIGH olmalıdır; siyah ESP-01S’te kart üstünde pull-up vardır, mavi ESP-01’de dışarıdan bağlanmalıdır. GPIO0 açılışta LOW ise modül flaş yazma kipine girer. Varsayılan seri hız 115200 baud’dur. Simülatörde modül, sanal “Arcyra-WiFi” ağına ve ESP32 web sunucularına bağlanır.',
    ],
    absmax: [['Besleme', '3,6 V'], ['G/Ç uçları', '3,6 V (5 V toleranslı değil)'], ['Tepe akım', '≈ 300 mA (yayın)']],
    elec: [
      ['Besleme', '—', '3,0', '3,3', '3,6', 'V'],
      ['Ortalama akım', 'bağlı, boşta', '—', '≈ 80', '—', 'mA'],
      ['Tepe akım', '802.11b yayın', '—', '170', '300', 'mA'],
      ['Verici gücü', '802.11b', '—', '20', '—', 'dBm'],
      ['Seri hız', 'AT varsayılan', '—', '115200', '—', 'bps'],
      ['Derin uyku', '—', '—', '20', '—', 'µA'],
    ],
    package: [['Modül', '24,8 × 14,3 mm'], ['Anten', 'PCB menderes anten'], ['Flaş', '1 MB (8 Mbit)']],
    formulas: [
      { name: 'RX bölücüsü', expr: 'Vrx = 5 V · R2 / (R1 + R2) = 5 · 2 / 3 ≈ 3,3 V', note: 'R1 = 1 kΩ, R2 = 2 kΩ' },
      { name: 'Regülatör kaybı', expr: 'P = (5 V − 3,3 V) · I' },
    ],
    example: {
      title: 'AMS1117 ile ESP-01 beslemek',
      given: ['Giriş 5 V', 'ESP-01 ortalama 80 mA, tepe 300 mA'],
      steps: ['Ortalama kayıp: (5 − 3,3) · 0,08 ≈ 0,14 W.', 'Tepe anda: (5 − 3,3) · 0,3 ≈ 0,51 W (kısa süreli).', 'Uno 3V3 ucunun ≈ 50 mA sınırı tepe akımın altında kalır: ayrı regülatör şart.'],
      result: 'AMS1117-3.3 ve 10 µF + 100 µF kondansatörle ESP-01 kararlı çalışır',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: ESP-01’i AT komutuyla Wi-Fi’ye bağlamak',
      src: `#include <SoftwareSerial.h>
// ESP TXD → D2, ESP RXD ← D3 (bölücüyle). ESP baud: 9600 (AT+UART_DEF ile ayarlı)
SoftwareSerial esp(2, 3);

void komut(const char* k, int ms) {
  esp.print(k);
  esp.print("\\r\\n");
  unsigned long t = millis();
  while (millis() - t < ms) {
    while (esp.available()) Serial.write(esp.read());
  }
}

void setup() {
  Serial.begin(9600);
  esp.begin(9600);
  komut("AT", 300);
  komut("AT+CWMODE=1", 300);
  komut("AT+CWJAP=\\"Arcyra-WiFi\\",\\"arcyra123\\"", 5000);
  komut("AT+CIFSR", 500);
}

void loop() {
  while (esp.available()) Serial.write(esp.read());
}`,
    },
    test: ['Besleme 3,3 V ve EN HIGH iken “AT” gönder: “OK” gelmeli.', '“AT+GMR” ile yazılım sürümünü oku.', '“AT+CWJAP” sonrası “WIFI GOT IP” ve “AT+CIFSR” ile IP adresi görülmeli.'],
    trouble: [
      ['Yanıt yok, mavi LED yanmıyor', 'EN LOW ya da besleme yetersiz; EN’i 3,3 V’a bağla, ayrı regülatör kullan.'],
      ['Çöp karakterler', 'Baud hızı farklı; modül 115200’de olabilir. SoftwareSerial 115200’de güvenilmez, modülü AT+UART_DEF=9600,8,1,0,0 ile 9600’e al.'],
      ['Modül sürekli resetleniyor (“ready” tekrar tekrar)', 'Uno 3V3 ucu yetmiyor ya da kondansatör yok.'],
      ['AT+CWJAP FAIL', 'SSID / şifre yanlış.'],
    ],
    equiv: [['ESP-12F', 'Daha çok G/Ç, aynı yonga'], ['ESP32', 'Çift çekirdek, Wi-Fi + Bluetooth, kendisi programlanır']],
    sim: 'Simülatör AT, ATE0/1, AT+RST, AT+GMR, AT+CWMODE, AT+CWLAP, AT+CWJAP, AT+CIFSR, AT+CIPSTART, AT+CIPSEND, AT+CIPCLOSE ve AT+UART_DEF komutlarını yanıtlar. CWJAP sanal Wi-Fi ağına bağlanır, CIPSEND ile gönderilen HTTP isteği ağdaki ESP32 sunucusuna gider, yanıt “+IPD” ile gelir. Baud farkı çöp karakter üretir.',
  },

  sim800l: {
    overview: [
      'SIM800L, SIMCom’un dörtlü bant GSM/GPRS modülüdür; mikro SIM kartla mobil şebekeye kaydolup SMS gönderip alabilir, arama yapabilir ve GPRS ile veri bağlantısı kurabilir. Şebekenin olduğu her yerde çalıştığından uzaktaki bir kapı alarmının SMS göndermesi ya da SMS komutuyla bir rölenin açılması gibi projelerde kullanılır.',
      'Modül seri porttan AT komutlarıyla sürülür ve hızı otomatik algılar (genelde 9600). “AT+CSQ” sinyal gücünü (0 – 31), “AT+CREG?” şebeke kaydını, “AT+CMGF=1” metin kipini seçer; “AT+CMGS="numara"” sonrasında gelen “>” istemine mesaj yazılıp Ctrl+Z (0x1A) ile gönderilir. Gelen SMS “+CMTI” ya da “AT+CNMI=1,2,0,0,0” ayarlıysa doğrudan “+CMT” satırıyla bildirilir. NET LED’i 1 sn’de bir yanıp sönüyorsa şebeke aranıyor, 3 sn’de bir yanıyorsa kayıtlıdır.',
      'Besleme en kritik konudur: 3,4 – 4,4 V aralığında olmalı ve yayın anında 2 A’e varan akım darbelerini karşılayabilmelidir. 5 V’a bağlamak modülü bozabilir; 4,0 V’a ayarlanmış bir düşürücü ya da doğrudan Li-ion hücre ile 470 – 1000 µF kondansatör kullanılır. Lojik seviye 2,8 V’tur. Simülatör şebeke kaydını, SMS gönderme/alma akışını ve besleme sınırlarını modeller.',
    ],
    absmax: [['Besleme', '4,5 V (önerilen 3,4 – 4,4 V)'], ['Lojik uçlar', '3,1 V (2,8 V seviye)'], ['Tepe akım', '2 A (yayın darbesi)']],
    elec: [
      ['Besleme', '—', '3,4', '4,0', '4,4', 'V'],
      ['Boşta akım', 'kayıtlı', '—', '≈ 20', '—', 'mA'],
      ['Yayın darbesi', '577 µs', '—', '—', '2', 'A'],
      ['Uyku akımı', '—', '—', '0,7', '—', 'mA'],
      ['Lojik HIGH çıkış', '—', '2,4', '2,8', '—', 'V'],
      ['Seri hız', 'otomatik', '1200', '9600', '115200', 'bps'],
    ],
    package: [['Modül kartı', '25 × 23 mm'], ['SIM', 'Mikro SIM yuvası'], ['Anten', 'Yay anten / IPEX']],
    formulas: [
      { name: 'Sinyal (CSQ → dBm)', expr: 'P = −113 dBm + 2 · CSQ' },
      { name: 'Kondansatör düşümü', expr: 'ΔV = I · t / C' },
      { name: 'RX bölücüsü', expr: 'Vrx = 5 V · 20 kΩ / (10 kΩ + 20 kΩ) ≈ 3,3 V', note: '2,8 V lojik için 3,3 V sınırda kabul edilir; 4,7 kΩ / 10 kΩ ile 3,4 V da olur.' },
    ],
    example: {
      title: 'CSQ 20 ve 2 A darbe',
      given: ['AT+CSQ → +CSQ: 20,0', 'Darbe 2 A, 577 µs', 'C = 1000 µF'],
      steps: ['Sinyal gücü: −113 + 2 · 20 = −73 dBm (iyi).', 'Darbe sırasında kondansatör düşümü: 2 · 0,000577 / 0,001 ≈ 1,15 V.', 'Bu düşüm kaynak kablosunun desteğiyle küçülür; kalın kısa kablo şarttır.'],
      result: 'Sinyal iyi; 1000 µF tek başına yetmez, besleme 2 A verebilmeli',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: SIM800L ile SMS göndermek',
      src: `#include <SoftwareSerial.h>
// SIM800L TXD → D2, RXD ← D3 (bölücüyle), VCC: 4 V ayrı kaynak
SoftwareSerial gsm(2, 3);

void yaz() {
  delay(500);
  while (gsm.available()) Serial.write(gsm.read());
}

void setup() {
  Serial.begin(9600);
  gsm.begin(9600);
  gsm.println("AT");
  yaz();
  gsm.println("AT+CMGF=1");
  yaz();
  gsm.println("AT+CMGS=\\"+905551112233\\"");
  yaz();
  gsm.print("Kapi acildi!");
  gsm.write(26);   // Ctrl+Z: gönder
  yaz();
}

void loop() {
  while (gsm.available()) Serial.write(gsm.read());
}`,
    },
    test: ['Besleme 4 V iken NET LED’inin önce sık, ≈ 6 – 10 sn sonra 3 sn’de bir yandığını gör.', '“AT+CSQ” 10’un üstünde, “AT+CREG?” “0,1” dönmeli.', 'SMS gönderiminde “+CMGS: n” ve “OK” gelmeli.'],
    trouble: [
      ['Modül sürekli resetleniyor', 'Besleme 2 A darbeyi veremiyor; kalın kablo, 1000 µF kondansatör, 4 V / 2 A kaynak.'],
      ['“UNDER-VOLTAGE” ya da “OVER-VOLTAGE” uyarısı', 'Besleme 3,4 – 4,4 V dışında.'],
      ['AT+CREG? 0,2 dönüyor', 'Şebeke aranıyor: SIM takılı mı, anten bağlı mı, PIN kapalı mı?'],
      ['SMS ERROR dönüyor', 'AT+CMGF=1 verilmedi ya da şebekeye kayıt yok.'],
    ],
    equiv: [['SIM900A', 'Daha büyük, 5 V kartı olan sürümler'], ['SIM7600', '4G LTE modül']],
    sim: 'Simülatör 3,4 – 4,4 V aralığında açılır, SIM takılı ve CSQ ≥ 5 ise ≈ 6 sn sonra şebekeye kaydolur. AT, ATI, CSQ, CREG, CPIN, COPS, CBC, CMGF, CMGS (> istemi + 0x1A), CNMI, CMGR, CMGL, ATD ve ATH yanıtlanır; kart düğmeleriyle modüle SMS ya da arama gönderilir.',
  },

  levelshift: {
    overview: [
      'Lojik seviye dönüştürücü, 3,3 V ile çalışan bir sensörü ya da mikrodenetleyiciyi 5 V’luk bir devreyle güvenle konuşturmak için kullanılan küçük bir karttır. Her kanalda bir BSS138 N-kanal MOSFET ve iki 10 kΩ pull-up direnci vardır; dört kanal birbirinden bağımsız ve çift yönlüdür, yani aynı hat hem gönderme hem alma için kullanılabilir. I2C’nin SDA / SCL hatları için en yaygın çözümdür.',
      'MOSFET’in kapısı LV beslemesine, kaynağı LV tarafındaki hatta, savağı HV tarafındaki hatta bağlıdır. İki taraf da HIGH iken Vgs ≈ 0 olduğundan transistör kapalıdır ve her hat kendi pull-up’ıyla kendi seviyesinde durur. LV tarafı LOW çekilince Vgs = LV olur, transistör iletir ve HV tarafı da LOW’a iner. HV tarafı LOW çekilince önce gövde diyotu LV tarafını ≈ 0,6 V’a indirir, ardından transistör iletime geçip LV tarafını tam LOW yapar.',
      'Yükselen kenarlar 10 kΩ pull-up ile yavaş olduğundan devre ≈ 400 kHz’e kadar uygundur; hızlı SPI ya da WS2812 LED verisi için 74AHCT125 gibi tek yönlü tamponlar tercih edilir. Simülatör MOSFET’i ve gövde diyotunu analog olarak çözer.',
    ],
    absmax: [['BSS138 Vds', '50 V'], ['BSS138 Vgs', '±20 V'], ['Kanal akımı', '200 mA (BSS138 sürekli)']],
    elec: [
      ['LV beslemesi', '—', '1,8', '3,3', '5', 'V'],
      ['HV beslemesi', 'LV < HV', '—', '5', '≈ 10', 'V'],
      ['Eşik gerilimi', 'BSS138', '0,8', '1,3', '1,5', 'V'],
      ['Rds(on)', 'Vgs = 2,75 V', '—', '≈ 1,5', '3,5', 'Ω'],
      ['LOW çıkış', '1 mA', '—', '≈ 0,05', '—', 'V'],
      ['Hız', '10 kΩ, 50 pF', '—', '≈ 400', '—', 'kHz'],
    ],
    package: [['Kart', '≈ 15,5 × 14 mm, 2 × 6 pin'], ['Transistör', '4 × BSS138 (SOT-23)'], ['Direnç', '8 × 10 kΩ (0603)']],
    formulas: [
      { name: 'Yükselme süresi', expr: 'tr ≈ 2,2 · R · C = 2,2 · 10 kΩ · C' },
      { name: 'LOW gerilimi', expr: 'VOL ≈ I · Rds(on)' },
    ],
    example: {
      title: 'I2C hattında yükselme süresi',
      given: ['Pull-up 10 kΩ', 'Hat kapasitesi 50 pF'],
      steps: ['tr ≈ 2,2 · 10 000 · 50·10⁻¹² = 1,1 µs.', '400 kHz I2C’de saat periyodu 2,5 µs; HIGH yarısı ≈ 1,25 µs.', '1,1 µs yükselme süresi sınırdadır; uzun hatta pull-up’ı küçült (4,7 kΩ).'],
      result: '100 kHz’te rahat, 400 kHz’te sınırda çalışır',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino (5 V): 3,3 V butonu seviye dönüştürücüden okumak',
      src: `// 3,3 V tarafı: buton LV1 ile GND arasında
// 5 V tarafı: HV1 → D7 (LOW = basıldı)
void setup() {
  Serial.begin(9600);
  pinMode(7, INPUT);
}

void loop() {
  if (digitalRead(7) == LOW) Serial.println("Basildi");
  delay(200);
}`,
    },
    test: ['LV’ye 3,3 V, HV’ye 5 V, iki GND’yi ortak bağla.', 'Boştaki LVx ≈ 3,3 V, HVx ≈ 5 V okunmalı.', 'LV1’i GND’ye çek: HV1 de ≈ 0 V olmalı; HV2’yi GND’ye çek: LV2 de ≈ 0 V olmalı.'],
    trouble: [
      ['Her iki taraf da ≈ 3,3 V', 'HV beslemesi bağlı değil.'],
      ['HV tarafı LOW olmuyor', 'LV beslemesi yok: kapı gerilimi olmadan transistör iletemez.'],
      ['Hızlı sinyalde bozulma', '10 kΩ yükselme süresi yetmiyor; tek yönlü tampon kullan.'],
    ],
    equiv: [['TXS0108E', '8 kanal, otomatik yön algılamalı'], ['74AHCT125', 'Tek yönlü, hızlı (WS2812, SPI)'], ['Direnç bölücü', 'Yalnız 5 V → 3,3 V tek yön']],
    sim: 'Simülatör her kanalda simetrik BSS138 modeli (Vth ≈ 1,3 V) ve gövde diyotunu sayısal olarak çözer; 10 kΩ pull-up’lar LV ve HV beslemelerine bağlıdır. Bir taraf LOW çekilince diğer tarafın gerilimi gerçek devredeki gibi düşer.',
  },

  tca9548a: {
    overview: [
      'TCA9548A, bir I2C hattını sekiz ayrı alt hatta bölen bir çoklayıcıdır (multiplexer). Aynı adrese sahip modülleri (iki SSD1306 OLED, iki PCF8574, sekiz sıcaklık sensörü) tek bir mikrodenetleyiciye bağlamak ya da 3,3 V ve 5 V’luk I2C bölümlerini ayırmak için kullanılır. Kendisi 0x70 – 0x77 adreslerinden birine sahiptir (A0 – A2 uçları).',
      'Entegrenin tek bir 8 bitlik kontrol kaydı vardır; her bit bir kanalın SDx / SCx geçiş transistörlerini açar. Kart önce çoklayıcıya kanal maskesini yazar (ör. 0x01 kanal 0, 0x08 kanal 3), ardından hedef modülün adresiyle normal biçimde konuşur. Kapalı kanallardaki modüller ana hattı görmez. Birden fazla kanal aynı anda açılabilir ama aynı adresli modüller o zaman çakışır.',
      'Geçiş transistörleri seviye çevirmeye de izin verir: her alt hattın pull-up’ı kendi beslemesine bağlanabilir. RST ucu LOW yapılınca bütün kanallar kapanır. Simülatörde kanal açıldığında alt hat ana hatta bağlanır ve o kanaldaki modüllere erişilebilir.',
    ],
    absmax: [['Besleme', '6 V (önerilen 1,65 – 5,5 V)'], ['SDx / SCx', '6 V (5 V toleranslı)'], ['Kanal akımı', '≈ 25 mA']],
    elec: [
      ['Besleme', '—', '1,65', '—', '5,5', 'V'],
      ['Geçiş direnci', 'VCC 3,3 V', '—', '≈ 20', '—', 'Ω'],
      ['I2C hızı', '—', '0', '—', '400', 'kHz'],
      ['Bekleme akımı', '—', '—', '≈ 1', '—', 'µA'],
      ['Adres', 'A2..A0', '0x70', '—', '0x77', '—'],
    ],
    package: [['Entegre', 'TSSOP-24'], ['Kart', '≈ 32 × 21 mm, 2 × 12 pin']],
    formulas: [
      { name: 'Adres', expr: 'adres = 0x70 + 4·A2 + 2·A1 + A0' },
      { name: 'Kanal maskesi', expr: 'maske = 1 << kanal' },
    ],
    example: {
      title: 'A0 HIGH iken kanal 3’ü seçmek',
      given: ['A0 = 1, A1 = A2 = 0', 'Kanal 3'],
      steps: ['Adres: 0x70 + 1 = 0x71.', 'Maske: 1 << 3 = 0x08.', 'Wire.beginTransmission(0x71); Wire.write(0x08); Wire.endTransmission();'],
      result: '0x71’e 0x08 yazılınca yalnız kanal 3 açılır',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: iki PCF8574 (0x20) farklı kanallarda',
      src: `#include <Wire.h>
#include <TCA9548A.h>
#include <PCF8574.h>
TCA9548A mux;          // 0x70
PCF8574 pcf(0x20);

void setup() {
  Serial.begin(9600);
  Wire.begin();
  mux.begin(Wire);
  mux.closeAll();
  mux.openChannel(0);
  pcf.write8(0xFE);    // kanal 0'daki modül: P0 LOW
  mux.closeChannel(0);
  mux.openChannel(3);
  pcf.write8(0x7F);    // kanal 3'teki modül: P7 LOW
  mux.closeAll();
  Serial.println("Tamam");
}

void loop() {}`,
    },
    test: ['Çoklayıcıyı ana hatta bağla; I2C tarayıcı 0x70’i bulmalı.', 'Bir kanalı açınca o kanaldaki modüllerin adresleri de taramada görünmeli.', 'RST’yi LOW yapınca kanallar kapanmalı.'],
    trouble: [
      ['Alt kanaldaki modül bulunamıyor', 'Kanal açılmadı ya da yanlış kanal; alt hatta pull-up yok.'],
      ['Çoklayıcı yanıt vermiyor', 'A0 – A2 adresi koddakiyle aynı değil.'],
      ['İki modül birbirini bozuyor', 'Aynı adresli modüllerin kanalları aynı anda açık.'],
    ],
    equiv: [['PCA9548A', 'NXP eşdeğeri'], ['TCA9546A', '4 kanallı sürüm']],
    sim: 'Simülatör kontrol kaydına yazılan maskenin her biti için SDx/SCx ile SDA/SCL arasına ≈ 20 Ω geçiş direnci koyar. Kütüphane (TCA9548A / TCA9548 ve ham Wire yazımı) maskeyi günceller; sensörler, PCF8574, LCD ve OLED ekranlar yalnız açık kanal üzerinden bulunur. Aynı adresli iki ekran ayrı kanallarda farklı içerik gösterir; her ekran için kendi kanalı seçiliyken init() / begin() çağrılmalıdır. RST LOW olunca maske sıfırlanır.',
  },

  pcf8574: {
    overview: [
      'PCF8574, I2C üzerinden sekiz ek dijital uç (P0 – P7) sağlayan bir G/Ç genişleticidir. Yalnız iki pin (SDA, SCL) kullanarak bir Arduino’ya 8, adres köprüleriyle 8 modüle kadar 64 ek uç ekler. 16×2 LCD’lerin arkasındaki I2C sırt çantası da bu entegreyle yapılır. Adresi PCF8574’te 0x20 – 0x27, PCF8574A’da 0x38 – 0x3F aralığındadır.',
      'Uçlar “yarı çift yönlüdür” (quasi-bidirectional): 0 yazılan uç güçlü bir N-MOSFET ile toprağa çekilir ve 25 mA’e kadar akım çekebilir; 1 yazılan uç ise yalnız ≈ 100 µA’lik zayıf bir akım kaynağıyla HIGH tutulur. Bu yüzden LED’ler VCC → direnç → Pn biçiminde (LOW’da yanar) bağlanır. Giriş okumak için önce o uca 1 yazılır, sonra butonla toprağa çekildiğinde 0 okunur.',
      'Herhangi bir giriş değiştiğinde açık savaklı INT ucu LOW olur ve modül okununca bırakılır; bu sayede kart sürekli sorgulamak yerine kesme ile haberdar olabilir. Simülatör çıkış mandalını, zayıf pull-up’ı, uç seviyelerini ve INT davranışını modeller; modül TCA9548A kanalı üzerinden de bulunabilir.',
    ],
    absmax: [['Besleme', '7 V'], ['Uç başına akım', '25 mA (LOW)'], ['Toplam akım', '80 mA (VDD / VSS)']],
    elec: [
      ['Besleme', '—', '2,5', '—', '6', 'V'],
      ['LOW çıkış akımı', 'VOL = 1 V', '10', '25', '—', 'mA'],
      ['HIGH akım kaynağı', '—', '30', '≈ 100', '300', 'µA'],
      ['Giriş LOW eşiği', '—', '—', '—', '0,3·VDD', 'V'],
      ['Giriş HIGH eşiği', '—', '0,7·VDD', '—', '—', 'V'],
      ['I2C hızı', '—', '—', '—', '100', 'kHz'],
    ],
    package: [['Entegre', 'PCF8574T (SOIC-16) / PCF8574P (DIP-16)'], ['Kart', '≈ 34 × 22 mm']],
    formulas: [
      { name: 'Adres', expr: 'adres = 0x20 + 4·A2 + 2·A1 + A0' },
      { name: 'LED direnci', expr: 'R = (VCC − VLED) / I' },
      { name: 'Bit maskesi', expr: 'bayt = 0xFF & ~(1 << n)  (n. ucu LOW yap)' },
    ],
    example: {
      title: 'P0’a LED, P7’ye buton',
      given: ['VCC = 5 V', 'Kırmızı LED VF ≈ 2 V, 10 mA'],
      steps: ['Direnç: (5 − 2) / 0,01 = 300 Ω (330 Ω kullan).', 'P0’ı LOW yapmak, P7’yi giriş bırakmak için yazılacak bayt: 0xFF & ~0x01 = 0xFE.', 'Okumada P7 basılıysa bayt 0x7E, basılı değilse 0xFE gelir.'],
      result: '0xFE yazılır; LED yanar, P7 butonu okunabilir',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: PCF8574 ile LED ve buton',
      src: `#include <Wire.h>
#include <PCF8574.h>
PCF8574 pcf(0x20);

void setup() {
  Serial.begin(9600);
  Wire.begin();
  if (!pcf.begin()) Serial.println("PCF8574 yok");
}

void loop() {
  pcf.write(0, LOW);              // LED yan (VCC-330R-LED-P0)
  int b = pcf.read(7);            // buton P7-GND
  Serial.print("P7 = ");
  Serial.println(b);
  delay(300);
  pcf.write(0, HIGH);
  delay(300);
}`,
    },
    test: ['I2C tarayıcıyla adresi doğrula (A0 – A2 köprüleri).', 'write8(0x00) ile bütün uçlar ≈ 0 V, write8(0xFF) ile ≈ VCC olmalı (yüksüz).', 'Bir ucu GND’ye çekince INT LOW olmalı, read8() sonrası HIGH’a dönmeli.'],
    trouble: [
      ['LED sönük yanıyor', 'LED Pn → GND bağlı: HIGH akımı ≈ 100 µA’dir. VCC → direnç → Pn bağla ve LOW yaz.'],
      ['Buton hep 0 okunuyor', 'O uca daha önce 0 yazılmış; okumadan önce 1 yaz.'],
      ['Modül bulunamıyor', 'Adres köprüleri koddakiyle farklı ya da PCF8574A (0x38).'],
      ['Uç ısınıyor', 'LOW uçtan 25 mA’den fazla çekiliyor; seri direnci büyüt.'],
    ],
    equiv: [['MCP23017', '16 uç, gerçek giriş/çıkış yönü, iç pull-up'], ['74HC595', 'SPI benzeri kaydırma, yalnız çıkış']],
    sim: 'Simülatör yazılan baytı mandallar: 0 olan uçlar 20 Ω ile toprağa, 1 olanlar ≈ 40 kΩ ile VCC’ye bağlanır. Okuma uç gerilimlerinden (0,3·VDD / 0,7·VDD eşikleri) yapılır; giriş değişince INT LOW olur, okumayla temizlenir. Tillaart (write/read/write8/read8) ve xreef (pinMode/digitalWrite/digitalRead) API’leri desteklenir.',
  },

  mcp2515: {
    overview: [
      'MCP2515 modülü, Arduino’ya CAN (Controller Area Network) veriyolu ekler. CAN, otomobillerde motor denetim birimi, ABS, gösterge paneli gibi onlarca düğümün iki telle haberleştiği, hatalara karşı çok dayanıklı bir veriyoludur; endüstriyel makinelerde ve batarya yönetim sistemlerinde de kullanılır. Kartta MCP2515 CAN denetleyicisi (SPI ile sürülür) ve TJA1050 hat sürücüsü bulunur.',
      'CAN’da mesajlar adreslenmez, kimliklendirilir: her mesajın 11 bit (standart) ya da 29 bit (genişletilmiş) bir ID’si ve en çok 8 baytlık verisi vardır. Hattaki her düğüm her mesajı görür ve maske/filtre ile ilgilendiklerini seçer. Aynı anda gönderen düğümler ID bitleriyle tahkim yapar, düşük ID kazanır. Alıcılar her mesajı ACK biti ile onaylar; onay gelmezse gönderici tekrar dener.',
      'Hat çekinik (1) durumda iki tel ≈ 2,5 V’ta, baskın (0) durumda CAN-H ≈ 3,5 V, CAN-L ≈ 1,5 V’tadır. Hattın iki ucunda 120 Ω sonlandırma olmalıdır (kartta J1 köprüsü). Çoğu modülde kristal 8 MHz’tir; kodda MCP_16MHZ yazılırsa bit hızı yarıya iner ve haberleşme olmaz. Simülatör bit hızı uyumunu, sonlandırmayı, ACK’i ve filtreleri modeller.',
    ],
    absmax: [['VCC', '5,5 V (TJA1050 5 V ister)'], ['CAN-H / CAN-L', '−27 … +40 V'], ['SPI uçları', 'VCC + 0,3 V']],
    elec: [
      ['Besleme', 'TJA1050', '4,75', '5', '5,25', 'V'],
      ['Bit hızı', '8 MHz kristal', '—', '—', '500', 'kbit/s'],
      ['Baskın diferansiyel', '60 Ω', '1,5', '2', '3', 'V'],
      ['Çekinik gerilim', '—', '2', '2,5', '3', 'V'],
      ['Çalışma akımı', 'çekinik', '—', '≈ 15', '—', 'mA'],
      ['SPI hızı', '—', '—', '—', '10', 'MHz'],
    ],
    package: [['Denetleyici', 'MCP2515 (SOIC-18)'], ['Hat sürücü', 'TJA1050 (SOIC-8)'], ['Kart', '≈ 44 × 28 mm, 7 pin + 2’li klemens']],
    formulas: [
      { name: 'Hat yükü', expr: 'R = 120 Ω ∥ 120 Ω = 60 Ω' },
      { name: 'Mesaj süresi (≈)', expr: 't ≈ (47 + 8·n + doldurma) / bit hızı' },
      { name: 'Kristal hatası', expr: 'fgerçek = fkod · (fkristal / fkoddaki kristal)' },
    ],
    example: {
      title: '500 kbit/s’de 8 baytlık mesaj',
      given: ['Standart ID', '8 bayt veri', '500 kbit/s'],
      steps: ['Çerçeve ≈ 47 + 64 = 111 bit (+ ≈ 10 doldurma biti ≈ 120).', 'Süre: 120 / 500 000 ≈ 0,24 ms.', 'Kodda MCP_16MHZ, kartta 8 MHz varsa gerçek hız 250 kbit/s olur; diğer düğümle uyuşmaz.'],
      result: 'Bir mesaj ≈ 0,24 ms sürer; saniyede ≈ 4000 mesaj taşınabilir',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: mcp_can ile mesaj gönderme',
      src: `#include <SPI.h>
#include <mcp_can.h>
MCP_CAN CAN0(10);    // CS = D10
byte veri[8] = {0, 1, 2, 3, 4, 5, 6, 7};

void setup() {
  Serial.begin(115200);
  if (CAN0.begin(MCP_ANY, CAN_500KBPS, MCP_8MHZ) == CAN_OK) Serial.println("MCP2515 hazir");
  else Serial.println("MCP2515 hata");
  CAN0.setMode(MCP_NORMAL);
}

void loop() {
  veri[0]++;
  byte r = CAN0.sendMsgBuf(0x100, 0, 8, veri);
  if (r == CAN_OK) Serial.println("Gonderildi");
  else Serial.println("Hata: ACK yok");
  delay(500);
}`,
    },
    test: ['İki modülün H’sini H’ye, L’sini L’ye bağla; iki uçta J1 takılı olsun (H–L arası ≈ 60 Ω).', 'İki tarafta da aynı bit hızı ve doğru kristal seçimiyle begin() CAN_OK dönmeli.', 'Alıcıda INT LOW olduğunda readMsgBuf() ile mesaj okunmalı.'],
    trouble: [
      ['begin() CAN_FAILINIT dönüyor', 'SPI uçları veya CS pini yanlış; besleme 5 V değil.'],
      ['Gönderim CAN_SENDMSGTIMEOUT (7)', 'ACK yok: hatta başka düğüm yok, sonlandırma yok ya da bit hızları farklı.'],
      ['Mesaj yalnız kendine geliyor', 'begin() sonrası kart geri döngü kipinde kalır; CAN0.setMode(MCP_NORMAL) çağır.'],
      ['Alıcı hiç mesaj görmüyor', 'Maske/filtre mesajın ID’sini dışlıyor ya da kristal ayarı yanlış.'],
    ],
    equiv: [['SN65HVD230', '3,3 V hat sürücü (ESP32 TWAI ile)'], ['MCP2551', 'TJA1050 yerine eski sürücü'], ['MCP2518FD', 'CAN-FD destekli denetleyici']],
    sim: 'Simülatörde mcp_can begin() modülü CS ve SPI pinlerinden bulur; gerçek bit hızı kristal ayarıyla ölçeklenir. sendMsgBuf mesajı aynı H/L ağındaki, aynı bit hızında ve normal kipteki düğümlere iletir; sonlandırma yoksa ya da onaylayan düğüm yoksa CAN_SENDMSGTIMEOUT döner. Alıcıda INT LOW olur, readMsgBuf ile okunur.',
  },
};
