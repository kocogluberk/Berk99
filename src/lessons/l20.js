// Seviye 20 — Robotik
// Motor ve tork, enkoderle ölçülü sürüş, PID çizgi takibi, robot kol kinematiği, denge robotu, sumo stratejisi,
// çizgi labirenti (kavşakta karar verme).
// Uygulamalar Robot dünyasında (Araçlar → 🤖 Robot dünyası) yapılır; adımlar dünyanın son durumunu okur.
import { robotCircuit, ROBOT_CODE, ROBOT_PROJECTS } from '../presets-robot.js';
import { ROBOT2_CODE, ROBOT2_PROJECTS } from '../presets-robot2.js';
import { MOTORS, BODY, G, motorCurve } from '../robot/physics.js';
import { BAL } from '../robot/balance.js';
import { SUMO } from '../robot/sumo.js';
import { serialHas, noError, hasCode, sketch, sym, ARROW_DEF, plot } from './kit.js';

/** Robot dünyası açıksa son durum (ders adımları okur). */
const robotStats = () => {
  const w = globalThis.__robotWorld;
  return w ? { ...w.stats, track: w.track?.id, robot: w.robot } : null;
};
const onTrack = (id) => robotStats()?.track === id;
const project = (name) => [...ROBOT_PROJECTS, ...ROBOT2_PROJECTS].find((p) => p.name.startsWith(name)).build();
/** Hazır projeyi kur, kodunu değiştir */
function withProjectCode(name, code) {
  const c = project(name);
  const b = c.components.find((k) => k.type === 'uno' || k.type === 'nano');
  b.props.code = code;
  return c;
}

// ------------------------------------------------------------------ 20.1 motor ve tork

const DRIVE = `// Motor ve tork: iki tekerleği aynı PWM ile sür
// L298N: ENA→5, IN1→7, IN2→8, IN3→9, IN4→10, ENB→6
const int ENA = 5, IN1 = 7, IN2 = 8, IN3 = 9, IN4 = 10, ENB = 6;
int HIZ = 255;                       // PWM 0–255

void motorlar(int sol, int sag) {    // -255 .. 255 (+ ileri)
  digitalWrite(IN1, sol > 0); digitalWrite(IN2, sol < 0); analogWrite(ENA, abs(sol));
  digitalWrite(IN3, sag > 0); digitalWrite(IN4, sag < 0); analogWrite(ENB, abs(sag));
}

void setup() {
  int p[] = {ENA, IN1, IN2, IN3, IN4, ENB};
  for (int i = 0; i < 6; i++) pinMode(p[i], OUTPUT);
  Serial.begin(9600);
}

void loop() {
  motorlar(HIZ, HIZ);
}
`;
const SOFT = DRIVE.replace(
  /void loop\(\) \{[\s\S]*$/,
  `void loop() {
  // yumuşak kalkış: PWM'i 1 saniyede 0 → HIZ
  static int pwm = 0;
  if (pwm < HIZ) {
    pwm += 5;
    if (pwm > HIZ) pwm = HIZ;
    Serial.print("pwm:");
    Serial.println(pwm);
    delay(20);
  }
  motorlar(pwm, pwm);
}
`,
);

// ------------------------------------------------------------------ 20.3 PID çizgi
const PID_STUB = ROBOT_CODE.pidLine.replace('float Kp = 0.07, Ki = 0.0, Kd = 0.9;', 'float Kp = 0.0, Ki = 0.0, Kd = 0.0;   // TODO: ayarla');

// ------------------------------------------------------------------ 20.5 denge
const BAL_STUB = ROBOT_CODE.balance.replace(/float Kp = [^;]+;/, 'float Kp = 0;').replace(/float Kd = [^;]+;/, 'float Kd = 0;');

export const toRad = (d) => (d * Math.PI) / 180;
export const TT = MOTORS.ttmotor;
export const VBAT = 7.4;export const L298_RSW = 1.6; // simülatördeki L298N: anahtar başına Ω (src/parts/v9.js)
export const R_LOOP = TT.R + 2 * L298_RSW; // sargı + iki anahtar
export const KE_OUT = TT.Ke * TT.gear; // tekerlek milinde geri EMF sabiti (V·s/rad)
export const KT_OUT = TT.gear * TT.eta * TT.Ke; // tekerlek milinde tork sabiti (N·m/A)
export const WHEEL_R = BODY.wheelR * 100; // CHANGE: kenar başına cm
export const TRACK = BODY.track * 100; // cm/s, 6 V boşta
// düz zeminde sabit hızda motor başına akım: iç sürtünme + yuvarlanma direnci
export const I_CRUISE = TT.tauF / (TT.eta * TT.Ke) + (BODY.Crr * BODY.mass * G * BODY.wheelR) / 2 / KT_OUT;
 // L298N boşta akımı (modeldeki 36 mA @ 12 V)
// kalkış için gereken en küçük PWM (durgun sürtünmeyi yenmek)
export const PWM_START = (255 * TT.gear * TT.tauF * TT.staticK) / ((KT_OUT * VBAT) / R_LOOP);
/** Düz zeminde kararlı hız (cm/s): PWM açıkken akım akar, kapalıyken motor serbest döner. */
export const speedAt = (pwm, iLoad = I_CRUISE) => (pwm <= PWM_START ? 0 : Math.max(0, ((VBAT - (iLoad * R_LOOP * 255) / pwm) / KE_OUT) * WHEEL_R));
export const pwmFor = (v, iLoad = I_CRUISE) => (255 * iLoad * R_LOOP) / (VBAT - (v / WHEEL_R) * KE_OUT);

 // yerinde dönüşte bir darbenin açısı

const S6_V = 60; // cm/s
export const S6_SONAR = 70; // cm (ders kodundaki saldırı eşiği)
const S6_TSOUND = (2 * S6_SONAR) / 34300; // s
const S6_LOOP = 0.01;
const S6_ADV = S6_V * (S6_LOOP + S6_TSOUND);

// --- 20.7
export const L7_D = 9;
const L7_T = 0.26; // koddaki ileri gitme süresi (s)
const L7_V = L7_D / L7_T;

 // düşük pilde hızın oranı (örnek)

 // KP = 5, e = −22

// --- 20.12
export const P12_HALF = 15;
export const P12_TAN = Math.tan(toRad(P12_HALF));
export const P12_D = 30;
export const P12_CUT = P12_D * P12_TAN;
const P12_GAP = 60;
const P12_MEAS = P12_GAP - 2 * P12_CUT;

// --- 20.14
export const ldrOhm = (lux) => Math.max(100, Math.min(1e6, 10000 * Math.pow(lux / 10, -0.8))); // simülatördeki LDR eğrisi
export const adcOf = (lux, r = 1000) => Math.floor(((5 * r) / (ldrOhm(lux) + r) / 5) * 1023);
const I14_ADC10K = adcOf(1000, 10000);
const I14_ADC10K2 = adcOf(500, 10000);

const V15_OUT = 230;
const V15_IN = 115;
const V15_RADIUS = (TRACK / 2) * ((speedAt(V15_OUT) + speedAt(V15_IN)) / (speedAt(V15_OUT) - speedAt(V15_IN)));

export const H16_TARGET = 30;
const H16_PWMFLAT = pwmFor(H16_TARGET);

// ------------------------------------------------------------------ 20.17–20.23: görev pistleri (src/robot/tasks.js)

/** Simülasyonda ölçülmüş değerler: anlatım ve sorular buradan okur; tests/lessons-l20b.test.js yeniden ölçer. */
export const OLC = {
  // rms: üst duvar boyunca (x 0–60 cm) sağ sonarın 20 cm'den sapması (cm), KP = 5 iken KD → değer
  // dip/tepe: KD = 0 izinde uzaklığın en küçük ve en büyük olduğu anlar (s); vDalga: o bölümde ortalama hız (cm/s)
  duvar: { rms: { 0: 7.71, 90: 5.27, 200: 4.57, 300: 3.79, 450: 2.51, 600: 1.15, 850: 2.46 }, dip: 8.24, tepe: 9.24, vDalga: 38.8 },
  // cetvel pisti: durma hatası err (cm, + aştı) ve durma süresi t (s). ani: profilsiz; i45: ilk çözüm (İVME 45, KS 45, KV 2,75, KP 9); i…: ivme; k10: KS = 10
  profil: { ani: { err: 5.29, t: 4.92 }, i45: { err: 0.71, t: 5.39 }, i25: { err: -1.86, t: 6.19 }, i100: { err: 4.72, t: 5.11 }, i200: { err: 5.6, t: 5 }, k10: { err: -3.16, t: 5.39 }, k10i100: { err: 0.82, t: 5.11 }, k10i200: { err: 1.93, t: 5 }, proje: { err: 0.11, t: 5.52 } }, // proje: KS 56, KV 1,6, İVME 45
  // izgara pisti: blok: kavşakta durarak bir aralık (s), akiciBlok: durmadan; donus: 90° dönüşün eklediği süre; sure/akici: görev süresi; cevre: çevre turu (14 aralık)
  izgara: { blok: 1.12, akiciBlok: 0.9, donus: 0.63, sure: 27.12, akici: 24.92, cevre: 20.16 },
  // mikro fare: h1/h2 hücre sayısı, kesif/hizli tur süreleri (s), guvenli: bakarak ve PWM 255 ile hızlı tur; duz: bir düz hücre, donus: 90° dönüşün eklediği süre, d1: keşifteki dönüş sayısı
  fare: { h1: 22, h2: 10, kesif: 35.25, hizli: 14.58, guvenli: 13.71, duz: 1.07, donus: 0.81, d1: 14 },
  // rota pisti: bakış uzaklığı (cm) → sapmanın karekök ortalaması err, en büyüğü max (cm), varış t (s). 6 cm'de robot bir çember çizer, hedefe varamaz
  rota: { 10: { err: 1.12, max: 3.14, t: 10.6 }, 15: { err: 1.02, max: 3.04, t: 10.55 }, 22: { err: 1.34, max: 4.32, t: 10.48 }, 30: { err: 2.01, max: 5.54, t: 10.42 }, 45: { err: 5.17, max: 12.25, t: 10.05 } },
  // teslimat pisti: gecis: durum geçişleri (s) — ilk sekizi; sure: görev süresi; ihlal/carp: yaya ve ışık geçişi yokken ilk ihlal ve ilk çarpma anı; yolu: görevde gidilen yol (cm)
  durum: { gecis: [[1.12, 'ISTASYON'], [3.12, 'SUR'], [6, 'ISIK'], [10.04, 'SUR'], [13.04, 'YAYA'], [18.08, 'SUR'], [21.6, 'ISTASYON'], [23.6, 'SUR']], sure: 48.3, ihlal: 6.6, carp: 9.68, yolu: 1122 },
  // ayar pisti: her satır bir tur [KP, KD, hata, HUD tur sapması (cm)]. bos: karar yok; b18 / b200 / b120: başlangıç KP'si; takil: geri alma dalı yokken KP 200'den başlayınca
  ayar: { bos: [[18, 0, 1.502, 2.77], [18, 0, 1.442, 2.5]], b18: [[18, 0, 1.502, 2.77], [38, 0, 0.251, 0.78], [38, 200, 0.162, 0.62], [64, 200, 0.057, 0.34], [64, 460, 0.055, 0.34]], b200: [[200, 0, 0.553, 1.18], [220, 0, 0.598, 1.24], [180, 0, 0.593, 1.22], [200, 200, 0.058, 0.21], [210, 200, 0.011, 0.14]], takil: [[200, 0, 0.553, 1.18], [220, 0, 0.598, 1.24], [220, 0, 0.601, 1.19]], tur: 13.7 },
};
const virg = (v, d = 1) => v.toFixed(d).replace('.', ',').replace('-', '−'); // Türkçe ondalık virgül
/** Proje kodunda parça değiştir. Parçaların yerinde olduğunu tests/lessons-l20b.test.js denetler. */
const edit = (code, ...pairs) => pairs.reduce((s, [a, b]) => s.replace(a, () => b), code);
/** Projedeki ayar satırını dersinkiyle değiştirir: satır, başından tanınır. Dersler ayarsız koddan başlar, proje ayarlıdır. */
const line = (code, ...pairs) => pairs.reduce((s, [head, to]) => s.replace(new RegExp(`^${head}.*$`, 'm'), () => to), code);
/** Sayı sabitlerini derste kullanılan değere çeker (proje ayarı değişse de dersin ölçümleri aynı kalır). */
const pin = (code, vals) => Object.entries(vals).reduce((s, [k, v]) => s.replace(new RegExp(`\\b${k} = -?[\\d.]+`), `${k} = ${v}`), code);

// --- 20.17
export const D17 = { KP: 5, KD: 90, HIZ: 140, HEDEF: 20, ON: 26, SAG: 45, SINIR: 55, YAN: 6 }; // YAN: sağ sonarın robot merkezine uzaklığı (cm)
/** Sapma dalgasının açısal hızı (rad/s): ω² = v · (2·hız eğimi / tekerlek açıklığı) · KP */
export const D17_VC = speedAt(D17.HIZ) * ((2 * (speedAt(160) - speedAt(120))) / 40 / TRACK);
export const D17_T = 0.015 + (2 * (80 + D17.HEDEF)) / 34300; // döngü süresi (s): delay(15) + iki yankı (ön ≈ 80 cm, sağ 20 cm)
export const wn17 = (kp) => Math.sqrt(D17_VC * kp);
export const zeta17 = (kp, kd) => ((kd / 10) * D17_T * D17_VC) / (2 * wn17(kp));
/** Ada pisti: üst duvarın düz bölümünde (x 0–60 cm) sağ sonarın 20 cm'den sapması (RMS, cm); iz yoksa null. */
export function wallRms(w = globalThis.__robotWorld) {
  const p = (w?.trail || []).filter(([x, z]) => x >= 0 && x <= 60 && z < -49 && z > -90);
  return p.length < 15 ? null : Math.sqrt(p.reduce((s, [, z]) => s + (-40 - z - D17.YAN - D17.HEDEF) ** 2, 0) / p.length);
}
const ADA = pin(line(ROBOT2_CODE.ada, ['const float KP =', 'const float KP = 5, KD = 90;']), { HIZ: 140 });
const DUVAR_STUB = edit(
  ADA,
  ['KP = 5, KD = 90;', 'KP = 5, KD = 0;             // TODO: KD'],
  [`  if (on < 26) {                        // iç köşe: önü kapalı → sola dön
    motorlar(-120, 120);
    onceki = 0;
  } else if (sag > 45) {`, `  // TODO: iç köşe durumu (önü 26 cm'den yakınsa sola dön)
  if (sag > 45) {`],
);

// --- 20.18
export const D18 = { YOL: 200, VMAX: 42, IVME: 45, KS: 45, KV: 2.75, KP: 9, MU: 0.32, PAY: 2.5 }; // PAY: izin verilen durma hatası (cm)
export const brake18 = (v, a) => (v * v) / (2 * a); // fren yolu (cm)
export const time18 = (d, v, a) => d / v + v / a; // yamuk profilin süresi (s)
export const lead18 = (ks) => (ks + D18.KV * D18.VMAX - pwmFor(D18.VMAX)) / D18.KP; // robot planın kaç cm önünde gider
export const grip18 = (mu) => (mu * BODY.driveShare - BODY.Crr) * G * 100; // tekerleğin kaydırmadan verebildiği en büyük ivme (cm/s²)
const CETVEL = pin(line(
  ROBOT2_CODE.cetvel,
  ['const float IVME =', 'const float IVME = 45;                  // cm/s²'],
  ['const float KS =', 'const float KS = 45, KV = 2.75;         // PWM ≈ KS + KV·hız (ilk tahmin)'],
), { VMAX: 42, KP: 9 });
const PROFIL_STUB = edit(
  CETVEL,
  [`  if (kalan <= planHiz * planHiz / (2 * IVME)) planHiz -= IVME * dt;
  else if (planHiz < VMAX) planHiz += IVME * dt;`, `  // TODO: kalan <= v²/(2a) ise yavaşla, değilse VMAX'a dek hızlan
  if (kalan <= 0) planHiz = 0;
  else planHiz = VMAX;`],
);

// --- 20.19
export const D19 = { ARA: 40, HIZ: 130, HEDEF: [[3, 1], [1, 3], [4, 2], [0, 0]], DIZI: 9, GECIKME: 0.21 }; // ARA: kavşak aralığı (cm)
export const manh19 = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
const IZGARA_STUB = edit(
  ROBOT2_CODE.izgara,
  ['  yon = (yon + 1) % 4;', '  yon = yon + 1;                        // TODO: 4 olunca 0’a dönmeli'],
  ['  yon = (yon + 3) % 4;', '  yon = yon + 3;                        // TODO: 4 ve üstü olunca başa dönmeli'],
);
const IZGARA_AKICI = edit(
  ROBOT2_CODE.izgara,
  ['  motorlar(0, 0); delay(120);\n  if (yon == 0) y++;', '  if (yon == 0) y++;'],
  ['  int f = (h - yon + 4) % 4;', '  if (yon != h) { motorlar(0, 0); delay(120); }   // yalnız dönmeden önce dur\n  int f = (h - yon + 4) % 4;'],
);

// --- 20.22
const FARE_STUB = edit(
  ROBOT2_CODE.mikrofare,
  ['      if (duvar[x][y] & (1 << d)) continue;\n      int a', '      // TODO: bu yönde duvar varsa komşuya geçme\n      int a'],
);
const FARE_HIZLI = edit(ROBOT2_CODE.mikrofare, ['    if (ogren) duvarlariGor();', '    duvarlariGor();                     // hızlı turda da bak: haritada görülmemiş duvar kalmış olabilir'], ['tur(false, 200)', 'tur(false, 255)']);

// --- 20.21
export const D21 = { ILERI: 22, V: 130, SINIR: 90 }; // SINIR: en büyük PWM farkı
export const kappa21 = (yana, L) => (2 * yana) / (L * L); // eğrilik (1/cm)
export const fark21 = (k, v = D21.V) => (v * k * TRACK) / 2; // PWM farkı
export const rmin21 = (D21.V * TRACK) / 2 / D21.SINIR; // fark sınırında dönüş yarıçapı (cm)
const ROTA = pin(ROBOT2_CODE.rota, { ILERI: 22, v: 130 });
const ROTA_STUB = edit(
  ROTA,
  [`  float yana = -sin(th) * dx + cos(th) * dy;      // + solda
  float L2 = dx * dx + dy * dy;
  float egrilik = 2 * yana / L2;                  // 1/R`, `  // TODO: yana (soldaki uzaklık), L2 (uzaklığın karesi) ve eğrilik = 2 * yana / L2
  float egrilik = 0;`],
);

// --- 20.20
export const D20 = { HIZ: 135, BEKLE: 2000, YAKIN: 25, UZAK: 35, SONAR: 60 }; // ms, cm
const TESLIMAT = pin(ROBOT2_CODE.teslimat, { HIZ: D20.HIZ });
const YAYA_GEC = `      if (onUzak < 25) { gec(YAYA); break; }
`;
const ISIK_GEC = `      if (eski == '-' && (panel == 'K' || panel == 'S')) { gec(ISIK); break; }
`;
const ISIK_IS = `      motorlar(0, 0);
      if (panel == 'Y') gec(SUR);
`;
const YAYA_TODO = `      // TODO: önde 25 cm'den yakın biri varsa YAYA durumuna geç
`;
const ISIK_TODO = `      // TODO: panele yeni girildiyse ve renk K ya da S ise ISIK durumuna geç
`;
const DURUM_YAYA = edit(TESLIMAT, [ISIK_GEC, ISIK_TODO], [ISIK_IS, `      // TODO: dur; panel yeşil ('Y') olunca SUR durumuna dön
`]);
const DURUM_STUB = edit(DURUM_YAYA, [YAYA_GEC, YAYA_TODO]);
const DURUM_ASIM = edit(
  TESLIMAT,
  ['int teslim = 0;', 'int teslim = 0;\nbool uyardi = false;                   // bu durumda uyarı verildi mi?'],
  ['  giris = millis();\n', '  giris = millis();\n  uyardi = false;\n'],
  ['      if (onUzak > 35 && t - giris > 500) gec(SUR);', `      if (!uyardi && t - giris > 3000) {  // zaman aşımı: uyar ama ilerleme
        uyardi = true;
        Serial.println("UYARI");
        tone(BUZZER, 2000, 400);
      }
      if (onUzak > 35 && t - giris > 500) gec(SUR);`],
);

// --- 20.23
export const D23 = { KP: 18, KD: 0, dKP: 20, dKD: 200, BUYUT: 1.3, KUCULT: 0.5, KP2: 200 }; // KP2: ikinci görevin başlangıcı
/** Twiddle'ın kararları (ROBOT2_CODE.ayar ile aynı mantık): her turun hatasına göre denenen [KP, KD] sırası ve son adımlar. */
export function twiddle23(K0, dK0, hatalar) {
  const K = [...K0];
  const dK = [...dK0];
  const denenen = [];
  let [enIyi, hangi, eski, asama] = [Infinity, 1, 0, -1];
  const siradaki = () => {
    hangi = 1 - hangi;
    asama = 0;
    eski = K[hangi];
    K[hangi] = eski + dK[hangi];
  };
  for (const h of hatalar) {
    denenen.push([...K]);
    const iyi = h < enIyi;
    if (iyi) enIyi = h;
    if (asama < 0) siradaki();
    else if (iyi) {
      dK[hangi] *= D23.BUYUT;
      siradaki();
    } else if (asama === 0 && eski > 0) {
      K[hangi] = Math.max(eski - dK[hangi], 0);
      asama = 1;
    } else {
      K[hangi] = eski;
      dK[hangi] *= D23.KUCULT;
      siradaki();
    }
  }
  return { denenen, sonraki: [...K], dK, enIyi };
}
const AYAR = line(pin(ROBOT2_CODE.ayar, { HIZ: 130 }), ['float K\\[\\] =', 'float K[] = {18, 0};                    // KP, KD: bilerek kötü başlangıç'], ['float dK\\[\\] =', 'float dK[] = {20, 200};                 // ilk adımlar']);
const AYAR_GERI = `  } else if (asama == 0 && eski > 0) {  // artırmak yaramadı: azaltmayı dene
    K[hangi] = max(eski - dK[hangi], 0.0);
    asama = 1;
  } else {                              // ikisi de yaramadı: eski değere dön, adımı küçült
    K[hangi] = eski;
    dK[hangi] *= 0.5;
    siradaki();
  }
`;
const AYAR_ILERI = `  if (asama < 0) siradaki();            // ilk tur: karşılaştırılacak hata belli oldu
  else if (iyi) {                       // işe yaradı: tut, adımı büyüt
    dK[hangi] *= 1.3;
    siradaki();
`;
const AYAR_TUT = edit(AYAR, [AYAR_GERI, `  }
  // TODO: hata azalmadıysa önce azaltmayı dene, o da olmazsa eski değere dön
`]);
const AYAR_STUB = edit(AYAR_TUT, [`${AYAR_ILERI}  }
  // TODO: hata azalmadıysa önce azaltmayı dene, o da olmazsa eski değere dön
`, `  // TODO: ilk turdan sonra (asama < 0) sıradaki kazancı dene;
  // hata azaldıysa adımı 1,3 kat büyüt ve sıradakine geç
`]);
const AYAR_200 = line(AYAR, ['float K\\[\\] =', 'float K[] = {200, 0};                   // KP, KD: bu kez fazla büyük']);

export const L20 = [
  // ------------------------------------------------------------------ 20.1
  {
    id: 'l20-motor',
    level: 20,
    title: '20.1 Motor, tork ve robotun hızı',
    tagline: 'Gerilim → akım → tork → tekerlek kuvveti',
    duration: '30 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor (1:48)', '7,4 V pil'],
    goals: ['DC motorun tork–hız doğrusunu okumak', 'Dişli oranının torku ve hızı nasıl değiştirdiğini hesaplamak', 'PWM ile hızı ayarlayıp yumuşak kalkış yazmak'],
    setup: () => robotCircuit('line', DRIVE),
    setupText: 'Robot devresi hazır: L298N (ENA 5, IN1 7, IN2 8, IN3 9, IN4 10, ENB 6). Kod iki motoru **HIZ** değişkeniyle aynı PWM’de sürüyor.',
    world: { robot: 'free' },
    steps: [
      { text: '**🤖 Robot dünyasını aç**, **Serbest alan** pistini seç ve simülasyonu başlat. Robot en az **50 cm** gitsin; HUD’da hızı izle.', check: () => onTrack('free') && (robotStats()?.distance ?? 0) > 50, why: 'Tam PWM’de motorlar tork–hız doğrusunun sağ ucuna, boşta devre yakın bir noktaya oturur.' },
      { kind: 'calc', text: 'Tekerlekte tork **0,1 N·m**, tekerlek yarıçapı **3,3 cm**. Tek tekerleğin yere uyguladığı en büyük itiş kuvveti kaç N?', unit: 'N', answer: 3.03, tol: 0.04, why: 'F = τ / r = 0,1 / 0,033 ≈ 3 N. İki tekerlek ~6 N: 500 g’lık robotu ~12 m/s² ivmelendirebilir (sürtünme izin verirse).' },
      { kind: 'predict', text: 'Robotu bir **rampaya** sürersen motor akımı ne olur?', options: ['Azalır', 'Artar, robot yavaşlar', 'Değişmez', 'Sıfır olur'], answer: 1, why: 'Yerçekimi bileşeni yük torku ekler: motor tork–hız doğrusunda sola kayar → ω düşer, geri EMF azalır, I = (V − Ke·ω)/R artar.' },
      { kind: 'calc', text: 'Motor milinde 9600 dev/dk, dişli oranı **1:48**. Tekerlek kaç dev/dk döner?', unit: 'dev/dk', answer: 200, tol: 0.02, why: '9600 / 48 = 200 dev/dk. Tork da yaklaşık 48 kat (dişli verimi ~%65 ile ~31 kat) artar.' },
      { text: '**Kod görevi:** PWM’i 0’dan **HIZ**’a yaklaşık 1 saniyede çıkaran **yumuşak kalkış** yaz (döngüde adım adım artır). Seri porta `pwm:` değerini yazdır.', code: true, solution: SOFT, check: (x) => noError(x) && hasCode(x, /pwm\s*\+=|pwm\s*\+\+|pwm\s*=\s*pwm\s*\+/) && serialHas(x, 'pwm:'), why: 'Rampalı kalkış tekerlek kaymasını ve pilden çekilen ani akım darbesini önler.' },
    ],
    quiz: [
      { q: 'DC motorun torku neyle doğru orantılıdır?', options: ['Gerilimle', 'Akımla', 'Devirle', 'PWM frekansıyla'], answer: 1, explain: 'τ = Kt · I. Gerilim ve devir akımı belirler, tork akımdan doğar.' },
      { q: 'Motor boşta dönerken akım neden küçüktür?', options: ['Direnç artar', 'Geri EMF besleme gerilimine yaklaşır', 'Dişli kutusu akımı keser', 'PWM sıfırdır'], answer: 1, explain: 'I = (V − Ke·ω)/R: ω büyüdükçe pay küçülür.' },
      { q: 'Daha büyük tekerlek takarsan ne olur?', options: ['Hız ve itiş artar', 'Hız artar, itiş azalır', 'İkisi de azalır', 'Hiçbir şey'], answer: 1, explain: 'v = ω·r artar ama F = τ/r azalır.' },
    ],
    summary: ['τ = Kt·I, I = (V − Ke·ω)/R: tork–hız doğrusu.', 'Dişli: devir ÷ oran, tork × oran (verim kadar kayıpla).', 'F = τ/r; yumuşak kalkış kaymayı ve gerilim çökmesini önler.'],
    further: 'Robot dünyasında **Rampa parkuru**nu seç; rampa üstünde HUD’daki motor akımı ve hızın nasıl değiştiğini not et.',
  },

  // ------------------------------------------------------------------ 20.2 enkoder
  {
    id: 'l20-enkoder',
    level: 20,
    title: '20.2 Enkoderle ölçülü sürüş',
    tagline: 'Darbe say → yolu bil → tam 1 m git',
    duration: '35 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × tekerlek enkoderi (20 delik, LM393)'],
    goals: ['Enkoder darbesinden yol ve açı hesaplamak', 'Kesme (attachInterrupt) ile darbe saymak', 'İki tekerleği eşitleyerek düz gitmek ve yerinde 90° dönmek'],
    setup: () => project('Enkoderle'),
    setupText: 'Enkoderli robot hazır: sol enkoder D0 → pin 2, sağ enkoder D0 → pin 3 (kesme). Kod 1 m gidip yerinde 90° dönüyor.',
    world: { robot: 'free' },
    steps: [
      { kind: 'calc', text: 'Tekerlek Ø **6,6 cm**, disk **20 delik**. **1 m** için kaç darbe gerekir?', unit: 'darbe', answer: 96.5, tol: 0.02, why: '100 / (π·6,6 / 20) = 100 / 1,037 ≈ 96,5 darbe.' },
      { text: 'Robot dünyasında **Serbest alan**’da kodu çalıştır. Robot 1 m gidip dönsün; seri portta **“Tamam”** yazsın.', check: (x) => onTrack('free') && serialHas(x, 'Tamam'), why: 'Kesme sayacı hedefe varınca motorlar frenlenir; dönüş için yeni hedef aynı fonksiyonla hesaplanır.' },
      { kind: 'measure', text: 'Robotun başlangıçtan uzaklığı kaç cm? (Robot dünyası HUD’undaki **yol** ya da konum; dönüşten önceki düz kısım.)', unit: 'cm', answer: () => { const R = robotStats()?.robot; return R ? Math.hypot(R.x, R.z) : 100; }, tol: 0.08, why: 'Enkoder ölçümü ±1 darbe (~1 cm) hassastır; fren ve kayma birkaç cm ekler.' },
      { kind: 'predict', text: '`fark` düzeltmesini silersen (iki motora sabit 170 PWM) ne olur?', options: ['Robot yine dümdüz gider', 'Hafif yay çizer, hedefte yana kaymış olur', 'Robot durur', 'Darbe sayılmaz'], answer: 1, why: 'Motorlar arasındaki küçük fark açısal hata biriktirir; P düzeltmesi bu hatayı her an sıfıra çeker.' },
      { kind: 'calc', text: 'Tekerlek açıklığı **13 cm**. Yerinde **180°** dönmek için her tekerlek kaç cm yol almalı?', unit: 'cm', answer: 20.42, tol: 0.03, why: 'Yay = π · 13 · 180/360 = 20,4 cm ≈ 19,7 darbe.' },
    ],
    quiz: [
      { q: 'Kesmede değişen sayaç değişkeni nasıl tanımlanmalı?', options: ['const', 'volatile', 'static', 'String'], answer: 1, explain: 'volatile, derleyicinin değeri yazmaçta saklayıp eskisini okumasını engeller.' },
      { q: '20 delikli diskte bir darbe Ø6,6 cm tekerlekte ne kadar yol?', options: ['0,33 cm', '1,04 cm', '3,3 cm', '6,6 cm'], answer: 1, explain: 'π·6,6/20 ≈ 1,04 cm.' },
      { q: 'Robot hedefte hep birkaç cm fazla gidiyor. İlk çözüm?', options: ['Hedefe yaklaşınca yavaşla / kısa fren', 'Daha hızlı git', 'Kesmeyi kapat', 'delay ekle'], answer: 0, explain: 'Robotun ataleti motor kesildikten sonra da yol aldırır; yavaşlama ve ters kısa fren bunu azaltır.' },
    ],
    summary: ['Darbe × (π·d / delik) = yol.', 'Kesme + volatile sayaç: darbe kaçmaz.', 'İki tekerleğin farkıyla P düzeltme → düz gidiş; zıt yön → yerinde dönüş.'],
    further: 'Robotu 50 cm kenarlı bir **kare** çizdir (4 × ileri + 90° dön). Başlangıç noktasına ne kadar yakın döndüğünü ölç.',
  },

  // ------------------------------------------------------------------ 20.3 PID çizgi
  {
    id: 'l20-pid',
    level: 20,
    title: '20.3 PID ile çizgi takibi',
    tagline: 'Zikzak değil, akıcı viraj: P, I ve D',
    duration: '45 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', "5'li analog çizgi sensörü"],
    goals: ['5 sensörden çizginin konumunu (ağırlıklı ortalama) hesaplamak', 'P, I, D terimlerinin etkisini gözlemek', 'Kp ve Kd’yi deneyerek S-virajı bitirmek'],
    setup: () => withProjectCode('PID çizgi', PID_STUB),
    setupText: "5'li sensör dizisi A0–A4’e bağlı. Kod PID çatısını içeriyor ama **Kp = Ki = Kd = 0**: robot düz gider.",
    world: { robot: 'scurve' },
    steps: [
      { text: 'Robot dünyasında **S-viraj** pistini seç ve başlat. Kazançlar sıfır: robot ilk virajda çizgiyi kaçırır (en az 30 cm yol).', check: () => onTrack('scurve') && (robotStats()?.distance ?? 0) > 30, why: 'u = 0 → iki motor eşit: robot çizgiyi umursamaz.' },
      { kind: 'predict', text: 'Yalnızca **Kp = 0,2** verirsen (Kd = 0) robot nasıl gider?', options: ['Kusursuz izler', 'Çizgiyi izler ama sağa sola salınır', 'Hiç dönmez', 'Geri gider'], answer: 1, why: 'Büyük P sönümsüz bir yay gibidir: her düzeltmede hedefi aşar.' },
      { text: '**Kod görevi:** Kp ve Kd’yi ayarla; robot **S-virajın sonundaki hedefe** ulaşsın. (Başlangıç için Kp ≈ 0,07, Kd ≈ 0,9.)', code: true, solution: ROBOT_CODE.pidLine, check: (x) => onTrack('scurve') && !!robotStats()?.goal && noError(x), why: 'P virajı yakalar, D salınımı söndürür; çizgi ortada kalır, robot hız kesmeden döner.' },
      { kind: 'calc', text: 'Sensör okumaları (beyaz 100 çıkarılmış): v = **[0, 0, 400, 400, 0]**. Konum kaç? (konum = Σ vᵢ·(i−2)·1000 / Σ vᵢ)', unit: '', answer: 500, tol: 0.01, why: '(400·0 + 400·1000) / 800 = 500: çizgi ortanın yarım sensör sağında.' },
    ],
    quiz: [
      { q: 'Robot çizgiyi izliyor ama sürekli salınıyor. Ne yaparsın?', options: ['Kp’yi artır', 'Kd’yi artır', 'Ki’yi artır', 'Taban hızı artır'], answer: 1, explain: 'D terimi hatanın değişimine karşı koyar: sönüm ekler.' },
      { q: 'I terimi en çok hangi durumda işe yarar?', options: ['Kalıcı bir sapma varsa (ör. bir motor zayıf)', 'Gürültülü sensörde', 'Çizgi kaybolunca', 'Hiçbir zaman'], answer: 0, explain: 'İntegral küçük ama sürekli hatayı biriktirip giderir.' },
      { q: 'Neden analog 5’li dizi iki dijital sensörden iyidir?', options: ['Daha ucuz', 'Hatanın büyüklüğünü de verir', 'Kod gerektirmez', 'Işık istemez'], answer: 1, explain: 'Oransal kontrol için hatanın büyüklüğü gerekir.' },
    ],
    summary: ['Konum = ağırlıklı ortalama (−2000…+2000).', 'u = Kp·e + Ki·Σe + Kd·Δe; sol = taban + u, sağ = taban − u.', 'Önce P, sonra D; çizgi izleyende PD çoğu zaman yeter.'],
    further: 'Robot dünyasında **🏁 yarış** modunda S-viraj için en iyi süreni kaydet; taban hızı 150 → 200 yapıp Kd’yi yeniden ayarla.',
  },

  // ------------------------------------------------------------------ 20.4 robot kol
  {
    id: 'l20-kol',
    level: 20,
    title: '20.4 Robot kol: ileri ve ters kinematik',
    tagline: 'Açılardan konuma, konumdan açılara',
    duration: '45 dk',
    parts: ['Arduino Uno', '4 × SG90 servo (taban, omuz, dirsek, kıskaç)', '5 V 2 A besleme'],
    goals: ['İki eklemli düzlemsel kolun ucunu (ileri kinematik) hesaplamak', 'Kosinüs teoremiyle ters kinematik çözmek', 'Kodla küp alıp kutuya bırakmak'],
    setup: () => project('Robot kol: ters'),
    setupText: 'Robot kol hazır: servolar taban 3, omuz 5, dirsek 6, kıskaç 9. Kod küplerin konumlarını biliyor ve ters kinematikle taşıyor.',
    world: { robot: 'arm' },
    steps: [
      { kind: 'calc', text: 'θ₁ = 90°, θ₂ = −90° (L₁ = 10,5, L₂ = 10). Uç tabandan kaç cm **uzakta** (r)?', unit: 'cm', answer: 10, tol: 0.02, why: 'r = 10,5·cos 90° + 10·cos 0° = 0 + 10 = 10 cm; h = 7,5 + 10,5 = 18 cm.' },
      { text: 'Robot dünyasında **Robot kol** sahnesini aç ve kodu çalıştır. Kol en az **bir küpü** hedef kutuya bıraksın.', check: () => onTrack('arm') && (robotStats()?.placed ?? 0) >= 1, why: 'Kod her küp için: üstüne git → in → kıskaç kapa → kalk → kutunun üstüne git → bırak.' },
      { kind: 'predict', text: 'Hedef tabandan **30 cm** uzakta (L₁ + L₂ = 20,5). Ters kinematik ne döner?', options: ['İki çözüm', 'Tek çözüm', 'Çözüm yok (erişilemez)', 'Sonsuz çözüm'], answer: 2, why: 'd > L₁ + L₂ → cos θ₂ > 1, yani [−1, 1] aralığının dışında: kol tam uzansa da yetişemez.' },
      { text: 'Görev tamamlansın: **tüm küpler** kutularda.', check: () => onTrack('arm') && !!robotStats()?.goal, why: 'Ters kinematik + adım adım hareket + kıskaç zamanlaması: endüstriyel “al-bırak” döngüsünün özü.' },
    ],
    quiz: [
      { q: 'İleri kinematik neyi hesaplar?', options: ['Açılardan uç konumunu', 'Konumdan açıları', 'Servo akımını', 'Kol ağırlığını'], answer: 0, explain: 'İleri: eklem açıları → uç; ters: uç → eklem açıları.' },
      { q: 'cos θ₂ = 1,3 çıktı. Anlamı?', options: ['Dirsek yukarı çözüm', 'Hedef erişilemez', 'Servo ters takılı', 'Hesap doğru'], answer: 1, explain: 'Kosinüs [−1, 1] dışında olamaz: hedef kolun çalışma alanı dışında.' },
    ],
    summary: ['İleri kinematik: açılar → (r, h) → (x, z).', 'Ters kinematik: kosinüs teoremi + atan2; erişilebilirlik kontrolü.', 'Servoları küçük adımlarla sür.'],
    further: 'Joystick ile robot kol projesini aç; elle bir küp taşı ve kodun ters kinematikle ne kadar daha hızlı olduğunu karşılaştır.',
  },

  // ------------------------------------------------------------------ 20.5 denge
  {
    id: 'l20-denge',
    level: 20,
    title: '20.5 Denge robotu (ters sarkaç)',
    tagline: 'Düşmek üzereyken altına koş',
    duration: '45 dk',
    parts: ['Arduino Uno', 'MPU6050', 'L298N', '2 × TT motor', '7,4 V pil'],
    goals: ['Ters sarkacın neden kararsız olduğunu anlamak', 'Eğim açısı ve açısal hızla PD kontrol kurmak', 'Robotu 30 s ayakta tutmak'],
    setup: () => withProjectCode('Denge robotu', BAL_STUB),
    setupText: 'Denge robotu hazır: MPU6050 I2C’de, motorlar L298N’de. Kodun PID çatısı var ama **Kp = Kd = 0**: robot devrilir.',
    world: { robot: 'balance' },
    steps: [
      { text: 'Robot dünyasında **Denge** sahnesini aç ve başlat. Kazançlar sıfır: robot devrilecek.', check: () => onTrack('balance') && !!robotStats()?.fallen, why: 'u = 0: hiçbir düzeltme yok, yerçekimi torku eğimi büyütür.' },
      { kind: 'predict', text: 'Yalnızca Kp verirsen (Kd = 0) ne olur?', options: ['Kusursuz durur', 'Giderek büyüyen salınımla devrilir', 'Hiç hareket etmez', 'Geri geri gider'], answer: 1, why: 'Sönüm olmadan her düzeltme hedefi aşar; salınım büyür.' },
      { text: '**Kod görevi:** Kp ve Kd’yi ayarla; robot **30 saniye** devrilmeden dursun.', code: true, solution: ROBOT_CODE.balance, check: (x) => onTrack('balance') && (robotStats()?.upright ?? 0) >= 30 && !robotStats()?.fallen && noError(x), why: 'P devrilmeye karşı koşar, D açısal hızı söndürür: gövde dikey çevresinde küçük salınımlarla kalır.' },
      { kind: 'calc', text: 'Tamamlayıcı filtre: önceki açı **2,0°**, jiroskop **10 °/s**, dt = **0,01 s**, ivmeölçer açısı **3,0°**. Yeni açı? (0,98 / 0,02)', unit: '°', answer: 2.118, tol: 0.01, why: '0,98·(2,0 + 10·0,01) + 0,02·3,0 = 2,058 + 0,06 = 2,118°. Jiroskop kısa vadeyi, ivmeölçer uzun vadeyi taşır.' },
    ],
    quiz: [
      { q: 'Denge robotu neden kendi başına durmaz?', options: ['Ağırlık merkezi tekerlek ekseninin üstünde: kararsız', 'Motorlar zayıf', 'MPU yanlış', 'Pil ağır'], answer: 0, explain: 'Ters sarkaç: küçük eğimi yerçekimi büyütür.' },
      { q: 'Tamamlayıcı filtre neyi birleştirir?', options: ['İki motoru', 'Jiroskop (kısa vade) ve ivmeölçer (uzun vade)', 'PWM ve yön', 'P ve D'], answer: 1, explain: 'Jiroskop kısa sürede doğru ama kayar; ivmeölçer uzun vadede doğru ama gürültülü.' },
    ],
    summary: ['Ters sarkaç kararsızdır: tekerlekler altına koşmalı.', 'Açı: tamamlayıcı filtre (0,98 jiro + 0,02 ivme).', 'u = Kp·açı + Kd·ω; hızlı ve düzenli döngü şart.'],
    further: 'Robotun 1 m ileri gidip geri dönmesi için hedef açıyı küçük bir eğim (ör. 1–2°) yap: denge robotları böyle yürür.',
  },

  // ------------------------------------------------------------------ 20.6 sumo
  {
    id: 'l20-sumo',
    level: 20,
    title: '20.6 Sumo stratejisi',
    tagline: 'Ara → saldır → kenardan kaç',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × TCRT5000 (kenar)', 'HC-SR04 (rakip)'],
    goals: ['Sumo kurallarını ve fiziğini (sürtünme, kütle, itiş) bilmek', 'Durum makinesiyle strateji yazmak', 'Rakibi 2 raunt yenmek'],
    setup: () => project('Mini sumo'),
    setupText: 'Sumo robotu hazır: kenar sensörleri pin 2 ve 3, HC-SR04 TRIG 11 / ECHO 12. Kod ara–saldır–kaç durum makinesi.',
    world: { robot: 'sumo' },
    steps: [
      { kind: 'calc', text: 'Robot **0,5 kg**, lastik–ring sürtünmesi μ = **0,8**. Yere aktarabileceği en büyük itiş kuvveti kaç N? (g = 9,81)', unit: 'N', answer: 3.92, tol: 0.03, why: 'F = μ·m·g = 0,8 · 0,5 · 9,81 ≈ 3,9 N. Motorlar daha fazlasını verse tekerlek kayar.' },
      { text: 'Robot dünyasında **Sumo ringi**ni aç ve başlat. Robotun en az **bir raunt** kazansın.', check: () => onTrack('sumo') && (robotStats()?.sumo?.wins ?? 0) >= 1, why: 'Ara → rakibi sonarla bul → tam gaz it; kenara gelince geri çekil.' },
      { kind: 'predict', text: 'Kodda kenar kontrolünü **saldırı kontrolünden sonra** yaparsan ne olur?', options: ['Daha çok kazanır', 'Rakibi iterken kendisi de ringden çıkabilir', 'Fark etmez', 'Rakibi göremez'], answer: 1, why: 'Saldırı durumunda kenar görülse bile tam gaz devam eder: iki robot birlikte düşer, ilk dokunan kaybeder.' },
      { text: 'Maçı kazan: **2 raunt**.', check: () => onTrack('sumo') && (robotStats()?.sumo?.wins ?? 0) >= 2, why: 'Strateji + kenar önceliği + itiş fiziği.' },
    ],
    quiz: [
      { q: 'Sumoda kenar sensörü kontrolü neden en önce yapılır?', options: ['Daha hızlı olduğu için', 'Ringden çıkmak raundu kaybettirir; her durumdan önemli', 'Sonar yavaş olduğu için', 'Kural gereği'], answer: 1, explain: 'Güvenlik koşulu her zaman stratejinin önündedir.' },
      { q: 'İtişmede kazananı en çok ne belirler?', options: ['LED sayısı', 'Yere aktarılan sürtünme kuvveti (μ·m·g)', 'Kodun uzunluğu', 'Sonar menzili'], answer: 1, explain: 'Tekerlek kaymadıkça itiş = sürtünme sınırına kadar motor kuvveti.' },
    ],
    summary: ['F_max = μ·m·g: kütle ve lastik kazanır.', 'Ara → saldır → kaç durum makinesi.', 'Kenar kontrolü her şeyden önce.'],
    further: 'Robot dünyasında rakip seviyesini **zor** yap. Arama yönünü rakibin son görüldüğü yöne çevirmek kazanma oranını artırıyor mu?',
  },

  // ------------------------------------------------------------------ 20.7 çizgi labirenti
  {
    id: 'l20-labirent',
    level: 20,
    title: '20.7 Çizgi labirenti ve karar verme',
    tagline: 'Kavşağı tanı, kuralı uygula, çıkmazdan dön',
    duration: '45 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', "5'li analog çizgi sensörü"],
    goals: ['Sensör desenlerinden kavşak türünü (T, +, köşe, çıkmaz) tanımak', 'Sol el kuralını durum makinesi olarak kodlamak', 'Sensör–tekerlek uzaklığını hesaba katarak dönmek'],
    setup: () => withProjectCode('Çizgi labirenti', ROBOT_CODE.pidLine),
    setupText: "Çizgi labirenti robotu kurulu ama kodu yalnızca **PID çizgi izleme** yapıyor: kavşakta karar vermiyor.",
    world: { robot: 'linemaze' },
    steps: [
      { text: 'Robot dünyasında **Çizgi labirenti** pistini seç ve başlat. Robot çizgiyi izler ama ilk kavşakta karar veremez (en az 40 cm yol).', check: () => onTrack('linemaze') && (robotStats()?.distance ?? 0) > 40, why: 'PID yalnızca “çizginin neresindeyim” der; kavşakta hangi yola gideceğini söylemez.' },
      { kind: 'predict', text: 'Robot bir **T kavşağına** (sol ve sağ yol var, düz yok) geldi. Sol el kuralına göre ne yapar?', options: ['Sağa döner', 'Sola döner', 'Düz gider', 'Geri döner'], answer: 1, why: 'Öncelik sol > düz > sağ: sol yol varsa her zaman sola.' },
      { kind: 'calc', text: 'Dizi tekerleklerin **9 cm** önünde, robot **35 cm/s** gidiyor. Kavşağı görünce dönmeden önce kaç saniye ilerlemeli?', unit: 's', answer: 0.257, tol: 0.06, why: 't = d / v = 9 / 35 ≈ 0,26 s: tekerlekler kavşağın üstüne gelir, robot yerinde dönünce dizi yeni yolun üstüne düşer.' },
      { text: '**Kod görevi:** kavşakları tanı ve sol el kuralını uygula; robot labirentin **bitişine** (sağ alttaki daire) varsın.', code: true, solution: ROBOT_CODE.lineMaze, check: (x) => onTrack('linemaze') && !!robotStats()?.goal && noError(x), why: 'Kenar + orta sensörle kavşağı tanı, tekerlekler kavşağa gelene dek ilerle, sol > düz > sağ, çıkmazda dön.' },
      { kind: 'predict', text: 'Sol el kuralı hangi labirentte **çıkışı bulamayabilir**?', options: ['Çok uzun koridorlu', 'Hedef, döngü içindeki bir “ada”da ise', 'Sağa dönüşü çok olan', 'Çizgisi kalın olan'], answer: 1, why: 'Döngüsü olan labirentte duvarı izleyen robot adanın çevresini dolaşır, ortadaki hedefe hiç ulaşamaz. O zaman haritalama (ör. Trémaux, flood fill) gerekir.' },
    ],
    quiz: [
      { q: 'Kavşak tespitinde neden yalnızca S1’in siyah görmesi yetmez?', options: ['S1 bozuk olabilir', 'Çizgi izlerken salınımda S1 tek başına siyah görebilir', 'S1 analog değildir', 'Kural öyle'], answer: 1, explain: 'Orta sensörün de siyah olması, gerçekten yan yol olduğunu doğrular.' },
      { q: 'Dönüş ne zaman bitirilmeli?', options: ['Sabit 500 ms sonra', 'Ortadaki sensör yeni çizgiyi bulunca', 'Enkoder 20 darbe sayınca', 'Hiç'], answer: 1, explain: 'Sabit süre pil gerilimine ve zemine bağlıdır; sensör geri bildirimi her koşulda doğru açıda durdurur.' },
      { q: 'İlk turda kaydedilen dönüş dizisi “R B L” (sağ, geri, sol) bir çıkmaza girip dönmeyi gösterir. Kısa yolda bu üçlü neye indirgenir?', options: ['L', 'S', 'B (geri)', 'R’den sonra L'], answer: 2, explain: 'Sağ + 180° + sol = 180°: kısa yolda bu kavşakta geri dönülür, yani o dal hiç ziyaret edilmez. (Klasik kısa yol kuralları: LBR→B, LBS→R, SBL→R, SBS→B, RBL→B, LBL→S.)' },
    ],
    summary: ['Kavşak = orta + kenar sensörü siyah; çıkmaz = hepsi beyaz.', 'Önce sensör–tekerlek uzaklığı kadar ilerle, sonra dön.', 'Sol el kuralı: sol > düz > sağ, çıkmazda geri; döngüsüz labirentte çıkışı garanti eder.'],
    further: 'İlk geçişte her kavşaktaki kararı bir diziye kaydet (L, S, R, B) ve kısa yol kurallarıyla sadeleştir; ikinci turda robot çıkmazlara hiç girmeden bitişe gitsin.',
  },
  {
    id: 'l20-engel',
    level: 20,
    title: '20.8 Çizgide engel: dolaş ve geri dön',
    tagline: 'İki sensörü birleştir: çizgiyi izle, engeli sonarla gör, rotayı geçici olarak değiştir',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × TCRT5000', 'HC-SR04'],
    goals: ['Bir davranıştan (çizgi izleme) diğerine (dolaşma) geçen durum makinesi kurmak', 'Sonarı ana döngüyü yavaşlatmadan, belli aralıklarla ölçmek', 'Zamanlı manevrayı sensör geri bildirimiyle bitirmek'],
    setup: () => withProjectCode('Çizgide engel', ROBOT_CODE.line),
    setupText: 'Robotta iki çizgi sensörü ve önde bir HC-SR04 var, ama kod yalnızca **çizgiyi izliyor**: sonarı hiç okumuyor.',
    world: { robot: 'lineblock' },
    steps: [
      { text: 'Robot dünyasında **Çizgide engel** pistini seç ve başlat: robot çizgiyi izler ve kutuya **çarpar**.', check: () => onTrack('lineblock') && (robotStats()?.collisions ?? 0) > 0, why: 'Çizgi sensörleri yalnızca yere bakar; öndeki kutuyu ancak sonar görebilir.' },
      { kind: 'calc', text: 'Robot **45 cm/s** hızla gidiyor, sonar **40 ms**’de bir ölçülüyor. İki ölçüm arasında robot en çok kaç cm ilerler?', unit: 'cm', answer: 1.8, tol: 0.1, why: '45 cm/s × 0,04 s = 1,8 cm: 18 cm’lik eşiğin yanında önemsiz.' },
      { kind: 'predict', text: 'Dolaşmanın son adımını “sağa 260 ms dön” diye **sabit süreyle** yazarsan pil yarıya indiğinde ne olur?', options: ['Hiçbir şey değişmez', 'Robot daha az döner, çizgiye çapraz kalır ve izlemeyi kaybedebilir', 'Robot daha fazla döner', 'Sonar bozulur'], answer: 1, why: 'Düşük gerilimde motor daha yavaş döner: aynı süre daha küçük açı demektir. Sensörle bitirmek bunu düzeltir.' },
      { text: '**Kod görevi:** sonarı ölç, engeli görünce etrafından dolaş, çizgiye dön; robot **çarpmadan bir tur** atsın.', code: true, solution: ROBOT_CODE.lineBlock, check: (x) => onTrack('lineblock') && (robotStats()?.laps ?? 0) >= 1 && robotStats()?.collisions === 0 && noError(x), why: 'Durum makinesi: İZLE → (engel) → DOLAŞ → (çizgi bulundu) → HİZALAN → İZLE.' },
    ],
    quiz: [
      { q: 'Sonarı neden her döngüde değil, 40 ms’de bir ölçeriz?', options: ['Sonar bozulur', 'pulseIn() programı bekletir; çizgi izleme yavaşlar', 'Daha doğru ölçer', 'Kütüphane öyle ister'], answer: 1, explain: 'Yankı beklenirken çizgi sensörleri okunmaz; seyrek ölçüm iki işi dengeler.' },
      { q: 'Dolaşma sırasında robotun kutudan ne kadar uzaklaşması gerekir?', options: ['Kutunun yarısı kadar', 'Kutunun yarı genişliği + robotun yarı genişliği + pay', 'Hiç', 'Pistin yarısı'], answer: 1, explain: 'Robotun gövdesi de bir genişliğe sahiptir; yalnızca merkezini düşünürsen köşeye sürtersin.' },
      { q: 'Bu yapıya robotikte ne ad verilir?', options: ['PID', 'Katmanlı (öncelikli) davranışlar', 'Ters kinematik', 'Kalman filtresi'], answer: 1, explain: 'Brooks’un subsumption mimarisi: üst katman (engelden kaçma) gerektiğinde alttakini (çizgi izleme) bastırır.' },
    ],
    summary: ['Öncelikli davranış: engel varsa dolaş, yoksa çizgiyi izle.', 'Sonarı millis() ile aralıklı ölç; pulseIn() bekletir.', 'Zamanlı manevra kabaca yeter; bitişi sensörle yap.'],
    further: 'Dolaşmayı süre yerine sonarla yap: kutunun yanından geçerken sonarı servoyla yana çevir ve kutu “bitene” kadar ilerle; farklı boyutlu kutularda da çalışsın.',
  },
  {
    id: 'l20-koridor',
    level: 20,
    title: '20.9 Koridorun ortası: iki sensörle PD',
    tagline: 'Hatayı iki ölçümün farkından kur, D terimiyle salınımı söndür',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '3 × HC-SR04'],
    goals: ['Hatayı iki sensörün farkı olarak tanımlamak (referans gerektirmez)', 'P teriminin salınıma, D teriminin sönüme etkisini görmek', 'Türevin birimini (cm/ms) ve kazancın büyüklüğünü ilişkilendirmek', 'Düzeltmeyi sınırlamak (doyma) ve viraja göre hızı ayarlamak'],
    setup: () => withProjectCode('Koridor ortası', ROBOT_CODE.corridor.replace('KP = 2.5, KD = 150.0', 'KP = 5.0, KD = 0.0')),
    setupText: 'Robotta ön, sağ ve sol HC-SR04 var; kod PD denetimini kuruyor ama kazançlar kötü: **KP = 5, KD = 0**.',
    world: { robot: 'corridor' },
    steps: [
      { text: 'Robot dünyasında **Virajlı koridor** pistini seç ve başlat: robot salınır ve duvara **çarpar**.', check: () => onTrack('corridor') && (robotStats()?.collisions ?? 0) > 0, why: 'Yalnızca büyük P: her düzeltme fazla gelir, salınım büyür ve virajda duvar yaklaşır.' },
      { kind: 'calc', text: 'Koridor **50 cm** geniş; yan sonarlar robot merkezinin **6 cm** sağında ve solunda. Robot tam ortadayken sağ sonar kaç cm ölçer?', unit: 'cm', answer: 19, tol: 0.5, why: 'Merkezden duvara 25 cm, sensör 6 cm dışarıda: 25 − 6 = 19 cm. Sol sonar da 19 cm ölçer, hata 0.' },
      { kind: 'calc', text: 'Sağ sonar **14 cm**, sol **24 cm** ölçüyor; KP = 2,5, türev 0, hız 200. `motorlar(hiz + u, hiz − u)` sol motora kaç PWM verir?', unit: 'PWM', answer: 175, tol: 0.5, why: 'e = 14 − 24 = −10, u = 2,5·(−10) = −25; sol = 200 − 25 = 175, sağ = 225: robot sola (ortaya) döner.' },
      { kind: 'predict', text: 'Robot sağ duvardan ortaya doğru **hızla** geliyor (e her ölçümde büyüyor). D terimi ne yapar?', options: ['Hiçbir şey; yalnızca hataya bakar', 'Ortaya varmadan karşı yönde düzeltme başlatır, robotun ortayı aşmasını azaltır', 'Robotu hızlandırır', 'Sonarları daha sık ölçer'], answer: 1, why: 'de/dt > 0 iken KD·de/dt, P’nin tersine işaret taşır: robot ortaya yaklaşırken dönüşünü erkenden toplar.' },
      { text: '**Kod görevi:** kazançları ayarla (gerekirse hızı ve sınırı da): robot koridorun sonuna **çarpmadan** ulaşsın, ortalama sapma **7 cm’den az** olsun.', code: true, solution: ROBOT_CODE.corridor, check: (x) => { const s = robotStats(); return onTrack('corridor') && !!s?.goal && s.collisions === 0 && s.centerErr < 7 && noError(x); }, why: 'KP ~2,5 ile hata hızla düzelir, KD ~150 salınımı söndürür; ±80 sınırı robotu hep ileri götürür.' },
    ],
    quiz: [
      { q: 'Hatayı “sağ − sol” diye tanımlamanın avantajı nedir?', options: ['Daha az sensör gerekir', 'Koridor genişliğini bilmek gerekmez; hedef her zaman 0’dır', 'Sonarlar daha doğru ölçer', 'D terimine gerek kalmaz'], answer: 1, explain: 'Fark tabanlı hata, ortak değişimleri (genişlik, sensör kayması) kendiliğinden yok eder.' },
      { q: 'Yalnızca P ile robot neden salınır?', options: ['Sensör gürültüsü yüzünden', 'Ortaya vardığında hâlâ açılıdır; düzeltme ancak hata işaret değiştirince başlar', 'Motorlar eşit değildir', 'Pil zayıftır'], answer: 1, explain: 'P yalnızca konuma bakar; yönelimi (hızı) bilmez. D hızı ekler.' },
      { q: 'Türevi ms yerine saniye başına hesaplarsan KD ne olmalı?', options: ['Aynı', '1000 kat büyük', '1000 kat küçük', 'Sıfır'], answer: 2, explain: 'de/dt saniye başına 1000 kat büyük çıkar; aynı düzeltme için KD 1000 kat küçülmeli.' },
    ],
    summary: ['Hata = iki ölçümün farkı: referans gerekmez.', 'P çeker, D frenler; yalnızca P salındırır.', 'Kazancın değeri türevin birimine bağlıdır; düzeltmeyi sınırla.'],
    further: 'HUD’daki “ortadan sapma”yı KD = 0, 75, 150, 300 için karşılaştır; ardından virajda ön sonar yakınken hızı kademeli düşür (ör. hiz = 120 + 2·on) ve süreyi kısaltmayı dene.',
  },
  {
    id: 'l20-konvoy',
    level: 20,
    title: '20.10 Konvoy: PID ile takip mesafesi',
    tagline: 'Hızı aralığa göre ayarla; I kalıcı hatayı, D frenlemeyi yakalar',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × TCRT5000', 'HC-SR04'],
    goals: ['Takip mesafesi denetimini bir PID döngüsü olarak kurmak', 'Yalnız P’nin neden kalıcı hata bıraktığını görmek', 'I teriminin gereken gazı biriktirmesini ve sarmayı (windup) sınırlamak', 'D teriminin yaklaşma hızına tepki vererek çarpmayı önlemesini görmek'],
    setup: () => withProjectCode('Konvoy', ROBOT_CODE.convoy.replace('KP = 5.0, KI = 3.0, KD = 2.0', 'KP = 5.0, KI = 0.0, KD = 0.0')),
    setupText: 'Robot çizgiyi izliyor; öndeki HC-SR04 lider robota aralığı ölçüyor. Kod yalnız P kullanıyor: **KI = 0, KD = 0**.',
    world: { robot: 'convoy' },
    steps: [
      { text: 'Robot dünyasında **Konvoy (lider robot)** pistini seç ve başlat: robot sabit hızda geride kalır, lider durunca **çarpar**.', check: () => onTrack('convoy') && ((robotStats()?.collisions ?? 0) > 0 || (robotStats()?.follow?.rms ?? 0) > 10), why: 'Yalnız P kalıcı hata bırakır; frenlemede yaklaşma hızını görmediği için geç kalır.' },
      { kind: 'calc', text: 'KP = 5, KI = 0, KD = 0. Sonar **42 cm** ölçüyor (hedef 30). Hız döngüsü motorlara kaç PWM verir?', unit: 'PWM', answer: 60, tol: 0.5, why: 'e = 42 − 30 = 12, hız = 5·12 = 60.' },
      { kind: 'calc', text: 'Lider sabit hızla giderken robotun ona yetişmesi için **120 PWM** gerekiyor. Yalnız P (KP = 5) ile robot liderin kaç cm gerisinde dengeye gelir? (aralığı yaz)', unit: 'cm', answer: 54, tol: 0.5, why: 'PWM = KP·e → e = 120 / 5 = 24 cm; aralık = 30 + 24 = 54 cm. Kalıcı hata I terimiyle sıfırlanır.' },
      { kind: 'predict', text: 'Lider aniden fren yaptı; aralık 40 cm ama her ölçümde 3 cm kapanıyor. Hangi terim robotu **hemen** yavaşlatır?', options: ['P: hata hâlâ pozitif, hızlanmaya devam eder', 'I: biriken değer azalır', 'D: aralığın hızla kapandığını görür ve hızı düşürür', 'Hiçbiri; ancak 30 cm’de yavaşlar'], answer: 2, why: 'de/dt < 0 iken KD·de/dt hızı düşürür; P ve I bu anda hâlâ hızlanma yönündedir.' },
      { text: '**Kod görevi:** I ve D terimlerini ekle (ör. KI = 3, KD = 2): robot lideri **40 s** boyunca **çarpmadan** izlesin, aralık hatası (karesel ortalama) **10 cm’den az** olsun.', code: true, solution: ROBOT_CODE.convoy, check: (x) => { const s = robotStats(); return onTrack('convoy') && s?.time >= 40 && s.collisions === 0 && s.follow?.rms < 10 && noError(x); }, why: 'I gereken gazı biriktirir (kalıcı hata yok), D frenlemeyi erkenden yakalar; integral sınırı durmada sarmayı önler.' },
    ],
    quiz: [
      { q: 'Yalnız P ile robot neden sabit hızda hedefin gerisinde kalır?', options: ['Sonar yavaş ölçtüğü için', 'Hareket için sıfırdan büyük PWM gerekir; P’de bu ancak e ≠ 0 iken çıkar', 'Lider daha güçlü motorlu olduğu için', 'D terimi olmadığı için'], answer: 1, explain: 'P çıktısı hatayla orantılıdır; sıfır hata sıfır gaz demektir. I bu gazı tutar.' },
      { q: 'İntegral sarması (windup) konvoyda ne zaman sorun olur?', options: ['Lider hızlanırken', 'Lider durduğunda biriken integral robotu ileri itmeye devam ettiğinde', 'Çizgi kıvrılırken', 'Hiçbir zaman'], answer: 1, explain: 'Integrali sınırlamak ve çok yakınken sıfırlamak bunu önler.' },
      { q: 'D terimi takipte neyi ölçer?', options: ['Robotun mutlak hızını', 'Aralığın değişim hızını, yani yaklaşma hızını', 'Pil gerilimini', 'Çizgiden sapmayı'], answer: 1, explain: 'de/dt = lider hızı − robot hızı; frende erken tepki verir.' },
    ],
    summary: ['Takip = aralık hatasına göre hız ayarlayan bir PID döngüsü.', 'P kalıcı hata bırakır; I gereken gazı biriktirir, sınırlanmalı.', 'D yaklaşma hızına tepki verir: frende çarpmayı önler.'],
    further: 'Hedefi zaman aralığıyla tanımla (hedef = 15 + 0,5·hız) ve HUD’daki hatayı karşılaştır; ardından KD’yi 0, 1, 2, 4 yapıp “en yakın aralık” değerinin nasıl değiştiğine bak.',
  },
  {
    id: 'l20-odometri',
    level: 20,
    title: '20.11 Odometri: enkoderle konum hesabı',
    tagline: 'Tekerleklerin aldığı yoldan x, y ve yönü bul; noktadan noktaya git',
    duration: '45 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × tekerlek enkoderi (LM393 + 20 delikli disk)'],
    goals: ['Enkoder darbesini yola çevirmek ve çözünürlüğü (cm/darbe) hesaplamak', 'İki tekerleğin yol farkından yön değişimini bulmak', 'Konumu (x, y, θ) küçük adımlarla güncellemek (ölü hesap)', 'Hataların neden zamanla büyüdüğünü anlamak'],
    setup: () => withProjectCode('Odometri', ROBOT_CODE.odometry.replaceAll('CHANGE', 'RISING')),
    setupText: 'Robotta yalnız iki tekerlek enkoderi var. Kod konumu hesaplayıp A, B, C noktalarına ve eve gidiyor; ama kesmeler **RISING** ile kurulmuş, adım ise **40 kenara** göre.',
    world: { robot: 'odometry' },
    steps: [
      { text: 'Robot dünyasında **Odometri: üç nokta ve eve dönüş** pistini seç ve başlat: robot noktaları **ıskalar**.', check: () => onTrack('odometry') && (robotStats()?.time ?? 0) > 8 && (robotStats()?.checkpoints ?? 0) < 3, why: 'RISING turda 20 darbe sayar ama kod her darbeyi 0,52 cm sanıyor: gerçekte 1,04 cm. Robot hesapladığının iki katı yol gider.' },
      { kind: 'calc', text: 'Disk **20 delikli**, tekerlek çevresi **20,73 cm**, kesme **CHANGE**. Bir sayım kaç cm yol demektir?', unit: 'cm', answer: 0.52, tol: 0.01, why: 'CHANGE her deliğin iki kenarını sayar: turda 40. 20,73 / 40 ≈ 0,518 cm.' },
      { kind: 'calc', text: 'Kısa bir anda sol tekerlek **13 cm**, sağ tekerlek **0 cm** gitti; tekerlekler arası **13 cm**. Robot kaç derece döndü?', unit: '°', answer: 57.3, tol: 0.5, why: 'Δθ = (13 − 0) / 13 = 1 rad ≈ 57,3° (sağa). Gövde merkezi de (13 + 0) / 2 = 6,5 cm ilerledi.' },
      { kind: 'predict', text: 'Yön tahmininde **3°** hata var. Robot bu yönle **1 m** düz giderse ne olur?', options: ['Hiçbir şey; açı hatası yolu etkilemez', 'Hedefin ~5 cm yanına varır; hata yolla birlikte büyür', 'Hedefe tam varır ama geç', 'Robot durur'], answer: 1, why: 'Yanal kayma ≈ yol × sin(hata) = 100 × 0,052 ≈ 5 cm. Bu yüzden odometride yön hatası en tehlikeli hatadır.' },
      { text: '**Kod görevi:** sayımı ve adımı tutarlı hâle getir (en iyisi CHANGE ile 40 kenar): robot **A, B, C** noktalarından geçip başlangıca **6 cm’den yakın** dursun.', code: true, solution: ROBOT_CODE.odometry, check: (x) => { const s = robotStats(); return onTrack('odometry') && s?.checkpoints >= 3 && !!s.goal && s.homeErr < 6 && noError(x); }, why: 'CHANGE turda 40 kenar sayar ve ADIM = ÇEVRE / 40 ile tutarlıdır; çözünürlük iki katına çıktığı için dönüş hataları da yarıya iner.' },
    ],
    quiz: [
      { q: 'Kesmeyi RISING yerine CHANGE ile kurmak neyi değiştirir?', options: ['Hiçbir şeyi', 'Her deliğin iki kenarı sayılır: çözünürlük iki katına çıkar', 'Yönü de ölçer', 'Kesme daha az çalışır'], answer: 1, explain: 'Turda 40 sayım: 0,52 cm/sayım. Ama adım hesabı da 40’a göre olmalı.' },
      { q: 'Δθ = (dL − dR) / B formülünde B nedir?', options: ['Tekerlek çapı', 'Tekerlekler arası mesafe', 'Disk delik sayısı', 'Robot kütlesi'], answer: 1, explain: 'Aynı yol farkı, tekerlekler birbirine yakınsa daha büyük dönüş yaratır.' },
      { q: 'Odometri hatası neden zamanla büyür?', options: ['Pil azaldığı için', 'Her adımın küçük hatası (özellikle yön) bir sonrakine eklenir; dış referans olmadan düzeltilmez', 'Arduino yavaşladığı için', 'Büyümez'], answer: 1, explain: 'Ölü hesap integral alır: hatalar da birikir. Jiroskop, çizgi ya da kamera ile düzeltmek gerekir.' },
    ],
    summary: ['Adım = çevre / kenar sayısı; sayma biçimiyle tutarlı olmalı.', 'd = (dL + dR)/2, Δθ = (dL − dR)/B, x += d·cos θ, y += d·sin θ.', 'Yön hatası yolla büyür: odometriyi dış referansla düzelt.'],
    further: 'ACIKLIK’ı 12 ve 14 cm yap: robot hangi noktayı ıskalıyor, neden? Sonra A → B → C → ev rotasını iki kez tekrar ettir ve HUD’daki “başlangıca” değerinin nasıl büyüdüğüne bak.',
  },
  {
    id: 'l20-park',
    level: 20,
    title: '20.12 Paralel park: sonar konisi ve boşluk ölçümü',
    tagline: 'Yan sonarla boşluğu ölç, enkoderle uzunluğunu bul, yerinde dönerek park et',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × HC-SR04 (ön + sağ yan)', '2 × tekerlek enkoderi'],
    goals: ['Yan mesafe sensörüyle boşluğun başını ve sonunu yakalamak', 'Boşluk uzunluğunu enkoder konumu farkıyla ölçmek', 'Sonar konisinin ölçümü nasıl kısalttığını hesaba katmak', 'Diferansiyel sürüşün yerinde dönme avantajını kullanmak'],
    setup: () => withProjectCode('Paralel park', ROBOT_CODE.parking.replace('const float GEREKEN = 25;', 'const float GEREKEN = 38;')),
    setupText: 'Robot sağ sonarla boşlukları ölçüyor ve **38 cm**’den uzun bir boşluk arıyor — gerçek ölçüye göre doğru, ama sonarın gördüğüne göre değil.',
    world: { robot: 'parking' },
    steps: [
      { text: 'Robot dünyasında **Paralel park** pistini seç ve başlat: robot iki boşluğu da **dar** bulur ve pistin sonundaki duvara gider.', check: () => onTrack('parking') && (robotStats()?.time ?? 0) > 8 && !robotStats()?.parkIn, why: 'Seri monitörde “Bosluk: 14,5 cm” ve “33,7 cm” yazar: 50 cm’lik boşluk bile 38’den kısa ölçülür.' },
      { kind: 'calc', text: 'Sonar konisi ±15°. Kaldırım **30 cm** uzaktayken bir aracın köşesi boşluğun bir ucunda kaç cm erken algılanır?', unit: 'cm', answer: 8, tol: 0.5, why: '30 · tan 15° = 30 · 0,268 ≈ 8 cm. İki uçta toplam ~16 cm.' },
      { kind: 'predict', text: 'Robot boşluğun ölçülen **ortasına** park ederse ne olur?', options: ['Bir uca kayar, çünkü koni ölçümü bozar', 'Doğru yere gelir: iki uç eşit kısaldığı için orta değişmez', 'Kaldırıma çarpar', 'Hiç duramaz'], answer: 1, why: 'Koni başı geç, sonu erken yakalar; ikisi aynı kadar: orta noktaya etkisi yok.' },
      { text: '**Kod görevi:** eşiği sonarın gördüğüne göre ayarla: robot dar boşluğu geçsin, 50 cm’lik boşluğa **çarpmadan** girip kaldırıma **paralel** (12°’den az) dursun.', code: true, solution: ROBOT_CODE.parking, check: (x) => { const s = robotStats(); return onTrack('parking') && !!s?.parkIn && s.collisions === 0 && s.parkAng < 12 && s.parkStill > 0.5 && noError(x); }, why: 'Ölçülen 14,5 cm < GEREKEN ≤ 33,7 cm olmalı; 25 cm dar boşluğu eler, uygun olanı seçer.' },
    ],
    quiz: [
      { q: 'HC-SR04 boşluğu neden gerçeğinden kısa ölçer?', options: ['Ses yavaş olduğu için', 'Geniş konisi araç köşelerini erken/geç görür', 'Arduino yavaş olduğu için', 'Kısa ölçmez'], answer: 1, explain: 'Koni içindeki en yakın cisim ölçülür; köşeler boşluğu iki uçtan kısaltır.' },
      { q: 'Boşluk uzunluğu hangi iki ölçümden hesaplanır?', options: ['İki sonar okumasının farkı', 'Boşluğun başlangıç ve bitişindeki odometri konumlarının farkı', 'Geçen süre × PWM', 'Pil gerilimi'], answer: 1, explain: 'bitis − bas: enkoderle bulunan x farkı.' },
      { q: 'Diferansiyel sürüşlü robot park ederken arabadan farklı olarak ne yapabilir?', options: ['Yan gidebilir', 'Yerinde dönebilir', 'Uçabilir', 'Hiçbir şey'], answer: 1, explain: 'Tekerlekleri ters yönde döndürünce merkez sabit kalır, robot yerinde döner.' },
    ],
    summary: ['Yan sensör eşiği boşluğun başını ve sonunu verir; uzunluk = odometri farkı.', 'Sonar konisi boşluğu iki uçtan ~d·tan 15° kısaltır; eşiği ölçülene göre koy.', 'Ölçülen ortası gerçek ortadır; diferansiyel sürüş yerinde dönerek park eder.'],
    further: 'Üçüncü aracı kaldırıp boşluğu açık bırak: robot ne yapar? Sonra ESIK’i 25 ve 35 yap; ölçülen boşluklar nasıl değişir? Seri monitörden izle.',
  },
  {
    id: 'l20-jiro',
    level: 20,
    title: '20.13 Jiroskop: kaygan zeminde yön tutma',
    tagline: 'Enkoder tekerleği ölçer, jiroskop gövdeyi: dönüşü gövdeden ölç',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', 'MPU6050 (I2C: A4/A5)', '2 × tekerlek enkoderi'],
    goals: ['Jiroskobun açısal hız (°/s) ölçtüğünü ve açının integralle bulunduğunu anlamak', 'Tekerlek kaymasının enkoder yön tahminini neden bozduğunu görmek', 'Dönüşü ve düz gidişi jiroskopla düzeltmek', 'Jiroskop kaymasının (drift) kaynağını bilmek'],
    setup: () => withProjectCode('Jiroskopla kare', ROBOT_CODE.gyro.replace('const bool JIRO = true;', 'const bool JIRO = false;')),
    setupText: 'Robotta MPU6050 takılı ama kod yönü **yalnız enkoderle** ölçüyor (`JIRO = false`). Zemin kaygan (μ 0,3).',
    world: { robot: 'gyrosquare' },
    steps: [
      { text: 'Robot dünyasında **Kaygan zeminde kare** pistini seç ve başlat: robot köşeleri **ıskalar**, kare açılır.', check: () => onTrack('gyrosquare') && (robotStats()?.time ?? 0) > 10 && (robotStats()?.checkpoints ?? 0) < 3, why: 'Her yerinde dönüşte tekerlek kayar; enkoder 90° der ama gövde ~100° döner. Seri monitörde jiroskobun gördüğü gerçek yönü oku.' },
      { kind: 'calc', text: 'Jiroskop 0,5 s boyunca **180 °/s** okuyor. Robot kaç derece döndü?', unit: '°', answer: 90, tol: 0.5, why: 'Açı = ω·t = 180 × 0,5 = 90°. Kütüphane bunu küçük Δt adımlarıyla toplar.' },
      { kind: 'predict', text: 'Jiroskobun sıfırı **0,5 °/s** kaymış (calcOffsets yapılmamış). Robot 1 dakika dururken açı ne olur?', options: ['0° kalır', '~30° kayar', '~0,5° kayar', '90° olur'], answer: 1, why: '0,5 °/s × 60 s = 30°. Bu yüzden başlarken robot dururken ofset ölçülür.' },
      { text: '**Kod görevi:** yönü jiroskopla tut: robot **A, B, C** köşelerinden geçip başlangıca **5 cm’den yakın** dursun.', code: true, solution: ROBOT_CODE.gyro, check: (x) => { const s = robotStats(); return onTrack('gyrosquare') && s?.checkpoints >= 3 && !!s.goal && s.homeErr < 5 && s.collisions === 0 && noError(x); }, why: 'Dönüş hedef açıya göre jiroskopla bitirilir, düz gidişte açı hatası P ile düzeltilir: kayma dönüşü bozamaz.' },
    ],
    quiz: [
      { q: 'Kaygan zeminde enkoder yön tahmini neden yanılır?', options: ['Enkoder bozulur', 'Tekerlek kayar: dönen tekerlek gövdenin dönüşünü göstermez', 'Pil azalır', 'Yanılmaz'], answer: 1, explain: 'Enkoder tekerleği sayar, gövdeyi değil.' },
      { q: 'mpu.getAngleZ() nasıl bulunur?', options: ['Manyetik alandan', 'Jiroskop hızının zamanla integralinden (update() her çağrıldığında)', 'İvmeölçerden', 'Enkoderden'], answer: 1, explain: 'açı += ω·Δt; update() sık çağrılmalı.' },
      { q: 'Jiroskobun uzun süredeki zayıflığı nedir?', options: ['Kayma (drift): sıfır hatası birikir', 'Gürültüsüz olması', 'Yol ölçememesi değil', 'Hiçbiri'], answer: 0, explain: 'Küçük ofset hataları integralde birikir; dış referansla düzeltilir.' },
    ],
    summary: ['Enkoder tekerleği, jiroskop gövdeyi ölçer.', 'Açı = ∫ω dt: update() döngüde sık çağrılmalı; dururken ofset ölç.', 'Yolu enkoderden, yönü jiroskoptan al.'],
    further: 'JIRO = false ile robotu normal zeminli Odometri pistinde dene: enkoderli dönüş orada neden daha iyi? Sonra kayganlığı (μ) düşürüp jiroskoplu sürümün ne zaman zorlandığına bak.',
  },
  {
    id: 'l20-isik',
    level: 20,
    title: '20.14 Işığa giden robot: Braitenberg aracı',
    tagline: 'İki göz, iki teker: kabloları çaprazlamak davranışı değiştirir',
    duration: '30 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × LDR + 2 × 1 kΩ (A0/A1)'],
    goals: ['LDR’yi gerilim bölücüyle analog girişe bağlamak', 'Işık şiddetinin uzaklık ve açıyla nasıl değiştiğini görmek', 'Sensör farkını motor farkına çevirerek bir kaynağa yönelmek', 'Düz ve çapraz bağlantının (kaçan / saldıran araç) farkını anlamak'],
    setup: () => withProjectCode('Işığa giden robot', ROBOT_CODE.light.replace('motorlar(BAZ + d, BAZ - d);                // çapraz: sağ parlak → sol hızlı → sağa dön', 'motorlar(BAZ - d, BAZ + d);                // düz: sağ parlak → sağ hızlı → sola dön')),
    setupText: 'Robotun iki LDR gözü var ama kod **düz** bağlı: sağ göz parlaksa sağ teker hızlanıyor.',
    world: { robot: 'light' },
    steps: [
      { text: 'Robot dünyasında **Işığa git** pistini seç ve başlat: robot lambadan **kaçar**, hiçbir lambaya varamaz.', check: () => onTrack('light') && (robotStats()?.time ?? 0) > 10 && (robotStats()?.checkpoints ?? 0) === 0, why: 'Düz bağlantıda parlak taraftaki teker hızlanır ve robot ışıktan uzağa döner. HUD’daki 💡 satırında iki gözün lüksünü izle.' },
      { kind: 'calc', text: 'LDR 300 lx’te **650 Ω**. 1 kΩ’luk bölücüde analog girişteki gerilim kaç volt?', unit: 'V', answer: 3.03, tol: 0.05, why: 'V = 5 · 1000 / (650 + 1000) ≈ 3,03 V → analogRead ≈ 620.' },
      { kind: 'predict', text: 'Robot lambaya olan uzaklığını **yarıya** indirirse LDR’nin gördüğü ışık ne olur?', options: ['Yarıya iner', 'Aynı kalır', '2 katına çıkar', '~4 katına çıkar'], answer: 3, why: 'Aydınlık 1/d² ile değişir: uzaklık yarıya inince ışık 4 kat artar.' },
      { text: '**Kod görevi:** bağlantıyı çaprazla: robot **A, B, C** lambalarına sırayla ulaşsın, kutuya çarpmasın.', code: true, solution: ROBOT_CODE.light, check: (x) => { const s = robotStats(); return onTrack('light') && s?.checkpoints >= 3 && s.collisions === 0 && noError(x); }, why: 'Sağ göz parlaksa sol teker hızlanır ve robot ışığa döner; lamba arkadayken yerinde dönüp arar.' },
    ],
    quiz: [
      { q: 'LDR’yi analog girişe neden bir dirençle (bölücü) bağlarız?', options: ['Arduino gerilim ölçer; bölücü direnç değişimini gerilime çevirir', 'LDR’yi korumak için', 'Gerek yok', 'PWM için'], answer: 0, explain: 'V = 5 · R / (R_LDR + R).' },
      { q: 'Çapraz bağlı Braitenberg aracı ne yapar?', options: ['Işıktan kaçar', 'Işığa yönelir', 'Durur', 'Geri gider'], answer: 1, explain: 'Parlak taraftaki göz karşı tekeri hızlandırır: robot ışığa döner.' },
      { q: 'Lamba 3 kat uzaklaşırsa ışık ne olur?', options: ['1/3', '1/9', 'Aynı', '3 kat'], answer: 1, explain: 'Ters kare yasası: 1/3² = 1/9.' },
    ],
    summary: ['LDR + sabit direnç = ışığa bağlı gerilim.', 'İki göz farkı yönü, toplamı yakınlığı söyler.', 'Düz bağlantı kaçar, çapraz bağlantı yönelir.'],
    further: 'K kazancını 0,2 ve 1,5 yap: robot nasıl salınıyor? Sonra iki aracı karıştır: ışığa git ama çok yaklaşınca yavaşla (toplam büyüdükçe BAZ’ı düşür) — Braitenberg’in “sevgi” aracı.',
  },
  {
    id: 'l20-supurge',
    level: 20,
    title: '20.15 Robot süpürge: alan kapsama',
    tagline: 'Harita yoksa da oda süpürülür: çarp, dön, spiral at',
    duration: '35 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × mikro anahtar (tampon, pin 2/3)'],
    goals: ['Tampon anahtarını INPUT_PULLUP ile okumak', 'Alan kapsama (coverage) oranını anlamak', 'Dönüş açısının kapsamayı nasıl değiştirdiğini görmek', 'Köşe tuzağından ve tekrar süpürmeden kaçınmak'],
    setup: () => withProjectCode('Robot süpürge', ROBOT_CODE.vacuum.replace('const int DONUS = 250;', 'const int DONUS = 700;').replace('const int RASTGELE = 150;', 'const int RASTGELE = 0;')),
    setupText: 'Robotun kodu her çarpmada yaklaşık **180°** dönüyor (`DONUS = 700`, `RASTGELE = 0`).',
    world: { robot: 'vacuum' },
    steps: [
      { text: 'Robot dünyasında **Robot süpürge: oda** pistini seç ve başlat: robot aynı şeritte gidip gelir, 60 s’de odanın **%40’ından azını** süpürür.', check: () => onTrack('vacuum') && (robotStats()?.time ?? 0) > 60 && (robotStats()?.cleaned ?? 1) < 0.4, why: '180° dönen robot geldiği yoldan geri gider. Üstten görünümde süpürülen (toz kalkmış) şeride bak.' },
      { kind: 'calc', text: 'Robot 18 cm genişliğinde ve 30 cm/s hızla gidiyor. Hiç üst üste binmeden 60 s’de en çok kaç m² süpürebilir?', unit: 'm²', answer: 3.24, tol: 0.05, why: 'Alan = genişlik × yol = 0,18 m × (0,30 × 60) m = 3,24 m².' },
      { kind: 'predict', text: 'Oda 6 m² ve robot rastgele dolaşırken toplam 6 m² iz bırakıyor. Kapsama yaklaşık ne olur?', options: ['%100', '~%63', '~%30', '~%95'], answer: 1, why: 'Rastgele dolaşmada aynı yerden yine geçilir: kapsama ≈ 1 − e^(−iz/alan) = 1 − e^(−1) ≈ %63.' },
      { text: '**Kod görevi:** dönüş açısını değiştir, rastgelelik ve spiral ekle: robot **90 saniyede** odanın en az **%55’ini** süpürsün.', code: true, solution: ROBOT_CODE.vacuum, check: (x) => { const s = robotStats(); return onTrack('vacuum') && (s?.cleaned ?? 0) >= 0.55 && s.time <= 90 && noError(x); }, why: '180°’den farklı ve biraz rastgele açılar robotu odaya dağıtır; spiral açık alanı düzenli süpürür.' },
    ],
    quiz: [
      { q: 'Her çarpmada 180° dönen süpürgenin kapsaması neden düşük?', options: ['Yavaş gittiği için', 'Aynı şeritte gidip gelir', 'Tampon çalışmaz', 'Pil biter'], answer: 1, explain: 'Geldiği yoldan döner; yeni alana gitmez.' },
      { q: 'Tampon anahtarı INPUT_PULLUP ile bağlıysa basılıyken pin ne okur?', options: ['HIGH', 'LOW', '512', 'Değişken'], answer: 1, explain: 'Anahtar pini GND’ye bağlar.' },
      { q: 'Spiralde robot neden içten dışa halkalar çizer?', options: ['İki teker aynı hızda', 'İç teker zamanla hızlanır, dönüş yarıçapı büyür', 'Tekerler ters döner', 'Rastgele'], answer: 1, explain: 'Hız farkı azaldıkça yarıçap büyür.' },
    ],
    summary: ['Kapsama = süpürülen / süpürülebilir alan.', '180° dönüş aynı şeridi süpürür; farklı ve biraz rastgele açılar odayı dolaşır.', 'Spiral açık alanı, art arda çarpmada uzun dönüş köşeleri çözer.'],
    further: 'RASTGELE ve DONUS değerleriyle oyna, kapsamayı karşılaştır. Önüne bir HC-SR04 ekle: duvara yaklaşınca yavaşla, çarpmadan dön. Sonra duvar takibi (kenar süpürme) modu ekle: süpürgeler duvar diplerini böyle temizler.',
  },
  {
    id: 'l20-hiz',
    level: 20,
    title: '20.16 Hız denetimi: tepede sabit hız (enkoder + PI)',
    tagline: 'Aynı PWM her yerde aynı hızı vermez: hızı ölç, farkı kapat',
    duration: '35 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × tekerlek enkoderi (pin 2/3, CHANGE)'],
    goals: ['Enkoder kenarlarından hız (cm/s) hesaplamak', 'Açık ve kapalı çevrim denetimin farkını görmek', 'PI’de P ve I terimlerinin işini ayırmak', 'Ölçüm kabalığını süzgeçle yumuşatmak ve integral sarmasını sınırlamak'],
    setup: () => withProjectCode('Tepede sabit hız', ROBOT_CODE.hillspeed.replace('const float KP = 6.0, KI = 15.0;', 'const float KP = 0, KI = 0;')),
    setupText: 'Robot **açık çevrim** sürülüyor: kazançlar sıfır (`KP = 0, KI = 0`), yalnız taban PWM 95.',
    world: { robot: 'hillspeed' },
    steps: [
      { text: 'Robot dünyasında **Tepede sabit hız** pistini seç ve başlat: düzde ~24 cm/s giden robot yokuşta **durur**.', check: () => onTrack('hillspeed') && (robotStats()?.time ?? 0) > 8 && !robotStats()?.goal, why: 'Sabit PWM yokuşta yerçekimini yenemez. Seri çizicide iki tekerin hızına bak: rampaya gelince sıfıra iner.' },
      { kind: 'calc', text: '100 ms’de **6 kenar** sayıldı. Kenar başına 0,52 cm ise hız kaç cm/s?', unit: 'cm/s', answer: 31.2, tol: 0.05, why: 'v = 6 × 0,52 cm / 0,1 s = 31,2 cm/s.' },
      { kind: 'predict', text: 'KP büyük, KI = 0 ise robot yokuşta ne yapar?', options: ['Tam 30 cm/s gider', 'Hedefin altında kalıcı bir hızla gider (kalıcı hata)', 'Durur', 'Geri gider'], answer: 1, why: 'P terimi ancak hata varken ek PWM verir: yokuşta gereken ek PWM için hep bir hata kalmalıdır. I terimi bu kalıcı hatayı sıfırlar.' },
      { text: '**Kod görevi:** hız denetimini aç: robot rampayı çıkıp insin, hızın 30 cm/s’ten sapmasının karekök ortalaması **6,5 cm/s’ten küçük** olsun ve hedefe varsın.', code: true, solution: ROBOT_CODE.hillspeed, check: (x) => { const s = robotStats(); return onTrack('hillspeed') && !!s?.goal && s.collisions === 0 && (s.speedRms ?? 99) < 6.5 && noError(x); }, why: 'Her teker kendi hızını ölçer; P anında tepki verir, I yokuşta gereken ek PWM’i bulur, süzgeç ve integral sınırı salınımı küçültür.' },
    ],
    quiz: [
      { q: 'Açık çevrim denetim neyi göremez?', options: ['Kodu', 'Yük, eğim ve pil değişimini', 'PWM’i', 'Hiçbir şeyi göremez değil'], answer: 1, explain: 'Ölçüm yoksa düzeltme de yoktur.' },
      { q: 'PI’de I teriminin işi nedir?', options: ['Gürültüyü azaltmak', 'Kalıcı hatayı (yokuşta gereken ek PWM’i) zamanla bulmak', 'Hızı ölçmek', 'Freni bırakmak'], answer: 1, explain: 'Hata sürdükçe integral büyür ve çıkışı artırır.' },
      { q: 'Enkoder hızını neden süzgeçten geçiririz?', options: ['Daha hızlı olsun', 'Kısa pencerede kenar sayımı kaba: ölçüm zıplar', 'Pil için', 'Gerek yok'], answer: 1, explain: '100 ms’de ~6 kenar → ±1 kenar ≈ ±5 cm/s.' },
    ],
    summary: ['Hız = kenar × adım / süre.', 'Açık çevrim yokuşta durur; kapalı çevrim farkı kapatır.', 'P anında, I kalıcı hatada; süzgeç ve integral sınırı salınımı azaltır.'],
    further: 'KI’yi 0 yap: yokuşta hız ne kadar düşük kalıyor? Sonra denetimi 50 ms’de bir çalıştır ve süzgeci kaldır: neden titriyor? İleri: kenarlar arası süreyi micros() ile ölçerek (periyot) çok daha ince hız ölçümü yap.',
  },

  // ------------------------------------------------------------------ 20.17 duvar izleme
  {
    id: 'l20-duvar',
    level: 20,
    title: '20.17 Duvar izleme: PD ve üç durum',
    tagline: 'Bir yan sensör, iki köşe türü ve sönümün hesabı',
    duration: '45 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × HC-SR04 (ön ve sağ)'],
    goals: ['Duvara uzaklık hatasını PD ile motor farkına çevirmek', 'İç köşe, dış köşe ve düz duvarı üç ayrı durum olarak ele almak', 'Salınımın periyodunu ve sönümünü kazançlardan hesaplamak', 'KD’yi hesapla seçip sonucu ölçmek'],
    setup: () => withProjectCode('Duvar izleyen', DUVAR_STUB),
    setupText: 'Robotta öne bakan (TRIG 11, ECHO 12) ve sağa bakan (TRIG 3, ECHO 4) iki HC-SR04 var. Kodda iki eksik var: **KD = 0** ve **iç köşe durumu yok**. Ön sonar okunuyor ama kullanılmıyor.',
    world: { robot: 'ada' },
    steps: [
      { text: 'Robot dünyasında **Duvar izleme: L biçimli ada** pistini seç ve başlat. Robot ilk köşede duvara **çarpar** ve turu tamamlayamaz.', check: () => onTrack('ada') && (robotStats()?.collisions ?? 0) > 0 && (robotStats()?.time ?? 0) > 8 && !robotStats()?.goal, why: 'Sağ sonar yalnız yandaki duvarı görür. Önü kapanınca bunu fark eden bir kural yok; robot gaza basmaya devam eder.' },
      { kind: 'calc', text: 'Sağ sonar robot merkezinin **6 cm** sağında, gövdenin yarıçapı **9 cm**. Sonar **20 cm** okurken gövdenin kenarı ile duvar arasında kaç cm vardır?', unit: 'cm', answer: 17, tol: 0.03, why: 'Merkez duvardan 20 + 6 = 26 cm uzaktadır. Gövde bunun 9 cm’sini kaplar: 26 − 9 = 17 cm.' },
      { kind: 'predict', text: 'Dış köşede duvar biter ve sağ sonar 100 cm okur. `sag > 45` durumu **olmasaydı** PD satırı ne yapardı?', options: ['Sola dönerdi', '`duz` üst sınırda (+55) kalır, robot sağa kıvrılırdı', 'Robotu durdururdu', 'Dümdüz giderdi'], answer: 1, why: 'hata = 100 − 20 = 80, KP · hata = 400. `constrain` bunu 55’e kırpar: motorlar(195, 85). Robot yine sağa döner ama kavisi sen değil, sınır belirler. Ayrı durum yazınca kavisi (165, 72) kendin seçersin.' },
      { text: '**Kod görevi:** iç köşe durumunu yaz ve KD’yi **90** yap. Robot adanın çevresini **çarpmadan** dönüp başladığı yere gelsin.', hint: 'Zincirin başına ekle: `if (on < 26) { motorlar(-120, 120); onceki = 0; } else if (sag > 45) { …`', code: true, solution: ADA, check: (x) => onTrack('ada') && !!robotStats()?.goal && robotStats()?.collisions === 0 && noError(x), why: 'Önce önü denetle: çarpma en acil durumdur. `onceki = 0` köşeden önceki bayat hatayı siler.' },
      { kind: 'calc', text: 'KP = 5, KD = 90. Bu turda hata **+3 cm**, önceki turda **+4 cm** idi. `duz = KP · hata + KD · türev / 10` kaç PWM olur?', unit: 'PWM', answer: 6, tol: 0.02, why: 'türev = 3 − 4 = −1: robot duvara yaklaşıyor. duz = 5 · 3 + 90 · (−1) / 10 = 15 − 9 = 6. D terimi yaklaşma hızını görüp dönüşü erkenden gevşetir.' },
      { text: '**Kod görevi:** KD = 90 ile robot 20 cm’nin çevresinde yalpalar. KD’yi büyüt: robot üst duvarın düz bölümünde 20 cm’den ortalama (RMS) **3 cm’den az** sapsın, yine çarpmasın.', hint: 'Anlatımdaki Örnek 3’ün sonucunu dene. Seri çizicide dalganın yüksekliğine bak.', code: true, solution: pin(ADA, { KD: 600 }), check: (x) => onTrack('ada') && !!robotStats()?.goal && robotStats()?.collisions === 0 && (wallRms() ?? 99) < 3 && noError(x), why: `KD = 90’da sönüm oranı yaklaşık 0,07’dir: dalga sönmeden köşeye varılır. KD = 600’de oran 0,47’ye çıkar. Ölçülen sapma ${virg(OLC.duvar.rms[90])} cm’den ${virg(OLC.duvar.rms[600])} cm’ye iner.` },
    ],
    quiz: [
      { q: 'Üç durumun denetlenme sırası neden önce “önü kapalı mı?” ile başlar?', options: ['Ön sonar daha hızlıdır', 'Çarpma tehlikesi en acil durumdur; öteki kurallar onu geciktirmemeli', 'Sıra önemli değildir', 'Alfabetik sıradır'], answer: 1, explain: '`if / else if` zincirinde yalnız ilk doğru dal çalışır. En acil koşul en üste yazılır.' },
      { q: 'KP’yi dört katına çıkarırsan salınımın periyodu nasıl değişir?', options: ['Dört katına çıkar', 'Yarıya iner', 'Değişmez', 'İki katına çıkar'], answer: 1, explain: 'ω, KP’nin kareköküyle büyür: ω iki katına çıkar, periyot 2π/ω yarıya iner.' },
      { q: 'KD’yi çok büyütünce (850) robot yeniden yalpalamaya başladı. En olası neden?', options: ['Pil bitti', 'Sonar tam sayı cm okur; 1 cm’lik basamak 85 PWM’lik darbeye dönüşür', 'KP küçüldü', 'Motorlar ters bağlı'], answer: 1, explain: 'Türev, ölçümün basamaklarını büyütür. Her basamak çıkışı ±55 sınırına çarptırır.' },
    ],
    summary: ['hata = sağ uzaklık − 20; duz = KP · hata + KD · türev / 10, çıkış ±55 ile sınırlı.', 'Üç durum: önü kapalı → sola dön, duvar bitti → sağa kavis, ikisi de değil → PD.', 'Tek başına P salınır: ω = √(v · c · KP). Sönümü D verir: ζ = KD’ · v · c / (2ω).', 'KD’nin üst sınırını ölçümün kabalığı koyar.'],
    further: 'Soldaki duvarı izleyen sürümü yaz: sonarı sola tak, işaretleri çevir ve adayı ters yönde dolaş. Sonra KD’yi büyütmek yerine sonar ölçümünü süzgeçten geçir (v = 0,7·eski + 0,3·yeni) ve sapmayı karşılaştır.',
  },

  // ------------------------------------------------------------------ 20.18 yamuk hız profili
  {
    id: 'l20-profil',
    level: 20,
    title: '20.18 Yamuk hız profili: 200 cm’de tam dur',
    tagline: 'Yavaşça hızlan, sabit git, v = √(2ax) ile yavaşla',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × tekerlek enkoderi (pin 2/3, CHANGE)'],
    goals: ['Fren yolunu hız ve ivmeden hesaplamak', 'Planlanan hızı her döngüde ivmeyle güncellemek', 'Tekerleğin kaydırmadan verebildiği ivmeyi sürtünmeden bulmak', 'Planın önünde gitme hatasını ileri beslemeyle düzeltmek'],
    setup: () => withProjectCode('Yamuk hız profili', PROFIL_STUB),
    setupText: 'Enkoderli robot 200 cm gidip duracak. Zemin cilalı (μ = 0,32). Kodda **profil eksik**: planlanan hız bir anda 42 cm/s oluyor, yol bitince bir anda sıfırlanıyor.',
    world: { robot: 'cetvel' },
    steps: [
      { text: 'Robot dünyasında **Cetvel: 200 cm’de dur** pistini seç ve başlat. Robot çizgiyi **2,5 cm’den fazla** aşarak durur.', check: () => { const s = robotStats(); return onTrack('cetvel') && s.distance > 100 && s.still > 0.6 && Math.abs(s.stopErr ?? 0) > D18.PAY; }, why: 'Plan “dur” dediği anda robot hâlâ 42 cm/s gidiyor. Kütlesi olan bir şey bir anda duramaz.' },
      { kind: 'calc', text: 'Robot **42 cm/s** gidiyor ve **45 cm/s²** ile yavaşlıyor. Durana dek kaç cm yol alır?', unit: 'cm', answer: 19.6, tol: 0.02, why: 'x = v² / (2a) = 42² / (2 · 45) = 1764 / 90 = 19,6 cm. Frene 200 cm’de değil, 180,4 cm’de basmalısın.' },
      { kind: 'predict', text: 'Aynı ivmeyle yavaşlarken hız **iki katına** çıkarsa fren yolu ne olur?', options: ['Aynı kalır', 'İki katına çıkar', 'Dört katına çıkar', 'Yarıya iner'], answer: 2, why: 'Fren yolu hızın karesiyle büyür: (2v)² / (2a) = 4 · v² / (2a). Arabalarda hız sınırının nedeni de budur.' },
      { text: '**Kod görevi:** profili yaz. Kalan yol, şimdiki hızdan durmak için gereken yola inince `planHiz`’ı ivmeyle azalt; değilse VMAX’a dek ivmeyle artır. Robot **7 s içinde**, en çok **2,5 cm** hatayla dursun.', hint: 'İki satır yeter: `if (kalan <= planHiz * planHiz / (2 * IVME)) planHiz -= IVME * dt;` ve `else if (planHiz < VMAX) planHiz += IVME * dt;`', code: true, solution: CETVEL, check: (x) => { const s = robotStats(); return onTrack('cetvel') && s.distance > 100 && s.still > 0.6 && Math.abs(s.stopErr ?? 99) <= D18.PAY && s.time - s.still <= 7 && noError(x); }, why: `Hız artık basamak değil, eğimli bir doğrudur. Ölçülen durma hatası ${virg(OLC.profil.ani.err)} cm’den ${virg(OLC.profil.i45.err)} cm’ye iner.` },
      { kind: 'calc', text: 'Bu profille 200 cm kaç saniye sürer? (VMAX = 42 cm/s, ivme 45 cm/s²; T = D/v + v/a)', unit: 's', answer: 5.7, tol: 0.02, why: 'T = 200/42 + 42/45 = 4,76 + 0,93 ≈ 5,7 s. İkinci terim hızlanıp yavaşlamanın bedelidir.' },
      { kind: 'calc', text: '42 cm/s için motorların gerçekte istediği PWM **≈ 125**. Kod ileri besleme olarak 45 + 2,75 · 42 = **160,5** veriyor; fazlayı KP = 9 konum hatasıyla geri alıyor. Robot planın kaç cm **önünde** gider?', unit: 'cm', answer: 3.97, tol: 0.06, why: 'Denge: 160,5 − 9 · fark = 125 → fark ≈ 35,5 / 9 ≈ 3,9 cm. Yavaş frenlerken bu fark erir. Sert frende erimeye vakit kalmaz ve robot çizgiyi aşar.' },
      { text: '**Kod görevi:** robotu hızlandır: **5,2 s’den kısa** sürede, yine en çok 2,5 cm hatayla dursun. İvmeyi 100 yap ve KS’yi öyle seç ki 42 cm/s’te ileri besleme 125 PWM versin.', hint: 'KS = 125 − 2,75 · 42. Yalnız ivmeyi büyütürsen robot 5 cm aşar.', code: true, solution: pin(CETVEL, { IVME: 100, KS: 10 }), check: (x) => { const s = robotStats(); return onTrack('cetvel') && s.distance > 100 && s.still > 0.6 && Math.abs(s.stopErr ?? 99) <= D18.PAY && s.time - s.still < 5.2 && noError(x); }, why: `İvme 100 ve KS = 45 ile hata ${virg(OLC.profil.i100.err)} cm, KS = 10 ile ${virg(OLC.profil.k10i100.err)} cm ölçüldü. Fark plandan değil, planın önünde gitmekten geliyordu.` },
    ],
    quiz: [
      { q: '`kalan <= planHiz * planHiz / (2 * IVME)` koşulu neyi denetler?', options: ['Robotun hedefi geçip geçmediğini', 'Kalan yolun, şimdiki hızdan durmaya yetecek en kısa yola inip inmediğini', 'Tekerleğin kayıp kaymadığını', 'Pilin bitip bitmediğini'], answer: 1, explain: 'Sağ taraf fren yoludur. Kalan yol ona eşitlenince frene başlamanın son anıdır.' },
      { q: 'Cilalı zeminde ivmeyi çok büyütürsen enkoder neden yanılır?', options: ['Enkoder ısınır', 'Tekerlek döner ama gövde aynı yolu almaz; enkoder tekerleği sayar', 'Delik sayısı değişir', 'Kesmeler durur'], answer: 1, explain: 'Sürtünme gövdeye en çok μ · N kuvvet verir. Fazlası tekerleği kaydırır.' },
      { q: 'D = 200 cm yerine D = 20 cm gidilecek. VMAX = 42, a = 45. Profil nasıl görünür?', options: ['Yine yamuk', 'Üçgen: robot 42 cm/s’e ulaşmadan yavaşlamaya başlar', 'Düz çizgi', 'Robot hiç kalkmaz'], answer: 1, explain: 'Hızlanma ve fren 19,6’şar cm ister, toplam 39 cm. Yol bundan kısaysa sabit hız bölümü yoktur.' },
    ],
    summary: ['Fren yolu x = v²/(2a); hız iki katına çıkarsa dört katına çıkar.', 'Yamuk profil: hızlan, sabit git, kalan yol fren yoluna inince yavaşla. T = D/v + v/a.', 'Zeminin verdiği en büyük ivme sürtünmeyle sınırlıdır; fazlası tekerleği kaydırır.', 'İleri besleme yanlışsa robot planın önünde ya da arkasında gider; P terimi farkı ancak hata pahasına kapatır.'],
    further: 'Aynı profili yerinde dönüşe uygula: 90°’yi açısal hız profiliyle dön. Sonra IVME’yi 25 yap: robot neden çizgiden önce duruyor?',
  },

  // ------------------------------------------------------------------ 20.19 ızgara
  {
    id: 'l20-izgara',
    level: 20,
    title: '20.19 Izgarada konum ve yön',
    tagline: 'Kavşak say, yönü 0–3 arasında tut, koordinata git',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '5’li çizgi dizisi (TCRT5000)'],
    goals: ['Konumu kavşak sayarak (x, y) olarak tutmak', 'Yönü 0–3 arası bir sayı yapıp dönüşü % 4 ile hesaplamak', 'En kısa yolun kaç kavşak sürdüğünü ve süresini bulmak', 'Durmadan geçilen kavşağın kazancını ölçmek'],
    setup: () => withProjectCode('Izgarada koordinata', IZGARA_STUB),
    setupText: 'Zeminde 5 × 4 kavşaklı, 40 cm aralıklı bir ızgara var. Robot (0,0)’dan başlayıp (3,1), (1,3), (4,2) ve yine (0,0)’a gidecek. Kodda **yön hesabı bozuk**: `yon` 3’ü geçince başa dönmüyor.',
    world: { robot: 'izgara' },
    steps: [
      { text: 'Robot dünyasında **Izgara: koordinata git** pistini seç ve başlat. Seri monitörü izle: robot kuzeye çıkarken koordinat **(−1,0)**’a kadar yanlış sayılıyor.', check: (x) => onTrack('izgara') && serialHas(x, '(-1,0)') && !robotStats()?.goal, why: 'Sola dönüşte yon = 1 + 3 = 4 oldu. Kod 0, 1, 2 için denetler, geri kalan her değeri batı sayar: robot yukarı giderken x azaltılır.' },
      { kind: 'calc', text: 'Yönler: 0 kuzey, 1 doğu, 2 güney, 3 batı. Robot **batıya** bakıyor ve **sağa** dönüyor. (yon + 1) % 4 kaçtır?', unit: '', answer: 0, tol: 0.001, why: '(3 + 1) % 4 = 0: kuzey. % işlemi bölmeden kalanı verir; 4 bütün tur demektir, kalan 0’dır.' },
      { kind: 'predict', text: 'Arduino’da `(0 - 3) % 4` kaç eder?', options: ['1', '−3', '3', '0'], answer: 1, why: 'C dilinde kalan, bölünenin işaretini taşır: −3. Bu yüzden kod farka önce 4 ekler: (0 − 3 + 4) % 4 = 1, yani bir kez sağa dön.' },
      { text: '**Kod görevi:** `saga()` ve `sola()` içindeki yön satırlarını düzelt. Robot üç koordinata sırayla uğrayıp (0,0)’a **çarpmadan** dönsün.', hint: 'Sağa dönmek bir adım ileri, sola dönmek üç adım ileri: `(yon + 1) % 4` ve `(yon + 3) % 4`.', code: true, solution: ROBOT2_CODE.izgara, check: (x) => onTrack('izgara') && !!robotStats()?.goal && robotStats()?.collisions === 0 && noError(x), why: 'Yön artık hep 0–3 arasındadır; her kavşakta doğru koordinat değişir.' },
      { kind: 'calc', text: 'Robot (3,1)’den (1,3)’e gidiyor. Çapraz gidemez. En az kaç **kavşak aralığı** yol alır?', unit: 'aralık', answer: 4, tol: 0.001, why: '|1 − 3| + |3 − 1| = 2 + 2 = 4 aralık, 4 · 40 = 160 cm. Buna Manhattan uzaklığı denir. Kuş uçuşu 113 cm olurdu.' },
      { text: `**Kod görevi:** proje kodu her kavşakta durur ve görev ${virg(OLC.izgara.sure)} saniye sürer. Durmayı yalnız **dönüşten önceye** taşı; robot görevi **26 saniyeden kısa** sürede, yine çarpmadan bitirsin.`, hint: '`birKavsak()` içindeki `motorlar(0, 0); delay(120);` satırını sil. `yoneDon()`’un başına ekle: `if (yon != h) { motorlar(0, 0); delay(120); }`', code: true, solution: IZGARA_AKICI, check: (x) => onTrack('izgara') && !!robotStats()?.goal && (robotStats()?.goalTime ?? 99) < 26 && robotStats()?.collisions === 0 && noError(x), why: `Bir aralık ${virg(OLC.izgara.blok, 2)} saniyeden ${virg(OLC.izgara.akiciBlok, 2)} saniyeye iner. Toplam süre ${virg(OLC.izgara.akici)} saniye olur.` },
    ],
    quiz: [
      { q: 'Robot güneye (2) bakıyor ve doğuya (1) gitmek istiyor. f = (h − yon + 4) % 4 kaç çıkar, ne yapar?', options: ['f = 1, sağa döner', 'f = 3, sola döner', 'f = 2, geri döner', 'f = 0, düz gider'], answer: 1, explain: '(1 − 2 + 4) % 4 = 3. Üç kez sağa dönmek yerine bir kez sola döner.' },
      { q: 'Kavşak nasıl anlaşılıyor?', options: ['Sonar duvar görünce', 'Beş sensörden en az üçü aynı anda siyah görünce', 'Enkoder 40 cm sayınca', 'Süre dolunca'], answer: 1, explain: 'Kendi çizgimiz 2,5 cm’dir ve 1,6 cm aralıklı dizide en çok iki sensörü karartır. Üç ve üstü, enine bir çizgi demektir.' },
      { q: 'Kavşak saymanın enkoderle yol ölçmeye üstünlüğü nedir?', options: ['Daha hızlıdır', 'Hata birikmez: her kavşak konumu yeniden kesin yapar', 'Sensör gerektirmez', 'Çapraz gitmeyi sağlar'], answer: 1, explain: 'Enkoderde küçük hatalar toplanır. Kavşakta ise hangi noktada olduğunu bilirsin; yeter ki hiçbirini kaçırma ya da iki kez sayma.' },
    ],
    summary: ['Konum = (x, y) kavşak sayısı; her kavşakta yöne göre biri bir artar ya da azalır.', 'Yön 0–3: sağa (yon + 1) % 4, sola (yon + 3) % 4.', 'Dönüş sayısı f = (h − yon + 4) % 4; f = 3 ise sola bir dönüş yeter.', 'En kısa yol |Δx| + |Δy| aralıktır.'],
    further: 'Hedef sırasını değiştirmeden dönüş sayısını azalt: her hedef için “önce x” ve “önce y” yollarının dönüşlerini say, azını seç. Sonra HIZ’ı 150 yap; robot neden kavşak kaçırıp çarpmaya başlıyor?',
  },

  // ------------------------------------------------------------------ 20.20 durum makinesi
  {
    id: 'l20-durum',
    level: 20,
    title: '20.20 Durum makinesi: enum, switch ve zaman aşımı',
    tagline: 'Robot aynı anda tek bir iş yapar; sırayı geçişler belirler',
    duration: '50 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '3 × TCRT5000, TCS34725', 'HC-SR04, buzzer'],
    goals: ['Bir görevi durumlara ve geçişlere ayırmak', 'Durumları enum ve switch ile yazmak', 'Bekleme süresini delay yerine duruma giriş anından ölçmek', 'Zaman aşımının ne zaman güvenli olduğunu ayırt etmek'],
    setup: () => withProjectCode('Final: teslimat', DURUM_STUB),
    setupText: 'Robot çizgiyi izliyor, 1. istasyondan yük alıp 2. istasyona bırakıyor; iki sefer yapacak. Yolda bir **trafik ışığı** ve karşıya geçen bir **yaya** var. Kodda **eksik**: robot ne ışık ne yaya durumuna geçiyor.',
    world: { robot: 'teslimat' },
    steps: [
      { text: 'Robot dünyasında **Final: teslimat görevi** pistini seç ve başlat. Robot kırmızıda **geçer** ve yayaya **çarpar**.', check: () => { const s = robotStats(); return onTrack('teslimat') && s.violations > 0 && s.collisions > 0; }, why: `Durumların adı enum’da yazılı ama onlara giden geçiş yok. Robot SUR’da kalır: ışığı ${virg(OLC.durum.ihlal)}. saniyede kırmızıda geçer, ${virg(OLC.durum.carp)}. saniyede çarpar.` },
      { kind: 'calc', text: 'Sonar **60 ms**’de bir ölçüyor, robot **45 cm/s** gidiyor. Yaya, bir ölçümden hemen sonra 25 cm’nin içine girdi. Robot onu fark edene dek en çok kaç cm gider?', unit: 'cm', answer: 2.7, tol: 0.03, why: '45 · 0,060 = 2,7 cm. Tekerlekler durunca robot 4–5 cm daha kayar. 25 cm’lik eşik ikisine de yeter.' },
      { text: '**Kod görevi:** SUR durumuna yaya geçişini ekle: önde 25 cm’den yakın bir şey varsa YAYA’ya geç ve `switch`’ten çık. Robot 2. istasyona **çarpmadan** varsın.', hint: 'Tek satır: `if (onUzak < 25) { gec(YAYA); break; }`. YAYA durumunun içi hazır.', code: true, solution: DURUM_YAYA, check: (x) => { const s = robotStats(); return onTrack('teslimat') && s.served >= 2 && s.collisions === 0 && serialHas(x, 'YAYA') && noError(x); }, why: 'gec() durumu değiştirir, giriş anını yazar ve seri monitöre bildirir. break o turda çizgi izlemeyi atlar.' },
      { kind: 'predict', text: 'YAYA’ya 25 cm’de giriliyor ama çıkış için 35 cm isteniyor. İkisi de **25 cm** olsaydı ne olurdu?', options: ['Hiçbir şey değişmezdi', 'Uzaklık 25 cm dolayında titrerken robot dur-kalk yapardı', 'Robot hiç durmazdı', 'Sonar bozulurdu'], answer: 1, why: 'Ölçüm 24, 26, 24 diye oynar ve durum her seferinde değişir. Giriş ile çıkış eşiği arasındaki boşluğa **histerezis** denir.' },
      { text: '**Kod görevi:** ışığı ekle. Panele **yeni** girildiyse (`eski == \'-\'`) ve renk kırmızı ya da sarıysa ISIK’a geç. ISIK durumunda dur, yeşil gelince SUR’a dön. Robot iki seferi **ihlalsiz ve çarpmadan** bitirsin.', hint: 'SUR içinde: `if (eski == \'-\' && (panel == \'K\' || panel == \'S\')) { gec(ISIK); break; }`. ISIK içinde: `motorlar(0, 0);` ve `if (panel == \'Y\') gec(SUR);`', code: true, solution: TESLIMAT, check: (x) => { const s = robotStats(); return onTrack('teslimat') && s.served >= 4 && s.violations === 0 && s.collisions === 0 && noError(x); }, why: `Dört durumun hepsi kullanılır ve görev yaklaşık ${virg(OLC.durum.sure, 0)} saniyede biter. Yeni bir kural eklemek yeni bir case yazmak demektir; eskilere dokunmazsın.` },
      { text: '**Kod görevi:** zaman aşımı ekle. YAYA durumunda **3 saniyeden** uzun beklenirse seri monitöre bir kez `UYARI` yaz ve 400 ms korna çal. Robot yol açılmadan **ilerlemesin**.', hint: 'Genel bir `bool uyardi` tut, gec() içinde false yap. YAYA içinde: `if (!uyardi && t - giris > 3000) { uyardi = true; … }`', code: true, solution: DURUM_ASIM, check: (x) => { const s = robotStats(); return onTrack('teslimat') && serialHas(x, 'UYARI') && serialHas(x, 'Durak 2') && s.collisions === 0 && s.violations === 0 && noError(x); }, why: 'Zaman aşımı “çok bekledim” bilgisini üretir. Burada güvenli tepki uyarmaktır; yürüyüp geçmek değil.' },
    ],
    quiz: [
      { q: '`enum Durum { SUR, ISTASYON, ISIK, YAYA };` satırında ISIK hangi sayıdır?', options: ['1', '2', '3', 'Sayı değildir'], answer: 1, explain: 'enum adları 0’dan başlayarak numaralar: SUR 0, ISTASYON 1, ISIK 2, YAYA 3. Bu yüzden AD[durum] doğru adı verir.' },
      { q: 'case ISTASYON’un sonundaki `break` unutulursa ne olur?', options: ['Program derlenmez', 'Altındaki case ISIK’ın satırları da çalışır', 'Döngü durur', 'Bir şey olmaz'], answer: 1, explain: 'switch eşleşen case’den başlar ve break görene dek aşağı akar.' },
      { q: 'Bekleme neden `delay(2000)` değil de `t - giris > 2000` ile yapılıyor?', options: ['Daha az bellek kullanır', 'delay sırasında hiçbir sensör okunmaz; giriş anıyla ölçünce döngü çalışmaya devam eder', 'delay yalnız 1 saniyeye kadar çalışır', 'Fark yoktur'], answer: 1, explain: 'loop saniyede yüzlerce kez döner ve her turda yalnız “süre doldu mu?” diye sorar.' },
    ],
    summary: ['Durum: robotun şu an yaptığı tek iş. Geçiş: durumu değiştiren koşul.', 'enum durumlara ad verir, switch yalnız o durumun satırlarını çalıştırır.', 'Giriş anı saklanır; süre hep t − giris ile ölçülür.', 'Zaman aşımı takılmayı fark ettirir. Tepkisi güvenli bir iş olmalıdır.'],
    further: 'Bir PIL durumu ekle: pil gerilimi bölücüyle A1’den okunsun, 6,4 V’un altında robot bir sonraki istasyonda kalsın ve LED’i yakıp söndürsün. Hangi durumlardan bu duruma geçiş olmalı? Önce geçiş tablosuna yaz, sonra kodla.',
  },

  // ------------------------------------------------------------------ 20.21 saf takip
  {
    id: 'l20-rota',
    level: 20,
    title: '20.21 Saf takip: çizgisiz rotayı izlemek',
    tagline: 'İlerideki bir noktaya bak, oraya giden yayı sür',
    duration: '45 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × enkoder, MPU6050'],
    goals: ['Hedef noktayı robotun kendi eksenine çevirmek', 'Bakış noktasından geçen yayın eğriliğini türetmek', 'Eğrilikten iki tekerin hız farkını bulmak', 'Bakış uzaklığının sapmaya etkisini ölçüp seçmek'],
    setup: () => withProjectCode('Saf takip', ROTA_STUB),
    setupText: 'Yerdeki mavi rotayı hiçbir sensör göremez. Robot konumunu enkoder ve jiroskoptan hesaplıyor, rotanın 21 noktasını da biliyor. Kodda **eksik**: eğrilik hesaplanmıyor (`egrilik = 0`), robot dümdüz gidiyor.',
    world: { robot: 'rota' },
    steps: [
      { text: 'Robot dünyasında **Rota takibi (çizgisiz)** pistini seç ve başlat. Robot rotadan ayrılıp duvara **çarpar**.', check: () => { const s = robotStats(); return onTrack('rota') && s.collisions > 0 && !s.goal; }, why: 'Robot nerede olduğunu ve nereye gideceğini biliyor ama bu bilgi direksiyona bağlı değil.' },
      { kind: 'calc', text: 'Bakış noktası robotun **5 cm solunda** ve **22 cm** uzağında. Robotu oraya götüren yayın yarıçapı kaç cm’dir? (R = L² / (2 · yana))', unit: 'cm', answer: 48.4, tol: 0.02, why: 'R = 22² / (2 · 5) = 484 / 10 = 48,4 cm. Eğrilik bunun tersidir: κ = 1/48,4 ≈ 0,021 1/cm.' },
      { kind: 'calc', text: 'Bu eğrilik (0,0207 1/cm) için iki tekerin PWM’i ortadan kaç birim ayrılmalı? fark = v · κ · b / 2, v = 130, b = 13 cm', unit: 'PWM', answer: 17.5, tol: 0.03, why: '130 · 0,0207 · 6,5 ≈ 17,5. Sol teker 112, sağ teker 148 olur ve robot sola kıvrılır.' },
      { text: '**Kod görevi:** `yana`, `L2` ve `egrilik` satırlarını yaz. Robot rotayı izleyip sondaki hedefe **çarpmadan**, ortalama 6 cm’den az sapmayla varsın.', hint: '`float yana = -sin(th) * dx + cos(th) * dy;` · `float L2 = dx * dx + dy * dy;` · `float egrilik = 2 * yana / L2;`', code: true, solution: ROTA, check: (x) => { const s = robotStats(); return onTrack('rota') && !!s.goal && s.collisions === 0 && (s.pathErr ?? 99) < 6 && noError(x); }, why: `Robot her döngüde yeni bir yay çizer ve yalnız ilk santimetresini gider. Ölçülen ortalama sapma ${virg(OLC.rota[22].err)} cm.` },
      { kind: 'predict', text: 'Bakış uzaklığını 22 cm’den **45 cm’ye** çıkarırsan ne olur?', options: ['Robot rotaya daha sıkı yapışır', 'Robot virajları içeriden keser, sapma büyür', 'Robot durur', 'Hiçbir şey değişmez'], answer: 1, why: `Uzağa bakan robot virajın ötesindeki noktaya yönelir ve köşeyi keser. Ölçüm: 45 cm’de ortalama sapma ${virg(OLC.rota[45].err)} cm.` },
      { text: '**Kod görevi:** `ILERI` değerini değiştirerek ortalama sapmayı **1,2 cm’nin altına** indir. Robot yine çarpmadan hedefe varsın.', hint: 'Küçült ama abartma: 6 cm’de robot bir noktanın çevresinde döner durur.', code: true, solution: pin(ROTA, { ILERI: 15 }), check: (x) => { const s = robotStats(); return onTrack('rota') && !!s.goal && s.collisions === 0 && (s.pathErr ?? 99) < 1.2 && noError(x); }, why: `15 cm’de sapma ${virg(OLC.rota[15].err)} cm ölçüldü. Kısa bakış virajı daha az keser. Alt sınırı robotun dönebildiği en dar yay koyar.` },
    ],
    quiz: [
      { q: 'Bakış noktası tam robotun önündeyse (yana = 0) eğrilik kaçtır?', options: ['Sonsuz', '0: robot düz gider', '1', '2/L'], answer: 1, explain: 'κ = 2 · 0 / L² = 0. Yarıçap sonsuz büyür, yay doğruya döner.' },
      { q: 'Aynı yana kaçıklıkta bakış uzaklığı yarıya inerse eğrilik nasıl değişir?', options: ['Yarıya iner', 'Dört katına çıkar', 'Değişmez', 'İki katına çıkar'], answer: 1, explain: 'Eğrilik L² ile bölünür. Kısa bakış robotu daha sert döndürür.' },
      { q: 'Tekerlek kayması bu yöntemi neden bozar?', options: ['Motorlar ısınır', 'Konum enkoderden hesaplanır; kayan yol konumu kaydırır ve robot rotayı yanlış yerde sanır', 'Rota noktaları silinir', 'Bozmaz'], answer: 1, explain: 'Robot hesapladığı konuma göre hatasız gider, ama hesap gerçekten kaymışsa iz de kayar.' },
    ],
    summary: ['Robot rotanın kendisine değil, L kadar ilerideki noktasına yönelir.', 'yana = −sin θ · dx + cos θ · dy; eğrilik κ = 2 · yana / L².', 'Teker farkı v · κ · b / 2; dönüş yarıçapının alt sınırını bu farkın sınırı koyar.', 'L büyükse viraj kesilir, çok küçükse robot noktanın çevresinde döner.'],
    further: 'Bakış uzaklığını hıza bağla (ILERI = 0,3 · hız) ve hızı düzlükte artır, virajda azalt. Sonra kendi rotanı yaz: RX ve RY dizilerine bir “8” çiz ve robotu iki tur attır.',
  },

  // ------------------------------------------------------------------ 20.22 mikro fare
  {
    id: 'l20-fare',
    level: 20,
    title: '20.22 Mikro fare: taşma algoritması',
    tagline: 'Hedeften su gibi yayıl, hep küçülen sayıya git',
    duration: '50 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '3 × HC-SR04, 2 × enkoder, MPU6050'],
    goals: ['Dört duvarı tek bir baytın bitlerinde saklamak', 'Kuyrukla taşma (flood fill) yazıp uzaklık haritası çıkarmak', 'Yeni duvar görülünce haritanın neden yeniden hesaplandığını açıklamak', 'Keşif ve hızlı turun süresini hücre ve dönüş sayısından bulmak'],
    setup: () => withProjectCode('Mikro fare', FARE_STUB),
    setupText: '6 × 6 hücreli labirentte hedef ortadaki dört hücre. Robot önde, sağda ve soldaki sonarla duvarları görüp haritaya yazıyor. Kodda **eksik**: `tasma()` duvarlara bakmıyor, su duvarların içinden akıyor.',
    world: { robot: 'mikrofare' },
    steps: [
      { text: 'Robot dünyasında **Mikro fare labirenti** pistini seç, başlat ve 20 saniye izle. Robot iki hücre arasında **gidip gelir**, hedefe varamaz. Seri monitörde (1,2) ile (1,3)’ün uzaklığına bak.', check: () => { const s = robotStats(); return onTrack('mikrofare') && s.time > 20 && s.distance > 300 && s.run1 == null && !s.goal; }, why: 'İki hücrenin de uzaklığı 1 yazıyor, çünkü hedef duvarın hemen arkasında. Robot duvardan geçemez, uzaklığı küçülten bir komşu bulamaz ve en iyi görünen iki hücre arasında kalır.' },
      { kind: 'calc', text: 'Her hücrenin duvarları bir baytta tutulur: kuzey 1, doğu 2, güney 4, batı 8. **Kuzeyde ve batıda** duvarı olan hücrenin değeri kaçtır?', unit: '', answer: 9, tol: 0.001, why: '`1 << 0` = 1 (kuzey) ve `1 << 3` = 8 (batı). İkisi `|=` ile birleşir: 1 + 8 = 9, ikilik düzende 1001.' },
      { kind: 'predict', text: 'Robot henüz görmediği bir kenarı haritada nasıl saymalı?', options: ['Duvar var saymalı', 'Açık saymalı', 'O hücreyi haritadan silmeli', 'Rastgele seçmeli'], answer: 1, why: 'Açık sayarsa oraya gidip bakar ve gerçeği öğrenir. Duvar sayarsa daha kısa bir yolu hiç denemeden kaybedebilir. Buna iyimser harita denir.' },
      { text: '**Kod görevi:** `tasma()` içine duvar denetimini ekle: hücrenin d yönünde duvar biti varsa o komşuya **geçme**. Robot hedefi bulsun, başa taşınınca hızlı turu da bitirsin (≈ 50 s).', hint: '`if (duvar[x][y] & (1 << d)) continue;` komşu hesaplanmadan önce gelmeli.', code: true, solution: ROBOT2_CODE.mikrofare, check: (x) => { const s = robotStats(); return onTrack('mikrofare') && s.run2 != null && !!s.goal && noError(x); }, why: `Sayılar artık gerçek yolu gösterir. Keşif ${OLC.fare.h1} hücre, ${virg(OLC.fare.kesif)} s; hızlı tur ${OLC.fare.h2} hücre, ${virg(OLC.fare.hizli)} s ölçüldü.` },
      { kind: 'calc', text: 'Harita boşken (iç duvar bilinmiyor) (0,0) hücresinin hedefe uzaklığı kaç hücredir? Hedefin en yakın hücresi (2,2).', unit: 'hücre', answer: 4, tol: 0.001, why: 'Duvar yoksa uzaklık |2 − 0| + |2 − 0| = 4’tür. Gerçek labirentte 10 çıkar. İyimser sayı gerçeğin altında kalır, duvarlar görüldükçe büyür.' },
      { text: '**Kod görevi:** hızlı turda robot duvarlara hiç bakmıyor (`if (ogren)`), haritaya körü körüne güveniyor. Bu koşulu kaldır ve hızlı tur PWM’ini 255 yap. Hızlı tur **14 saniyeden kısa** sürsün.', hint: '`tur()` içindeki satır `duvarlariGor();` olur; `setup()` içindeki çağrı `tur(false, 255);`', code: true, solution: FARE_HIZLI, check: (x) => { const s = robotStats(); return onTrack('mikrofare') && s.run2 != null && s.run2 < 14 && !!s.goal && !hasCode(x, /if\s*\(\s*ogren\s*\)\s*duvarlariGor/) && noError(x); }, why: `PWM %28 arttı ama tur ${virg(OLC.fare.hizli)} s’den ${virg(OLC.fare.guvenli)} s’ye indi: sürenin çoğu dönüşlerde ve her duruştan önceki yavaş bölümde geçer. Bakmanın bedeli çok küçüktür, görülmemiş bir duvara çarpmayı ise önler.` },
    ],
    quiz: [
      { q: 'Taşma neden hedeften başlar, robottan değil?', options: ['Robotun yeri bilinmez', 'Bir kez hesaplanınca her hücre hedefe uzaklığını bilir; robot nerede olursa olsun küçülen sayıya gider', 'Daha az bellek ister', 'Kuyruk ters çalışır'], answer: 1, explain: 'Uzaklıklar hedefe göredir. Robot yolundan sapsa bile bulunduğu hücrenin sayısı doğrudur.' },
      { q: 'Yeni bir duvar görülünce neden bütün harita yeniden hesaplanır?', options: ['Bellek boşalsın diye', 'O duvardan geçen yolların hepsi uzamış olabilir', 'Sonar ısınır', 'Gerekmez'], answer: 1, explain: 'Bir duvar uzaktaki hücrelerin de uzaklığını değiştirebilir. 36 hücrelik taşma Uno’da birkaç milisaniyeden kısa sürer.' },
      { q: '`duvarKoy` neden komşu hücrenin duvarını da işaretler?', options: ['Çizimi güzel olsun diye', 'Duvar iki hücrenin ortak kenarıdır; biri kapalı öteki açık kalırsa su öteki taraftan sızar', 'Bellek doldurmak için', 'Komşu hücre hedeftir'], answer: 1, explain: 'Taşma hedeften gelir ve kenarı komşunun tarafından denetler. Duvar orada yazılı değilse yok sayılır.' },
    ],
    summary: ['Bir hücrenin dört duvarı bir baytın dört bitidir: `|=` ile yaz, `&` ile oku.', 'Taşma: hedefe 0 yaz, kuyrukla dalga dalga yayıl, duvardan geçme. Çıkan sayı en kısa uzaklıktır.', 'Robot hep daha küçük sayıya gider; yeni duvar görünce harita yeniden hesaplanır.', 'Bilinmeyen kenar açık sayılır: bu iyimserlik robotu denemeye götürür.'],
    further: 'Hedefe varınca durmak yerine geri dönerken de keşfet: hedefi (0,0) yap ve aynı `tur()` işlevini kullan. Haritada kaç hücre daha görülüyor? Sonra uzaklığa dönüş cezası ekle: az dönen yol, biraz uzun olsa da daha hızlı olabilir.',
  },

  // ------------------------------------------------------------------ 20.23 kendi kendine PID ayarı
  {
    id: 'l20-twiddle',
    level: 20,
    title: '20.23 Kendi kendine PID ayarı: twiddle',
    tagline: 'Hatayı tek sayıya indir, kazancı dene, iyiyse tut',
    duration: '50 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '5’li çizgi dizisi (TCRT5000)'],
    goals: ['Bir turun hatasını tek bir sayıyla ölçmek', 'Kazançları sırayla deneyip iyi olanı tutmak', 'Yaramayan denemeyi geri almak ve adımı küçültmek', 'Bulunan ayarın neden “en iyi” olmayabileceğini açıklamak'],
    setup: () => withProjectCode('Kendi kendine PID', AYAR_STUB),
    setupText: 'Robot çizgiyi PD ile izliyor ama kazançları kötü: **KP = 18, KD = 0**. Her turun sonunda hatasını hesaplayıp seri monitöre yazıyor. Kodda **eksik**: bu sayıyla hiçbir şey yapmıyor, kazançlar hiç değişmiyor.',
    world: { robot: 'ayar' },
    steps: [
      { text: 'Robot dünyasında kendi kendine ayar pistini seç ve başlat. İki tur bekle: seri monitördeki **hata** ikinci turda da neredeyse aynıdır.', check: (x) => { const L = robotStats()?.lapRms || []; return onTrack('ayar') && L.length >= 2 && L[1] > 0.8 * L[0] && serialHas(x, 'hata='); }, why: 'Aynı kazanç, aynı viraj, aynı hata. Ölçmek tek başına bir şeyi düzeltmez; ölçüme göre bir şey değiştirmek gerekir.' },
      { kind: 'calc', text: 'Bir turda beş konum okundu: **2, −1, 0, 1, −2**. Hata ölçütü okumaların karelerinin ortalamasıdır. Kaçtır?', unit: '', answer: 2, tol: 0.01, why: '(4 + 1 + 0 + 1 + 4) / 5 = 10 / 5 = 2. Kare almazsan artı ile eksi birbirini siler ve ortalama 0 çıkar.' },
      { text: '**Kod görevi:** `degerlendir` içinde kararı yaz. İlk turdan sonra (`asama < 0`) `siradaki()` çağrılsın. Sonraki turlarda hata azaldıysa adım **1,3** kat büyüsün ve sıradaki kazanca geçilsin. Tur hatası ilk turun **%40’ının** altına insin.', hint: '`if (asama < 0) siradaki();` ve altına `else if (iyi) { dK[hangi] *= 1.3; siradaki(); }`', code: true, solution: AYAR_TUT, check: (x) => { const L = robotStats()?.lapRms || []; return onTrack('ayar') && L.length >= 2 && Math.min(...L) < 0.4 * L[0] && serialHas(x, 'KP=38') && noError(x); }, why: 'siradaki() öbür kazancı seçer, eski değerini saklar ve bir adım artırır. İkinci turda KP 38 olur.' },
      { kind: 'predict', text: 'Bu kod **KP = 200** ile başlasaydı ve ilk deneme (KP = 220) hatayı **büyütseydi** ne olurdu?', options: ['KP kendiliğinden 200’e dönerdi', 'KP 220’de takılır, bir daha hiçbir şey denenmezdi', 'Robot dururdu', 'KD denenmeye başlanırdı'], answer: 1, why: 'Kodda yalnız “iyi” dalı var. Kötü sonuçta ne geri alma ne yeni deneme yapılır; sonraki turlar hep aynı kötü ayarla geçer.' },
      { kind: 'calc', text: 'KP’nin adımı **20**. Bir deneme işe yaradı (× 1,3), bir sonraki hiç yaramadı (× 0,5). Adım kaç oldu?', unit: '', answer: 13, tol: 0.01, why: '20 · 1,3 · 0,5 = 13. İşe yarayan yönde adım büyür, yaramayınca arama daralır.' },
      { text: '**Kod görevi:** başlangıcı `K[] = {200, 0}` yap ve geri alma dallarını yaz: artırmak yaramadıysa **azaltmayı** dene (0’ın altına inmesin); o da yaramadıysa **eski değere dön**, adımı yarıya indir, sıradakine geç. Tur hatası ilk turun **%40’ının** altına insin.', hint: '`else if (asama == 0 && eski > 0) { K[hangi] = max(eski - dK[hangi], 0.0); asama = 1; }` ve `else { K[hangi] = eski; dK[hangi] *= 0.5; siradaki(); }`', code: true, solution: AYAR_200, check: (x) => { const L = robotStats()?.lapRms || []; return onTrack('ayar') && L.length >= 4 && Math.min(...L) < 0.4 * L[0] && serialHas(x, 'KP=200.0 KD=0') && serialHas(x, 'KP=180.0 KD=0') && noError(x); }, why: 'KP’yi artırmak da azaltmak da kötüleştirdi; robot 200’e döndü ve KD’yi denedi. Asıl eksik olan KD imiş.' },
    ],
    quiz: [
      { q: 'Neden her deneme tam bir tur sürüyor?', options: ['Pil dolsun diye', 'Her deneme aynı virajları görsün, hatalar karşılaştırılabilsin diye', 'Kod daha kısa olsun diye', 'Motorlar soğusun diye'], answer: 1, explain: 'Düzlükte ölçülen hata ile virajda ölçülen hata karşılaştırılamaz. Koşullar aynı olmalıdır.' },
      { q: '`eski` değişkeni neden gerekli?', options: ['Hız için', 'Deneme yaramayınca dönülecek değer bilinsin diye', 'Seri monitör için', 'Gerekli değil'], answer: 1, explain: 'Değer 0’a kırpılmış olabilir; geri alırken adım eklemek eski değeri vermez. Sakladığın değere dönmek her zaman doğrudur.' },
      { q: 'Twiddle bittiğinde bulunan ayar kesin olarak en iyisi midir?', options: ['Evet, her zaman', 'Hayır; yalnız komşu denemelerin daha iyi olmadığı bir noktadır', 'Hayır, rastgele bir noktadır', 'Evet, KD > 0 ise'], answer: 1, explain: 'Bu bir yerel en iyidir. Başka bir başlangıç daha iyi bir ayar bulabilir.' },
    ],
    summary: ['Hata ölçütü: konumun karesinin tur boyunca ortalaması.', 'Her deneme aynı turda yapılır; yoksa karşılaştırma yanıltır.', 'İyi deneme tutulur ve adım büyür; kötü deneme geri alınır ve adım küçülür.', 'Sonuç yerel bir en iyidir, pist ve hız değişince yeniden aranır.'],
    further: 'Bulunan kazançları EEPROM’a yaz; robot bir sonraki açılışta oradan başlasın. Sonra HIZ’ı üçüncü kazanç olarak ekle ve ölçütü değiştir: hata + 0,05 · tur süresi.',
  },
];
