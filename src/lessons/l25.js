// Seviye 25 — Elektrik Makineleri (üniversite)
// Transformatörün eşdeğer devresi, DC makinede zıt EMK ve kalkış, hız–moment karakteristiği,
// PWM + H-köprü ile sürme, fırçasız DC motor ve ESC.
import { lab, first, rep, byLabel, noError, plot, sketch, sym, ARROW_DEF } from './kit.js';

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

// ---- şekiller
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
      { h: 'İdeal trafodan gerçek trafoya' },
      { p: 'İdeal trafoda V₂ = n·V₁ ve I₁ = n·I₂ (n = N₂/N₁) yazılır; kayıp yoktur ve boşta primerden akım akmaz. Gerçek makinede üç etki eklenir: sargıların **dirençleri** (R_p, R_s), çekirdekte akıyı kurmak için gereken **mıknatıslanma akımı** (L_m üzerinden) ve çekirdekteki histerezis–girdap akımı kayıpları (**demir kaybı**, L_m’ye paralel R_c). Kaçak akı ayrıca seri kaçak reaktanslar (X_p, X_s) olarak gösterilir.' },
      { fig: trafoFig, caption: 'Bu simülatördeki trafo modeli: R_p = 0,5 Ω, R_s = 0,2 Ω, L_m = 2 H ve ideal dönüştürücü. Demir kaybı (R_c) ve kaçak reaktans modellenmez: bunlar yalnız teoride.' },
      { formula: 'I₁ = n·I₂ + I_m        I_m = V₁ / (ω·L_m)   (90° geride)\nV₂ = n·V₁′ − I₂·R_s        R_eş = R_p + R_s / n²   (primere indirgenmiş)', where: 'V₁′: L_m üzerindeki (R_p’den sonraki) gerilim. Sekonder büyüklükleri primere 1/n² ile, primer büyüklükleri sekondere n² ile taşınır.' },
      { h: 'İki klasik deney' },
      { table: { head: ['Deney', 'Koşul', 'Ölçülen', 'Bulunan'], rows: [['Boşta (açık devre)', 'Sekonder açık, anma gerilimi', 'V₁, I₀, P₀', 'Paralel kol: L_m (ve R_c); demir kaybı ≈ P₀'], ['Kısa devre', 'Sekonder kısa, **düşürülmüş** gerilim, anma akımı', 'V_k, I_k, P_k', 'Seri kol: R_eş = P_k / I_k², X_eş; bakır kaybı ≈ P_k']] } },
      { p: `Bu devrede boşta akım I₀ ≈ 12 / (ω·L_m) = 12 / ${fmt(T_W * T_LM, 0)} Ω ≈ **${fmt(T_I0 * 1000, 1)} mA**: yük akımının yanında küçüktür ama sıfır değildir. Kısa devre deneyi küçük gerilimle yapılır; anma geriliminde sekonderi kısa devre etmek sargıları yakar (buradaki kaynağın en küçük kademesi 6 V olduğundan deney yalnız hesapla ele alınır).` },
      { formula: 'Regülasyon = (V₂,boş − V₂,yük) / V₂,yük        η = P₂ / (P₂ + P_cu + P_fe)', where: 'P_cu = I₁²·R_p + I₂²·R_s (yükle değişir), P_fe demir kaybı (gerilime bağlı, yaklaşık sabit). Verim, P_cu = P_fe olduğu yükte en büyüktür.' },
      { box: 'warn', text: 'Trafo DC’yi dönüştürmez: dΦ/dt = 0 olduğunda sekonderde gerilim endüklenmez, primer yalnızca R_p ile sınırlanan büyük bir akım çeker.' },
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
      { kind: 'measure', text: 'Boşta deney: sekonder açıkken primer akımı I₀ (RMS) kaç **mA**? (Okuma oturana kadar birkaç saniye bekle.)', unit: 'mA', answer: (x) => rd(x, 'I₁ (V/1 Ω)') * 1000, tol: 0.06, abs: 1, why: `Yük yokken akan akım mıknatıslanma akımıdır: I₀ ≈ V₁ / (ω·L_m) ≈ ${fmt(T_I0 * 1000, 1)} mA. İlk saniyelerde okuma daha büyüktür: kapama anına bağlı DC bileşen L_m/R ≈ 1 s zaman sabitiyle söner (gerçek trafodaki “inrush” akımının doğrusal hali).` },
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
      { h: 'Makinenin iki denklemi' },
      { p: 'Sabit uyartımlı (ya da sabit mıknatıslı) DC makinede endüvi iletkenleri alan içinde döner ve hızla orantılı bir gerilim endüklenir: **zıt EMK**. Aynı sabit, akımı momente bağlar. Motor çalışmada E, uygulanan gerilime karşı koyar; akımı belirleyen aradaki farktır.' },
      { formula: 'E = K·ω        T = K·I_a        V = E + I_a·R_a  (+ L_a·dI_a/dt)', where: 'K = k·Φ (V·s/rad = N·m/A), ω açısal hız (rad/s), R_a endüvi direnci. Elektriksel güç E·I_a = T·ω: mile aktarılan mekanik güç.' },
      { h: 'Kalkış ve kararlı hal' },
      { p: `Duran motorda ω = 0 → **E = 0**: akımı yalnız R_a sınırlar, I_kalkış = V / R_a. Motor hızlandıkça E büyür, akım düşer; kararlı halde akım yalnızca sürtünme ve yük momentini karşılayacak kadardır. Büyük makinelerde R_a çok küçük olduğundan doğrudan yol verme anma akımının 10–20 katını çeker; bu yüzden **yol verme direnci** (ya da düşük gerilimle yol verme) kullanılır ve motor hızlanınca devreden çıkarılır.` },
      { h: 'Mekanik tarafın elektriksel eşdeğeri' },
      { p: 'Hareket denklemi J·dω/dt = K·I_a − B·ω − T_yük, ω = E/K yazılıp K’ye bölünürse **(J/K²)·dE/dt = I_a − E/(K²/B) − T_yük/K** olur. Bu, uçlarındaki gerilim E olan bir **kondansatör** (C = J/K²) ile ona paralel bir **direncin** (R_B = K²/B) düğüm denklemidir. Yani atalet kondansatör, viskoz sürtünme paralel direnç gibi davranır; kondansatör gerilimi doğrudan zıt EMK’dır.' },
      { fig: motorFig, caption: 'Bu dersteki devre: R_a’dan sonra gelen düğümün gerilimi E = K·ω, R_a’dan geçen akım I_a = T/K. Mekanik zaman sabiti τ_m = (R_a ∥ R_B)·C.' },
      { p: `Seçilen motor: K = 0,02 V·s/rad, R_a = 2,5 Ω, J = C·K² = ${fmt(M_C * M_K * M_K * 1e4, 2)}·10⁻⁴ kg·m² (volanlı), B = K²/R_B. τ_m ≈ ${fmt(M_TAU, 2)} s: kalkışı ampermetrede gözle izleyebilirsin.` },
      { box: 'warn', text: 'Simülatördeki hazır **DC motor** parçası tezgâhta zıt EMK üretmez (yalnız Robot dünyasında tekerlek dönerken üretir); tek başına bir sargı direnci, yani **rotoru kilitli** bir motor gibi davranır. Bu yüzden bu derste makine, eşdeğer devresiyle kurulmuştur. Endüvi endüktansı L_a ihmal edilmiştir.' },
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
      { h: 'Karakteristiğin türetilmesi' },
      { p: 'V = E + I_a·R_a denkleminde E = K·ω ve I_a = T/K yazılırsa hız, momentin doğrusal bir fonksiyonu olur. Doğru, düşey ekseni **boşta hızda** (ω₀ = V/K), yatay ekseni **kilitli rotor momentinde** (T_k = K·V/R_a) keser.' },
      { formula: 'ω = V / K − (R_a / K²) · T', where: 'Eğim −R_a/K²: endüvi direnci küçükse doğru yataya yakındır, yani yük değişse de hız az değişir (şönt/sabit mıknatıslı motorun “sert” karakteristiği).' },
      { fig: plot({ series: [{ fn: (T) => cW(12, T), label: 'V = 12 V' }, { fn: (T) => cW(6, T), label: 'V = 6 V' }, { fn: (T) => 8.8 * T, label: 'yük: R_y = 22 Ω', dash: true }, { fn: (T) => 4 * T, label: 'yük: R_y = 10 Ω', dash: true }], x0: 0, x1: 100, y0: 0, y1: 260, xlabel: 'Moment T (mN·m)', ylabel: 'ω (rad/s)', marks: [{ x: 25, y: 220, label: 'A' }, { x: 50, y: 200, label: 'B' }, { x: 25, y: 100, label: 'C' }] }), caption: 'Motor doğruları (K = 0,05, R_a = 2 Ω) ve viskoz yük doğruları. Çalışma noktası kesişimdir: A (12 V, hafif yük), B (12 V, ağır yük), C (6 V, ağır yük).' },
      { h: 'Yük ve çalışma noktası' },
      { p: 'Fan, pompa gibi yüklerin momenti hızla artar. En basit model viskoz yüktür: T_yük = b·ω. 25.2’deki eşdeğerde bu, E düğümüne paralel **R_y = K²/b** direncidir: küçük direnç = ağır yük. Kararlı halde motor momenti yük momentine eşittir; çalışma noktası iki doğrunun kesişimidir.' },
      { h: 'Hız kontrol yöntemleri' },
      { table: { head: ['Yöntem', 'Karakteristiğe etkisi', 'Değerlendirme'], rows: [['Endüvi gerilimi V', 'Doğru **paralel kayar** (ω₀ ∝ V, eğim aynı)', 'Verimli, geniş aralık; PWM/kıyıcı ya da kontrollü doğrultucu gerekir'], ['Endüviye seri direnç', 'ω₀ aynı, **eğim artar** (karakteristik yumuşar)', 'Basit ama direnç ısınır, hız yüke çok bağlı olur'], ['Alan zayıflatma (K ↓)', 'ω₀ artar, moment/akım düşer', 'Anma hızının üstü için; bu modelde K sabittir (yalnız teoride)']] } },
      { formula: 'Hız regülasyonu = (ω₀ − ω_yük) / ω_yük        η ≈ E / V  (yalnız bakır kaybı varken)', where: 'E·I_a mekanik güç, I_a²·R_a kayıptır; V·I_a = E·I_a + I_a²·R_a.' },
      { box: 'tip', text: 'Bu derste hız doğrudan ölçülmez: voltmetredeki E’yi K = 0,05 V·s/rad’a böl (ω = 20·E). Moment de akımdan gelir: T = 0,05·I_a (1 A ↔ 50 mN·m).' },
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
      { h: 'Kıyıcı: 25.3’teki gerilim kontrolünün pratik yolu' },
      { p: 'Ayarlı gerilim kaynağı yerine sabit V_dc hızla açılıp kapatılır. Anahtarlama periyodu T, iletim süresi t_on ise **doluluk oranı D = t_on/T** olur. Endüvi endüktansı ve rotor ataleti alçak geçiren filtre gibi davranır: motor, dalganın **ortalamasını** “görür”. Anahtar ya tam iletimde ya tam kesimde olduğundan (ideal olarak) güç harcamaz: seri dirençle kontrolün tersine verimlidir.' },
      { formula: 'V_ort = D · V_on        V_on = V_dc · R_a / (R_a + 2·R_on)        ω ≈ (V_ort − I_a·R_a) / K', where: 'R_on: iletimdeki her anahtarın direnci (L298N modelinde 1,6 Ω; akım yolunda bir üst, bir alt anahtar vardır). Arduino’da D = analogWrite değeri / 255.' },
      { fig: plot({ series: [{ pts: pwmPts(0.5), label: 'v_motor (D = 0,5)' }], x0: 0, x1: 3, y0: 0, y1: 12, xlabel: 't / T', ylabel: 'V', hlines: [{ y: H_VON * 0.5, label: 'V_ort = D·V_on' }], ticksX: [0, 1, 2, 3] }), caption: `Motor uçlarındaki kıyılmış gerilim: iletimde V_on ≈ ${fmt(H_VON, 2)} V (12 V’tan köprü düşümü çıkmış), ortalaması D ile orantılı.` },
      { h: 'H-köprü ve dört bölge' },
      { table: { head: ['Bölge', 'V_motor', 'I_a', 'Çalışma'], rows: [['I', '+', '+', 'İleri motor'], ['II', '+', '−', 'İleri frenleme (generatör: enerji kaynağa döner)'], ['III', '−', '−', 'Geri motor'], ['IV', '−', '+', 'Geri frenleme']] } },
      { p: 'Tek anahtarlı kıyıcı yalnız I. bölgede çalışır. Dört anahtarlı **H-köprü** gerilimin de akımın da işaretini değiştirebilir: IN1/IN2 hangi çaprazın iletimde olduğunu (yönü), ENA’daki PWM ortalama gerilimi belirler. Kesim aralığında endüktif akım serbest geçiş diyotlarından döner.' },
      { formula: 'P_motor = D · V_on² / R_a  ≠  V_ort² / R_a', where: 'Omik yükte güç etkin değerle hesaplanır: V_rms = √D · V_on. Gerçek motorda L_a akımı düzleştirir; dalgalılık ΔI ≈ V_dc·D·(1 − D) / (L_a·f) olduğundan PWM frekansı yüksek seçilir.' },
      { box: 'warn', text: 'Simülatördeki DC motor parçası tezgâhta **zıt EMK üretmez ve endüktansı yoktur**: rotoru kilitli motor (R_a = 20 Ω’luk omik yük) gibi davranır. Bu yüzden burada ölçülen akım kalkış akımıdır (I = V_ort/R_a); dönen motorda akım (V_ort − E)/R_a’ya düşerdi. Akım dalgalılığı ve frenlemede enerji geri kazanımı da simülasyonda görülmez.' },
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
      { h: 'Fırça yerine evirici' },
      { p: 'Fırçalı makinede kolektör–fırça düzeni, rotor döndükçe endüvi akımını mekanik olarak yön değiştirir. Fırçasız DC (BLDC) motorda mıknatıslar rotorda, üç fazlı sargı statordadır; akımın hangi fazdan akacağına rotor konumuna göre (Hall sensörü ya da zıt EMK sıfır geçişi) **ESC** içindeki üç fazlı evirici karar verir. Her elektriksel periyotta altı adım vardır; her adımda iki faz iletimde, biri boştadır.' },
      { table: { head: ['Adım (60° el.)', '1', '2', '3', '4', '5', '6'], rows: [['Akım yolu', 'A→B', 'A→C', 'B→C', 'B→A', 'C→A', 'C→B'], ['Boştaki faz (EMK algılama)', 'C', 'B', 'A', 'C', 'B', 'A']] } },
      { fig: escFig, caption: 'ESC, DC barayı gaz komutuyla (D) kıyar ve altı adımlı sırayla fazlara dağıtır. DC taraftan bakınca motor yine “E + I·R” gibi görünür.' },
      { formula: 'E = n / KV        V_m = E + I·R_m        K_t = 60 / (2π·KV)  [N·m/A]\nV_m ≈ D·V_pil        I_pil ≈ D·I        f_el = p·n / 120', where: 'n dev/dk, KV dev/dk/V (1/K’nin dev/dk cinsinden hali), R_m faz–faz sargı direnci, p kutup sayısı (2207 motorlar tipik olarak 14 kutuplu). ESC ideal bir kıyıcı gibi güç dengesini korur: V_pil·I_pil ≈ V_m·I.' },
      { p: `Bu derste: **2207 2450KV**, R_m = 52 mΩ, boşta akım I₀ = 1,3 A; yük 5″ pervane (moment ∝ n²). Simülatör modelinde V_m = 0,985·D·V_pil alınır (ESC anahtar düşümü) ve çalışma noktası motor momenti ile pervane momentinin dengesinden çözülür. Altı adımlı faz dalga biçimleri modellenmez: fazlar ESC’ye ait kabul edilir, osiloskopla görülmez.` },
      { h: 'AC makinelere köprü: senkron hız ve kayma' },
      { formula: 'n_s = 120·f / p        s = (n_s − n) / n_s', where: 'Senkron makinede (ve BLDC’de) rotor döner alanla aynı hızda döner: n = n_s. Asenkron (endüksiyon) motorda rotor biraz geride kalır; kayma s tam yükte tipik olarak %2–5’tir ve rotor akımlarının frekansı s·f olur.' },
      { box: 'tip', text: 'Asenkron ve senkron makineler ile adım motorunun moment üretimi bu simülatörde modellenmez; bu seviyede yalnız formül düzeyinde ele alınır. Adım motorunda adım açısı 360° / (tur başına adım), hız ise n = 60·f_adım / (tur başına adım) ile bulunur.' },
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
