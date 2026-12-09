// Tamir Atölyesi — Kopmuş yol ve kalkmış ped
import { svg, probe, meter, wire, text, small, tick } from './draw.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
const RHO = 1.72e-8; // bakır özdirenci, Ω·m
const T1OZ = 35e-6; // 1 oz bakır kalınlığı, m
const traceR = (wmm, lmm, t = T1OZ) => (RHO * lmm * 1e-3) / (wmm * 1e-3 * t);
const R_sig = traceR(0.25, 50); // 0,25 mm × 50 mm sinyal yolu
const R_pwr = traceR(1.0, 50); // 1 mm × 50 mm güç yolu
// IPC-2221 dış katman: I = 0,048 · ΔT^0,44 · A^0,725 (A: mil²)
const ipc = (wmm, dT, t = T1OZ) => 0.048 * dT ** 0.44 * ((wmm / 0.0254) * (t * 1e6 / 25.4)) ** 0.725;
const I_05 = ipc(0.5, 10);
const I_10 = ipc(1.0, 10);
const I_025 = ipc(0.25, 10);
// Emaye tel: çap → kesit, mΩ/cm, önerilen akım (6 A/mm² sürekli)
const J_SAFE = 6;
const wireRow = (d) => {
  const A = (Math.PI * d * d) / 4; // mm²
  const rPerCm = (RHO * 0.01) / (A * 1e-6) * 1000; // mΩ/cm
  return [d, A, rPerCm, A * J_SAFE];
};
const WIRES = [0.1, 0.15, 0.2, 0.3, 0.5, 0.8].map(wireRow);
// Örnek 1: 1,2 A taşıyan 0,5 mm yol
const I_EX = 1.2;
const A_need = I_EX / J_SAFE; // mm²
const d_need = Math.sqrt((4 * A_need) / Math.PI);
const d_pick = WIRES.find((w) => w[1] >= A_need)[0];
const A_pick = (Math.PI * d_pick * d_pick) / 4;
const L_EX = 25; // mm
const R_EX = (RHO * L_EX * 1e-3) / (A_pick * 1e-6);
const V_EX = I_EX * R_EX * 1000; // mV
const P_EX = I_EX * I_EX * R_EX * 1000; // mW
// Örnek 2: ikiye bölme ile arama
const SEG = 16;
const STEPS = Math.ceil(Math.log2(SEG));

// ---------------------------------------------------------------- şekiller
const pad = (x, y, lbl = '') => `<circle class="sk-s" cx="${x}" cy="${y}" r="7"/><circle class="sk-d" cx="${x}" cy="${y}" r="2"/>${lbl ? small(x, y + 20, lbl) : ''}`;
const via = (x, y, lbl = '') => `<circle class="sk-s" cx="${x}" cy="${y}" r="5"/><circle class="sk-s" cx="${x}" cy="${y}" r="1.8"/>${lbl ? small(x, y + 18, lbl) : ''}`;
const trace = (pts) => `<path class="sk-s" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" d="${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')}" style="stroke-width:5;opacity:.55"/>`;

const figProbe = svg(
  trace([[40, 130], [140, 130], [170, 100], [260, 100]]) +
    trace([[272, 100], [330, 100], [360, 130], [460, 130]]) +
    pad(40, 130, 'A: R1 bacağı') +
    via(200, 100, 'B: via') +
    via(330, 100) + small(330, 86, 'C: via') +
    pad(460, 130, 'D: LED anodu') +
    `<path class="w-dcp" d="M261 92 L271 108 M271 92 L261 108"/>` +
    small(266, 82, 'kopukluk') +
    probe(40, 130, true) +
    probe(200, 100, false) +
    wire('dc+', [[26, 108], [26, 40], [107, 40]]) +
    wire('dc-', [[186, 78], [186, 40], [133, 40]]) +
    meter(120, 40, 'Ω') +
    small(120, 66, 'A–B: 0,1 Ω, bip') +
    text(300, 30, 'Sıra: A–D → OL', 'start') +
    small(300, 46, 'A–B bip, B–D OL → kopuk B–D', 'start') +
    small(300, 59, 'B–C OL → kopuk B–C arası', 'start') +
    small(250, 182, 'Üstten görünüş: yol boyunca prob gezdirerek kopukluğu ikiye bölerek bul'),
  500,
  192,
);

// Kart kesiti: lak, bakır, FR4; kazınmış bölge
const figStack =
  svg(
    text(250, 16, 'Kart kesiti: lehim maskesi (lak) kazınıp bakır kalaylanır') +
      `<rect class="hb-fill" x="20" y="96" width="460" height="54"/><rect class="sk-s" x="20" y="96" width="460" height="54"/>` +
      small(250, 128, 'FR4 (cam elyaf + epoksi), 1,6 mm') +
      `<rect class="sk-d" x="60" y="88" width="150" height="8"/><rect class="sk-d" x="300" y="88" width="150" height="8"/>` +
      `<rect class="hb-zone" x="50" y="80" width="105" height="16"/><rect class="sk-s" x="50" y="80" width="105" height="16"/>` +
      `<rect class="hb-zone" x="355" y="80" width="105" height="16"/><rect class="sk-s" x="355" y="80" width="105" height="16"/>` +
      `<path class="sk-s" d="M155 80 V96 M355 80 V96"/>` +
      `<path class="hb-zone" d="M155 88 Q160 76 185 80 Q205 82 210 88 Z"/><path class="sk-s" d="M155 88 Q160 76 185 80 Q205 82 210 88"/>` +
      `<path class="hb-zone" d="M300 88 Q305 82 325 80 Q350 76 355 88 Z"/><path class="sk-s" d="M300 88 Q305 82 325 80 Q350 76 355 88"/>` +
      `<path class="w-dcp" d="M232 84 L244 96 M244 84 L232 96"/>` +
      small(238, 76, 'kopuk') +
      tick(95, 52, 95, 78) + small(95, 46, 'lehim maskesi') +
      tick(420, 52, 420, 78) + small(420, 46, 'lehim maskesi') +
      tick(185, 52, 185, 76) + small(185, 46, 'kazındı, kalay') +
      tick(325, 52, 325, 76) + small(325, 46, 'kazındı, kalay') +
      tick(60, 170, 80, 97) + small(60, 182, 'bakır yol 35 µm') +
      small(330, 182, 'kazıma uzunluğu her yanda 2–3 mm'),
    500,
    192,
  );

// Köprü teli onarımı (üstten)
const figJumper = svg(
  `<rect class="sk-s" x="30" y="60" width="70" height="95" rx="3"/>` + text(65, 112, 'U1') +
    [75, 95, 115, 135].map((y) => `<path class="sk-s" d="M100 ${y} H112"/>`).join('') +
    `<rect class="sk-s" x="112" y="70" width="16" height="10"/><rect class="sk-s" x="112" y="110" width="16" height="10"/><rect class="sk-s" x="112" y="130" width="16" height="10"/>` +
    `<rect class="hb-danger" x="114" y="84" width="18" height="10" transform="rotate(-14 123 89)"/><rect class="sk-s" x="114" y="84" width="18" height="10" transform="rotate(-14 123 89)"/>` +
    `<rect class="hb-zone" x="138" y="80" width="62" height="24" rx="8"/>` +
    trace([[146, 95], [250, 95], [290, 140], [360, 140]]) +
    `<path class="w-dcp" d="M136 90 L146 100 M146 90 L136 100"/>` +
    via(370, 140, 'hedef via / ped') +
    `<path class="w-dcp" d="M106 95 C140 40 220 40 250 95" style="stroke-dasharray:none"/>` +
    small(180, 34, 'emaye tel (0,1–0,2 mm)') +
    `<circle class="sk-d" cx="106" cy="95" r="3.5"/><circle class="sk-d" cx="250" cy="95" r="3.5"/>` +
    small(262, 90, 'kazınmış yol', 'start') +
    tick(156, 116, 134, 96) + small(158, 124, 'kalkmış ped', 'start') +
    tick(275, 160, 198, 103) + small(270, 172, 'UV lak / epoksi ile tel', 'start') + small(270, 184, 've ped sabitlenir', 'start') +
    small(450, 196, 'Üstten görünüş', 'end'),
  460,
  202,
);

// Via onarımı (kesit)
const figVia = svg(
  text(120, 16, 'Kopuk via') + text(380, 16, 'Tel geçirilmiş via') +
    [0, 260].map((ox) => {
      const cx = ox + 120;
      return `<rect class="hb-fill" x="${ox + 20}" y="70" width="${cx - 8 - ox - 20}" height="40"/><rect class="hb-fill" x="${cx + 8}" y="70" width="${ox + 220 - cx - 8}" height="40"/>` +
        `<path class="sk-s" d="M${ox + 20} 70 H${cx - 8} V110 H${ox + 20} M${ox + 220} 70 H${cx + 8} V110 H${ox + 220}"/>` +
        `<rect class="sk-d" x="${ox + 40}" y="65" width="${cx - 8 - ox - 40}" height="5"/><rect class="sk-d" x="${cx + 8}" y="110" width="${ox + 200 - cx - 8}" height="5"/>` +
        small(ox + 60, 58, 'üst yol') + small(ox + 180, 130, 'alt yol');
    }).join('') +
    `<path class="sk-s" d="M112 70 V84 M128 96 V110"/><path class="w-dcp" d="M112 86 V92 M128 84 V94"/>` +
    small(120, 150, 'kaplama korozyonla yenmiş') + small(120, 162, 'üst–alt arası OL') +
    `<path class="w-dcp" d="M380 48 V132" style="stroke-dasharray:none"/>` +
    `<path class="hb-zone" d="M366 70 Q380 58 394 70 Z"/><path class="hb-zone" d="M366 110 Q380 122 394 110 Z"/>` +
    `<path class="sk-s" d="M366 70 Q380 58 394 70 M366 110 Q380 122 394 110"/>` +
    small(380, 150, 'tel iki yüzde lehimli') + small(380, 162, 'üst–alt arası < 0,1 Ω'),
  500,
  172,
);

// ---------------------------------------------------------------- içerik
export default {
  sections: [
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        { p: `Baskılı devre kartındaki bakır yollar (iz, trace) parçaları birbirine bağlayan kablolardır. Bir yol koptuğunda o hattaki her şey kesilir: bir LED yanmaz, bir sensör okunmaz, bir düğme algılanmaz, bazen cihaz tamamen ölür. Kalkmış ped ise parçanın lehimlendiği bakır alanın karttan ayrılmasıdır; genelde ped ile yol arasındaki ince boyundan kopar ve aynı sonucu doğurur.` },
        { p: `Kullanıcının anlatımı çoğu zaman bir olaya bağlıdır: "Cihaz düştü, o günden beri ekran yok", "Soketi zorla taktım, artık şarj olmuyor", "Biri tamir etmeye çalıştı, sonra hiç açılmadı", "Su döküldü, kuruttum ama bir tuş çalışmıyor". Yani yol kopması kendiliğinden olmaktan çok **mekanik darbe, aşırı ısı, korozyon ya da aşırı akım** sonucudur.` },
        { h: 'Gözle ne görülür?' },
        { list: [
          `**İnce çatlak çizgi:** Özellikle kartın eğildiği yerlerde (vida delikleri çevresi, konnektör yakını, kartın köşeleri) lehim maskesinin altında saç teli inceliğinde bir çizgi. Işığı karttan geçirerek (arkadan fener tutarak) bakınca daha iyi görülür.`,
          `**Kalkmış ped:** Ped kartın yüzeyinden ayrılmış, havada duruyor ya da parçayla birlikte kopup gelmiş. Ped altında boş, pürüzlü epoksi görünür.`,
          `**Yanmış yol:** Aşırı akımda yol sigorta gibi davranır: kararmış, kabarmış maske, bazen tamamen buharlaşmış bakır. Bu bir **sonuçtur**; arkasında kısa devre vardır.`,
          `**Yeşil-mavi tuz ve kararmış via:** Korozyonun yediği yol ve viaların tipik görüntüsü (bkz. **Sıvı teması ve korozyon**).`,
          `**Kazıma izi, tornavida çizgisi:** Önceki tamircinin ya da montaj sırasında aletin kaydığı yer.`,
        ] },
        { table: { head: ['Yer', 'Neden kopar', 'Tipik cihaz'], rows: [
          ['Konnektör ve soket pedleri', 'Takıp çıkarma kuvveti pedi kaldırır', 'Telefon, kulaklık, kumanda'],
          ['Vida deliği çevresi', 'Fazla sıkma, kart eğilmesi', 'Dizüstü, oyun kolu'],
          ['Kart kenarı ve köşeler', 'Düşme, darbe', 'Uzaktan kumanda, ölçü aleti'],
          ['İnce yollar BGA/QFN yanında', 'Kart bükülmesi, ısıl stres', 'Akıllı cihaz kartları'],
          ['Güç yolları', 'Aşırı akım: yol sigorta gibi yanar', 'Motor sürücü, LED sürücü'],
          ['Pil yuvası çevresi', 'Pil akması (alkali sızıntı)', 'Oyuncak, kumanda, saat'],
        ] } },
        { p: `Yukarıdaki **3B tezgâhta** kopukluğun süreklilikle bulunmasını, lakın kazınıp köprü teliyle onarılmasını adım adım izleyebilirsin. **🔬 Simülatörde dene** düğmesiyle de LED + direnç devresindeki kopuk hattı ölçerek bulabilirsin.` },
      ],
    },
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        { p: `Bir kart yolu, FR4 (cam elyaf + epoksi) tabanın üstüne yapıştırılmış ince bir bakır şerittir. Standart kartta bakır kalınlığı **1 oz = 35 µm**'dir; yani bir saç telinin yarısı kadar. Bunun üstünde koruyucu **lehim maskesi (solder mask, halk arasında "lak")** bulunur. Bakırı karta tutan şey ince bir yapıştırıcı tabakası ve bakırın pürüzlü alt yüzüdür; bu bağ ısıyla zayıflar.` },
        { formula: 'R = ρ · L / (w · t)', where: 'ρ: bakır özdirenci 1,72·10⁻⁸ Ω·m, L: yol uzunluğu, w: yol genişliği, t: bakır kalınlığı (1 oz = 35 µm)' },
        { p: `Örneğin 0,25 mm genişliğinde, 50 mm uzunluğunda bir sinyal yolunun direnci ≈ **${fmt(R_sig * 1000, 0)} mΩ**, 1 mm genişliğinde aynı uzunlukta bir güç yolununki ≈ **${fmt(R_pwr * 1000, 0)} mΩ**'dur. Multimetrenin prob kabloları zaten 0,1–0,3 Ω gösterir; yani sağlam bir yol, multimetrede "neredeyse sıfır" ve **bip** demektir. Bu küçük direnç, kopukluk aramayı kolaylaştırır: OL ile 0 arasında ara değer çok azdır.` },
        { h: 'Kopma mekanizmaları' },
        { list: [
          `**Mekanik zorlama:** Kart eğildiğinde en çok ince yollar ve sert parçaların (seramik kondansatör, BGA) yanındaki yollar zorlanır. Bakır sünektir ama 35 µm'lik şerit, tekrarlanan bükülmede yorulup çatlar.`,
          `**Aşırı ısı ve uzun lehimleme:** Havya pedin üstünde 5 saniyeden uzun kalırsa ya da çok yüksek sıcaklık kullanılırsa yapıştırıcı yumuşar, ped kalkar. Söküm sırasında parçayı lehim tam erimeden çekmek pedi de koparır.`,
          `**Aşırı akım:** Bir yol, kesitine göre belli akımı taşır. Kısa devrede yol eriyerek kopar; burada yolun kendisi değil, **onu yakan kısa devre** asıl arızadır.`,
          `**Korozyon:** Nem ve iyonik kirlilik bakırı çözer; özellikle gerilim altındaki yollarda (elektrokimyasal göç) birkaç gün içinde ince yollar ve via kaplamaları tamamen yenebilir.`,
          `**Üretim hatası:** Aşırı aşındırılmış (incelmiş) yol, via kaplamasında boşluk. Bunlar genelde ısıl döngüyle zamanla açığa çıkar.`,
        ] },
        { h: 'Bir yol ne kadar akım taşır?' },
        { p: `Kaba bir kural olarak dış katmandaki yol için IPC-2221 ilişkisi kullanılır. 10 °C sıcaklık artışına izin verilirse 1 oz bakırda: 0,25 mm yol ≈ **${fmt(I_025, 2)} A**, 0,5 mm yol ≈ **${fmt(I_05, 2)} A**, 1 mm yol ≈ **${fmt(I_10, 2)} A** taşır. Onarımda kullanacağın köprü telini bu akıma göre seçeceksin.` },
        { formula: 'I = 0,048 · ΔT<sup>0,44</sup> · A<sup>0,725</sup>', where: 'I: akım (A), ΔT: izin verilen sıcaklık artışı (°C), A: yol kesiti (mil², 1 mil = 0,0254 mm); dış katman için' },
        { h: 'Zincirleme arızalar' },
        { p: `Kopuk bir toprak yolu, akımın başka bir yoldan (ör. bir sinyal hattı ya da entegrenin koruma diyotları üzerinden) dönmesine yol açar ve o parçaları bozabilir. Kopuk bir geri besleme yolu (ör. regülatörün FB hattı) çıkış gerilimini kontrolsüz yükseltip arkadaki bütün entegreleri yakabilir. Tersine, yanmış bir güç yolu genellikle bir **kısa devrenin sonucudur**: yolu onarıp enerji verirsen aynı kısa devre bu sefer köprü telini ya da başka bir yolu yakar.` },
        { box: 'note', title: 'Kök neden', text: `Yolu onarmadan önce sor: Neden koptu? Darbe ve eğilme ise kartın montajını (eksik vida, destek) düzelt. Isı ise önceki lehimleme hatasıdır, dikkat et. Yanma ise yolun ucundaki parçalarda kısa devre ara (bkz. **Kısa devre MOSFET, transistör ve köprü diyot**, **Entegre (IC) arızası**). Korozyon ise tüm kartı temizlemeden tek yolu onarmak yetmez.` },
      ],
    },
    {
      id: 'hazirlik',
      title: 'Aletler, malzeme ve güvenlik',
      blocks: [
        { table: { head: ['Alet / malzeme', 'Ne için', 'Not'], rows: [
          ['Multimetre (süreklilik ve 200 Ω kipi)', 'Kopukluğu bulmak', 'İnce uçlu ya da iğne prob kullan'],
          ['Büyüteç / USB mikroskop, arkadan ışık', 'Çatlak ve kalkmış pedi görmek', 'Kartı ışığa tutmak işe yarar'],
          ['Neşter (bistüri) ya da fiber kalem', 'Lehim maskesini kazımak', 'Bakırı kesmeden, yüzeyden'],
          ['Emaye (vernikli) bakır tel 0,1–0,5 mm', 'Köprü teli', 'Isıyla soyulan (lehimlenebilir) tür ideal'],
          ['Ucu ince havya (0,4–1 mm konik/bıçak)', 'Kalaylama ve köprü lehimi', 'Sıcaklık 300–340 °C'],
          ['Flux (jel/kalem) ve ince lehim teli (0,3–0,5 mm)', 'Temiz ıslanma', 'Az lehim, çok flux'],
          ['UV ile sertleşen lehim maskesi + UV lamba', 'Teli ve pedi sabitlemek, yalıtmak', 'Epoksi yapıştırıcı alternatif'],
          ['Kapton bant', 'Çevredeki parçaları korumak', 'Isıya dayanıklı'],
          ['İzopropil alkol (IPA %99), fırça', 'Yüzeyi temizlemek', 'Lak kazımadan önce ve sonra'],
          ['Cımbız, kart tutucu', 'Teli yerleştirmek', 'Antistatik cımbız'],
        ] } },
        { h: 'İşe başlamadan güvenlik' },
        { steps: [
          `Cihazı enerjisiz bırak: fişi çek, bataryalı cihazda batarya konnektörünü ayır. Şebekeli kartta bulk kondansatörün (≈ 325 V DC) boşaldığını ölçerek doğrula.`,
          `Süreklilik ve direnç ölçümleri **yalnız enerjisiz** devrede yapılır. Enerjili devrede ohm kipi hem yanlış sonuç verir hem multimetreyi bozabilir.`,
          `Neşterle her zaman kendinden uzağa ve kısa hareketlerle kazı; kartı mengeneye ya da tutucuya sabitle, elinde tutma.`,
          `UV lamba göze zararlıdır: doğrudan bakma, mümkünse UV koruyucu gözlük kullan. UV lak ve epoksi ciltle temas etmesin, eldiven giy.`,
          `Kazıma tozu (cam elyaf + epoksi) cilde ve akciğere zararlıdır; fiber kalem kullanıyorsan tozu fırçayla değil IPA'lı bezle al.`,
          `ESD: kart üstündeki entegreler hassastır; bileklik tak, antistatik altlık kullan.`,
        ] },
        { box: 'warn', title: 'Şebeke tarafındaki yollar', text: `Primer (230 V) tarafında kopmuş bir yolu onarırken **yalıtım mesafesine (creepage)** dikkat et: köprü teli primer ile sekonder arasındaki yalıtım boşluğunu asla kısaltmamalı, kartta açılmış yarıkların (slot) üstünden geçmemeli. Bu boşluk kullanıcıyı şebekeden koruyan şeydir; emin değilsen kartı değiştir.` },
      ],
    },
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        { p: `Kopuk yol aramanın temeli basittir: bir hattın iki ucu arasında süreklilik (bip) olmalı. Zorluk, hattın nereden nereye gittiğini bilmek ve kopuk noktayı hızla daraltmaktır.` },
        { fig: figProbe, caption: 'Şekil 1 — Yol boyunca süreklilik ölçümü: uçtan uca OL çıkarsa ara noktalarla (via, parça bacağı) aralığı ikiye bölerek kopukluğu bul.' },
        { h: 'Ölçüm sırası' },
        { steps: [
          `**Hattı tanı:** Şema varsa izle; yoksa yolu gözle takip et. Çok katmanlı kartta yol bir viadan iç katmana girebilir; arkadan ışık tutmak ya da şemadaki parça bağlantılarını kullanmak gerekir.`,
          `**Multimetreyi süreklilik (buzzer) kipine al.** Probları birbirine değdir: bip ve 0,1–0,3 Ω görmelisin (prob direnci). Bu değeri aklında tut.`,
          `**Uçtan uca ölç:** Kırmızı probu hattın başındaki parça bacağına (ör. R1'in ucu, A), siyahı sonundakine (ör. LED anodu, D) koy. Sağlam: bip, prob direncinin üstüne birkaç mΩ. Arızalı: **OL**.`,
          `**Ped mi, bacak mı?** Probu pedin kendisine değil, parçanın bacağına değdir. Ped kalkmışsa ya da bacak pedden ayrılmışsa pedde bip alıp bacakta almazsın; bu fark lehim/ped sorununu yoldan ayırır.`,
          `**İkiye böl:** Hattın ortasına yakın bir erişim noktası (via, test noktası, ara parça bacağı) seç. A–B bip, B–D OL ise kopukluk B ile D arasındadır. Her ölçümde aralık yarıya iner.`,
          `**Lakın altına gir:** Ara noktalar yetersizse ince iğne probu lehim maskesine bastırarak deldirebilirsin (çok hafif, yalnız gerekli yerde) ya da neşterle küçük bir pencere aç.`,
          `**Aralıklı kopukluk:** Bip var ama kartı eğince kesiliyorsa yol çatlaktır. Probları bağlı tutarken kartı hafifçe bük ya da kopukluk şüpheli bölgeye plastik çubukla bas.`,
          `**Komşu hatlarla kısa devre kontrolü:** Korozyon ya da yanmış bölgede kopukluğun yanında komşu yollar arasında kısa devre (bip ya da birkaç kΩ) olabilir; onu da ölç.`,
        ] },
        { table: { head: ['Ölçüm', 'Sağlam', 'Arızalı'], rows: [
          ['Süreklilik: yolun iki ucu', 'Bip, 0,1–0,3 Ω (prob dahil)', 'OL, bip yok'],
          [`Direnç: 0,25 mm × 50 mm yol`, `≈ ${fmt(R_sig * 1000, 0)} mΩ + prob`, 'OL ya da birkaç Ω (çatlak/korozyon)'],
          ['Pedden bacağa', 'Bip', 'OL: ped kalkmış ya da lehim kopuk'],
          ['Via üst yüz ↔ alt yüz', 'Bip', 'OL: via kaplaması kopmuş'],
          ['Komşu iki yol arası', 'OL (ya da devreye göre yüksek değer)', 'Bip ya da düşük kΩ: köprü, korozyon'],
          ['Enerjili hatta gerilim (ör. 5 V)', 'Hat boyunca her yerde 5,00 V', 'Kopukluğun ötesinde 0 V ya da yüzer'],
        ] } },
        { box: 'tip', title: 'Enerjili gerilim takibi', text: `Bazı durumlarda (ör. güç hattında) kartı akım sınırlı beslemeyle çalıştırıp hattın üstünde gerilim takip etmek daha hızlıdır: kopukluğun öncesinde besleme gerilimi, sonrasında 0 V ya da belirsiz (yüzen) bir değer görürsün. Siyah probu toprağa sabitle, kırmızıyla hattı izle.` },
        { example: {
          title: 'İkiye bölerek kopukluk arama',
          q: `Uzun bir sinyal hattında ${SEG} erişim noktası (via ve parça bacakları) var; uçtan uca OL çıkıyor. En kötü durumda kaç ölçümde kopuk aralığı bulursun?`,
          given: [`${SEG} eşit aralık`, 'Her ölçüm aralığı yarıya indirir'],
          steps: [
            `Sırayla tek tek denersen en kötü durumda ${SEG - 1} ölçüm gerekir.`,
            `İkiye bölmede her ölçüm şüpheli aralığı yarıya indirir: ${SEG} → ${SEG / 2} → ${SEG / 4} → ${SEG / 8} → 1.`,
            `Gerekli ölçüm sayısı log₂(${SEG}) = ${STEPS}.`,
          ],
          result: `${STEPS} ölçümde kopuk aralık bulunur; sonra o aralıkta büyüteçle çatlağı ararsın.`,
        } },
      ],
    },
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        { p: `Onarımda üç yöntem vardır: kısa çatlakta **lehimle köprüleme**, uzun ya da hasarlı bölgede **köprü teli (jumper)**, ped kaybında **teli doğrudan parça bacağına** bağlamak. Hangisini seçersen seç, temel işlem aynıdır: lak kazınır, bakır temizlenir, kalaylanır, bağlantı yapılır, üstü yalıtılıp sabitlenir.` },
        { fig: figStack, caption: 'Şekil 2 — Kart kesiti: kopuk yolun iki yanında lehim maskesi 2–3 mm kazınır, açılan bakır flux ile kalaylanır.' },
        { h: 'A) Kopuk yolun köprülenmesi' },
        { steps: [
          `Bölgeyi IPA ile temizle; korozyon varsa önce tamamen temizle (bkz. **Sıvı teması ve korozyon**). Çevredeki parçaları kapton bantla koru.`,
          `Neşterin ucunu yatık tutarak kopukluğun her iki yanında lehim maskesini 2–3 mm kazı. Amaç maskeyi almak, bakırı kesmek değil: bakır parlak somon rengi görününce dur. Fiber kalem de kullanılabilir.`,
          `Açılan bakıra flux sür, havya 300–340 °C'de, ucuna çok az lehim alıp bakırı **kalayla**. İnce, düzgün bir kalay tabakası oluşmalı; bakır yüzeyi ıslanmıyorsa biraz daha kazı ve flux ekle.`,
          `Çok kısa (< 0,5 mm) çatlakta yalnız lehimle köprü kurulabilir; ama bu kırılgandır. Daha güvenli olan, kalaylanmış iki bölge arasına kısa bir **tel** yatırmaktır.`,
          `Emaye telin ucunu havya ile ısıtarak (lehimlenebilir emaye) ya da neşterle kazıyarak 1–2 mm soy, kalayla.`,
          `Teli yolun üstüne yatır, bir ucu lehimle, sonra gergin ama zorlamadan diğer ucu lehimle. Tel kalaylı bakırın üstünde en az 1,5–2 mm boyunca yatmalı (yeterli temas ve mekanik tutunma).`,
          `Fazla teli neşterle kes; flux artığını IPA ile temizle.`,
          `Süreklilik ölç (bip), komşu yollarla kısa devre olmadığını kontrol et.`,
          `Onarımın üstüne **UV lehim maskesi** sür, UV lambayla 1–3 dakika sertleştir. Bu hem yalıtır hem teli sabitler.`,
        ] },
        { fig: figJumper, caption: 'Şekil 3 — Kalkmış ped onarımı: emaye tel entegre bacağından yolun kazınmış ve kalaylanmış bakırına; tel ve ped UV lak ya da epoksi ile sabitlenir.' },
        { h: 'B) Kalkmış ped' },
        { steps: [
          `Ped hâlâ yoluna bağlı ama karttan kalkmışsa: kalkmış pedi ve altını IPA ile temizle, altına çok ince bir tabaka epoksi ya da UV lak sür, pedi cımbızla yerine bastır ve sertleştir. Sonra parçayı **çok kısa** temasla lehimle.`,
          `Ped tamamen kopmuşsa: pedin bağlı olduğu yolu bul (ya da şemadan hattı takip et, en yakın via/parça bacağı). O noktanın lakını kazı ve kalayla.`,
          `Parçayı yerine koy. Emaye teli parçanın bacağına doğrudan lehimle, diğer ucunu kalaylanmış yola ya da viaya götür.`,
          `İsteğe bağlı: hazır yapıştırmalı yedek ped (bakır folyo ped) kullanılabilir; yeri temizlenir, ped epoksiyle yapıştırılır, yola küçük bir çıkıntısıyla lehimlenir.`,
          `Konnektör gibi mekanik kuvvet gören parçada yalnız tele güvenme: gövdeyi ve tutma bacaklarını epoksi ile karta sabitle.`,
        ] },
        { h: 'C) Via onarımı' },
        { fig: figVia, caption: 'Şekil 4 — Kaplaması kopmuş via: deliğe ince tel geçirilip iki yüzde lehimlenir.' },
        { p: `Via, katmanlar arası geçiş deliğidir ve iç yüzü bakırla kaplanmıştır. Korozyon ya da ısıl stresle bu kaplama kopabilir; üst yüzden alt yüze OL ölçersin. Onarım: viayı flux ve havyayla açıp (gerekirse 0,3 mm matkapla temizleyip) içinden 0,1–0,2 mm çıplak ya da soyulmuş tel geçir, iki yüzde de lehimle, fazlasını kes. Via iç katmana bağlanıyorsa bu yöntem iç katmana bağlantıyı garanti etmez; o durumda iç katmandaki hattın vardığı parça bacağına dışarıdan tel çek.` },
        { h: 'Köprü teli seçimi' },
        { table: { head: ['Tel çapı', 'Kesit', 'Direnç', `Sürekli akım (${J_SAFE} A/mm²)`, 'Kullanım'], rows: WIRES.map(([d, A, r, I], i) => [
          `${fmt(d, 2)} mm`,
          `${fmt(A, 4)} mm²`,
          `${fmt(r, 0)} mΩ/cm`,
          I < 1 ? `${fmt(I * 1000, 0)} mA` : `${fmt(I, 1)} A`,
          ['İnce sinyal, I²C, düğme', 'Sinyal, LED', 'Sinyal, küçük besleme', '3,3/5 V besleme hattı', 'Güç yolu, 1 A civarı', 'Yüksek akım, motor/şarj'][i],
        ]) } },
        { p: `Kısa (1–2 cm) ve açık havadaki köprü telleri bu değerlerin yaklaşık iki katını taşıyabilir; ama tel lakın altında ya da sıkışık bir yerdeyse tabloyu kullan. Yüksek frekanslı ya da hassas analog hatlarda (anten, RF, ses girişi) teli mümkün olduğunca kısa tut ve yolu takip ettir; uzun ve havada duran tel gürültü toplar.` },
        { calc: {
          title: 'Köprü teli: direnç, gerilim düşümü ve ısınma',
          inputs: [
            { k: 'd', label: 'Tel çapı', v: 0.3, unit: 'mm' },
            { k: 'l', label: 'Tel uzunluğu', v: 20, unit: 'mm' },
            { k: 'i', label: 'Hattın akımı', v: 0.5, unit: 'A' },
          ],
          out: (v) => {
            const d = Number(v.d);
            const l = Number(v.l);
            const i = Number(v.i);
            if (!(d > 0) || d > 3) return 'Tel çapını 0,05–3 mm arasında gir.';
            if (!(l > 0) || l > 1000) return 'Uzunluğu 1–1000 mm arasında gir.';
            if (!(i >= 0) || i > 50) return 'Akımı 0–50 A arasında gir.';
            const A = (Math.PI * d * d) / 4;
            const R = (RHO * l * 1e-3) / (A * 1e-6);
            const J = i / A;
            const verdict = J <= J_SAFE ? 'uygun' : J <= 2 * J_SAFE ? (l <= 20 ? 'kısa ve açıkta kalırsa kabul edilebilir' : 'sınırda: bir kalın tel seç') : 'yetersiz: daha kalın tel ya da paralel iki tel kullan';
            return `Kesit ${fmt(A, 4)} mm², direnç ${fmt(R * 1000, 1)} mΩ, gerilim düşümü ${fmt(i * R * 1000, 1)} mV, ısı ${fmt(i * i * R * 1000, 1)} mW. Akım yoğunluğu ${fmt(J, 1)} A/mm² → ${verdict}.`;
          },
        } },
        { example: {
          title: 'Yanmış güç yolu için tel seçimi',
          q: `Bir motor sürücü kartında 0,5 mm genişliğinde güç yolu yanmış; hat sürekli ${fmt(I_EX, 1)} A taşıyor. Kısa devre bulunup giderildi. ${L_EX} mm'lik köprü için hangi emaye teli seçersin?`,
          given: [`I = ${fmt(I_EX, 1)} A`, `Güvenli akım yoğunluğu ${J_SAFE} A/mm²`, `Tel boyu ${L_EX} mm`],
          steps: [
            `Gereken kesit: A = I / J = ${fmt(I_EX, 1)} / ${J_SAFE} = ${fmt(A_need, 3)} mm².`,
            `Çap: d = √(4A/π) ≈ ${fmt(d_need, 2)} mm. Tablodan bir üst standart çap: ${fmt(d_pick, 2)} mm.`,
            `Tel direnci: R = ρ · L / A = 1,72·10⁻⁸ · ${fmt(L_EX / 1000, 3)} / ${fmt(A_pick, 4)}·10⁻⁶ ≈ ${fmt(R_EX * 1000, 1)} mΩ.`,
            `Gerilim düşümü ${fmt(V_EX, 1)} mV, ısı ${fmt(P_EX, 1)} mW: ihmal edilebilir.`,
            `Karşılaştırma: orijinal 0,5 mm yol IPC'ye göre 10 °C artışta ≈ ${fmt(I_05, 2)} A taşıyordu; yanması aşırı akımın (kısa devrenin) kanıtıdır.`,
          ],
          result: `${fmt(d_pick, 2)} mm emaye tel yeterlidir. Kısa devrenin kaynağı giderilmeden yeni tel de yanar.`,
        } },
      ],
    },
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        { steps: [
          `**Süreklilik:** Onarılan hattın iki ucu (parça bacağından parça bacağına) arasında bip ve prob direncine yakın değer. Ölçümü pedde değil bacakta yap.`,
          `**Komşu hatlar:** Onarımın her iki yanındaki komşu yollara karşı OL (ya da devrenin olağan yüksek değeri). Kalay ya da tel ucu komşu yola taşmış olabilir.`,
          `**Mekanik test:** Teli cımbızla çok hafif dürt; oynamamalı. Kartı hafifçe eğerken sürekliliği izle: bip kesilmemeli.`,
          `**Besleme hattının kısa devresi:** Besleme girişleri arasında direnç ölç; tamir öncesi değerle aynı olmalı.`,
          `**İlk enerji:** Ayarlı güç kaynağında akım sınırını düşük tut (beklenen boşta akımın 1,5 katı). Güç yolunu onardıysan akım sınırını yavaş yavaş normal yüke çıkar.`,
          `**Gerilim takibi:** Enerji verdikten sonra hattın iki ucunda gerilimi ölç: güç hattında fark birkaç mV'u geçmemeli.`,
          `**Isınma:** Güç yolu onarımında 15–30 dakika yük altında çalıştır; köprü teli elle tutulamayacak kadar ısınmamalı (termal kamerada çevreden en fazla 10–20 °C sıcak).`,
          `**Fonksiyon testi:** Hattın taşıdığı işlevi (LED, düğme, sensör, haberleşme) gerçekten dene.`,
        ] },
        { table: { head: ['Kontrol', 'Geçer', 'Kalır'], rows: [
          ['Bacak ↔ bacak süreklilik', 'Bip, < 0,5 Ω (prob dahil)', 'OL, zıplayan değer'],
          ['Komşu hatlar', 'OL', 'Bip / düşük direnç'],
          ['Yükte gerilim farkı (güç hattı)', '< 20 mV', 'Yüzlerce mV, artan'],
          ['Tel sıcaklığı (yükte 30 dk)', 'Çevre + < 20 °C', 'Elle tutulamayacak kadar sıcak'],
          ['Eğme testi', 'Süreklilik kesintisiz', 'Kesilme'],
        ] } },
      ],
    },
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        { box: 'mistake', title: 'Pedi havya ile pişirmek', text: `Lehim erimiyor diye havyayı pedin üstünde 10 saniye tutmak, yapıştırıcıyı yakıp pedi kaldırmanın en kesin yoludur. Flux kullan, uç ölçüsünü büyüt, kısa ve tekrarlı temaslarla çalış; pedin soğumasına izin ver.` },
        { box: 'mistake', title: 'Parçayı lehim erimeden çekmek', text: `Sökerken lehim tam erimeden parçayı çekmek pedi de koparır. Çok bacaklı parçada lehimi önce tamamen al (fitil, pompa) ya da sıcak havayla tüm bacakları aynı anda erit; parça kendiliğinden kalkmalı.` },
        { box: 'mistake', title: 'Bakırı neşterle kesmek', text: `Lakı kazırken bastırmak bakırı inceltir ya da keser; yeni bir kopukluk yaratırsın. Neşteri yatık tut, hafif ve çok sayıda geçişle çalış.` },
        { box: 'mistake', title: 'Yanmış yolu kalın telle köprüleyip enerji vermek', text: `Yanmış yol bir **sigorta** gibi çalışmıştır. Kalın telle köprüleyip enerji verirsen arkadaki kısa devre bu sefer MOSFET'i, entegreyi ya da kartın başka bir yerini yakar. Önce kısa devreyi bul, sonra akım sınırlı beslemeyle dene.` },
        { box: 'mistake', title: 'Yalıtımsız tel bırakmak', text: `Çıplak ya da emayesi kazınmış köprü teli zamanla komşu parçaya değer ya da nem toplar. Onarımı UV lak ya da epoksi ile kapat.` },
        { h: 'Tamir mi, değişim mi?' },
        { list: [
          `**Tek-iki kopuk yol, kalkmış ped:** Neredeyse her zaman tamire değer.`,
          `**BGA altındaki pedler kalkmış:** Mikroskop, ince tel ve sabır ister; uzmanlık işi. Cihazın değeri düşükse kart değişimi daha mantıklı.`,
          `**İç katmandaki kopukluk:** Dışarıdan tel çekilerek atlatılabilir ama hattın nereye gittiğini bilmek için şema gerekir.`,
          `**Geniş yanık, kömürleşmiş FR4:** Kömürleşmiş epoksi iletkendir; temizlenmezse kaçak akım sürer. Şebeke tarafında ise kart mutlaka değişmeli.`,
          `**Yüksek hızlı hatlar (USB 3, HDMI, RAM):** Empedans kontrollüdür; tel onarımı çoğu zaman çalışmaz ya da sorunlu çalışır.`,
        ] },
        { h: 'Önleme' },
        { list: [
          `Kartı vidalarken sırayla ve aşırı sıkmadan vidala; eksik vida bırakma, kart eğilir.`,
          `Konnektörlü cihazlarda kabloyu soketten açılı çekme; ağır kablonun soketi aşağı çekmesine izin verme.`,
          `Lehimlemede doğru sıcaklık ve flux kullan; çok bacaklı parçayı sıcak havayla sök.`,
          `Pilli cihazlarda uzun süre kullanmayacaksan pilleri çıkar; pil akması yolları yer.`,
        ] },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'Kart yolu 35 µm kalınlığında bakır şerittir; sağlam yol multimetrede bip ve prob direncine yakın değer gösterir, kopuk yol OL.',
          'Kopmanın nedenleri: eğilme ve darbe, aşırı ısı (uzun lehimleme), aşırı akım (kısa devre), korozyon.',
          'Kopukluk uçtan uca ölçüp ara noktalarla aralığı ikiye bölerek bulunur; ölçüm bacakta yapılır, pedde değil.',
          'Onarımda lak 2–3 mm kazınır, bakır flux ile kalaylanır, emaye tel lehimlenir, üstü UV lak ya da epoksi ile kapatılır.',
          'Tel çapı akıma göre seçilir: güvenli sürekli akım yaklaşık 6 A/mm².',
          'Kalkmış ped epoksiyle sabitlenir ya da tel doğrudan parça bacağına bağlanır; kopuk viadan tel geçirilir.',
          'Yanmış yol bir sonuçtur: arkasındaki kısa devre bulunmadan köprülenip enerji verilmez.',
          'Şebeke tarafında yalıtım mesafesi korunur; kömürleşmiş kart değiştirilir.',
        ] },
        { check: [
          { q: 'Sağlam bir 0,25 mm × 50 mm yolun direnci yaklaşık nedir, multimetrede ne görürsün?', a: `≈ ${fmt(R_sig * 1000, 0)} mΩ; multimetre prob direnciyle birlikte 0,1–0,3 Ω civarı ve bip gösterir.` },
          { q: 'Pedde bip alıyorsun ama parça bacağında OL. Bu neyi gösterir?', a: 'Yol sağlam; sorun ped ile bacak arasında: lehim kopuk ya da ped kalkmış/parçadan ayrılmış.' },
          { q: `${SEG} erişim noktalı bir hatta kopukluğu ikiye bölme ile en çok kaç ölçümde bulursun?`, a: `log₂(${SEG}) = ${STEPS} ölçüm.` },
          { q: 'Lehim maskesini kazırken nelere dikkat edersin?', a: 'Neşteri yatık tutup hafif geçişlerle yalnız maskeyi alırım; bakır somon rengi görününce dururum. Her yanda 2–3 mm açarım, sonra flux ile kalaylarım.' },
          { q: '1 A taşıyan bir hat için hangi çapta emaye tel seçersin?', a: `Gereken kesit 1 / ${J_SAFE} ≈ ${fmt(1 / J_SAFE, 3)} mm²; çap ≈ ${fmt(Math.sqrt((4 / J_SAFE) / Math.PI), 2)} mm, yani 0,5 mm tel uygundur.` },
          { q: 'Yanmış bir güç yolunu bulduğunda ilk ne yaparsın?', a: 'Yolu yakan kısa devreyi ararım: yolun ucundaki parçalarda (MOSFET, kondansatör, entegre) besleme–toprak arası direnç ölçerim. Kısa devre giderilmeden yolu köprüleyip enerji vermem.' },
          { q: 'Via kaplaması kopmuşsa nasıl onarırsın?', a: 'Viayı temizler, içinden ince tel geçirip iki yüzde lehimlerim. Via iç katmana gidiyorsa iç katmandaki hattın vardığı parça bacağına dışarıdan tel çekerim.' },
          { q: 'Şebeke tarafındaki bir yolu onarırken neden dikkatli olmalısın?', a: 'Köprü teli primer ile sekonder arasındaki yalıtım mesafesini (creepage) kısaltırsa kullanıcı şebeke gerilimine maruz kalabilir. Tel yarıkların üstünden geçmemeli; kömürleşmiş kart değiştirilmelidir.' },
        ] },
      ],
    },
  ],
};
