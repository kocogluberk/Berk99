// Tamir Atölyesi — Sigorta atmış: cihaz hiç açılmıyor
import { svg, line, res, text, small, tick, box, probe } from './draw.js';
import { plot } from '../lessons/kit.js';

const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
const VAC = 230;
const VPK = Math.SQRT2 * VAC; // tepe = bulk gerilimi (boşta)
const NTC_COLD = 5; // Ω, soğuk NTC
const R_LOOP = 0.6; // Ω, hat + köprü + kondansatör ESR (yaklaşık)
const I_INRUSH = VPK / (NTC_COLD + R_LOOP);
const I_INRUSH_NO = VPK / R_LOOP;
const P_OUT = 60; // W adaptör
const EFF = 0.85;
const PF = 0.55; // köprü + kondansatörlü girişin güç katsayısı
const P_IN = P_OUT / EFF;
const I_IN = P_IN / (VAC * PF);
const I_IN_LOW = P_IN / (100 * PF); // 100 V şebekede
const LAMP_W = 60;
const R_LAMP_HOT = (VAC * VAC) / LAMP_W;
const R_LAMP_COLD = R_LAMP_HOT / 10;
const I_LAMP_SHORT = VAC / R_LAMP_HOT;
const BLEED_R = 470e3; // X kondansatörü boşaltma direnci (2 × 470 kΩ seri olabilir)
const C_BULK = 100e-6;
const E_BULK = 0.5 * C_BULK * VPK * VPK;
const R_DIS = 2.2e3; // boşaltma direnci
const T_DIS = 5 * R_DIS * C_BULK; // 5τ
const P_DIS_PEAK = (VPK * VPK) / R_DIS;
// Ör. 2: I²t karşılaştırma
const I2T_INRUSH = I_INRUSH * I_INRUSH * 0.004 * 0.5; // yaklaşık üstel sönüm: I² · τ/2, τ = 4 ms
const I2T_T2A = 18; // A²s, tipik 5×20 T2A erime integrali
const I2T_F2A = 4; // A²s, tipik 5×20 F2A

const STD = [0.5, 0.63, 0.8, 1, 1.25, 1.6, 2, 2.5, 3.15, 4, 5, 6.3, 8, 10];
const pickFuse = (i) => STD.find((s) => s >= i) || null;
const F_EX = pickFuse(I_IN * 2);
const F_LOW = pickFuse(I_IN_LOW * 2);

// ---------------------------------------------------------------- şekiller
const blk = (x, y, w, l1, l2) => box(x, y, w, 40) + text(x + w / 2, y + 17, l1) + (l2 ? small(x + w / 2, y + 31, l2) : '');

const figChain = svg(
  blk(6, 40, 56, 'AC', '230 V') +
    tick(62, 60, 72, 60) +
    blk(72, 40, 56, 'F1', 'T2A') +
    tick(128, 60, 138, 60) +
    blk(138, 40, 56, 'NTC', '5 Ω') +
    tick(194, 60, 204, 60) +
    blk(204, 40, 62, 'Köprü', 'BD1') +
    tick(266, 60, 276, 60) +
    blk(276, 40, 66, 'C bulk', `${fmt(VPK, 0)} V`) +
    tick(342, 60, 352, 60) +
    blk(352, 40, 80, 'MOSFET', '+ trafo') +
    tick(432, 60, 442, 60) +
    blk(442, 40, 70, 'Çıkış', '12 V') +
    `<rect class="hb-danger" x="200" y="96" width="236" height="44" rx="4"/>` +
    text(318, 113, 'Sigortayı attıran kısa devre') +
    small(318, 129, 'çoğunlukla bu üç parçadan birindedir') +
    tick(235, 96, 235, 82) +
    tick(309, 96, 309, 82) +
    tick(392, 96, 392, 82) +
    `<rect class="hb-zone" x="2" y="150" width="198" height="30" rx="4"/>` +
    small(101, 169, 'MOV / X kondansatörü de bakılır') +
    small(260, 22, 'Enerji akışı: soldan sağa; F1 tüm akımın geçtiği ilk parça'),
  520,
  190,
);

// cam sigorta görünüşleri
const glass = (x, y, kind, label, sub) => {
  let s = `<rect class="sk-s" x="${x}" y="${y}" width="16" height="30" rx="2"/><rect class="sk-s" x="${x + 104}" y="${y}" width="16" height="30" rx="2"/><rect class="hb-fill" x="${x + 16}" y="${y + 3}" width="88" height="24"/>`;
  if (kind === 'ok') s += line([[x + 16, y + 15], [x + 104, y + 15]]);
  if (kind === 'over') s += line([[x + 16, y + 15], [x + 56, y + 15]]) + line([[x + 64, y + 15], [x + 104, y + 15]]) + `<circle class="sk-d" cx="${x + 56}" cy="${y + 15}" r="2"/><circle class="sk-d" cx="${x + 64}" cy="${y + 15}" r="2"/>`;
  if (kind === 'fatigue') s += line([[x + 16, y + 15], [x + 98, y + 15]]) + `<path class="sk-s" d="M${x + 98} ${y + 15} l2 -4"/>`;
  if (kind === 'short') s += `<rect class="hb-danger" x="${x + 16}" y="${y + 3}" width="88" height="24"/><rect class="hb-danger" x="${x + 16}" y="${y + 3}" width="88" height="24"/>` + [24, 38, 52, 70, 84, 96].map((d, i) => `<circle class="sk-d" cx="${x + d}" cy="${y + 9 + (i % 3) * 6}" r="1.6"/>`).join('');
  return s + text(x + 60, y - 8, label) + small(x + 60, y + 46, sub);
};
const figGlass = svg(
  glass(20, 30, 'ok', 'Sağlam', 'tel bütün, 0,0–0,3 Ω') +
    glass(270, 30, 'over', 'Aşırı yük', 'ortada kısa kopma, cam temiz') +
    glass(20, 120, 'fatigue', 'Yorulma', 'uçta ince çatlak; yaşlanma') +
    glass(270, 120, 'short', 'Sert kısa devre', 'cam kararmış/gümüşlenmiş') +
    small(260, 200, 'Görünüş ipucu verir; karar yine ölçümle verilir (OL = sigorta açık).'),
  520,
  210,
);

// ölçüm şeması: fiş uçlarından ve bulk kondansatörden direnç
const figMeas = svg(
  text(30, 44, 'L') +
    text(30, 164, 'N') +
    line([[46, 40], [90, 40]]) +
    `<rect class="sk-s" x="90" y="34" width="34" height="12"/>` +
    small(107, 28, 'F1 (T2A)') +
    line([[124, 40], [150, 40]]) +
    res(150, 40, '', 'NTC 5 Ω') +
    line([[210, 40], [250, 40], [250, 70]]) +
    box(222, 70, 60, 60, '') +
    text(252, 104, 'BD1') +
    small(232, 64, '~', 'start') +
    small(232, 142, '~', 'start') +
    line([[46, 160], [250, 160], [250, 130]]) +
    small(288, 82, '+', 'start') +
    small(288, 114, '−', 'start') +
    line([[282, 86], [380, 86], [380, 108]]) +
    line([[282, 120], [310, 120], [310, 160], [380, 160], [380, 122]]) +
    `<path class="sk-s" d="M366 108 H394"/><path class="sk-s" d="M366 120 Q380 114 394 120"/>` +
    small(372, 104, '+', 'end') +
    small(400, 118, 'C bulk', 'start') +
    probe(380, 86, true) +
    probe(380, 160, false) +
    small(388, 80, 'kırmızı ②', 'start') +
    small(388, 170, 'siyah ②', 'start') +
    probe(46, 40, true) +
    probe(46, 160, false) +
    small(56, 56, 'kırmızı ①', 'start') +
    small(56, 176, 'siyah ①', 'start') +
    small(40, 200, '① fiş L–N (anahtar ON, sağlam F1 ile): 300 kΩ – birkaç MΩ', 'start') +
    small(40, 214, '② C bulk + / −: değer yükselerek kΩ–MΩ olur; sabit birkaç Ω = kısa', 'start'),
  500,
  224,
);

const figTree = (() => {
  const b = (x, y, w, t1, t2, cls = '') => `${cls ? `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="34" rx="4"/>` : ''}${box(x, y, w, 34)}${text(x + w / 2, y + 15, t1)}${t2 ? small(x + w / 2, y + 28, t2) : ''}`;
  return svg(
    b(170, 6, 180, 'F1 açık (OL)', 'yenisini takmadan önce') +
      tick(260, 40, 260, 54) +
      b(150, 54, 220, 'C bulk uçları direnç?', 'kondansatör boşaltılmış') +
      tick(200, 88, 110, 108) +
      small(130, 100, '< 10 Ω', 'end') +
      tick(320, 88, 410, 108) +
      small(390, 100, 'yüksek', 'start') +
      b(10, 108, 200, 'MOSFET D–S diyot kipi', 'bip → MOSFET kısa', 'hb-danger') +
      b(310, 108, 200, 'Köprü 4 diyot + MOV', 'bip → köprü/MOV kısa', 'hb-danger') +
      tick(110, 142, 110, 158) +
      tick(410, 142, 410, 158) +
      b(10, 158, 200, 'Rs, Rg, kontrol IC', 'zincir arızayı ara') +
      b(310, 158, 200, 'Hepsi sağlam?', 'seri lamba ile dene', 'hb-zone'),
    520,
    200,
  );
})();

const figInrush = plot({
  series: [
    { fn: (t) => I_INRUSH * Math.exp(-t / 3.5) * (t >= 0 ? 1 : 0), label: `NTC ile (tepe ≈ ${fmt(I_INRUSH, 0)} A)` },
    { fn: (t) => Math.min(I_INRUSH_NO, I_INRUSH_NO) * Math.exp(-t / 0.4), label: `NTC köprülenmiş (tepe ≈ ${fmt(I_INRUSH_NO, 0)} A, ölçek dışı)`, dash: true },
  ],
  x0: 0,
  x1: 12,
  y0: 0,
  y1: 120,
  xlabel: 'zaman (ms)',
  ylabel: 'akım (A)',
  hlines: [{ y: 2, label: 'T2A anma akımı' }],
  w: 480,
  h: 210,
});

// ---------------------------------------------------------------- içerik
export default {
  sections: [
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        {
          p: 'Bu arıza tezgâha hep aynı cümleyle gelir: "**Fişe taktım, hiçbir şey olmadı.**" LED yanmıyor, fan dönmüyor, adaptörün çıkışında gerilim yok. Bazen kullanıcı ekler: "Bir *pat* sesi geldi, sonra sustu" ya da "Prizde kıvılcım gördüm, evin sigortası da attı." Bu son iki ayrıntı altın değerindedir: *pat* sesi ve evdeki otomatın atması, cihazın içinde sert bir kısa devre olduğunu, yani sigortanın değil sigortadan sonraki bir parçanın asıl suçlu olduğunu söyler.',
        },
        {
          p: 'Sigorta (F1), anahtarlamalı güç kaynağında (SMPS) şebekeden gelen akımın geçtiği ilk parçadır. Görevi cihazı çalıştırmak değil, **cihazın içinde bir şey bozulduğunda yangını önlemek**tir. Dolayısıyla "sigorta atmış" bir teşhis değil, bir belirtidir. Usta-çırak ilişkisinde ilk öğrenilen kural şudur: *Sigorta kendi kendine atmaz; onu bir şey attırır.*',
        },
        { h: 'Gözle, kokuyla, sesle ilk muayene' },
        {
          list: [
            '**Koku:** Fişi çektikten sonra kutuyu burnuna yaklaştır. Keskin, "yanık plastik / yanık lak" kokusu varsa bir yarı iletken ya da direnç patlamıştır. Balık kokusuna benzeyen ekşi koku elektrolit sızıntısını (bkz. **Şişmiş veya kurumuş elektrolitik kondansatör**) gösterir.',
            '**Ses:** Kutuyu salladığında içeriden tıkırtı geliyorsa patlamış bir MOSFET parçası, kopmuş varistör kabuğu ya da gevşemiş vida vardır. Bunu bulmadan enerji verme: iletken bir parça kısa devre yapabilir.',
            '**Görüntü:** Kartı açınca önce F1’e bak. Cam sigortanın içi temiz ve teli ortadan kopmuşsa aşırı yük; camın içi **kararmış, gümüşi bir tabakayla kaplanmışsa** sert kısa devre (aşağıdaki şekil). Seramik (kum dolgulu) sigortanın içi görünmez; onda karar yalnız ölçümle verilir.',
            '**Etrafındaki izler:** MOSFET gövdesinde çatlak ya da krater, köprü diyodun üstünde kabarma, varistörde (MOV, genelde mavi/turuncu disk) kırık ya da isli kenar, bulk kondansatörün tepesinde şişme, kartın altında kararmış bölge.',
          ],
        },
        { fig: figGlass, caption: 'Cam sigortanın dört görünüşü. Kararmış/gümüşlenmiş cam, telin binlerce amperle anında buharlaştığını, yani arkada sert bir kısa devre olduğunu gösterir.' },
        { h: 'Hangi cihazlarda sık görülür?' },
        {
          table: {
            head: ['Cihaz', 'Tipik F1', 'Sigortayı en sık attıran parça'],
            rows: [
              ['Dizüstü adaptörü (65–90 W)', 'T2A–T3,15A, 250 V, radyal ya da cam', 'Anahtarlama MOSFET’i, köprü diyot'],
              ['LCD TV güç kartı', 'T3,15A–T5A, 5×20 seramik', 'PFC MOSFET’i, PFC diyodu, köprü'],
              ['Masaüstü PC güç kaynağı', 'T6,3A–T10A, 5×20 seramik', 'Köprü, PFC MOSFET, varistör'],
              ['LED sürücü / LED ampul', 'Sigortalı direnç (10 Ω, 1 W) ya da pico T1A', 'Köprü, MOSFET, bulk kondansatör'],
              ['12 V 5 A adaptör (tezgâh örneğimiz)', 'T2A, 5×20 cam', 'MOSFET + Rs + Rg zinciri'],
            ],
          },
        },
        {
          box: 'tip',
          text: 'Yukarıdaki **3B tezgâhta** adımları izle: önce kart açılıyor, F1 büyüteçle inceleniyor, sonra multimetre ile sırayla köprü, bulk kondansatör ve MOSFET ölçülüyor. **🔬 Simülatörde dene** düğmesiyle de bu arızayı devrede ölçerek bulabilirsin.',
        },
      ],
    },
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        {
          p: 'Eriyen sigorta, ince bir metal tel ya da şerittir. İçinden geçen akım onu ısıtır (P = I² · R). Akım anma değerinin altında kaldığı sürece ısı ortama atılır; anma değerini aştığında tel ısınmaya devam eder ve sonunda erir. Ne kadar çabuk eridiği, akımın karesi ile sürenin çarpımına bağlıdır. Buna **erime integrali (I²t)** denir ve birimi A²s’dir.',
        },
        { fig: figChain, caption: 'Tezgâh örneğimizdeki adaptörün güç yolu. F1 her şeyin önünde durur; onu attıran kısa devre neredeyse her zaman arkasındaki köprü, bulk kondansatör ya da MOSFET’tedir.' },
        { formula: 'I²t = ∫ i(t)² dt', where: 'i: sigortadan geçen anlık akım (A), t: süre (s). Sigortanın I²t değeri aşılırsa tel erir.' },
        {
          p: 'Bu formül neden önemli? Çünkü bir SMPS’i fişe taktığın anda bulk kondansatör (≈ ' + fmt(VPK, 0) + ' V’a dolacak olan büyük elektrolitik) boştur ve neredeyse kısa devre gibi davranır. Akımı sınırlayan yalnızca NTC termistör, hat direnci ve kondansatörün ESR’sidir. Soğuk NTC ' + NTC_COLD + ' Ω ise ilk tepe akım yaklaşık **' + fmt(I_INRUSH, 0) + ' A** olur. Bu akım birkaç milisaniye sürer. Hızlı (F) bir sigorta bu darbede yorulur ya da atar; o yüzden güç kaynaklarında **gecikmeli (T)** sigorta kullanılır.',
        },
        { fig: figInrush, caption: `Fişe takma anındaki darbe akımı (inrush). NTC ile tepe ≈ ${fmt(I_INRUSH, 0)} A; NTC köprülenirse (tamircinin sık hatası) ${fmt(I_INRUSH_NO, 0)} A’e çıkar ve ölçek dışına taşar.` },
        { h: 'Sigorta tipleri' },
        {
          table: {
            head: ['Tip / işaret', 'Davranış', 'Nerede kullanılır'],
            rows: [
              ['FF (çok hızlı)', '10 × In’de ~1 ms içinde atar', 'Yarı iletken koruması, ölçü aletleri'],
              ['F (hızlı)', '10 × In’de ~10 ms civarı', 'Darbe akımı olmayan devreler, multimetre akım girişi'],
              ['M (orta)', 'F ile T arası', 'Eski cihazlar'],
              ['T (gecikmeli)', '10 × In’de ~100 ms; darbeye dayanır', 'SMPS girişi, trafolu cihazlar, motorlar'],
              ['TT (çok gecikmeli)', 'Uzun süreli darbeye dayanır', 'Büyük trafo, motor kalkışı'],
              ['Cam (L: düşük kesme kapasitesi)', 'Kesme ~35 A ya da 10 × In', 'Düşük güç, kısa devre akımı sınırlı yerler'],
              ['Seramik, kum dolgulu (H)', 'Kesme ~1500 A, 250 V AC', 'Şebekeye doğrudan bağlı girişler'],
              ['Sigortalı direnç (fusible resistor)', 'Hem darbe akımını sınırlar hem açılır', 'LED sürücü, ucuz adaptör'],
              ['Termik sigorta (ör. 130 °C)', 'Akımla değil sıcaklıkla açılır', 'Trafo sargısı içi, ısıtıcı, saç kurutma'],
              ['PTC (kendini kurtaran)', 'Isınınca direnci artar, soğuyunca döner', 'USB çıkışı, düşük gerilim hatları'],
            ],
          },
        },
        {
          p: '**Kesme kapasitesi (breaking capacity)**, sigortanın patlamadan ve ark sürdürmeden kesebileceği en büyük akımdır. Cam sigorta sert kısa devrede patlayabilir, içindeki metal buharı camı kaplar ve ark kısa bir an sürer; kum dolgulu seramik sigortada kum, metal buharını soğurup arkı söndürür. Bu yüzden şebekeye doğrudan bağlı bir girişte kartın üreticisi seramik koymuşsa sen de **seramik** takmalısın.',
        },
        { h: 'Kararmış cam ne anlatır?' },
        {
          p: 'Telin ortadan temizce kopması, akımın anma değerini *biraz* aştığını ve telin yavaş yavaş ısınıp eridiğini gösterir: aşırı yük, ısınan çıkış, sürekli yüksek çalışan bir fan. Camın içinin **kararması ya da gümüşlenmesi** ise telin bir anda buharlaştığını gösterir. Bu, yüzlerce ya da binlerce amperlik bir akım demektir; yalnız **sert kısa devre** buna yol açar. Sert kısa devrenin yaygın adresleri: kısa devre olmuş anahtarlama MOSFET’i, köprü diyotlardan birinin delinmesi, yıldırım ya da şebeke dalgalanmasıyla kısa devre olmuş varistör (MOV), nadiren bulk kondansatörün içten delinmesi.',
        },
        { h: 'Kök neden: zincirleme arızalar' },
        {
          list: [
            '**MOSFET kısa devre → F1 patlar.** En sık senaryo. MOSFET delinince bulk kondansatör, trafo primeri üzerinden değil doğrudan MOSFET ve akım algılama direnci (Rs) üzerinden boşalır. Arkasından Rs açılır, MOSFET’in kapısındaki 325 V geçidi kontrol entegresinin çıkışını ve kapı direncini (Rg) yakar. Ayrıntı: **Kısa devre MOSFET, transistör ve köprü diyot**.',
            '**Köprü diyot kısa devre → F1 patlar.** Bir diyot delinmişse şebekenin bir yarım dalgası doğrudan kısa devre görür.',
            '**MOV kısa devre → F1 patlar.** Şebekede kısa süreli aşırı gerilim (ör. nötr kopması, yıldırım) varistörü iletime sokar, varistör enerjiyi soğurur ve sigortayı attırır; bu onun görevidir. Ama varistör kalıcı kısa devre olduysa değişmelidir.',
            '**Yorgun sigorta → tek başına açılır.** Yıllarca her açılışta darbe akımı yiyen, gerekenden küçük ya da F tipi takılmış sigorta yorulur. Bu durumda başka hiçbir parça bozuk değildir. Ender ama mümkün; yine de bunu en son kabul et.',
            '**Çıkış tarafındaki kısa devre** normalde SMPS’in kendi korumasıyla (hıçkırma/hiccup modu) karşılanır ve F1’i attırmaz. Attırıyorsa kontrol devresi de bozuk demektir.',
          ],
        },
        {
          box: 'note',
          title: 'Nem, ısı, yaşlanma',
          text: 'Sigortanın kendisi nadiren yaşlanır; ama tutucusu (klips) oksitlenirse temas direnci artar, klips ısınır ve plastik yuva erir. Isınmış, kararmış klipsi temizlemek yetmez; değiştir. Nemli ortamda (banyo, mutfak) kartın şebeke tarafında oluşan karbonlaşma yolu da (tracking) kısa devre üretir.',
        },
      ],
    },
    {
      id: 'hazirlik',
      title: 'Aletler, malzeme ve güvenlik',
      blocks: [
        {
          table: {
            head: ['Alet / malzeme', 'Ne için', 'Not'],
            rows: [
              ['Dijital multimetre', 'Direnç, süreklilik (bip), diyot kipi, gerilim', 'CAT II 300 V ve üzeri, sağlam prob'],
              ['Boşaltma direnci (2,2 kΩ 5 W) + krokodil uçlar', 'Bulk kondansatörü güvenle boşaltmak', 'Tornavida ile kısa devre YAPMA'],
              ['Seri lamba (60–100 W akkor ampul + duy)', 'Tamir sonrası ilk enerji', 'LED ampul işe yaramaz'],
              ['Ayırma (izolasyon) trafosu', 'Şebeke tarafında güvenli ölçüm', 'Varsa çok değerli'],
              ['Havya (60–80 W, ayarlı) + lehim + flux', 'Sigorta, MOSFET, köprü sökme/takma', 'Kalın bakır pedler için büyük uç'],
              ['Lehim pompası ve lehim fitili', 'Delikleri açmak', ''],
              ['Büyüteç / lup', 'Kararmış cam, çatlak lehim, krater', ''],
              ['Yedek sigortalar', 'Aynı tip, aynı değer', '5×20 T-tipi set, radyal (TR5) pico'],
            ],
          },
        },
        { h: 'İşe başlamadan önce güvenlik adımları' },
        {
          steps: [
            'Fişi prizden çek. Cihazın kablosunu masanın üstünde, fişi görünür bir yerde tut ki yanlışlıkla takılmasın.',
            'En az 2–3 dakika bekle; sonra kartı aç. Sigorta atmış bir kartta bulk kondansatör **dolu kalmış** olabilir: fişi taktığında kondansatör dolmuş, sonra MOSFET ya da başka bir parça açık devre olmuşsa boşalacak yolu yoktur.',
            `Multimetreyi DC 600 V kademesine al ve bulk kondansatörün uçlarını ölç. ${fmt(VPK, 0)} V’a yakın bir değer görebilirsin. Bu gerilim ve ${fmt(E_BULK, 1)} J’lük enerji ciddi yanık ve kalp ritmi bozukluğu yapabilir.`,
            `Gerilim 30 V’un üzerindeyse ${fmt(R_DIS / 1000, 1)} kΩ, en az 5 W’lık direnci yalıtımlı krokodillerle kondansatörün uçlarına bağla. 5τ ≈ ${fmt(T_DIS, 1)} s sonra kondansatör neredeyse tamamen boşalır. Direncin ilk andaki gücü ${fmt(P_DIS_PEAK, 0)} W’tır ama süre çok kısadır; 5 W’lık direnç dayanır.`,
            'Yeniden ölç: 1 V’un altında olmalı. Ancak bundan sonra kartı eline al.',
            'Statik elektriğe (ESD) karşı bilekliğini tak; MOSFET’in kapısı ESD ile delinebilir.',
          ],
        },
        {
          box: 'warn',
          title: 'Tornavidayla kısa devre etme',
          text: 'Bulk kondansatörü tornavidanın ucuyla kısa devre ederek boşaltmak tezgâh "geleneği"dir ama yanlıştır: kıvılcım pedi koparır, tornavidanın ucunu oyar, metal sıçrar ve gözüne gelebilir; kondansatörün içinde de büyük bir akım darbesi oluşur. Her zaman dirençle boşalt.',
        },
        {
          box: 'warn',
          title: 'Sigortayı tel ile köprüleme',
          text: '"Sigorta atmış, tel sarayım da bakalım çalışıyor mu" en tehlikeli kestirmedir. Arkada kısa devre varsa bu kez korumasız bir şekilde binlerce amper akar: MOSFET patlayarak parçalanır, yol buharlaşır, kart yanar, evin otomatı geç kalırsa kablo ısınır. Sigortayı köprüleme; teşhisi ölçümle yap, ilk enerjiyi **seri lamba** ile ver.',
        },
      ],
    },
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        {
          p: 'Ölçümlerin hepsi **enerjisiz**, kondansatör boşaltılmış kartta yapılır. Amaç önce sigortanın gerçekten açık olduğunu doğrulamak, sonra onu attıran kısa devreyi bulmaktır. Sıra önemlidir: önce en kolay ve en çok bilgi veren ölçümler.',
        },
        { fig: figMeas, caption: 'İki temel direnç ölçümü: ① fişin L–N uçları arasından tüm giriş, ② bulk kondansatörün uçlarından köprü sonrası tarafı.' },
        {
          steps: [
            '**Sigortanın kendisi.** Multimetreyi süreklilik (bip) ya da 200 Ω kademesine al. Probları sigortanın iki ucuna (cam sigortada metal kapaklara) değdir. Sağlam: 0,0–0,3 Ω ve bip. Açık: **OL**. Devre içinde ölçerken OL dışında bir değer görürsen (ör. 1 MΩ) bu, paralel yollardan gelir; yine açıktır.',
            '**Fişten giriş direnci.** Cihazın açma/kapama anahtarı varsa kapalı (ON) konuma al. Problar fişin L ve N uçlarına. Sigorta açıkken OL görmen normaldir. Sigortayı geçici olarak yerine sağlam bir sigorta koyup (enerji vermeden!) bu ölçümü tekrarlarsan: sağlam bir girişte X kondansatörünün boşaltma dirençleri yüzünden birkaç yüz kΩ – birkaç MΩ görürsün. **10 Ω’un altı** girişte kısa devre demektir.',
            '**Köprü diyot.** Multimetreyi diyot kipine al. Köprüdeki dört diyodu tek tek ölç (+, −, iki ~ ucu). Her diyot ileri yönde 0,45–0,60 V, ters yönde OL göstermeli. Bir yönde bile 0,00–0,05 V ve bip varsa o diyot kısa devredir.',
            '**Bulk kondansatör uçları.** Ohm kipinde kırmızı + uca, siyah − uca. Sağlamsa değer önce düşük başlar, multimetrenin akımıyla kondansatör dolarken yükselir ve yüzlerce kΩ’a ya da OL’ye gider. Değer **birkaç Ω’da sabit kalıyorsa** kondansatörün arkasında (MOSFET ya da kondansatörün kendisi) kısa devre vardır.',
            '**MOSFET D–S.** Diyot kipinde kırmızı probu kaynağa (S), siyahı savağa (D) koy: gövde diyodu 0,4–0,6 V. Ters çevir (kırmızı D, siyah S): OL olmalı. Her iki yönde 0,00–0,05 V ve bip → MOSFET kısa devre.',
            '**Akım algılama direnci (Rs) ve kapı direnci (Rg).** MOSFET kısa devreyse mutlaka ölç: Rs (genelde 0,22–1 Ω) açık mı; Rg (10–47 Ω) açık mı, kararmış mı.',
            '**Varistör (MOV) ve X kondansatörü.** Varistörün uçları arası OL ya da çok yüksek olmalı; birkaç Ω ise kısa devredir. X kondansatörü (kutu biçimli, “X2” yazılı) nadiren kısa devre olur ama kararmışsa değiştir.',
            '**NTC.** Oda sıcaklığında yazılı değeri göstermeli (ör. 5D-9 tipi için ≈ 5 Ω). OL ise kopmuştur; o zaman sigorta atmamıştır ama cihaz yine çalışmaz.',
          ],
        },
        {
          table: {
            head: ['Ölçüm', 'Kip', 'Sağlam', 'Arızalı'],
            rows: [
              ['F1 uçları', 'Süreklilik / 200 Ω', '0,0–0,3 Ω, bip', 'OL'],
              ['Fiş L–N (sağlam F1 ile, ON)', '20 MΩ', '300 kΩ – birkaç MΩ', '< 10 Ω: girişte kısa'],
              ['Köprünün her diyodu', 'Diyot', 'İleri 0,45–0,60 V, ters OL', '0,00–0,05 V, bip (iki yönde)'],
              ['Köprü + ile − (kırmızı −, siyah +)', 'Diyot', '0,9–1,2 V (iki diyot seri)', '< 0,5 V ya da bip'],
              ['C bulk uçları', '20 kΩ – 2 MΩ', 'Yükselerek kΩ–MΩ', 'Sabit birkaç Ω'],
              ['MOSFET S→D (kırmızı S)', 'Diyot', '0,40–0,60 V', '0,00–0,05 V, bip'],
              ['MOSFET D→S (kırmızı D)', 'Diyot', 'OL', '0,00–0,05 V, bip'],
              ['Rs (akım algılama)', '200 Ω', 'Yazılı değer ±%5 (0,22–1 Ω)', 'OL ya da kararmış'],
              ['NTC', '200 Ω', '≈ yazılı değer (ör. 5 Ω)', 'OL'],
              ['MOV uçları', '20 MΩ', 'OL', 'Birkaç Ω, kırık gövde'],
            ],
          },
        },
        { fig: figTree, caption: 'Karar ağacı: sigorta açıksa yenisini takmadan önce kısa devreyi bul.' },
        {
          example: {
            title: 'Kararmış camlı T2A sigorta',
            q: '12 V 5 A adaptörün F1’i (T2A cam) kapkara olmuş. Bulk kondansatör uçlarında ohm kipinde 1,8 Ω sabit görüyorsun. Sıradaki adım ne?',
            given: ['F1: OL, cam kararmış', 'C bulk uçları: 1,8 Ω sabit', 'Köprü diyotları: dördü de 0,52 V / OL'],
            steps: [
              'Kararmış cam → sert kısa devre. Köprü sağlam çıktığına göre kısa devre köprüden sonra.',
              'Bulk uçlarında 1,8 Ω: ya kondansatör ya MOSFET ya da ikisine paralel başka bir yol kısa devre.',
              'MOSFET’in D–S’ini diyot kipinde iki yönde ölç: iki yönde 0,01 V ve bip çıkıyor → MOSFET kısa.',
              'MOSFET’i sök, bulk uçlarını yeniden ölç: artık yükselerek MΩ’a gidiyor → kondansatör sağlam.',
              'Zinciri kontrol et: Rs 0,33 Ω yerine OL; Rg 22 Ω yerine kararmış ve OL. Kontrol entegresinin GATE ucu ile GND arası da kısa.',
            ],
            result: 'Değişecekler: F1 (T2A, aynı tip), MOSFET, Rs, Rg ve kontrol entegresi. Yalnız sigorta ve MOSFET değişseydi yeni MOSFET ilk açılışta yine patlardı.',
          },
        },
        {
          box: 'mistake',
          text: 'Devre içinde köprü diyodu ölçerken bulk kondansatör boşsa ilk anda multimetre düşük değer gösterip yükselebilir; bu kondansatörün dolmasıdır, kısa devre değildir. Birkaç saniye bekle. Değer sabit ve 0,05 V’un altında kalıyorsa ve bip sürüyorsa kısa devredir.',
        },
      ],
    },
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        { p: 'Teşhiste bulduğun **bütün** bozuk parçaları değiştirmeden sigortayı takma. Sıra: önce kısa devre yapan parçalar, sonra zincirdeki yardımcılar, en son sigorta.' },
        {
          steps: [
            'Kartın fotoğrafını çek: parça yönleri, sigortanın üstündeki yazı, MOSFET’in izolasyon pulu ve vidası.',
            'Sigortanın üzerindeki yazıyı büyüteçle oku. Cam 5×20 sigortanın metal kapağında, seramikte gövdede yazar: ör. **T2AL250V** (T: gecikmeli, 2 A, L: düşük kesme kapasitesi, 250 V). Yazı silinmişse kartın serigrafisine (F1 T2A 250V) ya da cihazın etiketine bak.',
            'Lehimli sigortayı sök: iki ucuna flux sür, havyayı 350–380 °C’ye ayarla, lehim pompasıyla lehimi çek. Kalan lehimi fitille temizle. Klipsli sigorta ise klipsleri kontrol et; kararmış ya da gevşek klipsi değiştir.',
            'Kısa devre bulunan parçaları değiştir (MOSFET, köprü, Rs, Rg, MOV…). Her birinin değiştirme ayrıntısı kendi anlatımında.',
            'Yeni sigortayı **aynı akım, aynı tip (T/F), aynı kesme kapasitesi (L/H), aynı gerilim, aynı boy** ile seç. Lehimli tipte bacakları kısa tutup sağlam, parlak, konik lehim yap.',
            'Kartın şebeke tarafını izopropil alkolle temizle: is ve metal buharı kalıntısı iletken yol oluşturabilir. Kararmış lak altındaki yolları büyüteçle kontrol et.',
          ],
        },
        { h: 'Doğru sigortayı seçmek' },
        {
          p: `Orijinal değer okunamıyorsa hesapla. Örnek adaptörümüz ${P_OUT} W, verim %${fmt(EFF * 100, 0)}: giriş gücü ≈ ${fmt(P_IN, 1)} W. Köprü + kondansatör girişinin güç katsayısı yaklaşık ${fmt(PF, 2)} olduğundan ${VAC} V’ta giriş akımı (etkin) ≈ ${fmt(I_IN, 2)} A, 100 V şebekede ≈ ${fmt(I_IN_LOW, 2)} A olur. Sigorta, cihazın çalıştığı en düşük şebekedeki giriş akımının 2–3 katı seçilir ve mutlaka **T** tipidir. Geniş girişli (100–240 V) bir adaptörde ${fmt(I_IN_LOW, 2)} A × 2 ≈ ${fmt(I_IN_LOW * 2, 2)} A → **T${String(F_LOW).replace('.', ',')}A**; yalnız 230 V için yapılmış bir kartta ${fmt(I_IN, 2)} A × 2 ≈ ${fmt(I_IN * 2, 2)} A → **T${String(F_EX).replace('.', ',')}A**–T2A. Tezgâhtaki 12 V 5 A adaptörde T2A görmemizin nedeni budur.`,
        },
        {
          calc: {
            title: 'SMPS giriş sigortası seçimi',
            inputs: [
              { k: 'p', label: 'Çıkış gücü', v: 60, unit: 'W' },
              { k: 'eff', label: 'Verim', v: 85, unit: '%' },
              { k: 'v', label: 'En düşük şebeke gerilimi', v: 100, unit: 'V' },
              { k: 'pf', label: 'Giriş tipi', v: 'a', options: [['a', 'Köprü + kondansatör (PF ≈ 0,55)'], ['b', 'Aktif PFC’li (PF ≈ 0,95)']] },
            ],
            out: (v) => {
              const p = Number(v.p);
              const e = Number(v.eff) / 100;
              const u = Number(v.v);
              if (!(p > 0) || !(e > 0.3 && e <= 1) || !(u >= 80 && u <= 264)) return 'Geçerli değer gir: güç > 0, verim %30–100, şebeke 80–264 V.';
              const pf = v.pf === 'b' ? 0.95 : 0.55;
              const i = p / e / (u * pf);
              const lo = STD.find((s) => s >= i * 2);
              const hi = STD.find((s) => s >= i * 3);
              if (!lo) return `Giriş akımı ≈ ${fmt(i, 2)} A: bu güç için 10 A’i aşan sigorta gerekir; bu küçük adaptör sınıfının dışında, üreticinin değerine bak.`;
              return `Giriş akımı (etkin) ≈ **${fmt(i, 2)} A**. Önerilen: **T${String(lo).replace('.', ',')}A**${hi && hi !== lo ? ` (en çok T${String(hi).replace('.', ',')}A)` : ''}, 250 V, şebeke girişi için seramik (H). F tipi kullanma: açılış darbesinde yorulur.`;
            },
          },
        },
        {
          example: {
            title: 'Neden T tipi? I²t karşılaştırması',
            q: `Açılış darbesi tepe ${fmt(I_INRUSH, 0)} A ve yaklaşık 4 ms zaman sabitiyle sönüyor. F2A (I²t ≈ ${I2T_F2A} A²s) ile T2A (I²t ≈ ${I2T_T2A} A²s) sigortadan hangisi dayanır?`,
            given: [`Tepe akım: ${fmt(I_INRUSH, 0)} A`, 'Üstel sönüm, τ ≈ 4 ms', `F2A I²t ≈ ${I2T_F2A} A²s, T2A I²t ≈ ${I2T_T2A} A²s`],
            steps: [
              'Üstel sönen akımda I²t ≈ I<sub>tepe</sub>² · τ / 2.',
              `I²t ≈ ${fmt(I_INRUSH, 0)}² × 0,004 / 2 ≈ ${fmt(I2T_INRUSH, 1)} A²s.`,
              `F2A’nın erime integrali (${I2T_F2A} A²s) ile karşılaştır: darbe ${fmt(I2T_INRUSH / I2T_F2A, 1)} katı. F2A ya atar ya da her açılışta yorulur.`,
              `T2A (${I2T_T2A} A²s): darbe değerin %${fmt((I2T_INRUSH / I2T_T2A) * 100, 0)}’i. Üreticiler darbe için I²t’nin en çok %20–40’ı kadar pay bırakır; bu yüzden NTC’nin sağlam olması şart.`,
            ],
            result: 'T2A doğru seçimdir; F2A ilk açılışlarda atar. NTC köprülenirse T2A bile yorulur.',
          },
        },
        {
          box: 'mistake',
          title: 'Büyük sigorta takmak',
          text: '"T2A sürekli atıyor, T5A takayım" yapma. Sigorta, kısa devrede kartın yollarını, köprüyü ve kabloyu korumak için seçilmiştir. Büyüğü atmadan önce yol buharlaşır ve kart yanar. Sigorta sık atıyorsa asıl nedeni ara: yorgun NTC, kurumuş bulk kondansatör, kısmen bozuk MOSFET.',
        },
      ],
    },
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        {
          p: `Yeni sigortayı taktın, bozuk parçaları değiştirdin. Doğrudan prize takma: ilk enerjiyi **seri lamba** ile ver. ${LAMP_W} W’lık akkor ampulün sıcak direnci ≈ ${fmt(R_LAMP_HOT, 0)} Ω, soğuk direnci ≈ ${fmt(R_LAMP_COLD, 0)} Ω’dur. Kartta kısa devre kalmışsa ampul tam parlak yanar ve akım ≈ ${fmt(I_LAMP_SHORT, 2)} A ile sınırlanır; sigorta atmaz, yeni parçalar patlamaz.`,
        },
        {
          table: {
            head: ['Seri lambada ne görürsün', 'Anlamı', 'Ne yap'],
            rows: [
              ['Bir an parlar, sonra söner ya da çok sönük kalır', 'Bulk kondansatör doldu, kısa devre yok', 'Çıkışı ölç, sonra lamba olmadan dene'],
              ['Sürekli tam parlak', 'Hâlâ kısa devre var', 'Hemen fişi çek, teşhise dön'],
              ['Ritmik yanıp sönme (1–2 Hz)', 'SMPS hıçkırma modunda: çıkışta kısa ya da geri besleme arızası', 'Çıkış diyodu, çıkış kondansatörü, optokuplör'],
              ['Yarı parlak, sabit', 'Aşırı yük ya da kısmen bozuk parça', 'Isınan parçayı ara (elle değil, termometreyle)'],
            ],
          },
        },
        {
          steps: [
            'Seri lamba üzerinden fişi tak. Lambaya ve karta bak; elini karttan uzak tut.',
            `Lamba söndüyse bulk kondansatörde ≈ ${fmt(VPK * 0.95, 0)}–${fmt(VPK, 0)} V ölç (DC 600 V kademesi, siyah prob bulk −’ye). Not: bulk − ucu şebekeye bağlıdır; ayırma trafosu yoksa osiloskopun toprağını buraya **bağlama**.`,
            'Çıkışta 12 V’u ölç. Boşta 11,8–12,3 V arası normaldir.',
            'Lambayı çıkar, doğrudan prize tak. Çıkışa bir yük bağla (ör. 12 V 21 W oto ampulü ≈ 1,75 A ya da 4,7 Ω 50 W direnç ≈ 2,5 A) ve gerilimin 11,6 V’un altına düşmediğini gör.',
            '10–15 dakika yük altında çalıştır. Fişi çek, kondansatörü boşalt, sonra MOSFET soğutucusuna, trafoya ve çıkış diyoduna termometreyle (ya da termal kamerayla) bak. 60–70 °C’nin üstü normal değildir.',
            'Fişi 10 kez takıp çıkar (aralarda 30 s bekle). Yeni sigorta açılış darbesine dayanıyor mu, NTC iş görüyor mu: böylece anlaşılır.',
          ],
        },
        {
          box: 'tip',
          text: 'Ayarlı (akım sınırlı) DC güç kaynağın 0–30 V ise SMPS’in şebeke tarafını onunla besleyemezsin; ama çıkış tarafını (12 V hattını) 100–200 mA sınırla besleyip çıkış kondansatörleri ve diyodunda kısa devre olup olmadığını güvenle görebilirsin.',
        },
      ],
    },
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        { box: 'mistake', title: 'Yalnız sigortayı değiştirmek', text: 'Kararmış camlı sigortayı değiştirip fişe takmak, yeni sigortayı da patlatır; üstelik arkadaki kısmen bozuk parçaları tamamen yakar. Önce kısa devreyi bul.' },
        { box: 'mistake', title: 'F yerine T, cam yerine seramik', text: 'Tip farkı küçük görünür ama değildir. Cam sigorta şebeke kısa devresini kesemeyebilir; F tipi açılış darbesine dayanmaz. Aynı tip bulamıyorsan cihazı bekletmek daha iyidir.' },
        { box: 'mistake', title: 'NTC’yi tel ile köprülemek', text: 'NTC kopmuşsa onu tel ile köprülemek darbe akımını ' + fmt(I_INRUSH_NO / I_INRUSH, 0) + ' kat artırır. Sigorta yorulur, köprü diyotlar ve priz kontakları zarar görür. Aynı değerde NTC tak.' },
        { box: 'mistake', title: 'Toprak hattını iptal etmek', text: 'Ölçüm sırasında “kaçak akım rölesi atıyor” diye cihazın topraklama damarını sökmek, kasa gerilim aldığında seni korumasız bırakır. Kaçak akım rölesinin atması bir arıza işaretidir; nedenini ara (Y kondansatörü kısa, nem, karbonlaşma).' },
        { h: 'Tamir mi, değişim mi?' },
        {
          table: {
            head: ['Durum', 'Karar'],
            rows: [
              ['Yalnız sigorta yorulmuş (diğer her şey sağlam)', 'Kesinlikle tamir: maliyet çok düşük'],
              ['Sigorta + köprü ya da MOV', 'Tamir: parçalar ucuz, iş kısa'],
              ['Sigorta + MOSFET + Rs + Rg + kontrol IC', 'Genellikle tamir; ama ucuz adaptörde yenisi daha ekonomik olabilir'],
              ['Kart yanmış, yollar buharlaşmış, kartın altı kömürleşmiş', 'Tamir etme: karbonlaşmış FR-4 iletken olur, yangın riski'],
              ['Kontrol IC’nin kodu okunmuyor, yedeği yok', 'Kartı değiştir'],
            ],
          },
        },
        { h: 'Bakım ve önleme önerileri' },
        {
          list: [
            'Şebeke dalgalanmasının sık olduğu yerlerde aşırı gerilim korumalı priz kullan; sık atan MOV’lar bunu gösterir.',
            'Adaptörü havasız (yastık altı, kapalı dolap) yerde çalıştırma: ısı kondansatörü kurutur, MOSFET’i zorlar ve dolaylı olarak sigortayı attırır.',
            'Kablo ve fişi ezme, bükme; yarı kopuk kablo kıvılcım ve aşırı ısı üretir (bkz. **Kopuk güç kablosu ve fiş**).',
            'Tamir ettiğin kartın sigorta değerini kartın üstüne ya da kutunun içine yaz; bir sonraki tamirci yanlış değer takmasın.',
          ],
        },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        {
          recap: [
            'Sigorta bir belirtidir, teşhis değil: onu attıran nedeni bulmadan yenisini takma.',
            'Temiz camda ortadan kopma aşırı yükü, kararmış/gümüşlenmiş cam sert kısa devreyi gösterir.',
            `SMPS girişinde ${fmt(I_INRUSH, 0)} A’lik açılış darbesi olduğu için T (gecikmeli) sigorta kullanılır; NTC bu darbeyi sınırlar.`,
            'Kısa devrenin en sık adresi: anahtarlama MOSFET’i, köprü diyot, varistör.',
            'MOSFET kısa devresinde Rs, Rg ve kontrol entegresini de ölç: zincirleme arıza.',
            'Ölçümden önce bulk kondansatörü direnç ile boşalt; tornavida ile kısa devre etme.',
            'Yeni sigorta: aynı akım, tip, kesme kapasitesi, gerilim ve boy.',
            'İlk enerjiyi seri lamba ile ver; lamba sürekli parlıyorsa kısa devre sürüyor.',
          ],
        },
        {
          check: [
            { q: 'Cam sigortanın içi kararmış. Bu ne anlatır, ilk neye bakarsın?', a: 'Tel bir anda buharlaşmış, yani sert kısa devre var. Köprü diyot, MOSFET D–S ve MOV’u diyot/ohm kipinde ölçerim; bulk kondansatör uçlarındaki direnç ile kısa devrenin köprüden önce mi sonra mı olduğunu ayırırım.' },
            { q: '“T2AL250V” yazısındaki harfler ne anlama gelir?', a: 'T: gecikmeli (time-lag), 2A: anma akımı, L: düşük kesme kapasitesi (cam), 250V: anma gerilimi.' },
            { q: 'SMPS girişinde neden F değil de T tipi sigorta kullanılır?', a: 'Fişe takma anında boş bulk kondansatör onlarca amperlik darbe akımı çeker. Bu darbenin I²t değeri F tipinin erime integralini aşar; T tipi bu kısa darbeye dayanır, uzun süreli aşırı akımda yine atar.' },
            { q: 'MOSFET’i diyot kipinde nasıl ölçersin, kısa devreyi nasıl anlarsın?', a: 'Kırmızı S, siyah D: gövde diyodu 0,4–0,6 V. Kırmızı D, siyah S: OL. İki yönde de 0,00–0,05 V ve bip ise D–S kısa devredir.' },
            { q: 'MOSFET kısa devre çıktı. Başka hangi parçaları değiştirmen gerekebilir?', a: 'Akım algılama direnci (Rs, açılır), kapı direnci (Rg, yanar), kontrol entegresi (GATE çıkışı bozulur), bazen köprü ve tabii sigorta.' },
            { q: `${LAMP_W} W seri lambayla ilk enerjide lamba sürekli tam parlıyor. Ne yaparsın?`, a: 'Kartta hâlâ kısa devre var demektir. Hemen fişi çekerim, kondansatörü boşaltırım ve ölçümlere dönerim; lamba olmadan prize takmam.' },
            { q: 'Kopmuş NTC’yi tel ile köprülemek neden yanlış?', a: `Darbe akımını sınırlayan parça kalkar; tepe akım ${fmt(I_INRUSH, 0)} A’den ${fmt(I_INRUSH_NO, 0)} A’e çıkar. Sigorta yorulur ve atar, köprü ve priz kontakları zarar görür.` },
            { q: 'Bulk kondansatörü neden dirençle boşaltırsın, kaç saniye beklersin?', a: `Tornavida kıvılcımı pedi ve aleti bozar, metal sıçratır. ${fmt(R_DIS / 1000, 1)} kΩ 5 W dirençle 5τ ≈ ${fmt(T_DIS, 1)} s bekler, sonra 1 V’un altında olduğunu ölçerek doğrularım.` },
          ],
        },
      ],
    },
  ],
};
