// Föy partisi prj-g: drone masa projeleri (presets-drone2.js; biçim: index.js).
// Kuram sütunu koddaki sabitlerden hesaplanır; Simülasyon sütunu ölçülmüştür, tests/labs-prj-g.test.js yeniden ölçer.
import { CF, MX, RC, RTH, HDG, ALT, RF, adcOf, sar180 } from '../presets-drone2.js';

const EXP = ['Ölçüm', 'Kuram', 'Simülasyon'];
const HDR = ['Büyüklük', 'Değer', 'Nasıl seçildi'];
/** Türkçe sayı: ondalık virgül, gerçek eksi */
const f = (v, d = 2) => {
  const s = Math.abs(v).toFixed(d).replace('.', ',');
  return v < 0 && /[1-9]/.test(s) ? `−${s}` : s;
};
// Uno çıkışı ≈ 25 Ω iç dirençli; LED 220 Ω ile. doluluk 0…1
const VF = { red: 1.9, blue: 3.0, white: 3.1 };
const led = (renk, doluluk = 1) => `${f(((5 - VF[renk]) / (220 + 25)) * 1000 * doluluk)} mA`;

const yatik = MX.mix();
const tam = MX.mix({ gaz: 100, yatis: 100, yunus: 50, sapma: 50 });
const dip = MX.mix({ gaz: 8, yatis: 100, yunus: 50, sapma: 50 });
const kuzey = [RTH.gps[0] + 0.001, RTH.gps[1]];

export default {
  'Tümler filtre: jiroskop ile ivmeölçeri birleştir (MPU6050)': {
    aim: 'İvmeölçerin titreyen açısı ile jiroskobun kayan açısını tek satırlık bir süzgeçte birleştirmek; üç yöntemin hatasını aynı anda ölçmek.',
    theory: [
      'İvmeölçer yerçekiminin yönünü ölçer: açı = atan2(Y, Z). Uzun sürede doğrudur ama pervane titreşimi her okumayı bozar.',
      `Jiroskop dönüş hızını ölçer; hız zamanla toplanınca açı çıkar. Sonuç pürüzsüzdür ama ${f(CF.sapma, 1)}°/s’lik sıfır kayması da toplanır: t saniye sonra hata ${f(CF.sapma, 1)} · t derecedir.`,
      `Tümler filtre: açı = α · (açı + hız · dt) + (1 − α) · ivme açısı. Hızlı değişimi jiroskoptan, yavaş değişimi ivmeölçerden alır. Geçiş süresi τ = α · dt / (1 − α) = ${f(CF.alfa)} · ${f(CF.ms / 1000)} / ${f(1 - CF.alfa)} = ${f(CF.tau())} s.`,
      `Sapma süzgeçte büyümez, sabit bir hataya oturur: ${f(CF.sapma, 1)} · τ = ${f(CF.eFilt())}°. İvmeölçerin ${f(CF.rmsAcc)}°’lik gürültüsünden geriye ${f(CF.nFilt)}° kalır. İkisinin karesel toplamı ${f(CF.rmsFilt)}°’dir.`,
      'Masadaki MPU6050 hareketsizdir. SANAL = true iken sallanmayı, titreşimi ve sapmayı kod ekler; bu sayede doğru açı bilinir ve hata hesaplanır.',
    ],
    design: [
      HDR,
      ['α', f(CF.alfa), `τ ≈ ${f(CF.tau(), 1)} s: pervane titreşiminden yavaş, jiroskop kaymasından hızlı`],
      ['Döngü beklemesi', `${CF.ms} ms`, 'Saniyede yaklaşık 100 okuma; dt micros() ile ölçülür'],
      ['Sanal sallanma', `±${CF.A}°, ${1 / CF.F} s’de bir tur`, 'Seri çizicide gözle izlenecek kadar yavaş'],
      ['Jiroskop sapması', `${f(CF.sapma, 1)}°/s`, 'Isınan bir MPU6050’de görülebilecek büyüklük; kaymayı birkaç saniyede gösterir'],
    ],
    procedure: [
      'Simülasyonu başlat, seri çiziciyi aç. gercek, ivme, jiro ve tumler eğrilerini ayırt et.',
      'İlk 5 saniyenin sonunda yazılan RMS hata satırını tabloya geçir. 60 saniyeye kadar bekle ve on iki satırın ortalamasını al.',
      '60. saniyede jiro ile gercek arasındaki farkı oku; sapma · t çarpımıyla karşılaştır.',
      'MPU6050’yi seç, X eğimini 40° yap. tumler ile gercek arasındaki farkın kaç saniyede yaklaşık üçte birine indiğini oku; bu süre τ’ya yakındır.',
      'ALFA’yı 0,90 yap ve ikinci adımı yinele. Eğrinin daha titrek olduğunu, ortalamasının ise gercek eğrisine daha yakın durduğunu gör.',
      'ALFA’yı 0,995 yap. Kalıcı hatanın neden arttığını τ formülüyle açıkla.',
    ],
    expected: [
      EXP,
      ['İvmeölçer açısının hatası (RMS)', `${f(CF.rmsAcc)}°`, '3,52°'],
      ['Jiroskop açısının hatası (ilk 5 s, RMS)', `${f(CF.rmsGyro(0, CF.T))}°`, '4,22°'],
      ['Tümler filtre hatası (RMS, 60 s)', `${f(CF.rmsFilt)}°`, '0,74°'],
      ['Jiroskop kayması (60. saniye)', `${f(CF.eGyro(60), 1)}°`, '89,7°'],
      ['Süzgecin zaman sabiti (40° eğim)', `${f(CF.tau())} s`, '0,50 s'],
    ],
    errors: [
      'dt sabit 0,01 yazılmış → seri çıktı döngüyü uzattıkça jiroskop açısı eksik toplanır → dt’yi her turda micros() farkından hesapla.',
      'İvme açısı radyan, jiroskop derece/s → süzgeç hep sıfıra yakın kalır → atan2 sonucunu 180/π ile çarp.',
      'Jiroskop ekseni ya da işareti ivmeninkine uymuyor → sallanınca açı önce ters yöne gider → sensörü elinle eğ, iki değerin aynı yöne arttığını doğrula.',
      'calcOffsets() sırasında kart oynatılmış → açı düz masada bile kayar → açılışta kartı birkaç saniye hareketsiz bırak.',
    ],
    questions: [
      'Aynı süzgeç 4 ms’lik döngüde çalışırsa α = 0,98 için τ kaç saniye olur?',
      'τ’yu 1 s yapmak istiyorsun, dt = 10 ms. α kaç olmalı?',
      'Drone ileri doğru hızlanırken ivmeölçerin açısı neden yanlıştır ve süzgeç buna nasıl dayanır?',
      'Sapma açısını (yaw) bu süzgeçle neden düzeltemezsin?',
    ],
    answers: [
      `τ = 0,98 · 0,004 / 0,02 = ${f(CF.tau(0.004), 3)} s. Döngü hızlanınca aynı α daha kısa bir süreye karşılık gelir.`,
      `α = τ / (τ + dt) = 1 / 1,01 = ${f(1 / 1.01, 3)}.`,
      'İvmeölçer yerçekimi ile hızlanmayı ayıramaz; toplam vektör eğik görünür. Hızlanma τ’dan kısa sürerse süzgeç jiroskoba güvendiği için açı az bozulur.',
      'Yerçekimi düşey eksen çevresindeki dönüşte değişmez, ivmeölçer yaw’ı görmez. Referans için pusula gerekir.',
    ],
    extend: [
      'Aynı süzgeci Y ekseni için de yaz, iki servo ile yatış ve yunuslamayı göster.',
      'Toplam ivme 1 g’den çok farklıyken (1 − α) çarpanını sıfırla; hızlanırken ivmeölçere güvenme.',
      'Sapmayı da kestir: (ivme açısı − açı) farkının küçük bir bölümünü jiroskop sıfırına ekle. Kalıcı hatanın yok olduğunu ölç.',
    ],
  },

  'Motor mikseri: gaz, yatış, yunuslama ve sapmadan dört motora': {
    aim: 'Pilotun dört isteğini X düzenindeki dört motorun PWM’ine dağıtmak; motor sınırına dayanınca yönelme isteğini korumak.',
    safety: ['Bu devrede motor yerine LED var. Gerçek motorlarla denerken önce pervaneleri sök.'],
    theory: [
      'Her motor dört isteğin toplamıdır: motor = gaz ± yatış ± yunuslama ± sapma. İşaretler motorun yerine ve dönüş yönüne bağlıdır.',
      'Sağa yatmak için soldaki motorlar (M3, M4) hızlanır, sağdakiler (M1, M2) yavaşlar. İleri eğilmek için arkadakiler (M2, M3) hızlanır.',
      'Sağa dönmek için saat yönünün tersine dönen M1 ve M3 hızlanır; gövde onların tepkisiyle saat yönünde döner. İşaretlerin toplamı her sütunda sıfırdır, bu yüzden toplam itki değişmez.',
      `Yatış potu %${MX.pots.yatis} iken istek ${f(yatik.d[3], 1)} PWM’dir: sol motorlar ${yatik.gaz} + ${f(yatik.d[3], 1)}, sağ motorlar ${yatik.gaz} − ${f(yatik.d[3], 1)} alır.`,
      `Tam gazda yatış istenirse sol motorlar 255’i aşamaz. Kod motorları tek tek kırpmaz; toplu gazı ${tam.gaz}’ten ${f(tam.taban, 0)}’e indirir, fark korunur. Gaz çok düşükken de toplu gazı kaldırır (airmode).`,
    ],
    design: [
      HDR,
      ['ETKI', `${MX.etki} PWM`, 'Çubuk sonunda motora gazın dörtte biri kadar ekler'],
      ['BOSTA', `${MX.bosta} PWM`, 'Yaklaşık %5: gerçek motor havada durup yeniden kalkmaya zorlanmasın'],
      ['PWM uçları', '9, 6, 5, 10', 'Uno’da analogWrite yapabilen uçlar'],
      ['Ölü bölge', '%2', 'Ortadaki potun küçük kaçıklığı motorları ayırmasın'],
    ],
    procedure: [
      'Simülasyonu başlat. Yatış potunun orta ucu ile GND arasındaki gerilimi ve seri monitördeki M1–M4 değerlerini tabloya yaz.',
      'Yatış potunu %50’ye al. Dört motorun eşitlendiğini gör.',
      'Yunuslama potunu %80 yap; hangi iki LED’in parladığını yaz. Sonra ortala ve aynısını Sapma potuyla yap.',
      'Gaz ve Yatış potlarını %100’e getir. M4, M1 ve taban değerlerini yaz; kartın üstündeki L LED’inin yandığını gör.',
      `Yatış %100’de kalsın, gazı %8’e indir. Tabanın ${dip.gaz}’den ${f(dip.taban, 0)}’ye çıktığını doğrula.`,
      'Gazı %0 yap: yatış isteği dursa da bütün motorların 0 olduğunu gör. Bu kural neden gereklidir?',
    ],
    expected: [
      EXP,
      ['Yatış potunun orta ucu (%75)', `${f(5 * 0.75)} V`, '3,75 V'],
      ['M4 PWM (yatış %75)', `${yatik.m[3]}`, '159'],
      ['M1 PWM (yatış %75)', `${yatik.m[0]}`, '95'],
      ['M4 LED akımı (yatış %75)', led('white', yatik.m[3] / 255), '4,96 mA'],
      ['M4 PWM (gaz ve yatış %100)', `${tam.m[3]}`, '255'],
      ['M1 PWM (gaz ve yatış %100)', `${tam.m[0]}`, '127'],
      ['Toplu gaz (gaz ve yatış %100)', f(tam.taban, 0), '191'],
    ],
    errors: [
      'Tabloda bir işaret ters → drone o eksende düzelteceği yerde devrilir → her sütunu tek pot oynatıp hangi iki motorun arttığına bakarak doğrula.',
      'Motor numarası ile pin eşleşmesi karışık → yatış isteği sapma gibi çalışır → MOTOR dizisinin sırasını tablonun satır sırasıyla karşılaştır.',
      'Her motor ayrı ayrı constrain ile kırpılmış → tam gazda yatış isteğinin yarısı kaybolur → toplu gazı düşür, farkı koru.',
      'Servo kütüphanesi eklenmiş → Uno’da 9 ve 10 numaralı uçların analogWrite çıkışı durur → servoyu ESC için kullanacaksan dört motoru da Servo ile sür.',
    ],
    questions: [
      'Gaz 127, yatış +20, yunuslama +10, sapma 0 (PWM birimi). Dört motor kaç alır?',
      'Gaz 240, yalnız yatış +40 istendi. Kod taban ve motorları kaç yapar?',
      'Motorlar tek tek 255’e kırpılsaydı aynı istekte sağ-sol farkı kaç olurdu?',
      'Sapma isteği neden toplam itkiyi değiştirmez?',
    ],
    answers: [
      'M1 = 127 − 20 − 10 = 97, M2 = 127 − 20 + 10 = 117, M3 = 127 + 20 + 10 = 157, M4 = 127 + 20 − 10 = 137.',
      'Taban 255 − 40 = 215 olur. Sol motorlar 255, sağ motorlar 175 alır; fark 80 korunur.',
      'Sol motorlar 280 yerine 255, sağ motorlar 200 alırdı: fark 80 yerine 55 kalırdı.',
      'İki motor ne kadar hızlanırsa diğer ikisi o kadar yavaşlar. Ortalama PWM aynı kalır; itki PWM ile yaklaşık doğrusal ise toplam itki de aynı kalır.',
    ],
    extend: [
      'Altı motorlu (hexa) düzen için 6 satırlık bir tablo yaz; Uno’nun altı PWM ucunu kullan.',
      'Yatış potunun yerine tümler filtre projesindeki açı hatasını ver: P denetimli bir uçuş kontrolcüsünün iskeleti çıkar.',
      'Bir motoru bozulmuş say (hep 0). Kalan üç motorla hangi isteklerin karşılanamadığını tabloda incele.',
    ],
  },

  'RC alıcı kanalı okuma ve failsafe (1000–2000 µs)': {
    aim: 'RC alıcının kanal darbesini kesmeyle ölçüp gaza çevirmek; sinyal kesilince motoru yarım saniyede durdurmak ve kendiliğinden yeniden dönmesini önlemek.',
    safety: [
      'Failsafe’i gerçek drone’da pervaneler sökülüyken dene: kumandayı kapat ve motorların durduğunu gör.',
      'Bazı alıcılar sinyal kaybında darbeyi kesmez, son değeri yineler. Alıcının kendi failsafe ayarını da gaz dipte olacak biçimde yap.',
    ],
    theory: [
      `Kanal ucunda yaklaşık 20 ms’de bir darbe vardır; bilgi darbenin genişliğindedir: ${RC.min} µs çubuk dipte, ${RC.max} µs çubuk tepede. Bu, servoların da kullandığı biçimdir.`,
      'Kesme, D2 değiştiği anda kenar() işlevini çalıştırır. Yükselen kenarda micros() saklanır, düşen kenarda fark alınır. Ana döngü bu sırada başka iş yapabilir; pulseIn ise darbeyi beklerken programı durdurur.',
      `Gaz (%) = (genişlik − 1000) / 10. ${RC.dipGaz} µs’nin altı sıfır sayılır; çubuk dipteyken küçük oynamalar motoru döndürmez.`,
      `Son darbeden ${RC.kayip} ms geçerse durum FAILSAFE olur ve gaz sıfırlanır. Bu süre 20 ms’lik karelerden yaklaşık ${Math.floor(RC.kayip / (RC.kare / 1000))} darbeye denktir: birkaç kayıp darbe alarm vermez.`,
      `Simülatör kesmeleri 0,5 ms’lik adımlarla görür, bu yüzden tek darbenin ölçümü 500 µs oynar. Kod ${RC.n} darbenin ortalamasını alır. Gerçek Uno’da micros() 4 µs adımlıdır, 1–4 darbe yeter.`,
    ],
    design: [
      HDR,
      ['Kanal ucu', 'D2', 'Uno’da dış kesme yalnız D2 ve D3’te var'],
      ['Aşağı çekme direnci', '10 kΩ', 'Kablo kopunca giriş boşta kalmasın, parazit darbe sayılmasın'],
      ['Failsafe süresi', `${RC.kayip} ms`, 'Birkaç kayıp kareye dayanır, drone’u da kontrolsüz bırakmaz'],
      ['Kilit açma koşulu', 'gaz %0', 'Bağlantı geri geldiğinde motor birden dönmesin'],
    ],
    procedure: [
      'Simülasyonu başlat. Gaz çubuğu dipteyken seri monitörde “Hazir” yazısını bekle.',
      'Alıcı taklidinin D3 ucuna osiloskop bağla; iki darbe arasını ve darbe genişliğini oku.',
      'Gaz çubuğunu %50’ye getir. Seri monitördeki son on us değerinin ortalamasını ve Motor gazı LED’inin akımını yaz.',
      'Sinyal kablosu anahtarını aç; kablo kopmuş gibi olur. Motorun kaç saniyede durduğunu ölç; kırmızı LED ve buzzer’ı izle.',
      'Çubuğu %50’de bırakıp anahtarı kapat. Yeşil LED yandığı halde motorun dönmediğini gör.',
      'Çubuğu dibe çek, sonra yeniden aç. Kilidin hangi anda çözüldüğünü seri monitörden bul.',
    ],
    expected: [
      EXP,
      ['İki darbe arası', `${f(RC.kare / 1000)} ms`, '20,32 ms'],
      ['Darbe genişliği (çubuk %50)', `${f(RC.us(50), 0)} µs`, '1512 µs'],
      ['Motor LED akımı (çubuk %50)', led('white', Math.trunc((Math.trunc(RC.gaz(RC.us(50))) * 255) / 100) / 255), '3,96 mA'],
      ['Kablo kopunca motorun durma süresi', `${f(RC.kayip / 1000)} s`, '0,51 s'],
      ['Failsafe LED akımı', led('red'), '12,75 mA'],
    ],
    errors: [
      'Alıcının GND’si uçuş kartına bağlı değil → genişlik rastgele değerler alır → iki kartın GND’sini birleştir.',
      'yukselis ve genislik değişkenlerinde volatile yok → derleyici eski değeri kullanabilir, ölçüm donar → kesmede yazılan değişkenleri volatile tanımla.',
      'Döngüde delay(100) var → failsafe geç algılanır, darbeler kaçar → zamanlamayı millis() ile yap.',
      'Failsafe’ten çıkışta gaz koşulu yok → bağlantı gelince motor birden döner → kilidi yalnız çubuk dipteyken aç.',
    ],
    questions: [
      '1730 µs’lik darbe yüzde kaç gazdır?',
      'Failsafe süresi 50 ms olsaydı ne olurdu?',
      'pulseIn(2, HIGH) ile altı kanalı sırayla okumak en az ne kadar sürebilir?',
      'Kod aralık dışı darbeleri (900 µs altı, 2100 µs üstü) neden atar?',
    ],
    answers: [
      '(1730 − 1000) / 10 = %73.',
      'Art arda iki kare kaybolunca motor dururdu. Zayıf çekimde bu sık olur, drone havada güç kaybeder.',
      'Her kanal sırasını beklerse kanal başına bir kareye kadar, yani yaklaşık 20 ms gider: altı kanal 120 ms’yi bulabilir. Uçuş döngüsü için çok yavaştır.',
      'RC darbesi bu aralığın dışına çıkmaz; dışarıdaki değer parazittir. Sayılsaydı hem ortalamayı bozar hem de failsafe sayacını sıfırlardı.',
    ],
    extend: [
      'D3’e ikinci bir kanal ekle ve onu arm anahtarı yap: 1500 µs üstünde motor izinli olsun.',
      'Failsafe’te motoru birden kesmek yerine gazı 2 saniyede azaltan bir iniş kipi yaz.',
      'Sekiz kanalı tek kabloda taşıyan PPM biçimini araştır; aynı kesmeyle darbeler arası süreyi ölçerek çöz.',
    ],
  },

  'Eve dönüş oku: GPS uzaklığı ve pusulaya göre yön': {
    aim: 'GPS konumundan eve uzaklığı ve kerterizi hesaplamak; pusulayla birleştirip “eve doğru kaç derece dön” sorusunu bir okla yanıtlamak.',
    theory: [
      `Haversine formülü iki enlem-boylam arasındaki uzaklığı küre üzerinde verir. Dünya yarıçapı ${RTH.R / 1000} km alınır. 0,001° enlem ${f(RTH.uzak(kuzey, RTH.gps), 1)} m’dir; boylamın metre karşılığı cos(enlem) kadar küçülür.`,
      `Kerteriz, kuzeyden saat yönünde ölçülen yöndür: 0° kuzey, 90° doğu. Başlangıç noktasından eve kerteriz ${f(RTH.kerteriz(RTH.gps), 1)}°, yani kuzeydoğudur.`,
      `GPS konum verir, burnun nereye baktığını söylemez. Onu pusula verir: ${RTH.pusula}° okuma + ${RTH.sapma}° manyetik sapma = ${RTH.pusula + RTH.sapma}°.`,
      `Bağıl yön = kerteriz − burun = ${f(RTH.kerteriz(RTH.gps), 1)} − ${RTH.pusula + RTH.sapma} = ${f(RTH.bagil(RTH.gps, RTH.pusula), 1)}°. Eksi değer solda demektir. Ok servosu 90 − bağıl yön açısına gider.`,
      'Konum 3 saniye yenilenmezse kod oku ortaya alır ve “KONUM YOK” yazar. Eski konumla yön göstermek, hiç göstermemekten tehlikelidir.',
    ],
    design: [
      HDR,
      ['Varış yarıçapı', `${RTH.varis} m`, 'GPS’in birkaç metrelik hatasından küçük seçilirse “evdesin” hiç yanmaz'],
      ['En az uydu', '6', 'Ev noktası az uyduyla kaydedilirse dönüş metrelerce şaşar'],
      ['Değişken türü', 'double', 'Uno’da double da 32 bittir: enlemde adım yaklaşık 0,4 m olur. ESP32’de 64 bittir'],
      ['Pusula beslemesi', '3,3 V', 'QMC5883L 3,3 V’luk bir yongadır'],
    ],
    procedure: [
      'Simülasyonu başlat. Seri monitörden uzaklık, kerteriz ve bağıl yönü; ekrandan yön yazısını tabloya geçir.',
      `Pusulayı seç ve yönü ${Math.round(RTH.kerteriz(RTH.gps) - RTH.sapma)}° yap. Ekranda “DUZ GIT” yazmasını ve okun ortaya gelmesini izle.`,
      'Pusulayı 210° yap. Ev arkada kaldığında okun sonuna dayandığını ve ekrandaki açının 90°’yi geçtiğini gör.',
      'Evi kaydet düğmesine bas: uzaklık 0 m olur. Düğmeyi bırak.',
      'GPS’in enlemini 0,001 artır. Uzaklığı yaz; kerterizin neden 180° olduğunu açıkla.',
      'GPS’te konum kilidini kapat. Uyarının kaç saniye sonra geldiğini ölç.',
    ],
    expected: [
      EXP,
      ['Eve uzaklık (başlangıç)', `${f(RTH.uzak(RTH.gps), 1)} m`, '945,6 m'],
      ['Eve kerteriz (başlangıç)', `${f(RTH.kerteriz(RTH.gps), 1)}°`, '32,1°'],
      ['Bağıl yön (pusula 80°)', `${f(RTH.bagil(RTH.gps, RTH.pusula), 1)}°`, '−53,9°'],
      ['Ok servosu (pusula 80°)', `${f(90 - RTH.bagil(RTH.gps, RTH.pusula), 1)}°`, '143,9°'],
      ['Eve uzaklık (ev kaydedilip 0,001° kuzeye gidince)', `${f(RTH.uzak(kuzey, RTH.gps), 1)} m`, '111,2 m'],
    ],
    errors: [
      'GPS’in TX ucu 3 numaraya bağlı → hiç veri gelmez, ekranda hep “KONUM YOK” yazar → modülün TX’i kartın alıcı ucuna, yani 4’e gider.',
      'Açılar radyana çevrilmeden sin ve cos’a verilmiş → uzaklık binlerce kilometre çıkar → radians() kullan.',
      'Fark sarılmamış → burun 350°, ev 10° yönündeyken “340° sola dön” yazar → sonucu −180…+180 aralığına al.',
      'Pusula motor kablolarının yanında → gaz verdikçe yön kayar → pusulayı güç kablolarından uzağa, direğe tak.',
    ],
    questions: [
      'Eve kerteriz 20°, burun 340° yönünde. Kaç derece ve hangi yöne dönülür?',
      'Ankara’da (40° enlem) 0,001° boylam kaç metredir?',
      'Drone rüzgârda yan yan giderken GPS’in verdiği gidiş yönü ile pusula yönü neden farklıdır?',
      'Ev noktası neden motorlar açılırken kaydedilir, kart açılırken değil?',
    ],
    answers: [
      `20 − 340 = −320; sarılınca ${f(sar180(-320), 0)}°: sağa 40°.`,
      `111,2 · cos 40° = ${f(111.19 * Math.cos((40 * Math.PI) / 180), 1)} m.`,
      'GPS yer değiştirmenin yönünü ölçer, pusula burnun yönünü. Rüzgâr gövdeyi yana sürüklerse ikisi ayrılır.',
      'Kart açıldığında GPS henüz az uydu görür, konum onlarca metre şaşabilir. Kalkış anında konum oturmuştur ve drone gerçekten kalkış noktasındadır.',
    ],
    extend: [
      'Ekrana tahmini dönüş süresini ekle: uzaklık / 10 m/s.',
      'Dönüşten önce güvenli irtifaya çıkmayı ekle: 50 m’den yakınsa bulunduğu yükseklikte, uzaksa 30 m’de dönsün. Hedef irtifayı ekrana yaz.',
      'Kodu ESP32’ye taşı ve double ile float arasındaki uzaklık farkını seri monitörde karşılaştır.',
    ],
  },

  'Pusula ile burun yönü: sapma düzeltmesi ve en kısa dönüş': {
    aim: 'Manyetik yönü gerçek yöne çevirmek; hedefle farkı −180…+180° aralığına sarıp her zaman kısa yoldan dönmek.',
    theory: [
      'Pusula manyetik kuzeyi gösterir, harita ve GPS gerçek kuzeyi kullanır. Aradaki açıya manyetik sapma (deklinasyon) denir; yere ve yıla göre değişir. Kod doğu sapmasını artı sayar ve toplar.',
      `Pusula ${HDG.pusula}° okurken gerçek yön ${HDG.pusula} + ${HDG.sapma} = ${HDG.gercek(HDG.pusula)}°’dir. Toplam 360’ı aşarsa 360 çıkarılır.`,
      `Hedef ${f(HDG.hedef(HDG.pot), 1)}° iken düz çıkarma ${f(HDG.ham(HDG.pot, HDG.pusula), 1)}° verir: drone bir tam tura yakın sola dönerdi. 360 eklenince ${f(HDG.hata(HDG.pot, HDG.pusula), 1)}° çıkar: kısa yol sağdadır.`,
      `Hata ±${HDG.tol}° içindeyse yeşil LED yanar. Bu ölü bölge olmasa pusulanın 1°’lik oynaması LED’leri sürekli değiştirirdi.`,
    ],
    design: [
      HDR,
      ['Manyetik sapma', `${HDG.sapma}° doğu`, 'Ankara için yaklaşık değer; kendi yerin için güncel tabloya bak'],
      ['Tolerans', `±${HDG.tol}°`, 'Pusulanın 1° adımından büyük, gözle görülecek hatadan küçük'],
      ['LED direnci', '220 Ω', 'Üç renkte de akım 20 mA’in altında kalır'],
      ['Hedef ölçeği', '0–359°', 'Pot 0–5 V, analogRead 0–1023'],
    ],
    procedure: [
      'Simülasyonu başlat. Potun orta ucundaki gerilimi, seri monitördeki ham ve hata değerlerini tabloya yaz.',
      'Hangi LED’in yandığını gör ve akımını Özellikler’den oku.',
      'Pusulayı 40° yap: hata işaret değiştirir. Yanan LED’i yaz.',
      'Pusulayı 200° yap. Hatanın 180°’ye çok yaklaştığını gör. Sonra 195° yap: hangi LED yanar, neden?',
      `Pusulayı ${Math.round(HDG.hedef(HDG.pot) - HDG.sapma)}° yap ve yeşil LED’in yandığını doğrula.`,
      'Kodda SAPMA’yı 0 yap. Yeşil LED’in artık hangi pusula değerinde yandığını bul; fark sapma kadardır.',
    ],
    expected: [
      EXP,
      ['Hedef potunun orta ucu (%6)', `${f(5 * 0.06)} V`, '0,30 V'],
      ['Ham fark (pusula 350°)', `${f(HDG.ham(HDG.pot, 350), 1)}°`, '−335°'],
      ['Sarılmış hata (pusula 350°)', `${f(HDG.hata(HDG.pot, 350), 1)}°`, '25,4°'],
      ['Mavi LED akımı (sağa dön)', led('blue'), '8,35 mA'],
      ['Sarılmış hata (pusula 40°)', `${f(HDG.hata(HDG.pot, 40), 1)}°`, '−24,6°'],
      ['Sarılmış hata (pusula 200°)', `${f(HDG.hata(HDG.pot, 200), 1)}°`, '175,4°'],
    ],
    errors: [
      'Sapma ters işaretle eklenmiş → bütün yönler sapmanın iki katı şaşar → doğu sapması artı, batı sapması eksidir.',
      'Fark sarılmamış → kuzeyi geçerken drone uzun yoldan döner → sar180() kullan.',
      'QMC5883L yerine HMC5883L kütüphanesi seçilmiş → sensör yanıt vermez, yön hep 0 kalır → I2C adresine bak: QMC 0x0D, HMC 0x1E.',
      'Pusula demir vida ya da mıknatıs yakınında → yön bazı açılarda sıkışır → uzağa al, sonra kalibrasyon yap.',
    ],
    questions: [
      'Pusula 358°, sapma 6° doğu. Gerçek yön kaç derecedir?',
      'Gerçek yön 90°, hedef 280°. Kaç derece ve hangi yöne dönülür?',
      'Hata tam 180° ise kod hangi yönü seçer?',
      'Sapma batıda 10° ise kodda ne yazarsın?',
    ],
    answers: [
      '358 + 6 = 364 → 364 − 360 = 4°.',
      `280 − 90 = 190; sarılınca ${f(sar180(190), 0)}°: sola 170°.`,
      'sar180 +180’i olduğu gibi bırakır, −180’i +180 yapar. İki durumda da hata artıdır, sağa dön LED’i yanar.',
      'SAPMA = −10.0; pusula okumasından 10° çıkarılmış olur.',
    ],
    extend: [
      'İki LED’in yerine hatayla orantılı parlaklık kullan: 90° hatada tam parlak, 5° hatada sönük.',
      'Hedefe girişte ±4°, çıkışta ±8° kullan (histerezis). Yeşil LED’in sınırdaki titremesi azalır mı?',
      'Pusulayı MPU6050 ile birleştir: eğikken okunan yönü yatış ve yunuslama açılarıyla düzelt.',
    ],
  },

  'İrtifa kestirimi: barometre ve ivmeyi birleştir': {
    aim: 'Gürültülü barometre ile kayan ivme integralini iki durumlu bir gözlemcide birleştirmek; irtifayı ve dikey hızı aynı anda kestirmek.',
    theory: [
      `Barometre irtifayı basınçtan bulur: yerde 1 m yaklaşık 12 Pa’dır. Pervane rüzgârı ±${f(ALT.gurultu, 1)} m gürültü ekler ama ortalama kaymaz.`,
      `İvme iki kez toplanınca irtifa çıkar. ${f(ALT.sapma)} m/s²’lik küçük bir sıfır hatası ½ · a · t² ile büyür: ${ALT.T} s’de ${f(ALT.kayma(ALT.T), 1)} m.`,
      'Gözlemci iki sayı tutar: h ve v. İvmeyle ilerler, sonra barometre farkıyla (e = baro − h) ikisini de düzeltir: h += (v + L1 · e) · dt, v += (a + L2 · e) · dt.',
      `L1 = ${f(ALT.L1, 1)} ve L2 = ${f(ALT.L2, 1)} için doğal frekans √L2 = ${f(ALT.wn, 1)} rad/s, sönüm L1 / (2√L2) = ${f(ALT.zeta, 1)}. Yaklaşık 1 saniyeden hızlı değişimde ivmeye, yavaşında barometreye güvenir.`,
      `İvme sapması kestirimde birikmez, sabit kalır: irtifada a/L2 = ${f(ALT.eh)} m, hızda L1 · a/L2 = ${f(ALT.ev)} m/s. Buna süzülmüş gürültü (${f(ALT.nh)} m) ve basıncın yavaş dalgası (${f(ALT.dalga.rms)} m) eklenir; karesel toplam ${f(ALT.rms)} m’dir.`,
    ],
    design: [
      HDR,
      ['L1', `${f(ALT.L1, 1)} 1/s`, 'Sönüm 0,7: hedefi aşmadan yerleşir'],
      ['L2', `${f(ALT.L2, 1)} 1/s²`, 'Küçülürse gürültü azalır ama sapmanın bıraktığı hata büyür'],
      ['Döngü beklemesi', `${ALT.ms} ms`, 'İvme her turda yenidir; BMP280 varsayılan ayarda daha yavaş ölçer, aynı değer birkaç tur yinelenebilir'],
      ['Barometre beslemesi', '3,3 V', 'Çıplak BMP280 5 V’a dayanmaz'],
    ],
    procedure: [
      'Simülasyonu başlat. İlk saniyelerde yeşil LED’in yandığını, göstergenin yükseldiğini gör.',
      'Seri çizicide gercek, baro, ivme ve kestirim eğrilerini izle. Hangi eğri her 10 saniyede bir yeniden başlıyor?',
      'Üç “Hata” satırını bekle; her sütunun ortalamasını tabloya yaz.',
      'Drone asılıyken hiz değerlerinin ortalamasını al. Neden sıfır değil?',
      'Hedef irtifa potunu %10’a çek. Kırmızı LED’in yanıp söndüğünü ve hızın eksiye geçtiğini izle.',
      'L1’i 0,4 ve L2’yi 0,08 yap (aynı sönüm). Gürültünün azaldığını, kalıcı hatanın büyüdüğünü ölç.',
    ],
    expected: [
      EXP,
      ['Barometre hatası (RMS)', `${f(ALT.rmsBaro)} m`, '0,35 m'],
      ['Yalnız ivmeyle hesabın 10 s sonundaki hatası', `${f(ALT.kayma(ALT.T))} m`, '7,45 m'],
      ['Gözlemcinin hatası (RMS)', `${f(ALT.rms, 3)} m`, '0,190 m'],
      ['Asılı dururken kestirilen dikey hız', `${f(ALT.ev, 3)} m/s`, '0,206 m/s'],
      ['Gösterge servosu (hedef potu %50)', `${f(((ALT.hedef(ALT.pot) + ALT.eh) * 180) / ALT.hMax, 1)}°`, '91,5°'],
    ],
    errors: [
      'Yerçekimi çıkarılmamış → hız saniyede 9,81 m/s büyür, irtifa uçar → dikey ivmeden 1 g çıkar.',
      'p0 alınmadan deniz seviyesi basıncı kullanılmış → kalkışta yüzlerce metre görünür → açılışta basıncın ortalamasını al, orayı 0 m say.',
      'Barometre delikleri pervane rüzgârına açık → gaz verince irtifa sıçrar → sensörü açık gözenekli süngerle ört.',
      'Sensör eğikken Z ekseni düşey sanılmış → yatarken alçalma okunur → ivmeyi yatış ve yunuslama açısıyla düşeye çevir.',
    ],
    questions: [
      'İvme sapması 0,30 m/s² olsa gözlemcinin kalıcı irtifa hatası kaç metre olur?',
      'Aynı sapmayla yalnız ivme kullanılsa 20 saniyede kaç metre kayılır?',
      'Dikey hız doğrudan barometrenin türevinden alınsa ne olur?',
      'L2 = 4 için sönümü 0,7 tutmak istersen L1 kaç olmalı?',
    ],
    answers: [
      'a/L2 = 0,30 / 1,0 = 0,30 m. Hata zamanla büyümez.',
      '½ · 0,30 · 20² = 60 m.',
      `Türev gürültüyü büyütür: ±${f(ALT.gurultu, 1)} m’lik oynama ${ALT.ms} ms’ye bölününce onlarca m/s’lik sahte hız çıkar. Gözlemci hızı ivmeden aldığı için pürüzsüzdür.`,
      'L1 = 2 · 0,7 · √4 = 2,8.',
    ],
    extend: [
      'Üçüncü durum olarak ivme sapmasını ekle: sapma −= L3 · e · dt. Kalıcı irtifa hatasının sıfıra gittiğini göster.',
      'Kestirilen h ve v ile bir PD irtifa tutucu yaz; gaz çıkışını LED parlaklığıyla göster.',
      'Yere yakınken barometre yerine VL53L0X’e geç ve geçişte sıçrama olmamasını sağla.',
    ],
  },

  'nRF24 kumanda ve telemetri: arm, failsafe, pil gerilimi': {
    aim: 'İki Uno arasında çift yönlü telsiz kurmak: gidişte gaz, yön ve arm, dönüşte pil gerilimi; bağlantı kopunca motoru durdurmak.',
    safety: [
      'nRF24L01’in VCC ucu 3,3 V’tur; 5 V modülü bozar. Veri uçları 5 V’a dayanır.',
      'LiPo’nun uçlarını kısa devre etme. A0’a giden telde seri direnç bulunsun: kart kapalıyken pin üzerinden akan akımı sınırlar.',
      'Gerçek motorla denerken pervaneyi sök; arm ve failsafe’i önce böyle doğrula.',
    ],
    theory: [
      'nRF24 aynı anda hem yollayıp hem dinleyemez. Kod stopListening() ile yayına geçer, paketi yollar, startListening() ile hemen dinlemeye döner. İki yönün adresi ayrıdır.',
      'Dört bilgi tek bir 32 bitlik sayıya sığar: gaz 7 bit, arm 1 bit, yön 8 bit, sıra numarası 8 bit. Kaydırma (<<) ile yerleştirilir, maske (&) ile ayrılır.',
      `Kumanda ${RF.ms} ms’de bir yollar. Drone ${RF.kayip} ms paket almazsa motoru durdurur; bu yaklaşık ${Math.round(RF.kayip / RF.ms)} paketlik boşluktur. Aynı anda arm da düşer.`,
      'Arm kuralı: anahtar arm konumuna yeni alınmış olacak ve o anda gaz dipte olacak. Böylece kart yeniden başladığında ya da bağlantı geri geldiğinde motor kendiliğinden dönmez.',
      `Pil 1S LiPo’dur, en çok 4,2 V: A0’a doğrudan ölçülür. ${f(RF.pil, 1)} V için analogRead ${Math.round((RF.pil / 5) * 1023)}, telemetride ${f(RF.olculen(RF.pil))} V. Drone pakete sıra numarasındaki boşluklardan hesapladığı bağlantı yüzdesini de ekler.`,
    ],
    design: [
      HDR,
      ['Paket aralığı', `${RF.ms} ms`, 'Saniyede 25 paket: çubuk hareketi akıcı, hat boşta kalır'],
      ['Failsafe süresi', `${RF.kayip} ms`, 'Birkaç kayıp pakete dayanır'],
      ['Pil uyarısı', `${f(RF.dusuk, 1)} V`, '1S LiPo’yu yük altında bunun altına indirmek ömrünü kısaltır'],
      ['A0 seri direnci', '10 kΩ', 'ADC’yi bozmaz, hatalı durumda akımı sınırlar'],
      ['Servo ucu', 'D3', '9–13 telsizde; Servo kütüphanesi PWM’siz uçta da çalışır'],
    ],
    procedure: [
      'Simülasyonu başlat. Kumandadaki yeşil LED’in yanmasını bekle; kumandanın seri monitöründen pil gerilimini yaz, A0’daki gerilimle karşılaştır.',
      'Gaz %0 iken ARM anahtarını arm konumuna getir (devreyi kapatır). Gazı %60, yönü %80 yap; servo açısını ve motor LED’inin akımını yaz.',
      'ARM’dan çıkar, gazı %60’ta bırakıp yeniden arm konumuna getir. Motorun dönmediğini gör.',
      'Yeniden doğru sırayla arm et. Kumanda kartının beslemesini kapat; motorun kaç saniyede durduğunu ölç.',
      'Kumandayı aç. Bağlantı geldiği halde motorun durduğunu gör. Dönmesi için ARM’dan çıkıp gaz dipteyken yeniden arm etmen gerekir.',
      `Uçuş pilini 3,3 V yap. Bağlantı LED’inin yanıp sönmeye başladığını ve seri monitördeki değeri doğrula.`,
    ],
    expected: [
      EXP,
      ['Pil gerilimi A0’da (pil 3,7 V)', `${f(RF.pil)} V`, '3,70 V'],
      ['Kumandada okunan pil gerilimi', `${f(RF.olculen(RF.pil))} V`, '3,69 V'],
      ['Dümen servosu (yön potu %80)', `${f(RF.servo(80), 0)}°`, '143°'],
      ['Motor LED akımı (silahlı, gaz %60)', led('white', Math.trunc((RF.gaz(60) * 255) / 100) / 255), '4,77 mA'],
      ['Kumanda kapanınca motorun durma süresi', `${f(RF.kayip / 1000)} s`, '0,51 s'],
      ['Failsafe LED akımı', led('red'), '12,75 mA'],
    ],
    errors: [
      'Modülün VCC ucunda 10 µF kondansatör yok → gerçek devrede yayın anında gerilim düşer, paketler kaybolur → VCC ile GND arasına, modülün dibine tak.',
      'İki kartta adresler çapraz değil → komut gider ama telemetri dönmez → birinin yazma adresi, ötekinin okuma adresidir.',
      'Kaydırmadan önce (unsigned long) dönüşümü yok → Uno’da int 16 bittir, sıra numarası kaybolur → 16 bitlik kaydırmayı 32 bitlik türle yap.',
      'startListening() unutulmuş → ilk paketten sonra kart sağır kalır → her yayından sonra dinlemeye dön.',
    ],
    questions: [
      'Gaz 60, arm 1, yön 90, sıra 3. Paket sayısı onluk olarak kaçtır?',
      'Telemetride tel & 0x7FFF = 352 ise pil kaç volttur, bağlantı LED’i yanıp söner mi?',
      '2S pil (8,4 V) bağlanırsa A0’a ne eklenmeli?',
      'Failsafe’te neden yalnız gaz kesilmez, arm da düşürülür?',
    ],
    answers: [
      `3 · 65536 + 90 · 256 + 1 · 128 + 60 = ${3 * 65536 + 90 * 256 + 128 + 60}.`,
      '352 / 100 = 3,52 V. Sınır 3,5 V olduğundan LED sürekli yanar, uyarı henüz başlamaz.',
      'İki eşit dirençli bölücü (10 kΩ + 10 kΩ): 8,4 V yerine 4,2 V gelir. Kodda sonuç 2 ile çarpılır.',
      'Bağlantı geri geldiğinde gaz çubuğu yukarıda olabilir. Arm düşmüşse motor, pilot gazı dibe çekip yeniden arm etmeden dönmez.',
    ],
    extend: [
      'Telemetriye MPU6050’nin yatış açısını ekle; hangi bitlerin boş kaldığını hesapla.',
      'Kumandaya LCD tak: pil gerilimi, bağlantı yüzdesi ve arm durumunu göster.',
      'Bağlantı yüzdesi %70’in altına inince kumandada titreşimli uyarı ver; failsafe’ten önce geri dönmeye zaman kalsın.',
    ],
  },
};
