// Soru Bankası — Seviye 9: Haberleşme ve IoT
// Tüm sayılar aşağıdaki sabitlerden hesaplanır; metinler şablonla bu değerleri kullanır.
import { plot, sketch, sym } from '../lessons/kit.js';
import { parseUrl, topicMatch } from '../mcu/wifi.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
const big = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const c = (s) => '`' + s + '`';
const hex = (n, w = 2) => n.toString(16).toUpperCase().padStart(w, '0');
const bin = (n, w = 8) => n.toString(2).padStart(w, '0');
const lsbFirst = (n) => [...bin(n)].reverse().join(' ');
const wrap16 = (n) => ((((n + 32768) % 65536) + 65536) % 65536) - 32768;

// ====================================================================== 9.1 UART
const U1_BAUD = 115200;
const U1_TBIT = 1e6 / U1_BAUD;
const U1_CPS = U1_BAUD / 10;
const U2_BAUD = 9600;
const U2_MSG = 'Merhaba';
const U2_CH = U2_MSG.length + 2;
const U2_MS = (U2_CH * 10 * 1000) / U2_BAUD;
const U3_CH = '2';
const U3_CODE = U3_CH.charCodeAt(0);
const U3_BITS = lsbFirst(U3_CODE);
const U3_BACK = parseInt(U3_BITS.split(' ').reverse().join(''), 2);
const U4_E1 = 0.03;
const U4_E2 = 0.06;
const U4_S1 = 9.5 * U4_E1;
const U4_S2 = 9.5 * U4_E2;
const U5_R1 = 2200;
const U5_R2 = 3300;
const U5_V = (5 * U5_R2) / (U5_R1 + U5_R2);
const U6_HZ = 50;
const U6_LEN = 12;
const U6_CPS = U6_HZ * U6_LEN;
const U6_BAUD = U6_CPS * 10;
const U6_USE = (U6_BAUD / 9600) * 100;
const U_TOL = (0.5 / 9.5) * 100;

// ====================================================================== 9.2 I2C
const A_OLED = 0x3c;
const A_RTC = 0x68;
const A_BMP = 0x76;
const A_LO = 0x08;
const A_HI = 0x77;
const A_N = A_HI - A_LO + 1;
const W_BYTE = A_BMP << 1;
const R_BYTE = (A_BMP << 1) | 1;
const RC_K = Math.log(0.7 / 0.3);
const RP_MIN5 = (5 - 0.4) / 0.003;
const RP_MIN33 = (3.3 - 0.4) / 0.003;
const RP_C = 200e-12;
const RP_TR = 300e-9;
const RP_MAX = RP_TR / (RC_K * RP_C);
const P0 = 1013.25;
const P_EX = 900;
const alt = (p) => 44330 * (1 - Math.pow(p / P0, 1 / 5.255));
const ALT_EX = alt(P_EX);
const ALT_RULE = (P0 - P_EX) * 8;
const I2C_HZ = 100e3;
const TR_BYTES = 2 + 7;
const TR_CLK = TR_BYTES * 9;
const TR_US = (TR_CLK / I2C_HZ) * 1e6;

// ====================================================================== 9.3 SPI
const SP_N = 3;
const SP_W = 3 + SP_N;
const UID_N = 2 ** 32;
const SP_HZ = 8e6;
const SP_BYTE_US = (8 / SP_HZ) * 1e6;
const SECTOR = 512;
const SP_SECT_US = SECTOR * SP_BYTE_US;
const SP2_HZ = 4e6;
const I2_HZ = 400e3;
const SP2_US = (8 / SP2_HZ) * 1e6;
const I2_US = (9 / I2_HZ) * 1e6;
const UID = [0x5a, 0x07, 0xc3, 0x0f];
const UID_GOOD = UID.map((b) => hex(b)).join('');
const UID_BAD = UID.map((b) => b.toString(16).toUpperCase()).join('');
const X_M = 0xa5;
const X_S = 0x3c;

// ====================================================================== 9.4 SD + RTC
const D1_P = 5;
const D1_ROWS = 86400 / D1_P;
const D2_ROW = '3600000,1023';
const D2_B = D2_ROW.length + 2;
const D3_P = 30;
const D3_B = 16;
const D3_DAYS = 365;
const D3_ROWS = (D3_DAYS * 86400) / D3_P;
const D3_MB = (D3_ROWS * D3_B) / 1e6;
const D4_V = 700;
const D4_RAW = D4_V * 100;
const D4_WRAP = wrap16(D4_RAW);
const D4_BAD = Math.trunc(D4_WRAP / 1023);
const D4_OK = Math.trunc(D4_RAW / 1023);
const MILLIS_D = 2 ** 32 / 86400000;
const D6_DAYS = 30;
const D6_PPM1 = 50;
const D6_PPM2 = 2;
const D6_S = D6_DAYS * 86400;
const D6_E1 = D6_S * D6_PPM1 * 1e-6;
const D6_E2 = D6_S * D6_PPM2 * 1e-6;

// ====================================================================== 9.5 nRF24
const RF_CH = 80;
const RF_F = 2400 + RF_CH;
const RF_FLOATS = Math.floor(32 / 4);
const RF_ST = 2 + 4 + 4 + 1;
const RF_FIT = Math.floor(32 / RF_ST);
const RF_BITS = 8 + 5 * 8 + 9 + 32 * 8 + 16;
const RF_US_2M = RF_BITS / 2;
const RF_LAMBDA = (3e8 / 2.4e9) * 100;
const RF_QW = RF_LAMBDA / 4;
const RF_USE_INT = (16 / RF_BITS) * 100;
const RF_USE_FULL = ((32 * 8) / RF_BITS) * 100;

// ====================================================================== 9.6 Wi-Fi
const URL = 'http://192.168.4.25:8080/sicaklik?birim=c';
const UP = parseUrl(URL);
const W1_N = 3;
const W1_D = 0.2;
const W1_T = W1_N * W1_D;
const W2_HOSTS = 2 ** 8 - 2;
const W3_SCR = 20;
const W3_POLL = 2; // s
const W3_HTTP = W3_SCR / W3_POLL;
const W3_MQTT = 1 / W3_POLL;
const JSON_EX = '{"sicaklik":24.5,"nem":45}';
const W4_N = 86400 / 2;
const W4_B = W4_N * JSON_EX.length;
const W5_D = 1.5;
const W5_TO = 3;
const W5_MAX = Math.floor(W5_TO / W5_D);
const MQ_T = ['ev/salon/sicaklik', 'ev/mutfak/sicaklik', 'ev/salon/nem', 'bahce/sicaklik', 'ev/salon/lamba/durum'];
const MQ_F = ['ev/+/sicaklik', 'ev/salon/#', '+/sicaklik'];
// bağımsız eşleştirici (doğrulama için): seviyeleri özyinelemeli karşılaştırır
const myMatch = (f, t) => {
  const go = (fs, ts) => {
    if (!fs.length) return !ts.length;
    if (fs[0] === '#') return true;
    if (!ts.length) return false;
    return (fs[0] === '+' || fs[0] === ts[0]) && go(fs.slice(1), ts.slice(1));
  };
  return go(f.split('/'), t.split('/'));
};
const MQ_HITS = MQ_F.map((f) => MQ_T.filter((t) => myMatch(f, t)));
const MQ_HITS_REF = MQ_F.map((f) => MQ_T.filter((t) => topicMatch(f, t)).length);

// ---------------------------------------------------------------------- şekiller
function uartFrameFig(code) {
  const bits = [1, 0, ...bin(code).split('').reverse().map(Number), 1, 1];
  const x0 = 30;
  const bw = 30;
  let d = '';
  bits.forEach((b, i) => {
    const y = b ? 30 : 70;
    d += `${i ? 'L' : 'M'}${x0 + i * bw} ${y} L${x0 + (i + 1) * bw} ${y} `;
  });
  let s = `<path class="sk-s" d="${d}"/>`;
  const lab = ['boşta', 'start', 'b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'stop', 'boşta'];
  lab.forEach((l, i) => (s += sym.text(x0 + (i + 0.5) * bw, 94, l, 'sk-al')));
  s += sym.text(190, 16, `'${String.fromCharCode(code)}' = ${code} = ${bin(code)} (b0 önce gider)`, 'sk-t');
  return sketch(s, 400, 104);
}

const tolPlot = plot({
  series: [{ fn: (e) => 9.5 * (e / 100), label: 'son bitteki kayma (bit)' }],
  x0: 0, x1: 8, y0: 0, y1: 0.8, xlabel: 'Saat farkı (%)', ylabel: 'Kayma (bit)',
  hlines: [{ y: 0.5, label: 'yarım bit sınırı' }],
  marks: [{ x: U_TOL, y: 0.5, label: `%${fmt(U_TOL, 1)}` }],
});

function i2cBusFig() {
  let s = sym.box(40, 50, 56, 40, 'Uno');
  s += sym.wire([[68, 40], [370, 40]]) + sym.wire([[68, 64], [370, 64]]);
  s += sym.text(370, 34, 'SDA', 'sk-t', 'end') + sym.text(370, 80, 'SCL', 'sk-t', 'end');
  [['BMP280', A_BMP], ['BH1750', 0x23], ['LCD', 0x27]].forEach(([n, a], i) => {
    const x = 170 + i * 80;
    s += sym.dot(x - 10, 40) + sym.dot(x + 10, 64);
    s += sym.wire([[x - 10, 40], [x - 10, 100]]) + sym.wire([[x + 10, 64], [x + 10, 100]]);
    s += sym.box(x, 116, 70, 30, n) + sym.text(x, 146, `0x${hex(a)}`, 'sk-al');
  });
  s += sym.text(110, 8, 'çekme dirençleri (4,7 kΩ) VCC’ye', 'sk-al');
  return sketch(s, 380, 154);
}

function spiFig() {
  let s = sym.box(50, 80, 70, 110, 'Ana');
  const lines = [['SCK', 40], ['MOSI', 64], ['MISO', 88]];
  lines.forEach(([n, y]) => {
    s += sym.wire([[85, y], [330, y]]) + sym.text(92, y - 4, n, 'sk-al', 'start');
  });
  [['RC522', 200, 10], ['SD', 300, 4]].forEach(([n, x, pin]) => {
    s += sym.dot(x - 20, 40) + sym.dot(x, 64) + sym.dot(x + 20, 88);
    s += sym.wire([[x - 20, 40], [x - 20, 120]]) + sym.wire([[x, 64], [x, 120]]) + sym.wire([[x + 20, 88], [x + 20, 120]]);
    s += sym.box(x, 138, 70, 30, n) + sym.text(x, 168, `CS = pin ${pin}`, 'sk-al');
  });
  s += sym.wire([[85, 120], [120, 120], [120, 178], [190, 178]]);
  return sketch(s, 380, 186);
}

const rfPlot = plot({
  series: [{ fn: (n) => (n * 16 * 100) / RF_BITS, label: 'veri oranı (%)' }],
  x0: 1, x1: 16, y0: 0, y1: 80, xlabel: 'Pakete konan int sayısı', ylabel: 'Verim (%)',
});

export default {
  level: 9,
  lessons: [
    // ================================================================ 9.1
    {
      id: 'l9-uart',
      intro: [
        { h: 'UART: saatsiz seri haberleşme' },
        { p: 'UART’ta veri tek tel üzerinden **bit bit, art arda** gider (seri); ayrı bir saat hattı yoktur. Bu yüzden iki taraf aynı hızda konuşmak zorundadır: bu hıza **baud** (saniyedeki bit sayısı) denir. Hat boştayken **HIGH** bekler. Her karakter bir **çerçeve** olarak gider: 1 başlangıç biti (LOW) + 8 veri biti (önce en düşük anlamlı bit, b0) + 1 bitiş biti (HIGH) = **10 bit**.' },
        { formula: 'T_bit = 1 / baud      karakter/s = baud / 10', where: '9600 baud: bir bit ≈ 104,2 µs, bir karakter ≈ 1,04 ms, saniyede en çok 960 karakter.' },
        { fig: uartFrameFig(49), caption: 'Telefondan gelen “1” karakteri (ASCII 49) hatta böyle görünür.' },
        { p: 'Alıcı yalnız başlangıç bitinin düşen kenarında eşitlenir ve sonra kendi saatine güvenir; bitleri ortasından okur. Son okuma 9,5 bit sonradır. İki saat arasındaki kayma o ana kadar yarım biti aşarsa yanlış bit okunur: toplam pay ≈ 0,5 / 9,5 ≈ %5,3 (pratikte her tarafta ≤ %2 istenir).' },
        { list: ['Bağlantı **çaprazdır**: TX → RX, RX → TX. GND’ler ortak olmalıdır.', 'Uno’nun donanım UART’ı (pin 0/1) USB ile paylaşılır; HC-05 gibi modüller için `SoftwareSerial bt(RX, TX)` başka pinleri UART yapar.', '`bt.available()` tamponda bekleyen bayt sayısını, `bt.read()` en eski baytı verir.', 'Gelen değer **karakterdir**: `\'1\'` = 49. Karşılaştırma `k == \'1\'` diye yazılır.'] },
        { box: 'mistake', text: 'TX’i TX’e bağlamak (iki taraf konuşur, kimse dinlemez), farklı baud seçmek (anlamsız karakterler), `k == 1` yazmak. HC-05’in RXD girişi 3,3 V’tur: Arduino TX’inden gelen 5 V’u gerilim bölücüyle (ör. 1 kΩ + 2 kΩ) düşür.' },
        { recap: ['Çerçeve: start(0) + 8 bit (b0 önce) + stop(1) = 10 bit.', 'T_bit = 1/baud; karakter/s = baud/10.', 'Baud iki tarafta aynı; tolerans ≈ %5.', 'Çapraz bağlantı + ortak GND.', 'Karakter ≠ sayı.'] },
      ],
      questions: [
        {
          kind: 'hesap', diff: 1,
          q: `${big(U1_BAUD)} baud’da bir bit kaç mikrosaniye sürer? Saniyede en fazla kaç karakter gönderilir?`,
          given: [`baud = ${big(U1_BAUD)}`, 'çerçeve = 10 bit'],
          solution: [`T_bit = 1 / ${U1_BAUD} s ≈ ${fmt(U1_TBIT, 2)} µs.`, `Karakter/s = ${U1_BAUD} / 10 = ${big(U1_CPS)}.`, `Denetim: bir karakter 10 · ${fmt(U1_TBIT, 2)} µs ≈ ${fmt(U1_TBIT * 10, 1)} µs; 1 s / ${fmt(U1_TBIT * 10, 1)} µs ≈ ${big(1e6 / (U1_TBIT * 10))}.`],
          answer: `≈ ${fmt(U1_TBIT, 2)} µs; ${big(U1_CPS)} karakter/s`,
          verify: [[U1_TBIT, 8.6806, 0.001], [U1_CPS, 1e6 / (U1_TBIT * 10), 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: `Kart ${c(`bt.println("${U2_MSG}");`)} ile ${U2_BAUD} baud’da telefona yazıyor. Mesajın tamamı hatta kaç ms sürer?`,
          given: [`baud = ${U2_BAUD}`, 'println sonuna \\r\\n (2 karakter) ekler'],
          solution: [`Karakter sayısı: ${U2_MSG.length} + 2 = ${U2_CH}.`, `Bit sayısı: ${U2_CH} · 10 = ${U2_CH * 10}.`, `Süre: ${U2_CH * 10} / ${U2_BAUD} s = ${fmt(U2_MS, 3)} ms.`],
          answer: `≈ ${fmt(U2_MS, 2)} ms`,
          verify: [[U2_MS, U2_CH * (1000 / 960), 0.001]],
        },
        {
          kind: 'kavram', diff: 1,
          q: 'Arduino ile HC-05 arasındaki bağlantıda TX ve RX neden **çapraz** bağlanır? GND bağlanmazsa ne olur?',
          solution: ['TX “konuşan”, RX “dinleyen” uçtur. Arduino’nun TX’i modülün RXD’sine gitmelidir ki modül duysun; modülün TXD’si de Arduino’nun RX’ine.', 'TX–TX bağlanırsa iki verici karşı karşıya gelir, kimse dinlemez (hatta iki çıkış birbirine karşı sürer).', 'Gerilim seviyeleri ortak bir sıfıra göre anlam kazanır; ortak GND yoksa alıcı HIGH ile LOW’u güvenilir ayırt edemez, haberleşme bozulur ya da hiç olmaz.', '**Beklenen ana noktalar:** konuşan → dinleyen, iki yön ayrı tel, ortak referans.'],
          answer: 'Konuşan uç dinleyen uca gitmeli (TX→RX); ortak GND olmadan seviyeler anlamsızdır.',
        },
        {
          kind: 'hesap', diff: 2,
          q: `Telefondan ${c(`'${U3_CH}'`)} karakteri geliyor. ASCII kodu ${U3_CODE}. Start ve stop bitleriyle birlikte hatta hangi 10 seviye hangi sırayla görülür?`,
          fig: uartFrameFig(U3_CODE),
          given: [`'${U3_CH}' = ${U3_CODE}`],
          solution: [`${U3_CODE} = 32 + 16 + 2 = ${bin(U3_CODE)} (b7 … b0).`, `UART b0’dan başlar; ters çevir: ${U3_BITS}.`, `Çerçeve: 0 | ${U3_BITS} | 1.`, `Denetim: b0…b7 dizisini geri çevirip ikiliden onluğa: ${U3_BACK}.`],
          answer: `0 ${U3_BITS} 1`,
          verify: [[U3_BACK, U3_CODE, 0]],
        },
        {
          kind: 'yorum', diff: 2,
          q: `Bir öğrencinin kodunda ${c('char k = bt.read(); if (k == 1) digitalWrite(13, HIGH);')} yazıyor. Telefondan “1” gönderince LED hiç yanmıyor; seri porta ${c('Serial.println((int)k);')} yazdırınca 49 görüyor. Bu ölçümü yorumla ve kodu düzelt.`,
          solution: ['Telefondan gelen “1” bir **karakterdir**; hatta onun ASCII kodu (49) gider.', '`k == 1` sayı 1 ile karşılaştırır; 49 ≠ 1 olduğu için koşul hiçbir zaman doğru olmaz.', `Düzeltme: ${c("if (k == '1')")} (tek tırnak = karakter sabiti) ya da ${c("if (k - '0' == 1)")}.`, 'Seri portta 49 görmek teşhisi doğrular. **Beklenen ana noktalar:** ASCII, karakter sabiti, tek tırnak.'],
          answer: "k bir karakter (49); k == '1' yazılmalı.",
        },
        {
          kind: 'hesap', diff: 2,
          q: `Alıcının saati vericiden %${fmt(U4_E1 * 100, 0)} hızlı. Alıcı son bit olan stop bitini başlangıç kenarından 9,5 bit sonra okur. Bu anda kayma kaç bittir, karakter doğru okunur mu? Fark %${fmt(U4_E2 * 100, 0)} olsaydı?`,
          fig: tolPlot,
          given: ['güvenli sınır: yarım bit (0,5)'],
          solution: [`Kayma = 9,5 · ${fmt(U4_E1, 2)} = ${fmt(U4_S1, 3)} bit < 0,5 → doğru okunur.`, `%${fmt(U4_E2 * 100, 0)}: 9,5 · ${fmt(U4_E2, 2)} = ${fmt(U4_S2, 2)} bit > 0,5 → stop biti yerine komşu bit okunur, çerçeve hatası.`, `Sınır: 0,5 / 9,5 ≈ %${fmt(U_TOL, 2)}.`],
          answer: `%3 → ${fmt(U4_S1, 3)} bit (doğru); %6 → ${fmt(U4_S2, 2)} bit (bozuk)`,
          verify: [[U4_S1, 0.285, 0.001], [U4_S2, 0.57, 0.001]],
        },
        {
          kind: 'devre', diff: 2,
          q: `HC-05’in RXD girişini korumak için Arduino TX’i ile RXD arasına ${fmt(U5_R1 / 1000, 1)} kΩ, RXD ile GND arasına ${fmt(U5_R2 / 1000, 1)} kΩ koydun. TX HIGH (5 V) iken RXD’de kaç volt olur? Ters yönde (HC-05 TXD → Arduino RX) bölücü gerekir mi?`,
          given: ['V_giriş = 5 V', `R1 = ${fmt(U5_R1 / 1000, 1)} kΩ`, `R2 = ${fmt(U5_R2 / 1000, 1)} kΩ`],
          solution: ['V = V_giriş · R2 / (R1 + R2).', `V = 5 · ${U5_R2} / ${U5_R1 + U5_R2} = ${fmt(U5_V, 2)} V.`, `Akımla denetim: I = 5 / ${U5_R1 + U5_R2} Ω ≈ ${fmt((5 / (U5_R1 + U5_R2)) * 1000, 2)} mA; I · R2 ≈ ${fmt(U5_V, 2)} V.`, 'Ters yönde gerekmez: 3,3 V, 5 V’luk Uno’nun HIGH eşiğinin (≈ 3 V) üstündedir.'],
          answer: `${fmt(U5_V, 1)} V; ters yönde gerekmez.`,
          verify: [[U5_V, (5 / (U5_R1 + U5_R2)) * U5_R2, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: `Bir sensör saniyede ${U6_HZ} ölçüm üretiyor ve her ölçümü satır sonu dahil ${U6_LEN} karakterlik bir satır olarak UART’tan gönderiyor. En az kaç baud gerekir? 9600 baud seçilirse hat yüzde kaç dolu olur?`,
          solution: [`Karakter/s = ${U6_HZ} · ${U6_LEN} = ${U6_CPS}.`, `Bit/s = ${U6_CPS} · 10 = ${big(U6_BAUD)} → en az ${big(U6_BAUD)} baud.`, `9600 baud: doluluk = ${U6_BAUD} / 9600 = %${fmt(U6_USE, 1)}.`, 'Yeter, ama pay az; ileride ölçüm sıklığı artarsa 19200 ya da 57600 seçmek güvenlidir.'],
          answer: `≥ ${big(U6_BAUD)} baud; 9600’de %${fmt(U6_USE, 1)} dolu`,
          verify: [[U6_USE, 62.5, 0.001]],
        },
        {
          kind: 'turetme', diff: 3,
          q: 'Göster ki: UART alıcısı ile vericinin saatleri arasındaki toplam frekans farkı en fazla yaklaşık 0,5 / 9,5 ≈ %5,3 olabilir. Varsayımlarını açıkça yaz.',
          solution: ['Varsayım: alıcı başlangıç bitinin düşen kenarında eşitlenir, sonra her biti kendi saatine göre bit ortasında örnekler; kenarlar ideal, gürültü yok.', 'n. bitin ortası kenardan (n + 0,5) bit süresi sonradır. Son örnek stop bitidir: start (0), veri (1…8), stop (9) → 9 + 0,5 = 9,5 bit sonra.', 'Saatler oransal olarak e kadar farklıysa 9,5 bit sonra biriken zaman hatası 9,5 · e bit süresidir.', 'Örnek doğru bitin içinde kalmalı: bit ortasından en fazla yarım bit kayabilir → 9,5 · e < 0,5 → e < 0,5 / 9,5 ≈ 0,0526.', `Sonuç: %${fmt(U_TOL, 1)}. Bu toplam paydır; kenar eğikliği ve gürültü de pay yediği için pratikte her taraf ≤ %2 tutulur.`],
          answer: '9,5 · e < 0,5 → e < %5,3 (toplam pay).',
        },
        {
          kind: 'kod', diff: 2,
          q: `HC-05 üzerinden üç komut kabul eden bir ${c('loop()')} yaz: “a” LED’i açsın, “k” kapatsın, “d” “Durum: acik/kapali” yazsın. Telefon uygulaması her mesajın sonuna satır sonu (\\r\\n) ekliyor; bunlar programı bozmamalı. Bilinmeyen komuta “?” cevabı verilsin.`,
          solution: [`${c('if (bt.available()) { char k = bt.read();')}`, `${c("if (k == '\\r' || k == '\\n') return;")}  (satır sonları yok sayılır)`, `${c("if (k == 'a') { acik = true; digitalWrite(13, HIGH); bt.println(\"LED acik\"); }")}`, `${c("else if (k == 'k') { acik = false; digitalWrite(13, LOW); bt.println(\"LED kapali\"); }")}`, `${c("else if (k == 'd') bt.println(acik ? \"Durum: acik\" : \"Durum: kapali\"); else bt.println(\"?\"); }")}`, 'Satır sonları ayıklanmasaydı her komuttan sonra iki “?” cevabı gelirdi.'],
          answer: 'available → read → \\r/\\n atla → a/k/d → diğerine “?”.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Telefondan Bluetooth ile üç röleyi (salon lambası, fan, pompa) kontrol eden bir sistem için **komut protokolü** tasarla: komut biçimi, onay (cevap) mesajları, hatalı komut ve bağlantı kopması durumları. Kararlarını gerekçelendir.',
          solution: ['Biçim: tek satırlık metin komutları, ör. `R1:1\\n`, `R2:0\\n` (röle no : durum) ve `?\\n` (tüm durum). Satır sonu komutun bittiğini belirtir; çok karakterli komutlar tampona biriktirilir.', 'Onay: her komuta `OK R1:1` ya da `ERR` cevabı. Telefon cevabı görmezse komutu yineler.', 'Hata: bilinmeyen numara/değer → `ERR`; uzun satır (ör. > 16 karakter) atılır.', 'Kopma: belirli süre (ör. 30 s) komut gelmezse pompa gibi riskli yükler güvenli konuma (kapalı) alınır.', 'Fiziksel: aynı baud (9600), çapraz bağlantı, RXD için bölücü, ortak GND. **Değerlendirme:** çerçeveleme, onay, hata, güvenli durum.'],
          answer: 'Satır sonlu “R<n>:<0/1>” komutları, OK/ERR cevabı, zaman aşımında güvenli durum.',
        },
      ],
    },

    // ================================================================ 9.2
    {
      id: 'l9-i2c',
      intro: [
        { h: 'İki tel, çok cihaz' },
        { p: 'I2C’de tüm cihazlar aynı iki hatta asılıdır: **SDA** (veri) ve **SCL** (saat). Konuşmayı her zaman **ana** cihaz (Arduino) başlatır, saati o üretir ve önce bir **adres** söyler; yalnız o adresteki **yardımcı** cihaz cevap verir. Uno’da SDA = A4, SCL = A5; ESP32’de 21/22. Tipik hızlar 100 kHz (standart) ve 400 kHz (hızlı).' },
        { fig: i2cBusFig(), caption: 'Her cihazın benzersiz bir adresi vardır; aynı iki tel paylaşılır.' },
        { steps: ['**START:** SCL HIGH iken SDA LOW’a çekilir.', '**7 bit adres + yön biti** (0 = yaz, 1 = oku).', '**ACK:** adresi tanıyan cihaz 9. vuruşta SDA’yı LOW’a çeker; kimse çekmezse **NACK** (cihaz yok).', '**Veri baytları**, her birinden sonra ACK.', '**STOP:** SCL HIGH iken SDA HIGH’a bırakılır.'] },
        { p: 'Hatlar **açık-kollektör (açık-drenaj)** yapıdadır: cihazlar hattı yalnız LOW’a çeker, HIGH’ı **çekme (pull-up) dirençleri** sağlar. Böylece iki cihaz aynı anda sürse bile kısa devre olmaz. Adres 7 bit olduğu için 128 değer vardır; kullanılabilir aralık 0x08–0x77’dir.' },
        { formula: 'R_min = (VCC − 0,4 V) / 3 mA      R_max = t_r / (0,847 · C)', where: 't_r: izin verilen yükselme süresi (100 kHz’te 1000 ns, 400 kHz’te 300 ns); C: hattın toplam kapasitesi. 0,847 = ln(0,7 / 0,3).' },
        { formula: 'h = 44330 · (1 − (P / P₀)^(1 / 5,255))', where: 'BMP280’in `readAltitude(P₀)` hesabı; h metre, P₀ deniz seviyesi basıncı (1013,25 hPa). Kaba kural: alçak irtifada her ≈ 8 m’de 1 hPa düşüş.' },
        { table: { head: ['Cihaz', 'Adres', 'Not'], rows: [['BMP280', '0x76 / 0x77', 'SDO ucu seçer'], ['BH1750', '0x23 / 0x5C', 'ADDR ucu seçer'], ['LCD (PCF8574)', '0x27 (0x20–0x27)', 'A0–A2 köprüleri'], ['OLED SSD1306', '0x3C / 0x3D', ''], ['DS3231 RTC', '0x68', 'sabit'], ['MPU6050', '0x68 / 0x69', 'AD0 ucu seçer']] } },
        { box: 'mistake', text: 'İki cihazın adresi aynıysa ikisi birden cevap verir ve veri bozulur (DS3231 ile MPU6050 ikisi de 0x68). SDA/SCL’yi yer değiştirmek, beslemeyi ya da çekme dirençlerini unutmak hiç ACK alınmamasına yol açar. Yanlış adresle `bmp.begin()` false döner.' },
        { recap: ['SDA + SCL, saati ana cihaz üretir.', 'START + 7 bit adres + R/W + ACK … STOP.', 'Açık-kollektör: HIGH’ı pull-up verir.', 'Adresler benzersiz; 0x08–0x77.', 'Pull-up: akım (alt) ve yükselme süresi (üst) sınırı.'] },
      ],
      questions: [
        {
          kind: 'hesap', diff: 1,
          q: 'OLED ekranın adresi 0x3C, DS3231 saatin adresi 0x68. Bunların onluk karşılıkları nedir?',
          solution: [`0x3C = 3 · 16 + 12 = ${A_OLED} (C = 12).`, `0x68 = 6 · 16 + 8 = ${A_RTC}.`],
          answer: `0x3C = ${A_OLED}, 0x68 = ${A_RTC}`,
          verify: [[A_OLED, 60, 0], [A_RTC, 104, 0]],
        },
        {
          kind: 'hesap', diff: 1,
          q: '7 bitlik I2C adres alanında kaç farklı adres vardır? Kullanılabilir aralık 0x08–0x77 ise bir hatta en fazla kaç farklı adresli cihaz olabilir?',
          solution: ['2⁷ = 128 farklı değer.', `0x77 − 0x08 + 1 = ${A_HI} − ${A_LO} + 1 = ${A_N}.`, 'Geri kalan adresler genel çağrı ve ileri kullanım gibi özel işler için ayrılmıştır. Gerçekte hattın kapasitesi (≤ 400 pF) cihaz sayısını daha önce sınırlayabilir.'],
          answer: `128 değer; en fazla ${A_N} cihaz`,
          verify: [[A_N, 112, 0]],
        },
        {
          kind: 'kavram', diff: 1,
          q: 'I2C hatları neden açık-kollektör yapıdadır? Çekme dirençleri olmasaydı ne olurdu?',
          solution: ['Aynı tele birden çok cihaz bağlıdır. Biri HIGH, öbürü LOW sürse kısa devre olurdu.', 'Açık-kollektörde cihazlar yalnız LOW’a çeker ya da hattı bırakır; HIGH’ı direnç sağlar. Çakışmada hat LOW olur, zarar oluşmaz (ACK de bu sayede çalışır: alıcı hattı LOW’a çekerek “buradayım” der).', 'Direnç yoksa bırakılan hat HIGH’a çıkamaz; START/adres tanınmaz, hiçbir cihaz ACK veremez.'],
          answer: 'Çakışmada kısa devreyi önlemek için; pull-up yoksa hat HIGH olamaz, haberleşme olmaz.',
        },
        {
          kind: 'hesap', diff: 2,
          q: `BMP280’in adresi 0x${hex(A_BMP)}. Arduino bu sensöre yazarken ve ondan okurken hatta gönderdiği ilk bayt onaltılık ve onluk olarak nedir?`,
          given: ['ilk bayt = 7 bit adres + 1 yön biti (0 yaz, 1 oku)'],
          solution: [`0x${hex(A_BMP)} = ${A_BMP} = ${bin(A_BMP, 7)} (7 bit).`, `Yazma: sona 0 ekle (1 sola kaydır): ${bin(A_BMP, 7)}0 = 0x${hex(W_BYTE)} = ${W_BYTE}.`, `Okuma: sona 1 ekle: ${bin(A_BMP, 7)}1 = 0x${hex(R_BYTE)} = ${R_BYTE}.`],
          answer: `Yazma 0x${hex(W_BYTE)} (${W_BYTE}), okuma 0x${hex(R_BYTE)} (${R_BYTE})`,
          verify: [[R_BYTE, 2 * 118 + 1, 0], [W_BYTE, 236, 0]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Hat 5 V ile çekiliyor. I2C standardı LOW seviyede en fazla 3 mA’e ve en çok 0,4 V’a izin veriyor. Çekme direnci en az kaç ohm olmalıdır? 1 kΩ seçilseydi LOW’a çeken cihazdan kaç mA geçerdi?',
          solution: [`R_min = (5 − 0,4) / 0,003 ≈ ${fmt(RP_MIN5, 0)} Ω.`, `1 kΩ ile akım = (5 − 0,4) / 1000 = ${fmt(4.6, 1)} mA > 3 mA: cihaz hattı 0,4 V’un altına çekemeyebilir.`, 'Bu yüzden 5 V hatta 1,5 kΩ’dan küçük direnç seçilmez; tipik değer 4,7 kΩ’dur.'],
          answer: `≈ ${fmt(RP_MIN5 / 1000, 2)} kΩ; 1 kΩ ile 4,6 mA (fazla)`,
          verify: [[RP_MIN5, 4600 / 3, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Hattı 400 kHz’e çıkardın (t_r ≤ 300 ns), uzun kablolar yüzünden toplam kapasite 200 pF ve besleme 3,3 V. Çekme direnci hangi aralıkta olmalı? 4,7 kΩ uygun mu, ne seçersin?',
          given: ['VCC = 3,3 V', 'C = 200 pF', 't_r = 300 ns', 'I ≤ 3 mA, V_LOW ≤ 0,4 V'],
          solution: [`Alt sınır: (3,3 − 0,4) / 0,003 ≈ ${fmt(RP_MIN33, 0)} Ω.`, `Üst sınır: 300 ns / (0,847 · 200 pF) ≈ ${fmt(RP_MAX, 0)} Ω.`, `Aralık ≈ ${fmt(RP_MIN33 / 1000, 2)} – ${fmt(RP_MAX / 1000, 2)} kΩ. 4,7 kΩ çok büyük: kenarlar yavaş yükselir, bitler bozulur.`, 'Seçim: 1,5 kΩ (aralığın ortasına yakın standart değer).'],
          answer: `≈ ${fmt(RP_MIN33 / 1000, 2)}–${fmt(RP_MAX / 1000, 2)} kΩ; 4,7 kΩ uygun değil, 1,5 kΩ seç.`,
          verify: [[RP_MAX, 1770.4, 0.001]],
        },
        {
          kind: 'turetme', diff: 3,
          q: 'Çekme direnci R ve hat kapasitesi C olan bir I2C hattı bırakıldığında gerilim v(t) = VCC · (1 − e^(−t / RC)) ile yükselir. Hattın 0,3 · VCC’den 0,7 · VCC’ye çıkış süresinin t = RC · ln(0,7 / 0,3) ≈ 0,847 · RC olduğunu türet.',
          solution: ['v(t₁) = 0,3 · VCC → 1 − e^(−t₁/RC) = 0,3 → e^(−t₁/RC) = 0,7 → t₁ = −RC · ln 0,7.', 'v(t₂) = 0,7 · VCC → e^(−t₂/RC) = 0,3 → t₂ = −RC · ln 0,3.', 't₂ − t₁ = RC · (ln 0,7 − ln 0,3) = RC · ln(0,7 / 0,3).', `ln(7/3) ≈ ${fmt(RC_K, 4)} → t ≈ 0,847 · RC.`, 'Sonuç: R_max = t_r / (0,847 · C). Kapasite iki katına çıkarsa izin verilen en büyük direnç yarıya iner.'],
          answer: `t = RC · ln(7/3) ≈ ${fmt(RC_K, 3)} · RC`,
        },
        {
          kind: 'hesap', diff: 2,
          q: `BMP280’in basıncını ${P_EX} hPa yaparsan ${c('readAltitude(1013.25)')} kaç metre gösterir? “Her 8 m’de 1 hPa” kuralıyla karşılaştır.`,
          given: [`P = ${P_EX} hPa`, `P₀ = ${fmt(P0, 2)} hPa`],
          solution: [`Oran: ${P_EX} / ${fmt(P0, 2)} ≈ ${fmt(P_EX / P0, 4)}.`, `Üs: ${fmt(P_EX / P0, 4)}^(1/5,255) ≈ ${fmt(Math.pow(P_EX / P0, 1 / 5.255), 4)}.`, `h = 44330 · (1 − ${fmt(Math.pow(P_EX / P0, 1 / 5.255), 4)}) ≈ ${fmt(ALT_EX, 0)} m.`, `Kaba kural: (${fmt(P0, 2)} − ${P_EX}) · 8 ≈ ${fmt(ALT_RULE, 0)} m; yükseldikçe hava seyreldiği için kural düşük kalır.`],
          answer: `≈ ${fmt(ALT_EX, 0)} m (kaba kural ≈ ${fmt(ALT_RULE, 0)} m)`,
          verify: [[ALT_EX, 988.5, 0.002]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Arduino BMP280’den 6 baytlık ölçüm verisini okuyor: önce adres(yaz) + yazmaç numarası gönderiyor (2 bayt), sonra adres(oku) + 6 veri baytı (7 bayt). 100 kHz’te her bayt ACK ile 9 saat vuruşudur. START/STOP’u ihmal ederek okuma kaç µs sürer?',
          solution: [`Bayt sayısı: 2 + 7 = ${TR_BYTES}.`, `Vuruş: ${TR_BYTES} · 9 = ${TR_CLK}.`, `Süre: ${TR_CLK} / 100 000 s = ${fmt(TR_US, 0)} µs ≈ ${fmt(TR_US / 1000, 2)} ms.`, 'Program 2 s’de bir okuduğu için hat neredeyse hep boştur.'],
          answer: `≈ ${fmt(TR_US, 0)} µs`,
          verify: [[TR_US, 810, 0.001]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Hava istasyonunda I2C tarayıcı programı yalnız “0x23 bulundu” yazıyor; BMP280 listede yok ve seri portta “BMP280 yok” mesajı çıkıyor. BH1750 düzgün çalışıyor. Bu sonucu yorumla; neleri, hangi sırayla kontrol edersin?',
          solution: ['BH1750 ACK verdiğine göre SDA/SCL hattı ve çekme dirençleri genel olarak çalışıyor; sorun BMP280’e özgü.', '1) Adres: modül 0x77’de olabilir (SDO HIGH). Tarayıcı 0x77’yi de göstermiyorsa modül hiç cevap vermiyor demektir.', '2) Besleme: BMP280’in VCC/GND bağlantısı ve gerilimi (çoğu modül 3,3 V; bazıları regülatörlü).', '3) Kablo: BMP280’in SDA/SCL uçları ters ya da gevşek olabilir; diğer cihaz çalıştığı için yalnız bu modülün telleri kontrol edilir.', '4) Kodda adres: `bmp.begin(0x76)` doğru adresle mi çağrılıyor. **Beklenen ana noktalar:** NACK = cihaz yok, adres/ besleme/ kablo ayrımı.'],
          answer: 'BMP280 NACK veriyor: adres (0x77?), besleme ve kendi kablolarını kontrol et.',
        },
        {
          kind: 'kod', diff: 2,
          q: `Basıncın 3 saatte 3 hPa’dan fazla düşmesi kötü havanın işaretidir. BMP280’den her saat basınç okuyup son 4 değeri bir dizide tutan (${c('p[0]')} en yeni, ${c('p[3]')} 3 saat önceki) ve ${c('p[3] - p[0] > 3')} olursa “Tahmin: yagmur olabilir” yazan kodun ana fikrini yaz (bloklamadan, millis ile).`,
          solution: [`${c('float p[4]; int sayi = 0; unsigned long son = 0;')}`, `${c('if (millis() - son >= 3600000UL) { son = millis();')}`, `${c('for (int i = 3; i > 0; i--) p[i] = p[i - 1];')}  (eskileri kaydır)`, `${c('p[0] = bmp.readPressure() / 100.0; sayi++;')}`, `${c('if (sayi >= 4 && p[3] - p[0] > 3) Serial.println("Tahmin: yagmur olabilir"); }')}`, 'p[0] en yeni, p[3] 3 saat önceki ölçüm; düşüş = eski − yeni. Dizi dolmadan karar verilmez. 3 600 000 sabitinin sonundaki UL, int taşmasını önler.'],
          answer: 'Saatlik kaydırmalı dizi; eski − yeni > 3 hPa ise uyarı.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Tek bir I2C hattına LCD (PCF8574), BMP280, BH1750, DS3231 saat ve MPU6050 ivme sensörü bağlayacaksın. Bir adres planı yap, çakışmayı çöz ve çekme dirençleri konusunda kararını gerekçelendir.',
          solution: ['Varsayılanlar: LCD 0x27, BMP280 0x76, BH1750 0x23, DS3231 0x68, MPU6050 0x68 → **çakışma** DS3231 ile MPU6050 arasında.', 'Çözüm: MPU6050’nin AD0 ucunu HIGH yaparak 0x69’a al (DS3231’in adresi değiştirilemez). Alternatif: TCA9548A çoklayıcı.', 'Son plan: 0x23, 0x27, 0x68, 0x69, 0x76 — hepsi farklı ve 0x08–0x77 içinde.', 'Çekme dirençleri: modüllerin çoğunda 4,7–10 kΩ hazır; beşi paralel olunca eşdeğer direnç çok küçülebilir (ör. beş 10 kΩ → 2 kΩ). Alt sınırın (5 V’ta ≈ 1,5 kΩ) altına inmemek için bazı modüllerin dirençleri sökülür; kablo kısa tutulur.', 'Doğrulama: I2C tarayıcıyla beş adresin de ACK verdiği görülür. **Değerlendirme:** çakışma tespiti, AD0 çözümü, paralel pull-up hesabı.'],
          answer: '0x23, 0x27, 0x68 (RTC), 0x69 (MPU6050, AD0 = 1), 0x76; paralel pull-up’lara dikkat.',
        },
      ],
    },

    // ================================================================ 9.3
    {
      id: 'l9-spi',
      intro: [
        { h: 'SPI: dört tel, yüksek hız' },
        { table: { head: ['Hat', 'Görevi', 'Uno pini'], rows: [['SCK', 'Saat (ana cihaz üretir)', '13'], ['MOSI', 'Ana → yardımcı veri', '11'], ['MISO', 'Yardımcı → ana veri', '12'], ['CS / SS', 'Cihaz seçimi (LOW = seçili)', '10 ya da herhangi bir pin']] } },
        { p: 'SPI’de **adres yoktur**: her yardımcı cihazın kendi **CS** teli vardır; ana cihaz konuşacağı cihazın CS’ini LOW yapar. Sonra SCK’de 8 vuruş üretir; her vuruşta MOSI’den bir bit gönderir ve **aynı anda** MISO’dan bir bit alır (**full-duplex**, takas). Okumak için de vuruş üretmek gerekir. Saatin boştaki seviyesi ve örnekleme kenarı **SPI modu**nu (0–3) belirler; RC522 ve SD kart mod 0 kullanır, en yüksek bit önce gider.' },
        { fig: spiFig(), caption: 'SCK, MOSI, MISO ortak; her cihaza ayrı CS. N cihaz için 3 + N sinyal teli.' },
        { p: '**Neden hızlı?** Saat ayrı telde taşındığı için hız anlaşması yoktur; çıkışlar hattı iki yöne de kendisi sürer (pull-up beklenmez); adres ve ACK bitleri yoktur. Bedeli: daha çok tel ve pin.' },
        { table: { head: ['', 'UART', 'I2C', 'SPI'], rows: [['Sinyal teli', '2', '2', '3 + N'], ['Saat', 'yok', 'var', 'var'], ['Cihaz seçimi', '—', 'adres', 'CS teli'], ['Tipik hız', '9,6–115 kbit/s', '100–400 kbit/s', '1–10 Mbit/s+']] } },
        { h: 'RFID' },
        { p: 'RC522 okuyucusu **13,56 MHz**’lik bir manyetik alan üretir; pasif kartın bobini bu alandan **enerji alır** (pil yok) ve çip benzersiz kimliğini (**UID**, ör. 4 bayt) geri yollar. RC522 Arduino ile SPI üzerinden konuşur ve **3,3 V** ile beslenir. Program UID baytlarını onaltılık yazıya çevirir; 0x10’dan küçük baytların başına “0” eklenir, sonra yetkili listeyle karşılaştırılır.' },
        { box: 'mistake', text: 'MOSI’yi MISO’ya bağlamak (UART’taki çapraz alışkanlığı): SPI’de adlar ana cihaza göre verilir, MOSI→MOSI, MISO→MISO bağlanır. İki cihazın CS’ini aynı anda LOW bırakmak MISO’da çakışma yaratır. RC522’yi 5 V’a bağlamak modülü bozabilir. UID şifresiz yayınlandığı için kopyalanabilir; tek başına güvenli kimlik değildir.' },
        { recap: ['SCK, MOSI, MISO + cihaz başına CS.', 'CS LOW iken 8 vuruşta bir bayt takası.', 'Adres/ACK/pull-up yok → hızlı, ama 3 + N tel.', 'Pasif RFID enerjiyi alandan alır, UID yollar.', 'Tek haneli baytlara “0” ekle.'] },
      ],
      questions: [
        {
          kind: 'hesap', diff: 1,
          q: `Bir projede ${SP_N} SPI cihazı (RFID, SD kart, ekran) var. Ana karttan kaç sinyal teli çıkar? Aynı cihazlar I2C olsaydı?`,
          solution: ['Ortak: SCK + MOSI + MISO = 3.', `CS: cihaz başına 1 → ${SP_N}.`, `Toplam ${SP_W} tel. I2C’de cihaz sayısı fark etmez: 2 tel.`],
          answer: `SPI ${SP_W} tel, I2C 2 tel`,
          verify: [[SP_W, 6, 0]],
        },
        {
          kind: 'hesap', diff: 1,
          q: '4 baytlık bir UID kaç farklı kimlik ayırt edebilir?',
          solution: ['4 bayt = 32 bit.', `2³² = ${big(UID_N)} farklı değer (≈ 4,3 milyar).`],
          answer: `${big(UID_N)}`,
          verify: [[UID_N, 256 ** 4, 0]],
        },
        {
          kind: 'kavram', diff: 1,
          q: 'SPI’de ana cihaz hangi cihazla konuşacağını nasıl seçer? CS’i HIGH olan bir cihaz o sırada ne yapar? Bu yöntem I2C’deki adreslemeden nasıl farklıdır?',
          solution: ['Konuşulacak cihazın CS (SS) hattı LOW yapılır; diğerlerininki HIGH kalır.', 'CS’i HIGH olan cihaz saat vuruşlarını yok sayar ve MISO hattını bırakır (yüksek empedans); böylece hat seçili cihaza kalır.', 'I2C’de seçim veri hattından gönderilen **adresle** yapılır (yazılımla); SPI’de **ayrı bir tel** ile (donanımla). SPI’de bu yüzden adres baytı ve ACK gerekmez ama her cihaz bir pin harcar.'],
          answer: 'CS LOW = seçili; HIGH olan cihaz susar ve MISO’yu bırakır; I2C adres, SPI ayrı tel kullanır.',
        },
        {
          kind: 'hesap', diff: 2,
          q: `SPI saati ${SP_HZ / 1e6} MHz’e ayarlı. Bir bayt kaç µs’de taşınır? SD karta ${SECTOR} baytlık bir blok en az ne kadar sürede gönderilir (komut ve bekleme süreleri hariç)?`,
          solution: [`Bayt = 8 vuruş: 8 / ${SP_HZ / 1e6} MHz = ${fmt(SP_BYTE_US, 0)} µs.`, `${SECTOR} bayt: ${SECTOR} · ${fmt(SP_BYTE_US, 0)} µs = ${SP_SECT_US} µs ≈ ${fmt(SP_SECT_US / 1000, 3)} ms.`, 'Gerçekte kartın yazma meşguliyeti ve komut baytları bunu birkaç katına çıkarır.'],
          answer: `${fmt(SP_BYTE_US, 0)} µs/bayt; ≥ ${SP_SECT_US} µs`,
          verify: [[SP_SECT_US, ((SECTOR * 8) / SP_HZ) * 1e6, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `SPI ${SP2_HZ / 1e6} MHz’te, I2C ise hızlı modda ${I2_HZ / 1e3} kHz’te çalışıyor. Bir baytın taşınma süreleri nedir, SPI kaç kat hızlıdır? (I2C’de bayt başına 9 vuruş: 8 veri + ACK)`,
          solution: [`SPI: 8 / ${SP2_HZ} s = ${fmt(SP2_US, 0)} µs.`, `I2C: 9 / ${I2_HZ} s = ${fmt(I2_US, 1)} µs.`, `Oran: ${fmt(I2_US, 1)} / ${fmt(SP2_US, 0)} = ${fmt(I2_US / SP2_US, 2)}.`],
          answer: `SPI ${fmt(SP2_US, 0)} µs, I2C ${fmt(I2_US, 1)} µs → ≈ ${fmt(I2_US / SP2_US, 1)} kat`,
          verify: [[I2_US / SP2_US, (9 * SP2_HZ) / (8 * I2_HZ), 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Bir kartın UID’si ${UID.map((b) => hex(b)).join(' ')}. Dersteki döngü (tek haneli baytların başına “0” ekleyerek) hangi dizgiyi üretir? “0” ekleyen satır silinirse dizgi ne olur, kaç karakter kalır?`,
          given: ['String(sayı, HEX) baştaki sıfırı yazmaz'],
          solution: [`0x${hex(UID[0])} ≥ 0x10 → "${hex(UID[0])}"; 0x${hex(UID[1])} < 0x10 → "0" + "${UID[1].toString(16).toUpperCase()}"; 0x${hex(UID[2])} → "${hex(UID[2])}"; 0x${hex(UID[3])} < 0x10 → "0" + "${UID[3].toString(16).toUpperCase()}".`, `Doğru dizgi: "${UID_GOOD}" (${UID_GOOD.length} karakter).`, `Satır silinirse: "${UID_BAD}" (${UID_BAD.length} karakter) — yetkili listedeki "${UID_GOOD}" ile asla eşleşmez.`],
          answer: `"${UID_GOOD}"; satırsız "${UID_BAD}" (${UID_BAD.length} karakter)`,
          verify: [[UID_BAD.length, 6, 0], [UID_GOOD.length, 2 * UID.length, 0]],
        },
        {
          kind: 'hesap', diff: 3,
          q: `SPI mod 0’da ana cihaz 0x${hex(X_M)} gönderirken yardımcı cihaz aynı anda 0x${hex(X_S)} gönderiyor (en yüksek bit önce). Her vuruşta MOSI ve MISO’da hangi bitler görülür? 8 vuruşun sonunda iki tarafın elinde hangi bayt vardır?`,
          solution: [`MOSI (0x${hex(X_M)} = ${bin(X_M)}): ${bin(X_M).split('').join(' ')}.`, `MISO (0x${hex(X_S)} = ${bin(X_S)}): ${bin(X_S).split('').join(' ')}.`, `Her vuruşta biri gider biri gelir: 8 vuruş sonra ana cihazın alış yazmacında 0x${hex(X_S)} (${X_S}), yardımcının yazmacında 0x${hex(X_M)} (${X_M}) vardır.`, 'Bu yüzden SPI “takas”tır: yalnız okumak isteyen ana cihaz da anlamsız bir bayt (ör. 0x00) göndermek zorundadır.'],
          answer: `Ana: 0x${hex(X_S)}, yardımcı: 0x${hex(X_M)} (takas)`,
          verify: [[parseInt(bin(X_S), 2), 60, 0]],
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Pasif RFID kartı pili olmadığı hâlde nasıl çalışır? Neden okuyucuya birkaç santimetre yaklaştırılması gerekir? RC522 125 kHz’lik bir kartı okuyabilir mi?',
          solution: ['Okuyucunun anteni 13,56 MHz’lik değişken bir manyetik alan üretir; karttaki bobinde indüksiyonla gerilim oluşur, çip bu enerjiyle çalışır (transformatörün birincil–ikincil sargısı gibi).', 'Aradaki hava boşluğu büyüdükçe bağlaşım hızla zayıflar; çipe yetecek enerji ancak yakında aktarılır → birkaç cm.', 'Kart, cevabını alanı yükleyerek (yük modülasyonu) geri yollar; UID böyle okunur.', 'RC522 yalnız 13,56 MHz kartları okur; 125 kHz’lik (eski giriş kartları, hayvan çipleri) kartlar farklı okuyucu ister.'],
          answer: 'Okuyucunun alanından indüksiyonla enerji alır; bağlaşım yakında yeterli; 125 kHz okunmaz.',
        },
        {
          kind: 'yorum', diff: 2,
          q: 'RFID okuyucu ve SD kart aynı SPI hattında. SD kart eklendikten sonra RFID okumaları bozuk geliyor (rastgele UID’ler) ve SD.begin bazen başarısız oluyor. Kodda her iki CS pini de `pinMode(…, OUTPUT)` yapılmış ama SD için CS’e hiç HIGH yazılmamış. Bu belirtiyi yorumla.',
          solution: ['Çıkış yapılan pin varsayılan LOW başlar → SD kartın CS’i sürekli LOW = SD kart sürekli seçili.', 'RFID ile konuşulurken SD kart da MISO’yu sürmeye çalışır; iki cihazın çıkışı aynı hatta çakışır, okunan bitler bozulur (rastgele UID).', 'Çözüm: setup’ta tüm CS pinlerini önce HIGH yap; her işlemde yalnız ilgili cihazın CS’i LOW olsun (kütüphaneler bunu kendi CS’i için yapar).', '**Beklenen ana noktalar:** CS varsayılanı, MISO çakışması, aynı anda tek cihaz seçili.'],
          answer: 'SD’nin CS’i sürekli LOW: MISO’da çakışma. Tüm CS’leri başta HIGH yap.',
        },
        {
          kind: 'kod', diff: 2,
          q: `Yetkili kartları tek tek ${c('||')} ile yazmak yerine bir dizide tutan ve okunan ${c('id')} dizgisini bu listede arayan kod parçasını yaz. Listeye kart eklemek nasıl kolaylaşır?`,
          solution: [`${c('const String YETKILI[] = {"DEADBEEF", "A35F1C0B", "5A07C30F"};')}`, `${c('const int N = sizeof(YETKILI) / sizeof(YETKILI[0]);')}`, `${c('bool izin = false; for (int i = 0; i < N; i++) if (id == YETKILI[i]) izin = true;')}`, `${c('if (izin) { /* kapıyı aç */ } else { /* reddet */ }')}`, 'Yeni kart yalnız diziye bir eleman eklenerek tanıtılır; N kendiliğinden güncellenir. Kalıcı ve değiştirilebilir liste için EEPROM ya da SD kart kullanılabilir.'],
          answer: 'Dizi + for döngüsüyle arama; sizeof ile eleman sayısı.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Okul kütüphanesi için kartlı giriş sistemi tasarla: RC522 ile kart okunacak, her geçiş SD karta tarih-saatle kaydedilecek, yeşil/kırmızı LED geri bildirim verecek. Pin planını (SPI ve CS’ler), besleme gerilimlerini ve güvenlik zaafını gerekçelendir.',
          solution: ['SPI ortak: SCK 13, MOSI 11, MISO 12. CS: RC522 → 10, SD → 4. RC522 RST → 9. LED’ler 7 ve 6 (dirençli).', 'Saat: DS3231 I2C’de (A4/A5); SPI ile çakışmaz.', 'Besleme: RC522 3,3 V (5 V bozar); SD modülü çoğunlukla regülatörlü 5 V; GND’ler ortak.', 'Akış: kart → UID dizgisi → yetki listesi → LED → SD’ye “tarih,saat,UID,sonuç” satırı → dosyayı kapat.', 'Güvenlik: UID kopyalanabilir; yüksek güvenlik için şifreli sektörlü kartlar ya da PIN ile ikinci doğrulama. Kütüphane için UID yeterli kabul edilebilir.', '**Değerlendirme:** ortak hatlar + ayrı CS, 3,3 V, kayıt formatı, güvenlik notu.'],
          answer: 'Ortak SPI, CS 10 (RFID) ve 4 (SD), RTC I2C’de; RC522 3,3 V; UID kopyalanabilir uyarısı.',
        },
      ],
    },

    // ================================================================ 9.4
    {
      id: 'l9-kayit',
      intro: [
        { h: 'Ölç – zaman damgası – kaydet' },
        { p: 'Başında kimse olmayan bir ölçüm sisteminin verisini kaybetmemesi için kartın kendi belleğine yazması gerekir. Uno’nun EEPROM’u yalnız 1024 bayttır; **SD kart** ise gigabaytlarca yer sunar, **SPI** ile bağlanır (SCK 13, MOSI 11, MISO 12, ders devresinde CS 4) ve **FAT** dosya sistemi sayesinde dosyalar bilgisayarda doğrudan açılır.' },
        { list: ['`SD.begin(CS)`: kartı başlatır; yoksa false döner.', '`SD.open("veri.csv", FILE_WRITE)`: dosya yoksa oluşturur, varsa **sonuna ekler**.', '`f.print(…)` aynı satıra yazar, `f.println(…)` satırı bitirir (sonuna \\r\\n ekler).', '`f.close()` (ya da `flush()`): ara bellekteki veriyi karta işler.'] },
        { code: 'zaman_ms,deger\n1000,412\n2000,415\n3000,409' },
        { p: '**CSV** (virgülle ayrılmış değerler) düz yazıdır: her karakter 1 bayt tutar, ilk satır başlıktır ve dosya E-Tablolar’da doğrudan grafiğe dönüşür.' },
        { formula: 'boyut = satır sayısı × satır başına bayt      satır/gün = 86 400 / aralık (s)', where: 'Ör. 10 s’de bir 20 baytlık satır, 30 günde 259 200 satır ≈ 5,2 MB.' },
        { p: '`millis()` kart açıldığından beri geçen milisaniyeyi verir; elektrik gidince sıfırlanır ve 32 bitlik olduğu için ≈ 49,7 günde başa döner. Gerçek tarih-saat için kendi pili ve sıcaklık dengeli kristali olan **DS3231** gibi bir **RTC** (I2C, 0x68) kullanılır; ±2 ppm’lik doğrulukla yılda yaklaşık bir dakika sapar.' },
        { box: 'mistake', text: 'Başlığı her açılışta yeniden yazmak (FILE_WRITE ekler; `SD.exists` ile sor), dosyayı kapatmamak (güç kesilince son satırlar kaybolur), uzun dosya adı kullanmak (SD kütüphanesi 8 + 3 karakterlik adları açar). Uno’da `deger * 100` gibi çarpımlar 32 767’yi aşınca taşar: `100L` yaz.' },
        { recap: ['SD = SPI + FAT; FILE_WRITE sonuna ekler.', 'Her yazmadan sonra close/flush.', 'CSV: her karakter 1 bayt, println +2 bayt.', 'millis sıfırlanır ve ≈ 49,7 günde döner; tarih için RTC.', 'Büyük çarpımlarda long.'] },
      ],
      questions: [
        {
          kind: 'hesap', diff: 1,
          q: `Kaydedici ${D1_P} saniyede bir satır yazıyor. Bir günde kaç satır oluşur?`,
          solution: [`Bir gün = 24 · 60 · 60 = 86 400 s.`, `86 400 / ${D1_P} = ${big(D1_ROWS)} satır.`, `Denetim: saatte 3600 / ${D1_P} = ${3600 / D1_P} satır; 24 saatte ${3600 / D1_P} · 24 = ${big((3600 / D1_P) * 24)}.`],
          answer: `${big(D1_ROWS)} satır`,
          verify: [[D1_ROWS, (3600 / D1_P) * 24, 0]],
        },
        {
          kind: 'hesap', diff: 1,
          q: `Kart ${c(`${D2_ROW}`)} satırını ${c('println')} ile yazdı. Bu satır dosyada kaç bayt tutar?`,
          solution: [`Zaman "3600000": 7 karakter; virgül: 1; değer "1023": 4.`, `Satır sonu \\r\\n: 2.`, `Toplam: 7 + 1 + 4 + 2 = ${D2_B} bayt.`],
          answer: `${D2_B} bayt`,
          verify: [[D2_B, 7 + 1 + 4 + 2, 0]],
        },
        {
          kind: 'kavram', diff: 1,
          q: 'Dersteki program her satırdan sonra dosyayı kapatıp bir sonraki turda yeniden açıyor. Dosyayı bir kez açıp hiç kapatmamak daha hızlı olurdu; neden bu yol seçildi?',
          solution: ['Yazılanlar önce kütüphanenin ara belleğinde (512 baytlık blok) bekler; karta ancak blok dolunca ya da `close()`/`flush()` çağrılınca işlenir.', 'Güç beklenmedik anda kesilirse karta işlenmemiş satırlar kaybolur; dosya sistemi bilgisi (dosya boyu) da güncellenmemiş olabilir.', 'Her satırdan sonra kapatmak biraz yavaştır ama en fazla bir satır kaybedilir. Orta yol: dosyayı açık tutup belirli aralıklarla `flush()` çağırmak.', '**Beklenen ana noktalar:** ara bellek, güç kesintisi, hız–güvenlik dengesi.'],
          answer: 'Veri ara bellekte bekler; close/flush olmadan güç kesilirse kaybolur. Güvenlik için.',
        },
        {
          kind: 'hesap', diff: 2,
          q: `Bir hava istasyonu ${D3_P} saniyede bir ortalama ${D3_B} baytlık satır yazıyor. ${D3_DAYS} günde dosya kaç MB olur? (1 MB = 10⁶ bayt) 8 GB’lık kart kaç yıl yeter?`,
          solution: [`Satır: ${D3_DAYS} · 86 400 / ${D3_P} = ${big(D3_ROWS)}.`, `Boyut: ${big(D3_ROWS)} · ${D3_B} = ${big(D3_ROWS * D3_B)} bayt ≈ ${fmt(D3_MB, 2)} MB.`, `8 GB = 8000 MB → ≈ ${big(8000 / D3_MB)} yıl: kapasite sorun değildir, asıl sınır pil ve kart ömrüdür.`],
          answer: `≈ ${fmt(D3_MB, 1)} MB/yıl`,
          verify: [[D3_MB, (D3_DAYS * 24 * 120 * D3_B) / 1e6, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Sensör değeri ${D4_V}. ${c('deger * 100 / 1023')} gerçek Uno’da (16 bitlik int) kaç çıkar? Doğru sonuç kaç olmalıdır, nasıl düzeltilir?`,
          given: [`deger = ${D4_V}`, 'int: −32 768 … 32 767'],
          solution: [`Ara çarpım: ${D4_V} · 100 = ${big(D4_RAW)} > 32 767 → taşar.`, `Sarma: ${big(D4_RAW)} − 65 536 = ${big(D4_WRAP)}.`, `${big(D4_WRAP)} / 1023 = ${fmt(D4_WRAP / 1023, 2)} → ${D4_BAD}.`, `Doğrusu: ${big(D4_RAW)} / 1023 ≈ ${fmt(D4_RAW / 1023, 2)} → ${D4_OK}. Düzeltme: ${c('deger * 100L / 1023')}.`],
          answer: `Uno ${D4_BAD} verir; doğrusu ${D4_OK} (100L kullan).`,
          verify: [[D4_BAD, 4, 0], [D4_OK, 68, 0]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `${c('millis()')} 32 bitlik işaretsiz bir sayaçtır. Kaç gün sonra sıfıra döner? Bir kaydedicinin 60 gün kesintisiz çalışması gerekiyorsa bu ne anlama gelir?`,
          solution: ['En büyük değer 2³² − 1 ms ≈ 4 294 967 296 ms.', `Güne çevir: 4 294 967 296 / 86 400 000 ≈ ${fmt(MILLIS_D, 2)} gün.`, `60 gün > ${fmt(MILLIS_D, 1)} gün: zaman sütunu bir kez başa döner. ${c('millis() - son')} biçimindeki aralık hesapları yine doğru çalışır, ama mutlak zaman damgası olarak millis kullanılamaz → RTC gerekir.`],
          answer: `≈ ${fmt(MILLIS_D, 1)} gün; 60 günlük kayıtta RTC şart.`,
          verify: [[MILLIS_D, 49.71, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: `Bir kartın saat kaynağı ${D6_PPM1} ppm hatalı olsun; DS3231 ise ±${D6_PPM2} ppm. ${D6_DAYS} günlük bir kayıtta her biri en fazla kaç saniye sapar? Hangisi zaman damgası için uygundur?`,
          given: ['1 ppm = milyonda 1'],
          solution: [`${D6_DAYS} gün = ${big(D6_S)} s.`, `${D6_PPM1} ppm: ${big(D6_S)} · ${D6_PPM1} / 10⁶ ≈ ${fmt(D6_E1, 1)} s (≈ ${fmt(D6_E1 / 60, 1)} dk).`, `${D6_PPM2} ppm: ${big(D6_S)} · ${D6_PPM2} / 10⁶ ≈ ${fmt(D6_E2, 2)} s.`, `DS3231 ${fmt(D6_E1 / D6_E2, 0)} kat daha doğrudur ve güç kesilince de çalışmaya devam eder.`],
          answer: `≈ ${fmt(D6_E1, 0)} s ve ≈ ${fmt(D6_E2, 1)} s; DS3231 uygun.`,
          verify: [[D6_E1, 129.6, 0.001], [D6_E2, 5.184, 0.001]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Bir haftalık `veri.csv` dosyasını açtığında şunları görüyorsun: zaman sütunu 86 400 000 civarından birden 1500’e düşmüş ve tam o noktada `zaman_ms,deger` başlık satırı yeniden geçiyor. Ne olmuştur? Kayıt sistemini nasıl iyileştirirsin?',
          solution: ['Kart yeniden başlamış (güç kesintisi, reset ya da brown-out): millis sıfırdan saymaya başlamış.', 'setup() yeniden çalıştığı ve FILE_WRITE sonuna eklediği için başlık satırı dosyanın ortasına bir kez daha yazılmış.', 'İyileştirme 1: başlığı yalnız dosya yokken yaz (`if (!SD.exists("veri.csv"))`).', 'İyileştirme 2: zaman damgasını RTC’den al (tarih-saat), böylece reset sonrası zaman kesintisiz kalır; reset olayını ayrı bir satırla işaretle.', '**Beklenen ana noktalar:** reset teşhisi, FILE_WRITE ekleme davranışı, exists, RTC.'],
          answer: 'Kart resetlenmiş; başlık yalnız dosya yokken yazılmalı, zaman RTC’den alınmalı.',
        },
        {
          kind: 'kod', diff: 2,
          q: `Dersteki ${c('setup()')} bölümünü, başlık satırını yalnız dosya **yokken** yazacak şekilde yeniden yaz. Kart başlatılamazsa ne yapılmalı?`,
          solution: [`${c('if (!SD.begin(CS)) { Serial.println("SD kart baslatilamadi"); while (true) { } }')}`, `${c('if (!SD.exists("veri.csv")) {')}`, `${c('  File f = SD.open("veri.csv", FILE_WRITE); f.println("zaman_ms,deger"); f.close(); }')}`, 'Kart yoksa döngüde beklemek (ya da bir LED’i yakıp söndürmek) yanlış veriyle devam etmekten iyidir.'],
          answer: 'SD.exists ile sor; yoksa başlığı yaz ve kapat.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Pille çalışan, bir tarlada 3 ay kalacak bir toprak nemi kaydedicisi tasarla: ölçüm aralığı, dosya biçimi ve adı, zaman damgası, veri kaybına ve dosya boyutuna karşı önlemler. Her kararını kısa bir hesapla destekle.',
          solution: ['Aralık: nem yavaş değişir; 10 dakikada bir ölçüm yeter → günde 144, 90 günde 12 960 satır.', 'Biçim: CSV, ad 8+3 kuralına uygun (ör. `TARLA01.CSV`); satır “2026-05-01 10:20,412” ≈ 22 bayt → 12 960 · 22 ≈ 0,29 MB: boyut sorun değil.', 'Zaman: DS3231 RTC (millis 49,7 günde döner ve resetle sıfırlanır; 3 ayda ±2 ppm ≈ 16 s sapma).', 'Veri kaybı: her satırdan sonra close; başlığı yalnız dosya yokken yaz; ayda bir yeni dosya da açılabilir.', 'Enerji: ölçümler arasında uyku modu, sensörü yalnız ölçerken beslemek. **Değerlendirme:** aralık–boyut hesabı, RTC gerekçesi, dosya adı kuralı, close, güç.'],
          answer: '10 dk aralık, CSV (8+3 ad), RTC damgası, her satırda close; ≈ 0,3 MB/3 ay.',
        },
      ],
    },

    // ================================================================ 9.5
    {
      id: 'l9-kablosuz',
      intro: [
        { h: 'nRF24L01: kartlar arası radyo' },
        { p: 'nRF24L01, Wi-Fi ile aynı **2,4 GHz** bandında çalışan ucuz bir radyo modülüdür; karta **SPI** ile bağlanır ve **3,3 V** ile beslenir. Bir paket en fazla **32 bayt** veri taşır. Verici ile alıcının iki ayarı tutmalıdır: **kanal** (frekans) ve **adres** (pipe, dersteki `"00001"` gibi 5 baytlık ad).' },
        { formula: 'f = 2400 MHz + kanal', where: 'Kanal 0–125; RF24 kütüphanesi ayarlanmazsa 76. kanalı (2476 MHz) kullanır.' },
        { p: 'Paket öntakı (1 bayt), adres (5 bayt), 9 bitlik kontrol alanı, veri ve **CRC** (denetim sayısı, 2 bayt) içerir. Alıcı CRC’yi hesaplar; tutarsa kısa bir **ACK** (onay) yollar. Verici ACK gelmezse paketi yeniden gönderir (varsayılan en çok 15 kez); yine gelmezse `radio.write(…)` false döner. Radyo türleri bilmez, yalnız **bayt** taşır: iki taraf aynı türü (`int16_t` gibi boyutu belli) kullanmalıdır.' },
        { table: { head: ['Rol', 'Kurulum', 'Döngüde'], rows: [['Verici', '`openWritingPipe(adres)`, `stopListening()`', '`radio.write(&veri, sizeof(veri))`'], ['Alıcı', '`openReadingPipe(0, adres)`, `startListening()`', '`if (radio.available()) radio.read(&veri, sizeof(veri))`']] } },
        { h: 'IoT katmanları' },
        { steps: ['**Algıla:** sensör ölçer.', '**İlet:** nRF24, LoRa, Bluetooth, Wi-Fi.', '**Topla:** ağ geçidi verileri internete taşır.', '**Göster / karar ver:** uygulama, panel, otomasyon.'] },
        { table: { head: ['Teknoloji', 'Tipik menzil', 'Hız', 'Güç'], rows: [['nRF24', '≈ 100 m (açık alan)', '250 kbit/s – 2 Mbit/s', 'düşük'], ['BLE', '10–50 m', '≈ 1 Mbit/s', 'çok düşük'], ['Wi-Fi', 'ev içi', 'Mbit/s’ler', 'yüksek'], ['LoRa', 'kilometreler', 'kbit/s', 'çok düşük']] } },
        { box: 'mistake', text: 'Alıcıda `startListening()` unutmak, adres ya da kanalı farklı yazmak (verici “alici yok” yazar), farklı kartlarda `int` boyutunu karıştırmak (Uno 2, ESP32 4 bayt). Modülü 5 V’a bağlamak bozar; gönderimdeki anlık akım için VCC–GND arasına 10–100 µF kondansatör konur.' },
        { recap: ['2,4 GHz, SPI, 32 bayt, f = 2400 + kanal.', 'Aynı kanal + aynı adres.', 'CRC + ACK + yeniden deneme; write sonucu teslimi bildirir.', 'Bayt taşınır: tür boyutları aynı olmalı.', 'Algıla → ilet → topla → göster.'] },
      ],
      questions: [
        {
          kind: 'hesap', diff: 1,
          q: `İki kartta da ${c(`radio.setChannel(${RF_CH})`)} yazıldı. Modüller hangi frekansta haberleşir?`,
          solution: [`f = 2400 + ${RF_CH} = ${RF_F} MHz = ${fmt(RF_F / 1000, 3)} GHz.`, 'Bu frekans Wi-Fi’nin 1–11. kanallarının (üst kenar ≈ 2473 MHz) üstündedir; yalnız 12–13. Wi-Fi kanallarıyla kısmen çakışabilir.', 'Dikkat: 2,4 GHz ISM bandı 2483,5 MHz’te biter; kanal 84 ve üstü (ör. 100 → 2500 MHz) çoğu ülkede yasal bandın dışındadır.'],
          answer: `${RF_F} MHz`,
          verify: [[RF_F, 2480, 0]],
        },
        {
          kind: 'hesap', diff: 1,
          q: '32 baytlık bir pakete 4 baytlık `float` ölçümlerden kaç tane sığar?',
          solution: [`32 / 4 = ${RF_FLOATS}.`, 'Bir paketle 8 farklı ölçüm (ör. 8 sensörün sıcaklığı) gönderilebilir.'],
          answer: `${RF_FLOATS}`,
          verify: [[RF_FLOATS, 8, 0]],
        },
        {
          kind: 'kavram', diff: 1,
          q: 'ACK nedir? `radio.write(…)` false döndürdüğünde ne anlarsın, neyi anlayamazsın?',
          solution: ['ACK, alıcının sağlam (CRC’si tutan) paketi aldığını vericiye bildiren kısa onay paketidir.', 'Verici ACK gelmezse belirli sayıda yeniden dener; hiçbiri onaylanmazsa write false döner: paketin karşıya ulaştığına dair onay yoktur.', 'Anlayamadığın: sorunun nedeni (adres/kanal farkı, alıcının dinlemiyor olması, mesafe, besleme). Ayrıca nadiren paket ulaşıp yalnız ACK kaybolmuş olabilir.', '**Beklenen ana noktalar:** onay, yeniden deneme, false = onay yok.'],
          answer: 'ACK = alındı onayı; false = onay gelmedi (neden bilinmez).',
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Bir sensör kartı her pakette kimlik (`int16_t`, 2 bayt), sıcaklık (`float`), nem (`float`) ve pil yüzdesi (`uint8_t`, 1 bayt) gönderiyor. Bir ölçüm kaç bayt tutar (Uno’da)? 32 baytlık pakete kaç ölçüm sığar?',
          solution: [`Bir ölçüm: 2 + 4 + 4 + 1 = ${RF_ST} bayt (Uno’da yapı içinde boşluk/hizalama eklenmez).`, `32 / ${RF_ST} = ${fmt(32 / RF_ST, 2)} → ${RF_FIT} ölçüm.`, `${RF_FIT} ölçüm ${RF_FIT * RF_ST} bayt; kalan ${32 - RF_FIT * RF_ST} bayt bir ölçüme yetmez.`, 'Not: 32 bitlik işlemcilerde (ESP32) derleyici hizalama için boşluk ekleyebilir; iki tarafta aynı yapı boyutu denetlenmelidir.'],
          answer: `${RF_ST} bayt; ${RF_FIT} ölçüm`,
          verify: [[RF_FIT, 2, 0], [RF_ST, 11, 0]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Varsayılan pakette öntakı 1 bayt, adres 5 bayt, kontrol 9 bit, veri 32 bayt, CRC 2 bayttır. Paket kaç bittir ve 2 Mbit/s hızda havada kaç µs kalır?`,
          solution: [`Bit: 8 + 40 + 9 + 256 + 16 = ${RF_BITS}.`, `2 Mbit/s’de bir bit 0,5 µs: ${RF_BITS} · 0,5 = ${fmt(RF_US_2M, 1)} µs.`, `1 Mbit/s’de ${RF_BITS} µs, 250 kbit/s’de ${RF_BITS * 4} µs olurdu.`],
          answer: `${RF_BITS} bit; ≈ ${fmt(RF_US_2M, 1)} µs`,
          verify: [[RF_US_2M, 164.5, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Dersteki verici her pakette yalnız bir `int` (2 bayt) gönderiyor; kütüphane sabit 32 baytlık veri alanı kullandığı için kalan baytlar boş gidiyor. Paketteki bitlerin yüzde kaçı gerçekten bilgidir? Paket 32 bayt veriyle tam doldurulsaydı oran ne olurdu?',
          fig: rfPlot,
          given: [`paket = ${RF_BITS} bit`],
          solution: [`Yararlı bit: 2 · 8 = 16.`, `Oran: 16 / ${RF_BITS} ≈ %${fmt(RF_USE_INT, 2)}.`, `Tam dolu: 256 / ${RF_BITS} ≈ %${fmt(RF_USE_FULL, 1)}.`, 'Yorum: küçük veri gönderirken birkaç ölçümü bir pakette toplamak ya da dinamik veri uzunluğu kullanmak hem süreyi hem enerjiyi azaltır.'],
          answer: `≈ %${fmt(RF_USE_INT, 1)}; tam dolu ≈ %${fmt(RF_USE_FULL, 1)}`,
          verify: [[RF_USE_INT, 4.863, 0.002], [RF_USE_FULL, 77.81, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: '2,4 GHz’lik bir radyo dalgasının dalga boyu kaç santimetredir? Basit bir çeyrek dalga anten yaklaşık kaç cm olur? (c = 3 · 10⁸ m/s)',
          solution: ['λ = c / f.', `λ = 3 · 10⁸ / 2,4 · 10⁹ = 0,125 m = ${fmt(RF_LAMBDA, 1)} cm.`, `Çeyrek dalga: ${fmt(RF_LAMBDA, 1)} / 4 ≈ ${fmt(RF_QW, 1)} cm. Modüllerdeki kıvrımlı baskı devre anten bu boyuttadır.`],
          answer: `λ = ${fmt(RF_LAMBDA, 1)} cm; çeyrek dalga ≈ ${fmt(RF_QW, 1)} cm`,
          verify: [[RF_LAMBDA, 12.5, 0.001]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Verici seri portta sürekli “alici yok” yazıyor; alıcı kart açık ve seri portta “Hazir” görünüyor ama hiç “Alindi:” satırı yok. Adresler ikisinde de “00001”. Bu durumu yorumla; olası nedenleri ve sınama sırasını yaz.',
          solution: ['Hiç ACK gelmiyor ve alıcı da paket almıyor → radyo bağlantısı kurulamamış (yalnız ACK kaybı olsaydı alıcı paketleri görürdü).', '1) Alıcıda `startListening()` çağrılmış mı? Çağrılmazsa modül dinlemez.', '2) Kanal: bir tarafta `setChannel` farklı mı (ya da biri ayarlıyor, diğeri varsayılan 76’da mı)?', '3) Veri hızı/PA ayarları iki tarafta uyumlu mu; adres yazımı birebir aynı mı (5 bayt)?', '4) Donanım: 3,3 V besleme, VCC–GND kondansatörü, SPI kabloları (CE/CSN pinleri koddakilerle aynı mı), mesafe. **Beklenen ana noktalar:** ACK yok ↔ alıcı almıyor, dinleme, kanal, besleme.'],
          answer: 'Alıcı paket görmüyor: startListening, kanal/hız uyumu, CE/CSN pinleri ve 3,3 V + kondansatör kontrol edilir.',
        },
        {
          kind: 'kod', diff: 2,
          q: 'Dersteki vericiye uygun **alıcı** programının kurulum ve döngü bölümlerini yaz: gelen `int` değeri seri porta “Alindi: …” diye yazılsın, değer tek ise LED (pin 7) yansın, çift ise sönsün.',
          solution: [`${c('RF24 radio(9, 10); const byte adres[6] = "00001";')}`, `${c('void setup() { Serial.begin(9600); pinMode(7, OUTPUT); radio.begin(); radio.openReadingPipe(0, adres); radio.setPALevel(RF24_PA_MIN); radio.startListening(); }')}`, `${c('void loop() { if (radio.available()) { int veri; radio.read(&veri, sizeof(veri));')}`, `${c('Serial.print("Alindi: "); Serial.println(veri); digitalWrite(7, veri % 2 ? HIGH : LOW); } }')}`, 'Adres vericiyle aynı; alıcı aynı türde (int) okur; startListening unutulursa hiçbir şey alınmaz.'],
          answer: 'openReadingPipe + startListening; available → read → yaz; veri % 2 ile LED.',
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Bir akıllı sera sistemini IoT’nin dört katmanına (algıla, ilet, topla, göster/karar ver) yerleştir. Her katmanda hangi parça ya da yazılım görev alır?',
          solution: ['Algıla: toprak nemi, sıcaklık-nem (DHT22), ışık sensörleri; Arduino ölçer.', 'İlet: sensör kartları nRF24 ile serada bir merkez karta gönderir (kısa mesafe, düşük güç).', 'Topla: merkez kart (ör. ESP32) verileri Wi-Fi ile internete/sunucuya taşır (ağ geçidi), SD karta da yedekler.', 'Göster / karar ver: telefon uygulaması ya da panel grafikleri gösterir; kural “nem < eşik ise sula” röleyle pompayı çalıştırır.', '**Beklenen ana noktalar:** her katmanın doğru eşleşmesi, ağ geçidinin rolü.'],
          answer: 'Sensörler → nRF24 → ESP32 ağ geçidi → uygulama/otomasyon.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Üç sensör noktası var: ikisi eve yaklaşık 60 m, biri 1,5 km uzakta; her biri 10 dakikada bir 12 baytlık ölçüm gönderecek ve pille aylarca çalışmalı. Her nokta için iletim teknolojisini seç ve paket, güç ve güvenilirlik kararlarını gerekçelendir.',
          solution: ['60 m’deki noktalar: nRF24 (açık alanda ≈ 100 m menzil, çok ucuz). Gerekirse 250 kbit/s’ye düşürülerek menzil artırılır.', '1,5 km’deki nokta: nRF24 yetmez; **LoRa** (kilometrelerce menzil, çok düşük güç, düşük hız yeterli).', 'Paket: 12 bayt tek pakete sığar (32 bayt sınırı); kimlik + ölçümler + pil seviyesi; boyutu belli türler (int16_t).', 'Güç: ölçümler arasında kart ve radyo uykuda; günde 144 kısa gönderim.', 'Güvenilirlik: ACK + yeniden deneme; alınamazsa sonraki pakette tekrar gönder ya da yerelde biriktir; 3,3 V besleme + kondansatör. **Değerlendirme:** menzile göre seçim, paket boyutu, uyku, ACK.'],
          answer: '60 m → nRF24; 1,5 km → LoRa; tek pakette 12 bayt, uyku modu, ACK + yeniden deneme.',
        },
      ],
    },

    // ================================================================ 9.6
    {
      id: 'l9-wifi',
      intro: [
        { h: 'ESP32 ile Wi-Fi ve web sunucu' },
        { p: 'ESP32’nin içinde 2,4 GHz Wi-Fi radyosu vardır. `WiFi.begin(ağ, şifre)` bağlantıyı başlatır; program `WiFi.status()` değeri `WL_CONNECTED` olana kadar bekler. Bağlanınca erişim noktası karta bir **IP adresi** verir (ör. 192.168.4.10) ve aynı ağdaki telefonlar karta bu adresle ulaşır.' },
        { p: 'Tarayıcı **istemci**, kart **sunucu**dur. Tarayıcıya `http://192.168.4.10/ac` yazmak karta bir **HTTP GET** isteği yollar; `/ac` kısmı **yol**dur. Kart her yola bir işleyici fonksiyon bağlar ve yanıtı `server.send(kod, tür, içerik)` ile gönderir.' },
        { steps: ['`WebServer server(80);` — 80 numaralı portta (HTTP) sunucu.', '`server.on("/ac", ac);` — yola işleyici bağla.', '`server.begin();` — dinlemeye başla.', '`loop()` içinde `server.handleClient();` — kuyruktaki isteği işle.'] },
        { table: { head: ['Parça', 'Örnek: http://192.168.4.10/led?durum=1', 'Kartta'], rows: [['Sunucu (IP)', '192.168.4.10', '`WiFi.localIP()`'], ['Port', '80 (yazılmazsa)', '`WebServer server(80)`'], ['Yol', '/led', '`server.on("/led", …)`'], ['Sorgu', 'durum=1', '`server.arg("durum")` → "1"']] } },
        { table: { head: ['Kod', 'Anlamı'], rows: [['200', 'Tamam'], ['404', 'Yol bulunamadı (işleyici yok)'], ['500', 'Sunucu hatası']] } },
        { p: 'Yanıt türü: `text/html` sayfa, `text/plain` düz metin, `application/json` veri. **MQTT**’de ise cihazlar bir **aracıya (broker)** bağlanır; mesajlar **konulara** (ör. `ev/salon/sicaklik`) yayınlanır, ilgilenenler konuya **abone** olur. Filtrelerde `+` tam bir seviyenin yerini tutar, `#` (yalnız sonda) geri kalan her şeyi kapsar. `mqtt.loop()` gelen mesajları dağıtır.' },
        { box: 'mistake', text: '`handleClient()` çağırmamak ya da `loop()` içinde uzun `delay` kullanmak (istekler zaman aşımına düşer), işleyicide `server.send` unutmak (LED yanar ama tarayıcı yanıt alamaz), ağ adı/şifreyi yanlış yazmak (WL_CONNECTED hiç olmaz).' },
        { recap: ['WiFi.begin → WL_CONNECTED → IP.', 'İstemci ister, sunucu yanıtlar; her yol bir işleyici.', 'Adres = IP + port + yol + sorgu.', 'handleClient sık çağrılmalı.', '200 / 404 / 500.', 'MQTT: yayınla–abone ol, + ve #.'] },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: `Tarayıcıya ${c(URL)} yazıldı. İstek hangi IP’ye, hangi porta, hangi yola gider? Sorgu kısmı nedir ve kart bunu nasıl okur?`,
          solution: [`Sunucu: ${UP.ip}.`, `Port: açıkça yazılmış → ${UP.port} (yazılmasaydı HTTP’nin varsayılanı 80 olurdu).`, `Yol: ${UP.path} → kartta ${c(`server.on("${UP.path}", …)`)} ile bağlı işleyici çalışır.`, `Sorgu: ${UP.query} → ${c('server.arg("birim")')} "c" döndürür. Kartın sunucusu ${c(`WebServer server(${UP.port})`)} ile kurulmuş olmalıdır.`],
          answer: `${UP.ip}, port ${UP.port}, yol ${UP.path}, sorgu ${UP.query}`,
          verify: [[UP.port, 8080, 0]],
        },
        {
          kind: 'hesap', diff: 1,
          q: `Bir programın ${c('loop()')} bölümünde ${c('server.handleClient();')} ve ardından ${c(`delay(${W1_D * 1000});`)} var. Tarayıcı aynı anda ${W1_N} istek gönderiyor ve her ${c('handleClient')} çağrısı bir istek işliyor. Son yanıt en geç ne zaman gelir?`,
          solution: [`Her turda bir istek: ${W1_N} istek ${W1_N} tur ister.`, `En kötü durumda: ${W1_N} · ${fmt(W1_D, 1)} s = ${fmt(W1_T, 1)} s (işleme süresi ihmal).`, 'Kısa delay ile sayfa hızlı açılır; uzun delay her isteği o kadar geciktirir.'],
          answer: `≈ ${fmt(W1_T, 1)} s`,
          verify: [[W1_T, 0.6, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Evdeki ağın adresleri 192.168.4.0–192.168.4.255 (son sayı değişiyor, alt ağ maskesi 255.255.255.0). Bu ağda cihazlara verilebilecek en fazla kaç adres vardır? (İlk adres ağın kendisi, son adres yayın için ayrılır.)',
          solution: ['Son sayı 8 bit: 2⁸ = 256 değer.', 'Ağ adresi (.0) ve yayın adresi (.255) çıkarılır.', `256 − 2 = ${W2_HOSTS}; bunlardan biri de genelde modemin kendisidir (ör. .1).`],
          answer: `${W2_HOSTS} adres`,
          verify: [[W2_HOSTS, 254, 0]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Sıcaklığı ${W3_SCR} ekranda göstereceksin; her ekran ${W3_POLL} s’de bir güncel değeri istemeli. HTTP ile (her ekran kartı yoklar) kart saniyede kaç istek işler? MQTT ile kart sıcaklığı ${W3_POLL} s’de bir aracıya yayınlarsa kart saniyede kaç mesaj gönderir? Oran nedir?`,
          solution: [`HTTP: ${W3_SCR} ekran / ${W3_POLL} s = ${fmt(W3_HTTP, 0)} istek/s.`, `MQTT: 1 yayın / ${W3_POLL} s = ${fmt(W3_MQTT, 1)} mesaj/s; dağıtımı aracı yapar.`, `Oran: ${fmt(W3_HTTP, 0)} / ${fmt(W3_MQTT, 1)} = ${fmt(W3_HTTP / W3_MQTT, 0)} kat (ekran sayısı kadar).`],
          answer: `HTTP ${fmt(W3_HTTP, 0)} istek/s, MQTT ${fmt(W3_MQTT, 1)} mesaj/s → ${fmt(W3_HTTP / W3_MQTT, 0)} kat`,
          verify: [[W3_HTTP / W3_MQTT, W3_SCR, 0]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Kartın ${c('/veri')} yolu ${c(JSON_EX)} yanıtını veriyor. Bu yanıtın gövdesi kaç bayttır? Bir ekran 2 s’de bir sorarsa bir günde yalnız gövdeler kaç bayt (≈ kaç MB) eder?`,
          solution: [`Karakter sayısı: ${JSON_EX.length} (her ASCII karakter 1 bayt).`, `Günlük istek: 86 400 / 2 = ${big(W4_N)}.`, `Toplam: ${big(W4_N)} · ${JSON_EX.length} = ${big(W4_B)} bayt ≈ ${fmt(W4_B / 1e6, 2)} MB (HTTP başlıkları bunun birkaç katıdır).`],
          answer: `${JSON_EX.length} bayt; ≈ ${fmt(W4_B / 1e6, 2)} MB/gün`,
          verify: [[JSON_EX.length, 26, 0]],
        },
        {
          kind: 'hesap', diff: 3,
          q: `Bir programın ${c('loop()')} bölümünde ${c('handleClient()')} ve ${c(`delay(${W5_D * 1000})`)} var; tarayıcı ${W5_TO} s içinde yanıt gelmezse zaman aşımı veriyor. Aynı anda birkaç istek gelirse en kötü durumda kaçı zamanında yanıtlanır? Üçüncü isteğe ne olur?`,
          solution: [`n. istek en kötü durumda n · ${fmt(W5_D, 1)} s bekler.`, `n · ${fmt(W5_D, 1)} ≤ ${W5_TO} → n ≤ ${W5_MAX}.`, `Üçüncü istek: 3 · ${fmt(W5_D, 1)} = ${fmt(3 * W5_D, 1)} s > ${W5_TO} s → zaman aşımı.`, 'Çözüm: delay yerine millis ile zamanlama; loop her turda hızlıca handleClient çağırmalı.'],
          answer: `${W5_MAX} istek; üçüncü (${fmt(3 * W5_D, 1)} s) zaman aşımına düşer.`,
          verify: [[W5_MAX, 2, 0]],
        },
        {
          kind: 'kavram', diff: 2,
          q: `Konular: ${MQ_T.map((t) => c(t)).join(', ')}. Filtreler: ${MQ_F.map((f) => c(f)).join(', ')}. Her filtre hangi konuları yakalar? Kuralları açıklayarak cevapla.`,
          solution: ['Kural: konu seviyeleri / ile ayrılır; `+` tam bir seviye, `#` sonda geri kalan her şey; `#` yoksa seviye sayısı eşit olmalı.', ...MQ_F.map((f, i) => `${c(f)} → ${MQ_HITS[i].length ? MQ_HITS[i].map((t) => c(t)).join(', ') : 'hiçbiri'} (${MQ_HITS[i].length} konu).`), '`ev/salon/lamba/durum` 4 seviyeli olduğu için `ev/+/sicaklik` gibi 3 seviyeli filtrelere takılmaz; `ev/salon/#` ise onu da kapsar.'],
          answer: MQ_F.map((f, i) => `${f}: ${MQ_HITS[i].length}`).join('; '),
          verify: MQ_F.map((f, i) => [MQ_HITS[i].length, MQ_HITS_REF[i], 0]),
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Üç öğrenci üç farklı belirti bildiriyor: (A) seri portta noktalar hiç bitmiyor; (B) IP görünüyor, `/ac` çalışıyor ama `/durum` adresinde “404” çıkıyor; (C) `/ac`’a tıklayınca LED yanıyor ama tarayıcı sonsuza dek “yükleniyor” diyor. Her belirtiyi yorumla ve nedenini yaz.',
          solution: ['A: WiFi.status() hiç WL_CONNECTED olmuyor → ağ adı ya da şifre yanlış (büyük-küçük harf dahil) veya ağ menzil dışında; program server.begin satırına ulaşmıyor.', 'B: bağlantı ve sunucu çalışıyor; `/durum` yoluna `server.on` ile işleyici bağlanmamış → 404. Çözüm: işleyici ekle ya da onNotFound tanımla.', 'C: işleyici çalışıyor (LED yandı) ama `server.send(…)` çağrılmamış; tarayıcıya yanıt gitmiyor. (Ya da işleyici bittikten sonra loop uzun delay’de takılıyor.)', '**Beklenen ana noktalar:** bağlantı katmanı, yol eşlemesi, yanıt gönderme ayrımı.'],
          answer: 'A: ağ/şifre; B: yol bağlı değil (404); C: server.send yok.',
        },
        {
          kind: 'kod', diff: 2,
          q: `LED’i (GPIO 23) söndüren ${c('/kapa')} işleyicisini yaz, sunucuya bağla ve tarayıcıya kısa bir HTML yanıtı gönder. ${c('loop()')} içinde ne bulunmalıdır?`,
          solution: [`${c('void kapa() { digitalWrite(23, LOW); server.send(200, "text/html", "<p>LED kapali</p><a href=\\"/\\">Geri</a>"); }')}`, `${c('setup()')} içinde, ${c('server.begin();')} satırından önce: ${c('server.on("/kapa", kapa);')}`, `${c('void loop() { server.handleClient(); }')} — uzun delay olmadan.`, 'İşleyici hem işi yapar hem yanıt verir; yanıt olmazsa tarayıcı bekler.'],
          answer: 'kapa(): LOW + server.send(200, …); server.on("/kapa", kapa); loop’ta handleClient.',
        },
        {
          kind: 'kod', diff: 3,
          q: `Sayfadaki JavaScript ${c('fetch("/veri")')} ile kartın sıcaklık ve LED durumunu almak istiyor. Kartta ${c('/veri')} yoluna ${c('{"sicaklik":24.5,"led":1}')} biçiminde **JSON** döndüren işleyiciyi yaz. Yanıt türü neden önemlidir?`,
          solution: [`${c('void veri() { float t = olcSicaklik(); int led = digitalRead(23);')}`, `${c('String j = "{\\"sicaklik\\":" + String(t, 1) + ",\\"led\\":" + String(led) + "}";')}`, `${c('server.send(200, "application/json", j); }')}  ve  ${c('server.on("/veri", veri);')}`, 'Tür `application/json` olunca tarayıcı ve fetch içeriği veri olarak tanır (`res.json()`), HTML olarak göstermeye çalışmaz. Tırnaklar C dizgisinde \\" ile kaçırılır; sayı biçimi (String(t, 1)) ondalık noktası kullanır, JSON da nokta ister.'],
          answer: 'String ile JSON kur, server.send(200, "application/json", j).',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'ESP32 ile ev içinde kullanılacak bir **akıllı priz** tasarla: telefondan aç/kapa, durumu görme, birden çok ekranda canlı durum ve elektrik kesildikten sonra güvenli açılış. HTTP mi MQTT mi (ya da ikisi)? Yolları/konuları, röle bağlantısını ve güvenlik önlemlerini gerekçelendir.',
          solution: ['Donanım: ESP32 → röle modülü (yük NO–COM, ayrı ve yalıtılmış güç katı); şebeke kısmı uzman işidir, kutulu ve sigortalı.', 'Yerel kontrol için HTTP: `/ac`, `/kapa`, `/durum` (JSON) yolları; her işleyici server.send ile yanıt verir.', 'Çok ekran için MQTT: kart `ev/priz1/durum` konusuna durum değişince yayınlar, `ev/priz1/komut` konusuna abone olur; ekranlar `ev/+/durum` ile tüm prizleri izler.', 'Açılış: setup’ta röle **kapalı** başlar (aktif-LOW ise önce HIGH); son durum istenirse kalıcı bellekten okunur ama varsayılan güvenli = kapalı.', 'Güvenlik: Wi-Fi şifresi, yerel ağ dışına açmamak, komutlarda basit bir anahtar/doğrulama; loop’ta delay yok (handleClient + mqtt.loop). **Değerlendirme:** HTTP/MQTT gerekçesi, yollar ve konular, güvenli başlangıç, erişim güvenliği.'],
          answer: 'HTTP (yerel komut) + MQTT (çok ekran); röle kapalı başlar; şifre ve yerel ağ sınırı.',
        },
      ],
    },
  ],
};
