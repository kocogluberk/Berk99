// Soru Bankası — Seviye 8: Sensörler ve modüller
// Tüm sayılar aşağıdaki sabitlerden hesaplanır; metinler şablonla bu değerleri kullanır.
import { plot, sketch, sym } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
const big = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const c = (s) => '`' + s + '`';

// Ortak: Uno ADC'si ve Arduino map()
const ADC_MAX = 1023;
const VREF = 5;
const adcOf = (v) => Math.round((v / VREF) * ADC_MAX);
const amap = (x, a, b, cc, d) => Math.trunc(((x - a) * (d - cc)) / (b - a)) + cc;
const neg = (n) => (n < 0 ? '−' + big(-n) : big(n));
const wrap16 = (n) => ((((n + 32768) % 65536) + 65536) % 65536) - 32768;

// ====================================================================== 8.1 HC-SR04
const V_SES = 343; // m/s, 20 °C
const CM_US = V_SES / 1e4; // cm/µs
const DIV = 58;
const cmPhys = (us) => (us * CM_US) / 2;

const M1_T = 1740;
const M1_CM = Math.trunc(M1_T / DIV);
const M2_D = 150;
const M2_T = M2_D * DIV;
const M3_CM_A = 25;
const M3_CM_B = 70;
const M3_A = amap(M3_CM_A, 0, 100, 40, 600);
const M3_B = amap(M3_CM_B, 0, 100, 40, 600);
const M4_T = 35; // °C
const M4_D = 100;
const vSes = (t) => 331 + 0.6 * t;
const M4_V = vSes(M4_T);
const M4_ECHO = (2 * M4_D) / (M4_V / 1e4);
const M4_CM = Math.trunc(M4_ECHO / DIV);
const M5_MAX = 400;
const M5_T = M5_MAX * DIV;
const INT_MAX = 32767;
const M5_INT_CM = Math.floor(INT_MAX / DIV);
const M6_R1 = 1800;
const M6_R2 = 3300;
const M6_V = (5 * M6_R2) / (M6_R1 + M6_R2);
const M7_H = 120; // depo yüksekliği, cm
const M7_D = 45;
const M7_LVL = M7_H - M7_D;
const M7_PCT = (M7_LVL / M7_H) * 100;
const M8_V = 50; // cm/s
const M8_DT = 0.25; // s
const M8_ESIK = 20;
const M8_GO = M8_V * M8_DT;
const M8_WORST = M8_ESIK - M8_GO;

// ====================================================================== 8.2 LM35 + DHT11
const LM_MV = 10;
const S1_T = 50;
const S1_V = (S1_T * LM_MV) / 1000;
const S2_T = 27;
const S2_V = (S2_T * LM_MV) / 1000;
const S2_ADCX = (S2_V / VREF) * ADC_MAX;
const S2_ADC = adcOf(S2_V);
const S3_ADC = 62;
const S3_T = (S3_ADC * 500) / ADC_MAX;
const STEP_MV = (VREF / ADC_MAX) * 1000;
const STEP_C = STEP_MV / LM_MV;
const DHT_B = [52, 0, 23, 0];
const DHT_SUM = DHT_B.reduce((a, b) => a + b, 0) & 255;
const DHT_GOT = 77;
const OVF_ADC = 80;
const OVF_RAW = OVF_ADC * 500;
const OVF_WRAP = wrap16(OVF_RAW);
const OVF_BAD = Math.trunc(OVF_WRAP / ADC_MAX);
const OVF_OK = Math.trunc(OVF_RAW / ADC_MAX);
const LM_ACC = 0.5;
const LM_TOT = LM_ACC + STEP_C / 2;
const DHT_ACC = 2;

// ====================================================================== 8.3 PIR + LDR
const R_ALT = 10000;
const ldrV = (r, ralt = R_ALT) => (VREF * ralt) / (ralt + r);
const L1_R = 10000;
const L1_V = ldrV(L1_R);
const L2_R = 40000;
const L2_V = ldrV(L2_R);
const L2_ADCX = (L2_V / VREF) * ADC_MAX;
const L3_R = 2000;
const L3_V = ldrV(L3_R);
const L3_ADCX = (L3_V / VREF) * ADC_MAX;
const ESIK = 500;
const L4_R = (R_ALT * (ADC_MAX - ESIK)) / ESIK;
const L4_VE = (ESIK * VREF) / ADC_MAX;
const L5_RALT = 47000;
const L5_R = (L5_RALT * (ADC_MAX - ESIK)) / ESIK;
const P_HOLD = 5;
const P_LOOP = 0.2;

// ====================================================================== 8.4 LCD
const COLS = 16;
const ROWS = 2;
const A27 = 0x27;
const A3F = 0x3f;
const WORD_C = 'Arcyra';
const COL_C = Math.trunc((COLS - WORD_C.length) / 2);
const WORD_R = '25 C';
const COL_R = COLS - WORD_R.length;
const G_OLD = 'Nem: %100';
const G_NEW = 'Nem: %9';
const G_OUT = G_NEW + G_OLD.slice(G_NEW.length);
const ROW_INT = 'Sicaklik: 24 C';
const ROW_FLT = 'Sicaklik: 24.00 C';
const PCF_BASE = 0x20;
const PCF_A = 0b110; // A2=1, A1=1, A0=0
const PCF_ADDR = PCF_BASE + PCF_A;
const PAR_PINS = 6; // RS, E, D4–D7
const I2C_PINS = 2;

// ====================================================================== 8.5 servo + step
const pulse = (a) => 1 + a / 180;
const PERIOD = 20;
const SV1_A = 45;
const SV2_P = 1.75;
const SV2_A = (SV2_P - 1) * 180;
const SV3_A = 90;
const SV3_D = (pulse(SV3_A) / PERIOD) * 100;
const clampA = (a) => Math.min(Math.max(a, 30), 150);
const SV4_X1 = 700;
const SV4_X2 = 900;
const SV4_A1 = amap(SV4_X1, 0, ADC_MAX, 0, 180);
const SV4_A2 = amap(SV4_X2, 0, ADC_MAX, 0, 180);
const SPR = 2048;
const ST1_A = 270;
const ST1_N = Math.round((ST1_A / 360) * SPR);
const ST2_A = 100;
const ST2_N = Math.round((ST2_A / 360) * SPR);
const ST2_REAL = (ST2_N * 360) / SPR;
const ST2_RPM = 12;
const ST2_SEC = (ST2_N / SPR) * (60 / ST2_RPM);
const SW_STEPS = 181;
const SW_MS = 15;
const SW_SEC = (SW_STEPS * SW_MS) / 1000;
const PW_N = 3;
const PW_I = 0.5;
const PW_TOT = PW_N * PW_I;
const PW_P = 5 * PW_TOT;
const AW_HZ = 490;
const AW_MS = 1000 / AW_HZ;

// ====================================================================== 8.6 röle
const F_V = 12;
const F_I = 0.25;
const F_P = F_V * F_I;
const F_R = F_V / F_I;
const PIN_P = 5 * 0.02;
const LMP_V = 24;
const LMP_I = 2;
const LMP_P = LMP_V * LMP_I;
const R_CEK = 450;
const R_BIR = 400;
const adcV = (n) => (n * VREF) / ADC_MAX;
const I_COIL = 0.07;
const I_MQ = 0.15;
const I_UNO = 0.05;
const N_COIL = 2;
const I_TOT = N_COIL * I_COIL + I_MQ + I_UNO;
const HFE = 100;
const IB_MIN = I_COIL / HFE;
const IB_K = 5;
const IB = IB_MIN * IB_K;
const RB = (5 - 0.7) / IB;
const HYS_SEQ = [380, 420, 390, 360, 340, 380, 410];
const HYS_E = 400;
const HYS_B = HYS_E - 50;
const hysRun = (seq) => {
  let on = false;
  return seq.map((v) => {
    if (!on && v > HYS_E) on = true;
    else if (on && v < HYS_B) on = false;
    return on;
  });
};
const HYS_OUT = hysRun(HYS_SEQ);
const HYS_ON_N = HYS_OUT.filter(Boolean).length;

// ---------------------------------------------------------------------- şekiller
const echoPlot = plot({
  series: [{ fn: (cm) => (cm * DIV) / 1000, label: 'ECHO süresi (ms)' }],
  x0: 0, x1: 400, y0: 0, y1: 25,
  xlabel: 'Mesafe (cm)', ylabel: 'Süre (ms)',
  marks: [{ x: 100, y: 5.8, label: '100 cm → 5,8 ms' }],
});

function dividerFig(top, bottom) {
  let s = sym.text(120, 14, '5 V');
  s += sym.wire([[120, 20], [120, 30]]) + sym.resistor(120, 55, top, true);
  s += sym.wire([[120, 80], [120, 90]]) + sym.dot(120, 85) + sym.wire([[120, 85], [200, 85]]);
  s += sym.text(206, 89, 'çıkış', 'sk-al', 'start');
  s += sym.resistor(120, 115, bottom, true) + sym.ground(120, 140);
  return sketch(s, 300, 164);
}

const ldrPlot = plot({
  series: [{ fn: (r) => (ldrV(r * 1000) / VREF) * ADC_MAX, label: 'A0 okuması' }],
  x0: 0, x1: 60, y0: 0, y1: 1023,
  xlabel: 'LDR direnci (kΩ)', ylabel: 'analogRead',
  hlines: [{ y: ESIK, label: 'eşik 500' }],
});

const servoPlot = plot({
  series: [{ fn: pulse, label: 'darbe (ms)' }],
  x0: 0, x1: 180, y0: 0.8, y1: 2.2, xlabel: 'Açı (°)', ylabel: 'Darbe (ms)',
  marks: [{ x: 90, y: 1.5, label: '90° → 1,5 ms' }],
});

const hysPlot = plot({
  series: [{ pts: HYS_SEQ.map((v, i) => [i, v]), label: 'okuma' }],
  x0: 0, x1: HYS_SEQ.length - 1, y0: 300, y1: 450,
  xlabel: 'Ölçüm sırası', ylabel: 'analogRead',
  hlines: [{ y: HYS_E, label: 'çek: 400' }, { y: HYS_B, label: 'bırak: 350' }],
});

export default {
  level: 8,
  lessons: [
    // ================================================================ 8.1
    {
      id: 'l8-mesafe',
      intro: [
        { h: 'Ultrasonik mesafe ölçümü' },
        { p: 'HC-SR04 mesafeyi **zamanla** ölçer: insan kulağının duymadığı **40 kHz**’lik bir ses darbesi gönderir, ses engele çarpıp geri döner ve modül bu yankının ne kadar sürede geldiğini ECHO pininde bir HIGH darbesi olarak verir. Ses havada 20 °C’ta yaklaşık **343 m/s** (0,0343 cm/µs) hızla gider. Ölçülen süre **gidiş + dönüş** süresi olduğu için mesafe bulunurken ikiye bölünür.' },
        { steps: ['TRIG pinine **10 µs** HIGH darbe ver (öncesinde 2 µs LOW).', 'Modül 8 tane 40 kHz darbe yollar.', 'ECHO pini yankı dönene kadar HIGH kalır.', `${c('pulseIn(ECHO, HIGH)')} bu süreyi mikrosaniye (µs) olarak döndürür; sonucu ${c('long')} türünde sakla.`] },
        { formula: 'mesafe (cm) = süre (µs) / 58', where: 'Ses 1 µs’de 0,0343 cm gider. 1 cm’lik mesafe için ses 2 cm yol yapar: 2 / 0,0343 ≈ 58,3 µs. Yani her santimetre ECHO süresine ≈ 58 µs ekler.' },
        { fig: echoPlot, caption: 'Süre mesafeyle doğru orantılıdır; 400 cm’lik menzil sonunda bile ölçüm ≈ 23 ms sürer.' },
        { table: { head: ['Özellik', 'Tipik değer'], rows: [['Ölçüm aralığı', '2 – 400 cm'], ['Ses frekansı', '40 kHz'], ['Görüş konisi', '≈ 15°'], ['TRIG darbesi', '10 µs'], ['İki ölçüm arası', 'en az ≈ 60 ms'], ['ECHO seviyesi', '5 V']] } },
        { p: `Ölçümden sonra program **karar** verir: dersteki park sensörü ${c('delay(map(cm, 0, 100, 40, 600))')} ile engel yaklaştıkça bipleri sıklaştırır. ${c('map')} sonucu tam sayıdır, kesirli kısım atılır. ${c('pulseIn')} yankı gelmezse 0 döndürür; bu “0 cm” değil “ölçüm yok” demektir, bu yüzden koşullarda ${c('cm > 0')} denetimi yapılır.` },
        { box: 'mistake', text: 'Süreyi ikiye bölmeyi unutmak (÷29 kullanmak) her mesafeyi iki kat gösterir. ECHO çıkışı 5 V olduğundan 3,3 V’luk kartlara (ESP32, Raspberry Pi) **gerilim bölücüyle** bağlanmalıdır. Yumuşak (perde, kumaş) ya da eğik yüzeyler yankıyı yutar veya başka yöne yansıtır; sensör “çok uzak” ya da 0 okur.' },
        { box: 'note', text: 'Ses hızı sıcaklıkla değişir: v ≈ 331 + 0,6 · T (m/s). ÷58 sabiti yaklaşık 20 °C içindir; çok sıcak ya da soğuk ortamda birkaç yüzdelik hata oluşur.' },
        { recap: ['cm = µs / 58 (gidiş + dönüş).', 'Sıra: TRIG’e 10 µs darbe → pulseIn(ECHO, HIGH).', '0 sonucu “yankı yok” demektir.', 'Menzil 2–400 cm; ölçümler arası ≥ 60 ms.', 'ECHO 5 V’tur; 3,3 V kartta bölücü gerekir.'] },
      ],
      questions: [
        {
          kind: 'hesap', diff: 1,
          q: `${c('pulseIn(ECHO, HIGH)')} ${M1_T} µs döndürdü. Dersteki ${c('sure / 58')} hesabına göre engel kaç santimetre uzaktadır?`,
          given: [`süre = ${M1_T} µs`, 'cm = süre / 58'],
          hint: 'Süreyi 58’e böl; long bölmesi kesirli kısmı atar.',
          solution: [`Formül: cm = süre / 58.`, `${M1_T} / ${DIV} = ${fmt(M1_T / DIV, 1)} → tam sayı bölmesi: ${M1_CM}.`, `Denetim: ses hızıyla d = t · v / 2 = ${M1_T} · 0,0343 / 2 ≈ ${fmt(cmPhys(M1_T), 1)} cm; iki yol uyuşuyor.`],
          answer: `${M1_CM} cm`,
          verify: [[M1_CM, cmPhys(M1_T), 0.01]],
        },
        {
          kind: 'hesap', diff: 1,
          q: `Engel sensörden ${M2_D} cm uzakta. ECHO pini kaç mikrosaniye (ve kaç milisaniye) HIGH kalır?`,
          given: [`mesafe = ${M2_D} cm`, '1 cm ↔ 58 µs'],
          solution: [`süre = mesafe · 58 = ${M2_D} · ${DIV} = ${big(M2_T)} µs.`, `Milisaniyeye çevir: ${big(M2_T)} / 1000 = ${fmt(M2_T / 1000, 1)} ms.`, `Fizikle denetim: 2 · ${M2_D} cm / 0,0343 cm/µs ≈ ${big(2 * M2_D / CM_US)} µs (fark %1’in altında).`],
          answer: `≈ ${big(M2_T)} µs = ${fmt(M2_T / 1000, 1)} ms`,
          verify: [[M2_T, (2 * M2_D) / CM_US, 0.01]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'Formüldeki **58** sayısını ses hızından türet. Neden 2 ile çarpma (ya da bölme) işin içine giriyor? Ses hızı 343 m/s yerine 331 m/s (0 °C) olsaydı bölen kaç olurdu?',
          hint: 'Önce 343 m/s’yi cm/µs’ye çevir.',
          solution: ['343 m/s = 34 300 cm / 1 000 000 µs = 0,0343 cm/µs.', 'Engel d cm uzaktaysa ses gidip döndüğü için 2d cm yol alır: t = 2d / 0,0343.', `d = t / (2 / 0,0343) = t / ${fmt(2 / CM_US, 1)} ≈ t / 58.`, `0 °C’ta: 2 / 0,0331 ≈ ${fmt(2 / 0.0331, 1)}; bölen ≈ 60 olurdu.`, '**Beklenen ana noktalar:** birim dönüşümü, gidiş-dönüş (2d), bölenin ses hızına ters orantılı olması.'],
          answer: `58 ≈ 2 / 0,0343 (µs/cm); 0 °C’ta ≈ ${fmt(2 / 0.0331, 0)}.`,
        },
        {
          kind: 'hesap', diff: 2,
          q: `Park sensörü programı her turda ${c('delay(map(cm, 0, 100, 40, 600))')} bekliyor. Engel ${M3_CM_A} cm’de ve ${M3_CM_B} cm’de iken bekleme kaç ms olur? Hangi durumda bip daha sık duyulur?`,
          given: ['map(x, 0, 100, 40, 600) = 40 + x · 560 / 100 (tam sayı)'],
          solution: [`${M3_CM_A} cm: 40 + ${M3_CM_A} · 560 / 100 = 40 + ${(M3_CM_A * 560) / 100} = ${M3_A} ms.`, `${M3_CM_B} cm: 40 + ${M3_CM_B} · 560 / 100 = 40 + ${(M3_CM_B * 560) / 100} = ${M3_B} ms.`, `Bekleme kısa olan ${M3_CM_A} cm durumunda bip daha sıktır: saniyede ≈ ${fmt(1000 / M3_A, 1)} bip (tonun 60 ms’sini ihmal edersek).`],
          answer: `${M3_CM_A} cm → ${M3_A} ms, ${M3_CM_B} cm → ${M3_B} ms; yakın engelde bip sıklaşır.`,
          verify: [[M3_A, 180, 0], [M3_B, 432, 0]],
        },
        {
          kind: 'yorum', diff: 1,
          q: `Seri portta bazen ${c('Mesafe: 0 cm')} görülüyor ama önünde engel yok, oda boş. Bu sonucu yorumla. Dersteki programda neden ${c('cm > 0 && cm < 100')} koşulu var?`,
          solution: [`${c('pulseIn')} belirli süre içinde yankı gelmezse 0 döndürür; 0, “engel 0 cm’de” değil “ölçüm yok / yankı yok” demektir.`, 'Yankı yokluğunun nedenleri: menzil dışı (> 400 cm), sesi yutan yumuşak yüzey, eğik yüzey, bağlantı ya da besleme sorunu.', `${c('cm > 0')} koşulu bu geçersiz ölçümün “çok yakın engel” sanılıp alarm çaldırmasını engeller; ${c('cm < 100')} ise yalnız 1 m içindeki engellere tepki verir.`, '**Örnek tam cevap:** “0, yankı gelmediğini gösterir; program bunu engel saymamalı, bu yüzden cm > 0 denetimi var.”'],
          answer: '0 = yankı yok (geçersiz ölçüm); cm > 0 koşulu yanlış alarmı önler.',
        },
        {
          kind: 'hesap', diff: 2,
          q: `Yaz günü garajda sıcaklık ${M4_T} °C. Engel gerçekte ${M4_D} cm uzakta. Ses hızı v ≈ 331 + 0,6 · T (m/s) ise ECHO süresi kaç µs olur ve ÷58 kullanan program kaç cm gösterir?`,
          given: [`T = ${M4_T} °C`, `gerçek mesafe = ${M4_D} cm`],
          solution: [`v = 331 + 0,6 · ${M4_T} = ${fmt(M4_V, 0)} m/s = ${fmt(M4_V / 1e4, 4)} cm/µs.`, `Süre = 2 · ${M4_D} / ${fmt(M4_V / 1e4, 4)} ≈ ${fmt(M4_ECHO, 0)} µs.`, `Program: ${fmt(M4_ECHO, 0)} / 58 = ${fmt(M4_ECHO / DIV, 2)} → tam sayı ${M4_CM} cm.`, 'Sıcak havada ses hızlı gider, yankı erken döner; program mesafeyi biraz **kısa** gösterir.'],
          answer: `≈ ${fmt(M4_ECHO, 0)} µs; program ${M4_CM} cm gösterir.`,
          verify: [[M4_CM, 97, 0], [M4_ECHO, 5681.8, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Menzilin sonunda (${M5_MAX} cm) ECHO süresi kaç µs’dir? Süreyi Uno’da 16 bitlik ${c('int')} ile saklasaydın en fazla kaç santimetreye kadar taşma olmazdı? Bu sensör için ${c('long')} şart mı?`,
          given: [`int en büyük değer = ${big(INT_MAX)}`],
          solution: [`Süre = ${M5_MAX} · 58 = ${big(M5_T)} µs.`, `int sınırı: ${big(INT_MAX)} / 58 ≈ ${M5_INT_CM} cm.`, `${big(M5_T)} < ${big(INT_MAX)}: geçerli ölçümler int’e sığar. Ancak ${c('pulseIn')} zaman aşımına kadar uzun değerler de döndürebilir ve fonksiyonun dönüş türü ${c('unsigned long')} olduğu için ${c('long')} kullanmak güvenli alışkanlıktır.`],
          answer: `${big(M5_T)} µs; int ≈ ${M5_INT_CM} cm’ye kadar yeter, ama long önerilir.`,
          verify: [[M5_T, (2 * M5_MAX) / CM_US, 0.01], [M5_INT_CM, 564, 0]],
        },
        {
          kind: 'devre', diff: 2,
          q: `HC-SR04’ü 3,3 V’luk bir ESP32’ye bağlayacaksın. ECHO (5 V) ile GND arasına seri ${fmt(M6_R1 / 1000, 1)} kΩ (üstte) ve ${fmt(M6_R2 / 1000, 1)} kΩ (altta) koydun; ESP32 pini ikisinin birleşim noktasına bağlı. Pine kaç volt gelir, güvenli mi?`,
          fig: dividerFig(`${fmt(M6_R1 / 1000, 1)} kΩ`, `${fmt(M6_R2 / 1000, 1)} kΩ`),
          given: ['V_giriş = 5 V', `R1 = ${fmt(M6_R1 / 1000, 1)} kΩ`, `R2 = ${fmt(M6_R2 / 1000, 1)} kΩ`],
          solution: ['Gerilim bölücü: V_çıkış = V_giriş · R2 / (R1 + R2).', `V_çıkış = 5 · ${M6_R2} / (${M6_R1} + ${M6_R2}) = ${fmt(M6_V, 2)} V.`, `Akım yoluyla denetim: I = 5 / ${M6_R1 + M6_R2} Ω ≈ ${fmt((5 / (M6_R1 + M6_R2)) * 1000, 3)} mA; R2 üzerindeki gerilim I · R2 ≈ ${fmt(M6_V, 2)} V.`, `${fmt(M6_V, 2)} V < 3,3 V ve 3,3 V mantığının HIGH eşiğinin (≈ 2,5 V) üstünde: hem güvenli hem doğru okunur.`],
          answer: `≈ ${fmt(M6_V, 2)} V — güvenli.`,
          verify: [[M6_V, (5 / (M6_R1 + M6_R2)) * M6_R2, 0.001]],
        },
        {
          kind: 'kod', diff: 2,
          q: `Dersteki ${c('loop()')} içinde ölçülen ${c('cm')} değerine göre seri porta üç durumdan birini yazdır: 30 cm’den az “YAKIN”, 30–99 cm “ORTA”, 100 cm ve üstü “UZAK”. Geçersiz ölçüm (0) için “OLCUM YOK” yazılsın. Kodu yaz ve koşulların sırasını gerekçelendir.`,
          solution: [`${c('if (cm == 0) Serial.println("OLCUM YOK");')}`, `${c('else if (cm < 30) Serial.println("YAKIN");')}`, `${c('else if (cm < 100) Serial.println("ORTA");')}`, `${c('else Serial.println("UZAK");')}`, 'Sıra önemlidir: 0 önce elenmezse “cm < 30” koşulu onu YAKIN sayar. else if zinciri yalnız ilk doğru koşulu çalıştırır, bu yüzden ikinci koşulda yeniden “cm ≥ 30” yazmak gerekmez.'],
          answer: '0 → OLCUM YOK, <30 → YAKIN, <100 → ORTA, diğer → UZAK (else if zinciri, 0 en önce).',
        },
        {
          kind: 'tasarim', diff: 3,
          q: `Bir su deposunun seviyesini ölçeceksin. Depo ${M7_H} cm yüksekliğinde; HC-SR04’ü kapağın içine, aşağı bakacak şekilde yerleştiriyorsun. Ölçülen mesafe ${M7_D} cm iken su yüksekliği ve doluluk yüzdesi nedir? Sistemi tasarla: sensörün yeri, hesap, ölçüm sıklığı ve güvenilirlik için alacağın önlemleri gerekçelendir.`,
          given: [`depo yüksekliği = ${M7_H} cm`, `ölçülen = ${M7_D} cm`],
          solution: [`Su yüksekliği = depo yüksekliği − ölçülen mesafe = ${M7_H} − ${M7_D} = ${M7_LVL} cm.`, `Doluluk = ${M7_LVL} / ${M7_H} · 100 = %${fmt(M7_PCT, 1)}.`, 'Yer: sensör tam ortada, duvara uzak (15°’lik koni duvara çarpmasın). En az 2 cm kör bölge olduğu için depo tam doluyken su sensöre 2 cm’den fazla yaklaşmamalı.', 'Ölçüm: en az 60 ms arayla birkaç ölçüm alıp ortalama ya da ortanca kullan; 0 değerlerini at. Seviye yavaş değiştiği için saniyede bir ölçüm yeter.', 'Ortam: depo içi nemli olur; sensörü yoğuşmadan koru. Sıcaklık değişiyorsa ses hızını düzelt. **Değerlendirme:** formül, yüzde hesabı, kör bölge/koni, filtreleme ve 0 ayıklama.'],
          answer: `Su ${M7_LVL} cm, doluluk ≈ %${fmt(M7_PCT, 1)}; ortalama alma, 0 ayıklama ve kör bölgeye dikkat.`,
          verify: [[M7_PCT, 62.5, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: `Bir robot duvara ${M8_V} cm/s hızla ilerliyor. Program her ${M8_DT * 1000} ms’de bir ölçüm yapıyor ve mesafe ${M8_ESIK} cm’nin altına inince duruyor. İki ölçüm arasında robot kaç cm yol alır? En kötü durumda robot duvara kaç cm kala durma kararı verir?`,
          given: [`hız = ${M8_V} cm/s`, `ölçüm aralığı = ${M8_DT * 1000} ms`, `eşik = ${M8_ESIK} cm`],
          solution: [`Ölçümler arası yol: ${M8_V} · ${fmt(M8_DT, 2)} = ${fmt(M8_GO, 1)} cm.`, `En kötü durumda bir ölçüm eşiğin hemen üstünde (${M8_ESIK} cm’den biraz fazla) yapılır; sonraki ölçüm ${fmt(M8_GO, 1)} cm sonra gelir.`, `Karar anındaki mesafe: ${M8_ESIK} − ${fmt(M8_GO, 1)} = ${fmt(M8_WORST, 1)} cm (frenleme yolu hariç).`, 'Çare: ölçüm aralığını kısalt (≥ 60 ms), eşiği büyüt ya da hızı mesafeyle azalt.'],
          answer: `${fmt(M8_GO, 1)} cm; en kötü durumda ≈ ${fmt(M8_WORST, 1)} cm kala.`,
          verify: [[M8_WORST, 7.5, 0.001]],
        },
        {
          kind: 'yorum', diff: 3,
          q: 'Aynı sensörü üç farklı engele tuttun: sert duvar düzgün 80 cm okudu; 80 cm’deki kalın perde bazen 0 bazen rastgele büyük değerler verdi; 45° eğik duran bir tahta ise hiç okunmadı. Ayrıca sensörü saniyede 50 kez ölçtüğünde değerler zıplamaya başladı. Bu ölçümleri yorumla.',
          solution: ['Sert, dik yüzey sesi doğrudan geri yansıtır: güçlü yankı, kararlı ölçüm.', 'Perde sesi yutar (sönümler); dönen yankı eşiğin altında kalır → 0 ya da ortamdaki başka bir yansımadan gelen yanlış büyük değer.', 'Eğik yüzey sesi ayna gibi başka yöne yansıtır; yankı sensöre dönmez → ölçüm yok.', 'Saniyede 50 ölçüm = 20 ms aralık; 60 ms’den kısa olduğu için önceki darbenin geç gelen yankıları yeni ölçüme karışır.', '**Beklenen ana noktalar:** sönümleme, yansıma açısı, ölçüm aralığı (≥ 60 ms), sensörün arızalı olmadığı.'],
          answer: 'Perde sesi yutar, eğik yüzey yankıyı saptırır; 20 ms aralık önceki yankıların karışmasına yol açar.',
        },
      ],
    },

    // ================================================================ 8.2
    {
      id: 'l8-sicaklik',
      intro: [
        { h: 'Analog ve dijital sıcaklık sensörü' },
        { p: '**LM35** analog bir sensördür: sıcaklıkla orantılı bir **gerilim** verir (her °C için 10 mV). Bu gerilimi Uno’nun **ADC**’si (analog-dijital çevirici) 0–1023 arası bir sayıya çevirir, dereceye ise programda sen çevirirsin. **DHT11** ise dijitaldir: ölçümü kendi içindeki küçük işlemciyle yapar ve sonucu tek bir veri teli üzerinden **40 bitlik (5 bayt)** paketle sayı olarak yollar; protokolü `DHT` kütüphanesi yürütür.' },
        { table: { head: ['Özellik', 'LM35 (analog)', 'DHT11 (dijital)'], rows: [['Çıkış', '10 mV/°C gerilim', '40 bitlik veri paketi'], ['Ölçtüğü', 'Sıcaklık', 'Sıcaklık + bağıl nem'], ['Doğruluk (tipik)', '≈ ±0,5 °C', '±2 °C, ±%5 nem'], ['Okuma sıklığı', 'İstediğin kadar', 'En fazla saniyede 1'], ['Aralık', '0 °C üstü (basit bağlantıda)', '0–50 °C, %20–90 nem'], ['Pin', 'Analog giriş (A0)', 'Herhangi bir dijital pin']] } },
        { formula: 'T (°C) = okunan · 500 / 1023', where: 'Gerilim = okunan · 5 / 1023 V; LM35’te 1 V = 100 °C olduğundan 100 ile çarpılır. Bir ADC basamağı 5 / 1023 ≈ 4,89 mV ≈ 0,49 °C’tır.' },
        { p: 'DHT11 paketinin son baytı ilk dört baytın toplamıdır (son 8 biti). Kart aynı toplamı hesaplar; tutmazsa paket yolda bozulmuştur ve kütüphane `nan` (sayı değil) döndürür. Bunu `isnan(t)` ile sınamalısın; `nan` ile yapılan her karşılaştırma yanlış çıkar.' },
        { box: 'mistake', text: 'Gerçek Uno’da `int` 16 bittir (en çok 32 767). `okunan * 500 / 1023` yazarsan okunan 66 ve üstünde ara çarpım taşar ve sıcak bir günde eksi derece görürsün. Çözüm: `500.0` (float) ya da `500L` (long) yazmak.' },
        { box: 'warn', text: 'LM35’in bacaklarını ters takmak sensörü ısıtıp bozabilir: düz yüz sana bakarken sıra +Vs, Vout, GND’dir. DHT11’i saniyede birden sık okumak eski değeri ya da `nan` döndürür.' },
        { p: '**Sensör seçimi** beş ölçüte göre yapılır: ölçüm aralığı, doğruluk, hız, kablo boyu (gürültü) ve fiyat. Uzun kabloda dijital veri gürültüden az etkilenir; hızlı değişen bir sıcaklığı izlemek için analog sensör daha uygundur.' },
        { recap: ['LM35: 10 mV/°C, T = okunan · 500 / 1023.', 'ADC basamağı ≈ 0,49 °C: daha ince fark görülmez.', 'DHT11: sıcaklık + nem, 5 bayt, toplam baytı ile denetim, ≤ 1 Hz.', 'nan’ı isnan ile yakala.', 'int taşmasına dikkat: 500.0 ya da 500L.'] },
      ],
      questions: [
        {
          kind: 'hesap', diff: 1,
          q: `LM35 ${S1_T} °C’ta çıkışında kaç volt verir? Bu gerilim kaç milivolttur?`,
          given: ['LM35: 10 mV/°C'],
          solution: [`Vout = ${S1_T} · 10 mV = ${S1_T * LM_MV} mV.`, `Volta çevir: ${S1_T * LM_MV} / 1000 = ${fmt(S1_V, 2)} V.`],
          answer: `${fmt(S1_V, 2)} V (${S1_T * LM_MV} mV)`,
          verify: [[S1_V, 0.5, 0]],
        },
        {
          kind: 'hesap', diff: 1,
          q: `Oda ${S2_T} °C. LM35 A0’a bağlıyken ${c('analogRead(A0)')} yaklaşık kaç okur?`,
          given: ['10 mV/°C', 'referans 5 V, en büyük sayı 1023'],
          solution: [`Vout = ${S2_T} · 0,01 = ${fmt(S2_V, 2)} V.`, `Okuma = ${fmt(S2_V, 2)} / 5 · 1023 = ${fmt(S2_ADCX, 2)}.`, `ADC tam sayı verir: ≈ ${S2_ADC}.`],
          answer: `≈ ${S2_ADC}`,
          verify: [[S2_ADC, S2_ADCX, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `${c('analogRead(A0)')} ${S3_ADC} döndürdü. LM35’in sıcaklığı kaç °C’tır? Hesabı iki yoldan yap.`,
          given: [`okunan = ${S3_ADC}`],
          solution: [`Yol 1 (tek formül): T = ${S3_ADC} · 500 / 1023 ≈ ${fmt(S3_T, 2)} °C.`, `Yol 2 (önce gerilim): V = ${S3_ADC} · 5 / 1023 ≈ ${fmt((S3_ADC * 5) / ADC_MAX, 4)} V = ${fmt((S3_ADC * 5000) / ADC_MAX, 1)} mV; 10 mV/°C’a böl: ≈ ${fmt(S3_T, 2)} °C.`, 'İki yol aynı sonucu verir.'],
          answer: `≈ ${fmt(S3_T, 1)} °C`,
          verify: [[S3_T, ((S3_ADC * 5) / ADC_MAX) * 100, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Uno’nun ADC’siyle LM35 okunurken programın ayırt edebileceği en küçük sıcaklık farkı (bir ADC basamağı) kaç °C’tır? Program 24,2 °C gibi bir değeri neden hiç göstermez?',
          given: ['5 V / 1023 basamak', '10 mV/°C'],
          solution: [`Bir basamak: 5 / 1023 V ≈ ${fmt(STEP_MV, 3)} mV.`, `°C’a çevir: ${fmt(STEP_MV, 3)} / 10 ≈ ${fmt(STEP_C, 3)} °C.`, `Okuma 49 → ${fmt((49 * 500) / ADC_MAX, 2)} °C, 50 → ${fmt((50 * 500) / ADC_MAX, 2)} °C; aradaki 24,2 °C bu iki basamaktan birine yuvarlanır.`],
          answer: `≈ ${fmt(STEP_C, 2)} °C; ara değerler bir basamağa yuvarlanır.`,
          verify: [[STEP_C, 500 / ADC_MAX, 0.001]],
        },
        {
          kind: 'kavram', diff: 1,
          q: 'Analog sensör (LM35) ile dijital sensörün (DHT11) çalışma farkını açıkla. Her birinde ölçüm değeri karta hangi yoldan ulaşır?',
          solution: ['Analog: sensör ölçülen büyüklükle orantılı bir **gerilim** verir; kartın ADC’si bunu sayıya çevirir, program sayıyı birime (°C) çevirir. Kablo boyunca gürültü doğrudan ölçüme eklenir.', 'Dijital: ölçüm sensörün içinde yapılır; sonuç **bitler** hâlinde bir protokolle gönderilir. Kart sayıyı hazır alır; toplam baytı ile bozuk paket ayıklanır. Okuma protokolünü kütüphane yürütür ve okuma sıklığı sensörle sınırlıdır.', '**Örnek tam cevap:** “LM35 gerilim verir, ADC ile okunur ve hesapla dereceye çevrilir; DHT11 sonucu paket olarak sayı biçiminde yollar, kütüphane çözer.”'],
          answer: 'Analog: gerilim → ADC → hesap. Dijital: sensör içinde ölçüm → bit paketi → kütüphane.',
        },
        {
          kind: 'hesap', diff: 2,
          q: `Kart DHT11’den ilk dört baytı ${DHT_B.join(', ')} olarak aldı. Beşinci bayt (toplam baytı) kaç olmalıdır? Gelen beşinci bayt ${DHT_GOT} ise kütüphane ne yapar?`,
          given: ['5. bayt = ilk dört baytın toplamı (son 8 bit)'],
          solution: [`Topla: ${DHT_B.join(' + ')} = ${DHT_SUM}.`, `${DHT_SUM} < 256, son 8 bit yine ${DHT_SUM}.`, `Gelen ${DHT_GOT} ≠ ${DHT_SUM}: paket bozulmuş; kütüphane ölçümü reddeder ve nan döndürür. Bu paket geçerli olsaydı nem %${DHT_B[0]}, sıcaklık ${DHT_B[2]} °C olurdu.`],
          answer: `${DHT_SUM} olmalı; ${DHT_GOT} gelirse ölçüm atılır (nan).`,
          verify: [[DHT_SUM, 75, 0]],
        },
        {
          kind: 'kavram', diff: 2,
          q: 'DHT11’i her 100 ms’de bir okumaya çalışan bir program yazdın. Ne gözlemlersin, neden? Doğru okuma sıklığı nedir ve bunu bloklamadan nasıl sağlarsın?',
          solution: ['DHT11 ölçümü ancak yaklaşık saniyede bir yeniler. Daha sık istek gelirse sensör ya eski değeri tekrar verir ya da cevap yetişmez ve okuma başarısız olup nan döner.', 'Doğru sıklık: en fazla 1 Hz (DHT22 için 0,5 Hz).', `Bloklamadan: ${c('millis()')} ile son okuma zamanını sakla; ${c('if (millis() - son >= 1000)')} olduğunda oku. Böylece döngü başka işleri de yapar.`, '**Beklenen ana noktalar:** 1 s sınırı, nan/eski değer, millis ile zamanlama.'],
          answer: 'Eski değer ya da nan; en fazla saniyede bir oku (millis ile).',
        },
        {
          kind: 'hesap', diff: 3,
          q: `Biri dersteki satırı ${c('int t2 = okunan * 500 / 1023;')} olarak değiştirdi. Okuma ${OVF_ADC} iken gerçek Uno’da (16 bitlik int) sonuç ne çıkar? Doğru sonuç ne olmalıydı?`,
          given: [`okunan = ${OVF_ADC}`, 'int: −32 768 … 32 767'],
          solution: [`Ara çarpım: ${OVF_ADC} · 500 = ${big(OVF_RAW)} > 32 767 → taşar.`, `16 bitte sarma: ${big(OVF_RAW)} − 65 536 = ${neg(OVF_WRAP)}.`, `${neg(OVF_WRAP)} / 1023 = −${fmt(-OVF_WRAP / ADC_MAX, 2)} → tam sayı bölmesi: ${neg(OVF_BAD)}.`, `Doğrusu: ${big(OVF_RAW)} / 1023 ≈ ${fmt(OVF_RAW / ADC_MAX, 2)} → ${OVF_OK} °C. Çare: ${c('okunan * 500.0 / 1023')} ya da ${c('500L')}.`],
          answer: `Gerçek Uno ${neg(OVF_BAD)} °C gösterir; doğrusu ≈ ${OVF_OK} °C.`,
          verify: [[OVF_BAD, -24, 0], [OVF_OK, 39, 0]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Seri porta yazılan LM35 sıcaklığı sabit bir odada 23,95 ile 24,44 arasında gidip geliyor, aradaki hiçbir değer görünmüyor. Sensör bozuk mu? Ölçümü yorumla ve iyileştirme öner.',
          solution: ['Sensör bozuk değildir. Fark 24,44 − 23,95 = 0,49 °C’tır; bu tam olarak bir ADC basamağıdır.', 'Gerçek sıcaklık iki basamağın arasında bir yerde; küçük gürültü okumayı bir alt bir üst basamağa atıyor.', 'İyileştirme: birkaç okumanın ortalamasını almak (ara değerler ortaya çıkar), daha düşük referans gerilimi (çözünürlük artar) kullanmak ya da dijital/daha çözünürlüklü bir sensöre geçmek.', '**Beklenen ana noktalar:** ADC basamağı = 0,49 °C, nicemleme, ortalama alma.'],
          answer: 'Bir ADC basamağı (≈ 0,49 °C) arasında nicemleme oynaması; ortalama al.',
        },
        {
          kind: 'hesap', diff: 3,
          q: `LM35’in kendi hatası ≈ ±${fmt(LM_ACC, 1)} °C, ADC yuvarlaması da en fazla yarım basamak hata ekliyor. Uno + LM35 sisteminin en kötü toplam hatası yaklaşık kaç °C’tır? DHT11 (±${DHT_ACC} °C) ile karşılaştır.`,
          given: [`LM35: ±${fmt(LM_ACC, 1)} °C`, `bir basamak ≈ ${fmt(STEP_C, 3)} °C`],
          solution: [`Yarım basamak: ${fmt(STEP_C, 3)} / 2 ≈ ${fmt(STEP_C / 2, 3)} °C.`, `En kötü durumda hatalar toplanır: ${fmt(LM_ACC, 1)} + ${fmt(STEP_C / 2, 3)} ≈ ${fmt(LM_TOT, 2)} °C.`, `DHT11: ±${DHT_ACC} °C. LM35 sistemi yaklaşık ${fmt(DHT_ACC / LM_TOT, 1)} kat daha doğru.`, 'Not: referans gerilimin (5 V hattı) sapması da hataya eklenir; USB beslemesi 4,8–5,1 V arası oynayabilir.'],
          answer: `≈ ±${fmt(LM_TOT, 2)} °C; DHT11’den ≈ ${fmt(DHT_ACC / LM_TOT, 1)} kat iyi.`,
          verify: [[LM_TOT, 0.5 + 250 / ADC_MAX / 1, 0.001]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Bir serada hem sıcaklık hem nem izlenecek; sensör karttan 10 m uzakta olacak ve fan, sıcaklık 30 °C’u geçince çalışacak. Sensörü seç, okuma sıklığını ve hata durumunda yapılacakları belirle; seçimini gerekçelendir.',
          solution: ['Sensör: nem de gerektiği ve kablo uzun olduğu için dijital DHT11/DHT22 (doğruluk önemliyse DHT22, ±0,5 °C). Analog LM35 hem nemi ölçemez hem de 10 m kabloda gürültü alır.', 'Okuma: 2 s’de bir (DHT22 sınırı), millis ile.', `Hata: ${c('isnan(t)')} ise ölçümü kullanma, fanı son güvenli durumda bırak, hata sayacını artır; art arda birkaç hata olursa uyarı ver.`, 'Kontrol: tek eşik yerine 30 °C’ta aç, 28 °C’ta kapat (histerezis) — fan sık aç-kapa yapmaz.', '**Değerlendirme:** nem gereksinimi, kablo boyu, okuma sınırı, nan denetimi, histerezis.'],
          answer: 'DHT22 (dijital, nemli, uzun kabloda güvenilir), 2 s okuma, isnan denetimi, histerezisli fan.',
        },
        {
          kind: 'kod', diff: 2,
          q: `DHT11’den sıcaklık ve nem okuyan, okuma başarısızsa seri porta “Sensor hatasi” yazıp o turu atlayan bir ${c('loop()')} yaz. Neden ${c('if (t < 0)')} gibi bir denetim nan’ı yakalamaz?`,
          solution: [`${c('float t = dht.readTemperature();')}  ${c('float h = dht.readHumidity();')}`, `${c('if (isnan(t) || isnan(h)) { Serial.println("Sensor hatasi"); delay(1000); return; }')}`, `${c('Serial.print(t); Serial.print(" C  %"); Serial.println(h);')}  ${c('delay(1000);')}`, 'nan ile yapılan her karşılaştırma (<, >, ==) yanlış döner; bu yüzden t < 0 da t > 0 da yanlıştır ve hata gözden kaçar. Yalnız isnan güvenilirdir.'],
          answer: 'isnan(t) || isnan(h) ile denetle; nan karşılaştırmaları hep yanlış döner.',
        },
      ],
    },

    // ================================================================ 8.3
    {
      id: 'l8-hareket',
      intro: [
        { h: 'İki sensörle akıllı lamba' },
        { p: '**PIR** (pasif kızılötesi) sensör, canlıların yaydığı ısının (kızılötesi ışımanın) **değişimini** algılar. Fresnel merceği görüş alanını bölgelere ayırır; sıcak bir cisim bir bölgeden diğerine geçince çıkış **HIGH** (HC-SR501’de ≈ 3,3 V) olur ve **bekleme süresi** (hold) boyunca öyle kalır. “Pasif” demek bir şey göndermemek demektir; bu yüzden kıpırdamadan duran birini göremez. Açılışta ortama alışması 30–60 s sürer.' },
        { p: '**LDR**’nin (ışığa bağımlı direnç) direnci ışık arttıkça azalır. Arduino direnci doğrudan ölçemez; LDR üstte, sabit bir direnç (10 kΩ) altta olacak şekilde **gerilim bölücü** kurulur ve orta nokta A0’a bağlanır. Aydınlıkta A0 gerilimi yükselir, karanlıkta düşer.' },
        { formula: 'V_A0 = 5 V · R_alt / (R_alt + R_LDR)', where: 'analogRead = V_A0 / 5 · 1023. Eşiğe karşılık gelen direnç: R_LDR = R_alt · (1023 − okuma) / okuma.' },
        { fig: ldrPlot, caption: 'LDR + 10 kΩ bölücü: LDR direnci 10 kΩ’a eşitlenince okuma ölçeğin ortasına (≈ 512) gelir.' },
        { table: { head: ['Hareket', 'Karanlık (isik < 500)', '&& sonucu', 'Lamba'], rows: [['yok', 'hayır', 'yanlış', 'sönük'], ['yok', 'evet', 'yanlış', 'sönük'], ['var', 'hayır', 'yanlış', 'sönük'], ['var', 'evet', 'doğru', 'yanar']] } },
        { p: 'İki koşul `&&` (VE) ile birleşir: lamba yalnız hareket **ve** karanlık birlikte doğruysa yanar. `||` (VEYA) ise koşullardan biri yeterse doğrudur.' },
        { box: 'mistake', text: 'Bölücüyü ters kurmak (LDR altta) mantığı tersine çevirir: karanlıkta okuma büyür. `if (hareket = HIGH)` yazmak karşılaştırma değil atamadır, koşul hep doğru çıkar. Eşiği hesapla değil, seri porttan ölçerek seç; gerçek LDR’ler parçadan parçaya çok farklıdır.' },
        { recap: ['PIR ısı kaynağının hareketini algılar; çıkış bekleme süresi kadar HIGH kalır.', 'LDR + direnç bölücü ışığı gerilime çevirir.', 'Eşik, LDR direnci alt dirence yaklaştığında ölçeğin ortasındadır.', '&& iki koşulun birlikte doğru olmasını ister.'] },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'PIR sensörü neyi algılar? Odada kıpırdamadan oturan birini neden algılamaz? “Pasif” sözü ne anlatır?',
          solution: ['PIR, kızılötesi ışımanın (ısının) **değişimini** algılar; Fresnel merceğinin oluşturduğu bölgeler arasında sıcak bir cisim yer değiştirince çıkış verir.', 'Hareketsiz kişi bölgeler arasında yer değiştirmez; ışıma sabit kalır, değişim olmaz → çıkış yok.', '“Pasif”: sensör ses ya da ışın göndermez (HC-SR04’ün tersine), yalnız gelen ışımayı dinler.', '**Beklenen ana noktalar:** değişim, Fresnel bölgeleri, pasif = yayın yok.'],
          answer: 'Isı ışımasındaki değişimi; hareketsiz cisim değişim üretmez; pasif = bir şey göndermez.',
        },
        {
          kind: 'hesap', diff: 1,
          q: `LDR’nin direnci ${L1_R / 1000} kΩ iken (LDR üstte, 10 kΩ altta, 5 V) A0’da kaç volt görülür ve ${c('analogRead')} yaklaşık kaç okur?`,
          given: ['R_alt = 10 kΩ', `R_LDR = ${L1_R / 1000} kΩ`],
          solution: [`V = 5 · 10 / (10 + ${L1_R / 1000}) = ${fmt(L1_V, 2)} V.`, `Okuma = ${fmt(L1_V, 2)} / 5 · 1023 ≈ ${fmt((L1_V / VREF) * ADC_MAX, 1)} → ≈ 512.`, 'İki direnç eşit olunca gerilim tam yarıya bölünür.'],
          answer: `${fmt(L1_V, 1)} V, ≈ 512`,
          verify: [[L1_V, VREF / 2, 0]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Gece LDR’nin direnci ${L2_R / 1000} kΩ’a çıktı. A0 kaç volt, okuma kaç olur? Program (${c('isik < 500')}) burayı karanlık sayar mı?`,
          given: [`R_LDR = ${L2_R / 1000} kΩ`, 'R_alt = 10 kΩ'],
          solution: [`V = 5 · 10 / (10 + ${L2_R / 1000}) = ${fmt(L2_V, 2)} V.`, `Okuma = ${fmt(L2_V, 2)} / 5 · 1023 ≈ ${fmt(L2_ADCX, 1)} → ≈ ${Math.round(L2_ADCX)}.`, `${Math.round(L2_ADCX)} < 500: karanlık.`],
          answer: `${fmt(L2_V, 1)} V, ≈ ${Math.round(L2_ADCX)} → karanlık.`,
          verify: [[L2_ADCX, (1 / 5) * ADC_MAX, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Gündüz LDR’nin direnci ${L3_R / 1000} kΩ’a düştü. Okuma yaklaşık kaçtır?`,
          given: [`R_LDR = ${L3_R / 1000} kΩ`],
          solution: [`V = 5 · 10 / (10 + ${L3_R / 1000}) = ${fmt(L3_V, 3)} V.`, `Okuma = ${fmt(L3_V, 3)} / 5 · 1023 ≈ ${fmt(L3_ADCX, 1)} → ≈ ${Math.round(L3_ADCX)}.`, 'Aydınlık: okuma 500’ün çok üstünde, lamba yanmaz.'],
          answer: `≈ ${Math.round(L3_ADCX)} (aydınlık)`,
          verify: [[L3_ADCX, (ADC_MAX * 10) / 12, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Programdaki eşik ${c('isik < 500')}. Bu sınırda A0 kaç volttur ve LDR’nin direnci kaç ohm’dur?`,
          given: ['eşik = 500', 'R_alt = 10 kΩ'],
          solution: [`Gerilim: 500 · 5 / 1023 ≈ ${fmt(L4_VE, 3)} V.`, `Bölücüyü R_LDR için çöz: R_LDR = R_alt · (5 − V) / V = 10 000 · (5 − ${fmt(L4_VE, 3)}) / ${fmt(L4_VE, 3)}.`, `Kısayol: R_LDR = 10 000 · (1023 − 500) / 500 = ${big(L4_R)} Ω ≈ ${fmt(L4_R / 1000, 2)} kΩ.`],
          answer: `≈ ${fmt(L4_VE, 2)} V, R_LDR ≈ ${fmt(L4_R / 1000, 2)} kΩ`,
          verify: [[L4_R, (R_ALT * (VREF - L4_VE)) / L4_VE, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: `Lamba çok erken (hava tam kararmadan) yanıyor. Alt direnci 10 kΩ yerine ${L5_RALT / 1000} kΩ yaptın. Eşik (500) artık hangi LDR direncine karşılık gelir? Lamba daha karanlıkta mı, daha aydınlıkta mı yanar?`,
          given: [`R_alt = ${L5_RALT / 1000} kΩ`, 'eşik = 500'],
          solution: [`R_LDR = ${L5_RALT / 1000} kΩ · (1023 − 500) / 500 ≈ ${fmt(L5_R / 1000, 1)} kΩ.`, `Önce eşik ${fmt(L4_R / 1000, 1)} kΩ’daydı; şimdi okuma ancak LDR ${fmt(L5_R / 1000, 1)} kΩ’u geçince 500’ün altına iner.`, 'LDR’nin direnci karanlıkta büyüdüğü için bu, **daha karanlık** bir ortama karşılık gelir: lamba daha geç yanar.'],
          answer: `≈ ${fmt(L5_R / 1000, 1)} kΩ; lamba daha karanlıkta yanar.`,
          verify: [[L5_R, L4_R * (L5_RALT / R_ALT), 0.001]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Bir arkadaşının devresinde seri port gündüz ≈ 150, gece ≈ 900 gösteriyor ve lamba gündüz yanıyor, gece sönüyor. Kodda `isik < 500` yazıyor. Sorunu yorumla ve iki farklı çözüm öner.',
          solution: ['Okuma aydınlıkta küçük, karanlıkta büyük: bölücü ters kurulmuş (LDR altta, 10 kΩ üstte).', 'Bu durumda `isik < 500` gündüz doğru olur; lamba gündüz yanar.', 'Çözüm 1: LDR ile 10 kΩ’un yerini değiştir (LDR üste).', 'Çözüm 2: devreyi bozmadan koşulu çevir: `isik > 500` (karanlık = büyük okuma). Her iki durumda da eşiği seri porttan ölçerek doğrula.'],
          answer: 'Bölücü ters; LDR’yi üste al ya da koşulu isik > 500 yap.',
        },
        {
          kind: 'hesap', diff: 2,
          q: `PIR’ın bekleme süresi ${P_HOLD} s’ye ayarlı ve program her turda ${c(`delay(${P_LOOP * 1000})`)} bekliyor. Kişi geçip gittikten sonra lamba en erken ve en geç kaç saniye sonra söner?`,
          given: [`hold = ${P_HOLD} s`, `döngü ≈ ${P_LOOP * 1000} ms`],
          solution: [`PIR çıkışı hareket bittikten ${P_HOLD} s sonra LOW olur.`, `Program pini ${P_LOOP * 1000} ms’de bir okur; LOW’u en geç bir tur sonra görür.`, `En erken ${P_HOLD} s, en geç ${P_HOLD} + ${fmt(P_LOOP, 1)} = ${fmt(P_HOLD + P_LOOP, 1)} s.`],
          answer: `${P_HOLD} – ${fmt(P_HOLD + P_LOOP, 1)} s arasında`,
          verify: [[P_HOLD + P_LOOP, 5.2, 0.001]],
        },
        {
          kind: 'kavram', diff: 2,
          q: '`&&` ile `||` arasındaki farkı akıllı lamba üzerinden açıkla. Lamba `hareket || karanlik` ile yansaydı gece ve gündüz ne olurdu? `if (hareket = HIGH)` yazmanın sonucu nedir?',
          solution: ['`a && b`: ikisi de doğruysa doğru. Lamba yalnız gece biri geçince yanar.', '`a || b`: biri doğruysa yeter. Gece karanlık koşulu tek başına doğru olduğu için lamba hareket olmasa da sürekli yanar; gündüz ise her harekette boşuna yanar.', '`hareket = HIGH` bir atamadır: değişkene 1 yazar ve ifadenin değeri 1 (doğru) olur; koşul her zaman doğru çıkar. Karşılaştırma için `==` gerekir.'],
          answer: '&& = ikisi birden; || = biri yeter (gece sürekli yanar); = atama yapar, koşul hep doğru.',
        },
        {
          kind: 'kod', diff: 3,
          q: `Lamba yandıktan sonra son hareketten itibaren **10 saniye** açık kalsın, her yeni harekette süre baştan başlasın; ${c('delay')} ile döngüyü durdurmadan (${c('millis')} ile) yaz. Karanlık koşulu yalnız lambayı **yakarken** aransın.`,
          solution: [`Genel değişken: ${c('unsigned long sonHareket = 0;')}  ${c('bool acik = false;')}`, `${c('if (digitalRead(2) == HIGH && (acik || analogRead(A0) < 500)) { sonHareket = millis(); acik = true; }')}`, `${c('if (acik && millis() - sonHareket >= 10000UL) acik = false;')}`, `${c('digitalWrite(13, acik ? HIGH : LOW);')}`, 'Neden karanlık koşulu yalnız yakarken? Lamba yanınca kendi ışığı LDR’ye vurabilir; koşul her turda aranırsa lamba kendi ışığıyla söner (geri besleme). `millis() - son` farkı, millis taşması olsa bile doğru çalışır.'],
          answer: 'millis ile son hareket zamanını sakla; 10 s geçince söndür; karanlık şartını yalnız yakarken ara.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Apartman merdiveni için PIR + LDR’li bir lamba tasarlıyorsun. PIR’ın yeri ve bekleme süresi, LDR’nin yeri, eşik seçimi ve yanlış tetiklemeye karşı önlemler hakkında kararlarını gerekçelendir.',
          solution: ['PIR: merdiven girişini yandan görecek şekilde (insanlar sensörün bölgelerini enine geçsin); doğrudan kalorifere, pencereye bakmasın (güneş/ısı değişimi yanlış tetikler).', 'Bekleme: bir katı çıkmaya yetecek kadar (ör. 30–60 s ya da programla millis), kısa tutulursa duran kişide lamba söner.', 'LDR: lambanın ışığını görmeyecek, gün ışığını görecek bir yere; aksi hâlde lamba yanınca kendini “gündüz” sanar (geri besleme).', 'Eşik: seri porttan alacakaranlıkta ölçülerek seçilir; ışık için histerezis (ör. 450’de yanma izni, 550’de iptal) titreşimi önler.', 'Açılışta 30–60 s PIR çıkışını yok say (alışma süresi). **Değerlendirme:** konum, geri besleme, histerezis, alışma süresi.'],
          answer: 'PIR girişte, ısı kaynaklarından uzak; uzun bekleme; LDR lamba ışığından uzak; ölçülmüş eşik + histerezis.',
        },
      ],
    },

    // ================================================================ 8.4
    {
      id: 'l8-lcd',
      intro: [
        { h: '16×2 karakter LCD ve I2C' },
        { p: 'Karakter LCD’de her satıra **16** karakter sığar, iki satır vardır: toplam 32 hücre. Arkasındaki **I2C dönüştürücü** (PCF8574) sayesinde ekran 16 pin yerine yalnızca dört kabloyla bağlanır: VCC, GND, **SDA** (Uno’da A4) ve **SCL** (A5). Aynı iki tele birden çok cihaz asılabilir; kart konuşmak istediğini **adresiyle** çağırır.' },
        { table: { head: ['Komut', 'Ne yapar?'], rows: [['`lcd.init()`', 'Ekranı başlatır (setup’ta bir kez)'], ['`lcd.backlight()`', 'Arka ışığı yakar'], ['`lcd.clear()`', 'Ekranı siler, imleci (0,0)’a alır'], ['`lcd.setCursor(s, r)`', 'İmleci s. sütun, r. satıra taşır (0’dan sayılır)'], ['`lcd.print(x)`', 'Yazar; imleç yazılan kadar ilerler']] } },
        { p: 'Sütunlar 0–15, satırlar 0–1 numaralıdır: `setCursor(0, 1)` alt satırın başıdır, son sütun 15’tir. `print` yalnız yazdığı hücreleri değiştirir: satır sonundan taşan karakterler görünmez, eski yazı da sen silmedikçe yerinde kalır (“hayalet karakter”).' },
        { formula: '0x27 = 2 · 16 + 7 = 39', where: '0x ile başlayan sayı onaltılıktır (A = 10 … F = 15). LCD modülleri genelde 0x27 (PCF8574) ya da 0x3F (PCF8574A) adresindedir. Adres yanlışsa ekran boş kalır.' },
        { box: 'mistake', text: '`setCursor(satır, sütun)` diye ters yazmak; float yazdırınca `24.00` gibi iki ondalık çıkıp satırı taşırmak (`(int)t` ile kısalt); kısalan sayıdan sonra boşluk yazmamak (hayalet karakter). Her döngüde `clear()` titreme yapabilir.' },
        { box: 'tip', text: 'Ekran boşsa sırayla: kontrast trimpotu → adres (I2C tarayıcı programı) → SDA/SCL yeri → besleme. Gerçek ekranda ş, ğ, ı gibi harfler yoktur.' },
        { recap: ['4 kablo: VCC, GND, SDA (A4), SCL (A5).', 'setCursor(sütun, satır), 0’dan sayılır.', 'print yalnız yazdığı hücreyi değiştirir.', 'Adres 0x27 / 0x3F; yanlışsa ekran boş.'] },
      ],
      questions: [
        {
          kind: 'hesap', diff: 1,
          q: 'LCD modüllerinin iki yaygın adresi 0x27 ve 0x3F’tir. Her birinin onluk karşılığını bul.',
          given: ['onaltılık: soldaki basamak 16’lar, F = 15'],
          solution: [`0x27 = 2 · 16 + 7 = ${A27}.`, `0x3F = 3 · 16 + 15 = ${A3F}.`, 'İkisi de 7 bitlik I2C aralığında (0–127).'],
          answer: `0x27 = ${A27}, 0x3F = ${A3F}`,
          verify: [[A27, parseInt('27', 16), 0], [A3F, 63, 0]],
        },
        {
          kind: 'hesap', diff: 1,
          q: '16×2 bir LCD’de toplam kaç karakter gösterilebilir? 20×4 bir ekranda kaç? Alt satırın son hücresinin `setCursor` koordinatı nedir?',
          solution: [`16 × 2 = ${COLS * ROWS} karakter.`, `20 × 4 = ${20 * 4} karakter.`, `Sayma 0’dan başladığı için 16×2’de son hücre: sütun ${COLS - 1}, satır ${ROWS - 1} → ${c(`setCursor(${COLS - 1}, ${ROWS - 1})`)}.`],
          answer: `${COLS * ROWS}; 80; setCursor(15, 1)`,
          verify: [[COLS * ROWS, 32, 0]],
        },
        {
          kind: 'kavram', diff: 1,
          q: `${c('lcd.setCursor(5, 1); lcd.print("OK");')} yazıları ekranın neresine yazar? Satır ve sütun numaralarının 0’dan başlamasının sonucu nedir?`,
          solution: ['İlk sayı sütun, ikinci sayı satırdır.', 'Sütun 5 = soldan 6. hücre; satır 1 = alt (2.) satır.', '“O” 6. hücreye, “K” 7. hücreye (sütun 6) yazılır.', 'Sonuç: son sütun 16 değil 15’tir; 16. sütuna yazılan görünmez.'],
          answer: 'Alt satırın 6. ve 7. hücreleri (sütun 5–6).',
        },
        {
          kind: 'hesap', diff: 2,
          q: `Üst satırın ortasına "${WORD_C}", alt satırın en sağına "${WORD_R}" yazmak istiyorsun. ${c('setCursor')} için sütun numaralarını hesapla.`,
          given: [`satır = ${COLS} hücre`, `"${WORD_C}" = ${WORD_C.length} karakter`, `"${WORD_R}" = ${WORD_R.length} karakter`],
          solution: [`Ortalama: boş hücre = ${COLS} − ${WORD_C.length} = ${COLS - WORD_C.length}; yarısı ${COL_C} → ${c(`setCursor(${COL_C}, 0)`)}.`, `Kontrol: solda ${COL_C}, yazı ${WORD_C.length}, sağda ${COLS - COL_C - WORD_C.length} hücre.`, `Sağa yaslama: ${COLS} − ${WORD_R.length} = ${COL_R} → ${c(`setCursor(${COL_R}, 1)`)}; yazı ${COL_R}–${COLS - 1}. sütunlara oturur.`],
          answer: `"${WORD_C}" sütun ${COL_C}, "${WORD_R}" sütun ${COL_R}`,
          verify: [[COL_C, 5, 0], [COL_R, 12, 0]],
        },
        {
          kind: 'yorum', diff: 2,
          q: `Program ${c('clear')} kullanmadan alt satırın başına önce "${G_OLD}", nem düşünce "${G_NEW}" yazıyor. Ekranda ne görünür, kullanıcı bunu nasıl yanlış anlar? Düzeltme öner.`,
          solution: [`"${G_OLD}" ${G_OLD.length}, "${G_NEW}" ${G_NEW.length} karakterdir.`, `Yeni yazı ilk ${G_NEW.length} hücreyi değiştirir; son ${G_OLD.length - G_NEW.length} hücrede eskiden kalan "${G_OLD.slice(G_NEW.length)}" durur.`, `Ekran: "${G_OUT}" → kullanıcı nemi %9 yerine %${G_OUT.split('%')[1]} sanar!`, `Düzeltme: sayıdan sonra boşluk yaz (${c('lcd.print("  ")')}) ya da satırı önce 16 boşlukla doldur; gerekirse ${c('clear')}.`],
          answer: `"${G_OUT}" görünür; sayıdan sonra boşluk yazılmalı.`,
          verify: [[G_OUT.length, G_OLD.length, 0]],
        },
        {
          kind: 'hesap', diff: 3,
          q: `PCF8574 dönüştürücünün adresi 0x20 + (A2 A1 A0) biçimindedir; köprüsüz uçlar 1 okunur ve adres 0x27 olur. Aynı hatta iki LCD kullanmak için birinde yalnız **A0** köprüsünü lehimleyip 0’a çektin. Yeni adres onaltılık ve onluk olarak kaçtır?`,
          given: ['taban = 0x20', 'A2 = 1, A1 = 1, A0 = 0'],
          solution: [`A2 A1 A0 = 110 (ikilik) = ${PCF_A}.`, `Adres = 0x20 + ${PCF_A} = 0x${PCF_ADDR.toString(16).toUpperCase()}.`, `Onluk: 2 · 16 + ${PCF_ADDR - 32} = ${PCF_ADDR}.`, `Kodda ikinci ekran: ${c(`LiquidCrystal_I2C lcd2(0x${PCF_ADDR.toString(16).toUpperCase()}, 16, 2);`)}`],
          answer: `0x${PCF_ADDR.toString(16).toUpperCase()} = ${PCF_ADDR}`,
          verify: [[PCF_ADDR, A27 - 1, 0]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Paralel bağlı bir 16×2 LCD 4 bit modunda Arduino’dan 6 pin (RS, E, D4–D7) ister. I2C modülüyle kaç pin kullanılır, kaç pin kazanılır? Uno’da I2C pinleri hangileridir?`,
          solution: [`Paralel (4 bit): ${PAR_PINS} pin.`, `I2C: SDA + SCL = ${I2C_PINS} pin (A4, A5).`, `Kazanç: ${PAR_PINS} − ${I2C_PINS} = ${PAR_PINS - I2C_PINS} pin; üstelik aynı iki tel başka I2C cihazlarıyla paylaşılabilir.`],
          answer: `${I2C_PINS} pin, ${PAR_PINS - I2C_PINS} pin kazanılır (A4 = SDA, A5 = SCL).`,
          verify: [[PAR_PINS - I2C_PINS, 4, 0]],
        },
        {
          kind: 'hesap', diff: 3,
          q: `Üst satıra "Sicaklik: " + sıcaklık + " C" yazılıyor. Sıcaklık ${c('(int)t')} ile yazılınca satır "${ROW_INT}", doğrudan float yazılınca "${ROW_FLT}" olur. Her biri kaç karakterdir, ikincide hangi karakter ekrana sığmaz?`,
          solution: [`"${ROW_INT}" = ${ROW_INT.length} karakter; ${COLS - ROW_INT.length} hücre boş kalır.`, `"${ROW_FLT}" = ${ROW_FLT.length} karakter; ${ROW_FLT.length - COLS} karakter taşar.`, `Taşan: son karakter "${ROW_FLT.slice(COLS)}" (birim harfi). Ekranda "${ROW_FLT.slice(0, COLS)}" görülür.`],
          answer: `${ROW_INT.length} ve ${ROW_FLT.length} karakter; float yazınca son "C" görünmez.`,
          verify: [[ROW_FLT.length - COLS, 1, 0], [ROW_INT.length, 14, 0]],
        },
        {
          kind: 'kod', diff: 2,
          q: `HC-SR04 ile ölçülen ${c('cm')} değerini LCD’nin üst satırına "Mesafe: 85 cm" biçiminde, **titremeden** ve hayalet karakter bırakmadan yazan kod parçasını yaz (${c('clear')} kullanma).`,
          solution: [`${c('lcd.setCursor(0, 0);')}`, `${c('lcd.print("Mesafe: ");')}  ${c('lcd.print(cm);')}  ${c('lcd.print(" cm   ");')}`, 'Sondaki boşluklar sayı kısaldığında (120 → 85) eski karakterleri örter.', 'clear kullanılmadığı için ekran tamamen silinip yeniden yazılmaz; titreme olmaz. Alternatif: sayıyı sabit genişlikte yazmak (ör. 3 haneli, başına boşluk).'],
          answer: 'setCursor(0,0) + print + sonda birkaç boşluk; clear yok.',
        },
        {
          kind: 'yorum', diff: 2,
          q: 'LCD’nin arka ışığı yanıyor ama ekranda hiçbir yazı yok. Kod derleniyor. Olası nedenleri olasılık sırasıyla yaz ve her birini nasıl sınayacağını açıkla.',
          solution: ['Arka ışık yanıyorsa besleme var ve modül en azından ışık komutunu almış olabilir (ya da ışık varsayılan açık).', '1) Kontrast trimpotu ayarsız: çevirince ya yazılar ya dolu kareler görünür.', '2) Adres yanlış (0x27 / 0x3F): I2C tarayıcı programıyla hattaki adresi bul, koda yaz.', '3) SDA/SCL yer değiştirmiş ya da gevşek: A4 = SDA, A5 = SCL kontrol et.', '4) `lcd.init()` çağrılmamış. **Beklenen ana noktalar:** kontrast, adres taraması, kablolama, init.'],
          answer: 'Kontrast → adres (I2C tarayıcı) → SDA/SCL → init.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'DHT11’li bir oda termostatı için 16×2 ekran yerleşimi tasarla: sıcaklık, nem, hedef sıcaklık ve ısıtıcının açık/kapalı durumu görünmeli. Her bilginin konumunu (sütun, satır), karakter sayısını ve güncelleme yöntemini gerekçelendir.',
          solution: ['Satır 0: "S:24C  H:22C" → ölçülen (S) ve hedef (H) sıcaklık; 12 karakter, sütun 0’dan.', 'Satır 1: "Nem:%45 ISI:ACIK" ya da "Nem:%45 ISI:KAPA" (tam 16 karakter): nem 0. sütundan, ısıtıcı durumu sağa yaslı (sütun 16 − 8 = 8).', 'Sayılar `(int)` ile, sabit genişlikte yazılır; arkasına boşluk konur (hayalet karakter yok).', 'Güncelleme: DHT11 saniyede bir okunduğu için ekran da saniyede bir, yalnız değişen alanlar yeniden yazılarak (clear yok → titreme yok).', 'Türkçe karakter yok (ş, ı). **Değerlendirme:** 16 karakter sınırı, hizalama hesabı, güncelleme stratejisi.'],
          answer: 'Üst: ölçülen + hedef; alt: nem + sağa yaslı durum; sabit genişlik, clear yok, 1 s güncelleme.',
        },
      ],
    },

    // ================================================================ 8.5
    {
      id: 'l8-servo',
      intro: [
        { h: 'Servo: darbe genişliği = açı' },
        { p: 'Servo motorun içinde motor, dişli kutusu, konumu ölçen bir potansiyometre ve sürücü devre vardır. Her **20 ms**’de (50 Hz) bir darbe bekler; darbenin genişliği istenen açıyı söyler. Servo kendi konumunu ölçer ve hedefe gidip orada **durur**: buna **kapalı döngü** denir. Kolu elle itsen bile geri döner.' },
        { formula: 'darbe (ms) = 1 + açı / 180', where: 'Ders modeli: 0° → 1 ms, 90° → 1,5 ms, 180° → 2 ms. Arduino Servo kütüphanesi varsayılan olarak ≈ 0,544–2,4 ms kullanır; `servo.write(açı)` bu ayrıntıyı halleder.' },
        { fig: servoPlot, caption: 'Darbe genişliği açıyla doğrusal artar; periyot hep 20 ms’dir.' },
        { p: '`map(x, 0, 1023, 0, 180)` potansiyometre okumasını açıya çevirir (tam sayı, kesir atılır). `constrain(x, alt, üst)` değeri aralığa hapseder; mekanik dayanağa zorlamayı önler.' },
        { h: 'Step motor: adım adım' },
        { p: 'Step motor bobinleri sırayla enerjilendirildikçe sabit açılarla döner; konumu **ölçmez**, attığı adımları sayar (**açık döngü**) ve sınırsız döner. 28BYJ-48’de dişli kutusuyla **2048 adım = 1 tur** (ders modeli); ULN2003 kartı bobin akımını taşır.' },
        { formula: 'adım = açı / 360 × 2048', where: 'Sonuç tam sayıya yuvarlanır; bir adım 360 / 2048 ≈ 0,176°.' },
        { table: { head: ['Özellik', 'Servo (SG90)', 'Step (28BYJ-48)'], rows: [['Konum', 'Potansiyometreyle ölçer', 'Adım sayar'], ['Aralık', '0–180°', 'Sınırsız'], ['Komut', '`servo.write(90)`', '`motor.step(512)`'], ['Zorlanınca', 'Karşı koyar', 'Adım kaçırır, haberi olmaz'], ['Bağlantı', '1 sinyal pini', '4 pin + ULN2003']] } },
        { box: 'warn', text: 'Servo hareket ederken ve zorlanınca yüzlerce mA çekebilir (SG90 için ≈ 500 mA’e kadar). Birden fazla servoyu Arduino’nun 5V pininden besleme; ayrı 5 V kaynak kullan, GND’leri birleştir.' },
        { recap: ['Servo: 20 ms’de bir 1–2 ms darbe → 0–180°.', 'map orantılı çevirir, constrain sınırlar.', 'Step: adım = açı / 360 · 2048, açık döngü.', 'Motorları ayrı kaynaktan besle.'] },
      ],
      questions: [
        {
          kind: 'hesap', diff: 1,
          q: `Ders modeline göre servoyu ${SV1_A}°’ye götürmek için kaç ms’lik darbe gerekir?`,
          given: ['darbe = 1 + açı / 180 (ms)'],
          solution: [`darbe = 1 + ${SV1_A} / 180 = 1 + ${fmt(SV1_A / 180, 2)} = ${fmt(pulse(SV1_A), 2)} ms.`, `Denetim: 0°→1 ms ile 180°→2 ms arasında ${SV1_A}° yolun dörtte biridir: 1 + 0,25 · 1 = 1,25 ms.`],
          answer: `${fmt(pulse(SV1_A), 2)} ms`,
          verify: [[pulse(SV1_A), 1 + 0.25 * (2 - 1), 0]],
        },
        {
          kind: 'hesap', diff: 1,
          q: `Servoya ${fmt(SV2_P, 2)} ms’lik darbeler gidiyor. Ders modeline göre servo hangi açıdadır?`,
          solution: ['Formülü açı için çöz: açı = (darbe − 1) · 180.', `açı = (${fmt(SV2_P, 2)} − 1) · 180 = ${fmt(SV2_P - 1, 2)} · 180 = ${fmt(SV2_A, 0)}°.`],
          answer: `${fmt(SV2_A, 0)}°`,
          verify: [[SV2_A, 135, 0]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `${SV3_A}° için darbe periyodun yüzde kaçıdır (görev oranı)? 0° ve 180° için oranlar nedir?`,
          given: ['periyot = 20 ms'],
          solution: [`${SV3_A}°: ${fmt(pulse(SV3_A), 1)} / 20 = %${fmt(SV3_D, 1)}.`, `0°: 1 / 20 = %${fmt((pulse(0) / PERIOD) * 100, 0)}; 180°: 2 / 20 = %${fmt((pulse(180) / PERIOD) * 100, 0)}.`, 'Tüm açı aralığı %5–%10 görev oranına sıkışır.'],
          answer: `%${fmt(SV3_D, 1)} (aralık %5–%10)`,
          verify: [[SV3_D, 7.5, 0]],
        },
        {
          kind: 'turetme', diff: 2,
          q: `Uno’da ${c('analogWrite')} pinlerin çoğunda yaklaşık ${AW_HZ} Hz’lik PWM üretir. Bu sinyalin periyodunu hesapla ve neden servo sürmek için uygun olmadığını göster.`,
          solution: [`Periyot = 1 / ${AW_HZ} s ≈ ${fmt(AW_MS, 2)} ms.`, `Servo 20 ms’de bir darbe bekler; ${fmt(AW_MS, 2)} ms periyotta darbeler 10 kat sık gelir.`, `1,5 ms’lik darbe isteseydin görev oranı 1,5 / ${fmt(AW_MS, 2)} ≈ %${fmt((1.5 / AW_MS) * 100, 0)} olurdu; ayrıca analogWrite’ın 0–255 adımlarıyla %5–%10 aralığında çok az kademe kalır.`, 'Sonuç: servo için 50 Hz ve mikrosaniye hassasiyetinde darbe üreten Servo kütüphanesi kullanılır.'],
          answer: `≈ ${fmt(AW_MS, 2)} ms periyot; servo 20 ms ister, bu yüzden Servo kütüphanesi kullanılır.`,
        },
        {
          kind: 'hesap', diff: 2,
          q: `Programda ${c('aci = map(deger, 0, 1023, 0, 180); aci = constrain(aci, 30, 150);')} var. Potansiyometre ${SV4_X1} ve ${SV4_X2} okuduğunda servo hangi açılara gider?`,
          solution: [`${SV4_X1}: ${SV4_X1} · 180 / 1023 = ${fmt((SV4_X1 * 180) / ADC_MAX, 2)} → ${SV4_A1}; 30–150 arasında → ${clampA(SV4_A1)}°.`, `${SV4_X2}: ${SV4_X2} · 180 / 1023 = ${fmt((SV4_X2 * 180) / ADC_MAX, 2)} → ${SV4_A2}.`, `${SV4_A2} > 150 → constrain üst sınırı döndürür: ${clampA(SV4_A2)}°.`],
          answer: `${SV4_X1} → ${clampA(SV4_A1)}°, ${SV4_X2} → ${clampA(SV4_A2)}°`,
          verify: [[clampA(SV4_A1), 123, 0], [clampA(SV4_A2), 150, 0]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `28BYJ-48 step motoru ${ST1_A}° döndürmek için kaç adım gerekir?`,
          given: ['2048 adım = 360°'],
          solution: [`adım = ${ST1_A} / 360 · 2048 = ${fmt(ST1_A / 360, 2)} · 2048 = ${ST1_N}.`, `Denetim: ${ST1_A}° = 3 çeyrek tur; çeyrek tur 512 adım → 3 · 512 = ${3 * 512}.`],
          answer: `${ST1_N} adım`,
          verify: [[ST1_N, 3 * 512, 0]],
        },
        {
          kind: 'hesap', diff: 3,
          q: `Bir kamera kaydırıcısında 28BYJ-48’i ${ST2_A}° döndüreceksin, hız ${c(`setSpeed(${ST2_RPM})`)} (devir/dakika). Kaç adım atılır, motor gerçekte kaç derece döner ve hareket ne kadar sürer?`,
          given: ['2048 adım/tur', `${ST2_RPM} devir/dk`],
          solution: [`Adım: ${ST2_A} / 360 · 2048 = ${fmt((ST2_A / 360) * SPR, 2)} → yuvarla: ${ST2_N}.`, `Gerçek açı: ${ST2_N} · 360 / 2048 ≈ ${fmt(ST2_REAL, 3)}°.`, `${ST2_RPM} devir/dk → bir tur ${fmt(60 / ST2_RPM, 0)} s; süre = ${ST2_N} / 2048 · ${fmt(60 / ST2_RPM, 0)} ≈ ${fmt(ST2_SEC, 2)} s.`],
          answer: `${ST2_N} adım, ≈ ${fmt(ST2_REAL, 2)}°, ≈ ${fmt(ST2_SEC, 2)} s`,
          verify: [[ST2_N, 569, 0], [ST2_SEC, (ST2_A / 360) * (60 / ST2_RPM), 0.01]],
        },
        {
          kind: 'kavram', diff: 1,
          q: 'Servo ve step motoru “kapalı döngü” ve “açık döngü” kavramlarıyla karşılaştır. Step motor program çalışırken elle çevrilirse ne olur?',
          solution: ['Servo kapalı döngüdür: içindeki potansiyometreyle konumunu ölçer, hedefle farkı kapatır; zorlansa karşı koyar.', 'Step motor açık döngüdür: konumu ölçmez, yalnız attığı adımları sayar.', 'Elle çevrilirse ya da adım kaçırırsa program konumu hâlâ eski sayıya göre bilir; sayı ile gerçek konum ayrışır. Bu yüzden 3B yazıcılar açılışta sınır anahtarına gidip sıfırlanır.'],
          answer: 'Servo ölçer (kapalı), step sayar (açık); elle çevrilen step’in konumu kaybolur.',
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Üç SG90 servoyu Arduino’nun 5V pininden besledin. Servolar aynı anda hareket edince titriyor, LCD’deki yazılar bozuluyor ve kart zaman zaman yeniden başlıyor. Bu belirtileri yorumla ve çözüm öner.',
          solution: ['Servolar hareket anında yüzlerce mA çeker; üçü birlikte USB/regülatörün verebileceğini aşar.', '5 V hattı çöker (gerilim düşer): mikrodenetleyici “brown-out” ile yeniden başlar, LCD ve sensörler kararsızlaşır, servo sinyali de bozulur → titreme.', 'Çözüm: servoları ayrı bir 5 V kaynaktan (ör. 2 A) besle, kaynakların GND’lerini birleştir; servo besleme hattına büyük bir kondansatör (ör. 470 µF) koy.', '**Beklenen ana noktalar:** akım ihtiyacı, gerilim çökmesi/reset, ayrı kaynak + ortak GND.'],
          answer: 'Akım yetersizliği → 5 V çöküyor, kart resetleniyor; ayrı kaynak + ortak GND.',
        },
        {
          kind: 'hesap', diff: 3,
          q: `Robot kolda ${PW_N} servo var ve her biri zorlanınca en çok ≈ ${fmt(PW_I, 1)} A çekebiliyor. Servolar için ayrı 5 V kaynağın en az kaç amper ve kaç watt verebilmesi gerekir? 1 A’lik bir USB adaptörü yeter mi?`,
          solution: [`Toplam akım: ${PW_N} · ${fmt(PW_I, 1)} = ${fmt(PW_TOT, 1)} A.`, `Güç: P = V · I = 5 · ${fmt(PW_TOT, 1)} = ${fmt(PW_P, 1)} W.`, `1 A < ${fmt(PW_TOT, 1)} A: yetmez. Pay bırakarak ≥ 2 A’lik kaynak seçilir.`],
          answer: `≥ ${fmt(PW_TOT, 1)} A, ${fmt(PW_P, 1)} W; 1 A yetmez (2 A seç).`,
          verify: [[PW_P, 7.5, 0]],
        },
        {
          kind: 'kod', diff: 2,
          q: `Servoyu 0°’den 180°’ye birer derece adımlarla, her adımda ${SW_MS} ms bekleyerek süpüren bir döngü yaz. Tek yönlü süpürme yaklaşık kaç saniye sürer?`,
          solution: [`${c(`for (int a = 0; a <= 180; a++) { servo.write(a); delay(${SW_MS}); }`)}`, `Döngü 0’dan 180’e kadar ${SW_STEPS} kez döner.`, `Süre ≈ ${SW_STEPS} · ${SW_MS} ms = ${fmt(SW_SEC, 3)} s.`, 'Bekleme, servonun her adıma yetişmesi içindir; çok kısa tutulursa servo komutların gerisinde kalır.'],
          answer: `for döngüsü; ≈ ${fmt(SW_SEC, 1)} s`,
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Bir kedi maması dağıtıcısı tasarlıyorsun: günde üç kez, kapak 90° açılıp 2 s sonra kapanacak. Ayrıca bir başka projede bir kapağın (helezon) tam 3 tur dönmesi gerekiyor. Her iş için servo mu step motor mu seçersin? Besleme ve güvenlik kararlarını gerekçelendir.',
          solution: ['Kapak (0–90°, belirli açıda tutma): **servo**. Tek pin, açıyı kendisi tutar; `constrain` ile mekanik sınırlar korunur.', 'Helezon (3 tur = 6144 adım): **step motor**. Servo 180°’den fazla dönemez; step tam tur sayısını adımla verir.', 'Besleme: motorlar ayrı 5 V kaynaktan, GND ortak. Step motor çalışmadığında bobinleri kapatmak (ısınmayı önler).', 'Güvenlik: servo dayanağa zorlanmasın (açıyı sınırla); step’te adım kaçırmayı önlemek için hız 10–15 devir/dk altında tutulur; açılışta konum sıfırlaması (sınır anahtarı) düşünülür.', '**Değerlendirme:** açı/tur gereksinimi, kapalı-açık döngü, besleme, sınırlar.'],
          answer: 'Kapak → servo; çok turlu helezon → step (6144 adım); ayrı besleme, açı sınırı, düşük hız.',
        },
      ],
    },

    // ================================================================ 8.6
    {
      id: 'l8-role',
      intro: [
        { h: 'Röle: küçük pin, büyük yük' },
        { p: 'Arduino pini 5 V’ta önerilen en çok 20 mA (mutlak sınır 40 mA) verebilir; fan, pompa ya da lamba için yetmez. **Röle**, içindeki **bobin** enerjilenince mekanik bir **kontağı** çeken elektrikli bir anahtardır. Kontak tarafı bobinden elektriksel olarak **yalıtılmıştır**: 5 V’luk kart 12 V’luk fanı ya da (uzman işi olarak) şebeke yükünü anahtarlayabilir.' },
        { list: ['**COM**: ortak uç.', '**NC** (normalde kapalı): röle bırakıkken COM’a bağlı.', '**NO** (normalde açık): röle çekince COM’a bağlanır. Röle çekince çalışacak yük NO–COM üzerinden kendi kaynağıyla seri bağlanır.'] },
        { p: 'Röle modülünde bobini süren bir **transistör**, bobin kapanırken oluşan ters gerilim darbesini söndüren **serbest geçiş (flyback) diyotu**, bazılarında **optokuplör** ve bir durum LED’i bulunur. Ders modülü **aktif-LOW**’dur: `digitalWrite(IN, LOW)` röleyi çeker, HIGH bırakır; bu yüzden `setup()` içinde önce HIGH yazılır.' },
        { formula: 'P = V · I', where: 'Kontağın anahtarladığı güç. Ör. 12 V · 0,15 A = 1,8 W. Tipik modül kontağı 10 A’e kadar dayanır.' },
        { h: 'Histerezis' },
        { p: 'Gaz alarmı fanı okuma **400**’ü geçince açar, ancak **350**’nin altına inince kapatır. Tek eşik olsaydı okuma eşik çevresinde oynarken röle sürekli tıkırdar, kontaklar yıpranırdı. Çekme ve bırakma eşikleri arasındaki bu boşluğa **histerezis** denir.' },
        { fig: hysPlot, caption: 'Okuma 400’ü geçince fan açılır; 350’nin altına inene kadar açık kalır.' },
        { box: 'warn', text: '230 V şebeke hayati tehlikedir; öğrenirken 12–24 V DC yüklerle çalış. Yükü NC–COM’a bağlamak mantığı tersine çevirir; yükün kendi kaynağını unutmak da sık hatadır: kontak enerji vermez, yalnızca devreyi tamamlar.' },
        { recap: ['Bobin (kontrol) + kontak (yük), aralarında yalıtım.', 'Yük + kaynağı NO–COM’a seri.', 'Aktif-LOW: LOW çeker; setup’ta önce HIGH.', 'Histerezis tıkırdamayı önler.', 'Röle yalnız açar-kapar; hız ayarı için MOSFET + PWM.'] },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Rölenin COM, NO ve NC uçlarını açıkla. Gaz gelince çalışacak bir fanı hangi uçlara bağlarsın ve fanın kendi 12 V kaynağı devrenin neresinde olmalıdır?',
          solution: ['COM ortak uçtur; röle bırakıkken COM–NC bağlı, çekince COM–NO bağlıdır.', 'Fan yalnız röle çekince (gaz gelince) çalışmalı → NO–COM kullanılır.', 'Devre: 12 V (+) → COM; NO → fanın + ucu; fanın − ucu → 12 V (−). Kontak bir anahtardır, enerjiyi 12 V kaynak verir.', '**Beklenen ana noktalar:** NO seçimi, seri devre, ayrı kaynak.'],
          answer: 'Fan NO–COM üzerinden 12 V kaynakla seri; röle çekince devre tamamlanır.',
        },
        {
          kind: 'hesap', diff: 1,
          q: `Bir fan ${F_V} V’ta ${fmt(F_I, 2)} A çekiyor. Röle kontağı kaç watt anahtarlıyor? Fanın eşdeğer direnci kaç ohm’dur?`,
          given: [`V = ${F_V} V`, `I = ${fmt(F_I, 2)} A`],
          solution: [`P = V · I = ${F_V} · ${fmt(F_I, 2)} = ${fmt(F_P, 1)} W.`, `R = V / I = ${F_V} / ${fmt(F_I, 2)} = ${fmt(F_R, 0)} Ω.`, `Denetim: P = V² / R = ${F_V * F_V} / ${fmt(F_R, 0)} = ${fmt((F_V * F_V) / F_R, 1)} W.`],
          answer: `${fmt(F_P, 1)} W, ${fmt(F_R, 0)} Ω`,
          verify: [[F_P, (F_V * F_V) / F_R, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Bir Arduino pini 5 V’ta önerilen en çok 20 mA verir. ${LMP_V} V, ${LMP_I} A’lik bir lamba bu gücün kaç katıdır? Pin lambayı doğrudan neden süremez (iki neden)?`,
          solution: [`Pinin gücü: 5 · 0,02 = ${fmt(PIN_P, 1)} W.`, `Lamba: ${LMP_V} · ${LMP_I} = ${LMP_P} W.`, `Oran: ${LMP_P} / ${fmt(PIN_P, 1)} = ${fmt(LMP_P / PIN_P, 0)} kat.`, `Neden 1: akım ${LMP_I} A, pinin sınırının yüz katı. Neden 2: pin ${LMP_V} V veremez, en çok 5 V verir.`],
          answer: `${fmt(LMP_P / PIN_P, 0)} kat; akım ve gerilim yetmez.`,
          verify: [[LMP_P / PIN_P, 480, 0]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Gaz alarmında çekme eşiği ${R_CEK}, bırakma eşiği ${R_BIR} olarak değiştirildi. MQ-2’nin analog çıkışı hangi gerilimlerde fanı açtırır ve kapattırır? Histerezis bandı kaç milivolttur?`,
          given: ['V = sayı · 5 / 1023'],
          solution: [`Çekme: ${R_CEK} · 5 / 1023 ≈ ${fmt(adcV(R_CEK), 3)} V.`, `Bırakma: ${R_BIR} · 5 / 1023 ≈ ${fmt(adcV(R_BIR), 3)} V.`, `Bant: ${fmt(adcV(R_CEK), 3)} − ${fmt(adcV(R_BIR), 3)} ≈ ${fmt((adcV(R_CEK) - adcV(R_BIR)) * 1000, 0)} mV (= ${R_CEK - R_BIR} basamak · 4,89 mV).`],
          answer: `Açılış ≈ ${fmt(adcV(R_CEK), 2)} V, kapanış ≈ ${fmt(adcV(R_BIR), 2)} V, bant ≈ ${fmt((adcV(R_CEK) - adcV(R_BIR)) * 1000, 0)} mV`,
          verify: [[(adcV(R_CEK) - adcV(R_BIR)) * 1000, ((R_CEK - R_BIR) * 5000) / ADC_MAX, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Kart USB’den (en çok 500 mA) besleniyor. 5 V hattına ${N_COIL} röle bobini (her biri çekiliyken ${I_COIL * 1000} mA), MQ-2 ısıtıcısı (${I_MQ * 1000} mA) ve Uno’nun kendisi (≈ ${I_UNO * 1000} mA) bağlı. Toplam akım ne kadardır, USB yeter mi?`,
          solution: [`Bobinler: ${N_COIL} · ${I_COIL * 1000} = ${N_COIL * I_COIL * 1000} mA.`, `Toplam: ${N_COIL * I_COIL * 1000} + ${I_MQ * 1000} + ${I_UNO * 1000} = ${fmt(I_TOT * 1000, 0)} mA.`, `${fmt(I_TOT * 1000, 0)} mA < 500 mA: yeter. Fan ise ayrı 12 V kaynaktan beslenir; akımı karttan geçmez.`],
          answer: `${fmt(I_TOT * 1000, 0)} mA — yeter.`,
          verify: [[I_TOT * 1000, 340, 0.001]],
        },
        {
          kind: 'yorum', diff: 2,
          q: `Gaz okumaları sırasıyla ${HYS_SEQ.join(', ')} geliyor; program okuma 400’ü geçince fanı açıyor, 350’nin altına inince kapatıyor. Başta fan kapalı. Her okumadan sonra fanın durumunu yaz ve sonucu yorumla.`,
          fig: hysPlot,
          solution: [...HYS_SEQ.map((v, i) => `${v} → fan ${HYS_OUT[i] ? 'açık' : 'kapalı'}${i === 0 ? ' (400’ü geçmedi)' : ''}.`), `Fan ${HYS_ON_N} ölçümde açık. 390 ve 360’ta fan açık kalır çünkü 350’nin altına inilmedi; sondaki 410’dan önceki 380 ise aşağıdan gelindiği için fanı açmaz. Durum yalnız okumaya değil **geçmişe** bağlıdır.`],
          answer: HYS_SEQ.map((v, i) => `${v}:${HYS_OUT[i] ? 'açık' : 'kapalı'}`).join(', '),
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Aktif-LOW röle modülünde `setup()` içinde neden önce `digitalWrite(7, HIGH)` yazılır? IN teli koparsa röle ne yapar? Bu davranış güvenlik açısından neden önemlidir?',
          solution: ['Aktif-LOW: LOW = çek. Pin çıkış yapılınca LOW başlar; HIGH yazılmazsa röle açılışta çeker ve yük kendiliğinden çalışır.', 'IN teli koparsa giriş LOW’a çekilemez; modüldeki devre bırakık konumda kalır → yük çalışmaz.', 'Güvenlik: arıza (tel kopması, kartın kapanması) durumunda yükün **güvenli** konuma geçmesi istenir. Hangi durumun güvenli olduğuna göre NO/NC seçimi yapılır.'],
          answer: 'Açılışta istemeden çekmesin diye; IN koparsa röle bırakık kalır.',
        },
        {
          kind: 'devre', diff: 3,
          q: `Kendi röle sürücünü yapıyorsun: bobin ${I_COIL * 1000} mA çekiyor, NPN transistörün akım kazancı hFE = ${HFE}. Transistörü kesin doymaya sokmak için baz akımını gereken en küçük değerin ${IB_K} katı seçiyorsun. Arduino pini (5 V) ile baz arasına kaç ohm direnç koyarsın? (V_BE ≈ 0,7 V)`,
          given: [`I_C = ${I_COIL * 1000} mA`, `hFE = ${HFE}`, `katsayı = ${IB_K}`, 'V_BE ≈ 0,7 V'],
          solution: [`En küçük baz akımı: I_B = I_C / hFE = ${I_COIL * 1000} / ${HFE} = ${fmt(IB_MIN * 1000, 2)} mA.`, `${IB_K} katı: ${fmt(IB * 1000, 1)} mA (pin sınırının çok altında).`, `R_B = (5 − 0,7) / ${fmt(IB * 1000, 1)} mA = ${fmt(RB, 0)} Ω.`, 'Standart değer: 1 kΩ (biraz daha fazla baz akımı, doyma garanti). Bobine ters paralel flyback diyotu da eklenmelidir.'],
          answer: `≈ ${fmt(RB, 0)} Ω → 1 kΩ standart`,
          verify: [[RB, 4.3 / 0.0035, 0.001]],
        },
        {
          kind: 'yorum', diff: 3,
          q: 'Kendi yaptığın röle devresinde flyback diyotunu unuttun. Birkaç gün çalıştıktan sonra transistör bozuldu. Neden? Diyot nasıl bağlanmalıydı?',
          solution: ['Bobin bir indüktördür; akımı aniden kesilince (V = L · di/dt) kendisi ters yönde çok yüksek bir gerilim darbesi üretir.', 'Bu darbe transistörün kollektör–emetör dayanımını aşar; her kapanışta zorlanan transistör sonunda bozulur.', 'Diyot bobine **ters paralel** bağlanır: katot +5 V tarafına, anot transistör (kollektör) tarafına. Normal çalışmada iletmez; kapanışta bobin akımına dolaşacak bir yol verir ve gerilimi ≈ 0,7 V’ta sınırlar.', '**Beklenen ana noktalar:** endüktif darbe, transistör dayanımı, diyot yönü.'],
          answer: 'Bobinin kapanış darbesi transistörü bozdu; diyot bobine ters paralel (katot +5 V’ta).',
        },
        {
          kind: 'kod', diff: 2,
          q: `Aktif-LOW röle (pin 7), MQ-2 (A0) ve histerezisli gaz alarmının ${c('setup')} ve ${c('loop')} bölümlerini yaz: okuma 400’ü geçince fan açılsın, 350’nin altına inince kapansın.`,
          solution: [`${c('const int ESIK = 400; bool fan = false;')}`, `${c('void setup() { pinMode(7, OUTPUT); digitalWrite(7, HIGH); Serial.begin(9600); }')}`, `${c('int g = analogRead(A0);')}`, `${c('if (!fan && g > ESIK) fan = true;')}  ${c('else if (fan && g < ESIK - 50) fan = false;')}`, `${c('digitalWrite(7, fan ? LOW : HIGH);')}  ${c('delay(200);')}`, 'fan değişkeni geçmişi hatırlar; aktif-LOW olduğu için açıkken LOW yazılır.'],
          answer: 'Durum değişkeni + iki eşik; aktif-LOW: açıkken LOW.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Toprak nemine göre çalışan bir sulama pompası (12 V, 1 A) tasarla. Röle bağlantısı, eşik ve histerezis, pompanın kuru çalışmasına ve kartın kilitlenmesine karşı güvenlik önlemlerini gerekçelendir.',
          solution: ['Bağlantı: pompa + 12 V kaynak NO–COM üzerinden seri; röle bırakıkken (kart kapalı/arızalı) pompa durur → güvenli. Kontak 10 A’lik, 1 A rahat.', 'Kontrol: toprak kuru eşiği geçince aç, yeterince ıslanınca kapat (iki ayrı eşik → histerezis); ölçümü birkaç kez ortalama.', 'Güvenlik: en uzun çalışma süresi sınırı (ör. 60 s; millis ile) ve iki sulama arası bekleme; depo boşsa (seviye sensörü) pompayı çalıştırma.', 'Kart besleme: pompa ayrı kaynaktan, GND’ler (sensör ölçümü için) uygun şekilde bağlı; aktif-LOW ise setup’ta önce HIGH.', '**Değerlendirme:** NO seçimi, histerezis, süre sınırı, ayrı besleme.'],
          answer: 'NO–COM + ayrı 12 V; iki eşikli kontrol; süre sınırı ve kuru çalışma koruması.',
        },
      ],
    },
  ],
};
