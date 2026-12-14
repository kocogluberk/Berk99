// Soru Bankası — Seviye 6: Dijital elektronik ve mikrodenetleyiciler
// Tüm sayılar aşağıdaki sabitlerden hesaplanır; metin ile cevap çelişmesin diye elle sayı yazılmaz.
import { plot } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
const VCC = 5;
const ADC_MAX = 1023;
const LN2 = Math.LN2;
const ledMa = (v, vf, r) => ((v - vf) / r) * 1000;
const mapInt = (x, a, b, c, d) => Math.trunc(((x - a) * (d - c)) / (b - a)) + c; // Arduino map(): önce bölme kesilir, sonra c eklenir
const toAdc = (v, ref = VCC, max = ADC_MAX) => (v / ref) * max;

// ---------------------------------------------------------------- 6.1 kapılar
const V_IH = 0.7 * VCC;
const V_IL = 0.3 * VCC;
const LV = [4.2, 2.4, 0.8];
const lvl = (v) => (v >= V_IH ? '1' : v <= V_IL ? '0' : 'belirsiz');
const ROWS4 = 2 ** 4;
const R_PD = 10000;
const I_PD = (VCC / R_PD) * 1000; // mA
const P_PD = VCC * I_PD; // mW
const HC_ROUT = 40;
const R_LED1 = 330;
const VF_G = 2.2;
const I_LED1 = ledMa(VCC, VF_G, R_LED1 + HC_ROUT);
const ABC = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => [(n >> 2) & 1, (n >> 1) & 1, n & 1]);
const Y_FN = ([a, b, c]) => (a & b) | c;
const Y_ONES = ABC.filter(Y_FN).length;

// ---------------------------------------------------------------- 6.2 flip-flop
const XTAL = 32768;
const XTAL_N = 15;
const XTAL_OUT = XTAL / 2 ** XTAL_N;
const CPU_F = 16e6;
const DIV_N = Math.ceil(Math.log2(CPU_F / 1000));
const DIV_OUT = CPU_F / 2 ** DIV_N;
const FF_EDGES = [2, 4, 6, 8];
const FF_D = [[0, 0], [1, 1], [3.5, 0], [5.5, 1], [5.8, 0], [7.2, 1]];
const dAt = (t) => FF_D.filter(([t0]) => t0 <= t).at(-1)[1];
const FF_Q = FF_EDGES.map(dAt);
const VF_R = 1.9;
const I_LED2 = ledMa(VCC, VF_R, R_LED1 + HC_ROUT);
const V_Q2 = VCC - (I_LED2 / 1000) * HC_ROUT;
const CNT_PULSES = 11;
const CNT_VAL = CNT_PULSES % 8;
const bin3 = (n) => n.toString(2).padStart(3, '0');

// ---------------------------------------------------------------- 6.3 sayıcı
const S_R1 = 1000;
const S_R2 = 22000;
const S_C = 10e-6;
const S_TH = LN2 * (S_R1 + S_R2) * S_C;
const S_TL = LN2 * S_R2 * S_C;
const S_F = 1 / (S_TH + S_TL);
const f555 = (r1, r2, c) => 1.44 / ((r1 + 2 * r2) * c);
const S_DUTY = (S_TH / (S_TH + S_TL)) * 100;
const S_C2 = 4.7e-6;
const S_F2 = f555(S_R1, S_R2, S_C2);
const D_F = 2;
const D_SUM = 1.44 / (D_F * S_C);
const D_R2 = (D_SUM - S_R1) / 2;
const D_R2STD = 33000;
const D_FSTD = f555(S_R1, D_R2STD, S_C);
const TOUR5 = 5 / S_F2;

// ---------------------------------------------------------------- 6.4 blink
const BL_ON = 150;
const BL_OFF = 350;
const BL_T = BL_ON + BL_OFF;
const R_UNO = 220;
const I_BL = ledMa(VCC, VF_R, R_UNO);
const VF_B = 3.0;
const B_I = 10;
const B_R = ((VCC - VF_B) / B_I) * 1000;
const B_ISTD = ledMa(VCC, VF_B, 220);
const SOS_ON = 3 * 200 + 600;
const SOS_T = 3 * (200 + 200) + 600 + 1000;
const SOS_D = (SOS_ON / SOS_T) * 100;

// ---------------------------------------------------------------- 6.5 buton
const PU = 35000;
const I_PU = (VCC / PU) * 1000;
const READS = [1, 0, 0, 1, 1, 1, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1];
const R_LOWS = READS.filter((r) => r === 0).length;
const R_EDGE_IDX = READS.map((r, i) => (i > 0 && r === 0 && READS[i - 1] === 1 ? i + 1 : 0)).filter(Boolean);
const HOLD_S = 0.8;
const LOOP_MS = 5;
const HOLD_N = (HOLD_S * 1000) / LOOP_MS;
const I_PD10 = (VCC / 10000) * 1000;
const I_PD100 = (VCC / 100) * 1000;
const P_PD100 = VCC ** 2 / 100;

// ---------------------------------------------------------------- 6.6 ADC
const LSB_MV = (VCC * 1000) / ADC_MAX;
const A1_V = 4;
const A1_N = toAdc(A1_V);
const A2_N = 614;
const A2_V = (A2_N * VCC) / ADC_MAX;
const A3_N = 700;
const A3_M = mapInt(A3_N, 0, ADC_MAX, 0, 255);
const ESP_LSB = 3300 / 4095;
const POT = 60;
const POT_V = (VCC * POT) / 100;
const POT_N = Math.round(toAdc(POT_V));
const POT_PWM = mapInt(POT_N, 0, ADC_MAX, 0, 255);
const INT_BUG = Math.trunc((A3_N * 5) / 1023);
const BAT_R1 = 15000;
const BAT_R2 = 10000;
const BAT_K = BAT_R2 / (BAT_R1 + BAT_R2);
const BAT_V = 12;
const BAT_PIN = BAT_V * BAT_K;
const BAT_N = Math.round(toAdc(BAT_PIN));
const BAT_RES = LSB_MV / BAT_K;
const BAT_VMAX = VCC / BAT_K;

// ---------------------------------------------------------------- 6.7 PWM
const P1 = 64;
const P1_D = P1 / 255;
const P1_V = P1_D * VCC;
const PWM_F = 490;
const PWM_T = 1000 / PWM_F;
const P2 = 191;
const P2_ON = PWM_T * (P2 / 255);
const P3_V = 2;
const P3_X = Math.round((P3_V / VCC) * 255);
const P4_ION = ledMa(VCC, VF_B, 245);
const P4_IAVG = P4_ION * (P2 / 255);
const M_V = 12;
const M_X = 200;
const M_VAVG = (M_X / 255) * M_V;
const FADE_MS = 256 * 5;
const RC_R = 10000;
const RC_C = 10e-6;
const RC_FC = 1 / (2 * Math.PI * RC_R * RC_C);
const RC_TAU = RC_R * RC_C;
const RC_G = 1 / Math.sqrt(1 + (PWM_F / RC_FC) ** 2);

// ---------------------------------------------------------------- 6.8 seri
const B96 = 9600;
const T_BIT = 1e6 / B96; // µs
const T_CHAR = (10 * 1000) / B96; // ms
const B115 = 115200;
const CPS115 = B115 / 10;
const CMD = 'parlak 200';
const CMD_N = CMD.length + 1;
const CMD_MS = CMD_N * T_CHAR;
const CH = 'B';
const CH_CODE = CH.charCodeAt(0);
const CH_BITS = Array.from({ length: 8 }, (_, i) => (CH_CODE >> i) & 1);
const LOG_LINE = 'T=23.45';
const LOG_N = LOG_LINE.length + 2;
const LOG_USE10 = ((10 * LOG_N) / (B96 / 10)) * 100;
const LOG_USE100 = ((100 * LOG_N) / (B96 / 10)) * 100;

// ---------------------------------------------------------------- 6.9 kesme
const K_PULSE = 5;
const K_POLL = 50;
const K_CHANCE = (K_PULSE / K_POLL) * 100;
const E_TICKS = 24;
const E_RPS = 3;
const E_PER_S = E_TICKS * E_RPS;
const E_GAP = 1000 / E_PER_S;
const E_PER_POLL = 100 / E_GAP;
const E_LVL = 4;
const E_PWM = E_LVL * 25;
const E_D = (E_PWM / 255) * 100;
const FAN_PPR = 2;
const FAN_PULSES = 150;
const FAN_RPS = FAN_PULSES / FAN_PPR;
const FAN_RPM = FAN_RPS * 60;

// ---------------------------------------------------------------- 6.10 sensör
const LM_MV = 10;
const lmN = (t) => toAdc((t * LM_MV) / 1000);
const lmT = (n) => (n * 500) / ADC_MAX;
const L25 = lmN(25);
const L_N = 72;
const L_T = lmT(L_N);
const L_RES = 500 / ADC_MAX;
const INT_REF = 1.1;
const L_RES_INT = (INT_REF * 1000) / ADC_MAX / LM_MV;
const L_TMAX_INT = (INT_REF * 1000) / LM_MV;
const H_ON = 20;
const H_OFF = 22;
const L_INTBUG = Math.trunc((L_N * 5) / 1023) * 100;

// ---------------------------------------------------------------- 6.11 debug
const DG_N = 400;
const DG_PWM = mapInt(DG_N, 0, ADC_MAX, 0, 255);
const DG_V = (DG_N * 5) / ADC_MAX;
const DG_LINES = 128;
const DG_STEPS = Math.ceil(Math.log2(DG_LINES));
const DG_BAD_IN = 200;
const DG_BAD = mapInt(DG_BAD_IN, 0, 255, 0, ADC_MAX);
const DG_GOOD = mapInt(DG_BAD_IN, 0, ADC_MAX, 0, 255);
const DG_DELAY = 20;
const sumSq = (n, incl) => {
  let s = 0;
  for (let i = 1; incl ? i <= n : i < n; i++) s += i * i;
  return s;
};
const SQ5 = sumSq(5, true);
const SQ5X = sumSq(5, false);

// ---------------------------------------------------------------- 6.12 rpi
const PI_V = 3.3;
const I_PI = ledMa(PI_V, VF_R, 220);
const DV_R1 = 1800;
const DV_R2 = 3300;
const DV_OUT = (VCC * DV_R2) / (DV_R1 + DV_R2);
const PI_POLL = 20;
const PI_PULSE = 5;
const PI_CHANCE = (PI_PULSE / PI_POLL) * 100;
const MCP_LSB = (PI_V * 1000) / 1023;
const MCP_N = 512;
const MCP_V = (MCP_N * PI_V) / 1023;

const LOGIC_FIG = plot({
  series: [{ pts: [[0, 0], [1, 0], [1, 5], [3, 5], [3, 0], [4, 0], [4, 5], [6, 5]], label: 'Dijital sinyal' }],
  x0: 0, x1: 6, y0: -0.5, y1: 6, xlabel: 'Zaman', ylabel: 'Gerilim (V)',
  hlines: [{ y: V_IH, label: `V_IH = ${fmt(V_IH, 1)} V` }, { y: V_IL, label: `V_IL = ${fmt(V_IL, 1)} V` }],
  ticksX: [],
});

export default {
  level: 6,
  lessons: [
    // ================================================================ 6.1
    {
      id: 'l6-kapilar',
      intro: [
        { h: 'Analogdan dijitale' },
        { p: `Dijital devreler gerilimin tam değeriyle değil, hangi **aralıkta** olduğuyla ilgilenir. 5 V’luk bir CMOS devresinde yaklaşık ${fmt(V_IH, 1)} V (VCC’nin %70’i) üstü **1 (HIGH)**, ${fmt(V_IL, 1)} V (%30’u) altı **0 (LOW)** sayılır; aradaki bölge belirsizdir. Bu sayede küçük gürültüler sonucu değiştirmez.` },
        { fig: LOGIC_FIG, caption: 'Eşikler arasındaki bant belirsiz bölgedir; iyi bir dijital sinyal bu bölgede durmaz, yalnızca hızla geçer.' },
        { h: 'Temel kapılar' },
        { table: { head: ['A', 'B', 'AND', 'OR', 'NAND', 'NOR', 'XOR'], rows: [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => [a, b, a & b, a | b, 1 - (a & b), 1 - (a | b), a ^ b].map(String)) } },
        { list: ['**AND (VE):** tüm girişler 1 ise 1.', '**OR (VEYA):** en az bir giriş 1 ise 1.', '**NOT (DEĞİL):** girişin tersi.', '**NAND / NOR:** AND / OR’un tersi. NAND **evrensel** kapıdır: NOT, AND, OR ve tüm diğer kapılar yalnızca NAND’lerden kurulabilir.', '**XOR (özel VEYA):** girişler farklı ise 1.'] },
        { formula: 'Satır sayısı = 2ⁿ', where: '**n**: giriş sayısı. 2 giriş → 4, 3 giriş → 8, 4 giriş → 16 satır.' },
        { h: 'Boşta giriş ve çekme dirençleri' },
        { p: 'Hiçbir yere bağlı olmayan bir CMOS girişi **yüzer**: gürültüyle rastgele 0 ya da 1 okunur, hatta belirsiz bölgede kalıp kapının fazla akım çekmesine yol açabilir. Anahtarlı girişlerde **aşağı çekme (pull-down)** direnci (ör. 10 kΩ) anahtar açıkken girişi 0’a; **yukarı çekme (pull-up)** direnci 1’e sabitler.' },
        { p: '**74HC08** içinde 4 adet 2 girişli AND kapısı vardır: pin 14 = VCC, pin 7 = GND. Kullanılmayan kapıların girişleri de GND’ye (ya da VCC’ye) bağlanmalıdır. Kapı çıkışından LED sürülecekse seri direnç şarttır.' },
        { box: 'mistake', text: '**Girişleri boşta bırakmak**, **VCC ve GND bacaklarını bağlamayı unutmak** ve **LED’i kapı çıkışına dirençsiz bağlamak** en sık hatalardır. Dirençsiz LED çıkış gerilimini düşürür; aynı çıkışı okuyan başka bir kapı onu artık HIGH saymayabilir.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Dijital devrelerde “1” ve “0” neden tek bir gerilim değeri değil de birer gerilim **aralığı** olarak tanımlanır? Bunun bir faydasını açıkla.',
          solution: [
            'Gerçek devrelerde gerilim hiçbir zaman tam 5 V ya da tam 0 V değildir: besleme dalgalanır, kablolarda gerilim düşer, gürültü eklenir.',
            `Aralık tanımı (5 V CMOS’ta ≥ ${fmt(V_IH, 1)} V → 1, ≤ ${fmt(V_IL, 1)} V → 0) sayesinde 4,6 V da 5 V da aynı “1”dir. Küçük bozulmalar sonucu değiştirmez: buna **gürültü bağışıklığı** denir.`,
            'Ayrıca her kapı çıkışı sinyali yeniden temiz seviyelere getirir; bu yüzden dijital bilgi uzun zincirlerden bozulmadan geçer.',
          ],
          answer: 'Gerçek gerilimler hep biraz sapar; aralık tanımı gürültüye karşı bağışıklık sağlar.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '4 girişli bir kapının doğruluk tablosunda kaç satır bulunur? 8 girişli bir devre için kaç satır gerekir?',
          given: ['n₁ = 4', 'n₂ = 8'],
          solution: [
            'Her giriş iki değer alabilir (0 ya da 1); n giriş için kombinasyon sayısı 2ⁿ’dir.',
            `4 giriş: 2⁴ = ${ROWS4} satır.`,
            `8 giriş: 2⁸ = ${2 ** 8} satır. Giriş sayısı arttıkça tablo çok hızlı büyür.`,
          ],
          answer: `${ROWS4} satır; 8 giriş için ${2 ** 8} satır`,
          verify: [[ROWS4, 16, 0.001], [2 ** 8, 256, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `5 V ile beslenen bir CMOS kapıda girişe sırayla ${LV.map((v) => fmt(v, 1)).join(' V, ')} V uygulanıyor. Eşikler VCC’nin %70’i ve %30’u ise her giriş nasıl yorumlanır?`,
          given: ['VCC = 5 V', 'V_IH = 0,7 · VCC', 'V_IL = 0,3 · VCC'],
          solution: [
            `V_IH = 0,7 × 5 = ${fmt(V_IH, 1)} V; V_IL = 0,3 × 5 = ${fmt(V_IL, 1)} V.`,
            ...LV.map((v) => `${fmt(v, 1)} V → **${lvl(v)}**${lvl(v) === 'belirsiz' ? ' (iki eşiğin arasında; güvenilmez)' : ''}.`),
          ],
          answer: LV.map((v) => `${fmt(v, 1)} V: ${lvl(v)}`).join('; '),
          verify: [[V_IH, 3.5, 0.001], [V_IL, 1.5, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Bir anahtar girişi 5 V’a bağlıyor; giriş ayrıca ${R_PD / 1000} kΩ’luk aşağı çekme direnciyle GND’ye bağlı. Anahtar kapalıyken dirençten geçen akım ve dirençte harcanan güç nedir? Anahtar açıkken giriş kaç volttur?`,
          given: ['VCC = 5 V', `R = ${R_PD / 1000} kΩ`],
          solution: [
            'Anahtar kapalı: direncin bir ucu 5 V, öteki ucu 0 V. CMOS girişi neredeyse akım çekmez; tüm akım dirençten geçer.',
            `I = 5 / ${R_PD} = ${fmt(I_PD, 1)} mA.`,
            `P = V · I = 5 × ${fmt(I_PD / 1000, 4)} = ${fmt(P_PD, 1)} mW.`,
            'Anahtar açık: dirençte akım yok, gerilim düşümü yok; giriş direnç üzerinden 0 V’a çekilir → mantık 0.',
          ],
          answer: `${fmt(I_PD, 1)} mA, ${fmt(P_PD, 1)} mW; anahtar açıkken 0 V`,
          verify: [[P_PD, 2.5, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `74HC08 çıkışı HIGH (5 V) iken ${R_LED1} Ω üzerinden yeşil LED sürüyor. LED’in iletim gerilimi ${fmt(VF_G, 1)} V, kapı çıkışının iç direnci yaklaşık ${HC_ROUT} Ω. LED akımı nedir?`,
          given: ['V = 5 V', `V_F = ${fmt(VF_G, 1)} V`, `R = ${R_LED1} Ω`, `R_iç ≈ ${HC_ROUT} Ω`],
          solution: [
            `Akımı sınırlayan toplam direnç: ${R_LED1} + ${HC_ROUT} = ${R_LED1 + HC_ROUT} Ω.`,
            `Dirençlerde kalan gerilim: 5 − ${fmt(VF_G, 1)} = ${fmt(VCC - VF_G, 1)} V.`,
            `I = ${fmt(VCC - VF_G, 1)} / ${R_LED1 + HC_ROUT} ≈ ${fmt(I_LED1, 2)} mA. LED için yeterli, entegre için güvenli bir akım.`,
          ],
          answer: `≈ ${fmt(I_LED1, 1)} mA`,
          verify: [[I_LED1, (2.8 / 370) * 1000, 0.001]],
        },
        {
          kind: 'devre',
          diff: 2,
          q: 'Y = (A AND B) OR C fonksiyonunun doğruluk tablosunu çıkar. Kaç satırda Y = 1 olur? Bu fonksiyonu kaç entegre kapıyla kurarsın?',
          solution: [
            '3 giriş → 2³ = 8 satır.',
            ...ABC.map((r) => `A=${r[0]}, B=${r[1]}, C=${r[2]} → A·B = ${r[0] & r[1]}, Y = ${Y_FN(r)}`),
            `Y = 1 olan satır sayısı: ${Y_ONES} (C = 1 olan 4 satır + A = B = 1, C = 0 satırı).`,
            'Kurulum: bir 2 girişli AND (ör. 74HC08’in bir kapısı) ve bir 2 girişli OR (74HC32’nin bir kapısı).',
          ],
          answer: `${Y_ONES} satırda Y = 1; bir AND + bir OR kapısı`,
          verify: [[Y_ONES, 5, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Bir anahtarın bir ucu 5 V’a, öteki ucu doğrudan kapı girişine bağlı; başka bağlantı yok. Anahtar açıkken giriş neden belirsizdir? Bunu nasıl düzeltirsin?',
          solution: [
            'Anahtar açıkken giriş hiçbir yere bağlı değildir (“yüzer”). CMOS girişin direnci çok yüksektir; çevredeki elektrik alanlarından, kablodan, parmaktan gelen küçük yükler bile gerilimi rastgele değiştirir.',
            'Sonuç: kapı bazen 0, bazen 1 okur; belirsiz bölgede kalırsa içindeki transistörler aynı anda yarı iletime girip fazla akım da çekebilir.',
            'Çözüm: girişi bir **aşağı çekme direnciyle** (ör. 10 kΩ) GND’ye bağla. Anahtar açıkken giriş 0 V’a çekilir; kapalıyken anahtar girişi doğrudan 5 V yapar.',
            'Anahtar kapalıyken 5 V ile GND arasında 10 kΩ kalır; akım yalnız 0,5 mA olur, yani kısa devre oluşmaz.',
            'Beklenen ana noktalar: yüksek giriş empedansı, gürültü, pull-down çözümü ve direncin neden kısa devre yaratmadığı.',
          ],
          answer: 'Açık anahtarda giriş yüzer; 10 kΩ gibi bir pull-down ile GND’ye bağlanmalı.',
        },
        {
          kind: 'turetme',
          diff: 3,
          q: 'NAND kapısının evrensel olduğunu göster: yalnızca 2 girişli NAND kapıları kullanarak NOT, AND ve OR kapılarını kur; her birinin doğru çalıştığını doğruluk tablosuyla kanıtla.',
          solution: [
            '**NOT:** NAND’in iki girişini birleştir: Y = NOT(A · A) = NOT A. A = 0 → 1, A = 1 → 0. (1 kapı)',
            '**AND:** NAND’in çıkışını bir NOT’tan (girişleri birleştirilmiş NAND) geçir: Y = NOT(NOT(A · B)) = A · B. (2 kapı)',
            '**OR:** De Morgan: A + B = NOT(NOT A · NOT B). Önce A ve B’yi ayrı NAND-NOT’larla ters çevir, sonra bu iki çıkışı bir NAND’e ver. (3 kapı)',
            'OR tablosu: (0,0) → NOT A = 1, NOT B = 1 → NAND(1,1) = 0 ✓; (0,1) → 1, 0 → 1 ✓; (1,0) → 0, 1 → 1 ✓; (1,1) → 0, 0 → 1 ✓.',
            'Her temel kapı NAND’le kurulabildiğine göre, temel kapılarla yazılabilen her fonksiyon da yalnız NAND’le kurulabilir. Değerlendirme: üç devrenin doğru çizimi ve en az bir tablonun tam doğrulaması.',
          ],
          answer: 'NOT = NAND(A,A); AND = NOT(NAND(A,B)); OR = NAND(NOT A, NOT B).',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Bir merdiven lambası, merdivenin altındaki (A) ve üstündeki (B) iki anahtarla kontrol edilecek: anahtarlardan **herhangi biri** değiştirildiğinde lamba durum değiştirmeli. Doğruluk tablosunu kur, hangi kapının gerektiğini bul ve devreyi (çekme dirençleri ve LED dahil) tarif et.',
          solution: [
            'Başlangıç: A = 0, B = 0 → lamba sönük (0). A değişirse (1,0) → 1; sonra B değişirse (1,1) → 0; A geri dönerse (0,1) → 1.',
            'Tablo: (0,0) → 0, (0,1) → 1, (1,0) → 1, (1,1) → 0. Bu tam olarak **XOR** fonksiyonudur (girişler farklıysa 1).',
            'Devre: her anahtar bir ucuyla 5 V’a, öteki ucuyla XOR girişine (ör. 74HC86) bağlanır; her girişte 10 kΩ aşağı çekme direnci GND’ye. Çıkış → 330 Ω → LED → GND. Entegrenin VCC (14) ve GND (7) bacakları bağlanır, kullanılmayan girişler GND’ye çekilir.',
            'Gerekçe: XOR’da bir girişin değişmesi çıkışı her zaman tersine çevirir; bu yüzden hangi anahtarın en son kullanıldığı önemli değildir. Değerlendirme: doğru tablo, XOR tespiti, çekme dirençleri ve LED direnci.',
          ],
          answer: 'XOR kapısı: Y = A ⊕ B; girişlerde pull-down, çıkışta dirençli LED.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Bir öğrenci AND kapısının çıkışına LED’i **dirençsiz** bağlamış. İki giriş de 1 iken çıkışta 5 V yerine 2,9 V ölçüyor. Aynı çıkışı başka bir 74HC kapısının girişine de vermiş ve o kapı bazen yanlış çalışıyor. Ölçümü yorumla ve çözüm öner.',
          solution: [
            'Dirençsiz LED akımı yalnız çıkışın iç direnci (≈ 40 Ω) sınırlar; büyük akım iç dirençte büyük gerilim düşürür ve çıkış LED’in iletim gerilimine (≈ 2–3 V) “kenetlenir”.',
            `2,9 V, 5 V CMOS için V_IH = ${fmt(V_IH, 1)} V eşiğinin **altında**, belirsiz bölgededir: ikinci kapı bunu güvenilir biçimde 1 okuyamaz.`,
            'Ayrıca çıkış katı ve LED aşırı akımla zorlanır; entegre ısınıp bozulabilir.',
            'Çözüm: LED’e seri 330 Ω gibi bir direnç ekle. Akım birkaç mA’e iner, çıkış 5 V’a yakın kalır, ikinci kapı doğru okur.',
          ],
          answer: `Dirençsiz LED çıkışı ≈ 2,9 V’a çekiyor (< ${fmt(V_IH, 1)} V eşik); seri direnç eklenmeli.`,
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'OR ve XOR kapılarının farkı nedir? Hangi giriş durumunda ikisi farklı sonuç verir?',
          solution: [
            'OR: en az bir giriş 1 ise 1. XOR: girişler **farklı** ise 1.',
            'İki giriş de 1 olduğunda OR 1, XOR 0 verir. Diğer üç satırda (0,0), (0,1), (1,0) ikisi aynıdır.',
          ],
          answer: 'Yalnızca A = B = 1 iken farklıdır: OR = 1, XOR = 0.',
        },
      ],
    },

    // ================================================================ 6.2
    {
      id: 'l6-flipflop',
      intro: [
        { h: 'Belleği olan devre' },
        { p: 'Kapılar **kombinasyonel** devrelerdir: çıkış yalnızca o anki girişlere bağlıdır. **Ardışıl** devrelerin ise belleği vardır: çıkış geçmişe de bağlıdır. En temel bellek elemanı **flip-flop**tur; tek bir biti saklar.' },
        { h: 'D flip-flop' },
        { p: '**D** (veri) girişindeki değer, yalnızca **CLK** (saat) girişinin **yükselen kenarında** (0 → 1 geçişi) **Q** çıkışına kopyalanır. Kenarlar arasında D ne kadar değişirse değişsin Q son yakaladığı değeri korur. **Q̅** her zaman Q’nun tersidir.' },
        { table: { head: ['CLK', 'D', 'Q (sonra)'], rows: [['↑ (yükselen kenar)', '0', '0'], ['↑ (yükselen kenar)', '1', '1'], ['0, 1 ya da ↓', 'x (önemsiz)', 'değişmez']] } },
        { p: '**74HC74** iki D flip-flop içerir. **CLR̅** ve **PRE̅** girişleri **aktif düşük** ve **asenkron**dur: 0 yapılınca saati beklemeden Q’yu zorla 0 (CLR̅) ya da 1 (PRE̅) yapar. Kullanılmıyorsa VCC’ye bağlanmalıdır.' },
        { h: 'Frekans bölücü' },
        { p: 'Q̅ çıkışı D’ye bağlanırsa her yükselen kenarda Q tersine döner (**toggle**). Q’nun bir periyodu iki saat periyodu sürer: frekans yarıya iner, doluluk %50 olur. n katman art arda bağlanırsa:' },
        { formula: 'f_çıkış = f_saat / 2ⁿ', where: '**n**: art arda bağlı bölen (toggle) flip-flop sayısı. Örnek: 32 768 Hz’lik saat kristali 15 katmanla 1 Hz’e iner.' },
        { p: 'Flip-flop’lar bir araya gelince **yazmaç** (register: çok bitlik veri saklar), **sayıcı** ve **kaydırmalı yazmaç** oluşur; işlemcilerin içindeki bellek yapıları da bunlardan kurulur.' },
        { box: 'mistake', text: '**“D’yi değiştirdim, Q neden değişmedi?”** Çünkü saat kenarı gelmedi. **CLR̅ ve PRE̅’yi boşta bırakmak** gerçek entegrede Q’nun habersiz sıfırlanmasına yol açabilir. Mekanik butonla saat vermek de dikkat ister: buton zıplarsa tek basış birkaç kenar üretir.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Kombinasyonel ve ardışıl devre arasındaki farkı açıkla. AND kapısı ve D flip-flop hangi gruptadır?',
          solution: [
            'Kombinasyonel: çıkış yalnızca **o anki** girişlere bağlıdır; aynı girişler her zaman aynı çıkışı verir. AND kapısı bu gruptadır.',
            'Ardışıl: çıkış girişlerle birlikte **önceki duruma** (belleğe) da bağlıdır. D flip-flop bu gruptadır: aynı D değeri için Q, son saat kenarında ne yakalandıysa odur.',
          ],
          answer: 'Kombinasyonel = belleksiz (AND); ardışıl = bellekli (D flip-flop).',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Dijital saatlerde ${XTAL} Hz’lik kuvars kristal kullanılır. Bu frekans art arda ${XTAL_N} adet 2’ye bölen flip-flop’tan geçirilirse çıkış frekansı ne olur?`,
          given: [`f = ${XTAL} Hz`, `n = ${XTAL_N}`],
          solution: [
            'f_çıkış = f / 2ⁿ.',
            `2¹⁵ = ${2 ** XTAL_N}.`,
            `f_çıkış = ${XTAL} / ${2 ** XTAL_N} = ${fmt(XTAL_OUT, 0)} Hz: saniyede bir darbe. Kristalin bu tuhaf frekansta üretilmesinin nedeni budur.`,
          ],
          answer: `${fmt(XTAL_OUT, 0)} Hz`,
          verify: [[XTAL_OUT, 1, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '16 MHz’lik bir saat sinyalini 1 kHz’in altına indirmek için en az kaç adet 2’ye bölen flip-flop gerekir? Çıkış frekansı tam olarak kaç olur?',
          given: ['f = 16 MHz', 'Hedef: f_çıkış < 1 kHz'],
          solution: [
            `Gereken bölme oranı: 16 000 000 / 1000 = 16 000. 2ⁿ ≥ 16 000 olmalı.`,
            `2¹³ = 8192 (yetmez), 2¹⁴ = 16 384 (yeter) → n = ${DIV_N}.`,
            `f_çıkış = 16 000 000 / ${2 ** DIV_N} ≈ ${fmt(DIV_OUT, 1)} Hz.`,
          ],
          answer: `${DIV_N} katman; ≈ ${fmt(DIV_OUT, 1)} Hz`,
          verify: [[DIV_N, 14, 0.001], [DIV_OUT, 976.5625, 0.001]],
        },
        {
          kind: 'devre',
          diff: 2,
          q: `Bir D flip-flop’un saatinde yükselen kenarlar t = ${FF_EDGES.join(', ')} ms anlarında geliyor. D girişi şöyle değişiyor: t = 0’da 0, ${FF_D.slice(1).map(([t, v]) => `t = ${fmt(t, 1)}’de ${v}`).join(', ')}. Başlangıçta Q = 0. Her kenardan sonra Q kaçtır?`,
          hint: 'Yalnızca kenar anındaki D değerine bak; kenarlar arasındaki değişimler görülmez.',
          solution: [
            'Q yalnızca yükselen kenarda, o anki D değerini alır.',
            ...FF_EDGES.map((t, i) => `t = ${t} ms: D = ${dAt(t)} → Q = ${FF_Q[i]}.`),
            't = 5,5 ile 5,8 ms arasındaki kısa 1 darbesi iki kenarın arasına düştüğü için **hiç yakalanmadı**. Flip-flop yalnızca kenar anını “görür”.',
          ],
          answer: `Q dizisi: ${FF_Q.join(', ')}`,
          verify: [[FF_Q.reduce((a, b) => a + b, 0), 2, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: '74HC74’teki CLR̅ ve PRE̅ girişleri ne işe yarar? “Aktif düşük” ve “asenkron” ne demektir? Kullanılmadıklarında nereye bağlanmalıdır, neden?',
          solution: [
            'CLR̅ (clear) Q’yu zorla 0, PRE̅ (preset) zorla 1 yapar. Örneğin devre açılırken flip-flop’u bilinen bir duruma getirmek için kullanılır.',
            '**Aktif düşük:** giriş 0 iken etkindir (adın üstündeki çizgi bunu belirtir). **Asenkron:** saat kenarını beklemeden, hemen etki eder.',
            'Kullanılmıyorlarsa **VCC’ye** (1’e) bağlanmalıdır. Boşta kalırlarsa gürültüyle 0’a düşüp Q’yu habersiz sıfırlayabilir ya da 1 yapabilirler.',
          ],
          answer: 'Zorla sıfırla/kur; 0 iken ve saatten bağımsız etkili; kullanılmıyorsa VCC’ye bağlanır.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `74HC74’ün Q çıkışı (iç direnci ≈ ${HC_ROUT} Ω) ${R_LED1} Ω üzerinden kırmızı LED (V_F = ${fmt(VF_R, 1)} V) sürüyor. LED akımı ve LED yanarken Q bacağındaki gerilim nedir? Bu Q çıkışı başka bir kapıya da verilirse HIGH olarak okunur mu?`,
          given: ['VCC = 5 V', `R = ${R_LED1} Ω`, `R_iç ≈ ${HC_ROUT} Ω`, `V_F = ${fmt(VF_R, 1)} V`],
          solution: [
            `I = (5 − ${fmt(VF_R, 1)}) / (${R_LED1} + ${HC_ROUT}) ≈ ${fmt(I_LED2)} mA.`,
            `İç dirençte düşen gerilim: ${fmt(I_LED2)} mA × ${HC_ROUT} Ω ≈ ${fmt((I_LED2 / 1000) * HC_ROUT, 2)} V.`,
            `Q bacağı: 5 − ${fmt((I_LED2 / 1000) * HC_ROUT, 2)} ≈ ${fmt(V_Q2)} V.`,
            `${fmt(V_Q2)} V > V_IH = ${fmt(V_IH, 1)} V: başka bir kapı bunu güvenle HIGH okur.`,
          ],
          answer: `≈ ${fmt(I_LED2, 1)} mA; Q ≈ ${fmt(V_Q2)} V (HIGH okunur)`,
          verify: [[I_LED2, (3.1 / 370) * 1000, 0.001], [V_Q2, 4.665, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Bir öğrenci D flip-flop deneyinde D anahtarını 1 yapıyor ama LED (Q) yanmıyor; “entegre bozuk” diyor. Sonra butona basınca LED yanıyor, D’yi 0 yapınca LED yine yanık kalıyor. Gözlemleri yorumla.',
          solution: [
            'Entegre sağlamdır; gözlemler tam olarak D flip-flop’un tanımıdır.',
            'D’yi 1 yapmak Q’yu değiştirmez; D yalnızca **aday** değerdir. Karar anı saat girişinin yükselen kenarıdır.',
            'Butona basınca (CLK 0 → 1) o anki D = 1 yakalandı ve Q’ya yazıldı: LED yandı.',
            'D’yi sonra 0 yapmak da Q’yu değiştirmez; yeni bir kenar gelene kadar flip-flop son yakaladığı 1’i **hatırlar**. Bu, bir bitlik bellektir.',
          ],
          answer: 'Arıza yok: Q yalnız saat kenarında güncellenir; aradaki D değişimleri görmezden gelinir (bellek).',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Üç D flip-flop, her biri Q̅ → D bağlı olacak ve yukarı sayacak biçimde art arda bağlanarak 3 bitlik asenkron (dalgalı) sayıcı yapılıyor. Başlangıçta tüm çıkışlar 0. Girişe ${CNT_PULSES} saat darbesi uygulanınca sayıcının ikili değeri ne olur? Saat 8 kHz ise her katmanın çıkış frekansı nedir?`,
          given: ['3 katman, başlangıç 000', `${CNT_PULSES} darbe`, 'f_saat = 8 kHz'],
          solution: [
            '3 bitlik sayıcı 0’dan 7’ye kadar sayar, 8. darbede 000’a döner (mod 8).',
            `${CNT_PULSES} mod 8 = ${CNT_VAL} → ikili **${bin3(CNT_VAL)}**.`,
            'Her katman frekansı yarıya indirir: 1. katman 4 kHz, 2. katman 2 kHz, 3. katman 1 kHz.',
          ],
          answer: `${bin3(CNT_VAL)} (onluk ${CNT_VAL}); 4 kHz, 2 kHz, 1 kHz`,
          verify: [[CNT_VAL, 3, 0.001], [8000 / 2 ** 3, 1000, 0.001]],
        },
        {
          kind: 'turetme',
          diff: 3,
          q: 'Q̅ çıkışı D girişine bağlanmış bir D flip-flop’un çıkış frekansının saat frekansının tam yarısı olduğunu ve çıkışın doluluk oranının %50 olduğunu (saatin doluluğu ne olursa olsun) göster.',
          solution: [
            'Bağlantı nedeniyle her an D = Q̅. Yükselen kenarda Q ← D = Q̅ (eski): yani her kenarda Q **tersine döner**.',
            'Q’nun bir tam periyodu (0 → 1 → 0) için iki ters dönme, yani **iki** yükselen kenar gerekir. İki kenar arası iki saat periyodudur: T_Q = 2 · T_saat → f_Q = f_saat / 2.',
            'Q, bir kenardan sonraki kenara kadar (tam bir saat periyodu) 1, sonraki saat periyodu boyunca 0 kalır. İki süre eşit olduğundan doluluk %50’dir.',
            'Saatin kendi doluluğu önemsizdir, çünkü yalnızca yükselen kenarların zamanları (T_saat aralıkla) etkilidir. Bu yüzden bölücü flip-flop’lar düzensiz doluluklu saatten bile temiz %50 kare dalga üretir.',
          ],
          answer: 'Her kenarda Q terslenir → T_Q = 2T_saat; Q eşit sürelerle 1 ve 0 kalır → %50.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Tek bir butona her basışta bir lamba sırayla yanıp sönsün (bas → yan, bas → sön). Bir D flip-flop ile bu devreyi tasarla. Bağlantıları ve kullanılmayan girişleri belirt; mekanik butonun yaratacağı sorunu ve çözümünü açıkla.',
          solution: [
            'Flip-flop’u bölen (toggle) moda bağla: **Q̅ → D**. Her saat kenarında Q tersine döner.',
            'Buton CLK girişine: buton 5 V ile CLK arasında, CLK’den GND’ye 10 kΩ aşağı çekme direnci. Basınca CLK 0 → 1 (yükselen kenar).',
            'Q → 330 Ω → LED → GND (ya da bir transistör üzerinden lamba). CLR̅ ve PRE̅ → VCC; entegrenin VCC ve GND bacakları bağlı; ikinci flip-flop’un girişleri boşta bırakılmaz.',
            'Sorun: buton **zıplar**; tek basış birkaç milisaniye içinde birkaç kenar üretir. Çift sayıda kenar gelirse lamba değişmemiş görünür.',
            'Çözüm: RC ile yumuşatma (ör. 10 kΩ + 100 nF ve tercihen Schmitt tetiklemeli bir kapı) ya da bir mikrodenetleyiciyle yazılımsal debounce. Değerlendirme: Q̅ → D bağlantısı, pull-down, kullanılmayan girişler ve zıplama.',
          ],
          answer: 'Q̅ → D (toggle), buton + pull-down → CLK, Q → dirençli LED; zıplamaya karşı RC/Schmitt ya da debounce.',
        },
      ],
    },

    // ================================================================ 6.3
    {
      id: 'l6-sayici',
      intro: [
        { h: 'CD4017 onluk sayıcı' },
        { p: '**CD4017** her saat kenarında HIGH olan çıkışı bir sonrakine kaydırır: Q0 → Q1 → … → Q9 → Q0. Her an **yalnızca bir** çıkış HIGH’tır; bu yüzden LED’lere bağlanınca “yürüyen ışık” elde edilir. Önemli girişler: **CLK** (saat), **RST** (1 olunca hemen Q0’a döner), **INH / EN̅** (1 olunca sayma durur). Kullanılmayan RST ve INH GND’ye bağlanır.' },
        { p: '**Sayma aralığını kısaltmak:** bir çıkışı RST’ye bağla. Q_N HIGH olduğu an sayıcı sıfırlanır; o çıkış görünmez. N adım (Q0 … Q_(N−1)) için **Q_N** bağlanır: 5 adım için Q5.' },
        { h: 'Saat üreteci: 555 kararsız (astable) mod' },
        { p: 'Kondansatör R1 + R2 üzerinden 2/3 VCC’ye kadar dolar (çıkış HIGH), yalnızca R2 üzerinden 1/3 VCC’ye kadar boşalır (çıkış LOW). Bu iki eşik arasındaki RC dolma-boşalma süreleri ln 2 ≈ 0,693 çarpanını verir.' },
        { formula: 't_yüksek = 0,693 · (R1 + R2) · C        t_düşük = 0,693 · R2 · C        f = 1,44 / ((R1 + 2·R2) · C)', where: '**R1, R2** (Ω), **C** (F). 1,44 ≈ 1/0,693. Doluluk = t_yüksek / (t_yüksek + t_düşük) her zaman %50’nin üstündedir; R2 ≫ R1 seçilirse %50’ye yaklaşır.' },
        { table: { head: ['Parça', 'Değer', 'Sonuç'], rows: [['R1', '1 kΩ', `t_yüksek ≈ ${fmt(S_TH * 1000, 0)} ms`], ['R2', '22 kΩ', `t_düşük ≈ ${fmt(S_TL * 1000, 0)} ms`], ['C', '10 µF', `f ≈ ${fmt(S_F, 2)} Hz, tam tur ≈ ${fmt(10 / S_F, 1)} s`]] } },
        { h: 'Sistem düşüncesi' },
        { p: 'Saat üreteci (555) + sayıcı (4017) + gösterge (LED’ler) birlikte basit bir dijital sistemdir. Işığın adım hızı 555’in frekansına eşittir; bir tam tur 10 / f saniye sürer. Hız, genellikle R2 yerine bir potansiyometre konarak ayarlanır.' },
        { box: 'mistake', text: '**RST ya da INH’yi boşta bırakmak** sayıcının rastgele sıfırlanmasına ya da durmasına yol açar. **“N adım için Q_(N−1)’i RST’ye bağlarım” sanmak** da yaygındır: RST’ye bağlanan çıkış hiç yanık kalmaz. Ayrıca RST’ye giden çıkışa LED de bağlıysa LED o çıkışın gerilimini düşürüp RST’nin HIGH algılanmasını engelleyebilir.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'CD4017 sayıcısı saat darbeleri geldikçe çıkışlarında ne yapar? Aynı anda kaç çıkış HIGH olur? Q9’dan sonra ne olur?',
          solution: [
            'Her saat kenarında HIGH olan çıkış bir sonrakine geçer: Q0, Q1, Q2 … Q9.',
            'Her an yalnızca **bir** çıkış HIGH’tır (“10’dan 1” çıkış).',
            'Q9’dan sonraki kenarda kendiliğinden Q0’a döner ve sayma yeniden başlar.',
          ],
          answer: 'Tek HIGH çıkışı sırayla kaydırır; aynı anda 1 çıkış; Q9’dan sonra Q0’a döner.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `555 kararsız modda R1 = ${S_R1 / 1000} kΩ, R2 = ${S_R2 / 1000} kΩ, C = ${fmt(S_C * 1e6, 0)} µF. Frekansı hesapla. CD4017’ye bağlı 10 LED’lik barda ışık bir tam turu kaç saniyede atar?`,
          given: [`R1 = ${S_R1} Ω`, `R2 = ${S_R2} Ω`, `C = ${fmt(S_C * 1e6, 0)} µF`],
          solution: [
            `R1 + 2·R2 = ${S_R1 / 1000} + 2 × ${S_R2 / 1000} = ${(S_R1 + 2 * S_R2) / 1000} kΩ.`,
            `f = 1,44 / (${S_R1 + 2 * S_R2} × ${S_C}) ≈ ${fmt(f555(S_R1, S_R2, S_C), 2)} Hz.`,
            `Tam tur: 10 adım / ${fmt(f555(S_R1, S_R2, S_C), 2)} Hz ≈ ${fmt(10 / f555(S_R1, S_R2, S_C), 2)} s.`,
          ],
          answer: `f ≈ ${fmt(f555(S_R1, S_R2, S_C), 1)} Hz; tam tur ≈ ${fmt(10 / f555(S_R1, S_R2, S_C), 1)} s`,
          verify: [[f555(S_R1, S_R2, S_C), S_F, 0.01]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Aynı 555 devresinde (1 kΩ, 22 kΩ, 10 µF) çıkışın HIGH ve LOW kalma sürelerini ve doluluk oranını bul.',
          given: ['R1 = 1 kΩ', 'R2 = 22 kΩ', 'C = 10 µF'],
          solution: [
            `t_yüksek = 0,693 × (1 + 22) kΩ × 10 µF ≈ ${fmt(S_TH * 1000, 1)} ms.`,
            `t_düşük = 0,693 × 22 kΩ × 10 µF ≈ ${fmt(S_TL * 1000, 1)} ms.`,
            `Doluluk = ${fmt(S_TH * 1000, 1)} / (${fmt(S_TH * 1000, 1)} + ${fmt(S_TL * 1000, 1)}) ≈ %${fmt(S_DUTY, 1)}.`,
            'Denetim: doluluk = (R1 + R2) / (R1 + 2·R2) = 23 / 45. R2 ≫ R1 olduğu için %50’ye çok yakın.',
          ],
          answer: `t_yüksek ≈ ${fmt(S_TH * 1000, 0)} ms, t_düşük ≈ ${fmt(S_TL * 1000, 0)} ms, doluluk ≈ %${fmt(S_DUTY, 1)}`,
          verify: [[S_DUTY, (23 / 45) * 100, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Işığı hızlandırmak için 555’in kondansatörü 10 µF’tan ${fmt(S_C2 * 1e6, 1)} µF’a düşürülüyor (dirençler aynı). Yeni frekans ne olur?`,
          given: [`C = ${fmt(S_C2 * 1e6, 1)} µF`, 'R1 = 1 kΩ, R2 = 22 kΩ'],
          solution: [
            `f = 1,44 / (45 000 × ${fmt(S_C2 * 1e6, 1)} × 10⁻⁶) ≈ ${fmt(S_F2, 2)} Hz.`,
            `f ∝ 1/C: frekans 10 / ${fmt(S_C2 * 1e6, 1)} ≈ ${fmt(10 / (S_C2 * 1e6), 2)} kat arttı.`,
          ],
          answer: `≈ ${fmt(S_F2, 1)} Hz`,
          verify: [[S_F2, f555(S_R1, S_R2, S_C) * (10 / 4.7), 0.001]],
        },
        {
          kind: 'devre',
          diff: 2,
          q: 'CD4017 ile (a) yalnızca Q0, Q1, Q2’nin sırayla yandığı 3 adımlık, (b) 6 adımlık bir sayıcı istiyorsun. Hangi çıkışı RST’ye bağlarsın? RST’nin önceki GND bağlantısına ne olmalı?',
          solution: [
            'Bir çıkış RST’ye bağlanınca o çıkış HIGH olduğu anda sayıcı hemen Q0’a döner; o çıkış görünmez.',
            '(a) 3 adım (Q0–Q2) için **Q3** RST’ye bağlanır.',
            '(b) 6 adım (Q0–Q5) için **Q6** RST’ye bağlanır.',
            'RST–GND kablosu **sökülmelidir**; aksi hâlde çıkış ile GND kısa devre olur ve RST hiç HIGH olamaz. Ayrıca RST’ye giden çıkışa LED bağlı kalmamalı.',
          ],
          answer: '(a) Q3 → RST, (b) Q6 → RST; RST–GND bağlantısı sökülür.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Q5 → RST bağlanarak 5 adımlık yapılan sayıcı, C = ${fmt(S_C2 * 1e6, 1)} µF’lı 555 (R1 = 1 kΩ, R2 = 22 kΩ) ile sürülüyor. Bir tam tur kaç saniye sürer? Her LED kaç ms yanık kalır?`,
          given: ['5 adım', `f ≈ ${fmt(S_F2, 2)} Hz`],
          solution: [
            `f = 1,44 / (45 kΩ × ${fmt(S_C2 * 1e6, 1)} µF) ≈ ${fmt(S_F2, 2)} Hz; her adım ≈ ${fmt(1000 / S_F2, 0)} ms.`,
            `Tam tur = 5 / ${fmt(S_F2, 2)} ≈ ${fmt(TOUR5, 2)} s.`,
            `Her LED bir saat periyodu, yani ≈ ${fmt(1000 / S_F2, 0)} ms yanık kalır.`,
          ],
          answer: `≈ ${fmt(TOUR5, 2)} s; her LED ≈ ${fmt(1000 / S_F2, 0)} ms`,
          verify: [[TOUR5, 5 * 45000 * S_C2 / 1.44, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: `Işığın tam olarak saniyede ${D_F} adım atmasını istiyorsun. Elinde C = 10 µF ve R1 = 1 kΩ var. R2 kaç olmalı? E12 serisinden (… 27k, 33k, 39k …) hangi standart değeri seçersin ve gerçek frekans ne olur? Hassas ayar için ne önerirsin?`,
          given: [`f = ${D_F} Hz`, 'C = 10 µF', 'R1 = 1 kΩ'],
          solution: [
            `f = 1,44 / ((R1 + 2·R2) · C) → R1 + 2·R2 = 1,44 / (${D_F} × 10⁻⁵) = ${fmt(D_SUM / 1000, 0)} kΩ.`,
            `R2 = (${fmt(D_SUM / 1000, 0)} − 1) / 2 = ${fmt(D_R2 / 1000, 1)} kΩ.`,
            `En yakın E12: 33 kΩ → f = 1,44 / (67 kΩ × 10 µF) ≈ ${fmt(D_FSTD, 2)} Hz (39 kΩ ile ≈ ${fmt(f555(S_R1, 39000, S_C), 2)} Hz, daha uzak).`,
            'Hassas ayar: R2 yerine 27 kΩ sabit + 20 kΩ trimpot seri koy; trimpotla tam 2 Hz’e getir. Ayrıca elektrolitik kondansatörlerin toleransı (±%20) büyüktür; hesap ne kadar hassas olursa olsun son ayar ölçerek yapılır.',
          ],
          answer: `R2 ≈ ${fmt(D_R2 / 1000, 1)} kΩ; 33 kΩ ile ≈ ${fmt(D_FSTD, 2)} Hz; hassas ayar için trimpot`,
          verify: [[D_R2, 35500, 0.001], [D_FSTD, 1.44 / 0.67, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Öğrenci 5 adımlık sayıcı için Q5’i RST’ye bağlamış, ama Q5’in LED bara giden kablosunu sökmemiş. Sayıcı sıfırlanmıyor, ışık Q9’a kadar yürüyor. Q5 HIGH iken RST’de yaklaşık 1,9 V ölçülüyor. Yorumla.',
          solution: [
            'Q5 aynı anda hem RST’yi hem de (direnci olmayan ya da küçük dirençli) bir kırmızı LED’i sürüyor. LED iletime geçince bu düğümün gerilimini kendi iletim gerilimine (≈ 1,9 V) kenetler; CD4017’nin çıkışı bu akımı sağlarken iç direncinde gerilim düşer.',
            `RST bir CMOS girişidir; 5 V beslemede güvenli HIGH için yaklaşık ${fmt(V_IH, 1)} V gerekir. 1,9 V belirsiz bölgededir ve RST sıfırlama yapmaz.`,
            'Çözüm: Q5’ten LED’e giden kabloyu sök; Q5 yalnız RST’ye bağlı kalsın. (Zaten RST’ye bağlı çıkış hiç görünür biçimde yanmaz.)',
          ],
          answer: 'LED, Q5’i ≈ 1,9 V’a kenetliyor; bu RST için HIGH değil. LED bağlantısı sökülmeli.',
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'CD4017’nin RST ve INH girişleri kullanılmayacaksa neden boşta bırakılmaz? Her biri boşta kalırsa devrede hangi belirtiler görülür?',
          solution: [
            'İkisi de CMOS girişidir; boşta kalınca yüzer ve gürültüyle rastgele 0/1 olur.',
            'RST rastgele 1 olursa sayıcı habersizce Q0’a döner: ışık rastgele başa atlar.',
            'INH rastgele 1 olursa sayma durur: ışık takılı kalır, sonra kendiliğinden devam eder.',
            'Kullanılmıyorsa ikisi de **GND**’ye bağlanmalıdır (etkisiz seviye 0’dır).',
          ],
          answer: 'Yüzen girişler rastgele sıfırlama/durdurma yapar; ikisi de GND’ye bağlanmalı.',
        },
        {
          kind: 'turetme',
          diff: 3,
          q: '555’in dolma süresi için t = R·C·ln(…) ifadesinden başlayarak t_yüksek = 0,693·(R1 + R2)·C ve f = 1,44 / ((R1 + 2R2)·C) bağıntılarını türet. (İpucu: kondansatör 1/3 VCC ile 2/3 VCC arasında salınır.)',
          solution: [
            'Bir RC devresinde kondansatör V_son hedefine doğru dolarken V(t) = V_son − (V_son − V_baş)·e^(−t/RC). Bir V_bit seviyesine ulaşma süresi: t = RC · ln((V_son − V_baş) / (V_son − V_bit)).',
            'Dolma: VCC’ye doğru, 1/3 VCC’den 2/3 VCC’ye, R1 + R2 üzerinden: t_yüksek = (R1 + R2)C · ln((VCC − VCC/3) / (VCC − 2VCC/3)) = (R1 + R2)C · ln 2.',
            'Boşalma: 0 V’a doğru, 2/3 VCC’den 1/3 VCC’ye, yalnız R2 üzerinden: t_düşük = R2·C · ln((2/3) / (1/3)) = R2·C · ln 2.',
            'ln 2 ≈ 0,693. Periyot T = 0,693·(R1 + 2R2)·C; f = 1/T = 1,44 / ((R1 + 2R2)·C) (1/0,693 ≈ 1,443).',
            'Not: sonuç VCC’den bağımsızdır, çünkü eşikler VCC’nin sabit oranlarıdır. Bu yüzden 555 frekansı besleme değişse de kararlıdır.',
          ],
          answer: 't_yüksek = (R1+R2)C·ln2, t_düşük = R2·C·ln2 → f = 1/(ln2·(R1+2R2)C) ≈ 1,44/((R1+2R2)C).',
          verify: [[1 / LN2, 1.4427, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 3,
          q: 'Standart 555 kararsız bağlantısında doluluk oranı neden hiçbir zaman %50’nin altına inemez? %50’ye yakın bir kare dalga elde etmek için ne yaparsın?',
          solution: [
            'Kondansatör R1 + R2 üzerinden dolar (çıkış HIGH), yalnız R2 üzerinden boşalır (çıkış LOW).',
            'R1 > 0 olduğu sürece R1 + R2 > R2’dir, yani t_yüksek > t_düşük: doluluk her zaman %50’nin üstündedir. R1 = 0 yapılamaz, çünkü boşalma transistörü VCC’ye doğrudan bağlanır ve aşırı akım çeker.',
            'Çözüm 1: R2 ≫ R1 seç (ör. 1 kΩ ve 100 kΩ → %50,2). Çözüm 2: 555 çıkışını bir D flip-flop bölücüsünden (Q̅ → D) geçir: frekans yarıya iner, doluluk tam %50 olur. (Çözüm 3: R2’ye paralel diyotla dolma ve boşalma yollarını ayırmak.)',
          ],
          answer: 'Dolma R1+R2, boşalma R2 üzerinden: t_yüksek > t_düşük. R2 ≫ R1 ya da çıkışı 2’ye bölen flip-flop kullan.',
        },
      ],
    },

    // ================================================================ 6.4
    {
      id: 'l6-blink',
      intro: [
        { h: 'Mikrodenetleyici nedir?' },
        { p: 'Mikrodenetleyici; işlemci, bellek ve giriş/çıkış pinlerini tek çipte birleştiren küçük bir bilgisayardır. Arduino Uno’daki **ATmega328P** 16 MHz saatle çalışır, 32 KB program belleği vardır, 14 dijital ve 6 analog pini kontrol eder. Program bir pini **çıkış** yaparsa o pini 5 V (HIGH) ya da 0 V (LOW) yapar.' },
        { h: 'Programın iskeleti' },
        { list: ['`void setup() { … }`: kart açılınca ya da sıfırlanınca **bir kez** çalışır.', '`void loop() { … }`: setup’tan sonra **sonsuza kadar** tekrarlanır.', '`pinMode(13, OUTPUT)`: pini çıkış yapar.', '`digitalWrite(13, HIGH)` / `LOW`: pini 5 V / 0 V yapar.', '`delay(500)`: 500 ms bekler; bu sürede program başka iş yapmaz.'] },
        { code: 'void setup() {\n  pinMode(LED_BUILTIN, OUTPUT);   // Uno: pin 13\n}\n\nvoid loop() {\n  digitalWrite(LED_BUILTIN, HIGH);\n  delay(500);\n  digitalWrite(LED_BUILTIN, LOW);\n  delay(500);\n}' },
        { h: 'Zamanlama: frekans ve doluluk' },
        { formula: 'T = t_yanık + t_sönük        f = 1 / T        doluluk = t_yanık / T', where: 'HIGH’tan sonraki delay yanık süreyi, LOW’dan sonraki delay sönük süreyi belirler (loop’taki diğer satırların süresi mikro saniyeler mertebesindedir, ihmal edilir).' },
        { table: { head: ['HIGH sonrası', 'LOW sonrası', 'Periyot', 'Frekans', 'Doluluk'], rows: [[500, 500], [100, 100], [BL_ON, BL_OFF], [900, 100]].map(([a, b]) => [`delay(${a})`, `delay(${b})`, `${a + b} ms`, `${fmt(1000 / (a + b), 0)} Hz`, `%${fmt((a / (a + b)) * 100, 0)}`]) } },
        { h: 'Pin bir güç kaynağı değildir' },
        { p: 'Bir Uno pini güvenle yaklaşık **20 mA** verebilir (mutlak sınır 40 mA). LED’e mutlaka seri direnç konur: R = (5 V − V_F) / I. Motor, röle, uzun LED şeridi gibi yükler pinden doğrudan değil, bir transistör ya da sürücü üzerinden beslenir.' },
        { box: 'mistake', text: '**LED’i ters takmak** (uzun bacak = anot, pine giden taraf), **dirençsiz bağlamak** ve **`delay` sırasında kartın başka iş yapabildiğini sanmak**: `delay(500)` boyunca program durur, o sırada basılan bir butonu göremez. Bir de LOW’dan sonraki `delay`’i unutmak: LED yalnızca mikrosaniyeler sönük kalır ve hep yanıyor gibi görünür.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Bir Arduino programındaki `setup()` ve `loop()` fonksiyonlarının farkı nedir? `pinMode` hangisine, LED’i yakıp söndüren satırlar hangisine yazılır? Neden?',
          solution: [
            '`setup()` kart açılınca/sıfırlanınca **bir kez** çalışır: pin yönleri, seri port hızı gibi başlangıç ayarları buraya yazılır. `pinMode(13, OUTPUT)` bir kez söylenmesi yeterli bir ayardır.',
            '`loop()` setup bittikten sonra **sürekli tekrar** eder: tekrar eden iş (yak, bekle, söndür, bekle) buraya yazılır.',
          ],
          answer: 'setup bir kez (pinMode), loop sürekli (digitalWrite + delay).',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `LED, HIGH’tan sonra \`delay(${BL_ON})\`, LOW’dan sonra \`delay(${BL_OFF})\` ile yakılıp söndürülüyor. Periyot, frekans ve doluluk oranı nedir?`,
          given: [`t_yanık = ${BL_ON} ms`, `t_sönük = ${BL_OFF} ms`],
          solution: [
            `T = ${BL_ON} + ${BL_OFF} = ${BL_T} ms.`,
            `f = 1 / 0,5 s = ${fmt(1000 / BL_T, 0)} Hz.`,
            `Doluluk = ${BL_ON} / ${BL_T} = %${fmt((BL_ON / BL_T) * 100, 0)}.`,
          ],
          answer: `T = ${BL_T} ms, f = ${fmt(1000 / BL_T, 0)} Hz, doluluk %${fmt((BL_ON / BL_T) * 100, 0)}`,
          verify: [[1000 / BL_T, 2, 0.001], [(BL_ON / BL_T) * 100, 30, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Uno pini (5 V) ${R_UNO} Ω üzerinden kırmızı LED (V_F ≈ ${fmt(VF_R, 1)} V) sürüyor. LED akımı ne olur? Pinin güvenli sınırı içinde mi?`,
          given: ['V = 5 V', `R = ${R_UNO} Ω`, `V_F = ${fmt(VF_R, 1)} V`],
          solution: [
            `Dirençteki gerilim: 5 − ${fmt(VF_R, 1)} = ${fmt(VCC - VF_R, 1)} V.`,
            `I = ${fmt(VCC - VF_R, 1)} / ${R_UNO} ≈ ${fmt(I_BL, 1)} mA.`,
            `${fmt(I_BL, 1)} mA < 20 mA: güvenli. (Pinin kendi iç direnci yüzünden gerçek akım biraz daha düşüktür.)`,
          ],
          answer: `≈ ${fmt(I_BL, 1)} mA (güvenli)`,
          verify: [[I_BL, (3.1 / 220) * 1000, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Mavi bir LED (V_F ≈ ${fmt(VF_B, 1)} V) Uno pininden yaklaşık ${B_I} mA ile sürülecek. Gereken direnç nedir? Standart 220 Ω seçilirse akım ne olur?`,
          given: ['V = 5 V', `V_F = ${fmt(VF_B, 1)} V`, `I = ${B_I} mA`],
          solution: [
            `R = (5 − ${fmt(VF_B, 1)}) / 0,010 = ${fmt(B_R, 0)} Ω.`,
            `Standart değer olarak bir üst değer 220 Ω seçilir (akım hedefin biraz altında kalır, güvenli taraf).`,
            `I = 2,0 / 220 ≈ ${fmt(B_ISTD, 1)} mA.`,
          ],
          answer: `${fmt(B_R, 0)} Ω; 220 Ω ile ≈ ${fmt(B_ISTD, 1)} mA`,
          verify: [[B_R, 200, 0.001], [B_ISTD, (2 / 220) * 1000, 0.001]],
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Pin 13’teki LED 900 ms yanık, 100 ms sönük kalan bir uyarı ışığı gibi çalışsın. Programı yaz; frekansını ve doluluk oranını belirt.',
          solution: [
            'setup: `pinMode(13, OUTPUT);`',
            'loop: `digitalWrite(13, HIGH); delay(900); digitalWrite(13, LOW); delay(100);`',
            'HIGH’tan sonraki bekleme yanık süreyi, LOW’dan sonraki sönük süreyi belirler.',
            'T = 900 + 100 = 1000 ms → f = 1 Hz; doluluk = 900 / 1000 = %90.',
          ],
          answer: 'HIGH + delay(900) + LOW + delay(100); 1 Hz, %90.',
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Aşağıdaki program ne yapar? LED’in frekansı ve doluluk oranı nedir?',
          given: ['void setup() { pinMode(8, OUTPUT); }', 'void loop() {', '  digitalWrite(8, HIGH); delay(250);', '  digitalWrite(8, LOW);  delay(750);', '}'],
          solution: [
            'Pin 8 çıkış yapılmış; LED 8 numaralı pine bağlı olmalı (13’e değil).',
            'Her turda 250 ms yanık, 750 ms sönük: T = 1000 ms → f = 1 Hz.',
            'Doluluk = 250 / 1000 = %25: kısa yanıp uzun sönen bir ışık.',
          ],
          answer: 'Pin 8’deki LED 1 Hz’te, %25 doluluk ile (250 ms yanık, 750 ms sönük) yanıp söner.',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Bir öğrencinin programı: `digitalWrite(13, HIGH); delay(500); digitalWrite(13, LOW);` (loop içinde, başka satır yok). LED hiç sönmüyor gibi görünüyor. Program “LOW” yazdığı hâlde neden böyle? Düzelt.',
          solution: [
            'LOW yazıldıktan hemen sonra loop biter ve başa döner; birkaç mikrosaniye içinde yeniden HIGH yazılır.',
            'LED tur başına ~500 ms yanık, yalnızca mikrosaniyeler sönük kalır: doluluk ≈ %100. Göz bu kısa sönmeyi göremez.',
            'Düzeltme: LOW’dan sonra da bekleme ekle: `digitalWrite(13, LOW); delay(500);`.',
            'Ders: mikrodenetleyici yalnız yazılanı yapar; “söndür ve biraz bekle” demediysen beklemez.',
          ],
          answer: 'LOW’dan sonra delay yok; LED mikrosaniyeler sönük kalıyor. `delay(500)` eklenmeli.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Bir LED şu deseni sürekli tekrarlıyor: 3 kez (200 ms yanık + 200 ms sönük), ardından 1 kez (600 ms yanık + 1000 ms sönük). Desenin periyodu, LED’in toplam yanık süresi ve ortalama doluluk oranı nedir?',
          solution: [
            `Kısa bölüm: 3 × (200 + 200) = 1200 ms; uzun bölüm: 600 + 1000 = 1600 ms. T = ${SOS_T} ms.`,
            `Yanık süre: 3 × 200 + 600 = ${SOS_ON} ms.`,
            `Ortalama doluluk = ${SOS_ON} / ${SOS_T} ≈ %${fmt(SOS_D, 1)}.`,
          ],
          answer: `T = ${fmt(SOS_T / 1000, 1)} s, yanık ${SOS_ON} ms, doluluk ≈ %${fmt(SOS_D, 1)}`,
          verify: [[SOS_D, (12 / 28) * 100, 0.001]],
        },
        {
          kind: 'kod',
          diff: 3,
          q: 'Pin 12 ve pin 13’e bağlı iki LED sırayla (biri yanarken öteki sönük) 300 ms aralıkla yer değiştirsin. Programı yaz ve her LED’in frekansını belirt.',
          solution: [
            'setup: `pinMode(12, OUTPUT); pinMode(13, OUTPUT);`',
            'loop: `digitalWrite(12, HIGH); digitalWrite(13, LOW); delay(300); digitalWrite(12, LOW); digitalWrite(13, HIGH); delay(300);`',
            'Her LED 300 ms yanık, 300 ms sönük: T = 600 ms → f ≈ 1,67 Hz, doluluk %50; ikisi zıt fazdadır.',
            'Değerlendirme: iki pinin de çıkış yapılması, iki yarıda iki pinin de açıkça yazılması, iki delay.',
          ],
          answer: 'İki yarım turda pinleri zıt yaz, her yarıda delay(300); her LED ≈ 1,67 Hz.',
        },
        {
          kind: 'kavram',
          diff: 3,
          q: '“Pin bir güç kaynağı değildir” ilkesini açıkla. 12 V’luk bir röleyi ya da küçük bir DC motoru neden doğrudan Uno pinine bağlamazsın? Ne kullanırsın?',
          solution: [
            'Bir pin yalnız birkaç on mA verebilir (güvenle ~20 mA, mutlak sınır 40 mA) ve yalnızca 5 V üretir. Pin bir **kontrol sinyali** üretmek içindir, yük beslemek için değil.',
            'Röle bobini ya da motor genellikle 50–500 mA ister ve 12 V gerekebilir: pin bu akımı veremez, aşırı yüklenip bozulabilir; ayrıca bobinler kapanırken ters gerilim (geri EMK) üretir.',
            'Çözüm: pin bir transistörü (ya da MOSFET / sürücü entegresini) sürer, yük kendi güç kaynağından beslenir; bobine ters paralel bir diyot (serbest dönüş diyodu) konur, toprak hatları ortaklanır.',
          ],
          answer: 'Pin yalnız sinyal üretir (~20 mA, 5 V); röle/motor transistör + ayrı besleme + diyotla sürülür.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Pin 2’de kırmızı, pin 3’te sarı, pin 4’te yeşil LED olan bir trafik ışığı programı tasarla: kırmızı 5 s, yeşil 4 s, ardından sarı 1 s, sonra tekrar kırmızı. Kodu yaz, bir döngünün süresini ve her ışığın döngüdeki payını belirt. Neden her adımda üç pini de yazmak iyi bir alışkanlıktır?',
          solution: [
            'setup: üç pin de `OUTPUT`.',
            'loop: (1) kırmızı HIGH, sarı LOW, yeşil LOW, `delay(5000)`; (2) kırmızı LOW, yeşil HIGH, `delay(4000)`; (3) yeşil LOW, sarı HIGH, `delay(1000)`; (4) sarı LOW (döngü başa döner).',
            'Döngü süresi: 5 + 4 + 1 = 10 s. Paylar: kırmızı %50, yeşil %40, sarı %10.',
            'Her adımda tüm pinleri açıkça yazmak, bir önceki adımdan kalan ışığın yanık unutulmasını önler; program her adımda durumu kesin olarak tanımlar.',
          ],
          answer: 'Üç adım: kırmızı 5 s → yeşil 4 s → sarı 1 s; döngü 10 s (%50 / %40 / %10).',
          verify: [[(5 / (5 + 4 + 1)) * 100, 50, 0.001], [(1 / (5 + 4 + 1)) * 100, 10, 0.001]],
        },
      ],
    },

    // ================================================================ 6.5
    {
      id: 'l6-buton',
      intro: [
        { h: 'Giriş pini' },
        { p: '`pinMode(2, INPUT)` pini giriş yapar; `digitalRead(2)` pindeki gerilim yüksekse **HIGH**, düşükse **LOW** döndürür. Bir buton pini yalnızca bir yöne (ör. GND’ye) bağlıyorsa, buton açıkken pin **boşta** kalır ve rastgele okunur. Bunu önlemek için **çekme direnci** gerekir.' },
        { h: 'INPUT_PULLUP' },
        { p: '`pinMode(2, INPUT_PULLUP)` çipin içindeki yaklaşık **20–50 kΩ** (tipik ~35 kΩ) yukarı çekme direncini devreye sokar. Buton pin ile GND arasına bağlanır: basılı değilken pin HIGH, basılıyken LOW okunur (**ters mantık**). Dış direnç gerekmez.' },
        { formula: 'I = VCC / R_pull-up        (buton basılıyken)', where: `Örnek: 5 V / 35 kΩ ≈ ${fmt(I_PU, 2)} mA; pil için önemsiz bir tüketim.` },
        { h: 'Kenar algılama' },
        { p: '`loop()` saniyede binlerce kez dönebilir. “Buton basılıysa say” dersen tek basışta sayaç yüzlerce artar. Doğrusu **durum değişimini (kenarı)** saymaktır: önceki okumayı sakla, yalnızca HIGH → LOW geçişinde say.' },
        { code: 'int onceki = HIGH;\n\nvoid loop() {\n  int durum = digitalRead(2);\n  if (durum == LOW && onceki == HIGH) {\n    sayac++;          // yalnızca basış anında\n  }\n  onceki = durum;     // if dışında, her turda\n  delay(10);\n}' },
        { box: 'warn', text: 'Mekanik butonlar basılınca birkaç milisaniye **zıplar** (bouncing): kontak birkaç kez açılıp kapanır, tek basış birkaç basış gibi sayılabilir. Çözüm: kısa bir bekleme ya da `millis()` ile yazılımsal **debounce** (son değişimden sonra ör. 20 ms boyunca yeni değişimi yok saymak).' },
        { box: 'mistake', text: '**Ters mantığı unutmak:** INPUT_PULLUP ile “basılı” LOW’dur. **`onceki = durum;` satırını unutmak ya da if’in içine yazmak:** tek basışta sayaç onlarca artar ya da hiç artmaz.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Buton pin 2 ile GND arasına bağlı ve pin `INPUT_PULLUP` olarak ayarlı. Buton basılı değilken ve basılıyken `digitalRead(2)` ne döndürür? Neden?',
          solution: [
            'Basılı değil: pin yalnız iç yukarı çekme direnci üzerinden 5 V’a bağlıdır; akım yok, direnç üzerinde gerilim düşmez → pin 5 V → **HIGH**.',
            'Basılı: buton pini doğrudan GND’ye bağlar; çekme direnci akımı sınırlar → pin 0 V → **LOW**.',
          ],
          answer: 'Basılı değilken HIGH, basılıyken LOW (ters mantık).',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Uno’nun dahili yukarı çekme direnci yaklaşık ${PU / 1000} kΩ. Buton basılıyken bu dirençten ne kadar akım geçer? Direnç 20–50 kΩ arasında değişebiliyorsa akım hangi aralıktadır?`,
          given: ['V = 5 V', `R ≈ ${PU / 1000} kΩ (20–50 kΩ)`],
          solution: [
            'Basılıyken direncin bir ucu 5 V, öteki ucu 0 V.',
            `I = 5 / ${PU} ≈ ${fmt(I_PU, 3)} mA.`,
            `Aralık: 5 / 50 000 = ${fmt(0.1, 2)} mA ile 5 / 20 000 = ${fmt(0.25, 2)} mA.`,
          ],
          answer: `≈ ${fmt(I_PU, 2)} mA (0,10–0,25 mA)`,
          verify: [[I_PU, 0.14286, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Program pini 10 ms arayla okuyor ve şu diziyi görüyor: ${READS.join(' ')}. (a) Kaç okuma LOW’dur? (b) Kenar algılayan program kaç basış sayar ve bunlar kaçıncı okumalarda olur?`,
          given: ['1 = HIGH (bırakılmış), 0 = LOW (basılı)'],
          solution: [
            `(a) 0’ları say: ${R_LOWS} tane. “LOW ise artır” diyen program sayacı ${R_LOWS} yapardı.`,
            '(b) Kenar = bir önceki okuma 1, şimdiki 0.',
            `Geçişler: ${R_EDGE_IDX.map((i) => `${i}.`).join(', ')} okumalarda → ${R_EDGE_IDX.length} basış.`,
          ],
          answer: `(a) ${R_LOWS} LOW; (b) ${R_EDGE_IDX.length} basış (${R_EDGE_IDX.join(', ')}. okumalar)`,
          verify: [[R_LOWS, 8, 0.001], [R_EDGE_IDX.length, 4, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Kenar algılamayan bir program her ${LOOP_MS} ms’de bir döner ve buton basılıysa sayacı artırır. Buton ${fmt(HOLD_S, 1)} s basılı tutulursa sayaç kaç artar? Kenar algılayan program kaç artırırdı?`,
          given: [`Tur süresi ${LOOP_MS} ms`, `Basılı süre ${fmt(HOLD_S, 1)} s`],
          solution: [
            `Tur sayısı = ${HOLD_S * 1000} ms / ${LOOP_MS} ms = ${HOLD_N}.`,
            `Her turda LOW okunduğundan sayaç ${HOLD_N} artar.`,
            'Kenar algılayan program yalnız ilk turdaki HIGH → LOW geçişini sayar: 1.',
          ],
          answer: `${HOLD_N} (kenar algılayan: 1)`,
          verify: [[HOLD_N, 160, 0.001]],
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Pin 2’deki butona (INPUT_PULLUP) her basıldığında sayacı bir artırıp seri porta “Basma sayisi: N” yazan programı yaz. Kenar algılamanın hangi satırlarla yapıldığını açıkla.',
          solution: [
            'Global: `int sayac = 0; int onceki = HIGH;`',
            'setup: `pinMode(2, INPUT_PULLUP); Serial.begin(9600);`',
            'loop: `int durum = digitalRead(2); if (durum == LOW && onceki == HIGH) { sayac++; Serial.print("Basma sayisi: "); Serial.println(sayac); } onceki = durum; delay(10);`',
            'Kenar: `durum == LOW && onceki == HIGH` yalnız basış anında doğrudur. `onceki = durum;` if’in **dışında** olmalı ki her turda güncellensin. `delay(10)` zıplamayı da kabaca filtreler.',
          ],
          answer: 'durum/onceki karşılaştırması ile HIGH → LOW geçişinde say; onceki her turda güncellenir.',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Kenar algılayan programın sayacı bazen tek basışta 2, 3 hatta 4 artıyor; buton yavaşça basılınca daha sık oluyor. Program mantığı doğru görünüyor. Olayı yorumla ve iki çözüm öner.',
          solution: [
            'Neden: mekanik kontak **zıplıyor**. Basış anında kontak birkaç milisaniye içinde birkaç kez açılıp kapanır; program bunları ayrı HIGH → LOW kenarları olarak görür.',
            'Yavaş basışta kontaklar daha uzun süre kararsız temas eder; zıplama daha belirgin olur.',
            'Çözüm 1 (yazılım): son geçerli değişimden sonra ~20 ms boyunca yeni değişimleri yok say (`millis()` ile) ya da basış algılanınca kısa bir bekleme yapıp pini yeniden oku.',
            'Çözüm 2 (donanım): butona paralel küçük bir kondansatör (ör. 100 nF) ile RC filtre; gerekirse Schmitt tetiklemeli giriş.',
          ],
          answer: 'Kontak zıplaması; yazılımsal debounce (≈ 20 ms) ya da RC filtre.',
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Pin `INPUT_PULLUP` olarak ayarlanmış ve şu satır yazılmış: `if (digitalRead(2) == HIGH) digitalWrite(13, HIGH); else digitalWrite(13, LOW);` LED buton **bırakılınca** yanıyor. Hatayı açıkla ve okunaklı bir düzeltme öner.',
          solution: [
            'INPUT_PULLUP’ta basılı = LOW, bırakılmış = HIGH. Kod HIGH’ı “basılı” sanıyor: mantık ters.',
            'Düzeltme: `if (digitalRead(2) == LOW) …` yaz.',
            'Okunaklı yol: `const int BASILI = LOW;` tanımla ve `if (digitalRead(2) == BASILI)` yaz; ters mantık kodun içinde bir kez, açıkça belirtilmiş olur.',
          ],
          answer: 'Ters mantık: basılı = LOW. `== LOW` (ya da `BASILI = LOW` sabiti) kullanılmalı.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Buton pin ile 5 V arasında, pinden GND’ye bir **aşağı çekme** direnci bağlanıyor (pin `INPUT`). Direnç 10 kΩ ve 100 Ω seçilirse buton basılıyken akım ve dirençteki güç ne olur? Hangisi neden uygundur?',
          given: ['V = 5 V', 'R₁ = 10 kΩ', 'R₂ = 100 Ω'],
          solution: [
            `10 kΩ: I = 5 / 10 000 = ${fmt(I_PD10, 1)} mA; P = 5 × 0,0005 = ${fmt(VCC * I_PD10, 1)} mW.`,
            `100 Ω: I = 5 / 100 = ${fmt(I_PD100, 0)} mA; P = 5² / 100 = ${fmt(P_PD100, 2)} W.`,
            '100 Ω, buton her basıldığında besleme hattından 50 mA çeker ve standart 1/4 W’lık direncin sınırındadır: boşa enerji ve ısınma. 10 kΩ ise pini güvenle LOW’da tutar, basılıyken önemsiz akım çeker.',
          ],
          answer: `10 kΩ: ${fmt(I_PD10, 1)} mA, ${fmt(VCC * I_PD10, 1)} mW (uygun); 100 Ω: ${fmt(I_PD100, 0)} mA, ${fmt(P_PD100, 2)} W (uygunsuz)`,
          verify: [[P_PD100, 0.25, 0.001], [I_PD10, 0.5, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: '`delay()` kullanmadan, `millis()` ile çalışan bir yazılımsal debounce tasarla: buton durumu ancak en az 20 ms boyunca aynı kaldıysa geçerli sayılsın. Algoritmayı adım adım yaz, gereken değişkenleri belirt ve `delay(10)` çözümüne göre üstünlüğünü açıkla.',
          solution: [
            'Değişkenler: `int kararli = HIGH;` (geçerli kabul edilen durum), `int sonOkuma = HIGH;`, `unsigned long degisimZamani = 0;`.',
            'Her turda: `int okuma = digitalRead(2);` Eğer `okuma != sonOkuma` ise `degisimZamani = millis(); sonOkuma = okuma;` (zamanlayıcıyı yeniden başlat).',
            'Eğer `millis() - degisimZamani >= 20` ve `okuma != kararli` ise: durum 20 ms boyunca değişmemiştir → `kararli = okuma;` ve `kararli == LOW` ise basış olarak say.',
            'Üstünlük: program hiç beklemez; aynı loop başka işleri (LED, seri port, sensör) aksatmadan yürütür. `delay(10)` ise her turda 10 ms kaybettirir ve 10 ms’den uzun zıplamaları yine kaçırabilir.',
            'Değerlendirme: zaman damgası tutma, kararlılık koşulu, kenarın yalnız kararlı durum değiştiğinde sayılması, `unsigned long` kullanımı.',
          ],
          answer: 'Son değişim zamanını sakla; okuma ≥ 20 ms sabit kalınca kararlı durumu güncelle ve kenarı say.',
        },
        {
          kind: 'kavram',
          diff: 3,
          q: 'Dahili pull-up (INPUT_PULLUP) çoğu zaman yeterlidir. Hangi durumlarda dış ve daha küçük değerli (ör. 4,7–10 kΩ) bir çekme direnci tercih edilir? Gerekçelendir.',
          solution: [
            '**Uzun kablolar ve gürültülü ortam:** 35 kΩ gibi zayıf bir çekme, kabloya karışan parazit akımlarına karşı pini sağlam tutamaz; küçük direnç girişi daha “sert” sabitler.',
            '**Hız:** kablo ve giriş kapasitesi çekme direnciyle bir RC oluşturur; büyük direnç yükselme kenarını yavaşlatır.',
            '**Değeri belli olmalıysa:** dahili direnç parçadan parçaya 20–50 kΩ arasında değişir; dış direnç bilinen bir değer verir (ör. gerilim bölücü hesapları).',
            '**Başka cihazla paylaşılan hatlar** (ör. I²C) ya da **pull-down** gereken durumlar: Uno’nun dahili pull-down’ı yoktur.',
          ],
          answer: 'Gürültü/uzun kablo, hız, kesin değer gereksinimi ya da pull-down ihtiyacında dış direnç kullanılır.',
        },
        {
          kind: 'kod',
          diff: 3,
          q: 'Her basışta pin 13’teki LED’in durumu değişsin (bas: yan, bas: sön). Buton pin 2’de, INPUT_PULLUP. Programı yaz.',
          solution: [
            'Global: `int onceki = HIGH; bool ledAcik = false;`',
            'setup: `pinMode(2, INPUT_PULLUP); pinMode(13, OUTPUT);`',
            'loop: `int durum = digitalRead(2); if (durum == LOW && onceki == HIGH) { ledAcik = !ledAcik; digitalWrite(13, ledAcik ? HIGH : LOW); } onceki = durum; delay(10);`',
            'Ana fikir: LED durumu ayrı bir değişkende tutulur ve yalnızca kenarda tersine çevrilir; buton basılı tutulsa da bir kez değişir.',
          ],
          answer: 'Kenarda `ledAcik = !ledAcik` ve LED’e yaz; onceki her turda güncellenir.',
        },
      ],
    },

    // ================================================================ 6.6
    {
      id: 'l6-adc',
      intro: [
        { h: 'Analog-dijital çevirici (ADC)' },
        { p: 'Mikrodenetleyici yalnızca sayılarla çalışır. **ADC**, bir pindeki gerilimi bir sayıya çevirir. Uno’nun ADC’si **10 bit**tir: 0 V → 0, 5 V → 1023. `analogRead(A0)` A0–A5 pinlerinden birini okur.' },
        { formula: 'Okunan = V / 5 V × 1023        V = Okunan × 5 / 1023', where: '1023 = 2¹⁰ − 1. Bir basamak (çözünürlük) ≈ 5000 / 1023 ≈ 4,89 mV; bundan küçük gerilim farkları ayırt edilemez. (Bazı kaynaklar 1024’e böler; fark bir basamaktan azdır.)' },
        { table: { head: ['ADC', 'Aralık', 'Referans', 'Bir basamak'], rows: [['Uno, 10 bit', '0–1023', '5 V', `${fmt(LSB_MV, 2)} mV`], ['ESP32 / Pico, 12 bit', '0–4095', '3,3 V', `${fmt(ESP_LSB, 2)} mV`], ['8 bit', '0–255', '5 V', `${fmt(5000 / 255, 1)} mV`]] } },
        { h: 'map()' },
        { formula: 'map(x, a₁, b₁, a₂, b₂) = (x − a₁) · (b₂ − a₂) / (b₁ − a₁) + a₂', where: 'Bir aralıktaki değeri başka aralığa orantılı taşır. Arduino’da tam sayı aritmetiği kullanılır: küsurat **atılır** (yuvarlanmaz). Örnek: map(205, 0, 1023, 0, 255) = 51.' },
        { p: 'Tipik kullanım: potansiyometre ya da sensörü `analogRead` ile oku, `map` ile 0–255’e çevirip `analogWrite` ile LED parlaklığına ver. Gerçek gerilimi bulmak için ondalıklı hesap kullan: `float v = deger * 5.0 / 1023.0;`.' },
        { box: 'mistake', text: '**Tam sayı bölmesi:** `deger * 5 / 1023` ondalık kısmı atar (sonuç yalnızca 0–5). **Boştaki analog pini okumak:** bağlı olmayan pin rastgele değerler verir. **analogRead ile analogWrite’ı karıştırmak:** biri 0–1023 okur, diğeri 0–255 yazar. **5 V’tan büyük gerilimi** pine vermek ADC’yi bozar; gerilim bölücü kullan.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'ADC nedir, neden gereklidir? `analogRead` ile `analogWrite` arasındaki farkı açıkla.',
          solution: [
            'ADC (analog-dijital çevirici), sürekli değişebilen bir gerilimi işlemcinin anlayacağı bir sayıya çevirir. Sensörlerin çoğu (potansiyometre, LDR, LM35) bilgiyi gerilim olarak verdiği için gereklidir.',
            '`analogRead(A0)`: **giriş**; A0–A5’teki gerilimi okur, 0–1023 döndürür.',
            '`analogWrite(9, x)`: **çıkış**; aslında PWM üretir (gerçek analog gerilim değil), 0–255 alır ve yalnızca ~ işaretli pinlerde çalışır.',
          ],
          answer: 'ADC gerilimi sayıya çevirir; analogRead 0–1023 okur (A pinleri), analogWrite 0–255 PWM yazar (~ pinleri).',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `A0 pininde ${A1_V} V varken \`analogRead(A0)\` yaklaşık kaç döndürür? Uno ADC’sinin bir basamağı kaç mV’tur?`,
          given: [`V = ${A1_V} V`, 'Referans 5 V, 10 bit'],
          solution: [
            `Okunan = ${A1_V} / 5 × 1023 ≈ ${fmt(A1_N, 1)} → yaklaşık ${Math.round(A1_N)}.`,
            `Bir basamak = 5000 mV / 1023 ≈ ${fmt(LSB_MV, 2)} mV.`,
          ],
          answer: `≈ ${Math.round(A1_N)}; basamak ≈ ${fmt(LSB_MV, 2)} mV`,
          verify: [[A1_N, 0.8 * 1023, 0.001], [LSB_MV, 4.888, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `\`analogRead(A0)\` ${A2_N} döndürdü. Pindeki gerilim kaç volttur?`,
          given: [`Okunan = ${A2_N}`],
          solution: [
            `V = ${A2_N} × 5 / 1023 ≈ ${fmt(A2_V, 3)} V.`,
            'Kontrol: 614, 1023’ün yaklaşık %60’ıdır; 5 V’un %60’ı 3 V.',
          ],
          answer: `≈ ${fmt(A2_V, 2)} V`,
          verify: [[A2_V, 3, 0.002]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `\`map(${A3_N}, 0, 1023, 0, 255)\` kaç döndürür? Arduino’nun tam sayı aritmetiğini dikkate al.`,
          given: [`x = ${A3_N}`],
          solution: [
            `(${A3_N} − 0) × (255 − 0) / (1023 − 0) = ${A3_N * 255} / 1023 ≈ ${fmt((A3_N * 255) / 1023, 2)}.`,
            `Tam sayı bölmesinde küsurat atılır: **${A3_M}** (yuvarlama yapılmaz; 174,49 → 174).`,
          ],
          answer: `${A3_M}`,
          verify: [[A3_M, 174, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'ESP32’nin ADC’si 12 bit (0–4095) ve 3,3 V referanslıdır. Bir basamağı kaç mV’tur? Uno’nunkiyle karşılaştır. ESP32’de 1,65 V yaklaşık kaç okunur?',
          given: ['12 bit, 0–4095', 'V_ref = 3,3 V'],
          solution: [
            `Basamak = 3300 / 4095 ≈ ${fmt(ESP_LSB, 3)} mV.`,
            `Uno: ≈ ${fmt(LSB_MV, 2)} mV. ESP32 yaklaşık ${fmt(LSB_MV / ESP_LSB, 1)} kat daha ince ayrım yapar.`,
            `1,65 V → 1,65 / 3,3 × 4095 ≈ ${fmt(toAdc(1.65, 3.3, 4095), 1)} (aralığın yarısı). Kodu karttan karta taşırken bu farklar unutulmamalı.`,
          ],
          answer: `≈ ${fmt(ESP_LSB, 2)} mV (Uno ≈ ${fmt(LSB_MV, 2)} mV); 1,65 V → ≈ ${Math.round(toAdc(1.65, 3.3, 4095))}`,
          verify: [[ESP_LSB, 0.8059, 0.001]],
        },
        {
          kind: 'kod',
          diff: 2,
          q: `Bir öğrenci gerilimi şöyle hesaplıyor: \`int volt = deger * 5 / 1023;\`. \`deger\` = ${A3_N} iken \`volt\` kaç olur? Doğru değer nedir? Kodu düzelt.`,
          given: [`deger = ${A3_N}`],
          solution: [
            `Tam sayı aritmetiği: ${A3_N} × 5 = ${A3_N * 5}; ${A3_N * 5} / 1023 = ${INT_BUG} (küsurat atılır). Sonuç bir \`int\`’e yazıldığı için de ondalık tutulamaz.`,
            `Doğru değer: ${A3_N} × 5 / 1023 ≈ ${fmt((A3_N * 5) / 1023, 2)} V.`,
            'Düzeltme: `float volt = deger * 5.0 / 1023.0;` (5.0 yazmak işlemi ondalıklı yapar, sonuç float’ta saklanır).',
          ],
          answer: `volt = ${INT_BUG} (yanlış); doğrusu ≈ ${fmt((A3_N * 5) / 1023, 2)} V → \`float volt = deger * 5.0 / 1023.0;\``,
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'A0’daki potansiyometreyi okuyup hem ham değeri hem gerilimi (2 ondalıkla) seri porta yazan, ayrıca pin 9’daki LED’in parlaklığını potansiyometreye göre ayarlayan programı yaz.',
          solution: [
            'setup: `Serial.begin(9600); pinMode(9, OUTPUT);`',
            'loop: `int deger = analogRead(A0); float v = deger * 5.0 / 1023.0; int pwm = map(deger, 0, 1023, 0, 255); analogWrite(9, pwm);`',
            'Yazdırma: `Serial.print("A0 = "); Serial.print(deger); Serial.print("  V = "); Serial.println(v, 2);` ve kısa bir `delay(100);`',
            'Ana noktalar: ondalıklı gerilim hesabı, 0–1023 → 0–255 dönüşümü, PWM pini (9 numara ~ işaretli).',
          ],
          answer: 'analogRead → float gerilim (5.0/1023.0) → map 0–255 → analogWrite(9) ve Serial.println(v, 2).',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Hiçbir şey bağlı olmayan A0 pini okununca seri portta 280, 412, 350, 301… gibi sürekli değişen değerler görülüyor. Bir öğrenci “sensörsüz de bir şey ölçüyor, demek ki ortamdaki elektriği ölçüyor” diyor. Yorumla.',
          solution: [
            'Bağlı olmayan analog giriş **yüzer**: girişin direnci çok yüksektir, gerilimini belirleyen bir kaynak yoktur.',
            'Değerler; komşu pinlerden kapasitif kuplaj, ADC’nin örnekleme kondansatöründe kalan yük, parmak ve şebeke kaynaklı parazitlerin rastgele karışımıdır. Anlamlı bir ölçüm değildir.',
            'Doğru yaklaşım: kullanılmayan girişe anlam yükleme; ölçüm yapılacak pini bir kaynağa (sensör, potansiyometre) bağla. Test için pini GND’ye bağlayıp 0, 5 V’a bağlayıp 1023 okunduğunu doğrula.',
          ],
          answer: 'Pin yüzüyor; değerler parazit ve kalıntı yüktür, ölçüm değildir.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `5 V–GND arasına bağlı potansiyometre %${POT} konumunda. Orta uç A0’da. \`analogRead\` yaklaşık kaç okur? Bu değer \`map(deger, 0, 1023, 0, 255)\` ile LED’e verilirse PWM değeri ve doluluk oranı ne olur?`,
          given: [`Konum %${POT}`, 'VCC = 5 V'],
          solution: [
            `Gerilim: 5 × 0,${POT} = ${fmt(POT_V, 1)} V.`,
            `Okunan ≈ ${fmt(POT_V, 1)} / 5 × 1023 ≈ ${fmt(toAdc(POT_V), 1)} → ${POT_N}.`,
            `map: ${POT_N} × 255 / 1023 ≈ ${fmt((POT_N * 255) / 1023, 2)} → **${POT_PWM}**.`,
            `Doluluk ≈ ${POT_PWM} / 255 ≈ %${fmt((POT_PWM / 255) * 100, 0)}: konumla aynı oran, zincir doğru çalışıyor.`,
          ],
          answer: `≈ ${POT_N}; PWM = ${POT_PWM} (≈ %${fmt((POT_PWM / 255) * 100, 0)})`,
          verify: [[POT_PWM, 153, 0.001], [POT_N, 614, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: `0–${BAT_V} V arasında değişebilen bir akünün gerilimini Uno ile ölçmek istiyorsun. Pine 5 V’tan fazla verilemez. Bir gerilim bölücü tasarla (R1 üstte, R2 GND tarafında), ${BAT_V} V’ta okunacak değeri, ölçülebilecek en yüksek gerilimi ve akü cinsinden çözünürlüğü hesapla. Kodda gerçek akü gerilimini nasıl bulursun?`,
          given: [`V_akü ≤ ${BAT_V} V`, 'V_pin ≤ 5 V'],
          solution: [
            `Oran k = R2 / (R1 + R2) ≤ 5 / ${BAT_V} ≈ 0,417 olmalı. Pay bırakarak R1 = ${BAT_R1 / 1000} kΩ, R2 = ${BAT_R2 / 1000} kΩ seç: k = ${fmt(BAT_K, 2)}.`,
            `${BAT_V} V’ta pin: ${BAT_V} × ${fmt(BAT_K, 2)} = ${fmt(BAT_PIN, 1)} V → okunan ≈ ${BAT_N}.`,
            `Ölçülebilen en yüksek akü gerilimi: 5 / ${fmt(BAT_K, 2)} = ${fmt(BAT_VMAX, 1)} V (dolu akü ~12,6–14,4 V olabileceği için ölçüm sınırı aşılabilir; gerekiyorsa k küçültülür).`,
            `Çözünürlük (akü cinsinden): ${fmt(LSB_MV, 2)} mV / ${fmt(BAT_K, 2)} ≈ ${fmt(BAT_RES, 1)} mV.`,
            `Kod: \`float vAku = analogRead(A0) * 5.0 / 1023.0 / ${fmt(BAT_K, 1).replace(',', '.')};\`. Bölücü sürekli ${fmt((BAT_V / (BAT_R1 + BAT_R2)) * 1000, 2)} mA çeker; kΩ mertebesi akü için önemsizdir. Değerlendirme: oran koşulu, sınır hesabı, çözünürlük ve koddaki ölçek.`,
          ],
          answer: `R1 = ${BAT_R1 / 1000} kΩ, R2 = ${BAT_R2 / 1000} kΩ (k = ${fmt(BAT_K, 1)}); ${BAT_V} V → ≈ ${BAT_N}; en çok ${fmt(BAT_VMAX, 1)} V; çözünürlük ≈ ${fmt(BAT_RES, 1)} mV`,
          verify: [[BAT_N, 982, 0.001], [BAT_RES, 12.22, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 3,
          q: 'Neden `analogWrite(9, analogRead(A0));` yazmak yanlıştır? Doğru yolu ve `map` yerine “4’e bölme” kullanmanın farkını açıkla.',
          solution: [
            '`analogRead` 0–1023 aralığında değer verir, `analogWrite` ise 0–255 bekler. 255’ten büyük değerler anlamlı bir doluluk oranına karşılık gelmez; sonuç potansiyometrenin konumuyla orantılı olmaz.',
            'Doğrusu: `analogWrite(9, map(analogRead(A0), 0, 1023, 0, 255));`',
            '4’e bölme (`deger / 4`): 1023 / 4 = 255 (tam sayı), 0 → 0. Sonuç map ile neredeyse aynıdır ve daha hızlıdır; iki yöntem arasında en fazla bir basamaklık fark olur.',
          ],
          answer: 'Aralıklar farklı (0–1023 vs 0–255); map ya da /4 ile ölçeklenmeli.',
        },
      ],
    },

    // ================================================================ 6.7
    {
      id: 'l6-pwm',
      intro: [
        { h: 'Hızla aç-kapa' },
        { p: 'Uno’nun pinleri yalnız 0 V ya da 5 V verebilir. Ara bir “ortalama” elde etmek için pin çok hızlı açılıp kapanır: **PWM** (darbe genişlik modülasyonu). Frekans sabit kalır, değişen şey açık kalma oranıdır (**doluluk**, D).' },
        { formula: 'D = t_açık / T        V_ort = D · V_yüksek', where: '**T**: periyot; **t_açık**: pinin HIGH kaldığı süre. Örnek: %25 doluluk, 5 V → ortalama 1,25 V.' },
        { fig: plot({ series: [{ pts: [0, 1, 2, 3].flatMap((k) => [[k * PWM_T, 0], [k * PWM_T, 5], [k * PWM_T + 0.25 * PWM_T, 5], [k * PWM_T + 0.25 * PWM_T, 0]]).concat([[4 * PWM_T, 0]]), label: 'analogWrite(9, 64)' }], x0: 0, x1: 4 * PWM_T, y0: -0.5, y1: 6, xlabel: 'Zaman (ms)', ylabel: 'Gerilim (V)', hlines: [{ y: P1_V, label: `ortalama ≈ ${fmt(P1_V, 2)} V` }] }), caption: `${PWM_F} Hz, %25 doluluk: periyot ≈ ${fmt(PWM_T, 2)} ms.` },
        { h: 'analogWrite' },
        { list: ['`analogWrite(pin, x)`, x = 0…255: D = x / 255. 0 → sürekli LOW, 255 → sürekli HIGH.', 'Yalnızca **~** işaretli pinler: Uno’da 3, 5, 6, 9, 10, 11.', 'Uno’da PWM frekansı çoğu pinde ≈ 490 Hz (5 ve 6 numaralı pinlerde ≈ 980 Hz).', 'Göz bu hızda yanıp sönmeyi göremez, ortalama parlaklığı algılar. Motor da mekanik ataleti sayesinde ortalamaya göre döner.'] },
        { p: 'PWM gerçek bir analog gerilim değildir. Düzgün bir DC gerekiyorsa çıkışa **RC alçak geçiren filtre** konur (kesim frekansı PWM frekansının çok altında). Multimetre (DC) PWM’in **ortalamasını** gösterir.' },
        { box: 'mistake', text: '**~ işareti olmayan pine analogWrite yazmak:** hata vermez ama PWM de üretmez; 128’in altındaki değerlerde pin LOW, 128 ve üstünde HIGH olur. **analogRead’in 0–1023 değerini doğrudan yazmak** da yanlıştır: analogWrite 0–255 ister.' },
        { box: 'life', text: 'LED karartıcılar, fan ve motor hız kontrolü, servo motorlar ve anahtarlamalı güç kaynakları PWM ile çalışır.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'PWM nedir? Pin yalnızca 0 V ya da 5 V verebildiği hâlde bir LED nasıl “yarı parlak” görünür?',
          solution: [
            'PWM, pini sabit bir frekansta çok hızlı açıp kapatmak ve açık kalma oranını (doluluk) değiştirmektir.',
            'LED gerçekte tam parlak yanıp tamamen sönüyor; ama saniyede yüzlerce kez. Göz bu hızlı değişimi izleyemez ve **ortalama** ışığı algılar: %50 doluluk daha sönük görünür.',
            'Beklenen ana noktalar: aç-kapa, sabit frekans, doluluk oranı, gözün ortalama alması.',
          ],
          answer: 'Pin hızla aç-kapa yapar; göz ortalamayı görür, doluluk oranı parlaklığı belirler.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `\`analogWrite(9, ${P1})\` için doluluk oranı ve 5 V’ta ortalama gerilim nedir?`,
          given: [`x = ${P1}`, 'V = 5 V'],
          solution: [
            `D = ${P1} / 255 ≈ ${fmt(P1_D, 3)} → %${fmt(P1_D * 100, 1)}.`,
            `V_ort = ${fmt(P1_D, 3)} × 5 ≈ ${fmt(P1_V, 2)} V.`,
          ],
          answer: `%${fmt(P1_D * 100, 1)}, ≈ ${fmt(P1_V, 2)} V`,
          verify: [[P1_V, (64 * 5) / 255, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Uno’nun 9. pininde PWM frekansı ${PWM_F} Hz. Periyot kaç ms’dir? \`analogWrite(9, ${P2})\` iken pin her periyotta ne kadar süre HIGH kalır?`,
          given: [`f = ${PWM_F} Hz`, `x = ${P2}`],
          solution: [
            `T = 1 / ${PWM_F} ≈ ${fmt(PWM_T, 3)} ms.`,
            `D = ${P2} / 255 ≈ ${fmt(P2 / 255, 3)}.`,
            `t_açık = ${fmt(P2 / 255, 3)} × ${fmt(PWM_T, 3)} ≈ ${fmt(P2_ON, 3)} ms.`,
          ],
          answer: `T ≈ ${fmt(PWM_T, 2)} ms; HIGH ≈ ${fmt(P2_ON, 2)} ms`,
          verify: [[P2_ON, (191 / 255) / 0.49, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Ortalama ${P3_V} V elde etmek için \`analogWrite\`’a hangi değer yazılmalıdır? Bu değerle gerçek ortalama ne olur?`,
          given: [`V_ort = ${P3_V} V`, 'V = 5 V'],
          solution: [
            `D = ${P3_V} / 5 = 0,4.`,
            `x = 0,4 × 255 = ${fmt(0.4 * 255, 1)} → ${P3_X}.`,
            `Gerçek ortalama: ${P3_X} / 255 × 5 = ${fmt((P3_X / 255) * 5, 3)} V.`,
          ],
          answer: `${P3_X} (≈ ${fmt((P3_X / 255) * 5, 2)} V)`,
          verify: [[P3_X, 102, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Mavi LED (V_F ≈ ${fmt(VF_B, 1)} V) 220 Ω üzerinden PWM pinine bağlı; pin iç direnci ≈ 25 Ω. Pin HIGH iken LED akımı nedir? \`analogWrite(9, ${P2})\` iken ortalama akım ne olur?`,
          given: ['V = 5 V', 'R = 220 Ω + 25 Ω', `V_F = ${fmt(VF_B, 1)} V`, `x = ${P2}`],
          solution: [
            `HIGH iken: I = (5 − ${fmt(VF_B, 1)}) / 245 ≈ ${fmt(P4_ION, 2)} mA.`,
            `Ortalama: I_ort = D · I = (${P2} / 255) × ${fmt(P4_ION, 2)} ≈ ${fmt(P4_IAVG, 2)} mA.`,
            'LED ya tam akımla yanar ya söner; ortalama akım (ve algılanan parlaklık) dolulukla orantılıdır.',
          ],
          answer: `Açıkken ≈ ${fmt(P4_ION, 1)} mA; ortalama ≈ ${fmt(P4_IAVG, 1)} mA`,
          verify: [[P4_IAVG, ((2 / 245) * 1000 * 191) / 255, 0.001]],
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Pin 9’daki LED’i 0’dan 255’e kadar yavaşça parlatan (“fade”) bir döngü yaz. Her adımda 5 ms beklenirse bir parlama ne kadar sürer?',
          solution: [
            'Kod: `for (int x = 0; x <= 255; x++) { analogWrite(9, x); delay(5); }`',
            `Adım sayısı: 0’dan 255’e 256 değer. Süre: 256 × 5 ms = ${FADE_MS} ms ≈ ${fmt(FADE_MS / 1000, 2)} s.`,
            'Geri sönmek için ikinci döngü: `for (int x = 255; x >= 0; x--) { … }`. Not: `x` değişkeni `byte` tanımlanırsa `x <= 255` hep doğru kalır ve döngü bitmez; `int` kullanılmalı.',
          ],
          answer: `for (x = 0..255) { analogWrite(9, x); delay(5); } ≈ ${fmt(FADE_MS / 1000, 2)} s`,
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Bir öğrenci LED’ini pin 7’ye bağlamış. `analogWrite(7, 100)` yazınca LED hiç yanmıyor, `analogWrite(7, 200)` yazınca tam parlak yanıyor; ara parlaklık elde edemiyor. Yorumla ve çöz.',
          solution: [
            'Uno’da pin 7 PWM pini değildir (~ işareti yok). Arduino bu durumda PWM üretemez; değeri dijital çıkışa çevirir: 128’in altı LOW, 128 ve üstü HIGH.',
            '100 < 128 → LOW (sönük); 200 ≥ 128 → HIGH (tam parlak). Gözlem tam olarak budur.',
            'Çözüm: LED’i ~ işaretli bir pine (3, 5, 6, 9, 10, 11) taşı ve kodu ona göre değiştir.',
          ],
          answer: 'Pin 7 PWM değil: <128 LOW, ≥128 HIGH. LED’i ~ pine (ör. 9) taşı.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `${M_V} V’luk bir DC motor, Arduino’nun PWM sinyaliyle sürülen bir MOSFET üzerinden çalıştırılıyor. \`analogWrite(9, ${M_X})\` iken motorun gördüğü ortalama gerilim nedir? Motor neden titremeden döner?`,
          given: [`V_motor = ${M_V} V`, `x = ${M_X}`],
          solution: [
            `D = ${M_X} / 255 ≈ ${fmt(M_X / 255, 3)}.`,
            `V_ort = ${fmt(M_X / 255, 3)} × ${M_V} ≈ ${fmt(M_VAVG, 2)} V. (MOSFET 12 V’u aç-kapa yapar; pin yalnız kontrol sinyali verir.)`,
            'Motorun mekanik ataleti ve sargı endüktansı hızlı aç-kapayı süzer; motor ortalama gerilime göre döner. Endüktif yük için motora ters paralel diyot konmalıdır.',
          ],
          answer: `≈ ${fmt(M_VAVG, 2)} V`,
          verify: [[M_VAVG, (200 * 12) / 255, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: `PWM çıkışından (${PWM_F} Hz) neredeyse düzgün bir DC gerilim elde etmek için R = ${RC_R / 1000} kΩ, C = ${fmt(RC_C * 1e6, 0)} µF’lık bir RC filtre öneriliyor. Kesim frekansını, ${PWM_F} Hz bileşeninin zayıflamasını ve zaman sabitini hesapla. Bu tasarımın zayıf yanı nedir, nasıl bir denge kurarsın?`,
          given: [`R = ${RC_R / 1000} kΩ`, `C = ${fmt(RC_C * 1e6, 0)} µF`, `f_PWM = ${PWM_F} Hz`],
          solution: [
            `f_c = 1 / (2π × ${RC_R} × ${RC_C}) ≈ ${fmt(RC_FC, 2)} Hz.`,
            `${PWM_F} Hz’te oran ≈ ${fmt(RC_G, 4)} (≈ f_c / f): dalgalanma çok iyi bastırılır.`,
            `Zaman sabiti τ = RC = ${fmt(RC_TAU, 1)} s; çıkış yeni değere ≈ 5τ = ${fmt(5 * RC_TAU, 1)} s’de oturur.`,
            'Zayıf yan: yavaş tepki (hızlı değişen bir “analog” sinyal üretilemez) ve 10 kΩ çıkış direnci (yük bağlanınca gerilim düşer). Denge: f_c’yi PWM frekansının ~1/10–1/100’ü seç; daha hızlı tepki ve iyi bastırma birlikte gerekiyorsa iki katlı RC ya da yüksek PWM frekansı kullan; yük için çıkışa tampon (op-amp izleyici) koy.',
          ],
          answer: `f_c ≈ ${fmt(RC_FC, 2)} Hz, ${PWM_F} Hz’te ≈ ${fmt(RC_G, 4)} kat, τ = ${fmt(RC_TAU, 1)} s; bedel yavaş tepki.`,
          verify: [[RC_G, RC_FC / PWM_F, 0.001], [RC_FC, 1.5915, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 3,
          q: 'Doluluk oranı %10’dan %50’ye, sonra %90’a çıkarılınca LED’in parlaklığı göze eşit adımlarla artıyor gibi görünmez; düşük doluluklardaki değişim çok daha belirgindir. Nedenini açıkla. Daha “doğal” görünen bir karartma için ne yapılır?',
          solution: [
            'LED’in yaydığı ortalama ışık doluluk oranıyla yaklaşık **doğrusal** artar; ama insan gözünün parlaklık algısı doğrusal değildir, yaklaşık logaritmik (ya da üstel bir eğriye uyan) bir algıdır.',
            'Göz karanlıkta küçük farkları çok iyi, parlakta zayıf ayırt eder: %10 → %20 büyük bir sıçrama gibi, %80 → %90 küçük bir fark gibi algılanır.',
            'Çözüm: **gama düzeltmesi**. Doluluk, istenen parlaklık seviyesinin bir kuvveti (ör. 2–2,5) olarak ya da bir tablodan seçilir: düşük seviyelerde küçük adımlar, yüksek seviyelerde büyük adımlar.',
          ],
          answer: 'Göz algısı doğrusal değil (yaklaşık logaritmik); gama düzeltmeli bir doluluk tablosu kullanılır.',
        },
        {
          kind: 'kod',
          diff: 3,
          q: 'A0’daki potansiyometreyle pin 9’daki LED’in parlaklığını ayarlayan programı yaz; ayrıca potansiyometre en alttayken (okunan < 20) LED tamamen sönsün. Hangi satırın neden gerektiğini açıkla.',
          solution: [
            'setup: `pinMode(9, OUTPUT);`',
            'loop: `int deger = analogRead(A0); int pwm = map(deger, 0, 1023, 0, 255); if (deger < 20) pwm = 0; analogWrite(9, pwm); delay(10);`',
            '`map` 0–1023’ü 0–255’e çevirir; `if` küçük gürültüleri (potansiyometrenin alt ucunda birkaç basamaklık oynama) yok sayıp kesin sönme sağlar (bir tür ölü bölge).',
          ],
          answer: 'analogRead → map → (deger < 20 ise 0) → analogWrite(9).',
        },
      ],
    },

    // ================================================================ 6.8
    {
      id: 'l6-seri',
      intro: [
        { h: 'UART: bitler tek telden' },
        { p: 'Seri haberleşmede (UART) baytlar bit bit, tek bir telden sırayla gönderilir. Gönderenin **TX** (transmit) ucu alıcının **RX** (receive) ucuna bağlanır, yani teller **çaprazlanır**; iki cihazın **GND**’leri birleştirilir. Uno’da 0 (RX) ve 1 (TX) numaralı pinler USB üzerinden bilgisayara da bağlıdır.' },
        { p: 'Her karakter bir **çerçeve** içinde gider: 1 başlangıç biti (0) + 8 veri biti (en düşük anlamlı bit önce) + 1 bitiş biti (1) = **10 bit**. İki taraf aynı hızda (**baud**, bit/s) çalışmalıdır.' },
        { formula: 'Bit süresi = 1 / baud        Bayt/s ≈ baud / 10', where: `Örnek: ${B96} baud → bit süresi ≈ ${fmt(T_BIT, 1)} µs, bir karakter ≈ ${fmt(T_CHAR, 2)} ms, saniyede ${B96 / 10} karakter.` },
        { table: { head: ['Baud', 'Bit süresi', 'Karakter süresi', 'Karakter/s'], rows: [2400, 9600, 57600, 115200].map((b) => [String(b), `${fmt(1e6 / b, 1)} µs`, `${fmt(10000 / b, 3)} ms`, String(b / 10)]) } },
        { h: 'Komut okumak' },
        { code: 'if (Serial.available() > 0) {\n  String komut = Serial.readStringUntil(\'\\n\');\n  komut.trim();                    // görünmeyen \\r ve boşlukları sil\n  if (komut == "ac") digitalWrite(9, HIGH);\n  else if (komut.startsWith("parlak ")) {\n    int x = komut.substring(7).toInt();\n    analogWrite(9, x);\n  }\n}' },
        { list: ['`Serial.begin(9600)`: hızı ayarla. `Serial.print` / `println`: yaz (println satır sonu ekler: \\r\\n).', '`Serial.available()`: tamponda bekleyen bayt sayısı; 0 ise okunacak veri yok.', '`readStringUntil(\'\\n\')`: satır sonuna kadar oku; `trim()`: baştaki/sondaki boşluk ve \\r karakterlerini sil; `toInt()`: metni sayıya çevir.'] },
        { box: 'mistake', text: '**Baud hızlarını farklı ayarlamak:** ekranda anlamsız işaretler çıkar. **TX’i TX’e bağlamak** ve **GND’yi birleştirmemek:** hiçbir şey gelmez. **trim() yazmamak:** satır sonunda kalan \\r yüzünden `komut == "ac"` yanlış çıkar. **Pin 0 ve 1’e başka şey bağlamak** haberleşmeyi bozar.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'İki Arduino’yu seri portla haberleştireceksin. TX, RX ve GND bağlantılarını nasıl yaparsın? Neden?',
          solution: [
            'Birinin **TX**’i diğerinin **RX**’ine, birinin **RX**’i diğerinin **TX**’ine (çapraz) bağlanır: bir tarafın konuştuğu tel, ötekinin dinlediği tel olmalıdır.',
            '**GND**’ler birleştirilir: gerilimler ortak bir referansa göre ölçülür; ortak toprak olmadan 0 ve 1 ayırt edilemez.',
            'İki tarafta da aynı baud hızı ayarlanır.',
          ],
          answer: 'TX ↔ RX çapraz, GND ortak, aynı baud.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `${B96} baud’da bir bitin süresi kaç µs’dir? Bir karakter (10 bitlik çerçeve) kaç ms sürer?`,
          given: [`${B96} baud`],
          solution: [
            `Bit süresi = 1 / ${B96} s ≈ ${fmt(T_BIT, 2)} µs.`,
            `Karakter = 10 × ${fmt(T_BIT, 2)} µs ≈ ${fmt(T_CHAR, 3)} ms.`,
          ],
          answer: `≈ ${fmt(T_BIT, 1)} µs; ≈ ${fmt(T_CHAR, 2)} ms`,
          verify: [[T_BIT, 104.1667, 0.001], [T_CHAR, 1.0417, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `${B115} baud’da saniyede en fazla kaç karakter gönderilebilir?`,
          given: [`${B115} baud`, 'Karakter başına 10 bit'],
          solution: [
            'Her karakter 1 başlangıç + 8 veri + 1 bitiş = 10 bit.',
            `${B115} / 10 = ${CPS115} karakter/s.`,
          ],
          answer: `${CPS115} karakter/s`,
          verify: [[CPS115, 11520, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Bilgisayar ${B96} baud’da \`${CMD}\` komutunu satır sonu karakteri (\\n) ile gönderiyor. Komutun tamamının iletilmesi ne kadar sürer?`,
          given: [`Metin: "${CMD}" + \\n`, `${B96} baud`],
          solution: [
            `Karakter sayısı: "${CMD}" ${CMD.length} karakter (boşluk dahil) + 1 satır sonu = ${CMD_N}.`,
            `Süre = ${CMD_N} × ${fmt(T_CHAR, 4)} ms ≈ ${fmt(CMD_MS, 2)} ms.`,
            'Bu süre insan için anlıktır, ama program `delay` ile meşgulse veri gelişi bu sürenin çok sonrasında fark edilebilir.',
          ],
          answer: `≈ ${fmt(CMD_MS, 1)} ms`,
          verify: [[CMD_MS, (11 * 10 * 1000) / 9600, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `'${CH}' karakterinin ASCII kodu ${CH_CODE}’dır. Bu karakter UART’ta gönderilirken teldeki 10 bitin sırası nedir? (Veri bitleri en düşük anlamlı bitten başlar.)`,
          given: [`'${CH}' = ${CH_CODE}`, 'Başlangıç 0, bitiş 1'],
          solution: [
            `${CH_CODE} ikili: ${CH_CODE.toString(2).padStart(8, '0')} (b7 … b0).`,
            `LSB önce: ${CH_BITS.join(' ')}.`,
            `Çerçeve: 0 (başlangıç) | ${CH_BITS.join(' ')} | 1 (bitiş).`,
          ],
          answer: `0 ${CH_BITS.join(' ')} 1`,
          verify: [[parseInt(CH_BITS.slice().reverse().join(''), 2), 66, 0.001]],
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Aşağıdaki kod parçası "parlak 40" komutunu nasıl çözümlüyor? Her satırın görevini açıkla. Gelen metin "parlak abc" olsaydı ne olurdu?',
          given: ['String komut = Serial.readStringUntil(\'\\n\');', 'komut.trim();', 'if (komut.startsWith("parlak ")) {', '  int x = komut.substring(7).toInt();', '  analogWrite(9, x);', '}'],
          solution: [
            '`readStringUntil(\'\\n\')`: satır sonuna kadar gelen karakterleri bir metne toplar ("parlak 40").',
            '`trim()`: sonda kalabilecek \\r ve boşlukları siler.',
            '`startsWith("parlak ")`: komutun türünü anlar. "parlak " 7 karakterdir (p-a-r-l-a-k-boşluk).',
            '`substring(7)`: 7. indisten sonrasını alır: "40". `toInt()`: 40 sayısına çevirir; `analogWrite(9, 40)` ile LED kısılır.',
            '"parlak abc": `toInt()` sayıya çevrilemeyen metinde 0 döndürür → LED söner. İyi bir program değeri 0–255 aralığında ve geçerli mi diye denetler.',
          ],
          answer: 'Satırı oku → trim → komut türünü tanı → 7. karakterden sonrasını sayıya çevir → PWM. "abc" → 0.',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Seri port ekranında “Merhaba” yerine “⸮⸮x⸮⸮” gibi anlamsız işaretler görünüyor. Kart çalışıyor, kablo sağlam. En olası neden nedir, nasıl doğrularsın?',
          solution: [
            'En olası neden **baud uyuşmazlığı**: kod `Serial.begin(9600)` derken seri monitör başka bir hıza (ör. 115 200) ayarlı ya da tersi.',
            'Alıcı bitleri yanlış zamanlarda örnekler; bit sınırlarını kaçırır ve her baytı başka bir karakter olarak yorumlar.',
            'Doğrulama: koddaki `Serial.begin` değerine bak ve seri monitörün hızını aynı yap; metin düzelirse sorun budur.',
          ],
          answer: 'Baud uyuşmazlığı; iki tarafın hızını eşitle.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Program `ac` komutunu bekliyor: `if (komut == "ac")`. Bilgisayar “Satır sonu: CR ve LF” ayarıyla `ac` gönderiyor ve program “Bilinmeyen komut” diyor. Kodda `trim()` yok. Neden böyle oluyor, iki farklı çözüm öner.',
          solution: [
            'Gönderilen baytlar: a, c, \\r (CR), \\n (LF). `readStringUntil(\'\\n\')` \\n’e kadar okur ve onu atar; metin "ac\\r" olur.',
            '"ac\\r" ile "ac" aynı değildir (görünmeyen bir karakter fazla): karşılaştırma yanlış çıkar.',
            'Çözüm 1: okuduktan sonra `komut.trim();` yaz (baştaki/sondaki boşluk ve \\r silinir).',
            'Çözüm 2: seri monitörde satır sonu ayarını yalnız “Yeni satır” (LF) yap. Kod tarafındaki çözüm daha sağlamdır, çünkü farklı terminaller farklı satır sonu gönderir.',
          ],
          answer: 'Metnin sonunda \\r kalıyor ("ac\\r" ≠ "ac"); trim() ekle ya da yalnız LF gönder.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Bir program sıcaklığı \`Serial.println("${LOG_LINE}")\` biçiminde yazıyor (println sona \\r\\n ekler). ${B96} baud’da saniyede 10 ölçüm ve 100 ölçüm gönderilirse seri hattın kapasitesinin yüzde kaçı kullanılır? Ne sonuç çıkarırsın?`,
          given: [`Satır: "${LOG_LINE}" + \\r\\n`, `${B96} baud`],
          solution: [
            `Satır uzunluğu: ${LOG_LINE.length} + 2 = ${LOG_N} karakter.`,
            `Kapasite: ${B96} / 10 = ${B96 / 10} karakter/s.`,
            `10 ölçüm/s: ${10 * LOG_N} karakter/s → %${fmt(LOG_USE10, 1)}.`,
            `100 ölçüm/s: ${100 * LOG_N} karakter/s → %${fmt(LOG_USE100, 1)}. Hat neredeyse dolu: gönderim tamponu dolar, \`Serial.print\` beklemeye başlar ve loop yavaşlar.`,
            'Sonuç: yüksek veri hızında baud’u artır (ör. 115 200) ya da daha kısa mesaj gönder.',
          ],
          answer: `10/s: %${fmt(LOG_USE10, 1)}; 100/s: %${fmt(LOG_USE100, 1)} (hat dolmak üzere → baud artırılmalı)`,
          verify: [[LOG_USE100, 93.75, 0.001], [LOG_USE10, 9.375, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Seri porttan bir RGB LED’i (pinler 9, 10, 11) kontrol eden bir komut dili tasarla. Örneğin `rgb 255 0 128` rengi ayarlasın, `kapat` hepsini söndürsün. Komut biçimini, ayrıştırma adımlarını ve hatalı girişe karşı alınacak önlemleri yaz.',
          solution: [
            'Biçim: her komut bir satır; ilk kelime komut adı, ardından boşlukla ayrılmış parametreler. `rgb R G B` (her biri 0–255), `kapat`, `yardim`.',
            'Okuma: `if (Serial.available())` → `readStringUntil(\'\\n\')` → `trim()`.',
            'Ayrıştırma: `startsWith("rgb ")` ise boşlukların yerini `indexOf(\' \')` ile bul, üç parçayı `substring` + `toInt()` ile al; `analogWrite(9, r); analogWrite(10, g); analogWrite(11, b);`.',
            'Önlemler: parametre sayısını denetle (eksikse “Hata: 3 sayı gerekli”), her değeri 0–255 aralığına sınırla (`constrain`), tanınmayan komutta “Bilinmeyen komut” yaz, her başarılı komuttan sonra onay mesajı gönder (“RGB = 255,0,128”).',
            'Değerlendirme: tutarlı biçim, trim, doğru ayrıştırma, aralık denetimi ve geri bildirim.',
          ],
          answer: 'Satır tabanlı “komut + parametre” biçimi; trim, indexOf/substring/toInt ile ayrıştır, constrain ve hata mesajlarıyla doğrula.',
        },
      ],
    },

    // ================================================================ 6.9
    {
      id: 'l6-kesme',
      intro: [
        { h: 'Yoklama mı, kesme mi?' },
        { p: '**Yoklama (polling):** `loop()` içinde girişi düzenli aralıklarla okumak. Program `delay` ile beklerken gelen kısa bir darbe iki okuma arasına düşüp kaçabilir. **Kesme (interrupt):** donanım, pinde olay olduğu **anda** ana programı durdurur, küçük bir fonksiyonu (**ISR**) çalıştırır, sonra kaldığı yerden devam eder.' },
        { formula: 'attachInterrupt(digitalPinToInterrupt(2), isr, FALLING)', where: 'Uno’da bu yolla kesme üreten pinler **2 ve 3**’tür. Modlar: **RISING** (LOW → HIGH), **FALLING** (HIGH → LOW), **CHANGE** (her geçiş). ISR parametre almaz, değer döndürmez; onu sen çağırmazsın, donanım çağırır.' },
        { p: `Yoklamanın kısa bir darbeyi görme olasılığı yaklaşık **darbe süresi / okuma aralığı**dır: ${K_POLL} ms’de bir bakan program ${K_PULSE} ms’lik darbeyi ancak %${fmt(K_CHANCE, 0)} olasılıkla görür. Kesme ise kenarda hemen tetiklenir.` },
        { h: 'ISR kuralları' },
        { list: ['Kısa ve hızlı olmalı: `delay()` ve uzun `Serial.print` kullanma. ISR çalışırken ana program ve diğer kesmeler bekler.', 'ISR ile ana programın paylaştığı değişkenler **`volatile`** tanımlanmalı: derleyici değeri bir kez okuyup saklamasın, her seferinde bellekten okusun.', 'Ana iş `loop()`’ta yapılır; ISR yalnızca olayı kaydeder (sayaç artır, bayrak kur).'] },
        { code: 'volatile int sayac = 0;\n\nvoid say() { sayac++; }          // ISR\n\nvoid setup() {\n  pinMode(2, INPUT_PULLUP);\n  attachInterrupt(digitalPinToInterrupt(2), say, FALLING);\n}' },
        { h: 'Döner enkoder' },
        { p: 'Enkoder döndükçe CLK ve DT çıkışlarında 90° kaymalı iki kare dalga üretir. **CLK düşerken DT’nin seviyesi yönü verir:** DT farklıysa (1) saat yönü, aynıysa (0) ters yön.' },
        { box: 'mistake', text: '**ISR içinde `delay()` ya da uzun yazdırma**, **yanlış pine kesme bağlamak** (Uno’da 2 ve 3 dışı) ve **`volatile` yazmayı unutmak** (program çoğu zaman çalışır, bazen çalışmaz). Gerçek mekanik enkoder ve butonlar zıplar: bir tık birkaç kesme üretebilir; küçük bir kondansatör ya da yazılımda zaman filtresi gerekir.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Yoklama ile kesme arasındaki farkı günlük hayattan bir benzetmeyle açıkla. Hangi durumda kesme gereklidir?',
          solution: [
            'Yoklama: misafir beklerken her beş dakikada bir kapıya gidip bakmak. Boşuna yorulursun ve misafir iki bakış arasında gelip gidebilir.',
            'Kesme: kapı zilinin çalmasını beklemek. Zil seni tam o anda çağırır; sen de başka işini yapmaya devam edebilirsin.',
            'Kesme; çok kısa süren ya da kaçırılmaması gereken olaylarda (enkoder tıkları, hız sensörü darbeleri, acil durdurma) gereklidir. Yavaş bir buton için yoklama genellikle yeterlidir.',
          ],
          answer: 'Yoklama = arada bir bakmak (kaçırabilir); kesme = zil (anında). Kısa/kritik olaylarda kesme.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Bir program pini okuyup \`delay(${K_POLL})\` ile bekliyor. Pinde rastgele anlarda ${K_PULSE} ms süren LOW darbeleri oluşuyor. Programın bir darbeyi görme olasılığı yaklaşık yüzde kaçtır?`,
          given: [`Okuma aralığı ≈ ${K_POLL} ms`, `Darbe = ${K_PULSE} ms`],
          solution: [
            'Program yalnızca okuma anlarında pine bakar; arada kördür.',
            `Darbe görülürse bir okuma anı ${K_PULSE} ms’lik pencereye düşmüştür. Olasılık ≈ ${K_PULSE} / ${K_POLL} = %${fmt(K_CHANCE, 0)}.`,
            'Yani darbelerin yaklaşık onda dokuzu kaçar; kesme bu sorunu çözer.',
          ],
          answer: `≈ %${fmt(K_CHANCE, 0)}`,
          verify: [[K_CHANCE, 10, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Bir enkoder turda ${E_TICKS} tık üretiyor ve saniyede ${E_RPS} tur çevriliyor. Tıklar arası süre ne kadar? 100 ms’de bir yoklayan bir program her okuma aralığında kaç tık kaçırma riskiyle karşılaşır?`,
          given: [`${E_TICKS} tık/tur`, `${E_RPS} tur/s`, 'Yoklama aralığı 100 ms'],
          solution: [
            `Saniyedeki tık: ${E_TICKS} × ${E_RPS} = ${E_PER_S}.`,
            `Tıklar arası: 1000 / ${E_PER_S} ≈ ${fmt(E_GAP, 1)} ms.`,
            `100 ms içinde ≈ ${fmt(E_PER_POLL, 1)} tık gelir; yoklama bunlardan en fazla birini görebilir, yani aralık başına ≈ ${fmt(E_PER_POLL - 1, 1)} tık kaybolur.`,
          ],
          answer: `≈ ${fmt(E_GAP, 1)} ms; 100 ms’de ≈ ${fmt(E_PER_POLL, 1)} tık (çoğu kaçar)`,
          verify: [[E_GAP, 1000 / 72, 0.001], [E_PER_POLL, 7.2, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Enkoder programında \`analogWrite(9, seviye * 25)\` kullanılıyor; seviye 0–10 arası. Seviye ${E_LVL} iken doluluk oranı nedir? En yüksek seviyede LED %100’e ulaşır mı?`,
          given: [`seviye = ${E_LVL}`, 'Üst sınır 10'],
          solution: [
            `PWM değeri: ${E_LVL} × 25 = ${E_PWM}; doluluk = ${E_PWM} / 255 ≈ %${fmt(E_D, 1)}.`,
            `Seviye 10: 250 → 250 / 255 ≈ %${fmt((250 / 255) * 100, 1)}. %100’e ulaşmaz (255 gerekir).`,
          ],
          answer: `≈ %${fmt(E_D, 1)}; en üstte ≈ %${fmt((250 / 255) * 100, 0)} (tam %100 değil)`,
          verify: [[E_D, (100 / 255) * 100, 0.001]],
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Pin 3’e bağlı bir butonun (INPUT_PULLUP) basılma sayısını kesmeyle sayan ve sayıyı her saniye seri porta yazan programı yaz.',
          solution: [
            'Global: `volatile unsigned int basma = 0;`',
            'ISR: `void basildi() { basma++; }` (kısa, beklemesiz).',
            'setup: `Serial.begin(9600); pinMode(3, INPUT_PULLUP); attachInterrupt(digitalPinToInterrupt(3), basildi, FALLING);` (pull-up’lı butonda basış HIGH → LOW).',
            'loop: `Serial.println(basma); delay(1000);` (yazdırma ISR’de değil loop’ta).',
            'Not: mekanik buton zıplarsa tek basış birden fazla sayılabilir; gerekirse ISR’de son kesmeden bu yana geçen süre `millis()` ile kontrol edilir.',
          ],
          answer: 'volatile sayaç, ISR’de yalnız artır, FALLING ile pin 3’e bağla, loop’ta yazdır.',
        },
        {
          kind: 'kavram',
          diff: 2,
          q: '`volatile` anahtar kelimesi ne işe yarar? ISR’de değiştirilen bir değişken `volatile` tanımlanmazsa ne tür bir hata ortaya çıkabilir?',
          solution: [
            'Derleyici, `loop()` içinde hiç değişmiyor görünen bir değişkeni hızlandırmak için bir kez okuyup işlemci yazmacında tutabilir.',
            'ISR değişkeni “gizlice” bellekte değiştirdiğinde loop eski kopyayı kullanmaya devam eder: sayaç artmıyor gibi görünür ya da `while (!bayrak)` döngüsü hiç bitmez.',
            '`volatile`, “bu değişken senin görmediğin bir yerde değişebilir, her erişimde bellekten oku” demektir.',
            'Hata sinsi bir hatadır: derleme ayarına ve kodun geri kalanına göre bazen ortaya çıkar, bazen çıkmaz.',
          ],
          answer: 'Her erişimde bellekten okumayı zorlar; yoksa loop değişkenin eski kopyasını görebilir.',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Bir öğrencinin ISR’si şöyle: `void say() { sayac++; Serial.println(sayac); delay(100); }`. Hızlı çevrilen enkoderde sayım kaçıyor, kart zaman zaman donuyor. Bu ISR’yi değerlendir ve düzelt.',
          solution: [
            '`delay()` zaman sayacına dayanır; o sayaç da kesmeyle güncellenir. ISR içinde kesmeler kapalı olduğundan gerçek kartta `delay` beklendiği gibi çalışmaz ve kart takılabilir.',
            '`Serial.println` seri gönderim tamponu doluysa kesmeyle boşalmasını bekler; ISR içinde bu da kilitlenmeye yol açabilir.',
            'ISR uzun sürdükçe yeni kenarlar beklemede kalır ya da kaybolur: hızlı enkoderde sayım kaçar.',
            'Düzeltme: ISR’de yalnız `sayac++;` kalsın; yazdırma ve bekleme `loop()`’a taşınsın; `sayac` volatile tanımlansın.',
          ],
          answer: 'ISR’de delay ve Serial yasak; yalnız sayacı artır, yazdırmayı loop’a taşı.',
        },
        {
          kind: 'kod',
          diff: 3,
          q: 'Enkoderin CLK ucu pin 2’de (kesme, FALLING), DT ucu pin 4’te. CLK düşerken DT = 1 ise saat yönü (seviye artar), DT = 0 ise ters yön (seviye azalır). Seviye 0–10 arasında kalsın. ISR’yi yaz.',
          solution: [
            'Global: `volatile int seviye = 0;`',
            'ISR: `void donus() { if (digitalRead(4) == HIGH) { if (seviye < 10) seviye++; } else { if (seviye > 0) seviye--; } }`',
            'setup: `pinMode(2, INPUT_PULLUP); pinMode(4, INPUT_PULLUP); attachInterrupt(digitalPinToInterrupt(2), donus, FALLING);`',
            'Açıklama: CLK’nin düşen kenarında DT’nin seviyesi iki kare dalga arasındaki faz sırasını, yani yönü gösterir. Sınır denetimi ISR’de kısa bir karşılaştırmadır, sorun yaratmaz.',
          ],
          answer: 'ISR’de DT’yi oku: HIGH → seviye++ (≤ 10), LOW → seviye-- (≥ 0).',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Bir fanın hız çıkışı her turda ${FAN_PPR} darbe veriyor. Kesmeyle sayılan darbe sayısı 1 saniyede ${FAN_PULSES}. Fan saniyede kaç tur ve dakikada kaç tur (RPM) dönüyor? Darbeler arası süre nedir?`,
          given: [`${FAN_PPR} darbe/tur`, `${FAN_PULSES} darbe / 1 s`],
          solution: [
            `Tur/s = ${FAN_PULSES} / ${FAN_PPR} = ${FAN_RPS}.`,
            `RPM = ${FAN_RPS} × 60 = ${FAN_RPM}.`,
            `Darbeler arası: 1000 / ${FAN_PULSES} ≈ ${fmt(1000 / FAN_PULSES, 2)} ms. Bu kadar sık darbeyi \`delay\`’li bir yoklamayla saymak güvenilmezdir; kesme gerekir.`,
          ],
          answer: `${FAN_RPS} tur/s = ${FAN_RPM} RPM; ≈ ${fmt(1000 / FAN_PULSES, 1)} ms aralık`,
          verify: [[FAN_RPM, 4500, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Kesme kullanan bir devir ölçer (RPM metre) tasarla: sensör her turda bir darbe veriyor, sonuç her saniye seri porta yazılacak. ISR’nin, loop’un ve paylaşılan değişkenlerin yapısını anlat. 8 bitlik Uno’da çok baytlı bir `volatile` değişkeni loop’ta okurken hangi incelikli sorun çıkabilir, nasıl önlersin?',
          solution: [
            'ISR: `void darbe() { sayac++; }`; `sayac` → `volatile unsigned long` (ya da `unsigned int`). FALLING ya da RISING modu sensörün çıkışına göre seçilir.',
            'loop: `millis()` ile 1000 ms geçtiğinde sayacı al ve sıfırla, `rpm = adet * 60` hesapla, yazdır. `delay(1000)` yerine `millis()` kullanmak loop’u başka işler için serbest bırakır.',
            'İncelik: 8 bitlik işlemci 2 ya da 4 baytlık bir değişkeni tek komutta okuyamaz. Okuma ortasında kesme gelip değişkeni değiştirirse yarısı eski, yarısı yeni bir değer okunur (ör. 255 → 256 geçişinde 0 ya da 511 gibi saçma bir sayı).',
            'Önlem: okuma-sıfırlama işini kısa bir kritik bölgede yap: `noInterrupts(); unsigned long adet = sayac; sayac = 0; interrupts();`.',
            'Değerlendirme: ISR’nin kısalığı, volatile, millis tabanlı zamanlama, atomik okuma ve RPM formülü.',
          ],
          answer: 'ISR yalnız sayar; loop millis ile saniyede bir okur–sıfırlar (noInterrupts/interrupts arasında), RPM = adet × 60.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Kesmeyle sayılan mekanik bir enkoder, yavaşça bir tık çevrildiğinde seviyeyi bazen 1 yerine 2 ya da 3 artırıyor, bazen bir artırıp bir azaltıyor. Kod mantığı doğru. Bu davranışı yorumla ve çözüm öner.',
          solution: [
            'Mekanik kontaklar **zıplar**: bir tıkta CLK birkaç milisaniye içinde birkaç kez düşüp kalkar. Kesme her düşen kenarı yakaladığı için (yoklamanın aksine hiçbirini kaçırmaz) tek tık birkaç kesme üretir.',
            'Zıplama anında DT de kararsız olabilir; bu yüzden bazen yanlış yön okunur ve sayı bir artıp bir azalır.',
            'Donanım çözümü: CLK ve DT’ye küçük RC filtre (ör. 10 kΩ + 10–100 nF), gerekirse Schmitt tetiklemeli tampon.',
            'Yazılım çözümü: ISR’de `micros()`/`millis()` ile son geçerli kesmeden bu yana birkaç ms geçmediyse kesmeyi yok say; ya da her iki kanalı birden izleyen durum makinesi (geçerli geçiş dizisi) kullan.',
          ],
          answer: 'Kontak zıplaması tek tıkta birden çok kesme üretiyor; RC filtre ya da zaman/durum tabanlı yazılım filtresi.',
        },
      ],
    },

    // ================================================================ 6.10
    {
      id: 'l6-sensor',
      intro: [
        { h: 'Ölçüm zinciri' },
        { p: 'Bir sensörle ölçüm bir zincirdir: **fiziksel büyüklük** (sıcaklık) → **sensör** (gerilime çevirir) → **ADC** (sayıya çevirir) → **yazılım** (birime çevirir) → **karar** (alarm, ekran). Bir halkadaki hata sonuca aynen taşınır.' },
        { p: '**LM35** sıcaklık sensörü °C başına **10 mV** verir (0 °C → 0 V, 25 °C → 0,25 V). En az yaklaşık 4 V besleme ister. Düz yüzü sana bakarken bacak sırası: +Vs, Vout, GND.' },
        { formula: 'T (°C) = okunan × (5 / 1023) × 100 = okunan × 500 / 1023', where: `**okunan**: analogRead değeri. Çözünürlük: 4,89 mV / 10 mV/°C ≈ ${fmt(L_RES, 2)} °C; yani bir ADC basamağı yaklaşık yarım derecedir.` },
        { table: { head: ['Sıcaklık', 'LM35 çıkışı', 'analogRead (≈)'], rows: [0, 20, 25, 40, 100].map((t) => [`${t} °C`, `${fmt(t / 100, 2)} V`, fmt(lmN(t), 0)]) } },
        { h: 'Eşik ve histerezis' },
        { p: 'En basit karar bir eşiktir: `if (sicaklik > 40) alarm yak; else söndür;`. Ama ölçüm eşiğin çevresinde gürültüyle oynarsa çıkış sürekli açılıp kapanır. **Histerezis** açma ve kapama eşiklerini ayırır (ör. ısıtıcı 20 °C altında açılır, 22 °C üstünde kapanır); arada durum değiştirilmez.' },
        { p: `İnce ölçüm için Uno’nun dahili **1,1 V** referansı (\`analogReference(INTERNAL)\`) kullanılabilir: basamak ${fmt((INT_REF * 1000) / ADC_MAX, 2)} mV → ${fmt(L_RES_INT, 2)} °C, ama ölçüm aralığı ${fmt(L_TMAX_INT, 0)} °C ile sınırlanır.` },
        { box: 'mistake', text: '**Tam sayı bölmesi:** `okunan * 5 / 1023` küsuratı atar; `5.0 / 1023.0` yaz. **LM35’i ters takmak** sensörü ısıtıp bozar. **3,3 V’tan beslemek** yetmez. **Tek eşikle karar vermek** röleyi/alarmı eşik çevresinde titretir.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Bir Arduino termometresinde “ölçüm zinciri”nin halkalarını sırayla yaz ve her halkanın neyi neye çevirdiğini belirt.',
          solution: [
            'Sıcaklık (fiziksel büyüklük) → **LM35**: sıcaklığı gerilime çevirir (10 mV/°C).',
            '→ **ADC**: gerilimi 0–1023 arası bir sayıya çevirir.',
            '→ **Yazılım**: sayıyı °C’ye çevirir (× 500 / 1023).',
            '→ **Karar/çıktı**: eşiğe göre alarm LED’i, ekran ya da seri port.',
          ],
          answer: 'Sıcaklık → LM35 (gerilim) → ADC (sayı) → yazılım (°C) → karar (alarm).',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '25 °C’ta LM35’in çıkışı kaç volttur? `analogRead(A0)` yaklaşık kaç okur?',
          given: ['10 mV/°C', 'T = 25 °C', 'Referans 5 V, 10 bit'],
          solution: [
            'V = 25 × 10 mV = 250 mV = 0,25 V.',
            `Okunan = 0,25 / 5 × 1023 ≈ ${fmt(L25, 2)} → yaklaşık ${Math.round(L25)}.`,
          ],
          answer: `0,25 V; ≈ ${Math.round(L25)}`,
          verify: [[L25, 0.05 * 1023, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `\`analogRead(A0)\` = ${L_N} (LM35, 5 V referans). Sıcaklık kaç °C’tır?`,
          given: [`okunan = ${L_N}`],
          solution: [
            `V = ${L_N} × 5 / 1023 ≈ ${fmt((L_N * 5) / 1023, 4)} V.`,
            `T = V / 0,01 = ${fmt(L_T, 2)} °C.`,
          ],
          answer: `≈ ${fmt(L_T, 1)} °C`,
          verify: [[L_T, L_N * 0.48876, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Bu termometrenin sıcaklık çözünürlüğü kaç °C’tır? Uno’nun dahili 1,1 V referansı kullanılırsa çözünürlük ve ölçülebilecek en yüksek sıcaklık ne olur?',
          given: ['5 V ve 1,1 V referans', '10 bit', '10 mV/°C'],
          solution: [
            `5 V: basamak = 5000 / 1023 ≈ ${fmt(LSB_MV, 2)} mV → ${fmt(LSB_MV, 2)} / 10 ≈ ${fmt(L_RES, 3)} °C.`,
            `1,1 V: basamak = 1100 / 1023 ≈ ${fmt((INT_REF * 1000) / ADC_MAX, 3)} mV → ≈ ${fmt(L_RES_INT, 3)} °C (yaklaşık ${fmt(L_RES / L_RES_INT, 1)} kat ince).`,
            `Bedel: giriş 1,1 V’u geçemez → en çok 1,1 V / 10 mV = ${fmt(L_TMAX_INT, 0)} °C.`,
          ],
          answer: `5 V: ≈ ${fmt(L_RES, 2)} °C; 1,1 V: ≈ ${fmt(L_RES_INT, 2)} °C, en çok ${fmt(L_TMAX_INT, 0)} °C`,
          verify: [[L_RES, 0.48876, 0.001], [L_RES_INT, 0.10753, 0.001]],
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'LM35’i okuyup sıcaklığı seri porta yazan programa, sıcaklık 40 °C’ı geçince pin 13’teki alarm LED’ini yakan, aksi hâlde söndüren kısmı ekle. Tam `loop()` fonksiyonunu yaz.',
          solution: [
            '`int okunan = analogRead(A0);`',
            '`float sicaklik = okunan * 5.0 / 1023.0 * 100.0;`',
            '`Serial.print("Sicaklik: "); Serial.println(sicaklik);`',
            '`if (sicaklik > 40) digitalWrite(13, HIGH); else digitalWrite(13, LOW);`',
            '`delay(500);` — else kolu şarttır; yoksa LED bir kez yandıktan sonra sıcaklık düşse de sönmez.',
          ],
          answer: 'Oku → float °C → yazdır → if (> 40) HIGH else LOW → delay.',
        },
        {
          kind: 'kod',
          diff: 2,
          q: `Bir öğrenci sıcaklığı \`int t = okunan * 5 / 1023 * 100;\` ile hesaplıyor. okunan = ${L_N} iken t kaç çıkar? Gerçek sıcaklık nedir? Hatayı açıkla ve düzelt.`,
          given: [`okunan = ${L_N}`],
          solution: [
            `Soldan sağa tam sayı işlemi: ${L_N} × 5 = ${L_N * 5}; ${L_N * 5} / 1023 = ${Math.trunc((L_N * 5) / 1023)} (küsurat atılır); × 100 = ${L_INTBUG}.`,
            `Gerçek: ≈ ${fmt(L_T, 1)} °C.`,
            'Hata: bölme tam sayıyla yapıldığı için 1’den küçük sonuç 0’a düşüyor; sıcaklık yalnızca 0, 100, 200… gibi kaba adımlarla çıkabilir.',
            'Düzeltme: `float t = okunan * 5.0 / 1023.0 * 100.0;` (ya da `okunan * 500.0 / 1023.0`).',
          ],
          answer: `t = ${L_INTBUG} (yanlış), gerçek ≈ ${fmt(L_T, 1)} °C → ondalıklı sabitlerle (5.0, 1023.0) hesapla.`,
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Alarm eşiği 40 °C. Ortam sıcaklığı 40 °C civarında sabitlenince alarm LED’i saniyede birkaç kez yanıp sönmeye başlıyor. Ölçümler 39,6 ile 40,1 °C arasında oynuyor. Yorumla ve çözüm öner.',
          solution: [
            `Okuma, ADC basamağı (≈ ${fmt(L_RES, 2)} °C) ve elektriksel gürültü yüzünden eşiğin iki yanında gidip geliyor. Tek eşikli koşul her geçişte durumu değiştiriyor.`,
            'Bu bir arıza değil, tek eşikli kontrolün doğal sonucudur; röle ya da kompresör sürülseydi kısa sürede yıpranırdı.',
            'Çözüm: **histerezis**, ör. 40 °C’ı geçince yak, 38 °C’ın altına inince söndür; arada durumu koru. Ek olarak birkaç ölçümün ortalaması alınabilir.',
          ],
          answer: 'Gürültü + tek eşik = titreşim; histerezis (ör. 40 °C yak / 38 °C söndür) ve ortalama alma.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: `Bir akvaryum ısıtıcısını röleyle kontrol eden termostat tasarla: ısıtıcı ${H_ON} °C’ın altında açılsın, ${H_OFF} °C’ın üstünde kapansın. Programın mantığını (gerekli değişkenler dahil) yaz, neden tek eşik yerine iki eşik kullandığını ve ${H_ON}–${H_OFF} °C arasında ne olduğunu açıkla.`,
          solution: [
            'Değişken: `bool isitici = false;` (rölenin son durumu hatırlanır).',
            `loop: sıcaklığı oku; \`if (sicaklik < ${H_ON}) isitici = true; else if (sicaklik > ${H_OFF}) isitici = false;\`; \`digitalWrite(ROLE, isitici ? HIGH : LOW);\``,
            `${H_ON}–${H_OFF} °C arasında hiçbir koşul sağlanmaz; ısıtıcı **son durumunu korur**: ısınırken açık kalır ve ${H_OFF} °C’a kadar ısıtır, soğurken kapalı kalır ve ${H_ON} °C’a kadar bekler.`,
            'Gerekçe: tek eşikte gürültü rölenin saniyede birkaç kez açılıp kapanmasına yol açar; röle kontakları ve ısıtıcı yıpranır. 2 °C’lık bant gürültüden çok büyüktür.',
            'Ek: röle bobini pinden doğrudan değil bir transistör/röle modülüyle sürülür; sensör arızasına karşı (okuma 0 ya da çok yüksek) ısıtıcı kapatılır. Değerlendirme: bellek değişkeni, iki eşik, ara bölge davranışı, güvenlik.',
          ],
          answer: `İki eşik + durum değişkeni: < ${H_ON} °C aç, > ${H_OFF} °C kapat, arada son durumu koru.`,
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Termostattaki ${H_ON} °C ve ${H_OFF} °C eşikleri ADC değeri olarak yaklaşık kaçtır? Aradaki bant kaç ADC basamağına karşılık gelir? Bu bant gürültüye karşı yeterli midir?`,
          given: ['10 mV/°C', '5 V referans, 10 bit'],
          solution: [
            `${H_ON} °C → 0,${H_ON} V → ${fmt(lmN(H_ON), 2)}.`,
            `${H_OFF} °C → 0,${H_OFF} V → ${fmt(lmN(H_OFF), 2)}.`,
            `Bant: ${fmt(lmN(H_OFF) - lmN(H_ON), 2)} basamak (≈ 2 °C / ${fmt(L_RES, 2)} °C).`,
            'Tipik gürültü 1–2 basamaktır; ~4 basamaklık bant onu aşar, yeterlidir. Daha dar bir bant istenirse 1,1 V referansla çözünürlük artırılabilir.',
          ],
          answer: `≈ ${fmt(lmN(H_ON), 0)} ve ≈ ${fmt(lmN(H_OFF), 0)}; bant ≈ ${fmt(lmN(H_OFF) - lmN(H_ON), 1)} basamak`,
          verify: [[lmN(H_OFF) - lmN(H_ON), 2 / L_RES, 0.001], [lmN(H_ON), 40.92, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Sensör tam 30 °C’ta tutuluyor ama seri portta 29,81 ve 30,30 °C değerleri sırayla görünüyor; arada başka değer yok. Bu iki sayının nereden geldiğini açıkla. Ölçümü daha kararlı göstermek için ne yaparsın?',
          solution: [
            `30 °C = 0,30 V → ${fmt(lmN(30), 2)} basamak. ADC tam sayı verir: ${Math.floor(lmN(30))} ya da ${Math.ceil(lmN(30))}.`,
            `${Math.floor(lmN(30))} → ${fmt(lmT(Math.floor(lmN(30))), 2)} °C; ${Math.ceil(lmN(30))} → ${fmt(lmT(Math.ceil(lmN(30))), 2)} °C. Gerçek değer iki basamağın arasında olduğundan küçük gürültüler okumayı ikisi arasında oynatır.`,
            `Bu, çözünürlüğün (≈ ${fmt(L_RES, 2)} °C) doğrudan sonucudur; sensör bozuk değildir.`,
            'Çözüm: birkaç ölçümün (ör. 16) ortalamasını al (gürültü azalır, ara değerler ortaya çıkar); gösterimi 0,5 °C’a yuvarla; ya da 1,1 V referans kullan.',
          ],
          answer: `ADC ${Math.floor(lmN(30))} ↔ ${Math.ceil(lmN(30))} arasında oynuyor (basamak ≈ 0,49 °C); ortalama al / yuvarla / 1,1 V referans.`,
          verify: [[lmT(61), 29.81, 0.001], [lmT(62), 30.3, 0.001]],
        },
      ],
    },

    // ================================================================ 6.11
    {
      id: 'l6-debug',
      intro: [
        { h: 'Üç tür hata' },
        { table: { head: ['Tür', 'Ne zaman ortaya çıkar', 'Örnek', 'Nasıl bulunur'], rows: [['Sözdizimi hatası', 'Program hiç başlamaz', 'Eksik `;` ya da parantez', 'Derleyici mesajındaki satır numarası'], ['Çalışma zamanı hatası', 'Çalışırken durur', 'Olmayan bir pine yazmak', 'Hata mesajı ve durduğu satır'], ['Mantık hatası', 'Çalışır ama yanlış sonuç verir', '`>` yerine `<` yazmak', 'Hata ayıklayıcı ya da yazdırma']] } },
        { p: 'İlk ikisinde bilgisayar yerini söyler. Mantık hatasında program kurallara uygundur; yalnızca istediğin şeyi yapmıyordur. Onu sen bulursun.' },
        { h: 'Hata ayıklayıcı (debugger)' },
        { list: ['**Kesme noktası (breakpoint):** program o satıra gelince, satır **henüz çalışmadan** durur.', '**Adım (F10):** bir sonraki satırı çalıştırıp yeniden durur.', '**Devam (F8):** bir sonraki kesme noktasına kadar çalışır.', 'Durunca tüm değişkenlerin o anki değerleri görülür. Donanım kesmesi (interrupt) ile karıştırma: adları benzer, işleri farklıdır.'] },
        { h: 'Yöntem' },
        { steps: ['Hatayı tekrarlanabilir hâle getir.', 'Şüpheli bölgeye kesme noktası koy.', 'Bakmadan önce değişkenin **ne olması gerektiğini** hesapla (tahmin).', 'Gerçek değerle karşılaştır; beklentiden **ilk saptığı** satır hatanın yeridir.', 'Tek seferde tek değişiklik yap ve yeniden dene.'] },
        { formula: 'En çok deneme sayısı ≈ log₂(satır sayısı)', where: 'Şüpheli bölgeyi her seferinde ortadan ikiye bölmek (“ikiye bölme” yöntemi): 64 satır → 6, 128 satır → 7 deneme.' },
        { h: 'Elle izleme' },
        { p: 'Aynı işi kâğıt üzerinde de yapabilirsin: her satırdan sonra değişkenlerin değerlerini bir tabloya yaz. Arduino’da `map` tam sayı döndürür (küsurat atılır), `5.0 / 1023.0` ise ondalıklı hesaplar.' },
        { box: 'mistake', text: '**Aynı anda birkaç şeyi değiştirmek** (hangisinin işe yaradığını bilemezsin), **bakmadan varsaymak** (“bu kesin doğru” dediğin yer çoğu zaman hatanın yeridir) ve **kesme noktasını unutmak** (program donmuş gibi görünür, oysa senin işaretinde bekliyordur).' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Sözdizimi, çalışma zamanı ve mantık hatası arasındaki farkı birer Arduino örneğiyle açıkla. Hangisini bulmak en zordur, neden?',
          solution: [
            'Sözdizimi: dilin kuralı bozulmuştur, program derlenmez. Örnek: `digitalWrite(13, HIGH)` sonunda `;` yok.',
            'Çalışma zamanı: program başlar ama çalışırken geçersiz bir işlem yapar. Örnek: olmayan bir pine yazmak (uygulamanın benzetiminde program durur; gerçek Uno’da bu tür hatalar çoğu zaman sessizce yanlış davranışa dönüşür).',
            'Mantık: program çalışır ama yanlış iş yapar. Örnek: `if (sicaklik < 40)` yazıp soğukta alarm vermek.',
            'En zoru mantık hatasıdır: hiçbir hata mesajı yoktur; programın ne yapması gerektiğini bilen sensin, farkı da sen bulmalısın.',
          ],
          answer: 'Sözdizimi derlenmez, çalışma zamanı çalışırken bozulur, mantık sessizce yanlış yapar (en zoru).',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Kesme noktası \`analogWrite\` satırında. \`deger\` = ${DG_N}. Program doğruysa \`parlaklik = map(deger, 0, 1023, 0, 255)\` kaç olmalı? Bir adım sonra \`volt = deger * 5.0 / 1023.0\` kaç olmalı?`,
          given: [`deger = ${DG_N}`],
          solution: [
            `parlaklik = ${DG_N} × 255 / 1023 = ${fmt((DG_N * 255) / 1023, 2)} → küsurat atılır: **${DG_PWM}**.`,
            `volt = ${DG_N} × 5,0 / 1023,0 ≈ **${fmt(DG_V, 3)}**.`,
            'Önce bu değerleri hesaplayıp sonra ekrandakilerle karşılaştırmak hatayı kaçırmamayı sağlar.',
          ],
          answer: `parlaklik = ${DG_PWM}, volt ≈ ${fmt(DG_V, 2)}`,
          verify: [[DG_PWM, 99, 0.001], [DG_V, 1.955, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${DG_LINES} satırlık bir programda hata tek bir satırda. Her denemede kesme noktasını şüpheli bölgenin ortasına koyup “buraya kadar değerler doğru mu?” diye bakarsan en fazla kaç denemede hatalı satırı bulursun?`,
          given: [`${DG_LINES} satır`],
          solution: [
            'Her deneme şüpheli bölgeyi yarıya indirir: değerler doğruysa hata aşağıda, yanlışsa yukarıdadır.',
            `${DG_LINES} → 64 → 32 → 16 → 8 → 4 → 2 → 1.`,
            `Bölme sayısı = log₂ ${DG_LINES} = ${DG_STEPS}. Baştan satır satır gitmek ${DG_LINES} adım sürebilirdi.`,
          ],
          answer: `En fazla ${DG_STEPS} deneme`,
          verify: [[DG_STEPS, 7, 0.001]],
        },
        {
          kind: 'kod',
          diff: 2,
          q: `Bir programda LED, potansiyometre biraz çevrilince bile tam parlak yanıyor. Kesme noktasında \`deger\` = ${DG_BAD_IN}, \`parlaklik\` = ${DG_BAD} görülüyor. İlgili satır: \`parlaklik = map(deger, 0, 255, 0, 1023);\`. Hatayı açıkla ve düzelt. Doğru değer kaç olmalıydı?`,
          given: [`deger = ${DG_BAD_IN}`, `parlaklik = ${DG_BAD}`],
          solution: [
            '`deger` 0–1023 aralığında makul: `analogRead` doğru çalışıyor. `parlaklik` 0–255 olmalıydı; 802 bu aralığın çok dışında: bozulma `map` satırında başlıyor.',
            `Tersten hesap: ${DG_BAD_IN} × 1023 / 255 ≈ ${fmt((DG_BAD_IN * 1023) / 255, 2)} → ${DG_BAD}. Giriş ve çıkış aralıkları **yer değiştirmiş**.`,
            `Düzeltme: \`parlaklik = map(deger, 0, 1023, 0, 255);\` → ${DG_BAD_IN} × 255 / 1023 ≈ ${fmt((DG_BAD_IN * 255) / 1023, 2)} → ${DG_GOOD}.`,
            '255’ten büyük değerler PWM için anlamsızdır; LED’in “hep tam parlak” görünmesinin nedeni budur.',
          ],
          answer: `Aralıklar ters; \`map(deger, 0, 1023, 0, 255)\` olmalı → ${DG_GOOD}`,
          verify: [[DG_BAD, 802, 0.001], [DG_GOOD, 49, 0.001]],
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Derleyici “expected \';\' before \'}\' token” hatasını 8. satır için veriyor, ama 8. satırda yalnızca `}` var. Neden? Hatayı nerede ararsın?',
          given: ['6:  digitalWrite(13, HIGH);', '7:  delay(500)', '8:  }'],
          solution: [
            'Derleyici bir ifadenin bittiğini ancak bir sonraki parçayı (burada `}`) görünce anlar. 7. satırdaki `delay(500)` ifadesi `;` olmadan biter, eksiklik 8. satırdaki `}`’da fark edilir.',
            'Bu yüzden derleyicinin gösterdiği satır, hatanın **fark edildiği** yerdir; asıl hata çoğu zaman **bir önceki** satırdadır.',
            'Düzeltme: 7. satırı `delay(500);` yap.',
          ],
          answer: 'Eksik `;` 7. satırda; derleyici bunu bir sonraki parçada (8. satır) fark ediyor.',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Kesme noktasını `parlaklik = map(deger, 0, 1023, 0, 255);` satırına koydun. Program durunca değişkenler tablosunda `parlaklik` = 0 görüyorsun, oysa `deger` = 600. Bir arkadaşın “map bozuk” diyor. Yorumla.',
          solution: [
            'Kesme noktası programı o satır **çalışmadan önce** durdurur. `parlaklik` henüz atanmamıştır; gördüğün 0, önceki değer ya da başlangıç değeridir.',
            'Doğru yöntem: bir **Adım (F10)** ilerle; satır çalışınca `parlaklik` = map(600, 0, 1023, 0, 255) = 149 olmalı.',
            'Ders: kanıtı yanlış okumak da hatadır; sonuca varmadan önce satırın çalışıp çalışmadığını bil.',
          ],
          answer: 'Satır henüz çalışmadı; bir adım ilerleyince 149 görülmeli.',
          verify: [[mapInt(600, 0, 1023, 0, 255), 149, 0.001]],
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Alarm programı: `if (sicaklik < 40) digitalWrite(13, HIGH); else digitalWrite(13, LOW);`. Oda sıcaklığında (25 °C) alarm yanıyor, 45 °C’ta sönüyor. Hangi tür hatadır? Hata ayıklayıcıyla nasıl doğrularsın, nasıl düzeltirsin?',
          solution: [
            'Program derleniyor ve çalışıyor ama yanlış iş yapıyor: **mantık hatası**. Karşılaştırma işareti ters.',
            'Doğrulama: `if` satırına kesme noktası koy; `sicaklik` ≈ 25 iken adım at ve programın HIGH koluna girdiğini gör. Beklenti “LOW koluna girmeli” idi; ilk sapma bu satır.',
            'Düzeltme: `if (sicaklik > 40)`.',
          ],
          answer: 'Mantık hatası (`<` yerine `>`); kesme noktası + adım ile hangi kola girdiğini gör.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Uygulama programının \`loop()\` sonunda \`delay(${DG_DELAY})\` var; döngünün geri kalanı ihmal edilebilecek kadar kısa. Döngü içindeki bir kesme noktasına saniyede kaç kez gelinir? Bu, hata ayıklamayı nasıl etkiler?`,
          given: [`Tur süresi ≈ ${DG_DELAY} ms`],
          solution: [
            `Tur/s = 1000 / ${DG_DELAY} = ${1000 / DG_DELAY}.`,
            `Devam (F8) tuşuna her basışta program yalnızca ≈ ${DG_DELAY} ms çalışıp yeniden durur.`,
            'Sonuç: hızlı değişen bir olayı gözlemek için kesme noktası yerine koşullu kontrol (ör. `if (deger > 900)` içine kesme noktası) ya da seri porta yazdırma daha kullanışlıdır.',
          ],
          answer: `${1000 / DG_DELAY} kez/s`,
          verify: [[1000 / DG_DELAY, 50, 0.001]],
        },
        {
          kind: 'kod',
          diff: 3,
          q: 'Aşağıdaki döngüyü elle izle: her turdan sonra `i` ve `s` değerlerini tabloya yaz. Sonuç kaçtır? Koşul yanlışlıkla `i < 5` yazılsaydı sonuç ne olurdu?',
          given: ['int s = 0;', 'for (int i = 1; i <= 5; i++) {', '  s += i * i;', '}'],
          solution: [
            'i = 1 → s = 1; i = 2 → s = 5; i = 3 → s = 14; i = 4 → s = 30; i = 5 → s = 55.',
            `Sonuç: s = ${SQ5} (1² + 2² + 3² + 4² + 5²).`,
            `\`i < 5\` olsaydı son tur (i = 5) çalışmazdı: s = ${SQ5X}. Bu klasik bir “bir eksik/bir fazla” (off-by-one) mantık hatasıdır.`,
          ],
          answer: `s = ${SQ5}; \`i < 5\` ile ${SQ5X}`,
          verify: [[SQ5, 55, 0.001], [SQ5X, 30, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Pin 9’daki LED potansiyometreye göre parlaklık değiştirmesi gerekirken hiç yanmıyor. Donanım ve yazılımı birlikte kapsayan, “ikiye bölme” mantığına dayalı bir hata ayıklama planı yaz. Her adımda neye bakacağını ve beklediğin değeri belirt.',
          solution: [
            '1) Hatayı tekrarla ve zinciri çiz: potansiyometre → A0 → `analogRead` → `map` → `analogWrite(9)` → direnç → LED → GND.',
            '2) Ortadan böl: `map` satırından sonra kesme noktası (ya da `Serial.println`). Potansiyometre ortadayken `deger` ≈ 511, `parlaklik` ≈ 127 bekle. Değerler doğruysa hata zincirin **sonrasında** (çıkış/donanım), yanlışsa **öncesinde**.',
            '3a) Değerler doğruysa: kodda `analogWrite(9, 255)` yazıp dene (yazılım şüphesini sıfırla). Yanmıyorsa donanım: LED yönü, direnç değeri, pin numarası (LED gerçekten 9’da mı, kodda 9 mu), GND bağlantısı. Multimetreyle pin 9–GND gerilimine bak (≈ 5 V bekle).',
            '3b) Değerler yanlışsa: `deger` hep 0 ya da 1023 ise potansiyometre bağlantısı (uçlar 5 V ve GND’de mi, orta uç A0’da mı); `deger` doğru ama `parlaklik` yanlışsa `map` aralıkları.',
            '4) Her adımda tek değişiklik yap, beklentiyi önceden yaz, ilk sapan noktada dur. Değerlendirme: zincir yaklaşımı, ölçülebilir beklentiler, yazılım–donanım ayrımı, tek değişiklik ilkesi.',
          ],
          answer: 'Zinciri çiz, ortadan böl (map sonrası değerler), sonra yazılım ya da donanım yarısında aynı yöntemle devam et.',
          verify: [[mapInt(511, 0, 1023, 0, 255), 127, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Çalışmayan bir programda bir öğrenci aynı anda üç satırı değiştiriyor ve program düzeliyor. “Tamam, sorun çözüldü” diyor. Bu yaklaşımı değerlendir; hangi riskleri taşır, nasıl yapılmalıydı?',
          solution: [
            'Hangi değişikliğin sorunu çözdüğü bilinmez; diğer iki değişiklik gereksiz olabilir ya da başka bir koşulda ortaya çıkacak yeni bir hata eklemiş olabilir.',
            'Sorunun **nedeni** anlaşılmadığı için benzer hata başka yerde tekrar edilebilir.',
            'Doğrusu: önce beklentiyi yaz, tek bir değişiklik yap, dene, sonucu kaydet. Gerekirse değişiklikleri tek tek geri alarak hangisinin etkili olduğunu bul.',
          ],
          answer: 'Neden bilinmez, gizli yeni hatalar olabilir; tek seferde tek değişiklik yapılmalı.',
        },
      ],
    },

    // ================================================================ 6.12
    {
      id: 'l6-rpi',
      intro: [
        { h: 'Arduino mu, Raspberry Pi mi?' },
        { table: { head: ['Özellik', 'Arduino Uno', 'Raspberry Pi 4'], rows: [['Tür', 'Mikrodenetleyici', 'Tek kartlı bilgisayar (Linux)'], ['İşlemci', '16 MHz, 8 bit', '1,5 GHz, 64 bit, 4 çekirdek'], ['Dil', 'C/C++', 'Python (ve diğerleri)'], ['GPIO gerilimi', '5 V', '**3,3 V** (5 V pini bozar)'], ['Analog giriş', 'Var (10 bit ADC)', 'Yok (harici ADC gerekir)'], ['Güçlü yanı', 'Kesin zamanlama, düşük güç', 'Ağ, ekran, kamera, ağır hesap']] } },
        { p: 'Arduino’da tek bir program çalışır; bir pini tam istediğin anda değiştirebilirsin. Pi’de programın, işletim sisteminin yönettiği birçok işten biridir; zamanlama milisaniyeler mertebesinde oynayabilir.' },
        { h: 'GPIO ve gpiozero' },
        { p: 'Pi’nin pinlerine **GPIO** denir. İki numaralandırma vardır: kart üzerindeki **fiziksel** bacak sırası ve işlemcideki **BCM** adı. `gpiozero` kütüphanesi BCM numarası kullanır: GPIO17 fiziksel 11. bacaktadır. Kütüphane parçaları nesnelerle temsil eder: `LED(17)`, `Button(2)`. `Button` varsayılan olarak dahili **pull-up** kullanır ve `is_pressed` basılıyken doğrudur (pin LOW olsa da).' },
        { code: 'from gpiozero import LED, Button\nfrom signal import pause\n\nled = LED(17)\nbuton = Button(2)\n\nbuton.when_pressed = led.on      # olay gelince çağrılır\nbuton.when_released = led.off\npause()                          # programı açık tut' },
        { h: 'Yoklama ve olay tabanlı kod' },
        { p: '**Yoklama:** `while True:` döngüsünde butona bakıp `sleep(0.02)` ile beklemek (Arduino’daki loop gibi). **Olay tabanlı:** bir olaya (`when_pressed`) fonksiyon bağlanır; olay gelince kütüphane fonksiyonu çağırır, işlemci boşuna döngü çevirmez. Not: `led.on` yazılır, `led.on()` değil: fonksiyonun kendisi verilir, sonucu değil.' },
        { box: 'warn', text: 'Raspberry Pi pinleri **3,3 V**’tur ve korumasızdır. 5 V’luk bir sinyal doğrudan bağlanmaz: gerilim bölücü ya da seviye dönüştürücü kullanılır. Pinlerden çekilebilecek akım da Uno’dakinden azdır (pin başına birkaç mA önerilir).' },
        { box: 'mistake', text: '**Fiziksel numara ile BCM numarasını karıştırmak:** `LED(11)` yazıp LED’i 11. bacağa takarsan yanmaz (11. bacak GPIO17’dir). **Pi’de `analogRead` aramak:** potansiyometre için MCP3008 gibi harici bir ADC gerekir.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Arduino Uno ile Raspberry Pi arasındaki temel farkları açıkla. Bir robotta motorları hassas zamanlamayla sürmek ve kamera görüntüsünü işlemek için hangisini kullanırsın?',
          solution: [
            'Arduino bir **mikrodenetleyici**dir: tek program, işletim sistemi yok, kesin ve tekrarlanabilir zamanlama, analog giriş var, düşük güç.',
            'Raspberry Pi bir **tek kartlı bilgisayardır**: Linux çalıştırır, çok daha güçlü işlemci, ağ, ekran, kamera; ama zamanlama işletim sistemi yüzünden oynayabilir, analog giriş yok, pinler 3,3 V.',
            'Robotta: motor ve sensör zamanlaması Arduino’ya, görüntü işleme Pi’ye verilir; ikisi seri port (UART) ya da benzeri bir hatla haberleşir.',
          ],
          answer: 'Arduino: gerçek zamanlı denetleyici; Pi: Linux bilgisayar. Motorlar → Arduino, kamera → Pi; birlikte kullanılır.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Raspberry Pi’nin GPIO17 pini (3,3 V) 220 Ω üzerinden kırmızı LED (V_F ≈ ${fmt(VF_R, 1)} V) sürüyor. LED akımı nedir? Aynı devre Uno’da (5 V) olsaydı akım ne olurdu?`,
          given: ['V = 3,3 V', 'R = 220 Ω', `V_F = ${fmt(VF_R, 1)} V`],
          solution: [
            `Pi: I = (3,3 − ${fmt(VF_R, 1)}) / 220 ≈ ${fmt(I_PI, 2)} mA.`,
            `Uno: I = (5 − ${fmt(VF_R, 1)}) / 220 ≈ ${fmt(I_BL, 2)} mA.`,
            'Pi’de LED daha sönük yanar; mavi/beyaz LED’ler (V_F ≈ 3 V) 3,3 V’ta çok az akımla, zar zor yanar.',
          ],
          answer: `Pi: ≈ ${fmt(I_PI, 1)} mA; Uno: ≈ ${fmt(I_BL, 1)} mA`,
          verify: [[I_PI, (1.4 / 220) * 1000, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `5 V çıkışlı bir sensörün sinyalini Pi’ye vermek için R1 = ${fmt(DV_R1 / 1000, 1)} kΩ (üstte) ve R2 = ${fmt(DV_R2 / 1000, 1)} kΩ (GND tarafında) ile gerilim bölücü yapılıyor. Pine kaç volt gelir? Güvenli mi?`,
          given: ['V_giriş = 5 V', `R1 = ${DV_R1} Ω`, `R2 = ${DV_R2} Ω`],
          solution: [
            'V_çıkış = V_giriş · R2 / (R1 + R2).',
            `V = 5 × ${DV_R2} / ${DV_R1 + DV_R2} ≈ ${fmt(DV_OUT, 2)} V.`,
            `${fmt(DV_OUT, 2)} V < 3,3 V ve Pi’nin HIGH eşiğinin rahatça üstünde: güvenli ve doğru okunur.`,
          ],
          answer: `≈ ${fmt(DV_OUT, 2)} V (güvenli)`,
          verify: [[DV_OUT, 5 - (5 * 1800) / 5100, 0.001]],
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Aşağıdaki yoklama programını olay tabanlı hâle getir. İki yaklaşımın farkını açıkla.',
          given: ['from gpiozero import LED, Button', 'from time import sleep', 'led = LED(17); buton = Button(2)', 'while True:', '    if buton.is_pressed: led.on()', '    else: led.off()', '    sleep(0.02)'],
          solution: [
            'Olay tabanlı: `from signal import pause` ekle; döngüyü sil ve `buton.when_pressed = led.on`, `buton.when_released = led.off`, en sonda `pause()` yaz.',
            '`led.on` (parantezsiz): fonksiyonun kendisi verilir; kütüphane olay gelince çağırır. `led.on()` yazılsaydı LED hemen bir kez yanar ve olaya `None` bağlanırdı.',
            '`pause()`: program bitip kapanmasın, olayları beklesin diye.',
            'Fark: yoklama işlemciyi saniyede 50 kez boşuna uyandırır ve 20 ms’den kısa olayları kaçırabilir; olay tabanlı kodda kütüphane pini izler ve yalnız değişimde fonksiyonu çağırır.',
          ],
          answer: 'when_pressed = led.on, when_released = led.off, pause(); işlemci boşuna döngü çevirmez.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Yoklama programı her ${PI_POLL} ms’de butona bakıyor. Saniyede kaç kez bakar? ${PI_PULSE} ms süren kısa bir darbeyi görme olasılığı yaklaşık yüzde kaçtır?`,
          given: [`Aralık ${PI_POLL} ms`, `Darbe ${PI_PULSE} ms`],
          solution: [
            `Bakış/s = 1000 / ${PI_POLL} = ${1000 / PI_POLL}.`,
            `Olasılık ≈ ${PI_PULSE} / ${PI_POLL} = %${fmt(PI_CHANCE, 0)}.`,
            'Bir insanın buton basışı (100 ms ve üstü) rahatça yakalanır; kısa sensör darbeleri için olay tabanlı yöntem ya da Arduino daha uygundur.',
          ],
          answer: `${1000 / PI_POLL} kez/s; ≈ %${fmt(PI_CHANCE, 0)}`,
          verify: [[PI_CHANCE, 25, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Bir öğrenci kodda `led = LED(11)` yazmış ve LED’i kartın 11 numaralı bacağına takmış. LED yanmıyor. Yorumla ve iki farklı düzeltme öner.',
          solution: [
            '`gpiozero` **BCM** numarasıyla çalışır: `LED(11)` GPIO11’i kastediyor. Kartın 11. **fiziksel** bacağı ise GPIO17’dir. Kod ile kablo farklı pinlerde.',
            'Düzeltme 1: kodu `LED(17)` yap (kablo yerinde kalsın).',
            'Düzeltme 2: LED’i GPIO11’in bulunduğu bacağa (fiziksel 23) taşı.',
            'Öneri: bağlantı tablosunda her pin için hem BCM hem fiziksel numarayı yaz.',
          ],
          answer: 'BCM ↔ fiziksel numara karışmış; LED(17) yaz ya da LED’i GPIO11 bacağına taşı.',
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'GPIO17’deki LED’i 200 ms yanık, 800 ms sönük olacak şekilde Python ile yanıp söndür: (a) `while True` + `sleep` ile, (b) gpiozero’nun `blink` metoduyla. Frekans ve doluluk nedir?',
          solution: [
            '(a) `from gpiozero import LED` / `from time import sleep` / `led = LED(17)` / `while True: led.on(); sleep(0.2); led.off(); sleep(0.8)`.',
            '(b) `led.blink(on_time=0.2, off_time=0.8)` ve ardından `pause()`; blink arka planda çalışır.',
            'T = 0,2 + 0,8 = 1 s → f = 1 Hz; doluluk = 0,2 / 1 = %20.',
            'Not: Python’da süreler saniye cinsindendir (Arduino’da `delay` milisaniye).',
          ],
          answer: 'on/sleep(0.2)/off/sleep(0.8) ya da blink(on_time=0.2, off_time=0.8); 1 Hz, %20.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Raspberry Pi ile bir potansiyometrenin konumunu okumak istiyorsun. Pi’de ADC olmadığı için 10 bitlik **MCP3008** (SPI, 3,3 V referans) kullanacaksın. Bağlantı planını, potansiyometrenin hangi gerilimle besleneceğini, çözünürlüğü ve okunan değeri gerilime çevirme formülünü yaz. Potansiyometreyi neden 5 V’tan beslemezsin?',
          solution: [
            'Bağlantı: MCP3008’in VDD ve VREF’i Pi’nin 3,3 V’una, AGND/DGND GND’ye; CLK, DOUT, DIN, CS uçları Pi’nin SPI pinlerine (SCLK, MISO, MOSI, CE0). Potansiyometre uçları 3,3 V ve GND’ye, orta uç CH0’a.',
            `Çözünürlük: 3300 mV / 1023 ≈ ${fmt(MCP_LSB, 2)} mV.`,
            'Gerilim: V = okunan × 3,3 / 1023. gpiozero’da `MCP3008(channel=0).value` 0–1 arası oran verir; V = value × 3,3.',
            'Potansiyometre 5 V’tan beslenirse orta uç 5 V’a çıkabilir; MCP3008’in girişi VREF/VDD’yi (3,3 V) aşar ve hem ölçüm taşar hem de çip ve Pi’nin SPI hattı zarar görebilir. Ortak toprak ve tek bir 3,3 V besleme en güvenli tasarımdır.',
            'Değerlendirme: SPI bağlantısı, 3,3 V besleme gerekçesi, çözünürlük ve dönüşüm formülü.',
          ],
          answer: `MCP3008’i ve potansiyometreyi 3,3 V’tan besle, SPI ile bağla; çözünürlük ≈ ${fmt(MCP_LSB, 2)} mV, V = okunan × 3,3 / 1023.`,
          verify: [[MCP_LSB, 3.2258, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `MCP3008 (10 bit, V_REF = 3,3 V) bir kanaldan ${MCP_N} okuyor. Giriş gerilimi kaç volttur? gpiozero’nun \`value\` özelliği bu durumda yaklaşık kaç verir?`,
          given: [`okunan = ${MCP_N}`, 'V_REF = 3,3 V', '10 bit (0–1023)'],
          solution: [
            `V = ${MCP_N} × 3,3 / 1023 ≈ ${fmt(MCP_V, 3)} V.`,
            `value = okunan / 1023 ≈ ${fmt(MCP_N / 1023, 3)} (oran); value × 3,3 aynı gerilimi verir.`,
          ],
          answer: `≈ ${fmt(MCP_V, 2)} V; value ≈ ${fmt(MCP_N / 1023, 2)}`,
          verify: [[MCP_V, (MCP_N / 1023) * 3.3, 0.001], [MCP_V, 1.6516, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Pi’de Python ile bir pini `while True: pin.on(); sleep(0.001); pin.off(); sleep(0.001)` ile anahtarlıyorsun. Osiloskopta periyot 2 ms civarında ama sürekli oynuyor; ara sıra birkaç ms’lik uzun darbeler görülüyor. Aynı iş Arduino’da kararlı. Yorumla.',
          solution: [
            'Pi’de program Linux’un yönettiği birçok işlemden biridir. İşletim sistemi zaman zaman işlemciyi başka işlere (ağ, disk, arayüz) verir; `sleep` yalnızca “en az bu kadar bekle” garantisi verir.',
            'Python yorumlayıcısının kendi yükü (çöp toplama vb.) de gecikmelere eklenir. Sonuç: periyotta titreşim (jitter) ve ara sıra uzun duraklamalar.',
            'Arduino’da işletim sistemi yoktur; tek program kesintisiz ve öngörülebilir çalışır.',
            'Çözüm: kesin zamanlama gereken işleri (PWM, adım motoru, hızlı darbe) Pi’nin donanım PWM’ine ya da yardımcı bir mikrodenetleyiciye ver; Pi üst düzey kararları versin.',
          ],
          answer: 'Linux çok görevli ve gerçek zamanlı değil; sleep yalnız “en az” bekler → jitter. Kesin zamanlama Arduino/donanım PWM’e.',
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Raspberry Pi’nin bir GPIO pinine 5 V verilirse ne olur? Neden? 5 V’luk bir modülün çıkışını Pi’ye bağlamanın güvenli yollarını say.',
          solution: [
            'Pi’nin GPIO’ları 3,3 V mantıkla çalışır ve 5 V toleranslı değildir. Pindeki koruma diyotları 3,3 V hattına doğru iletir; büyük akım akar, pin ve hatta işlemci kalıcı zarar görebilir.',
            'Güvenli yollar: (1) gerilim bölücü (ör. 1,8 kΩ + 3,3 kΩ) — tek yönlü, yavaş sinyaller için; (2) seviye dönüştürücü modül ya da entegre — çift yönlü hatlar (I²C) için; (3) modülü mümkünse 3,3 V’tan beslemek.',
          ],
          answer: 'Pin (ve işlemci) zarar görebilir; gerilim bölücü ya da seviye dönüştürücü kullanılır.',
        },
      ],
    },
  ],
};
