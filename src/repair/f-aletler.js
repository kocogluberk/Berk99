// Tamir Atölyesi — Tamir aletleri ve ölçüm teknikleri
import { svg, text, small, line, res, diode, nmos, cell, meter } from './draw.js';
import { plot } from '../lessons/kit.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
// Multimetre giriş direnci yükleme etkisi
const DIV_V = 10;
const DIV_R = 1e6; // 1 MΩ + 1 MΩ bölücü
const R_IN = 10e6;
const R_LOW_EFF = (DIV_R * R_IN) / (DIV_R + R_IN);
const V_TRUE = DIV_V / 2;
const V_READ = (DIV_V * R_LOW_EFF) / (DIV_R + R_LOW_EFF);
const V_ERR = ((V_TRUE - V_READ) / V_TRUE) * 100;
// Akım ölçümünde yük gerilimi (burden)
const I_MEAS = 0.05; // 50 mA
const R_BURDEN = 1.5; // mA kademesi şönt + sigorta + kablo
const V_BURDEN = I_MEAS * R_BURDEN;
const R_UA = 100; // µA kademesi
// 10 A kademesi prize sokulursa
const R_SHUNT = 0.01;
const R_LEADS = 0.05;
const I_PRIZ = 230 / (R_SHUNT + R_LEADS);
// Devre içi direnç ölçümü
const R_DUT = 10000;
const R_PAR = 4700;
const R_MEAS = (R_DUT * R_PAR) / (R_DUT + R_PAR);
// Kısa devre kondansatöre güç
const R_SHORTC = 0.2;
const I_INJ = 2;
const P_SHORTC = I_INJ ** 2 * R_SHORTC;
// Osiloskop probu ×1 / ×10
const PROBE_BW_X1 = 6; // MHz tipik
// Dalgalanma
const RIP_OK = 0.05;
const RIP_BAD = 0.6;
const F_SW = 65; // kHz

// ---------------------------------------------------------------- şekiller
function figVA() {
  let s = '';
  s += text(120, 16, 'Gerilim: paralel');
  s += cell(30, 70, 'B', '9 V');
  s += line([[30, 70], [20, 70], [20, 150], [200, 150], [200, 120]]);
  s += line([[70, 70], [200, 70], [200, 90]]);
  s += `<g transform="rotate(90 200 105)">${res(170, 105, '', '')}</g>`;
  s += small(214, 108, 'R yük', 'start');
  s += `<circle class="sk-d" cx="140" cy="70" r="2.6"/><circle class="sk-d" cx="140" cy="150" r="2.6"/>`;
  s += `<path class="w-dcp" d="M140 70 V96"/><path class="w-dcm" d="M140 124 V150"/>`;
  s += meter(140, 110, 'V');
  s += small(120, 176, 'devre açılmaz, problar iki noktaya');
  s += small(120, 190, 'giriş direnci ≈ 10 MΩ');
  const o = 260;
  s += text(o + 120, 16, 'Akım: seri');
  s += cell(o + 30, 70, 'B', '9 V');
  s += line([[o + 30, 70], [o + 20, 70], [o + 20, 150], [o + 200, 150], [o + 200, 120]]);
  s += line([[o + 70, 70], [o + 106, 70]]);
  s += `<path class="w-dcp" d="M${o + 106} 70 H${o + 107}"/>`;
  s += meter(o + 120, 70, 'A');
  s += line([[o + 133, 70], [o + 200, 70], [o + 200, 90]]);
  s += `<g transform="rotate(90 ${o + 200} 105)">${res(o + 170, 105, '', '')}</g>`;
  s += small(o + 214, 108, 'R yük', 'start');
  s += small(o + 120, 98, 'devre açılır,');
  s += small(o + 120, 110, 'ölçer araya girer');
  s += small(o + 120, 176, 'kırmızı prob mA/A soketine');
  s += small(o + 120, 190, 'iç direnç çok küçük (şönt)');
  return svg(s, 510, 200);
}

function figDiodeMode() {
  let s = '';
  s += text(250, 16, 'Diyot kipi: diyot ve N-MOSFET gövde diyodu');
  // diyot
  s += diode(80, 80, '1N4007', '');
  s += line([[60, 80], [80, 80]]) + line([[120, 80], [140, 80]]);
  s += `<path class="w-dcp" d="M60 80 l-10 -26"/><path class="w-dcm" d="M140 80 l10 -26"/>`;
  s += small(50, 46, 'kırmızı') + small(152, 46, 'siyah');
  s += small(100, 112, 'A→K: 0,5–0,7 V');
  s += small(100, 126, 'K→A: OL');
  s += small(100, 140, 'iki yönde 0 V + bip: kısa');
  s += small(100, 154, 'iki yönde OL: açık');
  // mosfet
  s += nmos(250, 90, 'IRF540N');
  s += line([[274, 64], [274, 50], [330, 50]]) + line([[274, 116], [274, 130], [330, 130]]);
  s += `<path class="w-dcm" d="M330 50 l12 -22"/><path class="w-dcp" d="M330 130 l12 22"/>`;
  s += `<circle class="sk-d" cx="330" cy="50" r="2.6"/><circle class="sk-d" cx="330" cy="130" r="2.6"/>`;
  s += small(346, 54, 'siyah → D', 'start') + small(346, 134, 'kırmızı → S', 'start');
  s += small(410, 76, 'S→D: 0,4–0,6 V', 'middle');
  s += small(410, 90, 'D→S: OL', 'middle');
  s += small(410, 104, 'G→S, G→D: OL', 'middle');
  s += small(300, 176, 'D-S iki yönde 0,00–0,05 V ve bip → MOSFET kısa devre', 'middle');
  return svg(s, 500, 190);
}

const figCVCC = plot({
  series: [
    { label: 'çıkış gerilimi (V)', pts: [0, 1, 2, 4, 6, 8, 10, 12, 14, 18, 24, 30].map((r) => [r, Math.min(12, 1 * r)]) },
    { label: 'çıkış akımı (A)', pts: [0.01, 1, 2, 4, 6, 8, 10, 12, 14, 18, 24, 30].map((r) => [r, Math.min(1, 12 / r) * 10]), dash: true },
  ],
  x0: 0,
  x1: 30,
  y0: 0,
  y1: 16,
  xlabel: 'yük direnci (Ω)',
  ylabel: 'V  ·  A×10',
  vlines: [{ x: 12, label: 'CC | CV' }],
  w: 460,
  h: 210,
});

const figRipple = plot({
  series: [
    { label: `kurumuş C: ${fmt(RIP_BAD * 1000, 0)} mV`, fn: (t) => RIP_BAD * (0.5 - (((t * F_SW) / 1000) % 1)), n: 600 },
    { label: `sağlam C: ${fmt(RIP_OK * 1000, 0)} mV`, fn: (t) => RIP_OK * (0.5 - (((t * F_SW) / 1000) % 1)), n: 600 },
  ],
  x0: 0,
  x1: 50,
  y0: -0.4,
  y1: 0.6,
  xlabel: 'zaman (µs), AC kuplaj',
  ylabel: 'ripple (V)',
  w: 460,
  h: 200,
});

function figInCircuit() {
  let s = '';
  s += text(250, 16, 'Devre içinde ölçüm: paralel yollar okumayı değiştirir');
  s += line([[60, 60], [150, 60]]) + res(150, 60, 'R1 (ölçülen)', `${fmt(R_DUT / 1000, 0)} kΩ`) + line([[210, 60], [330, 60]]);
  s += line([[100, 60], [100, 120], [150, 120]]) + res(150, 120, 'R2', `${fmt(R_PAR / 1000, 1)} kΩ`) + line([[210, 120], [280, 120], [280, 60]]);
  s += line([[100, 120], [100, 170], [150, 170]]) + diode(150, 170, '', 'entegre koruma diyodu') + line([[190, 170], [300, 170], [300, 60]]);
  s += `<circle class="sk-d" cx="100" cy="60" r="2.6"/><circle class="sk-d" cx="280" cy="60" r="2.6"/><circle class="sk-d" cx="100" cy="120" r="2.6"/><circle class="sk-d" cx="300" cy="60" r="2.6"/>`;
  s += `<path class="w-dcp" d="M60 60 l-12 -22"/><path class="w-dcm" d="M330 60 l12 -22"/>`;
  s += small(48, 30, 'kırmızı') + small(342, 30, 'siyah');
  s += text(390, 116, 'Ω kipinde');
  s += small(390, 140, `okunan ≈ ${fmt(R_MEAS / 1000, 2)} kΩ`);
  s += small(390, 154, `gerçek R1 = ${fmt(R_DUT / 1000, 0)} kΩ`);
  s += small(390, 168, 'diyot iletirse daha da düşük');
  return svg(s, 500, 204);
}

// ---------------------------------------------------------------- anlatım
export default {
  sections: [
    {
      id: 'multimetre',
      title: 'Multimetre: tezgâhın temel aleti',
      blocks: [
        {
          p: 'Tamirde yaptığın ölçümlerin büyük çoğunluğu tek bir aletle yapılır: dijital multimetre. İyi bir multimetre pahalı olmak zorunda değildir ama şu özelliklere sahip olmalıdır: **hızlı süreklilik (bip) kipi**, **diyot kipi** (en az 2–3 V açık devre gerilimiyle), **otomatik ya da elle kademe**, **sigortalı akım girişleri** (mA ve 10 A için ayrı ve gerçek yüksek kesme kapasiteli sigortalar), şebekede çalışacaksan **CAT III 600 V ya da üzeri** güvenlik sınıfı ve tercihen **True RMS**. Yukarıdaki **3B tezgâhta** probların karta nasıl değdiğini adım adım izleyebilirsin.',
        },
        {
          table: {
            head: ['Kip / sembol', 'Ne ölçer', 'Tamirde tipik kullanım', 'Prob soketleri'],
            rows: [
              ['V⎓ (DCV)', 'Doğru gerilim', 'Raylar (3,3 / 5 / 12 V), bulk kondansatör, batarya', 'COM + VΩ'],
              ['V~ (ACV)', 'Alternatif gerilim (etkin değer)', 'Şebeke girişi, trafo sekonderi', 'COM + VΩ'],
              ['Ω', 'Direnç', 'Direnç değeri, ray-GND direnci, sargı direnci', 'COM + VΩ'],
              ['•))) süreklilik', 'Düşük direnç (genelde < 30–50 Ω) bip', 'Sigorta, yol, kablo, kısa devre arama', 'COM + VΩ'],
              ['▶| diyot', 'Eklemin ileri yön gerilim düşümü', 'Diyot, köprü, transistör, MOSFET gövde diyodu, ray testi', 'COM + VΩ'],
              ['⊣⊢ kapasite', 'Kondansatör kapasitesi', 'Değeri kaçmış kondansatör (ESR’yi göstermez!)', 'COM + VΩ'],
              ['mA / µA', 'Küçük akım (seri)', 'Bekleme akımı, LED akımı, kaçak akım', 'COM + mA'],
              ['A (10 A)', 'Büyük akım (seri)', 'Motor, yük akımı (kısa süreli)', 'COM + 10A'],
              ['Hz / %', 'Frekans, görev oranı', 'PWM kontrolü (kaba), osilatör', 'COM + VΩ'],
            ],
          },
        },
        { h: 'Güvenlik sınıfı (CAT) ve sigortalar' },
        {
          p: 'Multimetrenin gövdesinde “CAT II 600 V”, “CAT III 1000 V” gibi bir yazı vardır. Bu, aletin hangi tür hatta ve ne kadar büyük gerilim darbesine (ör. yıldırım kaynaklı aşırı gerilim) dayanabileceğini gösterir. Sınıf yükseldikçe enerji seviyesi yüksek noktalarda güvenle ölçülebilir. Tezgâhta elektronik kart onarımı için CAT II yeterli görünse de, aynı aletle prizde ve panoda da ölçüm yapacaksan **CAT III 600 V** asgari seçimdir.',
        },
        {
          table: {
            head: ['Sınıf', 'Nerede', 'Örnek'],
            rows: [
              ['CAT I', 'Şebekeye bağlı olmayan, korunmuş devreler', 'Pil ile çalışan kart, düşük gerilim elektronik'],
              ['CAT II', 'Prize takılı cihazlar', 'Ev aletleri, adaptör, priz çıkışı'],
              ['CAT III', 'Bina tesisatı', 'Dağıtım panosu, sabit tesisat, motor bağlantısı'],
              ['CAT IV', 'Tesisatın girişi', 'Sayaç, bina giriş kablosu, havai hat'],
            ],
          },
        },
        {
          p: `Akım girişindeki sigorta, prob yanlış sokete takılıyken gerilim ölçmeye kalktığında seni korur. 10 A kademesinin iç direnci ≈ ${fmt(R_SHUNT, 2)} Ω’dur; problar bu kademedeyken prize sokulursa (kablolarla birlikte ≈ ${fmt(R_SHUNT + R_LEADS, 2)} Ω) teorik akım ≈ ${fmt(I_PRIZ / 1000, 1)} kA olur. Bu akımı güvenle kesebilmek için iyi ölçerlerde seramik gövdeli, kum dolgulu, yüksek kesme kapasiteli (ör. 10 A / 1000 V / 30 kA) sigortalar bulunur. Ucuz ölçerlerdeki cam sigorta bu durumda patlayıp ark oluşturabilir. Sigorta değiştirirken **aynı değer, aynı gerilim ve aynı kesme kapasitesi** kullan.`,
        },
        {
          box: 'mistake',
          title: 'Prob mA soketinde unutulmuş',
          text: 'Akım ölçtükten sonra kırmızı probu VΩ soketine geri almayı unutup bir sonraki ölçümde gerilim ölçmek, ölçer sigortasını attırmanın ve ölçtüğün devreyi kısa devre etmenin en yaygın yoludur. Alışkanlık: akım ölçümü bitince **ilk iş** probu VΩ soketine geri tak. Bazı ölçerler yanlış sokette uyarı verir.',
        },
      ],
    },
    {
      id: 'gerilim',
      title: 'Gerilim, direnç, süreklilik, diyot ve kapasite kipleri',
      blocks: [
        { h: 'DCV ve ACV' },
        {
          p: 'Gerilim her zaman **paralel** ölçülür: siyah prob referansa (GND), kırmızı ölçülen noktaya. Multimetrenin gerilim kipindeki giriş direnci tipik olarak 10 MΩ’dur; bu çoğu devre için “sonsuz” sayılır ama yüksek empedanslı noktalarda (geri besleme bölücüsü, MOSFET kapısı, zamanlama devresi) ölçüm sonucunu değiştirebilir.',
        },
        {
          example: {
            title: 'Ölçerin kendisi devreyi yükler',
            q: `${DIV_V} V’luk bir kaynağa iki adet 1 MΩ dirençten bölücü bağlı. Orta noktayı 10 MΩ giriş dirençli multimetreyle ölçersen ne okursun?`,
            given: [`V = ${DIV_V} V`, 'R1 = R2 = 1 MΩ', 'R_giriş = 10 MΩ'],
            steps: [
              `Ölçer bağlı değilken orta nokta ${fmt(V_TRUE, 2)} V’tur.`,
              `Ölçer alt dirence paralel gelir: R2 ∥ 10 MΩ = ${fmt(R_LOW_EFF / 1e6, 3)} MΩ.`,
              `Okunan: V · ${fmt(R_LOW_EFF / 1e6, 3)} / (1 + ${fmt(R_LOW_EFF / 1e6, 3)}) ≈ ${fmt(V_READ, 2)} V; hata ≈ %${fmt(V_ERR, 1)}.`,
            ],
            result: `≈ ${fmt(V_READ, 2)} V okunur. Megaohm düzeyindeki noktalarda küçük sapmaları arıza sanma; düşük empedanslı noktada (regülatör çıkışı) ise ölçer etkisi ihmal edilebilir.`,
          },
        },
        {
          p: '**ACV** kipinde ucuz ölçerler sinüs dalgası varsayar (ortalama değerden etkin değer hesaplar). Kare dalga, PWM ya da bozuk dalgada sonuç %10–40 yanlış olabilir; **True RMS** ölçer bu hatayı yapmaz. Ayrıca ACV kipinde açıkta duran bir iletkende kapasitif kuplajla 20–120 V arası **hayalet gerilim** okuyabilirsin; bu gerçek bir kaynak değildir ama varsayım da yapma: düşük empedanslı (LoZ) kipi olan ölçer bu okumaları ayırt eder.',
        },
        { fig: figVA(), caption: 'Gerilim paralel, akım seri ölçülür. Akım ölçmek için devreyi açıp ölçeri araya sokman gerekir.' },
        { h: 'Ω ve süreklilik' },
        {
          p: 'Direnç ölçümü **enerjisiz** devrede yapılır; ölçer problardan küçük bir akım geçirip gerilimi ölçer. Önce probları birbirine değdirip prob direncini gör (0,1–0,5 Ω); düşük değerli dirençlerde (0,1–10 Ω şönt dirençleri, sargılar) bu değeri sonuçtan çıkar. Süreklilik kipi aynı ölçümün hızlı ve sesli hâlidir: eşik genellikle 30–50 Ω’dur, yani 20 Ω’luk bir yol da bip verir. Kısa devre ararken bip’e güvenme, Ω değerine bak: 0,1 Ω ile 15 Ω arasında çok fark vardır.',
        },
        { h: 'Diyot kipi: tamircinin en sevdiği kip' },
        {
          p: 'Diyot kipinde ölçer problardan ≈ 1 mA akım basar ve problar arasındaki gerilimi gösterir. Silisyum eklemde 0,5–0,7 V, Schottky diyotta 0,15–0,35 V, LED’de 1,8–3,0 V (ölçerin açık devre gerilimi yetiyorsa LED hafifçe yanar) okunur. Ters yönde OL görülmelidir. Bu kip; diyotları, köprüleri, transistörlerin baz-emiter/baz-kolektör eklemlerini, MOSFET gövde diyodunu ve entegre pinlerinin koruma diyotlarını test etmeni sağlar.',
        },
        { fig: figDiodeMode(), caption: 'Diyot kipi: sağlam diyot tek yönde 0,5–0,7 V gösterir. N-MOSFET’te kırmızı S’ye, siyah D’ye konunca gövde diyodu 0,4–0,6 V okunur.' },
        {
          table: {
            head: ['Parça', 'Prob yönü', 'Sağlam', 'Arızalı'],
            rows: [
              ['Silisyum diyot (1N4007)', 'kırmızı A, siyah K', '0,5–0,7 V; ters OL', 'İki yönde 0 V/bip (kısa) ya da iki yönde OL (açık)'],
              ['Schottky (SS34, 1N5819)', 'kırmızı A, siyah K', '0,15–0,35 V; ters OL (sıcakta kaçak)', 'Ters yönde 0,1–0,3 V: sızdırıyor'],
              ['NPN transistör (BC547)', 'kırmızı B → E ve B → C', '0,6–0,7 V (B-C biraz düşük); C-E iki yönde OL', 'C-E bip: kısa'],
              ['N-MOSFET (IRF540N)', 'kırmızı S, siyah D', '0,4–0,6 V; D→S OL; G iki yönde OL', 'D-S 0 V/bip iki yönde: kısa'],
              ['Köprü diyot', '~ ↔ + ve − her çift', 'Her diyot 0,5–0,7 V tek yönde', 'Bir çift iki yönde 0 V'],
              ['Entegre besleme pini', 'kırmızı GND, siyah VCC', '0,3–0,7 V (koruma diyodu)', '0,00–0,05 V: iç kısa devre'],
            ],
          },
        },
        { h: 'Kapasite kipi' },
        {
          p: 'Multimetrenin kapasite kipi kondansatörün **değerini** ölçer ama **ESR**’sini (eşdeğer seri direnci) göstermez. Kurumuş bir elektrolitik hâlâ 470 µF gösterebilir ama ESR’si 0,05 Ω yerine 3 Ω olmuştur ve anahtarlamalı kaynakta işini yapamaz. Kapasite ölçümünden önce kondansatörü mutlaka boşalt; yüklü kondansatör ölçeri bozabilir. Devre içinde kapasite ölçümü paralel parçalar nedeniyle güvenilmezdir; kuşkuda sök ve ölç.',
        },
      ],
    },
    {
      id: 'akim',
      title: 'Akım ölçümü, yük gerilimi ve ölçer sigortası',
      blocks: [
        {
          p: 'Akım ölçmek için devreyi açar ve multimetreyi **seri** bağlarsın: kırmızı prob mA (ya da 10A) soketine, siyah COM’a. Ölçer içindeki küçük bir şönt direnç üzerindeki gerilim düşümünü ölçer. Bu şöntün ve sigortanın üzerinde düşen gerilime **yük gerilimi** (burden voltage) denir; düşük gerilimli devrelerde ölçüm sonucunu değiştirebilir.',
        },
        {
          formula: 'V<sub>yük</sub> = I · R<sub>şönt+sigorta</sub>',
          where: 'I: ölçülen akım (A); R: ölçerin akım kademesindeki toplam iç direnç (Ω). µA kademesinde bu direnç 100 Ω’u bulabilir.',
        },
        {
          example: {
            title: 'Yük gerilimi düşük gerilim devresini etkiler',
            q: `3,3 V ile beslenen bir sensör kartının akımını ölçüyorsun: ${fmt(I_MEAS * 1000, 0)} mA. Ölçerin mA kademesinde toplam iç direnç ≈ ${fmt(R_BURDEN, 1)} Ω. Kart ne kadar gerilim kaybeder? Aynı akımı µA kademesinde (≈ ${R_UA} Ω) ölçmeye kalksan ne olur?`,
            given: [`I = ${fmt(I_MEAS * 1000, 0)} mA`, `R (mA) ≈ ${fmt(R_BURDEN, 1)} Ω`, `R (µA) ≈ ${R_UA} Ω`],
            steps: [
              `mA kademesinde: V = ${fmt(I_MEAS, 3)} × ${fmt(R_BURDEN, 1)} = ${fmt(V_BURDEN * 1000, 0)} mV. Kart 3,3 V yerine ≈ ${fmt(3.3 - V_BURDEN, 2)} V görür; çoğu devre için kabul edilebilir.`,
              `µA kademesinde: V = ${fmt(I_MEAS, 3)} × ${R_UA} = ${fmt(I_MEAS * R_UA, 1)} V olur; bu kaynak geriliminden büyüktür, kart çalışamaz (ve kademe sigortası atabilir).`,
              'Sonuç: beklenen akıma uygun en büyük kademeden başla; uyku akımını (µA) ölçerken kartın açılış akımı için kademeyi köprüleyen bir anahtar kullan.',
            ],
            result: `mA kademesinde ≈ ${fmt(V_BURDEN * 1000, 0)} mV kayıp; µA kademesi bu akım için uygun değildir.`,
          },
        },
        {
          list: [
            '**Kademe seçimi:** beklenen akımı bilmiyorsan 10 A kademesinde başla, sonra küçült. 10 A kademesinde sürekli ölçüm süresi genellikle 10–30 saniyeyle sınırlıdır (ölçerin üzerinde yazar).',
            '**Alternatif:** devrede zaten bir şönt direnç ya da sigorta varsa, üzerindeki gerilimi mV kipinde ölçüp I = V/R ile akımı bulursun; devreyi açman gerekmez. Ayarlı güç kaynağının ekranı da çoğu zaman yeterince iyi bir akım ölçerdir.',
            '**Pens ampermetre:** iletkeni açmadan akımı manyetik alanından ölçer. DC ölçebilen (Hall etkili) türleri motor ve batarya işlerinde çok kullanışlıdır; ama birkaç miliamperlik akımlarda hassasiyeti düşüktür.',
            '**Ölçer sigortası attıysa:** akım kademesi 0 gösterir, gerilim kipleri çalışır. Sigortayı süreklilik ile ölç (mA soketi ile COM arasında, ölçerin kendisi ile değil, ikinci bir ölçerle) ve aynı tip ile değiştir.',
          ],
        },
        {
          box: 'warn',
          text: 'Akım kademesindeki multimetre, iki probu arasında neredeyse kısa devredir. Problar bu kademedeyken asla bir gerilim kaynağının (batarya, priz, bulk kondansatör) iki ucuna paralel değdirme.',
        },
      ],
    },
    {
      id: 'esr',
      title: 'ESR ölçer ve parça test cihazı',
      blocks: [
        {
          p: 'Elektrolitik kondansatörün en sık arızası kapasitesini kaybetmesi değil, **ESR’sinin artmasıdır**: elektrolit kurur, iç direnç yükselir, kondansatör yüksek frekanslı dalgalanmayı süzemez ve ısınır. ESR ölçer kondansatöre 100 kHz civarında küçük bir AC sinyal (genelde < 0,2 V tepe, yani yarı iletkenleri iletime sokmayan) uygular ve empedansın gerçek kısmını ölçer. Düşük test gerilimi sayesinde **çoğu zaman devre içinde** ölçüm yapılabilir; ama önce kondansatörü boşalt.',
        },
        {
          table: {
            head: ['Kapasite / gerilim', 'Yeni, düşük ESR (105 °C) tipik', 'Genel amaçlı tipik', 'Şüpheli (değiştir)'],
            rows: [
              ['10 µF / 50 V', '0,5–1,5 Ω', '2–5 Ω', '> 8 Ω'],
              ['100 µF / 25 V', '0,08–0,3 Ω', '0,5–1,5 Ω', '> 2 Ω'],
              ['470 µF / 16 V', '0,03–0,1 Ω', '0,2–0,5 Ω', '> 0,8 Ω'],
              ['1000 µF / 25 V', '0,02–0,06 Ω', '0,1–0,3 Ω', '> 0,5 Ω'],
              ['220 µF / 400 V (bulk)', '0,2–0,5 Ω (120 Hz’de daha yüksek)', '0,5–1,5 Ω', '> 2–3 Ω'],
            ],
          },
        },
        {
          p: 'Tablodaki değerler yaklaşık rehberdir; en doğru referans kondansatörün veri sayfasıdır ya da aynı kartta aynı değerdeki sağlam kondansatör. Ölçümünü yeni bir kondansatörle karşılaştır: aynı değerdeki yeni parçanın 3–5 katı ESR, değiştirme sebebidir. Ayrıntısı için bkz. **Şişmiş veya kurumuş elektrolitik kondansatör**.',
        },
        {
          p: '**Parça test cihazı** (component tester, çoğu zaman “transistör test cihazı” diye satılan küçük grafik ekranlı aletler) üç bacaklı soketine takılan parçayı tanır: diyot mu, NPN mi, MOSFET mi; bacak sıralamasını, kazancı (hFE), eşik gerilimini, kapasite ve ESR’yi gösterir. Sökülmüş parçayı hızlı tanımlamak ve bacak sırası bilinmeyen transistörü belirlemek için çok kullanışlıdır. Sınırları: yalnızca sökülmüş parçayı ölçer, düşük test gerilimi nedeniyle bazı güç MOSFET’lerini ve yüksek gerilimli parçaları tam test edemez; kaçak akımı ancak kabaca gösterir.',
        },
        {
          box: 'tip',
          title: 'Kondansatörü önce boşalt',
          text: 'ESR ölçer ve parça test cihazının girişleri birkaç volttan yüksek gerilime dayanmaz. Kartta yüklü kalmış bir kondansatör aletin girişini yakabilir. Ölçmeden önce kondansatörü küçük bir dirençle (düşük gerilimli için 100 Ω – 1 kΩ) boşalt; şebeke kartında bulk kondansatörü **Tamirde güvenlik** bölümündeki gibi boşalt.',
        },
      ],
    },
    {
      id: 'besleme',
      title: 'Akım sınırlı ayarlı güç kaynağı',
      blocks: [
        {
          p: 'Ayarlı laboratuvar güç kaynağının iki düğmesi vardır: gerilim (V) ve akım sınırı (A). Kaynak, yük izin verdiği sürece ayarlanan gerilimi tutar: **CV** (sabit gerilim) kipi. Yük, ayarlanan akımdan fazlasını çekmeye kalkarsa kaynak gerilimi düşürerek akımı sınırda tutar: **CC** (sabit akım) kipi. Bu davranış, arızalı kartı korumanın ve kısa devreyi bulmanın temelidir.',
        },
        { fig: figCVCC, caption: '12 V / 1 A ayarlı kaynak: yük 12 Ω’dan büyükken CV kipinde 12 V verir; daha küçük yükte (kısa devreye doğru) CC kipine geçer, akım 1 A’de kalır, gerilim düşer.' },
        {
          steps: [
            'Çıkış kapalıyken gerilimi ayarla; akım sınırını minimuma al.',
            'Çıkış uçlarını kısa devre et, çıkışı aç, akım düğmesini istediğin sınıra getir (ör. 0,30 A); CC ışığı yanar. Çıkışı kapat, kısa devreyi kaldır.',
            'Kartı bağla (kutup! kırmızı +, siyah −), çıkışı aç ve hem akımı hem kipi izle.',
            'Kart normal akım çekiyorsa sınırı adım adım yükselterek kartın normal çalışma akımına izin ver.',
          ],
        },
        {
          p: '**Akım enjeksiyonu** ile kısa devre bulma: kısa devre bir raya, rayın nominal geriliminden düşük bir gerilim sınırı (3,3 V ray için ≈ 1 V, 1,0 V çekirdek rayı için ≈ 0,5–0,8 V) ve kademeli artırılan bir akım sınırıyla (0,5 A → 1 A → 2 A) enerji verirsin. Kısa devre parça harcanan gücün çoğunu alır ve ısınır. Sağlam entegreler düşük gerilim nedeniyle zarar görmez. Kısa devre noktası çok küçük dirençliyse (0,1–0,3 Ω) akımı artırmak gerekir; gücü yavaş yavaş artır ve hiçbir zaman nominal gerilimi aşma.',
        },
        {
          example: {
            title: 'Kısa devre kondansatörü ısıtmak için gereken güç',
            q: `Bir kartta 3,3 V rayı GND’ye ${fmt(R_SHORTC, 1)} Ω okunuyor; raydaki 20 seramik kondansatörden biri kısa devre. Kaynağı 1 V / ${I_INJ} A’e ayarlarsan ne olur?`,
            given: [`R_kısa ≈ ${fmt(R_SHORTC, 1)} Ω`, `I_sınır = ${I_INJ} A`, 'V_sınır = 1 V'],
            steps: [
              `${I_INJ} A’de ray gerilimi I·R = ${fmt(I_INJ * R_SHORTC, 2)} V olur; 1 V sınırının altında kaldığı için kaynak CC kipinde çalışır.`,
              `Harcanan güç P = I²·R = ${I_INJ}² × ${fmt(R_SHORTC, 1)} = ${fmt(P_SHORTC, 2)} W. Bu güç tek bir 0402/0603 kondansatörde toplanır.`,
              'Birkaç saniye sonra kısa devre kondansatör çevresinden belirgin şekilde sıcak olur; termal kamerada parlak bir nokta, IPA testinde ilk kuruyan yer olarak görünür.',
            ],
            result: `≈ ${fmt(P_SHORTC, 2)} W ile kısa devre parça birkaç saniyede bulunur; ray gerilimi ${fmt(I_INJ * R_SHORTC, 2)} V’ta kaldığı için diğer parçalar güvendedir.`,
          },
        },
        {
          box: 'mistake',
          title: 'Akım sınırını en sona bırakmak',
          text: 'Kaynağı karta bağladıktan sonra akım sınırını “bakalım” diye en yükseğe çevirmek kaynağı sıradan bir adaptöre çevirir ve kısa devre yolu yanar. Akım sınırı her zaman düşük başlar, gerekirse yavaş yavaş artırılır. Ayrıca çıkış kondansatörü büyük kaynaklar açılırken kısa bir akım darbesi verir; hassas kartları çıkış kapalıyken bağla, sonra çıkışı aç.',
        },
      ],
    },
    {
      id: 'lehim',
      title: 'Havya, sıcak hava, lehim pompası, fitil, flux ve büyütme',
      blocks: [
        {
          p: 'İyi lehimleme ısıyı doğru yere, doğru sürede iletmekle ilgilidir. Sıcaklık ayarlı (tercihen kontrol üniteli, ESD güvenli, topraklı uçlu) bir havya istasyonu temel alettir. Uç seçimi sıcaklıktan daha önemlidir: geniş bir keski (chisel) ya da eğik kesik (bevel/“K”) uç ısıyı daha iyi aktarır; ince sivri uç yalnızca çok küçük işler içindir.',
        },
        {
          table: {
            head: ['Alet / malzeme', 'Tipik ayar / tür', 'Kullanım', 'Dikkat'],
            rows: [
              ['Havya, kurşunlu lehim (Sn63/Pb37, erime 183 °C)', '300–330 °C', 'Onarım, eski kartlar, kurşunsuzu karıştırıp eritmek', 'El yıkama; kurşunsuz ürünlerde karışık kalıntı'],
              ['Havya, kurşunsuz lehim (SAC305, erime ≈ 217 °C)', '340–380 °C', 'Yeni kartlar, ürün standardı', 'Daha yüksek ısı, daha çok flux gerekir'],
              ['Sıcak hava (hot air)', '330–400 °C, orta akış', 'SMD entegre, QFN, konnektör sökme', 'Yakın plastik parçalar, elektrolitik ve bataryayı koru'],
              ['Lehim pompası', 'Yaylı vakum', 'Delikli (THT) bacakları boşaltmak', 'Ucu ped yüzeyine dik ve sıkı tut'],
              ['Lehim fitili (örgülü bakır)', '1,5–3 mm', 'Ped temizliği, SMD köprü giderme', 'Fitili sürükleme, bastırıp kaldır; ped kalkar'],
              ['Flux (macun/jel ya da kalem)', 'No-clean ya da reçine', 'Oksidi kaldırır, ıslatmayı sağlar', 'Kalıntısını IPA ile temizle'],
              ['Ön ısıtıcı', '100–150 °C', 'Büyük bakır alanlı kart, BGA', 'Kartı eşit ısıt, sıcak yüzeye dokunma'],
            ],
          },
        },
        {
          list: [
            '**İyi lehim eklemi:** parlak (kurşunlu) ya da hafif mat-saten (kurşunsuz), ped ve bacağı kaplayan, iç bükey (konkav) bir koni. Top gibi duran, gri ve pürüzlü lehim **soğuk lehimdir** (bkz. **Soğuk ve çatlak lehim**).',
            '**Isı süresi:** bir delikli bacak için 2–4 saniye yeterlidir; erimiyorsa ısıyı artırmak yerine daha geniş uç ve taze flux kullan.',
            '**Uç bakımı:** ucu her zaman lehimle kaplı (kalaylı) bırak; çıplak ve oksitli uç lehimi tutmaz. Kapatmadan önce uca bolca lehim ekle.',
            '**Lehim pompası ve fitil:** büyük bacaklarda önce biraz taze lehim ve flux ekle; eski lehimi “sulandırır”, sonra pompa ya da fitil daha kolay alır.',
            '**Sıcak hava:** nozulu daire çizerek hareket ettir; tek noktada tutma. Entegre çevresindeki parçaları kapton bant ya da folyo ile koru. Sökerken cımbızla zorlamadan, lehim tamamen eriyince kaldır; zorlarsan ped kopar.',
            '**Büyütme:** 3–10× büyüteç ya da stereo mikroskop, SMD lehimde ve çatlak arayışında vazgeçilmezdir. Dijital USB mikroskop fotoğraf kaydı için iyidir ama derinlik algısı vermez; lehimlerken stereo mikroskop daha rahattır.',
          ],
        },
        {
          box: 'tip',
          title: 'Kurşunsuz lehimi kurşunluyla “sulandır”',
          text: 'Fabrika çıkışı kurşunsuz lehimi sökmek zordur. Eski lehimin üzerine biraz kurşunlu lehim (Sn63/Pb37) ekleyip karıştırırsan erime sıcaklığı düşer ve pompa/fitil işini kolaylaştırır. Sonra pedi fitille temizleyip yeni parçayı lehimle.',
        },
      ],
    },
    {
      id: 'osiloskop',
      title: 'Osiloskop temelleri',
      blocks: [
        {
          p: 'Multimetre bir sayı verir; osiloskop o sayının **zaman içindeki** hâlini gösterir. 3,3 V gösteren bir ray aslında 300 mV dalgalanıyor olabilir; bir PWM sinyali multimetrede “6 V” görünür ama aslında 0–12 V arasında anahtarlanan bir kare dalgadır. Tamir için 50–100 MHz bant genişliğinde, iki ya da dört kanallı dijital osiloskop yeterlidir.',
        },
        {
          list: [
            '**Prob ×10 / ×1:** ×10 kipinde prob devreye 10 MΩ ve ≈ 10–15 pF ile bağlanır, tam bant genişliğini verir; ×1 kipinde bant genişliği ' + PROBE_BW_X1 + ' MHz civarına düşer ve devreyi daha çok yükler. Varsayılanın ×10 olsun ve osiloskop menüsündeki prob ayarını eşleştir.',
            '**Prob kompanzasyonu:** probu osiloskobun önündeki 1 kHz kare dalga çıkışına bağla, probun üzerindeki trimer ile köşelerin düz olmasını sağla.',
            '**Toprak klipsi:** osiloskobun toprak klipsi şebeke toprağına bağlıdır. Sıcak taraftaki bir noktaya bağlarsan şebekeyi kısa devre edersin. Şebeke kartı ölçerken cihazı ayırma trafosu üzerinden besle ya da diferansiyel prob kullan (bkz. **Tamirde güvenlik**).',
            '**Dalgalanma (ripple) ölçümü:** AC kuplaj, 20 MHz bant genişliği sınırı açık, kısa toprak yayı (uzun klips kablo gürültü toplar) ile çıkış kondansatörünün uçlarında ölç.',
            '**Tetikleme:** kenar tetiklemeyi sinyalin ortasındaki bir seviyeye ayarla; kararsız görüntü çoğu zaman yanlış tetikleme seviyesindendir. Tek seferlik olayları (açılış, reset) “single” kipinde yakala.',
          ],
        },
        { fig: figRipple, caption: `${F_SW} kHz anahtarlamalı kaynağın çıkış dalgalanması: sağlam kondansatörle ≈ ${fmt(RIP_OK * 1000, 0)} mV, kurumuş (yüksek ESR) kondansatörle ≈ ${fmt(RIP_BAD * 1000, 0)} mV tepeden tepeye.` },
        {
          table: {
            head: ['Ölçüm', 'Kuplaj / ayar', 'Ne arıyorsun?'],
            rows: [
              ['Ray dalgalanması', 'AC, 50–100 mV/bölme, 20 MHz sınır', 'Tepeden tepeye dalgalanma (5 V rayda < 50–100 mV iyi)'],
              ['Kristal / saat', 'DC, ×10 prob, 1 V/bölme', 'Düzgün salınım; prob kapasitesi zayıf kristali durdurabilir'],
              ['MOSFET kapısı (G)', 'DC, 5 V/bölme', 'Temiz kare dalga, 10–12 V tepe, keskin kenarlar'],
              ['Açılış sırası', 'DC, single tetik, birden çok kanal', 'Rayların doğru sırayla ve hızla yükselmesi'],
              ['Ses sinyali', 'AC, 0,1–1 V/bölme', 'Kırpılma, bozulma, kayıp kanal'],
            ],
          },
        },
      ],
    },
    {
      id: 'isi',
      title: 'Isıyla arama: termal kamera, dondurucu sprey, IPA',
      blocks: [
        {
          p: 'Kısa devre parça ya da aşırı yüklenmiş bir entegre, kartta bir **sıcak nokta** oluşturur. Bu noktayı bulmanın üç yolu vardır; hepsi genellikle akım sınırlı kaynakla (akım enjeksiyonu) birlikte kullanılır.',
        },
        {
          table: {
            head: ['Yöntem', 'Nasıl?', 'Artısı', 'Eksisi'],
            rows: [
              ['Termal kamera', 'Kartı enerjiliyken görüntüle; en parlak nokta', 'Hızlı, temassız, birkaç °C farkı gösterir', 'Pahalı; parlak metal yüzeyde yanıltıcı yansıma'],
              ['Parmak ucu', 'Enerjisiz → kısa süre enerji → kes → dokun', 'Alet gerektirmez', 'Yanık riski; yalnız düşük gerilim kartında'],
              ['IPA buharlaşma', 'Bölgeye ince IPA tabakası sür, enerji ver; ilk kuruyan yer sıcak', 'Ucuz, hassas', 'Yanıcı; şebeke kartında ve sıcak havayla kullanma'],
              ['Dondurucu sprey', 'Bölgeyi dondur (beyaz buz), enerji ver; ilk eriyen yer sıcak', 'Çok hassas, küçük parçada net', 'ESD ve yoğuşma riski; sprey pahalı'],
              ['Reçine/kolofon dumanı', 'Bölgeye reçine buharı püskürt, ısınan yerde erir', 'Ucuz, ince tabaka bırakır', 'Kalıntıyı temizlemek gerekir'],
            ],
          },
        },
        {
          steps: [
            'Rayın kısa devresini enerjisiz ölçümle doğrula (ör. 0,2 Ω).',
            'Kaynağı rayın nominal geriliminden düşük bir değere (1 V) ve düşük akıma (0,5 A) ayarla.',
            'Şüpheli bölgeye IPA sür ya da dondurucu sprey sık.',
            'Enerjiyi ver ve gözle: IPA’nın önce kuruduğu ya da buzun önce eridiği küçük parça kısa devre parçadır. Bir şey görmezsen akımı yavaşça 1 A, 2 A’e çıkar.',
            'Bulunan parçayı sök ve rayı yeniden ölç: kısa devre kalktıysa doğru parçayı buldun. Sonra kök nedeni sor: bu kondansatör neden kısa devre oldu (aşırı gerilim, mekanik çatlak, ESD)?',
          ],
        },
        {
          box: 'warn',
          text: 'IPA ve dondurucu spreylerin çoğu yanıcıdır. Bu yöntemleri yalnızca düşük gerilimli, akım sınırlı kartlarda kullan; şebeke kartında, sıcak hava ya da havya yakınında kullanma ve işten sonra kartın tamamen kurumasını bekle.',
        },
      ],
    },
    {
      id: 'devreici',
      title: 'Devre içinde ve dışında ölçüm: tuzaklar',
      blocks: [
        {
          p: 'Kartın üzerindeki bir parçayı ölçtüğünde multimetre yalnızca o parçayı değil, iki prob arasındaki **tüm yolları** ölçer. Direncin uçlarına paralel başka dirençler, entegre girişleri, koruma diyotları ve kondansatörler bağlıdır. Bu yüzden devre içi ölçüm şu kurala uyar: **okunan değer gerçek değerden büyük çıkamaz** (paralel yollar yalnızca düşürür). Okunan değer beklenenden büyükse parça arızalıdır (açık ya da değeri yükselmiş); küçükse emin olamazsın.',
        },
        { fig: figInCircuit(), caption: `Devre içinde R1 ölçülürken R2 ve bir koruma diyodu paralel yol oluşturur; ${fmt(R_DUT / 1000, 0)} kΩ’luk direnç ≈ ${fmt(R_MEAS / 1000, 2)} kΩ okunur.` },
        {
          example: {
            title: 'Devre içindeki direnç neden düşük okunur?',
            q: `Bir kartta ${fmt(R_DUT / 1000, 0)} kΩ işaretli R1’i devre içinde ölçüyorsun ve ${fmt(R_MEAS / 1000, 2)} kΩ okuyorsun. R1 arızalı mı?`,
            given: [`R1 = ${fmt(R_DUT / 1000, 0)} kΩ (işaret)`, `Paralel yol: R2 = ${fmt(R_PAR / 1000, 1)} kΩ`],
            steps: [
              `Paralel bağlı iki direnç: R = R1·R2 / (R1 + R2) = ${fmt(R_DUT / 1000, 0)} × ${fmt(R_PAR / 1000, 1)} / ${fmt((R_DUT + R_PAR) / 1000, 1)} ≈ ${fmt(R_MEAS / 1000, 2)} kΩ.`,
              'Okuma bu değerle uyuşuyor; R1 sağlam olabilir. Kesin karar için R1’in bir bacağını kaldır (bir ucunu sök) ve yeniden ölç.',
              'Probları ters çevirip tekrar ölç: değer değişiyorsa yolda bir yarı iletken eklemi vardır (diyot, entegre girişi).',
            ],
            result: `Okunan ${fmt(R_MEAS / 1000, 2)} kΩ paralel yolla açıklanır; R1 arızalı değildir. Okuma ${fmt(R_DUT / 1000, 0)} kΩ’un üzerinde çıksaydı R1 kesin arızalı olurdu.`,
          },
        },
        {
          calc: {
            title: 'Devre içi direnç okuması',
            inputs: [
              { k: 'r', label: 'Ölçülen direncin değeri', v: 10, unit: 'kΩ' },
              { k: 'p', label: 'Paralel yolun direnci', v: 4.7, unit: 'kΩ' },
              { k: 'oku', label: 'Ölçerde okunan', v: 3.2, unit: 'kΩ' },
            ],
            out: (v) => {
              const r = Number(v.r);
              const p = Number(v.p);
              const o = Number(v.oku);
              if (!(r > 0) || !(p > 0) || !(o >= 0)) return 'Dirençleri sıfırdan büyük gir.';
              const beklenen = (r * p) / (r + p);
              const fark = ((o - beklenen) / beklenen) * 100;
              let karar;
              if (o > r * 1.05) karar = 'Okunan değer parçanın kendi değerinden büyük: paralel yol bunu açıklayamaz, parça açık ya da değeri yükselmiş. Değiştir.';
              else if (Math.abs(fark) <= 10) karar = 'Okuma paralel yolla açıklanıyor: parça büyük olasılıkla sağlam. Kesin sonuç için bir bacağını kaldırıp ölç.';
              else if (o < beklenen * 0.9) karar = 'Okuma beklenenden düşük: yolda başka paralel parça, iletime geçen diyot ya da kısa devre olabilir. Probları ters çevir, bir bacağı kaldır.';
              else karar = 'Okuma beklenen ile parçanın değeri arasında: parça değer kaçırmış olabilir. Bir bacağını kaldırıp ölç.';
              return `Paralel bileşke ≈ ${fmt(beklenen, 2)} kΩ · okunan ${fmt(o, 2)} kΩ (fark %${fmt(fark, 0)}). ${karar}`;
            },
          },
        },
        {
          table: {
            head: ['Tuzak', 'Belirti', 'Çözüm'],
            rows: [
              ['Paralel dirençler', 'Direnç beklenenden düşük', 'Bir bacağı kaldır ya da devre şemasıyla hesapla'],
              ['Yarı iletken yolu', 'Prob yönü değişince okuma değişir', 'Ölçer açık devre gerilimini bil; probları ters çevir'],
              ['Büyük kondansatör', 'Direnç okuması zamanla yükselir', 'Okuma oturana kadar bekle; kondansatörü önceden boşalt'],
              ['Yüklü kondansatör', 'Ω kipinde eksi değer ya da saçma okuma', 'Enerjiyi kes, boşalt, sonra ölç'],
              ['Diyot kipinde paralel diyot', 'Sağlam diyot 0,3 V okunur', 'Benzer devredeki eşiyle karşılaştır, gerekirse sök'],
              ['Ölçer açık devre gerilimi', 'Ω kipi eklemi iletime sokar', 'Düşük güç (LoΩ) kipini kullan ya da diyot kipine geç'],
            ],
          },
        },
        {
          box: 'mistake',
          title: 'Sağlam parçayı sökmek',
          text: 'Devre içi okuma düşük çıktı diye parçayı sökmek, pedi kaldırma riskini gereksiz yere alır. Önce düşün: paralel yol bunu açıklıyor mu? Aynı kartta aynı konumdaki eşiyle (ya da sağlam kartla) karşılaştır. Söküm, ancak ölçüm başka türlü çözülemiyorsa yapılır.',
        },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        {
          recap: [
            'Gerilim paralel, akım seri ölçülür; ölçerin 10 MΩ giriş direnci yüksek empedanslı noktalarda okumayı düşürür.',
            'Diyot kipi tamircinin temel kipidir: silisyum eklem 0,5–0,7 V, Schottky 0,15–0,35 V, kısa devre 0,00–0,05 V ve bip, açık devre OL.',
            'Kapasite kipi ESR’yi göstermez; kurumuş elektrolitik ESR ölçerle bulunur.',
            'Akım kademesinin yük gerilimi düşük gerilim devrelerini etkiler; akım ölçümünden sonra probu VΩ soketine geri tak.',
            'Akım sınırlı kaynak CV/CC kipleriyle kartı korur; akım enjeksiyonu kısa devre parçayı ısıtarak bulur.',
            'Havya sıcaklığından çok uç seçimi ve taze flux önemlidir; kurşunsuz lehim kurşunluyla sulandırılarak kolay sökülür.',
            'Osiloskopta ×10 prob, kısa toprak yayı ve AC kuplaj ile dalgalanma ölçülür; toprak klipsi şebeke toprağına bağlıdır.',
            'Devre içi direnç okuması gerçek değerden büyük çıkamaz; büyük çıkarsa parça arızalıdır, küçük çıkarsa emin olmak için bir bacağı kaldır.',
          ],
        },
        {
          check: [
            { q: 'Bir N-MOSFET’i diyot kipinde test ederken kırmızı prob S’de, siyah prob D’deyken ne beklersin?', a: 'Gövde diyodu nedeniyle 0,4–0,6 V. D-S arasında iki yönde 0,00–0,05 V ve bip görürsen MOSFET kısa devredir.' },
            { q: 'Multimetrenin kapasite kipinde 470 µF okunan bir kondansatör neden yine de arızalı olabilir?', a: 'Kapasite kipi ESR’yi göstermez; elektrolit kurumuşsa ESR yükselmiştir ve kondansatör anahtarlamalı kaynakta dalgalanmayı süzemez. ESR ölçerle ölçülmelidir.' },
            { q: `1 MΩ + 1 MΩ bölücünün orta noktasını 10 MΩ ölçerle ölçersen ${DIV_V} V kaynakta ne okursun?`, a: `≈ ${fmt(V_READ, 2)} V; ölçerin giriş direnci alt dirence paralel gelir (hata ≈ %${fmt(V_ERR, 1)}).` },
            { q: 'Ayarlı kaynakta CC ışığı yanıyorsa ne anlarsın?', a: 'Yük ayarlanan akım sınırından fazlasını çekmek istiyor; kaynak gerilimi düşürerek akımı sınırda tutuyor. Kartta kısa devre ya da aşırı yük vardır.' },
            { q: 'Akım enjeksiyonunda gerilim sınırını neden rayın nominal geriliminin altında tutarsın?', a: 'Kısa devre bulunduğunda ya da kalktığında raydaki sağlam entegrelerin nominal gerilimin üstünde gerilim görüp bozulmaması için.' },
            { q: 'Osiloskobun toprak klipsini SMPS’in sıcak tarafındaki GND’ye bağlamak neden tehlikelidir?', a: 'Klips şebeke toprağına bağlıdır; sıcak taraf GND’si şebekeye göre yüzlerce volt salınır. Bağlantı şebekeyi kısa devre eder, ark ve hasar oluşur. Ayırma trafosu ya da diferansiyel prob kullanılır.' },
            { q: 'Devre içinde 10 kΩ işaretli bir direnç 14 kΩ okunuyorsa ne dersin?', a: 'Paralel yollar okumayı yalnızca düşürebilir; okuma değerden büyük olduğu için direnç arızalıdır (değeri yükselmiş ya da açılmaya başlamış).' },
            { q: 'IPA buharlaşma yöntemiyle kısa devre parça nasıl bulunur?', a: 'Kısa devre raya akım sınırlı düşük gerilim verilir, bölgeye ince IPA sürülür; kısa devre parça ısındığı için üzerindeki alkol ilk kurur.' },
          ],
        },
      ],
    },
  ],
};
