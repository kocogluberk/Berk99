// Föy partisi les-a: seviye 1–6 dersleri (biçim: index.js).
// Kuram sütunu dosyadaki formüllerle hesaplanır; simülasyon sütunu ölçülmüştür, tests/labs-les-a.test.js yeniden ölçer.
// Derslerin uygulama adımlarındaki soruların cevabı açık edilmesin diye föyler aynı devrede başka değerlerle çalışır.
import { LED_COLORS, BJT_MODELS, NMOS_MODELS } from '../parts/semi.js';
import { ldrR, ntcR } from '../parts/basic.js';

const tr = (s) => String(s).replace('.', ',').replace('-', '−');
/** Sabit ondalıklı sayı: n(2.5) → "2,50" */
const n = (v, d = 2) => tr(v.toFixed(d));
const PRE = [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n']];
/** Üç anlamlı basamak ve SI ön eki: q(0.0144, 'A') → "14,4 mA" */
const q = (v, u, d = 3) => {
  const [m, p] = PRE.find(([k]) => Math.abs(v) >= k * 0.99995) || PRE.at(-1);
  const s = (v / m).toPrecision(d);
  return `${tr(s.includes('e') ? Math.round(v / m) : s)} ${p}${u}`;
};
/** Oran → yüzde: pct(0.603) → "%60,3" */
const pct = (x, d = 1) => `%${n(x * 100, d)}`;
const par = (...r) => 1 / r.reduce((s, x) => s + 1 / x, 0);
const HEAD = ['Ölçüm', 'Kuram', 'Simülasyon'];
const VF = (c) => LED_COLORS[c].vf; // LED’in 20 mA’deki ileri gerilimi

const LABS = {};

// ================================================================== Seviye 1

// ---- 1.1: 9 V / 30 Ω yerine 3 V ve 6 V, 25 Ω ve 50 Ω
{
  const R = 25;
  const [i3, i6, i50] = [3 / R, 6 / R, 6 / 50];
  const Q = i6 * 30;
  LABS['l1-elektrik'] = {
    lab: {
      aim: 'Pil, anahtar ve ampulden oluşan en basit devrede akımın yalnız kapalı yolda aktığını görmek; pilin gerilimini ve ampulün direncini değiştirip akımın nasıl değiştiğini ampermetreyle ölçmek.',
      theory: [
        'Akım (I), telin kesitinden bir saniyede geçen yük miktarıdır: I = Q / t. Birimi amperdir (A); 1 A = 1000 mA.',
        'Gerilim (V), yükleri iten farktır ve hep iki nokta arasında ölçülür. İtme büyürse aynı ampulden daha çok akım geçer.',
        'Direnç (R), yolun akıma gösterdiği zorluktur; birimi ohmdur (Ω). Üçü arasındaki bağ I = V / R’dir (ayrıntısı Ders 2.1’de).',
        'Akım için kapalı bir yol gerekir. Anahtar açıkken pilin gerilimi yerinde durur, akım ise sıfırdır.',
        'Ampulün gücü, yani saniyede ışığa ve ısıya çevirdiği enerji P = V · I’dır; birimi watt’tır (W).',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Pil gerilimi', '3 V, sonra 6 V', 'Tam iki katı: akımdaki değişim kolay görülür'],
        ['Ampulün direnci', '25 Ω, sonra 50 Ω', 'Direnç iki katına çıkınca akımın ne yaptığını görmek için'],
        ['Ampermetrenin yeri', 'Ampulden sonra, yolun üstünde', 'Akım aletin içinden geçmek zorunda olmalı'],
      ],
      procedure: [
        'Dersin devresini aç. Ampulü seç ve Özellikler’de direncini 25 Ω yap; pili seçip gerilimini 3 V yap. Anahtar açık kalsın.',
        'Ampermetreye bak: anahtar açıkken okuma sıfır, ampul sönüktür. Bunu tablonun üstüne not et.',
        'Anahtara iki kez tıklayıp devreyi kapat. Ampermetredeki akımı mA olarak kaydet.',
        'Pilin gerilimini 6 V yap ve akımı yeniden kaydet. Gerilim iki katına çıkınca akım kaç katına çıktı?',
        'Ampulü seç, Özellikler’deki Gerilim, Akım ve Güç değerlerini yaz. Gerilim ile akımı çarp ve Güç değeriyle karşılaştır.',
        'Pil 6 V’ta kalsın; ampulün direncini 50 Ω yap ve akımı bir kez daha oku.',
        'Direnci 25 Ω’a geri al. Bu akımla 30 saniyede ampulden kaç coulomb yük geçtiğini Q = I · t ile hesapla.',
      ],
      expected: [
        HEAD,
        ['Akım (3 V, 25 Ω ampul)', q(i3, 'A'), '120 mA'],
        ['Akım (6 V, 25 Ω ampul)', q(i6, 'A'), '240 mA'],
        ['Akım (6 V, 50 Ω ampul)', q(i50, 'A'), '120 mA'],
        ['Ampulün gücü (6 V, 25 Ω)', q(6 * i6, 'W'), '1,44 W'],
        ['30 s’de geçen yük (6 V, 25 Ω)', q(Q, 'C'), '7,20 C'],
        ['Anahtar açıkken ampul', 'Akım yok, ampul sönük', 'Akım yok, ampul sönük'],
      ],
      errors: [
        'Anahtarı kapatmayı unutmak → ampermetre sıfırda kalır, ampul yanmaz → anahtara iki kez tıkla; kablolardaki akım parçacıkları hareket etmeye başlamalı.',
        'Ampermetreyi ampulün iki ucuna bağlamak → ampul söner, ekranda yüzlerce amper görünür; çünkü ampermetrenin direnci neredeyse sıfırdır → aleti yolun üstüne, ampulle art arda bağla.',
        `Ekrandaki ${n(i6)} A değerini ${n(i6)} mA diye yazmak → sonuç 1000 kat küçük çıkar → amperi miliampere çevirirken 1000 ile çarp: ${q(i6, 'A')}.`,
        'Ampulün direncini 50 Ω’da unutup güç ya da yük hesabına geçmek → değerler beklenenin yarısı çıkar → her adımın başında pil ve ampul değerini Özellikler’den kontrol et.',
      ],
      questions: [
        'Ampermetreyi ampulden sonraya değil de anahtar ile ampulün arasına koysaydın okuma değişir miydi?',
        `Pil 6 V’tayken ampulün direncini 25 Ω’dan 50 Ω’a çıkarınca akım neden 3 V’taki ilk okumaya eşit çıktı?`,
        'Pil 3 V’tan 6 V’a çıkınca ampulün gücü kaç katına çıkar? Neden iki katına değil?',
        `240 mA akım 1 dakikada kaç coulomb yük taşır?`,
        'Pilin + ucuna bağlı tek bir kablo ampulü neden yakmaz?',
      ],
      answers: [
        'Hayır. Tek yollu devrede akım her noktada aynıdır; ampul akımı harcamaz, yalnız enerjisini alır.',
        `Gerilim de direnç de iki katına çıktı: 6 / 50 = 3 / 25 = ${n(i3)} A. Akımı belirleyen, gerilimin dirence oranıdır.`,
        `Dört katına çıkar: 3 V’ta 3 × ${n(i3)} = ${n(3 * i3)} W, 6 V’ta 6 × ${n(i6)} = ${n(6 * i6)} W. Çünkü gerilimle birlikte akım da iki katına çıkar ve ikisi çarpılır.`,
        `Q = I · t = ${n(i6)} × 60 = ${n(i6 * 60, 1)} C.`,
        'Akımın pile geri dönebileceği bir yol yoktur. Yük + uçtan çıkıp − uca dönemezse devre açık kalır ve akım sıfır olur.',
      ],
      extend: [
        'Parçalar’dan ikinci bir 25 Ω ampul ekleyip ilkinin arkasına, aynı yolun üstüne bağla. Akımın ve iki ampulün parlaklığının ne olduğunu ölç.',
        'Pili 1,5 V’tan 9 V’a 1,5 V’luk adımlarla artırıp her adımda akımı yaz; değerleri kareli kâğıda çizince bir doğru elde ediyor musun?',
      ],
    },
    uses: [
      'El feneri, bisiklet lambası ve buzdolabının iç aydınlatması: hepsi kaynak, anahtar ve lambadan oluşan bu devredir.',
      'Elektrik teknisyeni bir cihazın çektiği akımı ölçüp etiketindeki değerle karşılaştırarak arıza arar.',
      'Telefonun pil ekranındaki “mA” değeri, pilden o anda çekilen akımı gösterir.',
      'Otomobil servisinde farın sönük yanması, hattaki gerilim ve akım ölçülerek bulunur.',
    ],
    extend: [
      'Aynı ölçümleri Ders 2.1’de Ohm yasasıyla, grafiğin eğimini kullanarak yeniden yorumla.',
      'Bir telefon şarj cihazının ve bir el fenerinin etiketindeki V ve A değerlerini bul; her birinin gücünü P = V · I ile hesapla.',
      'Araçlar sekmesindeki sözlükten “konvansiyonel akım” ile elektron hareketi arasındaki farkı oku ve bir cümleyle özetle.',
    ],
  };
}

// ---- 1.2: 6 V pil, 12 Ω ampul, 1 A sigorta; kısa devre 15 A’lik sigortayla ölçülür
{
  const [E, r, RL, RF] = [6, 0.5, 12, 0.05];
  const RW = 8e-3; // altı kablo ve iki kapalı anahtar, her biri 1 mΩ
  const iN = E / (r + RF + RL);
  const iS = E / (r + RF + RW);
  LABS['l1-kisadevre'] = {
    lab: {
      aim: 'Aynı ampulü açık, kapalı ve kısa devre durumlarında çalıştırmak; her durumda akımı ve gerilimi ölçüp sigortanın değerinin neden normal akımın biraz üstünde seçildiğini göstermek.',
      safety: [
        'Kısa devre deneyi yalnız simülasyon içindir. Gerçek bir pilin uçlarını telle ya da anahtarla birleştirme: pil ve teller hızla ısınır, lityum piller tutuşabilir.',
        'Atan bir sigortayı daha büyük değerlisiyle ya da telle değiştirme. Bu deneydeki 15 A’lik sigorta, korumasız devrede ne olduğunu ölçmek için bilerek yanlış seçilmiştir.',
      ],
      theory: [
        'Kapalı devrede akım ampulden geçer ve onu ampulün direnci sınırlar: I = E / (R + r). Burada r, pilin kendi içindeki küçük dirençtir (iç direnç).',
        'Açık devrede yol kopuktur; akım sıfırdır ama pilin gerilimi kopukluğun iki ucu arasında durur.',
        'Kısa devrede akım, ampulün yanından geçen neredeyse dirençsiz yoldan döner. Onu yalnız iç direnç, sigorta ve kabloların direnci sınırlar.',
        'Sigorta kaynağa yakın ve seri bağlanan ince bir teldir; akım değerini aşınca eriyip devreyi açar. Değeri normal akımın üstünde, kablonun taşıyabileceği akımın altında seçilir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Pil', '6 V, iç direnç 0,5 Ω', 'Kısa devre akımını iç direnç sınırlar; değeri bilinmeli'],
        ['Ampul', '12 Ω', `Normal akım ${q(iN, 'A')}: 1 A’lik sigortanın yarısı kadar`],
        ['Sigorta', '1 A, sonra 15 A', '1 A korur; 15 A ise kısa devre akımından büyük olduğu için hiç atmaz ve ölçüm yapılabilir'],
      ],
      procedure: [
        'Pilin gerilimini 6 V, ampulün direncini 12 Ω, sigortanın atma akımını 1 A yap. S1 ve S2 açık olsun.',
        'Parçalar’dan bir Voltmetre ekle, uçlarını S1’in iki ucuna bağla ve gerilimi yaz. Ampulün akımının sıfır olduğunu da not et.',
        'S1’i kapat. Ampul yanınca ampulü seçip akımını kaydet; voltmetrenin sıfıra yakın bir değere indiğini gör.',
        'S2’yi de kapat. Sigortanın attığını ve ekrandaki uyarıda hangi akımda attığını oku.',
        'S2’yi aç, sigortayı seç, “Sigortayı değiştir” düğmesine bas ve bu kez atma akımını 15 A yap.',
        'S2’yi yeniden kapat. Sigortayı seçip kısa devre akımını, pili seçip uç gerilimini kaydet. Ampulün söndüğüne dikkat et.',
        'S2’yi aç, sigortayı yeniden 1 A yap ve ampulün normal yandığını doğrula.',
      ],
      expected: [
        HEAD,
        ['Açık S1’in uçları arasındaki gerilim', q(E, 'V'), '6,00 V'],
        ['Normal çalışma akımı', q(iN, 'A'), '478 mA'],
        ['1 A’lik sigorta (S1 ve S2 kapalı)', 'Atar, akım kesilir', 'Atar, akım kesilir'],
        ['Kısa devre akımı (15 A sigortayla)', q(iS, 'A'), '10,8 A'],
        ['Kısa devrede pilin uç gerilimi', q(iS * (RF + RW), 'V'), '624 mV'],
      ],
      errors: [
        'Sigortayı değiştirmeden önce S2’yi açmamak → yeni sigorta da anında atar → önce kısa devrenin nedenini kaldır, sonra sigortayı değiştir.',
        'Sigortanın değerini normal akımın altında seçmek (örneğin 0,4 A) → S1 kapanır kapanmaz, hiçbir arıza yokken atar → değeri normal akımın üstünde seç.',
        'Voltmetreyi S1’in uçları yerine ampulün uçlarına bağlamak → anahtar açıkken 0 V okunur ve “pil bitmiş” sanılır → açık yerin iki ucunu ölç; pilin gerilimi oradadır.',
        'Ampul sönünce ampulün bozulduğunu düşünmek → ampulü değiştirmek işe yaramaz → uçlarındaki gerilimi ölç; kısa devrede neredeyse sıfırdır, sorun ampulde değil paralel yoldadır.',
      ],
      questions: [
        'Açık anahtarın uçlarında pilin bütün gerilimi görülürken ampulün uçlarında neden 0 V vardır?',
        'Kısa devrede akım neden sonsuz olmaz? Bu devrede onu en çok hangi direnç sınırlıyor?',
        'Kısa devre sırasında pilin içinde kaç watt ısı açığa çıkar?',
        'Bu devre için 0,4 A, 1 A ve 15 A’lik sigortalardan hangisini seçersin? Neden?',
        'S2’nin yolu 0,002 Ω, ampulünki 12 Ω ise akımın ne kadarı ampulden geçer?',
      ],
      answers: [
        'Akım akmadığı için ampulde gerilim düşmez (V = I · R = 0). Pilin gerilimi, akımın atlayamadığı kopuk yerin iki ucuna kalır.',
        `Yolda hâlâ küçük dirençler vardır: 0,5 Ω iç direnç, 0,05 Ω sigorta ve birkaç miliohm kablo. Akım 6 / ${n(r + RF + RW, 3)} ≈ ${n(iS, 1)} A olur; en büyük pay pilin iç direncinindir.`,
        `P = I² · r = ${n(iS, 1)}² × 0,5 ≈ ${n(iS * iS * r, 0)} W. Avuç içi kadar bir pil için çok büyük bir ısıdır; gerçekte pil hızla ısınır.`,
        `1 A. Normal akım ${q(iN, 'A')} olduğu için 0,4 A’lik sigorta boşuna atar; 15 A’lik ise ${n(iS, 1)} A’lik kısa devrede bile atmaz, yani korumaz.`,
        `Akım yollara dirençleriyle ters orantılı bölünür: ampulün payı 0,002 / 12,002 ≈ ${pct(0.002 / 12.002, 3)}. Ampul bu yüzden söner.`,
      ],
      extend: [
        'S2’nin yerine 1 Ω’luk bir direnç koyup “kısmi kısa devre” dene: akım 1 A’i aşıyor mu, sigorta atıyor mu?',
        'Pil modelini 9 V pil (iç direnç 1,5 Ω) ve Li-ion 18650 (0,08 Ω) yapıp kısa devre akımlarını hesapla ve ölç. Hangisi daha tehlikeli?',
      ],
    },
    uses: [
      'Evdeki otomatik sigortalar: aynı hatta fazla cihaz takılınca ya da kablo kısa devre olunca devreyi açar.',
      'Otomobillerdeki renkli bıçak sigortalar: her hat (far, radyo, cam motoru) kendi sigortasıyla korunur.',
      'Multimetrenin akım girişindeki küçük cam sigorta, alet yanlışlıkla kaynağa paralel bağlanınca aleti korur.',
      'Pilli aletlerin ve powerbank’lerin koruma devresi, kısa devrede çıkışı elektronik olarak keser.',
    ],
    extend: [
      'El Kitabı’nın “Hızlı başvuru” bölümündeki araçla bir priz hattı için kablo kesiti ve sigorta seçimini incele; “sigorta kabloyu korur” sözünü açıkla.',
      'Kaçak akım rölesinin sigortadan farkını El Kitabı’ndan araştır: hangisi insanı, hangisi kabloyu korur?',
      'Ders 1.5’te pilin iç direncini ölçmeyi öğrendikten sonra buraya dön ve kısa devre akımını o ölçümden tahmin et.',
    ],
  };
}

// ---- 1.3: R1 = 4,7 kΩ, R2 = 3,3 kΩ
{
  const [E, R1, R2] = [9, 4700, 3300];
  const I = E / (R1 + R2);
  LABS['l1-multimetre'] = {
    lab: {
      aim: 'Bir multimetreyle aynı devrede gerilim, akım ve direnç ölçmek; her ölçümün neden farklı bağlandığını ve yanlış bağlantının neye yol açtığını görmek.',
      safety: ['Multimetre A kademesindeyken uçlarını pile, adaptöre ya da prize dokundurma: alet neredeyse bir tel gibidir, kısa devre olur. Şebeke geriliminde (230 V) ölçüm yetkili kişinin işidir.'],
      theory: [
        'Gerilim iki nokta arasındaki farktır. Voltmetre bu iki noktaya köprü gibi, yani paralel bağlanır; iç direnci çok büyük olduğundan (10 MΩ) devreden neredeyse hiç akım almaz.',
        'Akım, telin içinden geçen miktardır. Ölçmek için devre bir yerden açılır ve alet araya, yani seri konur; iç direnci çok küçüktür (0,1 Ω).',
        'Ohmmetre parçaya kendi 1 mA’lik akımını verir, oluşan gerilimi ölçer ve R = V / I’yı hesaplar. Bu yüzden parça başka bir kaynağa bağlı olmamalıdır.',
        'Seri bağlı iki dirençten aynı akım geçer: I = E / (R1 + R2). Her birinin gerilimi I · R’dir ve toplamları pilin gerilimini verir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Pil', '9 V (iç direnç 0)', 'Dersin pili'],
        ['R1', '4,7 kΩ', 'Gerilimin büyük payını alsın'],
        ['R2', '3,3 kΩ', 'R1’den belirgin biçimde farklı, ayırt etmesi kolay'],
      ],
      procedure: [
        'R1’i 4,7 kΩ, R2’yi 3,3 kΩ yap. Multimetre V ⎓ kademesinde olsun.',
        'Kablo aracıyla kırmızı ucu R1’in pil tarafındaki ucuna, siyah ucu öbür ucuna bağla ve gerilimi kaydet.',
        'Prob kablolarını silip R2’nin iki ucuna taşı, gerilimini kaydet. İki okumayı topla ve pilin gerilimiyle karşılaştır.',
        'Prob kablolarını sil, kademeyi A yap. R1 ile R2 arasındaki kabloyu sil, kırmızı ucu R1’e, siyah ucu R2’ye bağla ve akımı kaydet.',
        'Pilden gelen iki kabloyu da sil: devre artık enerjisiz. Kademeyi Ω yap, probları R1’in iki ucuna bağla ve direncini oku.',
        'R1 ile R2’yi yeniden bir kabloyla birleştir, probları baştaki ve sondaki uçlara bağla: toplam direnci oku.',
        'İşin bitince kademeyi V ⎓’ye geri al. Bu, gerçek alette de en iyi alışkanlıktır.',
      ],
      expected: [
        HEAD,
        ['R1’in gerilimi (V ⎓, paralel)', q(I * R1, 'V'), '5,29 V'],
        ['R2’nin gerilimi (V ⎓, paralel)', q(I * R2, 'V'), '3,71 V'],
        ['Devre akımı (A, araya seri)', q(I, 'A'), '1,12 mA'],
        ['R1 (Ω, devreden ayrık)', q(R1, 'Ω'), '4,70 kΩ'],
        ['R1 + R2 (Ω, pil ayrık)', q(R1 + R2, 'Ω'), '8,00 kΩ'],
      ],
      errors: [
        'A kademesinde pilin iki ucuna dokunmak → multimetrenin sigortası atar, ekranda FUSE yazar → multimetreyi seçip “Sigortayı değiştir”e bas; akımı hep yüke seri ölç.',
        'Direnci pil bağlıyken ölçmek → ekranda anlamsız bir değer görünür, “devrede enerji var” uyarısı çıkar → önce pilin kablolarını ayır.',
        'Problar ters bağlı → okuma eksi işaretli çıkar → değerin büyüklüğü doğrudur; artı görmek için kırmızı ucu + tarafa al.',
        'Akım ölçerken R1–R2 kablosunu silmeyi unutmak → akım alete uğramadan kablodan geçer, okuma sıfıra yakın çıkar → devreyi gerçekten aç; tek yol aletin içinden olmalı.',
      ],
      questions: [
        'R1 ve R2’nin gerilimlerinin toplamı neden pilin gerilimine eşittir?',
        'Akımı R1 ile R2 arasında değil, R2 ile pilin − ucu arasında ölçseydin sonuç değişir miydi?',
        'Voltmetrenin iç direnci 10 MΩ değil 10 kΩ olsaydı R2’nin gerilimi kaç volt okunurdu?',
        'Ohmmetre R1 + R2’yi ölçerken direncin uçlarında kaç volt oluşur?',
        'Ölçtüğün gerilim ile akımdan R1’in direncini nasıl bulursun? Ohmmetreyle bulduğunla karşılaştır.',
      ],
      answers: [
        `Pilin verdiği enerjinin tamamı iki dirençte bırakılır: ${n(I * R1)} + ${n(I * R2)} = ${n(E)} V.`,
        'Hayır. Seri devrede tek yol vardır; akım her noktada aynıdır.',
        `R2’ye 10 kΩ paralel gelirdi: 3,3 kΩ ∥ 10 kΩ ≈ ${q(par(R2, 1e4), 'Ω')}. Okuma 9 × ${n(par(R2, 1e4) / 1000)} / (4,7 + ${n(par(R2, 1e4) / 1000)}) ≈ ${n((E * par(R2, 1e4)) / (R1 + par(R2, 1e4)))} V olur; alet ölçtüğü şeyi bozardı.`,
        `V = I · R = 1 mA × ${n((R1 + R2) / 1000, 1)} kΩ = ${n((R1 + R2) / 1000, 1)} V.`,
        `R1 = V / I = ${n(I * R1)} V / ${n(I * 1000, 3)} mA ≈ 4,7 kΩ. Ohmmetrenin gösterdiğiyle aynı; ohmmetre de zaten bu bölmeyi yapar.`,
      ],
      extend: [
        'Ayarlar’daki “Parça toleransları” seçeneğini aç ve R1 ile R2’yi yeniden ölç. Yazılı değerden yüzde kaç sapmışlar?',
        'Devreye üçüncü bir direnç ekle; üç gerilimi tahmin edip sonra ölç.',
      ],
    },
    uses: [
      'Elektrik ve elektronik teknisyeninin günlük işi: pil dolu mu, kablo kopuk mu, parça akım çekiyor mu sorularının cevabı bu üç ölçümdür.',
      'Otomobilde akü gerilimi ve kontak kapalıyken çekilen kaçak akım multimetreyle ölçülür.',
      'Robot ve maket yaparken sigorta, anahtar ve lehim bağlantıları süreklilik kademesiyle denetlenir.',
      'Üretim hattında biten kartların belirli noktalarındaki gerilim ölçülüp kontrol listesine yazılır.',
    ],
    extend: [
      'Tamir sekmesindeki bir arızayı multimetreyle bul: önce gerilimi ölç, sonra enerjiyi kesip direnci.',
      'Ders 2.4’te bölücüyü yükleyince ne olduğunu gördükten sonra voltmetrenin iç direncinin neden büyük olduğunu yeniden açıkla.',
      'Gerçek bir multimetrenin kılavuzunda doğruluk payının (ör. ±%0,5 + 2 basamak) nasıl yazıldığını araştır.',
    ],
  };
}

// ---- 1.4: 680 Ω, 12 kΩ, 330 kΩ
{
  const [A, B, C] = [680, 12e3, 330e3];
  LABS['l1-direnc'] = {
    lab: {
      aim: 'Dirençlerin değerini renk bantlarından okuyup ohmmetreyle doğrulamak; toleransın gerçek değeri ne kadar kaydırabildiğini ölçmek.',
      theory: [
        'Dört bantlı dirençte ilk iki bant rakam, üçüncü bant çarpan (kaç sıfır ekleneceği), dördüncü bant toleranstır. Altın bant ±%5 demektir.',
        'Renklerin sırası: siyah 0, kahverengi 1, kırmızı 2, turuncu 3, sarı 4, yeşil 5, mavi 6, mor 7, gri 8, beyaz 9.',
        'Tolerans, üretimdeki kaçınılmaz sapmadır: ±%5’lik 1000 Ω’luk bir direnç 950 Ω ile 1050 Ω arasında herhangi bir değerde olabilir.',
        'Telin direnci boyuyla artar, kalınlığıyla azalır: R = ρ · L / A. Uç uca bağlanan dirençler daha uzun bir tel gibidir; değerleri toplanır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Birinci direnç', '680 Ω', 'Çarpanı kahverengi (bir sıfır): küçük değer'],
        ['İkinci direnç', '12 kΩ', 'Çarpanı turuncu (üç sıfır): kiloohm bölgesi'],
        ['Üçüncü direnç', '330 kΩ', 'Çarpanı sarı (dört sıfır): büyük değer'],
      ],
      procedure: [
        'Üç direnci sırayla seç ve değerlerini 680 Ω, 12 kΩ ve 330 kΩ yap. Kamerayı yaklaştırıp gövdelerindeki yeni bantları gör.',
        'Her direncin bant renklerini soldan sağa yaz ve değerini renk tablosundan kendin hesapla; Özellikler’e bakma.',
        'Multimetre Ω kademesinde kalsın. Problarını birinci direncin iki ucuna bağla, okumayı kaydet.',
        'Prob kablolarını silip sırayla ikinci ve üçüncü dirence taşı; okumaları tabloya yaz.',
        'Birinci direncin bir ucunu ikincinin bir ucuna kabloyla bağla. Probları boşta kalan iki uca bağlayıp toplam direnci oku.',
        'Ayarlar’dan “Parça toleransları” seçeneğini aç ve yalnız ikinci direnci yeniden ölç. Değer %5’lik aralığın içinde mi?',
        'Seçeneği kapat; okumanın yazılı değere döndüğünü gör.',
      ],
      expected: [
        HEAD,
        ['Mavi – gri – kahverengi – altın', q(68 * 10, 'Ω'), '680 Ω'],
        ['Kahverengi – kırmızı – turuncu – altın', q(12 * 1e3, 'Ω'), '12,0 kΩ'],
        ['Turuncu – turuncu – sarı – altın', q(33 * 1e4, 'Ω'), '329 kΩ'],
        ['İlk ikisi uç uca (seri)', q(A + B, 'Ω'), '12,7 kΩ'],
        ['İkinci direnç, toleranslar açık', `${n((B * 0.95) / 1000, 1)} ile ${n((B * 1.05) / 1000, 1)} kΩ arası`, 'Aralığın içinde, 12 kΩ’dan farklı'],
      ],
      errors: [
        'Bantları ters yönden okumak → altınla başlayan, tabloda karşılığı olmayan bir sayı çıkar → direnci çevir; altın ya da gümüş bant hep sondadır.',
        'Çarpan bandını üçüncü rakam sanmak (12 kΩ’u “123” okumak) → ölçümle yaklaşık yüz kat fark çıkar → üçüncü bandı “kaç sıfır” diye oku.',
        'Tek probu bağlayıp ölçmek → ekranda değer yerine aralık dışı işareti görünür → iki prob da direncin iki ayrı ucunda olmalı.',
        'Direnci devreye bağlıyken ölçmek → paralel yollar yüzünden okuma olması gerekenden küçük çıkar → en az bir ucunu ayır.',
      ],
      questions: [
        'Yeşil – kahverengi – turuncu – altın bantlı direnç kaç ohmdur, gerçek değeri hangi aralıkta olabilir?',
        '330 kΩ ölçümü neden 330 değil de 329 kΩ’a yakın çıktı? (İpucu: multimetrenin de bir iç direnci var.)',
        'Uç uca bağlı 680 Ω ile 12 kΩ’un toplamı neden 12 kΩ’a bu kadar yakın?',
        '10 metrelik bir telin direnci 0,4 Ω ise aynı telin 25 metresi kaç ohm olur?',
        'Üretici neden her değerde (ör. 685 Ω) direnç üretmez?',
      ],
      answers: [
        `51 × 1000 = 51 kΩ; ±%5 payla ${n(51 * 0.95, 1)} ile ${n(51 * 1.05, 1)} kΩ arasındadır.`,
        `Aletin kendi yolu dirence paraleldir. Ölçüm girişinin 100 MΩ’luk yolu 330 kΩ’u yaklaşık %${n((1 - par(C, 1e8) / C) * 100, 1)} küçük gösterir: ${n(par(C, 1e8) / 1000, 0)} kΩ. Küçük dirençlerde bu etki görünmez.`,
        `680 Ω toplamın yalnız ${pct(A / (A + B), 0)}’i kadardır: 12 000 + 680 = 12 680 Ω. Seri toplamda sonucu büyük direnç belirler.`,
        'Direnç uzunlukla doğru orantılıdır: 0,4 × 25 / 10 = 1,0 Ω.',
        'Zaten ±%5 sapan parçalarda 680 ile 685 Ω’u ayırmanın anlamı yoktur. E12 gibi seriler, tolerans aralıkları birbirini kapatacak biçimde seçilmiş 12 değerden oluşur.',
      ],
      extend: [
        'İki 12 kΩ’u yan yana (paralel) bağlayıp ölç. Değer neden yarıya indi? Ders 2.3’ün kapısını bu ölçümle aç.',
        'Tolerans açıkken aynı değerde beş direnç ekleyip ölç; en küçük ve en büyük değer arasındaki farkı yüzde olarak yaz.',
      ],
    },
    uses: [
      'Elektronik kart tamirinde yanmış direncin yerine konacak değer, bantlarından ya da küçük parçalarda üstündeki üç haneli koddan okunur.',
      'Hassas ölçü aletlerinde ±%1 ya da daha dar toleranslı metal film dirençler kullanılır.',
      'Uzatma kablosu ve hoparlör kablosu seçiminde telin boyu ve kesiti, direnci küçük tutmak için hesaplanır.',
      'Elektrikli ısıtıcı ve ekmek kızartma makinesinde yüksek özdirençli nikrom tel bilerek seçilir.',
    ],
    extend: [
      'Küçük yüzey montaj dirençlerdeki “103”, “472” gibi kodları araştır; renk kodundaki çarpan mantığıyla karşılaştır.',
      'Bakır ve nikrom tel için R = ρ · L / A ile 1 metrelik, 0,2 mm² kesitli telin direncini hesapla; hangisi ısıtıcı olur?',
      'Araçlar sekmesindeki renk kodu hesaplayıcısıyla beş rastgele direnç üret ve kendini sına.',
    ],
  };
}

// ---- 1.5: 5 Ω ampul
{
  const [E, r, R] = [1.5, 0.15, 5];
  const iS = (2 * E) / (R + 2 * r);
  const iP = E / (R + r / 2);
  LABS['l1-pil'] = {
    lab: {
      aim: 'İki kalem pili önce seri, sonra paralel bağlayıp aynı ampulü çalıştırmak; yük altındaki gerilim düşüşünden pillerin iç direncini bulmak.',
      safety: ['Gerçekte eski ve yeni pilleri ya da farklı tip pilleri birlikte kullanma. Paralel bağlantıda pillerden biri ters takılırsa iki pil birbirini kısa devre eder ve hızla ısınır.'],
      theory: [
        'Seri bağlantıda bir pilin + ucu ötekinin − ucuna gider; gerilimler ve iç dirençler toplanır.',
        'Paralel bağlantıda + uçlar birbirine, − uçlar birbirine bağlanır; gerilim tek pilinki kadar kalır, akım iki pile bölünür ve iç direnç yarıya iner.',
        'Gerçek bir pil, ideal kaynak ile ona seri küçük bir iç direnç (r) gibi davranır. Yük bağlanınca uç gerilimi V = E − I · r olur.',
        'İç direnç doğrudan ohmmetreyle ölçülmez. Boştaki gerilim (E) ile yük altındaki gerilim (V) ve akım (I) ölçülür: r = (E − V) / I.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Piller', '2 × AA, 1,5 V, 0,15 Ω', 'Dersin pilleri'],
        ['Ampul', '5 Ω', 'Akım büyüsün ki iç dirençteki kayıp rahat okunsun'],
      ],
      procedure: [
        'Ampulün direncini 5 Ω yap. İki pili seri bağla: birinci pilin − ucunu ikincinin + ucuna götür. Ampulü henüz bağlama.',
        'Multimetreyi V ⎓ kademesinde pil grubunun iki dış ucuna bağla ve boştaki gerilimi yaz (E).',
        'Ampulü de aynı iki uca bağla. Gerilimin düştüğünü gör ve yeni değeri yaz (V).',
        'Ampulü seçip akımını oku. r = (E − V) / I ile iki pilin toplam iç direncini hesapla.',
        'Piller arasındaki kabloyu sil. − uçları birbirine, + uçları birbirine bağla: paralel bağlantı. Ampul yine grubun uçlarında olsun.',
        'Ampulün gerilimini ve parlaklığını kaydet; seri bağlantıyla karşılaştır.',
        'Pilleri tek tek seçip verdikleri akımı oku. İkisinin toplamı ampulün akımına eşit mi?',
      ],
      expected: [
        HEAD,
        ['Boşta seri iki pil', q(2 * E, 'V'), '3,00 V'],
        ['Seri iki pil, 5 Ω ampulün gerilimi', q(iS * R, 'V'), '2,83 V'],
        ['Ölçümden bulunan toplam iç direnç', q(2 * r, 'Ω'), '303 mΩ'],
        ['Paralel iki pil, 5 Ω ampulün gerilimi', q(iP * R, 'V'), '1,48 V'],
        ['Paralelde bir pilin verdiği akım', q(iP / 2, 'A'), '148 mA'],
      ],
      errors: [
        'Seri bağlarken + ucu + uca birleştirmek → gerilimler birbirini götürür, ampul hiç yanmaz, voltmetre 0 V’a yakın gösterir → bir pilin + ucunu ötekinin − ucuna götür.',
        'Paralel bağlarken uçları çaprazlamak → piller birbirini kısa devre eder, çok büyük akım akar → + ile +’yı, − ile −’yi birleştir.',
        'Boştaki gerilime bakıp pil dolu demek → yorgun pil boşta sağlam görünür ama yük bağlanınca gerilimi çöker → ölçümü mutlaka yük altında yap.',
        'E ile V’yi aynı anda, ampul bağlıyken ölçmek → ikisi de aynı çıkar, r sıfır bulunur → E’yi ampul ayrıkken ölç.',
      ],
      questions: [
        'Ampul 5 Ω yerine 1 Ω olsaydı seri grubun uç gerilimi kaç volta düşerdi?',
        'Paralel bağlantıda ampulün gerilimi neden tek pildekinden biraz daha yüksektir?',
        'Her pil 2500 mAh ise seri ve paralel bağlantıda ampul yaklaşık kaç saat yanar?',
        'Dört pili ikişerli iki seri kol yapıp paralel bağlasan gerilim ve iç direnç ne olur?',
        'Ölçtüğün iç direnç neden 0,30 Ω’dan biraz büyük çıktı?',
      ],
      answers: [
        `I = 3 / (1 + 0,3) = ${n(3 / 1.3)} A; V = ${n(3 / 1.3)} V. Akım büyüdükçe iç dirençte daha çok gerilim kaybolur.`,
        `Akım iki pile bölündüğü için kayıp yarıya iner: tek pilde ${n((E * R) / (R + r), 3)} V, paralelde ${n(iP * R, 3)} V.`,
        `Seri: akım ${n(iS * 1000, 0)} mA, kapasite 2500 mAh → ≈ ${n(2500 / (iS * 1000), 1)} saat. Paralel: ${n(iP * 1000, 0)} mA, 5000 mAh → ≈ ${n(5000 / (iP * 1000), 0)} saat; ama ampul çok daha sönük yanar.`,
        'Gerilim 3 V olur (kollar paralel, kol içi seri). Bir kolun iç direnci 0,30 Ω, iki kol paralel olunca 0,15 Ω; kapasite de iki katına çıkar.',
        'Ölçüm, pillerin iç direncine aradaki kabloların direncini de katar. Simülatörde her kablo 1 mΩ’dur; üç kablo 3 mΩ eder.',
      ],
      extend: [
        'Pillerin birinde “Gerçekçi boşalma”yı aç, simülasyon hızını 1000× yap ve ampul sönükleşirken gerilimi izle.',
        'Pil modelini AAA (0,25 Ω) ve CR2032 düğme pil (15 Ω) yapıp 5 Ω ampulle uç gerilimini ölç; düğme pilin neden ampul yakamadığını açıkla.',
      ],
    },
    uses: [
      'Kumanda ve oyuncaklardaki pil yuvaları: iki, üç ya da dört pil çoğunlukla seri dizilir.',
      'Dizüstü bilgisayar ve elektrikli bisiklet bataryaları: hücreler hem seri (gerilim için) hem paralel (kapasite için) bağlanır.',
      'Araç servisinde akü, marş anındaki gerilim düşüşüne bakılarak sınanır; büyük düşüş yıpranmış aküyü gösterir.',
      'Pil test cihazları, pili kısa süre yükleyip gerilim düşüşünden iç direncini hesaplar.',
    ],
    extend: [
      'Ders 10’daki pil kapasitesi ve Li-ion şarj konusuna bak; “3S2P” gibi batarya adlarının ne anlattığını yaz.',
      'Evindeki bir cihazın pil sayısından çalışma gerilimini tahmin et ve etiketinden kontrol et.',
      'Üniversite düzeyindeki Thevenin eşdeğeri (seviye 14) bu dersin genel hâlidir: her kaynak bir gerilim ve bir seri dirençle anlatılabilir. Tanımını oku.',
    ],
  };
}

// ================================================================== Seviye 2

// ---- 2.1: R = 330 Ω, 2/4/8 V; sonra 5 V ve 1,25 kΩ
{
  const R = 330;
  LABS['l2-ohm'] = {
    lab: {
      aim: 'Aynı direnci üç farklı gerilimle besleyip akımı ölçmek, noktaların bir doğru üzerine düştüğünü göstermek ve direncin değerini bu doğrunun eğiminden bulmak.',
      theory: [
        'Ohm yasası: bir dirençten geçen akım, uçlarındaki gerilimle doğru orantılıdır. I = V / R; gerilim iki katına çıkarsa akım da iki katına çıkar.',
        'Yatay eksene gerilim, dikey eksene akım yazılırsa noktalar sıfırdan geçen bir doğru oluşturur. Doğrunun eğimi 1 / R’dir; dik doğru küçük, yatık doğru büyük direnç demektir.',
        'İki ölçümden direnç şöyle bulunur: R = ΔV / ΔI. Fark almak, aletin sıfır kaymasını da ortadan kaldırır; tek ölçümden daha güvenilirdir.',
        'Birim kısayolu: volt ÷ kiloohm = miliamper. Örneğin 9 V ÷ 3 kΩ = 3 mA.',
        'Ohm yasası direnç gibi doğrusal parçalar içindir. LED ve diyotun akım–gerilim çizgisi doğru değildir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Direnç', '330 Ω, 1 W', `En yüksek gerilimde bile ${q(64 / R, 'W')} harcar; 1 W’lık gövde ısınmaz`],
        ['Gerilimler', '2 V, 4 V, 8 V', 'Her adım öncekinin iki katı; orantı gözle görülür'],
        ['İkinci deney', '5 V, 1,25 kΩ', 'Akımı önceden hesaplayıp ölçümle sınamak için'],
      ],
      procedure: [
        'R1’i seçip direncini 330 Ω yap. Voltmetre R1’in uçlarında, ampermetre yolun üstünde kalsın.',
        'Güç kaynağını 2 V’a ayarla. Voltmetre ve ampermetredeki değerleri aynı satıra yaz.',
        'Gerilimi 4 V, sonra 8 V yap; her birinde iki aleti de oku.',
        'Üç noktayı kareli kâğıda işaretle: yatay eksen V, dikey eksen mA. Cetvelle noktalardan geçen doğruyu çiz; sıfırdan geçiyor mu?',
        'İlk ve son nokta arasındaki gerilim farkını akım farkına böl. Bulduğun sayı R1’in yazılı değerine ne kadar yakın?',
        '5 V ve 1,25 kΩ için akımı kâğıt üstünde hesapla ve yaz.',
        'R1’i 1,25 kΩ, kaynağı 5 V yap; ölçtüğün akımı hesabınla karşılaştır.',
      ],
      expected: [
        HEAD,
        ['Akım (2 V, 330 Ω)', q(2 / R, 'A'), '6,06 mA'],
        ['Akım (4 V, 330 Ω)', q(4 / R, 'A'), '12,1 mA'],
        ['Akım (8 V, 330 Ω)', q(8 / R, 'A'), '24,2 mA'],
        ['I–V doğrusunun eğiminden direnç', q((8 - 2) / (8 / R - 2 / R), 'Ω'), '330 Ω'],
        ['Akım (5 V, 1,25 kΩ)', q(5 / 1250, 'A'), '4,00 mA'],
      ],
      errors: [
        'Voltu kiloohma bölüp sonucu amper sanmak → 5 / 1,25 = 4 A gibi imkânsız bir akım çıkar → V ÷ kΩ = mA olduğunu hatırla; ya da her şeyi Ω ve A’e çevir.',
        'Ampermetreyi direncin iki ucuna bağlamak → akım aletin içinden geçer, okuma yüzlerce ampere fırlar → ampermetre yolun içine, voltmetre uçlara bağlanır.',
        'Eğimi ters almak (ΔI / ΔV’yi direnç sanmak) → 0,003 gibi küçük bir sayı çıkar → o sayı iletkenliktir (1 / R); direnç için ΔV / ΔI al.',
        'Direnci 1,25 kΩ yaparken kutuya 1,25 yazmak → akım amperler düzeyine çıkar → alanın birimine bak; 1,25 kΩ = 1250 Ω.',
      ],
      questions: [
        '330 Ω’luk doğru ile 1,25 kΩ’luk doğruyu aynı grafiğe çizsen hangisi daha yatık olur?',
        'Bu dirençten 30 mA geçmesi için kaynak kaç volt olmalı?',
        'Uçlarında 8 V, içinden 1,6 mA olan bir direncin değeri nedir?',
        'Doğru neden sıfır noktasından geçer?',
        'Ampermetrenin 0,01 Ω’luk iç direnci 330 Ω’luk ölçümü yüzde kaç bozar?',
      ],
      answers: [
        '1,25 kΩ’luk doğru. Eğim 1 / R olduğu için büyük direnç yatık doğru verir: aynı gerilimde daha az akım.',
        `V = I · R = 0,030 × 330 = ${n(0.03 * R, 1)} V.`,
        `R = V / I = 8 / 0,0016 = 5000 Ω, yani 5 kΩ. Kısayolla: 8 V ÷ 1,6 mA = 5 kΩ.`,
        'Gerilim yoksa yükü iten bir şey de yoktur; I = 0 / R = 0.',
        `0,01 / 330 = ${pct(0.01 / R, 3)}. Fark edilmeyecek kadar küçük; ama 0,1 Ω’luk bir telin direncini ölçmeye kalksan %10 olurdu.`,
      ],
      extend: [
        'Direnç yerine kırmızı LED’i 330 Ω ile seri bağla, kaynağı 1 V’tan 6 V’a birer volt artır ve LED’in kendi gerilimi ile akımını çiz. Doğru çıkıyor mu?',
        'R1’e aynı değerde ikinci bir direnç paralel bağla; yeni doğrunun eğimini ölç ve Ders 2.3’e hazırlan.',
      ],
    },
    uses: [
      'Elektrikli ısıtıcı ve ütü tasarımında, istenen akımı verecek telin direnci bu bağıntıyla seçilir.',
      'Fabrika bakım ekibi bir ısıtıcının sağlam olup olmadığını, direncini ölçüp etiketindeki akımdan hesaplanan değerle karşılaştırarak anlar.',
      'Akım ölçen devreler küçük ve bilinen bir dirençteki gerilimi ölçer, akımı I = V / R ile bulur.',
      'LED, röle ve sensör bağlarken seri direncin değeri her zaman bu formülden çıkar.',
    ],
    extend: [
      'Araçlar sekmesindeki Ohm yasası hesaplayıcısıyla beş değer üret; yanıtları önce kendin hesapla.',
      'Ders 3.3’te aynı grafiği LED için düşün: neden LED’e doğrudan Ohm yasası uygulanamaz?',
      'Isınan bir ampul telinin direncinin neden arttığını araştır; I–V eğrisi nasıl bükülür?',
    ],
  };
}

// ---- 2.2: 9 V; 150 Ω, 330 Ω, 470 Ω
{
  const [E, R1, R2, R3] = [9, 150, 330, 470];
  const Rt = R1 + R2 + R3;
  const I = E / Rt;
  LABS['l2-seri'] = {
    lab: {
      aim: 'Üç seri dirençte akımın her noktada aynı, gerilimlerin toplamının ise pil gerilimine eşit olduğunu ölçerek göstermek; devre bir yerden koptuğunda gerilimin nereye gittiğini bulmak.',
      theory: [
        'Seri devrede tek yol vardır; her parçadan aynı akım geçer. Dirençler toplanır: R_eş = R₁ + R₂ + R₃.',
        'Ortak akım I = E / R_eş’tir. Her direncin gerilimi V = I · R olduğundan büyük direnç büyük pay alır.',
        'Kirchhoff’un gerilim yasası: kapalı bir döngüde düşen gerilimlerin toplamı, kaynağın verdiği gerilime eşittir.',
        'Döngü bir yerden koparsa akım sıfır olur. Dirençlerde gerilim düşmez ve pilin bütün gerilimi kopuk yerin iki ucunda görünür; arıza aramanın temel ipucu budur.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Pil', '9 V', 'Dersin 12 V’undan farklı, taşınabilir aletlerde sık görülen gerilim'],
        ['R1, R2, R3', '150 Ω, 330 Ω, 470 Ω', 'Üçü de standart (E12) ve birbirinden belirgin farklı'],
        ['En çok ısınan', `R3: ${q(I * I * R3, 'W')}`, '¼ W’ın yarısının altında, güvenli'],
      ],
      procedure: [
        'Pili 9 V, dirençleri sırasıyla 150 Ω, 330 Ω ve 470 Ω yap.',
        'Toplam direnci ve akımı hesaplayıp yaz. Sonra üç direnci tek tek seç, Özellikler’deki akımları karşılaştır.',
        'Multimetreyi V ⎓ kademesinde R1’in iki ucuna bağla ve gerilimi kaydet.',
        'Prob kablolarını silip sırayla R2 ve R3’ün uçlarına taşı; değerleri yaz.',
        'Üç gerilimi topla; pilin gerilimiyle farkını yaz.',
        'R2 ile R3 arasındaki kabloyu sil. Multimetreyi bu boşluğun iki yanına (R2’nin boş ucu ile R3’ün boş ucu) bağla ve oku.',
        'Kabloyu yeniden bağla, akımın geri geldiğini gör.',
      ],
      expected: [
        HEAD,
        ['Akım (her noktada)', q(I, 'A'), '9,47 mA'],
        ['R1’in gerilimi (150 Ω)', q(I * R1, 'V'), '1,42 V'],
        ['R2’nin gerilimi (330 Ω)', q(I * R2, 'V'), '3,13 V'],
        ['R3’ün gerilimi (470 Ω)', q(I * R3, 'V'), '4,45 V'],
        ['Üç gerilimin toplamı', q(I * Rt, 'V'), '9,00 V'],
        ['R2–R3 kablosu sökülünce boşluğun gerilimi', q(E, 'V'), '9,00 V'],
      ],
      errors: [
        'Probları R1’in başı ile R2’nin sonuna bağlayıp “R2’nin gerilimi” demek → 4,55 V okunur, toplam pilden büyük çıkar → iki prob da aynı direncin iki ucunda olmalı.',
        'Akımın R1’den sonra azaldığını varsaymak → R3 için küçük bir gerilim hesaplanır, ölçüm tutmaz → seri devrede akım tektir; azalan şey noktaların gerilimidir.',
        'Bir prob boşta kalmış → multimetre sıfıra yakın ya da oynak bir değer gösterir → her iki prob kablosunun da direncin ucuna oturduğunu kontrol et.',
        'Kablo kopukken dirençlerin uçlarını ölçüp “pil bitmiş” demek → hepsinde 0 V görülür → önce pilin uçlarını, sonra kopuk olabilecek her bağlantının iki yanını ölç.',
      ],
      questions: [
        'R3’ün payını akımı hiç hesaplamadan nasıl bulursun?',
        'Kablo sökülünce boşlukta neden 9 V görüldü de dirençlerde görülmedi?',
        'Üç dirence dördüncü olarak 50 Ω eklersen akım kaç miliamper olur?',
        'Dirençlerin sırasını değiştirsen gerilimleri değişir mi?',
        'Pil 9 V yerine 4,5 V olursa R2’nin gerilimi ne olur?',
      ],
      answers: [
        `Oranla: V₃ = E · R₃ / R_eş = 9 × 470 / 950 = ${n(I * R3)} V.`,
        'Kopuk devrede akım sıfırdır; V = I · R dirençlerde 0 verir. Gerilimlerin toplamı yine 9 V olmak zorunda olduğundan tamamı boşlukta kalır.',
        `R_eş = 950 + 50 = 1000 Ω → I = 9 / 1000 = ${n((E / 1000) * 1000, 1)} mA.`,
        'Hayır. Akım aynı ve V = I · R yalnız direncin kendi değerine bağlıdır. Değişen, ara noktaların pilin − ucuna göre gerilimidir.',
        `Yarıya iner: ${n((I * R2) / 2)} V. Oranlar sabit kaldığı için bütün gerilimler pille birlikte küçülür.`,
      ],
      extend: [
        'R3’ün yerine 1,9 V’luk kırmızı LED koy. Dirençlerde kalan gerilimi ve akımı önce hesapla, sonra ölç.',
        'R2’yi potansiyometreyle değiştirip konumu çevirirken R1’in geriliminin nasıl değiştiğini tabloya yaz.',
      ],
    },
    uses: [
      'Asansör ve makinelerde emniyet şalterleri seri bağlanır: kapılardan biri açılırsa devre kopar, makine durur.',
      'Zayıf akım arızalarında teknisyen, kopuk bağlantıyı iki yanındaki gerilimi ölçerek bulur.',
      'LED şeritlerin her parçasında üç LED ve bir direnç seridir; şerit bu yüzden yalnız belirli noktalardan kesilir.',
      'Pil yuvalarındaki yaylar da seridir: tek bir paslı yay bütün cihazı durdurur.',
    ],
    extend: [
      'Eski yılbaşı ışıklarında bir ampul yanınca neden hepsinin söndüğünü ve üreticilerin bunu nasıl çözdüğünü araştır.',
      'Ders 2.4’e geçmeden önce: iki seri dirençle 9 V’tan 3 V nasıl alınır? Değerlerini kendin seç.',
      'Seviye 14’teki çevre akımları yönteminin ilk adımını oku; bu dersteki döngü denklemini tanıyacaksın.',
    ],
  };
}

// ---- 2.3: 60 Ω, 30 Ω, 15 Ω ampuller
{
  const [E, A, B, C] = [6, 60, 30, 15];
  const Re = par(A, B, C);
  LABS['l2-paralel'] = {
    lab: {
      aim: 'Üç ampulü aynı iki noktaya bağlayıp kol akımlarının toplamının ana akıma eşit olduğunu göstermek; bir kol sökülünce ötekilerin etkilenmediğini ölçmek.',
      theory: [
        'Paralel kolların iki ucu da aynı iki noktadadır; hepsi kaynağın gerilimini görür. Kol akımı I = V / R’dir, küçük dirençli kol daha çok akım çeker.',
        'Kirchhoff’un akım yasası: bir düğüme (birleşme noktasına) giren akım, çıkan akımların toplamına eşittir.',
        'Eşdeğer direnç: 1 / R_eş = 1 / R₁ + 1 / R₂ + 1 / R₃. Sonuç her zaman en küçük koldan da küçüktür, çünkü her kol akıma yeni bir yol açar.',
        'Eşdeğer direnç ölçümden de bulunur: kaynağın gerilimini ana hattaki akıma bölmek yeterlidir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Ampuller', '60 Ω, 30 Ω, 15 Ω', 'Her biri öncekinin yarısı: akımlar 1 : 2 : 4 oranında olmalı'],
        ['En parlak ampul', `15 Ω: ${q(36 / C, 'W')}`, 'Ampullerin 5 W’lık anma gücünün altında'],
        ['Ampermetre', 'Ana hatta, dallanmadan önce', 'Yalnız burada üç kolun toplamı okunur'],
      ],
      procedure: [
        'Ampulleri soldan sağa 60 Ω, 30 Ω ve 15 Ω yap. Pil 6 V’ta kalsın.',
        'Hesaplamadan önce parlaklık sırasını tahmin et ve yaz; sonra ekrandaki ışıkla karşılaştır.',
        'Ana hattaki ampermetreyi oku ve kaydet.',
        'Her ampulü tek tek seçip Özellikler’deki akım ve gerilimini tabloya yaz.',
        'Üç kol akımını topla ve ana akımla karşılaştır. Sonra 6 V’u ana akıma bölüp eşdeğer direnci bul.',
        'En sağdaki 15 Ω’luk ampulü sil. Ana akımı yeniden oku.',
        'Kalan iki ampulün akımına bak: silmeden önceki değerlerinden farklı mı?',
      ],
      expected: [
        HEAD,
        ['Ana hat akımı', q(E / Re, 'A'), '699 mA'],
        ['15 Ω’luk ampulün akımı', q(E / C, 'A'), '399 mA'],
        ['30 Ω’luk ampulün akımı', q(E / B, 'A'), '200 mA'],
        ['60 Ω’luk ampulün akımı', q(E / A, 'A'), '99,8 mA'],
        ['Eşdeğer direnç (6 V / ana akım)', q(Re, 'Ω'), '8,59 Ω'],
        ['Ana akım (15 Ω’luk ampul sökülünce)', q(E / par(A, B), 'A'), '300 mA'],
      ],
      errors: [
        'Dirençleri toplayıp 105 Ω bulmak → hesaplanan 57 mA, ölçülen akımın on ikide biri çıkar → paralelde dirençlerin tersleri toplanır.',
        '1 / R_eş’i bulup tersini almayı unutmak → eşdeğer 0,117 Ω sanılır → en son 1 / 0,117 işlemini yap; sonuç en küçük koldan biraz küçük olmalı.',
        'Ampermetreyi yalnız bir ampulün kolunda bırakmak → okunan değer ana akım değil, tek kolun akımıdır → ampermetre dallanmadan önce, pilin hemen yanında olmalı.',
        'Ampulün yalnız bir kablosunu sökmek yerine ortak düğümü sökmek → bütün ampuller söner → kabloyu o ampulün ucundan ayır, düğüme dokunma.',
      ],
      questions: [
        '15 Ω’luk ampulü sökünce ana akım neden tam 15 Ω’luk kolun akımı kadar azaldı?',
        'Hangi ampul en parlak? Bunu gücü hesaplayarak göster.',
        'Bu üç ampulün yanına 60 Ω’luk bir ampul daha eklesen eşdeğer direnç kaç olur?',
        'Ölçülen eşdeğer direnç neden hesaptan 0,02 Ω kadar büyük?',
        'Pilin bu devreyi 2 saat beslemesi için kapasitesi en az kaç mAh olmalı?',
      ],
      answers: [
        `Öteki kollar hâlâ 6 V gördüğü için akımları değişmez: ${n(E / Re, 3)} − ${n(E / C, 3)} = ${n(E / par(A, B), 3)} A.`,
        `15 Ω’luk: P = V² / R = 36 / 15 = ${n(36 / C, 1)} W. 30 Ω’lukta ${n(36 / B, 1)} W, 60 Ω’lukta ${n(36 / A, 1)} W.`,
        `1 / R = 1/60 + 1/30 + 1/15 + 1/60 = 8/60 → R_eş = ${n(par(A, B, C, A), 1)} Ω.`,
        'Ampermetrenin 0,01 Ω’u ve kabloların miliohmları ampullere seri girer. 8,57 Ω’luk bir devrede bu pay yüzde birin çok altındadır.',
        `${n(E / Re, 3)} A × 2 h = ${n((E / Re) * 2 * 1000, 0)} mAh. Gerçekte pay bırakıp daha büyüğünü seçersin.`,
      ],
      extend: [
        'Pilin iç direncini 0,5 Ω yap ve 15 Ω’luk ampulü söküp tak. Bu kez öteki ampullerin parlaklığı değişiyor mu? Nedenini yaz.',
        'Her ampulün önüne kendi anahtarını koy: evdeki lambalar gibi birbirinden bağımsız çalıştır.',
      ],
    },
    uses: [
      'Evdeki prizler ve lambalar paralel bağlıdır; biri kapanınca öteki çalışmaya devam eder.',
      'Elektrik tesisatçısı bir hatta bağlanacak cihazların akımlarını toplayıp sigortayı buna göre seçer.',
      'Otomobilde farlar, radyo ve silecek aynı aküden paralel beslenir.',
      'Bilgisayar anakartında işlemcinin besleme pinleri paralel bağlanır; akım yüzlerce bacağa bölünür.',
    ],
    extend: [
      'Evindeki bir çoklu prize takılı cihazların güçlerini toplayıp 230 V’ta çektikleri akımı hesapla; prizin üstünde yazan sınırla karşılaştır.',
      'Ders 2.5’te bu üç ampulün önüne bir seri direnç konduğunu düşün: kollar artık bağımsız kalır mı?',
      'El Kitabı’nın “Dağıtım panosu” bölümünde eşzamanlılık katsayısını oku; neden bütün cihazların akımı doğrudan toplanmaz?',
    ],
  };
}

// ---- 2.4: 12 V; 22 kΩ / 10 kΩ; yük 100 kΩ ve 10 kΩ; pot %70
{
  const [E, R1, R2] = [12, 22e3, 10e3];
  const vo = (RL) => (E * par(R2, RL)) / (R1 + par(R2, RL));
  const v0 = (E * R2) / (R1 + R2);
  LABS['l2-bolucu'] = {
    lab: {
      aim: '12 V’u iki dirençle küçük bir ölçüm gerilimine bölmek, çıkışa bağlanan yükün bu gerilimi ne kadar düşürdüğünü ölçmek ve aynı işi potansiyometreyle yapmak.',
      theory: [
        'Gerilim bölücü iki seri dirençtir; çıkış alttaki direncin (R₂) uçlarından alınır: V_ç = E · R₂ / (R₁ + R₂).',
        'Formül çıkıştan akım çekilmediğinde doğrudur. Bağlanan yük (R_L) R₂’ye paralel gelir, alt kolun direncini küçültür ve çıkışı düşürür.',
        'Kural: yük R₂’nin en az 10 katı olursa düşüş küçük kalır (birkaç yüzde). Bölücü güç vermek için değil, ölçmek için kullanılır.',
        'Potansiyometre, orta ucu kayan bir dirençtir. İki dış ucu kaynağa bağlanınca orta uç 0 ile E arasında ayarlanabilen bir bölücü çıkışı olur.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Giriş', '12 V', 'Otomobil aküsünün anma gerilimi'],
        ['R1, R2', '22 kΩ, 10 kΩ', `Çıkış ${n(v0)} V: 5 V’luk bir analog girişe güvenle bağlanabilir`],
        ['Bölücü akımı', q(E / (R1 + R2), 'A'), 'Akü günlerce boşalmadan izlenebilsin'],
        ['Yükler', '100 kΩ ve 10 kΩ', 'R2’nin 10 katı ve 1 katı: kuralın iki yanı'],
      ],
      procedure: [
        'Pili 12 V, R1’i 22 kΩ, R2’yi 10 kΩ yap. Voltmetre R2’nin uçlarında kalsın; yüksüz çıkışı kaydet.',
        'R1’i seçip bölücünün pilden çektiği akımı oku.',
        'Parçalar’dan 100 kΩ’luk bir direnç ekle, iki ucunu R2’nin iki ucuna bağla. Yeni çıkışı kaydet.',
        'Eklediğin direnci 10 kΩ yap ve çıkışı bir daha oku. Yüksüz değere göre yüzde kaç düştü?',
        'Üç direnci de sil. Potansiyometrenin 1 numaralı dış ucunu pilin − ucuna, öteki dış ucunu + ucuna, orta ucunu voltmetrenin + ucuna bağla.',
        'Potansiyometrenin konumunu %70 yap ve gerilimi kaydet.',
        'Konumu %0 ve %100’e götür: çıkışın hangi iki değer arasında kaldığını yaz.',
      ],
      expected: [
        HEAD,
        ['Yüksüz çıkış', q(v0, 'V'), '3,75 V'],
        ['Bölücünün çektiği akım', q(E / (R1 + R2), 'A'), '375 µA'],
        ['Çıkış (100 kΩ yük)', q(vo(1e5), 'V'), '3,51 V'],
        ['Çıkış (10 kΩ yük)', q(vo(1e4), 'V'), '2,22 V'],
        ['Potansiyometre çıkışı (%70)', q(E * 0.7, 'V'), '8,40 V'],
      ],
      errors: [
        'Voltmetreyi R1’in uçlarına bağlamak → 8,25 V okunur, beklenenin iki katından fazla → çıkış alttaki direncin, yani pilin − ucuna bağlı olanın uçlarıdır.',
        'Formülde üste R₁ yazmak → 8,25 V hesaplanır, ölçüm tutmaz → kontrol sorusu: R₂ sıfır olsaydı çıkış da sıfır olmalıydı.',
        'Bölücünün çıkışına ampul bağlamak → ampul yanmaz, çıkış neredeyse 0 V’a çöker → kiloohmluk bölücü ancak mikroamperler verir; güç için regülatör kullanılır.',
        'Potansiyometrenin bir dış ucunu ve orta ucunu kaynağa bağlamak → bir uca yaklaşınca akım aşırı büyür, potansiyometre yanabilir → kaynağa her zaman iki dış uç bağlanır.',
      ],
      questions: [
        '10 kΩ’luk yük alt kolu tam yarıya indirdi; çıkış neden yarıya değil de yaklaşık %41 düştü?',
        'Akü şarj olurken 14,4 V’a çıkarsa çıkış kaç volt olur? 5 V’luk giriş için güvenli mi?',
        'R1 ve R2’nin ikisini de 10 kat küçültsen 10 kΩ’luk yükteki çıkış ne olur? Bedeli nedir?',
        'Voltmetrenin 10 MΩ’luk iç direnci bu ölçümü bozdu mu?',
        'Potansiyometrenin konumu %70 iken çıkışa 10 kΩ bağlansa çıkış 8,40 V’ta kalır mıydı? (Potansiyometre 10 kΩ.)',
      ],
      answers: [
        `Yük R₂’yi 5 kΩ’a indirdi ama üstteki 22 kΩ aynı kaldı: 12 × 5 / 27 = ${n(vo(1e4))} V. ${n(v0)} V’a göre düşüş ${pct(1 - vo(1e4) / v0, 0)}.`,
        `14,4 × 10 / 32 = ${n(14.4 / 3.2)} V; 5 V’un altında, güvenli.`,
        `R1 = 2,2 kΩ, R2 = 1 kΩ olur; yük artık R₂’nin 10 katıdır ve çıkış ${n((E * par(1000, 1e4)) / (2200 + par(1000, 1e4)))} V’ta kalır. Bedeli, pilden sürekli 3,75 mA çekmesidir.`,
        `Hayır: 10 kΩ ∥ 10 MΩ = 9,99 kΩ. Çıkış ${n(vo(1e7), 3)} V olur, fark on binde yedi kadardır.`,
        `Hayır. Alt kol 7 kΩ ∥ 10 kΩ = ${n(par(7e3, 1e4) / 1e3)} kΩ, üst kol 3 kΩ olur: çıkış ${n((E * par(7e3, 1e4)) / (3e3 + par(7e3, 1e4)))} V’a iner.`,
      ],
      extend: [
        'R2’nin yerine LDR koy ve ortam ışığını değiştirirken çıkışı izle: Ders 3.6’daki ışık sensörünü kurmuş oldun.',
        'E12 değerlerinden, 12 V’u 3,3 V’un biraz altına bölen bir çift seç; çıkışı ölç.',
      ],
    },
    uses: [
      'Dron ve robotlarda bataryanın gerilimi, bölücüyle küçültülüp mikrodenetleyicinin analog girişinden okunur.',
      'Ses düğmesi, oyun kolu ve gaz pedalı konumunu bir potansiyometre bölücüsüyle gerilime çevirir.',
      'Osiloskobun 10× probu 9 MΩ / 1 MΩ’luk bir bölücüdür.',
      'Ayarlı güç kaynaklarında çıkış gerilimi bir bölücüyle ölçülüp geri beslenir.',
    ],
    extend: [
      'Ders 6.6’da bu bölücünün çıkışını Arduino’nun A0 pinine bağlayıp akü gerilimini ekrana yazdır.',
      '±%5 toleranslı iki dirençle çıkışın en kötü durumda hangi aralıkta kalacağını hesapla.',
      'Seviye 14’teki Thevenin eşdeğeriyle bölücünün çıkış direncinin R₁ ∥ R₂ olduğunu göster ve 10 kΩ yüklü sonucu yeniden bul.',
    ],
  };
}

// ---- 2.5: 10 V; R1 220, R2 470, R3 1 kΩ
{
  const [E, R1, R2, R3] = [10, 220, 470, 1000];
  const Rp = par(R2, R3);
  const I = E / (R1 + Rp);
  const Vp = I * Rp;
  LABS['l2-kirchhoff'] = {
    lab: {
      aim: 'Bir seri dirençle iki paralel koldan oluşan devreyi kâğıt üstünde çözmek; bütün gerilim ve akımları ölçüp Kirchhoff’un iki yasasıyla sağlamak.',
      theory: [
        'Yol: paralel grubu eşdeğeriyle değiştir, seri dirençle topla, toplam akımı bul; sonra geri dönüp her parçanın gerilim ve akımını hesapla.',
        'Paralel iki direncin eşdeğeri R₂ · R₃ / (R₂ + R₃)’tür. Toplam direnç R₁ ile bunun toplamıdır.',
        'Gerilim yasası (KGY): E = V₁ + V_p. Grup, pilin geriliminden R₁’de düşen kısmı çıkardıktan sonra kalanı görür.',
        'Akım yasası (KAY): R₁’den gelen akım düğümde ikiye ayrılır: I = I₂ + I₃. Küçük dirençli kol büyük payı alır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Pil', '10 V', 'Yüzde hesabı kolay olsun'],
        ['R1', '220 Ω', `Gücü ${q(I * I * R1, 'W')}: ¼ W’lık direnç yeter`],
        ['R2, R3', '470 Ω, 1 kΩ', 'Eşit olmayan kollar: akımın nasıl bölündüğü görülsün'],
      ],
      procedure: [
        'Pili 10 V, R1’i 220 Ω, R2’yi 470 Ω, R3’ü 1 kΩ yap. Ölçmeden önce beş bilinmeyeni (I, V₁, V_p, I₂, I₃) kâğıtta hesapla.',
        'R1’i seçip akımını ve gerilimini kaydet; bu akım toplam akımdır.',
        'Multimetreyi V ⎓ kademesinde R3’ün iki ucuna bağla ve paralel grubun gerilimini oku.',
        'Aynı ölçümü R2’nin uçlarında yap; aynı değeri bulduğunu gör.',
        'R2 ve R3’ü seçip akımlarını kaydet. İkisini topla ve R1’in akımıyla karşılaştır (KAY).',
        'R1’in gerilimi ile grubun gerilimini topla ve pille karşılaştır (KGY).',
        'Hesap ile ölçüm arasında fark varsa önce eşdeğer direnç hesabına dön.',
      ],
      expected: [
        HEAD,
        ['Toplam akım (R1’den geçen)', q(I, 'A'), '18,5 mA'],
        ['R1’in gerilimi', q(I * R1, 'V'), '4,08 V'],
        ['Paralel grubun gerilimi', q(Vp, 'V'), '5,92 V'],
        ['R2’nin akımı', q(Vp / R2, 'A'), '12,6 mA'],
        ['R3’ün akımı', q(Vp / R3, 'A'), '5,92 mA'],
        ['R1’in gücü', q(I * I * R1, 'W'), '75,5 mW'],
      ],
      errors: [
        'Üç direnci de seri sayıp 1690 Ω bulmak → hesaplanan akım 5,9 mA, ölçülen bunun üç katı → R1 ile R2’nin arasındaki noktaya R3 de bağlı; seri değiller.',
        'Kol akımlarını 10 V’u doğrudan R2 ve R3’e bölerek bulmak → toplamı 31 mA çıkar, R1’in akımını tutmaz → kollara grubun gerilimini (V_p) uygula.',
        'R3’ün akımını okumak için multimetreyi A kademesinde R3’e paralel bağlamak → R2 ve R3 kısa devre olur, R1’in akımı 45 mA’e fırlar → A kademesinde aleti kolun içine seri koy.',
        'Ara sonuçları iki basamağa yuvarlayıp zincirleme kullanmak → sağlamada yüzde birkaç fark çıkar → hesabı en az üç anlamlı basamakla taşı.',
      ],
      questions: [
        'R1 ile R2 neden seri sayılmaz?',
        'R3’ü sökersen R2’nin gerilimi artar mı, azalır mı? Kaç volt olur?',
        'R3 tamamen kısa devre olursa pilden çekilen akım kaç miliamperdir? R1’in gücü ne olur?',
        'Akım R2 ve R3 arasında hangi oranda bölünür? Dirençlerin oranıyla karşılaştır.',
        'Üç direncin güçlerini toplarsan hangi büyüklüğü bulmalısın?',
      ],
      answers: [
        'Aralarındaki düğüme üçüncü bir kol (R3) bağlıdır; R1’in akımının yalnız bir kısmı R2’den geçer. Seri olmak için akımların aynı olması gerekir.',
        `Artar. Toplam direnç büyür, akım ${q(E / (R1 + R2), 'A')} olur, R1’de daha az düşer; R2’nin gerilimi ${n((E * R2) / (R1 + R2))} V’a çıkar.`,
        `Yalnız R1 kalır: 10 / 220 = ${q(E / R1, 'A')}. Gücü ${n((E * E) / R1)} W olur; ¼ W’lık direnç bunun neredeyse iki katına zorlanır ve aşırı ısınır.`,
        `I₂ : I₃ = ${n(Vp / R2 / (Vp / R3))} : 1. Dirençlerin oranının tersi: 1000 / 470 = ${n(1000 / 470)}.`,
        `Pilin verdiği gücü: 10 V × ${n(I * 1000, 1)} mA = ${n(E * I * 1000, 0)} mW. Enerji korunur; pilin verdiği her şey dirençlerde ısıya döner.`,
      ],
      extend: [
        'R3’e seri bir 470 Ω daha ekle; devreyi yeniden çöz ve ölç.',
        'R2’nin yerine potansiyometre koyup grubun geriliminin 5 V olduğu konumu bul; hesapla karşılaştır.',
      ],
    },
    uses: [
      'Elektronik tasarımcı, bir kartın besleme hattında kaç volt kaybolacağını böyle seri–paralel sadeleştirmeyle hesaplar.',
      'Devre benzetim programları (SPICE ve bu simülatör) aynı iki yasayı matrisle çözer.',
      'Uzun kablolu aydınlatmada kablonun direnci seri, lambalar paraleldir; son lambanın neden sönük yandığı bu devreyle açıklanır.',
      'Otomobilde paslı bir şasi bağlantısı seri direnç gibi davranır: farlar yanınca göstergelerin sönükleşmesi bu devredir.',
    ],
    extend: [
      'Aynı devreyi seviye 14’teki düğüm gerilimleri yöntemiyle, tek denklemle çöz.',
      'İki pilli bir devre (iki ayrı kaynak) düşün: seri–paralel sadeleştirme neden yetmez? Ders 14.3’e bak.',
      'Tamir sekmesinde “şasi kopuk” benzeri bir arızanın belirtilerini bu devrenin sayılarıyla açıkla.',
    ],
  };
}

// ---- 2.6: 270 Ω; 6, 12 ve 15 V
{
  const R = 270;
  const P = (v) => (v * v) / R;
  const k15 = P(15) / 0.25;
  LABS['l2-guc'] = {
    lab: {
      aim: 'Bir direncin gücünün gerilimin karesiyle arttığını ölçmek; ¼ W’lık direncin ne zaman ısındığını, dumanladığını ve yandığını görüp doğru anma gücünü seçmek.',
      safety: ['Gerçekte aşırı yüklenen direnç 200 °C’yi aşabilir; çalışan devrede dirence dokunma, altına kâğıt ya da plastik koyma. Duman görürsen önce enerjiyi kes.'],
      theory: [
        'Güç, saniyede ısıya dönen enerjidir: P = V · I. Ohm yasasıyla P = V² / R ve P = I² · R biçimlerine girer.',
        'Gerilim iki katına çıkınca akım da iki katına çıkar; güç dört katı olur.',
        'Anma gücü, parçanın hasar görmeden atabildiği ısıdır. Tasarımda gücün anma değerinin yarısını geçmemesi istenir.',
        'Simülatörde direncin ısısı, gücün anma gücüne oranına 2 saniyelik zaman sabitiyle yaklaşır. Oran 1’i geçince uyarı, ısı 1,5’i geçince duman, 3’ü geçince yanma olur.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Direnç', '270 Ω, ¼ W', `15 V’ta oran ${n(k15, 1)}: yanma sınırının hemen üstü`],
        ['Gerilimler', '6 V, 12 V, 15 V', 'Sırasıyla güvenli, dumanlı ve yanan bölge'],
        ['Son deney', '270 Ω, 2 W', `Gereken en az 2 × ${n(P(15))} = ${n(2 * P(15))} W; bir üst standart değer 2 W`],
      ],
      procedure: [
        'Direnci 270 Ω yap (anma gücü ¼ W kalsın), kaynağı 6 V’a getir. Direnci seçip gücünü kaydet.',
        'Gücü ¼ W’a böl: direnç anma gücünün yüzde kaçında çalışıyor? 10 saniye bekle; uyarı çıkmamalı.',
        'Kaynağı 12 V yap ve gücü yeniden oku. 6 V’taki değerin kaç katı?',
        'Birkaç saniye bekleyip dirençten duman çıktığını gör. Yanıyor mu, yoksa dumanlı kalıyor mu?',
        'Kaynağı 15 V yap ve direncin yandığını izle. Yanan direncin akımını oku.',
        'Direnci seç, yenisiyle değiştir ve anma gücünü 2 W yap. 15 V’ta gücünü ve akımını kaydet.',
        'Kaynağı 6 V’a geri al; 2 W’lık direncin de aynı 6 V’ta aynı gücü harcadığını gör.',
      ],
      expected: [
        HEAD,
        ['Güç (6 V, 270 Ω)', q(P(6), 'W'), '133 mW'],
        ['Güç (12 V, 270 Ω)', q(P(12), 'W'), '533 mW'],
        ['12 V’ta ¼ W’lık direnç', 'Dumanlanır, yanmaz', 'Dumanlanır, yanmaz'],
        ['15 V’ta ¼ W’lık direnç', 'Yanar, akım kesilir', 'Yanar, akım kesilir'],
        ['Güç (15 V, 270 Ω, 2 W’lık direnç)', q(P(15), 'W'), '833 mW'],
        ['Akım (15 V, 270 Ω, 2 W’lık direnç)', q(15 / R, 'A'), '55,6 mA'],
      ],
      errors: [
        'Anma gücünü direncin “harcadığı güç” sanmak → 2 W’lık direncin 6 V’ta 2 W çektiği düşünülür → harcanan gücü gerilim ve direnç belirler; anma gücü yalnız dayanma sınırıdır.',
        'Yanan direnci fark etmeden ölçmeye devam etmek → akım 0, kaynak gerilimi yerinde → yanmış direnç açık devredir; değiştirip nedenini (güç hesabını) düzelt.',
        'Gerilim iki katına çıkınca gücü de iki katı saymak → 12 V için 267 mW hesaplanır, ölçüm bunun iki katı çıkar → gerilimin karesini al.',
        'P = V · I’da gerilimi volt, akımı miliamper yazıp sonucu watt sanmak → 15 × 55,6 = 834 “W” gibi bir sayı çıkar → V × mA = mW.',
      ],
      questions: [
        '¼ W’lık 270 Ω’luk direnç hangi gerilime kadar yarım güç kuralına uyar?',
        '12 V’ta direnç neden dumanlandı ama yanmadı?',
        '15 V’ta soğuk bir ¼ W’lık direncin yanması simülatörde kaç saniye sürer?',
        '2 W’lık direncin yerine paralel iki 560 Ω, ½ W’lık direnç kullansan olur mu?',
        `15 V’ta çalışan bu direnç günde 8 saat açık kalırsa 30 günde kaç kWh harcar?`,
      ],
      answers: [
        `Sınır 0,125 W: V = √(P · R) = √(0,125 × 270) = ${n(Math.sqrt(0.125 * R), 1)} V. 6 V’taki ölçüm bu sınırın çok az üstündedir.`,
        `Güç / anma gücü = ${n(P(12), 3)} / 0,25 = ${n(P(12) / 0.25)}. Isı bu değere yaklaşır: 1,5’i geçtiği için duman çıkar, 3’e ulaşamadığı için yanmaz.`,
        `Isı ${n(k15)} · (1 − e^(−t/2)) eğrisiyle artar. 3’e ulaşma süresi t = −2 · ln(1 − 3 / ${n(k15)}) ≈ ${n(-2 * Math.log(1 - 3 / k15), 1)} s.`,
        `Eşdeğer 280 Ω olur; toplam güç ${n(225 / 280, 2)} W, direnç başına ${n(225 / 560, 2)} W. ½ W’lık gövdenin ${pct(225 / 560 / 0.5, 0)}’i: çalışır ama yarım güç kuralını aşar; 1 W’lık çift daha iyidir.`,
        `E = P · t = ${n(P(15), 3)} W × 240 h = ${n(P(15) * 240, 0)} Wh = ${n((P(15) * 240) / 1000, 1)} kWh.`,
      ],
      extend: [
        'Aynı dirence 5 V’luk adımlarla gerilim verip gücü ölç ve P–V eğrisini çiz; parabol olduğunu gör.',
        'Direncin yerine 50 Ω’luk ampul koyup gerilimi artır; ampulün hangi güçte yandığını bul ve anma gücüyle karşılaştır.',
      ],
    },
    uses: [
      'Ütü, su ısıtıcısı ve ekmek kızartma makinesi bu ısıyı bilerek üretir.',
      'Güç elektroniği tasarımcısı her parçanın ısısını hesaplayıp soğutucu ve fan seçer.',
      'Elektrik faturası gücün zamanla çarpımıdır; enerji danışmanı evdeki cihazları bu hesapla sıralar.',
      'Uzatma kablosu makarada sarılıyken ısısını atamaz; bu yüzden üstünde açık ve sarılı durum için iki ayrı güç yazar.',
    ],
    extend: [
      'Evindeki üç cihazın etiketinden gücünü okuyup aylık tüketimlerini kWh olarak hesapla.',
      'Ders 4.4’te regülatörün ısısını hesaplarken P = (V_giriş − V_çıkış) · I biçimini kullanacaksın; bu dersin formülünden nasıl çıktığını göster.',
      'Yüzey montaj dirençlerin (0603, 0805) anma güçlerini araştır; gövde küçüldükçe neden azalır?',
    ],
  };
}

// ================================================================== Seviye 3

// ---- 3.1: 680 Ω + kırmızı, 1 kΩ + yeşil
{
  const E = 9;
  const [iK, iY] = [(E - VF('red')) / 680, (E - VF('green')) / 1000];
  LABS['l3-breadboard'] = {
    lab: {
      aim: 'Breadboard üzerinde iki bağımsız LED kolu kurmak, her deliğin hangi deliklerle birleşik olduğunu ölçümle kanıtlamak ve kolların akımlarının pil akımında toplandığını göstermek.',
      theory: [
        'Breadboard (devre tahtası) lehimsiz deneme tahtasıdır. Ortadaki her sütunda a–e delikleri birbirine, f–j delikleri de birbirine metal bir şeritle bağlıdır. Ortadaki kanal iki grubu ayırır.',
        'Kenarlardaki + ve − rayları boydan boya iletkendir. Üst ve alt raylar kendiliğinden bağlı değildir; bu devrede sağ uçtaki iki kısa kablo onları birleştirir.',
        'Aynı şeride takılan bacaklar tek bir noktada birleşmiş sayılır; bu noktaya düğüm denir. Bir parçanın iki bacağı farklı şeritlerde olmalıdır.',
        'LED iletimdeyken uçlarında rengine bağlı, neredeyse sabit bir gerilim tutar (kırmızı ≈ 1,9 V, yeşil ≈ 2,2 V). Kolun akımı I = (V_besleme − V_LED) / R’dir.',
        'İki kol + ve − rayları arasında paraleldir; pilden çekilen akım iki kolun toplamıdır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Besleme', '9 V', 'Dersin pili'],
        ['Birinci kol', '680 Ω + kırmızı LED', `Yaklaşık ${q(iK, 'A')}: net görünür, LED için güvenli`],
        ['İkinci kol', '1 kΩ + yeşil LED', 'İki kolun akımı farklı olsun, toplama anlam kazansın'],
        ['Yerleşim', '6–12. ve 16–22. sütunlar', 'Kollar arasında boş sütun kalsın, yanlışlıkla temas olmasın'],
      ],
      procedure: [
        'Tahtadaki direnci 680 Ω yap ve bacaklarını c6 ile c10’a yerleştir. Kırmızı LED’in uzun bacağını (anot) d10’a, kısa bacağını d12’ye tak.',
        'a6’dan üst + raya, a12’den üst − raya birer kablo çek. LED yanmalı.',
        'Parçalar’dan Voltmetre ekle; uçlarını alt + ve alt − raylarının sağ tarafındaki deliklere bağla. Üst raydaki gerilim alta ulaşıyor mu?',
        'Direnci seçip kolun akımını, LED’i seçip gerilimini kaydet.',
        'Parçalar’dan 1 kΩ’luk direnç ve bir LED ekle; LED’in rengini yeşil yap. Direnci c16–c20’ye, LED’i d20–d22’ye tak; a16’yı + raya, a22’yi − raya bağla.',
        'Yeşil kolun akımını kaydet. Kırmızı kolun akımı değişti mi?',
        'Pili seçip verdiği akımı oku ve iki kolun toplamıyla karşılaştır.',
        'Son deneme: üst + ile alt + rayı birleştiren kısa kabloyu sil ve voltmetreye bak. Sonra kabloyu geri tak.',
      ],
      expected: [
        HEAD,
        ['Alt raylar arasındaki gerilim (sağ uç)', q(E, 'V'), '9,00 V'],
        ['Kırmızı LED kolunun akımı (680 Ω)', q(iK, 'A'), '10,5 mA'],
        ['Kırmızı LED’in gerilimi', q(VF('red'), 'V'), '1,87 V'],
        ['Yeşil LED kolunun akımı (1 kΩ)', q(iY, 'A'), '6,86 mA'],
        ['Pilin verdiği toplam akım', q(iK + iY, 'A'), '17,3 mA'],
      ],
      errors: [
        'LED’in iki bacağını aynı sütunun a–e deliklerine takmak → LED yanmaz ama dirençten daha büyük bir akım geçer → iki bacak kısa devre olmuştur; birini başka sütuna al.',
        'LED’i ters takmak → kol tamamen karanlık, akım 0 → uzun bacak (anot) direnç tarafına, kısa bacak − raya gitmeli.',
        'Direncin ucu c10’da, LED’in anodu g10’da → LED yanmaz → a–e ile f–j arasında kanal vardır; ikisini aynı gruba tak ya da kanalı kabloyla geç.',
        'Kabloyu + ray yerine − raya takmak → iki ucu aynı düğümde kalan kolda akım olmaz → rayın rengine ve işaretine bakarak kabloyu izle.',
      ],
      questions: [
        'c6, a6 ve e6 delikleri arasında kaç volt ölçersin? Neden?',
        'İkinci kolu eklemek birinci kolun akımını neden değiştirmedi?',
        'Üst + ile alt + rayı birleştiren kabloyu söksen hangi LED söner?',
        'Kırmızı LED kolunda 9 V’un kaç voltu dirençte harcanır, direncin gücü kaç miliwatttır?',
        'Yeşil LED ile kırmızı LED’i aynı 680 Ω’luk dirence seri bağlasan akım ne olur?',
      ],
      answers: [
        '0 V. Üçü de aynı metal şerittedir, yani aynı düğümdür; bir düğümün kendi içinde gerilim farkı olmaz.',
        'Pilin iç direnci sıfır kabul edildiği için raylar 9 V’ta kalır. Her kol yalnız kendi gerilimine ve direncine bakar; paralel kollar birbirini etkilemez.',
        'Hiçbiri. İki kol da üst raydan besleniyor; yalnız alt rayın beslemesi kesilir ve voltmetre 0 V’a düşer.',
        `9 − 1,9 = ${n(E - 1.9, 1)} V. Güç ${n(E - 1.9, 1)} × ${n(iK * 1000, 1)} mA ≈ ${n((E - 1.9) * iK * 1000, 0)} mW; ¼ W’lık direnç için rahat.`,
        `Gerilimleri toplanır: I = (9 − 1,9 − 2,2) / 680 = ${n(((E - 4.1) / 680) * 1000, 1)} mA. Tek dirençle iki LED yakmış olursun.`,
      ],
      extend: [
        'Kırmızı kola bir Buton ekle; dört bacaklı butonun hangi bacaklarının zaten birleşik olduğunu ölçerek bul.',
        'İki LED’i alt raylardan besleyecek biçimde kanalın öbür yanına taşı; hangi kablolar değişmek zorunda?',
      ],
    },
    uses: [
      'Ürün geliştiren mühendisler yeni bir devre fikrini kart bastırmadan önce breadboard’da dener.',
      'Okul laboratuvarlarındaki Arduino setlerinin tamamı bu tahtayla gelir.',
      'Bir sensörü katalog bilgisiyle karşılaştırmak isteyen teknisyen, deneme düzeneğini on dakikada böyle kurar.',
      'Delikli pertinaks kartlarının bir türü breadboard’la aynı şerit düzenine sahiptir; çalışan devre aynen lehimlenir.',
    ],
    extend: [
      'Çalışan iki kollu devreni seviye 13’teki delikli kart ve PCB dersleriyle lehimli bir karta taşımayı planla.',
      'Entegrelerin neden kanalın üstüne oturduğunu Ders 6.1’deki 74HC08 devresinde kendi gözünle gör.',
      'Aynı devrenin şemasını kâğıda çiz; şemadaki her düğümün tahtada hangi sütuna denk geldiğini yaz.',
    ],
  };
}

// ---- 3.2: 9 V / 470 Ω ve 3 V / 4,7 kΩ
{
  const vd = (i) => 0.72 + 1.9 * 0.02585 * Math.log(i / 0.1); // 1N4007 modelinin üstel eğrisi
  const [i1, i2] = [(9 - 0.7) / 470, (3 - 0.7) / 4700];
  LABS['l3-diyot'] = {
    lab: {
      aim: '1N4007 diyotunun ileri yönde ne kadar gerilim düşürdüğünü iki farklı akımda ölçmek, “0,7 V” kabulünün ne zaman yeterli olduğunu görmek ve ters yönde akımın kesildiğini doğrulamak.',
      theory: [
        'Diyot akımı yalnız anottan katoda geçirir. Gövdedeki şerit katottur.',
        'İletimdeki silisyum diyotun gerilimi (V_D) akımla çok az değişir; hızlı hesapta 0,7 V kabul edilir ve I = (V − 0,7) / R yazılır.',
        'Gerçekte ilişki üsteldir: akım 10 kat azalınca V_D yaklaşık 0,11 V düşer. Simülatördeki 1N4007 100 mA’de 0,72 V’tadır; kuram sütunundaki diyot gerilimleri bu eğriden hesaplanmıştır.',
        'Ters yönde akım mikroamperin bile çok altındadır. Dirençte gerilim düşmez ve kaynağın tamamı diyotun uçlarında kalır; diyot bu ters gerilime dayanmalıdır.',
        'Kaynak küçük ve direnç büyükse 0,7 V kabulü hatayı büyütür: gerçek V_D daha küçük olduğundan akım hesaplanandan fazla çıkar.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Birinci deney', '9 V, 470 Ω', `Yaklaşık ${q(i1, 'A')}: 0,7 V kabulünün iyi olduğu bölge`],
        ['İkinci deney', '3 V, 4,7 kΩ', 'Yarım miliamper civarı: kabulün zayıfladığı bölge'],
        ['Diyot', '1N4007 (1 A, 1000 V)', 'Akım ve ters gerilim sınırının çok altındayız'],
      ],
      procedure: [
        'Pili 9 V, direnci 470 Ω yap. Akımı 0,7 V kabulüyle hesapla ve yaz.',
        'Voltmetreden diyotun gerilimini, diyotu seçerek akımını oku; tabloya kaydet.',
        'Pili 3 V, direnci 4,7 kΩ yap. Aynı iki değeri yeniden oku.',
        'İki deneyde de hesapladığın akım ile ölçtüğünü karşılaştır; farkı yüzde olarak yaz.',
        'Pili 9 V, direnci 470 Ω’a geri al. Diyotun iki kablosunu sil, diyotu ters bağla: katot direnç tarafında, anot pilin − ucunda.',
        'Diyotu seçip akımına ve gerilimine bak; dirençte kaç volt kaldığını da oku.',
        'Diyotu yeniden doğru yöne çevir ve ilk değerlerin geri geldiğini gör.',
      ],
      expected: [
        HEAD,
        ['Akım (9 V, 470 Ω)', q(i1, 'A'), '17,8 mA'],
        ['Diyot gerilimi (9 V, 470 Ω)', q(vd(i1), 'V'), '635 mV'],
        ['Akım (3 V, 4,7 kΩ)', q(i2, 'A'), '540 µA'],
        ['Diyot gerilimi (3 V, 4,7 kΩ)', q(vd(i2), 'V'), '464 mV'],
        ['Ters bağlı diyotun gerilimi (9 V)', q(9, 'V'), '9,00 V'],
      ],
      errors: [
        'Akımı 9 / 470 diye hesaplamak → 19,1 mA bulunur, ölçüm daha küçük çıkar → önce diyotun gerilimini kaynaktan çıkar.',
        'Voltmetrenin uçlarını direncin iki yanına bağlamak → 8,4 V civarı okunur, “diyot 8 V düşürüyor” sanılır → iki uç da diyotun kendi bacaklarında olmalı.',
        'Diyotu dirençsiz, doğrudan pile ileri yönde bağlamak → çok büyük akım akar, diyot sınırını aşar → diyot akımı sınırlamaz, her zaman seri direnç ya da yük gerekir.',
        'Ters bağlı diyotta akım yok diye pili suçlamak → pil sağlam, dirençte 0 V → diyotun üzerindeki gerilimi ölç; kaynağın tamamı oradadır.',
      ],
      questions: [
        '3 V’luk deneyde ölçülen akım hesaptan neden yaklaşık %10 büyük çıktı?',
        'Bu deneyi ölçtüğün diyot gerilimiyle yeniden hesapla. Kuram şimdi ölçümü tutuyor mu?',
        'Birinci deneyde diyot kaç miliwatt harcıyor?',
        'Ters bağlı diyotun uçlarında 9 V varken neden ısınmaz?',
        '1N4007 yerine Schottky diyot (≈ 0,3 V) kullansan 3 V’luk devrenin akımı kaç mikroamper civarında olur?',
      ],
      answers: [
        `Yarım miliamperde diyot 0,7 V değil ${n(vd(i2))} V düşürür. Dirence kalan gerilim 2,3 V yerine ${n(3 - vd(i2))} V’tur; akım da o oranda büyür.`,
        `I = (3 − ${n(vd(i2))}) / 4700 = ${q((3 - vd(i2)) / 4700, 'A')}. Ölçülen 540 µA ile aynı.`,
        `P = V · I = 0,635 V × 17,8 mA ≈ ${n(0.635 * 17.8, 0)} mW.`,
        'Güç gerilim ile akımın çarpımıdır; ters yönde akım yok denecek kadar küçük olduğu için çarpım da sıfıra yakındır.',
        `(3 − 0,3) / 4700 = ${q(2.7 / 4700, 'A')}. Düşük gerilimli pilli aletlerde Schottky bu yüzden seçilir.`,
      ],
      extend: [
        'Diyotun yerine Schottky diyot (1N5819) koyup iki deneyi tekrarla; kazandığın gerilimi yaz.',
        'Aynı devrede iki 1N4007’yi seri bağla. Akımı iki kez 0,7 V çıkararak hesapla ve ölç.',
      ],
    },
    uses: [
      'Pil ters takılınca cihazı koruyan parça çoğunlukla artı hatta seri bir diyottur.',
      'Telefon şarj cihazında dört diyot, prizin iki yönlü akımını tek yöne çevirir.',
      'Güneş panellerinde diyot, gece aküden panele geri akan akımı durdurur.',
      'Otomobil alternatörünün içindeki diyotlar aküyü doğru yönde şarj eder; biri bozulunca akü boşalır.',
    ],
    extend: [
      'Seviye 17’deki yük doğrusu yöntemini oku: buradaki iki deneyin çalışma noktalarını aynı grafikte göster.',
      'Ders 5.3’te diyotu köprü doğrultucuda kullanacaksın; akım yolundaki diyot sayısını şimdiden tahmin et.',
      'Diyot geriliminin sıcaklıkla azaldığını (yaklaşık −2 mV/°C) araştır; bununla termometre nasıl yapılır?',
    ],
  };
}

// ---- 3.3: 12 V, 1 kΩ; yeşil, mavi, sarı (820 Ω)
{
  const E = 12;
  const i = (c, R) => (E - VF(c)) / R;
  LABS['l3-led'] = {
    lab: {
      aim: '12 V’luk bir kaynakta farklı renkte LED’ler için seri direnç hesaplamak, akımı ve direncin gücünü ölçmek; renk değişince akımın neden değiştiğini görmek.',
      theory: [
        'LED ışık veren bir diyottur. İletime geçtikten sonra gerilimi (V_f) renge bağlı ve neredeyse sabittir; akımı kendisi sınırlayamaz.',
        'Seri direnç kalan gerilimi üstlenir: R = (V_besleme − V_f) / I. Aynı bağıntı tersinden akımı verir: I = (V_besleme − V_f) / R.',
        'Tipik değerler (20 mA’de): kırmızı 1,9 V, sarı 2,05 V, yeşil 2,2 V, mavi 3,0 V, beyaz 3,1 V. Küçük akımda gerilim birkaç yüzde bir volt düşer.',
        'Dirençte ısıya dönen güç P = (V_besleme − V_f) · I’dır. Besleme yükseldikçe enerjinin çoğu ışığa değil dirence gider.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Besleme', '12 V', 'Otomobil ve LED şerit gerilimi'],
        ['Hedef akım', '10 mA', 'Gösterge LED’i için yeterli; ömrü uzun'],
        ['Direnç (yeşil)', '1 kΩ', `Hesap ${n((E - VF('green')) / 0.01, 0)} Ω; en yakın standart değer 1 kΩ`],
        ['Direncin gücü', `${q((E - VF('green')) ** 2 / 1000, 'W')}`, '¼ W’lık direncin yarı gücünün altında'],
      ],
      procedure: [
        'Pili 12 V yap, direnç 1 kΩ kalsın. LED’i seçip rengini yeşile çevir.',
        'LED’i seç; akımını ve uçlarındaki gerilimi kaydet.',
        'Direnci seçip gücünü oku. ¼ W’ın yüzde kaçı olduğunu yaz.',
        'LED’in rengini maviye çevir; direnci değiştirmeden akımı yeniden oku.',
        '12 mA civarında sarı LED yakacak direnci hesapla. En yakın standart değerin 820 Ω olduğunu doğrula.',
        'LED’i sarı, direnci 820 Ω yap ve akımı ölç.',
        'Pili 5 V’a indir ve LED’i ters bağla: akımın sıfır olduğunu gör, sonra düzelt. Gerçek LED’lerin ters dayanımı yaklaşık 5 V’tur; bu denemeyi 12 V’ta yapma.',
      ],
      expected: [
        HEAD,
        ['Yeşil LED akımı (12 V, 1 kΩ)', q(i('green', 1000), 'A'), '9,85 mA'],
        ['Yeşil LED’in gerilimi', q(VF('green'), 'V'), '2,16 V'],
        ['Direncin gücü (yeşil LED)', q((E - VF('green')) * i('green', 1000), 'W'), '96,8 mW'],
        ['Mavi LED akımı (12 V, 1 kΩ)', q(i('blue', 1000), 'A'), '9,04 mA'],
        ['Sarı LED akımı (12 V, 820 Ω)', q(i('yellow', 820), 'A'), '12,2 mA'],
      ],
      errors: [
        'Direnç hesabında V_f’yi çıkarmayı unutmak → 12 / 1000 = 12 mA beklenir, ölçüm 9,8 mA çıkar → dirence yalnız kalan gerilim düşer.',
        'LED’i dirençsiz bağlamak → anında yanar, kart “yandı” der ve akım kesilir → LED’i yenisiyle değiştir, araya direnci koy.',
        'Paralel iki LED’e tek direnç kullanmak → farklı renktekilerden yalnız düşük gerilimlisi yanar → her LED’e kendi direncini ver.',
        'Miliamperi ampere çevirmemek: 9,8 / 10 → 0,98 Ω gibi bir direnç çıkar ve LED yanar → 10 mA = 0,010 A.',
      ],
      questions: [
        'Aynı dirençle mavi LED’in akımı neden yeşilden küçük?',
        'Pilin verdiği gücün yüzde kaçı yeşil LED’e, yüzde kaçı dirence gidiyor?',
        '12 V’a üç yeşil LED’i seri bağlarsan 10 mA için hangi direnç gerekir? Verim nasıl değişir?',
        'Ölçülen LED gerilimi neden tablodaki 2,2 V’tan biraz küçük?',
        'Araç çalışırken akü 14,4 V’a çıkar. 1 kΩ’luk yeşil LED’in akımı kaç miliamper olur?',
      ],
      answers: [
        `Mavi LED daha yüksek gerilim ister (3,0 V). Dirence ${n(E - 3, 1)} V kalır; yeşilde ${n(E - 2.2, 1)} V kalıyordu.`,
        `LED’in payı 2,2 / 12 = ${pct(2.2 / 12, 0)}, direncinki ${pct(9.8 / 12, 0)}. Tek LED’i 12 V’tan böyle beslemek verimsizdir.`,
        `R = (12 − 3 × 2,2) / 0,010 = ${n((12 - 6.6) / 0.01, 0)} Ω (standart 560 Ω). LED’lerin payı ${pct(6.6 / 12, 0)}’e çıkar.`,
        'Tablo değeri 20 mA içindir. Burada akım yarısı kadar olduğundan üstel eğri biraz daha küçük bir gerilim verir.',
        `(14,4 − 2,2) / 1000 = ${n(14.4 - 2.2, 1)} mA. Hâlâ güvenli; tasarım en yüksek gerilime göre yapılır.`,
      ],
      extend: [
        'Direncin yerine potansiyometre ve ona seri 470 Ω koyup ayarlı parlaklık yap. 470 Ω’un görevi ne?',
        'Üç yeşil LED’i seri bağla ve hesapladığın dirençle akımı ölç; bir LED’i sökünce ne olduğunu yaz.',
      ],
    },
    uses: [
      'Cihazların açık olduğunu gösteren küçük ışıkların her birinde böyle hesaplanmış bir direnç vardır.',
      'Araç aksesuarı yapanlar LED direncini 12 V’a göre değil, şarj sırasındaki 14,4 V’a göre seçer.',
      'LED şeritlerde üç LED ve bir direnç tekrar eder; bu dersin seri LED sorusunun ürünüdür.',
      'Pano ustası 24 V’luk sinyal lambasını değiştirirken LED’in içinde direnç olup olmadığını etiketinden kontrol eder.',
    ],
    extend: [
      'Ders 6.7’de LED’in parlaklığını dirençle değil, hızlı açıp kapamayla (PWM) ayarlamayı öğreneceksin; hangisi daha az ısı üretir?',
      'Güçlü aydınlatma LED’lerinde neden direnç yerine sabit akım sürücüsü kullanıldığını araştır.',
      'Ders 17.1’deki diyot modelini oku; LED’in gerilimini akımla birlikte yineleyerek düzelt ve 9,85 mA’i kendin bul.',
    ],
  };
}

// ---- 3.4: 6 V, 15 kΩ, 220 µF → τ = 3,3 s
{
  const [E, R, C] = [6, 15e3, 220e-6];
  const tau = R * C;
  LABS['l3-kondansator'] = {
    lab: {
      aim: 'Bir kondansatörü direnç üzerinden doldurup boşaltmak; zaman sabitini eğrinin %63 noktasından ölçmek ve R · C çarpımıyla karşılaştırmak.',
      safety: [
        'Elektrolitik kondansatör kutupludur: gövdesindeki şeritli uç (−) her zaman düşük gerilim tarafında olmalı. Ters bağlanırsa ya da dayanma gerilimi aşılırsa şişer, patlayabilir.',
        'Dolu kondansatör pil sökülse de gerilimini korur. Yüksek gerilimli cihazlarda (flaş, güç kaynağı) kapağı açmak bu yüzden tehlikelidir.',
      ],
      theory: [
        'Kondansatör yük depolar: Q = C · V. Dolması için akım gerekir; gerilimi bir anda değişemez.',
        'Dolum akımı kalan gerilim farkına bağlıdır: I = (E − V_C) / R. Başta en büyüktür, kondansatör doldukça azalır.',
        'Zaman sabiti τ = R · C’dir (saniye). V_C(t) = E · (1 − e^(−t/τ)): 1τ sonra %63, 2τ sonra %86, 5τ sonra %99 dolar.',
        'Boşalma aynı τ ile olur: V_C(t) = V₀ · e^(−t/τ). 1τ sonra başlangıcın %37’si kalır.',
        'Depolanan enerji E = ½ · C · V²’dir; gerilim iki katına çıkarsa enerji dört katı olur.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Pil', '6 V', '16 V’luk kondansatörün dayanma geriliminin çok altında'],
        ['C', '220 µF', 'Elektrolitik kondansatörlerin sık bulunan değeri'],
        ['R', '15 kΩ', `τ = ${n(tau, 1)} s: gözle ve kronometreyle izlenecek kadar yavaş`],
        ['%63 noktası', `${n(E * (1 - Math.exp(-1)))} V`, 'E · (1 − 1/e)'],
      ],
      procedure: [
        'Pili 6 V, direnci 15 kΩ, kondansatörü 220 µF yap. Anahtar B konumunda (boşalma) kalsın; voltmetrenin 0 V’u gösterdiğini gör.',
        'Simülasyonu duraklat. Üst çubuktaki t süresini not et, anahtarı A’ya çevir ve sürdür.',
        'Voltmetre yaklaşık 3,8 V’a gelince duraklat, t’yi yeniden oku. İki süre arasındaki fark ölçtüğün τ’dur.',
        'Baştan 6,6 s geçene kadar sürdür ve gerilimi kaydet.',
        'Hızı 3× yapıp 20 saniye daha bekle; gerilimin 6 V’a yaklaştığını ama değişiminin iyice yavaşladığını gör.',
        'Hızı 1×’e al, duraklat, anahtarı B’ye çevir ve sürdür. 3,3 s sonra gerilimi kaydet.',
        'Bir kez daha A’ya çevirirken direnci seçili tut: akımın ilk anda en büyük olup hızla azaldığını izle.',
      ],
      expected: [
        HEAD,
        ['İlk andaki akım', q(E / R, 'A'), '400 µA'],
        ['%63’e (3,79 V) ulaşma süresi', q(tau, 's'), '3,30 s'],
        ['6,6 s sonra gerilim', q(E * (1 - Math.exp(-6.6 / tau)), 'V'), '5,18 V'],
        ['Uzun süre sonra gerilim', q(E, 'V'), '5,99 V'],
        ['Boşalmada 3,3 s sonra gerilim', q(E * Math.exp(-3.3 / tau), 'V'), '2,19 V'],
      ],
      errors: [
        'τ’yu hesaplarken 220 µF’ı 220 farad gibi yazmak → milyonlarca saniye çıkar → 220 µF = 0,00022 F. Kolay yol: kΩ × µF = ms.',
        'Süreyi anahtarı çevirmeden önce başlatmak → ölçülen τ uzun çıkar → duraklatıp t’yi not et, sonra çevir ve sürdür.',
        'Kondansatörü ters bağlamak → uyarı çıkar, patlar ve açık devre olur; voltmetre dolum eğrisini göstermez → − ucu pilin − tarafına al, parçayı yenile.',
        'Boşalmayı 5 V civarından başlatıp kuramı 6 V’a göre hesaplamak → bütün değerler küçük çıkar → V₀ olarak çevirme anındaki gerçek gerilimi kullan.',
      ],
      questions: [
        'Dolum neden başta hızlı, sonda yavaştır?',
        'Kondansatörde 6 V’ta kaç milijul enerji birikir?',
        'Gerilimin 3 V’a (yarıya) ulaşması kaç saniye sürer?',
        'τ’yu 1 saniyeye indirmek için, C’yi değiştirmeden direnci kaç kiloohm yaparsın?',
        'Uzun süre sonra voltmetre neden tam 6,00 V’a değil de 5,99 V’a oturdu?',
      ],
      answers: [
        'Akımı direncin üzerindeki fark (E − V_C) belirler. Kondansatör doldukça fark ve akım küçülür; aynı yükü eklemek gitgide daha uzun sürer.',
        `½ · C · V² = ½ × 0,00022 × 36 = ${n(0.5 * C * 36 * 1000)} mJ.`,
        `t = τ · ln 2 = ${n(tau, 1)} × 0,693 = ${n(tau * Math.LN2)} s. Yarıya ulaşma 1τ’dan kısadır.`,
        `R = τ / C = 1 / 0,00022 = ${n(1 / C / 1000, 1)} kΩ; standart olarak 4,7 kΩ seçilir (τ = ${n(4700 * C)} s).`,
        'Voltmetrenin 10 MΩ’u ve kondansatörün küçük sızıntısı 15 kΩ’dan sürekli çok az akım çeker; bu akım dirençte yaklaşık 10 mV düşürür.',
      ],
      extend: [
        'Osiloskobun CH1’ini kondansatöre bağla, zaman/bölmeyi en yavaş kademeye al ve dolma eğrisinin ilk bölümünü ekranda gör.',
        'Kondansatöre paralel ikinci bir 220 µF ekle; τ kaç katına çıktı? Paralel kondansatörlerin nasıl toplandığını yaz.',
      ],
    },
    uses: [
      'Merdiven otomatiğinde ve hırsız alarmının “çıkış süresi”nde gecikmeyi direnç–kondansatör çifti belirler.',
      'Fotoğraf makinesinin flaşı enerjisini saniyelerce biriktirip bir anda boşaltır.',
      'Güç kaynaklarındaki büyük elektrolitikler, şebekenin yarım dönemleri arasında devreyi ayakta tutar.',
      'Kalp defibrilatörü, kondansatörde biriken enerjiyi kontrollü biçimde boşaltır.',
    ],
    extend: [
      'Ders 4.6’da 555 bu eğrinin yalnız 1/3 ile 2/3 arasını kullanır; bu aralığı geçme süresinin 0,693 · R · C olduğunu göster.',
      'Seviye 15’teki adım cevabı dersinde aynı eğriyi türev denkleminden çıkar.',
      'Süperkapasitörün pilden farkını araştır: hangisi daha çok enerji, hangisi daha çok güç verir?',
    ],
  };
}

// ---- 3.5: 6 V, 18 Ω + 2 Ω sargı, 20 H → τ = 1 s
{
  const [E, R, rs, L] = [6, 18, 2, 20];
  const Rt = R + rs;
  const [I, tau] = [E / Rt, L / Rt];
  LABS['l3-bobin'] = {
    lab: {
      aim: 'Bobinli bir devrede akımın anahtar kapanınca bir anda değil, üstel olarak yükseldiğini ölçmek; zaman sabitini L / R ile karşılaştırmak ve bobinin geriliminin nereye gittiğini izlemek.',
      safety: ['Gerçekte akan bobin akımını anahtarla kesmek, kontaklarda yüzlerce voltluk bir darbe ve kıvılcım yaratır; simülatör bunu göstermez. Gerçek devrede bobine ters paralel bir diyot bağla.'],
      theory: [
        'Bobin sarılmış teldir; akımı değişince uçlarında değişime karşı koyan bir gerilim oluşur: V_L = L · ΔI / Δt. L’ye endüktans denir, birimi henry (H).',
        'Anahtar kapandığı anda akım sıfırdır; dirençte gerilim düşmez ve kaynağın tamamı bobinin uçlarındadır.',
        'Akım büyüdükçe dirençler pay almaya başlar, bobine kalan gerilim azalır: I(t) = (E / R) · (1 − e^(−t/τ)), τ = L / R. Buradaki R, sargı direncini de içeren toplam dirençtir.',
        'Akım oturunca değişim biter; bobinde yalnız sargı telinin direncindeki küçük düşüm kalır.',
        'Bobin enerjisini manyetik alanda tutar: ½ · L · I².',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Endüktans', '20 H (20 000 mH)', 'Gerçek bobinler çoğunlukla mH düzeyindedir; burada olay gözle izlensin diye büyük seçildi'],
        ['Dirençler', '18 Ω + 2 Ω sargı', `Toplam 20 Ω: τ = 20 / 20 = ${n(tau, 1)} s`],
        ['Kaynak', '6 V', `Oturmuş akım ${q(I, 'A')}; 18 Ω’da ${n(I * I * R, 1)} W, 5 W’lık direnç için rahat`],
      ],
      procedure: [
        'Kaynağı 6 V, direnci 18 Ω yap. Bobini seçip endüktansını 20 000 mH, sargı direncini 2 Ω yap.',
        'Simülasyonu duraklat, t’yi not et, anahtarı kapat. Hızı 0,1× seçip sürdür ve bobini seçerek ilk andaki gerilimini oku.',
        'Ampermetre 190 mA’e gelince duraklat; geçen süreyi hesapla. Bu, ölçtüğün τ’dur.',
        'Toplam 2 s geçince akımı kaydet.',
        'Hızı 1×’e alıp 10 saniye bekle; oturmuş akımı oku.',
        'Bobini yeniden seçip gerilimini kaydet: başlangıçtakiyle karşılaştır.',
        'Direnci seçip gerilimini oku ve bobininkiyle topla. Kaynağın gerilimini buluyor musun?',
      ],
      expected: [
        HEAD,
        ['Anahtar kapandığı anda bobinin gerilimi', q(E, 'V'), '6,00 V'],
        ['Akımın %63’e (190 mA) ulaşma süresi', q(tau, 's'), '1,00 s'],
        ['2 s sonra akım', q(I * (1 - Math.exp(-2 / tau)), 'A'), '259 mA'],
        ['Oturmuş akım', q(I, 'A'), '300 mA'],
        ['Oturunca bobinin gerilimi', q(I * rs, 'V'), '599 mV'],
      ],
      errors: [
        'Endüktans kutusuna 20 yazmak → alan mH olduğu için bobin 0,02 H olur, akım anında oturur → 20 H için 20 000 yaz.',
        'τ hesabında sargı direncini unutmak → 20 / 18 = 1,11 s beklenir, ölçüm 1,00 s çıkar → toplam direnci kullan: 18 + 2 = 20 Ω.',
        'τ’yu L · R sanmak → 400 s gibi bir süre çıkar → RL devresinde direnç büyüdükçe akım daha çabuk oturur: τ = L / R.',
        'Akım oturmadan “son değer” diye okumak → 300 mA yerine 260 mA yazılır → en az 5τ (5 s) bekle.',
      ],
      questions: [
        'Akım oturunca bobinin gerilimi neden tam sıfır değil?',
        'Akım 300 mA iken bobinde kaç joule enerji var?',
        'İlk anda akım hangi hızla (A/s) artar?',
        'Direnci 38 Ω yaparsan son akım ve τ nasıl değişir?',
        'Bu deneyde anahtarı açmak gerçekte neden kıvılcım çıkarır?',
      ],
      answers: [
        `Sargının 2 Ω’luk telinde I · R = 0,3 × 2 = ${n(I * rs, 1)} V düşer. İdeal bobinde 0 V olurdu.`,
        `½ · L · I² = ½ × 20 × 0,09 = ${n(0.5 * L * I * I, 1)} J.`,
        `V_L = L · ΔI/Δt → 6 / 20 = ${n(E / L, 1)} A/s. Bu hızla gitseydi 300 mA’e tam 1τ’da ulaşırdı.`,
        `Toplam 40 Ω: son akım ${q(6 / 40, 'A')}, τ = 20 / 40 = ${n(0.5, 1)} s. İkisi de yarıya iner.`,
        'Akım bir anda sıfıra inmek zorunda kalır; ΔI/Δt çok büyür ve bobin yüzlerce volt üretir. Bu gerilim açılan kontakların arasındaki havada ark oluşturur.',
      ],
      extend: [
        'Bobinin yanına ters paralel bir diyot bağla; anahtar açılınca diyotun akımını izle. Enerji nereye gidiyor?',
        'Direnç yerine 20 Ω’luk ampul koy; ampulün gecikerek yanmasını gözle.',
      ],
    },
    uses: [
      'Röle, kapı otomatiği ve elektrikli vana bobinleri bu gecikmeyle çeker; sürücü devresi bunu hesaba katar.',
      'Anahtarlamalı güç kaynaklarında bobin, akımı düzleştirip enerjiyi adım adım aktarır.',
      'Benzinli motorun ateşleme bobini, akım kesilince oluşan yüksek gerilimi buji kıvılcımı için kullanır.',
      'Kablosuz şarj ve temassız kart okuyucu, iki bobin arasındaki manyetik alanla enerji taşır.',
    ],
    extend: [
      'Ders 4.3’te bir motoru transistörle sürerken bu darbeyi neden diyotla söndürdüğünü yeniden açıkla.',
      'Ders 15.2’deki RL analizini oku ve bu föydeki eğrinin denklemini kendin türet.',
      'Ders 3.4’ün tablosuyla bunu yan yana koy: gerilim ile akımın rolleri nasıl yer değiştirmiş?',
    ],
  };
}

// ---- 3.6: 30 ve 60 lx; LM35 60 °C; NTC 40 °C
{
  const div = (R) => (5 * R) / (10e3 + R);
  LABS['l3-sensor'] = {
    lab: {
      aim: 'Işığa ve sıcaklığa duyarlı parçaları gerilim bölücüyle okumak; ölçülen gerilimden ortamın değerini geri hesaplamak.',
      theory: [
        'Sensör, fiziksel bir büyüklüğü elektriksel bir büyüklüğe çevirir. LDR’nin direnci ışık arttıkça, NTC’ninki sıcaklık arttıkça azalır.',
        'Direnç doğrudan okunamaz; sabit bir dirençle bölücü kurulur ve ortadaki gerilim ölçülür: V = 5 · R_s / (10 kΩ + R_s).',
        'Simülatördeki LDR: R = 10 kΩ · (E / 10)^(−0,8); E lüks (lx) cinsinden aydınlıktır. NTC: R = 10 kΩ · e^(3950 · (1/T − 1/298,15)); T kelvindir (°C + 273,15).',
        'LM35 farklıdır: içinde kendi devresi vardır ve doğrudan gerilim verir, her 1 °C için 10 mV.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Sabit direnç', '10 kΩ', 'LDR ve NTC’nin orta değerine yakın: bölücü en duyarlı bölgede çalışır'],
        ['Işık değerleri', '30 lx, 60 lx', 'Loş koridor ve loş oda; aralarında iki kat fark'],
        ['NTC', '10 kΩ (25 °C), β = 3950', 'Aynı sabit dirençle kullanılabilir'],
      ],
      procedure: [
        'LDR’yi seçip ortam ışığını 30 lx yap. Soldaki voltmetreyi kaydet.',
        'Işığı 60 lx yap ve gerilimi yeniden oku. Işık iki katına çıkınca gerilim yarıya indi mi?',
        '30 lx’teki gerilimden LDR’nin direncini geri hesapla: R = 10 kΩ · V / (5 − V).',
        'LM35’in sıcaklığını 60 °C yap, sağdaki voltmetreyi kaydet ve °C’ye çevir.',
        'LDR’yi sil. Parçalar’dan Termistör (NTC) ekle ve LDR’nin yerine bağla: bir ucu 10 kΩ’a ve voltmetrenin + ucuna, öteki pilin − ucuna.',
        'NTC’nin sıcaklığını 40 °C yap, gerilimi kaydet.',
        'NTC’yi 10’ar derece arttırıp gerilimi tabloya yaz; noktalar bir doğru üzerinde mi? LM35 ile karşılaştır.',
      ],
      expected: [
        HEAD,
        ['LDR bölücüsü (30 lx)', q(div(ldrR(30)), 'V'), '1,47 V'],
        ['LDR bölücüsü (60 lx)', q(div(ldrR(60)), 'V'), '963 mV'],
        ['LM35 çıkışı (60 °C)', q(60 * 0.01, 'V'), '600 mV'],
        ['NTC bölücüsü (40 °C)', q(div(ntcR(40)), 'V'), '1,73 V'],
      ],
      errors: [
        'LDR’yi üste, sabit direnci alta koymak → ışık artınca gerilim azalacağına artar → yanlış değildir ama program tersine kurulmalıdır; hangi düzende olduğunu not et.',
        'LM35’in çıkışını bölücü gibi hesaplamak → 600 mV’tan 1,36 kΩ gibi anlamsız bir direnç çıkar → LM35 doğrudan gerilim verir: °C = V / 0,010.',
        'NTC formülünde °C kullanmak → direnç sıfır ya da akıl almaz büyüklükte çıkar → sıcaklığı kelvine çevir: 40 °C = 313,15 K.',
        'Voltmetrenin − ucunu boşta bırakmak → ekran sensör değişince değişmeyen anlamsız bir değer gösterir → − ucu pilin − hattına bağla.',
      ],
      questions: [
        '30 lx’te LDR’nin direnci kaç kiloohmdur? Bölücü gerilimiyle sağla.',
        'Işık iki katına çıkınca gerilim neden tam yarıya inmedi?',
        'NTC bölücüsü 2,0 V gösterirse sıcaklık 40 °C’nin altında mı, üstünde mi?',
        'LM35’i 5 V’luk, 1024 basamaklı bir analog girişe bağlasan bir basamak kaç °C’ye karşılık gelir?',
        'Sabit direnci 10 kΩ yerine 100 Ω seçsen loş ortamdaki değişimleri okuyabilir miydin?',
      ],
      answers: [
        `R = 10 × (30/10)^(−0,8) = ${n(ldrR(30) / 1000)} kΩ → V = 5 × ${n(ldrR(30) / 1000)} / ${n(10 + ldrR(30) / 1000)} = ${n(div(ldrR(30)))} V.`,
        `İki kademeli ilişki doğrusal değildir: LDR’nin direnci 2^0,8 = ${n(2 ** 0.8)} kat azalır; ayrıca bölücünün paydasında da R_s vardır.`,
        `Altında. Gerilim yüksekse NTC’nin direnci büyüktür, yani ortam daha serindir. 2,0 V için R = 10 × 2 / 3 = ${n(20 / 3)} kΩ, bu da yaklaşık 34 °C’dir.`,
        `5 / 1024 = ${n(5000 / 1024, 1)} mV; her derece 10 mV olduğundan bir basamak yaklaşık ${n(5 / 10.24, 1)} °C’dir.`,
        `Hayır. LDR kiloohmlar düzeyindeyken 100 Ω’luk bölücüde çıkış hep 4,9 V civarında kalır: ışık değişse de gerilim neredeyse kıpırdamaz.`,
      ],
      extend: [
        'Bölücünün çıkışını bir LM358’e bağlayıp eşik koy: Ders 4.5’teki otomatik gece lambasının girişini kurmuş olursun.',
        'NTC’nin yerine 10 kΩ potansiyometre koyup “sahte sıcaklık” üret; bir devreyi ısıtmadan sınamanın yolu budur.',
      ],
    },
    uses: [
      'Sokak lambaları ve telefon ekranları ortam ışığını ölçüp parlaklığını buna göre ayarlar.',
      'Klima, kombi ve 3B yazıcı, sıcaklığı NTC ile ölçer; bölücü bu dersteki gibidir.',
      'Seracılıkta ışık ve sıcaklık kaydı tutulup gölgeleme ve havalandırma otomatikleştirilir.',
      'Pil paketlerinin içindeki küçük NTC, aşırı ısınınca şarjı durdurur.',
    ],
    extend: [
      'Ders 6.10’da LM35’i Arduino’ya bağlayıp sıcaklığı seri porta yazdır.',
      'NTC’nin β denklemini ters çevirip gerilimden doğrudan °C veren formülü çıkar.',
      'Bir sensörün doğruluğu ile çözünürlüğü arasındaki farkı LM35 örneğinde açıkla.',
    ],
  };
}

// ---- 3.7: 45 Ω ampul
{
  const [E, R] = [9, 45];
  LABS['l3-anahtar'] = {
    lab: {
      aim: 'Merdiven (vavien) devresinin dört konumunu denemek ve doğruluk tablosunu çıkarmak; seri bağlı reed ve eğim anahtarlarının “ikisi de” koşulunu nasıl kurduğunu göstermek.',
      safety: ['Ev tesisatındaki vavien anahtarlar 230 V taşır. Bu devreyi yalnız düşük gerilimde dene; duvardaki anahtarı yetkili elektrikçi, sigorta kapalıyken bağlar.'],
      theory: [
        'SPDT anahtarın üç ucu vardır: ortak uç (COM) ya A’ya ya B’ye bağlanır. Basit aç–kapa anahtarının (SPST) iki ucu vardır.',
        'Vavien bağlantıda iki SPDT’nin A uçları birbirine, B uçları birbirine bağlıdır. İki anahtar aynı harfteyse yol tamamlanır, ampul yanar.',
        'Hangi anahtara dokunursan dokun, ampulün durumu tersine döner. Mantıkta bu, “ikisi eşitse” (XNOR) işlemidir.',
        'Seri bağlı anahtarlarda akımın geçmesi için hepsinin kapalı olması gerekir. Bu “VE” koşuludur. Reed anahtar mıknatısla, eğim anahtarı duruşla kapanır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Ampul', '45 Ω, 5 W', `Akım ${q(E / R, 'A')}, güç ${n((E * E) / R, 1)} W: anma gücünün yarısının altında`],
        ['Alarm beslemesi', '5 V', 'Aktif buzzer’ın çalışma gerilimi'],
        ['Seri anahtarlar', 'Reed + eğim', 'Biri kapıyı, öteki kutunun duruşunu denetler'],
      ],
      procedure: [
        'Ampulün direncini 45 Ω yap. S1 ve S2’yi A konumuna getir (iki kez tıkla); ampul yanmalı.',
        'Ampulü seçip akımını ve gücünü kaydet.',
        'Önce yalnız S1’i, sonra yalnız S2’yi çevir. Dört konumun hepsini deneyip “yanıyor / sönük” tablosunu doldur.',
        'Tabloya bak: ampulün yandığı satırlarda iki anahtarın konumları arasındaki ortak nokta ne?',
        'Reed anahtarı seçip mıknatısı yaklaştır. Eğim anahtarı dik dururken buzzer’ı dinle ve gerilimini kaydet.',
        'Mıknatıs yakınken eğim anahtarını eğ. Buzzer ne yapıyor?',
        'Reed ve eğim anahtarının dört durumunu da ikinci bir tabloya yaz.',
      ],
      expected: [
        HEAD,
        ['Ampul akımı (iki anahtar da A’da)', q(E / R, 'A'), '200 mA'],
        ['Ampulün gücü', q((E * E) / R, 'W'), '1,80 W'],
        ['Ampul (S1 A’da, S2 B’de)', 'Sönük', 'Sönük'],
        ['Ampul (iki anahtar da B’de)', 'Yanar', 'Yanar'],
        ['Buzzer’ın gerilimi (mıknatıs yakın, dik)', q(5, 'V'), '5,00 V'],
        ['Buzzer (mıknatıs yakın, eğik)', 'Susar', 'Susar'],
      ],
      errors: [
        'Pili COM yerine A ucuna bağlamak → anahtar B’deyken devre hiçbir koşulda kapanmaz → kaynak S1’in COM ucuna, ampul S2’nin COM ucuna gelir.',
        'İki SPDT arasında tek kablo çekmek → ampul dört konumun yalnız birinde yanar → A–A ve B–B olmak üzere iki kablo gerekir.',
        'Buzzer’ı ters bağlamak → anahtarlar kapalı olduğu hâlde ses çıkmaz → + ucu anahtar tarafına, − ucu pilin − ucuna gitmeli.',
        'Reed ve eğim anahtarını paralel bağlamak → biri kapanınca buzzer öter, “ikisi de” koşulu bozulur → koşul VE ise seri, VEYA ise paralel bağla.',
      ],
      questions: [
        'A–B hatlarını çapraz bağlasan (S1.A’yı S2.B’ye) devre bozulur mu?',
        'Ampul yanarken iki kişi aynı anda iki anahtarı birden çevirirse ne olur?',
        'Buzzer yalnız kapı açıkken (mıknatıs uzakta) ötsün istiyorsan bu reed anahtarla ne yapmalısın?',
        'Üç yerden kumanda için iki SPDT’nin arasına hangi anahtar eklenir, kaç konum birleşimi olur?',
        'Bu anahtarlar kapalıyken üzerlerinde neredeyse hiç güç harcanmaz. Neden?',
      ],
      answers: [
        'Hayır, yalnız tablo ters döner: ampul anahtarlar farklı konumdayken yanar. İki yerden kumanda özelliği korunur.',
        'Ampul yine yanık kalır; iki değişiklik birbirini götürür. Arada çok kısa bir an kopma olabilir.',
        'Reed’in normalde kapalı türünü seçersin ya da reed bir röleyi ya da transistörü tutar, bıraktığında buzzer çalışır. Yalnız bu parçayla seri bağlantı yetmez.',
        'Ara anahtar (iki hattı düz ya da çapraz bağlayan DPDT) eklenir. 2 × 2 × 2 = 8 birleşimin 4’ünde lamba yanar.',
        `Kapalı kontağın direnci çok küçüktür; simülatörde 1 mΩ’dur. P = I² · R = 0,2² × 0,001 = ${n(0.04, 2)} mW.`,
      ],
      extend: [
        'Buzzer’a paralel bir LED ve 330 Ω ekle: alarm hem sesli hem ışıklı olsun.',
        'İki SPDT ve bir anahtarla “gece boyunca kapalı kal” düzeni kur: ana anahtar açıkken vavien çalışmasın.',
      ],
    },
    uses: [
      'Evlerde merdiven, koridor ve yatak odası aydınlatması vavien anahtarlarla kurulur.',
      'Pencere ve kapı alarmlarının çerçevesinde reed anahtar, kanadında mıknatıs vardır.',
      'Elektrikli ısıtıcıların altındaki eğim anahtarı, devrilince beslemeyi keser.',
      'Çamaşır makinesinin kapak kilidi ve asansör kapıları “hepsi kapalıysa çalış” koşulunu seri anahtarlarla sağlar.',
    ],
    extend: [
      'El Kitabı’nın “Anahtar, priz ve aydınlatma bağlantıları” bölümündeki vavien ve ara anahtar şemalarını bu devreyle karşılaştır.',
      'Ders 6.1’de aynı koşulları mantık kapılarıyla kurduğunda XNOR kapısının ampul tablosunu verdiğini göster.',
      'Reed anahtarı Ders 6.5’teki gibi Arduino’ya bağlayıp kapının kaç kez açıldığını saydır.',
    ],
  };
}

// ================================================================== Seviye 4

// ---- 4.1: R_B 22 kΩ, R_C 680 Ω; sonra R_B 1,5 MΩ
{
  const [E, RB, RC, RB2] = [9, 22e3, 680, 1.5e6];
  const b = BJT_MODELS.npn.BC547.bf;
  const [ib, ic] = [(E - 0.7) / RB, (E - VF('green') - 0.1) / RC];
  const [ib2, ic2] = [(E - 0.7) / RB2, (b * (E - 0.7)) / RB2];
  LABS['l4-transistor-anahtar'] = {
    lab: {
      aim: 'Bir NPN transistörü küçük bir baz akımıyla açıp LED’in akımını denetlemek; doyumdaki (tam açık) ve aktif bölgedeki (yarı açık) çalışmayı ölçümlerle ayırt etmek.',
      theory: [
        'Transistörün üç ucu vardır: baz (B), kollektör (C), emiter (E). Bazdan emitere küçük bir akım geçince kollektörden emitere çok daha büyük bir akım akabilir.',
        'Baz–emiter arası bir diyot gibidir ve yaklaşık 0,7 V düşürür. Baz akımı I_B = (V − 0,7) / R_B’dir.',
        'Transistörün verebileceği en büyük kollektör akımı β · I_B’dir (β: akım kazancı). Yük bundan azını istiyorsa transistör doyuma girer: V_CE 0,1 V civarına iner ve akımı yalnız yük belirler.',
        'Baz akımı çok küçük kalırsa transistör yükün istediğini veremez. Bu aktif bölgedir: I_C = β · I_B olur, gerilimin büyük kısmı transistörün üstünde kalır ve onu ısıtır.',
        'Güvenli tasarımda I_B, gereken en küçük değerin birkaç katı seçilir (doyum payı).',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['R2 (yük direnci)', '680 Ω', `Yeşil LED’e yaklaşık ${q(ic, 'A')}`],
        ['R_B', '22 kΩ', `Gereken en küçük I_B = ${q(ic / b, 'A')}; seçilen ${q(ib, 'A')}, yani ${n(ib / (ic / b), 0)} kat pay`],
        ['R_B (ikinci deney)', '1,5 MΩ', 'Baz akımını gerekenin altına indirip aktif bölgeyi göstermek için'],
      ],
      procedure: [
        'R1’i (baz direnci) 22 kΩ, R2’yi (LED’in direnci) 680 Ω yap. Anahtar açıkken LED’in sönük olduğunu gör.',
        'Voltmetre ekle: + ucu transistörün kollektörüne, − ucu emiterine. Bu V_CE’dir.',
        'Anahtarı kapat. R1’i seçip baz akımını, LED’i seçip kollektör akımını kaydet.',
        'V_CE’yi oku: 0,2 V’un altındaysa transistör doyumdadır. I_C / I_B oranını hesapla ve β = 250 ile karşılaştır.',
        'R1’i 1,5 MΩ yap. LED’in parlaklığına, I_C’ye ve V_CE’ye yeniden bak.',
        'Yeni I_C’yi yeni I_B’ye böl. Oran bu kez neye yaklaştı?',
        'R1’i 22 kΩ’a geri al, anahtarı aç ve kollektör akımının sıfırlandığını doğrula.',
      ],
      expected: [
        HEAD,
        ['Baz akımı (R_B = 22 kΩ)', q(ib, 'A'), '376 µA'],
        ['Kollektör akımı (R_B = 22 kΩ)', q(ic, 'A'), '9,96 mA'],
        ['I_C / I_B (doyumda)', n(ic / ib, 1), '26,5'],
        ['Kollektör akımı (R_B = 1,5 MΩ)', q(ic2, 'A'), '1,39 mA'],
        ['V_CE (R_B = 1,5 MΩ)', q(E - VF('green') - ic2 * RC, 'V'), '5,99 V'],
      ],
      errors: [
        'Bazı dirençsiz, doğrudan 9 V’a bağlamak → baz–emiter diyotundan çok büyük akım geçer, transistör yanar → baza her zaman seri direnç koy.',
        'Kollektör ile emiteri karıştırmak → LED çok sönük yanar ya da hiç yanmaz → BC547’yi düz yüzünden tutup bacakları kontrol et; NPN’de emiter pilin − ucuna gider.',
        'I_C / I_B oranını doyumda ölçüp “β = 26” demek → katalogla on kat fark görülür → doyumda oranı yük belirler; β yalnız aktif bölgede ölçülür.',
        'LED’i emiter ile pilin − ucu arasına koymak → LED yanar ama baz akımı LED’in gerilimi kadar azalır → anahtar olarak kullanırken yükü kollektöre bağla.',
      ],
      questions: [
        'Doyumda R_B’yi 22 kΩ’dan 10 kΩ’a indirmek LED’i belirgin biçimde parlatır mı?',
        'Bu yükü doyumda tutan en büyük R_B yaklaşık kaç kiloohmdur?',
        'İki deneyde transistörün harcadığı gücü (V_CE · I_C) hesapla. Hangisinde daha çok ısınır?',
        '5 V’luk bir Arduino pini bu devreyi 22 kΩ ile sürse I_B ne olur? Doyum sürer mi?',
        'Anahtar açıkken baz ile emiter arasına neden bazen 10–100 kΩ’luk bir direnç konur?',
      ],
      answers: [
        'Hayır. Doyumda kollektör akımını yük belirler; baz akımını artırmak V_CE’yi yalnız biraz düşürür. LED’in akımı neredeyse aynı kalır.',
        `En küçük I_B = I_C / β = ${n((ic / b) * 1e6, 1)} µA → R_B = 8,3 V / ${n((ic / b) * 1e6, 1)} µA ≈ ${n((E - 0.7) / (ic / b) / 1000, 0)} kΩ. Pay bırakmak için bunun beşte biri kadarı seçilir.`,
        `Doyumda ≈ 0,1 V × 10 mA = 1 mW; aktif bölgede 5,99 V × 1,39 mA ≈ ${n(5.99 * 1.39, 1)} mW. LED daha az akım aldığı hâlde transistör daha çok ısınır.`,
        `I_B = (5 − 0,7) / 22 kΩ = ${q(4.3 / 22e3, 'A')}. Gereken ${q(ic / b, 'A')}’in ${n(4.3 / 22e3 / (ic / b), 0)} katı; doyum sürer.`,
        'Boşta kalan baz gürültü toplayıp transistörü hafifçe açabilir. Direnç, bazı kararlı biçimde 0 V’a çeker.',
      ],
      extend: [
        'Anahtarın yerine LDR koy ve ışığa göre yanan bir lamba yap; hangi ışıkta transistör doyumdan çıkıyor?',
        'BC547’yi 2N2222 ile değiştir (Model alanından) ve 1,5 MΩ’luk deneyi yinele: I_C neden değişti?',
      ],
    },
    uses: [
      'Mikrodenetleyicinin zayıf pini, röle ve lambayı böyle bir transistör üzerinden açar.',
      'Uzaktan kumandanın kızılötesi LED’i, pilden kısa süreli büyük akımı transistörle çeker.',
      'Bilgisayar işlemcisindeki milyarlarca transistör de açık ya da kapalı anahtar gibi çalışır.',
      'Kart tamircisi, V_CE’yi ölçerek bir sürücü transistörün doyumda mı yoksa bozuk mu olduğunu anlar.',
    ],
    extend: [
      'Aynı işi PNP transistörle, yükü eksi hatta bağlayarak kur: baz hangi yöne çekilince açılır?',
      'BC547’nin katalog bilgisinden en büyük kollektör akımını bul; bu transistör 12 V’luk bir LED şeridini sürebilir mi?',
      'Ders 17.3’te aynı transistörü yükselteç olarak kutuplarken neden doyumdan uzak durulduğunu oku.',
    ],
  };
}

// ---- 4.2: 2N3904, 390 kΩ
{
  const [E, RB, b] = [9, 390e3, BJT_MODELS.npn['2N3904'].bf];
  const ib = (E - 0.7) / RB;
  const ic = b * ib;
  LABS['l4-kazanc'] = {
    lab: {
      aim: '2N3904 transistörünün akım kazancını iki ampermetreyle ölçmek ve aktif bölgede kollektör akımının yük direncine değil baz akımına bağlı olduğunu göstermek.',
      theory: [
        'Akım kazancı β (kataloglarda h_FE), kollektör akımının baz akımına oranıdır: β = I_C / I_B. Yalnız aktif bölgede geçerlidir.',
        'Baz akımını R_B belirler: I_B = (V − 0,7) / R_B.',
        'Kollektör–emiter gerilimi, pilden yük direncinde düşen gerilim çıkarılınca kalandır: V_CE = V − I_C · R_C. V_CE 0,3 V’un üstündeyken transistör aktif bölgededir.',
        'Aktif bölgede transistör bir akım kaynağı gibi davranır: R_C’yi değiştirmek akımı değil, V_CE’yi değiştirir.',
        'β parçadan parçaya ve sıcaklıkla çok değişir. Tasarım, kesin bir β değerine güvenmemelidir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Transistör', '2N3904', 'Dersteki BC547’den farklı bir β; ölçümle bulunacak'],
        ['R_B', '390 kΩ', `Baz akımı ${q(ib, 'A')}: 470 Ω’luk yükte aktif bölge`],
        ['R_C', '470 Ω, sonra 1 kΩ', 'Akım aynı kalırken V_CE’nin değiştiğini görmek için'],
      ],
      procedure: [
        'Transistörü seçip modelini 2N3904, R1’i (baz direnci) 390 kΩ yap.',
        'A1’den baz akımını, A2’den kollektör akımını oku; ikisini de mikroampere çevirip yaz.',
        'β = I_C / I_B’yi hesapla.',
        'Voltmetreden V_CE’yi kaydet. 0,3 V’tan büyük mü? Transistör hangi bölgede?',
        'R2’yi 1 kΩ yap. I_C’ye ve V_CE’ye yeniden bak: hangisi değişti, hangisi aynı kaldı?',
        'V_CE + I_C · R_C toplamını iki durum için hesapla; pilin gerilimini buluyor musun?',
        'Modeli BC547’ye çevirip I_C’yi oku; hiçbir direnci değiştirmediğin hâlde akımın neden arttığını açıkla.',
      ],
      expected: [
        HEAD,
        ['Baz akımı (390 kΩ)', q(ib, 'A'), '21,3 µA'],
        ['Kollektör akımı (2N3904)', q(ic, 'A'), '4,26 mA'],
        ['β = I_C / I_B', n(ic / ib, 0), '200'],
        ['V_CE (R_C = 470 Ω)', q(E - ic * 470, 'V'), '7,00 V'],
        ['V_CE (R_C = 1 kΩ)', q(E - ic * 1000, 'V'), '4,74 V'],
      ],
      errors: [
        'I_B’yi µA, I_C’yi mA bırakıp bölmek → β = 0,2 çıkar → ikisini de aynı birime çevir: 4260 µA / 21,3 µA.',
        'Küçük baz direnciyle β ölçmek → oran 200 yerine 20–50 çıkar, V_CE 0,1 V’tur → transistör doyumda; R_B’yi büyüt ya da R_C’yi küçült.',
        'A1 ile A2’yi karıştırmak → β = 0,005 gibi tersine bir sayı çıkar → bazdaki ampermetre mikroamper, kollektördeki miliamper gösterir.',
        'Ölçülen β’yı bütün 2N3904’ler için geçerli saymak → aynı tasarım başka parçayla bozulur → katalogdaki en küçük değere göre pay bırak.',
      ],
      questions: [
        'R_C’yi 470 Ω’dan 1 kΩ’a çıkarınca I_C neden değişmedi?',
        'R_C’yi hangi değerin üstüne çıkarırsan transistör doyuma girer?',
        'Bu transistörde I_E kaç miliamperdir?',
        'R_C = 470 Ω iken transistörün gücü kaç miliwatttır?',
        'I_C’yi β’dan bağımsız yapmak için emitere direnç eklemek neden işe yarar? Bir cümleyle açıkla.',
      ],
      answers: [
        'Aktif bölgede I_C = β · I_B’dir ve I_B’yi yalnız R_B belirler. Fazla direnç, V_CE’den karşılanır.',
        `V_CE ≈ 0,1 V’a inince doyum başlar: R_C = (9 − 0,1) / ${n(ic * 1000)} mA ≈ ${n(8.9 / ic / 1000, 1)} kΩ.`,
        `I_E = I_C + I_B = ${n(ic * 1000)} + 0,02 = ${n((ic + ib) * 1000)} mA. Çoğu hesapta I_E ≈ I_C alınır.`,
        `P = V_CE · I_C = ${n(E - ic * 470)} × ${n(ic * 1000)} ≈ ${n((E - ic * 470) * ic * 1000, 0)} mW; 625 mW’lık gövde için rahat.`,
        'Akım artmak isterse emiter direncindeki gerilim yükselir, baz–emiter gerilimi azalır ve akımı geri çeker; bu bir geri beslemedir.',
      ],
      extend: [
        'Modeli sırayla 2N2222 ve BD139 yapıp β’larını ölç; dört transistörü bir tabloda karşılaştır.',
        'R_B’nin yerine 1 MΩ potansiyometre ve ona seri 100 kΩ koy; I_B–I_C grafiğini on noktayla çiz.',
      ],
    },
    uses: [
      'Ses yükselteçlerinde transistör, küçük mikrofon sinyalini aktif bölgede büyütür.',
      'Multimetrelerin h_FE yuvası, transistörün kazancını bu deneydeki gibi baz ve kollektör akımından bulur.',
      'Sabit akımla sürülen LED aydınlatmada transistör aktif bölgede akım kaynağı gibi çalışır.',
      'Üretimde transistörler β’sına göre gruplanır (BC547A, B, C); kart tasarımcısı uygun grubu seçer.',
    ],
    extend: [
      'Ders 17.3’teki bölücülü kutuplamayı oku; β iki katına çıkınca I_C’nin neden az değiştiğini hesapla.',
      'I_C–V_CE çıkış eğrilerini araştır; bu föydeki iki noktayı eğrinin üstünde işaretle.',
      'Darlington bağlantısında kazançların neden çarpıldığını Ders 4.3’e geçmeden kendin tahmin et.',
    ],
  };
}

// ---- 4.3: 9 V, 30 Ω; TIP120 (3,3 kΩ) ve IRLZ44N
{
  const [E, r, RM, RB] = [9, 0.1, 30, 3300];
  const m = NMOS_MODELS.IRLZ44N;
  const vgs = (E * 100) / 101;
  const ron = 1 / (m.k * (vgs - m.vth));
  const i1 = (E - 0.6) / (RM + r);
  const i2 = E / (RM + r + ron);
  LABS['l4-motor'] = {
    lab: {
      aim: 'Aynı motoru önce Darlington transistörle (TIP120), sonra MOSFET’le (IRLZ44N) sürmek; anahtarın kendisinde ısıya dönen gücü ölçüp iki parçayı karşılaştırmak.',
      theory: [
        'Mikrodenetleyici pini motoru besleyemez; araya bir güç anahtarı girer. Pin yalnız bu anahtarı açıp kapatır.',
        'TIP120 iki transistörün art arda bağlanmış hâlidir (Darlington). Kazancı çok yüksektir (≈ 1000) ama baz–emiter arası 1,4 V ister ve açıkken üstünde belirgin bir gerilim kalır. Simülatörde bu ≈ 0,6 V, gerçek parçada akıma göre 0,9–2 V’tur.',
        'MOSFET gerilimle açılır; kapısından (gate) sürekli akım geçmez. Açıkken küçük bir direnç gibidir: R_DS ≈ 1 / (k · (V_GS − V_th)); IRLZ44N modelinde V_th = 2 V, k = 10 A/V².',
        'Anahtarda ısıya dönen güç: TIP120’de P = V_CE · I, MOSFET’te P = I² · R_DS.',
        'Motor bobinlidir. Kapanma anındaki gerilim darbesini, motora ters paralel bağlı serbest geçiş diyotu söndürür. Simülatördeki motor yalnız direnç gibi modellendiği için darbeyi burada göremezsin; gerçek devrede diyot şarttır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Besleme, motor', '9 V, 30 Ω', `Motor akımı en çok ${n(E / RM, 1)} A`],
        ['R_B (TIP120)', '3,3 kΩ', `I_B = ${q((E - 1.4) / RB, 'A')}; gereken ${n(i1, 2)} mA’in ${n(((E - 1.4) / RB / i1) * 1000, 0)} katı`],
        ['Kapı direnci', '1 kΩ', 'Açılma anındaki akım sıçramasını sınırlar'],
        ['Kapı–source direnci', '100 kΩ', 'Anahtar açıkken kapıyı 0 V’ta tutar'],
      ],
      procedure: [
        'Pili 9 V, motorun direncini 30 Ω, R1’i 3,3 kΩ yap. Anahtarı kapat: motor dönmeli.',
        'R1’i seçip baz akımını, motoru seçip akımını, TIP120’yi seçip gücünü kaydet.',
        'Anahtarı aç. TIP120’yi sil ve Parçalar’dan N-MOSFET ekle; modelini IRLZ44N yap.',
        'R1’i 1 kΩ yap ve boştaki ucunu Gate’e bağla. Drain’i motorun boş ucuna ve diyotun anoduna, Source’u pilin − ucuna bağla.',
        '100 kΩ’luk bir direnç ekleyip Gate ile pilin − ucu arasına koy. Bu direnç neden gerekli?',
        'Anahtarı kapat; motor akımını ve MOSFET’in gücünü kaydet.',
        'İki anahtarın gücünü karşılaştır: kaç kat fark var? Motor hangisiyle biraz daha hızlı döner?',
        'Anahtarı aç ve motorun durduğunu, akımın sıfırlandığını gör.',
      ],
      expected: [
        HEAD,
        ['TIP120’nin baz akımı', q((E - 1.4) / RB, 'A'), '2,33 mA'],
        ['Motor akımı (TIP120)', q(i1, 'A'), '278 mA'],
        ['TIP120’nin gücü', q(0.6 * i1, 'W'), '175 mW'],
        ['Motor akımı (IRLZ44N)', q(i2, 'A'), '299 mA'],
        ['IRLZ44N’nin gücü', q(i2 * i2 * ron, 'W'), '1,30 mW'],
      ],
      errors: [
        'Kapıyı boşta bırakmak (100 kΩ’u koymamak) → gerçek devrede anahtar açılınca motor dönmeyi sürdürebilir, çünkü kapı yükünü saklar; simülatör bunu göstermez → kapı ile source arasına 10–100 kΩ bağla.',
        'Diyotu ters bağlamak → anahtar kapanınca motor dönmez, pil diyot ve transistör üzerinden neredeyse kısa devre olur → şeritli uç (katot) + tarafta olmalı.',
        'Motoru source ile − uç arasına koymak → MOSFET tam açılmaz, motor yavaş döner ve MOSFET ısınır → N kanal anahtar yükün eksi tarafında durur.',
        'TIP120’nin baz akımını 0,7 V ile hesaplamak → hesap ölçümden %8 büyük çıkar → iki eklem var, 1,4 V çıkar.',
      ],
      questions: [
        'IRLZ44N yerine IRF540N (V_th = 4 V) kullanıp kapıyı 5 V’luk Arduino piniyle sürsen ne olurdu?',
        'Motor 3 A çekseydi iki anahtarda kaçar watt ısı çıkardı? (TIP120’de 1,5 V, MOSFET’te 33 mΩ kabul et.)',
        '100 kΩ kapıyı neden ancak binde birkaç oranında zayıflatır?',
        'Motor dönerken serbest geçiş diyotundan akım geçer mi?',
        'Gerçek TIP120 ile motor akımı bu tablodakinden küçük mü, büyük mü çıkar?',
      ],
      answers: [
        `Kapı eşiğin yalnız 1 V üstünde kalır; R_DS ≈ 1 / (8 × 1) = ${n(1 / 8, 3)} Ω olur. Motor döner ama anahtar kat kat fazla ısınır; 3,3 V’luk pinle hiç açılmaz.`,
        `TIP120: 1,5 × 3 = ${n(4.5, 1)} W, soğutucu gerekir. MOSFET: 3² × 0,033 = ${n(9 * 0.033, 1)} W, soğutucusuz çalışır.`,
        `1 kΩ ile 100 kΩ bölücü oluşturur: kapı 9 × 100 / 101 = ${n(vgs)} V görür. Kayıp %1 kadardır.`,
        'Hayır. Katodu 9 V’ta, anodu 0 V’a yakın olduğu için ters kutupludur; yalnız anahtar açıldığı anda iletir.',
        `Küçük. Gerçek parçada V_CE 0,9 V ya da fazladır: I ≈ (9 − 0,9) / 30,1 = ${q(8.1 / 30.1, 'A')}.`,
      ],
      extend: [
        'Anahtarın yerine Sinyal jeneratörü koyup 0–9 V, 100 Hz kare dalga ver; görev oranını %50 yapınca motorun ortalama gücü ne olur?',
        'IRLZ44N’yi IRF540N yapıp pili 9 V’tan 5 V’a indir; motor akımının ve MOSFET gücünün değişimini açıkla.',
      ],
    },
    uses: [
      'Pilli matkap ve elektrikli bisiklette motor akımını paralel MOSFET’ler taşır.',
      '3B yazıcının ısıtıcısı ve fanları, mikrodenetleyiciden MOSFET’le açılıp kapanır.',
      'Otomatik sulamada selenoid vana, serbest geçiş diyotlu bir güç transistörüyle sürülür.',
      'Otomobillerde röleler yerini, arızayı da bildirebilen akıllı MOSFET anahtarlara bırakıyor.',
    ],
    extend: [
      'Ders 10.3 ve 10.4’te aynı MOSFET’lerle motoru iki yönde süren H-köprüyü kur.',
      'IRLZ44N’nin katalog bilgisinde R_DS(on)’un hangi V_GS için verildiğini bul ve modelle karşılaştır.',
      'Serbest geçiş diyotunun motorun durma süresini neden uzattığını araştır; hızlı durdurma nasıl sağlanır?',
    ],
  };
}

// ---- 4.4: 10 V ve 6,5 V giriş, 68 Ω yük; LM317 240/680
{
  const RL = 68;
  const vL = 1.25 * (1 + 680 / 240);
  LABS['l4-regulator'] = {
    lab: {
      aim: '7805 regülatörünün çıkışını, ısı kaybını ve düşme sınırını ölçmek; aynı yükü LM317 ile iki dirençle ayarlanan başka bir gerilimde beslemek.',
      safety: ['Regülatör yük altında elle tutulamayacak kadar ısınabilir. Gerçek devrede birkaç yüz miliwattın üstünde metal sırtına soğutucu tak ve dokunmadan önce soğumasını bekle.'],
      theory: [
        'Regülatör, girişindeki yüksek ve değişken gerilimden sabit bir çıkış üretir. Doğrusal türde fazla gerilim içerideki bir transistörde ısıya döner.',
        'Isı: P = (V_giriş − V_çıkış) · I_yük. Giriş yükseldikçe regülatör daha çok ısınır, yükün gücü ise aynı kalır.',
        'Düşme gerilimi: 7805’in düzgün çalışması için giriş, çıkıştan en az 2 V yüksek olmalıdır. Giriş 7 V’un altına inince çıkış da onunla birlikte iner.',
        'LM317’nin çıkışı iki dirençle ayarlanır: V_ç = 1,25 · (1 + R2 / R1). R1 çıkış ile ADJ arasına, R2 ADJ ile − uç arasına konur.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Yük', '68 Ω, 1 W', `5 V’ta ${q(5 / RL, 'A')} çeker, ${q(25 / RL, 'W')} harcar`],
        ['Giriş', '10 V, sonra 6,5 V', 'Biri düşme sınırının üstünde, öteki altında'],
        ['LM317 dirençleri', '240 Ω, 680 Ω', `Çıkış ${n(vL)} V: iki standart dirençle 5 V’a yakın`],
      ],
      procedure: [
        'Yük direncini 68 Ω, kaynağı 10 V yap. Çıkış gerilimini ve yükün akımını kaydet.',
        '7805’i seçip gücünü oku. (V_giriş − V_çıkış) · I hesabıyla karşılaştır.',
        'Kaynağı 0,5 V’luk adımlarla azalt; çıkışın hangi girişten sonra düşmeye başladığını bul.',
        'Kaynağı 6,5 V’a getir ve çıkışı kaydet. Giriş ile çıkış arasındaki fark kaç volt?',
        'Kaynağı 10 V’a geri al. 7805’i sil, Parçalar’dan LM317 ekle: IN kaynağın + ucuna, OUT yüke ve voltmetreye.',
        '240 Ω’u OUT ile ADJ arasına, 680 Ω’u ADJ ile kaynağın − ucu arasına bağla. Çıkışı kaydet.',
        '680 Ω’u 1 kΩ yap; çıkışı önce formülle hesapla, sonra ölç.',
      ],
      expected: [
        HEAD,
        ['7805 çıkışı (giriş 10 V)', q(5, 'V'), '5,00 V'],
        ['Yük akımı (68 Ω)', q(5 / RL, 'A'), '73,5 mA'],
        ['7805’in gücü (giriş 10 V)', q((10 - 5) * (5 / RL), 'W'), '368 mW'],
        ['7805 çıkışı (giriş 6,5 V)', q(6.5 - 2, 'V'), '4,50 V'],
        ['LM317 çıkışı (240 Ω / 680 Ω)', q(vL, 'V'), '4,81 V'],
      ],
      errors: [
        '7805’in giriş ve çıkışını ters bağlamak → çıkış 5 V’a oturmaz → önden bakınca soldan sağa giriş, GND, çıkıştır.',
        'GND bacağını bağlamamak → çıkış girişe yakın bir değere çıkar, yük fazla gerilim görür → orta bacak kaynağın − ucuna gitmeli.',
        '6 V’luk pil paketiyle 7805 kullanmak → çıkış 4 V civarında kalır, mikrodenetleyici kararsız çalışır → düşük düşmeli (LDO) regülatör ya da daha yüksek giriş seç.',
        'LM317’de R1 ile R2’nin yerini değiştirmek → çıkış 1,69 V çıkar → sabit 1,25 V’un üzerinde durduğu direnç OUT–ADJ arasındakidir.',
      ],
      questions: [
        'Giriş 10 V’tan 15 V’a çıkarsa 7805’in gücü ne olur? Yükün gücü değişir mi?',
        'Bu devrenin 10 V girişteki verimi yaklaşık yüzde kaçtır?',
        'LM317 ile 9 V elde etmek için R2 kaç ohm olmalı? Giriş en az kaç volt olmalı?',
        'Çıkışa 0,1 µF, girişe 0,33 µF kondansatör neden konur?',
        '12 V’tan 5 V, 1 A gerekse 7805 kullanır mıydın?',
      ],
      answers: [
        `(15 − 5) × ${n(5 / RL, 4)} A = ${n(50 / RL)} W: iki katına çıkar. Yükün gücü aynı kalır (${n(25 / RL)} W), çünkü çıkış 5 V’tur.`,
        `Yaklaşık V_ç / V_g = 5 / 10 = %50. 7805’in kendi 5 mA’i de sayılırsa ${pct(25 / RL / (10 * (5 / RL + 0.005)), 0)} olur.`,
        `R2 = 240 × (9 / 1,25 − 1) = ${n(240 * (9 / 1.25 - 1), 0)} Ω (standart 1,5 kΩ ile 9,06 V). Giriş en az 11 V olmalı.`,
        'Regülatörün içindeki geri besleme devresinin kendi kendine salınmasını önler ve yük aniden değişince çıkışı kısa süre destekler.',
        'Hayır: (12 − 5) × 1 = 7 W ısı çıkar, büyük bir soğutucu gerekir. Anahtarlamalı (buck) dönüştürücü aynı işi birkaç yüz miliwatt kayıpla yapar.',
      ],
      extend: [
        'R2’nin yerine 5 kΩ potansiyometre koyarak ayarlı bir güç kaynağı yap; en düşük ve en yüksek çıkışını ölç.',
        '7805’in yerine 5,1 V’luk zener ve 47 Ω, 1 W’lık seri direnç kur; yükü söküp takınca çıkış ne kadar oynuyor?',
      ],
    },
    uses: [
      'Eski televizyon ve ses cihazlarının güç kartlarında 78xx serisi regülatörler sık görülür; tamirde ilk ölçülen parçalardandır.',
      'Arduino Uno kartında 5 V’u üreten parça da doğrusal bir regülatördür.',
      'Laboratuvar güç kaynağının “gerilim ayarı” düğmesi, LM317’deki gibi bir geri besleme bölücüsünü çevirir.',
      'Ses ve ölçü devreleri, anahtarlamalı kaynağın gürültüsünü süzmek için sonuna doğrusal regülatör koyar.',
    ],
    extend: [
      'Ders 10.2’de aynı işi yapan anahtarlamalı düşürücünün verimini ölç ve buradaki sonuçla karşılaştır.',
      'TO-220 gövdenin ısıl direncini (°C/W) bul; bu föydeki güçle soğutucusuz sıcaklık artışını hesapla.',
      'Seri zincir düşün: 12 V → 7 V (buck) → 5 V (7805). Toplam verim neden tek 7805’ten iyi olur?',
    ],
  };
}

// ---- 4.5: 20 ve 40 lx; eşik 2,70 V (konum %70)
{
  const vp = (lx) => (9 * ldrR(lx)) / (10e3 + ldrR(lx));
  const iL = (9 - 1.5 - VF('white')) / (470 + 20);
  LABS['l4-opamp'] = {
    lab: {
      aim: 'Op-amp’in iki girişini karşılaştırıp LED’i açıp kapattığını ölçmek; eşik gerilimini potansiyometreyle değiştirerek lambanın hangi ışıkta yanacağını ayarlamak.',
      theory: [
        'Op-amp iki girişi arasındaki farkı çok büyük bir kazançla yükseltir. Geri besleme yoksa çıkış iki uçtan birine yapışır: V₊ > V₋ ise yüksek (HIGH), değilse 0 V’a yakın (LOW).',
        'V₊, 10 kΩ ile LDR’nin bölücüsünden gelir: V₊ = 9 · R_LDR / (10 kΩ + R_LDR). Işık azalınca LDR’nin direnci ve V₊ büyür.',
        'V₋, potansiyometrenin orta ucudur ve eşiği belirler. Bu devrede konum arttıkça eşik azalır: V₋ = 9 · (1 − konum).',
        'LM358’in çıkışı besleme gerilimine tam ulaşamaz: yaklaşık V_CC − 1,5 V’ta kalır. Bu düşüm LED akımı hesabına katılır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Işık değerleri', '20 lx ve 40 lx', `V₊ sırasıyla ${n(vp(20))} V ve ${n(vp(40))} V`],
        ['Eşik', `${n(9 * 0.3)} V (konum %70)`, 'İki V₊ değerinin arasında: 20 lx’te yanar, 40 lx’te söner'],
        ['LED direnci', '470 Ω', `Beyaz LED’e yaklaşık ${q(iL, 'A')}`],
      ],
      procedure: [
        'İki Voltmetre ekle. Birinin + ucunu LM358’in IN1+ bacağına, ötekininkini IN1− bacağına, − uçlarını pilin − ucuna bağla.',
        'LDR’yi seçip ışığı 20 lx yap ve V₊’yı kaydet. 40 lx için yinele.',
        'Işığı 20 lx’e geri al, potansiyometreyi %0’a çevir: LED sönük olmalı. Konumu yavaşça artır ve LED’in yandığı ilk anda V₋’yi oku.',
        'Bulduğun eşiği 20 lx’teki V₊ ile karşılaştır. Aradaki fark neden bu kadar küçük?',
        'Potansiyometreyi %70 yap, V₋’yi kaydet. LM358’i seçip çıkış gerilimini, LED’i seçip akımını oku.',
        'Işığı 40 lx yap: LED sönmeli. Çıkış gerilimi kaça indi?',
        'Işığı 10 lx’lik adımlarla değiştirip lambanın hangi iki değer arasında karar değiştirdiğini bul.',
      ],
      expected: [
        HEAD,
        ['V₊ (20 lx)', q(vp(20), 'V'), '3,28 V'],
        ['V₊ (40 lx)', q(vp(40), 'V'), '2,23 V'],
        ['LED’in yandığı ilk eşik gerilimi (20 lx)', q(vp(20), 'V'), '3,24 V'],
        ['Eşik gerilimi (konum %70)', q(9 * 0.3, 'V'), '2,70 V'],
        ['Çıkış gerilimi (HIGH)', q(9 - 1.5 - 20 * iL, 'V'), '7,32 V'],
        ['LED akımı (HIGH)', q(iL, 'A'), '9,06 mA'],
      ],
      errors: [
        'IN1+ ile IN1−’yi karıştırmak → lamba gündüz yanar, gece söner → LDR bölücüsü + girişe, potansiyometre − girişe gitmeli.',
        'LED akımını 9 V’tan hesaplamak → 12,6 mA beklenir, ölçüm 9 mA çıkar → op-amp’in çıkışı 9 V’a ulaşmaz; 1,5 V’luk düşümü çıkar.',
        'Eşiği iki ışık değerinin V₊’larının dışında seçmek → LED hep yanar ya da hep söner → eşik, iki gerilimin arasında olmalı.',
        'LED’i dirençsiz bağlamak → op-amp en büyük akımını verir, LED ve entegre zorlanır → çıkışa her zaman seri direnç koy.',
      ],
      questions: [
        'Konum %70 iken LED hangi ışıkta yanmaya başlar? LDR formülüyle hesapla.',
        'LED tam eşikte neden titreyebilir? Bunu ne önler?',
        'LDR ile 10 kΩ’un yerini değiştirsen devre nasıl davranır?',
        'Potansiyometreyle ölçtüğün ilk eşik, V₊’dan neden biraz küçük çıktı?',
        'Bu lambayla 230 V’luk bir ampulü yakmak için çıkışa ne eklemen gerekir?',
      ],
      answers: [
        `V₊ = 2,70 V için R_LDR = 10 kΩ × 2,7 / 6,3 = ${n((10 * 2.7) / 6.3)} kΩ. Işık = 10 × (${n(27 / 6.3)} / 10)^(−1/0,8) ≈ ${n(10 * (2.7 / 6.3) ** (-1 / 0.8), 0)} lx.`,
        'Işıktaki ufak oynamalar V₊’yı eşiğin iki yanına atar. Çıkıştan + girişe verilen küçük bir geri besleme (histerezis) iki ayrı eşik oluşturup titremeyi keser.',
        'Tersine çalışır: ışık arttıkça V₊ yükselir ve LED aydınlıkta yanar. Aynı sonuç girişleri değiştirerek de elde edilir.',
        'Potansiyometre %1’lik adımlarla dönüyor; her adım 90 mV’tur. LED, V₋ gerçek eşiğin altına indiği ilk adımda yanar.',
        'Bir transistör ve röle (ya da yalıtımlı röle modülü). Op-amp rölenin bobinini sürer; şebeke tarafı ayrı ve yalıtılmış kalır, bağlantısını yetkili kişi yapar.',
      ],
      extend: [
        'OUT1 ile IN1+ arasına 220 kΩ ekleyip histerezis kur; yanma ve sönme ışıklarını ayrı ayrı ölç.',
        'LM358’in ikinci op-amp’ini kullanarak “çok karanlık” için ikinci bir LED ekle; iki eşik iki lamba.',
      ],
    },
    uses: [
      'Sokak lambalarının ve bahçe aydınlatmasının alacakaranlık anahtarı bu devrenin güçlü hâlidir.',
      'Buzdolabı ve kombi termostatı, sıcaklık sensörünü bir eşikle karşılaştırıp motoru ya da brülörü açar.',
      'Pil koruma devreleri hücre gerilimini sabit bir referansla karşılaştırıp fazla boşalmayı keser.',
      'Çizgi izleyen robotun kızılötesi sensör kartındaki küçük mavi potansiyometre, bu föydeki eşik ayarıdır.',
    ],
    extend: [
      'Ders 18.5’te Schmitt tetikleyicinin iki eşiğini hesaplamayı öğrenip bu lambaya uygula.',
      'Aynı kararı Ders 8.3’teki gibi Arduino ile ver; hangi durumda op-amp daha iyi seçimdir?',
      'LM393 gibi gerçek karşılaştırıcıların op-amp’ten farkını (hız, açık kollektör çıkış) araştır.',
    ],
  };
}

// ---- 4.6: 10 kΩ, 15 kΩ, 22 µF
{
  const [R1, R2, C] = [10e3, 15e3, 22e-6];
  const [tH, tL] = [Math.LN2 * (R1 + R2) * C, Math.LN2 * R2 * C];
  LABS['l4-555'] = {
    lab: {
      aim: '555’in ürettiği kare dalgayı osiloskopla ölçmek; frekansı, doluluk oranını ve kondansatörün hangi iki gerilim arasında gidip geldiğini formüllerle karşılaştırmak.',
      theory: [
        '555, zamanlama kondansatörünü V_CC’nin ⅓’ü ile ⅔’ü arasında doldurup boşaltır. Dolarken çıkış HIGH, boşalırken LOW’dur.',
        'Dolma yolu R1 + R2’dir: t_H = 0,693 · (R1 + R2) · C. Boşalma yolu yalnız R2’dir: t_L = 0,693 · R2 · C.',
        'Frekans f = 1 / (t_H + t_L) ≈ 1,44 / ((R1 + 2 · R2) · C).',
        'Doluluk oranı, periyodun HIGH geçen payıdır: D = (R1 + R2) / (R1 + 2 · R2). R1 küçüldükçe %50’ye yaklaşır, altına inemez.',
        '0,693 sayısı ln 2’dir: iki eşik arasında kalan fark tam yarıya iner.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['R1, R2', '10 kΩ, 15 kΩ', `R1 bilerek büyük: doluluk ${pct((R1 + R2) / (R1 + 2 * R2))}, %50’den belirgin farklı`],
        ['C', '22 µF', `Periyot ${n(tH + tL)} s: gözle de sayılabilir`],
        ['Osiloskop', 'CH1 çıkış, CH2 kondansatör', 'İki olayın aynı anda değiştiği görülsün'],
      ],
      procedure: [
        '555’e bağlı dirençlerden 1 kΩ olanı 10 kΩ, 47 kΩ olanı 15 kΩ yap; kondansatörü 22 µF’a ayarla.',
        'Osiloskop ekle. CH1’i 555’in OUT bacağına, CH2’yi kondansatörün + ucuna, GND’yi pilin − ucuna bağla.',
        'Zaman/bölmeyi 0,5 s, V/bölmeyi iki kanalda 2 V yap ve ekran dolana kadar bekle.',
        'Osiloskop kartından CH1’in frekansını oku. LED’in 10 saniyede kaç kez yandığını sayıp karşılaştır.',
        'Zaman/bölmeyi 0,1 s yap. HIGH ve LOW sürelerini kareleri sayarak bul; doluluk oranını hesapla.',
        'CH2’nin en düşük ve en yüksek gerilimini oku. 9 V’un üçte biri ve üçte ikisiyle karşılaştır.',
        'CH1’in değiştiği anlarda CH2’nin yönünün nasıl döndüğünü bir cümleyle yaz.',
      ],
      expected: [
        HEAD,
        ['Frekans', q(1 / (tH + tL), 'Hz'), '1,62 Hz'],
        ['HIGH süresi (LED yanık)', q(tH, 's'), '393 ms'],
        ['LOW süresi (LED sönük)', q(tL, 's'), '226 ms'],
        ['Doluluk oranı', pct(tH / (tH + tL)), '%63,5'],
        ['Kondansatörün en düşük gerilimi', q(3, 'V'), '3,00 V'],
        ['Kondansatörün en yüksek gerilimi', q(6, 'V'), '6,00 V'],
      ],
      errors: [
        'THR (6) ile TRIG (2) bacaklarını birleştirmemek → çıkış tek konumda kalır, LED yanıp sönmez → ikisi de kondansatörün + ucuna gitmeli.',
        'kΩ ile µF’ı çarpıp sonucu saniye sanmak → periyot 600 saniye gibi çıkar → kΩ × µF = ms.',
        'R2’yi sıfıra yakın seçmek → LED sürekli yanık görünür, DIS bacağından büyük akım akar → R2’yi en az 1 kΩ tut.',
        'Osiloskobun GND ucunu bağlamamak → ekranda anlamsız bir çizgi görünür → GND’yi devrenin − ucuna bağla.',
      ],
      questions: [
        'HIGH süresi hesaptan neden yaklaşık %3 uzun ölçüldü? (Osiloskobun girişi 1 MΩ’dur.)',
        'Besleme 9 V’tan 6 V’a inerse frekans değişir mi, eşikler kaç volt olur?',
        'Doluluk oranını %55’e indirmek için R1 kaç kiloohm olmalı? (R2 = 15 kΩ)',
        'Aynı dirençlerle 440 Hz’lik bir “la” sesi üretmek için kondansatör kaç nanofarad olmalı?',
        'LED’i OUT ile − uç arasına değil, + uç ile OUT arasına bağlarsan ne zaman yanar?',
      ],
      answers: [
        'Prob kondansatöre paralel 1 MΩ ekler ve dolma akımının bir kısmını çalar; kondansatör 9 V’a değil 8,8 V’a doğru dolar, ⅔’e ulaşması uzar. CH2’yi ayırınca süre hesapla örtüşür.',
        'Frekans değişmez, çünkü eşikler beslemenin kesirleridir. Yeni eşikler 2 V ve 4 V olur.',
        `D = (R1 + 15) / (R1 + 30) = 0,55 → R1 = (0,55 × 30 − 15) / 0,45 = ${n((0.55 * 30 - 15) / 0.45, 1)} kΩ; standart 3,3 kΩ.`,
        `C = 1,44 / (440 × 40 kΩ) = ${n((1.44 / (440 * 40e3)) * 1e9, 0)} nF; en yakın standart 82 nF.`,
        'Çıkış LOW iken. O zaman akım + uçtan LED ve direnç üzerinden 555’in çıkışına girer; yanık kalma süresi t_L olur.',
      ],
      extend: [
        'R2’ye paralel, anodu DIS tarafında bir diyot ekle. Kondansatör R1 üzerinden dolup R2 üzerinden boşalır; doluluk oranını %50’nin altına indir.',
        'LED kolunun yerine 100 Ω ile seri Hoparlör bağlayıp kondansatörü 0,1 µF yap; sesi dinle, frekansını osiloskopla ölç.',
      ],
    },
    uses: [
      'Araçların sinyal lambası ve iş makinelerinin ikaz ışığı uzun yıllar 555 benzeri zamanlayıcılarla yakıldı.',
      'Basit oyuncaklarda siren ve bip sesini üreten devre çoğunlukla bir 555’tir.',
      'Laboratuvarda sayıcı ve kaydedici deneylerine saat sinyali 555’ten verilir.',
      'Fan ve LED parlaklığını ayarlayan ucuz PWM modüllerinin birçoğunda 555 bulunur.',
    ],
    extend: [
      'Ders 6.3’te bu saati onluk sayıcıya bağlayıp yürüyen ışık yap.',
      '555’in monostable (tek atımlık) bağlantısını araştır; 10 saniyelik bir merdiven lambası için R ve C seç.',
      'Direnç ±%5, kondansatör ±%20 saparsa frekansın en kötü durumda kaç hertz ile kaç hertz arasında kalacağını hesapla.',
    ],
  };
}

// ================================================================== Seviye 5

// ---- 5.1: 6 V, 60 Hz; 100 Ω + 200 Ω
{
  const [V, R1, R2, f] = [6, 100, 200, 60];
  const I = V / (R1 + R2);
  LABS['l5-ac'] = {
    lab: {
      aim: 'Alternatif gerilimin multimetrede okunan etkin (RMS) değeri ile osiloskopta görülen tepe değerini aynı anda ölçmek; RMS değerlerle akım ve güç hesaplamak.',
      safety: [
        'Prizdeki 230 V AC öldürücüdür. Bu föyü yalnız simülasyonda uygula. Gerçekte AC deneyi, yalıtımlı küçük bir trafonun düşük gerilimli çıkışıyla ve öğretmen gözetiminde yapılır.',
        'Osiloskobun toprak klipsi şebeke toprağına bağlı olabilir; prize bağlı bir devreye asla osiloskop takma.',
      ],
      theory: [
        'Alternatif akım (AC) yönünü sürekli değiştirir. Sinüs biçimli şebeke gerilimi saniyede 50 ya da 60 kez tekrarlar; bu sayıya frekans (f), bir tekrarın süresine periyot (T = 1 / f) denir.',
        'RMS (etkin) değer, aynı direnci aynı ölçüde ısıtan DC gerilimdir. Etiketlerde ve multimetrede yazan hep RMS’dir.',
        'Sinüste tepe değer V_p = √2 · V_RMS ≈ 1,414 · V_RMS’dir. Parçaların dayanma gerilimi tepeye göre seçilir.',
        'Dirençli devrede Ohm yasası RMS değerlerle aynen çalışır: I = V / R ve ortalama güç P = V · I. Seri dirençler AC’de de gerilimi oranlarına göre bölüşür.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Kaynak', '6 V RMS, 60 Hz', 'Düşük ve güvenli; Kuzey Amerika’daki şebeke frekansı'],
        ['R1, R2', '100 Ω, 200 Ω', 'Gerilim 1 : 2 oranında bölünsün'],
        ['Zaman / bölme', '5 ms', `10 bölme = 50 ms: ekranda ${n(0.05 * f, 0)} periyot`],
      ],
      procedure: [
        'AC kaynağı seçip gerilimi 6 V, frekansı 60 Hz yap. R2’yi 200 Ω’a çıkar.',
        'Multimetre V∿ kademesinde kaynağın uçlarında: RMS gerilimi kaydet.',
        'Osiloskobun zaman/bölmesini 5 ms yap. Kartında yazan Vpp / Vmaks satırından Vmaks’ı, yani tepe değeri oku.',
        'Ardışık iki tepe arasındaki kareleri sayıp periyodu bul; 1 / T’yi kartta yazan frekansla karşılaştır.',
        'Tepe değeri RMS’ye böl. Bulduğun sayı √2’ye ne kadar yakın?',
        'Multimetrenin iki kablosunu silip R2’nin uçlarına taşı ve gerilimini kaydet. R1’de kaç volt kaldığını hesapla.',
        'R2’nin ortalama gücünü P = V² / R ile, ölçtüğün RMS değerden hesapla.',
      ],
      expected: [
        HEAD,
        ['Kaynağın RMS gerilimi (multimetre)', q(V, 'V'), '6,00 V'],
        ['Tepe değer (osiloskopta Vmaks)', q(V * Math.SQRT2, 'V'), '8,48 V'],
        ['Periyot (60 Hz)', q(1 / f, 's'), '16,7 ms'],
        ['200 Ω’luk direncin RMS gerilimi', q(I * R2, 'V'), '4,00 V'],
        ['200 Ω’luk direncin ortalama gücü', q(I * I * R2, 'W'), '79,9 mW'],
      ],
      errors: [
        'Multimetreyi V ⎓ kademesinde bırakmak → sayı sürekli oynar (gerçek alette 0 V’a yakın okunur) → AC için V∿ kademesini seç.',
        'Gücü tepe değerle hesaplamak → 160 mW çıkar, gerçeğin iki katı → ortalama güç için RMS kullan.',
        'Osiloskoptaki Vpp’yi tepe değer sanmak → 17 V okunup multimetreyle karşılaştırılınca kafa karışır → Vpp iki tepe arasıdır; yarısını al.',
        'Zaman/bölme çok büyük seçildiğinde dalgalar birbirine yapışır → frekans okunamaz → ekranda 2–4 periyot kalacak biçimde küçült.',
      ],
      questions: [
        'Bu devrede RMS akım kaç miliamperdir? Akımın tepe değeri kaçtır?',
        'Frekansı 60 Hz’den 50 Hz’e indirirsen dirençlerin gücü değişir mi?',
        '6 V AC ile 6 V DC aynı ampulü eşit parlaklıkta mı yakar?',
        'Bu kaynağa takılacak bir kondansatörün dayanma gerilimi en az kaç volt olmalı?',
        'R1 ve R2’nin RMS gerilimlerini toplayınca neden tam kaynak gerilimi çıkıyor? (Kondansatörde bu her zaman böyle değildir.)',
      ],
      answers: [
        `I = 6 / 300 = ${n(I * 1000, 0)} mA RMS; tepesi ${n(I * 1000, 0)} × 1,414 = ${n(I * 1000 * Math.SQRT2, 1)} mA.`,
        'Hayır. Direncin değeri frekansa bağlı değildir; RMS aynı kaldığı sürece güç de aynıdır. Yalnız periyot 16,7 ms’den 20 ms’ye uzar.',
        'Evet. RMS’nin tanımı budur: aynı ısıtma etkisini veren DC değer.',
        `En az tepe değer kadar: ${n(V * Math.SQRT2, 1)} V. Pay bırakıp 16 V’luk seçilir.`,
        'Dirençlerde gerilim ile akım aynı anda tepe yapar; iki gerilim aynı fazda olduğu için doğrudan toplanır. Kondansatörün gerilimi akımdan geridedir, tepeler çakışmaz.',
      ],
      extend: [
        'Osiloskobun CH2’sini R2’nin uçlarına bağla; iki dalganın aynı anda sıfırdan geçtiğini göster.',
        'R1’in yerine 1N4007 diyot koy. Ekrandaki dalga nasıl değişti? Ders 5.3’ün başlangıç noktası budur.',
      ],
    },
    uses: [
      'Elektrik teknisyeni prizi, trafoyu ve motoru RMS değerlerle ölçer; bütün etiketler RMS’dir.',
      'Yalıtım ve kondansatör seçen tasarımcı tepe değere bakar: 230 V’luk hatta parçalar yaklaşık 325 V görür.',
      'Müzik sistemlerinde “RMS güç” sürekli verilebilen gücü, “tepe güç” anlık değeri anlatır.',
      'Elektrik sayacı, gerilim ve akımın anlık çarpımının ortalamasını toplayıp kWh yazar.',
    ],
    extend: [
      'Ders 5.2’de sinüs dışındaki dalgalarda √2 kuralının neden geçersiz olduğunu multimetreyle ölç.',
      '50 Hz ve 60 Hz’lik ülkelerin haritasını araştır; bir trafo ve bir saat motoru yanlış frekansta nasıl etkilenir?',
      'Ders 16.1’deki fazör kavramını oku: gerilim ve akım arasındaki gecikme nasıl gösterilir?',
    ],
  };
}

// ---- 5.2: 200 Hz, 3 V genlik; sinüs, kare, üçgen; 1 kΩ ve 100 Ω yük
{
  const vp = (R) => (3 * R) / (R + 50);
  LABS['l5-osiloskop'] = {
    lab: {
      aim: 'Osiloskop ekranından periyot, frekans ve tepe-tepe gerilim okumak; aynı tepe değerli üç dalganın RMS değerlerini ölçmek ve jeneratörün çıkış direncini yükle ortaya çıkarmak.',
      theory: [
        'Osiloskop gerilimin zamanla değişimini çizer. Yatay eksen zaman/bölme, dikey eksen V/bölme ile okunur; ekranda yatayda 10 bölme vardır.',
        'Periyot = bir dalganın kapladığı bölme × zaman/bölme. Frekans f = 1 / T’dir.',
        'Sinyal jeneratöründe genlik tepe değerdir: 3 V genlik, 6 V tepe-tepe (Vpp) demektir.',
        'RMS dalganın biçimine bağlıdır: sinüste V_p / √2, karede V_p, üçgende V_p / √3.',
        'Jeneratörün içinde 50 Ω’luk bir çıkış direnci vardır. Yük bağlanınca bölücü oluşur: V_çıkış = V_iç · R_yük / (R_yük + 50).',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Frekans', '200 Hz', 'Periyot 5 ms: 1 ms/bölmede tam 5 kare, okuması kolay'],
        ['Genlik', '3 V', '1 kΩ yükte çıkışa ~2,86 V ulaşır; 1 V/bölme ekranı doldurur'],
        ['Yükler', '1 kΩ, 100 Ω', 'Biri 50 Ω’un 20 katı, öteki 2 katı'],
      ],
      procedure: [
        'Jeneratörü seç: dalga sinüs, frekans 200 Hz, genlik 3 V, DC kayma 0. Osiloskobu 1 ms/bölme ve 1 V/bölme yap.',
        'Bir dalganın yatayda kaç kare kapladığını say; periyodu ve frekansı hesapla, karttaki değerle karşılaştır.',
        'Tepe-tepe gerilimi önce kareleri sayarak, sonra karttaki Vpp satırından oku.',
        'Parçalar’dan Multimetre ekle, V∿ kademesine al ve jeneratörün uçlarına bağla. Sinüsün RMS değerini kaydet.',
        'Dalgayı sırayla kare ve üçgen yap; ekranda tepe değer aynı kalırken RMS’nin değiştiğini tabloya yaz.',
        'Dalgayı sinüse çevir. Yük direncini 100 Ω yap ve Vpp’yi yeniden oku.',
        'İki Vpp değerinden jeneratörün iç direncini hesapla; ayarlanan 6 Vpp’yi yüksüz değer kabul et.',
      ],
      expected: [
        HEAD,
        ['Sinüs frekansı', q(1 / 0.005, 'Hz'), '200 Hz'],
        ['Tepe-tepe gerilim (1 kΩ yük)', q(2 * vp(1000), 'V'), '5,71 V'],
        ['Sinüsün RMS değeri (multimetre)', q(vp(1000) / Math.SQRT2, 'V'), '2,02 V'],
        ['Kare dalganın RMS değeri', q(vp(1000), 'V'), '2,86 V'],
        ['Üçgen dalganın RMS değeri', q(vp(1000) / Math.sqrt(3), 'V'), '1,65 V'],
        ['Tepe-tepe gerilim (100 Ω yük)', q(2 * vp(100), 'V'), '4,00 V'],
      ],
      errors: [
        'Zaman/bölmeyi 10 ms’de bırakmak → 20 dalga birbirine yapışır, sayılamaz → bir periyodun 3–5 kare kapladığı ayarı seç.',
        'Genliği Vpp sanmak → 3 V ayarlayıp ekranda 3 V beklenir, iki katı görülür → jeneratördeki genlik tepe değerdir.',
        'Osiloskobun GND ucunu jeneratörün sinyal ucuna bağlamak → dalga ters görünür ya da çizgi düzleşir → GND ile GND, CH1 ile sinyal ucu birleşmeli.',
        'Kare dalgada V_p / √2 kullanmak → 2,02 V beklenir, 2,86 V okunur → √2 yalnız sinüs içindir.',
      ],
      questions: [
        'Ekranda 6 V yerine neden 5,71 Vpp görüldü?',
        'Üç dalganın tepesi aynı olduğu hâlde kare dalga direnci en çok neden ısıtır?',
        '100 Ω yükteki ölçümden jeneratörün iç direncini hesapla.',
        '200 Hz’lik dalgada ekrana tam 2 periyot sığması için zaman/bölme ne olmalı?',
        'Kare dalgada jeneratörün DC kaymasını da 3 V yapsan 1 kΩ’daki sinyal hangi iki değer arasında gidip gelir? Bu sinyal nerede işe yarar?',
      ],
      answers: [
        `İçteki 50 Ω ile 1 kΩ’luk yük gerilimi böler: 6 × 1000 / 1050 = ${n(2 * vp(1000))} V.`,
        'Kare dalga bütün periyot boyunca tepe değerindedir; sinüs ve üçgen zamanının çoğunu daha küçük değerlerde geçirir. RMS bu farkı ölçer.',
        `Yüksüz 6 V, yüklü 4 V: R_iç = 100 × (6 − 4) / 4 = ${n((100 * 2) / 4, 0)} Ω.`,
        '2 periyot = 10 ms; 10 bölmeye yayılırsa 1 ms/bölme gerekir.',
        '0 V ile 5,7 V arasında. Tek yönlü böyle bir kare dalga, sayıcı ve mantık devrelerine saat sinyali olarak verilir.',
      ],
      extend: [
        'Osiloskobun CH2’sine ikinci bir jeneratör bağla (300 Hz) ve iki dalgayı üst üste izle.',
        'Kare dalganın görev oranını %25 yap; RMS’yi önce hesapla (V_p değişmez), sonra ölç.',
      ],
    },
    uses: [
      'Tamirci, ses yükselteci arızasında sinyalin hangi katta kaybolduğunu osiloskopla adım adım izler.',
      'Gömülü yazılım geliştiren mühendis PWM ve haberleşme hatlarının süresini ekrandan ölçer.',
      'Kalp grafiği (EKG) cihazı, kalbin milivoltluk sinyalini aynı mantıkla zamana karşı çizer.',
      'Otomobil servisinde ateşleme ve enjektör sinyalleri taşınabilir osiloskopla incelenir.',
    ],
    extend: [
      'Gerçek bir osiloskopta tetikleme (trigger) ayarının ne yaptığını araştır; ekrandaki dalga neden onsuz kayar?',
      'Kare dalganın sinüslerin toplamı olduğunu (Fourier) oku; Ders 5.4’teki filtre karenin köşelerini neden yuvarlar?',
      '10× probun ölçülen devreyi neden daha az yüklediğini Ders 4.6’daki ölçümle açıkla.',
    ],
  };
}

// ---- 5.3: 230 V → 6 V, 220 µF, 470 Ω
{
  const [Vs, R, C] = [6, 470, 220e-6];
  const Vp = Vs * Math.SQRT2 - 1.4;
  const I = Vp / R + (Vp - VF('green')) / 1000;
  const dV = I / (2 * 50 * C);
  LABS['l5-dogrultma'] = {
    lab: {
      aim: 'Şebeke gerilimini trafo, köprü diyot ve kondansatörle doğru gerilime çevirmek; çıkışın tepe değerini ve dalgalanmasını ölçüp basit formüllerle karşılaştırmak.',
      safety: [
        'Trafonun birinci sargısı 230 V’a bağlıdır; dokunmak öldürebilir. Bu devreyi gerçekte açık olarak kurma: hazır, kapalı kutulu ve yalıtımlı bir adaptör ya da trafo kullan.',
        'Elektrolitik kondansatörü doğru yönde bağla ve dayanma gerilimini tepe değerin rahatça üstünde seç; aksi hâlde patlar.',
        'Fiş çekildikten sonra da kondansatör bir süre dolu kalır. Dokunmadan önce gerilimi ölç.',
      ],
      theory: [
        'Trafo gerilimi sarım oranında düşürür: V_s = V_p · (N_s / N_p). 230 V × 0,0261 ≈ 6 V RMS.',
        'Köprüdeki dört diyotun ikisi her yarım dalgada iletir; negatif yarım dalgalar yukarı çevrilir. Yolda iki diyot olduğu için yaklaşık 1,4 V kaybedilir.',
        'Kondansatör her yarım dalganın tepesinde dolar: V_tepe ≈ √2 · V_s − 1,4. İki tepe arasında yükü tek başına besler ve gerilimi biraz düşer.',
        'Dalgalanma (tepe-tepe) yaklaşık ΔV = I_yük / (2 · f · C)’dir. Şebeke 50 Hz iken tepeler 100 Hz’de gelir.',
        'Bu formül kondansatörün 10 ms’nin tamamında boşaldığını varsayar. Gerçekte tepeye yakın 2–3 ms boyunca doldurulur; ölçülen dalgalanma bu yüzden hesaptan küçük çıkar. Formül güvenli tarafta kalan bir üst sınırdır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Trafo', '230 V → 6 V', 'Beklenen çıkış 7 V civarında: 5 V’luk regülatörün hemen sınırında'],
        ['Yük', '470 Ω, 1 W', `Yük ve LED kolu birlikte ≈ ${q(I, 'A')}`],
        ['C', '220 µF, 25 V', `Hesapla ${n(dV, 1)} V dalgalanma: ekranda açıkça görülecek kadar büyük`],
      ],
      procedure: [
        'Trafoyu seçip sarım oranını “230 V → 6 V” yap. 1 W’lık yük direncini 470 Ω, kondansatörü 220 µF’a ayarla.',
        'Parçalar’dan Multimetre ekle, V∿ kademesinde trafonun iki sekonder ucuna bağla. RMS değeri kaydet.',
        'Osiloskobu seç: CH1 kondansatörün gerilimidir. Zaman/bölmeyi 5 ms, CH1’i 2 V/bölme yap.',
        'Karttan CH1’in Vmaks ve Vpp değerlerini oku; ikincisi dalgalanmadır.',
        'İki tepe arasındaki süreyi ölç ve dalgalanmanın frekansını bul. Trafo çıkışındaki (CH2) frekansın kaç katı?',
        'Kondansatörün ortalama gerilimini (Vmaks − Vpp / 2) yük direncine bölerek yük akımını hesapla.',
        'Kondansatörü 470 µF ve 1000 µF yap; dalgalanmanın her seferinde nasıl değiştiğini yaz.',
      ],
      expected: [
        HEAD,
        ['Sekonder gerilimi (RMS)', q(230 * 0.0261, 'V'), '5,99 V'],
        ['Kondansatörün en yüksek gerilimi', q(Vp, 'V'), '7,21 V'],
        ['Dalgalanma (tepe-tepe)', q(dV, 'V'), '661 mV'],
        ['Dalgalanmanın frekansı', q(2 * 50, 'Hz'), '100 Hz'],
        ['Yük direncinin ortalama akımı', q((Vp - dV / 2) / R, 'A'), '14,7 mA'],
      ],
      errors: [
        'Çıkışın trafo etiketindeki 6 V olmasını beklemek → 7 V civarı ölçülünce “bozuk” sanılır → kondansatör RMS’ye değil tepeye dolar.',
        'Kondansatörü ters bağlamak → uyarı çıkar, patlar ve çıkış dalgalı kalır → şeritli uç köprünün − ucuna gitmeli.',
        'Tek diyot koparsa → çıkışın dalgalanması büyür ve frekansı 50 Hz’e iner → osiloskopta 20 ms’lik aralık görürsen köprünün bir kolu açık demektir.',
        'Dalgalanmayı V⎓ multimetresiyle aramak → sayı oynar, büyüklüğü okunamaz → tepe-tepe değeri osiloskopla ölç.',
      ],
      questions: [
        'Ölçülen dalgalanma neden formülden yaklaşık %27 küçük?',
        'Bu çıkışa 7805 bağlasan 5 V düzgün çıkar mı?',
        'Dalgalanmayı 0,2 V’a indirmek için yaklaşık kaç µF gerekir?',
        'Köprüde tek bir diyot açık devre olursa dalgalanma ve frekansı nasıl değişir?',
        'Kondansatörü tamamen söksen yük direncindeki gerilim nasıl görünür?',
      ],
      answers: [
        'Formül 10 ms boyunca boşalma varsayar. Oysa kondansatör her tepede birkaç milisaniye boyunca dolar ve yalnız yaklaşık 7 ms boşalır; gerilim düşerken yükün akımı da azalır.',
        'Hayır. En düşük gerilim 7,2 − 0,66 ≈ 6,55 V’tur; 7805 en az 7 V ister. Çıkış her tepe arasında kısa süreyle 5 V’un altına iner; daha yüksek gerilimli bir trafo (ör. 230 V → 12 V) gerekir.',
        `Formülle C = I / (2 · f · ΔV) = ${n(I * 1000, 0)} mA / (100 × 0,2) = ${n((I / 20) * 1e6, 0)} µF; standart 1000 µF seçilir.`,
        'Yarım dalgaların biri eksilir: tepeler 20 ms arayla gelir, frekans 50 Hz’e iner ve dalgalanma yaklaşık iki katına çıkar.',
        'Saniyede 100 kez 0 ile 7 V arasında inip kalkan, hep pozitif tümsekler. Ortalaması düşüktür ve elektronik devreyi beslemeye uygun değildir.',
      ],
      extend: [
        'Kondansatörün arkasına 7805 ekle, trafoyu 12 V’a al ve regülatör çıkışındaki dalgalanmayı ölç.',
        'Köprünün yerine tek bir 1N4007 kullan; aynı kondansatörle dalgalanmanın ne kadar büyüdüğünü göster.',
      ],
    },
    uses: [
      'Kapı zili, eski radyo ve ses cihazlarının güç kaynağı bu dört parçadan oluşur.',
      'Telefon şarj cihazının girişinde de köprü ve kondansatör vardır; yalnız trafo yüksek frekansta çalışacak kadar küçülmüştür.',
      'Uğuldayan bir yükselteçte tamirci önce kurumuş filtre kondansatörünü arar; 100 Hz’lik ses buradan gelir.',
      'Kaynak makinesi ve akü şarj cihazında aynı köprü yüzlerce amper için yapılır.',
    ],
    extend: [
      'Ders 4.4’teki regülatörle bu devreyi birleştirip kendi 5 V’luk güç kaynağını tasarla; ısı ve dalgalanma payını hesapla.',
      'Ders 17.2’deki gerilim katlayıcıyı oku: aynı trafodan iki kat gerilim nasıl alınır?',
      'Üç fazlı köprü doğrultucunun neden daha az dalgalandığını araştır.',
    ],
  };
}

// ---- 5.4: 2,2 kΩ, 0,47 µF
{
  const [R, C] = [2200, 0.47e-6];
  const fc = 1 / (2 * Math.PI * R * C);
  const H = (f) => 1 / Math.hypot(1, f / fc);
  LABS['l5-filtre'] = {
    lab: {
      aim: 'Bir RC alçak geçiren filtrenin üç frekanstaki kazancını osiloskopla ölçmek, kesim frekansını hem formülle hem frekans taramasıyla bulmak.',
      theory: [
        'Kondansatörün AC’ye karşı koyması (reaktans) frekansla azalır: X_C = 1 / (2π · f · C). Yüksek frekansta neredeyse kısa devre gibidir.',
        'Çıkış kondansatörden alınırsa alçak frekanslar geçer, yüksek frekanslar zayıflar. Buna alçak geçiren filtre denir.',
        'Kesim frekansı f_c = 1 / (2π · R · C). Bu frekansta çıkış, girişin 0,707’sidir (−3 dB).',
        'Kazanç: |V_ç / V_g| = 1 / √(1 + (f / f_c)²). f_c’nin çok üstünde frekans 10 kat artınca çıkış 10 kat azalır (−20 dB).',
        'Desibel, oranın logaritmik ölçüsüdür: gerilim için 20 · log₁₀(V_ç / V_g).',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['R', '2,2 kΩ', 'Jeneratörün 50 Ω’undan çok büyük; ölçümü bozmaz'],
        ['C', '0,47 µF', `f_c = ${n(fc, 0)} Hz: 100 Hz’lik uğultunun üstündeki tizleri keser`],
        ['Ölçüm frekansları', '50 Hz, 154 Hz, 1 kHz', 'Kesimin altı, kendisi ve üstü'],
      ],
      procedure: [
        'Direnci 2,2 kΩ, kondansatörü 0,47 µF yap. f_c’yi kendin hesapla.',
        'Jeneratörü 50 Hz’e, osiloskobu 5 ms/bölmeye ayarla. CH1 (giriş) ve CH2’nin (çıkış) Vpp değerlerini oku, oranını al.',
        'Frekansı hesapladığın f_c’ye getir, 2 ms/bölme yap ve oranı yeniden bul. 0,707’ye ne kadar yakın?',
        'Aynı ekranda iki dalganın tepeleri arasındaki kaymayı ölç. Periyodun kaçta kaçı?',
        'Frekansı 1 kHz, zaman/bölmeyi 0,5 ms yap; oranı bul ve dB’ye çevir.',
        'Osiloskobu seçip “Frekans taraması (Bode)” düğmesine bas. Grafikte işaretlenen −3 dB noktasını kaydet.',
        'Üç ölçümünü Bode grafiğinin üstünde işaretle.',
      ],
      expected: [
        HEAD,
        ['Çıkış / giriş oranı (50 Hz)', n(H(50), 3), '0,948'],
        ['Çıkış / giriş oranı (154 Hz)', n(H(154), 3), '0,703'],
        ['Çıkış / giriş oranı (1 kHz)', n(H(1000), 3), '0,151'],
        ['Kazanç (1 kHz)', `${n(20 * Math.log10(H(1000)), 1)} dB`, '−16,4 dB'],
        ['Bode taramasındaki −3 dB frekansı', q(fc, 'Hz'), '155 Hz'],
      ],
      errors: [
        'Çıkışı direncin uçlarından ölçmek → alçak frekansta oran küçük, yükseklerde büyük çıkar → bu bağlantı yüksek geçirendir; CH2 kondansatörün üst ucunda olmalı.',
        'f_c formülünde 2π’yi unutmak → 967 Hz bulunur, ölçülenin 6 katı → 1 / (R · C) açısal frekanstır (rad/s); hertz için 2π’ye böl.',
        'Oranı alırken bir kanalda Vpp, ötekinde Vmaks kullanmak → oran iki kat yanlış çıkar → iki kanalda aynı büyüklüğü oku.',
        'dB’yi 10 · log₁₀ ile hesaplamak → −8,2 dB çıkar → gerilim oranında çarpan 20’dir, 10 güç oranı içindir.',
      ],
      questions: [
        '1 kHz’deki oranı, X_C’yi hesaplayarak formül kullanmadan bul.',
        'f_c’de çıkış girişten kaç derece geride kalır? 154 Hz’de bu kaç milisaniyedir?',
        'Kesimi 1540 Hz’e taşımak için yalnız direnci değiştirsen değeri ne olur?',
        'f_c’de çıkış gerilimi %71’e inerken yüke giden güç yüzde kaça iner?',
        'Bu filtreyi iki kez art arda bağlasan 1 kHz yaklaşık kaç dB zayıflar? Neden tam iki katı olmayabilir?',
      ],
      answers: [
        `X_C = 1 / (2π · 1000 · 0,47 µF) = ${n(1 / (2 * Math.PI * 1000 * C), 0)} Ω. Oran = X_C / √(R² + X_C²) = ${n(1 / (2 * Math.PI * 1000 * C), 0)} / ${n(Math.hypot(R, 1 / (2 * Math.PI * 1000 * C)), 0)} = ${n(H(1000), 3)}.`,
        `45°. Periyot 1 / 154 = ${n(1000 / 154, 1)} ms; 45 / 360 × ${n(1000 / 154, 1)} = ${n(1000 / 154 / 8, 2)} ms.`,
        'On kat küçük: 220 Ω. Ama bu değer jeneratörün 50 Ω’una yaklaşır; CH1’i jeneratör çıkışında tutup oranı oradan almak gerekir.',
        'Güç gerilimin karesiyle değişir: 0,707² = 0,5, yani yarıya iner. −3 dB noktasına “yarı güç noktası” denmesinin nedeni budur.',
        `Yaklaşık 2 × (${n(20 * Math.log10(H(1000)), 1)}) = ${n(40 * Math.log10(H(1000)), 1)} dB. İkinci kat birinciyi yükler, bu yüzden araya bir tampon (op-amp) konmazsa sonuç biraz farklı çıkar.`,
      ],
      extend: [
        'R ile C’nin yerini değiştirip yüksek geçiren filtre yap ve Bode taramasını yinele; iki eğri nerede kesişiyor?',
        'Jeneratörü 154 Hz kare dalgaya al. Çıkışın neden sinüse benzediğini açıkla.',
      ],
    },
    uses: [
      'Hoparlör kutusundaki ayırıcı (crossover) bas sesleri büyük, tizleri küçük hoparlöre yollar.',
      'Sensör sinyallerindeki gürültü, mikrodenetleyicinin analog girişinden önce böyle bir RC ile süzülür.',
      'PWM çıkışı bir RC filtreden geçirilince ayarlı bir DC gerilime dönüşür.',
      'Kulaklık ve müzik uygulamalarındaki ekolayzırın temel taşı alçak ve yüksek geçiren filtrelerdir.',
    ],
    extend: [
      'Ders 18.4’teki Sallen–Key filtresini kur ve eğrisinin neden iki kat dik indiğini bu grafikle karşılaştır.',
      'Ders 6.7’de PWM’i bu filtreyle düz gerilime çevir; dalgalanma için f_c’yi PWM frekansına göre seç.',
      'Kazanç ve faz grafiğini kendin hesaplayan bir elektronik tablo yap; Bode taramasıyla üst üste çiz.',
    ],
  };
}

// ================================================================== Seviye 6

const PIN = 25; // Uno çıkış pininin iç direnci (simülatör modeli)
const HC = 40; // 74HC kapı çıkışının iç direnci (simülatör modeli)

// ---- 6.1: LED direnci 680 Ω, A girişinin aşağı çekmesi 4,7 kΩ
{
  const I = (5 - VF('green')) / (680 + HC);
  LABS['l6-kapilar'] = {
    lab: {
      aim: '74HC08’in AND kapısının doğruluk tablosunu ölçerek çıkarmak; aşağı çekme direncinin girişi nasıl kararlı tuttuğunu ve kapı çıkışının yük altında ne kadar düştüğünü görmek.',
      theory: [
        'Dijital devre gerilimin tam değerine değil, aralığına bakar. 5 V beslemede yaklaşık 3,5 V’un üstü 1 (HIGH), 1,5 V’un altı 0 (LOW) sayılır.',
        'AND kapısının çıkışı yalnız iki girişi de 1 iken 1 olur. Bütün giriş durumlarını gösteren tabloya doğruluk tablosu denir; 2 girişte 4 satır vardır.',
        'CMOS girişleri neredeyse hiç akım çekmez. Boşta kalan giriş gürültü toplar; anahtar açıkken girişi 0 V’ta tutmak için aşağı çekme (pull-down) direnci konur.',
        'Kapı çıkışının küçük bir iç direnci vardır (simülatörde ≈ 40 Ω). LED akımı arttıkça HIGH gerilimi 5 V’tan biraz aşağı iner.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['R1 (A’nın aşağı çekmesi)', '4,7 kΩ', `Anahtar kapalıyken yalnız ${q(5 / 4700, 'A')} harcar`],
        ['R3 (LED direnci)', '680 Ω', `LED akımı ≈ ${q(I, 'A')}; 74HC çıkışı için rahat`],
        ['Kullanılmayan girişler', 'GND', 'Boşta CMOS girişi bırakılmaz'],
      ],
      procedure: [
        'R1’i 4,7 kΩ, R3’ü 680 Ω yap. İki anahtar açıkken LED’in sönük olduğunu gör.',
        'İki Voltmetre ekle: biri 1A girişini, öteki 1Y çıkışını pilin − ucuna göre ölçsün.',
        'Dört anahtar durumunu (açık–açık, açık–kapalı, kapalı–açık, kapalı–kapalı) sırayla dene. Her satırda LED’i ve 1Y gerilimini yaz.',
        'İki anahtar kapalıyken 1A gerilimini, R1’in akımını, 1Y gerilimini ve LED akımını kaydet.',
        'A anahtarını aç ve 1A’nın 0 V’a indiğini gör. Bunu sağlayan parça hangisi?',
        '74HC08’i sil, yerine 74HC32 (OR) koy ve aynı bacaklara bağla; tabloyu yeniden doldur.',
        'İki tabloyu yan yana yaz; yalnız hangi satırlar değişti?',
      ],
      expected: [
        HEAD,
        ['1A girişinin gerilimi (A kapalı)', q(5, 'V'), '5,00 V'],
        ['Aşağı çekme direncinin akımı (4,7 kΩ)', q(5 / 4700, 'A'), '1,06 mA'],
        ['1Y çıkışının gerilimi (HIGH)', q(5 - HC * I, 'V'), '4,84 V'],
        ['LED akımı (680 Ω)', q(I, 'A'), '4,00 mA'],
        ['LED (A = 1, B = 1)', 'Yanar', 'Yanar'],
        ['LED (A = 0, B = 1)', 'Sönük', 'Sönük'],
      ],
      errors: [
        'VCC ya da GND bacağını bağlamamak → hiçbir giriş durumunda LED yanmaz → her entegrede önce besleme bacaklarını ölç (14 ve 7).',
        'Aşağı çekme direncini anahtarla seri bağlamak → anahtar açılınca giriş boşta kalır, okuma belirsizleşir → direnç giriş ile − uç arasında durmalı.',
        'Anahtarı + yerine − uca bağlayıp direnci de − uçta bırakmak → giriş hep 0 kalır → ya anahtar +’ya direnç −’ye, ya da tam tersi.',
        'İki kapının çıkışını birbirine bağlamak → biri 1, öteki 0 iken kısa devre akımı akar, entegreler ısınır → çıkışları birleştirmek için bir kapı kullan.',
      ],
      questions: [
        'Ölçtüğün 4,84 V başka bir 74HC girişi için hâlâ “1” sayılır mı?',
        'Aşağı çekme direncini 100 Ω seçmenin sakıncası nedir?',
        'Aynı AND işlemini iki anahtar ve bir ampulle nasıl kurardın? Kapının bundan üstünlüğü ne?',
        '4 girişli bir AND kapısının doğruluk tablosunda kaç satır, kaç tanesinde çıkış 1 olur?',
        '74HC08’in kalan kapılarını kullanarak üç girişli bir AND yap: hangi bacakları birleştirirsin?',
      ],
      answers: [
        'Evet. Eşik 3,5 V’tur; 1,3 V’tan fazla pay kalır. Kapı bu girişi görünce kendi çıkışına yeniden temiz bir 5 V verir.',
        `Anahtar kapalıyken 5 / 100 = ${q(5 / 100, 'A')} boşa akar ve ${q(25 / 100, 'W')} ısı çıkar; pil çabuk biter. Kiloohm düzeyi yeterlidir.`,
        'İki anahtarı seri bağlayarak. Ama orada lambanın bütün akımı anahtarlardan geçer; kapı girişi mikroamperin altında akımla çalışır ve sonucu başka kapılara iletebilir.',
        '2⁴ = 16 satır; yalnız hepsinin 1 olduğu tek satırda çıkış 1’dir.',
        '1Y’yi 2A’ya bağlarsın, üçüncü işareti 2B’ye verirsin; sonuç 2Y’dedir: (A · B) · C. Önce 2A ve 2B’deki GND kablolarını kaldır.',
      ],
      extend: [
        '1Y çıkışını bir 74HC04’e (NOT) verip NAND elde et ve tablosunu çıkar.',
        'A anahtarının yerine reed anahtar koy: “kapı kapalı VE düğme basılı” koşulunu kur.',
      ],
    },
    uses: [
      'Pres makinelerinde iki elle kumanda: iki düğme aynı anda basılı değilse makine çalışmaz.',
      'Asansör ve çamaşır makinesinde “kapak kapalı VE başlat” koşulu bir AND işlemidir.',
      'İşlemciler milyarlarca kapıyla toplama ve karşılaştırma yapar.',
      'Endüstriyel kontrolcülerde (PLC) yazılan merdiven diyagramları aynı VE / VEYA mantığını kullanır.',
    ],
    extend: [
      'Ders 19.1’deki Karnaugh haritasıyla “iki anahtardan yalnız biri” koşulunu en az kapıyla kur.',
      '74HC ile 74HCT ailelerinin giriş eşiklerini karşılaştır; 3,3 V’luk bir kart hangisini rahat sürer?',
      'Yalnız NAND kapılarıyla AND, OR ve NOT kurup tablolarını doğrula.',
    ],
  };
}

// ---- 6.2: Q̅ → D, 100 Hz saat; iki kademeli bölücü
{
  const I = (5 - VF('red')) / (680 + HC);
  LABS['l6-flipflop'] = {
    lab: {
      aim: '74HC74’teki iki D flip-flop’u frekans bölücü olarak bağlamak; her birinin saat frekansını ikiye böldüğünü osiloskopla ölçmek.',
      theory: [
        'Flip-flop tek bitlik bellektir. D tipi, saat girişinin (CLK) 0’dan 1’e geçtiği anda D’deki değeri Q’ya kopyalar ve sonraki kenara kadar saklar.',
        'Q̅ (Q değil), Q’nun tersidir. Q̅ ucu D’ye bağlanırsa her saat kenarında Q tersine döner.',
        'Q’nun bir tam turu için iki kenar gerekir; çıkışın frekansı saatin yarısıdır. Art arda n flip-flop 2ⁿ’e böler.',
        'CLR̅ ve PRE̅ uçları 0 olunca çıkışı zorla 0 ya da 1 yapar. Kullanılmıyorsa 5 V’a bağlanır.',
        'Çıkışın iç direnci ≈ 40 Ω’dur: LED akımı I = (5 − V_LED) / (R + 40).',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Saat', '0–5 V kare dalga, 100 Hz', 'Bölünmüş frekanslar tam sayı çıksın: 50 ve 25 Hz'],
        ['Jeneratör ayarı', 'Genlik 2,5 V, DC kayma 2,5 V', 'Kare dalga eksiye inmesin; entegre girişi 0–5 V ister'],
        ['LED direnci', '680 Ω', `Yaklaşık ${q(I, 'A')}`],
      ],
      procedure: [
        'LED’in direncini 680 Ω yap. D anahtarını (S1) ve saat butonunu sil.',
        'Parçalar’dan Sinyal jeneratörü ekle: kare dalga, 4 Hz, genlik 2,5 V, DC kayma 2,5 V. Çıkışını 1CLK’ya, GND’sini pilin − ucuna bağla.',
        '1Q̅ ucunu 1D’ye bağla. LED saniyede kaç kez yanıp sönüyor? Jeneratörün hızıyla karşılaştır.',
        'İkinci flip-flop’u kur: 1Q̅’yu 2CLK’ya, 2Q̅’yu 2D’ye; 2CLR̅ ve 2PRE̅’yi 5 V’a bağla.',
        'Jeneratörü 100 Hz’e çıkar. Osiloskobun CH1’ini 1Q’ya, CH2’sini 2Q’ya bağla; zaman/bölme 20 ms.',
        'Karttan iki kanalın frekansını oku. Saate göre kaçar kat bölünmüşler?',
        'CH1’in en yüksek gerilimini ve LED yanıkken akımını kaydet (jeneratörü 4 Hz’e alıp okumak kolaydır).',
      ],
      expected: [
        HEAD,
        ['1Q çıkışının frekansı', q(100 / 2, 'Hz'), '50,0 Hz'],
        ['2Q çıkışının frekansı', q(100 / 4, 'Hz'), '25,0 Hz'],
        ['1Q çıkışının gerilimi (HIGH)', q(5 - HC * I, 'V'), '4,82 V'],
        ['LED akımı (1Q = 1, 680 Ω)', q(I, 'A'), '4,41 mA'],
      ],
      errors: [
        'Q̅ yerine Q’yu D’ye bağlamak → LED ilk durumunda kalır, hiç değişmez → flip-flop her kenarda kendi değerini yeniden saklar; Q̅’yu kullan.',
        'DC kaymayı unutmak → saat −2,5 V ile +2,5 V arasında gezer, HIGH eşiğine ulaşamaz → kaymayı 2,5 V yap, osiloskopta 0–5 V olduğunu gör.',
        '2CLR̅’yi GND’ye bağlamak → 2Q hep 0 kalır → üstü çizili uçlar 0’da etkindir; kullanmıyorsan 5 V’a bağla.',
        'Gerçekte mekanik butonla denemek → tek basışta LED bazen iki kez değişir → buton sıçraması birkaç kenar üretir; araya sıçrama giderici koy.',
      ],
      questions: [
        '100 Hz’i 6,25 Hz’e indirmek için kaç flip-flop gerekir?',
        'Saatin HIGH süresi periyodun %20’si olsa 1Q’nun doluluk oranı kaç olur?',
        'İki flip-flop birlikte kaç farklı durum saklar? Sırasını yaz (2Q, 1Q).',
        'D tipi flip-flop ile bir AND kapısının farkı nedir?',
        'Saat 100 Hz iken gözün LED’in yanıp söndüğünü fark eder mi?',
      ],
      answers: [
        '100 / 6,25 = 16 = 2⁴; dört flip-flop.',
        '%50. Q yalnız yükselen kenarda değişir ve iki yükselen kenarın arası hep bir periyottur. Bu yüzden bölücüler simetrik saat üretmek için de kullanılır.',
        'Dört durum: 00, 01, 10, 11 ve baştan. Bu, 0’dan 3’e sayan ikili bir sayıcıdır.',
        'Kapının çıkışı o anki girişlere bağlıdır; flip-flop ise son saat kenarındaki değeri hatırlar. Yani belleği vardır.',
        'Zor. LED 50 Hz’te yanıp söner; göz bu sınırda sürekli yanıyor gibi görür. 4 Hz’te ise rahatça sayılır.',
      ],
      extend: [
        'İkinci bir 74HC74 ekleyip zinciri dörde çıkar; dört LED’i yan yana koy ve ikili saymayı izle.',
        '1CLR̅’yi bir butonla GND’ye çek: sıfırlama düğmesi yapmış olursun. Hangi pull-up gerekir?',
      ],
    },
    uses: [
      'Kol saatleri 32.768 Hz’lik kristali 15 flip-flop’la böler ve saniyede bir vuruş elde eder.',
      'Bas-yak, bas-söndür lambaların elektronik düğmesi tek bir toggle flip-flop’tur.',
      'İşlemci içindeki yazmaçlar (register), yan yana dizilmiş D flip-flop’lardır.',
      'Frekans ölçen aletler, giriş sinyalini önce flip-flop’larla bölüp sayılabilir hıza indirir.',
    ],
    extend: [
      'Ders 19.2’de D flip-flop’larla istediğin sırada sayan bir devre tasarla.',
      'Kurulum ve tutma sürelerini (setup, hold) 74HC74’ün katalog bilgisinden bul; en yüksek saat hızını tartış.',
      'Bu bölücüyü Ders 4.6’daki 555’in çıkışına bağlayarak tam %50 doluluklu bir kare dalga üret.',
    ],
  };
}

// ---- 6.3: R2 = 27 kΩ, C = 4,7 µF; Q7 → RST
{
  const f = 1 / (Math.LN2 * (1e3 + 2 * 27e3) * 4.7e-6);
  const iQ = (5 - VF('red')) / 250;
  LABS['l6-sayici'] = {
    lab: {
      aim: '555’in ürettiği saat ile CD4017’nin adım süresini ve tur süresini ölçmek; sayıcıyı yedi adımda sıfırlayarak tur süresinin nasıl kısaldığını göstermek.',
      theory: [
        'CD4017’nin on çıkışından her an yalnız biri HIGH’tır. Her yükselen saat kenarında bir sonraki çıkışa geçer; Q9’dan sonra Q0 gelir.',
        'Adım süresi saatin bir periyodudur. Tam tur N adım sürer: T_tur = N / f.',
        '555’in frekansı f = 1,44 / ((R1 + 2 · R2) · C)’dir (Ders 4.6).',
        'Bir çıkış RST ucuna bağlanırsa sayıcı o çıkışa ulaştığı anda sıfırlanır. N adım için Q_N → RST: Q7 bağlanınca Q0–Q6 kalır, yani 7 adım.',
        'Bu devrede LED’ler dirençsiz bağlıdır; akımı CD4017’nin kendi çıkış direnci (simülatörde ≈ 250 Ω) sınırlar. Çıkış gerilimi bu yüzden LED’in gerilimine iner.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['R1, R2, C', '1 kΩ, 27 kΩ, 4,7 µF', `f = ${n(f)} Hz: bir tur iki saniyeden kısa`],
        ['LED akımı', q(iQ, 'A'), 'Çıkış direnciyle sınırlı; gerçek devrede her LED’e 330 Ω önerilir'],
        ['Sıfırlama', 'Q7 → RST', 'Haftanın günleri gibi 7 adımlık bir dizi'],
      ],
      procedure: [
        '22 kΩ’luk direnci 27 kΩ, kondansatörü 4,7 µF yap. Işığın hızlandığını gör.',
        'Osiloskop ekle: CH1’i 555’in OUT ucuna, CH2’yi CD4017’nin Q0 ucuna, GND’yi pilin − ucuna bağla. Zaman/bölme 0,5 s olsun.',
        'CH1’in frekansını karttan oku. CH2’de iki darbe arasını ölçerek tur süresini bul; ikisinin çarpımı 10 ediyor mu?',
        'CH2’nin en yüksek gerilimini kaydet. Neden 5 V değil?',
        'RST–GND kablosunu ve Q7–LED bar kablosunu sil; Q7’yi RST’ye bağla.',
        'Yeni tur süresini ölç. Kaç LED yanıyor?',
        'Eski ve yeni tur sürelerinin oranını hesapla, adım sayılarının oranıyla karşılaştır.',
      ],
      expected: [
        HEAD,
        ['Saat frekansı (555 çıkışı)', q(f, 'Hz'), '5,54 Hz'],
        ['On adımlık tur süresi', q(10 / f, 's'), '1,81 s'],
        ['Yedi adımlık tur süresi (Q7 → RST)', q(7 / f, 's'), '1,26 s'],
        ['Yanan çıkışın gerilimi (Q0)', q(5 - 250 * iQ, 'V'), '1,88 V'],
      ],
      errors: [
        'RST’yi hem GND’ye hem Q7’ye bağlı bırakmak → Q7 kısa devre olur, sayıcı sıfırlanmaz → önce RST–GND kablosunu sil.',
        'Q7’yi hem LED’e hem RST’ye bağlamak → LED gerilimi 1,9 V’a çeker, RST bunu HIGH saymaz ve sayım devam eder → LED kablosunu kaldır.',
        'INH ucunu boşta ya da 5 V’ta bırakmak → ışık tek yerde donar → INH GND’ye bağlı olmalı.',
        '7 adım için Q6’yı RST’ye bağlamak → yalnız 6 LED yanar → N adım isteniyorsa Q_N bağlanır; sayma sıfırdan başlar.',
      ],
      questions: [
        'Bir LED’in yanık kaldığı süre kaç milisaniyedir? Tur 10 yerine 7 adım olunca bu süre değişir mi?',
        'Işığın bir turunu tam 1 saniyeye indirmek için (10 adım) C kaç µF olmalı?',
        'Çıkış gerilimi neden 5 V değil de 1,9 V civarında?',
        'CO (taşıma) çıkışını ikinci bir CD4017’nin saatine bağlasan ne sayarsın?',
        'Her LED’e 330 Ω eklesen çıkış gerilimi ve LED akımı nasıl değişir?',
      ],
      answers: [
        `1 / ${n(f)} = ${n(1000 / f, 0)} ms. Hayır; adım süresini saat belirler, sıfırlama yalnız adım sayısını azaltır.`,
        `f = 10 Hz gerekir: C = 1,44 / (55 kΩ × 10) = ${n((1.44 / (55e3 * 10)) * 1e6, 1)} µF. Standart 2,2 µF ile tur ${n((10 * 55e3 * 2.2e-6) / 1.44, 2)} s olur.`,
        `Çıkışın 250 Ω’luk iç direncinden LED akımı geçer: 5 − 250 × ${n(iQ * 1000, 1)} mA = ${n(5 - 250 * iQ, 1)} V. LED kendi gerilimini dayatır.`,
        'Onlar basamağını: ilk sayıcı 10 adımda bir CO’dan darbe verir, ikincisi 0–90’ı sayar. İkisi birlikte 100 durum eder.',
        `Akım 3,1 / 580 = ${n((3.1 / 580) * 1000, 1)} mA’e iner, çıkış 5 − 250 × ${n((3.1 / 580) * 1000, 1)} mA = ${n(5 - 250 * (3.1 / 580), 1)} V’a yükselir ve başka bir giriş için yeniden HIGH sayılır.`,
      ],
      extend: [
        'Bir Buton ekleyip INH’yi 5 V’a çek: basınca ışık donsun. Elektronik zar ya da rulet yapmış olursun.',
        '555’in R2’sinin yerine 100 kΩ potansiyometre (ve ona seri 4,7 kΩ) koyup hızı ayarla.',
      ],
    },
    uses: [
      'Vitrin ve lunapark ışıklarında sıralı yanma bu ikiliyle yapılır.',
      'Eski çamaşır makinelerinin program sırasını, adım adım ilerleyen benzer sayıcılar yönetirdi.',
      'Üretim bandında, ürün sayısı belirli bir değere ulaşınca paketleme adımını başlatan sayıcılar kullanılır.',
      'Davul makinelerinde ritmin on altı adımı bir sayıcıyla taranır.',
    ],
    extend: [
      'Aynı yürüyen ışığı Ders 7.3’teki for döngüsüyle Arduino’da yaz; parça sayısını ve esnekliği karşılaştır.',
      'CD4017’nin içindeki beş flip-flop’lu Johnson sayıcısını kâğıt üstünde 10 adım boyunca izle.',
      'Trafik lambası sırasını (kırmızı 4, sarı 1, yeşil 5 adım) diyotlarla VEYA yaparak bu sayıcıdan üret.',
    ],
  };
}

// ---- 6.4: delay(60) / delay(340), 330 Ω
{
  const [tH, tL] = [60, 340];
  const I = (5 - VF('red')) / (330 + PIN);
  LABS['l6-blink'] = {
    lab: {
      aim: 'Programdaki iki bekleme süresini değiştirerek LED’e istenen frekans ve doluluk oranını vermek; sonucu osiloskopla ölçüp hesapla karşılaştırmak.',
      theory: [
        'Mikrodenetleyici, içine yazdığın programı çalıştıran küçük bir bilgisayardır. setup() bir kez, loop() sonsuza kadar tekrar çalışır.',
        'digitalWrite(13, HIGH) pini 5 V yapar, LOW 0 V yapar. delay(ms) programı o kadar milisaniye bekletir.',
        'Periyot iki beklemenin toplamıdır: T = t_yanık + t_sönük. Frekans f = 1 / T, doluluk oranı D = t_yanık / T.',
        'Pinin iç direnci ≈ 25 Ω’dur. LED akımı I = (5 − V_LED) / (R + 25); pinden sürekli 20 mA’den fazlası istenmez.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Yanık süre', '60 ms', 'Kısa ama gözün rahat yakaladığı bir çakma'],
        ['Sönük süre', '340 ms', `Periyot ${tH + tL} ms olsun: saniyede ${n(1000 / (tH + tL), 1)} çakma`],
        ['LED direnci', '330 Ω', `Akım ${q(I, 'A')}: pin sınırının yarısından az`],
      ],
      procedure: [
        'Breadboard’daki 220 Ω’luk direnci 330 Ω yap.',
        'Kartı seç, “Kodu düzenle”ye bas. İlk delay’i 60, ikincisini 340 yap; “Kaydet ve çalıştır”.',
        'LED’in 10 saniyede kaç kez çaktığını say ve frekansı bul.',
        'Osiloskop ekle: CH1’i 13. pine, GND’yi kartın GND’sine bağla. Zaman/bölmeyi 0,1 s yap.',
        'Karttan frekansı ve en yüksek gerilimi oku; yanık süreyi karelerden sayıp doluluk oranını hesapla.',
        'LED yanıkken simülasyonu duraklat ve LED’in akımını kaydet.',
        'İki delay değerini yer değiştir. Frekans mı, doluluk mu değişti?',
      ],
      expected: [
        HEAD,
        ['Yanıp sönme frekansı', q(1000 / (tH + tL), 'Hz'), '2,50 Hz'],
        ['Doluluk oranı', pct(tH / (tH + tL)), '%15,0'],
        ['Pin 13’ün gerilimi (HIGH)', q(5 - PIN * I, 'V'), '4,78 V'],
        ['LED akımı (330 Ω)', q(I, 'A'), '8,85 mA'],
      ],
      errors: [
        'Satır sonundaki noktalı virgülü silmek → program çalışmaz, hata mesajı satır numarasıyla çıkar → işaret edilen satıra ve bir öncesine bak.',
        'digitalWrite(13, LOW) satırından sonraki delay’i silmek → LED hiç sönmüyor gibi görünür → sönük süre mikrosaniyelere iner; iki bekleme de gerekli.',
        'delay’e saniye yazmak (delay(1)) → LED loş ve sürekli yanıyor görünür → delay milisaniye ister: 1 s = 1000.',
        'LED’i 12. pine takıp programda 13’ü sürmek → kart üstündeki küçük LED yanıp söner, seninki durur → pin numarasıyla kablo aynı olmalı.',
      ],
      questions: [
        'Frekansı değiştirmeden doluluk oranını %75 yapmak için iki delay ne olmalı?',
        'LED’in ortalama akımı kaç miliamperdir?',
        'delay(60) çalışırken program başka bir iş (ör. buton okuma) yapabilir mi?',
        'Aynı LED’i 220 Ω ile sürsen akım kaç miliamper olur, pin için güvenli mi?',
        'Doluluk oranını %15’te tutup frekansı 100 Hz yapsan göz ne görür?',
      ],
      answers: [
        `Periyot ${tH + tL} ms kalmalı: ${n(0.75 * (tH + tL), 0)} ms yanık, ${n(0.25 * (tH + tL), 0)} ms sönük.`,
        `Doluluk × akım = 0,15 × ${n(I * 1000, 1)} = ${n(0.15 * I * 1000, 1)} mA. Pilli ikaz ışıkları bu yüzden kısa çakar.`,
        'Hayır. delay süresince program o satırda bekler. Beklemeden zamanlama için millis() kullanılır (Ders 7.7).',
        `(5 − 1,9) / 245 = ${n((3.1 / 245) * 1000, 1)} mA; 20 mA’lik önerilen sınırın altında, güvenli.`,
        'Titreme fark edilmez; LED sürekli ama loş yanıyor gibi görünür. Bu, Ders 6.7’deki PWM’in temelidir.',
      ],
      extend: [
        'Kartın 12. pinine ikinci bir LED bağla; biri yanarken öteki sönsün (tren geçidi ışığı).',
        'Mors alfabesiyle SOS yaz: kısa çakma 150 ms, uzun 450 ms, harf arası 450 ms.',
      ],
    },
    uses: [
      'Duman dedektörünün dakikada bir çakan LED’i, pilin aylarca dayanması için çok küçük dolulukla çalışır.',
      'Ambulans ve iş makinesi çakarlarının ritmi birkaç satır programla belirlenir.',
      'Gömülü yazılımcılar yeni bir kartta ilk iş olarak LED yakıp söndürür; besleme, saat ve programlama yolu sınanmış olur.',
      'Modem ve ağ cihazlarında LED’in çakma biçimi arıza durumunu anlatır.',
    ],
    extend: [
      'Ders 7.7’deki millis() yöntemiyle iki LED’i farklı hızlarda, birbirini bekletmeden çaktır.',
      '60 ms’lik çakmanın pil ömrüne etkisini hesapla: 2000 mAh pil bu LED’i %15 dolulukla kaç saat besler?',
      'Osiloskopla ölçtüğün periyodun gerçek kartta neden 400 ms’den birkaç mikrosaniye uzun çıkacağını araştır.',
    ],
  };
}

// ---- 6.5: INPUT + dış 10 kΩ, 5 basış
{
  LABS['l6-buton'] = {
    lab: {
      aim: 'Butonu iki farklı pull-up ile okumak: önce kartın içindeki, sonra dışarıya eklenen 10 kΩ dirençle; girişteki gerilim ve akımı ölçüp basış sayacını sınamak.',
      theory: [
        'digitalRead(pin) pindeki gerilime bakıp HIGH ya da LOW döndürür. Buton bırakılınca pin boşta kalmamalıdır; bunu pull-up (yukarı çekme) direnci sağlar.',
        'Pull-up pini 5 V’a zayıfça bağlar. Buton GND’ye bağlı olduğundan basılınca pin 0 V olur: mantık terstir, basılı = LOW.',
        'pinMode(2, INPUT_PULLUP) kartın içindeki ≈ 35 kΩ’luk direnci devreye sokar. INPUT yazılırsa bu direnç yoktur; dışarıdan eklemek gerekir.',
        'Basılıyken pull-up’tan geçen akım I = 5 / R’dir. Küçük direnç gürültüye dayanıklıdır ama daha çok akım harcar.',
        'Program basışı sayarken bir önceki okumayla karşılaştırır; yalnız HIGH’tan LOW’a geçişte sayacı artırır. Buna kenar algılama denir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Dış pull-up', '10 kΩ', 'Yaygın değer: uzun kabloda bile gürültüye karşı iç dirençten sağlam'],
        ['Basılıyken akım', q(5 / 1e4, 'A'), 'Pilli cihazda bile önemsiz, çünkü basış kısadır'],
        ['Sayaç denemesi', '5 basış', 'Program hiçbir basışı kaçırmamalı ya da iki kez saymamalı'],
      ],
      procedure: [
        'Voltmetre ekle: + ucu 2. pine, − ucu GND’ye. Buton bırakılmışken gerilimi kaydet.',
        'Butona kısa kısa 5 kez bas. Seri porttaki son “Basma sayisi” değerini yaz.',
        'Butonu basılı tut; voltmetrenin 0 V’a indiğini ve mavi LED’in yandığını gör. LED’in akımını kaydet.',
        '“Kodu düzenle” ile INPUT_PULLUP’ı INPUT yap ve kaydet. Ardından 10 kΩ’luk bir direnci 5 V ile 2. pin arasına bağla.',
        'Buton bırakılmışken gerilimin yeniden 5 V olduğunu doğrula.',
        'Butonu basılı tutup 10 kΩ’dan geçen akımı oku.',
        'Direnci sök ve pini boşta bırak: LED ve sayaç nasıl davranıyor? Direnci geri tak.',
      ],
      expected: [
        HEAD,
        ['Pin 2’nin gerilimi (buton bırakılmış)', q(5, 'V'), '4,98 V'],
        ['5 kısa basıştan sonra sayaç', '5', '5'],
        ['Dış pull-up’lı girişte akım (10 kΩ, basılı)', q(5 / 1e4, 'A'), '500 µA'],
        ['Mavi LED’in akımı (basılı)', q((5 - VF('blue')) / (220 + PIN), 'A'), '8,35 mA'],
      ],
      errors: [
        'Butonu 5 V’a bağlayıp INPUT_PULLUP kullanmak → pin hep HIGH okunur, basış fark edilmez → pull-up ile buton GND’ye gider.',
        'LED’i basılı değilken yakan program yazmak → durum == HIGH koşulu kullanılmıştır → basılı durum LOW’dur; koşulu çevir.',
        'Sayacı basılı kaldığı her turda artırmak → bir basışta sayaç onlarca artar → önceki durumu sakla, yalnız geçişte say.',
        'Dört bacaklı butonun aynı taraftaki iki bacağını kullanmak → buton hep basılı gibi görünür → çapraz bacakları kullan.',
      ],
      questions: [
        'Voltmetre neden tam 5 V değil de 4,98 V gösterdi?',
        '10 kΩ yerine 1 MΩ’luk bir pull-up kullansan ne olurdu?',
        'Programdaki delay(10)’un sayaçla ne ilgisi var?',
        'Pull-down direnciyle kursan buton nereye bağlanır, basılıyken ne okunur?',
        'Saatte 100 kez, 0,2 saniyelik basışlarda 10 kΩ’luk pull-up kaç coulomb yük harcar?',
      ],
      answers: [
        `Voltmetrenin 10 MΩ’u iç pull-up ile bölücü oluşturur: 5 × 10 / 10,035 = ${n((5 * 1e7) / (1e7 + 35e3))} V. Alet ölçtüğü şeyi biraz değiştirir.`,
        'Giriş çok zayıf tutulur; uzun kablo ve parmak dokunuşu gibi gürültüler yanlış LOW okutabilir. Gerilim de voltmetreyle belirgin düşer.',
        'Her turda 10 ms bekleyerek butonun birkaç milisaniyelik sıçramasını atlar. Çok kısa sürerse gerçek buton bir basışta birkaç kez sayılabilir.',
        'Direnç pin ile GND arasında, buton pin ile 5 V arasında olur; basılıyken HIGH okunur.',
        `Basılı süre 100 × 0,2 = 20 s; Q = 0,0005 × 20 = ${n(0.0005 * 20)} C. Pilden çekilen payı ihmal edilebilir.`,
      ],
      extend: [
        'LED’i “bas-yak, bas-söndür” yap: her basışta LED durumunu tersine çeviren bir değişken ekle.',
        'İkinci bir buton ekleyip sayacı azalt; sayaç sıfırın altına inmesin.',
      ],
    },
    uses: [
      'Klavye, asansör ve fırın tuşlarının her biri böyle bir giriş ve pull-up ile okunur.',
      'Otomasyon panolarında acil durdurma düğmesi, kablo koparsa da “durdur” sayılacak yönde bağlanır.',
      'Turnike ve üretim sayaçları kenar algılamayla sayar; ürün sensörün önünde beklese de bir kez sayılır.',
      'Araç kapısının açık olduğunu bildiren anahtar da GND’ye çeken bir butondur.',
    ],
    extend: [
      'Ders 7.8’deki sıçrama giderme (debounce) kodunu yaz; delay kullanmadan nasıl yapılır?',
      'Butonu Ders 6.9’daki gibi kesmeyle oku ve iki yöntemin tepki süresini karşılaştır.',
      'Tek analog girişle beş butonu, bir direnç merdiveni kurarak okumayı araştır (Ders 6.6’dan sonra dene).',
    ],
  };
}

// ---- 6.6: pot %30 ve %80
{
  const adc = (v) => Math.round((v / 5) * 1023);
  const map = (x) => Math.floor((x * 255) / 1023);
  LABS['l6-adc'] = {
    lab: {
      aim: 'Potansiyometrenin gerilimini hem voltmetreyle hem analogRead ile okumak; sayıyı gerilime ve LED parlaklığına çeviren hesabı iki ayrı konumda doğrulamak.',
      theory: [
        'ADC (analog-dijital çevirici) gerilimi sayıya dönüştürür. Uno’da 10 bitliktir: 0 V → 0, 5 V → 1023.',
        'Okunan değer N = V / 5 × 1023, geri dönüş V = N × 5 / 1023’tür. Bir basamağa karşılık gelen gerilim ADC’nin çözünürlüğüdür; bundan küçük değişim görülemez.',
        'map(x, 0, 1023, 0, 255) bir aralıktaki sayıyı başka aralığa taşır; tam sayı çalıştığı için küsurat atılır.',
        'analogWrite(9, p) LED’i p / 255 doluluk oranıyla sürer. Böylece potansiyometrenin konumu parlaklığa dönüşür.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Potansiyometre', '10 kΩ', 'ADC girişini hızlı doldurur, 5 V’tan yalnız 0,5 mA çeker'],
        ['Konumlar', '%30 ve %80', 'Biri aralığın altında, biri üstünde: ilişki doğrusal mı?'],
        ['Seri port', '9600 baud', 'Programdaki hız; saniyede beş satır rahat okunur'],
      ],
      procedure: [
        'Parçalar’dan Voltmetre ekle; + ucunu A0’a, − ucunu GND’ye bağla.',
        'Potansiyometreyi %30 yap. Voltmetreyi ve seri portta yazan A0 değerini kaydet.',
        'Voltmetredeki gerilimden N’yi kendin hesapla; seri porttaki sayıyla farkı kaç basamak?',
        'Potansiyometreyi %80 yap. A0 değerini ve parantez içindeki gerilimi kaydet.',
        'map’in vereceği parlaklık değerini hesapla. Kartı seçip Pinler tablosunda 9. pinin doluluk oranını oku ve karşılaştır.',
        'Potansiyometreyi %1’lik adımlarla oynat: A0 her adımda yaklaşık kaç değişiyor?',
        '%0 ve %100 konumlarında okunan en küçük ve en büyük sayıyı yaz.',
      ],
      expected: [
        HEAD,
        ['A0 gerilimi (pot %30, voltmetre)', q(5 * 0.3, 'V'), '1,50 V'],
        ['analogRead değeri (pot %30)', n(adc(1.5), 0), '307'],
        ['analogRead değeri (pot %80)', n(adc(4), 0), '818'],
        ['Programın yazdığı gerilim (pot %80)', q((adc(4) * 5) / 1023, 'V'), '4,00 V'],
        ['Pin 9’un doluluk oranı (pot %80)', pct(map(adc(4)) / 255), '%79,6'],
      ],
      errors: [
        'Hesapta 5 / 1023’ü tam sayı olarak yazmak → program hep 0 V yazar → 5.0 / 1023.0 kullan; tam sayı bölmesi küsuratı atar.',
        'Potansiyometrenin orta ucu yerine dış ucunu A0’a bağlamak → değer 0 ya da 1023’te takılı kalır → A0 orta uca gitmeli.',
        'analogRead sonucunu doğrudan analogWrite’a vermek → LED dörtte bir turda en parlak olur, sonra söner ve tekrar parlar → 0–1023’ü map ile 0–255’e indir.',
        'A0’a 5 V’tan yüksek gerilim vermek → gerçek kartta giriş bozulabilir → yüksek gerilimi önce bölücüyle küçült (Ders 2.4).',
      ],
      questions: [
        'Okunan değer 700 ise A0’da kaç volt vardır, LED’in doluluk oranı kaçtır?',
        'Potansiyometreyi %1 çevirmek A0’ı kaç basamak değiştirir?',
        'ADC 12 bit olsaydı (0–4095) 2 V için hangi sayı okunurdu? Bunun yararı ne olurdu?',
        'Uno’yu bilgisayarın 4,8 V’luk USB’sinden beslesen programın yazdığı gerilim neden yanlış olur?',
        '10 kΩ yerine 1 MΩ’luk potansiyometre neden kötü seçimdir?',
      ],
      answers: [
        `V = 700 × 5 / 1023 = ${n((700 * 5) / 1023)} V. map 700 → ${map(700)}; doluluk ${map(700)} / 255 = ${pct(map(700) / 255)}.`,
        `1023 / 100 ≈ ${n(10.23, 0)} basamak. map’ten sonra bu yalnız 2–3 basamaklık bir parlaklık değişimidir.`,
        `2 / 5 × 4095 = ${n((2 / 5) * 4095, 0)}; 10 bitte aynı gerilim ${n(adc(2), 0)} okunur. Basamaklar dört kat incelir, dört kat küçük değişimler fark edilir.`,
        'ADC beslemeyi referans alır; 1023 artık 4,8 V demektir ama program 5 V varsayar. Sonuç %4 büyük çıkar. Sabit bir referans gerilimi kullanmak bunu önler.',
        'ADC’nin girişindeki küçük kondansatörü doldurmak için yeterli akım veremez; okuma gecikir, komşu kanaldan etkilenir ve gürültü artar.',
      ],
      extend: [
        'On okumanın ortalamasını alıp yazdır; gerçek kartta oynayan son basamağın neden sakinleştiğini açıkla.',
        'Potansiyometrenin yerine Ders 3.6’daki LDR bölücüsünü bağla; ortam karardıkça LED parlasın.',
      ],
    },
    uses: [
      'Oyun kollarının çubukları iki potansiyometredir; konum, ADC ile okunup sayıya çevrilir.',
      'Tıbbi monitörler vücut sıcaklığı ve kalp sinyalini ADC ile sayısallaştırıp ekrana çizer.',
      'Akıllı telefon, pilin gerilimini ADC ile ölçerek kalan yüzdeyi hesaplar.',
      'Ses kayıt cihazı saniyede 44.100 kez ADC okuması yapar.',
    ],
    extend: [
      'Ders 7.10’daki hareketli ortalamayı buraya ekle; tepki hızı ile kararlılık arasındaki dengeyi ölç.',
      '3 V’luk bir pili bu girişle ölçüp pil göstergesi yap: üç LED dolu, orta, boş desin.',
      'Uno’nun iç 1,1 V referansıyla küçük sinyalleri (LM35) daha ince ölçmeyi araştır.',
    ],
  };
}

// ---- 6.7: analogWrite 204 ve 38
{
  const I = (5 - VF('blue')) / (220 + PIN);
  const Vh = 5 - PIN * I;
  const D = (x) => x / 255;
  LABS['l6-pwm'] = {
    lab: {
      aim: 'analogWrite değerinden doluluk oranını ve ortalama gerilimi hesaplamak; multimetreyle ölçülen ortalamanın neden 5 V × D’den biraz küçük çıktığını bulmak.',
      theory: [
        'PWM (darbe genişlik modülasyonu), pini saniyede yüzlerce kez açıp kapatmaktır. Gerilim hep ya 0 ya 5 V’tur; değişen, açık kalma süresidir.',
        'Doluluk oranı D = açık süre / periyot. analogWrite(pin, x) için D = x / 255’tir.',
        'Ortalama gerilim V_ort = D · V_yüksek. Multimetrenin V⎓ kademesi bu ortalamayı gösterir.',
        'Pin yük altındayken tam 5 V veremez: iç direncinde (≈ 25 Ω) küçük bir gerilim düşer. Hesapta V_yüksek = 5 − 25 · I alınır.',
        'Yalnız ~ işaretli pinler (3, 5, 6, 9, 10, 11) PWM üretir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Birinci değer', '204', `204 / 255 = ${pct(D(204), 0)}: yuvarlak bir oran`],
        ['İkinci değer', '38', `≈ ${pct(D(38), 0)}: gece lambası gibi kısık`],
        ['LED direnci', '220 Ω', `Darbe sırasında ${q(I, 'A')}; PWM bu tepe akımı azaltmaz`],
      ],
      procedure: [
        'Kartı seç, “Kodu düzenle” ile 64’ü 204 yap ve “Kaydet ve çalıştır”a bas.',
        'Pinler tablosunda 9. pinin doluluk oranını oku; hesabınla karşılaştır.',
        'Multimetrenin gösterdiği ortalama gerilimi kaydet. 5 V × D ile farkını yaz.',
        'LED’i seçip akımını oku; bu da ortalama değerdir.',
        'Değeri 38 yap ve ortalama gerilimi yeniden ölç. LED ne kadar kısıldı?',
        'Değeri 0’dan 250’ye 50’şer artır; her adımda gerilimi not edip değer–gerilim grafiğini çiz. Bir doğru mu çıkıyor?',
        'LED’in kablosunu 8. pine taşı, koddaki 9’ları 8 yap. 38 ve 204’te LED nasıl davranıyor?',
      ],
      expected: [
        HEAD,
        ['Doluluk oranı (204)', pct(D(204)), '%80,0'],
        ['Ortalama pin gerilimi (204)', q(D(204) * Vh, 'V'), '3,83 V'],
        ['LED’in ortalama akımı (204)', q(D(204) * I, 'A'), '6,68 mA'],
        ['Ortalama pin gerilimi (38)', q(D(38) * Vh, 'V'), '714 mV'],
      ],
      errors: [
        '~ işareti olmayan bir pine analogWrite yazmak → LED ya hiç yanmaz ya tam yanar, ara değer yoktur → 3, 5, 6, 9, 10 ya da 11’i kullan.',
        'Doluluğu 1023’e bölerek hesaplamak → 204 için %20 bulunur, ölçüm %80 der → 1023 analogRead’in, 255 analogWrite’ın üst sınırıdır.',
        '“Ortalama gerilim düşük” diye seri direnci sökmek → LED her darbede aşırı akım çeker ve yanar → direnç tepe akım için hesaplanır.',
        'loop() içinde analogWrite’tan hemen sonra digitalWrite(9, HIGH) yazmak → LED hep tam parlak kalır → son yazılan komut geçerlidir.',
      ],
      questions: [
        '204 yazınca ortalama neden 4,00 V değil?',
        'Multimetrede yaklaşık 2,4 V okumak için (bu LED takılıyken) hangi değeri yazarsın?',
        '38 dolulukta LED’in ortalama akımını hesapla. Darbe anındaki akımı ne kadardır?',
        'Bu LED 204 dolulukta bir saatte kaç miliamper-saat harcar?',
        'PWM’le kısılan bir LED kameraya neden çizgili ya da titrek yansıyabilir?',
      ],
      answers: [
        `LED ${n(I * 1000, 1)} mA çekerken pinin 25 Ω’unda ${n(PIN * I, 1)} V düşer. Ortalama ${n(D(204), 1)} × ${n(Vh, 1)} = ${n(D(204) * Vh, 1)} V olur; LED’i sökünce 4,00 V okunur.`,
        `D = 2,4 / ${n(Vh, 1)} = ${n(2.4 / Vh, 2)}; x = ${n(2.4 / Vh, 2)} × 255 ≈ ${n((2.4 / Vh) * 255, 0)}.`,
        `Ortalama ${n(D(38), 2)} × ${n(I * 1000, 1)} = ${n(D(38) * I * 1000, 1)} mA. Darbe anında akım yine ${n(I * 1000, 1)} mA’dir.`,
        `Ortalama akım × süre = ${n(D(204) * I * 1000, 1)} mA × 1 h = ${n(D(204) * I * 1000, 1)} mAh.`,
        'Kamera görüntüyü satır satır ve kısa sürelerle toplar. Bazı satırlar LED’in kapalı anına denk gelir; göz ise uzun süreli ortalama alır.',
      ],
      extend: [
        'A0’a bir potansiyometre bağla, okunan değeri map ile 0–255’e çevirip LED’i elinle kıs.',
        'Pin 9’a 1 kΩ ve 100 µF’lık bir RC filtre ekleyip uçtaki gerilimi ölç: PWM’den düz gerilim elde et.',
      ],
    },
    uses: [
      'Telefon ve televizyonların arka ışığı parlaklığı PWM ile ayarlar.',
      'Bilgisayar fanı, işlemci ısındıkça anakarttan gelen PWM doluluğu artınca hızlanır.',
      'Elektrikli bisikletin gazı, motora giden PWM’in doluluğunu değiştirir.',
      'Rezistanslı fırın ve lehim istasyonları ısıyı aynı yöntemle, daha yavaş açıp kapatarak ayarlar.',
    ],
    extend: [
      'Gözün parlaklığı doğrusal algılamadığını araştır; “gama düzeltmesi” yapan bir tablo ile 10 eşit görünen kademe üret.',
      'Ders 4.3’teki MOSFET ile bir motoru bu pinden sür; düşük dolulukta motor neden kalkamaz?',
      'Ders 5.4’teki kesim frekansı formülünü kullanıp PWM dalgalanmasını yüze bire indiren RC’yi tasarla.',
    ],
  };
}

// ---- 6.8: "parlak 90", "dans"
{
  const I = (5 - VF('yellow')) / (220 + PIN);
  const Vh = 5 - PIN * I;
  LABS['l6-seri'] = {
    lab: {
      aim: 'Bilgisayardan yazılan komutlarla LED’i yönetmek; gönderilen metnin program içinde nasıl sayıya ve gerilime dönüştüğünü ölçerek izlemek.',
      theory: [
        'Seri haberleşmede bitler tek telden sırayla gider. Her karakter 1 başlangıç, 8 veri ve 1 bitiş biti ile, toplam 10 bitte gönderilir.',
        'Baud hızı saniyedeki bit sayısıdır; saniyede baud / 10 karakter geçer. İki taraf aynı hıza ayarlanmalıdır.',
        'Program satır sonunu görene kadar gelen karakterleri bir metinde toplar, trim() ile boşlukları atar ve bildiği komutlarla karşılaştırır.',
        '“parlak 90” komutunda ilk 7 karakter (kelime ve boşluk) atılır; kalan “90” metni toInt() ile sayıya çevrilir ve analogWrite’a verilir: D = 90 / 255.',
        'Büyük ve küçük harf farklı karakterdir. Tanınmayan her metin “Bilinmeyen komut” yanıtını alır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Baud hızı', '9600', 'Yavaş ama her cihazın desteklediği hız; kısa komutlara yeter'],
        ['Satır sonu', 'Yeni satır', 'Program komutun bittiğini bundan anlar'],
        ['Deneme değeri', '90', `Doluluk ${pct(90 / 255, 0)}: “ac” ile farkı gözle seçilir`],
      ],
      procedure: [
        'Kartı seç. Seri port kutusunda satır sonunu “Yeni satır” yap.',
        'Multimetre ekle: V⎓ kademesinde + ucu 9. pine, − ucu GND’ye.',
        '“ac” gönder; yanıtı, pin gerilimini ve LED akımını kaydet.',
        '“parlak 90” gönder. Yanıtı, Pinler tablosundaki doluluğu ve multimetreyi yaz.',
        '“dans” gönder. Program ne yanıt verdi, LED değişti mi?',
        '“AC”, “parlak90” (boşluksuz) ve “parlak 300” gönder. Her biri için önce tahminini, sonra gerçek yanıtı tabloya yaz.',
        '“kapat” göndererek bitir; koddaki hangi satırların çalıştığını işaretle.',
      ],
      expected: [
        HEAD,
        ['LED akımı (ac)', q(I, 'A'), '12,1 mA'],
        ['Pin 9’un gerilimi (ac)', q(Vh, 'V'), '4,70 V'],
        ['Doluluk oranı (parlak 90)', pct(90 / 255), '%35,3'],
        ['Pin 9’un ortalama gerilimi (parlak 90)', q((90 / 255) * Vh, 'V'), '1,66 V'],
        ['“dans” komutunun yanıtı', 'Tanınmaz', 'Bilinmeyen komut: dans'],
      ],
      errors: [
        '“AC” yazmak → “Bilinmeyen komut: AC” yanıtı gelir → küçük harf kullan ya da kodda komut.toLowerCase() çağır.',
        '“parlak90” yazmak → “Parlaklik: 0” yanıtı gelir ve LED söner → program 7 karakter atar; boşluk olmayınca 9 rakamı da gider.',
        'Gerçek kartta iki taraf farklı baud’da → ekranda anlamsız işaretler görülür → Serial.begin ile seri ekranın hızını eşitle (simülatör bu hatayı göstermez).',
        'LED’i 0 ya da 1 numaralı pine bağlamak → haberleşme sırasında LED kıpraşır, komutlar bozulur → bu iki pin seri portun kendisidir, boş bırak.',
      ],
      questions: [
        '“Parlaklik: 90” yanıtı ve satır sonu (\\r\\n) toplam 15 karakterdir. 9600 baud’da kaç milisaniyede gider?',
        '“parlak 300” gönderince LED’e ne olur, ekranda ne yazar? İkisi neden farklı?',
        '“parlak 90” komutundan sonra “ac” gönderilince PWM ne olur?',
        'Program “parlak abc” komutunu nasıl yorumlar?',
        'İki Arduino’yu seri porttan konuşturmak için hangi uçları birleştirirsin?',
      ],
      answers: [
        `9600 / 10 = 960 karakter/s; 15 / 960 = ${n((15 / 960) * 1000, 1)} ms.`,
        'constrain değeri 255’te keser, LED tam parlak yanar. Ama ekrana sınırlanmamış p yazılır: “Parlaklik: 300”. Doğru bilgi için yazdırmadan önce p’yi sınırlamak gerekir.',
        'digitalWrite(9, HIGH) PWM’i durdurup pini sürekli 5 V yapar; LED tam parlaklığa çıkar.',
        'toInt() sayı bulamayınca 0 döndürür: LED söner ve “Parlaklik: 0” yazılır. İyi bir program sayının geçerli olup olmadığını denetler.',
        'Birinin TX’i ötekinin RX’ine, RX’i TX’ine; GND’ler de ortak olmalıdır. Ortak GND olmazsa seviyelerin anlamı kalmaz.',
      ],
      extend: [
        '“durum” komutu ekle: program LED’in son parlaklığını ve kartın kaç saniyedir çalıştığını (millis) yazsın.',
        'A0’a potansiyometre bağla, değerini saniyede 10 kez yazdır ve Grafik sekmesinde izle.',
      ],
    },
    uses: [
      'GPS alıcısı konumu, saniyede bir satırlık metinle seri porttan yollar.',
      '3B yazıcıya bilgisayardan giden G-kodu komutları da satır satır seri porttan geçer.',
      'Ağ teknisyeni, yönlendirici ve anahtar cihazlarını ilk kez seri “konsol” ucundan ayarlar.',
      'Bluetooth modülü (HC-05), telefondan gelen yazıyı karta seri port olarak aktarır.',
    ],
    extend: [
      'Ders 7.6’daki String işlemleriyle “renk 255 0 80” gibi üç sayılı bir komut çözümle.',
      'Komutların sonuna sağlama toplamı ekle; bozulan satırı program nasıl fark eder?',
      'I²C ve SPI’yi UART ile karşılaştıran bir tablo hazırla: tel sayısı, hız, saat hattı, kaç cihaz bağlanır?',
    ],
  };
}

// ---- 6.9: 1 tık sağa, 4 hızlı tık sola, 10 tık sağa
{
  const Vh = 5 - (PIN * (5 - VF('white'))) / (220 + PIN);
  const D = (s) => (s * 25) / 255;
  LABS['l6-kesme'] = {
    lab: {
      aim: 'Döner enkoderin tıklarını kesmeyle sayan programı sınamak: hızlı tıkların kaçmadığını göstermek ve sayının LED’in doluluğuna nasıl dönüştüğünü ölçmek.',
      theory: [
        'Yoklama, programın girişe ara ara bakmasıdır. Kesme (interrupt) ise giriş değiştiği anda ana programı durdurup kısa bir fonksiyonu (ISR) çalıştıran donanım özelliğidir.',
        'Uno’da dış kesme pinleri 2 ve 3’tür. attachInterrupt satırı, 2. pin HIGH’tan LOW’a düşünce (FALLING) donus() fonksiyonunun çağrılmasını söyler.',
        'Enkoder her tıkta CLK ve DT uçlarında aralarında gecikme olan iki darbe üretir. CLK düştüğü anda DT farklıysa bir yöne, aynıysa öteki yöne dönülmüştür.',
        'Program 5’ten başlar, seviyeyi 0 ile 10 arasında tutar ve pini D = seviye · 25 / 255 doluluğuyla sürer. Multimetre D · V_yüksek ortalamasını gösterir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Kesme pini', '2 (CLK)', 'Uno’da kesme verebilen iki pinden biri'],
        ['Kenar', 'FALLING', 'Her tıkta CLK bir kez düşer: bir tık, bir sayım'],
        ['Seviye basamağı', '25', `10 seviyede en çok 250: doluluk ${pct(D(10), 0)}`],
      ],
      procedure: [
        'Multimetre ekle: V⎓ kademesinde + ucu 9. pine, − ucu GND’ye. Kartı seçip seri porttaki ilk seviyeyi (5) gör.',
        'Enkoderi seç ve “Sağa çevir”e bir kez bas. Seviyeyi, doluluk oranını ve multimetreyi kaydet.',
        '“Sola çevir”e olabildiğince hızlı 4 kez bas. Seviye tam 4 azaldı mı?',
        'Doluluk oranını yeniden oku ve seviye · 25 / 255 ile karşılaştır.',
        '“Sağa çevir”e 10 kez bas. Seviye neden 12’ye çıkmadı? Koddaki ilgili satırı bul.',
        '“Kodu düzenle” ile loop’taki delay(100)’ü delay(1000) yap. Bekleme sürerken 3 tık at: sayım kaçtı mı, LED ne zaman değişti?',
        'delay’i geri 100 yap.',
      ],
      expected: [
        HEAD,
        ['Seviye (1 tık sağa)', n(5 + 1, 0), '6'],
        ['Pin 9’un doluluk oranı (1 tık sağa)', pct(D(6)), '%58,8'],
        ['Pin 9’un ortalama gerilimi (1 tık sağa)', q(D(6) * Vh, 'V'), '2,82 V'],
        ['Seviye (ardından 4 hızlı tık sola)', n(6 - 4, 0), '2'],
        ['Pin 9’un doluluk oranı (4 tık sola)', pct(D(2)), '%19,6'],
        ['Seviye (ardından 10 tık sağa)', n(Math.min(2 + 10, 10), 0), '10'],
      ],
      errors: [
        'CLK’yi 4. pine, DT’yi 2. pine takmak → yön ters çalışır, sağa çevirince seviye azalır → iki kabloyu değiştir ya da kodda ++ ile --’yi yer değiştir.',
        'CLK’yi kesme vermeyen bir pine (ör. 7) takmak → çevirince hiçbir şey olmaz, hata mesajı da çıkmaz → Uno’da yalnız 2 ve 3’ü kullan.',
        'ISR’nin içine delay ya da uzun yazdırma koymak → gerçek kart takılır, sayım bozulur → ISR yalnız sayacı değiştirsin, yazdırmayı loop yapsın.',
        'Kenarı CHANGE yapmak → bir tıkta fonksiyon iki kez çağrılır, seviye beklenenden farklı ilerler → tek sayım için FALLING ya da RISING seç.',
      ],
      questions: [
        'Döngü 1 saniye beklerken bile üç tık neden eksiksiz sayıldı?',
        'O hâlde LED’in parlaklığı neden gecikmeli değişti?',
        'Seviye 2 iken multimetre kaç volt gösterir?',
        'Enkoderin düğmesi (SW) neden kesmeyle değil yoklamayla okunuyor? Bunun bedeli nedir?',
        'Bir potansiyometre yerine enkoder kullanmanın iki üstünlüğünü yaz.',
      ],
      answers: [
        'Kesme delay sırasında da çalışır: donanım ana programı bölüp sayacı değiştirir, sonra beklemeye geri döner.',
        'ISR yalnız sayıyı değiştirir; analogWrite loop içindedir ve bekleme bitince çalışır. Sayım anlık, gösterim gecikmelidir.',
        `D = 2 × 25 / 255 = ${pct(D(2))}; ${n(D(2), 3)} × ${n(Vh, 1)} V = ${n(D(2) * Vh, 2)} V.`,
        'Düğmeye basış 100 ms’den uzun sürer, yoklama yakalar ve kesme pini harcanmaz. Bedeli: 100 ms’den kısa bir dokunuş kaçabilir.',
        'Sonsuz döner, bir sınırda takılmaz. Değer yazılımda tutulduğu için uzaktan ya da başka bir menüde değiştirilebilir; potansiyometrenin konumu ile değeri ise hep aynıdır.',
      ],
      extend: [
        'Seviye basamağını 25’ten 5’e, üst sınırı 50’ye çıkararak daha ince bir ayar yap.',
        'Kartın 3. pinine bir buton bağlayıp ikinci bir kesmeyle LED’i anında söndüren “acil durdurma” ekle.',
      ],
    },
    uses: [
      'Araba radyosunun sonsuz dönen ses düğmesi ve yazıcıların menü düğmesi enkoderdir.',
      'Bisiklet hız göstergesi, tekerlekteki mıknatısın her geçişini kesmeyle sayar.',
      'CNC tezgâhında motor milindeki enkoder, eksenin konumunu mikrometre düzeyinde bildirir.',
      'Su ve elektrik sayaçlarının darbe çıkışı, uyuyan bir mikrodenetleyiciyi kesmeyle uyandırıp sayım yaptırır.',
    ],
    extend: [
      'Kesme yerine loop içinde yoklayarak aynı işi yazmayı dene; kaçırdığı tıkları say ve raporla.',
      'Dakikadaki devir sayısını (rpm) ölçen bir program tasarla: iki kesme arasındaki süreyi micros() ile bul.',
      'Kesme içinde değişen iki baytlık bir sayının neden noInterrupts() ile okunması gerektiğini araştır.',
    ],
  };
}

// ---- 6.10: 62 °C ve 12 °C
{
  const adc = (T) => Math.round(((T * 0.01) / 5) * 1023);
  const show = (N) => (N * 500) / 1023;
  LABS['l6-sensor'] = {
    lab: {
      aim: 'Sıcaklığın sensör, ADC ve program boyunca izlediği yolu her basamakta ölçmek; seri portta yazan sıcaklığın gerçek değerden neden biraz farklı olduğunu bulmak.',
      theory: [
        'LM35 sıcaklığı gerilime çevirir: her 1 °C için 10 mV. Yani V = 0,01 · T.',
        'ADC bu gerilimi en yakın tam sayıya yuvarlar: N = V / 5 · 1023.',
        'Program geri hesap yapar: T = N · 5 / 1023 · 100. Yuvarlamadan doğan küçük fark burada görünür.',
        'if / else ile ölçüm bir eşikle karşılaştırılır ve karara dönüşür: alarm LED’i yanar ya da söner.',
        'LM35’in çıkışı 0–1,5 V arasında kalır; ADC’nin 0–5 V’luk aralığının yalnız alt kısmı kullanılır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Deneme sıcaklıkları', '62 °C ve 12 °C', 'Sıcak su borusu ve serin bir kiler: iki uçta da zincir doğru mu?'],
        ['Ek seri satır', 'okunan', 'Ham değeri görmeden hatanın nerede doğduğu anlaşılmaz'],
        ['Yazma aralığı', '500 ms', 'Sıcaklık yavaş değişir; saniyede iki okuma yeter'],
      ],
      procedure: [
        '“Kodu düzenle”ye bas. Serial.print("Sicaklik: ") satırının üstüne iki satır ekle: Serial.print("okunan = "); ve Serial.println(okunan);',
        'Voltmetre ekle: + ucu A0’a, − ucu GND’ye.',
        'LM35’i seçip sıcaklığı 62 °C yap. Voltmetreyi, “okunan” değerini ve “Sicaklik” satırını kaydet.',
        'Aynı ölçümü 12 °C’ta yinele.',
        'Voltmetredeki gerilimden N’yi hesapla; tam sayıya yuvarlamadan önceki değeri de yaz.',
        'Sıcaklığı 12 °C’tan 20 °C’a birer derece artır. “okunan” her adımda kaç artıyor, seri porttaki sıcaklık tam 1 °C mi yükseliyor?',
        'Dersteki alarm bloğunu eklediysen eşiği bu ölçümlere bakarak yorumla: karar hangi sayıya göre veriliyor?',
      ],
      expected: [
        HEAD,
        ['analogRead değeri (62 °C)', n(adc(62), 0), '127'],
        ['Seri porttaki sıcaklık (62 °C)', `${n(show(adc(62)), 1)} °C`, '62,1 °C'],
        ['analogRead değeri (12 °C)', n(adc(12), 0), '25'],
        ['Seri porttaki sıcaklık (12 °C)', `${n(show(adc(12)), 1)} °C`, '12,2 °C'],
      ],
      errors: [
        'okunan * 5 / 1023 yazmak (5.0 yerine 5) → sıcaklık hep 0.00 çıkar → tam sayı bölmesi küsuratı atar; 5.0 / 1023.0 kullan.',
        'LM35’in çıkışını A0 yerine A1’e takmak → gerçek kartta rastgele değerler okunur, simülatörde 0.00 → kablo ile koddaki pin adı aynı olmalı.',
        'Sensörün + ve GND uçlarını ters bağlamak → sıcaklık 0.00 görünür; gerçek LM35 hızla ısınıp bozulur → takmadan önce bacak sırasını kontrol et.',
        'Formülde 100 çarpanını unutmak → 62 °C yerine 0.62 yazar → bu sayı volttur; 10 mV/°C için 100 ile çarp.',
      ],
      questions: [
        '12 °C’ta program neden 12,2 yazıyor?',
        'Okunan değer 180 ise sıcaklık kaç derecedir?',
        'Sensör kablosu 3 metre uzasa ne tür sorun beklersin, yazılımda ne yapabilirsin?',
        'Uno’nun ADC referansını 5 V yerine 1,1 V yapsan 62 °C’ta N kaç olur? Kazancın ne?',
        'Uno 4,75 V’luk zayıf bir USB’den beslenirse 62 °C için hangi sıcaklık yazılır?',
      ],
      answers: [
        `0,12 V için N = ${n((0.12 / 5) * 1023, 2)} çıkar, ADC bunu 25’e yuvarlar. 25 geri çevrilince ${n(show(25), 2)} °C eder; fark ölçüm değil yuvarlama hatasıdır.`,
        `T = 180 × 500 / 1023 = ${n(show(180), 1)} °C.`,
        'Kablo gürültü toplar ve okuma zıplar. Birkaç okumanın ortalaması alınır; donanımda çıkışa küçük bir RC filtre eklenir.',
        `0,62 / 1,1 × 1023 = ${n((0.62 / 1.1) * 1023, 0)}. Aynı gerilim yaklaşık 4,5 kat fazla basamağa yayılır, ölçüm o ölçüde incelir. Üst sınır 110 °C olur.`,
        `ADC beslemeyi referans aldığı için N = 0,62 / 4,75 × 1023 = ${n((0.62 / 4.75) * 1023, 0)}; program 5 V varsayıp ${n(show(Math.round((0.62 / 4.75) * 1023)), 1)} °C yazar.`,
      ],
      extend: [
        'Son 8 okumanın ortalamasını yazdır ve 12 °C’taki yuvarlama farkının bununla gidip gitmediğini sına.',
        'Üç LED ekle: 15 °C’ın altında mavi, 15–28 °C arasında yeşil, üstünde kırmızı yansın.',
      ],
    },
    uses: [
      'Aşı dolapları sıcaklığı sürekli kaydeder; sınır aşılınca eczacıya alarm gider.',
      'Sunucu odası ve elektrik panolarında aynı zincir yangın çıkmadan uyarı verir.',
      '3B yazıcı, uç sıcaklığını okuyup ısıtıcıyı saniyede birkaç kez ayarlar.',
      'Seracılıkta fan ve ısıtıcı, eşikli bu programın geliştirilmiş hâliyle yönetilir.',
    ],
    extend: [
      'Ders 8.2’deki DHT11 sayısal, LM35 analog çıkış verir. Kablo uzayınca hangisi daha güvenilir, neden?',
      'Okumaları bir dakika boyunca kaydedip en düşük, en yüksek ve ortalamayı yazan bir program yaz.',
      'Ders 3.6’daki NTC bölücüsünü aynı kodla okumak için hangi formül gerekir? Beta denklemiyle dene.',
    ],
  };
}

// ---- 6.11: pot %65, Serial.print satırında kesme noktası
{
  const deger = Math.round(0.65 * 1023);
  const parlaklik = Math.floor((deger * 255) / 1023);
  LABS['l6-debug'] = {
    lab: {
      aim: 'Çalışan programı bir kesme noktasıyla durdurup üç değişkenin değerini önceden tahmin etmek, sonra hata ayıklayıcıda doğrulamak; bilerek konan bir hatanın satırını bulmak.',
      theory: [
        'Mantık hatasında program çalışır ama yanlış iş yapar; hata mesajı çıkmaz. Değişkenlerin gerçek değerlerine bakmak gerekir.',
        'Kesme noktası, programı seçtiğin satır çalışmadan hemen önce durdurur. O satırdaki atama henüz yapılmamıştır.',
        'Bu programın zinciri: deger = analogRead(A0), parlaklik = deger × 255 / 1023 (tam sayı), volt = deger × 5 / 1023.',
        'Etkili yöntem şudur: önce beklenen değeri yaz, sonra bak. İlk uyuşmayan değişkenin atandığı satır hatalıdır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Potansiyometre', '%65', 'Uçlarda olmayan bir değer; 0 ya da 1023 hataları gizleyebilir'],
        ['Kesme noktası', 'Serial.print("A0 = ") satırı', 'Üç değişken de bu satırdan önce hesaplanmıştır'],
        ['Tahmin sütunu', 'Bakmadan önce doldurulur', 'Ekrandaki sayıyı “makul” bulup geçmeyi önler'],
      ],
      procedure: [
        'Potansiyometreyi %65 yap. deger, parlaklik ve volt için tahminlerini hesaplayıp yaz.',
        'Kartı seç, “Kodu düzenle”ye bas. Serial.print("A0 = ") satırının numarasına tıklayıp kesme noktası koy ve kaydet.',
        'Program durunca Değişkenler tablosundan üç değeri kaydet, tahminlerinle karşılaştır.',
        '“Adım (F10)” ile iki satır ilerle. Seri porta ne eklendi, hangi değişken değişti?',
        'Kesme noktasını map satırına taşı. Program durunca tabloda hangi değişkenler var, hangileri yok?',
        'Bilerek hata koy: map satırındaki 1023’ü 102 yap. Aynı noktada durup parlaklik değerinin tahmininden kaç kat büyük olduğunu bul.',
        'Hatayı düzelt, “Kesme noktalarını sil” ve “Devam (F8)” ile programı serbest bırak.',
      ],
      expected: [
        HEAD,
        ['deger değişkeni', n(deger, 0), '665'],
        ['parlaklik değişkeni', n(parlaklik, 0), '165'],
        ['volt değişkeni', n((deger * 5) / 1023), '3,25'],
        ['Durmuş programda seri port', 'Yeni satır gelmez', 'Yeni satır gelmez'],
      ],
      errors: [
        'Kesme noktasını değişkenin atandığı satıra koyup değeri aramak → değişken tabloda yoktur ya da eski değerdedir → bir sonraki satıra koy ya da bir adım ilerle.',
        'Kesme noktasını unutmak → LED donmuş, seri port susmuş görünür → Hata ayıklayıcıya bak; program orada bekliyordur.',
        'Kesme noktasını setup içine koyup loop’ta durmasını beklemek → yalnız açılışta bir kez durur → tekrar eden bölge için loop içindeki satırı seç.',
        'Aynı anda iki satır birden değiştirmek → sonuç düzelir ama nedeni bilinmez → her denemede tek değişiklik yap.',
      ],
      questions: [
        'map(665, 0, 1023, 0, 255) tam olarak 165,8 eder. Program neden 166 değil 165 gösterir?',
        '1023 yerine 102 yazılınca parlaklik kaç olur? analogWrite bununla ne yapar?',
        'Hata ayıklayıcı deger = 665, volt = 0 gösterseydi hatayı hangi satırda arardın? Olası neden nedir?',
        'Aynı bilgiyi gerçek kartta kesme noktası olmadan nasıl elde edersin?',
        '200 satırlık bir programda ikiye bölme yöntemiyle en çok kaç denemede hatalı satıra inersin?',
      ],
      answers: [
        'map tam sayılarla çalışır ve bölmenin küsuratını atar; yuvarlamaz.',
        `665 × 255 / 102 = ${n((665 * 255) / 102, 1)} → ${n(Math.floor((665 * 255) / 102), 0)}. analogWrite 0–255 bekler; bu değer sınırın çok üstünde olduğu için LED yanlış parlaklıkta yanar.`,
        'volt’un hesaplandığı satırda. deger doğru olduğuna göre okuma sağlamdır; büyük olasılıkla 5.0 / 1023.0 yerine 5 / 1023 yazılmış ve tam sayı bölmesi 0 vermiştir.',
        'Serial.print ile değişkenleri şüpheli satırdan önce ve sonra yazdırırsın. Programı durdurmaz ama aynı karşılaştırmayı sağlar.',
        `Her deneme kalan satırı ikiye böler: 2⁸ = 256 ≥ 200, yani en çok ${Math.ceil(Math.log2(200))} deneme.`,
      ],
      extend: [
        'Bir arkadaşından programa gizlice tek bir hata koymasını iste; kaç durdurmada bulduğunu say.',
        'parlaklik değerini 255’le sınırlayan bir satır ekle (constrain) ve 102’li hatayla yeniden dene. Hata gizlendi mi, düzeldi mi?',
      ],
    },
    uses: [
      'Yazılım geliştiriciler günlük işte aynı düğmeleri kullanır: kesme noktası, adım, değişken penceresi.',
      'Otomotiv ve tıbbi cihaz yazılımlarında hata, donanım hata ayıklayıcısıyla kart üstünde satır satır izlenir.',
      'Elektronik tamircisi de aynı mantıkla çalışır: devreyi ortadan ikiye bölüp sinyalin nerede bozulduğunu arar.',
      'Oyun yapımcıları nadir çıkan hataları, koşullu kesme noktasıyla yalnız o durumda durarak yakalar.',
    ],
    extend: [
      'Ders 7.11’deki termostat programına bir arkadaşın iki mantık hatası koysun; yalnız kesme noktası ve tahmin tablosuyla bul.',
      'assert benzeri kendi denetim fonksiyonunu yaz: değer aralık dışındaysa seri porta uyarı bassın.',
      'Uno’da gerçek kesme noktası için gereken donanımı (debugWIRE) araştır; ESP32’de bu iş nasıl yapılır?',
    ],
  };
}

// ---- 6.12: kırmızı LED, 330 Ω
{
  const I = (3.3 - VF('red')) / (330 + 50);
  LABS['l6-rpi'] = {
    lab: {
      aim: 'Raspberry Pi’nin 3,3 V’luk pinlerinde giriş ve çıkış gerilimini ölçmek; LED akımını hesaplamak ve yoklama aralığı uzayınca kısa basışların neden kaçtığını göstermek.',
      theory: [
        'Raspberry Pi, üzerinde Linux çalışan küçük bir bilgisayardır. Genel amaçlı pinlerine GPIO denir ve bunlar 3,3 V ile çalışır.',
        'gpiozero kütüphanesi parçayı nesne olarak temsil eder: LED(17) ve Button(2). Parantezdeki sayı pinin kart üstündeki sırası değil, BCM adıdır.',
        'Button dahili pull-up kullanır: bırakılınca pin 3,3 V, basılınca 0 V’tur. is_pressed basılıyken doğrudur.',
        'LED akımı I = (3,3 − V_LED) / (R + 50). 50 Ω, simülatördeki pin iç direncidir. LED’e kalan pay küçük olduğu için LED geriliminin küçük bir değişimi bile akımı belirgin etkiler.',
        'Program butona sleep süresi kadar arayla bakar. Bu aralıktan kısa bir basış iki bakışın arasına düşebilir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['LED', 'Kırmızı', 'En düşük gerilimli renk; 3,3 V’ta dirence en çok pay bırakır'],
        ['Direnç', '330 Ω', `Akım ≈ ${q(I, 'A')}: pin sınırının çok altında`],
        ['Yoklama aralığı', '0,02 s, sonra 1 s', 'Biri hissedilmez, öteki basış kaçıracak kadar uzun'],
      ],
      procedure: [
        'LED’i kırmızı, direnci 330 Ω yap.',
        'İki Voltmetre ekle: biri GPIO2 ile GND, öteki GPIO17 ile GND arasında olsun.',
        'Buton bırakılmışken GPIO2’nin gerilimini kaydet.',
        'Butonu basılı tut: GPIO2’nin 0 V’a indiğini gör; GPIO17’nin gerilimini ve LED’in akımını yaz.',
        '“Kodu düzenle” ile sleep(0.02)’yi sleep(1) yap ve kaydet.',
        'Butona 10 kez kısa kısa bas. LED kaçında yandı?',
        'sleep(0.02)’ye dönüp denemeyi yinele ve iki sonucu karşılaştır.',
      ],
      expected: [
        HEAD,
        ['GPIO2’nin gerilimi (buton bırakılmış)', q(3.3, 'V'), '3,29 V'],
        ['GPIO17’nin gerilimi (LED yanık)', q(3.3 - 50 * I, 'V'), '3,10 V'],
        ['LED akımı (kırmızı, 330 Ω)', q(I, 'A'), '3,91 mA'],
        ['0,3 s’lik basış (yoklama 1 s)', 'Kaçabilir', 'Kaçabilir'],
      ],
      errors: [
        'LED(11) yazmak (fiziksel bacak numarası) → hata çıkmaz ama LED yanmaz → gpiozero BCM adını ister: 11. bacak GPIO17’dir.',
        'if satırının altını içeriden başlatmamak → “Girintili blok bekleniyordu” hatası çıkar → Python’da blokları boşluklar belirler, dört boşluk kullan.',
        'led.on yazıp parantezi unutmak (döngü içinde) → hata çıkmaz, LED da yanmaz → fonksiyonu çalıştırmak için led.on() gerekir.',
        'Butonu GPIO2 ile 3,3 V arasına bağlamak → pin hep yüksek kalır, basış görülmez → pull-up varken buton GND’ye gitmeli.',
      ],
      questions: [
        'Ölçülen LED akımı hesaptan neden yaklaşık %6 büyük?',
        'Aynı devrede beyaz LED (3,1 V) kullansan akım kaç miliamper olur?',
        'sleep(1) ile 0,3 saniyelik bir basışın görülme olasılığı yaklaşık yüzde kaçtır?',
        'Pi’de analog giriş yoktur. Potansiyometre okumak için ne yaparsın?',
        'Aynı işi Arduino ile Pi arasında nasıl paylaştırırsın: sıcaklık ölçüp internete yazan bir cihaz?',
      ],
      answers: [
        `1,9 V LED’in 20 mA’deki gerilimidir; 4 mA’de yaklaşık 1,8 V’a iner. Dirence 1,4 yerine 1,5 V kalınca akım ${n(I * 1000, 1)} mA’den 3,9 mA’e çıkar.`,
        `(3,3 − 3,1) / 380 = ${n((0.2 / 380) * 1000, 1)} mA: LED çok sönük kalır. 3,3 V’luk kartlarda beyaz ve mavi LED transistörle 5 V’tan sürülür.`,
        'Basış süresi / yoklama aralığı = 0,3 / 1 = %30. Yani on basıştan yaklaşık üçü yakalanır.',
        'Harici bir ADC (ör. SPI’li MCP3008) eklenir ya da ölçümü bir Arduino yapıp seri porttan yollar.',
        'Arduino sensörü düzenli aralıkla okur ve seri porttan gönderir; Pi veriyi alır, kaydeder ve ağa yollar. Kesin zamanlama Arduino’da, ağ ve dosya işleri Pi’dedir.',
      ],
      extend: [
        'GPIO27’ye ikinci bir LED bağla: buton basılıyken biri, bırakılmışken öteki yansın.',
        'LED yerine gpiozero’nun PWMLED nesnesini dene ve led.value = 0.3 ile parlaklığı ayarla.',
      ],
    },
    uses: [
      'Ev otomasyonu merkezleri ve ağ üzerinden reklam engelleyiciler çoğu zaman bir Raspberry Pi üzerinde çalışır.',
      'Müze ve mağaza bilgi ekranları bu kartla sürülür; bir butonla içerik değişir.',
      'Biyologlar, hareket algılayınca fotoğraf çeken yaban hayatı kameralarını Pi ile kurar.',
      'Fabrikalarda eski makinelerin verisini toplayıp sunucuya yollayan ucuz ağ geçitleri yapılır.',
    ],
    extend: [
      'Butona her basışı tarih ve saatle bir dosyaya yazan Python programı tasarla.',
      'Flask ile basit bir web sayfası kurup LED’i telefondan açmayı araştır.',
      'Linux’ta zamanlamanın neden birkaç milisaniye oynadığını, Arduino’da neden oynamadığını karşılaştırarak anlat.',
    ],
  };
}

export default LABS;
