// Seviye 26 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l26.js içindedir.
import { plot, sketch, sym, ARROW_DEF } from './kit.js';
import { fmt, rad, VM1, HALF1, RF_FULL, RF_HALF, I2, DV2, TC2, DV2B, SAW_A, scrAvg, scrRms, VO4, IO4, VIN4, P4, TJA, TJC, TCS, RDS5, harm5, E5_SUM } from './l26.js';

// ------------------------------------------------------------------ şekiller
const ms = (t) => 2 * Math.PI * 50 * (t / 1000);

const rectFig = plot({
  series: [
    { fn: (t) => Math.max(0, Math.sin(ms(t))), label: 'Yarım dalga', n: 240 },
    { fn: (t) => Math.abs(Math.sin(ms(t))), label: 'Tam dalga', dash: true, n: 240 },
  ],
  x0: 0,
  x1: 40,
  y0: 0,
  y1: 1.15,
  xlabel: 't (ms)',
  ylabel: 'v_yük / V_m',
  hlines: [
    { y: 1 / Math.PI, label: 'V_m/π' },
    { y: 2 / Math.PI, label: '2V_m/π' },
  ],
});

const rippleFig = plot({
  series: [
    { fn: (t) => Math.abs(Math.sin(ms(t))), label: 'Doğrultulmuş', dash: true, n: 240 },
    {
      fn: (t) => {
        const ph = ((t + 5) % 10) / 10; // son tepeden beri geçen yarı periyot oranı
        return Math.max(Math.abs(Math.sin(ms(t))), t < 5 ? 0 : Math.exp(-(ph * 10) / 45));
      },
      label: 'Kondansatörlü',
      n: 320,
    },
  ],
  x0: 0,
  x1: 40,
  y0: 0,
  y1: 1.15,
  xlabel: 't (ms)',
  ylabel: 'v / V_tepe',
});

const phaseFig = plot({
  series: [
    { fn: (t) => Math.sin(ms(t)), label: 'Kaynak', dash: true, n: 240 },
    { fn: (t) => (((t % 20) / 20) * 360 >= 90 && ((t % 20) / 20) * 360 < 180 ? Math.sin(ms(t)) : 0), label: 'Yük (α = 90°)', n: 400 },
  ],
  x0: 0,
  x1: 40,
  y0: -1.1,
  y1: 1.15,
  xlabel: 't (ms)',
  ylabel: 'v / V_m',
  vlines: [{ x: 5, label: 'α' }],
});

const alphaFig = plot({
  series: [
    { fn: (a) => (1 + Math.cos(rad(a))) / 2, label: 'V_ort / (V_m/π)' },
    { fn: (a) => Math.sqrt(Math.max(0, 1 - a / 180 + Math.sin(2 * rad(a)) / (2 * Math.PI))), label: 'V_rms / (V_m/2)' },
  ],
  x0: 0,
  x1: 180,
  y0: 0,
  y1: 1.05,
  xlabel: 'Tetikleme açısı α (°)',
  ylabel: 'Normalize çıkış',
  ticksX: [0, 30, 60, 90, 120, 150, 180],
});

const thermFig = sketch(
  `${ARROW_DEF}${sym.text(22, 44, 'T_J', 'sk-t', 'start')}${sym.dot(60, 40)}${sym.wire([[60, 40], [75, 40]])}${sym.resistor(100, 40, 'θ_JC')}${sym.wire([[125, 40], [140, 40]])}${sym.dot(140, 40)}${sym.text(140, 62, 'T_C (kılıf)')}${sym.wire([[140, 40], [155, 40]])}${sym.resistor(180, 40, 'θ_CS')}${sym.wire([[205, 40], [220, 40]])}${sym.dot(220, 40)}${sym.text(220, 62, 'T_S (soğutucu)')}${sym.wire([[220, 40], [245, 40]])}${sym.resistor(270, 40, 'θ_SA')}${sym.wire([[295, 40], [320, 40]])}${sym.dot(320, 40)}${sym.text(326, 44, 'T_A', 'sk-t', 'start')}${sym.arrow(70, 95, 310, 95, 'P_D (ısı akışı = “akım”)')}${sym.text(190, 125, 'T_J = T_A + P_D · (θ_JC + θ_CS + θ_SA)', 'sk-al')}`,
  380,
  140,
);

const sq = (t) => (Math.sin(ms(t)) >= 0 ? 1 : -1);

const invFig = plot({
  series: [
    { fn: sq, label: 'Kare dalga (±V_DC)', n: 400 },
    { fn: (t) => (4 / Math.PI) * Math.sin(ms(t)), label: 'Temel bileşen 4V/π', n: 200 },
    { fn: (t) => (4 / Math.PI) * (Math.sin(ms(t)) + Math.sin(3 * ms(t)) / 3 + Math.sin(5 * ms(t)) / 5), label: '1 + 3 + 5. harmonik', dash: true, n: 300 },
  ],
  x0: 0,
  x1: 40,
  y0: -1.5,
  y1: 1.9,
  xlabel: 't (ms)',
  ylabel: 'v / V_DC',
});

// ------------------------------------------------------------------ konu anlatımı: çözümlü örnek sabitleri
// 26.1 örnekleri: 12 V trafo, 100 Ω yük
const E1_VM = 12 * Math.SQRT2;

const E1_HALF = E1_VM / Math.PI;

const E1_HALFD = E1_VM / Math.PI - 0.7 / 2;

 // tek diyot: çıkış iletimde V_D kadar düşük, diyot yarım periyot iletir → ortalamadan ≈ V_D/2 eksilir
const E1_I = (E1_HALFD / 100) * 1000;

 // mA
const E1_FULL = (2 * E1_VM) / Math.PI;

const E1_FULLD = E1_FULL - 1.4;

const E1_PDC = (E1_FULLD * E1_FULLD) / 100;

const E1_ETA = 8 / Math.PI ** 2;

 // (2V_m/π)² / (V_m/√2)²
const E1_RF = Math.sqrt((16 / 10) ** 2 - 1);

// 26.2 örnekleri
const E2_I = 0.5;

const E2_DV = 1;

const E2_VM = 9 * Math.SQRT2;

const E2_CMIN = (E2_I / (100 * E2_DV)) * 1e6;

 // µF
const E2_C = 6800;

const E2_DVR = E2_I / (100 * E2_C * 1e-6);

const E2_VR = 1.5 * E2_VM;

const E2B_C = 1000e-6;

const E2B_DV = I2 / (100 * E2B_C);

const E2B_DVC = (I2 * (0.01 - TC2)) / E2B_C;

const SIM2 = [
  [470, 2.03],
  [1000, 0.99],
  [2200, 0.45],
  [3300, 0.3],
];

 // simülatörde ölçülen tepe-tepe dalgalanma (12 V, köprü, 100 Ω)
const E2C_R = 1.2 / (2 * Math.sqrt(3) * 12);

// 26.3 örnekleri
const E3_VM = 230 * Math.SQRT2;

const E3_R = (230 * 230) / 1000;

 // 1 kW’lık ısıtıcı
const E3_VRMS = (E3_VM / 2) * Math.sqrt(1 - 60 / 180 + Math.sin(2 * rad(60)) / (2 * Math.PI));

const E3_P = (E3_VRMS * E3_VRMS) / E3_R;

const E3_OFF60 = 5.5 - 60 / 20;

const E3_COS = (2 * Math.PI * 6) / VM1 - 1;

const E3_A6 = (Math.acos(E3_COS) * 180) / Math.PI;

const E3_OFF6 = 5.5 - E3_A6 / 20;

const SCR_ROWS = [0, 30, 45, 60, 90, 120, 150].map((a) => [`${a}°`, `${fmt(5.5 - a / 20, 2)} V`, `${fmt(scrAvg(a))} V`, `${fmt(scrRms(a))} V`, `${fmt((scrRms(a) ** 2 / 220) * 1000, 0)} mW`]);

// 26.4 örnekleri
const E4_P = (12 - 5) * 0.3;

const E4_TJ = 35 + E4_P * TJA;

const E4_SA = (125 - 35) / E4_P - TJC - TCS;

const E4_R2 = 240 * (3.3 / 1.25 - 1);

const E4_VO = 1.25 * (1 + 390 / 240) + 50e-6 * 390;

const E4_DV = 0.2 / (100 * 1000e-6);

const E4_VMIN = (VO4 + 1.6 + 1.5 + E4_DV) / Math.SQRT2;

const E4_VG9 = 9 * Math.SQRT2 - 1.5 - E4_DV / 2;

const E4_P9 = (E4_VG9 - VO4) * IO4;

// 26.5 örnekleri
const E5_V1 = (0.9 * 24);

const E5_PT = (24 * 24) / 10;

const E5_P1 = (E5_V1 * E5_V1) / 10;

const HROWS = [1, 3, 5, 7].map((n) => {
  const h = harm5(n);
  return [`${n}. (${50 * n} Hz)`, `${fmt(h.v)} V`, `${fmt(h.z, 1)} Ω`, `${fmt(h.i * 1000, 0)} mA`, `%${fmt((h.i / harm5(1).i) * 100, 1)}`];
});

const E5_THD = Math.sqrt(E5_SUM) / harm5(1).i;

const E5_PC = 2 * 10 * 10 * 0.01;

const E5_PL = 0.9 * 48 * 10;

 // 48 V bara, 10 A temel bileşen, cos φ = 1 varsayımı
// ------------------------------------------------------------------ konu anlatımı: ek şekiller
const dUp = (x, y, label) => `<g transform="translate(${x} ${y}) rotate(-90)"><path class="sk-s" d="M-25 0 H-8 M8 0 H25 M-8 -9 V9 L8 0 Z M8 -9 V9"/></g>${sym.text(x + 14, y + 4, label, 'sk-t', 'start')}`;

const bridgeFig = sketch(
  `${sym.wire([[110, 35], [110, 25], [310, 25], [310, 65]])}${sym.wire([[210, 35], [210, 25]])}${sym.wire([[110, 145], [110, 155], [310, 155], [310, 115]])}${sym.wire([[210, 145], [210, 155]])}` +
    `${dUp(110, 60, 'D1')}${dUp(110, 120, 'D3')}${dUp(210, 60, 'D2')}${dUp(210, 120, 'D4')}${sym.wire([[110, 85], [110, 95]])}${sym.wire([[210, 85], [210, 95]])}` +
    `${sym.wire([[110, 90], [148, 90]])}${sym.wire([[172, 90], [210, 90]])}<circle class="sk-s" cx="160" cy="90" r="12"/>${sym.text(160, 94, '~')}${sym.dot(110, 90)}${sym.dot(210, 90)}${sym.text(98, 94, 'L', 'sk-t', 'end')}${sym.text(222, 104, 'N', 'sk-t', 'start')}` +
    `${sym.resistor(310, 90, 'R_yük', true)}${sym.text(330, 30, '+', 'sk-t', 'start')}${sym.text(330, 160, '−', 'sk-t', 'start')}${sym.dot(210, 25)}${sym.dot(210, 155)}` +
    `${sym.text(190, 180, 'Pozitif alternans: L → D1 → R_yük → D4 → N')}${sym.text(190, 196, 'Negatif alternans: N → D2 → R_yük → D3 → L')}`,
  380,
  204,
);

const capFig = plot({
  series: [
    { fn: (c) => I2 / (100 * c * 1e-6), label: 'Üst sınır I/(f_d·C)' },
    { fn: (c) => (I2 * (0.01 - TC2)) / (c * 1e-6), label: 'I·(T_d − t_c)/C', dash: true },
  ],
  x0: 300,
  x1: 3500,
  y0: 0,
  y1: 3.5,
  xlabel: 'C (µF)',
  ylabel: 'ΔV tepe-tepe (V)',
  marks: SIM2.map(([x, y]) => ({ x, y })),
});

const lossFig = plot({
  series: [{ fn: (v) => (v - VO4) * IO4, label: 'P_D = (V_g − 5 V) · 0,2 A' }],
  x0: 5,
  x1: 36,
  y0: 0,
  y1: 7,
  xlabel: 'Regülatör girişinin ortalaması V_g (V)',
  ylabel: 'P_D (W)',
  hlines: [
    { y: 2, label: 'TO-220 soğutucusuz sınır ≈ 2 W' },
    { y: 1.5, label: 'simülatör uyarısı 1,5 W' },
  ],
  vlines: [{ x: VO4 + 1.6, label: 'düşüm' }],
  marks: [
    { x: VIN4, y: P4, label: '24 V' },
    { x: E4_VG9, y: E4_P9, label: '9 V' },
  ],
});

export const THEORY = {
  'l26-dogrultucu': [
      { h: 'Neden önemli?' },
      { p: 'Prizden beslenen hemen her cihazın içi doğru akımla çalışır: telefon şarj aleti, televizyon, çamaşır makinesinin kartı, akü şarj cihazı, kaynak makinesi. Şebeke ise 50 Hz’lik bir sinüstür ve ortalaması sıfırdır. Aradaki ilk ve en basit dönüştürücü **doğrultucudur**. Bir güç kaynağını tasarlarken ya da arızasını ararken “çıkışta kaç volt DC görmeliyim, hangi frekansta dalgalanma olmalı, diyot hangi gerilime dayanmalı?” sorularının cevabı bu dersteki birkaç integralden gelir.' },
      { box: 'life', text: 'Su borusuna konmuş bir çekvalf (tek yönlü vana) düşün: su yalnız bir yönde akar, geri tepmez. Diyot da akımı yalnız anottan katoda geçirir. Benzetmenin bozulduğu yer: gerçek çekvalf de bir miktar basınç kaybettirir, diyotta bu kayıp ≈ 0,7 V’luk sabit bir gerilim düşümüdür ve düşük gerilimli doğrultucularda hiç de küçük değildir.' },
      { h: 'Ortalama (DC) değer' },
      { p: 'Doğrultucunun görevi, ortalaması sıfır olan sinüsten **ortalaması sıfırdan farklı** bir gerilim elde etmektir. Diyot kontrolsüz bir anahtardır: ne zaman ileteceğine devre karar verir (anot gerilimi katottan büyükse). Yarım dalgada yalnız pozitif alternans yüke ulaşır; köprüde iki alternans da aynı yönde yükten geçer.' },
      { p: 'Köprü doğrultucuda dört diyot bir “H” biçiminde dizilir. Kaynağın L ucu pozitifken akım D1 üzerinden yükün artı ucuna gelir, yükten geçer ve D4 üzerinden N ucuna döner. Negatif alternansta N ucu daha pozitiftir: akım D2’den yüke girer, D3 üzerinden L’ye döner. İki durumda da yük akımı **aynı yönde** akar; doğrultma budur. Her an iki diyot iletimde, iki diyot tıkamadadır.' },
      { fig: bridgeFig, caption: 'Köprü doğrultucu ve iki alternanstaki akım yolları. Bu dersin tezgâhında D2’ye seri bir anahtar vardır: açıkken negatif alternansın yolu kesilir ve devre yarım dalgaya düşer.' },
      { formula: 'Yarım dalga:  V_ort = (1/2π) ∫₀^π V_m·sin θ dθ = V_m / π ≈ 0,318·V_m\nTam dalga:   V_ort = (1/π) ∫₀^π V_m·sin θ dθ = 2V_m / π ≈ 0,637·V_m', where: 'V_m = √2 · V_rms: kaynağın tepe değeri. İdeal (düşümsüz) diyot varsayımıyla.' },
      { steps: ['Ortalama, bir periyot boyunca alanın periyoda bölünmesidir: V_ort = (1/T) ∫ v dt. Açı cinsinden θ = ωt yazınca periyot 2π olur.', 'Yarım dalgada gerilim yalnız 0…π aralığında V_m·sin θ’dır, π…2π aralığında sıfırdır.', '∫₀^π sin θ dθ = [−cos θ]₀^π = 1 − (−1) = 2. Yani alan 2V_m’dir.', 'Yarım dalga: V_ort = 2V_m / 2π = V_m/π. Tam dalgada aynı tümsek periyotta iki kez bulunur (ya da periyot π alınır): V_ort = 2V_m/π.'] },
      { fig: rectFig, caption: 'Yarım ve tam dalga doğrultulmuş gerilim ve ortalamaları. Tam dalgada bir şebeke periyodunda iki tepe vardır: dalgalanma frekansı 2f = 100 Hz.' },
      { h: 'RMS ve dalgalanma faktörü' },
      { p: 'RMS (etkin değer), bir dirençte aynı ısıyı üreten DC gerilimdir; bu yüzden karenin ortalamasının kareköküdür. Yarım dalgada sin²θ = (1 − cos 2θ)/2 özdeşliğiyle ∫₀^π sin²θ dθ = π/2 bulunur. Bunu 2π’ye bölünce V_rms² = V_m²/4, yani V_rms = V_m/2. Tam dalgada aynı alan π’ye bölünür: V_rms² = V_m²/2, V_rms = V_m/√2. Dikkat: tam dalga doğrultulmuş gerilimin RMS’i, doğrultulmamış sinüsün RMS’iyle aynıdır, çünkü işaret değiştirmek kareyi değiştirmez.' },
      { formula: 'Yarım dalga:  V_rms = V_m / 2        Tam dalga:  V_rms = V_m / √2\nDalgalanma faktörü:  r = V_ac,rms / V_ort = √( (V_rms / V_ort)² − 1 )', where: `V_rms² = V_ort² + V_ac,rms²: toplam RMS, DC bileşen ile AC (dalgalanma) bileşenin karesel toplamıdır. Yarım dalga r = √(π²/4 − 1) ≈ ${fmt(RF_HALF)}; tam dalga r = √(π²/8 − 1) ≈ ${fmt(RF_FULL, 3)}.` },
      { table: { head: ['Büyüklük', 'Yarım dalga', 'Tam dalga (köprü)'], rows: [['V_ort', 'V_m/π', '2V_m/π'], ['V_rms', 'V_m/2', 'V_m/√2'], ['Dalgalanma faktörü r', fmt(RF_HALF), fmt(RF_FULL, 3)], ['Dalgalanma frekansı', 'f', '2f'], ['Diyot ters tepe gerilimi (PIV)', 'V_m', 'V_m'], ['Doğrultma verimi (P_dc/P_ac)', '%40,5', '%81']] } },
      { p: 'Tablodaki doğrultma verimi, yükteki DC gücün toplam güce oranıdır: η = (V_ort²/R)/(V_rms²/R) = (V_ort/V_rms)². Tam dalgada (2V_m/π)² / (V_m/√2)² = 8/π² ≈ %81; yarım dalgada (V_m/π)² / (V_m/2)² = 4/π² ≈ %40,5. Kalan güç de yükte ısıya dönüşür, ama DC olarak değil dalgalanma olarak: bir motor ya da elektronik devre için bu kısım işe yaramaz, hatta zararlıdır.' },
      { box: 'mistake', text: 'PIV’nin her tam dalga devrede V_m olduğunu sanmak. Köprüde tıkayan diyot yalnız bir sargı gerilimini görür: PIV ≈ V_m. Orta uçlu trafo ile iki diyotlu tam dalgada ise tıkayan diyot, iletimdeki yarı sargının gerilimi ile kendi yarı sargısının gerilimini **toplam** olarak görür: PIV ≈ 2V_m (V_m: yarı sargının tepesi). Diyot seçiminde bu fark iki kat demektir.' },
      { h: 'Gerçek diyot' },
      { p: `Köprüde akım her an **seri iki diyottan** geçer; her biri ≈ 0,7 V düşürür. Tam dalgada ortalama ≈ 2V_m/π − 2V_D olur. Bu devrede yarım dalga da iki diyot üzerinden kurulmuştur (köprünün bir diyotu devre dışı); diyotlar yarım periyot ilettiğinden ortalamaya etkisi ≈ V_D kadardır: ${fmt(HALF1)} − 0,7 ≈ ${fmt(HALF1 - 0.7, 1)} V.` },
      {
        example: {
          title: 'Örnek 1: Tek diyotlu şarj devresi',
          q: '12 V (RMS) trafo, tek 1N4007 diyot ve 100 Ω yük. İdeal ve diyot düşümlü ortalama gerilimi, ortalama yük akımını ve diyotun ters tepe gerilimini (PIV) bul.',
          given: ['V_rms = 12 V', 'V_D ≈ 0,7 V', 'R = 100 Ω'],
          steps: [`V_m = 12 · √2 ≈ ${fmt(E1_VM)} V.`, `İdeal: V_ort = V_m/π ≈ ${fmt(E1_HALF)} V.`, `Diyot iletirken çıkış her an V_D kadar düşüktür ve diyot periyodun yaklaşık yarısında iletir; ortalamadan ≈ V_D/2 eksilir: V_ort ≈ V_m/π − V_D/2 ≈ ${fmt(E1_HALFD)} V.`, `I_ort = V_ort / R ≈ ${fmt(E1_I, 1)} mA.`, `Negatif tepede diyot tıkar ve kaynağın tamamını taşır: PIV = V_m ≈ ${fmt(E1_VM, 1)} V. 1N4007’nin 1000 V’luk sınırı rahatça yeter.`],
          result: `Ortalama ≈ ${fmt(E1_HALFD)} V, akım ≈ ${fmt(E1_I, 1)} mA, PIV ≈ ${fmt(E1_VM, 1)} V.`,
          verify: [E1_HALF, 5.4019, 0.001],
        },
      },
      {
        example: {
          title: 'Örnek 2: Köprüde güç dağılımı',
          q: 'Aynı 12 V trafo bu kez köprüyle 100 Ω yükü besliyor. Ortalama gerilim, yükteki DC güç ve ideal doğrultma verimi nedir?',
          given: ['V_m ≈ 17 V', 'Akım yolunda 2 diyot (2 × 0,7 V)', 'R = 100 Ω'],
          steps: [`İdeal: 2V_m/π ≈ ${fmt(E1_FULL)} V.`, `Tam dalgada diyotlar periyodun neredeyse tamamında ilettiği için iki düşüm doğrudan çıkarılır: ≈ ${fmt(E1_FULL)} − 1,4 ≈ ${fmt(E1_FULLD)} V.`, `P_dc = V_ort²/R ≈ ${fmt(E1_PDC, 3)} W.`, `İdeal verim (V_ort/V_rms)² = 8/π² ≈ %${fmt(E1_ETA * 100, 1)}.`],
          result: `V_ort ≈ ${fmt(E1_FULLD)} V, P_dc ≈ ${fmt(E1_PDC, 2)} W. Yarım dalgaya göre DC güç kabaca dört katıdır, çünkü güç gerilimin karesiyle büyür.`,
          verify: [E1_ETA, 0.8106, 0.001],
        },
      },
      {
        example: {
          title: 'Örnek 3: Ölçümden arıza teşhisi',
          q: 'Bir köprü doğrultucunun çıkışında DC voltmetre 10 V, true-RMS voltmetre 16 V gösteriyor. Devre sağlam mı?',
          steps: ['Dalgalanma faktörünü hesapla: r = √((V_rms/V_ort)² − 1).', `r = √(1,6² − 1) ≈ ${fmt(E1_RF, 2)}.`, `Sağlam köprüde r ≈ ${fmt(RF_FULL, 2)} olmalıydı; ${fmt(RF_HALF, 2)} değeri yarım dalgaya aittir.`, 'Osiloskopla doğrula: dalgalanma frekansı 100 Hz yerine 50 Hz görünecektir.'],
          result: 'Köprünün bir kolu (bir diyot) açık devre: devre yarım dalga çalışıyor.',
          verify: [E1_RF, 1.249, 0.002],
        },
      },
      { box: 'tip', text: 'Multimetrenin DC kademesi ortalama değeri, “true-RMS” AC kademesi karesel ortalamayı gösterir. Bu tezgâhta ortalama, RC alçak geçiren süzgeç (10 kΩ, 100 µF, τ = 1 s) ardındaki DC voltmetreyle ölçülür: anahtarı değiştirdikten sonra göstergenin oturması için **5 saniye** kadar bekle.' },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Köprüdeki bir diyotun açık devre arızası çıkışı sıfırlamaz; devre **yarım dalgaya** düşer. Belirtisi: ortalama gerilim yarıya iner, dalgalanma frekansı 100 Hz’ten 50 Hz’e düşer. Bu derste anahtar tam olarak bu arızayı taklit ediyor.' },
      { box: 'mistake', text: 'DC voltmetrenin okuduğunu “etkin” değer sanmak. DC kademe ortalamayı gösterir; bir ısıtıcının ya da lambanın gücünü RMS belirler. Tam dalgada ortalaması 20 V olan çıkış, dirence yaklaşık 22–23 V’luk DC kadar ısı verir (ideal oran V_rms/V_ort = π/(2√2) ≈ 1,11). Ucuz (true-RMS olmayan) multimetrelerin AC kademesi ise yalnız sinüs için doğru okur; doğrultulmuş dalgada hatalıdır.' },
      { box: 'note', text: 'Bu tezgâhtaki AC kaynak, 0,2 Ω iç dirençli ideal bir sinüs kaynağıdır; trafonun kaçak endüktansı ve çekirdek doyumu **modellenmez**. Gerçek bir trafoda yarım dalga doğrultucu çekirdekten tek yönlü (DC) akım çektiği için çekirdeği doyuma yaklaştırır ve trafoyu ısıtır; güç devrelerinde yarım dalga bu yüzden yalnız çok küçük akımlarda kullanılır. Diyotların 0,7 V’luk düşümü ise simülatörde de vardır ve ölçümlerinde açıkça görülür.' },
      { recap: ['Diyot kontrolsüz bir anahtardır; köprüde her an çapraz iki diyot iletir ve yük akımı hep aynı yönde akar.', 'Yarım dalga: V_ort = V_m/π, V_rms = V_m/2, dalgalanma f; tam dalga: V_ort = 2V_m/π, V_rms = V_m/√2, dalgalanma 2f.', 'V_rms² = V_ort² + V_ac²; dalgalanma faktörü r = √((V_rms/V_ort)² − 1) yarım dalgada ≈ 1,21, tam dalgada ≈ 0,48.', 'Köprüde akım yolunda iki diyot vardır: gerçek çıkış ≈ 2V_m/π − 2V_D.', 'DC voltmetre ortalamayı, true-RMS voltmetre etkin değeri gösterir; ikisinin oranı devrenin türünü ele verir.'] },
      {
        check: [
          { q: 'Tam dalga doğrultulmuş gerilimin RMS’i neden doğrultulmamış sinüsün RMS’iyle aynıdır?', a: 'RMS karenin ortalamasıdır; |v|² = v² olduğundan işaret değiştirmek kareyi değiştirmez. Ortalama ise değişir: sinüste 0, doğrultulmuşta 2V_m/π.' },
          { q: 'Köprüde D1 ve D4 aynı anda iletir. D1 ile D3 neden aynı anda iletemez?', a: 'İkisi aynı kolun (L düğümü) üstü ve altıdır; aynı anda iletseler artı ve eksi çıkış uçları iki diyot düşümüyle birbirine bağlanır. L düğümünün gerilimi ya birini ya diğerini ileri kutuplar.' },
          { q: 'Köprü doğrultucuda diyotun ters tepe gerilimi neden V_m’dir, 2V_m değil?', a: 'Tıkamadaki diyot, iletimdeki diyotla seri yolda kaynağın tepe gerilimine paralel kalır; iletimdeki diyotun düşümü küçüktür, tıkayan diyot ≈ V_m görür.' },
          { q: '5 V’luk bir çıkış için köprü mü yoksa orta uçlu trafo ile iki diyotlu tam dalga mı daha verimlidir? Neden?', a: 'Orta uçlu devrede akım yolunda tek diyot vardır (≈ 0,7 V kayıp); köprüde iki diyot (≈ 1,4 V). Düşük çıkış geriliminde bu fark verimi belirgin etkiler, buna karşılık orta uçlu trafo daha büyük ve pahalıdır.' },
        ],
      },
    ],
  'l26-filtre': [
      { h: 'Neden önemli?' },
      { p: 'Bir önceki dersteki doğrultucunun çıkışı, ortalaması sıfır olmayan ama her 10 ms’de bir sıfıra kadar düşen bir gerilimdi. Bir mikrodenetleyici bununla bir saniye bile çalışamaz; bir ses yükselticisinde ise 100 Hz’lik bu dalgalanma hoparlörden “vınnn” diye bir uğultu olarak duyulur. Neredeyse bütün şebeke beslemeli cihazlarda köprünün hemen arkasında büyük bir elektrolitik kondansatör bulunur. Bu ders o kondansatörün nasıl seçildiğini ve bedelini (darbeli diyot akımı) anlatır.' },
      { box: 'life', text: 'Kondansatörü, musluğun altına konmuş bir su deposu gibi düşün: musluk (doğrultucu) yalnız kısa aralıklarla akar, depo aradaki sürede evi (yükü) besler; seviye biraz düşer, sonra yeniden dolar. Depo büyüdükçe seviye daha az oynar. Benzetmenin bozulduğu yer: depoya su ancak musluğun “basıncı” depodaki seviyeden yüksekken girer. Diyot da yalnız kaynak gerilimi kondansatör geriliminin üstüne çıktığında iletir; bu yüzden doldurma süresi çok kısadır.' },
      { h: 'Tepe doğrultucu' },
      { p: 'Yüke paralel kondansatör, doğrultulmuş gerilim tepeye çıkarken dolar. Kaynak tepeyi geçip düşmeye başlayınca diyotlar **ters kutuplanır** ve kesime gider; bir sonraki tepeye kadar yükü yalnız kondansatör besler. Çıkış, tepe değerin biraz altında testere dişine benzer bir dalgalanma yapar.' },
      { fig: rippleFig, caption: 'Kesikli: filtresiz tam dalga. Düz: kondansatörlü çıkış. Kondansatör yalnız kısa “iletim aralığında” dolar, kalan sürede yüke boşalır.' },
      { h: 'Dalgalanmanın türetilmesi' },
      { steps: ['Diyotlar kesimdeyken kondansatör yükün tek kaynağıdır: i_C = C · dv/dt = −I_yük.', 'Yük akımını sabit kabul et (dalgalanma tepe değerin küçük bir kesridir): dv/dt = −I_yük/C, yani gerilim doğrusal (testere dişi) düşer.', 'Boşalma süresi t_b boyunca toplam düşüş ΔV = I_yük · t_b / C. Bu aslında Q = C·V’nin farkıdır: kondansatörün kaybettiği yük ΔQ = I·t_b.', 'İletim süresi çok kısaysa t_b ≈ T_d = 1/f_d. Tam dalgada f_d = 2f = 100 Hz, yarım dalgada f_d = f = 50 Hz.'] },
      { formula: 'Boşalma (diyotlar kesimde):  i_C = −I_yük  ⇒  ΔV = I_yük · t_boşalma / C\nt_boşalma ≈ T_d = 1/f_d  ⇒  ΔV ≈ I_yük / (f_d · C)', where: 'f_d: dalgalanma frekansı (yarım dalgada f, tam dalgada 2f). Yük akımı yaklaşık sabit ve iletim süresi çok kısa varsayılır; bu yüzden bağıntı **üst sınır** (güvenli taraf) verir.' },
      { formula: 'İletim süresi t_c hesaba katılırsa:  ΔV ≈ I_yük · (T_d − t_c) / C\nİletim açısı (ideal kaynak):  cos θ_c ≈ 1 − ΔV / V_tepe', where: 'Gerçek kaynakta iç direnç ve diyot dirençleri iletim aralığını genişletir; ΔV basit bağıntıdan %25–35 küçük çıkabilir.' },
      { p: 'Çıkışın ortalaması, testere dişinin ortası kabul edilir: V_ort ≈ V_tepe − ΔV/2. Testere dişi (ya da üçgen) bir dalganın RMS’i tepe-tepe değerinin 1/(2√3)’üdür; buradan kondansatörlü doğrultucunun dalgalanma faktörü r ≈ ΔV / (2√3 · V_ort) bulunur. Filtresiz köprüde %48 olan bu oran, makul bir kondansatörle birkaç yüzdeye iner.' },
      { fig: capFig, caption: 'Bu dersin devresinde (I ≈ 0,14 A) kondansatöre göre dalgalanma. Düz çizgi basit üst sınır, kesikli çizgi iletim süresi (2,5 ms) düşülmüş hesap; noktalar simülatörde ölçülen tepe-tepe değerler. ΔV ∝ 1/C: kapasiteyi iki katına çıkarmak dalgalanmayı yarıya indirir.' },
      { h: 'Diyot akımı darbelidir' },
      { p: 'Kondansatörün bir yarı periyotta yüke verdiği yükün (Q = I_yük·T_d) tamamı, kısa iletim aralığında geri konmak zorundadır. Bu yüzden diyot akımının **ortalaması** yük akımına eşitken **tepesi** bunun 5–10 katıdır: I_tepe ≈ I_yük · T_d / t_c mertebesinde. Kondansatör büyüdükçe dalgalanma azalır ama iletim aralığı daralır, darbe sivrilir; trafo ve diyotlar RMS akıma göre seçilir.' },
      { p: 'Tepe akımı kabaca tahmin etmek için yük dengesini kullan: bir yarı periyotta kondansatöre geri konması gereken yük Q = I_yük · T_d’dir. Bu yük, süresi t_c olan yaklaşık yarım sinüs biçimli bir darbeyle taşınırsa Q ≈ (2/π) · I_tepe · t_c olur ve I_tepe ≈ (π/2) · I_yük · T_d / t_c bulunur. t_c, T_d’nin dörtte biri civarındaysa tepe akım yük akımının ≈ 6 katıdır. Trafonun sargısı ve diyotlar bu darbelerin **RMS** değeriyle ısınır; RMS, ortalamadan çok daha büyüktür.' },
      { table: { head: ['Büyüklük', 'Bağıntı', 'Bu devre'], rows: [['Tepe gerilim', 'V_m − 2V_D − I·R_kaynak', '≈ 15 V'], ['Yük akımı', 'V_ort / R', '≈ 0,14 A'], ['Dalgalanma (üst sınır)', 'I / (2f·C)', `≈ ${fmt(DV2)} V`], ['Dalgalanma (t_c = 2,5 ms)', 'I·(T_d − t_c)/C', `≈ ${fmt(DV2B)} V`]] } },
      {
        example: {
          title: 'Örnek 1: Kondansatör seçimi',
          q: '9 V (RMS) trafo, köprü ve 0,5 A’lik yük. Dalgalanma en çok 1 V tepe-tepe olsun. Kapasiteyi ve dayanma gerilimini seç.',
          given: ['I = 0,5 A', 'f_d = 100 Hz', 'ΔV ≤ 1 V', 'V_m = 9·√2'],
          steps: [`C ≥ I/(f_d · ΔV) = 0,5 / (100 · 1) = ${fmt(E2_CMIN, 0)} µF.`, `Standart üst değer: ${E2_C} µF. Bu değerle üst sınır ΔV ≈ 0,5/(100 · ${fmt(E2_C * 1e-6, 4)}) ≈ ${fmt(E2_DVR)} V.`, `Yüksüzken kondansatör tepeye dolar: V_m ≈ ${fmt(E2_VM, 1)} V. Güvenlik payıyla 1,5 · V_m ≈ ${fmt(E2_VR, 1)} V.`, 'Standart dayanma gerilimi: 25 V. Elektrolitiğin toleransı ±%20 olabildiği için kapasiteyi de bir üst değere yuvarlamak iyi bir alışkanlıktır.'],
          result: `${E2_C} µF / 25 V; dalgalanma ≈ ${fmt(E2_DVR)} V (üst sınır).`,
          verify: [E2_CMIN, 5000, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Bu devrede C = 1000 µF olsaydı',
          q: 'Dersin devresinde (12 V, köprü, 100 Ω, I ≈ 0,14 A) 470 µF yerine 1000 µF kullanılsaydı dalgalanma ne olurdu? İki bağıntıyla da hesapla.',
          given: ['I = 0,14 A', 'T_d = 10 ms', 't_c ≈ 2,5 ms', 'C = 1000 µF'],
          steps: [`Üst sınır: ΔV ≈ I/(f_d·C) = 0,14 / (100 · 0,001) = ${fmt(E2B_DV)} V.`, `İletim süresi düşülürse: ΔV ≈ 0,14 · 7,5 ms / 1000 µF ≈ ${fmt(E2B_DVC)} V.`, `Simülatörde bu değişiklikle ölçülen tepe-tepe dalgalanma ≈ ${fmt(SIM2[1][1])} V’tur: düzeltilmiş hesap gerçeğe çok daha yakındır.`],
          result: `≈ ${fmt(E2B_DVC)} V (üst sınır ${fmt(E2B_DV)} V). Yine de 0,6 V hedefinin üstünde; daha büyük bir kondansatör gerekir.`,
          verify: [E2B_DVC, 1.05, 0.001],
        },
      },
      {
        example: {
          title: 'Örnek 3: Filtrenin dalgalanma faktörü',
          q: 'Kondansatörlü bir köprünün çıkışı 12 V ortalama, 1,2 V tepe-tepe testere dişi dalgalanmaya sahip. Dalgalanma faktörü nedir, filtresiz köprüyle karşılaştır.',
          steps: ['Testere dişinin RMS’i: V_ac,rms = ΔV/(2√3) = 1,2 / 3,464 ≈ 0,346 V.', `r = V_ac,rms / V_ort ≈ 0,346 / 12 ≈ ${fmt(E2C_R, 4)}.`, `Filtresiz tam dalga: r ≈ ${fmt(RF_FULL, 3)}.`],
          result: `r ≈ %${fmt(E2C_R * 100, 1)}: kondansatör dalgalanma oranını kabaca ${fmt(RF_FULL / E2C_R, 0)} kat azaltmış.`,
          verify: [E2C_R, 0.02887, 0.001],
        },
      },
      { box: 'tip', text: 'Osiloskop CH2, köprünün eksi ucu ile kondansatör arasındaki **1 Ω şöntü** ölçer: 1 V = 1 A. Şönt toprağın “öbür tarafında” kaldığı için darbeler ekranda **aşağı doğru** görünür; tepe akımı CH2’nin tepe-tepe (Vpp) değeridir.' },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Elektrolitik kondansatörün dayanma gerilimini RMS’e göre seçmek. Yüksüz çıkış **tepe** değere (V_m ≈ 17 V) dolar; 16 V’luk kondansatör patlar. Kural: V_anma ≥ 1,5 × V_m. Anahtar açılırken boş kondansatörün çektiği ilk akım (inrush) da sigorta ve diyot seçiminde hesaba katılır; bu simülasyonda sınırlayıcı eleman olarak yalnız kaynak direnci ve şönt vardır.' },
      { box: 'mistake', text: 'Yarım dalga devrede tam dalga bağıntısını kullanmak. ΔV ≈ I/(f_d·C) içindeki f_d dalgalanma frekansıdır: köprüde 100 Hz, tek diyotta 50 Hz. Yanlış frekansla seçilen kondansatör gerekenin yarısı olur ve dalgalanma iki katına çıkar.' },
      { box: 'note', text: 'Simülatördeki kondansatör idealdir: eşdeğer seri direnç (ESR) ve dalgalanma akımı ısınması **modellenmez**. Gerçek elektrolitiğin veri sayfası bir “ripple current” sınırı verir; tepe doğrultucudaki darbeli akım bu sınırı kolayca aşar ve kondansatörün ömrünü kısaltır. ESR, dalgalanmanın üstüne her darbede küçük bir sıçrama da ekler. Ayrıca simülasyonun zaman adımı bu devrede 0,5 ms’dir; ≈ 2,5 ms’lik akım darbesi yalnız birkaç örnekle çizilir, bu yüzden genişliği ve tepesi kabaca okunur.' },
      { recap: ['Kondansatör tepeye dolar, diyotlar kesimdeyken yükü tek başına besler; çıkış testere dişi gibi dalgalanır.', 'ΔV = I·t_b/C, Q = C·V’den gelir; t_b ≈ 1/f_d alınırsa ΔV ≈ I/(f_d·C) üst sınırı bulunur.', 'İletim süresi düşülünce ΔV ≈ I·(T_d − t_c)/C; ölçüme daha yakındır.', 'Diyot akımı kısa ve sivri darbelerdir: ortalaması I_yük, tepesi bunun birkaç katı; trafo ve diyotlar RMS akıma göre seçilir.', 'Kondansatör dayanma gerilimi ≥ 1,5·V_m, kapasitesi en büyük yük akımına göre seçilir.'] },
      {
        check: [
          { q: 'Kondansatör gerilimi neden tepe değere yakın kalır da kaynakla birlikte sıfıra inmez?', a: 'Kaynak gerilimi kondansatör geriliminin altına düşünce diyotlar ters kutuplanır ve kondansatörü kaynaktan ayırır; kondansatör yalnız yük üzerinden yavaşça boşalır.' },
          { q: 'Kapasiteyi on kat büyütmek dalgalanmayı ve diyot tepe akımını nasıl etkiler?', a: 'Dalgalanma yaklaşık on kat küçülür; ancak iletim aralığı daralır ve aynı yük daha kısa sürede verilir: tepe akım ve RMS akım artar, açılıştaki ilk dolma akımı da büyür.' },
          { q: 'ΔV ≈ I/(f_d·C) neden gerçek dalgalanmadan büyük çıkar?', a: 'Kondansatörün bütün yarı periyot boyunca boşaldığını varsayar; gerçekte iletim aralığında kaynak yükü besler, boşalma süresi T_d − t_c’dir.' },
          { q: 'Kondansatörlü doğrultucuda çıkış ortalaması 20 V, dalgalanma 3 V tepe-tepe. Çıkışın en küçük değeri yaklaşık kaçtır ve bu neden önemlidir?', a: 'Ortalama testere dişinin ortası: en küçük değer ≈ 20 − 1,5 = 18,5 V. Arkasındaki regülatör, girişin bu en düşük anında bile çalışabilmelidir (26.4).' },
        ],
      },
    ],
  'l26-scr': [
      { h: 'Neden önemli?' },
      { p: 'Duvardaki ışık dimmeri, matkabın hız tetiği, elektrikli ocağın kademe ayarı, büyük motorların yumuşak yol vericileri ve kıtalar arası yüksek gerilim DC hatları aynı fikre dayanır: anahtarı her yarı periyotta **ne zaman** kapatacağını seçerek yüke giden ortalama gücü ayarlamak. Diyotlu doğrultucunun çıkışı kaynakla sabitti; tristörle bu çıkış neredeyse kayıpsız olarak sıfırdan en büyük değere kadar ayarlanabilir. Direnç ya da reostayla aynı işi yapmak, fazla gücü ısıya çevirmek demektir.' },
      { h: 'Tristör: kapıdan açılan, kendiliğinden kapanan anahtar' },
      { p: 'SCR dört katmanlı (PNPN) bir elemandır. Anot katoda göre pozitifken bile **kapıya akım verilmeden iletmez** (ileri tıkama). Kapı akımı I_GT’yi aşınca iletime geçer ve **kilitlenir**: kapı sinyali kesilse de anot akımı tutma akımının (I_H) altına inene kadar iletimde kalır. AC devrede akım her yarı periyodun sonunda kendiliğinden sıfıra indiği için tristör kendi kendine söner: **doğal (hat) komütasyonu**.' },
      { p: 'Kilitlenmenin nedeni iç yapıdadır. PNPN katmanları, birbirine bağlı bir PNP ve bir NPN transistör gibi düşünülebilir: birinin kollektör akımı diğerinin baz akımıdır. Kapıdan küçük bir akım girince NPN iletir, PNP’yi sürer; PNP’nin akımı NPN’in bazını daha da besler. İki transistörün akım kazançlarının toplamı (α₁ + α₂) 1’e ulaşınca bu pozitif geri besleme kendini sürdürür ve kapıya artık gerek kalmaz. Anot akımı tutma akımının altına inince kazançlar düşer, döngü kırılır ve eleman söner.' },
      { table: { head: ['Büyüklük', '2N5060 (bu modelde)', 'Anlamı'], rows: [['I_GT', '0,2 mA', 'Tetikleme için gereken en küçük kapı akımı'], ['I_H', '5 mA', 'İletimin sürmesi için en küçük anot akımı'], ['V_T', '≈ 0,9 V', 'İletimdeki gerilim düşümü'], ['I_T(maks)', '0,8 A', 'En büyük anot akımı']] } },
      { h: 'Faz kontrolü' },
      { p: 'Kapı darbesi pozitif alternansın başından **α** kadar geciktirilirse yük, sinüsün yalnız α…180° arasındaki dilimini görür. α büyüdükçe dilim küçülür: ortalama gerilim kesintisiz (ve neredeyse kayıpsız) ayarlanır.' },
      { fig: phaseFig, caption: 'α = 90° için yük gerilimi: tristör alternansın ortasında tetiklenir, sıfır geçişinde söner; negatif alternansı tıkar.' },
      { box: 'tip', text: 'α bir açıdır ama osiloskopta zaman olarak görülür: 50 Hz’te bir periyot 20 ms = 360° olduğundan t_α = (α/360°) · 20 ms, yani her 1 ms gecikme 18°’dir. α = 90° → 5 ms, α = 60° → 3,33 ms. Gecikme hep pozitif alternansın başladığı sıfır geçişinden ölçülür.' },
      { steps: ['Dirençli yükte tristör iletirken v_yük = v_kaynak = V_m·sin θ (V_T ihmal), iletmezken v_yük = 0.', 'Tristör α’da tetiklenir, akım θ = π’de sıfıra iner ve söner; negatif alternansta ters kutuplu olduğu için tıkar.', 'V_ort = (1/2π) ∫_α^π V_m sin θ dθ = (V_m/2π)·[−cos θ]_α^π = (V_m/2π)·(1 + cos α).', 'V_rms² = (1/2π) ∫_α^π V_m² sin²θ dθ = (V_m²/4π)·[θ − sin 2θ/2]_α^π = (V_m²/4π)·(π − α + sin 2α/2).', 'Karekök alıp düzenle: V_rms = (V_m/2)·√(1 − α/π + sin 2α/2π). α = 0 koyunca yarım dalganın V_m/2 değeri geri gelir: sağlama.'] },
      { formula: 'V_ort = (1/2π) ∫_α^π V_m·sin θ dθ = V_m · (1 + cos α) / 2π\nV_rms = (V_m / 2) · √( 1 − α/π + sin 2α / 2π )', where: 'Dirençli yük, yarım dalga. α = 0 → kontrolsüz doğrultucu (V_m/π); α = 180° → sıfır. Tam dalga kontrollü köprüde ortalama iki katıdır: V_m(1 + cos α)/π.' },
      { fig: alphaFig, caption: 'Tetikleme açısına göre normalize ortalama ve RMS çıkış. Eğriler doğrusal değildir: α = 90° ortalamayı yarıya, **gücü** (V_rms²) de yarıya indirir.' },
      { table: { head: ['α', 'V_kayma (bu tezgâh)', 'V_ort (ideal)', 'V_rms (ideal)', 'P (220 Ω)'], rows: SCR_ROWS } },
      { h: 'Rampa–eşik tetikleme' },
      { p: `Endüstriyel tetikleme devreleri şebekeyle eşzamanlı bir **rampa** üretir ve bunu bir kontrol gerilimiyle karşılaştırır; rampa eşiği geçtiği an kapı darbesi verilir. Bu tezgâhta rampa üreteci 100 Hz testere dişidir (her yarı periyotta ${fmt(-SAW_A, 1)} V’tan +${fmt(SAW_A, 1)} V’a, üstüne DC kayma). Kapı direnci 2 kΩ olduğundan tristör, rampa ≈ **1,0 V**’u (0,2 mA · 2,05 kΩ + V_GK) geçince tetiklenir:` },
      { formula: 'α ≈ 180° · (1,0 V − V_kayma + 4,5 V) / 9 V = 20° · (5,5 V − V_kayma)', where: 'V_kayma: jeneratörün “DC kayma” ayarı. 5,5 V → α = 0°;  3,25 V → 45°;  1,0 V → 90°;  −0,5 V → 120°. Jeneratörün GND ucu katoda bağlıdır (yüzen, yalıtılmış kapı sürücüsü).' },
      {
        example: {
          title: 'Örnek 1: Isıtıcının gücünü ayarlamak',
          q: '230 V’ta 1 kW çeken bir rezistans, yarım dalga tristör devresiyle α = 60°’de sürülüyor. Isıtıcının gücü kaç watt olur?',
          given: ['V_m = 230·√2', 'R = 230²/1000', 'α = 60°'],
          steps: [`R = 230² / 1000 ≈ ${fmt(E3_R, 1)} Ω, V_m ≈ ${fmt(E3_VM, 0)} V.`, `V_rms = (V_m/2)·√(1 − 1/3 + sin 120°/2π) ≈ ${fmt(E3_VM / 2, 1)} · √(0,667 + 0,138) ≈ ${fmt(E3_VRMS, 1)} V.`, `P = V_rms² / R ≈ ${fmt(E3_P, 0)} W.`],
          result: `≈ ${fmt(E3_P, 0)} W. Yarım dalga devre α = 0’da bile yalnız 500 W verebilir; tam güç için iki yönlü kontrol (triyak) gerekir.`,
          verify: [E3_P, 401.7, 0.002],
        },
      },
      {
        example: {
          title: 'Örnek 2: Bu tezgâhta α = 60°',
          q: 'Dersin devresinde (24 V, 220 Ω) α = 60° için rampa üretecinin DC kayması ne olmalı, ideal ortalama çıkış kaç volt olur?',
          given: ['α ≈ 20° · (5,5 V − V_kayma)', `V_m ≈ ${fmt(VM1)} V`],
          steps: [`V_kayma = 5,5 − 60/20 = ${fmt(E3_OFF60, 1)} V.`, `V_ort = V_m·(1 + cos 60°)/2π = ${fmt(VM1)} · 1,5 / 6,283 ≈ ${fmt(scrAvg(60))} V.`, `Simülatörde bu ayarla ≈ 7,9 V ölçülür: V_T ≈ 0,9 V’luk iletim düşümü ve 4,5°’lik zaman adımı ≈ %3 eksik okutur.`],
          result: `V_kayma = ${fmt(E3_OFF60, 1)} V, V_ort ≈ ${fmt(scrAvg(60))} V (ideal).`,
          verify: [scrAvg(60), 8.103, 0.001],
        },
      },
      {
        example: {
          title: 'Örnek 3: İstenen çıkıştan α’yı bulmak',
          q: 'Aynı devrede yük üzerinde 6 V ortalama isteniyor. Tetikleme açısı ve DC kayma ne olmalı?',
          steps: [`1 + cos α = 2π · 6 / V_m ⇒ cos α = ${fmt(E3_COS, 3)}.`, `α = arccos(${fmt(E3_COS, 3)}) ≈ ${fmt(E3_A6, 1)}°.`, `V_kayma = 5,5 − ${fmt(E3_A6, 1)}/20 ≈ ${fmt(E3_OFF6, 2)} V.`],
          result: `α ≈ ${fmt(E3_A6, 1)}°, V_kayma ≈ ${fmt(E3_OFF6, 2)} V. Bağıntı doğrusal olmadığı için kapalı çevrim denetleyiciler ya cos α’yı ters çevirir ya da ölçülen çıkışa göre α’yı düzeltir.`,
          verify: [E3_A6, 83.64, 0.002],
        },
      },
      { box: 'tip', text: 'Simülasyonun zaman adımı bu devrede 0,25 ms’dir (50 Hz’te 4,5°): tetikleme anı bir sonraki adıma yuvarlanır. Ayrıca iletimde V_T ≈ 0,9 V düşer. Bu iki etki yüzünden ölçülen değerler ideal bağıntıdan birkaç yüzde (en çok ≈ %8) sapabilir.' },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Endüktif yükte (motor, bobin) akım gerilimden geç sıfırlanır; tristör negatif alternansın içine kadar iletir ve ortalama gerilim düşer. Çözüm yüke ters paralel **serbest geçiş diyotudur**. İki yönlü AC kontrol (dimmer) için triyak ya da ters paralel iki tristör kullanılır; RMS bağıntısı aynıdır, katsayı V_m/√2 olur.' },
      { box: 'mistake', text: 'Tristörün tetiklenmesi için kapı akımının yeterli olduğunu sanmak. Tetikleme anında anot katoda göre **pozitif** olmalıdır; negatif alternansta gelen kapı darbesi boşa gider. Bir de kapı darbesi, anot akımı mandallama akımını (I_L, genellikle I_H’nin 2–3 katı) aşana kadar sürmelidir; çok kısa darbe endüktif yükte tristörü açamaz.' },
      { box: 'note', text: 'Simülatördeki tristör modeli sadedir: kapı akımı 0,2 mA’i aşıp anot–katot gerilimi pozitifken iletime geçer, anot akımı 5 mA’in altına inince anında söner. Mandallama akımı (I_L), söndürme süresi (t_q) ve hızlı gerilim yükselmesiyle (dv/dt) kendiliğinden tetiklenme **modellenmez**. Gerçek devrelerde dv/dt tetiklenmesine karşı tristöre paralel RC “snubber” konur. Faz kontrolünün dik kenarı şebekeye harmonik akım ve elektromanyetik gürültü basar; bu yüzden dimmerlerde küçük bir LC süzgeç bulunur.' },
      { recap: ['Tristör kapı akımıyla açılır, kilitlenir; anot akımı I_H’nin altına inince söner. AC’de bu doğal olarak her yarı periyot sonunda olur.', 'Kilitlenme, iç PNP–NPN çiftinin pozitif geri beslemesidir (α₁ + α₂ → 1).', 'Yarım dalga dirençli yük: V_ort = V_m(1 + cos α)/2π, V_rms = (V_m/2)·√(1 − α/π + sin 2α/2π); ikisi de α’nın doğrusal olmayan fonksiyonudur.', 'Rampa–eşik karşılaştırması α’yı bir kontrol gerilimine bağlar; bu tezgâhta α ≈ 20° · (5,5 V − V_kayma).', 'Faz kontrolü verimlidir ama dik kenarları harmonik ve gürültü üretir.'] },
      {
        check: [
          { q: 'α = 90°’de ortalama gerilim yarıya iniyor. Yükteki güç de yarıya mı iner, yoksa dörtte bire mi? Neden?', a: 'Yarıya iner. Güç V_rms²/R’dir; V_rms² ∝ 1 − α/π + sin 2α/2π = 0,5. Ortalamanın karesine bakmak (dörtte bir) yanlıştır, çünkü dalga sinüs dilimidir, DC değildir.' },
          { q: 'Kapı sinyali tetiklemeden 1 ms sonra kesilse çıkış dalga biçimi değişir mi?', a: 'Hayır. Tristör kilitlenmiştir; anot akımı alternansın sonunda tutma akımının altına inene kadar iletir.' },
          { q: 'Rampa üretecinin frekansı neden şebekenin iki katıdır (100 Hz)?', a: 'Rampa her yarı periyotta baştan başlamalıdır ki tetikleme her pozitif alternansta aynı açıda olsun; şebekeyle eşzamanlı olması α’nın kaymasını önler.' },
          { q: 'Bu devrede 220 Ω yerine 100 kΩ’luk bir yük bağlansa tristör düzgün çalışır mı?', a: 'Hayır. Tepe akım ≈ 34 V / 100 kΩ ≈ 0,34 mA, tutma akımı 5 mA’in çok altında kalır; tristör kilitlenemez ve yalnız kapı akımı varken iletir.' },
        ],
      },
    ],
  'l26-isil': [
      { h: 'Neden önemli?' },
      { p: 'Arduino’yu 12 V’luk bir adaptörle besleyip birkaç sensör ve bir modül bağladığında kart üzerindeki regülatörün parmak yakacak kadar ısındığını fark etmiş olabilirsin. Bu bir arıza değil, doğrusal regülatörün çalışma ilkesinin doğal sonucudur. Isıyı hesaplayamayan tasarımcı ya her şeyi büyük soğutucularla doldurur ya da sahada aralıklı kapanan, kısa ömürlü cihazlar üretir. Bu derste kaybın nereden geldiğini, sıcaklığın nasıl hesaplandığını ve kaybı azaltmanın gerçek yolunu göreceksin.' },
      { h: 'Kayıp nerede?' },
      { p: 'Doğrusal regülatör, giriş ile çıkış arasına **seri** bağlı bir transistörün direncini sürekli ayarlar. Yük akımının tamamı bu transistörden geçer; üzerindeki gerilim farkı ısıya dönüşür. 26.2’deki doğrultucunun dalgalı çıkışını tertemiz DC’ye çevirmenin bedeli budur.' },
      { formula: 'P_D = (V_g − V_ç) · I_g + V_g · I_Q  ≈  (V_g − V_ç) · I_yük\nη = P_ç / P_g = V_ç·I / (V_g·I) ≈ V_ç / V_g', where: 'V_g: regülatör girişinin **ortalaması**. I_g: regülatörden geçen akım; yük akımına ek olarak ayar bölücüsünün (R1 + R2) akımını da içerir, bu devrede 5 V / 960 Ω ≈ 5 mA. I_Q: entegrenin kendi besleme akımı (LM317’de ADJ akımı ≈ 50 µA mertebesinde). Verim yalnız gerilim oranına bağlıdır; akımdan bağımsızdır.' },
      { p: `Bu devrede LM317 çıkışı V_ç = 1,25·(1 + R2/R1) = 1,25·(1 + 720/240) = **5 V**, yük 25 Ω → I = ${fmt(IO4, 1)} A. Kaynak 24 V iken filtre çıkışı ≈ ${fmt(VIN4, 1)} V: P_D ≈ ${fmt(P4, 1)} W, verim yalnız %${fmt((VO4 / VIN4) * 100, 0)}.` },
      { fig: lossFig, caption: 'Bu devrede (5 V, 0,2 A) regülatör kaybının giriş gerilimiyle değişimi. Kayıp, girişin çıkışı aştığı her volt için 0,2 W artar. Sol sınır (5 V + ≈ 1,6 V düşüm) regülatörün çalışabildiği en düşük giriştir.' },
      { h: 'LM317 çıkışını nasıl ayarlar?' },
      { steps: ['LM317, OUT ile ADJ bacakları arasında sabit V_ref = 1,25 V tutar.', 'Bu gerilim R1 (OUT–ADJ) üzerinde durur: I_1 = 1,25 V / R1. 240 Ω için ≈ 5,2 mA.', 'ADJ bacağından çok küçük bir akım (I_ADJ ≈ 50 µA) çıkar; I_1 ile birlikte R2’den toprağa akar.', 'V_ç = V_ref + (I_1 + I_ADJ)·R2 = 1,25·(1 + R2/R1) + I_ADJ·R2. Son terim birkaç on mV’tur ve çoğu zaman ihmal edilir.'] },
      { h: 'Isıl direnç: ısının Ohm yasası' },
      { fig: thermFig, caption: 'Isıl eşdeğer devre: güç “akım”, sıcaklık “gerilim”, ısıl direnç θ (°C/W) “direnç” gibidir.' },
      { p: 'Analojinin gerekçesi: kararlı durumda iki nokta arasındaki ısı akışı sıcaklık farkıyla orantılıdır, P = ΔT/θ. Bu tıpkı I = ΔV/R gibidir. Isı jonksiyondan (silisyum yonga) kılıfa, kılıftan soğutucuya, soğutucudan havaya tek bir yoldan sırayla geçtiği için ısıl dirençler seri dirençler gibi toplanır. Benzetmenin bozulduğu yer: elektrik akımı anında oturur, ısı ise kütleleri önce ısıtmak zorundadır. Bir soğutucunun ısıl zaman sabiti dakikalar mertebesindedir; formül yalnız ısınma tamamlandıktan sonraki **kararlı** sıcaklığı verir.' },
      { formula: 'Soğutucusuz:  T_J = T_A + P_D · θ_JA\nSoğutuculu:   T_J = T_A + P_D · (θ_JC + θ_CS + θ_SA)   ⇒   θ_SA ≤ (T_J,maks − T_A)/P_D − θ_JC − θ_CS', where: `LM317 (TO-220): θ_JA ≈ ${TJA} °C/W, θ_JC ≈ ${TJC} °C/W, T_J,maks = 125 °C. θ_CS ≈ ${TCS} °C/W (termal macun / izolatör). T_A: ortam sıcaklığı.` },
      { table: { head: ['Kılıf', 'θ_JA (soğutucusuz)', '25 °C ortamda en çok güç (T_J = 125 °C)'], rows: [['TO-92', '≈ 200 °C/W', '0,5 W'], ['TO-220', '≈ 50 °C/W', '2 W'], ['TO-220 + 10 °C/W soğutucu', '≈ 16 °C/W', '≈ 6 W'], ['TO-3 + büyük soğutucu', '≈ 4 °C/W', '≈ 25 W']] } },
      { h: 'Düşüm (dropout) sınırı' },
      { p: 'Kaybı azaltmanın yolu V_g’yi düşürmektir, ama regülatörün çalışabilmesi için girişin **en düşük anında bile** (dalgalanmanın vadisinde) V_ç + V_düşüm kadar olması gerekir. LM317’de V_düşüm ≈ 2 V (bu modelde ≈ 1,6 V). Tasarım kuralı: V_g,min = V_tepe − ΔV ≥ V_ç + V_düşüm. Daha da düşük kayıp için düşük düşümlü (LDO) regülatör ya da anahtarlamalı dönüştürücü (19.3) seçilir.' },
      { table: { head: ['Yöntem', 'Kayıp nereden gelir?', 'Tipik verim (12 V → 5 V)', 'Ne zaman seçilir?'], rows: [['Doğrusal (LM317, 7805)', '(V_g − V_ç)·I, seri transistör', `≈ %${fmt((5 / 12) * 100, 0)}`, 'Küçük akım, düşük gürültü, basitlik'], ['LDO (düşük düşümlü)', 'Aynı; ama V_g çıkışa çok yaklaşabilir', 'V_g ≈ V_ç + 0,3 V ise yüksek', 'Pil beslemeli, giriş çıkışa yakın'], ['Anahtarlamalı (buck)', 'Anahtarlama ve iletim kayıpları', '%85–95', 'Büyük akım, büyük gerilim farkı']] } },
      {
        example: {
          title: 'Örnek 1: Soğutucu gerekir mi?',
          q: '12 V adaptörden 5 V, 0,3 A üreten TO-220 kılıflı doğrusal regülatör, 35 °C’lik bir kutunun içinde. Soğutucusuz çalışır mı? Çalışmazsa soğutucunun θ_SA değeri en çok kaç olmalı?',
          given: ['V_g = 12 V', 'V_ç = 5 V', 'I = 0,3 A', `θ_JA = ${TJA} °C/W`, `θ_JC = ${TJC}, θ_CS = ${TCS} °C/W`, 'T_A = 35 °C'],
          steps: [`P_D = (12 − 5) · 0,3 = ${fmt(E4_P, 1)} W.`, `Soğutucusuz: T_J = 35 + ${fmt(E4_P, 1)} · 50 = ${fmt(E4_TJ, 0)} °C > 125 °C: çalışmaz, ısıl koruma devreye girer.`, `θ_SA ≤ (125 − 35)/${fmt(E4_P, 1)} − 5 − 1 ≈ ${fmt(E4_SA, 1)} °C/W.`],
          result: `Soğutucu şart; θ_SA ≤ ${fmt(E4_SA, 1)} °C/W olan küçük bir kanatlı soğutucu yeter. Ortam sıcaklığı yükseldikçe izin verilen θ_SA hızla küçülür.`,
          verify: [E4_TJ, 140, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: LM317 ile 3,3 V',
          q: 'R1 = 240 Ω ile 3,3 V çıkış için R2 ne olmalı? Standart değere yuvarlayınca çıkış kaç volt olur (I_ADJ = 50 µA)?',
          steps: [`R2 = R1 · (V_ç/1,25 − 1) = 240 · (2,64 − 1) ≈ ${fmt(E4_R2, 1)} Ω.`, 'E12 serisinde en yakın değer 390 Ω.', `V_ç = 1,25 · (1 + 390/240) + 50 µA · 390 Ω ≈ ${fmt(E4_VO, 3)} V.`],
          result: `R2 = 390 Ω, V_ç ≈ ${fmt(E4_VO, 2)} V. I_ADJ terimi (≈ 20 mV) yuvarlama hatasını neredeyse tam kapatıyor.`,
          verify: [E4_VO, 3.3, 0.01],
        },
      },
      {
        example: {
          title: 'Örnek 3: En küçük trafo gerilimi',
          q: 'Dersin devresinde (köprü, 1000 µF, 5 V çıkış, 0,2 A) regülasyonun bozulmaması için trafonun RMS gerilimi en az ne olmalı? 9 V’luk standart trafoyla kayıp ne olur?',
          given: ['V_düşüm ≈ 1,6 V (bu model)', '2V_D ≈ 1,5 V', 'ΔV ≈ I/(f_d·C)'],
          steps: [`Üst sınır dalgalanma: ΔV ≈ 0,2 / (100 · 0,001) = ${fmt(E4_DV, 1)} V.`, 'Vadi koşulu: V_m − 2V_D − ΔV ≥ V_ç + V_düşüm.', `V_rms ≥ (5 + 1,6 + 1,5 + ${fmt(E4_DV, 1)}) / √2 ≈ ${fmt(E4_VMIN, 2)} V.`, `9 V trafo: V_g ≈ 9·√2 − 1,5 − ΔV/2 ≈ ${fmt(E4_VG9, 1)} V, P_D ≈ (${fmt(E4_VG9, 1)} − 5) · 0,2 ≈ ${fmt(E4_P9, 2)} W.`],
          result: `En az ≈ ${fmt(E4_VMIN, 1)} V; 9 V’luk trafo ≈ ${fmt(E4_P9, 1)} W kayıpla soğutucusuz çalışabilir. (Simülatörde 9 V ile ≈ 1,1 W ölçülür: gerçek dalgalanma üst sınırdan küçüktür.)`,
          verify: [E4_VMIN, 7.142, 0.002],
        },
      },
      { box: 'tip', text: 'Bu simülasyon jonksiyon sıcaklığını **modellemez**; yalnız harcanan gücü hesaplar ve 1,5 W’ın üstünde “soğutucu gerekir” uyarısı verir. T_J ve soğutucu hesabı bu derste elle yapılır. Gerçek LM317 ≈ 150–170 °C’de kendini kapatan ısıl korumaya sahiptir: aşırı ısınan regülatörün çıkışı aralıklı olarak düşer.' },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Kaybı ortalama yerine tepe giriş gerilimiyle ya da trafonun RMS değeriyle hesaplamak. Regülatör girişi, filtre kondansatöründeki **ortalama** gerilimdir: osiloskopta ≈ V_maks − Vpp/2.' },
      { box: 'mistake', text: 'Soğutucunun kaybı azalttığını sanmak. Soğutucu yalnız θ’yı küçültür, yani aynı kaybı daha düşük sıcaklıkta taşır; harcanan güç (V_g − V_ç)·I olarak aynen kalır ve kaynaktan çekilir. Pil beslemeli bir cihazda bu güç doğrudan pil ömründen gider.' },
      { box: 'mistake', text: 'Isıl direnç zincirinde θ_CS’yi unutmak. Kılıf ile soğutucu arasındaki hava boşluğu termal macun olmadan birkaç °C/W ekleyebilir; yalıtkan mika pul kullanılıyorsa bu değer daha da büyür. Küçük görünen bu terim, birkaç watt’ta 5–10 °C fark eder.' },
      { recap: ['Doğrusal regülatör seri bir transistörle fazla gerilimi “yakar”: P_D ≈ (V_g − V_ç)·I, η ≈ V_ç/V_g.', 'LM317: V_ç = 1,25·(1 + R2/R1) (+ I_ADJ·R2); R1 üzerindeki 1,25 V sabittir.', 'Isıl Ohm yasası: T_J = T_A + P_D·Σθ; seri ısıl dirençler toplanır, formül kararlı durumu verir.', 'Giriş, dalgalanmanın vadisinde bile V_ç + V_düşüm’ün üstünde kalmalıdır; bu koşul trafo gerilimine alt sınır koyar.', 'Kaybı azaltmak (V_g’yi düşürmek, LDO ya da buck seçmek) soğutucu büyütmekten önce gelir.'] },
      {
        check: [
          { q: 'Aynı regülatörde yük akımı iki katına çıkarsa verim ve kayıp nasıl değişir?', a: 'Verim (≈ V_ç/V_g) değişmez; kayıp iki katına çıkar. Ancak filtre dalgalanması da büyüdüğü için vadi gerilimi düşer, düşüm sınırına yaklaşılır.' },
          { q: 'θ_JA = 50 °C/W olan bir kılıfta 25 °C ortamda en çok 2 W harcanabiliyorsa, 50 °C ortamda ne kadar harcanabilir?', a: '(125 − 50)/50 = 1,5 W. İzin verilen güç, sıcaklık payıyla doğru orantılıdır.' },
          { q: 'Regülatörün çıkışında dalgalanma yok ama giriş dalgalanıyor. Bu dalgalanmanın enerjisi nereye gider?', a: 'Seri transistörün üzerindeki gerilim farkı dalgalanmayla birlikte değişir; dalgalanma regülatörün içinde ısıya dönüşür. Regülatör giriş dalgalanmasını bastırmanın bedelini kayıpla öder.' },
          { q: 'LM317’de R1’i 240 Ω yerine 2,4 kΩ, R2’yi 7,2 kΩ seçersen ne olur?', a: 'Oran aynı olduğundan çıkış ideal olarak yine 5 V’tur; ama I_ADJ·R2 terimi on kat büyür (≈ 0,36 V) ve gerçek LM317 hafif yükte en küçük yük akımı (≈ 3,5–10 mA) sağlanmadığı için regülasyonu kaybedebilir.' },
        ],
      },
    ],
  'l26-evirici': [
      { h: 'Neden önemli?' },
      { p: 'Elektrik kesildiğinde bilgisayarı ayakta tutan kesintisiz güç kaynağı, çatıdaki güneş panellerinin ürettiği DC’yi şebekeye veren evirici, elektrikli otomobilin bataryasından motoruna üç fazlı AC üreten sürücü: hepsinin kalbinde, DC baradan anahtarlarla AC üreten bir köprü vardır. 26.1–26.4’te AC’yi DC’ye çevirdik; bu ders yönü tersine çevirir. Ucuz “modifiye sinüs” eviricilerin bazı cihazları neden vızıldattığını ya da ısıttığını da bu dersteki harmonik hesabı açıklar.' },
      { h: 'Evirici (inverter)' },
      { p: 'Evirici, DC’yi AC’ye çevirir: kesintisiz güç kaynakları, güneş paneli eviricileri ve motor sürücülerinin çıkış katıdır. En yalın biçimi **H-köprüdür**: dört anahtarın çapraz çiftleri sırayla kapatılır, yük uçlarındaki gerilim +V_DC ile −V_DC arasında yön değiştirir.' },
      { table: { head: ['Yarı periyot', 'İletimdeki anahtarlar', 'v_yük = v_A − v_B'], rows: [['1.', 'Q1 (A üst) + Q4 (B alt)', '+V_DC'], ['2.', 'Q3 (B üst) + Q2 (A alt)', '−V_DC'], ['Yasak', 'Aynı koldaki üst + alt', 'Kaynak kısa devre (shoot-through)']] } },
      { p: 'Bu tezgâhta her kol bir P-MOSFET (üst) ve bir N-MOSFET’ten (alt) oluşan tamamlayıcı (CMOS) yarım köprüdür; kapıları ortaktır. A kolu 0–12 V kare dalgayla sürülür ve işareti **tersler**; B kolunun kapıları A çıkışına bağlıdır, böylece iki kol her zaman zıt durumdadır.' },
      { p: 'Endüktif yükte akım, gerilim yön değiştirdiği anda yön değiştiremez: bobin akımı bir süre eski yönünde akmaya devam eder ve bu sürede enerji yükten DC kaynağa geri döner. Akım bu aralıkta yeni iletime geçen MOSFET’lerden **ters yönde** geçer. Kanal açıkken MOSFET iki yönde de küçük bir direnç gibi davrandığı için bu ters akım kanaldan akar; gövde diyotu ancak iki anahtarın da kapalı olduğu ölü zamanda iletir. Bu tezgâhta ölü zaman olmadığı için ters akımı kanal taşır.' },
      { h: 'Kare dalganın içindekiler' },
      { steps: ['Kare dalga tek fonksiyondur (v(−t) = −v(t)): Fourier serisinde yalnız sinüs terimleri kalır, b_n = (2/T) ∫₀^T v(t) sin nωt dt.', 'Simetriden yalnız yarım periyodu hesapla ve iki ile çarp: b_n = (4/T) ∫₀^{T/2} V_DC sin nωt dt.', 'İntegral: (4V_DC/T) · [−cos nωt / nω]₀^{T/2} = (4V_DC/T)·(1 − cos nπ)/(nω) = (2V_DC/nπ)·(1 − cos nπ).', 'n tekse cos nπ = −1 → b_n = 4V_DC/(nπ); n çiftse cos nπ = 1 → b_n = 0. Çift harmonikler yarım dalga simetrisi yüzünden yoktur.'] },
      { formula: 'v(t) = (4·V_DC / π) · [ sin ωt + (1/3)·sin 3ωt + (1/5)·sin 5ωt + … ]\nV_rms = V_DC        V₁,tepe = 4·V_DC / π ≈ 1,273·V_DC        V_n,tepe = V₁ / n  (n tek)', where: 'Yarım dalga simetrisi nedeniyle yalnız tek harmonikler vardır. Temel bileşenin RMS’i 0,9·V_DC’dir.' },
      { fig: invFig, caption: 'Kare dalga, temel bileşeni ve ilk üç tek harmoniğin toplamı. Temel bileşenin tepesi V_DC’den **büyüktür** (1,27×).' },
      { formula: 'THD = √(V_rms² − V₁,rms²) / V₁,rms = √(1 − 0,81) / 0,9 ≈ %48,3', where: 'Toplam harmonik bozulma: temel bileşen dışındaki her şeyin RMS’inin temel bileşene oranı. Şebeke bağlantılı eviricilerde akım THD’si %5’in altında istenir.' },
      { h: 'Yük süzgeç gibi davranır' },
      { p: 'Seri R–L yükün empedansı |Z_n| = √(R² + (n·ωL)²) harmonik sırasıyla büyür: n. akım harmoniği I_n = V_n/|Z_n| hem 1/n hem empedans nedeniyle küçülür. Akım, gerilimden çok daha “sinüse yakın” olur. Gerçek eviriciler aynı fikri çok daha yüksek frekansta kullanır: sinüs PWM (SPWM) ile harmonikler anahtarlama frekansının çevresine itilir, küçük bir LC süzgeç onları temizler.' },
      { table: { head: ['Harmonik', 'V_n (tepe)', '|Z_n| (R = 24,5 Ω, L = 100 mH)', 'I_n (tepe)', 'I_n / I_1'], rows: HROWS } },
      { p: 'Tablodaki gerilim harmoniği 3. sırada temel bileşenin %33’üyken, akım harmoniği yalnız %13–14’tür: 3ωL ≈ 94 Ω, R’nin neredeyse dört katı. Gerilim harmonikleri yalnız 1/n ile azalırken akım harmonikleri kabaca 1/n² ile azalır, çünkü hem V_n ∝ 1/n küçülür hem de |Z_n| ≈ nωL büyür. Fiziksel anlamı: bobin hızlı değişime direnir; harmonik ne kadar yüksek frekanslıysa akımda o kadar az iz bırakır.' },
      { h: 'İletim kaybı' },
      { formula: 'P_iletim = I_rms² · R_DS(on)        (her an iki anahtar seri iletimde → toplam 2·I²·R_DS(on))', where: `İletimdeki MOSFET küçük bir direnç gibidir. Bu modelde N-MOSFET için R_DS(on) ≈ 1/(k·(V_GS − V_th)) = 1/(10·(12 − 2)) = ${fmt(RDS5 * 1000, 0)} mΩ, P-MOSFET için ≈ 12,5 mΩ.` },
      {
        example: {
          title: 'Örnek 1: Kare dalgada gücün ne kadarı işe yarar?',
          q: '24 V DC baradan beslenen bir kare dalga evirici 10 Ω’luk bir dirence bağlı. Toplam güç ve temel bileşenin (50 Hz) taşıdığı güç kaç watt?',
          steps: [`V_rms = V_DC = 24 V → P_toplam = 24² / 10 = ${fmt(E5_PT, 1)} W.`, `V₁,rms = 0,9 · 24 = ${fmt(E5_V1, 1)} V → P₁ = ${fmt(E5_V1, 1)}² / 10 ≈ ${fmt(E5_P1, 1)} W.`, `Oran P₁/P_toplam = 0,81 = 8/π²: gücün %19’u harmoniklerdedir.`],
          result: `P_toplam = ${fmt(E5_PT, 1)} W, P₁ ≈ ${fmt(E5_P1, 1)} W. Isıtıcı için fark etmez; bir AC motorda harmonik akımlar tork üretmeden ısı ve titreşim yaratır.`,
          verify: [E5_P1 / E5_PT, 0.81, 1e-6],
        },
      },
      {
        example: {
          title: 'Örnek 2: L = 100 mH’de akım THD’si',
          q: 'Dersin devresinde (12 V, 24 Ω + 0,5 Ω, 50 Hz) L = 100 mH için akımın toplam harmonik bozulmasını harmonikleri tek tek toplayarak hesapla.',
          steps: ['I_n = (4V_DC/nπ) / √(R² + (nωL)²), n tek.', `Tablodan I_1 ≈ ${fmt(harm5(1).i * 1000, 0)} mA, I_3 ≈ ${fmt(harm5(3).i * 1000, 0)} mA, I_5 ≈ ${fmt(harm5(5).i * 1000, 0)} mA, I_7 ≈ ${fmt(harm5(7).i * 1000, 0)} mA…`, 'THD_I = √(I_3² + I_5² + I_7² + …) / I_1. Seriyi yüksek sıralara kadar toplamak gerekir ama terimler hızla küçülür.', `Sonuç: THD_I ≈ %${fmt(E5_THD * 100, 1)}.`],
          result: `≈ %${fmt(E5_THD * 100, 0)}; gerilimin %48’lik THD’sinin üçte biri. Simülatör ≈ %16–17 ölçer: 0,5 ms’lik zaman adımı köşeleri biraz yuvarlar ve ölçüme küçük bir hata katar.`,
          verify: [E5_THD, 0.1493, 0.01],
        },
      },
      {
        example: {
          title: 'Örnek 3: Büyük bir eviricide iletim kaybı',
          q: '48 V baradan 10 A (RMS) çeken bir H-köprü, R_DS(on) = 10 mΩ olan MOSFET’lerle kurulmuş. Toplam iletim kaybı ne kadar, yüke giden güce göre büyük mü?',
          steps: ['Her an iki anahtar seri iletimde: P = 2 · I_rms² · R_DS(on).', `P = 2 · 10² · 0,010 = ${fmt(E5_PC, 1)} W.`, `Temel bileşenin yüke verdiği güç (cos φ = 1 kabulüyle) ≈ 0,9 · 48 · 10 = ${fmt(E5_PL, 0)} W.`],
          result: `İletim kaybı ≈ ${fmt(E5_PC, 1)} W, yük gücünün yalnız %${fmt((E5_PC / E5_PL) * 100, 1)}’i. Gerçek eviricide anahtarlama kayıpları ve sürücü kaybı bunun üstüne eklenir.`,
          verify: [E5_PC, 2, 1e-9],
        },
      },
      { box: 'tip', text: 'Yük gerilimi iki kol arasında (A–B) ölçülür; ikisi de toprağa göre hareket eder. Simülasyondaki osiloskop yalıtılmıştır, GND ucu B düğümüne bağlanabilir. Gerçek, toprak referanslı bir osiloskopla bunu yapmak B kolunu kısa devre eder: **fark (diferansiyel) prob** kullanılır.' },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Ölü zamanı (dead-time) unutmak. Gerçek MOSFET’lerin kapanması onlarca–yüzlerce ns sürer; üst ve alt anahtar aynı anda komut değiştirirse kısa bir an ikisi birden iletir ve kaynak kısa devre olur. Sürücüler bu yüzden geçişlerde iki anahtarı da kısa süre kapalı tutar. Anahtarlama kayıpları (P_sw ≈ ½·V·I·(t_r + t_f)·f) ve ölü zaman bu simülasyonda **görülmez**: anahtarlar anında durum değiştirir.' },
      { box: 'mistake', text: 'Temel bileşenin tepesinin V_DC’yi aşamayacağını düşünmek. Kare dalganın Fourier temel bileşeninin tepesi 1,27·V_DC’dir; bu bir çelişki değildir, çünkü harmoniklerin toplamı tepeyi geri “kırpar”. Aynı nedenle bir eviricinin çıkışına LC süzgeç konduğunda, rezonansa yakın durumlarda süzgeç çıkışı V_DC’yi aşabilir.' },
      { box: 'note', text: 'Bu tezgâhta DC kaynak ve bobin idealdir: bobin çekirdeğinin doyumu ve demir kayıpları **modellenmez**, sargı direnci (0,5 Ω) dışında kayıp yoktur. MOSFET’ler kapı işaretine anında uyar, kapı yükü ve sürücü akımı yoktur. Gerçek bir eviricide yüksek akımda bobin doyarsa endüktans aniden düşer ve akım tepeleri sivrilir; tasarımda bobinin doyum akımı tepe akımın üstünde seçilir.' },
      { recap: ['H-köprü çapraz anahtar çiftleriyle yük gerilimini +V_DC ile −V_DC arasında çevirir; aynı koldaki iki anahtar asla birlikte iletmemelidir.', 'Kare dalga: V_rms = V_DC, b_n = 4V_DC/nπ (yalnız tek n), V₁,rms = 0,9·V_DC, THD ≈ %48.', 'R–L yükte |Z_n| sırayla büyür: akım harmonikleri ≈ 1/n² hızla düşer, akım sinüse yaklaşır.', 'Endüktif yükte akım yön değiştirirken enerji kaynağa geri döner; açık MOSFET’in kanalı ters akımı taşıyabilir.', 'İletim kaybı 2·I²·R_DS(on); anahtarlama kaybı ve ölü zaman gerçek devrede eklenir, bu simülasyonda görülmez.'] },
      {
        check: [
          { q: 'Kare dalganın RMS’i neden doğrudan V_DC’dir, hesap gerektirmez?', a: 'Gerilim her an ya +V_DC ya −V_DC’dir; karesi her an V_DC²’dir, ortalaması da V_DC², karekökü V_DC.' },
          { q: 'Kare dalgada 2. harmonik neden yoktur? Darbe oranı %50’den farklı olsaydı ne değişirdi?', a: 'Yarım dalga simetrisi (v(t + T/2) = −v(t)) çift harmonikleri sıfırlar. Darbe oranı %50 olmazsa simetri bozulur: çift harmonikler ve DC bileşen ortaya çıkar; DC bileşen bir trafoyu doyuma götürebilir.' },
          { q: 'Bu devrede L = 100 mH iken frekansı 25 Hz’e düşürmek akımın dalga biçimini nasıl etkiler?', a: 'ωL yarıya iner, bobinin süzme etkisi azalır: akım kare dalgaya yaklaşır, THD artar ve akım tepesi V/R’ye (≈ 0,49 A) yaklaşır.' },
          { q: 'Gerçek eviricilerde neden düşük frekanslı kare dalga yerine yüksek frekanslı sinüs PWM kullanılır?', a: 'SPWM’de bozucu harmonikler anahtarlama frekansının (ör. 20 kHz) çevresinde toplanır; orada küçük bir LC süzgeç bile yüksek empedans gösterir ve onları kolayca söndürür. Kare dalganın 3., 5. harmoniklerini 50 Hz’e çok yakın oldukları için süzmek büyük ve ağır elemanlar ister.' },
        ],
      },
    ],
};

// ================================================================ derinleşme (üniversite düzeyi ekler)
// Her derse recap'ten önce eklenen bloklar; sayılar aşağıdaki sabitlerden hesaplanır.
const W50 = 2 * Math.PI * 50;
const deg = (r) => (r * 180) / Math.PI;
/** [a, b] aralığında f’nin sayısal ortalaması (orta nokta kuralı). */
const mean = (f, a, b, n = 6000) => Array.from({ length: n }, (_, k) => f(a + ((b - a) * (k + 0.5)) / n)).reduce((s, v) => s + v, 0) / n;

// 26.1: q darbeli doğrultucu (V_m: darbeleri oluşturan gerilimin tepesi)
const qAvg = (q) => (q / Math.PI) * Math.sin(Math.PI / q);
const qRms = (q) => Math.sqrt(0.5 + (q / (4 * Math.PI)) * Math.sin((2 * Math.PI) / q));
const Q_ROWS = Array.from([2, 3, 6, 12], (q) => [
  { 2: 'Tek fazlı köprü', 3: 'Üç fazlı yarım dalga', 6: 'Üç fazlı köprü', 12: '12 darbeli (iki köprü)' }[q],
  String(q),
  fmt(qAvg(q), 4),
  fmt(qRms(q), 4),
  `%${fmt(Math.sqrt((qRms(q) / qAvg(q)) ** 2 - 1) * 100, 1)}`,
  `${50 * q} Hz`,
]);
// Örnek 4: 400 V, 50 Hz üç fazlı köprü, R = 20 Ω, L_s = 1 mH/faz, diyot V_F0 = 0,8 V, r_d = 10 mΩ
const R4_VLL = 400;
const R4_R = 20;
const R4_LS = 1e-3;
const R4_VF = 0.8;
const R4_RD = 0.01;
const R4_VM = R4_VLL * Math.SQRT2;
const R4_VD0 = (3 * R4_VM) / Math.PI;
const R4_RX = (3 / Math.PI) * W50 * R4_LS;
const R4_VD = (R4_VD0 - 2 * R4_VF) / (1 + (R4_RX + 2 * R4_RD) / R4_R);
const R4_ID = R4_VD / R4_R;
const R4_MU = deg(Math.acos(1 - (2 * W50 * R4_LS * R4_ID) / R4_VM));
const R4_PD = 2 * (R4_VF * R4_ID + R4_RD * R4_ID ** 2);
const R4_NUM = mean((t) => Math.max(...[0, 1, 2, 3, 4, 5].map((k) => R4_VM * Math.sin(t - (k * Math.PI) / 3))), 0, 2 * Math.PI);

// 26.2: ideal kaynaklı tam dalga tepe doğrultucunun kesin çözümü (V_m = 1, akımlar V_m/R biriminde)
function capExact(wrc) {
  const toff = Math.PI - Math.atan(wrc);
  const vOff = Math.sin(toff);
  const vc = (t) => vOff * Math.exp(-(t - toff) / wrc);
  let lo = Math.PI;
  let hi = 1.5 * Math.PI;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    if (Math.sin(m - Math.PI) < vc(m)) lo = m;
    else hi = m;
  }
  const ton = lo;
  const phi = ton - Math.PI;
  const N = 6000;
  let sv = 0;
  let sd2 = 0;
  let sc2 = 0;
  for (let k = 0; k < N; k++) {
    const t = ton + (Math.PI * (k + 0.5)) / N;
    const on = t <= toff + Math.PI;
    const v = on ? Math.sin(t - Math.PI) : vOff * Math.exp(-(t - Math.PI - toff) / wrc);
    const iD = on ? wrc * Math.cos(t - Math.PI) + v : 0;
    sv += v;
    sd2 += iD * iD;
    sc2 += (iD - v) ** 2;
  }
  const vavg = sv / N;
  return { dv: 1 - Math.sin(phi), thc: deg(toff + Math.PI - ton), vavg, ipk: wrc * Math.cos(phi) + Math.sin(phi), idrms: Math.sqrt(sd2 / N), icrms: Math.sqrt(sc2 / N), gap: Math.sin(phi) - vc(ton) };
}
const C_ROWS = Array.from([5, 10, 20, 50, 100, 200], (w) => {
  const c = capExact(w);
  return [String(w), `%${fmt(c.dv * 100, 1)}`, `%${fmt((Math.PI / w) * 100, 1)}`, `${fmt(c.thc, 1)}°`, fmt(c.ipk / c.vavg, 1), fmt(c.icrms / c.vavg, 2)];
});
const F4_VM = 20;
const F4_R = 20;
const F4_C = 2200e-6;
const F4_WRC = W50 * F4_R * F4_C;
const F4 = capExact(F4_WRC);
const F4_IAVG = (F4.vavg * F4_VM) / F4_R;
const F4_ESR = 0.05;

// 26.3: tek fazlı tam kontrollü köprü, sürekli akım, kaynak endüktansı
const S4_VS = 230;
const S4_VM = S4_VS * Math.SQRT2;
const S4_ID = 15;
const S4_LS = 2e-3;
const S4_E = 150;
const S4_RA = 1;
const S4_VD = S4_E + S4_ID * S4_RA;
const S4_DX = (2 / Math.PI) * W50 * S4_LS * S4_ID;
const S4_COSA = (S4_VD + S4_DX) / ((2 * S4_VM) / Math.PI);
const S4_A = Math.acos(S4_COSA);
const S4_AMU = Math.acos(S4_COSA - (2 * W50 * S4_LS * S4_ID) / S4_VM);
const S4_MU = S4_AMU - S4_A;
// örtüşme sırasında çıkış 0, sonra v = V_m·sin θ (θ: α + μ … π + α)
const S4_NUM = mean((t) => (t < S4_AMU ? 0 : S4_VM * Math.sin(t)), S4_A, S4_A + Math.PI);
const S4_PF = 0.9 * Math.cos(S4_A + S4_MU / 2);
const ctlPts = (f) => Array.from({ length: 181 }, (_, a) => [a, f((a * Math.PI) / 180)]);

// 26.4: Foster ısıl ağı (θ °C/W, τ s): jonksiyon–kılıf iki kademe, kılıf–soğutucu, soğutucu–hava
const FOSTER = [
  [0.5, 0.002],
  [4.5, 0.4],
  [1, 5],
  [10, 200],
];
const zth = (t) => FOSTER.reduce((s, [th, tau]) => s + th * (1 - Math.exp(-t / tau)), 0);
const H4_P = 3;
const H4_TA = 35;
const H4_TJ = (t) => H4_TA + H4_P * zth(t);
const H4_PP = 20;
const H4_TP = 0.01;
const H4_SUM = FOSTER.reduce((s, [th]) => s + th, 0);
// 10 ms / 100 ms darbe dizisinin periyodik durumdaki kesin tepe artışı (her kademe için geometrik seri)
const H4_RPT = H4_PP * FOSTER.reduce((s, [th, tau]) => s + (th * (1 - Math.exp(-H4_TP / tau))) / (1 - Math.exp(-0.1 / tau)), 0);

// 26.5: yarı kare dalga (her yarım periyotta δ genişlikli darbe)
const qsq = (n, dDeg) => ((4 / (n * Math.PI)) * Math.sin((n * dDeg * Math.PI) / 360));
const qsqThd = (dDeg) => Math.sqrt(dDeg / 180 - (qsq(1, dDeg) / Math.SQRT2) ** 2) / (Math.abs(qsq(1, dDeg)) / Math.SQRT2);
const QS_ROWS = Array.from([1, 3, 5, 7, 9, 11], (n) => [`${n}. (${50 * n} Hz)`, fmt(Math.abs(qsq(n, 180)), 3), fmt(Math.abs(qsq(n, 120)), 3), fmt(Math.abs(qsq(n, 144)), 3)]);
const V4_DC = 24;
const V4_V1 = 18;
const V4_D = (2 * Math.asin((V4_V1 * Math.PI * Math.SQRT2) / (4 * V4_DC)) * 180) / Math.PI;
const V4_VRMS = V4_DC * Math.sqrt(V4_D / 180);
const V4_THD = qsqThd(V4_D);
const V4_SER = Math.sqrt(Array.from({ length: 2000 }, (_, k) => 2 * k + 3).reduce((s, n) => s + qsq(n, V4_D) ** 2, 0)) / Math.abs(qsq(1, V4_D));

const DEEP = {
  'l26-dogrultucu': {
    blocks: [
      { h: 'Derinleşme: kaynak endüktansı, güç faktörü ve çok fazlı doğrultucular' },
      { p: 'İdeal analizde akım bir diyot çiftinden ötekine anında geçti. Gerçek kaynağın (trafonun kaçak reaktansı, hat) bir **L_s** endüktansı vardır ve akım sıçrayamaz. Sıfır geçişinden sonra bir süre dört diyot birlikte iletir; bu **örtüşme (komütasyon) açısı μ** boyunca çıkış gerilimi sıfırdır (tek fazlı köprü). Gerilim–zaman alanından kaybedilen kısım, yük akımıyla orantılı bir DC düşüm olarak görünür: çıkış, iç direnci olan bir kaynak gibi davranır. Ama bu “direnç” ısı üretmez; enerji L_s’te depolanıp geri verilir.' },
      { formula: 'Tek fazlı köprü:  V_d = 0,9·V_s − (2/π)·ω·L_s·I_d        cos μ = 1 − 2ω·L_s·I_d / V_m\nÜç fazlı köprü:   V_d = 1,35·V_HH − (3/π)·ω·L_s·I_d      cos μ = 1 − 2ω·L_s·I_d / (√2·V_HH)', where: 'V_s: faz (trafo sekonderi) RMS gerilimi, V_HH: hat–hat RMS gerilimi, L_s: faz başına kaynak endüktansı, I_d: DC tarafta sabit (iyi süzülmüş) kabul edilen akım. Türetme (tek fazlı köprü): örtüşme sırasında kaynak gerilimi tamamen L_s üzerine düşer ve kaynak akımı −I_d’den +I_d’ye döner. Kaybolan alan ∫₀^μ V_m·sin θ dθ = V_m·(1 − cos μ), L_s’in volt-saniyesine ω·L_s·(2I_d) eşittir; bu alan her π radyanda bir kaybolduğu için ortalama düşüm 2ω·L_s·I_d/π olur. Üç fazlı köprüde komütasyonu hat–hat gerilimi (tepe √2·V_HH) yapar ve devrede iki L_s seridir; her komütasyonda ω·L_s·I_d’lik alan kaybolur ve bu bir periyotta altı kez (her π/3’te bir) olur: düşüm 3ω·L_s·I_d/π. Bu bağıntılar Mohan–Undeland–Robbins’in 5. bölümündeki sonuçlarla aynıdır.' },
      { p: '**Güç faktörü.** PF = P / (V_s·I_s,rms). Köprü saf dirençli bir yükü beslerken AC taraftaki akım sinüsün kendisidir: PF = 1. Yarım dalgada ise akım yalnız pozitif alternansta akar: I_s,rms = V_m/(2R), P = V_m²/(4R), V_s = V_m/√2 ⇒ PF = 1/√2 ≈ 0,707. Faz kayması olmadığı hâlde güç faktörü düşüktür, çünkü akımda DC bileşen ve harmonikler vardır. 26.2’deki kondansatörlü doğrultucu sivri darbe akımları yüzünden PF’yi 0,5–0,7’ye düşürür; büyük cihazlarda bu yüzden **güç faktörü düzeltme (PFC)** devresi zorunludur. Örtüşme ve PFC **simülatörde modellenmez** (AC kaynak 0,2 Ω iç dirençli idealdir).' },
      { p: '**Diyotun gerçek modeli.** Shockley denklemi V_D = n·V_T·ln(I/I_S)’dir: akım on kat artınca düşüm yalnız n·V_T·ln 10 ≈ 60–120 mV artar. Güç diyotlarında buna gövde ve bağlantıların omik direnci eklenir; büyük akımda baskın olan budur. Kayıp hesabı için parçalı doğrusal model V_D ≈ V_F0 + r_d·i kullanılır ve **P_D = V_F0·I_ort + r_d·I_rms²** olur: eşik kısmı ortalama, direnç kısmı etkin akımla ısınır.' },
      { list: ['**q darbeli doğrultucu:** bir periyotta q eşit tümsek. V_ort = V_m·(q/π)·sin(π/q), V_rms² = V_m²·[½ + (q/4π)·sin(2π/q)], dalgalanma frekansı q·f.', 'q = 2 tek fazlı köprüdür ve 2V_m/π’yi verir; q = 6 (üç fazlı köprü) çıkışı 3V_m/π = 1,35·V_HH’ye ve dalgalanma faktörünü ≈ %4’e indirir: çoğu zaman kondansatör gerekmez.', 'AC taraftaki akım harmonikleri 6 darbede 5., 7., 11., 13. (6k ± 1) sıradadır; 12 darbede (iki köprü, biri Y biri Δ trafodan) 5 ve 7 birbirini götürür.'] },
      { table: { head: ['Devre', 'q', 'V_ort / V_m', 'V_rms / V_m', 'Dalgalanma r', 'Dalgalanma frekansı'], rows: Q_ROWS } },
      { caption: 'Darbe sayısı arttıkça çıkış düzleşir. Üç fazlı devrelerde V_m hat–hat geriliminin tepesidir. Değerler genel formülden hesaplanmıştır.' },
      {
        example: {
          title: 'Örnek 4: Üç fazlı köprüde örtüşme ve diyot kaybı',
          q: '400 V (hat–hat), 50 Hz şebekeden üç fazlı diyot köprüsü 20 Ω’luk bir yükü besliyor. Kaynak endüktansı faz başına 1 mH, diyotlar V_F0 = 0,8 V, r_d = 10 mΩ. İdeal çıkış ortalamasını, örtüşme ve diyot düşümleriyle gerçek çıkışı, örtüşme açısını ve toplam diyot kaybını bul.',
          given: ['V_HH = 400 V, f = 50 Hz', 'R = 20 Ω', 'L_s = 1 mH/faz', 'V_F0 = 0,8 V, r_d = 10 mΩ'],
          steps: [`İdeal: V_d0 = 3√2·400/π ≈ ${fmt(R4_VD0, 1)} V.`, `Örtüşme “direnci”: (3/π)·ω·L_s = (3/π)·314,16·0,001 ≈ ${fmt(R4_RX, 3)} Ω. Akım yolunda iki diyot: 2V_F0 = 1,6 V ve 2r_d = 0,02 Ω.`, `Çıkış dalgalanması ≈ %4 olduğundan I_d sabit kabul edilir: V_d = (${fmt(R4_VD0, 1)} − 1,6) / (1 + (${fmt(R4_RX, 3)} + 0,02)/20) ≈ ${fmt(R4_VD, 1)} V, I_d ≈ ${fmt(R4_ID, 2)} A.`, `cos μ = 1 − 2·314,16·0,001·${fmt(R4_ID, 2)}/(√2·400) → μ ≈ ${fmt(R4_MU, 1)}°.`, `Her diyot periyodun üçte birinde I_d taşır; altı diyotta toplam P = 2·(0,8·I_d + 0,01·I_d²) ≈ ${fmt(R4_PD, 1)} W.`],
          result: `V_d ≈ ${fmt(R4_VD, 0)} V (idealden %${fmt((1 - R4_VD / R4_VD0) * 100, 1)} az), μ ≈ ${fmt(R4_MU, 0)}°, diyot kaybı ≈ ${fmt(R4_PD, 0)} W: ${fmt(R4_VD * R4_ID / 1000, 1)} kW’lık yükte ≈ %${fmt((R4_PD / (R4_VD * R4_ID)) * 100, 1)}.`,
          verify: [R4_NUM, (3 * Math.SQRT2 * 400) / Math.PI, 1e-4],
        },
      },
      { box: 'design', title: '24 V, 5 A’lik DC kaynak için doğrultucu', text: 'İster: 230 V şebekeden trafo + doğrultucu + kondansatörle en az 24 V (vadi), 5 A çıkış. Kısıtlar: diyot kılıfı soğutucusuz en çok 3 W harcayabilsin; açılışta kondansatörün dolma akımı (inrush) diyotun tek darbe dayanımını (I_FSM) aşmasın. Yaklaşım: köprü (iki diyot düşümü) ile orta uçlu trafo + iki diyot (tek düşüm ama sargı iki kat) seçeneklerini karşılaştır; Schottky diyotun düşük V_F0’ı ile ters akımını tart. Diyot akımının RMS’ini 26.2’deki darbe biçiminden tahmin et ve V_RRM için 2·V_m’lik pay bırak.' },
      { box: 'read', text: 'Mohan–Undeland–Robbins, *Power Electronics: Converters, Applications, and Design*: şebeke frekanslı diyot doğrultucular, kaynak endüktansının etkisi, üç fazlı köprü. Rashid, *Power Electronics: Circuits, Devices and Applications*: diyot doğrultucular ve performans parametreleri. Sedra–Smith, *Microelectronic Circuits*: diyot modelleri ve doğrultucu devreleri.' },
    ],
    recap: 'Kaynak endüktansı örtüşmeye ve I_d ile orantılı, kayıpsız bir DC düşüme yol açar; q darbede V_ort = V_m(q/π)sin(π/q), üç fazlı köprüde 1,35·V_HH. Yarım dalga dirençli yükte PF = 0,707.',
    check: [
      { q: '50 Hz şebekede üç fazlı köprü doğrultucunun çıkış dalgalanma frekansı kaçtır?', a: 'q = 6: 6 × 50 = 300 Hz. Bu yüzden süzme, tek fazlı köprünün (100 Hz) gerektirdiğinden çok daha küçük elemanlarla yapılır.' },
      { q: 'Dirençli yükü besleyen yarım dalga doğrultucunun güç faktörü neden 1 değildir, akımla gerilim aynı fazda olduğu hâlde?', a: 'PF = P/(V·I_rms); akımda DC bileşen ve harmonikler RMS’i büyütür ama ortalama güce katkı vermez. Hesap PF = 1/√2 ≈ 0,707 verir.' },
    ],
  },
  'l26-filtre': {
    blocks: [
      { h: 'Derinleşme: tepe doğrultucunun kesin çözümü, ESR ve LC süzgeç' },
      { p: 'Ders boyunca kondansatörün doğrusal boşaldığını ve iletim süresinin kısa olduğunu varsaydık. İdeal kaynaklı tam dalga devrenin kesin çözümü iki koşuldan çıkar. **Diyotların sönmesi:** kaynak tepeden sonra düşerken diyot akımı i = ωC·V_m·cos θ + (V_m/R)·sin θ sıfıra inince diyotlar kesilir: tan θ_s = −ωRC, yani θ_s = π − arctan(ωRC). Tepe doğrultucu bu yüzden tepeden **biraz sonra** söner. **Yeniden iletim:** sönmeden sonra kondansatör üstel olarak V_m·sin θ_s·e^(−(θ − θ_s)/ωRC) ile boşalır; bir sonraki tümsek bu eğriyi kestiği anda diyotlar yeniden iletir. Bu ikinci denklem kapalı biçimde çözülemez, sayısal (ikiye bölme) yöntemle bulunur. Tüm sonuç yalnız **ωRC** boyutsuz sayısına bağlıdır; Schade’nin tarihî tasarım eğrileri bu sayı üzerine çizilmiştir.' },
      { steps: ['Sönme açısı θ_s = π − arctan(ωRC); bu anda gerilim V_m·sin θ_s ≈ V_m (ωRC büyükse).', 'Boşalma: v(θ) = V_m·sin θ_s·exp(−(θ − θ_s)/ωRC).', 'İletimin başlangıcı θ_i: |sin θ_i| = v(θ_i) denklemi sayısal çözülür. Dalgalanma ΔV = V_m·(1 − |sin θ_i|), iletim açısı θ_c = θ_s + π − θ_i.', 'Diyot akımının tepesi iletimin başında olur: i_tepe = ωC·V_m·cos φ + (V_m/R)·sin φ (φ = θ_i − π).', 'Kondansatör akımının etkin değeri I_C,rms² = ortalama((i_D − v/R)²): kondansatörü ısıtan ve ömrünü belirleyen büyüklük budur.'] },
      { table: { head: ['ωRC', 'ΔV/V_m (kesin)', 'ΔV/V_m ≈ π/ωRC', 'İletim açısı θ_c', 'I_tepe / I_ort', 'I_C,rms / I_ort'], rows: C_ROWS } },
      { caption: 'Tam dalga, ideal kaynak (iç direnç yok). Basit formül dalgalanmayı her zaman fazla tahmin eder; ωRC büyüdükçe iletim açısı ∝ 1/√(ωRC) daralır, tepe ve RMS akımlar büyür. Gerçek kaynağın iç direnci tepe akımı bu tablodakinden belirgin biçimde küçültür.' },
      { p: '**ESR ve ömür.** Gerçek elektrolitiğin eşdeğer seri direnci ESR, I_C,rms²·ESR kadar ısı üretir ve her akım darbesinde dalgalanmaya i_tepe·ESR’lik bir sıçrama ekler. Veri sayfasındaki “ripple current” sınırı bu ısınmaya göre verilir. Alüminyum elektrolitik kondansatörün ömrü, kaba bir kural olarak (Arrhenius tabanlı “10 °C kuralı”) her 10 °C’lik sıcaklık artışında yarıya iner: L ≈ L₀·2^((T₀ − T)/10). Burada L₀, veri sayfasındaki anma sıcaklığı T₀’da (ör. 105 °C’de 2000 saat) verilen ömür, T iç (çekirdek) sıcaklıktır; kural anma sıcaklığının altında, yaklaşık olarak geçerlidir ve bazı üreticiler ayrıca gerilim ve dalgalanma akımı çarpanları ekler. Örneğin 105 °C’de 2000 h’lik bir kondansatör 65 °C’de ≈ 2000 × 2⁴ = 32 000 h (≈ 3,7 yıl sürekli çalışma) dayanır; tepe doğrultucuda kondansatör seçimi bu yüzden çoğu zaman kapasiteye değil, dalgalanma akımına göre yapılır. ESR ve kondansatör ısınması **simülatörde modellenmez**.' },
      { formula: 'LC süzgeç (tam dalga):  r ≈ √2 / (12·ω²·L·C)        Kritik endüktans:  L_k ≈ R / (3ω)', where: 'Tam dalga doğrultulmuş gerilimin 2ω’deki bileşeninin genliği 4V_m/3π’dir (DC’nin 2/3’ü). X_L ≫ X_C iken LC bölücü bu bileşeni ≈ 1/(4ω²LC) oranında zayıflatır. L ≥ L_k ise bobin akımı hiç sıfıra inmez; çıkış ≈ 2V_m/π olur ve diyot akımı darbe yerine yaklaşık kare dalgadır, yani güç faktörü ve RMS akımlar iyileşir.' },
      {
        example: {
          title: 'Örnek 4: Kesin çözümle tasarım kontrolü',
          q: 'Tam dalga köprünün ardında, diyot düşümleri çıkarılmış tepe gerilim V_m = 20 V, yük R = 20 Ω, C = 2200 µF, f = 50 Hz. Basit formülle ve kesin çözümle dalgalanmayı, iletim açısını, diyot tepe akımını ve kondansatörün RMS akımını bul. ESR = 50 mΩ ise kondansatörde ne kadar güç harcanır?',
          given: ['V_m = 20 V', 'R = 20 Ω, C = 2200 µF', 'f = 50 Hz', 'ESR = 0,05 Ω'],
          steps: [`ωRC = 314,16 × 20 × 0,0022 ≈ ${fmt(F4_WRC, 2)}.`, `Basit formül: ΔV ≈ V_m·π/ωRC = 20 × ${fmt(Math.PI / F4_WRC, 4)} ≈ ${fmt((F4_VM * Math.PI) / F4_WRC, 2)} V.`, `Kesin çözüm: θ_s = π − arctan(${fmt(F4_WRC, 2)}) ≈ ${fmt(180 - deg(Math.atan(F4_WRC)), 1)}°; ikiye bölmeyle ΔV ≈ ${fmt(F4.dv * F4_VM, 2)} V, θ_c ≈ ${fmt(F4.thc, 1)}°.`, `Ortalama çıkış ≈ ${fmt(F4.vavg * F4_VM, 2)} V, I_ort ≈ ${fmt(F4_IAVG, 3)} A; diyot tepe akımı ≈ ${fmt((F4.ipk * F4_VM) / F4_R, 2)} A (≈ ${fmt(F4.ipk / F4.vavg, 1)} × I_ort).`, `I_C,rms ≈ ${fmt((F4.icrms * F4_VM) / F4_R, 2)} A → P_ESR = I² × 0,05 ≈ ${fmt(((F4.icrms * F4_VM) / F4_R) ** 2 * F4_ESR, 2)} W.`],
          result: `Dalgalanma ≈ ${fmt(F4.dv * F4_VM, 2)} V (basit formül ${fmt((F4_VM * Math.PI) / F4_WRC, 2)} V). Kondansatör, yük akımından büyük (≈ ${fmt((F4.icrms * F4_VM) / F4_R, 1)} A) bir RMS akım taşır; ideal kaynak varsayımı tepe akımı abartır, gerçek değer trafo direnciyle daha küçüktür.`,
          verify: [F4.gap, 0, 1e-6],
        },
      },
      { box: 'design', title: 'Lineer regülatör öncesi süzgeç', text: 'İster: 12 V, 2 A’lik bir lineer regülatörün girişi vadide en az 15 V olsun, tepe 20 V’u geçmesin. Kısıtlar: kondansatörün dalgalanma akımı sınırı 105 °C’de 3 A, 85 °C’lik kutuda 5 yıl ömür; açılışta sigortayı attırmamak için inrush sınırlanmalı. Yaklaşım: kesin çözüm tablosunu ya da basit formülü kullanarak C’yi seç, I_C,rms’i tablodaki oranla tahmin et ve gerekirse iki kondansatörü paralel bağla. NTC termistör ile seri direnç + röle seçeneklerini karşılaştır; LC süzgecin (L ≥ L_k) diyot ve trafo akımlarını nasıl değiştireceğini tartış.' },
      { box: 'read', text: 'Sedra–Smith, *Microelectronic Circuits*: kondansatörlü doğrultucu, iletim açısı ve diyot tepe akımı. Horowitz–Hill, *The Art of Electronics*: regülesiz güç kaynakları, dalgalanma ve kondansatör seçimi. Mohan–Undeland–Robbins, *Power Electronics: Converters, Applications, and Design*: DC tarafı kondansatörlü diyot doğrultucular ve hat akımı harmonikleri.' },
    ],
    recap: 'Kesin çözümde diyotlar θ_s = π − arctan(ωRC)’de söner; dalgalanma, iletim açısı ve akım oranları yalnız ωRC’ye bağlıdır. Kondansatör RMS akımı (ESR ısınması) çoğu zaman seçimi belirler.',
    check: [
      { q: 'ωRC dört katına çıkarılırsa iletim açısı yaklaşık nasıl değişir?', a: 'cos θ_c ≈ 1 − ΔV/V_m ve ΔV ∝ 1/ωRC ⇒ θ_c ≈ √(2ΔV/V_m) ∝ 1/√(ωRC): iletim açısı yaklaşık yarıya iner, tepe akım kabaca iki katına çıkar.' },
      { q: 'ESR’si 0,1 Ω olan kondansatör 2 A RMS dalgalanma akımı taşıyor. İçinde ne kadar ısı üretilir ve neden önemlidir?', a: 'P = I²·ESR = 4 × 0,1 = 0,4 W. Kondansatör içi sıcaklığı yükseltir; elektrolitiğin ömrü kabaca her 10 °C’de yarıya indiği için bu ısı doğrudan ömrü kısaltır.' },
    ],
  },
  'l26-scr': {
    blocks: [
      { h: 'Derinleşme: endüktif yük, evirici çalışma ve güç faktörü' },
      { p: 'Dersteki bağıntılar dirençli yük içindi: akım gerilimle birlikte sıfırlanıyor, tristör doğal olarak sönüyordu. Bir DC motor ya da büyük bir bobin gibi **yüksek endüktanslı** yükte akım bir yarım periyotta neredeyse sabit kalır (sürekli iletim). Tam kontrollü tek fazlı köprüde bir tristör çifti α’da tetiklenir ve öbür çift π + α’da tetiklenene kadar, gerilim negatife düşse bile iletmeye devam eder. Çıkış v_d = V_m·sin θ, θ = α … π + α aralığındadır.' },
      { formula: 'V_d = (1/π) ∫_α^(π+α) V_m·sin θ dθ = (2V_m/π)·cos α = 0,9·V_s·cos α\nYarı kontrollü köprü (iki tristör + iki diyot):  V_d = 0,45·V_s·(1 + cos α)', where: 'V_s: AC RMS gerilim. Yarı kontrollü köprüde diyotlar serbest geçiş yolu oluşturduğu için çıkış negatif olamaz.' },
      { p: '**Evirici çalışma.** α > 90° ise cos α < 0 ve V_d negatiftir, ama tristörler akımı yalnız bir yönde geçirir: I_d > 0 kalır. Çarpım V_d·I_d negatiftir, yani güç **DC taraftan AC şebekeye** akar. Bunun için DC tarafında enerji veren bir kaynak gerekir: inen bir vincin motoru (generatör çalışma) ya da yüksek gerilim DC hattının öbür ucu. α 180°’ye kadar götürülemez; örtüşme açısı μ ve tristörün söndürme süresi t_q için bir **söndürme açısı** γ = π − (α + μ) > ω·t_q payı bırakılmalıdır. Aksi hâlde sönmesi gereken tristör yeniden iletir ve köprü kısa devreye düşer (komütasyon hatası). Pratikte α_maks ≈ 150–160°’dir.' },
      { p: '**Kaynak endüktansı** burada da örtüşme yaratır: cos(α + μ) = cos α − 2ω·L_s·I_d/V_m ve V_d = 0,9·V_s·cos α − (2/π)·ω·L_s·I_d. **Güç faktörü:** μ ihmal edilirse AC akım ±I_d genlikli, α kadar geciken bir kare dalgadır. Temel bileşenin RMS’i I_s1 = 0,9·I_d, toplam RMS I_d’dir; kayma güç faktörü cos α, toplam PF ≈ 0,9·cos α olur. Düşük çıkış geriliminde (α büyük) köprü şebekeden büyük **reaktif güç** çeker: tristör sürücülerinin en önemli zaafı budur. Yarı kontrollü köprüde akım aralığın bir kısmında diyotlardan döndüğü için PF daha iyidir.' },
      { list: ['**di/dt sınırı:** tetiklemede iletim kapıya yakın küçük bir bölgeden başlar; akım çok hızlı yükselirse bu bölge aşırı ısınır. Seri küçük bir endüktans di/dt’yi sınırlar.', '**dv/dt ve snubber:** kesimdeki tristöre hızlı yükselen gerilim, iç kapasitelerden kapı akımı akıtıp istenmeyen tetikleme yapar; paralel RC snubber bunu yavaşlatır.', '**Kapı yalıtımı:** köprünün üst tristörlerinin katodu şebeke potansiyelindedir; kapı darbesi darbe trafosu ya da optotriyak ile yalıtılarak verilir.', 'Sürekli iletim, örtüşme, evirici çalışma, di/dt ve dv/dt sınırları **simülatörde modellenmez**; tezgâh yalnız dirençli yüklü yarım dalga devreyi kurar.'] },
      { fig: plot({ series: [{ pts: ctlPts((a) => Math.cos(a)), label: 'tam kontrollü köprü, sürekli akım: cos α' }, { pts: ctlPts((a) => (1 + Math.cos(a)) / 2), label: 'yarı kontrollü köprü ya da dirençli yük: (1 + cos α)/2', dash: true }], x0: 0, x1: 180, y0: -1.05, y1: 1.1, xlabel: 'Tetikleme açısı α (°)', ylabel: 'V_d / V_d(α = 0)', hlines: [{ y: 0, label: '' }], vlines: [{ x: 90, label: 'evirici bölge →' }], ticksX: [0, 30, 60, 90, 120, 150, 180] }), caption: 'Normalize çıkış gerilimi. Endüktif yüklü tam kontrollü köprü α > 90°’de negatif ortalama üretir ve enerjiyi şebekeye geri verebilir; yarı kontrollü köprü ve dirençli yük bunu yapamaz.' },
      {
        example: {
          title: 'Örnek 4: Tristörlü DC motor sürücüsü',
          q: '230 V, 50 Hz tek fazlı tam kontrollü köprü, yüksek endüktanslı bir DC motoru besliyor. Motor E = 150 V zıt EMK ile dönerken I_d = 15 A çekiyor (R_a = 1 Ω). Kaynak endüktansı L_s = 2 mH. Gereken tetikleme açısını, örtüşme açısını ve yaklaşık şebeke güç faktörünü bul.',
          given: ['V_s = 230 V, f = 50 Hz', 'E = 150 V, R_a = 1 Ω, I_d = 15 A', 'L_s = 2 mH'],
          steps: [`Gereken ortalama: V_d = E + I_d·R_a = 150 + 15 = ${fmt(S4_VD, 0)} V.`, `Örtüşme düşümü: (2/π)·ω·L_s·I_d = (2/π) × 314,16 × 0,002 × 15 ≈ ${fmt(S4_DX, 2)} V.`, `0,9·V_s·cos α = ${fmt(S4_VD, 0)} + ${fmt(S4_DX, 2)} ⇒ cos α = ${fmt(S4_VD + S4_DX, 2)} / ${fmt((2 * S4_VM) / Math.PI, 2)} ≈ ${fmt(S4_COSA, 4)} → α ≈ ${fmt(deg(S4_A), 1)}°.`, `cos(α + μ) = ${fmt(S4_COSA, 4)} − 2·314,16·0,002·15/${fmt(S4_VM, 1)} ≈ ${fmt(Math.cos(S4_AMU), 4)} → α + μ ≈ ${fmt(deg(S4_AMU), 1)}°, μ ≈ ${fmt(deg(S4_MU), 1)}°.`, `PF ≈ 0,9·cos(α + μ/2) ≈ ${fmt(S4_PF, 3)}.`],
          result: `α ≈ ${fmt(deg(S4_A), 1)}°, μ ≈ ${fmt(deg(S4_MU), 1)}°, PF ≈ ${fmt(S4_PF, 2)}. Motor yavaşlatılırsa (E küçülür) α büyür ve PF daha da düşer. Dalga biçiminin sayısal ortalaması ${fmt(S4_NUM, 2)} V çıkar: formülle aynı.`,
          verify: [S4_NUM, S4_VD, 1e-4],
        },
      },
      { box: 'design', title: 'Tek fazlı tristörlü motor sürücüsü', text: 'İster: 180 V, 10 A’lik bir DC motoru 230 V tek fazlı şebekeden sürmek; motor hızlanırken ve yavaşlarken enerji geri kazanılsın, %20 yükte bile akım kesintisiz kalsın. Kısıtlar: tristör katalog değerleri V_DRM = 600 V ya da 800 V, I_T(RMS) = 10 A ya da 16 A. Yaklaşım: tam ve yarı kontrollü köprüyü dört bölge ve güç faktörü açısından karşılaştır; tristörün RMS akımını I_d/√2’den bul; sürekli iletim için gereken seri bobini, akımın 100 Hz bileşeninin %20 yükteki ortalamayı aşmaması koşulundan tahmin et; snubber ve kapı yalıtımını belirle.' },
      { box: 'read', text: 'Mohan–Undeland–Robbins, *Power Electronics: Converters, Applications, and Design*: şebeke frekanslı faz kontrollü doğrultucular ve eviriciler. Rashid, *Power Electronics: Circuits, Devices and Applications*: tristörler, kontrollü doğrultucular. Lander, *Power Electronics*: tristör devreleri ve faz kontrolü.' },
    ],
    recap: 'Sürekli akımlı tam kontrollü köprüde V_d = 0,9·V_s·cos α; α > 90° evirici çalışmadır. Örtüşme V_d’yi (2/π)ωL_sI_d kadar düşürür, PF ≈ 0,9·cos α.',
    check: [
      { q: 'Endüktif yüklü tam kontrollü köprüde α = 120° seçilirse ne olur?', a: 'V_d = 0,9·V_s·cos 120° < 0; akım yine pozitif olduğundan güç DC taraftan şebekeye akar (evirici çalışma). Bunun sürmesi için DC tarafta enerji veren bir kaynak, örneğin generatör olarak çalışan bir motor gerekir.' },
      { q: 'Evirici çalışmada α neden 180°’ye kadar artırılamaz?', a: 'Örtüşme açısı μ ve tristörün söndürme süresi t_q için γ = π − (α + μ) > ω·t_q payı gerekir; pay kalmazsa sönmesi gereken tristör yeniden iletir ve komütasyon hatası (kısa devre) oluşur.' },
    ],
  },
  'l26-isil': {
    blocks: [
      { h: 'Derinleşme: ısıl kapasite, geçici ısıl empedans ve darbeli güç' },
      { p: 'Isıl Ohm yasası yalnız kararlı durumu verir. Isıl eşdeğer devreye her kütlenin **ısıl kapasitesi** C_th = m·c (J/°C) kondansatör olarak eklenirse ısınma bir RC dolmasına döner: tek kademede T_J(t) = T_A + P·θ·(1 − e^(−t/τ)), τ = θ·C_th. Gerçek düzenekte yonga, lehim, bakır taban, kılıf ve soğutucu ayrı ayrı ısınır; veri sayfaları bunu **geçici ısıl empedans** Z_th(t) eğrisiyle ya da ona uydurulmuş bir **Foster** RC ağıyla verir.' },
      { formula: 'Z_th(t) = Σ θ_i·(1 − e^(−t/τ_i))        T_J(t) = T_A + P·Z_th(t)   (adım güç)\nTekrarlı darbe (yaklaşık):  ΔT_J,tepe ≈ P_tepe·[D·θ_top + (1 − D)·Z_th(t_p)]', where: 'Foster ağının kademeleri fiziksel katmanlara birebir karşılık gelmez, yalnız eğriyi temsil eder; katmanlara karşılık gelen merdiven biçimi Cauer ağıdır. Tekrarlı darbe formülünde P_tepe darbe süresince harcanan güç, t_p darbe süresi, T darbe periyodu, D = t_p/T doluluk oranı, θ_top = Z_th(∞) toplam ısıl dirençtir. Formül, çok sayıda darbeden sonra oturan periyodik durumdaki tepe sıcaklık için veri sayfalarında kullanılan yaygın bir yaklaşımdır: ortalama ısınmayı (D·θ_top) ve son darbenin üstüne bindirdiği sıçramayı toplar; tam çözümden biraz büyük (güvenli taraf) sonuç verir.' },
      { p: `Sayısal örnek (şekildeki Foster ağı): 10 ms süren 20 W’lık darbeler 100 ms’de bir tekrarlanırsa D = 0,1 ve ΔT_J,tepe ≈ 20 × [0,1 × ${fmt(H4_SUM, 0)} + 0,9 × ${fmt(zth(H4_TP), 3)}] ≈ ${fmt(H4_PP * (0.1 * H4_SUM + 0.9 * zth(H4_TP)), 1)} °C. Kademeler tek tek üstel serilerle toplanınca kesin değer ≈ ${fmt(H4_RPT, 1)} °C çıkar: yaklaşım ≈ %${fmt((H4_PP * (0.1 * H4_SUM + 0.9 * zth(H4_TP)) / H4_RPT - 1) * 100, 0)} güvenli tarafta kalır. Tek darbenin (≈ ${fmt(H4_PP * zth(H4_TP), 0)} °C) aksine burada asıl ısınma ortalama güçten (2 W × ${fmt(H4_SUM, 0)} °C/W) gelir.` },
      { p: 'Sonuç: kısa bir güç darbesi yalnız küçük zaman sabitli kademeleri (yongayı) ısıtır. 10 ms süren 20 W’lık bir darbe, sürekli 20 W’ın ısıtacağının çok küçük bir kısmı kadar ısıtır; motor kalkışı, kondansatör dolması ya da kısa devre gibi olaylarda eleman bu sayede sağ kalır. Tersine, soğutucunun dakikalar süren zaman sabiti, ilk birkaç dakikadaki ölçümün kararlı sıcaklığı **olduğundan düşük** göstereceği anlamına gelir.' },
      { fig: plot({ series: [{ pts: Array.from({ length: 121 }, (_, k) => -3 + k * 0.05).map((x) => [x, zth(10 ** x)]), label: 'Z_th(t), J→A (°C/W)' }], x0: -3, x1: 3, y0: 0, y1: 17, xlabel: 'log₁₀ t (s)', ylabel: '°C/W', hlines: [{ y: H4_SUM, label: `θ_top = ${H4_SUM} °C/W` }], vlines: [{ x: -2, label: '10 ms' }], ticksX: [-3, -2, -1, 0, 1, 2, 3] }), caption: 'Örnek bir TO-220 + küçük soğutucu düzeninin dört kademeli Foster modeliyle geçici ısıl empedansı (θ: 0,5 + 4,5 + 1 + 10 °C/W; τ: 2 ms, 0,4 s, 5 s, 200 s). Yatay eksen logaritmiktir: soğutucunun katkısı ancak dakikalar içinde ortaya çıkar.' },
      { list: ['**Güvenilirlik:** yarı iletkenlerde arıza oranı sıcaklıkla üstel (Arrhenius) artar; kaba bir kural olarak her 10–15 °C’lik artış arıza oranını iki katına çıkarır. 125 °C sınırına “dokunmamak”, ömür hesabı için yetmez.', '**LDO’nun düşümü:** PMOS geçiş elemanlı LDO’da düşüm V_do ≈ I·R_DS(on)’dur; akımla doğrusal artar. Veri sayfasındaki “düşüm” değeri hep belirli bir akım için verilir.', '**Kart bakırı soğutucudur:** SMD kılıflarda ısının çoğu kart bakırına geçer; θ_JA bakır alanına güçlü biçimde bağlıdır ve veri sayfasında belirli bir test kartı için verilir.', 'Sıcaklık, ısıl kapasite ve ısıl koruma **simülatörde modellenmez**; simülatör yalnız gücü hesaplar.'] },
      {
        example: {
          title: 'Örnek 4: Adım güçte ısınma ve kısa darbe',
          q: 'Bir regülatör, şekildeki Foster ağıyla (θ: 0,5; 4,5; 1; 10 °C/W, τ: 2 ms; 0,4 s; 5 s; 200 s) modellenen bir soğutucuya bağlı, ortam 35 °C. (a) 3 W’lık sürekli kayıp başladıktan 1 s, 60 s, 10 dk sonra ve kararlı durumda T_J kaçtır? (b) Soğuk düzenekte 10 ms süren 20 W’lık tek bir darbe jonksiyonu kaç °C ısıtır?',
          given: ['T_A = 35 °C', 'P = 3 W (adım)', 'darbe: 20 W, 10 ms'],
          steps: [`Z_th(1 s) ≈ ${fmt(zth(1), 2)} °C/W → T_J ≈ 35 + 3 × ${fmt(zth(1), 2)} ≈ ${fmt(H4_TJ(1), 1)} °C.`, `Z_th(60 s) ≈ ${fmt(zth(60), 2)} °C/W → T_J ≈ ${fmt(H4_TJ(60), 1)} °C.`, `Z_th(600 s) ≈ ${fmt(zth(600), 2)} °C/W → T_J ≈ ${fmt(H4_TJ(600), 1)} °C.`, `Kararlı durum: Z_th(∞) = Σθ = ${fmt(H4_SUM, 0)} °C/W → T_J = 35 + 3 × ${fmt(H4_SUM, 0)} = ${fmt(H4_TJ(1e9), 0)} °C.`, `(b) Z_th(10 ms) ≈ ${fmt(zth(H4_TP), 3)} °C/W → ΔT_J ≈ 20 × ${fmt(zth(H4_TP), 3)} ≈ ${fmt(H4_PP * zth(H4_TP), 1)} °C.`],
          result: `İlk dakikadaki ölçüm (≈ ${fmt(H4_TJ(60), 0)} °C) kararlı değerin (${fmt(H4_TJ(1e9), 0)} °C) çok altındadır; on dakika sonra bile son değere varılmamıştır. 20 W’lık kısa darbe ise jonksiyonu yalnız ≈ ${fmt(H4_PP * zth(H4_TP), 0)} °C ısıtır: sürekli 20 W’ın ısıtacağının (${fmt(H4_PP * H4_SUM, 0)} °C) yanında küçüktür.`,
          verify: [H4_TJ(1e9), 83, 1e-9],
        },
      },
      { box: 'design', title: '50 °C’lik kutuda 5 V, 1 A', text: 'İster: 12 V adaptörden 5 V, 1 A; kutu içi sıcaklık 50 °C, T_J en çok 110 °C (güvenilirlik payı), çıkış gürültüsü düşük olmalı. Kısıtlar: kutuda en çok 3 °C/W’lık bir soğutucuya yer var; kart iki katlı, 25 × 40 mm bakır alan ayrılabilir. Yaklaşım: lineer regülatörün kaybını ve gereken θ_SA’yı hesapla; olmuyorsa önce bir ön regülatör (buck) ile girişi 7 V’a indirip ardından LDO kullanan karma çözümü, sonra yalnız buck çözümünü verim, gürültü ve ısıl bütçe açısından karşılaştır. Açılışta kondansatör dolarken oluşan kısa güç darbesini Z_th(t) ile değerlendir.' },
      { box: 'read', text: 'Mohan–Undeland–Robbins, *Power Electronics: Converters, Applications, and Design*: soğutucular ve ısıl yönetim. Horowitz–Hill, *The Art of Electronics*: lineer regülatörler, güç kaybı ve soğutucu seçimi. Sedra–Smith, *Microelectronic Circuits*: güç çıkış katları ve ısıl değerlendirmeler.' },
    ],
    recap: 'Isıl kapasite eklenince ısınma Z_th(t) = Σθ_i(1 − e^(−t/τ_i)) ile ilerler; kısa darbeler yalnız küçük τ’lu kademeleri ısıtır, soğutucu dakikalar içinde oturur.',
    check: [
      { q: 'Bir MOSFET 1 ms süren 50 W’lık darbeye dayanırken neden sürekli 50 W’a dayanamaz?', a: 'Kısa darbede ısı yonga ve kılıfın ısıl kapasitesinde depolanır; Z_th(1 ms) ≪ θ_top olduğundan ΔT = P·Z_th(t_p) küçüktür. Sürekli güçte ısı tüm zincirden akmak zorundadır: ΔT = P·θ_top.' },
      { q: 'θ_SA = 10 °C/W, ısıl kapasitesi 20 J/°C olan bir soğutucu kararlı sıcaklığa yaklaşık ne kadar sürede ulaşır?', a: 'τ = θ·C_th = 10 × 20 = 200 s; ≈ %98 için ≈ 4τ ≈ 13 dakika. Bu yüzden ısıl ölçümler birkaç dakikada değil, sıcaklık oturduktan sonra okunmalıdır.' },
    ],
  },
  'l26-evirici': {
    blocks: [
      { h: 'Derinleşme: darbe genişliğiyle harmonik denetimi ve sinüs PWM' },
      { p: 'Kare dalga eviricinin çıkış genliği yalnız V_DC ile ayarlanabilir ve 3. harmoniği büyüktür. H-köprünün iki kolu aynı anda değil, aralarında bir faz kaydırmasıyla anahtarlanırsa yük gerilimi her yarım periyotta δ genişlikli bir darbe ve iki sıfır aralığı içerir (**yarı kare dalga**, ticari adıyla “modifiye sinüs”). Darbe yarım periyodun ortasında simetrik durduğundan yine yalnız tek harmonikler vardır.' },
      { steps: ['Dalga tek ve yarım dalga simetrik: b_n = (4/π) ∫ v(θ)·sin nθ dθ, integral 0…π/2.', 'Bu aralıkta v = V_DC yalnız θ ∈ [π/2 − δ/2, π/2]: ∫ sin nθ dθ = [−cos nθ / n] = cos(n(π/2 − δ/2))/n (n tek iken cos(nπ/2) = 0).', 'n tekken cos(nπ/2 − nδ/2) = ±sin(nδ/2): b_n = (4V_DC/nπ)·sin(nδ/2).', 'δ = 180° kare dalgayı verir; δ = 120°’de sin(3·60°) = 0: **3. harmonik ve 3’ün katları yok olur**.', 'Etkin değer V_rms = V_DC·√(δ/π); temel bileşen ise δ ile sin(δ/2) biçiminde ayarlanır: genlik kontrolü bedavaya gelir.'] },
      { table: { head: ['Harmonik', 'Kare dalga (δ = 180°)', 'δ = 120°', 'δ = 144°'], rows: QS_ROWS } },
      { caption: `Harmonik tepe değerleri, V_DC biriminde (|b_n|/V_DC). δ = 120°’de 3. ve 9. harmonik, δ = 144°’de 5. harmonik sıfırlanır. THD: kare dalga %${fmt(qsqThd(180) * 100, 1)}, δ = 120° için %${fmt(qsqThd(120) * 100, 1)}.` },
      { p: '**Sinüs PWM (SPWM).** Gerçek eviricilerde her kol, bir sinüs referansın (genlik V̂_r) yüksek frekanslı bir üçgen taşıyıcıyla (genlik V̂_t, frekans f_s) karşılaştırılmasıyla anahtarlanır. Genlik modülasyon oranı m_a = V̂_r/V̂_t, frekans oranı m_f = f_s/f₁’dir. m_a ≤ 1 iken temel bileşenin tepesi doğrusal olarak **V̂₁ = m_a·V_DC** olur (tam köprü); m_a > 1 (aşırı modülasyon) doğrusallığı bozar ve en çok kare dalganın 4V_DC/π değerine yaklaşır. Harmonikler m_f·f₁ ve katlarının çevresinde yan bantlar olarak toplanır; unipolar anahtarlamada en düşük harmonik grubu 2m_f çevresine taşınır. Kesim frekansı f₁ ile f_s arasında seçilen küçük bir LC süzgeç bunları temizler.' },
      { p: '**Ölü zamanın bedeli.** Üst ve alt anahtar arasında bırakılan t_d süresinde akım gövde diyotundan döner ve kol gerilimini akımın yönü belirler. Her kol, her periyotta ortalama V_DC·t_d·f_s kadar, akım yönüne bağlı işaretli bir gerilim hatası üretir; tam köprüde bu ≈ 2·V_DC·t_d·f_s’dir ve akımın sıfır geçişlerinde düşük sıralı bozulmaya (3., 5. harmonik) yol açar. Ölü zaman, SPWM ve anahtarlama kayıpları **simülatörde modellenmez**.' },
      {
        example: {
          title: 'Örnek 4: Modifiye sinüs eviricinin darbe genişliği',
          q: '24 V DC baradan beslenen yarı kare dalga evirici, çıkış trafosundan önce temel bileşeni 18 V (RMS) olan bir gerilim üretmeli. Gereken darbe genişliği δ, yük geriliminin RMS’i, 3. harmoniğin RMS’i ve THD nedir? THD’yi kapalı formülle ve harmonikleri toplayarak hesapla.',
          given: ['V_DC = 24 V', 'V₁,rms = 18 V', 'b_n = (4V_DC/nπ)·sin(nδ/2)'],
          steps: [`V₁,rms = (4·24/π√2)·sin(δ/2) = ${fmt((4 * V4_DC) / (Math.PI * Math.SQRT2), 2)}·sin(δ/2) = 18 ⇒ sin(δ/2) ≈ ${fmt((V4_V1 * Math.PI * Math.SQRT2) / (4 * V4_DC), 4)} → δ ≈ ${fmt(V4_D, 1)}°.`, `V_rms = 24·√(δ/180°) ≈ ${fmt(V4_VRMS, 2)} V.`, `3. harmonik: (4·24/3π)·|sin(3δ/2)|/√2 ≈ ${fmt((V4_DC * Math.abs(qsq(3, V4_D))) / Math.SQRT2, 2)} V (RMS).`, `THD = √(V_rms² − V₁²)/V₁ = √(${fmt(V4_VRMS ** 2, 1)} − 324)/18 ≈ %${fmt(V4_THD * 100, 1)}.`, `Harmonikleri n = 3, 5, …, 4001’e kadar toplayınca: %${fmt(V4_SER * 100, 1)}.`],
          result: `δ ≈ ${fmt(V4_D, 0)}°, THD ≈ %${fmt(V4_THD * 100, 0)}: kare dalgadan (%48) iyi, sinüsten çok uzak. Genlik δ ile ayarlandığından bara gerilimi düştükçe δ büyütülerek çıkış sabit tutulabilir.`,
          verify: [V4_SER, V4_THD, 0.002],
        },
      },
      { box: 'design', title: '300 W’lık kesintisiz güç kaynağı çıkışı', text: 'İster: 12 V aküden 230 V, 50 Hz, 300 W sinüs çıkış; gerilim THD’si ≤ %5, akü 10,5–13,8 V arasında değişirken çıkış ±%5’te kalsın. Kısıtlar: MOSFET’ler için anahtarlama frekansı en çok 20 kHz, ölü zaman ≥ 300 ns. Yaklaşım: (a) düşük gerilimli H-köprü + 50 Hz yükseltici trafo ile (b) önce yüksek frekanslı DC-DC ile 350 V DC bara, sonra SPWM H-köprü seçeneklerini karşılaştır. Seçtiğin yapıda m_a aralığını, LC süzgecin kesim frekansını ve ölü zamanın yaratacağı gerilim hatasını hesapla.' },
      { box: 'read', text: 'Mohan–Undeland–Robbins, *Power Electronics: Converters, Applications, and Design*: anahtarlamalı DC-AC eviriciler, sinüs PWM, ölü zamanın etkisi. Holmes–Lipo, *Pulse Width Modulation for Power Converters*: modülasyon yöntemleri ve harmonik spektrumları. Rashid, *Power Electronics: Circuits, Devices and Applications*: eviriciler ve harmonik azaltma.' },
    ],
    recap: 'Yarı kare dalgada b_n = (4V_DC/nπ)·sin(nδ/2): δ genliği ayarlar, δ = 120° 3. harmoniği yok eder. SPWM’de V̂₁ = m_a·V_DC (m_a ≤ 1), harmonikler m_f·f₁ çevresine itilir.',
    check: [
      { q: 'Yarı kare dalgada δ = 120° seçilirse hangi harmonikler kaybolur?', a: 'b_n ∝ sin(n·60°): n = 3, 9, 15, … (3’ün tek katları) için sıfırdır. 5. ve 7. harmonik kalır.' },
      { q: 'SPWM tam köprü 400 V DC barayla m_a = 0,8’de çalışıyor. Çıkışın temel bileşeni kaç volt (tepe ve RMS)?', a: 'V̂₁ = m_a·V_DC = 0,8 × 400 = 320 V tepe; RMS ≈ 320/√2 ≈ 226 V.' },
    ],
  },
};

/** Derinleşme bloklarını recap’ten önce ekler; recap’e 1 madde, check’e sorular ekler. */
function deepen(th, add) {
  for (const [id, d] of Object.entries(add)) {
    const L = th[id];
    L.splice(L.findIndex((b) => b.recap), 0, ...d.blocks);
    L.find((b) => b.recap).recap.push(d.recap);
    L.find((b) => b.check).check.push(...d.check);
  }
}

deepen(THEORY, DEEP);
