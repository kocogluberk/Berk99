// Tamir Atölyesi — Tamirde güvenlik
import { svg, text, small, box, trafo, earth, tick, line, res, cap, meter } from './draw.js';
import { plot } from '../lessons/kit.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
const V_RMS = 230;
const V_PK = V_RMS * Math.SQRT2; // ≈ 325 V
// Vücut direnci (el-el, kuru-nemli arası, 230 V'ta) yaklaşık 1000 Ω kabul
const R_BODY = 1000;
const I_BODY = (V_RMS / R_BODY) * 1000; // mA
const R_BODY_WET = 500;
const I_BODY_WET = (V_RMS / R_BODY_WET) * 1000;
// Bulk kondansatör: 220 µF / 400 V
const C_BULK = 220e-6;
const E_BULK = 0.5 * C_BULK * V_PK ** 2;
// Büyük kart: 680 µF
const C_BIG = 680e-6;
const E_BIG = 0.5 * C_BIG * V_PK ** 2;
// Boşaltma direnci 2,2 kΩ
const R_DIS = 2200;
const I_DIS_PK = (V_PK / R_DIS) * 1000; // mA
const P_DIS_PK = V_PK ** 2 / R_DIS;
const TAU = R_DIS * C_BULK;
const V_SAFE = 5;
const T_SAFE = TAU * Math.log(V_PK / V_SAFE);
// 10 kΩ ile
const R_DIS2 = 10000;
const TAU2 = R_DIS2 * C_BULK;
const T_SAFE2 = TAU2 * Math.log(V_PK / V_SAFE);
const P_DIS2_PK = V_PK ** 2 / R_DIS2;
// Tornavida ile kısa devre: ~0,05 Ω yol + kondansatör ESR 0,3 Ω
const R_SHORT = 0.35;
const I_SHORT = V_PK / R_SHORT;
// Bleeder direnç: 2 × 470 kΩ seri
const R_BLEED = 940e3;
const TAU_BLEED = R_BLEED * C_BULK;
const T_BLEED = TAU_BLEED * Math.log(V_PK / V_SAFE);
// Kendi kendine sızıntı ile boşalma (bleeder yoksa) — dakikalarca/saatlerce
// Li-ion: 18650 3000 mAh, 3,7 V
const LI_E_WH = 3.0 * 3.7;
const LI_E_KJ = (LI_E_WH * 3600) / 1000;
// Isı: havya ucu 350 °C
// Seri lamba: 60 W ampul, sıcak direnç
const LAMP_P = 60;
const LAMP_R_HOT = V_RMS ** 2 / LAMP_P;
const LAMP_I = V_RMS / LAMP_R_HOT;

// ---------------------------------------------------------------- şekiller
function figHotCold() {
  let s = '';
  s += `<rect class="hb-danger" x="10" y="30" width="300" height="150" rx="6"/>`;
  s += `<rect class="hb-fill" x="330" y="30" width="170" height="150" rx="6"/>`;
  s += text(160, 22, 'SICAK TARAF (şebekeye bağlı)');
  s += text(415, 22, 'SOĞUK TARAF');
  s += box(14, 60, 66, 40, 'AC giriş');
  s += small(47, 90, '230 V~');
  s += box(92, 60, 50, 40, 'Sigorta');
  s += small(117, 90, 'NTC, EMI');
  s += box(158, 60, 54, 40, 'Köprü');
  s += small(185, 90, '4 diyot');
  s += box(228, 60, 72, 40, 'Bulk C');
  s += small(264, 90, `≈${fmt(V_PK, 0)} V DC`);
  s += tick(80, 80, 92, 80) + tick(142, 80, 158, 80) + tick(212, 80, 228, 80);
  s += box(160, 125, 100, 40, 'MOSFET+PWM');
  s += small(210, 155, 'savakta 500-650 V');
  s += tick(264, 100, 240, 125);
  // trafo sınırı
  s += `<path class="sk-s hb-dash" d="M320 35 V175"/>`;
  s += trafo(320, 145);
  s += tick(260, 145, 305, 145);
  s += box(345, 60, 70, 40, 'Doğrultma');
  s += small(380, 90, 'diyot + C');
  s += box(425, 60, 64, 40, 'Çıkış');
  s += small(457, 90, '5/12/19 V');
  s += tick(335, 140, 370, 100) + tick(415, 80, 425, 80);
  s += box(345, 125, 144, 40, 'Geri besleme');
  s += small(417, 155, 'TL431 + optokuplör');
  s += small(320, 196, 'izolasyon sınırı: kartta boşluk/oyuk (slot) ile ayrılır');
  return svg(s, 510, 206);
}

function figDischarge() {
  let s = '';
  s += text(250, 14, 'Bulk kondansatörü dirençle boşaltma ve doğrulama');
  // kondansatör dikey yerine yatay: üst hat ve alt hat
  s += line([[60, 60], [60, 100]]) + line([[60, 140], [60, 180], [380, 180]]);
  s += `<g transform="rotate(90 60 120)">${cap(40, 120, '', '', true)}</g>`;
  s += text(26, 126, 'C1', 'end');
  s += small(32, 140, '220µF', 'end');
  s += line([[60, 60], [180, 60]]);
  // boşaltma çubuğu: direnç
  s += res(180, 60, 'R boşaltma', `${fmt(R_DIS / 1000, 1)} kΩ 5 W`);
  s += line([[240, 60], [280, 60], [280, 180]]);
  s += `<circle class="sk-d" cx="180" cy="60" r="3"/><circle class="sk-d" cx="280" cy="180" r="3"/>`;
  s += small(190, 120, 'iki uç: yalıtımlı', 'middle') + small(190, 134, 'timsah klips / prob', 'middle');
  // ölçü aleti
  s += line([[60, 60], [60, 32], [380, 32], [380, 100]]) + line([[380, 140], [380, 180]]);
  s += meter(380, 120, 'V');
  s += small(402, 108, 'DCV', 'start') + small(402, 124, 'önce ölç,', 'start') + small(402, 136, 'sonra tekrar', 'start');
  s += small(250, 200, 'Sıra: ölç → direnci bağla → bekle (≥5τ) → yeniden ölç → < 5 V ise çalış');
  return svg(s, 500, 210);
}

function figIso() {
  let s = '';
  // sol: doğrudan şebeke
  s += text(120, 16, 'Doğrudan şebeke');
  s += line([[30, 50], [170, 50]]) + small(20, 54, 'L', 'end');
  s += line([[30, 110], [170, 110]]) + small(20, 114, 'N', 'end');
  s += line([[60, 110], [60, 150]]) + earth(60, 150) + small(72, 148, 'N trafoda topraklı', 'start');
  s += `<rect class="sk-s" x="160" y="40" width="40" height="80" rx="4"/>` + small(180, 84, 'kart');
  s += `<circle class="sk-d" cx="140" cy="50" r="3"/>`;
  s += `<path class="w-dcp" d="M140 50 Q 150 110 140 168"/>`;
  s += earth(140, 168);
  s += small(140, 200, 'el → vücut → ayak → toprak', 'middle');
  s += text(120, 220, 'Devre tamamlanır: TEHLİKE');
  // sağ: ayırma trafosu
  const o = 260;
  s += text(o + 120, 16, 'Ayırma trafosu ile');
  s += line([[o + 10, 50], [o + 40, 50], [o + 40, 68]]) + line([[o + 10, 110], [o + 40, 110], [o + 40, 92]]);
  s += small(o + 6, 54, 'L', 'end') + small(o + 6, 114, 'N', 'end');
  s += `<g transform="rotate(90 ${o + 56} 80)">${trafo(o + 56, 80)}</g>`;
  s += small(o + 56, 132, '1:1');
  s += line([[o + 72, 68], [o + 72, 50], [o + 200, 50]]) + line([[o + 72, 92], [o + 72, 110], [o + 200, 110]]);
  s += `<rect class="sk-s" x="${o + 190}" y="40" width="40" height="80" rx="4"/>` + small(o + 210, 84, 'kart');
  s += `<circle class="sk-d" cx="${o + 160}" cy="50" r="3"/>`;
  s += `<path class="w-dcp" d="M${o + 160} 50 Q ${o + 170} 110 ${o + 160} 168"/>`;
  s += earth(o + 160, 168);
  s += small(o + 140, 200, 'çıkış toprağa bağlı değil', 'middle');
  s += text(o + 120, 220, 'Tek noktada dönüş yolu yok');
  return svg(s, 510, 230);
}

const figCurve = plot({
  series: [
    { label: `R = ${fmt(R_DIS / 1000, 1)} kΩ`, fn: (t) => V_PK * Math.exp(-t / TAU) },
    { label: `R = ${fmt(R_DIS2 / 1000, 0)} kΩ`, fn: (t) => V_PK * Math.exp(-t / TAU2) },
  ],
  x0: 0,
  x1: 12,
  y0: 0,
  y1: 340,
  xlabel: 'süre (s)',
  ylabel: 'gerilim (V)',
  hlines: [{ y: 50, label: '50 V' }],
  marks: [{ x: T_SAFE, y: V_SAFE, label: `5 V: ${fmt(T_SAFE, 1)} s` }],
  w: 460,
  h: 220,
});

// ---------------------------------------------------------------- anlatım
export default {
  sections: [
    {
      id: 'neden',
      title: 'Neden önce güvenlik?',
      blocks: [
        {
          p: 'Tamir tezgâhında seni yaralayabilecek şey çoğu zaman beklemediğin yerdedir: fişi çekilmiş bir kartta hâlâ yüklü duran kondansatör, kısa devre olunca alev alan bir lityum hücre, masaya bırakılmış 350 °C’lik bir havya ucu, saatlerce soluduğun flux dumanı. Bu bölüm tek tek arızalardan önce okunmalı; çünkü her arıza anlatımındaki “güvenlik adımları” buradaki alışkanlıklara dayanır. Usta tamirciyi çıraktan ayıran şey çoğu zaman bilgi değil, **her seferinde aynı güvenli sırayı** izlemesidir.',
        },
        {
          p: 'Elektrik çarpmasında tehlikeyi gerilim değil, vücuttan geçen **akım** ve süresi belirler; ama akımı da gerilim ile vücut direnci belirler. Kuru deriyle el-el arası direnç birkaç kΩ olabilir; terli, nemli ya da yaralı deride 1 kΩ’un altına iner. 230 V ve yaklaşık ' + R_BODY + ' Ω ile vücuttan ≈ ' + fmt(I_BODY, 0) + ' mA geçer; nemli elde (' + R_BODY_WET + ' Ω) bu ≈ ' + fmt(I_BODY_WET, 0) + ' mA olur. Aşağıdaki tabloya bak: bu değerler kalbi durdurmaya yeter.',
        },
        {
          table: {
            head: ['Vücuttan geçen akım (50 Hz, yaklaşık)', 'Etkisi'],
            rows: [
              ['0,5–1 mA', 'Hissedilir eşik; karıncalanma'],
              ['5–10 mA', 'Acı verir; çoğu yetişkin hâlâ bırakabilir'],
              ['10–20 mA', '“Bırakamama” eşiği: kaslar kasılır, el iletkeni kavrar'],
              ['30 mA', 'Kaçak akım rölesinin (RCD) açma değeri; insan korumasının sınırı'],
              ['50–100 mA, > 1 s', 'Kalpte ventrikül fibrilasyonu riski; ölümcül olabilir'],
              ['> 1 A', 'Derin yanık, doku hasarı, kalp durması'],
            ],
          },
        },
        {
          p: 'Elektronik tamirinde gerilimleri kabaca üç sınıfta düşün: **güvenli düşük gerilim** (≈ 50 V AC / 120 V DC altı: telefon, dizüstü kartının çoğu, 12 V araç elektroniği), **şebeke gerilimi** (230 V AC ve doğrultulmuş ≈ ' + fmt(V_PK, 0) + ' V DC: her adaptörün, televizyonun, çamaşır makinesi kartının birincil tarafı) ve **yüksek gerilim** (kilovolt düzeyi: mikrodalga fırın, eski tüplü (CRT) ekran, flaş, iyonizer, neon trafosu). Bu rehber birinci ve ikinci sınıfta çalışmayı öğretir; üçüncü sınıf için tek kural vardır: **eğitimin ve donanımın yoksa açma.**',
        },
        {
          box: 'warn',
          title: 'Güvenlik kısayolu yoktur',
          text: 'Bu bölümde geçen tehlikeli kestirmeler (sigortayı telle köprülemek, toprak hattını iptal etmek, şişmiş pili şarj etmek, kondansatörü tornavidayla kısa devre etmek) yalnızca “yapma, nedeni şu” diye anılır. Bunlar zaman kazandırmaz; tezgâhı, kartı ve seni yakar.',
        },
      ],
    },
    {
      id: 'sebeke',
      title: 'Şebeke gerilimli kart: sıcak taraf ve soğuk taraf',
      blocks: [
        {
          p: 'Bir anahtarlamalı güç kaynağını (SMPS: adaptör, şarj aleti, TV güç kartı) açtığında kart iki bölgeye ayrılır. **Sıcak taraf** (primer) doğrudan şebekeye bağlıdır: AC giriş, sigorta, NTC, EMI filtresi, köprü diyot, büyük “bulk” elektrolitik kondansatör, anahtarlama MOSFET’i ve PWM entegresi. **Soğuk taraf** (sekonder) trafo ve optokuplör üzerinden yalıtılmıştır: çıkış doğrultucu, çıkış kondansatörleri, geri besleme. İki taraf arasında kartta genellikle birkaç milimetrelik boşluk ve bazen frezelenmiş bir oyuk (slot) bulunur; bunu görmeyi alışkanlık hâline getir.',
        },
        { fig: figHotCold(), caption: 'Tipik SMPS: kırmızı bölgede her nokta şebekeye göre tehlikeli gerilimdedir; bulk kondansatör fiş çekildikten sonra da yüklü kalabilir.' },
        {
          p: 'Sıcak tarafta “toprak” (GND) diye işaretlenmiş nokta bile güvenli değildir: bu nokta köprü diyodun eksi ucudur ve şebekeye göre her yarım periyotta yüzlerce volt salınır. Bulk kondansatörün uçları arasında ≈ ' + fmt(V_PK, 0) + ' V DC vardır (230 × √2); PFC’li (güç faktörü düzeltmeli) kaynaklarda bu ≈ 380–400 V’a çıkar. MOSFET’in savağında (D) anahtarlama sırasında 500–650 V’luk tepeler görülür.',
        },
        {
          formula: 'V<sub>tepe</sub> = V<sub>rms</sub> · √2 = 230 · 1,414 ≈ ' + fmt(V_PK, 0) + ' V',
          where: 'V<sub>rms</sub>: şebekenin etkin değeri (V); V<sub>tepe</sub>: bulk kondansatörün dolduğu gerilim (V).',
        },
        {
          table: {
            head: ['Nokta', 'Tipik gerilim', 'Fiş çekilince ne olur?'],
            rows: [
              ['AC giriş, sigorta', '230 V AC', 'Hemen sıfırlanır (X kondansatörü varsa birkaç saniye kalabilir)'],
              ['Bulk kondansatör (+/−)', `≈ ${fmt(V_PK, 0)} V DC (PFC: ≈ 390 V)`, 'Saniyelerce, bazen saatlerce yüklü kalır'],
              ['MOSFET savağı (D)', '325 V + yansıyan gerilim, tepe 500–650 V', 'Bulk ile birlikte yüklü kalır'],
              ['Soğuk taraf çıkışı', '5–24 V DC (dizüstü 19–20 V)', 'Çabuk boşalır; dokunmak genelde güvenli'],
              ['Optokuplör, Y kondansatörü', 'İki taraf arasında köprü', 'Y kondansatörü üzerinden küçük kaçak akım geçebilir'],
            ],
          },
        },
        {
          box: 'mistake',
          title: 'Soğuk tarafı ölçerken sıcak tarafa toprak bağlamak',
          text: 'Multimetrenin siyah probunu sıcak taraftaki “GND”ye, kırmızısını soğuk taraftaki bir noktaya koymak anlamsız okumalar verir ve problar kayarsa iki taraf arasında kısa devre yaratabilirsin. Kural: **sıcak tarafı ölçerken referans köprünün eksi ucu (bulk −), soğuk tarafı ölçerken referans çıkış GND’sidir.** Asla iki tarafı aynı ölçümde karıştırma.',
        },
      ],
    },
    {
      id: 'bosaltma',
      title: 'Yüklü kondansatörü güvenle boşaltma',
      blocks: [
        {
          p: 'Fişi çektin, kartı söktün; bulk kondansatör hâlâ dolu olabilir. Birçok kaynakta kondansatörü yavaşça boşaltan bir **bleeder** (boşaltma) direnci vardır, ama her kaynakta yoktur, ve varsa da kopmuş olabilir; arızalı bir kaynakta PWM entegresi çalışmadığı için kondansatör hiç boşalmayabilir. Bu yüzden şebeke kartına dokunmadan önce **her seferinde ölç, gerekirse boşalt, sonra yeniden ölç.**',
        },
        {
          p: 'Kondansatörde depolanan enerji E = ½·C·V² ile bulunur. 220 µF / 400 V’luk tipik bir bulk kondansatör ' + fmt(V_PK, 0) + ' V’ta ≈ ' + fmt(E_BULK, 1) + ' J taşır; televizyon ve büyük kaynaklardaki 680 µF’lık bir kondansatörde bu ≈ ' + fmt(E_BIG, 0) + ' J olur. Bu enerji tek başına ölüm nedeni olmasa da, yaratacağı akım darbesi seni sıçratıp elini başka bir tehlikeli noktaya ya da kesici bir kenara çarptırmaya, ağır yanığa ve kas kasılmasına yeter.',
        },
        { formula: 'E = ½ · C · V²    τ = R · C    V(t) = V<sub>0</sub> · e<sup>−t/τ</sup>', where: 'E: enerji (J), C: kapasite (F), V: gerilim (V), R: boşaltma direnci (Ω), τ: zaman sabiti (s). 5τ sonunda gerilim başlangıcın %0,7’sine düşer.' },
        { h: 'Doğru boşaltma direnci nasıl seçilir?' },
        {
          p: 'Boşaltma direnci iki şeyi dengeler: **akım darbesi** (direnç küçüldükçe büyür, kıvılcım ve parça hasarı yapar) ve **süre** (direnç büyüdükçe uzar). Bulk kondansatörler için 1–10 kΩ, en az 5 W’lık (tercihen 10 W) tel sargılı ya da çimento direnç iyi bir seçimdir. Örneğin ' + fmt(R_DIS / 1000, 1) + ' kΩ ile tepe akım ≈ ' + fmt(I_DIS_PK, 0) + ' mA, ilk andaki güç ≈ ' + fmt(P_DIS_PK, 0) + ' W’tır; ama bu güç yalnızca kısa bir süre sürer (τ ≈ ' + fmt(TAU, 2) + ' s) ve toplam enerji yalnızca ' + fmt(E_BULK, 1) + ' J olduğundan 5 W’lık çimento direnç ısınmaz bile. ' + fmt(R_DIS2 / 1000, 0) + ' kΩ ile tepe güç ' + fmt(P_DIS2_PK, 1) + ' W’a iner ama 5 V’a düşüş ≈ ' + fmt(T_SAFE2, 1) + ' s sürer.',
        },
        {
          p: 'Direnci kalıcı bir **boşaltma aleti** hâline getir: direnci ısıyla daralan makaron içine al, iki ucuna yalıtımlı, en az 600 V sınıfı kablo ve yalıtımlı timsah klips ya da prob ucu bağla. Bazı tamirciler aynı aletin içine direnç üzerine paralel bağlı, seri dirençli bir LED (ya da çift yönlü LED) koyar: LED söndüğünde gerilimin ≈ 3–5 V’un altına indiğini kabaca görürsün. Ama LED yalnızca gösterge; son sözü her zaman multimetre söyler.',
        },
        { fig: figDischarge(), caption: 'Boşaltma sırası: önce ölç, sonra dirençle boşalt, sonra yeniden ölç. Probu ve klipsi yalıtımlı yerinden tut.' },
        {
          steps: [
            'Fişi çek, cihazın anahtarını kapat ve en az 1 dakika bekle (bleeder direnci varsa kendisi boşaltır).',
            'Multimetreyi DCV’de, 600 V ya da 1000 V kademesine al. Kart üzerinde bulk kondansatörü (en büyük elektrolitik, genellikle 400 V / 450 V yazar) bul, + ve − bacaklarını kartın altında ya da üstünde tanı.',
            'Siyah probu bulk −’ye, kırmızıyı bulk +’ya koy ve oku. 50 V’un üzerindeyse boşaltman gerekir; 5 V’un altındaysa çalışabilirsin.',
            'Boşaltma aletinin bir klipsini bulk −’ye tak, sonra yalıtımlı prob ucunu bulk +’ya değdir. Tek elle çalış, öteki elin cebinde ya da kucağında olsun.',
            `Tahmini süre kadar bekle (220 µF ve ${fmt(R_DIS / 1000, 1)} kΩ için ≈ ${fmt(T_SAFE, 1)} s; emniyet için 5–10 s).`,
            'Aleti çek ve **yeniden ölç**. 5 V’un altında değilse işlemi tekrarla. Ölçmeden “boşalmıştır” deme.',
            'Kartta başka yüksek gerilimli kondansatör (PFC çıkışı, ikinci bulk, flaş kondansatörü, motor sürücü DC bara kondansatörü) varsa her birini aynı şekilde ölç ve boşalt.',
          ],
        },
        { fig: figCurve, caption: 'Bulk kondansatörün (220 µF, 325 V) iki farklı dirençle boşalması. Karttaki bleeder direnci (ör. 940 kΩ) aynı işi dakikalarda yapar.' },
        {
          example: {
            title: 'Boşaltma süresi ve direnç gücü',
            q: 'Bir TV güç kartında 220 µF / 400 V bulk kondansatör var ve ölçüm ' + fmt(V_PK, 0) + ' V gösteriyor. Elinde 2,2 kΩ / 5 W çimento direnç var. Gerilimin 5 V’a inmesi ne kadar sürer, direnç zorlanır mı?',
            given: ['C = 220 µF', `V₀ = ${fmt(V_PK, 0)} V`, 'R = 2,2 kΩ, 5 W', 'Hedef: 5 V'],
            steps: [
              `Zaman sabiti: τ = R·C = 2200 × 0,00022 = ${fmt(TAU, 3)} s.`,
              `5 V’a iniş: t = τ · ln(V₀/5) = ${fmt(TAU, 3)} × ln(${fmt(V_PK / V_SAFE, 0)}) ≈ ${fmt(T_SAFE, 2)} s.`,
              `Tepe akım: I = V₀/R = ${fmt(V_PK, 0)} / 2200 ≈ ${fmt(I_DIS_PK, 0)} mA; tepe güç: V₀²/R ≈ ${fmt(P_DIS_PK, 0)} W (yalnız ilk anda).`,
              `Toplam enerji: E = ½·C·V² ≈ ${fmt(E_BULK, 1)} J. 5 W’lık direnç bu enerjiyi 2 saniyede rahatça soğurur (kısa süreli aşırı yük dayanımı genellikle 5–10 kat).`,
            ],
            result: `Yaklaşık ${fmt(T_SAFE, 1)} s içinde gerilim 5 V’un altına iner; 5–10 s bekleyip yeniden ölç. Direnç zorlanmaz.`,
          },
        },
        {
          example: {
            title: 'Neden tornavidayla kısa devre etmiyoruz?',
            q: 'Bazıları bulk kondansatörü tornavida ucuyla kısa devre ederek “boşaltır”. Bu sırada ne olur?',
            given: [`V₀ = ${fmt(V_PK, 0)} V`, 'Yol direnci + ESR ≈ 0,35 Ω'],
            steps: [
              `Tepe akım: I ≈ ${fmt(V_PK, 0)} / 0,35 ≈ ${fmt(I_SHORT, 0)} A. Bu akım mikro saniyeler içinde akar.`,
              'Temas noktasında ark oluşur; tornavida ucu ve kondansatör bacağı erir, metal sıçrar, gözüne gelebilir.',
              'Kondansatörün iç bağlantıları ve kart yolları bu darbeyle zarar görebilir; ayrıca yarı iletkenlere ani akım yolu açılabilir.',
            ],
            result: 'Tornavidayla kısa devre yapma: ark, metal sıçraması ve parça hasarı riski var. Her zaman dirençle boşalt ve ölçerek doğrula.',
          },
        },
        {
          calc: {
            title: 'Boşaltma hesaplayıcı',
            inputs: [
              { k: 'c', label: 'Kapasite', v: 220, unit: 'µF' },
              { k: 'v', label: 'Ölçülen gerilim', v: 325, unit: 'V' },
              { k: 'r', label: 'Boşaltma direnci', v: 2200, unit: 'Ω' },
              { k: 'hedef', label: 'Güvenli hedef', v: 5, unit: 'V' },
            ],
            out: (p) => {
              const c = Number(p.c) * 1e-6;
              const v = Number(p.v);
              const r = Number(p.r);
              const h = Number(p.hedef);
              if (!(c > 0) || !(v > 0) || !(r > 0) || !(h > 0)) return 'Tüm değerleri sıfırdan büyük gir.';
              if (h >= v) return 'Ölçülen gerilim zaten hedefin altında: yine de çalışmadan önce bir kez daha ölç.';
              const e = 0.5 * c * v * v;
              const tau = r * c;
              const t = tau * Math.log(v / h);
              const ipk = v / r;
              const ppk = (v * v) / r;
              let tav = '';
              if (r < 100) tav = ' Direnç çok küçük: kıvılcım ve parça hasarı riski; 1–10 kΩ seç.';
              else if (t > 60) tav = ' Süre çok uzun: direnci küçült (1–10 kΩ aralığı).';
              else tav = ' En az 5 W’lık, yalıtımlı uçlu bir direnç kullan; sonra yeniden ölç.';
              return `Enerji ≈ ${fmt(e, 2)} J · τ ≈ ${fmt(tau, 2)} s · ${fmt(h, 0)} V’a iniş ≈ ${fmt(t, 1)} s · tepe akım ≈ ${fmt(ipk * 1000, 0)} mA · tepe güç ≈ ${fmt(ppk, 1)} W.${tav}`;
            },
          },
        },
        {
          box: 'tip',
          title: 'Bleeder direncine güvenme, ama bil',
          text: `Kartta bulk kondansatörün yanında seri bağlı iki ya da üç adet 470 kΩ–1 MΩ direnç görürsen bunlar bleeder’dır. 940 kΩ ve 220 µF ile τ ≈ ${fmt(TAU_BLEED, 0)} s; 5 V’a iniş ≈ ${fmt(T_BLEED / 60, 1)} dakika sürer. Yani fişi çekip hemen dokunmak yine güvenli değildir. Bleeder direnci kopmuşsa (bu dirençler yüksek gerilimde zamanla değer kaçırır) kondansatör saatlerce yüklü kalabilir.`,
        },
      ],
    },
    {
      id: 'ayirma',
      title: 'Ayırma trafosu, seri lamba ve kaçak akım rölesi',
      blocks: [
        {
          p: 'Şebekeye bağlıyken ölçüm yapman gereken durumlar olur: PWM entegresinin besleme pininde gerilim var mı, bulk kondansatör doluyor mu, kaynak kısa devre koruması nedeniyle mi “tıklıyor”. Bu durumda üç koruma katmanını üst üste kullan: **ayırma (izolasyon) trafosu**, **seri lamba** (ampul ile deneme) ve tezgâhın beslendiği hatta **30 mA kaçak akım rölesi (RCD)**.',
        },
        { h: 'Ayırma trafosu ne yapar, ne yapmaz?' },
        {
          p: 'Şebekede nötr (N), dağıtım trafosunda toprağa bağlıdır. Bu yüzden faz (L) iletkenine dokunup ayağın yere ya da elin topraklı bir kasaya değerse akım vücudundan geçip toprak üzerinden kaynağa döner. 1:1 ayırma trafosunun sekonderi hiçbir yerde toprağa bağlı değildir; sekonderin **tek bir** noktasına dokunup toprakla temas etsen bile akımın dönecek yolu yoktur.',
        },
        { fig: figIso(), caption: 'Solda: faza dokunan kişi toprak üzerinden devreyi tamamlar. Sağda: ayırma trafosunun çıkışı topraktan bağımsızdır, tek noktaya dokunmak akım yolu oluşturmaz.' },
        {
          list: [
            '**Yapar:** tek noktaya temasla çarpılmayı önler; sıcak taraftaki “GND”ye osiloskop toprak klipsini bağlayabilmeni sağlar (osiloskop topraklıyken klips şebekeyi kısa devre etmez).',
            '**Yapmaz:** sekonderin **iki** noktasına aynı anda dokunursan (ör. bulk + ve −) akım yine elinden eline geçer; ayırma trafosu seni bundan korumaz.',
            '**Yapmaz:** kaçak akım rölesini devre dışı bırakır! Sekonderde vücut üzerinden geçen akım toprağa gitmediği için RCD bunu göremez. Yani trafo bir korumayı ekler, bir başkasını kaldırır.',
            'Trafonun gücü test edilen cihaza uygun olmalı (adaptör ve TV kartı için 300–500 VA, çamaşır makinesi motor kartı için daha büyük). Çıkış prizinin toprak ucunu trafonun kendisi bağlamaz; bu bilinçli bir tasarımdır, “tamamlamaya” çalışma.',
            'Birden fazla cihazı aynı ayırma trafosuna bağlama: biri topraklıysa ayırma etkisi kaybolur.',
          ],
        },
        { h: 'Seri lamba (ampul ile deneme)' },
        {
          p: `Seri lamba, cihazın faz hattına seri bağlanan akkor bir ampuldür (60–100 W). Akkor telin direnci soğukken düşük, ısınınca yaklaşık 10–15 kat yüksektir. ${LAMP_P} W ampul 230 V’ta sıcakken ≈ ${fmt(LAMP_R_HOT, 0)} Ω olur; yani kart tam kısa devre olsa bile hattan en fazla ≈ ${fmt(LAMP_I * 1000, 0)} mA çekilir. Kart sağlamsa ampul ilk anda (bulk kondansatör dolarken) bir an parlar sonra söner ya da çok hafif kızarır; kısa devre varsa sürekli tam parlak yanar. Ayrıntısı için bkz. **Sistematik arıza bulma yöntemi**.`,
        },
        {
          table: {
            head: ['Koruma', 'Neyi önler', 'Sınırı'],
            rows: [
              ['30 mA RCD (kaçak akım rölesi)', 'Faz → vücut → toprak yolundan geçen akımı keser', 'Faz-nötr arası temasta (iki el) açmaz; ayırma trafosu arkasında çalışmaz'],
              ['Ayırma trafosu', 'Tek noktaya temasla toprak üzerinden çarpılmayı', 'İki noktaya temasa karşı korumaz; RCD etkisini kaldırır'],
              ['Seri lamba', 'Kısa devreli kartın yeni parçaları yakmasını, patlamayı', 'Gerilimi düşürmez: kart üzerindeki noktalar yine tehlikeli'],
              ['Akım sınırlı ayarlı kaynak', 'Düşük gerilim kartlarında aşırı akım ve yanık', 'Şebeke kartında kullanılmaz (sıcak taraf için değil)'],
              ['Varyak (ayarlı oto-trafo)', 'Gerilimi yavaş yavaş artırma imkânı', 'Yalıtım sağlamaz! Çıkışı şebekeyle bağlantılıdır'],
            ],
          },
        },
        {
          box: 'mistake',
          title: 'Osiloskobu “yüzdürmek” için toprak pimini kesmek',
          text: 'Osiloskobun toprak klipsi şebeke toprağına bağlıdır; sıcak taraftaki bir noktaya bağlarsan şebekeyi kısa devre edersin. Bazıları çözümü osiloskobun fişindeki toprak pimini iptal etmekte bulur. **Yapma:** bu durumda osiloskobun tüm metal kasası ve diğer probların toprakları 325 V’a çıkabilir. Doğru çözüm test edilen cihazı ayırma trafosundan beslemek ya da diferansiyel prob kullanmaktır.',
        },
      ],
    },
    {
      id: 'aliskanlik',
      title: 'Çalışma alışkanlıkları: tek el kuralı ve tezgâh düzeni',
      blocks: [
        {
          p: 'En iyi koruma, tehlikeli noktaya dokunma olasılığını sıfıra yaklaştıran alışkanlıklardır. Bunlar zamanla refleks olur; çıraklıkta bilinçli olarak tekrar etmen gerekir.',
        },
        {
          list: [
            '**Tek el kuralı:** enerjili kartta ölçüm yaparken bir elin cebinde ya da arkanda olsun. Akımın el-el yolunu (kalbin üzerinden geçen yolu) kapatırsın. Siyah probu timsah klipsle referans noktaya sabitle, tek elle kırmızı probu gezdir.',
            '**Önce bağla, sonra enerji ver:** probları, klipsleri, yük direncini enerji yokken yerleştir; sonra fişi tak, ölç, fişi çek, sonra probları sök.',
            '**Tezgâh yüzeyi:** iletken olmayan, ısıya dayanıklı bir mat (silikon ya da ESD matı). Metal masa, ıslak bez, su bardağı yok.',
            '**Tek bir enerji noktası:** tezgâhı kaçak akım rölesi ve acil durdurma anahtarı olan bir uzatma/pano üzerinden besle. Anahtar elinin ulaşacağı yerde olsun.',
            '**Takı yok:** yüzük, bilezik, metal saat kordonu kısa devre yapıp yanık bırakır (özellikle batarya ve araç akülerinde).',
            '**Yorgunken ve yalnızken yüksek gerilim yok:** şebeke kartında gece yarısı çalışma; mümkünse ortamda başka biri olsun.',
            '**Gözlük:** lehim sıçraması, kesilen bacak parçası, patlayan kondansatör ve lityum hücre için koruyucu gözlük tak.',
            '**Etiketle:** enerjili, yüklü ya da yarım kalmış kartı “ENERJİLİ / DOKUNMA” notuyla işaretle; başkası ya da sen ertesi gün yanlışlıkla dokunmasın.',
          ],
        },
        {
          table: {
            head: ['Durum', 'Yanlış alışkanlık', 'Doğru alışkanlık'],
            rows: [
              ['Enerjili kartta ölçüm', 'İki elde birer prob, kart elde', 'Siyah prob klipsli, tek el, kart masada sabit'],
              ['Fişi çektikten sonra', 'Hemen bulk kondansatöre dokunmak', 'DCV ile ölç, gerekiyorsa dirençle boşalt, yeniden ölç'],
              ['Prob kayması', 'Prob ucunu iki bacak arasında tutmak', 'İnce uçlu prob ya da test kancası, ölçüm noktasını önceden seç'],
              ['Parça değiştirdikten sonra', 'Doğrudan prize takmak', 'Seri lamba ya da akım sınırlı kaynakla ilk deneme'],
              ['Kasayı kapatmadan deneme', 'Açık kasayla uzun süre çalıştırmak', 'Kısa deneme, sonra kasa ve tüm vidalar yerinde'],
            ],
          },
        },
        {
          box: 'life',
          title: 'Ustanın sırası',
          text: 'Deneyimli tamirciler şebeke kartına dokunmadan önce neredeyse ritüel gibi aynı sırayı izler: “Fiş çekik mi? — Bulk kaç volt? — Boşalttım mı? — Yeniden ölçtüm mü?” Bu sıra her seferinde 30 saniye sürer ve bir gün hayatını kurtarır.',
        },
      ],
    },
    {
      id: 'esd',
      title: 'ESD: statik elektrikten parçayı korumak',
      blocks: [
        {
          p: 'Halı üzerinde yürüyen bir insan 5–15 kV’luk statik yük biriktirebilir; sen bunu hissetmezsin bile (hissetme eşiği ≈ 3 kV). Ama bir MOSFET’in kapı oksidi ya da bir mikrodenetleyicinin girişi birkaç yüz volta dayanır. ESD (elektrostatik boşalma) hasarı her zaman hemen görünmez: parça çalışmaya devam eder ama kaçak akımı artar, haftalar sonra bozulur (gizli hasar). Bkz. **Entegre (IC) arızası, ESD ve ısınan çip**.',
        },
        {
          list: [
            '**Bileklik:** iletken bileklik, içinde 1 MΩ seri direnç bulunan kabloyla ESD matına ya da topraklama noktasına bağlanır. 1 MΩ direnç, sen yanlışlıkla şebekeye dokunursan akımı sınırlamak içindir; düz tel kullanma.',
            '**ESD matı:** yüzeyi iletken-dağıtıcı (10⁶–10⁹ Ω), yine 1 MΩ üzerinden topraklı. Kartı ve sökülen parçayı mat üzerine bırak.',
            '**Paketleme:** hassas parçaları gümüş rengi antistatik poşette ya da iletken köpükte sakla. Sıradan plastik poşet ve köpük statik yük üretir.',
            '**Alet:** ESD güvenli havya (ucu topraklı), antistatik cımbız, antistatik fırça. Basınçlı havayla temizlikte plastik nozul statik yük biriktirebilir.',
            '**Ortam:** kuru kış havasında (bağıl nem < %30) risk artar. Yün ve sentetik giysi yerine pamuklu giy.',
          ],
        },
        {
          box: 'note',
          text: 'ESD bilekliği şebeke kartında enerji varken çalışırken tartışmalıdır: bilekliğin toprağa bağlı olması, sıcak taraftaki bir noktaya değdiğinde vücudundan toprağa yol açar (1 MΩ akımı ≈ 0,3 mA ile sınırlar, ama yine de). Enerjili şebeke kartında ölçüm yaparken bilekliği çıkar; sökme-takma işini enerji yokken bileklikle yap.',
        },
      ],
    },
    {
      id: 'lityum',
      title: 'Lityum iyon bataryalar: delme, kısa devre, şişme',
      blocks: [
        {
          p: `Lityum iyon hücre küçük ama büyük bir enerji deposudur: tek bir 18650 hücre (3,7 V, 3000 mAh) ≈ ${fmt(LI_E_WH, 1)} Wh, yani ≈ ${fmt(LI_E_KJ, 0)} kJ taşır. Hücre içten kısa devre olursa (delme, ezilme, aşırı şarj, aşırı deşarj sonrası şarj) bu enerji saniyeler içinde ısıya dönüşür: **termal kaçak** (thermal runaway). Hücre 150–200 °C’nin üzerinde elektrolitini kaynatır, zehirli ve yanıcı gaz çıkarır, alev alır ve bir hücre yanındakini tutuşturur. Bu yangın suyla kolayca sönmez ve yeniden alevlenebilir.`,
        },
        {
          table: {
            head: ['Durum', 'Tehlike', 'Yapılacak'],
            rows: [
              ['Şişmiş telefon/dizüstü pili', 'İçeride gaz; delinme ya da bükülmede alev', 'Şarj etme, bükme, delme. Kaldıraç yerine ısıtılmış ince plastik kart ve izopropil alkolle yapıştırıcıyı yumuşatarak çıkar'],
              ['Hücre gerilimi < 2,0 V (aşırı deşarj)', 'İçte bakır çözünmesi, şarjda iç kısa devre', 'Normal şarj etme; hücreyi değiştir (bkz. **Batarya arızası**)'],
              ['Açıkta duran hücre uçları', 'Takı, alet ya da diğer hücreyle kısa devre', 'Uçları bantla yalıt, tek tek ayrı poşete koy'],
              ['Puntalı (nikel şerit) paket', 'Havyayla uzun ısıtma hücreyi bozar', 'Hücreye doğrudan lehim yapma; punta kaynağı ya da hazır uçlu hücre kullan'],
              ['Duman, tıslama, tatlımsı koku', 'Termal kaçak başlıyor', 'Uzaklaş, havalandır; yapabiliyorsan metal kova/kum içine al, yanıcı maddelerden uzak tut'],
            ],
          },
        },
        {
          steps: [
            'Cihazı açmadan önce bataryayı ayırmak ilk işindir: telefon, dizüstü, tablet açıldığında ilk iş batarya konnektörünü plastik bir aletle (spudger) çıkarmaktır. Metal tornavida kullanma; batarya konnektörünün iki ucunu birbirine değdirebilir.',
            'Bataryayı çıkardıktan sonra ayrı, yanmaz bir yüzeye (seramik karo, metal tepsi) koy; çalışma alanında havya ve sıcak havadan uzak tut.',
            'Şişmiş ya da hasarlı hücreyi yeniden kullanma, şarj etme, “gazını almak” için delme. Atık pil toplama noktasına götürene kadar uçları yalıtılmış olarak kum dolu ya da metal bir kapta sakla.',
            'Tezgâhta lityum yangını için bir kova kuru kum ve D sınıfı/özel lityum söndürücü ya da en azından büyük miktarda su (soğutmak için) hazır olsun; küçük hücre yangınında asıl iş komşu hücreleri soğutmak ve tutuşmayı yaymamaktır.',
          ],
        },
        {
          box: 'warn',
          title: 'Şişmiş pili şarj etmek',
          text: 'Şişme, hücrenin içinde elektrolitin ayrıştığını ve gaz oluştuğunu gösterir; ayırıcı katman zarar görmüş olabilir. Şarj etmek iç kısa devreyi ve termal kaçağı tetikleyebilir. **Yapma.** Şişmiş pil, çalışıyor gibi görünse de değiştirilir.',
        },
      ],
    },
    {
      id: 'isi',
      title: 'Havya, sıcak hava, lehim dumanı ve kimyasallar',
      blocks: [
        {
          p: 'Tezgâhta en sık yaralanma elektrik çarpması değil, **yanıktır**. Havya ucu 320–380 °C’de çalışır; kurşunsuz lehimde sıcak hava 350–420 °C’ye ayarlanır. Ucun soğuması dakikalar sürer; kapattığın havya hâlâ yakar.',
        },
        {
          list: [
            '**Havyayı her zaman standına koy.** Masaya bırakılan havya kabloyu eritir (şebeke kablosu!), kartı yakar, eline değer. Standı elinin baskın olmayan tarafına değil, havyayı tutan elin tarafına koy.',
            '**Uç temizliği:** nemli selüloz sünger ya da pirinç talaşlı temizleyici kullan; ucu silkeleyerek lehim sıçratma (göz ve deri yanığı).',
            '**Sıcak hava:** nozulu kartın yakınındaki plastik konnektörlerden, elektrolitik kondansatörlerden ve bataryadan uzak tut; gerekirse kapton bant ya da alüminyum folyo ile koru. Kullanım bitince istasyonun soğutma modunu bekle, kapatıp prizden çekme.',
            '**Lehim dumanı:** görünen duman çoğunlukla **flux (reçine) buharıdır** ve solunum yolunu tahriş eder, uzun vadede astım benzeri hassasiyet yapabilir. Lehim alaşımının kendisi bu sıcaklıkta pek buharlaşmaz. Aktif karbon filtreli duman emici ya da dışarı atan havalandırma kullan; dumanı yüzünün önünden geçirme.',
            '**Kurşun:** kurşunlu lehim (Sn63/Pb37) ile çalıştıktan sonra ellerini yıka; tezgâhta yiyip içme. Lehim kırıntılarını süpürge ile değil nemli bezle topla.',
            '**İzopropil alkol (IPA):** yanıcıdır; sıcak havaya ve havyaya yakın kullanma. Temizledikten sonra tamamen buharlaşmasını bekle (şebeke kartında en az 15–30 dakika, ya da ılık hava).',
            '**Flux temizleyiciler, dondurucu sprey, kontak spreyi:** kapalı ortamda yoğun buhar yapar, bazıları yanıcı itici gaz içerir. Havalandır, kıvılcım kaynağından uzak tut.',
          ],
        },
        {
          table: {
            head: ['İş', 'Tipik sıcaklık', 'Risk', 'Önlem'],
            rows: [
              ['Kurşunlu lehimleme (Sn63/Pb37)', '300–330 °C', 'Yanık, kurşun teması', 'Stand, el yıkama'],
              ['Kurşunsuz lehimleme (SAC305)', '340–380 °C', 'Yanık, daha çok flux dumanı', 'Duman emici'],
              ['Sıcak hava ile sökme', '350–420 °C, hava akışı orta', 'Yakın parçaların erimesi, yanık', 'Kapton bant, folyo, soğuma modu'],
              ['Ön ısıtıcı (alt ısıtma)', '120–180 °C', 'Kartı tutarken yanık', 'Kartı tutucu ile sabitle'],
              ['IPA ile temizlik', 'Oda sıcaklığı', 'Yanıcı buhar', 'Isı kaynağından uzak, havalandırma'],
            ],
          },
        },
        {
          box: 'mistake',
          title: 'Kurşunsuz kartı fazla sıcakla zorlamak',
          text: 'Lehim erimiyor diye havyayı 450 °C’ye çıkarmak pedi kaldırır, kartı kavurur ve flux’ı anında yakar. Sorun çoğu zaman sıcaklık değil, ısı aktarımıdır: daha geniş uç (keski uç), taze flux ve biraz kurşunlu lehim eklemek erimeyi kolaylaştırır. Bkz. **Tamir aletleri ve ölçüm teknikleri**.',
        },
      ],
    },
    {
      id: 'yapma',
      title: 'Kesinlikle yapma: yüksek gerilim ve tehlikeli kestirmeler',
      blocks: [
        {
          p: 'Bazı cihazlar çırağın tezgâhına uygun değildir. Bunları açmadan önce gerçekten gerekli eğitimi aldığından ve doğru donanıma sahip olduğundan emin ol; değilsen yetkili servise yönlendir. Aşağıdaki maddeler bilgi olarak verilir, **talimat değildir**.',
        },
        {
          list: [
            '**Mikrodalga fırın:** yüksek gerilim trafosu, yüksek gerilim kondansatörü (≈ 1 µF, 2–2,5 kV) ve diyotu ile birlikte ≈ 2 kV’luk bir devre içerir ve trafo yüzlerce miliamper verir: tek temas öldürücüdür. Kondansatör fiş çekildikten sonra yüklü kalabilir. **Açma**; magnetron, kapı kilidi ve yüksek gerilim devresi arızaları yetkili servisin işidir.',
            '**Tüplü (CRT) ekran ve televizyon:** tüpün anot ucunda 20–30 kV vardır ve tüpün kendisi bir kondansatör gibi bu yükü günlerce tutabilir. Tüp ayrıca vakum altındadır; kırılırsa cam parçaları patlar. **Açma.**',
            '**Flaş, iyonizer, sinek öldürücü, neon/plazma sürücüleri:** küçük cihaz görünümünde yüzlerce ila binlerce volt üretirler; flaş kondansatörü (300–350 V) tek kullanımlık fotoğraf makinesinde bile tehlikelidir.',
            '**Sigortayı telle ya da daha büyük değerle köprülemek:** sigorta, arıza akımını sınırlayan tek parçadır. Köprülenince kısa devre kart yolunu buharlaştırır, kablo yanar, yangın çıkar. Atan sigortanın nedenini bul; aynı değer ve tipte değiştir (bkz. **Sigorta atmış**).',
            '**Toprak hattını iptal etmek:** cihazın topraklı kasası, yalıtım bozulduğunda faz akımını toprağa götürüp sigortayı/RCD’yi açtırır. Toprak kesilirse kasa sessizce faz gerilimine çıkar ve ilk dokunan kişi çarpılır.',
            '**Kaçak akım rölesini köprülemek:** RCD “sürekli atıyor” diye köprülemek, sorunu (bir yerde kaçak akım olduğunu) gizler ve insan korumasını kaldırır.',
            '**Enerjili kartta havyayla çalışmak:** havya ucu topraklıdır; şebeke kartında kısa devre ve çarpılma riski, düşük gerilim kartında da kısa devre ile parça yakma riski vardır.',
          ],
        },
        {
          table: {
            head: ['Cihaz / iş', 'Gerilim, enerji', 'Karar'],
            rows: [
              ['Mikrodalga fırın HV devresi', '≈ 2 kV, yüzlerce mA; HV kondansatör yüklü kalır', 'Açma: yetkili servis'],
              ['CRT tüp anodu', '20–30 kV; tüp yükü günlerce tutar, vakum', 'Açma: yetkili servis'],
              ['Fotoğraf flaşı kondansatörü', '300–350 V, yüksek enerji', 'Yalnızca eğitimle, boşaltma aletiyle'],
              ['SMPS sıcak tarafı', `≈ ${fmt(V_PK, 0)}–400 V DC`, 'Ölç, boşalt, ayırma trafosu + seri lamba ile çalış'],
              ['Telefon/dizüstü kartı', '3,7–20 V; batarya kısa devre akımı yüksek', 'Bataryayı ayır, akım sınırlı kaynak kullan'],
              ['Elektrikli araç / e-bisiklet aküsü', '36–400 V DC, çok yüksek akım', 'Özel eğitim ve yalıtımlı alet olmadan açma'],
            ],
          },
        },
        {
          box: 'warn',
          title: 'Kaynağı bilinmeyen kartta varsayım yapma',
          text: 'Kartın üzerinde 400 V’luk bir elektrolitik görüyorsan, cihaz “küçük” görünse de şebeke gerilimli bir bölüm vardır. Küçük LED ampuller, akıllı prizler ve USB şarj küplerinin çoğu yalıtımsız ya da çok az yalıtımlıdır; LED ampul sürücülerinde LED dizisinin kendisi bile şebekeye bağlı olabilir (bkz. **LED aydınlatma arızası**).',
        },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        {
          recap: [
            `Şebeke kartında bulk kondansatör ≈ ${fmt(V_PK, 0)} V DC (PFC’de ≈ 390 V) tutar ve fiş çekildikten sonra da yüklü kalabilir.`,
            'Sıra her zaman aynı: ölç → dirençle boşalt (1–10 kΩ, ≥ 5 W, yalıtımlı uçlar) → bekle → yeniden ölç (< 5 V).',
            'Tornavidayla kısa devre etmek ark, metal sıçraması ve parça hasarı yapar; boşaltma aleti kullan.',
            'Ayırma trafosu tek noktaya temastan korur, iki noktaya temastan korumaz ve RCD’yi etkisiz kılar.',
            'Seri lamba ve akım sınırlı kaynak, kısa devreli kartın yeni parçaları yakmasını önler; gerilimi güvenli yapmaz.',
            'Tek el kuralı, takısız çalışma, standında havya ve gözlük temel alışkanlıklardır.',
            'ESD bileklik ve mat 1 MΩ üzerinden topraklanır; şişmiş ya da aşırı deşarj olmuş lityum hücre şarj edilmez.',
            'Mikrodalga fırın HV devresi ve CRT tüp çırağın işi değildir; sigortayı köprülemek ve toprağı iptal etmek asla yapılmaz.',
          ],
        },
        {
          check: [
            { q: '230 V şebekeden doğrultulmuş bir bulk kondansatörde yaklaşık kaç volt beklersin?', a: `≈ ${fmt(V_PK, 0)} V DC (230 × √2); PFC’li kaynaklarda ≈ 380–400 V.` },
            { q: '220 µF’lık kondansatörü 2,2 kΩ ile boşaltırsan zaman sabiti ne olur, kaç saniyede 5 V’a iner?', a: `τ = R·C ≈ ${fmt(TAU, 2)} s; 5 V’a iniş ≈ ${fmt(T_SAFE, 1)} s. Sonra mutlaka yeniden ölç.` },
            { q: 'Ayırma trafosu kullanırken neden kaçak akım rölesine güvenemezsin?', a: 'Sekonder topraktan bağımsız olduğu için vücut üzerinden geçen akım toprağa gitmez; RCD faz ve nötr arasındaki farkı göremez ve açmaz.' },
            { q: 'Enerjili kartta neden tek el kuralı uygulanır?', a: 'Akımın bir elden öbür ele, kalbin üzerinden geçmesini önlemek için. Siyah prob klipsle sabitlenir, tek elle ölçülür.' },
            { q: 'ESD bilekliğinin kablosunda neden 1 MΩ direnç bulunur?', a: 'Yanlışlıkla şebekeye dokunulursa vücut üzerinden toprağa geçecek akımı ≈ 0,2–0,3 mA ile sınırlamak için; statik yükü ise yavaşça boşaltır.' },
            { q: 'Şişmiş bir telefon pilini neden şarj etmemelisin?', a: 'Şişme iç ayrışma ve gaz oluşumunu gösterir; ayırıcı hasarlı olabilir. Şarj iç kısa devreyi ve termal kaçağı tetikleyebilir.' },
            { q: 'Lehim dumanında görünen dumanın çoğu nedir ve nasıl korunursun?', a: 'Çoğunlukla flux (reçine) buharıdır; aktif karbon filtreli duman emici ya da dışarı atan havalandırma ile yüzünün önünden uzaklaştırılır.' },
            { q: 'Atan bir sigortanın yerine daha büyük değerli sigorta takmak neden yanlıştır?', a: 'Sigorta arıza akımını sınırlayan parçadır; büyük değer kısa devreyi korumasız bırakır, kart yolları ve kablolar yanar. Önce kök nedeni (kısa devre parçayı) bul, aynı değer ve tipte sigorta tak.' },
          ],
        },
      ],
    },
  ],
};
