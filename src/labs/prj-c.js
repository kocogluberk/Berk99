// Föy partisi prj-c (biçim: index.js): IoT ve güç, Telefon sensörleri, Mini projeler, Güç elektroniği, Lehim atölyesi.
// "Kuram" sütunu aşağıdaki formüllerden hesaplanır; "Simülasyon" sütunu ölçülmüştür ve tests/labs-prj-c.test.js'te
// devre yeniden çalıştırılarak denetlenir.

// ------------------------------------------------------------------ sayı yazımı
const n = (v, d = 2) => v.toFixed(d).replace('-', '−').replace('.', ',');
const V = (v, d = 2) => `${n(v, d)} V`;
const mV = (v, d = 1) => `${n(v * 1e3, d)} mV`;
const A = (i, d = 3) => `${n(i, d)} A`;
const mA = (i, d = 1) => `${n(i * 1e3, d)} mA`;
const W = (p, d = 2) => `${n(p, d)} W`;
const ms = (t, d = 0) => `${n(t * 1e3, d)} ms`;
const s = (t, d = 2) => `${n(t, d)} s`;
const pct = (x, d = 0) => `%${n(x * 100, d)}`;
const B = ['Ölçüm', 'Kuram', 'Simülasyon'];
const D = ['Büyüklük', 'Değer', 'Nasıl seçildi'];

// ------------------------------------------------------------------ ortak formüller
/** LED'lerin anma ileri gerilimi (V) */
const VF = { kirmizi: 1.9, turuncu: 2.0, sari: 2.05, yesil: 2.2, mavi: 3.0, beyaz: 3.1 };
const RP = 25; // Ω — Uno çıkış pininin yaklaşık iç direnci
/** Uno pininden seri dirençle sürülen LED'in akımı */
const pinLed = (renk, R = 220) => (5 - VF[renk]) / (R + RP);
/** Kaynaktan seri dirençle beslenen LED'in akımı */
const led = (V0, renk, R) => (V0 - VF[renk]) / R;
const adc = (v, ref = 5) => Math.floor((v / ref) * 1023);
/** LDR direnci (Ω): 10 lx'te 10 kΩ, eğim −0,8 */
const ldr = (lx) => 10000 * (lx / 10) ** -0.8;
const ldrLux = (R) => 10 * (10000 / R) ** 1.25;
const par = (a, b) => (a * b) / (a + b);
/** 12 V fanın akımı: ≈ 3,5 V'un altında dönmez, üstünde ≈ 80 Ω gibi davranır */
const fan = (u) => (u - 3.5 + 0.02 * u) / 80;
const map = (x, a, b, c, d) => Math.trunc(((x - a) * (d - c)) / (b - a)) + c; // Arduino map(): tam sayı bölmesi

// ------------------------------------------------------------------ IoT ve güç
const L298 = (duty, U = 12, R = 20) => (U * duty * R) / (R + 2 * 1.6); // iki anahtar × 1,6 Ω
const mq2 = (ppm) => 5 * (0.08 + 0.85 * Math.sqrt((ppm - 200) / 9800)); // sensör eğrisi (V)
const mq2ppm = (a) => 200 + 9800 * ((a / 1023 - 0.08) / 0.85) ** 2; // ADC değerinden yoğunluk
const yukseklik = (p, p0 = 1013.25) => 44330 * (1 - (p / p0) ** (1 / 5.255));
const SEG = (5 - 1.9) / (1000 + RP + 6 * RP); // altı segment tek hane pinine akar

// ------------------------------------------------------------------ güç elektroniği
/** 1N4007 ileri gerilimi: 0,1 A'de 0,72 V, idealsizlik 1,9 (Shockley bağıntısı, 27 °C) */
const vd = (i) => 0.72 + 1.9 * 0.02585 * Math.log(i / 0.1);
const IQ78 = 0.005; // A — 7805'in kendi çektiği akım
const buckIn = (P, U) => P / (0.85 * U) + 0.005; // LM2596: ≈ %85 verim + 5 mA

// ------------------------------------------------------------------ mini projeler
const su = (mm) => 5 * (0.02 + 0.68 * Math.sqrt(mm / 40)); // su seviye sensörünün eğrisi (V)
const suDerinlik = (a) => 40 * ((a / 1023 - 0.02) / 0.68) ** 2; // ADC değerinden derinlik (mm)
const nota = (k) => 440 * 2 ** ((k - 69) / 12); // eşit düzenli gam, k: MIDI numarası
const ldrA0 = (lx) => (5 * 10000) / (10000 + ldr(lx)); // LDR 5 V'ta, 10 kΩ GND'de

// ------------------------------------------------------------------ lehim
/** Soğuk pedin (25 °C) uç sıcaklığından erime noktasına ulaşma süresi: τ ln((T_uç − 25)/(T_uç − T_erime)) */
const isinma = (tau, melt, tip = 330) => tau * Math.log((tip - 25) / (tip - melt));
/** Pedin 320 °C üstünde biriktirdiği ısı dozu 3 olunca kalktığı an (T(t) üstel; sayısal toplama) */
const kalkma = (tau, tip = 450) => {
  let t = 0;
  for (let doz = 0; doz < 3; t += 1e-3) doz += (1e-3 * Math.max(0, tip - (tip - 25) * Math.exp(-t / tau) - 320)) / 40;
  return t;
};
const f555 = (R1, R2, C) => 1.44 / ((R1 + 2 * R2) * C);

// ------------------------------------------------------------------ anahtarlamalı çeviriciler (kayıp dökümü)
/** Yükseltici giriş akımı: çıkış gücü + Schottky + bobin + anahtarlama kaybı + kendi akımı */
const boostIn = (Vo, Io, Vi) => (Vo * Io + 0.45 * Io + 0.1 * ((Vo * Io) / (0.9 * Vi)) ** 2 + 0.004 * Vo * Io) / Vi + 0.004;
/** Düşürücü giriş akımı: p = { vf Schottky, rl bobin direnci, ksw anahtarlama, iq kendi akımı } */
const buckGir = (Vo, Io, Vi, p) => (Vo * Io + p.rl * Io * Io + p.vf * Io * (1 - Vo / Vi) + p.ksw * Vi * Io) / Vi + p.iq;
const MP = { vf: 0.4, rl: 0.2, ksw: 0.008, iq: 0.0005 };

// ------------------------------------------------------------------ kablosuz ve güneş
/** Serbest uzaydan hızlı zayıflayan yer düzeyi yayılımı (dB): 1 m kaybı + 30 log10(d), 433 MHz */
const loraKayip = (d) => 20 * Math.log10((4 * Math.PI * 433e6) / 3e8) + 30 * Math.log10(d);
const rssi = (d) => 17 - loraKayip(d); // 17 dBm verici gücü
const loraMenzil = (duyarlik) => 10 ** ((17 - duyarlik - loraKayip(1)) / 30); // m
/** LoRa paketinin havada kalma süresi (s): SF, bayt, 125 kHz, 4/5 kodlama, 8 simge önek; SF11–12'de düşük hız kipi */
const havaSuresi = (sf, bayt) => (2 ** sf / 125e3) * (12.25 + 8 + 5 * Math.ceil((8 * bayt - 4 * sf + 28) / (4 * (sf - (sf > 10 ? 2 : 0)))));
/** 5 W / 12 V panelin V geriliminde verdiği güç (akım kaynağı + diyot modeli) */
const panelP = (v, isik) => v * ((5 / 12) * 1.25 * (isik / 1000 - Math.exp((v - 12) / 0.35)) - v / 2000);

// ------------------------------------------------------------------ telefon sensörleri (2)
const kyAO = (db) => 5 * (0.5 + (0.45 * (db - 30)) / 80); // ses modülünün analog çıkışı (V)
const vu = (db) => map(adc(kyAO(db)), 620, 960, 0, 8); // yanan NeoPixel sayısı
const ldrOku = (lx) => {
  const a = adc((5 * 1000) / (1000 + ldr(lx))); // LDR 5 V'ta, 1 kΩ GND'de
  return (1000 * (1023 - a)) / a;
};
/** 0,01 derecelik yay (m), Dünya yarıçapı 6371 km */
const yay = (6371000 * 0.01 * Math.PI) / 180;
const cosAnkara = Math.cos((39.9208 * Math.PI) / 180);

export default {
  'RFID kapı kilidi': {
    aim: 'RC522 okuyucuyla bir kartın kimlik numarasını (UID) okumak, yetkili kartta yeşil, yetkisiz kartta kırmızı LED yakan bir kapı kilidi kurmak; LED akımlarını ve açık kalma süresini ölçmek.',
    theory: [
      'RFID kartında pil yoktur: okuyucunun 13,56 MHz’lik manyetik alanı karttaki bobinde gerilim oluşturur, kart bu enerjiyle uyanıp numarasını geri yollar.',
      'UID (benzersiz kimlik) burada 4 bayttır. Her bayt onaltılık (hex) iki basamakla yazılır: DE AD BE EF kartı koda DEADBEEF diye gelir.',
      'RC522, Uno ile SPI hattından konuşur: SCK (13) saat, MOSI (11) gidiş, MISO (12) dönüş, SDA/SS (10) seçim ucudur.',
      'Modül 3,3 V ile çalışır; beslemesi Uno’nun 3V3 pininden alınır, 5 V bağlanmaz.',
      'LED akımı: I = (5 V − V_LED) / (220 Ω + pinin iç direnci ≈ 25 Ω). Kırmızıda V_LED ≈ 1,9 V, yeşilde ≈ 2,2 V.',
    ],
    procedure: [
      'Projeyi çalıştır, seri monitörü aç ve “Karti okutun...” satırını gör. Bir voltmetre ekleyip RC522’nin 3,3 V ve GND bacaklarına bağla; beslemeyi kaydet.',
      'Okuyucuya tıkla, Özellikler’deki “Okuyucuya yaklaştırılan kart” listesinden Öğrenci kartını (DE AD BE EF) seç. Hangi LED’in yandığını ve seri monitördeki iki satırı yaz.',
      'Yeşil LED yanıkken LED1’e tıkla ve akımını Canlı Ölçümler’den oku. LED kaç saniye açık kalıyor?',
      'Kartı değiştirmeden 5 saniye bekle: kapı yeniden açılıyor mu? Sonra “Kart yok” seçip aynı kartı tekrar okut.',
      '“Kart yok” seç, ardından Beyaz kartı (04 B2 9E 61) okut. “Yetkisiz kart!” satırını ve LED2’nin akımını kaydet.',
      'Uno’nun kodunda YETKILI sabitini "04B29E61" yap. Bu kez hangi kartın kapıyı açtığını dene.',
      'Son olarak YETKILI’yi boşluklu yaz ("04 B2 9E 61") ve doğru kartı okutunca ne olduğunu gözle; nedenini not et, sonra düzelt.',
    ],
    expected: [
      B,
      ['Okuyucunun besleme gerilimi', V(3.3), '3,30 V'],
      ['Yeşil LED akımı (yetkili kart)', mA(pinLed('yesil')), '11,5 mA'],
      ['LED’in yanık kalma süresi', s(1.5), '1,50 s'],
      ['Kırmızı LED akımı (yetkisiz kart)', mA(pinLed('kirmizi')), '12,7 mA'],
      ['Aynı kart okuyucuda bırakılınca', 'yeniden okunmaz', 'yeniden okunmaz'],
    ],
    errors: [
      'SDA kablosu 10 yerine başka pinde → seri monitörde “RC522 bulunamadı” uyarısı, kart okunmaz → SDA’yı D10’a tak ya da koddaki mfrc522(10, 9) satırını değiştir.',
      'UID boşluklu yazılmış (“DE AD BE EF”) → kart okunur ama hep “Yetkisiz kart!” çıkar → koddaki metni seri monitörde göründüğü gibi bitişik ve büyük harfle yaz.',
      'RC522’nin beslemesi takılmamış ya da GND unutulmuş → modül hiç yanıt vermez → 3,3 V ucunu 3V3 pinine, GND’yi GND’ye bağla.',
      'Kart “Kart yok” yapılmadan ikinci kez denenmiş → hiçbir şey yazılmaz, devre bozuk sanılır → kartı uzaklaştırıp yeniden yaklaştır.',
    ],
    questions: [
      'Dört baytlık bir UID ile kaç farklı kart numarası yazılabilir?',
      'Yeşil LED’in akımı neden kırmızınınkinden biraz küçüktür?',
      'Kod, kart okuyucunun önünde dursa bile neden ikinci kez kapıyı açmaz?',
      'Yalnız UID’ye bakan bir kilit gerçek bir ev kapısı için neden yeterince güvenli değildir?',
      'Kapıyı LED yerine 12 V’luk bir kilit bobiniyle açmak istersen devreye ne eklemelisin?',
    ],
    answers: [
      '4 bayt = 32 bit olduğundan 2³² ≈ 4,29 milyar numara yazılabilir.',
      `Yeşil LED’in ileri gerilimi daha yüksektir (≈ 2,2 V), dirence daha az gerilim kalır: (5 − 2,2)/245 = ${mA(pinLed('yesil'))}, kırmızıda (5 − 1,9)/245 = ${mA(pinLed('kirmizi'))}.`,
      'Okuma bitince PICC_HaltA() kartı uyku durumuna alır; kart alandan çıkıp yeniden girmeden PICC_IsNewCardPresent() doğru dönmez.',
      'UID şifresiz gönderilir ve boş kartlara kopyalanabilir; güvenli kilitlerde kartla karşılıklı şifreli doğrulama yapan kart türleri kullanılır.',
      'Pin en çok 20–40 mA verebilir; araya bir röle modülü ya da MOSFET, bobine ters paralel diyot ve ayrı 12 V kaynak gerekir, GND’ler ortaklanır.',
    ],
    extend: [
      'Kodda bir dizi kullanarak üç farklı kartı yetkili yap ve her kart için seri monitöre bir ad yazdır.',
      'D7’ye bir röle modülü ekle, 12 V’luk lambayı “kapı açık” ışığı gibi yak.',
      'Yetkisiz üç denemeden sonra 10 saniye okumayı durduran ve buzzer çalan bir kilitleme ekle.',
    ],
  },

  'SD karta veri kaydı': {
    aim: 'A0’daki gerilimi saniyede bir ölçüp SD karttaki veri.csv dosyasına zaman damgasıyla yazmak; dosyadaki değerleri devredeki gerilimle karşılaştırmak ve kart çıkınca veriye ne olduğunu görmek.',
    theory: [
      'Veri kaydedici (data logger) ölçümü kalıcı belleğe yazar: Uno’nun enerjisi kesilse de dosya kartta kalır.',
      'CSV (virgülle ayrılmış değerler) düz metindir: her satır bir ölçüm, virgülün solu süre (ms), sağı değerdir. Tablo programları doğrudan açar.',
      'Potansiyometre bir gerilim bölücüdür: V_A0 = 5 V × konum. analogRead() bunu 0–1023 arası sayıya çevirir: N = V_A0 / 5 V × 1023.',
      'SD kart SPI hattını kullanır; CS (D4) kartı seçen uçtur. Dosya FILE_WRITE ile açılınca yazılar sona eklenir.',
      'f.close() arabellekteki veriyi karta gerçekten yazar; kapatılmamış dosyada elektrik kesilirse son satırlar kaybolur.',
    ],
    procedure: [
      'Projeyi çalıştır; seri monitörde “Kayit basladi” ve ardından “Satir 1: …” satırlarını gör.',
      'A0 ile GND arasına voltmetre bağla, potansiyometre %40’tayken gerilimi ve seri monitördeki değeri yaz.',
      'On saniye bekle. SD kart modülüne tıkla, Özellikler’deki “Kartın içeriği” bölümünden veri.csv’yi aç; ardışık iki satırın ilk sütunlarını çıkarıp aralarındaki süreyi bul.',
      'Potansiyometrenin konumunu %75 yap; dosyada yeni değerin hangi milisaniyede başladığını bul.',
      'Program çalışırken modülde “Kartı çıkar” düğmesine bas, 3 saniye sonra kartı geri tak. veri.csv’de hangi satırların eksik olduğuna bak.',
      'Kartı çıkarıp Uno’yu “Kartı sıfırla (RESET)” ile yeniden başlat: programın verdiği hata iletisini yaz.',
      'Kartı takıp yeniden sıfırla ve dosyaya bak: başlık satırı neden iki kez var?',
    ],
    expected: [
      B,
      ['A0 gerilimi (potansiyometre %40)', V(5 * 0.4), '2,00 V'],
      ['Kaydedilen değer (%40)', String(adc(2)), '409'],
      ['İki satır arasındaki süre', s(1, 2), '1,00 s'],
      ['Kaydedilen değer (%75)', String(adc(3.75)), '767'],
      ['Kart takılı değilken açılış iletisi', '“SD kart baslatilamadi”', '“SD kart baslatilamadi”'],
    ],
    errors: [
      'CS kablosu D4 yerine D10’da → “SD kart baslatilamadi”, kayıt başlamaz → CS’yi D4’e tak ya da koddaki CS sabitini değiştir.',
      'Kart takılmadan çalıştırılmış → program setup() içinde sonsuz döngüde bekler, ölçüm de yapmaz → kartı tak ve Uno’yu sıfırla.',
      'f.close() silinmiş → gerçek kartta dosya boş ya da eksik kalır → her yazmadan sonra dosyayı kapat.',
      'Uzun süreli kayıtta her sıfırlamada yeni başlık yazılması → tablo programı ortadaki “zaman_ms,deger” satırını sayı sanıp hata verir → SD.exists() ile dosya yoksa başlık yaz.',
    ],
    questions: [
      '%40 konumundaki gerilimi ve ADC değerini hesapla; dosyadaki sayıyla karşılaştır.',
      'Bir satır yaklaşık 12 bayt tutuyorsa 8 GB’lık kart saniyede bir kayıtla ne kadar yeter?',
      'Zaman damgası için millis() kullanmanın iki sakıncası nedir? Hangi parça bunu çözer?',
      'delay(1000) kullanılan bu programda gerçek donanımda satır aralığı neden 1 saniyeden biraz uzun olur?',
    ],
    answers: [
      `V = 5 × 0,40 = 2,00 V; N = 2,00/5 × 1023 = ${n(0.4 * 1023, 1)} → kesirli kısım atılır, dosyada ${adc(2)} yazar.`,
      `8·10⁹ / 12 ≈ ${n(8e9 / 12 / 1e6, 0)} milyon satır; saniyede bir satırla yaklaşık ${n(8e9 / 12 / 86400 / 365, 0)} yıl. Sınır pratikte kart değil besleme olur.`,
      'millis() her sıfırlamada 0’dan başlar ve gerçek tarihi bilmez (yaklaşık 50 günde de taşar). DS3231 gibi pilli bir gerçek zaman saati ikisini de çözer.',
      'Döngü süresi 1000 ms bekleme ile ölçme, dosya açma, yazma ve seri yazdırma sürelerinin toplamıdır; SD’ye yazma birkaç–onlarca ms sürer. Çözüm: millis() ile planlanmış kayıt.',
    ],
    extend: [
      'DS3231 ekleyip millis() yerine tarih ve saat yazdır.',
      'Potansiyometreyi LDR + 10 kΩ bölücüyle değiştir, gün boyunca ışığı kaydet ve CSV’yi tablo programında çizdir.',
      'Yalnız değer 20’den fazla değiştiğinde satır yazan bir kayıt mantığı kur; dosyanın ne kadar küçüldüğünü ölç.',
    ],
  },

  'nRF24 kablosuz iki kart': {
    aim: 'İki Arduino Uno arasında 2,4 GHz nRF24L01 modülleriyle sayaç değeri göndermek; gönderim aralığını, alındı onayını ve alıcıdaki LED’in davranışını incelemek.',
    theory: [
      'nRF24L01 2,4 GHz bandında çalışan bir alıcı-vericidir: aynı modül hem gönderir hem dinler. Uno ile SPI hattından konuşur; CE (D9) radyoyu etkinleştirir, CSN (D10) modülü seçer.',
      'İki taraf aynı 5 baytlık adresi (burada "00001") ve aynı kanalı kullanmalıdır; adres bir posta kutusu numarası gibidir.',
      'Otomatik onay (ACK): alıcı paketi alınca küçük bir yanıt yollar. radio.write() onay gelirse doğru, gelmezse yanlış döndürür; “gonderildi / alici yok” yazısı bundan gelir.',
      'Modül 1,9–3,6 V ile beslenir (3V3 pini). Gönderirken akım bir anda arttığı için gerçek devrede VCC–GND arasına 10–100 µF kondansatör eklenir.',
      'Sayaç her saniye bir artar ve LED yalnız tek sayılarda yanar: bir yanma-sönme periyodu iki paket sürer.',
    ],
    procedure: [
      'Projeyi çalıştır. Verici Uno’nun (UNO1) seri monitöründe ilk satırın “1 alici yok”, sonrakilerin “gonderildi” olduğunu gör; ilk paketin neden kaçtığını tahmin et.',
      'Alıcı Uno’yu (UNO2) seç; seri monitöründe “Alindi: …” satırlarının vericinin sayacıyla aynı olduğunu denetle.',
      'Alıcı modülün VCC–GND uçlarına voltmetre bağlayıp beslemeyi oku.',
      'Mavi LED’e tıkla; Canlı Ölçümler’de yandığı andaki akımı ve iki yanma arasındaki süreyi kaydet. LED hangi sayılarda yanıyor?',
      'Alıcı kodunda adresi "00002" yap ve çalıştır: iki seri monitörde ne değişti? Sonra geri al.',
      'Verici kodunda delay(1000) yerine delay(250) yaz; LED’in periyodunu yeniden ölç.',
      'Alıcı Uno’nun USB kablosunu Özellikler’den çıkar, vericinin ne yazdığını izle, kabloyu geri tak.',
    ],
    expected: [
      B,
      ['Modül beslemesi (VCC–GND)', V(3.3), '3,30 V'],
      ['Paketler arası süre', s(1), '1,00 s'],
      ['Alıcı LED’inin yanıp sönme periyodu', s(2), '2,00 s'],
      ['LED akımı (tek sayılı pakette)', mA(pinLed('mavi')), '8,3 mA'],
      ['Adresler farklıyken verici', '“alici yok” yazar', '“alici yok” yazar'],
    ],
    errors: [
      'Alıcı ve vericide adres ya da kanal farklı → verici sürekli “alici yok” yazar, alıcı boş kalır → iki kodda aynı adresi kullan.',
      'Modül VCC’si 5 V’a bağlı → gerçek modül bozulur → yalnız 3V3 pinini kullan.',
      'CE ile CSN yer değiştirmiş → “nRF24L01 bulunamadı” uyarısı → CE’yi D9’a, CSN’yi D10’a tak; RF24 radio(9, 10) sırasına uy.',
      'LED’in D13’e bağlı olması: D13 aynı zamanda SPI saat hattıdır (SCK) → gerçek Uno’da SPI açıkken digitalWrite(13, …) etkisiz kalır, LED radyo trafiğiyle kıpırdar → gerçek kartta LED’i boş bir pine (ör. D7) taşı ve kodu değiştir.',
    ],
    questions: [
      'Verici neden ilk pakette “alici yok” yazdı?',
      'LED’in periyodu neden paket aralığının iki katıdır?',
      'Onay (ACK) mekanizması olmasaydı verici paketin kaybolduğunu nasıl anlardı?',
      '2,4 GHz’te dalga boyu kaç cm’dir ve bu, modüldeki küçük antenle nasıl ilişkilidir?',
      'nRF24, Wi-Fi’li bir karta göre hangi durumda daha iyi seçimdir?',
    ],
    answers: [
      'İki kart aynı anda başladı; verici ilk paketi yollarken alıcı henüz startListening() satırına gelmemişti, onay veren olmadı.',
      'Sayaç bir tek bir çift olur; digitalWrite(13, gelen % 2) tek sayıda yakar, çiftte söndürür. Bir tam çevrim iki paket, yani 2 × 1 s = 2 s sürer.',
      'Anlayamazdı; alıcının ayrı bir mesajla yanıt vermesini programla kurmak gerekirdi. nRF24 bunu donanımla ve yeniden deneme sayısıyla birlikte yapar.',
      `λ = c/f = 3·10⁸ / 2,4·10⁹ = ${n(30 / 2.4, 1)} cm. Çeyrek dalga (≈ 3 cm) anten yeterli olduğundan kart üstündeki kıvrımlı bakır hat anten görevi görür.`,
      'Pille çalışan, az veri yollayan ve yönlendirici bulunmayan yerlerde: bağlantı kurma beklemesi yoktur, saniyeden kısa sürede gönderip uyur.',
    ],
    extend: [
      'Sayaç yerine A0’a bağladığın potansiyometrenin değerini gönder, alıcıdaki LED’i 500 eşiğine göre yak.',
      'Alıcıya LCD ekle ve son gelen sayıyı, arka arkaya kaçan paket sayısını göster.',
      'Üçüncü bir Uno + nRF24 ekleyip ikinci bir adresle aynı alıcıya veri yollat (openReadingPipe(1, …)).',
    ],
  },

  'L298N ile iki motor': {
    aim: 'L298N çift H-köprüsüyle iki DC motoru ileri, geri ve yerinde dönecek biçimde sürmek; PWM oranının ve sürücü kaybının motor gerilimine etkisini ölçmek.',
    theory: [
      'H-köprü dört anahtardan oluşur: IN1 = 1, IN2 = 0 iken akım motordan bir yönde, IN1 = 0, IN2 = 1 iken ters yönde geçer; motor yön değiştirir.',
      'Hız ENA/ENB pinindeki PWM ile ayarlanır: doluluk oranı D = analogWrite değeri / 255. 200 için D = %78, 150 için %59.',
      'L298N eski tip bir köprüdür; akım yolunda iki transistör vardır. Uygulamadaki model bunları iletimde 2 × 1,6 Ω sayar: V_motor = 12 V × D × R_m / (R_m + 3,2 Ω).',
      'Her motorun sargı direnci 20 Ω: I = V_motor / R_m. Uno bu akımı veremez, motor akımı ayrı 12 V kaynaktan gelir.',
      'Uno ile kaynağın GND’si ortak olmalıdır; yoksa IN ve EN pinlerindeki 5 V’un sürücüye göre bir anlamı kalmaz.',
    ],
    design: [
      D,
      ['Motor beslemesi', '12 V', 'L298N en az ≈ 7 V ister; kart üstü 5 V regülatörü de bundan beslenir'],
      ['Doluluk oranı (ileri/geri)', pct(200 / 255), 'analogWrite 200: hareket için yeterli, tam hız değil'],
      ['Doluluk oranı (dönüş)', pct(150 / 255), 'analogWrite 150: dönüşte daha yavaş ve denetimli'],
      ['Bir motorun akımı (ileri)', mA(L298(200 / 255) / 20, 0), 'L298N’in kanal başına 2 A sınırının çok altında'],
    ],
    procedure: [
      'Projeyi çalıştır ve seri monitörde Ileri (2 s) → Sola don (1 s) → Geri (2 s) → Dur (1 s) sırasını izle.',
      'Bir voltmetreyi OUT1–OUT2 arasına, bir ampermetreyi OUT1 ile sol motor arasına seri bağla. “Ileri” sırasında iki değeri yaz.',
      '“Sola don” sırasında voltmetrenin işaretini ve değerini kaydet; sağ motorunkiyle karşılaştır.',
      '“Dur” sırasında kaynağa tıklayıp çektiği akımı oku: motorlar dururken bu akım nereye gidiyor?',
      'Kodda motorlar(200, 200) yerine motorlar(255, 255) yaz; motor gerilimini yeniden ölç. Neden 12 V’a ulaşmıyor?',
      'Kaynağı 6 V yap: motor gerilimini ve sürücünün uyarısını not et, sonra 12 V’a dön.',
      'L298N’in GND kablosunu sil: motorlar ne yapıyor? Kabloyu geri bağla.',
    ],
    expected: [
      B,
      ['Motor uçlarındaki ortalama gerilim (ileri, 200/255)', V(L298(200 / 255)), '8,10 V'],
      ['Motor akımı (ileri, 200/255)', mA(L298(200 / 255) / 20, 0), '405 mA'],
      ['Sol motor gerilimi (sola dönüşte, 150/255)', V(-L298(150 / 255)), '−6,08 V'],
      ['Kaynaktan çekilen akım (dururken)', mA(0.036, 0), '36 mA'],
      ['Sola dönüşte motorların yönü', 'biri geri, biri ileri', 'biri geri, biri ileri'],
    ],
    errors: [
      'Uno’nun GND’si ile 12 V kaynağın GND’si bağlı değil → motorlar hiç dönmez, kod doğru görünür → iki GND’yi birleştir.',
      'ENA ya da ENB’ye analogWrite() yazılmayan bir pin bağlanmış → motor yalnız tam hız ya da duruyor → ~ işaretli PWM pinlerini (5 ve 6) kullan.',
      'IN3 ile IN4 yer değiştirmiş → “Ileri” komutunda robot olduğu yerde döner → kabloları ya da koddaki pin numaralarını değiştir.',
      'Motorları Uno’nun 5 V pininden beslemek → kart sıfırlanır, USB sınırı aşılır → motor beslemesini 12 V ucuna ayrı kaynaktan ver.',
    ],
    questions: [
      'analogWrite(5, 200) için motor gerilimini hesapla ve ölçümle karşılaştır.',
      'İleri giderken L298N’in kaybettiği güç yaklaşık kaç watt’tır?',
      'Robot sola dönerken neden sol motor geri, sağ motor ileri gider?',
      'IN1 ve IN2’nin ikisi de HIGH olursa motor ne yapar?',
      'Aynı işi MOSFET’li bir sürücü (ör. TB6612) neden daha verimli yapar?',
    ],
    answers: [
      `D = 200/255 = 0,784; V = 12 × 0,784 × 20/23,2 = ${V(L298(200 / 255))}. Ölçülen 8,10 V ile fark %1’in altındadır.`,
      `İletim anında akım 12/23,2 = 0,517 A, iki anahtardaki kayıp 0,517² × 3,2 × 0,784 = ${W(0.517 ** 2 * 3.2 * 0.784)}; iki motor için iki katı, ≈ ${W(2 * 0.517 ** 2 * 3.2 * 0.784, 1)}.`,
      'Tekerlekler zıt yönde itince robot ilerlemez, merkezi etrafında döner; sağ taraf öne, sol taraf arkaya gittiği için burun sola kayar.',
      'Motorun iki ucu da 12 V’a bağlanır; uçlar arasında gerilim kalmaz ve dönen motor kendi ürettiği akımla frenlenir.',
      'MOSFET’in iletim direnci onda biri kadardır (yaklaşık 0,1–0,5 Ω); aynı akımda gerilim düşümü ve ısı çok azalır, motora daha çok gerilim kalır.',
    ],
    extend: [
      'D değerini 0’dan 200’e yavaşça artıran bir “yumuşak kalkış” yaz.',
      'HC-SR04 ekle; engel 20 cm’den yakınsa motorları durdurup geri aldır.',
      'İki motorun PWM’ini 200 ve 190 yaparak düz gitmeyen bir robotun hız eşitlemesini dene.',
    ],
  },

  'Gaz alarmı (MQ-2 + röle + fan)': {
    aim: 'MQ-2 gaz sensörünün analog çıkışını izleyip eşik aşılınca buzzer’la uyaran ve röleyle 12 V’luk havalandırma fanını açan bir alarm kurmak; açma ve kapama eşiklerinin farklı olmasının nedenini görmek.',
    safety: [
      'Bu devre bir öğrenme projesidir; evdeki gaz ve karbon monoksit güvenliği için yalnız belgeli dedektör kullan.',
      'Gerçek sensörü çakmak gazıyla sınama; açık alev ve röle kontağındaki kıvılcım gaz birikmiş ortamda tehlikelidir.',
      'MQ-2’nin metal başlığı ısıtıcı yüzünden ısınır, çalışırken dokunma.',
    ],
    theory: [
      'MQ-2’nin içindeki ısıtılmış kalay oksit tabakanın direnci, havada yanıcı gaz ya da duman arttıkça düşer; modül bunu AO ucunda yükselen bir gerilime çevirir.',
      'Isıtıcı yaklaşık 150 mA çeker. Bu, tek başına Uno’nun 5 V hattındaki en büyük yüktür.',
      'Program eşiği ADC değeriyle verir: 400 / 1023 × 5 V ≈ 1,96 V.',
      'Histerezis: alarm 400’ün üstünde başlar, 350’nin altında biter. Aradaki 50’lik boşluk, değer eşik çevresinde dalgalanınca rölenin tıkırdamasını önler.',
      'Röle modülü LOW ile tetiklenir: D7 LOW olunca bobin çeker, COM–NO kapanır ve fan 12 V kaynağa bağlanır. Fanın akımı Uno’dan geçmez.',
    ],
    procedure: [
      'Projeyi çalıştır; “Sensor isiniyor...” satırından 1 s sonra gelen Gaz değerini oku. A0–GND arasına voltmetre bağlayıp gerilimi yaz.',
      'MQ-2’ye tıkla ve “Gaz yoğunluğu” kaydırıcısını 1000 ppm’den başlayıp 50 ppm’lik adımlarla artır; “GAZ ALGILANDI” satırının çıktığı değeri kaydet.',
      'Alarm çalarken fana tıkla, akımını ve gerilimini oku. Röle modülünün bobin akımını da not et.',
      'Buzzer’ı seçip Canlı Ölçümler’deki frekansı izle: hangi iki değer arasında gidip geliyor?',
      'Gaz yoğunluğunu 50 ppm’lik adımlarla azalt; “Hava temiz” satırının çıktığı değeri kaydet. Açılma değeriyle aynı mı?',
      'Kodda ESIK - 50 yerine ESIK yaz ve yoğunluğu eşik değerinde tutmayı dene; farkı gözle.',
      'Röle modülünün “Tetikleme” ayarını HIGH yap: temiz havada fan ne yapıyor? Nedenini yaz ve ayarı geri al.',
    ],
    expected: [
      B,
      ['A0 gerilimi (temiz hava, 300 ppm)', V(mq2(300)), '0,828 V'],
      ['Seri monitörde Gaz (300 ppm)', String(adc(mq2(300))), '169'],
      ['Alarmın başladığı yoğunluk', `${n(Math.ceil(mq2ppm(400) / 50) * 50, 0)} ppm`, '1550 ppm'],
      ['Fan akımı (alarmda)', mA(fan(12), 0), '109 mA'],
      ['Alarmın bittiği yoğunluk', `${n(Math.floor(mq2ppm(350) / 50) * 50, 0)} ppm`, '1100 ppm'],
    ],
    errors: [
      'Röle modülü HIGH ile tetiklenen türden → açılışta fan hemen döner, alarmda durur → koddaki HIGH/LOW’u değiştir ya da LOW tetiklemeli modül kullan.',
      'Fanı COM–NC arasına bağlamak → fan alarm yokken çalışır → fanın artısını NO ucuna al.',
      'digitalWrite(7, HIGH) satırını pinMode’dan sonra unutmak → sıfırlamada röle kısa süre çeker → çıkış düzeyini setup() içinde hemen ver.',
      'Isınma beklenmeden eşik ayarlamak → gerçek sensör ilk dakikalarda yüksek okur, yanlış alarm olur → birkaç dakika (ilk kullanımda daha uzun) ısındıktan sonra ayarla.',
      'Fanı doğrudan D7’ye bağlamak → pin 109 mA veremez, fan dönmez ve pin zarar görür → röle ya da MOSFET kullan.',
    ],
    questions: [
      '400’lük eşik kaç volta karşılık gelir ve sensör eğrisine göre hangi yoğunluktadır?',
      'Alarmın başladığı ve bittiği yoğunluklar neden farklıdır? Tek eşik kullanılsaydı ne duyulurdu?',
      'Isıtıcı, röle bobini ve buzzer birlikte 5 V hattından yaklaşık ne kadar akım çeker?',
      'Fan için röle yerine MOSFET kullanmanın bir üstünlüğü, bir eksikliği nedir?',
      'Bu devre neden gerçek bir gaz dedektörünün yerini tutmaz?',
    ],
    answers: [
      `400/1023 × 5 = ${V((400 / 1023) * 5)}. Eğrinin tersinden yoğunluk ≈ ${n(mq2ppm(400), 0)} ppm; kaydırıcı 50’şer ilerlediği için ilk aşılan adım 1550 ppm’dir.`,
      `Program 400’ün üstünde açar, 350’nin altında kapatır (≈ ${n(mq2ppm(350), 0)} ppm). Tek eşik olsaydı gürültü yüzünden röle art arda çekip bırakır, tıkırtı duyulurdu.`,
      'Isıtıcı 150 mA + röle bobini 70 mA + buzzer ortalama ≈ 11 mA ≈ 230 mA. USB’nin 500 mA sınırının altındadır ama payı bilmek gerekir.',
      'MOSFET sessizdir, aşınmaz ve PWM ile hız ayarlar; ama röle gibi devreleri birbirinden yalıtmaz ve 230 V’luk yükü tek başına anahtarlayamaz.',
      'MQ-2 pek çok gaza birlikte tepki verir, nem ve sıcaklıktan etkilenir, kalibrasyonu ve arıza denetimi yoktur; belgeli dedektörler bunları sınanmış biçimde sağlar.',
    ],
    extend: [
      'Kırmızı bir LED ve “sustur” butonu ekle: fan çalışmayı sürdürürken yalnız buzzer kapansın.',
      'LCD ekranda gaz değerini ve son alarmın süresini göster.',
      'Üç kademe yap: 300’de LED, 400’de fan, 600’de sürekli siren.',
    ],
  },

  'Hava istasyonu (BMP280 + BH1750)': {
    aim: 'Tek bir I2C hattına bağlı iki sensörden sıcaklık, basınç ve ışık okumak; basınçtan yükseklik hesaplamak ve referans basıncın sonuca etkisini görmek.',
    theory: [
      'I2C iki telli bir veri yoludur: SDA (A4) veriyi, SCL (A5) saati taşır. Her modülün kendi adresi olduğundan aynı iki tele birçok sensör bağlanabilir; BMP280 0x76, BH1750 0x23 adresindedir.',
      'Yükseldikçe üzerimizdeki hava azalır, basınç düşer. Uluslararası standart atmosfer bağıntısı: h = 44330 × (1 − (p/p₀)^0,1903) metre.',
      'p₀ deniz seviyesine indirgenmiş basınçtır; kodda 1013,25 hPa’dır. Hava durumu p₀’ı değiştirdiğinden hesaplanan yükseklik her gün oynar.',
      'Deniz seviyesine yakın yerde 1 hPa’lık düşüş yaklaşık 8,3 m’lik yükselmeye denktir.',
      'Lüks (lx) aydınlanma birimidir: loş oda ≈ 50 lx, aydınlık ofis ≈ 500 lx, güneşli dış ortam on binlerce lükstür.',
    ],
    procedure: [
      'Projeyi çalıştır; seri monitörde 2 saniyede bir gelen satırdaki dört büyüklüğü yaz.',
      'BMP280’in VCC–GND uçlarına voltmetre bağla ve beslemeyi oku.',
      'BMP280’de “Basınç” değerini 1012 hPa yap: yükseklik kaç metre arttı? Sonra 900 hPa yap ve yüksekliği kaydet.',
      'Bölgenin yüksekliğini bildiğin bir basınç dene (ör. Ankara için yaklaşık 910 hPa) ve hesaplanan yüksekliği yorumla.',
      'Kodda readAltitude(1013.25) içindeki sayıyı 1013.0 yap; 1013 hPa’da yüksekliğin sıfıra indiğini gör.',
      'BH1750’nin “Ortam ışığı” değerini 420, 5000 ve 20000 lx yap; okunan değerleri karşılaştır.',
      'BMP280’in I2C adresini Özellikler’den 0x77 yap ve programı sıfırla; seri monitördeki değişikliği yaz, adresi geri al.',
    ],
    expected: [
      B,
      ['Sıcaklık (ayar 22 °C)', '22,00 °C', '22,00 °C'],
      ['Yükseklik (1013 hPa)', `${n(yukseklik(1013))} m`, '2,08 m'],
      ['Yükseklik (900 hPa)', `${n(yukseklik(900), 1)} m`, '988,6 m'],
      ['Işık (ayar 420 lx)', '420 lx', '420 lx'],
      ['Sensörlerin beslemesi', V(3.3), '3,30 V'],
    ],
    errors: [
      'SDA ile SCL yer değiştirmiş → iki sensör de yanıt vermez → SDA’yı A4’e, SCL’yi A5’e bağla.',
      'BMP280’in adresi 0x77, kodda 0x76 → “BMP280 yok” iletisi, sıcaklık ve basınç yerine geçersiz değer → bmp.begin(0x77) yaz ya da modülün adres ucunu değiştir.',
      'Yalnız BH1750’nin SDA’sı kopuk → ışık −2,00 lx görünür, basınç doğru gelir → kopuk olan sensörün kablolarını denetle; bir sensörün doğru çalışması hattın sağlam olduğunu gösterir.',
      'Yüksekliğin her gün değişmesini arıza sanmak → p₀ sabit alındığı içindir → o günkü deniz seviyesi basıncını koda yaz.',
    ],
    questions: [
      '900 hPa için yüksekliği formülden hesapla; ölçülenle karşılaştır.',
      'Hava basıncı fırtınadan önce 10 hPa düşerse cihaz yüksekliğini kaç metre yanlış gösterir?',
      'İki sensör aynı iki tele bağlıyken Uno hangisiyle konuştuğunu nasıl belirler?',
      'Aynı hatta ikinci bir BMP280 takmak istersen ne yapmalısın?',
      'BH1750 ile LDR arasında iki fark söyle.',
    ],
    answers: [
      `h = 44330 × (1 − (900/1013,25)^0,1903) = ${n(yukseklik(900), 1)} m; ölçülen 988,6 m ile aynıdır.`,
      `1013,25 hPa yakınında 10 hPa ≈ ${n(yukseklik(1003.25), 0)} m eder: cihaz yerinden oynamadığı hâlde yaklaşık bu kadar yükselmiş görünür.`,
      'Her iletişim 7 bitlik adresle başlar; yalnız adresi eşleşen modül yanıt verir, öteki hattı dinler ama susar.',
      'Adres seçme ucunu (SDO) VCC’ye bağlayıp ikinciyi 0x77 yapmalısın; kodda iki ayrı nesne açılır.',
      'BH1750 sonucu doğrudan lüks olarak sayısal verir ve göz duyarlılığına yakındır; LDR yalnız direncini değiştirir, bölücü ve kalibrasyon ister ama çok daha ucuzdur.',
    ],
    extend: [
      'Aynı hatta I2C LCD ekle ve dört ölçümü sırayla ekranda göster.',
      'Son üç saatlik basınç farkını tutup “düşüyor / yükseliyor” yazan basit bir hava tahmini yap.',
      'Işık 50 lx’in altına inince D7’deki LED’i yak.',
    ],
  },

  'Gerçek zaman saati (DS3231)': {
    aim: 'Pilli DS3231 saat modülünden tarih, saat, gün ve sıcaklık okumak; yılbaşı geçişini izlemek ve Arduino’nun enerjisi kesilince saatin neden bozulmadığını görmek.',
    theory: [
      'Gerçek zaman saati (RTC) yalnız zamanı sayan küçük bir çiptir; arkasındaki CR2032 pil sayesinde Uno kapalıyken de çalışır.',
      'Zamanı 32 768 Hz’lik kuvars kristal verir: 32 768 = 2¹⁵ olduğundan sinyal 15 kez ikiye bölününce tam 1 Hz elde edilir.',
      'DS3231 kristalin sıcaklıkla kaymasını düzeltir; hatası ±2 ppm kadardır. ppm milyonda bir demektir.',
      'Modül I2C ile bağlanır (SDA A4, SCL A5, adres 0x68). rtc.now() yıl, ay, gün, saat, dakika ve saniyeyi tek seferde verir.',
      'dayOfTheWeek() 0 = Pazar … 6 = Cumartesi döndürür; koddaki gunler[] dizisi bu sırayla yazılmıştır.',
    ],
    procedure: [
      'Projeyi çalıştır; seri monitördeki tarih ve saati bilgisayarının saatiyle karşılaştır.',
      'Modülün VCC–GND gerilimini voltmetreyle ölç.',
      'DS3231’e tıkla, “Başlangıç saati” listesinden “Yılbaşından 10 s önce”yi seç ve simülasyonu sıfırla. Yılın değiştiği ana kadar geçen süreyi say.',
      '31 Aralık 2026 ile 1 Ocak 2027’nin gün adlarını yaz; takvimle denetle.',
      'Uno’nun USB kablosunu Özellikler’den çıkar, 5 saniye bekle, geri tak. Saat kaldığı yerden mi, doğru zamandan mı sürüyor?',
      '“Ortam sıcaklığı”nı 30,25 °C yap; yazdırılan değerin 0,25’lik adımlarla ilerlediğini dene.',
      'SDA kablosunu sil: programın verdiği iletiyi ve anlamsız tarihi gör; kabloyu geri bağla.',
    ],
    expected: [
      B,
      ['Yılbaşına kalan süre (ayar: 10 s önce)', s(10, 1), '10,0 s'],
      ['Satırlar arası süre', s(1), '1,00 s'],
      ['Okunan sıcaklık (ayar 24 °C)', '24,00 °C', '24,00 °C'],
      ['Modül beslemesi (VCC–GND)', V(5), '5,00 V'],
      ['1 Ocak 2027’nin günü', 'Cuma', 'Cuma'],
    ],
    errors: [
      'rtc.adjust(...) satırını açık bırakmak → kart her sıfırlandığında saat derleme anına geri döner → saati bir kez ayarla, satırı yeniden yoruma al ve kodu tekrar yükle.',
      'SDA/SCL ters → “RTC bulunamadi!” ve 165.165.2165 gibi anlamsız tarih → SDA A4’e, SCL A5’e.',
      'Modül pilsiz → enerji kesilince saat başlangıç tarihine döner → CR2032 tak.',
      'gunler[] dizisini Pazartesi ile başlatmak → gün adı hep bir gün kayar → dizinin ilk elemanı Pazar olmalı.',
    ],
    questions: [
      '±2 ppm’lik hata bir yılda en çok kaç saniye eder? ±50 ppm’lik sıradan bir kristalde kaç dakika eder?',
      'Saat kristali neden 32 768 Hz seçilir?',
      'Uno’nun millis() sayacı neden duvar saati yapmaya yetmez?',
      'Her gün 07:30’da sulama yapmak için koddaki koşulu nasıl yazarsın? Neyi unutmamalısın?',
    ],
    answers: [
      `Bir yıl ≈ 31,5 milyon saniye; ±2 ppm → ≈ ${n(31.536 * 2, 0)} s, yani bir dakika kadar. ±50 ppm → ${n((31.536 * 50) / 60, 0)} dakika.`,
      '2¹⁵ = 32 768 olduğu için 15 basamaklı ikili bir sayaç sinyali tam 1 saniyeye böler; ayrıca bu frekansta kristal çok az akım çeker.',
      'millis() enerji kesilince sıfırlanır, gerçek tarihi bilmez ve Uno’nun osilatörü günde birkaç saniye–dakika kayabilir.',
      'simdi.hour() == 7 && simdi.minute() == 30 koşulu bir dakika boyunca doğru kalır; “bugün çalıştı” diye bir bayrak tutmazsan sulama aynı dakikada defalarca başlar.',
    ],
    extend: [
      'I2C LCD ekle: üst satırda saat, alt satırda tarih ve gün görünsün.',
      'Belirli saatte buzzer çalan, butonla susturulan bir çalar saat yap.',
      'SD kart ekleyip her satıra gerçek tarih-saat damgası yazan bir kaydediciye dönüştür.',
    ],
  },

  '4 haneli sayaç (çoklama)': {
    aim: 'Dört haneli 7 segment göstergeyi yalnız 12 pinle çoklayarak sürmek; yenileme süresini ve segment akımını ölçmek, bekleme süresinin sayacın hızına etkisini bulmak.',
    theory: [
      'Dört hane ayrı ayrı bağlansaydı 32 segment için 32 pin gerekirdi. Çoklamada (multiplex) segment uçları ortaktır: 8 segment + 4 hane seçme = 12 pin.',
      'Haneler ortak katotludur: bir hane, D pini LOW olunca yanabilir. Program haneleri sırayla 4 ms yakıp söndürür; bir tur 4 × 4 ms = 16 ms sürer.',
      'Göz saniyede yaklaşık 50’den sık yenilenen görüntüyü sürekli sanır (göz kalıcılığı). Burada yenileme 1/16 ms ≈ 62 Hz’tir.',
      'Her hane zamanın dörtte birinde yanar; segment parlaklığı sürekli yanmaya göre yaklaşık dörtte bire iner.',
      'Yanık hanedeki tüm segmentlerin akımı tek D pinine akar. k segment için I = (5 − 1,9) / (1000 + 25 + k·25): “0” rakamında k = 6’dır. Pin sınırı (sürekli 20 mA) yüzünden dirençler 1 kΩ seçilmiştir.',
    ],
    design: [
      D,
      ['Segment direnci', '1 kΩ', '8 segment × ≈ 2,7 mA ≈ 22 mA: hane pini en kötü durumda bile 40 mA sınırının altında'],
      ['Hane süresi', '4 ms', 'Dört hane 16 ms: titremesiz ≈ 62 Hz'],
      ['Doluluk', '%25', 'Bir hane dört turun birinde yanar'],
    ],
    procedure: [
      'Projeyi çalıştır; sayacın arttığını ve rakamların titremediğini gör.',
      'Mantık analizörü ekle: D0–D3 uçlarını Uno’nun 10, 11, 12 ve 13 pinlerine, GND’yi GND’ye bağla. “Zaman / bölme”yi 5 ms yap; aynı anda yalnız bir hattın LOW olduğunu gör.',
      'Bir hanenin iki LOW anı arasındaki süreyi ölç, yenileme frekansını hesapla.',
      'Simülasyonu sıfırla; ekranda 0000 varken R1’e (a segmenti) tıklayıp akımını oku.',
      'Simülasyonu yeniden sıfırla, 10 saniye sonra ekrandaki sayıyı yaz. Kod 100 ms’de bir artıracağını söylüyor: 100 olması gerekmez miydi?',
      'Kodda delay(4) yerine delay(2) yaz ve aynı ölçümü yinele; sayı 100’e yaklaştı mı?',
      'delay(40) dene: haneler tek tek yanıp söner görünür. Bu deneyden göz kalıcılığının sınırını tahmin et, sonra 4’e dön.',
    ],
    expected: [
      B,
      ['Bir hanenin yenilenme periyodu', ms(0.016, 1), '16,4 ms'],
      ['Tek segment akımı (“0” rakamı, hane yanıkken)', mA(SEG, 2), '2,73 mA'],
      ['Başladıktan 10 s sonra ekrandaki sayı', String(Math.floor(10 / 0.112)), '88'],
      ['delay(40) ile görüntü', 'haneler tek tek görünür', 'haneler tek tek görünür'],
    ],
    errors: [
      'D1–D4 sırası karışmış → sayı “4321” gibi ters okunur → DIG[] dizisini ya da kabloları D1→10 … D4→13 sırasına getir.',
      'Söndürme satırı (digitalWrite(DIG[d], HIGH)) silinmiş → haneler üst üste biner, hepsi 8 gibi görünür → bir sonraki haneye geçmeden öncekini kapat.',
      'Segment direnci yerine her D pinine tek direnç → “1” parlak, “8” sönük görünür → direnci segment başına koy.',
      'loop() içine uzun delay() eklemek → ekran o süre boyunca tek hanede donar → ek işleri millis() ile yap.',
    ],
    questions: [
      '10 saniyede sayaç neden 100’e değil 88–89’a ulaşıyor?',
      'Altı haneli bir göstergede hane başına 4 ms ile yenileme frekansı kaç Hz olur? Titrer mi?',
      '“8.” gösterilirken hane pininden geçen toplam akımı hesapla ve pin sınırıyla karşılaştır.',
      'Segment direncini 220 Ω yapmak neden tehlikelidir? Parlaklığı artırmanın güvenli yolu nedir?',
    ],
    answers: [
      'Süre denetimi her 16 ms’lik turun başında yapılır; 100 ms dolduğunda ancak 7. turda (112 ms) fark edilir. 10 s / 0,112 s ≈ 89.',
      `Tur 6 × 4 = 24 ms → ${n(1000 / 24, 0)} Hz. Hassas gözler titremeyi fark eder; hane süresini 2 ms’ye indirmek gerekir.`,
      `k = 8: I = 3,1/(1025 + 200) = ${n((3.1 / 1225) * 1e3, 2)} mA, toplam 8 × ${n((3.1 / 1225) * 1e3, 2)} ≈ ${n((8 * 3.1 / 1225) * 1e3, 0)} mA; sürekli önerilen 20 mA’in sınırında, mutlak 40 mA’in altındadır.`,
      `220 Ω ile hane pinine 8 × ${n((3.1 / (245 + 200)) * 1e3, 1)} ≈ ${n((8 * 3.1 / 445) * 1e3, 0)} mA akar ve pin bozulur. Her D ucuna NPN transistör (ör. BC547) koyup akımı ona taşıtmak güvenlidir.`,
    ],
    extend: [
      'A0’a potansiyometre bağlayıp değerini (0–1023) göstergede yazdır.',
      'İki buton ekle: biri sayacı durdursun, öbürü sıfırlasın.',
      'DS3231’den saat ve dakikayı oku, ortadaki noktayı saniyede bir yakıp söndür.',
    ],
  },

  // ---------------------------------------------------------------- Telefon sensörleri
  'Alkışla LED (mikrofon)': {
    aim: 'KY-038 ses sensörünün sayısal çıkışını okuyup her alkışta LED’i yakıp söndürmek; sesin eşiğini desibel cinsinden bulmak ve bir alkışın neden birden çok sayılabildiğini görmek.',
    theory: [
      'Sensördeki mikrofon sesi küçük bir gerilime çevirir. Modülün iki çıkışı vardır: AO sesin şiddetiyle yükselen gerilimi, DO ise “eşiği aştı mı?” sorusunun yanıtını (HIGH/LOW) verir.',
      'Desibel (dB) ses şiddetinin ölçüsüdür: sessiz oda ≈ 30 dB, konuşma ≈ 60 dB, yakından alkış ≈ 90–100 dB.',
      'Eşik modül üstündeki küçük trimpotla (vidalı ayar direnci) seçilir. Uygulamada %50 ayarı 30–110 dB aralığının ortası, yani 70 dB’dir.',
      'Bir alkış tek darbe değil, yüzlerce salınımdır. Kod bir değişimden sonra 400 ms boyunca yeni sesi yok sayar; buna ölü süre denir.',
      'acik = !acik satırı durumu tersine çevirir: yanıksa söner, sönükse yanar.',
    ],
    procedure: [
      'Projeyi çalıştır. Voltmetreyi sensörün AO ucu ile GND arasına bağla; 45 dB’de okunan gerilimi yaz.',
      'Ses sensörüne tıkla, “Ses şiddeti”ni 60 dB’den başlayıp birer birer artır. LED’in ilk değiştiği değeri kaydet.',
      'LED yanıkken LED1’e tıkla, akımını oku ve R1’e göre hesapla.',
      'Sesi eşiğin üstünde bırak (ör. 90 dB) ve seri monitörü izle: “Isik acik / Isik kapali” satırları neden art arda geliyor? İki satır arasındaki süreyi tahmin et.',
      'Sesi 45 dB’ye indir. Eşiği %20 yap: ses düşük olduğu hâlde LED değişti mi?',
      'Eşiği %80’e al ve LED’i değiştirmek için kaç dB gerektiğini bul.',
      'Telefonda çalışıyorsan sensörü seçip “Telefonun sensörünü kullan: mikrofon” ile gerçek alkışla dene.',
    ],
    expected: [
      B,
      ['AO gerilimi (45 dB)', V(5 * (0.5 + (0.45 * 15) / 80)), '2,92 V'],
      ['LED’i değiştiren en düşük ses (eşik %50)', `${30 + 0.5 * 80 + 1} dB`, '71 dB'],
      ['LED akımı', mA(pinLed('sari')), '12,1 mA'],
      ['Ses kesilmezse LED’in değişme aralığı', s(0.4), '0,40 s'],
    ],
    errors: [
      'DO yerine AO’yu D2’ye bağlamak → LED sessizlikte de değişir ya da hiç değişmez → AO analog çıkıştır; sayısal pine DO’yu bağla.',
      'Eşik çok düşük ayarlanmış → ortam gürültüsünde LED sürekli yanıp söner → trimpotu sessizlikte DO tam LOW olana kadar yükselt.',
      'millis() - son > 400 koşulu silinmiş → tek alkışta LED defalarca değişir, sonuç rastgele olur → ölü süreyi geri koy.',
      'Eşik %100’e yakın → en gür alkışta bile tepki yok → eşiği alkış düzeyinin altına indir.',
    ],
    questions: [
      '%80 eşik kaç dB’ye karşılık gelir?',
      'Ölü süreyi 400 ms yerine 50 ms yaparsan ne olur? 2000 ms yaparsan ne olur?',
      '“Yalnız iki alkışta yak” davranışı için kodda neyi saymalısın?',
      'Bu devrede AO çıkışını kullanmanın DO’ya göre üstünlüğü ne olurdu?',
    ],
    answers: [
      `Uygulamadaki ölçekte 30 + 0,80 × 80 = ${n(30 + 0.8 * 80, 0)} dB; LED bunun üstündeki ilk değerde değişir.`,
      '50 ms’de aynı alkışın yankısı ikinci alkış sayılır, LED yanıp hemen söner. 2000 ms’de art arda alkışların ikincisi kaçar.',
      'İlk alkıştan sonra kısa bir pencere (ör. 150–600 ms) içinde ikinci bir DO = HIGH gelip gelmediğini; gelirse durumu değiştirmelisin.',
      'AO sesin ne kadar yüksek olduğunu verir; eşiği trimpot yerine kodda değiştirebilir, örneğin sese göre parlaklık ayarlayabilirsin.',
    ],
    extend: [
      'İki alkışla açılan, üç alkışla kapanan bir sürüm yaz.',
      'LED yerine röle modülü bağlayıp 12 V’luk lambayı alkışla aç-kapat.',
      'AO’yu A0’a bağla ve sesin şiddetini LED’in parlaklığına (analogWrite, D9) çevir.',
    ],
  },

  'Eğimle servo (telefonu yatır)': {
    aim: 'MPU6050 ivme ve dönme sensöründen okunan eğim açısını servo motorun açısına çevirmek; dönüşüm bağıntısını doğrulamak ve servonun dururken ve dönerken çektiği akımı karşılaştırmak.',
    theory: [
      'MPU6050 üç eksenli bir ivmeölçer ve üç eksenli bir jiroskop (dönme hızı ölçer) içerir. Dururken ivmeölçer yerçekiminin yönünü görür, eğim açısı buradan bulunur.',
      'Servo, istenen açıya gidip orada duran motordur. Açıyı 20 ms’de bir gelen darbenin süresi belirler: 1 ms ≈ 0°, 1,5 ms = 90°, 2 ms ≈ 180°.',
      'Kod −60°…+60° eğimi 0°…180° servo açısına eşler: servo = (eğim + 60) × 180 / 120. Bir derecelik eğim 1,5°’lik dönüş demektir.',
      'constrain() sonucu 0–180 arasında tutar; ±60°’den fazla yatırınca servo uçta bekler.',
      'Servo dururken birkaç mA, dönerken yüzlerce mA çeker; büyük servolar Uno’nun 5 V pininden değil ayrı kaynaktan beslenir.',
    ],
    procedure: [
      'Projeyi çalıştır; seri monitörde eğim 0° iken servonun 90°’de olduğunu gör.',
      'MPU6050’ye tıkla ve “X eğimi”ni 30° yap. Servonun açısını yaz, bağıntıyla hesapla.',
      'Uno’nun 9 numaralı pini ile GND arasına osiloskop bağla: 20 ms’de bir gelen darbeyi gör, 90° ve 180°’deki darbe sürelerini karşılaştır.',
      'Aynı uçlara voltmetre bağla; 90°’deki ortalama gerilimi oku ve doluluk oranından hesapla.',
      'Servo dururken ve “X eğimi”ni −60°’den +60°’ye çektiğin anda servonun akımını oku.',
      'Eğimi 80° yap: servo neden 180°’de kalıyor? Sonra kodda −60, 60 değerlerini −30, 30 yapıp hassasiyetin nasıl değiştiğini gör.',
      'Telefonda “Telefonun sensörünü kullan: eğim” ile servoyu telefonunu yatırarak döndür.',
    ],
    expected: [
      B,
      ['Servo açısı (eğim 0°)', `${map(0, -60, 60, 0, 180)}°`, '90°'],
      ['Servo açısı (eğim 30°)', `${map(30, -60, 60, 0, 180)}°`, '135°'],
      ['Sinyal pininin ortalama gerilimi (90°)', V((5 * 1.5) / 20, 3), '0,375 V'],
      ['Servo akımı (dururken)', mA(0.008, 0), '8 mA'],
      ['Servo akımı (dönerken)', mA(0.16, 0), '160 mA'],
    ],
    errors: [
      'Servonun sinyal ucu PWM olmayan bir pine bağlı ve koddaki numara farklı → servo hiç kıpırdamaz → sinyali koddaki attach(9) pinine tak.',
      'SDA kablosu kopuk → eğim hep 0,00, servo 90°’de çakılı kalır → SDA’yı A4’e, SCL’yi A5’e bağla.',
      'mpu.update() satırı silinmiş → açı değişmez → her döngüde ölçümü yenile.',
      'Büyük servo Uno’nun 5 V’undan besleniyor → dönerken kart sıfırlanır → ayrı 5–6 V kaynak kullan, GND’leri birleştir.',
    ],
    questions: [
      'Eğim −20° iken servo kaç dereceye gider?',
      'Darbe süresi 1,25 ms olsaydı servo yaklaşık hangi açıda dururdu?',
      'delay(50) saniyede en çok kaç kez güncelleme demektir? Servo titriyorsa ne denersin?',
      'Yalnız ivmeölçerle bulunan eğim, telefonu hızla sallarken neden yanlış çıkar?',
    ],
    answers: [
      `(−20 + 60) × 180/120 = ${map(-20, -60, 60, 0, 180)}°.`,
      '1–2 ms aralığı 0–180° ise 1,25 ms dörtte bir yoldur: yaklaşık 45°.',
      '1000/50 = 20 kez. Titreme için son birkaç açının ortalaması alınır ya da 2°’den küçük değişimler yok sayılır.',
      'İvmeölçer yerçekimi ile hareketin ivmesini ayıramaz. Jiroskop hızlı değişimi, ivmeölçer uzun süreli doğruyu verir; ikisi birleştirilir (tamamlayıcı süzgeç).',
    ],
    extend: [
      'İkinci bir servo ekle ve onu “Y eğimi” ile sür: iki eksenli kamera başlığı.',
      'Eğim 45°’yi geçince buzzer çalan bir “devrilme uyarısı” ekle.',
      'Bağıntıyı ters çevir (eğim artınca açı azalsın) ve servoyu tepsiyi yatay tutan dengeleyiciye dönüştür.',
    ],
  },

  'Dijital pusula': {
    aim: 'QMC5883L manyetometreyle dünyanın manyetik alanının yönünü ölçmek, açıyı sekiz yön adına çevirip I2C LCD’de göstermek ve yönlerin sınır açılarını bulmak.',
    theory: [
      'Manyetometre dünyanın manyetik alanını üç eksende ölçer; X ve Y bileşenlerinin oranından yön açısı (azimut) bulunur: 0° kuzey, 90° doğu, 180° güney, 270° batı.',
      'Tam tur 360° sekiz yöne bölünürse her yön 45°’lik bir dilimdir. Kuzey dilimi 0°’nin iki yanına yayıldığı için kod önce 22 ekler: y = ((a + 22) mod 360) / 45.',
      'Tam sayı bölmesi kesri atar; 8 sonuç 0–7 arasında bir dizi numarasıdır ve yonler[] dizisinden ad seçer.',
      'LCD ile sensör aynı I2C hattını paylaşır: LCD’nin adresi 0x27, QMC5883L’ninki 0x0D’dir.',
      'Yakındaki mıknatıs, hoparlör, motor ve demir parçalar okumayı saptırır; gerçek pusulada kalibrasyon gerekir.',
    ],
    procedure: [
      'Projeyi çalıştır; LCD’nin üst satırındaki açıyı ve alt satırdaki yön adını yaz.',
      'Sensöre tıkla ve “Yön (kuzeyden)” değerini 0°, 90°, 180° ve 270° yap; dört ana yönün adını denetle.',
      'Değeri 15°’den başlayıp birer derece artır; “K” yazısının “KD”ye döndüğü açıyı bul. Aynısını KD → D için yap.',
      '337° ve 338°’yi dene: kuzey dilimi hangi açıda yeniden başlıyor?',
      'LCD’nin beslemesine seri ampermetre bağlayıp arka ışık açıkken çektiği akımı ölç.',
      'Kodda (a + 22) yerine yalnız a yaz; kuzeye bakarken 350°’de hangi yönün göründüğünü ve bunun neden yanlış olduğunu açıkla, sonra geri al.',
    ],
    expected: [
      B,
      ['LCD’deki açı (yön 30°)', '30°', '30°'],
      ['“K” yazısının “KD”ye döndüğü açı', `${Math.ceil(360 / 16)}°`, '23°'],
      ['LCD’nin çektiği akım (arka ışık açık)', mA(0.025, 0), '25 mA'],
      ['Yön 338° iken alt satır', 'K', 'K'],
    ],
    errors: [
      'LCD adresi 0x3F olan modül, kodda 0x27 → arka ışık yanar, yazı çıkmaz → koddaki adresi modülünkine eşitle.',
      'yonler[] dizisinin sırası karışık → doğuya bakarken “GD” yazar → diziyi saat yönünde K, KD, D, GD, G, GB, B, KB diye diz.',
      'Eski yazı silinmeden yenisi basılmış → “KD”den “K”ye geçince “KD” kalır → kod gibi arkasına boşluk yazdır.',
      'Sensörü motorun ya da hoparlörün dibine koymak → gerçek devrede yön sürekli kayar → en az 10–20 cm uzaklaştır ve kalibre et.',
    ],
    questions: [
      'a = 100° için y kaç çıkar, LCD’de ne yazar?',
      'Kodda neden 22,5 yerine 22 eklenmiş; bu, sınırı nasıl kaydırır?',
      '16 yönlü bir pusula için formül nasıl değişir?',
      'Manyetik kuzey ile coğrafi kuzey neden aynı değildir?',
    ],
    answers: [
      `((100 + 22) mod 360)/45 = ${n(122 / 45, 2)} → kesir atılır, y = 2; yonler[2] = “D” (doğu).`,
      'a tam sayıdır ve 22 eklemek tam sayı işlemidir. Dilim 22,5° yerine 23°’de değişir; yarım derecelik sapma önemsizdir.',
      'Dilim 360/16 = 22,5° olur: y = ((a × 10 + 112) mod 3600) / 225 ve 16 elemanlı bir ad dizisi gerekir.',
      'Dünyanın manyetik kutbu coğrafi kutupla çakışmaz ve yavaşça yer değiştirir. Aradaki açıya sapma (deklinasyon) denir; Türkiye’de yaklaşık 5–6° doğudur ve ölçüme eklenir.',
    ],
    extend: [
      'Hedef açı gir: hedefin sağında mı solunda mı kaldığını iki LED ile göster.',
      'Pusulayı servoya bağla; servo kolu hep kuzeyi göstersin.',
      'Seri monitöre açıyı yazdırıp son on okumanın ortalamasıyla dalgalanmayı azalt.',
    ],
  },

  'GPS konum': {
    aim: 'NEO-6M GPS alıcısından enlem, boylam, hız ve uydu sayısını okumak; hazır konum bilgisinin nasıl geldiğini ve uydu bağlantısı yokken ne olduğunu incelemek.',
    theory: [
      'GPS alıcısı en az dört uydunun saat işaretini alır; sinyallerin geliş süresinden uydulara uzaklığını, oradan kendi konumunu hesaplar.',
      'Alıcı sonucu her saniye NMEA denen düz metin satırlarıyla seri hattan yollar (9600 baud, yani saniyede 9600 bit). TinyGPSPlus kitaplığı bu satırlardan sayıları ayıklar.',
      'Uno’nun tek donanım seri portu bilgisayar bağlantısında kullanıldığından GPS, SoftwareSerial ile D4 (alış) ve D3 (veriş) pinlerine bağlanır. TX–RX çapraz bağlanır.',
      'Enlemde 1° ≈ 111,2 km’dir; altıncı ondalık basamak yaklaşık 11 cm eder. Sıradan GPS’in hatası ise birkaç metredir.',
      'location.isValid() uydulara kilitlenilip kilitlenilmediğini söyler; kapalı mekânda geçerli konum gelmez.',
    ],
    procedure: [
      'Projeyi çalıştır, seri monitörde “Uydu araniyor...” satırından sonra gelen konumu yaz.',
      'GPS modülüne tıkla; Özellikler’deki enlem ve boylamla seri monitördekileri karşılaştır.',
      '“Hız” değerini 60 km/sa yap ve yazdırılan hızı oku.',
      'Modülün VCC’sine seri ampermetre bağlayıp akımını ölç. Bu akımla 2000 mAh’lik bir pil ne kadar dayanır?',
      'Özellikler’den uydu bağlantısını kes: seri monitöre ne yazılıyor? Yeniden bağla.',
      'GPS’in TX kablosunu sil. Program neden hiçbir satır yazmıyor, hata iletisi neden yok?',
      'Enlemi 0,0010° artır; gerçekte kaç metre kuzeye gittiğini hesapla.',
    ],
    expected: [
      B,
      ['Enlem', '39,9208°', '39,9208°'],
      ['Uydu sayısı', '8', '8'],
      ['Hız (ayar 60 km/sa)', '60,0 km/sa', '60,0 km/sa'],
      ['GPS modülünün akımı', mA(0.045, 0), '45 mA'],
      ['Uydu bağlantısı kesikken satır', '“Konum yok (uydu bekleniyor)”', '“Konum yok (uydu bekleniyor)”'],
    ],
    errors: [
      'TX–TX, RX–RX bağlanmış → seri monitörde yalnız “Uydu araniyor...” kalır → GPS TX’i D4’e, RX’i D3’e bağla.',
      'gpsSeri.begin() hızı 115200 yapılmış → anlamsız karakter gelir, encode() hiç doğru dönmez → 9600 kullan.',
      'while döngüsünün içine uzun delay() koymak → SoftwareSerial arabelleği taşar, satırlar bozulur → okuma döngüsünde bekleme yapma.',
      'Kapalı odada denemek → gerçek modül dakikalarca “Konum yok” der → anteni gökyüzünü gören bir yere koy, ilk kilitlenmeyi bekle.',
    ],
    questions: [
      'Konum için neden en az dört uydu gerekir, üç yetmez mi?',
      '39,9208° enleminde boylamdaki 0,0010° kaç metre eder?',
      'Seri portu olan Uno’da neden ayrıca SoftwareSerial kullanıldı?',
      'GPS modülü 45 mA çekerken 2000 mAh’lik bir pil bu modülü kaç saat besler?',
    ],
    answers: [
      'Üç uydu üç boyutlu konumu verir; ama alıcının saati uydularınki kadar kesin olmadığından saat hatası dördüncü bilinmeyendir ve dördüncü uyduyla çözülür.',
      `Boylam daireleri kutba doğru daralır: 0,0010 × 111 195 × cos(39,92°) ≈ ${n(0.001 * 111195 * Math.cos((39.9208 * Math.PI) / 180), 0)} m.`,
      'D0–D1 donanım seri portu USB üzerinden seri monitörle paylaşılır; GPS de oraya bağlansa hem yükleme hem yazdırma bozulurdu.',
      `2000/45 ≈ ${n(2000 / 45, 0)} saat; Uno’nun kendi akımı eklenince gerçekte çok daha kısa olur.`,
    ],
    extend: [
      'I2C LCD ekleyip hızı büyük, uydu sayısını küçük gösteren bir kilometre saati yap.',
      'SD kart modülü ekle ve her saniye konumu CSV’ye yazan bir yol kaydedici kur.',
      'Hız 50 km/sa’yı geçince buzzer çalan bir hız uyarısı ekle.',
    ],
  },

  'Sallayınca alarm': {
    aim: 'SW-420 titreşim sensörüyle sarsıntıyı algılayıp buzzer ve LED’le uyarmak, sarsıntıları saymak; ses ve ışık sürelerini koddan öngörüp ölçmek.',
    theory: [
      'SW-420’nin içinde sarsılınca temas edip ayrılan küçük bir yay vardır. Modül bunu temiz bir sayısal işarete çevirir: durgunken DO = LOW, sarsıntıda DO = HIGH.',
      'tone(8, 2500, 300) D8’de 2500 Hz’lik kare dalgayı 300 ms çalar ve programı bekletmez; delay(400) ise 400 ms bekletir.',
      'Bu yüzden bir sarsıntıda LED 400 ms yanar, ses 300 ms sürer; ses LED’den önce susar.',
      'Sarsıntı sürerse döngü başa dönüp yeniden sayar: saniyede en çok 1/0,4 = 2,5 sayım yapılır.',
      'LED akımı R1 ile sınırlanır: (5 V − 1,9 V) / (220 Ω + 25 Ω).',
    ],
    procedure: [
      'Projeyi çalıştır. Sensör dururken D2’nin gerilimini voltmetreyle ölç, seri monitörün boş olduğunu gör.',
      'Titreşim sensörüne tıkla, “Salla” düğmesine basıp hemen “Sallamayı bırak”a bas. “Sarsinti! #1” satırını gör.',
      'Yeniden sallarken LED’in akımını ve buzzer’ın frekansını Canlı Ölçümler’den oku.',
      'Osiloskobun bir kanalını D13’e, ötekini D8’e bağla; tek sarsıntıda LED’in ve sesin sürelerini ölç.',
      'Sallamayı 2 saniye açık bırak: sayaç kaç arttı? 2 / 0,4 hesabıyla karşılaştır.',
      'delay(400) yerine delay(100) yaz: ses süresi ve sayma hızı nasıl değişiyor?',
      'Telefonda “Telefonun sensörünü kullan: sallama” ile telefonunu sallayarak dene.',
    ],
    expected: [
      B,
      ['LED akımı (alarmda)', mA(pinLed('kirmizi')), '12,7 mA'],
      ['Buzzer’ın frekansı', '2500 Hz', '2500 Hz'],
      ['LED’in bir sarsıntıda yanık kalma süresi', ms(0.4), '400 ms'],
      ['Sesin süresi', ms(0.3), '300 ms'],
    ],
    errors: [
      'DO yerine VCC’yi D2’ye bağlamak → alarm hiç susmaz → D2’ye sensörün DO ucunu bağla.',
      'Buzzer’ın + ucu GND’de → ses yok ama LED çalışır → + ucunu D8’e, − ucunu GND’ye al.',
      'Sensörün trimpotu çok duyarlı → masaya dokununca bile alarm → gerçek modülde trimpotu çevirip eşiği yükselt.',
      'Kısa sarsıntının kaçması: program delay(400) içindeyken gelen sarsıntı sayılmaz → kesme (attachInterrupt) ya da millis() kullan.',
    ],
    questions: [
      'Sensör 10 saniye boyunca sallanırsa sayaç yaklaşık kaç olur?',
      'Sesin LED’den kısa sürmesini sağlayan iki sayı kodda hangileridir?',
      'Alarm bir kez çalınca 30 saniye sussun istenirse ne eklenmelidir?',
      'Neden titreşimi saymak için attachInterrupt() düşünülür, ama LED’i yakmak için gerekmez?',
    ],
    answers: [
      '10 s / 0,4 s = 25 sarsıntı.',
      'tone() komutundaki 300 (ses süresi, ms) ve delay() içindeki 400 (LED süresi, ms).',
      'Son alarm anını saklayan bir değişken ve “millis() − son > 30000” koşulu; koşul sağlanmadan yeni alarm başlatılmaz.',
      'Sarsıntı birkaç milisaniye sürebilir ve o anda program bekliyor olabilir; kesme anında yakalar. LED’i yakmak ise birkaç ms gecikse de fark edilmez.',
    ],
    extend: [
      'Sayaç 5’e ulaşınca farklı bir melodi çalan “deprem” kipi ekle.',
      'Sayacı LCD’de göster ve bir butonla sıfırla.',
      'SW-420 yerine MPU6050 kullanıp sarsıntının şiddetini de yazdır.',
    ],
  },

  // ---------------------------------------------------------------- Mini projeler
  'Üç bölgeli park sensörü': {
    aim: 'HC-SR04 ile engele uzaklığı ölçüp uzak, yaklaşan ve dur bölgelerinde farklı sesli uyarı veren bir park sensörü kurmak; bölge sınırlarını ölçerek koddaki koşullarla karşılaştırmak.',
    theory: [
      'HC-SR04 insanın duyamadığı 40 kHz’lik ses gönderir ve yankıyı bekler. ECHO pini, sesin gidip gelmesi kadar süre HIGH kalır.',
      'Ses havada yaklaşık 343 m/s hızla gider: 1 cm uzaklık için gidiş-dönüş 2 cm / 0,0343 cm/µs ≈ 58 µs. Kod süreyi bu yüzden 58’e böler.',
      'Üç bölge if – else if – else ile sınanır: 20 cm’nin altı DUR, 60 cm’nin altı YAVAS, gerisi OK. İlk doğru koşul kazanır, öbürlerine bakılmaz.',
      'DUR bölgesinde tone(8, 2000) kesintisizdir; YAVAS bölgesinde her ölçümde 60 ms’lik kısa bip çalınır, geri kalan sürede sessizlik olur.',
      'LED yalnız akım anottan katoda geçerken yanar: anot D13 tarafında (R1 üzerinden), katot GND’de olmalıdır.',
    ],
    procedure: [
      'Projeyi çalıştır; engel 60 cm’deyken seri monitördeki mesafeyi ve durumu yaz.',
      'HC-SR04’e tıkla, “Engel mesafesi”ni birer cm azalt. “YAVAS” ve “DUR” satırlarının ilk çıktığı mesafeleri kaydet.',
      'Engel 40 cm’deyken bipleri dinle, 10 cm’de sesin kesintisiz olduğunu ve frekansını Canlı Ölçümler’den gör.',
      'Engel 10 cm’deyken yanan LED’in akımını oku; pin ve LED gerilimini de katarak R1’e göre hesapla.',
      'LED’in iki ucunu yer değiştir: D13’te 5 V varken LED neden yanmıyor, LED’in uçlarında kaç volt var? Sonra düzelt.',
      'Osiloskobu ECHO (D10) ile GND arasına bağla; 60 cm ve 20 cm için darbe sürelerini ölç, 58’e böl.',
      'cm < 20 ile cm < 60 koşullarının yerini değiştirip DUR bölgesinin neden kaybolduğunu gör, sonra geri al.',
    ],
    expected: [
      B,
      ['Seri monitörde mesafe (engel 60 cm)', '60', '60'],
      ['YAVAS bölgesinin başladığı mesafe', '0,59 m', '0,59 m'],
      ['DUR bölgesinin başladığı mesafe', '0,19 m', '0,19 m'],
      ['Buzzer frekansı (10 cm)', '2000 Hz', '2000 Hz'],
      ['LED akımı (10 cm)', mA(pinLed('kirmizi')), '12,7 mA'],
    ],
    errors: [
      'LED’in ters takılması → D13 5 V olduğu hâlde LED yanmaz, akım 0 → anodu (uzun bacak) direnç tarafına, katodu GND’ye çevir.',
      'TRIG ile ECHO’nun yer değiştirmesi → mesafe hep 0, sürekli DUR sesi → TRIG’i D9’a, ECHO’yu D10’a bağla.',
      'Önce cm < 60’ı sınamak → 10 cm’de bile YAVAS yazar → küçük sınırı önce yaz.',
      'Yankı gelmeyince mesafe 0 okunur ve DUR alarmı çalar → 0 değerini “ölçüm yok” sayan bir koşul ekle.',
    ],
    questions: [
      '60 cm’deki engel için ECHO darbesi kaç ms sürer?',
      'Engel tam 60 cm’deyken neden OK yazar?',
      'Hava 0 °C iken ses 331 m/s hızla gider. 58’e bölen kod 100 cm’lik gerçek mesafeyi kaç cm gösterir?',
      'Yankının gelmesi için 4 m’de ne kadar beklenir ve bu, ölçüm hızını nasıl sınırlar?',
    ],
    answers: [
      `60 × 58 µs = ${n((60 * 58) / 1000, 2)} ms.`,
      'Koşul cm < 60’tır; 60, 60’tan küçük olmadığı için else dalına düşülür. Sınırın dahil olması istenirse <= 60 yazılır.',
      `Süre 200 cm / 0,0331 cm/µs = ${n(200 / 0.0331, 0)} µs; 58’e bölünce ${n(200 / 0.0331 / 58, 0)} cm: yaklaşık %4 uzak gösterir.`,
      'Gidiş-dönüş 8 m / 343 m/s ≈ 23 ms; yankı bitmeden yeni ölçüm yapılırsa karışır. Saniyede en çok ≈ 40 ölçüm yapılabilir, kod zaten 150 ms bekler.',
    ],
    extend: [
      'Mesafe azaldıkça bip aralığını kısaltan (delay’i mesafeyle orantılı) gerçek araç sensörü davranışı yaz.',
      'Yeşil, sarı ve kırmızı üç LED ile bölgeleri ışıkla göster.',
      'LCD ekle: mesafeyi ve 16 karakterlik bir çubuk grafiği göster.',
    ],
  },

  'Akıllı ev ışığı (PIR + LDR + röle)': {
    aim: 'Yalnız ortam karanlıkken ve hareket varken 12 V’luk lambayı röleyle yakan bir devre kurmak; ışık eşiğini lüks cinsinden bulmak ve hareket bitince sönme süresini ölçmek.',
    theory: [
      'PIR sensörü sıcak cisimlerin (insan, kedi) yaydığı kızılötesi ışınımdaki değişimi algılar; hareket görünce OUT ucunu tutma süresi kadar HIGH yapar.',
      'LDR ışık arttıkça direnci düşen dirençtir. Burada LDR 5 V’a, 10 kΩ’luk R1 GND’ye bağlıdır: V_A0 = 5 V × 10 kΩ / (10 kΩ + R_LDR). Işık artınca A0 yükselir.',
      'Koşul “isik < 500 VE hareket” biçimindedir: iki koşuldan biri eksikse lamba yanmaz.',
      'Röle modülü aktif LOW’dur: D7 LOW olunca kontak kapanır. setup() bu yüzden önce D7’yi HIGH yapar.',
      'Lamba 12 V / 30 Ω devresidir; akım ve güç Uno’dan değil ayrı 12 V kaynaktan gelir.',
    ],
    procedure: [
      'Projeyi çalıştır; ortam ışığı 300 lx iken seri monitördeki Isik değerini yaz.',
      'PIR’a tıkla ve “Hareket oluştur”a bas. Gündüz ışığında lamba yanıyor mu? Nedenini yaz.',
      'Hareketi durdur, LDR’nin “Ortam ışığı”nı 0 yap ve yeniden hareket oluştur; röle sesini ve lambayı izle.',
      'Lambaya tıklayıp akımını ve gücünü oku.',
      'Hareketi durdurduğun andan lamba sönene kadar geçen süreyi ölç; PIR’ın “Tutma süresi” ayarıyla karşılaştır, sonra ayarı 5 s yapıp yinele.',
      'Hareket açıkken ışığı 0’dan 10’ar lüks artır; lambanın artık yanmadığı ilk değeri bul ve Isik değerini oku.',
      'Kodda && yerine || yaz: lamba hangi durumlarda yanıyor? Sonra geri al.',
    ],
    expected: [
      B,
      ['Seri monitörde Isik (300 lx)', String(adc((5 * 10000) / (10000 + ldr(300)))), '960'],
      ['Seri monitörde Isik (10 lx)', String(adc((5 * 10000) / (10000 + ldr(10)))), '511'],
      ['Lamba akımı (0 lx, hareket var)', A(12 / 30), '0,399 A'],
      ['Lambanın gücü', W(144 / 30), '4,78 W'],
      ['Hareket bitince sönme süresi', s(2), '2,00 s'],
    ],
    errors: [
      'LDR ile R1’in yeri değişmiş → gündüz yanar, gece sönük kalır → LDR’yi 5 V tarafına al ya da koşulu > yap.',
      'Rölenin COM–NC uçları kullanılmış → lamba hep yanık, hareket olunca söner → lambayı NO ucuna bağla.',
      'Lambanın ışığı LDR’ye düşüyor → lamba yanar, LDR aydınlık görür, söner; sürekli çakar → LDR’yi lambadan uzağa koy ya da lamba yanarken ışığı ölçme.',
      'PIR’ın 5 V’u bağlanmamış → Hareket hep 0 → VCC, GND ve OUT’u denetle; gerçek PIR açıldıktan sonra yaklaşık bir dakika kendini ayarlar.',
    ],
    questions: [
      '500’lük eşik yaklaşık kaç lükse karşılık gelir?',
      'VE yerine VEYA kullanılsaydı bir gün boyunca lambanın davranışı ne olurdu?',
      'Sıcaklığı odayla aynı olan bir oyuncağın hareketi PIR’ı neden tetiklemez?',
      'Lambayı 30 saniye açık tutmak için PIR ayarı dışında kodda ne yapılabilir?',
      'Bu lamba günde 2 saat yanarsa bir ayda (30 gün) kaç Wh harcar?',
    ],
    answers: [
      `V = 500/1023 × 5 = 2,44 V → R_LDR = 10 kΩ × (5 − 2,44)/2,44 ≈ ${n((10 * (1023 - 500)) / 500, 1)} kΩ → yaklaşık ${n(ldrLux((10000 * (1023 - 500)) / 500), 1)} lx.`,
      'Karanlıkta hiç hareket olmasa da bütün gece, gündüz ise her harekette yanardı; enerji tasarrufu kaybolurdu.',
      'PIR hareketi değil kızılötesi ışınımdaki değişimi görür; oyuncak çevresiyle aynı sıcaklıktaysa önünden geçerken ışınım neredeyse değişmez.',
      'Hareket görülünce sonHareket = millis() yazılır; “millis() − sonHareket < 30000” doğru kaldıkça röle çekili tutulur.',
      `4,8 W × 2 sa × 30 = ${n(4.8 * 2 * 30, 0)} Wh.`,
    ],
    extend: [
      'Potansiyometre ekleyip karanlık eşiğini elle ayarlanır yap.',
      'Röle yerine IRLZ44N MOSFET kullan, lambayı yumuşakça açıp kapat (PWM).',
      'Hareket sayısını tutup seri monitöre saatlik özet yazdır.',
    ],
  },

  'OLED hava istasyonu': {
    aim: 'DHT11 ile sıcaklık ve nemi, BMP280 ile basıncı ölçüp OLED ekranda göstermek; ekranın yenilenme düzenini ve üç modülün akım bütçesini incelemek.',
    theory: [
      'DHT11 tek veri teliyle (D2) sayısal sonuç yollar; doğruluğu kabadır (yaklaşık ±2 °C, ±%5 bağıl nem) ve saniyede bir okunabilir.',
      'Bağıl nem, havadaki su buharının o sıcaklıkta tutulabilecek en çok buhara oranıdır. Hava ısınınca aynı su miktarında bağıl nem düşer.',
      'OLED ekran 128 × 64 noktadır; her nokta kendi ışığını verir, arka ışık yoktur. Yazılar önce bellekte çizilir, display() ile ekrana yollanır.',
      'BMP280 (0x76) ve OLED (0x3C) aynı I2C hattını paylaşır; BMP280 3,3 V’tan, OLED ile DHT11 5 V’tan beslenir.',
      'Basıncın düşmesi çoğu zaman kötüleşen havayı haber verir; kod 1000 hPa’nın altında “YAGMUR?” yazar.',
    ],
    procedure: [
      'Projeyi çalıştır; OLED’deki sıcaklık, nem ve basıncı seri monitördeki basınçla karşılaştır.',
      'Seri monitördeki ardışık iki satırın zamanından yenilenme aralığını bul.',
      'DHT11’de sıcaklığı 30 °C, nemi %80 yap; ekranın ne kadar sonra değiştiğini gözle.',
      'BMP280’de “Basınç”ı 990 hPa yap: ekranda yeni beliren satırı yaz. 1000 hPa’da ne oluyor?',
      'OLED’e tıklayıp akımını oku; sonra Uno’nun 5 V hattına ampermetre ekleyip toplamı ölç.',
      'Kodda ekran.display() satırını yoruma al: ekran neden boş kalıyor? Geri al.',
      'Kodda 0x3C yerine 0x3D yaz; seri monitördeki uyarıyı gör, geri al.',
    ],
    expected: [
      B,
      ['Seri monitörde basınç (ayar 1013 hPa)', '1013,0 hPa', '1013,0 hPa'],
      ['Ekranın yenilenme aralığı', s(1), '1,00 s'],
      ['OLED akımı', mA(0.02, 0), '20 mA'],
      ['Üç modülün toplam akımı', mA(0.02 + 0.001 + 0.001, 0), '22 mA'],
      ['990 hPa’da ekrandaki ek satır', '“YAGMUR?”', '“YAGMUR?”'],
    ],
    errors: [
      'ekran.display() unutulmuş → kod çalışır, seri monitör dolar ama ekran siyah kalır → çizimlerden sonra display() çağır.',
      'clearDisplay() silinmiş → yeni sayılar eskilerin üstüne yazılır, okunmaz olur → her turda önce temizle.',
      'DHT modeli kodda DHT22 seçilmiş → sıcaklık ve nem anlamsız çıkar → DHT dht(2, DHT11) satırını modüle göre yaz.',
      'BMP280’i 5 V’a bağlamak → düzenleyicisiz gerçek modül bozulur → 3V3 pinini kullan.',
    ],
    questions: [
      'Ekranın üç satırı neden setCursor(0, 16), (0, 28) ve (0, 40) konumlarına yazılmış?',
      'Kodda (int)t kullanılınca 24,9 °C ekranda ne görünür?',
      'Basınç 1000 hPa’nın altına inmese de fırtınayı haber verecek daha iyi bir ölçüt nedir?',
      'Oda 20 °C’den 25 °C’ye ısınır ama su buharı değişmezse bağıl nem artar mı, azalır mı?',
      'Üç modül Uno yerine 3 V’luk iki pil ile beslenseydi hangi modül önce sorun çıkarırdı?',
    ],
    answers: [
      'Yazı boyutu 1’de harf yüksekliği 8 noktadır; 12 noktalık satır aralığı okunur boşluk bırakır ve başlığın (0. satır) altından başlar.',
      '(int) kesri atar, yuvarlamaz: ekranda 24 yazar. Yuvarlamak için (int)(t + 0.5) kullanılır.',
      'Değişim hızı: son üç saatte 3 hPa’dan fazla düşüş. Mutlak değer hem havaya hem bulunduğun yerin yüksekliğine bağlıdır.',
      'Azalır: sıcak hava daha çok buhar tutabilir, aynı miktar daha küçük bir oran olur.',
      'OLED ve DHT11 daha yüksek gerilim isteyebilir (DHT11 en az ≈ 3 V); piller boşalıp 3 V’un altına inince önce DHT11’in okumaları kesilir.',
    ],
    extend: [
      'Ekranın altına son 60 basıncın çizgi grafiğini çiz (drawPixel).',
      'Buton ekleyip °C / °F geçişi yap.',
      'BH1750 ekle, ortam ışığını dördüncü satıra yaz.',
    ],
  },

  'Hırsız alarmı (durum makinesi)': {
    aim: 'Titreşimle tetiklenen, seri monitörden şifreyle susturulan alarmı durum makinesi olarak kurmak; durumlar arası geçişleri çizip her birini deneyerek doğrulamak.',
    theory: [
      'Durum makinesi, programın her an tek bir “durum”da olması ve yalnız belli olaylarla başka duruma geçmesidir. Burada üç durum var: KAPALI, KURULU, ALARM.',
      'Geçişler: KURULU iken sarsıntı → ALARM; doğru şifre → KAPALI; “kur” komutu → KURULU. Başka hiçbir olay durumu değiştirmez.',
      'enum, durumlara sayı yerine ad vermeyi sağlar; switch–case her durumda yapılacak işi ayrı ayrı yazar.',
      'Siren iki notadan oluşur: millis() % 400 değeri 0–199 iken 2500 Hz, 200–399 iken 1800 Hz çalınır; program hiç beklemeden komut dinlemeyi sürdürür.',
      'Serial.readStringUntil() satır sonuna kadar gelen metni okur, trim() baştaki ve sondaki boşlukları siler.',
    ],
    procedure: [
      'Kodu oku ve üç durumu daireyle, geçişleri okla gösteren bir şema çiz.',
      'Projeyi çalıştır; “Durum: KURULU” satırını gör. Titreşim sensöründe “Salla”ya, sonra “Sallamayı bırak”a bas: sarsıntı bitince alarm sürüyor mu?',
      'Alarm çalarken buzzer’ın iki frekansını ve LED’in akımını Canlı Ölçümler’den oku; bir notanın süresini kronometreyle ya da osiloskopla bul.',
      'Seri monitöre 0000 yazıp gönder. “HATALI SIFRE” satırını ve alarmın sürdüğünü gör.',
      '1234 gönder: LED’in akımı kaça iner? Bu durumda yeniden salla; ne oluyor?',
      '“kur” gönder ve yeniden salla. Ardından “Kur” yaz: neden kabul edilmedi?',
      'Yazdığın şemadaki her oku bir kez denediğinden emin ol, denemediklerini işaretle.',
    ],
    expected: [
      B,
      ['Sirenin tiz notası', '2500 Hz', '2500 Hz'],
      ['Notalar arası geçiş süresi', ms(0.2), '200 ms'],
      ['LED akımı (alarmda)', mA(pinLed('kirmizi')), '12,7 mA'],
      ['LED akımı (yanlış şifreden sonra)', mA(pinLed('kirmizi')), '12,7 mA'],
      ['LED akımı (1234 gönderilince)', mA(0), '0,0 mA'],
    ],
    errors: [
      'ALARM durumunda noTone() ve digitalWrite(13, LOW) çağrılmadan KAPALI’ya geçmek → durum değişir ama siren ötmeyi sürdürür → çıkışları geçiş anında kapat.',
      'case sonunda break unutulmuş → KURULU işleyip hemen ALARM koduna düşer, sarsıntı olmadan siren çalar → her case’i break ile bitir.',
      'trim() kullanılmamış → satır sonu karakteri yüzünden doğru şifre de “HATALI SIFRE” verir → okunan metni trim() ile temizle.',
      'Siren delay() ile yapılmış → alarm çalarken şifre geç işlenir ya da kaçar → millis() ile zamanla.',
    ],
    questions: [
      'KAPALI durumundayken sarsıntı olursa ne olur? Kodda bunu sağlayan nedir?',
      'Alarm neden sarsıntı bitince kendiliğinden susmaz? Bu bir hata mı?',
      'Dört haneli sayısal şifrenin kaç olasılığı vardır? Saniyede bir deneme yapan biri en çok ne kadar uğraşır?',
      'Çıkarken kendi hareketin alarmı çalmasın diye hangi yeni durumu eklersin?',
    ],
    answers: [
      'Hiçbir şey; switch’te KAPALI dalı yalnız break içerir, sensör bu durumda okunmaz.',
      'Hata değil, istenen davranıştır: ALARM durumundan çıkaran tek olay doğru şifredir. Hırsız sarsmayı bırakınca susan alarm işe yaramaz.',
      '10⁴ = 10 000 olasılık; 10 000 s ≈ 2,8 saat. Üç hatadan sonra bekletme eklemek bu süreyi günlere çıkarır.',
      'KURULUYOR gibi bir gecikme durumu: “kur” komutundan sonra 30 s sarsıntı yok sayılır, süre dolunca KURULU’ya geçilir.',
    ],
    extend: [
      'Seri monitör yerine 4×4 tuş takımı ekleyip şifreyi tuşlardan al.',
      'KURULUYOR (30 s çıkış süresi) ve ON_ALARM (10 s giriş süresi) durumlarını ekle.',
      'Durumu OLED’de göster; yanlış şifre sayısını tutup üçüncüsünde kilitle.',
    ],
  },

  // ---------------------------------------------------------------- Güç elektroniği
  'Li-ion şarj (TP4056)': {
    aim: 'TP4056 şarj modülüyle tek hücreli bir Li-ion pili doldurmak; Rprog direncinin şarj akımını nasıl belirlediğini, akımın pil dolarken neden azaldığını ve modülün ısısını ölçmek.',
    safety: [
      'Li-ion hücreyi 4,2 V’un üstünde doldurma, 2,5–3 V’un altına boşaltma; delinen, şişen ya da ısınan hücreyi kullanma.',
      'Kutupları ters bağlamak hem modülü hem hücreyi bozar, yangın çıkarabilir. Bağlamadan önce + ve − uçlarını multimetreyle ölç.',
      'Şarj akımı hücrenin izin verdiği değeri aşmamalı (çoğu hücrede kapasitenin yarısı, 0,5C güvenli bir seçimdir). Şarj ederken başından ayrılma, yanıcı yüzeye koyma.',
    ],
    theory: [
      'Li-ion şarjı iki aşamalıdır: önce sabit akım (CC), pil 4,2 V’a yaklaşınca sabit gerilim (CV). CV aşamasında akım kendiliğinden azalır; belli bir değerin altına inince şarj biter.',
      'TP4056’nın sabit akımı PROG ucundaki dirençle seçilir: I = 1200 V / Rprog. Rprog = 1,2 kΩ → 1 A; 2,4 kΩ → 0,5 A.',
      'Pilin iç direnci (burada 0,08 Ω) yüzünden şarj sırasında uçlarda ölçülen gerilim, dinlenik gerilimden yüksektir: V_uç = V_pil + I × R_iç.',
      'TP4056 doğrusal bir şarj devresidir: fazla gerilimi ısıya çevirir. P = (V_giriş − V_pil ucu) × I. Pil boşken ısı en yüksektir.',
      'Kapasite Ah ile ölçülür; 0,5C, 2000 mAh’lik hücre için 1 A demektir.',
    ],
    design: [
      D,
      ['Rprog', '1,2 kΩ', 'I = 1200/Rprog = 1 A; en az 2000 mAh’lik hücre için uygun (0,5C)'],
      ['Besleme', '5 V, en az 1,2 A', 'USB adaptör; 5,5 V üstünde ısı gereksiz artar'],
      ['Bitiş gerilimi', '4,20 V', 'Çipin içinde sabit; Li-ion’un standart dolum gerilimi'],
    ],
    procedure: [
      'Projeyi çalıştır; ampermetreden şarj akımını oku. Bilgisayarın USB portu bu akımı verebilir miydi?',
      'Pile tıklayıp uç gerilimini oku; pilin ayarlı 3,6 V’luk geriliminden neden yüksek olduğunu iç dirençle hesapla.',
      'TP4056’ya tıkla ve Canlı Ölçümler’den harcadığı gücü yaz.',
      '“Şarj akımı (Rprog)” ayarını 0,5 A yap: akım ve ısı ne oldu? Sonra 1 A’e dön.',
      'Pilin “Gerilim” değerini sırayla 3,9, 4,0, 4,1 ve 4,2 V yap; her birinde akımı kaydet ve akım–gerilim grafiğini çiz.',
      'Grafikte sabit akım bölgesinin bittiği, CV bölgesinin başladığı yeri işaretle.',
      'TP4056’nın 4,2 V’ta “şarj bitti” durumuna geçtiğini Canlı Ölçümler’den doğrula.',
    ],
    expected: [
      B,
      ['Şarj akımı (Rprog = 1,2 kΩ)', A(1200 / 1200), '0,997 A'],
      ['TP4056’nın harcadığı güç (1 A)', W(5 - 0.05 - (3.6 + 0.1)), '1,25 W'],
      ['Pil ucundaki gerilim (şarj olurken)', V(3.6 + 0.08), '3,68 V'],
      ['Şarj akımı (Rprog = 2,4 kΩ)', A(1200 / 2400), '0,499 A'],
      ['Şarj akımı (pil 4,2 V, 1 A ayarı)', A(0), '0,000 A'],
    ],
    errors: [
      'Pil B+ / B− uçlarına ters takılmış → gerçek modül anında bozulur, pil ısınır → takmadan önce kutupları ölç.',
      'Yükü pil uçlarına bağlıyken şarj etmek → akım yüke de gittiği için şarj hiç bitmez → korumalı sürümün OUT+ / OUT− uçlarını ya da güç yolu seçen bir devre kullan.',
      '1 A’i 500 mAh’lik küçük hücreye vermek → 2C’lik şarj hücreyi ısıtır ve ömrünü kısaltır → Rprog’u 5 kΩ (0,24 A) gibi büyüt.',
      'Adaptörün yalnız 0,5 A verebilmesi → besleme gerilimi çöker, şarj sürekli kesilip başlar → en az 1,2 A’lik kaynak kullan ya da akımı 0,5 A’e indir.',
    ],
    questions: [
      '2000 mAh’lik boş bir hücre 1 A ile yaklaşık ne kadar sürede dolar? CV aşaması bunu nasıl etkiler?',
      'Pil 3,0 V iken TP4056’nın ısısı kaç watt olur? Neden boş pilde modül daha sıcaktır?',
      'Çip aşırı ısınırsa kendi akımını azaltır. Bu, şarj süresini nasıl etkiler?',
      '3,7 V’luk hücreyi doğrudan 5 V’a bağlamak neden tehlikelidir?',
      'Rprog = 2 kΩ için şarj akımını hesapla.',
    ],
    answers: [
      'Yalnız sabit akımla 2 Ah / 1 A = 2 saat; son bölümde akım azaldığı için gerçekte yaklaşık 2,5–3 saat sürer.',
      `P = (4,95 − (3,0 + 0,1 × 1)) × 1 ≈ ${W(4.95 - 3.1, 2)}. Pil gerilimi düşükken giriş ile pil arasındaki fark büyür, akım aynı kaldığı için ısı artar.`,
      'Akım düşünce saniyede aktarılan yük azalır, süre uzar. Modülün altına bakır alan ya da soğutucu koymak akımı korur.',
      'Akımı yalnız hücrenin küçük iç direnci sınırlar: (5 − 3,7)/0,08 ≈ 16 A. Hücre gazlaşır, şişer ve tutuşabilir.',
      `I = 1200/2000 = ${A(0.6, 2)}.`,
    ],
    extend: [
      'Kaynağın yerine güneş paneli koy; ışık azalınca şarj akımının nasıl düştüğünü izle.',
      'Pile paralel bir yük (ör. 100 Ω) bağlayıp ampermetreyi pile giden kolda tut: şarj bitti kararının neden gecikebileceğini göster.',
      'Pil gerilimini 0,05 V adımlarla değiştirip akım eğrisini tabloya geçir ve çiz.',
    ],
  },

  '7805 mi, buck mı? (verim karşılaştırması)': {
    aim: 'Aynı 12 V kaynaktan aynı 5 V – 0,25 A yükü bir 7805 doğrusal regülatörle ve bir LM2596 buck dönüştürücüyle besleyip giriş akımlarını, ısıyı ve verimi karşılaştırmak.',
    theory: [
      'Doğrusal regülatör (7805) ayarlı bir direnç gibi davranır: fazla gerilimi ısıya çevirir. Çıkıştaki akımın tamamı girişten de geçer: I_giriş ≈ I_çıkış + 5 mA.',
      '7805 kaybı P = (V_giriş − V_çıkış) × I + V_giriş × I_q. En iyi durumda verimi V_çıkış / V_giriş = 5/12 ≈ %42’dir.',
      'Buck dönüştürücü bir anahtarı saniyede yaklaşık 150 bin kez açıp kapatır, enerjiyi bobinde saklayıp yüke aktarır. Gerilimi düşürürken akımı yükseltir; güç yaklaşık korunur.',
      'Verim η = P_çıkış / P_giriş’tir. LM2596 modülleri bu çalışma noktasında yaklaşık %80–85 verimlidir.',
      'Buck’ın bedeli: çıkışta anahtarlama dalgalanması (ripple) ve elektromanyetik gürültü. Duyarlı analog devrelerde 7805 daha temiz gerilim verir.',
    ],
    procedure: [
      'Projeyi çalıştır. A1 (7805 kolu) ve A2 (buck kolu) ampermetrelerini oku; hangisi daha az akım çekiyor?',
      'İki yük direncinin gerilimini oku; ikisinin de 5 V aldığını doğrula.',
      '7805’e tıkla, ısıya çevirdiği gücü yaz. Uygulamanın verdiği uyarı ne diyor?',
      'Her kol için verimi hesapla: η = (V_yük² / 20 Ω) / (12 V × A). Tabloya yaz.',
      'Kaynağı 24 V yap: hangi ampermetre değişti, hangisi değişmedi? 7805’in ısısı kaç watt oldu?',
      'Kaynağı 7 V’a indir: iki verim birbirine yaklaşıyor mu?',
      'Kaynağı 6 V yap; iki regülatörün de çıkışının neden 5 V’un altına indiğini uyarılardan oku.',
    ],
    expected: [
      B,
      ['7805 kolunun giriş akımı (A1)', mA(5 / 20 + IQ78, 0), '254 mA'],
      ['Buck kolunun giriş akımı (A2)', mA(buckIn(1.25, 12), 0), '127 mA'],
      ['7805’in ısıya çevirdiği güç', W((12 - 5) * 0.25), '1,75 W'],
      ['7805 kolunun verimi', pct(1.25 / (12 * 0.255), 1), '%40,7'],
      ['Buck kolunun verimi', pct(1.25 / (12 * buckIn(1.25, 12)), 1), '%81,6'],
      ['Buck kolunun giriş akımı (24 V)', mA(buckIn(1.25, 24), 0), '66 mA'],
    ],
    errors: [
      '7805’i soğutucusuz kullanmak → kısa sürede kılıf el değmeyecek kadar ısınır, çip kendini kapatır, çıkış gidip gelir → soğutucu tak ya da buck kullan.',
      'LM2596 modülünü trimpotu ayarlamadan yüke bağlamak → çıkış 12 V’a yakın çıkıp yükü yakar → önce yüksüz çalıştır, voltmetreyle 5 V’a ayarla.',
      'Giriş gerilimini 7 V’un altında tutmak → 7805 düzenleyemez, çıkış girişi 2 V geriden izler → en az 7–7,5 V ver.',
      'Akımları tek ampermetreyle ortak hatta ölçmek → iki kolun toplamı (382 mA) okunur, verim yanlış çıkar → her kola ayrı ampermetre koy.',
    ],
    questions: [
      '24 V girişte 7805’in ısısını ve verimini hesapla.',
      '24 V’ta 7805 kolunun akımı değişmezken buck kolunun akımı neden azaldı?',
      'Cihaz bir kurşun-asit akü ile (12 V, 7 Ah) çalışıyor. İki kolla yaklaşık kaçar saat çalışır?',
      'Gürültüye duyarlı bir ses devresinde iki regülatörü nasıl birlikte kullanırsın?',
      'LM7805 yerine giriş 7 V olsaydı verim ne olurdu?',
    ],
    answers: [
      `Isı ≈ (24 − 5) × 0,25 = ${W(19 * 0.25)}, verim 1,25/(24 × 0,255) = ${pct(1.25 / (24 * 0.255), 0)}. Soğutucusuz çalışamaz.`,
      `7805 çıkış akımını olduğu gibi girişten çeker; buck gücü korur: aynı 1,25 W için gerilim iki katına çıkınca akım yaklaşık yarıya (${mA(buckIn(1.25, 24), 0)}) iner.`,
      `7805: 7/0,255 ≈ ${n(7 / 0.255, 0)} saat; buck: 7/${n(buckIn(1.25, 12), 3)} ≈ ${n(7 / buckIn(1.25, 12), 0)} saat. Aynı aküyle süre ikiye katlanır (aküyü sonuna kadar boşaltmamak koşuluyla ikisi de kısalır).`,
      'Önce buck ile 7 V’a in, ardından 7805 ile 5 V’a düzle: ısı (7 − 5) × I ile sınırlı kalır, 7805 anahtarlama gürültüsünü süzer.',
      `η = 1,25/(7 × 0,255) = ${pct(1.25 / (7 * 0.255), 0)}: giriş çıkışa yaklaştıkça doğrusal regülatör de verimli olur.`,
    ],
    extend: [
      'Yük dirençlerini 10 Ω yapıp 7805’in ısısının iki katına çıktığını doğrula.',
      'Buck’ı 7 V’a ayarla, çıkışına 7805 bağla ve iki katlı besleme kur.',
      'Osiloskopla iki çıkışı üst üste gösterip dalgalanmayı karşılaştır.',
    ],
  },

  'MOSFET ile 12 V fan': {
    aim: 'Uno’nun 5 V’luk pininden sürülen IRLZ44N MOSFET ile 12 V’luk fanı açıp kapamak; kapı gerilimini, savak–kaynak gerilimini ve anahtarda kaybolan gücü ölçmek.',
    theory: [
      'N kanal MOSFET bir anahtardır: kapı (Gate) ile kaynak (Source) arasındaki gerilim eşiği (V_th ≈ 2 V) geçince savaktan (Drain) kaynağa akım akar. Kapıya sürekli akım gerekmez.',
      'IRLZ44N mantık seviyeli bir MOSFET’tir: 5 V’luk kapı gerilimiyle tam açılır. IRFZ44N gibi modeller 10 V ister, Uno ile yarım açık kalıp ısınır.',
      'Açık MOSFET küçük bir direnç gibidir. Uygulamadaki model R_on = 1/(k·(V_GS − V_th)) bağıntısını kullanır (k = 10 A/V²): 4,88 V’ta ≈ 35 mΩ. Üretici verisi bu parça için 22 mΩ dolayındadır; ikisi de fanın direncinin yanında yok sayılır.',
      'R1 (220 Ω) kapı sığasının dolma akımını sınırlar; R2 (10 kΩ) kapıyı GND’ye çeker, Uno açılırken ya da kablo koparken fan kapalı kalır.',
      'Fan bobinlidir: akım kesilince ters gerilim üretir. D1 (serbest geçiş diyotu) bu akıma yol verip MOSFET’i korur; katodu +12 V’tadır.',
    ],
    design: [
      D,
      ['MOSFET', 'IRLZ44N', 'Mantık seviyeli; fanın 0,11 A’i için fazlasıyla yeterli'],
      ['R1 (kapı)', '220 Ω', '5 V / 220 Ω ≈ 23 mA: pinin anlık akımını sınırlar'],
      ['R2 (kapı–GND)', '10 kΩ', 'Kapıyı boşta bırakmaz; V_GS’yi yalnız %2 düşürür'],
      ['D1', '1N4007', 'Anma akımı 1 A, fanın akımından büyük'],
    ],
    procedure: [
      'Projeyi çalıştır; potansiyometre %20’deyken Ayar değerini ve fanın durduğunu gör.',
      'Potansiyometrenin konumunu %80 yap; Ayar değerini, ampermetreyi ve fanı izle.',
      'MOSFET’e tıkla: V_GS değerini oku. Neden 5,00 V değil?',
      'Voltmetreyi Drain–Source arasına bağla: fan çalışırken ve dururken okunan gerilimleri yaz.',
      'Fan çalışırken anahtarda kaybolan gücü P = V_DS × I ile hesapla.',
      'Potansiyometreyi birer birer artırıp fanın açıldığı konumu bul.',
      'R2’yi sil ve R1’in Uno’ya giden kablosunu çıkar: kapı boşta kalınca devre artık güvenilir mi? Parçaları geri koy.',
    ],
    expected: [
      B,
      ['Seri monitörde Ayar (%80)', String(adc(4)), '818'],
      ['Fan akımı (%80)', mA(fan(12), 0), '109 mA'],
      ['Kapı gerilimi V_GS (%80)', V((5 * 10000) / (10000 + 220 + RP)), '4,88 V'],
      ['V_DS (%80)', mV(fan(12) / (10 * (4.88 - 2))), '3,8 mV'],
      ['Fanın açıldığı potansiyometre konumu', `${Math.ceil((513 / 1023) * 100)}`, '51'],
    ],
    errors: [
      'D1 ters takılmış → MOSFET açılınca 12 V, diyot üzerinden kısa devre olur; MOSFET yanar → diyodun çizgili ucunu (katot) +12 V’a bağla.',
      'Drain ile Source yer değiştirmiş → fan kapıdan bağımsız sürekli döner (gövde diyodu iletir) → bacak sırasını veri sayfasından denetle: G–D–S.',
      'Uno’nun GND’si 12 V kaynağın GND’sine bağlı değil → V_GS oluşmaz, fan hiç dönmez → GND’leri birleştir.',
      'IRFZ44N kullanmak → fan döner ama MOSFET büyük akımda ısınır → kodu “IRL” ile başlayan mantık seviyeli model seç.',
    ],
    questions: [
      'V_GS’nin 5 V yerine 4,88 V olmasını hangi iki direnç açıklar? Hesapla.',
      'Fan çalışırken MOSFET’te kaybolan güç nedir? Soğutucu gerekir mi?',
      'R2 olmasaydı Uno yeniden başlarken ne olabilirdi?',
      'Aynı devreyle 5 A’lik bir motor sürülse, 22 mΩ için kayıp kaç watt olur?',
      'Fanı kademeli çalıştırmak için kodda neyi değiştirirsin?',
    ],
    answers: [
      `R1 (220 Ω) + pin iç direnci (≈ 25 Ω) ile R2 (10 kΩ) bölücü oluşturur: 5 × 10000/10245 = ${V(50000 / 10245)}.`,
      'P = 3,8 mV × 0,109 A ≈ 0,4 mW. Yok denecek kadar azdır, soğutucu gerekmez.',
      'Açılışta pin giriş durumundadır; kapı havada kalır, çevredeki gerilimle dolup fanı kendiliğinden ya da yarım çalıştırabilir.',
      `P = I²·R = 5² × 0,022 = ${W(25 * 0.022)}; TO-220 kılıf bunu soğutucusuz taşır ama ılınır.`,
      'digitalWrite yerine analogWrite(9, ayar / 4) yazılır: PWM ile fanın ortalama gerilimi 0–12 V arasında ayarlanır.',
    ],
    extend: [
      'analogWrite(9, ayar / 4) ile hız ayarı yap; ampermetrenin ortalama akımını konuma göre çiz.',
      'Potansiyometre yerine NTC + 10 kΩ bölücü kullanıp sıcaklıkla çalışan fan kur.',
      '“Aç: 550, kapat: 480” gibi iki eşik kullanarak histerezis ekle.',
    ],
  },

  'Sigorta ve ters polarite koruması': {
    aim: 'Pilli bir LED devresini sigortayla kısa devreye, seri diyotla ters bağlanmaya karşı korumak; korumanın normal çalışmadaki bedelini ve arıza anındaki davranışını ölçmek.',
    theory: [
      'Sigorta, içinden anma değerinden fazla akım geçince eriyip devreyi açan ince teldir. Tek kullanımlıktır, atınca yenisi takılır.',
      'Seri diyot akımı tek yöne geçirir: pil doğruysa devre çalışır, ters takılırsa diyot tıkanır ve hiçbir parça zarar görmez.',
      'Bedel: diyotta ≈ 0,6–0,7 V kaybolur. Diyot gerilimi akımın logaritmasıyla artar: V_D ≈ 0,72 V + 0,049 V × ln(I / 0,1 A) (1N4007 için).',
      'Normal akım: I = (V_pil − V_D − V_LED) / R1.',
      'Kısa devrede akımı yalnız küçük dirençler sınırlar: I = (V_pil − V_D) / (R_iç + R_sigorta + R_ampermetre). Sonuç onlarca amperdir; sigorta bu yüzden kaynağa en yakın yere konur.',
    ],
    design: [
      D,
      ['Sigorta F1', '0,5 A', 'Normal 13 mA’in çok üstünde, pilin verebileceği kısa devre akımının çok altında'],
      ['Diyot D1', '1N4007', 'Anma akımı 1 A; sigortanın değerinden büyük olmalı ki önce sigorta atsın'],
      ['R1', '470 Ω', '(9 − 0,6 − 2,2) / 470 ≈ 13 mA: LED için güvenli'],
    ],
    procedure: [
      'Projeyi çalıştır; ampermetrenin ve D1’in değerlerini yaz. Pilin 9 V’unun nerelere paylaşıldığını (diyot, R1, LED) topla.',
      'S1’i kapat: bu, “kısa devre kazası”dır. Uygulamanın “F1 attı” iletisindeki akımı kaydet; LED’e ve ampermetreye bak.',
      'S1’i aç. LED kendiliğinden geri geldi mi? Sigortaya tıklayıp “Sigortayı değiştir” de.',
      'S1 kapalıyken sigortayı değiştir: ne oluyor? Bundan çıkan kuralı yaz.',
      'S1 açıkken pilin iki kablosunu yer değiştir (ters polarite). Akımı ve LED’i kontrol et, voltmetreyle D1’in uçlarını ölç.',
      'Pili doğru bağla, D1’i çıkarıp yerine kablo koy; LED akımının ne kadar arttığını ölç. Bu, diyotun bedelidir.',
    ],
    expected: [
      B,
      ['Normal çalışma akımı (ampermetre)', mA((9 - vd(0.0132) - 2.2) / 470), '13,2 mA'],
      ['Koruma diyotundaki gerilim', V(vd(0.0132)), '0,62 V'],
      ['Kısa devre akımı (sigorta atarken)', A((9 - vd(22)) / (0.3 + 0.05 + 0.01), 1), '21,9 A'],
      ['Akım (sigorta attıktan sonra)', mA(0), '0,0 mA'],
      ['Akım (pil ters bağlı, sigorta yeni)', mA(0), '0,0 mA'],
    ],
    errors: [
      'Sigortayı pilden uzağa, anahtardan sonra koymak → kısa devre sigortadan önce olursa kablolar ısınır, sigorta atmaz → sigortayı pilin + ucunun hemen yanına koy.',
      'Atan sigortanın yerine tel ya da daha büyük sigorta takmak → sonraki kazada kablo ya da pil yanar → aynı değerde sigorta kullan, önce arızayı bul.',
      'Diyodu ters takmak → pil doğru olsa da devre hiç çalışmaz → çizgili uç (katot) yük tarafında olmalı.',
      'Devrede güç varken sigorta değiştirmek → arıza sürüyorsa yenisi de anında atar → önce kaynağı ayır, kısa devreyi gider.',
    ],
    questions: [
      '0,5 A’lik sigorta takılı devrede R1 yanlışlıkla 10 Ω olsaydı ne olurdu?',
      'Koruma diyodu 9 V’luk pilin enerjisinin yüzde kaçını harcar?',
      'Schottky diyot (V_D ≈ 0,3 V) kullanmanın yararı ve olası sakıncası nedir?',
      'Sigorta neden LED’i aşırı akıma karşı korumaz?',
      'Daha az kayıplı ters polarite koruması için hangi yarı iletken kullanılır?',
    ],
    answers: [
      `Akım (9 − 0,7 − 2,2)/10 ≈ ${A(6.1 / 10, 2)} olurdu: LED hemen yanar (bozulur), ardından sigorta atabilirdi; sigorta LED’i değil kabloyu ve pili korur.`,
      `Akım her yerde aynı olduğundan oran gerilimlerin oranıdır: 0,62/9 = ${pct(0.62 / 9, 1)}.`,
      'Kayıp yarıya iner, pil ömrü uzar; sakıncası ters yönde sızıntı akımının büyük, dayanma geriliminin küçük olmasıdır.',
      'LED 30–50 mA’de bozulur, sigorta ise 500 mA’in üstünde atar. LED’i koruyan R1’dir; sigorta yangına karşı son savunmadır.',
      'P kanallı bir MOSFET: iletimde direnci milliohm düzeyinde olduğundan düşümü birkaç milivolttur.',
    ],
    extend: [
      'Sigorta yerine PTC (kendini yenileyen sigorta) koy; arıza kalkınca devrenin geri geldiğini gözle.',
      'Diyodu köprü doğrultucuyla değiştir: pil hangi yönde takılırsa takılsın LED yansın. Kaybı ölç.',
      'Sigortaya paralel bir LED + 1 kΩ koyarak “sigorta attı” göstergesi yap.',
    ],
  },

  // ---------------------------------------------------------------- Mini projeler (2)
  'Kapı açık uyarısı (reed + buzzer)': {
    aim: 'Mıknatıslı bir reed anahtarla kapının durumunu izlemek ve kapı 2 saniyeden uzun açık kalırsa ışık ve sesle uyarmak; dahili pull-up direncinin nasıl çalıştığını ölçmek.',
    theory: [
      'Reed anahtar, cam tüp içinde birbirine çok yakın iki metal yapraktır. Mıknatıs yaklaşınca yapraklar birbirine değer, anahtar kapanır; elektrik gerektirmez.',
      'INPUT_PULLUP, pinin içindeki ≈ 35 kΩ’luk direnci 5 V’a bağlar. Anahtar açıkken pin HIGH, kapalıyken GND’ye bağlandığı için LOW okunur.',
      'Yani mantık terstir: kapı kapalı → mıknatıs yakın → anahtar kapalı → LOW. Kapı açık → HIGH.',
      'Kod açılma anını millis() ile saklar ve 2000 ms geçti mi diye bakar; böylece kapıdan geçip çıkanlar uyarı duymaz.',
      'Kapı kapalıyken pull-up direncinden küçük bir akım sürekli akar: 5 V / 35 kΩ.',
    ],
    procedure: [
      'Projeyi çalıştır; “Kapi izleniyor” satırını gör. D2–GND gerilimini voltmetreyle ölç (kapı kapalı).',
      'Reed anahtarın akımını Canlı Ölçümler’den oku ve pull-up direncini hesapla.',
      'Reed anahtara tıkla, “Mıknatısı uzaklaştır” de. “Kapi acildi” satırından uyarıya kadar geçen süreyi ölç.',
      'Uyarı sürerken LED’in akımını, buzzer’ın frekansını ve yanıp sönme periyodunu oku.',
      'Mıknatısı geri yaklaştır; uyarının ne kadar sonra sustuğunu gözle. Neden bazen hemen susmuyor?',
      'Kapıyı 1 saniye açıp kapat: uyarı duyuldu mu, seri monitörde hangi iki satır var?',
      'Kodda INPUT_PULLUP yerine INPUT yaz ve kapıyı aç: davranış neden kararsızlaşır? Geri al.',
    ],
    expected: [
      B,
      ['Pull-up akımı (kapı kapalı)', `${n((5 / 35000) * 1e6, 0)} µA`, '143 µA'],
      ['Uyarının başlama süresi', s(2 + 0.05), '2,05 s'],
      ['LED akımı', mA(pinLed('kirmizi')), '12,7 mA'],
      ['Uyarının tekrar periyodu', s(0.2 + 0.2), '0,40 s'],
      ['Buzzer frekansı', '2000 Hz', '2000 Hz'],
    ],
    errors: [
      'INPUT yazılmış (pull-up yok) → kapı açıkken pin boşta kalır, uyarı rastgele gelir gider → INPUT_PULLUP kullan ya da 10 kΩ harici direnç ekle.',
      'Mantığı ters kurmak (LOW = açık) → kapı kapalıyken alarm çalar → reed’in mıknatıs yanında kapandığını unutma.',
      'Mıknatısı çok uzağa takmak → kapı kapalı olsa da anahtar kapanmaz, sürekli uyarı → gerçekte 1 cm’den yakın yerleştir.',
      'acikti = acik satırını silmek → “Kapi acildi” her turda yazılır, süre hep sıfırdan başlar, uyarı hiç gelmez → önceki durumu her döngüde sakla.',
    ],
    questions: [
      'Pull-up akımı pille çalışan bir alarmda yılda yaklaşık kaç mAh harcar?',
      'Uyarı tam 2,00 s yerine neden 2,05 s’de başlıyor?',
      'Kapı kapandığında uyarının susması en çok ne kadar gecikebilir?',
      'Mıknatıs + reed yerine sıradan bir buton kullanmanın sakıncası nedir?',
      'Hırsız kapıyı açarken yanına başka bir mıknatıs koyarsa ne olur?',
    ],
    answers: [
      `143 µA × 8760 sa ≈ ${n(0.142857 * 8760, 0)} mAh: küçük görünür ama pil için büyüktür. Pilli tasarımda 1 MΩ gibi büyük harici direnç seçilir.`,
      'Koşul “> 2000” ve döngü 50 ms’de bir bakar; açılma ile 2000 ms’nin dolması arasına bir tur daha girer.',
      'Program delay(200) + delay(200) içindeyken kapı kapanırsa yaklaşık 0,4 s sonra fark edilir.',
      'Buton, kapının her seferinde tam aynı yere basmasını ister, mekanik olarak aşınır. Reed temassız çalışır, kapıyla arasında boşluk olabilir.',
      'Anahtar kapalı kalır, alarm kandırılır. Profesyonel sensörlerde ikinci bir reed yabancı mıknatısı algılar.',
    ],
    extend: [
      'İki reed anahtarla iki kapıyı izle ve hangisinin açık olduğunu seri monitöre yaz.',
      'Uyarıyı susturan bir buton ekle; kapı kapanıp yeniden açılınca uyarı yeniden etkin olsun.',
      'DS3231 ekleyip kapının açıldığı saati kaydet.',
    ],
  },

  'Ziyaretçi sayacı (IR engel sensörü)': {
    aim: 'Kapıdan geçenleri kızılötesi engel sensörüyle saymak, beşinci kişide “dolu” ışığını yakmak; kenar algılamayı ve LED ile sensör gerilimlerini ölçmek.',
    theory: [
      'IR engel sensörü, gözün görmediği kızılötesi ışık yayan bir LED ile bu ışığın yansımasını gören bir fototransistörden oluşur. Önünde engel varsa yansıyan ışık algılanır.',
      'Çıkış aktif LOW’dur: engel yokken OUT ≈ 5 V, engel varken ≈ 0 V.',
      'Kenar algılama: önceki okuma HIGH, şimdiki LOW ise “yeni bir geçiş başladı” demektir. Kişi sensörün önünde dursa da sayaç yalnız bir artar.',
      'Kapasite dolunca (sayac ≥ 5) kırmızı LED sürekli yanar; yeşil LED ise her geçişte 100 ms yanıp söner.',
      'Aynı 220 Ω dirençle yeşil ve kırmızı LED’in akımları, ileri gerilimleri farklı olduğundan biraz farklıdır.',
    ],
    procedure: [
      'Projeyi çalıştır; voltmetreyi sensörün OUT ucu ile GND arasına bağla ve engel yokken gerilimi yaz.',
      'Sensöre tıkla, “Engel” düğmesini aç: OUT kaç volta indi, seri monitörde ne yazdı, hangi LED yandı?',
      'Engeli 3 saniye açık bırak: sayaç neden yalnız bir arttı?',
      'Mantık analizörünün D0 ucunu D3’e, D1 ucunu D12’ye bağla; geçiş anını ve yeşil LED’in 100 ms’lik darbesini gör.',
      'Engeli açıp kapatarak beş geçiş yap; “DOLU” satırını ve kırmızı LED’in akımını kaydet.',
      'Altıncı geçişte ne oluyor? Kodda yalnız 5’ten sonrasını engelleyen bir satır var mı?',
      'Uno’yu sıfırla: sayaç kaçtan başlıyor?',
    ],
    expected: [
      B,
      ['OUT gerilimi (engel yok)', V(5), '5,00 V'],
      ['Yeşil LED’in yanma süresi', ms(0.1), '100 ms'],
      ['Sayaç (5 geçişten sonra)', '5', '5'],
      ['Kırmızı LED akımı (DOLU)', mA(pinLed('kirmizi')), '12,7 mA'],
      ['Engel 3 s durunca sayım', 'yalnız bir artar', 'yalnız bir artar'],
    ],
    errors: [
      'Kenar yerine düzeyi sınamak (simdi == LOW) → sensörün önünde duran biri saniyede birçok kez sayılır → önceki değerle karşılaştır.',
      'onceki = simdi satırını unutmak → ilk geçişten sonra sayım durur ya da hiç durmaz → her döngünün sonunda sakla.',
      'Siyah giysi kızılötesini az yansıtır → gerçekte bazı kişiler sayılmaz → sensörün menzil trimpotunu ayarla ya da karşılıklı ışın kesmeli sensör kullan.',
      'İki kişinin yan yana geçmesi → sayaç yalnız bir artar → geçişi daralt ya da iki sensörle yön ve sıra ayırt et.',
    ],
    questions: [
      'Bu sayaç giren ile çıkanı ayırt edebilir mi? Ne eklemek gerekir?',
      'İki geçiş arasında en az ne kadar süre olmalı ki ikisi de sayılsın?',
      'Sayaç int türündedir. En çok kaç ziyaretçi sayabilir?',
      'Elektrik kesilince sayının kaybolmaması için ne yaparsın?',
    ],
    answers: [
      'Edemez; tek sensör yalnız “önümden bir şey geçti” der. Arka arkaya iki sensör konursa hangisinin önce kesildiği yönü verir.',
      'Kod her geçişte 100 ms bekler ve 20 ms’de bir okur; engelin çekilip yeniden gelmesi için yaklaşık 0,12 s’den uzun aralık gerekir.',
      'Uno’da int 16 bittir: 32 767. Sonraki artışta −32 768’e taşar; unsigned long ile ≈ 4,3 milyara çıkar.',
      'Sayaç değiştikçe EEPROM’a ya da SD karta yazılır, setup() içinde geri okunur.',
    ],
    extend: [
      'İkinci bir IR sensörü çıkış kapısına koy; içerideki kişi sayısını (giren − çıkan) göster.',
      'Sayıyı TM1637 ya da LCD ekranda göster.',
      '“DOLU” olunca bir servo ile turnikeyi kapat.',
    ],
  },

  'Otomatik gece lambası (LDR + PWM)': {
    aim: 'Ortam karardıkça parlayan, aydınlıkta tamamen sönen bir gece lambası yapmak; LDR gerilim bölücüsünü, map() dönüşümünü ve PWM’in ortalama akıma etkisini ölçerek doğrulamak.',
    theory: [
      'LDR’nin direnci ışık arttıkça düşer: 10 lx’te ≈ 10 kΩ, 5 lx’te ≈ 17 kΩ, 100 lx’te ≈ 1,6 kΩ.',
      'LDR 5 V ile A0, R1 (10 kΩ) A0 ile GND arasındadır: V_A0 = 5 V × R1 / (R1 + R_LDR). Işık artınca A0 yükselir.',
      'map(isik, 0, 800, 255, 0) ters orantı kurar: isik 0 iken parlaklık 255, 800 iken 0. Tam sayı işlemi olduğundan kesir atılır.',
      'PWM: pin saniyede ≈ 490 kez açılıp kapanır. Ortalama LED akımı = tam akım × parlaklik / 255. Göz bunu loş ışık olarak görür.',
      'Beyaz LED’in ileri gerilimi ≈ 3,1 V’tur; tam açıkken akım (5 − 3,1) / (220 + 25) Ω olur.',
    ],
    procedure: [
      'Projeyi çalıştır (ortam 5 lx). A0 gerilimini voltmetreyle ölç; seri monitördeki Isik ve Parlaklik değerlerini yaz.',
      'LED’e tıkla ve ortalama akımını oku; tam akım × parlaklik/255 ile hesapladığınla karşılaştır.',
      'Uno’nun 9 numaralı pinine osiloskop bağla: darbelerin açık kalma oranını gör ve 5 lx ile 20 lx’te karşılaştır.',
      'LDR’nin “Ortam ışığı”nı 0, 10, 20, 30, 40, 50 lx yap; her birinde Parlaklik değerini tabloya yaz.',
      '40 ile 50 lx arasını birer birer tara; LED’in tamamen söndüğü ilk ışık değerini bul.',
      'Kodda 800 yerine 500 yaz: lamba kaç lükste sönmeye başladı? Geri al.',
      'LDR ile R1’in yerini değiştir; davranışın nasıl tersine döndüğünü gözle.',
    ],
    expected: [
      B,
      ['A0 gerilimi (5 lx)', V(ldrA0(5)), '1,82 V'],
      ['Seri monitörde Isik (5 lx)', String(adc(ldrA0(5))), '373'],
      ['Seri monitörde Parlaklik (5 lx)', String(map(adc(ldrA0(5)), 0, 800, 255, 0)), '137'],
      ['Ortalama LED akımı (5 lx)', mA((pinLed('beyaz') * 137) / 255, 2), '4,27 mA'],
      ['Seri monitörde Parlaklik (20 lx)', String(map(adc(ldrA0(20)), 0, 800, 255, 0)), '48'],
      ['LED’in söndüğü ışık', `${n(ldrLux((10000 * (1023 - 800)) / 800), 1)} lx`, '50 lx'],
    ],
    errors: [
      'LED’i D13’e bağlamak → D13’te PWM yoktur, lamba yalnız yanık ya da sönük olur → ~ işaretli pin (9) kullan.',
      'LDR ile R1 yer değiştirmiş → gündüz yanar, gece söner → LDR’yi 5 V tarafına al ya da map() çıkışını ters çevir.',
      'Lambanın ışığı LDR’ye vuruyor → lamba parladıkça “aydınlık” okunur, ışık titrer → LDR’yi lambadan perdele.',
      'isik 800’ü geçince map() eksi sayı üretir → koşul kaldırılırsa analogWrite taşar, gündüz lamba parlar → if (isik < 800) koşulunu ya da constrain() kullan.',
    ],
    questions: [
      '0 lx’te parlaklik neden 255 değil 252 civarındadır?',
      'LED’in sönme noktasını 20 lx’e çekmek için koddaki 800 yerine kaç yazarsın?',
      'Parlaklik 137 iken LED zamanın yüzde kaçında yanıktır?',
      'Göz parlaklığı doğrusal algılamaz; 255’ten 128’e inince ışık gözüne yarı yarıya mı azalmış görünür?',
    ],
    answers: [
      'LDR tam karanlıkta sonsuz değil yaklaşık 1 MΩ’dur; A0’da ≈ 0,05 V kalır, isik ≈ 10 okunur ve map() 252 üretir.',
      `20 lx’te isik = ${adc(ldrA0(20))}; 800 yerine ${adc(ldrA0(20))} yazılırsa lamba 20 lx’te söner.`,
      `137/255 = ${pct(137 / 255, 0)}.`,
      'Hayır, gözün tepkisi logaritmiğe yakındır; yarı güç gözüne ≈ %70–75 parlaklık gibi gelir. Doğal bir geçiş için kareli bir dönüşüm (gama düzeltmesi) kullanılır.',
    ],
    extend: [
      'PIR ekle: karanlıkta yalnız biri varken yansın.',
      'Beyaz LED yerine NeoPixel halka kullan, karanlıkta turuncu, alacakaranlıkta beyaz yak.',
      'Son on okumanın ortalamasını alarak ışığın yumuşak değişmesini sağla.',
    ],
  },

  'Kapı zili (buton + melodi)': {
    aim: 'Butona basınca “ding-dong” çalan ve kaç kez basıldığını sayan bir zil yapmak; iki notanın frekansını, toplam süreyi ve basılı tutmanın neden zili tekrarlatmadığını incelemek.',
    theory: [
      'Ses titreşimdir; frekans saniyedeki titreşim sayısıdır. Yüksek frekans tiz, düşük frekans pes duyulur.',
      'Notalar matematikseldir: la (A4) 440 Hz alınır, her yarım seste frekans 2^(1/12) ≈ 1,0595 katına çıkar. Sol (G5) bundan 10 yarım ses yukarıda 784 Hz, mi (E5) 7 yarım ses yukarıda 659 Hz’tir.',
      'tone(pin, f) pini saniyede f kez HIGH–LOW yaparak buzzer’ı titreştirir.',
      'Buton INPUT_PULLUP ile bağlıdır: basılı değilken HIGH, basılıyken LOW okunur.',
      'Zilin sonundaki while döngüsü buton bırakılana kadar bekler; bu yüzden basılı tutmak zili bir kez çaldırır.',
    ],
    procedure: [
      'Projeyi çalıştır, butona tıkla: iki notayı duy ve seri monitördeki sayacı gör.',
      'Zil çalarken buzzer’ı seçip Canlı Ölçümler’den iki frekansı oku.',
      'LED’e tıkla; zil boyunca akımını ve yanık kalma süresini kaydet.',
      'Osiloskobu D8–GND arasına bağla; ilk notanın bir periyodunu ölç, 1/T ile frekansı bul.',
      'Butonun Özellikler’inde “Basılı tut”u aç: 3 saniye basılı kalınca zil kaç kez çaldı?',
      'Kodda 784 ile 659’u yer değiştir: “dong-ding” kulağa nasıl geliyor?',
      'Üçüncü bir nota ekle: tone(BUZZER, 523); delay(400); ve toplam süreyi hesapla.',
    ],
    expected: [
      B,
      ['Birinci notanın frekansı', `${n(nota(79), 0)} Hz`, '784 Hz'],
      ['İkinci notanın frekansı', `${n(nota(76), 0)} Hz`, '659 Hz'],
      ['Zilin toplam süresi', s(0.3 + 0.4), '0,70 s'],
      ['LED akımı (zil çalarken)', mA(pinLed('sari')), '12,1 mA'],
      ['Buton 3 s basılı tutulunca', 'zil bir kez çalar', 'zil bir kez çalar'],
    ],
    errors: [
      'Buzzer’ı 5 V’a doğrudan bağlamak → pasif buzzer yalnız “tık” der, melodi çalmaz → + ucunu D8’e bağla, tone() ile sür.',
      'noTone() unutulmuş → zil bittikten sonra ikinci nota sürer → melodinin sonunda noTone(BUZZER) çağır.',
      'while döngüsü silinmiş → basılı tutunca zil durmadan çalar → buton bırakılana kadar bekle.',
      'Buton çapraz değil aynı taraftaki iki bacağından bağlanmış → zil sürekli çalar → tuş anahtarın çapraz bacaklarını kullan.',
    ],
    questions: [
      '784 Hz’lik notanın bir periyodu kaç milisaniyedir?',
      'İki notanın oranı kaçtır, kulakta neden uyumlu duyulur?',
      'Zil çalarken Uno başka iş yapabilir mi? Neden?',
      'Buton tırtıklanması (sıçrama) bu kodda neden sayacı fazla artırmaz?',
    ],
    answers: [
      `T = 1/784 = ${n(1000 / 784, 2)} ms.`,
      `784/659 = ${n(784 / 659, 2)} ≈ 6/5; bu oran küçük üçlü aralığıdır ve “ding-dong” sesinin tanıdık gelmesini sağlar.`,
      'Yapamaz: delay(300) ve delay(400) sırasında program bekler. Ses tone() sayesinde sürer ama buton ya da sensör okunmaz.',
      'İlk temasta zil başlar ve 0,7 s boyunca buton okunmaz; birkaç ms’lik sıçrama bu arada biter. Bırakma da 10 ms’de bir denetlenir.',
    ],
    extend: [
      'İki buton ekle: ön kapı “ding-dong”, arka kapı tek nota çalsın.',
      'Gece kipi: A0’a bir LDR bağla, karanlıkta yalnız LED yansın, ses çalmasın.',
      'nRF24 ya da Bluetooth modülüyle zili başka odadaki karta taşı.',
    ],
  },

  'Su deposu seviye göstergesi': {
    aim: 'Su seviye sensörünün analog çıkışını üç LED’lik bir çubuğa ve taşma uyarısına dönüştürmek; sensörün doğrusal olmadığını görüp eşikleri milimetreye çevirmek.',
    theory: [
      'Sensörün üstünde yan yana bakır yollar vardır. Su, az da olsa iletken olduğundan yolları birbirine bağlar; ıslanan boy arttıkça S çıkışının gerilimi yükselir.',
      'Çıkış derinlikle doğru orantılı değildir: başta hızlı, sonra yavaş artar. Uygulamadaki model V = 5 V × (0,02 + 0,68·√(h/40 mm)) bağıntısını kullanır.',
      'Kod üç eşik koyar: 150 yeşil, 400 sarı, 600 kırmızı. LED’ler çubuk gibi dolar; üst eşik geçilince alttakiler yanık kalır.',
      'Eşiğin kaç milimetreye denk geldiği bağıntının tersinden bulunur: h = 40 mm × ((N/1023 − 0,02)/0,68)².',
      'Sürekli akım bakır yolları elektrolizle aşındırır; uzun ömür için sensör yalnız ölçüm anında beslenir.',
    ],
    procedure: [
      'Projeyi çalıştır (15 mm). A0 gerilimini voltmetreyle ölç, seri monitördeki Seviye değerini yaz.',
      'Yanan LED’leri ve yeşil LED’in akımını kaydet.',
      '“Batma derinliği”ni 0’dan 40 mm’ye 5’er mm artırıp Seviye değerlerini tabloya geçir; grafiğini çiz.',
      'Derinliği birer mm artırarak sarı ve kırmızı LED’lerin yandığı ilk değerleri bul.',
      'Kırmızı LED yandığında buzzer’ı dinle; bip aralığını koddaki delay(300) ile karşılaştır.',
      'Taşma uyarısının 35 mm’de başlaması için gereken eşiği hesapla ve kodda değiştirip dene.',
    ],
    expected: [
      B,
      ['Sensör gerilimi (15 mm)', V(su(15)), '2,18 V'],
      ['Seri monitörde Seviye (15 mm)', String(adc(su(15))), '446'],
      ['Sarı LED’in yandığı derinlik', `${n(suDerinlik(400), 1)} mm`, '12 mm'],
      ['Taşma uyarısının başladığı derinlik', `${n(suDerinlik(600), 1)} mm`, '28 mm'],
      ['Yeşil LED akımı', mA(pinLed('yesil')), '11,5 mA'],
    ],
    errors: [
      'S ucu ile + ucunun yer değiştirmesi → Seviye hep 1023, depo boşken bile taşma uyarısı → S’yi A0’a, + ucunu 5 V’a bağla.',
      'Eşikleri doğru orantıyla hesaplamak → 20 mm’de yarım denilen depo aslında çok daha dolu ya da boş çıkar → önce birkaç derinlikte ölçüp eşikleri ölçümden seç.',
      'Sensörü üst çizgisine, elektronik kısmına kadar batırmak → kısa devre ve paslanma → yalnız çizgili bölümü suya sok.',
      'Sensörü sürekli beslemek → haftalar içinde bakır yollar aşınır, okuma düşer → VCC’yi bir dijital pinden ver, yalnız ölçerken HIGH yap.',
    ],
    questions: [
      '35 mm’lik derinlik için Seviye değeri kaç olur?',
      'Yeşil LED’in eşiği (150) kaç milimetreye denk gelir? Bu bir sorun mu?',
      'Aynı depoda yağmur suyu yerine saf su olsaydı sensör ne okurdu?',
      'Su dalgalanınca LED eşik çevresinde yanıp söner. Yazılımla nasıl önlersin?',
      'Büyük bir depoda (2 m) hangi sensör daha uygundur?',
    ],
    answers: [
      `V = 5 × (0,02 + 0,68 × √(35/40)) = ${V(su(35))} → N = ${adc(su(35))}.`,
      `h = ${n(suDerinlik(150), 1)} mm: yeşil LED sensör ıslanır ıslanmaz yanar; “depo boşalıyor” uyarısı için eşik yükseltilmelidir.`,
      'Saf su neredeyse yalıtkandır; sensör derin suda bile düşük okur. Ölçüm suyun iletkenliğine bağlı olduğundan kalibrasyon kullanılan suyla yapılır.',
      'Birkaç okumanın ortalaması alınır ve histerezis konur: ör. sarı 400’de yanar, 370’in altında söner.',
      'Suya değmeden, kapaktan aşağı bakan ultrasonik HC-SR04 (ya da su geçirmez sürümü) ya da basınç sensörü.',
    ],
    extend: [
      'Röle modülü ve su pompası ekle: 150’nin altında doldur, 600’de dur.',
      'Üç LED yerine NeoPixel çubukla 8 kademeli gösterge yap.',
      'Seviyeyi milimetreye çeviren fonksiyonu yazıp LCD’de “mm” olarak göster.',
    ],
  },

  // ---------------------------------------------------------------- Lehim atölyesi
  'İlk eklemler (pertinaks)': {
    aim: 'Delikli pertinaksta beş direncin on bacağını lehimleyerek iyi eklemi tanımak; pedin ve bacağın erime noktasına ne kadar sürede ulaştığını ve lehim alaşımının bu süreyi nasıl değiştirdiğini görmek.',
    safety: [
      'Havya ucu 300 °C’nin üstündedir: yalnız sapından tut, işin bitince standına koy, kabloya değdirme.',
      'Lehim dumanı (reçine buharı) gözü ve boğazı tahriş eder; pencere aç ya da duman emici kullan, yüzünü eklemin üstüne eğme.',
      'Kurşunlu lehimden sonra ellerini yıka, çalışırken yemek yeme. Kesilen bacak uçları fırlar; koruyucu gözlük tak.',
    ],
    theory: [
      'Lehim, bakır ile parça bacağını birbirine bağlayan, düşük sıcaklıkta eriyen metal alaşımıdır. Sn63Pb37 (kurşunlu) 183 °C’de, SAC305 (kurşunsuz) ≈ 217 °C’de erir.',
      'Kural: önce iş parçası ısınır, sonra lehim verilir. Lehim ucun değil, ısınan pedin ve bacağın üstünde erimelidir; o zaman ikisine de yapışır (ıslatır).',
      'Ped, sıcaklığı uca üstel olarak yaklaşan bir cisim gibi ısınır: T = T_uç − (T_uç − 25)·e^(−t/τ). Pertinaks pedinde τ ≈ 2,2 s, ince bacakta τ ≈ 1,7 s.',
      'Buradan erime süresi t = τ · ln((T_uç − 25)/(T_uç − T_erime)) bulunur: uç ne kadar sıcak, alaşım ne kadar düşükte eriyorsa süre o kadar kısadır.',
      'İyi eklem parlak ve içbükeydir, volkan yamacına benzer. Top gibi duran lehim çoğu zaman yapışmamıştır (soğuk eklem).',
      'Flux (lehim telinin içindeki reçine) metal yüzeyin oksidini temizler; uzun ısıtmada yanar ve lehim matlaşır.',
    ],
    procedure: [
      'Projeyi aç ve üst araç çubuğundan “Havya” kipine geç; Lehim istasyonu kartı açılır. Ayarın 330 °C, lehimin Sn63Pb37 olduğunu gör.',
      'R1’in bir bacağına basılı tut; “Ped” ve “Bacak” çubuklarını izle. İkisinin de erime çizgisini geçtiği anı saniye sayarak not et.',
      '“Tel ver” ile “Lehim” çubuğu iki çizginin arasına gelene kadar tel ver; önce teli, sonra havyayı çek. İncelemede “İyi eklem” yazmalı.',
      'Kalan dokuz bacağı aynı sırayla lehimle. “Kart:” özetinde on iyi eklem gör.',
      'Bir eklemde bilerek hata yap: 1 saniye dolmadan tel ver ve çek. Hangi ad çıktı? Yeniden ısıtıp düzelt.',
      'Lehimi SAC305 yapıp boş bir pedi ısıt; 217 °C’ye ulaşma süresini Sn63Pb37 ile karşılaştır.',
      'Multimetreyi Ω kademesinde R5’in iki bacağına bağla: lehim dirence bir şey katmış mı?',
    ],
    expected: [
      B,
      ['Kart özetindeki eklem sayısı', String(5 * 2), '10'],
      ['Pedin 183 °C’ye ulaşma süresi (uç 330 °C)', s(isinma(2.2, 183)), '1,61 s'],
      ['Bacağın 183 °C’ye ulaşma süresi (uç 330 °C)', s(isinma(1.7, 183)), '1,24 s'],
      ['Pedin 217 °C’ye ulaşma süresi (uç 330 °C)', s(isinma(2.2, 217)), '2,18 s'],
      ['R5’in direnci (multimetre, Ω kademesi)', '4,70 kΩ', '4,70 kΩ'],
    ],
    errors: [
      'Lehimi havya ucunda eritip ekleme taşımak → mat bir top oluşur, “Soğuk eklem” → pedi ve bacağı 1–2 s ısıt, teli eklemin öbür yanından ver.',
      'Tel vermeyi uzatmak → “Fazla lehim”, komşu delikte lehim varsa “Lehim köprüsü” → fazlasını fitille al.',
      'Havyayı lehim donmadan çekmek ya da parçayı oynatmak → eklem pürüzlü ve çatlak olur → lehim donana kadar 1–2 s kıpırdatma.',
      'Aynı eklemde uzun süre ısrar etmek → flux yanar, sonunda ped kalkar → 3–4 saniyede olmuyorsa bırak, soğusun, flux sür ve yeniden dene.',
      'Kirli, kararmış uç → ısı geçmez, süre uzar → ucu nemli süngerde ya da pirinç telde temizleyip kalayla.',
    ],
    questions: [
      'Ucu 330 °C yerine 380 °C yaparsan pedin 183 °C’ye ulaşma süresi kaç saniye olur?',
      'Neden önce teli, sonra havyayı çekeriz?',
      'Bacak pedden önce ısınıyor. Bu, telin nereye verileceği konusunda ne söyler?',
      'Kurşunsuz lehimle çalışırken neden uç sıcaklığı genellikle 350 °C dolayına çıkarılır?',
      'R1 ile R5’in yerleri karışmış olsa, lehimlemeden sonra nasıl anlarsın?',
    ],
    answers: [
      `t = 2,2 × ln((380 − 25)/(380 − 183)) = ${s(isinma(2.2, 183, 380))}. Kazanç 0,3 s’dir ama ped daha çabuk zarar görür.`,
      'Havya önce çekilirse lehim donar ve tel ekleme yapışık kalır; tel önce çekilince lehim hâlâ sıvıyken düzgün şeklini alır.',
      'En son ısınan pededir: tel pede yakın verilirse, eridiği an iki yüzeyin de yeterince sıcak olduğunu gösterir.',
      `Erime noktası 34 °C daha yüksektir; 330 °C’de süre ${s(isinma(2.2, 217))}’ye çıkar. 350 °C’de ${s(isinma(2.2, 217, 350))} olur, eklem yine kısa sürede biter.`,
      'Renk kodlarını okuyarak ya da multimetrenin Ω kademesiyle ölçerek: R1 220 Ω, R5 4,7 kΩ gösterir.',
    ],
    extend: [
      'Aynı kartın boş satırlarına bir LED ve buton ekleyip bacaklarını kablolarla birleştir, küçük bir devre yap.',
      'Uç tipini Konik (ince) yap; ısınma süresinin ne kadar uzadığını ölçüp nedenini yaz.',
      'Pompa ve fitille bir direnci sökmeyi dene; pedi kaldırmadan kaç denemede başardığını not et.',
    ],
  },

  'LED + direnç (şeritli pertinaks)': {
    aim: 'Şeritli pertinaksta pil, direnç ve LED’den oluşan ilk kalıcı devreyi lehimlemek; şeritlerin kablo yerine geçtiğini görmek, lehimsiz ve lehimli durumdaki akımı karşılaştırmak.',
    safety: [
      'Havya ucu 300 °C’nin üstündedir; standına koymadan elinden bırakma.',
      'Lehimlerken pil bağlı olmamalı: havya ucu iki şeridi birden değdirirse pil kısa devre olur. Gerçek kartta kabloları en son tak.',
    ],
    theory: [
      'Şeritli pertinaksın (stripboard) altında aynı harfli delikler boydan boya bakır şeritle bağlıdır: A3 ile A17 aynı noktadır, A3 ile B3 değildir.',
      'Devre üç şerit kullanır: A = pil +, E = R1 ile LED’in anodu, G = pil −. R1 A3–E3’tedir, LED E8–G8’dedir.',
      'Bacak delikte durmakla bağlanmaz; bakıra lehimlenmedikçe akım geçmez. Breadboarddan farkı budur.',
      'LED akımı: I = (V_pil − V_LED) / R1 = (5 − 1,9) / 470.',
      'Şeridin ısı kütlesi tek pedden büyüktür (τ ≈ 2,6 s): aynı havyayla biraz daha uzun ısıtmak gerekir.',
    ],
    procedure: [
      'Projeyi çalıştır: parçalar yerinde ama LED sönük. LED’e tıklayıp akımın sıfır olduğunu gör.',
      'Şeritlerin yönünü bul: hangi parçaların hangi harfli şeritte birleştiğini bir kâğıda çiz.',
      '“Havya” kipine geç; R1’in A3 ve E3 bacaklarını lehimle. İkisi için de ped çubuğunun erime çizgisini geçmesini bekle.',
      'LED’in E8 (uzun bacak, anot) ve G8 (kısa bacak, katot) bacaklarını, ardından A1 ve G1’deki pil kablolarını lehimle.',
      'Hangi eklemden sonra LED’in yandığına dikkat et. Neden daha önce yanmadı?',
      'LED akımını ve R1’in uç gerilimini oku; Ohm yasasıyla denetle.',
      '“Kart:” özetinde altı iyi eklem olduğunu doğrula; değilse inceleme yazısına göre düzelt.',
    ],
    expected: [
      B,
      ['LED akımı (lehimsiz)', mA(0), '0,0 mA'],
      ['Kart özetindeki eklem sayısı', String(2 + 2 + 2), '6'],
      ['LED akımı (lehimli)', mA(led(5, 'kirmizi', 470)), '6,7 mA'],
      ['R1’in uçlarındaki gerilim', V(5 - VF.kirmizi), '3,16 V'],
      ['Pedin 183 °C’ye ulaşma süresi (uç 330 °C)', s(isinma(2.6, 183)), '1,90 s'],
    ],
    errors: [
      'Direncin iki bacağını aynı şeride (A3–A7) takmak → direnç kısa devre olur, LED’e doğrudan pil gelir ve yanar → bacaklar farklı harflerde olmalı.',
      'LED’i ters lehimlemek → bütün eklemler iyi olduğu hâlde ışık yok → uzun bacak E şeridinde (R1 tarafı) olmalı; söküp çevir.',
      'Bir pil kablosunu lehimlemeyi unutmak → LED sönük, akım 0 → özetteki “lehimsiz” sayısına bak.',
      'Komşu iki şerit arasında ince lehim köprüsü → LED sönük ya da akım beklenenden büyük → fitille temizle, süreklilik kademesiyle denetle.',
    ],
    questions: [
      'LED ile R1’in yerleri değişse (LED A–E, R1 E–G) devre çalışır mı?',
      'Pil 9 V yapılırsa LED akımı ne olur? LED’e zarar verir mi?',
      'Aynı A şeridindeki boş deliklere ikinci bir LED ve direnç eklemek istersen hangi delikleri kullanırsın?',
      'Lehimli ölçüm neden (5 − 1,9)/470 = 6,6 mA’den biraz büyük çıktı?',
    ],
    answers: [
      'Çalışır: seri devrede sıra önemli değildir, aynı akım ikisinden de geçer. Yalnız LED’in yönü (anot + tarafta) korunmalıdır.',
      `I = (9 − 1,9)/470 = ${mA(led(9, 'kirmizi', 470))}; 20 mA’lik sınırın altındadır, LED daha parlak yanar.`,
      'Örneğin ikinci direnç A12–C12, ikinci LED C15–G15: C şeridi boştur ve yeni bağlantı noktası olur; A ve G ortak besleme hatlarıdır.',
      'LED’in 1,9 V’luk değeri 20 mA içindir; 6,7 mA’de ileri gerilim 1,84 V’a iner, dirence biraz daha çok gerilim kalır.',
    ],
    extend: [
      'A şeridine küçük bir anahtar ekleyip pili kesmeden LED’i kapat.',
      'C şeridini kullanarak ikinci (yeşil) LED’i kendi direnciyle paralel bağla.',
      'Aynı devreyi 330 Ω ile yap; akımı ve parlaklığı karşılaştır.',
    ],
  },

  'LED kiti (PCB)': {
    aim: 'Hazır baskı devre kartında (PCB) bir LED kitini beyaz baskıya bakarak lehimlemek; akımı, direncin ısısını ölçmek ve PCB’nin pertinaksa göre kolaylıklarını görmek.',
    safety: [
      'Pil kablolarını en son lehimle ve bağla; kart çalışırken lehim yapma.',
      'Havya ucu ve yeni lehimlenmiş bacaklar birkaç saniye sıcak kalır, dokunma.',
    ],
    theory: [
      'PCB’de bağlantılar fabrikada bakır yollarla çizilmiştir; senin işin parçaları yerine koyup lehimlemektir.',
      'Beyaz baskı (serigrafi) hangi parçanın nereye ve hangi yönde geleceğini gösterir: R1 direnç, D1 LED, + ve − pil pedleridir. LED simgesinde düz kenar katottur.',
      'Yeşil kaplama (lehim maskesi) bakırı örter; lehim yalnız açık pedlere tutunur. Bu yüzden köprü oluşması zorlaşır.',
      'Akım: I = (9 V − V_LED) / 470 Ω. Direncin ısısı P = I² · R; seçilen direncin anma gücünün (0,25 W) altında kalmalıdır.',
      'Lehim yönü önemli olmayan alçak parçayla başlanır (direnç), sonra yüksek ve yönlü parçaya geçilir (LED), en son kablolar.',
    ],
    procedure: [
      'Kartı incele: R1, D1, + ve − yazılarını bul. LED’in düz kenarının ve kısa bacağının hangi pede geldiğini denetle.',
      '“Havya” kipinde R1’in iki bacağını lehimle; ped çubuğunun pertinakstakinden farklı hızda ısındığına dikkat et.',
      'LED’in iki bacağını, ardından kırmızı ve siyah pil kablolarını lehimle.',
      'Altıncı eklemden sonra LED’in yandığını gör; akımını ve uç gerilimini oku.',
      'R1’e tıkla ve harcadığı gücü 0,25 W’lık anma değeriyle karşılaştır.',
      'Pilin gerilimini 12 V yap: akım ve R1’in gücü ne oldu? 9 V’a dön.',
      '“Kart:” özetindeki eklem adlarına bak; “Az lehim” ya da “Fazla lehim” varsa düzelt.',
    ],
    expected: [
      B,
      ['Kart özetindeki eklem sayısı', String(2 + 2 + 2), '6'],
      ['LED akımı', mA(led(9, 'kirmizi', 470)), '15,1 mA'],
      ['R1’in harcadığı güç', W((9 - VF.kirmizi) ** 2 / 470, 3), '0,108 W'],
      ['LED’in uçlarındaki gerilim', V(VF.kirmizi), '1,89 V'],
    ],
    errors: [
      'LED ters takılmış → altı eklem iyi, akım 0 → düz kenarı baskıdaki düz kenarla eşleştir; fitille söküp çevir.',
      'Pil kabloları + ve − pedlerinde ters → LED yanmaz (bu kitte zarar görmez) → kırmızı +, siyah −.',
      'Lehimi yalnız bacağa verip pedi ısıtmamak → “Soğuk eklem”, dokununca LED yanıp söner → ped + bacak birlikte ısıtılmalı.',
      'Bacakları karta dik değil yana yatık kesmek → bacak ucu komşu pede değer → lehimden sonra ekleme 1–2 mm kala kes.',
    ],
    questions: [
      '470 Ω yerine 220 Ω takılırsa LED akımı ve direncin gücü ne olur?',
      'Neden önce direnç, sonra LED lehimlenir?',
      'Çift taraflı PCB’de deliğin içi de metal kaplıdır. Bu, eklemi nasıl daha sağlam yapar?',
      'Bu kit 9 V’luk (≈ 500 mAh) pille yaklaşık kaç saat yanar?',
    ],
    answers: [
      `I = 7,1/220 = ${mA(led(9, 'kirmizi', 220))}, P = ${W(7.1 ** 2 / 220, 2)}: hem LED’in 20–30 mA’lik sınırı hem 0,25 W’lık direncin anma gücü zorlanır.`,
      'Alçak parça takılıyken kart ters çevrilince masaya dayanır ve düşmez; yüksek parça önce takılırsa alçaklar sallanır.',
      'Lehim deliğin içini de doldurur, bacağı iki yüzeyden ve boydan boya tutar; pedin kalkması da zorlaşır.',
      `500 mAh / 15,1 mA ≈ ${n(500 / 15.1, 0)} saat (pil boşaldıkça akım ve parlaklık azalır).`,
    ],
    extend: [
      'Kendi LED kartını “PCB tasarla” ekranında çiz: R1, LED ve iki pil pedi yerleştir, otomatik yönlendir.',
      'R1 yerine iki direnci paralel düşünüp aynı akımı verecek değerleri bul (ör. 2 × 1 kΩ).',
      'Yeşil LED takıp akımı yeniden hesapla ve ölç.',
    ],
  },

  '555 flaşör kiti (PCB)': {
    aim: 'NE555 zamanlayıcıyla LED yakıp söndüren kiti lehimlemek; yanıp sönme frekansını R2 ve C1 değerlerinden hesaplayıp ölçmek, C1’in dolup boşalmasını izlemek.',
    safety: [
      'Elektrolitik kondansatörü (C1) ters bağlama: ısınır, şişer ve patlayabilir. Gövdesindeki eksi şeridi − pedine gelmelidir.',
      'Lehimlemeyi pil bağlı değilken yap.',
    ],
    theory: [
      'NE555’in içindeki iki karşılaştırıcı, C1’in gerilimini beslemenin üçte biri ve üçte ikisiyle karşılaştırır. Böylece C1 3 V ile 6 V arasında dolup boşalır (9 V besleme için).',
      'C1 R1 + R2 üzerinden dolar, yalnız R2 üzerinden boşalır. Dolarken çıkış HIGH, boşalırken LOW’dur.',
      'Frekans f = 1,44 / ((R1 + 2·R2)·C1). R1 küçük, R2 büyük seçildiği için süreyi R2 belirler ve yanma–sönme süreleri neredeyse eşittir.',
      'LED akımı R3 ile sınırlanır: I = (V_çıkış − V_LED) / R3. Buradaki çıkış neredeyse 9 V’tur; gerçek NE555’te çıkış beslemeden 1–1,5 V düşük kaldığından akım birkaç mA az olur.',
      'Tümleşik devrenin 1. bacağı gövdedeki çentiğin ya da noktanın solundadır; ters takılırsa bozulur.',
    ],
    design: [
      D,
      ['R1', '1 kΩ', 'Deşarj transistörünün akımını sınırlar (9 V / 1 kΩ = 9 mA)'],
      ['R2', '47 kΩ', 'Frekansı belirler: ≈ 1,5 Hz için'],
      ['C1', '10 µF / 16 V', 'Tepe gerilimi 6 V; 16 V anma değeri güvenli'],
      ['R3', '470 Ω', '(9 − 2,2)/470 ≈ 14 mA: LED için uygun'],
    ],
    procedure: [
      'Kartta U1’in çentiğini, C1’in eksi şeridini ve LED’in düz kenarını beyaz baskıyla karşılaştır.',
      'Lehim sırası: R1, R2, R3 (alçak) → U1 → LED → C1 → pil kabloları. Tümleşiğin bacaklarını art arda değil, karşılıklı köşelerden lehimle.',
      'Özetten 20 iyi eklem say: 18 parça bacağı ve 2 kablo.',
      'LED yanıp sönmeye başlayınca 10 yanmanın süresini ölç, frekansı hesapla.',
      'Osiloskobun bir kanalını C1’in + ucuna, ötekini U1’in çıkışına bağla. Tepe ve dip gerilimlerini oku.',
      'LED yanarken akımını kaydet.',
      'R2’nin değerini Özellikler’den 100 kΩ yapıp frekansı yeniden hesapla ve ölç.',
    ],
    expected: [
      B,
      ['Kart özetindeki eklem sayısı', String(8 + 3 * 2 + 2 + 2 + 2), '20'],
      ['Yanıp sönme frekansı', `${n(f555(1e3, 47e3, 10e-6))} Hz`, '1,51 Hz'],
      ['C1’in tepe gerilimi', V((9 * 2) / 3), '5,94 V'],
      ['C1’in dip gerilimi', V(9 / 3), '3,04 V'],
      ['LED akımı (yanarken)', mA(led(9, 'yesil', 470)), '14,3 mA'],
    ],
    errors: [
      'U1 180° ters takılmış → LED yanmaz, 555 ısınır ve bozulur → lehimlemeden önce çentiği denetle, mümkünse soket kullan.',
      '4. bacak (RESET) soğuk eklem → LED kararsız yanıp söner, dokununca durur → bacağı yeniden ısıt; RESET + beslemeye bağlı olmalı.',
      'C1 yerine 100 µF takılmış → LED yaklaşık 3,3 s yanık, 3,3 s sönük kalır, devre bozuk sanılır → değeri gövdesinden oku.',
      '6 ile 7. bacaklar arasında köprü → R2 devreden çıkar, frekans yüzlerce hertze yükselir ve LED sürekli yanıyormuş gibi görünür → fitille temizle.',
    ],
    questions: [
      'f = 1,44/((R1 + 2·R2)·C1) ile frekansı hesapla ve ölçülen değerle farkını yüzde olarak bul.',
      'Yanma süresinin toplam periyoda oranı (doluluk) nedir?',
      'Saniyede 5 kez yanıp sönmesi için R2 kaç kΩ olmalı?',
      'Pil 6 V olursa frekans değişir mi? Neden?',
      'Elektrolitik kondansatörün ±%20 toleransı frekansı nasıl etkiler?',
    ],
    answers: [
      `f = 1,44/((1 + 94) kΩ × 10 µF) = ${n(f555(1e3, 47e3, 10e-6), 3)} Hz; ölçülen 1,51 Hz ile fark %1’in altındadır.`,
      `(R1 + R2)/(R1 + 2·R2) = 48/95 = ${pct(48 / 95, 1)}: neredeyse eşit yanma ve sönme.`,
      `R1 + 2·R2 = 1,44/(5 × 10 µF) = 28,8 kΩ → R2 = ${n((28.8 - 1) / 2, 1)} kΩ; hazır değer 15 kΩ seçilirse ${n(f555(1e3, 15e3, 10e-6), 1)} Hz olur.`,
      'Değişmez: eşikler beslemenin 1/3’ü ve 2/3’ü olduğundan C1’in dolma hızı da eşikler de aynı oranda küçülür. LED yalnız daha sönük yanar.',
      'Frekans C1 ile ters orantılıdır; ±%20’lik sapma frekansı yaklaşık 1,26–1,90 Hz arasına yayar. Kesin süre gerekiyorsa film kondansatör kullanılır.',
    ],
    extend: [
      'R2 yerine 100 kΩ potansiyometre + 4,7 kΩ koyup hızı ayarlanır yap.',
      'Çıkışa ikinci bir LED’i + besleme ile çıkış arasına bağla: iki LED sırayla yansın.',
      'C1’i 100 nF, LED’i buzzer yaparak ses üreten bir devreye dönüştür.',
    ],
  },

  'Transistörlü anahtar kiti (PCB)': {
    aim: 'Butonla sürülen NPN transistörlü anahtar kitini lehimlemek; küçük baz akımının büyük kolektör akımını nasıl yönettiğini ölçmek ve transistörün doymuş olup olmadığına karar vermek.',
    safety: ['Transistörün bacaklarını 3–4 saniyeden uzun ısıtma; her bacak arasında soğumasını bekle. Lehimlerken pil bağlı olmasın.'],
    theory: [
      'NPN transistörün üç bacağı vardır: baz (B), kolektör (C), emetör (E). Bazdan emetöre akan küçük akım, kolektörden emetöre akan büyük akımı yönetir: I_C = β·I_B (BC547’de β yaklaşık 200–400).',
      'Baz akımı: I_B = (9 V − 0,7 V) / R1. Baz–emetör arası ≈ 0,7 V’luk diyot gibi davranır.',
      'Kolektör akımını yük belirler: I_C = (9 V − V_LED − V_CE) / R2.',
      'Anahtar olarak kullanırken transistör doyuma sokulur: β·I_B, gereken I_C’den kat kat büyük seçilir. O zaman V_CE 0,05–0,2 V’a iner, transistörde neredeyse ısı oluşmaz.',
      'Buton bırakılınca baz akımı kesilir, kolektör akımı da durur: buton 0,8 mA taşır, LED 15 mA ile yanar.',
    ],
    design: [
      D,
      ['R1 (baz)', '10 kΩ', 'I_B ≈ 0,83 mA; 15 mA için gerekenin (15/200 = 0,075 mA) 11 katı: güvenli doyum'],
      ['R2 (LED)', '470 Ω', '(9 − 2,05)/470 ≈ 15 mA'],
      ['Q1', 'BC547', 'En çok 100 mA; buradaki 15 mA için yeterli'],
    ],
    procedure: [
      'Q1’in düz yüzünü beyaz baskıyla karşılaştır, bacak sırasını (C–B–E) not et.',
      'Sırayla R1, R2, buton, Q1 ve LED’i, en son pil kablolarını lehimle. Özetten 13 eklem say.',
      'Buton bırakıkken LED akımını, basılıyken LED ve R1 akımını oku.',
      'I_C / I_B oranını hesapla; BC547’nin β’sından neden küçük çıktığını düşün.',
      'Voltmetreyi Q1’in C–E uçlarına bağla; buton basılı ve bırakıkken gerilimi yaz.',
      'R1’i 1 MΩ yap ve butona bas: LED’e ve V_CE’ye ne oldu? Transistör hâlâ doyumda mı? R1’i 10 kΩ’a döndür.',
      'Q1’in harcadığı gücü iki durumda (R1 = 10 kΩ ve 1 MΩ) karşılaştır.',
    ],
    expected: [
      B,
      ['Kart özetindeki eklem sayısı', String(2 + 2 + 3 + 2 + 2 + 2), '13'],
      ['LED akımı (buton bırakık)', mA(0), '0,0 mA'],
      ['Baz akımı (buton basılı)', mA((9 - 0.7) / 10000, 2), '0,83 mA'],
      ['LED akımı (buton basılı)', mA((9 - VF.sari - 0.1) / 470), '14,7 mA'],
      ['V_CE (buton basılı)', 'doyumda, çok küçük', '53 mV'],
    ],
    errors: [
      'Q1’in C ve E bacakları ters → LED çok sönük yanar ya da hiç yanmaz → düz yüzü baskıya göre çevir.',
      'Bacaklar arası lehim köprüsü (C–B) → LED buton basılmadan da hafif yanar → fitille temizle; bacak aralığı 2,54 mm’dir.',
      'R1 ile R2 yer değiştirmiş → LED 0,7 mA ile zor yanar, baz 18 mA çeker → renk koduna bak (10 kΩ kahverengi–siyah–turuncu).',
      'Butonun yanlış iki bacağı kullanılmış → LED sürekli yanık → tuş anahtarı 90° çevir.',
    ],
    questions: [
      'Ölçülen I_C / I_B oranı kaçtır? β neden bundan büyük olduğu hâlde bu oran görülür?',
      'R1 = 1 MΩ iken I_B kaç µA olur ve β = 290 ile en çok hangi kolektör akımına izin verir?',
      'Bu devreyle 5 V’luk 70 mA’lik bir röleyi sürmek istersen R1’i en çok kaç kΩ yaparsın (β en az 200, 5 kat güvenlik)? Başka ne eklersin?',
      'Transistör doyumda iken harcadığı güç kaç mW’tır?',
    ],
    answers: [
      `14,7/0,83 ≈ ${n(14.7 / 0.83, 0)}. Kolektör akımını β değil R2 sınırlar; fazladan baz akımı transistörü doyumda tutar.`,
      `I_B = 8,3 V / 1 MΩ = ${n(8.3, 1)} µA; I_C en çok 290 × 8,3 µA = ${mA(290 * 8.3e-6)}. LED sönük yanar, transistör doyumda değildir.`,
      `Gereken I_B = 5 × 70/200 = 1,75 mA → R1 = (9 − 0,7)/1,75 mA ≈ ${n(8.3 / 1.75, 1)} kΩ (hazır değer 4,7 kΩ). Röle bobinine ters paralel diyot şarttır.`,
      `P ≈ V_CE·I_C + V_BE·I_B = 0,05 × 14,7 + 0,7 × 0,83 ≈ ${n(0.053 * 14.7 + 0.7 * 0.83, 1)} mW.`,
    ],
    extend: [
      'Butonun yerine LDR koy: karanlıkta ya da aydınlıkta yanan bir lamba yap.',
      'LED + R2 yerine 5 V röle modülü bağlayıp büyük bir yükü aç-kapat.',
      'Bazla + arasına 100 µF kondansatör ekleyip buton bırakılınca LED’in yavaş sönmesini sağla.',
    ],
  },

  'Arızalı kart: tamir et': {
    aim: 'Üç ayrı lehim arızası (soğuk eklem, lehim köprüsü, kalkmış ped) olan kartı ölçerek teşhis etmek ve her arızayı doğru araçla onarmak; onarım sırasının neden önemli olduğunu görmek.',
    safety: [
      'Onarımdan önce pili çıkar: köprülü kartta pil bağlıyken lehim yapmak kısa devreye yol açabilir.',
      'Fitil havya kadar ısınır; örgüyü elinle ucundan değil, makarasından tut.',
    ],
    theory: [
      'Kart “LED + direnç” devresidir: A şeridi pil +, E şeridi R1 ile LED anodu, G şeridi pil −. Sağlam kartta LED 6,7 mA ile yanar.',
      'Soğuk eklem (E8): lehim bacağa yapışmamıştır, akım geçmez. Çözüm: flux sürüp yeniden ısıtmak.',
      'Lehim köprüsü (E10–F10–G10): E ile G şeridini birleştirir; LED’in iki ucu kısa devre olur, akım LED’e uğramadan döner. Çözüm: fitil.',
      'Kalkmış ped (A3): bakır karttan ayrılmıştır, R1’in ucu A şeridinden kopuktur. Isıtmak düzeltmez; bacak bir jumper kabloyla şeridin sağlam bir deliğine bağlanır.',
      'Ped, aşırı ısı birikince kalkar: uç 450 °C iken 5–6 saniyelik basma yeterlidir. 330 °C’de bu süre 20 saniyeyi geçer.',
    ],
    procedure: [
      'Projeyi çalıştır; LED’in sönük, pil akımının 0 olduğunu gör. “Kart:” özetindeki sorunlu eklem sayısını yaz.',
      'Lehime dokunmadan ölçerek ara: pil bağlıyken A1–G1, A şeridi–R1’in üst ucu ve E–G arası gerilimlerini ölç; hangi noktada gerilim kayboluyor?',
      'Önce kalkmış pedi onar: R1’in A3’teki bacağından A5 deliğine bir kablo çek ve A5’i lehimle. Pil akımını oku. LED neden hâlâ sönük?',
      'Ölçtüğün akımı 5 V / 470 Ω ile karşılaştır: akım hangi yoldan geçiyor?',
      '“Fitil” aracıyla E10, F10 ve G10’daki fazla lehimi al. Özette köprü kalmamalı.',
      'E8’e “Flux” uygula, havyayla ısıt, gerekirse az tel ver; LED’in yandığını gör ve akımını kaydet.',
      'Her arıza için belirti – ölçüm – çözüm üçlüsünü tabloya yaz.',
    ],
    expected: [
      B,
      ['Kart özetindeki sorunlu eklem sayısı', String(1 + 2 + 1), '4'],
      ['LED akımı (arızalı)', mA(0), '0,0 mA'],
      ['Pil akımı (yalnız kalkmış ped onarılınca)', mA(5 / 470), '10,6 mA'],
      ['LED akımı (köprü temizlenip soğuk eklem ısıtılınca)', mA(led(5, 'kirmizi', 470)), '6,7 mA'],
      ['Pedin kalkma süresi (uç 450 °C)', s(kalkma(2.6)), '5,63 s'],
    ],
    errors: [
      'Kalkmış pede daha çok lehim yığmak → görüntü düzelir ama akım geçmez → jumper kabloyla şeridin sağlam yerine geç.',
      'Yalnız soğuk eklemi düzeltip bitti sanmak → LED yine sönük → her onarımdan sonra ölç; birden çok arıza birbirini gizleyebilir.',
      'Köprüyü pompayla alırken komşu iyi eklemi de boşaltmak → yeni bir “Lehimsiz” nokta oluşur → özet sayısını izle, boşalanı yeniden lehimle.',
      'Uç sıcaklığını yükseltip uzun basmak → onarırken yeni ped kalkar → 330 °C’de kal, kısa kısa ısıt.',
    ],
    questions: [
      'A3 onarılınca pil akımı neden 6,7 mA değil 10,6 mA oldu?',
      'Kart açıkken multimetreyle E–G arasında direnç ölçsen (pil sökülü) köprülü kartta ne okursun?',
      'Bu üç arızadan hangisi gözle en zor, hangisi ölçümle en kolay bulunur?',
      'Neden önce onarıp sonra ölçmek yerine önce ölçüp sonra onarmak daha doğrudur?',
      'Pedin kalkmaması için uç sıcaklığı ve süre konusunda iki kural yaz.',
    ],
    answers: [
      `Köprü LED’i kısa devre ettiği için devrede yalnız R1 kalır: 5/470 = ${mA(5 / 470)}. LED’in 1,9 V’luk düşümü ortadan kalkınca akım büyür.`,
      'Yaklaşık 0 Ω: E ve G şeritleri lehimle birleşiktir. Sağlam kartta LED yüzünden iki yönde farklı ve büyük değerler okunur.',
      'Soğuk eklem gözle zor seçilir (mat ve biraz topak). Köprü ölçümle en kolayıdır: iki komşu şerit arasında süreklilik kademesi bip verir.',
      'Ölçmeden yapılan onarım sağlam eklemlere gereksiz ısı verir, yeni arıza yaratır ve asıl nedeni belirsiz bırakır.',
      'Ucu 330–350 °C’de tut ve bir ekleme 3–4 saniyeden uzun basma; olmazsa bırak, soğut, flux sür ve yeniden dene.',
    ],
    extend: [
      'Sağlam kartta bilerek bir köprü ve bir soğuk eklem yap, arkadaşına teşhis ettir.',
      'Onarılmış kartın çalışma akımını, pil gerilimini 9 V yaparak yeniden sına.',
      'Tamir Atölyesi’ndeki bir cihazda aynı ölç–onar–ölç düzenini uygula.',
    ],
  },

  // ---------------------------------------------------------------- Güç elektroniği (2)
  'USB’den 12 V fan (XL6009 yükseltici)': {
    aim: 'USB’nin 5 V’unu XL6009 yükseltici (boost) ile 12 V’a çıkarıp fan çalıştırmak; gerilim yükselirken giriş akımının neden çıkış akımından büyük olduğunu ve verimi ölçmek.',
    theory: [
      'Yükseltici, bobinin enerji saklamasından yararlanır: anahtar kapalıyken bobin girişten enerji depolar, açılınca bu enerji giriş gerilimine eklenerek çıkışa akar.',
      'Enerji yoktan var olmaz: P_giriş = P_çıkış / η. Gerilim 2,4 katına çıkıyorsa giriş akımı en az 2,4 katıdır.',
      'Kaybı oluşturan başlıca parçalar Schottky diyot (≈ 0,45 V), bobinin direnci (≈ 0,1 Ω) ve çipin kendi akımıdır (≈ 4 mA).',
      'USB hattının da direnci vardır: akım arttıkça modülün girişindeki gerilim 5 V’un biraz altına iner.',
      'Panel voltmetre çıkışı gösterir ve kendisi de ≈ 16 mA çeker; toplam çıkış akımı fan + voltmetredir.',
    ],
    procedure: [
      'Projeyi çalıştır. Panel voltmetrede 12 V’u, fanda dönüşü gör; ampermetreden USB’den çekilen akımı yaz.',
      'Fana tıklayıp akımını, XL6009’a tıklayıp giriş ve çıkış akımlarını, verimini oku.',
      'Giriş ve çıkış güçlerini hesapla (V × I); farkı modülün ısısıdır.',
      '“Çıkış (trimpot)” ayarını 9 V yap: fan hızı, giriş akımı ve verim nasıl değişti?',
      'Ayarı 20 V’a çıkar: giriş akımı 1 A’i neden aşıyor? USB 2.0’ın 0,5 A sınırıyla karşılaştır ve 12 V’a dön.',
      'Ayarı 5 V yap ve çıkışa bak: fan neden çok yavaş? Yükseltici girişin altına inebilir mi?',
      'Osiloskobu çıkışa bağlayıp gerilimin düzgünlüğünü gözle.',
    ],
    expected: [
      B,
      ['Çıkış gerilimi (panel voltmetre)', V(12), '12,0 V'],
      ['Fan akımı', mA(fan(12), 0), '109 mA'],
      ['Girişten çekilen akım (ampermetre)', mA(boostIn(12, 0.1255, 4.95), 0), '326 mA'],
      ['Giriş akımı / çıkış akımı', n(12 / (4.95 * 0.94)), '2,58'],
      ['XL6009’un verimi', pct((12 * 0.1255) / (4.95 * boostIn(12, 0.1255, 4.95)), 1), '%94,1'],
    ],
    errors: [
      'Modülü trimpotu ayarlamadan yüke bağlamak → çıkış 20–30 V olabilir, fan yanar → önce yüksüz bağla, voltmetreyle 12 V’a ayarla.',
      'Bilgisayarın 0,5 A’lik USB 2.0 portundan büyük bir yük beslemek → gerilim çöker, port kapanır → giriş akımını P_çıkış/(5 V·η) ile hesapla.',
      'IN ile OUT uçlarını ters bağlamak → modül bozulur → karttaki IN+ / OUT+ yazılarını denetle.',
      'Yükselticiyle 5 V’tan 3,3 V elde etmeye çalışmak → çıkış giriş geriliminin altına inmez → düşürücü (buck) kullan.',
    ],
    questions: [
      'Giriş ve çıkış akımlarının oranı neden 12/5 = 2,4’ten büyük çıktı?',
      '2 A’lik bir USB adaptörle bu modülden 12 V’ta en çok kaç amper alınabilir (verim %90)?',
      'Gerçek modüllerde bu çalışma noktasında verim çoğu zaman %85–90’dır. Aradaki fark hangi kayıplardan gelir?',
      'Yükselticiyi kapatmadan çıkışını kısa devre etmek neden tehlikelidir?',
      'Bir power bank (10 000 mAh, 3,7 V hücre) bu fanı yaklaşık kaç saat çalıştırır?',
    ],
    answers: [
      'Kayıplar ve USB hattındaki düşüm yüzünden: 12/(4,95 × 0,94) ≈ 2,58. Kayıpsız dönüştürücüde oran tam V_çıkış/V_giriş olurdu.',
      `P_giriş = 10 W, P_çıkış = 9 W → I = 9/12 = ${A(0.75, 2)}.`,
      'Anahtarın açılıp kapanma anlarındaki kayıp, bobin çekirdeği kaybı ve kart yollarının direnci; model bunları küçük tutar.',
      'Bobin ve diyot üzerinden giriş doğrudan çıkışa bağlıdır; anahtar dursa bile kısa devre akımı akar, diyot ve USB kablosu ısınır.',
      `Enerji 37 Wh × 0,85 ≈ 31 Wh; girişten çekilen güç 1,6 W → ≈ ${n(31 / 1.6, 0)} saat.`,
    ],
    extend: [
      'Fan yerine 12 V LED şerit bağlayıp giriş akımını yeniden hesapla.',
      'USB yerine TP4056’lı tek hücreli pil kullan; pil 4,2 V’tan 3,2 V’a inerken giriş akımının nasıl arttığını çiz.',
      'Fanı MOSFET ile anahtarlayıp yalnız gerektiğinde çalıştır, boşta akımı ölç.',
    ],
  },

  'Sabit akım ve sabit gerilim (XL4015)': {
    aim: 'XL4015 düşürücünün iki çalışma biçimini (CV: sabit gerilim, CC: sabit akım) yük değiştirerek görmek; iki biçim arasındaki sınırı hesaplayıp ölçmek.',
    theory: [
      'CV (constant voltage) biçiminde modül çıkış gerilimini ayarda tutar, akımı yük belirler: I = V/R.',
      'Yük ayarlanan akım sınırından fazlasını isterse modül CC (constant current) biçimine geçer: akımı sınırda tutar, gerilimi düşürür: V = I_sınır × R.',
      'Geçiş direnci R_sınır = V_ayar / I_sınır’dır. Burada 5 V / 1,5 A = 3,33 Ω: bundan büyük yük CV’de, küçük yük CC’de çalışır.',
      'S1 kapanınca R2 (2,2 Ω), R1’e (10 Ω) paralel gelir: 10 ∥ 2,2 = 1,80 Ω. Bu, sınırın altındadır.',
      'Li-ion pil şarjı ve güç LED’leri akım sınırı ister; bu yüzden CC/CV modülleri bu işlerde kullanılır.',
    ],
    design: [
      D,
      ['Gerilim ayarı (CV)', '5,00 V', 'R1’e ≈ 0,5 A verir'],
      ['Akım sınırı (CC)', '1,50 A', 'Modülün 5 A’lik sınırının ve kaynağın gücünün altında'],
      ['R1 / R2 gücü', '5 W / 10 W', 'R1’de 2,5 W; R2’de CC sırasında ≈ 3,3 W harcanır'],
    ],
    procedure: [
      'Projeyi çalıştır (S1 açık). Voltmetre ve ampermetreyi oku; modülün Canlı Ölçümler’de “CV” yazdığını gör.',
      'S1’i kapat: akım ve gerilim ne oldu? Biçimin “CC” olduğunu doğrula.',
      'Ölçülen gerilimi 1,5 A × (10 ∥ 2,2) Ω ile hesapladığınla karşılaştır.',
      'S1 kapalıyken “Akım sınırı (CC trimpotu)”nu 0,5 A’den 3 A’e adım adım artır; her adımda gerilimi yaz ve V–I grafiğini çiz.',
      'Hangi akım sınırında modülün yeniden CV’ye döndüğünü bul; 5 V / 1,80 Ω ile karşılaştır.',
      'Gerilim ayarını 2 V yapıp S1’i açıp kapat: CC’ye geçiyor mu? Neden?',
      'Modülün verimini S1 açık ve kapalıyken oku.',
    ],
    expected: [
      B,
      ['Çıkış gerilimi (yalnız 10 Ω, CV)', V(5), '4,99 V'],
      ['Yük akımı (yalnız 10 Ω, CV)', A(5 / 10), '0,499 A'],
      ['Yük akımı (10 Ω ∥ 2,2 Ω, CC)', A(1.5, 2), '1,50 A'],
      ['Çıkış gerilimi (10 Ω ∥ 2,2 Ω, CC)', V(1.5 * par(10, 2.2)), '2,71 V'],
      ['Çıkış gerilimi (akım sınırı 3 A)', V(5), '4,94 V'],
    ],
    errors: [
      'CC trimpotunu en küçükte unutmak → yük bağlanınca gerilim 1 V’un altına iner, modül bozuk sanılır → akım sınırını yükün akımının üstüne ayarla.',
      'Akım sınırını yük bağlı değilken gerilimden anlamaya çalışmak → yüksüz çıkış hep 5 V’tur → çıkışa ampermetre bağlayıp ya da bilinen bir yükle ayarla.',
      'Li-ion pili yalnız CV ayarlı modülle şarj etmek → boş pile çok büyük akım gider → CC’yi hücrenin izin verdiği akıma ayarla.',
      'Küçük güçlü direnç (0,25 W) takmak → R2 birkaç saniyede yanar → P = V²/R ile hesaplayıp uygun güçte seç.',
    ],
    questions: [
      'S1 kapalıyken CV’de kalabilmesi için akım sınırı en az kaç amper olmalı?',
      'CC biçiminde R1 ve R2’nin akımları ayrı ayrı kaçtır?',
      'Akım sınırı 1,5 A iken çıkışı tel ile kısa devre edersen ne olur?',
      '3 A sınırında gerilim neden tam 5,00 V değil 4,94 V okunuyor?',
      '3 W’lık (3,2 V – 0,9 A) bir güç LED’i için iki trimpotu nasıl ayarlarsın?',
    ],
    answers: [
      `I = 5/1,80 = ${A(5 / par(10, 2.2), 2)}; sınır bunun üstünde olmalıdır.`,
      `Gerilim 2,71 V: R1’den ${A(2.71 / 10, 2)}, R2’den ${A(2.71 / 2.2, 2)}; toplam 1,50 A.`,
      'Modül akımı 1,5 A’de tutar, gerilim sıfıra yakın düşer; kaynak ve kablolar korunur. Bu yüzden CC, elektronik bir sigorta gibidir.',
      'Akım 2,7 A’e çıkınca ampermetrenin (0,01 Ω) ve bağlantıların direncinde ≈ 0,04–0,06 V düşer.',
      'CC’yi 0,9 A’e, CV’yi LED’in geriliminden biraz büyük (≈ 4 V) bir değere ayarlarsın; LED akımı sabit kalır.',
    ],
    extend: [
      'Yük yerine güç LED’i koyup sabit akım sürücüsü yap.',
      'CV 4,2 V, CC 1 A ayarıyla tek hücreli pili şarj et; TP4056 ile verimi karşılaştır.',
      'S1’i MOSFET ve Uno ile kapatıp CC–CV geçişini osiloskopta yakala.',
    ],
  },

  '24 V’tan 5 V düşürücü (MP1584)': {
    aim: 'Endüstriyel 24 V’luk kaynaktan küçük MP1584 modülüyle 5 V üretmek; giriş akımının neden çıkış akımından küçük olduğunu göstermek ve verimi iki giriş geriliminde karşılaştırmak.',
    theory: [
      'Düşürücü (buck) dönüştürücünün anahtarı D = V_çıkış / V_giriş oranında iletimde kalır: 24 V’tan 5 V için D ≈ %21, 12 V için ≈ %42.',
      'Güç korunumu: I_giriş = V_çıkış · I_çıkış / (V_giriş · η). Gerilim yaklaşık beşte bire inerken akım yaklaşık dört katına çıkar.',
      'Verim η, anahtarlama kaybı (gerilimle artar), Schottky diyotun düşümü (≈ 0,4 V, anahtarın kapalı kaldığı sürede) ve bobin direncinin toplamıyla belirlenir.',
      'Bu yüzden aynı yükte 12 V girişte verim 24 V’takinden yüksektir.',
      'Aynı işi 7805 yapsaydı (24 − 5) × 0,5 = 9,5 W ısı çıkardı; MP1584’te kayıp 0,4 W’ın altındadır.',
    ],
    procedure: [
      'Projeyi çalıştır; A_giriş, A_çıkış ve voltmetreyi oku.',
      'Giriş ve çıkış gücünü hesapla; verimi bul ve MP1584’ün Canlı Ölçümler’deki verimiyle karşılaştır.',
      'Kaynağı 12 V yap: A_giriş neden yaklaşık iki katına çıktı, A_çıkış neden aynı kaldı?',
      'Kaynağı 8 V, 6 V ve 5,5 V yap; çıkışın 5 V’tan ayrılmaya başladığı gerilimi bul.',
      'Kaynağı 24 V’a döndür. “Çıkış (trimpot)”u 3,3 V yap; R1’in akımını ve gücünü hesaplayıp ölç.',
      'Kaynağı 28 V’un biraz üstüne çıkar ve uygulamanın uyarısını oku, sonra 24 V’a dön.',
    ],
    expected: [
      B,
      ['Çıkış gerilimi (voltmetre)', V(5), '4,99 V'],
      ['Çıkış akımı (A_çıkış)', A(5 / 10), '0,499 A'],
      ['Giriş akımı (A_giriş, 24 V)', mA(buckGir(5, 0.5, 24, MP), 0), '117 mA'],
      ['MP1584’ün verimi (24 V)', pct(2.5 / (24 * buckGir(5, 0.5, 24, MP)), 1), '%88,7'],
      ['Giriş akımı (A_giriş, 12 V)', mA(buckGir(5, 0.5, 12, MP), 0), '226 mA'],
    ],
    errors: [
      'Modülü ayarlamadan 5 V’luk karta bağlamak → çıkış 12 V olabilir, kart yanar → önce yüksüz ölç, trimpotla 5 V’a getir.',
      'Arıza anında 30 V’u aşan bir hatta kullanmak → MP1584 (en çok 28 V) bozulur → girişe TVS diyot ya da daha yüksek gerilimli modül koy.',
      '3 A’e yakın sürekli çekmek → küçük kart soğutucusuz ısınır, çıkış düşer → 1–1,5 A’de kal ya da XL4015 seç.',
      'Uzun giriş kablosunda kondansatör kullanmamak → anahtarlama darbeleri gerilim sıçraması yapar → modülün girişine 47–100 µF ekle.',
    ],
    questions: [
      '24 V’ta anahtarın doluluk oranı kaçtır?',
      'Aynı yükü 7805 ile besleseydik giriş akımı ve ısı ne olurdu?',
      'Verim 12 V’ta %91,9, 24 V’ta %88,7. Farkın başlıca nedeni nedir?',
      '24 V – 2 A’lik bir kaynaktan bu modülle kuramsal olarak 5 V’ta kaç amper alınabilir? Gerçekte sınırı ne koyar?',
      'Modülün bobini neden bu kadar küçük olabiliyor?',
    ],
    answers: [
      `D = 5/24 = ${pct(5 / 24, 0)} (diyot düşümü hesaba katılırsa biraz daha büyük).`,
      `Giriş akımı ≈ ${A(0.505)}, ısı ≈ 19 × 0,5 = ${W(9.5, 1)}; TO-220 kılıf soğutucusuz bunu taşıyamaz.`,
      'Anahtar her açılıp kapanışta girişteki gerilimle orantılı enerji kaybeder; ayrıca 24 V’ta diyot zamanın daha büyük bölümünde iletir.',
      `P = 48 W × 0,88 = 42 W → ${n(42 / 5, 1)} A; ama modülün kendisi en çok 3 A verebilir, sürekli kullanımda 1,5–2 A gerçekçidir.`,
      'Yaklaşık 1,5 MHz’te anahtarladığı için her çevrimde az enerji saklaması yeter; frekans arttıkça bobin küçülür, anahtarlama kaybı büyür.',
    ],
    extend: [
      '5 V çıkışa Uno ve bir röle modülü bağla: 24 V’luk endüstriyel panoda çalışan bir kontrol kartı kur.',
      'Aynı kaynağa LM2596 modülünü de bağlayıp iki verimi karşılaştır.',
      'Yük direncini 10 Ω’dan 2,5 Ω’a indirip verim–akım eğrisini çiz.',
    ],
  },

  'IGBT ile 24 V lamba anahtarlama': {
    aim: 'Bir IGBT’yi kapı gerilimiyle sürerek 24 V’luk lambayı açıp kapatmak; 15 V zener ile kapının nasıl korunduğunu ve iletimdeki sabit gerilim düşümünü ölçmek.',
    theory: [
      'IGBT (yalıtılmış kapılı bipolar transistör), MOSFET gibi gerilimle sürülür, çıkışta bipolar transistör gibi davranır. Yüzlerce volt ve amper anahtarlayan kaynak makinesi, inverter ve indüksiyon ocaklarında kullanılır.',
      'Kapı eşiği ≈ 4,5 V’tur ama tam iletim için ≈ 15 V gerekir. Kapı oksidi ±20 V’u aşınca delinir.',
      'R1 (1 kΩ) ile DZ1 (15 V zener) kapıyı 24 V’tan korur: zener 15 V’ta sabitler, fazla gerilim R1’de kalır.',
      'R2 (10 kΩ) buton bırakılınca kapı yükünü boşaltır; yoksa IGBT açık kalabilir.',
      'İletimde C–E arasında akıma az bağlı ≈ 0,7–2 V’luk bir düşüm kalır: V_CE ≈ eklem gerilimi + I·R. Küçük gerilimde MOSFET, yüksek gerilimde IGBT daha verimlidir.',
    ],
    design: [
      D,
      ['DZ1', '15 V', 'Tam iletim için önerilen kapı gerilimi; 20 V sınırının altında'],
      ['R1', '1 kΩ', 'Zener akımı (24 − 15)/1 kΩ − 15/10 kΩ = 7,5 mA'],
      ['R2', '10 kΩ', 'Kapıyı boşaltır; bölücü olarak 24 × 10/11 = 21,8 V verir, zener bunu keser'],
      ['Lamba', '48 Ω, 12 W', '24 V’ta ≈ 0,5 A'],
    ],
    procedure: [
      'Projeyi çalıştır: buton bırakıkken lamba sönük. IGBT’ye tıklayıp V_CE ve V_GE değerlerini yaz.',
      'Butona basılı tut; lamba akımını ampermetreden, V_GE ve V_CE’yi IGBT’nin Canlı Ölçümler’inden oku.',
      'Zener’e tıkla ve akımını oku; R1 ve R2’nin değerlerinden hesapla.',
      'IGBT’nin harcadığı gücü hesapla: P = V_CE × I. Lambanın gücüyle karşılaştır.',
      'Butonu bırak, lambanın hemen söndüğünü gör. Sonra R2’yi silip yinele; gerçek devrede ne beklersin?',
      'DZ1’in bir kablosunu çıkar ve butona bas: V_GE kaç volt oldu, uygulama ne diye uyardı? Kabloyu geri tak.',
      'Kaynağı 12 V yap: V_GE kaç volt? IGBT hâlâ tam iletimde mi?',
    ],
    expected: [
      B,
      ['Kapı–emiter gerilimi (buton basılı)', V(15), '15,0 V'],
      ['Lamba akımı (buton basılı)', A((24 - 0.72) / 48), '0,485 A'],
      ['IGBT’nin V_CE gerilimi (iletimde)', V(0.8 + 1.5 * 0.02585 * Math.log(0.485 / 12) + 0.485 / (0.994 * (15 - 4.5))), '0,72 V'],
      ['Zener akımı (buton basılı)', mA((24 - 15) / 1000 - 15 / 10000, 2), '7,48 mA'],
      ['IGBT’nin V_CE gerilimi (buton bırakık)', V(24, 1), '24,0 V'],
    ],
    errors: [
      'Zener ters bağlanmış → V_GE 0,7 V’ta kalır, lamba hiç yanmaz → zenerin çizgili ucu (katot) kapı tarafında olmalı.',
      'Zener unutulmuş → V_GE 21,8 V’a çıkar, kapı oksidi delinir ve IGBT bir daha kapanmaz → her zaman kapı koruması koy.',
      'R2 unutulmuş → buton bırakıldığı hâlde lamba yanık kalır → kapı–emiter arasına 10 kΩ ekle.',
      'IGBT’yi Uno’nun 5 V’luk pininden sürmek → eşiğin hemen üstünde kalır, yük altında çok ısınır → kapı sürücüsü ya da 15 V’luk ara kat kullan.',
    ],
    questions: [
      'Bu lambada IGBT yerine IRLZ44N (R_on ≈ 22 mΩ) kullanılsaydı kayıp ne olurdu? IGBT neden burada iyi seçim değildir?',
      'IGBT’nin 600 V – 20 A’lik bir devrede kaybı kaç watt olur (V_CE ≈ 1,5 V)? Aynı akımda R_on = 0,2 Ω olan bir MOSFET’in kaybı?',
      'Buton basılıyken R1’de harcanan güç kaçtır? 0,25 W’lık direnç yeter mi?',
      'Kaynak 12 V olunca V_GE neden 15 V değil, 10,9 V olur?',
    ],
    answers: [
      `IGBT: 0,72 × 0,485 = ${W(0.72 * 0.485)}; MOSFET: 0,5² × 0,022 = ${n(0.25 * 0.022 * 1000, 1)} mW. Düşük gerilimde IGBT’nin eklem düşümü boşuna ısı üretir.`,
      'IGBT 1,5 × 20 = 30 W; MOSFET 20² × 0,2 = 80 W. Yüksek gerilimli MOSFET’lerin direnci büyük olduğundan burada IGBT kazanır.',
      `R1’de 9 V kalır: P = 9²/1000 = ${n(81, 0)} mW; 0,25 W’lık direnç yeterlidir.`,
      `Zener’in iletmesi için kapının 15 V’u aşması gerekir; 12 V’ta bölücü yalnız 12 × 10/11 = ${V((12 * 10) / 11, 1)} verir. Eşiğin üstünde olduğu için lamba yine yanar.`,
    ],
    extend: [
      'Buton yerine optokuplör ve Uno koy; kapı devresini 24 V’tan yalıtarak sür.',
      'Lambaya paralel bir bobinli yük (röle) ekle, sönümleme diyodunun gerekliliğini göster.',
      'Aynı lambayı IRLZ44N ile anahtarlayıp iki düşümü yan yana ölç.',
    ],
  },

  'Tristörlü aşırı gerilim koruması (crowbar)': {
    aim: 'Besleme gerilimi yaklaşık 16 V’u aşınca hattı kısa devre ederek yükü koruyan “crowbar” devresini kurmak; tetikleme gerilimini, korunan yükün gerilimini ve koruma sonrası sıfırlamayı incelemek.',
    safety: ['Gerçek devrede tetiklenme anında onlarca amper akar. Kaynakla crowbar arasında mutlaka sigorta ya da PTC bulunmalı; akü gibi güçlü kaynaklarda sigortasız deneme yapma.'],
    theory: [
      'Tristör (SCR) kapısına küçük bir akım verilince iletime geçen ve akım sürdükçe açık kalan yarı iletkendir. Kapatmak için akımını kesmek gerekir (tutma akımı burada ≈ 5 mA).',
      'Normalde zener (15 V) iletmez, kapı akımı sıfırdır. Gerilim V_Z + V_GK + R1·I ≈ 15 + 0,7 + 0,4 V’u geçince zener üzerinden kapıya akım gider ve SCR tetiklenir.',
      'Tetiklenen SCR hattı ≈ 1 V’a çeker. Adı buradan gelir: baraya atılan levye (crowbar) gibi kısa devre yapar.',
      'Kaynaktan akan büyük akım PTC’yi (kendini yenileyen sigorta) ısıtır; PTC’nin direnci ≈ 200 Ω’a çıkar ve akım onlarca miliampere iner.',
      'Gerilim normale dönse bile SCR açık kalır; besleme tamamen kesilip yeniden verilince devre sıfırlanır.',
    ],
    design: [
      D,
      ['DZ1', '15 V', 'Koruma eşiği = 15 + ≈ 1 V; 12 V’luk yükün dayanabileceği en yüksek değere göre'],
      ['R1', '470 Ω', 'Zener ve kapı akımını sınırlar'],
      ['R2', '1 kΩ', 'Kapıyı katoda bağlar; gürültüyle yanlış tetiklenmeyi önler'],
      ['F1 (PTC)', '0,5 A tutma', 'Fanın 0,11 A’inin üstünde; ≈ 1 A’de atar'],
    ],
    procedure: [
      'Projeyi çalıştır (12 V). Voltmetreyi ve fanın akımını oku; F1’deki gerilim düşümünü hesapla.',
      'Kaynağın gerilimini 14 V’tan başlayıp 0,1 V’luk adımlarla artır. “Q1 tetiklendi” iletisinin çıktığı değeri kaydet.',
      'Tetiklendikten sonra fanın gerilimini, kaynağın akımını ve F1’in durumunu yaz.',
      'Kaynağı 12 V’a indir: fan neden geri çalışmıyor?',
      'Kaynağı 0 V yapıp yeniden 12 V’a çıkar: hangi iki parça sıfırlandı?',
      'Kaynağı sıfırla, DZ1’i 12 V yap ve gerilimi 12 V’tan yeniden artır: yeni eşik kaç volt? Eşik çalışma gerilimine çok yakın seçilirse günlük kullanımda ne olur?',
    ],
    expected: [
      B,
      ['Fan gerilimi (12 V besleme)', V(12 - 0.6 * fan(12)), '11,9 V'],
      ['Tetiklenmenin olduğu kaynak gerilimi', V(15 + 0.7 + 470 * (0.7e-3 + 0.2e-3), 1), '16,0 V'],
      ['Fan gerilimi (tetiklendikten sonra)', 'yaklaşık 1 V’un altına iner', '0,85 V'],
      ['Kaynak akımı (PTC attıktan sonra)', mA((16 - 0.9) / 200), '75,7 mA'],
      ['Fan gerilimi (kaynak yeniden 12 V, sıfırlamadan)', 'düşük kalır, SCR açık', '0,84 V'],
    ],
    errors: [
      'PTC/sigorta kullanmamak → tetiklenince kaynak ya da kablo yanar → crowbar daima akımı kesen bir elemanla birlikte kullanılır.',
      'Zener ters bağlanmış → 12 V’ta bile (0,7 V’un üstünde) hemen tetiklenir, fan hiç çalışmaz → katot + hatta olmalı.',
      'R2 unutulmuş → motorun gürültüsüyle durup dururken tetiklenir → kapı–katot arasına 1 kΩ koy.',
      'Koruma attıktan sonra yalnız gerilimi düşürmek → devre bozuk sanılır → beslemeyi tamamen kes, birkaç saniye bekle, yeniden ver.',
    ],
    questions: [
      'Zener 15 V olduğu hâlde devre neden 16 V’ta tetikleniyor?',
      'Tetiklenme anında PTC atmadan önce akım yaklaşık kaç amperdir (PTC 0,6 Ω, hat 0,01 Ω)?',
      '12 V’a dönüldüğünde SCR’nin akımı kaç mA’dir ve neden kapanmaz?',
      'Bu işi yalnız TVS diyotla yapmak ile crowbar arasında ne fark vardır?',
      'Koruma eşiğini 13,5 V’a çekmek için hangi parçayı değiştirirsin?',
    ],
    answers: [
      'Kapının iletmesi için zenerin ardından ≈ 0,7 V’luk kapı–katot gerilimi ve R1’de ≈ 0,4 V düşümü de gerekir: 15 + 0,7 + 0,4 ≈ 16 V.',
      `(16 − 1)/0,61 ≈ ${n(15 / 0.61, 0)} A: çok kısa sürse de kablo ve lehimler buna dayanmalıdır.`,
      `(12 − 0,9)/200 ≈ ${n((11.1 / 200) * 1000, 0)} mA; 5 mA’lik tutma akımının çok üstünde olduğundan SCR iletimde kalır.`,
      'TVS gerilimi keser ama kesmeyi sürdürdükçe enerjiyi kendisi yutar, uzun süreli arızada yanar. Crowbar hattı 1 V’a indirip akımı sigortaya kestirir, uzun arızada da yükü korur.',
      `Zeneri: V_Z = 13,5 − 1,1 ≈ ${n(12.4, 1)} V → 12 V’luk zener seçilir, eşik ≈ 13,1 V olur.`,
    ],
    extend: [
      'SCR’ye seri LED ekleyemezsin ama F1’e paralel LED + 1 kΩ koyarak “koruma attı” göstergesi yap.',
      'PTC yerine cam sigorta kullanıp iki çözümün sıfırlanma farkını karşılaştır.',
      'Zener yerine TL431 ve bölücüyle ayarlanabilir eşik kur.',
    ],
  },

  // ---------------------------------------------------------------- Lehim atölyesi (2)
  'Kapı zili kartı (şeritli pertinaks)': {
    aim: 'Buton, buzzer ve gösterge LED’inden oluşan pilli zili şeritli pertinaksta lehimlemek; paralel iki kolun akımlarını ölçüp toplamını pil akımıyla karşılaştırmak.',
    safety: [
      'Havya ucu 300 °C’nin üstündedir; plastik gövdeli buton ve buzzer’a değdirme, gövde erir.',
      'Pil klipsini en son tak; lehimlerken kartta gerilim olmasın.',
    ],
    theory: [
      'Şeritli pertinaksta her harf bir bakır şerittir. Bu kartta B = pil +, F = butondan sonraki hat, H = pil −, J = LED’in anodudur.',
      'Buton B ile F arasındadır: basılınca F şeridi 9 V olur. Buzzer (F12–H12) ve R1 + LED kolu (F15–J15, J17–H17) birbirine paraleldir.',
      'Buradaki aktif buzzer gerilim verilince kendisi öter; ≈ 200 Ω gibi davranır: I ≈ 9 V / 200 Ω = 45 mA.',
      'LED kolu: I = (9 V − V_LED) / R1. Paralel kollarda gerilim aynı, akımlar toplanır.',
      '9 V’luk pilin iç direnci (≈ 1,5 Ω) yüzünden akım çekilirken uç gerilimi biraz düşer.',
    ],
    procedure: [
      'Kartı incele; dört parçanın hangi şeritlere bastığını tabloya yaz: buton B–F, buzzer F–H, R1 F–J, LED J–H.',
      '“Havya” kipinde önce R1’i, sonra LED’i lehimle. LED’in uzun bacağının J, kısa bacağının H şeridinde olduğunu denetle.',
      'Butonu ve buzzer’ı lehimle; her bacakta 3 saniyeden kısa kal, plastik gövdeleri ısıtma.',
      'Pil kablolarını B1 ve H1’e lehimle. “Kart:” özetinde on iyi eklem gör.',
      'Butona bas: ses ve ışık birlikte gelmeli. Yalnız biri geliyorsa hangi şeritteki eklemi denetleyeceğine karar ver.',
      'Buton basılıyken buzzer, LED ve pil akımlarını oku; Kirchhoff akım yasasını sına.',
      'Pile tıkla: basılıyken uç gerilimi kaç volta indi?',
    ],
    expected: [
      B,
      ['Kart özetindeki eklem sayısı', String(4 * 2 + 2), '10'],
      ['Pil akımı (buton bırakık)', mA(0), '0,0 mA'],
      ['Buzzer akımı (buton basılı)', mA(9 / 200), '44,6 mA'],
      ['LED akımı (buton basılı)', mA(led(9, 'yesil', 1000)), '6,8 mA'],
      ['Pil akımı (buton basılı)', mA(9 / 200 + led(9, 'yesil', 1000)), '51,4 mA'],
    ],
    errors: [
      'Butonu şeritler boyunca (B6–B10) takmak → iki bacak aynı şeritte kalır, B ile F hiç birleşmez, zil çalmaz → butonu şeritlere dik (B–F) tak.',
      'Buzzer ters takılmış → LED yanar, ses çıkmaz → + işaretli bacak F şeridinde olmalı.',
      'LED’in J17 bacağı soğuk eklem → zil çalar ama ışık yok → iki kol paralel olduğundan ses kesilmez; o eklemi yeniden ısıt.',
      'B ile F şeritleri arasında kesinti olmayan bir köprü → zil sürekli çalar → butonun altındaki lehim taşmasını fitille temizle.',
    ],
    questions: [
      'LED kolu koparsa buzzer’ın akımı değişir mi? Neden?',
      'Pil 500 mAh ise zil toplam kaç saat çalabilir? Günde 20 kez 2 saniye basılırsa pil ne kadar dayanır?',
      'Buzzer aktif değil pasif olsaydı bu kartta ne duyardın?',
      'Hesaplanan toplam akım ölçülenden neden biraz büyüktür?',
    ],
    answers: [
      'Neredeyse değişmez: paralel kolların gerilimi pilinkidir. Yalnız pil iç direncindeki düşüm biraz azaldığından binde birkaç artar.',
      `500/51,4 ≈ ${n(500 / 51.4, 1)} saat sürekli. Günde 40 s ≈ 0,57 mAh eder; kuramsal ömür ≈ ${n(500 / 0.571 / 365, 1)} yıl, pratikte pilin raf ömrü belirler.`,
      'Yalnız basınca ve bırakınca birer “tık”; pasif buzzer sabit gerilimle değil kare dalgayla öter.',
      'Hesapta pil tam 9 V alındı; 51 mA’de iç dirençte 1,5 × 0,051 = 0,08 V düşer ve bütün akımlar yaklaşık %1 küçülür.',
    ],
    extend: [
      'Karta ikinci bir buton (arka kapı) ekleyip B–F arasına paralel bağla.',
      'Buzzer’a paralel 100 µF kondansatör koy; bırakınca sesin nasıl uzadığını dinle.',
      '555 ile iki tonlu bir zil kur ve aynı kartın boş şeritlerine lehimle.',
    ],
  },

  'Karanlık sensörü kartı (şeritli pertinaks)': {
    aim: 'LDR ve BC547 ile karanlıkta LED yakan devreyi, iki tel köprü kullanarak şeritli pertinaksta kurmak; devrenin hangi ışıkta konum değiştirdiğini ölçüp hesapla karşılaştırmak.',
    safety: ['Transistörü 3–4 saniyeden uzun ısıtma; üç bacağı arka arkaya değil, aralarda soğutarak lehimle.'],
    theory: [
      'LDR (ışığa bağlı direnç) aydınlıkta küçük, karanlıkta büyük dirençlidir: 300 lx’te ≈ 660 Ω, karanlıkta ≈ 1 MΩ.',
      'R1 (10 kΩ) ile LDR bir gerilim bölücüdür: baz gerilimi V_B = 9 V × R_LDR / (R1 + R_LDR).',
      'BC547’nin bazı ≈ 0,6–0,7 V’a ulaşınca kolektör akımı başlar. Aydınlıkta V_B bunun altındadır, LED söner; kararınca V_B yükselir, LED yanar.',
      'V_B 0,7 V dolayında kalır, daha fazla yükselmez: baz–emetör eklemi diyot gibi tutar, R1’in akımı artık baza akar.',
      'Kartta E (−), F (baz), G (kolektör), I (LED anodu), J (+) şeritleri vardır. D–E ve J–M arasındaki tel köprüler iki şeridi aynı nokta yapar.',
    ],
    design: [
      D,
      ['R1', '10 kΩ', 'Eşik ışığını belirler: büyürse LED daha karanlıkta yanar'],
      ['R2', '470 Ω', '(9 − 1,9)/470 ≈ 15 mA'],
      ['Q1', 'BC547', 'I_B = 8,3 V / 10 kΩ = 0,83 mA → 15 mA için derin doyum'],
    ],
    procedure: [
      'Şerit haritasını çıkar: hangi harfte hangi bacaklar birleşiyor? D ve M şeritlerinin tek başına neye yaradığını yaz.',
      'Önce iki tel köprüyü (D8–E8, J17–M17), sonra R1 ve R2’yi, ardından Q1, LDR ve LED’i lehimle.',
      'Pil kablolarını J1 (+) ve E1 (−) deliklerine lehimle; özetten 17 eklemi say.',
      'LDR’ye tıkla; “Ortam ışığı” 300 lx iken LDR’nin gerilimini ve LED akımını oku.',
      'Işığı 0 yap: LED akımını ve LDR uçlarındaki (baz) gerilimi yaz.',
      'Işığı 0’dan 10’ar lx, LED sönmeye yaklaşınca birer lx artır; LED akımının 1 mA’in altına indiği ilk değeri bul.',
      'D8–E8 köprüsünü sil ve LED’e bak: LDR’nin alt ucu boşta kalınca devre neden hep “karanlık” sanıyor?',
    ],
    expected: [
      B,
      ['Kart özetindeki eklem sayısı', String(2 + 2 + 3 + 2 + 2 + 4 + 2), '17'],
      ['LDR gerilimi (300 lx)', V((9 * ldr(300)) / (10000 + ldr(300)), 3), '0,556 V'],
      ['LED akımı (0 lx)', mA((9 - VF.kirmizi - 0.05) / 470), '15,0 mA'],
      ['Baz gerilimi (0 lx)', V(0.72), '0,73 V'],
      ['LED’in söndüğü ışık', `${n(ldrLux((10000 * 0.65) / (9 - 0.65)), 0)} lx`, '240 lx'],
    ],
    errors: [
      'D–E köprüsü unutulmuş → LED gündüz de yanar → LDR’nin D şeridindeki ucunu tel köprüyle E’ye (−) bağla.',
      'J–M köprüsü unutulmuş → LED hiç yanmaz, R2 beslemesiz kalır → J17 ile M17’yi birleştir.',
      'LDR ile R1 yer değiştirmiş → aydınlıkta yanan lamba olur → LDR baz ile − arasında kalmalı.',
      'Q1 180° ters (C ile E yer değiştirmiş) → LED sönük ya da zayıf yanar → düz yüzün yönünü denetle.',
      'LED’in ışığı LDR’ye geliyor → eşikte LED titrer → LDR’yi LED’den uzağa ya da siyah boruyla perdele.',
    ],
    questions: [
      'LED’in daha karanlıkta (≈ 50 lx) yanması için R1 kaç kΩ olmalı?',
      'Baz akımı ve LED akımından zorlanmış β’yı bul; transistör doyumda mı?',
      'LED neden bir anda değil, 190–240 lx arasında yavaş yavaş sönüyor?',
      'Kart aydınlıkta pilden ne kadar akım çeker? 500 mAh’lik pil kaç günde biter?',
      'Tel köprüler yerine şeritleri lehim taşırarak birleştirmek neden kötü bir alışkanlıktır?',
    ],
    answers: [
      `50 lx’te R_LDR = ${n(ldr(50) / 1000, 2)} kΩ. 0,65 V için R1 = R_LDR × (9 − 0,65)/0,65 ≈ ${n((ldr(50) * 8.35) / 0.65 / 1000, 0)} kΩ → 33 kΩ seçilir.`,
      `I_B = (9 − 0,73)/10 kΩ = ${mA(8.27e-4, 2)}; 15,0/0,83 ≈ ${n(15 / 0.827, 0)}. BC547’nin β’sı 200’den büyük olduğundan derin doyumdadır.`,
      'Baz gerilimi eşikten geçerken kolektör akımı üstel ama sürekli değişir; geri besleme olmadığı için keskin konum değişimi yoktur. Histerezis eklemek bunu çözer.',
      `Aydınlıkta akım R1 + LDR kolundan geçer: 9/10 660 = ${mA(9 / 10660, 2)} → 500/0,84 ≈ ${n(500 / 0.844 / 24, 0)} gün.`,
      'Komşu şeritler arasında istenmeyen yerde de birleşme olur, sökmesi zordur ve titreşimde çatlar; tel köprü görünür ve denetlenebilir.',
    ],
    extend: [
      'R1 yerine 100 kΩ potansiyometre + 4,7 kΩ koyup eşiği ayarlanır yap.',
      'İkinci bir BC547 ile Schmitt tetikleyici kurup titremeyi yok et.',
      'LED yerine röle ve diyot ekle; 12 V’luk bahçe lambasını otomatik aç.',
    ],
  },

  '7805 regülatör kartı (şeritli pertinaks)': {
    aim: '9 V’luk pilden 5 V üreten 7805’li besleme kartını kondansatörleriyle birlikte lehimlemek; çıkışın pil gerilimi düşerken ne kadar süre sabit kaldığını ölçmek.',
    safety: [
      'C2 elektrolitiktir: eksi şeridi − hattına gelmelidir, ters bağlanırsa şişer ve patlayabilir.',
      '7805’in metal sırtı GND’ye bağlıdır ve yük altında ısınır; yalıtımsız olarak + hatta değdirme.',
    ],
    theory: [
      '7805 üç bacaklı doğrusal regülatördür: GİRİŞ, GND, ÇIKIŞ. Girişi 7–25 V arasındayken çıkışını 5 V’ta sabit tutar.',
      'Çıkışı koruyabilmesi için girişin en az ≈ 2 V daha yüksek olması gerekir (düşme gerilimi). 9 V’luk pil 7 V’a inene kadar çıkış 5 V kalır.',
      'C1 (0,33 µF) girişteki, C2 (10 µF) çıkıştaki ani akım değişimlerini karşılar; bunlar olmadan 7805 yüksek frekansta kararsız çalışabilir.',
      'Akım bütçesi: pil akımı = LED akımı + regülatörün kendi akımı (≈ 5 mA).',
      'Isı P = (V_giriş − 5 V) × I_yük. Bu kartta çok küçüktür; yük arttıkça soğutucu gerekir.',
    ],
    design: [
      D,
      ['C1', '0,33 µF', 'Üretici önerisi: girişe, bacaklara en yakın yere'],
      ['C2', '10 µF / 16 V', 'Çıkıştaki yük değişimlerini yumuşatır; gerilim payı 3 kat'],
      ['R1', '330 Ω', '(5 − 1,9)/330 ≈ 9,4 mA'],
    ],
    procedure: [
      '7805’in bacaklarını veri sayfasından doğrula: yazılı yüz sana bakarken soldan GİRİŞ, GND, ÇIKIŞ. Kartta D8, E8 ve F8’dedir.',
      'Tel köprüleri (B3–E3 ve E18–H18), C1’i, R1’i ve LED’i lehimle; sonra 7805 ve C2’yi tak.',
      'C2’nin + bacağının F, eksi bacağının H şeridinde olduğunu denetle ve lehimle. Pil kablolarını en son bağla.',
      'Özetten 17 eklemi say, voltmetrede 5 V’u gör.',
      'LED ve pil akımlarını oku; aradaki farkın regülatörün kendi akımı olduğunu doğrula.',
      'Pilin “Gerilim” değerini 9 V’tan 0,5 V adımlarla 5 V’a indir; çıkışı tabloya geçir ve grafiğini çiz.',
      'Çıkışa 5 V’luk başka bir yük (ör. 50 Ω) ekleyip 7805’in gücünü ve pil akımını yeniden oku.',
    ],
    expected: [
      B,
      ['Kart özetindeki eklem sayısı', String(3 + 2 + 2 + 2 + 2 + 4 + 2), '17'],
      ['Çıkış gerilimi (voltmetre)', V(5), '5,00 V'],
      ['LED akımı', mA(led(5, 'kirmizi', 330)), '9,5 mA'],
      ['Pil akımı', mA(led(5, 'kirmizi', 330) + IQ78), '14,5 mA'],
      ['Çıkış gerilimi (pil 6 V)', V(6 - 2), '3,98 V'],
    ],
    errors: [
      '7805 ters takılmış (GİRİŞ ile ÇIKIŞ değişmiş) → çıkışta 5 V yok, çip ısınır → bacak sırasını yazılı yüzden say, söküp çevir.',
      'GND köprüsü (B–E ya da E–H) lehimsiz → LED sönük ya da çıkış düzensiz → süreklilik kademesiyle üç GND şeridini denetle.',
      'C2 ters → bir süre sonra ısınır, şişer → gövdedeki eksi şeridi H tarafına.',
      'Pil zayıf (7 V’un altında) → çıkış 5 V’un altına iner, bağlı kart kendini sıfırlar → pili değiştir ya da düşük düşümlü (LDO) regülatör kullan.',
    ],
    questions: [
      '7805’in bu karttaki ısısı kaç mW’tır? 500 mA çekilse ne olur?',
      'Pil 9 V’tan 7 V’a inerken çıkışın değişmemesi hangi enerjinin boşa gitmesi demektir?',
      'LED akımının pil akımına oranını bul. Kartın toplam verimi kaçtır?',
      'Aynı kart 12 V’luk adaptörle çalışır mı? Hangi parçalar yeniden düşünülmeli?',
      'C1 neden 7805’e elden geldiğince yakın lehimlenir?',
    ],
    answers: [
      `(9 − 5) × 9,5 mA + 9 × 5 mA ≈ ${n(4 * 9.5 + 45, 0)} mW (yalnız geçen akımın payı 38 mW). 500 mA’de 4 × 0,5 = 2 W: soğutucu şart.`,
      'Fazla gerilim çip üzerinde ısıya döner: 9 V’ta her amper için 4 W, 7 V’ta 2 W. Pilin enerjisinin en az %29–44’ü ısı olur.',
      `9,5/14,5 = ${pct(9.5 / 14.5, 0)}; verim = 5 × 9,5/(9 × 14,5) = ${pct((5 * 9.5) / (9 * 14.5), 0)}.`,
      'Çalışır; 7805 25 V’a kadar dayanır. Yalnız ısı (12 − 5) × I’ya çıkar ve C1’in anma gerilimi 12 V’un üstünde olmalıdır (burada 50 V, uygundur).',
      'Uzun hat bobin gibi davranır; ani akım isteğinde girişte gerilim çukuru oluşur. Yakın kondansatör bu isteği hemen karşılar.',
    ],
    extend: [
      'Girişe seri 1N4007 ekleyip kartı ters pil bağlantısına karşı koru; çıkışın kaç voltta düşmeye başladığını yeniden bul.',
      'Çıkışa vidalı klemens ekle ve Uno’yu bu karttan besle.',
      '7805 yerine MP1584 modülü kullanıp pil akımını karşılaştır.',
    ],
  },

  '555 flaşör (şeritli pertinaks, şerit kesme)': {
    aim: 'Şeritli pertinaksa entegre takmanın kuralını öğrenmek: bacaklar arasındaki şeritleri kesmek; beş tel köprüyle 555 flaşörü kurup frekansını ölçmek.',
    safety: [
      'Şerit kesme bıçağını ya da matkap ucunu kendine doğru çekme, kartı sabitle; bakır tozunu üfleme, fırçayla al.',
      'C1 elektrolitiktir; eksi bacağı I (−) şeridinde olmalı.',
    ],
    theory: [
      'Entegre şeritlere dik oturur: karşılıklı bacakları aynı bakır şeride denk gelir. Şerit kesilmezse 1–8, 2–7, 3–6, 4–5 bacakları kısa devre olur.',
      'Bu kartta 555’in altındaki E, F, G, H şeritleri 10. sütunda kesilmiştir: sol yarı bir düğüm, sağ yarı başka bir düğümdür.',
      'Tel köprüler uzak düğümleri birleştirir: VCC ve RESET +’ya, THR ve TRIG aynı K şeridine, GND −’ye.',
      'C1 beslemenin 1/3’ü ile 2/3’ü arasında dolup boşalır; f = 1,44 / ((R1 + 2·R2)·C1).',
      'LED, çıkış HIGH iken yanar: akım (V_çıkış − V_LED) / 470 Ω’dur.',
    ],
    design: [
      D,
      ['Kesikler', 'E10, F10, G10, H10', '555’in 9. ve 12. sütunlardaki bacakları arasında'],
      ['Tel köprü', '5 adet', 'H3–C3, E13–C13, F2–K2, G14–K14, H20–I20'],
      ['R2, C1', '47 kΩ, 10 µF', '≈ 1,5 Hz: gözle sayılabilir hız'],
    ],
    procedure: [
      'Lehimden önce “Şerit kes” aracıyla dört kesiğin yerini gör; birini kaldırıp geri koyarak aracın çalışmasını öğren.',
      'Multimetreyi süreklilik kademesine al; F9 ile F12 arasında bip gelmediğini, F2 ile F9 arasında geldiğini doğrula.',
      'Önce beş tel köprüyü, sonra dirençleri, ardından 555’i, C1’i ve LED’i lehimle. Her beş eklemde bir özete bak.',
      'Pil kablolarını bağla; 30 iyi eklem say. LED yanıp sönmelidir.',
      'On yanmanın süresinden frekansı bul; C1’in + ucuna osiloskop bağlayıp tepe gerilimini ölç.',
      'LED yanarken akımını oku.',
      'R2’yi 100 kΩ yap: frekans hangi oranda düştü? Formülle karşılaştır.',
    ],
    expected: [
      B,
      ['Kart özetindeki eklem sayısı', String(8 + 3 * 2 + 2 + 2 + 5 * 2 + 2), '30'],
      ['Yanıp sönme frekansı', `${n(f555(1e3, 47e3, 10e-6))} Hz`, '1,51 Hz'],
      ['LED akımı (yanarken)', mA(led(9, 'yesil', 470)), '14,2 mA'],
      ['C1’in tepe gerilimi', V((9 * 2) / 3), '5,94 V'],
      ['Yanıp sönme frekansı (R2 = 100 kΩ)', `${n(f555(1e3, 100e3, 10e-6), 3)} Hz`, '0,712 Hz'],
    ],
    errors: [
      'Kesiklerden biri unutulmuş → iki karşılıklı bacak kısa devre, LED sürekli yanık ya da sönük kalır, 555 ısınabilir → lehimden önce her kesiği süreklilikle sına.',
      'Kesik tam yapılmamış, ince bakır kılcal kalmış → devre ara sıra çalışır → kesiği büyüteçle denetle, matkap ucuyla genişlet.',
      'RESET köprüsü (E13–C13) unutulmuş → çıkış kararsız ya da hep LOW → 4. bacağı +’ya bağla.',
      'Kesik yanlış sütuna (11 yerine 14) yapılmış → 555’in sağ bacağı devreden kopar → boş yere yeni kesik açıp yanlışını tel köprüyle onar.',
    ],
    questions: [
      '8 bacaklı bir entegre için en az kaç kesik gerekir? 14 bacaklı için?',
      'F ve G şeritlerindeki iki tel köprünün ikisi de K’ye gidiyor. 555’in hangi iki bacağını birleştiriyorlar, neden?',
      'Bu kart PCB’ye göre 10 fazla eklem içerir. Bu, üretimde ne anlama gelir?',
      'R2 100 kΩ olunca frekans neden tam yarıya değil %47’sine iner?',
    ],
    answers: [
      'Karşılıklı bacak çifti kadar: 8 bacakta 4, 14 bacakta 7 kesik.',
      'THR (6) ile TRIG (2): 555’in kendi kendine salınması için iki karşılaştırıcı da C1’in gerilimini izlemelidir.',
      'Beş tel köprünün on ucu daha lehimlenir: süre, hata olasılığı ve maliyet artar. Tek kart için pertinaks, çok sayıda kart için PCB uygundur.',
      `(1 + 94)/(1 + 200) = ${n(95 / 201, 3)}: R1 sabit kaldığı ve R2 47’den 100 kΩ’a 2,13 kat çıktığı için oran 1/2,12’dir.`,
    ],
    extend: [
      'Aynı şemayı “PCB tasarla” ekranında çiz; köprü sayısının sıfıra indiğini göster.',
      'Boş kalan sağ tarafa çıkış–+ arasına ikinci LED ekleyip karşılıklı yanıp söndür.',
      'C1’i 1 µF ve LED’i buzzer yap; kartı ses üretecine çevir.',
    ],
  },

  'Arızalı 555 kartı: tamir et': {
    aim: 'Lehimlenmiş ama çalışmayan 555 flaşörde soğuk eklem, lehim köprüsü ve unutulmuş şerit kesiğini ölçüm yaparak bulup onarmak; frekansın hesaba döndüğünü göstermek.',
    safety: ['Onarım sırasında pili çıkar. Entegrenin bacaklarını 3 saniyeden uzun ısıtma; bacaklar arasında bekle.'],
    theory: [
      'Sağlam kartta 555’in 8. bacağı (VCC) C3–H3 tel köprüsüyle beslenir; çıkış C1’in dolup boşalmasıyla 1,5 Hz’te konum değiştirir.',
      'Arıza 1: C3’teki eklem soğuktur; 555 beslenemez. Belirti: VCC bacağında gerilim yok.',
      'Arıza 2: F12 (çıkış) ile G12 (tetik) arasında lehim köprüsü vardır; çıkış kendi girişine bağlanır, salınım olmaz.',
      'Arıza 3: G şeridi 10. sütunda kesilmemiştir; G9 (deşarj) ile G12 (tetik) aynı noktadır, R2 kısa devre olur.',
      'Kart özeti yalnız eklemleri sayar; unutulmuş şerit kesiği bir eklem hatası değildir ve orada görünmez. Onu şemaya bakarak ve süreklilikle ararız.',
    ],
    procedure: [
      'Projeyi çalıştır; LED’in durumunu, R1’in akımını ve özetteki sorunlu eklem sayısını yaz.',
      'Besleme ölçümüyle başla: C şeridi–GND ve 555’in VCC (H9)–GND gerilimlerini ölç. Gerilim hangi köprüde kayboluyor?',
      'C3’e flux sürüp yeniden ısıt; 555’in VCC’sini yeniden ölç. LED hâlâ yanıp sönmüyor mu?',
      'Süreklilik kademesiyle komşu bacakları gez: F12–G12 arasında bip var mı? Köprüyü “Fitil” ile temizle.',
      'G9 ile G12 arasında süreklilik ara. Bip geliyorsa “Şerit kes” aracıyla G10’u kes.',
      'LED yanıp sönünce frekansı ve LED akımını ölç; hesapla karşılaştır.',
      'Hangi belirtinin hangi arızadan geldiğini tek satırlık notlarla yaz.',
    ],
    expected: [
      B,
      ['Kart özetindeki sorunlu eklem sayısı', String(1 + 1), '2'],
      ['R1’in akımı (arızalı)', mA(9 / 1001.5, 2), '8,95 mA'],
      ['LED akımı (arızalı)', mA(0), '0,0 mA'],
      ['Yanıp sönme frekansı (tamirden sonra)', `${n(f555(1e3, 47e3, 10e-6))} Hz`, '1,51 Hz'],
      ['LED akımı (tamirden sonra, yanarken)', mA(led(9, 'yesil', 470)), '14,2 mA'],
    ],
    errors: [
      'Yalnız özetteki sorunları düzeltip durmak → LED yine yanıp sönmez → G şeridinin kesiğini de denetle.',
      'Köprüyü temizlerken F12 ve G12’yi lehimsiz bırakmak → çıkış ya da tetik kopar → fitilden sonra iki eklemi yeniden lehimle.',
      'Entegreyi suçlayıp sökmek → sağlam parça ısıdan bozulur → önce besleme, sonra kısa devre, sonra şerit denetlenir; parça en son değiştirilir.',
      'Sürekliliği pil bağlıyken ölçmek → yanlış sonuç, ölçü aletinde hata → direnç ve süreklilik ölçümünden önce pili ayır.',
    ],
    questions: [
      'Arızalı kartta R1’den neden 9 mA akıyor? Bu akım nereye gidiyor?',
      'Özet “2 sorun” derken kartta üç arıza olması ne öğretir?',
      'Yalnız C3 onarılsaydı LED ne yapardı?',
      'Arızaları neden besleme → kısa devre → sinyal sırasıyla ararız?',
    ],
    answers: [
      `R1 +’dan deşarj şeridine bağlıdır; köprü ve kesilmemiş şerit yüzünden bu düğüm GND’ye yakın bir gerilime çekilir, R1’in uçlarında neredeyse 9 V kalır: 9/1001,5 Ω = ${mA(9 / 1001.5, 2)}.`,
      'Otomatik denetim yalnız baktığı şeyi bulur. Eklem denetimi şerit kesiğini görmez; şema ile kart karşılaştırılmadan onarım bitmez.',
      'Çıkış tetik ucuna köprülü, R2 kısa devre olduğundan salınım yapamaz; LED yine yanıp sönmezdi.',
      'Besleme yoksa bütün öteki ölçümler anlamsızdır; kısa devre onarımı yeni hasarı önler; sinyal izleme ancak bu ikisi sağlamken bir şey söyler.',
    ],
    extend: [
      'Sağlam karta bilerek yeni bir arıza koy (ör. H20–I20 köprüsünü soğuk yap) ve belirtiyi önceden yazıp dene.',
      'Bulma sırasını bir akış şemasına dök ve “Arızalı kart: tamir et” projesinde kullan.',
      '555’i soket üzerine lehimleyerek değiştirmenin nasıl kolaylaştığını göster.',
    ],
  },

  // ---------------------------------------------------------------- IoT ve güç (2)
  'ESP32 MQTT hava istasyonu (BME280)': {
    aim: 'BME280 ölçümlerini Wi-Fi üzerinden MQTT ile yayınlayan ve uzaktan gelen komutla LED yakan bir ESP32 istasyonu kurmak; yayın–abone düzenini ve yayın aralığını incelemek.',
    theory: [
      'MQTT’de cihazlar birbirine değil, ortadaki aracıya (broker) bağlanır. Bir cihaz bir konuya (topic) yayın yapar, o konuya abone olan herkes iletiyi alır.',
      'Bu istasyon ev/sicaklik ve ev/nem konularına yayın yapar, ev/led konusuna abonedir. Aracı uygulamanın içindedir; internet gerekmez.',
      'BME280 sıcaklık, nem ve basıncı I2C ile verir; ESP32’de SDA 21, SCL 22’dir. Kart ve sensör 3,3 V ile çalışır.',
      'ESP32 pinlerinin HIGH düzeyi 3,3 V’tur: LED akımı (3,3 − 1,9)/(220 + ≈ 40) Ω olur. İletim akımı küçükken LED’in gerilimi de biraz düştüğü için ölçülen akım hesaptan %5 kadar büyük çıkar.',
      'mqtt.loop() her turda çağrılmalıdır; gelen iletiler ancak o sırada geldi() fonksiyonuna ulaştırılır.',
    ],
    procedure: [
      'Projeyi çalıştır; seri monitörde IP adresini ve ardından “Yayin:” satırlarını gör.',
      'ESP32’yi seç; Wi-Fi panelinde MQTT sekmesini aç. Günlükteki iki konuyu ve değerlerini yaz.',
      'Seri monitördeki yayın satırlarının aralığını ölç.',
      'MQTT sekmesinde konuya ev/led, iletiye ac yazıp yayınla: LED yandı mı? Akımını oku.',
      'Aynı konuya kapa, sonra AC (büyük harf) gönder. Büyük harfli ileti neden işe yaramadı?',
      'BME280’in sıcaklığını 30 °C yap; aracıya giden değerin ne kadar sonra değiştiğini gözle.',
      'Kodda Wi-Fi şifresini bilerek yanlış yaz; seri monitördeki uyarıyı oku, sonra düzelt.',
    ],
    expected: [
      B,
      ['Yayınlar arası süre', s(2), '2,00 s'],
      ['ev/sicaklik konusundaki değer', '24,3 °C', '24,3 °C'],
      ['LED akımı (ev/led ← ac)', mA((3.3 - VF.kirmizi) / (220 + 40)), '5,6 mA'],
      ['BME280 beslemesi (VCC–GND)', V(3.3), '3,30 V'],
      ['ev/led ← AC (büyük harf)', 'LED değişmez', 'LED değişmez'],
    ],
    errors: [
      'loop() içinde mqtt.loop() yok → yayınlar gider ama komutlar hiç gelmez, bağlantı bir süre sonra kopar → her turda çağır.',
      'loop() içine delay(2000) koymak → komut 2 saniyeye kadar gecikir → kod gibi millis() ile zamanla.',
      'BME280’in adresi 0x77 → “BME280 yok” iletisi ve anlamsız değerler → bme.begin(0x77) dene.',
      'Aynı istemci adıyla (“hava-istasyonu”) iki kart → gerçek aracıda biri bağlanınca öteki atılır, sırayla kopar → her karta farklı ad ver.',
      'BME280’e 5 V vermek → regülatörsüz modül bozulur → 3V3 pinini kullan.',
    ],
    questions: [
      'MQTT’de yayıncının aboneyi tanımaması hangi kolaylığı sağlar?',
      'İki saniyede bir iki ileti, bir günde kaç ileti eder? Yayın aralığı neye göre seçilmeli?',
      'Ölçülen LED akımı (5,64 mA) hesaptan (5,38 mA) neden %5 büyük?',
      'Pille çalışan bir istasyonda sürekli bağlı kalmak yerine ne yapılır?',
      'ev/led konusunu herkesin yazabilmesi neden sorundur?',
    ],
    answers: [
      'Yeni bir ekran, telefon ya da kayıt cihazı yalnız konuya abone olur; istasyonun koduna dokunmak gerekmez.',
      `2 × 86 400/2 = ${n(86400, 0)} ileti. Sıcaklık yavaş değişir; dakikada bir yayın yeterlidir, ağ ve pil yükü 30 kat azalır.`,
      'Hesapta LED’in 20 mA’deki 1,9 V’luk gerilimi kullanıldı; 5,6 mA’de gerilim ≈ 1,83 V’tur, dirence daha çok gerilim kalır. 3,3 V’ta bu küçük fark oransal olarak büyür.',
      'Derin uyku: ESP32 uyanır, ölçer, bağlanıp yayınlar ve yeniden uyur. Ortalama akım yüzlerce mA’den mA’in altına iner.',
      'Ağdaki herhangi biri LED’i (ya da kapı kilidini) açabilir; gerçek sistemde aracıya kullanıcı adı, şifre, TLS ve konu yetkisi konur.',
    ],
    extend: [
      'ev/basinc konusunu ekle ve basıncı da yayınla.',
      'LED yerine röle modülü bağlayıp 12 V fanı ev/fan konusundan yönet; sıcaklık 28 °C’yi geçince kendiliğinden aç.',
      'İkinci bir ESP32 + OLED ekleyip ev/sicaklik konusuna abone yap, başka odada göster.',
    ],
  },

  'LoRa ile uzak sensör (Ra-02)': {
    aim: 'İki Ra-02 (SX1278) modülüyle 433 MHz’te uzak bir sensörün değerini taşımak; sinyal gücünün uzaklıkla nasıl azaldığını ölçmek ve menzil sınırını hesaplamak.',
    safety: ['Gerçek modülü antensiz çalıştırma: yansıyan güç çıkış katını bozabilir. 433 MHz bandında izin verilen güç ve kullanım süresi sınırlarına uy.'],
    theory: [
      'LoRa, her simgeyi frekansı kayan bir “cıvıltı” ile gönderir; gürültünün altındaki sinyali bile çözebilir. Bedeli düşük veri hızıdır.',
      'Yayılma katsayısı (SF) büyüdükçe menzil artar, paket uzar. SF9 ve 125 kHz’te alıcı duyarlığı yaklaşık −129 dBm’dir.',
      'dBm, 1 mW’a göre güçtür: 17 dBm = 50 mW, −100 dBm = 0,1 pW. RSSI, alınan gücün dBm değeridir.',
      'Uygulamadaki yayılım modeli: RSSI = 17 − (25,2 + 30·log10(d)). Uzaklık 10 katına çıkınca 30 dB, iki katına çıkınca 9 dB kaybedilir.',
      'Paketin havada kalma süresi (13 bayt, SF9) ≈ 0,14 s’dir; verici 2 s beklediği için paketler 2,14 s’de bir gider.',
    ],
    design: [
      D,
      ['Yayılma katsayısı', 'SF9', 'Menzil ile süre arasında orta yol; iki modülde aynı olmalı'],
      ['Besleme', '3,3 V', 'Ra-02’nin en yüksek değeri 3,6 V’tur; 5 V modülü bozar'],
      ['Eşik (alıcı)', '500', 'Potansiyometre ≈ %49’u geçince uzak LED yanar'],
    ],
    procedure: [
      'Projeyi çalıştır; verici Uno’nun (UNO1) “Gonderildi” satırlarını, alıcının (UNO2) “RSSI” satırlarını gör.',
      'Potansiyometre %70 iken gönderilen ve alınan değerleri karşılaştır; alıcıdaki LED’in akımını oku.',
      'Potansiyometreyi %40 yap: bir sonraki pakette LED söndü mü? Gecikme en çok ne kadar?',
      'Vericinin ardışık iki satırı arasındaki süreyi ölç; delay(2000)’den farkı paket süresidir.',
      'Ra-02’lere tıklayıp “Diğer istasyona uzaklık”ı 1,5 km, 3 km, 6 km ve 10 km yap; RSSI’ı tabloya yaz, log10(d)’ye karşı çiz.',
      'Uzaklığı 15 km yap: alıcıya yeni paket geliyor mu? Vericinin bundan haberi var mı?',
      'Yalnız vericide SF’yi 7 yap; alıcı neden susuyor? Geri al.',
    ],
    expected: [
      B,
      ['Gönderilen seviye (potansiyometre %70)', String(adc(3.5)), '716'],
      ['Paketler arası süre', s(2 + havaSuresi(9, 13)), '2,14 s'],
      ['Alıcıdaki RSSI (1,5 km)', `${n(rssi(1500), 1)} dBm`, '−103 dBm'],
      ['Alıcıdaki RSSI (6 km)', `${n(rssi(6000), 1)} dBm`, '−122 dBm'],
      ['Alıcı LED akımı', mA(pinLed('kirmizi')), '12,7 mA'],
    ],
    errors: [
      'İki kartta SF ya da frekans farklı → verici “Gonderildi” yazar, alıcı hep boş → setSpreadingFactor ve begin(433E6) değerlerini eşitle.',
      'Modülün 3,3 V ucuna 5 V → modül bozulur, “LoRa yok” iletisi → 3V3 pinine bağla; gerçek devrede Uno’nun 5 V’luk veri hatlarına seviye dönüştürücü koy.',
      'NSS ya da RST pini koddaki setPins(10, 9, 2) ile uyuşmuyor → “LoRa yok” → kabloları ya da sırayı (NSS, RST, DIO0) düzelt.',
      'Antensiz denemek → menzil birkaç metreye iner, RSSI çok düşük → 433 MHz için çeyrek dalga (≈ 17 cm) anten tak.',
    ],
    questions: [
      'Bu modele göre SF9’da en uzak bağlantı kaç km’dir?',
      '1,5 km’den 6 km’ye çıkınca RSSI kaç dB düşer? Ölçülen farkla karşılaştır.',
      'SF12’ye geçmek menzili artırır; bir paketin süresi yaklaşık kaç saniye olur?',
      'Verici, paketin ulaştığını nasıl anlayabilir? Bu kodda anlıyor mu?',
      'Aynı işi nRF24 (2,4 GHz) neden bu uzaklıkta yapamaz?',
    ],
    answers: [
      `17 − 25,2 − 30·log10(d) = −129 → d = ${n(loraMenzil(-129) / 1000, 1)} km. Uygulamada 10 km’de paket gelir, 15 km’de kesilir.`,
      `4 kat uzaklık → 30·log10(4) = ${n(30 * Math.log10(4), 1)} dB. Ölçülen −103’ten −122’ye 19 dB; fark RSSI’ın tam sayıya yuvarlanmasındandır.`,
      `Yaklaşık ${n(havaSuresi(12, 13), 2)} s: SF her arttığında süre neredeyse iki katına çıkar.`,
      'Alıcının geri onay paketi yollaması gerekir. Bu kodda verici yalnız gönderir, ulaşıp ulaşmadığını bilmez.',
      'nRF24’ün duyarlığı ≈ −94 dBm’dir ve 2,4 GHz’te yol kaybı 15 dB daha büyüktür; açık alanda bile yüz metreler düzeyinde kalır.',
    ],
    extend: [
      'Alıcıya LCD ekleyip değeri, RSSI’ı ve kaçan paket sayısını göster (# numarasını kullan).',
      'Vericiyi onay bekleyen, gelmezse üç kez yineleyen biçime getir.',
      'Potansiyometre yerine toprak nem sensörü koy; uzak tarladan sulama kararı veren sistem kur.',
    ],
  },

  'RS-485 ile uzak röle (MAX485)': {
    aim: 'MAX485 modülleriyle iki Uno’yu iki telli diferansiyel hat üzerinden konuşturup uzaktaki 12 V’luk lambayı röleyle yönetmek; hattın fark gerilimini ve kablo koparsa ne olduğunu incelemek.',
    theory: [
      'RS-485 bilgiyi tek telin gerilimiyle değil, A ile B arasındaki farkla taşır: fark +0,2 V’tan büyükse 1, −0,2 V’tan küçükse 0. Gürültü iki tele birlikte bindiği için fark değişmez.',
      'Bu sayede hat 1200 m’ye, cihaz sayısı 32’ye kadar çıkar. Uno’nun kendi seri çıkışı ise birkaç metrede bozulur.',
      'Hattın iki ucunda 120 Ω sonlandırma direnci bulunur (modüllerin üstünde); ikisi paralel 60 Ω eder ve yansımayı önler.',
      'Sürücü, uçlarındaki 60 Ω yüzünden boşta 3 V olan farkı yaklaşık 1,6 V’a indirir: 3 × 60/(60 + 50).',
      'DE = HIGH modülü konuşturur, RE = LOW dinletir. Ana kart yalnız gönderir, uzak kart yalnız dinler.',
      'Röle modülü LOW ile tetiklenir; lamba akımı 12 V / 48 Ω’dur.',
    ],
    procedure: [
      'Projeyi çalıştır. Voltmetreyi U1’in A ve B uçları arasına bağla; boştaki fark gerilimini yaz.',
      'Butona kısa bas: ana kartta “Gonderildi: AC”, uzak kartta “Komut: ROLE AC” satırlarını gör. Lamba akımını ve röle bobininin akımını oku.',
      'Yeniden bas: lamba sönmelidir. Butona 2 saniye basılı tut: neden lamba yanıp sönmeye başlıyor?',
      'Osiloskobun iki kanalını A ve B’ye bağla; bir komut sırasında iki sinyalin birbirinin tersi olduğunu gör.',
      'Lamba yanıkken A kablosunu sil ve butona bas. Lamba söndü mü? Bu, güvenlik açısından ne anlama gelir?',
      'Kabloyu geri bağla. Uzak modülün A ve B uçlarını değiştir: uzak kart ne yazıyor?',
    ],
    expected: [
      B,
      ['Hattın boştaki fark gerilimi (A–B)', V((3 * 60) / (60 + 50)), '1,64 V'],
      ['Lamba akımı (AC komutundan sonra)', A(12 / 48), '0,250 A'],
      ['Röle modülünün bobin akımı', mA(0.07, 0), '70 mA'],
      ['Lamba akımı (hat koparılınca, KAPA basılı)', A(12 / 48), '0,250 A'],
      ['A ve B ters bağlanınca uzak kart', 'anlamsız karakterler', 'anlamsız karakterler'],
    ],
    errors: [
      'A ile B çapraz bağlı → uzak kart “Komut:” satırında anlamsız karakterler yazar, röle çekmez → A’yı A’ya, B’yi B’ye bağla.',
      'DE ucu LOW kalmış → ana kart “Gonderildi” der ama hatta veri yok → göndermeden önce digitalWrite(4, HIGH).',
      'İki kartın GND’si birbirine bağlı değil → uzun hatta ortak gerilim −7…+12 V sınırını aşar, çip bozulur → üçüncü tel olarak GND çek.',
      'İki tarafta begin() hızları farklı → bozuk metin → ikisini de 9600 yap.',
      'Orta noktadaki her modülün 120 Ω’unu bırakmak → 10 cihazda hat yükü 12 Ω’a iner, sinyal yok olur → sonlandırma yalnız iki uçta kalmalı.',
    ],
    questions: [
      'Hattın iki ucundaki direnç neden 120 Ω seçilir?',
      '9600 baud’da “ROLE AC” komutu (satır sonuyla 9 bayt) kaç ms sürer?',
      'Kablo kopunca lamba yanık kaldı. Güvenli bir sistemde bunu nasıl önlersin?',
      'Gürültü iki tele de +5 V eklese alıcı ne okur?',
      'Uzak kartın da yanıt vermesi istenirse DE/RE nasıl yönetilmeli?',
    ],
    answers: [
      'Bükümlü çift kablonun karakteristik empedansı yaklaşık 120 Ω’dur; aynı değerde direnç, hattın ucuna gelen dalgayı yutar ve yansımayı önler.',
      `Bir bayt 10 bittir: 9 × 10/9600 = ${n(90 / 9.6, 1)} ms.`,
      'Ana kart düzenli “canlıyım” iletisi yollar; uzak kart belirli süre (ör. 2 s) ileti alamazsa röleyi kendiliğinden bırakır (watchdog, güvenli konum).',
      'Fark aynı kalır: (A + 5) − (B + 5) = A − B. Alıcı doğru okur; ortak gerilim −7…+12 V içinde kaldığı sürece sorun olmaz.',
      'Her kart yalnız konuşurken DE’yi HIGH yapar, son bit gidince hemen LOW’a döner; aynı anda iki sürücü açılırsa hat çakışır.',
    ],
    extend: [
      'Uzak karta sıcaklık sensörü ekle; ana kart “OKU” deyince yanıtla (yarı çift yönlü haberleşme).',
      'Üçüncü bir Uno + MAX485 bağlayıp komutlara adres ekle (“2 ROLE AC”).',
      'Uzak karta 2 saniyelik haberleşme denetimi koy; hat kopunca lambayı kapat.',
    ],
  },

  'Güneş paneliyle MPPT şarj (CN3791)': {
    aim: '5 W’lık güneş paneliyle tek hücreli Li-ion pili CN3791 MPPT modülü üzerinden şarj etmek; panel geriliminin neden 9 V’ta tutulduğunu ve ışık azalınca nelerin değiştiğini ölçmek.',
    safety: [
      'Li-ion hücreyi 4,2 V’un üstünde şarj etme; donma noktasının altında (0 °C) şarj hücreyi kalıcı bozar.',
      'Açık havada hücreyi güneş altındaki kapalı kutuya koyma; 45–60 °C’nin üstü tehlikelidir.',
    ],
    theory: [
      'Güneş paneli akım kaynağı gibi davranır: akımı ışıkla orantılıdır ve gerilim belli bir değere kadar neredeyse değişmez, sonra hızla düşer.',
      'Bu yüzden P = V × I eğrisinin bir tepesi vardır: en yüksek güç noktası (MPP). Panel açık devre geriliminin yaklaşık %75–90’ında en çok gücü verir.',
      'CN3791 panel gerilimi seçilen değerin (burada 9 V) altına inmesin diye şarj akımını kısar; panel hep bu noktada çalışır. Buna sabit gerilimli MPPT denir.',
      'Modül düşürücü (buck) çeviricidir: 9 V’taki az akımı 3,8 V’taki çok akıma çevirir. Panelden 0,52 A çekilir, pile 1,1 A gider.',
      'Şarj akımı ≈ P_panel × η / V_pil’dir; η ≈ %88.',
    ],
    procedure: [
      'Projeyi çalıştır (1000 W/m²). Panel gerilimini voltmetreden, şarj akımını ampermetreden oku.',
      'CN3791’e tıkla; panelden alınan gücü ve pile verilen gücü yaz, verimi bul.',
      'Panelin “Güneş ışığı” değerini 750, 500, 250 ve 100 W/m² yap; şarj akımını ve panel gerilimini tabloya geçir. Hangisi değişiyor, hangisi sabit?',
      'Işığı 1000’e döndür. “MPPT gerilimi (sürüm)”ü 6 V, sonra 12 V yap; panelden alınan gücü karşılaştır. En iyi sürüm hangisi?',
      'Pilin gerilimini 4,15 V yap: şarj akımı neden azaldı, panel gerilimi neden 12 V’a yaklaştı?',
      '“Şarj akımı (RCS)”yi 0,5 A yap; panelin gücünün kullanılmadığını göster, 2 A’e dön.',
    ],
    expected: [
      B,
      ['Panel gerilimi (1000 W/m²)', V(9), '9,04 V'],
      ['Panelden alınan güç (1000 W/m²)', W(panelP(9, 1000)), '4,67 W'],
      ['Şarj akımı (1000 W/m²)', A((panelP(9, 1000) * 0.88) / 3.77, 2), '1,10 A'],
      ['Şarj akımı (500 W/m²)', A((panelP(9, 500) * 0.88) / 3.74, 2), '0,551 A'],
      ['Panel gerilimi (500 W/m²)', V(9), '9,01 V'],
    ],
    errors: [
      '12 V’luk panele 12 V sürümünü takmak → panel MPPT noktasına ulaşamaz, güç 0,45 W’a düşer → açık devre gerilimi 11–12 V olan panele 9 V sürümü seç.',
      'Paneli doğrudan pile bağlamak → panel 3,8 V’a çekilir, gücün yarısından çoğu boşa gider ve pil aşırı dolar → araya şarj modülü koy.',
      'Panel gölgede ya da camın arkasında → akım beklenenin yarısı, modül arızalı sanılır → önce paneli yüksüz ve ışıkta ölç.',
      'Yükü pil uçlarına bağlamak → modül şarjın bittiğini anlayamaz → korumalı pil ve ayrı yük çıkışı kullan.',
    ],
    questions: [
      'Panel pile doğrudan (modülsüz) bağlansaydı pile kaç watt giderdi? MPPT kazancı kaç kattır?',
      'Şarj akımı ışıkla neredeyse doğru orantılıdır. Bunun nedeni nedir?',
      '3000 mAh’lik boş bir hücre, günde 5 saat tam güneşe denk ışıkla kaç günde dolar?',
      'Bu modül gerçek bir “güç noktası izleyici” midir? Sabit gerilimli yöntemin eksiği nedir?',
      'Panel ısındıkça açık devre gerilimi düşer. Bu, 9 V ayarını nasıl etkiler?',
    ],
    answers: [
      `Akım yine ≈ 0,52 A olurdu: 0,52 × 3,75 = ${W(0.52 * 3.75, 1)}. Modülle pile 4,1 W gider: yaklaşık ${n(4.14 / (0.52 * 3.75), 1)} kat.`,
      'Panel gerilimi sabit tutulduğundan güç yalnız ışıkla orantılı olan panel akımına bağlıdır; pil gerilimi de az değişir.',
      `1,1 A ile 3 Ah ≈ 2,7 saat; son bölümde akım düştüğünden ≈ 3,5 saat. Bir güneşli gün yeter.`,
      'Gerçek izleyici gücü ölçüp tepeyi arar. Sabit gerilimli yöntem ucuzdur ama sıcaklık ve gölge değişince gerçek tepeden uzak kalır.',
      'MPP gerilimi de düşer; sıcak panelde 9 V tepenin sağına geçerse güç hızla azalır. Bu yüzden ayar, sıcakta da ulaşılabilecek biçimde açık devrenin %75’i dolayında seçilir.',
    ],
    extend: [
      'Panel ile modül arasına ampermetre ekle; 0–12 V arasında P–V eğrisini (farklı MPPT sürümleriyle) çıkar.',
      'Pile BMS ve XL6009 ekleyip güneşle dolan 12 V kaynak kur.',
      'ESP32’yi bu pille besle; derin uykuyla günlük enerji dengesini hesapla.',
    ],
  },

  '2S Li-ion paket + BMS + 12 V yükseltici': {
    aim: 'İki Li-ion hücreyi seri bağlayıp koruma kartı (BMS) üzerinden 12 V fan beslemek; paket akımını ölçmek ve hücrelerden biri boşalınca korumanın devreyi nasıl kestiğini görmek.',
    safety: [
      'Li-ion hücreleri kısa devre etme: onlarca amper akar, hücre tutuşabilir. Paketi kurarken önce B−, sonra orta uç (BM), en son B+ bağlanır.',
      'Yalnız aynı model, aynı kapasite ve aynı doluluktaki hücreleri seri bağla; hücreye doğrudan havyayla lehim yapma, nokta kaynaklı şerit kullan.',
      'BMS bir şarj cihazı değildir; paketi 8,4 V’luk CC/CV şarj cihazıyla doldur.',
    ],
    theory: [
      'Seri bağlamada gerilimler toplanır, kapasite aynı kalır: 2S = 2 × 3,7 = 7,4 V (dolu 8,4 V).',
      'BMS her hücreyi ayrı izler: biri 2,8 V’un altına inince deşarjı, 4,25 V’un üstüne çıkınca şarjı, akım sınırı aşılınca deşarjı keser. Anahtarları P− hattındadır.',
      'Koruma tek hücreye bakar: toplam gerilim normal görünse bile zayıf hücre kesmeye yeter.',
      'XL6009 7,4 V’u 12 V’a yükseltir; giriş akımı çıkış akımının yaklaşık 12/7,4/0,94 = 1,73 katıdır.',
      'BMS deşarjı kestikten sonra hücre gerilimi toparlansa da kilitli kalır; şarj cihazı bağlanınca açılır.',
    ],
    design: [
      D,
      ['Hücreler', '2 × 3,7 V, iç direnç 0,05 Ω', '12 V’a tek hücreye göre daha küçük giriş akımıyla çıkılır'],
      ['BMS', '2S, 10 A', 'Yükün 0,22 A’inin çok üstünde; hücrenin izin verdiği akımın altında olmalı'],
      ['XL6009', '12 V', 'Fanın anma gerilimi'],
    ],
    procedure: [
      'Projeyi çalıştır; panel voltmetrede 12 V’u ve fanı gör. B+–B− arasına voltmetre bağlayıp paket gerilimini ölç.',
      'Hücrelerden birine tıklayıp akımını, fana tıklayıp akımını oku. Seri hücrelerin akımları neden aynı?',
      'Paket gücünü ve çıkış gücünü hesapla, verimi bul.',
      'BMS’e tıkla; hücre gerilimlerini ve durumunu gör.',
      'V1’in gerilimini 3,7 V’tan 0,1 V’luk adımlarla azalt. Fanın durduğu değeri ve “deşarj kesildi” iletisini kaydet. Bu sırada paketin toplam gerilimi kaç volttu?',
      'V1’i yeniden 3,7 V yap: fan neden geri çalışmıyor?',
      'Simülasyonu sıfırla. “Hücreler arası fark” uyarısının hangi değerde çıktığını bul.',
    ],
    expected: [
      B,
      ['Paket gerilimi (B+–B−)', V(7.4 - 2 * 0.05 * 0.22), '7,38 V'],
      ['Çıkış gerilimi (panel voltmetre)', V(12), '12,0 V'],
      ['Paketten çekilen akım', mA(boostIn(12, 0.1255, 7.37), 0), '220 mA'],
      ['Fan akımı', mA(fan(12), 0), '109 mA'],
      ['Bir hücre 2,7 V’a inince fan', 'durur (BMS deşarjı keser)', 'durur (BMS deşarjı keser)'],
    ],
    errors: [
      'Yükün −’sini B−’ye bağlamak → koruma anahtarları atlanır, hücre aşırı boşalır → yükü P+ ve P− uçlarına bağla.',
      'BM (orta uç) kablosu kopuk → BMS bir hücreyi 0 V sanıp hep keser → orta ucu iki hücrenin birleştiği noktaya bağla.',
      'Farklı doluluktaki hücreleri seri bağlamak → biri erken kesilir, ötekinin enerjisi kullanılamaz → önce ikisini ayrı ayrı 4,2 V’a doldur.',
      'BMS kesti diye hücreyi suçlamak → aslında kilitli koruma vardır → 8,4 V’luk şarj cihazını kısa süre bağla, koruma açılır.',
    ],
    questions: [
      'Bu fan ve gösterge 2500 mAh’lik hücrelerle yaklaşık kaç saat çalışır?',
      'Hücreler seri değil paralel bağlansaydı (1S2P) giriş akımı ne olurdu, kapasite ne olurdu?',
      'Paket 6,5 V gösterirken BMS neden kesti? Ortalama hücre gerilimi 3,25 V değil mi?',
      'Bu kartta dengeleme (balans) yoktur. Uzun kullanımda ne olur?',
      'BMS’in MOSFET’leri neden + hatta değil − hattındadır?',
    ],
    answers: [
      `2,5 Ah / 0,22 A ≈ ${n(2.5 / 0.22, 0)} saat (son bölümde pil gerilimi düştükçe akım arttığından biraz daha kısa).`,
      `Kapasite 5 Ah’e çıkar, gerilim 3,7 V kalır; giriş akımı ≈ ${mA(boostIn(12, 0.1255, 3.65), 0)} olur. Enerji aynıdır.`,
      'Ortalama yanıltır: hücrelerden biri 2,8 V, öteki 3,7 V’tur. Zayıf hücreyi korumak için tek tek bakmak gerekir.',
      'Küçük farklar her çevrimde büyür; dolu hücre şarjı, boş hücre deşarjı erken kestirir ve paketin kullanılabilir kapasitesi azalır.',
      'N kanallı MOSFET’ler daha küçük dirençlidir ve kapıları kaynak ucuna göre sürülür; eksi hatta ek bir yükseltme devresi olmadan kolayca açılır.',
    ],
    extend: [
      'Pakete seri güç anahtarı ve 2 A sigorta ekle.',
      'Fan yerine 12 V LED şerit bağlayıp yeni çalışma süresini hesapla.',
      'BMS’in “Hücre sayısı”nı 3 yapıp üçüncü hücreyi ekle; XL6009 ayarı 12 V iken neden sorun çıkacağını açıkla (dolu paket 12,6 V).',
    ],
  },

  // ---------------------------------------------------------------- Telefon sensörleri (2)
  'Işık seviyesi göstergesi (LDR + 5 LED)': {
    aim: 'LDR ile ortam ışığını lüks cinsinden kestirip beş LED’lik bir göstergede göstermek; ölçülen gerilimden LDR direncine, dirençten lükse giden hesabı adım adım doğrulamak.',
    theory: [
      'LDR, ışık arttıkça direnci düşen bir parçadır. Kodda kullanılan eğri R = 10 kΩ × (E / 10 lx)^−0,8’dir; E aydınlanma (lüks).',
      'LDR 5 V’a, R1 (1 kΩ) GND’ye bağlıdır: V_A0 = 5 V × R1 / (R1 + R_LDR). Işık artınca A0 yükselir.',
      'Program bu bağıntıyı tersine çevirir: R_LDR = 1000 × (1023 − N) / N, sonra E = 10 × (10 000 / R_LDR)^1,25.',
      'R1 = 1 kΩ seçildiği için duyarlık parlak ışıkta iyidir; 10 lx’te gerilim yalnız 0,45 V’tur.',
      'Eşikler 10, 50, 200, 500, 1000 lx’tir: göz de ışığı yaklaşık logaritmik algıladığı için adımlar eşit aralıklı değil, katlanarak büyür.',
    ],
    design: [
      D,
      ['R1', '1 kΩ', '≈ 180 lx’te LDR ile eşit; 50–1000 lx aralığında geniş gerilim değişimi'],
      ['R2–R6', '220 Ω', 'Her LED ≈ 11–13 mA; beşi birlikte ≈ 60 mA'],
      ['Eşikler', '10 / 50 / 200 / 500 / 1000 lx', 'Loş koridor, oturma odası, mutfak, büro, pencere önü'],
    ],
    procedure: [
      'Projeyi çalıştır (300 lx). A0 gerilimini voltmetreyle ölç, seri monitördeki direnç, lüks ve kademeyi yaz.',
      'Ölçtüğün gerilimden R_LDR’yi kâğıtta hesapla; seri monitördekiyle karşılaştır.',
      'LDR’nin “Ortam ışığı”nı 10, 50, 200, 500 ve 1000 lx yap; her eşikte kaç LED’in yandığını tabloya yaz.',
      '1000 lx’te direnç değerini ve Uno’nun 5 V’tan çektiği toplam akımı oku.',
      'Kırmızı ve yeşil LED’in akımlarını karşılaştır; farkı LED geriliminden açıkla.',
      'Kodda R1 değerini değiştirmeden R1’i 10 kΩ yap: program neden yanlış lüks yazıyor? Koddaki 1000.0’ı 10000.0 yapıp düzelt, sonra eski hâline getir.',
      'Telefonda “Telefonun sensörünü kullan: kamera (ortam ışığı)” ile odanın ışığını ölç.',
    ],
    expected: [
      B,
      ['A0 gerilimi (300 lx)', V(5000 / (1000 + ldr(300))), '3,02 V'],
      ['LDR direnci (300 lx, seri monitör)', `${n(ldrOku(300), 0)} Ω`, '658 Ω'],
      ['Yanan LED sayısı (300 lx)', String([10, 50, 200, 500, 1000].filter((e) => 300 >= e).length), '3'],
      ['Kırmızı LED akımı', mA(pinLed('kirmizi')), '12,7 mA'],
      ['LDR direnci (1000 lx, seri monitör)', `${n(ldrOku(1000), 0)} Ω`, '251 Ω'],
    ],
    errors: [
      'R1 kartta değiştirilip kodda unutulmuş → lüks 18 kata varan hatayla yazılır → koddaki 1000.0 sayısı R1’in değeriyle aynı olmalı.',
      'LDR ile R1 yer değiştirmiş → ışık arttıkça LED’ler söner → LDR 5 V tarafında olmalı.',
      'v = 0 iken sıfıra bölme → tam karanlıkta anlamsız sayı → kod gibi v’yi en az 1 say.',
      'LED’lerin ışığı LDR’ye geliyor → gösterge bir kademe fazla okur, titrer → LDR’yi LED’lerden ayır.',
    ],
    questions: [
      '200 lx’te A0 gerilimini hesapla.',
      'R1 = 10 kΩ olsaydı 1000 lx ile 2000 lx’i ayırt etmek neden zorlaşırdı?',
      'Beş LED yanıkken Uno’nun pinlerinden çekilen toplam akım sınırların içinde mi?',
      'Gerçek LDR’lerde sonuç %30–50 sapabilir. Nasıl kalibre edersin?',
    ],
    answers: [
      `R_LDR = ${n(ldr(200), 0)} Ω → V = 5 × 1000/${n(1000 + ldr(200), 0)} = ${V(5000 / (1000 + ldr(200)))}.`,
      `1000 lx’te 251 Ω, 2000 lx’te 144 Ω. 10 kΩ ile gerilimler ${V(50000 / (10000 + ldr(1000)))} ve ${V(50000 / (10000 + ldr(2000)))}: aradaki fark yalnız ≈ 50 mV. 1 kΩ ile fark ≈ 370 mV’tur.`,
      'Yaklaşık 60 mA: pin başına 12 mA (sınır 20 mA) ve toplam 200 mA sınırının altındadır.',
      'Bilinen iki ışıkta (bir lüksmetre ya da telefonla) R ölçülür; log R – log E doğrusunun eğimi ve noktası koda yazılır.',
    ],
    extend: [
      'Beş LED yerine OLED’de sayısal lüks ve çubuk gösterge çiz.',
      'Çalışma masası için “500 lx’in altı: ışığı artır” uyarısı veren buzzer ekle.',
      'BH1750 ekleyip iki sensörün lüks değerlerini yan yana yazdır; LDR eğrisini buna göre düzelt.',
    ],
  },

  'Eğim joystick’i: 4 yön LED’i': {
    aim: 'İki eksenli joystick’in konumunu okuyup dört yön LED’ini sürmek; ölü bölgenin ne işe yaradığını ve LED’in kolun hangi konumunda yandığını ölçmek.',
    theory: [
      'Joystick’in içinde iki potansiyometre vardır: kol sağa–sola giderken VRx, yukarı–aşağı giderken VRy gerilimi 0–5 V arasında değişir. Ortada ikisi de ≈ 2,5 V’tur.',
      'analogRead() ortada ≈ 512 okur; kod bundan 512 çıkarır ve merkezden uzaklığı bulur: x = −512 … +511.',
      'Ölü bölge: gerçek joystick bırakınca tam 512’ye dönmez. |x| ≤ 150 iken hareket yok sayılır, böylece LED kendi kendine yanıp sönmez.',
      'Kol öne itilince VRy küçülür; bu yüzden “yukarı” koşulu y < −150’dir.',
      'SW, kola bastırınca GND’ye bağlanan butondur; INPUT_PULLUP ile okunur ve dört LED’i birden yakar.',
    ],
    procedure: [
      'Projeyi çalıştır; kol ortadayken seri monitörde x ve y’nin ≈ −1 olduğunu gör. Neden tam 0 değil?',
      'Joystick’e tıkla, “X ekseni”ni %80 yap: VRx gerilimini voltmetreyle, x değerini seri monitörden oku.',
      'X’i %50’den birer birer artır; “Sağ” LED’inin yandığı ilk değeri kaydet. Aynısını sola doğru yap.',
      '“Sağ” (yeşil) ve “Yukarı” (sarı) LED’lerin akımlarını oku.',
      'X = %100, Y = %0 yap: hangi iki LED birlikte yanıyor? Bu hangi yön olur?',
      '“Kola bas (SW)” ayarını aç; yanan LED sayısını yaz.',
      'Kodda OLU değerini 20 yap ve sınırların nasıl daraldığını ölç; 500 yapınca ne olur?',
    ],
    expected: [
      B,
      ['VRx gerilimi (X ekseni %80)', V(5 * 0.8), '4,00 V'],
      ['Seri monitörde x (X ekseni %80)', String(adc(4) - 512), '306'],
      ['“Sağ” LED’inin yandığı en küçük X', pct(Math.ceil(((512 + 151) / 1023) * 100) / 100), '%65'],
      ['“Sağ” LED akımı (yeşil)', mA(pinLed('yesil')), '11,5 mA'],
      ['Kola basınca yanan LED sayısı', '4', '4'],
    ],
    errors: [
      'VRx ile VRy yer değiştirmiş → kolu sağa itince yukarı LED’i yanar → A0–A1 kablolarını değiştir.',
      'Joystick ters monte edilmiş → yönler 90° ya da 180° dönük → kabloyu değil koddaki eksen ve işaretleri değiştir.',
      'SW için INPUT yazılmış → pin boşta kalır, LED’ler rastgele yanar → INPUT_PULLUP kullan.',
      'Ölü bölge 0 → kol ortadayken bile sol LED sönük yanıp söner (−1 okunduğu için) → 50–150 arası bir ölü bölge bırak.',
    ],
    questions: [
      'x neden −512 ile +511 arasındadır, simetrik değildir?',
      '“Sol” LED’i kolun yüzde kaçından küçük konumda yanar? Hesapla.',
      'Çapraz yönlerle birlikte bu devre kaç farklı yön gösterebilir?',
      'Bu joystick ile bir robotu sürerken PWM hızını x’ten nasıl hesaplarsın?',
    ],
    answers: [
      'ADC 0–1023 arası 1024 değer verir; tam ortası 511,5’tir. 512 çıkarınca alt uç −512, üst uç +511 kalır; kol ortadayken de −1 okunur.',
      `x < −150 → N < 362 → 362/1023 = ${pct(362 / 1023, 1)}: konum %35 ve altında yanar.`,
      'Dört ana yön + dört çapraz = 8 yön; ortada hiçbiri yanmaz.',
      'Ölü bölgeden sonrası 0–255’e eşlenir: hız = map(|x|, 150, 512, 0, 255); işareti dönüş yönünü verir.',
    ],
    extend: [
      'Dört LED yerine iki servo bağla ve kamera başlığını kolla yönet.',
      'OLED’de kolun konumunu hareket eden bir nokta olarak çiz.',
      'SW’ye basınca o anki konumu “merkez” kabul eden bir kalibrasyon ekle.',
    ],
  },

  'Dokunmatik lamba: kısa dokun aç, uzun bas karart': {
    aim: 'TTP223 dokunmatik sensörle kısa dokunuşta açılıp kapanan, uzun dokunuşta parlaklığı değişen bir lamba yapmak; dokunma süresini ölçen kodu ve PWM kademelerinin akımını incelemek.',
    theory: [
      'TTP223, parmağın yaklaşmasıyla bakır alanın sığasının (elektrik yükü tutma yeteneği) değişmesini algılar. Hareketli parçası yoktur; ince plastik ya da camın arkasından da çalışır.',
      'Dokunulunca SIG = HIGH olur ve basılı tuttukça HIGH kalır; mekanik buton gibi sıçrama yapmaz.',
      'Kod dokunuşun başladığı anı millis() ile saklar. 600 ms dolunca “uzun”, dolmadan bırakılırsa “kısa” dokunuş sayılır.',
      'Kademeler PWM değerleridir: 64, 128, 255 → doluluk %25, %50, %100. Ortalama akım = tam akım × doluluk.',
      '(k + 1) % 3 işlemi 0, 1, 2, 0, 1 … biçiminde döner; üçüncü kademeden sonra başa sarar.',
    ],
    procedure: [
      'Projeyi çalıştır. Sensöre kısa dokun (aç–kapa): seri monitörde “Lamba acik” satırını gör, LED’in akımını oku.',
      'Yeniden kısa dokun: lamba söndü mü? Satır, dokunduğunda mı, bıraktığında mı yazıldı?',
      'Lamba açıkken “Dokunma”yı açık tut; “Parlaklik” satırının dokunuştan ne kadar sonra geldiğini ölç.',
      'Bırakıp yeniden uzun dokunarak %25, %50 ve %100 kademelerinde ortalama LED akımını yaz.',
      'Osiloskobu D9’a bağla; üç kademede darbenin açık kalma sürelerini karşılaştır.',
      'Kademeleri 64/128/255 yerine 16/64/255 yap: göze daha eşit adımlı görünüyor mu?',
      'Kodda 600 yerine 200 yaz: kısa dokunuş yapmak neden zorlaştı?',
    ],
    expected: [
      B,
      ['LED akımı (%100 kademe)', mA(pinLed('beyaz'), 2), '7,95 mA'],
      ['Uzun dokunuşun algılanma süresi', s(0.6), '0,60 s'],
      ['Ortalama LED akımı (%25 kademe)', mA((pinLed('beyaz') * 64) / 255, 2), '2,00 mA'],
      ['Ortalama LED akımı (%50 kademe)', mA((pinLed('beyaz') * 128) / 255, 2), '3,99 mA'],
    ],
    errors: [
      'LED PWM’siz pine (ör. D8) bağlı → %50’nin altındaki kademede söner, üstünde tam yanar → ~ işaretli D9’u kullan.',
      'uzunYapildi bayrağı silinmiş → parmak basılı kaldıkça kademe her 10 ms’de değişir, ışık titrer → uzun dokunuşu bir kez işleyen bayrağı geri koy.',
      'Uzun dokunuştan sonra bırakınca lamba kapanıyor → bırakma anı kısa dokunuş sanılmış → “!uzunYapildi” koşulunu ekle.',
      'Sensörü metal yüzeye yapıştırmak → sürekli dokunulmuş görünür → altına yalıtkan koy, açılışta parmağını üstünden çek (çip o an kendini ayarlar).',
    ],
    questions: [
      'Kademe %50’de LED gözüne yarı parlak mı görünür?',
      'Neden kısa dokunuş, dokunurken değil bırakılınca işlenir?',
      'Lamba 5 W’lık bir LED şerit olsaydı bu devrede neyi değiştirirdin?',
      'Çift dokunuşu da ayırt etmek için hangi ek bilgiyi saklaman gerekir?',
    ],
    answers: [
      'Hayır; gözün tepkisi logaritmiğe yakındır, %50 akım yaklaşık %70–75 parlak görünür. Eşit adım hissi için katlanan kademeler (6, 25, 100) seçilir.',
      'Dokunuş başladığında uzun mu kısa mı olacağı bilinmez; karar ancak 600 ms dolunca ya da parmak kalkınca verilebilir.',
      'LED yerine IRLZ44N MOSFET ve ayrı 12 V kaynak: D9 kapıyı sürer, şeridin akımı (≈ 0,4 A) MOSFET’ten geçer.',
      'Bir önceki dokunuşun bittiği an; ikinci dokunuş örneğin 300 ms içinde başlarsa çift dokunuş sayılır.',
    ],
    extend: [
      'Kademeler arasında ani geçiş yerine 200 ms’lik yumuşak geçiş ekle.',
      'Son kademeyi EEPROM’a yazıp elektrik kesilince de hatırlamasını sağla.',
      'Beyaz LED yerine NeoPixel halka kullan; uzun dokunuşta rengi değiştir.',
    ],
  },

  'Ses ölçer: mikrofonla NeoPixel VU çubuğu': {
    aim: 'Mikrofon modülünün analog çıkışını 8 LED’lik NeoPixel çubukta ses düzeyi olarak göstermek; gerilim–desibel–LED sayısı dönüşümünü hesaplayıp ölçmek ve tepe göstergesini anlamak.',
    theory: [
      'VU metre, sesin anlık düzeyini çubukla gösteren alettir. Sessizlikte AO ≈ 2,5 V’tur, ses arttıkça yükselir.',
      'Modülün eğrisi: V_AO = 5 V × (0,5 + 0,45 × (L − 30)/80); L dB cinsinden ses düzeyi (30–110).',
      'Kod ters bağıntıyla dB’yi, map(v, 620, 960, 0, 8) ile yanacak LED sayısını bulur; tam sayı bölmesi olduğundan kesir atılır.',
      'NeoPixel LED’lerin her birinin içinde sürücü vardır: tek veri teliyle (D6) sırayla renk alırlar. Kırmızı, yeşil, mavi her renk 0–255 arasındadır.',
      'Tepe göstergesi: en yüksek değer saklanır ve her 50 ms’de 0,1 azaltılır; bir LED aşağı inmesi ≈ 0,5 s sürer.',
      'Desibel logaritmiktir: her 10 dB artış, sesin gücünün 10 katına çıkması demektir.',
    ],
    procedure: [
      'Projeyi çalıştır; 45 dB’de çubuğun sönük olduğunu gör.',
      'Ses sensöründe “Ses şiddeti”ni 80 dB yap: AO gerilimini voltmetreyle ölç; seri monitördeki dB ve LED sayısını yaz.',
      'Sesi 50 dB’den birer dB artır; ilk LED’in yandığı düzeyi bul.',
      '105 dB’de yanan LED sayısını ve renklerini yaz. Kaçıncı LED’den sonra renk değişiyor?',
      'Sesi birden 45 dB’ye indir: mavi tepe noktasının aşağı inmesi kaç saniye sürdü? 8 LED için hesapladığınla karşılaştır.',
      'NeoPixel’in akımını 45, 80 ve 110 dB’de oku; Uno’nun 5 V hattından verilebilir mi?',
      'setBrightness(60) değerini 255 yap, 110 dB’de akımı yeniden oku.',
    ],
    expected: [
      B,
      ['AO gerilimi (80 dB)', V(kyAO(80)), '3,91 V'],
      ['Seri monitörde ses (80 dB)', '80 dB', '80 dB'],
      ['Yanan LED sayısı (80 dB)', String(vu(80)), '4'],
      ['Yanan LED sayısı (105 dB)', String(vu(105)), '7'],
      ['İlk LED’in yandığı ses düzeyi', `${Array.from({ length: 60 }, (_, i) => 40 + i).find((d) => vu(d) >= 1)} dB`, '57 dB'],
    ],
    errors: [
      'NeoPixel’in DIN yerine DOUT ucuna bağlamak → hiçbir LED yanmaz → ok işaretinin başladığı uç DIN’dir.',
      'Veri hattında GND ortak değil → renkler rastgele değişir → şeridin GND’sini Uno’ya bağla.',
      'serit.show() unutulmuş → renkler bellekte değişir, çubukta görünmez → her turda show() çağır.',
      'Uzun şeridi (60 LED) Uno’nun 5 V pininden beslemek → tam beyazda ≈ 3,6 A gerekir, kart sıfırlanır → ayrı 5 V kaynak kullan.',
    ],
    questions: [
      'Ses 80 dB’den 90 dB’ye çıkınca sesin gücü kaç katına çıkar? LED sayısı kaç artar?',
      'Eşik 620 hangi ses düzeyine denk gelir? Neden 512 seçilmemiş?',
      '8 LED yanıkken tepe noktası sessizlikte kaç saniyede söner?',
      'NeoPixel LED’lerden biri bozulursa sonrakiler neden çalışmaz?',
    ],
    answers: [
      `10 katına çıkar. LED sayısı ${vu(80)}’ten ${vu(90)}’e: yalnız bir LED; çubuk logaritmik ölçekte çalışır.`,
      `620/1023 × 5 = ${V((620 / 1023) * 5)} → L = 30 + (0,606 − 0,5)/0,45 × 80 ≈ ${n(30 + ((620 / 1023 - 0.5) / 0.45) * 80, 0)} dB. 512 seçilse sessiz odadaki uğultu bile LED yakardı.`,
      'Her 50 ms’de 0,1 azalır: 8/0,1 × 50 ms = 4 s (son yarım LED gösterilmediği için ≈ 3,7 s).',
      'Veri her LED’in içinden geçerek sonrakine aktarılır; biri iletmezse zincir orada kesilir.',
    ],
    extend: [
      'Son 60 saniyenin en yüksek ve ortalama değerini seri monitöre yaz; sınıf gürültüsü ölçer yap.',
      'Ses 85 dB’yi 5 saniye geçerse buzzer ile “sessiz olun” uyarısı ver.',
      'Şeridi halka yap ve sesi renk tonuyla (mavi → kırmızı) göster.',
    ],
  },

  'GPS ile eve uzaklık ve yön (haversine)': {
    aim: 'GPS konumundan eve kalan uzaklığı ve eve dönüş yönünü hesaplayan bir cihaz yapmak; haversine formülünü elle doğrulamak, enlem ve boylam derecelerinin neden farklı uzunlukta olduğunu göstermek.',
    theory: [
      'Dünya yüzeyinde iki nokta arasındaki en kısa yol büyük daire yayıdır. Haversine formülü bu yayı enlem ve boylam farkından bulur; Dünya yarıçapı 6371 km alınır.',
      'Enlemde 1° her yerde ≈ 111,2 km’dir. Boylamda ise enlemin kosinüsüyle küçülür: 39,9° enleminde 111,2 × cos 39,9° ≈ 85,3 km.',
      'Kerteriz (yön açısı), kuzeyden başlayıp saat yönünde ölçülür: 0° K, 90° D, 180° G, 270° B. atan2() açıyı −180…+180 verir, eksi ise 360 eklenir.',
      'Program açılıştaki ilk geçerli konumu “ev” olarak saklar. Uno yeniden başlatılırsa yeni konum ev olur.',
      'd > 5 koşulu: GPS birkaç metre oynadığı için evin çok yakınında yön yazılmaz.',
    ],
    procedure: [
      'Projeyi çalıştır, “Ev kaydedildi” ve “Eve: 0 m” satırlarını gör.',
      'GPS modülünde “Enlem”i 39,9308 yap (0,0100° kuzey). Eve uzaklığı ve dönüş yönünü yaz.',
      'Aynı uzaklığı elle hesapla: 0,01° × 111,2 km. Fark var mı?',
      'Enlemi 39,9208’e geri al, “Boylam”ı 32,8641 yap (0,0100° doğu). Aynı açı farkı neden daha kısa uzaklık verdi?',
      'Enlem ve boylamı birlikte artır; uzaklığı Pisagor bağıntısıyla, yönü tablodan tahmin edip karşılaştır.',
      'Bulunduğun yer uzaktayken Uno’yu sıfırla: “ev” neresi oldu?',
      'Telefonda “Telefonun sensörünü kullan: konum” ile dışarıda yürüyerek dene.',
    ],
    expected: [
      B,
      ['Eve uzaklık (enlem +0,0100°)', `${n(yay, 0)} m`, '1112 m'],
      ['Eve dönüş yönü (enlem +0,0100°)', '180°', '180°'],
      ['Eve uzaklık (boylam +0,0100°)', `${n(yay * cosAnkara, 0)} m`, '853 m'],
      ['Eve dönüş yönü (boylam +0,0100°)', '270°', '270°'],
    ],
    errors: [
      'Açıları radyana çevirmeden sin() ve cos() kullanmak → uzaklık binlerce km çıkar → her açıyı rad() ile çevir.',
      'Uzaklığı düz Pisagor ile (boylamı kosinüsle çarpmadan) hesaplamak → doğu–batı yönünde %30 fazla çıkar → haversine ya da kosinüs düzeltmesi kullan.',
      'kerteriz() içinde konumların sırasını değiştirmek → yön 180° ters, evden uzağa götürür → önce bulunduğun yer, sonra ev.',
      'Uydu kilidi beklenmeden ev kaydetmek → ilk kötü konum ev olur, sonraki hesaplar onlarca metre kayar → en az 6 uydu ve birkaç saniye bekle.',
    ],
    questions: [
      '0,0100° boylam farkı ekvatorda ve 60° enleminde kaç metredir?',
      '3 km kuzeydeki evine 5 km/sa hızla kaç dakikada yürürsün? Kod bunu nasıl yazdırabilir?',
      'Uno’da double 32 bittir (≈ 7 anlamlı basamak). 39,92080 gibi bir enlemde en küçük adım kaç metre eder?',
      'Elektrik kesilince evin unutulmaması için ne yaparsın?',
      'Cihaz “yön: 217 GB” yazıyor. Eve göre sen hangi yöndesin?',
    ],
    answers: [
      `Ekvatorda ${n(yay, 0)} m, 60° enleminde bunun yarısı: ${n(yay * 0.5, 0)} m.`,
      '3/5 saat = 36 dakika. Kodda süre = d / 1000 / hız × 60; hız yerine gps.speed.kmph() kullanılabilir.',
      '40 dolayında float adımı ≈ 0,0000038°, yani ≈ 0,4 m. GPS’in kendi hatasından küçük olduğundan yeterlidir.',
      'Ev konumu EEPROM’a yazılır, setup() içinde okunur; yeni ev yalnız bir butona basılınca kaydedilir.',
      'Dönüş yönü 217° (güneybatı) ise sen evin tam tersindesin: 217 − 180 = 37°, kuzeydoğusundasın.',
    ],
    extend: [
      'QMC5883L ekleyip bakılan yön ile kerterizin farkını bul; servo kolu evi göstersin.',
      'Eve 50 m kala buzzer ile haber ver.',
      'Uzaklığı ve yönü OLED’de ok işaretiyle göster, evi bir butonla kaydet.',
    ],
  },

  // ---------------------------------------------------------------- Güç elektroniği (3)
  'Güç bütçesi: 12 V adaptörde fan, LED’ler ve 5 V hat': {
    aim: 'Bir 12 V adaptörden beslenen fan, iki LED ve 5 V’luk hattın akımlarını tek tek hesaplayıp toplamak, ölçümle karşılaştırmak ve uygun adaptör gücünü seçmek.',
    theory: [
      'Güç bütçesi, bir sistemdeki her parçanın en çok çektiği akımın ve gücün listesidir. Kaynak, toplamın üstüne en az %30 pay eklenerek seçilir.',
      'Paralel kolların akımları toplanır (Kirchhoff akım yasası): I_toplam = I_fan + I_LED1 + I_LED2 + I_7805.',
      '7805 doğrusal regülatördür: 5 V hattın akımı olduğu gibi 12 V’tan çekilir, üstüne ≈ 5 mA eklenir. Aradaki 7 V ısıya dönüşür.',
      'LED kolları: I = (12 − V_LED) / 1 kΩ. MCU yerine konan 100 Ω’luk direnç 5 V / 100 Ω = 50 mA çeker.',
      'Adaptörün iç direnci (≈ 0,3 Ω) yüzünden yük altında gerilim 12 V’un biraz altındadır.',
    ],
    design: [
      D,
      ['Fan', mA(fan(11.94), 0), '12 V’ta sürekli çalışma akımı'],
      ['İki LED', mA(led(11.94, 'yesil', 1000) + led(11.94, 'kirmizi', 1000), 0), '1 kΩ dirençlerle, gösterge için yeterli'],
      ['5 V hat', '50 + 5 mA', 'MCU + regülatörün kendi akımı'],
      ['Adaptör', '12 V, en az 0,3 A', 'Toplam 0,18 A + %50 pay; piyasada 0,5 A hazır değerdir'],
    ],
    procedure: [
      'Projeyi çalıştırmadan önce her kolun akımını kâğıtta hesapla ve bir bütçe tablosu yap.',
      'Çalıştırıp A1 ampermetresinden toplam akımı oku; tablondaki toplamla karşılaştır.',
      'Fana, LED’lere ve 7805’e tıklayarak kol akımlarını yaz; toplamlarının A1’i verdiğini denetle.',
      'S1’i aç (fan kapalı): toplam ne kadar azaldı? Bu azalma fanın akımına eşit mi?',
      '7805’in ısısını oku. MCU direncini 50 Ω, 25 Ω ve 10 Ω yapıp ısının nasıl arttığını tabloya yaz; ne zaman uyarı geliyor?',
      'Adaptörün verdiği toplam gücü ve bunun ne kadarının ısı olarak kaybolduğunu hesapla.',
    ],
    expected: [
      B,
      ['Toplam akım (fan açık)', mA(fan(11.94) + led(11.94, 'yesil', 1000) + led(11.94, 'kirmizi', 1000) + 0.055, 0), '183 mA'],
      ['Fan akımı', mA(fan(11.94), 0), '109 mA'],
      ['İki LED’in toplam akımı', mA(led(11.94, 'yesil', 1000) + led(11.94, 'kirmizi', 1000)), '19,9 mA'],
      ['7805’in ısıya çevirdiği güç', W((11.94 - 5) * 0.05), '0,347 W'],
      ['Toplam akım (fan kapalı)', mA(led(11.94, 'yesil', 1000) + led(11.94, 'kirmizi', 1000) + 0.055), '74,9 mA'],
    ],
    errors: [
      'Fanın yalnız çalışma akımını hesaba katmak → kalkışta birkaç kat akım çeker, küçük adaptör kapanır → bütçeye kalkış akımını ayrı satır yaz.',
      '5 V hattın gücünü 5 V × I diye toplamak → 7805’in 12 V’tan aynı akımı çektiği unutulur, toplam güç eksik çıkar → 12 V × I kullan.',
      'Ampermetreyi yalnız fan koluna koymak → toplam sanılan değer eksik okunur → toplam için adaptörün çıkışına seri bağla.',
      'Adaptörü tam toplam kadar seçmek → sürekli tam yükte ısınır ve erken bozulur → en az %30–50 pay bırak.',
    ],
    questions: [
      'Adaptörden çekilen toplam güç kaç watt’tır? Yılda (sürekli çalışırsa) kaç kWh eder?',
      '5 V hattında 300 mA gerekseydi 7805’in ısısı ne olurdu? Hangi çözümü seçerdin?',
      'Bu bütçede en çok hangi parçadan kazanç sağlanır?',
      'Aynı sistemi 12 V, 7 Ah aküyle beslesen kaç saat çalışır (akünün yarısını kullanarak)?',
      'Buck dönüştürücü kullanılsaydı 5 V hat 12 V’tan yaklaşık kaç mA çekerdi?',
    ],
    answers: [
      `11,94 × 0,183 = ${W(11.94 * 0.1833)}; × 8760 sa = ${n((11.94 * 0.1833 * 8760) / 1000, 1)} kWh.`,
      `(11,9 − 5) × 0,3 = ${W(6.9 * 0.3, 1)}: soğutucusuz çok ısınır. Buck modülü (MP1584 ya da LM2596) seçilir; kaybı ≈ 0,3 W’a iner.`,
      'Fan: toplam akımın yaklaşık %60’ı. Sıcaklığa göre çalıştırmak bütün öteki önlemlerden etkilidir.',
      `3,5 Ah / 0,183 A ≈ ${n(3.5 / 0.1833, 0)} saat.`,
      `P = 5 × 0,05 = 0,25 W → 0,25/(12 × 0,85) + 5 mA ≈ ${mA(buckIn(0.25, 12), 0)}; 55 mA yerine yaklaşık yarısı.`,
    ],
    extend: [
      '7805’i MP1584 ile değiştir; toplam akımı ve ısıyı yeniden ölç.',
      'Fan koluna sigorta (0,25 A), ana hatta 0,5 A sigorta ekleyip korumayı bölümlere ayır.',
      'MCU direncinin yerine Uno ve sensör koy; gerçek 5 V akımını bütçeye yaz.',
    ],
  },

  // ---------------------------------------------------------------- Lehim atölyesi (3)
  'Lehim dumanı emici kartı (şeritli pertinaks)': {
    aim: 'Lehim yaparken dumanı çeken 12 V’luk fan için anahtarlı ve göstergeli küçük bir güç kartı lehimlemek; kolların akımlarını hesaplayıp ölçmek.',
    safety: [
      'Lehim dumanı reçine buharıdır, astımı tetikleyebilir: emici çalışsa da yüzünü eklemin üstüne eğme, odayı havalandır.',
      '12 V kaynak 1 A’den fazla verebilir; + ve − şeritlerini kısa devre etme, lehimlerken kaynağı kapat.',
      'Fan kanadına parmağını ve kablo ucunu yaklaştırma.',
    ],
    theory: [
      'Kart dört şeritten oluşur: B = +12 V, F = anahtardan sonraki +, H = −, J = LED anodu.',
      'Anahtar B ile F arasındadır; fan ve LED kolu F’den beslendiği için ikisi birlikte açılıp kapanır.',
      'LED kolu: I = (12 V − 2,2 V) / 1 kΩ. 12 V’ta direncin gücü (9,8 V)² / 1 kΩ ≈ 0,1 W’tır.',
      'Fan motoru dönmeye başlayınca akımı sabitlenir (≈ 0,11 A). Şerit bakırı 1 A’e kadar rahatça taşır; bu kartta çok az zorlanır.',
      'Dumanı üflemek değil çekmek gerekir: fan, arkasındaki karbon süzgeçten geçirip dışarı atmalıdır.',
    ],
    design: [
      D,
      ['R1', '1 kΩ', 'LED ≈ 10 mA; 470 Ω seçilirse 0,2 W ile direnç ısınır'],
      ['Kaynak', '12 V, en az 0,3 A', 'Fanın kalkış akımı için pay'],
      ['Şerit', 'B, F, H, J', 'Aralarda boş şerit bırakıldı: köprü tehlikesi azalır'],
    ],
    procedure: [
      'Kartı incele: anahtarın B6–F6, R1’in F10–J10, LED’in J13–H13’te olduğunu bul. Boş kalan şeritler neden yararlı?',
      'R1’i, LED’i ve anahtarı bu sırayla lehimle; anahtarın plastik gövdesini ısıtmadan çalış.',
      'Kaynak kablolarını B1 ve H1’e, fan kablolarını F18 ve H18’e lehimle. Kablo ucunu önce kalayla, sonra deliğe tak.',
      'Özetten on eklemi say; fan ve LED çalışmalıdır.',
      'Fanın, LED’in ve kaynağın akımını oku, toplamı denetle.',
      'Anahtarı aç: hangi akımlar sıfırlandı?',
      'Fan kablolarını ters çevirip dene: bu fan modelinde ne oluyor? Gerçek fanlarda sonuç neye bağlıdır?',
    ],
    expected: [
      B,
      ['Kart özetindeki eklem sayısı', String(2 + 2 + 2 + 2 + 2), '10'],
      ['Fan akımı', mA(fan(12), 0), '109 mA'],
      ['LED akımı', mA(led(12, 'yesil', 1000)), '9,8 mA'],
      ['Kaynaktan çekilen akım', mA(fan(12) + led(12, 'yesil', 1000), 0), '119 mA'],
      ['Kaynaktan çekilen akım (anahtar açık)', mA(0), '0,0 mA'],
    ],
    errors: [
      'Anahtarın iki bacağı aynı şeritte → fan ya hiç durmaz ya hiç çalışmaz → anahtarı B–F yönünde tak.',
      'Fan kablosu yanlışlıkla B şeridine lehimlenmiş → anahtar kapansa da fan döner, LED söner → kabloyu F’ye taşı.',
      'Kalın kablo yeterince ısıtılmamış → soğuk eklem, fan titreşince durur → kabloyu önceden kalayla ve daha uzun ısıt.',
      'LED ters → fan çalışır ama gösterge yanmaz → uzun bacak J şeridinde olmalı.',
    ],
    questions: [
      'LED kolundaki direncin gücünü hesapla; 0,25 W’lık direnç yeterli mi?',
      'Emici günde 1 saat çalışsa yılda kaç Wh harcar?',
      'Fanın arkasına karbon süzgeç takınca hava akışı azalır. Fanın akımı ve sesi nasıl değişebilir?',
      'LED’i anahtardan önceye (B şeridine) bağlasan ne anlam taşırdı?',
    ],
    answers: [
      `P = 9,8²/1000 = ${W(9.8 ** 2 / 1000, 3)}; anma gücünün %40’ı, yeterlidir.`,
      `12 × 0,119 × 365 = ${n(12 * 0.119 * 365, 0)} Wh ≈ 0,5 kWh.`,
      'Direnç artınca hava akışı düşer; pervane daha az hava itince motor çoğunlukla biraz hızlanır ve sesi tizleşir. Daha büyük basınçlı (radyal) fan seçilir.',
      '“Kaynak bağlı” göstergesi olurdu: fan kapalıyken de yanar. Şimdiki yerinde “fan çalışıyor” demektir.',
    ],
    extend: [
      'Anahtar yerine potansiyometreli 555 PWM devresi koyup fan hızını ayarla.',
      'Fan çıkışına 1N4007 ekleyerek geri tepme gerilimini bastır.',
      'Fanı, havya standındaki bir reed anahtarla otomatik çalıştır: havya kalkınca aç.',
    ],
  },

  'PCB’ye hazır alacakaranlık anahtarı': {
    aim: 'LDR ve BC547’li alacakaranlık anahtarının şemasını doğrulayıp baskı devre kartına dönüştürmek; üretimden önce hesapların tuttuğunu ölçmek, kartı yönlendirip Gerber dosyasını hazırlamak.',
    theory: [
      'R1 (47 kΩ) + hatta, LDR − hattadır; ortak uçları Q1’in bazına gider: V_B = 9 V × R_LDR / (47 kΩ + R_LDR).',
      'Aydınlıkta V_B 0,6 V’un altındadır, transistör kesimdedir. Karanlıkta baz akımı (9 − 0,72)/47 kΩ akar ve LED yanar.',
      'Aynı devrenin 10 kΩ’lu sürümü ≈ 240 lx’te konum değiştirirken 47 kΩ’lu bu sürüm ≈ 35 lx’te, yani gerçekten alacakaranlıkta değiştirir.',
      'Bekleme akımı küçüktür: aydınlıkta yalnız R1 + LDR kolundan ≈ 0,19 mA geçer.',
      'PCB üretim dosyası Gerber’dir: her katman (üst bakır, alt bakır, maske, beyaz baskı) ve delikler ayrı dosyadır. DRC (tasarım kuralı denetimi) yolların çok yakın ya da bağlantıların eksik olup olmadığına bakar.',
    ],
    design: [
      D,
      ['R1', '47 kΩ', '35 lx eşiği: 0,65 V için R_LDR = 47 × 0,65/8,35 ≈ 3,7 kΩ'],
      ['R2', '470 Ω', '(9 − 2,05 − 0,1)/470 ≈ 14,6 mA'],
      ['Yol genişliği', '≥ 0,3 mm', '15 mA için bol; üretimi kolay'],
    ],
    procedure: [
      'Projeyi çalıştır (300 lx). LDR’ye tıklayıp baz gerilimini, pile tıklayıp bekleme akımını yaz.',
      '“Ortam ışığı”nı 0 yap; LED akımını, Q1’in V_CE ve baz akımını oku.',
      'Işığı 0’dan 10’ar lx, LED sönmeye yaklaşınca birer lx artırıp LED akımının 1 mA’in altına indiği ilk değeri bul.',
      '“Dışa aktar…” menüsünden “PCB tasarla (Gerber)…”yi aç. “Otomatik yerleştir”, ardından “Otomatik yönlendir” düğmelerine bas.',
      '“Tasarım kuralı denetimi (DRC)” listesinde hata olmadığını ve “Ağlar” listesindeki her ağın bağlandığını denetle.',
      'LDR’yi kartın kenarına, LED’den uzağa sürükle; yolları silip yeniden yönlendir. Bu yer değişimi neden önemlidir?',
      '“3B önizleme” ile kartı incele, sonra “Gerber indir (.zip)” ile paketi al ve içindeki dosyaların adlarını yaz.',
    ],
    expected: [
      B,
      ['Baz gerilimi (300 lx)', V((9 * ldr(300)) / (47000 + ldr(300)), 3), '0,124 V'],
      ['Pil akımı (300 lx)', mA(9 / (47000 + ldr(300)), 3), '0,189 mA'],
      ['LED akımı (0 lx)', mA((9 - VF.sari - 0.1) / 470), '14,6 mA'],
      ['Baz akımı (0 lx)', mA((9 - 0.72) / 47000, 3), '0,175 mA'],
      ['LED’in söndüğü ışık', `${n(ldrLux((47000 * 0.65) / (9 - 0.65)), 0)} lx`, '34 lx'],
    ],
    errors: [
      'LED’i LDR’nin yanına yerleştirmek → LED yanınca LDR aydınlık görür, ışık titrer → kartta iki ucu birbirinden uzaklaştır, LDR’yi dışa bakıtır.',
      'Q1’in ayak izinde C–B–E sırasını denetlememek → kart üretilir ama transistör ters oturur → BC547’nin bacak sırasını veri sayfasından karşılaştır.',
      'DRC uyarısını önemsemeden Gerber indirmek → kopuk yol ya da kısa devreyle beş kart gelir → listede uyarı kalmayana kadar düzelt.',
      'Pil bağlantısına + ve − yazmamak → ters bağlama → beyaz baskıya kutup işaretini koy.',
    ],
    questions: [
      '500 mAh’lik pil, hiç karanlık olmasa kaç gün dayanır? Gecede 10 saat yanarsa?',
      'Zorlanmış β = I_C / I_B kaçtır? R1 neden 470 kΩ yapılmamalıdır?',
      'LED 30 lx’te hâlâ ≈ 3 mA, 34 lx’te 1 mA’in altında akım geçiriyor. Bu kademeli geçişi keskinleştirmek için ne eklenir?',
      'Bir PCB’nin iki katmanlı olması bu altı parçalı devrede gerekli midir?',
      'Üretimden önce prototipi breadboardda denemek neyi kazandırır?',
    ],
    answers: [
      `Bekleme: 500/0,189 = 2646 saat ≈ ${n(500 / 0.1888 / 24, 0)} gün. Gecede 10 saat × 14,8 mA = 148 mAh: yalnız 3–4 gece. LED akımını azaltmak en büyük kazancı verir.`,
      `14,6/0,175 ≈ ${n(14.6 / 0.175, 0)}; BC547’nin β’sı (200+) bunun üstündedir, doyum sağlanır. 470 kΩ’da I_B 0,018 mA’e iner, gereken β ≈ 830 olur ve LED sönük kalır.`,
      'Baz gerilimi 0,68 V’tan 0,65 V’a inerken kolektör akımı yavaş yavaş azalır, çünkü devrede geri besleme yoktur. İkinci bir transistörle histerezis (Schmitt tetikleyici) eklenirse LED bir anda konum değiştirir.',
      'Hayır; altı parça tek katmanda yol kesişmeden bağlanabilir. İki katman, GND alanı bırakmak ve daha küçük kart yapmak için kullanılır.',
      'Eşik ışığı, parlaklık ve bacak sırası hatasını ucuzken bulursun; üretilmiş kartta aynı hata yeni bir sipariş ve bir–iki hafta demektir.',
    ],
    extend: [
      'R1 yerine 100 kΩ trimpot koy ve kartı yeniden yönlendir; eşik ayarlanabilir olsun.',
      'İkinci transistörle histerezis ekle; LED’in eşikte titremesini önle.',
      'Şemaya pil yuvası ve anahtar ekleyip kartın ölçüsünü 30 × 30 mm’ye sığdırmayı dene.',
    ],
  },
};
