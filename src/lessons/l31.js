// Seviye 31 — Mikroişlemciler ve gömülü sistemler (üniversite)
// G/Ç portları ve bit maskeleme, zamanlayıcı/sayıcılar, kesmeler ve sıçrama, ADC, UART çerçevesi.
// Simülatör AVR yazmaçlarını (DDRx/PORTx, TCCRn, OCRn, ADMUX, UBRR…) modellemez: yazmaç düzeyi konular teoride
// anlatılır; deneyler pin elektriği, deyim süreleri (4 µs/deyim) ve mantık analizörü kaydıyla ölçülür.
import { lab, first, rep, st, byLabel, plot, sketch, sym, ARROW_DEF, serialOf, lastNum, hasCode, noError, high, low } from './kit.js';

const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const F_CPU = 16e6;
/** Etiketli multimetrenin okuması */
const mmOf = (x, label) => rep(x, byLabel(x, label))?.reading?.value ?? 0;

// ---------------------------------------------------------------- mantık analizörü kaydı (kanal D0)

/** Mantık analizörünün son olayları: [t, seviye] (yalnız verilen kanal) */
function laEvents(x, ch = 0, last = 600) {
  const ev = st(x, first(x, 'logic8'))?.ev || [];
  return ev.slice(-last).filter((e) => e[1] === ch).map((e) => [e[0], e[2]]);
}

/** Son n yükselen kenardan ortalama periyot (s); yeterli kenar yoksa null */
export function laPeriod(x, n = 40) {
  const up = laEvents(x).filter((e) => e[1] === 1).slice(-n);
  if (up.length < 10) return null;
  return (up[up.length - 1][0] - up[0][0]) / (up.length - 1);
}

/** Bir bitin süresi (s): çerçeve içindeki ardışık kenar aralıklarının ortancası */
export function laBitTime(x) {
  const e = laEvents(x, 0, 200);
  const d = [];
  for (let i = 1; i < e.length; i++) if (e[i][0] - e[i - 1][0] < 2e-3) d.push(e[i][0] - e[i - 1][0]);
  if (d.length < 8) return null;
  d.sort((a, b) => a - b);
  return d[Math.floor(d.length / 2)];
}

/**
 * UART alıcı modeli: hat boştayken (1) gelen düşen kenarı başlangıç biti sayar, her biti ORTASINDA örnekler
 * (1,5 · T, 2,5 · T …). Dönen: tamamlanmış çerçeveler [{ b, ok }] — ok: başlangıç 0, (varsa) çift eşlik doğru, bitiş 1.
 */
export function uartFrames(x, { baud = 9600, parity = false } = {}) {
  const e = laEvents(x, 0, 400);
  if (e.length < 4) return [];
  const T = 1 / baud;
  const now = Math.max(x.sim.time || 0, e[e.length - 1][0]);
  const level = (t) => {
    let lv = 1;
    for (const q of e) {
      if (q[0] <= t) lv = q[1];
      else break;
    }
    return lv;
  };
  const nBits = parity ? 11 : 10;
  const frames = [];
  let busy = -1;
  for (let i = 1; i < e.length; i++) {
    const [t0, lv] = e[i];
    if (lv !== 0 || t0 < busy) continue;
    if (t0 + (nBits + 0.5) * T > now) break;
    let b = 0;
    let ones = 0;
    for (let k = 0; k < 8; k++) {
      const bit = level(t0 + (1.5 + k) * T);
      b |= bit << k;
      ones += bit;
    }
    let ok = level(t0 + 0.5 * T) === 0 && level(t0 + (nBits - 0.5) * T) === 1;
    if (parity && (ones + level(t0 + 9.5 * T)) % 2 !== 0) ok = false;
    frames.push({ b, ok });
    busy = t0 + (nBits - 0.5) * T;
  }
  return frames;
}

/** Seri çıktıdaki son “PORTB = …” satırlarının ikili değerleri */
function portValues(x, n = 8) {
  const out = [];
  for (const l of serialOf(x).slice(-n)) {
    const m = String(l).match(/PORTB = ([01]+)/);
    if (m) out.push(parseInt(m[1], 2));
  }
  return out;
}

// ---------------------------------------------------------------- sabitler (simülatörde ölçülen değerlerle uyumlu)

// 31.1: pin çıkış direnci 25 Ω, kırmızı LED + 220 Ω → V_pin ≈ 4,68 V; iç pull-up 35 kΩ, R_test = 10 kΩ
const R_OUT = 25;
const V_PIN8 = 4.681;
const I_PIN8 = ((5 - V_PIN8) / R_OUT) * 1000; // mA
const R_PU = 35; // kΩ
const V_PU10 = (5 * 10) / (10 + R_PU);
// 31.2: delayMicroseconds(500) × 2 + 7 deyim × 4 µs
const T_START = 1028; // µs
const OCR_1K = F_CPU / (2 * 8 * 1000) - 1;
const T0_OVF = ((64 * 256) / F_CPU) * 1000; // ms
// 31.3: her basışta 5 düşen kenar, saniyede 5 basış
const EDGES = 5;
const PRESSES = 5;
// 31.4
const LSB = 5 / 1024; // V
const V_DIV = (5 * 4.7) / 14.7;
const CODE_DIV = Math.floor(V_DIV / LSB);
const T_CONV = (13 / (F_CPU / 128)) * 1e6; // µs
const HUM_PP = 0.4 / LSB;
// 31.5
const T_BIT = 1e6 / 9600; // µs
const T_BIT_START = 116; // µs (104 + 3 deyim)
const UBRR = Math.round(F_CPU / (16 * 9600) - 1);

// ---------------------------------------------------------------- konu anlatımı örnekleri (hesaplar)

const bin8 = (v) => (v & 0xff).toString(2).padStart(8, '0').replace(/(....)(....)/, '$1 $2');
const hex2 = (v) => `0x${(v & 0xff).toString(16).toUpperCase().padStart(2, '0')}`;
const pct = (v, d = 2) => `${v >= 0 ? '+' : '−'}%${fmt(Math.abs(v), d)}`;

// 31.1: maske zinciri, LED yükü, pull-up ile sensör
const P_E0 = 0b01100101;
const P_E1 = P_E0 | (1 << 4) | (1 << 1);
const P_E2 = P_E1 & ~(1 << 6) & 0xff;
const P_E3 = P_E2 ^ (1 << 0);
const LED_R = 330; // Ω
const LED_VF = 2.0; // V
const I_E2 = ((5 - LED_VF) / (LED_R + R_OUT)) * 1000; // mA
const V_E2 = 5 - (I_E2 / 1000) * R_OUT;
const R_SENS = 22; // kΩ
const V_SENS = (5 * R_SENS) / (R_SENS + R_PU);
const R_LOW_MAX = (R_PU * 1.5) / 3.5; // kΩ: V ≤ 1,5 V için

// 31.2: Timer2 kare dalga, Timer1 kesme, ön bölücü tablosu, kayma
const ocrSq = (N, f) => F_CPU / (2 * N * f) - 1;
const ocrInt = (N, f) => F_CPU / (N * f) - 1;
const T2_PRE = [1, 8, 32, 64, 128, 256, 1024];
const T1_PRE = [1, 8, 64, 256, 1024];
const SQ_F = 2000; // Hz
const T2_N = T2_PRE.find((N) => ocrSq(N, SQ_F) <= 255);
const T2_OCR = ocrSq(T2_N, SQ_F);
const T2_N8 = ocrSq(8, SQ_F);
const IRQ_F = 100; // Hz
const T1_N = T1_PRE.find((N) => ocrInt(N, IRQ_F) <= 65535);
const T1_OCR = ocrInt(T1_N, IRQ_F);
const T1_OCR_N1 = ocrInt(1, IRQ_F);
const tickTxt = (N) => (N < 16 ? `${fmt(N / 16, N === 1 ? 4 : 1)} µs` : `${N / 16} µs`);
const spanTxt = (s) => (s < 1 ? `${fmt(s * 1000, 3)} ms` : `${fmt(s, 3)} s`);
const T1_ROWS = T1_PRE.map((N) => [String(N), tickTxt(N), spanTxt((65536 * N) / F_CPU), `${fmt(F_CPU / N / 65536, 2)} Hz`]);
const WORK_MS = 3;
const DRIFT_T = 1000 + WORK_MS; // ms
const DRIFT_DAY = (86400 * WORK_MS) / DRIFT_T; // s/gün
const OBO_F = F_CPU / (256 * (62500 + 1)); // OCR1A = 62500 yanlışlıkla
const OBO_DAY = 86400 * (1 / OBO_F - 1); // s/gün
const MICROS_WRAP = 2 ** 32 / 1e6 / 60; // dk
const MILLIS_WRAP = 2 ** 32 / 1000 / 86400; // gün

// 31.3: kodlayıcı yükü, vektör adresi, RC süzgeç tasarımı
const ENC_PPR = 600;
const ENC_RPM = 3000;
const F_ENC = (ENC_PPR * ENC_RPM) / 60; // Hz
const ISR_CYC = { yanit: 4, jmp: 3, sakla: 40, govde: 20, reti: 4 };
const ISR_N = Object.values(ISR_CYC).reduce((a, b) => a + b, 0);
const T_ISR = (ISR_N / F_CPU) * 1e6; // µs
const LOAD_ENC = F_ENC * T_ISR * 1e-6 * 100; // %
const VEC_RX = 19;
const VEC_WORD = 2 * (VEC_RX - 1);
const BOUNCE_MS = 5;
const TAU_MIN = 5 * BOUNCE_MS; // ms
const C_MIN = TAU_MIN / 10; // µF (R = 10 kΩ)
const C_STD = [1, 1.5, 2.2, 3.3, 4.7, 6.8, 10].find((c) => c >= C_MIN);
const TAU_STD = 10 * C_STD; // ms
const T_IL = TAU_STD * Math.log(5 / 1.5); // ms
const DROP_2MS = (1 - Math.exp(-2 / 10)) * 100; // %: τ = 10 ms, 2 ms darbe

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
const LM_V = 0.25; // V (25 °C, 10 mV/°C)
const LM_C5 = Math.floor((LM_V * 1024) / 5);
const LM_C11 = Math.floor((LM_V * 1024) / 1.1);
const LM_RES5 = ((5 / 1024) / 0.01); // °C/LSB
const LM_RES11 = ((1.1 / 1024) / 0.01);
const OS_M = 16;
const OS_BITS = Math.log(OS_M) / Math.log(4);
const OS_LSB = (5 / 2 ** (10 + OS_BITS)) * 1000; // mV
const OS_T = OS_M * T_CONV; // µs
const OS_RATE = 1e6 / OS_T; // Hz
const ADC_ROWS = [2, 4, 8, 16, 32, 64, 128].map((N) => {
  const f = F_CPU / N / 1000;
  return [String(N), f >= 1000 ? `${fmt(f / 1000, 0)} MHz` : `${fmt(f, 0)} kHz`, `${String((13 * N) / 16).replace('.', ',')} µs`, f >= 50 && f <= 200 ? 'tam 10 bit' : 'çözünürlük düşer'];
});
const KOD_MAX = 1023;
const OVF_S16 = (((KOD_MAX * 500 + 32768) % 65536) + 65536) % 65536 - 32768; // 16 bitlik int çarpımı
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
const PKT_T = (PKT_N * 11) / PKT_BAUD * 1000; // ms, 8E1
const PKT_RATE = PKT_BAUD / 11; // bayt/s
const PAR_B = 0x3a;
const PAR_BITS = Array.from({ length: 8 }, (_, i) => (PAR_B >> i) & 1);
const PAR_ONES = PAR_BITS.reduce((a, b) => a + b, 0);
const PAR_EVEN = PAR_ONES % 2;
const LINE_CH = 100;
const BLOCK_MS = ((LINE_CH - 64) * 10 * 1000) / 9600; // tampon 64 bayt

// ---------------------------------------------------------------- başlangıç ve çözüm kodları

const PORT_START = `// 31.1 G/Ç portu ve bit maskeleme
// portb: PORTB yazmacının "gölge" kopyası.  bit0 = D8, bit1 = D9, bit2 = D10, bit3 = D11
uint8_t portb = 0b0001;

void portYaz() {                 // gölge yazmacı pinlere aktar
  for (int i = 0; i < 4; i++) digitalWrite(8 + i, (portb >> i) & 1);
}

void setup() {
  Serial.begin(9600);
  for (int i = 8; i <= 11; i++) pinMode(i, OUTPUT);   // gerçek kartta: DDRB |= 0b00001111;
  pinMode(4, INPUT_PULLUP);                           // DDRD bit4 = 0, PORTD bit4 = 1
  // GÖREV 1: bit 1 ve bit 3'ü KUR ( |= ), bit 0'ı TEMİZLE ( &= ~ ).
  //          portb'ye doğrudan sayı atama; yalnız maske kullan.

  portYaz();
}

void loop() {
  // GÖREV 2: her turda yalnız bit 2'yi ÇEVİR ( ^= ).

  portYaz();
  Serial.print("PORTB = ");
  Serial.print(portb, BIN);
  Serial.print("  PD4 = ");
  Serial.println(digitalRead(4));
  delay(250);
}
`;

const PORT_SOL1 = PORT_START.replace(
  /  \/\/ GÖREV 1:[^\n]*\n[^\n]*\n\n/,
  '  portb |= (1 << 1) | (1 << 3);   // kur: 0b1010 ile VEYA\n  portb &= ~(1 << 0);             // temizle: 0b11111110 ile VE\n',
);
const PORT_SOL2 = PORT_SOL1.replace(/  \/\/ GÖREV 2:[^\n]*\n\n/, '  portb ^= (1 << 2);              // çevir: 0b0100 ile ÖZEL VEYA\n');

const TIMER_START = `// 31.2 Kare dalga: delay ile (hedef 1 kHz)
const int PIN = 8;
unsigned long sayac = 0;
unsigned long t0 = 0;

void setup() {
  Serial.begin(9600);
  pinMode(PIN, OUTPUT);
  t0 = micros();
}

void loop() {
  digitalWrite(PIN, HIGH);
  delayMicroseconds(500);
  digitalWrite(PIN, LOW);
  delayMicroseconds(500);
  sayac++;
  if (sayac == 100) {              // 100 periyodun ortalama süresi
    unsigned long t = micros();
    Serial.print("Periyot (us): ");
    Serial.println((t - t0) / 100.0);
    sayac = 0;
    t0 = micros();
  }
}
`;

const timerSol = (half) => `// 31.2 Kare dalga: micros() ile karşılaştırma eşleşmesi (CTC benzeri)
const int PIN = 8;
const unsigned long YARIM = ${half};   // us — yarım periyot (OCR'nin karşılığı)
unsigned long sonraki = 0;         // bir sonraki eşleşme anı
unsigned long sayac = 0;
unsigned long t0 = 0;
bool seviye = false;

void setup() {
  Serial.begin(9600);
  pinMode(PIN, OUTPUT);
  t0 = micros();
  sonraki = t0 + YARIM;
}

void loop() {
  if ((long)(micros() - sonraki) >= 0) {   // "sayaç = karşılaştırma değeri"
    sonraki += YARIM;                      // şimdiki ana değil, PLANLANAN ana ekle
    seviye = !seviye;
    digitalWrite(PIN, seviye);
    sayac++;
    if (sayac == 200) {                    // 100 periyot
      unsigned long t = micros();
      Serial.print("Periyot (us): ");
      Serial.println((t - t0) / 100.0);
      sayac = 0;
      t0 = t;
    }
  }
}
`;
const TIMER_SOL1 = timerSol(500);
const TIMER_SOL2 = timerSol(2000);

const BOUNCE_GEN = `// Sıçramalı buton emülatörü — BU KODA DOKUNMA
// Saniyede 5 "basış"; her basışta ve bırakışta kontak 2 ms aralıkla sıçrar.
const int CIKIS = 8;
unsigned long sonraki = 0;

void sicra(int son) {
  for (int i = 0; i < 2; i++) {
    digitalWrite(CIKIS, son);
    delay(2);
    digitalWrite(CIKIS, !son);
    delay(2);
  }
  digitalWrite(CIKIS, son);
}

void setup() {
  pinMode(CIKIS, OUTPUT);
  digitalWrite(CIKIS, HIGH);       // buton bırakılmış (pull-up seviyesi)
  pinMode(13, OUTPUT);
}

void loop() {
  if ((long)(millis() - sonraki) >= 0) {
    sonraki += 200;
    digitalWrite(13, HIGH);
    sicra(LOW);                    // basış: 3 düşen kenar
    delay(80);
    sicra(HIGH);                   // bırakış: 2 düşen kenar daha
    digitalWrite(13, LOW);
  }
}
`;

const INT_START = `// 31.3 Kesmeler: sıçrama ve sayım hatası
// pin 3 (INT1): ham buton hattı      pin 2 (INT0): R_f - C_f süzgecinden geçen hat
volatile unsigned int ham = 0;
volatile unsigned int suzgec = 0;
unsigned long t0 = 0;

void hamKesme() {                  // ISR: kısa, beklemesiz
  ham++;
}

void suzgecKesme() {
  suzgec++;
}

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);
  pinMode(3, INPUT);
  attachInterrupt(digitalPinToInterrupt(3), hamKesme, FALLING);
  attachInterrupt(digitalPinToInterrupt(2), suzgecKesme, FALLING);
}

void loop() {
  if (millis() - t0 >= 1000) {     // 1 s'lik sayma kapısı (loop beklemez)
    t0 += 1000;
    noInterrupts();                // 16 bitlik sayaçları bölünmeden oku
    unsigned int h = ham;
    unsigned int s = suzgec;
    ham = 0;
    suzgec = 0;
    interrupts();
    Serial.print("Ham: ");
    Serial.print(h);
    Serial.print("  Suzgec: ");
    Serial.println(s);
  }
}
`;

const INT_SOL = `// 31.3 Yazılımla sıçrama giderme: ISR yalnız zaman damgası alır, karar loop'ta verilir
volatile unsigned int suzgec = 0;
volatile unsigned long sonKenar = 0;
volatile bool degisti = false;
unsigned int ham = 0;              // artık "kararlı basış" sayısı
bool kararli = HIGH;               // hattın sıçraması bitmiş seviyesi
unsigned long t0 = 0;
const unsigned long BEKLE = 10;    // ms — sıçrama süresinden (8 ms) uzun

void hamKesme() {                  // CHANGE: her kenarda
  sonKenar = millis();
  degisti = true;
}

void suzgecKesme() {
  suzgec++;
}

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);
  pinMode(3, INPUT);
  attachInterrupt(digitalPinToInterrupt(3), hamKesme, CHANGE);
  attachInterrupt(digitalPinToInterrupt(2), suzgecKesme, FALLING);
}

void loop() {
  if (degisti && millis() - sonKenar >= BEKLE) {   // son kenardan beri hat sakin
    degisti = false;
    bool seviye = digitalRead(3);
    if (seviye != kararli) {
      kararli = seviye;
      if (seviye == LOW) ham++;                    // yalnız kararlı HIGH -> LOW geçişi
    }
  }
  if (millis() - t0 >= 1000) {
    t0 += 1000;
    noInterrupts();
    unsigned int s = suzgec;
    suzgec = 0;
    interrupts();
    Serial.print("Ham: ");
    Serial.print(ham);
    Serial.print("  Suzgec: ");
    Serial.println(s);
    ham = 0;
  }
}
`;

const ADC_START = `// 31.4 ADC: çözünürlük, niceleme ve ortalama
const float VREF = 5.0;
int enk = 1023;
int enb = 0;
int n = 0;

int oku() {                        // A1: 2,5 V + 50 Hz uğultu
  // GÖREV: 16 örneği tam bir şebeke periyoduna (20 ms) yayıp ortalamasını döndür.
  return analogRead(A1);
}

void setup() {
  Serial.begin(9600);
}

void loop() {
  int kod = analogRead(A0);        // A0: gerilim bölücü
  int s = oku();
  if (s < enk) enk = s;
  if (s > enb) enb = s;
  n++;
  if (n >= 40) {
    Serial.print("Kod: ");
    Serial.print(kod);
    Serial.print("  V: ");
    Serial.print(kod * VREF / 1023.0, 3);
    Serial.print("  Tepe-tepe: ");
    Serial.println(enb - enk);     // A1 okumalarının yayılımı (LSB)
    n = 0;
    enk = 1023;
    enb = 0;
  }
  delay(7);
}
`;

const ADC_SOL = ADC_START.replace(
  /  \/\/ GÖREV:[^\n]*\n  return analogRead\(A1\);/,
  '  long toplam = 0;\n  for (int i = 0; i < 16; i++) {\n    toplam += analogRead(A1);\n    delayMicroseconds(1234);       // 16 × 1,25 ms = 20 ms = 1 / 50 Hz\n  }\n  return (toplam + 8) / 16;        // yuvarlayarak böl',
);

const uartCode = (bitUs) => `// 31.5 Yazılımsal UART verici (bit-banging), 9600 baud, 8N1
const int TX = 8;
const unsigned int BIT_US = ${bitUs};   // bir bitin bekleme süresi (us)

void gonder(byte veri) {
  digitalWrite(TX, LOW);                 // başlangıç biti
  delayMicroseconds(BIT_US);
  for (int i = 0; i < 8; i++) {          // 8 veri biti, LSB önce
    digitalWrite(TX, (veri >> i) & 1);
    delayMicroseconds(BIT_US);
  }
  digitalWrite(TX, HIGH);                // bitiş biti
  delayMicroseconds(BIT_US);
}

void setup() {
  Serial.begin(9600);
  pinMode(TX, OUTPUT);
  digitalWrite(TX, HIGH);                // hat boşta: 1
}

void loop() {
  unsigned long t0 = micros();
  gonder('U');                           // 0x55 = 01010101
  unsigned long t1 = micros();
  Serial.print("Bit (us): ");
  Serial.println((t1 - t0) / 10.0);      // 10 bitlik çerçeve
  delay(20);
}
`;
const UART_START = uartCode(104);
const UART_SOL1 = uartCode(92);

const UART_SOL2 = `// 31.5 Yazılımsal UART verici, 9600 baud, 8E1 (çift eşlik)
const int TX = 8;
const unsigned int BIT_US = 92;

void gonder(byte veri) {
  byte eslik = 0;                        // eşliği zamanlama döngüsünün DIŞINDA hesapla
  for (int i = 0; i < 8; i++) eslik ^= (veri >> i) & 1;
  digitalWrite(TX, LOW);                 // başlangıç biti
  delayMicroseconds(BIT_US);
  for (int i = 0; i < 8; i++) {          // 8 veri biti, LSB önce
    digitalWrite(TX, (veri >> i) & 1);
    delayMicroseconds(BIT_US);
  }
  digitalWrite(TX, eslik);               // çift eşlik: 1'lerin toplamı çift olsun
  delayMicroseconds(BIT_US);
  digitalWrite(TX, HIGH);                // bitiş biti
  delayMicroseconds(BIT_US);
}

void setup() {
  Serial.begin(9600);
  pinMode(TX, OUTPUT);
  digitalWrite(TX, HIGH);
}

void loop() {
  gonder('O');                           // 0x4F: beş tane 1 -> eşlik 1
  gonder('K');                           // 0x4B: dört tane 1 -> eşlik 0
  delay(20);
}
`;

// ---------------------------------------------------------------- şekiller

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

// ---------------------------------------------------------------- dersler

export const L31 = [
  // ------------------------------------------------------------------ 31.1
  {
    id: 'l31-port',
    level: 31,
    title: '31.1 Mikrodenetleyici mimarisi ve G/Ç portları',
    tagline: 'Bir pinin arkasındaki üç yazmaç',
    duration: '40 dk',
    parts: ['Arduino Uno (ATmega328P)', '4 LED + 220 Ω', 'Direnç (R_test)', '2 multimetre'],
    goals: ['Harvard mimarisini ve bellek haritalı G/Ç yazmaçlarını açıklamak', 'Bit maskeleriyle kurma, temizleme, çevirme ve sınama yapmak', 'Pinin çıkış direncini ve iç pull-up direncini ölçerek hesaplamak', 'Pin akım sınırlarını ve giriş eşiklerini (V_IL, V_IH) kullanmak'],
    theory: [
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
      { box: 'warn', text: 'Tek pin için mutlak sınır **40 mA** (önerilen ≤ 20 mA), yonganın toplamı 200 mA’dir. Sınırın üstünde çıkış transistörü ısınır ve V_OH hızla düşer. Motor, röle, LED şeridi gibi yükler pinle değil transistörle sürülür.' },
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
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: PORT_START }, 0, 0);
      for (let i = 0; i < 4; i++) {
        const r = L.add('resistor', { resistance: 220 }, -7 + i * 3, -9, 1);
        const d = L.add('led', { color: 'red' }, -7 + i * 3, -14, 1);
        r.label = `R${i}`;
        d.label = `LED${i}`;
        L.wire(L.T(uno, String(8 + i)), L.T(r, 1), ['red', 'orange', 'green', 'blue'][i]);
        L.wire(L.T(r, 0), L.T(d, 'Anot'), ['red', 'orange', 'green', 'blue'][i]);
        L.wire(L.T(d, 'Katot'), L.T(uno, 'GND'), 'black');
      }
      const m8 = L.add('multimeter', { mode: 'vdc' }, -13, -6);
      m8.label = 'V_pin8';
      L.wire(L.T(m8, 0), L.T(uno, '8'), 'red');
      L.wire(L.T(m8, 1), L.T(uno, 'GND'), 'black');
      const rt = L.add('resistor', { resistance: 10000 }, 9, -9, 1);
      rt.label = 'R_test';
      const m4 = L.add('multimeter', { mode: 'vdc' }, 13, -9);
      m4.label = 'V_pin4';
      L.wire(L.T(uno, '4'), L.T(rt, 1), 'white');
      L.wire(L.T(rt, 0), L.T(uno, 'GND'), 'black');
      L.wire(L.T(m4, 0), L.T(rt, 1), 'white');
      L.wire(L.T(m4, 1), L.T(rt, 0), 'black');
      L.note('PORTB bit0…bit3 = D8…D11 · D4: INPUT_PULLUP + R_test', 0, 9);
      return L.c;
    },
    setupText: 'Dört LED (220 Ω ile) **D8…D11**’e, yani PORTB’nin bit 0…3’üne bağlı. **D4** iç pull-up açık bir giriştir; **R_test = 10 kΩ** onu GND’ye çekiyor. Multimetreler pin 8 ve pin 4 gerilimini gösteriyor. Program başta yalnız bit 0’ı kuruyor.',
    steps: [
      { kind: 'measure', text: 'LED0 yanarken **V_pin8** kaç volt? (Yüksüz çıkış 5,00 V olurdu.)', unit: 'V', answer: (x) => mmOf(x, 'V_pin8'), tol: 0.01, abs: 0.01, why: 'Çıkış transistörünün iç direnci üzerinde gerilim düşer: V_pin = 5 − I·R_çıkış.' },
      { kind: 'calc', text: `R_çıkış = ${R_OUT} Ω olduğuna göre pin 8’in verdiği akım kaç **mA**?`, unit: 'mA', answer: I_PIN8, tol: 0.04, why: `I = (5 − ${fmt(V_PIN8, 3)}) / ${R_OUT} ≈ ${fmt(I_PIN8, 1)} mA: 20 mA’lik önerilen sınırın altında. Dört LED birden yanarsa port ≈ ${fmt(4 * I_PIN8, 0)} mA verir.` },
      { text: '**Görev 1:** `setup()` içinde maske kullanarak bit 1 ve bit 3’ü **kur**, bit 0’ı **temizle**. Seri portta `PORTB = 1010` görünmeli (LED1 ve LED3 yanar).', code: true, hint: '`portb |= (1 << 1) | (1 << 3);` ve `portb &= ~(1 << 0);`', check: (x) => hasCode(x, /\|=/) && hasCode(x, /&=\s*~/) && portValues(x, 2).at(-1) === 0b1010 && high(x, 9) && high(x, 11) && low(x, 8) && low(x, 10) && noError(x), solution: PORT_SOL1, why: 'VEYA yalnız maskedeki 1’leri kurar, tümleyenle VE yalnız maskedeki biti siler; diğer bitlere dokunulmaz.' },
      { text: '**Görev 2:** `loop()` içinde her turda yalnız **bit 2**’yi çevir (`^=`). LED2 yanıp sönerken LED1 ve LED3 yanık kalmalı: seri portta `1010` ve `1110` dönüşümlü görünür.', code: true, hint: '`portb ^= (1 << 2);`', check: (x) => { const v = portValues(x); return hasCode(x, /\^=/) && v.includes(0b1010) && v.includes(0b1110) && v.every((q) => (q & 0b1011) === 0b1010) && noError(x); }, solution: PORT_SOL2, why: 'ÖZEL VEYA ile çevirme tek komutluk oku–değiştir–yaz işlemidir. Gerçek AVR’de `PINB = (1 << 2);` yazmak da aynı biti donanımda çevirir.' },
      { kind: 'measure', text: 'İç pull-up’ı açık **D4** pini 10 kΩ ile GND’ye çekiliyor. **V_pin4** kaç volt?', unit: 'V', answer: (x) => mmOf(x, 'V_pin4'), tol: 0.02, abs: 0.01, why: 'Pull-up ile R_test bir gerilim bölücü oluşturur. Bu gerilim V_IL = 1,5 V’un altında: pin 0 okunur.' },
      { kind: 'calc', text: 'Bu ölçümden iç pull-up direnci kaç **kΩ** çıkar? (R_pu = R_test · (5 − V) / V)', unit: 'kΩ', answer: R_PU, tol: 0.03, why: `10 kΩ · (5 − ${fmt(V_PU10, 2)}) / ${fmt(V_PU10, 2)} ≈ ${R_PU} kΩ. Bu kadar büyük bir direnç yalnız ≈ ${fmt(5000 / R_PU, 0)} µA verir: pull-up yük sürmez, yalnız boştaki girişi tanımlı tutar.` },
      { text: '**R_test**’i, D4 pini kesin **1** okuyacak (V_pin4 ≥ 3 V = V_IH) en küçük standart değere ya da üstüne çıkar. Seri portta `PD4 = 1` görünmeli.', hint: `V ≥ 3 V ⇔ R_test ≥ R_pu · 3 / 2 = ${fmt(R_PU * 1.5, 1)} kΩ → 56 kΩ ya da 100 kΩ.`, check: (x) => mmOf(x, 'V_pin4') >= 3 && String(serialOf(x).at(-1) || '').includes('PD4 = 1'), why: 'Girişe bağlanan sensörün ya da kaçak direncin pull-up’a oranı eşikleri belirler. 1,5 V ile 3 V arasında kalan bir giriş belirsizdir: gürültüyle rastgele 0/1 okunur.' },
    ],
    quiz: [
      { q: '`PORTD = 0b10010110;` iken `PORTD &= ~(1 << 2);` çalıştırılırsa sonuç?', options: ['0b10010010', '0b10010100', '0b00000100', '0b10010110'], answer: 0, explain: '~(1 << 2) = 0b11111011; VE işlemi yalnız bit 2’yi siler.' },
      { q: 'DDRB bit 3 = 0 ve PORTB bit 3 = 1 ise D11 pini hangi durumdadır?', options: ['Çıkış, HIGH', 'Çıkış, LOW', 'Giriş, iç pull-up açık', 'Giriş, yüzen'], answer: 2, explain: 'Giriş yönünde PORT biti pull-up’ı denetler (INPUT_PULLUP).' },
      { q: 'Pin 5 V çıkışta, yük 100 Ω doğrudan GND’ye bağlı (R_çıkış = 25 Ω). Akım ve durum?', options: ['50 mA, güvenli', '40 mA, mutlak sınırda', '20 mA, güvenli', '200 mA, kısa devre'], answer: 1, explain: '5 / (100 + 25) = 40 mA: mutlak sınır; kalıcı kullanımda pin zarar görür.' },
      { q: 'Harvard mimarisinin ayırt edici özelliği?', options: ['Tek bellek, tek yol', 'Program ve veri bellekleri ayrı yollardadır', 'Yalnız 32 bit işlemcilerde bulunur', 'Kesme desteklemez'], answer: 1, explain: 'AVR’de komut Flash’tan okunurken veri SRAM’e aynı anda erişilebilir.' },
    ],
    summary: ['Her port üç yazmaçla yönetilir: DDRx (yön), PORTx (çıkış / pull-up), PINx (okuma).', 'Kur: |= maske · temizle: &= ~maske · çevir: ^= maske · sına: & maske.', `Çıkış ideal değildir: V_pin = V_CC − I·R_çıkış (${R_OUT} Ω); pin başına en çok 40 mA, önerilen 20 mA.`, `İç pull-up ≈ ${R_PU} kΩ; giriş eşikleri 0,3·V_CC ve 0,6·V_CC.`],
  },

  // ------------------------------------------------------------------ 31.2
  {
    id: 'l31-zamanlayici',
    level: 31,
    title: '31.2 Zamanlayıcı / sayıcılar ve kesin periyot',
    tagline: 'f = f_clk / (N · (1 + OCR))',
    duration: '40 dk',
    parts: ['Arduino Uno', 'Mantık analizörü (8 kanal)'],
    goals: ['Ön bölücü, taşma ve karşılaştırma eşleşmesi (CTC) frekanslarını hesaplamak', 'Yazılım gecikmesiyle üretilen periyodun neden kaydığını ölçmek', 'Planlanan ana ekleyerek (sonraki += T) kaymasız zaman tabanı kurmak', 'Frekansı mantık analizörü kaydıyla doğrulamak'],
    theory: [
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
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: TIMER_START }, -3, 0);
      const la = L.add('logic8', { timeDiv: 0.0005 }, 10, -8);
      la.label = 'Analizör';
      L.wire(L.T(uno, '8'), L.T(la, 'D0'), 'yellow');
      L.wire(L.T(uno, 'GND'), L.T(la, 'GND'), 'black');
      L.note('D8 → analizör D0 · 0,5 ms/bölme: 1 kHz’de bölme başına yarım periyot', 0, 9);
      return L.c;
    },
    setupText: 'Program **D8**’de `delayMicroseconds(500)` ile “1 kHz” kare dalga üretiyor ve 100 periyodun ortalama süresini seri porta yazıyor. Mantık analizörünün **D0** kanalı aynı pini kaydediyor (analizörü seçince zamanlama diyagramı açılır).',
    steps: [
      { kind: 'calc', text: 'Timer1 CTC kipinde, N = 8 ön bölücüyle OC1A pininde **1 kHz** kare dalga için OCR1A kaç olmalı?', unit: '', answer: OCR_1K, tol: 0.002, why: `OCR1A = f_clk / (2·N·f) − 1 = 16 000 000 / (2·8·1000) − 1 = ${OCR_1K}.` },
      { kind: 'calc', text: 'Timer0 (8 bit, N = 64) kaç **ms**’de bir taşar?', unit: 'ms', answer: T0_OVF, tol: 0.005, why: `64 · 256 / 16 MHz = ${fmt(T0_OVF, 3)} ms. Gerçek kartta \`millis()\` bu taşmaları sayar; 0,024 ms’lik fazlalık ayrı bir kesir sayacıyla düzeltilir (simülatörde \`millis()\` doğrudan simülasyon saatinden okunur).` },
      { kind: 'measure', text: 'Başlangıç programının ürettiği dalganın gerçek periyodu kaç **µs**? (Seri porttaki “Periyot” ya da analizör kaydı)', unit: 'µs', answer: (x) => (laPeriod(x) ?? 0) * 1e6, tol: 0.005, abs: 2, why: `2 × 500 µs bekleme + döngüdeki 7 deyim × 4 µs = ${T_START} µs. Hedef 1000 µs idi.` },
      { kind: 'calc', text: 'Periyot hatası yüzde kaç? (Bu hata bir saatte kaç saniye eder, düşün.)', unit: '%', answer: (T_START - 1000) / 10, tol: 0.06, why: `(${T_START} − 1000) / 1000 = %${fmt((T_START - 1000) / 10, 1)}: saatte ≈ ${fmt(3600 * (T_START - 1000) / 1000, 0)} s geri kalır. Kuvars kristalin hatası ise ≈ %0,005’tir (Uno R3’te MCU saatini veren seramik rezonatörde ≈ %0,1–0,5).` },
      { text: '**Görev 1:** `delay…` kullanmadan, `micros()` ile karşılaştırma eşleşmesi kur: ortalama periyot **1000 µs ± 2 µs** olsun.', code: true, hint: 'Yarım periyot 500 µs. Eşleşince `sonraki += 500;` yaz — `sonraki = micros();` yazarsan döngü süresi yine birikir (≈ 1016 µs).', check: (x) => { const T = laPeriod(x); return T != null && Math.abs(T * 1e6 - 1000) <= 2 && !hasCode(x, /\bdelay(Microseconds)?\s*\(/) && noError(x); }, solution: TIMER_SOL1, why: 'Her kenar planlanan ana göre üretildi: tek tek kenarlar birkaç µs seğirir ama hata birikmez. Donanım CTC’sinde seğirme de yoktur.' },
      { kind: 'predict', text: 'Aynı programda `sonraki += YARIM;` yerine `sonraki = micros() + YARIM;` yazılsaydı?', options: ['Fark etmez, ikisi de kesin', 'Periyot her turda döngü gecikmesi kadar uzar: kayma geri gelir', 'Dalga tamamen durur'], answer: 1, why: 'Eşleşmenin fark edildiği an ile planlanan an arasındaki gecikme her seferinde eklenir. Simülatörde sonuç ≈ 1016 µs olur.' },
      { text: '**Görev 2:** Timer1’de N = 64, OCR1A = 499 çevirme frekansı f = f_clk / (2·N·(1 + OCR)) verir. Programını **bu frekansa** ayarla (± %0,2).', code: true, hint: '16 MHz / (2·64·500) = 250 Hz → periyot 4000 µs, yarım periyot 2000 µs.', check: (x) => { const T = laPeriod(x); return T != null && Math.abs(1 / T - 250) <= 0.5 && !hasCode(x, /\bdelay(Microseconds)?\s*\(/) && noError(x); }, solution: TIMER_SOL2, why: 'Karşılaştırma değeri (yarım periyot) frekansı doğrudan belirler; ön bölücü büyüdükçe çözünürlük kabalaşır ama erişilebilen en uzun periyot artar.' },
    ],
    quiz: [
      { q: '16 MHz, Timer1, N = 256. 0,5 saniyede bir kesme için OCR1A?', options: ['31249', '62499', '15624', '65535'], answer: 0, explain: '16 MHz / 256 = 62 500 Hz; 0,5 s = 31 250 sayım → OCR = 31 249.' },
      { q: '16 bitlik Timer1, N = 1024 ile en uzun taşma periyodu yaklaşık?', options: ['16,4 ms', '262 ms', '4,19 s', '67 s'], answer: 2, explain: '65536 · 1024 / 16 MHz ≈ 4,19 s.' },
      { q: 'CTC kipinde frekansı ne belirler?', options: ['Yalnız ön bölücü', 'Ön bölücü ve OCR yazmacı', 'loop() süresi', 'Baud hızı'], answer: 1, explain: 'f = f_clk / (N·(1 + OCR)).' },
      { q: '`onceki = micros();` kalıbıyla kurulan yazılım zamanlayıcısının kusuru?', options: ['Seğirme (jitter) yapar ama kaymaz', 'Hata birikir: ortalama periyot uzar', 'micros() taşınca kilitlenir', 'Kusuru yoktur'], answer: 1, explain: 'Her periyoda algılama gecikmesi eklenir; planlanan ana eklemek gerekir.' },
    ],
    summary: ['Zamanlayıcı = ön bölücü + sayaç; f_taşma = f_clk/(N·2ⁿ), f_eşleşme = f_clk/(N·(1 + OCR)).', 'millis() Timer0 taşmasına dayanır: 1,024 ms; micros() çözünürlüğü 4 µs.', 'Gecikme döngüsünde deyim süreleri birikir: periyot kayar.', 'Planlanan ana ekleme (sonraki += T) kaymayı sıfırlar; geriye yalnız seğirme kalır.'],
  },

  // ------------------------------------------------------------------ 31.3
  {
    id: 'l31-kesme',
    level: 31,
    title: '31.3 Kesmeler, ISR kuralları ve buton sıçraması',
    tagline: 'Bir basış kaç kesme eder?',
    duration: '45 dk',
    parts: ['Arduino Uno (ölçen kart)', 'İkinci Uno (sıçramalı buton emülatörü)', 'R_f = 10 kΩ', 'C_f kondansatör'],
    goals: ['Kesme vektörü, bayrak ve yanıt süresi kavramlarını açıklamak', 'ISR ile ana program arasındaki paylaşılan veriyi (volatile, atomik erişim) doğru kullanmak', 'Kontak sıçramasının yol açtığı sayım hatasını ölçmek', 'Sıçramayı RC süzgeçle ve yazılımla gidermek'],
    theory: [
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
      { p: '**Donanım çözümü:** hatta R–C alçak geçiren süzgeç (τ = R·C, sıçrama süresinden birkaç kat büyük) ve ideal olarak Schmitt tetikli giriş. **Yazılım çözümü:** her kenarda yalnız zaman damgası alınır; hat belirli bir süre (10–50 ms) sakin kaldıktan sonra seviyesi okunur ve *kararlı* seviye değiştiyse olay sayılır. Yalnız “son kesmeden beri 20 ms geçti mi” diye bakan basit kilit, bırakıştaki sıçramayı yeni basış sanar.' },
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
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: INT_START }, 4, 0);
      const gen = L.add('uno', { code: BOUNCE_GEN }, -16, 0);
      uno.label = 'UNO (ölçen)';
      gen.label = 'Buton emülatörü';
      const r = L.add('resistor', { resistance: 10000 }, -5, -9);
      const c = L.add('capacitor', { capacitance: 0.001, kind: 'film' }, 0, -12, 1);
      r.label = 'R_f';
      c.label = 'C_f';
      L.wire(L.T(gen, '8'), L.T(uno, '3'), 'yellow');
      L.wire(L.T(gen, '8'), L.T(r, 0), 'yellow');
      L.wire(L.T(r, 1), L.T(uno, '2'), 'green');
      L.wire(L.T(r, 1), L.T(c, 1), 'green');
      L.wire(L.T(c, 0), L.T(uno, 'GND'), 'black');
      L.wire(L.T(gen, 'GND'), L.T(uno, 'GND'), 'black');
      L.note('Emülatör D8 → D3 (ham) · D8 → R_f → D2 (süzgeçli), C_f → GND', -4, 9);
      return L.c;
    },
    setupText: 'Soldaki Uno sıçramalı bir butonu taklit ediyor: **saniyede 5 basış**. Hattı sağdaki Uno’nun **D3** (INT1) pinine doğrudan, **D2** (INT0) pinine ise **R_f = 10 kΩ / C_f = 1 nF** üzerinden gidiyor. Program her iki pinde düşen kenarları sayıp saniyede bir yazdırıyor.',
    steps: [
      { kind: 'calc', text: 'Bir ISR 20 µs sürüyor ve 10 kHz’lik bir işaretin her yükselen kenarında çağrılıyor. İşlemci zamanının yüzde kaçı ISR’de geçer?', unit: '%', answer: 20, tol: 0.02, why: 'Yük = f · t_ISR = 10 000 · 20 µs = 0,2 → %20. ISR 100 µs sürseydi ana programa hiç zaman kalmazdı.' },
      { kind: 'measure', text: 'Seri porttaki **Ham** değeri: 1 saniyede D3’te kaç kesme sayılıyor?', unit: '', answer: (x) => lastNum(x, /Ham:\s*(\d+)/) ?? 0, tol: 0.05, abs: 1, why: 'Gerçekte yalnız 5 basış var; fazlası sıçramadan gelen düşen kenarlar.' },
      { kind: 'calc', text: 'Saniyede 5 basış olduğuna göre her basış kaç kesme üretiyor?', unit: '', answer: EDGES, tol: 0.05, why: `${EDGES * PRESSES} / ${PRESSES} = ${EDGES}: basışta 3, bırakışta 2 düşen kenar. Sayım hatası %${(EDGES - 1) * 100}.` },
      { kind: 'calc', text: 'R_f = 10 kΩ ile τ = **10 ms** elde etmek için C_f kaç **µF** olmalı?', unit: 'µF', answer: 1, tol: 0.02, why: 'C = τ / R = 10 ms / 10 kΩ = 1 µF. Sıçrama darbeleri 2 ms: τ bunun 5 katı.' },
      { text: '**Donanımla gider:** C_f’yi hesapladığın değere getir. Seri portta **Suzgec** değeri 5 (± 1) olmalı.', hint: 'C_f’yi seç → 1 µF. 100 nF yetmez (τ = 1 ms); 10 µF ise basışın kendisini de yutar (τ = 100 ms).', check: (x) => { const c = byLabel(x, 'C_f')?.props.capacitance ?? 0; const n = lastNum(x, /Suzgec:\s*(\d+)/); return c >= 0.2 && n != null && Math.abs(n - PRESSES) <= 1; }, why: 'Süzgeç, 2 ms’lik sıçramalarda gerilimin eşikleri (1,5 V / 3 V) geçmesine izin vermez; giriş eşiklerindeki histerezis de yardımcı olur. Bedeli: kenar ≈ τ kadar gecikir.' },
      { text: '**Yazılımla gider:** D3’teki ham hat için programı düzelt; **Ham** değeri de 5 (± 1) olsun.', code: true, hint: 'Kesmeyi `CHANGE` yap; ISR yalnız `sonKenar = millis();` yazıp bayrak kursun. `loop()` son kenardan 10 ms sonra `digitalRead(3)` ile kararlı seviyeyi okusun ve yalnız HIGH → LOW geçişini saysın.', check: (x) => { const n = lastNum(x, /Ham:\s*(\d+)/); return n != null && Math.abs(n - PRESSES) <= 1 && noError(x); }, solution: INT_SOL, why: 'ISR kısa kaldı (zaman damgası + bayrak); karar hat sakinleştikten sonra ana programda verildi. Bırakıştaki sıçrama kararlı seviyeyi HIGH yaptığı için sayılmadı.' },
      { kind: 'predict', text: '`volatile unsigned int sayac;` ana programda `noInterrupts()` olmadan okunuyor. Sayaç 0x00FF iken okuma sırasında kesme gelip onu 0x0100 yaparsa hangi değer okunabilir?', options: ['Yalnız 0x00FF ya da 0x0100', '0x0000 ya da 0x01FF gibi hiç var olmamış bir değer', 'Program çöker'], answer: 1, why: '8 bit işlemci iki baytı ayrı komutlarla okur: alt bayt eski (0xFF), üst bayt yeni (0x01) alınırsa 0x01FF okunur. Çok baytlı paylaşılan veriye erişim atomik yapılmalıdır.' },
    ],
    quiz: [
      { q: 'INT0 ve TIMER1 COMPA kesmeleri aynı anda beklerse hangisi önce çalışır?', options: ['TIMER1 COMPA', 'INT0 (vektör numarası küçük)', 'Rastgele', 'İkisi birlikte'], answer: 1, explain: 'AVR’de öncelik vektör sırasıyla sabittir: küçük numara önce.' },
      { q: 'ISR ile paylaşılan değişken neden `volatile` tanımlanır?', options: ['Daha hızlı olsun diye', 'Derleyici değeri yazmaçta tutup bellekteki değişimi atlamasın diye', 'EEPROM’a yazılsın diye', 'Kesmeleri kapatmak için'], answer: 1, explain: 'volatile her erişimde bellekten okumayı/yazmayı zorunlu kılar.' },
      { q: 'Sıçrama darbeleri 3 ms sürüyor. R = 10 kΩ ile hangi C uygun bir RC süzgeç verir?', options: ['1 nF (τ = 10 µs)', '10 nF (τ = 0,1 ms)', '1 µF (τ = 10 ms)', '1000 µF (τ = 10 s)'], answer: 2, explain: 'τ sıçramadan birkaç kat büyük, basış süresinden çok küçük olmalı.' },
      { q: 'ISR içinde aşağıdakilerden hangisi doğru bir uygulamadır?', options: ['delay(50) ile sıçramayı beklemek', 'Uzun Serial.print çıktıları', 'Bayrak kurup hemen dönmek', 'Sonsuz döngüde pin yoklamak'], answer: 2, explain: 'ISR kısa olmalı; iş ana programa bırakılır.' },
    ],
    summary: ['Kesme: bayrak + izin → vektör tablosu → ISR → RETI; öncelik vektör numarasıyla sabittir.', 'ISR kısa olmalı; paylaşılan değişken volatile, çok baytlı erişim atomik olmalı.', 'Sıçrama bir basışı birden çok kesmeye çevirir (burada 5 kat).', 'Çözüm: RC süzgeç (τ ≈ 5 × sıçrama) ya da “hat sakinleşince kararlı seviyeyi oku” algoritması.'],
  },

  // ------------------------------------------------------------------ 31.4
  {
    id: 'l31-adc',
    level: 31,
    title: '31.4 ADC: örnekle-tut, ardışıl yaklaşım ve niceleme',
    tagline: 'LSB = V_ref / 2ᴺ',
    duration: '40 dk',
    parts: ['Arduino Uno', 'Gerilim bölücü (10 kΩ + 4,7 kΩ)', 'Sinyal jeneratörü (2,5 V + 50 Hz uğultu)', 'Multimetre'],
    goals: ['Ardışıl yaklaşımlı (SAR) çeviricinin adımlarını izlemek', 'LSB, niceleme hatası ve çevrim süresini hesaplamak', 'Beklenen ADC kodunu hesaplayıp ölçümle doğrulamak', 'Periyodik girişimi tam periyot üzerinden ortalamayla bastırmak'],
    theory: [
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
      { formula: 'LSB = V_ref / 2ᴺ          N_kod = ⌊ V_giriş · 2ᴺ / V_ref ⌋          niceleme hatası ≤ ± ½ LSB', where: `10 bit, V_ref = 5 V → LSB = ${fmt(LSB * 1000, 2)} mV. İdeal işaret/gürültü oranı ≈ 6,02·N + 1,76 dB = 62 dB.` },
      { p: '**± ½ LSB nereden gelir?** Taban (⌊ ⌋) alındığı için k kodu [k·LSB, (k + 1)·LSB) aralığındaki bütün gerilimleri temsil eder. Kodu aralığın ortası (k + ½)·LSB olarak yorumlarsan en büyük hata yarım LSB’dir. Hata bu aralıkta düzgün dağılırsa etkin değeri LSB / √12 olur; tam ölçekli bir sinüsün etkin değeriyle oranlandığında 6,02·N + 1,76 dB formülü çıkar.' },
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
      { box: 'note', text: 'Simülatör notları: (1) Model kodu `round(V · 1023 / 5)` ile üretir; gerçek yongadaki ⌊V · 1024 / 5⌋ ile fark en çok 1 LSB’dir. (2) Çevrim süresi, örnekleme kondansatörü ve `analogReference()` **modellenmez**; rastgele gürültü de yoktur. Bu yüzden deneyde girişim olarak bilerek eklenmiş 50 Hz’lik sinüs kullanılır.' },
      { box: 'note', title: 'Simülatörde ayrıca', text: '`analogRead()` simülatörde tek bir deyim kadar, yani 4 µs sürer (gerçek kartta ≈ 104 µs). `analogReference()` ve INTERNAL / DEFAULT sabitleri tanımlı değildir; 1,1 V referanslı ölçüm yalnız gerçek kartta denenebilir. A0…A5 ya da 0…5 numaralarıyla okuma desteklenir.' },
      { recap: ['SAR ADC ikili arama yapar: N bit için N karşılaştırma; örnekle-tut girişi çevrim boyunca dondurur.', 'LSB = V_ref / 2ᴺ; kod = ⌊V·2ᴺ / V_ref⌋; niceleme hatası ± ½ LSB.', 't_çevrim = 13 / f_ADC; 16 MHz ve ön bölücü 128 ile ≈ 104 µs.', 'Kod V / V_ref oranıdır: düşük referans küçük işarette çözünürlüğü artırır, ölçüm aralığını daraltır.', 'Rastgele gürültü √M ile azalır (4ⁿ örnek → n bit); periyodik girişim tam periyot ortalamasıyla sıfırlanır.'] },
      {
        check: [
          { q: '8 bitlik bir ADC (V_ref = 5 V) kaç karşılaştırma yapar, LSB kaç mV’dir?', a: `8 karşılaştırma; LSB = 5 / 256 = ${fmt((5 / 256) * 1000, 2)} mV.` },
          { q: 'ADC ön bölücüsünü 16 yaparsan çevrim kaç µs sürer, sakıncası nedir?', a: 'f_ADC = 1 MHz, t = 13 µs. ADC saati 200 kHz’i çok aştığı için çözünürlük 10 bitin altına düşer.' },
          { q: 'Rastgele gürültüyü 4 kat azaltmak için kaç örnek ortalanmalı?', a: '√M = 4 ⇒ M = 16 örnek.' },
          { q: 'Bir gerilim bölücüyü ölçen kod, USB gerilimi 5,0 V’tan 4,8 V’a düşünce değişir mi?', a: 'Bölücü de aynı beslemeden geliyorsa değişmez: hem giriş hem V_ref aynı oranda düşer (oranlı ölçüm). Bölücü ayrı, kararlı bir kaynaktan besleniyorsa kod ≈ %4 artar.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: ADC_START }, 0, 0);
      const r1 = L.add('resistor', { resistance: 10000 }, -11, 8);
      const r2 = L.add('resistor', { resistance: 4700 }, -6, 11, 1);
      const m = L.add('multimeter', { mode: 'vdc' }, -11, 13);
      const g = L.add('funcgen', { waveform: 'sine', freq: 50, amplitude: 0.2, offset: 2.5 }, 13, 9, 1);
      r1.label = 'R1';
      r2.label = 'R2';
      m.label = 'V_A0';
      g.label = 'Sensör + uğultu';
      L.wire(L.T(uno, '5V'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(r2, 0), 'green');
      L.wire(L.T(r2, 1), L.T(uno, 'GND'), 'black');
      L.wire(L.T(r1, 1), L.T(uno, 'A0'), 'green');
      L.wire(L.T(m, 0), L.T(r2, 0), 'green');
      L.wire(L.T(m, 1), L.T(r2, 1), 'black');
      L.wire(L.T(g, 'Çıkış'), L.T(uno, 'A1'), 'blue');
      L.wire(L.T(g, 'GND'), L.T(uno, 'GND'), 'black');
      L.note('A0: 5 V · R2/(R1 + R2) · A1: 2,5 V DC + 0,2 V tepe 50 Hz', 0, -8);
      return L.c;
    },
    setupText: '**A0**’da 10 kΩ / 4,7 kΩ gerilim bölücü (multimetre aynı noktayı ölçüyor). **A1**’de 2,5 V’luk bir “sensör” gerilimine binmiş **0,2 V tepe, 50 Hz** uğultu var. Program A0 kodunu ve A1 okumalarının tepe-tepe yayılımını (LSB) yazdırıyor.',
    steps: [
      { kind: 'calc', text: '10 bit, V_ref = 5 V için 1 LSB kaç **mV**?', unit: 'mV', answer: LSB * 1000, tol: 0.01, why: `5 V / 1024 = ${fmt(LSB * 1000, 2)} mV: ADC bundan küçük değişimleri ayırt edemez.` },
      { kind: 'calc', text: 'Bölücü çıkışı V = 5 · 4,7 / 14,7 V. Beklenen ADC kodu kaç?', unit: '', answer: CODE_DIV, tol: 0.004, why: `V = ${fmt(V_DIV, 4)} V → ${fmt(V_DIV, 4)} / ${fmt(LSB * 1000, 3)} mV = ${fmt(V_DIV / LSB, 1)} → ${CODE_DIV}.` },
      { kind: 'measure', text: 'Seri porttaki **Kod** değeri kaç?', unit: '', answer: (x) => lastNum(x, /Kod:\s*(\d+)/) ?? 0, tol: 0.003, abs: 1, why: `Kod × LSB = ${fmt(CODE_DIV * LSB, 3)} V; multimetre ${fmt(V_DIV, 3)} V gösterir: fark niceleme hatasıdır (< 1 LSB).` },
      { kind: 'calc', text: 'ADC ön bölücüsü 128 iken bir çevrim (13 ADC saat çevrimi) kaç **µs** sürer?', unit: 'µs', answer: T_CONV, tol: 0.02, why: `f_ADC = 16 MHz / 128 = 125 kHz → 13 × 8 µs = ${fmt(T_CONV, 0)} µs. Gerçek kartta \`analogRead()\` bu süre boyunca programı bekletir; simülatörde ise tek deyim (≈ 4 µs) sürer.` },
      { kind: 'measure', text: 'A1’deki uğultu yüzünden tek örneklerin **Tepe-tepe** yayılımı kaç LSB?', unit: 'LSB', answer: (x) => lastNum(x, /Tepe-tepe:\s*(\d+)/) ?? 0, tol: 0.04, abs: 2, why: `0,4 V tepe-tepe / ${fmt(LSB * 1000, 2)} mV ≈ ${fmt(HUM_PP, 0)} LSB: 10 bitlik çeviricinin alt 6 biti anlamsızlaşmış.` },
      { text: '**Görev:** `oku()` fonksiyonunda 16 örneği tam bir şebeke periyoduna (**20 ms**) yayarak ortala. **Tepe-tepe ≤ 3 LSB** olmalı.', code: true, hint: 'Örnekler arasında `delayMicroseconds(1234)` (16 × 1,25 ms = 20 ms). Örnekleri art arda (beklemeden) alırsan hepsi sinüsün aynı noktasına düşer: yayılım değişmez.', check: (x) => { const g = first(x, 'funcgen'); const n = lastNum(x, /Tepe-tepe:\s*(\d+)/); return n != null && n <= 3 && g?.props.amplitude >= 0.2 && g?.props.freq === 50 && noError(x); }, solution: ADC_SOL, why: 'Tam periyot üzerinde sinüsün ortalaması sıfırdır: geriye DC bileşen (2,5 V → kod ≈ 512) kalır. Yarım periyoda (10 ms) yayılsaydı yayılım yalnızca ≈ %35 azalırdı.' },
      { text: 'Yalnız **R2**’yi değiştirerek A0 kodunu ölçeğin ortasına (**512 ± 3**) getir.', hint: 'Kod 512 ⇔ V = 2,5 V ⇔ R2 = R1 = 10 kΩ.', check: (x) => { const n = lastNum(x, /Kod:\s*(\d+)/); return n != null && Math.abs(n - 512) <= 3 && byLabel(x, 'R1')?.props.resistance === 10000; }, why: 'Kod, girişin referansa **oranını** verir (oranlı ölçüm): bölücü de aynı 5 V’tan beslendiği için besleme gerilimi değişse bile kod değişmez.' },
    ],
    quiz: [
      { q: '12 bit, V_ref = 3,3 V bir ADC’de 1 LSB?', options: ['3,22 mV', '0,806 mV', '0,275 mV', '12 mV'], answer: 1, explain: '3,3 V / 4096 ≈ 0,806 mV.' },
      { q: '10 bitlik SAR çevirici bir çevrimde kaç karşılaştırma yapar?', options: ['1', '10', '1023', '1024'], answer: 1, explain: 'İkili arama: her bit için bir karşılaştırma.' },
      { q: '`analogReference(INTERNAL)` (1,1 V) seçilince 0,55 V’luk giriş hangi kodu verir?', options: ['≈ 112', '≈ 512', '≈ 1023', '≈ 55'], answer: 1, explain: '0,55 / 1,1 · 1024 = 512: kod, girişin referansa oranıdır.' },
      { q: '50 Hz uğultuyu ortalamayla en iyi bastıran pencere?', options: ['1 ms', '5 ms', '10 ms', '20 ms (ya da katları)'], answer: 3, explain: 'Sinüsün tam periyot ortalaması sıfırdır.' },
    ],
    summary: ['SAR ADC: örnekle-tut + 10 adımlı ikili arama; çevrim 13 ADC saat çevrimi (≈ 104 µs).', 'LSB = V_ref / 2ᴺ = 4,88 mV; niceleme hatası ± ½ LSB.', 'Kod, V_giriş / V_ref oranıdır: referans ne kadar kararlıysa ölçüm o kadar doğrudur.', 'Periyodik girişim, tam periyoda yayılmış ortalamayla sıfırlanır; rastgele gürültü √M ile azalır.'],
  },

  // ------------------------------------------------------------------ 31.5
  {
    id: 'l31-uart',
    level: 31,
    title: '31.5 UART çerçevesi ve baud zamanlaması',
    tagline: 'Başlangıç biti, 8 veri, bitiş biti',
    duration: '45 dk',
    parts: ['Arduino Uno', 'Mantık analizörü (8 kanal)'],
    goals: ['Asenkron seri çerçevenin (başlangıç, veri, eşlik, bitiş) yapısını çizmek', 'Bit süresini ve UBRR bölücü değerini hesaplamak', 'Gerçek bit süresini ölçüp baud hatasını ve alıcı toleransını değerlendirmek', 'Çift eşlik bitini bit işlemleriyle üretmek'],
    theory: [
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
      { formula: '|hata| · 9,5 < 0,5   →   toplam hata < %5,3', where: 'Bu pay verici ve alıcı arasında paylaşılır ve kenar yükselme süreleri de yer: pratikte her iki tarafta ± %2 hedeflenir.' },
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
      { recap: ['Çerçeve: boşta 1, başlangıç 0, veri LSB önce, isteğe bağlı eşlik, bitiş 1; 8N1’de 10 bit/karakter.', 'baud = f_clk / (16·(UBRR + 1)); U2X ile 8·(UBRR + 1). UBRR yuvarlandığı için hız hatası oluşur.', 'Alıcı başlangıç kenarında eşlenir ve her biti ortasından okur; hata çerçeve boyunca birikir, toplam < %5 olmalı.', 'Çift eşlik = veri bitlerinin XOR’u; tek bitlik hatayı yakalar, çift sayıda hatayı kaçırır.', 'Simülatörde Serial anında yazar; gerçek kartta her karakter 10 bit süresi alır.'] },
      {
        check: [
          { q: '38 400 baud, 8N1 ile 1 kB (1024 bayt) kaç ms’de gönderilir?', a: `1024 · 10 / 38 400 s ≈ ${fmt((1024 * 10 * 1000) / 38400, 1)} ms.` },
          { q: 'Hat sürekli 0 seviyesinde kalırsa alıcı ne görür?', a: 'Her çerçevede bitiş biti 0 okunur: çerçeve hatası. Bu duruma “break” denir; bazı protokoller bilerek kullanır.' },
          { q: '8 MHz saatle 9600 baud için UBRR kaç, hata yüzde kaç?', a: `8 000 000 / (16 · 9600) − 1 = ${fmt(8e6 / (16 * 9600) - 1, 2)} → ${Math.round(8e6 / (16 * 9600) - 1)}; gerçek hız ${fmt(8e6 / (16 * (Math.round(8e6 / (16 * 9600) - 1) + 1)), 0)} baud, hata ${pct(((8e6 / (16 * (Math.round(8e6 / (16 * 9600) - 1) + 1)) - 9600) / 9600) * 100)}.` },
          { q: 'Çift eşlikli bir çerçevede iki veri biti birden bozulursa alıcı fark eder mi?', a: 'Hayır. 1’lerin sayısı iki değiştiği için tek/çift durumu korunur. Bu yüzden önemli verilerde CRC gibi daha güçlü denetimler kullanılır.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: UART_START }, -3, 0);
      const la = L.add('logic8', { timeDiv: 0.0001 }, 10, -8);
      la.label = 'Analizör';
      L.wire(L.T(uno, '8'), L.T(la, 'D0'), 'yellow');
      L.wire(L.T(uno, 'GND'), L.T(la, 'GND'), 'black');
      L.note('D8 (TX) → analizör D0 · 0,1 ms/bölme ≈ bölme başına 1 bit', 0, 9);
      return L.c;
    },
    setupText: 'Program **D8** pininden 20 ms’de bir **‘U’ (0x55)** karakterini 9600 baud, 8N1 olarak göndermeye çalışıyor ve ölçtüğü bit süresini seri porta yazıyor. Mantık analizörü (0,1 ms/bölme) hattı kaydediyor: 0x55’te her bit bir kenardır.',
    steps: [
      { kind: 'calc', text: '9600 baud’da bir bitin süresi kaç **µs**?', unit: 'µs', answer: T_BIT, tol: 0.01, why: `1 / 9600 s = ${fmt(T_BIT, 2)} µs. 10 bitlik çerçeve ≈ 1,04 ms sürer.` },
      { kind: 'calc', text: '16 MHz saatle 9600 baud için UBRR yazmacına hangi tam sayı yazılır?', unit: '', answer: UBRR, tol: 0.004, why: `16 000 000 / (16 · 9600) − 1 = 103,17 → ${UBRR}. Yuvarlama yüzünden gerçek hız 9615 baud olur: hata yalnız %0,16.` },
      { kind: 'measure', text: 'Başlangıç programının ürettiği **gerçek bit süresi** kaç µs? (Seri porttaki “Bit” değeri ya da analizör)', unit: 'µs', answer: (x) => (laBitTime(x) ?? 0) * 1e6, tol: 0.02, abs: 1, why: `104 µs bekleme + bit başına 3 deyim × 4 µs = ${T_BIT_START} µs: döngünün kendi süresi hesaba katılmamış.` },
      { kind: 'calc', text: 'Bu bit süresiyle baud hatası yüzde kaç?', unit: '%', answer: ((T_BIT_START - T_BIT) / T_BIT) * 100, tol: 0.06, why: `(${T_BIT_START} − ${fmt(T_BIT, 2)}) / ${fmt(T_BIT, 2)} ≈ %${fmt(((T_BIT_START - T_BIT) / T_BIT) * 100, 1)}. 9,5 bit sonra kayma ≈ ${fmt((9.5 * (T_BIT_START - T_BIT)) / T_BIT, 2)} bit: alıcı bir bit geriden okur ve 0x55 yerine başka bir bayt görür.` },
      { kind: 'calc', text: 'Alıcı son örneği başlangıç kenarından 9,5 bit sonra alıyor ve kayma 0,5 biti geçmemeli. İzin verilen en büyük toplam hız hatası yüzde kaç?', unit: '%', answer: (0.5 / 9.5) * 100, tol: 0.03, why: '0,5 / 9,5 ≈ %5,3. Başlangıç programı bu sınırın iki katından fazla sapıyor.' },
      { text: '**Görev 1:** `BIT_US` değerini döngü süresini düşerek ayarla: bit süresi **104,2 µs ± %2** olsun ve alıcı **0x55 (‘U’)** okusun.', code: true, hint: `Bekleme = ${fmt(T_BIT, 0)} − 12 = 92 µs.`, check: (x) => { const T = laBitTime(x); const f = uartFrames(x).slice(-3); return T != null && Math.abs(T * 1e6 - T_BIT) / T_BIT <= 0.02 && f.length === 3 && f.every((q) => q.ok && q.b === 0x55) && noError(x); }, solution: UART_SOL1, why: 'Yazılımsal UART kütüphaneleri de gecikme sabitlerini komut sürelerine göre ayarlar. Donanım UART’ında bit süresi zamanlayıcıdan gelir: programın yükünden etkilenmez.' },
      { text: '**Görev 2:** Çerçeveyi **8E1** yap (8 veri + **çift eşlik** + 1 bitiş) ve art arda **‘O’** ile **‘K’** gönder. Alıcı iki karakteri de eşlik hatası olmadan okumalı.', code: true, hint: 'Eşliği gönderimden **önce** hesapla: `for (…) eslik ^= (veri >> i) & 1;` — hesabı veri döngüsünün içine koyarsan bit süresi 8 µs uzar ve zamanlama yeniden bozulur. ‘O’ = 0x4F (beş 1 → eşlik 1), ‘K’ = 0x4B (dört 1 → eşlik 0).', check: (x) => { const f = uartFrames(x, { parity: true }).slice(-4); return f.length === 4 && f.every((q) => q.ok) && f.some((q) => q.b === 0x4f) && f.some((q) => q.b === 0x4b) && noError(x); }, solution: UART_SOL2, why: 'Tüm bitlerin ÖZEL VEYA’sı 1’lerin sayısının tek/çift olduğunu verir. Eşlik tek bitlik hatayı yakalar ama düzeltemez; çift sayıda hatayı göremez.' },
    ],
    quiz: [
      { q: '115200 baud, 8N1 ile saniyede en çok kaç bayt aktarılır?', options: ['115 200', '14 400', '11 520', '9600'], answer: 2, explain: 'Bayt başına 10 bit: 115 200 / 10 = 11 520.' },
      { q: '0x43 (‘C’ = 0100 0011) çift eşlikle gönderiliyor. Eşlik biti?', options: ['0', '1', 'Gönderilmez', 'Başlangıç bitiyle aynı'], answer: 1, explain: 'Veride üç tane 1 var; toplamı çift yapmak için eşlik 1 olur.' },
      { q: 'Alıcı, saatini çerçevenin neresinde eşler?', options: ['Her bitin ortasında', 'Başlangıç bitinin düşen kenarında', 'Bitiş bitinde', 'Hiç eşlemez'], answer: 1, explain: 'Bu yüzden hız hatası çerçeve sonuna doğru birikir.' },
      { q: '8 MHz saatle 115200 baud için UBRR = 3 seçilirse (8 MHz / (16·4) = 125 000 baud) hata?', options: ['%0,2', '%2,1', '%8,5', '%25'], answer: 2, explain: '(125 000 − 115 200) / 115 200 ≈ %8,5: sınırın üstünde; bu yüzden 7,3728 MHz gibi “baud kristalleri” kullanılır.' },
    ],
    summary: ['Çerçeve: boşta 1 → başlangıç (0) → veri (LSB önce) → [eşlik] → bitiş (1).', 'T_bit = 1/baud; UBRR = f_clk/(16·baud) − 1.', 'Hız hatası çerçeve boyunca birikir: toplam ≲ %5, pratikte her taraf ± %2.', 'Çift eşlik = veri bitlerinin ÖZEL VEYA’sı; tek bitlik hatayı yakalar.'],
  },
];
