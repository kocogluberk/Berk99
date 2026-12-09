// Tamir Atölyesi — Entegre (IC) arızası, ESD ve ısınan çip
import { svg, line, text, small, box, tick, gnd, meter } from './draw.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
// Akım sınırlı enjeksiyon: kaynak CV kipindeyse I = V / R, akım sınırına çarparsa CC kipine geçer.
function inject(R, Vset, Ilim) {
  const Icv = Vset / R;
  if (Icv > Ilim) return { mode: 'CC', I: Ilim, V: Ilim * R, P: Ilim * Ilim * R };
  return { mode: 'CV', I: Icv, V: Vset, P: Vset * Icv };
}
const J0 = inject(0.8, 1.0, 2); // şekil ve metin: 0,8 Ω kısa devre, 1 V, 2 A sınır
const E1a = inject(0.5, 1.0, 3); // örnek 1, ilk deneme
const E1b = inject(0.5, 1.0, 1); // örnek 1, düşük akım sınırı
// Bakır yol direnci (35 µm = 1 oz): Rkare = ρ / t
const rhoCu = 1.72e-8;
const tCu = 35e-6;
const Rsq = rhoCu / tCu; // Ω / kare
const trW = 0.3; // mm
const trL = 20; // mm
const nSq = trL / trW;
const Rtr = Rsq * nSq; // Ω
const Itr = 2;
const Vtr = Rtr * Itr; // V
// ESD insan vücudu modeli (HBM): 100 pF, 1,5 kΩ, 8 kV
const Chbm = 100e-12;
const Rhbm = 1500;
const Vesd = 8000;
const Ipk = Vesd / Rhbm;
const Eesd = 0.5 * Chbm * Vesd * Vesd; // J
const tau = Rhbm * Chbm; // s

// ---------------------------------------------------------------- şekiller
const figRail = svg(
  [
    box(20, 70, 76, 40, ''),
    text(58, 88, 'Regülatör'),
    small(58, 102, '3,3 V çıkış'),
    line([[96, 90], [108, 90]]),
    small(116, 60, 'ayrıldı'),
    line([[124, 90], [480, 90]]),
    text(300, 78, '3,3 V hattı (VCC)'),
    // ohmmetre
    line([[140, 90], [140, 132]]),
    meter(140, 145, 'Ω'),
    line([[140, 158], [140, 200]]),
    small(140, 222, `${fmt(J0.V / J0.I)} Ω`),
    // U1
    line([[195, 90], [195, 126]]),
    box(172, 126, 46, 34, ''),
    text(195, 148, 'U1'),
    line([[195, 160], [195, 200]]),
    // C1
    `<path class="sk-s" d="M250 90 V140 M240 140 H260 M240 146 H260 M250 146 V200"/>`,
    small(272, 146, 'C1', 'start'),
    // U2
    line([[318, 90], [318, 126]]),
    box(295, 126, 46, 34, ''),
    text(318, 148, 'U2'),
    line([[318, 160], [318, 200]]),
    // U3 (kısa devre)
    line([[420, 90], [420, 126]]),
    `<rect class="hb-danger" x="397" y="126" width="46" height="34" rx="4"/>`,
    box(397, 126, 46, 34, ''),
    text(420, 148, 'U3'),
    small(420, 176, 'kısa devre'),
    line([[420, 160], [420, 166]]),
    line([[420, 182], [420, 200]]),
    line([[20, 200], [480, 200]]),
    gnd(250, 200),
    small(470, 214, 'GND', 'end'),
  ].join(''),
  500,
  232,
);

const figInject = svg(
  [
    box(16, 70, 120, 92, ''),
    text(76, 92, 'Ayarlı kaynak'),
    small(76, 106, `ayar ${fmt(1.0)} V`),
    small(76, 120, `sınır ${fmt(2.0)} A`),
    small(76, 138, 'okunan:'),
    small(76, 152, `${fmt(J0.V, 2)} V / ${fmt(J0.I, 2)} A`),
    `<path class="w-dcp" d="M136 86 H170 V60 H480"/>`,
    `<path class="w-dcm" d="M136 146 H170 V210 H480"/>`,
    small(152, 80, '+'),
    small(152, 160, '−'),
    text(330, 50, 'hat: 3,3 V (enerjisiz, regülatör ayrık)'),
    // sağlam çip
    line([[230, 60], [230, 112]]),
    box(208, 112, 44, 40, ''),
    text(230, 137, 'U1'),
    line([[230, 152], [230, 210]]),
    small(236, 176, '≈ 0 mA', 'start'),
    // sağlam çip 2
    line([[320, 60], [320, 112]]),
    box(298, 112, 44, 40, ''),
    text(320, 137, 'U2'),
    line([[320, 152], [320, 210]]),
    small(326, 176, '≈ 0 mA', 'start'),
    // kısa devre çip
    line([[420, 60], [420, 112]]),
    `<rect class="hb-danger" x="398" y="112" width="44" height="40" rx="4"/>`,
    box(398, 112, 44, 40, ''),
    text(420, 137, 'U3'),
    line([[420, 152], [420, 210]]),
    tick(436, 70, 436, 104),
    small(462, 86, `${fmt(J0.I, 2)} A`),
    small(470, 176, `${fmt(J0.P, 2)} W`, 'end'),
    // ısı dalgaları
    `<path class="sk-s" d="M408 106 q-4 -6 0 -12 q4 -6 0 -12 M420 106 q-4 -6 0 -12 q4 -6 0 -12 M432 106 q-4 -6 0 -12 q4 -6 0 -12" fill="none"/>`,
    small(330, 232, 'Bütün akım kısa devre olan çipten geçer; ısınan nokta odur.'),
  ].join(''),
  500,
  244,
);

const tbox = (x, y, w, h, s1, s2 = '') =>
  `<rect class="sk-s" x="${x}" y="${y}" width="${w}" height="${h}" rx="5"/>` + text(x + w / 2, y + (s2 ? 17 : 22), s1) + (s2 ? small(x + w / 2, y + 31, s2) : '');

const figTree = svg(
  [
    tbox(150, 10, 220, 36, 'Hat ile GND arası direnç?', 'enerjisiz, kondansatörler boş'),
    tick(200, 46, 110, 76),
    tick(320, 46, 410, 76),
    small(130, 62, '< 10 Ω'),
    small(392, 62, '> 100 Ω'),
    tbox(10, 78, 210, 36, 'Kısa devre: kaynağı ayır', 'regülatör çıkış bağlantısını kes'),
    tbox(300, 78, 210, 36, 'Hat sağlam görünüyor', 'diyot kipi + çalışırken ölçüm'),
    tick(115, 114, 115, 140),
    tbox(10, 142, 210, 36, 'Akım sınırlı enjeksiyon', '1 V, 1–3 A; ısınan parçayı ara'),
    tick(405, 114, 405, 140),
    tbox(300, 142, 210, 36, 'Pin–GND diyot kipi', 'komşu pinlerle karşılaştır'),
    tick(70, 178, 70, 204),
    tick(170, 178, 170, 204),
    tbox(10, 206, 110, 36, 'Kondansatör', 'MLCC kısa'),
    tbox(126, 206, 110, 36, 'Entegre', 'çipin kendisi'),
    tick(405, 178, 405, 204),
    tbox(300, 206, 210, 36, 'Giriş/çıkış ve saat ölç', 'yazılım/bellek sorunu da olabilir'),
  ].join(''),
  520,
  250,
);

const figHotAir = svg(
  [
    // kart
    `<rect class="hb-fill" x="20" y="150" width="460" height="22"/>`,
    `<rect class="sk-s" x="20" y="150" width="460" height="22"/>`,
    small(470, 190, 'baskı devre kartı', 'end'),
    // QFN çip
    `<rect class="sk-s" x="215" y="132" width="70" height="14" rx="1"/>`,
    `<rect class="hb-zone" x="228" y="146" width="44" height="4"/>`,
    `<rect class="sk-s" x="215" y="146" width="8" height="4"/><rect class="sk-s" x="277" y="146" width="8" height="4"/>`,
    small(292, 128, 'QFN', 'start'),
    // komşu parçalar + Kapton
    `<rect class="sk-s" x="120" y="138" width="30" height="12"/><rect class="sk-s" x="160" y="142" width="16" height="8"/>`,
    `<rect class="sk-s" x="322" y="142" width="16" height="8"/><rect class="sk-s" x="350" y="136" width="36" height="14"/>`,
    `<rect class="hb-zone" x="112" y="132" width="76" height="20"/><rect class="hb-zone" x="314" y="132" width="80" height="20"/>`,
    small(150, 118, 'Kapton bant'),
    small(354, 118, 'Kapton bant'),
    // nozul
    `<path class="sk-s" d="M222 22 H278 L270 92 H230 Z"/>`,
    text(250, 50, 'nozul'),
    small(250, 64, '8–10 mm'),
    tick(238, 94, 236, 124),
    tick(250, 94, 250, 124),
    tick(262, 94, 264, 124),
    small(330, 40, 'sıcak hava 350–380 °C', 'start'),
    small(330, 56, 'akış orta, 15–25 mm yükseklik', 'start'),
    small(330, 72, 'küçük daireler çiz', 'start'),
    // alt ön ısıtıcı
    `<rect class="hb-danger" x="140" y="196" width="220" height="16"/>`,
    `<rect class="sk-s" x="140" y="196" width="220" height="16"/>`,
    tick(200, 194, 200, 176),
    tick(250, 194, 250, 176),
    tick(300, 194, 300, 176),
    small(250, 228, 'alttan ön ısıtma 120–150 °C'),
    small(198, 102, 'flux'),
    tick(202, 107, 213, 140),
  ].join(''),
  500,
  240,
);

// ---------------------------------------------------------------- anlatım
export default {
  sections: [
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        { p: 'Entegre devre (IC, çip) arızası, tamircinin en çok "her şey sağlam görünüyor ama cihaz çalışmıyor" dediği durumdur. Kondansatör şişer, direnç kararır, sigorta kopar; ama bir entegre çoğu zaman dışarıdan hiçbir iz vermeden bozulur. Bu yüzden entegre arızasını gözle değil **ölçüm ve eleme** ile bulursun. Yukarıdaki **3B tezgâhta** kontrol kartı üzerinde kısa devre hattının bulunmasını, enjeksiyonu ve sıcak hava ile çipin değiştirilmesini adım adım izleyebilirsin.' },
        { h: 'Müşteri şikâyeti nasıl gelir?' },
        { list: [
          '"Hiç açılmıyor, ışığı bile yanmıyor": çoğu zaman bir besleme hattı (3,3 V, 1,8 V, 5 V) kısa devreye çekilmiştir; regülatör ya korumaya girer ya da kendisi de yanar.',
          '"Şarj aleti takınca adaptörün ışığı sönüyor ya da adaptör tıkırdıyor": girişteki koruma entegresi veya şarj entegresi kısa devre olmuştur, adaptör aşırı akım korumasına girer.',
          '"Açılıyor ama bir özelliği çalışmıyor" (ses yok, dokunmatik tepkisiz, Wi-Fi yok, bir USB portu ölü): o işlevi yapan çevre entegresi, kendi hattıyla birlikte bozulmuştur.',
          '"Elimi değdirince ısındığını hissettim", "çip çok sıcak": kısa devre olmuş bir entegre, hattından akım çekip ısıya çevirir.',
          '"Kablo takarken çıtırtı duydum, sonra çalışmadı": klasik **ESD** (elektrostatik boşalma) ya da sıcak takma (hot plug) hasarı.',
          '"Yıldırım düştükten sonra modem/TV çalışmıyor": hatta gelen aşırı gerilim, hatla doğrudan bağlantılı arayüz entegresini (Ethernet PHY, RS-485 sürücü, tuner) delmiştir.',
        ] },
        { h: 'Gözle, kokuyla, elle ilk gözlem' },
        { p: 'Kartı enerjisiz olarak iyi ışık altında, büyüteç ya da USB mikroskopla tara. Entegrenin üstünde **küçük bir krater, çatlak ya da kabarcık** (popcorn etkisi) arıyorsun; ağır kısa devrelerde çip gövdesinin ortasında iğne başı kadar bir delik ve etrafında kahverengi halka görülür. Bacakların arasında **lehim köprüsü**, kararmış lehim maskesi, kabarmış yol, yanık flux izi de bakılacak yerlerdir. Yanık epoksinin keskin, tatlımsı bir kokusu vardır; burnunu karta yaklaştırıp hangi bölgeden geldiğini bulmaya çalış.' },
        { p: 'İlk ölçümleri yapmadan **cihaza tekrar tekrar enerji verme**. Kısa devre olmuş bir hat her açılışta regülatörü, yolu ve bazen kart katmanlarını biraz daha yakar. Önce enerjisiz ölçüm (direnç ve diyot kipi), sonra kontrollü enerji (akım sınırlı besleme) gelir.' },
        { table: { head: ['Belirti', 'Olası entegre', 'İlk bakılacak'], rows: [
          ['Hiç açılmıyor, kaynak akım sınırında', 'Besleme hattındaki herhangi bir çip ya da MLCC', 'Hat ile GND arası direnç'],
          ['Şarj yok, adaptör korumaya giriyor', 'Şarj/güç yönetim entegresi (PMIC), giriş koruma çipi', 'Giriş hattının (VBUS) direnci'],
          ['Tek bir port ölü', 'Arayüz çipi (USB, Ethernet PHY, RS-485)', 'Port pinlerinin GND’ye diyot değerleri'],
          ['Açılıyor, hemen kapanıyor', 'Kısmi kısa devre (bir kaç ohm) olan çip', 'Çalışırken hat gerilimi ve akım'],
          ['Rastgele donma, ayar kaybı', 'Bellek (EEPROM/flash), saat kristali, besleme dalgalanması', 'Besleme dalgalanması, kristal, yazılım'],
        ] } },
        { box: 'note', title: 'Hangi cihazlarda sık?', text: 'Akıllı telefon ve tabletlerde (PMIC, şarj çipi, ekran arka ışık sürücüsü), dizüstü bilgisayarlarda (şarj kontrol entegresi, 3,3 V/5 V anahtarlamalı regülatör), oyun kollarında, akıllı ev modüllerinde (Wi-Fi modülünün 3,3 V hattı), endüstriyel kartlarda (RS-485 ve CAN sürücüleri, optokuplör) ve kombilerin kontrol kartlarında (mikrodenetleyici ve sürücü çipleri).' },
      ],
    },
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        { p: 'Bir entegre, tek bir silikon kalıp (die) üzerine yerleştirilmiş binlerce ile milyarlarca transistörden oluşur. Kalıp çok ince oksit katmanları ve mikron altı metal yollarla örülüdür; çevresine bağlantı telleri (bonding wire) ile bacaklara bağlanır ve epoksi gövdeyle kapatılır. Her girişte ve çıkışta, pini besleme ve toprağa bağlayan küçük **koruma diyotları (ESD diyotları)** bulunur. Bu yapı çok küçük enerjileri taşıyacak şekilde tasarlandığı için, aşırı gerilim ya da akım geldiğinde ince oksit delinir ve pin ile besleme ya da toprak arasında kalıcı bir iletken yol oluşur. Tamircinin gördüğü "kısa devre çip" budur.' },
        { h: 'Bozulma mekanizmaları' },
        { list: [
          '**ESD (elektrostatik boşalma):** Halı üzerinde yürüyen bir insan 5–15 kV biriktirebilir. Dokunduğu anda bu yük nanosaniyeler içinde bir pinden boşalır. Koruma diyotları bir sınıra kadar dayanır; aşılırsa kapı oksidi delinir. Hasar hemen ortaya çıkabilir ya da çip "yaralı" çalışıp haftalar sonra (gizli hasar, latent damage) tamamen bozulabilir.',
          '**Aşırı gerilim (EOS, electrical overstress):** Yanlış adaptör (5 V yerine 12 V), ters takılan pil, regülatörün kendisi kısa devre olup girişi doğrudan çıkışa vermesi, endüktif yükten gelen geri tepme gerilimi. 3,3 V’luk bir çipin mutlak sınırı çoğunlukla 3,6–4,0 V’tur; 5 V gelmesi bile onu öldürebilir.',
          '**Kilitlenme (latch-up):** Bir pine besleme geriliminden yüksek ya da topraktan düşük gerilim gelince (ör. çip enerjisizken sinyal hattından gerilim gelmesi), çipin içindeki parazitik tristör yapısı tetiklenir ve besleme ile toprak arasını kısa devre eder. Akım sınırlanmazsa çip saniyeler içinde yanar.',
          '**Isı:** Soğutması yetersiz güç çipleri (motor sürücü, ses yükselteci, LED sürücüsü), tozlu soğutucu, kurumuş termal macun (bkz. **Aşırı ısınma**). Yüksek sıcaklık hem anlık yanmaya hem de elektromigrasyon gibi yavaş yaşlanmaya yol açar.',
          '**Nem ve korozyon:** Bacaklar arasında iletken yol oluşur, kaçak akım çipi yanlış çalıştırır; ağır durumda bacaklar çürür (bkz. **Sıvı teması ve korozyon**).',
          '**Mekanik gerilme:** Kartın eğilmesi, düşme, büyük BGA çiplerin altındaki lehim toplarında çatlama; seramik kondansatörde (MLCC) olduğu gibi çatlak sonucu iç kısa devre.',
          '**Üretim ve sahte parça:** Ucuz kaynaklardan gelen yeniden etiketlenmiş ya da sahte çipler, düşük gerilim payıyla çalışıp erken bozulur.',
        ] },
        { example: { title: 'Bir ESD darbesi ne kadar sert?', q: 'İnsan vücudu modeli (HBM) ile vücudu 100 pF’lık bir kondansatör, teni 1,5 kΩ’luk bir direnç gibi düşün. 8 kV yüklü bir kişi bir pine dokunursa tepe akımı, boşalma süresi ve enerji ne olur?', given: ['C = 100 pF', 'R = 1,5 kΩ', 'V = 8 kV'], steps: [`Tepe akımı: I = V / R = 8000 / 1500 ≈ ${fmt(Ipk, 1)} A.`, `Zaman sabiti: τ = R · C = 1500 · 100 pF = ${fmt(tau * 1e9, 0)} ns; boşalma birkaç yüz nanosaniyede biter.`, `Enerji: E = ½ · C · V² = ½ · 100·10⁻¹² · 8000² ≈ ${fmt(Eesd * 1000, 1)} mJ.`, 'Bu enerji küçük görünür; ama mikron altı bir oksit katmanında, nanosaniyeler içinde açığa çıktığı için yerel olarak eritecek kadar yoğundur.'], result: `Yaklaşık ${fmt(Ipk, 1)} A tepe akımı ve ${fmt(Eesd * 1000, 1)} mJ enerji: hissedemeyeceğin bir kıvılcım bile korumasız bir çipi delmeye yeter.` } },
        { h: 'Zincirleme arızalar: kök nedeni unutma' },
        { p: 'Kısa devre olmuş bir entegreyi değiştirip geçmek, tamirin yarısıdır. Her zaman sor: **bu çipi ne bozdu ve bu çip bozulunca neyi de bozdu?**' },
        { table: { head: ['Görülen arıza', 'Olası kök neden', 'Birlikte kontrol et'], rows: [
          ['3,3 V hattında çip kısa', 'Regülatör girişi çıkışa geçmiş (aşırı gerilim)', 'Regülatör, giriş gerilimi, aynı hattaki diğer çipler'],
          ['USB arayüz çipi ölü', 'ESD, hatalı kablo, toprak farkı', 'Port üzerindeki TVS diyot, seri dirençler'],
          ['Motor sürücü çip yanmış', 'Kilitlenmiş motor, kısa devre sargı, soğutma yok', 'Motor sargısı, soğutucu, termal ped'],
          ['RS-485 sürücü kısa', 'Hatta yıldırım ya da yanlış kablolama (24 V hatta)', 'Hat koruma diyotları, sigorta/PTC'],
          ['PMIC kısa, sigorta açık', 'Uyumsuz hızlı şarj adaptörü, sıvı', 'Giriş koruma çipi, şarj soketi, korozyon'],
        ] } },
        { box: 'tip', text: 'Bir hattaki çip kısa devre olunca o hattı besleyen regülatör de genellikle zarar görür. Tersine, regülatör çıkışı yükseldiği için hattaki çiplerin birkaçı birden ölmüş olabilir. Yeni çipi takmadan önce regülatörü **yük olmadan** (çıkışına 100 Ω–1 kΩ test direnci bağlayarak) dene; çıkış doğru değilse yeni çipini de yakar (bkz. **Regülatör arızası**).' },
      ],
    },
    {
      id: 'hazirlik',
      title: 'Aletler, malzeme ve güvenlik',
      blocks: [
        { p: 'Entegre değişimi, tamircinin ince el işçiliği istediği yerdir. Doğru aletlerle bir QFN çipi on dakikada değiştirirsin; yanlış aletlerle kartın pedlerini kaldırıp kartı çöpe atarsın.' },
        { table: { head: ['Alet / malzeme', 'Ne için', 'Not'], rows: [
          ['Multimetre (düşük direnç çözünürlüğü iyi)', 'Hat–GND direnci, diyot kipi', '0,1 Ω çözünürlük yeterli; prob direncini sıfırla'],
          ['Ayarlı güç kaynağı (akım sınırlı, CC/CV)', 'Gerilim enjeksiyonu', '0–5 V, en az 3 A; akım göstergesi şart'],
          ['Termal kamera veya IR termometre', 'Isınan çipi bulmak', 'Yoksa izopropil alkol (IPA) ya da parmak testi'],
          ['İzopropil alkol (≥ %99) ve fırça', 'Alkol testi, flux temizliği', 'Su içeren alkol kullanma'],
          ['Sıcak hava istasyonu (hot air)', 'SMD çip sökme/takma', 'Ayarlanabilir sıcaklık ve akış, birkaç nozul'],
          ['Alt ön ısıtıcı (preheater)', 'Büyük, çok katmanlı kartlar', '120–150 °C; pedlerin kalkmasını önler'],
          ['Havya (ince ve kesik uç)', 'Pad temizleme, bacak lehimleme', '330–360 °C kurşunsuz lehimde'],
          ['Flux (jel / yapışkan)', 'Lehimin akması, oksit giderme', 'Temizlenmesi kolay (no-clean ya da suda çözünen değil, alkolle temizlenen)'],
          ['Lehim fitili (desoldering braid)', 'Pedleri düzleştirme', '1,5–2 mm genişlik'],
          ['Kapton bant ve alüminyum folyo', 'Komşu parçaları ısıdan korumak', 'Plastik konnektörler eriyebilir'],
          ['ESD bilekliği, ESD mat, cımbız', 'Statik korunma, çip tutma', 'Bileklik 1 MΩ dirençle toprağa'],
          ['Düşük erime noktalı lehim alaşımı', 'Zor çipleri düşük ısıda sökmek', 'Kalıntısı mutlaka temizlenmeli'],
          ['Programlayıcı ve SOIC kıskacı', 'Bellek/mikrodenetleyici yazmak', 'Gerilim seviyesine (1,8 / 3,3 / 5 V) dikkat'],
        ] } },
        { h: 'İşe başlamadan güvenlik' },
        { steps: [
          'Cihazı şebekeden ve bataryadan ayır. Telefon ve dizüstüde batarya konnektörünü **ilk iş** sök; enerjisiz sandığın kart batarya ile hâlâ beslenir.',
          'Şebekeye bağlı cihazlarda (TV, kombi, adaptörlü cihaz) büyük kondansatörü boşalt: ≈ 325 V DC tutabilir. Ölçerek sıfır olduğunu gör (bkz. **Tamirde güvenlik**).',
          'ESD bilekliğini tak, kartı ESD matın üzerine koy. Yedek çipleri anti-statik poşetinden ancak lehimleme anında çıkar.',
          'Sıcak havayı çalıştırmadan önce masadaki kâğıt, plastik ve alkol şişesini uzaklaştır. IPA yanıcıdır: sıcak havayı alkol buharı olan karta tutma, önce kurusun.',
          'Lehim dumanını çekmek için aspiratör ya da fanlı filtre kullan; flux dumanı solunum yollarını tahriş eder.',
          'Sıcak havayı her zaman kendi tutucusuna koy; çoğu istasyon tutucuda soğuma kipine geçer. Kapatırken fanın soğuma döngüsünü bitirmesini bekle, fişi hemen çekme.',
        ] },
        { box: 'warn', text: 'Enjeksiyon için ayarlı güç kaynağını **asla** çipin anma geriliminin üstüne çıkarma ve akım sınırını önce düşük ayarla. 3,3 V’luk bir hatta 5 V vermek, sağlam çipleri de öldürür; amacın bulmak, yeni arıza üretmek değil.' },
      ],
    },
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        { p: 'Entegre teşhisinin ana sorusu şudur: **hangi hat bozuk ve o hatta bağlı onlarca parçadan hangisi suçlu?** Bir 3,3 V hattına bir mikrodenetleyici, bir Wi-Fi modülü, bir bellek ve yirmi tane 100 nF dekuplaj kondansatörü bağlı olabilir. Direnç ölçümü sana yalnızca "hat kısa" der; hangisi olduğunu söylemez. O yüzden önce hattı bulur, sonra suçluyu ısı ya da gerilim düşümüyle ararsın.' },
        { h: '1. Hat–toprak direnci (enerjisiz)' },
        { steps: [
          'Kart enerjisiz, kondansatörler boş. Multimetreyi **direnç (Ω)** kipine al, probları birbirine değdirip okunan prob direncini (genellikle 0,1–0,3 Ω) not et.',
          'Siyah probu kartın toprağına (GND: USB soketinin gövdesi, vida deliği, büyük bakır alan) koy. Kırmızı probu ölçeceğin hattaki bir kondansatörün sıcak ucuna koy.',
          'Değeri oku ve birkaç saniye bekle. Büyük kondansatörlü hatlarda değer önce düşük başlar, kondansatör dolarken yükselir; bu normaldir.',
          'Probları ters çevirip tekrar ölç. Çiplerin içindeki diyotlar yüzünden iki yönde farklı değer okuman normaldir.',
          'Aynı hattı **aynı model sağlam bir kartta** (varsa) ya da kartın diğer benzer hatlarıyla karşılaştır.',
        ] },
        { fig: figRail, caption: 'Hat–toprak direnci: regülatör çıkışı ayrılmış, ohmmetre 3,3 V hattı ile GND arasında. Hatta bağlı herhangi bir parça (U1, U2, U3 ya da C1) kısa devre ise okunan değer 1 Ω’un altına düşer.' },
        { table: { head: ['Hat', 'Sağlam (tipik)', 'Şüpheli', 'Kısa devre'], rows: [
          ['3,3 V (mikrodenetleyici, Wi-Fi)', '200 Ω – birkaç kΩ, yükselen', '10 – 50 Ω', '< 2 Ω, sabit'],
          ['1,0 – 1,8 V (işlemci çekirdeği)', '2 – 50 Ω (doğal olarak düşük)', '0,5 – 2 Ω', '< 0,3 Ω'],
          ['5 V / VBUS (USB giriş)', 'kΩ – MΩ', '50 – 500 Ω', '< 5 Ω'],
          ['Pil hattı (VBAT, 3,7 V)', 'yüzlerce kΩ', '1 – 10 kΩ', '< 10 Ω'],
          ['Pin–GND diyot kipi (kırmızı GND’de)', '0,35 – 0,70 V', '0,15 – 0,30 V', '0,00 – 0,05 V, bip'],
        ] } },
        { box: 'tip', title: 'Çekirdek hattına aldanma', text: 'İşlemci, FPGA ve büyük SoC’lerin 0,8–1,2 V’luk çekirdek hatları sağlamken de birkaç ohm hatta 1 Ω’un altında okunabilir; çünkü milyarlarca transistörün kaçak akımları paraleldir. "1 Ω okudum, kısa" demeden önce sağlam bir kartla karşılaştır ya da şemadaki tipik değere bak.' },
        { h: '2. Kısa devreyi hattın kaynağından ayır' },
        { p: 'Hattı besleyen regülatörü ayırmazsan, onu da ölçüme katmış olursun; ayrıca enjeksiyon sırasında geri beslenen regülatör zarar görebilir. Regülatörle hat arasında bir bobin, 0 Ω direnç ya da sigorta varsa onu sök; yoksa regülatörün çıkış bacağını kaldır. Ölçümü tekrarla: hat hâlâ kısa ise suçlu yükte, değilse regülatörün kendisinde.' },
        { h: '3. Akım sınırlı gerilim enjeksiyonu' },
        { p: 'Kısa devreyi bulmanın en hızlı yolu, hatta kontrollü bir akım basmak ve hangi parçanın ısındığını görmektir. Kısa devre olan parça hattın neredeyse bütün akımını çeker; sağlam çipler o düşük gerilimde neredeyse hiç akım çekmez. Böylece ısı yalnız suçluda toplanır.' },
        { steps: [
          'Ayarlı güç kaynağını karttan **ayrıkken** ayarla: gerilimi hattın anma geriliminin altında bir değere getir (3,3 V hattı için 1,0 V iyi bir başlangıç; çekirdek hattı için 0,5–0,8 V).',
          'Akım sınırını 0,5 A ile başlat. Kırmızı uç hatta (bir kondansatörün sıcak ucu), siyah uç GND’ye.',
          'Kaynağı aç ve ekrana bak: gerilim ayarladığın değerde kaldı ve akım düşükse (birkaç mA) hat kısa değil. Gerilim çöktü ve akım sınırdaysa kaynak CC (sabit akım) kipindedir: kısa devre var.',
          'Akım sınırını yavaşça 1–2 A’ya, gerekiyorsa 3 A’ya çıkar. Hedef, suçlu parçada 0,5–2 W ısı üretmektir.',
          'Termal kamerayla kartı tara ya da sıcak noktayı aşağıdaki yöntemlerle bul. 10–30 saniye içinde suçlu belirginleşir.',
          'Bulunca kaynağı kapat, parçayı işaretle. Kartı gereğinden uzun ısıtma: ince yollar ve küçük parçalar da ısınır.',
        ] },
        { fig: figInject, caption: `Enjeksiyon: ${fmt(J0.V / J0.I)} Ω’luk bir kısa devreye 1,0 V / 2 A sınırla basılan ${fmt(J0.I, 2)} A neredeyse tümüyle U3’ten geçer ve orada ${fmt(J0.P, 2)} W ısı üretir.` },
        { h: 'Termal kamera yoksa: alkol ve parmak testi' },
        { list: [
          '**IPA (alkol) testi:** Şüpheli bölgeye fırçayla ince bir izopropil alkol tabakası sür ve enjeksiyonu başlat. Isınan parçanın üstündeki alkol diğerlerinden çok daha hızlı buharlaşır; kuruyan ilk nokta suçludur. Alkol buharlaşınca sıcak havayı yaklaştırma.',
          '**Parmak testi:** Enjeksiyon düşük güçteyken (≤ 1 W) parmak ucunu ya da üst dudağının iç kısmını değil, işaret parmağının sırtını parçalara yaklaştır. Ilık hissettiren parça odur. Yüksek akımda yanabilirsin; dikkatli ol.',
          '**Dondurucu sprey / reçine buharı:** Kartı dondurucu spreyle buzlandırıp enjeksiyon yapınca ilk eriyen nokta suçludur. Kolofon (reçine) dumanını kartın üstüne yoğunlaştırıp ince bir beyaz tabaka oluşturmak da aynı işi görür.',
          '**Gerilim düşümü (mV) yöntemi:** Termal yöntemler çok düşük dirençli kısa devrede işe yaramazsa, enjeksiyon sırasında hattın farklı noktaları arasındaki milivoltları ölç; gerilim düşümü kısa devreye doğru artar.',
        ] },
        { example: { title: 'Örnek 1: 3,3 V hattında 0,5 Ω', q: 'Bir akıllı ev modülünün 3,3 V hattı GND’ye 0,5 Ω okunuyor. Kaynağı 1,0 V ve 3 A sınıra ayarlarsan ne olur? Sınırı 1 A yaparsan?', given: ['R = 0,5 Ω', 'Ayar: 1,0 V', 'Sınır: 3 A ya da 1 A'], steps: [`3 A sınırla: 1,0 V / 0,5 Ω = ${fmt(1.0 / 0.5, 1)} A çekilir; bu 3 A’nın altında, kaynak CV kipinde kalır: I = ${fmt(E1a.I, 1)} A, P = ${fmt(E1a.P, 1)} W.`, `1 A sınırla: 2 A isteyen yük sınıra çarpar, kaynak CC kipine geçer: I = ${fmt(E1b.I, 1)} A, V = I · R = ${fmt(E1b.V, 2)} V, P = ${fmt(E1b.P, 2)} W.`, `İlk ayarda ${fmt(E1a.P, 1)} W, küçük bir SOT-23 ya da QFN çipi birkaç saniyede belirgin ısıtır; ikinci ayarda ${fmt(E1b.P, 2)} W daha yavaş ama daha güvenlidir.`], result: `Önce ${fmt(E1b.P, 2)} W ile başla, termal kamerada iz yoksa akımı artırıp ${fmt(E1a.P, 1)} W’a çık. Gerilim hiçbir zaman 3,3 V’u aşmaz, sağlam çipler korunur.` } },
        { example: { title: 'Örnek 2: Milivolt ile yön bulma', q: 'Kısa devre 0,1 Ω altında, hiçbir parça belirgin ısınmıyor. Hatta 2 A enjekte ediyorsun. 0,3 mm genişliğinde, 20 mm uzunluğunda bir yol boyunca ne kadar gerilim düşümü beklersin?', given: ['Bakır kalınlığı 35 µm (1 oz)', 'ρ = 1,72·10⁻⁸ Ω·m', 'Yol: 0,3 mm × 20 mm', 'I = 2 A'], steps: [`Kare başına direnç: R□ = ρ / t = 1,72·10⁻⁸ / 35·10⁻⁶ ≈ ${fmt(Rsq * 1000, 2)} mΩ.`, `Kare sayısı: 20 / 0,3 ≈ ${fmt(nSq, 0)}; yol direnci ≈ ${fmt(Rtr * 1000, 0)} mΩ.`, `Gerilim düşümü: 2 A · ${fmt(Rtr * 1000, 0)} mΩ ≈ ${fmt(Vtr * 1000, 0)} mV.`, 'Multimetreyi mV kipinde, iki probu yolun iki ucuna koy: akım bu yoldan geçiyorsa onlarca mV okursun; kısa devrenin olmadığı dala giden yolda akım yoktur, 0 mV okursun.'], result: `Yaklaşık ${fmt(Vtr * 1000, 0)} mV: akım geçen dalı kolayca seçersin. Her çatalda düşümün sürdüğü dalı izle; düşümün bittiği yerdeki parça suçludur.` } },
        { h: '4. Kısa devre yoksa: pin pin diyot kipi' },
        { p: 'Hat kısa değil ama bir işlev ölü ise (ör. tek bir USB portu), entegrenin ilgili pinlerini karşılaştırmalı ölç. Multimetreyi **diyot kipine** al; **kırmızı probu GND’ye**, siyahı pine koy. Bu yönde pinin GND’ye giden ESD diyodunu ölçersin: sağlam pinlerde 0,35–0,70 V okunur. Aynı işlevi gören simetrik pinler (D+ ile D−, TX ile RX, sol ile sağ ses kanalı) birbirine yakın değer vermeli. Bir pin 0,00–0,05 V ve bip veriyorsa kısa, OL veriyorsa bacak kopuk ya da iç bağlantı açık olabilir. Sağlam bir kartla karşılaştırmak burada da en güvenilir yoldur.' },
        { h: '5. Çalışırken ölçüm (kısa devre yoksa)' },
        { list: [
          'Besleme pinlerinde (VCC, VDD) gerilim doğru mu? Çipin altındaki GND pinleri gerçekten GND mi?',
          'Etkinleştirme (EN), sıfırlama (RESET, aktif düşük) pinleri doğru seviyede mi? RESET sürekli düşükte kalan bir çip ölü gibi görünür.',
          'Saat var mı? Kristalin iki ucunda osiloskopla sinüs görmelisin (multimetrede yaklaşık VCC’nin yarısı).',
          'Çip ısınıyor mu ama hat kısa değil mi? Kısmi bozulma ya da yanlış yazılım döngüsü olabilir.',
        ] },
        { fig: figTree, caption: 'Entegre arızası için karar ağacı: önce hat direnci, sonra kaynağı ayır, enjeksiyonla ısınan parçayı bul; kısa yoksa pin pin diyot kipi ve çalışırken ölçüm.' },
        { box: 'mistake', text: 'Hattaki suçlu çoğu zaman pahalı çip değil, ucuz **MLCC kondansatördür**. Kartın eğilmesiyle çatlayan 0402 boyutunda bir 100 nF kondansatör, bütün hattı kısa devre eder. Isınan parçanın gerçekten çip mi, yanındaki kondansatör mü olduğunu büyüteçle kontrol et; önce kondansatörü sök ve hattı tekrar ölç.' },
      ],
    },
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        { p: 'Suçluyu buldun. Şimdi doğru yedeği seç, eskisini kartı yormadan sök, pedleri hazırla ve yenisini düzgün lehimle. Bu bölümde en sık karşılaşılan paketler için yöntem veriyoruz: SOT-23 (3–6 bacaklı küçük transistör/regülatör), SOIC (iki yanda bacaklı, 1,27 mm aralık) ve QFN (bacaksız, altında termal pedli).' },
        { h: 'Doğru yedek parçayı seç' },
        { list: [
          '**Parça kodunu oku:** Çipin üstündeki yazıyı büyüteçle oku. Küçük paketlerde yalnızca 2–4 karakterlik bir işaret kodu (marking code) bulunur; bu kod paket tipiyle birlikte aranarak gerçek parça bulunur. Aynı kod farklı üreticilerde farklı parça olabilir; şemaya ve çevre devreye göre doğrula.',
          '**Paketi eşleştir:** SOIC-8 (gövde 3,9 mm) ile SOIC-8 geniş (5,3 mm) aynı değil; QFN-20 4×4 ile 3×3 aynı değil. Datasheet’teki paket çizimine bak.',
          '**Gerilim, sıcaklık, hız:** Aynı aile içinde 1,8 V ve 3,3 V sürümler, ticari (0–70 °C) ve endüstriyel (−40–85 °C) sınıflar bulunur. Eşdeğer seçerken bunlardan geri gitme.',
          '**Programlanmış mı?** Mikrodenetleyici, EEPROM, flash bellek gibi çipler içindeki yazılım ya da ayar ile çalışır; boş çip takarsan cihaz çalışmaz (aşağıya bak).',
          '**Güvenilir kaynak:** Sahte ve yeniden etiketlenmiş çip yaygındır. Çok ucuz ve bol stoklu "orijinal" ilanlara şüpheyle yaklaş.',
        ] },
        { table: { head: ['Paket', 'Sıcak hava', 'Akış / nozul', 'Ön ısıtma', 'Not'], rows: [
          ['SOT-23, SOD-123', '320 – 350 °C', 'düşük / 3–5 mm', 'gerekmez', 'Havyayla iki bacağı dönüşümlü ısıtmak da olur'],
          ['SOIC-8 / -16', '340 – 370 °C', 'orta / 6–8 mm', 'büyük kartta 100 °C', 'Düşük erime alaşımı ile havyayla da sökülür'],
          ['QFN 3×3 – 5×5', '350 – 380 °C', 'orta / 8–10 mm', '120 – 150 °C', 'Alt termal ped en son erir; sabırlı ol'],
          ['TQFP-48 / -64', '350 – 380 °C', 'orta / kare veya 10 mm', '120 – 150 °C', 'Bacaklar kolay eğilir, cımbızla zorlama'],
          ['BGA', 'profilli istasyon', 'özel nozul', '150 °C ve üzeri', 'Başlangıç işi değil; topları yeniden atmak gerekir'],
        ] } },
        { p: 'Tablodaki sıcaklıklar kurşunsuz lehim (SAC, ≈ 217–221 °C erime) içindir; kurşunlu lehimde (≈ 183 °C) 20–30 °C daha düşük başlayabilirsin. İstasyonun gösterdiği sıcaklık nozul ucundaki gerçek hava sıcaklığı değildir; sıcaklık nozul çapına, akışa ve mesafeye göre değişir. İlk kez kullandığın istasyonu ısıl çift (termokupl) ile bir kez ölç.' },
        { h: 'Sıcak hava ile sökme (QFN ve SOIC)' },
        { steps: [
          'Kartı ESD matın üzerine, tercihen bir kart tutucusuna sabitle. Büyük ve çok katmanlı kartlarda alt ön ısıtıcıyı 120–150 °C’ye ayarla ve kartın 2–3 dakika ısınmasını bekle.',
          'Komşu plastik parçaları (konnektör, buton, kristal kutusu, elektrolitik kondansatör) **Kapton bant** ya da katlanmış alüminyum folyo ile ört.',
          'Çipin çevresine ince bir kat **flux** sür. Flux ısıyı eşit dağıtır ve lehimin oksitlenmesini engeller.',
          'Nozulu çipin boyuna uygun seç, çipe 15–25 mm yükseklikten dik tut. Hava akışını orta ayarla; çok yüksek akış küçük komşu parçaları uçurur.',
          'Nozulu çipin üstünde küçük daireler çizerek gezdir. 20–40 saniye içinde bacakların lehimi parlar ve akar; QFN’de alt termal ped birkaç saniye daha ister.',
          'Lehim eridiğinde çipi cımbızla **zorlamadan**, yalnızca hafifçe dürterek kontrol et: kendi kendine kayıyorsa tümüyle erimiştir. Ancak o zaman dikey olarak kaldır. Zorlarsan pedleri kartla birlikte koparırsın.',
          'Sıcak havayı uzaklaştır ve kartın kendi kendine soğumasını bekle; üzerine üfleme ya da alkol dökme.',
        ] },
        { fig: figHotAir, caption: 'QFN söküm düzeni: nozul çipin üstünde, komşu parçalar Kapton bantla korunmuş, kenarda flux, alttan ön ısıtma kartın eğilmesini ve pedlerin kalkmasını önler.' },
        { h: 'Pedleri hazırla' },
        { steps: [
          'Pedlere taze flux sür. Havyayı 330–350 °C’ye ayarla, ucunda biraz lehim olsun.',
          'Lehim fitilini pedlerin üstüne koy, havyayı fitile bastır ve **sürtmeden** kaldırarak ilerle. Amaç pedleri düz ve ince bir lehimle kaplı bırakmak.',
          'QFN termal pedini çok düz bırak; tümsek kalırsa çip yamuk oturur ve bacaklar lehimlenmez.',
          'Kalıntıyı izopropil alkol ve fırça ile temizle, büyüteçle pedleri kontrol et: kalkmış, kopmuş ped varsa önce onu onar (bkz. **Kopmuş yol ve kalkmış ped**).',
        ] },
        { h: 'Yeni çipi takma' },
        { list: [
          '**Pin 1 yönü:** Çipin üstündeki nokta, çentik ya da eğik kenar pin 1’i gösterir. Kartın baskısında da (silkscreen) bir nokta ya da köşe işareti bulunur. Ters takılan çip ilk enerjide yanar. Sökmeden önce fotoğraf çekmek en güvenli yoldur.',
          '**SOT-23 ve SOIC:** Bir köşe pedine az lehim koy, çipi yerleştirip o bacağı lehimle, hizayı kontrol et, karşı köşeyi lehimle. Sonra bütün bacaklara flux sürüp havyayı bacaklar boyunca kaydır (drag soldering); köprü olursa fitille al.',
          '**QFN:** Pedlere ince lehim (ya da lehim pastası) koy, flux sür, çipi pin 1’e göre hizala. Sıcak havayla ısıtınca çip yüzey gerilimiyle kendi kendine hizalanır (hafifçe "oturur"). Termal pede fazla lehim koyarsan çip yükselir ve kenar bacakları değmez.',
          '**Lehim kalitesi:** Bacak dibinde parlak, iç bükey bir dolgu (fillet) görmelisin. Mat, top gibi duran lehim soğuk lehimdir; bacaklar arası köprü kısa devredir (bkz. **Soğuk ve çatlak lehim**).',
        ] },
        { h: 'Yazılım ve programlama tuzağı' },
        { p: 'Mikrodenetleyici (MCU), seri EEPROM (24C02, 93C46 gibi), SPI flash (25Q serisi gibi) çipler cihazın yazılımını, kalibrasyon değerlerini, seri numarasını ya da ayarlarını taşır. Boş bir yedek takarsan cihaz ya hiç açılmaz ya da hatalı çalışır. Mümkünse **eski çipin içeriğini önce oku**: çip okunabiliyorsa bir programlayıcı ve SOIC kıskacıyla içeriğini yedekle, yeni çipe yaz. Kısa devre çip genellikle okunamaz; o zaman aynı model sağlam bir cihazdan ya da üreticinin servis dosyasından içerik gerekir. Bazı mikrodenetleyiciler okuma korumalıdır ve içerikleri hiçbir yoldan kopyalanamaz.' },
        { box: 'warn', title: 'Programlayıcı gerilimi', text: 'Ucuz USB programlayıcıların bir kısmı veri hatlarına 5 V verir. 3,3 V ya da 1,8 V’luk bir flash çipi bu gerilimle okumak onu bozabilir. Programlayıcının besleme ve sinyal gerilimini çipin datasheet’indeki değerle karşılaştır; gerekirse seviye dönüştürücü kullan. Çipi kartın üzerinde kıskaçla okurken kartın geri kalanı da beslenir; bazen çipi söküp okumak daha temizdir.' },
      ],
    },
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        { p: 'Yeni çipi taktın, lehimler parlak. Şimdi en riskli an: ilk enerji. Hata varsa (ters çip, köprü, ikinci bir kısa devre) onu yeni çipi de yakmadan yakalamak istiyorsun.' },
        { steps: [
          'Flux kalıntısını izopropil alkolle iyice temizle ve kartı kurut. Büyüteçle her bacakta köprü ve açık lehim ara.',
          'Enerjisiz ölçüm: aynı hat–GND direncini tekrar ölç. Değer artık sağlam aralıkta olmalı (3,3 V hattında yüzlerce Ω ya da kΩ, yükselen).',
          'Hattı besleyen regülatörü bağlamadan önce, hattı ayarlı kaynaktan **anma geriliminde** ve düşük akım sınırıyla (ör. 3,3 V, 100–200 mA) besle. Akımın beklenen değerde olduğunu gör: boşta bir mikrodenetleyici 5–50 mA, Wi-Fi modülü yayın anında 150–350 mA çeker.',
          'Her şey yolundaysa regülatör bağlantısını yerine koy ve cihazı **ana girişinden akım sınırlı kaynakla** ya da şebeke cihazıysa **seri lamba** ile ilk kez çalıştır.',
          'Çalışırken hattın gerilimini ölç: 3,3 V hattı 3,20–3,40 V aralığında olmalı. Gerilim düşükse hâlâ bir yük fazla akım çekiyordur.',
          'Değiştirdiğin çipin işlevini dene: port, ses, Wi-Fi, dokunmatik... Yük altında 15–30 dakika çalıştır.',
          'Isınma kontrolü: termal kamera ya da parmak testiyle yeni çipin ve regülatörün sıcaklığına bak. Normal çalışmada çoğu küçük çip 50 °C’nin altında kalır; güç çipleri datasheet’teki sınırın en az 20 °C altında olmalı.',
        ] },
        { table: { head: ['Ölçüm', 'Beklenen', 'Sorun varsa'], rows: [
          ['Hat–GND direnci (enerjisiz)', 'Sağlam kartla aynı', 'Köprü, ters çip, ikinci kısa'],
          ['Enjeksiyon 3,3 V / 200 mA sınır', 'Akım < 50 mA (boşta)', 'Kaynak CC’ye geçiyorsa hemen kapat'],
          ['Çalışırken 3,3 V hattı', '3,20 – 3,40 V', 'Düşük: aşırı yük; yüksek: regülatör arızalı'],
          ['Kristal frekansı', 'Etikette yazan (ör. 8 MHz, 32,768 kHz)', 'Yok: kristal/yük kondansatörü, çip açılmıyor'],
          ['Çip sıcaklığı 15 dk sonra', '< 50 °C (sinyal çipi)', 'Kısmi kısa, yanlış parça, soğutma eksik'],
        ] } },
        { calc: {
          title: 'Enjeksiyon hesaplayıcı: kaynak hangi kipte, kısa devrede ne kadar ısı?',
          inputs: [
            { k: 'r', label: 'Hat–GND direnci', v: 0.8, unit: 'Ω' },
            { k: 'v', label: 'Kaynak gerilim ayarı', v: 1.0, unit: 'V' },
            { k: 'i', label: 'Akım sınırı', v: 2, unit: 'A' },
            { k: 'rail', label: 'Hattın anma gerilimi', v: 3.3, unit: 'V' },
          ],
          out: ({ r, v, i, rail }) => {
            if (!(r > 0) || !(v > 0) || !(i > 0) || !(rail > 0)) return 'Bütün değerler sıfırdan büyük olmalı.';
            if (v > rail) return `Ayar (${fmt(v, 2)} V) hattın anma geriliminden (${fmt(rail, 2)} V) yüksek: sağlam çipleri yakabilirsin. Gerilimi ${fmt(rail * 0.3, 1)}–${fmt(rail * 0.5, 1)} V civarına indir.`;
            const s = inject(r, v, i);
            let tip = '';
            if (s.P < 0.3) tip = 'Isı çok az; suçlu zor ısınır. Akım sınırını artır ya da mV yöntemini dene.';
            else if (s.P <= 3) tip = 'Uygun aralık: termal kamera, alkol ya da parmak testiyle 10–30 s içinde bulunur.';
            else tip = 'Güç yüksek: ince yolları ve küçük parçaları yakabilirsin. Akım sınırını düşür.';
            if (r > 20) tip = 'Direnç yüksek; bu hat büyük olasılıkla kısa devre değil. Kısa devre yoksa enjeksiyon yerine çalışırken ölçüm yap. ' + tip;
            return `Kaynak ${s.mode} kipinde: I = ${fmt(s.I, 2)} A, V = ${fmt(s.V, 2)} V, kısa devrede ısı P = ${fmt(s.P, 2)} W. ${tip}`;
          },
        } },
        { box: 'tip', text: 'Tamirden sonra cihazı kapatıp açarak birkaç kez yeniden başlat. Bazı arızalar (kilitlenme, kötü lehim) yalnızca soğuk açılışta ya da tekrarlanan açılışta görünür.' },
      ],
    },
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        { box: 'mistake', title: 'Önce çip, sonra ölçüm', text: 'Isınan çipi bulup hemen sökmek, sonra hattın hâlâ kısa olduğunu görmek sık yaşanır: kısa devre çipin altındaki MLCC’de ya da aynı hattaki başka bir parçadaymış. Sökmeden önce şüpheli parçanın hattan ayrılabilen komşularını (kondansatör, bobin) sök ve tekrar ölç; pahalı çipe en son dokun.' },
        { box: 'mistake', title: 'Yüksek enjeksiyon gerilimi', text: '"Isınmıyor, gerilimi artırayım" deyip 3,3 V hattına 5 V basmak, sağlam çipleri de öldürür. Isıyı artırmak için gerilimi değil, **akım sınırını** artır; gerilim kısa devrede zaten düşer.' },
        { box: 'mistake', title: 'Pedleri koparmak', text: 'Lehim tümüyle erimeden çipi cımbızla çekmek pedleri karttan koparır. Çip kendi kendine kaymıyorsa daha ısıt, flux ekle ya da alttan ön ısıtma kullan. Yarım bir sabırsızlık, kartı tamir edilemez hâle getirir.' },
        { box: 'mistake', title: 'ESD’yi önemsememek', text: 'Yeni çipi kazaklı kolunla tutup ESD bilekliği takmadan lehimlemek, tamiri bir hafta sonra geri getirebilir. Gizli ESD hasarı hemen görünmez.' },
        { h: 'Kök nedeni önle' },
        { list: [
          'ESD’ye açık portlara (USB, Ethernet, düğme kabloları) TVS diyot ve seri direnç bulunup bulunmadığını kontrol et; tasarımda yoksa ve yer varsa ekle.',
          'Müşteriye doğru adaptörü kullanmasını söyle; gerilimi farklı, uyumsuz "hızlı şarj" adaptörleri giriş çiplerinin bir numaralı düşmanıdır.',
          'Güç çiplerinde soğutucu ve termal pedi yenile; tozlu ve sıcak çalışan cihaz aynı çipi yeniden yakar (bkz. **Aşırı ısınma**).',
          'Nemli ortamda çalışan kartlara (kombi, bahçe sensörü) konformal kaplama (koruyucu vernik) uygula.',
          'Enerji varken konnektör takıp çıkarmayın; özellikle sensör ve ekran kabloları sıcak takmaya karşı korumasızdır.',
        ] },
        { h: 'Tamir mi, değişim mi?' },
        { table: { head: ['Durum', 'Karar', 'Neden'], rows: [
          ['Ucuz cihaz, kısa devre SOT-23 regülatör', 'Tamir et', 'Parça birkaç lira, iş 10 dakika'],
          ['Kombi kartında yanmış sürücü çip', 'Tamir et (çip bulunursa)', 'Yeni kart pahalı; iş sınırlı'],
          ['Telefonda PMIC kısa, garantisi bitmiş', 'Deneyimine bağlı', 'BGA işi ve programlı parçalar; risk yüksek'],
          ['Okuma korumalı MCU kısa, yazılım yok', 'Genelde tamir edilmez', 'Yedek çip boş gelir, cihaz çalışmaz'],
          ['Ana işlemci (BGA) bozuk', 'Kart değişimi', 'Profil, top atma, özel ekipman ve parça bulunmaz'],
          ['Yıldırım sonrası çok sayıda hat ölü', 'Kart değişimi', 'Görünmeyen hasar çok; tekrar arıza olasılığı yüksek'],
        ] } },
        { p: 'Karar verirken sadece parça fiyatını değil, toplam süreyi, yazılım/programlama erişimini ve aynı arızanın tekrar etme riskini hesaba kat. Müşteriye, kartın başka gizli hasarları olabileceğini önceden söyle; özellikle aşırı gerilim ya da yıldırım sonrası arızalarda tek çip değişimi sorunu tümüyle çözmeyebilir.' },
        { box: 'life', text: 'Tamir atölyelerinde en çok değiştirilen "entegreler" aslında küçük güç parçalarıdır: SOT-23 paketli regülatörler, yük anahtarları (load switch), USB koruma çipleri. Bunlar hattın başında durduğu için ilk darbeyi alırlar ve çoğu kez arkalarındaki pahalı çipi korurlar.' },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { p: 'Entegre arızasında tahminle değil yöntemle ilerle: hat direnci, kaynağı ayırma, akım sınırlı enjeksiyon, sıcak noktayı bulma, sabırlı söküm, doğru ve gerekiyorsa programlanmış yedek, dikkatli ilk enerji. **🔬** Simülatördeki projelerde bir hattı kısa devre ederek bu ölçüm sırasını deneyebilirsin.' },
        { recap: [
          'Entegre arızası çoğu zaman görünmez; hat–GND direnci ve diyot kipiyle başlarsın.',
          'Kısa devre bir hattı önce besleyen regülatörden ayır, sonra suçluyu ara.',
          'Akım sınırlı enjeksiyonda gerilimi hattın anma geriliminin altında tut; ısıyı akım sınırıyla ayarla (0,5–2 W).',
          'Sıcak noktayı termal kamera, alkol (IPA) buharlaşması ya da parmak testiyle bul; çok düşük dirençte mV düşümüyle yön ara.',
          'Isınan parça çoğu zaman çip değil, çatlak MLCC’dir; ucuz parçayı önce dene.',
          'Sıcak havada flux, Kapton bant, uygun nozul ve büyük kartta alttan ön ısıtma kullan; çipi lehim tümüyle erimeden kaldırma.',
          'Pin 1 yönünü, paket ölçüsünü ve gerilim sınıfını doğrula; bellek ve mikrodenetleyiciler programlanmış olmalıdır.',
          'İlk enerjiyi akım sınırlı ver, hat gerilimini ve çip sıcaklığını ölç; kök nedeni (aşırı gerilim, ESD, ısı) gider.',
        ] },
        { check: [
          { q: '3,3 V hattı GND’ye 0,6 Ω okunuyor. İlk yapman gereken nedir?', a: 'Hattı besleyen regülatörü (bobin, 0 Ω ya da çıkış bacağı üzerinden) ayırıp tekrar ölçmek. Hâlâ kısaysa suçlu yükte, değilse regülatörün kendisindedir.' },
          { q: 'Enjeksiyonda neden gerilimi değil de akım sınırını artırırsın?', a: 'Gerilim hattın anma geriliminin üstüne çıkarsa sağlam çipler de bozulur. Kısa devrede gerilim zaten düşük kalır; ısıyı belirleyen akımdır, P = I² · R.' },
          { q: 'Termal kameran yok. Isınan çipi nasıl bulursun?', a: 'Şüpheli bölgeye ince bir izopropil alkol tabakası sürüp enjeksiyon yaparsın; alkolün ilk buharlaştığı yer sıcak noktadır. Düşük güçte parmak sırtıyla yoklama ya da dondurucu sprey de kullanılabilir.' },
          { q: 'Kısa devre 0,05 Ω ve hiçbir parça ısınmıyor. Ne yaparsın?', a: 'Enjeksiyon sırasında hattın dalları boyunca mV düşümünü ölçersin; akımın geçtiği dalda onlarca mV okunur, akımın gitmediği dalda 0 mV. Düşümün bittiği yerdeki parça suçludur.' },
          { q: 'QFN çipi sökerken lehim erimiş görünüyor ama çip kıpırdamıyor. Neden ve ne yaparsın?', a: 'Alttaki termal ped henüz erimemiştir. Flux ekleyip ısıtmayı sürdürür, gerekiyorsa alttan ön ısıtma kullanırsın. Zorla çekersen pedler kopar.' },
          { q: 'Bir kombi kartındaki 8 bacaklı EEPROM’u değiştirdin, kart açılmıyor. Olası neden?', a: 'Yeni EEPROM boştur; kalibrasyon ve ayar verileri yoktur. Eski çipin içeriği okunup yeni çipe yazılmalı ya da aynı model kartın verisi kullanılmalıdır.' },
          { q: 'ESD hasarının sinsi yanı nedir?', a: 'Çip hemen bozulmayabilir; gizli hasar alıp bir süre çalıştıktan sonra arızalanabilir. Bu yüzden çip değiştirirken ESD bilekliği ve mat kullanılır.' },
          { q: 'Yeni çipi taktıktan sonra ilk enerjiyi nasıl verirsin?', a: 'Önce enerjisiz hat direncini ölçer, sonra hattı ayarlı kaynaktan anma geriliminde ve düşük akım sınırıyla beslersin; akım normalse cihazı akım sınırlı kaynak ya da seri lamba ile çalıştırırsın.' },
        ] },
      ],
    },
  ],
};
