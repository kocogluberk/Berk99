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
    { fn: (a) => Math.sqrt(1 - a / 180 + Math.sin(2 * rad(a)) / (2 * Math.PI)), label: 'V_rms / (V_m/2)' },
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

const E1_HALFD = (E1_VM - 0.7) / Math.PI;

 // tek diyot, yaklaşık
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
      { h: 'Gerçek diyot' },
      { p: `Köprüde akım her an **seri iki diyottan** geçer; her biri ≈ 0,7 V düşürür. Tam dalgada ortalama ≈ 2V_m/π − 2V_D olur. Bu devrede yarım dalga da iki diyot üzerinden kurulmuştur (köprünün bir diyotu devre dışı); diyotlar yarım periyot ilettiğinden ortalamaya etkisi ≈ V_D kadardır: ${fmt(HALF1)} − 0,7 ≈ ${fmt(HALF1 - 0.7, 1)} V.` },
      {
        example: {
          title: 'Örnek 1: Tek diyotlu şarj devresi',
          q: '12 V (RMS) trafo, tek 1N4007 diyot ve 100 Ω yük. İdeal ve diyot düşümlü ortalama gerilimi, ortalama yük akımını ve diyotun ters tepe gerilimini (PIV) bul.',
          given: ['V_rms = 12 V', 'V_D ≈ 0,7 V', 'R = 100 Ω'],
          steps: [`V_m = 12 · √2 ≈ ${fmt(E1_VM)} V.`, `İdeal: V_ort = V_m/π ≈ ${fmt(E1_HALF)} V.`, `Diyot iletirken tepe V_D kadar azalır; yaklaşık V_ort ≈ (V_m − V_D)/π ≈ ${fmt(E1_HALFD)} V.`, `I_ort = V_ort / R ≈ ${fmt(E1_I, 1)} mA.`, `Negatif tepede diyot tıkar ve kaynağın tamamını taşır: PIV = V_m ≈ ${fmt(E1_VM, 1)} V. 1N4007’nin 1000 V’luk sınırı rahatça yeter.`],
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
      { p: 'Tablodaki gerilim harmoniği 3. sırada temel bileşenin %33’üyken, akım harmoniği yalnız %13–14’tür: 3ωL ≈ 94 Ω, R’nin neredeyse dört katı. Akım harmonikleri gerilimdekinden kabaca n² hızla düşer, çünkü hem V_n ∝ 1/n hem de |Z_n| ≈ nωL büyür.' },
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
