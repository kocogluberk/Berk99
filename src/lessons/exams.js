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
  22: [
    { q: 'Thevenin eşdeğeri 8 V, 2 MΩ olan bir düğüm 10 MΩ iç dirençli voltmetreyle ölçülüyor. Alet kaç volt gösterir?', options: ['8,00 V', '6,67 V', '4,00 V', '1,33 V'], answer: 1, explain: 'V = V_th · R_m / (R_th + R_m) = 8 · 10 / 12 ≈ 6,67 V; yükleme hatası −%16,7.' },
    { q: 'Wheatstone köprüsünde R1 = 2 kΩ, R2 = 5 kΩ oran kollarıyla denge R3 = 1,2 kΩ’da sağlanıyor (R1·R_x = R2·R3). R_x?', options: ['480 Ω', '1,2 kΩ', '3 kΩ', '8,33 kΩ'], answer: 2, explain: 'R_x = R3 · R2 / R1 = 1,2 k · 5 / 2 = 3 kΩ. Sonuç kaynak geriliminden bağımsızdır.' },
    { q: '±%1’lik iki dirençle kurulan 2:1 gerilim bölücüde (k = 0,5) çıkışın dirençlerden kaynaklanan en kötü durum bağıl hatası?', options: ['±%0,5', '±%1', '±%2', '±%4'], answer: 1, explain: '(1 − k) · (t₁ + t₂) = 0,5 · %2 = %1. İki direnç aynı yönde saparsa hata sıfırdır.' },
    { q: 'Osiloskopta V_tt = 8 V okunan sinüs, 3 V’luk DC seviye üzerine binmiş. True RMS (DC dahil) ölçen alet yaklaşık kaç volt gösterir?', options: ['2,83 V', '4,12 V', '5,83 V', '7,00 V'], answer: 1, explain: 'V_ac,rms = 8 / (2√2) ≈ 2,83 V; V_rms = √(3² + 2,83²) ≈ 4,12 V.' },
    { q: 'Bir iki kapılı devrenin girişinde 1,5 V, çıkışında 0,3 V (RMS) ölçülüyor. Gerilim kazancı?', options: ['−5 dB', '−7 dB', '−14 dB', '−20 dB'], answer: 2, explain: '20 · log₁₀(0,3 / 1,5) = 20 · log₁₀(0,2) ≈ −14 dB.' },
  ],
  23: [
    { q: 'Bir sistemin adım cevabı s(t) = 1 − e^(−t/τ) ise dürtü cevabı h(t) nedir?', options: ['τ·e^(−t/τ)', '(1/τ)·e^(−t/τ)', '1 − e^(−t/τ)', 't·e^(−t/τ)'], answer: 1, explain: 'DZD sistemde h(t) = ds/dt = (1/τ)·e^(−t/τ).' },
    { q: '±5 V, 100 Hz kare dalganın temel bileşeninin (100 Hz) tepe genliği yaklaşık kaç volttur?', options: ['3,18 V', '5 V', '6,37 V', '10 V'], answer: 2, explain: '4A/π = 20/π ≈ 6,37 V: temel bileşen kare dalganın tepesinden büyüktür.' },
    { q: 'H(s) = (1 + s/1000) / (1 + s/100) sisteminin çok yüksek frekanstaki kazancı kaç dB’dir?', options: ['0 dB', '−10 dB', '−20 dB', '−40 dB'], answer: 2, explain: 's → ∞ için H → 100/1000 = 0,1 → −20 dB. Kutup −20 dB/dekad düşürür, bir dekad sonraki sıfır eğimi geri alır.' },
    { q: 'Sönüm oranı ζ = 0,25 olan ikinci derece alçak geçiren sistemin doğal frekanstaki kazancı |H(jω₀)| kaçtır?', options: ['0,25', '0,5', '2', '4'], answer: 2, explain: '|H(jω₀)| = Q = 1/(2ζ) = 2.' },
    { q: '70 Hz’lik bir sinüs f_s = 100 Hz ile örnekleniyor. Örneklerden hangi frekans okunur?', options: ['70 Hz', '35 Hz', '30 Hz', '170 Hz'], answer: 2, explain: '70 Hz > f_s/2 = 50 Hz: örtüşme olur, |70 − 100| = 30 Hz görünür.' },
  ],
  24: [
    { q: 'Paralel plakalı kondansatörde plaka alanı 2 katına, plaka aralığı da 2 katına çıkarılırsa kapasitans?', options: ['4 katına çıkar', 'Değişmez', 'Yarıya iner', '2 katına çıkar'], answer: 1, explain: 'C = εA/d: pay ve payda aynı oranda büyür.' },
    { q: 'N = 200 sarımlı solenoidin endüktansı 4 mH. Aynı gövdeye 600 sarım sarılırsa endüktans?', options: ['12 mH', '36 mH', '1,33 mH', '4 mH'], answer: 1, explain: 'L ∝ N²: 3² = 9 kat → 36 mH.' },
    { q: 'İdeal bir trafonun primerine sabit (DC) akım uygulanıyor. Kararlı halde sekonder gerilimi?', options: ['n · V_primer', 'Sıfır', 'V_primer / n', 'Sonsuz'], answer: 1, explain: 'e = −N·dΦ/dt; akı değişmiyorsa endüklenen gerilim yoktur.' },
    { q: 'Bir Hall levhasında akım ve levha aynı kalırken manyetik akı yoğunluğu 3 katına çıkarılıyor. Hall gerilimi?', options: ['Değişmez', '3 katına çıkar', '9 katına çıkar', '1/3’üne iner'], answer: 1, explain: 'V_H = I·B/(n·q·t): B ile doğru orantılı.' },
    { q: 'C = 1 µF kondansatörün gerilimi 2000 V/s hızla artıyor. Plakalar arasındaki yer değiştirme akımı?', options: ['0,5 mA', '2 mA', '2 A', '0 (yalıtkandan akım geçmez)'], answer: 1, explain: 'I_d = C·dv/dt = 10⁻⁶ · 2000 = 2 mA; tellerdeki iletim akımına eşittir.' },
  ],
  25: [
    { q: 'Bir trafonun boşta deneyinde 230 V’ta 0,2 A ve 15 W ölçülüyor. Bu güç esas olarak neyi gösterir?', options: ['Bakır (sargı) kaybını', 'Demir (çekirdek) kaybını', 'Yük gücünü', 'Kaçak reaktansı'], answer: 1, explain: 'Boşta akım çok küçük olduğundan I²R ihmal edilir; ölçülen güç histerezis ve girdap akımı kayıplarıdır.' },
    { q: '48 V, R_a = 0,4 Ω DC motorun kalkış akımını 30 A ile sınırlamak için gereken seri yol verme direnci?', options: ['0,4 Ω', '1,2 Ω', '1,6 Ω', '2,0 Ω'], answer: 1, explain: 'R_toplam = 48 / 30 = 1,6 Ω → R_yol = 1,6 − 0,4 = 1,2 Ω.' },
    { q: 'K = 0,2 V·s/rad, R_a = 1 Ω motor 100 V’ta 2 N·m moment üretiyor. Hız kaç rad/s?', options: ['500', '450', '490', '400'], answer: 1, explain: 'I = T/K = 10 A → E = 100 − 10 = 90 V → ω = 90 / 0,2 = 450 rad/s.' },
    { q: '12 V’luk H-köprüde anahtar başına düşüm 1 V, D = 0,6. Motorun ortalama gerilimi?', options: ['7,2 V', '6,6 V', '6,0 V', '10 V'], answer: 2, explain: 'İletimde 12 − 2 = 10 V; V_ort = 0,6 × 10 = 6 V.' },
    { q: '2 kutuplu, 50 Hz asenkron motor 2850 dev/dk’da dönüyor. Kayma?', options: ['%2,5', '%5', '%10', '%0'], answer: 1, explain: 'n_s = 120·50/2 = 3000 dev/dk → s = 150/3000 = %5.' },
  ],
  26: [
    { q: '12 V RMS sekonderli trafo, ideal köprü doğrultucu, filtre yok. Çıkışın ortalama (DC) değeri?', options: ['≈ 5,4 V', '≈ 10,8 V', '12 V', '≈ 17 V'], answer: 1, explain: 'V_m = 12·√2 ≈ 17 V; tam dalga ortalaması 2V_m/π ≈ 10,8 V.' },
    { q: 'Köprü doğrultucu + 2200 µF, yük akımı 0,5 A, 50 Hz şebeke. Dalgalanmanın üst sınırı yaklaşık?', options: ['≈ 0,23 V', '≈ 2,3 V', '≈ 4,5 V', '≈ 23 V'], answer: 1, explain: 'ΔV ≈ I/(f_d·C) = 0,5/(100 · 2200·10⁻⁶) ≈ 2,3 V (tam dalgada f_d = 100 Hz).' },
    { q: 'Yarım dalga tristörlü doğrultucuda tetikleme açısı 0°’den 90°’ye çıkarılırsa ortalama çıkış?', options: ['Değişmez', 'Yarıya iner', 'Dörtte bire iner', 'Sıfır olur'], answer: 1, explain: 'V_ort = V_m(1 + cos α)/2π: (1 + 0)/(1 + 1) = 1/2.' },
    { q: '15 V girişten 5 V, 0,8 A veren doğrusal regülatör soğutucusuz TO-220 kılıfta (θ_JA = 50 °C/W), ortam 25 °C. Jonksiyon sıcaklığı?', options: ['65 °C', '125 °C', '225 °C', '425 °C'], answer: 3, explain: 'P_D = (15 − 5)·0,8 = 8 W → T_J = 25 + 8·50 = 425 °C: soğutucusuz çalışamaz.' },
    { q: '24 V DC’den beslenen H-köprü kare dalga eviricinin çıkışındaki temel bileşenin tepe değeri?', options: ['≈ 15,3 V', '≈ 21,6 V', '24 V', '≈ 30,6 V'], answer: 3, explain: 'V₁ = 4·V_DC/π = 4·24/π ≈ 30,6 V (RMS’i 0,9·24 = 21,6 V).' },
  ],
  27: [
    { q: 'İleri yol kazancı G = 500, geri besleme H = 0,02 olan negatif geri beslemeli sistemde G %20 azalırsa kapalı çevrim kazancı yaklaşık ne kadar azalır?', options: ['%20', '%10', '≈ %2', '%0,02'], answer: 2, explain: 'T = GH = 10 → duyarlılık 1/(1 + T) = 1/11; %20 / 11 ≈ %2 (tam değer %2,2).' },
    { q: 'Bir sürecin adım cevabı 8 s’de son değerin %98’ine oturuyor ve aşım yok. Birinci derece modelin zaman sabiti yaklaşık?', options: ['8 s', '4 s', '2 s', '0,5 s'], answer: 2, explain: 't_s ≈ 4τ → τ ≈ 2 s.' },
    { q: 'G(s) = 1/(τs + 1) süreç, K = 9 oransal kontrol ve birim geri beslemeyle 2 V’luk adım referansa kalıcı durum hatası?', options: ['0 V', '0,2 V', '0,22 V', '1,8 V'], answer: 1, explain: 'e_ss = r/(1 + K) = 2/10 = 0,2 V; çıkış 1,8 V’ta kalır.' },
    { q: 'Kapalı çevrim kutupları s = −3 ± j4 rad/s. Sönüm oranı ve yaklaşık yüzde aşım?', options: ['ζ = 0,8; %1,5', 'ζ = 0,6; %9,5', 'ζ = 0,75; %2,8', 'ζ = 0,6; %25'], answer: 1, explain: 'ω_n = 5, ζ = 3/5 = 0,6 → M_p = exp(−π·0,6/0,8) ≈ %9,5.' },
    { q: 'Üç özdeş gecikmeli süreç 1/(τs + 1)³ oransal kontrolle hangi kazançta kararlılık sınırına gelir ve hangi açısal frekansta salınır?', options: ['K = 2; 1/τ', 'K = 8; √3/τ', 'K = 29; √6/τ', 'Hiçbir K’de kararsız olmaz'], answer: 1, explain: 'Routh: τ(8 − K)/3 = 0 → K = 8. Her kademe −60° → ωτ = √3; orada süreç kazancı 1/8.' },
  ],
  28: [
    { q: '8 bitlik ikiye tümleyen gösterimde −20 sayısı hangisidir?', options: ['1001 0100', '1110 1011', '1110 1100', '0001 0100'], answer: 2, explain: '+20 = 0001 0100 → tersi 1110 1011 → +1 → 1110 1100 (= 236 − 256 = −20).' },
    { q: 'Bir tam toplayıcıda A = 1, B = 0, C_gir = 1 ise (S, C_çık) nedir?', options: ['(1, 0)', '(0, 1)', '(1, 1)', '(0, 0)'], answer: 1, explain: 'S = 1 ⊕ 0 ⊕ 1 = 0; C_çık = A·B + C_gir·(A ⊕ B) = 0 + 1·1 = 1 → 10₂ = 2.' },
    { q: 'Y = A̅·B + A·C ifadesi yalnız 2 girişli NAND kapılarıyla (A̅ dahil) en az kaç kapıyla kurulur?', options: ['3', '4', '5', '6'], answer: 1, explain: 'Bu, seçme girişi A olan 2→1 çoklayıcıdır: A̅ için 1, iki çarpım için 2, birleştirme için 1 NAND → tek 74HC00.' },
    { q: 'Bir flip-flop zincirinde t_cq = 12 ns, aradaki mantık 28 ns ve t_kur = 10 ns ise en yüksek güvenli saat frekansı?', options: ['83 MHz', '50 MHz', '25 MHz', '20 MHz'], answer: 3, explain: 'T_min = 12 + 28 + 10 = 50 ns → f_max = 20 MHz.' },
    { q: '6 flip-flop’lu bir Johnson sayıcı 12 kHz saatle sürülüyor. Durum sayısı ve herhangi bir Q çıkışının frekansı?', options: ['6 durum, 2 kHz', '12 durum, 1 kHz', '64 durum, 187,5 Hz', '12 durum, 6 kHz'], answer: 1, explain: 'Johnson sayıcı 2n = 12 durum sayar; f_Q = f_saat / (2n) = 12 000 / 12 = 1 kHz, görev oranı %50.' },
  ],
  30: [
    { q: 'f(a)·f(b) < 0 olan [0, 4] aralığında ikiye bölme yöntemiyle kökü 1/256 genişliğinde bir aralığa sıkıştırmak için kaç adım gerekir?', options: ['8', '10', '12', '256'], answer: 1, explain: 'n = log₂((b − a)/ε) = log₂(4·256) = log₂ 1024 = 10.' },
    { q: 'f(x) = x² − 2 için x₀ = 1’den başlayan Newton–Raphson’un ilk adımı x₁ kaçtır?', options: ['1,25', '1,414', '1,5', '2'], answer: 2, explain: 'x₁ = x₀ − f(x₀)/f′(x₀) = 1 − (−1)/2 = 1,5 (sonraki adım 1,4167; kök 1,4142).' },
    { q: 'Düğüm gerilimleri yönteminde iletkenlik matrisinin köşegen dışı G₁₂ elemanı nedir?', options: ['1. düğüme bağlı tüm iletkenliklerin toplamı', '1 ve 2 düğümleri arasındaki iletkenliğin eksi işaretlisi', 'Kaynak akımı', 'Her zaman sıfır'], answer: 1, explain: 'Köşegen = düğümdeki iletkenlik toplamı; köşegen dışı = −(iki düğüm arasındaki iletkenlik). Matris simetriktir.' },
    { q: 'f(0) = 0, f(1) = 1, f(2) = 4 örnekleriyle ∫₀² f dx için yamuk ve Simpson kuralları sırasıyla ne verir?', options: ['3 ve 8/3', '8/3 ve 3', '2,5 ve 3', '3 ve 3'], answer: 0, explain: 'Yamuk: 1·(0/2 + 1 + 4/2) = 3. Simpson: (1/3)·(0 + 4·1 + 4) = 8/3; f = x² için Simpson tamdır.' },
    { q: 'τ = 2 ms olan RC devresi açık (ileri) Euler ile çözülüyor. Hangi adımda sayısal çözüm ıraksar?', options: ['h = 0,2 ms', 'h = 2 ms', 'h = 3 ms', 'h = 5 ms'], answer: 3, explain: 'Kararlılık koşulu |1 − h/τ| < 1 → h < 2τ = 4 ms. 5 ms’de çarpan −1,5: hata her adımda büyür.' },
  ],
  31: [
    { q: '`PORTB = 0b00101100;` iken `PORTB ^= (1 << 3) | (1 << 0);` çalıştırılırsa yeni değer?', options: ['0b00100101', '0b00101101', '0b00100100', '0b00001001'], answer: 0, explain: 'Maske 0b00001001: bit 3 (1 → 0) ve bit 0 (0 → 1) çevrilir, diğer bitler korunur.' },
    { q: '16 MHz saatli ATmega328P’de Timer1, N = 64 ön bölücü ve CTC kipinde 100 Hz’lik kesme için OCR1A?', options: ['249', '2499', '24999', '1562'], answer: 1, explain: 'OCR = f_clk / (N·f) − 1 = 16 000 000 / (64·100) − 1 = 2499.' },
    { q: 'Bir buton kesmesi her basışta 5 kez tetikleniyor; sıçrama darbeleri ≈ 2 ms. R = 10 kΩ ile hangi C sıçramayı süzer ama basışı (≈ 100 ms) yutmaz?', options: ['1 nF', '100 nF', '1 µF', '100 µF'], answer: 2, explain: 'τ = 10 ms: sıçramanın 5 katı, basış süresinin onda biri. 100 nF (1 ms) yetmez, 100 µF (1 s) basışı da siler.' },
    { q: '10 bit ADC, V_ref = 5 V. Girişte 1,6 V varken okunan kod yaklaşık?', options: ['160', '327', '512', '655'], answer: 1, explain: '1,6 · 1024 / 5 ≈ 327,7 → 327 (LSB = 4,88 mV).' },
    { q: 'Yazılımsal UART vericisinin bit süresi 104 µs yerine 116 µs çıkıyor. 9600 baud’luk alıcı 8N1 çerçeveyi doğru okur mu?', options: ['Evet, hata %2’nin altında', 'Evet, alıcı her bitte yeniden eşlenir', 'Hayır: %11 hata 9,5 bit sonra bir bitten fazla kayma yapar', 'Hayır, çünkü eşlik biti yok'], answer: 2, explain: 'Hata (116 − 104,2)/104,2 ≈ %11; sınır 0,5/9,5 ≈ %5,3. Alıcı yalnız başlangıç kenarında eşlenir, hata birikir.' },
  ],
  29: [
    { q: 'Bağımlı kaynak içeren bir devrenin Thevenin direnci test kaynağı yöntemiyle bulunurken ne yapılır?', options: ['Tüm kaynaklar sıfırlanır, dirençler seri/paralel toplanır', 'Yalnız bağımsız kaynaklar sıfırlanır, uçlara V_t uygulanıp I_t ölçülür: R_th = V_t / I_t', 'Yalnız bağımlı kaynaklar sıfırlanır', 'Uçlar kısa devre edilip gerilim ölçülür'], answer: 1, explain: 'Bağımlı kaynak devrenin bir özelliğidir ve yerinde kalır; yalnız bağımsız kaynaklar sıfırlanır.' },
    { q: 'Bir T ağında seri kollar R_a = 1 kΩ ve R_b = 2 kΩ, şönt kol R_c = 3 kΩ. z₁₁ ve z₂₁ nedir?', options: ['1 kΩ ve 3 kΩ', '4 kΩ ve 3 kΩ', '4 kΩ ve 5 kΩ', '3 kΩ ve 2 kΩ'], answer: 1, explain: 'Çıkış açıkken z₁₁ = R_a + R_c = 4 kΩ, z₂₁ = R_c = 3 kΩ.' },
    { q: 'Yıldız bağlı dengeli üç fazlı sistemde faz gerilimi 230 V ise hat gerilimi yaklaşık kaç volttur?', options: ['133 V', '230 V', '400 V', '460 V'], answer: 2, explain: 'V_h = √3 · V_f = 1,732 × 230 ≈ 398 V.' },
    { q: 'Bağlaşımlı iki bobin seri bağlanıyor: yardımlaşan bağlantıda 9 H, karşıt bağlantıda 1 H ölçülüyor. Karşılıklı endüktans M kaç henry?', options: ['1 H', '2 H', '4 H', '5 H'], answer: 1, explain: 'M = (L_yard − L_karşıt) / 4 = (9 − 1) / 4 = 2 H.' },
    { q: 'Bir süzgeçte frekans ekseni 10 katına taşınmak isteniyor (Q aynı kalacak). Elemanlar nasıl değişir?', options: ['Yalnız L 100’e bölünür', 'R 10 ile çarpılır', 'L ve C’nin ikisi de 10’a bölünür, R aynı kalır', 'L 10 ile çarpılır, C 10’a bölünür'], answer: 2, explain: 'Frekans ölçekleme: L′ = L/k_f, C′ = C/k_f; √(L/C) ve dolayısıyla Q korunur.' },
  ],
  32: [
    { q: 'Bir AM vericisinde taşıyıcı genliği 10 V, yan bantların her biri 3 V. Modülasyon indeksi ve zarfın en büyük değeri?', options: ['m = 0,3; 13 V', 'm = 0,6; 16 V', 'm = 0,6; 13 V', 'm = 0,15; 11,5 V'], answer: 1, explain: 'Yan bant genliği m·A_c/2 = 3 V → m = 0,6; V_max = A_c(1 + m) = 16 V.' },
    { q: 'f_c = 100 kHz taşıyıcı, f_m = 2 kHz mesajla m = 0,5 indeksiyle modüle edilmiş. Zarf dedektörü için uygun RC hangisidir?', options: ['5 µs', '60 µs', '1 ms', '10 ms'], answer: 1, explain: '1/f_c = 10 µs ≪ RC ≤ √(1 − m²)/(2π·f_m·m) ≈ 138 µs → 60 µs uygundur. 5 µs taşıyıcıyı izler; 1 ms ve üstü zarfın inişine yetişemez (köşegen kırpılma).' },
    { q: 'Seri RLC kanal seçicide L = 1 H ve toplam direnç 628 Ω. −3 dB bant genişliği ve 1 kHz’e ayarlandığında Q?', options: ['100 Hz; Q = 10', '628 Hz; Q = 1,6', '100 Hz; Q = 100', '1 kHz; Q = 1'], answer: 0, explain: 'BW = R_t/(2πL) = 628/6,28 = 100 Hz; Q = f₀/BW = 10.' },
    { q: 'Üçgen taşıyıcı 1…4 V arasında salınıyor, karşılaştırıcı 0/5 V çıkış veriyor. Mesaj 2,5 V iken alçak geçiren süzgeç çıkışının ortalaması?', options: ['1,5 V', '2,5 V', '3,125 V', '5 V'], answer: 1, explain: 'D = (2,5 − 1)/(4 − 1) = 0,5 → ⟨v⟩ = D·V_CC = 2,5 V.' },
    { q: 'Bant genişliği 4 kHz, SNR’si 20 dB olan bir kanalın Shannon kapasitesi yaklaşık?', options: ['8 kbit/s', '17,6 kbit/s', '26,6 kbit/s', '80 kbit/s'], answer: 2, explain: '20 dB → SNR = 100; C = 4000·log₂(101) ≈ 4000·6,66 ≈ 26,6 kbit/s.' },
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
