// Tamir Atölyesi — Batarya arızası: ölü hücre, şişme, BMS
import { svg, line, text, small, box, tick, cell, res, meter } from './draw.js';
import { plot } from '../lessons/kit.js';

const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
// Örnek 1: iç direnç (yük adımı yöntemi)
const IR_VOC = 4.05;
const IR_VL = 3.86;
const IR_RL = 2.0;
const IR_I = IR_VL / IR_RL;
const IR_R = ((IR_VOC - IR_VL) / IR_I) * 1000; // mΩ
const IR_PLOSS = IR_I * IR_I * (IR_R / 1000); // W, hücre içinde ısıya giden

// Örnek 2: kapasite testi
const CAP_I = 500; // mA
const CAP_TMIN = 264; // dk (4 sa 24 dk)
const CAP_RATED = 3000; // mAh
const CAP_MAH = (CAP_I * CAP_TMIN) / 60;
const CAP_SOH = (CAP_MAH / CAP_RATED) * 100;
const CAP_WH = (CAP_MAH / 1000) * 3.6;

// Örnek 3: 3S2P paket dengesizliği
const G = [4.12, 4.1, 2.1];
const PACK_V = G.reduce((a, b) => a + b, 0);
const PACK_FULL = 3 * 4.2;
const PACK_NOM = 3 * 3.7;
const PACK_CUT = 3 * 3.0;

// Uyandırma şarjı
const WAKE_C = 3000; // mAh, tek hücre
const WAKE_I = WAKE_C * 0.05; // mA (0,05C)
const WAKE_R = (4.2 - 1.5) / (WAKE_I / 1000); // Ω, 4,2 V kaynaktan 1,5 V hücreye seri direnç yaklaşık
const WAKE_P = (WAKE_I / 1000) ** 2 * WAKE_R;

// Kurşun asit
const PB_FULL = 12.7;
const PB_EMPTY = 11.9;

// Li-ion boşalma eğrisi (yaklaşık, 0,2C)
const vLi = (x) => 4.2 - (0.6 * x) / 100 - 0.15 * (1 - Math.exp(-x / 5)) - 0.55 * Math.exp((x - 100) / 5);
// yaşlanmış hücre: kapasite %70, iç direnç yüksek → eğri aşağı ve sola
const vOld = (x) => (x > 72 ? 2.4 : vLi((x / 72) * 100) - 0.12);

// ---------------------------------------------------------------- şekiller
function figPack() {
  let s = '';
  const gx = [60, 190, 320];
  const lab = ['Grup 1 (2P)', 'Grup 2 (2P)', 'Grup 3 (2P)'];
  const val = [`G1: ${fmt(G[0], 2)} V`, `G2: ${fmt(G[1], 2)} V`, `G3: ${fmt(G[2], 2)} V ölü`];
  gx.forEach((x, i) => {
    s += text(x + 20, 38, lab[i]);
    if (i === 2) s += `<rect class="hb-danger" x="${x - 8}" y="46" width="56" height="78" rx="4"/>`;
    s += cell(x, 60) + cell(x, 110);
    s += line([[x, 60], [x, 110]]) + line([[x + 40, 60], [x + 40, 110]]);
    s += small(x + 20, 142, val[i]);
  });
  // seri bağlantılar
  s += line([[100, 85], [190, 85]]) + line([[230, 85], [320, 85]]);
  // pack + → P+
  s += line([[60, 85], [25, 85], [25, 16], [470, 16], [470, 180]]) + small(476, 186, 'P+', 'start');
  // B− → BMS
  s += line([[360, 85], [410, 85], [410, 175], [390, 175]]);
  // P− çıkışı
  s += line([[390, 195], [470, 195]]) + small(476, 199, 'P−', 'start');
  // denge uçları
  s += `<path class="sk-s hb-dash" d="M40 85 V152 H128 V165 M145 85 V165 M275 85 V165"/>`;
  s += small(46, 100, 'B+', 'start') + small(151, 100, 'B2', 'start') + small(281, 100, 'B1', 'start') + small(416, 100, 'B−', 'start');
  s += `<circle class="sk-d" cx="40" cy="85" r="2.6"/><circle class="sk-d" cx="145" cy="85" r="2.6"/><circle class="sk-d" cx="275" cy="85" r="2.6"/>`;
  s += box(120, 165, 270, 44, 'BMS (3S koruma kartı)');
  s += small(255, 201, 'aşırı şarj / aşırı deşarj / akım / ısı');
  s += small(255, 226, `Paket: ${fmt(PACK_V, 2)} V — toplam normal görünse de G3 kesimin altında`);
  return svg(s, 520, 236);
}

function figCurve() {
  return plot({
    series: [
      { fn: vLi, label: 'sağlam 18650' },
      { fn: vOld, label: 'yaşlı (%70, yüksek R)', dash: true },
    ],
    x0: 0, x1: 100, y0: 2.3, y1: 4.8,
    xlabel: 'Boşaltılan kapasite (%)', ylabel: 'Hücre gerilimi (V)',
    hlines: [
      { y: 4.2, label: '4,2 V dolu' },
      { y: 3.7, label: '3,7 V nominal' },
      { y: 3.0, label: '3,0 V kesim' },
      { y: 2.5, label: '2,5 V BMS sınırı' },
    ],
    w: 480, h: 230,
    ticksY: [2.5, 3, 3.5, 4],
  });
}

function figIR() {
  let s = '';
  // iç direnç kutusu
  s += `<rect class="sk-s hb-dash" x="30" y="40" width="170" height="80" rx="6"/>`;
  s += small(115, 34, 'hücrenin içi');
  s += cell(45, 80, '', 'E');
  s += res(95, 80, 'R iç', '30–200 mΩ');
  s += line([[45, 80], [40, 80], [40, 150], [380, 150], [380, 80]]);
  s += line([[85, 80], [95, 80]]) + line([[155, 80], [230, 80]]);
  // anahtar
  s += `<circle class="sk-d" cx="230" cy="80" r="2.6"/><circle class="sk-d" cx="270" cy="80" r="2.6"/><path class="sk-s" d="M230 80 L266 66"/>`;
  s += small(250, 60, 'S');
  s += line([[270, 80], [300, 80]]);
  s += res(300, 80, 'R yük', `${fmt(IR_RL, 1)} Ω / 10 W`);
  s += line([[360, 80], [380, 80]]);
  // voltmetre hücre uçlarında
  s += line([[215, 80], [215, 110]]) + line([[215, 150], [215, 140]]);
  s += meter(215, 125, 'V');
  s += `<circle class="sk-d" cx="215" cy="80" r="2.6"/><circle class="sk-d" cx="215" cy="150" r="2.6"/>`;
  s += small(240, 128, 'ölçer hücre ucunda', 'start');
  s += text(230, 176, 'R iç = (V boşta − V yük) / I') + small(230, 194, 'I = V yük / R yük');
  return svg(s, 460, 200);
}

function figTree() {
  let s = '';
  const B = (x, y, w, t1, t2 = '', danger = false) =>
    `<rect class="sk-s${danger ? ' hb-danger' : ''}" x="${x}" y="${y}" width="${w}" height="${t2 ? 36 : 24}" rx="5"/>` + small(x + w / 2, y + 15, t1) + (t2 ? small(x + w / 2, y + 29, t2) : '');
  s += B(170, 8, 180, 'Paket şişmiş, delik, sızıntılı?');
  s += tick(220, 32, 110, 56) + small(150, 44, 'evet', 'end');
  s += B(20, 58, 170, 'Şarj etme! Kum kovasına,', 'geri dönüşüme', true);
  s += tick(300, 32, 370, 56) + small(345, 44, 'hayır', 'start');
  s += B(280, 58, 200, 'Grup gerilimlerini ölç (B+…B−)');
  s += tick(330, 82, 250, 110);
  s += tick(430, 82, 450, 110);
  s += B(150, 112, 190, 'Bir grup < 2,5 V, diğerleri', 'normal → dengesizlik / ölü');
  s += B(360, 112, 150, 'Hepsi 3,0–4,2 V', '→ iç direnç, BMS çıkışı');
  s += tick(245, 148, 245, 168);
  s += B(130, 170, 230, '> 1,5 V ve kısa sürede kendiliğinden', 'düşmüyorsa: akım sınırlı uyandırma', false);
  s += tick(435, 148, 435, 168);
  s += B(375, 170, 135, 'P+/P− 0 V ise', 'BMS kilitli/bozuk');
  s += tick(245, 206, 245, 224);
  s += B(50, 226, 400, '24 saat bekle: düşüş > 0,05 V veya ısınma → hücreyi değiştir', '', true);
  return svg(s, 520, 258);
}

// ---------------------------------------------------------------- içerik
export default {
  sections: [
    // ------------------------------------------------------------ 1
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        { p: 'Batarya arızası tezgâha çoğu zaman şu cümlelerle gelir: "Şarj ediyorum, yüzde yüzü gösteriyor ama on dakikada bitiyor", "Şarja takınca ışığı yanıp sönüyor, hiç dolmuyor", "Matkap boşta dönüyor, vidaya girince kesiliyor", "Laptop prizden çekince anında kapanıyor", "Elektrikli süpürge ilk iki dakika iyi, sonra güçsüz", "Kasası kabardı, kapak kapanmıyor". Bu şikâyetlerin hepsi aynı yere çıkar ama kökleri farklıdır: kimi **kapasite kaybı**, kimi **iç direnç artışı**, kimi **grup dengesizliği**, kimi de pil sağlam olduğu hâlde **BMS (batarya yönetim kartı) korumaya geçmesi**dir.' },
        { p: 'Bu anlatımda çoğunlukla **18650 tipi Li-ion silindirik hücreler**den yapılmış paketleri ele alacağız: şarjlı matkap, süpürge, elektrikli bisiklet ve scooter, dizüstü bilgisayar, powerbank, el feneri. Sonra kısaca **cep (pouch) tipi lityum polimer** hücreleri, **NiMH** paketleri ve **kurşun asit** aküleri de göreceksin. Yukarıdaki **3B tezgâhta** paketi açma, grup gerilimlerini sırayla ölçme ve ölü grubu bulma adımlarını izleyebilirsin; **🔬 Simülatörde dene** düğmesiyle de boşalmış bir pilin devrede nasıl davrandığını ölçerek görebilirsin.' },
        { h: 'Gözle, elle ve burunla ilk kontrol' },
        { list: [
          '**Şişme:** cep tipi (pouch) hücrede kasa yastık gibi kabarır, telefonun arka kapağı ya da laptop touchpad’i yukarı itilir. Silindirik 18650’de şişme görünmez ama tepe kapağı (pozitif uç) kabarmış veya etrafında kahverengi iz varsa hücre gaz basıncı emniyetini açmıştır.',
          '**Koku:** tatlımsı, eter benzeri, "oje çıkarıcı" kokusu elektrolit sızıntısıdır. Bu kokuyu aldıysan paketi metal tepsiye koy, havalandır ve şarj etmeyi aklından bile geçirme.',
          '**Isı:** şarj sırasında veya bekletirken tek bir bölge belirgin ısınıyorsa (elini koyunca 45 °C üstü hissi) o bölgede iç kısa devre yapan hücre vardır. Termal kamera ya da kızılötesi termometre burada çok işe yarar.',
          '**Korozyon:** NiMH ve alkalin pillerin sızdırdığı beyaz-mavi kristaller kontakları ve kart yollarını yer; kurşun asit akünün kutup başlarında beyaz-yeşil sülfat birikir.',
          '**Mekanik hasar:** düşmüş alet paketlerinde hücre kılıfı yırtılmış, nikel şerit kopmuş ya da kayan hücre başka bir şeride sürtünmüş olabilir. Yırtık kılıftan görünen çıplak metal gövde **negatif** uçtur; pozitif kapakla temas ederse doğrudan kısa devre olur.',
          '**Şarj cihazının ışığı:** birçok şarj aleti pil gerilimini çok düşük görünce kırmızı/yeşil yanıp söner ve şarjı başlatmaz. Bu, çoğu zaman BMS’nin aşırı deşarj kilidine geçtiğinin işaretidir (aşağıda göreceğiz).',
        ] },
        { h: 'Hangi cihazlarda sık olur?' },
        { table: { head: ['Cihaz', 'Tipik paket', 'En sık şikâyet', 'En sık kök neden'], rows: [
          ['Şarjlı matkap / tornavida', '18650 2S–5S, 1P/2P', 'Yükte kesiliyor', 'Bir grupta iç direnç artışı, BMS aşırı akım kesmesi'],
          ['Dikey süpürge', '18650 5S–7S', 'Kısa çalışma süresi', 'Dengesizlik, uzun süre boş bekletme'],
          ['Elektrikli bisiklet / scooter', '18650/21700 10S–13S, çok P', 'Menzil düştü, aniden kapanıyor', 'Zayıf paralel grup, kopuk nikel şerit, nem'],
          ['Dizüstü bilgisayar', '18650 3S2P veya pouch 3S/4S', 'Prizden çekince kapanma, şişme', 'Sıcak ortamda %100’de bekletilen hücre yaşlanması'],
          ['Powerbank, el feneri', '1S nP 18650 / pouch', 'Hiç şarj olmuyor', 'Tam boş bekleyip 2,5 V altına düşme'],
          ['Telefon, tablet', 'Tek pouch hücre', 'Şişme, ani kapanma %20’de', 'Yaşlanma, sıcakta şarj, ucuz şarj cihazı'],
          ['UPS, alarm paneli', '12 V kurşun asit (VRLA)', 'Elektrik kesilince hemen kapanıyor', 'Sülfatlaşma, 3–5 yıllık ömrün dolması'],
        ] } },
        { box: 'warn', title: 'İlk kural', text: 'Şişmiş, delinmiş, ezilmiş, sızdıran ya da kendiliğinden ısınan bir lityum hücreye **tamir gözüyle bakma**. O hücre ölçülmez, şarj edilmez, açılmaz: yanmaz bir kaba (metal kova, kum) koyulur ve atık pil toplama noktasına götürülür. Bu anlatımdaki teşhis ve uyandırma adımları yalnız fiziksel olarak sağlam görünen hücreler içindir.' },
      ],
    },
    // ------------------------------------------------------------ 2
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        { h: 'Li-ion hücre nasıl çalışır, sayıları neden ezberlemelisin?' },
        { p: 'Bir Li-ion hücrede şarj sırasında lityum iyonları katottan (lityum metal oksit) çıkıp elektrolitten geçerek grafit anoda yerleşir; deşarjda tersi olur. Kimyanın güvenli çalıştığı pencere dardır ve bu pencere gerilimle ölçülür. Tezgâhta her şeyi bu dört sayıya göre değerlendireceksin:' },
        { table: { head: ['Hücre gerilimi', 'Anlamı', 'Ne yaparsın?'], rows: [
          ['4,20 V (bazı kimyalarda 4,35 V)', 'Tam dolu, şarj burada sabit gerilime (CV) geçer', 'Üstüne çıkma: aşırı şarj kaplama ve ısıl kaçak riskidir'],
          ['3,6–3,7 V', 'Nominal (ortalama) gerilim, yaklaşık %40–60 dolu', 'Uzun depolama için ideal seviye 3,7–3,85 V'],
          ['3,0 V', 'Pratik deşarj sonu (cihaz kesimi)', 'Bu noktadan sonra kapasite çok az, hücre yorulur'],
          ['2,5 V', 'Mutlak alt sınır; BMS bu civarda keser', 'Altına inmiş hücre dikkatle, akım sınırlı uyandırılır'],
          ['< 1,5 V', 'Derin deşarj, anotta bakır çözünmüş olabilir', 'Uyandırma riskli; çoğu durumda hücreyi değiştir'],
          ['0 V', 'İç kısa devre ya da tamamen ölü', 'Değiştir, kesinlikle şarj etme'],
        ] } },
        { fig: figCurve(), caption: 'Li-ion hücrenin boşalma eğrisi (yaklaşık, düşük akımda). Gerilim 4,2 V’tan hızla 3,9 V’a iner, uzun bir 3,7 V platosu sürer, sonra 3,3 V’tan sonra dik düşer. Yaşlı hücrede eğri hem aşağı kayar (iç direnç) hem de sola kısalır (kapasite kaybı).' },
        { p: 'Eğriden çıkacak dersler: **gerilime bakarak şarj durumunu tahmin etmek orta bölgede zordur** (3,6 ile 3,8 V arası kapasitenin yarısını kapsar) ve **3,3 V’tan sonraki bölgede hücre çok hızlı düşer**. Bu yüzden zayıf bir hücre, kapasitesini erken bitirip grubun gerilimini aniden 2,5 V’a çeker ve BMS’yi kestirir. Kullanıcı bunu "pil %30 gösteriyordu, birden kapandı" diye anlatır.' },
        { h: 'Bozulma mekanizmaları' },
        { list: [
          '**Takvim yaşlanması:** hücre kullanılmasa da yaşlanır. Hız; sıcaklık ve şarj seviyesiyle artar. 40 °C’de %100 dolu bekleyen hücre, 20 °C’de %50 dolu bekleyenden birkaç kat hızlı kapasite kaybeder. Laptopların fişte sürekli dolu durması bu yüzden kötüdür.',
          '**Çevrim yaşlanması:** her tam şarj-deşarj, anot yüzeyindeki SEI (katı elektrolit arayüz) tabakasını kalınlaştırır, aktif lityumu tüketir. Tipik 18650 için 300–1000 tam çevrimde kapasite %80’e iner. Yüksek akım ve derin deşarj bu sayıyı düşürür.',
          '**İç direnç artışı:** yaşlandıkça hücrenin iç direnci yükselir. Yeni bir yüksek akım hücresinde 15–30 mΩ olan değer, yorgun hücrede 100–200 mΩ’a çıkar. Aynı akımda daha çok gerilim düşer, daha çok ısınır; matkap yükte kesilir.',
          '**Aşırı deşarj:** hücre 2,0 V’un altında uzun süre kalırsa anot akım toplayıcısındaki bakır çözünür; tekrar şarj edilince bu bakır dendrit (iğne) olarak çökelip ayırıcıyı delebilir. Bu, sonradan ortaya çıkan iç kısa devrenin klasik yoludur.',
          '**Aşırı şarj ve soğukta şarj:** 4,2 V’u aşmak veya 0 °C altında şarj etmek anoda metalik lityum kaplar (plating). Hem kapasite gider hem de iç kısa devre riski artar.',
          '**Isı:** 60 °C üstü elektrolit ayrışmasını hızlandırır, gaz çıkar; pouch hücre şişer, silindirik hücrede basınç emniyeti (CID) açılır ve hücre kalıcı olarak 0 V gösterir.',
          '**Mekanik:** düşme, titreşim (bisiklet, scooter) nikel şeritleri koparır ya da punta kaynak noktasını çatlatır. Bir paralel hücre devreden çıkar, grup kapasitesi yarıya düşer.',
          '**Nem ve kir:** BMS kartı üzerindeki korozyon denge (balans) hattını bozar, sahte gerilim ölçtürür veya hücreyi sürekli boşaltır.',
          '**Üretim farkı:** aynı paketteki hücrelerin kapasite ve iç direnci başta bile biraz farklıdır. Zayıf olan her çevrimde biraz daha derin boşalır, daha çabuk yaşlanır ve fark büyür: dengesizlik kendini besleyen bir süreçtir.',
        ] },
        { h: 'Seri ve paralel: paketin mantığı' },
        { p: 'Paketin adı hücrelerin nasıl bağlandığını söyler: **3S2P**, üç seri grup, her grupta iki paralel hücre demektir. Seri bağlantı gerilimi toplar (3 × 3,7 = 11,1 V nominal, 3 × 4,2 = 12,6 V dolu), paralel bağlantı kapasiteyi ve akım verebilme yeteneğini toplar (2 × 3000 mAh = 6000 mAh). Paralel hücreler birbirine kalın şeritle bağlı olduğu için **her zaman aynı gerilimdedir**; bu yüzden ölçerken paralel hücreleri tek tek değil, **grup** olarak ölçersin. Seri gruplar ise birbirinden bağımsız dolar ve boşalır; aradaki farka **dengesizlik (imbalance)** denir.' },
        { fig: figPack(), caption: '3S2P paket, BMS ve denge (balans) uçları. Grup 3’ün gerilimi kesim sınırının altında; paket toplamı yine de "biraz düşük" görünür. Bu yüzden yalnız P+/P− toplamına bakmak yanıltır.' },
        { h: 'BMS ne yapar, neden kilitlenir?' },
        { p: 'BMS (Battery Management System) ya da basit hâliyle **koruma kartı**, her seri grubun gerilimini denge uçlarından izler ve negatif hatta seri bağlı iki MOSFET ile paketi keser. Tipik koruma eşikleri: aşırı şarj 4,25–4,30 V/grup, aşırı deşarj 2,5–2,8 V/grup, aşırı akım (ör. 15–40 A), kısa devre (mikrosaniyelerde), sıcaklık (NTC ile 60 °C civarı). Tek hücreli cihazlarda bu iş DW01 benzeri bir koruma entegresi ve çift MOSFET (8205 tipi) ile yapılır; şarj kısmını TP4056 tipi bir şarj entegresi üstlenir.' },
        { p: 'Aşırı deşarj korumasına geçen BMS çıkışı (P+/P−) **0 V veya çok düşük** gösterir. Çoğu BMS, şarj cihazı bağlanınca tekrar açılır; ama bazıları ancak grup gerilimleri belli bir eşiğin (ör. 3,0 V) üstüne çıkınca kendini serbest bırakır. Şarj cihazı da çıkışta gerilim göremediği için "pil yok/bozuk" sanıp şarjı başlatmaz. İşte "pil sağlam ama hiç şarj olmuyor" şikâyetinin büyük kısmı bu kısır döngüdür.' },
        { h: 'Zincirleme arızalar: kök neden' },
        { list: [
          '**Ölü grup → aşırı deşarj kilidi:** bir grubun kapasitesi düştüğünde cihaz her seferinde o grup yüzünden kesilir. Kullanıcı "batarya bitiyor" der; aslında üç gruptan biri bitiyor.',
          '**Bozuk denge hattı → aşırı şarj:** denge teli kopar ya da BMS’nin o kanalı bozulursa BMS o grubu göremez; grup 4,2 V’u aşabilir. Bu tehlikeli bir arızadır, yalnız hücre değiştirmek çözmez.',
          '**Kısa devre MOSFET’li BMS:** BMS MOSFET’i kısa devre olursa koruma kalmaz; kullanıcı fark etmez ama bir sonraki derin deşarj hücreleri öldürür. Hücre değiştirdiysen BMS’nin gerçekten kestiğini de test et.',
          '**Uyumsuz şarj cihazı:** yanlış gerilimli adaptör (ör. 3S paket için 14 V) BMS’yi sürekli korumaya sokar veya BMS bozuksa hücreleri aşırı şarj eder.',
          '**Cihazın kendisi:** sızıntı akımı yüksek bir cihaz (sürekli uyanık kalan bir kontrol kartı, kısa devre bir kondansatör) paketi rafta boşaltır. Yeni paket takıp gönderirsen birkaç hafta sonra aynı şikâyetle geri gelir. Kapalı cihazın paketten çektiği akımı ölç: tipik değer mikroamper mertebesindedir, miliamper değil.',
        ] },
      ],
    },
    // ------------------------------------------------------------ 3
    {
      id: 'hazirlik',
      title: 'Aletler, malzeme ve güvenlik',
      blocks: [
        { table: { head: ['Alet / malzeme', 'Ne için', 'Not'], rows: [
          ['Dijital multimetre (0,01 V çözünürlük)', 'Grup ve hücre gerilimleri, sızıntı akımı', 'Prob uçlarına makaron geçir; yalnız uç kısmı açık kalsın'],
          ['Ayarlı güç kaynağı (akım sınırlı, CV/CC)', 'Uyandırma şarjı, BMS testi', 'Akım sınırını önce kısa devre ederek ayarla'],
          ['Li-ion şarj/analiz cihazı', 'Kapasite (mAh) ve iç direnç ölçümü', 'Tek hücre test eder; 4 telli (Kelvin) ölçüm yapanı tercih et'],
          ['Elektronik yük veya güç direnci (2 Ω / 10 W)', 'İç direnç ve kapasite testi', 'Direnç ısınır; ısıya dayanıklı zemine koy'],
          ['Punta kaynak makinesi + 0,15 mm saf nikel şerit', 'Hücre bağlantısı', 'Nikel kaplı çelik şerit değil, saf nikel'],
          ['Plastik levye, seramik veya plastik uçlu cımbız', 'Paketi açma, şerit ayırma', 'Metal tornavida ile kurcalama: kısa devre'],
          ['Kapton bant, balık kâğıdı (izolasyon halkası)', 'Hücre artı ucunu yalıtma', 'Yeni halkayı her hücreye tak'],
          ['Isıyla daralan PVC kılıf', 'Paketi yeniden sarma', 'Kılıfı yırtılmış hücreyi yeniden kılıfla'],
          ['Metal tepsi, kum kovası, yangın battaniyesi', 'Acil durum', 'Masanın yanında hazır dursun'],
          ['Koruyucu gözlük, yanmaz eldiven', 'Kıvılcım, sıçrama', 'Yüzük, saat, bilezik çıkar'],
        ] } },
        { h: 'İşe başlamadan güvenlik adımları' },
        { steps: [
          'Cihazı kapat, şarj aletini ayır. Paketi cihazdan çıkar ve **metal olmayan, yanmaz bir zemine** (seramik karo, metal tepsi) koy.',
          'Yüzük, saat, metal bileklik çıkar. 18650 hücresi kısa devrede 20–40 A verebilir: bir yüzüğü saniyeler içinde kızartır.',
          'Paketin toplam gerilimini P+/P− uçlarından ölç ve not al. Etiketteki nominal gerilimle karşılaştır (ör. 10,8 V / 11,1 V → 3S).',
          'Kasayı açarken levyeyi hücrelere doğru değil, kasa dikişine doğru zorla. Kasanın içinde gizli bir şeridi kesmemek için önce kenardan bak.',
          'Açıktaki her nikel şeridi canlı say. Paket içinde iki ucu aynı anda temas eden metal alet = kısa devre. Çıplak uçların üzerine kapton bant yapıştırarak çalış.',
          'Sökerken **ilk olarak ana negatif (B−) bağlantısını** ayır, takarken **ana negatifi en son** bağla. Böylece ara adımlarda devre tamamlanmaz ve yanlışlıkla değen bir alet büyük akım çekemez.',
          'Hücreler 45 °C’nin üstünde ısınıyorsa, koku varsa, tıslama duyuyorsan işi bırak, paketi metal kovaya al, dışarı çıkar.',
          'Lehim dumanı ve punta kaynak sırasında çıkan kıvılcım için havalandırma ve gözlük kullan.',
        ] },
        { box: 'warn', title: 'Hücreye doğrudan lehim yapma', text: 'Havya ile 18650 hücrenin ucuna lehim yapmak, ucu birkaç saniyede 200 °C’nin üstüne çıkarır. Isı hücrenin içine, ayırıcıya ve tepe kapağının altındaki basınç emniyetine (CID) ve PTC elemanına ulaşır. Sonuç; kapasite kaybı, sızdırmazlık contasının zarar görmesi ve en kötüsü gizli bir iç hasar. Doğru yöntem **punta kaynak** ile nikel şerit tutturmaktır: birkaç milisaniyelik akım darbesi ısıyı yalnız temas noktasında üretir. Punta makinen yoksa hazır lehim tırnaklı (tab’lı) hücre al ve lehimi tırnağın ucuna yap.' },
        { box: 'note', title: 'Hücre seçerken', text: 'Değiştireceğin hücre; **aynı kimya** (ör. NMC/INR), **aynı boyut** (18650, 21700), **eşit veya daha yüksek sürekli akım sınıfı** ve **paketteki diğer hücrelerle aynı şarj seviyesinde** olmalı. "9900 mAh" yazan 18650 yoktur; gerçekçi en yüksek değer 3500–3600 mAh civarıdır. Abartılı kapasite yazan, hafif ve ucuz hücreler genellikle geri kazanılmış ya da sahte hücrelerdir.' },
      ],
    },
    // ------------------------------------------------------------ 4
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        { p: 'Teşhisin amacı üç soruya cevap bulmaktır: **Hücreler mi bozuk, BMS mi kilitli/bozuk, yoksa cihaz mı paketi boşaltıyor?** Ölçüm sırası her zaman güvenli olandan riskli olana, toplamdan parçaya doğru gider.' },
        { h: 'Ölçüm sırası' },
        { steps: [
          '**P+/P− (çıkış) gerilimi:** multimetre DC V kipinde, kırmızı prob P+, siyah prob P−. 3S paket için beklenen 9,0–12,6 V. 0 V veya birkaç volt görüyorsan BMS kesmiş olabilir; bu, hücrelerin ölü olduğu anlamına gelmez.',
          '**B+/B− (hücre tarafı) gerilimi:** paketi aç, BMS’nin hücre tarafındaki B+ ve B− pedlerini ölç. P− ile B− arasında gerilim varsa BMS çıkışı kapalıdır (MOSFET’ler kesimde).',
          '**Grup gerilimleri:** siyah probu B−’de tut, kırmızıyla sırayla B1, B2, B+ denge uçlarına değ; ardışık farklar her grubun gerilimidir. Ya da doğrudan her grubun iki ucunu ölç. Sağlam pakette gruplar arası fark 0,05 V’tan azdır; 0,1 V üstü dikkat, 0,3 V üstü belirgin dengesizlik.',
          '**Kendiliğinden boşalma testi:** ölçümleri not al, paketi 24–72 saat beklet, tekrar ölç. Sağlam grup birkaç milivolttan fazla düşmez. Bir grup diğerlerinden 50 mV’tan fazla düştüyse o grupta iç sızıntılı (mikro kısa devreli) hücre vardır.',
          '**Paralel hücreleri ayırarak ölç:** şüpheli grubun şeridini kes ya da tek hücreyi çıkar; tek tek ölç. Paralel hücrelerden biri 0 V ise diğerini de aşağı çekiyordur.',
          '**İç direnç:** hücre şarj/analiz cihazıyla (AC 1 kHz yöntemi) ya da aşağıdaki yük adımı yöntemiyle ölç. Değerleri karşılaştırmak için hücreler aynı şarj seviyesinde olmalı (ör. 3,9–4,1 V).',
          '**Kapasite:** şüpheli hücreyi 4,2 V’a doldur, sabit akımla (0,5 A) 3,0 V’a kadar boşalt, mAh ölç. Etiket değerinin %70’inin altı yorgun sayılır.',
          '**BMS testi:** sağlam hücrelerle BMS’nin P+/P− çıkışında B+/B− ile aynı gerilim görmelisin. Akım sınırlı kaynaktan yük çekip aşırı akım kesmesini, bir grubu ayarlı kaynakla taklit ederek eşikleri denetleyebilirsin (ileri düzey).',
          '**Cihazın bekleme akımı:** multimetreyi mA/µA kipine al, paket ile cihaz arasına seri bağla, cihaz kapalıyken akımı oku. Birkaç on µA normal; birkaç mA, paketi haftalar içinde boşaltır.',
        ] },
        { h: 'Beklenen ↔ arızalı değerler' },
        { table: { head: ['Ölçüm', 'Sağlam', 'Şüpheli', 'Arızalı'], rows: [
          ['Tek hücre / grup gerilimi (dinlenmiş)', '3,0–4,2 V', '2,5–3,0 V', '< 2,5 V; < 1,5 V derin; 0 V ölü'],
          ['Gruplar arası fark (3S–13S)', '< 0,05 V', '0,05–0,3 V', '> 0,3 V'],
          ['24 saatte kendiliğinden düşüş', '< 0,01 V', '0,01–0,05 V', '> 0,05 V (iç sızıntı)'],
          ['İç direnç, 18650 yüksek akım (AC 1 kHz)', '12–30 mΩ', '30–60 mΩ', '> 80 mΩ'],
          ['İç direnç, 18650 enerji tipi (AC 1 kHz)', '30–60 mΩ', '60–120 mΩ', '> 150 mΩ'],
          ['Kapasite / etiket', '> %85', '%70–85', '< %70'],
          ['P+/P− ↔ B+/B− farkı', '≈ 0 V', '—', 'Eşit değil: BMS kesik/bozuk'],
          ['Kapalı cihazın çektiği akım', '< 100 µA', '0,1–1 mA', '> 1 mA'],
        ] } },
        { box: 'tip', title: 'DC yük adımı ile AC ölçümü aynı değildir', text: 'Analiz cihazlarının 1 kHz AC yöntemi yalnız ohmik kısmı ölçer; yük adımı (DC) yöntemi ise birkaç saniyelik yükte kimyasal (polarizasyon) payı da ekler ve genellikle 1,5–2 kat büyük çıkar. Karşılaştırmayı hep aynı yöntemle, aynı şarj seviyesinde ve oda sıcaklığında yap.' },
        { h: 'İç direnci yük adımıyla ölçmek' },
        { fig: figIR(), caption: 'Yük adımı yöntemi: hücre boşta iken (S açık) gerilimi oku, ardından bilinen yük direncini birkaç saniye bağla ve hücre ucundaki gerilimi oku. Voltmetre yük kablosunun değil hücrenin ucuna değmeli; yoksa kablo direncini de ölçersin.' },
        { formula: 'R<sub>iç</sub> = (V<sub>boşta</sub> − V<sub>yük</sub>) / I,  I = V<sub>yük</sub> / R<sub>yük</sub>', where: 'V boşta: yük yokken hücre gerilimi (V); V yük: yük bağlıyken hücre uçlarındaki gerilim (V); R yük: bağlanan direnç (Ω); I: çekilen akım (A).' },
        { example: { title: 'Matkap paketinde zayıf hücre', q: `Matkap yükte kesiliyor. Şüpheli hücre boşta ${fmt(IR_VOC, 2)} V gösteriyor; ${fmt(IR_RL, 1)} Ω yük bağlayınca hücre ucunda ${fmt(IR_VL, 2)} V okunuyor. İç direnç nedir, bu hücre matkapta iş görür mü?`, given: [`V boşta = ${fmt(IR_VOC, 2)} V`, `V yük = ${fmt(IR_VL, 2)} V`, `R yük = ${fmt(IR_RL, 1)} Ω`], steps: [
          `Akım: I = V yük / R yük = ${fmt(IR_VL, 2)} / ${fmt(IR_RL, 1)} = ${fmt(IR_I, 2)} A.`,
          `İç direnç: R iç = (${fmt(IR_VOC, 2)} − ${fmt(IR_VL, 2)}) / ${fmt(IR_I, 2)} = ${fmt(IR_R, 0)} mΩ.`,
          `Matkap 20 A çektiğinde hücrede düşen gerilim: 20 × ${fmt(IR_R / 1000, 3)} ≈ ${fmt(20 * IR_R / 1000, 1)} V. Hücre ucu ${fmt(IR_VOC, 2)} − ${fmt(20 * IR_R / 1000, 1)} ≈ ${fmt(IR_VOC - 20 * IR_R / 1000, 1)} V’a çöker; BMS 2,5–2,8 V eşiğine çok yakın.`,
          `Bu ölçümde hücrede ısıya giden güç: P = I² · R = ${fmt(IR_I, 2)}² × ${fmt(IR_R / 1000, 3)} ≈ ${fmt(IR_PLOSS, 2)} W; 20 A’de ise ${fmt(400 * IR_R / 1000, 0)} W. Hücre hızla ısınır.`,
        ], result: `R iç ≈ ${fmt(IR_R, 0)} mΩ (DC yöntemi). Yüksek akımlı bir alet için fazla: bu grup yükte kesime neden olan zayıf halka. Gruptaki hücreleri aynı tip, düşük dirençli yenileriyle değiştir.` } },
        { calc: { title: 'İç direnç ve yük altında gerilim', inputs: [
          { k: 'voc', label: 'Boşta gerilim', v: 4.05, unit: 'V' },
          { k: 'vl', label: 'Yükte gerilim', v: 3.86, unit: 'V' },
          { k: 'rl', label: 'Yük direnci', v: 2, unit: 'Ω' },
          { k: 'ia', label: 'Cihazın çektiği akım', v: 15, unit: 'A' },
        ], out: (v) => {
          const { voc, vl, rl, ia } = v;
          if (!(voc > 0 && vl > 0 && rl > 0 && ia >= 0)) return 'Gerilimler, yük direnci ve akım pozitif olmalı.';
          if (vl >= voc) return 'Yükteki gerilim boştaki gerilimden küçük olmalı; ölçümü tekrar et (voltmetre hücre ucunda mı?).';
          if (voc > 4.4) return 'Tek hücre için 4,4 V üstü gerçekçi değil: paket toplamını değil tek hücre/grubu gir.';
          const i = vl / rl;
          const r = (voc - vl) / i;
          const vdrop = voc - ia * r;
          const rm = r * 1000;
          const verdict = rm < 40 ? 'iyi (yüksek akıma uygun)' : rm < 80 ? 'orta (düşük akımlı cihaz için yeterli)' : rm < 150 ? 'yorgun (yüksek akımda kesme yapar)' : 'çok yüksek: değiştir';
          return `Akım ${fmt(i, 2)} A, iç direnç ≈ ${fmt(rm, 0)} mΩ → ${verdict}. ${fmt(ia, 0)} A yükte hücre ucu ≈ ${fmt(Math.max(vdrop, 0), 2)} V${vdrop < 2.8 ? ' (BMS kesim eşiğinin altında: cihaz kapanır)' : ''}, hücrede ısı ≈ ${fmt(ia * ia * r, 1)} W.`;
        } } },
        { h: 'Karar ağacı' },
        { fig: figTree(), caption: 'Batarya teşhis karar ağacı: önce fiziksel hasar, sonra grup gerilimleri, sonra iç direnç ve kendiliğinden boşalma. Kırmızı kutular "tamir yok, güvenli imha" ya da "değiştir" sonuçlarıdır.' },
        { example: { title: '3S2P laptop paketi: toplam neden yanıltır?', q: `Laptop prizden çekilince kapanıyor. P+/P− arası ${fmt(PACK_V, 2)} V. Grupları ölçünce G1 = ${fmt(G[0], 2)} V, G2 = ${fmt(G[1], 2)} V, G3 = ${fmt(G[2], 2)} V çıkıyor. Ne düşünürsün?`, given: [`3S paket: dolu ${fmt(PACK_FULL, 1)} V, nominal ${fmt(PACK_NOM, 1)} V, kesim ≈ ${fmt(PACK_CUT, 1)} V`, `Grup gerilimleri: ${G.map((g) => fmt(g, 2)).join(' / ')} V`], steps: [
          `Toplam ${fmt(PACK_V, 2)} V, 3S paket için "neredeyse boş ama normal" görünür (${fmt(PACK_CUT, 1)} V kesime yakın).`,
          `Gruplara bakınca G1 ve G2 neredeyse dolu (≈ 4,1 V), G3 ise ${fmt(G[2], 2)} V: 2,5 V sınırının altında. Fark ${fmt(G[0] - G[2], 2)} V.`,
          `Cihaz G3 yüzünden her seferinde kesiliyor; G1 ve G2’deki enerjinin büyük kısmı kullanılamıyor. Prizden çekince yük G3’e binip BMS anında kesiyor.`,
          `Kök neden aranır: G3’teki iki hücreden biri iç sızıntılı mı (24 saat testi), şerit mi kopuk (tek hücre devrede kalmış), denge hattı mı bozuk? Hücreleri ayırıp tek tek ölç.`,
        ], result: 'Arıza bir gruptadır, paketin tamamında değil. Yine de laptop paketlerinde yaşlanma eşit ilerler; tek grubu değiştirmek kısa ömürlü olur. Ekonomik ve güvenli olan, bütün hücreleri aynı parti yeni hücrelerle değiştirmek ya da paketi komple yenilemektir.' } },
        { h: 'NiMH ve kurşun asit kısaca' },
        { table: { head: ['Kimya', 'Hücre/blok gerilimi', 'Dolu / boş', 'Tipik arıza ve kontrol'], rows: [
          ['NiMH (AA, AAA, alet paketleri)', '1,2 V nominal', '≈ 1,40–1,45 V / 1,0 V', 'Hücre ters kutuplanması (derin deşarjda tek hücre eksiye geçer), kristalleşme, kendiliğinden boşalma. Tek tek ölç; 0 V hücre çoğu zaman ölüdür.'],
          ['Kurşun asit 12 V (VRLA/AGM, otomobil)', '2,1 V/hücre × 6', `≈ ${fmt(PB_FULL, 1)} V / ≈ ${fmt(PB_EMPTY, 1)} V (dinlenmiş)`, 'Sülfatlaşma, kuruma (VRLA), plaka kısa devresi. Dinlenmiş gerilim + yük testi; 12,7 V gösterip yükte 10 V altına düşen akü bitmiştir.'],
          ['Li-ion / Li-po', '3,6–3,7 V', '4,2 V / 3,0 V', 'Bu anlatımın konusu: iç direnç, dengesizlik, BMS, şişme.'],
          ['LiFePO4', '3,2 V', '3,6 V / 2,5 V', 'Çok düz eğri: gerilimden şarj durumu tahmini zordur; BMS eşikleri farklıdır, Li-ion BMS kullanma.'],
        ] } },
      ],
    },
    // ------------------------------------------------------------ 5
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        { h: '1) BMS kilidinden uyandırma (akım sınırlı ön şarj)' },
        { p: 'Hücreler fiziksel olarak sağlam, gerilim **1,5 V ile 2,5 V arasında** ve paket uzun süredir boşta beklemiş ise uyandırma denenebilir. Amaç, hücreye çok küçük bir akım vererek gerilimi 3,0 V’un üstüne yavaşça çıkarmak ve BMS’nin kendini serbest bırakmasını sağlamaktır. Akıllı şarj cihazları bunu kendileri "ön şarj (precharge)" olarak yapar; senin elle yaptığın iş de aynıdır, sadece kontrol sende olur.' },
        { box: 'warn', title: 'Uyandırma bir kurtarma değil, bir denemedir', text: '1,5 V altına inmiş, 0 V olan, şişmiş, ısınan ya da birkaç aydan uzun süre 2 V altında beklemiş hücreleri uyandırma. Bu hücrelerde çözünmüş bakır iç kısa devreye dönüşebilir ve şarj sırasında ya da günler sonra ısıl kaçak başlar. Uyandırmayı **gözünün önünde**, yanmaz zeminde, yanında kum kovasıyla yap; hücreyi asla gece şarjda bırakma. Emin değilsen hücreyi değiştir: bir 18650’nin fiyatı bir yangının yanında hiçtir.' },
        { steps: [
          'Ayarlı güç kaynağını yük bağlamadan **4,20 V** gerilime ayarla. Çıkışı kısa devre ederek akım sınırını kapasitenin %5’i civarına (3000 mAh hücre için ' + fmt(WAKE_I, 0) + ' mA, en fazla 0,1C) ayarla.',
          'Kaynağı **kapalıyken** hücreye (ya da tek grubun iki ucuna) doğru kutupla bağla: kırmızı + uca, siyah − uca. Paket içinde çalışıyorsan doğrudan o grubun uçlarına bağla, P+/P− üzerinden değil.',
          'Kaynağı aç. Gerilim birkaç saniye içinde 2,0 V’a, birkaç dakikada 2,8–3,0 V’a çıkmalı. Akım sınırda (CC) kalmalı.',
          'Her 5 dakikada bir hücreye dokun ya da termometreyle ölç. **Isınma varsa** (oda sıcaklığının 5 °C üstü bile) bırak: iç kısa devre vardır.',
          'Gerilim 3,0–3,2 V’a ulaşınca kaynağı kapat, 30 dakika beklet ve tekrar ölç. Hızla 2,x V’a geri düşüyorsa hücre sızıntılıdır: değiştir.',
          'Gerilim yerinde duruyorsa normal şarja geçebilirsin: paketi BMS üzerinden kendi şarj cihazıyla doldur. BMS bu noktada serbest bırakmış olmalı.',
          'Uyandırılan paketi en az 24–72 saat gözlem altında tut ve grup gerilimlerini tekrar ölç. Kapasite testi yap; %70’in altındaysa hücreyi değiştirmek yine en doğrusudur.',
        ] },
        { p: `Ayarlı kaynağın yoksa, 4,2 V’luk bir kaynaktan seri direnç ile de akımı sınırlayabilirsin. Örneğin 1,5 V’taki hücreye ${fmt(WAKE_I, 0)} mA vermek için gereken direnç kabaca (4,2 − 1,5) / ${fmt(WAKE_I / 1000, 2)} ≈ ${fmt(WAKE_R, 0)} Ω olur ve üzerinde en fazla ${fmt(WAKE_P, 2)} W harcanır (1 W direnç yeterli). Akım, hücre gerilimi yükseldikçe kendiliğinden azalır. Yine de bu yöntemde gerilim sınırı yoktur; kaynağın kendisi 4,2 V’u aşmamalı ve hücre başından ayrılmamalısın.` },
        { h: '2) Bozuk hücreyi / grubu değiştirme' },
        { steps: [
          'Paketin fotoğrafını çek: hücre yönleri, şerit sırası, denge tellerinin hangi gruba gittiği, NTC’nin yeri. Montajda bu fotoğraf seni yanlış bağlantıdan kurtarır.',
          'Bütün grupları ölç ve kâğıda yaz. **Önce BMS’nin denge konnektörünü çıkar** (varsa), sonra ana B− bağlantısını kes. Böylece BMS hatalı bir ara durumda gerilim görmez.',
          'Şüpheli grubun nikel şeritlerini yan keski ile kes ya da punta noktalarından kıvırarak ayır. Hücre gövdesini asla bıçakla, tornavidayla kanırtma: kılıf yırtılırsa gövde (negatif) açığa çıkar.',
          'Yeni hücreleri seç: aynı kimya ve boyut, aynı veya daha yüksek akım sınıfı, mümkünse aynı parti. **Yeni hücrelerin gerilimini paketteki diğer gruplara 0,02–0,05 V yakınlığa getir** (ayarlı kaynakla şarj veya küçük dirençle deşarj). Aksi hâlde paralel bağlandığı anda büyük denkleşme akımı akar.',
          'Paralel hücreleri önce kendi aralarında, sonra gruba bağla. Her bağlantı için **saf nikel şeritle punta kaynak** yap: hücre başına en az iki, tercihen dört kaynak noktası. Kaynağı çekerek kontrol et; nokta kopmamalı, hücrenin ucunda yanık çukur olmamalı.',
          'Artı uçlara yeni balık kâğıdı (izolasyon halkası) yapıştır. Bu halka, kılıfın kenarında açıkta kalan negatif gövdeyle şeridin temasını önler.',
          'Denge tellerini fotoğraftaki sıraya göre lehimle: lehimi **şeride**, hücreden uzak bir noktaya yap; şerit hücreye kaynakla bağlı olduğu için ısı hücreye geçmez. Teli sabitlemek için sıcak tutkal veya kapton kullan.',
          'Ana B− bağlantısını **en son** yap. Ardından denge konnektörünü tak. Bazı BMS’ler konnektör sırası yanlışsa bozulur: konnektörü takmadan önce pin pin gerilimleri ölç (B−’den itibaren 0, ~3,7, ~7,4, ~11,1 V gibi artmalı).',
          'Paketi kapton ve balık kâğıdıyla yalıt, kenarlara köpük/ped koy, ısıyla daralan kılıfla sar. Kasaya titreşim yapmayacak şekilde yerleştir.',
        ] },
        { h: '3) BMS değiştirme' },
        { p: 'Hücreler sağlam, P+/P− arasında hiç gerilim yok ve uyandırma şarjı BMS’yi açmıyorsa ya da BMS MOSFET’leri kısa devre ise (P− ile B− arası diyot kipinde 0,00 V ve bip), BMS bozuktur. Yeni BMS; **aynı seri sayısı** (3S, 4S...), **aynı kimya** (Li-ion 4,2 V; LiFePO4 3,65 V), **sürekli akım ≥ cihazın akımı** (matkap için 20–30 A, süpürge için 15–20 A), varsa **NTC ve dengeleme** özelliğine göre seçilir. Sökmeden önce B−, B1, B2... uçlarını işaretle; takarken yine önce B−, en son denge konnektörü veya üretici ne diyorsa o sırayla bağla.' },
        { box: 'mistake', title: 'Paralel bağlamadan önce gerilimi eşitlememek', text: 'Dolu (4,2 V) bir hücreyi boş (3,0 V) bir hücreye paralel bağladığında, iki hücrenin toplam iç direnci yalnız 40–60 mΩ olduğu için aralarında anlık olarak 20 A’i aşan akım akar. Şerit kıvılcım çıkarır, kaynak noktası erir, hücreler ısınır. Her zaman önce gerilimleri eşitle, sonra bağla.' },
        { h: 'Şişmiş pouch hücre' },
        { p: 'Telefon, tablet ve laptoplardaki cep tipi hücre şiştiyse tamir edilmez. Cihazı **şarja takma**, kasayı kanırtma. Cihaz açılabiliyorsa hücreyi plastik levye ve izopropil alkolle yapıştırıcısını yumuşatarak, **bükmeden** çıkar; hücreyi delmemek için metal alet kullanma. Çıkan hücrenin uçlarını bantla, metal bir kaba koy ve atık pil toplama noktasına teslim et. Yerine aynı gerilim (3,8 V/4,35 V yüksek gerilim tipi de olabilir), aynı boyut ve kapasitede, koruma kartıyla birlikte gelen yeni hücre tak.' },
      ],
    },
    // ------------------------------------------------------------ 6
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        { steps: [
          '**Grup gerilimlerini yeniden ölç:** hepsi birbirine 0,05 V’tan yakın olmalı. Toplam B+/B− ile P+/P− aynı göstermeli (BMS açık).',
          '**İlk şarjı akım sınırlı yap:** paketi orijinal şarj cihazı yerine önce ayarlı kaynaktan paket gerilimine (3S için 12,6 V) ayarlı, akımı 0,2–0,5 A sınırlı besle. 10–15 dakika boyunca akım düzgün akmalı, hiçbir hücre ısınmamalı.',
          '**Orijinal şarj cihazıyla tam doldur:** sonunda her grup 4,15–4,20 V olmalı. 4,25 V’u geçen grup varsa BMS’nin o kanalı veya denge teli sorunlu demektir: şarjı kes.',
          '**Dinlenme ve sızıntı testi:** dolu paketi 24 saat beklet, grupları tekrar ölç. Düşüş 10 mV’u geçmemeli.',
          '**Yük testi:** paketi cihazına tak ve gerçek yükte çalıştır (matkapla vida sık, süpürgeyi en yüksek kademede kullan). Çalışırken grup gerilimlerini izleyebiliyorsan izle; hiçbir grup diğerlerinden 0,1 V’tan fazla düşmemeli.',
          '**Isınma kontrolü:** 5–10 dakikalık yükten sonra paketin her yerine dokun; hücreler eşit ılık olmalı. Tek noktada sıcaklık: zayıf kaynak noktası, ince şerit ya da zayıf hücre.',
          '**Kapasite doğrulaması:** mümkünse paketi sabit akımla kesime kadar boşaltarak gerçek kapasiteyi ölç ve müşteriye yaz.',
          '**BMS koruma kontrolü:** paket çıkışına kısa süreli aşırı yük (ör. çok küçük direnç yerine elektronik yükle akım basamağı) uygulayarak BMS’nin kestiğini ve yük kalkınca (ya da şarj bağlanınca) yeniden açtığını gör.',
        ] },
        { example: { title: 'Kapasite testinden sağlık durumu', q: `Yeniden kurduğun paketten çıkardığın eski bir hücreyi kontrol için test ediyorsun: 4,2 V’tan 3,0 V’a ${CAP_I} mA sabit akımla ${Math.floor(CAP_TMIN / 60)} saat ${CAP_TMIN % 60} dakikada boşalıyor. Etiket kapasitesi ${CAP_RATED} mAh. Hücrenin sağlık durumu (SoH) nedir?`, given: [`I = ${CAP_I} mA`, `t = ${CAP_TMIN} dk`, `Etiket = ${CAP_RATED} mAh`], steps: [
          `Kapasite = I × t = ${CAP_I} mA × ${CAP_TMIN} / 60 sa = ${fmt(CAP_MAH, 0)} mAh.`,
          `SoH = ${fmt(CAP_MAH, 0)} / ${CAP_RATED} × 100 = %${fmt(CAP_SOH, 0)}.`,
          `Enerji olarak: ${fmt(CAP_MAH / 1000, 2)} Ah × 3,6 V ≈ ${fmt(CAP_WH, 1)} Wh.`,
        ], result: `Yaklaşık ${fmt(CAP_MAH, 0)} mAh, yani %${fmt(CAP_SOH, 0)}. %70 sınırının biraz üstünde: düşük akımlı bir el fenerinde iş görür ama yeni hücrelerle aynı pakete konmaz.` } },
        { calc: { title: 'Kapasite testi ve çalışma süresi', inputs: [
          { k: 'i', label: 'Deşarj akımı', v: 500, unit: 'mA' },
          { k: 't', label: 'Kesime kadar süre', v: 264, unit: 'dk' },
          { k: 'rated', label: 'Etiket kapasitesi', v: 3000, unit: 'mAh' },
          { k: 'p', label: 'Paralel hücre sayısı (P)', v: 1, unit: 'adet' },
        ], out: (v) => {
          const { i, t, rated, p } = v;
          if (!(i > 0 && t > 0 && rated > 0 && p >= 1)) return 'Akım, süre ve etiket kapasitesi pozitif, paralel sayısı en az 1 olmalı.';
          const mah = (i * t) / 60;
          const per = mah / Math.round(p);
          const soh = (per / rated) * 100;
          const verdict = soh >= 85 ? 'sağlıklı' : soh >= 70 ? 'yorgun ama kullanılabilir' : 'değiştirilmeli';
          if (soh > 115) return `Ölçülen ${fmt(mah, 0)} mAh, etiket değerinin çok üstünde: akım, süre veya paralel sayısını kontrol et.`;
          return `Ölçülen kapasite ${fmt(mah, 0)} mAh (hücre başına ${fmt(per, 0)} mAh), SoH ≈ %${fmt(soh, 0)} → ${verdict}. Nominal 3,6 V ile enerji ≈ ${fmt((mah / 1000) * 3.6, 1)} Wh (bir hücre dizisi için).`;
        } } },
        { table: { head: ['Test', 'Kabul ölçütü', 'Ölçüt tutmazsa'], rows: [
          ['Grup farkı (dolu)', '< 0,05 V', 'BMS dengeleme kanalı / zayıf hücre'],
          ['24 saat dinlenme düşüşü', '< 10 mV', 'İç sızıntılı hücre: değiştir'],
          ['Yükte grup farkı', '< 0,1 V', 'Yüksek iç dirençli grup, zayıf kaynak'],
          ['10 dk yükte sıcaklık', 'Hücreler eşit, < 45 °C', 'İnce şerit, zayıf hücre, sıkışık kasa'],
          ['BMS kesme ve geri dönme', 'Keser, şarjla/yük kalkınca açılır', 'BMS bozuk ya da yanlış model'],
        ] } },
      ],
    },
    // ------------------------------------------------------------ 7
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        { box: 'mistake', title: 'Şişmiş pili "bir de şarj edip bakayım"', text: 'Şişme, hücrenin içinde gaz oluştuğunu, yani elektrolitin ayrıştığını gösterir. Şarj etmek bu süreci hızlandırır, hücre yırtılabilir ve tutuşabilir. Şişmiş pil ölçülmez, şarj edilmez, delinmez, sıkıştırılarak "düzeltilmez": güvenli şekilde geri dönüşüme gider.' },
        { box: 'mistake', title: 'Hücreye havyayla lehim', text: 'Kısa sürede yapsan bile hücrenin tepe kapağının altındaki contayı ve emniyet parçalarını ısıtırsın. Punta kaynak ya da tırnaklı hücre kullan; lehim yapacaksan yalnız şeride ve hücreden uzağa.' },
        { box: 'mistake', title: 'Yalnız toplam gerilime bakmak', text: 'Paket toplamı normal olabilir ama bir grup ölüdür. Seri paketlerde her zaman grup gerilimlerini ölç.' },
        { box: 'mistake', title: 'Eski ve yeni hücreleri karıştırmak', text: 'Yeni bir hücre eski hücrelerin arasına konunca kapasite farkı yüzünden eski gruplar daha derin boşalır, dengesizlik hızla geri gelir. Ya bütün hücreleri değiştir ya da benzer iç direnç ve kapasitede (ölçerek eşleştirilmiş) hücre kullan.' },
        { box: 'mistake', title: 'BMS’yi atlamak', text: 'Uyanmıyor diye BMS’yi söküp hücreleri doğrudan cihaza bağlamak, aşırı deşarj, aşırı akım ve aşırı şarj korumasını tamamen kaldırır. Bir sonraki boşalmada hücreler ölür, kısa devrede yangın çıkar. BMS bozuksa uygun yenisini tak.' },
        { box: 'mistake', title: 'Sahte veya geri kazanılmış hücre', text: 'Eski laptop paketlerinden sökülmüş, kılıfı değiştirilmiş hücreler yüksek akımlı alette kısa sürede ısınır. Hücreyi güvenilir satıcıdan, gerçekçi kapasite değerleriyle al ve takmadan önce iç direncini ölç.' },
        { h: 'Tamir mi, değişim mi?' },
        { table: { head: ['Durum', 'Öneri', 'Gerekçe'], rows: [
          ['BMS aşırı deşarj kilidi, hücreler > 2,5 V ve sağlam', 'Tamir (şarjla aç)', 'Hücre hasarı yok denecek kadar az'],
          ['Tek grup 1,5–2,5 V, paket genç (< 2 yıl)', 'Dikkatle uyandır, 72 saat izle', 'Sızıntı yoksa kullanılabilir'],
          ['Tek grup ölü, paket yaşlı', 'Bütün hücreleri değiştir', 'Diğer gruplar da yakında aynı yere gelir'],
          ['Şişme, sızıntı, ısınma, 0 V', 'Hücre değişimi; pouch’ta komple paket', 'Güvenlik'],
          ['BMS bozuk, hücreler sağlam', 'BMS değişimi', 'Ucuz ve hızlı'],
          ['Telefon/laptop pouch paket', 'Orijinal eşdeğeri yeni paket', 'Hücre değişimi atölyede güvenli yapılamaz'],
          ['Kurşun asit akü 3–5 yaşında, yükte çöküyor', 'Yeni akü', 'Sülfatlaşma geri döndürülemez'],
        ] } },
        { h: 'Bakım ve kullanım önerileri' },
        { list: [
          'Uzun süre kullanılmayacak lityum paketi **%40–60 (3,7–3,85 V/hücre)** dolulukta, serin yerde sakla; 3–6 ayda bir kontrol et ve gerekirse bu seviyeye kadar şarj et.',
          'Paketi tamamen bitirip öyle bırakma. Boş paketin içindeki BMS ve cihazın bekleme akımı onu birkaç haftada 2,5 V altına çeker.',
          'Laptopu sürekli fişte kullanıyorsan şarj sınırlama (%80) özelliği varsa aç. Sıcak ortam + %100 dolu bekleme en kötü ikilidir.',
          '0 °C altında lityum pil şarj etme; soğuktan gelen aleti oda sıcaklığına gelmesini bekleyip şarja tak.',
          'Şarjı gözünün önünde, yanmaz zeminde yap; elektrikli bisiklet/scooter paketlerini çıkış yolunu kapatan koridorda şarj etme.',
          'Orijinal veya aynı özellikte (gerilim, akım, kimya) şarj cihazı kullan.',
          'Kurşun asit aküyü boş bırakma; UPS akülerini 3–4 yılda bir test et. NiMH pilleri uzun süre kullanmayacaksan düşük kendiliğinden deşarjlı tip tercih et.',
        ] },
        { box: 'life', title: 'Atık pil', text: 'Lityum, NiMH ve kurşun asit piller evsel çöpe atılmaz. Uçlarını bantla, ayrı bir kutuda biriktir ve atık pil toplama noktasına götür. Çöp kamyonunda ezilen lityum piller, toplama tesislerindeki yangınların başlıca nedenlerinden biridir.' },
      ],
    },
    // ------------------------------------------------------------ 8
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'Li-ion hücrenin dört sayısı: 4,2 V dolu, 3,7 V nominal, 3,0 V pratik kesim, 2,5 V mutlak alt sınır. 1,5 V altı derin deşarjdır.',
          'Seri paketlerde toplam gerilim yanıltır; her grubu ayrı ölç. Gruplar arası 0,05 V’tan fazla fark dengesizlik belirtisidir.',
          'İç direnç; boşta ve bilinen yük altındaki gerilim farkından hesaplanır. Yüksek iç direnç, yükte kesilmenin başlıca nedenidir.',
          'P+/P− 0 V iken B+/B− normal ise BMS kesmiştir; hücreler sağlamsa akım sınırlı şarjla uyandırılabilir.',
          'Uyandırma 1,5–2,5 V arası, fiziksel olarak sağlam hücrelerde, düşük akımla ve gözetim altında yapılır; ısınma veya hızlı geri düşüş varsa hücre değiştirilir.',
          'Hücreye havyayla lehim yapılmaz; punta kaynak ve saf nikel şerit kullanılır. Paralel bağlamadan önce gerilimler eşitlenir.',
          'Şişmiş, sızdıran, ısınan, 0 V hücre tamir edilmez: güvenle geri dönüşüme gider.',
          'Kök neden: zayıf grup, bozuk denge hattı, bozuk BMS veya paketi boşaltan cihaz; yeni hücre takmadan önce bunları ele.',
        ] },
        { check: [
          { q: '3S2P bir paketin dolu, nominal ve kesim gerilimleri nedir?', a: `Dolu ${fmt(PACK_FULL, 1)} V (3 × 4,2), nominal ${fmt(PACK_NOM, 1)} V (3 × 3,7), kesim yaklaşık ${fmt(PACK_CUT, 1)} V (3 × 3,0). 2P, gerilimi değil kapasiteyi iki katına çıkarır.` },
          { q: 'P+/P− arasında 0 V, B+/B− arasında 11,4 V ölçüyorsun. Ne anlarsın?', a: 'Hücreler dolu sayılır; BMS çıkış MOSFET’lerini kesmiştir. Ya koruma kilidindedir (şarj cihazı bağlanınca açılmalı) ya da BMS bozuktur. Grup gerilimlerini de kontrol et: bir grup eşik altındaysa BMS haklı olarak kesiyordur.' },
          { q: `Boşta ${fmt(IR_VOC, 2)} V, ${fmt(IR_RL, 1)} Ω yükte ${fmt(IR_VL, 2)} V gösteren hücrenin iç direnci ne kadardır?`, a: `I = ${fmt(IR_VL, 2)} / ${fmt(IR_RL, 1)} = ${fmt(IR_I, 2)} A; R iç = (${fmt(IR_VOC, 2)} − ${fmt(IR_VL, 2)}) / ${fmt(IR_I, 2)} ≈ ${fmt(IR_R, 0)} mΩ.` },
          { q: '1,9 V’taki bir 18650’yi nasıl uyandırırsın, hangi durumda vazgeçersin?', a: `Fiziksel hasar yoksa ayarlı kaynağı 4,20 V ve yaklaşık 0,05C (3000 mAh için ${fmt(WAKE_I, 0)} mA) akım sınırına ayarlarsın, 3,0–3,2 V’a kadar gözetim altında doldurursun. Isınma olursa, gerilim beklemede hızla düşerse ya da hücre uzun süre bu seviyede beklemişse vazgeçip değiştirirsin.` },
          { q: 'Neden 18650 hücreye doğrudan havya ile lehim yapılmaz?', a: 'Isı hücrenin içine, contaya, ayırıcıya ve CID/PTC emniyet parçalarına ulaşır; kalıcı hasar ve gizli iç arıza yapar. Punta kaynakla nikel şerit kullanılır.' },
          { q: 'Dolu ve boş iki hücreyi doğrudan paralel bağlarsan ne olur?', a: 'Toplam iç direnç çok küçük olduğu için aralarında onlarca amperlik denkleşme akımı akar: kıvılcım, kaynak noktasının erimesi ve ısınma. Önce gerilimler 0,02–0,05 V yakınlığa getirilir.' },
          { q: 'Kapalıyken paketten 3 mA çeken bir cihaz, 2000 mAh’lik bir paketi kaç günde boşaltır, bu neden önemlidir?', a: '2000 / 3 ≈ 667 saat ≈ 28 gün. Yeni paket taksan da cihaz onu bir ayda derin deşarja götürür; kök neden cihazdaki sızıntıdır.' },
          { q: 'Şişmiş telefon pilinde yapılacaklar nelerdir?', a: 'Şarja takma, delme, bükme. Cihazı yanmaz zemine al; hücreyi metal alet kullanmadan, bükmeden çıkar, uçlarını bantla, metal kapta atık pil toplama noktasına götür. Yerine koruma kartlı eşdeğer yeni pil tak.' },
        ] },
      ],
    },
  ],
};
