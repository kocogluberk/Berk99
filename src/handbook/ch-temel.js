// Elektrikçinin El Kitabı — Sahada temel elektrik
import { svg, wire, dot, text, small, lamp, arrow, motor, earth } from './draw.js';
import { plot } from '../lessons/kit.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- sabitler ve hesaplar
const U1 = 230;
const U3 = 400;
const SQ3 = Math.sqrt(3);
const UP = U1 * Math.SQRT2; // tepe değer
const UPP = 2 * UP; // tepe-tepe
const U3_CALC = U1 * SQ3;
const RHO = 0.0178; // bakır, 20 °C, Ω·mm²/m
const ALPHA = 0.00393; // bakır sıcaklık katsayısı, 1/°C

// Örnek 1: kettle
const K_P = 2000;
const K_I = K_P / U1;
const K_R = U1 ** 2 / K_P;
// Örnek 2: enerji
const E_P = 2000;
const E_MIN = 15;
const E_KWH = (E_P / 1000) * (E_MIN / 60);
// Örnek: üç fazlı şarj
const EV_P = 11000;
const EV_I = EV_P / (SQ3 * U3 * 1);
// Örnek: klima tek faz cos φ
const AC_P = 1100;
const AC_PF = 0.9;
const AC_I = AC_P / (U1 * AC_PF);
const AC_S = AC_P / AC_PF;
const AC_Q = Math.sqrt(AC_S ** 2 - AC_P ** 2);
// Nötr akımı
const IA = 20;
const IB = 12;
const IC = 8;
const IN = Math.sqrt(IA ** 2 + IB ** 2 + IC ** 2 - IA * IB - IB * IC - IC * IA);
// Hat direnci ve gerilim düşümü
const L_LEN = 30;
const L_A = 2.5;
const L_I = 16;
const L_R = (RHO * 2 * L_LEN) / L_A;
const L_DU = L_R * L_I;
const L_PCT = (L_DU / U1) * 100;
const L_LOSS = L_I ** 2 * L_R;
// Yönetmelik sınırı: aydınlatma ve priz devrelerinde %1,5 (Elektrik İç Tesisleri Yönetmeliği)
const DU_YON = 1.5;
const DU_V = (U1 * DU_YON) / 100;
const L_AMIN = (RHO * 2 * L_LEN * L_I) / DU_V;
const STD = [1.5, 2.5, 4, 6, 10, 16, 25];
const L_ASTD = STD.find((a) => a >= L_AMIN);
// Aynı linyede iki ısıtıcı
const TWO_I = (K_P + 2200) / U1;
// Gerilim değişince dirençli yükün gücü: P = Pn · (U/Un)²
const PV = (u) => (u / U1) ** 2;
const VOLT = [
  [180, 'Işıklar belirgin kısık, kompresör kalkamayabilir', 'Gevşek bağlantı ya da çok uzun hat ara; şebekedeyse 186'],
  [U1 * 0.9, 'Alt sınır (−%10): cihazlar çalışır', 'Sınırdaysa yük altında tekrar ölç'],
  [U1, 'Anma gerilimi', 'Sorun yok'],
  [U1 * 1.1, 'Üst sınır (+%10): lamba ömrü kısalır', 'Sınırdaysa kaydediciyle gün boyu izle'],
  [330, 'Nötr kopması belirtisi', '**Ana şalteri hemen indir**, cihaz fişlerini çek, nötrü ara'],
];
const voltRows = VOLT.map(([u, a, b]) => [`${fmt(u, 0)} V`, `%${fmt(PV(u) * 100, 0)}`, `${fmt(2000 * PV(u), 0)} W`, a, b]);
// Seri bağlı iki akkor lamba (dirençleri sabit kabul)
const S_P = [60, 100];
const S_R = S_P.map((p) => U1 ** 2 / p);
const S_I = U1 / (S_R[0] + S_R[1]);
const S_U = S_R.map((r) => r * S_I);
const S_PW = S_R.map((r) => r * S_I ** 2);
// Sayaç LED'inden anlık güç: P = 3600 · n / (K · t)
const LED_K = 1000;
const LED_N = 10;
const LED_T = 18;
const ledP = (n, k, t) => (3600 * n) / (k * t); // kW
// Sıcaklıkla direnç
const T1 = 20;
const T2 = 70;
const T_FACT = 1 + ALPHA * (T2 - T1);
// Gevşek bağlantı
const C_GOOD = 0.001;
const C_BAD = 0.05;
const C_I = 16;
const C_PG = C_I ** 2 * C_GOOD;
const C_PB = C_I ** 2 * C_BAD;
// Fatura
const M0 = 12345.6;
const M1 = 12618.2;
const M_KWH = M1 - M0;

// Cihaz tablosu (tipik güçler; etiket esas alınır)
const DEV = [
  ['Su ısıtıcı (kettle)', 2000, 1, 1],
  ['Ütü', 2200, 1, 1],
  ['Saç kurutma makinesi', 1800, 1, 1],
  ['Çamaşır makinesi (ısıtma anında)', 2200, 0.98, 1],
  ['Bulaşık makinesi (ısıtma anında)', 2000, 0.98, 1],
  ['Ankastre fırın', 3000, 1, 1],
  ['Termosifon', 2500, 1, 1],
  ['Klima 12 000 BTU/h (inverter, soğutma)', 1100, 0.9, 1],
  ['Buzdolabı (çalışırken)', 150, 0.7, 1],
  ['LED lamba 10 W', 10, 0.6, 1],
  ['Elektrikli ocak (üç fazlı bağlantı)', 7200, 1, 3],
  ['Asenkron motor 4 kW (giriş ~4,6 kW)', 4600, 0.85, 3],
  ['Araç şarj ünitesi 7,4 kW', 7400, 1, 1],
  ['Araç şarj ünitesi 11 kW', 11000, 1, 3],
];
const current = (p, pf, ph) => (ph === 3 ? p / (SQ3 * U3 * pf) : p / (U1 * pf));
const devRows = DEV.map(([n, p, pf, ph]) => [n, `${p >= 1000 ? fmt(p / 1000, 1) + ' kW' : p + ' W'}`, fmt(pf, 2), ph === 3 ? '3 faz 400 V' : '1 faz 230 V', `${fmt(current(p, pf, ph), 1)} A`]);
// İletken direnci tablosu
const SECS = [1.5, 2.5, 4, 6, 10, 16];
const secRows = SECS.map((a) => {
  const r = (RHO * 1000) / a;
  return [`${fmt(a, a % 1 ? 1 : 0)} mm²`, `${fmt(r, 2)} Ω`, `${fmt(r * (1 + ALPHA * 50), 2)} Ω`, `${fmt((r * 2 * 20) / 1000 * 16, 2)} V`];
});

// ---------------------------------------------------------------- şekiller
const figSine = plot({
  series: [{ fn: (t) => UP * Math.sin(2 * Math.PI * 50 * t / 1000), label: 'u(t)' }],
  x0: 0, x1: 40, y0: -360, y1: 360,
  xlabel: 'zaman (ms)', ylabel: 'gerilim (V)',
  ticksX: [0, 5, 10, 15, 20, 25, 30, 35, 40], ticksY: [-325, -230, 0, 230, 325],
  hlines: [{ y: U1, label: 'etkin 230 V' }],
  vlines: [{ x: 20, label: '20 ms' }],
  marks: [{ x: 5, y: UP, label: `tepe ${fmt(UP, 0)} V` }],
  w: 480, h: 220,
});
const figThree = plot({
  series: [
    { fn: (t) => UP * Math.sin(2 * Math.PI * 50 * t / 1000), label: 'L1' },
    { fn: (t) => UP * Math.sin(2 * Math.PI * 50 * t / 1000 - (2 * Math.PI) / 3), label: 'L2' },
    { fn: (t) => UP * Math.sin(2 * Math.PI * 50 * t / 1000 + (2 * Math.PI) / 3), label: 'L3' },
  ],
  x0: 0, x1: 20, y0: -360, y1: 560,
  xlabel: 'zaman (ms) — bir periyot', ylabel: 'faz-nötr gerilimi (V)',
  ticksX: [0, 3.33, 6.67, 10, 13.33, 16.67, 20], ticksY: [-325, 0, 325],
  w: 480, h: 220,
});

// Gerilim değişince dirençli yükün gücü
const figPU = plot({
  series: [{ fn: (u) => PV(u) * 100 }],
  x0: 160, x1: 280, y0: 40, y1: 180,
  xlabel: 'uç gerilimi (V)', ylabel: 'ısıtıcının gücü (%)',
  ticksX: [160, 180, 207, 230, 253, 280], ticksY: [40, 60, 80, 100, 120, 140, 160],
  vlines: [0.9, 1, 1.1].map((k) => ({ x: U1 * k, label: `%${fmt(PV(U1 * k) * 100, 0)} güç` })),
  marks: [0.9, 1, 1.1].map((k) => ({ x: U1 * k, y: PV(U1 * k) * 100 })),
  w: 480, h: 210,
});

function figGrid() {
  let s = text(110, 18, 'Dağıtım trafosu AG sargısı');
  // sargılar
  [[60, 40, 'L1'], [90, 65, 'L2'], [120, 90, 'L3']].forEach(([x, yb, k]) => {
    s += `<rect class="sk-s" x="${x - 6}" y="104" width="12" height="26" rx="2"/>`;
    s += wire(k, [[x, 104], [x, yb], [470, yb]]);
    s += `<path class="sk-s" d="M${x} 130 V140"/>`;
  });
  s += wire('N', [[60, 140], [470, 140]]);
  s += dot(60, 140);
  s += wire('PE', [[60, 140], [60, 160], [470, 160]]);
  s += earth(36, 160) + `<path class="sk-s" d="M36 160 H60"/>`;
  s += small(80, 154, 'yıldız noktası', 'start');
  ['L1', 'L2', 'L3', 'N', 'PE'].forEach((k, i) => (s += small(476, [40, 65, 90, 140, 160][i] + 3, k, 'start')));
  // gerilim okları
  s += arrow(190, 52, 190, 42) + arrow(190, 52, 190, 63);
  s += small(200, 56, `${U3} V (faz-faz)`, 'start');
  s += arrow(230, 116, 230, 92) + arrow(230, 116, 230, 138);
  s += small(238, 120, `${U1} V (faz-nötr)`, 'start');
  // tek fazlı yük
  s += dot(345, 90) + dot(345, 140);
  s += wire('L3', [[345, 90], [345, 104]]);
  s += lamp(345, 115);
  s += wire('N', [[345, 126], [345, 140]]);
  // üç fazlı motor
  s += dot(425, 40) + dot(435, 65) + dot(445, 90);
  s += wire('L1', [[425, 40], [425, 100]]);
  s += wire('L2', [[435, 65], [435, 97]]);
  s += wire('L3', [[445, 90], [445, 100]]);
  s += motor(435, 115);
  s += dot(464, 160) + wire('PE', [[464, 160], [464, 115], [453, 115]]);
  s += small(345, 184, 'tek fazlı yük') + small(435, 184, 'üç fazlı yük');
  return svg(s, 500, 192);
}

function figTriangle() {
  const P = 300;
  const Q = 145;
  const x0 = 60;
  const y0 = 180;
  let s = `<path class="hb-fill" d="M${x0} ${y0} L${x0 + P} ${y0} L${x0 + P} ${y0 - Q} Z"/>`;
  s += `<path class="sk-s" d="M${x0} ${y0} L${x0 + P} ${y0} L${x0 + P} ${y0 - Q} Z"/>`;
  s += `<path class="sk-s" d="M${x0 + P - 12} ${y0} V${y0 - 12} H${x0 + P}"/>`;
  s += `<path class="sk-s" d="M${x0 + 50} ${y0} A50 50 0 0 0 ${(x0 + 50 * Math.cos(Math.atan(Q / P))).toFixed(1)} ${(y0 - 50 * Math.sin(Math.atan(Q / P))).toFixed(1)}"/>`;
  s += text(x0 + 62, y0 - 8, 'φ', 'start');
  s += text(x0 + P / 2, y0 + 18, 'P aktif güç (W): iş yapan, ısı/ışık/hareket');
  s += text(x0 + P + 8, y0 - Q / 2, 'Q reaktif', 'start') + small(x0 + P + 8, y0 - Q / 2 + 14, '(var)', 'start');
  s += small(x0 + P + 8, y0 - Q / 2 + 26, 'manyetik alan', 'start');
  s += `<text x="${x0 + P / 2 - 30}" y="${y0 - Q / 2 - 14}" text-anchor="middle" class="sk-t" transform="rotate(${(-Math.atan(Q / P) * 180 / Math.PI).toFixed(1)} ${x0 + P / 2 - 30} ${y0 - Q / 2 - 14})">S görünür güç (VA)</text>`;
  s += small(30, 24, 'cos φ = P / S', 'start') + small(30, 38, 'S² = P² + Q²', 'start');
  return svg(s, 500, 206);
}

function figHeat() {
  let s = text(250, 18, 'Aynı akım, farklı temas direnci');
  const block = (x, lbl, r, hot) => {
    let o = wire('L1', [[x - 90, 70], [x - 22, 70]]) + wire('L1', [[x + 22, 70], [x + 90, 70]]);
    o += `<rect class="${hot ? 'hb-danger' : 'hb-fill'}" x="${x - 22}" y="52" width="44" height="36" rx="4"/>`;
    o += `<rect class="sk-s" x="${x - 22}" y="52" width="44" height="36" rx="4"/>`;
    o += small(x, 74, 'klemens');
    o += text(x, 112, lbl) + small(x, 128, r);
    return o;
  };
  s += block(130, 'iyi sıkılmış', `${fmt(C_GOOD * 1000, 0)} mΩ → ${fmt(C_PG, 2)} W`, false);
  s += block(370, 'gevşek / oksitli', `${fmt(C_BAD * 1000, 0)} mΩ → ${fmt(C_PB, 1)} W`, true);
  s += small(250, 152, `${C_I} A sürekli akımda ısı: P = I² · R. Gevşek bağlantı küçük bir`);
  s += small(250, 166, 'havya gibi ısınır; ısındıkça oksitlenir, direnci daha da artar.');
  return svg(s, 500, 178);
}

export default {
  sections: [
    // ---------------------------------------------------------------- 1
    {
      id: 'buyukler',
      title: 'Gerilim, akım, direnç ve Ohm yasası',
      blocks: [
        { p: 'Sahada her gün yaptığın işin arkasında birkaç basit büyüklük ve onları bağlayan birkaç formül vardır. Bunları "okulda öğrendim, unuttum" diye geçme: sigorta seçmek, kablo kesiti belirlemek, bir arızanın nedenini anlamak, müşteriye faturasını açıklamak hep bu temele dayanır. Bu bölümde formülleri sahadaki karşılıklarıyla ve hazır sayılarla anlatıyoruz.' },
        { h: 'Su borusu benzetmesi' },
        { p: '**Gerilim** (U, volt) suyun basıncına, **akım** (I, amper) borudan geçen suyun debisine, **direnç** (R, ohm) borunun daralmasına benzer. Basınç yoksa su akmaz; boru ne kadar darsa aynı basınçta o kadar az su akar. Prizde 230 V "basınç" her zaman hazır bekler; bir cihaz takıp devreyi kapattığında akım, cihazın direncine göre akar.' },
        { table: { head: ['Büyüklük', 'Sembol', 'Birim', 'Sahada nerede karşına çıkar'], rows: [
          ['Gerilim', 'U (ya da V)', 'volt (V)', 'Priz 230 V, üç faz 400 V, kumanda 24 V, akü 12 V'],
          ['Akım', 'I', 'amper (A)', 'Sigorta değeri (16 A), kablonun taşıyabileceği akım, pens ampermetre'],
          ['Direnç', 'R', 'ohm (Ω)', 'Rezistans, kablo direnci, yalıtım direnci (MΩ), topraklama direnci'],
          ['Güç', 'P', 'watt (W), kilowatt (kW)', 'Cihaz etiketi, motor gücü, ısıtıcı'],
          ['Enerji', 'W (ya da E)', 'kilowattsaat (kWh)', 'Sayaç, fatura'],
          ['Frekans', 'f', 'hertz (Hz)', 'Şebeke 50 Hz'],
        ] } },
        { formula: 'U = I · R      I = U / R      R = U / I', where: 'U: gerilim (V), I: akım (A), R: direnç (Ω). Üçgen kuralı: hangisini arıyorsan parmağınla kapat, kalan ikisi formülü verir.' },
        { p: 'Ohm yasası bir direnç üzerindeki gerilim ile içinden geçen akımın orantılı olduğunu söyler. Isıtıcılar, ütüler, kettle gibi **saf dirençli** yüklerde doğrudan kullanılır. Motor, LED sürücüsü, bilgisayar adaptörü gibi yüklerde ise ilişki daha karmaşıktır; orada güç ve güç katsayısı üzerinden hesap yaparız (ileride).' },
        { example: { title: 'Kettle: akım ve direnç', q: `Etiketinde ${K_P} W / ${U1} V yazan bir su ısıtıcısı ne kadar akım çeker, rezistansının direnci nedir?`, given: [`P = ${K_P} W`, `U = ${U1} V`, 'Saf dirençli yük (cos φ = 1)'], steps: [`Akım: I = P / U = ${K_P} / ${U1} ≈ **${fmt(K_I, 2)} A**.`, `Direnç: R = U / I = U² / P = ${U1}² / ${K_P} ≈ **${fmt(K_R, 1)} Ω**.`, `Kontrol: U = I · R = ${fmt(K_I, 2)} · ${fmt(K_R, 1)} ≈ ${fmt(K_I * K_R, 0)} V. ✔`], result: `≈ ${fmt(K_I, 1)} A ve ≈ ${fmt(K_R, 1)} Ω. Multimetreyle soğuk rezistansı ölçtüğünde bu değere yakın (soğukta biraz daha düşük) bir değer görmelisin; sonsuz görüyorsan rezistans kopuktur.` } },
        { h: 'Seri ve paralel' },
        { list: ['**Seri bağlantıda** akım her elemandan aynıdır, gerilimler toplanır: R = R1 + R2 + … Bir anahtar lambaya seridir; kablonun direnci de yüke seridir (gerilim düşümü buradan gelir).', '**Paralel bağlantıda** her elemana aynı gerilim gelir, akımlar toplanır: 1/R = 1/R1 + 1/R2 + … Evdeki tüm prizler ve lambalar şebekeye paraleldir; bu yüzden cihaz ekledikçe linye akımı artar.', `Sigortanın gördüğü akım, o linyedeki **tüm paralel yüklerin akımlarının toplamıdır**. Kettle (${fmt(K_I, 1)} A) ile ütü (${fmt(2200 / U1, 1)} A) aynı linyede birlikte ${fmt(TWO_I, 1)} A eder. 16 A\'lık sigorta bu kadar küçük bir aşımda **hemen atmaz**, bir saatten uzun süre dayanabilir; o sürede kablo ve priz ısınır.`] },
        { example: { title: 'Yanlışlıkla seri bağlanan iki lamba', q: `Çırak, ${S_P[0]} W ve ${S_P[1]} W\'lık iki akkor lambayı buatta paralel yerine **seri** bağlamış. Lambaların dirençlerini sabit kabul edersek hangisi daha parlak yanar?`, given: [`U = ${U1} V`, `P₁ = ${S_P[0]} W, P₂ = ${S_P[1]} W (230 V\'ta)`], steps: [`Dirençler: R = U² / P → R₁ = ${fmt(S_R[0], 0)} Ω, R₂ = ${fmt(S_R[1], 0)} Ω.`, `Seri akım: I = 230 / (${fmt(S_R[0], 0)} + ${fmt(S_R[1], 0)}) = **${fmt(S_I, 3)} A**.`, `Gerilim paylaşımı: U₁ = ${fmt(S_U[0], 0)} V, U₂ = ${fmt(S_U[1], 0)} V. İkisi de 230 V görmez.`, `Güçler: P = I² · R → ${fmt(S_PW[0], 1)} W ve ${fmt(S_PW[1], 1)} W.`], result: `İkisi de sönük yanar; **düşük güçlü** ${S_P[0]} W lamba daha parlaktır, çünkü direnci büyüktür. Sahada "iki lamba da kısık" görürsen aklına seri bağlantı gelsin.` } },
        { box: 'tip', title: 'Kafadan hesap', text: '230 V\'ta her 1 kW yaklaşık 4,3 A eder (saf dirençli yükte). 2 kW ≈ 8,7 A, 3,5 kW ≈ 15 A. Üç fazda 400 V\'ta her 1 kW yaklaşık 1,44 A (cos φ = 1) eder. Bu iki sayıyı ezberle; sahada hesap makinesine gerek kalmadan sigorta ve kablo kararlarını kontrol edersin.' },
        { box: 'mistake', text: 'Akım ile gerilimi karıştırmak: "Bu kablo 230 volt taşır" demek. Kablo gerilime göre (yalıtım sınıfı, ör. 450/750 V) ve akıma göre (kesit) ayrı ayrı seçilir. Gerilim yalıtımı, akım kesiti belirler.' },
      ],
    },
    // ---------------------------------------------------------------- 2
    {
      id: 'guc-enerji',
      title: 'Güç ve enerji: W ile kWh',
      blocks: [
        { p: '**Güç**, birim zamanda yapılan iştir: bir cihazın o an ne kadar "hızlı" enerji harcadığını gösterir. **Enerji** ise gücün zamanla çarpımıdır: ne kadar süre o güçte çalıştığını da hesaba katar. Sayaç enerjiyi ölçer; fatura enerjiye göre gelir. Sigorta ve kablo ise güce (dolayısıyla akıma) göre seçilir.' },
        { formula: 'P = U · I  (saf dirençli yükte)      P = I² · R      P = U² / R', where: 'P: güç (W). I²·R kablolarda ve bağlantılarda ısıya dönüşen kaybı hesaplamak için en kullanışlı biçimdir.' },
        { formula: 'W = P · t', where: 'W: enerji (kWh), P: güç (kW), t: süre (saat). 1 kWh = 1000 W gücün 1 saat çalışmasıdır = 3,6 MJ.' },
        { example: { title: 'Kısa süreli yüksek güç', q: `${E_P} W\'lık kettle her gün ${E_MIN} dakika çalışıyor. Günlük ve 30 günlük enerji tüketimi nedir? Birim fiyat F (TL/kWh) ise maliyet ne olur?`, given: [`P = ${E_P} W = ${fmt(E_P / 1000, 1)} kW`, `t = ${E_MIN} dk = ${fmt(E_MIN / 60, 2)} h`, 'F: faturadaki vergiler dahil birim fiyat'], steps: [`Günlük enerji: W = P · t = ${fmt(E_P / 1000, 1)} · ${fmt(E_MIN / 60, 2)} = **${fmt(E_KWH, 2)} kWh**.`, `30 günde: ${fmt(E_KWH, 2)} · 30 = **${fmt(E_KWH * 30, 1)} kWh**.`, `Maliyet = ${fmt(E_KWH * 30, 1)} · F. Örneğin faturanda birim fiyat F ise aylık maliyet ${fmt(E_KWH * 30, 1)} × F TL olur.`], result: `Günde ${fmt(E_KWH, 2)} kWh, ayda ${fmt(E_KWH * 30, 1)} kWh. Yüksek güç her zaman yüksek tüketim demek değildir; süre de önemlidir.` } },
        { p: 'Bu örnek, müşterilerin sık sorduğu bir soruya cevap verir: "Kettle 2000 W, buzdolabı 150 W; faturayı kettle mi şişiriyor?" Kettle güçlüdür ama kısa çalışır; buzdolabı düşük güçlüdür ama günün önemli bir kısmında çalışır. Buzdolabının kompresörü günde toplam 8 saat çalışsa 0,15 × 8 = 1,2 kWh harcar: kettle\'ın iki katından fazla. Enerji tasarrufunu konuşurken her zaman **güç × süre** düşün.' },
        { h: 'Etiket okuma' },
        { list: ['**W ya da kW:** Elektriksel giriş gücü (ısıtıcı, kettle). Motorlarda ise etiketteki kW genellikle **mil gücüdür** (mekanik çıkış); elektriksel giriş gücü verim kadar daha büyüktür.', '**VA:** Görünür güç; UPS, trafo, adaptör etiketlerinde görülür. W ile aynı şey değildir (güç katsayısı bölümüne bak).', '**A:** Bazı cihazlar doğrudan akımını yazar (klima, motor). Bu değer sigorta ve kablo seçimi için en doğrudan bilgidir.', '**BTU/h:** Klimalarda soğutma kapasitesidir, elektriksel güç değildir. 12 000 BTU/h yaklaşık 3,5 kW soğutma eder; elektrik tüketimi bunun yaklaşık üçte biri ile dörtte biri kadardır (verimliliğe göre).', '**Enerji etiketi:** Yıllık kWh tüketim tahmini verir; standart kullanım varsayımına göredir.'] },
        { h: 'Etiketten karara: bu cihaz nereye bağlanır?' },
        { p: 'Etikette W yazıyorsa 230\'a böl, akımı bul; A yazıyorsa hesap yapma, onu kullan. Sonra şu tabloya bak. "Sürekli yük" bir saatten uzun, tam güçte çalışan yüktür (termosifon, ısıtıcı, araç şarjı).' },
        { table: { head: ['Tek fazda akım', 'Örnek', 'Nasıl bağlanır'], rows: [
          ['6 A\'e kadar (~1,4 kW)', 'TV, bilgisayar, buzdolabı', 'Genel priz linyesi'],
          ['6–10 A (~1,4–2,3 kW)', 'Kettle, ütü, çamaşır ve bulaşık makinesi', 'Priz; sürekli çalışan ve suyu ısıtan cihaza kendi linyesi'],
          ['10–16 A (~2,3–3,7 kW)', 'Termosifon, ankastre fırın, büyük klima', 'Kendi linyesi, en az 2,5 mm²; kesiti uzunluğa ve döşemeye göre hesapla. Çoklu prizle **asla**'],
          ['16–32 A (~3,7–7,4 kW)', 'Tek fazlı ocak, 7,4 kW araç şarjı', 'Fişsiz sabit bağlantı, kendi linyesi ve kendi RCD\'si; abone gücünü sor'],
          ['32 A üstü', '11 kW ve üstü şarj, büyük ısı pompası', 'Üç fazlı besleme ve proje; önce dağıtım şirketine güç artırımı sorulur'],
        ] } },
        { checklist: { id: 'temel-yeni-cihaz', title: 'Yeni ve güçlü bir cihaz bağlamadan önce', items: [
          'Etiketteki W ya da A değeri okundu, akım hesaplandı',
          'Tek faz mı üç faz mı, klemens şemasına bakıldı',
          'O linyede aynı anda çalışabilecek diğer yükler toplandı',
          'Sigorta değeri kablo kesitine uygun (sigorta büyütülmeyecek)',
          'Kablo kesiti ve uzunluğu ölçüldü, gerilim düşümü hesaplandı',
          'Prizde PE bağlı ve sürekliliği ölçüldü',
          'Devrede 30 mA RCD var; cihazın istediği tip (A, F, B) uygun',
          'Dairenin toplam gücü abone gücünü aşmıyor',
        ] } },
        { box: 'note', title: 'Kalkış (ilk çalışma) akımı', text: 'Motorlar, kompresörler ve bazı LED sürücüleri çalışmaya başlarken anma akımının birkaç katı akım çeker (motorlarda doğrudan yol vermede 5–8 kat). Bu kısa süreli akım sigorta eğrisi seçiminde önemlidir; sürekli akım hesabını değiştirmez (bkz. **Sigortalar, kaçak akım ve aşırı gerilim**).' },
        { box: 'mistake', text: 'Bir linyedeki cihazların etiket güçlerini toplayıp "toplam 9 kW, linye yetmez" demek. Tüm cihazlar aynı anda tam güçte çalışmaz; tesisat hesabında **eş zamanlılık katsayısı** kullanılır. Ama tek bir linyede aynı anda çalışabilecek yükleri (ör. mutfakta fırın + bulaşık makinesi + kettle) gerçekçi biçimde düşün.' },
      ],
    },
    // ---------------------------------------------------------------- 3
    {
      id: 'ac',
      title: 'Alternatif akım: 50 Hz, tepe ve etkin değer',
      blocks: [
        { p: 'Şebekedeki gerilim sabit değildir; saniyede 50 kez yön değiştiren bir sinüs dalgasıdır. Bir tam dalga (periyot) **20 ms** sürer: 10 ms artı, 10 ms eksi. Lambanın titrememesinin nedeni bu değişimin göze göre çok hızlı olmasıdır (eski floresanlarda ve kötü LED sürücülerinde bu titreşim bazen görülür).' },
        { fig: figSine, caption: `Şebeke gerilimi: tepe değeri ≈ ${fmt(UP, 0)} V, etkin (RMS) değeri ${U1} V, periyot 20 ms (50 Hz). Tepeden tepeye ≈ ${fmt(UPP, 0)} V.` },
        { h: 'Etkin (RMS) değer nedir?' },
        { p: 'Bir dirençte, aynı ısıyı üreten doğru gerilime **etkin değer** denir. 230 V AC bir ısıtıcıyı, 230 V DC ile aynı sıcaklıkta tutar. Ölçü aletleri ve cihaz etiketleri her zaman etkin değeri yazar. Ama yalıtım ve elemanlar **tepe değerine** dayanmak zorundadır: 230 V\'luk bir hatta kondansatör, diyot ya da kablo yalıtımı her periyotta iki kez ≈ 325 V görür.' },
        { formula: `U<sub>tepe</sub> = √2 · U<sub>etkin</sub> = 1,414 · ${U1} ≈ ${fmt(UP, 1)} V`, where: 'Bu ilişki yalnız saf sinüs için geçerlidir. Bozuk dalga biçimlerinde tepe ile etkin değer arasındaki oran farklıdır (True RMS ölçerin önemi buradan gelir).' },
        { example: { title: 'Tepe değer ve elemanların gerilim dayanımı', q: `Bir köprü doğrultucunun çıkışındaki filtre kondansatörü ${U1} V şebekede hangi gerilime şarj olur? 250 V\'luk bir kondansatör uygun mudur?`, given: [`U<sub>etkin</sub> = ${U1} V`, 'Saf sinüs kabulü'], steps: [`Doğrultulmuş ve filtrelenmiş gerilim tepe değere yakın olur: U ≈ √2 · ${U1} ≈ ${fmt(UP, 0)} V.`, `Şebekede ±%10 değişim olabileceği için üst sınır ≈ ${fmt(UP * 1.1, 0)} V.`, `250 V\'luk kondansatör yetersizdir; 400 V ya da 450 V\'luk seçilir.`], result: `≈ ${fmt(UP, 0)} V (üst sınır ≈ ${fmt(UP * 1.1, 0)} V); 400 V ya da 450 V\'luk kondansatör gerekir.` } },
        { h: 'Gerilim değişirse güç ne olur?' },
        { p: `Dirençli bir ısıtıcının gücü gerilimin **karesiyle** değişir: P = P<sub>n</sub> · (U / U<sub>n</sub>)². Gerilim %10 düşünce güç %10 değil, yaklaşık %${fmt((1 - PV(U1 * 0.9)) * 100, 0)} düşer: "termosifon suyu geç ısıtıyor" şikâyetinin sebebi bazen gerilimdir. Motor ve elektronik yükler ise gerilim düşünce tersine **daha çok akım** çeker; klima kompresörünün düşük gerilimde ısınması bundandır.` },
        { fig: figPU, caption: `Dirençli yükün gücü, uç geriliminin karesiyle değişir. ±%10 sınırlarında güç %${fmt(PV(U1 * 0.9) * 100, 0)} ile %${fmt(PV(U1 * 1.1) * 100, 0)} arasında oynar.` },
        { table: { head: ['Prizde ölçtüğün', 'Isıtıcının gücü', '2000 W cihazda', 'Ne anlama gelir', 'Ne yaparsın'], rows: voltRows } },
        { h: 'Frekansın sahadaki anlamı' },
        { list: ['**Motor devri:** Asenkron motorların devri frekansa bağlıdır (50 Hz\'de 2 kutuplu motor ≈ 3000 dev/dk senkron hız, yük altında biraz daha az).', '**Jeneratör:** Jeneratörün frekansı devrine bağlıdır; düşük devirde frekans düşer, bazı cihazlar arızalanabilir. Jeneratör çıkışını multimetrenin Hz kademesiyle kontrol et.', '**Trafolar ve bobinler:** 60 Hz için tasarlanmış cihaz 50 Hz\'de aşırı ısınabilir; ithal cihazlarda etiketi kontrol et.', '**Deri etkisi:** 50 Hz\'de alçak gerilim kablolarında önemsizdir; çok büyük kesitlerde ve yüksek frekanslı harmoniklerde etkisi artar.'] },
        { box: 'warn', text: 'Kondansatörler enerji kesildikten sonra da tepe gerilime yakın şarjlı kalabilir: frekans çeviriciler, kompanzasyon panoları, inverterler, büyük adaptörler. Üreticinin verdiği bekleme süresine uy ve ölçerek deşarjı doğrula.' },
      ],
    },
    // ---------------------------------------------------------------- 4
    {
      id: 'iletkenler',
      title: 'Faz, nötr ve koruma iletkeni',
      blocks: [
        { p: 'Bir konut prizine üç iletken gelir: **faz** (L, kahverengi), **nötr** (N, mavi) ve **koruma iletkeni** (PE, yeşil-sarı). Üç fazlı tesisatta fazlar L1 kahverengi, L2 siyah, L3 gri renklidir (TS HD 308). Her birinin görevi farklıdır ve birbirinin yerine kullanılmaz.' },
        { table: { head: ['İletken', 'Renk', 'Görevi', 'Tehlike'], rows: [
          ['Faz (L, L1/L2/L3)', 'Kahverengi / siyah / gri', 'Gerilimi getirir; toprağa göre 230 V', 'Doğrudan çarpar'],
          ['Nötr (N)', 'Mavi', 'Akımın dönüş yolu; trafonun yıldız noktasına bağlıdır', 'Yük altındayken ve koptuğunda tehlikeli gerilim taşıyabilir'],
          ['Koruma (PE)', 'Yeşil-sarı', 'Normalde akım taşımaz; arızada gövdeden arıza akımını götürür', 'Kopuksa koruma yoktur; arızada gövde gerilimli kalır'],
          ['PEN (TN-C kısmında)', 'Yeşil-sarı + uçlarında mavi işaret', 'Hem nötr hem koruma görevi (yalnız belirli koşullarda, büyük kesitte)', 'Koparsa tüm gövdeler gerilimlenebilir'],
        ] } },
        { h: 'Nötr neden tehlikelidir?' },
        { p: 'Çıraklara bazen "nötr boştur, çarpmaz" diye öğretilir. Bu yanlıştır ve tehlikelidir. Nötr, yük akımının **dönüş yolu**dur: faz ne kadar akım götürüyorsa (tek fazlı devrede) nötr de o kadar geri getirir. Sağlam bir tesisatta nötrün toprağa göre gerilimi birkaç volttur, çünkü yıldız noktasında topraklanmıştır. Ama:' },
        { list: ['**Yük altında nötrü sökersen:** Açılan nötr ucu, yük üzerinden faza bağlıdır; ucun toprağa göre gerilimi faz gerilimine çıkar. Çalışan bir devrenin nötrünü ayırırken çarpılan ustalar bu yüzden çarpılır.', '**Ortak nötr:** Bir nötr birden fazla linyeye hizmet ediyorsa, bir linyenin sigortasını kapatmak nötrdeki akımı kesmez.', '**Nötr kopması (üç fazlı beslemede):** Ana nötr koparsa tek fazlı yükler fazlar arasında seri kalır; az yüklü fazdaki cihazlar 230 V yerine 300–400 V görebilir ve yanar. Bu, toplu cihaz arızasının klasik nedenidir (bkz. **Arıza bulma ve onarım**).', '**Ters bağlantı:** Faz ile nötr yer değiştirmişse anahtar nötrü keser; lamba sönük olsa da duy fazda kalır.'] },
        { p: 'Son maddeyi kendin gör. Aşağıdaki şemada anahtara bas, lamba sönsün; sonra multimetreyle önce L-N, sonra duy ile PE arasını ölç. Ardından doğru bağlantıya geçip aynı ölçümü tekrarla.' },
        { live: 'anahtar-notrde' },
        { box: 'warn', text: 'Nötrü her zaman faz gibi canlı kabul et. Gerilim yokluğunu N-PE arasında da ölç. Tek kutuplu sigortalarda nötr açılmaz; gerekiyorsa iki kutuplu ayırıcı kullan.' },
        { h: 'Koruma iletkeni (PE)' },
        { p: 'PE, normal çalışmada akım taşımaz. Görevi, bir cihazın metal gövdesine faz kaçarsa bu arıza akımına **düşük dirençli bir yol** sağlamaktır. Böylece arıza akımı büyük olur, sigorta ya da RCD hemen açar ve gövde uzun süre gerilimli kalmaz. PE iletkeni hiçbir zaman sigortadan, anahtardan ya da RCD kontağından geçmez; hiçbir koşulda kesilmez.' },
        { box: 'mistake', text: 'PE iletkenini nötr olarak kullanmak ya da nötr ile PE\'yi priz içinde birleştirmek ("sıfırlama"). PE üzerinden normal yük akımı geçer, RCD sürekli atar ya da (RCD yoksa) tüm gövdeler nötrdeki gerilim düşümü kadar gerilimlenir; nötr koptuğunda doğrudan faz gerilimine çıkar. **Yapma.**' },
        { box: 'tip', text: 'Bir binada ilk kez çalışıyorsan, panoda N ve PE baralarının ayrı olup olmadığına ve ana girişte nerede ayrıldıklarına (TN-C-S) bak. Bu sana tesisatın sistemini ve RCD\'nin doğru çalışıp çalışamayacağını söyler (bkz. **Topraklama ve eşpotansiyel**).' },
      ],
    },
    // ---------------------------------------------------------------- 5
    {
      id: 'sebeke',
      title: 'Şebeke: trafo, 400/230 V ve üç faz',
      blocks: [
        { p: 'Mahallendeki dağıtım trafosu orta gerilimi (genellikle 34,5 kV ya da benzeri) alçak gerilime indirir. Trafonun alçak gerilim sargıları **yıldız** bağlıdır: üç sargının birer ucu birleştirilir (yıldız noktası), bu nokta topraklanır ve nötr buradan çıkar. Diğer üç uç L1, L2, L3 fazlarıdır.' },
        { fig: figGrid(), caption: `Dağıtım trafosunun yıldız bağlı alçak gerilim sargısı. Her faz ile nötr arası ${U1} V, iki faz arası ${U3} V. Tek fazlı yükler bir faz ile nötre, üç fazlı yükler üç faza bağlanır. Yıldız noktası trafo yanında topraklanır.` },
        { h: 'Neden 120°?' },
        { p: 'Trafodaki (ve onu besleyen santraldeki) üç sargı, birbirinden 120° kaydırılmış biçimde yerleştirilmiştir. Bu yüzden üç fazın gerilimleri aynı büyüklükte ama zamanda birbirinden üçte bir periyot (20 ms / 3 ≈ 6,67 ms) kaydırılmıştır.' },
        { fig: figThree, caption: 'Üç fazın faz-nötr gerilimleri: aynı tepe değer (≈325 V), aralarında 120° (≈6,67 ms) kayma. Herhangi bir anda üçünün toplamı sıfırdır; dengeli yükte nötrden akım geçmemesinin nedeni budur.' },
        { h: 'Faz-faz ve faz-nötr gerilimi' },
        { p: 'İki fazın gerilimi aynı anda tepe yapmadığı için, aralarındaki fark 2 × 230 = 460 V değil, **√3 × 230 ≈ 400 V**\'tur. Bu √3 katsayısı üç fazlı hesapların her yerinde karşına çıkar.' },
        { formula: `U<sub>faz-faz</sub> = √3 · U<sub>faz-nötr</sub> = 1,732 · ${U1} ≈ ${fmt(U3_CALC, 0)} V`, where: 'Eski şebekelerde 220/380 V kullanılırdı; bugünkü standart 230/400 V\'tur. Şebeke gerilimi belirli bir tolerans aralığında (genellikle ±%10) değişebilir.' },
        { list: ['**Tek fazlı abone:** Binaya bir faz, nötr ve PE gelir; konutların çoğu böyledir.', '**Üç fazlı abone:** Üç faz, nötr ve PE gelir; elektrikli ocak, ısı pompası, büyük klima, atölye makineleri, elektrikli araç şarjı için tercih edilir.', '**Faz dengeleme:** Üç fazlı bir binada tek fazlı linyeler fazlara dengeli dağıtılır, böylece nötr akımı ve gerilim dengesizliği azalır (bkz. **Dağıtım panosu**).', '**400 V tehlikesi:** Üç fazlı panoda iki faza birden dokunmak 400 V demektir; vücut akımı 230 V\'a göre yaklaşık 1,7 kat büyüktür.'] },
        { example: { title: 'Üç fazlı şarj ünitesi', q: `${fmt(EV_P / 1000, 0)} kW\'lık üç fazlı bir araç şarj ünitesi (cos φ ≈ 1) her fazdan ne kadar akım çeker? Aynı gücü tek fazdan çekseydi akım ne olurdu?`, given: [`P = ${EV_P} W`, `U = ${U3} V (faz-faz)`, 'cos φ ≈ 1'], steps: [`Üç fazda: I = P / (√3 · U · cos φ) = ${EV_P} / (1,732 · ${U3} · 1) ≈ **${fmt(EV_I, 1)} A** (her fazda).`, `Tek fazda: I = ${EV_P} / ${U1} ≈ **${fmt(EV_P / U1, 1)} A**.`, `Tek fazlı 48 A çok kalın kablo ve büyük sigorta ister; bina bağlantısı da genellikle buna izin vermez. Bu yüzden 11 kW şarj üç fazlı yapılır.`], result: `Üç fazda her fazda ≈ ${fmt(EV_I, 0)} A; tek fazda ≈ ${fmt(EV_P / U1, 0)} A gerekirdi.` } },
        { box: 'note', title: 'Yıldız ve üçgen', text: 'Üç fazlı yükler iki şekilde bağlanabilir: yıldız (her sargı faz ile yıldız noktası arasında, 230 V görür) ve üçgen (her sargı iki faz arasında, 400 V görür). Motor etiketindeki "230/400 V Δ/Y" ifadesinin anlamı ve klemens kutusundaki köprüler **Üç faz, motorlar ve kumanda** bölümünde.' },
      ],
    },
    // ---------------------------------------------------------------- 6
    {
      id: 'guc-katsayisi',
      title: 'Aktif, reaktif, görünür güç ve akım hesabı',
      blocks: [
        { p: 'Kettle gibi saf dirençli bir yükte akım ve gerilim aynı anda tepe yapar; P = U · I doğrudur. Motorlar, trafolar, balastlar ve bobinli cihazlar ise çalışmak için bir **manyetik alan** kurar. Bu alanı kurmak için şebekeden çekilen ve her yarım periyotta şebekeye geri verilen enerji **reaktif güçtür**: iş yapmaz ama kablolardan akım olarak geçer. Sonuç olarak akım, gerilimden bir açı (φ) kadar geride kalır.' },
        { fig: figTriangle(), caption: 'Güç üçgeni. Aktif güç P (W) gerçekten işe dönüşen güçtür ve sayaçta kWh olarak ölçülür. Reaktif güç Q (var) manyetik alan için gidip gelen güçtür. Görünür güç S (VA) = U · I, kablonun ve trafonun taşıdığı toplamdır. cos φ = P / S güç katsayısıdır.' },
        { formula: 'S = U · I      P = S · cos φ      Q = S · sin φ      S² = P² + Q²', where: 'S: görünür güç (VA), P: aktif güç (W), Q: reaktif güç (var), cos φ: güç katsayısı (0 ile 1 arası).' },
        { h: 'Akım hesabının iki formülü' },
        { formula: 'Tek faz:  I = P / (U · cos φ)        U = 230 V', where: 'P: cihazın elektriksel aktif gücü (W).' },
        { formula: 'Üç faz:  I = P / (√3 · U · cos φ)        U = 400 V (faz-faz)', where: 'Dengeli üç fazlı yükte her fazdaki akım. Motorlarda P = mil gücü / verim.' },
        { example: { title: 'Klimanın çektiği akım', q: `${AC_P} W elektrik gücünde, cos φ = ${fmt(AC_PF, 2)} olan bir klima ${U1} V\'ta ne kadar akım çeker? Görünür ve reaktif güç nedir?`, given: [`P = ${AC_P} W`, `cos φ = ${fmt(AC_PF, 2)}`, `U = ${U1} V`], steps: [`I = P / (U · cos φ) = ${AC_P} / (${U1} · ${fmt(AC_PF, 2)}) ≈ **${fmt(AC_I, 2)} A**.`, `Görünür güç: S = P / cos φ = ${AC_P} / ${fmt(AC_PF, 2)} ≈ ${fmt(AC_S, 0)} VA.`, `Reaktif güç: Q = √(S² − P²) = √(${fmt(AC_S, 0)}² − ${AC_P}²) ≈ ${fmt(AC_Q, 0)} var.`, `cos φ = 1 kabul etseydin I = ${fmt(AC_P / U1, 2)} A bulurdun; yaklaşık %${fmt((1 / AC_PF - 1) * 100, 0)} eksik hesap.`], result: `≈ ${fmt(AC_I, 1)} A; S ≈ ${fmt(AC_S, 0)} VA, Q ≈ ${fmt(AC_Q, 0)} var.` } },
        { calc: { title: 'Güçten akım (tek / üç faz)', inputs: [
          { k: 'p', label: 'Aktif güç', v: 3000, unit: 'W' },
          { k: 'pf', label: 'Güç katsayısı (cos φ)', v: 1, unit: '' },
          { k: 'faz', label: 'Sistem', v: 1, options: [[1, 'Tek faz 230 V'], [3, 'Üç faz 400 V']] },
        ], out: (v) => {
          const p = Number(v.p);
          const pf = Number(v.pf);
          const ph = Number(v.faz) === 3 ? 3 : 1;
          if (!Number.isFinite(p) || p <= 0) return 'Gücü pozitif bir sayı olarak gir (W).';
          if (!Number.isFinite(pf) || pf <= 0 || pf > 1) return 'Güç katsayısı 0 ile 1 arasında olmalı (ör. ısıtıcı 1, motor 0,8–0,9).';
          const i = ph === 3 ? p / (SQ3 * U3 * pf) : p / (U1 * pf);
          const s = p / pf;
          const q = Math.sqrt(Math.max(0, s * s - p * p));
          return `**Akım: ${fmt(i, 2)} A**${ph === 3 ? ' (her fazda)' : ''}\nGörünür güç: ${fmt(s, 0)} VA · Reaktif güç: ${fmt(q, 0)} var\nFormül: ${ph === 3 ? `I = ${fmt(p, 0)} / (1,732 · 400 · ${fmt(pf, 2)})` : `I = ${fmt(p, 0)} / (230 · ${fmt(pf, 2)})`}\nSigorta ve kesit seçimini bu akıma, döşeme koşullarına ve eş zamanlılığa göre yap (bkz. **Kablolar ve kesit seçimi**).`;
        } } },
        { h: 'Yaygın cihazların akımları' },
        { p: 'Aşağıdaki tablo, tipik güç ve güç katsayısı değerleriyle **hesaplanmış** akımları verir. Gerçek değerler modelden modele değişir; kesin değer için cihaz etiketine bak. Tablo, "bu cihaz bu linyeye takılır mı?" sorusuna hızlı bir cevap içindir.' },
        { table: { head: ['Cihaz', 'Güç (tipik)', 'cos φ (tipik)', 'Besleme', 'Akım (hesap)'], rows: devRows } },
        { h: 'Düşük güç katsayısı neden sorun?' },
        { list: ['Aynı aktif güç için daha fazla akım çekilir: kablolar ve trafo daha çok ısınır, gerilim düşümü artar.', 'Ticari ve sanayi abonelerinde belirli sınırları aşan reaktif tüketim ayrıca faturalanabilir; bu nedenle **kompanzasyon** (kondansatör grupları) kurulur. Yaygın sınırlar: kurulu gücü 50 kVA ve üstünde endüktif %20, kapasitif %15; 50 kVA altında endüktif %33, kapasitif %20 (aktif enerjiye oranla). Tek fazlı ve küçük güçlü aboneler kapsam dışıdır; kesin sınır için güncel tarifeye bak.', 'Konut abonelerinde reaktif enerji genellikle ayrı faturalanmaz; ama çok sayıda LED ve elektronik yük harmonik ve güç katsayısı sorunlarını büyütür.'] },
        { box: 'mistake', text: 'Motor etiketindeki kW\'ı doğrudan formüle koymak. Etiket gücü mil gücüdür; elektriksel giriş gücü P = P<sub>mil</sub> / η (verim). 4 kW, %87 verimli bir motorun girişi ≈ 4,6 kW\'tır. Ayrıca motor etiketinde akım zaten yazar: hesap yerine etiket akımını kullan, hesabı kontrol için yap.' },
      ],
    },
    // ---------------------------------------------------------------- 7
    {
      id: 'dengesizlik',
      title: 'Dengesiz yük, nötr akımı ve harmonikler',
      blocks: [
        { p: 'Üç fazlı bir sistemde üç fazın akımları eşit ve aralarında 120° varsa, nötrde toplamları sıfırdır: nötr akım taşımaz. Ama gerçek binalarda yükler fazlara hiçbir zaman tam eşit dağılmaz: bir dairede fırın açıktır, diğerinde değildir. Bu **dengesiz yük** durumunda nötrden, fazların vektörel toplamı kadar akım geçer.' },
        { formula: 'I<sub>N</sub> = √(I<sub>1</sub>² + I<sub>2</sub>² + I<sub>3</sub>² − I<sub>1</sub>·I<sub>2</sub> − I<sub>2</sub>·I<sub>3</sub> − I<sub>3</sub>·I<sub>1</sub>)', where: 'Fazlarda yalnız saf dirençli (cos φ = 1) ve sinüs akımlı yükler olduğu varsayımıyla. Eşit akımlarda I<sub>N</sub> = 0, yalnız bir faz yüklüyse I<sub>N</sub> = o fazın akımı.' },
        { example: { title: 'Dengesiz yükte nötr akımı', q: `Üç fazlı bir binada fazların akımları L1 = ${IA} A, L2 = ${IB} A, L3 = ${IC} A (hepsi dirençli yük). Nötr akımı nedir?`, given: [`I₁ = ${IA} A`, `I₂ = ${IB} A`, `I₃ = ${IC} A`], steps: [`Kareler toplamı: ${IA}² + ${IB}² + ${IC}² = ${IA ** 2 + IB ** 2 + IC ** 2}.`, `Çarpımlar toplamı: ${IA}·${IB} + ${IB}·${IC} + ${IC}·${IA} = ${IA * IB + IB * IC + IC * IA}.`, `I<sub>N</sub> = √(${IA ** 2 + IB ** 2 + IC ** 2} − ${IA * IB + IB * IC + IC * IA}) = √${IA ** 2 + IB ** 2 + IC ** 2 - (IA * IB + IB * IC + IC * IA)} ≈ **${fmt(IN, 1)} A**.`, `Basit toplam (${IA + IB + IC} A) ya da fark ile karıştırma: nötr akımı vektörel toplamdır.`], result: `I<sub>N</sub> ≈ ${fmt(IN, 1)} A. Fazları dengelemek (ör. bir linyeyi L1\'den L3\'e almak) nötr akımını azaltır.` } },
        { h: 'Nötr kopması ve gerilim kayması' },
        { p: 'Dengesiz yüklü üç fazlı sistemde ana nötr koparsa, yıldız noktası artık trafonun nötrüne bağlı değildir ve yüklere göre "kayar". Az yüklü fazdaki cihazlar yüksek, çok yüklü fazdakiler düşük gerilim görür. Belirtileri: bir dairede lambalar aşırı parlak, diğerinde sönük; cihazlar toplu olarak yanar. Bu yüzden ana nötr bağlantıları sıkı ve kesiti yeterli olmalı, nötr hattına sigorta konmaz (bkz. **Arıza bulma ve onarım**).' },
        { h: 'Harmonikler: sinüs olmayan akımlar' },
        { p: 'LED sürücüleri, bilgisayar ve TV adaptörleri, inverterli klimalar, frekans çeviriciler ve güneş inverterleri şebekeden sinüs biçiminde değil, **darbeler hâlinde** akım çeker. Bu bozuk akım, temel 50 Hz\'in yanında 150 Hz (3. harmonik), 250 Hz (5.), 350 Hz (7.) gibi bileşenler içerir.' },
        { list: ['**3. harmonik ve nötr:** Üç fazın 3. harmonik akımları aynı fazdadır; nötrde birbirini götürmez, **toplanır**. Fazlar dengeli olsa bile, yoğun elektronik yüklü binalarda (ofis, veri odası, LED aydınlatmalı mağaza) nötr akımı faz akımını geçebilir; teorik olarak faz akımının yaklaşık 1,7 katına kadar çıkabilir. Bu tesislerde nötr kesiti azaltılmaz, gerekirse büyütülür.', '**Isınma:** Harmonikler trafo, kablo ve motorlarda ek ısınma yapar.', '**Ölçüm:** Harmonikli akım ancak True RMS ölçerle doğru ölçülür.', '**RCD ve kaçak:** Elektronik cihazların filtreleri yüksek frekanslı kaçak akımlar üretir; bazı RCD tipleri (A, F, B) bu tür akımlarda doğru çalışmak için tasarlanmıştır (bkz. **Sigortalar, kaçak akım ve aşırı gerilim**).', '**Çözümler:** Faz dengeleme, kaliteli (güç katsayısı düzeltmeli) sürücüler, harmonik filtreler, yeterli nötr kesiti.'] },
        { box: 'tip', text: 'Bir ofis panosunda termal kamerayla nötr barası fazlardan daha sıcak görünüyorsa, pensle nötr akımını ölç. Faz akımları dengeli olduğu hâlde nötr akımı yüksekse sebep büyük olasılıkla harmoniklerdir.' },
      ],
    },
    // ---------------------------------------------------------------- 8
    {
      id: 'iletken-direnci',
      title: 'İletken direnci, sıcaklık ve ısınma',
      blocks: [
        { p: 'Kablolar ideal iletken değildir; her metrenin küçük bir direnci vardır. Bu direnç iki sonuç doğurur: **gerilim düşümü** (yükün gördüğü gerilim azalır) ve **ısı kaybı** (I²R; kablo ısınır). Kesit seçimi bu iki etkiyi sınırlamak içindir.' },
        { formula: `R = ρ · L / A        ρ<sub>bakır</sub> ≈ ${fmt(RHO, 4)} Ω·mm²/m (20 °C)`, where: 'R: iletken direnci (Ω), L: iletken uzunluğu (m), A: kesit (mm²). Tek fazlı bir devrede akım gidip döndüğü için L = 2 × hat uzunluğu alınır. Alüminyum için ρ ≈ 0,0286 Ω·mm²/m.' },
        { table: { head: ['Kesit', 'Direnç / km (20 °C)', 'Direnç / km (70 °C)', 'Gerilim düşümü: 20 m tek faz hat, 16 A'], rows: secRows } },
        { example: { title: 'Linyede gerilim düşümü ve kayıp', q: `${L_LEN} m uzunluğunda, ${fmt(L_A, 1)} mm² bakır bir priz linyesinin sonunda ${L_I} A yük çalışıyor. Hattın direnci, gerilim düşümü ve kablodaki ısı kaybı nedir?`, given: [`L = ${L_LEN} m (tek yön)`, `A = ${fmt(L_A, 1)} mm²`, `I = ${L_I} A`, `ρ = ${fmt(RHO, 4)} Ω·mm²/m`], steps: [`Gidiş + dönüş uzunluğu: 2 × ${L_LEN} = ${2 * L_LEN} m.`, `R = ρ · L / A = ${fmt(RHO, 4)} · ${2 * L_LEN} / ${fmt(L_A, 1)} ≈ **${fmt(L_R, 3)} Ω**.`, `Gerilim düşümü: ΔU = I · R = ${L_I} · ${fmt(L_R, 3)} ≈ **${fmt(L_DU, 2)} V** (%${fmt(L_PCT, 2)}).`, `Kablodaki ısı: P = I² · R = ${L_I}² · ${fmt(L_R, 3)} ≈ **${fmt(L_LOSS, 0)} W**: kablo boyunca dağılmış küçük bir ısıtıcı gibi.`, `Sınırla karşılaştır: Elektrik İç Tesisleri Yönetmeliği priz ve aydınlatma devrelerinde yapı bağlantı kutusundan tüketiciye en çok **%${fmt(DU_YON, 1)}** (${fmt(DU_V, 2)} V) ister. ${fmt(L_DU, 2)} V bunu **aşar**. Bu yükü hattın sonunda sürekli çalıştıracaksan gereken kesit ≥ ${fmt(L_AMIN, 2)} mm², yani ${fmt(L_ASTD, 0)} mm²\'dir.`], result: `R ≈ ${fmt(L_R, 2)} Ω, ΔU ≈ ${fmt(L_DU, 1)} V (%${fmt(L_PCT, 1)}), kayıp ≈ ${fmt(L_LOSS, 0)} W. Sigorta açısından doğru olan kablo, gerilim düşümünden kalabilir: ikisi ayrı ayrı kontrol edilir (bkz. **Kablolar ve kesit seçimi**).` } },
        { h: 'Direnç sıcaklıkla artar' },
        { p: 'Metallerin direnci sıcaklıkla artar. Bakır için sıcaklık katsayısı yaklaşık α ≈ 0,00393 1/°C\'dir: her 10 °C artışta direnç yaklaşık %4 büyür. PVC yalıtımlı bir kablo tam yükte 70 °C\'ye kadar ısınabilir; o sıcaklıkta direnci 20 °C\'dekinden yaklaşık %20 fazladır. Çevrim empedansı ve gerilim düşümü hesaplarında bu fark dikkate alınır.' },
        { formula: `R<sub>T</sub> = R<sub>20</sub> · (1 + α · (T − 20))      ${T2} °C için katsayı ≈ ${fmt(T_FACT, 3)}`, where: 'α: bakır için ≈ 0,00393 1/°C. Rezistansların (ısıtıcı teli) ise sıcakken direnci soğuktakinden farklıdır; malzemesine göre değişir.' },
        { h: 'Gevşek bağlantı: küçük direnç, büyük tehlike' },
        { p: 'Bir klemensin temas direnci iyi sıkılmışken miliohm mertebesindedir. Gevşek, oksitlenmiş ya da yanlış malzemeyle yapılmış bir bağlantıda bu değer on kat, yüz kat artabilir. Isı I²·R ile arttığı için, sürekli yüksek akım taşıyan bağlantılarda (fırın, termosifon, klima, şarj ünitesi, pano girişleri) gevşeklik hızla tehlikeli bir sıcaklığa ulaşır. Sigorta bunu **algılamaz**: akım normaldir, ısınan yalnız bağlantıdır.' },
        { fig: figHeat(), caption: `${C_I} A akımda iyi bir bağlantı ≈ ${fmt(C_PG, 2)} W, gevşek bir bağlantı ≈ ${fmt(C_PB, 1)} W ısı üretir. Bu ısı birkaç santimetreküplük bir hacimde yoğunlaşır; plastik eriyebilir, klemens kararır ve ark başlayabilir.` },
        { steps: ['Bağlantıları üreticinin torkuyla sık; çok telli iletkene yüksük kullan.', 'Yüksek akımlı hatlarda (≥16 A sürekli) ilk çalıştırmadan bir süre sonra ve periyodik bakımda bağlantıları kontrol et; yük altındaki panoyu termal kamerayla tara.', 'Kararmış, erimiş ya da kokan bağlantıyı yalnız sıkmakla yetinme: iletkenin ucu tavlanmış ve oksitlenmiştir. Ucu kes, yeniden soy, klemensi değiştir.', 'Priz ve fiş temaslarında da aynı şey geçerlidir: gevşek priz yaylı kontakları ısınır. Isıtıcı ve klima gibi sürekli yükleri sabit bağlantıyla ya da kaliteli prizle besle.'] },
        { box: 'warn', text: 'Isınan bir bağlantının ilk belirtileri: priz ya da fişte renk değişimi, yanık plastik kokusu, lambalarda yük binince titreme, sigorta atmadan bir cihazın "kendi kendine" kapanması. Bu belirtiler yangın öncesi uyarıdır; ilgili linyeyi kapat ve bağlantıyı bul.' },
        { box: 'mistake', text: '"Sigorta atmıyorsa sorun yok." Sigorta aşırı akıma bakar; gevşek bağlantının ısınması aşırı akım değildir. Elektrik yangınlarının önemli bir kısmı normal akım altında ısınan bağlantılardan çıkar. Ark hatası koruma cihazları (AFDD) bu tür arızaları algılamak için geliştirilmiştir.' },
      ],
    },
    // ---------------------------------------------------------------- 9
    {
      id: 'sayac',
      title: 'Sayaç, fatura ve tüketim hesabı',
      blocks: [
        { p: 'Sayaç (elektrik sayacı), tesisata giren **aktif enerjiyi** (kWh) ölçer. Sayaç ve öncesindeki bağlantılar dağıtım şirketinin sorumluluğundadır ve mühürlüdür; sayaç öncesine yetkisiz müdahale hem yasaktır hem de ark ve çarpma açısından çok tehlikelidir. Elektrikçinin işi sayaç çıkışından itibaren başlar.' },
        { table: { head: ['Sayaç tipi', 'Nerede', 'Ne gösterir'], rows: [
          ['Tek fazlı elektronik sayaç', 'Konutların çoğu', 'Toplam kWh, çok zamanlıda tarife dilimlerine göre ayrı endeksler'],
          ['Üç fazlı elektronik sayaç', 'Üç fazlı aboneler, işyerleri', 'Toplam ve dilim endeksleri; bazılarında faz gerilimleri, akımlar'],
          ['Reaktif ölçümlü (kombi) sayaç', 'Ticari ve sanayi aboneler', 'Aktif (kWh) ve reaktif (kvarh) enerji'],
          ['Akım trafolu sayaç', 'Büyük güçlü aboneler', 'Sayaç, akım trafosu oranıyla çarpılarak okunur'],
          ['Uzaktan okunan (akıllı) sayaç', 'Yaygınlaşan yeni nesil', 'Endeksler uzaktan okunur; yük profili kaydı'],
        ] } },
        { h: 'Sayaç okuma' },
        { steps: ['Elektronik sayacın ekranı genellikle sırayla farklı değerleri gösterir: toplam endeks (T), tarife dilimleri (T1, T2, T3), tarih-saat, bazen anlık güç. Ekranın yanındaki kodu (ör. 1.8.0 toplam aktif enerji) okuma kılavuzuyla karşılaştır.', 'Endeks kümülatiftir: tüketim, iki okuma arasındaki **farktır**.', 'Çok zamanlı tarifede günün belirli saatleri (gündüz, puant, gece) farklı fiyatlanır; dilimlerin saatleri ve fiyatları için dağıtım/görevli tedarik şirketinin güncel tarifesine bak.', 'Akım trafolu sayaçlarda okunan değeri trafo çarpanıyla çarp.'] },
        { example: { title: 'Aylık tüketim ve maliyet', q: `Ay başında sayaç toplam endeksi ${fmt(M0, 1)} kWh, ay sonunda ${fmt(M1, 1)} kWh. Faturadaki vergiler dahil birim fiyat F TL/kWh ise aylık enerji bedeli ne olur?`, given: [`İlk endeks: ${fmt(M0, 1)} kWh`, `Son endeks: ${fmt(M1, 1)} kWh`, 'F: güncel birim fiyat (faturadan)'], steps: [`Tüketim: ${fmt(M1, 1)} − ${fmt(M0, 1)} = **${fmt(M_KWH, 1)} kWh**.`, `Bedel ≈ ${fmt(M_KWH, 1)} × F TL. Faturada sabit bedeller ya da kademe uygulaması olabilir; kesin hesap için faturadaki kalemlere bak.`, `Günlük ortalama: ${fmt(M_KWH, 1)} / 30 ≈ ${fmt(M_KWH / 30, 1)} kWh/gün; ortalama güç ≈ ${fmt(M_KWH / 30 / 24 * 1000, 0)} W (günün 24 saatine yayılmış).`], result: `${fmt(M_KWH, 1)} kWh; bedel ≈ ${fmt(M_KWH, 1)} × F TL.` } },
        { h: 'Sayacın ışığından anlık güç' },
        { p: `Elektronik sayaçların ön yüzünde her enerji parçasında bir kez yanıp sönen kırmızı bir LED vardır. Üstünde kaç darbenin 1 kWh ettiği yazar (ör. ${LED_K} imp/kWh). Kronometreyle darbeleri sayarak hiçbir kapak açmadan evin o anki gücünü bulursun. "Hangi cihaz çok yakıyor?" sorusunun en güvenli ölçümü budur.` },
        { formula: 'P = 3600 · n / (K · t)', where: 'P: anlık güç (kW), n: saydığın darbe sayısı, K: sayaç sabiti (imp/kWh), t: süre (saniye).' },
        { example: { title: 'LED sayarak güç bulmak', q: `Sayaçta ${LED_K} imp/kWh yazıyor. ${LED_N} darbe ${LED_T} saniyede geçti. Evin o anki gücü nedir?`, given: [`K = ${LED_K} imp/kWh`, `n = ${LED_N}, t = ${LED_T} s`], steps: [`P = 3600 · ${LED_N} / (${LED_K} · ${LED_T}) = **${fmt(ledP(LED_N, LED_K, LED_T), 2)} kW**.`, `Şimdi bir cihazı kapat ve yeniden say: aradaki fark o cihazın gücüdür.`], result: `≈ ${fmt(ledP(LED_N, LED_K, LED_T), 1)} kW. İlk darbede kronometreyi başlat ve o darbeyi **sıfır** say; bir say diye başlarsan sonucu yanlış bulursun.` } },
        { calc: { title: 'Sayaç LED\'inden anlık güç', inputs: [
          { k: 'k', label: 'Sayaç sabiti', v: 1000, unit: 'imp/kWh' },
          { k: 'n', label: 'Sayılan darbe', v: 10, unit: 'adet' },
          { k: 't', label: 'Süre', v: 18, unit: 's' },
          { k: 'ct', label: 'Akım trafosu çarpanı (yoksa 1)', v: 1, unit: '×' },
        ], out: ({ k, n, t, ct }) => {
          if (!(k > 0) || !(n > 0) || !(t > 0) || !(ct > 0)) return 'Bütün değerler sıfırdan büyük olmalı.';
          const p = ledP(n, k, t) * ct;
          return `Anlık güç **${fmt(p, 2)} kW**; tek fazda yaklaşık ${fmt((p * 1000) / U1, 1)} A, dengeli üç fazda faz başına ${fmt((p * 1000) / (SQ3 * U3), 1)} A (cos φ = 1).\nBu güçte 1 saat çalışırsa ${fmt(p, 2)} kWh, bir gün boyunca ${fmt(p * 24, 1)} kWh tüketir.`;
        } } },
        { h: '"Faturam çok yüksek" şikâyetine yaklaşım' },
        { steps: ['**Önce ölç, sonra konuş:** Tüm cihazlar kapalıyken (buzdolabı dahil) sayacın LED\'inin yanıp yanmadığına ya da anlık güç göstergesine bak. Her şey kapalıyken tüketim varsa, bir yerde kaçak ya da unutulmuş bir yük vardır.', '**Linyeleri tek tek kapat:** Hangi linye kapatıldığında tüketimin düştüğünü bul; pens ampermetreyle linye akımlarını ölç.', '**Büyük tüketicileri belirle:** Termosifon, elektrikli ısıtıcı, klima (özellikle ısıtmada), kurutma makinesi, eski buzdolabı, sürekli çalışan su pompası.', '**Toprak kaçağını kontrol et:** Toprağa kaçan akım da sayaçtan geçer ve faturalanır; kaçak akım pensiyle PE iletkeninden akan akımı ölç. RCD\'li tesisatta büyük kaçak RCD\'yi attırır; RCD\'siz eski tesisatta kaçak fark edilmeden sürebilir.', '**Sayaçtan şüpheleniliyorsa:** Sayaç dağıtım şirketinin malıdır; test için şirkete başvurulur. Sayacı açma, mührüne dokunma.'] },
        { box: 'tip', text: 'Müşteriye tüketimi açıklarken "güç × saat" mantığını bir örnekle göster: 2 kW\'lık elektrikli ısıtıcı günde 6 saat çalışırsa günde 12 kWh, ayda 360 kWh eder. Çoğu zaman faturanın sırrı tek bir cihazdadır.' },
        { h: 'Müşterinin sık sorduğu sorular' },
        { table: { head: ['Müşteri der ki', 'Kısa ve doğru cevap'], rows: [
          ['"Sigortayı 16\'dan 25\'e çıkarsan atmaz, değil mi?"', 'Atmaz ama kablo korumasız kalır ve yanar. Sigorta kabloya göre seçilir; çözüm yükü bölmek ya da yeni hat çekmektir.'],
          ['"Stand-by cihazlar çok yakıyor mu?"', `Tek tek azdır; toplamı 50 W olsa ayda ${fmt((50 * 24 * 30) / 1000, 0)} kWh eder. LED sayarak birlikte bakalım.`],
          ['"Üç faza geçersem faturam düşer mi?"', 'Hayır. Aynı işi yapan cihaz aynı kWh\'yi yakar; üç faz yalnız akımı böler, daha büyük güç takmana izin verir.'],
          ['"Priz sıcak ama çalışıyor, sorun var mı?"', 'Var. Sıcak priz gevşek temas demektir; kullanmayı bırak, bugün değiştirelim.'],
          ['"Gerilim regülatörü faturayı düşürür mü?"', 'Genellikle hayır; kendi de güç harcar. Gerilim gerçekten sınır dışındaysa önce nedenini buluruz.'],
        ] } },
        { box: 'warn', text: 'Sayaç öncesinde (mühürlü kutu, kolon hattı başlangıcı) çalışmak yalnız dağıtım şirketinin ya da yetkilendirdiği kişilerin işidir. Kaçak elektrik kullanımı hem suçtur hem de bu bağlantılar genellikle korumasız ve çok tehlikelidir.' },
      ],
    },
    // ---------------------------------------------------------------- 10
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'Ohm yasası U = I · R; güç P = U · I (dirençli yükte), P = I² · R; enerji W = P · t (kWh). 230 V\'ta 1 kW ≈ 4,3 A; 400 V üç fazda 1 kW ≈ 1,44 A (cos φ = 1).',
          `Şebeke 50 Hz, periyot 20 ms; 230 V etkin değerin tepesi ≈ ${fmt(UP, 0)} V. Yalıtım ve elemanlar tepe değere dayanmalıdır.`,
          'Faz gerilimi getirir, nötr akımı geri götürür ve yük altında ya da koptuğunda tehlikelidir; PE normalde akım taşımaz, arızada akımı götürür ve asla kesilmez.',
          'Dağıtım trafosu yıldız bağlıdır; fazlar 120° kayıktır, faz-faz gerilimi √3 × 230 ≈ 400 V\'tur.',
          'S = U · I (VA), P = S · cos φ (W), Q = S · sin φ (var). Tek fazda I = P / (U · cos φ), üç fazda I = P / (√3 · U · cos φ).',
          'Dengesiz yükte nötrden vektörel fark akımı geçer; 3. harmonikler nötrde toplanır ve nötr akımı faz akımını aşabilir.',
          'Bakır iletken direnci R = 0,0178 · L / A (L gidiş-dönüş); direnç sıcaklıkla artar (70 °C\'de ≈ %20 fazla).',
          'Gevşek bağlantı I² · R ile ısınır; sigorta bunu algılamaz. Tork, yüksük ve periyodik kontrol yangını önler.',
          'Sayaç aktif enerjiyi ölçer; tüketim iki endeks farkıdır, maliyet ≈ kWh × birim fiyat. Sayaç öncesi dağıtım şirketinindir.',
        ] },
        { check: [
          { q: '3500 W\'lık bir termosifon (dirençli yük) 230 V\'ta kaç amper çeker? 16 A linyeye uygun mu?', a: `I = 3500 / 230 ≈ ${fmt(3500 / 230, 1)} A. 16 A sigortanın sınırına çok yakın; sürekli yükte linyenin kendi başına ayrılması ve kablo kesitinin döşeme koşullarına göre kontrol edilmesi gerekir. Başka yüklerle aynı linyede olmamalı.` },
          { q: 'Prizdeki 230 V\'un tepe değeri nedir ve neden önemlidir?', a: `≈ ${fmt(UP, 0)} V. Kondansatör, diyot ve yalıtım gibi elemanlar her periyotta bu tepe değeri gördüğü için gerilim dayanımları tepe değere göre seçilir.` },
          { q: 'Bir linyenin sigortasını kapattın ama nötrü sökerken çarpıldın. Olası nedenler neler?', a: 'Nötr başka bir linyeyle ortak olabilir ve diğer linyenin akımı geçiyordur; ya da pano tarafında faz ile nötr yer değiştirmiştir: kapattığın sigorta nötrü kesmiş, "nötr" sandığın mavi tel fazda kalmıştır; ya da devre başka bir kaynaktan besleniyordur. Bu yüzden nötr de canlı kabul edilip ölçülür.' },
          { q: 'Neden iki faz arası 460 V değil de 400 V\'tur?', a: 'Fazlar zamanda 120° kayık olduğu için aynı anda tepe yapmazlar. İki fazın farkı √3 × 230 ≈ 400 V olur.' },
          { q: '5,5 kW, cos φ = 0,85 elektriksel giriş gücündeki üç fazlı bir motor her fazdan ne kadar akım çeker?', a: `I = 5500 / (1,732 · 400 · 0,85) ≈ ${fmt(5500 / (SQ3 * 400 * 0.85), 1)} A.` },
          { q: 'Fazlar eşit yüklü olduğu hâlde bir ofiste nötr barası ısınıyor. Neden olabilir?', a: 'LED sürücüleri, bilgisayar adaptörleri gibi doğrusal olmayan yüklerin 3. harmonik akımları nötrde birbirini götürmez, toplanır. Nötr akımı faz akımını aşabilir. True RMS pensle ölçülmeli, gerekirse nötr kesiti büyütülmeli.' },
          { q: '40 m uzunluğunda 2,5 mm² bakır tek fazlı bir hattın (gidiş-dönüş) direnci nedir? 10 A\'de gerilim düşümü ne olur?', a: `R = 0,0178 · 80 / 2,5 ≈ ${fmt(RHO * 80 / 2.5, 3)} Ω; ΔU = 10 · ${fmt(RHO * 80 / 2.5, 3)} ≈ ${fmt(10 * RHO * 80 / 2.5, 1)} V (≈ %${fmt(10 * RHO * 80 / 2.5 / 2.3, 1)}). Yönetmeliğin priz devresi için verdiği %${fmt(DU_YON, 1)} sınırını aşar; 4 mm² ile %${fmt(10 * RHO * 80 / 4 / 2.3, 1)}, 6 mm² ile %${fmt(10 * RHO * 80 / 6 / 2.3, 1)} olur, yani 6 mm² gerekir.` },
          { q: 'Gevşek bir klemens 16 A\'de neden tehlikelidir, sigorta neden atmaz?', a: `Temas direnci örneğin 50 mΩ olursa P = 16² · 0,05 ≈ ${fmt(C_PB, 1)} W ısı küçük bir hacimde yoğunlaşır. Devrenin akımı normal olduğu için sigorta (aşırı akım koruması) devreye girmez.` },
        ] },
      ],
    },
  ],
  quiz: [
    { q: 'Etiketinde 2300 W yazan dirençli bir ısıtıcı 230 V\'ta kaç amper çeker?', o: ['5,8 A', '10 A', '13,2 A', '17,3 A'], a: 1, why: 'I = P / U = 2300 / 230 = 10 A. 400 V\'a bölmek 5,8 A, √3 ile çarpmak 17,3 A verir; tek fazlı yükte ikisi de yanlıştır.' },
    { q: `11 kW'lık üç fazlı şarj ünitesi (cos φ = 1) her fazdan yaklaşık kaç amper çeker?`, o: [`${fmt(EV_P / U1, 0)} A`, `${fmt(EV_P / U3, 1)} A`, `${fmt(EV_P / U1 / SQ3, 1)} A`, `${fmt(EV_I, 1)} A`], a: 3, why: `I = P / (√3 · 400) = ${fmt(EV_I, 1)} A. √3 unutulursa ${fmt(EV_P / U3, 1)} A, tek faz sanılırsa ${fmt(EV_P / U1, 0)} A bulunur.` },
    { q: `Ortak nötrlü üç fazlı panoda faz akımları ${IA}, ${IB} ve ${IC} A (dirençli yük). Nötr akımı yaklaşık kaç amper?`, o: [`${fmt(IN, 1)} A`, `${IA + IB + IC} A`, '0 A', `${fmt(Math.sqrt(IA ** 2 + IB ** 2 + IC ** 2), 1)} A`], a: 0, why: `Nötr akımı vektörel toplamdır: √(I₁² + I₂² + I₃² − I₁I₂ − I₂I₃ − I₃I₁) ≈ ${fmt(IN, 1)} A. Düz toplama (${IA + IB + IC} A) yapılmaz; sıfır yalnız eşit yükte olur.` },
    { q: 'Şebeke gerilimi 230 V\'tan 207 V\'a düşerse 2000 W\'lık bir termosifonun gücü yaklaşık ne olur?', o: ['2000 W', '1900 W', `${fmt(2000 * PV(207), 0)} W`, `${fmt(2000 * (207 / 230), 0)} W`], a: 2, why: `Güç gerilimin karesiyle değişir: 2000 · (207/230)² = ${fmt(2000 * PV(207), 0)} W. Doğrusal hesap (1800 W) tipik hatadır.` },
    { q: 'Duvar anahtarı kapalı, lamba sönük; ama duyda faz ile PE arasında 230 V ölçüyorsun. En olası sebep ne?', o: ['Lambanın flamanı kopmuştur', 'Anahtar nötr iletkenini kesiyordur', 'Linye sigortası tek kutupludur', 'Nötr, panodaki barada gevşektir'], a: 1, why: 'Anahtar yanlışlıkla nötre konmuşsa lamba söner ama duy fazda kalır. Doğrusu fazın anahtardan geçmesidir. Bu yüzden lamba değiştirirken sigorta indirilir.' },
    { q: `Üzerinde ${LED_K} imp/kWh yazan sayacın LED'i 36 saniyede 5 kez yandı. Evin anlık gücü ne kadar?`, o: [`${fmt(ledP(5, LED_K, 36) * 2, 1)} kW`, `${fmt(ledP(5, LED_K, 36) * 10, 0)} kW`, `${fmt(ledP(5, LED_K, 36) / 5, 1)} kW`, `${fmt(ledP(5, LED_K, 36), 1)} kW`], a: 3, why: `P = 3600 · n / (K · t) = 3600 · 5 / (${LED_K} · 36) = ${fmt(ledP(5, LED_K, 36), 1)} kW.` },
    { q: '4 kW etiketli, verimi %87 olan bir motorun şebekeden çektiği aktif güç yaklaşık ne kadardır?', o: [`${fmt(4 / 0.87, 1)} kW`, `${fmt(4 * 0.87, 1)} kW`, '4,0 kW', '6,9 kW'], a: 0, why: `Etiketteki kW mil gücüdür. Giriş = 4 / 0,87 ≈ ${fmt(4 / 0.87, 1)} kW. Verimle çarpmak (${fmt(4 * 0.87, 1)} kW) tersine bir hesaptır.` },
    { q: 'Kompresör 1100 W aktif güç çekiyor, akımı 6 A, gerilim 230 V. Güç katsayısı yaklaşık kaçtır?', o: ['0,46', '0,72', `${fmt(1100 / (230 * 6), 2)}`, '1,25'], a: 2, why: `S = 230 · 6 = 1380 VA; cos φ = P / S = 1100 / 1380 = ${fmt(1100 / 1380, 2)}. Güç katsayısı 1'den büyük olamaz; 1,25 oranı ters kurmaktır.` },
    { q: 'Bir klemensin direnci oksitlenme yüzünden 2 mΩ\'dan 40 mΩ\'a çıktı. 16 A\'de klemensteki ısı ne olur?', o: ['Değişmez, akım aynıdır', `${fmt(16 ** 2 * 0.04, 1)} W olur, sigorta bunu görmez`, `${fmt(16 * 0.04, 2)} W olur, tehlikesizdir`, 'Sigorta ısınmayı algılayıp açar'], a: 1, why: `P = I² · R = 256 · 0,040 = ${fmt(16 ** 2 * 0.04, 1)} W, küçücük bir hacimde. Akım normal olduğu için sigorta açmaz. I · R'yi güç sanmak ikinci tuzaktır.` },
    { q: 'Tek fazlı hatta gerilim düşümünü hesaplarken 25 m\'lik bir linye için iletken uzunluğu kaç metre alınır?', o: ['25 m', '37,5 m', '43,3 m', '50 m'], a: 3, why: 'Akım fazdan gider, nötrden döner: 2 × 25 = 50 m. Tek yön almak düşümü yarıya indirir ve hatayı gizler. √3 yalnız üç fazda kullanılır.' },
    { q: '230 V şebekede doğrultucu çıkışındaki filtre kondansatörü boşta yaklaşık kaç volta şarj olur?', o: [`${fmt(UP, 0)} V`, '230 V', '207 V', '400 V'], a: 0, why: `Tepe değer √2 · 230 ≈ ${fmt(UP, 0)} V. Bu yüzden 400 ya da 450 V'luk kondansatör seçilir ve enerji kesilince boşalması beklenir.` },
    { q: 'Bir ofiste üç fazın akımları eşit, ama nötr barası fazlardan sıcak. Ne düşünürsün?', o: ['Fazlardan birinin sigortası atmıştır', 'Toprak hattı bir yerde nötre değiyordur', 'Üçüncü harmonikler nötrde toplanıyordur', 'Nötr akımı eşit yükte her zaman büyüktür'], a: 2, why: 'LED ve bilgisayar yüklerinin 3. harmonikleri aynı fazdadır, nötrde birbirini götürmez. True RMS pensle ölçülür; gerekirse nötr kesiti büyütülür.' },
    { q: 'Müşteri "2000 W kettle mı, 150 W buzdolabı mı çok yakar?" diyor. Kettle günde 15 dakika, buzdolabı 8 saat çalışıyor. Doğru cevap?', o: ['Kettle, gücü 13 kat büyük', 'Buzdolabı: 1,2 kWh, kettle 0,5 kWh', 'İkisi eşit: 1,2 kWh', 'Kettle: 2 kWh, buzdolabı 1,2 kWh'], a: 1, why: 'Enerji = güç × süre. Kettle 2 · 0,25 = 0,5 kWh, buzdolabı 0,15 · 8 = 1,2 kWh. Yalnız güce bakmak yanıltır.' },
    { q: 'Panoda ölçüyorsun: L-N 322 V. Yandaki dairede ışıklar kısık. İlk hareketin ne olur?', o: ['Gerilim regülatörü bağlarım', 'Sigortaları tek tek denerim', 'Fazlar arası gerilimi ölçmeye devam ederim', 'Ana şalteri indirip fişleri çektiririm'], a: 3, why: 'Bir dairede yüksek, diğerinde düşük gerilim ortak nötrün koptuğunu gösterir. Önce cihazlar ve insanlar korunur; sonra kopuk nötr aranır, kolon tarafı için yetkiliye ve 186\'ya haber verilir.' },
    { q: 'PE iletkeni için hangisi doğrudur?', o: ['Sigortadan ve anahtardan asla geçirilmez', 'Nötr koparsa onun yerine kullanılır', 'Normal çalışmada yük akımının yarısını taşır', 'Yalnız metal gövdeli prizlerde gerekir'], a: 0, why: 'PE yalnız arızada akım taşır ve hiçbir yerde kesilmez. Nötr yerine kullanmak bütün gövdeleri gerilimli yapar ve RCD\'yi açtırır.' },
  ],
};
