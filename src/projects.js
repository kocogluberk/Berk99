// Proje kataloğu: hazır projeler (presets.js) + derslerden türetilen yeni projeler, ayrıntı bilgileri
// (zorluk, kısa açıklama, ilgili ders) ve devreden çıkarılan malzeme listesi.
import { PRESETS } from './presets.js';
import { LESSONS } from './lessons/index.js';
import { getPart } from './parts/index.js';
import { perfResistors, stripLed, kitBoard, brokenBoard } from './lessons/l13.js';
import { MORE_PROJECTS } from './presets-extra.js';
import { R3_PROJECTS, R3_META } from './presets-r3.js';
import { IC_PROJECTS, IC_META } from './presets-ic.js';
import { ROBOT_PROJECTS } from './presets-robot.js';
import { ROBOT2_PROJECTS, ROBOT2_META } from './presets-robot2.js';
import { DRONE_PROJECTS, DRONE_META } from './presets-drone.js';
import { UNI_A_PROJECTS, UNI_A_META } from './presets-uni-a.js';
import { UNI_B_PROJECTS, UNI_B_META } from './presets-uni-b.js';
import * as P6A from './presets-p6a.js';
import * as P6B from './presets-p6b.js';
import * as P6C from './presets-p6c.js';
import * as P6D from './presets-p6d.js';
import * as P6E from './presets-p6e.js';
import * as P6F from './presets-p6f.js';
import * as P7A from './presets-p7a.js';
import * as P7B from './presets-p7b.js';
import * as P7C from './presets-p7c.js';
import * as P7D from './presets-p7d.js';
import * as P7E from './presets-p7e.js';
import * as P7F from './presets-p7f.js';
import * as SMPS from './presets-smps.js';
import * as DRONE2 from './presets-drone2.js';

/** Bir dersin başlangıç devresi; kodlu adımın çözümüyle (varsa) */
function fromLesson(id, solvedStep) {
  return () => {
    const l = LESSONS.find((q) => q.id === id);
    const c = l.setup();
    const sol = solvedStep != null ? l.steps[solvedStep]?.solution : null;
    const b = c.components.find((k) => getPart(k.type).board);
    if (sol && b) b.props.code = sol;
    return c;
  };
}

/** Derslerden gelen yeni projeler (v1.6) */
export const EXTRA_PROJECTS = [
  { group: 'Mini projeler', name: 'Üç bölgeli park sensörü', build: fromLesson('l12-park', 0) },
  { group: 'Mini projeler', name: 'Akıllı ev ışığı (PIR + LDR + röle)', build: fromLesson('l12-ev', 0) },
  { group: 'Mini projeler', name: 'OLED hava istasyonu', build: fromLesson('l12-hava', 1) },
  { group: 'Mini projeler', name: 'Hırsız alarmı (durum makinesi)', build: fromLesson('l12-alarm', 3) },
  { group: 'Güç elektroniği', name: 'Li-ion şarj (TP4056)', build: fromLesson('l10-pil') },
  { group: 'Güç elektroniği', name: '7805 mi, buck mı? (verim karşılaştırması)', build: fromLesson('l10-regulator') },
  { group: 'Güç elektroniği', name: 'MOSFET ile 12 V fan', build: fromLesson('l10-mosfet') },
  { group: 'Güç elektroniği', name: 'Sigorta ve ters polarite koruması', build: fromLesson('l10-koruma') },
  { group: 'Lehim atölyesi', name: 'İlk eklemler (pertinaks)', build: () => perfResistors(5).c },
  { group: 'Lehim atölyesi', name: 'LED + direnç (şeritli pertinaks)', build: () => stripLed().c },
  { group: 'Lehim atölyesi', name: 'LED kiti (PCB)', build: () => kitBoard('led').c },
  { group: 'Lehim atölyesi', name: '555 flaşör kiti (PCB)', build: () => kitBoard('flasher').c },
  { group: 'Lehim atölyesi', name: 'Transistörlü anahtar kiti (PCB)', build: () => kitBoard('switch').c },
  { group: 'Lehim atölyesi', name: 'Arızalı kart: tamir et', build: () => brokenBoard().c },
];

export const PROJECTS = [...PRESETS, ...EXTRA_PROJECTS, ...MORE_PROJECTS, ...R3_PROJECTS, ...IC_PROJECTS, ...ROBOT_PROJECTS, ...ROBOT2_PROJECTS, ...DRONE_PROJECTS, ...UNI_A_PROJECTS, ...UNI_B_PROJECTS, ...[P6A, P6B, P6C, P6D, P6E, P6F, P7A, P7B, P7C, P7D, P7E, P7F, SMPS, DRONE2].flatMap((m) => m.PROJECTS)];

// zorluk: 1 kolay, 2 orta, 3 ileri · desc: kısa açıklama · lesson: ilgili ders
const M = (lvl, desc, lesson) => ({ lvl, desc, lesson });
/** Üniversite projeleri ayrı zorluk düzeyinde (4) listelenir */
const uni = (meta) => Object.fromEntries(Object.entries(meta || {}).map(([k, v]) => [k, { ...v, lvl: 4 }]));
export const META = {
  ...R3_META,
  ...IC_META,
  ...ROBOT2_META,
  ...DRONE_META,
  ...uni(UNI_A_META),
  ...uni(UNI_B_META),
  ...P6A.META,
  ...P6B.META,
  ...P6C.META,
  ...P6D.META,
  ...P6E.META,
  ...uni(P6F.META),
  ...P7A.META,
  ...uni(P7A.UNI_META),
  ...P7B.META,
  ...uni(P7B.UNI_META),
  ...P7C.META,
  ...uni(P7C.UNI_META),
  ...P7D.META,
  ...uni(P7D.UNI_META),
  ...P7E.META,
  ...uni(P7E.UNI_META),
  ...P7F.META,
  ...uni(P7F.UNI_META),
  ...SMPS.META,
  ...uni(SMPS.UNI_META),
  ...DRONE2.META,
  'Çizgi izleyen robot': M(2, 'İki TCRT5000 sensörüyle siyah bandı izleyen robot araba. Robot dünyasında oval pistte tur atar.', 'l12-robot'),
  'Engelden kaçan robot': M(2, 'HC-SR04 önündeki engeli ölçer; yaklaşınca geri çekilip döner. Robot dünyasındaki engel parkurunda dene.', 'l12-robot'),
  'Labirent çözen robot': M(3, 'Ön ve sağ ultrason sensörüyle sağ duvarı takip ederek (sağ el kuralı) labirentten çıkar.', 'l12-robot'),
  'Mini sumo robotu': M(2, 'Ön köşelerdeki iki TCRT5000 beyaz kenarı, HC-SR04 rakibi görür: ringde kal, ara, it. Robot dünyasında 3 rauntluk maç.', 'l20-sumo'),
  'Denge robotu (ters sarkaç)': M(3, 'MPU6050 eğimi ve açısal hızı ölçer; PID tekerlekleri gövdenin altına sürer. İki tekerlek üstünde 30 s ayakta kal.', 'l20-denge'),
  'Bluetooth kumandalı araba': M(1, 'HC-05 üzerinden gelen F/B/L/R/S harfleriyle sürülen araba. Robot dünyasındaki kumanda tuşları ya da ok tuşlarıyla sür.', 'l12-robot'),
  'Joystick ile robot kol': M(2, 'İki joystick dört servoyu (taban, omuz, dirsek, kıskaç) sürer; küpleri elle kutulara taşı.', 'l20-kol'),
  'Robot kol: ters kinematikle al-bırak': M(3, 'Hedef noktadan eklem açılarını hesaplayan ters kinematik fonksiyonu; kol küpleri kendi başına kutulara taşır.', 'l20-kol'),
  'Koridor ortası: iki yan sonarla PD': M(3, 'Sağ ve sol HC-SR04 ile iki duvara uzaklığı ölçer; hata = sağ − sol farkını PD ile sıfırlayarak virajlı koridorun ortasından gider, önde duvar yakınsa yavaşlar.', 'l20-koridor'),
  'Tepede sabit hız: enkoder + PI hız denetimi': M(3, 'Rampalı şeritte (~9,5° çıkış, düz tepe, iniş) iki tekerlek enkoderiyle her tekerin hızını 100 ms’de ölçer, ölçümü süzer ve her teker için ayrı PI ile 30 cm/s’te tutar: yokuşta I terimi PWM’i yükseltir, inişte düşürür. Hız sapması (RMS) ~4,9 cm/s; KP = KI = 0 ile (sabit PWM 95) robot yokuşta durur.', 'l20-hiz'),
  'Robot süpürge: tamponla çarp-dön ve spiral': M(2, 'Önde iki mikro anahtar tamponlu (INPUT_PULLUP) robot süpürge: düz gider, çarpınca geri çekilip 180°’den farklı, biraz rastgele bir açıyla döner; başta ve her 12 çarpmada bir içten dışa spiral atar, art arda çarpmada köşeden kaçmak için daha çok döner. Mobilyalı odada 90 saniyede zeminin ~%66’sını, masanın altını da süpürür.', 'l20-supurge'),
  'Işığa giden robot: iki LDR ile Braitenberg aracı': M(2, 'Önüne ±30° dışa bakan iki LDR takılı Braitenberg aracı: gözler 1 kΩ bölücüyle A0/A1’e bağlı. Kod çapraz bağlıdır: sağ göz parlaksa sol teker hızlanır ve robot ışığa döner; lamba arkadayken yerinde dönüp arar. Işığa git pistinde sırayla yanan üç lambaya ~11 s’de ulaşır; işareti çevirince ışıktan kaçar.', 'l20-isik'),
  'Jiroskopla kare: kaygan zeminde yön tutma': M(3, 'Kaygan zeminde (μ 0,3) 100 cm’lik kare çizer: yolu tekerlek enkoderlerinden, yönü MPU6050 jiroskobundan (getAngleZ) alır. Yerinde dönüşte tekerlekler kaysa da gövdenin gerçek dönüşü ölçüldüğü için kare kapanır; JIRO = false ile yalnız enkoder kullanınca her dönüşte ~10° hata birikir.', 'l20-jiro'),
  'Paralel park: yan sonarla boşluk ölçme': M(3, 'Sağ yan HC-SR04 ile kaldırım boyundaki boşlukları yakalar, enkoder odometrisiyle uzunluklarını ölçer (sonar konisi ~16 cm kısaltır), dar boşluğu geçer; uygun boşluğun ortasında yerinde dönerek park eder ve kaldırıma paralel durur.', 'l20-park'),
  'Odometri: enkoderle üç nokta ve eve dönüş': M(3, 'Çizgi ya da sonar olmadan, yalnız iki tekerlek enkoderiyle (CHANGE: turda 40 kenar) konumunu x, y, θ olarak hesaplar; A → B → C noktalarına dönerek gider ve başlangıca ~5 cm hatayla döner.', 'l20-odometri'),
  'Konvoy: lideri 30 cm arayla takip (PID)': M(3, 'Çizgiyi iki TCRT5000 ile izler; öndeki HC-SR04 lider robota aralığı ölçer ve hız PID ile ayarlanır: lider hızlanınca hızlanır, frenleyince yavaşlar, 30 cm arayı korur.', 'l20-konvoy'),
  'Çizgide engel: dolaş ve çizgiye dön': M(3, 'İki TCRT5000 ile çizgiyi izler; HC-SR04 çizginin üstündeki kutuyu görünce dikdörtgen bir yolla etrafından dolaşır, çizgiyi bulup yeniden hizalanır.', 'l20-engel'),
  'Robot kol: üç küplük kule': M(3, 'Ters kinematikle üç küpü (6, 12) noktasına alttan kırmızı–yeşil–mavi sırasıyla istifler; her katta bırakma yüksekliği 3 cm artar.', 'l20-kol'),
  'Robot kol: renk sensörüyle ayıklama': M(3, 'Besleme noktasına sırayla gelen küplerin rengini TCS34725 ile okur, ters kinematikle alıp kırmızı / yeşil / mavi kutulara ayırır.', 'l20-kol'),
  "PID çizgi izleyen (5'li dizi)": M(3, "5'li analog çizgi dizisinden çizginin konumunu ağırlıklı ortalamayla bulur; PID ile S-virajı yumuşakça geçer.", 'l20-pid'),
  'Enkoderle 1 m + 90° dönüş': M(2, 'Tekerlek enkoderlerinin darbelerini kesmeyle sayar: tam 1 m düz gider, yerinde 90° döner.', 'l20-enkoder'),
  'Tarayan radarlı engelden kaçan': M(3, 'HC-SR04 bir servonun üstünde sağa-sola bakar; en açık yöne döner.', 'l12-robot'),
  'Çizgi labirenti çözen robot (sol el kuralı)': M(3, "5'li çizgi dizisi kavşakları ve çıkmazları tanır; sol el kuralıyla (sol > düz > sağ, çıkmazda geri dön) çizgi labirentinin bitişini bulur.", 'l20-pid'),
  'Çizgi labirenti: öğren ve kısa yoldan git (2 tur)': M(3, '1. turda sol el kuralıyla gezer ve kararlarını kaydeder; çıkmaz dallarını açı toplamıyla sadeleştirir (LBR → B …), 2. turda kısa yoldan bitişe gider.', 'l20-labirent'),
  'Basit ampul': M(1, 'Pil, anahtar ve ampulden oluşan en basit kapalı devre. Anahtarla akımı aç-kapat.', 'l1-elektrik'),
  'Seri dirençler': M(1, 'Aynı akım, paylaşılan gerilim: seri bağlı dirençlerde Kirchhoff gerilim yasası.', 'l2-seri'),
  'Paralel ampuller': M(1, 'Aynı gerilim, paylaşılan akım: paralel kollar ve toplam akım.', 'l2-paralel'),
  'Karma devre': M(2, 'Seri ve paralel birlikte: eşdeğer direnç ve kol akımlarını çöz.', 'l2-kirchhoff'),
  'LED + direnç': M(1, 'Breadboard üzerinde ilk LED devresi: seri direnç hesabı ve akım sınırlama.', 'l3-led'),
  'RC şarj / deşarj': M(2, 'Kondansatörün dolup boşalmasını butonla izle; zaman sabiti τ = R·C.', 'l3-kondansator'),
  'Transistörle motor': M(2, 'Küçük baz akımıyla büyük motor akımını anahtarla; flyback diyotu.', 'l4-motor'),
  'Zener regülatör': M(2, 'Zener diyotla sabit gerilim elde et ve yük değişimini gözle.', 'l4-regulator'),
  Blink: M(1, 'Arduino’nun “Merhaba dünya”sı: LED’i saniyede bir yakıp söndür.', 'l6-blink'),
  'Trafik ışığı': M(1, 'Üç LED ve zamanlama ile trafik ışığı döngüsü.', 'l7-fonksiyon'),
  'Butonla LED': M(1, 'Dijital giriş okuma: butona basınca LED yansın.', 'l6-buton'),
  Potansiyometre: M(1, 'Analog okuma ve PWM: düğmeyi çevirerek LED parlaklığını ayarla.', 'l6-adc'),
  'Kayan ışık': M(2, 'Diziler ve döngülerle LED’ler arasında kayan ışık efekti.', 'l7-dizi'),
  '7 segment sayaç': M(2, 'Yedi parçalı göstergede 0–9 sayan sayaç; segment tablosu.', 'l7-dizi'),
  'Buzzer melodisi': M(1, '`tone()` ile nota frekansları ve kısa bir melodi.', 'l7-dizi'),
  'Pi LED (RPi.GPIO)': M(1, 'Raspberry Pi ve Python ile LED yakıp söndürme.', 'l6-rpi'),
  'Pi buton (gpiozero)': M(1, 'gpiozero kütüphanesiyle buton olayları.', 'l6-rpi'),
  'Pico Blink': M(1, 'Raspberry Pi Pico ve MicroPython ile ilk program.', 'l6-rpi'),
  'Pico potansiyometre': M(2, 'Pico’nun ADC’si ile potansiyometre okuma ve PWM.', 'l6-rpi'),
  'Pico servo': M(2, 'MicroPython ile servo motoru açıya göre sürme.', 'l8-servo'),
  'Pi mesafe uyarısı': M(2, 'Raspberry Pi + HC-SR04: yaklaşınca uyaran mesafe ölçer.', 'l8-mesafe'),
  '555 yanıp sönen LED': M(2, 'Mikrodenetleyicisiz osilatör: 555 astable devresi.', 'l4-555'),
  'Gece lambası (LDR + LM358)': M(2, 'Op-amp karşılaştırıcıyla karanlıkta kendiliğinden yanan lamba.', 'l4-opamp'),
  'AND kapısı': M(1, 'Mantık kapısını anahtarlar ve LED ile dene; doğruluk tablosu.', 'l6-kapilar'),
  '74HC595 ile 8 LED': M(3, '3 pinle 8 çıkış: kaydırma yazmacı ve shiftOut.', 'l6-sayici'),
  '7805 regülatör': M(1, '12 V’tan sabit 5 V: doğrusal regülatör ve kondansatörler.', 'l4-regulator'),
  'Servo + potansiyometre': M(1, 'Düğmeyi çevir, servo aynı açıya dönsün: map ile ölçekleme.', 'l8-servo'),
  'LCD hava durumu (DHT11)': M(2, 'DHT11 ile sıcaklık ve nemi I2C LCD ekranda göster.', 'l8-lcd'),
  'Park sensörü': M(2, 'HC-SR04 ile engel yaklaştıkça hızlanan bip sesi.', 'l8-mesafe'),
  'NeoPixel gökkuşağı': M(2, 'Adreslenebilir RGB LED’lerle akan gökkuşağı animasyonu.', 'l7-dongu'),
  'Step motor': M(2, '28BYJ-48 step motoru ileri-geri çeyrek tur döndür.', 'l8-servo'),
  'Trafo + doğrultucu (osiloskop)': M(3, 'Şebekeden DC: trafo, köprü doğrultucu ve filtre kondansatörü; osiloskopla dalgalanma.', 'l5-dogrultma'),
  'RC filtre (jeneratör + osiloskop)': M(3, 'Sinyal jeneratörü ve osiloskopla RC filtrenin genliğini ölç.', 'l5-filtre'),
  'Bode: RC alçak geçiren filtre': M(3, 'Frekans taraması ile Bode grafiği ve kesim frekansı.', 'l5-filtre'),
  'Güneş paneli ile pil şarjı': M(2, 'Güneş paneli + Schottky diyot ile pil şarjı; ışığa göre akım.', 'l3-diyot'),
  'OLED sıcaklık göstergesi': M(2, 'DHT11 ölçümünü OLED ekranda yazı ve çubukla göster.', 'l12-hava'),
  'Tuş takımı şifreli kilit': M(3, '4×4 tuş takımıyla şifre gir, servo kilidi aç.', 'l7-durum'),
  'Enkoderle LED parlaklığı': M(2, 'Döner enkoderle LED parlaklığını adım adım ayarla.', 'l6-kesme'),
  'IR kumandayla LED': M(2, 'Kızılötesi kumanda tuşlarıyla LED kontrolü (IRremote).', 'l6-seri'),
  'TM1637 saat / sayaç': M(2, 'İki telli 4 haneli göstergede saat/sayaç.', 'l7-millis'),
  'LED matris kayan kalp': M(2, 'MAX7219 sürücülü 8×8 matriste kayan desen.', 'l7-dizi'),
  'MPU6050 su terazisi': M(3, 'İvmeölçerle eğim açısını ölç, LED’lerle su terazisi yap.', 'l7-sensor'),
  'Bluetooth ile LED (HC-05)': M(2, 'Telefondan Bluetooth ile komut gönder, LED’i aç-kapat.', 'l9-uart'),
  'Seri porttan komut': M(1, 'Seri port kutusuna yazılan komutlarla LED ve parlaklık kontrolü.', 'l7-string'),
  'RFID kapı kilidi': M(3, 'RC522 ile kart UID’sini oku, yetkili kartta kapıyı aç.', 'l9-spi'),
  'SD karta veri kaydı': M(2, 'Sensör değerlerini saniyede bir SD karta CSV olarak yaz.', 'l9-kayit'),
  'nRF24 kablosuz iki kart': M(3, 'İki Arduino arasında 2,4 GHz kablosuz veri gönder.', 'l9-kablosuz'),
  'L298N ile iki motor': M(2, 'H-köprü sürücüyle iki motoru ileri, geri ve yerinde döndür.', 'l10-hkopru'),
  'Gaz alarmı (MQ-2 + röle + fan)': M(2, 'Gaz algılanınca buzzer çalsın, röle havalandırma fanını açsın.', 'l8-role'),
  'Hava istasyonu (BMP280 + BH1750)': M(2, 'Aynı I2C hattında basınç, sıcaklık, yükseklik ve ışık ölçümü.', 'l9-i2c'),
  'Gerçek zaman saati (DS3231)': M(2, 'Pilli RTC ile tarih, saat ve gün; elektrik gitse de doğru zaman.', 'l9-kayit'),
  '4 haneli sayaç (çoklama)': M(3, 'Çoklama (multiplex) ile 4 haneli göstergede sayaç.', 'l7-millis'),
  'Alkışla LED (mikrofon)': M(1, 'Telefonun mikrofonuyla alkışlayınca LED’i aç-kapat.', 'l8-hareket'),
  'Eğimle servo (telefonu yatır)': M(2, 'Telefonu yatırdıkça servo aynı açıya dönsün.', 'l8-servo'),
  'Dijital pusula': M(2, 'Manyetometre ile yönü LCD’de göster (telefon pusulasıyla).', 'l9-i2c'),
  'GPS konum': M(2, 'NEO-6M’den NMEA cümlelerini oku, konumu yazdır (telefon konumuyla).', 'l9-uart'),
  'Sallayınca alarm': M(1, 'Titreşim sensörü sarsılınca buzzer ve LED ile alarm.', 'l12-alarm'),
  'Üç bölgeli park sensörü': M(2, 'DUR / YAVAŞ / OK bölgeleriyle uyaran gelişmiş park sensörü.', 'l12-park'),
  'Akıllı ev ışığı (PIR + LDR + röle)': M(3, 'Karanlıkta hareket olunca 12 V lambayı röleyle yakan koridor ışığı.', 'l12-ev'),
  'OLED hava istasyonu': M(3, 'DHT11 + BMP280 ölçümleri OLED’de; basınç düşünce yağmur uyarısı.', 'l12-hava'),
  'Hırsız alarmı (durum makinesi)': M(3, 'Kur / alarm / kapalı durumları, seri porttan şifre ile susturma.', 'l12-alarm'),
  'Li-ion şarj (TP4056)': M(2, 'TP4056 ile sabit akım / sabit gerilim şarjı; şarj akımını ayarla.', 'l10-pil'),
  '7805 mi, buck mı? (verim karşılaştırması)': M(2, 'Aynı yükü doğrusal regülatör ve buck ile besle; giriş akımlarını karşılaştır.', 'l10-regulator'),
  'MOSFET ile 12 V fan': M(2, 'Lojik seviyeli MOSFET, gate direnci ve pull-down ile fan sürme.', 'l10-mosfet'),
  'Sigorta ve ters polarite koruması': M(1, 'Kısa devrede sigortanın atmasını ve koruma diyotunu gör.', 'l10-koruma'),
  'İlk eklemler (pertinaks)': M(1, 'Havya ile ilk eklemler: beş direncin on bacağını lehimle, eklem kalitesini istasyon kartında incele.', 'l13-eklem'),
  'LED + direnç (şeritli pertinaks)': M(1, 'Şeritli pertinaksta LED devresi: bacakları ve kablo uçlarını lehimle, LED yansın.', 'l13-hatalar'),
  'LED kiti (PCB)': M(1, 'İlk baskı devre kiti: beyaz baskıya göre lehimle, pil kablolarını pedlere bağla.', 'l13-kit'),
  '555 flaşör kiti (PCB)': M(2, '20 eklemli 555 flaşör kiti: tüm bacakları ve pil kablolarını lehimle, LED yanıp sönsün.', 'l13-kit'),
  'Transistörlü anahtar kiti (PCB)': M(2, 'Butonla NPN transistörü sürüp LED’i anahtarlayan kit; lehimle ve dene.', 'l13-kit'),
  'Arızalı kart: tamir et': M(3, 'Soğuk eklem, lehim köprüsü ve kalkmış ped içeren kartı onar: yeniden ısıt, fitil, jumper kablo.', 'l13-sokme'),
  'İki transistörlü flaşör (astable multivibratör)': M(2, 'Klasik iki transistörlü flaşör: çapraz bağlı kondansatörler transistörleri sırayla kesime sokar, iki LED dönüşümlü yanıp söner. Kondansatörü ya da baz direncini değiştirip hızın nasıl değiştiğini gör.', 'l4-transistor-anahtar'),
  'Gecikmeli kapanan merdiven lambası': M(1, 'Butona basınca kondansatör dolar; bırakınca Darlington onu yavaşça boşaltırken lamba birkaç saniye daha yanar (RC zaman gecikmesi).', 'l3-kondansator'),
  'Karanlıkta yanan lamba (LDR + transistör)': M(1, 'LDR’li gerilim bölücü transistörü sürer: ortam kararınca LED kendiliğinden yanar.', 'l3-sensor'),
  'Dokunmatik anahtar (Darlington)': M(1, 'Darlington transistörün ~1000 kat kazancı, parmağın 1 MΩ’luk direncinden geçen akımla bile LED’i yakar.', 'l4-kazanc'),
  'Sıcaklık alarmı (NTC + LM358)': M(2, 'NTC’li bölücü ile ayarlı eşik op-amp karşılaştırıcıda yarışır; sıcaklık aşılınca buzzer öter.', 'l4-opamp'),
  '555 ile motor hız kontrolü (PWM)': M(3, '555’in doluluk oranı potansiyometre ve iki diyotla ayarlanır; MOSFET motoru PWM ile sürer.', 'l4-555'),
  'Koşan ışık (555 + CD4017)': M(2, '555 saat darbesi üretir, CD4017 onluk sayıcı her darbede bir sonraki LED’i yakar.', 'l4-555'),
  'Ayarlı güç kaynağı (LM317)': M(2, 'LM317 ve iki dirençle 1,25 V’tan 12 V’a ayarlanabilen çıkış: V = 1,25·(1 + R2/R1).', 'l4-regulator'),
  'Su seviyesi uyarıcı (şamandıra)': M(1, 'Mıknatıslı şamandıra yükselince reed anahtar kapanır, transistör buzzer ve LED’i çalıştırır.', 'l4-transistor-anahtar'),
  'RGB renk karıştırıcı': M(1, 'Üç potansiyometreyle RGB LED’in kırmızı, yeşil ve mavi kanallarını PWM ile karıştır.', 'l6-adc'),
  'Reaksiyon süresi oyunu': M(1, 'LED rastgele bir anda yanar; butona basana kadar geçen süre millis() ile ölçülür.', 'l7-millis'),
  'Elektronik zar': M(2, 'random() ve bit maskeleriyle 7 LED’de zar yüzü; butona basınca zar yuvarlanır.', 'l7-dizi'),
  'Termometre (LM35 + LCD)': M(1, 'LM35’in 10 mV/°C çıkışını analog oku, sıcaklığı I2C LCD’de göster.', 'l8-lcd'),
  'Otomatik bitki sulama': M(2, 'Toprak kuruyunca röle 12 V pompayı açar; histerezisle pompa sürekli aç-kapa yapmaz.', 'l8-role'),
  'Akıllı fan (DHT11 + MOSFET)': M(2, 'Sıcaklık arttıkça MOSFET modülüyle 12 V fanın PWM hızı artar.', 'l10-mosfet'),
  'Kronometre (TM1637)': M(2, 'Başlat/durdur ve sıfırla butonlarıyla saliseli kronometre; buton kenarı algılama.', 'l7-millis'),
  'Işık takip eden servo': M(2, 'İki LDR’yi karşılaştır, servo daha aydınlık tarafa dönsün (güneş paneli izleyici ilkesi).', 'l8-servo'),
  'Simon hafıza oyunu': M(3, 'Her turda uzayan ışık ve ses dizisini aynı sırayla tekrarla; diziler, fonksiyonlar, tone().', 'l7-fonksiyon'),
  'Mors kodu çalıcı': M(2, 'Seri porttan yazılan metni mors koduna çevirip buzzer ve LED ile çal.', 'l7-string'),
  'ESP32 dokunmatik lamba': M(1, 'TTP223 dokunmatik sensörle her dokunuşta lambayı aç-kapa (ESP32, 3,3 V).', 'l6-buton'),
  'ESP32 nefes alan LED': M(1, 'ESP32’de PWM ile LED’i yavaşça parlatıp söndür.', 'l6-adc'),
  'ESP32 RFID yoklama': M(3, 'RC522 ile öğrenci kartlarını oku, tanınan kartta adı ve zamanı yazdır (SPI).', 'l9-spi'),
  'ESP32 web sunucuyla LED': M(2, 'ESP32 Wi-Fi’ye bağlanır, web sayfası sunar; Tarayıcı sekmesinden AÇ/KAPA ile LED’i yönet.', 'l9-wifi'),
  'ESP32 web termometre (DHT11)': M(3, 'DHT11 sıcaklık ve nemini web sayfasında göster; sayfa fetch ile 2 sn’de bir yenilenir.', 'l9-wifi'),
  'ESP32 MQTT ile uzaktan kontrol': M(3, 'Buton durumunu MQTT ile yayınla, ev/led konusundan gelen mesajla LED’i sür.', 'l9-wifi'),
  'Pico hava istasyonu (OLED)': M(2, 'MicroPython ile DHT11 ölçümünü SSD1306 OLED’de yazı ve çubukla göster.', 'l12-hava'),
  'Pico NeoPixel seviye göstergesi': M(2, 'Potansiyometre değerine göre 8 LED’li NeoPixel halkada yeşilden kırmızıya seviye çubuğu.', 'l6-rpi'),
  'Pico step motor': M(2, 'MicroPython ile yarım adım dizisini bobinlere gönder, step motoru ileri-geri döndür.', 'l8-servo'),
};

export const LEVEL_NAMES = ['', 'Kolay', 'Orta', 'İleri', 'Üniversite'];
const BOARD_NAME = { uno: 'Arduino', nano: 'Arduino', esp32: 'ESP32', rpi4: 'Raspberry Pi', pico: 'Pico' };
const HIDE = new Set(['breadboard', 'perfboard', 'stripboard', 'pcbkit', 'junction', 'note', 'ground']);

const cache = new Map();
/** Projenin devresinden çıkarılan özet: malzeme listesi, kart, ana parça */
export function projectInfo(p) {
  if (cache.has(p.name)) return cache.get(p.name);
  let c = null;
  try {
    c = p.build ? p.build() : null;
  } catch {
    c = null;
  }
  const counts = new Map();
  for (const k of c?.components || []) if (!HIDE.has(k.type)) counts.set(k.type, (counts.get(k.type) || 0) + 1);
  if (p.form) {
    // form projesi: pil + (anahtar) + satırlardaki bileşenler
    const add = (t) => counts.set(t, (counts.get(t) || 0) + 1);
    add('battery');
    if (p.form.hasSwitch) add('switch');
    for (const r of p.form.rows || []) add(r.type);
  }
  const parts = [...counts.entries()].map(([type, n]) => ({ type, n, name: getPart(type).name })).sort((a, b) => b.n - a.n);
  const boardType = (c?.components || []).map((k) => k.type).find((t) => BOARD_NAME[t]);
  // küçük resim için "en ilginç" parça: kart yoksa en az sıradan olan
  const plain = ['resistor', 'led', 'battery', 'wire', 'switch', 'button', 'capacitor', 'electrolytic', 'diode', 'dcsupply', 'ammeter', 'voltmeter', 'multimeter', 'potentiometer'];
  const hero = boardType && counts.size > 1 ? [...counts.keys()].find((t) => !BOARD_NAME[t] && !plain.includes(t)) || boardType : [...counts.keys()].find((t) => !plain.includes(t)) || [...counts.keys()][0];
  const info = {
    parts,
    total: parts.reduce((a, x) => a + x.n, 0),
    board: boardType ? BOARD_NAME[boardType] : null,
    hero: hero || 'led',
    code: !!boardType,
    meta: META[p.name] || M(2, '', null),
  };
  cache.set(p.name, info);
  return info;
}

/** Türkçe duyarsız arama: ad, açıklama, grup ve parça adlarında */
const fold = (s) => String(s).toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
/** tr: arayüz dilindeki adlarla da aransın diye çevirici (isteğe bağlı). */
export function filterProjects(list, { q = '', lvl = 0, board = 'all', favs = null, tr = null } = {}) {
  const words = fold(q).split(/\s+/).filter(Boolean);
  return list.filter((p) => {
    const info = projectInfo(p);
    if (lvl && info.meta.lvl !== lvl) return false;
    if (board === 'none' && info.board) return false;
    if (board !== 'all' && board !== 'none' && info.board !== board) return false;
    if (favs && !favs.has(p.name)) return false;
    if (!words.length) return true;
    const texts = [p.name, p.group, info.meta.desc, ...info.parts.map((x) => x.name)];
    const hay = fold(`${texts.join(' ')} ${info.board || ''}${tr ? ` ${texts.map((x) => tr(x)).join(' ')}` : ''}`);
    return words.every((w) => hay.includes(w));
  });
}
