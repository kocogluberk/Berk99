// Seviye 25 — Elektrik Makineleri (üniversite)
// Transformatörün eşdeğer devresi, DC makinede zıt EMK ve kalkış, hız–moment karakteristiği,
// PWM + H-köprü ile sürme, fırçasız DC motor ve ESC.
import { lab, first, rep, byLabel, noError, plot, sketch, sym, ARROW_DEF } from './kit.js';
import { MOTORS, PROPS } from '../drone/catalog.js';
import { motorPoint } from '../drone/design.js';

const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const rd = (x, label) => rep(x, byLabel(x, label))?.reading?.value ?? 0; // multimetre okuması
const vOf = (x, label) => rep(x, byLabel(x, label))?.V ?? 0;
const iOf = (x, label) => rep(x, byLabel(x, label))?.I ?? 0;
const closed = (x, label) => !!byLabel(x, label)?.props.closed;

// ---- 25.1 transformatör: 12 V 50 Hz, hat (kaynak 0,2 Ω + şönt 1 Ω), n = 0,5, R_p = 0,5 Ω, R_s = 0,2 Ω, L_m = 2 H
const T_N = 0.5;
const T_RP = 0.5;
const T_RS = 0.2;
const T_LM = 2;
const T_LINE = 1.2;
const T_W = 2 * Math.PI * 50;
const T_I0 = 12 / Math.hypot(T_LINE + T_RP, T_W * T_LM); // boşta akım (A)
const T_REQ = T_RP + T_RS / (T_N * T_N); // primere indirgenmiş sargı direnci
const tI2 = (RL) => (12 * T_N) / ((T_LINE + T_RP) * T_N * T_N + T_RS + RL);
const T_V2_10 = tI2(10) * 10;
const T_V2_5 = tI2(5) * 5;
const T_PCU = (T_N * tI2(10)) ** 2 * T_RP + tI2(10) ** 2 * T_RS;
const T_ETA = ((T_V2_10 * tI2(10)) / (T_V2_10 * tI2(10) + T_PCU)) * 100;

// ---- 25.2 DC motor eşdeğeri: V = 5 V, R_a = 2,5 Ω, K = 0,02 V·s/rad, C = J/K² = 0,47 F, R_B = K²/B = 47,5 Ω
const M_V = 5;
const M_RA = 2.5;
const M_RB = 47.5;
const M_K = 0.02;
const M_C = 0.47;
const M_RSTART = 7.5;
const M_ISS = M_V / (M_RA + M_RB);
const M_E = M_V - M_ISS * M_RA;
const M_TAU = ((M_RA * M_RB) / (M_RA + M_RB)) * M_C;

// ---- 25.3 hız–moment: V = 12 V, R_a = 2 Ω, K = 0,05 V·s/rad, yük R_y = K²/b
const C_V = 12;
const C_RA = 2;
const C_K = 0.05;
const cW = (V, TmN) => (V - (C_RA * TmN) / 1000 / C_K) / C_K; // ω (rad/s), T mN·m

// ---- 25.4 H-köprü: L298N anahtar başına 1,6 Ω, motor (kilitli rotor) 20 Ω
const H_RM = 20;
const H_RON = 1.6;
const H_VON = (12 * H_RM) / (H_RM + 2 * H_RON);
const H_D0 = 128 / 255;
const H_D1 = 191 / 255;

const hb = (hiz, ileri) => `// H-köprü (L298N): IN1/IN2 yönü, ENA'daki PWM ortalama gerilimi belirler
const int ENA = 5, IN1 = 7, IN2 = 8;
int hiz = ${hiz};          // 0..255 -> doluluk orani D = hiz / 255
bool ileri = ${ileri};

void setup() {
  pinMode(ENA, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
  digitalWrite(IN1, ileri ? HIGH : LOW);
  digitalWrite(IN2, ileri ? LOW : HIGH);
  analogWrite(ENA, hiz);
}

void loop() {
}
`;
const HB_CODE = hb(128, 'true');
const HB_SOL1 = hb(191, 'true');
const HB_SOL2 = hb(191, 'false');

// ---- 25.5 BLDC: 2207 2450KV, R_m = 52 mΩ, I0 = 1,3 A; ESC: V_m = 0,985·D·V_pil
const B_KV = 2450;
const B_RM = 0.052;
const ESC_CODE = `// Gaz potu -> ESC (1000-2000 us darbe) -> fircasiz motor
#include <Servo.h>
Servo esc;
const int POT = A0, ESC_PIN = 9;

void setup() {
  Serial.begin(9600);
  esc.attach(ESC_PIN);
  esc.writeMicroseconds(1000);   // acilista gaz en dusukte: ESC silahlanir
  delay(1500);
}

void loop() {
  int us = map(analogRead(POT), 0, 1023, 1000, 2000);
  esc.writeMicroseconds(us);
  Serial.print("gaz_us:");
  Serial.println(us);
  delay(100);
}
`;
const escR = (x) => rep(x, first(x, 'esc'));
const bldcR = (x) => rep(x, first(x, 'bldc'));
const half = (x) => {
  const e = escR(x);
  return e?.phase === 'armed' && e.throttle >= 0.45 && e.throttle <= 0.55;
};

// ---- çözümlü örnekler ve ek şekiller için sabitler (sayılar burada hesaplanır)
// 25.1
const X1_N = 12 / 230; // 230 V → 12 V trafo
const X1_RL = 6;
const X1_I2 = 12 / X1_RL;
const X1_I1 = X1_N * X1_I2;
const X1_RREF = X1_RL / (X1_N * X1_N);
const X1_PHI = (230 / (4.44 * 50 * 1000)) * 1000; // mWb, N₁ = 1000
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
const Y2_T = C_K * Y2_I * 1000; // mN·m
const Y3_E = 110 * C_K;
const Y3_I = Y3_E / 22;
const Y3_V = Y3_E + Y3_I * C_RA;
const Y3_RS = (C_V - Y3_E) / Y3_I - C_RA;
const Y3_PRS = Y3_I * Y3_I * Y3_RS;
const C_TK = (C_K * C_V) / C_RA * 1000; // mN·m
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
const KT = 60 / (2 * Math.PI * B_KV); // N·m/A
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

export const L25 = [
  // ------------------------------------------------------------------ 25.1
  {
    id: 'l25-trafo',
    level: 25,
    title: '25.1 Transformatör: eşdeğer devre, boşta ve yükte çalışma',
    tagline: 'Boşta mıknatıslanma akımı, yükte sargı düşümü',
    duration: '40 dk',
    parts: ['AC kaynak (12 V, 50 Hz)', 'Şönt direnç (1 Ω)', 'Transformatör (2:1)', 'Yük şalteri', 'Yük direnci', '2 × multimetre'],
    goals: ['Transformatörün eşdeğer devresindeki elemanları (R_p, R_s, L_m) tanımak', 'Boşta çalışma deneyinden mıknatıslanma akımını ve L_m’yi bulmak', 'Yük altında sekonder gerilimindeki düşümü ve sargı (bakır) kayıplarını hesaplamak', 'Güç dengesinden verimi hesaplayıp ölçümle karşılaştırmak'],
    theory: [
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
    setup() {
      const L = lab();
      const s = L.add('acsource', { vrms: 12, freq: 50 }, -13, 0, 1);
      const sh = L.add('resistor', { resistance: 1, ratedPower: 5, kind: 'wire' }, -8, -4);
      const t = L.add('transformer', { ratio: T_N }, 0, 0);
      const sw = L.add('switch', { closed: false }, 6, -4);
      const rl = L.add('resistor', { resistance: 10, ratedPower: 10, kind: 'wire' }, 10, 0, 1);
      const m1 = L.add('multimeter', { mode: 'vac' }, -8, -10);
      const m2 = L.add('multimeter', { mode: 'vac' }, 15, 0);
      sh.label = 'Şönt 1 Ω';
      sw.label = 'Yük şalteri';
      rl.label = 'R_yük';
      m1.label = 'I₁ (V/1 Ω)';
      m2.label = 'V₂ (RMS)';
      L.wire(L.T(s, 'L'), L.T(sh, 0), 'red');
      L.wire(L.T(sh, 1), L.T(t, 'Primer 1'), 'red');
      L.wire(L.T(t, 'Primer 2'), L.T(s, 'N'), 'black');
      L.wire(L.T(t, 'Sekonder 1'), L.T(sw, 0), 'orange');
      L.wire(L.T(sw, 1), L.T(rl, 0), 'orange');
      L.wire(L.T(rl, 1), L.T(t, 'Sekonder 2'), 'black');
      L.wire(L.T(m1, 0), L.T(sh, 0), 'blue');
      L.wire(L.T(m1, 1), L.T(sh, 1), 'blue');
      L.wire(L.T(m2, 0), L.T(t, 'Sekonder 1'), 'green');
      L.wire(L.T(m2, 1), L.T(t, 'Sekonder 2'), 'black');
      L.note('Boşta deney: yük şalteri açık · I₁: 1 mV = 1 mA', 0, 8);
      return L.c;
    },
    setupText: '12 V, 50 Hz kaynak → 1 Ω şönt → **2:1 trafo** (n = 0,5). Sekonderde **yük şalteri açık**: trafo boşta. Soldaki multimetre şönt geriliminden primer akımını (1 mV = 1 mA), sağdaki sekonder gerilimini gösteriyor. Açılıştaki geçici akımın sönmesi için birkaç saniye bekle.',
    steps: [
      { kind: 'measure', text: 'Boşta deney: sekonder açıkken primer akımı I₀ (RMS) kaç **mA**? (Okuma oturana kadar birkaç saniye bekle.)', unit: 'mA', answer: (x) => rd(x, 'I₁ (V/1 Ω)') * 1000, tol: 0.06, abs: 1, why: `Yük yokken akan akım mıknatıslanma akımıdır: I₀ ≈ V₁ / (ω·L_m) ≈ ${fmt(T_I0 * 1000, 1)} mA. İlk saniyelerde okuma daha büyüktür: kapama anına bağlı DC bileşen L_m/R ≈ 1,2 s zaman sabitiyle söner (gerçek trafodaki “inrush” akımının doğrusal hali).` },
      { kind: 'calc', text: 'Bu ölçümden mıknatıslanma endüktansı L_m = V₁ / (ω·I₀) kaç **H**? (V₁ ≈ 12 V, ω = 2π·50)', unit: 'H', answer: T_LM, tol: 0.06, why: `12 / (314,16 × ${fmt(T_I0, 4)}) ≈ 2 H. Boşta deney paralel kolu verir.` },
      { text: '**Yük şalteri**ni kapat: sekondere 10 Ω bağlansın.', hint: 'Anahtara iki kez tıkla.', check: (x) => closed(x, 'Yük şalteri') && rd(x, 'I₁ (V/1 Ω)') > 0.15, why: 'Sekonder akımı çekirdekteki akıyı azaltmaya çalışır; primer bunu dengelemek için I₁ ≈ n·I₂ kadar ek akım çeker. Güç primerden sekondere böyle aktarılır.' },
      { kind: 'measure', text: 'Yük altında sekonder gerilimi V₂ (RMS) kaç V?', unit: 'V', answer: (x) => rd(x, 'V₂ (RMS)'), tol: 0.03, abs: 0.03, why: `Boşta 6,0 V idi. Sekondere indirgenmiş seri direnç: (1,2 + 0,5)·n² + 0,2 = ${fmt((T_LINE + T_RP) * T_N * T_N + T_RS, 3)} Ω → I₂ = 6 / (${fmt((T_LINE + T_RP) * T_N * T_N + T_RS, 3)} + 10) ≈ ${fmt(tI2(10), 3)} A, V₂ ≈ ${fmt(T_V2_10, 2)} V (hat direnci 1,2 Ω dahil).` },
      { kind: 'calc', text: 'Yük gücü P₂ = V₂·I₂ ve sargı kayıpları P_cu = I₁²·R_p + I₂²·R_s ile trafonun **verimi** yüzde kaç? (R_p = 0,5 Ω, R_s = 0,2 Ω, I₁ ≈ n·I₂)', unit: '%', answer: T_ETA, tol: 0.01, why: `P₂ ≈ ${fmt(T_V2_10 * tI2(10), 2)} W, P_cu ≈ ${fmt(T_PCU * 1000, 0)} mW → η ≈ %${fmt(T_ETA, 1)}. Gerçek trafoda buna demir kaybı da eklenir (bu modelde yok).` },
      { text: 'Yükü iki katına çıkar: **R_yük = 5 Ω** yap (şalter kapalı kalsın).', hint: 'R_yük’ü seç → Direnç → 5.', check: (x) => closed(x, 'Yük şalteri') && Math.abs(byLabel(x, 'R_yük').props.resistance - 5) <= 0.5, why: 'Akım yaklaşık iki katına çıkar; sargı ve hat dirençlerindeki düşüm de büyür.' },
      { kind: 'measure', text: '5 Ω yükte V₂ (RMS) kaç V?', unit: 'V', answer: (x) => rd(x, 'V₂ (RMS)'), tol: 0.03, abs: 0.03, why: `I₂ = 6 / (${fmt((T_LINE + T_RP) * T_N * T_N + T_RS, 3)} + 5) ≈ ${fmt(tI2(5), 3)} A → V₂ ≈ ${fmt(T_V2_5, 2)} V. Regülasyon (6,0 − ${fmt(T_V2_5, 2)}) / ${fmt(T_V2_5, 2)} ≈ %${fmt(((6 - T_V2_5) / T_V2_5) * 100, 1)}: yük arttıkça çıkış gerilimi düşer.` },
    ],
    quiz: [
      { q: 'Boşta çalışan trafonun primerinden akan akım esas olarak nedir?', options: ['Yük akımının yansıması', 'Mıknatıslanma (ve demir kaybı) akımı', 'Kısa devre akımı', 'Sıfırdır'], answer: 1, explain: 'Çekirdekte akıyı kuran akım: I_m = V₁/(ωL_m).' },
      { q: 'Kısa devre deneyi neden düşürülmüş gerilimle yapılır?', options: ['Demir kaybını ölçmek için', 'Anma geriliminde kısa devre akımı sargıları yakacağı için', 'Frekansı değiştirmek için', 'Sarım oranını bulmak için'], answer: 1, explain: 'Anma akımını akıtan küçük gerilim (%3–10) yeterlidir; ölçülen güç bakır kaybıdır.' },
      { q: 'R_p = 0,5 Ω, R_s = 0,2 Ω, n = N₂/N₁ = 0,5. Primere indirgenmiş toplam sargı direnci?', options: ['0,7 Ω', '0,55 Ω', '1,3 Ω', '2,2 Ω'], answer: 2, explain: `R_eş = R_p + R_s/n² = 0,5 + 0,2/0,25 = ${fmt(T_REQ, 1)} Ω.` },
      { q: 'Trafonun verimi hangi yükte en büyüktür?', options: ['Boşta', 'Bakır kaybı demir kaybına eşit olduğunda', 'Kısa devrede', 'Her yükte aynıdır'], answer: 1, explain: 'η’nin yüke göre türevi sıfırlanınca P_cu = P_fe çıkar.' },
    ],
    summary: ['Eşdeğer devre: seri R_p, R_s (ve kaçak reaktanslar), paralel L_m (ve R_c), ortada ideal trafo.', 'Boşta deney paralel kolu (I₀, L_m, demir kaybı), kısa devre deneyi seri kolu (R_eş, bakır kaybı) verir.', 'Yükte I₁ ≈ n·I₂ + I_m; V₂ sargı düşümleri kadar azalır (regülasyon).', 'η = P₂ / (P₂ + P_cu + P_fe).'],
  },

  // ------------------------------------------------------------------ 25.2
  {
    id: 'l25-zitemk',
    level: 25,
    title: '25.2 DC makine: zıt EMK, eşdeğer devre ve kalkış akımı',
    tagline: 'V = E + I_a·R_a',
    duration: '40 dk',
    parts: ['Ayarlı güç kaynağı (5 V)', 'Şalter', 'Ampermetre', 'R_a (2,5 Ω)', 'Süperkapasitör (atalet eşdeğeri)', 'R_B (sürtünme eşdeğeri)', 'Yol verme direnci + baypas anahtarı', 'Voltmetre'],
    goals: ['DC makinenin endüvi eşdeğer devresini ve V = E + I_a·R_a denklemini yazmak', 'Kalkış akımı ile kararlı hal akımı arasındaki farkı zıt EMK ile açıklamak', 'Mekanik tarafı elektriksel eşdeğerle (C = J/K², R = K²/B) modelleyip ölçmek', 'Yol verme direncini hesaplamak'],
    theory: [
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
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: M_V }, -15, 2, 1);
      const sw = L.add('switch', { closed: false }, -11, -4);
      const rs = L.add('resistor', { resistance: M_RSTART, ratedPower: 5, kind: 'wire' }, -6, -4);
      const bp = L.add('switch', { closed: true }, -6, -8);
      const am = L.add('ammeter', {}, -1, -4);
      const ra = L.add('resistor', { resistance: M_RA, ratedPower: 10, kind: 'wire' }, 4, -4);
      const c = L.add('supercap', { capacitance: M_C * 1e6 }, 8, 2, 1);
      const rb = L.add('resistor', { resistance: M_RB, ratedPower: 5, kind: 'wire' }, 12, 2, 1);
      const vm = L.add('voltmeter', {}, 16, 2, 1);
      ps.label = 'V';
      sw.label = 'Şalter';
      rs.label = 'R_yol';
      bp.label = 'Baypas';
      am.label = 'I_a';
      ra.label = 'R_a';
      c.label = 'C = J/K²';
      rb.label = 'R_B';
      vm.label = 'E (zıt EMK)';
      L.wire(L.T(ps, '+'), L.T(sw, 0), 'red');
      L.wire(L.T(sw, 1), L.T(rs, 0), 'red');
      L.wire(L.T(rs, 1), L.T(am, '+'), 'red');
      L.wire(L.T(bp, 0), L.T(rs, 0), 'orange');
      L.wire(L.T(bp, 1), L.T(rs, 1), 'orange');
      L.wire(L.T(am, '−'), L.T(ra, 0), 'red');
      L.wire(L.T(ra, 1), L.T(c, '+'), 'yellow');
      L.wire(L.T(c, '−'), L.T(ps, '−'), 'black');
      L.wire(L.T(rb, 0), L.T(c, '+'), 'yellow');
      L.wire(L.T(rb, 1), L.T(ps, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(c, '+'), 'green');
      L.wire(L.T(vm, '−'), L.T(ps, '−'), 'black');
      L.note('Motor eşdeğeri: R_a → [C (atalet) ∥ R_B (sürtünme)] · düğüm gerilimi = E = K·ω', 0, 10);
      return L.c;
    },
    setupText: 'DC motorun eşdeğer devresi: **V = 5 V**, **R_a = 2,5 Ω**, atalet **C = 0,47 F**, sürtünme **R_B = 47,5 Ω**; K = 0,02 V·s/rad. **Şalter açık** (motor duruyor). Yol verme direnci R_yol = 7,5 Ω şimdilik **Baypas** anahtarıyla kısa devre edilmiş. Ampermetre I_a’yı, voltmetre zıt EMK’yı (E) gösteriyor.',
    steps: [
      { kind: 'calc', text: 'Motor dururken (E = 0) şalter kapatılırsa ilk andaki **kalkış akımı** kaç A?', unit: 'A', answer: M_V / M_RA, tol: 0.03, why: 'I = (V − E) / R_a = 5 / 2,5 = 2 A. Akımı yalnız endüvi direnci sınırlar.' },
      { text: '**Şalter**i kapat ve ampermetreyi izle: akım 2 A’den başlayıp düşsün, motor hızlansın (**E ≥ 4,5 V**).', hint: 'Şaltere iki kez tıkla; birkaç saniye bekle.', check: (x) => closed(x, 'Şalter') && vOf(x, 'E (zıt EMK)') >= 4.5, why: `Hız arttıkça E = K·ω büyür ve (V − E) farkı küçülür: akım τ_m ≈ ${fmt(M_TAU, 1)} s zaman sabitiyle üstel olarak azalır.` },
      { kind: 'calc', text: 'Kararlı halde (dω/dt = 0) kondansatör akım çekmez. Endüvi akımı I_a = V / (R_a + R_B) kaç **mA**?', unit: 'mA', answer: M_ISS * 1000, tol: 0.03, why: '5 / (2,5 + 47,5) = 0,1 A. Bu akımın momenti yalnız sürtünmeyi karşılar: kalkış akımının 1/20’si.' },
      { kind: 'measure', text: 'Ampermetredeki kararlı hal akımı kaç **mA**?', unit: 'mA', answer: (x) => Math.abs(iOf(x, 'I_a')) * 1000, tol: 0.04, abs: 2, why: 'Hesapla aynı: ≈ 100 mA. Kaynak ve ampermetre iç dirençleri (0,01 Ω) ihmal edilebilir.' },
      { kind: 'measure', text: 'Zıt EMK **E** kaç V?', unit: 'V', answer: (x) => Math.abs(vOf(x, 'E (zıt EMK)')), tol: 0.02, abs: 0.03, why: `E = V − I_a·R_a = 5 − 0,1 × 2,5 = ${fmt(M_E, 2)} V → ω = E/K = ${fmt(M_E / M_K, 1)} rad/s ≈ ${fmt((M_E / M_K) * 9.549, 0)} dev/dk. Mekanik güç E·I_a ≈ ${fmt(M_E * M_ISS * 1000, 0)} mW, bakır kaybı I_a²·R_a = 25 mW.` },
      { kind: 'calc', text: 'Kalkış akımını **0,5 A** ile sınırlamak için R_a’ya seri eklenecek yol verme direnci kaç Ω?', unit: 'Ω', answer: M_RSTART, tol: 0.03, why: 'V / (R_a + R_yol) = 0,5 A → R_a + R_yol = 10 Ω → R_yol = 7,5 Ω.' },
      { text: '**Baypas** anahtarını aç: R_yol devreye girsin. Motor çalışırken dirençte bırakılırsa hızın düştüğünü gör (**E < 4,3 V**).', hint: 'Baypas anahtarına iki kez tıkla ve birkaç saniye bekle.', check: (x) => closed(x, 'Şalter') && !closed(x, 'Baypas') && vOf(x, 'E (zıt EMK)') > 3.5 && vOf(x, 'E (zıt EMK)') < 4.3, why: `E = 5 × 47,5 / (10 + 47,5) ≈ ${fmt((M_V * M_RB) / (M_RA + M_RSTART + M_RB), 2)} V: seri direnç hızı düşürür ve boşuna ısınır. Bu yüzden yol verme direnci yalnız kalkışta kullanılır, motor hızlanınca baypas edilir.` },
    ],
    quiz: [
      { q: '24 V, R_a = 0,5 Ω motor 22 V zıt EMK ile dönüyor. Endüvi akımı?', options: ['48 A', '44 A', '4 A', '2 A'], answer: 2, explain: 'I = (24 − 22) / 0,5 = 4 A.' },
      { q: 'Aynı motor dururken doğrudan 24 V’a bağlanırsa ilk andaki akım?', options: ['4 A', '12 A', '48 A', '0 A'], answer: 2, explain: 'E = 0 → 24 / 0,5 = 48 A: çalışma akımının 12 katı.' },
      { q: 'Elektromekanik eşdeğerde rotor ataleti J neye karşılık gelir?', options: ['Seri direnç', 'Paralel kondansatör C = J/K²', 'Seri bobin', 'İdeal trafo'], answer: 1, explain: 'Kondansatör gerilimi E = K·ω: atalet “hız deposu”dur.' },
      { q: 'Dönen motorun mili zorlanıp yavaşlatılırsa endüvi akımı?', options: ['Azalır', 'Artar (E düşer)', 'Değişmez', 'Yön değiştirir'], answer: 1, explain: 'ω ↓ → E ↓ → I = (V − E)/R_a ↑; motor daha çok moment üretir.' },
    ],
    summary: ['E = K·ω, T = K·I_a, V = E + I_a·R_a.', 'Kalkışta E = 0: I = V/R_a (çok büyük); kararlı halde akım yalnız yük + sürtünme momenti kadar.', 'Atalet ↔ C = J/K², viskoz sürtünme ↔ R_B = K²/B; τ_m = (R_a ∥ R_B)·C.', 'Yol verme direnci kalkış akımını sınırlar, hızlanınca devreden çıkarılır.'],
  },

  // ------------------------------------------------------------------ 25.3
  {
    id: 'l25-hizmoment',
    level: 25,
    title: '25.3 DC motor hız–moment karakteristiği ve gerilimle hız kontrolü',
    tagline: 'ω = V/K − (R_a/K²)·T',
    duration: '40 dk',
    parts: ['Ayarlı güç kaynağı', 'Ampermetre', 'R_a (2 Ω)', 'Kondansatör (atalet eşdeğeri)', 'R_yük (mekanik yük eşdeğeri)', 'Voltmetre'],
    goals: ['Sabit uyartımlı DC motorun hız–moment doğrusunu türetmek', 'Boşta hızı, kilitli rotor momentini ve çalışma noktasını hesaplamak', 'Yük artınca hızın neden az düştüğünü (hız regülasyonu) ölçmek', 'Endüvi gerilimiyle hız kontrolünü seri dirençle kontrolle karşılaştırmak'],
    theory: [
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
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: C_V }, -13, 2, 1);
      const am = L.add('ammeter', {}, -7, -4);
      const ra = L.add('resistor', { resistance: C_RA, ratedPower: 10, kind: 'wire' }, -1, -4);
      const c = L.add('electrolytic', { capacitance: 10000, ratedVoltage: 35 }, 4, 2, 1);
      const ry = L.add('resistor', { resistance: 22, ratedPower: 10, kind: 'wire' }, 8, 2, 1);
      const vm = L.add('voltmeter', {}, 12, 2, 1);
      ps.label = 'V';
      am.label = 'I_a';
      ra.label = 'R_a';
      c.label = 'C = J/K²';
      ry.label = 'R_yük';
      vm.label = 'E (zıt EMK)';
      L.wire(L.T(ps, '+'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(ra, 0), 'red');
      L.wire(L.T(ra, 1), L.T(c, '+'), 'yellow');
      L.wire(L.T(c, '−'), L.T(ps, '−'), 'black');
      L.wire(L.T(ry, 0), L.T(c, '+'), 'yellow');
      L.wire(L.T(ry, 1), L.T(ps, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(c, '+'), 'green');
      L.wire(L.T(vm, '−'), L.T(ps, '−'), 'black');
      L.note('K = 0,05 V·s/rad → ω = E / K = 20·E (rad/s) · T = K·I_a', 0, 10);
      return L.c;
    },
    setupText: 'DC motor eşdeğeri: **V = 12 V**, **R_a = 2 Ω**, K = 0,05 V·s/rad. Mekanik yük **R_yük = 22 Ω** ile temsil ediliyor (viskoz yük, b = K²/R_yük). Ampermetre endüvi akımını, voltmetre zıt EMK’yı gösteriyor.',
    steps: [
      { kind: 'calc', text: 'Bu motorun 12 V’taki **boşta hızı** ω₀ kaç rad/s?', unit: 'rad/s', answer: C_V / C_K, tol: 0.02, why: 'ω₀ = V/K = 12 / 0,05 = 240 rad/s (≈ 2292 dev/dk). Yüksüz ve sürtünmesiz motorda I_a = 0, E = V.' },
      { kind: 'measure', text: 'R_yük = 22 Ω ile endüvi akımı I_a kaç A?', unit: 'A', answer: (x) => Math.abs(iOf(x, 'I_a')), tol: 0.03, abs: 0.01, why: 'I_a = V / (R_a + R_yük) = 12 / 24 = 0,5 A.' },
      { kind: 'calc', text: 'Bu akımda motorun ürettiği moment kaç **mN·m**?', unit: 'mN·m', answer: C_K * 0.5 * 1000, tol: 0.04, why: 'T = K·I_a = 0,05 × 0,5 = 0,025 N·m = 25 mN·m (şekildeki A noktası).' },
      { kind: 'measure', text: 'Zıt EMK **E** kaç V? (Hızı ω = E/K ile bul.)', unit: 'V', answer: (x) => Math.abs(vOf(x, 'E (zıt EMK)')), tol: 0.02, abs: 0.05, why: `E = 12 − 0,5 × 2 = 11 V → ω = 220 rad/s. Karakteristikten: ω = 240 − (2 / 0,0025) × 0,025 = ${fmt(cW(12, 25), 0)} rad/s: aynı.` },
      { text: 'Yükü ağırlaştır: **R_yük**’ü küçülterek momenti iki katına çıkar (**I_a ≈ 1 A**).', hint: 'I_a = 12 / (2 + R_yük) = 1 A → R_yük = 10 Ω.', check: (x) => { const i = Math.abs(iOf(x, 'I_a')); return i >= 0.95 && i <= 1.05 && Math.abs(vOf(x, 'E (zıt EMK)')) > 9; }, why: 'Moment 25 → 50 mN·m oldu ama E yalnızca 11 → 10 V düştü: hız 220 → 200 rad/s (B noktası). Moment %100 arttı, hız %9 azaldı: sert karakteristik.' },
      { kind: 'calc', text: 'Bu yükte (I_a = 1 A) hız ω = (V − I_a·R_a) / K kaç rad/s?', unit: 'rad/s', answer: cW(12, 50), tol: 0.02, why: '(12 − 2) / 0,05 = 200 rad/s. Hız regülasyonu (240 − 200)/200 = %20.' },
      { text: 'Gerilimle hız kontrolü: yükü değiştirmeden **besleme gerilimini** ayarla; hız yarıya, **100 rad/s**’ye insin (**E ≈ 5 V**).', hint: 'E = V·R_yük/(R_a + R_yük) = 5 V → V = 6 V.', check: (x) => { const e = Math.abs(vOf(x, 'E (zıt EMK)')); const r = byLabel(x, 'R_yük').props.resistance; return e >= 4.85 && e <= 5.15 && Math.abs(r - 10) <= 0.6 && Math.abs(byLabel(x, 'R_a').props.resistance - C_RA) < 0.01; }, why: 'Gerilim yarıya inince doğru paralel kayar (C noktası): viskoz yükte hız da akım da yarıya iner (I_a = 0,5 A). Aynı hız R_a’ya seri 12 Ω ekleyerek de elde edilirdi; ama o direnç I_a²·R = 3 W’ı sürekli ısıya çevirirdi (mile giden güç yalnız 2,5 W).' },
    ],
    quiz: [
      { q: 'V = 24 V, K = 0,1 V·s/rad, R_a = 1 Ω. Kilitli rotor momenti?', options: ['0,24 N·m', '2,4 N·m', '24 N·m', '240 N·m'], answer: 1, explain: 'T_k = K·V/R_a = 0,1 × 24 / 1 = 2,4 N·m.' },
      { q: 'Endüvi gerilimi yarıya indirilirse hız–moment doğrusu?', options: ['Eğimi iki katına çıkar', 'Aynı eğimle aşağı paralel kayar', 'Değişmez', 'Yatay olur'], answer: 1, explain: 'ω₀ = V/K yarıya iner, eğim −R_a/K² aynı kalır.' },
      { q: 'Endüviye seri direnç eklemek karakteristiği nasıl değiştirir?', options: ['Boşta hızı düşürür', 'Boşta hız aynı kalır, eğim artar', 'Kilitli rotor momentini artırır', 'Hiç etkilemez'], answer: 1, explain: 'Eğim −(R_a + R_seri)/K²: hız yüke daha bağımlı olur.' },
      { q: 'Motorun en büyük mekanik gücü (E·I_a) hangi hızda üretilir?', options: ['Boşta hızda', 'Boşta hızın yarısında', 'Dururken', 'Hızdan bağımsız'], answer: 1, explain: 'P = T·ω, doğrusal karakteristikte ω = ω₀/2’de en büyüktür (E = V/2; verim %50).' },
    ],
    summary: ['ω = V/K − (R_a/K²)·T: boşta hız V/K, kilitli rotor momenti K·V/R_a.', 'Çalışma noktası motor ve yük karakteristiklerinin kesişimidir.', 'Gerilim kontrolü doğruyu paralel kaydırır; seri direnç eğimi artırır ve ısı üretir.', 'Küçük R_a → sert karakteristik: yük değişse de hız az değişir.'],
  },

  // ------------------------------------------------------------------ 25.4
  {
    id: 'l25-pwm',
    level: 25,
    title: '25.4 PWM ve H-köprü ile DC motor sürme',
    tagline: 'Ortalama gerilim = D·V, yön = köprünün çaprazı',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N H-köprü', 'DC motor (R_a = 20 Ω)', 'Güç kaynağı (12 V)', 'Ampermetre', 'Multimetre'],
    goals: ['Kıyıcı (PWM) ile endüvi ortalama geriliminin V_ort = D·V_on olduğunu göstermek', 'Köprü anahtarlarının iletim düşümünü hesaba katmak', 'H-köprünün dört bölgeli çalışmasını (yön + frenleme) açıklamak', 'Ortalama ve etkin değer farkını güç hesabında kullanmak'],
    theory: [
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
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: HB_CODE }, -10, 2);
      const d = L.add('l298n', {}, 6, -6);
      const ps = L.add('dcsupply', { voltage: 12 }, 17, 0, 1);
      const m = L.add('motor', { resistance: H_RM, ratedPower: 10 }, 6, -15);
      const am = L.add('ammeter', {}, -1, -15);
      const mm = L.add('multimeter', { mode: 'vdc' }, 14, -15);
      m.label = 'M';
      am.label = 'I_ort';
      mm.label = 'V_ort';
      L.wire(L.T(ps, '+'), L.T(d, '12V'), 'red');
      L.wire(L.T(ps, '−'), L.T(d, 'GND'), 'black');
      L.wire(L.T(uno, 'GND'), L.T(d, 'GND'), 'black');
      L.wire(L.T(uno, '5'), L.T(d, 'ENA'), 'white');
      L.wire(L.T(uno, '7'), L.T(d, 'IN1'), 'yellow');
      L.wire(L.T(uno, '8'), L.T(d, 'IN2'), 'orange');
      L.wire(L.T(d, 'OUT1'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(m, 0), 'red');
      L.wire(L.T(m, 1), L.T(d, 'OUT2'), 'black');
      L.wire(L.T(mm, 0), L.T(m, 0), 'blue');
      L.wire(L.T(mm, 1), L.T(m, 1), 'blue');
      L.note('ENA = pin 5 (PWM) · IN1 = 7 · IN2 = 8 · V_ort: motor uçlarındaki ortalama gerilim', 2, 9);
      return L.c;
    },
    setupText: 'Arduino, **L298N** H-köprüsünün A kanalını sürüyor: ENA = pin 5 (PWM), IN1 = 7, IN2 = 8. Köprü 12 V’tan besleniyor; çıkışında R_a = 20 Ω’luk DC motor var. Multimetre motor uçlarındaki **ortalama** gerilimi, ampermetre ortalama akımı gösteriyor. Kodda `hiz = 128`, `ileri = true`.',
    steps: [
      { kind: 'calc', text: '`analogWrite(ENA, 128)` için doluluk oranı D yüzde kaç?', unit: '%', answer: H_D0 * 100, tol: 0.02, why: '128 / 255 ≈ %50,2.' },
      { kind: 'calc', text: 'İletim aralığında motor uçlarındaki gerilim V_on kaç V? (V_dc = 12 V, R_a = 20 Ω, anahtar başına R_on = 1,6 Ω)', unit: 'V', answer: H_VON, tol: 0.02, why: `Akım yolu: üst anahtar → motor → alt anahtar. V_on = 12 × 20 / (20 + 3,2) ≈ ${fmt(H_VON, 2)} V; ≈ ${fmt(12 - H_VON, 2)} V köprüde kalır.` },
      { kind: 'measure', text: 'Multimetrenin gösterdiği ortalama motor gerilimi kaç V?', unit: 'V', answer: (x) => Math.abs(rd(x, 'V_ort')), tol: 0.03, abs: 0.05, why: `V_ort = D·V_on = 0,502 × ${fmt(H_VON, 2)} ≈ ${fmt(H_D0 * H_VON, 2)} V: el hesabıyla aynı.` },
      { text: '**Kod görevi:** `hiz` değerini değiştir; ortalama motor gerilimi **7,75 V** (±0,15 V) olsun.', hint: 'D = 7,75 / 10,34 ≈ 0,75 → hiz ≈ 0,75 × 255 ≈ 191.', code: true, solution: HB_SOL1, check: (x) => { const v = rd(x, 'V_ort'); return v >= 7.6 && v <= 7.9 && noError(x); }, why: 'V_ort doluluk oranıyla doğrusal değişir: istenen gerilim / V_on = D. Hız da (yüksüz motorda) aynı oranda değişirdi.' },
      { kind: 'measure', text: 'Bu durumda ampermetredeki ortalama akım kaç **mA**?', unit: 'mA', answer: (x) => Math.abs(iOf(x, 'I_ort')) * 1000, tol: 0.03, abs: 3, why: `I_ort = V_ort / R_a ≈ ${fmt((H_D1 * H_VON) / H_RM * 1000, 0)} mA. Rotor kilitli (E = 0) olduğu için bu, o gerilimdeki kalkış akımıdır.` },
      { kind: 'calc', text: 'D = 0,75’te motorda harcanan ortalama güç kaç W? (İletimde V_on² / R_a, kesimde 0.)', unit: 'W', answer: (H_D1 * H_VON * H_VON) / H_RM, tol: 0.04, why: `P = D·V_on²/R_a = 0,749 × ${fmt(H_VON, 2)}² / 20 ≈ ${fmt((H_D1 * H_VON * H_VON) / H_RM, 2)} W. V_ort²/R_a = ${fmt((H_D1 * H_VON) ** 2 / H_RM, 2)} W yanlış olurdu: güç ortalama değerle değil etkin değerle hesaplanır.` },
      { text: '**Kod görevi:** hızı değiştirmeden **yönü çevir** (III. bölge): motor gerilimi ve akımı negatif olsun.', hint: '`bool ileri = false;` → IN1 = LOW, IN2 = HIGH.', code: true, solution: HB_SOL2, check: (x) => { const v = rd(x, 'V_ort'); return v <= -7.6 && v >= -7.9 && iOf(x, 'I_ort') < -0.3 && noError(x); }, why: 'Öbür çapraz iletime geçti: OUT2 artık 12 V tarafında, OUT1 toprak tarafında. Büyüklük aynı, işaret ters.' },
    ],
    quiz: [
      { q: '24 V’luk ideal kıyıcıda D = 0,3 ise ortalama çıkış gerilimi?', options: ['7,2 V', '16,8 V', '24 V', '13,1 V'], answer: 0, explain: 'V_ort = D·V = 0,3 × 24 = 7,2 V.' },
      { q: 'PWM ile hız kontrolü neden seri dirençle kontrolden verimlidir?', options: ['Akım hiç akmaz', 'Anahtar ya tam iletimde ya tam kesimde: üzerinde çok az güç harcanır', 'Gerilimi yükseltir', 'Motor direncini düşürür'], answer: 1, explain: 'İdeal anahtarda iletimde V ≈ 0, kesimde I = 0 → P ≈ 0.' },
      { q: 'H-köprüde gerilim pozitif, akım negatifse makine hangi çalışmadadır?', options: ['İleri motor', 'İleri frenleme (generatör)', 'Geri motor', 'Duruyor'], answer: 1, explain: 'II. bölge: güç (V·I < 0) makineden kaynağa akar.' },
      { q: 'PWM frekansını artırmak (L_a sabit) akım dalgalılığını nasıl etkiler?', options: ['Artırır', 'Azaltır', 'Etkilemez', 'Sıfırlar'], answer: 1, explain: 'ΔI ∝ 1/(L_a·f).' },
    ],
    summary: ['Kıyıcı: V_ort = D·V_on; motor ortalamayı görür, anahtar kayıpsız çalışır.', 'Köprü düşümü: V_on = V_dc·R_a/(R_a + 2R_on).', 'H-köprü dört bölgede çalışır: iki yönde motor ve frenleme.', 'Omik yükte güç D·V_on²/R (etkin değer), ortalama gerilimin karesi değil.'],
  },

  // ------------------------------------------------------------------ 25.5
  {
    id: 'l25-bldc',
    level: 25,
    title: '25.5 Fırçasız DC motor ve ESC: elektronik komütasyon',
    tagline: 'Aynı denklem: V_m = E + I·R_m, E = n / KV',
    duration: '40 dk',
    parts: ['Arduino Uno', 'Gaz potu', 'ESC (30 A)', 'Fırçasız motor 2207 2450KV + 5" pervane', '4S LiPo'],
    goals: ['Fırçasız motorun, komütasyonu elektronik yapılan bir DC makine olduğunu görmek', 'KV sabitinden zıt EMK’yı ve eşdeğer devreden motor akımını hesaplamak', 'ESC’nin giriş–çıkış güç dengesini (I_pil ≈ D·I_m) doğrulamak', 'Senkron hız ve kayma kavramlarıyla AC makinelere köprü kurmak'],
    theory: [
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
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: ESC_CODE }, -8, 0);
      const bat = L.add('lipo4s', { voltage: 16.0 }, 16, 12);
      const esc = L.add('esc', {}, 14, -2);
      const mot = L.add('bldc', { motor: 'm2207a', prop: 'p5' }, 28, -4);
      const pot = L.add('potentiometer', { position: 0 }, -8, 12);
      pot.label = 'Gaz';
      L.wire(L.T(bat, '+'), L.T(esc, 'B+'), 'red');
      L.wire(L.T(bat, '−'), L.T(esc, 'B−'), 'black');
      L.wire(L.T(uno, '9'), L.T(esc, 'SİN'), 'white');
      L.wire(L.T(uno, 'GND'), L.T(esc, 'GND'), 'black');
      for (const ph of ['A', 'B', 'C']) L.wire(L.T(esc, ph), L.T(mot, ph), 'black');
      L.wire(L.T(uno, '5V'), L.T(pot, 2), 'red');
      L.wire(L.T(uno, 'GND'), L.T(pot, 0), 'black');
      L.wire(L.T(uno, 'A0'), L.T(pot, 1), 'orange');
      L.note('Gaz potu → A0 → 1000–2000 µs darbe → ESC → BLDC · değerler ESC ve motor kartlarında', 8, -12);
      return L.c;
    },
    setupText: '4S LiPo (16 V) → **ESC** → **2207 2450KV** fırçasız motor + 5″ pervane. Arduino, **Gaz** potunu okuyup ESC’ye 1000–2000 µs darbe gönderiyor. Pot %0’da: ESC açılışta silahlanır, motor durur. Devir ve motor akımı motor kartında, gaz ve pil akımı ESC kartında görünür.',
    steps: [
      { text: 'Simülasyon çalışırken ESC’nin silahlanmasını bekle (~2 s), sonra **Gaz** potunu yaklaşık **%50**’ye getir (ESC kartında gaz 0,45–0,55).', hint: 'Potu seç → Konum → 50.', check: (x) => half(x) && (bldcR(x)?.rpm ?? 0) > 10000, why: 'ESC yaklaşık D ≈ 0,49 doluluk oranıyla kıyar: motor pil geriliminin yarısına yakın bir ortalama gerilim görür.' },
      { kind: 'measure', text: 'Motorun devri kaç **dev/dk**? (motor kartı)', unit: 'dev/dk', answer: (x) => bldcR(x)?.rpm ?? 0, tol: 0.03, abs: 50, why: 'Boşta olsaydı n ≈ KV·V_m ≈ 2450 × 7,6 ≈ 18 600 dev/dk olurdu; pervane momenti akım çektirir ve I·R_m düşümü devri bunun altına indirir.' },
      { kind: 'calc', text: 'Bu devirde zıt EMK **E = n / KV** kaç V? (KV = 2450)', unit: 'V', answer: (x) => (bldcR(x)?.rpm ?? 0) / B_KV, tol: 0.03, abs: 0.05, why: 'Örn. 16 350 / 2450 ≈ 6,67 V. Fırçalı makinedeki E = K·ω’nın aynısı; yalnızca sabit dev/dk/V olarak verilir.' },
      { kind: 'measure', text: 'Motor akımı **I** kaç A? (motor kartı)', unit: 'A', answer: (x) => Math.abs(bldcR(x)?.I ?? 0), tol: 0.04, abs: 0.2, why: 'Eşdeğer devreden: I = (V_m − E) / R_m ≈ (7,59 − 6,67) / 0,052 ≈ 17,6 A. Bir voltun altındaki fark, miliohmluk sargıda onlarca amper demek: BLDC’nin “sert” karakteristiği.' },
      { kind: 'measure', text: 'ESC’nin **pilden** çektiği akım kaç A? (ESC kartı)', unit: 'A', answer: (x) => Math.abs(escR(x)?.I ?? 0), tol: 0.04, abs: 0.1, why: 'I_pil ≈ D·I ≈ 0,49 × 17,6 ≈ 8,6 A. Kıyıcı gerilimi D ile düşürür, akımı 1/D ile yükseltir: güç korunur (ideal DC trafosu gibi).' },
      { text: 'Yükü artır: aynı gazda **pervaneyi büyüt** (motoru seç → Pervane → 6×3×3). Devir düşsün, akım **19 A**’i geçsin.', hint: 'Motor kartında pervaneyi 6″ yap; gaz %50’de kalsın.', check: (x) => half(x) && first(x, 'bldc').props.prop !== 'p5' && Math.abs(bldcR(x)?.I ?? 0) > 19 && (bldcR(x)?.rpm ?? 0) > 5000, why: 'Daha büyük pervane aynı devirde daha çok moment ister: çalışma noktası hız–moment doğrusunda sağa kayar. Devir yalnız ~%1,5 düşer, akım ~%10 artar: 25.3’teki davranışın aynısı.' },
      { kind: 'calc', text: 'AC makine: **4 kutuplu**, 50 Hz’lik asenkron motor tam yükte **1440 dev/dk** dönüyor. Kayma yüzde kaç?', unit: '%', answer: 4, tol: 0.03, why: 'n_s = 120·50 / 4 = 1500 dev/dk → s = (1500 − 1440) / 1500 = %4. Rotor akımlarının frekansı s·f = 2 Hz.' },
    ],
    quiz: [
      { q: 'BLDC motorda fırça–kolektörün görevini ne yapar?', options: ['Pervane', 'ESC’deki evirici + rotor konum bilgisi', 'Pil', 'Sabit mıknatıslar'], answer: 1, explain: 'Elektronik komütasyon: akım, rotor konumuna göre fazlar arasında anahtarlanır.' },
      { q: '920KV motor 9 000 dev/dk dönerken zıt EMK yaklaşık?', options: ['4,9 V', '9,8 V', '0,1 V', '18 V'], answer: 1, explain: 'E = n/KV = 9000 / 920 ≈ 9,8 V.' },
      { q: '14 kutuplu motor 12 000 dev/dk’da dönüyor. Elektriksel frekans?', options: ['200 Hz', '700 Hz', '1400 Hz', '2800 Hz'], answer: 2, explain: 'f = p·n/120 = 14 × 12 000 / 120 = 1400 Hz.' },
      { q: '6 kutuplu, 50 Hz senkron motorun hızı?', options: ['3000 dev/dk', '1500 dev/dk', '1000 dev/dk', '750 dev/dk'], answer: 2, explain: 'n_s = 120·50 / 6 = 1000 dev/dk; senkron makinede kayma yoktur.' },
    ],
    summary: ['BLDC = komütasyonu ESC’nin yaptığı sabit mıknatıslı makine; DC taraftan V_m = E + I·R_m.', 'E = n/KV, K_t = 60/(2π·KV); küçük R_m → sert hız–moment karakteristiği.', 'ESC kıyıcı gibi çalışır: V_m ≈ D·V_pil, I_pil ≈ D·I.', 'AC makineler: n_s = 120f/p; asenkron motorda kayma s = (n_s − n)/n_s.'],
  },
];
