// Seviye 25 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l25.js içindedir.
import { plot, sketch, sym, ARROW_DEF } from './kit.js';
import { MOTORS, PROPS } from '../drone/catalog.js';
import { motorPoint } from '../drone/design.js';
import { fmt, T_N, T_RP, T_RS, T_LM, T_LINE, T_W, T_I0, M_V, M_RA, M_RB, M_K, M_C, M_RSTART, M_TAU, C_V, C_RA, C_K, cW, H_RM, H_VON, B_KV } from './l25.js';

const B_RM = 0.052;

// ---- çözümlü örnekler ve ek şekiller için sabitler (sayılar burada hesaplanır)
// 25.1
const X1_N = 12 / 230;

 // 230 V → 12 V trafo
const X1_RL = 6;

const X1_I2 = 12 / X1_RL;

const X1_I1 = X1_N * X1_I2;

const X1_RREF = X1_RL / (X1_N * X1_N);

const X1_PHI = (230 / (4.44 * 50 * 1000)) * 1000;

 // mWb, N₁ = 1000
const X2_W = 2 * Math.PI * 60;

const X2_I0 = 24 / Math.hypot(T_LINE + T_RP, X2_W * T_LM);

const X2_RSER = (T_LINE + T_RP) * T_N * T_N + T_RS;

const X2_I2 = (24 * T_N) / (X2_RSER + 8);

const X2_V2 = X2_I2 * 8;

const X2_REG = ((24 * T_N - X2_V2) / X2_V2) * 100;

const X3_S = 2000;

const X3_PFE = 20;

const X3_PCU = 45;

const X3_X = Math.sqrt(X3_PFE / X3_PCU);

const x3Eta = (x) => ((x * X3_S) / (x * X3_S + X3_PFE + x * x * X3_PCU)) * 100;

// 25.2
const G_V = 48;

const G_RA = 0.2;

const G_K = 0.15;

const G_IN = 10;

const G_E = G_V - G_IN * G_RA;

const G_W = G_E / G_K;

const G_RPM = (G_W * 60) / (2 * Math.PI);

const G_IST = G_V / G_RA;

const G_RYOL = G_V / (2 * G_IN) - G_RA;

const G_EGEN = G_K * 330;

const G_IGEN = (G_V - G_EGEN) / G_RA;

const M_ESS = (M_V * M_RB) / (M_RA + M_RB);

const M_E1 = M_ESS * (1 - Math.exp(-1 / M_TAU));

const M_I1 = (M_V - M_E1) / M_RA;

const M_T45 = M_TAU * Math.log(M_ESS / (M_ESS - 4.5));

const M_RY = M_RA + M_RSTART;

const M_TAU2 = ((M_RY * M_RB) / (M_RY + M_RB)) * M_C;

const M_ESS2 = (M_V * M_RB) / (M_RY + M_RB);

// 25.3
const S_V = 36;

const S_K = 0.12;

const S_RA = 0.8;

const S_T = 1.2;

const S_W0 = S_V / S_K;

const S_TK = (S_K * S_V) / S_RA;

const S_SL = S_RA / (S_K * S_K);

const S_W = S_W0 - S_SL * S_T;

const S_I = S_T / S_K;

const S_E = S_K * S_W;

const S_PM = S_T * S_W;

const S_ETA = (S_E / S_V) * 100;

const Y2_I = C_V / (C_RA + 15);

const Y2_E = (C_V * 15) / (C_RA + 15);

const Y2_T = C_K * Y2_I * 1000;

 // mN·m
const Y3_E = 110 * C_K;

const Y3_I = Y3_E / 22;

const Y3_V = Y3_E + Y3_I * C_RA;

const Y3_RS = (C_V - Y3_E) / Y3_I - C_RA;

const Y3_PRS = Y3_I * Y3_I * Y3_RS;

const C_TK = (C_K * C_V) / C_RA * 1000;

 // mN·m
// 25.4
const P1_D = 64 / 255;

const P1_V = P1_D * H_VON;

const P1_I = P1_V / H_RM;

const P1_P = (P1_D * H_VON * H_VON) / H_RM;

const P1_PW = (P1_V * P1_V) / H_RM;

const P2_L = 0.002;

const rip = (f) => (12 * 0.5 * 0.5) / (P2_L * f);

const P3_V = 300 * 0.05 + 2 * 1;

const P3_D = P3_V / 24;

const P3_VAL = Math.round(P3_D * 255);

// 25.5
const BM = MOTORS.m2207a;

const KT = 60 / (2 * Math.PI * B_KV);

 // N·m/A
const B_VFULL = 0.985 * 16;

const B_N0 = B_KV * (B_VFULL - BM.i0 * B_RM);

const B_MP = motorPoint(BM, PROPS.p5, 12);

const B_E = B_MP.rpm / B_KV;

const B_IEQ = (12 - B_E) / B_RM;

const B_T = KT * (B_MP.I - BM.i0);

const B_PM = B_T * B_MP.w;

const B_D = 12 / B_VFULL;

const B_IBAT = B_D * B_MP.I;

const A_NS = (120 * 60) / 2;

const A_S = ((A_NS - 3480) / A_NS) * 100;

const bldcPts = (prop) => {
  const out = [];
  for (let v = 0.5; v <= 15.76; v += 0.25) out.push([v, motorPoint(BM, PROPS[prop], v).I]);
  return out;
};

// ---- şekiller
const hbridgeFig = sketch(
  `${ARROW_DEF}${sym.wire([[60, 25], [320, 25]])}${sym.wire([[60, 155], [320, 155]])}${sym.text(55, 29, 'V_dc', 'sk-t', 'end')}${sym.text(55, 159, 'GND', 'sk-t', 'end')}` +
    `${sym.wire([[110, 25], [110, 32]])}<g transform="rotate(90 110 57)">${sym.switch(110, 57)}</g>${sym.wire([[110, 82], [110, 98]])}<g transform="rotate(90 110 123)">${sym.switch(110, 123)}</g>${sym.wire([[110, 148], [110, 155]])}` +
    `${sym.wire([[270, 25], [270, 32]])}<g transform="rotate(90 270 57)">${sym.switch(270, 57)}</g>${sym.wire([[270, 82], [270, 98]])}<g transform="rotate(90 270 123)">${sym.switch(270, 123)}</g>${sym.wire([[270, 148], [270, 155]])}` +
    `${sym.dot(110, 90)}${sym.dot(270, 90)}${sym.wire([[110, 90], [160, 90]])}${sym.box(190, 90, 60, 28, 'M')}${sym.wire([[220, 90], [270, 90]])}` +
    `${sym.text(92, 61, 'S1', 'sk-t', 'end')}${sym.text(92, 127, 'S2', 'sk-t', 'end')}${sym.text(288, 61, 'S3', 'sk-t', 'start')}${sym.text(288, 127, 'S4', 'sk-t', 'start')}${sym.text(132, 84, 'OUT1', 'sk-al')}${sym.text(248, 84, 'OUT2', 'sk-al')}${sym.arrow(160, 118, 220, 118, 'ileri: S1 + S4')}`,
  380,
  175,
);

const trafoFig = sketch(
  `${sym.text(22, 94, 'V₁', 'sk-t')}${sym.wire([[30, 40], [55, 40]])}${sym.resistor(80, 40, 'R_p')}${sym.wire([[105, 40], [185, 40]])}${sym.dot(140, 40)}${sym.wire([[140, 40], [140, 70]])}${sym.box(140, 90, 34, 40, 'L_m')}${sym.wire([[140, 110], [140, 140]])}${sym.dot(140, 140)}${sym.box(215, 90, 60, 116, '1 : n')}${sym.text(215, 112, 'ideal', 'sk-al')}${sym.wire([[245, 40], [265, 40]])}${sym.resistor(290, 40, 'R_s')}${sym.wire([[315, 40], [355, 40], [355, 65]])}${sym.resistor(355, 90, 'Z_yük', true)}${sym.wire([[355, 115], [355, 140], [245, 140]])}${sym.wire([[30, 140], [185, 140]])}`,
  420,
  165,
);

const motorFig = sketch(
  `${ARROW_DEF}${sym.battery(40, 90, 'V')}${sym.wire([[40, 65], [40, 35], [75, 35]])}${sym.resistor(100, 35, 'R_a')}${sym.wire([[125, 35], [290, 35], [290, 65]])}${sym.dot(200, 35)}${sym.wire([[200, 35], [200, 65]])}${sym.cap(200, 90, 'C = J/K²', true)}${sym.wire([[200, 115], [200, 145]])}${sym.resistor(290, 90, 'R_B = K²/B', true)}${sym.wire([[290, 115], [290, 145], [40, 145], [40, 115]])}${sym.dot(200, 145)}${sym.arrow(135, 52, 175, 52, 'I_a = T/K')}${sym.text(165, 94, 'E = K·ω', 'sk-p', 'end')}`,
  400,
  165,
);

const pwmPts = (D) => {
  const p = [];
  for (let k = 0; k < 3; k++) p.push([k, 0], [k, H_VON], [k + D, H_VON], [k + D, 0]);
  p.push([3, 0]);
  return p;
};

const escFig = sketch(
  `${ARROW_DEF}${sym.box(55, 60, 80, 40, 'LiPo (DC)')}${sym.arrow(95, 60, 140, 60, 'V_pil')}${sym.box(190, 60, 100, 50, 'ESC')}${sym.text(190, 78, '3 faz evirici', 'sk-al')}${sym.arrow(240, 48, 290, 48, 'A')}${sym.arrow(240, 60, 290, 60, '')}${sym.arrow(240, 72, 290, 72, '')}${sym.box(335, 60, 80, 50, 'BLDC')}${sym.text(335, 78, 'E = n / KV', 'sk-al')}${sym.box(190, 135, 100, 30, 'Gaz: D')}${sym.arrow(190, 120, 190, 87, '')}`,
  400,
  160,
);

export const THEORY = {
  'l25-trafo': [
      { h: 'Neden önemli?' },
      { p: 'Elektrik santralde birkaç kV ile üretilir, yüzlerce kV ile taşınır, evine 230 V olarak gelir ve telefon şarj cihazının içinde yine birkaç volta indirilir. Bu dönüşümlerin her birini bir **transformatör** (trafo) yapar. Neden bu kadar uğraşılır? Aynı güç P = V·I, gerilim yükseltilirse daha küçük akımla taşınır; hattaki kayıp I²·R olduğundan akımı 10 kat küçültmek kaybı 100 kat küçültür. Trafo hareketli parçası olmayan, büyük ölçeklerde %98–99 verimle çalışan bir makinedir; ama boşta da akım çeker, yük bindikçe çıkış gerilimi düşer ve ısınır. Bu ders, bu üç gerçeği bir **eşdeğer devre** ile sayıya döker.' },
      { h: 'İdeal trafodan gerçek trafoya' },
      { p: 'Trafo, ortak bir demir çekirdeğe sarılmış iki sargıdır. Primere uygulanan AC gerilim çekirdekte değişen bir **manyetik akı** Φ oluşturur; bu akı her iki sargının her sarımından geçer. Faraday yasasına göre bir sarımda endüklenen gerilim dΦ/dt’dir, N sarımda N·dΦ/dt olur. Akı iki sargı için aynı olduğundan sarım başına gerilim de aynıdır: V₁/N₁ = V₂/N₂. Sarım oranı **n = N₂/N₁** tanımlanırsa V₂ = n·V₁ çıkar.' },
      { p: 'Akım oranı güç dengesinden gelir. İdeal trafoda kayıp yoksa giren güç çıkan güce eşittir: V₁·I₁ = V₂·I₂. V₂ = n·V₁ yerine konursa I₁ = n·I₂ bulunur. Yani gerilimi düşüren trafo (n < 1) akımı aynı oranda yükseltir: 2:1 trafoda sekonder akımı primerin iki katıdır.' },
      { formula: 'e = N · dΦ/dt        Φ = Φ_m·sin(ωt)  ⇒  E_rms = 4,44 · f · N · Φ_m', where: `Türetme: dΦ/dt = ω·Φ_m·cos(ωt), tepe değeri 2π·f·N·Φ_m; RMS için √2’ye bölünür: (2π/√2) ≈ 4,44. Örneğin 230 V, 50 Hz, N₁ = 1000 sarımda Φ_m ≈ ${fmt(X1_PHI, 2)} mWb. Frekans düşerse aynı gerilim için akı büyümek zorundadır; çekirdek doyar. 60 Hz’lik trafonun 50 Hz’de ısınması bu yüzdendir.` },
      { p: 'İdeal trafoda V₂ = n·V₁ ve I₁ = n·I₂ (n = N₂/N₁) yazılır; kayıp yoktur ve boşta primerden akım akmaz. Gerçek makinede üç etki eklenir: sargıların **dirençleri** (R_p, R_s), çekirdekte akıyı kurmak için gereken **mıknatıslanma akımı** (L_m üzerinden) ve çekirdekteki histerezis–girdap akımı kayıpları (**demir kaybı**, L_m’ye paralel R_c). Kaçak akı ayrıca seri kaçak reaktanslar (X_p, X_s) olarak gösterilir.' },
      { fig: trafoFig, caption: 'Bu simülatördeki trafo modeli: R_p = 0,5 Ω, R_s = 0,2 Ω, L_m = 2 H ve ideal dönüştürücü. Demir kaybı (R_c) ve kaçak reaktans modellenmez: bunlar yalnız teoride.' },
      { formula: 'I₁ = n·I₂ + I_m        I_m = V₁ / (ω·L_m)   (90° geride)\nV₂ = n·V₁′ − I₂·R_s        R_eş = R_p + R_s / n²   (primere indirgenmiş)', where: 'V₁′: L_m üzerindeki (R_p’den sonraki) gerilim. Sekonder büyüklükleri primere 1/n² ile, primer büyüklükleri sekondere n² ile taşınır.' },
      { p: '**İndirgeme neden 1/n²?** Sekonder direnci R_s’de harcanan güç I₂²·R_s’dir. Aynı gücü primer akımı I₁ = n·I₂ ile harcayan eşdeğer direnç R_s′ olsun: I₁²·R_s′ = I₂²·R_s ⇒ n²·I₂²·R_s′ = I₂²·R_s ⇒ R_s′ = R_s/n². Yük direnci için de aynısı geçerlidir: sekonderdeki R_yük, primerden **R_yük/n²** olarak görünür. Trafonun “empedans uydurma” için kullanılması (ör. hoparlör çıkış trafosu) bu sonuca dayanır.' },
      { box: 'tip', title: 'Benzetme ve sınırı', text: 'Trafo, dişli kutusuna benzer: devir (gerilim) düşerken moment (akım) artar, güç aynı kalır. Benzetmenin bozulduğu yer: dişli kutusu durağan bir mili de döndürür, trafo ise yalnız **değişen** akıyla çalışır; DC’de sekondere hiçbir şey aktarmaz.' },
      { h: 'İki klasik deney' },
      { table: { head: ['Deney', 'Koşul', 'Ölçülen', 'Bulunan'], rows: [['Boşta (açık devre)', 'Sekonder açık, anma gerilimi', 'V₁, I₀, P₀', 'Paralel kol: L_m (ve R_c); demir kaybı ≈ P₀'], ['Kısa devre', 'Sekonder kısa, **düşürülmüş** gerilim, anma akımı', 'V_k, I_k, P_k', 'Seri kol: R_eş = P_k / I_k², X_eş; bakır kaybı ≈ P_k']] } },
      { p: 'İki deney neden ayrı ayrı yapılır? Boşta deneyde sekonder akımı sıfırdır, primer akımı küçüktür; seri dirençlerdeki düşüm ve kayıp ihmal edilebilir, ölçülen her şey paralel kola (L_m, R_c) aittir. Kısa devre deneyinde gerilim çok düşük olduğundan çekirdekteki akı ve mıknatıslanma akımı ihmal edilir; ölçülen güç neredeyse tamamen sargılardaki bakır kaybıdır. Her deney, öbür kolu “görünmez” kılacak biçimde tasarlanmıştır.' },
      { p: `Bu devrede boşta akım I₀ ≈ 12 / (ω·L_m) = 12 / ${fmt(T_W * T_LM, 0)} Ω ≈ **${fmt(T_I0 * 1000, 1)} mA**: yük akımının yanında küçüktür ama sıfır değildir. Kısa devre deneyi küçük gerilimle yapılır; anma geriliminde sekonderi kısa devre etmek sargıları yakar (buradaki kaynağın en küçük kademesi 6 V olduğundan deney yalnız hesapla ele alınır).` },
      { formula: 'Regülasyon = (V₂,boş − V₂,yük) / V₂,yük        η = P₂ / (P₂ + P_cu + P_fe)', where: 'P_cu = I₁²·R_p + I₂²·R_s (yükle değişir), P_fe demir kaybı (gerilime bağlı, yaklaşık sabit). Verim, P_cu = P_fe olduğu yükte en büyüktür.' },
      { p: '**En yüksek verim koşulunun türetilmesi.** Yük oranı x = I₂ / I₂,anma olsun. Çıkış gücü x·S (S: anma gücü, cos φ = 1), bakır kaybı x²·P_cu,anma, demir kaybı sabit P_fe. η(x) = x·S / (x·S + P_fe + x²·P_cu). Kayıpların çıkış gücüne oranı P_fe/(x·S) + x·P_cu/S’dir; bunu en küçük yapan x için türev sıfırlanır: −P_fe/(x²·S) + P_cu/S = 0 ⇒ **x² · P_cu = P_fe**. Yani değişen kayıp sabit kayba eşitlendiğinde verim tepe yapar.' },
      { fig: plot({ series: [{ fn: (x) => (x <= 0 ? 0 : x3Eta(x)), label: 'η (%)' }], x0: 0, x1: 1.25, y0: 90, y1: 100, xlabel: 'Yük oranı x = I₂ / I₂,anma', ylabel: 'η (%)', vlines: [{ x: X3_X, label: 'P_cu = P_fe' }], marks: [{ x: 1, y: x3Eta(1), label: 'anma' }] }), caption: `2 kVA, P_fe = 20 W, P_cu,anma = 45 W trafonun verim eğrisi (Örnek 3). Tepe x ≈ ${fmt(X3_X, 2)} yükte; hafif yükte demir kaybı, aşırı yükte bakır kaybı verimi düşürür.` },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: İdeal trafoda akım ve yansıyan direnç',
          q: '230 V → 12 V ideal bir trafonun sekonderine 6 Ω’luk yük bağlanıyor. Sekonder ve primer akımlarını, primerden bakınca yükün kaç ohm göründüğünü bul.',
          given: ['V₁ = 230 V, V₂ = 12 V', 'R_yük = 6 Ω', 'kayıp yok'],
          steps: [`n = 12 / 230 ≈ ${fmt(X1_N, 4)}.`, `I₂ = V₂ / R_yük = 12 / 6 = ${fmt(X1_I2, 0)} A.`, `I₁ = n·I₂ = ${fmt(X1_N, 4)} × 2 ≈ ${fmt(X1_I1 * 1000, 0)} mA. Güç kontrolü: 230 × ${fmt(X1_I1, 4)} ≈ 24 W = 12 × 2.`, `Yansıyan direnç: R′ = R_yük / n² = 6 / ${fmt(X1_N, 4)}² ≈ ${fmt(X1_RREF, 0)} Ω. Kontrol: 230 / ${fmt(X1_I1, 4)} ≈ ${fmt(230 / X1_I1, 0)} Ω.`],
          result: `Primer yalnız ≈ ${fmt(X1_I1 * 1000, 0)} mA çeker ve 6 Ω’luk yükü ≈ ${fmt(X1_RREF / 1000, 1)} kΩ gibi görür.`,
          verify: [X1_RREF, 230 / X1_I1, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Uygulamadaki trafo, 24 V ve 60 Hz ile',
          q: 'Uygulamadaki devreyi (hat 1,2 Ω, R_p = 0,5 Ω, R_s = 0,2 Ω, L_m = 2 H, n = 0,5) 24 V, 60 Hz kaynakla ve 8 Ω yükle düşün. Boşta akım, yükte V₂ ve regülasyon ne olur?',
          given: ['V₁ = 24 V, f = 60 Hz', 'R_hat + R_p = 1,7 Ω', 'R_yük = 8 Ω'],
          steps: [`Boşta: X_m = 2π·60·2 ≈ ${fmt(X2_W * T_LM, 0)} Ω ≫ 1,7 Ω, I₀ ≈ 24 / ${fmt(X2_W * T_LM, 0)} ≈ ${fmt(X2_I0 * 1000, 1)} mA. Frekans arttığı için 50 Hz’e göre görece küçüktür.`, `Boşta V₂ ≈ n·V₁ = 12 V (I₀ 90° geride ve çok küçük olduğu için seri düşüm ihmal edilir).`, `Yükte, seri dirençleri sekondere taşı: (1,2 + 0,5)·n² + 0,2 = ${fmt(X2_RSER, 3)} Ω. Sekonder Thevenin eşdeğeri: 12 V arkasında ${fmt(X2_RSER, 3)} Ω.`, `I₂ = 12 / (${fmt(X2_RSER, 3)} + 8) ≈ ${fmt(X2_I2, 3)} A, V₂ = 8·I₂ ≈ ${fmt(X2_V2, 2)} V.`, `Regülasyon = (12 − ${fmt(X2_V2, 2)}) / ${fmt(X2_V2, 2)} ≈ %${fmt(X2_REG, 1)}.`],
          result: `V₂ ≈ ${fmt(X2_V2, 2)} V, regülasyon ≈ %${fmt(X2_REG, 1)}. Seri dirençleri sekondere indirgemek, yüklü trafoyu tek bir gerilim bölücüye çevirir.`,
          verify: [X2_V2, (12 * 8) / (X2_RSER + 8), 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: En yüksek verim hangi yükte?',
          q: '2 kVA’lık bir trafoda boşta deneyde P₀ = 20 W, anma akımında kısa devre deneyinde P_k = 45 W ölçülüyor. cos φ = 1 iken tam yük verimini, en yüksek verimi ve bunun hangi yük oranında olduğunu bul.',
          given: ['S = 2000 VA', 'P_fe ≈ P₀ = 20 W', 'P_cu,anma ≈ P_k = 45 W'],
          steps: [`Tam yük: η = 2000 / (2000 + 20 + 45) ≈ %${fmt(x3Eta(1), 2)}.`, `Tepe koşulu x²·P_cu = P_fe ⇒ x = √(20 / 45) ≈ ${fmt(X3_X, 3)}.`, `Bu yükte P₂ = ${fmt(X3_X * X3_S, 0)} W, P_cu = P_fe = 20 W.`, `η_max = ${fmt(X3_X * X3_S, 0)} / (${fmt(X3_X * X3_S, 0)} + 40) ≈ %${fmt(x3Eta(X3_X), 2)}.`],
          result: `Verim, x ≈ ${fmt(X3_X, 2)} yük oranında %${fmt(x3Eta(X3_X), 2)} ile en büyüktür. Dağıtım trafoları çoğu zaman kısmi yükte çalıştığı için böyle tasarlanır.`,
          verify: [x3Eta(X3_X), (X3_X * X3_S * 100) / (X3_X * X3_S + 2 * X3_PFE), 1e-9],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'warn', text: 'Trafo DC’yi dönüştürmez: dΦ/dt = 0 olduğunda sekonderde gerilim endüklenmez, primer yalnızca R_p ile sınırlanan büyük bir akım çeker.' },
      { box: 'mistake', title: 'n’yi ters kullanmak', text: 'Bu derste n = N₂/N₁; 2:1 düşürücüde n = 0,5. Bazı kitaplar a = N₁/N₂ kullanır (a = 2). Hangisini kullandığını yaz: R_s/n² yerine R_s·n² yazarsan indirgenmiş direnç 16 kat yanlış çıkar.' },
      { box: 'mistake', title: 'Boşta akımı yük akımı sanmak', text: `Boşta okunan ≈ ${fmt(T_I0 * 1000, 0)} mA güç aktarmaz: L_m’den geçen akım gerilimden 90° geridedir, ortalama gücü sıfırdır (gerçek trafoda yalnız küçük bir demir kaybı kısmı vardır). Bu yüzden boşta deneyde wattmetre küçük, ampermetre ise sıfırdan farklı okur.` },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Sargı dirençleri (0,5 Ω ve 0,2 Ω), doğrusal 2 H mıknatıslanma endüktansı ve ideal dönüştürücü modellenir. Demir kaybı R_c, kaçak reaktans, çekirdek doyumu ve histerezis **modellenmez**. Bu yüzden açılıştaki geçici akım burada küçük ve düzgün bir DC bileşen olarak söner; gerçek trafoda çekirdek doyduğu için kapama akımı (inrush) anma akımının birkaç katına çıkabilir. Gerçek trafoda verim ayrıca demir kaybı kadar düşer.' },
      { box: 'life', text: 'Duvar adaptörlerinin eski ağır tipleri 50 Hz trafo içerir; yenileri önce şebekeyi doğrultur, sonra onlarca kHz’de çalışan küçük bir trafo kullanır. E = 4,44·f·N·Φ_m’ye göre frekans yükselince aynı gerilim için gereken akı, dolayısıyla çekirdek hacmi küçülür: hafif şarj cihazlarının sırrı budur.' },
      { box: 'tip', title: 'Fiziksel anlamı: yük akımı primere nasıl “haber verir”?', text: 'Sekondere yük bağlanınca I₂, çekirdekte akıyı azaltacak yönde N₂·I₂ kadar bir mıknatıslama kuvveti oluşturur. Primer gerilimi sabit olduğundan çekirdekteki akı E = 4,44·f·N·Φ_m gereği aynı kalmak zorundadır; primer bu yüzden N₁·I₁′ = N₂·I₂ olacak kadar ek akım çeker. Sonuçta çekirdekteki net mıknatıslama kuvveti yükten neredeyse bağımsızdır (yalnız I_m kadar): iki sargının yük akımları birbirinin manyetik etkisini götürür, gücü ise taşır.' },
      { recap: ['V₂ = n·V₁ akının iki sargıda ortak olmasından, I₁ = n·I₂ güç dengesinden gelir (n = N₂/N₁).', 'Gerçek trafo: seri sargı dirençleri (ve kaçak reaktans), paralel mıknatıslanma kolu (L_m, R_c), ortada ideal trafo.', 'Bir taraftaki empedans öbür tarafa n² ile taşınır: sekonder → primer için R/n².', 'Boşta deney paralel kolu, kısa devre deneyi seri kolu ölçer; her deney öbür kolu ihmal edilebilir kılar.', 'Verim η = P₂/(P₂ + P_cu + P_fe); en büyük değer P_cu = P_fe olan yükte.'] },
      {
        check: [
          { q: '1:2 yükseltici trafonun sekonderine 100 Ω bağlıysa primerden bakınca kaç ohm görünür?', a: 'n = 2 ⇒ R′ = 100 / 2² = 25 Ω. Yükseltici trafo yükü primerden küçük gösterir.' },
          { q: 'Boşta çalışan trafonun primer akımı neden V/R_p kadar büyük değildir?', a: `Akımı L_m’nin reaktansı ω·L_m sınırlar (bu modelde ≈ ${fmt(T_W * T_LM, 0)} Ω), R_p yalnız 0,5 Ω’dur. Akı değişimi primerde kaynağa karşı koyan bir gerilim endükler.` },
          { q: '50 Hz için tasarlanmış trafoya aynı gerilimde 25 Hz uygularsan ne olur?', a: 'E = 4,44·f·N·Φ_m’ye göre akı iki katına çıkmak zorundadır; çekirdek doyar, mıknatıslanma akımı çok büyür ve trafo ısınır.' },
          { q: 'Yük arttıkça sekonder gerilimi neden düşer? Hangi elemanlar sorumludur?', a: 'Yük akımı seri dirençlerden (R_p, R_s, hat) ve gerçek trafoda kaçak reaktanslardan geçer; bunlardaki düşüm çıkıştan eksilir. Paralel L_m kolu bu düşüme neredeyse katkı yapmaz.' },
          { q: 'Kısa devre deneyinde ölçülen güç neden demir kaybını içermez?', a: 'Uygulanan gerilim anmanın yalnız %3–10’u olduğundan akı ve demir kaybı (≈ V²’ye bağlı) çok küçüktür; ölçülen güç neredeyse tamamen I²·R_eş’dir.' },
        ],
      },
    ],
  'l25-zitemk': [
      { h: 'Neden önemli?' },
      { p: 'Bir matkabı çalıştırdığın an evdeki lambaların bir anlığına sönükleştiğini fark etmiş olabilirsin; ya da oyuncak arabanın motorunu parmağınla durdurunca pilin hızla ısındığını. İkisinin de nedeni aynı: duran bir DC motor, döndüğü zamankinin onlarca katı akım çeker. Motoru dönerken “frenleyen”, akımı kendiliğinden sınırlayan bir gerilim vardır: **zıt EMK**. Sürücü kartı seçerken, sigorta boyutlandırırken ya da motorun neden yandığını anlamaya çalışırken bu dersteki tek denklem, V = E + I_a·R_a, işin merkezindedir.' },
      { h: 'Makinenin iki denklemi' },
      { p: 'Sabit uyartımlı (ya da sabit mıknatıslı) DC makinede endüvi iletkenleri alan içinde döner ve hızla orantılı bir gerilim endüklenir: **zıt EMK**. Aynı sabit, akımı momente bağlar. Motor çalışmada E, uygulanan gerilime karşı koyar; akımı belirleyen aradaki farktır.' },
      { p: '**E = K·ω ve T = K·I neden aynı K ile yazılır?** Rotorda, alan B içinde uzunluğu l olan ve r yarıçapında dönen bir iletken düşün. Çevresel hızı v = ω·r’dir; hareket eden iletkende e = B·l·v = B·l·r·ω gerilimi endüklenir. Aynı iletkenden I akarsa F = B·I·l kuvveti, r kolunda B·l·r·I momenti oluşturur. Seri bağlı z iletken için iki ifade de aynı çarpanı taşır: K = z·B·l·r (genel olarak K = k·Φ). Sonuç güç dengesiyle de doğrulanır: E·I = K·ω·I = T·ω. Elektriksel tarafta “kaybolan” E·I gücü, milde mekanik güç olarak ortaya çıkar.' },
      { formula: 'E = K·ω        T = K·I_a        V = E + I_a·R_a  (+ L_a·dI_a/dt)', where: 'K = k·Φ (V·s/rad = N·m/A), ω açısal hız (rad/s), R_a endüvi direnci. Elektriksel güç E·I_a = T·ω: mile aktarılan mekanik güç.' },
      { h: 'Kalkış ve kararlı hal' },
      { p: `Duran motorda ω = 0 → **E = 0**: akımı yalnız R_a sınırlar, I_kalkış = V / R_a. Motor hızlandıkça E büyür, akım düşer; kararlı halde akım yalnızca sürtünme ve yük momentini karşılayacak kadardır. Büyük makinelerde R_a çok küçük olduğundan doğrudan yol verme anma akımının 10–20 katını çeker; bu yüzden **yol verme direnci** (ya da düşük gerilimle yol verme) kullanılır ve motor hızlanınca devreden çıkarılır.` },
      { p: 'Bu bir geri besleme döngüsüdür: akım moment üretir, moment hızı artırır, hız E’yi büyütür, E akımı azaltır. Döngü, motor momentinin yük momentine eşit olduğu hızda dengeye gelir. Mil zorlanınca hız düşer, E azalır, akım artar ve motor daha çok moment üretir; motor yüke kendiliğinden uyum sağlar. Bedeli: tamamen durdurulan (kilitlenen) motorda akım kalkış akımına çıkar ve sargı I²·R_a ile hızla ısınır.' },
      { h: 'Mekanik tarafın elektriksel eşdeğeri' },
      { p: 'Hareket denklemi J·dω/dt = K·I_a − B·ω − T_yük, ω = E/K yazılıp K’ye bölünürse **(J/K²)·dE/dt = I_a − E/(K²/B) − T_yük/K** olur. Bu, uçlarındaki gerilim E olan bir **kondansatör** (C = J/K²) ile ona paralel bir **direncin** (R_B = K²/B) düğüm denklemidir. Yani atalet kondansatör, viskoz sürtünme paralel direnç gibi davranır; kondansatör gerilimi doğrudan zıt EMK’dır.' },
      { table: { head: ['Mekanik büyüklük', 'Elektriksel karşılık', 'Neden?'], rows: [['Açısal hız ω', 'Kondansatör gerilimi E = K·ω', 'E, hızla doğru orantılı'], ['Motor momenti T', 'Endüvi akımı I_a = T/K', 'Moment, akımla doğru orantılı'], ['Atalet J', 'Kondansatör C = J/K²', 'İkisi de ani değişime direnir: hız da gerilim de sıçramaz'], ['Viskoz sürtünme B', 'Paralel direnç R_B = K²/B', 'Kayıp, hızla (gerilimle) orantılı akım çeker'], ['Kinetik enerji ½·J·ω²', 'Kondansatör enerjisi ½·C·E²', 'C·E² = (J/K²)·K²·ω² = J·ω²'], ['Yük momenti T_yük', 'E düğümünden çekilen akım T_yük/K', 'Ek moment = ek akım']] } },
      { fig: motorFig, caption: 'Bu dersteki devre: R_a’dan sonra gelen düğümün gerilimi E = K·ω, R_a’dan geçen akım I_a = T/K. Mekanik zaman sabiti τ_m = (R_a ∥ R_B)·C.' },
      { p: `Seçilen motor: K = 0,02 V·s/rad, R_a = 2,5 Ω, J = C·K² = ${fmt(M_C * M_K * M_K * 1e4, 2)}·10⁻⁴ kg·m² (volanlı), B = K²/R_B. τ_m ≈ ${fmt(M_TAU, 2)} s: kalkışı ampermetrede gözle izleyebilirsin.` },
      { p: '**Zaman sabitinin türetilmesi.** Şalter kapandığında kondansatörü (E düğümünü) Thevenin eşdeğeri besler: V_th = V·R_B/(R_a + R_B), R_th = R_a ∥ R_B. RC devresi gibi E(t) = V_th·(1 − e^(−t/τ_m)), τ_m = R_th·C olur. Akım I_a(t) = (V − E(t))/R_a; t = 0’da V/R_a, sonsuzda V/(R_a + R_B). Yol verme direnci R_a’ya eklenirse hem başlangıç akımı küçülür hem τ_m büyür: motor daha yavaş hızlanır.' },
      { fig: plot({ series: [{ fn: (t) => (M_V - M_ESS * (1 - Math.exp(-t / M_TAU))) / M_RA, label: 'doğrudan (R_a)' }, { fn: (t) => (M_V - M_ESS2 * (1 - Math.exp(-t / M_TAU2))) / M_RY, label: 'R_yol ile (R_a + 7,5 Ω)' }], x0: 0, x1: 8, y0: 0, y1: 2.2, xlabel: 't (s)', ylabel: 'I_a (A)', vlines: [{ x: M_TAU, label: 'τ_m' }] }), caption: `Uygulamadaki motorun kalkış akımı. Doğrudan yol vermede 2 A’den başlar, τ_m ≈ ${fmt(M_TAU, 2)} s ile düşer; yol verme direnciyle 0,5 A’den başlar, τ ≈ ${fmt(M_TAU2, 1)} s ile daha yavaş oturur ve kararlı akım da biraz düşer.` },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Anma çalışması ve kalkış',
          q: '48 V’luk bir DC motorda R_a = 0,2 Ω, K = 0,15 V·s/rad, anma akımı 10 A. Anma çalışmasında zıt EMK ve hız ne olur? Doğrudan yol verilirse kalkış akımı anma akımının kaç katıdır? Kalkışı anma akımının 2 katıyla sınırlayan seri direnç kaç ohm’dur?',
          given: ['V = 48 V', 'R_a = 0,2 Ω', 'K = 0,15 V·s/rad', 'I_anma = 10 A'],
          steps: [`E = V − I·R_a = 48 − 10 × 0,2 = ${fmt(G_E, 0)} V.`, `ω = E / K = ${fmt(G_E, 0)} / 0,15 ≈ ${fmt(G_W, 1)} rad/s ≈ ${fmt(G_RPM, 0)} dev/dk.`, `Kalkışta E = 0: I = 48 / 0,2 = ${fmt(G_IST, 0)} A, yani anma akımının ${fmt(G_IST / G_IN, 0)} katı.`, `İstenen 20 A: 48 / (0,2 + R_yol) = 20 ⇒ R_yol = 2,4 − 0,2 = ${fmt(G_RYOL, 1)} Ω.`],
          result: `Anma hızı ≈ ${fmt(G_RPM, 0)} dev/dk; doğrudan yol verme ${fmt(G_IST, 0)} A çeker. ${fmt(G_RYOL, 1)} Ω’luk yol verme direnci bunu 20 A’e indirir.`,
          verify: [G_RYOL, 2.2, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Uygulamadaki motor 1 s sonra nerede?',
          q: 'Uygulama devresinde (V = 5 V, R_a = 2,5 Ω, C = 0,47 F, R_B = 47,5 Ω) şalter kapandıktan 1 s sonra E ve I_a kaçtır? E’nin 4,5 V’a ulaşması ne kadar sürer?',
          given: ['V = 5 V', 'R_a = 2,5 Ω, R_B = 47,5 Ω', 'C = 0,47 F'],
          steps: [`Thevenin: V_th = 5 × 47,5 / 50 = ${fmt(M_ESS, 2)} V, R_th = 2,5 ∥ 47,5 = ${fmt((M_RA * M_RB) / (M_RA + M_RB), 3)} Ω.`, `τ_m = ${fmt((M_RA * M_RB) / (M_RA + M_RB), 3)} × 0,47 ≈ ${fmt(M_TAU, 3)} s.`, `E(1 s) = ${fmt(M_ESS, 2)} × (1 − e^(−1/${fmt(M_TAU, 3)})) ≈ ${fmt(M_E1, 2)} V; I_a = (5 − ${fmt(M_E1, 2)}) / 2,5 ≈ ${fmt(M_I1, 2)} A.`, `4,5 V için: 1 − e^(−t/τ) = 4,5 / ${fmt(M_ESS, 2)} ⇒ t = τ·ln(${fmt(M_ESS, 2)} / ${fmt(M_ESS - 4.5, 2)}) ≈ ${fmt(M_T45, 2)} s.`],
          result: `1 s sonra E/E_son ≈ ${fmt(M_E1 / M_ESS, 2)}: motor henüz son hızına ulaşmamıştır ve hâlâ ≈ ${fmt(M_I1, 2)} A çeker. E ≥ 4,5 V için en az ≈ ${fmt(M_T45, 1)} s beklemelisin.`,
          verify: [M_I1, (M_V - M_ESS * (1 - Math.exp(-1 / M_TAU))) / M_RA, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: Motor generatöre döndüğünde',
          q: 'Örnek 1’deki motor (48 V, R_a = 0,2 Ω, K = 0,15) yokuş aşağı inen bir aracın tekerleği tarafından 330 rad/s’ye zorlanıyor. Endüvi akımı ve güç akışının yönü ne olur?',
          given: ['ω = 330 rad/s', 'V = 48 V'],
          steps: [`E = K·ω = 0,15 × 330 = ${fmt(G_EGEN, 1)} V > V.`, `I_a = (V − E) / R_a = (48 − ${fmt(G_EGEN, 1)}) / 0,2 = ${fmt(G_IGEN, 1)} A: akım ters döndü.`, `Kaynağa giren güç V·|I| = 48 × ${fmt(-G_IGEN, 1)} = ${fmt(-G_IGEN * G_V, 0)} W; moment T = K·I ≈ ${fmt(G_K * G_IGEN, 3)} N·m, yani mil frenleniyor.`],
          result: `Makine generatör olarak çalışır: E > V olduğunda aynı denklem negatif akım verir ve ≈ ${fmt(-G_IGEN * G_V, 0)} W kaynağa geri döner (rejeneratif frenleme).`,
          verify: [G_IGEN, -7.5, 1e-9],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', title: 'Motoru bir direnç gibi hesaplamak', text: 'Etiketteki “R_a = 2,5 Ω” ile I = V/R_a yazmak yalnız kalkış anı için doğrudur. Dönen motorda I = (V − E)/R_a’dır ve çok daha küçüktür. Multimetreyle ölçülen sargı direnci, çalışma akımını tahmin etmeye yetmez.' },
      { box: 'mistake', title: 'Birimleri karıştırmak', text: 'K, V·s/rad cinsinden verildiyse ω rad/s olmalıdır. Hız dev/dk ise önce ω = 2π·n/60 ile çevir. K’yi V/(1000 dev/dk) olarak veren katalogları da aynı dönüşümle SI birimine getir; T = K·I yalnız SI birimiyle doğrudur.' },
      { box: 'mistake', title: 'Yol verme direncini devrede unutmak', text: 'Seri direnç yalnız kalkış içindir. Çalışma sırasında devrede kalırsa hızı düşürür ve I²·R kadar sürekli ısı üretir; uygulamanın son adımında bunu ölçeceksin.' },
      { box: 'warn', text: 'Simülatördeki hazır **DC motor** parçası tezgâhta zıt EMK üretmez (yalnız Robot dünyasında tekerlek dönerken üretir); tek başına bir sargı direnci, yani **rotoru kilitli** bir motor gibi davranır. Bu yüzden bu derste makine, eşdeğer devresiyle kurulmuştur. Endüvi endüktansı L_a ihmal edilmiştir.' },
      { box: 'note', title: 'Gerçek motorda başka neler var?', text: 'Endüktans L_a, elektriksel zaman sabiti τ_e = L_a/R_a’yı (tipik olarak birkaç ms) getirir: akım kalkışta anlık değil, bu sürede yükselir; τ_e ≪ τ_m olduğu için çoğu hesapta ihmal edilir. Fırçalarda 1–2 V civarında sabit bir düşüm, mekanik tarafta hızdan bağımsız Coulomb sürtünmesi vardır ve sargı ısındıkça R_a artar. Bu eşdeğer devrede bunlar modellenmez.' },
      { box: 'tip', title: 'Fiziksel anlamı: zıt EMK bir hız ölçerdir', text: 'E = K·ω olduğundan endüvi geriliminden I_a·R_a düşümü çıkarılırsa hız bulunur; ucuz sürücüler takometre kullanmadan hızı böyle kestirir (IR kompanzasyonu). Aynı ilke makineyi jeneratör yapar: mil elle çevrilince uçlarda E = K·ω görünür. Bir motorun K’sini ölçmenin en kolay yolu da budur: mili bilinen bir hızda döndür, uçlardaki açık devre gerilimini ölç ve hıza (rad/s) böl.' },
      { recap: ['Aynı K iki denklemi bağlar: E = K·ω ve T = K·I_a; güç dengesi E·I_a = T·ω.', 'Endüvi denklemi V = E + I_a·R_a: akımı belirleyen V ile E arasındaki farktır.', 'Kalkışta E = 0 olduğundan I = V/R_a çok büyüktür; yol verme direnci ya da düşük gerilim bunu sınırlar.', 'Atalet ↔ C = J/K², viskoz sürtünme ↔ R_B = K²/B; kalkış bir RC dolmasıdır, τ_m = (R_a ∥ R_B)·C.', 'E > V olursa akım ters döner: makine generatör olur ve enerji kaynağa geri akar.'] },
      {
        check: [
          { q: 'Motorun hızı iki katına çıkarsa (alan sabit) zıt EMK ve aynı akımdaki moment nasıl değişir?', a: 'E = K·ω iki katına çıkar; moment T = K·I hızdan bağımsızdır, aynı akımda aynı kalır.' },
          { q: 'Uygulamadaki devrede C’yi iki katına çıkarsan (daha ağır volan) kararlı hız ve kalkış süresi ne olur?', a: 'Kararlı E (dolayısıyla hız) değişmez, çünkü kararlı halde kondansatör akım çekmez. τ_m = (R_a ∥ R_B)·C iki katına çıkar: motor iki kat yavaş hızlanır.' },
          { q: 'Sürtünme artarsa (B büyürse) eşdeğer devrede ne değişir ve kararlı akım nasıl etkilenir?', a: 'R_B = K²/B küçülür; kararlı akım V/(R_a + R_B) artar, E ve hız düşer.' },
          { q: 'Neden kalkış akımını sınırlamak için kalıcı bir seri direnç yerine motor hızlanınca devreden çıkan bir direnç kullanılır?', a: 'Kalıcı direnç çalışma sırasında hızı düşürür ve sürekli I²·R kaybı üretir. Kalkışta E = 0 olduğu için sınırlama gerekir; motor hızlanınca E akımı kendisi sınırlar.' },
          { q: 'Bir motorun E·I_a ile hesaplanan gücü ile V·I_a arasındaki fark nereye gider?', a: 'I_a²·R_a olarak sargıda ısıya. V·I_a = E·I_a + I_a²·R_a; ilki mile giden mekanik güçtür.' },
        ],
      },
    ],
  'l25-hizmoment': [
      { h: 'Neden önemli?' },
      { p: 'Bir konveyör bandına yük konunca bandın yavaşlamasını istemezsin; bir vantilatörün hızını ise düğmeyle ayarlamak istersin. Motor seçerken katalogda ilk bakılan grafik bu yüzden **hız–moment karakteristiği**dir: motorun her yükte hangi hızla döneceğini, ne kadar zorlanabileceğini ve en çok güç verdiği noktayı tek bir doğruda gösterir. Bu ders, 25.2’deki eşdeğer devreden bu doğruyu türetir ve hızı ayarlamanın iki yolunu (gerilim ve seri direnç) verim açısından karşılaştırır.' },
      { h: 'Karakteristiğin türetilmesi' },
      { p: 'V = E + I_a·R_a denkleminde E = K·ω ve I_a = T/K yazılırsa hız, momentin doğrusal bir fonksiyonu olur. Doğru, düşey ekseni **boşta hızda** (ω₀ = V/K), yatay ekseni **kilitli rotor momentinde** (T_k = K·V/R_a) keser.' },
      { steps: ['Endüvi denklemiyle başla: V = E + I_a·R_a.', 'Zıt EMK’yı hızla yaz: E = K·ω.', 'Akımı momentle yaz: I_a = T/K. Yerine koy: V = K·ω + (T/K)·R_a.', 'ω’yı yalnız bırak: ω = V/K − (R_a/K²)·T.', 'T = 0 koy: boşta hız ω₀ = V/K. ω = 0 koy: kilitli rotor momenti T_k = K·V/R_a (bu, kalkış akımı V/R_a’nın momentidir).'] },
      { formula: 'ω = V / K − (R_a / K²) · T', where: 'Eğim −R_a/K²: endüvi direnci küçükse doğru yataya yakındır, yani yük değişse de hız az değişir (şönt/sabit mıknatıslı motorun “sert” karakteristiği).' },
      { fig: plot({ series: [{ fn: (T) => cW(12, T), label: 'V = 12 V' }, { fn: (T) => cW(6, T), label: 'V = 6 V' }, { fn: (T) => 8.8 * T, label: 'yük: R_y = 22 Ω', dash: true }, { fn: (T) => 4 * T, label: 'yük: R_y = 10 Ω', dash: true }], x0: 0, x1: 100, y0: 0, y1: 260, xlabel: 'Moment T (mN·m)', ylabel: 'ω (rad/s)', marks: [{ x: 25, y: 220, label: 'A' }, { x: 50, y: 200, label: 'B' }, { x: 25, y: 100, label: 'C' }] }), caption: 'Motor doğruları (K = 0,05, R_a = 2 Ω) ve viskoz yük doğruları. Çalışma noktası kesişimdir: A (12 V, hafif yük), B (12 V, ağır yük), C (6 V, ağır yük).' },
      { h: 'Yük ve çalışma noktası' },
      { p: 'Fan, pompa gibi yüklerin momenti hızla artar. En basit model viskoz yüktür: T_yük = b·ω. 25.2’deki eşdeğerde bu, E düğümüne paralel **R_y = K²/b** direncidir: küçük direnç = ağır yük. Kararlı halde motor momenti yük momentine eşittir; çalışma noktası iki doğrunun kesişimidir.' },
      { h: 'Hız kontrol yöntemleri' },
      { table: { head: ['Yöntem', 'Karakteristiğe etkisi', 'Değerlendirme'], rows: [['Endüvi gerilimi V', 'Doğru **paralel kayar** (ω₀ ∝ V, eğim aynı)', 'Verimli, geniş aralık; PWM/kıyıcı ya da kontrollü doğrultucu gerekir'], ['Endüviye seri direnç', 'ω₀ aynı, **eğim artar** (karakteristik yumuşar)', 'Basit ama direnç ısınır, hız yüke çok bağlı olur'], ['Alan zayıflatma (K ↓)', 'ω₀ artar, moment/akım düşer', 'Anma hızının üstü için; bu modelde K sabittir (yalnız teoride)']] } },
      { formula: 'Hız regülasyonu = (ω₀ − ω_yük) / ω_yük        η ≈ E / V  (yalnız bakır kaybı varken)', where: 'E·I_a mekanik güç, I_a²·R_a kayıptır; V·I_a = E·I_a + I_a²·R_a.' },
      { p: '**Neden η = E/V?** Kaynaktan çekilen güç V·I_a, mile giden E·I_a’dır; oranları E/V = ω/ω₀ olur. Yani bu basit modelde verim yalnız hıza bağlıdır: motor boşta hıza yakın dönerken verimli, yavaş dönerken verimsizdir. Seri dirençle hız düşürmenin neden kötü olduğu buradan da görülür: direnç E’yi küçültür ama V’yi değiştirmez, η = E/V düşer. Gerilim kontrolünde ise V ile E birlikte küçülür, oran korunur.' },
      { h: 'En büyük güç ve güç eğrisi' },
      { p: 'Mekanik güç P = T·ω = T·(ω₀ − (R_a/K²)·T)’dir: T’ye göre bir paraboldür. Türevi sıfırlarsan dP/dT = ω₀ − 2(R_a/K²)·T = 0 ⇒ T = T_k/2 ve ω = ω₀/2. En büyük güç P_max = (T_k/2)·(ω₀/2) = V²/(4R_a) olur; bu, “en büyük güç aktarımı” teoremindeki durumun aynısıdır (E düğümünden bakınca kaynak R_a iç dirençli bir V kaynağıdır). Ama bu noktada verim yalnız %50’dir ve akım kalkış akımının yarısıdır: motorlar sürekli bu noktada değil, boşta hıza çok daha yakın çalıştırılır.' },
      { fig: plot({ series: [{ fn: (T) => (T * cW(12, T)) / 1000, label: 'P = T·ω (W)' }, { fn: (T) => (cW(12, T) / (C_V / C_K)) * 20, label: 'η × 20 (η = ω/ω₀)', dash: true }], x0: 0, x1: C_TK, y0: 0, y1: 20, xlabel: 'Moment T (mN·m)', ylabel: 'P (W)', vlines: [{ x: C_TK / 2, label: 'T_k / 2' }] }), caption: `Uygulamadaki motorun 12 V’taki güç eğrisi: T_k = ${fmt(C_TK, 0)} mN·m, P_max = 12² / (4 × 2) = ${fmt((C_V * C_V) / (4 * C_RA), 0)} W. Kesikli çizgi verimi 20 ile çarpılmış olarak gösterir: tepe güçte verim %50’dir.` },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Katalog motorunun karakteristiği',
          q: '36 V’luk bir DC motorda K = 0,12 V·s/rad ve R_a = 0,8 Ω. Boşta hızı, kilitli rotor momentini bul. Mil 1,2 N·m ile yüklenince hız, akım, mekanik güç ve verim ne olur?',
          given: ['V = 36 V', 'K = 0,12 V·s/rad', 'R_a = 0,8 Ω', 'T = 1,2 N·m'],
          steps: [`ω₀ = 36 / 0,12 = ${fmt(S_W0, 0)} rad/s; T_k = 0,12 × 36 / 0,8 = ${fmt(S_TK, 1)} N·m.`, `Eğim R_a/K² = 0,8 / 0,0144 ≈ ${fmt(S_SL, 2)} (rad/s)/(N·m).`, `ω = ${fmt(S_W0, 0)} − ${fmt(S_SL, 2)} × 1,2 ≈ ${fmt(S_W, 1)} rad/s; I_a = 1,2 / 0,12 = ${fmt(S_I, 0)} A.`, `P = T·ω = 1,2 × ${fmt(S_W, 1)} = ${fmt(S_PM, 0)} W. E = K·ω = ${fmt(S_E, 0)} V, η = E/V ≈ %${fmt(S_ETA, 1)}.`, `Kontrol: V·I = 360 W = ${fmt(S_PM, 0)} W + I²·R_a = ${fmt(S_I * S_I * S_RA, 0)} W.`],
          result: `Hız ≈ ${fmt(S_W, 0)} rad/s, akım ${fmt(S_I, 0)} A, mile ${fmt(S_PM, 0)} W gider; verim ≈ %${fmt(S_ETA, 0)}.`,
          verify: [S_PM + S_I * S_I * S_RA, S_V * S_I, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Uygulamadaki motor, 15 Ω’luk yükle',
          q: 'Uygulamadaki motor (12 V, R_a = 2 Ω, K = 0,05) viskoz yükü temsil eden R_yük = 15 Ω ile çalışıyor. Akım, moment, E ve hız kaçtır? Sonucu karakteristik doğrusuyla doğrula.',
          given: ['V = 12 V', 'R_a = 2 Ω', 'R_yük = 15 Ω', 'K = 0,05 V·s/rad'],
          steps: [`Kararlı halde kondansatör akım çekmez: I_a = 12 / (2 + 15) ≈ ${fmt(Y2_I, 3)} A.`, `T = K·I_a = 0,05 × ${fmt(Y2_I, 3)} ≈ ${fmt(Y2_T, 1)} mN·m.`, `E = I_a·R_yük = ${fmt(Y2_E, 2)} V ⇒ ω = E/K ≈ ${fmt(Y2_E / C_K, 1)} rad/s.`, `Karakteristikten: ω = 240 − 800 × ${fmt(Y2_T / 1000, 4)} ≈ ${fmt(cW(12, Y2_T), 1)} rad/s: aynı sonuç.`],
          result: `Çalışma noktası ≈ (${fmt(Y2_T, 1)} mN·m, ${fmt(Y2_E / C_K, 0)} rad/s). Viskoz yükte ω = (V/K)·R_yük/(R_a + R_yük) kısa yolu da kullanılabilir.`,
          verify: [Y2_E / C_K, cW(12, Y2_T), 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: Gerilimle mi, seri dirençle mi yavaşlatmalı?',
          q: 'Aynı motor R_yük = 22 Ω ile dönerken hızı 110 rad/s’ye indirmek istiyorsun. (a) Besleme gerilimi kaç olmalı? (b) 12 V’ta kalıp seri direnç eklersen kaç ohm gerekir? İki yöntemde verimi karşılaştır.',
          given: ['ω hedef = 110 rad/s', 'R_yük = 22 Ω', 'R_a = 2 Ω'],
          steps: [`Hedef E = K·ω = 0,05 × 110 = ${fmt(Y3_E, 2)} V; bu hızda yük akımı I = E / R_yük = ${fmt(Y3_I, 3)} A (yük aynı, akım aynı).`, `(a) V = E + I·R_a = ${fmt(Y3_E, 2)} + ${fmt(Y3_I, 3)} × 2 = ${fmt(Y3_V, 2)} V. Verim E/V ≈ %${fmt((Y3_E / Y3_V) * 100, 1)}.`, `(b) 12 = ${fmt(Y3_E, 2)} + ${fmt(Y3_I, 3)} × (2 + R_s) ⇒ R_s = ${fmt(Y3_RS, 0)} Ω. Verim E/V = ${fmt(Y3_E, 2)} / 12 ≈ %${fmt((Y3_E / 12) * 100, 1)}.`, `Seri dirençteki kayıp: ${fmt(Y3_I, 3)}² × ${fmt(Y3_RS, 0)} = ${fmt(Y3_PRS, 2)} W; mile giden güç ise yalnız ${fmt(Y3_E * Y3_I, 3)} W.`],
          result: `Aynı hız iki yolla da elde edilir ama seri direnç, mile verilenden fazla gücü ısıya çevirir. Bu yüzden hız kontrolü gerilimle (pratikte PWM ile, 25.4) yapılır.`,
          verify: [Y3_RS, 24, 1e-9],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'tip', text: 'Bu derste hız doğrudan ölçülmez: voltmetredeki E’yi K = 0,05 V·s/rad’a böl (ω = 20·E). Moment de akımdan gelir: T = 0,05·I_a (1 A ↔ 50 mN·m).' },
      { box: 'mistake', title: 'mN·m ile N·m’yi karıştırmak', text: 'Eğim R_a/K² (rad/s)/(N·m) birimindedir. Moment mN·m ile verilmişse önce 1000’e böl: 25 mN·m = 0,025 N·m. Aksi hâlde hız düşümü 1000 kat büyük çıkar.' },
      { box: 'mistake', title: 'Seri direncin boşta hızı değiştirdiğini sanmak', text: 'T = 0’da akım sıfırdır; seri dirençte gerilim düşmez, motor yine V/K’ya ulaşır. Seri direnç yalnız eğimi artırır: yük bindikçe hız çok daha fazla düşer.' },
      { box: 'mistake', title: 'Çalışma noktasını yalnız motordan bulmaya çalışmak', text: 'Motor doğrusu tek başına hızı belirlemez; her hız için bir moment verir. Hangi hızda dönüleceğini yükün karakteristiği belirler: iki eğrinin kesişimi aranır.' },
      { box: 'note', title: 'Gerçek motor ve bu model', text: 'Burada K sabittir, yük saf viskozdur ve tek kayıp R_a’dır. Gerçek motorda boşta da sürtünme ve demir kaybı için bir boşta akım I₀ akar, sargı ısındıkça R_a yaklaşık %0,4/°C artar (karakteristik yumuşar) ve fırçalı motorda büyük akımda endüvi reaksiyonu akıyı azaltır. Seri uyartımlı motorların karakteristiği hiç doğrusal değildir; bu modeller simülatörde kurulmaz. Atalet burada 10 000 µF’lık bir elektrolitik kondansatörle temsil edilir; kararlı hal değerlerini etkilemez, yalnız oturma süresini belirler.' },
      { box: 'tip', title: 'Katalogdan karakteristik çıkarmak', text: 'Motor kataloglarında genellikle anma geriliminde boşta hız n₀ (dev/dk), kilitli rotor (stall) momenti T_k ve akımı I_k verilir. Önce ω₀ = 2π·n₀/60 ile rad/s’ye çevir; sonra K ≈ V/ω₀, R_a ≈ V/I_k bulunur ve T_k ≈ K·I_k ile tutarlılık sınanır. Fiziksel anlamı: iki uç nokta (T = 0 ve ω = 0) doğrunun tamamını belirler; aradaki her çalışma noktası bu iki sayıdan hesaplanabilir.' },
      { recap: ['V = E + I_a·R_a, E = K·ω, I_a = T/K ⇒ ω = V/K − (R_a/K²)·T.', 'Boşta hız V/K, kilitli rotor momenti K·V/R_a; eğim R_a/K² ne kadar küçükse motor o kadar “sert”tir.', 'Çalışma noktası motor ve yük karakteristiklerinin kesişimidir; viskoz yük E düğümüne paralel R_y = K²/b olarak modellenir.', 'Bu modelde verim η = E/V = ω/ω₀; en büyük güç T_k/2’de ve %50 verimle.', 'Gerilim kontrolü doğruyu paralel kaydırır ve verimi korur; seri direnç eğimi artırır ve gücü ısıya çevirir.'] },
      {
        check: [
          { q: 'K iki katına çıkarılırsa (daha güçlü mıknatıs) boşta hız ve eğim nasıl değişir?', a: 'ω₀ = V/K yarıya iner, eğim R_a/K² dörtte birine düşer: motor daha yavaş ama çok daha sert olur.' },
          { q: 'Uygulamadaki motor 12 V’ta R_yük = 30 Ω ile dönerken verimi kaçtır (yalnız bakır kaybı)?', a: `E = 12 × 30/32 = ${fmt((12 * 30) / 32, 2)} V, η = E/V ≈ %${fmt((30 / 32) * 100, 1)}. Yük hafifledikçe (R_yük büyüdükçe) verim artar.` },
          { q: 'Bir motorun sürekli kilitli rotor durumunda çalıştırılması neden tehlikelidir?', a: 'ω = 0’da E = 0, akım V/R_a’ya çıkar ve tüm güç I²·R_a olarak sargıda ısıya döner; mile hiç güç gitmez.' },
          { q: 'Viskoz yükte gerilim yarıya indirilince akım neden de yarıya iner?', a: 'Eşdeğer devre doğrusal bir bölücüdür: I_a = V/(R_a + R_y). V yarıya inince I_a ve E de yarıya iner.' },
          { q: 'Sabit momentli bir yükte (ör. vinç) seri direnç eklemek akımı değiştirir mi?', a: 'Hayır: moment sabitse I_a = T/K de sabittir. Direnç yalnız E’yi, dolayısıyla hızı düşürür ve I²·R kadar ek kayıp getirir.' },
        ],
      },
    ],
  'l25-pwm': [
      { h: 'Neden önemli?' },
      { p: 'Elektrikli scooterın gaz kolu, akülü matkabın tetiği, robot arabanın tekerleği: hepsinde pil gerilimi sabittir ama motor hızı ayarlanır. 25.3’te hızı en verimli ayarlamanın yolunun endüvi gerilimini değiştirmek olduğunu gördün; ama ayarlı bir güç kaynağı pahalı ve hantaldır, seri direnç ise ısı üretir. Çözüm gerilimi **çok hızlı açıp kapamak**tır. Bu dersteki kıyıcı (PWM) ve H-köprü, bir Arduino pininden çıkan 5 V’luk lojik sinyalin onlarca wattlık bir motoru iki yönde ve kademesiz sürmesini sağlar.' },
      { h: 'Kıyıcı: 25.3’teki gerilim kontrolünün pratik yolu' },
      { p: 'Ayarlı gerilim kaynağı yerine sabit V_dc hızla açılıp kapatılır. Anahtarlama periyodu T, iletim süresi t_on ise **doluluk oranı D = t_on/T** olur. Endüvi endüktansı ve rotor ataleti alçak geçiren filtre gibi davranır: motor, dalganın **ortalamasını** “görür”. Anahtar ya tam iletimde ya tam kesimde olduğundan (ideal olarak) güç harcamaz: seri dirençle kontrolün tersine verimlidir.' },
      { p: '**Ortalamanın türetilmesi.** Bir periyotta gerilim t_on süresince V_on, kalan sürede 0’dır. Ortalama, integralin periyoda bölümüdür: V_ort = (1/T)·∫v dt = (V_on·t_on + 0)/T = D·V_on. Motor neden ortalamayı “görür”? Endüvi denklemi V = E + R_a·i + L_a·di/dt’nin bir periyot boyunca ortalamasını al. Kararlı durumda akım periyodun başında ve sonunda aynı değerdedir, dolayısıyla L_a·di/dt teriminin ortalaması sıfırdır. Geriye V_ort = E + R_a·I_ort kalır: 25.3’teki her denklem, V yerine D·V_on yazılarak aynen kullanılır.' },
      { formula: 'V_ort = D · V_on        V_on = V_dc · R_a / (R_a + 2·R_on)        ω ≈ (V_ort − I_a·R_a) / K', where: 'R_on: iletimdeki her anahtarın direnci (L298N modelinde 1,6 Ω; akım yolunda bir üst, bir alt anahtar vardır). Arduino’da D = analogWrite değeri / 255.' },
      { fig: plot({ series: [{ pts: pwmPts(0.5), label: 'v_motor (D = 0,5)' }], x0: 0, x1: 3, y0: 0, y1: 12, xlabel: 't / T', ylabel: 'V', hlines: [{ y: H_VON * 0.5, label: 'V_ort = D·V_on' }], ticksX: [0, 1, 2, 3] }), caption: `Motor uçlarındaki kıyılmış gerilim: iletimde V_on ≈ ${fmt(H_VON, 2)} V (12 V’tan köprü düşümü çıkmış), ortalaması D ile orantılı.` },
      { box: 'tip', title: 'Benzetme ve sınırı', text: 'PWM, bir musluğu saniyede yüzlerce kez tamamen açıp kapatmaya benzer: kova (motorun ataleti) ortalama debiyle dolar. Benzetme şurada bozulur: güç hesabında ortalama yetmez. Omik bir yükte ısı, gerilimin karesiyle orantılıdır; açık aralıktaki tam gerilimin karesi, ortalamanın karesinden büyüktür.' },
      { h: 'H-köprü ve dört bölge' },
      { fig: hbridgeFig, caption: 'H-köprü: dört anahtar, ortada motor. S1 + S4 iletimdeyken OUT1 artıya, OUT2 toprağa bağlanır (ileri); S3 + S2 iletimdeyken yön ters döner. Aynı koldaki iki anahtar (S1 ile S2) asla birlikte iletime girmemelidir: besleme kısa devre olur.' },
      { table: { head: ['Bölge', 'V_motor', 'I_a', 'Çalışma'], rows: [['I', '+', '+', 'İleri motor'], ['II', '+', '−', 'İleri frenleme (generatör: enerji kaynağa döner)'], ['III', '−', '−', 'Geri motor'], ['IV', '−', '+', 'Geri frenleme']] } },
      { p: 'Tek anahtarlı kıyıcı yalnız I. bölgede çalışır. Dört anahtarlı **H-köprü** gerilimin de akımın da işaretini değiştirebilir: IN1/IN2 hangi çaprazın iletimde olduğunu (yönü), ENA’daki PWM ortalama gerilimi belirler. Kesim aralığında endüktif akım serbest geçiş diyotlarından döner.' },
      { table: { head: ['ENA', 'IN1', 'IN2', 'OUT1 / OUT2', 'Motor'], rows: [['HIGH / PWM', 'HIGH', 'LOW', '+V_dc / GND', 'İleri (hız D ile)'], ['HIGH / PWM', 'LOW', 'HIGH', 'GND / +V_dc', 'Geri'], ['HIGH', 'aynı', 'aynı', 'iki uç aynı rayda', 'Fren: uçlar kısa devre, zıt EMK kendi akımını sürer'], ['LOW', 'fark etmez', 'fark etmez', 'boşta (yüksek empedans)', 'Serbest: motor ataletle yavaşlar']] } },
      { formula: 'P_motor = D · V_on² / R_a  ≠  V_ort² / R_a', where: 'Omik yükte güç etkin değerle hesaplanır: V_rms = √D · V_on. Gerçek motorda L_a akımı düzleştirir; dalgalılık ΔI ≈ V_dc·D·(1 − D) / (L_a·f) olduğundan PWM frekansı yüksek seçilir.' },
      { p: '**Dalgalılık formülü nereden?** İletimde bobine V_on − E, kesimde −E düşer (E ≈ D·V_on). İletim aralığında akım (V_on − D·V_on)/L_a eğimiyle, D·T süresince artar: ΔI = V_on·(1 − D)·D·T/L_a = V_on·D·(1 − D)/(L_a·f). En kötü durum D = 0,5’tedir (D·(1 − D) = 0,25). Frekansı 10 kat artırmak dalgalılığı 10 kat azaltır; bedeli, her açma kapamada anahtarda harcanan **anahtarlama kaybı**nın frekansla artmasıdır.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: analogWrite(ENA, 64) ile kilitli motor',
          q: 'Uygulamadaki düzenekte (12 V, L298N anahtar başına 1,6 Ω, motor 20 Ω, rotor kilitli) kod `analogWrite(ENA, 64)` yazıyor. D, ortalama gerilim, ortalama akım ve motordaki güç kaçtır? Gücü V_ort²/R ile hesaplasaydın ne bulurdun?',
          given: ['V_dc = 12 V', 'R_on = 1,6 Ω (×2)', 'R_a = 20 Ω', 'analogWrite = 64'],
          steps: [`D = 64 / 255 ≈ ${fmt(P1_D, 3)}.`, `V_on = 12 × 20 / 23,2 ≈ ${fmt(H_VON, 2)} V; V_ort = ${fmt(P1_D, 3)} × ${fmt(H_VON, 2)} ≈ ${fmt(P1_V, 2)} V.`, `I_ort = V_ort / R_a ≈ ${fmt(P1_I * 1000, 0)} mA (E = 0).`, `P = D·V_on²/R_a = ${fmt(P1_D, 3)} × ${fmt(H_VON, 2)}² / 20 ≈ ${fmt(P1_P, 2)} W.`, `Yanlış yol: V_ort²/R_a = ${fmt(P1_PW, 2)} W, yani gerçek değerin yalnız ${fmt(P1_PW / P1_P, 3)} katı (= D).`],
          result: `V_ort ≈ ${fmt(P1_V, 2)} V, I_ort ≈ ${fmt(P1_I * 1000, 0)} mA, P ≈ ${fmt(P1_P, 2)} W. Ortalama gerilimin karesi, düşük D’de gücü D kadar küçük gösterir.`,
          verify: [P1_PW / P1_P, P1_D, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: PWM frekansı ve akım dalgalılığı',
          q: 'Gerçek bir motorun endüktansı L_a = 2 mH. 12 V ile D = 0,5’te sürülüyor. Arduino Uno’nun 5. pinindeki ≈ 980 Hz PWM ile ve 20 kHz ile tepe-tepe akım dalgalılığı ne olur?',
          given: ['V_dc = 12 V', 'D = 0,5', 'L_a = 2 mH', 'f = 980 Hz ve 20 kHz'],
          steps: ['ΔI = V·D·(1 − D)/(L_a·f); D = 0,5’te D·(1 − D) = 0,25.', `980 Hz: ΔI = 12 × 0,25 / (0,002 × 980) ≈ ${fmt(rip(980), 2)} A.`, `20 kHz: ΔI = 12 × 0,25 / (0,002 × 20 000) = ${fmt(rip(20000), 3)} A.`],
          result: `980 Hz’de akım her periyotta ≈ ${fmt(rip(980), 1)} A salınır (motor ısınır ve duyulur bir vızıltı çıkarır); 20 kHz’de dalgalılık ≈ ${fmt(rip(20000) * 1000, 0)} mA’e iner ve frekans duyulabilir aralığın dışına çıkar.`,
          verify: [rip(980) / rip(20000), 20000 / 980, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: Dönen motor için gereken doluluk oranı',
          q: '24 V ile ideal bir köprüden beslenen motorda R_a = 1 Ω, K = 0,05 V·s/rad. Yük altında 2 A çekerken 300 rad/s dönmesi isteniyor. Gerekli D ve analogWrite değeri kaçtır?',
          given: ['V_dc = 24 V (R_on = 0)', 'R_a = 1 Ω', 'K = 0,05 V·s/rad', 'I = 2 A, ω = 300 rad/s'],
          steps: ['Bu kez motor dönüyor: E = K·ω = 0,05 × 300 = 15 V.', `V_ort = E + I·R_a = 15 + 2 × 1 = ${fmt(P3_V, 0)} V.`, `D = ${fmt(P3_V, 0)} / 24 ≈ ${fmt(P3_D, 3)}.`, `analogWrite = D × 255 ≈ ${fmt(P3_D * 255, 1)} → ${P3_VAL}.`],
          result: `analogWrite(ENA, ${P3_VAL}) gerekir. Kilitli motor hesabındaki I = V_ort/R_a burada ${fmt(P3_V, 0)} A verirdi: zıt EMK’yı unutmak akımı ${fmt(P3_V / 2, 1)} kat büyük tahmin ettirir.`,
          verify: [P3_D, 17 / 24, 1e-9],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', title: 'PWM’i PWM olmayan pine vermek', text: 'Uno’da yalnız 3, 5, 6, 9, 10 ve 11 numaralı pinler donanım PWM’i verir. ENA’yı başka bir pine bağlayıp analogWrite yazarsan pin yalnız tam açık ya da tam kapalı olur; hız ayarı çalışmaz.' },
      { box: 'mistake', title: 'Ortak toprağı unutmak', text: 'Arduino’nun GND’si ile sürücünün GND’si birleştirilmezse IN ve ENA sinyallerinin referansı yoktur; köprü rastgele davranır. Motor beslemesi ise asla Arduino’nun 5V pininden alınmaz.' },
      { box: 'mistake', title: 'Yönü PWM sürerken aniden çevirmek', text: 'Dönen motorda IN1/IN2’yi tersine çevirmek, E ile besleme gerilimini aynı yönde toplar: akım bir anlığına (V + E)/R_a’ya, kalkış akımından da büyük bir değere sıçrar. Önce hızı düşür ya da frenle, sonra yön değiştir.' },
      { box: 'warn', text: 'Simülatördeki DC motor parçası tezgâhta **zıt EMK üretmez ve endüktansı yoktur**: rotoru kilitli motor (R_a = 20 Ω’luk omik yük) gibi davranır. Bu yüzden burada ölçülen akım kalkış akımıdır (I = V_ort/R_a); dönen motorda akım (V_ort − E)/R_a’ya düşerdi. Akım dalgalılığı ve frenlemede enerji geri kazanımı da simülasyonda görülmez.' },
      { box: 'note', title: 'Simülatördeki L298N', text: 'Köprünün her anahtarı 1,6 Ω’luk bir direnç olarak modellenir: 1 A’de iki anahtarda toplam 3,2 V düşer. Gerçek L298N’nin bipolar transistörlerinde de 1 A’de toplam düşüm birkaç volttur ve akımla doğrusal değildir. ENA LOW iken iki çıkış da boşta kalır. Endüktans olmadığı için kesim aralığında akım hemen sıfıra iner; gerçek kartta bu akım serbest geçiş diyotlarından döner. Multimetre DC kademesi ve ampermetre, gerçek aletler gibi ortalamayı gösterir.' },
      { box: 'tip', title: 'Fiziksel anlamı: PWM frekansı hızı değil dalgalılığı belirler', text: 'Hız ortalama gerilimle, yani D ile ayarlanır; f yalnız akımın ve momentin ne kadar “pürüzlü” olduğunu ve anahtarlama kaybını belirler. Ölçü olarak motorun elektriksel zaman sabiti τ_e = L_a/R_a kullanılır: periyot T = 1/f, τ_e’nin yanında küçükse akım bir periyot içinde az değişir ve motor neredeyse düz bir DC akım görür.' },
      { recap: ['Kıyıcı: V_ort = D·V_on; motorun endüktansı ve ataleti ortalamayı alır, 25.3’teki denklemler V yerine D·V_on ile geçerlidir.', 'Köprü düşümü: V_on = V_dc·R_a/(R_a + 2R_on); akım yolunda bir üst, bir alt anahtar vardır.', 'H-köprü çaprazları değiştirerek yönü, PWM ile genliği belirler; dört bölgede (iki yön, motor ve frenleme) çalışır.', 'Omik güç etkin değerle hesaplanır: P = D·V_on²/R, V_ort²/R değil.', 'Dalgalılık ΔI = V·D(1 − D)/(L·f): yüksek PWM frekansı daha düzgün akım ve sessiz çalışma demektir.'] },
      {
        check: [
          { q: 'D = 0,25 ile kıyılan 10 V’un ortalaması ve etkin değeri kaçtır?', a: 'V_ort = 2,5 V, V_rms = √0,25 × 10 = 5 V. Etkin değer ortalamadan büyüktür; omik yükteki güç V_rms²/R = 25/R’dir, ortalamayla hesaplansa 6,25/R gibi dört kat küçük çıkardı.' },
          { q: 'Aynı kolun üst ve alt anahtarı aynı anda iletime girerse ne olur?', a: 'Besleme, iki anahtarın küçük R_on’u üzerinden kısa devre olur (“shoot-through”); anahtarlar yanar. Sürücüler bu yüzden geçişlerde kısa bir ölü zaman bırakır.' },
          { q: 'IN1 = IN2 = HIGH yapınca dönen bir motor neden hızla durur?', a: 'Motorun iki ucu aynı raya bağlanır, uçlar kısa devre olur. Zıt EMK kendi üzerinden I = E/R_a akıtır; bu akımın momenti dönüşe ters yöndedir (dinamik fren).' },
          { q: 'PWM frekansını çok yükseltmenin bir sakıncası var mı?', a: 'Evet: her açma kapamada anahtarda kısa süre hem gerilim hem akım bulunur. Bu anahtarlama kaybı frekansla orantılı artar; L298N gibi yavaş bipolar sürücüler birkaç kHz’in üstünde verimsizleşir.' },
          { q: 'Dönen bir motorda ortalama akım neden V_ort/R_a’dan küçüktür?', a: 'Akımı V_ort ile E arasındaki fark sürer: I_ort = (V_ort − E)/R_a. Kilitli motorda E = 0 olduğundan iki ifade eşitlenir.' },
        ],
      },
    ],
  'l25-bldc': [
      { h: 'Neden önemli?' },
      { p: 'Bir yarış dronunun motoru dakikada 30 000 devire çıkar, saniyede onlarca kez hızlanıp yavaşlar ve yüzlerce saat bakım istemeden çalışır. Fırçalı bir motorda bu hızda fırçalar kıvılcım çıkarır, aşınır ve tozu çevreye saçar. Drone, elektrikli bisiklet, bilgisayar fanı, sabit disk ve elektrikli otomobilde bu yüzden **fırçasız** motorlar kullanılır. İşin şaşırtıcı yanı: fırçasız motor yeni bir fizik değildir. 25.2’deki DC makinenin aynısıdır; yalnız fırçanın işini elektronik bir devre, **ESC**, yapar.' },
      { h: 'Fırça yerine evirici' },
      { p: 'Fırçalı makinede kolektör–fırça düzeni, rotor döndükçe endüvi akımını mekanik olarak yön değiştirir. Fırçasız DC (BLDC) motorda mıknatıslar rotorda, üç fazlı sargı statordadır; akımın hangi fazdan akacağına rotor konumuna göre (Hall sensörü ya da zıt EMK sıfır geçişi) **ESC** içindeki üç fazlı evirici karar verir. Her elektriksel periyotta altı adım vardır; her adımda iki faz iletimde, biri boştadır.' },
      { p: '**Komütasyon neden gerekir?** Moment, akımla alanın çaprazlamasından doğar. Rotor dönerken mıknatısın stator sargılarına göre konumu değişir; akımın yönü sabit kalsaydı moment yarım turda işaret değiştirir ve ortalama moment sıfır olurdu. Fırçalı motorda kolektör, iletkenin kutup altından geçtiği anda akımı mekanik olarak çevirir. BLDC’de ESC aynı işi rotor 60 elektriksel derece ilerledikçe sıradaki faz çiftine geçerek yapar. Boştaki fazın uçlarında yalnız zıt EMK görünür; sensörsüz ESC’ler bu gerilimin sıfırdan geçtiği anı izleyerek rotorun yerini anlar. Bu yüzden duran motorda zıt EMK yoktur ve sensörsüz ESC kalkışta motoru bir süre “körlemesine” döndürmek zorundadır.' },
      { table: { head: ['Adım (60° el.)', '1', '2', '3', '4', '5', '6'], rows: [['Akım yolu', 'A→B', 'A→C', 'B→C', 'B→A', 'C→A', 'C→B'], ['Boştaki faz (EMK algılama)', 'C', 'B', 'A', 'C', 'B', 'A']] } },
      { fig: escFig, caption: 'ESC, DC barayı gaz komutuyla (D) kıyar ve altı adımlı sırayla fazlara dağıtır. DC taraftan bakınca motor yine “E + I·R” gibi görünür.' },
      { h: 'KV sabiti ve DC eşdeğeri' },
      { p: 'Hobi motorlarında K yerine **KV** verilir: volt başına boşta dev/dk. Boşta, akım neredeyse sıfırken E ≈ V olduğundan n₀ ≈ KV·V; dolayısıyla E = n/KV. KV’yi SI birimine çevirmek için dev/dk’yı rad/s’ye çevir: ω = 2π·n/60 ⇒ E = (60/(2π·KV))·ω. Parantezdeki çarpan fırçalı makinedeki K’dir. 25.2’deki güç dengesi (E·I = T·ω) aynı sabitin momentte de geçerli olmasını zorunlu kılar: **K_t = 60/(2π·KV)**. Yüksek KV’li motor hızlıdır ama amper başına az moment üretir; büyük pervaneyi döndürmek için düşük KV seçilmesinin nedeni budur.' },
      { formula: 'E = n / KV        V_m = E + I·R_m        K_t = 60 / (2π·KV)  [N·m/A]\nV_m ≈ D·V_pil        I_pil ≈ D·I        f_el = p·n / 120', where: 'n dev/dk, KV dev/dk/V (1/K’nin dev/dk cinsinden hali), R_m faz–faz sargı direnci, p kutup sayısı (2207 motorlar tipik olarak 14 kutuplu). ESC ideal bir kıyıcı gibi güç dengesini korur: V_pil·I_pil ≈ V_m·I.' },
      { p: '**I_pil ≈ D·I neden?** ESC’yi kayıpsız bir kutu say: giren güç çıkan güce eşittir, V_pil·I_pil = V_m·I. V_m = D·V_pil yerine konursa I_pil = D·I bulunur. Yani yarım gazda motor sargısından 20 A geçerken pilden yalnız ≈ 10 A çekilir; fark, kıyıcının kesim aralıklarında akımın motor sargısı ile evirici arasında dönmesinden gelir. Kıyıcı bir “DC trafosu” gibi davranır: gerilimi D ile düşürür, akımı 1/D ile yükseltir.' },
      { p: `Bu derste: **2207 2450KV**, R_m = 52 mΩ, boşta akım I₀ = 1,3 A; yük 5″ pervane (moment ∝ n²). Simülatör modelinde V_m = 0,985·D·V_pil alınır (ESC anahtar düşümü) ve çalışma noktası motor momenti ile pervane momentinin dengesinden çözülür. Altı adımlı faz dalga biçimleri modellenmez: fazlar ESC’ye ait kabul edilir, osiloskopla görülmez.` },
      { p: 'Modelde motorun ürettiği moment T = K_t·(I − I₀)’dır: boşta akım I₀, sürtünme ve demir kayıplarını karşılayan ve mile ulaşmayan kısımdır. Pervane momenti hızın karesiyle arttığı için (Q ∝ n²) çalışma noktası, hız–moment doğrusu ile bu parabolün kesişimidir. R_m çok küçük olduğundan doğru neredeyse yataydır: gazı artırınca devir V_m ile hemen hemen orantılı artar, akım ise devrin karesiyle büyür.' },
      { fig: plot({ series: [{ pts: bldcPts('p5'), label: '5″ pervane' }, { pts: bldcPts('p6'), label: '6″ pervane' }], x0: 0, x1: 16, y0: 0, y1: 65, xlabel: 'Motor gerilimi V_m (V)', ylabel: 'Motor akımı I (A)' }), caption: 'Simülatörün motor modelinden hesaplanan akım–gerilim eğrisi (2207 2450KV). Pervane momenti n² ile büyüdüğü için akım, gerilimle yaklaşık karesel artar; büyük pervane aynı gerilimde daha çok akım çeker.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Boşta devir ve moment sabiti',
          q: '2207 2450KV motor (R_m = 52 mΩ, I₀ = 1,3 A) tam dolu olmayan 16 V’luk pil ve tam gazla, pervanesiz çalıştırılıyor. Simülatördeki ESC düşümüyle (V_m = 0,985·V_pil) boşta devir ve K_t kaçtır?',
          given: ['KV = 2450 dev/dk/V', 'R_m = 0,052 Ω, I₀ = 1,3 A', 'V_m = 0,985 × 16 V'],
          steps: [`V_m = 0,985 × 16 = ${fmt(B_VFULL, 2)} V.`, `Boşta yalnız I₀ akar: E = V_m − I₀·R_m = ${fmt(B_VFULL, 2)} − ${fmt(BM.i0 * B_RM, 4)} ≈ ${fmt(B_VFULL - BM.i0 * B_RM, 3)} V.`, `n₀ = KV·E ≈ ${fmt(B_N0, 0)} dev/dk.`, `K_t = 60 / (2π × 2450) ≈ ${fmt(KT * 1000, 3)} mN·m/A.`],
          result: `Boşta ≈ ${fmt(B_N0 / 1000, 1)} bin dev/dk. Moment sabiti yalnız ≈ ${fmt(KT * 1000, 2)} mN·m/A olduğu için motor anlamlı bir moment için onlarca amper çeker.`,
          verify: [KT, 1 / ((B_KV * 2 * Math.PI) / 60), 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: 5″ pervaneyle 12 V’ta çalışma noktası',
          q: 'Aynı motor 5″ pervaneyle V_m = 12 V’ta dönüyor. Simülatör modeli n ≈ ' + fmt(B_MP.rpm, 0) + ' dev/dk ve I ≈ ' + fmt(B_MP.I, 1) + ' A veriyor. Eşdeğer devreyle akımı doğrula; mil momentini, mekanik gücü, verimi ve 16 V’luk pilden çekilen akımı bul.',
          given: ['V_m = 12 V', 'KV = 2450, R_m = 0,052 Ω, I₀ = 1,3 A', 'V_pil = 16 V'],
          steps: [`E = n/KV = ${fmt(B_MP.rpm, 0)} / 2450 ≈ ${fmt(B_E, 3)} V.`, `I = (V_m − E)/R_m = (12 − ${fmt(B_E, 3)}) / 0,052 ≈ ${fmt(B_IEQ, 1)} A: modelle aynı.`, `T = K_t·(I − I₀) = ${fmt(KT * 1000, 3)} × ${fmt(B_MP.I - BM.i0, 1)} ≈ ${fmt(B_T * 1000, 0)} mN·m.`, `ω = 2π·n/60 ≈ ${fmt(B_MP.w, 0)} rad/s; P_mek = T·ω ≈ ${fmt(B_PM, 0)} W. P_giriş = 12 × ${fmt(B_MP.I, 1)} ≈ ${fmt(12 * B_MP.I, 0)} W, η ≈ %${fmt((B_PM / (12 * B_MP.I)) * 100, 0)}.`, `D = 12 / (0,985 × 16) ≈ ${fmt(B_D, 3)}; I_pil = D·I ≈ ${fmt(B_IBAT, 1)} A.`],
          result: `Pervane ≈ ${fmt(B_PM, 0)} W mekanik güç alır; kayıpların büyüğü I²·R_m ≈ ${fmt(B_MP.I * B_MP.I * B_RM, 0)} W’tır. Pil, motor akımından daha az (≈ ${fmt(B_IBAT, 0)} A) akım verir.`,
          verify: [B_IEQ, B_MP.I, 1e-6],
        },
      },
      {
        example: {
          title: 'Örnek 3: Asenkron motorun kayması',
          q: '2 kutuplu, 60 Hz şebekede çalışan bir asenkron motor tam yükte 3480 dev/dk dönüyor. Senkron hızı, kaymayı ve rotor akımlarının frekansını bul. Aynı motor 50 Hz’de aynı kaymayla kaç dev/dk döner?',
          given: ['p = 2', 'f = 60 Hz', 'n = 3480 dev/dk'],
          steps: [`n_s = 120 × 60 / 2 = ${fmt(A_NS, 0)} dev/dk.`, `s = (${fmt(A_NS, 0)} − 3480) / ${fmt(A_NS, 0)} ≈ %${fmt(A_S, 2)}.`, `Rotor frekansı f_r = s·f = ${fmt(A_S / 100, 4)} × 60 = ${fmt((A_S / 100) * 60, 1)} Hz.`, `50 Hz’de n_s = 3000 dev/dk, n = 3000 × (1 − s) ≈ ${fmt(3000 * (1 - A_S / 100), 0)} dev/dk.`],
          result: `Kayma ≈ %${fmt(A_S, 1)}; rotor akımları yalnız ${fmt((A_S / 100) * 60, 0)} Hz’dir. BLDC’de ise rotor alanla tam senkron döner, kayma sıfırdır.`,
          verify: [A_S, 100 / 30, 1e-9],
        },
      },
      { h: 'AC makinelere köprü: senkron hız ve kayma' },
      { formula: 'n_s = 120·f / p        s = (n_s − n) / n_s', where: 'Senkron makinede (ve BLDC’de) rotor döner alanla aynı hızda döner: n = n_s. Asenkron (endüksiyon) motorda rotor biraz geride kalır; kayma s tam yükte tipik olarak %2–5’tir ve rotor akımlarının frekansı s·f olur.' },
      { p: '**n_s formülü nereden?** Üç fazlı sargıdan geçen akımlar uzayda dönen bir alan oluşturur. 2 kutuplu makinede alan her elektriksel periyotta bir tur atar: saniyede f tur, dakikada 60·f. p kutuplu makinede bir turda p/2 elektriksel periyot vardır, alan p/2 kat yavaş döner: n_s = 60·f/(p/2) = 120·f/p. Asenkron motorun rotorunda mıknatıs yoktur; rotor akımları ancak alan rotoru “keserse”, yani rotor alandan geride kalırsa endüklenir. Kayma sıfır olsaydı rotor akımı ve moment de sıfır olurdu.' },
      { table: { head: ['Makine', 'Komütasyon', 'Rotor', 'Hız neye bağlı?'], rows: [['Fırçalı DC', 'Mekanik (kolektör)', 'Sargılı endüvi', 'V ve yük: ω = (V − I·R_a)/K'], ['BLDC', 'Elektronik (ESC)', 'Sabit mıknatıs', 'V_m ve yük: n = KV·(V_m − I·R_m)'], ['Senkron AC', 'Yok (şebeke döner alanı)', 'Mıknatıs ya da DC uyartım', 'Yalnız f: n = 120f/p'], ['Asenkron AC', 'Yok', 'Kafes (kısa devre çubuklar)', 'f ve yük: n = n_s·(1 − s)']] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', title: 'KV’yi ters yorumlamak', text: 'Yüksek KV “güçlü motor” demek değildir: volt başına daha çok devir, amper başına daha az moment demektir. Aynı pervaneyi 2450KV yerine 1750KV motorla döndürmek için daha yüksek gerilim gerekir ama akım düşer.' },
      { box: 'mistake', title: 'ESC’yi gaz açıkken başlatmak', text: 'ESC açılışta gaz sinyalini en düşükte görmeden silahlanmaz. Açılışta gaz en yüksekteyse ESC kalibrasyon kipine girer ve o değeri “tam gaz” olarak kaydeder. Simülatördeki ESC bu davranışı modeller; dersteki kodun açılışta 1000 µs gönderip beklemesi bu yüzdendir. Sinyal kesilirse ESC motoru durdurur ve yeniden silahlanmayı bekler.' },
      { box: 'mistake', title: 'Pil akımını motor akımıyla karıştırmak', text: 'Kısmi gazda ESC kartındaki pil akımı motor akımından küçüktür (I_pil ≈ D·I). Kablo ve sigorta pil akımına, motor sargısı ve ESC’nin anahtarları motor akımına göre boyutlandırılır.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Motor DC eşdeğeriyle (KV, R_m, I₀) ve pervane momenti hızın karesiyle modellenir; gaz değişince devir birinci dereceden bir gecikmeyle (büyük pervanede daha yavaş) oturur. Pilin iç direnci modellenir, yani yük arttıkça pil gerilimi biraz sarkar. Altı adımlı faz akımları, faz dalga biçimleri, sargı sıcaklığı ve ESC’nin akım sınırı modellenmez. Asenkron ve senkron makineler ile adım motorunun moment üretimi de modellenmez; bu seviyede yalnız formül düzeyinde ele alınır.' },
      { box: 'tip', text: 'Adım motorunda adım açısı 360° / (tur başına adım), hız ise n = 60·f_adım / (tur başına adım) ile bulunur. Örneğin 200 adımlık motor saniyede 1000 adımla 300 dev/dk döner.' },
      { box: 'tip', title: 'Elektriksel ve mekanik devir', text: 'p kutuplu motorda bir mekanik tur p/2 elektriksel periyottur: 14 kutuplu 2207 motorda ESC bir turda 7 kez altı adımlık sırayı tamamlar. ESC telemetrisinde görülen “eRPM” bu yüzden mekanik devrin p/2 katıdır; gerçek devri bulmak için eRPM’i kutup çifti sayısına böl. KV ve E = n/KV ise her zaman mekanik devirle tanımlanır.' },
      { recap: ['BLDC, komütasyonu ESC’nin yaptığı sabit mıknatıslı bir DC makinedir; DC taraftan V_m = E + I·R_m.', 'E = n/KV ve K_t = 60/(2π·KV): aynı sabit, güç dengesi gereği hem gerilimde hem momentte geçerlidir.', 'ESC bir kıyıcıdır: V_m ≈ D·V_pil, güç dengesinden I_pil ≈ D·I.', 'Çalışma noktası, motor doğrusu ile pervanenin n² ile artan moment eğrisinin kesişimidir; büyük pervane daha çok akım çeker.', 'AC makinelerde n_s = 120f/p; asenkron motor s kadar kaymayla döner, senkron makine ve BLDC kaymasızdır.'] },
      {
        check: [
          { q: '1750KV ve 2450KV motorların moment sabitlerini karşılaştır. Aynı momente hangisi daha az akımla ulaşır?', a: 'K_t ∝ 1/KV: 1750KV motorun K_t’si 2450/1750 = 1,4 kat büyüktür; aynı moment için 1,4 kat az akım çeker.' },
          { q: 'ESC gazı %25’te iken motor 12 A çekiyorsa pilden yaklaşık kaç amper çekilir?', a: 'I_pil ≈ D·I = 0,25 × 12 = 3 A (ESC kayıpları ihmal). Güç dengesi: V_pil·I_pil = V_m·I.' },
          { q: 'Sensörsüz ESC duran motorun rotor konumunu neden bilemez?', a: 'Konumu boştaki fazın zıt EMK’sından anlar; duran motorda E = n/KV = 0’dır. Bu yüzden kalkışta motoru açık çevrimde bir süre döndürür.' },
          { q: 'Asenkron motorun rotoru neden hiçbir zaman senkron hıza ulaşamaz?', a: 'Rotor akımları, döner alanın rotora göre bağıl hareketiyle endüklenir. n = n_s olsaydı bağıl hareket, dolayısıyla rotor akımı ve moment sıfır olurdu.' },
          { q: 'Bir BLDC’nin üç faz kablosundan ikisinin yeri değiştirilirse ne olur?', a: 'Faz sırası tersine döner, döner alan ve motor ters yönde döner. Hız ve akım değişmez.' },
        ],
      },
    ],
};

// ================================================================ derinleşme (üniversite düzeyi ekler)
// Her derse recap'ten önce eklenen bloklar; sayılar aşağıdaki sabitlerden hesaplanır.
const rd = (d) => (d * Math.PI) / 180;
const mf = (v, d = 2) => fmt(v, d).replace('-', '−');

// 25.1: 10 kVA, 2300/230 V trafo; kısa devre deneyi YG tarafında (47 V, anma akımı, 160 W), P_fe = 100 W
const Q1_S = 10000;
const Q1_V = 2300;
const Q1_VK = 47;
const Q1_PK = 160;
const Q1_PFE = 100;
const Q1_IN = Q1_S / Q1_V;
const Q1_Z = Q1_VK / Q1_IN;
const Q1_R = Q1_PK / Q1_IN ** 2;
const Q1_X = Math.sqrt(Q1_Z ** 2 - Q1_R ** 2);
const Q1_ZB = Q1_V ** 2 / Q1_S;
const Q1_PR = Q1_R / Q1_ZB;
const Q1_PX = Q1_X / Q1_ZB;
/** Tam fazör hesabıyla regülasyon (%): V₂ = 1 pu, I = 1 pu, φ > 0 geri (endüktif), φ < 0 ileri (kapasitif). */
const regExact = (phi) => (Math.hypot(1 + Q1_PR * Math.cos(rd(phi)) + Q1_PX * Math.sin(rd(phi)), Q1_PX * Math.cos(rd(phi)) - Q1_PR * Math.sin(rd(phi))) - 1) * 100;
/** İkinci dereceden yaklaşık formül: r·cos φ + x·sin φ + (x·cos φ − r·sin φ)²/2 */
const regApprox = (phi) => {
  const a = Q1_PR * Math.cos(rd(phi)) + Q1_PX * Math.sin(rd(phi));
  const b = Q1_PX * Math.cos(rd(phi)) - Q1_PR * Math.sin(rd(phi));
  return (a + (b * b) / 2) * 100;
};
const Q1_PHI = (Math.acos(0.8) * 180) / Math.PI;
const Q1_REG = regExact(Q1_PHI);
const Q1_REG1 = (Q1_PR * 0.8 + Q1_PX * 0.6) * 100;
const Q1_ETA = ((0.8 * Q1_S) / (0.8 * Q1_S + Q1_PFE + Q1_PK)) * 100;
const regPts = (f) => Array.from({ length: 121 }, (_, k) => [k - 60, f(k - 60)]);

// 25.2: L_a’lı DC motor modeli
const Z_V = 24;
const Z_R = 1.2;
const Z_L = 3e-3;
const Z_K = 0.06;
const Z_J = 4e-5;
const Z_TE = Z_L / Z_R;
const Z_TM = (Z_R * Z_J) / Z_K ** 2;
const zPoles = (te, tm = Z_TM) => {
  const d = 1 / te ** 2 - 4 / (tm * te);
  return d >= 0 ? { re: true, a: (-1 / te + Math.sqrt(d)) / 2, b: (-1 / te - Math.sqrt(d)) / 2 } : { re: false, a: -1 / (2 * te), b: Math.sqrt(-d) / 2 };
};
const Z_P = zPoles(Z_TE);
const Z_ZETA = 0.5 * Math.sqrt(Z_TM / Z_TE);
const Z_ROWS = Array.from([0.5, 1, 2, 3, 5, 10], (mh) => {
  const te = (mh * 1e-3) / Z_R;
  const p = zPoles(te);
  const z = 0.5 * Math.sqrt(Z_TM / te);
  return [`${fmt(mh, 1)} mH`, `${fmt(te * 1000, 2)} ms`, fmt(z, 2), p.re ? `${mf(p.a, 0)} ve ${mf(p.b, 0)}` : `${mf(p.a, 0)} ± j${fmt(p.b, 0)}`, z >= 1 ? 'aşımsız' : 'aşımlı (salınımlı)'];
});

// 25.3: yabancı uyartımlı motor, alan zayıflatma
const W_V = 220;
const W_RA = 0.5;
const W_IN = 20;
const W_KN = 1.0;
const W_K2 = 0.8;
const W_EN = W_V - W_IN * W_RA;
const W_WN = W_EN / W_KN;
const W_TN = W_KN * W_IN;
const W_PN = W_TN * W_WN;
const W_T2 = W_K2 * W_IN;
const W_W2 = (W_V - W_IN * W_RA) / W_K2;
const W_P2 = W_T2 * W_W2;
const W_I3 = W_TN / W_K2;
const capPts = (f) => Array.from({ length: 101 }, (_, k) => [0.025 * k, f(0.025 * k)]);

// 25.4: 48 V H-köprü, unipolar ve bipolar PWM
const U_V = 48;
const U_L = 1e-3;
const U_RA = 0.4;
const U_K = 0.1;
const U_F = 10e3;
const U_W = 300;
const U_I = 8;
const U_RON = 0.015;
const U_TSW = 100e-9;
const U_E = U_K * U_W;
const U_VO = U_E + U_I * U_RA;
const U_M = U_VO / U_V;
const U_DB = (1 + U_M) / 2;
const U_RB = (2 * U_V * U_DB * (1 - U_DB)) / (U_L * U_F);
const U_RU = (U_V * U_M * (1 - U_M)) / (U_L * 2 * U_F);
const U_PC = 2 * U_RON * (U_I ** 2 + U_RU ** 2 / 12);
const U_PSW = 2 * 0.5 * U_V * U_I * U_TSW * U_F;
const ripPts = (f, a = -1) => Array.from({ length: 81 }, (_, k) => a + ((1 - a) * k) / 80).map((m) => [m, f(m)]);

// 25.5: verim haritası ve en yüksek verim akımı
const N_KV = 1950;
const N_R = 0.06;
const N_I0 = 1.1;
const N_V = 16;
const N_KT = 60 / (2 * Math.PI * N_KV);
const nEta = (I, V = N_V, R = N_R, I0 = N_I0) => ((V - I * R) * (I - I0)) / (V * I);
const N_IOPT = Math.sqrt((N_V * N_I0) / N_R);
const N_ETA = nEta(N_IOPT);
const N_RPM = N_KV * (N_V - N_IOPT * N_R);
const N_PM = (N_V - N_IOPT * N_R) * (N_IOPT - N_I0);
const etaPts = (V) => Array.from({ length: 118 }, (_, k) => 1.5 + 0.5 * k).map((I) => [I, Math.max(0, nEta(I, V, B_RM, BM.i0) * 100)]);

const DEEP = {
  'l25-trafo': {
    blocks: [
      { h: 'Derinleşme: fazör eşdeğer devre ve gerilim regülasyonu' },
      { p: 'Ders kitaplarındaki tam eşdeğer devrede sargı dirençlerine ek olarak **kaçak reaktanslar** (X_p, X_s) bulunur: akının bir kısmı çekirdekten değil havadan kapanır ve yalnız kendi sargısını sarar. Mıknatıslanma akımı anma akımının yalnız %1–5’i olduğundan paralel kol (R_c ∥ jX_m) primer uçlarına taşınabilir; böylece seri kol tek bir empedansta toplanır: **Z_eş = R_eş + jX_eş** (bir tarafa indirgenmiş). Bu “yaklaşık eşdeğer devre” ile yüklü trafo, ideal bir dönüştürücünün arkasındaki tek bir seri empedanstır ve fazörlerle tek satırda çözülür.' },
      { formula: 'V₁′ = V₂ + I₂·(R_eş + jX_eş)        (her şey sekondere ya da primere indirgenmiş)\nRegülasyon ≈ r·cos φ + x·sin φ + (x·cos φ − r·sin φ)² / 2', where: 'r = R_eş/Z_baz, x = X_eş/Z_baz: birim değer (per-unit, pu); Z_baz = V_anma²/S_anma. φ: yük akımının gerilime göre geri kalma açısı (endüktif yükte φ > 0, kapasitif yükte φ < 0). İkinci terim çoğu zaman ihmal edilir.' },
      { p: '**Formülün kaynağı.** V₂ = 1∠0 pu ve I = 1∠−φ pu alınırsa I·Z = (cos φ − j·sin φ)(r + jx) = (r·cos φ + x·sin φ) + j(x·cos φ − r·sin φ). Primer gerilimi V₁′ = |1 + I·Z|’dir. Gerçek kısım a, sanal kısım b olmak üzere √((1 + a)² + b²) ≈ 1 + a + b²/2 yazılır (a, b ≪ 1). Regülasyon V₁′ − 1 olduğundan formül çıkar. Endüktif yükte (φ > 0) iki terim toplanır; kapasitif yükte x·sin φ negatif olur ve regülasyon **negatif** çıkabilir: yük bindikçe sekonder gerilimi yükselir.' },
      { steps: ['Kısa devre deneyinden: Z_eş = V_k / I_k (anma akımında).', 'Bakır kaybından: R_eş = P_k / I_k².', 'Kalan kısım kaçak reaktanstır: X_eş = √(Z_eş² − R_eş²).', 'Birim değere çevir: z = Z_eş / Z_baz. Bu sayı, anma geriliminin yüzdesi olarak **kısa devre gerilimi** u_k’ya eşittir: u_k = V_k / V_anma.', 'Sekonder uçlar kaza ile kısa devre olursa akım I_kd ≈ I_anma / u_k olur; u_k = %5 olan trafo anma akımının 20 katını verir. Kesici ve sigorta bu akıma göre seçilir.'] },
      { p: '**Birim değer sisteminin yararı:** z, trafonun hangi tarafından bakıldığına bağlı değildir (empedans n² ile, baz empedans da n² ile taşınır) ve aynı tür makinelerde gücü ne olursa olsun benzer aralıktadır: dağıtım trafolarında u_k ≈ %4–6, r ≈ %1–2. Bir katalog değerinin “mantıklı” olup olmadığını bu aralıklarla hemen sınarsın.' },
      { list: ['**Demir kaybının iki bileşeni:** histerezis kaybı P_h ≈ k_h·f·B_m^n (Steinmetz üssü n ≈ 1,6–2) ve girdap akımı kaybı P_e ≈ k_e·f²·B_m²·t² (t: sac kalınlığı). Çekirdeğin ince, yalıtılmış saclardan (laminasyon) yapılması girdap kaybını t² ile küçültmek içindir.', '**Doyum:** B_m doyuma yaklaşınca mıknatıslanma akımı sinüs olmaktan çıkar, 3. harmonik bakımından zenginleşir; açılıştaki **inrush** akımı anma akımının birkaç katına çıkabilir.', '**Sıcaklık:** bakırın direnci ≈ %0,39/°C artar; sıcak trafonun R_eş’i, dolayısıyla bakır kaybı ve regülasyonu soğuk ölçümden büyüktür.', 'Kaçak reaktans, demir kaybı, doyum ve sıcaklık etkileri **simülatörde modellenmez**; buradaki fazör hesabı yalnız teoridedir.'] },
      { fig: plot({ series: [{ pts: regPts(regExact), label: 'tam fazör hesabı' }, { pts: regPts((p) => (Q1_PR * Math.cos(rd(p)) + Q1_PX * Math.sin(rd(p))) * 100), label: 'r·cos φ + x·sin φ', dash: true }], x0: -60, x1: 60, y0: -1.5, y1: 2.5, xlabel: 'Yük açısı φ (°): − ileri (kapasitif), + geri (endüktif)', ylabel: 'Regülasyon (%)', hlines: [{ y: 0, label: '' }], marks: [{ x: Q1_PHI, y: Q1_REG, label: 'cos φ = 0,8 geri' }], ticksX: [-60, -30, 0, 30, 60] }), caption: `Örnek 4’teki trafonun (r = ${fmt(Q1_PR, 4)}, x = ${fmt(Q1_PX, 4)} pu) anma yükündeki regülasyonu. Kapasitif yükte regülasyon negatife döner; birinci dereceden formül tam hesaba çok yakındır.` },
      {
        example: {
          title: 'Örnek 4: Kısa devre deneyinden regülasyon ve verim',
          q: '10 kVA, 2300/230 V, 50 Hz bir trafoda YG tarafında yapılan kısa devre deneyinde anma akımında V_k = 47 V ve P_k = 160 W ölçülüyor; boşta deneyde P₀ = 100 W. YG tarafına indirgenmiş R_eş ve X_eş’i, u_k’yı, cos φ = 0,8 (geri) anma yükünde regülasyonu (tam fazör hesabıyla) ve verimi bul. Sekonder kısa devre olursa akım anma akımının kaç katıdır?',
          given: ['S = 10 kVA, V₁ = 2300 V', 'V_k = 47 V, P_k = 160 W', 'P_fe ≈ P₀ = 100 W', 'cos φ = 0,8 geri'],
          steps: [`I_anma = 10 000 / 2300 ≈ ${fmt(Q1_IN, 3)} A; Z_eş = 47 / ${fmt(Q1_IN, 3)} ≈ ${fmt(Q1_Z, 2)} Ω.`, `R_eş = 160 / ${fmt(Q1_IN, 3)}² ≈ ${fmt(Q1_R, 2)} Ω; X_eş = √(${fmt(Q1_Z, 2)}² − ${fmt(Q1_R, 2)}²) ≈ ${fmt(Q1_X, 2)} Ω.`, `Z_baz = 2300² / 10 000 = ${fmt(Q1_ZB, 0)} Ω → r ≈ ${fmt(Q1_PR, 4)}, x ≈ ${fmt(Q1_PX, 4)} pu; u_k = 47/2300 ≈ %${fmt((Q1_VK / Q1_V) * 100, 2)}.`, `Fazör: 1 + (0,8 − j0,6)(r + jx) → |V₁′| ≈ ${fmt(1 + Q1_REG / 100, 5)} pu, regülasyon ≈ %${fmt(Q1_REG, 3)} (birinci dereceden formül: %${fmt(Q1_REG1, 3)}).`, `η = 8000 / (8000 + 100 + 160) ≈ %${fmt(Q1_ETA, 2)}.`, `Kısa devre akımı ≈ I_anma / u_k ≈ ${fmt(Q1_V / Q1_VK, 0)} × I_anma.`],
          result: `R_eş ≈ ${fmt(Q1_R, 2)} Ω, X_eş ≈ ${fmt(Q1_X, 2)} Ω (YG), regülasyon ≈ %${fmt(Q1_REG, 2)}, η ≈ %${fmt(Q1_ETA, 1)}. u_k küçük olduğundan kısa devre akımı anmanın ≈ ${fmt(Q1_V / Q1_VK, 0)} katıdır: koruma bu değere göre seçilmelidir.`,
          verify: [Q1_REG, regApprox(Q1_PHI), 0.002],
        },
      },
      { box: 'design', title: 'Laboratuvar beslemesi için küçük trafo', text: 'İster: 230 V, 50 Hz şebekeden 2 × 15 V (orta uçlu), 60 VA çıkış; tam yükte regülasyon ≤ %8, verim ≥ %85, kısa devrede sargı akımı anmanın 15 katını geçmesin. Kısıtlar: çekirdekte B_m ≤ 1,3 T, sargı akım yoğunluğu ≤ 3 A/mm², elde 6–12 cm² kesitli EI sacları var. Yaklaşım: E = 4,44·f·N·A_c·B_m’den sarım başına gerilimi bul, N₁ ve N₂’yi seç (sekonderi regülasyon kadar fazla sar), tel kesitinden R_p, R_s’yi tahmin et ve u_k ≥ 1/15 koşulunun kaçak reaktansı mı yoksa direnci mi zorladığını tartış.' },
      { box: 'read', text: 'Chapman, *Electric Machinery Fundamentals*: transformatörler, birim değer sistemi ve gerilim regülasyonu. Fitzgerald–Kingsley–Umans, *Electric Machinery*: transformatör eşdeğer devreleri ve deneyler. Alexander–Sadiku, *Fundamentals of Electric Circuits*: manyetik kuplajlı devreler ve ideal trafo.' },
    ],
    recap: 'Fazör modelde regülasyon ≈ r·cos φ + x·sin φ (pu); endüktif yükte büyür, kapasitif yükte negatif olabilir. u_k = z ve kısa devre akımı ≈ I_anma/u_k.',
    check: [
      { q: 'u_k = %4 olan bir dağıtım trafosunun sekonderi kısa devre olursa akım anma akımının yaklaşık kaç katına çıkar?', a: 'I_kd ≈ I_anma / u_k = 1/0,04 = 25 kat (şebeke empedansı ihmal). Koruma elemanlarının kesme kapasitesi bu akıma göre seçilir.' },
      { q: 'Aynı trafo kapasitif bir yükü beslerken sekonder gerilimi neden boştakinden büyük olabilir?', a: 'Regülasyon ≈ r·cos φ + x·sin φ’de φ < 0 iken x·sin φ negatiftir; kaçak reaktanstaki düşüm, fazör olarak çıkış gerilimine eklenir ve x·|sin φ| > r·cos φ ise regülasyon negatif olur.' },
    ],
  },
  'l25-zitemk': {
    blocks: [
      { h: 'Derinleşme: durum-uzay modeli ve iki zaman sabiti' },
      { p: 'Ders boyunca endüvi endüktansı L_a ihmal edildi ve motor tek bir RC (τ_m) gibi davrandı. Ders kitabı modeli iki enerji deposu içerir: endüktanstaki manyetik enerji ½·L_a·i² ve rotordaki kinetik enerji ½·J·ω². Her depo bir durum değişkeni demektir; durum vektörü x = [i, ω]ᵀ seçilirse iki diferansiyel denklem matris biçiminde yazılır.' },
      { formula: 'd/dt [i ; ω] = [ −R_a/L_a   −K/L_a ;  K/J   −B/J ] · [i ; ω] + [ 1/L_a   0 ;  0   −1/J ] · [V ; T_yük]', where: 'İlk satır endüvi denklemi L_a·di/dt = V − R_a·i − K·ω, ikinci satır hareket denklemi J·dω/dt = K·i − B·ω − T_yük. Kuplajı sağlayan iki terim, aynı K’nin bir kez zıt EMK, bir kez moment olarak görünmesidir.' },
      { steps: ['Laplace’a geç (başlangıç koşulları sıfır): (L_a·s + R_a)·I = V − K·Ω ve (J·s + B)·Ω = K·I − T_yük.', 'T_yük = 0 alıp I’yı yok et: Ω/V = K / [(L_a·s + R_a)(J·s + B) + K²].', 'B’yi ihmal et ve K²’ye böl: Ω/V = (1/K) / (τ_m·τ_e·s² + τ_m·s + 1), burada τ_e = L_a/R_a (elektriksel), τ_m = R_a·J/K² (mekanik zaman sabiti).', 'Standart ikinci derece biçimle karşılaştır (23.4): ω_n = 1/√(τ_m·τ_e), ζ = ½·√(τ_m/τ_e).', 'τ_m ≥ 4·τ_e ise ζ ≥ 1: iki gerçek kutup, hız aşımsız yükselir. τ_m ≫ τ_e ise kutuplar ≈ −1/τ_m ve ≈ −1/τ_e olur; derste kullandığımız tek zaman sabitli model bu sınırdır.'] },
      { p: 'Bu sonuç iki pratik ders verir. Birincisi, kalkış akımının tepesi ancak τ_e ≪ τ_m iken V/R_a’ya yaklaşır; endüktans büyüdükçe akım tepeye ulaşamadan zıt EMK büyümeye başlar. İkincisi, küçük ataletli (hafif rotorlu) ve büyük endüktanslı motorlarda ζ < 1 olabilir: hız ve akım adım girişe salınımla cevap verir. Hız kontrolörü tasarlarken (27. seviye) “motor birinci derecedir” varsayımı bu yüzden her zaman doğru değildir.' },
      { table: { head: ['L_a', 'τ_e', 'ζ', 'Kutuplar (1/s)', 'Hız cevabı'], rows: Z_ROWS } },
      { caption: `Örnek 4’teki motor (R_a = 1,2 Ω, K = 0,06 V·s/rad, J = 4·10⁻⁵ kg·m², τ_m ≈ ${fmt(Z_TM * 1000, 1)} ms) için farklı endüktanslarla kutuplar. L_a ≈ 4 mH’nin üstünde (τ_m < 4τ_e) kutuplar karmaşık olur.` },
      { list: ['**Fırça düşümü:** fırçalı makinede akımdan neredeyse bağımsız ≈ 1–2 V’luk bir düşüm vardır; düşük gerilimli motorlarda E’yi belirgin biçimde azaltır.', '**Endüvi reaksiyonu:** endüvi akımının kendi alanı ana akıyı çarpıtır ve büyük akımda K’yi bir miktar düşürür (kompanzasyon sargısı bunu giderir).', '**Doyum ve sıcaklık:** uyartım akısı doyumla sınırlanır; R_a sıcaklıkla artar. Bu etkiler simülatörde **modellenmez**.'] },
      {
        example: {
          title: 'Örnek 4: Endüktanslı motorun kutupları',
          q: '24 V’luk bir DC motorda R_a = 1,2 Ω, L_a = 3 mH, K = 0,06 V·s/rad, J = 4·10⁻⁵ kg·m², sürtünme ihmal. τ_e, τ_m, sönüm oranı ve kapalı (Ω/V) transfer fonksiyonunun kutupları nedir? Boşta son hız kaçtır? Tek zaman sabitli model hız cevabını ne kadar doğru tahmin eder?',
          given: ['V = 24 V', 'R_a = 1,2 Ω, L_a = 3 mH', 'K = 0,06 V·s/rad', 'J = 4·10⁻⁵ kg·m², B = 0'],
          steps: [`τ_e = L_a/R_a = ${fmt(Z_TE * 1000, 2)} ms; τ_m = R_a·J/K² = 1,2 × 4·10⁻⁵ / 0,0036 ≈ ${fmt(Z_TM * 1000, 2)} ms.`, `ζ = ½·√(τ_m/τ_e) = ½·√${fmt(Z_TM / Z_TE, 3)} ≈ ${fmt(Z_ZETA, 3)} > 1: aşımsız.`, `Karakteristik denklem s² + s/τ_e + 1/(τ_m·τ_e) = s² + ${fmt(1 / Z_TE, 0)}s + ${fmt(1 / (Z_TM * Z_TE), 0)} = 0.`, `Kökler: s = (−${fmt(1 / Z_TE, 0)} ± √(${fmt(1 / Z_TE ** 2, 0)} − ${fmt(4 / (Z_TM * Z_TE), 0)}))/2 → s₁ = ${mf(Z_P.a, 0)}, s₂ = ${mf(Z_P.b, 0)} 1/s.`, `Son hız: kalıcı halde s → 0, Ω/V = 1/K → ω = 24/0,06 = ${fmt(Z_V / Z_K, 0)} rad/s.`, `Baskın kutup ${mf(Z_P.a, 0)} 1/s ↔ ${fmt(-1000 / Z_P.a, 1)} ms; tek zaman sabitli model τ_m = ${fmt(Z_TM * 1000, 1)} ms öngörür.`],
          result: `Kutuplar ${mf(Z_P.a, 0)} ve ${mf(Z_P.b, 0)} 1/s, ζ ≈ ${fmt(Z_ZETA, 2)}. Baskın kutup tek başına ${fmt(-1000 / Z_P.a, 1)} ms’lik bir zaman sabiti verir, ama ikinci kutup (${fmt(-1000 / Z_P.b, 2)} ms) başlangıcı geciktirir: hız sıfır eğimle, S biçiminde kalkar. İki zaman sabitinin toplamı tam τ_m’dir (karakteristik denklemdeki s’nin katsayısı), bu yüzden tek zaman sabitli model %63 süresini hâlâ iyi tahmin eder; τ_m/τ_e yalnız ≈ ${fmt(Z_TM / Z_TE, 1)} olduğunda yanıldığı yer cevabın başlangıcıdır. Akımın tepesini ya da hızlı bir hız kontrolörünü incelerken iki kutuplu model kullanılmalıdır.`,
          verify: [Z_P.a * Z_P.b, 1 / (Z_TM * Z_TE), 1e-9],
        },
      },
      { box: 'design', title: 'Kademeli yol verici', text: 'İster: 48 V, R_a = 0,2 Ω, anma akımı 10 A olan motora, kalkış boyunca akım 10 A ile 20 A arasında kalacak biçimde dirençli yol verici tasarla. Kısıtlar: kademe sayısı en az olsun, her kademede direnç bir kontaktörle kısa devre edilsin. İpucu: kademe değiştirme anında hız (yani E) değişmez; I_min·R_k = I_max·R_{k+1} koşulu dirençleri geometrik bir dizi yapar (oran I_min/I_max). Toplam direnç V/I_max’tan başlar; dizi R_a’ya inene kadar kaç kademe gerektiğini bul ve her kademede ne kadar beklemek gerektiğini τ_m ile tartış.' },
      { box: 'read', text: 'Chapman, *Electric Machinery Fundamentals*: DC motorlar, yol verme devreleri ve verim. Fitzgerald–Kingsley–Umans, *Electric Machinery*: DC makinelerin dinamik modeli. Nise, *Control Systems Engineering*: elektromekanik sistemlerin transfer fonksiyonu (DC motor).' },
    ],
    recap: 'L_a ile model ikinci derecedir: Ω/V = (1/K)/(τ_m·τ_e·s² + τ_m·s + 1); ζ = ½√(τ_m/τ_e), τ_m ≥ 4τ_e ise aşımsız.',
    check: [
      { q: 'τ_e = 1 ms, τ_m = 2 ms olan bir motorun hız cevabı aşım yapar mı?', a: 'ζ = ½·√(2/1) ≈ 0,71 < 1: evet, küçük bir aşım (≈ %4) yapar. Tek zaman sabitli model bunu hiç göstermez.' },
      { q: 'Endüvi endüktansı kalıcı durumdaki hızı ve akımı değiştirir mi?', a: 'Hayır. Kalıcı durumda di/dt = 0 olduğundan L_a’daki gerilim sıfırdır; denklemler V = E + I·R_a’ya iner. L_a yalnız geçici cevabı (akımın yükselme hızını, sönümü) etkiler.' },
    ],
  },
  'l25-hizmoment': {
    blocks: [
      { h: 'Derinleşme: alan zayıflatma, kararlılık ve dört bölgeli çalışma' },
      { p: 'Bu derste K sabit kabul edildi. Yabancı uyartımlı (ayrı uyartım sargılı) makinede ise K = k·Φ, akı Φ de doyum öncesinde uyartım akımı I_f ile orantılıdır; yani K bir **kontrol girişidir**. Hız kontrolü bu yüzden iki bölgede yapılır. **Taban hızın altında** endüvi gerilimi ayarlanır, K anma değerinde tutulur: sargı akımı ısıl sınır I_anma’yı geçemediği için en büyük sürekli moment T = K·I_anma sabittir (**sabit moment bölgesi**). Endüvi gerilimi anma değerine ulaşınca hız ancak K azaltılarak artırılabilir: ω₀ = V/K büyür. Akım yine I_anma ile sınırlı olduğundan izin verilen moment K ile azalır, ama E·I = V·I − I²R_a değişmez: **sabit güç bölgesi**.' },
      { formula: 'Taban hızın altında:  T_maks = K_anma·I_anma,  P_maks = T_maks·ω\nTaban hızın üstünde:  K = K_anma·ω_b/ω,  T_maks = K·I_anma ∝ 1/ω,  P_maks = E·I_anma ≈ sabit', where: 'ω_b: taban (anma) hız. Alan zayıflatma, pratikte taban hızın 2–4 katına kadar kullanılır; daha ötesinde komütasyon ve mekanik dayanım sınırlar.' },
      { fig: plot({ series: [{ pts: capPts((x) => (x <= 1 ? 1 : 1 / x)), label: 'T_maks / T_anma' }, { pts: capPts((x) => Math.min(x, 1)), label: 'P_maks / P_anma', dash: true }], x0: 0, x1: 2.5, y0: 0, y1: 1.2, xlabel: 'ω / ω_b', ylabel: 'normalize sınır', vlines: [{ x: 1, label: 'taban hız' }] }), caption: 'Yabancı uyartımlı DC motorun sürekli çalışma sınırları: taban hıza kadar sabit moment (gerilim kontrolü), üstünde sabit güç (alan zayıflatma). Bu model simülatörde kurulmaz; K orada sabittir.' },
      { p: '**Çalışma noktasının kararlılığı.** Kesişim noktası her zaman kalıcı değildir. Hız küçük bir δω kadar artsın: J·dδω/dt = (dT_m/dω − dT_y/dω)·δω. Parantez negatifse sapma söner. Kararlılık koşulu: **dT_m/dω < dT_y/dω**. Sabit mıknatıslı motorda dT_m/dω = −K²/R_a < 0 olduğundan sabit moment, viskoz ve fan (T ∝ ω²) yüklerinin hepsiyle kararlıdır. Kararsızlık ise, örneğin endüvi reaksiyonunun akıyı azalttığı ve karakteristiğin yükselen bir eğime döndüğü makinelerde görülür.' },
      { list: ['**Dinamik (direnç) fren:** endüvi kaynaktan ayrılıp bir dirence bağlanır; E akımı sürer, kinetik enerji dirençte ısıya döner. Hız düştükçe E ve fren momenti azalır.', '**Ters akım freni (plugging):** endüvi geriliminin yönü çevrilir; akım başta (V + E)/R_a olur, kalkış akımından da büyüktür. Seri direnç şarttır ve motor sıfır hızda ayrılmazsa ters yönde döner.', '**Rejeneratif fren:** E > V yapılır (V düşürülür ya da yük hızı artırır); enerji kaynağa döner. II. ve IV. bölgeler, dört bölgeli bir sürücü (H-köprü ya da çift tristör köprüsü) ister.'] },
      {
        example: {
          title: 'Örnek 4: Alan zayıflatma ile taban hızın üstü',
          q: 'Yabancı uyartımlı 220 V’luk bir DC motorda R_a = 0,5 Ω, anma endüvi akımı 20 A ve anma uyartımında K = 1,0 V·s/rad. (a) Anma çalışmasında hız, moment ve mekanik güç nedir? (b) Uyartım K = 0,8’e düşürülür ve yük, endüvi akımı yine 20 A olacak biçimde ayarlanırsa hız, moment ve güç ne olur? (c) Yük momenti anma değerinde kalsaydı endüvi akımı ne olurdu?',
          given: ['V = 220 V, R_a = 0,5 Ω', 'I_anma = 20 A', 'K_anma = 1,0, K₂ = 0,8 V·s/rad'],
          steps: [`(a) E = 220 − 20 × 0,5 = ${fmt(W_EN, 0)} V, ω = E/K = ${fmt(W_WN, 0)} rad/s, T = K·I = ${fmt(W_TN, 0)} N·m, P = T·ω = ${fmt(W_PN, 0)} W.`, `(b) Akım aynı olduğundan E = ${fmt(W_EN, 0)} V değişmez; ω = ${fmt(W_EN, 0)}/0,8 = ${fmt(W_W2, 1)} rad/s.`, `T = 0,8 × 20 = ${fmt(W_T2, 0)} N·m; P = ${fmt(W_T2, 0)} × ${fmt(W_W2, 1)} = ${fmt(W_P2, 0)} W: güç aynı.`, `(c) T = ${fmt(W_TN, 0)} N·m için I = T/K = ${fmt(W_TN, 0)}/0,8 = ${fmt(W_I3, 0)} A: anma akımının %${fmt((W_I3 / W_IN - 1) * 100, 0)} fazlası, sargı aşırı ısınır.`],
          result: `Alan %20 zayıflatılınca hız %25 artar (${fmt(W_W2, 1)} rad/s), izin verilen moment %20 azalır ve güç ${fmt(W_P2, 0)} W’ta kalır. Sabit momentli bir yük bu bölgede sürekli taşınamaz.`,
          verify: [W_P2, 4200, 1e-9],
        },
      },
      { box: 'design', title: 'Konveyör sürücüsü', text: 'İster: 24 V’luk akü ile beslenen bir konveyör, 1,5 N·m sabit yük momentinde 100–250 rad/s arasında kademesiz hız ayarı istiyor; yük 0 ile 1,5 N·m arasında değişince hız en çok %5 değişmeli. Kısıtlar: sürücü yalnız endüvi gerilimini ayarlayabilir (alan sabit mıknatıs), akü gerilimi deşarjda 21 V’a iner. Yaklaşım: en yüksek hız ve en düşük akü geriliminden K’nin üst sınırını, %5 regülasyondan R_a/K² eğiminin üst sınırını bul; ikisini sağlayan bir (K, R_a) aralığı var mı? Yoksa hız geri beslemesi (27. seviye) nasıl yardım eder?' },
      { box: 'read', text: 'Chapman, *Electric Machinery Fundamentals*: DC motorların hız kontrolü ve alan zayıflatma. Mohan–Undeland–Robbins, *Power Electronics: Converters, Applications, and Design*: DC motor sürücüleri ve dört bölgeli çalışma. Fitzgerald–Kingsley–Umans, *Electric Machinery*: DC makinelerin hız–moment karakteristikleri.' },
    ],
    recap: 'Taban hızın altında gerilimle sabit moment, üstünde alan zayıflatmayla sabit güç; çalışma noktası dT_m/dω < dT_y/dω ise kararlıdır.',
    check: [
      { q: 'Alan zayıflatma bölgesinde en büyük sürekli moment neden hızla ters orantılı düşer?', a: 'Endüvi akımı ısıl sınırla I_anma’da kalır; hızı artırmak için K = V/ω küçültülür, moment T = K·I_anma da aynı oranda küçülür. Çarpım T·ω ≈ E·I_anma sabit kalır.' },
      { q: 'Bir fan yükü (T_y = b·ω²) sabit mıknatıslı DC motorla kararlı çalışır mı?', a: 'Evet: dT_m/dω = −K²/R_a < 0 ve dT_y/dω = 2bω > 0, yani dT_m/dω < dT_y/dω her zaman sağlanır; hız sapmaları söner.' },
    ],
  },
  'l25-pwm': {
    blocks: [
      { h: 'Derinleşme: bipolar ve unipolar PWM, akım dalgalılığı ve kayıplar' },
      { p: 'H-köprü iki farklı biçimde kıyılabilir. **Bipolar PWM**’de çaprazlar birlikte anahtarlanır: yük gerilimi +V ile −V arasında gidip gelir ve ortalaması V_o = (2D − 1)·V’dir; D = 0,5’te motor durur ama akım en büyük dalgalılıkla salınır. **Unipolar PWM**’de iki kol ayrı (biri D, öbürü 1 − D ile, kaydırılmış) anahtarlanır: yük gerilimi +V ile 0 (ya da 0 ile −V) arasında, anahtarlama frekansının **iki katında** değişir. Bu derste kullandığımız “bir kol sabit, öbürü PWM” düzeni de +V ile 0 arasında çalışır, ama frekansı f’dir.' },
      { steps: ['Endüvi denklemini dalgalılık için yaz: L·di/dt = v(t) − E − R·i ≈ v(t) − V_o (R·i ve E ortalamaya göre yavaş değişir, E + R·I = V_o).', 'Bipolar: iletim aralığında (D·T) v = +V; akım artışı ΔI = (V − V_o)·D·T/L. V_o = (2D − 1)V konunca ΔI = 2V·D(1 − D)/(L·f) = V·(1 − m²)/(2L·f), m = V_o/V.', 'Unipolar: v, +V ile 0 arasında 2f frekansında, etkin doluluk m ile değişir: ΔI = V·m(1 − m)/(L·2f).', 'Tek anahtarlı kıyıcı (+V ile 0, frekans f): ΔI = V·m(1 − m)/(L·f).', 'En kötü durumlar: bipolar m = 0’da V/(2Lf), unipolar m = 0,5’te V/(8Lf). Aynı anahtarlama frekansında unipolar dalgalılık en çok dörtte biri kadardır.'] },
      { fig: plot({ series: [{ pts: ripPts((m) => (1 - m * m) / 2), label: 'bipolar' }, { pts: ripPts((m) => (Math.abs(m) * (1 - Math.abs(m))) / 2), label: 'unipolar', dash: true }, { pts: ripPts((m) => m * (1 - m), 0), label: 'tek anahtar (I. bölge)' }], x0: -1, x1: 1, y0: 0, y1: 0.55, xlabel: 'm = V_o / V', ylabel: 'ΔI · L·f / V', ticksX: [-1, -0.5, 0, 0.5, 1] }), caption: 'Aynı L ve f ile tepe-tepe akım dalgalılığı. Bipolar PWM sıfır hız civarında en kötüdür; unipolar PWM her yerde en iyisidir.' },
      { p: '**Kesintili iletim.** Tek anahtarlı kıyıcıda (serbest geçiş diyotlu) ortalama akım ΔI/2’nin altına düşerse akım periyodun bir kısmında sıfırda kalır. O aralıkta motor uçlarında zıt EMK görünür ve V_o = D·V bağıntısı bozulur: hafif yükte motor beklenenden hızlı döner. Sınır ortalama akımı I_b = ΔI/2’dir. Üst ve alt MOSFET’in tamamlayıcı (senkron) anahtarlandığı H-köprüde ise akım sıfırda durmaz, ters yöne geçer; bağıntı her yükte geçerli kalır.' },
      { formula: 'P_iletim = 2·R_on·I_rms²,   I_rms² = I² + ΔI²/12        P_anahtarlama ≈ ½·V·I·(t_r + t_f)·f   (anahtarlanan her kol için)', where: 'Üçgen dalgalılığın RMS katkısı ΔI/(2√3)’tür. Anahtarlama kaybı frekansla, iletim kaybı akımın karesiyle büyür; en iyi frekans ikisinin toplamını, motor ısınmasını ve duyulabilir gürültüyü birlikte gözeten bir uzlaşmadır. Diyotun ters toparlanma kaybı ve ölü zaman bu formüle girmez; bunlar **simülatörde modellenmez**.' },
      {
        example: {
          title: 'Örnek 4: Unipolar mı bipolar mı?',
          q: '48 V’luk bir H-köprü, R_a = 0,4 Ω, L_a = 1 mH, K = 0,1 V·s/rad olan motoru f = 10 kHz ile sürüyor; motor 300 rad/s’de ortalama 8 A çekiyor. Gereken ortalama gerilimi, bipolar ve unipolar PWM için doluluk oranlarını ve tepe-tepe akım dalgalılığını bul. MOSFET’ler için R_on = 15 mΩ, t_r + t_f = 100 ns ise unipolar çalışmada iletim ve anahtarlama kaybı kaçtır?',
          given: ['V = 48 V, f = 10 kHz', 'R_a = 0,4 Ω, L_a = 1 mH, K = 0,1', 'ω = 300 rad/s, I = 8 A', 'R_on = 15 mΩ, t_r + t_f = 100 ns'],
          steps: [`E = 0,1 × 300 = ${fmt(U_E, 0)} V; V_o = E + I·R_a = ${fmt(U_E, 0)} + 8 × 0,4 = ${fmt(U_VO, 1)} V; m = ${fmt(U_VO, 1)}/48 ≈ ${fmt(U_M, 4)}.`, `Bipolar: D = (1 + m)/2 ≈ ${fmt(U_DB, 4)}; ΔI = 2·48·D(1 − D)/(L·f) ≈ ${fmt(U_RB, 3)} A.`, `Unipolar: kol doluluk oranları ${fmt(U_DB, 3)} ve ${fmt(1 - U_DB, 3)}, yükte etkin doluluk m; ΔI = 48·m(1 − m)/(L·2f) ≈ ${fmt(U_RU, 3)} A.`, `İletim kaybı (unipolar): 2 × 0,015 × (8² + ${fmt(U_RU, 3)}²/12) ≈ ${fmt(U_PC, 3)} W.`, `Anahtarlama kaybı: iki kol × ½ × 48 × 8 × 100 ns × 10 kHz ≈ ${fmt(U_PSW, 3)} W.`],
          result: `Unipolar PWM dalgalılığı ${fmt(U_RB, 2)} A’den ${fmt(U_RU, 2)} A’e indirir (≈ ${fmt(U_RB / U_RU, 1)} kat). Toplam yarı iletken kaybı ≈ ${fmt(U_PC + U_PSW, 2)} W, motora giden ≈ ${fmt(U_VO * U_I, 0)} W’ın yüzde birinden az.`,
          verify: [U_RB, ((U_V - U_VO) * U_DB) / (U_L * U_F), 1e-9],
        },
      },
      { box: 'design', title: 'Robot tekerleği için sürücü', text: 'İster: 12 V, en çok 5 A’lik bir redüktörlü motoru (R_a = 0,6 Ω, L_a = 0,4 mH) iki yönde süren köprü; anma akımında tepe-tepe dalgalılık ortalamanın %10’unu geçmesin, PWM duyulmasın, sürücü kaybı 1 W’ı aşmasın. Kısıtlar: MOSFET kapısı bir mikrodenetleyici zamanlayıcısından sürülecek, ölü zaman en az 200 ns. Yaklaşım: dalgalılık formülünden unipolar ve bipolar için gereken en küçük f’yi bul, 20 kHz üstü koşuluyla karşılaştır; seçtiğin frekansta R_on ve geçiş süresinden kaybı hesapla, ölü zamanın en düşük doluluk oranlarında yarattığı gerilim hatasını tartış.' },
      { box: 'read', text: 'Mohan–Undeland–Robbins, *Power Electronics: Converters, Applications, and Design*: tam köprü DC-DC dönüştürücü, bipolar ve unipolar anahtarlama, DC motor sürücüleri. Erickson–Maksimović, *Fundamentals of Power Electronics*: endüktörün volt-saniye dengesi ve dalgalılık hesabı. Horowitz–Hill, *The Art of Electronics*: güç anahtarlama ve motor sürme.' },
    ],
    recap: 'Bipolar PWM: V_o = (2D − 1)V, ΔI = V(1 − m²)/(2Lf); unipolar PWM yük frekansını ikiye katlar, dalgalılık en çok V/(8Lf). Kayıp = iletim (I_rms²) + anahtarlama (∝ f).',
    check: [
      { q: 'Bipolar PWM ile D = 0,5’te motor ne yapar ve neden bu durum verimsizdir?', a: 'V_o = (2·0,5 − 1)V = 0: motor durur, ama yük +V ile −V arasında kıyılmaya devam eder; akım en büyük dalgalılıkla (V/(2Lf)) salınır ve moment üretmeden R_a’da ve anahtarlarda kayıp yaratır.' },
      { q: 'Tek anahtarlı kıyıcıda kesintili iletime girilince hafif yükte motor neden hesaplanandan hızlı döner?', a: 'Akımın sıfır olduğu aralıkta motor uçlarında 0 değil zıt EMK E görünür; ortalama uç gerilimi D·V’den büyük olur, dolayısıyla E ve hız da büyür.' },
    ],
  },
  'l25-bldc': {
    blocks: [
      { h: 'Derinleşme: faz büyüklükleri, vektör kontrol ve en yüksek verim noktası' },
      { p: 'Altı adımlı sürüşte her an yıldız bağlı iki faz seri iletimdedir; bu yüzden ESC’nin “gördüğü” direnç **faz–faz** direncidir: R_m = 2·R_faz. KV de faz–faz zıt EMK’dan ölçülür. Zıt EMK’sı yamuk (trapez) olan motor altı adımla, sinüs olan motor (PMSM) sinüs akımlarla en düzgün momenti verir. Yamuk EMK’lı motor altı adımla sürülünce her komütasyonda akım bir fazdan ötekine anında geçemez (sargı endüktansı); bu, elektriksel periyotta altı kez **moment dalgalanması** demektir.' },
      { p: '**Vektör (alan yönlendirmeli) kontrol, FOC.** Üç faz akımı önce iki eksenli bir düzleme (Clarke dönüşümü), sonra rotorla birlikte dönen d–q eksenlerine (Park dönüşümü) taşınır. Dönen eksende sinüs akımlar DC büyüklüklere dönüşür: i_d akıyı, i_q momenti belirler. Böylece AC makine, fırçalı DC makine gibi iki bağımsız DC büyüklükle kontrol edilir. Moment, kutup çifti sayısı p_ç ve mıknatıs akı bağı λ_m ile **T = (3/2)·p_ç·λ_m·i_q** olur (genlik korumalı Park dönüşümüyle). Drone ESC’lerinin çoğu altı adımlı çalışır; elektrikli araç ve servo sürücüleri FOC kullanır. FOC ve faz dalga biçimleri **simülatörde modellenmez**.' },
      { p: '**En yüksek verim akımı.** Ders boyunca kullandığımız modelde giriş gücü V·I, mile giden güç E·(I − I₀) = (V − I·R)(I − I₀)’dır. Verim iki çarpana ayrılır: η = (1 − I·R/V)·(1 − I₀/I). Birinci çarpan (bakır kaybı) akımla azalır, ikincisi (boşta kayıp) akımla artar; çarpımın en büyük olduğu akım türevle bulunur.' },
      { formula: 'η(I) = (1 − I·R_m/V)·(1 − I₀/I)        I* = √(V·I₀ / R_m)        η_maks = (1 − √(I₀·R_m/V))²', where: 'Türetme: dη/dI = 0 ⇒ −R_m·I² + V·I₀ = 0. I* akımında bakır kaybı I*²·R_m, boşta kayba V·I₀ eşittir: trafodaki “değişen kayıp = sabit kayıp” kuralının aynısı. Model I₀’ı hızdan bağımsız alır; gerçekte demir ve sürtünme kayıpları hızla artar, bu yüzden sonuç yalnız bir tahmindir.' },
      { fig: plot({ series: [8, 12, 16].map((V) => ({ pts: etaPts(V), label: `V_m = ${V} V`, dash: V === 8 })), x0: 0, x1: 60, y0: 0, y1: 100, xlabel: 'Motor akımı I (A)', ylabel: 'η (%)' }), caption: 'Ders motorunun (2207 2450KV, R_m = 52 mΩ, I₀ = 1,3 A) modelden hesaplanan verimi. Tepe, I* = √(V·I₀/R_m)’de; gerilim yükseldikçe tepe hem büyür hem sağa kayar. Pervane bu tepenin çok sağında çalıştırılırsa kayıplar hızla artar.' },
      {
        example: {
          title: 'Örnek 4: Başka bir motorun en verimli noktası',
          q: '2306 1950KV bir motorda faz–faz direnci R_m = 60 mΩ ve boşta akım I₀ = 1,1 A. Motor V_m = 16 V ile sürülüyor. K_t’yi, en yüksek verimin elde edildiği akımı, bu noktadaki verimi, devri ve mil gücünü bul.',
          given: ['KV = 1950 dev/dk/V', 'R_m = 0,06 Ω, I₀ = 1,1 A', 'V_m = 16 V'],
          steps: [`K_t = 60/(2π × 1950) ≈ ${fmt(N_KT * 1000, 3)} mN·m/A.`, `I* = √(16 × 1,1 / 0,06) ≈ ${fmt(N_IOPT, 2)} A.`, `E = 16 − ${fmt(N_IOPT, 2)} × 0,06 ≈ ${fmt(N_V - N_IOPT * N_R, 3)} V; n = 1950 × E ≈ ${fmt(N_RPM, 0)} dev/dk.`, `P_mil = E·(I* − I₀) ≈ ${fmt(N_V - N_IOPT * N_R, 2)} × ${fmt(N_IOPT - N_I0, 2)} ≈ ${fmt(N_PM, 0)} W; P_giriş = 16 × ${fmt(N_IOPT, 2)} ≈ ${fmt(N_V * N_IOPT, 0)} W.`, `η = ${fmt(N_PM, 0)} / ${fmt(N_V * N_IOPT, 0)} ≈ %${fmt(N_ETA * 100, 1)}; moment T = K_t·(I* − I₀) ≈ ${fmt(N_KT * (N_IOPT - N_I0) * 1000, 0)} mN·m.`],
          result: `En verimli nokta ≈ ${fmt(N_IOPT, 1)} A’de, verim ≈ %${fmt(N_ETA * 100, 1)}. Bu akımda bakır kaybı (${fmt(N_IOPT ** 2 * N_R, 1)} W) boşta kayba (${fmt(N_V * N_I0, 1)} W) eşittir.`,
          verify: [N_ETA, (1 - Math.sqrt((N_I0 * N_R) / N_V)) ** 2, 1e-9],
        },
      },
      { box: 'design', title: 'Uzun uçuşlu drone için motor–pervane seçimi', text: 'İster: 1,2 kg kalkış ağırlıklı, 4S (14,8 V) pilli bir dört rotorlu; askıda (hover) motor başına ≈ 3 N itki, askıda gaz %40–55 arasında olsun ve motor en verimli akımına yakın çalışsın. Kısıtlar: pervane çapı en çok 7″, ESC akım sınırı 35 A. Yaklaşım: askıda itkiden pervane devrini ve akımı (katalog eğrisi ya da Q ∝ n² modeli) tahmin et; I* = √(V·I₀/R_m) ile karşılaştırarak KV’yi seç. Yüksek KV + küçük pervane ile düşük KV + büyük pervane seçeneklerini askıda verim ve en yüksek itki açısından tartış.' },
      { box: 'read', text: 'Chapman, *Electric Machinery Fundamentals*: AC makinelerin temelleri, döner alan, senkron ve asenkron motorlar. Krishnan, *Electric Motor Drives: Modeling, Analysis, and Control*: fırçasız DC ve sabit mıknatıslı senkron motor sürücüleri, vektör kontrol. Hanselman, *Brushless Permanent Magnet Motor Design*: zıt EMK biçimi, moment dalgalanması ve motor sabitleri.' },
    ],
    recap: 'Verim η = (1 − I·R_m/V)(1 − I₀/I) en büyük değerine I* = √(V·I₀/R_m)’de ulaşır; FOC, d–q eksenlerinde AC motoru DC motor gibi kontrol eder (T ∝ i_q).',
    check: [
      { q: 'Yıldız bağlı bir BLDC’nin faz direnci 26 mΩ ise altı adımlı ESC hesabında hangi direnç kullanılır?', a: 'Her an iki faz seri iletimde olduğundan faz–faz direnci: R_m = 2 × 26 = 52 mΩ.' },
      { q: 'V = 20 V, I₀ = 2 A, R_m = 0,1 Ω olan motorun en yüksek verimi ve bu akım kaçtır?', a: 'I* = √(20 × 2 / 0,1) = 20 A; η_maks = (1 − √(2 × 0,1/20))² = (1 − 0,1)² = %81.' },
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
