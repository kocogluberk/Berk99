// Föy partisi prj-a (biçim: index.js). Kuram sütunu formülden hesaplanır; Simülasyon sütunu ölçülmüştür
// ve tests/labs-prj-a.test.js her hücreyi devreyi yeniden kurup ölçerek denetler.
import { LED_COLORS } from '../parts/semi.js';

/** Ondalık virgüllü sayı */
const n = (v, d = 1) => v.toFixed(d).replace('-', '−').replace('.', ',');
const mA = (v, d = 1) => `${n(v * 1000, d)} mA`;
const volt = (v, d = 2) => `${n(v, d)} V`;
const watt = (v, d = 2) => `${n(v, d)} W`;
const sec = (v, d = 2) => `${n(v, d)} s`;
const pct = (v, d = 0) => `%${n(v * 100, d)}`;
/** LED ileri gerilimi (20 mA’de) */
const VF = Object.fromEntries(Object.entries(LED_COLORS).map(([k, v]) => [k, v.vf]));
/** Kaynak → toplam seri direnç → LED: I = (V − V_LED) / R */
const ledI = (V, color, R) => (V - VF[color]) / R;
/** Kart pininin iç direnci (Ω): Uno ~25, Raspberry Pi ve Pico ~50 */
const UNO = 220 + 25;
const PI = 220 + 50;
const par = (...r) => 1 / r.reduce((s, x) => s + 1 / x, 0);
/** 10 bitlik ADC’nin okuyacağı sayı (oran = V / 5 V); en yakın tam sayı, tam yarımda aşağı */
const adc = (ratio) => n(Math.round(1023 * ratio - 0.01), 0);
const HEAD = ['Ölçüm', 'Kuram', 'Simülasyon'];

// ================================================================ Temel

const LABS = {};

LABS['Basit ampul'] = {
  aim: 'Pil, anahtar ve ampulden oluşan en küçük devrede akımın yalnız kapalı yolda aktığını görmek; ampulün akımını ve gücünü ölçüp 9 V / 30 Ω hesabıyla karşılaştırmak.',
  theory: [
    'Akım pilin + ucundan çıkar, S1 anahtarından ve L1 ampulünden geçip − uca döner. Yol tek bir yerde bile koparsa akım hiçbir yerde akmaz.',
    'Ohm yasası: akım = gerilim / direnç. 9 V / 30 Ω = 0,3 A, yani 300 mA.',
    'Güç (P) saniyede harcanan enerjidir: P = V · I = V²/R. Ampul bu gücü ısı ve ışık olarak verir; parlaklığı güç belirler.',
    'Güç gerilimin karesiyle değişir: gerilim yarıya inince güç dörtte birine iner.',
    'L1’in anma gücü (güvenle dayandığı güç) 3 W’tır. Gerçek bir akkor ampulün soğukken direnci çok daha küçüktür; simülatör direnci 30 Ω’da sabit tutar.',
  ],
  procedure: [
    'Projeyi aç ve ampulün yandığını gör. Akan parçacıkların pilin hangi ucundan çıkıp hangisine döndüğünü not et.',
    'L1’e tıkla; Özellikler’deki gerilim, akım ve güç değerlerini tabloya yaz.',
    'S1’e iki kez tıklayarak aç: ampul söner, akım 0 olur. Bu durumda bir voltmetreyi S1’in iki ucuna bağla; açık anahtarın üzerinde pilin bütün gerilimini okursun.',
    'S1’i kapat, pilin gerilimini 4,5 V yap. Akımı ve gücü yeniden kaydet, parlaklığı ilk durumla karşılaştır.',
    'Pili 9 V’a geri al, L1’in direncini 60 Ω yap ve akımın yarıya indiğini doğrula.',
    'Her satırda ölçülen ile hesaplanan arasındaki farkı yüzde olarak bul.',
  ],
  expected: [
    HEAD,
    ['Akım (9 V)', mA(9 / 30, 0), '300 mA'],
    ['Ampulün gücü (9 V)', watt(81 / 30), '2,70 W'],
    ['Akım (4,5 V)', mA(4.5 / 30, 0), '150 mA'],
    ['Ampulün gücü (4,5 V)', watt(4.5 ** 2 / 30, 3), '0,675 W'],
    ['Anahtar açıkken ampul', 'söner, akım 0', 'söner, akım 0'],
  ],
  errors: [
    'Ampulün iki ucunu da pilin + ucuna bağlamak → ampul yanmaz, akım 0 → bir ucu + uca, öbürünü − uca götürüp yolu kapat.',
    'Ampermetreyi ampule paralel bağlamak → ampermetre kısa devre gibi davranır, akım yüzlerce ampere çıkar ve uyarı gelir → ampermetreyi ampulle aynı yola, seri koy.',
    'Pili 15 V yapmak → ampulün gücü 7,5 W olur, anma gücünün iki katını (6 W) aşar ve ampul yanar → gerilimi düşür, “Ampulü değiştir” ile yenile.',
    'Anahtarın “açık” olmasını “yanıyor” sanmak → S1 açıkken ampul söner → elektrikte açık anahtar yolu keser, kapalı anahtar yolu tamamlar.',
  ],
  questions: [
    'Anahtarı pilin + tarafı yerine − tarafına koysaydık ampul yine söner miydi?',
    'Gerilim yarıya inince akım yarıya inerken güç neden dörtte birine iniyor?',
    'Simülatör, gücü anma değerinin 2 katını geçen ampulü yakar. L1 kaç voltta yanar?',
    'Bu ampul 500 mAh’lik bir 9 V pille yaklaşık kaç saat yanar?',
  ],
  answers: [
    'Evet. Devre tek yoldur; yol nerede kesilirse kesilsin akım her noktada durur.',
    'P = V · I’de çarpanların ikisi de yarıya iner: ½ · ½ = ¼. Bu yüzden 2,70 W, 0,675 W olur.',
    'Sınır 2 · 3 = 6 W’tır: V = √(P · R) = √(6 · 30) ≈ 13,4 V. 3 W’ı hiç aşmamak için ise gerilim en çok √(3 · 30) ≈ 9,5 V olmalıdır.',
    '500 mAh / 300 mA ≈ 1,7 saat. Gerçek pilin gerilimi boşaldıkça düştüğü için ampul sönükleşerek biraz daha uzun yanar, ama tam parlaklık süresi daha kısadır.',
  ],
  extend: [
    'İkinci bir 30 Ω ampulü önce seri, sonra paralel ekle; iki durumda toplam akımı ve parlaklığı karşılaştır.',
    'Pil modelini “9 V pil” yap (iç direnç 1,5 Ω) ve ampul yanarken pilin uç geriliminin kaç volt düştüğünü ölç.',
    'Anahtar yerine buton koy: yalnız basılı tutarken yanan bir işaret lambası olur.',
  ],
};

LABS['Seri dirençler'] = {
  aim: 'Aynı yol üzerindeki 100 Ω, 220 Ω ve 330 Ω dirençlerde akımın her yerde aynı kaldığını, 12 V’un ise dirençlerle orantılı paylaşıldığını ölçerek Kirchhoff’un gerilim yasasını doğrulamak.',
  theory: [
    'Seri bağlı dirençler toplanır: R = R1 + R2 + R3 = 100 + 220 + 330 = 650 Ω.',
    'Tek yol olduğu için akım her noktada aynıdır: I = 12 V / 650 Ω ≈ 18,5 mA.',
    'Her direncin üzerinde V = I · R kadar gerilim düşer; büyük direnç büyük payı alır.',
    'Kirchhoff’un gerilim yasası: düşümlerin toplamı kaynağa eşittir, V1 + V2 + V3 = 12 V.',
    'Bir direncin ısıya çevirdiği güç P = I² · R’dir; akım ortak olduğundan en çok R3 ısınır (≈ 112 mW, anma gücü 500 mW).',
  ],
  procedure: [
    'Projeyi aç, R1, R2 ve R3’e sırayla tıkla; üçünde de aynı akımı okuduğunu kontrol et ve kaydet.',
    'Voltmetre ekle, uçlarını önce R1’in, sonra R2’nin, sonra R3’ün iki ucuna bağla; üç gerilimi yaz.',
    'Üç gerilimi topla ve pilin 12 V’uyla karşılaştır.',
    'Analiz bölümündeki “Eşdeğer direnç” değerini kendi topladığın 650 Ω ile karşılaştır.',
    'R1’i 1 kΩ yap. Akımı ve üç gerilimi yeniden ölç: hangi direncin payı büyüdü, hangilerininki küçüldü?',
    'R2’yi silip yerini boş bırak. Voltmetreyi boşluğun iki yanına bağla ve okuduğun değeri açıkla.',
  ],
  expected: [
    HEAD,
    ['Akım I', mA(12 / 650), '18,5 mA'],
    ['R1 gerilimi', volt((12 * 100) / 650), '1,85 V'],
    ['R2 gerilimi', volt((12 * 220) / 650), '4,06 V'],
    ['R3 gerilimi', volt((12 * 330) / 650), '6,09 V'],
    ['Akım (R1 = 1 kΩ)', mA(12 / 1550, 2), '7,74 mA'],
  ],
  errors: [
    'Voltmetreyi yolun içine, seri koymak → akım neredeyse 0 olur ve voltmetre 12 V gösterir (iç direnci 10 MΩ) → voltmetreyi ölçülecek direncin iki ucuna paralel bağla.',
    'Ampermetreyi bir direncin iki ucuna paralel bağlamak → o direnç kısa devre olur, akım büyür → ampermetre için bir kabloyu söküp araya gir.',
    'Dirençleri toplarken paralel formülünü kullanmak → R ≈ 57 Ω, I ≈ 210 mA çıkar; ölçüm 18,5 mA’dir → tek yol varsa dirençleri doğrudan topla.',
  ],
  questions: [
    'Dirençlerin sırasını değiştirirsen akım ve gerilimler değişir mi?',
    'R2 koparsa (açık devre) üzerinde kaç volt ölçersin? R1 ve R3’te kaç volt kalır?',
    'R1 ve R2 aynı kalırken akımın 10 mA olması için R3 kaç Ω olmalı?',
    'Üç direnç yerine ¼ W’lık dirençler kullansaydın yine güvenli olur muydu?',
    'Gerilimlerin toplamını ölçerek 11,99 V bulursan bu yasanın yanlış olduğunu mu gösterir?',
  ],
  answers: [
    'Hayır. Toplam direnç ve ortak akım aynı kalır; her direnç kendi I · R düşümünü sırasından bağımsız alır.',
    'Akım 0 olduğundan R1 ve R3’te düşüm olmaz; pilin 12 V’unun tamamı kopuk R2’nin uçlarında görünür. Arıza ararken kopuk parça böyle bulunur.',
    'Toplam 12 V / 10 mA = 1200 Ω gerekir: R3 = 1200 − 320 = 880 Ω. En yakın standart değer 820 Ω ile akım 10,5 mA olur.',
    'Evet. En çok ısınan R3 bile (18,5 mA)² · 330 Ω ≈ 0,11 W harcar; ¼ W’ın yarısından azdır.',
    'Hayır. Fark, okumaların yuvarlanmasından ve kabloların çok küçük direncinden gelir; binde birlik sapma ölçüm hatasıdır.',
  ],
  extend: [
    'Bir direnci LED ile değiştir ve gerilimlerin artık dirençle orantılı paylaşılmadığını göster.',
    'R3’ü 10 kΩ’luk potansiyometreyle değiştirip akımın hangi aralıkta ayarlanabildiğini ölç.',
    'Ayarlardaki “Parça toleransları” seçeneğini aç: ±%5’lik dirençlerle gerilimlerin hesaptan ne kadar saptığını kaydet.',
  ],
};

LABS['Paralel ampuller'] = {
  aim: 'Aynı 6 V’a paralel bağlı 12 Ω, 24 Ω ve 36 Ω ampullerde gerilimin ortak, akımın ise paylaşılmış olduğunu ölçmek; toplam akımın kol akımlarının toplamına eşit olduğunu göstermek.',
  theory: [
    'Paralel kolların iki ucu da aynı noktalara bağlıdır: her ampulün üzerinde pilin 6 V’u vardır.',
    'Her kol kendi akımını çeker: I = 6 V / R. Direnci küçük olan kol daha çok akım alır.',
    'Kirchhoff’un akım yasası: kaynaktan çıkan akım kolların toplamıdır, I = I1 + I2 + I3.',
    'Eşdeğer direnç: 1/R = 1/12 + 1/24 + 1/36 → R ≈ 6,55 Ω. Kol eklendikçe eşdeğer direnç küçülür, en küçük kolun da altına iner.',
    'Gerilim aynıyken P = V²/R: en parlak ampul direnci en küçük olandır (12 Ω → 3 W).',
  ],
  procedure: [
    'Projeyi aç, üç ampulün parlaklığını gözle sırala; sonra her birine tıklayıp gerilim, akım ve gücünü yaz.',
    'Üç akımı topla ve pile tıklayınca okunan akımla karşılaştır.',
    'Analiz bölümündeki “Eşdeğer direnç” değerini 6,55 Ω hesabıyla karşılaştır.',
    'L2’yi sil. L1 ve L3’ün parlaklığının değişmediğini, toplam akımın L2’nin payı kadar azaldığını kaydet; sonra geri al (Ctrl+Z).',
    'Pilin çıkışındaki bir kabloyu silip araya ampermetre koy; toplam akımı ampermetreden de oku.',
    'S1’i aç: tek anahtar neden üç ampulü birden söndürüyor? Yalnız L3’ü kapatmak için anahtarı nereye koyman gerektiğini dene.',
  ],
  expected: [
    HEAD,
    ['L1 akımı (12 Ω)', mA(6 / 12, 0), '499 mA'],
    ['L2 akımı (24 Ω)', mA(6 / 24, 0), '250 mA'],
    ['L3 akımı (36 Ω)', mA(6 / 36, 0), '166 mA'],
    ['Toplam akım', mA(6 / par(12, 24, 36), 0), '915 mA'],
    ['L1 gücü', watt(36 / 12), '2,99 W'],
  ],
  errors: [
    'Ampulleri uç uca bağlayıp paralel sanmak → hepsi sönük yanar, akım yalnız 6 / 72 ≈ 83 mA olur → her ampulün bir ucunu ortak + noktasına, öbürünü ortak − noktasına götür.',
    'Hatta 0,5 A’lik sigorta koymak → toplam akım 0,92 A olduğundan sigorta hemen atar → sigortayı toplam akıma göre seç (ör. 1,5 A).',
    'Pili 9 V yapmak → L1’in gücü 6,75 W’a çıkar ve ampul yanar; öbür ikisi yanmaya devam eder → paralelde gerilim herkese aynen gider, en küçük dirençliyi kontrol et.',
  ],
  questions: [
    'L1 yanıp koparsa L2 ve L3’ün parlaklığı değişir mi? Seri olsaydı ne olurdu?',
    'Direnci en küçük ampul neden en parlak yanıyor? Seri bağlasaydık hangisi en parlak olurdu?',
    'Üç kola paralel bir 12 Ω ampul daha eklenirse toplam akım kaç mA olur?',
    'Evdeki prizler ve lambalar neden paralel bağlanır?',
    'Ölçülen toplam akım (915 mA) neden hesaptakinden (917 mA) biraz küçük?',
  ],
  answers: [
    'Değişmez; pil idealse öbür kolların gerilimi yine 6 V’tur. Seri olsaydı tek yol koparacağından hepsi sönerdi.',
    'Gerilim ortakken P = V²/R olduğundan küçük direnç daha çok güç çeker. Seride akım ortaktır ve P = I² · R olduğundan en parlak 36 Ω’luk olurdu.',
    'Yeni kol 6 / 12 = 500 mA çeker: 917 + 500 = 1417 mA.',
    'Böylece her alıcı tam şebeke gerilimini alır ve biri kapanınca ya da bozulunca öbürleri çalışmaya devam eder.',
    'Yaklaşık 1 A akım kabloların ve anahtarın küçük direncinde birkaç mV düşürür; ampullere 6 V yerine 5,99 V ulaşır.',
  ],
  extend: [
    'Her kola kendi anahtarını koyarak üç odalı bir ev aydınlatması kur.',
    'Pil modelini 4×AA yuvası yap (iç direnç 0,6 Ω): ampuller tek tek açıldıkça ilk ampulün nasıl sönükleştiğini ölç.',
    'Ortak hatta sigorta ekleyip en küçük güvenli değerini deneyerek bul.',
  ],
};

LABS['Karma devre'] = {
  aim: 'Seri R1 direncinin arkasında paralel iki kol (L1 ampulü; M1 motoru + R2) bulunan devreyi adım adım sadeleştirip kol akımlarını hesaplamak ve ölçümle karşılaştırmak.',
  theory: [
    'Önce seri olanlar toplanır: ikinci kol 15 Ω + 10 Ω = 25 Ω.',
    'Sonra paralel kollar birleştirilir: 20 Ω ∥ 25 Ω = 20 · 25 / 45 ≈ 11,1 Ω.',
    'En son hepsi seridir: pilin iç direnci 0,5 Ω + R1 10 Ω + 11,1 Ω ≈ 21,6 Ω; toplam akım 12 / 21,6 ≈ 555 mA.',
    'Paralel bölümün gerilimi V = I · 11,1 Ω ≈ 6,17 V’tur; kol akımları bu gerilimden bulunur.',
    'Pilin iç direncinde 0,5 Ω · 0,555 A ≈ 0,28 V kaybolur: uçlarda 12 V değil ≈ 11,7 V ölçülür.',
  ],
  design: [
    ['Büyüklük', 'Değer', 'Nasıl bulundu'],
    ['Kol 2 (M1 + R2)', '25 Ω', '15 + 10'],
    ['Paralel bölüm', `${n(par(20, 25), 2)} Ω`, '20 ∥ 25'],
    ['Toplam (iç direnç dahil)', `${n(10.5 + par(20, 25), 2)} Ω`, '0,5 + 10 + 11,11'],
    ['R1’in gücü', watt((12 / (10.5 + par(20, 25))) ** 2 * 10), 'I² · R1; bu yüzden 5 W’lık direnç seçildi'],
  ],
  procedure: [
    'Devreyi kâğıda çiz, üç sadeleştirme adımını kendin yap ve toplam akımı ölçmeden önce hesapla.',
    'Pile tıkla; akımını ve uç gerilimini kaydet. 12 V’tan ne kadar düşük?',
    'L1’e, M1’e ve R2’ye tıkla; akımlarını yaz. M1 ile R2’nin akımının neden aynı olduğunu açıkla.',
    'L1 ve M1 akımlarını topla, R1’in akımıyla karşılaştır (Kirchhoff’un akım yasası).',
    'R1’in, paralel bölümün ve pilin iç direncinin gerilimlerini toplayıp 12 V’u bul (gerilim yasası).',
    'L1’i sil: motorun akımının arttığını ölç, sonra geri al. Bir koldaki değişiklik öbür kolu neden etkiledi?',
  ],
  expected: [
    HEAD,
    ['Toplam akım', mA(12 / (10.5 + par(20, 25)), 0), '555 mA'],
    ['Paralel kolların gerilimi', volt((12 * par(20, 25)) / (10.5 + par(20, 25))), '6,17 V'],
    ['L1 akımı', mA((12 * par(20, 25)) / (10.5 + par(20, 25)) / 20, 0), '308 mA'],
    ['M1 akımı', mA((12 * par(20, 25)) / (10.5 + par(20, 25)) / 25, 0), '247 mA'],
    ['Pilin uç gerilimi', volt(12 - (0.5 * 12) / (10.5 + par(20, 25))), '11,72 V'],
  ],
  errors: [
    'R1’i paralel kollardan biri sanıp en başta paralele katmak → akım çok büyük çıkar → R1’den toplam akım geçtiğini gör; önce kolları birleştir, sonra R1’i topla.',
    'M1 ile R2’yi ayrı iki kol gibi hesaplamak → ölçülen akımlar tutmaz → aralarında başka yol olmayan parçalar seridir, akımları aynıdır.',
    'R1’i ¼ W’lık dirençle değiştirmek → harcadığı 3,1 W bu direnci bir saniyeden kısa sürede yakar, bütün devre durur → gücü önceden hesapla, 5 W’lık direnç kullan.',
    'Pilin iç direncini unutmak → toplam akım 568 mA beklenir, 555 mA ölçülür → 0,5 Ω’u seri olarak ekle.',
  ],
  questions: [
    'R2 kısa devre olursa L1 daha parlak mı, daha sönük mü yanar?',
    'L1 sökülürse motorun akımı kaç mA olur?',
    'Pilin verdiği gücün yüzde kaçı R1’de ısıya dönüşüyor?',
    'Paralel bölümün gerilimi neden 12 V’un yarısından biraz fazla?',
  ],
  answers: [
    'Daha sönük. Kol 2 yalnız 15 Ω kalır, paralel bölüm 8,57 Ω’a iner; toplam akım 629 mA’e çıkar ama paralel bölümün gerilimi 5,39 V’a düşer.',
    'Devre 0,5 + 10 + 15 + 10 = 35,5 Ω’luk tek yola iner: 12 / 35,5 ≈ 338 mA. R1’deki düşüm azaldığı için motor hızlanır.',
    'Toplam 12 V · 0,555 A ≈ 6,66 W; R1’de 0,555² · 10 ≈ 3,08 W harcanır. Bu ≈ %46’dır: seri direnç basittir ama verimsizdir.',
    'Gerilim dirençle orantılı paylaşılır: 11,1 Ω, toplam 21,6 Ω’un %51’idir; 12 V · 0,51 ≈ 6,17 V.',
  ],
  extend: [
    'R1’i 5 Ω’a düşürüp kol akımlarını önce hesapla, sonra ölç.',
    'Motorun koluna anahtar ekle; motor açılıp kapanırken ampulün titremesini gözle ve nedenini yaz.',
    'Thevenin yöntemini dene: L1’i çıkar, uçlarındaki boşta gerilimi ve eşdeğer direnci bulup L1 akımını yeniden hesapla.',
  ],
};

// ================================================================ Breadboard

LABS['LED + direnç'] = {
  aim: 'Breadboard üzerinde kurulan ilk LED devresinde seri direncin akımı nasıl sınırladığını hesaplamak, 470 Ω ve 1 kΩ ile LED akımını ölçmek ve LED’in geriliminin neredeyse sabit kaldığını görmek.',
  theory: [
    'LED tek yönlü bir ışık kaynağıdır: akım uzun bacaktan (anot, +) girip kısa bacaktan (katot, −) çıkarsa yanar.',
    'İletimdeki LED’in üzerinde neredeyse sabit bir gerilim kalır (ileri gerilim): kırmızıda ≈ 1,9 V, mavide ≈ 3 V.',
    'Kalan gerilim direnç üzerinde düşer; akım I = (9 V − 1,9 V) / (470 Ω + 1,5 Ω) ≈ 15 mA. 1,5 Ω pilin iç direncidir.',
    'Breadboard’da bir sütunun aynı yarıdaki beş deliği (a–e) içten bağlıdır; üst raylar boydan boya + ve − taşır.',
    'Simülatörde LED ~40 mA’in üstünde yanar; 20 mA civarı normal parlaklıktır.',
  ],
  design: [
    ['Büyüklük', 'Değer', 'Nasıl seçildi'],
    ['İstenen akım', '15 mA', '20 mA sınırının altında, parlaklığı yeterli'],
    ['Hesaplanan direnç', `${n((9 - VF.red) / 0.015, 0)} Ω`, '(9 − 1,9) / 0,015'],
    ['Seçilen direnç', '470 Ω', 'E12 dizisindeki en yakın değer'],
    ['Direncin gücü', `${n(ledI(9, 'red', 471.5) ** 2 * 470 * 1000, 0)} mW`, '¼ W’lık direnç yeterli'],
  ],
  procedure: [
    'Projeyi aç; akımın üst + raydan 6. sütuna, R1’den LED1’e ve − raya giden yolunu parmağınla izle.',
    'LED1’e tıkla, akımını ve gerilimini yaz. R1’e tıkla, gerilimini yaz; iki gerilimi toplayıp pilin gerilimiyle karşılaştır.',
    'R1’i 1 kΩ yap: akım yarıya yaklaşırken LED’in gerilimi ne kadar değişti?',
    'R1’i 220 Ω yap. Uyarıyı oku ve LED akımını kaydet (≈ 32 mA); sonra 470 Ω’a dön.',
    'LED1’in rengini mavi yap ve aynı 470 Ω ile akımın neden azaldığını açıkla.',
    'LED1’i seçip R ile iki kez döndür (180°): ters takılı LED’in yanmadığını gör.',
  ],
  expected: [
    HEAD,
    ['LED akımı (470 Ω)', mA(ledI(9, 'red', 471.5)), '15,1 mA'],
    ['R1 gerilimi (470 Ω)', volt(ledI(9, 'red', 471.5) * 470), '7,09 V'],
    ['LED akımı (1 kΩ)', mA(ledI(9, 'red', 1001.5), 2), '7,14 mA'],
    ['LED akımı (470 Ω, mavi LED)', mA(ledI(9, 'blue', 471.5)), '12,8 mA'],
  ],
  errors: [
    'LED’i ters takmak → yanmaz, akım 0 → uzun bacağı (anot) direnç tarafına çevir.',
    'Direnci unutup LED’i doğrudan 9 V’a bağlamak → akım 40 mA’i kat kat aşar, LED anında yanar → her LED’e kendi seri direncini koy.',
    'Direncin iki bacağını aynı sütunun aynı yarısına takmak → bacaklar içten birleşir, direnç devre dışı kalır ve LED yanar → bacakları farklı sütunlara tak.',
    'LED’i − raya bağlayan kabloyu bir sütun yana takmak → LED yanmaz → LED’in katodu ile kablonun aynı sütunda olduğunu kontrol et.',
  ],
  questions: [
    'Direnç LED’in önünde mi, arkasında mı olmalı?',
    'Aynı LED’i 5 V’tan 15 mA ile beslemek için kaç Ω gerekir?',
    'R1 = 1 kΩ yapınca akım tam yarıya inmedi: 15,1 mA’den 7,1 mA’e düştü. Direnç iki katından biraz fazla arttığına göre beklenen nedir?',
    'LED’in aşırı akımdan bozulmaması için R1 en az kaç Ω olmalı? (Sınır 40 mA)',
    'Pilin enerjisinin yüzde kaçı LED’e gidiyor?',
  ],
  answers: [
    'Fark etmez; seri devrede akım her yerde aynıdır, direnç nerede olursa olsun akımı sınırlar.',
    '(5 − 1,9) / 0,015 ≈ 207 Ω; en yakın standart değer 220 Ω’dur (≈ 14 mA).',
    'Direnç 471,5 Ω’dan 1001,5 Ω’a, 2,12 katına çıktı: 15,1 / 2,12 ≈ 7,1 mA. Ölçüm hesaba uyar.',
    '(9 − 1,9) / 0,04 ≈ 178 Ω; 1,5 Ω’u pil verir. Güvenli tasarımda sınıra yaklaşılmaz, 20 mA için 355 Ω’un altına inilmez.',
    'LED 1,9 V · 15,1 mA ≈ 28 mW, toplam 9 V · 15,1 mA ≈ 136 mW alır: ≈ %21. Gerisi dirençte ısı olur.',
  ],
  extend: [
    'Aynı dirençle iki kırmızı LED’i seri bağla: akımın (9 − 3,8) / 470 ≈ 11 mA’e indiğini, ama verimin arttığını ölç.',
    'R1 yerine 10 kΩ potansiyometre + 330 Ω koyup parlaklığı ayarlanabilir yap.',
    'Dört farklı renkte LED’i sırayla deneyip ileri gerilimlerini tabloya çıkar.',
  ],
};

LABS['RC şarj / deşarj'] = {
  aim: '1000 µF kondansatörün 1 kΩ üzerinden dolmasını, buton bırakılınca LED üzerinden boşalmasını izlemek; zaman sabiti τ = R · C’yi ölçmek ve LED kolunun son gerilimi neden 9 V’un altında tuttuğunu açıklamak.',
  safety: ['C1 kutupludur: + ucu buton tarafına, − ucu − raya gelir. Gerçekte ters bağlanan ya da gerilimi aşılan elektrolitik kondansatör şişip patlayabilir.'],
  theory: [
    'Kondansatör elektrik yükü depolar; gerilimi bir anda değişemez, direnç üzerinden yavaşça dolar.',
    'Zaman sabiti τ = R · C: 1 kΩ · 1000 µF = 1 s. Boş kondansatör bir τ’da son değerin %63’üne, 5τ’da %99’una ulaşır.',
    'Bu devrede kondansatöre paralel bir LED kolu (sarı LED + 330 Ω) vardır. LED iletmeye başlayınca akımın bir kısmını alır; gerilim 9 V’a değil bir bölücünün değerine oturur.',
    'Oturma değeri: LED akımı (9 − 2,05) / (1000 + 330) ≈ 5,2 mA, V_C = 9 − 1 kΩ · 5,2 mA ≈ 3,8 V.',
    'Buton bırakılınca kondansatör yalnız LED kolundan boşalır; bu kolda τ = 330 Ω · 1000 µF = 0,33 s’dir ve LED yavaşça söner.',
  ],
  procedure: [
    'Projeyi aç, C1’e tıkla ve Canlı Ölçümler kartında gerilimini çizdir. BTN1’e basılı tut (ya da çift tıklayıp kilitle).',
    'Gerilimin yükselip oturduğu değeri voltmetreden, LED1’in akımını Özellikler’den kaydet.',
    'Butonu bırak; LED’in bir anda değil sönümlenerek karardığını grafikte izle.',
    'a12 ile a16 arasındaki turuncu kabloyu seçip sil: LED kolu ayrılır. Simülasyonu sıfırla (C1 boşalır).',
    'Butona basıp simülasyon zamanını tut; voltmetre 5,69 V’u (9 V’un %63’ü) gösterdiğinde geçen süreyi yaz: bu τ’dur.',
    'Beş saniye sonraki gerilimi kaydet. Butonu bırakınca gerilimin yerinde kaldığını gör: boşalacak yol yoktur.',
    'R1’i 2,2 kΩ yapıp aynı ölçümü tekrarla; τ’nun R ile orantılı büyüdüğünü göster.',
  ],
  expected: [
    HEAD,
    ['Buton basılıyken V_C (son değer)', volt(9 - 1000 * ledI(9, 'yellow', 1330)), '3,72 V'],
    ['LED akımı (buton basılı, son değer)', mA(ledI(9, 'yellow', 1330), 2), '5,28 mA'],
    ['LED kolu ayrıkken 5,69 V’a dolma süresi', sec(1), '1,00 s'],
    ['LED kolu ayrıkken 5 s sonra V_C', volt(9 * (1 - Math.exp(-5))), '8,94 V'],
  ],
  errors: [
    'C1’i ters takmak → simülatörde gerilim −1,5 V’u geçince kondansatör patlar → + bacağı buton/direnç düğümüne getir, patlayanı yenisiyle değiştir.',
    'Butona kısa dokunmak → LED hiç yanmaz ya da çok sönük yanar → V_C, LED’in ≈ 2 V’luk eşiğini geçene kadar (≈ 0,3 s) basılı tut.',
    'Son gerilimin 9 V olmasını beklemek → voltmetre 3,7 V gösterir, “bozuk” sanılır → LED kolunun bölücü oluşturduğunu hatırla ya da kabloyu sökerek dene.',
    'İkinci ölçüme dolu kondansatörle başlamak → süre çok kısa çıkar → ölçümden önce simülasyonu sıfırla.',
  ],
  questions: [
    'Butona basıldığı ilk anda R1’den geçen akım kaç mA’dir?',
    'Dolma ve boşalma neden farklı hızda oluyor?',
    'LED kolu bağlıyken V_C 9 V’a ulaşamıyor. R2’yi 10 kΩ yapsan son gerilim yaklaşık kaç volt olur?',
    'τ’yu 3 saniyeye çıkarmanın iki yolunu yaz.',
    'V_C = 8,94 V iken kondansatörde depolanan enerji kaç mJ’dür?',
  ],
  answers: [
    'Boş kondansatör ilk anda kısa devre gibidir: 9 V / 1 kΩ = 9 mA. Doldukça akım azalır.',
    'Dolma R1 (1 kΩ) üzerinden, boşalma R2 (330 Ω) ve LED üzerinden olur; direnç küçük olunca τ da küçülür.',
    'LED akımı (9 − 2,05) / 11 kΩ ≈ 0,63 mA’e iner; V_C ≈ 9 − 0,63 ≈ 8,4 V olur. LED çok sönük ama uzun süre yanar.',
    'R1’i 3 kΩ yapmak ya da C1’i 3000 µF yapmak (ör. 3300 µF ile ≈ 3,3 s). İkisi birden de değiştirilebilir; önemli olan çarpımdır.',
    'E = ½ · C · V² = 0,5 · 0,001 · 8,94² ≈ 40 mJ. Küçük bir LED’i yaklaşık bir saniye yakmaya yeter.',
  ],
  extend: [
    'C1’i 4700 µF yap ve LED’in kararma süresini ölç; süre kapasiteyle orantılı mı?',
    'Butonun yerine sinyal jeneratörünün kare dalgasını bağlayıp dolma-boşalmayı osiloskopta sürekli izle.',
    'Voltmetreyle 0,5 s arayla okuduğun değerleri çiz ve 9 · (1 − e^(−t/τ)) eğrisiyle karşılaştır.',
  ],
};

LABS['Transistörle motor'] = {
  aim: 'Butonun birkaç miliamperlik baz akımıyla motorun yüzlerce miliamperini anahtarlamak; doyum koşulunu, transistör seçiminde kollektör akımı sınırını ve motora paralel diyotun görevini incelemek.',
  safety: ['Motor akımı ≈ 0,34 A’dir; gerçekte 9 V’luk küçük pil bu akımı kısa süre verebilir ve ısınır. Denemede ayarlı kaynak ya da 6×AA pil yuvası kullan.'],
  theory: [
    'NPN transistörde küçük baz akımı (I_B), kollektörden emitere çok daha büyük akımın (I_C) geçmesini sağlar: en çok I_C = β · I_B.',
    'Doyum: β · I_B, devrenin izin verdiği akımdan büyükse transistör kapalı anahtar gibi davranır; kollektör-emiter gerilimi V_CE 0,2 V’un altına iner.',
    'Motor akımını devre belirler: I_C ≈ (9 − 0,1) / (25 + 1,5) ≈ 336 mA. Burada 25 Ω motorun, 1,5 Ω pilin iç direncidir.',
    'Baz akımını R1 belirler: pilin uç gerilimi ≈ 8,5 V’a düşer, baz ≈ 0,7 V’tadır; I_B ≈ 7,8 mA.',
    'D1 serbest geçiş diyotudur: buton bırakılınca motor sargısının akımını kesmek yerine kendi üzerinden döndürür ve kollektörde yüksek gerilim çakmasını önler.',
  ],
  design: [
    ['Büyüklük', 'Değer', 'Nasıl seçildi'],
    ['Motor akımı', mA(8.9 / 26.5, 0), '(9 − 0,1) / 26,5 Ω'],
    ['Transistör', '2N2222', 'I_C sınırı 800 mA; BC547’nin 100 mA’i yetmez'],
    ['Gereken en az baz akımı', mA(8.9 / 26.5 / 150, 2), '336 mA / 150 (β)'],
    ['Seçilen R1', '1 kΩ', 'I_B gerekenin ≈ 3,5 katı: doyum güvende'],
  ],
  procedure: [
    'Projeyi aç, BTN1’e basılı tut: motor döner. Q1’e tıklayınca gelen uyarıyı oku: hazır takılı BC547’nin kollektör sınırı 100 mA’dir, motor ≈ 336 mA çeker.',
    'Q1’in modelini 2N2222 yap (sınır 800 mA) ve uyarının kalktığını gör. Ölçümleri bu transistörle yap.',
    'Buton basılıyken M1’in akım ve gerilimini, Q1’in üzerindeki V_CE’yi kaydet.',
    'R1’e tıkla ve baz akımını oku. I_C / I_B oranını hesapla; transistörün β’sından (150) neden küçük?',
    'R1’i 10 kΩ yap. Motor yavaşlar: akımı ve V_CE’yi yeniden yaz, Q1’in durumunun “doyum”dan “aktif”e geçtiğini Analiz tablosunda gör.',
    'R1’i 1 kΩ’a al, butonu bırak ve motorun durduğunu, akımın 0’a indiğini doğrula.',
    'BTN1’i silip R1’in boşta kalan ucunu bir kabloyla + raya bağla. Motorun döndüğünü, yani anahtarlama işini butonun değil transistörün yaptığını göster.',
  ],
  expected: [
    HEAD,
    ['Motor akımı', mA(8.9 / 26.5, 0), '337 mA'],
    ['Motor gerilimi', volt((8.9 / 26.5) * 25), '8,42 V'],
    ['Baz akımı', mA((9 - (1.5 * 8.9) / 26.5 - 0.7) / 1000, 2), '7,69 mA'],
    ['V_CE (doyum)', 'doyumda 0,2 V’tan küçük', '0,06 V'],
    ['Motor akımı (R1 = 10 kΩ)', mA((150 * (9 - 0.7)) / (10000 + 150 * 1.5), 0), '121 mA'],
  ],
  errors: [
    'BC547’yi değiştirmeden bırakmak → “kollektör akımı 336 mA, sınır 100 mA” uyarısı; gerçekte transistör ısınıp bozulur → 2N2222 ya da BD139 kullan.',
    'D1’i ters takmak → butona basınca diyot motoru kısa devre eder, transistörden ≈ 1 A geçer, motor dönmez → diyotun bandı (katot) + raya bakmalı.',
    'Kollektör ile emiteri karıştırmak → motor çok yavaş döner ya da dönmez, transistör ısınır → bacak sırası C–B–E: motor C’ye, − ray E’ye.',
    'R1’i kaldırıp bazı doğrudan + raya bağlamak → baz akımı aşırı büyür, transistör yanar → baz direncini her zaman tak.',
  ],
  questions: [
    'Transistör yerine butonu doğrudan motorla seri bağlasan da motor dönerdi. Transistör ne kazandırıyor?',
    'R1 = 10 kΩ’da transistör neden daha çok ısınır?',
    'Bu motoru doyumda çalıştırmak için R1 en çok kaç kΩ olabilir?',
    'D1 olmasaydı butonu bıraktığın anda ne olurdu?',
    'BC547 bu simülasyonda motoru döndürebiliyor. Gerçek devrede yine de neden kullanılmaz?',
  ],
  answers: [
    'Butondan 336 mA yerine ≈ 8 mA geçer; aynı küçük akımı bir mikrodenetleyici pini ya da sensör de verebilir, yani motor elektronik olarak denetlenir.',
    'Transistör aktif bölgeye çıkar: V_CE ≈ 5,8 V iken 121 mA geçer, P ≈ 0,7 W. Doyumda ise 0,06 V · 337 mA ≈ 0,02 W’tır.',
    'En az I_B = 336 / 150 ≈ 2,2 mA gerekir: R1 = (8,5 − 0,7) / 2,2 mA ≈ 3,5 kΩ. Güvenlik için 2–3 kat fazla akım verilir, bu yüzden 1 kΩ seçildi.',
    'Sargı akımı bir anda kesilemez; kollektörde onlarca volta çıkan bir çakma oluşur ve transistörü zamanla bozar. Diyot bu akıma yol verir.',
    'Üretici en çok 100 mA kollektör akımına izin verir; üstünde kazanç düşer, çip ısınır ve ömrü kısalır. Model yalnız uyarır, parça gerçek hayatta dayanmaz.',
  ],
  extend: [
    'Q1 yerine IRLZ44N MOSFET koy (gate’e 100 Ω, gate-kaynak arasına 10 kΩ) ve sürüş akımının neredeyse 0 olduğunu ölç.',
    'Butonun yerine Arduino pini koyup analogWrite ile motor hızını ayarla (besleme eksilerini birleştir).',
    'BD139 ile aynı ölçümleri yap; β = 100 olduğunda R1 = 1 kΩ hâlâ doyum sağlıyor mu?',
  ],
};

LABS['Zener regülatör'] = {
  aim: '12 V’tan 330 Ω ve 5,1 V zener diyotla ≈ 5,1 V’luk sabit gerilim elde etmek; akımın zener ile LED yükü arasında nasıl paylaşıldığını ve regülasyonun hangi giriş geriliminde bozulduğunu ölçmek.',
  theory: [
    'Zener diyot ters yönde, belirli bir gerilimde (V_Z = 5,1 V) iletime geçer ve bu gerilimi geniş bir akım aralığında korur. Bu yüzden katodu (bant) + tarafa bakar.',
    'Fazla gerilim R1’de düşer: I_R1 = (12 − 5,1) / 330 ≈ 20,9 mA.',
    'Yük (220 Ω + yeşil LED) sabit 5,1 V’tan beslenir: I_yük = (5,1 − 2,2) / 220 ≈ 13,2 mA.',
    'Artan akımı zener alır: I_Z = I_R1 − I_yük ≈ 7,7 mA. Yük değişse de toplam akım aynı kalır, pay değişir.',
    'Regülasyon için zenerden birkaç mA geçmelidir. Giriş 9 V’a inerse R1 yükün istediğini ancak verir, zener akımsız kalır ve çıkış düşmeye başlar.',
  ],
  design: [
    ['Büyüklük', 'Değer', 'Nasıl seçildi'],
    ['V_Z', '5,1 V', 'Standart zener değeri'],
    ['R1', '330 Ω', 'I_R1 = 20,9 mA: yük 13,2 mA + zener ≈ 8 mA'],
    ['R1’in gücü', `${n((6.9 ** 2 / 330) * 1000, 0)} mW`, '½ W’lık direnç yeterli'],
    ['Zenerin gücü (yük varken)', `${n(5.1 * (6.9 / 330 - (5.1 - VF.green) / 220) * 1000, 0)} mW`, 'Yük sökülürse ≈ 107 mW’a çıkar'],
  ],
  procedure: [
    'Projeyi aç; VM1’den zener gerilimini, R1, LED1 ve DZ1’e tıklayarak üç akımı oku.',
    'I_R1 = I_Z + I_yük eşitliğini ölçtüğün sayılarla doğrula.',
    'Pilin gerilimini 15 V yap. Çıkışın birkaç yüz mV değil yalnız ≈ 0,02 V arttığını, zener akımının ise iki katından fazla olduğunu kaydet.',
    'Pili 9 V yap ve çıkışın 5 V’un altına indiğini, zener akımının neredeyse sıfırlandığını yaz.',
    'Pili 12 V’a al. LED’in − raya giden kablosunu (j14) sil: bütün akım zenere geçer; DZ1’in akımını ve gücünü oku, kabloyu geri al.',
    'R1’i 1 kΩ yap: regülasyon neden bozuldu? Akımları hesaplayarak açıkla.',
  ],
  expected: [
    HEAD,
    ['Zener gerilimi V_Z', volt(5.1), '5,11 V'],
    ['R1 akımı', mA(6.9 / 330), '20,9 mA'],
    ['LED (yük) akımı', mA((5.1 - VF.green) / 220), '13,3 mA'],
    ['Zener akımı', mA(6.9 / 330 - (5.1 - VF.green) / 220, 2), '7,56 mA'],
    ['V_Z (pil 15 V)', volt(5.1), '5,13 V'],
    ['V_Z (pil 9 V)', volt(VF.green + ((9 - VF.green) * 220) / 550), '4,90 V'],
  ],
  errors: [
    'Zeneri düz takmak (bant − tarafta) → çıkış 0,7–0,8 V’ta kalır, LED yanmaz → bandı + (R1) tarafa çevir.',
    'R1’i koymadan zeneri doğrudan pile bağlamak → akım sınırsız büyür, zener yanar → zener her zaman seri dirençle çalışır.',
    'R1’i çok büyük seçmek (ör. 1 kΩ) → çıkış 5,1 V’un altına iner ve yükle değişir → R1’i en düşük girişte en az birkaç mA zener akımı kalacak biçimde hesapla.',
    'Yük söküldüğünde zenerin ısınmasını unutmak → bütün 20,9 mA zenere geçer → zenerin gücünü en kötü durum olan yüksüz durum için seç.',
  ],
  questions: [
    'Yük kopunca R1’in akımı neden neredeyse değişmiyor?',
    'Pil 15 V iken R1 ve zener toplam kaç mW ısı üretir?',
    '9 V girişte çıkış neden 5,1 V’ta kalamıyor?',
    'Bu regülatör 100 mA’lik bir yükü besleyebilir mi?',
    'Aynı iş 7805 ile yapılsaydı ne değişirdi?',
  ],
  answers: [
    'R1’in bir ucunda 12 V, öbür ucunda sabit 5,1 V vardır; gerilim farkı aynı kaldığından akım da 20,9 mA kalır, yalnız gideceği yol değişir.',
    'I_R1 = 9,9 / 330 = 30 mA. R1: 9,9 V · 30 mA ≈ 297 mW; zener: 5,1 V · (30 − 13,2) mA ≈ 86 mW; toplam ≈ 383 mW.',
    'R1’den en çok (9 − 5,1) / 330 ≈ 11,8 mA geçer, yük ise 13,2 mA ister. Zenere akım kalmaz; çıkış yalnız bölücü gibi ≈ 4,9 V’a oturur.',
    'Hayır. R1 en çok 20,9 mA verir. 100 mA için R1 ≈ 60 Ω gerekir; yük yokken zener yarım watttan fazla ısınırdı.',
    '7805 yükün çektiği kadar akım alır (ayrıca birkaç mA kendisi harcar), 1 A’e kadar 5 V’u korur; ama girişi en az ≈ 7 V olmalıdır.',
  ],
  extend: [
    'Yüke paralel 1 kΩ’luk ikinci bir direnç ekleyip zener akımının ne kadar azaldığını, çıkışın ne kadar değiştiğini ölç.',
    'Zenerin çıkışına bir NPN emiter izleyici ekle: 4,4 V civarında ama çok daha büyük akım verebilen bir kaynak elde et.',
    'V_Z = 3,3 V seçip R1’i aynı zener akımı için yeniden hesapla ve doğrula.',
  ],
};

// ================================================================ Arduino

LABS.Blink = {
  aim: 'Arduino Uno’ya yazılan ilk programla 13. pindeki LED’i yarım saniye yakıp yarım saniye söndürmek; pin gerilimini, LED akımını ve yanıp sönme frekansını ölçüp kodla ilişkilendirmek.',
  theory: [
    'setup() kart açılınca bir kez, loop() ise durmadan baştan sona çalışır.',
    'digitalWrite(LED_BUILTIN, HIGH) pini 5 V’a, LOW ise 0 V’a çeker. LED_BUILTIN Uno’da 13. pindir; kartın üstündeki küçük LED de ona bağlıdır.',
    'delay(500) programı 500 ms bekletir. Bir tur 500 + 500 = 1000 ms sürer: periyot T = 1 s, frekans f = 1/T = 1 Hz.',
    'LED akımı: I = (5 − 1,9) / (220 + 25) ≈ 12,7 mA. 25 Ω, pinin yaklaşık iç direncidir; pin gerilimi bu yüzden 5 V’tan biraz düşük ölçülür.',
    'Uno’da bir pin en çok 40 mA verebilir; 220 Ω akımı bunun çok altında tutar.',
  ],
  procedure: [
    'Projeyi aç, LED1’in ve kart üstündeki LED’in birlikte yanıp söndüğünü izle. Seri portta “Blink basladi” yazısını bul.',
    'Canlı Ölçümler’de D13 kanalını seç; HIGH ve LOW’daki gerilimi ve frekansı kaydet.',
    'LED1 yanarken akımını, R1’in gerilimini oku. Gerekirse simülasyonu duraklat.',
    'Kodda iki delay(500) değerini de delay(100) yap, kaydedip çalıştır; yeni periyodu ve frekansı ölç.',
    'Şimdi HIGH’dan sonraki beklemeyi 900, LOW’dan sonrakini 100 yap: periyot aynı kalırken LED’in görünümü nasıl değişti?',
    'Program sürerken 13. pine giden sarı kabloyu sil: dış LED söner ama kart üstündeki LED yanıp sönmeye devam eder. Nedenini yaz.',
  ],
  expected: [
    HEAD,
    ['LED akımı (13 HIGH)', mA(ledI(5, 'red', UNO)), '12,7 mA'],
    ['13. pinin gerilimi (HIGH)', volt(5 - 25 * ledI(5, 'red', UNO)), '4,68 V'],
    ['Yanıp sönme periyodu', sec(0.5 + 0.5), '1,00 s'],
    ['Periyot (delay 100)', '200 ms', '200 ms'],
  ],
  errors: [
    'pinMode(LED_BUILTIN, OUTPUT) satırını silmek → pin giriş kalır; gerçek kartta LED ya çok sönük yanar ya hiç yanmaz → setup() içinde pini çıkış yap.',
    'LED’in GND bağlantısını unutmak → kart üstündeki LED yanıp söner, LED1 yanmaz → katodun − raya, rayın kartın GND pinine gittiğini kontrol et.',
    'İkinci delay’i silmek → LED hep yanıyor gibi görünür; LOW süresi mikrosaniyelerle ölçülür → LOW’dan sonra da bekle.',
    'Satır sonundaki noktalı virgülü unutmak → program derlenmez, seri portta hata satırı görünür → bildirilen satırın bir üstüne de bak.',
  ],
  questions: [
    'LED’in saniyede 4 kez yanıp sönmesi için delay değerleri ne olmalı?',
    'delay(500) sırasında kart bir butonu okuyabilir mi?',
    'Pin gerilimi neden 5,00 V değil de 4,68 V ölçülüyor?',
    'Gözün yanıp sönmeyi seçememesi için frekans en az kaç Hz olmalı? Bunun için delay kaç ms olur?',
    'LED’i 5V pinine bağlasaydın ne olurdu?',
  ],
  answers: [
    'f = 4 Hz → T = 250 ms; yarısı yanık, yarısı sönük: delay(125) ve delay(125).',
    'Hayır. delay programı o satırda durdurur; aynı anda başka iş yapmak için millis() ile zaman karşılaştırılır.',
    '12,7 mA, pinin ≈ 25 Ω’luk iç direncinde 25 · 0,0127 ≈ 0,32 V düşürür: 5 − 0,32 = 4,68 V.',
    'Yaklaşık 50 Hz ve üstü. T = 20 ms olur, yani her bekleme 10 ms: delay(10).',
    'LED program ne yaparsa yapsın hep yanardı; 5V pini anahtarlanmaz, yalnız besleme verir.',
  ],
  extend: [
    'SOS sinyali yaz: üç kısa, üç uzun, üç kısa yanma ve ardından uzun bir ara.',
    'delay yerine millis() kullanıp aynı anda ikinci bir LED’i farklı hızda yakıp söndür.',
    'Bekleme süresini bir değişkende tutup her turda 20 ms azalt; hızlanan bir uyarı ışığı yap.',
  ],
};

LABS['Trafik ışığı'] = {
  aim: 'Üç LED’i yak() fonksiyonuyla sırayla süren bir trafik ışığı programının sürelerini ölçmek, tam döngü süresini koddan hesaplamak ve farklı renklerde LED akımının neden değiştiğini görmek.',
  theory: [
    'yak(pin, sure) bir fonksiyondur: verilen pini HIGH yapar, sure kadar bekler, LOW yapar. Aynı üç satırı dört kez yazmak yerine dört kez çağrılır.',
    'loop() sırası: kırmızı 2000 ms, sarı 700 ms, yeşil 2000 ms, sarı 700 ms. Tam döngü 5400 ms = 5,4 s sürer.',
    'Aynı anda yalnız bir LED yanar; bu yüzden karttan çekilen akım tek LED’inki kadardır.',
    'Direnç aynı (220 Ω + pinin ≈ 25 Ω’u) olsa da ileri gerilim renge göre değişir: kırmızı 1,9 V, sarı 2,05 V, yeşil 2,2 V. Gerilimi büyük olan LED’e daha az akım kalır.',
    'const int KIRMIZI = 13; pin numarasına ad verir. Kablo değişirse yalnız bu satır düzeltilir.',
  ],
  procedure: [
    'Projeyi aç, seri porttaki DUR, HAZIRLAN, GEC sırasını LED’lerle eşleştir. İkinci sarıda neden yazı çıkmadığını kodda bul.',
    'Canlı Ölçümler’de D13, D12 ve D11 kanallarını sırayla seçip her ışığın yanma süresini ölç.',
    'Kırmızının bir yanışından sonraki yanışına kadar geçen simülasyon süresini tut; 5,4 s ile karşılaştır.',
    'Her LED yanarken akımını kaydet (gerekirse simülasyonu duraklat).',
    'Kodda yeşilin süresini 4000 yap; yeni döngü süresini önce hesapla, sonra ölç.',
    'loop()’a kırmızı ile sarının birlikte yandığı 1 saniyelik “hazırlan” durumunu ekle. yak() bunu tek başına yapabilir mi?',
  ],
  expected: [
    HEAD,
    ['Tam döngü süresi', sec(2 + 0.7 + 2 + 0.7), '5,40 s'],
    ['Kırmızının yanma süresi', sec(2), '2,00 s'],
    ['Sarının yanma süresi', '700 ms', '700 ms'],
    ['Kırmızı LED akımı', mA(ledI(5, 'red', UNO)), '12,7 mA'],
    ['Yeşil LED akımı', mA(ledI(5, 'green', UNO)), '11,5 mA'],
  ],
  errors: [
    'Kabloları karıştırıp 13 ile 11’i değiştirmek → seri port DUR yazarken yeşil yanar → pin sabitlerini ya da kabloları eşleştir.',
    'yak() içinde digitalWrite(pin, LOW) satırını unutmak → ışıklar üst üste yanık kalır, bir turdan sonra üçü birden yanar → her yanan LED’i söndür.',
    'Bir LED’in − bağlantısını atlamak → sıra ona gelince hiçbir ışık yanmaz, zaman yine geçer → o LED’in katodundan GND’ye giden yolu kontrol et.',
  ],
  questions: [
    'Bir saatte kaç tam döngü olur?',
    'Sarı ışık döngünün yüzde kaçında yanıyor?',
    'Üç LED birden yansaydı kart 13, 12 ve 11 pinlerinden toplam kaç mA verirdi?',
    'Yaya butonu eklemek istesen bu program neden butonu geç fark ederdi?',
    'yak() fonksiyonunun iki parametre alması ne kazandırıyor?',
  ],
  answers: [
    '3600 / 5,4 ≈ 667 döngü.',
    'Döngüde iki kez 0,7 s: 1,4 / 5,4 ≈ %26.',
    '12,7 + 12,0 + 11,4 ≈ 36 mA. Uno’nun bütün pinler için ≈ 200 mA’lik toplam sınırının çok altındadır.',
    'delay sürerken kod okuma yapmaz; buton en kötü durumda 2 s boyunca görülmez. millis() ya da kesme kullanmak gerekir.',
    'Aynı kod her pin ve her süre için çalışır; hangi ışığın ne kadar yanacağı çağrıldığı yerde okunur.',
  ],
  extend: [
    'Karşı yöndeki üç LED’i ekleyip iki yönün aynı anda yeşil olmadığı bir kavşak yap.',
    'Yaya butonu ekle: basılınca o anki yeşil bittikten sonra araçlara 3 s kırmızı ver.',
    'Gece kipi ekle: seri porttan “G” gelince yalnız sarı LED saniyede bir yanıp sönsün.',
  ],
};

LABS['Butonla LED'] = {
  aim: 'Arduino’nun iç pull-up direnciyle bir butonu okumak, basılınca LED’i yakmak ve basma sayısını seri porta yazmak; pinin boşta ve basılıyken aldığı gerilimleri ve küçük buton akımını ölçmek.',
  theory: [
    'INPUT_PULLUP, pini kartın içindeki yaklaşık 35 kΩ’luk dirençle 5 V’a bağlar. Buton boştayken pin 5 V (HIGH) okunur.',
    'Butona basılınca pin GND’ye bağlanır ve 0 V (LOW) okunur. Mantık terstir: basılı = LOW.',
    'Basılıyken iç dirençten I = 5 V / 35 kΩ ≈ 0,14 mA geçer; bu akım zararsızdır.',
    'LED kodla sürülür: digitalWrite(LED, durum == LOW ? HIGH : LOW). LED akımı (5 − 3) / (220 + 25) ≈ 8,2 mA; mavi LED’in ileri gerilimi ≈ 3 V’tur.',
    'Program bir önceki durumu “onceki” değişkeninde saklar; yalnız HIGH → LOW geçişinde (basma anında) sayacı artırır. Buna kenar algılama denir.',
  ],
  procedure: [
    'Projeyi aç, kartı seçip Pinler tablosunda 2. pinin kipini ve gerilimini oku.',
    'BTN1’e basılı tut: LED1’in yandığını, 2. pinin 0 V’a düştüğünü ve seri portta tek bir “Basma sayisi” satırı çıktığını gör.',
    'Buton basılıyken BTN1’in ve LED1’in akımlarını kaydet.',
    'Butona üç kez kısa bas; seri porttaki sayının 3 arttığını doğrula. Uzun basmanın neden tek sayıldığını kodda bul.',
    'Kodda INPUT_PULLUP yerine INPUT yazıp çalıştır. LED ne yapıyor? Pin artık hiçbir yere bağlı değildir (yüzen giriş).',
    'INPUT kalsın; 10 kΩ’luk bir direnci 2. pin ile 5V arasına ekle ve devrenin yeniden doğru çalıştığını göster.',
  ],
  expected: [
    HEAD,
    ['2. pin gerilimi (buton boşta)', volt(5), '5,00 V'],
    ['2. pin (buton basılı)', '0 V, LOW', '0 V, LOW'],
    ['LED akımı (buton basılı)', mA(ledI(5, 'blue', UNO), 2), '8,35 mA'],
    ['Buton akımı (basılı)', mA(5 / 35000, 3), '0,143 mA'],
    ['Üç basıştan sonra sayaç', '3', '3'],
  ],
  errors: [
    'INPUT_PULLUP yerine INPUT yazmak → simülatörde LED sürekli yanar, gerçek kartta rasgele titrer → pini pull-up ile tanımla ya da dışarıdan direnç ekle.',
    'Butonun iki bacağını aynı içten bağlı çiftten kullanmak → pin hep GND’dedir, LED hiç sönmez → bacakları breadboard orta boşluğunun iki yanına köprüle.',
    'Koşulu ters yazmak (durum == HIGH) → LED boşta yanar, basınca söner → pull-up’ta basılı durum LOW’dur.',
    'delay(10) satırını silmek → gerçek butonda sıçrama yüzünden bir basış birkaç kez sayılabilir → kısa bir bekleme ya da debounce kullan.',
  ],
  questions: [
    'Buton ile LED arasında hiç kablo yok. LED’i kim yakıyor?',
    'Butona basılıyken neden kısa devre olmuyor?',
    'Sayacı “onceki” değişkeni olmadan artırsaydık 1 saniyelik bir basış yaklaşık kaç sayılırdı?',
    'Buton günde 1000 kez, her seferinde 0,2 s basılsa pull-up direncinden günde kaç mAh akar?',
  ],
  answers: [
    'Program. Kart 2. pini okur, sonuca göre 13. pini HIGH ya da LOW yapar; LED’in akımı butondan geçmez.',
    'Pin ile 5 V arasında 35 kΩ’luk iç direnç vardır; akım 0,14 mA’de sınırlanır.',
    'Döngü ≈ 10 ms’de bir döner: 1 s / 10 ms ≈ 100 kez.',
    '1000 · 0,2 s = 200 s; 0,143 mA · 200 / 3600 h ≈ 0,008 mAh. Yok sayılacak kadar az.',
  ],
  extend: [
    'Kodu, her basışta LED’in durumunu değiştirecek (bas: yan, bas: sön) biçimde düzenle.',
    'İkinci bir buton ekleyip biriyle sayacı artır, öbürüyle azalt.',
    'Butona 2 saniyeden uzun basılınca sayacı sıfırla (millis() ile süre ölç).',
  ],
};

LABS.Potansiyometre = {
  aim: 'Potansiyometrenin orta ucundaki gerilimi Arduino’nun analog girişiyle okuyup sayıya çevirmek ve bu sayıyla LED’in parlaklığını PWM kullanarak ayarlamak.',
  theory: [
    'Potansiyometre ayarlanabilir bir gerilim bölücüdür: uçları 5 V ve GND’de iken orta uç, konuma göre 0–5 V arasında bir gerilim verir.',
    'analogRead() 10 bitlik bir dönüştürücü (ADC) kullanır: 0–5 V’u 0–1023 arasında bir sayıya çevirir. 2,5 V ≈ 511.',
    'map(deger, 0, 1023, 0, 255) sayıyı PWM ölçeğine indirir.',
    'PWM: pin saniyede yaklaşık 490 kez açılıp kapanır. analogWrite(9, 127) zamanın 127/255 ≈ %50’sinde HIGH demektir; göz ortalamayı görür.',
    'LED yanarken akım (5 − 3,1) / 245 ≈ 7,8 mA’dir; ortalama akım bunun doluluk oranıyla çarpımıdır.',
  ],
  procedure: [
    'Projeyi aç, seri porttaki “A0 = …” satırlarını izle.',
    'POT1’i seçip konumu %0, %20, %50, %80 ve %100 yap; her seferinde A0 sayısını, yazılan gerilimi ve LED1’in akımını kaydet.',
    'A0 sayısını konuma göre bir grafiğe çiz; doğru çıkıyor mu?',
    'Pinler tablosunda 9. pinin “PWM %” değerini oku ve deger/1023 ile karşılaştır.',
    'Osiloskop ekle, bir ucunu 9. pine, öbürünü GND’ye bağla; konum değişince darbelerin yüksekliğinin değil genişliğinin değiştiğini gör.',
    'Kodda map satırını map(deger, 0, 1023, 255, 0) yap: potansiyometreyi çevirme yönü ile parlaklık ilişkisi tersine döner.',
  ],
  expected: [
    HEAD,
    ['A0 gerilimi (konum %50)', volt(5 * 0.5), '2,50 V'],
    ['ADC değeri (konum %50)', adc(0.5), '511'],
    ['9. pinin PWM doluluğu (konum %50)', pct(127 / 255, 1), '%49,8'],
    ['LED’in ortalama akımı (konum %50)', mA((127 / 255) * ledI(5, 'white', UNO), 2), '3,96 mA'],
    ['ADC değeri (konum %80)', adc(0.8), '818'],
  ],
  errors: [
    'Orta ucu 5V’a, dış uçlardan birini A0’a bağlamak → okunan değer potansiyometre çevrildikçe değişmez ya da bir uçta 5V ile GND kısa devre olur → orta uç her zaman A0’a gider.',
    'LED’i PWM desteklemeyen bir pine (ör. 8) takmak → LED yalnız yarıdan sonra tam yanar, kısılmaz → üzerinde ~ işareti olan 3, 5, 6, 9, 10, 11 pinlerini kullan.',
    'map yazmadan analogWrite(9, deger) demek → LED potansiyometrenin ilk çeyreğinde tam parlaklığa ulaşır, sonrasında hiç değişmez → değeri 0–255’e ölçekle.',
    'volt hesabında 5.0 yerine 5 yazmak → tam sayı bölmesi yapılır, gerilim küsuratsız çıkar → ondalıklı sayı kullan.',
  ],
  questions: [
    'ADC’nin bir adımı kaç mV’a karşılık gelir?',
    'A0 = 300 okunursa orta uçtaki gerilim kaç volttur?',
    'Potansiyometre 5 V’tan sürekli kaç mA çeker? 1 kΩ’luk olsaydı ne değişirdi?',
    'PWM ile kısmak, seri dirençle kısmaktan neden daha verimlidir?',
    'LED’in PWM doluluğu %50 iken göz onu neden yarı parlak değil daha parlak görür?',
  ],
  answers: [
    '5 V / 1023 ≈ 4,9 mV. Bundan küçük değişimler sayıya yansımaz.',
    '300 · 5 / 1023 ≈ 1,47 V.',
    '5 V / 10 kΩ = 0,5 mA. 1 kΩ olsaydı 5 mA çekerdi; okuma aynı kalır ama enerji boşa gider.',
    'PWM’de LED ya tam açık ya kapalıdır; ek bir parçada sürekli gerilim düşürülüp ısıya çevrilmez.',
    'Gözün parlaklık algısı doğrusal değildir: az ışıkta küçük değişimleri büyük görür. Eşit adımlı görünüm için doluluk karesel artırılır.',
  ],
  extend: [
    'LED’i, A0 600’ü geçince yanıp 550’nin altında sönen bir uyarı ışığına çevir.',
    'Potansiyometre yerine LDR + 10 kΩ bölücü koy: ortam karardıkça LED parlasın.',
    'Aynı potansiyometreyle bir servonun açısını ayarla (Servo kütüphanesi, map ile 0–180).',
  ],
};

LABS['Kayan ışık'] = {
  aim: 'Altı LED’i bir dizi ve iki for döngüsüyle sırayla yakıp ışığı gidip gelen bir noktaya dönüştürmek; adım süresinden tur süresini hesaplayıp ölçmek ve renge göre akım farkını görmek.',
  theory: [
    'Dizi, aynı türden değerleri tek adla tutar: ledler[] = {8, 9, 10, 11, 12, 13}. İlk elemanın sırası 0’dır, yani ledler[0] = 8.',
    'sizeof(ledler) / sizeof(ledler[0]) eleman sayısını verir (6); LED eklenince döngü sınırlarını elle değiştirmek gerekmez.',
    'İlk döngü 0’dan 5’e gider, ikincisi 4’ten 1’e döner. Uçtaki LED’ler dönüşte tekrar yakılmaz; bir tur 6 + 4 = 10 adımdır.',
    'Her adım 120 ms: tur süresi 10 · 120 ms = 1,2 s. Aynı anda tek LED yandığı için toplam akım bir LED’inki kadardır.',
    'LED’ler farklı renktedir; ileri gerilim kırmızıda 1,9 V, beyazda 3,1 V olduğundan aynı 220 Ω ile akımlar 12,7 mA’den 7,8 mA’e kadar değişir.',
  ],
  procedure: [
    'Projeyi aç, ışığın yönünü izle. Uçtaki LED’lerin iki kez yanıp yanmadığına dikkat et.',
    'Simülasyon hızını 0,25× yap; LED3’ün bir yanışının süresini Canlı Ölçümler’den oku.',
    'LED1’in iki yanışı arasındaki süreyi ölç ve 10 · 120 ms ile karşılaştır.',
    'Her LED yanarken akımını not et ve ileri gerilimle akım arasındaki ilişkiyi tablo hâline getir.',
    'Kodda iki delay(120) değerini 40 yap; önce yeni tur süresini hesapla, sonra ölç.',
    'Kodda kesme noktası koyup F10 ile adım adım ilerle: Değişkenler tablosunda i’nin 5’ten sonra 4’e geçtiği yeri bul.',
  ],
  expected: [
    HEAD,
    ['Bir LED’in yanma süresi', '120 ms', '120 ms'],
    ['Uçtaki LED1’in tekrar süresi', sec((6 + 4) * 0.12), '1,20 s'],
    ['Kırmızı LED akımı (LED1)', mA(ledI(5, 'red', UNO)), '12,7 mA'],
    ['Beyaz LED akımı (LED6)', mA(ledI(5, 'white', UNO), 2), '7,96 mA'],
  ],
  errors: [
    'Döngü sınırını i <= ADET yazmak → dizide olmayan 7. eleman istenir; simülatör “Dizi sınırı aşıldı” hatasıyla durur, gerçek kart ise anlamsız bir pin numarası okur → i < ADET kullan.',
    'digitalWrite(…, LOW) satırını unutmak → LED’ler birikerek yanar, ilk turdan sonra hepsi yanık kalır → bir sonraki adımdan önce LED’i söndür.',
    'Bir LED’i ters takmak → ışık orada 120 ms boyunca kaybolur → o LED’i 180° döndür.',
    'İkinci döngüyü ADET - 1’den başlatmak → uçtaki LED iki adım üst üste yanık kalır, dönüş aksıyormuş gibi görünür → ADET - 2’den başla.',
  ],
  questions: [
    '8 LED’li bir kayan ışıkta aynı kodla bir tur kaç adım sürer?',
    'Ortadaki LED3 bir turda kaç kez yanar? Uçtaki LED1 kaç kez?',
    'Kod altı ayrı digitalWrite/delay grubu olarak yazılsaydı ne kaybederdik?',
    'Altı LED de aynı anda yansaydı kart yaklaşık kaç mA verirdi?',
  ],
  answers: [
    '8 + 6 = 14 adım; genel kural 2 · ADET − 2’dir. 120 ms ile 1,68 s sürer.',
    'LED3 iki kez (gidiş ve dönüş), LED1 bir kez. Bu yüzden ortadaki LED’ler daha sık yanıyor görünür.',
    'Süreyi ya da pinleri değiştirmek için her satırı ayrı ayrı düzeltmek gerekirdi; dizide tek yer değişir.',
    '12,7 + 12,2 + 12,0 + 11,4 + 8,2 + 7,8 ≈ 64 mA. Pin başına 40 mA ve toplam ≈ 200 mA sınırlarının altındadır.',
  ],
  extend: [
    'İki komşu LED’i birlikte yakarak daha yumuşak bir “tarama ışığı” yap.',
    'A0’a potansiyometre bağlayıp adım süresini 20–300 ms arasında ayarla.',
    'Pinleri 3, 5, 6, 9, 10, 11 yapıp analogWrite ile arkasında iz bırakan bir ışık üret.',
  ],
};

LABS['7 segment sayaç'] = {
  aim: 'Ortak katotlu 7 parçalı göstergeyi yedi Arduino piniyle sürüp 0’dan 9’a saymak; segment tablosundaki bitlerin rakama nasıl dönüştüğünü ve rakama göre değişen toplam akımı incelemek.',
  theory: [
    '7 parçalı gösterge a, b, c, d, e, f, g adlı yedi LED’den oluşur. Ortak katotlu türde bütün eksi uçlar tek COM bacağında birleşip GND’ye gider; segmenti yakmak için pini HIGH yapılır.',
    'RAKAM[] dizisi her rakam için hangi segmentlerin yanacağını bitlerle tutar. En sağdaki bit a, soldaki bit g’dir: 0b0000110 → yalnız b ve c → “1”.',
    'bitRead(sayı, s) sayının s numaralı bitini (0 ya da 1) verir; döngü bunu ilgili pine yazar.',
    'Her segmentin kendi 220 Ω’u vardır. Segment akımı (5 − 1,9) / (220 + 25) ≈ 12,7 mA’dir ve yanan segment sayısından etkilenmez.',
    'Toplam akım COM bacağından geçer: “1” için 2, “8” için 7 segment akımı toplanır.',
  ],
  design: [
    ['Rakam', 'Bitler (g f e d c b a)', 'Yanan segmentler'],
    ['0', '0 1 1 1 1 1 1', 'a b c d e f (6)'],
    ['1', '0 0 0 0 1 1 0', 'b c (2)'],
    ['4', '1 1 0 0 1 1 0', 'b c f g (4)'],
    ['8', '1 1 1 1 1 1 1', 'hepsi (7)'],
  ],
  procedure: [
    'Projeyi aç ve bir turu izle; her rakamın 0,8 s kaldığını gör.',
    'Simülasyonu “8” görünürken duraklat; DS1’in toplam akımını ve R1’in akımını kaydet. Aynısını “1” için yap.',
    'Toplam akımı segment sayısına böl: her rakamda aynı sonucu bulmalısın.',
    '“2” görünürken Pinler tablosundan hangi pinlerin HIGH olduğunu yaz ve RAKAM[2] = 0b1011011 bitleriyle eşleştir.',
    'RAKAM dizisine 0b1110111 (A harfi) ekle, diziyi 11 elemanlı yap ve döngüyü 10’a kadar uzat.',
    'R4’ü sil: hangi rakamların yanlış göründüğünü, hangilerinin etkilenmediğini listele.',
  ],
  expected: [
    HEAD,
    ['Bir segmentin akımı', mA(ledI(5, 'red', UNO)), '12,7 mA'],
    ['Göstergenin toplam akımı (“8”)', mA(7 * ledI(5, 'red', UNO)), '89,2 mA'],
    ['Göstergenin toplam akımı (“1”)', mA(2 * ledI(5, 'red', UNO)), '25,5 mA'],
    ['0’dan 9’a bir turun süresi', sec(10 * 0.8), '8,00 s'],
  ],
  errors: [
    'Ortak anotlu göstergeyi aynı kodla kullanmak → hiçbir segment yanmaz → COM’u 5V’a bağla ve yazılan bitleri tersine çevir.',
    'Yedi direnç yerine COM’a tek direnç koymak → “1” parlak, “8” sönük görünür → her segmente ayrı direnç kullan.',
    'İki segment kablosunu (ör. f ile g) karıştırmak → 0, 2 ve 3 bozuk görünür, iki segmenti birlikte yakan ya da söndüren öbür rakamlar doğru kalır → segmentleri tek tek yakan bir deneme programıyla kabloları sına.',
    'Dizide bitleri a’dan g’ye soldan sağa yazmak → anlamsız şekiller çıkar → en sağdaki bitin a olduğunu unutma.',
  ],
  questions: [
    '“5” için hangi segmentler yanar ve toplam akım kaç mA olur?',
    'COM’a tek 220 Ω konulsaydı “8” yanarken bir segmentten yaklaşık kaç mA geçerdi?',
    'Dört haneli bir sayaç için bu yöntemle kaç pin gerekir? Bu sorun nasıl çözülür?',
    '“8” yanarken kart neden zorlanmıyor? Uno’nun toplam pin akımı sınırı ≈ 200 mA’dir.',
  ],
  answers: [
    'RAKAM[5] = 1101101: a, c, d, f, g → 5 segment · 12,7 mA ≈ 63 mA.',
    'Toplam akım (5 − 1,9) / 220 ≈ 14 mA ile sınırlanırdı; yedi segmente bölününce segment başına ≈ 2 mA kalır ve rakam çok sönük görünür.',
    '4 · 7 = 28 pin. Hanelerin segmentleri birleştirilip COM’lar sırayla hızlıca açılır (tarama) ya da 74HC595 kaydırmalı yazmaç kullanılır.',
    '89 mA, 200 mA’lik toplam sınırın yarısından azdır ve pin başına 12,7 mA, 40 mA’in çok altındadır.',
  ],
  extend: [
    'Bir buton ekle; rakam her basışta bir artsın, 9’dan sonra 0’a dönsün.',
    '1 ile 6 arasında rasgele rakam gösteren bir elektronik zar yap (random(1, 7)).',
    'Geri sayım yapıp 0’a gelince buzzer çalan bir zamanlayıcıya dönüştür.',
  ],
};

LABS['Buzzer melodisi'] = {
  aim: 'tone() komutuyla buzzer’a farklı frekanslarda kare dalga gönderip Do–Do gamını çalmak; notaların frekans oranını, çalma süresini ve buzzer’ın çektiği akımı incelemek.',
  theory: [
    'Ses, havanın titreşimidir. Frekans (Hz) saniyedeki titreşim sayısıdır; frekans arttıkça ses incelir.',
    'tone(8, 262, 250): 8. pini 250 ms boyunca saniyede 262 kez açıp kapatır. Pin zamanın yarısında 5 V, yarısında 0 V’tur (kare dalga).',
    'Bir oktav yukarıdaki nota iki kat frekanstadır: ince Do ≈ 2 · 262 = 523 Hz.',
    'tone() programı bekletmez; notanın süresini delay(300) belirler. 250 ms ses + 50 ms sessizlik, notaları birbirinden ayırır.',
    'Buzzer’ın direnci simülatörde 200 Ω’dur: HIGH anında akım 5 / (25 + 200) ≈ 22 mA, ortalama bunun yarısıdır.',
  ],
  procedure: [
    'Projeyi aç, tarayıcı sesini kontrol et ve gamı dinle. Seri porttaki nota frekanslarını sesle eşleştir.',
    'Kartı seç, Pinler tablosunda 8. pinin “♪ … Hz” değerini her nota için oku.',
    'BZ1’e tıkla ve çalarken akımı ve gerilimi kaydet. Gösterilen değerler, saniyede yüzlerce kez açılıp kapanan sinyalin ortalamasıdır.',
    'İlk Do’dan bir sonraki ilk Do’ya kadar geçen süreyi ölç ve 8 · 300 ms + 1000 ms ile karşılaştır.',
    'delay(300)’ü delay(200) yap: notalar artık kesintisiz birbirine geçer. Nedenini açıkla ve geri al.',
    'notalar[] dizisini kendi ezgine göre değiştir (ör. 392, 392, 440, 392, 523, 494) ve ADET değişince döngü sınırını da düzelt.',
  ],
  expected: [
    HEAD,
    ['İlk notanın frekansı (Do)', '262 Hz', '262 Hz'],
    ['Son notanın frekansı (Do, bir oktav yukarı)', `${n(2 * 261.63, 0)} Hz`, '523 Hz'],
    ['Buzzer’ın ortalama akımı', mA((0.5 * 5) / 225), '11,1 mA'],
    ['Ezginin tekrar süresi', sec(8 * 0.3 + 1), '3,40 s'],
  ],
  errors: [
    'Buzzer’ın − ucunu GND’ye bağlamamak → seri port notaları yazar ama ses çıkmaz → dönüş yolunu tamamla.',
    'tone() yerine digitalWrite(8, HIGH) yazmak → pin sabit 5 V verir, Pinler tablosunda ♪ görünmez ve akım 22 mA’de kalır; gerçek pasif buzzer yalnız bir “tık” sesi çıkarır → ses için pinin tone() ile titreşmesi gerekir.',
    'tone’dan sonra delay koymamak → sekiz nota bir anda geçer ve noTone(8) hemen susturur, ezgi duyulmaz → her notadan sonra süresi kadar bekle.',
    'Gerçek devrede “aktif” buzzer kullanmak → bütün notalar aynı tonda öter → ezgi için pasif buzzer gerekir.',
  ],
  questions: [
    '440 Hz’lik La notasının bir periyodu kaç ms’dir?',
    '250 ms boyunca 262 Hz çalınca buzzer kaç kez titreşir?',
    'Buzzer’ın ortalama akımı neden HIGH’daki akımın yarısı?',
    'noTone(8) satırı silinirse bu programda ne değişir?',
  ],
  answers: [
    'T = 1 / 440 ≈ 2,27 ms.',
    '262 · 0,25 ≈ 65 kez.',
    'Kare dalganın yarısında akım 22 mA, yarısında 0’dır; ortalama 11 mA olur.',
    'Hiçbir şey: tone’a 250 ms süre verildiği için nota kendiliğinden susar. Süre verilmeseydi son nota 1 s daha çalardı.',
  ],
  extend: [
    'Notaların uzunluklarını ikinci bir dizide tutup (ör. 250, 250, 500) gerçek bir şarkının ritmini çal.',
    'Frekansı A0’daki potansiyometreyle 200–2000 Hz arasında değiştiren bir ses üreteci yap.',
    'Üç buton ekleyip her birine bir nota vererek küçük bir piyano kur.',
  ],
};

// ================================================================ Raspberry Pi / Pico

LABS['Pi LED (RPi.GPIO)'] = {
  aim: 'Raspberry Pi’nin GPIO17 çıkışına bağlı LED’i Python ile saniyede bir yakıp söndürmek; 3,3 V’luk pinin verdiği akımı ölçüp Arduino’nun 5 V’uyla karşılaştırmak.',
  safety: ['Raspberry Pi pinleri 3,3 V’tur ve pin başına en çok 16 mA içindir. Pinlere 5 V bağlamak kartı bozar.'],
  theory: [
    'GPIO, yazılımla açılıp kapatılabilen genel amaçlı giriş/çıkış pinidir. GPIO.setmode(GPIO.BCM) numaraların işlemcinin adları (GPIO17) olduğunu söyler; bu pin karttaki 11. fiziksel pindir.',
    'GPIO.output(LED, GPIO.HIGH) pini 3,3 V’a, LOW 0 V’a çeker.',
    'LED akımı I = (3,3 − 1,9) / (220 + 50) ≈ 5,2 mA. 50 Ω pinin yaklaşık iç direncidir.',
    'Ölçüm hesaptan ≈ %5 yüksektir: 1,9 V, 20 mA’deki değerdir; 5 mA’de kırmızı LED’in gerilimi ≈ 1,83 V’a iner ve direnç üzerinde biraz daha gerilim kalır. 3,3 V’ta bu küçük fark akımı belirgin etkiler.',
    'time.sleep(0.5) iki kez çağrılır: periyot 1 s, frekans 1 Hz. finally içindeki GPIO.cleanup() program bitince pinleri güvenli duruma getirir.',
  ],
  procedure: [
    'Projeyi aç, LED’in yanıp söndüğünü ve seri portta “Yanıp sönme: N” sayısının arttığını izle.',
    'LED yanarken LED1’in akımını ve gerilimini, Pinler tablosundan GPIO17’nin gerilimini kaydet.',
    'Hesabı bir kez 1,9 V, bir kez ölçtüğün LED gerilimiyle yap; hangisi ölçülen akıma daha yakın?',
    'R1’i 100 Ω yap: akımı ölç ve 16 mA sınırının altında kaldığını doğrula. Sonra 220 Ω’a dön.',
    'LED1’in rengini mavi yap; akımın ≈ 1,6 mA’e düştüğünü gör ve nedenini yaz.',
    'time.sleep değerlerini 0.1 ve 0.9 yaparak “kalp atışı” gibi kısa bir çakış üret; periyodun değişmediğini ölç.',
  ],
  expected: [
    HEAD,
    ['LED akımı', mA(ledI(3.3, 'red', PI), 2), '5,43 mA'],
    ['GPIO17 gerilimi (HIGH)', volt(3.3 - 50 * ledI(3.3, 'red', PI)), '3,03 V'],
    ['Yanıp sönme periyodu', sec(0.5 + 0.5), '1,00 s'],
    ['LED akımı (100 Ω ile)', mA(ledI(3.3, 'red', 150), 2), '9,59 mA'],
  ],
  errors: [
    'Fiziksel 17 numaralı pine bağlamak → o pin sürekli 3,3 V verir, LED hiç sönmez → BCM numarasına göre fiziksel 11. pini (GPIO17) kullan.',
    'Direnci 22 Ω yapmak → pin ≈ 19 mA vermeye zorlanır, uyarı çıkar; gerçekte işlemci zarar görebilir → 3,3 V için 100 Ω’un altına inme.',
    'GPIO.setup satırını silmek → Python hata verip durur, LED yanmaz → pini kullanmadan önce GPIO.OUT olarak tanımla.',
    'while bloğunun içindeki satırların girintisini bozmak → IndentationError → Python’da bloklar aynı sayıda boşlukla hizalanır.',
  ],
  questions: [
    'Aynı LED ve dirençle Arduino Uno’da akım 12,7 mA, burada 5,4 mA. Gerilim 5’ten 3,3’e yalnız üçte bir azaldı; akım neden yarıdan fazla azaldı?',
    'Bu pin en çok kaç Ω’luk dirençle 16 mA’i aşmadan kırmızı LED sürebilir?',
    'LED’i 3,3 V pinine bağlamakla GPIO17’ye bağlamak arasındaki fark nedir?',
    'try … finally kullanılmasaydı program durdurulunca ne olabilirdi?',
  ],
  answers: [
    'LED önce kendi 1,9 V’unu alır; dirence kalan gerilim 3,1 V’tan 1,4 V’a, yarıdan aşağı iner. Akımı bu kalan gerilim belirler.',
    'En küçük toplam direnç (3,3 − 1,9) / 0,016 ≈ 88 Ω’dur; 50 Ω’u pinin içindedir, dışarıda en az ≈ 38 Ω gerekir. Pay bırakmak için 100–220 Ω kullanılır.',
    '3,3 V pini hep açıktır; GPIO17 ise programla açılıp kapanır, ama yalnız 16 mA’e kadar akım verebilir.',
    'Pin son durumunda (ör. HIGH) çıkış olarak kalır; sonra oraya başka bir devre bağlanırsa kısa devre oluşabilir.',
  ],
  extend: [
    'İkinci LED’i GPIO27’ye bağla ve iki LED’i dönüşümlü yak.',
    'GPIO.PWM(LED, 100) ile LED’i yavaşça parlatıp söndüren bir “nefes alan ışık” yap.',
    'Aynı işi gpiozero kütüphanesinin LED(17).blink() komutuyla iki satırda yaz.',
  ],
};

LABS['Pi buton (gpiozero)'] = {
  aim: 'gpiozero kütüphanesinin Button ve LED nesneleriyle GPIO2’deki butonu okuyup GPIO17’deki LED’i yakmak; pull-up direncinin pini boşta 3,3 V’ta tuttuğunu ölçmek.',
  theory: [
    'gpiozero, pinleri nesne olarak kullanır: buton = Button(2), led = LED(17). led.on() ve led.off() pin gerilimini kendisi ayarlar.',
    'Button(2) iç pull-up direncini açar. Buton boşta: pin 3,3 V; basılı: pin GND’ye bağlanır, 0 V okunur ve is_pressed True olur.',
    'Döngü 20 ms’de bir dönüp butona bakar (yoklama). 20 ms insan için fark edilmez.',
    'Yeşil LED akımı I = (3,3 − 2,2) / (220 + 50) ≈ 4,1 mA. Simülasyon ≈ 4,4 mA verir (≈ %7 fazla): 2,2 V 20 mA’deki değerdir, 4 mA’de yeşil LED ≈ 2,12 V’ta kalır.',
    'Gerçek Raspberry Pi’de GPIO2 ve GPIO3’e kart üzerinde 1,8 kΩ’luk pull-up dirençleri lehimlidir; basılıyken gerçek akım simülatördekinden büyük, ≈ 1,8 mA olur.',
  ],
  procedure: [
    'Projeyi aç, kartı seç ve Pinler tablosundan GPIO2’nin gerilimini buton boştayken oku.',
    'BTN1’e basılı tut; GPIO2’nin 0 V’a indiğini, GPIO17’nin yükseldiğini ve LED1’in yandığını gör.',
    'LED1’in akım ve gerilimini kaydet; akımı bir de ölçtüğün LED gerilimiyle hesapla.',
    'BTN1’e çift tıklayıp basılı durumda kilitle, sonra çözerek LED’in izlediğini doğrula.',
    'Kodda sleep(0.02) değerini sleep(1) yap: LED’in butona neden geç tepki verdiğini gözle.',
    'while döngüsü yerine buton.when_pressed = led.on ve buton.when_released = led.off yazıp sonuna pause() ekle; aynı davranışı elde et.',
  ],
  expected: [
    HEAD,
    ['GPIO2 gerilimi (buton boşta)', volt(3.3), '3,30 V'],
    ['GPIO2 (buton basılı)', '0 V', '0 V'],
    ['LED akımı (buton basılı)', mA(ledI(3.3, 'green', PI), 2), '4,37 mA'],
    ['GPIO17 gerilimi (buton basılı)', volt(3.3 - 50 * ledI(3.3, 'green', PI)), '3,08 V'],
  ],
  errors: [
    'Butonu GND yerine 3,3 V’a bağlamak → pin her durumda 3,3 V okur, LED hiç yanmaz → butonun öbür ucunu GND’ye al ya da Button(2, pull_up=False) ile dış pull-down kullan.',
    'Butonu GND yerine 5 V’a bağlamak → basınca pin 5 V görür; simülatör buna izin verir ama gerçekte GPIO ve kart bozulur → girişlere hiçbir zaman 3,3 V’tan fazlasını verme.',
    'Fiziksel pin 2’yi GPIO2 sanmak → fiziksel 2 numaralı pin 5 V beslemedir → pin haritasından GPIO2’nin fiziksel 3. pin olduğunu kontrol et.',
    'sleep satırını silmek → program çalışır ama işlemci boşuna %100 yüklenir → kısa bir bekleme bırak ya da olayları (when_pressed) kullan.',
  ],
  questions: [
    'is_pressed, pin LOW iken neden True döner?',
    'Kırmızı LED kullansan akım artar mı, azalır mı?',
    'Butona 10 ms basılırsa bu program her zaman fark eder mi?',
    'Yeşil LED’de hesapla ölçüm arasındaki %7’lik fark, 9 V’luk devrede neden %1’in altında kalıyor?',
  ],
  answers: [
    'Button sınıfı pull-up ile çalıştığını bilir ve sonucu ters çevirir; böylece kod “basıldı mı?” sorusuna doğrudan cevap verir.',
    'Artar: kırmızının ileri gerilimi 1,9 V’tur, dirence 1,1 yerine 1,4 V kalır; akım ≈ 5,2 mA olur.',
    'Hayır. Döngü 20 ms’de bir bakar; 10 ms’lik basış iki bakış arasına düşebilir. when_pressed ile kenar yakalamak daha güvenlidir.',
    'LED geriliminin 0,08 V’luk sapması, dirence kalan 1,1 V’un %7’sidir. 9 V’luk devrede dirence 6,8 V kalır; üstelik akım 14 mA civarında olduğundan LED 2,2 V’a çok yakın çalışır.',
  ],
  extend: [
    'led.toggle() kullanarak butonu aç/kapat anahtarına çevir.',
    'İkinci butonla LED’i yanıp söndüren (led.blink) bir kip ekle.',
    'Butona basılınca GPIO18’deki buzzer’ı da çalan bir kapı zili yap.',
  ],
};

LABS['Pico Blink'] = {
  aim: 'Raspberry Pi Pico’yu MicroPython ile programlayıp kart üstü LED’i ve GP15’teki harici LED’i birlikte yakıp söndürmek; toggle() ile periyot ilişkisini ve LED akımını ölçmek.',
  theory: [
    'Pico bir mikrodenetleyici kartıdır; içinde işletim sistemi yoktur, yüklenen Python (MicroPython) programı doğrudan donanımı sürer.',
    'Pin("LED", Pin.OUT) kart üstündeki LED’i, Pin(15, Pin.OUT) GP15 bacağını çıkış yapar.',
    'toggle() pinin durumunu tersine çevirir: HIGH ise LOW, LOW ise HIGH. Tam bir yanıp sönme için iki toggle gerekir, bu yüzden periyot 2 · 0,5 = 1 s’dir.',
    'LED akımı I = (3,3 − 2,2) / (220 + 50) ≈ 4,1 mA. Yeşil LED 4 mA’de 2,2 V değil ≈ 2,12 V ister; bu yüzden ölçüm ≈ %7 daha yüksek, 4,37 mA çıkar.',
    'Pico’nun pinleri 3,3 V’tur ve pin başına en çok ≈ 12 mA için tasarlanmıştır.',
  ],
  procedure: [
    'Projeyi aç; kart üstü LED ile LED1’in aynı anda yanıp söndüğünü gör.',
    'LED yanarken LED1’in akımını ve GP15’in gerilimini kaydet.',
    'Canlı Ölçümler’de GP15 kanalını seçip periyodu ve frekansı oku.',
    'time.sleep(0.5) değerini 0.1 yap, yeni periyodu önce hesapla sonra ölç.',
    'Döngüden önce led.on() satırını ekle: iki LED artık sırayla (zıt) yanar. Nedenini açıkla.',
    'R1’i 100 Ω yap ve akımın 12 mA sınırının altında kaldığını kontrol et.',
  ],
  expected: [
    HEAD,
    ['LED akımı', mA(ledI(3.3, 'green', PI), 2), '4,37 mA'],
    ['GP15 gerilimi (HIGH)', volt(3.3 - 50 * ledI(3.3, 'green', PI)), '3,08 V'],
    ['Yanıp sönme periyodu', sec(2 * 0.5), '1,00 s'],
    ['Periyot (sleep 0.1)', '200 ms', '200 ms'],
  ],
  errors: [
    'LED’i GP15 yerine fiziksel 15. pine takmak → harici LED yanmaz, kart LED’i yanar → GP15 karttaki 20. fiziksel pindir; baskıdaki GP yazısına bak.',
    'led.toggle() yerine led.toggle yazmak → hata iletisi çıkmaz ama LED1 hiç yanmaz → komutun çalışması için parantezleri ekle.',
    'LED’in katodunu GND olmayan bir pine bağlamak → akım dönecek yol bulamaz → Pico’nun GND bacaklarından birini − raya bağla.',
  ],
  questions: [
    'Bir yanıp sönmede LED kaç saniye yanık kalır? Doluluk oranı yüzde kaçtır?',
    'toggle() yerine on() ve off() kullanmanın üstünlüğü ne olabilir?',
    'Harici LED’i mavi yapsaydın akım yaklaşık kaç mA olurdu?',
    'Kart 1000 mAh’lik bir pille beslense, yalnız LED1’in ortalama akımı pili kaç günde bitirirdi?',
  ],
  answers: [
    '0,5 s yanık, 0,5 s sönük: doluluk %50.',
    'Durum açıkça yazılır; program ortasında nereden başlarsa başlasın LED’in yanık mı sönük mü olacağı bellidir, iki LED’in eşliği kaymaz.',
    '(3,3 − 3,0) / 270 ≈ 1,1 mA hesaplanır; LED az akımda daha düşük gerilim istediğinden gerçekte ≈ 1,6 mA geçer. Sönük ama görünür.',
    'Ortalama 4,37 / 2 ≈ 2,2 mA: 1000 / 2,2 ≈ 455 saat ≈ 19 gün. Kartın kendi tüketimi bundan çok daha fazladır.',
  ],
  extend: [
    'sleep yerine time.ticks_ms() ile geçen süreyi karşılaştır; LED yanıp sönerken döngü başka işler de yapabilsin.',
    'GP14’e buton bağla (Pin.PULL_UP); basılıyken yanıp sönme hızlansın.',
    'GP15’i PWM yapıp LED’i yumuşakça açıp kapat.',
  ],
};

LABS['Pico potansiyometre'] = {
  aim: 'GP26’daki analog girişle potansiyometreyi 16 bitlik sayı olarak okumak ve aynı sayıyı doğrudan PWM doluluğuna yazarak LED’i kısmak; mavi LED’in 3,3 V’ta neden az akım çektiğini görmek.',
  theory: [
    'Potansiyometre 3,3 V’u böler: konum %40’ta orta uç 0,40 · 3,3 = 1,32 V verir.',
    'read_u16() sonucu 0–65535 arasında verir: 1,32 / 3,3 · 65535 = 26214. Dönüştürücü gerçekte 12 bittir; sayı 16 bite genişletilir.',
    'led.duty_u16(deger) aynı ölçeği kullanır; bu yüzden map gibi bir çevirme gerekmez. Doluluk = deger / 65535.',
    'LED yanıkken beklenen akım (3,3 − 3,0) / (220 + 50) ≈ 1,1 mA’dir. Simülasyon 1,6 mA gösterir: fark ≈ %44’tür.',
    'Farkın nedeni 3,0 V’un 20 mA’deki değer olmasıdır. Mavi LED 1,6 mA’de ≈ 2,87 V ister; dirence 0,30 yerine 0,43 V kalır. Besleme LED gerilimine çok yakınken sabit gerilim varsayımı kötü sonuç verir.',
  ],
  procedure: [
    'Projeyi aç, seri portta “ADC: … Gerilim: … V” satırlarını izle.',
    'POT1’in konumunu %0, %25, %40, %75, %100 yap; ADC sayısını ve gerilimi kaydedip 65535 ile oranını hesapla.',
    'Kartı seç ve GP15’in “PWM %” değerinin potansiyometre konumuyla aynı olduğunu doğrula.',
    'Konumu %100 yap; LED1’in akımını ve gerilimini oku. Akımı bu gerçek LED gerilimiyle yeniden hesapla.',
    'LED1’i kırmızı yap ve %100’de akımı yeniden ölç; hesapla farkı şimdi yüzde kaç?',
    'led.freq(1000) değerini 5 yap ve kısmanın neden yanıp sönmeye dönüştüğünü açıkla.',
  ],
  expected: [
    HEAD,
    ['GP26 gerilimi (konum %40)', volt(3.3 * 0.4), '1,32 V'],
    ['read_u16 değeri (konum %40)', n(0.4 * 65535, 0), '26214'],
    ['GP15 PWM doluluğu (konum %40)', pct(0.4), '%40'],
    ['LED’in ortalama akımı (konum %100)', mA(ledI(3.3, 'blue', PI), 2), '1,60 mA'],
  ],
  errors: [
    'Potansiyometrenin ucunu VBUS’a (5 V) bağlamak → orta uç 3,3 V’u aşar, gerçekte ADC girişi bozulur → uçları 3V3 ve GND’ye bağla.',
    'ADC(15) yazmak → bu bacakta analog giriş yoktur, program hata verir → yalnız GP26, GP27 ve GP28 analogdur.',
    'duty_u16’ya 0–255 arasında sayı vermek → LED neredeyse hiç yanmaz (en çok %0,4 doluluk) → 16 bitlik ölçek kullan.',
    'Mavi LED’in Arduino’daki kadar parlak olmasını beklemek → sönük kalır → 3,3 V’ta kırmızı ya da sarı LED seç veya direnci azalt.',
  ],
  questions: [
    'ADC: 49151 okunursa gerilim kaç volttur?',
    '12 bitlik dönüştürücüde bir adım kaç mV’tur? Arduino Uno’nun 10 bitlik dönüştürücüsünde kaç mV?',
    'Potansiyometre %40’ta iken LED’in ortalama akımı kaç mA ölçülür? (LED yanıkken 1,6 mA)',
    'Besleme yalnız %5 düşüp 3,135 V olsa mavi LED’in akımı neden %5’ten çok daha fazla azalır?',
  ],
  answers: [
    '49151 / 65535 · 3,3 ≈ 2,475 V.',
    'Pico: 3,3 V / 4096 ≈ 0,81 mV. Uno: 5 V / 1024 ≈ 4,9 mV. Pico altı kat ince ayırır.',
    '0,40 · 1,6 ≈ 0,64 mA.',
    'Azalan 0,165 V’un tamamına yakını dirençten eksilir; dirence kalan 0,43 V yaklaşık 0,3 V’a iner. Akım ≈ 1,6 mA’den ≈ 1,1 mA’e, yani %30’dan fazla azalır.',
  ],
  extend: [
    'Parlaklığı göze eşit adımlı göstermek için duty_u16(deger * deger // 65535) dene.',
    'GP26 yerine LDR bölücüsü bağlayarak otomatik parlaklık ayarı yap.',
    'Kart sıcaklığını ADC(4) ile okuyup potansiyometre değeriyle birlikte yazdır.',
  ],
};

LABS['Pico servo'] = {
  aim: 'Pico’nun 50 Hz’lik PWM çıkışıyla servo motoru 0–180° arasında 10°’lik adımlarla döndürmek; darbe süresi ile açı arasındaki bağıntıyı ve servonun akımını ölçmek.',
  safety: ['Servo 5 V’u VBUS’tan alır. Zorlanan küçük bir servo gerçekte birkaç yüz mA çekebilir; birden çok servoyu bilgisayarın USB’sinden besleme, ayrı 5 V kaynak kullan ve GND’leri birleştir.'],
  theory: [
    'Servo, darbe genişliğine göre açı alan bir motordur. Saniyede 50 kez (her 20 ms’de bir) bir darbe bekler.',
    'Bu programda 0,5 ms darbe 0°, 2,5 ms darbe 180° demektir: darbe = 0,5 + açı / 180 · 2,0 ms. 90° için 1,5 ms.',
    'PWM doluluğu = darbe / 20 ms. 90°’de 1,5 / 20 = %7,5. duty_u16 için sayı 0,075 · 65535 ≈ 4915’tir.',
    'Döngü 0’dan 180’e 19, geri 19 adım atar ve her adımda 50 ms bekler: bir gidiş-dönüş 38 · 0,05 = 1,9 s.',
    'Simülatörün servo modeli dönerken ≈ 160 mA, beklerken ≈ 8 mA çeker; saniyede en çok 600° döner, yani 10°’yi ≈ 17 ms’de alır. Gerçek servoda bu değerler modele ve yüke göre değişir.',
  ],
  design: [
    ['Açı', 'Darbe', 'Doluluk'],
    ['0°', '0,5 ms', pct(0.5 / 20, 1)],
    ['90°', '1,5 ms', pct(1.5 / 20, 1)],
    ['180°', '2,5 ms', pct(2.5 / 20, 1)],
  ],
  procedure: [
    'Projeyi aç, servo kolunun iki uç arasında gidip geldiğini izle.',
    'Osiloskop ekle, sinyal ucunu GP15’e, öbürünü GND’ye bağla. Darbeler arası süreyi (20 ms) ve darbenin genişliğinin kolla birlikte değiştiğini gör.',
    'Simülasyon hızını 0,1× yap ve SV1’in akımının adım sırasında yükselip beklerken düştüğünü oku.',
    'Bir gidiş-dönüşün süresini ölç ve 38 · 0,05 s ile karşılaştır.',
    'Döngünün yerine yalnız aci_yaz(90) yaz: kol ortada durmalı. GP15’in “PWM %” değerini kaydet.',
    'time.sleep(0.05) değerini 0.01 yap: kol neden artık tam 180°’ye ulaşamadan geri dönüyor?',
  ],
  expected: [
    HEAD,
    ['90° için PWM doluluğu', pct(1.5 / 20, 1), '%7,5'],
    ['Bir gidiş-dönüşün süresi', sec(38 * 0.05), '1,90 s'],
    ['Ulaşılan en büyük açı', '180°', '180°'],
    ['Servo akımı (dönerken)', '160 mA', '160 mA'],
    ['Servo akımı (beklerken)', '8 mA', '8 mA'],
  ],
  errors: [
    'Servonun artı ucunu 3V3’e bağlamak → servo zayıf ve titrek döner, Pico’nun 3,3 V regülatörü zorlanır → artı ucu VBUS’a (5 V) bağla.',
    'Servo ayrı kaynaktan beslenirken GND’leri birleştirmemek → sinyalin ortak referansı olmaz, kol rasgele davranır → iki kaynağın eksilerini birleştir.',
    'servo.freq(1000) yazmak → darbeler 1 ms’den uzun olamaz, servo komutu anlamaz ve 0°’de kalır → servo için 50 Hz kullan.',
    'Sinyal ile artı kablosunu karıştırmak → servo hiç kıpırdamaz → sarı/turuncu sinyal, kırmızı +, kahverengi/siyah GND.',
  ],
  questions: [
    '45° için darbe kaç ms, doluluk yüzde kaç olmalı?',
    'Servonun 0°’den 180°’ye tek adımda dönmesi en az kaç saniye sürer? (600 °/s)',
    'Bekleme 10 ms olunca kol neden geride kalıyor?',
    'Bu programda servonun ortalama akımı yaklaşık kaç mA’dir?',
    'Darbe gerilimi 3,3 V iken servo 5 V’la çalışıyor. Sinyal neden yine de anlaşılıyor?',
  ],
  answers: [
    '0,5 + 45 / 180 · 2 = 1,0 ms; 1,0 / 20 = %5.',
    '180 / 600 = 0,3 s.',
    '10 ms’de servo en çok 6° döner ama hedef 10° ilerler; fark her adımda birikir ve hedef geri dönerken kol uca varamamış olur.',
    'Her 50 ms’lik adımın ≈ 17 ms’sinde 160 mA, kalanında 8 mA: (17 · 160 + 33 · 8) / 50 ≈ 60 mA.',
    'Servonun içindeki devre yalnız darbenin “yüksek” olup olmadığına ve süresine bakar; 3,3 V çoğu servoda yüksek sayılmaya yeter.',
  ],
  extend: [
    'GP26’ya potansiyometre bağla ve servonun açısını elle ayarla.',
    'Butona basınca 90°, bırakınca 0° olan bir bariyer kolu yap.',
    'HC-SR04 ile mesafe ölçüp servoyu bir gösterge ibresi gibi kullan (0–100 cm → 0–180°).',
  ],
};

LABS['Pi mesafe uyarısı'] = {
  aim: 'HC-SR04 ultrasonik sensörle mesafeyi santimetre olarak okuyup 30 cm’den yakın engelde LED yakan bir uyarı sistemi kurmak; ses hızından mesafe hesabını ve eşik davranışını sınamak.',
  safety: ['HC-SR04’ün ECHO çıkışı 5 V’tur, Raspberry Pi girişi ise en çok 3,3 V kaldırır. Bu yüzden ECHO, GPIO24’e R2 (1 kΩ) ve R3 (2 kΩ) gerilim bölücüsü üzerinden gider; gerçek devrede de bu iki direnci atlama.'],
  theory: [
    'Sensör TRIG’e gelen kısa darbeyle insan kulağının duymadığı 40 kHz’lik bir ses yollar; ECHO pini, yankı dönene kadar HIGH kalır.',
    'Ses havada ≈ 343 m/s yol alır ve engele gidip döner: mesafe = süre · 343 / 2. 50 cm için ECHO ≈ 2,9 ms HIGH kalır.',
    'gpiozero’nun DistanceSensor nesnesi bu süreyi ölçüp metre olarak verir; kod 100 ile çarpıp cm yapar. max_distance=2 olduğundan 2 m’den uzak her engel 200 cm görünür.',
    'if cm < 30 satırı eşiktir: 29 cm’de LED yanar, 30 cm’de yanmaz. Program 0,3 s’de bir ölçer.',
    'LED akımı (3,3 − 1,9) / 270 ≈ 5,2 mA’dir; ölçüm ≈ %5 fazla (5,43 mA) çıkar, çünkü kırmızı LED 5 mA’de 1,9 V değil ≈ 1,83 V ister.',
  ],
  procedure: [
    'Projeyi aç, seri portta “Mesafe: 50 cm” yazısını gör; LED sönük olmalı.',
    'US1’i seç, mesafeyi 20 cm yap. Yazılan mesafeyi ve LED’in akımını kaydet.',
    'Mesafeyi 35’ten başlayıp 1’er cm azalt; LED’in tam olarak hangi değerde yandığını bul.',
    'Mesafeyi 300 cm yap ve programın kaç yazdığını not et. Kodda max_distance=4 yapıp yeniden dene.',
    'US1’e tıklayıp çektiği akımı oku.',
    'Kodu, 30–60 cm arasında LED yavaş yanıp sönecek, 30 cm’nin altında sürekli yanacak biçimde değiştir.',
  ],
  expected: [
    HEAD,
    ['Yazılan mesafe (engel 50 cm)', '50 cm', '50 cm'],
    ['Yazılan mesafe (engel 20 cm)', '20 cm', '20 cm'],
    ['LED akımı (engel 20 cm)', mA(ledI(3.3, 'red', PI), 2), '5,43 mA'],
    ['Sensörün akımı', '15 mA', '15 mA'],
    ['LED (engel 50 cm)', 'söner', 'söner'],
  ],
  errors: [
    'TRIG ile ECHO kablolarını karıştırmak → ölçüm yapılamaz, mesafe hep en büyük değerde kalır → TRIG GPIO23’e, ECHO GPIO24’e gitsin.',
    'Sensörü 3,3 V’tan beslemek → HC-SR04’ün çoğu türü kararsız okur ya da hiç okumaz → VCC’yi 5 V pinine bağla.',
    'ECHO’yu bölücüsüz bağlamak → ölçüm yine çalışır ama GPIO24’e 5 V gelir; simülatör uyarır, gerçekte pin bozulabilir → 1 kΩ seri, 2 kΩ GND’ye bölücüyü kullan.',
    'Yumuşak ya da eğik yüzeye ölçüm yapmak → yankı dönmez, mesafe olduğundan büyük çıkar → düz ve sert bir yüzeyi sensöre dik tut.',
  ],
  questions: [
    '30 cm’lik engel için ECHO darbesi kaç ms sürer?',
    '1 kΩ / 2 kΩ bölücü ECHO’nun 5 V’unu kaç volta indirir?',
    'Mesafe tam 30 cm civarında oynarsa LED titrer. Bunu nasıl önlersin?',
    'Hava sıcaklığı artınca ses hızlanır. Program sabit 343 m/s kullanırsa sıcak havada mesafeyi büyük mü, küçük mü yazar?',
  ],
  answers: [
    '2 · 0,30 / 343 ≈ 1,75 ms.',
    '5 · 2 / (1 + 2) ≈ 3,33 V; GPIO’nun 3,3 V sınırına uygundur.',
    'Histerezis eklenir: ör. 28 cm’nin altında yak, 32 cm’nin üstünde söndür, arada durumu koru.',
    'Ses daha hızlı döndüğü için süre kısalır; program bunu daha kısa yol sanır ve mesafeyi biraz küçük yazar.',
  ],
  extend: [
    'GPIO18’e buzzer ekle; engel yaklaştıkça daha sık ötsün (park sensörü).',
    'Üç LED’le yeşil (60 cm üstü), sarı (30–60 cm), kırmızı (30 cm altı) gösterge yap.',
    'Son beş ölçümün ortalamasını alarak ani sıçramaları süz.',
  ],
};

// ================================================================ Temel (devamı)

LABS['Gerilim bölücü (voltmetreyle)'] = {
  aim: '9 V’u 2,2 kΩ ve 1 kΩ dirençlerle bölüp ≈ 2,8 V elde etmek; bölücü formülünü voltmetreyle doğrulamak ve çıkışa yük bağlanınca gerilimin neden düştüğünü ölçmek.',
  theory: [
    'Seri iki dirençte akım aynıdır: I = V / (R1 + R2). Her direnç bu akımla orantılı gerilim alır.',
    'Bölücü formülü: V_çıkış = V · R2 / (R1 + R2) = 9 · 1 / 3,2 ≈ 2,81 V. Çıkış, R2’nin iki ucundan alınır.',
    'Yük bağlanırsa R2’ye paralel girer. 1 kΩ yükle alt kol 1 kΩ ∥ 1 kΩ = 0,5 kΩ olur ve çıkış düşer. Buna yükleme etkisi denir.',
    'Voltmetrenin iç direnci 10 MΩ’dur; 1 kΩ’un yanında çok büyük olduğundan ölçümü neredeyse hiç bozmaz.',
    'Kural: yükün direnci R2’nin en az 10 katı ise çıkıştaki düşüş küçük kalır.',
  ],
  procedure: [
    'Projeyi aç; VM1’in gösterdiği çıkış gerilimini kaydet.',
    'R1’e tıkla ve gerilimini oku; VM1 ile topla, 9 V’u bulmalısın.',
    'R1’in akımını kaydet ve 9 V / 3,2 kΩ ile karşılaştır.',
    'R2’ye paralel 1 kΩ’luk bir yük direnci ekle (iki ucunu R2’nin iki ucuna bağla). Yeni çıkışı yaz.',
    'Yük direncini 10 kΩ, sonra 100 kΩ yap; çıkışın yüksüz değere nasıl yaklaştığını tabloya geçir.',
    'Yükü sil. R1 ile R2’yi öyle seç ki çıkış 5 V olsun ve bölücü 1 mA’den az çeksin; ölçerek doğrula.',
  ],
  expected: [
    HEAD,
    ['R2 gerilimi (çıkış)', volt(9 / 3.2), '2,81 V'],
    ['R1 gerilimi', volt((9 * 2.2) / 3.2), '6,19 V'],
    ['Bölücünün akımı', mA(9 / 3200, 2), '2,81 mA'],
    ['Çıkış (R2’ye paralel 1 kΩ yük)', volt((9 * 0.5) / 2.7), '1,67 V'],
  ],
  errors: [
    'Voltmetreyi R1’in uçlarına bağlamak → 2,81 yerine 6,19 V okunur → çıkış, eksi hat ile iki direncin ortası arasındadır.',
    'R1 ile R2’nin yerini değiştirmek → çıkış 9 · 2,2 / 3,2 ≈ 6,19 V olur → çıkışın alındığı direncin formülde paya yazıldığını kontrol et.',
    'Bölücüyü motor ya da ampul beslemek için kullanmak → çıkış neredeyse 0’a iner, yük çalışmaz → güç için regülatör kullan; bölücü yalnız ölçüm ve sinyal içindir.',
  ],
  questions: [
    'R1 ve R2’nin ikisini de 10 katına çıkarırsan (22 kΩ ve 10 kΩ) çıkış değişir mi? Ne değişir?',
    '10 kΩ yük bağlanınca çıkış kaç volt olur?',
    '5 V’luk bir sinyali 3,3 V’a indirmek için R2 = 2 kΩ ise R1 kaç kΩ olmalı?',
    'Bölücü dirençlerini neden 1 Ω ve 2,2 Ω seçmiyoruz?',
  ],
  answers: [
    'Çıkış aynı kalır, çünkü oran aynıdır. Akım onda bire, 0,28 mA’e iner; ama bölücü yüke karşı on kat hassaslaşır.',
    'Alt kol 1 kΩ ∥ 10 kΩ ≈ 909 Ω: 9 · 909 / 3109 ≈ 2,63 V. Yüksüz değere göre ≈ %6 düşüş.',
    '5 · 2 / (R1 + 2) = 3,3 → R1 ≈ 1,03 kΩ; 1 kΩ seçilir ve çıkış 3,33 V olur.',
    'Akım 9 / 3,2 ≈ 2,8 A olurdu: 25 W ısı üretir, dirençleri yakar ve pili hemen bitirir.',
  ],
  extend: [
    'R2 yerine 10 kΩ potansiyometre koyup çıkışın ayar aralığını hesapla ve ölç.',
    'R2 yerine LDR koy: ışık değiştikçe çıkışın nasıl değiştiğini gözle; bu bir ışık sensörüdür.',
    'Çıkışa bir op-amp gerilim izleyici ekleyip aynı 1 kΩ yükte gerilimin artık düşmediğini göster.',
  ],
};

LABS['Merdiven otomatiği (iki komütatör)'] = {
  aim: 'İki komütatörle (iki konumlu anahtar) aynı lambayı merdivenin hem altından hem üstünden açıp kapatmak; dört anahtar konumunu denedikten sonra doğruluk tablosunu çıkarmak.',
  safety: ['Bu deney 9 V’ta yapılır. Evdeki merdiven lambasında aynı bağlantı 230 V taşır; şebeke tesisatına yalnız yetkili elektrikçi dokunur.'],
  theory: [
    'Komütatörün üç ucu vardır: ortak uç (COM) ya A’ya ya B’ye bağlanır, hiçbir zaman ikisine birden bağlanmaz.',
    'S1’in A’sı S2’nin A’sına, B’si B’sine gider; bu iki kabloya köprü telleri denir.',
    'İki anahtar aynı konumdaysa (A–A ya da B–B) yol tamamlanır ve lamba yanar. Farklı konumdaysa yol köprülerden birinde kopar.',
    'Hangi anahtar çevrilirse çevrilsin durum tersine döner: yanıyorsa söner, sönükse yanar. Mantıkta bu, “eşitse 1” (ÖZEL VEYA DEĞİL) kapısıdır.',
    'Yol kapalıyken akım 9 V / 30 Ω = 300 mA, lambanın gücü 9 · 0,3 = 2,7 W’tır.',
  ],
  procedure: [
    'Projeyi aç; S1 ve S2’nin A konumunda olduğunu ve lambanın yandığını gör.',
    'L1’in akımını ve gücünü kaydet.',
    'S1’e çift tıklayıp B’ye al: lamba söner. Akımı kaydet; S2’nin A köprüsünde gerilim var mı, voltmetreyle bak.',
    'S2’yi de B’ye al: lamba yeniden yanar. Akımın hangi renkli köprü telinden geçtiğini yaz.',
    'Dört konumun hepsini (A–A, A–B, B–A, B–B) tablo hâlinde yaz ve lambanın durumunu işaretle.',
    'Sarı köprü telini sil ve dört konumu yeniden dene: hangi konum artık çalışmıyor?',
  ],
  expected: [
    HEAD,
    ['Ampul akımı (A–A)', mA(9 / 30, 0), '300 mA'],
    ['Ampul gücü (A–A)', watt(81 / 30), '2,70 W'],
    ['Ampul akımı (A–B)', mA(0, 0), '0 mA'],
    ['Ampul akımı (B–B)', mA(9 / 30, 0), '300 mA'],
    ['B–A konumunda lamba', 'söner', 'söner'],
  ],
  errors: [
    'Köprü tellerini çapraz bağlamak (A–B ve B–A) → lamba farklı konumlarda yanar, aynı konumlarda söner; sistem yine çalışır → etiketlerle uyum istiyorsan telleri düzelt.',
    'Pil hattını COM yerine A ucuna bağlamak → S1 B’deyken lamba hiçbir durumda yanmaz → besleme ve lamba her zaman ortak uçlara gelir.',
    'İki sıradan anahtarı seri bağlamak → lamba yalnız ikisi de kapalıyken yanar, biri açıkken öbürü işe yaramaz → üç uçlu komütatör kullan.',
  ],
  questions: [
    'İki normal anahtarı paralel bağlamak neden merdiven lambası gibi çalışmaz?',
    'Lamba sönükken hangi telde gerilim vardır?',
    'Üçüncü bir yerden de kumanda etmek için ne gerekir?',
    'Lamba günde 10 kez 30’ar saniye yansa, sürekli açık kalmasına göre enerjinin yüzde kaçı harcanır?',
  ],
  answers: [
    'Paralelde biri kapalıyken lamba hep yanar; öbür anahtarla söndürülemez.',
    'S1’in seçtiği köprü teli pilin + ucuna bağlıdır ve 9 V’tadır; ama S2 öbür teli seçtiği için akım geçmez. Bu yüzden lamba sönükken de tesisat gerilimlidir.',
    'Araya, iki köprü telini düz ya da çapraz bağlayan bir ara (vaviyen) anahtar konur. Her çevrildiğinde yolu tersine döndürür.',
    '300 s / 86400 s ≈ %0,35. Merdiven aydınlatmasının otomatik söndürülmesi bu yüzden tasarruf sağlar.',
  ],
  extend: [
    'L1’e paralel ikinci bir lamba ekle; iki kat birden aydınlansın.',
    'Aynı mantığı iki butonla Arduino’ya yazdır: her basış lambanın durumunu değiştirsin.',
    'Köprü tellerinin arasına iki komütatör daha koy (ikisini birlikte çevirerek düz/çapraz bağlantı sağla) ve üç yerden kumandayı kur.',
  ],
};

LABS['Pilleri seri ve paralel bağlama'] = {
  aim: 'İki kalem pili önce seri, sonra paralel bağlayıp aynı 10 Ω ampuldeki gerilim, akım ve gücü karşılaştırmak; hangisinin gerilimi, hangisinin dayanma süresini artırdığını göstermek.',
  safety: ['Paralel bağlanan piller aynı tür ve aynı doluluk düzeyinde olmalıdır; yoksa dolu pil boş olana büyük akım basar ve ısınır. Lityum pilleri koruma devresi olmadan paralelleme.'],
  theory: [
    'Seri bağlamada pilin − ucu öbürünün + ucuna gider; gerilimler toplanır: 1,5 + 1,5 = 3 V.',
    'Paralel bağlamada + uçlar birlikte, − uçlar birlikte bağlanır; gerilim 1,5 V kalır, ama yükün akımını iki pil paylaşır.',
    'Her kalem pilin içinde ≈ 0,15 Ω’luk iç direnç vardır. Seride 0,30 Ω, paralelde 0,075 Ω olur.',
    'Seri: I = 3 / (10 + 0,3) ≈ 291 mA. Paralel: I = 1,5 / (10 + 0,075) ≈ 149 mA; her pil bunun yarısını, ≈ 74 mA verir.',
    'Güç gerilimin karesiyle değiştiğinden seri çiftin ampulü ≈ 4 kat parlaktır.',
  ],
  procedure: [
    'Projeyi aç, iki ampulün parlaklığını gözle karşılaştır.',
    'VM1 ve VM2’nin değerlerini, L1 ile L2’nin akım ve güçlerini kaydet; güçlerin oranını bul.',
    'V1 ile V2’nin, sonra V3 ile V4’ün akımlarını oku. Hangi çiftte pillerin akımı ampulünkine eşit, hangisinde yarısı?',
    'V4’ü sil: L2’nin parlaklığı neredeyse değişmez. V3’ün akımı ne oldu? Geri al.',
    'V2’yi sil: L1 söner. Seri bağlamada tek pilin çıkmasının neden her şeyi durdurduğunu yaz. Geri al.',
    'VM1’i yalnız V1’in uçlarına bağla: 1,5 V’tan biraz düşük bir değer okursun. Kaybolan gerilimi iç dirençle açıkla.',
  ],
  expected: [
    HEAD,
    ['Seri çiftin gerilimi (VM1)', volt((3 * 10) / 10.3), '2,91 V'],
    ['L1 akımı (seri çift)', mA(3 / 10.3, 0), '291 mA'],
    ['Paralel çiftin gerilimi (VM2)', volt((1.5 * 10) / 10.075), '1,49 V'],
    ['L2 akımı (paralel çift)', mA(1.5 / 10.075, 0), '149 mA'],
    ['V3’ün verdiği akım', mA(1.5 / 10.075 / 2), '74,4 mA'],
  ],
  errors: [
    'Paralel bağlarken pillerden birini ters çevirmek → iki pil birbirini kısa devre eder: 3 V / 0,3 Ω = 10 A; piller tehlikeli biçimde ısınır → + uçları birbirine, − uçları birbirine bağla.',
    'Seri bağlarken + ile +’yı birleştirmek → gerilimler birbirini götürür, ampul yanmaz → bir pilin −’sini öbürünün +’sına bağla.',
    'Yeni ve eski pili karıştırmak → seri çiftte zayıf pil erken biter ve ters dolmaya başlar → bütün pilleri aynı anda değiştir.',
  ],
  questions: [
    'Kumanda, saat ve el feneri gibi cihazlarda piller neden genellikle seri takılır?',
    'Her pil 2500 mAh ise iki ampul yaklaşık kaçar saat yanar?',
    'Seri çift aynı ampulde neden tam 4 kat değil ≈ 3,8 kat güç veriyor?',
    '6 V ve iki kat dayanma süresi için kaç kalem pil nasıl bağlanmalı?',
  ],
  answers: [
    'Elektronik devreler tek pilin 1,5 V’undan fazlasını ister; seri bağlama gerilimi yükseltir.',
    'Seri: aynı 291 mA her iki pilden geçer, 2500 / 291 ≈ 8,6 saat. Paralel: pil başına 74 mA, 2500 / 74 ≈ 34 saat. Paralel çift daha sönük ama dört kat uzun yanar.',
    'Seride iç direnç dört kat büyüktür ve daha çok gerilim kaybettirir: güçler 0,848 W ve 0,222 W, oran 3,8’dir.',
    '4 pil seri 6 V verir; bu dörtlüden bir tane daha paralel bağlanır: toplam 8 pil (4S2P).',
  ],
  extend: [
    'Pillerde “Gerçekçi boşalma” seçeneğini aç, simülasyonu hızlandırıp iki ampulün ne zaman söndüğünü karşılaştır.',
    'Üç pili seri bağlayıp bir beyaz LED’i dirençle besleyen el feneri devresini tasarla.',
    'İkinci ampulü 5 Ω yapıp paralel çiftin akım paylaşımının değişip değişmediğini ölç.',
  ],
};

LABS['Sigorta ve kısa devre'] = {
  aim: 'Ampullü bir devrede kısa devre oluşturup sigortanın yolu açtığını görmek; normal ve kısa devre akımlarını hesaplayıp sigorta değerinin nasıl seçildiğini öğrenmek.',
  safety: ['Kısa devreyi yalnız simülasyonda dene. Gerçekte pil, kablo ve anahtar saniyeler içinde yakacak kadar ısınabilir.'],
  theory: [
    'Kısa devre, akımın yükten geçmek yerine neredeyse dirençsiz bir yoldan dolaşmasıdır. BTN1 basılınca ampulün iki ucunu birleştirir.',
    'Normal akım: I = 9 / (1,5 + 0,05 + 30) ≈ 285 mA. 1,5 Ω pilin, 0,05 Ω sigortanın iç direncidir.',
    'Kısa devrede yalnız iç dirençler kalır: I = 9 / 1,55 ≈ 5,8 A; normalin 20 katı.',
    'Sigorta, anma değerinden (0,5 A) büyük akımda içindeki teli eriten ve devreyi açan parçadır. Bir kez atar, yenisi takılır.',
    'Isı akımın karesiyle artar (P = I² · R): akım 20 katına çıkınca aynı kablodaki ısı 400 katına çıkar.',
  ],
  design: [
    ['Büyüklük', 'Değer', 'Nasıl seçildi'],
    ['Normal akım', mA(9 / 31.55, 0), '9 / 31,55 Ω'],
    ['Sigorta', '0,5 A', 'Normal akımın ≈ 1,75 katı: boşuna atmaz'],
    ['Kısa devre akımı', `${n(9 / 1.55, 1)} A`, 'Sigorta değerinin çok üstünde: kesin atar'],
  ],
  procedure: [
    'Projeyi aç, F1 ve L1’e tıklayıp normal akımı ve pilin uç gerilimini kaydet.',
    'BTN1’e bas: sigorta atar ve ampul söner. Butonu bırakınca ampulün neden geri yanmadığını açıkla.',
    'F1’i seçip “Sigortayı değiştir” ile yenile; devrenin çalıştığını gör.',
    'Kısa devre akımını ölçebilmek için F1’in anma değerini 10 A yap ve BTN1’e yeniden bas. Akımı ve pilin uç gerilimini oku.',
    'Bu durumda pilin içinde ısıya dönen gücü hesapla: P = I² · 1,5 Ω. Ampulün 2,4 W’ıyla karşılaştır.',
    'Butonu bırak, sigortayı 0,25 A yap: bu kez kısa devre olmadan da atar. En uygun değeri gerekçesiyle yaz.',
  ],
  expected: [
    HEAD,
    ['Normal akım', mA(9 / 31.55, 0), '285 mA'],
    ['Pilin uç gerilimi (normal)', volt(9 - (1.5 * 9) / 31.55), '8,57 V'],
    ['Kısa devre akımı (sigorta 10 A)', `${n(9 / 1.55, 2)} A`, '5,78 A'],
    ['Pilin içinde ısıya dönen güç (kısa devrede)', watt((9 / 1.55) ** 2 * 1.5, 1), '50,1 W'],
    ['0,5 A’lik sigorta, buton basılınca', 'atar, akım 0', 'atar, akım 0'],
  ],
  errors: [
    'Sigortayı ampule paralel bağlamak → sigortanın kendisi kısa devre yapar ve hemen atar, ampul korumasız çalışır → sigorta her zaman kaynağın hemen çıkışında, seri durur.',
    'Atan sigortanın yerine daha büyüğünü (10 A) ya da tel koymak → arızada sigorta atmaz, kablo ve pil yanar → önce arızayı bul, sonra aynı değerde sigorta tak.',
    'Sigortayı normal akıma çok yakın ya da altında seçmek (0,25 A) → devre çalışırken durup dururken atar → normal akımın 1,5–2 katını seç.',
  ],
  questions: [
    'Kısa devrede pilin uç gerilimi neden 9 V’tan ≈ 0,3 V’a düşer?',
    'Kısa devrede ampul zarar görür mü?',
    'Pilin iç direnci 0,1 Ω olsaydı (ör. büyük bir akü) kısa devre akımı kaç amper olurdu?',
    'Aynı hatta ikinci bir 30 Ω ampul paralel takılırsa 0,5 A’lik sigorta dayanır mı?',
    'Evlerdeki otomatik sigortanın bu cam sigortadan farkı nedir?',
  ],
  answers: [
    '5,8 A pilin 1,5 Ω’luk iç direncinde ≈ 8,7 V düşürür; dışarıya yalnız kabloların ve sigortanın küçük payı kalır.',
    'Hayır. Uçları birleştiği için üzerinde gerilim kalmaz, akım yanından geçer; ampul yalnızca söner. Tehlike pil ve kablodadır.',
    '9 / (0,1 + 0,05) = 60 A. Aküler bu yüzden kısa devrede çok daha tehlikelidir.',
    'Hayır. Akım 9 / (1,55 + 15) ≈ 0,54 A olur, 0,5 A’i aşar ve sigorta atar; 1 A’lik sigorta gerekir.',
    'Otomatik sigorta erimez, mekanik olarak açılır; arıza giderilince kolu kaldırılarak yeniden kurulur.',
  ],
  extend: [
    'İki ampulü ayrı kollara koyup her kola kendi sigortasını tak; bir koldaki kısa devrenin öbürünü söndürmediğini göster.',
    'Sigortaya paralel LED + 1 kΩ bağla: sigorta atınca yanan bir arıza göstergesi yap.',
    'Cam sigorta yerine resetlenebilir sigorta (PTC) koy; butonu bırakıp S1’i kapatıp açınca devrenin kendiliğinden düzelip düzelmediğini gözle.',
  ],
};

LABS['Kondansatörle yavaş sönen LED'] = {
  aim: 'Anahtar açıldıktan sonra LED’i 2200 µF kondansatörde biriken enerjiyle birkaç saniye daha yakmak; sönme süresini zaman sabiti R2 · C1 ile hesaplayıp ölçmek.',
  safety: ['C1 kutupludur; + ucu R1 tarafına gelmelidir. Gerilimi (16 V) beslemeden yüksek seçilmiştir.'],
  theory: [
    'Anahtar kapalıyken C1, R1 (100 Ω) üzerinden hızla dolar: τ = 100 Ω · 2200 µF = 0,22 s. LED de aynı anda R2 (1 kΩ) üzerinden yanar.',
    'Yerleşik durumda kondansatörden akım geçmez; LED akımı (9 − 2,05) / (100 + 1000) ≈ 6,3 mA, C1 gerilimi ≈ 8,4 V’tur.',
    'Anahtar açılınca pil devreden çıkar. LED’i artık C1 besler ve boşalma yolu R2 üzerindendir: τ = 1 kΩ · 2200 µF = 2,2 s.',
    'Bir τ sonra akım ilk değerinin %37’sine, 2τ’da %14’üne iner. LED ani değil, yavaşlayarak kararır.',
    'Depolanan enerji E = ½ · C · V² = 0,5 · 0,0022 · 8,36² ≈ 77 mJ’dür.',
  ],
  procedure: [
    'Projeyi aç, 2–3 s bekle; LED1’in akımını ve C1’in gerilimini kaydet.',
    'LED1’i seçip Canlı Ölçümler’de akımını çizdir. S1’e çift tıklayarak anahtarı aç ve eğriyi izle.',
    'Anahtarı açtığın simülasyon zamanını not et; 2,2 s sonra akımı oku ve ilk değere oranını bul.',
    'LED’in gözle seçilemeyecek kadar söndüğü anı (≈ 0,2 mA) belirleyip kaç τ geçtiğini hesapla.',
    'C1’i 4700 µF yap, deneyi tekrarla: aynı akıma inmek için geçen süre nasıl değişti?',
    'S1’i açıkken C1’in gerilimini 10 s sonra yeniden oku: neden 0’a değil ≈ 1,9 V’a yaklaşıyor?',
  ],
  expected: [
    HEAD,
    ['LED akımı (anahtar kapalı)', mA(ledI(9, 'yellow', 1100), 2), '6,37 mA'],
    ['C1 gerilimi (anahtar kapalı)', volt(9 - 100 * ledI(9, 'yellow', 1100)), '8,36 V'],
    ['LED akımı (açıldıktan 2,2 s sonra)', mA(ledI(9, 'yellow', 1100) * Math.exp(-1), 2), '2,33 mA'],
    ['Anahtar açılınca LED', 'yavaşça söner', 'yavaşça söner'],
  ],
  errors: [
    'Kondansatörü ters bağlamak → gerilim terslenir, C1 patlar ve değiştirilmesi gerekir → + ucunu R1–R2 düğümüne bağla.',
    'C1’i LED’in doğrudan uçlarına koymak → C1 yalnız ≈ 2 V’a dolar, enerji çok az olur ve LED hemen söner → kondansatörü R2’den önce, 8 V’luk düğüme bağla.',
    'R1’i kaldırmak → anahtar kapandığı anda boş kondansatör kısa devre gibidir, büyük bir akım darbesi geçer → küçük de olsa bir dolum direnci bırak.',
    'Seramik (100 nF) kondansatör kullanmak → LED anahtarla birlikte söner, gecikme görünmez → en az yüzlerce µF gerekir.',
  ],
  questions: [
    'Anahtar kapandığı ilk anda R1’den kaç mA geçer?',
    'LED neden C1 tam boşalmadan sönmüş gibi oluyor?',
    'Sönme süresini iki katına çıkarmak için C1’i mi, R2’yi mi değiştirmek LED’in parlaklığını korur?',
    'Depolanan 77 mJ’ün hepsi LED’e mi gidiyor?',
  ],
  answers: [
    'C1 boşken 9 V’un tamamı R1’dedir: 9 / 100 = 90 mA. 0,22 s’lik τ ile hızla azalır.',
    'LED ancak ≈ 1,8 V’un üstünde belirgin akım geçirir; C1 bu gerilime inince akım kesilir, kalan yük orada kalır.',
    'C1’i. R2 büyütülürse süre uzar ama LED akımı da yarıya iner; C1’i 4700 µF yapmak süreyi uzatırken ilk parlaklığı korur.',
    'Hayır. Akım R2 ile LED’den birlikte geçer; başlangıçta R2’de 6,3 V, LED’de 2 V vardır, enerjinin çoğu R2’de ısıya döner.',
  ],
  extend: [
    'Aynı devreyi araba kapısı lambası gibi kullan: anahtar yerine buton koyup bıraktıktan sonra yavaş sönmesini sağla.',
    'LED’i bir NPN transistörün kollektörüne al ve R2’yi 47 kΩ’luk baz direncine çevir: sönme süresi onlarca saniyeye çıkar.',
    'C1’e paralel 1 kΩ ekleyip sönme süresinin neden kısaldığını hesapla.',
  ],
};

// ================================================================ Breadboard (devamı)

LABS['Potansiyometreyle LED parlaklığı'] = {
  aim: 'Potansiyometreyi iki ucuyla ayarlı direnç (reosta) olarak kullanıp LED’in akımını 21 mA’den 1 mA’in altına kadar değiştirmek; 330 Ω’luk koruma direncinin neden kaldırılamayacağını göstermek.',
  theory: [
    'Potansiyometrenin bir ucu ile orta ucu arasındaki direnç, konumla 0’dan 10 kΩ’a kadar değişir. Üçüncü uç boşta kalırsa parça ayarlı dirence dönüşür.',
    'Akım I = (9 − 1,9) / (1,5 + 330 + R_pot). Konum %20’de R_pot = 2 kΩ ve I ≈ 3,0 mA.',
    'Konum %0’da potansiyometre 0 Ω’dur; akımı yalnız R1 sınırlar: ≈ 21 mA. R1 olmasaydı LED anında yanardı.',
    'Akım dirençle ters orantılı olduğundan parlaklık düğmenin ilk dörtte birinde hızla, sonrasında çok yavaş değişir.',
    'Düşük akımda LED’in ileri gerilimi 1,9 V’tan ≈ 1,75 V’a iner; bu yüzden %100 konumunda ölçüm hesaptan biraz büyüktür.',
  ],
  procedure: [
    'Projeyi aç, LED1’in akımını ve gerilimini kaydet (konum %20).',
    'POT1’in konumunu %0, %5, %10, %20, %50 ve %100 yap; her adımda akımı tabloya yaz.',
    'Akımı konuma göre çiz. Eğri doğru mu, yoksa kıvrımlı mı?',
    'POT1’in kendi gerilimini ve gücünü %5’te ve %50’de oku; nerede daha çok ısınıyor?',
    'POT1’in değerini 1 kΩ yapıp aynı ölçümleri tekrarla: ayar artık düğmenin tamamına daha dengeli yayılıyor mu?',
    'R1’i 1 Ω yapıp konumu %0’a getir: LED’in yandığını gör, sonra değerleri düzeltip LED’i değiştir.',
  ],
  expected: [
    HEAD,
    ['LED akımı (konum %0)', mA(ledI(9, 'red', 331.5)), '21,4 mA'],
    ['LED akımı (konum %20)', mA(ledI(9, 'red', 2331.5), 2), '3,09 mA'],
    ['LED akımı (konum %50)', mA(ledI(9, 'red', 5331.5), 2), '1,36 mA'],
    ['LED akımı (konum %100)', mA(ledI(9, 'red', 10331.5), 3), '0,704 mA'],
  ],
  errors: [
    'Potansiyometrenin iki dış ucunu kullanmak → direnç hep 10 kΩ kalır, düğme parlaklığı değiştirmez → bir dış uç ile orta ucu kullan.',
    'R1’i koymamak → düğme %0’a gelince LED yanar → sabit koruma direncini her zaman bırak.',
    'Üç bacağı da aynı sütuna takmak → direnç 0 olur, düğme etkisizdir → her bacak ayrı sütunda olmalı.',
    'Düğmenin ters çalışması (sağa çevirince kısılması) → yanlış dış uç kullanılmıştır → kabloyu öbür dış uca al.',
  ],
  questions: [
    'Konum %0’dan %10’a gelince akım 21,4 mA’den yaklaşık kaça iner?',
    'Koruma direnci 100 Ω olsaydı %0 konumunda LED yanar mıydı?',
    '%50 konumunda pilin verdiği gücün yaklaşık yüzde kaçı LED’e gider?',
    'Parlaklığı PWM ile ayarlamak bu yönteme göre ne sağlar?',
  ],
  answers: [
    'R_pot = 1 kΩ: 7,1 / 1331,5 ≈ 5,3 mA. Düğmenin ilk onda biri akımın dörtte üçünü götürür.',
    'Evet: 7,1 / 101,5 ≈ 70 mA olur ve 40 mA sınırını aşar. En az ≈ 180 Ω gerekir.',
    'LED ≈ 1,8 V · 1,36 mA ≈ 2,4 mW, toplam 9 · 1,36 ≈ 12 mW: ≈ %20. Gerisi dirençlerde ısıdır.',
    'LED’i tam akımda açıp kapattığı için dirençte enerji harcanmaz ve parlaklık düğmeyle daha düzgün değişir.',
  ],
  extend: [
    'Potansiyometreyi bölücü olarak (üç ucuyla) bir transistörün bazına bağlayıp LED’i oradan sür.',
    'POT1 yerine LDR koy: ortam karardıkça LED’in kısıldığını gör, sonra davranışı tersine çevirmeyi dene.',
    'İki farklı renkte LED’i aynı potansiyometreye zıt yönde bağlayıp biri parlarken öbürünü kıs.',
  ],
};

LABS['Diyotun iletim yönü (iki LED)'] = {
  aim: 'Biri doğru, biri ters takılmış iki 1N4007 diyotun akımı nasıl geçirip nasıl durdurduğunu yan yana görmek; iletimdeki diyotun gerilim düşümünü ve ters diyotun dayandığı gerilimi ölçmek.',
  theory: [
    'Diyot akımı tek yönde geçirir: anottan katoda. Gövdedeki bant katodu gösterir.',
    'Doğru yönde iletimdeyken üzerinde küçük bir gerilim düşer; 1N4007’de 13 mA’de ≈ 0,62 V’tur.',
    'İlk kol: (9 − 0,62 − 2,2) / (470 + 1,5) ≈ 13,1 mA. Yeşil LED yanar.',
    'İkinci kolda D2’nin katodu + tarafa bakar; diyot tıkamadadır, akım 0’dır ve LED2 sönük kalır.',
    'Akım yokken R2’de gerilim düşmez; pilin 9 V’unun büyük bölümü ters diyotun üzerinde görünür. 1N4007 ters yönde 1000 V’a kadar dayanır.',
  ],
  procedure: [
    'Projeyi aç; LED1’in yandığını, LED2’nin sönük olduğunu gör. D1 ve D2’nin bantlarının yönünü karşılaştır.',
    'D1, R1 ve LED1’in gerilimlerini oku, toplamlarının pil gerilimini verdiğini doğrula.',
    'D2’ye tıkla: akımının 0, üzerindeki ters gerilimin ise pil gerilimine yakın olduğunu kaydet. Ters bir LED de küçük bir pay alabilir.',
    'D2’yi seçip R ile iki kez döndür (180°): LED2 yanar. Akımını ölç ve LED1’inkinden neden biraz büyük olduğunu açıkla.',
    'D1’in modelini 1N5819 (Schottky) yap; D1’in gerilimini ve LED1’in akımını yeniden oku.',
    'Pilin iki kablosunu yer değiştir: kutuplar ters dönünce hangi LED yanıyor?',
  ],
  expected: [
    HEAD,
    ['LED1 akımı (D1 doğru yönde)', mA((9 - 0.62 - VF.green) / 471.5), '13,2 mA'],
    ['D1 gerilimi', volt(0.72 + 0.113 * Math.log10((9 - 0.62 - VF.green) / 471.5 / 0.1)), '0,62 V'],
    ['R1 gerilimi', volt((470 * (9 - 0.62 - VF.green)) / 471.5), '6,18 V'],
    ['LED2 akımı (D2 ters)', mA(0, 0), '0 mA'],
  ],
  errors: [
    'Bandı anot sanmak → D1 ters takılır, LED1 yanmaz → bant katottur ve akımın çıktığı − yöne bakar.',
    'LED doğruyken diyodun ters olduğunu görmemek → iki LED de sönük kalır → seri koldaki her diyot ve LED aynı yöne bakmalı.',
    'Diyodu direnç yerine kullanıp R1’i kaldırmak → diyot akımı sınırlamaz, LED yanar → 470 Ω yerinde kalmalı.',
  ],
  questions: [
    'Bu diyodu bir oyuncağın pil girişine seri koymak neyi önler? Bedeli nedir?',
    'D1 yerine Schottky (≈ 0,3 V) takılırsa LED1’in akımı yaklaşık kaç mA olur?',
    'LED de bir diyottur. O hâlde neden ters gerilime karşı 1N4007 kadar dayanıklı değildir?',
    'D1’in harcadığı güç kaç mW’tır?',
  ],
  answers: [
    'Pil ters takılınca akım geçmez, devre korunur. Bedeli yaklaşık 0,6–0,7 V’luk kayıptır; 3 V’luk bir cihazda bu ciddi bir paydır.',
    '(9 − 0,3 − 2,2) / 471,5 ≈ 13,8 mA; yalnız ≈ %5 artar.',
    'LED ışık vermek için ince bir yapıyla yapılır; ters dayanımı tipik olarak birkaç volttur. Doğrultma diyodu ise yüksek ters gerilim için tasarlanır.',
    '0,62 V · 13,2 mA ≈ 8 mW; diyot ısınmaz.',
  ],
  extend: [
    'Dört diyotla köprü kurup pilin yönü ne olursa olsun yanan bir LED yap.',
    'Pil yerine sinyal jeneratörü (5 V, 2 Hz sinüs) bağla: iki LED’in sırayla yanıp yanmadığını gör.',
    'D1’i silip yerine 5,1 V zener koyarak LED’in hangi besleme geriliminde yandığını araştır.',
  ],
};

LABS['Butonlarla VE / VEYA'] = {
  aim: 'Seri iki butonla VE, paralel iki butonla VEYA mantığını kurmak; iki LED’in doğruluk tablolarını deneyerek doldurmak ve yanma akımlarını hesapla karşılaştırmak.',
  theory: [
    'Mantık devrelerinde iki durum vardır: 1 (var, basılı, yanıyor) ve 0 (yok).',
    'VE: BTN1 ile BTN2 aynı yolda, art arda (seri). Yol ancak ikisi de basılınca tamamlanır: LED1 = BTN1 VE BTN2.',
    'VEYA: BTN3 ile BTN4 yan yana (paralel). Birine basmak yolu tamamlamaya yeter: LED2 = BTN3 VEYA BTN4.',
    'Yolda buton sayısı akımı değiştirmez; kapalı butonun direnci çok küçüktür. LED1 (sarı): (9 − 2,05) / 471,5 ≈ 14,7 mA; LED2 (mavi): (9 − 3) / 471,5 ≈ 12,7 mA.',
    'İki buton birden basılıyken LED2 daha parlak olmaz: akımı R2 belirler, butonlar yalnız yolu açıp kapatır.',
  ],
  design: [
    ['A  B', 'A VE B', 'A VEYA B'],
    ['0  0', '0', '0'],
    ['0  1', '0', '1'],
    ['1  0', '0', '1'],
    ['1  1', '1', '1'],
  ],
  procedure: [
    'Projeyi aç; hiçbir butona basılmazken iki LED’in de sönük olduğunu gör.',
    'BTN1’e çift tıklayıp kilitle, LED1’e bak; sonra BTN2’yi de kilitle. LED1 hangi durumda yandı? Akımını kaydet.',
    'BTN1’in kilidini çöz, yalnız BTN2 basılıyken dene ve VE tablosunu tamamla.',
    'Aynı işi BTN3 ve BTN4 ile yapıp VEYA tablosunu doldur. Tek ve çift basılıyken LED2’nin akımını karşılaştır.',
    'BTN2’nin yerine kablo koy: LED1 artık neye bağlı? Devrenin mantığını yaz.',
    'BTN1’e paralel üçüncü bir buton ekle: LED1 = (BTN1 VEYA yeni buton) VE BTN2 olduğunu göster.',
  ],
  expected: [
    HEAD,
    ['LED1 akımı (BTN1 ve BTN2 basılı)', mA(ledI(9, 'yellow', 471.5)), '14,8 mA'],
    ['LED1 akımı (yalnız BTN1 basılı)', mA(0, 0), '0 mA'],
    ['LED2 akımı (yalnız BTN3 basılı)', mA(ledI(9, 'blue', 471.5)), '12,8 mA'],
    ['LED2 akımı (BTN3 ve BTN4 basılı)', mA(ledI(9, 'blue', 471.5)), '12,8 mA'],
  ],
  errors: [
    'Butonu breadboard’da 90° döndürmek → içten bağlı bacaklar yola girer, buton basılmadan da kapalı görünür ve mantık bozulur → butonu orta boşluğu köprüleyecek yönde tak.',
    'BTN4’ün + kablosunu unutmak → LED2 yalnız BTN3 ile yanar, VEYA çalışmaz → iki butonun da birer ucu + rayda olmalı.',
    'BTN1–BTN2 arasındaki ortak sütunu tutturamamak → iki buton basılıyken de LED1 yanmaz → ikisinin aynı 7. sütunda buluştuğunu kontrol et.',
  ],
  questions: [
    'Mikrodalga fırın ancak kapak kapalıysa ve başlat’a basılırsa çalışır. Bu hangi mantıktır?',
    'Otobüste her koltukta “dur” düğmesi vardır. Bu hangi mantıktır ve butonlar nasıl bağlanır?',
    'Üç buton seri bağlanırsa doğruluk tablosunda kaç satır, bunların kaçında çıkış 1 olur?',
    'Dört butonun hepsi basılıyken pil toplam kaç mA verir?',
  ],
  answers: [
    'VE: iki koşul birlikte gerekir; kapak anahtarı ile başlatma yolu seridir.',
    'VEYA: herhangi biri yeterlidir; düğmeler paralel bağlanır.',
    '2³ = 8 satır; yalnız üçünün de 1 olduğu tek satırda çıkış 1’dir.',
    '14,7 + 12,7 ≈ 27,5 mA; iki kol birbirinden bağımsız çalışır.',
  ],
  extend: [
    'Aynı tabloları 74HC08 (VE) ve 74HC32 (VEYA) kapılarıyla kurup butonlu devreyle karşılaştır.',
    'Normalde kapalı bir anahtar kullanarak DEĞİL (basınca sönen) devresini yap.',
    'İki komütatörle ÖZEL VEYA (yalnız biri basılıysa yanan) devresini kur.',
  ],
};

LABS['Transistörlü evirici (DEĞİL kapısı)'] = {
  aim: 'Tek NPN transistörle DEĞİL kapısı kurmak: butona basılmazken yanan, basınca sönen LED. Transistörün kesim ve doyum durumlarında kollektör gerilimini ve baz akımını ölçmek.',
  theory: [
    'Evirici, girişin tersini verir: giriş 0 → çıkış 1, giriş 1 → çıkış 0. Çıkış burada Q1’in kollektörüdür.',
    'Buton boştayken R2 (100 kΩ) bazı − raya çeker; baz akımı 0’dır, transistör kesimdedir. Akım R3’ten LED koluna gider ve LED yanar.',
    'LED akımı bu durumda (9 − 2,2) / (1000 + 470 + 1,5) ≈ 4,6 mA, kollektör gerilimi 9 − 1 kΩ · 4,6 mA ≈ 4,4 V’tur.',
    'Butona basınca bazdan (9 − 0,7) / 10 kΩ ≈ 0,83 mA akar. β ≈ 250 ile 200 mA’e yetecek bu akım, R3’ün izin verdiği 9 mA’in çok üstündedir: transistör doyuma girer.',
    'Doyumda kollektör ≈ 0,04 V’a iner; LED’in yanması için gereken 2,2 V kalmaz ve LED söner. Akım LED yerine transistörden geçer.',
  ],
  procedure: [
    'Projeyi aç: butona basılmadan LED1’in yandığını gör, akımını kaydet.',
    'Q1’e tıkla; V_CE’yi ve durumunu oku. Voltmetrenin + ucunu kollektöre, − ucunu − raya bağlayıp doğrula.',
    'BTN1’e bas (ya da kilitle): LED söner. R3’ün akımını, R1’in akımını ve V_CE’yi yeniden kaydet.',
    'I_C / I_B oranını hesapla ve β = 250 ile karşılaştır; doyumun ne kadar güvenli olduğunu yaz.',
    'R1’i 1 MΩ yap ve butona bas: LED tamamen sönüyor mu? Transistörün durumu ne?',
    'R1’i geri al. İki durumda pilden çekilen akımı karşılaştır: LED sönükken mi, yanıkken mi daha çok akım çekiliyor?',
  ],
  expected: [
    HEAD,
    ['LED akımı (buton boşta)', mA(ledI(9, 'green', 1471.5), 2), '4,67 mA'],
    ['Q1 kollektör gerilimi (buton boşta)', volt(9 - 1001.5 * ledI(9, 'green', 1471.5)), '4,32 V'],
    ['Kollektör akımı (buton basılı)', mA(9 / 1001.5, 2), '8,94 mA'],
    ['Baz akımı (buton basılı)', mA((9 - 0.7) / 10000, 3), '0,827 mA'],
    ['LED akımı (buton basılı)', mA(0, 0), '0 mA'],
  ],
  errors: [
    'R3’ü unutup kollektörü doğrudan + raya bağlamak → LED hiç sönmez; butona basınca transistörden çok büyük akım geçip onu yakar → R3 hem LED’i besler hem akımı sınırlar.',
    'R2’yi atlamak → simülatörde fark görülmez, gerçekte boştaki baz parazit toplayıp LED’i titretebilir → bazı 100 kΩ ile − raya bağla.',
    'Transistörü ters takmak (C ile E yer değişmiş) → kazanç çok düşer, LED tam sönmeyebilir → düz yüzü sana bakarken BC547’de sıra C–B–E’dir.',
    'LED’i transistörle seri bağlamak → davranış tersine döner, basınca yanar → evirici için LED kolu kollektör ile − ray arasında olmalı.',
  ],
  questions: [
    'Buton basılı ve LED sönükken devre neden daha çok akım çeker?',
    'R1’i en çok kaç kΩ yapabilirsin ki transistör hâlâ doyumda kalsın?',
    'Bu iki eviriciyi arka arkaya bağlarsan çıkış girişe göre nasıl davranır?',
    'LED yanarken transistörün harcadığı güç kaç mW’tır? Doyumdayken kaç mW?',
  ],
  answers: [
    'Yanıkken pil 4,7 mA verir. Basılınca R3’ün bir ucu neredeyse 0 V’a iner; 9 mA R3’ten, 0,8 mA bazdan akar, toplam ≈ 9,8 mA olur.',
    'I_C ≈ 9 mA için I_B en az 9 / 250 = 0,036 mA olmalı: R1 = 8,3 / 0,036 mA ≈ 230 kΩ. Pay bırakmak için 10–47 kΩ seçilir.',
    'Girişle aynı olur: DEĞİL’in DEĞİL’i kendisidir. Böyle bir devre zayıf sinyali güçlendiren tampon olarak kullanılır.',
    'Yanarken I_C = 0 olduğundan 0 mW. Doyumda 0,04 V · 9 mA ≈ 0,4 mW, bazla birlikte ≈ 1 mW. Transistör iki durumda da ısınmaz.',
  ],
  extend: [
    'Q1’in bazına ikinci bir buton + 10 kΩ ekle: iki girişli VEYA DEĞİL (NOR) kapısı elde et.',
    'Buton yerine LDR bölücüsü koyup karanlıkta yanan bir gece lambası yap.',
    'İki eviriciyi çapraz bağlayıp iki butonla kurulan ve silinen bir bellek (SR mandalı) kur.',
  ],
};

LABS['DIP anahtarla RGB renk karıştırma'] = {
  aim: 'Tek gövdede kırmızı, yeşil ve mavi üç LED taşıyan RGB LED’i üç kollu DIP anahtarla açıp kapatarak renkleri karıştırmak; her rengin akımını ve toplam akımı ölçmek.',
  theory: [
    'RGB LED’in içinde üç ayrı LED vardır; katotları tek “ortak” bacakta birleşir. Her rengin kendi direnci olmalıdır.',
    'Göz, üç renkli ışığın toplamını tek renk olarak görür: kırmızı + yeşil = sarı, yeşil + mavi = camgöbeği, kırmızı + mavi = macenta, üçü birden ≈ beyaz.',
    'Dirençler aynı (470 Ω) olsa da ileri gerilimler farklıdır: kırmızı 1,9 V, yeşil 2,2 V, mavi 3 V. Akımlar ≈ 15,0 / 14,3 / 12,7 mA olur.',
    'Kollar paraleldir; toplam akım kolların toplamıdır ve ortak bacaktan geçer.',
    'Pilin 1,5 Ω’luk iç direnci yüzünden kol sayısı arttıkça uç gerilimi birkaç yüzde birlik volt düşer; öbür renkler fark edilmeyecek kadar kısılır.',
  ],
  procedure: [
    'Projeyi aç; 1. ve 3. kollar açıktır: RGB1’in rengini yaz (macenta).',
    'R1 ve R3’ün akımlarını, sonra RGB1’in toplam akımını kaydet.',
    'SW1’i seçip 2. kolu da aç: üç renk birden yanar. Yeşilin akımını ve yeni toplamı oku.',
    'Yedi farklı birleşimi sırayla dene ve oluşan renkleri tabloya yaz.',
    'Beyaz sana mavimsi ya da pembemsi geliyorsa tek bir direnci değiştirerek dengele (ör. R1’i 680 Ω yap) ve akımları kaydet.',
    'RGB1’in ortak bacağından − raya giden siyah kabloyu sil: üç renk neden birlikte söndü?',
  ],
  expected: [
    HEAD,
    ['Kırmızı akımı (R1)', mA((9 - (1.5 * 13.1) / 473 - VF.red) / 470), '15,0 mA'],
    ['Mavi akımı (R3)', mA((9 - (1.5 * 13.1) / 473 - VF.blue) / 470), '12,7 mA'],
    ['Yeşil akımı (R2, 2. kol açılınca)', mA((9 - (1.5 * 19.9) / 474.5 - VF.green) / 470), '14,4 mA'],
    ['Toplam akım (kırmızı + mavi)', mA(13.1 / 473), '27,8 mA'],
    ['Toplam akım (üç renk)', mA(19.9 / 474.5), '42,1 mA'],
  ],
  errors: [
    'Üç renge tek ortak direnç koymak → en düşük gerilimli kırmızı akımın hemen hepsini alır, mavi yanmaz → her renge ayrı direnç koy.',
    'Ortak anotlu RGB LED’i − raya bağlamak → hiçbir renk yanmaz → ortak anotluda ortak bacak + raya, dirençler anahtardan − raya gider.',
    'Ortak bacağı renk bacaklarından biriyle karıştırmak → bir renk ters kalır, yanlış renkler görünür → ortak bacak en uzun olandır; bu devrede 22. sütundadır.',
    'DIP anahtarı orta boşluğu köprülemeden takmak → karşılıklı uçlar kısa devre kalır, kollar etkisizdir → anahtarı boşluğun iki yanına oturt.',
  ],
  questions: [
    'Üç kolla kaç farklı durum elde edilir? Dördüncü kol neden işe yaramıyor?',
    'Sarı elde etmek için hangi kolları açarsın? Toplam akım yaklaşık kaç mA olur?',
    'Mavinin akımını da 15 mA yapmak için R3 kaç Ω olmalı?',
    'Telefon ekranı milyonlarca rengi üç renkle nasıl gösteriyor?',
  ],
  answers: [
    '2³ = 8 durum (biri tamamen sönük). RGB LED’de yalnız üç renk olduğundan dördüncü kola bir şey bağlı değildir.',
    '1 ve 2 (kırmızı + yeşil): 15,0 + 14,4 ≈ 29,4 mA.',
    '(8,95 − 3) / 0,015 ≈ 397 Ω; 390 Ω standart değeri kullanılır.',
    'Her pikselde üç alt piksel vardır ve parlaklıkları ayrı ayrı 256 basamakta ayarlanır: 256³ ≈ 16,7 milyon birleşim.',
  ],
  extend: [
    'DIP anahtarın yerine üç potansiyometre koyup ara renkleri üret.',
    'Üç rengi Arduino’nun PWM pinlerine bağla ve gökkuşağı geçişi yap.',
    'Üç butonla “renk tahmin” oyunu kur: bir arkadaşın rengi seçsin, sen kolları bul.',
  ],
};

// ================================================================ Arduino (devamı)

/** LDR direnci (Ω): 10 lükste 10 kΩ, ışık arttıkça lüks^−0,8 ile azalır */
const ldr = (lux) => 10000 * (lux / 10) ** -0.8;
/** 10 kΩ’luk NTC’nin direnci (Ω), B = 3950 */
const ntc = (tC) => 10000 * Math.exp(3950 * (1 / (tC + 273.15) - 1 / 298.15));

LABS['LED bar voltmetre (5 LED)'] = {
  aim: 'Potansiyometreden gelen 0–5 V’u ölçüp beş LED’lik bir çubukta ve seri portta göstermek; yuvarlama kuralının LED’lerin hangi gerilimde yanacağını nasıl belirlediğini bulmak.',
  theory: [
    'analogRead(A0) 0–5 V’u 0–1023 arasında sayıya çevirir; volt = ham · 5 / 1023 ile yeniden gerilime dönülür.',
    'adet = (int)(volt + 0.5) gerilimi en yakın tam sayıya yuvarlar: (int) küsuratı atar, 0,5 eklemek atmayı yuvarlamaya çevirir. 2,45 V → 2 LED, 2,55 V → 3 LED.',
    'for döngüsünde i < adet koşulu, ilk “adet” kadar LED’i yakar, kalanını söndürür. Böylece çubuk alttan dolar.',
    'Her LED’in kendi pini ve 220 Ω’u vardır. Yeşil (2,2 V) ≈ 11,4 mA, sarı (2,05 V) ≈ 12,0 mA, kırmızı (1,9 V) ≈ 12,7 mA çeker.',
    'Beş LED birden yanınca karttan ≈ 60 mA çekilir; Uno’nun ≈ 200 mA’lik toplam pin sınırının altındadır.',
  ],
  procedure: [
    'Projeyi aç; POT1 %60’tayken seri porttaki gerilimi ve yanan LED sayısını kaydet.',
    'POT1’i %0’dan %100’e 10’ar 10’ar artır; her konumda gerilimi ve LED sayısını tabloya yaz.',
    'Üçüncü LED’in tam olarak hangi gerilimde yandığını bul: konumu %48 ile %52 arasında 1’er artır.',
    'A0’a voltmetre bağla; seri porttaki sayı ile voltmetrenin farkını yüzde olarak hesapla.',
    'Konumu %100 yap ve beş LED’in akımlarını toplayıp kartın verdiği toplam pin akımını bul.',
    'Koddan + 0.5’i sil: LED’ler artık hangi gerilimlerde yanıyor? 5. LED ne zaman yanabiliyor?',
  ],
  expected: [
    HEAD,
    ['Seri porttaki gerilim (konum %60)', volt((Math.floor(0.6 * 1023) * 5) / 1023), '3,00 V'],
    ['Yanan LED sayısı (konum %60)', n(Math.floor(3 + 0.5), 0), '3'],
    ['Yeşil LED akımı (LED1)', mA(ledI(5, 'green', UNO)), '11,5 mA'],
    ['Sarı LED akımı (LED3)', mA(ledI(5, 'yellow', UNO)), '12,1 mA'],
    ['Beş LED’in toplam akımı (konum %100)', mA(2 * ledI(5, 'green', UNO) + 2 * ledI(5, 'yellow', UNO) + ledI(5, 'red', UNO)), '60,1 mA'],
  ],
  errors: [
    'ham * 5 / 1023 yazmak (5.0 yerine 5) → tam sayı bölmesi küsuratı atar, gerilim 0, 1, 2… diye atlar → en az bir sayıyı ondalıklı yaz.',
    'LED’leri ters pin sırasıyla bağlamak → çubuk üstten dolar → LEDLER dizisindeki sırayı değiştir, kabloya dokunma.',
    'digitalWrite’ın LOW dalını unutmak → gerilim düşünce LED’ler sönmez → her turda bütün LED’lere yaz.',
    'A0’a 5 V’tan büyük gerilim bağlamak → gerçek kartta giriş bozulur → daha büyük gerilim için önce gerilim bölücü kullan.',
  ],
  questions: [
    '4. LED hangi gerilimde yanmaya başlar?',
    'Bu göstergenin ayırma gücü kaç volttur? Seri porttaki değerinki kaç mV’tur?',
    'Aynı LED’lerle 0–10 V ölçmek için devrede ve kodda ne değişmeli?',
    'Beş LED birden yanarken 220 Ω dirençlerin her biri yaklaşık kaç mW ısınır?',
  ],
  answers: [
    '3,5 V’ta: 3,5 + 0,5 = 4,0 → adet 4 olur.',
    'LED’ler 1 V’luk adımlarla değişir; seri port 5 V / 1023 ≈ 4,9 mV’luk adımları gösterir.',
    'Girişe iki eşit dirençle ikiye bölen bir bölücü konur, kodda volt 2 ile çarpılır ve her LED 2 V’luk dilimi gösterecek biçimde adet = (int)(volt / 2 + 0.5) yapılır.',
    'Yeşilde (11,5 mA)² · 220 ≈ 29 mW, kırmızıda ≈ 36 mW. ¼ W’lık direncin yedide biri kadardır.',
  ],
  extend: [
    'Yalnız en üstteki LED yansın (çubuk yerine nokta gösterge); koşulu i == adet - 1 yap.',
    '4,5 V’un üstünde kırmızı LED yanıp sönsün ve buzzer kısa öttürsün.',
    'Potansiyometre yerine ses sensörü ya da LDR bağlayıp ses/ışık düzeyi göstergesi yap.',
  ],
};

LABS['Butonla sayaç (debounce)'] = {
  aim: 'Buton basışlarını, kontak sıçramasına karşı 30 ms bekleyerek doğru saymak ve her beşinci basışta LED’in durumunu değiştirmek; kenar algılama ile kalan (%) işlemini kullanmak.',
  theory: [
    'Gerçek bir butonun metal kontakları kapanırken birkaç milisaniye boyunca titreşir; kart bunu art arda birkaç basış sanabilir. Buna sıçrama (bounce) denir.',
    'Yazılımla debounce: son değişimden bu yana 30 ms geçmediyse yeni değişim yok sayılır. millis() kartın açılışından beri geçen süreyi ms olarak verir.',
    'Kenar algılama: okuma, bir önceki okumadan farklıysa durum değişmiştir. Yalnız LOW’a geçişte (basma anında) sayılır.',
    'sayac % 5, 5’e bölümden kalandır; 0 ise sayı 5’in katıdır ve led = !led durumu tersine çevirir.',
    'LED’in durumu basışlar arasında korunur: 5’te yanar, 10’da söner, 15’te yine yanar. LED akımı (5 − 2,05) / 245 ≈ 12,0 mA’dir.',
  ],
  procedure: [
    'Projeyi aç, seri portta “Sayac hazir” yazısını gör. Butona beş kez bas; her basışta tek satır eklendiğini doğrula.',
    'Beşinci basıştan sonra yanan LED1’in akımını kaydet.',
    'Beş kez daha bas: LED sönmeli. Kaçıncı basışlarda durum değiştiğini tabloya yaz.',
    'Butona iki saniye basılı tut: sayaç yalnız bir artar. Bunu kodun hangi satırı sağlıyor?',
    '% 5’i % 3 yap ve davranışı önce tahmin et, sonra dene.',
    'Kodda 30 sayısını 1000 yap: hızlı basışların neden kaçtığını gözle ve uygun süre aralığını tartış.',
  ],
  expected: [
    HEAD,
    ['Beş basıştan sonra sayaç', '5', '5'],
    ['LED akımı (5. basıştan sonra)', mA(ledI(5, 'yellow', UNO)), '12,1 mA'],
    ['LED akımı (10. basıştan sonra)', mA(0, 0), '0 mA'],
    ['Buton akımı (basılı)', mA(5 / 35000, 3), '0,143 mA'],
    ['Beşinci basışta seri port', '“5\'in kati!” satırı çıkar', '“5\'in kati!” satırı çıkar'],
  ],
  errors: [
    'Debounce koşulunu silmek → simülatördeki buton sıçramaz, fark görülmez; gerçek butonda bir basış 2–5 sayılabilir → süre karşılaştırmasını bırak.',
    'onceki = okuma; satırını if’in dışına taşımak → 30 ms içinde gelen gerçek bir değişim kaybolabilir → satır, kabul edilen değişimin içinde kalmalı.',
    'Süreyi int değişkende tutmak → millis() 32,8 s sonra int’e sığmaz, debounce bozulur → unsigned long kullan.',
    'sayac = 0’ı loop() içine yazmak → sayaç hep 1’de kalır → başlangıç değerini setup’tan önce, bir kez ver.',
  ],
  questions: [
    'Buton 8 ms sıçrıyorsa 30 ms’lik bekleme yeterli mi? Bekleme 5 ms olsaydı?',
    'Bu programla en fazla saniyede kaç basış sayılabilir?',
    '23. basıştan sonra LED yanık mı, sönük mü?',
    'delay(30) kullanmak yerine neden millis() ile karşılaştırma yapılmış?',
  ],
  answers: [
    '30 ms yeter; sıçramanın hepsi bu süre içinde biter. 5 ms olsaydı 5. ile 8. ms arasındaki sıçramalar ayrı değişim sayılabilirdi.',
    'Bir basış iki değişimdir (basma ve bırakma), her biri en az 30 ms: yaklaşık 1000 / 60 ≈ 16 basış.',
    'Durum 5, 10, 15 ve 20’de değişir: dört değişim, LED başlangıçtaki gibi sönüktür.',
    'delay sırasında program başka hiçbir şey yapamaz. millis() ile döngü çalışmaya devam eder, başka sensörler de okunabilir.',
  ],
  extend: [
    'Sayacı bir 7 parçalı göstergede ya da LCD’de göster.',
    'İkinci bir buton ekle: basılınca sayaç sıfırlansın.',
    'Basılı tutma süresini ölç; 1 saniyeden uzunsa sayaç 10 birden artsın.',
  ],
};

LABS['NTC ile dijital termometre'] = {
  aim: 'Sıcaklıkla direnci azalan NTC’yi 10 kΩ ile bölücü yaparak Arduino’da okumak, Beta denklemiyle °C’ye çevirmek ve 30 °C’yi aşınca uyarı LED’i yakmak.',
  theory: [
    'NTC, ısındıkça direnci azalan bir dirençtir. Bu parça 25 °C’de 10 kΩ’dur.',
    'NTC 5 V ile A0 arasında, 10 kΩ A0 ile GND arasındadır: V_A0 = 5 · 10 / (10 + R_NTC). Isındıkça A0 yükselir.',
    'Kod gerilimi değil oranı kullanır: R_NTC = 10 kΩ · (1023 / ham − 1). Böylece 5 V’taki küçük oynamalar sonucu bozmaz.',
    'Beta denklemi: 1/T = 1/298,15 + ln(R / 10 kΩ) / 3950. T kelvindir; °C için 273,15 çıkarılır.',
    '40 °C’de R = 10 kΩ · e^(3950 · (1/313,15 − 1/298,15)) ≈ 5,3 kΩ ve V_A0 ≈ 3,27 V olur.',
  ],
  procedure: [
    'Projeyi aç; seri porttaki direnç ve sıcaklığı, A0’ın gerilimini 25 °C için kaydet.',
    'TH1’i seçip sıcaklığını 0, 10, 25, 40 ve 60 °C yap; her birinde direnci, A0 gerilimini ve yazılan sıcaklığı tabloya yaz.',
    'Direnci sıcaklığa göre çiz. Eğri doğrusal mı? 0–10 °C arasındaki değişimi 40–50 °C arasındakiyle karşılaştır.',
    'Sıcaklığı 29’dan başlayıp 1’er artır ve LED’in hangi derecede yandığını bul; yanarken akımını oku.',
    'TH1 ile R1’in yerini kabloları değiştirerek tersine çevir: 40 °C’de program ne yazıyor? Nedenini açıkla.',
    'Kodda BETA değerini 3435 yap ve 60 °C’de ortaya çıkan hatayı ölç; doğru değerin neden veri sayfasından alındığını yaz.',
  ],
  expected: [
    HEAD,
    ['A0 gerilimi (25 °C)', volt((5 * 10000) / (10000 + ntc(25))), '2,50 V'],
    ['NTC direnci (40 °C)', `${n(ntc(40) / 1000)} kΩ`, '5,3 kΩ'],
    ['A0 gerilimi (40 °C)', volt((5 * 10000) / (10000 + ntc(40))), '3,27 V'],
    ['Seri porttaki sıcaklık (40 °C)', '40,0 °C', '40,0 °C'],
    ['LED akımı (40 °C)', mA(ledI(5, 'red', UNO)), '12,7 mA'],
  ],
  errors: [
    'NTC ile R1’in yerini değiştirmek → sıcaklık ters değişir; 40 °C’de ≈ 11 °C yazar → NTC 5 V tarafında, sabit direnç GND tarafında olmalı.',
    'log yerine log10 yazmak → 25 °C dışında bütün sıcaklıklar 25 °C’ye fazla yakın çıkar → Beta denklemi doğal logaritma (ln) ister, C dilinde log() budur.',
    '1023 / ham yazmak (1023.0 yerine) → tam sayı bölmesi küsuratı atar; 25 °C’nin üstünde direnç 0 çıkar ve −273 °C yazılır → ondalıklı böl.',
    'Kelvin–Celsius çevirmesini unutmak → 298 gibi sayılar görünür → sonuçtan 273,15 çıkar.',
  ],
  questions: [
    'Program 25 °C’de neden tam 10000 değil 10020 ohm yazar?',
    'A0 sayısı 700 okunduğunda NTC kaç kΩ’dur? Oda sıcak mıdır, soğuk mudur?',
    'LED tam 30 °C civarında titrerse ne yaparsın?',
    'NTC’den geçen akım onu kendi kendine ısıtır mı? 25 °C’deki gücü hesapla.',
  ],
  answers: [
    '2,5 V tam olarak 511,5 adıma düşer; ADC 511 okur ve 10 · (1023 / 511 − 1) = 10,02 kΩ çıkar. Bir adımlık yuvarlama hatasıdır.',
    '10 · (1023 / 700 − 1) ≈ 4,6 kΩ. 10 kΩ’dan küçük olduğundan 25 °C’den sıcaktır (≈ 43 °C).',
    'Histerezis eklerim: 30 °C’nin üstünde yak, 28 °C’nin altında söndür.',
    'V · I = 2,5 V · 0,25 mA ≈ 0,6 mW. Çok küçüktür; ısınma gözle görülür bir hata yaratmaz.',
  ],
  extend: [
    'Sıcaklığı LCD’ye yazdır ve en yüksek/en düşük değeri sakla.',
    'LED yerine röle ya da fan motoru sürerek basit bir termostat yap (motoru transistörle sür).',
    'On ölçümün ortalamasını alıp 0,1 °C’lik oynamaların azaldığını göster.',
  ],
};

LABS['PIR hareket alarmı (LED + buzzer)'] = {
  aim: 'PIR sensörü hareket görünce üç saniye boyunca buzzer çalan ve LED yakıp söndüren bir alarm kurmak; süreyi delay yerine millis() ile ölçmek ve olayları saymak.',
  theory: [
    'PIR sensörü insan vücudunun yaydığı kızılötesi ısıdaki değişimi algılar. Hareket varken OUT çıkışı 3,3 V olur ve hareket bittikten sonra ayarlanan süre (burada 2 s) boyunca öyle kalır.',
    'Uno 3,0 V’un (5 V’un %60’ı) üstünü kesin HIGH sayar; 3,3 V’luk çıkış bu yüzden doğrudan bağlanabilir.',
    'Kod LOW → HIGH geçişini yakalar, olay sayar ve alarm başlangıcını millis() ile kaydeder. millis() − alarmBas > 3000 olunca alarm susar.',
    '(millis() / 200) % 2 her 200 ms’de bir 0 ile 1 arasında değişir; LED 400 ms periyotla yanıp söner. Program bu sırada beklemez, sensörü okumaya devam eder.',
    'tone(8, 1000) buzzer’a 1 kHz’lik kare dalga verir.',
  ],
  procedure: [
    'Projeyi aç, “alarm kuruldu” yazısını bekle. PIR1’i seçip “Hareket oluştur” düğmesine bas.',
    '2. pinin gerilimini, buzzer’ın frekansını (Pinler tablosu, ♪) ve LED yanarken akımını kaydet.',
    'Alarmın başlangıcından susmasına kadar geçen simülasyon süresini ölç; seri porttaki “Alarm sustu” satırını kullan.',
    'Alarm çalarken LED1’i Canlı Ölçümler’de izle, yanıp sönme periyodunu oku.',
    'Hareketi hiç durdurmadan 10 s bekle: alarm neden yalnız bir kez çalıyor? Kodda nedenini bul.',
    'Süreyi 3000’den 6000’e çıkar ve hareket sürdükçe alarmın da sürmesi için koşula h == HIGH eklemeyi dene.',
  ],
  expected: [
    HEAD,
    ['2. pinin gerilimi (hareket varken)', volt(3.3), '3,30 V'],
    ['Alarmın süresi', sec(3), '2,99 s'],
    ['LED’in yanıp sönme periyodu', '400 ms', '401 ms'],
    ['LED akımı (yanarken)', mA(ledI(5, 'red', UNO)), '12,7 mA'],
    ['Buzzer frekansı', '1000 Hz', '1000 Hz'],
  ],
  errors: [
    'PIR’ın VCC’sini 3,3 V’a bağlamak → çoğu modül kararsız çalışır, kendi kendine tetiklenir → VCC’yi 5 V’a bağla.',
    'Gerçek modülü açar açmaz denemek → ilk 30–60 saniyede yanlış alarmlar verir → sensörün ısınıp dengeye gelmesini bekle.',
    'alarmBas’ı int tanımlamak → kart 32,8 s’den uzun çalışınca süre hesabı bozulur, alarm hemen susar ya da hiç susmaz → unsigned long kullan.',
    'Kenar kontrolünü kaldırıp yalnız h == HIGH yazmak → bir hareket yüzlerce olay sayılır ve alarm sürekli uzar → onceki ile karşılaştır.',
  ],
  questions: [
    'Alarm çalarken ikinci bir hareket olursa olay sayısı artar mı?',
    'Hareket yalnız 1 saniye sürerse 2. pin ne kadar süre HIGH kalır? Alarm ne kadar sürer?',
    'delay(3000) ile yazılsaydı hangi özellik kaybolurdu?',
    'Buzzer’ın alarm sırasındaki ortalama akımı yaklaşık kaç mA’dir? (Buzzer 200 Ω, pin 25 Ω)',
  ],
  answers: [
    'PIR çıkışı arada LOW’a inmişse evet; inmemişse yeni kenar oluşmaz ve olay sayılmaz.',
    '1 + 2 = 3 s HIGH kalır (hareket + tutma süresi). Alarm bundan bağımsız olarak başlangıçtan 3 s sonra susar.',
    'LED yanıp sönmesi ve sensörün izlenmesi dururdu; üç saniye boyunca yeni olay fark edilmezdi.',
    'Kare dalganın yarısında 5 / 225 ≈ 22 mA geçer; ortalama ≈ 11 mA.',
  ],
  extend: [
    'Alarmı kurup kapatmak için bir buton ekle; kapalıyken yeşil LED yansın.',
    'Hareket olunca servoyu 90° çevirip kapıyı kilitle.',
    'LDR ekle: yalnız karanlıkta hareket olursa lambayı yakan bir koridor aydınlatması yap.',
  ],
};

LABS['Arduino gece lambası (LDR + histerezis)'] = {
  aim: 'LDR ile ortam ışığını ölçüp karanlıkta LED’i yakmak; iki eşik (350 ve 450) kullanarak alacakaranlıkta lambanın titremesini önlemek ve histerezis aralığını deneyle bulmak.',
  theory: [
    'LDR, ışık arttıkça direnci azalan bir parçadır. Simülatörde 10 lükste 10 kΩ, 300 lükste ≈ 658 Ω, tam karanlıkta 1 MΩ’dur.',
    'LDR 5 V ile A0 arasında, 10 kΩ A0 ile GND arasındadır: ışık sayısı = 1023 · 10 / (10 + R_LDR). Karardıkça sayı düşer.',
    'Tek eşik kullanılsaydı ışık eşiğin çevresinde oynadıkça lamba sürekli yanıp sönerdi. Burada 350’nin altında yanar, 450’nin üstünde söner.',
    '350–450 arası “ölü bölge”dir: lamba o sırada ne yapıyorsa onu sürdürür. Bu gecikmeli davranışa histerezis denir.',
    '10 kΩ ile eşikler yalnız ≈ 4–7 lükse karşılık gelir. R1 = 2,2 kΩ yapılınca aynı eşikler ≈ 30–49 lükse kayar; aralık genişlediği için histerezis kaydırıcıda çok daha rahat gözlenir.',
  ],
  design: [
    ['Işık', 'LDR direnci', 'Sayı (R1 = 2,2 kΩ)'],
    ['20 lx', `${n(ldr(20) / 1000)} kΩ`, `${n((1023 * 2200) / (2200 + ldr(20)), 0)} (yanar)`],
    ['30 lx', `${n(ldr(30) / 1000)} kΩ`, `${n((1023 * 2200) / (2200 + ldr(30)), 0)} (korur)`],
    ['40 lx', `${n(ldr(40) / 1000)} kΩ`, `${n((1023 * 2200) / (2200 + ldr(40)), 0)} (korur)`],
    ['50 lx', `${n(ldr(50) / 1000)} kΩ`, `${n((1023 * 2200) / (2200 + ldr(50)), 0)} (söner)`],
  ],
  procedure: [
    'Projeyi aç; 300 lükste yazılan ışık sayısını ve LED’in sönük olduğunu kaydet.',
    'LDR1’in ışığını 10 lüks, sonra 0 yap. Lambanın hangi değerde yandığını ve LED akımını yaz.',
    'R1’i 2,2 kΩ yap ve ışığı 300’den başlayarak 60, 50, 40, 30, 20 lükse indir; her adımda sayıyı ve lambanın durumunu yaz.',
    'Şimdi 20’den 60’a geri çık. 30 ve 40 lükste lamba bu kez yanıyor mu? Az önceki satırlarla karşılaştır.',
    'Kodda 450’yi 350 yap (tek eşik) ve ışığı 30 lüks civarında oynat; farkı yaz.',
    'Lambanın 100 lükste sönmesi için R1’i ya da eşikleri nasıl değiştireceğini hesapla ve dene.',
  ],
  expected: [
    HEAD,
    ['Işık sayısı (300 lx)', adc(10000 / (10000 + ldr(300))), '960'],
    ['Işık sayısı (10 lx)', adc(10000 / (10000 + ldr(10))), '511'],
    ['Işık sayısı (R1 = 2,2 kΩ, 30 lx)', adc(2200 / (2200 + ldr(30))), '354'],
    ['Lamba akımı (karanlıkta)', mA(ledI(5, 'white', UNO), 2), '7,95 mA'],
    ['30 lx, karanlıktan gelirken', 'yanık kalır', 'yanık kalır'],
  ],
  errors: [
    'LDR ile R1’in yerini değiştirmek → sayı ışıkla azalır, lamba gündüz yanar → LDR’yi 5 V tarafına al ya da koşulları ters çevir.',
    'Lambanın ışığının LDR’ye düşmesi → gerçek devrede lamba yanınca LDR aydınlık sanar ve söndürür, sonra yine yakar → LDR’yi lambadan uzağa ya da gölgeye koy.',
    'İki eşiği ters yazmak (450’nin altında yak, 350’nin üstünde söndür) → 350–450 arasında lamba her ölçümde durum değiştirir → yakma eşiği söndürme eşiğinden küçük olmalı.',
    'A0’ı bölücünün ortası yerine 5 V’a bağlamak → sayı hep 1023 kalır, lamba hiç yanmaz → A0’ı LDR ile R1’in birleştiği sütuna al.',
  ],
  questions: [
    '50 lükste (R1 = 2,2 kΩ) sayı 454’tür. Lamba yanıkken buraya gelinirse ne olur? 40 lükste (409) ne olur?',
    'R1’i 2,2 kΩ yapmak eşikleri neden daha aydınlığa kaydırdı?',
    'Program ışığı 0,3 s’de bir ölçüyor. Bir arabanın farı 0,1 s boyunca LDR’yi aydınlatırsa lamba söner mi?',
    'Histerezis aralığını 200 sayıya çıkarmanın bir sakıncası olur mu?',
  ],
  answers: [
    '454 > 450 olduğundan lamba söner. 409 iki eşiğin arasındadır, lamba yanık kalır.',
    'Aynı sayıyı elde etmek için LDR’nin direnci de orantılı küçülmelidir; daha küçük LDR direnci daha çok ışık demektir.',
    'Yalnız ölçüm anına denk gelirse söner; yaklaşık üçte bir olasılıktır. Birkaç ölçümün ortalaması alınırsa böyle parlamalar etkisiz kalır.',
    'Evet: lamba geç yanıp geç söner. Ortam epey aydınlanmışken bile açık kalabilir.',
  ],
  extend: [
    'digitalWrite yerine analogWrite kullanıp karardıkça parlayan bir lamba yap.',
    'PIR ekle: yalnız hem karanlık hem hareket varken yansın.',
    'Eşikleri potansiyometreyle ayarlanabilir yap ve seri porta yazdır.',
  ],
};

// ================================================================ Raspberry Pi / Pico (devamı)

LABS['Pi trafik ışığı (gpiozero)'] = {
  aim: 'gpiozero ile üç LED’i dört durumlu gerçek trafik ışığı sırasına göre sürmek; tek fonksiyonla üç çıkışı birden ayarlamayı öğrenmek ve durum sürelerini ölçmek.',
  theory: [
    'Sıra dört durumdan oluşur: kırmızı 3 s, kırmızı + sarı 1 s, yeşil 3 s, sarı 1 s. Tam döngü 8 s sürer.',
    'yak(k, s, y, sure, ad) fonksiyonu üç LED’in değerini birlikte verir; led.value = 1 yakar, 0 söndürür. Böylece bir LED’i söndürmeyi unutmak mümkün olmaz.',
    'Kırmızı iki ardışık durumda yanık kalır: toplam 3 + 1 = 4 s.',
    'Akımlar 3,3 V’tan hesaplanır: kırmızı (3,3 − 1,9) / 270 ≈ 5,2 mA, yeşil (3,3 − 2,2) / 270 ≈ 4,1 mA.',
    'Ölçülen akımlar kırmızıda ≈ %5, yeşilde ≈ %7 daha büyüktür: LED’ler 4–5 mA’de kataloglardaki 20 mA değerinden ≈ 0,07 V daha az gerilim ister. Dirence kalan gerilim zaten 1–1,4 V olduğundan bu fark görünür hâle gelir.',
  ],
  design: [
    ['Durum', 'Kırmızı / Sarı / Yeşil', 'Süre'],
    ['Dur', '1 / 0 / 0', '3 s'],
    ['Hazırlan', '1 / 1 / 0', '1 s'],
    ['Geç', '0 / 0 / 1', '3 s'],
    ['Yavaşla', '0 / 1 / 0', '1 s'],
  ],
  procedure: [
    'Projeyi aç, seri porttaki durum adlarını yanan LED’lerle eşleştir.',
    'Canlı Ölçümler’de GPIO17’yi seç, kırmızının yanık kaldığı süreyi ölç; sonra GPIO22 ile yeşili ölç.',
    'Kırmızının bir yanışından ötekine kadar geçen süreyi 8 s ile karşılaştır.',
    '“KIRMIZI” ve “YESIL” durumlarında LED akımlarını kaydet. “KIRMIZI+SARI”da iki akımı topla.',
    'Yeşilin sonuna 3 kez yanıp sönme ekle: yak(0, 0, 0, 0.3, …) ve yak(0, 0, 1, 0.3, …) satırlarını for ile yinele.',
    'Yeni döngü süresini önce hesapla, sonra ölç.',
  ],
  expected: [
    HEAD,
    ['Tam döngü süresi', sec(3 + 1 + 3 + 1), '8,00 s'],
    ['Kırmızının yanma süresi', sec(3 + 1), '4,00 s'],
    ['Yeşilin yanma süresi', sec(3), '3,00 s'],
    ['Kırmızı LED akımı', mA(ledI(3.3, 'red', PI), 2), '5,43 mA'],
    ['Yeşil LED akımı', mA(ledI(3.3, 'green', PI), 2), '4,37 mA'],
  ],
  errors: [
    'GPIO27 yerine fiziksel 27. pine bağlamak → sarı LED yanmaz; o pin başka bir iş (kart tanıma belleği) için ayrılmıştır → GPIO27’nin fiziksel 13. pin olduğunu kontrol et.',
    'yak çağrısında değerlerin sırasını karıştırmak → yeşil yerine sarı yanar, yazıyla ışık uyuşmaz → parametre sırasını (k, s, y) kontrol et.',
    'while True satırının altındaki girintiyi bozmak → program bir tur çalışıp biter ya da hata verir → dört yak satırı da aynı hizada olmalı.',
  ],
  questions: [
    'Döngünün yüzde kaçında geçiş serbesttir (yalnız yeşil)?',
    'Karşı yön için ikinci bir ışık seti olsa yeşili en fazla kaç saniye yanabilir?',
    'Kırmızı ve sarı birlikte yanarken karttan toplam kaç mA çekilir?',
    'Aynı döngüyü RPi.GPIO ile yazsaydın kod nasıl değişirdi?',
  ],
  answers: [
    '3 / 8 = %37,5.',
    'Yalnız bu yönün kırmızısı yanıkken: 4 s’den kendi sarı geçişleri çıkarılır; güvenlik payıyla en çok 2–3 s kalır.',
    '5,4 + 4,9 ≈ 10,3 mA.',
    'GPIO.setmode, üç GPIO.setup ve her durumda üç GPIO.output satırı gerekirdi; gpiozero bunları LED nesnesinin içine gizler.',
  ],
  extend: [
    'GPIO2’ye yaya butonu ekle; basılınca yeşil biter bitmez araçlara uzun kırmızı ver.',
    'İkinci LED takımıyla iki yönlü kavşağı kur ve iki yeşilin çakışmadığını sına.',
    'Durumları bir listeye koyup for ile dolaş: süreleri yalnız listeden değiştir.',
  ],
};

LABS['Pi hareket alarmı (PIR + buzzer)'] = {
  aim: 'Raspberry Pi’ye bağlı PIR sensörüyle hareketi algılayıp buzzer ve LED’i çalıştırmak, olayları saymak; hareket bittikten sonra alarmın neden iki saniye daha sürdüğünü ölçmek.',
  safety: ['Buzzer akımı 13 mA ile Raspberry Pi’nin pin sınırına (16 mA) yakındır. Gerçekte daha güçlü bir buzzer’ı doğrudan pine değil, NPN transistör üzerinden bağla.'],
  theory: [
    'PIR 5 V ile beslenir ama OUT çıkışı 3,3 V’tur; bu yüzden GPIO4’e doğrudan bağlanabilir.',
    'pir.motion_detected, çıkış HIGH iken True döner. Hareket bitse bile sensör çıkışını tutma süresi (2 s) kadar HIGH tutar.',
    'Döngü 0,1 s’de bir durumu yoklar. “hareket and not onceki” koşulu yalnız başlangıç anında doğrudur; böylece uzun bir hareket tek olay sayılır.',
    'Buzzer akımı: 3,3 / (200 + 50) ≈ 13,2 mA. Pinin iç direncinde 0,66 V kaybolur, buzzer’da 2,64 V kalır.',
    'LED akımı (3,3 − 1,9) / 270 ≈ 5,2 mA hesaplanır, 5,43 mA ölçülür: kırmızı LED bu akımda 1,83 V’la yetinir.',
  ],
  procedure: [
    'Projeyi aç; “Alarm kuruldu” yazısını gör, buzzer ve LED sessiz olmalı.',
    'PIR1’i seçip “Hareket oluştur”a bas. Seri porttaki “Hareket! Olay 1” satırını bul.',
    'Alarm sürerken BZ1’in akımını, GPIO18’in gerilimini ve LED1’in akımını kaydet.',
    '“Hareket var (durdur)” ile hareketi bitir; LED’in sönmesine kadar geçen simülasyon süresini ölç.',
    'PIR1’in tutma süresini 5 s yap ve ölçümü tekrarla.',
    'Kısa aralıklarla üç hareket oluştur; olay sayısının ne zaman arttığını, ne zaman artmadığını açıkla.',
  ],
  expected: [
    HEAD,
    ['Buzzer akımı (alarmda)', mA(3.3 / 250), '13,2 mA'],
    ['GPIO18 gerilimi (alarmda)', volt((3.3 * 200) / 250), '2,64 V'],
    ['LED akımı (alarmda)', mA(ledI(3.3, 'red', PI), 2), '5,43 mA'],
    ['Hareket bitince alarmın sürmesi', sec(2), '2,03 s'],
  ],
  errors: [
    'PIR’ın OUT ucunu 5 V pini ile karıştırmak → GPIO4 sürekli HIGH kalır, alarm hiç susmaz; gerçekte pin bozulabilir → modüldeki VCC, OUT, GND yazılarına bak.',
    'onceki = hareket satırını unutmak → hareket sürdükçe saniyede on olay yazılır → döngünün sonunda önceki durumu güncelle.',
    'Buzzer’ı GND’ye bağlamamak → LED yanar ama ses çıkmaz → buzzer’ın − ucunu GND rayına al.',
    'PIR’ın ısınma süresini beklememek → gerçek modül ilk 30–60 s’de yanlış alarm verir → programın başına sleep(30) ekle.',
  ],
  questions: [
    'Alarm neden tam 2,00 s değil de ≈ 2,03 s sonra susuyor?',
    'Pi’nin verebileceği 16 mA sınırıyla en küçük buzzer direnci kaç Ω olabilir?',
    '10 dakikada 12 olay sayıldıysa ve her biri ortalama 3 s sürdüyse alarm zamanın yüzde kaçında çalmıştır?',
    'Bu yoklama döngüsünü olay tabanlı yapmak için ne yazardın?',
  ],
  answers: [
    'PIR çıkışı 2 s sonra iner ama program 0,1 s’de bir bakar; sönme en çok bir döngü kadar gecikir.',
    'Toplam 3,3 / 0,016 ≈ 206 Ω; 50 Ω’u pinin içindedir, buzzer en az ≈ 156 Ω olmalı.',
    '36 s / 600 s = %6.',
    'Gerçek gpiozero’da pir.when_motion = zil.on ve pir.when_no_motion = zil.off yazılıp pause() ile beklenir. Simülatör bu olayları yalnız Button için (when_pressed, when_released) çalıştırır; burada yoklama kullanılmasının nedeni budur.',
  ],
  extend: [
    'zil.on() yerine zil.beep(0.2, 0.2) kullanıp kesik kesik öten bir alarm yap.',
    'GPIO27’ye alarmı kur/kapat butonu ekle.',
    'Olay zamanlarını datetime ile bir listeye kaydedip seri porta özet yazdır.',
  ],
};

LABS['Pi butonlu servo kilit (AngularServo)'] = {
  aim: 'Butona her basışta servoyu 0° (açık) ile 90° (kilitli) arasında çevirip kırmızı LED’le durumu göstermek; açı–darbe ilişkisini ve servonun dönerken çektiği akımı ölçmek.',
  safety: ['Servonun 5 V’unu gerçekte ayrı bir kaynaktan ver ve GND’leri birleştir; zorlanan servo Raspberry Pi’nin beslemesini çökertip kartı yeniden başlatabilir.'],
  theory: [
    'Servo her 20 ms’de bir gelen darbenin genişliğine göre açı alır. AngularServo açıyı darbeye kendisi çevirir; servo.angle = 90 yazmak yeter.',
    'Bu simülasyonda 0° için 0,5 ms (%2,5 doluluk), 90° için 1,5 ms (%7,5 doluluk) darbe üretilir.',
    'Gerçek gpiozero’nun varsayılanı 1–2 ms’dir. Çoğu küçük servo tam 180° için 0,5–2,5 ms ister; bu durumda min_pulse_width=0.0005 ve max_pulse_width=0.0025 yazılır.',
    'kilitli = not kilitli durumu tersine çevirir. “basili and not onceki” ile uzun basış tek sayılır.',
    'Servo modeli dönerken ≈ 160 mA, dururken ≈ 8 mA çeker ve saniyede 600° döner: 90°’lik hareket ≈ 0,15 s sürer.',
  ],
  procedure: [
    'Projeyi aç; servonun 0°’de, LED’in sönük olduğunu gör. GPIO17’nin “PWM %” değerini yaz.',
    'Butona kısa bas: kol 90°’ye döner, LED yanar, “Kilitlendi” yazılır. Yeni doluluğu ve LED akımını kaydet.',
    'Simülasyon hızını 0,1× yap, yeniden bas ve dönüş sırasında SV1’in akımını oku.',
    'Butona iki saniye basılı tut: kilit yalnız bir kez değişmeli. Bunu sağlayan koşulu kodda bul.',
    'Osiloskobu GPIO17’ye bağla; 0° ve 90° için darbe genişliğini ölç.',
    'Kilitliyken 5 saniye sonra kendiliğinden açılan bir sürüm yaz (time.time() ile süre tut).',
  ],
  expected: [
    HEAD,
    ['GPIO17 PWM doluluğu (0°)', pct(0.5 / 20, 1), '%2,5'],
    ['GPIO17 PWM doluluğu (90°)', pct((0.5 + (90 / 180) * 2) / 20, 1), '%7,5'],
    ['Kol açısı (kilitli)', '90°', '90°'],
    ['Servo akımı (dönerken)', '160 mA', '160 mA'],
    ['LED akımı (kilitli)', mA(ledI(3.3, 'red', PI), 2), '5,43 mA'],
  ],
  errors: [
    'Servonun + ucunu 3,3 V pinine bağlamak → kol zayıf döner ya da titrer, kart kararsızlaşır → 5 V hattını kullan.',
    'min_angle ve max_angle yazmamak → AngularServo’nun aralığı −90…90 olur, servo.angle = 0 kolu ortaya getirir → aralığı 0–180 olarak belirt.',
    'onceki = basili satırını silmek → buton basılıyken kilit saniyede 20 kez aç/kapa yapar → her döngünün sonunda önceki durumu sakla.',
    'Gerçek servoda darbe sınırlarını ayarlamamak → 90° komutunda kol ≈ 45° döner → min_pulse_width ve max_pulse_width değerlerini servonun belgesinden gir.',
  ],
  questions: [
    '45° için doluluk yüzde kaç olur?',
    'Kol 0°’den 90°’ye dönerken yaklaşık kaç mAh harcanır?',
    'Elektrik kesilirse kilit hangi konumda kalır? Bu güvenli midir?',
    'Program her açılışta neden önce servo.angle = 0 yazıyor?',
  ],
  answers: [
    '(0,5 + 45 / 180 · 2) / 20 = 1,0 / 20 = %5.',
    '160 mA · 0,15 s / 3600 ≈ 0,007 mAh. Hareket çok az, bekleme akımı (8 mA) ise uzun sürede daha çok harcar.',
    'Servo son konumunda kalır ama tutma kuvveti kaybolur. Kapıda kimse kilitli kalmasın diye gerçek sistemlerde mekanik bir açma yolu bulunur.',
    'Servonun açılıştaki konumu bilinmez; bilinen bir başlangıç konumuna getirilmezse “kilitli” değişkeni gerçek durumla uyuşmaz.',
  ],
  extend: [
    'Üç butonla şifre ekle: doğru sırayla basılmadan kilit açılmasın.',
    'Yeşil LED ekleyip “açık” durumunu da göster.',
    'PIR sensörü ekle: kimse yokken 10 s sonra kapıyı kendiliğinden kilitle.',
  ],
};

LABS['Pi LCD termometre (DHT11 + RPLCD)'] = {
  aim: 'DHT11 sensöründen sıcaklık ve nem okuyup iki satırlık I2C LCD’ye yazan bir oda termometresi yapmak; iki farklı haberleşme hattını (tek tel ve I2C) aynı programda kullanmak.',
  safety: ['Birçok I2C LCD modülü SDA ve SCL’yi 5 V’a çeker. Raspberry Pi pinleri 3,3 V’tur; gerçek devrede arada seviye çevirici kullan.'],
  theory: [
    'DHT11, ölçümü sayısal olarak tek bir DATA teli üzerinden yollar; ADC gerekmez. Çözünürlüğü 1 °C ve %1 nemdir.',
    'I2C hattında iki tel vardır: SDA (veri, GPIO2) ve SCL (saat, GPIO3). Her cihazın bir adresi vardır; bu LCD’nin adresi 0x27’dir.',
    'lcd.cursor_pos = (satır, sütun) yazma yerini seçer; saymaya 0’dan başlanır: (1, 0) ikinci satırın başıdır.',
    'lcd.clear() önceki yazıyı siler. Silinmezse kısalan yazının sonunda eski karakterler kalır.',
    'sleep(2) nedeniyle ölçüm 2 s’de bir yenilenir. DHT11 zaten en sık 1 s’de bir ölçüm verebilir.',
  ],
  procedure: [
    'Projeyi aç; LCD’deki iki satırı ve seri porttaki “T=… H=…” satırını karşılaştır.',
    'DHT1’i seç, sıcaklığı 30 °C, nemi %70 yap. Ekranın en geç kaç saniye sonra yenilendiğini ölç.',
    'LCD1 ve DHT1’e tıklayıp çektikleri akımları yaz; bir günde kaç mAh harcadıklarını hesapla.',
    'lcd.clear() satırını sil, sıcaklığı 23’ten 9’a indir ve birinci satırın sonunda ne kaldığını gör. Satırı geri koy.',
    'Koda if t > 28 koşulu ekleyip ikinci satıra “SICAK!” yazdır.',
    'Mantık analizörünü GPIO2 ve GPIO3’e bağla; ekran yazılırken iki hattın hareketlendiğini gözle.',
  ],
  expected: [
    HEAD,
    ['Okunan sıcaklık', '23 °C', '23 °C'],
    ['Okunan nem', '%55', '%55'],
    ['İki okuma arasındaki süre', sec(2), '2,00 s'],
    ['LCD akımı', '25 mA', '25 mA'],
    ['DHT11 akımı', '1 mA', '1 mA'],
  ],
  errors: [
    'SDA ile SCL’yi karıştırmak → gerçek devrede ekran boş kalır, program I2C hatası verir → SDA GPIO2’ye, SCL GPIO3’e.',
    'LCD adresini yanlış yazmak (0x3F yerine 0x27 ya da tersi) → gerçekte ekran boş kalır; simülatör bu farkı göstermez → adresi i2cdetect komutuyla bul.',
    'Ekranın arka ışığı yanıp yazı görünmemesi → gerçek modülde kontrast ayarı bozuktur → arkadaki küçük potansiyometreyi çevir.',
    'DHT11’i 0,1 s’de bir okumaya çalışmak → gerçek sensör hata verir ya da eski değeri yollar → okumalar arasında en az 1–2 s bırak.',
  ],
  questions: [
    'LCD ve sensör 24 saatte toplam kaç mAh harcar?',
    'Aynı I2C hattına ikinci bir LCD bağlamak istersen ne gerekir?',
    'DHT11 yerine NTC kullanmak Raspberry Pi’de neden doğrudan mümkün değildir?',
    '16 sütunlu satıra “Sicaklik: 23 C” yazılınca kaç karakter boş kalır?',
  ],
  answers: [
    '(25 + 1) mA · 24 h = 624 mAh. Bunun neredeyse tamamı LCD’nin arka ışığıdır.',
    'Aynı iki tel kullanılır ama ikinci LCD’nin adresi farklı olmalıdır (modül arkasındaki köprülerle değiştirilir).',
    'NTC analog gerilim üretir; Raspberry Pi’nin analog girişi yoktur, MCP3008 gibi bir ADC eklemek gerekir.',
    '14 karakter yazılır, 2 sütun boş kalır.',
  ],
  extend: [
    'GPIO17’ye LED ekle: nem %70’i geçince yansın.',
    'En yüksek ve en düşük sıcaklığı saklayıp bir butonla ekranda değiştir.',
    'Ölçümleri dakikada bir listeye ekleyip ortalamasını ikinci satırda göster.',
  ],
};

LABS['Pico gece lambası (LDR + PWM)'] = {
  aim: 'Pico’nun 16 bitlik analog okumasıyla ortam ışığını ölçüp LED’i karanlık arttıkça PWM ile daha parlak yakmak; eşiğin altında lambayı tamamen kapatan kuralı incelemek.',
  theory: [
    'LDR 3,3 V ile GP26 arasında, 10 kΩ GP26 ile GND arasındadır: V = 3,3 · 10 / (10 + R_LDR). Aydınlıkta gerilim yükselir.',
    'read_u16() 0–65535 verir. parlaklik = 65535 − isik ile ilişki ters çevrilir: ortam karardıkça sayı ve LED parlaklığı artar.',
    'parlaklik 20000’den küçükse (≈ %30) 0 yapılır; böylece aydınlıkta LED boş yere sönük yanmaz. Bu eşik ≈ 28 lükse karşılık gelir.',
    '10 lükste LDR 10 kΩ’dur: V = 1,65 V, doluluk %50.',
    'Sarı LED yanıkken (3,3 − 2,05) / 270 ≈ 4,6 mA beklenir, ölçüm 4,9 mA verir. Ortalama akım ≈ %6 fazla çıkar, çünkü LED 5 mA’de 2,05 V yerine ≈ 1,98 V ister.',
  ],
  procedure: [
    'Projeyi aç; 300 lükste yazılan “Isik” sayısını ve LED yüzdesini kaydet.',
    'LDR1’in ışığını 40, 30, 20, 10 ve 0 lüks yap; her adımda sayıyı, LED yüzdesini ve LED1’in akımını yaz.',
    'LED’in hangi iki değer arasında ilk kez yandığını bul ve 28 lükslük hesapla karşılaştır.',
    '10 lükste GP26’ya voltmetre bağla; seri porttaki sayıyı volt / 3,3 · 65535 ile hesapladığınla karşılaştır.',
    'Eşik satırlarını sil: LED artık gündüz de az da olsa yanıyor. 300 lükste yüzdesini oku.',
    'led.duty_u16(parlaklik) yerine parlaklığı yarıya indiren bir sürüm yaz ve ortalama akımın da yarıya indiğini ölç.',
  ],
  expected: [
    HEAD,
    ['GP26 gerilimi (300 lx)', volt((3.3 * 10000) / (10000 + ldr(300))), '3,10 V'],
    ['Işık sayısı (300 lx)', n((65535 * 10000) / (10000 + ldr(300)), 0), '61486'],
    ['GP26 gerilimi (10 lx)', volt((3.3 * 10000) / (10000 + ldr(10))), '1,65 V'],
    ['GP15 PWM doluluğu (10 lx)', pct(1 - 10000 / (10000 + ldr(10)), 0), '%50'],
    ['LED’in ortalama akımı (10 lx)', mA(0.5 * ledI(3.3, 'yellow', PI), 2), '2,45 mA'],
  ],
  errors: [
    'LDR’yi 5 V’a (VBUS) bağlamak → aydınlıkta GP26 3,3 V’u aşar, gerçekte Pico’nun girişi bozulur → 3V3 pinini kullan.',
    'LDR ile 10 kΩ’un yerini değiştirmek → lamba gündüz parlar, gece söner → bölücüyü düzelt ya da 65535 − isik yerine isik yaz.',
    'duty_u16’ya 65535’ten büyük ya da eksi sayı göndermek → program hata verir ya da LED beklenmedik parlar → değeri 0–65535 aralığında tut.',
    'GP26 yerine GP22’yi kullanmak → bu bacakta ADC yoktur, program hatayla durur → GP26, GP27 ya da GP28’i seç.',
  ],
  questions: [
    '28 lükslük eşik nasıl hesaplanır?',
    'Eşik civarında LED neden birden %30’a atlar? Bu geçiş nasıl yumuşatılır?',
    'Tam karanlıkta LED neden %100 değil %98–99 doluluktadır?',
    'Lamba yılda her gece 10 saat, ortalama 4 mA ile yansa kaç Ah harcar?',
  ],
  answers: [
    'parlaklik = 20000 için isik = 45535, oran 0,695: R_LDR = 10 · (1 / 0,695 − 1) ≈ 4,4 kΩ. LDR bu dirence ≈ 28 lükste iner.',
    '20000’in altı 0 yapıldığı için geçiş kesiktir. 20000–65535 aralığını 0–65535’e yayarak (ölçekleyerek) sıfırdan başlayan yumuşak bir parlama elde edilir.',
    'Karanlıkta LDR sonsuz değil ≈ 1 MΩ’dur; GP26’da ≈ 0,03 V kalır ve bu, doluluktan ≈ %1 eksiltir.',
    '365 · 10 h · 4 mA = 14,6 Ah. Pille çalışacaksa parlaklığı ve kartın kendi tüketimini azaltmak gerekir.',
  ],
  extend: [
    'Arduino gece lambasındaki gibi iki eşikli histerezis ekle.',
    'Son 10 ölçümün ortalamasını kullanarak ani gölgelerde titremeyi önle.',
    'Sarı ve beyaz iki LED kullanıp karanlık arttıkça sıcak ışıktan beyaza geçiş yap.',
  ],
};

// ================================================================ Temel (derslere bağlı projeler)

/** 9 V pil (iç direnç 1,5 Ω) dört LED kolunu birlikte beslerken pilin uç gerilimi */
const FOUR = ['red', 'yellow', 'green', 'blue'];
const fourI = FOUR.reduce((s, c) => s + 9 - VF[c], 0) / (470 + 4 * 1.5);
const fourV = 9 - 1.5 * fourI;

LABS['Renk kodlu dirençlerle üç parlaklıkta LED'] = {
  aim: 'Üç direncin değerini renk halkalarından okuyup aynı 9 V’ta üç kırmızı LED’in akımını önceden hesaplamak; ampermetrelerle ölçerek direncin parlaklığı nasıl belirlediğini görmek.',
  theory: [
    'Dört halkalı dirençte ilk iki halka rakam, üçüncü halka kaç sıfır ekleneceğidir, dördüncü halka toleranstır (altın: ±%5).',
    'Sarı-mor-kahverengi: 4, 7, bir sıfır → 470 Ω. Kahverengi-siyah-kırmızı: 1, 0, iki sıfır → 1000 Ω. Sarı-mor-kırmızı: 47 ve iki sıfır → 4700 Ω.',
    'Her kol pile ayrı bağlıdır (paralel); bir kolun akımı öbürünü etkilemez.',
    'Kol akımı I = (9 − 1,9) / R: 470 Ω’da ≈ 15,1 mA, 1 kΩ’da 7,1 mA, 4,7 kΩ’da ≈ 1,5 mA.',
    'Pilden çekilen toplam akım üç kolun toplamıdır: ≈ 23,7 mA.',
  ],
  design: [
    ['Direnç', 'Renkler', 'Değer (±%5 ile aralık)'],
    ['R1', 'sarı, mor, kahverengi, altın', '470 Ω (446–494 Ω)'],
    ['R2', 'kahverengi, siyah, kırmızı, altın', '1 kΩ (950–1050 Ω)'],
    ['R3', 'sarı, mor, kırmızı, altın', '4,7 kΩ (4465–4935 Ω)'],
  ],
  procedure: [
    'Projeyi aç; dirençlere tıklamadan önce yalnız renk halkalarına bakarak üç değeri yaz.',
    'Dirençlere tıklayıp değerleri Özellikler’den kontrol et.',
    'Üç akımı hesapla, sonra A1, A2 ve A3’ün gösterdiği değerlerle karşılaştır.',
    'LED’leri parlaklığa göre sırala; en parlak ile en sönük arasındaki akım oranını bul.',
    'Pilin akımını oku ve üç ampermetrenin toplamıyla karşılaştır.',
    'R3’ün değerini 47 kΩ yap (sarı, mor, turuncu). LED hâlâ görünür ışık veriyor mu? Akımı yaz.',
  ],
  expected: [
    HEAD,
    ['A1 (R1 = 470 Ω)', mA(ledI(9, 'red', 470)), '15,1 mA'],
    ['A2 (R2 = 1 kΩ)', mA(ledI(9, 'red', 1000), 2), '7,15 mA'],
    ['A3 (R3 = 4,7 kΩ)', mA(ledI(9, 'red', 4700), 2), '1,54 mA'],
    ['Pilden çekilen toplam akım', mA(ledI(9, 'red', par(470, 1000, 4700))), '23,8 mA'],
  ],
  errors: [
    'Halkaları ters yönden okumak → sarı-mor-kahverengi yerine kahverengi-mor-sarı, 170 kΩ sanılır → altın halka sağda kalacak biçimde tut.',
    'Kahverengi ile kırmızı çarpan halkasını karıştırmak → 470 Ω yerine 4,7 kΩ takılır, LED on kat az akımla sönük yanar → takmadan önce multimetreyle (Ω) ölç.',
    'Ampermetreyi LED’e paralel bağlamak → LED söner, ampermetreden yalnız direncin sınırladığı akım geçer → ampermetreyi kolun içine, seri koy.',
  ],
  questions: [
    '330 Ω’luk direncin renkleri nedir?',
    'R1 toleransın en alt ucundaysa (446,5 Ω) LED1’in akımı kaç mA olur?',
    'R1’in 15 mA’de harcadığı güç ¼ W’ı aşar mı?',
    'R3’ün akımı R1’inkinden 10 kat az, ama LED3 neden 10 kat sönük görünmüyor?',
  ],
  answers: [
    'Turuncu, turuncu, kahverengi (3, 3, bir sıfır) ve tolerans halkası.',
    '7,1 V / 446,5 Ω ≈ 15,9 mA; beklenenden %5 fazladır ve hâlâ güvenlidir.',
    'Hayır: (15,1 mA)² · 470 Ω ≈ 107 mW, ¼ W’ın (250 mW) yarısından azdır.',
    'Gözün algısı doğrusal değildir; ışık on kat azalınca parlaklık yarıya yakın görünür.',
  ],
  extend: [
    'Renkleri yazılı olmayan rastgele bir dirence arkadaşının değer vermesini iste, akımı ölçerek değerini bul.',
    'R1 ile R2’yi paralel bağlayıp tek LED’i sür: eşdeğer direnci ve akımı önce hesapla.',
    'Ayarlardaki “Parça toleransları”nı açıp üç akımın hesaptan sapmasını ölç; %5 sınırının içinde mi?',
  ],
};

LABS['Güç direnciyle 12 V ısıtıcı (P = V²/R)'] = {
  aim: '47 Ω, 5 W’lık bir güç direncini 12 V’ta ısıtıcı olarak çalıştırmak; gerilim ve akımdan gücü ölçmek ve gerilim değişince gücün karesiyle değiştiğini göstermek.',
  safety: ['5 W’lık taş direnç 3 W’ta bile dokunulamayacak kadar ısınır (tipik olarak 100 °C’ye yakın). Gerçek deneyde yanıcı yüzeylerden uzak tut, kapattıktan sonra soğumasını bekle.'],
  theory: [
    'Dirençte elektrik enerjisinin tamamı ısıya dönüşür. Güç üç biçimde yazılır: P = V · I = I² · R = V² / R.',
    '12 V’ta I = 12 / 47 ≈ 255 mA ve P = 144 / 47 ≈ 3,06 W.',
    'Anma gücü (5 W) direncin sürekli dayanabildiği en büyük güçtür. 3,06 W bunun ≈ %61’idir; genellikle %60–70’in altında kalmak istenir.',
    'Güç gerilimin karesiyle değişir: gerilim yarıya inince (6 V) güç dörtte birine, 0,77 W’a iner.',
    'Enerji = güç · süre: 3,06 W’lık ısıtıcı saatte 3,06 Wh (≈ 11 kJ) ısı verir.',
  ],
  design: [
    ['Büyüklük', 'Değer', 'Nasıl seçildi'],
    ['Akım', mA(12 / 47, 0), '12 / 47'],
    ['Güç', watt(144 / 47), 'V² / R'],
    ['Direnç anma gücü', '5 W', 'P’nin en az 1,5 katı'],
    ['Yüklenme', pct(144 / 47 / 5), '3,06 / 5'],
  ],
  procedure: [
    'Projeyi aç; A1’den akımı, VM1’den gerilimi oku, çarparak gücü bul.',
    '“Isıtıcı” dirence tıkla ve Özellikler’deki güçle kendi hesabını karşılaştır.',
    'PS1’in gerilimini 6, 9, 12 ve 15 V yap; her adımda gücü tabloya yaz.',
    'Gücü gerilime göre çiz. Eğrinin neden doğru değil parabol olduğunu açıkla.',
    'Direncin anma gücünü 2 W yapıp 12 V’ta uyarıyı gör; sonra 5 W’a dön.',
    'S1’i açıp kapatarak ısıtıcıyı zamanın yarısında çalıştırmayı dene ve ortalama gücü hesapla.',
  ],
  expected: [
    HEAD,
    ['Akım (12 V)', mA(12 / 47, 0), '255 mA'],
    ['Isıtıcının gücü (12 V)', watt(144 / 47), '3,06 W'],
    ['Isıtıcının gücü (6 V)', watt(36 / 47, 3), '0,765 W'],
    ['Isıtıcının gücü (15 V)', watt(225 / 47), '4,78 W'],
  ],
  errors: [
    '¼ W’lık direnç kullanmak → 3 W onu bir saniyeden kısa sürede yakar, akım kesilir → direncin gücünü hesapla, en az 1,5 kat paylı seç.',
    'Gerilimi iki katına çıkarınca gücün iki katı olacağını sanmak → 24 V’ta güç 6 değil 12,3 W olur ve direnç aşırı ısınır → P = V²/R’yi kullan.',
    'Ampermetreyi direncin uçlarına (paralel) bağlamak → kaynak neredeyse kısa devre olur → ampermetre seri, voltmetre paralel.',
  ],
  questions: [
    'Bu direnci en çok kaç voltta sürekli çalıştırabilirsin (5 W)? %60 kuralıyla kaç volt?',
    'Aynı 47 Ω’luk iki direnci 12 V’a paralel bağlarsan toplam güç ne olur? Seri bağlarsan?',
    'Isıtıcı 12 V, 7 Ah’lik bir akü ile yaklaşık kaç saat çalışır?',
    'Aynı gücü daha düşük akımla elde etmek için gerilim ve direnç nasıl değişmeli?',
  ],
  answers: [
    'V = √(P · R) = √(5 · 47) ≈ 15,3 V. %60 kuralıyla (3 W) √(3 · 47) ≈ 11,9 V, yani 12 V tam yerindedir.',
    'Paralel: her biri 3,06 W, toplam 6,13 W. Seri: akım yarıya iner, toplam 144 / 94 ≈ 1,53 W.',
    '7 Ah / 0,255 A ≈ 27 saat.',
    'Gerilim artırılır, direnç de V²/P’ye göre büyütülür: 24 V’ta 3 W için ≈ 192 Ω, akım yalnız 125 mA olur.',
  ],
  extend: [
    'S1 yerine MOSFET + Arduino PWM koyup ısıtma gücünü yüzde olarak ayarla.',
    'NTC ile sıcaklık ölçüp ısıtıcıyı açıp kapatan bir termostat tasarla.',
    'Yaklaşık 3 W’ı iki 22 Ω’u seri bağlayarak elde et ve her dirençte gücün yarıya indiğini göster.',
  ],
};

LABS['Breadboard’da dört LED: üst ve alt yarıyı besleme'] = {
  aim: 'Breadboard’un üst ve alt güç raylarının ayrı olduğunu, köprü kablolarıyla birleştirilmesi gerektiğini görmek; dört renkte LED’in akımlarını ve pilin toplam yükünü ölçmek.',
  theory: [
    'Breadboard’da üst ve alt güç rayları birbirine bağlı değildir; orta oluk da a–e ile f–j sütunlarını ayırır.',
    'Pil yalnız üst rayları besler. Sağ uçtaki iki köprü kablosu + rayı + raya, − rayı − raya taşır; alt yarıdaki LED’ler bunlarla çalışır.',
    'Dört kol paraleldir ve her birinde 470 Ω vardır. Akımı LED’in rengi belirler: I = (V_pil − V_LED) / 470.',
    'Toplam akım ≈ 56 mA, 1,5 Ω’luk iç dirençte ≈ 0,08 V düşürür; pilin uç gerilimi ≈ 8,92 V olur.',
    'Kollar paralel olduğundan bir LED’i sökmek öbürlerini söndürmez.',
  ],
  procedure: [
    'Projeyi aç; dört LED’in yandığını gör, her birinin akımını kaydet.',
    'Pilin akımını oku ve dört akımın toplamıyla karşılaştır.',
    'Sağ uçta üst + ray ile alt + ray arasındaki köprü kablosunu sil: hangi LED’ler söndü? Pilin yeni akımını yaz, sonra geri al.',
    'Bu kez yalnız − köprüsünü sil: sonuç aynı mı? Nedenini açıkla.',
    'LED1’i sil: öbür üçünün akımı değişti mi? Pilin toplam akımı ne kadar azaldı?',
    'Voltmetrenin bir ucunu alt + raya, öbürünü alt − raya bağla; köprüler varken ve yokken oku.',
  ],
  expected: [
    HEAD,
    ['LED1 akımı (kırmızı)', mA((fourV - VF.red) / 470), '15,0 mA'],
    ['LED3 akımı (yeşil, alt yarı)', mA((fourV - VF.green) / 470), '14,3 mA'],
    ['LED4 akımı (mavi, alt yarı)', mA((fourV - VF.blue) / 470), '12,6 mA'],
    ['Pilden çekilen toplam akım', mA(fourI), '56,6 mA'],
    ['Toplam akım (+ köprüsü sökülünce)', mA((18 - VF.red - VF.yellow) / 473), '29,8 mA'],
  ],
  errors: [
    'Alt rayların kendiliğinden beslendiğini sanmak → alt yarıdaki LED’ler hiç yanmaz → iki köprü kablosunu da tak.',
    'Köprüleri çapraz takmak (üst + ile alt −) → pil raylar üzerinden kısa devre olur, bütün LED’ler söner ve kablo ısınır → renk şeritlerini izle: kırmızı kırmızıya, mavi maviye.',
    'LED’in iki bacağını aynı sütuna takmak → LED kısa devre kalır, yanmaz → bacaklar farklı sütunlarda olmalı.',
    'Bazı uzun breadboard’larda rayların ortadan kesik olduğunu bilmemek → rayın yalnız yarısı çalışır → kesik yere kısa bir köprü tak.',
  ],
  questions: [
    'Bir LED kısa devre olursa kolundaki akım kaç mA’e çıkar? Öbür LED’lere ne olur?',
    'Dört LED için tek ortak 470 Ω kullanılsaydı ne görürdün?',
    '500 mAh’lik 9 V pil bu devreyi yaklaşık kaç saat besler?',
    'Dört LED’i de 15 mA’de yakmak istersen mavinin direnci kaç Ω olmalı?',
  ],
  answers: [
    '8,9 / 470 ≈ 19 mA. Kendi direnci akımı sınırladığından öbür LED’ler neredeyse etkilenmez.',
    'Toplam akım tek dirençle sınırlanır ve en düşük gerilimli kırmızı LED akımın hemen hepsini alır; mavi ve yeşil neredeyse hiç yanmaz.',
    '500 / 56,6 ≈ 8,8 saat; gerçekte pil boşaldıkça LED’ler sönükleşir.',
    '(8,92 − 3) / 0,015 ≈ 395 Ω; 390 Ω seçilir.',
  ],
  extend: [
    'Alt yarıyı ayrı bir 5 V kaynakla besle, yalnız − rayları birleştir ve LED akımlarını yeniden hesapla.',
    'Her LED’in önüne bir buton koyup hangi renge basarsan onun yandığı bir pano yap.',
    'Üst yarıdaki iki LED’i seri bağlayıp aynı direnci kullan: akım ve verim nasıl değişti?',
  ],
};

LABS['Ortalamalı voltmetre (hata ayıklayıcıyla izle)'] = {
  aim: 'Sekiz ölçümün ortalamasını alan bir voltmetre programını kesme noktası ve adım adım yürütme ile izlemek; değişkenlerin döngü içinde nasıl değiştiğini gözleyip sonucu elle doğrulamak.',
  theory: [
    'Tek bir analog ölçüm gürültü yüzünden birkaç sayı oynayabilir. N ölçümün ortalaması bu oynamayı azaltır.',
    'Döngü her turda yeni okumayı toplama ekler: toplam += ham. Döngü bitince ortalama = toplam / N.',
    'toplam long türündedir (32 bit); int en çok 32767 tutar. 8 · 1023 = 8184 int’e sığar ama N büyürse taşabilir.',
    'volt = ortalama · 5 / 1023. LED’e ortalama / 4 yazılır: 0–1023 aralığı 0–255’lik PWM ölçeğine iner.',
    'Kesme noktası programı belirli bir satırda durdurur; Adım (F10) bir satır ilerletir. Böylece hangi satırın hangi değişkeni değiştirdiği görülür.',
  ],
  procedure: [
    'Projeyi aç; seri porttaki ortalama ve gerilimi, LED1’in akımını kaydet.',
    'Kodu aç, “toplam += ham;” satırının numarasına tıklayıp kesme noktası koy. Program durunca Değişkenler tablosunda i, ham ve toplam’ı yaz.',
    'F10 ile adım adım ilerle; döngünün ilk üç turunda toplam’ın aldığı değerleri tabloya geçir.',
    'F8 ile her turda devam et, i = 7’de toplam’ı oku ve 8’e bölerek ortalamayı elle bul.',
    'Kesme noktasını kaldır, POT1’i %75 yap ve yeni gerilimi hesabınla karşılaştır.',
    'N’yi 50 yap; iki yazdırma arasındaki süre ne kadar uzadı? Önce hesapla, sonra ölç.',
  ],
  expected: [
    HEAD,
    ['Seri porttaki ortalama (konum %50)', adc(0.5), '511'],
    ['Seri porttaki gerilim (konum %75)', volt((Math.round(1023 * 0.75) * 5) / 1023), '3,75 V'],
    ['9. pinin PWM doluluğu (konum %50)', pct(Math.floor(511 / 4) / 255, 1), '%49,8'],
    ['LED’in ortalama akımı (konum %50)', mA((127 / 255) * ledI(5, 'yellow', UNO), 2), '6,05 mA'],
    ['İki yazdırma arasındaki süre', `${n(8 * 5 + 250, 0)} ms`, '291 ms'],
  ],
  errors: [
    'toplam = 0’ı loop() dışında yazmak → toplam hiç sıfırlanmaz, ortalama her turda büyür → toplam’ı döngünün başında yeniden 0 yap.',
    'toplam = ham yazmak (+= yerine) → yalnız son okuma kalır, sonuç gerçek değerin 1/8’i çıkar → += toplama ekler.',
    'Kesme noktasını unutup programın donduğunu sanmak → seri port ilerlemez → kesme noktasını satır numarasına tıklayarak kaldır ya da F8’e bas.',
    'i <= N yazmak → 9 okuma toplanır ama 8’e bölünür, gerilim %12,5 fazla çıkar → i < N kullan.',
  ],
  questions: [
    'POT1 %50’deyken i = 3 turunun sonunda toplam kaçtır?',
    '100 ölçümün toplamı int değişkene sığar mı?',
    'Ortalama almak ölçümü hızlandırır mı, yavaşlatır mı? Kaç ms sürer?',
    'ortalama / 4 işlemi 1023 için kaç verir? 255’i aşar mı?',
  ],
  answers: [
    'i = 0, 1, 2 ve 3 olmak üzere dört okuma toplanmıştır: 4 · 511 = 2044.',
    'Hayır: 100 · 1023 = 102300, 32767’yi aşar ve anlamsız bir sayı çıkar. Bu yüzden long kullanılır.',
    'Yavaşlatır: sekiz okuma arasında 8 · 5 = 40 ms beklenir. Yavaş değişen gerilimlerde bu sorun olmaz.',
    '1023 / 4 = 255 (tam sayı bölmesi küsuratı atar); PWM’in üst sınırına tam oturur.',
  ],
  extend: [
    'En büyük ve en küçük okumayı da saklayıp gürültü genişliğini yazdır.',
    'Girişe gerilim bölücü ekleyip 0–15 V ölçen bir voltmetre yap.',
    'Ortalamayı LED bar ya da LCD’de göster.',
  ],
};

LABS['Çalışma süresi sayacı (değişken türleri)'] = {
  aim: 'Kartın kaç saniyedir çalıştığını saat:dakika:saniye olarak yazdırmak; unsigned long, int, bool, char ve float türlerinin hangi iş için seçildiğini ve taşmanın ne demek olduğunu görmek.',
  theory: [
    'int 16 bittir ve en çok 32767 tutar; unsigned long 32 bittir ve ≈ 4,29 milyara kadar sayar. millis() her saniye 1000 arttığı için int 32,8 saniyede taşardı.',
    'Tam sayı bölmesi küsuratı atar: 125 / 60 = 2 (dakika). % işlemi kalanı verir: 125 % 60 = 5 (saniye).',
    'saat = gecen / 3600.0 ifadesinde sayılardan biri ondalıklı olduğu için sonuç float olur: 36 s → 0,0100 saat.',
    'bool yalnız true/false tutar; ledDurum = !ledDurum LED’i her turda tersine çevirir. char tek karakter saklar (burada iki nokta).',
    'delay(500) nedeniyle her 0,5 s’de bir satır yazılır; LED iki turda bir aynı duruma döner, periyodu 1 s’dir. LED akımı (5 − 2,2) / 245 ≈ 11,4 mA’dir.',
  ],
  procedure: [
    'Projeyi aç; ilk beş satırı oku. Sure, Tur ve Saat değerlerinin nasıl ilerlediğini not et.',
    'LED1’in akımını ve yanıp sönme periyodunu ölç.',
    'Seri portta “Sure 00:00:10” yazan ilk satırdaki tur sayısını oku ve 10 / 0,5 + 1 ile karşılaştır.',
    'Simülasyon hızını 100× yap, bir dakika geçince “00:01:00” yazıldığını doğrula.',
    'Kodda unsigned long gecen satırını int gecen = (int)(millis() - baslangic) / 1000; yap ve 33. saniyeden sonra ne yazdığını gör.',
    '3600.0’ı 3600 yap: “Saat” neden hep 0.0000 kalıyor? Kodu geri al.',
  ],
  expected: [
    HEAD,
    ['LED akımı', mA(ledI(5, 'green', UNO)), '11,5 mA'],
    ['Yanıp sönme periyodu', sec(2 * 0.5), '1,00 s'],
    ['“Sure 00:00:10” yazan ilk satırdaki tur', n(10 / 0.5 + 1, 0), '21'],
    ['36. saniyede “Saat” değeri', n(36 / 3600, 4), '0,0100'],
  ],
  errors: [
    'Süreyi int değişkende tutmak → 32,8 s sonra değer eksiye döner, süre anlamsız görünür → millis() için unsigned long kullan.',
    'gecen / 3600 yazmak → tam sayı bölmesi, bir saat dolana kadar 0 verir → 3600.0 yaz.',
    'char ayrac = ":" (çift tırnak) yazmak → gerçek derleyici hata verir, simülatörde ayraç yerine anlamsız bir karakter çıkar → tek karakter tek tırnakla yazılır: \':\'.',
    'Saniyeyi % 60 almadan yazdırmak → 75. saniyede 00:01:75 görünür → kalan işlemini kullan.',
  ],
  questions: [
    'gecen = 3725 ise ekranda ne yazar?',
    'millis() kaç gün sonra sıfırlanır?',
    'tur değişkeni int. Bu programda kaç saat sonra taşar?',
    'LED’in açık mı kapalı mı olduğunu int ile de tutabilirdik. Neden bool?',
  ],
  answers: [
    '3725 / 3600 = 1 saat; (3725 / 60) % 60 = 2 dakika; 3725 % 60 = 5 saniye → 01:02:05.',
    '4294967296 ms ≈ 49,7 gün.',
    'Saniyede 2 tur: 32767 / 2 ≈ 16384 s ≈ 4,6 saat.',
    'bool niyeti açıkça gösterir (yalnız iki değer) ve 2 bayt yerine 1 bayt yer tutar.',
  ],
  extend: [
    'Süreyi LCD’nin sağ üst köşesinde gösteren bir kronometre yap; butonla başlat/durdur.',
    'Dış bir RTC modülü (DS3231) ekleyip elektrik kesilse de doğru saati göster.',
    '24 saati geçince gün sayısını da yazdır.',
  ],
};

LABS['Pil test cihazı: if / else if ile üç LED'] = {
  aim: '9 V pilin gerilimini iki eşit dirençle yarıya indirip Arduino ile ölçmek ve if / else if zinciriyle yeşil (iyi), sarı (zayıf) ya da kırmızı (bitmiş) LED yakmak.',
  theory: [
    'Arduino girişi en çok 5 V ölçer. 10 kΩ + 10 kΩ bölücü pili yarıya indirir: 9 V → 4,5 V.',
    'Kod, okunan gerilimi 2 ile çarparak gerçek pil gerilimini bulur.',
    'if / else if zincirinde koşullar yukarıdan aşağı denenir; ilk doğru olan çalışır, kalanı atlanır. Bu yüzden önce 8,0 V, sonra 7,0 V sınanır.',
    'Bölücü pilden 9 V / 20 kΩ = 0,45 mA çeker: ölçüm pili yormaz, ama pilin yük altındaki durumunu da göstermez.',
    'Seçilen LED’in akımı (5 − V_LED) / 245’tir: yeşil ≈ 11,4 mA, sarı ≈ 12,0 mA.',
  ],
  design: [
    ['Pil gerilimi', 'A0 gerilimi', 'Sonuç'],
    ['8,0 V ve üstü', '4,0 V ve üstü', 'IYI, yeşil'],
    ['7,0–8,0 V', '3,5–4,0 V', 'ZAYIF, sarı'],
    ['1,0–7,0 V', '0,5–3,5 V', 'BITMIS, kırmızı'],
    ['1,0 V’un altı', '0,5 V’un altı', 'PIL YOK, LED yanmaz'],
  ],
  procedure: [
    'Projeyi aç; seri porttaki pil gerilimini, A0’ın gerilimini ve yanan LED’i kaydet.',
    'V1’in gerilimini 8,5 – 8,0 – 7,5 – 7,0 – 6,5 V yap; her değerde yazılan sonucu ve yanan LED’i tabloya yaz.',
    '9 V’ta ve 7,5 V’ta yanan LED’in akımını oku.',
    'V1’in akımını oku. Cihaz pile takılı unutulsa 500 mAh’lik pil kaç günde boşalır?',
    'V1’in iç direncini 30 Ω yap (yaşlı pil): sonuç değişiyor mu? Pilin uçlarına 100 Ω’luk bir yük ekleyip yeniden bak.',
    'Kodda ilk iki pil bloğunun yerini değiştir (önce v >= 7.0 bloğu gelsin): 9 V’ta hangi LED yanıyor? Nedenini açıkla.',
  ],
  expected: [
    HEAD,
    ['A0 gerilimi (pil 9 V)', volt((9 * 10000) / 20001.5), '4,50 V'],
    ['Seri porttaki pil gerilimi (pil 9 V)', volt(((Math.round((4.5 / 5) * 1023) * 5) / 1023) * 2), '9,00 V'],
    ['Pilden çekilen akım (pil 9 V)', mA(9 / 20001.5, 3), '0,450 mA'],
    ['Yeşil LED akımı (pil 9 V)', mA(ledI(5, 'green', UNO)), '11,5 mA'],
    ['Sarı LED akımı (pil 7,5 V)', mA(ledI(5, 'yellow', UNO)), '12,1 mA'],
  ],
  errors: [
    'Pili bölücüsüz A0’a bağlamak → 9 V, 5 V sınırını aşar; gerçekte Arduino’nun girişi bozulur → bölücüyü atlama.',
    'Pilin − ucunu Arduino’nun GND’sine bağlamamak → ortak referans olmaz, okunan değer anlamsızdır → eksileri birleştir.',
    'Kodda * 2.0’ı unutmak → 9 V’luk yeni pil 4,5 V okunur ve “BITMIS” yazılır → bölme oranını geri çarp.',
    'else kullanmadan ayrı ayrı if yazmak → 9 V’ta hem yeşil hem sarı yanar, çünkü 9 aynı zamanda 7’den büyüktür → else if zinciri kur.',
  ],
  questions: [
    'Pil 7,9 V iken hangi LED yanar? A0’da kaç volt vardır?',
    'Pil tam 8,0 V iken program 8.00 yazdığı hâlde neden ZAYIF der?',
    'Bu cihaz 12 V’luk aküyü ölçebilir mi?',
    'Bölücüyü 100 Ω + 100 Ω yapsaydık ne olurdu?',
    'Boştaki gerilim neden pilin sağlığını tek başına göstermez?',
  ],
  answers: [
    'Sarı: 7,9 < 8,0 ama 7,0’dan büyük. A0’da 3,95 V vardır.',
    'ADC 4,0 V’u 818 okur; geri çevrilince 818 · 5 / 1023 · 2 ≈ 7,996 V çıkar. Yazarken 8.00’a yuvarlanır ama karşılaştırma yuvarlanmamış sayıyla yapılır ve 8,0’dan küçüktür.',
    'Hayır; A0’a 6 V gelir. 20 kΩ + 10 kΩ gibi üçe bölen bir bölücü ve kodda * 3.0 gerekir.',
    'Pil 9 / 200 = 45 mA vermek zorunda kalırdı: yük altında ölçüm gibi daha gerçekçi olurdu, ama pil 11 saatte biterdi.',
    'Yaşlı pilin iç direnci büyür; boşta gerilimi iyi görünür ama akım çekilince hızla düşer. Gerçek test cihazları bu yüzden kısa süre yük uygular.',
  ],
  extend: [
    'Transistörle açılan 100 Ω’luk bir yük ekle: önce boşta, sonra yükte ölçüp iç direnci hesaplat.',
    'Pil seçimi için buton ekle: 9 V ve 1,5 V kipleri olsun, eşikleri değiştirsin.',
    'Sonucu LCD’de yüzde olarak göster.',
  ],
};

LABS['Gereksinimden prototipe: üç LED’li el feneri'] = {
  aim: '“3 kalem pil, üç beyaz LED, LED başına ≈ 15 mA, en az 40 saat” gereksiniminden yola çıkıp direnci hesaplamak, prototipi ölçmek ve gereksinimlerin karşılanıp karşılanmadığını sınamak.',
  theory: [
    'Tasarım süreci: gereksinimi sayıyla yaz → hesapla → standart parça seç → ölç → gereksinimle karşılaştır.',
    'Direnç: R = (4,5 − 3,1) / 0,015 ≈ 93 Ω. Standart dizide en yakın değer 100 Ω’dur; akım biraz azalır ama LED ve pil rahatlar.',
    'Üç LED paraleldir ve her birinin kendi direnci vardır; pilin iç direnci (0,45 Ω) üçünün toplam akımını taşır: I = (4,5 − 3,1) / (100 + 3 · 0,45) ≈ 13,8 mA.',
    'Çalışma süresi ≈ kapasite / akım = 2000 mAh / 42 mA ≈ 48 saat: 40 saatlik gereksinim karşılanır.',
    'Pil 3,9 V’a inince dirence yalnız 0,8 V kalır. Beyaz LED 8 mA’de 3,1 V yerine ≈ 3,05 V istediğinden ölçülen akım hesaptan ≈ %6 fazla çıkar.',
  ],
  design: [
    ['Büyüklük', 'Değer', 'Nasıl seçildi'],
    ['Hesaplanan direnç', `${n(1.4 / 0.015, 0)} Ω`, '(4,5 − 3,1) / 15 mA'],
    ['Seçilen direnç', '100 Ω', 'E12’de bir üst değer'],
    ['Toplam akım', mA((3 * 1.4) / 101.35), '3 · 13,8'],
    ['Tahmini süre', `${n(2000 / ((3000 * 1.4) / 101.35), 0)} saat`, '2000 mAh / toplam akım'],
    ['Direncin gücü', `${n((1.4 / 101.35) ** 2 * 100 * 1000, 0)} mW`, '¼ W fazlasıyla yeterli'],
  ],
  procedure: [
    'Gereksinim notunu oku ve ölçmeden önce akımı, süreyi kendin hesapla.',
    'Projeyi aç; LED1’in akımını, R1’in gerilimini ve A1’deki toplam akımı kaydet.',
    'Ölçülen toplam akımla süreyi yeniden hesapla: 2000 / I. Gereksinim sağlanıyor mu?',
    'Pilin gerilimini 3,9 V yap (yarı boşalmış piller) ve toplam akımı ölç; ışık ne kadar azaldı?',
    'Üç direnci 47 Ω yapıp akımı ve süreyi bul: hangi gereksinim artık karşılanmıyor?',
    'LED’lerden birini sil: öbür ikisinin akımı neden biraz artıyor? Farkı µA mertebesinde ölç.',
  ],
  expected: [
    HEAD,
    ['Bir LED’in akımı', mA(1.4 / 101.35), '14,0 mA'],
    ['Toplam akım (A1)', mA((3 * 1.4) / 101.35), '42,0 mA'],
    ['R1 gerilimi', volt((100 * 1.4) / 101.35), '1,40 V'],
    ['Toplam akım (pil 3,9 V)', mA((3 * 0.8) / 101.35), '25,0 mA'],
    ['Süre gereksinimi (en az 40 saat)', 'karşılanır', 'karşılanır'],
  ],
  errors: [
    'Üç LED’i tek dirençle paralel bağlamak → gerilimi en düşük LED akımın çoğunu alır, parlaklık eşit olmaz → her LED’e ayrı direnç koy.',
    'LED’leri seri bağlamak → 3 · 3,1 = 9,3 V gerekir, 4,5 V’ta hiçbiri yanmaz → düşük gerilimde paralel kol kullan.',
    'Direnci 10 Ω’a düşürüp “daha parlak” yapmak → akım 40 mA sınırını aşar, LED’ler yanar → LED’in en büyük akımını veri sayfasından kontrol et.',
    'Süreyi yalnız bir LED’in akımıyla hesaplamak → 143 saat gibi yanlış bir sonuç çıkar → pil toplam akımı verir, üç kolu topla.',
  ],
  questions: [
    'Gereksinim 60 saate çıkarılsa LED başına akım en çok kaç mA olabilir? Direnç kaç Ω olur?',
    '3 kalem pil yerine tek 9 V pil (500 mAh) kullanmak neden kötü bir seçimdir?',
    'Piller 3,9 V’a inince ışık neden bu kadar azalıyor, oysa gerilim yalnız %13 düştü?',
    'Prototip gereksinimi karşıladı. Ürüne geçmeden önce başka neyi sınardın?',
  ],
  answers: [
    '2000 / 60 ≈ 33 mA toplam, LED başına ≈ 11 mA: R = 1,4 / 0,011 ≈ 127 Ω. 120 Ω biraz az kalır (11,5 mA, 58 saat); bir üst değer 150 Ω seçilir (9,2 mA, 72 saat).',
    'Gerilimin üçte ikisi dirençte ısıya gider ve 500 mAh, 42 mA ile yalnız ≈ 12 saat dayanır.',
    'LED gerilimi neredeyse sabittir; dirence kalan pay 1,4 V’tan 0,8 V’a, yani %40’tan fazla iner. Akımı bu pay belirler.',
    'Pil gerilimi en yüksekken (yeni alkali pillerde 4,8 V’a yakın) akımı, düşme ve ısınma dayanımını, anahtarın ömrünü ve farklı LED’lerle yayılımı (toleransı).',
  ],
  extend: [
    'İki konumlu anahtarla “yarım ışık” kademesi ekle ve süresini hesapla.',
    'Pilin kapasitesini 2000 mAh yapıp “Gerçekçi boşalma”yı aç, simülasyonu hızlandır ve toplam akımın kaç saatte yarıya indiğini ölç.',
    'Malzeme listesini çıkarıp toplam maliyeti ve en pahalı parçayı bul.',
  ],
};

LABS['Güvenilir buton: dış pull-up ve RC debounce'] = {
  aim: 'Butonu dış 10 kΩ pull-up direnci, 100 nF kondansatör ve 30 ms’lik yazılım beklemesiyle bağlayıp her basışın tam bir kez sayıldığı, gürültüye dayanıklı bir giriş kurmak.',
  theory: [
    'Pin INPUT kipindedir; iç pull-up kapalıdır. Boştaki pini 5 V’ta tutan parça dıştaki 10 kΩ’dur (R1). Olmasaydı pin havada kalır ve rasgele okunurdu.',
    'Basılıyken R1’den 5 V / 10 kΩ = 0,5 mA geçer. İç pull-up’ın 0,14 mA’ine göre bu akım parazite daha dayanıklıdır.',
    'C1, buton bırakılınca R1 üzerinden dolar: τ = 10 kΩ · 100 nF = 1 ms. Birkaç yüz mikrosaniyelik gürültü darbeleri pin gerilimini yeterince değiştiremez.',
    'Basınca C1 butonun küçük direncinden hemen boşalır; yani RC yalnız bırakma kenarını yavaşlatır. Basma anındaki sıçramayı yazılımdaki delay(30) ve ikinci okuma süzer.',
    'Simülatörün zaman adımı 0,5 ms’dir; 1 ms’lik eğri kaba görünür. C1 = 10 µF yapılınca τ = 0,1 s olur ve dolma eğrisi rahatça izlenir.',
  ],
  design: [
    ['Büyüklük', 'Değer', 'Nasıl seçildi'],
    ['R1', '10 kΩ', 'Basılıyken 0,5 mA: küçük tüketim, sağlam seviye'],
    ['C1', '100 nF', 'τ = 1 ms: insan için anında, gürültü için yavaş'],
    ['Yazılım beklemesi', '30 ms', 'Tipik sıçrama süresinden (birkaç ms) uzun'],
  ],
  procedure: [
    'Projeyi aç; Pinler tablosunda 2. pinin INPUT kipinde ve 5 V’ta olduğunu gör.',
    'Butona üç kez bas; “BASILDI: 1, 2, 3” satırlarını ve LED’in her basışta durum değiştirdiğini doğrula.',
    'Buton basılıyken R1’in akımını, LED1 yanarken akımını kaydet.',
    'R1’i sil ve butona basıp bırak: pin artık 5 V’a dönebiliyor mu? Geri al.',
    'C1’i 10 µF yap, Canlı Ölçümler’de 2. pini izle; butonu bıraktıktan sonra gerilimin 3,16 V’a (5 V’un %63’ü) çıkma süresini ölç.',
    'C1 = 10 µF iken butona hızlı hızlı bas: bazı basışlar neden sayılmıyor? C1’i 100 nF’a geri al.',
  ],
  expected: [
    HEAD,
    ['2. pin gerilimi (buton boşta)', volt(5), '5,00 V'],
    ['R1 akımı (buton basılı)', mA(5 / 10000, 3), '0,500 mA'],
    ['2. pinin 3,16 V’a dolma süresi (C1 = 10 µF)', sec(10000 * 10e-6), '0,10 s'],
    ['LED akımı (1. basıştan sonra)', mA(ledI(5, 'red', UNO)), '12,7 mA'],
    ['Üç basıştan sonra sayaç', '3', '3'],
  ],
  errors: [
    'R1’i GND’ye bağlamak → pin boşta da 0 V okunur, basış hiç algılanmaz → pull-up direnci 5 V’a gider.',
    'C1’i pin ile 5 V arasına seri koymak → pin bırakıldığında yalnız kısa bir darbe görür → kondansatör pin ile GND arasında durur.',
    'C1’i 100 µF gibi büyük seçmek → τ = 1 s olur, art arda basışlar kaçar → τ’yu birkaç ms’de tut.',
    'Yazılım beklemesini kaldırmak → simülatörde fark görülmez, gerçek butonda basma anındaki sıçramalar birkaç kez sayılabilir → 20–50 ms’lik ikinci kontrolü bırak.',
  ],
  questions: [
    'Buton bırakıldıktan kaç ms sonra pin HIGH eşiğini (3,0 V) geçer? (C1 = 100 nF)',
    'Buton basılınca C1’in boşalması neden bu kadar hızlı? Akım tehlikeli olur mu?',
    'Buton 3 metrelik kabloyla uzağa konursa R1 ve C1 neden daha da önemli olur?',
    'R1 yerine 1 kΩ kullanmanın iyi ve kötü yanı nedir?',
  ],
  answers: [
    't = −τ · ln(1 − 3 / 5) = 1 ms · 0,916 ≈ 0,9 ms.',
    'Boşalma yolu butonun çok küçük direncidir. Depolanan enerji ½ · 100 nF · 25 ≈ 1,25 µJ kadar az olduğundan buton zarar görmez; büyük kondansatörde araya 100 Ω eklenir.',
    'Uzun kablo anten gibi çevredeki gürültüyü toplar. Düşük dirençli pull-up ve kondansatör bu gürültüyü bastırır.',
    'İyi: pin seviyesi daha sağlam ve kenar daha hızlı. Kötü: basılıyken 5 mA harcar ve aynı C1 ile τ 0,1 ms’ye iner, süzme zayıflar.',
  ],
  extend: [
    'Butonu kesme (attachInterrupt) ile oku ve RC süzgecin burada neden daha önemli olduğunu tartış.',
    'Pinin önüne Schmitt tetikleyici (74HC14) koyup yavaş yükselen kenarı keskinleştir.',
    'Aynı devreyi delikli kart üzerinde kurup ürünleştirilmiş bir buton modülü tasarla.',
  ],
};

export default LABS;
