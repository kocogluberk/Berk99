// Kod rehberleri: drone masa projeleri (presets-drone2.js). Biçim: src/ui/guide-view.js · denetim: tests/guides.test.js
// "olc" değerleri projenin ilk kartındaki kod değiştirilip devrede ölçülerek yazıldı.
export default {
  'Tümler filtre: jiroskop ile ivmeölçeri birleştir (MPU6050)': {
    nasil: [
      { p: 'Gözlerin kapalı bir sandalyede döndürüldüğünü düşün. İlk saniyelerde ne kadar döndüğünü iyi bilirsin, bir süre sonra şaşırırsın. Gözünü açıp duvara bakınca yönünü düzeltirsin; ama sandalye sarsılırken duvar da titrer. **Jiroskop** gözü kapalı histir, **ivmeölçer** titreyen duvardır.' },
      { table: { head: ['Sensör', 'Ne ölçer?', 'Güçlü yanı', 'Zayıf yanı'], rows: [
        ['İvmeölçer', 'Yerçekiminin yönü', 'Uzun sürede kaymaz', 'Titreşimde ±6° oynar'],
        ['Jiroskop', 'Dönüş hızı (°/s)', 'Pürüzsüz ve hızlı', 'Saniyede 1,5° kayar'],
      ] } },
      { h: 'İkisini tartarak topla' },
      { p: 'Kod her turda önce jiroskopla bir adım ilerler, sonra sonucu ivmeölçere doğru **yüzde 2** çeker. Bir turda bu çekiş hissedilmez, titreşim de geçemez. Saniyede yaklaşık 100 tur atıldığı için kayma birikmeye fırsat bulamaz.' },
      { formula: 'açı = α · (açı + hız · dt) + (1 − α) · ivme açısı', where: ['α = 0,98: jiroskoba verilen pay', 'dt: iki tur arasındaki süre (s)', 'τ = α · dt / (1 − α) ≈ 0,49 s: bundan hızlı değişim jiroskoptan, yavaş değişim ivmeölçerden gelir'] },
      { box: 'tip', title: 'SANAL ne işe yarıyor?', text: 'Masadaki sensör hareketsizdir. Kod bilinen bir sallanma (±20°, 5 saniyede bir tur) üretir, sensörlere titreşim ve sapma ekler. Doğru açı bilindiği için üç yöntemin hatası da hesaplanır. Gerçek kartta `SANAL = false` yaparsın; o zaman hata satırı anlamını yitirir.' },
    ],
    akis: [
      ['bas', 'Başla: sensörü sıfırla'],
      ['is', 'Geçen süreyi (dt) ölç'],
      ['is', 'İvmeden açı, jiroskoptan hız al'],
      ['eger', 'SANAL açık mı?', 'Sallanma, titreşim, sapma ekle'],
      ['is', 'Jiroskop açısını topla'],
      ['is', 'Tümler filtreyi hesapla, servoya yaz'],
      ['eger', '5 saniye doldu mu?', 'RMS hataları yaz, sıfırla'],
      ['don', '10 ms bekle, başa dön'],
    ],
    kod: [
      { at: 'const bool SANAL = true;', n: 5, t: 'Ayarlar', d: 'Süzgecin tek ayarı `ALFA`’dır. Altındaki üç sayı sanal ortamı kurar: sallanmanın büyüklüğü, titreşim ve jiroskop sapması. Gerçek kartta bunların yerini fizik alır.' },
      { at: 'if (mpu.begin() != 0)', n: 2, t: 'Sıfırlama', d: '`calcOffsets` sensörün durgun haldeki okumasını sıfır kabul eder. Bu sırada kartı oynatırsan yanlış bir sıfır saklanır ve açı düz masada bile kayar.' },
      { at: 'unsigned long simdi = micros();', n: 3, t: 'Gerçek dt', d: 'Seri yazı bazı turları uzatır. dt sabit 0,01 yazılsaydı uzun turlarda dönüş eksik toplanırdı. `micros()` farkı her turun gerçek süresini verir.' },
      { at: 'float ivmeAci = atan2(', n: 2, t: 'İki sensör, iki dil', d: 'İvmeölçer doğrudan açı verir (Y ve Z bileşenlerinin oranından), jiroskop ise hız. İkisinin de birimi derece ve derece/saniye olmalı; biri radyan kalırsa süzgeç sessizce yanlış çalışır.' },
      { at: 'jiroAci += jiroHiz * dt;', n: 3, t: 'Yalnız jiroskop ve süzgeç', d: 'İlk satır karşılaştırma içindir: sapma da her turda toplanır ve hiç silinmez. İkinci satır aynı toplama işlemini yapar ama ardından ivmeölçere yüzde 2 yaklaşır; birikmiş hatayı sürekli törpüleyen parça budur.' },
      { at: 'topI += sq(ivmeAci - gercek);', n: 2, t: 'Hatayı sayıya çevir', d: 'Hatanın karesi toplanır, 5 saniye sonunda ortalamasının karekökü alınır (RMS). Düz ortalama alınsaydı artı ve eksi titreşimler birbirini götürür, ivmeölçer hatasız görünürdü.' },
    ],
    dene: [
      { t: 'İvmeölçeri kapat', find: 'ALFA = 0.98', to: 'ALFA = 1.0', d: '(1 − α) sıfır olur, düzeltme kalmaz. Süzgeç yalnız jiroskopla aynı eğriye döner ve sürekli kayar.', olc: '25–30. saniyelerde tumler hatası 41,2°. İlk kodda aynı aralıkta 0,8°.' },
      { t: 'İvmeölçere daha çok güven', find: 'ALFA = 0.98', to: 'ALFA = 0.90', d: 'τ 0,09 saniyeye iner. Sapmanın bıraktığı kalıcı hata küçülür ama titreşim süzgeçten geçer; eğri dişli görünür.', olc: '30 saniyenin ortalamasında hata 0,76°. İlk kodda 0,70°: ikisi yakın, hatanın türü farklı.' },
      { t: 'Jiroskoba çok güven', find: 'ALFA = 0.98', to: 'ALFA = 0.995', d: 'Eğri çok pürüzsüzdür ama sapma daha uzun süre birikir: kalıcı hata sapma · τ ile büyür.', olc: '30 saniyenin ortalamasında hata 2,75°; son 5 saniyede 3,01°.' },
      { t: 'Kusursuz jiroskop', find: 'SAPMA = 1.5', to: 'SAPMA = 0', d: 'Kayma olmasaydı tek başına jiroskop yeterdi. Süzgeçteki hatanın çoğunun da sapmadan geldiğini görürsün.', olc: 'jiro hatası 0,16°, tumler hatası 0,30°. Gerçek jiroskopta sapma sıcaklıkla değişir, sıfır kalmaz.' },
    ],
    ileri: [
      'Aynı süzgeci Y ekseni için de yaz ve ikinci bir servoyla göster.',
      'Toplam ivmeyi hesapla: 1 g’den çok farklıysa o turda ivmeölçeri yok say. Bu, hızlanan drone’da neyi düzeltir?',
      'İvme açısı ile süzgeç arasındaki farktan jiroskop sapmasını kestirip hızdan çıkar. Kalıcı hata ne oluyor?',
    ],
  },

  'Motor mikseri: gaz, yatış, yunuslama ve sapmadan dört motora': {
    nasil: [
      { p: 'Dört kişinin köşelerinden tuttuğu bir masayı düşün. Masayı kaldırmak için herkes aynı anda kaldırır. Sağa eğmek için soldakiler biraz yükseltir, sağdakiler biraz indirir. **Mikser** bu işi yapar: pilotun dört isteğini dört motora dağıtır.' },
      { p: 'Motorların yeri X düzenindedir. Sağa sapma (olduğu yerde dönme) motorların **dönüş yönünden** yararlanır: saat yönünün tersine dönen pervaneler hızlanınca gövde tepkiyle saat yönünde döner.' },
      { table: { head: ['Motor', 'Yer', 'Yatış (sağa)', 'Yunuslama (ileri)', 'Sapma (sağa)'], rows: [
        ['M1', 'ön sağ', '−', '−', '+'],
        ['M2', 'arka sağ', '−', '+', '−'],
        ['M3', 'arka sol', '+', '+', '+'],
        ['M4', 'ön sol', '+', '−', '−'],
      ] } },
      { formula: 'motor = gaz ± yatış ± yunuslama ± sapma', where: ['gaz: 0–255 arası toplu güç', 'öteki üçü: çubuk konumu · 64 (−64 … +64)', 'işaretler: tablodaki satır'] },
      { h: 'Motor sınıra dayanınca' },
      { p: 'Motor 255’ten hızlı dönemez. Tam gazda sağa yatmak istersen sol motorlar daha fazla hızlanamaz. Kod bu durumda **farkı korur, toplu gazdan vazgeçer**: drone biraz alçalır ama yatabilir. Gaz çok azken de tersini yapar ve tabanı kaldırır. Yarış drone’larındaki “airmode” bu fikirdir.' },
      { box: 'warn', title: 'Neden yükseklikten vazgeçilir?', text: 'Birkaç metre alçalmak düzeltilir. Yönelmesini denetleyemeyen drone ise devrilir ve itkisi yana döner. Bu yüzden öncelik her zaman açıdadır.' },
    ],
    akis: [
      ['bas', 'Başla: motor uçlarını kur'],
      ['is', 'Dört potu oku: gaz ve üç istek'],
      ['is', 'Tablodan her motorun farkını bul'],
      ['eger', 'Bir motor 255’i aşacak mı?', 'Toplu gazı düşür'],
      ['eger', 'Bir motor 13’ün altında mı?', 'Toplu gazı kaldır'],
      ['eger', 'Gaz kapalı mı?', 'Bütün motorlar 0'],
      ['is', 'Dört motora PWM yaz'],
      ['don', '20 ms bekle, başa dön'],
    ],
    kod: [
      { at: 'const int MOTOR[4]', n: 4, t: 'Motorlar ve sınırlar', d: 'Dizideki sıra M1–M4 sırasıdır; pin değişirse yalnız bu satır değişir. `BOSTA` motorun havada tamamen durmasını önler: duran motorun yeniden kalkması zaman alır, drone o sırada denetimsiz kalır.' },
      { at: 'const int MIKS[4][3]', n: 1, t: 'Karıştırma tablosu', d: 'Drone’un biçimi bu 12 sayıdadır. Altı motorlu bir gövdeye geçmek için kod aynı kalır, tablo uzar. Her sütunun toplamı sıfırdır; bu sayede yatış isteği toplam itkiyi değiştirmez.' },
      { at: 'float cubuk(int pin)', n: 4, t: 'Çubuk −1 … +1', d: 'Potun ortası 512’dir, ondan sapma orana çevrilir. Yüzde 2’lik ölü bölge olmasa ortada bırakılan pot bile motorları birkaç PWM ayırır ve drone yavaşça bir yana kayardı.' },
      { at: 'float fark[4], enCok', n: 7, t: 'Farkları topla', d: 'Her motor için üç istek tablo işaretiyle çarpılıp toplanır. En büyük ve en küçük fark aynı döngüde bulunur; sonraki adım yalnız bu iki sayıya bakar.' },
      { at: 'float olcek = 1, taban = gaz;', n: 5, t: 'Doyma kararı', d: 'Önce farkların toplam genişliği motor aralığına sığıyor mu diye bakılır; sığmıyorsa hepsi aynı oranla küçülür, oranlar bozulmaz. Sonra taban, en hızlı motor 255’te ve en yavaşı 13’te kalacak biçimde kaydırılır.' },
      { at: 'm[i] = gaz < 5 ? 0', n: 2, t: 'Gaz kapalıyken dur', d: 'Tabanı kaldıran satır gaz sıfırken de çalışsaydı, masada yatış potuna dokunan biri pervaneleri döndürürdü. Bu koşul ondan sonra gelir ve son sözü söyler.' },
    ],
    dene: [
      { t: 'Bir işareti ters çevir', find: '{ {-1, -1, 1}', to: '{ {1, -1, 1}', d: 'M1 yatışta yanlış yöne tepki verir. Sağa yatarken sağ öndeki motor da hızlanır: gerçek drone yatmak yerine çapraz devrilirdi.', olc: 'Yatış %75: M1 95 yerine 159; M1, M3 ve M4 eşit, yalnız M2 95.' },
      { t: 'Motorları tek tek kırp', find: 'round(taban + fark[i] * olcek)', to: 'constrain(round(gaz + fark[i]), 0, TAM)', d: 'Doyma hesabını atlarsın. Gaz ve yatış %100 iken sol motorlar tavana çarpar, sağ-sol farkının yarısı kaybolur.', olc: 'Fark 255 − 191 = 64. İlk kodda 255 − 127 = 128.' },
      { t: 'Çubuğu sertleştir', find: 'ETKI = 64', to: 'ETKI = 120', d: 'Aynı çubuk konumu motorları daha çok ayırır. Tam gazda toplu güçten daha fazla vazgeçilir.', olc: 'Yatış %75: 67 ve 187 (ilk kodda 95 ve 159). Gaz ve yatış %100: taban 191 yerine 135.' },
      { t: 'Airmode’u kaldır', find: 'if (taban + enAz * olcek < BOSTA) taban = BOSTA - enAz * olcek;', to: '', d: 'Gazı %8’e, yatışı %100’e getir. Sağ motorlar için eksi değer çıkar, motor durur; yatış isteğinin üçte biri kaybolur. Alçalırken yönelme zayıflar.', olc: 'Sağ motorlar −44 hesaplanır ve durur, sol 84. İlk kodda 13 ve 141.' },
    ],
    ileri: [
      'Tabloyu + düzeni için yeniden yaz: motorlar önde, sağda, arkada ve solda olsun.',
      'Çubuğun ortasını yumuşat: x yerine 0,4·x + 0,6·x³ kullan. Küçük hareketlerde fark ne kadar azalıyor?',
      'Doyma sırasında önce sapma isteğini, yetmezse yatış ve yunuslamayı küçülten bir sürüm yaz. Neden sapma feda edilir?',
    ],
  },

  'RC alıcı kanalı okuma ve failsafe (1000–2000 µs)': {
    nasil: [
      { p: 'Bir arkadaşın sana saniyede 50 kez el fenerini yakıp söndürüyor. Bilgi, fenerin **ne kadar süre yandığında**: 1 milisaniye “gazı kapat”, 2 milisaniye “tam gaz”. RC alıcının kanal ucu da böyle konuşur. Bu devrede soldaki Uno alıcıyı taklit eder, sağdaki Uno uçuş kartıdır.' },
      { p: 'Uçuş kartı kronometreyi **kesmeyle** çalıştırır. Ucun gerilimi değiştiği anda işlemci elindeki işi bırakır, saate bakar ve geri döner. Böylece ana döngü darbeyi beklemez; aynı sırada motoru, LED’leri ve seri portu yönetir.' },
      { formula: 'gaz (%) = (genişlik − 1000) / 10', where: ['genişlik: µs, 16 darbenin ortalaması', '1050 µs altı sıfır sayılır'] },
      { h: 'Üç durum' },
      { table: { head: ['Durum', 'Ne zaman?', 'Motor', 'Çıkış yolu'], rows: [
        ['KILITLI (0)', 'Açılışta', 'Durur', 'Sinyal var ve çubuk dipte'],
        ['UCUS (1)', 'Kilit çözülünce', 'Çubuğu izler', 'Sinyal kesilirse FAILSAFE'],
        ['FAILSAFE (2)', '0,5 s darbe gelmezse', 'Durur, buzzer öter', 'Sinyal geri gelir ve çubuk dibe iner'],
      ] } },
      { box: 'warn', title: 'Bağlantı geri geldi, motor dönsün mü?', text: 'Hayır. Pilot o sırada drone’a doğru yürüyor olabilir ve çubuk yukarıda kalmış olabilir. Kilidin yalnız çubuk dipteyken açılması bu yüzden bir güvenlik kuralıdır.' },
    ],
    akis: [
      ['bas', 'Başla: KILITLI, D2’ye kesme bağla'],
      ['eger', 'Kesme yeni darbe ölçtü mü?', 'Diziye yaz, zamanı sakla'],
      ['is', 'Son 16 darbenin ortalamasını al'],
      ['eger', '0,5 s’dir darbe yok mu?', 'FAILSAFE: gazı kes'],
      ['eger', 'Sinyal var, çubuk dipte mi?', 'UCUS: kilidi aç'],
      ['is', 'Motoru, LED’leri, buzzer’ı sür'],
      ['don', 'Beklemeden başa dön'],
    ],
    kod: [
      { at: 'enum Durum { KILITLI, UCUS, FAILSAFE };', n: 2, t: 'Durumlara ad ver', d: '`enum` durumları 0, 1, 2 diye numaralar ama kodda adlarıyla kullanmanı sağlar. Açılış değeri KILITLI’dir: kart uçuşun ortasında yeniden başlasa bile motor kendiliğinden dönmez.' },
      { at: 'volatile unsigned long yukselis', n: 2, t: 'Kesmeyle paylaşılan değişkenler', d: '`volatile` derleyiciye “bu değer her an değişebilir, her seferinde bellekten oku” der. Yazılmasa derleyici eski değeri saklayıp yeni darbeyi hiç görmeyebilir.' },
      { at: 'void kenar() {', n: 4, t: 'Kesme işlevi', d: 'Yükselen kenarda saat saklanır, düşen kenarda fark alınır. İşlev bilerek kısadır: kesme sürerken millis, seri port ve öteki kesmeler bekler. Hesabın geri kalanı ana döngüdedir.' },
      { at: 'noInterrupts();', n: 4, t: 'Güvenli kopya', d: 'Uno 8 bitliktir, 4 baytlık sayıyı parça parça okur. Araya kesme girerse yarısı eski, yarısı yeni bir sayı çıkar. Kesmeler birkaç mikrosaniye kapatılıp kopya alınır.' },
      { at: 'if (g >= 900 && g <= 2100)', n: 6, t: 'Akla yatkın mı?', d: 'Aralık dışındaki darbe parazittir. Burada iki şey korunur: ortalama bozulmaz ve parazit “sinyal var” sayılıp failsafe süresini sıfırlamaz. 16’lık dizi dolunca en eski darbenin üstüne yazılır.' },
      { at: 'if (!sinyal && durum == UCUS)', n: 9, t: 'Durum geçişleri', d: 'Önce güvenlik denetlenir, sonra kilit açma. Failsafe’te dizi boşaltılır; yoksa sinyal döndüğünde ortalama eski gaz değerleriyle karışırdı. `dolu == N` koşulu kilidi ancak 16 taze darbeden sonra açar.' },
      { at: 'analogWrite(MOTOR, durum == UCUS', n: 4, t: 'Tek çıkış noktası', d: 'Motora yalnız bu satır yazar ve durum UCUS değilse 0 yollar. Motor komutu kodun başka yerlerine dağılsaydı bir dalda failsafe’i unutmak kolay olurdu.' },
    ],
    dene: [
      { t: 'Çok sabırsız failsafe', find: 'KAYIP = 500', to: 'KAYIP = 15', d: 'Süre, iki darbe arasındaki 20,3 ms’den kısa kalır. Sağlam bağlantı bile her karede kopmuş görünür. Çubuğu %50’ye getir ve motoru izle.', olc: 'Motor hiç sürekli dönmez: %50 gazda 0 mA. İlk kodda LED akımı 3,96 mA.' },
      { t: 'Çok sabırlı failsafe', find: 'KAYIP = 500', to: 'KAYIP = 2000', d: 'Sinyal kablosunu aç ve süre tut. Drone bu sürede son gaz komutuyla uçmayı sürdürürdü; 10 m/s hızda 20 m yol demektir.', olc: 'KAYIP2000' },
      { t: 'Kilit kuralını kaldır', find: 'dolu == N && gaz == 0 && durum != UCUS', to: 'dolu == N && durum != UCUS', d: 'Çubuk %50’deyken kabloyu aç, sonra kapat. Sinyal gelir gelmez motor kendiliğinden döner: gerçek pervanede yaralanma nedenidir.', olc: 'Bağlantı döndükten 0,8 s sonra motor LED’i 3,96 mA. İlk kodda 0 mA.' },
      { t: 'Ortalama alma', find: 'const int N = 16', to: 'const int N = 1', d: 'Simülatör kesmeyi 0,5 ms’lik adımlarla gördüğü için tek darbe 500 µs oynar. Gerçek Uno’da oynama birkaç µs’dir, 1–4 darbe yeter.', olc: 'Çubuk %50’de sabitken us 1500 ile 2000 arasında gezer. İlk kodda 1500–1531.' },
    ],
    ileri: [
      'D3’e ikinci bir kanal ekle ve onu arm anahtarı olarak kullan. İki kesme işlevi hangi değişkenleri paylaşmamalı?',
      'Failsafe’te gazı birden kesme, 2 saniyede sıfıra indir. Hangi yükseklikte hangisi daha güvenlidir?',
      'Ortalama yerine son 5 darbenin ortancasını (medyan) al. Tek bir bozuk darbeye hangisi daha dayanıklı?',
    ],
  },
};
