// Tamir Atölyesi — Soğuk ve çatlak lehim
import { svg, line, res, cell, probe, meter, wire, text, small, tick, gnd } from './draw.js';
import { plot } from '../lessons/kit.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
// Isıl genleşme uyumsuzluğu: FR4 kalınlık yönü (Tg altı) ≈ 60 ppm/°C, bakır/pirinç pin ≈ 17 ppm/°C, kart 1,6 mm
const A_FR4Z = 60e-6;
const A_CU = 17e-6;
const T_PCB = 1.6; // mm
const dT1 = 40; // °C açılıp kapanma farkı
const dT2 = 80;
const strain1 = (A_FR4Z - A_CU) * dT1 * T_PCB * 1000; // µm
const strain2 = (A_FR4Z - A_CU) * dT2 * T_PCB * 1000;
// Coffin-Manson: N ∝ (Δε)^-2 → ΔT iki katına çıkınca ömür 1/4
const cmRatio = (dT2 / dT1) ** 2;
const cyclesPerDay = 2;
const lifeCycles = 6000;
const lifeYears1 = lifeCycles / (cyclesPerDay * 365);
const lifeYears2 = lifeCycles / cmRatio / (cyclesPerDay * 365);

// Çatlak eklemde gerilim düşümü ve ısınma (12 V, 6 Ω yük)
const V_S = 12;
const R_L = 6;
const R_OK = 0.002;
const R_CR = 0.4;
const I_OK = V_S / (R_L + R_OK);
const I_CR = V_S / (R_L + R_CR);
const Vd_OK = I_OK * R_OK * 1000; // mV
const Vd_CR = I_CR * R_CR * 1000; // mV
const P_CR = I_CR * I_CR * R_CR; // W

// Konnektör pini örneği: 5 V 3 A, eklem direnci 50 mΩ → 150 mV kayıp, 0,45 W
const I_CON = 3;
const R_CON = 0.05;
const Vd_CON = I_CON * R_CON;
const P_CON = I_CON * I_CON * R_CON;

// ---------------------------------------------------------------- şekiller
function joint(ox, kind, title) {
  const cx = ox + 80;
  let s = text(cx, 14, title);
  // gövde ve pin
  s += `<rect class="sk-s" x="${ox + 45}" y="24" width="70" height="22" rx="3"/>` + small(cx, 39, 'gövde');
  s += `<rect class="sk-s" x="${cx - 3}" y="46" width="6" height="${kind === 'cold' ? 110 : 112}"/>`;
  // kart (FR4) ve delik
  s += `<rect class="hb-fill" x="${ox + 10}" y="80" width="${cx - 7 - ox - 10}" height="26"/><rect class="hb-fill" x="${cx + 7}" y="80" width="${ox + 150 - cx - 7}" height="26"/>`;
  s += `<path class="sk-s" d="M${ox + 10} 80 H${cx - 7} V106 H${ox + 10} M${ox + 150} 80 H${cx + 7} V106 H${ox + 150}"/>`;
  // bakır pedler (alt yüz)
  s += `<rect class="sk-d" x="${cx - 24}" y="106" width="17" height="3"/><rect class="sk-d" x="${cx + 7}" y="106" width="17" height="3"/>`;
  if (kind === 'good') {
    s += `<rect class="hb-zone" x="${cx - 7}" y="80" width="4" height="26"/><rect class="hb-zone" x="${cx + 3}" y="80" width="4" height="26"/>`;
    s += `<path class="hb-zone" d="M${cx - 24} 109 Q${cx - 6} 111 ${cx - 3} 140 L${cx + 3} 140 Q${cx + 6} 111 ${cx + 24} 109 Z"/>`;
    s += `<path class="sk-s" d="M${cx - 24} 109 Q${cx - 6} 111 ${cx - 3} 140 M${cx + 3} 140 Q${cx + 6} 111 ${cx + 24} 109"/>`;
    s += small(cx, 172, 'içbükey, parlak dolgu');
    s += small(cx, 184, 'ped ve pin ıslanmış');
  } else if (kind === 'cold') {
    s += `<rect class="hb-zone" x="${cx - 7}" y="96" width="4" height="10"/><rect class="hb-zone" x="${cx + 3}" y="96" width="4" height="10"/>`;
    s += `<ellipse class="hb-zone" cx="${cx}" cy="126" rx="14" ry="13"/><ellipse class="sk-s" cx="${cx}" cy="126" rx="14" ry="13"/>`;
    s += `<path class="w-dcp" d="M${cx - 24} 111 H${cx - 12} M${cx + 12} 111 H${cx + 24}"/>`;
    for (const [dx, dy] of [[-7, 120], [5, 118], [-4, 131], [8, 130], [0, 124]]) s += `<circle class="sk-d" cx="${cx + dx}" cy="${dy}" r="1"/>`;
    s += small(cx, 172, 'top, mat ve pürüzlü');
    s += small(cx, 184, 'ped ıslanmamış (kırmızı)');
  } else {
    s += `<rect class="hb-zone" x="${cx - 7}" y="80" width="4" height="26"/><rect class="hb-zone" x="${cx + 3}" y="80" width="4" height="26"/>`;
    s += `<path class="hb-zone" d="M${cx - 24} 109 Q${cx - 6} 111 ${cx - 3} 140 L${cx + 3} 140 Q${cx + 6} 111 ${cx + 24} 109 Z"/>`;
    s += `<path class="sk-s" d="M${cx - 24} 109 Q${cx - 6} 111 ${cx - 3} 140 M${cx + 3} 140 Q${cx + 6} 111 ${cx + 24} 109"/>`;
    s += `<path class="w-dcp" d="M${cx - 5} 109 L${cx - 6} 118 L${cx - 4} 126 L${cx - 5} 133 M${cx + 5} 109 L${cx + 6} 118 L${cx + 4} 126 L${cx + 5} 133"/>`;
    s += small(cx, 172, 'pin çevresinde halka');
    s += small(cx, 184, 'çatlak (kırmızı)');
  }
  return s;
}
const figJoint = svg(
  joint(5, 'good', 'İyi eklem') + joint(170, 'cold', 'Soğuk lehim') + joint(335, 'crack', 'Çatlak lehim') + small(250, 204, 'Delikli (THT) pin, kart kesiti: üstte gövde, ortada FR4 ve kaplamalı delik, altta lehim'),
  500,
  214,
);

const figDrop = svg(
  cell(30, 120, 'Kaynak', `${V_S} V`) +
    line([[70, 120], [120, 120]]) +
    res(120, 120, '', '') +
    small(150, 144, 'lehim eklemi') +
    small(150, 157, `${fmt(R_CR)} Ω (çatlak)`) +
    line([[180, 120], [300, 120]]) +
    res(300, 120, 'Yük', `${R_L} Ω`) +
    line([[360, 120], [400, 120], [400, 180], [10, 180], [10, 120], [30, 120]]) +
    gnd(200, 180) +
    probe(126, 120, true) +
    probe(176, 120, false) +
    wire('dc+', [[112, 98], [112, 50], [137, 50]]) +
    wire('dc-', [[162, 98], [190, 98], [190, 50], [163, 50]]) +
    meter(150, 50, 'mV') +
    text(260, 40, 'Ölçüm: yük çalışırken', 'start') +
    small(260, 56, `sağlam eklem: ≈ ${fmt(Vd_OK, 0)} mV`, 'start') +
    small(260, 70, `çatlak eklem: ≈ ${fmt(Vd_CR, 0)} mV`, 'start') +
    small(260, 84, `eklemde ısı: ${fmt(P_CR, 2)} W`, 'start') +
    tick(240, 120, 260, 120) +
    small(250, 112, `${fmt(I_CR, 2)} A`),
  430,
  200,
);

const figLife = plot({
  series: [{ fn: (x) => (x < 1800 ? 2 + x * 0.004 : 9.2 + ((x - 1800) / 1200) ** 3 * 480), }],
  x0: 0,
  x1: 3000,
  y0: 0,
  y1: 500,
  xlabel: 'Isıl döngü sayısı (açma-kapama)',
  ylabel: 'Eklem direnci (mΩ)',
  vlines: [{ x: 1800, label: 'çatlak başlar' }],
  hlines: [{ y: 100, label: 'aralıklı kesilme' }],
  w: 440,
  h: 210,
});

const node = (x, y, w, l1, l2 = '', hot = false) =>
  `<rect class="${hot ? 'hb-zone' : 'hb-fill'}" x="${x}" y="${y}" width="${w}" height="${l2 ? 34 : 22}" rx="4"/><rect class="sk-s" x="${x}" y="${y}" width="${w}" height="${l2 ? 34 : 22}" rx="4"/>` +
  small(x + w / 2, y + 14, l1) + (l2 ? small(x + w / 2, y + 27, l2) : '');
const figTree = svg(
  node(130, 8, 240, 'Arıza dokununca, eğince ya da', 'ısınınca değişiyor mu?') +
    tick(190, 42, 110, 70) + small(138, 50, 'evet', 'end') +
    tick(310, 42, 390, 70) + small(362, 50, 'hayır', 'start') +
    node(10, 72, 200, 'Bölgeyi daralt: plastik çubukla', 'tıkla, sprey ile soğut, ısıt') +
    node(300, 72, 190, 'Lehim ilk şüpheli değil:', 'yol, entegre, besleme') +
    tick(110, 106, 110, 128) +
    node(10, 130, 200, 'Büyüteçte halka çatlak,', 'mat top ya da boşluk var mı?') +
    tick(70, 164, 70, 190) + small(64, 180, 'evet', 'end') +
    tick(170, 164, 270, 190) + small(232, 172, 'görünmüyor', 'start') +
    node(10, 192, 150, 'Flux + taze lehimle', 'yeniden lehimle', true) +
    node(200, 192, 290, 'Yük altında eklem üstü gerilim düşümü:', '> 20 mV ise eklemi yine yenile') +
    tick(345, 226, 345, 244) +
    small(345, 256, 'yenile, sonra döngü testi yap'),
  500,
  262,
);

// ---------------------------------------------------------------- içerik
export default {
  sections: [
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        { p: `Soğuk ve çatlak lehim, tamircinin en sık karşılaştığı ama en "sinsi" arızadır, çünkü cihaz çoğu zaman **tamamen ölü değildir**: bazen çalışır, bazen çalışmaz. Kullanıcı şikâyeti tipik olarak şöyle gelir: "Kasaya vurunca düzeliyor", "Sabah ilk açılışta çalışmıyor, biraz bekleyince açılıyor", "Yarım saat çalışınca ses kesiliyor", "Kabloyu kıpırdatınca ekran gidip geliyor". Bu cümleleri duyduğunda aklına ilk gelen şüpheli lehim eklemi olmalı.` },
        { p: `Arızanın aralıklı (intermittent) olmasının nedeni basittir: çatlak bir eklemde iki yüzey birbirine hâlâ hafifçe değer. Kart soğukken, ısınınca, titreyince ya da eğilince bu temas kurulur veya kopar. Yani aslında elinde **ısıya ve mekanik gerilmeye duyarlı bir anahtar** vardır. Bunu anladığında teşhis yöntemi de kendiliğinden ortaya çıkar: arızayı ısıyla, soğukla ve tıklamayla kasıtlı olarak tetikleyip yerini daraltırsın.` },
        { h: 'Gözle, sesle, kokuyla ne görülür?' },
        { list: [
          `**Gözle:** Ağır ve delikli (THT) pinlerin çevresinde ince, koyu bir halka. Büyüteçte pin ile lehim arasında kıl kadar bir çizgi görünür; ışığı eğik tutunca daha kolay seçilir.`,
          `**Mat, grimsi, pürüzlü lehim:** Soğuk lehimin tipik görünümüdür; iyi bir eklem (özellikle kurşunlu lehimde) parlak ve pürüzsüzdür. Kurşunsuz lehim doğası gereği daha mat olabilir, bunu soğuk lehimle karıştırma; asıl ölçüt **ıslanma açısıdır**.`,
          `**Kararmış ped çevresi:** Yüksek akım taşıyan çatlak eklem kendi kendini ısıtır; çevredeki kart kahverengileşir, lehim maskesi kabarır.`,
          `**Sesle:** Ses cihazlarında cızırtı, "pat" sesi; güç kaynaklarında aralıklı tıkırtı (kaynak yeniden kalkış deniyor).`,
          `**Kokuyla:** Çok ilerlemiş çatlakta küçük ark oluşur, hafif yanık kokusu gelir. Bu, eklemin artık ısı üreten bir direnç olduğunu gösterir.`,
        ] },
        { h: 'Hangi cihazlarda ve hangi parçalarda sık olur?' },
        { table: { head: ['Yer', 'Neden riskli', 'Tipik belirti'], rows: [
          ['Güç konnektörü, DC jak, USB soket', 'Takıp çıkarma kuvveti doğrudan eklemi zorlar', 'Kıpırdatınca kesilen besleme'],
          ['Trafo ve büyük bobin pinleri', 'Ağır gövde + titreşim + ısınma', 'Isınınca kapanan güç kaynağı'],
          ['TO-220 regülatör, MOSFET (soğutuculu)', 'Soğutucu ile kart farklı genleşir', 'Bir süre sonra kesilen 5 V / 12 V'],
          ['Büyük elektrolitik kondansatör', 'Ağırlık, titreşim, ısınan bulk bölge', 'Vızıltı, aralıklı kalkış'],
          ['Röle pinleri', 'Kontak akımı + bobin ısısı', 'Tık sesi var, yük yok'],
          ['Pin başlıkları ve kart-kart konnektörü', 'Kablo çekmesi, eğilme', 'Ekran ya da sensör gidip geliyor'],
          ['BGA / QFN altındaki bilyeler', 'Kart bükülmesi, ısıl döngü', 'Isıtınca düzelen, soğuyunca bozulan kart'],
        ] } },
        { box: 'tip', title: 'Müşteriye doğru soruyu sor', text: `"Ne zaman çalışmıyor?" sorusu altın değerindedir. "Soğukken çalışmıyor, ısınınca açılıyor" → çatlak eklem ısınıp genleşince birleşiyor. "Isınınca kesiliyor" → tersi. "Taşıyınca bozuldu" → mekanik zorlama. Cevabı not et; teşhiste aynı koşulu tezgâhta yeniden yaratacaksın.` },
        { p: `Yukarıdaki **3B tezgâhta** bir kontrol kartında halka çatlağın büyüteçle nasıl arandığını ve yeniden lehimlendiğini adım adım izleyebilirsin. **🔬 Simülatörde dene** düğmesiyle de aynı aralıklı kopukluğu bir devrede ölçerek bulabilirsin.` },
      ],
    },
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        { p: `Lehim eklemi iki görev görür: **elektriksel bağlantı** ve **mekanik tutunma**. İyi bir eklemde erimiş lehim bakır pedi ve parçanın bacağını "ıslatır"; yani yüzeyle kimyasal bağ kurar. Arayüzde ince bir **intermetalik katman** (kalay-bakır, Cu₆Sn₅) oluşur. Bu katman birkaç mikron kalınlıktadır ve eklemin asıl dayanımını verir. Islanma olmazsa lehim yüzeyde yağ damlası gibi durur: dokunuyor görünür ama bağlanmamıştır.` },
        { h: 'Soğuk lehim: ilk günden kusurlu eklem' },
        { p: `Soğuk lehim üretim ya da tamir sırasında yanlış yapılan eklemdir. Nedenleri:` },
        { list: [
          `**Yetersiz ısı:** Havya ucu küçük, sıcaklık düşük ya da büyük bakır alan (toprak düzlemi) ısıyı çekmiş. Lehim erir ama ped ve pin erime sıcaklığına çıkmaz; lehim sadece yüzeye yapışır.`,
          `**Oksit ve kir:** Eski, oksitli pin ya da ped; flux yok veya yanmış. Flux'ın görevi oksidi çözmek ve ıslanmayı sağlamaktır.`,
          `**Soğurken kıpırdama:** Lehim katılaşırken pin oynarsa kristal yapı bozulur, eklem pürüzlü ve kırılgan olur ("bozulmuş eklem").`,
          `**Yetersiz lehim:** Delik dolmamış, dolgu (fillet) eksik; eklem yükü taşıyamaz.`,
        ] },
        { h: 'Çatlak lehim: zamanla yorulan eklem' },
        { p: `Çatlak lehim ilk gün iyi olan bir eklemin yıllar içinde yorulmasıdır. Ana mekanizma **ısıl döngüdür (thermal cycling)**: cihaz her açılıp kapandığında kart, parça ve lehim farklı oranlarda genleşir. FR4 kartın kalınlık yönündeki genleşme katsayısı (Tg altında) yaklaşık 60 ppm/°C, bakır ya da pirinç pinin ise yaklaşık 17 ppm/°C'dir. Fark, her döngüde ekleme küçük bir kayma gerilmesi uygular.` },
        { formula: 'Δ = (α<sub>kart</sub> − α<sub>pin</sub>) · ΔT · t', where: 'Δ: her döngüdeki boy farkı (µm), α: ısıl genleşme katsayısı (1/°C), ΔT: sıcaklık salınımı (°C), t: kart kalınlığı' },
        { p: `${T_PCB} mm kalınlığında bir kartta ${dT1} °C'lik salınım her döngüde yaklaşık **${fmt(strain1, 1)} µm**, ${dT2} °C'lik salınım ise **${fmt(strain2, 1)} µm** fark yaratır. Bu sayı küçük görünür ama lehim her seferinde plastik olarak şekil değiştirir; binlerce döngü sonunda tane sınırlarında mikro çatlaklar başlar, birleşir ve pinin çevresinde bir **halka çatlak** oluşur. Ağır parçalarda (trafo, büyük kondansatör, konnektör) buna titreşim ve kendi ağırlığı da eklenir.` },
        { p: `Neden özellikle trafo, regülatör ve konnektör pinleri? Çünkü bu parçalar hem **ısınır** (döngü genliği büyük), hem **ağırdır** ya da **mekanik kuvvet görür**, hem de kalın pinleri lehime büyük kesit sunar: kalın pin daha az esner, kuvvetin tamamı lehime biner. Ayrıca bu pinler genellikle büyük bakır alanlara bağlıdır; fabrikada dalga lehimlemede yeterince ısınamamış olabilirler, yani yorulmaya zaten zayıf başlamışlardır.` },
        { h: 'Zincirleme arızalar' },
        { p: `Çatlak eklem bir **direnç** gibi davranır. İçinden akım geçtikçe ısınır, ısındıkça oksitlenir, oksitlendikçe direnci artar: kendini besleyen bir döngü. Sonunda eklem ark yapar, ped kararır, hatta kart yanar. Ayrıca:` },
        { list: [
          `Aralıklı kopan besleme, anahtarlamalı güç kaynağında kontrol entegresinin tekrar tekrar kalkış denemesine yol açar; MOSFET ve snubber parçaları gereksiz stres görür.`,
          `Kopup bağlanan toprak hattı, sinyal hatlarında büyük gerilim sıçramaları yaratır; giriş korumasız entegreler zarar görebilir.`,
          `Konnektörde aralıklı temas, motor ya da röle gibi endüktif yüklerde kıvılcım ve gerilim tepeleri üretir.`,
        ] },
        { box: 'note', title: 'Kök neden', text: `Çatlak lehimi yenilemek arızayı giderir ama çatlağı yaratan nedeni sormadan bırakma: Konnektör kart üstünde yalnız lehimle mi tutunuyor (vida/klips yok mu)? Soğutucu karta vidalanmamış, ağırlığı pinlere mi binmiş? Parça normalden fazla mı ısınıyor (fan, toz, aşırı yük)? Neden ortadan kalkmazsa yeni eklem de aynı yoldan çatlar.` },
      ],
    },
    {
      id: 'hazirlik',
      title: 'Aletler, malzeme ve güvenlik',
      blocks: [
        { table: { head: ['Alet / malzeme', 'Ne için', 'Not'], rows: [
          ['Sıcaklık ayarlı havya (60–80 W)', 'Yeniden lehimleme', 'Ağır pin için geniş keski (chisel) uç'],
          ['Büyüteç / lup (×5–×10) ya da USB mikroskop', 'Halka çatlak arama', 'Eğik ışık çatlağı belirgin kılar'],
          ['Flux (kalem ya da jel, no-clean / RMA)', 'Oksidi çözmek, ıslanma', 'Eski lehimi yenilerken şart'],
          ['Taze lehim teli (Sn63/37 ya da SAC305, 0,5–0,8 mm)', 'Yeni eklem', 'Kurşunlu ve kurşunsuzu karıştırma'],
          ['Lehim fitili ve lehim pompası', 'Eski lehimi almak', 'Fitile de flux sür'],
          ['Plastik çubuk (spudger), ahşap kürdan', 'Tıklama testi', 'Metal tornavida kullanma'],
          ['Soğutucu sprey (freeze spray)', 'Isıya duyarlı eklemi bulmak', 'ESD güvenli tip tercih et'],
          ['Sıcak hava istasyonu ya da saç kurutma tabancası', 'Bölgeyi ısıtmak', 'Düşük akış, 80–100 °C yeter'],
          ['Multimetre (mV ve süreklilik kipi)', 'Eklemde gerilim düşümü', 'Yük altında ölç'],
          ['Ayarlı güç kaynağı (akım sınırlı)', 'Güvenli ilk enerji', 'Akım sınırını düşük başlat'],
          ['İzopropil alkol (IPA %99) ve fırça', 'Flux temizliği', 'Lehim sonrası'],
        ] } },
        { h: 'İşe başlamadan güvenlik' },
        { steps: [
          `Cihazın fişini çek. Şebekeli bir kartsa bulk kondansatörün (≈ 325 V DC) boşaldığını ölçerek doğrula; gerekirse uygun bir dirençle (ör. 2,2 kΩ 5 W) boşalt. "Fişi çektim, bitti" deme: yüklü kondansatör saatlerce gerilim tutabilir (bkz. **Tamirde güvenlik**).`,
          `Bataryalı cihazda bataryanın konnektörünü ayır. Lityum pil bağlıyken havya ile çalışmak, kayan bir uçla kısa devre ve yangın riski demektir.`,
          `ESD bilekliğini tak ya da en azından topraklı bir yüzeye dokun; soğutucu sprey kullanırken ESD güvenli tip seç, ucuz spreyler statik yük üretebilir.`,
          `Havyayı her zaman sehpasında tut; ucun 300–380 °C olduğunu unutma. Kablo ucun üstünden geçmesin.`,
          `Lehim dumanı (aslında flux dumanı) solunmamalı; küçük bir duman emici ya da açık pencere kullan, yüzünü dumanın üstüne eğme.`,
          `Kurşunlu lehimle çalıştıktan sonra ellerini yıka; tezgâhta yiyip içme.`,
        ] },
        { box: 'warn', title: 'Canlı kartta tıklama testi', text: `Tıklama ve ısıtma testlerini çoğu zaman cihaz çalışırken yaparsın. Şebeke gerilimli bölgeye (primer tarafı) asla metal alet sokma, mümkünse cihazı **ayırma (izolasyon) trafosu** üzerinden ve seri lamba ile besle. Yalnız yalıtkan plastik çubuk kullan ve tek elinle çalış.` },
      ],
    },
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        { p: `Aralıklı arızanın kuralı: **önce arızayı istediğin zaman ortaya çıkarabilmeyi öğren**, sonra yerini bul. Rastgele her eklemi yeniden lehimlemek ("tüm kartı reflow etmek") bazen işe yarar ama kök nedeni göremezsin ve yeni hatalar yaratabilirsin.` },
        { fig: figTree, caption: 'Şekil 1 — Aralıklı arızada lehim şüphesini doğrulamak için karar ağacı.' },
        { h: 'Ölçüm ve yerelleştirme sırası' },
        { steps: [
          `**Gözle tarama:** Kartı sök, iyi ışık altında büyüteçle önce ağır parçaların pinlerine bak: konnektörler, trafo, bobin, regülatör, büyük kondansatör, röle. Işığı farklı açılardan tut; halka çatlak tek bir açıda parlar.`,
          `**Arızayı tetikle:** Cihazı (akım sınırlı besleme ya da ayırma trafosu ile) çalıştır. Belirtinin görünür olduğu bir çıkışı izle: LED, ses, ekran, ya da multimetre ile bir besleme hattı.`,
          `**Tıklama testi (tap test):** Plastik çubukla kartın bölgelerine hafifçe vur, parçaları nazikçe it. Arıza belli bir bölgede tetikleniyorsa çubuğu daha küçük adımlarla gezdir; tek bir parçayı ittiğinde kesilme oluyorsa şüpheli bulundu.`,
          `**Soğutma testi:** Arıza ısınınca ortaya çıkıyorsa cihazı ısınıp arıza başlayana kadar çalıştır, sonra soğutucu spreyi kısa fışkırtmalarla tek tek bölgelere uygula. Sprey hangi noktada arızayı **anında** düzeltiyorsa ya da bozuyorsa orası şüphelidir.`,
          `**Isıtma testi:** Arıza soğukken varsa, sıcak hava tabancasını düşük akışta, 80–100 °C'de, 5–10 cm uzaktan bölgeye tut. Lehimi eritmek amaç değil, yalnız genleştirmek. Arıza kayboluyorsa bölge doğrulanmıştır.`,
          `**Gerilim düşümü ölçümü:** Yük çalışırken multimetreyi DC mV kipine al. Kırmızı probu pinin kendisine (lehimin üstüne değil, mümkünse bacağa), siyahı aynı hattın pedden hemen sonraki noktasına koy. Sağlam bir eklem birkaç mV'tan az gösterir; onlarca ya da yüzlerce mV, eklemin direnç olduğunu söyler.`,
          `**Süreklilik (enerjisiz):** Cihaz kapalıyken buzzer kipinde pin ile iz arasında bip alırsın; ama bu ölçüm çatlağı çoğu zaman **göstermez**, çünkü probun bastırması teması kurar. O yüzden yük altında mV ölçümü daha güvenilirdir.`,
        ] },
        { fig: figDrop, caption: 'Şekil 2 — Yük altında lehim ekleminin üstündeki gerilim düşümünü mV kipinde ölçmek.' },
        { table: { head: ['Ölçüm', 'Sağlam', 'Şüpheli / arızalı'], rows: [
          ['Eklem üstü gerilim düşümü (1 A yük)', '< 5 mV', '20 mV ile 1 V arası, dalgalanan'],
          [`Eklem üstü düşüm (${V_S} V, ${R_L} Ω yük)`, `≈ ${fmt(Vd_OK, 0)} mV`, `≈ ${fmt(Vd_CR, 0)} mV (${fmt(R_CR)} Ω çatlak)`],
          ['Süreklilik kipi, pin ↔ iz (enerjisiz)', 'Bip, 0,0–0,3 Ω', 'Bip olabilir! Kıpırdatınca kesiliyorsa arızalı'],
          ['Direnç kipi, pin ↔ iz, pini iterken', 'Değişmez', 'OL ile birkaç Ω arasında zıplar'],
          ['Besleme hattı (ör. 5 V) tıklama sırasında', '5,00 V sabit', '0 V\'a düşüş, titreme'],
          ['Eklem sıcaklığı (termal kamera / parmak testi)', 'Çevreyle aynı', 'Belirgin sıcak nokta'],
        ] } },
        { example: {
          title: 'Isınınca kapanan 12 V adaptör',
          q: 'Bir 12 V 2 A adaptör 20 dakika çalışınca kapanıyor, soğuyunca yeniden açılıyor. Kart üstünde gözle bir şey görünmüyor. Nasıl ilerlersin?',
          given: ['Belirti ısıl: ısınınca kesilme', 'Ağır parçalar: trafo, bulk kondansatör, çıkış diyotu (soğutuculu)'],
          steps: [
            'Adaptörü seri lamba üzerinden besle, çıkışa 12 Ω / 25 W yük bağla, multimetreyi çıkışa koy.',
            'Arıza başlayana kadar bekle (çıkış 0 V). Soğutucu spreyi önce trafo pinlerine, sonra çıkış diyotunun pinlerine kısa kısa uygula.',
            'Trafonun sekonder pinine sprey sıkınca çıkış anında 12 V\'a dönüyor: şüpheli bulundu.',
            'Kartı sök, eğik ışıkla bak: sekonder pinlerinden birinin çevresinde ince halka çatlak var.',
            'Eski lehimi fitille al, flux sür, taze lehimle delik dolacak şekilde yeniden lehimle; komşu trafo pinlerini de aynı şekilde yenile.',
          ],
          result: 'Kök neden: trafo ısınması + ağırlığı. Yenilemeden sonra 1 saat yük testi ve 10 soğuk-sıcak döngü; ayrıca trafo gövdesi karta silikonla sabitlenir.',
        } },
      ],
    },
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        { fig: figJoint, caption: 'Şekil 3 — Lehim ekleminin kesiti: iyi (içbükey dolgu, ıslanmış ped), soğuk (top şeklinde, ped ıslanmamış) ve çatlak (pin çevresinde halka).' },
        { p: `Çatlak ya da soğuk eklemin üstüne biraz lehim "eklemek" en sık yapılan hatadır: yeni lehim eski, oksitli ve kirli lehimin üstünde yine ıslanmayabilir; çatlak içeride kalır. Doğru yol **eski lehimi almak, yüzeyi temizlemek ve sıfırdan eklem kurmaktır**.` },
        { h: 'Yeniden lehimleme (reflow)' },
        { steps: [
          `Kartı sağlam bir tutucuya (kart mengenesi) yerleştir; ağır parçanın altını destekle ki sökme sırasında pin oynamasın.`,
          `Eklemin üstüne bol flux sür. Flux, eski lehimin oksidini çözer ve ısı aktarımını iyileştirir.`,
          `Havyayı alaşıma göre ayarla (aşağıdaki tablo ve hesap aracı). Ağır pinlerde geniş keski uç kullan; ucu hem pede hem pine aynı anda değdir.`,
          `Eski lehimi lehim fitili ile al (fitile de flux sür, fitili pedin üstüne koy, havyayı fitilin üstüne bastır). Delikli pinde lehim pompası da kullanabilirsin: lehimi erit, pompayı yaklaştır, tetiğe bas.`,
          `Kurşunsuz eski lehimi almakta zorlanıyorsan önce biraz kurşunlu ya da düşük sıcaklık alaşımı (Sn42Bi58, 138 °C) ekleyip karıştır; erime sıcaklığı düşer, alım kolaylaşır. Sonra bu karışımı tamamen al.`,
          `Pin ve ped açıkta ve parlak olmalı. Kararmış, oksitli yüzeyi kalem fırça ya da ince bir bıçağın sırtıyla hafifçe temizle, tekrar flux sür.`,
          `Havya ucunu pin ile pedin birleştiği köşeye değdir, 1–2 saniye ısıt, lehim telini **ucun karşı tarafından** pine ve pede ver (uca değil). Lehim kendiliğinden delikten akıp diğer yüzeye geçmeli.`,
          `Delik dolup içbükey, düzgün bir dolgu oluşunca önce teli, sonra havyayı çek. Toplam süre ağır pinde 3–5 saniyeyi geçmesin; daha uzun sürüyorsa sıcaklık değil uç ölçüsü yetersizdir.`,
          `Lehim katılaşana kadar (2–3 saniye) kartı ve pini kıpırdatma.`,
          `Flux artıklarını IPA ve fırça ile temizle; no-clean flux'ın bile kalın artığı zamanla nem çekebilir.`,
        ] },
        { table: { head: ['Alaşım', 'Erime', 'Uç sıcaklığı (küçük / orta / ağır pin)', 'Not'], rows: [
          ['Sn63/Pb37 (ötektik)', '183 °C', '300 / 330 / 360 °C', 'Kolay ıslanır, parlak görünür'],
          ['Sn60/Pb40', '183–190 °C', '310 / 340 / 370 °C', 'Kısa pastalı aralık'],
          ['SAC305 (Sn96,5 Ag3 Cu0,5, kurşunsuz)', '217–220 °C', '340 / 360 / 390 °C', 'Daha mat, daha yavaş ıslanır'],
          ['Sn99,3Cu0,7 (kurşunsuz, ucuz)', '227 °C', '350 / 370 / 400 °C', 'Dalga lehimde yaygın'],
          ['Sn42Bi58 (düşük sıcaklık)', '138 °C', 'Yalnız sökme yardımcısı', 'Eklemi gevrek yapar, kalıcı eklemde kullanma'],
        ] } },
        { calc: {
          title: 'Havya sıcaklığı ve temas süresi önerisi',
          inputs: [
            { k: 'alloy', label: 'Lehim alaşımı', v: 'a', options: [['a', 'Sn63/37 (kurşunlu)'], ['b', 'SAC305 (kurşunsuz)'], ['c', 'Sn99,3Cu0,7']] },
            { k: 'j', label: 'Eklem türü', v: 'o', options: [['k', 'Küçük SMD (0603, SOT-23)'], ['o', 'Orta THT pin (direnç, IC)'], ['b', 'Ağır pin (trafo, konnektör, toprak düzlemi)']] },
            { k: 'tip', label: 'Uç genişliği', v: 2.4, unit: 'mm' },
          ],
          out: (v) => {
            const melt = { a: 183, b: 218, c: 227 }[v.alloy];
            const add = { k: 120, o: 145, b: 170 }[v.j];
            if (!melt || !add) return 'Alaşım ve eklem türünü seç.';
            const w = Number(v.tip);
            if (!(w > 0) || w > 10) return 'Uç genişliğini 0,2–10 mm arasında gir.';
            const need = { k: 0.8, o: 1.6, b: 3.2 }[v.j];
            let t = Math.min(melt + add, 400);
            let note = '';
            if (w < need) {
              t = Math.min(t + 20, 400);
              note = ` Uç bu eklem için dar (öneri ≥ ${fmt(need, 1)} mm): sıcaklığı artırmak yerine daha geniş uç tak.`;
            }
            const time = { k: '1–2', o: '2–3', b: '3–5' }[v.j];
            const pre = v.j === 'b' ? ' Toprak düzlemine bağlı pinde kartı alttan 100–120 °C\'ye ön ısıtmak işi kolaylaştırır.' : '';
            return `Öneri: uç ≈ ${t - 10}–${t + 10} °C, temas ${time} s (erime ${melt} °C).${note}${pre} Süre 5 s'yi aşıyorsa ped kalkabilir: dur, soğumasını bekle.`;
          },
        } },
        { h: 'Yüzey montaj (SMD) ve BGA eklemleri' },
        { p: `SMD pasiflerde (0603, 0805) soğuk ve çatlak eklem genellikle bir ucun pedden ayrılması şeklinde görülür ("mezar taşı" ya da yarım lehim). Her iki uca flux sür, havyayı sırayla değdir ya da sıcak havayı 320–350 °C'de, orta akışta, parçanın üstünde dairesel gezdir; lehim eriyince yüzey gerilimi parçayı ortalar. QFN ve BGA altındaki eklemler gözle görülmez; burada tıklama ve sıcak hava testi ile şüphe doğrulanır, onarım ise sıcak hava ile flux'lı yeniden akıtma ya da sökme-bilyeleme (reballing) ile yapılır. Bu işlemler için bkz. **Entegre (IC) arızası, ESD ve ısınan çip**.` },
        { h: 'Mekanik kök nedeni gider' },
        { list: [
          `Ağır trafo, bobin ya da kondansatörün gövdesini nötr kürlenen silikon ya da sıcak tutkalla karta sabitle (asetik asitli, sirke kokulu silikon bakırı aşındırır, kullanma).`,
          `Soğutuculu regülatörün soğutucusu karta vidalanmalı; vida eksikse tamamla, ağırlık pinlere binmesin.`,
          `Konnektörün tutma bacakları (shell tab) ayrıca lehimli olmalı; bunlar da çatlamışsa onları da yenile. Bkz. **Gevşek veya kırık şarj soketi ve konnektör**.`,
          `Parça normalden sıcaksa nedenini ara: kurumuş termal macun, tıkalı fan, aşırı yük (bkz. **Aşırı ısınma**).`,
        ] },
        { example: {
          title: 'Konnektör pininde güç kaybı',
          q: `5 V ${I_CON} A besleyen bir kart konnektörünün GND pininde eklem direnci ${fmt(R_CON * 1000, 0)} mΩ'a çıkmış. Pinde ne kadar gerilim düşer ve eklem ne kadar ısınır?`,
          given: [`I = ${I_CON} A`, `R = ${fmt(R_CON * 1000, 0)} mΩ`],
          steps: [
            `Gerilim düşümü: V = I · R = ${I_CON} · ${fmt(R_CON, 2)} = ${fmt(Vd_CON, 2)} V.`,
            `Güç: P = I² · R = ${I_CON}² · ${fmt(R_CON, 2)} = ${fmt(P_CON, 2)} W.`,
            `Bu güç yaklaşık 2 mm çapındaki bir noktada açığa çıkar; eklem kolayca 80–100 °C'yi geçer, oksitlenme hızlanır.`,
          ],
          result: `Kart tarafında besleme ${fmt(5 - Vd_CON, 2)} V'a düşer (toprak kayması); eklem kendini ısıtarak bozulmayı hızlandırır. Pin hemen yenilenmeli.`,
        } },
      ],
    },
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        { p: `Aralıklı arızada "çalışıyor" demek yetmez; arıza zaten bazen çalışıyordu. Tamiri, arızayı tetikleyen koşulları **kasıtlı olarak tekrarlayarak** doğrularsın.` },
        { steps: [
          `**Gözle kontrol:** Büyüteçle yeni eklemlere bak: içbükey, düzgün dolgu; komşu pinlerle köprü yok; flux artığı temizlenmiş. Delikli pinde lehimin diğer yüzde de görünmesi gerekir.`,
          `**Kısa devre kontrolü:** Enerjisiz, besleme girişleri arasında direnç ölç. Tamirden önceki değerle (ya da benzer sağlam kartla) aynı olmalı; birkaç ohm ya da bip varsa lehim köprüsü ara.`,
          `**İlk enerji:** Ayarlı güç kaynağında akım sınırını beklenen boşta akımın 1,5 katı civarına ayarla (ör. boşta 80 mA çeken kart için 120 mA). Şebekeli kartta seri lamba (60–100 W akkor) kullan: lamba bir an parlayıp sönükleşmeli.`,
          `**Yük altında ölçüm:** Normal yükü bağla ve yenilenen eklem üstündeki mV düşümünü tekrar ölç: birkaç mV'u geçmemeli.`,
          `**Tıklama testi:** Çalışırken plastik çubukla yenilediğin bölgeye ve çevresine vur, konnektörü kıpırdat; çıkış sabit kalmalı.`,
          `**Isıl döngü:** Cihazı en az 30–60 dakika yükte çalıştır, sonra kapat, soğumaya bırak, yeniden aç. Bunu birkaç kez yap; soğutucu sprey ve sıcak hava ile sıcaklığı zorla da değiştirebilirsin.`,
          `**Isınma kontrolü:** Termal kamera ya da parmak (enerjisiz tarafta!) ile yenilenen eklemlerin çevreden sıcak olmadığını gör.`,
        ] },
        { fig: figLife, caption: 'Şekil 4 — Isıl döngü sayısına göre eklem direnci (temsilî): uzun süre neredeyse sabit, çatlak başlayınca hızla yükselir; aralıklı kesilmeler bu dik bölgede görülür.' },
        { table: { head: ['Test', 'Geçer', 'Kalır'], rows: [
          ['Eklem üstü mV düşümü (yükte)', '< 5 mV, sabit', 'Dalgalanıyor ya da > 20 mV'],
          ['Tıklama testi', 'Çıkışta hiç değişim yok', 'Tek bir kesilme bile'],
          ['30–60 dk yük + 5 soğuk açılış', 'Her seferinde çalışıyor', 'Herhangi bir aksama'],
          ['Termal kontrol', 'Eklem çevre sıcaklığında', 'Belirgin sıcak nokta'],
        ] } },
        { box: 'tip', title: 'Müşteriye ne söyleyeceksin?', text: `Çatlak eklem tamirinde garanti verirken kök nedeni de anlat: "Trafonun pini ısınma ve ağırlık yüzünden çatlamış; yeniledim ve gövdeyi sabitledim." Kök neden giderilmediyse (ör. kapalı dolapta havasız çalışan cihaz) arızanın yıllar sonra yeniden olabileceğini açıkça söyle.` },
      ],
    },
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        { box: 'mistake', title: 'Eski lehimin üstüne lehim eklemek', text: `Çatlak eklemin üstüne lehim "bulamak" geçici olarak teması kurar, ama çatlak içeride ve oksitli yüzey ıslanmamış kalır. Birkaç hafta içinde arıza geri gelir. Eski lehimi al, flux kullan, sıfırdan kur.` },
        { box: 'mistake', title: 'Sıcaklığı sonuna kadar açmak', text: `Ağır pin ısınmıyor diye havyayı 450 °C'ye çıkarmak flux'ı anında yakar, ucu oksitler ve pedi karttan kaldırır. Isıyı taşıyan şey **uç ölçüsü ve temas yüzeyidir**; geniş uç tak, flux kullan, gerekirse kartı ön ısıt.` },
        { box: 'mistake', title: 'Kurşunlu ve kurşunsuzu rastgele karıştırmak', text: `Kurşunsuz bir kartta eski lehimi tamamen almadan kurşunlu lehim eklemek, erime aralığı geniş ve bazen gevrek bir karışım yaratır. Karıştıracaksan amacı sökmek olsun ve karışımı sonra tamamen al; yeni eklemi tek tip alaşımla kur.` },
        { box: 'mistake', title: 'Tüm kartı rastgele reflow etmek', text: `"Fırına koy, düzelir" yaklaşımı (özellikle BGA'lı kartlarda) geçici iyileşme sağlar, kök nedeni gizler, nem çekmiş parçaları patlatabilir ve plastik konnektörleri eritebilir. Önce yerini bul, sonra o eklemi doğru şekilde yenile.` },
        { box: 'mistake', title: 'Metal tornavida ile tıklama testi', text: `Çalışan kartta metal aletle dokunmak kısa devre ve şebeke tarafında elektrik çarpması riski taşır. Yalnız yalıtkan plastik çubuk ya da ahşap kullan.` },
        { h: 'Tamir mi, değişim mi?' },
        { p: `Delikli pinlerdeki çatlak lehim neredeyse her zaman tamire değer: malzeme maliyeti birkaç kuruştur, iş 10–20 dakikadır. Karar şu durumlarda zorlaşır:` },
        { list: [
          `**BGA altındaki çatlak:** Reballing için uygun istasyon, şablon ve deneyim gerekir; işlemcinin kendisi de zarar görmüş olabilir. Ucuz cihazda kartı değiştirmek daha ekonomik olabilir.`,
          `**Pedi kalkmış ve yolu yanmış eklem:** Önce yol onarımı gerekir (bkz. **Kopmuş yol ve kalkmış ped**); hasar geniş ise kart değişimi düşünülür.`,
          `**Aşırı ısınmadan kahverengileşmiş kart:** FR4 kömürleşmişse yalıtımı bozulmuştur; şebeke tarafında bu ciddi bir güvenlik riskidir, kartı değiştir.`,
        ] },
        { example: {
          title: 'Isıl döngü ve ömür',
          q: `Bir cihaz günde ${cyclesPerDay} kez açılıp kapanıyor, eklem bu koşulda yaklaşık ${lifeCycles} döngü dayanıyor (ΔT = ${dT1} °C). Soğutma bozulup salınım ${dT2} °C'ye çıkarsa ömür ne olur?`,
          given: [`N(ΔT=${dT1} °C) ≈ ${lifeCycles} döngü`, 'Coffin-Manson yaklaşımı: N ∝ ΔT⁻²'],
          steps: [
            `Mevcut ömür: ${lifeCycles} / (${cyclesPerDay} · 365) ≈ ${fmt(lifeYears1, 1)} yıl.`,
            `Salınım ${dT2 / dT1} katına çıkınca ömür (${dT2 / dT1})² = ${cmRatio} kat kısalır: ${lifeCycles} / ${cmRatio} = ${fmt(lifeCycles / cmRatio, 0)} döngü.`,
            `Yeni ömür: ${fmt(lifeCycles / cmRatio, 0)} / (${cyclesPerDay} · 365) ≈ ${fmt(lifeYears2, 1)} yıl.`,
          ],
          result: `Soğutmanın bozulması eklem ömrünü ${fmt(lifeYears1, 1)} yıldan ${fmt(lifeYears2, 1)} yıla indirir: fan ve termal macun bakımı lehim ömrünü de korur.`,
        } },
        { h: 'Bakım önerileri' },
        { list: [
          `Cihazı havalandırmasız kapalı dolapta çalıştırma; sıcaklık salınımını azaltmak lehim ömrünü doğrudan uzatır.`,
          `Fanlı cihazlarda yılda bir toz temizliği yap.`,
          `Konnektöre takılan kabloyu gerilmeden kurtar, kablonun ağırlığı soketi çekmesin; şarj kablosunu açılı çekme.`,
          `Titreşimli ortamda (araç, makine) ağır parçaları fabrikadan çıkışta bile sabitlemek iyi bir alışkanlıktır.`,
        ] },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'Soğuk lehim ilk günden ıslanmamış eklemdir; çatlak lehim ise ısıl döngü ve titreşimle zamanla yorulmuş eklemdir.',
          'Belirti aralıklıdır: dokununca, eğince, ısınınca ya da soğuyunca değişen arıza.',
          'En riskli yerler ağır ve kalın pinlerdir: konnektör, trafo, bobin, regülatör, büyük kondansatör, röle.',
          'Yer tıklama testi, soğutucu sprey ve düşük sıcaklıkta sıcak hava ile daraltılır; büyüteç ve eğik ışık çatlağı gösterir.',
          'Enerjisiz süreklilik çatlağı gizleyebilir; yük altında eklem üstü mV düşümü daha güvenilirdir.',
          'Tamirde eski lehim alınır, flux sürülür, taze ve tek tip alaşımla delik doldurularak içbükey dolgu kurulur.',
          'Sıcaklık değil uç ölçüsü ısıyı taşır: Sn63/37 için ≈ 300–360 °C, SAC305 için ≈ 340–390 °C.',
          'Kök neden (ağırlık, ısınma, mekanik zorlama) giderilmezse yeni eklem de çatlar.',
        ] },
        { check: [
          { q: 'Soğuk lehim ile çatlak lehim arasındaki fark nedir?', a: 'Soğuk lehim yapım anındaki hatadır (yetersiz ısı, oksit, kıpırdama): eklem hiç ıslanmamıştır. Çatlak lehim başta iyi olan eklemin ısıl döngü ve titreşimle zamanla yorulup pin çevresinde halka şeklinde çatlamasıdır.' },
          { q: 'Halka çatlak neden en çok trafo ve konnektör pinlerinde görülür?', a: 'Bu parçalar ağırdır ya da mekanik kuvvet görür, ısınır (büyük ısıl döngü) ve kalın pinleri az esnediği için kuvvetin tamamı lehime biner; ayrıca büyük bakır alanlara bağlı olduklarından ilk lehimleri de zayıf olabilir.' },
          { q: 'Enerjisiz süreklilik testinde bip alındı; eklem sağlam mıdır?', a: 'Hayır, kesin değildir. Probun bastırması çatlak yüzeyleri birbirine değdirebilir. Yük altında eklem üstündeki mV düşümünü ölçmek ya da pini iterken direncin zıplayıp zıplamadığına bakmak gerekir.' },
          { q: `${V_S} V devrede ${R_L} Ω yükle seri ${fmt(R_CR)} Ω çatlak eklem var. Eklemde ne kadar gerilim düşer?`, a: `I = ${V_S} / (${R_L} + ${fmt(R_CR)}) ≈ ${fmt(I_CR, 2)} A; V = I · R ≈ ${fmt(Vd_CR, 0)} mV; eklemde ≈ ${fmt(P_CR, 2)} W ısı açığa çıkar.` },
          { q: 'Arıza ısınınca ortaya çıkıyor. Yerini nasıl daraltırsın?', a: 'Cihazı arıza başlayana kadar çalıştırır, soğutucu spreyi kısa fışkırtmalarla bölge bölge uygularsın; spreyin değdiği anda arızanın kaybolduğu nokta şüphelidir. Sonra büyüteçle o bölgedeki eklemlere bakarsın.' },
          { q: 'Çatlak eklemin üstüne lehim eklemek neden yetmez?', a: 'Yeni lehim eski, oksitli lehimin üstünde ıslanmayabilir; çatlak içeride kalır. Eski lehim alınmalı, yüzey flux ile temizlenmeli ve eklem sıfırdan kurulmalıdır.' },
          { q: 'Ağır bir toprak pinini lehimlerken lehim erimiyor. Ne yaparsın?', a: 'Sıcaklığı aşırı yükseltmek yerine daha geniş (keski) uç takar, flux kullanır, gerekirse kartı alttan 100–120 °C ön ısıtırsın. Temas 5 saniyeyi geçiyorsa ped kalkma riski vardır.' },
          { q: 'Sıcaklık salınımı iki katına çıkarsa eklem ömrü kabaca ne olur?', a: 'Coffin-Manson yaklaşımına göre ömür salınımın karesiyle ters orantılıdır: yaklaşık dörtte birine iner.' },
        ] },
      ],
    },
  ],
};
