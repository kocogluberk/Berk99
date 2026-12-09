// Elektrikçinin El Kitabı — Özel yerler ve sistemler
import { svg, wire, dot, text, small, arrow, mcb, socket } from './draw.js';

const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
const SQ3 = Math.sqrt(3);

// ---------------------------------------------------------------- hesaplanan değerler
// FV string: 550 W panel, Voc 49,5 V, Vmp 41,5 V, Isc 13,9 A
const PV = { voc: 49.5, vmp: 41.5, isc: 13.9, pw: 550, kVoc: -0.27, kVmp: -0.35, tMin: -10, tHot: 70, n: 16, vMax: 1000, mpLo: 200, mpHi: 850 };
PV.vocCold = PV.voc * (1 + (PV.kVoc / 100) * (PV.tMin - 25));
PV.vmpHot = PV.vmp * (1 + (PV.kVmp / 100) * (PV.tHot - 25));
PV.vmpCold = PV.vmp * (1 + (PV.kVmp / 100) * (PV.tMin - 25));
PV.nMax = Math.floor(PV.vMax / PV.vocCold);
PV.nMin = Math.ceil(PV.mpLo / PV.vmpHot);
PV.strVocCold = PV.vocCold * PV.n;
PV.strVocStc = PV.voc * PV.n;
PV.strVmpHot = PV.vmpHot * PV.n;
PV.strVmpCold = PV.vmpCold * PV.n;
PV.kwp = (PV.n * PV.pw) / 1000;
PV.iDc = PV.isc * 1.25;

// Elektrikli araç şarjı
const EV1 = 7400 / 230;
const EV3 = 11000 / (SQ3 * 400);
const EV22 = 22000 / (SQ3 * 400);
const EVL = 25;
const evDu = (S) => ((2 * EVL * EV1) / (56 * S * 230)) * 100;
const EV_DU4 = evDu(4);
const EV_DU6 = evDu(6);
const EV3_DU = ((SQ3 * EV3 * 40) / (56 * 4 * 400)) * 100;

// UPS akü süresi
const U = { P: 600, Ub: 24, Ah: 100, eta: 0.9, use: 0.8 };
U.E = U.Ub * U.Ah;
U.t = (U.E * U.use * U.eta) / U.P;
const U2 = { P: 400, t: 2, Ub: 24, eta: 0.9, use: 0.8 };
U2.Ah = (U2.P * U2.t) / (U2.Ub * U2.eta * U2.use);
U2.std = [7, 9, 12, 18, 26, 40, 55, 65, 80, 100, 150, 200].find((x) => x >= U2.Ah);

// Jeneratör kaba boyutlandırma
const G = { load: 8, motor: 2.2, kStart: 6 };

// ---------------------------------------------------------------- şekiller
// Şekil 1: banyo bölgeleri — yandan görünüş
const FIG_BATH_SIDE = (() => {
  const s = 80, floor = 240, x0 = 40;
  const zTop = floor - 2.25 * s;
  const tubR = x0 + 1.7 * s;
  const rim = floor - 0.55 * s;
  const z2 = tubR + 0.6 * s;
  let g = '';
  g += `<rect class="hb-zone" x="${x0}" y="${zTop}" width="${tubR - x0}" height="${rim - zTop}"/>`;
  g += `<rect class="hb-fill" x="${tubR}" y="${zTop}" width="${z2 - tubR}" height="${floor - zTop}"/>`;
  g += `<rect class="hb-danger" x="${x0 + 4}" y="${rim + 4}" width="${tubR - x0 - 8}" height="${floor - rim - 8}" rx="6"/>`;
  g += `<path class="sk-s" d="M${x0} ${rim} H${tubR} V${floor} M${x0 + 4} ${rim} V${floor - 6} Q${x0 + 4} ${floor - 4} ${x0 + 10} ${floor - 4} H${tubR - 10} Q${tubR - 4} ${floor - 4} ${tubR - 4} ${floor - 6} V${rim}"/>`;
  g += `<path class="sk-s" d="M${x0} 24 V${floor} M10 ${floor} H470"/>` + `<path class="sk-s hb-dash" d="M${x0} 28 H470"/>` + small(466, 22, 'tavan', 'end');
  g += `<path class="sk-s hb-dash" d="M${x0} ${zTop} H${z2}"/>`;
  g += text((x0 + tubR) / 2, (zTop + rim) / 2 + 4, 'Bölge 1') + text((x0 + tubR) / 2, (rim + floor) / 2 + 4, '0') + text((tubR + z2) / 2, (zTop + floor) / 2 + 4, '2');
  g += text(340, (zTop + floor) / 2 - 10, 'bölge dışı');
  g += arrow(z2 + 22, floor - 2, z2 + 22, zTop + 2) + small(z2 + 28, (zTop + floor) / 2 + 30, '2,25 m', 'start');
  g += arrow(tubR + 2, zTop - 12, z2 - 2, zTop - 12) + small((tubR + z2) / 2, zTop - 18, '0,6 m');
  g += socket(400, 150) + small(400, 180, 'priz: bölgelerin dışında,') + small(400, 192, '30 mA RCD ile');
  g += `<path class="sk-s" d="M${x0} 92 H${x0 + 14} M${x0 + 14} 86 V98"/>` + small(x0 + 18, 84, 'duş başlığı', 'start');
  return svg(g, 480, 256);
})();

// Şekil 2: banyo bölgeleri — üstten görünüş
const FIG_BATH_TOP = (() => {
  const s = 60;
  let g = '';
  // Sol: küvet
  const x0 = 20, y0 = 34;
  const tw = 1.7 * s, th = 0.75 * s, b = 0.6 * s;
  g += small(110, 18, 'Küvet (köşede)');
  g += `<rect class="hb-fill" x="${x0}" y="${y0}" width="${tw + b}" height="${th + b}"/>`;
  g += `<rect class="hb-zone" x="${x0}" y="${y0}" width="${tw}" height="${th}"/>`;
  g += `<rect class="sk-s" x="${x0}" y="${y0}" width="${tw}" height="${th}" rx="6"/>`;
  g += `<path class="sk-s" d="M${x0} ${y0} H220 M${x0} ${y0} V200"/>`;
  g += text(x0 + tw / 2, y0 + th / 2 + 4, '0 / 1');
  g += text(x0 + tw + b / 2, y0 + th / 2 + 4, '2');
  g += arrow(x0 + tw + 2, y0 + th + b / 2, x0 + tw + b - 2, y0 + th + b / 2) + small(x0 + tw + b / 2, y0 + th + b + 14, '0,6 m');
  g += small(x0 + 6, y0 + th + b + 34, 'küvet içi 0, üstü 1;', 'start') + small(x0 + 6, y0 + th + b + 47, 'açık kenarlardan 0,6 m: 2', 'start');
  // Sağ: teknesiz duş
  const cx = 360, cy = 34, r = 1.2 * s;
  g += small(360, 18, 'Teknesiz duş (zemin süzgeçli)');
  g += `<path class="hb-zone" d="M${cx - r} ${cy} A${r} ${r} 0 0 0 ${cx + r} ${cy} Z"/>`;
  g += `<path class="sk-s hb-dash" d="M${cx - r} ${cy} A${r} ${r} 0 0 0 ${cx + r} ${cy}"/>`;
  g += `<path class="sk-s" d="M250 ${cy} H480"/>`;
  g += dot(cx, cy + 4) + small(cx + 8, cy + 18, 'su çıkışı', 'start');
  g += `<path class="sk-s" d="M${cx} ${cy + 4} L${cx - r * 0.7} ${cy + r * 0.7}"/>` + small(cx, cy + 62, 'r = 1,2 m');
  g += text(cx + 18, cy + 42, 'Bölge 1');
  g += small(cx, cy + r + 24, 'teknesiz duşta 1. bölge çıkış noktasından');
  g += small(cx, cy + r + 36, '1,2 m yarıçap; ayrıntı için standarda bak');
  return svg(g, 490, 200);
})();

// Şekil 3: FV sistem blok şeması
const FIG_PV = (() => {
  let g = '';
  [20, 62, 104].forEach((x) => (g += `<rect class="hb-fill" x="${x}" y="40" width="36" height="26"/><rect class="sk-s" x="${x}" y="40" width="36" height="26" rx="2"/><path class="sk-s" d="M${x + 12} 40 V66 M${x + 24} 40 V66"/>`));
  g += small(78, 30, 'FV panel dizisi (string)');
  g += wire('dc-', [[56, 53], [62, 53]]) + wire('dc+', [[98, 53], [104, 53]]);
  g += wire('dc+', [[140, 53], [160, 53], [160, 60], [190, 60]]);
  g += wire('dc-', [[20, 53], [12, 53], [12, 88], [190, 88]]);
  g += `<rect class="sk-s" x="190" y="40" width="80" height="66" rx="4"/>` + small(230, 60, 'DC ayırıcı') + small(230, 74, 'sigorta') + small(230, 88, 'DC SPD');
  g += wire('dc+', [[270, 60], [310, 60]]) + wire('dc-', [[270, 88], [310, 88]]);
  g += `<rect class="sk-s" x="310" y="40" width="80" height="66" rx="4"/>` + text(350, 66, 'inverter') + small(350, 84, 'DC → AC');
  g += wire('L1', [[390, 60], [420, 60]]) + wire('N', [[390, 74], [420, 74]]) + wire('PE', [[390, 88], [420, 88]]);
  g += `<rect class="sk-s" x="420" y="40" width="88" height="66" rx="4"/>` + small(464, 60, 'AC sigorta') + small(464, 74, 'RCD (gerekirse)') + small(464, 88, 'AC SPD');
  g += `<rect class="sk-s hb-dash" x="190" y="150" width="80" height="40" rx="4"/>` + small(230, 167, 'akü') + small(230, 180, '(hibrit / ada)');
  g += wire('dc+', [[270, 166], [350, 166], [350, 106]]) + wire('dc-', [[270, 176], [362, 176], [362, 106]]);
  g += wire('L1', [[464, 106], [464, 150]]);
  g += `<rect class="sk-s" x="420" y="150" width="88" height="40" rx="4"/>` + small(464, 167, 'dağıtım panosu') + small(464, 180, '(evin yükleri)');
  g += wire('L1', [[464, 190], [464, 206], [120, 206], [120, 190]]);
  g += `<rect class="sk-s" x="80" y="150" width="80" height="40" rx="4"/>` + small(120, 167, 'çift yönlü') + small(120, 180, 'sayaç');
  g += wire('L1', [[80, 170], [20, 170]]) + small(40, 160, 'şebeke');
  g += small(290, 222, 'DC tarafı (üst sol) gün ışığında kesilemez: panel bağlıyken gerilim vardır');
  return svg(g, 516, 230);
})();

// Şekil 4: jeneratör aktarma (1-0-2) şalteri — tek hat şeması
const FIG_ATS = (() => {
  let g = '';
  g += small(60, 18, 'şebeke');
  g += wire('L1', [[60, 24], [60, 40]]) + `<rect class="sk-s" x="40" y="40" width="40" height="28" rx="3"/>` + small(60, 58, 'sayaç');
  g += wire('L1', [[60, 68], [60, 80]]) + mcb(60, 80) + small(74, 110, 'ana şalter', 'start');
  g += wire('L1', [[60, 130], [60, 140], [196, 140], [196, 156]]) + dot(196, 156);
  g += `<circle class="sk-s" cx="380" cy="40" r="18"/>` + text(380, 44, 'G') + small(380, 14, 'jeneratör');
  g += wire('L1', [[380, 58], [380, 80]]) + mcb(380, 80) + small(366, 110, 'jeneratör şalteri', 'end');
  g += wire('L1', [[380, 130], [380, 140], [244, 140], [244, 156]]) + dot(244, 156);
  g += `<path class="sk-s" d="M220 190 L199 160"/>` + dot(220, 190);
  g += small(186, 172, '1', 'end') + small(254, 172, '2', 'start') + small(220, 162, '0');
  g += `<rect class="sk-s hb-dash" x="168" y="146" width="104" height="56" rx="6"/>` + small(280, 196, '1-0-2 komütatör', 'start') + small(280, 208, '(4 kutuplu: L1 L2 L3 N)', 'start');
  g += wire('L1', [[220, 190], [220, 230]]) + `<path class="sk-s" d="M213 216 L227 206"/>` + small(232, 214, '4', 'start');
  g += `<rect class="sk-s" x="170" y="230" width="100" height="30" rx="4"/>` + small(220, 249, 'yük panosu');
  return svg(g, 440, 270);
})();

// Şekil 5: online (çift dönüşümlü) UPS
const FIG_UPS = (() => {
  let g = '';
  g += wire('L1', [[20, 90], [80, 90]]) + small(20, 106, 'giriş', 'start');
  g += `<rect class="sk-s" x="80" y="70" width="80" height="40" rx="4"/>` + small(120, 87, 'doğrultucu') + small(120, 100, 'AC → DC');
  g += wire('dc+', [[160, 90], [260, 90]]);
  g += `<rect class="sk-s" x="260" y="70" width="80" height="40" rx="4"/>` + small(300, 87, 'inverter') + small(300, 100, 'DC → AC');
  g += wire('L1', [[340, 90], [480, 90]]) + small(476, 80, 'yük', 'end');
  g += wire('dc+', [[210, 90], [210, 130]]) + dot(210, 90);
  g += `<rect class="sk-s" x="180" y="130" width="60" height="30" rx="4"/>` + small(210, 149, 'akü');
  g += wire('L1', [[40, 90], [40, 34], [200, 34]]) + wire('L1', [[300, 34], [420, 34], [420, 90]]) + dot(40, 90) + dot(420, 90);
  g += `<rect class="sk-s hb-dash" x="200" y="22" width="100" height="24" rx="4"/>` + small(250, 38, 'statik bypass');
  g += small(390, 130, 'normalde yük daima', 'middle') + small(390, 142, 'inverterden beslenir');
  return svg(g, 500, 172);
})();

// ---------------------------------------------------------------- bölüm
export default {
  sections: [
    {
      id: 'banyo',
      title: 'Banyo ve duş: bölgeler, RCD ve eşpotansiyel',
      blocks: [
        { p: 'Banyo, elektrik çarpması açısından evin en tehlikeli yeridir: ıslak ve çıplak deri, vücudun direncini birkaç kat düşürür; insan aynı anda su borusuna, küvete ya da ıslak zemine dokunur. TS HD 60364-7-701 (IEC 60364-7-701 temelli) bu yüzden banyoyu **bölgelere** ayırır ve her bölgede hangi donanımın, hangi koruma ile bulunabileceğini sınırlar. Aşağıdaki ölçüler standardın yaygın kabul gören değerleridir; uygulamada **yürürlükteki yönetmeliğin ve standardın güncel sürümünü** kontrol et.' },
        { fig: FIG_BATH_SIDE, caption: 'Yandan görünüş: 0. bölge küvetin (ya da duş teknesinin) içi; 1. bölge küvetin üstü, bitmiş zeminden 2,25 m yüksekliğe kadar; 2. bölge 1. bölgenin dış sınırından yatayda 0,6 m, yine 2,25 m yüksekliğe kadar.' },
        { fig: FIG_BATH_TOP, caption: 'Üstten görünüş: küvette 1. bölge küvetin izdüşümü, 2. bölge açık kenarlardan 0,6 m’lik şerit. Teknesiz (zemin süzgeçli) duşta 1. bölge sabit su çıkışından 1,2 m yarıçaplı alandır.' },
        {
          table: {
            head: ['Bölge', 'Sınır', 'En düşük IP', 'İzin verilen donanım (özet)'],
            rows: [
              ['0', 'Küvet/duş teknesinin içi', 'IPX7', 'Yalnız bu bölgeye uygun, sabit bağlı ve SELV (≤ 12 V AC ya da ≤ 30 V DC) donanım; kaynak bölgelerin dışında'],
              ['1', 'Küvet/tekne üstü, zeminden 2,25 m’ye kadar; teknesiz duşta çıkıştan 1,2 m', 'IPX4 (jetle yıkanıyorsa IPX5)', 'Sabit bağlı ve bu bölgeye uygun cihazlar: anlık/termosifon su ısıtıcı, duş pompası, havalandırma fanı, uygun armatür; SELV ≤ 25 V AC / 60 V DC (kaynak bölge dışında). Anahtar ve priz yok'],
              ['2', '1. bölgenin dışından yatayda 0,6 m, 2,25 m’ye kadar', 'IPX4 (jetle yıkanıyorsa IPX5)', 'Armatür, fan, ısıtıcı, tıraş makinesi prizi (yalıtım trafolu, standarda uygun); genel priz ve anahtar yok (SELV devreleri hariç)'],
              ['Bölge dışı', '2. bölgenin ötesi', 'Banyo için IPX4 önerilir', 'Priz ve anahtar buraya; tüm devreler 30 mA RCD ile'],
            ],
          },
        },
        { h: 'Koruma kuralları' },
        { list: [
          '**30 mA RCD:** Banyoyu besleyen tüm devreler (aydınlatma, priz, ısıtıcı, fan, çamaşır makinesi) anma kaçak akımı **30 mA’i aşmayan** bir RCD ile korunur. SELV ve standarda uygun ayırma trafosuyla beslenen devreler istisna olabilir.',
          '**Priz yeri:** Prizler bölgelerin (0, 1, 2) dışında olur; yani küvet/duş kenarından yatayda en az 0,6 m ötede (2. bölge dışında). Bazı ülke kuralları daha büyük mesafe ister; Türkiye’deki uygulama için yönetmeliği kontrol et. Banyo prizi kapaklı (IP44) seçilir.',
          '**Anahtar yeri:** Anahtarlar da bölgelerin dışına, ideal olarak banyo kapısının dışına konur. Çekme kordonlu tavan anahtarı 1. ve 2. bölgelerde kullanılabilen bir çözümdür.',
          '**Tamamlayıcı eşpotansiyel bağlantı:** Banyodaki metal su ve kalorifer boruları, metal küvet ve duş teknesi, metal gider, erişilebilir metal yapı parçaları ve elektrikli cihazların PE uçları birbirine bağlanır. Böylece bir arıza anında iki metal parça arasında tehlikeli gerilim farkı oluşmaz. Uygulamada genelde 4 mm² (mekanik korumalıysa 2,5 mm²) bakır iletken kullanılır (bkz. **Topraklama ve eşpotansiyel**). Standardın yeni sürümleri bazı koşullarda bu bağlantıyı zorunlu tutmasa da Türkiye’deki uygulama ve yönetmelik için güncel metni kontrol et.',
          '**SELV:** Küvet içi ve tavan ışıklandırma gibi işlerde 12 V SELV en güvenli çözümdür; güvenlik trafosu/sürücüsü bölgelerin dışına, kolay erişilen bir yere konur.',
          '**Kablolar:** Bölge 0, 1 ve 2’deki duvarlarda yalnız o bölgedeki cihazları besleyen kablolar bulunur; banyonun duvarından başka odaya giden kablo geçirmemeye çalış. Sıva altı kablolar düşey/yatay hatlarda ve mümkün olduğunca derinde.',
        ] },
        { box: 'warn', title: 'Banyoda “uzatma kablosu” olmaz', text: 'Banyoya koridordan uzatma kablosu çekip saç kurutma makinesi ya da ısıtıcı kullanmak, banyo kazalarının başlıca nedenidir. Müşteriye bunu açıkça söyle; ihtiyaç varsa bölge dışına RCD’li, kapaklı bir priz ekle.' },
        { box: 'mistake', title: 'Elektrikli su ısıtıcısını RCD’siz bırakmak', text: 'Termosifon ya da anlık su ısıtıcı “sabit bağlı” diye RCD’siz linyeye bağlanır; rezistansın yalıtımı bozulduğunda su ve boru gerilim altında kalır. Su ısıtıcı linyesi de 30 mA RCD’den geçer ve cihazın PE’si mutlaka bağlanır.' },
        { box: 'tip', text: 'Banyo armatürü alırken etiketteki IP koduna bak: tavana takılan bir armatür 1. bölgede kalıyorsa IPX4 yeterli değilse IPX5 gerekir. Aynalı dolap ve ayna ışıkları genelde 2. bölgededir: IPX4 ve sınıf II tercih et.' },
      ],
    },
    {
      id: 'havuz-dis',
      title: 'Yüzme havuzu, fıskiye ve dış mekân',
      blocks: [
        { p: 'Yüzme havuzları ve fıskiyeler banyodan daha da sıkı kurallara tabidir (TS HD 60364-7-702 temelli). İnsan bedeni tamamen suyun içindedir ve vücut direnci çok düşüktür; birkaç voltluk gerilim farkı bile tehlikeli akım geçirebilir. Bu yüzden havuz tesisatı **yalnız havuz için üretilmiş** malzeme ile ve proje doğrultusunda yapılır; aşağısı kavramsal bir özettir.' },
        {
          table: {
            head: ['Bölge', 'Sınır (yaygın değer)', 'Temel kural'],
            rows: [
              ['0', 'Havuzun ve ayak yıkama teknesinin içi', 'Yalnız SELV ≤ 12 V AC / 30 V DC; kaynağı bölge dışında; IPX8 havuz armatürü'],
              ['1', 'Havuz kenarından yatayda 2 m, zeminden 2,5 m yüksekliğe kadar', 'SELV ya da standardın izin verdiği koşullarla sınırlı donanım; IPX4/IPX5'],
              ['2', '1. bölgeden 1,5 m öteye (bazı sürümlerde/ülkelerde yalnız iç havuzlarda farklı)', 'Prizler ve donanım 30 mA RCD, SELV ya da elektriksel ayırma ile'],
            ],
          },
        },
        { list: [
          '**Eşpotansiyel:** Havuz gövdesinin donatısı, metal merdiven ve korkuluklar, filtre sistemi boruları, metal kapaklar tamamlayıcı eşpotansiyel ile birleştirilir.',
          '**Havuz armatürü:** 12 V SELV, IPX8; trafosu havuz bölgelerinin dışında, kuru ve erişilebilir bir yerde.',
          '**Pompa ve filtre:** Makine dairesinde 30 mA RCD’li ayrı linye; motor ve filtre gövdesi PE’ye bağlı.',
          '**Fıskiye:** 0 ve 1. bölgeler fıskiye havuzuna göre tanımlanır; pompa SELV ile beslenmiyorsa RCD ve bölgeye uygun koruma gerekir.',
        ] },
        { h: 'Dış mekân ve bahçe tesisatı' },
        { p: 'Bahçe aydınlatması, bahçe prizleri, sulama pompası, kapı motoru gibi dış mekân devreleri ayrı linye olarak planlanır ve **30 mA RCD** ile korunur. Dış mekâna konan her malzemenin (priz, anahtar, buat, armatür, rakor) IP sınıfı en az **IP44**, yağmura ve hortuma açık yerlerde **IP65** olur (bkz. **Aydınlatma tesisatı** bölümündeki IP tabloları).' },
        { steps: [
          'Güzergâhı belirle: kalıcı yapıların, ağaç köklerinin ve ileride kazı yapılabilecek yerlerin dışından; çizimini müşteriye ver.',
          'Kanalı yaygın uygulamaya göre **60–80 cm** derinlikte kaz (araç yolu altında daha derin ve koruma borusu içinde); keskin taşları temizle.',
          'Altına ~10 cm kum yatak ser, kabloyu (ör. NYY ya da zırhlı tip, ya da koruge/korumalı boru içinde uygun kablo) yerleştir, üstüne yine ~10 cm kum.',
          'Kanalı bir miktar doldurduktan sonra, kablonun yaklaşık **20–30 cm üstüne** “dikkat elektrik kablosu” **ikaz bandı** ser; kazı yapan biri kabloya ulaşmadan bandı görür.',
          'Duvardan ve zeminden çıkışlarda kabloyu boru içinde koru; yapı girişinde boru ağzını sızdırmaz şekilde kapat.',
          'Ekleri toprak altında yapma; zorunluysa reçineli ek muf kullan. Bağlantıları IP65+ buatlarda yap.',
          'Bitince yalıtım direncini ölç (bkz. **Ölçüm, test ve devreye alma**) ve RCD’yi test et.',
        ] },
        { box: 'warn', text: 'Toprak altında bir ekin su alması ya da çapa/kürek darbesiyle kablonun zedelenmesi, toprağı ve metal çit/telleri gerilim altında bırakabilir. RCD bu durumda hayat kurtarır; dış mekân linyesini RCD’siz bırakmak kabul edilemez.' },
        { box: 'tip', text: 'Bahçe prizini toprak seviyesinden en az birkaç onlarca santim yukarıya, sulama ve yağmur suyu sıçramasından korunan bir yere, kapağı kapalıyken fiş takılabilen (fiş takılıyken de IP44 koruyan) tipte monte et.' },
      ],
    },
    {
      id: 'santiye-tarim',
      title: 'Şantiye ve tarım tesisleri',
      blocks: [
        { p: 'Şantiye tesisatı geçicidir ama en ağır koşullarda çalışır: yağmur, çamur, kesici aletler, araç geçişi, sürekli yer değiştiren kablolar. Bu yüzden şantiye elektriği (TS HD 60364-7-704 temelli) sağlam, su geçirmez ve her çıkışı RCD’li olacak şekilde kurulur. Şantiye dağıtım panoları için ayrı bir pano standardı (TS EN 61439-4) vardır; seri üretim, test edilmiş şantiye panosu kullan.' },
        {
          table: {
            head: ['Konu', 'Yaygın uygulama', 'Neden?'],
            rows: [
              ['Pano', 'Şantiye tipi, kilitlenebilir, en az IP44 (çoğu IP65), darbeye dayanıklı', 'Yağmur, toz ve yetkisiz müdahale'],
              ['Priz çıkışları', '32 A’e kadar prizler 30 mA RCD ile; endüstriyel (CEE) priz-fiş', 'El aletleri ıslak ortamda kullanılır'],
              ['Büyük yükler', 'Vinç, beton santrali gibi yükler ayrı linye; yangın koruması için 300 mA RCD gerekebilir', 'Seçicilik ve sürekli çalışma'],
              ['Kablo', 'H07RN-F (ağır hizmet kauçuk), gerekirse H07BQ-F; PVC kordon değil', 'Esneklik, aşınma, yağ ve soğuğa dayanım'],
              ['Kablo güzergâhı', 'Geçiş yollarında asılı ya da koruma kanalı/köprüsünde; yerde ezilmeyecek', 'Araç ve iş makinesi hasarı'],
              ['Aydınlatma', 'Etanj ya da projektör IP65; çalışma lambaları gerekirse SELV', 'Su ve darbe'],
              ['Topraklama', 'Pano PE’si şantiye topraklamasına; TT’de RCD esastır', 'Kaçak akımın güvenli yolu'],
              ['Kontrol', 'Günlük gözle kontrol, RCD test butonu; periyodik ölçüm', 'Koşullar her gün değişir'],
            ],
          },
        },
        { box: 'mistake', title: 'Ev tipi uzatma makarası', text: 'Şantiyede ev tipi PVC kordonlu, sigortasız uzatma makarası kullanmak, çamurda bırakılan ve sarılı hâlde tam yükte çalıştırılan makaranın erimesine ve çarpılmaya yol açar. Şantiye makarası H07RN-F kablolu, IP44+ prizli, termik korumalı ve RCD’li olmalı; yüksek akımda makarayı tamamen aç.' },
        { box: 'warn', text: 'Şantiye panosunun beslemesi (geçici bağlantı, sayaç) dağıtım şirketinin ve yetkili kişinin işidir. Komşu binadan “geçici” kablo çekip şantiye beslemek hem yasal hem güvenlik sorunudur; çoğu zaman RCD’siz ve aşırı yüklenmiş hatlar ortaya çıkar.' },
        { h: 'Tarım ve hayvancılık tesisleri' },
        { p: 'Ahır, kümes, sera, ambar gibi yerlerde (TS HD 60364-7-705 temelli) üç özel durum vardır: (1) Hayvanlar insanlardan çok daha düşük gerilimlere duyarlıdır; büyükbaş hayvanlar birkaç voltluk adım gerilimiyle bile etkilenebilir, verim düşer. (2) Nem, amonyak, toz ve kemirgenler kabloyu ve donanımı hızla bozar. (3) Saman, yem ve toz ortamında yangın riski yüksektir.' },
        { list: [
          '**RCD:** Priz devreleri 30 mA RCD ile; yangın riskine karşı tüm tesis için en fazla 300 mA RCD gibi ek koruma yaygındır.',
          '**Eşpotansiyel:** Hayvanların dokunabildiği metal parçalar (yemlik, suluk, bölme demirleri) ve zemindeki çelik ızgara/hasır tamamlayıcı eşpotansiyele bağlanır; böylece adım ve dokunma gerilimi düşük kalır.',
          '**Malzeme:** Korozyona dayanıklı, en az IP44 (yıkanan yerlerde IP55–IP65) gövde; kablolar hayvanların ulaşamayacağı yükseklikte ya da boru içinde.',
          '**Armatür:** Toz biriktirmeyen, yüksek sıcaklıkta yüzey sıcaklığı sınırlı tipler; ısıtma lambaları yanıcı malzemeden uzakta ve sağlam askıda.',
          '**Isıtıcı ve fan:** Hayvan sağlığı için kritik havalandırma fanlarında arıza alarmı ve gerektiğinde jeneratör yedeği düşün.',
        ] },
        { box: 'tip', text: 'Ahırda “sütün azaldığı”, “hayvanların suluktan su içmekten kaçındığı” şikâyetleri bazen kaçak gerilimden kaynaklanır. Suluk ile zemin arasında düşük empedanslı gerilim ölçümü yap; birkaç voltluk değerler bile eşpotansiyel ve toprak hatası araştırması gerektirir.' },
      ],
    },
    {
      id: 'gunes',
      title: 'Güneş enerjisi (FV) sistemleri',
      blocks: [
        { p: 'Fotovoltaik (FV) sistemde paneller güneş ışığını **doğru akıma (DC)** çevirir; inverter bu DC’yi şebeke ile uyumlu **alternatif akıma (AC)** çevirir. Sistem iki farklı dünyadan oluşur: panellerden invertere kadar olan **DC tarafı** ve inverterden panoya/şebekeye kadar olan **AC tarafı**. Elektrikçinin en çok hata yaptığı yer DC tarafıdır, çünkü alışık olduğu AC kurallarının bir kısmı burada işlemez.' },
        { fig: FIG_PV, caption: 'FV sistem blok şeması: panel dizisi (string) → DC ayırıcı, sigorta ve DC parafudr (SPD) → inverter → AC koruma (sigorta, gerekirse RCD, AC SPD) → dağıtım panosu → çift yönlü sayaç → şebeke. Hibrit ya da şebekeden bağımsız (ada) sistemde inverterin DC tarafına akü bağlanır.' },
        { h: 'DC tarafının tehlikeleri' },
        { list: [
          '**Kesilemeyen gerilim:** Gün ışığı olduğu sürece panelin uçlarında gerilim vardır; şebekeyi ya da inverteri kapatmak panel–DC ayırıcı arasındaki kabloyu gerilimsiz yapmaz. Bulutlu havada bile açık devre gerilimi tam değere yakındır.',
          '**Yüksek DC gerilim:** Konut sistemlerinde string gerilimi 400–1000 V DC olabilir. Bu, şebekenin tepe değerinden yüksektir ve DC olduğu için kas kilitlenmesi ve yanık riski ciddidir.',
          '**DC ark:** AC akım her yarım periyotta sıfırdan geçer ve ark kendiliğinden söner; DC’de sıfır geçişi yoktur. Yük altında bir konnektörü çıkarmak ya da gevşek bir bağlantı **kalıcı bir ark** başlatır ve yangın çıkarır. Bu yüzden DC tarafı yük altında açılmaz; önce inverter AC’den ve DC ayırıcıdan kapatılır.',
          '**Ters kutup ve konnektör uyumsuzluğu:** Farklı üreticilerin “uyumlu görünen” FV konnektörlerini birbirine takmak temas direnci ve ark riskini artırır; aynı tip ve markanın erkek-dişi çifti kullanılır, özel pense ile sıkılır.',
          '**Yalnız DC sınıfı malzeme:** Sigorta, şalter ve ayırıcı **DC gerilimi ve akımı için** etiketlenmiş olmalı (ör. “1000 V DC”, gPV sigorta). AC sigortası DC arkını söndüremez.',
        ] },
        { box: 'warn', title: 'Çatıda çalışmak', text: 'FV montajı yüksekte çalışmadır: emniyet kemeri ve yaşam hattı, çatı taşıma kapasitesinin kontrolü, rüzgârlı havada panel taşımamak temel kurallardır. Panelleri bağlarken önce tüm mekanik montajı bitir, stringi en son ve DC ayırıcı açıkken birleştir; panel yüzeyini opak bir örtüyle kapatmak gerilimi düşürür ama sıfırlamaz.' },
        { h: 'String gerilimi: soğukta artar' },
        { p: 'Panel geriliminin sıcaklık katsayısı negatiftir: hücre ısındıkça gerilim düşer, soğudukça artar. Panelin etiketindeki Voc (açık devre gerilimi) değeri 25 °C hücre sıcaklığı (STC) içindir. Kışın, sabahın ilk ışığında, hücre sıcaklığı hava sıcaklığına yakınken gerilim STC değerinin üstüne çıkar. String’i oluşturan panel sayısını **en soğuk gündeki** Voc ile inverterin en yüksek DC giriş gerilimini aşmayacak şekilde seçersin. Sıcak günde ise gerilim düşer; bu kez çalışma gerilimi (Vmp) inverterin MPPT aralığının altına inmemelidir.' },
        { formula: 'V<sub>oc</sub>(T) = V<sub>oc,STC</sub> · [1 + β · (T − 25 °C)]     N<sub>max</sub> = ⌊ V<sub>max,inv</sub> / V<sub>oc</sub>(T<sub>min</sub>) ⌋', where: 'β: Voc sıcaklık katsayısı (%/°C, negatif; ör. −0,27 %/°C), T: hücre sıcaklığı (°C), T min: yerin en düşük beklenen sıcaklığı, V max,inv: inverterin en yüksek DC giriş gerilimi.' },
        {
          example: {
            title: 'String gerilimi ve panel sayısı',
            q: `Panel: ${PV.pw} W, Voc ${fmt(PV.voc)} V, Vmp ${fmt(PV.vmp)} V, Isc ${fmt(PV.isc)} A; Voc katsayısı ${fmt(PV.kVoc, 2)} %/°C, Vmp katsayısı ${fmt(PV.kVmp, 2)} %/°C. İnverter: en yüksek DC giriş ${PV.vMax} V, MPPT aralığı ${PV.mpLo}–${PV.mpHi} V. Yerin en düşük sıcaklığı ${PV.tMin} °C, yazın hücre sıcaklığı ${PV.tHot} °C’ye çıkıyor. Bir stringde ${PV.n} panel olabilir mi?`,
            given: [`Voc = ${fmt(PV.voc)} V`, `β = ${fmt(PV.kVoc, 2)} %/°C`, `T min = ${PV.tMin} °C`, `${PV.n} panel`],
            steps: [
              `Soğukta panel Voc: ${fmt(PV.voc)} × [1 + (${fmt(PV.kVoc / 100, 4)}) × (${PV.tMin} − 25)] = ${fmt(PV.voc)} × ${fmt(1 + (PV.kVoc / 100) * (PV.tMin - 25), 4)} = **${fmt(PV.vocCold, 2)} V**.`,
              `String Voc (soğuk): ${PV.n} × ${fmt(PV.vocCold, 2)} = **${fmt(PV.strVocCold, 0)} V** < ${PV.vMax} V ✔ (STC’de ${fmt(PV.strVocStc, 0)} V; soğuk farkı ${fmt(PV.strVocCold - PV.strVocStc, 0)} V).`,
              `En fazla panel: ⌊${PV.vMax} / ${fmt(PV.vocCold, 2)}⌋ = **${PV.nMax}**.`,
              `Sıcakta Vmp: ${fmt(PV.vmp)} × [1 + (${fmt(PV.kVmp / 100, 4)}) × (${PV.tHot} − 25)] = ${fmt(PV.vmpHot, 2)} V → string ${fmt(PV.strVmpHot, 0)} V ≥ ${PV.mpLo} V ✔. Soğukta Vmp string ${fmt(PV.strVmpCold, 0)} V ≤ ${PV.mpHi} V ✔.`,
              `DC kablo ve korumada akım: genelde Isc × 1,25 = ${fmt(PV.iDc, 1)} A taban alınır; kablo ve ayırıcı buna göre seçilir.`,
            ],
            result: `${PV.n} panel uygun (en fazla ${PV.nMax}); string gücü ${fmt(PV.kwp, 1)} kWp. Gerçek projede inverter ve panel üreticisinin tasarım aracıyla doğrula.`,
          },
        },
        {
          calc: {
            title: 'String Voc (soğuk gün) hesap aracı',
            inputs: [
              { k: 'voc', label: 'Panel Voc (STC)', v: 49.5, unit: 'V' },
              { k: 'b', label: 'Voc katsayısı', v: -0.27, unit: '%/°C' },
              { k: 't', label: 'En düşük sıcaklık', v: -10, unit: '°C' },
              { k: 'n', label: 'Stringdeki panel', v: 16, unit: 'adet' },
              { k: 'vmax', label: 'İnverter en yüksek DC', v: 1000, unit: 'V' },
            ],
            out: (v) => {
              const { voc, b, t, n, vmax } = v;
              if (!(voc > 0 && n >= 1 && vmax > 0) || !Number.isFinite(b) || !Number.isFinite(t)) return 'Voc, panel sayısı ve inverter gerilimi pozitif; katsayı ve sıcaklık sayı olmalı.';
              const vc = voc * (1 + (b / 100) * (t - 25));
              if (!(vc > 0)) return 'Girdiler gerçekçi değil (hesaplanan Voc ≤ 0).';
              const s = vc * Math.round(n);
              const nm = Math.floor(vmax / vc);
              return `Panel Voc (soğuk) ≈ ${fmt(vc, 2)} V · string ≈ **${fmt(s, 0)} V** ${s <= vmax ? '✔ sınır içinde' : '✘ inverter sınırını aşıyor'} · en fazla ${nm} panel`;
            },
          },
        },
        {
          table: {
            head: ['Bileşen', 'Görev', 'Dikkat'],
            rows: [
              ['DC ayırıcı (şalter)', 'Bakımda string ile inverteri ayırır', 'DC gerilim/akım sınıfı; inverterin yanında ya da içinde'],
              ['String sigortası (gPV)', 'Paralel stringlerde ters akıma karşı korur', 'Genelde 3 ve daha fazla paralel stringde gerekir; üretici değerine göre'],
              ['DC parafudr (SPD)', 'Yıldırım kaynaklı aşırı gerilimden inverteri korur', 'FV için Tip 2 DC SPD; uzun DC kablolarında iki uçta'],
              ['AC koruma', 'İnverter çıkış hattını korur', 'İnverter etiketindeki önerilen sigorta; RCD tipi için üreticiye bak'],
              ['Topraklama', 'Panel çerçevesi ve konstrüksiyon eşpotansiyeli', 'Konstrüksiyon PE’ye; yıldırımlık varsa ayırma mesafesi (bkz. TS EN 62305)'],
              ['Kablo', 'DC: FV kablosu (UV ve ısı dayanımlı, çift yalıtımlı)', '+ ve − kabloları birbirine yakın çekilir (indüksiyon döngüsü küçük kalır)'],
            ],
          },
        },
        { h: 'Şebekeye bağlı ve şebekeden bağımsız sistemler' },
        { list: [
          '**Şebekeye bağlı (on-grid):** Akü yoktur; üretilen enerji önce evde tüketilir, fazlası şebekeye verilir. Şebeke kesilince inverter **otomatik olarak durur** (ada çalışma koruması); yoksa şebekede çalışan hat işçisini çarpar. Kurulum, dağıtım şirketine başvuru, bağlantı anlaşması ve uygun sayaç gerektirir; güncel başvuru şartları ve kapasite sınırları için yürürlükteki mevzuatı ve dağıtım şirketini kontrol et.',
          '**Hibrit:** Şebekeye bağlıdır ve aküsü vardır; kesintide seçilen yükleri (yedek çıkış) aküden besler. Yedek çıkış ile şebeke arasındaki ayrım inverterin içindeki ya da dışındaki aktarma düzeniyle yapılır.',
          '**Şebekeden bağımsız (off-grid, ada):** Bağ evi, yayla evi, tarla sulaması; tüm enerji akü üzerinden. Akü kapasitesi en uzun bulutlu dönem göz önüne alınarak hesaplanır; jeneratörle desteklenebilir.',
          '**Akü güvenliği:** Lityum akülerde üreticinin batarya yönetim sistemi (BMS) ve önerdiği DC sigorta; kurşun-asitte havalandırma (hidrojen). Akü uçlarında kısa devre akımı binlerce amper olabilir: yalıtımlı alet kullan.',
        ] },
        { box: 'mistake', title: 'Şebeke kesilince “inverter evi beslesin” diye ayar', text: 'Şebekeye bağlı inverterin ada koruma ayarını değiştirmek ya da şebeke kesikken jeneratörle inverteri “kandırıp” şebekeye bağlı tutmak, hat işçisinin ölümüne yol açabilir. Kesintide ev beslenecekse hibrit inverter ve uygun aktarma düzeni kullanılır.' },
        { box: 'note', text: 'FV sistemlerinin projelendirilmesi, başvurusu ve kabulü yetkili mühendis ve firmalar tarafından yapılır. Elektrikçi olarak senin işin çoğu zaman montaj ve AC bağlantıdır; DC tasarım hesaplarını projeyle karşılaştırıp şüpheli bir şey görürsen sorman gerekir.' },
      ],
    },
    {
      id: 'ev-sarj',
      title: 'Elektrikli araç şarjı',
      blocks: [
        { p: 'Elektrikli araç şarjı, konuttaki en büyük ve en uzun süreli yüklerden biridir: 7,4 kW’lık bir şarj ünitesi saatlerce 32 A çeker. Fırın ya da su ısıtıcı gibi kısa süreli değil, gece boyunca **sürekli tam yük** demektir. Bu yüzden şarj hattı ayrı linye olarak, sürekli yüke göre boyutlandırılır ve özel kaçak akım koruması ister (TS HD 60364-7-722 temelli).' },
        {
          table: {
            head: ['Şarj modu', 'Nasıl?', 'Tipik güç', 'Not'],
            rows: [
              ['Mod 1', 'Araç doğrudan normal prize, kontrolsüz', '—', 'Otomobillerde kullanılmaz; bazı küçük araçlarda'],
              ['Mod 2', 'Normal (ya da endüstriyel) prize, kablo üzerinde kontrol ve koruma kutusu (IC-CPD) ile', '1,8–3,7 kW (ev prizinde); endüstriyel prizde daha yüksek', 'Taşınabilir; ev prizini uzun süre yüksek akımda zorlamamak için akımı sınırla'],
              ['Mod 3', 'Sabit duvar tipi şarj ünitesi (AC) ve araç arasında iletişim', '3,7 / 7,4 kW (tek faz), 11 / 22 kW (üç faz)', 'Konut ve iş yeri için önerilen çözüm'],
              ['Mod 4', 'DC hızlı şarj istasyonu', '50 kW ve üstü', 'Ticari istasyonlar; konut tesisatı konusu değil'],
            ],
          },
        },
        { formula: 'Tek faz: I = P / 230     Üç faz: I = P / (√3 · 400)', where: 'Şarj ünitesinde cos φ ≈ 1 kabul edilir. Sonuç doğrudan seçilecek akım ayarını verir.' },
        {
          example: {
            title: 'Şarj ünitesi akımı ve kablo seçimi',
            q: `(a) 7,4 kW tek fazlı ve 11 kW üç fazlı şarj ünitelerinin akımı nedir? (b) 7,4 kW ünite panodan ${EVL} m uzakta; 4 mm² ile 6 mm² arasında gerilim düşümü bakımından hangisini seçersin?`,
            given: ['230/400 V', 'cos φ ≈ 1', `L = ${EVL} m`],
            steps: [
              `7,4 kW tek faz: I = 7400 / 230 = **${fmt(EV1)} A** → 32 A ayar ve 32 A linye sigortası (C eğrisi, ünitenin kılavuzuna göre).`,
              `11 kW üç faz: I = 11000 / (1,732 × 400) = **${fmt(EV3)} A** → 16 A. (22 kW: ${fmt(EV22)} A → 32 A.)`,
              `Tek fazda düşüm: ΔU% = 2·L·I / (56·S·230) × 100. 4 mm²: %${fmt(EV_DU4, 2)}; 6 mm²: %${fmt(EV_DU6, 2)}.`,
              'Akım kapasitesi: 32 A sürekli yük için duvar içinde boruda (B1/B2 yöntemi, PVC) 4 mm² sınırda kalır, 6 mm² rahat taşır. Sürekli yük ve toplam gerilim düşümü (sayaçtan itibaren) düşünülerek 6 mm² seçilir.',
              `11 kW üç fazlı ünite 40 m’de 5 × 4 mm² ile: ΔU ≈ %${fmt(EV3_DU, 2)}; 16 A için 4 mm² hem kapasite hem düşüm bakımından rahattır (2,5 mm² de taşıyabilir ama uzun hatta pay az kalır).`,
            ],
            result: `7,4 kW: ${fmt(EV1, 1)} A, 3 × 6 mm² ayrı linye; 11 kW: ${fmt(EV3, 1)} A, 5 × 4 mm². Grup döşeme ve ortam sıcaklığında düzeltme katsayısı uygula (bkz. **Kablolar ve kesit seçimi**).`,
          },
        },
        { h: 'Kaçak akım koruması' },
        { p: 'Aracın şarj elektroniği, bir yalıtım hatasında **düz (DC) kaçak akım** üretebilir. Normal AC tipi ya da yalnız A tipi RCD, yaklaşık 6 mA’i aşan düz kaçak akımda mıknatıslanıp körleşebilir ve gerçek bir hata anında açmayabilir. Bu yüzden her şarj noktası şu iki çözümden biriyle korunur:' },
        { list: [
          '**A tipi 30 mA RCD + 6 mA DC kaçak akım algılama (RDC-DD):** Çoğu duvar tipi şarj ünitesinin içinde 6 mA DC algılama modülü bulunur. Bu durumda panoda A tipi 30 mA RCD yeterlidir. Ünitenin teknik föyünde “6 mA DC kaçak algılama dahili” ifadesini ara.',
          '**B tipi 30 mA RCD:** Ünitede DC algılama yoksa panoya B tipi RCD konur. B tipi pahalıdır ama hem AC hem düz kaçak akımı algılar.',
          '**Her şarj noktası kendi RCD’si:** Bir RCD birden fazla şarj noktasını korumaz; her nokta ayrı linye ve ayrı RCD (ya da RCBO) ile beslenir.',
          '**A tipinin önüne/arkasına dikkat:** Şarj ünitesinin önündeki AC/A tipi RCD’ler, ünite DC kaçak üretirse körleşebilir. Şarj linyesini ana RCD’nin altına değil, doğrudan uygun tip RCD’den besle (bkz. **Sigortalar, kaçak akım ve aşırı gerilim**).',
        ] },
        { h: 'Ayrı linye ve yük yönetimi' },
        { steps: [
          'Mevcut bağlantı gücünü (sözleşme gücü, ana sigorta değeri) ve evin en yüksek yükünü belirle. 7,4 kW şarj, tek fazlı 32 A’lik bir abonelikte diğer yüklerle birlikte ana sigortayı attırır.',
          'Gerekirse dağıtım şirketinden güç artırımı ya da üç faza geçiş iste; bu işlem ve gerektirdiği belgeler için güncel mevzuatı ve şirketin uygulamasını kontrol et.',
          'Şarj ünitesine panodan **ayrı linye** çek: kendi sigortası (ya da RCBO), kendi RCD’si, sürekli yüke uygun kesit. Prize ya da başka bir linyeye ekleme yapma.',
          'Ünitenin dinamik yük yönetimi (DLM) özelliği varsa ana besleme hattına akım trafosu/sayaç bağla; ev yükü arttığında şarj akımını otomatik düşürür ve ana sigortanın atmasını önler.',
          'Dış mekândaki ünite en az IP54 (genelde IP55–IP65), darbeye dayanıklı (IK08+) olmalı; kablo girişi aşağıdan, rakorlu.',
          'Devreye almada RCD testini (gerekirse DC kaçak testini), polariteyi, PE sürekliliğini ve çevrim empedansını ölç (bkz. **Ölçüm, test ve devreye alma**).',
        ] },
        { box: 'warn', title: 'Mod 2’de priz ısınır', text: 'Mod 2 şarj kablosunu sıradan bir duvar prizine takıp saatlerce 10–13 A çekmek, eski ya da gevşek prizlerde temas noktasını ısıtıp eritebilir. Kalıcı çözüm Mod 3 ünite ve ayrı linyedir; Mod 2 kullanılacaksa kablonun akım ayarını düşür ve prizi düzenli kontrol et. Uzatma kablosuyla şarj yapılmaz.' },
        { box: 'note', text: 'Otopark ve site gibi ortak alanlarda şarj ünitesi kurulumu, bina yönetimi kararı, ortak alan tesisatının kapasitesi ve yürürlükteki düzenlemeler gerektirir. Bu yerlerde yük yönetimli çoklu şarj sistemleri yaygındır.' },
        {
          calc: {
            title: 'Şarj ünitesi akımı',
            inputs: [
              { k: 'p', label: 'Şarj gücü', v: 7.4, unit: 'kW' },
              { k: 'sys', label: 'Bağlantı', v: 1, options: [[1, 'Tek faz 230 V'], [3, 'Üç faz 400 V']] },
            ],
            out: (v) => {
              const { p, sys } = v;
              if (!(p > 0)) return 'Güç 0’dan büyük olmalı.';
              const I = sys === 3 ? (p * 1000) / (SQ3 * 400) : (p * 1000) / 230;
              const std = [6, 10, 13, 16, 20, 25, 32, 40, 50, 63].find((x) => x >= I - 0.5);
              return std ? `Akım ≈ **${fmt(I, 1)} A** · tipik ayar/sigorta: ${std} A · ayrı linye + uygun tip 30 mA RCD` : `Akım ≈ **${fmt(I, 1)} A** · konut için çok yüksek; proje gerekir.`;
            },
          },
        },
      ],
    },
    {
      id: 'jenerator',
      title: 'Jeneratör ve aktarma (transfer) şalteri',
      blocks: [
        { p: 'Elektrik kesintilerinde evi, dükkânı ya da çiftliği beslemek için jeneratör kullanılır. Jeneratörün tesisata bağlanması, kesinlikle bir **aktarma (transfer) şalteri** ile yapılır. Bu şalter yükleri ya şebekeye ya jeneratöre bağlar; **asla ikisine birden** bağlamaz.' },
        { box: 'warn', title: 'Geri besleme ölümcüldür', text: 'Jeneratörü bir prize “erkek-erkek” kabloyla bağlamak ya da ana şalteri kapatmadan tesisata vermek, jeneratör gerilimini sayaç üzerinden şebekeye geri gönderir. Dağıtım trafosu bu gerilimi yükselterek orta gerilime çıkarır: arızayı onaran **hat işçisi**, hattı kesik sandığı anda çarpılır. Ayrıca şebeke geri geldiğinde jeneratör ile şebeke faz uyumsuz birleşir; jeneratör ve tesisat hasar görür, yangın çıkabilir. Bu bağlantıyı asla yapma, yapılmışını gördüğünde müşteriyi uyar.' },
        { fig: FIG_ATS, caption: 'Tek hat şeması: şebeke (sayaç ve ana şalter üzerinden) 1 konumuna, jeneratör (kendi şalteri üzerinden) 2 konumuna gelir; ortak uç yük panosuna gider. 1-0-2 şalter mekanik olarak yalnız bir konumda kapanır; arada 0 (ikisi de açık) konumu vardır. Üç fazlı sistemde 4 kutuplu (L1-L2-L3-N) şalter kullanılır; PE kesilmez.' },
        { h: 'Elle ve otomatik aktarma' },
        { list: [
          '**Elle (manuel) 1-0-2 komütatör şalter:** Kesinti olduğunda kullanıcı jeneratörü çalıştırır, şalteri 1’den 0’a, gerilim oturunca 2’ye alır. Şebeke gelince tersini yapar. Basit, ucuz ve güvenilirdir; şalterin akım değeri ana sigortadan küçük olmamalıdır.',
          '**Otomatik transfer panosu (ATS):** Şebekeyi izler; kesintide jeneratörü çalıştırır, gerilim ve frekans oturunca yükü aktarır; şebeke dönünce belirli bir süre bekleyip yükü geri verir ve jeneratörü soğutup durdurur. İki kontaktör ya da motorlu şalter kullanılır; aralarında **mekanik ve elektriksel kilit** zorunludur (ileri-geri devresindeki mantık, bkz. **Üç faz, motorlar ve kumanda**).',
          '**Taşınabilir jeneratör için giriş prizi:** Dış duvara erkek uçlu endüstriyel giriş prizi (CEE) konur, bu priz yalnız aktarma şalterinin 2 konumuna bağlanır. Kullanıcı jeneratörü uygun kabloyla bu prize takar.',
        ] },
        { h: 'Nötr anahtarlama ve topraklama' },
        { p: 'Aktarma şalterinin nötrü de anahtarlaması (3 faz + N için 4 kutup, tek fazda 2 kutup) çoğu durumda gereklidir. Jeneratörün kendi yıldız noktası (nötrü) ve topraklaması vardır; nötr anahtarlanmazsa jeneratör çalışırken nötr akımının bir kısmı şebekenin nötrüne ve topraklamasına akar, RCD’ler anlamsız açar ve yine bir geri besleme yolu oluşur. Jeneratörün nötr-toprak bağlantısı (jeneratörde mi, tesisatta mı yapılacağı) sistemin topraklama tipine (TN-S, TN-C-S, TT) göre belirlenir; bu karar proje ve üretici kılavuzuyla verilir (bkz. **Topraklama ve eşpotansiyel**). Taşınabilir jeneratörlerin bir kısmında nötr gövdeye bağlı değildir (IT benzeri çıkış); RCD’nin çalışması için hangi bağlantının gerektiğini üretici belgesinden kontrol et.' },
        {
          table: {
            head: ['Konu', 'Öneri', 'Neden?'],
            rows: [
              ['Şalter kutup sayısı', 'Üç faz: 4 kutup (L1 L2 L3 N); tek faz: 2 kutup', 'Nötr üzerinden geri besleme ve RCD sorunlarını önlemek'],
              ['Şalter akımı', 'Ana sigorta değerinden küçük değil', 'Şebeke konumunda tüm yükü taşır'],
              ['Jeneratör gücü', 'Toplam yük + en büyük motorun kalkış payı', 'Kalkış akımı gerilimi çökertir'],
              ['Jeneratör kablosu', 'H07RN-F, jeneratör akımına uygun kesit', 'Taşınabilir, dış ortam'],
              ['Egzoz', 'Açık havada, pencere ve havalandırma ağzından uzak', 'Karbonmonoksit zehirlenmesi'],
              ['Faz sırası (3 faz)', 'Jeneratör ve şebekede aynı', 'Motorlar ters dönmesin'],
            ],
          },
        },
        {
          example: {
            title: 'Jeneratör gücü kaba seçimi',
            q: `Bir dükkânda kesintide çalışması gereken yükler toplam ${G.load} kW (aydınlatma, kasa, buzdolabı vb.), ayrıca direkt yol verilen ${fmt(G.motor)} kW’lık bir kompresör var. Jeneratör gücünü kabaca nasıl seçersin?`,
            given: [`sürekli yük ${G.load} kW`, `motor ${fmt(G.motor)} kW, kalkış ≈ ${G.kStart} In`],
            steps: [
              `Sürekli yük: ${G.load} + ${fmt(G.motor)} = ${fmt(G.load + G.motor)} kW; cos φ ≈ 0,8 ile ≈ ${fmt((G.load + G.motor) / 0.8)} kVA.`,
              `Motor kalkışında jeneratör kısa süre motorun ~${G.kStart} katı akımını vermeli: ${fmt(G.motor)} kW motorun kalkış görünür gücü kabaca ${G.kStart} × ${fmt(G.motor / (0.8 * 0.85), 1)} kVA ≈ ${fmt((G.kStart * G.motor) / (0.8 * 0.85), 0)} kVA.`,
              'Jeneratör kalkış anında anma gücünün belirli bir katını (alternatör ve regülatöre bağlı) kısa süre verebilir; üretici kalkış tablosundan kontrol edilir. Kompresöre yumuşak yol verici ya da sürücü eklemek jeneratör boyunu belirgin küçültür.',
              'Jeneratörü sürekli %70–80 yük civarında çalıştırmak hem yakıt hem ömür için iyidir; çok büyük jeneratör düşük yükte kurum yapar.',
            ],
            result: `Sürekli yükü (≈ ${fmt((G.load + G.motor) / 0.8)} kVA) %80 doluluğa denk getirecek şekilde kabaca ${fmt(Math.ceil(((G.load + G.motor) / 0.8 / 0.8) / 5) * 5, 0)} kVA civarı bir jeneratör düşünülür; kesin seçim üreticinin motor kalkış verisiyle yapılır.`,
          },
        },
        { box: 'mistake', title: '“Ana şalteri indiririz, sorun olmaz”', text: 'Aktarma şalteri yerine “önce ana şalteri kapat, sonra jeneratörü prize tak” yöntemi bir gün mutlaka unutulur ya da başka biri bilmeden ana şalteri kaldırır. Güvenlik insan hafızasına bırakılmaz; mekanik olarak iki kaynağın birleşmesini imkânsız kılan şalter kullanılır.' },
      ],
    },
    {
      id: 'ups',
      title: 'Kesintisiz güç kaynağı (UPS)',
      blocks: [
        { p: 'UPS, şebeke kesildiğinde ya da bozulduğunda yükü aküden besleyen cihazdır. Bilgisayar, sunucu, modem, güvenlik sistemi, kombi, tıbbi cihaz ve kasa sistemleri gibi “bir an bile kesilmemesi gereken” yükler için kullanılır. Jeneratörden farkı: aktarma neredeyse anlıktır ama süre akü kapasitesiyle sınırlıdır. Büyük tesislerde ikisi birlikte kullanılır: UPS jeneratör kalkana kadar köprü kurar.' },
        {
          table: {
            head: ['UPS tipi', 'Nasıl çalışır?', 'Aktarma süresi', 'Nerede?'],
            rows: [
              ['Offline (standby)', 'Normalde yük doğrudan şebekeden; kesintide inverter devreye girer', 'Birkaç ms (genelde 4–10 ms)', 'Ev bilgisayarı, modem; ucuz'],
              ['Line-interactive', 'Offline + otomatik gerilim düzenleyici (AVR); düşük/yüksek gerilimde aküye geçmeden düzeltir', 'Birkaç ms', 'Küçük ofis, kombi, kasa; dalgalı şebeke'],
              ['Online (çift dönüşümlü)', 'Yük daima inverterden beslenir; şebeke sürekli doğrultulup tekrar AC yapılır', 'Sıfır (kesintisiz)', 'Sunucu, tıbbi cihaz, hassas endüstri; en kaliteli çıkış'],
            ],
          },
        },
        { fig: FIG_UPS, caption: 'Online UPS: doğrultucu şebekeyi DC’ye çevirir ve aküyü şarj eder; inverter yükü sürekli besler. Şebeke kesilince akü DC barayı beslemeye devam eder, yük kesintiyi hissetmez. İnverter arızası ya da aşırı yükte statik bypass yükü doğrudan girişe aktarır.' },
        { h: 'Akü süresi hesabı' },
        { formula: 't ≈ U<sub>akü</sub> · C<sub>Ah</sub> · k · η / P', where: 'U akü: akü grubu gerilimi (V), C Ah: kapasite (Ah), k: kullanılabilir oran (kurşun-asitte yüksek deşarj hızında ve akü ömrü için ~0,6–0,8; lityumda daha yüksek), η: inverter verimi (~0,85–0,95), P: yük (W). Sonuç saat.' },
        {
          example: {
            title: 'UPS akü süresi',
            q: `(a) ${U.P} W’lık bir yük, ${U.Ub} V’luk (2 × 12 V) ${U.Ah} Ah akü grubu olan bir UPS ile ne kadar beslenir? İnverter verimi ${fmt(U.eta, 2)}, kullanılabilir oran ${fmt(U.use, 1)}. (b) ${U2.P} W’lık bir yükü ${U2.t} saat beslemek için ${U2.Ub} V grupta kaç Ah akü gerekir?`,
            given: [`P = ${U.P} W`, `${U.Ub} V × ${U.Ah} Ah`, `η = ${fmt(U.eta, 2)}`, `k = ${fmt(U.use, 1)}`],
            steps: [
              `Akü enerjisi: ${U.Ub} × ${U.Ah} = ${U.E} Wh.`,
              `Kullanılabilir enerji: ${U.E} × ${fmt(U.use, 1)} × ${fmt(U.eta, 2)} = ${fmt(U.E * U.use * U.eta, 0)} Wh.`,
              `Süre: ${fmt(U.E * U.use * U.eta, 0)} / ${U.P} ≈ **${fmt(U.t, 2)} saat** (≈ ${fmt(U.t * 60, 0)} dakika).`,
              `(b) C = P·t / (U·η·k) = ${U2.P} × ${U2.t} / (${U2.Ub} × ${fmt(U2.eta, 2)} × ${fmt(U2.use, 1)}) = ${fmt(U2.Ah, 1)} Ah → standart: **${U2.std} Ah** (2 × 12 V).`,
              'Kurşun-asit akünün kapasitesi yüksek akımda ve soğukta azalır, yaşlandıkça düşer; üreticinin “sabit güç deşarj” tablosuyla kontrol et ve %20 civarında pay bırak.',
            ],
            result: `(a) ≈ ${fmt(U.t, 1)} saat; (b) en az ${U2.std} Ah, ${U2.Ub} V grup.`,
          },
        },
        { h: 'Kurulum ve bakım' },
        { list: [
          '**Besleme:** UPS’e ayrı linye çek; giriş sigortası UPS’in giriş akımına (şarj akımı dahil) göre. Büyük UPS’lerde giriş ve bypass ayrı beslenebilir.',
          '**Çıkış:** UPS çıkışından beslenen prizleri farklı renk ya da etiketle işaretle (“UPS – yalnız bilgisayar”); ısıtıcı, çay makinesi gibi yükler takılırsa UPS aşırı yüklenir.',
          '**Kaçak akım ve topraklama:** UPS çıkışında nötr-toprak ilişkisi UPS tipine ve kurulum şekline göre değişir; çıkış devrelerinde RCD gerekiyorsa üreticinin önerdiği bağlantı ve RCD tipi kullanılır. Online UPS bypass’a geçtiğinde nötr sürekliliği korunmalıdır.',
          '**Ortam:** Akünün ömrü sıcaklığa çok duyarlıdır: 20–25 °C civarı idealdir; yüksek sıcaklıkta ömür belirgin kısalır. Kurşun-asit aküler havalandırma ister.',
          '**Bakım:** Akü testleri (UPS’in kendi testi), birkaç yılda bir akü değişimi, fan ve filtre temizliği; yılda bir kontrollü kesinti testi.',
          '**Uyarı etiketi:** UPS’in bağlı olduğu panoda “Bu devre UPS’ten beslenmektedir; sigortayı kapatmak devreyi gerilimsiz yapmaz” uyarısı olmalı.',
        ] },
        { box: 'warn', title: 'UPS çıkışı da canlıdır', text: 'UPS’in girişini ya da linye sigortasını kapatmak çıkışı gerilimsiz yapmaz; UPS aküden beslemeye devam eder. UPS’ten beslenen bir devrede çalışmadan önce UPS’i kılavuzuna göre kapat (gerekirse akü ayırıcısını aç) ve çıkışta gerilim olmadığını ölç.' },
        { box: 'tip', text: 'Kombi için UPS seçerken kombinin pompa ve fan motoru nedeniyle **saf sinüs** çıkışlı (çoğu line-interactive “sinüs” model ya da online) UPS seç; kare dalga/modifiye sinüs çıkışlı ucuz UPS’ler motorları ısıtır ve kombi kartını bozabilir.' },
      ],
    },
    {
      id: 'isi-pompasi',
      title: 'Isı pompası ve klima hatları',
      blocks: [
        { p: 'Isı pompası ve split klimalar evdeki en büyük sürekli yüklerdendir. Bir split klima 2,5–3,5 kW soğutma kapasitesinde yaklaşık 0,8–1,2 kW elektrik çeker; havadan suya ısı pompası ise kışın 3–8 kW elektrik gücüne çıkabilir, yanında elektrikli yedek ısıtıcı (rezistans) da varsa toplam güç daha da artar. Bu cihazlar için kural basittir: **her biri ayrı linye**, üretici kılavuzundaki sigorta ve kablo değerleri.' },
        { list: [
          '**Ayrı linye:** Klima ya da ısı pompası prizden ya da başka bir linyeden beslenmez. Dış ünite besleniyorsa dış ünite yanına bir ayırıcı (servis şalteri) konur; bakımda servisçi enerjiyi yerinde keser.',
          '**Kalkış akımı:** Sabit hızlı (on-off) kompresörlerde kalkış akımı anma akımının birkaç katıdır ve gerilim dalgalanmasına, ışık titremesine yol açar; C ya da gerekirse D eğrisi sigorta seçilir. Invertörlü cihazlar yumuşak kalkar, kalkış akımı düşüktür.',
          '**Kaçak akım:** Invertörlü cihazlar yüksek frekanslı kaçak akım üretir; bazı üreticiler belirli tip (ör. F ya da B tipi) RCD önerir. Kılavuzdaki RCD önerisine uy; RCD’yi kaldırmak çözüm değildir.',
          '**Üç faz:** Büyük ısı pompaları üç fazlıdır; faz sırası ve faz dengesi kontrol edilir. Bazı cihazlar faz sırası yanlışsa çalışmaz ya da hata kodu verir.',
          '**Kablo:** İç ünite–dış ünite arası enerji ve haberleşme kablosu üreticinin belirttiği damar sayısı ve kesitte; dış ortamda UV’ye dayanıklı kılıf ya da boru içinde.',
          '**Kondens ve su:** Dış ünite ve ısı pompası çevresinde su vardır; bağlantı kutusu IP sınıfı ve kablo girişinin aşağıdan olması önemlidir.',
        ] },
        {
          table: {
            head: ['Cihaz', 'Tipik elektrik gücü', 'Tipik linye (tek faz)', 'Not'],
            rows: [
              ['Split klima 9000–12000 BTU/h', '0,8–1,2 kW', '16 A, 2,5 mm²', 'Kılavuzdaki değerlere bak'],
              ['Split klima 18000–24000 BTU/h', '1,6–2,5 kW', '16–20 A, 2,5 mm²', 'Uzun hatta 4 mm²'],
              ['Havadan suya ısı pompası (konut)', '3–8 kW', '20–40 A ya da üç faz', 'Yedek rezistans ayrı linye olabilir'],
              ['Elektrikli yedek ısıtıcı (rezistans)', '3–9 kW', 'üç fazlı tercih edilir', 'Aşırı ısı termostatı, RCD'],
            ],
          },
        },
        { box: 'mistake', title: 'Klimayı prize takmak', text: 'Klimayı uzatma kablosuyla ya da yakındaki bir prize takmak, özellikle yaz akşamlarında saatlerce tam yükte çalışırken prizi ve kabloyu ısıtır. Her klima için panodan ayrı linye çekilir; mevcut bir priz linyesi klima hattı olarak kullanılmaz.' },
        { box: 'tip', text: 'Isı pompası kurulacak bir evde önce bağlantı gücünü ve ana sigortayı kontrol et. Kışın soğuk bir sabahta ısı pompası, yedek rezistans, fırın ve su ısıtıcı aynı anda çalışırsa ana sigorta atar. Gerekirse güç artırımı, üç faza geçiş ya da yük önceliklendirme rölesi düşün.' },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'Banyo bölgeleri: 0 küvet içi (IPX7, SELV 12 V), 1 küvet üstü 2,25 m’ye kadar (IPX4/5), 2 dış kenardan 0,6 m (IPX4/5). Priz ve anahtar bölgelerin dışında.',
          'Banyonun tüm devreleri 30 mA RCD ile; metal borular ve parçalar tamamlayıcı eşpotansiyele bağlanır.',
          'Dış mekânda IP44+ (açıkta IP65), 30 mA RCD, toprak altında 60–80 cm derinlik, kum yatak ve kablonun üstünde ikaz bandı.',
          'Şantiyede IP44+ şantiye panosu, her priz çıkışı 30 mA RCD, H07RN-F kablo.',
          'FV’de DC tarafı gün ışığında kesilemez ve DC arkı kendiliğinden sönmez; yalnız DC sınıfı malzeme, yük altında konnektör çıkarılmaz.',
          `String sayısını en soğuk gündeki Voc ile seç: ${fmt(PV.voc)} V panel ${PV.tMin} °C’de ≈ ${fmt(PV.vocCold, 1)} V olur.`,
          `Araç şarjı: 7,4 kW tek faz ≈ ${fmt(EV1, 0)} A, 11 kW üç faz ≈ ${fmt(EV3, 0)} A; ayrı linye, A tipi + 6 mA DC algılama ya da B tipi RCD.`,
          'Jeneratör yalnız aktarma (1-0-2 ya da ATS) şalteriyle bağlanır; şebekeye geri besleme hat işçisini öldürür. Üç fazda 4 kutuplu şalter.',
          'UPS: offline ve line-interactive birkaç ms aktarır, online kesintisizdir. Süre ≈ U·Ah·k·η / P.',
          'Klima ve ısı pompası ayrı linye, üretici kılavuzundaki sigorta, kablo ve RCD tipiyle.',
        ] },
        { check: [
          { q: 'Küvetin hemen yanına, kenarından 40 cm uzağa priz konabilir mi?', a: 'Hayır. Bu nokta 2. bölgenin içindedir (0,6 m). Priz bölgelerin dışında olmalı ve 30 mA RCD ile korunmalı.' },
          { q: '1. bölgeye takılacak armatürün IP sınıfı en az ne olmalı?', a: 'IPX4; banyo jetle yıkanıyorsa IPX5.' },
          { q: 'Bahçeye gömülecek kablonun üstüne neden ikaz bandı serilir?', a: 'İleride kazı yapan biri kabloya ulaşmadan bandı görüp durması için; bant kablonun yaklaşık 20–30 cm üstüne serilir.' },
          { q: 'Güneş panelinin DC tarafında konnektörü yük altında çıkarmak neden tehlikelidir?', a: 'DC akım sıfırdan geçmediği için ark kendiliğinden sönmez; kalıcı ark yanık ve yangına yol açar. Önce inverter ve DC ayırıcı kapatılır.' },
          { q: `Panel Voc ${fmt(PV.voc)} V, katsayı ${fmt(PV.kVoc, 2)} %/°C. ${PV.tMin} °C’de ${PV.n} panellik stringin Voc değeri yaklaşık kaçtır?`, a: `${PV.n} × ${fmt(PV.vocCold, 2)} ≈ ${fmt(PV.strVocCold, 0)} V.` },
          { q: '11 kW üç fazlı şarj ünitesinin akımı nedir?', a: `11000 / (1,732 × 400) ≈ ${fmt(EV3, 1)} A, yani 16 A.` },
          { q: 'Şarj ünitesinde 6 mA DC algılama yoksa panoya hangi RCD konur?', a: 'B tipi 30 mA RCD. Ünitede 6 mA DC algılama varsa A tipi 30 mA yeterlidir.' },
          { q: 'Jeneratörü erkek-erkek kabloyla prize bağlamak neden yasaktır?', a: 'Gerilim sayaç üzerinden şebekeye geri gider, trafo bunu yükseltir; hattı kesik sanan hat işçisi çarpılabilir. Şebeke dönünce faz uyumsuz birleşme de hasar ve yangına yol açar.' },
          { q: `${U.P} W yük, 24 V 100 Ah akü, η 0,9, k 0,8: yaklaşık süre?`, a: `24 × 100 × 0,8 × 0,9 / ${U.P} ≈ ${fmt(U.t, 1)} saat.` },
          { q: 'UPS’in giriş sigortasını kapattın; çıkış devresinde çalışabilir misin?', a: 'Hayır. UPS aküden beslemeye devam eder; UPS’i kılavuzuna göre kapat, gerekirse akü ayırıcısını aç ve çıkışta gerilim olmadığını ölç.' },
        ] },
      ],
    },
  ],
};
