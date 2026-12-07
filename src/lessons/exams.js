// Seviye sınavları: her seviyenin ders sınavlarındaki soruların yanına seviyeye özel ek sorular.
// Sınav = havuzdan rastgele 10 soru, geçme notu %70.
import { LESSONS, LEVELS } from './index.js';

export const PASS = 0.7;
export const EXAM_SIZE = 10;

export const EXTRA = {
  1: [
    { q: 'Bir devrede akımın akması için ne gerekir?', options: ['Yalnızca bir pil', 'Kapalı bir yol ve bir gerilim kaynağı', 'Yalnızca kablo', 'Bir direnç'], answer: 1, explain: 'Kaynak itici kuvveti (gerilimi) sağlar, kapalı yol akımın geri dönmesini.' },
    { q: 'Multimetreyle akım ölçerken alet devreye nasıl bağlanır?', options: ['Paralel', 'Seri', 'Fark etmez', 'Toprağa'], answer: 1, explain: 'Akım aletin içinden geçmeli: seri bağlanır.' },
    { q: 'Kırmızı-kırmızı-kahverengi-altın bantlı direnç kaç Ω?', options: ['22 Ω', '220 Ω', '2,2 kΩ', '221 Ω'], answer: 1, explain: '2, 2, ×10 → 220 Ω ±%5.' },
    { q: 'Kısa devrede pil neden ısınır?', options: ['Gerilim artar', 'Çok büyük akım iç dirençte ısıya dönüşür', 'Pil şarj olur', 'Direnç artar'], answer: 1, explain: 'P = I²·r: büyük akım iç dirençte ısı üretir.' },
    { q: '1,5 V’luk 4 pil seri bağlanırsa toplam gerilim?', options: ['1,5 V', '3 V', '6 V', '0,375 V'], answer: 2, explain: 'Seri bağlı kaynakların gerilimleri toplanır.' },
  ],
  2: [
    { q: '12 V’ta 4 Ω’luk dirençten geçen akım?', options: ['48 A', '3 A', '0,33 A', '16 A'], answer: 1, explain: 'I = V / R = 12 / 4 = 3 A.' },
    { q: '100 Ω ve 300 Ω seri bağlıysa eşdeğer direnç?', options: ['75 Ω', '200 Ω', '400 Ω', '30 kΩ'], answer: 2, explain: 'Seride toplanır.' },
    { q: '6 Ω ve 3 Ω paralel bağlıysa eşdeğer direnç?', options: ['9 Ω', '2 Ω', '4,5 Ω', '18 Ω'], answer: 1, explain: '6·3 / (6+3) = 2 Ω.' },
    { q: 'Bir düğüme 2 A ve 3 A giriyorsa, çıkan akımların toplamı?', options: ['1 A', '5 A', '6 A', '0 A'], answer: 1, explain: 'Kirchhoff akım yasası: giren = çıkan.' },
    { q: '5 V’ta 0,2 A çeken bir cihazın gücü?', options: ['25 W', '1 W', '0,04 W', '5,2 W'], answer: 1, explain: 'P = V·I = 5 × 0,2 = 1 W.' },
  ],
  3: [
    { q: 'Breadboard’un ortasındaki kanalın amacı?', options: ['Süs', 'Entegrelerin iki sıra bacağını ayırmak', 'Toprak hattı', 'Soğutma'], answer: 1, explain: 'Entegre kanalın üstüne oturur, karşılıklı bacaklar kısa devre olmaz.' },
    { q: 'Diyot ters yönde bağlanırsa (normal kullanımda)?', options: ['Akım çok artar', 'Akım neredeyse geçmez', 'Işık verir', 'Patlar'], answer: 1, explain: 'Ters kutuplanmada yalıtımdadır (kırılma gerilimine kadar).' },
    { q: '9 V’tan kırmızı LED’e (1,9 V) 15 mA için seri direnç yaklaşık?', options: ['47 Ω', '470 Ω', '4,7 kΩ', '600 kΩ'], answer: 1, explain: '(9 − 1,9) / 0,015 ≈ 473 Ω.' },
    { q: 'Kondansatör DC’de tam dolduktan sonra nasıl davranır?', options: ['Kısa devre', 'Açık devre', 'Direnç', 'Kaynak'], answer: 1, explain: 'Dolunca akım akmaz.' },
    { q: 'LDR’nin direnci ışık arttıkça?', options: ['Artar', 'Azalır', 'Değişmez'], answer: 1, explain: 'Işık yük taşıyıcı üretir: direnç düşer.' },
  ],
  4: [
    { q: 'Transistör anahtar olarak kullanılırken tam açıkken hangi bölgededir?', options: ['Kesim', 'Aktif', 'Doyum', 'Kırılma'], answer: 2, explain: 'Doyumda Vce ≈ 0,2 V: kapalı anahtar gibi.' },
    { q: 'β = 100, Ib = 0,5 mA ise (aktif bölgede) Ic?', options: ['0,5 mA', '5 mA', '50 mA', '500 mA'], answer: 2, explain: 'Ic = β·Ib = 50 mA.' },
    { q: 'MOSFET’in kapısından (gate) ne kadar DC akım akar?', options: ['Çok büyük', 'Neredeyse hiç', 'Drain akımı kadar', 'Baz akımı kadar'], answer: 1, explain: 'Kapı yalıtılmıştır.' },
    { q: '7805 regülatörün girişine 12 V, yüke 0,5 A veriliyorsa ısı kaybı?', options: ['2,5 W', '3,5 W', '6 W', '0,5 W'], answer: 1, explain: '(12 − 5) × 0,5 = 3,5 W.' },
    { q: 'Motora ters paralel diyot neden bağlanır?', options: ['Hızı artırmak', 'Kesilme anındaki gerilim darbesini söndürmek', 'Yönü değiştirmek', 'Akımı ölçmek'], answer: 1, explain: 'Bobin akımı aniden kesilince yüksek gerilim oluşur; diyot ona yol verir.' },
  ],
  5: [
    { q: 'Şebekede 230 V (RMS) için tepe değeri yaklaşık?', options: ['230 V', '163 V', '325 V', '460 V'], answer: 2, explain: '230 × √2 ≈ 325 V.' },
    { q: '50 Hz’lik sinyalin periyodu?', options: ['50 ms', '20 ms', '5 ms', '2 ms'], answer: 1, explain: 'T = 1 / 50 = 0,02 s.' },
    { q: 'Köprü doğrultucuda kaç diyot vardır?', options: ['1', '2', '4', '6'], answer: 2, explain: 'Dört diyot iki yarım dalgayı da kullanır.' },
    { q: 'RC alçak geçiren filtrede R = 1 kΩ, C = 1 µF ise kesim frekansı yaklaşık?', options: ['16 Hz', '159 Hz', '1,6 kHz', '1 MHz'], answer: 1, explain: '1 / (2π · 1000 · 10⁻⁶) ≈ 159 Hz.' },
    { q: 'Trafo 230 V’u 12 V’a düşürüyorsa sarım oranı (N1:N2) yaklaşık?', options: ['1:19', '19:1', '12:230', '1:1'], answer: 1, explain: '230 / 12 ≈ 19.' },
  ],
  6: [
    { q: 'NAND kapısının iki girişi de 1 iken çıkışı?', options: ['1', '0', 'Belirsiz'], answer: 1, explain: 'AND’in tersi: 1·1 = 1 → 0.' },
    { q: 'Uno’da analogRead(A0) 1023 döndürüyorsa A0’daki gerilim yaklaşık?', options: ['0 V', '2,5 V', '5 V', '10 V'], answer: 2, explain: '1023 tam ölçektir.' },
    { q: 'analogWrite(9, 127) yaklaşık doluluk oranı?', options: ['%12,7', '%25', '%50', '%100'], answer: 2, explain: '127 / 255 ≈ %50.' },
    { q: 'Kesme (interrupt) kullanmanın avantajı?', options: ['Kodu kısaltır', 'Olayı anında yakalar, yoklama gerektirmez', 'Pini hızlandırır', 'Güç tüketimini artırır'], answer: 1, explain: 'Donanım olayı anında ISR’yi çalıştırır.' },
    { q: 'Raspberry Pi GPIO pinleri hangi gerilimle çalışır?', options: ['5 V', '3,3 V', '12 V', '1,8 V'], answer: 1, explain: '3,3 V; 5 V verilirse zarar görür.' },
  ],
  7: [
    { q: '`for (int i = 0; i < 3; i++)` döngüsü bittiğinde i kaçtır? (döngü dışında tanımlıysa)', options: ['2', '3', '4', '0'], answer: 1, explain: 'i = 3 olunca koşul yanlış olur ve döngü biter.' },
    { q: 'delay() yerine millis() kullanmanın temel faydası?', options: ['Daha doğru saat', 'Program beklerken başka işleri de yapabilir', 'Daha az bellek', 'Daha hızlı derleme'], answer: 1, explain: 'Bloklamayan zamanlama.' },
    { q: '`int notlar[5]` dizisinin geçerli indeksleri?', options: ['1–5', '0–4', '0–5', '1–4'], answer: 1, explain: '0’dan başlar.' },
    { q: 'Bir butonun basılma ANINI yakalamak için ne gerekir?', options: ['delay', 'Önceki durumu saklamak', 'analogRead', 'Serial.begin'], answer: 1, explain: 'Kenar algılama: önceki ≠ şimdiki.' },
    { q: 'Histerezisli termostatta iki eşik neden kullanılır?', options: ['Daha hızlı ısıtmak', 'Eşik çevresinde sürekli aç/kapa yapmayı önlemek', 'Daha az kod', 'Sensörü korumak'], answer: 1, explain: 'Ölü bant titreşimi engeller.' },
  ],
  8: [
    { q: 'HC-SR04 ile 40 cm uzaklıktaki engelde ECHO süresi yaklaşık?', options: ['580 µs', '2320 µs', '4000 µs', '40 ms'], answer: 1, explain: '40 × 58 = 2320 µs.' },
    { q: 'Servo 0° için yaklaşık kaç ms darbe ister?', options: ['0', '1', '1,5', '20'], answer: 1, explain: '1 ms → 0°, 2 ms → 180°.' },
    { q: 'I2C LCD için Arduino Uno’da kaç sinyal kablosu gerekir?', options: ['1', '2', '8', '16'], answer: 1, explain: 'SDA ve SCL (+ VCC ve GND).' },
    { q: 'Röle modülünde yük hangi uçlar arasına bağlanır ki röle çekince çalışsın?', options: ['NC–COM', 'NO–COM', 'VCC–GND', 'IN–GND'], answer: 1, explain: 'NO, röle çekince COM’a bağlanır.' },
    { q: 'PIR sensörünün çıkışı hareket bittikten sonra neden bir süre HIGH kalır?', options: ['Arıza', 'Ayarlanabilir bekleme (hold) süresi', 'Isınma', 'Pil zayıf'], answer: 1, explain: 'Trimpotla ayarlanan bekleme süresi titreşimi önler.' },
  ],
  9: [
    { q: 'Aynı I2C hattına bağlı iki cihazı birbirinden ayıran şey?', options: ['Kablo rengi', 'Adresleri', 'Baud hızları', 'CS pinleri'], answer: 1, explain: 'Her I2C cihazının benzersiz adresi vardır.' },
    { q: 'SPI’de 3 cihaz için kaç CS teli gerekir?', options: ['1', '2', '3', '0'], answer: 2, explain: 'Her cihaza bir CS.' },
    { q: 'UART’ta 19200 baud ile saniyede kaç karakter gider?', options: ['192', '1920', '19200', '2400'], answer: 1, explain: '19200 / 10 = 1920.' },
    { q: 'Elektrik kesilince de doğru tarihi bilmek için ne gerekir?', options: ['millis()', 'Pilli RTC (DS3231)', 'SD kart', 'EEPROM'], answer: 1, explain: 'RTC kendi pili ve kristaliyle zamanı tutar.' },
    { q: 'Kilometrelerce uzağa az enerjiyle veri göndermek için en uygun?', options: ['nRF24', 'Bluetooth', 'LoRa', 'I2C'], answer: 2, explain: 'LoRa uzun menzil, düşük güç.' },
  ],
  10: [
    { q: '12 V’tan 3,3 V, 0,2 A için doğrusal regülatörün ısısı?', options: ['0,66 W', '1,74 W', '2,4 W', '0,2 W'], answer: 1, explain: '(12 − 3,3) × 0,2 = 1,74 W.' },
    { q: 'Verimi %90 olan buck 5 V 1 A veriyor, girişi 12 V. Giriş akımı yaklaşık?', options: ['1 A', '0,46 A', '0,9 A', '2,4 A'], answer: 1, explain: '5 W / 0,9 / 12 ≈ 0,46 A.' },
    { q: '2500 mAh pil 250 mA’lik yükü (kayıpsız) kaç saat besler?', options: ['1', '10', '25', '100'], answer: 1, explain: '2500 / 250 = 10 saat.' },
    { q: 'Arduino ile 12 V yük sürerken MOSFET gate’ine neden pull-down direnci konur?', options: ['Hız için', 'Pin boştayken yük kendiliğinden açılmasın', 'Akımı artırmak için', 'Gerek yoktur'], answer: 1, explain: 'Güvenli varsayılan: kapalı.' },
    { q: 'H-köprüde aynı taraftaki iki anahtarın birlikte kapanmasına ne denir?', options: ['Fren', 'Shoot-through (kısa devre)', 'PWM', 'Rejeneratif'], answer: 1, explain: 'Besleme doğrudan GND’ye bağlanır.' },
  ],
  11: [
    { q: 'Tasarım döngüsünün doğru sırası?', options: ['Test → şema → gereksinim', 'Gereksinim → blok şema → şema → prototip → test', 'Prototip → gereksinim → şema', 'Şema → test → gereksinim'], answer: 1, explain: 'Önce ne istendiği, en son doğrulama.' },
    { q: '5 V, 47 Ω dirençte P ≈ 0,53 W. %50 payla hangi anma gücü?', options: ['0,25 W', '0,5 W', '1 W', '2 W (ya da üstü)'], answer: 3, explain: '2 × 0,53 = 1,06 W → 1 W sınırda; 2 W güvenli.' },
    { q: 'Bir dijital girişi tanımlı tutmak için ne kullanılır?', options: ['Kondansatör', 'Pull-up ya da pull-down direnci', 'Diyot', 'Sigorta'], answer: 1, explain: 'Yüzen girişi önler.' },
    { q: 'Toplam akım 200 mA, 2000 mAh pil (%80 kullanılabilir). Ömür?', options: ['4 saat', '8 saat', '10 saat', '16 saat'], answer: 1, explain: '1600 / 200 = 8 saat.' },
    { q: 'PCB’de dekuplaj kondansatörü nereye konur?', options: ['Kart kenarına', 'Entegrenin besleme pinlerinin dibine', 'Konektöre', 'Fark etmez'], answer: 1, explain: 'Kısa akım döngüsü.' },
  ],
  12: [
    { q: 'Park sensöründe `if (cm < 20) … else if (cm < 60) …` için cm = 20 hangi dala girer?', options: ['İlk', 'İkinci', 'else', 'Hiçbiri'], answer: 1, explain: '20 < 20 yanlış, 20 < 60 doğru.' },
    { q: 'Akıllı ışıkta lamba = karanlık VE hareket. Kaç giriş kombinasyonunda lamba yanar?', options: ['1', '2', '3', '4'], answer: 0, explain: 'Dört kombinasyondan yalnızca biri.' },
    { q: 'OLED kütüphanesinde çizimleri ekrana gönderen komut?', options: ['print()', 'display()', 'begin()', 'clearDisplay()'], answer: 1, explain: 'Tampon display() ile aktarılır.' },
    { q: 'Hırsız alarmında ALARM durumundan çıkmanın doğru yolu?', options: ['Titreşimin durması', 'Doğru şifre', 'Zaman aşımı', 'Rastgele'], answer: 1, explain: 'Yetkili kapatma.' },
    { q: 'Bir projeyi “bitti” saymadan önce ne yapılmalı?', options: ['Kodu kısaltmak', 'Tüm gereksinimleri ve sınır durumlarını test etmek', 'Renkli kablo kullanmak', 'Daha büyük pil'], answer: 1, explain: 'Doğrulama tasarımın parçasıdır.' },
  ],
  13: [
    { q: 'Kurşunsuz SAC305 lehim için hangi uç sıcaklığı uygundur?', options: ['200 °C', '250 °C', '350 °C', '450 °C'], answer: 2, explain: '217 °C’de erir; 340–370 °C uç, eklemi birkaç saniyede ısıtır.' },
    { q: 'Mat, gri ve topak görünen eklem büyük olasılıkla nedir?', options: ['İyi eklem', 'Soğuk eklem', 'Az lehim', 'Kalkmış ped'], answer: 1, explain: 'Islanmamış lehim matlaşır ve topaklanır: bağlantı yoktur.' },
    { q: 'Lehim teli nereye verilir?', options: ['Yalnızca havya ucuna', 'Isınmış eklem ile uç arasına', 'Kartın arkasına', 'Soğuk pede'], answer: 1, explain: 'Isınmış ped ve bacak teli eritir, lehim ikisini de ıslatır.' },
    { q: 'İki komşu ped arasındaki lehim köprüsünün etkisi?', options: ['Açık devre', 'Kısa devre', 'Daha iyi bağlantı', 'Etkisiz'], answer: 1, explain: 'Ayrı olması gereken iki nokta birleşir.' },
    { q: 'Ped neden kalkar?', options: ['Az ısıdan', 'Uzun süre aşırı ısıdan', 'Fazla fluxtan', 'Soğuk lehimden'], answer: 1, explain: 'Bakırı karta tutan yapıştırıcı aşırı ısıda bozulur.' },
  ],
  // ---------------------------------------------------------------- Üniversite
  14: [
    { q: 'Düğüm analizinde 2 kΩ ve 500 Ω’luk iki direnç aynı düğümden toprağa bağlıysa köşegene katkıları?', options: ['2,5 kΩ', '2,5 mS', '0,4 kΩ', '400 mS'], answer: 1, explain: '0,5 mS + 2 mS = 2,5 mS: köşegen iletkenliklerin toplamıdır.' },
    { q: 'Bir gözün akımı −3 mA çıktı. Doğru yorum?', options: ['Devre hatalı kuruldu', 'Akım 3 mA, varsayılan yönün tersine', 'Gözde akım yok', 'Kaynak tersine bağlanmalı'], answer: 1, explain: 'İşaret yalnızca yönü gösterir.' },
    { q: 'Süperpozisyonda bağımlı (kontrollü) kaynaklar ne yapılır?', options: ['Kısa devre edilir', 'Açık devre edilir', 'Devrede bırakılır', 'İkiye bölünür'], answer: 2, explain: 'Yalnızca bağımsız kaynaklar sıfırlanır.' },
    { q: 'V_oc = 9 V, 1 kΩ yük bağlanınca V_L = 6 V. R_th?', options: ['500 Ω', '1 kΩ', '1,5 kΩ', '3 kΩ'], answer: 0, explain: 'R_th = R_L (V_oc/V_L − 1) = 1k × 0,5 = 500 Ω.' },
    { q: 'Hoparlör (8 Ω) bir yükseltecin 8 Ω çıkışına bağlandı. Bu neyin örneğidir?', options: ['Empedans uydurma / maksimum güç aktarımı', 'Süperpozisyon', 'Kısa devre testi', 'Norton dönüşümü'], answer: 0, explain: 'R_L = R_th: kaynaktan en çok güç alınır.' },
  ],
  15: [
    { q: 'Birinci derece bir devrede x(0⁺) = 0, x(∞) = 12, τ = 2 ms. t = 6 ms’de x?', options: ['≈ 6', '≈ 10,4', '≈ 11,4', '12'], answer: 2, explain: '12·(1 − e^(−3)) ≈ 11,4.' },
    { q: 'Anahtarlama anında hangisi sıçrayamaz?', options: ['Kondansatör akımı', 'Bobin gerilimi', 'Kondansatör gerilimi', 'Direnç akımı'], answer: 2, explain: 'v_C ve i_L süreklidir.' },
    { q: 'Seri RLC’de karakteristik denklemin kökleri karmaşık eşlenikse?', options: ['Aşırı sönüm', 'Kritik sönüm', 'Az sönüm (salınım)', 'Kararsızlık'], answer: 2, explain: 's = −α ± jω_d.' },
    { q: 'L = 4 H, C = 1 µF seri RLC için kritik toplam direnç?', options: ['2 kΩ', '4 kΩ', '1 kΩ', '8 kΩ'], answer: 1, explain: '2√(4/10⁻⁶) = 2·2000 = 4 kΩ.' },
    { q: 'F(s) = 10(s + 1) / [s(s + 5)] için f(∞)?', options: ['0', '2', '10', '∞'], answer: 1, explain: 'lim s→0 s·F(s) = 10·1/5 = 2.' },
  ],
  16: [
    { q: 'v(t) = 170·sin(314t) V. RMS değeri ve frekansı?', options: ['170 V, 314 Hz', '120 V, 50 Hz', '240 V, 50 Hz', '120 V, 314 Hz'], answer: 1, explain: '170/√2 ≈ 120 V; ω = 314 rad/s → f = 50 Hz.' },
    { q: 'Paralel LC devresinde rezonansta kaynaktan çekilen akım?', options: ['En büyük', 'En küçük', 'Sıfır olamaz, değişmez', 'Sonsuz'], answer: 1, explain: 'Paralel rezonansta empedans en büyüktür.' },
    { q: 'Bir yük 3 kW aktif, 4 kVAr reaktif güç çekiyor. Güç faktörü?', options: ['0,75', '0,6', '0,8', '1,33'], answer: 1, explain: 'S = 5 kVA; pf = 3/5 = 0,6.' },
    { q: 'Endüktif yükte akım gerilime göre?', options: ['Önde', 'Geride', 'Aynı fazda', '180° ters'], answer: 1, explain: 'ELI: bobinde gerilim akımdan öndedir.' },
    { q: 'Yıldız bağlı dengeli yükte hat gerilimi 400 V. Her faz empedansına uygulanan gerilim?', options: ['400 V', '≈ 231 V', '≈ 693 V', '133 V'], answer: 1, explain: '400/√3 ≈ 231 V.' },
  ],
  17: [
    { q: 'Shockley denkleminde n = 1, V_T = 26 mV. Akımı 10 katına çıkarmak için V_D ne kadar artmalı?', options: ['26 mV', '≈ 60 mV', '0,7 V', '260 mV'], answer: 1, explain: 'V_T·ln 10 ≈ 60 mV.' },
    { q: 'BJT doymadayken V_CE yaklaşık?', options: ['V_CC', '0,1–0,3 V', 'V_CC/2', '0,7 V’un üstü'], answer: 1, explain: 'Her iki eklem ileri kutuplu: V_CE(sat) ≈ 0,2 V.' },
    { q: 'Ortak emetörde emetör direncini AC’de kısa devre eden elemana ne denir?', options: ['Kuplaj kondansatörü', 'Baypas kondansatörü', 'Miller kondansatörü', 'Dekuplaj bobini'], answer: 1, explain: 'DC kutuplamayı bozmadan AC kazancı artırır.' },
    { q: 'MOSFET’te I_D = 2 mA, V_ov = 0,4 V. g_m?', options: ['5 mS', '10 mS', '0,8 mS', '20 mS'], answer: 1, explain: '2·2 mA / 0,4 V = 10 mS.' },
    { q: 'Gerilim katlayıcı hangi iki devrenin birleşimidir?', options: ['Kırpıcı + filtre', 'Kenetleyici + tepe dedektörü', 'Köprü + regülatör', 'Yükselteç + osilatör'], answer: 1, explain: 'Kenetleyici sinyali kaydırır, tepe dedektörü 2V_p’yi tutar.' },
  ],
  18: [
    { q: 'Evirmeyen yükselteçte R_g = 1 kΩ, R_f = 9 kΩ. Kazanç?', options: ['9', '10', '−9', '0,9'], answer: 1, explain: '1 + 9 = 10.' },
    { q: 'Açık çevrim kazancı A = 10⁵, β = 0,01. Kapalı çevrim kazancı yaklaşık?', options: ['10⁵', '≈ 99,9', '0,01', '1000'], answer: 1, explain: 'A/(1 + Aβ) = 10⁵/1001 ≈ 99,9 ≈ 1/β.' },
    { q: 'Kare dalga girişli integratörün çıkışı?', options: ['Kare', 'Üçgen', 'Sinüs', 'Darbe'], answer: 1, explain: 'Sabit girişin integrali rampa.' },
    { q: 'Sallen–Key filtrede Q’yu belirleyen başlıca etken (birim kazançta)?', options: ['Besleme gerilimi', 'Kondansatör oranı C₁/C₂', 'Op-amp tipi', 'Giriş genliği'], answer: 1, explain: 'Eşit R’lerde Q = √(C₁/C₂)/2.' },
    { q: 'Op-amp karşılaştırıcıya pozitif geri besleme eklemenin sonucu?', options: ['Doğrusal kazanç', 'Histerezis (Schmitt)', 'Daha yüksek bant genişliği', 'Sanal toprak'], answer: 1, explain: 'Eşik çıkış durumuna bağlı hâle gelir.' },
  ],
  19: [
    { q: 'F = A̅B + AB sadeleşmiş hali?', options: ['A', 'B', 'A + B', 'AB'], answer: 1, explain: 'B(A̅ + A) = B.' },
    { q: '3 flip-flop’lu ikilik sayıcı kaç durum sayar?', options: ['3', '6', '8', '9'], answer: 2, explain: '2³ = 8.' },
    { q: 'Buck dönüştürücü, V_g = 15 V, D = 0,4. İdeal V_ç?', options: ['6 V', '9 V', '25 V', '37,5 V'], answer: 0, explain: 'D·V_g = 6 V.' },
    { q: 'Boost dönüştürücü, V_g = 9 V, D = 0,25. İdeal V_ç?', options: ['6,75 V', '12 V', '36 V', '11,25 V'], answer: 1, explain: '9/(1 − 0,25) = 12 V.' },
    { q: 'P kontrolde döngü kazancı Kp·K = 9. Kalıcı hata hedefin yüzde kaçı?', options: ['%0', '%9', '%10', '%90'], answer: 2, explain: 'e_ss = r/(1 + 9) = r/10.' },
  ],
  20: [
    { q: 'Tekerlek çapı 6,6 cm, 200 dev/dk. Robotun hızı yaklaşık?', options: ['6,9 cm/s', '69 cm/s', '2 m/s', '13 cm/s'], answer: 1, explain: '200/60 · π · 6,6 ≈ 69 cm/s.' },
    { q: 'Robot motorları aynı PWM’de ama robot hafif sola kayıyor. En iyi çözüm?', options: ['Daha çok pil', 'Enkoderle iki tekerleği eşitleyen geri besleme', 'delay eklemek', 'Sensörü sökmek'], answer: 1, explain: 'Açık çevrim motor farklarını düzeltemez.' },
    { q: 'Robot kolunun ucu için “hedef erişilemez” ne zaman olur?', options: ['d > L₁ + L₂', 'd = L₁', 'Servo 90°’de', 'Hedef masada'], answer: 0, explain: 'Kol tam uzansa da yetişemez.' },
    { q: 'Denge robotu kontrol döngüsü için hangisi en kötüdür?', options: ['5 ms aralıklı döngü', 'Tamamlayıcı filtre', 'delay(200) içeren döngü', 'PD kontrol'], answer: 2, explain: 'Ters sarkaç birkaç yüz ms’de devrilir.' },
    { q: 'Sumo robotunda rakibi itme kuvvetinin üst sınırı nedir?', options: ['Motor gerilimi', 'μ·m·g (lastik sürtünmesi)', 'Sonar menzili', 'Pil kapasitesi'], answer: 1, explain: 'Bu sınırın üstündeki tork tekerleği kaydırır.' },
  ],
  21: [
    { q: '4S LiPo dolu gerilimi?', options: ['14,8 V', '16,8 V', '12,6 V', '22,2 V'], answer: 1, explain: '4 × 4,2 V.' },
    { q: '920KV motor 3S (12,6 V) ile yüksüz devir?', options: ['~11 600 dev/dk', '~920 dev/dk', '~73 dev/dk', '~29 000 dev/dk'], answer: 0, explain: '920 × 12,6 ≈ 11 590.' },
    { q: 'Drone tüm itkisi 2 kg, ağırlığı 1 kg. T/W?', options: ['0,5', '1', '2', '4'], answer: 2, explain: '2/1 = 2: ancak sakin uçuş.' },
    { q: 'Konum tut modunun açı modundan farkı?', options: ['GPS ile rüzgâra karşı yerinde kalır', 'Motorları kapatır', 'Kamera kullanır', 'Fark yok'], answer: 0, explain: 'Hız/konum döngüsü eğimi kendisi ayarlar.' },
    { q: 'PID ayarında oran darbesinde %60 aşım ve titreşim var. İlk adım?', options: ['D’yi artır ya da P’yi azalt', 'I’yı artır', 'Pili büyüt', 'Pervaneyi küçült'], answer: 0, explain: 'Az sönüm: D sönüm ekler, P itişi azaltır.' },
  ],
};

/** Seviyenin soru havuzu: derslerin sınav soruları + ek sorular */
export function examPool(level) {
  const fromLessons = LESSONS.filter((l) => l.level === level).flatMap((l) => (l.quiz || []).map((q) => ({ ...q, from: l.title })));
  return [...fromLessons, ...(EXTRA[level] || [])];
}

/** Rastgele (tohumlu) soru seçimi */
export function drawExam(level, seed = Date.now()) {
  const pool = examPool(level);
  let s = seed % 2147483647 || 1;
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const idx = pool.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.slice(0, Math.min(EXAM_SIZE, pool.length)).map((i) => pool[i]);
}

export function gradeExam(qs, answers) {
  const right = qs.filter((q, i) => answers[i] === q.answer).length;
  const pct = qs.length ? right / qs.length : 0;
  return { right, total: qs.length, pct, passed: pct >= PASS };
}

export const LEVEL_NUMS = LEVELS.map((l) => l.n);
