// Seviye 31 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l31.js içindedir.
import { plot, sketch, sym, ARROW_DEF } from './kit.js';
import { fmt, F_CPU, R_OUT, R_PU, T0_OVF, LSB, V_DIV, CODE_DIV, T_CONV, T_BIT, UBRR } from './l31.js';

const bin8 = (v) => (v & 0xff).toString(2).padStart(8, '0').replace(/(....)(....)/, '$1 $2');

const hex2 = (v) => `0x${(v & 0xff).toString(16).toUpperCase().padStart(2, '0')}`;

const pct = (v, d = 2) => `${v >= 0 ? '+' : '−'}%${fmt(Math.abs(v), d)}`;

// 31.1: maske zinciri, LED yükü, pull-up ile sensör
const P_E0 = 0b01100101;

const P_E1 = P_E0 | (1 << 4) | (1 << 1);

const P_E2 = P_E1 & ~(1 << 6) & 0xff;

const P_E3 = P_E2 ^ (1 << 0);

const LED_R = 330;

 // Ω
const LED_VF = 2.0;

 // V
const I_E2 = ((5 - LED_VF) / (LED_R + R_OUT)) * 1000;

 // mA
const V_E2 = 5 - (I_E2 / 1000) * R_OUT;

const R_SENS = 22;

 // kΩ
const V_SENS = (5 * R_SENS) / (R_SENS + R_PU);

const R_LOW_MAX = (R_PU * 1.5) / 3.5;

// 31.2: Timer2 kare dalga, Timer1 kesme, ön bölücü tablosu, kayma
const ocrSq = (N, f) => F_CPU / (2 * N * f) - 1;

const ocrInt = (N, f) => F_CPU / (N * f) - 1;

const T2_PRE = [1, 8, 32, 64, 128, 256, 1024];

const T1_PRE = [1, 8, 64, 256, 1024];

const SQ_F = 2000;

 // Hz
const T2_N = T2_PRE.find((N) => ocrSq(N, SQ_F) <= 255);

const T2_OCR = ocrSq(T2_N, SQ_F);

const T2_N8 = ocrSq(8, SQ_F);

const IRQ_F = 100;

 // Hz
const T1_N = T1_PRE.find((N) => ocrInt(N, IRQ_F) <= 65535);

const T1_OCR = ocrInt(T1_N, IRQ_F);

const T1_OCR_N1 = ocrInt(1, IRQ_F);

const tickTxt = (N) => (N < 16 ? `${fmt(N / 16, N === 1 ? 4 : 1)} µs` : `${N / 16} µs`);

const spanTxt = (s) => (s < 1 ? `${fmt(s * 1000, 3)} ms` : `${fmt(s, 3)} s`);

const T1_ROWS = T1_PRE.map((N) => [String(N), tickTxt(N), spanTxt((65536 * N) / F_CPU), `${fmt(F_CPU / N / 65536, 2)} Hz`]);

const WORK_MS = 3;

const DRIFT_T = 1000 + WORK_MS;

 // ms
const DRIFT_DAY = (86400 * WORK_MS) / DRIFT_T;

 // s/gün
const OBO_F = F_CPU / (256 * (62500 + 1));

 // OCR1A = 62500 yanlışlıkla
const OBO_DAY = 86400 * (1 / OBO_F - 1);

 // s/gün
const MICROS_WRAP = 2 ** 32 / 1e6 / 60;

 // dk
const MILLIS_WRAP = 2 ** 32 / 1000 / 86400;

// 31.3: kodlayıcı yükü, vektör adresi, RC süzgeç tasarımı
const ENC_PPR = 600;

const ENC_RPM = 3000;

const F_ENC = (ENC_PPR * ENC_RPM) / 60;

 // Hz
const ISR_CYC = { yanit: 4, jmp: 3, sakla: 40, govde: 20, reti: 4 };

const ISR_N = Object.values(ISR_CYC).reduce((a, b) => a + b, 0);

const T_ISR = (ISR_N / F_CPU) * 1e6;

 // µs
const LOAD_ENC = F_ENC * T_ISR * 1e-6 * 100;

 // %
const VEC_RX = 19;

const VEC_WORD = 2 * (VEC_RX - 1);

const BOUNCE_MS = 5;

const TAU_MIN = 5 * BOUNCE_MS;

 // ms
const C_MIN = TAU_MIN / 10;

 // µF (R = 10 kΩ)
const C_STD = [1, 1.5, 2.2, 3.3, 4.7, 6.8, 10].find((c) => c >= C_MIN);

const TAU_STD = 10 * C_STD;

 // ms
const T_IL = TAU_STD * Math.log(5 / 1.5);

 // ms
const DROP_2MS = (1 - Math.exp(-2 / 10)) * 100;

// 31.4: SAR izi, LM35, aşırı örnekleme, ADC ön bölücü
function sarTrace(v, vref = 5, bits = 10) {
  const lsb = vref / 2 ** bits;
  let code = 0;
  const rows = [];
  for (let k = bits - 1; k >= 0; k--) {
    const trial = code | (1 << k);
    const keep = trial * lsb <= v;
    rows.push({ k, trial, vt: trial * lsb, keep });
    if (keep) code = trial;
  }
  return { code, rows };
}

const SAR_V = 3.3;

const SAR = sarTrace(SAR_V);

const SAR_TXT = SAR.rows.map((r) => `b${r.k}: ${fmt(r.vt, 3)} V ${r.keep ? '≤' : '>'} ${fmt(SAR_V, 2)} V → ${r.keep ? '1' : '0'}`);

const LM_V = 0.25;

 // V (25 °C, 10 mV/°C)
const LM_C5 = Math.floor((LM_V * 1024) / 5);

const LM_C11 = Math.floor((LM_V * 1024) / 1.1);

const LM_RES5 = ((5 / 1024) / 0.01);

 // °C/LSB
const LM_RES11 = ((1.1 / 1024) / 0.01);

const OS_M = 16;

const OS_BITS = Math.log(OS_M) / Math.log(4);

const OS_LSB = (5 / 2 ** (10 + OS_BITS)) * 1000;

 // mV
const OS_T = OS_M * T_CONV;

 // µs
const OS_RATE = 1e6 / OS_T;

 // Hz
const ADC_ROWS = [2, 4, 8, 16, 32, 64, 128].map((N) => {
  const f = F_CPU / N / 1000;
  return [String(N), f >= 1000 ? `${fmt(f / 1000, 0)} MHz` : `${fmt(f, 0)} kHz`, `${String((13 * N) / 16).replace('.', ',')} µs`, f >= 50 && f <= 200 ? 'tam 10 bit' : 'çözünürlük düşer'];
});

const KOD_MAX = 1023;

// Üç ADC aktarım modeli: ders kitabı SAR (taban), veri sayfası ideali (½ LSB kaydırılmış geçişler = yuvarlama), simülatör (src/mcu/runtime.js: round(V / V_CC · 1023))
const adcFloor = (v) => Math.min(KOD_MAX, Math.floor((v * 1024) / 5));

const adcDs = (v) => Math.min(KOD_MAX, Math.round((v * 1024) / 5));

const adcSim = (v) => Math.max(0, Math.min(KOD_MAX, Math.round((v / 5) * KOD_MAX)));

const ADC_MODEL_ROWS = [0.25, 1.0, 3.3, 4.0, 4.999].map((v) => [`${fmt(v, v === 4.999 ? 3 : 2)} V`, fmt((v * 1024) / 5, 2), String(adcFloor(v)), String(adcDs(v)), String(adcSim(v))]);

const OVF_S16 = (((KOD_MAX * 500 + 32768) % 65536) + 65536) % 65536 - 32768;

 // 16 bitlik int çarpımı
const OVF_RES = Math.trunc(OVF_S16 / KOD_MAX);

// 31.5: baud tablosu, paket süresi, eşlik
const ubrr = (baud, div) => Math.round(F_CPU / (div * baud) - 1);

const realBaud = (u, div) => F_CPU / (div * (u + 1));

const baudErr = (baud, div) => ((realBaud(ubrr(baud, div), div) - baud) / baud) * 100;

const BAUD_ROWS = [19200, 38400, 57600, 115200].map((b) => [String(b), String(ubrr(b, 16)), pct(baudErr(b, 16)), String(ubrr(b, 8)), pct(baudErr(b, 8))]);

const B115 = 115200;

const U115 = ubrr(B115, 16);

const U115X = ubrr(B115, 8);

const E115 = baudErr(B115, 16);

const E115X = baudErr(B115, 8);

const PKT_N = 64;

const PKT_BAUD = 57600;

const PKT_T = (PKT_N * 11) / PKT_BAUD * 1000;

 // ms, 8E1
const PKT_RATE = PKT_BAUD / 11;

 // bayt/s
const PAR_B = 0x3a;

const PAR_BITS = Array.from({ length: 8 }, (_, i) => (PAR_B >> i) & 1);

const PAR_ONES = PAR_BITS.reduce((a, b) => a + b, 0);

const PAR_EVEN = PAR_ONES % 2;

const LINE_CH = 100;

// 8N1 alıcı toleransı: ideal orta örnekleme ile veri sayfası formülü (D = 8, S = 16, S_F = 8, S_M = 9)
const UT_IDEAL = (0.5 / 9.5) * 100;

const UT_SLOW8 = ((9 * 16) / (16 - 1 + 8 * 16 + 8) - 1) * 100;

const UT_FAST8 = ((10 * 16) / (9 * 16 + 9) - 1) * 100;

const BLOCK_MS = ((LINE_CH - 64) * 10 * 1000) / 9600;

const pinFig = sketch(
  `${ARROW_DEF}${sym.box(70, 40, 90, 26, 'DDRx.n (yön)')}${sym.box(70, 85, 90, 26, 'PORTx.n')}${sym.box(70, 130, 90, 26, 'PINx.n (oku)')}` +
    `<path class="sk-s" d="M150 85 L190 65 V105 Z"/>${sym.text(176, 89, '▷', 'sk-p')}${sym.wire([[115, 85], [150, 85]])}${sym.wire([[115, 40], [170, 40], [170, 75]])}` +
    `${sym.wire([[190, 85], [300, 85]])}${sym.dot(240, 85)}${sym.resistor(240, 50, 'R_pu ≈ 35 kΩ', true)}${sym.wire([[240, 25], [240, 14]])}${sym.text(240, 11, 'V_CC')}` +
    `${sym.wire([[240, 85], [240, 130], [115, 130]])}${sym.box(325, 85, 44, 26, 'Pin')}${sym.text(214, 100, '25 Ω', 'sk-al')}${sym.text(300, 140, 'DDR = 0 ve PORT = 1 → pull-up açık', 'sk-al')}`,
  380,
  160,
);

const ctcFig = plot({
  series: [
    { pts: Array.from({ length: 9 }, (_, k) => [[k, 0], [k + 1, 3]]).flat(), label: 'TCNT1' },
    { pts: Array.from({ length: 10 }, (_, k) => [[k, k % 2 ? -1 : -2.2], [k + 1, k % 2 ? -1 : -2.2]]).flat(), label: 'OC1A (çevir)', color: '#f59e0b' },
  ],
  x0: 0,
  x1: 9,
  y0: -2.6,
  y1: 4.2,
  xlabel: 'Zaman (eşleşme periyodu)',
  ylabel: '',
  ticksY: [],
  hlines: [{ y: 3, label: 'OCR1A' }],
});

const bouncePts = [[0, 1], [2, 1], [2, 0], [2.4, 0], [2.4, 1], [2.8, 1], [2.8, 0], [3.2, 0], [3.2, 1], [3.6, 1], [3.6, 0], [8, 0], [8, 1], [8.4, 1], [8.4, 0], [8.8, 0], [8.8, 1], [9.2, 1], [9.2, 0], [9.6, 0], [9.6, 1], [12, 1]];

const bounceFig = plot({ series: [{ pts: bouncePts, label: 'Buton hattı' }], x0: 0, x1: 12, y0: -0.3, y1: 1.5, xlabel: 'Zaman', ylabel: '', ticksY: [0, 1], ticksX: [] });

const sarPts = (() => {
  const pts = [];
  let code = 0;
  for (let k = 0; k < 10; k++) {
    const trial = code | (1 << (9 - k));
    pts.push([k, trial * LSB], [k + 1, trial * LSB]);
    if (trial * LSB <= V_DIV) code = trial;
  }
  return pts;
})();

const sarFig = plot({ series: [{ pts: sarPts, label: 'V_DAC (deneme)' }], x0: 0, x1: 10, y0: 0, y1: 3, xlabel: 'Adım (bit 9 → bit 0)', ylabel: 'V', hlines: [{ y: V_DIV, label: `V_giriş = ${fmt(V_DIV, 3)} V` }] });

const framePts = (() => {
  const bits = [0, ...Array.from({ length: 8 }, (_, i) => (0x4b >> i) & 1), 1];
  const pts = [[-1.5, 1], [0, 1]];
  bits.forEach((b, i) => pts.push([i, b], [i + 1, b]));
  pts.push([11.5, 1]);
  return pts;
})();

const frameFig = plot({
  series: [{ pts: framePts, label: '‘K’ = 0x4B' }],
  x0: -1.5,
  x1: 11.5,
  y0: -0.5,
  y1: 1.8,
  xlabel: 'Bit süresi (T = 1 / baud)',
  ylabel: '',
  ticksY: [0, 1],
  ticksX: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  vlines: [{ x: 0, label: 'başlangıç' }, { x: 9, label: 'bitiş' }],
});

const mcuFig = sketch(
  `${ARROW_DEF}${sym.box(60, 80, 100, 44, 'AVR çekirdeği')}${sym.text(60, 96, 'R0…R31, ALU', 'sk-al')}` +
    `${sym.box(60, 150, 100, 28, 'Flash 32 kB')}${sym.arrow(60, 136, 60, 104)}${sym.text(66, 124, 'komut', 'sk-al', 'start')}` +
    `${sym.wire([[110, 80], [370, 80]])}${sym.text(283, 96, 'veri yolu', 'sk-al')}` +
    [['SRAM 2 kB', 'Timer0/1/2'], ['EEPROM 1 kB', 'ADC 10 bit'], ['G/Ç B, C, D', 'USART']]
      .map(([a, b], i) => {
        const x = 160 + i * 82;
        return `${sym.box(x, 38, 78, 28, a)}${sym.wire([[x, 52], [x, 80]])}${sym.dot(x, 80)}${sym.box(x, 124, 78, 28, b)}${sym.wire([[x, 80], [x, 110]])}`;
      })
      .join('') +
    `${sym.text(240, 160, 'çevre birimi = veri adresindeki yazmaçlar', 'sk-al')}`,
  380,
  170,
);

const driftJit = [0, 3, -2, 4, -1, 2, -3, 1, 3, -2, 2];

const driftFig = plot({
  series: [
    { pts: driftJit.map((_, k) => [k, 12 * k]), label: 'onceki = micros() (kayar)' },
    { pts: driftJit.map((j, k) => [k, j]), label: 'sonraki += T (yalnız seğirme)', color: '#22c55e' },
  ],
  x0: 0,
  x1: 10,
  y0: -10,
  y1: 130,
  xlabel: 'Periyot sayısı',
  ylabel: 'Kenar hatası (µs)',
});

const isrFig = sketch(
  `${ARROW_DEF}${sym.box(62, 35, 110, 26, 'komut k biter')}${sym.box(190, 35, 110, 26, 'bayrak ve I = 1?')}${sym.box(318, 35, 110, 26, 'PC yığına, I = 0')}` +
    `${sym.arrow(117, 35, 134, 35)}${sym.arrow(245, 35, 262, 35)}${sym.arrow(318, 48, 318, 91)}${sym.text(310, 74, '4 + 3 çevrim', 'sk-al', 'end')}` +
    `${sym.box(318, 105, 110, 26, 'vektör → JMP')}${sym.box(190, 105, 110, 26, 'ISR gövdesi')}${sym.box(62, 105, 110, 26, 'RETI: I = 1')}` +
    `${sym.arrow(262, 105, 246, 105)}${sym.arrow(134, 105, 118, 105)}${sym.arrow(62, 118, 62, 136)}${sym.text(10, 150, 'loop(): komut k + 1', 'sk-t', 'start')}` +
    `${sym.text(190, 140, 'saklama + gövde + geri yükleme', 'sk-al')}`,
  380,
  160,
);

const quantFig = plot({
  series: [
    { pts: Array.from({ length: 8 }, (_, k) => [[k * 0.625, k], [(k + 1) * 0.625, k]]).flat(), label: '3 bit kod = ⌊V · 8 / 5⌋' },
    { pts: [[0, 0], [5, 8]], label: 'nicelemesiz V · 8 / 5', color: '#f59e0b', dash: true },
  ],
  x0: 0,
  x1: 5,
  y0: 0,
  y1: 10,
  xlabel: 'V_giriş (V)',
  ylabel: 'Kod',
  ticksX: [0, 1.25, 2.5, 3.75, 5],
  ticksY: [0, 1, 2, 3, 4, 5, 6, 7],
});

const U_BITS = [0, ...Array.from({ length: 8 }, (_, i) => (0x55 >> i) & 1), 1];

const uLevel = (t) => (t < 0 || t >= 10 ? 1 : U_BITS[Math.floor(t)]);

const FAST = 0.94;

const sampleFig = plot({
  series: [{ pts: [[-1.5, 1], [0, 1], ...U_BITS.flatMap((b, i) => [[i, b], [i + 1, b]]), [11.5, 1]], label: '‘U’ = 0x55, 8N1' }],
  x0: -1.5,
  x1: 11.5,
  y0: -0.5,
  y1: 1.8,
  xlabel: 'Verici bit süresi (T)',
  ylabel: '',
  ticksY: [0, 1],
  ticksX: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  marks: U_BITS.map((_, k) => {
    const t = (k + 0.5) * FAST;
    return { x: t, y: uLevel(t), label: k === 9 ? 'bitiş = 0 !' : '' };
  }),
});

export const THEORY = {
  'l31-port': [
      { h: 'Neden önemli?' },
      { p: 'Bir çamaşır makinesinin kartı kapak anahtarını okur, motor rölesini sürer, ekrandaki LED’leri yakar. Bunların hepsi birkaç **yazmacın** bitleridir. `digitalWrite()` rahattır ama tek çağrısı gerçek kartta birkaç µs sürer ve bir seferde tek pin değiştirir. Adım motoru, LED şeridi ya da yazılımsal haberleşme gibi işlerde aynı anda dört pini tek çevrimde (62,5 ns) değiştirmek gerekir: bunun yolu yazmaca doğrudan yazmaktır. Ayrıca “pin neden 4,7 V gösteriyor, giriş neden kararsız” sorularının cevabı da pinin elektriksel modelindedir.' },
      { h: 'Mikrodenetleyici = işlemci + bellek + çevre birimleri' },
      { p: 'ATmega328P 8 bitlik, **Harvard mimarili** bir RISC işlemcidir: program belleği (32 kB Flash) ile veri belleği (2 kB SRAM) ayrı yollardadır; 1 kB EEPROM kalıcı veri tutar. 16 MHz’de bir saat çevrimi 62,5 ns’dir ve komutların çoğu tek çevrimde biter. Zamanlayıcı, ADC, UART gibi çevre birimleri işlemciye **bellek haritalı yazmaçlarla** bağlanır: yazmaca yazmak donanımı ayarlar, okumak durumunu verir.' },
      { p: '**Neden Harvard?** Tek bellekli (von Neumann) yapıda komut ve veri aynı yolu sırayla kullanır. AVR’de iki ayrı yol olduğu için işlemci bir komutu yürütürken bir sonrakini Flash’tan getirebilir (iki aşamalı boru hattı). Sonuç: 16 MHz’de saniyede ≈ 16 milyon komut. Benzetme: mutfağa malzeme ve tarif iki ayrı kapıdan gelir. Benzetmenin bozulduğu yer: AVR Flash’taki sabit tabloları veri olarak da okuyabilir (`PROGMEM`, `LPM` komutu), yalnız bu erişim yavaştır ve özel komut ister.' },
      { fig: mcuFig, caption: 'ATmega328P’nin basitleştirilmiş blok şeması. Komutlar Flash’tan ayrı yoldan gelir (Harvard); çevre birimleri veri adres uzayındaki yazmaçlarla yönetilir.' },
      { p: 'Çekirdeğin 32 genel amaçlı yazmacı (R0…R31) vardır; ALU yalnız bunlarla işlem yapar. G/Ç yazmaçları veri adres uzayında 0x20–0x5F aralığındadır: **PINB 0x23, DDRB 0x24, PORTB 0x25** (port C ve D aynı üçlüyü 0x26… ve 0x29… adreslerinde tekrarlar). İlk 32 G/Ç adresindeki yazmaçların tek bir biti `sbi` / `cbi` komutlarıyla 2 çevrimde kurulup silinebilir.' },
      { h: 'Her port için üç yazmaç' },
      { table: { head: ['Yazmaç', 'Görev', 'Arduino karşılığı'], rows: [['DDRx', 'Yön: 1 = çıkış, 0 = giriş', '`pinMode()`'], ['PORTx', 'Çıkışta seviye; girişte 1 = iç pull-up açık', '`digitalWrite()`'], ['PINx', 'Pinin o andaki gerçek seviyesi (salt okunur)', '`digitalRead()`']] } },
      { fig: pinFig, caption: 'Tek bir G/Ç pininin basitleştirilmiş yapısı. Uno’da PORTB = D8…D13, PORTC = A0…A5, PORTD = D0…D7.' },
      { table: { head: ['Port', 'Bitler', 'Uno pinleri', 'Not'], rows: [['B', '0…5', 'D8…D13', 'bit 6–7 kristale ayrılmış; D13 = yerleşik LED'], ['C', '0…5', 'A0…A5', 'bit 6 RESET; analog girişler dijital de kullanılabilir'], ['D', '0…7', 'D0…D7', 'D0/D1 = UART RX/TX (USB bağlantısı)']] } },
      { p: '**Neden PORT ve PIN ayrı?** PORTx senin *istediğin* seviyeyi tutan bir mandaldır (latch); PINx ise pinin *gerçekte* ne olduğunu okur. Pin kısa devreye ya da ağır yüke bağlıysa ikisi farklı çıkar. Girişin durumunu PORTx’ten okumaya çalışmak bu yüzden yanlıştır: yalnız kendi yazdığın değeri geri alırsın.' },
      { h: 'Bit maskeleme: oku – değiştir – yaz' },
      { p: 'Bir yazmaçtaki sekiz bit sekiz ayrı pini yönetir. Yalnız birini değiştirmek için yazmaç okunur, **maske** ile işlenir ve geri yazılır; diğer bitler korunur.' },
      { table: { head: ['İşlem', 'C ifadesi', 'Mantık'], rows: [['n. biti kur', '`PORTB |= (1 << n);`', 'x VEYA 1 = 1, x VEYA 0 = x'], ['n. biti temizle', '`PORTB &= ~(1 << n);`', 'x VE 0 = 0, x VE 1 = x'], ['n. biti çevir', '`PORTB ^= (1 << n);`', 'x ÖZEL VEYA 1 = x̄'], ['n. biti sına', '`if (PIND & (1 << n))`', 'Maske dışındaki bitler sıfırlanır']] } },
      { p: '**Neden çalışır?** Mantık özdeşlikleri: x VEYA 0 = x, x VEYA 1 = 1; x VE 1 = x, x VE 0 = 0; x ÖZEL VEYA 0 = x, x ÖZEL VEYA 1 = x̄. Maske, değiştirmek istediğin bit konumlarında “etkili”, diğerlerinde “etkisiz” elemanı taşır. `(1 << n)` yalnız n. biti 1 olan sayıdır; `~` onu yalnız n. biti 0 olan maskeye çevirir. C’de `1 << n` bir `int`’tir ve AVR’de `int` 16 bittir: 32 bitlik bir değişkende 16. bit ve üstü için `1UL << n` yazmak gerekir.' },
      { code: '// gerçek kartta (simülatörde DDRB / PORTB / PINB tanımlı değildir)\nDDRB  |= (1 << DDB1) | (1 << DDB3);   // D9 ve D11 çıkış\nPORTB |= (1 << PORTB1);              // D9 = 1\nPORTB &= ~(1 << PORTB3);             // D11 = 0\nif (PIND & (1 << PIND4)) { /* D4 = 1 */ }\nPINB = (1 << PINB2);                 // D10 tek yazmayla çevrilir\nPORTB = (PORTB & 0xF0) | 0x0A;       // dört pin aynı anda değişir' },
      {
        example: {
          title: 'Örnek 1: Maske zinciri',
          q: `PORTD = 0b${bin8(P_E0).replace(' ', '')} iken sırayla \`PORTD |= (1 << 4) | (1 << 1);\`, \`PORTD &= ~(1 << 6);\`, \`PORTD ^= (1 << 0);\` çalışıyor. Her adımdan sonra yazmaç nedir?`,
          given: [`Başlangıç: ${bin8(P_E0)} (${hex2(P_E0)})`],
          steps: [`Maske (1 << 4) | (1 << 1) = ${bin8((1 << 4) | (1 << 1))}. VEYA: ${bin8(P_E0)} → ${bin8(P_E1)}. Bit 1 zaten 0’dı, kuruldu; bit 4 kuruldu.`, `~(1 << 6) = ${bin8(~(1 << 6))}. VE: ${bin8(P_E1)} → ${bin8(P_E2)}. Yalnız bit 6 silindi.`, `(1 << 0) = ${bin8(1)}. ÖZEL VEYA: ${bin8(P_E2)} → ${bin8(P_E3)}. Bit 0, 1’den 0’a çevrildi.`],
          result: `Son değer ${bin8(P_E3)} = ${hex2(P_E3)}. Maskelerin dışındaki bitler (7, 5, 3, 2) hiç değişmedi.`,
          verify: [P_E3, 0b00110110, 0],
        },
      },
      { p: '**Oku – değiştir – yaz atomik değildir.** `PORTB |= maske;` genelde üç komuttur (oku, VEYA, yaz). Okuma ile yazma arasında bir kesme aynı porttaki başka bir biti değiştirirse, ana program eski değeri geri yazar ve kesmenin işi kaybolur. Tek bitlik sabit maskelerde derleyici `sbi` / `cbi` üretir ve sorun olmaz; çok bitli maskelerde gerekirse kesmeler kısa süre kapatılır (31.3).' },
      { box: 'note', text: 'Simülatör DDRB/PORTB/PINB yazmaçlarına doğrudan erişimi **modellemez**. Bu derste `portb` adlı 8 bitlik değişken PORTB’nin “gölge kopyası” olarak kullanılır ve `portYaz()` ile pinlere aktarılır. Bit işlemleri gerçek yazmaçtakiyle birebir aynıdır; gerçek kartta `portYaz()` yerine tek satır `PORTB = portb;` yeter ve dört pin **aynı anda** (tek çevrimde) değişir.' },
      { h: 'Pinin elektriği' },
      { formula: 'V_pin = V_CC − I · R_çıkış          V_giriş = V_CC · R_dış / (R_dış + R_pu)', where: `Bu modelde R_çıkış = ${R_OUT} Ω, R_pu = ${R_PU} kΩ (gerçek yonga: 20–50 kΩ). Giriş eşikleri: V_IL ≤ 0,3·V_CC = 1,5 V kesin 0; V_IH ≥ 0,6·V_CC = 3 V kesin 1; arası belirsiz.` },
      { p: '**Türetme.** Çıkış katı iki tümler MOSFET’tir: 1 yazınca üstteki P kanallı transistör pini V_CC’ye, 0 yazınca alttaki N kanallı transistör GND’ye bağlar. İletimdeki transistör küçük bir direnç gibi davranır; bu dirence R_çıkış dersek Ohm yasasından V_pin = V_CC − I·R_çıkış çıkar. Giriş yönünde ve PORT = 1 iken pine iç pull-up direnci bağlanır; dışarıdan GND’ye bir R_dış takılırsa ikisi bir gerilim bölücüdür: V = V_CC · R_dış / (R_dış + R_pu).' },
      {
        example: {
          title: 'Örnek 2: Yeşil LED ve pin gerilimi',
          q: `Pin 1 (5 V) yazılmış; ${LED_R} Ω seri dirençli, V_F ≈ ${fmt(LED_VF, 1)} V yeşil bir LED sürüyor. R_çıkış = ${R_OUT} Ω ise akım ve pin gerilimi kaçtır?`,
          given: [`V_CC = 5 V, R_çıkış = ${R_OUT} Ω`, `R = ${LED_R} Ω, V_F = ${fmt(LED_VF, 1)} V`],
          steps: [`Döngü: 5 V = I·R_çıkış + I·R + V_F, yani I = (5 − V_F) / (R_çıkış + R).`, `I = (5 − ${fmt(LED_VF, 1)}) / (${R_OUT} + ${LED_R}) = ${fmt(I_E2, 2)} mA.`, `V_pin = 5 − I·R_çıkış = 5 − ${fmt(I_E2 / 1000, 5)} · ${R_OUT} = ${fmt(V_E2, 3)} V.`],
          result: `I ≈ ${fmt(I_E2, 2)} mA, V_pin ≈ ${fmt(V_E2, 2)} V. Akım 20 mA’nin çok altında; pin geriliminin düşüşü (${fmt(5 - V_E2, 2)} V) multimetreyle ölçülebilir.`,
          verify: [I_E2, 8.45, 0.01],
        },
      },
      {
        example: {
          title: 'Örnek 3: Pull-up’lı girişe bağlı sensör',
          q: `İç pull-up’ı açık bir girişe (R_pu = ${R_PU} kΩ) GND’ye ${R_SENS} kΩ’luk bir sensör direnci bağlı. Pin ne okunur? Girişin kesin 0 okunması için sensör direnci en çok kaç kΩ olmalı?`,
          steps: [`Bölücü: V = 5 · ${R_SENS} / (${R_SENS} + ${R_PU}) = ${fmt(V_SENS, 2)} V.`, `Eşikler 1,5 V ve 3 V: ${fmt(V_SENS, 2)} V ikisinin arasında, giriş **belirsiz** bölgede.`, `Kesin 0 için V ≤ 1,5 V: 5·R / (R + ${R_PU}) ≤ 1,5 ⇒ 3,5·R ≤ 1,5·${R_PU} ⇒ R ≤ ${fmt(R_LOW_MAX, 1)} kΩ.`],
          result: `${R_SENS} kΩ’da okuma güvenilmezdir; sensör direnci ${fmt(R_LOW_MAX, 1)} kΩ’un altına inince kesin 0 okunur. Böyle sensörlerde dijital giriş yerine ADC (31.4) kullanılır.`,
          verify: [R_LOW_MAX, 15, 0.001],
        },
      },
      { box: 'warn', title: 'Akım sınırları (ATmega328P veri sayfası)', text: '**40 mA** pin başına *mutlak en büyük değerdir* (absolute maximum): bir çalışma noktası değil, aşılırsa kalıcı hasar riskinin başladığı sınırdır. Veri sayfasının çıkış gerilimi garantileri 20 mA’de verilir (5 V’ta V_OH ≥ 4,2 V, V_OL ≤ 0,9 V); tasarımda pin başına ≤ 20 mA hedeflenir. Ayrıca **V_CC ve GND bacaklarının her biri en çok 200 mA** taşır ve veri sayfası pin **gruplarının** toplam akımını da sınırlar (ör. PDIP kılıfta C0…C5 pinlerinin toplam yutma akımı ≤ 100 mA). Sınıra yaklaştıkça çıkış transistörü ısınır, R_çıkış büyür ve V_OH düşer. Motor, röle, LED şeridi gibi yükler pinle değil transistörle sürülür.' },
      { h: 'Sık hatalar ve simülatörle gerçek kart' },
      { box: 'mistake', text: '`PORTB = (1 << 2);` yazmak: yalnız bit 2’yi kurmak isterken diğer yedi biti sıfırlar. Aynı porttaki LED’ler söner, giriş olarak kullanılan pinlerin pull-up’ları da kapanır. Tek bit için her zaman `|=`, `&= ~`, `^=` kullan.' },
      { box: 'mistake', text: '`if (PIND & (1 << 4) == 1)` yazmak. C’de `==`, `&`’den önce işlenir: ifade `PIND & ((1 << 4) == 1)` olur, yani `PIND & 0`. Doğru biçim `if (PIND & (1 << 4))` ya da `if ((PIND >> 4) & 1)`. Maskelenmiş sonuç 1 değil 16’dır; bu yüzden `== 1` ile kıyaslamak da yanlıştır.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: `DDRB, PORTB, PINB gibi yazmaç adları simülatörde **tanımlı değildir**; yazarsan “'DDRB' tanımlı değil” hatası alırsın. Desteklenenler: \`pinMode\`, \`digitalWrite\`, \`digitalRead\`, \`INPUT_PULLUP\` ve \`uint8_t\` / \`byte\` üzerinde bütün bit işlemleri (8 bitlik taşma dahil). Pin modeli: çıkış ${R_OUT} Ω, pull-up ${R_PU} kΩ, giriş eşikleri 0,3·V_CC ve 0,6·V_CC. İki eşik arasındaki gerilimde simülatör son okunan değeri korur; gerçek kartta bu bölgede okuma gürültüyle rastgele değişebilir. \`portYaz()\` dört \`digitalWrite\` çağırdığı için pinler 4 µs arayla sırayla değişir; gerçek kartta \`PORTB = portb;\` hepsini aynı anda değiştirir.` },
      { recap: ['Mikrodenetleyici = çekirdek + Flash + SRAM + yazmaçlarla yönetilen çevre birimleri; AVR Harvard mimarilidir.', 'Her port üç yazmaçla yönetilir: DDRx yön, PORTx çıkış seviyesi ya da pull-up, PINx gerçek seviye.', 'Kur `|=`, temizle `&= ~`, çevir `^=`, sına `&`: maske yalnız istenen bitlere dokunur.', `Pin ideal değildir: V_pin = V_CC − I·R_çıkış; pull-up ile dış direnç bir bölücüdür.`, 'Giriş 0,3·V_CC ile 0,6·V_CC arasında belirsizdir; tasarım bu bölgeden kaçınmalıdır.'] },
      {
        check: [
          { q: 'D12 hangi portun hangi bitidir? Onu çıkış yapıp 1 yazan iki satırı yaz.', a: 'PORTB bit 4 (D8 = bit 0). `DDRB |= (1 << 4); PORTB |= (1 << 4);` (gerçek kartta).' },
          { q: 'Bir pine 1 yazdın ama PINx o bit için 0 okuyor. Ne düşünürsün?', a: 'Pin dışarıdan GND’ye kısa devre ya da çok ağır yük altında: çıkış gerilimi V_IL’nin altına inmiş. PORT istenen, PIN gerçek seviyedir; akımı hemen kontrol et.' },
          { q: '`x = 0b11001100; x ^= 0xFF;` sonrasında x kaçtır?', a: '0b00110011: 1’lerle ÖZEL VEYA bütün bitleri tersler (bire tümleyen).' },
          { q: `İç pull-up’lı girişe 47 kΩ’luk bir kaçak direnç GND’ye bağlansa pin ne okunur?`, a: `V = 5 · 47 / (47 + ${R_PU}) ≈ ${fmt((5 * 47) / (47 + R_PU), 2)} V: 1,5 V ile 3 V arasında, okuma belirsizdir. Dış pull-up (ör. 4,7 kΩ) ile giriş sağlamlaştırılır.` },
        ],
      },
    ],
  'l31-zamanlayici': [
      { h: 'Neden önemli?' },
      { p: 'Bir adım motorunun hızı, bir IR kumandanın 38 kHz taşıyıcısı ya da bir ışık kısıcının şebekeye kilitlenmesi µs düzeyinde kesin zaman ister. Yazılım döngüsü “aşağı yukarı” zaman verir: her deyimin süresi birikir ve program büyüdükçe değişir. Donanım zamanlayıcısı ise kuvars kristalin doğruluğunu (≈ ±50 ppm) doğrudan pine ya da kesmeye taşır ve işlemci başka işle meşgulken de saymaya devam eder.' },
      { h: 'Zamanlayıcı bir sayaçtır' },
      { p: 'Zamanlayıcı, **ön bölücüden (prescaler)** geçen saat darbelerini sayan bir yazmaçtır (TCNTn). Giriş sistem saati ise *zamanlayıcı*, dış pin (T0/T1) ise *sayıcı* olarak çalışır. ATmega328P’de Timer0 ve Timer2 8 bit (0…255), Timer1 16 bittir (0…65535). Ön bölücü N ∈ {1, 8, 64, 256, 1024} seçilebilir.' },
      { p: 'Sayacın davranışını **kip (mode)** belirler: *normal* kipte sayaç en üst değere kadar sayıp taşar; *CTC* kipinde OCRnA’ya ulaşınca sıfırlanır; *PWM* kiplerinde çıkış pini sayaç ile OCR karşılaştırmasına göre kurulup silinir. Timer1’de kip TCCR1A/TCCR1B’deki WGM bitleriyle, ön bölücü TCCR1B’deki CS12…CS10 bitleriyle seçilir. Timer2’nin ayrıca 32 ve 128 ön bölücüleri vardır ve 32,768 kHz’lik saat kristaliyle asenkron çalışabilir.' },
      { h: 'Frekans formüllerinin türetilmesi' },
      { p: 'Ön bölücü saat darbelerinin yalnız her N’incisini sayaca geçirir; bu yüzden bir sayım (tik) N / f_clk sürer. **Normal kipte** sayaç 0’dan 2ⁿ − 1’e kadar sayar ve bir sonraki tikte 0’a döner: bir taşma periyodu 2ⁿ tiktir, T_taşma = N · 2ⁿ / f_clk. **CTC kipinde** sayaç 0, 1, …, OCR değerlerini alır ve OCR’den sonraki tikte sıfırlanır. 0 da sayıldığı için periyot OCR + 1 tiktir: formüldeki “1 +” buradan gelir. Pin her eşleşmede çevrilirse dalganın tam periyodu iki eşleşmedir; kare dalga frekansındaki 2 çarpanı da bu yüzdendir.' },
      { formula: 'f_taşma = f_clk / (N · 2ⁿ)          f_eşleşme = f_clk / (N · (1 + OCR))          f_kare = f_clk / (2 · N · (1 + OCR))', where: 'n: sayaç genişliği (bit). CTC kipinde sayaç OCR değerine ulaşınca sıfırlanır; çıkış pini her eşleşmede çevrilirse kare dalganın frekansı eşleşme frekansının yarısıdır.' },
      { fig: ctcFig, caption: 'CTC (Clear Timer on Compare) kipi: TCNT1, OCR1A’ya ulaşınca sıfırlanır ve OC1A pini çevrilir. Periyot yalnız saat kristaline bağlıdır; programın ne yaptığından etkilenmez.' },
      { table: { head: ['N (Timer1)', 'Bir tik', 'En uzun periyot (2¹⁶ tik)', 'En düşük taşma frekansı'], rows: T1_ROWS } },
      { p: 'Tablo **çözünürlük – erim takasını** gösterir: N büyüdükçe erişilen en uzun süre artar, fakat periyot ancak tik adımlarıyla ayarlanabilir. Kural: OCR’nin sayaç genişliğine sığdığı **en küçük** ön bölücüyü seç; böylece OCR büyük, yuvarlama hatası küçük olur. OCR tam sayı çıkmazsa en yakın tam sayıya yuvarlanır ve frekans o kadar sapar.' },
      { box: 'tip', text: 'Yuvarlamanın bedelini hesaplamak için OCR’yi tam sayıya yuvarladıktan sonra formülü **ileri yönde** yeniden uygula: f_gerçek = f_clk / (N·(1 + OCR_tam)), bağıl hata = (f_gerçek − f_istenen) / f_istenen. OCR ne kadar büyükse 1 tiklik yuvarlama o kadar küçük bir oran tutar (≈ 0,5 / (1 + OCR)); en küçük ön bölücü kuralı bu yüzden işe yarar. Aynı yol 31.5’te UBRR ve baud hatası için de izlenir.' },
      {
        example: {
          title: 'Örnek 1: Timer2 ile 2 kHz kare dalga',
          q: `Timer2 (8 bit) CTC kipinde OC2A pininden ${SQ_F} Hz kare dalga isteniyor. Timer2 ön bölücüleri 1, 8, 32, 64, 128, 256, 1024. Hangi N seçilmeli, OCR2A kaç olur?`,
          given: ['f_clk = 16 MHz', 'OCR2A ≤ 255'],
          steps: [`OCR = f_clk / (2·N·f) − 1. N = 1 için 16 000 000 / (2·1·${SQ_F}) − 1 = ${ocrSq(1, SQ_F)}: 255’i aşar.`, `N = 8 için ${T2_N8}: yine sığmaz.`, `N = ${T2_N} için 16 000 000 / (2·${T2_N}·${SQ_F}) − 1 = ${T2_OCR}: sığar ve tam sayıdır.`],
          result: `N = ${T2_N}, OCR2A = ${T2_OCR}; frekans hatası sıfırdır. Bu ön bölücü yalnız Timer2’de vardır; Timer0’da N = 64 seçilseydi OCR = ${fmt(ocrSq(64, SQ_F), 1)} çıkar ve yuvarlama hatası oluşurdu.`,
          verify: [T2_OCR, 124, 0],
        },
      },
      {
        example: {
          title: 'Örnek 2: Timer1 ile 100 Hz kesme',
          q: `Bir PID döngüsü ${IRQ_F} Hz’de çalışacak: Timer1 CTC kipinde her eşleşmede bir kesme (pin çevrilmiyor). N ve OCR1A ne olmalı?`,
          steps: [`Eşleşme frekansı f = f_clk / (N·(1 + OCR)), yani OCR = f_clk / (N·f) − 1 (2 çarpanı yok, çünkü her eşleşme bir olaydır).`, `N = 1: OCR = ${T1_OCR_N1} > 65 535, sığmaz.`, `N = ${T1_N}: OCR = 16 000 000 / (${T1_N}·${IRQ_F}) − 1 = ${T1_OCR}: sığar.`],
          result: `N = ${T1_N}, OCR1A = ${T1_OCR}. Bir tik ${fmt(T1_N / 16, 1)} µs olduğu için kesme periyodu ${fmt(T1_N / 16, 1)} µs adımlarla ayarlanabilir.`,
          verify: [T1_OCR, 19999, 0],
        },
      },
      { table: { head: ['Kullanım', 'Ayar', 'Sonuç'], rows: [['`millis()` (Timer0 taşması)', 'N = 64, 8 bit', `16 MHz / (64·256) = 976,6 Hz → ${fmt(T0_OVF, 3)} ms`], ['`micros()` çözünürlüğü', 'N = 64', '64 / 16 MHz = 4 µs'], ['`analogWrite` D5, D6 (hızlı PWM)', 'N = 64, 8 bit', '976,6 Hz'], ['`analogWrite` D9, D10 (faz doğru PWM)', 'N = 64, 510 adım', '490,2 Hz'], ['1 Hz kesme (Timer1 CTC)', 'N = 256, OCR1A = 62499', '16 MHz / (256·62500) = 1 Hz']] } },
      { p: `**millis() nasıl sayar?** Timer0 her ${fmt(T0_OVF, 3)} ms’de taşar. Taşma kesmesi sayaca 1 ms ekler ve 24 µs’lik artığı ayrı bir kesir sayacında biriktirir; kesir 1 ms’yi geçince millis() bir adımda 2 artar. Bu yüzden gerçek kartta millis() ortalamada doğrudur ama tek tek adımlar düzgün değildir. 32 bitlik \`millis()\` ≈ ${fmt(MILLIS_WRAP, 1)} günde, \`micros()\` ≈ ${fmt(MICROS_WRAP, 1)} dakikada başa döner; \`şimdi − önceki\` farkı işaretsiz aritmetikte bu dönüşte de doğru kalır.` },
      { h: 'Gecikme döngüsü neden kayar?' },
      { p: '`delayMicroseconds(500)` yalnız **bekleme** süresidir. Pin yazma, sayaç artırma, karşılaştırma gibi deyimler de zaman alır ve her periyoda eklenir. Hata her turda **birikir**: saat geri kalır. Donanım zamanlayıcısında (ve onu taklit eden `sonraki += T` kalıbında) her kenarın anı bir öncekine değil, **baştan planlanan zaman çizgisine** bağlıdır; tek tek kenarlar birkaç µs oynasa da (seğirme, jitter) ortalama periyot kesindir.' },
      { fig: driftFig, caption: 'Kenar hatasının periyotlar boyunca gidişi (temsili, algılama gecikmesi 12 µs). Gecikmeyi “şimdi”ye ekleyen kalıpta hata doğrusal büyür; planlanan ana ekleyen kalıpta sıfır çevresinde salınır.' },
      { code: '// kayar: gecikme her seferinde "şimdi"ye eklenir\nif (micros() - onceki >= T) { onceki = micros(); ... }\n\n// kaymaz: planlanan ana eklenir (CTC\'nin yazılım karşılığı)\nif ((long)(micros() - sonraki) >= 0) { sonraki += T; ... }' },
      {
        example: {
          title: 'Örnek 3: delay(1000) ile saat',
          q: `Bir saat programı her turda \`delay(1000)\` bekliyor ve saniyeyi 1 artırıyor. Döngünün geri kalanı (ekran, sensör) ${WORK_MS} ms sürüyor. Saat bir günde kaç saniye geri kalır?`,
          steps: [`Gerçek tur süresi: 1000 + ${WORK_MS} = ${DRIFT_T} ms. Bağıl hata ${WORK_MS} / ${DRIFT_T} ≈ %${fmt((WORK_MS / DRIFT_T) * 100, 2)}.`, `Bir günde sayılan saniye: 86 400 / ${fmt(DRIFT_T / 1000, 3)} ≈ ${fmt(86400 / (DRIFT_T / 1000), 0)}.`, `Kayıp: 86 400 · ${WORK_MS} / ${DRIFT_T} ≈ ${fmt(DRIFT_DAY, 1)} s.`],
          result: `Günde ≈ ${fmt(DRIFT_DAY, 0)} s (≈ ${fmt(DRIFT_DAY / 60, 1)} dk) geri kalır. 50 ppm’lik bir kuvars kristalin hatası günde yalnız ≈ 4,3 s’dir: hatanın asıl kaynağı yazılım kalıbıdır. (Uno R3’te ATmega328P’nin saatini bir seramik rezonatör verir; onun hatası binde birkaç olabilir, hassas saat için ayrı bir RTC yongası kullanılır.)`,
          verify: [DRIFT_DAY, 258.4, 0.002],
        },
      },
      { h: 'Sık hatalar ve simülatörle gerçek kart' },
      { box: 'mistake', text: `OCR’deki “− 1”i unutmak. 1 Hz için OCR1A = 62 500 yazılırsa periyot 62 501 tik olur: f = ${fmt(OBO_F, 6)} Hz, günde ≈ ${fmt(OBO_DAY, 1)} s kayma. Küçük görünür ama ayda ≈ ${fmt(OBO_DAY * 30, 0)} s eder.` },
      { box: 'mistake', text: `8 bitlik zamanlayıcıya 255’ten büyük OCR yazmak. Yazmaç yalnız alt 8 biti tutar: 300 yazarsan ${300 & 255} kalır ve frekans sessizce yanlış çıkar. Zaman değişkenini \`int\` tanımlamak da benzer bir hatadır: AVR’de \`int\` 16 bittir ve \`int t = millis();\` 32,8 s sonra negatife döner; zaman için \`unsigned long\` kullan.` },
      { box: 'warn', text: 'Arduino çekirdeği Timer0’ı millis()/delay() için, kütüphaneler de diğerlerini kullanır (Servo → Timer1, tone() → Timer2). Gerçek kartta bu zamanlayıcıların yazmaçlarını değiştirmek o işlevleri bozar; önce hangi zamanlayıcının boş olduğunu kontrol et.' },
      { box: 'note', text: 'Simülatör zamanlayıcı yazmaçlarını (TCCR1A/B, OCR1A, TIMSK1) **modellemez**; `tone()` ve `analogWrite()` çıkışları da dalga olarak değil ortalama gerilim olarak çözülür. Bu yüzden karşılaştırma eşleşmesi `micros()` ile kurulur ve frekans, pin değişimlerini µs çözünürlükle kaydeden mantık analizöründen okunur. Simülatörde her deyim 4 µs sürer (gerçek `digitalWrite` ≈ 3–5 µs).' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'TCCR1A, OCR1A, TIMSK1 gibi adlar simülatörde tanımlı değildir; yazmaç düzeyi zamanlayıcı kodu yalnız gerçek kartta çalışır. Simülatörde `millis()` ve `micros()` doğrudan simülasyon saatinden hesaplanır: millis()’in 2’şer atlaması yoktur ve micros() 1 µs çözünürlüklüdür (gerçek kartta 4 µs). `delay()` ve `delayMicroseconds()` tam istenen süreyi bekler; üstüne her deyim için 4 µs eklenir. `int` simülatörde de 16 bittir.' },
      { recap: ['Zamanlayıcı = ön bölücü + sayaç; bir tik N / f_clk sürer.', 'Normal kip: T = N·2ⁿ / f_clk; CTC: f_eşleşme = f_clk / (N·(1 + OCR)); pin çevrilirse kare dalga bunun yarısıdır.', 'OCR’nin sığdığı en küçük ön bölücü en iyi çözünürlüğü verir.', 'delay ile kurulan döngüde deyim süreleri birikir; `sonraki += T` kalıbında yalnız seğirme kalır.', 'millis() Timer0 taşmasına dayanır; zaman değişkenleri `unsigned long` olmalıdır.'] },
      {
        check: [
          { q: 'Timer0 (8 bit) N = 1024 ile en uzun taşma periyodu kaç ms?', a: `256 · 1024 / 16 MHz = ${fmt((256 * 1024) / F_CPU * 1000, 3)} ms. Daha uzun süreler için yazılımda taşmalar sayılır ya da 16 bitlik Timer1 kullanılır.` },
          { q: 'CTC formülünde neden (1 + OCR) var?', a: 'Sayaç 0’dan OCR’ye kadar her değeri bir tik boyunca alır; 0 da sayıldığı için bir döngü OCR + 1 tiktir.' },
          { q: 'Timer1’de N = 64 ile 10 ms’lik kesme için OCR1A kaç olur?', a: `Bir tik 4 µs; 10 ms = 2500 tik → OCR1A = ${ocrInt(64, 100)}.` },
          { q: 'Simülatörde `millis()` ile ölçtüğün süre gerçek karttakinden neden biraz daha “düzgün” çıkar?', a: 'Simülatör millis()’i doğrudan simülasyon zamanından hesaplar; gerçek karttaki 1,024 ms’lik taşma adımları ve kesir düzeltmesinden doğan 2 ms’lik atlamalar yoktur.' },
        ],
      },
    ],
  'l31-kesme': [
      { h: 'Neden önemli?' },
      { p: 'Bir yağmur ölçerin kepçesi her devrildiğinde 1 ms’lik bir darbe verir. Ana döngü ekrana yazı yazarken 100 ms meşgulse, `digitalRead()` ile **yoklama (polling)** bu darbeyi kaçırır. Kesmede ise donanım kenarı yakaladığı anda bir bayrak kurar ve işlemciyi o işe yönlendirir. Benzetme: kapıyı beş dakikada bir kontrol etmek yerine kapı zili takmak. Benzetmenin bozulduğu yer: zil çaldığında başka bir zile cevap veriyorsan (ISR içindeysen) yeni zil yalnız **bir kez** hatırlanır; bayrak bir bittir, iki olayı sayamaz.' },
      { h: 'Kesme mekanizması' },
      { p: 'Bir kesme kaynağı (pin kenarı, zamanlayıcı eşleşmesi, ADC bitti…) kendi **bayrağını** kurar. Kaynağın izin biti ve genel izin biti (SREG’deki I) açıksa işlemci o an yürüttüğü komutu bitirir, dönüş adresini yığına iter, I bitini siler ve **kesme vektör tablosunda** o kaynağa ayrılmış adrese atlar. Oradaki komut ISR’ye sıçrar; ISR sonunda `RETI` dönüş adresini geri alır ve I bitini yeniden açar.' },
      { fig: isrFig, caption: 'Kesme yanıtının sırası: yürüyen komut biter, bayrak ve izin denetlenir, dönüş adresi yığına itilir, vektördeki JMP ile ISR’ye gidilir; RETI ana programı kaldığı yerden sürdürür.' },
      { table: { head: ['Vektör no', 'Adres', 'Kaynak', 'Öncelik'], rows: [['1', '0x0000', 'RESET', 'En yüksek'], ['2', '0x0002', 'INT0 (D2)', '↓'], ['3', '0x0004', 'INT1 (D3)', '↓'], ['12', '0x0016', 'TIMER1 COMPA', '↓'], ['17', '0x0020', 'TIMER0 OVF (millis)', '↓'], ['22', '0x002A', 'ADC bitti', 'Daha düşük']] } },
      { p: '**Vektör adresi nereden gelir?** ATmega328P’de her vektör iki kelimelik (4 bayt) bir `JMP` komutudur. Bu yüzden n. vektör program belleğinde 2·(n − 1) kelime adresindedir: INT0 (n = 2) → 0x0002, TIMER1 COMPA (n = 12) → 0x0016. Bayt adresi bunun iki katıdır. Öncelik de aynı sıradır: aynı anda bekleyen kesmelerden tablodaki yeri önde olan kazanır.' },
      { formula: 't_yanıt ≥ 4 çevrim (vektöre atlama) + 3 çevrim (JMP) + yazmaç saklama          İşlemci yükü = f_kesme · t_ISR', where: '16 MHz’de 1 çevrim = 62,5 ns. Aynı anda bekleyen kesmelerden vektör numarası küçük olan önce çalışır; AVR’de ISR içinde başka kesme varsayılan olarak kabul edilmez.' },
      { p: '**Yük ve gecikme formülünün türetilmesi.** Bir saniyede f_kesme kez ISR çalışır ve her biri t_ISR sürer; işlemcinin ISR’de geçirdiği oran f_kesme · t_ISR’dir. Bu oran 1’e yaklaşırsa ana program durur; 1’i geçerse bayrak ISR bitmeden yeniden kurulur ve olaylar **kaybolur**. En kötü yanıt gecikmesi ise o anda çalışan en uzun ISR’nin süresi artı yanıt çevrimleridir: bir kesmenin hızlı yanıtı, diğer bütün ISR’lerin kısa olmasına bağlıdır.' },
      {
        example: {
          title: 'Örnek 1: Motor kodlayıcısının işlemci yükü',
          q: `Bir motor milinde tur başına ${ENC_PPR} darbelik kodlayıcı var; motor ${ENC_RPM} dev/dk dönüyor ve her yükselen kenar bir kesme. ISR toplam ${ISR_N} çevrim sürüyor (yanıt ${ISR_CYC.yanit} + JMP ${ISR_CYC.jmp} + yazmaç saklama/geri yükleme ${ISR_CYC.sakla} + gövde ${ISR_CYC.govde} + RETI ${ISR_CYC.reti}). İşlemci yükü kaçtır?`,
          given: ['f_clk = 16 MHz (1 çevrim = 62,5 ns)'],
          steps: [`Kesme frekansı: ${ENC_PPR} · ${ENC_RPM} / 60 = ${F_ENC} Hz.`, `t_ISR = ${ISR_N} · 62,5 ns = ${fmt(T_ISR, 3)} µs.`, `Yük = f · t_ISR = ${F_ENC} · ${fmt(T_ISR, 3)} µs = %${fmt(LOAD_ENC, 1)}.`],
          result: `İşlemci zamanının ≈ %${fmt(LOAD_ENC, 1)}’i bu ISR’de geçer. Motor ${fmt(100 / LOAD_ENC, 1)} kat hızlansaydı ana programa hiç zaman kalmazdı; yüksek hızlarda kodlayıcıyı bir zamanlayıcının dış saat girişiyle (sayıcı kipi) saymak gerekir.`,
          verify: [LOAD_ENC, 13.31, 0.01],
        },
      },
      {
        example: {
          title: 'Örnek 2: Vektör adresi ve öncelik',
          q: `USART RX kesmesi tablodaki ${VEC_RX}. vektördür. Vektörün kelime ve bayt adresi nedir? Aynı anda TIMER0 OVF (17. vektör) da beklerse hangisi önce çalışır?`,
          steps: [`Kelime adresi: 2 · (${VEC_RX} − 1) = ${VEC_WORD} = 0x${VEC_WORD.toString(16).toUpperCase().padStart(4, '0')}.`, `Bayt adresi: 2 · ${VEC_WORD} = ${2 * VEC_WORD} = 0x${(2 * VEC_WORD).toString(16).toUpperCase().padStart(4, '0')}.`, `Öncelik vektör numarasıyla sabittir: 17 < ${VEC_RX}, önce TIMER0 OVF çalışır.`],
          result: `Vektör 0x${VEC_WORD.toString(16).toUpperCase().padStart(4, '0')} kelime adresinde; millis() kesmesi (TIMER0 OVF) seri port alımından önce gelir. Uzun bir TIMER0 ISR’si bu yüzden UART alımını da geciktirir.`,
          verify: [VEC_WORD, 0x24, 0],
        },
      },
      { h: 'ISR kuralları' },
      { list: ['Kısa tut: bayrak kur, sayaç artır, zaman damgası al; uzun işi `loop()` yapsın. ISR sürerken `millis()` ilerlemez, `delay()` çalışmaz.', 'ISR’nin değiştirdiği değişkenler **volatile** olmalı: derleyici değeri yazmaçta saklayıp bellekteki değişimi kaçırmasın.', '8 bit işlemcide 16/32 bitlik değişken birkaç komutta okunur. Okuma ortasında kesme gelirse yarısı eski, yarısı yeni bayt alınır: okumayı `noInterrupts()` … `interrupts()` arasına al (**atomik erişim**).'] },
      { code: '// gerçek kartta: vektöre doğrudan ISR (simülatörde ISR(), cli(), sei(), EICRA yoktur)\n#include <avr/interrupt.h>\nvolatile uint16_t darbe = 0;\n\nISR(INT0_vect) { darbe++; }          // vektör 2, D2\n\nvoid setup() {\n  EICRA = (1 << ISC01);              // INT0: düşen kenar\n  EIMSK = (1 << INT0);               // INT0 izinli\n  sei();                             // SREG.I = 1\n}\n\nuint16_t oku() {\n  uint8_t s = SREG;                  // I bitini sakla\n  cli();                             // atomik bölge başı\n  uint16_t d = darbe;\n  SREG = s;                          // eski duruma dön\n  return d;\n}' },
      { p: '`attachInterrupt()` aynı işi taşınabilir biçimde yapar: çekirdeğin kendi ISR’si senin fonksiyonunu bir işaretçi üzerinden çağırır, bu da birkaç µs ek maliyet getirir. Uno’da bu yolla yalnız **D2 (INT0)** ve **D3 (INT1)** kullanılabilir; diğer pinler port düzeyinde “pin değişim kesmesi” (PCINT) ile izlenir ve hangi pinin değiştiğini ISR içinde ayrıca bulmak gerekir.' },
      { h: 'Kontak sıçraması' },
      { fig: bounceFig, caption: 'Mekanik kontak kapanırken ve açılırken birkaç ms boyunca sıçrar. Kesme her düşen kenarı sayar: bir basış birden çok olay olur. Bırakıştaki sıçrama da düşen kenar üretir!' },
      { p: '**Donanım çözümü:** hatta R–C alçak geçiren süzgeç (τ = R·C, sıçrama süresinden birkaç kat büyük). AVR’nin sayısal girişlerinde Schmitt tetikleyici zaten vardır: histerezis sayesinde yavaş inen RC gerilimi eşik çevresinde tek bir geçiş üretir. Histerezis küçük olduğu için çok gürültülü hatlarda 74HC14 gibi dış bir Schmitt kapısı eklenir. **Yazılım çözümü:** her kenarda yalnız zaman damgası alınır; hat belirli bir süre (10–50 ms) sakin kaldıktan sonra seviyesi okunur ve *kararlı* seviye değiştiyse olay sayılır. Yalnız “son kesmeden beri 20 ms geçti mi” diye bakan basit kilit, bırakıştaki sıçramayı yeni basış sanar.' },
      { p: `**RC süzgecin türetilmesi.** Kondansatör R üzerinden boşalırken V(t) = V₀ · e^(−t/τ). Hattın V_IL = 1,5 V’a inmesi için geçen süre t = τ · ln(V₀ / V_IL) = τ · ln(5 / 1,5) ≈ ${fmt(Math.log(5 / 1.5), 3)}·τ. 2 ms’lik bir sıçrama darbesi τ = 10 ms’lik süzgeçte gerilimi yalnız %${fmt(DROP_2MS, 0)} düşürür (1 − e^(−0,2)): 5 V’tan ≈ ${fmt(5 * (1 - DROP_2MS / 100), 2)} V’a iner, eşiğe yaklaşamaz. Gerçek basış ise onlarca ms sürdüğü için eşiği geçer.` },
      {
        example: {
          title: 'Örnek 3: Sıçrama süzgeci tasarımı',
          q: `Bir anahtar ${BOUNCE_MS} ms boyunca sıçrıyor. R = 10 kΩ kullanılacak ve τ en az sıçramanın 5 katı olmalı. Standart (E6) C değerini seç ve basıştan sonra girişin 0 okunması için geçen süreyi bul.`,
          given: ['E6 dizisi: 1 – 1,5 – 2,2 – 3,3 – 4,7 – 6,8 µF', 'V_IL = 1,5 V, başlangıç 5 V'],
          steps: [`τ ≥ 5 · ${BOUNCE_MS} = ${TAU_MIN} ms ⇒ C ≥ τ / R = ${TAU_MIN} ms / 10 kΩ = ${fmt(C_MIN, 1)} µF.`, `Bunun üstündeki ilk E6 değeri ${fmt(C_STD, 1)} µF ⇒ τ = ${fmt(TAU_STD, 0)} ms.`, `t = τ · ln(5 / 1,5) = ${fmt(TAU_STD, 0)} · ${fmt(Math.log(5 / 1.5), 3)} ≈ ${fmt(T_IL, 1)} ms.`],
          result: `C = ${fmt(C_STD, 1)} µF; giriş basıştan ≈ ${fmt(T_IL, 0)} ms sonra 0 okunur. Bu gecikme insan için fark edilmez, ama 10 Hz’den hızlı darbe sayan bir uygulamada süzgeç fazla yavaş kalır.`,
          verify: [T_IL, 39.73, 0.002],
        },
      },
      { h: 'Sık hatalar ve simülatörle gerçek kart' },
      { box: 'mistake', text: 'ISR içinde `delay()`, uzun `Serial.print` ya da beklemeli döngü kullanmak. Gerçek kartta ISR sürerken diğer kesmeler kapalıdır: millis() durur, seri port tamponu boşalmaz ve program kilitlenebilir. ISR yalnız bayrak kurar, sayar ya da zaman damgası alır.' },
      { box: 'mistake', text: '`attachInterrupt(2, isr, FALLING)` yazıp D2’yi kastetmek. İlk argüman pin değil **kesme numarasıdır**: Uno’da 0 → D2, 1 → D3. Taşınabilir yazım `attachInterrupt(digitalPinToInterrupt(2), …)`. Simülatör bu hatayı affeder (2 sayısını D2 sayar); gerçek kart affetmez.' },
      { box: 'note', text: 'Simülatördeki buton idealdir (sıçramaz). Bu yüzden sıçrama, ikinci bir Uno’nun ürettiği darbe katarıyla taklit edilir: saniyede 5 basış, her basışta 3 + bırakışta 2 düşen kenar. Simülatörde kesme, devre çözüm adımında (≤ 0,5 ms) yoklanır; gerçek yanıt süresi (< 1 µs) burada **ölçülemez**.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: '`attachInterrupt` (RISING, FALLING, CHANGE), `detachInterrupt`, `digitalPinToInterrupt` ve `volatile` desteklenir. ISR, devre çözüm adımında pin kenarı yakalanınca deyimlerin **arasında** çalışır; bir deyimin ortasında kesme gelmez. Bu yüzden 16 bitlik bir değişkenin “yarım okunması” simülatörde gözlenemez ve `noInterrupts()` / `interrupts()` hiçbir şey yapmaz; yine de gerçek kart için onları yazmalısın. Simülatörde ISR içinde de her deyim 4 µs sürer ve millis() ilerler; gerçek kartta ISR içinde millis() donar. `ISR()` makrosu, `cli()`, `sei()`, SREG ve EICRA tanımlı değildir. Simülatör `attachInterrupt`’ı her dijital pinde kabul eder; Uno’da doğrudan yalnız D2 ve D3 çalışır.' },
      { recap: ['Kesme: bayrak + yerel izin + I biti → yanıt (≥ 4 çevrim) → vektördeki JMP → ISR → RETI.', 'n. vektör 2·(n − 1) kelime adresindedir; öncelik vektör sırasıyla sabittir.', 'İşlemci yükü f · t_ISR; ISR uzarsa olaylar kaybolur ve diğer kesmeler gecikir.', 'Paylaşılan değişken volatile, çok baytlı erişim atomik olmalı; ISR kısa tutulur.', 'Sıçrama: RC süzgeç (t = τ·ln(V₀/V_IL)) ya da “hat sakinleşince kararlı seviyeyi oku” algoritması.'] },
      {
        check: [
          { q: 'Bir kesme kaynağı ISR çalışırken üç kez tetiklenirse ISR bittikten sonra kaç kez daha çalışır?', a: 'Bir kez. Bayrak tek bittir; üç olaydan yalnız biri hatırlanır, ikisi kaybolur.' },
          { q: 'TIMER1 COMPA vektörü (n = 12) hangi bayt adresindedir?', a: `Kelime adresi 2·11 = 22 = 0x0016, bayt adresi 0x002C.` },
          { q: 'ISR 2 µs sürüyor. Kuramsal olarak saniyede en çok kaç kesme işlenebilir, pratikte neden daha azı?', a: '1 / 2 µs = 500 000. Pratikte ana programa ve diğer kesmelere zaman kalmalı; yük genelde %50’nin altında tutulur.' },
          { q: 'Simülatörde `noInterrupts()` satırını silsen ölçümün değişir mi? Gerçek kartta?', a: 'Simülatörde değişmez: ISR deyim ortasında çalışmaz. Gerçek kartta 16 bitlik sayacın okunması iki komuttur; arada gelen kesme nadiren de olsa yanlış değer okutur.' },
        ],
      },
    ],
  'l31-adc': [
      { h: 'Neden önemli?' },
      { p: 'Termistör, potansiyometre, mikrofon, akım algılayıcı: hepsi sonunda ADC’den bir sayı olarak geçer. Bir termometre “0,1 °C çözünürlük” diyorsa bunun gerçek olup olmadığını LSB’den anlarsın; bir ses kaydedicinin en yüksek frekansını ise çevrim süresi sınırlar. Ölçüm yanlışsa sorun çoğu zaman sensörde değil, referans geriliminde, kaynak empedansında ya da girişimdedir.' },
      { h: 'Örnekle-tut ve ardışıl yaklaşım' },
      { p: 'ATmega328P’nin ADC’si 10 bitlik **ardışıl yaklaşımlı (SAR)** çeviricidir. Önce giriş, 14 pF’lık **örnekle-tut** kondansatörüne yüklenir (1,5 ADC saat çevrimi) ve girişten ayrılır; çevrim boyunca gerilim sabit kalır. Sonra iç DAC ile **ikili arama** yapılır: en anlamlı bitten başlanır, deneme gerilimi girişten büyükse bit silinir, değilse tutulur. 10 bit için 10 karşılaştırma yeter.' },
      { p: '**Neden 10 karşılaştırma yeter?** Her karşılaştırma olası aralığı ikiye böler: başta belirsizlik V_ref’tir, k adım sonra V_ref / 2ᵏ. N adım sonunda aralık bir LSB’ye iner, yani N bitlik sonuç N karşılaştırmada bulunur. Benzetme: “1 ile 1024 arasında bir sayı tuttum” oyunu, 10 soruda biter. Benzetmenin bozulduğu yer: oyunda tutulan sayı değişmez; ADC girişindeki gerilim ise değişebilir. Arama sürerken giriş oynarsa sonuç anlamsızlaşır; örnekle-tut devresinin görevi tam da girişi çevrim boyunca dondurmaktır.' },
      { fig: sarFig, caption: `V_giriş = ${fmt(V_DIV, 3)} V için SAR denemeleri: 2,5 V (fazla → bit 9 = 0), 1,25 V (tut), 1,875 V (fazla)… Sonuç ${CODE_DIV} = 0b${CODE_DIV.toString(2).padStart(10, '0')}.` },
      {
        example: {
          title: 'Örnek 1: SAR adımlarını izle',
          q: `V_ref = 5 V, 10 bitlik SAR ADC girişine ${fmt(SAR_V, 2)} V uygulanıyor. Her adımda denenen gerilimi ve bit kararını yaz; sonuç kodunu bul.`,
          given: [`LSB = 5 / 1024 = ${fmt(LSB * 1000, 3)} mV`, 'Kural: deneme ≤ giriş ise bit 1 kalır'],
          steps: [SAR_TXT.slice(0, 4).join(' · '), SAR_TXT.slice(4, 7).join(' · '), SAR_TXT.slice(7).join(' · '), `Kalan bitler: ${SAR.code.toString(2).padStart(10, '0')} = ${SAR.code}.`],
          result: `Kod ${SAR.code}. Denetim: ⌊${fmt(SAR_V, 2)} · 1024 / 5⌋ = ⌊${fmt((SAR_V * 1024) / 5, 2)}⌋ = ${Math.floor((SAR_V * 1024) / 5)}. Kodun karşılığı ${fmt(SAR.code * LSB, 4)} V; fark 1 LSB’den küçüktür.`,
          verify: [SAR.code, Math.floor((SAR_V * 1024) / 5), 0],
        },
      },
      { formula: 'LSB = V_ref / 2ᴺ          N_kod = ⌊ V_giriş · 2ᴺ / V_ref ⌋          niceleme hatası ≤ ± ½ LSB', where: `N: bit sayısı; V_ref: referans gerilimi (V); ⌊ ⌋: aşağı yuvarlama (taban). 10 bit, V_ref = 5 V → LSB = ${fmt(LSB * 1000, 2)} mV. En büyük kod 2ᴺ − 1 = 1023’tür ve V_ref − 1 LSB’ye karşılık gelir: V_ref’in kendisi hiçbir zaman “1024” diye okunmaz. İdeal işaret/gürültü oranı ≈ 6,02·N + 1,76 dB = 62 dB.` },
      { p: '**± ½ LSB nereden gelir?** Taban (⌊ ⌋) alındığı için k kodu [k·LSB, (k + 1)·LSB) aralığındaki bütün gerilimleri temsil eder. Kodu aralığın ortası (k + ½)·LSB olarak yorumlarsan en büyük hata yarım LSB’dir. Hata bu aralıkta düzgün dağılırsa etkin değeri LSB / √12 olur; tam ölçekli bir sinüsün etkin değeriyle oranlandığında 6,02·N + 1,76 dB formülü çıkar.' },
      { h: 'Taban mı, yuvarlama mı? Kitap, veri sayfası ve simülatör' },
      { p: 'Yukarıdaki ⌊V·1024 / V_ref⌋, SAR’ın “deneme ≤ giriş ise biti tut” kuralının doğrudan sonucudur ve ders kitaplarının ideal modelidir. ATmega328P veri sayfası sonucu **ADC = V_IN · 1024 / V_REF** diye verir (0x000 = GND, 0x3FF = V_REF − 1 LSB); kesirli kısmın nasıl atıldığını ise doğruluk tanımlarında söyler: ideal eğrinin ilk geçişi (0x000 → 0x001) **0,5 LSB**’de, son geçişi (0x3FE → 0x3FF) tam ölçeğin **1,5 LSB altında**dır. Basamaklar yarım LSB sola kaydırılmıştır; yani ideal AVR ADC’si kodu **en yakın tam sayıya yuvarlar**: kod = min(1023, round(V·1024 / V_ref)). Böylece niceleme hatası doğrudan ± ½ LSB olur; taban modelinde ise 0…1 LSB’dir ve ancak kod (k + ½)·LSB diye yorumlanınca ± ½ LSB’ye iner.' },
      { p: 'Simülatör üçüncü bir yol izler: `analogRead()` kodu **round(V / V_CC · 1023)** ile üretir (V_CC = 5 V sabit, sonuç 0…1023’e kırpılır). 1023 ile bölmek, 5 V’u tam 1023’e eşler; bunun bedeli LSB’nin 5/1023 V olmasıdır. Üç model arasındaki fark hiçbir girişte **1 LSB**’yi geçmez ve gerçek yonganın tipik ± 2 LSB’lik mutlak doğruluğunun içinde kalır: bu derste hangisini kullandığını belirtmen yeter.' },
      { table: { head: ['V_giriş', 'V·1024 / 5', 'Kitap ⌊ ⌋', 'Veri sayfası ideali (yuvarlama)', 'Simülatör round(V/5·1023)'], rows: ADC_MODEL_ROWS } },
      { caption: 'Aynı girişin üç modeldeki kodu (kodla hesaplandı). Farklar yalnız 0 ya da 1 LSB’dir; düşük gerilimlerde üçü çoğunlukla aynıdır.' },
      { box: 'tip', text: 'Koddan gerilime dönerken modelle tutarlı ol: taban modelinde en iyi tahmin V ≈ (kod + ½)·V_ref / 1024, yuvarlama modelinde V ≈ kod·V_ref / 1024, simülatörde V ≈ kod·5 / 1023. Arduino örneklerindeki `kod * 5.0 / 1023` simülatörle birebir uyuşur; gerçek kartta en çok 1 LSB (≈ 5 mV) fark eder.' },
      { fig: quantFig, caption: '3 bitlik bir çeviricinin aktarım eğrisi: merdivenin her basamağı 1 LSB = 0,625 V genişliğindedir. Kesikli doğru ile basamak arasındaki fark niceleme hatasıdır; 10 bitte aynı eğrinin basamakları 128 kat daha incedir.' },
      { formula: 't_çevrim = 13 / f_ADC          f_ADC = f_clk / N_ön', where: `Doğruluk için f_ADC 50–200 kHz olmalıdır: 16 MHz / 128 = 125 kHz → ${fmt(T_CONV, 0)} µs → en çok ≈ 9600 örnek/s. (İlk çevrim 25 çevrim sürer.)` },
      { table: { head: ['ADC ön bölücü', 'f_ADC (16 MHz)', 't_çevrim (13 çevrim)', 'Sonuç'], rows: ADC_ROWS } },
      { p: 'Arduino çekirdeği 16 MHz’de ön bölücüyü 128 yapar; 50–200 kHz aralığına düşen tek seçenek budur. Daha hızlı ADC saati mümkündür ama çözünürlük 8–9 bite iner: hız ile doğruluk arasında yine bir takas vardır.' },
      { h: 'Referans gerilimi' },
      { p: 'Kod, girişin **V_ref’e oranıdır**. Varsayılan referans besleme gerilimidir (AV_CC ≈ 5 V): USB gerilimi oynarsa ölçüm de oynar. `analogReference(INTERNAL)` 1,1 V’luk iç bant aralığı referansını seçer: LSB = 1,07 mV olur, küçük işaretlerde çözünürlük 4,5 kat artar ama ölçülebilen en büyük gerilim 1,1 V’a iner. Kaynak empedansı ≤ 10 kΩ olmalıdır; yoksa örnekleme kondansatörü süresinde dolamaz.' },
      {
        example: {
          title: 'Örnek 2: LM35 ve referans seçimi',
          q: `LM35 sıcaklık algılayıcısı 10 mV/°C verir; 25 °C’de çıkışı ${fmt(LM_V, 2)} V’tur. V_ref = 5 V ve V_ref = 1,1 V için ADC kodu ve °C başına çözünürlük nedir?`,
          steps: [`5 V: kod = ⌊${fmt(LM_V, 2)} · 1024 / 5⌋ = ${LM_C5}; 1 LSB = 4,88 mV = ${fmt(LM_RES5, 3)} °C.`, `1,1 V: kod = ⌊${fmt(LM_V, 2)} · 1024 / 1,1⌋ = ${LM_C11}; 1 LSB = ${fmt((1.1 / 1024) * 1000, 3)} mV = ${fmt(LM_RES11, 3)} °C.`, `Ölçülebilen en yüksek sıcaklık 1,1 V referansta 110 °C’ye iner (1,1 V / 10 mV).`],
          result: `İç referansla kod ${LM_C11}, çözünürlük ≈ ${fmt(LM_RES11, 2)} °C; 5 V referansta yalnız ${fmt(LM_RES5, 2)} °C. Oda sıcaklığı ölçümünde iç referans açıkça üstündür, ama onun da yongadan yongaya ± %10’a varan sapması kalibrasyonla giderilmelidir.`,
          verify: [LM_C11, 232, 0],
        },
      },
      { h: 'Ortalama ve aşırı örnekleme' },
      { p: 'Gürültülü bir işarette M örneğin ortalaması rastgele gürültüyü √M kat azaltır; 4ⁿ kat aşırı örnekleme n ek bit çözünürlük kazandırır (yeterli gürültü varsa). **Periyodik** girişim (50 Hz şebeke uğultusu) ise yalnız örnekler girişimin **tam periyoduna** yayılırsa sıfırlanır: 20 ms’lik pencerede sinüsün ortalaması sıfırdır. Hassas multimetrelerin tümleme süresini şebeke periyodunun katı seçmesinin nedeni budur.' },
      { p: '**√M nereden gelir?** Birbirinden bağımsız M örneğin her birindeki gürültünün varyansı σ² ise toplamın varyansı M·σ²’dir; toplamı M’ye bölünce ortalamanın varyansı σ² / M, standart sapması σ / √M olur. Bir bit kazanmak LSB’yi yarıya indirmek demektir, bu da gürültüyü yarıya indirmeyi, yani 4 kat örnek almayı gerektirir: n ek bit için 4ⁿ örnek.' },
      {
        example: {
          title: 'Örnek 3: Aşırı örneklemeyle 12 bit',
          q: `10 bitlik ADC’den ${OS_M} örnek alınıp toplanıyor (gürültü yeterli). Kaç ek bit kazanılır, yeni LSB kaç mV olur ve tek bir 12 bitlik sonuç ne kadar sürer?`,
          steps: [`4ⁿ = ${OS_M} ⇒ n = ${OS_BITS}: toplam 10 + ${OS_BITS} = ${10 + OS_BITS} bit.`, `LSB = 5 V / 2^${10 + OS_BITS} = ${fmt(OS_LSB, 2)} mV.`, `Süre: ${OS_M} · ${fmt(T_CONV, 0)} µs = ${fmt(OS_T, 0)} µs ⇒ en çok ≈ ${fmt(OS_RATE, 0)} sonuç/s.`],
          result: `${10 + OS_BITS} bit, ${fmt(OS_LSB, 2)} mV çözünürlük, ≈ ${fmt(OS_RATE, 0)} Hz. 16 örneğin toplamı 14 bitlik bir sayıdır: onu 2 bit sağa kaydırınca 12 bitlik sonuç kalır. 4 bit kaydırmak düz ortalamadır ve 10 bite geri götürür.`,
          verify: [OS_LSB, 1.2207, 0.001],
        },
      },
      { h: 'Sık hatalar ve simülatörle gerçek kart' },
      { box: 'mistake', text: `Tam sayı taşması: \`int v = kod * 500 / 1023;\`. AVR’de \`int\` 16 bittir; kod = 1023 iken ara çarpım 511 500, 32 767’yi aşar ve gerçek kartta sonuç ${OVF_RES} çıkar. \`kod * 500L / 1023\` ya da \`kod * 5.0 / 1023\` yaz. Dikkat: simülatör bu ara çarpımı taşırmaz ve doğru sonucu (500) verir; hatayı ancak gerçek kartta görürsün.` },
      { box: 'mistake', text: 'Kaynak empedansı yüksek iki kanalı art arda okumak. Örnekleme kondansatörü önceki kanalın gerilimini taşır; yüksek dirençli kaynak onu 1,5 ADC çevriminde dolduramaz ve ilk okuma bir önceki kanala “çekilir”. Çözüm: kanalı değiştirince ilk okumayı at ya da girişe 100 nF koy. Ayrıca 1023 ile 1024’ü karıştırmak en çok 1 LSB fark yaratır; tutarlı ol yeter.' },
      { box: 'note', text: 'Simülatör notları: (1) Model kodu `round(V / V_CC · 1023)` ile üretir; V_CC kartın sabit 5 V’u olduğu için referans hiç oynamaz (gerçek kartta USB gerilimi değişince referans da değişir). Kitaptaki ⌊V · 1024 / 5⌋ ile de veri sayfası ideali round(V · 1024 / 5) ile de fark en çok 1 LSB’dir. (2) Çevrim süresi, örnekleme kondansatörü ve `analogReference()` **modellenmez**; rastgele gürültü de yoktur. Bu yüzden deneyde girişim olarak bilerek eklenmiş 50 Hz’lik sinüs kullanılır.' },
      { box: 'note', title: 'Simülatörde ayrıca', text: '`analogRead()` simülatörde tek bir deyim kadar, yani 4 µs sürer (gerçek kartta ≈ 104 µs). `analogReference()` ve INTERNAL / DEFAULT sabitleri tanımlı değildir; 1,1 V referanslı ölçüm yalnız gerçek kartta denenebilir. A0…A5 ya da 0…5 numaralarıyla okuma desteklenir.' },
      { recap: ['SAR ADC ikili arama yapar: N bit için N karşılaştırma; örnekle-tut girişi çevrim boyunca dondurur.', 'LSB = V_ref / 2ᴺ; kitap modeli kod = ⌊V·2ᴺ / V_ref⌋, AVR ideali yuvarlar, simülatör round(V/5·1023) kullanır: fark ≤ 1 LSB; niceleme hatası ± ½ LSB.', 't_çevrim = 13 / f_ADC; 16 MHz ve ön bölücü 128 ile ≈ 104 µs.', 'Kod V / V_ref oranıdır: düşük referans küçük işarette çözünürlüğü artırır, ölçüm aralığını daraltır.', 'Rastgele gürültü √M ile azalır (4ⁿ örnek → n bit); periyodik girişim tam periyot ortalamasıyla sıfırlanır.'] },
      {
        check: [
          { q: '8 bitlik bir ADC (V_ref = 5 V) kaç karşılaştırma yapar, LSB kaç mV’dir?', a: `8 karşılaştırma; LSB = 5 / 256 = ${fmt((5 / 256) * 1000, 2)} mV.` },
          { q: 'ADC ön bölücüsünü 16 yaparsan çevrim kaç µs sürer, sakıncası nedir?', a: 'f_ADC = 1 MHz, t = 13 µs. ADC saati 200 kHz’i çok aştığı için çözünürlük 10 bitin altına düşer.' },
          { q: 'Rastgele gürültüyü 4 kat azaltmak için kaç örnek ortalanmalı?', a: '√M = 4 ⇒ M = 16 örnek.' },
          { q: 'Bir gerilim bölücüyü ölçen kod, USB gerilimi 5,0 V’tan 4,8 V’a düşünce değişir mi?', a: 'Bölücü de aynı beslemeden geliyorsa değişmez: hem giriş hem V_ref aynı oranda düşer (oranlı ölçüm). Bölücü ayrı, kararlı bir kaynaktan besleniyorsa kod ≈ %4 artar.' },
        ],
      },
    ],
  'l31-uart': [
      { h: 'Neden önemli?' },
      { p: 'GPS modülleri, Bluetooth seri köprüleri, Wi-Fi modüllerinin AT komutları ve Arduino’nun kendi önyükleyicisi UART konuşur. Seri ekranda anlamsız karakterler görmenin en sık nedeni baud hızı uyuşmazlığıdır; ikinci sırada TX ile RX’in çapraz bağlanmaması gelir. Çerçeveyi ve zamanlamayı bilen biri bu sorunları mantık analizörüne tek bakışta çözer.' },
      { h: 'Asenkron seri haberleşme' },
      { p: 'UART’ta saat hattı yoktur: verici ve alıcı önceden **aynı baud hızında** anlaşır. Hat boştayken 1’dir. Her karakter bir **başlangıç biti** (0) ile başlar; alıcı bu düşen kenarla kendi saatini eşler. Ardından veri bitleri **en düşük anlamlı bit önce** gönderilir, istenirse **eşlik (parite)** biti eklenir ve en az bir **bitiş biti** (1) ile hat boşa döner. “8N1”: 8 veri, eşlik yok, 1 bitiş → karakter başına 10 bit.' },
      { fig: frameFig, caption: '‘K’ (0x4B = 0100 1011) karakterinin 8N1 çerçevesi: başlangıç 0, sonra 1-1-0-1-0-0-1-0 (LSB önce), bitiş 1.' },
      { p: `**Verim.** Her karakterde 8 yararlı bite 2 (8N1) ya da 3 (8E1) çerçeve biti eklenir: 8N1’de hattın %${fmt(80, 0)}’i, 8E1’de %${fmt((8 / 11) * 100, 1)}’i veri taşır. Bu yüzden “115 200 baud” saniyede 115 200 bayt değil, en çok 11 520 bayt demektir.` },
      { formula: 'T_bit = 1 / baud          karakter süresi = (1 + 8 + P + S) · T_bit          UBRR = f_clk / (16 · baud) − 1', where: `9600 baud → T_bit = ${fmt(T_BIT, 2)} µs; 8N1’de en çok 960 karakter/s. 16 MHz’de UBRR = ${UBRR} → gerçek hız 16 MHz / (16·${UBRR + 1}) = 9615 baud (+%0,16).` },
      { p: '**UBRR formülünün türetilmesi.** Donanım UART’ı sistem saatini önce (UBRR + 1) ile bölen bir sayaçtan geçirir; çıkan saat her bit için 16 kez örnek almak üzere bir de 16’ya bölünür. Bu yüzden baud = f_clk / (16·(UBRR + 1)) ve buradan UBRR = f_clk / (16·baud) − 1 çıkar. **U2X** (çift hız) biti açılınca bit başına 8 örnek alınır: baud = f_clk / (8·(UBRR + 1)). Bölen daha ince adımlı olduğu için bazı hızlarda hata küçülür. Arduino çekirdeği çoğu hızda U2X’i kullanır (16 MHz’de 57 600 baud, önyükleyiciyle uyum için istisnadır).' },
      { table: { head: ['Baud', 'UBRR (16×)', 'Hata', 'UBRR (U2X, 8×)', 'Hata'], rows: BAUD_ROWS } },
      {
        example: {
          title: 'Örnek 1: 16 MHz’de 115 200 baud',
          q: `16 MHz saatle ${B115} baud isteniyor. Normal kipte ve U2X kipinde UBRR ve gerçek hız hatası nedir? Hangisi güvenlidir?`,
          steps: [`Normal: 16 000 000 / (16·${B115}) − 1 = ${fmt(F_CPU / (16 * B115) - 1, 2)} → UBRR = ${U115}; gerçek hız 16 MHz / (16·${U115 + 1}) = ${fmt(realBaud(U115, 16), 0)} baud, hata ${pct(E115)}.`, `U2X: 16 000 000 / (8·${B115}) − 1 = ${fmt(F_CPU / (8 * B115) - 1, 2)} → UBRR = ${U115X}; gerçek hız ${fmt(realBaud(U115X, 8), 0)} baud, hata ${pct(E115X)}.`, 'Pratik sınır her tarafta ≈ ± %2: normal kip sınırın dışında, U2X sınırda.'],
          result: `U2X ile hata ${pct(E115X)}: çoğu alıcıyla çalışır ama karşı taraf da sapıyorsa sorun çıkabilir. Hatasız 115 200 için 14,7456 MHz gibi “baud kristali” kullanılır.`,
          verify: [E115X, 2.124, 0.01],
        },
      },
      { h: 'Alıcı nasıl örnekler, ne kadar hata kaldırır?' },
      { p: 'Donanım UART’ı her biti 16 kez örnekler ve ortadaki üç örneğin çoğunluğunu alır; yani her bit **ortasında** okunur. Saatler yalnız başlangıç kenarında eşlendiği için verici ile alıcı arasındaki hız farkı çerçeve boyunca **birikir**. 8N1’de son örnek (bitiş biti) başlangıç kenarından 9,5 bit sonra alınır; kayma yarım biti geçerse yanlış bit okunur.' },
      { formula: '|hata| · 9,5 < 0,5   →   |hata| < 0,5 / 9,5 ≈ %5,3', where: 'hata: verici ile alıcının bit sürelerinin bağıl farkı. Her bit süresinde örnek anı “hata · T” kadar kayar; 9,5 bit sonra kayma yarım biti (bit ortasından sınıra olan uzaklığı) geçmemelidir.' },
      { p: `Bu sınır **ideal** bir alıcı içindir: başlangıç kenarını sıfır gecikmeyle yakalayan ve bitin tam ortasından tek örnek alan. Gerçek AVR alıcısı kenarı 16 alt örnekten birinde yakalar (en çok 1/16 bit geç) ve 8., 9., 10. alt örneklerin çoğunluğunu alır; bu iki etki payı daraltır. Veri sayfasının formülleri (Derinleşme bölümünde türetiliyor) 8N1 için **${pct(UT_SLOW8)} … ${pct(UT_FAST8)}** verir, idealdeki ± %${fmt(UT_IDEAL, 1)} değil. Bu pay vericinin ve alıcının saat hatalarının **toplamına** yeter; veri sayfası bu yüzden alıcı tarafı için ± %2 önerir. Kenar yükselme süreleri ve gürültü de paydan yer: pratikte her iki tarafta ± %2 hedeflenir.` },
      { fig: sampleFig, caption: 'Alıcının bit süresi vericininkinden %6 kısaysa örnek anları (noktalar) her bitte 0,06 T öne kayar. Dokuzuncu örnek 8,5 · 0,06 = 0,51 bit kaymıştır: son veri biti bir önceki bitten okunur, bitiş biti de 0 görünür ve alıcı çerçeve hatası (framing error) bildirir.' },
      {
        example: {
          title: 'Örnek 2: Paket süresi',
          q: `Bir sensör kartı ${PKT_N} baytlık bir paketi ${PKT_BAUD} baud, **8E1** ile gönderiyor. Paket ne kadar sürer, saniyede en çok kaç bayt aktarılır?`,
          steps: ['8E1: 1 başlangıç + 8 veri + 1 eşlik + 1 bitiş = 11 bit/karakter.', `Süre: ${PKT_N} · 11 / ${PKT_BAUD} s = ${fmt(PKT_T, 2)} ms.`, `En çok ${PKT_BAUD} / 11 ≈ ${fmt(PKT_RATE, 0)} bayt/s.`],
          result: `Paket ≈ ${fmt(PKT_T, 1)} ms sürer; saniyede en çok ≈ ${fmt(1000 / PKT_T, 0)} paket gönderilebilir (aradaki boşluklar sıfırken).`,
          verify: [PKT_T, 12.222, 0.001],
        },
      },
      { table: { head: ['Eşlik', 'Kural', 'Yakalar'], rows: [['Yok (N)', 'Bit eklenmez', '—'], ['Çift (E)', 'Veri + eşlik içindeki 1’lerin sayısı çift', 'Tek sayıda bit hatası'], ['Tek (O)', '1’lerin sayısı tek', 'Tek sayıda bit hatası']] } },
      { p: '**Eşlik neden XOR’dur?** İki bitin ÖZEL VEYA’sı, 1’lerin sayısı tekse 1’dir; bunu zincirleyince sekiz bitin XOR’u, sekizindeki 1’lerin sayısının tek mi çift mi olduğunu verir. Çift eşlikte bu değer eşlik biti olarak eklenir: veri + eşlik içindeki 1’lerin toplamı böylece hep çifttir. Tek bir bit bozulursa toplam tek olur ve alıcı hatayı görür; iki bit birden bozulursa toplam yine çift kalır ve hata gizlenir.' },
      {
        example: {
          title: 'Örnek 3: Eşlik ve bit sırası',
          q: `${hex2(PAR_B)} (‘:’ karakteri) 8E1 ile gönderiliyor. Hatta görülen 11 bitin sırasını ve eşlik bitini yaz.`,
          steps: [`${hex2(PAR_B)} = ${bin8(PAR_B)}; 1’lerin sayısı ${PAR_ONES}.`, `Çift eşlik = bütün bitlerin XOR’u = ${PAR_EVEN}.`, `LSB önce: başlangıç 0 | ${PAR_BITS.join(' ')} | eşlik ${PAR_EVEN} | bitiş 1.`],
          result: `Hatta 0 ${PAR_BITS.join(' ')} ${PAR_EVEN} 1 görülür. Tek eşlik seçilseydi eşlik biti ${1 - PAR_EVEN} olurdu.`,
          verify: [PAR_EVEN, 0, 0],
        },
      },
      { h: 'Sık hatalar ve simülatörle gerçek kart' },
      { box: 'mistake', text: 'TX’i TX’e bağlamak. Bir kartın TX’i (gönderen) diğerinin RX’ine (alan) gider; GND’ler ortak olmalıdır. Gerilim seviyesi de uyuşmalı: 5 V’luk Uno TX’i 3,3 V’luk bir modülün RX’ine bölücüyle bağlanır. Bilgisayarların eski RS-232 portu ±12 V ve ters mantık kullanır; doğrudan pine bağlanamaz, MAX232 gibi bir çevirici gerekir.' },
      { box: 'mistake', text: `\`Serial.print\`’in bedava olduğunu sanmak. Gerçek kartta 9600 baud’da bir karakter ≈ 1,04 ms sürer ve gönderme tamponu 64 bayttır. ${LINE_CH} karakterlik bir satır tampon dolduktan sonra programı ≈ ${fmt(BLOCK_MS, 0)} ms bekletir; zamanlama kritik döngülerde hızı artır ya da daha az yaz.` },
      { box: 'note', text: 'Simülatör donanım UART’ının (UDR, UBRR, TX/RX pin dalgası) elektriksel modelini **içermez**; `Serial.print` doğrudan seri ekrana düşer. Bu derste çerçeve, D8 pininde **yazılımla** (bit-banging) üretilir ve mantık analizörüyle kaydedilir. Görev denetimi, kayda 9600 baud’luk bir alıcı gibi bakar: düşen kenardan sonra her biti ortasında örnekler. Simülatörde her deyim 4 µs sürer.' },
      { box: 'note', title: 'Simülatörde ayrıca', text: '`Serial.begin()`’e verilen hız simülatörde kullanılmaz ve seri ekranla uyuşmazlık oluşmaz. `Serial.print` / `println` satırın uzunluğundan bağımsız olarak tek deyim (4 µs) sürer; gerçek kartta yukarıdaki bekleme yaşanır. UDR0, UBRR0, UCSR0A gibi yazmaç adları tanımlı değildir; çerçeveyi bit bit görmek için bu dersteki gibi bir pini yazılımla sürmek gerekir.' },
      { recap: ['Çerçeve: boşta 1, başlangıç 0, veri LSB önce, isteğe bağlı eşlik, bitiş 1; 8N1’de 10 bit/karakter.', 'baud = f_clk / (16·(UBRR + 1)); U2X ile 8·(UBRR + 1). UBRR yuvarlandığı için hız hatası oluşur.', 'Alıcı başlangıç kenarında eşlenir ve her biti ortasından okur; hata çerçeve boyunca birikir: ideal sınır ≈ %5,3, AVR’de 8N1 için ≈ ± %4,6 toplam, her tarafa ± %2.', 'Çift eşlik = veri bitlerinin XOR’u; tek bitlik hatayı yakalar, çift sayıda hatayı kaçırır.', 'Simülatörde Serial anında yazar; gerçek kartta her karakter 10 bit süresi alır.'] },
      {
        check: [
          { q: '38 400 baud, 8N1 ile 1 kB (1024 bayt) kaç ms’de gönderilir?', a: `1024 · 10 / 38 400 s ≈ ${fmt((1024 * 10 * 1000) / 38400, 1)} ms.` },
          { q: 'Hat sürekli 0 seviyesinde kalırsa alıcı ne görür?', a: 'Her çerçevede bitiş biti 0 okunur: çerçeve hatası. Bu duruma “break” denir; bazı protokoller bilerek kullanır.' },
          { q: '8 MHz saatle 9600 baud için UBRR kaç, hata yüzde kaç?', a: `8 000 000 / (16 · 9600) − 1 = ${fmt(8e6 / (16 * 9600) - 1, 2)} → ${Math.round(8e6 / (16 * 9600) - 1)}; gerçek hız ${fmt(8e6 / (16 * (Math.round(8e6 / (16 * 9600) - 1) + 1)), 0)} baud, hata ${pct(((8e6 / (16 * (Math.round(8e6 / (16 * 9600) - 1) + 1)) - 9600) / 9600) * 100)}.` },
          { q: 'Çift eşlikli bir çerçevede iki veri biti birden bozulursa alıcı fark eder mi?', a: 'Hayır. 1’lerin sayısı iki değiştiği için tek/çift durumu korunur. Bu yüzden önemli verilerde CRC gibi daha güçlü denetimler kullanılır.' },
        ],
      },
    ],
};

// ================================================================== Derinleşme (üniversite düzeyi ekler)
// Her dersin özetinden (recap) önce eklenir; özet bir madde, kendini sına iki soru ile genişletilir.
// Tüm sayılar aşağıda kodla hesaplanır.
const mn = (q) => String(q).replace(/-/g, '−');

// ---- 31.1 port sürme bütçesi (kırmızı LED, 220 Ω; uygulamadaki değerlerden farklı)
const DP_I = [5, 10, 20, 30, 40];

const DP_ROWS = DP_I.map((i) => [String(i), fmt(5 - (i / 1000) * R_OUT, 3), fmt(((i / 1000) * R_OUT) * 1000, 0), fmt((i / 1000) ** 2 * R_OUT * 1000, 1), i <= 20 ? 'sürekli çalışma için uygun' : i < 40 ? 'kısa süreli; toplam bütçeye dikkat' : 'mutlak sınır (aşılmamalı)']);

const DP_VF = 1.9;

const DP_R = 220;

const DP_N = 8;

const DP_I1 = (5 - DP_VF) / (DP_R + R_OUT);

const DP_TOT = DP_N * DP_I1;

const DP_VOH = 5 - DP_I1 * R_OUT;

const DP_PCHIP = DP_N * DP_I1 ** 2 * R_OUT;

const DP_ILIM = 0.08 / DP_N;

const DP_RMIN = (5 - DP_VF) / DP_ILIM - R_OUT;

const E12 = [100, 120, 150, 180, 220, 270, 330, 390, 470, 560, 680, 820];

const DP_RSTD = E12.find((r) => r >= DP_RMIN);

const DP_TOT2 = (DP_N * (5 - DP_VF)) / (DP_RSTD + R_OUT);

// ---- 31.2 PWM kipleri ve servo
const PWM_N = [1, 8, 64, 256, 1024];

const PWM_ROWS = PWM_N.map((N) => [String(N), fmt(F_CPU / (N * 256), N >= 256 ? 2 : 0), fmt(F_CPU / (N * 510), N >= 256 ? 2 : 0)]);

const SV_F = 50;

const SV_N = 8;

const SV_TOP = F_CPU / (SV_N * SV_F) - 1;

const SV_TICK = (SV_N / F_CPU) * 1e6;

 // µs
const SV_OCR = [1000, 1500, 2000].map((us) => us / SV_TICK - 1);

const SV_DEG = 180 / (1000 / SV_TICK);

const SV_TOP64 = F_CPU / (64 * SV_F) - 1;

const SV_BITS = Math.log2(SV_TOP + 1);

const PPM_DAY = (ppm) => ppm * 1e-6 * 86400;

// ---- 31.3 kesme gecikmesi ve yük analizi
const IR = [
  { ad: 'INT0 (kodlayıcı)', vek: 2, f: 20000, cyc: 90 },
  { ad: 'TIMER1_COMPA (denetim döngüsü)', vek: 12, f: 1000, cyc: 420 },
  { ad: 'USART_RX (115 200 baud)', vek: 19, f: 11520, cyc: 80 },
];

const irUs = (c) => (c / F_CPU) * 1e6;

const IR_ROWS = IR.map((s) => [s.ad, String(s.vek), fmt(s.f / 1000, 2), String(s.cyc), fmt(irUs(s.cyc), 2), `%${fmt((s.f * s.cyc * 100) / F_CPU, 2)}`]);

const IR_U = IR.reduce((u, s) => u + (s.f * s.cyc) / F_CPU, 0);

const IR_U2 = (20000 * 90 + 1000 * 420 + 11520 * 80) / F_CPU;

/** Tepki süresi analizi: B engelleme + üst öncelikli kaynakların girişimi (çevrim) */
const respTime = (B, higher) => {
  let L = B;
  for (let k = 0; k < 50; k++) {
    const nL = B + higher.reduce((s, h) => s + Math.ceil(L / (F_CPU / h.f)) * h.cyc, 0);
    if (nL === L) break;
    L = nL;
  }
  return L;
};

const IR_LENC = 420;

 // en kötü: denetim ISR'si yeni başlamış
const IR_LRX = respTime(420, [IR[0]]);

const IR_BIG = 2000;

const IR_LENC2 = IR_BIG;

const IR_LOST = Math.floor(irUs(IR_BIG) / 50);

const IR_U3 = IR_U + (1000 * (IR_BIG - 420)) / F_CPU;

// ---- 31.4 ADC: ideal SNR, örnekle-tut yerleşmesi
const AD_ROWS = [8, 10, 12, 16].map((n) => [String(n), String(2 ** n), fmt((5 / 2 ** n) * 1000, n >= 12 ? 3 : 2), fmt(6.02 * n + 1.76, 1), fmt((5 / 2 ** n / Math.sqrt(12)) * 1000, n >= 12 ? 4 : 3)]);

const AD_CSH = 14e-12;

const AD_FADC = F_CPU / 128;

const AD_TS = (1.5 / AD_FADC) * 1e6;

 // µs
const AD_NT = Math.log(2 ** 11);

const AD_R1 = 100e3;

const AD_TAU1 = AD_R1 * AD_CSH * 1e6;

 // µs
const AD_R2 = 470e3;

const AD_TAU2 = AD_R2 * AD_CSH * 1e6;

const AD_EPS2 = Math.exp(-AD_TS / AD_TAU2);

const AD_ERR2 = 5 * AD_EPS2;

 // V, en kötü 5 V'luk sıçramada
const AD_LSB2 = AD_ERR2 / LSB;

const AD_CEXT = 100e-9;

const AD_SHARE = (5 * AD_CSH) / (AD_CEXT + AD_CSH);

const AD_SHARE_LSB = AD_SHARE / LSB;

const AD_TEXT = AD_R2 * AD_CEXT * 1000;

 // ms
const AD_FC = 1 / (2 * Math.PI * AD_R2 * AD_CEXT);

const AD_FREAD = 1000;

 // Hz, iki kanal sırayla okunurken bu kanalın okuma hızı
const AD_DROP = AD_R2 * AD_CSH * 5 * AD_FREAD;

 // V: ortalama I = C_SH·ΔV·f, R_s'de düşüm

// ---- 31.5 UART alıcı toleransı
const rSlow = (D, S, SF) => ((D + 1) * S) / (S - 1 + D * S + SF);

const rFast = (D, S, SM) => ((D + 2) * S) / ((D + 1) * S + SM);

const UT_ROWS = [5, 6, 7, 8, 9, 10].map((D) => [String(D), pct((rSlow(D, 16, 8) - 1) * 100), pct((rFast(D, 16, 9) - 1) * 100), pct((rSlow(D, 8, 4) - 1) * 100), pct((rFast(D, 8, 5) - 1) * 100)]);

const U8 = 8e6;

const U8_B = 57600;

const U8_U0 = Math.round(U8 / (16 * U8_B) - 1);

const U8_B0 = U8 / (16 * (U8_U0 + 1));

const U8_E0 = (U8_B0 / U8_B - 1) * 100;

const U8_U1 = Math.round(U8 / (8 * U8_B) - 1);

const U8_B1 = U8 / (8 * (U8_U1 + 1));

const U8_E1 = (U8_B1 / U8_B - 1) * 100;

const U8_RS16 = rSlow(8, 16, 8);

const U8_RS8 = rSlow(8, 8, 4);

const U8_RF8 = rFast(8, 8, 5);

const U8_RF16 = rFast(8, 16, 9);

const DEEP = {
  'l31-port': {
    blocks: [
      { h: 'Derinleşme: CMOS çıkış katı ve sürme bütçesi' },
      { p: 'Bir G/Ç pininin çıkışı **itme-çekme** (push-pull) bir CMOS katıdır: pin 1 iken V_CC’ye bir PMOS, 0 iken GND’ye bir NMOS transistör iletimdedir. İletimdeki MOSFET doğrusal bölgede küçük bir direnç (R_on) gibi davranır; bu derste kullandığın R_çıkış ≈ 25 Ω modeli budur. Gerçekte R_on sabit değildir: akım büyüdükçe transistör doymaya yaklaşır, besleme gerilimi düştükçe ve sıcaklık arttıkça büyür. PMOS ve NMOS’un dirençleri de birbirinden farklıdır, yani kaynak (source) ve yutma (sink) yetenekleri eşit değildir.' },
      { formula: 'V_OH = V_CC − I_OH·R_on,p,   V_OL = I_OL·R_on,n,   P_pin = I²·R_on', where: 'ATmega328P veri sayfası 5 V’ta 20 mA için V_OH ≥ 4,2 V ve V_OL ≤ 0,9 V garanti eder: en kötü durumda R_on ≈ 40–45 Ω demektir.' },
      { p: 'Tek bir pinin sınırının yanında **toplam** sınırlar da vardır. Veri sayfası pin başına 40 mA’i **mutlak en büyük değer** (absolute maximum: aşılırsa kalıcı hasar riski) olarak verir; garanti edilen çalışma koşulları ise 20 mA civarındadır. Ayrıca V_CC ve GND bacaklarının her birinden en çok 200 mA geçebilir ve pin grupları için ayrı toplam akım sınırları tanımlanmıştır. Çok sayıda LED süren bir tasarımda sınırı çoğu zaman tek pin değil bu toplamlar belirler. Bu sınırlar simülatörde modellenmez: simülatör pini aşırı akımda yakmaz, yalnız R_çıkış üzerindeki düşümü hesaplar.' },
      { table: { head: ['I (mA)', 'V_OH (V)', 'düşüm (mV)', 'pin kaybı (mW)', 'yorum'], rows: DP_ROWS } },
      { caption: `R_çıkış = ${R_OUT} Ω modeliyle tek pinin çıkış gerilimi ve kaybı (kodla). Gerçek kartta R_on akımla büyüdüğünden yüksek akımlarda düşüm daha fazladır.` },
      { h: 'Derinleşme: girişin iç yapısı ve atomik erişim' },
      { list: ['**Koruma diyotları:** her pinden V_CC’ye ve GND’ye birer diyot vardır. Pine V_CC’den yüksek bir gerilim seri dirençle uygulanırsa akım bu diyottan V_CC rayına akar (enjeksiyon akımı). Seri direnç bu akımı küçük tutacak (tipik öneri ≤ 1 mA) seçilmelidir; aksi hâlde kart besleme rayını yukarı itebilir.', '**Schmitt tetikleyici:** sayısal girişlerde histerezis vardır; yavaş değişen bir işaret eşik çevresinde tek bir geçiş üretir. Eşikler yine V_IL ≤ 0,3·V_CC ve V_IH ≥ 0,6·V_CC garantileriyle tasarlanmalıdır.', '**Eşzamanlayıcı:** PINx okuması iki flip-flopluk bir eşzamanlayıcıdan geçer; pin değişimi PINx’e 0,5–1,5 saat çevrimi gecikmeyle yansır. Bu, asenkron girişte yarı kararlılığı (metastability) önler. Simülatörde bu gecikme modellenmez.', '**PINx’e yazmak:** ATmega328P’de PINx’in bir bitine 1 yazmak PORTx’teki o biti çevirir; tek komutla ve atomik olarak.', '**Oku-değiştir-yaz yarışı:** `PORTB |= (1 << 3);` I/O adresi düşük yazmaçlarda tek bir SBI komutuna derlenir ve atomiktir. Birden çok biti değiştiren `PORTB |= 0x0C;` ise IN–OR–OUT üçlüsüdür; arada bir kesme aynı portu değiştirirse o değişiklik kaybolur. Paylaşılan portu ana programda kesmeler kapalıyken değiştir.'] },
      { example: { title: 'Örnek 4: Bir porta sekiz LED', q: `PORTD’nin sekiz pininin her birine bir kırmızı LED (V_F = ${fmt(DP_VF, 1)} V) ve ${DP_R} Ω seri direnç bağlanmış; LED’ler pinden GND’ye akım çekiyor (pin kaynak). R_çıkış = ${R_OUT} Ω. (a) Tüm LED’ler yanınca LED başına akım, toplam V_CC akımı, pin gerilimi ve yongada harcanan güç ne olur? (b) Toplam akımı 80 mA ile sınırlamak için en küçük E12 direnç kaçtır?`, steps: [`(a) Bir LED: I = (5 − ${fmt(DP_VF, 1)}) / (${DP_R} + ${R_OUT}) = ${fmt(DP_I1 * 1000, 2)} mA.`, `Toplam: ${DP_N}·${fmt(DP_I1 * 1000, 2)} = ${fmt(DP_TOT * 1000, 1)} mA. Tümü aynı V_CC bacağından geçer (200 mA sınırının yarısı). Veri sayfası ayrıca pin gruplarının toplamını 100–150 mA mertebesinde sınırlar (gruplar portlarla birebir örtüşmez): bu tasarım sınıra dayanır.`, `Pin gerilimi: V_OH = 5 − ${fmt(DP_I1 * 1000, 2)} mA·${R_OUT} Ω = ${fmt(DP_VOH, 3)} V.`, `Yonga içi kayıp (yalnız çıkış transistörleri): ${DP_N}·I²·R_çıkış = ${fmt(DP_PCHIP * 1000, 1)} mW.`, `(b) LED başına en çok 80/${DP_N} = ${fmt(DP_ILIM * 1000, 0)} mA → R ≥ (5 − ${fmt(DP_VF, 1)})/${fmt(DP_ILIM, 3)} − ${R_OUT} = ${fmt(DP_RMIN, 0)} Ω. En yakın büyük E12 değeri ${DP_RSTD} Ω; toplam ${fmt(DP_TOT2 * 1000, 1)} mA olur.`], result: `(a) ${fmt(DP_I1 * 1000, 1)} mA/LED, toplam ${fmt(DP_TOT * 1000, 0)} mA (grup sınırlarına dayanır). (b) ${DP_RSTD} Ω ile toplam ≈ ${fmt(DP_TOT2 * 1000, 0)} mA.`, verify: [DP_TOT * 1000, (8 * 3.1 * 1000) / 245, 1e-6] } },
      { box: 'design', title: '4 haneli 7 parçalı gösterge', text: 'Ortak katotlu 4 haneli bir 7 parçalı göstergeyi (her parça V_F ≈ 2 V, istenen ortalama parlaklık 5 mA’lik sürekli akıma eşdeğer) bir Uno ile çoğullayarak (multiplex) sür. **İsterler:** titreşim görünmesin (her hane ≥ 100 Hz), tüm parçalar yanınca da sınırlar aşılmasın. **Kısıtlar:** en çok 12 pin, parça başına tek direnç. **İpucu:** her hane zamanın 1/4’ünde yanar; ortalama 5 mA için tepe akım 20 mA olmalı. Ortak katot bacağı 7 parçanın akımını birden (140 mA) taşır: bunu bir pin taşıyamaz, transistör gerekir. Hane taramasını zamanlayıcı kesmesiyle yapmayı düşün.' },
      { box: 'read', text: 'Mazidi–Naimi–Naimi, *The AVR Microcontroller and Embedded Systems: Using Assembly and C*: AVR G/Ç port programlama ve bit işlemleri. Horowitz–Hill, *The Art of Electronics*: CMOS mantık çıkışları, sayısal girişlerin arabirimi ve koruma. Microchip (Atmel) ATmega328P veri sayfası: I/O Ports ve Electrical Characteristics kısımları.' },
    ],
    recap: 'CMOS çıkış katı iletimdeki MOSFET’in R_on’u kadar düşüm yapar; tasarımı pin başına sınır kadar V_CC/GND ve port grubu toplamları da kısıtlar. Çok bitli `|=` atomik değildir.',
    check: [
      { q: 'Datasheet 20 mA’de V_OL ≤ 0,9 V diyor. NMOS’un en kötü durumdaki iletim direnci kaç ohm’dur? 10 mA’de V_OL en çok ne olur?', a: 'R_on ≤ 0,9 V / 20 mA = 45 Ω. Doğrusal modelle 10 mA’de V_OL ≤ 0,45 V (gerçekte R_on küçük akımda biraz daha küçük olduğu için daha da az).' },
      { q: 'Ana program `PORTB |= 0x0C;` yaparken bir ISR `PORTB ^= 0x01;` çalıştırıyor. Hangi hata oluşabilir, nasıl önlersin?', a: 'Ana programın IN–OR–OUT dizisinin ortasında kesme gelirse ISR’nin bit 0’a yaptığı değişiklik, ana programın eski değeri geri yazmasıyla silinir. Ana programdaki değişikliği `cli()`/`sei()` (ya da ATOMIC_BLOCK) arasına al ya da bit 0’ı PINB’ye 1 yazarak çevir.' },
    ],
  },
  'l31-zamanlayici': {
    blocks: [
      { h: 'Derinleşme: PWM kipleri' },
      { p: 'Zamanlayıcının en yaygın ikinci kullanımı donanımsal **PWM**’dir. Sayaç sürekli sayar, OCRx ile her karşılaştırmada çıkış pini donanım tarafından kurulur ya da temizlenir; işlemci hiçbir şey yapmaz. AVR’de iki temel kip vardır:' },
      { formula: 'Hızlı PWM: f = f_clk / (N·(TOP + 1)),   faz doğru PWM: f = f_clk / (2·N·TOP)', where: 'TOP: sayacın döndüğü değer (8 bit kiplerde 255, Timer1’de ICR1 ya da OCR1A seçilebilir). Doluluk hızlı kipte (OCR + 1)/(TOP + 1).' },
      { list: ['**Hızlı PWM** (fast PWM): sayaç 0 → TOP sayar ve sıfırlanır (testere dişi). Aynı TOP’ta en yüksek frekansı verir; ancak darbe merkezleri doluluk oranıyla kayar.', '**Faz doğru PWM** (phase-correct): sayaç 0 → TOP → 0 sayar (üçgen). Frekans yarıya iner, darbe periyodun ortasına simetrik yerleşir; motor sürücülerinde akım ölçümünü darbe ortasına denk getirmek için tercih edilir.', '**Çözünürlük:** log₂(TOP + 1) bit. Frekans ile çözünürlük arasında takas vardır: 16 MHz’de 8 bitlik hızlı PWM en çok 62,5 kHz verir; 10 bit isteniyorsa en çok 15,6 kHz.', 'Arduino `analogWrite()` Uno’da ön bölücüyü 64 kurar: Timer0 hızlı PWM (pin 5, 6) ≈ 977 Hz, Timer1 ve Timer2 faz doğru PWM ≈ 490 Hz verir. Timer0 ön bölücüsünü değiştirmek millis()’i de bozar.'] },
      { table: { head: ['ön bölücü N', 'hızlı PWM, TOP = 255 (Hz)', 'faz doğru PWM, TOP = 255 (Hz)'], rows: PWM_ROWS } },
      { caption: '16 MHz’de 8 bitlik zamanlayıcının PWM frekansları (kodla).' },
      { h: 'Derinleşme: saat kaynağının doğruluğu' },
      { p: 'Formüllerdeki f_clk, kartın saat kaynağının **gerçek** frekansıdır. Kuvars kristaller tipik olarak ±10–50 ppm (milyonda bir) toleranslıdır; seramik rezonatörler binde birler mertebesinde, dahili RC osilatörler ise fabrika ayarıyla yüzdeler mertebesinde sapabilir ve sıcaklık ile besleme gerilimine duyarlıdır. Yazılım ne kadar kusursuz olursa olsun, zamanlayıcıyla tutulan saat bu oranla kayar: 1 ppm günde 86,4 ms eder. Uzun süreli zaman tutmak için ayrı bir 32 768 Hz’lik saat kristali ya da gerçek zamanlı saat yongası (RTC) kullanılır; 2¹⁵ = 32 768 olduğu için 15 bitlik bir sayaç tam 1 s’de taşar. Saat kaynağının toleransı simülatörde modellenmez: simülatördeki 16 MHz kusursuzdur.' },
      { p: '**Giriş yakalama** (input capture) kipi tersini yapar: dış bir kenar geldiğinde TCNT1’in o anki değeri donanımca ICR1’e kopyalanır. İki kenar arasındaki fark periyodu ±1 tik belirsizlikle verir; yazılımın kesmeye geç kalması sonucu etkilemez. Frekans ölçerlerin, ultrasonik mesafe sensörlerinin ve devir ölçümünün temelidir.' },
      { example: { title: 'Örnek 4: Timer1 ile servo işareti', q: `Bir RC servo ${SV_F} Hz’lik bir darbe dizisi ister; darbe genişliği 1,0 ms (0°) ile 2,0 ms (180°) arasındadır. Timer1’i hızlı PWM kipinde (TOP = ICR1) N = ${SV_N} ön bölücüyle kur. ICR1 ve üç açı için OCR1A kaç olmalı? Açı çözünürlüğü nedir? N = 64 seçilseydi ne değişirdi?`, steps: [`Bir tik: N/f_clk = ${SV_N}/16 MHz = ${fmt(SV_TICK, 1)} µs.`, `f = f_clk/(N·(TOP + 1)) → TOP = 16·10⁶/(${SV_N}·${SV_F}) − 1 = ${SV_TOP}. ICR1 16 bitliktir (≤ 65 535): sığar.`, `Darbe (OCR1A + 1) tik sürer: 1,0 ms → OCR1A = ${SV_OCR[0]}; 1,5 ms → ${SV_OCR[1]}; 2,0 ms → ${SV_OCR[2]}.`, `1 ms’lik aralıkta ${fmt(1000 / SV_TICK, 0)} adım: 180°/${fmt(1000 / SV_TICK, 0)} = ${fmt(SV_DEG, 3)}° çözünürlük. PWM çözünürlüğü log₂(${SV_TOP + 1}) ≈ ${fmt(SV_BITS, 1)} bit.`, `N = 64’te TOP = ${SV_TOP64}, tik 4 µs: aralıkta yalnız 250 adım, çözünürlük 0,72°.`], result: `ICR1 = ${SV_TOP}, OCR1A = ${SV_OCR.join(' / ')}; çözünürlük ≈ ${fmt(SV_DEG, 2)}°. Daha küçük ön bölücü, TOP sığdığı sürece daha ince ayar verir.`, verify: [SV_TOP, 39999, 1e-9] } },
      { box: 'design', title: 'Kristalsiz bir masa saati', text: 'Bir masa saati, yalnız dahili 8 MHz RC osilatörüyle çalışan bir AVR’de zamanı tutacak. **İsterler:** ayda en çok 1 dakika sapma. **Kısıtlar:** harici kristal yok, ama kartta şebeke (50 Hz) üzerinden beslenen bir transformatör var. **İpucu:** ayda 1 dakika kaç ppm’dir? RC osilatör bunu sağlayabilir mi? Şebeke frekansının uzun vadeli ortalaması çok kararlıdır: transformatör çıkışını bir girişe güvenle (bölücü + kenetleme) bağlayıp giriş yakalama ya da dış kesmeyle saymayı, kesinti sırasında ise RC osilatörle geçici sayım yapmayı düşün.' },
      { box: 'read', text: 'Mazidi–Naimi–Naimi, *The AVR Microcontroller and Embedded Systems: Using Assembly and C*: zamanlayıcı programlama, giriş yakalama ve PWM üretimi. Horowitz–Hill, *The Art of Electronics*: osilatörler, kuvars kristal ve saat kaynaklarının kararlılığı.' },
    ],
    recap: 'Hızlı PWM f = f_clk/(N(TOP + 1)), faz doğru PWM f = f_clk/(2N·TOP); çözünürlük log₂(TOP + 1) bit. Zaman tutmanın doğruluğu saat kaynağının ppm toleransıyla sınırlıdır.',
    check: [
      { q: 'Timer1’i 10 bitlik hızlı PWM’de (TOP = 1023) N = 1 ile kurarsan PWM frekansı kaç olur? Bu frekans bir motor sürücüsü için neden rahatsız edici olabilir?', a: 'f = 16 MHz/1024 ≈ 15,6 kHz. İnsan kulağının duyabildiği bandın içindedir; motor sargıları ve bobinler bu frekansta ötebilir. 20 kHz üstü istenirse çözünürlükten ödün verilir (ör. TOP = 799 ile 20 kHz, ≈ 9,6 bit).' },
      { q: '±30 ppm’lik bir kristalle çalışan saat bir haftada en çok ne kadar kayar?', a: '30·10⁻⁶·7·86 400 s ≈ 18 s.' },
    ],
  },
  'l31-kesme': {
    blocks: [
      { h: 'Derinleşme: kesme gecikmesinin bileşenleri' },
      { p: 'Bir olayın oluşmasından ISR’nin ilk yararlı komutuna kadar geçen süre **kesme gecikmesidir** (interrupt latency). Gerçek zamanlı bir sistemde ortalaması değil **en kötü durumu** önemlidir. AVR’de bu süre şu parçalardan oluşur:' },
      { steps: ['Yürümekte olan komutun bitmesi: çok çevrimli komutlar (CALL, RET, LD/ST) yarıda kesilmez.', 'Kesme yanıtı en az 4 çevrim: PC yığına itilir, I biti temizlenir. Uyku kipinden uyanılıyorsa buna en az 4 çevrim ve osilatörün başlama süresi eklenir.', 'Vektördeki JMP: 3 çevrim. Ardından derleyicinin ürettiği giriş kodu (prolog) kullanılan yazmaçları yığına iter; bu, gövdenin karmaşıklığına göre onlarca çevrim olabilir.', '**Engelleme** (blocking): AVR’de ISR’ler varsayılan olarak iç içe geçmez. O sırada başka bir ISR çalışıyorsa ya da ana program `cli()` ile kritik bölgedeyse yeni kesme bekler. En kötü engelleme, en uzun ISR ya da en uzun kritik bölge kadardır.', '**Öncelik girişimi**: Birden çok bayrak bekliyorsa küçük vektör numaralı kesme önce servis edilir. Düşük öncelikli bir kaynak, beklerken gelen yüksek öncelikli kesmelerin tamamını da bekler.'] },
      { p: 'Bu son iki bileşen gerçek zamanlı sistemlerin **tepki süresi analiziyle** (response-time analysis) hesaplanır. Bir kaynağın en kötü bekleme süresi L için yineleme şudur:' },
      { formula: 'L = B + Σ_(j: daha öncelikli) ⌈L / T_j⌉·C_j', where: 'B: en uzun engelleme (daha düşük öncelikli bir ISR ya da kritik bölge), T_j: j kaynağının en kısa olay aralığı, C_j: ISR’sinin toplam süresi (giriş ve çıkış dahil). L sabitlenene kadar yinelenir.' },
      { p: 'Kaynağın olayı kaçırmaması için kabaca L + C < T olmalıdır, çünkü bekleyen her kaynağın **tek bir bayrağı** vardır: bayrak kuruluyken gelen ikinci olay ayrıca sayılmaz. USART alıcısı biraz daha toleranslıdır; iki karakterlik bir tampon ile kaydırma yazmacı sayesinde yaklaşık iki karakter süresi bekleyebilir, sonra taşma (data overrun) bayrağı kurulur. Toplam yük U = Σ f_i·t_i < 1 gerekli ama yeterli değildir: düşük ortalama yükte bile tek bir uzun ISR kısa periyotlu bir kaynağı kaçırtabilir.' },
      { table: { head: ['kaynak', 'vektör', 'f (kHz)', 'çevrim', 't (µs)', 'yük'], rows: IR_ROWS } },
      { caption: `Örnek 4’teki kesme kümesi (kodla). Toplam yük %${fmt(IR_U * 100, 1)}. Çevrim sayıları; giriş, gövde ve RETI dahil varsayımsal değerlerdir.` },
      { list: ['İç içe kesme gerekiyorsa uzun ISR’nin başında `sei()` çağrılabilir; ama yığın derinliği ve yeniden girme (reentrancy) riskleri doğar. Daha iyi çözüm uzun işi ana döngüye taşımaktır.', 'Çok baytlı paylaşılan değişkene atomik erişim için `<util/atomic.h>` içindeki `ATOMIC_BLOCK(ATOMIC_RESTORESTATE)` kalıbı I bitinin önceki durumunu geri yükler.', 'ISR’de kayan nokta işlemi, `Serial.print` ya da `delay` kullanmak ISR süresini yüzlerce, binlerce çevrime çıkarır; bu, diğer kaynakların gecikmesine doğrudan eklenir.', 'Simülatör kesme bayraklarını, vektör tablosunu ve öncelik sırasını **modellemez**: her çözüm adımında izlenen pinlerin seviyesini yoklar, kenar görürse ISR’yi hemen (deyimlerin arasında) çağırır; aynı adımda birden çok kenar varsa `attachInterrupt` çağrılma sırasıyla çalışırlar. Çevrim düzeyindeki zamanlama (yanıt çevrimleri, prolog süresi) da modellenmez; bu bölümdeki analiz gerçek kart içindir.'] },
      { example: { title: 'Örnek 4: Üç kesmeli bir denetleyicinin zaman bütçesi', q: 'Tablodaki üç kesme aynı 16 MHz AVR’de çalışıyor: kodlayıcı INT0’da 20 kHz (ardışık kenarlar arasında en az 50 µs), 1 kHz’lik denetim döngüsü Timer1’de, 115 200 baud’luk seri alım USART_RX’te. (a) Toplam işlemci yükü nedir? (b) Kodlayıcı ve seri alım kesmelerinin en kötü bekleme süreleri nedir, olay kaçar mı? (c) Denetim ISR’si kayan noktalı bir PID hesabıyla 2000 çevrime çıkarsa ne olur?', steps: [`(a) U = Σ f·C/f_clk = (20 000·90 + 1000·420 + 11 520·80)/16·10⁶ = %${fmt(IR_U * 100, 1)}.`, `(b) INT0 en yüksek öncelikli: yalnız engellenir. En kötü durumda Timer1 ISR’si yeni başlamıştır: L = ${IR_LENC} çevrim = ${fmt(irUs(IR_LENC), 2)} µs < 50 µs. Kaçmaz.`, `USART_RX en düşük öncelikli: B = 420 (Timer1 ISR’si), üstünde INT0 girişimi (T = 800 çevrim, C = 90). L₀ = 420 → L = 420 + ⌈420/800⌉·90 = ${IR_LRX} → yeniden: ${IR_LRX} (sabit). L = ${fmt(irUs(IR_LRX), 1)} µs; bir karakter ${fmt(1e6 / 11520, 1)} µs: rahat.`, `(c) Yeni yük %${fmt(IR_U3 * 100, 1)} (hâlâ düşük). Ama INT0’ın engellenmesi ${IR_BIG} çevrim = ${fmt(irUs(IR_BIG), 0)} µs olur: bu sürede ${IR_LOST} kenar daha gelir; bayrak zaten kurulu olduğundan bunlar ayrıca sayılmaz.`], result: `(a) %${fmt(IR_U * 100, 1)}; (b) L_INT0 = ${fmt(irUs(IR_LENC), 1)} µs, L_RX = ${fmt(irUs(IR_LRX), 1)} µs, kayıp yok; (c) ortalama yük %${fmt(IR_U3 * 100, 0)} olsa da her denetim periyodunda ${IR_LOST} kodlayıcı kenarına kadar kaybolabilir. PID’yi ana döngüye taşı ya da tamsayı aritmetiğine geç.`, verify: [IR_U, IR_U2, 1e-9] } },
      { box: 'design', title: 'Çok kanallı devir ölçer', text: 'Dört fanın devrini (her biri en çok 6000 dev/dk, devir başına 2 takometre darbesi) ölçen ve sonucu 10 Hz’de seri porttan bildiren bir AVR yazılımı tasarla. **İsterler:** ±%0,5 doğruluk, hiçbir darbe kaçmasın, seri gönderim ölçümü bozmasın. **Kısıtlar:** yalnız iki dış kesme (INT0, INT1) var; pin değişimi kesmeleri (PCINT) bir porttaki tüm pinler için tek vektör kullanır. **İpucu:** her kaynak için en kısa olay aralığını ve ISR süresini yaz, tepki süresi analizini uygula. PCINT ISR’sinde hangi pinin değiştiğini bulmak için eski ve yeni port değerinin XOR’unu al; periyodu giriş yakalama ya da micros() ile ölç.' },
      { box: 'read', text: 'Mazidi–Naimi–Naimi, *The AVR Microcontroller and Embedded Systems: Using Assembly and C*: AVR kesmeleri, öncelik ve C’de ISR yazımı. Horowitz–Hill, *The Art of Electronics*: mikrodenetleyici arabirimi ve kesmelerle G/Ç. Buttazzo, *Hard Real-Time Computing Systems*: sabit öncelikli zamanlama ve tepki süresi analizi.' },
    ],
    recap: 'En kötü kesme gecikmesi = yanıt + engelleme (en uzun ISR/kritik bölge) + daha öncelikli kesmelerin girişimi; tek bayrak yüzünden L + C < T sağlanmazsa olay kaybolur, düşük ortalama yük bunu garanti etmez.',
    check: [
      { q: 'Toplam kesme yükü %20 olduğu hâlde bir kodlayıcının kenarları neden kaybolabilir?', a: 'Kayıp ortalama yüke değil en kötü gecikmeye bağlıdır. Uzun bir ISR (ya da cli bölgesi) kodlayıcının iki kenarı arasındaki süreden uzun sürerse, bekleyen tek bayrak yalnız bir kenarı tutar; diğerleri sayılmaz.' },
      { q: 'Aynı anda INT0 (vektör 2) ve USART_RX (vektör 19) bayrakları kuruluysa hangisi önce servis edilir? USART alıcısı bekleyebilir mi?', a: 'Küçük vektör numaralı INT0 önce. USART_RX, iki karakterlik alım tamponu sayesinde yaklaşık iki karakter süresi bekleyebilir; daha uzun beklerse taşma (DOR) olur.' },
    ],
  },
  'l31-adc': {
    blocks: [
      { h: 'Derinleşme: niceleme gürültüsü ve ideal SNR' },
      { p: 'Niceleme hatası e, giriş birçok LSB boyunca değişiyorsa [−q/2, q/2] aralığında yaklaşık **düzgün dağılır** (q = 1 LSB). Düzgün dağılımın varyansı q²/12’dir; yani niceleme, etkin değeri q/√12 olan bir gürültü kaynağı gibi davranır. Tam ölçekli bir sinüsün (tepe-tepe 2ᴺ·q) etkin değeri 2ᴺ·q/(2√2) olduğundan:' },
      { formula: 'SNR_ideal = 20·log₁₀((2ᴺ·q/(2√2)) / (q/√12)) = 6,02·N + 1,76 dB', where: 'N: bit sayısı. Gerçek ADC’de gürültü ve bozulma eklenir; ölçülen SINAD’dan etkin bit sayısı ENOB = (SINAD − 1,76)/6,02 bulunur.' },
      { table: { head: ['N (bit)', 'seviye', '1 LSB @ 5 V (mV)', 'ideal SNR (dB)', 'niceleme gürültüsü q/√12 (mV)'], rows: AD_ROWS } },
      { caption: 'İdeal ADC’nin niceleme sınırları (kodla). Her bit SNR’yi ≈ 6 dB artırır.' },
      { p: 'Gerçek bir ADC’nin hataları dört grupta incelenir: **ofset** (aktarım eğrisinin kayması), **kazanç** (eğimin hatası), **DNL** (diferansiyel doğrusalsızlık: basamak genişliklerinin 1 LSB’den sapması; DNL < −1 LSB ise bir kod hiç çıkmaz, missing code) ve **INL** (integral doğrusalsızlık: eğrinin ideal doğrudan en büyük sapması). ATmega328P veri sayfası tipik ±2 LSB mutlak doğruluk ve 0,5 LSB INL verir; yani 10 bitin son biti tek başına güvenilir değildir. Ofset ve kazanç iki noktalı kalibrasyonla düzeltilebilir; INL düzeltilemez, ancak tabloyla telafi edilir. Bu hatalar simülatörde modellenmez: simülatörün ADC’si idealdir.' },
      { h: 'Derinleşme: örnekle-tut girişinin yerleşmesi' },
      { p: 'Örnekle-tut devresi, çevrimin başında küçük bir kondansatörü (ATmega328P’de ≈ 14 pF) kaynak direnci üzerinden girişe bağlar. Bu süre (AVR’de 1,5 ADC saat çevrimi) içinde kondansatör, önceki değerinden yeni değerine **birinci dereceden** yerleşir. Hata ½ LSB’nin altına inmek için:' },
      { formula: 't_örnek ≥ R_s·C_SH·ln(2ᴺ⁺¹)', where: 'En kötü durum: kondansatör tam ölçek kadar uzaktan başlar (ör. çoklayıcı 0 V’luk bir kanaldan 5 V’luk kanala geçmiştir). N = 10 için ln(2¹¹) ≈ 7,6 zaman sabiti. Çoklayıcının iç anahtar direnci R_s’ye eklenir; burada ihmal edildi.' },
      { p: 'Veri sayfasının kaynak empedansı için “10 kΩ ya da daha az” önerisi buradan gelir. Yüksek empedanslı kaynaklarda (NTC bölücüsü, piezo, yüksek değerli bölücü) çözüm, girişe toprağa bir **dış kondansatör** koymaktır: örnekleme anında C_SH yükünü büyük kondansatörden alır, hata C_SH/(C_dış + C_SH) oranına iner. Bedeli, dış RC’nin işaretin bant genişliğini sınırlamasıdır. Ayrıca örneklenen işaret, f_s/2’nin üstünde bileşen taşıyorsa **örtüşme** (aliasing) olur; dış RC aynı zamanda örtüşme önleyici süzgeç görevi görür. Örnekle-tut kondansatörü ve kaynak empedansı etkisi simülatörde modellenmez.' },
      { example: { title: 'Örnek 4: Yüksek empedanslı kaynak', q: `Bir sensör bölücüsünün Thevenin direnci ${fmt(AD_R2 / 1000, 0)} kΩ. ADC ön bölücüsü 128 (f_ADC = ${fmt(AD_FADC / 1000, 0)} kHz), C_SH = 14 pF, V_ref = 5 V. (a) Örnekleme süresi nedir; 100 kΩ’luk bir kaynak bu sürede ½ LSB’ye yerleşir mi? (b) ${fmt(AD_R2 / 1000, 0)} kΩ’da tam ölçekli bir kanal değişiminden sonra hata kaç LSB olur? (c) Girişe 100 nF eklenirse paylaşım hatası ve işaretin yeni köşe frekansı nedir?`, steps: [`(a) t_örnek = 1,5/f_ADC = ${fmt(AD_TS, 0)} µs. 100 kΩ için τ = 100 kΩ·14 pF = ${fmt(AD_TAU1, 2)} µs; gereken ${fmt(AD_NT, 2)}·τ = ${fmt(AD_NT * AD_TAU1, 1)} µs < ${fmt(AD_TS, 0)} µs: yerleşir (az payla).`, `(b) τ = ${fmt(AD_R2 / 1000, 0)} kΩ·14 pF = ${fmt(AD_TAU2, 2)} µs; t/τ = ${fmt(AD_TS / AD_TAU2, 2)}. Kalan oran e^(−${fmt(AD_TS / AD_TAU2, 2)}) = ${fmt(AD_EPS2, 3)}.`, `5 V’luk sıçramada hata ${fmt(AD_EPS2, 3)}·5 V = ${fmt(AD_ERR2 * 1000, 0)} mV = ${fmt(AD_LSB2, 0)} LSB: kabul edilemez.`, `(c) Paylaşım: ΔV = 5 V·14 pF/(100 nF + 14 pF) = ${fmt(AD_SHARE * 1000, 2)} mV = ${fmt(AD_SHARE_LSB, 2)} LSB < ½ LSB.`, `Bedeli: τ_dış = ${fmt(AD_R2 / 1000, 0)} kΩ·100 nF = ${fmt(AD_TEXT, 0)} ms, f_c = 1/(2π·τ_dış) = ${fmt(AD_FC, 1)} Hz. `, `Gizli bedel: kanallar sırayla okunuyorsa her örnek C_SH·ΔV kadar yük çeker. Ortalama akım I = C_SH·ΔV·f_okuma, R_s üzerinde R_s·C_SH·ΔV·f kadar kalıcı düşüm yaratır: ${AD_FREAD} Hz’lik okumada ${fmt(AD_R2 / 1000, 0)} kΩ·14 pF·5 V·${AD_FREAD} Hz = ${fmt(AD_DROP * 1000, 1)} mV ≈ ${fmt(AD_DROP / LSB, 1)} LSB. Okuma hızı düşük tutulmalı ya da tampon op-amp kullanılmalı.`], result: `(a) ${fmt(AD_TS, 0)} µs, 100 kΩ yeterli. (b) ≈ ${fmt(AD_LSB2, 0)} LSB hata. (c) tek örnekte ≈ ${fmt(AD_SHARE_LSB, 2)} LSB, ama işaret bant genişliği ≈ ${fmt(AD_FC, 1)} Hz’e iner ve sık kanal değişiminde ≈ ${fmt(AD_DROP / LSB, 0)} LSB’lik ortalama düşüm oluşur: sıcaklık gibi yavaş ve seyrek okunan bir işaret için uygun.`, verify: [AD_SHARE_LSB, (5 * 14e-12) / (100e-9 + 14e-12) / (5 / 1024), 1e-9] } },
      { box: 'design', title: 'Titreşim ölçer', text: 'Bir motorun titreşimini analog bir ivmeölçerle (çıkış 0–3,3 V, çıkış direnci 32 kΩ, ilgilenilen bant 0–500 Hz) Uno’nun ADC’siyle ölçeceksin. **İsterler:** 500 Hz’e kadar genlik hatası < %3, örtüşmeyle katlanan gürültü ihmal edilebilir. **Kısıtlar:** tek kanal, ADC saati 50–200 kHz arasında kalmalı. **İpucu:** örnekleme hızını seç (bir çevrim 13 ADC saati); 32 kΩ’luk kaynak örnekle-tut için uygun mu? Bir op-amp tampon ya da RC süzgeç ekle; süzgecin 500 Hz’deki zayıflaması ile f_s/2’deki bastırması arasındaki takası hesapla; referansı 3,3 V’a ayarlamanın çözünürlüğe katkısını değerlendir.' },
      { box: 'read', text: 'Sedra–Smith, *Microelectronic Circuits*: veri dönüştürücüler (A/D ve D/A) ve örnekle-tut devreleri. Razavi, *Principles of Data Conversion System Design*: niceleme gürültüsü, DNL/INL ve SAR mimarisi. Mazidi–Naimi–Naimi, *The AVR Microcontroller and Embedded Systems: Using Assembly and C*: AVR ADC programlama. Oppenheim–Willsky, *Signals and Systems*: örnekleme kuramı ve örtüşme.' },
    ],
    recap: 'İdeal N bitlik ADC’nin SNR’si 6,02N + 1,76 dB’dir (niceleme gürültüsü q/√12); gerçek ADC ofset, kazanç, DNL ve INL taşır. Örnekle-tut, R_s·C_SH·ln(2ᴺ⁺¹) sürede yerleşmelidir; yüksek empedansa dış kondansatör eklenir.',
    check: [
      { q: 'Ölçülen SINAD 56 dB olan 10 bitlik bir ADC’nin etkin bit sayısı (ENOB) kaçtır?', a: 'ENOB = (56 − 1,76)/6,02 ≈ 9,0 bit.' },
      { q: 'ADC girişine 1 MΩ’luk bir bölücü doğrudan bağlanmış. Aynı kanal art arda okununca değer doğru, başka kanaldan sonra okununca hatalı çıkıyor. Neden?', a: 'Örnekle-tut kondansatörü önceki kanalın gerilimini taşır; 1 MΩ·14 pF = 14 µs’lik zaman sabiti, 12 µs’lik örnekleme süresinde yerleşmeye yetmez. Aynı kanal art arda okununca kondansatör zaten yakın değerdedir. Çözüm: dış kondansatör, tampon op-amp ya da kanal değişiminden sonra ilk okumayı atmak.' },
    ],
  },
  'l31-uart': {
    blocks: [
      { h: 'Derinleşme: alıcı toleransının türetilmesi' },
      { p: 'AVR’nin USART alıcısı her biti normal kipte 16 (U2X’te 8) alt örnekle izler. Başlangıç bitinin düşen kenarı yakalandığında sayaç başlar; her bitin ortasındaki üç alt örnekten (normal kipte 8, 9 ve 10.) çoğunluk oyu alınır. Gelen işaret alıcının saatine göre yavaş ya da hızlıysa, örnekleme noktası çerçeve boyunca kayar. Kayma son bitte (bitiş biti) bit sınırına ulaşırsa hata olur. Veri sayfasındaki sınırlar şöyle türetilir (D: veri + eşlik bit sayısı, S: bit başına alt örnek, SF: çoğunluk için ilk örnek, SM: orta örnek):' },
      { formula: 'R_yavaş = (D + 1)·S / (S − 1 + D·S + S_F),   R_hızlı = (D + 2)·S / ((D + 1)·S + S_M)', where: 'R: gelen veri hızının alıcı hızına oranı. Normal kipte S = 16, S_F = 8, S_M = 9; U2X’te S = 8, S_F = 4, S_M = 5.' },
      { steps: ['Yavaş gelen işaret: başlangıç kenarı en kötü durumda bir alt örnek geç yakalanır (S − 1 payı). Bitiş bitinin ilk çoğunluk örneği (S_F), gelen bitiş bitinin başlangıcından önce düşmemelidir: bu, (D + 1) bit uzunluğunun alıcı saatinde S − 1 + D·S + S_F alt örneğe sığması koşuludur.', 'Hızlı gelen işaret: bitiş bitinin orta örneği (S_M), bitiş biti bitip bir sonraki başlangıç biti başlamadan alınmalıdır: (D + 2) gelen bit ≥ (D + 1)·S + S_M alt örnek.', 'İki taraf da hata yapabildiği için bu toplam pay iki uç arasında paylaşılır; veri sayfası her taraf için daha tutucu (yaklaşık yarısı) bir öneri verir.'] },
      { table: { head: ['D (veri + eşlik)', 'normal: en yavaş', 'normal: en hızlı', 'U2X: en yavaş', 'U2X: en hızlı'], rows: UT_ROWS } },
      { caption: 'Alıcının kaldırabileceği toplam hız hatası (kodla). Çerçeve uzadıkça ve U2X kipinde pay daralır. 8N1 için D = 8, 8E1 için D = 9.' },
      { h: 'Derinleşme: fiziksel katman' },
      { list: ['**TTL/CMOS seviye UART:** boşta 1 (yüksek), kısa mesafe (kart içi, birkaç on cm).', '**RS-232:** aynı çerçeve, ama ±3…±15 V ters mantık (1 = negatif gerilim). MAX232 benzeri bir dönüştürücü gerekir; tipik olarak birkaç on metreye kadar, düşük hızlarda.', '**RS-485:** fark (diferansiyel) hat, ortak kip gürültüsüne dayanıklı; uygun sonlandırmayla yüzlerce metre ve çok düğümlü (yarı çift yönlü) çalışma. Gönderici etkinleştirme pini yazılımca, son bitiş biti hattan çıktıktan sonra (TXC bayrağı) bırakılmalıdır.', '**Kırılma (break):** hattın bir çerçeveden uzun süre 0 kalması; alıcı bunu bitiş biti yerine 0 gördüğü için çerçeve hatası (FE) olarak işaretler.', 'Seri hattın gerilim seviyeleri, kablo gecikmesi ve RS-232/RS-485 dönüştürücüleri simülatörde modellenmez; simülatör UART’ı mantık düzeyinde benzetir.'] },
      { example: { title: 'Örnek 4: 8 MHz kartta 57 600 baud', q: `Dahili 8 MHz osilatörle çalışan bir AVR, bir bilgisayarla (tam 57 600 baud) 8N1 haberleşecek. (a) U2X = 0 ve U2X = 1 için UBRR ve gerçek baud hatası nedir? (b) Her iki yön için alıcı toleransıyla karşılaştır; hangi kip seçilmeli? (c) Seçilen kipte osilatör sapmasına ne kadar pay kalır?`, steps: [`(a) U2X = 0: UBRR = round(8·10⁶/(16·57 600) − 1) = ${U8_U0} → baud = 8·10⁶/(16·${U8_U0 + 1}) = ${fmt(U8_B0, 0)}, hata ${pct(U8_E0)}.`, `U2X = 1: UBRR = round(8·10⁶/(8·57 600) − 1) = ${U8_U1} → baud = 8·10⁶/(8·${U8_U1 + 1}) = ${fmt(U8_B1, 0)}, hata ${pct(U8_E1)}.`, `(b) D = 8. AVR → PC (PC normal 16× örnekleme varsayımıyla): U2X = 0’da oran ${fmt(U8_B0 / U8_B, 4)}, alt sınır R_yavaş = ${fmt(U8_RS16, 4)}: pay yalnız ${fmt((U8_B0 / U8_B - U8_RS16) * 100, 2)} puan. U2X = 1’de oran ${fmt(U8_B1 / U8_B, 4)}, üst sınır R_hızlı = ${fmt(U8_RF16, 4)}: pay ${fmt((U8_RF16 - U8_B1 / U8_B) * 100, 2)} puan.`, `PC → AVR: U2X = 1’de AVR’nin alıcısı 8× örnekler; gelen/alıcı oranı ${fmt(U8_B / U8_B1, 4)}, alt sınır R_yavaş(U2X) = ${fmt(U8_RS8, 4)}: pay ${fmt((U8_B / U8_B1 - U8_RS8) * 100, 2)} puan. (U2X = 0’da oran ${fmt(U8_B / U8_B0, 4)}, üst sınır ${fmt(U8_RF16, 4)}: pay ${fmt((U8_RF16 - U8_B / U8_B0) * 100, 2)} puan.)`, `(c) U2X = 1 seçilir; en dar yön ≈ ${fmt(Math.min(U8_RF16 - U8_B1 / U8_B, U8_B / U8_B1 - U8_RS8) * 100, 1)} puan. Dahili RC osilatörün sapması (sıcaklık ve gerilimle yüzdeler mertebesi) bu payı kolayca tüketebilir: kalibrasyon (OSCCAL) ya da kristal gerekir.`], result: `U2X = 0: UBRR ${U8_U0}, ${pct(U8_E0)}; U2X = 1: UBRR ${U8_U1}, ${pct(U8_E1)}. U2X = 1 daha güvenlidir ama osilatöre ancak ≈ %${fmt(Math.min(U8_RF16 - U8_B1 / U8_B, U8_B / U8_B1 - U8_RS8) * 100, 1)} pay kalır.`, verify: [U8_E0, (8e6 / 144 / 57600 - 1) * 100, 1e-9] } },
      { box: 'design', title: 'RS-485 sensör ağı', text: 'Bir serada 12 sıcaklık/nem düğümü, 300 m’lik tek bir bükümlü çift üzerinden bir ana kontrolcüye bağlanacak. **İsterler:** her düğüm saniyede bir 16 baytlık ölçüm göndersin; bozuk paketler fark edilsin. **Kısıtlar:** düğümler dahili osilatörlü ucuz AVR’ler, kristal yok; hat yarı çift yönlü. **İpucu:** ana kontrolcünün sırayla sorduğu (yoklama, polling) bir protokol düşün. Baud seçerken hem hat uzunluğunu hem de 8 MHz’de küçük baud hatası veren değerleri gözet (tablodaki gibi hesapla). Eşlik biti yerine paket sonuna CRC-16 ekle; gönderici etkinleştirme zamanlamasını TXC bayrağıyla yap.' },
      { box: 'read', text: 'Mazidi–Naimi–Naimi, *The AVR Microcontroller and Embedded Systems: Using Assembly and C*: AVR seri port programlama. Horowitz–Hill, *The Art of Electronics*: seri haberleşme, RS-232 ve RS-485 fark hatları. Microchip (Atmel) ATmega328P veri sayfası: USART alıcısının asenkron veri alımı ve hız toleransı.' },
    ],
    recap: 'Alıcı toleransı R_yavaş = (D + 1)S/(S − 1 + DS + S_F), R_hızlı = (D + 2)S/((D + 1)S + S_M) ile hesaplanır; pay iki tarafın saat hatası arasında paylaşılır ve U2X kipinde daralır.',
    check: [
      { q: '8N1 ve normal kipte (S = 16) alıcının kaldırabileceği en büyük yavaşlık yüzde kaçtır? Formülü uygula.', a: `R_yavaş = 9·16/(15 + 128 + 8) = 144/151 ≈ ${fmt(rSlow(8, 16, 8), 4)} → yaklaşık ${pct((rSlow(8, 16, 8) - 1) * 100)}.` },
      { q: 'U2X kipi baud hatasını küçültebildiği hâlde neden her zaman tercih edilmez?', a: 'Bit başına 8 alt örnek kullanır: başlangıç kenarının yakalanma belirsizliği bitin 1/8’i olur ve çoğunluk örnekleri birbirine daha yakındır. Alıcı toleransı daralır, gürültüye dayanıklılık azalır.' },
    ],
  },
};

for (const [id, d] of Object.entries(DEEP)) {
  const th = THEORY[id];
  const i = th.findIndex((b) => b.recap);
  th[i].recap.push(d.recap);
  th.splice(i, 0, ...d.blocks);
  th.find((b) => b.check).check.push(...d.check);
}
