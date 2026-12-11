// Proje partisi p7c: projesi olmayan dersler için projeler.
// Üniversite (seviye 19 ve 22) dersleri → föylü deneyler (UNI_META); 20.1 motor dersi → robot dünyası projesi;
// 21.x drone dersleri → Drone sekmesinde masa devreleri (Uno + sensör/servo/gösterge; dersin hesabını kodla gösterir).
// Föylerdeki "Simülasyon" sütunu P7C_SIM'den gelir; tests/presets-p7c.test.js bu değerleri yeniden ölçüp
// hem kuramla hem föyle karşılaştırır.
import { Circuit } from './circuit.js';
import { COLORS } from './presets.js';
import { table } from './presets-extra.js';

const GA = 'Üniversite: analog elektronik ve devre teorisi';
const GP = 'Üniversite: güç elektroniği ve kontrol';
const GD = 'Üniversite: sayısal ve gömülü sistemler';
const GR = 'Robotlar';
const GDR = 'Drone';

/** Ondalık virgüllü sayı */
export const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',').replace(/^-/, '−');
/** İngilizce metin için ondalık noktalı sayı */
const fe = (v, d = 2) => v.toFixed(d).replace(/^-/, '−');
const par = (a, b) => (a * b) / (a + b);
const HDR = ['Büyüklük', 'Değer', 'Nasıl seçildi'];
const EXP = ['Ölçüm', 'Kuram', 'Simülasyon'];
const G = 9.81;
const DEG = 180 / Math.PI;

/** Simülasyonda ölçülen değerler (tests/presets-p7c.test.js bunları yeniden ölçüp doğrular). */
export const P7C_SIM = {
  mod3: { f: 1.02, duty: 32.7, seq: '00→01→10→00' }, // Hz, %
  dist: { y0: 300, yd: 300, yp0: 200, ypd: 171, u0: 151, ud: 225 }, // ADC, PWM
  buf: { vOpen: 4.975, vDirect: 3.322, vBuf: 5.0 }, // V
  tol: { v: [5.04, 4.85, 4.83, 5.03], min: 4.83, max: 5.04 }, // V
  duty: { avg: 1.22, rms: 2.49, avg50: 2.53, rms50: 3.52 }, // V
  wien: { g0: 0.332, gLo: 0.207, gHi: 0.207 },
};
const S = P7C_SIM;

// ======================================================================================
// U1. Mod-3 senkron sayıcı (÷3 frekans bölücü) — 19.2 ardışık devreler / FSM
/** Durumlar Q1Q0: 00 → 01 → 10 → 00. Sonraki durum: D0 = Q̅1·Q̅0, D1 = Q0. Kullanılmayan 11 → 10 → 00 (kendini düzeltir). */
export const MOD3 = { f: 3, Vcc: 5, Rled: 330 };
MOD3.next = (s) => ({ 0: 1, 1: 2, 2: 0, 3: 2 })[s];
MOD3.fout = MOD3.f / 3;
MOD3.duty = 1 / 3;

function mod3() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: MOD3.Vcc }, { x: -15, z: 0 }, 1);
  const g = add('ground', {}, { x: -15, z: 7 });
  const fg = add('funcgen', { waveform: 'square', freq: MOD3.f, amplitude: 2.5, offset: 2.5 }, { x: -10, z: -7 });
  const ff = add('hc74', {}, { x: -2, z: 0 });
  const and = add('hc08', {}, { x: -2, z: -8 });
  const sc = add('scope', { timeDiv: 0.5, vDiv1: 5, vDiv2: 5 }, { x: 4, z: 8 });
  ps.label = '+5 V';
  fg.label = 'Saat (3 Hz)';
  ff.label = 'U1 (74HC74)';
  and.label = 'U2 (74HC08)';
  W(ps, '−', g, 0, 'black');
  W(fg, 'GND', g, 0, 'black');
  W(ff, 13, ps, '+', 'red');
  W(ff, 6, g, 0, 'black');
  W(and, 'VCC', ps, '+', 'red');
  W(and, 'GND', g, 0, 'black');
  for (const p of [0, 3, 9, 12]) W(ff, p, ps, '+', 'red'); // CLR̅ ve PRE̅ pasif
  W(fg, 'Çıkış', ff, 2, 'yellow'); // 1CLK
  W(fg, 'Çıkış', ff, 10, 'yellow'); // 2CLK: ortak saat (senkron)
  // D0 = Q̅1 · Q̅0
  W(ff, 5, and, '1A', 'green'); // 1Q̅ = Q̅0
  W(ff, 7, and, '1B', 'blue'); // 2Q̅ = Q̅1
  W(and, '1Y', ff, 1, 'green'); // → 1D
  // D1 = Q0
  W(ff, 4, ff, 11, 'orange'); // 1Q → 2D
  [
    [4, 'yellow', 'Q0', 9],
    [8, 'red', 'Q1 (÷3)', 14],
  ].forEach(([t, col, label, x]) => {
    const r = add('resistor', { resistance: MOD3.Rled }, { x, z: -6 }, 1);
    const d = add('led', { color: col }, { x, z: 0 }, 1);
    d.label = label;
    W(ff, t, r, 0, 'orange');
    W(r, 1, d, 'Anot', 'orange');
    W(d, 'Katot', g, 0, 'black');
  });
  W(sc, 'CH1', ff, 2, 'yellow');
  W(sc, 'CH2', ff, 8, 'red');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

const MOD3_REPORT = {
  aim: 'Bir sonlu durum makinesini durum tablosundan tasarlamak: iki D flip-flop ve bir VE kapısıyla 00 → 01 → 10 dizisini izleyen senkron mod-3 sayıcı kurmak, saati 3’e bölen çıkışı ve kullanılmayan durumdan kendiliğinden çıkışı göstermek.',
  theory: [
    'Senkron sayıcı: bütün flip-flop’lar aynı saat kenarında güncellenir; sonraki durum Q⁺ = D = f(Q) kombinezonsal mantıkla üretilir',
    'n flip-flop 2ⁿ durum kodlar; mod-3 için 2 flip-flop yeter, 11 durumu kullanılmaz',
    'Durum tablosundan (11 için “farketmez” yerine güvenli bir sonraki durum seçilerek) Karnaugh ile D0 = Q̅1·Q̅0, D1 = Q0',
    'Q1 her üç saat periyodunda bir periyot yapar: f_çıkış = f_saat/3, görev oranı 1/3',
  ],
  design: [
    HDR,
    ['Durum dizisi', '00 → 01 → 10 → 00', 'Q1Q0; Moore makinesi, çıkış = Q1'],
    ['D0', 'Q̅1 · Q̅0', 'Q0⁺ yalnız 00 durumunda 1; 74HC08 ile 1Q̅ ve 2Q̅ VE’lenir'],
    ['D1', 'Q0', 'Q1⁺ yalnız 01 durumunda 1: 1Q doğrudan 2D’ye'],
    ['Kullanılmayan 11', '11 → 10 → 00', 'D0 = 0, D1 = 1: en çok iki saatte diziye döner'],
    ['f_saat ; f_çıkış', `${fmt(MOD3.f, 0)} Hz ; ${fmt(MOD3.fout, 0)} Hz`, 'LED’lerle izlenebilecek kadar yavaş'],
    ['LED direnci', `${MOD3.Rled} Ω`, '(5 − 2) V / 330 Ω ≈ 9 mA; 74HC çıkışı için güvenli'],
  ],
  procedure: [
    '1. Saat 3 Hz kare dalga (0–5 V). CLR̅ ve PRE̅ girişlerini +5 V’a bağla (boşta bırakma).',
    '2. Q0 (sarı) ve Q1 (kırmızı) LED’lerini izle; her saat kenarında Q1Q0 durumunu tabloya yaz (en az 9 kenar).',
    '3. Osiloskopta CH1 saat, CH2 Q1: Q1’in periyodunu ve darbe genişliğini oku; f_çıkış ve görev oranını hesapla.',
    '4. Saat frekansını 6 Hz yap; çıkış frekansının yine f/3 olduğunu doğrula.',
    '5. 1D’ye giden yeşil kabloyu sökerek 1D’yi kısa süre +5 V’a bağla, 11 durumuna geç; kabloyu geri takınca devrenin kaç saatte diziye döndüğünü say.',
  ],
  expected: [
    EXP,
    ['Durum dizisi', '00 → 01 → 10 → 00', S.mod3.seq],
    ['f_çıkış (Q1)', `${fmt(MOD3.fout, 2)} Hz`, `${fmt(S.mod3.f, 2)} Hz`],
    ['Q1 görev oranı', `%${fmt(MOD3.duty * 100, 1)}`, `%${fmt(S.mod3.duty, 1)}`],
  ],
  questions: [
    '11 durumu için sonraki durumu “farketmez” bıraksaydın Karnaugh hangi daha basit ifadeleri verirdi? Bu tasarım güvenli olur muydu?',
    'Aynı mod-3 sayıcıyı JK flip-flop’la tasarla; uyarma tablosunu yaz.',
    'Q1 yerine Q1 + Q0 çıkışı kullanılırsa görev oranı ne olur? %50 görev oranlı ÷3 için ne yapılmalı?',
    'Bu senkron sayıcının en yüksek saat frekansını t_pd(FF), t_pd(VE) ve t_kurulum ile ifade et.',
    'Mod-5 sayıcı için kaç flip-flop gerekir? Durum tablosunu ve D denklemlerini çıkar.',
  ],
};

// ======================================================================================
// U2. PI ile bozucu bastırma — 19.5 geri besleme ve PI
/** D9 (PWM) → R = 10k → [C = 47 µF ∥ R_y = 10k] → A0; "Bozucu yük" anahtarı ikinci 10k’yı paralel bağlar. */
export const DIST = { R: 10000, Ry: 10000, Rd: 10000, C: 47e-6, Kp: 1, Ki: 5, r: 300, Ts: 0.02 };
DIST.K = (Ry) => (1023 / 255) * (Ry / (DIST.R + Ry)); // ADC birimi / PWM birimi
DIST.K0 = DIST.K(DIST.Ry);
DIST.Kd = DIST.K(par(DIST.Ry, DIST.Rd));
DIST.tau0 = par(DIST.R, DIST.Ry) * DIST.C;
DIST.taud = par(DIST.R, par(DIST.Ry, DIST.Rd)) * DIST.C;
DIST.yP = (K) => ((DIST.Kp * K) / (1 + DIST.Kp * K)) * DIST.r; // yalnız P: kalıcı durum
DIST.u = (K) => DIST.r / K; // PI: hatayı sıfırlayan sürüş

export const DIST_CODE = `// PI ile bozucu bastırma. Tesis: D9 (PWM) → 10k → [47 µF ∥ 10k] → A0.
// "Bozucu yük" anahtarı kapanınca çıkışa ikinci bir 10k biner: tesisin kazancı K ≈ 2,0'dan ≈ 1,34'e düşer.
// Anahtar D4: açık → PI, kapalı (GND) → yalnız P. Seri çizici: hedef, y, u.
float Kp = ${DIST.Kp.toFixed(1)};
float Ki = ${DIST.Ki.toFixed(1)};        // 1/s
int hedef = ${DIST.r};             // ADC birimi ≈ ${(DIST.r * 5 / 1023).toFixed(2)} V
float integral = 0;

void setup() {
  Serial.begin(115200);
  pinMode(4, INPUT_PULLUP);
}

void loop() {
  bool piAcik = digitalRead(4) == HIGH;
  int y = analogRead(A0);
  float e = hedef - y;
  if (piAcik) integral = constrain(integral + e * ${DIST.Ts}, 0, 255 / Ki);   // anti-windup
  else integral = 0;
  float u = constrain(Kp * e + Ki * integral, 0, 255);
  analogWrite(9, (int)u);
  Serial.print("hedef:");
  Serial.print(hedef);
  Serial.print(" y:");
  Serial.print(y);
  Serial.print(" u:");
  Serial.println(u, 0);
  delay(${DIST.Ts * 1000});
}
`;

function disturbance() {
  const { c, add, W } = table('uno', DIST_CODE, { x: -9, z: 0 });
  const b = c.components[0];
  b.label = 'Uno';
  const r = add('resistor', { resistance: DIST.R }, { x: 2, z: -6 });
  const cap = add('electrolytic', { capacitance: DIST.C * 1e6, ratedVoltage: 16 }, { x: 5, z: 1 }, 1);
  const ry = add('resistor', { resistance: DIST.Ry }, { x: 9, z: 1 }, 1);
  const sw = add('switch', { closed: false }, { x: 13, z: -5 }, 1);
  const rd = add('resistor', { resistance: DIST.Rd }, { x: 13, z: 2 }, 1);
  const mode = add('toggle', { toB: false }, { x: 2, z: 8 });
  const vm = add('multimeter', { mode: 'vdc' }, { x: 9, z: -9 });
  r.label = 'R';
  cap.label = 'C';
  ry.label = 'R_y';
  sw.label = 'Bozucu yük';
  rd.label = 'R_d';
  mode.label = 'PI / P';
  vm.label = 'y (V)';
  W(b, '9', r, 0, 'orange');
  W(r, 1, cap, '+', 'yellow');
  W(cap, '−', b, 'GND', 'black');
  W(ry, 0, cap, '+', 'yellow');
  W(ry, 1, b, 'GND', 'black');
  W(sw, 0, cap, '+', 'yellow');
  W(sw, 1, rd, 0, 'yellow');
  W(rd, 1, b, 'GND', 'black');
  W(cap, '+', b, 'A0', 'green');
  W(mode, 'COM', b, 'GND', 'black');
  W(mode, 'B', b, '4', 'blue');
  W(vm, 0, cap, '+', 'green');
  W(vm, 1, b, 'GND', 'black');
  return c;
}

const DIST_REPORT = {
  aim: 'Kapalı çevrim denetimin asıl işini, yani tesise gelen bir bozucuyu (yük değişimi) bastırmayı ölçmek: yalnız P denetimde bozucunun kalıcı hata bıraktığını, integral terimin ise hatayı yeniden sıfırladığını göstermek.',
  theory: [
    'Tesis: birinci derece, kazanç K = (1023/255)·R_y/(R + R_y) [ADC/PWM], zaman sabiti τ = C·(R ∥ R_y)',
    'Yalnız P: y_ss = Kp·K/(1 + Kp·K)·r; K değişirse (bozucu) y_ss de değişir: hata e_ss = r/(1 + Kp·K)',
    'PI: integral, e ≠ 0 oldukça u’yu değiştirir; kalıcı durumda e = 0 ve u = r/K’ya kendiliğinden yerleşir',
    'Anti-windup: integral, u’nun doyum sınırına (255) karşılık gelen değerde kırpılır; yoksa doyumdan çıkışta büyük aşma olur',
  ],
  design: [
    HDR,
    ['R ; C ; R_y', '10 kΩ ; 47 µF ; 10 kΩ', `τ₀ = ${fmt(DIST.tau0 * 1000, 0)} ms; örnekleme 20 ms ≪ τ`],
    ['Bozucu R_d', '10 kΩ (anahtarla)', `K: ${fmt(DIST.K0, 2)} → ${fmt(DIST.Kd, 2)}; τ: ${fmt(DIST.tau0 * 1000, 0)} → ${fmt(DIST.taud * 1000, 0)} ms`],
    ['Hedef r', `${DIST.r} ADC (${fmt((DIST.r * 5) / 1023, 2)} V)`, `Bozucuda gereken u = ${fmt(DIST.u(DIST.Kd), 0)} < 255: doyuma girmez`],
    ['Kp ; Ki', `${fmt(DIST.Kp, 1)} ; ${fmt(DIST.Ki, 1)} 1/s`, 'Kp·K ≈ 2: 20 ms’lik ayrık döngüde kararlı ve aşmasız yakın'],
    ['Anahtar D4', 'açık → PI, kapalı → P', 'INPUT_PULLUP; iki denetçi aynı devrede karşılaştırılır'],
  ],
  procedure: [
    '1. Seri çiziciyi aç (115200). PI kipinde y’nin 300’e oturduğunu ve u’yu not et.',
    '2. “Bozucu yük” anahtarını kapat: y’nin önce düşüp sonra yeniden 300’e döndüğünü gözle; yeni u’yu ve toparlanma süresini oku.',
    '3. Bozucuyu aç, kipi P’ye al (anahtar D4 kapalı). Kalıcı durumda y’yi oku.',
    '4. P kipinde bozucuyu kapat; y’nin yeni kalıcı değerini oku ve hatanın ne kadar büyüdüğünü hesapla.',
    '5. Kp’yi 3’e çıkarıp 3–4. adımları yinele: P denetimde hata küçülür ama sıfırlanmaz.',
    '6. Ki’yi 20’ye çıkar; bozucu anında aşma ve salınımı gözle, Ki seçimini tartış.',
  ],
  expected: [
    EXP,
    ['y, PI, bozucusuz', `${DIST.r}`, `${S.dist.y0}`],
    ['y, PI, bozucu yüklü', `${DIST.r}`, `${S.dist.yd}`],
    ['u, PI (bozucusuz → yüklü)', `${fmt(DIST.u(DIST.K0), 0)} → ${fmt(DIST.u(DIST.Kd), 0)}`, `${S.dist.u0} → ${S.dist.ud}`],
    ['y, yalnız P, bozucusuz', fmt(DIST.yP(DIST.K0), 0), `${S.dist.yp0}`],
    ['y, yalnız P, bozucu yüklü', fmt(DIST.yP(DIST.Kd), 0), `${S.dist.ypd}`],
  ],
  questions: [
    'Yalnız P denetimde bozucunun yarattığı ek hatayı Kp = 1 ve Kp = 3 için hesapla; neden Kp’yi sınırsız artıramıyoruz?',
    'Bozucu anındaki en büyük düşüşü (y’nin minimumu) neler belirler? Kp’yi ve Ki’yi artırmak bunu nasıl etkiler?',
    'Anti-windup olmasaydı ve hedef 500’e çıkarılsaydı (u doyuma girer) bozucu kalkınca ne olurdu?',
    'Ölçülen bozucuyu (R_d anahtarı) bilseydin ileri besleme ile u’yu önceden nasıl değiştirirdin?',
    'Bu tesisin sürekli zaman açık çevrim transfer fonksiyonunu yaz ve PI ile kapalı çevrim kutuplarını bul.',
  ],
};

// ======================================================================================
// U3. Tampon op-amp ile yükleme etkisini giderme — 22.1 yükleme etkisi
/** 10 V, R1 = R2 = 100 kΩ (R_th = 50 kΩ), yük (gösterge girişi) R_in = 100 kΩ; voltmetreler 10 MΩ */
export const BUF = { Vs: 10, R1: 100000, R2: 100000, Rin: 100000, Rm: 1e7, Vcc: 12 };
BUF.Vth = (BUF.Vs * BUF.R2) / (BUF.R1 + BUF.R2);
BUF.Rth = par(BUF.R1, BUF.R2);
BUF.vOpen = (BUF.Vth * BUF.Rm) / (BUF.Rth + BUF.Rm);
BUF.vDirect = (BUF.Vth * par(BUF.Rin, BUF.Rm)) / (BUF.Rth + par(BUF.Rin, BUF.Rm));
BUF.errDirect = (BUF.Vth - BUF.vDirect) / BUF.Vth;
BUF.vBuf = BUF.Vth; // ideal izleyici: girişi akım çekmez

function buffer() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: BUF.Vs }, { x: -15, z: 0 }, 1);
  const pv = add('dcsupply', { voltage: BUF.Vcc }, { x: 0, z: -9 }, 3);
  const g = add('ground', {}, { x: -15, z: 7 });
  ps.label = 'V_s';
  pv.label = '+12 V (op-amp)';
  W(ps, '−', g, 0, 'black');
  W(pv, '−', g, 0, 'black');
  // A: doğrudan yükleme
  const a1 = add('resistor', { resistance: BUF.R1, kind: 'metal', tolerance: 1 }, { x: -10, z: -5 }, 1);
  const a2 = add('resistor', { resistance: BUF.R2, kind: 'metal', tolerance: 1 }, { x: -10, z: 2 }, 1);
  const sa = add('switch', { closed: true }, { x: -6, z: -3 });
  const ra = add('resistor', { resistance: BUF.Rin }, { x: -3, z: 2 }, 1);
  const va = add('voltmeter', {}, { x: -6, z: 7 });
  a1.label = 'R1 (A)';
  a2.label = 'R2 (A)';
  sa.label = 'Yük (A)';
  ra.label = 'R_in (A)';
  va.label = 'V_A (doğrudan)';
  W(ps, '+', a1, 0, 'red');
  W(a1, 1, a2, 0, 'orange');
  W(a2, 1, g, 0, 'black');
  W(a1, 1, sa, 0, 'orange');
  W(sa, 1, ra, 0, 'orange');
  W(ra, 1, g, 0, 'black');
  W(va, '+', a1, 1, 'blue');
  W(va, '−', g, 0, 'black');
  // B: tampon (gerilim izleyici) üzerinden
  const b1 = add('resistor', { resistance: BUF.R1, kind: 'metal', tolerance: 1 }, { x: 2, z: -5 }, 1);
  const b2 = add('resistor', { resistance: BUF.R2, kind: 'metal', tolerance: 1 }, { x: 2, z: 2 }, 1);
  const u = add('lm358', {}, { x: 7, z: -2 });
  const rb = add('resistor', { resistance: BUF.Rin }, { x: 12, z: 2 }, 1);
  const vb = add('voltmeter', {}, { x: 15, z: -4 }, 1);
  b1.label = 'R1 (B)';
  b2.label = 'R2 (B)';
  u.label = 'U1 (LM358 izleyici)';
  rb.label = 'R_in (B)';
  vb.label = 'V_B (tamponlu)';
  W(ps, '+', b1, 0, 'red');
  W(b1, 1, b2, 0, 'orange');
  W(b2, 1, g, 0, 'black');
  W(u, 'VCC', pv, '+', 'red');
  W(u, 'GND', g, 0, 'black');
  W(b1, 1, u, 'IN1+', 'orange');
  W(u, 'OUT1', u, 'IN1−', 'green');
  W(u, 'OUT1', rb, 0, 'green');
  W(rb, 1, g, 0, 'black');
  W(vb, '+', u, 'OUT1', 'blue');
  W(vb, '−', g, 0, 'black');
  // kullanılmayan ikinci op-amp: izleyici, girişi toprakta
  W(u, 'IN2+', g, 0, 'black');
  W(u, 'OUT2', u, 'IN2−', 'gray');
  return c;
}

const BUF_REPORT = {
  aim: 'Yüksek dirençli bir düğümün düşük girişli bir yükle (gösterge, ADC, sonraki kat) ölçülmesinde ortaya çıkan yükleme hatasını hesaplamak ve ölçmek; gerilim izleyici (tampon) op-amp ile hatanın nasıl ortadan kalktığını göstermek.',
  theory: [
    'Düğüm, Thevenin eşdeğeriyle V_th ve R_th’dir; R_in’li yük bağlanınca V = V_th·R_in/(R_th + R_in): bağıl hata −R_th/(R_th + R_in)',
    'Gerilim izleyici: V_o = V_+; girişi neredeyse akım çekmez (R_giriş ≫ MΩ), çıkışı düşük dirençlidir (Ω mertebesi)',
    'Tampon, kaynağı yükten yalıtır: yükün akımını kaynaktan değil op-amp’ın beslemesinden çeker',
    'Voltmetrenin kendisi de 10 MΩ’luk bir yüktür: R_th = 50 kΩ’da yalnız ≈ %0,5 hata',
  ],
  design: [
    HDR,
    ['V_s ; R1 = R2', '10 V ; 100 kΩ (±%1)', `V_th = ${fmt(BUF.Vth, 1)} V, R_th = ${fmt(BUF.Rth / 1000, 0)} kΩ`],
    ['Yük R_in', '100 kΩ', '10 kΩ/V’luk analog göstergenin 10 V kademesi ya da düşük girişli bir ADC kanalı'],
    ['Doğrudan bağlantıda', `${fmt(BUF.vDirect, 3)} V`, `R_in ∥ R_m = ${fmt(par(BUF.Rin, BUF.Rm) / 1000, 1)} kΩ; hata ≈ %${fmt(BUF.errDirect * 100, 1)}`],
    ['Tampon', 'LM358, +12 V tek besleme', '5 V giriş, ortak mod aralığı (0 … V_cc − 1,5 V) içinde'],
    ['Tamponlu çıkış', `${fmt(BUF.vBuf, 2)} V`, 'Yük akımı (50 µA) op-amp çıkışından'],
  ],
  procedure: [
    '1. “Yük (A)” anahtarını aç: V_A’yı oku (yalnız voltmetrenin yüklediği açık devre gerilimi).',
    '2. Anahtarı kapat: R_in bağlanınca V_A’yı oku, bağıl hatayı hesapla ve kuramla karşılaştır.',
    '3. B kolunda V_B’yi oku: tampon çıkışındaki yükün aynı 100 kΩ olduğuna dikkat et.',
    '4. R_in’i her iki kolda 10 kΩ’a düşür: A kolundaki hata nasıl büyüdü, B kolunda ne değişti?',
    '5. R1 = R2’yi 1 MΩ’a çıkar: V_B’de ölçülen küçük sapmayı op-amp’ın giriş akımıyla açıkla.',
  ],
  expected: [
    EXP,
    ['V_A, yük açık', `${fmt(BUF.vOpen, 3)} V`, `${fmt(S.buf.vOpen, 3)} V`],
    ['V_A, R_in bağlı (doğrudan)', `${fmt(BUF.vDirect, 3)} V`, `${fmt(S.buf.vDirect, 3)} V`],
    ['V_B, R_in tampon üzerinden', `${fmt(BUF.vBuf, 3)} V`, `${fmt(S.buf.vBuf, 3)} V`],
    ['Doğrudan bağlantıda hata', `%${fmt(BUF.errDirect * 100, 1)}`, `%${fmt(((BUF.Vth - S.buf.vDirect) / BUF.Vth) * 100, 1)}`],
  ],
  questions: [
    'Tamponsuz bağlantıda hatanın %1’in altında kalması için R1 = R2 en çok kaç olmalıdır?',
    'Tamponun “görünen” giriş direnci 1 GΩ, çıkış direnci 1 Ω ise iki kolun hatasını karşılaştır.',
    'LM358 yerine tek beslemede 5 V’ta çalışan bir op-amp kullanılsaydı neden “rail-to-rail” giriş/çıkış gerekirdi?',
    'Tamponun hatayı gidermesinin bedeli nedir (güç, gürültü, ofset)? Arduino ADC girişinde ne zaman tampon gerekir?',
  ],
};

// ======================================================================================
// U4. Tolerans taraması: seri üretimden 4 bölücü — 22.3 belirsizlik
/** 10 V, R1 = R2 = 10 kΩ ±%5; proje devrenin tolerans kipini açar (circuit.settings.tolerances): her direnç id’sine bağlı sabit bir sapma alır. */
export const TOL = { Vs: 10, R: 10000, t: 0.05, n: 4 };
TOL.Vn = TOL.Vs / 2;
TOL.wcLo = (TOL.Vs * TOL.R * (1 - TOL.t)) / (TOL.R * (1 - TOL.t) + TOL.R * (1 + TOL.t));
TOL.wcHi = TOL.Vs - TOL.wcLo;
// düzgün dağılımlı ±t sapma: σ = t/√3; bölücüde σ_V/V = (1 − k)·√2·σ = 0,5·√2·t/√3
TOL.sigma = TOL.Vn * 0.5 * Math.SQRT2 * (TOL.t / Math.sqrt(3));
/** Simülatörün tolerans sapması (src/parts/util.js actual()) */
const hash01 = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
};
export const tolActual = (id, v, t) => v * (1 + t * (2 * hash01(`${id}:resistance`) - 1));

function tolerance() {
  const { c, add, W } = table();
  c.settings.tolerances = true;
  const ps = add('dcsupply', { voltage: TOL.Vs }, { x: -15, z: 0 }, 1);
  const g = add('ground', {}, { x: -15, z: 7 });
  ps.label = 'V_s';
  W(ps, '−', g, 0, 'black');
  for (let i = 0; i < TOL.n; i++) {
    const x = -9 + 7 * i;
    const r1 = add('resistor', { resistance: TOL.R }, { x, z: -6 }, 1);
    const r2 = add('resistor', { resistance: TOL.R }, { x, z: 1 }, 1);
    const v = add('voltmeter', {}, { x: x + 3, z: 7 });
    r1.label = `R1-${i + 1}`;
    r2.label = `R2-${i + 1}`;
    v.label = `V${i + 1}`;
    W(ps, '+', r1, 0, 'red');
    W(r1, 1, r2, 0, 'orange');
    W(r2, 1, g, 0, 'black');
    W(v, '+', r1, 1, 'blue');
    W(v, '−', g, 0, 'black');
  }
  return c;
}

const TOL_REPORT = {
  aim: 'Seri üretimde aynı tasarımın her örneğinin farklı çıktığını göstermek: ±%5 toleranslı dört özdeş bölücüyü (simülatörün tolerans kipinde her direnç kendi sapmasını alır) ölçüp dağılımı en kötü durum sınırları ve istatistiksel (RSS) tahminle karşılaştırmak.',
  theory: [
    'Bölücü: V = V_s·R2/(R1 + R2); duyarlılık ∂V/V = (1 − k)(ε₂ − ε₁), k = 1/2',
    'En kötü durum: ε₂ = +t, ε₁ = −t → V_s·(1 + t)/2 ve simetriği; ±t = ±%5 için 4,75 … 5,25 V',
    'Sapmalar ±t aralığında düzgün dağılırsa σ_ε = t/√3; bağımsız iki direnç için σ_V = V·(1 − k)·√2·t/√3',
    'Ölçülen örnekler neredeyse her zaman en kötü durum bandının içinde ve çoğunlukla ±2σ içinde kalır',
  ],
  design: [
    HDR,
    ['V_s ; R1 = R2', '10 V ; 10 kΩ ±%5 (karbon film)', 'Anma çıkışı 5 V'],
    ['Tolerans kipi', 'Bu projede açık', 'Simülatör her direnci kendi toleransı içinde sabit bir sapmayla çözer: aynı devre hep aynı “örnek”'],
    ['En kötü durum bandı', `${fmt(TOL.wcLo, 2)} … ${fmt(TOL.wcHi, 2)} V`, 'R1 ve R2 zıt sınırlarda'],
    ['RSS (1σ)', `±${fmt(TOL.sigma * 1000, 0)} mV`, '0,5 · √2 · (5 V · %5/√3)'],
    ['Örnek sayısı', `${TOL.n}`, 'Masaya sığan dört bölücü; daha çok örnek için devre kopyalanır'],
  ],
  procedure: [
    '1. Dört voltmetrenin okumalarını tabloya yaz (V1 … V4).',
    '2. Ortalama ve deneysel standart sapmayı hesapla; her örneğin anma değerinden bağıl sapmasını bul.',
    '3. Bir bölücüyü kaynaktan ayır; R1 ve R2’yi multimetrenin Ω kademesiyle tek tek ölç, sapmalarını tabloya ekle ve V’yi bu değerlerden yeniden hesapla.',
    '4. Ölçümleri en kötü durum bandı (4,75 … 5,25 V) ve ±2σ bandıyla karşılaştır.',
    '5. Dört bölücüdeki dirençleri metal film (±%1) yap: dağılımın beşte birine indiğini göster.',
  ],
  expected: [
    EXP,
    ['V1 … V4', `${fmt(TOL.Vn, 2)} V (anma), ${fmt(TOL.wcLo, 2)} … ${fmt(TOL.wcHi, 2)} V`, S.tol.v.map((v) => fmt(v, 2)).join(' ; ') + ' V'],
    ['En küçük ; en büyük', `≥ ${fmt(TOL.wcLo, 2)} V ; ≤ ${fmt(TOL.wcHi, 2)} V`, `${fmt(S.tol.min, 2)} V ; ${fmt(S.tol.max, 2)} V`],
    ['Ortalamadan sapma (1σ)', `±${fmt(TOL.sigma * 1000, 0)} mV`, `Örneklerden: ±${fmt(sd(S.tol.v) * 1000, 0)} mV`],
  ],
  questions: [
    'Dört örnekten hesaplanan standart sapma neden kuramsal σ’dan oldukça farklı çıkabilir? Kaç örnek gerekir?',
    'Bir direnç ±%5 değil ±%1 olsaydı (yalnız biri) en kötü durum bandı ve σ ne olurdu?',
    'Aynı makaradan, aynı yöne sapan dirençlerle (korelasyonlu) dağılım nasıl değişir?',
    'Üretimde çıkışın 5,00 V ± 0,1 V olması isteniyor. Hangi toleransta direnç kullanırsın? Ayar potu eklemek mi, daha hassas direnç mi?',
  ],
};
function sd(a) {
  const m = a.reduce((s, v) => s + v, 0) / a.length;
  return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1));
}

// ======================================================================================
// U5. Darbe dalgasında görev oranı, ortalama ve RMS — 22.4 osiloskopla ölçme
/** Jeneratör 0–5 V kare, 100 Hz, D = %25 (50 Ω çıkış); 10 kΩ + 10 µF ortalama alıcı; multimetre (V∿) gerçek RMS */
export const DUTY = { Vp: 5, f: 100, D: 0.25, Rg: 50, R: 10000, C: 10e-6 };
DUTY.avg = (D) => D * DUTY.Vp; // C üzerindeki DC = darbe ortalaması (doğrusal, Rg orana girmez)
DUTY.rms = (D) => {
  const vc = DUTY.avg(D);
  const hi = DUTY.Vp - (DUTY.Rg * (DUTY.Vp - vc)) / (DUTY.Rg + DUTY.R);
  const lo = (DUTY.Rg * vc) / (DUTY.Rg + DUTY.R);
  return Math.sqrt(D * hi * hi + (1 - D) * lo * lo);
};
DUTY.ripple = (D) => (DUTY.Vp * D * (1 - D)) / (DUTY.f * (DUTY.R + DUTY.Rg) * DUTY.C);
DUTY.FF = (D) => DUTY.rms(D) / DUTY.avg(D);

function dutyMeter() {
  const { c, add, W } = table();
  const fg = add('funcgen', { waveform: 'square', freq: DUTY.f, amplitude: DUTY.Vp / 2, offset: DUTY.Vp / 2, duty: DUTY.D * 100 }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -13, z: 7 });
  const r = add('resistor', { resistance: DUTY.R, kind: 'metal', tolerance: 1 }, { x: -2, z: -6 });
  const cap = add('electrolytic', { capacitance: DUTY.C * 1e6, ratedVoltage: 16 }, { x: 4, z: 0 }, 1);
  const mr = add('multimeter', { mode: 'vac' }, { x: -6, z: 6 });
  const md = add('multimeter', { mode: 'vdc' }, { x: 9, z: -6 });
  const sc = add('scope', { timeDiv: 0.002, vDiv1: 2, vDiv2: 0.5 }, { x: 9, z: 6 });
  fg.label = 'Jeneratör (0–5 V, %25)';
  r.label = 'R';
  cap.label = 'C';
  mr.label = 'V_rms (V∿)';
  md.label = 'V_ort (C üzerinde)';
  W(fg, 'GND', g, 0, 'black');
  W(fg, 'Çıkış', r, 0, 'yellow');
  W(r, 1, cap, '+', 'orange');
  W(cap, '−', g, 0, 'black');
  W(mr, 0, fg, 'Çıkış', 'yellow');
  W(mr, 1, g, 0, 'black');
  W(md, 0, cap, '+', 'orange');
  W(md, 1, g, 0, 'black');
  W(sc, 'CH1', fg, 'Çıkış', 'yellow');
  W(sc, 'CH2', cap, '+', 'blue');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

const DUTY_REPORT = {
  aim: 'Osiloskopta darbe dalgasının periyodunu, darbe genişliğini ve tepe değerini okuyup görev oranını bulmak; ortalama (DC) ve gerçek RMS değerlerini kuramla, RC ortalama alıcıyla ve RMS ölçen multimetreyle karşılaştırmak.',
  theory: [
    'Görev oranı D = t_on/T; 0 … V_p darbe dalgasında V_ort = D·V_p, V_rms = V_p·√D',
    'Biçim çarpanı V_rms/V_ort = 1/√D: darbe daraldıkça RMS ortalamadan çok daha büyük kalır (ısınma RMS’e bağlıdır)',
    'RC alçak geçiren (τ ≫ T) yalnız DC bileşeni geçirir: C üzerindeki gerilim darbenin ortalamasıdır; dalgalanma ≈ V_p·D(1 − D)·T/τ',
    'V_rms² = V_ort² + V_ac,rms²: AC kuplajlı bir alet yalnız ikinci terimi okur',
  ],
  design: [
    HDR,
    ['Darbe', `0 … ${fmt(DUTY.Vp, 0)} V, ${DUTY.f} Hz, D = %${DUTY.D * 100}`, 'Jeneratör: genlik 2,5 V + kayma 2,5 V, 50 Ω çıkış'],
    ['R ; C', '10 kΩ ; 10 µF', `τ = ${fmt((DUTY.R + DUTY.Rg) * DUTY.C * 1000, 1)} ms = ${fmt((DUTY.R + DUTY.Rg) * DUTY.C * DUTY.f, 0)}·T`],
    ['V_ort (kuram)', `${fmt(DUTY.avg(DUTY.D), 2)} V`, 'D·V_p'],
    ['V_rms (kuram)', `${fmt(DUTY.rms(DUTY.D), 3)} V`, `V_p·√D = 2,5 V; RC kolunun 50 Ω üzerinde çektiği akım düzeltmesiyle`],
    ['C dalgalanması', `≈ ${fmt(DUTY.ripple(DUTY.D) * 1000, 0)} mV tt`, 'V_p·D(1 − D)/(f·R·C)'],
    ['Zaman tabanı', '2 ms/bölme', 'Ekranda 2 periyot (T = 10 ms)'],
  ],
  procedure: [
    '1. CH1’de periyodu (T) ve darbe genişliğini (t_on) oku; D = t_on/T’yi hesapla.',
    '2. CH1’in tepe değerinden (V_p) V_ort ve V_rms’i kuramla hesapla.',
    '3. V_ort multimetresini (C üzerinde) ve V_rms multimetresini oku; kuramla karşılaştır.',
    '4. CH2’yi 0,5 V/bölmede incele: C üzerindeki küçük üçgen dalgalanmayı ölç.',
    '5. Görev oranını %50 ve %10 yap; her biri için V_ort, V_rms ve biçim çarpanını tabloya ekle.',
    '6. %10’da V_rms/V_ort oranını yorumla: aynı ortalama akımda bir LED ya da direnç neden daha çok ısınır?',
  ],
  expected: [
    EXP,
    ['V_ort (D = %25)', `${fmt(DUTY.avg(0.25), 2)} V`, `${fmt(S.duty.avg, 2)} V`],
    ['V_rms (D = %25)', `${fmt(DUTY.rms(0.25), 2)} V`, `${fmt(S.duty.rms, 2)} V`],
    ['V_ort (D = %50)', `${fmt(DUTY.avg(0.5), 2)} V`, `${fmt(S.duty.avg50, 2)} V`],
    ['V_rms (D = %50)', `${fmt(DUTY.rms(0.5), 2)} V`, `${fmt(S.duty.rms50, 2)} V`],
    ['Biçim çarpanı (D = %25)', fmt(DUTY.FF(0.25), 2), fmt(S.duty.rms / S.duty.avg, 2)],
  ],
  questions: [
    'D = %25 için ölçülen V_rms ile V_ort’tan V_ac,rms’i hesapla. AC kuplajlı bir multimetre ne okurdu?',
    'RC ortalama alıcının τ’su T’nin yalnız 2 katı olsaydı C üzerindeki dalgalanma ne olurdu?',
    'Darbe yükselme süresi 1 µs’lik bir dalgayı ölçmek için osiloskobun bant genişliği en az ne olmalıdır?',
    'Bir PWM ile sürülen ısıtıcının gücü V_ort’a mı V_rms’e mi bağlıdır? Neden?',
  ],
};

// ======================================================================================
// U6. Wien ağı: f₀’da 1/3 kazanç ve sıfır faz — 22.5 iki kapılı devrede frekans cevabı
/** Seri R–C kolu + paralel R ∥ C kolu; R = 10 kΩ, C = 10 nF */
export const WIEN = { R: 10000, C: 100e-9, amp: 5 };
WIEN.f0 = 1 / (2 * Math.PI * WIEN.R * WIEN.C);
WIEN.H = (f) => {
  const x = f / WIEN.f0 - WIEN.f0 / f; // ωRC − 1/(ωRC)
  return 1 / Math.hypot(3, x);
};
WIEN.ph = (f) => -Math.atan2(f / WIEN.f0 - WIEN.f0 / f, 3) * DEG;
const WIEN_F0R = Math.round(WIEN.f0);

function wien() {
  const { c, add, W } = table();
  const fg = add('funcgen', { waveform: 'sine', freq: WIEN_F0R, amplitude: WIEN.amp }, { x: -14, z: 0 }, 1);
  const g = add('ground', {}, { x: -14, z: 7 });
  const rs = add('resistor', { resistance: WIEN.R, kind: 'metal', tolerance: 1 }, { x: -8, z: -6 });
  const cs = add('capacitor', { capacitance: WIEN.C * 1e6, kind: 'film' }, { x: -3, z: -6 });
  const rp = add('resistor', { resistance: WIEN.R, kind: 'metal', tolerance: 1 }, { x: 2, z: 1 }, 1);
  const cp = add('capacitor', { capacitance: WIEN.C * 1e6, kind: 'film' }, { x: 6, z: 1 }, 1);
  const mi = add('multimeter', { mode: 'vac' }, { x: -9, z: 6 });
  const mo = add('multimeter', { mode: 'vac' }, { x: 12, z: -6 });
  const sc = add('scope', { timeDiv: 0.002, vDiv1: 2, vDiv2: 1 }, { x: 12, z: 5 });
  fg.label = 'Jeneratör';
  rs.label = 'R_s';
  cs.label = 'C_s';
  rp.label = 'R_p';
  cp.label = 'C_p';
  mi.label = 'V₁ (RMS)';
  mo.label = 'V₂ (RMS)';
  W(fg, 'GND', g, 0, 'black');
  W(fg, 'Çıkış', rs, 0, 'red');
  W(rs, 1, cs, 0, 'orange');
  W(cs, 1, rp, 0, 'orange');
  W(rp, 1, g, 0, 'black');
  W(cp, 0, rp, 0, 'orange');
  W(cp, 1, g, 0, 'black');
  W(mi, 0, rs, 0, 'yellow');
  W(mi, 1, g, 0, 'black');
  W(mo, 0, rp, 0, 'blue');
  W(mo, 1, g, 0, 'black');
  W(sc, 'CH1', rs, 0, 'yellow');
  W(sc, 'CH2', rp, 0, 'blue');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

const WIEN_REPORT = {
  aim: 'Wien ağının (seri RC + paralel RC) gerilim transfer fonksiyonunu giriş ve çıkış kapısında ölçmek; f₀ = 1/(2πRC)’de kazancın en büyük (1/3) ve fazın sıfır olduğunu, bunun Wien köprülü osilatörün temeli olduğunu göstermek.',
  theory: [
    'Z_s = R + 1/(jωC), Z_p = R ∥ 1/(jωC); H = Z_p/(Z_s + Z_p) = 1/(3 + j(ωRC − 1/(ωRC)))',
    'ω₀ = 1/(RC)’de sanal kısım sıfır: |H| = 1/3 (−9,54 dB), faz 0°',
    'f₀’ın altında çıkış girişten ileride, üstünde geride; ±90°’ye yaklaşır; bant geçiren davranış, Q = 1/3',
    'Osilatör: kazancı 3 olan evirmeyen yükselteç Wien ağını beslerse çevrim kazancı f₀’da tam 1 olur (Barkhausen)',
  ],
  design: [
    HDR,
    ['R ; C (her iki kol)', '10 kΩ (±%1) ; 100 nF (MKT)', `f₀ = ${fmt(WIEN.f0, 1)} Hz`],
    ['Jeneratör', `${WIEN_F0R} Hz, ${WIEN.amp} V tepe`, 'V₁ jeneratör ucunda ölçülür: 50 Ω orana girmez'],
    ['|H(f₀)|', `${fmt(1 / 3, 3)} (${fmt(20 * Math.log10(1 / 3), 2)} dB)`, 'Çıkış multimetresi (10 MΩ) ve osiloskop (1 MΩ) ≈ 5 kΩ’luk çıkışı ihmal edilir ölçüde yükler'],
    ['|H(f₀/4)| = |H(4f₀)|', fmt(WIEN.H(WIEN.f0 / 4), 3), 'Logaritmik eksende simetrik'],
    ['Zaman tabanı', '2 ms/bölme', 'Ekranda ≈ 3 periyot'],
  ],
  procedure: [
    `1. Jeneratörü ${WIEN_F0R} Hz’e ayarla; V₁ ve V₂’yi oku, |H| = V₂/V₁’i hesapla.`,
    '2. Osiloskopta CH1 ve CH2’nin sıfır geçişlerinin çakıştığını (faz ≈ 0°) doğrula.',
    '3. Frekansı f₀/10, f₀/4, f₀/2, 2f₀, 4f₀ ve 10f₀ yap; her birinde V₁, V₂ ve faz farkını tabloya yaz.',
    '4. Kazancı dB olarak logaritmik frekans eksenine çiz; tepenin yerini ve −3 dB bant genişliğini oku.',
    '5. f₀’ın altında ve üstünde faz işaretini karşılaştır.',
    '6. Yalnız C_p’yi 22 nF yap: tepe frekansı ve tepe kazancı nasıl değişti?',
  ],
  expected: [
    EXP,
    [`|H| (${WIEN_F0R} Hz)`, fmt(WIEN.H(WIEN_F0R), 3), fmt(S.wien.g0, 3)],
    [`|H| (f₀/4 ≈ ${Math.round(WIEN_F0R / 4)} Hz)`, fmt(WIEN.H(Math.round(WIEN_F0R / 4)), 3), fmt(S.wien.gLo, 3)],
    [`|H| (4f₀ ≈ ${WIEN_F0R * 4} Hz)`, fmt(WIEN.H(WIEN_F0R * 4), 3), fmt(S.wien.gHi, 3)],
  ],
  questions: [
    '−3 dB frekanslarını (|H| = 1/(3√2)) hesapla; bant genişliğini ve Q’yu bul.',
    'R’ler eşit ama C_p = 2C_s olsaydı H(jω)’yı yeniden türet ve tepe frekansını bul.',
    'Wien köprülü osilatörde kazanç neden tam 3’te tutulmalıdır? Lamba ya da diyotla genlik kararlılığı nasıl sağlanır?',
    '4f₀’da ölçüm kuramdan biraz sapıyorsa olası nedenleri (aletin yüklemesi, zaman adımı) tartış.',
  ],
};

// ======================================================================================
// R1. Motor karakteristiği: PWM basamaklarında enkoderle hız — 20.1 motor, tork ve hız
const ROBOT_MOTORS = `// L298N: ENA→5, IN1→7, IN2→8, IN3→9, IN4→10, ENB→6
const int ENA = 5, IN1 = 7, IN2 = 8, IN3 = 9, IN4 = 10, ENB = 6;

void motorlar(int sol, int sag) {      // -255 .. 255 (+ ileri)
  digitalWrite(IN1, sol > 0); digitalWrite(IN2, sol < 0); analogWrite(ENA, abs(sol));
  digitalWrite(IN3, sag > 0); digitalWrite(IN4, sag < 0); analogWrite(ENB, abs(sag));
}
`;

export const MOTOR_STEPS = [40, 70, 100, 150, 200, 255];
/** Ders 20.1’in modelinden (src/lessons/l20.js: PWM_START, speedAt) yuvarlanmış değerler; test yeniden hesaplar */
export const MOTOR_FIT = { start: 85, v100: 28, v255: 72 };
export const MOTOR_CODE = `// Motor karakteristiği: PWM basamakları ve enkoderle hız (serbest alan).
// Her basamakta robot 1,6 s sürülür; son 1 s'deki enkoder kenarlarından tekerlek hızı hesaplanır.
// Yön her basamakta değişir: robot ileri-geri giderek alanın ortasında kalır.
// Kalkış eşiği: durgun sürtünmeyi yenemeyen küçük PWM'de tekerlek dönmez.
${ROBOT_MOTORS}
const float ADIM = 20.73 / 40;          // tekerlek çevresi / turdaki kenar (20 delik × 2) → cm
const int PWM[${MOTOR_STEPS.length}] = {${MOTOR_STEPS.join(', ')}};
volatile long solSay = 0, sagSay = 0;
int adim = 0;

void solKesme() { solSay++; }
void sagKesme() { sagSay++; }

void setup() {
  int p[] = {ENA, IN1, IN2, IN3, IN4, ENB};
  for (int i = 0; i < 6; i++) pinMode(p[i], OUTPUT);
  pinMode(2, INPUT); pinMode(3, INPUT);
  attachInterrupt(digitalPinToInterrupt(2), solKesme, CHANGE);
  attachInterrupt(digitalPinToInterrupt(3), sagKesme, CHANGE);
  Serial.begin(9600);
  Serial.println("pwm  hiz_cm_s");
}

void loop() {
  if (adim >= ${MOTOR_STEPS.length}) { motorlar(0, 0); return; }
  int yon = (adim % 2 == 0) ? 1 : -1;
  motorlar(yon * PWM[adim], yon * PWM[adim]);
  delay(600);                            // hızlanma: bu kısım ölçülmez
  noInterrupts(); long a0 = solSay, b0 = sagSay; interrupts();
  delay(1000);
  noInterrupts(); long a1 = solSay, b1 = sagSay; interrupts();
  float v = ((a1 - a0) + (b1 - b0)) / 2.0 * ADIM;   // cm / 1 s
  Serial.print("pwm:"); Serial.print(PWM[adim]);
  Serial.print(" hiz:"); Serial.println(v, 1);
  motorlar(0, 0);
  delay(400);
  adim++;
  if (adim == ${MOTOR_STEPS.length}) Serial.println("Tarama bitti");
}
`;

function robotBase(code) {
  const c = new Circuit();
  const b = c.addComponent('uno', { code }, { x: 0, z: 0 });
  const P = (comp, name) => ({ id: comp.id, t: c.terminalsOf(comp).findIndex((p) => p.name === name) });
  const W = (a, bb, col) => c.addWire(a, bb, COLORS[col] ?? col);
  const d = c.addComponent('l298n', {}, { x: 4, z: -11 });
  const bat = c.addComponent('battery', { voltage: 7.4, model: 'custom' }, { x: 14, z: -4 });
  bat.label = 'Pil (2S Li-ion)';
  const mL = c.addComponent('ttmotor', { ratedPower: 3 }, { x: -4, z: -17 });
  const mR = c.addComponent('ttmotor', { ratedPower: 3 }, { x: 12, z: -17 });
  W(P(bat, '+'), P(d, '12V'), 'red');
  W(P(bat, '−'), P(d, 'GND'), 'black');
  W(P(b, 'GND'), P(d, 'GND'), 'black');
  for (const [pin, name, col] of [
    ['5', 'ENA', 'white'],
    ['7', 'IN1', 'yellow'],
    ['8', 'IN2', 'orange'],
    ['9', 'IN3', 'green'],
    ['10', 'IN4', 'blue'],
    ['6', 'ENB', 'purple'],
  ])
    W(P(b, pin), P(d, name), col);
  W(P(d, 'OUT1'), { id: mL.id, t: 0 }, 'red');
  W(P(d, 'OUT2'), { id: mL.id, t: 1 }, 'black');
  W(P(d, 'OUT3'), { id: mR.id, t: 0 }, 'red');
  W(P(d, 'OUT4'), { id: mR.id, t: 1 }, 'black');
  return { c, b, P, W };
}

function motorCurveBot() {
  const { c, b, P, W } = robotBase(MOTOR_CODE);
  [
    ['2', -8],
    ['3', 8],
  ].forEach(([pin, x]) => {
    const e = c.addComponent('wheelenc', {}, { x, z: 10 });
    W(P(b, '5V'), P(e, 'VCC'), 'red');
    W(P(b, 'GND'), P(e, 'GND'), 'black');
    W(P(b, pin), P(e, 'D0'), pin === '2' ? 'blue' : 'green');
  });
  return c;
}

// ======================================================================================
// Drone dersleri (21.x): masa devreleri

/** Uno + ortak bağlantı yardımcıları */
function board(code) {
  const k = table('uno', code);
  k.b = k.c.components[0];
  return k;
}
function ledAt({ add, W, b }, pin, color, x, z, label) {
  const r = add('resistor', { resistance: 220 }, { x, z });
  const led = add('led', { color }, { x: x + 3, z });
  if (label) led.label = label;
  W(b, pin, r, 0, 'orange');
  W(r, 1, led, 0, 'orange');
  W(led, 1, b, 'GND', 'black');
  return led;
}
function potAt({ add, W, b }, pin, pos, x, z, label) {
  const p = add('potentiometer', { position: pos }, { x, z });
  if (label) p.label = label;
  W(b, '5V', p, '3', 'red');
  W(b, 'GND', p, '1', 'black');
  W(b, pin, p, 'Orta', 'orange');
  return p;
}
function servoAt({ add, W, b }, pin, x, z, label) {
  const s = add('servo', {}, { x, z });
  if (label) s.label = label;
  W(b, '5V', s, '5V', 'red');
  W(b, 'GND', s, 'GND', 'black');
  W(b, pin, s, 'SİNYAL', 'yellow');
  return s;
}
function tofAt({ add, W, b }, x, z, distance) {
  const t = add('vl53l0x', { distance }, { x, z });
  W(b, '5V', t, 'VIN', 'red');
  W(b, 'GND', t, 'GND', 'black');
  W(b, 'A4', t, 'SDA', 'blue');
  W(b, 'A5', t, 'SCL', 'yellow');
  return t;
}
function buzzerAt({ add, W, b }, pin, x, z) {
  const bz = add('buzzer', {}, { x, z });
  W(b, pin, bz, '+', 'orange');
  W(bz, '−', b, 'GND', 'black');
  return bz;
}
/** analogRead’in simülatördeki değeri: pot orta ucu V = 5·konum/100 */
const adcOf = (pos) => Math.min(1023, Math.floor((pos / 100) * 1024));

// ---------------------------------------------------------------- D1. Tek eksen PID tezgâhı (21.4)
/** Yatış ekseni çift integratör: θ̈ = B·u (°/s² birim sürüşte). u = Kp·e − Kd·θ̇ (türev ölçümden: hedef basamağında tekme yok). */
export const PIDB = { B: 50, kpMax: 10, kdMax: 1, potP: 50, potD: 38, step: 20, T: 3, dt: 0.005 };
PIDB.Kp = (adcOf(PIDB.potP) * PIDB.kpMax) / 1023;
PIDB.Kd = (adcOf(PIDB.potD) * PIDB.kdMax) / 1023;
PIDB.wn = Math.sqrt(PIDB.B * PIDB.Kp);
PIDB.zeta = (PIDB.B * PIDB.Kd) / (2 * PIDB.wn);
PIDB.os = Math.exp((-Math.PI * PIDB.zeta) / Math.sqrt(1 - PIDB.zeta ** 2)) * 100; // %
PIDB.tp = Math.PI / (PIDB.wn * Math.sqrt(1 - PIDB.zeta ** 2));
/** Koddaki ayrık modelin (yarı-örtük Euler, 5 ms) bir basamaktaki aşması (%) */
PIDB.osDiscrete = (() => {
  let th = -PIDB.step;
  let w = 0;
  let mx = 0;
  for (let t = 0; t < 3; t += PIDB.dt) {
    const u = PIDB.Kp * (PIDB.step - th) - PIDB.Kd * w;
    w += PIDB.B * u * PIDB.dt;
    th += w * PIDB.dt;
    mx = Math.max(mx, th);
  }
  return ((mx - PIDB.step) / (2 * PIDB.step)) * 100;
})();

export const PIDB_CODE = `// Tek eksen PID tezgâhı: drone'un yatış (roll) ekseni kodda modellenir, servo açıyı gösterir.
// Model: açısal ivme = B · u (çift integratör; pervane farkı tork üretir, gövde dönmeye direnmez).
// Denetçi: u = Kp·e − Kd·(açısal hız). Kp ve Kd potlardan canlı ayarlanır.
// Hedef her ${PIDB.T} s'de +${PIDB.step}° ↔ −${PIDB.step}° atlar; her basamak sonunda aşma (%) yazılır.
#include <Servo.h>

Servo gosterge;
const float B = ${PIDB.B};                 // °/s² (birim sürüşte)
const float DT = ${PIDB.dt};               // s: model adımı
float aci = -${PIDB.step}, hiz = 0;            // °, °/s (başta −${PIDB.step}°: her basamak ${2 * PIDB.step}°)
float hedef = ${PIDB.step};
float tepe = 0;
unsigned long basamakT = 0;
int say = 0;

void setup() {
  Serial.begin(115200);
  gosterge.attach(9);
  basamakT = millis();
}

void loop() {
  float Kp = analogRead(A0) * ${PIDB.kpMax.toFixed(1)} / 1023.0;
  float Kd = analogRead(A1) * ${PIDB.kdMax.toFixed(1)} / 1023.0;
  for (int k = 0; k < 2; k++) {       // 10 ms'de iki model adımı
    float u = Kp * (hedef - aci) - Kd * hiz;
    hiz += B * u * DT;
    aci += hiz * DT;
  }
  float asim = (hedef > 0) ? aci - hedef : hedef - aci;
  if (asim > tepe) tepe = asim;
  gosterge.write(constrain(90 + aci, 0, 180));
  if (++say % 5 == 0) {
    Serial.print("hedef:"); Serial.print(hedef, 0);
    Serial.print(" aci:"); Serial.println(aci, 1);
  }
  if (millis() - basamakT >= ${PIDB.T * 1000}) {
    Serial.print("Kp="); Serial.print(Kp, 2);
    Serial.print(" Kd="); Serial.print(Kd, 3);
    Serial.print(" asim %"); Serial.println(tepe / ${PIDB.step * 2}.0 * 100, 1);
    hedef = -hedef;
    tepe = 0;
    basamakT = millis();
  }
  delay(10);
}
`;

function pidBench() {
  const k = board(PIDB_CODE);
  potAt(k, 'A0', PIDB.potP, -8, 10, 'Kp');
  potAt(k, 'A1', PIDB.potD, -2, 10, 'Kd');
  servoAt(k, '9', 8, 10, 'Yatış açısı');
  return k.c;
}

// ---------------------------------------------------------------- D2. Görev durum makinesi (21.6)
/** Görev: kalkış 5 m, ara noktalar, yük bırakma, eve dönüş, iniş. Hızlar: yatay 4 m/s, dikey 1 m/s. Zaman 4× hızlı. */
export const MIS = { h: 5, v: 4, vz: 1, pts: [[0, 0], [12, 0], [12, 16], [0, 16], [0, 0]], drop: 2, speedup: 4, wait: 4 };
MIS.legs = MIS.pts.slice(1).map((p, i) => Math.hypot(p[0] - MIS.pts[i][0], p[1] - MIS.pts[i][1]));
MIS.dist = MIS.legs.reduce((a, b) => a + b, 0);
MIS.tTotal = (2 * MIS.h) / MIS.vz + MIS.dist / MIS.v;

export const MIS_CODE = `// Otonom görev sırası: kalkis() → git() × 4 → yukBirak() → in(), bir durum makinesiyle.
// Her durumun süresi mesafe / hızdan hesaplanır; zaman ${MIS.speedup}× hızlandırılmıştır.
// LED: kırmızı = bekle/indi, sarı = kalkış/iniş, yeşil = seyir. Servo: yük kancası (0 kapalı, 90 bırak).
#include <Servo.h>

Servo kanca;
const int KIRMIZI = 4, SARI = 5, YESIL = 6;
const float H = ${MIS.h}, V = ${MIS.v}, VZ = ${MIS.vz};       // m, m/s, m/s
const int N = ${MIS.pts.length};
const float PX[N] = {${MIS.pts.map((p) => p[0]).join(', ')}};
const float PY[N] = {${MIS.pts.map((p) => p[1]).join(', ')}};
const int BIRAK = ${MIS.drop};                 // bu ara noktada yük bırakılır
enum Durum { BEKLE, KALKIS, SEYIR, INIS, INDI };
Durum durum = BEKLE;
int hedef = 1;
unsigned long t0;
float sure = 0, toplam = 0;

void isik(int k, int s, int y) { digitalWrite(KIRMIZI, k); digitalWrite(SARI, s); digitalWrite(YESIL, y); }

void gec(Durum d, float saniye) {
  durum = d; sure = saniye; toplam += saniye; t0 = millis();
}

void setup() {
  Serial.begin(9600);
  pinMode(KIRMIZI, OUTPUT); pinMode(SARI, OUTPUT); pinMode(YESIL, OUTPUT);
  kanca.attach(9); kanca.write(0);
  float yol = 0;
  for (int i = 1; i < N; i++) yol += sqrt(sq(PX[i] - PX[i - 1]) + sq(PY[i] - PY[i - 1]));
  Serial.print("Plan: yol "); Serial.print(yol, 1);
  Serial.print(" m, sure "); Serial.print(2 * H / VZ + yol / V, 1); Serial.println(" s");
  isik(1, 0, 0);
  t0 = millis();
}

void loop() {
  float t = (millis() - t0) * ${MIS.speedup} / 1000.0;   // görev saati (s)
  if (durum == BEKLE && t >= ${MIS.wait}) { isik(0, 1, 0); Serial.println("KALKIS"); gec(KALKIS, H / VZ); }
  else if (durum == KALKIS && t >= sure) {
    isik(0, 0, 1);
    float d = sqrt(sq(PX[1] - PX[0]) + sq(PY[1] - PY[0]));
    Serial.print("GIT 1 ("); Serial.print(d, 1); Serial.println(" m)");
    gec(SEYIR, d / V);
  }
  else if (durum == SEYIR && t >= sure) {
    if (hedef == BIRAK) { kanca.write(90); Serial.println("YUK BIRAKILDI"); }
    hedef++;
    if (hedef < N) {
      float d = sqrt(sq(PX[hedef] - PX[hedef - 1]) + sq(PY[hedef] - PY[hedef - 1]));
      Serial.print("GIT "); Serial.print(hedef); Serial.print(" ("); Serial.print(d, 1); Serial.println(" m)");
      gec(SEYIR, d / V);
    } else { isik(0, 1, 0); Serial.println("INIS"); gec(INIS, H / VZ); }
  }
  else if (durum == INIS && t >= sure) {
    isik(1, 0, 0); kanca.write(0);
    Serial.print("INDI, gorev suresi "); Serial.print(toplam, 1); Serial.println(" s");
    durum = INDI;
  }
  delay(20);
}
`;

function missionFsm() {
  const k = board(MIS_CODE);
  ledAt(k, '4', 'red', -8, 10, 'Bekle / indi');
  ledAt(k, '5', 'yellow', -1, 10, 'Kalkış / iniş');
  ledAt(k, '6', 'green', 6, 10, 'Seyir');
  servoAt(k, '9', 10, -8, 'Yük kancası');
  return k.c;
}

// ---------------------------------------------------------------- D3. ToF ile hıza bağlı fren mesafesi (21.7)
/** d_dur = v·t_tepki + v²/(2a); hız potla 0 … 2 m/s (iç mekân drone’u), VL53L0X 1,2 m’ye kadar ölçer */
export const BRK = { tr: 0.2, a: 3, vMax: 2, margin: 0.3, pot: 50 };
BRK.d = (v) => v * BRK.tr + (v * v) / (2 * BRK.a);
BRK.v = (pos) => (adcOf(pos) * BRK.vMax) / 1023;

export const BRK_CODE = `// ToF ile hıza bağlı durma mesafesi: VL53L0X öndeki engelin uzaklığını ölçer.
// Durma mesafesi d = v·t_tepki + v²/(2a). Hız (0 … ${BRK.vMax} m/s) potla ayarlanır.
// Yeşil: güvenli, sarı: d + ${BRK.margin} m içinde (yavaşla), kırmızı + buzzer: d içinde (DUR).
#include <Wire.h>
#include <VL53L0X.h>

VL53L0X tof;
const int YESIL = 4, SARI = 5, KIRMIZI = 6, BUZZER = 8;
const float T_TEPKI = ${BRK.tr}, FREN = ${BRK.a};    // s, m/s²

void setup() {
  Serial.begin(9600);
  Wire.begin();
  tof.setTimeout(500);
  if (!tof.init()) { Serial.println("VL53L0X yok!"); while (1); }
  pinMode(YESIL, OUTPUT); pinMode(SARI, OUTPUT); pinMode(KIRMIZI, OUTPUT);
}

void loop() {
  float v = analogRead(A0) * ${BRK.vMax.toFixed(1)} / 1023.0;          // m/s
  float dDur = v * T_TEPKI + v * v / (2 * FREN);         // m
  int mm = tof.readRangeSingleMillimeters();
  float d = (mm >= 8000) ? 9.99 : mm / 1000.0;           // 8190: menzil dışı
  int seviye = (d < dDur) ? 2 : (d < dDur + ${BRK.margin}) ? 1 : 0;
  digitalWrite(YESIL, seviye == 0);
  digitalWrite(SARI, seviye == 1);
  digitalWrite(KIRMIZI, seviye == 2);
  if (seviye == 2) tone(BUZZER, 2000, 80);
  Serial.print("v:"); Serial.print(v, 2);
  Serial.print(" dDur:"); Serial.print(dDur, 2);
  Serial.print(" engel:"); Serial.print(d, 2);
  Serial.println(seviye == 2 ? " DUR" : seviye == 1 ? " YAVASLA" : " TAMAM");
  delay(100);
}
`;

function brakeTof() {
  const k = board(BRK_CODE);
  tofAt(k, 8, 9, 1000);
  potAt(k, 'A0', BRK.pot, -8, 10, 'Hız');
  ledAt(k, '4', 'green', -9, -9, 'Güvenli');
  ledAt(k, '5', 'yellow', -2, -9, 'Yavaşla');
  ledAt(k, '6', 'red', 5, -9, 'Dur');
  buzzerAt(k, '8', 13, -3);
  return k.c;
}

// ---------------------------------------------------------------- D4. Güvenli bırakma yüksekliği (21.8)
/** Serbest düşüşte çarpma hızı v = √(2gh); paket en çok 1,5 m/s ile çarpabilir → h ≤ v²/(2g) */
export const DROP = { vMax: 1.5, n: 3 };
DROP.hMax = DROP.vMax ** 2 / (2 * G);
DROP.v = (h) => Math.sqrt(2 * G * h);

export const DROP_CODE = `// Güvenli bırakma yüksekliği: aşağı bakan VL53L0X, altındaki yüzeye (yer ya da hareketli platform) uzaklığı ölçer.
// Serbest düşüşte çarpma hızı v = √(2·g·h). Paket en çok ${fmt(DROP.vMax, 1)} m/s ile çarpabilir:
// h ≤ v²/(2g) ≈ ${Math.floor(DROP.hMax * 1000)} mm. Ölçüm ${DROP.n} kez üst üste eşiğin altındaysa servo kancayı açar.
#include <Wire.h>
#include <VL53L0X.h>
#include <Servo.h>

VL53L0X lidar;
Servo kanca;
const int LED = 4;
const float G = 9.81, V_MAX = ${DROP.vMax};
const int ESIK_MM = (int)(V_MAX * V_MAX / (2 * G) * 1000);
int ardArda = 0;
bool birakildi = false;

void setup() {
  Serial.begin(9600);
  Wire.begin();
  lidar.setTimeout(500);
  if (!lidar.init()) { Serial.println("lidar yok!"); while (1); }
  kanca.attach(9);
  kanca.write(0);
  pinMode(LED, OUTPUT);
  Serial.print("Esik: "); Serial.print(ESIK_MM); Serial.println(" mm");
}

void loop() {
  int h = lidar.readRangeSingleMillimeters();
  float v = sqrt(2 * G * h / 1000.0);          // bu yükseklikten bırakılırsa çarpma hızı
  ardArda = (h <= ESIK_MM) ? ardArda + 1 : 0;
  if (!birakildi && ardArda >= ${DROP.n}) {
    kanca.write(90);
    birakildi = true;
    Serial.println("BIRAK: paket serbest");
  }
  digitalWrite(LED, ardArda > 0);
  Serial.print("h:"); Serial.print(h);
  Serial.print(" mm  carpma:"); Serial.print(v, 2); Serial.println(" m/s");
  delay(100);
}
`;

function dropHeight() {
  const k = board(DROP_CODE);
  const t = tofAt(k, 8, 9, 800);
  t.label = 'Lidar (aşağı)';
  servoAt(k, '9', -6, 10, 'Kanca');
  ledAt(k, '4', 'yellow', -8, -9, 'Eşik altında');
  return k.c;
}

// ---------------------------------------------------------------- D5. Askılı yük sarkacı (21.9)
/** İpteki yük: θ̈ = −(g/L)·sin θ − c·θ̇ − (a/L)·cos θ; drone 1 s boyunca a ile hızlanır, sonra sabit hızla gider. */
export const PEND = { Lmin: 1, Lmax: 5, pot: 50, a: 2, ta: 1, c: 0.15, dt: 0.005, ready: 2 };
PEND.L = (pos) => PEND.Lmin + ((PEND.Lmax - PEND.Lmin) * adcOf(pos)) / 1023;
PEND.T = (L) => 2 * Math.PI * Math.sqrt(L / G);
PEND.theta0 = Math.atan(PEND.a / G) * DEG; // ivme altında denge açısı
/** Hızlanma t_a sürer: sarkaç −θ0 çevresinde salınıp bırakılır → sonraki genlik 2·θ0·|sin(ω·t_a/2)| (sönümsüz, küçük açı) */
PEND.amp0 = (L) => 2 * PEND.theta0 * Math.abs(Math.sin((Math.sqrt(G / L) * PEND.ta) / 2));

export const PEND_CODE = `// Askılı yük: ipteki paket bir sarkaçtır. Drone ${PEND.ta} s boyunca ${PEND.a} m/s² ile hızlanır, sonra sabit hızla gider.
// Model: θ'' = −(g/L)·sin θ − c·θ' − (a/L)·cos θ  (kodda 5 ms adımla çözülür; servo salınımı gösterir).
// İp boyu L potla 1 … 5 m. Sıfır geçişlerinden periyot ölçülür ve 2π√(L/g) ile karşılaştırılır.
// Salınım genliği ${PEND.ready}°'nin altına inince yeşil LED: yükü yere koymak güvenli.
#include <Servo.h>

Servo gosterge;
const float G = 9.81, C = ${PEND.c}, DT = ${PEND.dt};
const int HAZIR = 4;
float th = 0, w = 0;                  // rad, rad/s
float t = 0, sonGecis = -1, genlik = 0, tepe = 0;
int gecis = 0;
float L;

void setup() {
  Serial.begin(115200);
  gosterge.attach(9);
  pinMode(HAZIR, OUTPUT);
  L = ${PEND.Lmin.toFixed(1)} + ${(PEND.Lmax - PEND.Lmin).toFixed(1)} * analogRead(A0) / 1023.0;
  Serial.print("L = "); Serial.print(L, 2);
  Serial.print(" m, kuram T = "); Serial.print(2 * PI * sqrt(L / G), 3); Serial.println(" s");
}

void loop() {
  for (int k = 0; k < 4; k++) {        // 20 ms'de dört model adımı
    float a = (t < ${PEND.ta}) ? ${PEND.a.toFixed(1)} : 0;
    float alfa = -(G / L) * sin(th) - C * w - (a / L) * cos(th);
    w += alfa * DT;
    float once = th;
    th += w * DT;
    t += DT;
    if (abs(th) > tepe) tepe = abs(th);
    if (t > ${PEND.ta} && once < 0 && th >= 0) {          // yukarı yönde sıfır geçişi
      if (sonGecis > 0) {
        gecis++;
        genlik = tepe * 180 / PI;
        Serial.print("T olculen = "); Serial.print(t - sonGecis, 3);
        Serial.print(" s  genlik = "); Serial.print(genlik, 1); Serial.println(" derece");
      }
      sonGecis = t;
      tepe = 0;
    }
  }
  gosterge.write(constrain(90 + th * 180 / PI, 0, 180));
  digitalWrite(HAZIR, gecis > 0 && genlik < ${PEND.ready});
  delay(20);
}
`;

function pendulum() {
  const k = board(PEND_CODE);
  potAt(k, 'A0', PEND.pot, -8, 10, 'İp boyu');
  servoAt(k, '9', 2, 10, 'Salınım');
  ledAt(k, '4', 'green', -9, -9, 'Bırakmaya hazır');
  return k.c;
}

// ---------------------------------------------------------------- D6. BFS yol planlama (21.10)
/** 8×8 ızgara; 1 = yasak bölge. Başlangıç (0,0) sol üst, hedef (7,7) sağ alt. */
export const GRID = [
  '00000000',
  '01111100',
  '00000100',
  '11110100',
  '00010100',
  '01010000',
  '01011110',
  '01000000',
];
export const bfs = (grid = GRID, s = [0, 0], t = [7, 7]) => {
  const n = 8;
  const prev = new Array(n * n).fill(-2);
  const q = [s[0] * n + s[1]];
  prev[q[0]] = -1;
  for (let h = 0; h < q.length; h++) {
    const k = q[h];
    const r = Math.floor(k / n);
    const c = k % n;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const rr = r + dr;
      const cc = c + dc;
      if (rr < 0 || cc < 0 || rr >= n || cc >= n || grid[rr][cc] === '1') continue;
      const kk = rr * n + cc;
      if (prev[kk] !== -2) continue;
      prev[kk] = k;
      q.push(kk);
    }
  }
  const path = [];
  for (let k = t[0] * n + t[1]; k !== -1 && k !== undefined && prev[k] !== -2; k = prev[k]) path.unshift(k);
  return { path, steps: path.length - 1, visited: q.length };
};
export const BFS = bfs();

export const BFS_CODE = `// Yol planlama: 8×8 ızgarada yasak bölgeler (1) ve genişlik öncelikli arama (BFS).
// Kuyruk sırasıyla komşular açılır; önce bulunan yol en kısa ızgara yoludur. onceki[] ile hedeften geri izlenir.
// MAX7219 matris: yasak hücreler sabit yanar, bulunan yol yanıp söner. Seri: adım sayısı ve yol.
#include <LedControl.h>

LedControl lc = LedControl(12, 11, 10, 1);   // DIN, CLK, CS
const byte HARITA[8] = {
${GRID.map((r) => `  0b${r}`).join(',\n')}
};
int onceki[64];
int kuyruk[64];
byte yol[8];
int adim = -1;

bool yasak(int r, int c) { return (HARITA[r] >> (7 - c)) & 1; }

void setup() {
  Serial.begin(9600);
  lc.shutdown(0, false);
  lc.setIntensity(0, 6);
  for (int i = 0; i < 64; i++) onceki[i] = -2;
  int bas = 0, son = 0;
  kuyruk[son++] = 0; onceki[0] = -1;                 // başlangıç (0,0)
  int dr[4] = {1, -1, 0, 0}, dc[4] = {0, 0, 1, -1};
  while (bas < son) {
    int k = kuyruk[bas++];
    int r = k / 8, c = k % 8;
    for (int i = 0; i < 4; i++) {
      int rr = r + dr[i], cc = c + dc[i];
      if (rr < 0 || cc < 0 || rr > 7 || cc > 7 || yasak(rr, cc)) continue;
      int kk = rr * 8 + cc;
      if (onceki[kk] != -2) continue;
      onceki[kk] = k;
      kuyruk[son++] = kk;
    }
  }
  Serial.print("Acilan hucre: "); Serial.println(son);
  if (onceki[63] == -2) { Serial.println("Yol yok!"); return; }
  Serial.print("Yol (hedeften geri): ");
  for (int k = 63; k != -1; k = onceki[k]) {
    yol[k / 8] |= 0x80 >> (k % 8);
    adim++;
    Serial.print(k / 8); Serial.print(","); Serial.print(k % 8); Serial.print(" ");
  }
  Serial.println();
  Serial.print("Yol uzunlugu: "); Serial.print(adim); Serial.println(" adim");
}

bool yak = true;
void loop() {
  for (int r = 0; r < 8; r++) lc.setRow(0, r, HARITA[r] | (yak ? yol[r] : 0));
  yak = !yak;
  delay(400);
}
`;

function bfsPlanner() {
  const k = board(BFS_CODE);
  const m = k.add('max7219', {}, { x: 4, z: 10 });
  m.label = 'Harita (8×8)';
  k.W(k.b, '5V', m, 'VCC', 'red');
  k.W(k.b, 'GND', m, 'GND', 'black');
  k.W(k.b, '12', m, 'DIN', 'green');
  k.W(k.b, '11', m, 'CLK', 'yellow');
  k.W(k.b, '10', m, 'CS', 'blue');
  return k.c;
}

// ---------------------------------------------------------------- D7. İleri bakışlı hat takibi (21.11)
/** Yan sapma e (pot: −2 … +2 m), ileri bakış L_a = 3 m: yön komutu ψ = atan2(−e, L_a). Kamera 10 m’de, FOV 60°. */
export const LINE = { eMax: 2, La: 3, h: 10, fov: 60, pot: 75 };
LINE.e = (pos) => (adcOf(pos) / 1023) * 2 * LINE.eMax - LINE.eMax;
LINE.psi = (e) => Math.atan2(-e, LINE.La) * DEG;
LINE.w = 2 * LINE.h * Math.tan((LINE.fov / 2) / DEG);

export const LINE_CODE = `// İleri bakışlı hat takibi: kamera hattın drone'a göre yan sapmasını (e) ölçer.
// Hedef nokta = hat üzerinde ${LINE.La} m ileride; yön komutu ψ = atan2(−e, L_ileri). Servo = dümen (90 + ψ).
// Kamera ${LINE.h} m yükseklikte, ${LINE.fov}° görüş: yerde 2·h·tan(30°) ≈ ${fmt(LINE.w, 1)} m genişlik görür.
// |e| bu genişliğin yarısını aşarsa hat kaybolur (kırmızı LED). Sapma potla −${LINE.eMax} … +${LINE.eMax} m.
#include <Servo.h>

Servo dumen;
const float L_ILERI = ${LINE.La}, H = ${LINE.h}, FOV = ${LINE.fov};
const int KAYIP = 4, TAMAM = 5;

void setup() {
  Serial.begin(9600);
  dumen.attach(9);
  pinMode(KAYIP, OUTPUT); pinMode(TAMAM, OUTPUT);
}

void loop() {
  float e = analogRead(A0) / 1023.0 * ${2 * LINE.eMax} - ${LINE.eMax};    // m (+ hattın sağındayız)
  float gorus = 2 * H * tan(FOV / 2 * PI / 180);
  bool gorunur = abs(e) < gorus / 2;
  float psi = atan2(-e, L_ILERI) * 180 / PI;              // derece
  dumen.write(constrain(90 + psi, 0, 180));
  digitalWrite(KAYIP, !gorunur);
  digitalWrite(TAMAM, gorunur && abs(e) < 0.3);
  Serial.print("e:"); Serial.print(e, 2);
  Serial.print(" psi:"); Serial.print(psi, 1);
  Serial.print(" gorus:"); Serial.println(gorus, 1);
  delay(100);
}
`;

function lineLookahead() {
  const k = board(LINE_CODE);
  potAt(k, 'A0', LINE.pot, -8, 10, 'Yan sapma');
  servoAt(k, '9', 2, 10, 'Dümen (ψ)');
  ledAt(k, '4', 'red', -9, -9, 'Hat kayıp');
  ledAt(k, '5', 'green', -2, -9, 'Hat ortada');
  return k.c;
}

// ---------------------------------------------------------------- D8. Kule çevresinde kutupsal noktalar (21.12)
/** Merkez (20, 10) m, R = 6 m, 8 nokta × 2 kat (5 ve 10 m). Kamera (pan servosu) her noktada merkeze döner. */
export const TOWER = { cx: 20, cy: 10, R: 6, n: 8, z: [5, 10] };
TOWER.pt = (i) => {
  const a = (2 * Math.PI * i) / TOWER.n;
  const x = TOWER.cx + TOWER.R * Math.cos(a);
  const y = TOWER.cy + TOWER.R * Math.sin(a);
  return { x, y, yaw: Math.atan2(TOWER.cy - y, TOWER.cx - x) * DEG };
};

export const TOWER_CODE = `// Kule denetimi: merkez (${TOWER.cx}, ${TOWER.cy}) m çevresinde R = ${TOWER.R} m'lik çemberde ${TOWER.n} eşit aralıklı nokta.
// Kutupsal → Kartezyen: x = cx + R·cos a, y = cy + R·sin a. Burun yönü merkeze: yaw = atan2(cy − y, cx − x).
// İç içe döngü: her kat (${TOWER.z.join(' ve ')} m) için bütün noktalar. Pan servosu yaw'ı (−180 … 180 → 0 … 180) gösterir.
#include <Servo.h>

Servo pan;
const float CX = ${TOWER.cx}, CY = ${TOWER.cy}, R = ${TOWER.R};
const int N = ${TOWER.n};
const float KAT[2] = {${TOWER.z.join(', ')}};
int kat = 0, i = 0;

void setup() {
  Serial.begin(9600);
  pan.attach(9);
  pinMode(4, OUTPUT);
  Serial.println("kat  nokta  x  y  yaw");
}

void loop() {
  if (kat >= 2) return;
  float a = 2 * PI * i / N;
  float x = CX + R * cos(a), y = CY + R * sin(a);
  float yaw = atan2(CY - y, CX - x) * 180 / PI;
  pan.write((yaw + 180) / 2);
  Serial.print("z="); Serial.print(KAT[kat], 0);
  Serial.print(" #"); Serial.print(i);
  Serial.print(" x="); Serial.print(x, 2);
  Serial.print(" y="); Serial.print(y, 2);
  Serial.print(" yaw="); Serial.println(yaw, 1);
  digitalWrite(4, HIGH); delay(100); digitalWrite(4, LOW);   // fotoğraf
  delay(300);
  if (++i >= N) { i = 0; kat++; if (kat >= 2) Serial.println("Denetim bitti"); }
}
`;

function towerOrbit() {
  const k = board(TOWER_CODE);
  servoAt(k, '9', 2, 10, 'Kamera pan');
  ledAt(k, '4', 'white', -9, 10, 'Deklanşör');
  return k.c;
}

// ---------------------------------------------------------------- D9. Rüzgârda bırakma noktası (21.14)
/** Analog anemometre: 0,4 V → 0 m/s, 2,0 V → 32,4 m/s. Paraşütlü paket h = 15 m’den 5 m/s ile iner. */
export const WIND = { h: 15, vd: 5, v0: 0.4, v1: 2.0, wMax: 32.4, n: 40, gust: 20, pot: 12 };
WIND.t = WIND.h / WIND.vd;
WIND.w = (pos) => Math.max(0, (((adcOf(pos) * 5) / 1023 - WIND.v0) / (WIND.v1 - WIND.v0)) * WIND.wMax);
WIND.drift = (pos) => WIND.w(pos) * WIND.t;

export const WIND_CODE = `// Rüzgârda hava ikmali: paket rüzgârla birlikte sürüklenir, bırakma noktası rüzgâra karşı kaydırılır.
// Anemometre (analog, A0): 0,4 V = 0 m/s … 2,0 V = 32,4 m/s. Hamleler (türbülans) kodda ±${WIND.gust} ADC gürültüyle eklenir;
// ${WIND.n} ölçümün ortalaması alınır. Düşüş süresi t = h / v_iniş, sürüklenme d = w·t.
#include <Servo.h>

Servo kanca;
const float H = ${WIND.h}, V_INIS = ${WIND.vd};    // m, m/s
const int N = ${WIND.n};

float ruzgarOku() {
  int ham = analogRead(A0) + random(-${WIND.gust}, ${WIND.gust + 1});   // hamle
  float v = ham * 5.0 / 1023;
  return max(0.0, (v - ${WIND.v0}) / ${(WIND.v1 - WIND.v0).toFixed(1)} * ${WIND.wMax});
}

void setup() {
  Serial.begin(9600);
  kanca.attach(9);
  kanca.write(0);
  pinMode(4, OUTPUT);
  randomSeed(7);
}

void loop() {
  float top = 0, enAz = 99, enCok = 0;
  for (int i = 0; i < N; i++) {
    float w = ruzgarOku();
    top += w;
    if (w < enAz) enAz = w;
    if (w > enCok) enCok = w;
    delay(10);
  }
  float w = top / N;
  float t = H / V_INIS;
  float d = w * t;
  Serial.print("ruzgar ort:"); Serial.print(w, 2);
  Serial.print(" m/s (anlik "); Serial.print(enAz, 1); Serial.print("-"); Serial.print(enCok, 1);
  Serial.print(")  dusus:"); Serial.print(t, 1);
  Serial.print(" s  surukleme:"); Serial.print(d, 1);
  Serial.println(" m  -> hedefin bu kadar ruzgar ustunde birak");
  digitalWrite(4, d > 20);            // sürüklenme çok büyük: görevi ertele
}
`;

function windDrop() {
  const k = board(WIND_CODE);
  const p = potAt(k, 'A0', WIND.pot, -8, 10, 'Anemometre (0,4–2 V)');
  p.props.style = 'rotary';
  servoAt(k, '9', 2, 10, 'Kanca');
  ledAt(k, '4', 'red', -9, -9, 'Rüzgâr çok güçlü');
  return k.c;
}

// ======================================================================================

export const PROJECTS = [
  { group: GD, name: 'Mod-3 senkron sayıcı: ÷3 frekans bölücü (74HC74 + 74HC08)', build: mod3 },
  { group: GP, name: 'PI ile bozucu bastırma: anahtarlı yükte RC tesis', build: disturbance },
  { group: GA, name: 'Tampon op-amp ile yükleme hatasını giderme', build: buffer },
  { group: GA, name: 'Tolerans taraması: seri üretimden dört bölücü', build: tolerance },
  { group: GA, name: 'Darbe dalgasında görev oranı, ortalama ve gerçek RMS', build: dutyMeter },
  { group: GA, name: 'Wien ağı: f₀’da 1/3 kazanç ve sıfır faz', build: wien },
  { group: GR, name: 'Motor karakteristiği: PWM basamaklarında enkoderle hız', build: motorCurveBot, robot: { track: 'free' } },
  { group: GDR, name: 'Tek eksen PID tezgâhı: potlarla P–D ayarı', build: pidBench },
  { group: GDR, name: 'Görev durum makinesi: kalkış, ara noktalar, iniş', build: missionFsm },
  { group: GDR, name: 'ToF ile hıza bağlı durma mesafesi uyarısı', build: brakeTof },
  { group: GDR, name: 'Lidarla güvenli bırakma yüksekliği ve kanca', build: dropHeight },
  { group: GDR, name: 'Askılı yük sarkacı: periyot ve salınım bekleme', build: pendulum },
  { group: GDR, name: 'BFS yol planlama: 8×8 LED matriste yasak bölgeler', build: bfsPlanner },
  { group: GDR, name: 'İleri bakışlı hat takibi: sapmadan dümen açısı', build: lineLookahead },
  { group: GDR, name: 'Kule çevresinde kutupsal ara noktalar ve kamera yönü', build: towerOrbit },
  { group: GDR, name: 'Rüzgârda bırakma noktası: anemometre ortalaması', build: windDrop },
];

/** lvl 1–3 projeler */
export const META = {
  'Motor karakteristiği: PWM basamaklarında enkoderle hız': {
    lvl: 3,
    lesson: 'l20-motor',
    desc: `Robot PWM’i ${MOTOR_STEPS.join(', ')} basamaklarında 1,6 s sürer, son 1 s’deki enkoder kenarlarından hızı yazar: ≈ ${MOTOR_FIT.start} PWM’in altında durgun sürtünme yüzünden tekerlek dönmez, üstünde hız artıp doyar (100’de ≈ ${MOTOR_FIT.v100}, 255’te ≈ ${MOTOR_FIT.v255} cm/s).`,
  },
  'Tek eksen PID tezgâhı: potlarla P–D ayarı': {
    lvl: 3,
    lesson: 'l21-pid',
    desc: `Yatış ekseni kodda çift integratör olarak modellenir, servo açıyı gösterir. Varsayılan potlarda Kp ≈ ${fmt(PIDB.Kp, 1)}, Kd ≈ ${fmt(PIDB.Kd, 2)}: ζ ≈ ${fmt(PIDB.zeta, 2)}, ±${PIDB.step}° basamakta aşma ≈ %${fmt(PIDB.os, 0)}. Kd’yi kısınca salınım büyür.`,
  },
  'Görev durum makinesi: kalkış, ara noktalar, iniş': {
    lvl: 2,
    lesson: 'l21-gorev',
    desc: `Kalkış (${MIS.h} m), dört ara nokta, yük bırakma ve iniş bir durum makinesiyle yürür; LED’ler durumu, servo kancayı gösterir. Rota ${fmt(MIS.dist, 0)} m, ${MIS.v} m/s ve ${MIS.vz} m/s tırmanışla görev süresi ${fmt(MIS.tTotal, 0)} s (4× hızlı oynatılır).`,
  },
  'ToF ile hıza bağlı durma mesafesi uyarısı': {
    lvl: 2,
    lesson: 'l21-engel',
    desc: `VL53L0X öndeki engele uzaklığı ölçer; durma mesafesi d = v·${fmt(BRK.tr, 1)} s + v²/(2·${BRK.a} m/s²). Potla 1 m/s’de d ≈ ${fmt(BRK.d(1), 2)} m: yeşil güvenli, sarı yavaşla, kırmızı + buzzer dur.`,
  },
  'Lidarla güvenli bırakma yüksekliği ve kanca': {
    lvl: 2,
    lesson: 'l21-platform',
    desc: `Aşağı bakan VL53L0X altındaki yüzeye uzaklığı ölçer; çarpma hızı √(2gh). Paket en çok ${fmt(DROP.vMax, 1)} m/s ile çarpabilir: h ≤ ${Math.floor(DROP.hMax * 1000)} mm olunca (3 ölçüm üst üste) servo kancayı açar.`,
  },
  'Askılı yük sarkacı: periyot ve salınım bekleme': {
    lvl: 3,
    lesson: 'l21-aski',
    desc: `İpteki paket kodda sarkaç olarak çözülür, servo salınımı gösterir. L = ${fmt(PEND.L(PEND.pot), 1)} m’de kuram T = 2π√(L/g) ≈ ${fmt(PEND.T(PEND.L(PEND.pot)), 2)} s; ${PEND.ta} s’lik ${PEND.a} m/s² hızlanma ≈ ${fmt(PEND.amp0(PEND.L(PEND.pot)), 0)}° salınım başlatır, genlik ${PEND.ready}°’nin altına inince yeşil LED yanar.`,
  },
  'BFS yol planlama: 8×8 LED matriste yasak bölgeler': {
    lvl: 3,
    lesson: 'l21-yasak',
    desc: `Arduino 8×8 ızgarada genişlik öncelikli arama yapar, onceki[] dizisiyle yolu geri izler: (0,0) → (7,7) en kısa yol ${BFS.steps} adım. MAX7219 matriste yasak hücreler sabit, yol yanıp söner.`,
  },
  'İleri bakışlı hat takibi: sapmadan dümen açısı': {
    lvl: 2,
    lesson: 'l21-hat',
    desc: `Pot hattan yan sapmayı (−2 … +2 m) verir; yön komutu ψ = atan2(−e, ${LINE.La} m) servoyla gösterilir. +1 m sapmada ψ ≈ ${fmt(LINE.psi(1), 1)}°. ${LINE.h} m’deki 60° kamera yerde ≈ ${fmt(LINE.w, 1)} m görür.`,
  },
  'Kule çevresinde kutupsal ara noktalar ve kamera yönü': {
    lvl: 2,
    lesson: 'l21-kule',
    desc: `R = ${TOWER.R} m’lik çemberde ${TOWER.n} nokta, iki katta (${TOWER.z.join(' ve ')} m): x = cx + R·cos a, y = cy + R·sin a; her noktada kamera atan2 ile kuleye döner (pan servosu), deklanşör LED’i yanar.`,
  },
  'Rüzgârda bırakma noktası: anemometre ortalaması': {
    lvl: 2,
    lesson: 'l21-ikmal',
    desc: `Analog anemometrenin (pot) ${WIND.n} ölçümü hamlelere karşı ortalanır. ${WIND.h} m’den ${WIND.vd} m/s ile inen paket ${fmt(WIND.t, 0)} s düşer; ≈ ${fmt(WIND.w(WIND.pot), 1)} m/s rüzgârda ≈ ${fmt(WIND.drift(WIND.pot), 0)} m sürüklenir: bırakma noktası rüzgâra karşı o kadar kaydırılır.`,
  },
};

/** Üniversite grubundaki föylü projeler (projects.js'te uni() ile lvl 4 olur) */
export const UNI_META = {
  'Mod-3 senkron sayıcı: ÷3 frekans bölücü (74HC74 + 74HC08)': {
    lvl: 3,
    lesson: 'l19-sayici',
    desc: `İki D flip-flop ortak saatle güncellenir: D0 = Q̅1·Q̅0, D1 = Q0. Dizi 00 → 01 → 10 → 00; ${MOD3.f} Hz saatten Q1’de ${fmt(MOD3.fout, 0)} Hz, %33 görev oranlı çıkış. Kullanılmayan 11 durumu iki saatte diziye döner.`,
    report: MOD3_REPORT,
  },
  'PI ile bozucu bastırma: anahtarlı yükte RC tesis': {
    lvl: 3,
    lesson: 'l19-pid',
    desc: `Bozucu yük tesisin kazancını ${fmt(DIST.K0, 2)}’den ${fmt(DIST.Kd, 2)}’e düşürür. PI denetçi y’yi yine ${DIST.r}’e getirir (u ≈ ${fmt(DIST.u(DIST.K0), 0)} → ${fmt(DIST.u(DIST.Kd), 0)}); yalnız P’de y ≈ ${fmt(DIST.yP(DIST.K0), 0)}’den ${fmt(DIST.yP(DIST.Kd), 0)}’e iner.`,
    report: DIST_REPORT,
  },
  'Tampon op-amp ile yükleme hatasını giderme': {
    lvl: 3,
    lesson: 'l22-yukleme',
    desc: `10 V, 100k/100k bölücüye 100 kΩ yük doğrudan bağlanınca ${fmt(BUF.Vth, 0)} V yerine ≈ ${fmt(BUF.vDirect, 2)} V ölçülür (≈ %${fmt(BUF.errDirect * 100, 0)} hata); aynı yük LM358 izleyici üzerinden ≈ ${fmt(BUF.vBuf, 2)} V görür.`,
    report: BUF_REPORT,
  },
  'Tolerans taraması: seri üretimden dört bölücü': {
    lvl: 3,
    lesson: 'l22-belirsizlik',
    desc: `Tolerans kipinde dört özdeş 10k/10k (±%5) bölücü farklı çıkar: ölçümler ${fmt(S.tol.min, 2)} … ${fmt(S.tol.max, 2)} V. En kötü durum bandı ${fmt(TOL.wcLo, 2)} … ${fmt(TOL.wcHi, 2)} V, istatistiksel σ ≈ ${fmt(TOL.sigma * 1000, 0)} mV.`,
    report: TOL_REPORT,
  },
  'Darbe dalgasında görev oranı, ortalama ve gerçek RMS': {
    lvl: 3,
    lesson: 'l22-osiloskop',
    desc: `0–5 V, ${DUTY.f} Hz, %25 darbe: osiloskopta T = 10 ms, t_on = 2,5 ms. RC ortalama alıcı V_ort ≈ ${fmt(DUTY.avg(0.25), 2)} V, RMS multimetresi ≈ ${fmt(DUTY.rms(0.25), 2)} V (V_p·√D) gösterir; biçim çarpanı ≈ ${fmt(DUTY.FF(0.25), 1)}.`,
    report: DUTY_REPORT,
  },
  'Wien ağı: f₀’da 1/3 kazanç ve sıfır faz': {
    lvl: 3,
    lesson: 'l22-ikikapili',
    desc: `10 kΩ ve 100 nF’lık seri + paralel RC kolları: f₀ = 1/(2πRC) ≈ ${fmt(WIEN.f0, 0)} Hz’de V₂/V₁ = 1/3 (−9,5 dB) ve faz 0°; f₀/4 ve 4f₀’da kazanç ≈ ${fmt(WIEN.H(WIEN.f0 / 4), 2)}.`,
    report: WIEN_REPORT,
  },
};

const EN_TEXT = {
  'Mod-3 senkron sayıcı: ÷3 frekans bölücü (74HC74 + 74HC08)': [
    'Mod-3 synchronous counter: ÷3 frequency divider (74HC74 + 74HC08)',
    `Two D flip-flops update on a common clock: D0 = Q̅1·Q̅0, D1 = Q0. Sequence 00 → 01 → 10 → 00; from a ${MOD3.f} Hz clock Q1 gives ${fe(MOD3.fout, 0)} Hz with a 33% duty cycle. The unused state 11 returns to the sequence within two clocks.`,
  ],
  'PI ile bozucu bastırma: anahtarlı yükte RC tesis': [
    'PI disturbance rejection: RC plant with a switched load',
    `The disturbance load drops the plant gain from ${fe(DIST.K0, 2)} to ${fe(DIST.Kd, 2)}. The PI controller brings y back to ${DIST.r} (u ≈ ${fe(DIST.u(DIST.K0), 0)} → ${fe(DIST.u(DIST.Kd), 0)}); with P only y falls from ≈ ${fe(DIST.yP(DIST.K0), 0)} to ${fe(DIST.yP(DIST.Kd), 0)}.`,
  ],
  'Tampon op-amp ile yükleme hatasını giderme': [
    'Removing loading error with an op-amp buffer',
    `A 100 kΩ load connected directly to a 10 V, 100k/100k divider reads ≈ ${fe(BUF.vDirect, 2)} V instead of ${fe(BUF.Vth, 0)} V (≈ ${fe(BUF.errDirect * 100, 0)}% error); the same load behind an LM358 follower sees ≈ ${fe(BUF.vBuf, 2)} V.`,
  ],
  'Tolerans taraması: seri üretimden dört bölücü': [
    'Tolerance sweep: four dividers from a production run',
    `With tolerances enabled, four identical 10k/10k (±5%) dividers come out different: readings ${fe(S.tol.min, 2)} … ${fe(S.tol.max, 2)} V. Worst-case band ${fe(TOL.wcLo, 2)} … ${fe(TOL.wcHi, 2)} V, statistical σ ≈ ${fe(TOL.sigma * 1000, 0)} mV.`,
  ],
  'Darbe dalgasında görev oranı, ortalama ve gerçek RMS': [
    'Duty cycle, average and true RMS of a pulse wave',
    `0–5 V, ${DUTY.f} Hz, 25% pulse: the scope shows T = 10 ms, t_on = 2.5 ms. The RC averager reads V_avg ≈ ${fe(DUTY.avg(0.25), 2)} V, the RMS multimeter ≈ ${fe(DUTY.rms(0.25), 2)} V (V_p·√D); form factor ≈ ${fe(DUTY.FF(0.25), 1)}.`,
  ],
  'Wien ağı: f₀’da 1/3 kazanç ve sıfır faz': [
    'Wien network: gain of 1/3 and zero phase at f₀',
    `Series and parallel RC arms of 10 kΩ and 100 nF: at f₀ = 1/(2πRC) ≈ ${fe(WIEN.f0, 0)} Hz, V₂/V₁ = 1/3 (−9.5 dB) with 0° phase; at f₀/4 and 4f₀ the gain is ≈ ${fe(WIEN.H(WIEN.f0 / 4), 2)}.`,
  ],
  'Motor karakteristiği: PWM basamaklarında enkoderle hız': [
    'Motor characteristic: encoder speed at PWM steps',
    `The robot drives at PWM ${MOTOR_STEPS.join(', ')} for 1.6 s each and prints the speed from encoder edges in the last second: below ≈ ${MOTOR_FIT.start} PWM static friction keeps the wheels still, above it speed rises and saturates (≈ ${MOTOR_FIT.v100} cm/s at 100, ≈ ${MOTOR_FIT.v255} cm/s at 255).`,
  ],
  'Tek eksen PID tezgâhı: potlarla P–D ayarı': [
    'Single-axis PID bench: P–D tuning with pots',
    `The roll axis is modelled in code as a double integrator and a servo shows the angle. With the default pots Kp ≈ ${fe(PIDB.Kp, 1)}, Kd ≈ ${fe(PIDB.Kd, 2)}: ζ ≈ ${fe(PIDB.zeta, 2)}, overshoot ≈ ${fe(PIDB.os, 0)}% on a ±${PIDB.step}° step. Turn Kd down and the oscillation grows.`,
  ],
  'Görev durum makinesi: kalkış, ara noktalar, iniş': [
    'Mission state machine: take-off, waypoints, landing',
    `Take-off (${MIS.h} m), four waypoints, payload drop and landing run as a state machine; LEDs show the state, a servo the hook. Route ${fe(MIS.dist, 0)} m; at ${MIS.v} m/s and ${MIS.vz} m/s climb the mission takes ${fe(MIS.tTotal, 0)} s (played 4× fast).`,
  ],
  'ToF ile hıza bağlı durma mesafesi uyarısı': [
    'Speed-dependent stopping distance warning with ToF',
    `A VL53L0X measures the distance to the obstacle ahead; stopping distance d = v·${fe(BRK.tr, 1)} s + v²/(2·${BRK.a} m/s²). At 1 m/s (pot) d ≈ ${fe(BRK.d(1), 2)} m: green safe, yellow slow down, red + buzzer stop.`,
  ],
  'Lidarla güvenli bırakma yüksekliği ve kanca': [
    'Safe drop height with lidar and a release hook',
    `A downward VL53L0X measures the distance to the surface below; impact speed is √(2gh). The parcel may hit at most ${fe(DROP.vMax, 1)} m/s: when h ≤ ${Math.floor(DROP.hMax * 1000)} mm (3 readings in a row) the servo opens the hook.`,
  ],
  'Askılı yük sarkacı: periyot ve salınım bekleme': [
    'Slung-load pendulum: period and waiting for the swing to settle',
    `The parcel on the rope is solved as a pendulum in code and a servo shows the swing. At L = ${fe(PEND.L(PEND.pot), 1)} m theory gives T = 2π√(L/g) ≈ ${fe(PEND.T(PEND.L(PEND.pot)), 2)} s; a ${PEND.ta} s, ${PEND.a} m/s² acceleration starts a ≈ ${fe(PEND.amp0(PEND.L(PEND.pot)), 0)}° swing, and the green LED lights once the amplitude drops below ${PEND.ready}°.`,
  ],
  'BFS yol planlama: 8×8 LED matriste yasak bölgeler': [
    'BFS path planning: no-fly zones on an 8×8 LED matrix',
    `The Arduino runs a breadth-first search on an 8×8 grid and traces the path back with prev[]: the shortest path (0,0) → (7,7) is ${BFS.steps} steps. On the MAX7219 matrix no-fly cells stay lit and the path blinks.`,
  ],
  'İleri bakışlı hat takibi: sapmadan dümen açısı': [
    'Look-ahead line following: steering angle from offset',
    `A pot gives the lateral offset from the line (−2 … +2 m); the heading command ψ = atan2(−e, ${LINE.La} m) is shown on a servo. At +1 m offset ψ ≈ ${fe(LINE.psi(1), 1)}°. A 60° camera at ${LINE.h} m sees ≈ ${fe(LINE.w, 1)} m of ground.`,
  ],
  'Kule çevresinde kutupsal ara noktalar ve kamera yönü': [
    'Polar waypoints around a tower and camera heading',
    `${TOWER.n} points on an R = ${TOWER.R} m circle at two levels (${TOWER.z.join(' and ')} m): x = cx + R·cos a, y = cy + R·sin a; at each point the camera turns to the tower with atan2 (pan servo) and the shutter LED flashes.`,
  ],
  'Rüzgârda bırakma noktası: anemometre ortalaması': [
    'Release point in wind: averaging the anemometer',
    `${WIND.n} readings of an analog anemometer (pot) are averaged against gusts. A parcel descending from ${WIND.h} m at ${WIND.vd} m/s falls for ${fe(WIND.t, 0)} s; in ≈ ${fe(WIND.w(WIND.pot), 1)} m/s wind it drifts ≈ ${fe(WIND.drift(WIND.pot), 0)} m, so the release point is shifted that far upwind.`,
  ],
};

/** Proje adları ve açıklamalarının İngilizcesi (i18n-extra.js'e bağlı) */
export const EN = {};
for (const [name, [en, enDesc]] of Object.entries(EN_TEXT)) {
  const m = META[name] ?? UNI_META[name];
  EN[name] = en;
  EN[m.desc] = enDesc;
}
