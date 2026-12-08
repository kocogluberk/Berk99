// Ders kataloğu: seviyeler ve tüm dersler.
import { L1 } from './l1.js';
import { L2 } from './l2.js';
import { L3 } from './l3.js';
import { L4 } from './l4.js';
import { L5 } from './l5.js';
import { L6 } from './l6.js';
import { L7 } from './l7.js';
import { L8 } from './l8.js';
import { L9 } from './l9.js';
import { L10 } from './l10.js';
import { L11 } from './l11.js';
import { L12 } from './l12.js';
import { L13 } from './l13.js';
import { L14 } from './l14.js';
import { L15 } from './l15.js';
import { L16 } from './l16.js';
import { L17 } from './l17.js';
import { L18 } from './l18.js';
import { L19 } from './l19.js';
import { L20 } from './l20.js';
import { L21 } from './l21.js';
import { L22 } from './l22.js';
import { L23 } from './l23.js';
import { L24 } from './l24.js';
import { L25 } from './l25.js';
import { L26 } from './l26.js';
import { L27 } from './l27.js';
import { L28 } from './l28.js';
import { L29 } from './l29.js';
import { L30 } from './l30.js';
import { L31 } from './l31.js';
import { L32 } from './l32.js';

export const LEVELS = [
  { n: 1, title: 'Elektriğin temelleri', desc: 'Akım, gerilim, direnç; açık/kapalı/kısa devre; multimetre ve piller. **Hiç bilgin yoksa buradan başla.**' },
  { n: 2, title: 'Devre yasaları', desc: 'Ohm ve Kirchhoff yasaları, seri/paralel/karma devreler, gerilim bölücü, güç ve enerji.' },
  { n: 3, title: 'Bileşenleri tanıyalım', desc: 'Breadboard, diyot, LED, kondansatör, bobin, sensörler ve anahtar çeşitleri.' },
  { n: 4, title: 'Yarı iletkenler ve analog devreler', desc: 'Transistör, MOSFET, Darlington, regülatörler, op-amp ve 555 zamanlayıcı.' },
  { n: 5, title: 'Alternatif akım ve ölçüm', desc: 'Sinüs, RMS, osiloskop, trafo, doğrultma, filtreler ve frekans cevabı.' },
  { n: 6, title: 'Dijital elektronik ve mikrodenetleyiciler', desc: 'Mantık kapıları, flip-flop ve sayıcılar; Arduino ile çıkış, giriş, ADC, PWM, seri port, kesmeler, sensörler, hata ayıklama ve Raspberry Pi.' },
  { n: 7, title: 'Arduino ile programlama', desc: 'Kodlama kursu: değişkenler, koşullar, döngüler, fonksiyonlar, diziler, metinler, millis ile çoklu görev, buton olayları, durum makinesi, sensör verisi ve mini proje. Görevler kodunun çıktısıyla **otomatik** kontrol edilir.' },
  { n: 8, title: 'Sensörler ve modüller', desc: 'Ultrasonik mesafe, sıcaklık/nem, hareket ve ışık sensörleri; LCD ekran, servo ve step motor, röle ile yük anahtarlama.' },
  { n: 9, title: 'Haberleşme ve IoT', desc: 'UART ve Bluetooth, I2C ve SPI veri yolları, RFID, SD kartla veri kaydı, gerçek zaman saati, nRF24 ile kablosuz haberleşme ve IoT katmanları.' },
  { n: 10, title: 'Güç elektroniği', desc: 'Pil kapasitesi ve Li-ion şarj, doğrusal regülatör ile anahtarlamalı düşürücü, MOSFET ile yük sürme, H-köprü motor sürücüleri ve koruma devreleri.' },
  { n: 11, title: 'Devre tasarımı', desc: 'Gereksinimden prototipe tasarım süreci, parça seçimi ve datasheet okuma, güç bütçesi, güvenilir tasarım (pull-up, dekuplaj, tolerans) ve üretime hazırlık (malzeme listesi, dışa aktarma, PCB).' },
  { n: 12, title: 'Mini projeler', desc: 'Öğrendiklerini birleştiren uzun projeler: üç bölgeli park sensörü, akıllı ev ışığı, OLED ekranlı hava istasyonu ve durum makineli hırsız alarmı.' },
  { n: 13, title: 'Lehim', desc: 'Havya ile gerçek lehim tekniği: güvenlik ve ekipman, iyi eklem, soğuk eklem ve köprü, PCB kiti, pompa ve fitille sökme, kalkmış pedi tamir.' },
  { n: 20, title: 'Robotik', desc: 'Motor ve tork, enkoderle ölçülü sürüş, PID çizgi takibi, robot kol kinematiği, denge robotu (ters sarkaç) ve sumo stratejisi. Uygulamalar **🤖 Robot dünyası**nda.' },
  { n: 21, title: 'Drone', desc: 'İtki ve pervane, motor KV / ESC / LiPo, tasarım hesabı (itki/ağırlık, uçuş süresi), uçuş kartı ve PID ayarı, uçuş modları ve kodla otonom görev. İtki standı devresi + **🛩 Drone atölyesi**.' },
  // ---- Üniversite bölümü (track: 'uni')
  { n: 14, track: 'uni', title: 'Devre analizi', desc: 'Elektrik devreleri I: düğüm gerilimleri ve çevre akımları yöntemleri, süperpozisyon, Thevenin–Norton eşdeğerleri ve maksimum güç aktarımı. Her ders el hesabını simülasyon ölçümüyle doğrular.' },
  { n: 15, track: 'uni', title: 'Geçici hal: birinci ve ikinci derece devreler', desc: 'RC ve RL adım cevabı ve zaman sabiti, seri RLC’nin diferansiyel denklemi (ω₀, α, ζ), az/kritik/aşırı sönüm ve Laplace dönüşümüyle çözüm. Osiloskopla ölçerek.' },
  { n: 16, track: 'uni', title: 'AC devre analizi ve güç', desc: 'Fazör ve karmaşık empedans, seri/paralel rezonans ve Q faktörü, aktif–reaktif–görünür güç, güç faktörü düzeltme, trafo ile empedans yansıtma ve üç fazlı sistemler.' },
  { n: 17, track: 'uni', title: 'Elektronik I: diyot ve transistör devreleri', desc: 'Shockley diyot denklemi ve yük doğrusu, kırpıcı/kenetleyici/katlayıcı, BJT gerilim bölücü kutuplama ve kararlılık, ortak emetör yükselteç ve küçük sinyal modeli, MOSFET kare yasası ve ortak kaynak yükselteç.' },
  { n: 18, track: 'uni', title: 'Elektronik II: op-amp devreleri ve osilatörler', desc: 'İdeal op-amp kuralları, evirici/evirmeyen yükselteç, toplayıcı ve fark yükselteci, integratör ve türev alıcı, Sallen–Key aktif filtre, Schmitt tetikleyici ve relaksasyon osilatörü.' },
  { n: 19, track: 'uni', title: 'Sayısal sistemler, güç elektroniği ve kontrol', desc: 'Boole cebri ve Karnaugh haritası, D flip-flop ile sayıcı (sonlu durum makinesi), buck ve boost dönüştürücü, Arduino ile PI geri besleme kontrolü.' },
  { n: 22, track: 'uni', title: 'Devre Teorisi ve Ölçme Laboratuvarı', desc: 'Ölçme tekniği: ölçü aletinin yükleme etkisi, Wheatstone köprüsü, tolerans ve belirsizlik yayılımı, osiloskopla tepe/RMS/faz ölçümü, iki kapılı devrede kazanç (dB) ve kesim frekansı.' },
  { n: 23, track: 'uni', title: 'Lineer Sistem Teorisi: sinyaller ve sistemler', desc: 'Doğrusal zamanla değişmez sistemler, dürtü ve adım cevabı, Fourier serisi ve harmonikler, transfer fonksiyonu ve Bode çizimi, ikinci derece sistemler, örnekleme.' },
  { n: 24, track: 'uni', title: 'Elektromanyetik Alan ve Dalga Teorisi', desc: 'Gauss yasası ve kapasitans, Ampère yasası ve endüktans, Faraday yasası ve karşılıklı endüksiyon, manyetik kuvvet, Maxwell denklemleri ve elektromanyetik dalga. Alan büyüklükleri devrede ölçülen değerlere bağlanır.' },
  { n: 25, track: 'uni', title: 'Elektrik Makineleri', desc: 'Transformatör, DC makinenin eşdeğer devresi ve zıt EMK, hız–moment karakteristiği, PWM ve H-köprü ile sürme, fırçasız ve adım motorları.' },
  { n: 26, track: 'uni', title: 'Güç Elektroniği', desc: 'Kontrolsüz ve kondansatör filtreli doğrultucular, tristörle faz kontrolü, regülatör verimi ve ısıl tasarım, evirici temeli. Dalga biçimleri osiloskopla ölçülür.' },
  { n: 27, track: 'uni', title: 'Kontrol Sistemleri', desc: 'Blok diyagram ve geri besleme, birinci derece sistem tanılama, kalıcı durum hatası ve sistem tipi, ikinci derece kapalı çevrim ve aşım, Routh–Hurwitz kararlılığı ve kazanç payı.' },
  { n: 28, track: 'uni', title: 'Sayısal Elektronik', desc: 'Sayı sistemleri ve toplayıcı devreler, çoklayıcı ve kod çözücü, NAND’in evrenselliği, mandallar ve flip-flop’lar, kaydırmalı yazmaç ve Johnson sayıcı, senkron ardışıl devre tasarımı.' },
  { n: 29, track: 'uni', title: 'Devre Teorisi 2: ileri konular', desc: 'Bağımlı kaynaklı devreler ve test kaynağıyla Thevenin, iki kapılı parametreler (z, h, ABCD) ve kaskad, üç fazlı sistemler ve nötr akımı, bağlaşımlı bobinler ve nokta kuralı, pasif süzgeç tasarımı ve ölçekleme.' },
  { n: 30, track: 'uni', title: 'Nümerik Analiz ve Bilgisayar Programlama', desc: 'Kodla sayısal yöntemler: ikiye bölme ve Newton–Raphson ile kök bulma, Gauss eleme ile düğüm gerilimleri, yamuk ve Simpson kuralı, Euler ve Runge–Kutta ile diferansiyel denklem, en küçük kareler ile eğri uydurma. Her sonuç devredeki ölçümle karşılaştırılır.' },
  { n: 31, track: 'uni', title: 'Mikroişlemciler ve Gömülü Sistemler', desc: 'Mikrodenetleyici mimarisi ve G/Ç portları, bit maskeleme, zamanlayıcı ve ön bölücü hesabı, kesmeler ve ISR kuralları, ardışıl yaklaşımlı ADC ve niceleme, UART çerçevesi ve baud zamanlaması. Mantık analizörüyle ölçerek.' },
  { n: 32, track: 'uni', title: 'Haberleşme Teorisi', desc: 'Genlik modülasyonu ve zarf dedektörü, bant genişliği ve kanal seçimi, darbe genişlik modülasyonu ve demodülasyonu, FSK ile sayısal modülasyon, gürültü, SNR, Shannon kapasitesi ve hata sezme.' },
];

/** Seviye listesinin bölümleri: temel kurs ve üniversite dersleri */
export const TRACKS = [
  { id: 'basic', title: 'Temel kurs', desc: 'Sıfırdan başlayıp Arduino, sensörler, güç ve lehime kadar.' },
  { id: 'uni', title: 'Üniversite', desc: 'Kırıkkale Üniversitesi Elektrik-Elektronik Mühendisliği lisans öğretim planındaki derslere göre: Devre Teorisi 1–2 ve ölçme laboratuvarı, Elektronik 1–2, Sayısal Elektronik, Nümerik Analiz, Lineer Sistem Teorisi, Elektromanyetik Alan ve Dalga Teorisi, Elektrik Makineleri, Güç Elektroniği, Kontrol Sistemleri, Mikroişlemciler, Haberleşme.' },
];
export const trackOf = (lv) => lv.track || 'basic';

export const LESSONS = [...L1, ...L2, ...L3, ...L4, ...L5, ...L6, ...L7, ...L8, ...L9, ...L10, ...L11, ...L12, ...L13, ...L14, ...L15, ...L16, ...L17, ...L18, ...L19, ...L20, ...L21, ...L22, ...L23, ...L24, ...L25, ...L26, ...L27, ...L28, ...L29, ...L30, ...L31, ...L32];

// ---- Konu anlatımı tembel yüklenir: her seviyenin anlatımı ayrı bir parçadadır (lN.theory.js) ve
// ders ilk açıldığında alınır. Böylece uygulamanın açılışı 199 dersin anlatımını beklemez.
const THEORY_LOADERS = {
  1: () => import('./l1.theory.js'),
  2: () => import('./l2.theory.js'),
  3: () => import('./l3.theory.js'),
  4: () => import('./l4.theory.js'),
  5: () => import('./l5.theory.js'),
  6: () => import('./l6.theory.js'),
  7: () => import('./l7.theory.js'),
  8: () => import('./l8.theory.js'),
  9: () => import('./l9.theory.js'),
  10: () => import('./l10.theory.js'),
  11: () => import('./l11.theory.js'),
  12: () => import('./l12.theory.js'),
  13: () => import('./l13.theory.js'),
  14: () => import('./l14.theory.js'),
  15: () => import('./l15.theory.js'),
  16: () => import('./l16.theory.js'),
  17: () => import('./l17.theory.js'),
  18: () => import('./l18.theory.js'),
  19: () => import('./l19.theory.js'),
  20: () => import('./l20.theory.js'),
  21: () => import('./l21.theory.js'),
  22: () => import('./l22.theory.js'),
  23: () => import('./l23.theory.js'),
  24: () => import('./l24.theory.js'),
  25: () => import('./l25.theory.js'),
  26: () => import('./l26.theory.js'),
  27: () => import('./l27.theory.js'),
  28: () => import('./l28.theory.js'),
  29: () => import('./l29.theory.js'),
  30: () => import('./l30.theory.js'),
  31: () => import('./l31.theory.js'),
  32: () => import('./l32.theory.js'),
};
const theoryJobs = new Map();

/** Bir seviyenin konu anlatımını yükler ve o seviyedeki derslerin `theory` alanını doldurur. */
export function loadTheory(level) {
  if (!theoryJobs.has(level)) {
    const job = (THEORY_LOADERS[level]?.() ?? Promise.resolve({ THEORY: {} })).then(({ THEORY }) => {
      for (const l of LESSONS) if (l.level === level && THEORY[l.id]) l.theory = THEORY[l.id];
    });
    job.catch(() => theoryJobs.delete(level)); // başarısızsa sonra yeniden denenebilsin
    theoryJobs.set(level, job);
  }
  return theoryJobs.get(level);
}

/** Dersin anlatımı yüklendi mi? */
export const theoryReady = (lesson) => Array.isArray(lesson?.theory);

/** Tüm anlatımları yükler (testler ve arama için). */
export const loadAllTheory = () => Promise.all(LEVELS.map((lv) => loadTheory(lv.n)));
