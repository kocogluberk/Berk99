// Soru Bankası — Seviye 31: Mikroişlemciler ve gömülü sistemler (üniversite)
// Bütün sayılar aşağıdaki sabitlerden kodla hesaplanır; metinler şablonla bu değerleri kullanır.
const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',').replace('-', '−');
const bin8 = (v) => (v & 0xff).toString(2).padStart(8, '0').replace(/(....)(....)/, '$1 $2');
const hex2 = (v) => `0x${(v & 0xff).toString(16).toUpperCase().padStart(2, '0')}`;
const ones = (v) => (v & 0xff).toString(2).split('').filter((c) => c === '1').length;

const F_CPU = 16e6;
const VCC = 5;
const R_OUT = 25; // Ω, ders modeli (31.1)
const R_PU = 35; // kΩ, ders modeli
const V_IL = 0.3 * VCC;
const V_IH = 0.6 * VCC;

// ---------------------------------------------------------------- 31.1 port
const P_A0 = 0b10010110;
const P_A1 = P_A0 | (1 << 0) | (1 << 5);
const P_B0 = 0b11001010;
const P_B1 = P_B0 | (1 << 4) | (1 << 1);
const P_B2 = P_B1 & ~(1 << 6) & 0xff;
const P_B3 = P_B2 ^ (1 << 0);
const LED_R = 220;
const LED_VF = 2.0;
const I_LED = (VCC - LED_VF) / (LED_R + R_OUT); // A
const V_LED_PIN = VCC - I_LED * R_OUT;
const R_SENS = 18; // kΩ
const V_SENS = (VCC * R_SENS) / (R_SENS + R_PU);
const R_LOW_MAX = (R_PU * V_IL) / (VCC - V_IL); // kΩ
const R_LOAD = 150;
const I_LOAD = VCC / (R_LOAD + R_OUT);
const V_LOAD = VCC - I_LOAD * R_OUT;
const P_PIN = I_LOAD ** 2 * R_OUT;
const V_MEAS = 1.111;
const R_PU_EST = (10 * (VCC - V_MEAS)) / V_MEAS; // kΩ
const N_LED8 = 8;
const I_GROUP = N_LED8 * I_LED;
// röle sürücü tasarımı
const I_RELAY = 0.07;
const BETA_F = 10;
const I_B = I_RELAY / BETA_F;
const V_PIN_B = VCC - I_B * R_OUT;
const R_B = (V_PIN_B - 0.7) / I_B;

// ---------------------------------------------------------------- 31.2 zamanlayıcı
const ocrSq = (N, f) => F_CPU / (2 * N * f) - 1;
const OCR_2K = ocrSq(8, 2000);
const T2_OVF = (1024 * 256) / F_CPU; // s
const OCR_1S = F_CPU / 256 - 1;
const T1_MAX = (N) => (65536 * N) / F_CPU;
const OCR_2S = (2 * F_CPU) / 1024 - 1;
const T_LOOP = 2 * 500 + 7 * 4; // µs
const ERR_LOOP = (T_LOOP - 1000) / 1000;
const DAY = 86400;
const DRIFT_XTAL = 50e-6 * DAY;
const DRIFT_CER = 0.005 * DAY;
const IR_F = 38000;
const IR_OCR1 = ocrSq(1, IR_F);
const IR_OCR1R = Math.round(IR_OCR1);
const IR_F1 = F_CPU / (2 * 1 * (1 + IR_OCR1R));
const IR_OCR8 = ocrSq(8, IR_F);
const IR_OCR8R = Math.round(IR_OCR8);
const IR_F8 = F_CPU / (2 * 8 * (1 + IR_OCR8R));
const FPWM = F_CPU / (64 * 256);
const FPWM_OCR = 63;
const FPWM_D = (FPWM_OCR + 1) / 256;
const F3K = 3000;
const OCR_3K = ocrSq(8, F3K);
const OCR_3KR = Math.round(OCR_3K);
const F_3K_REAL = F_CPU / (2 * 8 * (1 + OCR_3KR));
const MILLIS_DAYS = 2 ** 32 / 1000 / DAY;

// ---------------------------------------------------------------- 31.3 kesme
const ISR_F = 5000;
const ISR_T = 30e-6;
const ISR_LOAD = ISR_F * ISR_T;
const CYC = 4 + 3 + 2 * 12;
const T_CYC = 1 / F_CPU;
const T_RESP = CYC * T_CYC;
const PR3 = 3;
const ED3 = 4;
const BOUNCE_MS = 3;
const TAU_DB = 5 * BOUNCE_MS; // ms
const R_DB = 47; // kΩ
const C_DB = TAU_DB / R_DB; // µF (ms / kΩ = µF)
const TAU6 = 10; // ms
const T_FALL = TAU6 * Math.log(VCC / V_IL);
const TB7 = 2; // ms
const TAU7_MIN = TB7 / Math.log(VCC / (VCC - V_IH));
const INT0_F = 10000;
const INT0_T = 20e-6;
const TMR_F = 1000;
const TMR_T = 50e-6;
const LOAD12 = INT0_F * INT0_T + TMR_F * TMR_T;
const LAT12 = 50 + 2; // µs

// ---------------------------------------------------------------- 31.4 ADC
const LSB5 = VCC / 1024;
const LSB11 = 1.1 / 1024;
const V3 = 2.0;
const CODE3F = Math.floor((V3 * 1024) / VCC);
const CODE3R = Math.round((V3 * 1024) / VCC);
const CODE4 = 700;
const V4 = ((CODE4 + 0.5) * VCC) / 1024;
const T_CONV = 13 / (F_CPU / 128); // s
const FS_MAX = 1 / T_CONV;
const SAR_V = 3.2;
const SAR_STEPS = (() => {
  const lsb = VCC / 16;
  let code = 0;
  const out = [];
  for (let b = 3; b >= 0; b--) {
    const trial = code | (1 << b);
    const vt = trial * lsb;
    const keep = vt <= SAR_V;
    out.push({ trial, vt, keep });
    if (keep) code = trial;
  }
  return { code, out, lsb };
})();
const SNR10 = 6.02 * 10 + 1.76;
const SNR10_EXACT = 20 * Math.log10((2 ** 10 * 1) / (2 * Math.SQRT2) / (1 / Math.sqrt(12)));
const HUM_A = 0.15;
const HUM_LSB = (2 * HUM_A) / LSB5;
const OS_M = 16;
const OS_BITS = Math.log(OS_M) / Math.log(4);
const LSB12 = VCC / 4096;
const OS_T = OS_M * T_CONV;
const RS = 10e3;
const CSH = 14e-12;
const T_SETTLE = RS * CSH * Math.log(2 ** 11);
const T_SAMPLE = 1.5 / (F_CPU / 128);
const BAT_MAX = 20;
const R1B = 33;
const R2B = 10;
const K_DIV = R2B / (R1B + R2B);
const V_AT_MAX = BAT_MAX * K_DIV;
const RES_BAT = LSB5 / K_DIV;
const R_TH = (R1B * R2B) / (R1B + R2B);

// ---------------------------------------------------------------- 31.5 UART
const TB115 = 1e6 / 115200; // µs
const BPS115 = 115200 / 10;
const ubrr = (f, baud, s = 16) => f / (s * baud) - 1;
const U19 = Math.round(ubrr(F_CPU, 19200));
const B19 = F_CPU / (16 * (U19 + 1));
const E19 = (B19 - 19200) / 19200;
const U115N = Math.round(ubrr(F_CPU, 115200));
const B115N = F_CPU / (16 * (U115N + 1));
const E115N = (B115N - 115200) / 115200;
const U115X = Math.round(ubrr(F_CPU, 115200, 8));
const B115X = F_CPU / (8 * (U115X + 1));
const E115X = (B115X - 115200) / 115200;
const CH_A = 0x41;
const PAR_A = ones(CH_A) % 2;
const FRAME_A = [0, ...Array.from({ length: 8 }, (_, i) => (CH_A >> i) & 1), PAR_A, 1];
const KB_T_8N1 = (1024 * 10) / 9600;
const KB_T_8E1 = (1024 * 11) / 9600;
const TOL_8N1 = 0.5 / 9.5;
const TOL_8E1 = 0.5 / 10.5;
const TOL_16X = (0.5 - 1 / 16) / 9.5;
const T_BIT96 = 1e6 / 9600;
const T_SW = 104 + 3 * 4;
const E_SW = (T_SW - T_BIT96) / T_BIT96;
const SLIP_SW = 9.5 * E_SW;
const B8M = 8e6 / (16 * (3 + 1));
const E8M = (B8M - 115200) / 115200;
const XTAL = 7.3728e6;
const U_X = ubrr(XTAL, 115200);
const T_MEAS = 98;
const E_MEAS = (T_MEAS - T_BIT96) / T_BIT96;
/** Hızı farklı bir vericiyi bit ortalarından (alıcı saatiyle) örnekleyen ideal alıcı; çerçeveden sonra hat boşta (1). */
const rxSim = (b, tTx, tRx) => {
  let out = 0;
  for (let k = 1; k <= 8; k++) {
    const idx = Math.floor(((k + 0.5) * tRx) / tTx); // 0 = başlangıç, 1…8 = veri, 9+ = bitiş/boşta
    const bit = idx >= 1 && idx <= 8 ? (b >> (idx - 1)) & 1 : idx === 0 ? 0 : 1;
    out |= bit << (k - 1);
  }
  return out;
};
const RX55 = rxSim(0x55, T_MEAS, T_BIT96);
const NEED_BPS = 200 * 3;
const CAP96 = 9600 / 11;
const CAP192 = 19200 / 11;
const CH_P = 0x37;
const PAR_P = ones(CH_P) % 2;

const port = {
  id: 'l31-port',
  intro: [
    { h: 'Mikrodenetleyici: işlemci + bellek + çevre birimleri' },
    { p: 'Bir mikrodenetleyici (MCU) tek yongada **işlemci çekirdeği**, **bellek** ve **çevre birimlerini** (G/Ç portları, zamanlayıcılar, ADC, UART…) toplar. Arduino Uno’daki ATmega328P 8 bitlik bir AVR’dir: 32 KB **Flash** (program), 2 KB **SRAM** (değişkenler), 1 KB **EEPROM** (kalıcı veri), 32 genel amaçlı yazmaç; komutların çoğu tek saat çevriminde (16 MHz’de 62,5 ns) biter.' },
    { p: 'AVR bir **Harvard** mimarisidir: program belleği ile veri belleği ayrı yollardan erişilir, bu yüzden bir komut okunurken önceki komutun verisi aynı anda işlenebilir (boru hattı). **von Neumann** mimarisinde tek bellek ve tek yol vardır; komut ve veri sırayla taşınır. Çevre birimlerinin denetim yazmaçları veri adres uzayına yerleştirilmiştir (**bellek haritalı G/Ç**): bir porta yazmak, belirli bir adrese bayt yazmaktır.' },
    { h: 'Her port için üç yazmaç' },
    { table: { head: ['Yazmaç', 'Görev', 'Arduino karşılığı'], rows: [['DDRx', 'Yön: 1 = çıkış, 0 = giriş', '`pinMode()`'], ['PORTx', 'Çıkışta seviye; girişte 1 = iç pull-up açık', '`digitalWrite()`'], ['PINx', 'Pinin gerçek seviyesi (okuma)', '`digitalRead()`']] } },
    { p: 'Uno’da D8…D13 = PORTB bit 0…5, A0…A5 = PORTC bit 0…5, D0…D7 = PORTD bit 0…7. Bir yazmacın tek bitini değiştirmek için **oku – değiştir – yaz** yapılır; diğer bitler maskeyle korunur.' },
    { formula: 'kur: x |= (1 << n)      temizle: x &= ~(1 << n)      çevir: x ^= (1 << n)      sına: (x & (1 << n)) != 0', where: 'n: bit numarası (0 = en düşük anlamlı bit). VEYA yalnız maskedeki 1’leri kurar, tümleyenle VE yalnız maskedeki biti siler, ÖZEL VEYA yalnız maskedeki biti çevirir.' },
    { h: 'Pinin elektriği' },
    { formula: 'V_pin = V_CC − I · R_çıkış          V_giriş = V_CC · R_dış / (R_dış + R_pu)', where: `Ders modelinde R_çıkış = ${R_OUT} Ω, iç pull-up R_pu ≈ ${R_PU} kΩ (gerçek yongada 20–50 kΩ). Giriş eşikleri: V_IL = 0,3·V_CC = ${fmt(V_IL, 1)} V altı kesin 0, V_IH = 0,6·V_CC = ${fmt(V_IH, 1)} V üstü kesin 1; arası belirsiz.` },
    { list: ['Pin başına **40 mA** mutlak en büyük değerdir (hasar sınırı); tasarımda **≤ 20 mA** hedeflenir.', 'V_CC ve GND bacaklarının her biri en çok 200 mA taşır; pin gruplarının toplam akımı da sınırlıdır (ör. 100 mA).', 'Röle, motor, LED şeridi gibi yükler transistör ya da MOSFET ile sürülür; endüktif yüke serbest geçiş diyodu konur.'] },
    { box: 'mistake', text: '`PORTB = (1 << 2);` ile tek bit kurmaya çalışmak: diğer yedi bit sıfırlanır, LED’ler söner, girişlerin pull-up’ları kapanır. Tek bit için `|=`, `&= ~`, `^=` kullan. Bir de öncelik tuzağı: `if (PIND & (1 << 4) == 1)` yanlıştır, çünkü `==` önce işlenir.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'Harvard ve von Neumann mimarilerini karşılaştır. AVR’nin Harvard yapısı ona hangi avantajı sağlar?',
      solution: [
        'von Neumann: program ve veri **tek bellekte**, tek adres/veri yolundan taşınır; komut okuma ile veri erişimi sırayla yapılır (“von Neumann darboğazı”).',
        'Harvard: program belleği (Flash) ve veri belleği (SRAM) **ayrı yollara** sahiptir; bir komut Flash’tan getirilirken önceki komutun verisi SRAM’de işlenebilir.',
        'AVR bu sayede iki aşamalı boru hattıyla komutların çoğunu tek çevrimde bitirir (16 MHz → ≈ 16 MIPS). Bedeli: sabit tablolar Flash’ta durursa özel komutla (`PROGMEM`, `pgm_read_byte`) okunmaları gerekir.',
        'Değerlendirmede beklenen noktalar: ayrı/ortak bellek ve yol; eşzamanlı getirme–yürütme; AVR’de Flash = program, SRAM = veri.',
      ],
      answer: 'Harvard’da program ve veri ayrı yollardadır; komut getirme ile veri erişimi aynı anda yapılabilir, AVR komutların çoğunu tek çevrimde bitirir.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `\`PORTD = 0b${bin8(P_A0).replace(' ', '')};\` iken \`PORTD |= (1 << 0) | (1 << 5);\` çalıştırılıyor. PORTD’nin yeni değeri nedir (ikili ve onaltılı)?`,
      given: [`Başlangıç: ${bin8(P_A0)} = ${hex2(P_A0)}`],
      hint: 'Önce maskeyi oluştur, sonra bit bit VEYA uygula.',
      solution: [
        `Maske: (1 << 0) | (1 << 5) = ${bin8((1 << 0) | (1 << 5))}.`,
        `VEYA: ${bin8(P_A0)} | ${bin8((1 << 0) | (1 << 5))} = ${bin8(P_A1)}.`,
        `Bit 0 ve bit 5 kuruldu; diğer bitler (7, 4, 2, 1 zaten 1; 6, 3 zaten 0) değişmedi.`,
        `Onaltılı: ${hex2(P_A1)} (ondalık ${P_A1}).`,
      ],
      answer: `${bin8(P_A1)} = ${hex2(P_A1)}`,
      verify: [[P_A1, 0xb7, 0]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `Bir yazmaç ${bin8(P_B0)} değerindeyken sırayla \`x |= (1 << 4) | (1 << 1);\`, \`x &= ~(1 << 6);\`, \`x ^= (1 << 0);\` çalışıyor. Her adımın sonucunu ve son değeri yaz.`,
      given: [`Başlangıç: ${bin8(P_B0)} (${hex2(P_B0)})`],
      solution: [
        `Kur: maske ${bin8((1 << 4) | (1 << 1))}; ${bin8(P_B0)} → ${bin8(P_B1)} (bit 4 kuruldu, bit 1 zaten 1’di).`,
        `Temizle: ~(1 << 6) = ${bin8(~(1 << 6))}; ${bin8(P_B1)} → ${bin8(P_B2)} (yalnız bit 6 silindi).`,
        `Çevir: (1 << 0) = ${bin8(1)}; ${bin8(P_B2)} → ${bin8(P_B3)} (bit 0, 0’dan 1’e döndü).`,
        `Son değer ${bin8(P_B3)} = ${hex2(P_B3)} = ${P_B3}.`,
      ],
      answer: `${bin8(P_B3)} = ${hex2(P_B3)}`,
      verify: [[P_B3, 155, 0]],
    },
    {
      kind: 'kod', diff: 2,
      q: 'Bir öğrenci D4’teki (PORTD bit 4) butonu `if (PIND & (1 << 4) == 1) { … }` ile sınıyor ve koşul hiç doğru olmuyor. Hatayı bul, nedenini açıkla ve doğru yazımı ver.',
      given: ['C/C++’ta `==` işlecinin önceliği `&` işlecinden yüksektir.'],
      solution: [
        '`==` önce işlenir: `(1 << 4) == 1` → `16 == 1` → **0**. İfade `PIND & 0` olur; sonuç her zaman 0, koşul hiç sağlanmaz.',
        'Parantezle düzeltsek bile `(PIND & (1 << 4)) == 1` yine yanlıştır: bit 4 kuruluysa VE sonucu **16**’dır, 1 değil.',
        'Doğru yazım: `if (PIND & (1 << 4)) { … }` ya da `if ((PIND >> 4) & 1) { … }` — sıfırdan farklı her değer “doğru”dur.',
        'Beklenen ana noktalar: işleç önceliği, maskelenmiş sonucun bitin ağırlığı (16) olması, sıfır/sıfırdan farklı sınaması.',
      ],
      answer: '`==` önce işlendiği için ifade `PIND & 0` olur. Doğrusu: `if (PIND & (1 << 4))`.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `Pin HIGH (5 V) yazılmış; ${LED_R} Ω seri dirençli, V_F ≈ ${fmt(LED_VF, 1)} V bir LED sürüyor. R_çıkış = ${R_OUT} Ω ise LED akımı ve pin gerilimi kaçtır?`,
      given: [`V_CC = 5 V, R_çıkış = ${R_OUT} Ω`, `R = ${LED_R} Ω, V_F = ${fmt(LED_VF, 1)} V`],
      solution: [
        'Kirchhoff döngüsü: 5 V = I·R_çıkış + I·R + V_F ⇒ I = (5 − V_F) / (R_çıkış + R).',
        `I = (5 − ${fmt(LED_VF, 1)}) / (${R_OUT} + ${LED_R}) = 3 / ${R_OUT + LED_R} = ${fmt(I_LED * 1000, 2)} mA.`,
        `V_pin = 5 − I·R_çıkış = 5 − ${fmt(I_LED * 1000, 2)} mA · ${R_OUT} Ω = ${fmt(V_LED_PIN, 3)} V.`,
        `Sağlama: V_pin = V_F + I·R = ${fmt(LED_VF, 1)} + ${fmt(I_LED * LED_R, 3)} = ${fmt(LED_VF + I_LED * LED_R, 3)} V. Akım 20 mA’nin altında: güvenli.`,
      ],
      answer: `I ≈ ${fmt(I_LED * 1000, 2)} mA, V_pin ≈ ${fmt(V_LED_PIN, 2)} V`,
      verify: [[V_LED_PIN, LED_VF + I_LED * LED_R, 0.001], [I_LED * 1000, 12.245, 0.002]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `İç pull-up’ı açık bir girişe (R_pu = ${R_PU} kΩ) GND’ye ${R_SENS} kΩ’luk bir sensör direnci bağlı. Pin gerilimi kaç volttur ve giriş hangi mantık seviyesinde okunur?`,
      given: [`R_pu = ${R_PU} kΩ, R_sensör = ${R_SENS} kΩ, V_CC = 5 V`, `V_IL = ${fmt(V_IL, 1)} V, V_IH = ${fmt(V_IH, 1)} V`],
      solution: [
        'Pull-up ile sensör bir gerilim bölücüdür: V = V_CC · R_s / (R_s + R_pu).',
        `V = 5 · ${R_SENS} / (${R_SENS} + ${R_PU}) = ${fmt(V_SENS, 3)} V.`,
        `Sağlama akımla: I = 5 V / ${R_SENS + R_PU} kΩ = ${fmt((5 / (R_SENS + R_PU)) * 1000, 1)} µA; V = 5 − I·R_pu = ${fmt(5 - (5 / (R_SENS + R_PU)) * R_PU, 3)} V.`,
        `${fmt(V_IL, 1)} V < ${fmt(V_SENS, 2)} V < ${fmt(V_IH, 1)} V: giriş **belirsiz** bölgede; okuma gürültüyle 0 ya da 1 olabilir.`,
      ],
      answer: `V ≈ ${fmt(V_SENS, 2)} V: belirsiz bölge (ne kesin 0 ne kesin 1)`,
      verify: [[V_SENS, 5 - (5 / (R_SENS + R_PU)) * R_PU, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Önceki girişin kesin **0** okunması için sensör direnci en çok kaç kΩ olabilir? Kesin **1** için en az kaç kΩ olmalı?',
      given: [`R_pu = ${R_PU} kΩ, V_IL = ${fmt(V_IL, 1)} V, V_IH = ${fmt(V_IH, 1)} V`],
      solution: [
        `Kesin 0: 5·R / (R + ${R_PU}) ≤ ${fmt(V_IL, 1)} ⇒ (5 − ${fmt(V_IL, 1)})·R ≤ ${fmt(V_IL, 1)}·${R_PU} ⇒ R ≤ ${fmt(R_LOW_MAX, 1)} kΩ.`,
        `Kesin 1: 5·R / (R + ${R_PU}) ≥ ${fmt(V_IH, 1)} ⇒ 2·R ≥ 3·${R_PU} ⇒ R ≥ ${fmt((R_PU * V_IH) / (VCC - V_IH), 1)} kΩ.`,
        `Sağlama: R = ${fmt(R_LOW_MAX, 1)} kΩ’da V = ${fmt((5 * R_LOW_MAX) / (R_LOW_MAX + R_PU), 2)} V (tam V_IL).`,
        'Bu iki değer arasındaki sensörler dijital girişle güvenilir okunamaz; ADC kullanılır.',
      ],
      answer: `Kesin 0: R ≤ ${fmt(R_LOW_MAX, 1)} kΩ; kesin 1: R ≥ ${fmt((R_PU * V_IH) / (VCC - V_IH), 1)} kΩ`,
      verify: [[(5 * R_LOW_MAX) / (R_LOW_MAX + R_PU), V_IL, 0.001], [R_LOW_MAX, 15, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Bir çıkış pini HIGH iken ${R_LOAD} Ω’luk bir yük doğrudan GND’ye bağlanıyor (R_çıkış = ${R_OUT} Ω). Akım, pin gerilimi ve çıkış transistöründe harcanan güç nedir? Durumu değerlendir.`,
      given: [`V_CC = 5 V, R_yük = ${R_LOAD} Ω, R_çıkış = ${R_OUT} Ω`],
      solution: [
        `I = V_CC / (R_yük + R_çıkış) = 5 / ${R_LOAD + R_OUT} = ${fmt(I_LOAD * 1000, 2)} mA.`,
        `V_pin = 5 − I·R_çıkış = ${fmt(V_LOAD, 3)} V (sağlama: I·R_yük = ${fmt(I_LOAD * R_LOAD, 3)} V).`,
        `P_pin = I²·R_çıkış = (${fmt(I_LOAD * 1000, 2)} mA)² · ${R_OUT} Ω = ${fmt(P_PIN * 1000, 1)} mW.`,
        `${fmt(I_LOAD * 1000, 1)} mA, önerilen 20 mA’yi aşıyor ama 40 mA mutlak sınırın altında: sürekli kullanım için uygun değil; yük transistörle sürülmeli ya da direnç büyütülmeli.`,
      ],
      answer: `I ≈ ${fmt(I_LOAD * 1000, 1)} mA, V_pin ≈ ${fmt(V_LOAD, 2)} V, P ≈ ${fmt(P_PIN * 1000, 1)} mW — 20 mA önerisinin üstünde`,
      verify: [[V_LOAD, I_LOAD * R_LOAD, 0.001], [I_LOAD * 1000, 28.571, 0.001]],
    },
    {
      kind: 'turetme', diff: 3,
      q: `İç pull-up’ı açık bir pin R_test direnciyle GND’ye bağlanıp gerilimi V ölçülüyor. R_pu = R_test·(V_CC − V)/V olduğunu göster. R_test = 10 kΩ ve V = ${fmt(V_MEAS, 3)} V için R_pu’yu bul; ölçümde ±10 mV hata R_pu’yu yaklaşık yüzde kaç etkiler?`,
      given: ['V_CC = 5 V, R_test = 10 kΩ', `V = ${fmt(V_MEAS, 3)} V`],
      solution: [
        'Pull-up ve R_test seri; aynı akım geçer: I = (V_CC − V)/R_pu = V/R_test.',
        'Eşitlikten: R_pu = R_test · (V_CC − V) / V. (Bölücü formülü V = V_CC·R_test/(R_test + R_pu) ters çözülerek de bulunur.)',
        `Sayısal: R_pu = 10 · (5 − ${fmt(V_MEAS, 3)}) / ${fmt(V_MEAS, 3)} = ${fmt(R_PU_EST, 2)} kΩ.`,
        `Duyarlılık: dR/dV = −R_test·V_CC/V² ⇒ ΔR/R = −(V_CC/(V_CC − V))·ΔV/V = −(5/${fmt(5 - V_MEAS, 3)})·(0,010/${fmt(V_MEAS, 3)}) ≈ ∓%${fmt(((5 / (5 - V_MEAS)) * (0.01 / V_MEAS)) * 100, 2)}.`,
        'Yorum: V küçük olduğundan bağıl hata büyütülür; daha doğru ölçüm için R_test, V ≈ V_CC/2 olacak biçimde (R_test ≈ R_pu) seçilmelidir.',
      ],
      answer: `R_pu ≈ ${fmt(R_PU_EST, 1)} kΩ; ±10 mV ölçüm hatası ≈ ±%${fmt(((5 / (5 - V_MEAS)) * (0.01 / V_MEAS)) * 100, 1)} etki eder`,
      verify: [[R_PU_EST, 35, 0.01]],
    },
    {
      kind: 'yorum', diff: 2,
      q: 'Bir LED’i süren pin için multimetre 5,00 V yerine 4,68 V gösteriyor. Dört LED aynı porttan birlikte yakılınca her pinde değer biraz daha düşüyor. Bu ölçümleri yorumla.',
      solution: [
        'Çıkış katı ideal bir gerilim kaynağı değildir: HIGH durumda P-kanallı transistörün açık direnci (bu modelde ≈ 25 Ω) üzerinde I·R_çıkış kadar gerilim düşer. 0,32 V / 25 Ω ≈ 12,8 mA LED akımı demektir.',
        'Birçok pin birlikte akım verince ortak V_CC hattındaki ve yonga içi besleme yollarındaki düşüm de artar; transistörler ısınır, R_on büyür. Bu yüzden her pinin gerilimi biraz daha düşer.',
        'Veri sayfası bunu V_OH sınırıyla verir (5 V’ta 20 mA için V_OH ≥ 4,2 V). Ölçümler bu sınırın içinde; sorun yok.',
        'Beklenen noktalar: çıkış direnci, I·R düşümü, toplam akım/besleme yolu etkisi, veri sayfası V_OH garantisi.',
      ],
      answer: 'Çıkış direnci (≈ 25 Ω) üzerindeki I·R düşümü; toplam akım arttıkça besleme yolundaki düşüm de eklenir. Değerler V_OH garantisi içinde.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: `5 V, ${fmt(I_RELAY * 1000, 0)} mA bobin akımlı bir röle Arduino pininden sürülecek. NPN transistörlü bir anahtar tasarla: taban direncini hesapla, gerekli koruma elemanını belirt ve tasarımını gerekçelendir.`,
      given: [`I_bobin = ${fmt(I_RELAY * 1000, 0)} mA, V_BE ≈ 0,7 V, transistör β_min = 100`, `Pin modeli: 5 V, R_çıkış = ${R_OUT} Ω; pin akımı ≤ 20 mA olmalı`],
      solution: [
        `Pin doğrudan süremez: ${fmt(I_RELAY * 1000, 0)} mA > 40 mA mutlak sınır. Transistör anahtar olarak kullanılır.`,
        `Doyumu garantilemek için “zorlanmış β” = ${BETA_F} alınır (β_min = 100’ün çok altında): I_B = ${fmt(I_RELAY * 1000, 0)} / ${BETA_F} = ${fmt(I_B * 1000, 1)} mA — pin için 20 mA sınırının altında.`,
        `Pin gerilimi: 5 − ${fmt(I_B * 1000, 1)} mA · ${R_OUT} Ω = ${fmt(V_PIN_B, 3)} V. R_B = (${fmt(V_PIN_B, 3)} − 0,7) / ${fmt(I_B * 1000, 1)} mA = ${fmt(R_B, 0)} Ω → standart **560 Ω** (I_B biraz artar, doyum güvenli).`,
        'Bobin endüktiftir: transistör kesime girince L·di/dt yüksek gerilimi kolektörü bozar. Bobine **ters paralel serbest geçiş diyodu** (ör. 1N4148/1N4007, katot +5 V’a) konur.',
        'İsteğe bağlı: taban ile GND arasına 10–100 kΩ (pin yüzerken transistör kapalı kalsın). Sonuç: pin ≈ 7–8 mA verir, röle tam doyumla sürülür.',
      ],
      answer: `I_B ≈ ${fmt(I_B * 1000, 0)} mA → R_B ≈ ${fmt(R_B, 0)} Ω (560 Ω standart) + bobine ters paralel diyot`,
      verify: [[R_B, 589.3, 0.01]],
    },
    {
      kind: 'kavram', diff: 2,
      q: '`PORTB |= (1 << 2);` C’de tek satırdır ama işlemci için oku – değiştir – yaz dizisidir. Ana program bu satırı çalıştırırken bir kesme aynı PORTB’nin başka bir bitini değiştirirse ne olabilir? Nasıl önlenir?',
      solution: [
        'Ana program PORTB’yi okur (eski değer), kesme gelir ve ISR başka bir biti değiştirip PORTB’ye yazar, sonra ana program eski değere kendi bitini ekleyip **geri yazar**: ISR’nin değişikliği kaybolur.',
        'AVR’de alt adreslerdeki yazmaçlarda tek bit için `SBI/CBI` komutları kullanılırsa işlem tek komut ve atomiktir; ama derleyici her zaman bunu üretemez (çok bitli maske, üst adresler).',
        'Önlem: paylaşılan yazmaca erişimi kritik bölgeye almak (`noInterrupts(); … interrupts();` ya da `ATOMIC_BLOCK`), ISR ile ana programın farklı portları kullanması ya da çevirme için `PINB = (1 << 2);` (donanım çevirmesi, tek yazma) kullanmak.',
        'Beklenen noktalar: yarış durumu (race condition), kaybolan güncelleme, atomik erişim yolları.',
      ],
      answer: 'ISR’nin yaptığı değişiklik ana programın geri yazmasıyla kaybolur (yarış durumu). Kesmeleri kısa süre kapatmak ya da atomik komut/ayrı port kullanmak gerekir.',
    },
    {
      kind: 'hesap', diff: 3,
      q: `PORTD’nin sekiz pininin her biri ${LED_R} Ω + V_F = ${fmt(LED_VF, 1)} V LED sürüyor ve hepsi birden yanıyor. Toplam port akımı nedir? 100 mA grup sınırı ve 200 mA V_CC bacağı sınırına göre değerlendir.`,
      given: [`Her pin: ${LED_R} Ω + LED (V_F = ${fmt(LED_VF, 1)} V), R_çıkış = ${R_OUT} Ω`, 'Grup sınırı 100 mA (örnek değer), V_CC bacağı 200 mA'],
      solution: [
        `Bir pin: I = (5 − ${fmt(LED_VF, 1)}) / (${R_OUT} + ${LED_R}) = ${fmt(I_LED * 1000, 2)} mA.`,
        `Toplam: ${N_LED8} · ${fmt(I_LED * 1000, 2)} = ${fmt(I_GROUP * 1000, 1)} mA.`,
        `Grup sınırı (100 mA) ile ancak %${fmt((1 - I_GROUP / 0.1) * 100, 0)} pay kalıyor; besleme düşümüyle R_çıkış arttığında akım biraz azalır, ama tasarım sınırın dibindedir.`,
        'Öneri: dirençleri büyütmek (ör. 470 Ω → ≈ 6 mA/LED) ya da LED’leri bir sürücüyle (ULN2803, 74HC595 + transistör) sürmek.',
      ],
      answer: `≈ ${fmt(I_GROUP * 1000, 0)} mA: 200 mA’nin altında ama 100 mA grup sınırına çok yakın — sınırda tasarım`,
      verify: [[I_GROUP * 1000, 97.96, 0.001]],
    },
  ],
};

const zaman = {
  id: 'l31-zamanlayici',
  intro: [
    { h: 'Zamanlayıcı bir sayaçtır' },
    { p: 'Zamanlayıcı/sayıcı, saat darbelerini sayan bir yazmaçtır. Önünde bir **ön bölücü** (prescaler, N) vardır: sayaç her N saat darbesinde bir artar. ATmega328P’de Timer0 ve Timer2 **8 bit** (0…255), Timer1 **16 bit** (0…65535) sayar. Sayaç tepeye ulaşıp sıfıra dönünce **taşma** bayrağı, bir karşılaştırma yazmacına (OCR) eşit olunca **eşleşme** bayrağı kurulur; ikisi de kesme üretebilir ya da bir pini donanımla değiştirebilir.' },
    { formula: 'f_taşma = f_clk / (N · 2ⁿ)        f_eşleşme (CTC) = f_clk / (N · (1 + OCR))        f_kare = f_clk / (2 · N · (1 + OCR))', where: 'f_clk: işlemci saati (Uno’da 16 MHz), N: ön bölücü (1, 8, 64, 256, 1024; Timer2’de 32 ve 128 de var), n: sayaç genişliği (bit), OCR: karşılaştırma değeri. CTC kipinde sayaç 0…OCR arasında (OCR + 1 adım) sayar; pin her eşleşmede çevrilirse kare dalga eşleşme frekansının yarısıdır.' },
    { table: { head: ['N (Timer1)', 'Çözünürlük', 'En uzun periyot (2¹⁶ sayım)'], rows: [1, 8, 64, 256, 1024].map((N) => [String(N), `${fmt((N / F_CPU) * 1e6, 4)} µs`, `${fmt(T1_MAX(N) * 1000, 2)} ms`]) } },
    { p: 'Ön bölücü büyüdükçe **çözünürlük kabalaşır** ama erişilebilen **en uzun periyot uzar**. Tasarımda önce OCR’yi sığdıran en küçük N seçilir; çünkü küçük N, hedef frekansa daha yakın bir tam sayı OCR verir.' },
    { h: 'Yazılım gecikmesi neden kayar?' },
    { p: '`delayMicroseconds(500)` yalnız beklemeyi kapsar; `digitalWrite`, döngü ve sayaç deyimleri de zaman alır. Periyot = bekleme + deyim süreleri olur ve hata **her periyotta birikir**. `micros()` ile “planlanan ana ekleme” (`sonraki += T`) yapılırsa kenarlar tek tek birkaç µs seğirebilir (**jitter**) ama ortalama periyot kaymaz (**drift** yok). Donanım CTC’sinde seğirme de yoktur.' },
    { list: ['Hızlı PWM: f = f_clk / (N·(TOP + 1)), doluluk (OCR + 1)/(TOP + 1).', 'Faz doğru PWM: f = f_clk / (2·N·TOP).', '`millis()` Timer0 taşmalarını sayar (N = 64 → 1,024 ms); 32 bitlik sayaç ≈ 49,7 günde taşar.', 'Saat kaynağı: kuvars kristal ≈ 20–50 ppm, seramik rezonatör ≈ %0,1–0,5.'] },
    { box: 'mistake', text: '`if (micros() - onceki >= T) { onceki = micros(); … }` kalıbı: eşleşmenin fark edilme gecikmesi her periyoda eklenir, ortalama periyot uzar. Doğrusu `onceki += T;` (planlanan an).' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'Bir kare dalgayı `delay()` ile üretmek yerine donanım zamanlayıcısıyla üretmenin üstünlüklerini açıkla.',
      solution: [
        '`delay()` işlemciyi bekletir: beklerken başka iş yapılamaz; döngüdeki deyim süreleri periyoda eklenir ve hata birikir.',
        'Donanım zamanlayıcısı saat darbelerini işlemciden **bağımsız** sayar; eşleşmede pini donanım değiştirir (OC pini) ya da kesme üretir. Periyot yalnız f_clk, N ve OCR’ye bağlıdır.',
        'Sonuç: kesin ve kaymaz periyot, seğirmesiz kenarlar, işlemci serbest (kesme ile ya da hiç müdahalesiz).',
        'Beklenen noktalar: bloklama, birikim (drift), donanımın bağımsız sayması, işlemci yükü.',
      ],
      answer: 'Zamanlayıcı işlemciden bağımsız sayar: periyot kesin ve kaymaz, işlemci başka işlere serbest kalır.',
    },
    {
      kind: 'hesap', diff: 1,
      q: 'Timer1 CTC kipinde, N = 8 ön bölücüyle OC1A pininde **2 kHz** kare dalga üretmek için OCR1A kaç olmalı?',
      given: ['f_clk = 16 MHz, N = 8, f = 2000 Hz', 'Pin her eşleşmede çevriliyor'],
      solution: [
        'Kare dalga: f = f_clk / (2·N·(1 + OCR)) ⇒ OCR = f_clk / (2·N·f) − 1.',
        `OCR = 16 000 000 / (2 · 8 · 2000) − 1 = 500 − 1 = ${OCR_2K}.`,
        `Sağlama: 16 MHz / (2 · 8 · ${OCR_2K + 1}) = ${fmt(F_CPU / (16 * (OCR_2K + 1)), 0)} Hz.`,
      ],
      answer: `OCR1A = ${OCR_2K}`,
      verify: [[F_CPU / (16 * (OCR_2K + 1)), 2000, 0.0001], [OCR_2K, 499, 0]],
    },
    {
      kind: 'hesap', diff: 1,
      q: 'Timer2 (8 bit) N = 1024 ön bölücüyle normal kipte sayıyor. Kaç ms’de bir taşar, taşma frekansı kaç Hz’dir?',
      given: ['f_clk = 16 MHz, N = 1024, 2⁸ = 256 sayım'],
      solution: [
        'T_taşma = N · 2ⁿ / f_clk.',
        `T = 1024 · 256 / 16 MHz = ${fmt(T2_OVF * 1000, 3)} ms.`,
        `f = 1 / T = ${fmt(1 / T2_OVF, 2)} Hz.`,
      ],
      answer: `${fmt(T2_OVF * 1000, 3)} ms (≈ ${fmt(1 / T2_OVF, 1)} Hz)`,
      verify: [[T2_OVF * 1000, 16.384, 0.0001], [1 / T2_OVF, F_CPU / 262144, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Timer1 ile **1 saniyede bir** kesme isteniyor. N = 256 için CTC karşılaştırma değeri kaç olmalı? 16 bite sığar mı?',
      given: ['f_clk = 16 MHz, N = 256'],
      solution: [
        `Sayaç frekansı: 16 MHz / 256 = ${fmt(F_CPU / 256, 0)} Hz.`,
        `1 s = ${fmt(F_CPU / 256, 0)} sayım ⇒ OCR = ${fmt(F_CPU / 256, 0)} − 1 = ${OCR_1S}.`,
        `${OCR_1S} ≤ 65535: 16 bite sığar.`,
        `Sağlama: (${OCR_1S} + 1) · 256 / 16 MHz = ${fmt(((OCR_1S + 1) * 256) / F_CPU, 3)} s.`,
      ],
      answer: `OCR1A = ${OCR_1S} (sığar)`,
      verify: [[((OCR_1S + 1) * 256) / F_CPU, 1, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Timer1 ile **2 saniyede bir** kesme isteniyor. Hangi ön bölücüler bunu sağlayabilir? Uygun olanla OCR değerini bul.',
      given: ['f_clk = 16 MHz, Timer1 16 bit, N ∈ {1, 8, 64, 256, 1024}'],
      solution: [
        'En uzun periyot T_max = 65536·N / f_clk.',
        `N = 256: T_max = ${fmt(T1_MAX(256), 3)} s < 2 s — yetmez. N = 1024: T_max = ${fmt(T1_MAX(1024), 3)} s ≥ 2 s — yeter.`,
        `OCR = T·f_clk/N − 1 = 2 · 16 000 000 / 1024 − 1 = ${OCR_2S}.`,
        `Sağlama: (${OCR_2S} + 1)·1024 / 16 MHz = ${fmt(((OCR_2S + 1) * 1024) / F_CPU, 3)} s.`,
      ],
      answer: `Yalnız N = 1024; OCR1A = ${OCR_2S}`,
      verify: [[((OCR_2S + 1) * 1024) / F_CPU, 2, 0.0001], [T1_MAX(1024), 4.194304, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Bir döngü `delayMicroseconds(500)` ile iki yarım periyot bekliyor; döngüdeki diğer 7 deyimin her biri 4 µs sürüyor. Gerçek periyot, yüzde hata ve bir saatlik kayma nedir?',
      given: ['2 × 500 µs bekleme, 7 deyim × 4 µs', 'Hedef periyot 1000 µs'],
      solution: [
        `T = 2·500 + 7·4 = ${T_LOOP} µs.`,
        `Hata = (${T_LOOP} − 1000) / 1000 = %${fmt(ERR_LOOP * 100, 1)}.`,
        `Gerçek bir saatte (3600 s) yalnız 3600 / ${fmt(T_LOOP / 1000, 3)} ≈ ${fmt(3600 / (T_LOOP / 1000), 1)} periyot (sayılan “saniye”) geçer: sayılan zaman ${fmt(3600 - 3600 / (T_LOOP / 1000), 1)} s geri kalır (küçük hata yaklaşımıyla 3600 · ${fmt(ERR_LOOP, 3)} ≈ ${fmt(3600 * ERR_LOOP, 1)} s).`,
        'Hata periyot başına sabit bir fazlalıktır: birikerek büyür (kayma).',
      ],
      answer: `T = ${T_LOOP} µs, hata %${fmt(ERR_LOOP * 100, 1)}, saatte ≈ ${fmt(3600 - 3600 / (T_LOOP / 1000), 0)} s geri`,
      verify: [[3600 - 3600 / (T_LOOP / 1000), (3600 * ERR_LOOP) / (1 + ERR_LOOP), 0.001], [3600 * ERR_LOOP, 100.8, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Bir saat uygulaması ±50 ppm’lik kuvars kristal ya da %0,5’lik seramik rezonatörle çalışabilir. Her biri bir günde en çok kaç saniye sapar?',
      given: ['1 gün = 86 400 s', '50 ppm = 50·10⁻⁶, %0,5 = 0,005'],
      solution: [
        'Kayma = bağıl hata × süre.',
        `Kristal: 50·10⁻⁶ · 86 400 = ${fmt(DRIFT_XTAL, 2)} s/gün.`,
        `Seramik: 0,005 · 86 400 = ${fmt(DRIFT_CER, 0)} s/gün ≈ ${fmt(DRIFT_CER / 60, 1)} dakika.`,
        'Saat/takvim uygulamasında seramik rezonatör kabul edilemez; kristal ya da ayrı bir RTC (32,768 kHz kristal) kullanılır.',
      ],
      answer: `Kristal ≈ ${fmt(DRIFT_XTAL, 2)} s/gün, seramik ≈ ${fmt(DRIFT_CER, 0)} s/gün`,
      verify: [[DRIFT_CER / DRIFT_XTAL, 100, 0.0001], [DRIFT_XTAL, 4.32, 0.001]],
    },
    {
      kind: 'turetme', diff: 2,
      q: 'CTC kipinde, pin her eşleşmede çevrildiğinde kare dalga frekansının f = f_clk / (2·N·(1 + OCR)) olduğunu türet. “+1” ve “2” çarpanları nereden gelir?',
      solution: [
        'Ön bölücü: sayaç her N saat darbesinde bir artar; bir sayım süresi N / f_clk.',
        'CTC’de sayaç 0, 1, …, OCR değerlerini alır ve OCR’den sonraki darbede 0’a döner: bir eşleşme çevrimi **OCR + 1** sayımdır (0 da bir durumdur). “+1” buradan gelir.',
        'Eşleşme periyodu T_e = N·(1 + OCR) / f_clk.',
        'Pin her eşleşmede **çevrilir**: bir tam kare dalga periyodu (HIGH + LOW) iki eşleşme ister ⇒ T_kare = 2·T_e. “2” buradan gelir.',
        'Böylece f_kare = 1/T_kare = f_clk / (2·N·(1 + OCR)). Örnek: N = 8, OCR = 999 → 1 kHz.',
      ],
      answer: 'Bir çevrim OCR + 1 sayım, bir kare dalga iki çevrim: f = f_clk/(2N(1 + OCR)).',
    },
    {
      kind: 'yorum', diff: 2,
      q: 'İki yazılım zamanlayıcısı ölçülüyor: A (`onceki = micros();`) ortalama periyodu 1016 µs veriyor; B (`sonraki += 500;`) ortalamada 1000,0 µs veriyor ama tek tek periyotlar 996…1008 µs arasında dağılıyor. Sonuçları yorumla.',
      solution: [
        'A’da her eşleşme, fark edildiği andan itibaren yeniden başlar: döngünün algılama gecikmesi (burada ≈ 8 µs/yarım periyot) her seferinde eklenir. Hata birikir: **kayma (drift)**, ortalama periyot uzar.',
        'B’de bir sonraki an, **planlanan** ana göre hesaplanır; gecikme bir sonrakine aktarılmaz. Tek tek kenarlar döngü süresi kadar geç kalabilir (**seğirme, jitter**), ama ortalama tam 1000 µs’dir.',
        'Uzun süreli zamanlama (saat, örnekleme hızı) için B doğrudur. Seğirme de istenmiyorsa (ör. ses, motor sürme) donanım CTC/PWM kullanılmalıdır.',
        'Beklenen ana noktalar: kayma ile seğirme ayrımı, birikim mekanizması, donanım çözümü.',
      ],
      answer: 'A’da gecikme birikir (kayma); B’de yalnız kenar başına seğirme vardır, ortalama doğrudur.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: `Kızılötesi kumanda vericisi için Timer2 (8 bit, CTC, pin çevirme) ile **${IR_F / 1000} kHz** taşıyıcı üret. Ön bölücüyü ve OCR2A’yı seç; elde edilen frekansı ve hatayı ver, seçimini gerekçelendir.`,
      given: ['f_clk = 16 MHz; Timer2 için N ∈ {1, 8, 32, 64, 128, 256, 1024}; OCR ≤ 255', 'IR alıcılarının bant geçireni ≈ ±%2–3 tolerans tanır'],
      solution: [
        'OCR = f_clk / (2·N·f) − 1 hesaplanır; sığan en küçük N en ince ayarı verir.',
        `N = 1: OCR = ${fmt(IR_OCR1, 2)} → ${IR_OCR1R} (≤ 255, sığar). f = 16 MHz / (2·${IR_OCR1R + 1}) = ${fmt(IR_F1, 0)} Hz → hata %${fmt(((IR_F1 - IR_F) / IR_F) * 100, 2)}.`,
        `N = 8 ile karşılaştır: OCR = ${fmt(IR_OCR8, 2)} → ${IR_OCR8R}; f = ${fmt(IR_F8, 0)} Hz → hata %${fmt(((IR_F8 - IR_F) / IR_F) * 100, 2)}: kaba adımlar yüzünden hata büyük.`,
        `Seçim: **N = 1, OCR2A = ${IR_OCR1R}**. Hata ±%0,3’ün içinde; alıcının toleransının çok altında. Modülasyon (veri) için taşıyıcı, OC2A pininin bağlantısı (COM2A bitleri) açılıp kapatılarak verilir; işlemci boşta kalır.`,
      ],
      answer: `N = 1, OCR2A = ${IR_OCR1R} → ${fmt(IR_F1, 0)} Hz (hata %${fmt(((IR_F1 - IR_F) / IR_F) * 100, 2)})`,
      verify: [[IR_F1, 37914, 0.001]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Timer0 hızlı PWM kipinde (8 bit, TOP = 255), N = 64 ile çalışıyor ve OCR0A = ${FPWM_OCR}. PWM frekansı, doluluk oranı ve 5 V’luk çıkışın ortalaması nedir?`,
      given: ['f_clk = 16 MHz, N = 64, TOP = 255', `OCR0A = ${FPWM_OCR}`],
      solution: [
        `f = f_clk / (N·(TOP + 1)) = 16 MHz / (64·256) = ${fmt(FPWM, 1)} Hz.`,
        `Doluluk = (OCR + 1)/(TOP + 1) = ${FPWM_OCR + 1}/256 = ${fmt(FPWM_D, 4)} = %${fmt(FPWM_D * 100, 1)}.`,
        `Ortalama = D·5 V = ${fmt(FPWM_D * 5, 2)} V.`,
        'Not: Arduino’nun `analogWrite()` D5/D6 pinlerinde tam bu frekansı (≈ 977 Hz) kullanır.',
      ],
      answer: `f ≈ ${fmt(FPWM, 1)} Hz, D = %${fmt(FPWM_D * 100, 0)}, ortalama ${fmt(FPWM_D * 5, 2)} V`,
      verify: [[FPWM, 976.5625, 0.0001], [FPWM_D * 5, 1.25, 0.0001]],
    },
    {
      kind: 'kod', diff: 2,
      q: '`unsigned long` `millis()` sayacı ne zaman taşar? `if (millis() - t0 >= 1000)` taşmada doğru çalışırken `if (millis() >= t0 + 1000)` neden bozulur? Açıkla.',
      solution: [
        `32 bit: 2³² ms = ${fmt(2 ** 32 / 1000, 0)} s ≈ ${fmt(MILLIS_DAYS, 1)} gün sonra sayaç 0’a döner.`,
        'İşaretsiz çıkarma mod 2³² yapılır: t0 = 4 294 967 000 ve millis() taşmadan sonra 704 olsa bile `704 − 4 294 967 000` = 1000 (mod 2³²) çıkar: geçen süre doğru bulunur.',
        '`t0 + 1000` ise taşıp küçük bir sayıya döner (ör. 704); millis() taşmadan önce hâlâ büyükken (4 294 967 100) koşul **hemen** doğru olur ya da tersine çok uzun süre yanlış kalabilir.',
        'Kural: zamanları her zaman **fark** olarak karşılaştır; mutlak zamanlara toplama yapma.',
      ],
      answer: `≈ ${fmt(MILLIS_DAYS, 1)} günde taşar; işaretsiz fark mod 2³² doğru kalır, toplama ise taşıp karşılaştırmayı bozar.`,
    },
    {
      kind: 'hesap', diff: 3,
      q: `Timer1 CTC, N = 8 ile **${F3K / 1000} kHz** kare dalga isteniyor. İdeal OCR tam sayı değil: en yakın tam sayıyı seç, gerçek frekansı ve hatayı bul.`,
      given: ['f_clk = 16 MHz, N = 8'],
      solution: [
        `OCR_ideal = 16 MHz / (2·8·${F3K}) − 1 = ${fmt(OCR_3K, 3)}.`,
        `En yakın tam sayı: ${OCR_3KR}.`,
        `f = 16 MHz / (16·${OCR_3KR + 1}) = ${fmt(F_3K_REAL, 2)} Hz.`,
        `Hata = %${fmt(((F_3K_REAL - F3K) / F3K) * 100, 3)}. N = 1 seçilseydi OCR ≈ ${fmt(ocrSq(1, F3K), 2)} olur (16 bite sığar) ve hata daha da küçülürdü.`,
      ],
      answer: `OCR = ${OCR_3KR} → ${fmt(F_3K_REAL, 1)} Hz (hata ≈ %${fmt(((F_3K_REAL - F3K) / F3K) * 100, 2)})`,
      verify: [[F_3K_REAL, (F3K * (OCR_3K + 1)) / (OCR_3KR + 1), 0.0001]],
    },
  ],
};

const kesme = {
  id: 'l31-kesme',
  intro: [
    { h: 'Kesme mekanizması' },
    { p: 'Kesme, bir olayın (pin kenarı, zamanlayıcı eşleşmesi, UART baytı, ADC bitişi…) işlemcinin o anki işini durdurup bir **kesme hizmet yordamı (ISR)** çalıştırmasıdır. Olay bir **bayrak** kurar; o kaynağın **izin biti** ve genel kesme izni (SREG’deki I biti) açıksa işlemci o komutu bitirir, dönüş adresini yığına atar, I bitini temizler ve **vektör tablosundaki** adrese atlar. ISR `RETI` ile döner ve I biti yeniden açılır.' },
    { formula: 't_yanıt ≥ 4 çevrim (vektöre atlama) + 3 çevrim (JMP) + yazmaç saklama          İşlemci yükü = f_kesme · t_ISR', where: '16 MHz’de 1 çevrim = 62,5 ns. Aynı anda bekleyen kesmelerden **vektör numarası küçük olan** önce çalışır (INT0, TIMER1 COMPA’dan önce gelir). AVR’de ISR içinde başka kesme varsayılan olarak beklemeye alınır; en kötü gecikmeye en uzun ISR eklenir.' },
    { h: 'ISR kuralları' },
    { list: ['**Kısa ol:** bayrak kur, sayaç artır, zaman damgası al; işi `loop()`’a bırak. `delay()`, uzun `Serial.print` yok.', '**volatile:** ISR ile paylaşılan değişken `volatile` tanımlanır; derleyici onu yazmaçta önbelleğe almaz.', '**Atomik erişim:** 8 bitlik işlemci 16/32 bitlik değişkeni birkaç komutta okur; okumayı `noInterrupts()` … `interrupts()` arasına al.', '**Yük:** f_kesme · t_ISR 1’e yaklaşırsa ana programa zaman kalmaz.'] },
    { h: 'Kontak sıçraması (bounce)' },
    { p: 'Mekanik kontak kapanırken birkaç milisaniye boyunca açılıp kapanır. Kenar tetiklemeli bir kesme her sıçramayı ayrı bir basış sayar. İki çözüm vardır: **RC süzgeç** (τ ≈ sıçrama süresinin birkaç katı, basış süresinden çok küçük; tercihen Schmitt tetikli girişle) ya da **yazılım**: ISR yalnız zaman damgası alır, ana program hat belirli bir süre (ör. 10 ms) sakin kaldıktan sonra kararlı seviyeyi okur.' },
    { formula: 'v_C(t) = V_CC · e^(−t/τ)   (basışta boşalma)        t_eşik = τ · ln(V_CC / V_IL)', where: 'τ = R·C. Bu süre, süzgecin eklediği gecikmedir: V_IL = 1,5 V için t ≈ 1,2·τ.' },
    { box: 'mistake', text: 'ISR içinde `delay(50)` ile sıçramayı beklemek: kesmeler kapalıyken `millis()` ilerlemez, diğer kesmeler kaçar, program kilitlenebilir. ISR’de bekleme yapılmaz.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'Bir butonu `loop()` içinde sürekli okumak (yoklama, polling) ile kesmeyle algılamak arasındaki farkları açıkla. Hangisi ne zaman tercih edilir?',
      solution: [
        'Yoklama: program her turda pini okur. Basit ve öngörülebilirdir, ama tepki süresi döngü süresine bağlıdır; döngü uzunsa (ör. `delay`) kısa olaylar kaçar ve işlemci boşuna meşgul olur.',
        'Kesme: olay olunca donanım bayrak kurar ve ISR’yi birkaç mikrosaniyede çalıştırır; ana program başka işle uğraşabilir, kısa darbeler kaçmaz.',
        'Bedeli: paylaşılan veri (volatile, atomik erişim), sıçrama gibi çoklu tetiklemeler, hata ayıklamanın zorluğu.',
        'Tercih: yavaş, insan hızındaki girişler için yoklama (ya da zamanlanmış yoklama) yeterlidir; kısa/zamana kritik olaylar (enkoder, sayıcı, haberleşme) için kesme.',
      ],
      answer: 'Yoklama basit ama gecikmeli ve kaçırmaya açık; kesme hızlı ve olay kaçırmaz ama paylaşılan veri/sıçrama yönetimi gerektirir.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `Bir ISR ${fmt(ISR_T * 1e6, 0)} µs sürüyor ve ${ISR_F / 1000} kHz’lik bir işaretin her kenarında çağrılıyor. İşlemci zamanının yüzde kaçı ISR’de geçer?`,
      given: [`f = ${ISR_F} Hz, t_ISR = ${fmt(ISR_T * 1e6, 0)} µs`],
      solution: [
        'Yük = f · t_ISR (saniyedeki toplam ISR süresi).',
        `Yük = ${ISR_F} · ${fmt(ISR_T * 1e6, 0)}·10⁻⁶ = ${fmt(ISR_LOAD, 2)} → %${fmt(ISR_LOAD * 100, 0)}.`,
        `Sağlama: kesmeler arası süre 1/${ISR_F} = ${fmt(1e6 / ISR_F, 0)} µs; ${fmt(ISR_T * 1e6, 0)}/${fmt(1e6 / ISR_F, 0)} = ${fmt((ISR_T * ISR_F), 2)}.`,
      ],
      answer: `%${fmt(ISR_LOAD * 100, 0)}`,
      verify: [[ISR_LOAD, ISR_T / (1 / ISR_F), 0.0001], [ISR_LOAD, 0.15, 0.0001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: 'Bir kesmenin yanıtı 4 çevrim (vektöre atlama) + 3 çevrim (JMP) ve ISR girişinde 12 yazmacın yığına saklanmasından (her PUSH 2 çevrim) oluşuyor. 16 MHz’de ISR’nin ilk “işe yarar” komutuna kadar kaç µs geçer?',
      given: ['f_clk = 16 MHz', '4 + 3 çevrim, 12 × PUSH (2 çevrim)'],
      solution: [
        `Toplam çevrim = 4 + 3 + 12·2 = ${CYC}.`,
        `1 çevrim = 1/16 MHz = 62,5 ns.`,
        `t = ${CYC} · 62,5 ns = ${fmt(T_RESP * 1e6, 4)} µs.`,
        'Çıkışta POP’lar ve RETI de bir o kadar sürer; kısa ISR’lerde bu “giriş–çıkış” süresi asıl işten uzun olabilir.',
      ],
      answer: `${CYC} çevrim ≈ ${fmt(T_RESP * 1e6, 2)} µs`,
      verify: [[T_RESP * 1e6, 1.9375, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Bir butona saniyede ${PR3} kez basılıyor; her basış-bırakış çifti sıçrama yüzünden ${ED3} düşen kenar üretiyor. FALLING kesmesiyle 1 s’de kaç kesme sayılır, sayım hatası yüzde kaçtır?`,
      given: [`${PR3} basış/s, basış başına ${ED3} düşen kenar`],
      solution: [
        `Kesme sayısı = ${PR3} · ${ED3} = ${PR3 * ED3}.`,
        `Doğru sayı ${PR3}; hata = (${PR3 * ED3} − ${PR3}) / ${PR3} = %${fmt(((PR3 * ED3 - PR3) / PR3) * 100, 0)}.`,
        'Kesme her kenarı “olay” sayar; mekanik kontak kararlı hâle gelene kadar birkaç kenar üretir.',
      ],
      answer: `${PR3 * ED3} kesme, hata %${fmt(((PR3 * ED3 - PR3) / PR3) * 100, 0)}`,
      verify: [[(PR3 * ED3 - PR3) / PR3, ED3 - 1, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Sıçrama darbeleri en çok ${BOUNCE_MS} ms sürüyor. τ ≈ 5 × sıçrama kuralıyla R = ${R_DB} kΩ’luk bir RC süzgeç için C kaç µF olmalı? Standart değer öner.`,
      given: [`t_sıçrama = ${BOUNCE_MS} ms, R = ${R_DB} kΩ`],
      solution: [
        `τ = 5 · ${BOUNCE_MS} ms = ${TAU_DB} ms.`,
        `C = τ / R = ${TAU_DB} ms / ${R_DB} kΩ = ${fmt(C_DB, 3)} µF.`,
        `Standart: **0,33 µF** (τ = ${fmt(R_DB * 0.33, 1)} ms). Basış süresi (≈ 50–100 ms) bundan çok uzun olduğu için gerçek basış kaybolmaz.`,
      ],
      answer: `C ≈ ${fmt(C_DB, 2)} µF → 0,33 µF`,
      verify: [[C_DB * R_DB, TAU_DB, 0.0001], [C_DB, 0.3191, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `RC süzgeçli (τ = ${TAU6} ms) bir buton girişinde kondansatör 5 V’tayken buton basılıp kalıyor. Giriş kaç ms sonra V_IL = ${fmt(V_IL, 1)} V’un altına iner (yani süzgeç ne kadar gecikme ekler)?`,
      given: [`V_CC = 5 V, τ = ${TAU6} ms, V_IL = ${fmt(V_IL, 1)} V`],
      solution: [
        'Boşalma: v(t) = 5·e^(−t/τ).',
        `5·e^(−t/τ) = ${fmt(V_IL, 1)} ⇒ t = τ·ln(5/${fmt(V_IL, 1)}) = ${TAU6} · ${fmt(Math.log(VCC / V_IL), 4)}.`,
        `t = ${fmt(T_FALL, 2)} ms.`,
        'Bu, süzgecin bedelidir: algılama ≈ 1,2·τ gecikir. İnsan arayüzü için önemsiz, hızlı sinyaller için kabul edilemez.',
      ],
      answer: `≈ ${fmt(T_FALL, 1)} ms`,
      verify: [[5 * Math.exp(-T_FALL / TAU6), V_IL, 0.0001]],
    },
    {
      kind: 'turetme', diff: 3,
      q: `RC süzgeçli girişte kondansatör basış sırasında 0 V’a inmiş olsun. Kontak t_b süreli bir sıçramayla açılınca giriş R üzerinden V_CC’ye doğru dolmaya başlar. Yanlış bir “1” okunmaması için τ > t_b / ln(V_CC/(V_CC − V_IH)) olması gerektiğini göster; t_b = ${TB7} ms için en küçük τ’yu bul.`,
      given: [`V_CC = 5 V, V_IH = ${fmt(V_IH, 1)} V, t_b = ${TB7} ms`],
      solution: [
        'Dolma: v(t) = V_CC·(1 − e^(−t/τ)). Sıçrama t_b sürer; bu sürede v, V_IH’ye ulaşmamalıdır.',
        'Koşul: V_CC·(1 − e^(−t_b/τ)) < V_IH ⇒ e^(−t_b/τ) > (V_CC − V_IH)/V_CC ⇒ t_b/τ < ln(V_CC/(V_CC − V_IH)).',
        'Buradan τ > t_b / ln(V_CC/(V_CC − V_IH)).',
        `Sayısal: ln(5/${fmt(VCC - V_IH, 1)}) = ${fmt(Math.log(VCC / (VCC - V_IH)), 4)} ⇒ τ > ${TB7} / ${fmt(Math.log(VCC / (VCC - V_IH)), 4)} = ${fmt(TAU7_MIN, 2)} ms.`,
        'Birden çok sıçrama art arda gelirse kondansatör aradaki kapanışlarda tam boşalmayabilir; bu yüzden pratikte τ bu alt sınırın birkaç katı (≈ 5·t_b) seçilir. Schmitt tetikli giriş ek güvenlik payı verir.',
      ],
      answer: `τ_min ≈ ${fmt(TAU7_MIN, 2)} ms (pratikte ≈ 10 ms)`,
      verify: [[VCC * (1 - Math.exp(-TB7 / TAU7_MIN)), V_IH, 0.0001]],
    },
    {
      kind: 'kod', diff: 2,
      q: '`volatile unsigned int sayac;` bir ISR’de artırılıyor ve `loop()` içinde `unsigned int s = sayac;` diye okunuyor. Sayaç 0x00FF’ten 0x0100’e geçerken hangi yanlış değer okunabilir? Kodu nasıl düzeltirsin?',
      solution: [
        '8 bitlik AVR 16 bitlik değişkeni iki komutla okur (önce alt, sonra üst bayt).',
        'Alt bayt okunur: 0xFF. Tam bu anda kesme gelir, sayaç 0x0100 olur. Üst bayt okunur: 0x01. Sonuç **0x01FF** (511): hiç var olmamış bir değer.',
        'Düzeltme: `noInterrupts(); unsigned int s = sayac; interrupts();` ya da `ATOMIC_BLOCK(ATOMIC_RESTORESTATE) { s = sayac; }`. Kritik bölge birkaç çevrim sürer; bekleyen kesme kaybolmaz, hemen ardından çalışır.',
        'Not: `volatile` yalnız derleyicinin değeri önbelleğe almasını engeller; atomikliği sağlamaz.',
      ],
      answer: '0x01FF gibi hiç var olmamış bir değer okunabilir; okumayı kesmeleri kısa süre kapatarak atomik yap.',
    },
    {
      kind: 'kavram', diff: 2,
      q: '`bool hazir = false;` bir ISR’de `true` yapılıyor; `loop()` içinde `while (!hazir) {}` ile bekleniyor ve program sonsuza dek takılıyor. Neden? `volatile` bunu nasıl çözer?',
      solution: [
        'Derleyici `while (!hazir)` döngüsünde `hazir`’ı değiştiren bir kod görmez (ISR’nin çağrıldığını bilemez). Optimizasyon değişkeni bir kez okuyup yazmaçta tutar ya da döngüyü “sonsuz döngü” olarak derler.',
        'ISR bellekteki değeri değiştirse de döngü yazmaçtaki eski değeri sınamaya devam eder.',
        '`volatile bool hazir;` derleyiciye “bu değer beklenmedik anda değişebilir” der: her erişimde bellekten okunur/belleğe yazılır.',
        'Beklenen noktalar: derleyici optimizasyonu, yazmaçta önbellek, volatile’ın anlamı; volatile’ın atomiklik sağlamadığı.',
      ],
      answer: 'Derleyici değişkeni yazmaçta önbelleğe alır, ISR’nin değişikliğini görmez; volatile her erişimde belleği okumaya zorlar.',
    },
    {
      kind: 'yorum', diff: 2,
      q: 'Saniyede 5 basış yapan sıçramalı bir buton R_f = 10 kΩ / C_f süzgeciyle ölçülüyor. C_f = 1 nF iken “Süzgeç: 25”, C_f = 1 µF iken “Süzgeç: 5”, C_f = 10 µF iken “Süzgeç: 0” okunuyor (basış ≈ 90 ms sürüyor, sıçramalar 2 ms aralıklı). Sonuçları yorumla.',
      solution: [
        '1 nF: τ = 10 µs. 2 ms’lik sıçramalara göre çok küçük; süzgeç hiçbir şey yapmaz, her kenar geçer: 5 basış × 5 kenar = 25.',
        '1 µF: τ = 10 ms ≈ 5 × 2 ms. Sıçramalar eşikleri geçemez; yalnız asıl basış (≈ 90 ms) girişi 1,2·τ ≈ 12 ms’de V_IL’nin altına indirir: doğru sayım 5.',
        '10 µF: τ = 100 ms. Eşiğe inmek ≈ 120 ms ister; basış ≈ 90 ms sürdüğü için giriş eşiğe hiç ulaşmaz: basışlar da yutulur, sayım 0.',
        'Sonuç: τ, sıçrama süresinin birkaç katı ama basış süresinin çok altında seçilmelidir.',
      ],
      answer: 'Küçük τ sıçramayı geçirir (25), uygun τ yalnız basışları geçirir (5), büyük τ basışları da yutar (0).',
    },
    {
      kind: 'tasarim', diff: 3,
      q: 'Sıçraması en çok 5 ms süren, en kısa basışı 50 ms olan bir buton için güvenilir bir basış sayacı tasarla. Donanım (RC) ve yazılım çözümünden birini seç; değerleri ve algoritmayı ver, gerekçelendir.',
      given: ['Uno, 5 V; iç pull-up ≈ 35 kΩ', 'Sıçrama ≤ 5 ms, basış ≥ 50 ms'],
      solution: [
        '**Yazılım çözümü (önerilen):** kesme `CHANGE` kipinde; ISR yalnız `sonKenar = millis(); degisti = true;` yazar. `loop()` içinde `degisti && millis() − sonKenar ≥ 10 ms` ise pini okur; kararlı seviye HIGH→LOW değiştiyse sayar.',
        'Bekleme süresi: sıçramadan uzun (10 ms > 5 ms), en kısa basıştan çok kısa (10 ms ≪ 50 ms). ISR kısa kalır; ek donanım gerekmez.',
        '**Donanım alternatifi:** dış pull-up 10 kΩ + seri 10 kΩ + C. τ ≈ 4 × 5 ms = 20 ms → C ≈ 20 ms / 10 kΩ = 2 µF (2,2 µF). Gecikme ≈ 1,2·τ ≈ 26 ms < 50 ms: basış kaybolmaz.',
        'Karşılaştırma: RC gecikme ekler ve kenar yavaş olduğu için Schmitt tetikli giriş ister (AVR girişinde küçük bir histerezis vardır, 74HC14 daha güvenlidir); yazılım çözümü esnek ve ücretsizdir ama işlemci zamanı ve kod disiplini ister.',
        'Değerlendirme: bekleme/τ seçiminin iki sınırla (sıçrama, basış) gerekçelendirilmesi; ISR’nin kısa tutulması.',
      ],
      answer: 'Örneğin: ISR zaman damgası alır, loop 10 ms sakinlikten sonra kararlı seviyeyi okur (ya da RC: 10 kΩ + 2,2 µF, τ ≈ 22 ms, Schmitt girişle).',
    },
    {
      kind: 'hesap', diff: 3,
      q: `INT0 kesmesi ${INT0_F / 1000} kHz’de gelir ve ISR’si ${fmt(INT0_T * 1e6, 0)} µs sürer; Timer1 kesmesi ${TMR_F / 1000} kHz’de gelir ve ISR’si ${fmt(TMR_T * 1e6, 0)} µs sürer. Toplam işlemci yükü nedir? AVR’de ISR’ler iç içe girmiyorsa INT0’ın en kötü bekleme süresi yaklaşık kaçtır (giriş için 2 µs ekle)? INT0 olayları en sık 60 µs aralıkla gelirse kaçırma olur mu?`,
      given: [`INT0: ${INT0_F} Hz, ${fmt(INT0_T * 1e6, 0)} µs`, `Timer1: ${TMR_F} Hz, ${fmt(TMR_T * 1e6, 0)} µs`],
      solution: [
        `Yük = ${INT0_F}·${fmt(INT0_T * 1e6, 0)} µs + ${TMR_F}·${fmt(TMR_T * 1e6, 0)} µs = ${fmt(INT0_F * INT0_T, 2)} + ${fmt(TMR_F * TMR_T, 2)} = ${fmt(LOAD12, 2)} → %${fmt(LOAD12 * 100, 0)}.`,
        'INT0 önceliklidir ama çalışmakta olan Timer1 ISR’sini kesemez: en kötü durumda Timer1 ISR’si yeni başlamıştır.',
        `En kötü bekleme ≈ ${fmt(TMR_T * 1e6, 0)} + 2 = ${LAT12} µs.`,
        `INT0 bayrağı tek bitliktir ve ISR’ye girilince donanımca silinir. Olay ancak bayrak silinmeden önce ikinci bir olay gelirse kaybolur. En kötü bekleme ${LAT12} µs < 60 µs: ikinci olay bayrak silindikten sonra (INT0 ISR’si çalışırken) gelir, bayrağı yeniden kurar ve ISR bitince hizmet görür. Kaçırma **olmaz**, ama pay yalnız ${fmt(60 - LAT12, 0)} µs’dir; olaylar ${LAT12} µs’den sık gelirse ya da Timer1 ISR’si uzarsa olay kaybolur.`,
        'Payı büyütmek için: Timer1 ISR’sini kısaltmak (işi loop’a taşımak) ya da Timer1 ISR’sinde `sei()` ile iç içe kesmeye izin vermek (dikkatle).',
      ],
      answer: `Yük %${fmt(LOAD12 * 100, 0)}; en kötü gecikme ≈ ${LAT12} µs; 60 µs aralıkta kaçırma olmaz (${LAT12} µs < 60 µs), ama pay yalnız ${fmt(60 - LAT12, 0)} µs`,
      verify: [[LOAD12, 0.25, 0.0001], [LAT12, TMR_T * 1e6 + 2, 0.0001]],
    },
  ],
};

const adc = {
  id: 'l31-adc',
  intro: [
    { h: 'Örnekle-tut ve ardışıl yaklaşım (SAR)' },
    { p: 'ADC, sürekli bir gerilimi sayıya çevirir. ATmega328P’deki çevirici **ardışıl yaklaşımlı (SAR)** tiptir: önce **örnekle-tut** kondansatörü (≈ 14 pF) girişe bağlanıp gerilimi “dondurur”, sonra bir DAC ve karşılaştırıcıyla **ikili arama** yapılır. En anlamlı bitten başlanır: deneme gerilimi girişten küçük ya da eşitse bit tutulur, değilse silinir. N bit için N karşılaştırma gerekir.' },
    { formula: 'LSB = V_ref / 2ᴺ          kod = ⌊ V_giriş · 2ᴺ / V_ref ⌋          niceleme hatası: 0…1 LSB (taban) ya da ± ½ LSB (yuvarlama)', where: `N: bit sayısı, V_ref: referans. 10 bit, 5 V → LSB = ${fmt(LSB5 * 1000, 3)} mV. Ders kitabı modeli tabanı (⌊ ⌋) kullanır; ATmega veri sayfasının ideal eğrisi yuvarlamaya karşılık gelir. İki model arasındaki fark en çok 1 LSB’dir; hangi modeli kullandığını belirt.` },
    { formula: 't_çevrim = 13 / f_ADC          f_ADC = f_clk / N_ön', where: `Doğru çevrim için f_ADC = 50–200 kHz. 16 MHz / 128 = 125 kHz → ${fmt(T_CONV * 1e6, 0)} µs → en çok ≈ ${fmt(FS_MAX, 0)} örnek/s (ilk çevrim 25 çevrim sürer).` },
    { h: 'Referans ve oranlı ölçüm' },
    { p: 'Kod, girişin referansa **oranıdır**. Referans AVCC (≈ 5 V), iç 1,1 V ya da AREF pinindeki dış gerilim olabilir. Potansiyometre ya da gerilim bölücü de aynı 5 V’tan besleniyorsa besleme değişse bile kod değişmez (**oranlı ölçüm**). Mutlak gerilim ölçerken ise referansın doğruluğu sonucun doğruluğudur.' },
    { h: 'Ortalama ve gürültü' },
    { list: ['Rastgele gürültü M örneğin ortalamasıyla √M kat azalır; 4ⁿ örnek n ek bit verir (yeterli gürültü varsa).', 'Periyodik girişim (50 Hz uğultu) örnekler girişimin **tam periyoduna** (20 ms ya da katları) yayılırsa sıfırlanır.', 'İdeal niceleme SNR’si: 6,02·N + 1,76 dB (10 bit → ≈ 62 dB).', 'Kaynak direnci büyükse örnekle-tut kondansatörü yerleşemez; ≤ 10 kΩ önerilir.'] },
    { box: 'mistake', text: 'Koddan gerilime dönerken 1024 yerine 1023 ya da tersini karıştırmak, kodu V_ref’in kendisinin “1024” okunacağını sanmak: en büyük kod 1023’tür ve V_ref − 1 LSB’ye karşılık gelir. Ayrıca örnekleri art arda (beklemeden) alıp ortalamak 50 Hz uğultuyu bastırmaz: hepsi sinüsün aynı noktasına düşer.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'SAR ADC’de neden bir örnekle-tut devresine ihtiyaç vardır? Olmasaydı ne olurdu?',
      solution: [
        'SAR çevirici bir sonucu N ardışık karşılaştırmayla, yani belirli bir sürede (ATmega’da 13 ADC çevrimi ≈ 104 µs) bulur.',
        'Bu süre boyunca giriş değişirse her karşılaştırma farklı bir gerilime göre yapılır; ikili aramanın varsayımı (giriş sabit) bozulur ve sonuç anlamsız kodlar (özellikle büyük bitlerde hata) içerebilir.',
        'Örnekle-tut, girişi kısa bir anda kondansatöre alıp çevrim boyunca **sabit** tutar; böylece kod belirli bir anın değerine karşılık gelir.',
        'Beklenen noktalar: çevrim süresi, girişin sabit kalması varsayımı, kondansatörün işlevi.',
      ],
      answer: 'Çevrim N karşılaştırma sürer; giriş bu sürede değişmemelidir. Örnekle-tut girişi bir anda yakalayıp sabit tutar.',
    },
    {
      kind: 'hesap', diff: 1,
      q: '`analogReference(INTERNAL)` ile 1,1 V referans seçilmiş 10 bitlik ADC’de 1 LSB kaç mV’tur? 5 V referansa göre çözünürlük kaç kat incelir?',
      given: ['N = 10, V_ref = 1,1 V (karşılaştırma: 5 V)'],
      solution: [
        `LSB = 1,1 V / 1024 = ${fmt(LSB11 * 1000, 4)} mV.`,
        `5 V’ta LSB = ${fmt(LSB5 * 1000, 3)} mV; oran = ${fmt(LSB5 / LSB11, 2)} kat.`,
        'Bedel: ölçülebilen en büyük gerilim de 1,1 V’a iner; daha büyük girişler bölücüyle küçültülmelidir.',
      ],
      answer: `${fmt(LSB11 * 1000, 3)} mV (≈ ${fmt(LSB5 / LSB11, 2)} kat daha ince)`,
      verify: [[LSB11 * 1000, 1.07421875, 0.0001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `10 bit, V_ref = 5 V bir ADC’ye ${fmt(V3, 2)} V uygulanıyor. Kitap (taban) modeli ve yuvarlama modeli hangi kodu verir?`,
      given: [`V = ${fmt(V3, 2)} V, N = 10, V_ref = 5 V`],
      solution: [
        `V·1024/V_ref = ${fmt(V3, 2)}·1024/5 = ${fmt((V3 * 1024) / VCC, 2)}.`,
        `Taban: ⌊${fmt((V3 * 1024) / VCC, 2)}⌋ = ${CODE3F}.`,
        `Yuvarlama: ${CODE3R}.`,
        `Fark 1 LSB (${fmt(LSB5 * 1000, 2)} mV): gerçek yonganın tipik ±2 LSB mutlak doğruluğu içinde.`,
      ],
      answer: `Taban: ${CODE3F}, yuvarlama: ${CODE3R}`,
      verify: [[CODE3F, 409, 0]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `10 bit, 5 V referanslı ADC ${CODE4} kodunu veriyor. Taban modeline göre giriş hangi aralıktadır ve en iyi tahmin nedir?`,
      given: [`kod = ${CODE4}, LSB = ${fmt(LSB5 * 1000, 3)} mV`],
      solution: [
        `Taban modelinde kod k, k·LSB ≤ V < (k + 1)·LSB demektir.`,
        `Aralık: ${CODE4}·${fmt(LSB5 * 1000, 4)} mV = ${fmt(CODE4 * LSB5, 4)} V ile ${fmt((CODE4 + 1) * LSB5, 4)} V arası.`,
        `En iyi tahmin aralığın ortası: (k + ½)·LSB = ${fmt(V4, 4)} V; hata ±½ LSB = ±${fmt(LSB5 * 500, 2)} mV.`,
      ],
      answer: `${fmt(CODE4 * LSB5, 3)} V ≤ V < ${fmt((CODE4 + 1) * LSB5, 3)} V; tahmin ≈ ${fmt(V4, 3)} V`,
      verify: [[V4, 3.42041, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'ADC ön bölücüsü 128 iken bir çevrim kaç µs sürer, saniyede en çok kaç örnek alınır? Örnekleme teoremine göre ölçülebilecek en yüksek işaret frekansı kuramsal olarak nedir?',
      given: ['f_clk = 16 MHz, N_ön = 128, çevrim 13 ADC saat çevrimi'],
      solution: [
        `f_ADC = 16 MHz / 128 = ${fmt(F_CPU / 128 / 1000, 0)} kHz → bir ADC çevrimi 8 µs.`,
        `t_çevrim = 13 · 8 µs = ${fmt(T_CONV * 1e6, 0)} µs.`,
        `f_s,max = 1 / ${fmt(T_CONV * 1e6, 0)} µs ≈ ${fmt(FS_MAX, 0)} örnek/s.`,
        `Nyquist: f_işaret < f_s/2 ≈ ${fmt(FS_MAX / 2, 0)} Hz (pratikte bunun epey altı; örtüşmeyi önleyen bir alçak geçiren gerekir).`,
      ],
      answer: `${fmt(T_CONV * 1e6, 0)} µs, ≈ ${fmt(FS_MAX, 0)} örnek/s, f_max < ${fmt(FS_MAX / 2, 0)} Hz`,
      verify: [[FS_MAX, 9615.38, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `4 bitlik bir SAR çevirici (V_ref = 5 V) ${fmt(SAR_V, 1)} V’luk girişi çeviriyor. Her adımdaki deneme kodunu, deneme gerilimini ve kararı yaz; sonuç kodu bul.`,
      given: [`LSB = 5/16 = ${fmt(SAR_STEPS.lsb, 4)} V`, `V_giriş = ${fmt(SAR_V, 1)} V`],
      solution: [
        ...SAR_STEPS.out.map((s, i) => `Adım ${i + 1}: deneme ${s.trial.toString(2).padStart(4, '0')} → ${fmt(s.vt, 4)} V ${s.keep ? '≤' : '>'} ${fmt(SAR_V, 1)} V ⇒ bit ${s.keep ? 'tutulur' : 'silinir'}.`),
        `Sonuç: ${SAR_STEPS.code.toString(2).padStart(4, '0')} = ${SAR_STEPS.code} (sağlama: ⌊${fmt(SAR_V, 1)}/${fmt(SAR_STEPS.lsb, 4)}⌋ = ${Math.floor(SAR_V / SAR_STEPS.lsb)}).`,
      ],
      answer: `Kod ${SAR_STEPS.code.toString(2).padStart(4, '0')} = ${SAR_STEPS.code}`,
      verify: [[SAR_STEPS.code, Math.floor(SAR_V / (VCC / 16)), 0]],
    },
    {
      kind: 'turetme', diff: 3,
      q: 'İdeal bir N bitlik ADC’nin tam ölçek sinüste niceleme SNR’sinin 6,02·N + 1,76 dB olduğunu türet. 10 bit için değeri hesapla.',
      solution: [
        'Niceleme hatası e, −q/2…+q/2 aralığında düzgün dağılır (q = 1 LSB). Ortalama kare: ⟨e²⟩ = (1/q)∫ e² de = q²/12 ⇒ e_rms = q/√12.',
        'Tam ölçek sinüs: tepe-tepe 2ᴺ·q ⇒ tepe 2ᴺ·q/2, RMS = 2ᴺ·q/(2√2).',
        'SNR = 20·log₁₀[(2ᴺq/(2√2)) / (q/√12)] = 20·log₁₀(2ᴺ) + 20·log₁₀(√12/(2√2)) = 20·N·log₁₀2 + 20·log₁₀√1,5.',
        '20·log₁₀2 ≈ 6,02 dB ve 20·log₁₀√1,5 ≈ 1,76 dB ⇒ SNR = 6,02·N + 1,76 dB.',
        `N = 10: ${fmt(SNR10, 2)} dB (doğrudan hesap ${fmt(SNR10_EXACT, 2)} dB). Ölçülen SINAD’dan etkin bit sayısı ENOB = (SINAD − 1,76)/6,02 bulunur.`,
      ],
      answer: `SNR = 6,02N + 1,76 dB; 10 bit ≈ ${fmt(SNR10_EXACT, 1)} dB`,
      verify: [[SNR10, SNR10_EXACT, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `2,5 V’luk bir sensör gerilimine ${fmt(HUM_A, 2)} V tepe genlikli 50 Hz uğultu binmiş. Tek tek alınan 10 bitlik (5 V) örneklerin tepe-tepe yayılımı kaç LSB olur? Kaç bit “anlamsızlaşır”?`,
      given: [`Uğultu: ${fmt(HUM_A, 2)} V tepe (tepe-tepe ${fmt(2 * HUM_A, 2)} V)`, `LSB = ${fmt(LSB5 * 1000, 3)} mV`],
      solution: [
        `Yayılım = ${fmt(2 * HUM_A, 2)} V / ${fmt(LSB5 * 1000, 3)} mV = ${fmt(HUM_LSB, 1)} LSB.`,
        `log₂(${fmt(HUM_LSB, 1)}) ≈ ${fmt(Math.log2(HUM_LSB), 1)}: alt ≈ ${Math.ceil(Math.log2(HUM_LSB))} bit uğultuyla dolu.`,
        'Çare: örnekleri 20 ms’lik tam periyoda yaymak (uğultu sıfırlanır) ya da donanım süzgeci.',
      ],
      answer: `≈ ${fmt(HUM_LSB, 0)} LSB; alt ≈ ${Math.ceil(Math.log2(HUM_LSB))} bit anlamsız`,
      verify: [[HUM_LSB, 61.44, 0.001]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `10 bitlik ADC’den ${OS_M} örnek alınıp toplanıyor (gürültü yeterli). Kaç ek bit kazanılır, yeni LSB kaç mV olur ve bir sonuç ne kadar sürer (çevrim ${fmt(T_CONV * 1e6, 0)} µs)?`,
      given: [`M = ${OS_M}`, `t_çevrim = ${fmt(T_CONV * 1e6, 0)} µs, V_ref = 5 V`],
      solution: [
        `n ek bit için 4ⁿ örnek gerekir: 4ⁿ = ${OS_M} ⇒ n = ${fmt(OS_BITS, 0)}.`,
        `Yeni çözünürlük 12 bit: LSB = 5 V / 4096 = ${fmt(LSB12 * 1000, 3)} mV.`,
        `Toplam 16 · 1023 = 16 368’e kadar çıkar; 12 bit sonuç için toplam 4’e bölünür (2 bit sağa kaydırma).`,
        `Süre: ${OS_M} · ${fmt(T_CONV * 1e6, 0)} µs = ${fmt(OS_T * 1000, 3)} ms → ≈ ${fmt(1 / OS_T, 0)} sonuç/s.`,
      ],
      answer: `${fmt(OS_BITS, 0)} ek bit, LSB ≈ ${fmt(LSB12 * 1000, 2)} mV, ≈ ${fmt(OS_T * 1000, 2)} ms`,
      verify: [[LSB12 * 1000, 1.2207, 0.001], [OS_T * 1000, 1.664, 0.001]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Örnekle-tut kondansatörü C_SH = ${fmt(CSH * 1e12, 0)} pF, kaynak direnci R_s = ${fmt(RS / 1000, 0)} kΩ. 10 bitlik doğruluk (½ LSB) için en kötü durumda gereken yerleşme süresi t ≥ R_s·C_SH·ln(2ᴺ⁺¹) kaç µs? ATmega’nın örnekleme penceresi (1,5 ADC çevrimi, f_ADC = 125 kHz) yeterli mi?`,
      given: [`R_s = ${fmt(RS / 1000, 0)} kΩ, C_SH = ${fmt(CSH * 1e12, 0)} pF, N = 10`],
      solution: [
        `τ = R_s·C_SH = ${fmt(RS / 1000, 0)} kΩ · ${fmt(CSH * 1e12, 0)} pF = ${fmt(RS * CSH * 1e9, 0)} ns.`,
        `ln(2¹¹) = ${fmt(Math.log(2 ** 11), 3)} ⇒ t ≥ ${fmt(RS * CSH * 1e9, 0)} ns · ${fmt(Math.log(2 ** 11), 3)} = ${fmt(T_SETTLE * 1e6, 3)} µs.`,
        `Örnekleme penceresi: 1,5 / 125 kHz = ${fmt(T_SAMPLE * 1e6, 0)} µs ≫ ${fmt(T_SETTLE * 1e6, 2)} µs: yeterli.`,
        'R_s 100 kΩ olsaydı t ≈ 10,7 µs olurdu: sınırda. Bu yüzden ≤ 10 kΩ önerilir; büyük dirençli kaynaklara tampon (op-amp) ya da girişe 100 nF kondansatör konur.',
      ],
      answer: `≈ ${fmt(T_SETTLE * 1e6, 2)} µs; ${fmt(T_SAMPLE * 1e6, 0)} µs’lik pencere yeterli`,
      verify: [[T_SETTLE * 1e6, 1.0674, 0.001]],
    },
    {
      kind: 'yorum', diff: 2,
      q: '50 Hz uğultulu bir girişte 16 örnek art arda (beklemesiz) alınıp ortalandığında yayılım hiç azalmıyor; 16 örnek 1,25 ms arayla alındığında yayılım 2 LSB’ye iniyor; 16 örnek 0,625 ms arayla (10 ms’ye) yayıldığında yayılım yalnızca bir miktar azalıyor. Bu üç sonucu yorumla.',
      solution: [
        'Art arda: 16 çevrim ≈ 1,7 ms sürer; uğultunun periyodu 20 ms. Örnekler sinüsün hemen hemen aynı noktasına düşer; ortalama da o noktanın değeridir. Ortalama, yavaş değişen bir girişimi bastırmaz.',
        '1,25 ms × 16 = 20 ms: pencere tam bir periyot. Eşit aralıklı örneklerin bir periyottaki toplamı sinüs için sıfırdır; geriye DC değer kalır. Kalan 2 LSB niceleme ve küçük zamanlama hatasıdır.',
        '10 ms (yarım periyot): yarım sinüsün ortalaması sıfır değildir ve pencerenin başladığı faza bağlıdır; bastırma kısmi kalır.',
        'Genel kural: periyodik girişim için pencere girişim periyodunun tam katı olmalı (hassas multimetrelerin tümleme süresi de bu yüzden 20 ms’nin katıdır).',
      ],
      answer: 'Bastırma, pencere uğultunun tam periyoduna (20 ms) eşitken olur; kısa pencere hiçbir şey yapmaz, yarım periyot kısmi bastırır.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: `0…${BAT_MAX} V arası bir akü gerilimi Uno’nun 10 bitlik ADC’siyle (V_ref = 5 V) ölçülecek. Bir gerilim bölücü tasarla: dirençleri seç, ${BAT_MAX} V’ta ADC girişini, çözünürlüğü (V/LSB) ve kaynak direncini hesapla; seçimini gerekçelendir.`,
      given: ['V_ref = 5 V, 10 bit', 'Önerilen kaynak direnci ≤ 10 kΩ', 'Kısa süreli aşım (ör. şarj sırasında 21–22 V) olabilir'],
      solution: [
        'Oran en az 20/5 = 4 olmalı (k ≤ 0,25); aşım için pay bırakılır.',
        `Seçim: R1 = ${R1B} kΩ, R2 = ${R2B} kΩ ⇒ k = ${R2B}/${R1B + R2B} = ${fmt(K_DIV, 4)}. ${BAT_MAX} V → ${fmt(V_AT_MAX, 3)} V (< 5 V, ≈ %${fmt((1 - V_AT_MAX / 5) * 100, 0)} pay; 21,5 V’a kadar ölçülebilir).`,
        `Çözünürlük: LSB/k = ${fmt(LSB5 * 1000, 3)} mV / ${fmt(K_DIV, 4)} = ${fmt(RES_BAT * 1000, 1)} mV/LSB.`,
        `Kaynak direnci (Thevenin): R1‖R2 = ${fmt(R_TH, 2)} kΩ ≤ 10 kΩ: örnekle-tut doğru yerleşir. Bölücü akımı 20 V / ${R1B + R2B} kΩ ≈ ${fmt((20 / (R1B + R2B)) * 1000, 0)} µA: aküyü önemsiz yükler.`,
        'İsteğe bağlı: girişe 100 nF (gürültü ve örnekleme anı için yük deposu), ters/aşırı gerilime karşı seri direnç zaten akımı sınırlar. Yazılımda V = kod·(5/1024)/k.',
      ],
      answer: `Örn. R1 = ${R1B} kΩ, R2 = ${R2B} kΩ: ${BAT_MAX} V → ${fmt(V_AT_MAX, 2)} V, ≈ ${fmt(RES_BAT * 1000, 0)} mV/LSB, R_kaynak ≈ ${fmt(R_TH, 1)} kΩ`,
      verify: [[V_AT_MAX, 4.6512, 0.001], [RES_BAT * 1000, 20.996, 0.001]],
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Bir potansiyometre 5 V ile GND arasına bağlı, orta ucu A0’da. USB beslemesi 5,0 V’tan 4,7 V’a düşünce ADC kodu değişmiyor; ama `analogReference(INTERNAL)` kullanılınca değişiyor. Açıkla.',
      solution: [
        'Varsayılan referans AVCC, yani beslemenin kendisidir. Potansiyometrenin çıkışı da beslemenin sabit bir kesridir: V_A0 = α·V_CC.',
        'Kod = V_A0·1024/V_ref = α·V_CC·1024/V_CC = α·1024: besleme sadeleşir (**oranlı ölçüm**).',
        'İç 1,1 V referansta V_ref sabittir; kod = α·V_CC·1024/1,1 artık V_CC ile değişir. (Üstelik 1,1 V’tan büyük gerilimler doyar.)',
        'Sonuç: oranlı sensörlerde (potansiyometre, köprü, oranlı basınç sensörü) referans besleme olmalı; mutlak gerilim ölçümünde ise kararlı bir referans gerekir.',
      ],
      answer: 'AVCC referansında hem giriş hem referans beslemeyle orantılı: oran değişmez. Sabit referansta oran beslemeye bağlı hâle gelir.',
    },
  ],
};

const uart = {
  id: 'l31-uart',
  intro: [
    { h: 'Asenkron seri çerçeve' },
    { p: 'UART ortak saat hattı olmadan, tek bir telden baytları sırayla gönderir. Hat boşta **1**’dir. Her karakter bir **başlangıç biti (0)** ile başlar, ardından **veri bitleri en düşük anlamlı bit (LSB) önce** gelir, isteğe bağlı **eşlik biti** eklenir ve **bitiş biti (1)** ile biter. “8N1” = 8 veri, eşlik yok, 1 bitiş: karakter başına 10 bit.' },
    { formula: 'T_bit = 1 / baud          karakter süresi = (1 + 8 + P + S)·T_bit          UBRR = f_clk / (16·baud) − 1', where: `P: eşlik biti (0/1), S: bitiş biti sayısı. 9600 baud → T_bit = ${fmt(T_BIT96, 2)} µs. UBRR tam sayıya yuvarlanır; gerçek hız f_clk/(16·(UBRR + 1)) olur. U2X (çift hız) kipinde 16 yerine 8 yazılır.` },
    { h: 'Alıcı nasıl örnekler, ne kadar hata kaldırır?' },
    { p: 'Alıcı saatini yalnız **başlangıç bitinin düşen kenarında** eşler; sonra her biti ortasında (1,5·T, 2,5·T, …) örnekler. AVR donanımı bit başına 16 alt örnek alır ve ortadaki üçünün çoğunluk kararını kullanır. Verici ile alıcının hızları farklıysa örnek anı her bitte biraz kayar; son örnek (8N1’de bitiş biti, 9,5·T) bit sınırını geçmemelidir.' },
    { formula: '|hata| · 9,5 < 0,5   ⇒   |hata| < 0,5 / 9,5 ≈ %5,3', where: 'hata: iki tarafın bit sürelerinin bağıl farkı (toplam). 16× alt örneklemenin ±1/16 bitlik belirsizliği ve kenar yavaşlığı payı azaltır; pratikte her taraf için ±%2 hedeflenir.' },
    { h: 'Eşlik ve fiziksel katman' },
    { list: ['**Çift eşlik**: veri bitlerinin ÖZEL VEYA’sı; 1’lerin toplamı (eşlik dahil) çift olur. Tek sayıda bit hatasını sezer, çift sayıda hatayı göremez, düzeltemez.', '**TTL UART**: 0/5 V (ya da 0/3,3 V), boşta 1 = yüksek.', '**RS-232**: ±3…±15 V, ters mantık (1 = negatif); MAX232 gibi bir sürücü gerekir.', '**RS-485**: farklı (diferansiyel) hat; uzun mesafe ve gürültüye dayanıklı, çok düğümlü.'] },
    { box: 'mistake', text: 'Yazılımsal UART’ta bekleme süresine yalnız 1/baud yazıp döngünün kendi süresini unutmak: 104 µs + 3 deyim × 4 µs = 116 µs, hata %11. Eşliği veri döngüsünün içinde hesaplamak da her bite süre ekler; hesap gönderimden önce yapılmalı.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'UART neden “asenkron” denir? Başlangıç ve bitiş bitleri hangi sorunu çözer?',
      solution: [
        'Senkron haberleşmede (SPI, I²C) veriyle birlikte ayrı bir **saat hattı** taşınır; alıcı o saatle örnekler. UART’ta saat hattı yoktur: iki taraf yalnız **önceden anlaşılmış baud hızına** güvenir.',
        'Başlangıç biti (1 → 0 kenarı) alıcıya “karakter başlıyor” der ve alıcı kendi saatini bu kenara eşler. Böylece her karakterde saat yeniden hizalanır; hız farkı yalnız bir karakter boyunca birikir.',
        'Bitiş biti hattı 1’e döndürür: bir sonraki başlangıç kenarının görülebilmesini garanti eder ve çerçeve hatasını (bitiş yerinde 0) sezmeyi sağlar.',
      ],
      answer: 'Ortak saat yok; başlangıç kenarı her karakterde alıcı saatini eşler, bitiş biti hattı boşa döndürüp yeni kenarı mümkün kılar.',
    },
    {
      kind: 'hesap', diff: 1,
      q: '115 200 baud, 8N1’de bir bitin süresi, bir karakterin süresi ve saniyede en çok aktarılan bayt sayısı nedir?',
      given: ['baud = 115 200, 8N1 (10 bit/karakter)'],
      solution: [
        `T_bit = 1/115 200 = ${fmt(TB115, 3)} µs.`,
        `Karakter = 10 · ${fmt(TB115, 3)} = ${fmt(10 * TB115, 2)} µs.`,
        `Bayt/s = 115 200 / 10 = ${fmt(BPS115, 0)}.`,
      ],
      answer: `T_bit ≈ ${fmt(TB115, 2)} µs, karakter ≈ ${fmt(10 * TB115, 1)} µs, ${fmt(BPS115, 0)} bayt/s`,
      verify: [[1e6 / (10 * TB115), BPS115, 0.0001], [TB115, 8.6806, 0.001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: '16 MHz saatle 19 200 baud için UBRR’ye hangi tam sayı yazılır? Gerçek baud hızı ve hata nedir?',
      given: ['f_clk = 16 MHz, normal kip (16×)'],
      solution: [
        `UBRR = 16 000 000/(16·19 200) − 1 = ${fmt(ubrr(F_CPU, 19200), 2)} → ${U19}.`,
        `Gerçek hız = 16 MHz/(16·${U19 + 1}) = ${fmt(B19, 1)} baud.`,
        `Hata = %${fmt(E19 * 100, 2)}: ±%2’nin çok altında.`,
      ],
      answer: `UBRR = ${U19}, ${fmt(B19, 0)} baud, hata %${fmt(E19 * 100, 2)}`,
      verify: [[B19, 19230.77, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: '16 MHz’de 115 200 baud için normal kip (16×) ve U2X kipi (8×) ile UBRR değerlerini ve hız hatalarını bul. Hangisi seçilmeli?',
      given: ['f_clk = 16 MHz', 'Normal: UBRR = f/(16·baud) − 1; U2X: UBRR = f/(8·baud) − 1'],
      solution: [
        `Normal: ${fmt(ubrr(F_CPU, 115200), 2)} → ${U115N}; hız = 16 MHz/(16·${U115N + 1}) = ${fmt(B115N, 0)} baud; hata %${fmt(E115N * 100, 2)}.`,
        `U2X: ${fmt(ubrr(F_CPU, 115200, 8), 2)} → ${U115X}; hız = 16 MHz/(8·${U115X + 1}) = ${fmt(B115X, 0)} baud; hata %${fmt(E115X * 100, 2)}.`,
        'Normal kipin hatası ±%2’yi aşıyor; karşı taraf da hatalıysa toplam %5’e yaklaşır. U2X daha iyidir (Arduino çekirdeği de bu durumda U2X kullanır); yine de %2’nin biraz üstünde olduğundan karşı tarafın doğru olması gerekir.',
      ],
      answer: `Normal: UBRR = ${U115N}, hata %${fmt(E115N * 100, 1)}; U2X: UBRR = ${U115X}, hata %${fmt(E115X * 100, 1)} → U2X`,
      verify: [[E115N * 100, -3.5494, 0.001], [E115X * 100, 2.1242, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `‘A’ (${hex2(CH_A)}) karakteri 8E1 (çift eşlik) çerçevesiyle gönderiliyor. Hatta zaman sırasıyla görünen 11 biti yaz.`,
      given: [`${hex2(CH_A)} = ${bin8(CH_A)}`, 'LSB önce; çift eşlik'],
      solution: [
        'Başlangıç biti: 0.',
        `Veri, LSB önce: ${FRAME_A.slice(1, 9).join(' ')}.`,
        `Eşlik: veride ${ones(CH_A)} tane 1 var (çift) ⇒ eşlik biti ${PAR_A}.`,
        'Bitiş: 1.',
        `Tam dizi: ${FRAME_A.join(' ')}.`,
      ],
      answer: `${FRAME_A.join(' ')}`,
      verify: [[PAR_A, 0, 0], [FRAME_A.reduce((s, b) => s + b, 0) - 1, ones(CH_A) + PAR_A, 0]],
    },
    {
      kind: 'hesap', diff: 2,
      q: '1 KB’lik (1024 bayt) bir dosya 9600 baud’da 8N1 ve 8E1 ile gönderiliyor. Her biri kaç saniye sürer (karakterler arası boşluk yok)?',
      given: ['baud = 9600; 8N1: 10 bit, 8E1: 11 bit'],
      solution: [
        `8N1: 1024·10/9600 = ${fmt(KB_T_8N1, 3)} s.`,
        `8E1: 1024·11/9600 = ${fmt(KB_T_8E1, 3)} s.`,
        `Eşlik biti süreyi %${fmt((11 / 10 - 1) * 100, 0)} uzatır; karşılığında tek bit hataları sezilir.`,
      ],
      answer: `8N1 ≈ ${fmt(KB_T_8N1, 2)} s, 8E1 ≈ ${fmt(KB_T_8E1, 2)} s`,
      verify: [[KB_T_8E1 / KB_T_8N1, 1.1, 0.0001], [KB_T_8N1, 1.0667, 0.001]],
    },
    {
      kind: 'turetme', diff: 3,
      q: 'Alıcı saatini başlangıç kenarında eşleyip bitleri ortalarından örnekliyor. 8N1 için izin verilen toplam hız hatasının ≈ %5,3, 8E1 için ≈ %4,8 olduğunu türet. 16× alt örneklemenin ±1/16 bitlik kenar belirsizliği hesaba katılırsa 8N1 sınırı ne olur?',
      solution: [
        'Hız hatası e ise her bit süresinde örnek anı e·T kayar. k. örnek başlangıç kenarından (k + 0,5)·T sonra alınır; kayma (k + 0,5)·e·T.',
        'Örneğin doğru bitte kalması için kayma yarım biti geçmemeli: (k + 0,5)·|e| < 0,5.',
        `8N1’de son örnek bitiş bitidir: k + 0,5 = 9,5 ⇒ |e| < 0,5/9,5 = %${fmt(TOL_8N1 * 100, 2)}.`,
        `8E1’de bir bit fazla: 10,5 ⇒ |e| < 0,5/10,5 = %${fmt(TOL_8E1 * 100, 2)}.`,
        `16× alt örneklemede başlangıç kenarı en çok 1/16 bit geç fark edilir; yarım bitlik paydan düşülür: |e| < (0,5 − 1/16)/9,5 = %${fmt(TOL_16X * 100, 2)}. Bu toplam hata iki tarafa bölünür; bu yüzden her taraf için ≈ ±%2 hedeflenir.`,
      ],
      answer: `8N1: %${fmt(TOL_8N1 * 100, 1)}, 8E1: %${fmt(TOL_8E1 * 100, 1)}, alt örnekleme payıyla ≈ %${fmt(TOL_16X * 100, 1)}`,
      verify: [[TOL_8N1 * 100, 5.263, 0.001], [TOL_16X * 100, 4.605, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Yazılımsal bir UART 9600 baud için `delayMicroseconds(104)` bekliyor; bit başına ayrıca 3 deyim × 4 µs harcanıyor. Gerçek bit süresi, hız hatası ve bitiş bitinin ortasında (9,5 bit) biriken kayma nedir? Alıcı doğru okur mu?',
      given: ['Bekleme 104 µs, 3 deyim × 4 µs', `İdeal T_bit = ${fmt(T_BIT96, 2)} µs`],
      solution: [
        `T = 104 + 12 = ${T_SW} µs.`,
        `Hata = (${T_SW} − ${fmt(T_BIT96, 2)})/${fmt(T_BIT96, 2)} = %${fmt(E_SW * 100, 2)}.`,
        `9,5 bitteki kayma = 9,5 · ${fmt(E_SW, 4)} = ${fmt(SLIP_SW, 2)} bit > 0,5 bit.`,
        'Alıcı son bitleri bir bit kaymış okur: veri bozulur, bitiş biti yerinde 0 görülürse çerçeve hatası verir. Düzeltme: bekleme = 104 − 12 = 92 µs.',
      ],
      answer: `${T_SW} µs, hata %${fmt(E_SW * 100, 1)}, kayma ≈ ${fmt(SLIP_SW, 2)} bit — alıcı yanlış okur`,
      verify: [[SLIP_SW, 1.0792, 0.001]],
    },
    {
      kind: 'hesap', diff: 3,
      q: '8 MHz’lik bir kartta 115 200 baud için en yakın UBRR = 3 seçiliyor. Gerçek hız ve hata nedir? 7,3728 MHz’lik bir “baud kristali” ile UBRR ve hata ne olur?',
      given: ['Normal kip (16×)'],
      solution: [
        `8 MHz: hız = 8 MHz/(16·4) = ${fmt(B8M, 0)} baud; hata = %${fmt(E8M * 100, 2)}: %5,3 sınırının bile üstünde.`,
        `7,3728 MHz: UBRR = 7 372 800/(16·115 200) − 1 = ${fmt(U_X, 3)} — tam sayı!`,
        `Gerçek hız = 7 372 800/(16·${fmt(U_X + 1, 0)}) = ${fmt(XTAL / (16 * (U_X + 1)), 0)} baud, hata %0.`,
        '7,3728 MHz = 115 200 · 64: bütün standart baud hızlarının tam katıdır; haberleşme ağırlıklı tasarımlarda bu yüzden seçilir.',
      ],
      answer: `8 MHz: ${fmt(B8M, 0)} baud (%${fmt(E8M * 100, 1)}); 7,3728 MHz: UBRR = ${fmt(U_X, 0)}, hata %0`,
      verify: [[E8M * 100, 8.5069, 0.001], [U_X, 3, 0.0001]],
    },
    {
      kind: 'yorum', diff: 2,
      q: `9600 baud’a ayarlanmış bir alıcı anlamsız karakterler gösteriyor. Mantık analizörü vericinin bit süresini ${T_MEAS} µs ölçüyor. Bu ölçümü yorumla: sorun nedir, alıcı neden bazen doğru, bazen yanlış okur?`,
      solution: [
        `Hata = (${T_MEAS} − ${fmt(T_BIT96, 2)})/${fmt(T_BIT96, 2)} = %${fmt(E_MEAS * 100, 2)}; verici ≈ ${fmt(1e6 / T_MEAS, 0)} baud ile gönderiyor.`,
        `9,5 bitte kayma ≈ ${fmt(Math.abs(9.5 * E_MEAS), 2)} bit > 0,5: son bitler (özellikle bitiş biti) yanlış yerde örneklenir.`,
        `Kayma çerçevenin sonuna doğru büyür: ilk yedi veri biti doğru yerde örneklenir, ama 8. veri bitinin örneği (8,5·${fmt(T_BIT96, 2)} µs = ${fmt(8.5 * T_BIT96, 0)} µs) vericinin bitiş bitine (${9 * T_MEAS}…${10 * T_MEAS} µs) düşer ve hep 1 okunur. Bit 7’si zaten 1 olan karakterler doğru, diğerleri bozuk görünür: ‘U’ = 0x55 → ${hex2(RX55)}.`,
        'Çözüm: vericinin saatini/bekleme sabitini düzeltmek (hata < ±%2), sonra yeniden ölçmek.',
      ],
      answer: `Verici %${fmt(Math.abs(E_MEAS) * 100, 1)} hızlı: kayma ≈ ${fmt(Math.abs(9.5 * E_MEAS), 1)} bit, tolerans aşılmış; desene bağlı olarak bazen doğru okunur.`,
      verify: [[E_MEAS * 100, -5.92, 0.001], [RX55, 0xd5, 0]],
    },
    {
      kind: 'tasarim', diff: 3,
      q: `Bir veri kaydedici saniyede 200 ölçüm, her biri 3 bayt gönderecek. Hat kullanımı %50’yi aşmasın ve tek bit hataları sezilebilsin. Çerçeve biçimini ve baud hızını seç (16 MHz kart), gerekçelendir.`,
      given: ['Standart hızlar: 9600, 19 200, 38 400, 57 600, 115 200', 'f_clk = 16 MHz'],
      solution: [
        `Gereken veri: 200 · 3 = ${NEED_BPS} bayt/s.`,
        'Hata sezme için eşlik: **8E1** (11 bit/bayt).',
        `9600 baud: ${fmt(CAP96, 0)} bayt/s ⇒ kullanım %${fmt((NEED_BPS / CAP96) * 100, 1)} > %50 — uygun değil.`,
        `19 200 baud: ${fmt(CAP192, 0)} bayt/s ⇒ kullanım %${fmt((NEED_BPS / CAP192) * 100, 1)} — uygun. UBRR = ${U19}, hız hatası %${fmt(E19 * 100, 2)}.`,
        'Gerekçe: daha yüksek hızlar (115 200) 16 MHz’de %2’yi aşan hata verir ve uzun kabloda kenarlar bozulur; 19 200 yeterli pay ve küçük hata sunar. Paket başına bir sayaç ya da sağlama toplamı eklemek, eşliğin kaçırdığı çift hataları da yakalar.',
      ],
      answer: `8E1, 19 200 baud (UBRR = ${U19}): kullanım ≈ %${fmt((NEED_BPS / CAP192) * 100, 0)}, hız hatası %${fmt(E19 * 100, 2)}`,
      verify: [[NEED_BPS / CAP192, 0.34375, 0.0001]],
    },
    {
      kind: 'kod', diff: 2,
      q: `Bir baytın çift eşlik bitini döndüren \`byte eslik(byte b)\` fonksiyonunu yaz ve ${hex2(CH_P)} için sonucu ver. Yazılımsal UART’ta bu hesap neden bit gönderme döngüsünün dışında yapılmalıdır?`,
      given: [`${hex2(CH_P)} = ${bin8(CH_P)}`],
      solution: [
        'Kod: `byte eslik(byte b) { byte p = 0; for (int i = 0; i < 8; i++) p ^= (b >> i) & 1; return p; }` — her biti ÖZEL VEYA ile biriktirir; 1’lerin sayısı tekse 1 döner.',
        `${hex2(CH_P)}’de ${ones(CH_P)} tane 1 var ⇒ eslik = ${PAR_P} (toplam 1 sayısı ${ones(CH_P) + PAR_P}, çift).`,
        'Zamanlama: bit döngüsünün içinde fazladan iş yapılırsa her bitin süresi uzar (derste ≈ 8 µs); hız hatası artar ve çerçeve bozulur. Eşlik gönderimden **önce** hesaplanıp yalnız sonucu yazılır.',
      ],
      answer: `eslik(${hex2(CH_P)}) = ${PAR_P}; hesap döngü içinde yapılırsa bit süreleri uzar.`,
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Bir bilgisayarın eski DB-9 seri portunu (RS-232) doğrudan Arduino’nun RX pinine bağlamak neden hem çalışmaz hem de tehlikelidir? Doğru bağlantı nasıl yapılır?',
      solution: [
        'RS-232 seviyeleri ±3…±15 V’tur ve mantık terstir: 1 (boşta) = negatif gerilim, 0 = pozitif gerilim.',
        'Arduino RX pini 0…5 V bekler: −12 V pin koruma diyotlarını zorlar, +12 V V_CC’nin çok üstündedir — pin hasar görebilir.',
        'Ters mantık yüzünden doğrudan bağlansa bile alıcı boştaki hattı sürekli 0 (başlangıç biti/break) görür.',
        'Doğrusu: MAX232/MAX3232 gibi bir seviye çevirici (gerilimi uyarlar ve tersler) ya da USB–TTL seri dönüştürücü. Uzun mesafe ve gürültü için RS-485 sürücü kullanılır.',
      ],
      answer: 'RS-232 ±12 V civarı ve ters mantıklıdır: pin zarar görür, mantık da terstir. Seviye çevirici (MAX232) gerekir.',
    },
  ],
};

export default {
  level: 31,
  lessons: [port, zaman, kesme, adc, uart],
};
