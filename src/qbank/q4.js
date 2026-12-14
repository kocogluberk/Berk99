// Soru Bankası — Seviye 4: Yarı iletkenler ve analog devreler (transistör anahtar, β, güç sürme, regülatör, op-amp, 555)
// Bütün sayılar aşağıdaki sabitlerden hesaplanır; verify alanları ikinci bir yoldan (ya da elle doğrulanmış sabitle) denetler.
import { plot, sketch, sym } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
/** E12’de r’yi aşmayan en büyük değer */
const stdDown = (r) => {
  let best = 10;
  for (let d = 1; d <= 1e7; d *= 10) for (const e of E12) if (e * d <= r + 1e-9) best = e * d;
  return best;
};
/** E12’de r’ye en yakın değer (oransal) */
const stdNear = (r) => {
  let best = 10;
  for (let d = 1; d <= 1e7; d *= 10) for (const e of E12) if (Math.abs(Math.log((e * d) / r)) < Math.abs(Math.log(best / r))) best = e * d;
  return best;
};
const ohm = (r) => (r >= 1e6 ? `${fmt(r / 1e6, r % 1e6 ? 1 : 0)} MΩ` : r >= 1000 ? `${fmt(r / 1000, r % 1000 ? 1 : 0)} kΩ` : `${fmt(r, r % 1 ? 1 : 0)} Ω`);
const BETA = 250; // simülatördeki BC547
const VBE = 0.7;
const VCES = 0.1;
const VF_RED = 1.9;
const VF_WHITE = 3.1;
const ldrR = (lx) => 10000 * Math.pow(lx / 10, -0.8);
const ntcR = (tc) => 10000 * Math.exp(3950 * (1 / (tc + 273.15) - 1 / 298.15));
const rOn = (k, vth, vgs) => 1 / (k * (vgs - vth)); // kare yasası modeli, küçük V_DS
const LN2 = Math.log(2);

// ------------------------------------------------------------------ 4.1
const T1 = { V: 9, RB: 10000 };
T1.ib = (T1.V - VBE) / T1.RB;
const T2 = { ib: 20e-6 };
T2.ic = BETA * T2.ib;
T2.ie = T2.ic + T2.ib;
const T3 = { V: 9, R: 470 };
T3.ic = (T3.V - VF_RED - VCES) / T3.R;
T3.ratio = T3.ic / T1.ib;
const T4 = { V: 9, R: 330, vpin: 5, bmin: 100, k: 5 };
T4.ic = (T4.V - VF_RED - VCES) / T4.R;
T4.ib = (T4.ic / T4.bmin) * T4.k;
T4.rb = (T4.vpin - VBE) / T4.ib;
T4.std = stdDown(T4.rb);
T4.ipin = (T4.vpin - VBE) / T4.std;
const T5 = { V: 9, RB: 1e6 };
T5.ib = (T5.V - VBE) / T5.RB;
T5.ic = BETA * T5.ib;
const T6 = { ic: 0.015, vLoad: 9 - VF_RED };
T6.pSat = VCES * T6.ic;
T6.vHalf = T6.vLoad / 2;
T6.iHalf = T6.ic / 2;
T6.pHalf = T6.vHalf * T6.iHalf;
const T7 = { V: 12, I: 0.08, vpin: 3.3, bmin: 110, k: 5 };
T7.ib = (T7.I / T7.bmin) * T7.k;
T7.rb = (T7.vpin - VBE) / T7.ib;
T7.std = stdDown(T7.rb);
T7.ipin = (T7.vpin - VBE) / T7.std;
const T8 = { V: 12, RC: 1000, vd: 5 };
T8.icSat = (T8.V - VCES) / T8.RC;
T8.rbMax = (BETA * (T8.vd - VBE)) / T8.icSat;

// ------------------------------------------------------------------ 4.2
const K1 = { ic: 7.5e-3, ib: 30e-6 };
K1.beta = K1.ic / K1.ib;
const K2 = { V: 9, RB: 220000, RC: 470 };
K2.ib = (K2.V - VBE) / K2.RB;
K2.ic = BETA * K2.ib;
K2.vce = K2.V - K2.ic * K2.RC;
K2.p = K2.vce * K2.ic;
const K3 = { a: 0.992 };
K3.beta = K3.a / (1 - K3.a);
K3.aSim = BETA / (BETA + 1);
const K4 = { V: 9, RB: 47000, RC: 470 };
K4.ib = (K4.V - VBE) / K4.RB;
K4.bib = BETA * K4.ib;
K4.icSat = (K4.V - VCES) / K4.RC;
const K5 = { V: 9, RB: 440000, RC: 470 };
K5.ib = (K5.V - VBE) / K5.RB;
K5.ic = BETA * K5.ib;
K5.vce = K5.V - K5.ic * K5.RC;
const K6 = { ic: 18.7e-3, ib: 0.75e-3, vce: 0.12 };
K6.ratio = K6.ic / K6.ib;
const K7 = { V: 9, RC: 470, vce: 4.5, bLow: 150 };
K7.ic = (K7.V - K7.vce) / K7.RC;
K7.ib = K7.ic / BETA;
K7.rb = (K7.V - VBE) / K7.ib;
K7.std = 220000;
K7.ibS = (K7.V - VBE) / K7.std;
K7.icS = BETA * K7.ibS;
K7.vceS = K7.V - K7.icS * K7.RC;
K7.icL = K7.bLow * K7.ibS;
K7.vceL = K7.V - K7.icL * K7.RC;
const K8 = { V: 9, RB: 220000, RC: 2200 };
K8.bib = BETA * ((K8.V - VBE) / K8.RB);
K8.icSat = (K8.V - VCES) / K8.RC;

// ------------------------------------------------------------------ 4.3
const M1 = { b1: 40, b2: 25 };
M1.approx = M1.b1 * M1.b2;
M1.exact = M1.b1 * M1.b2 + M1.b1 + M1.b2;
const M2 = { vpin: 5, RB: 1000, vbe: 1.4, beta: 1000 };
M2.ib = (M2.vpin - M2.vbe) / M2.RB;
M2.cap = M2.beta * M2.ib;
const M3 = { V: 12, Rm: 20, vce: 1.2 };
M3.I = (M3.V - M3.vce) / M3.Rm;
M3.P = M3.vce * M3.I;
const NM = { k: 10, vth: 2 }; // simülatördeki IRLZ44N modeli
const M4 = { I: 0.6, vgs: 5 };
M4.r = rOn(NM.k, NM.vth, M4.vgs);
M4.P = M4.I ** 2 * M4.r;
const M5 = { I: 3, vgs: 3.3 };
M5.r = rOn(NM.k, NM.vth, M5.vgs);
M5.P = M5.I ** 2 * M5.r;
const M6 = { L: 0.02, I: 0.5, dt: 1e-6 };
M6.V = (M6.L * M6.I) / M6.dt;
const M7 = { V: 12, I: 1.5, vceD: 1.5, vgs: 5 };
M7.pD = M7.vceD * M7.I;
M7.r = rOn(NM.k, NM.vth, M7.vgs);
M7.pM = M7.I ** 2 * M7.r;
const M8 = { I: 2, bmin: 1000, k: 3, vpin: 5, vbe: 1.4 };
M8.ib = (M8.I / M8.bmin) * M8.k;
M8.rb = (M8.vpin - M8.vbe) / M8.ib;
M8.std = stdDown(M8.rb);
M8.ipin = (M8.vpin - M8.vbe) / M8.std;

// ------------------------------------------------------------------ 4.4
const R1 = { vin: 12, vout: 5, I: 0.05 };
R1.P = (R1.vin - R1.vout) * R1.I;
const R2 = { r1: 240, r2: 720 };
R2.vout = 1.25 * (1 + R2.r2 / R2.r1);
const R3 = { r1: 240, target: 9 };
R3.r2 = R3.r1 * (R3.target / 1.25 - 1);
R3.down = stdDown(R3.r2);
R3.near = stdNear(R3.r2);
R3.vDown = 1.25 * (1 + R3.down / R3.r1);
R3.vNear = 1.25 * (1 + R3.near / R3.r1);
const R4 = { V: 12, vz: 5.1, il: 0.02, izmin: 0.005 };
R4.r = (R4.V - R4.vz) / (R4.il + R4.izmin);
R4.std = stdDown(R4.r);
R4.itot = (R4.V - R4.vz) / R4.std;
R4.iz = R4.itot - R4.il;
R4.pR = (R4.V - R4.vz) * R4.itot;
R4.pZ0 = R4.vz * R4.itot;
const R5 = { vin: 12, vout: 5, I: 0.1 };
R5.P = (R5.vin - R5.vout) * R5.I;
R5.eta = R5.vout / R5.vin;
const R6 = { vin: 12, vout: 5, pmax: 1.5 };
R6.imax = R6.pmax / (R6.vin - R6.vout);
const R7 = { vmax: 8.4, vmin: 6.0, vout: 3.3, I: 0.3, buck: 0.9 };
R7.pLin = (R7.vmax - R7.vout) * R7.I;
R7.etaLin = R7.vout / R7.vmax;
R7.pBuck = R7.vout * R7.I * (1 / R7.buck - 1);
const R8 = { r1: 240, r2: 720, iadj: 50e-6 };
R8.err = R8.iadj * R8.r2;

// ------------------------------------------------------------------ 4.5
const O1 = { V: 9, top: 10000, lx: 300 };
O1.r = ldrR(O1.lx);
O1.vp = (O1.V * O1.r) / (O1.top + O1.r);
const O2 = { V: 9, top: 10000, vn: 6 };
O2.r = (O2.top * O2.vn) / (O2.V - O2.vn);
O2.lux = 10 * (O2.r / 10000) ** (-1 / 0.8);
const O3 = { rf: 100000, rg: 10000, v1: 0.3, v2: 1, V: 9 };
O3.G = 1 + O3.rf / O3.rg;
O3.o1 = O3.G * O3.v1;
O3.hi = O3.V - 1.5;
O3.o2 = O3.G * O3.v2;
const O4 = { A: 100000, d: 0.002 };
O4.out = O4.A * O4.d;
const O5 = { hi: 7.5, vf: VF_WHITE, R: 470 };
O5.I = (O5.hi - O5.vf) / O5.R;
const O6 = { V: 9, top: 10000, T: 40 };
O6.ntc = ntcR(O6.T);
O6.vNtcBottom = (O6.V * O6.ntc) / (O6.top + O6.ntc);
O6.vNtcTop = (O6.V * O6.top) / (O6.top + O6.ntc);
const O7 = { V: 5, vf: VF_RED, I: 0.01 };
O7.hi = O7.V - 1.5;
O7.R = (O7.hi - O7.vf) / O7.I;

// ------------------------------------------------------------------ 4.6
const N1 = { R1: 1000, R2: 47000, C: 10e-6 };
N1.f = 1.44 / ((N1.R1 + 2 * N1.R2) * N1.C);
N1.D = (N1.R1 + N1.R2) / (N1.R1 + 2 * N1.R2);
N1.tH = LN2 * (N1.R1 + N1.R2) * N1.C;
const N2 = { R1: 4700, R2: 10000, C: 10e-6 };
N2.tH = LN2 * (N2.R1 + N2.R2) * N2.C;
N2.tL = LN2 * N2.R2 * N2.C;
N2.f = 1 / (N2.tH + N2.tL);
N2.D = N2.tH / (N2.tH + N2.tL);
const N3 = { R1: 1000, R2: 10000, C: 22e-6 };
N3.f = 1.44 / ((N3.R1 + 2 * N3.R2) * N3.C);
N3.D = (N3.R1 + N3.R2) / (N3.R1 + 2 * N3.R2);
const N4 = { f: 1, C: 10e-6, R1: 1000 };
N4.r2 = (1.44 / (N4.f * N4.C) - N4.R1) / 2;
N4.std = stdDown(N4.r2);
N4.fNew = 1.44 / ((N4.R1 + 2 * N4.std) * N4.C);
const N5 = { f: 1000, C: 10e-9, R1: 1000 };
N5.r2 = (1.44 / (N5.f * N5.C) - N5.R1) / 2;
N5.std = stdDown(N5.r2);
N5.fNew = 1.44 / ((N5.R1 + 2 * N5.std) * N5.C);
N5.D = (N5.R1 + N5.std) / (N5.R1 + 2 * N5.std);
const N6 = { V: 9 };
N6.t1 = Math.log(3) * (N1.R1 + N1.R2) * N1.C;

export default {
  level: 4,
  lessons: [
    // ================================================================ 4.1
    {
      id: 'l4-transistor-anahtar',
      intro: [
        { h: 'Küçük akımla büyük akımı kontrol etmek' },
        { p: 'Bipolar transistör (BJT) iki P-N ekleminden oluşur. NPN tipinin üç bacağı **kollektör (C)**, **baz (B)** ve **emiter (E)**’dir. Baz–emiter eklemi ~0,7 V ile iletime girince bazdan emitere küçük bir akım (I_B) akar ve kollektörden emitere bunun β katı kadar büyük bir akım (I_C) akabilir.' },
        { formula: 'I_C = β · I_B        I_E = I_C + I_B        R_B = (V_sürücü − 0,7) / I_B', where: 'β (h_FE): akım kazancı; gerçek BC547’lerde 110–800 arasında değişir, bu bankada simülatördeki BC547 için β = 250 alınır. V_BE ≈ 0,7 V, doyumda V_CE ≈ 0,1–0,2 V.' },
        { table: { head: ['Bölge', 'Koşul', 'Davranış'], rows: [['Kesim', 'V_BE < ~0,6 V, I_B ≈ 0', 'Açık anahtar: I_C ≈ 0'], ['Aktif', 'I_C = β·I_B, V_CE > ~0,3 V', 'Yükselteç: I_C’yi baz akımı belirler'], ['Doyum', 'β·I_B > yükün izin verdiği akım', 'Kapalı anahtar: I_C’yi yük belirler, V_CE ≈ 0,1–0,2 V']] } },
        { h: 'Anahtar tasarımı' },
        { steps: ['Yük akımını bul: I_C = (V − V_yük − V_CE(sat)) / R_yük.', 'En küçük baz akımı: I_B(min) = I_C / β_min.', 'Güvenli doyum için 3–10 kat fazlasını ver.', 'R_B = (V_sürücü − 0,7) / I_B; standart değeri **küçük** tarafa yuvarla (baz akımı en az hesaplanan kadar olsun).'] },
        { p: 'Doyum istenir, çünkü transistörde harcanan güç P = V_CE · I_C’dir: doyumda V_CE çok küçük olduğundan transistör neredeyse hiç ısınmaz; yarı açık (aktif) kalırsa aynı yükte onlarca kat fazla ısınır.' },
        { box: 'mistake', text: 'Bazı dirençsiz bir pine bağlamak (baz–emiter bir diyottur, akım kontrolsüz büyür) ya da yükü emiter tarafına koymak (emiter bazın ~0,7 V altında kalır, transistör doyuma giremez). NPN anahtarda yük + ile kollektör arasına, emiter GND’ye bağlanır: **alt taraf** anahtarlama.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'NPN transistörün üç bacağını ve görevlerini açıkla. Anahtar olarak kullanılırken “kesim” ve “doyum” ne anlama gelir?',
          solution: ['Kollektör (C): yük akımının girdiği uç. Baz (B): kontrol ucu, küçük akım buradan girer. Emiter (E): I_C ve I_B birlikte buradan çıkar (NPN’de GND’ye bağlanır).', 'Kesim: baz akımı yok (V_BE < ~0,6 V); I_C ≈ 0, transistör **açık anahtar** gibidir.', 'Doyum: baz akımı, yükün izin verdiği akımı sağlamaya yetecekten fazladır; transistör tam açıktır, V_CE ≈ 0,1–0,2 V, **kapalı anahtar** gibidir ve akımı yük belirler.'],
          answer: 'C yük, B kontrol, E ortak çıkış; kesim = açık anahtar, doyum = kapalı anahtar.',
        },
        {
          kind: 'hesap', diff: 1,
          q: `Uygulamadaki devrede anahtar kapanınca baz, ${T1.V} V’tan ${ohm(T1.RB)} üzerinden besleniyor. Baz akımı kaç mA’dir (V_BE = 0,7 V)?`,
          solution: [`Baz direncinin gerilimi: ${T1.V} − 0,7 = ${fmt(T1.V - VBE, 1)} V.`, `I_B = ${fmt(T1.V - VBE, 1)} / ${T1.RB} = ${fmt(T1.ib * 1000, 2)} mA.`],
          answer: `I_B ≈ ${fmt(T1.ib * 1000, 2)} mA`,
          verify: [[T1.ib * 1000, 0.83, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: `β = ${BETA} olan bir BC547 aktif bölgede çalışıyor ve bazına ${fmt(T2.ib * 1e6, 0)} µA giriyor. Kollektör ve emiter akımları kaç mA’dir?`,
          solution: [`I_C = β · I_B = ${BETA} × ${fmt(T2.ib * 1e6, 0)} µA = ${fmt(T2.ic * 1000, 1)} mA.`, `I_E = I_C + I_B = ${fmt(T2.ic * 1000, 2)} + ${fmt(T2.ib * 1000, 2)} = ${fmt(T2.ie * 1000, 2)} mA.`],
          answer: `I_C = ${fmt(T2.ic * 1000, 1)} mA, I_E = ${fmt(T2.ie * 1000, 2)} mA`,
          verify: [[T2.ie * 1000, 5.02, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Uygulamadaki yük: ${T3.V} V → ${T3.R} Ω → kırmızı LED (${fmt(VF_RED, 1)} V) → kollektör. Transistör doyumdayken (V_CE ≈ ${fmt(VCES, 1)} V) kollektör akımı kaç mA? Bu akım, ${fmt(T1.ib * 1000, 2)} mA’lik baz akımının kaç katıdır?`,
          solution: [`I_C = (${T3.V} − ${fmt(VF_RED, 1)} − ${fmt(VCES, 1)}) / ${T3.R} = ${fmt(T3.V - VF_RED - VCES, 1)} / ${T3.R} ≈ ${fmt(T3.ic * 1000, 1)} mA.`, `Oran: ${fmt(T3.ic * 1000, 2)} / ${fmt(T1.ib * 1000, 2)} ≈ ${fmt(T3.ratio, 1)}.`, `β = ${BETA} olduğu hâlde oran yalnız ~${fmt(T3.ratio, 0)}: transistör doyumda, akımı β değil yük belirliyor.`],
          answer: `I_C ≈ ${fmt(T3.ic * 1000, 1)} mA, baz akımının ≈ ${fmt(T3.ratio, 0)} katı`,
          verify: [[T3.ic * 1000, 14.89, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `${T4.V} V’tan beslenen kırmızı LED + ${T4.R} Ω’luk yükü, ${T4.vpin} V’luk bir Arduino pini ile NPN üzerinden süreceksin. β_min = ${T4.bmin}, ${T4.k} kat güvenlik payı. Baz direncini hesapla ve standart değeri seç.`,
          given: [`V_CE(sat) ≈ ${fmt(VCES, 1)} V`, 'V_BE ≈ 0,7 V'],
          solution: [`I_C = (${T4.V} − ${fmt(VF_RED, 1)} − ${fmt(VCES, 1)}) / ${T4.R} ≈ ${fmt(T4.ic * 1000, 2)} mA.`, `I_B = ${T4.k} × I_C / β_min = ${T4.k} × ${fmt(T4.ic * 1000, 2)} / ${T4.bmin} ≈ ${fmt(T4.ib * 1000, 3)} mA.`, `R_B = (${T4.vpin} − 0,7) / ${fmt(T4.ib * 1000, 3)} mA ≈ ${fmt(T4.rb, 0)} Ω.`, `Küçük tarafa yuvarla: ${ohm(T4.std)}. Pin akımı ≈ ${fmt(T4.ipin * 1000, 2)} mA, pin sınırının (~20 mA) çok altında.`],
          answer: `R_B ≈ ${fmt(T4.rb, 0)} Ω → ${ohm(T4.std)}`,
          verify: [[T4.rb, 4053, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Uygulamadaki devrede baz direnci ${ohm(T5.RB)} yapılıyor. Baz ve kollektör akımı ne olur? Transistör hangi bölgededir?`,
          solution: [`I_B = (${T5.V} − 0,7) / ${ohm(T5.RB)} = ${fmt(T5.ib * 1e6, 1)} µA.`, `Aktif bölge varsayımıyla I_C = ${BETA} × ${fmt(T5.ib * 1e6, 1)} µA ≈ ${fmt(T5.ic * 1000, 2)} mA.`, `Yükün izin verdiği akım ~${fmt(T3.ic * 1000, 1)} mA; ${fmt(T5.ic * 1000, 2)} mA bundan küçük, varsayım doğru: **aktif bölge**. LED çok sönük yanar.`],
          answer: `I_B ≈ ${fmt(T5.ib * 1e6, 1)} µA, I_C ≈ ${fmt(T5.ic * 1000, 2)} mA; aktif bölge.`,
          verify: [[T5.ic * 1000, 2.075, 0.01]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Bir transistörlü LED anahtarında LED beklenenden sönük ve transistör ısınıyor. C–E arasında 4 V ölçülüyor. Ölçümü yorumla ve çözüm öner.',
          solution: ['Doyumdaki bir transistörde V_CE 0,1–0,2 V olmalıydı. 4 V, transistörün **aktif bölgede** (yarı açık) kaldığını gösterir.', 'Bu durumda I_C = β · I_B ile sınırlıdır; baz akımı yükün gerektirdiğini karşılamıyor, LED tam akımını alamıyor.', 'Transistör P = V_CE · I_C kadar ısı harcar; 4 V gibi büyük bir V_CE ısınmayı açıklar.', 'Çözüm: baz direncini küçült (baz akımını β_min’e göre 3–10 kat fazla ver) ya da β’sı daha yüksek bir transistör kullan; ardından V_CE’nin 0,2 V civarına indiğini ölç.'],
          answer: 'V_CE = 4 V: transistör aktif bölgede kalmış; R_B’yi küçültüp doyuma sok.',
        },
        {
          kind: 'kavram', diff: 2,
          q: 'NPN anahtarda yükü neden kollektör tarafına (+ ile kollektör arasına) koyarız da emiter ile GND arasına koymayız? Açıkla.',
          solution: ['Emiter, bazın yaklaşık 0,7 V altında kalır (V_E = V_B − 0,7).', 'Yük emiterdeyse 5 V’luk pinle sürüldüğünde emiter en fazla ~4,3 V’a çıkabilir; yük eksik gerilim alır.', 'Kaynak geriliminin geri kalanı transistörün C–E’sinde kalır: transistör doyuma giremez ve ısınır.', 'Yük kollektördeyken emiter GND’de sabittir; baz akımı yeterliyse transistör doyuma girer, yük kaynağın neredeyse tamamını alır.'],
          answer: 'Emiterdeki yükte emiter bazı ~0,7 V geriden izler; transistör doyuma giremez. Yük kollektöre konur.',
        },
        {
          kind: 'hesap', diff: 3,
          q: `${fmt(T6.ic * 1000, 0)} mA’lik bir LED yükünde (yüke ${fmt(T6.vLoad, 1)} V düşüyor) transistör doyumda (V_CE = ${fmt(VCES, 1)} V) iken ve yarı açıkken (gerilim yük ile transistör arasında eşit paylaşılıyor, akım yarıya iniyor) ne kadar güç harcar? Oranı bul.`,
          solution: [`Doyum: P = V_CE · I_C = ${fmt(VCES, 1)} × ${fmt(T6.ic * 1000, 0)} mA = ${fmt(T6.pSat * 1000, 1)} mW.`, `Yarı açık: V_CE ≈ ${fmt(T6.vLoad, 1)} / 2 = ${fmt(T6.vHalf, 2)} V, I_C ≈ ${fmt(T6.iHalf * 1000, 1)} mA ⇒ P ≈ ${fmt(T6.pHalf * 1000, 1)} mW.`, `Oran: ${fmt(T6.pHalf * 1000, 1)} / ${fmt(T6.pSat * 1000, 1)} ≈ ${fmt(T6.pHalf / T6.pSat, 0)} kat.`, 'Anahtar tasarımında doyumun istenmesinin nedeni budur: transistör neredeyse hiç ısınmaz.'],
          answer: `Doyumda ${fmt(T6.pSat * 1000, 1)} mW, yarı açıkken ≈ ${fmt(T6.pHalf * 1000, 1)} mW (≈ ${fmt(T6.pHalf / T6.pSat, 0)} kat).`,
          verify: [[T6.pHalf * 1000, 26.625, 0.01]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: `${fmt(T7.vpin, 1)} V’luk bir ESP32 pininden, ${T7.V} V ile çalışan ve ${fmt(T7.I * 1000, 0)} mA çeken bir LED şeridi parçasını BC547 (β_min = ${T7.bmin}, I_C(max) = 100 mA) ile süreceksin. Devreyi tasarla: baz direncini hesapla, standart değer seç ve tasarımın sınırlarını değerlendir.`,
          solution: [`Bağlantı: +${T7.V} V → LED şerit → kollektör; emiter → GND; pin → R_B → baz. Şerit GND’si ile ESP32 GND’si ortak olmalı.`, `I_B = ${T7.k} × ${fmt(T7.I * 1000, 0)} mA / ${T7.bmin} ≈ ${fmt(T7.ib * 1000, 2)} mA.`, `R_B = (${fmt(T7.vpin, 1)} − 0,7) / ${fmt(T7.ib * 1000, 2)} mA ≈ ${fmt(T7.rb, 0)} Ω → küçük tarafa: ${ohm(T7.std)}; pin akımı ≈ ${fmt(T7.ipin * 1000, 2)} mA (güvenli).`, `Sınır: ${fmt(T7.I * 1000, 0)} mA, BC547’nin 100 mA sınırına yakın; pay az. Doyumda ısı küçüktür (≈ ${fmt(VCES * T7.I * 1000, 0)} mW) ama şerit uzatılırsa sınır aşılır.`, 'Daha sağlam seçenek: 2N2222 (800 mA) ya da mantık seviyeli bir MOSFET (Ders 4.3).'],
          answer: `R_B ≈ ${fmt(T7.rb, 0)} Ω → ${ohm(T7.std)}; çalışır ama BC547 sınırına yakın, 2N2222/MOSFET daha güvenli.`,
          verify: [[T7.rb, 715.0, 0.01]],
        },
        {
          kind: 'turetme', diff: 3,
          q: `Bir NPN anahtarda transistörün doyumda kalabileceği en büyük baz direncinin R_B(max) = β · (V_sürücü − V_BE) / I_C(sat) olduğunu türet. ${T8.vd} V sürücü, ${T8.V} V besleme ve ${ohm(T8.RC)} kollektör direnci için sayısal değeri bul (β = ${BETA}).`,
          solution: ['Doyum koşulu: β · I_B ≥ I_C(sat), yani baz akımının sağlayabileceği akım yükün izin verdiğinden büyük olmalı.', 'I_B = (V_sürücü − V_BE) / R_B yerine koy: β · (V_sürücü − V_BE) / R_B ≥ I_C(sat).', 'R_B için çöz: R_B ≤ β · (V_sürücü − V_BE) / I_C(sat).', `Sayılar: I_C(sat) = (${T8.V} − ${fmt(VCES, 1)}) / ${T8.RC} = ${fmt(T8.icSat * 1000, 1)} mA; R_B(max) = ${BETA} × ${fmt(T8.vd - VBE, 1)} / ${fmt(T8.icSat * 1000, 1)} mA ≈ ${fmt(T8.rbMax / 1000, 1)} kΩ.`, 'Yorum: bu sınır β’nın tam değerine dayanır; gerçek tasarımda β_min ve 3–10 kat pay kullanılarak çok daha küçük bir R_B seçilir.'],
          answer: `R_B(max) = β(V_sürücü − V_BE)/I_C(sat) ≈ ${fmt(T8.rbMax / 1000, 1)} kΩ`,
          verify: [[T8.rbMax / 1000, 90.34, 0.01]],
        },
      ],
    },

    // ================================================================ 4.2
    {
      id: 'l4-kazanc',
      intro: [
        { h: 'Aktif bölge ve ortak emiter' },
        { p: 'Ortak emiterli devrede baz bir R_B üzerinden, kollektör bir R_C üzerinden beslenir. **Giriş döngüsünden** baz akımı, **çıkış döngüsünden** V_CE bulunur. Aktif bölgede I_C yalnızca baz akımına bağlıdır (I_C = β·I_B); transistör R_C’den bağımsız bir **akım kaynağı** gibi davranır, V_CE ise R_C’den geriye kalan gerilimdir.' },
        { formula: 'I_B = (V_CC − 0,7) / R_B        I_C = β · I_B        V_CE = V_CC − I_C · R_C', where: 'Aktif bölge varsayımı V_CE > ~0,3 V iken geçerlidir. Transistörün gücü P = V_CE · I_C.' },
        { steps: ['Aktif bölgeyi varsay; I_B ve I_C = β·I_B’yi hesapla.', 'Yükün izin verdiği en büyük akımı bul: I_C(sat) = (V_CC − V_CE(sat)) / R_C.', 'β·I_B < I_C(sat) ise aktif bölge: V_CE = V_CC − I_C·R_C.', 'β·I_B ≥ I_C(sat) ise doyum: I_C ≈ I_C(sat), V_CE ≈ 0,1–0,2 V.'] },
        { h: 'β nereden gelir?' },
        { formula: 'α = I_C / I_E        β = I_C / I_B = α / (1 − α)', where: 'Emiterden çıkan taşıyıcıların çok büyük kısmı (α) kollektöre ulaşır, küçük bir kısmı bazda kalır. α’daki küçük farklar β’yı çok değiştirir: α = 0,990 → β = 99, α = 0,998 → β = 499.' },
        { box: 'note', text: 'β sabit değildir: transistörden transistöre, sıcaklığa ve akıma göre değişir (BC547’de 110–800). İyi tasarımlar β’ya bağımlı olmaz: anahtarlarda doyum, yükselteçlerde geri besleme kullanılır.' },
        { box: 'mistake', text: 'Doyumdaki transistörde I_C / I_B oranını β sanmak (doyumda I_C’yi yük belirler, oran gerçek β’dan küçük çıkar) ve V_CE’yi kollektör ile + arasında ölçmek (o zaman R_C’nin gerilimi okunur). β yalnızca aktif bölgede, V_CE kollektör–emiter arasında ölçülür.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Akım kazancı β nedir? Aktif bölgede I_C ile I_B arasındaki ilişkiyi ve bu bölgenin hangi devrelerde kullanıldığını açıkla.',
          solution: ['β, kollektör akımının baz akımına oranıdır: β = I_C / I_B.', 'Aktif bölgede I_C, baz akımıyla doğru orantılıdır: I_B iki katına çıkarsa I_C de iki katına çıkar; R_C ise yalnızca V_CE’yi belirler.', 'Bu orantılı davranış yükselteçlerde kullanılır: küçük bir giriş akımı değişimi, β kat büyük bir çıkış akımı değişimi oluşturur. Anahtarlar ise aktif bölgeyi değil kesim ve doyumu kullanır.'],
          answer: 'β = I_C / I_B; aktif bölgede I_C = β·I_B (orantılı), yükselteçlerde kullanılır.',
        },
        {
          kind: 'hesap', diff: 1,
          q: `Aktif bölgedeki bir transistörde I_C = ${fmt(K1.ic * 1000, 1)} mA, I_B = ${fmt(K1.ib * 1e6, 0)} µA ölçülüyor. β kaçtır?`,
          solution: ['Birimleri eşitle: ikisini de mA yaz.', `β = ${fmt(K1.ic * 1000, 1)} / ${fmt(K1.ib * 1000, 3)} = ${fmt(K1.beta, 0)}.`],
          answer: `β = ${fmt(K1.beta, 0)}`,
          verify: [[K1.beta, 250, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: `Uygulamadaki devre: ${K2.V} V, R_B = ${ohm(K2.RB)}, R_C = ${K2.RC} Ω, β = ${BETA}. I_B, I_C ve V_CE’yi hesapla.`,
          solution: [`I_B = (${K2.V} − 0,7) / ${ohm(K2.RB)} ≈ ${fmt(K2.ib * 1e6, 1)} µA.`, `I_C = ${BETA} × ${fmt(K2.ib * 1e6, 1)} µA ≈ ${fmt(K2.ic * 1000, 2)} mA.`, `V_CE = ${K2.V} − ${fmt(K2.ic * 1000, 2)} mA × ${K2.RC} Ω ≈ ${fmt(K2.vce, 2)} V; 0,3 V’tan büyük, aktif bölge varsayımı doğru.`],
          answer: `I_B ≈ ${fmt(K2.ib * 1e6, 1)} µA, I_C ≈ ${fmt(K2.ic * 1000, 2)} mA, V_CE ≈ ${fmt(K2.vce, 2)} V`,
          verify: [[K2.vce, 4.566, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Bir transistörün α’sı ${fmt(K3.a, 3)}’dir. β kaçtır? Simülatördeki BC547 (β = ${BETA}) için α kaçtır?`,
          solution: [`β = α / (1 − α) = ${fmt(K3.a, 3)} / ${fmt(1 - K3.a, 3)} = ${fmt(K3.beta, 0)}.`, `Ters yönde: α = β / (β + 1) = ${BETA} / ${BETA + 1} ≈ ${fmt(K3.aSim, 4)}.`, 'α’lar birbirine çok yakın olduğu hâlde β’lar iki kat farklı: üretimdeki küçük farklar β’yı geniş bir aralığa yayar.'],
          answer: `β = ${fmt(K3.beta, 0)}; BC547 için α ≈ ${fmt(K3.aSim, 4)}`,
          verify: [[K3.beta, 124, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Aynı devrede (${K4.V} V, R_C = ${K4.RC} Ω) baz direnci ${ohm(K4.RB)} yapılıyor. Transistör hangi bölgededir, I_C kaç mA’dir?`,
          solution: [`I_B = (${K4.V} − 0,7) / ${ohm(K4.RB)} ≈ ${fmt(K4.ib * 1e6, 0)} µA; β · I_B ≈ ${fmt(K4.bib * 1000, 1)} mA.`, `Yükün izin verdiği en büyük akım: I_C(sat) = (${K4.V} − ${fmt(VCES, 1)}) / ${K4.RC} ≈ ${fmt(K4.icSat * 1000, 1)} mA.`, `${fmt(K4.bib * 1000, 1)} mA > ${fmt(K4.icSat * 1000, 1)} mA ⇒ **doyum**. I_C ≈ ${fmt(K4.icSat * 1000, 1)} mA, V_CE ≈ 0,1–0,2 V.`],
          answer: `Doyum; I_C ≈ ${fmt(K4.icSat * 1000, 1)} mA (β·I_B ≈ ${fmt(K4.bib * 1000, 0)} mA olurdu).`,
          verify: [[K4.icSat * 1000, 18.94, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Uygulamada baz direnci ${ohm(K5.RB)} yapılıyor (baz akımı yarıya iniyor). I_C ve V_CE ne olur?`,
          solution: [`I_B = (${K5.V} − 0,7) / ${ohm(K5.RB)} ≈ ${fmt(K5.ib * 1e6, 2)} µA.`, `I_C = ${BETA} × ${fmt(K5.ib * 1e6, 2)} µA ≈ ${fmt(K5.ic * 1000, 2)} mA (220 kΩ’dakinin yarısı).`, `V_CE = ${K5.V} − ${fmt(K5.ic * 1000, 2)} mA × ${K5.RC} Ω ≈ ${fmt(K5.vce, 2)} V: R_C’de daha az gerilim düştüğü için V_CE yükseldi.`],
          answer: `I_C ≈ ${fmt(K5.ic * 1000, 2)} mA, V_CE ≈ ${fmt(K5.vce, 2)} V`,
          verify: [[K5.ic * 1000, K2.ic * 500, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Uygulamadaki ${ohm(K2.RB)}’luk durumda (V_CE ≈ ${fmt(K2.vce, 2)} V, I_C ≈ ${fmt(K2.ic * 1000, 2)} mA) transistör kaç mW harcar? BC547’nin ~500 mW sınırıyla karşılaştır.`,
          solution: [`P = V_CE · I_C = ${fmt(K2.vce, 2)} V × ${fmt(K2.ic * 1000, 2)} mA ≈ ${fmt(K2.p * 1000, 1)} mW.`, `Sınırın yaklaşık %${fmt((K2.p / 0.5) * 100, 0)}’i: güvenli. Ama aynı akımda doyumda (V_CE ≈ 0,1 V) yalnızca ≈ ${fmt(0.1 * K2.ic * 1000, 1)} mW harcardı.`],
          answer: `P ≈ ${fmt(K2.p * 1000, 0)} mW; sınırın çok altında.`,
          verify: [[K2.p * 1000, 43.06, 0.01]],
        },
        {
          kind: 'yorum', diff: 2,
          q: `Bir öğrenci V_CE = ${fmt(K6.vce, 2)} V, I_C = ${fmt(K6.ic * 1000, 1)} mA, I_B = ${fmt(K6.ib * 1000, 2)} mA ölçüp “bu transistörün β’sı ${fmt(K6.ratio, 0)}” diyor. Bu sonucu yorumla.`,
          solution: [`V_CE yalnızca ${fmt(K6.vce, 2)} V: transistör **doyumda**.`, 'Doyumda I_C’yi β değil yük (R_C ve kaynak) belirler; baz akımı arttırılsa bile I_C değişmez.', `Bu yüzden ${fmt(K6.ratio, 0)} oranı β’yı değil, “zorlanmış” bir kazancı gösterir; gerçek β bundan büyüktür.`, 'β’yı ölçmek için R_B büyütülüp transistör aktif bölgeye (V_CE belirgin biçimde 0,3 V’un üstüne) alınmalı ve oran orada hesaplanmalıdır.'],
          answer: 'Yanlış: transistör doyumda, oran β’yı göstermez. β aktif bölgede ölçülmeli.',
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Aktif bölgede çalışan bir devreyi tek bir β değerine göre tasarlamak neden risklidir? Anahtar ve yükselteç tasarımında bu sorun nasıl aşılır?',
          solution: ['β aynı tip transistörler arasında bile çok farklıdır (BC547’de 110–800), sıcaklıkla ve akımla da değişir.', 'Aktif bölgede I_C = β·I_B olduğundan β’daki değişim doğrudan I_C’yi ve V_CE’yi değiştirir: aynı devre bir transistörle düzgün, öbürüyle doyumda ya da sönük çalışabilir.', 'Anahtarlarda: baz akımı β_min’e göre 3–10 kat fazla verilerek transistör her durumda doyuma sokulur; akımı yük belirler.', 'Yükselteçlerde: emiter direnci ve geri besleme kullanılarak kazancı β yerine dirençlerin belirlemesi sağlanır.'],
          answer: 'β çok değişken; anahtarda bol baz akımıyla doyum, yükselteçte geri besleme ile β bağımlılığı giderilir.',
        },
        {
          kind: 'turetme', diff: 3,
          q: 'I_E = I_C + I_B ve α = I_C / I_E tanımlarından β = α / (1 − α) olduğunu türet. β’nın α’ya duyarlılığını (dβ/dα) bul ve α = 0,99 için yorumla.',
          solution: ['I_B = I_E − I_C. Pay ve paydayı I_E’ye böl: β = I_C / I_B = (I_C/I_E) / (1 − I_C/I_E) = α / (1 − α).', 'Türev: dβ/dα = [(1 − α) + α] / (1 − α)² = 1 / (1 − α)².', 'α = 0,99 için dβ/dα = 1 / 0,01² = 10 000.', 'Yorum: α yalnızca 0,001 değişse β ≈ 10 değişir (α = 0,991 → β ≈ 110). Baz kalınlığındaki küçük üretim farkları bu yüzden β’yı çok geniş bir aralığa yayar.'],
          answer: 'β = α/(1−α), dβ/dα = 1/(1−α)²; α = 0,99’da 10 000: β çok duyarlı.',
          verify: [[0.991 / 0.009, 110.1, 0.01]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: `${K7.V} V, R_C = ${K7.RC} Ω olan ortak emiterli bir devrede, β = ${BETA} için V_CE ≈ ${fmt(K7.vce, 1)} V (beslemenin yarısı) olacak şekilde R_B’yi seç. Sonra aynı R_B ile β = ${K7.bLow} olan bir transistör takılırsa ne olacağını hesapla ve bu tasarımı değerlendir.`,
          solution: [`Hedef I_C = (${K7.V} − ${fmt(K7.vce, 1)}) / ${K7.RC} ≈ ${fmt(K7.ic * 1000, 2)} mA ⇒ I_B = ${fmt(K7.ic * 1000, 2)} mA / ${BETA} ≈ ${fmt(K7.ib * 1e6, 1)} µA.`, `R_B = (${K7.V} − 0,7) / ${fmt(K7.ib * 1e6, 1)} µA ≈ ${fmt(K7.rb / 1000, 0)} kΩ → standart ${ohm(K7.std)}: I_C ≈ ${fmt(K7.icS * 1000, 2)} mA, V_CE ≈ ${fmt(K7.vceS, 2)} V.`, `β = ${K7.bLow} ile: I_C ≈ ${fmt(K7.icL * 1000, 2)} mA, V_CE ≈ ${fmt(K7.vceL, 2)} V: çalışma noktası belirgin biçimde kaydı.`, 'Değerlendirme: bu “sabit baz akımlı” öngerilim β’ya çok bağımlıdır. Daha kararlı bir tasarım için emiter direnci ve gerilim bölücülü baz beslemesi kullanılır (geri besleme).'],
          answer: `R_B ≈ ${fmt(K7.rb / 1000, 0)} kΩ → ${ohm(K7.std)} (V_CE ≈ ${fmt(K7.vceS, 2)} V); β = ${K7.bLow} ile V_CE ≈ ${fmt(K7.vceL, 2)} V’a kayar.`,
          verify: [[K7.rb / 1000, 216.7, 0.01], [K7.vceL, 6.34, 0.01]],
        },
        {
          kind: 'hesap', diff: 3,
          q: `${K8.V} V, R_B = ${ohm(K8.RB)} sabit kalırken R_C ${K8.RC} Ω yapılıyor. Transistör hangi bölgededir? I_C ve V_CE yaklaşık nedir?`,
          solution: [`β · I_B = ${BETA} × (${K8.V} − 0,7) / ${ohm(K8.RB)} ≈ ${fmt(K8.bib * 1000, 2)} mA.`, `Yükün izin verdiği en büyük akım: (${K8.V} − ${fmt(VCES, 1)}) / ${K8.RC} ≈ ${fmt(K8.icSat * 1000, 2)} mA.`, `${fmt(K8.bib * 1000, 2)} > ${fmt(K8.icSat * 1000, 2)} ⇒ **doyum**: I_C ≈ ${fmt(K8.icSat * 1000, 2)} mA, V_CE ≈ 0,1–0,2 V.`, 'R_C büyüdükçe doyum daha küçük baz akımında başlar: baz direnci değişmediği hâlde transistör aktif bölgeden doyuma geçti.'],
          answer: `Doyum; I_C ≈ ${fmt(K8.icSat * 1000, 1)} mA, V_CE ≈ 0,1–0,2 V`,
          verify: [[K8.icSat * 1000, 4.045, 0.01]],
        },
      ],
    },

    // ================================================================ 4.3
    {
      id: 'l4-motor',
      intro: [
        { h: 'Büyük yükleri sürmek' },
        { p: 'Motorlar ve röleler yüzlerce mA ile birkaç A çeker; küçük sinyal transistörü (BC547, ~100 mA) yetmez. İki seçenek vardır: **Darlington** (TIP120) ve **MOSFET** (IRLZ44N gibi).' },
        { list: ['**Darlington:** birinci transistörün emiter akımı ikincinin baz akımıdır; kazançlar çarpılır (β ≈ β₁·β₂, TIP120’de ~1000). Bedeli: iki eklem yüzünden V_BE ≈ 1,4 V ve doyumda V_CE ≈ 0,8–2 V.', '**MOSFET:** gerilimle kontrol edilir. Gate (G) ince bir oksitle yalıtılmıştır, DC’de gate akımı yok denecek kadar azdır. V_GS eşik gerilimini (V_th) aştıkça drain–source kanalı açılır ve R_DS(on) küçülür. “Mantık seviyeli” parçalar (IRLZ44N) 4,5–5 V gate gerilimiyle tam iletir; 3,3 V’ta da açılır ama R_DS belirgin büyür.'] },
        { formula: 'P_BJT = V_CE · I        P_MOSFET = I² · R_DS(on)', where: 'Bu bankada MOSFET hesaplarında simülatördeki IRLZ44N modeli kullanılır: küçük V_DS için R_DS ≈ 1 / (k · (V_GS − V_th)), k = 10 A/V², V_th = 2 V. Gerçek parçada değerleri datasheet’ten oku.' },
        { table: { head: ['Özellik', 'Darlington (TIP120)', 'MOSFET (IRLZ44N)'], rows: [['Kontrol', 'Baz akımı (mA)', 'Gate gerilimi (DC akım ≈ 0)'], ['İletim kaybı', 'V_CE(sat) · I', 'I² · R_DS(on)'], ['Baz/gate direnci', 'R_B = (V − 1,4) / I_B', 'Seri 100–220 Ω, GND’ye 10–100 kΩ']] } },
        { h: 'Serbest geçiş diyotu' },
        { p: 'Motor ve röle bobinleri endüktiftir. Transistör kapanınca bobin akımı aniden kesilmeye çalışır ve V = L·dI/dt ile **yüzlerce voltluk** bir darbe oluşur. Bobine **ters paralel** bağlanan diyot (katot + tarafta) normalde ters kutupludur; kapanma anında iletip bobin akımına bir yol açar ve darbeyi söndürür.' },
        { box: 'warn', text: 'Diyotu ters takmak (katot transistör tarafında) kaynağı doğrudan kısa devre eder. MOSFET’in gate’ini boşta bırakmak da onu yarı açık bırakabilir: gate’i 10–100 kΩ ile GND’ye çek.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Bir motoru sürmek için neden BC547 yerine Darlington (TIP120) ya da MOSFET kullanırız? Darlington’ın avantajını ve bedelini açıkla.',
          solution: ['Motorlar yüzlerce mA – birkaç A çeker; BC547 en fazla ~100 mA taşır ve β’sı bu akımı küçük bir baz akımıyla sağlamaya yetmez.', 'Darlington iki transistörü art arda bağlar; kazançlar çarpılır (β ≈ 1000+) ve 5 A’e kadar akım taşır. Böylece mikrodenetleyici pininin birkaç mA’i motoru sürmeye yeter.', 'Bedeli: iki baz–emiter eklemi yüzünden V_BE ≈ 1,4 V; doyumda V_CE daha büyüktür (~1 V ve üstü), bu yüzden daha çok ısınır.'],
          answer: 'Büyük akım ve kazanç gerekir; Darlington β ≈ β₁·β₂ verir ama V_BE ≈ 1,4 V ve V_CE(sat) büyüktür.',
        },
        {
          kind: 'hesap', diff: 1,
          q: `Bir Darlington çiftinde β₁ = ${M1.b1}, β₂ = ${M1.b2}. Yaklaşık ve tam akım kazancı kaçtır?`,
          solution: [`Yaklaşık: β ≈ β₁ · β₂ = ${M1.b1} × ${M1.b2} = ${M1.approx}.`, `Tam: β = β₁·β₂ + β₁ + β₂ = ${M1.approx} + ${M1.b1} + ${M1.b2} = ${M1.exact}.`],
          answer: `≈ ${M1.approx} (tam ${M1.exact})`,
          verify: [[M1.exact, 1065, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: `TIP120’nin bazı ${M2.vpin} V’luk bir pinden ${ohm(M2.RB)} ile sürülüyor. Baz akımı kaç mA? β = ${M2.beta} ile en fazla ne kadar kollektör akımı sağlanabilir?`,
          solution: [`Darlington’da ~1,4 V çıkarılır: I_B = (${M2.vpin} − 1,4) / ${M2.RB} = ${fmt(M2.ib * 1000, 1)} mA.`, `β · I_B = ${M2.beta} × ${fmt(M2.ib * 1000, 1)} mA = ${fmt(M2.cap, 1)} A.`],
          answer: `I_B = ${fmt(M2.ib * 1000, 1)} mA; ≈ ${fmt(M2.cap, 1)} A’e kadar`,
          verify: [[M2.ib * 1000, 3.6, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `${M3.V} V, ${M3.Rm} Ω sargı dirençli motor TIP120 ile sürülüyor; gerçek parçada doyum gerilimi ≈ ${fmt(M3.vce, 1)} V. Motor akımını ve TIP120’de harcanan gücü bul.`,
          solution: [`I = (${M3.V} − ${fmt(M3.vce, 1)}) / ${M3.Rm} = ${fmt(M3.I, 2)} A.`, `P = V_CE · I = ${fmt(M3.vce, 1)} × ${fmt(M3.I, 2)} ≈ ${fmt(M3.P, 2)} W.`, 'TO-220 kılıf soğutucusuz ~1–2 W’a dayanır; bu değer sınırın altında ama gövde belirgin biçimde ısınır.'],
          answer: `I ≈ ${fmt(M3.I, 2)} A, P ≈ ${fmt(M3.P, 2)} W`,
          verify: [[M3.P, 0.648, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Aynı motoru (~${fmt(M4.I, 1)} A) IRLZ44N ile ${M4.vgs} V gate gerilimiyle sürüyorsun. Modeldeki R_DS(on) ve MOSFET’te harcanan güç nedir?`,
          given: ['R_DS ≈ 1 / (k · (V_GS − V_th)), k = 10 A/V², V_th = 2 V'],
          solution: [`R_DS = 1 / (10 × (${M4.vgs} − 2)) ≈ ${fmt(M4.r * 1000, 1)} mΩ.`, `P = I² · R = ${fmt(M4.I, 1)}² × ${fmt(M4.r, 4)} ≈ ${fmt(M4.P * 1000, 0)} mW.`, `TIP120’deki ~${fmt(M3.P, 2)} W ile karşılaştır: MOSFET onlarca kat az ısınır.`],
          answer: `R_DS ≈ ${fmt(M4.r * 1000, 1)} mΩ, P ≈ ${fmt(M4.P * 1000, 0)} mW`,
          verify: [[M4.P, 0.36 / 30, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `IRLZ44N bu kez ${fmt(M5.vgs, 1)} V’luk bir pinle sürülüyor ve ${M5.I} A taşıyor. Modeldeki R_DS ve güç kaybı ne olur? 5 V sürüşle karşılaştır.`,
          solution: [`R_DS = 1 / (10 × (${fmt(M5.vgs, 1)} − 2)) = 1 / 13 ≈ ${fmt(M5.r * 1000, 1)} mΩ.`, `P = ${M5.I}² × ${fmt(M5.r, 4)} ≈ ${fmt(M5.P, 2)} W.`, `5 V’ta R_DS ≈ ${fmt(rOn(NM.k, NM.vth, 5) * 1000, 1)} mΩ olurdu; ${M5.I} A’de ≈ ${fmt(M5.I ** 2 * rOn(NM.k, NM.vth, 5), 2)} W. Gate gerilimi eşiğe yaklaştıkça direnç ve ısı artar.`],
          answer: `R_DS ≈ ${fmt(M5.r * 1000, 0)} mΩ, P ≈ ${fmt(M5.P, 2)} W (5 V’ta ≈ ${fmt(M5.I ** 2 * rOn(NM.k, NM.vth, 5), 2)} W)`,
          verify: [[M5.P, 9 / 13, 0.001]],
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Serbest geçiş diyotu motora nasıl bağlanır? Normal çalışmada ve transistör kapandığı anda ne yapar? Ters takılırsa ne olur?',
          solution: ['Diyot motora ters paralel bağlanır: katot + besleme tarafına, anot transistörün kollektörüne (motorun alt ucu).', 'Normal çalışmada katot anottan yüksektir; diyot ters kutupludur ve akım taşımaz.', 'Transistör kapanınca bobin akımı sürmek ister; bobinin alt ucundaki gerilim beslemenin üstüne çıkar, diyot iletir ve akım motor–diyot halkasında dolaşıp dirençlerde ısıya dönüşerek söner. Kollektör gerilimi besleme + ~0,7 V ile sınırlanır.', 'Ters takılırsa (katot transistör tarafında) transistör iletince diyot + beslemeyi doğrudan GND’ye kısa devre eder; diyot ve transistör yanabilir.'],
          answer: 'Ters paralel, katot +’da; normalde iletmez, kapanmada bobin akımına yol açar. Ters takılırsa kısa devre.',
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Bir öğrenci IRF540N’i (V_th 2–4 V arası, R_DS(on) datasheet’te yalnız V_GS = 10 V için verilmiş) 3,3 V’luk bir pine bağlıyor; motor dönmüyor. 5 V’luk bir kartla denediğinde motor yavaş dönüyor ve MOSFET çok ısınıyor. Gözlemleri yorumla.',
          solution: ['3,3 V, IRF540N’in eşik aralığının (2–4 V) içinde ya da altında: kanal ya hiç açılmaz ya da ancak birkaç mA geçirir; motor dönmez.', '5 V eşiğin biraz üstünde ama datasheet’teki 10 V’un çok altında: kanal zayıf açılır, R_DS büyüktür. Motor akımının bir kısmı geçer (yavaş döner) ve MOSFET üzerinde büyük bir gerilim kalır.', 'Kayıp P = I² · R_DS (ya da V_DS · I) büyür: MOSFET çok ısınır.', 'Çözüm: “mantık seviyeli” (IRLZ44N gibi, R_DS(on) V_GS = 4,5 V ya da altında verilen) bir MOSFET seçmek ya da gate’i 10 V ile süren bir sürücü kullanmak.'],
          answer: 'Gate gerilimi eşiğe çok yakın/altında: kanal açılmıyor ya da yarı açık. Mantık seviyeli MOSFET kullan.',
        },
        {
          kind: 'hesap', diff: 3,
          q: `Endüktansı ${fmt(M6.L * 1000, 0)} mH olan bir motor sargısından ${fmt(M6.I, 1)} A akarken transistör akımı ${fmt(M6.dt * 1e6, 0)} µs’de kesiyor. Diyot yoksa indüklenen gerilim kabaca kaç volt olurdu? Diyot varken kollektör gerilimi neyle sınırlanır?`,
          solution: [`dI/dt ≈ ${fmt(M6.I, 1)} A / ${fmt(M6.dt * 1e6, 0)} µs = ${fmt(M6.I / M6.dt / 1e6, 1)} · 10⁶ A/s.`, `V = L · dI/dt ≈ ${fmt(M6.L, 2)} × ${fmt(M6.I / M6.dt / 1e6, 1)} · 10⁶ = ${fmt(M6.V, 0)} V.`, 'Gerçekte bu gerilime ulaşılmaz: transistörün kırılma gerilimi (TIP120’de 60 V) çok daha önce aşılır ve parça zarar görür.', 'Diyot varken kollektör gerilimi besleme + diyot gerilimi (12 + ~0,7 ≈ 12,7 V) ile sınırlanır.'],
          answer: `≈ ${fmt(M6.V, 0)} V (kuramsal); diyotla ≈ 12,7 V’a sınırlanır.`,
          verify: [[M6.V, 10000, 0.001]],
        },
        {
          kind: 'turetme', diff: 3,
          q: 'Darlington çiftinin tam akım kazancının β = β₁β₂ + β₁ + β₂ olduğunu türet. (İki kollektör birleşik; birinci transistörün emiter akımı ikincinin baz akımıdır.)',
          solution: ['Girişteki baz akımı I_B olsun. Birinci transistör: I_C1 = β₁ · I_B, I_E1 = (β₁ + 1) · I_B.', 'İkinci transistörün bazına I_E1 girer: I_C2 = β₂ · I_E1 = β₂ (β₁ + 1) · I_B.', 'Kollektörler birleşik olduğu için toplam: I_C = I_C1 + I_C2 = [β₁ + β₂(β₁ + 1)] · I_B.', 'Düzenle: β = I_C / I_B = β₁β₂ + β₁ + β₂.', 'β₁, β₂ ≫ 1 olduğunda β ≈ β₁β₂; örneğin 40 ve 25 için 1000 yerine 1065 (≈ %6 fark).'],
          answer: 'I_C = β₁I_B + β₂(β₁+1)I_B ⇒ β = β₁β₂ + β₁ + β₂ ≈ β₁β₂.',
          verify: [[40 * 25 + 40 + 25, M1.exact, 0.001]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: `Bir Arduino’nun (5 V pin) ${M7.V} V, ${fmt(M7.I, 1)} A çeken bir sulama pompasını açıp kapatması gerekiyor. TIP120 (doyumda ~${fmt(M7.vceD, 1)} V) ile IRLZ44N (modelde 5 V’ta R_DS ≈ ${fmt(M7.r * 1000, 1)} mΩ) arasında seçim yap; kayıpları hesapla ve devrenin tamamını (sürüş, koruma) tasarla.`,
          solution: [`TIP120: P = ${fmt(M7.vceD, 1)} × ${fmt(M7.I, 1)} = ${fmt(M7.pD, 2)} W: soğutucusuz TO-220 için sınırda, soğutucu gerekir. Baz akımı için en az ${fmt((M7.I / 1000) * 1000, 1)} mA × pay gerekir.`, `IRLZ44N: P = ${fmt(M7.I, 1)}² × ${fmt(M7.r, 4)} ≈ ${fmt(M7.pM * 1000, 0)} mW: soğutucu gerekmez, gate akımı DC’de ≈ 0.`, 'Seçim: IRLZ44N. Bağlantı: +12 V → pompa → drain; source → GND; pin → 100–220 Ω → gate; gate → 100 kΩ → GND (açılışta ve pin boştayken kapalı tutar).', 'Pompaya ters paralel serbest geçiş diyotu (katot +12 V’ta; 1N4007 ya da hızlı bir Schottky).', 'Arduino GND’si ile 12 V kaynağın GND’si ortak olmalı; pompa akımı kalın kablolarla ve Arduino’nun GND pininden geçmeyecek şekilde dönmeli.'],
          answer: `IRLZ44N (≈ ${fmt(M7.pM * 1000, 0)} mW kayıp) TIP120’ye (≈ ${fmt(M7.pD, 2)} W) üstün; gate dirençleri + pull-down + serbest geçiş diyotu ile.`,
          verify: [[M7.pD, 2.25, 0.001], [M7.pM, 0.075, 0.01]],
        },
        {
          kind: 'hesap', diff: 3,
          q: `TIP120 ile ${M8.I} A’lik bir yük ${M8.vpin} V’luk bir pinden sürülecek. β_min = ${M8.bmin} ve ${M8.k} kat pay ile baz direncini hesapla, E12’den seç ve pin akımını bul.`,
          solution: [`I_B = ${M8.k} × ${M8.I} A / ${M8.bmin} = ${fmt(M8.ib * 1000, 0)} mA.`, `R_B = (${M8.vpin} − 1,4) / ${fmt(M8.ib * 1000, 0)} mA = ${fmt(M8.rb, 0)} Ω → küçük tarafa: ${ohm(M8.std)}.`, `Pin akımı: (${M8.vpin} − 1,4) / ${M8.std} ≈ ${fmt(M8.ipin * 1000, 2)} mA; pin sınırının (~20 mA) altında.`, 'V_BE’yi 0,7 V alsaydık R_B ≈ 717 Ω çıkardı ve baz akımı hedefin altında kalırdı: Darlington’da 1,4 V kullanmak önemlidir.'],
          answer: `R_B = ${fmt(M8.rb, 0)} Ω → ${ohm(M8.std)}; pin akımı ≈ ${fmt(M8.ipin * 1000, 1)} mA`,
          verify: [[M8.rb, 600, 0.001]],
        },
      ],
    },

    // ================================================================ 4.4
    {
      id: 'l4-regulator',
      intro: [
        { h: 'Sabit besleme' },
        { p: 'Piller boşaldıkça, adaptörler yüklendikçe gerilimleri değişir; mikrodenetleyiciler ise sabit 5 V ya da 3,3 V ister. **Regülatör**, daha yüksek ve değişken bir girişten sabit bir çıkış üretir. Doğrusal regülatörde çıkış bir referansla karşılaştırılır ve aradaki fark bir **seri transistör** üzerinde ısıya çevrilir.' },
        { table: { head: ['Tür', 'Çıkış', 'Not'], rows: [['Zener + direnç', 'V_Z (ör. 5,1 V)', 'Basit, küçük akımlar; dirençte ve zenerde kayıp'], ['7805', 'Sabit 5 V', 'Giriş ≥ ~7 V (düşme ~2 V), ~1 A’e kadar'], ['AMS1117-3.3 (LDO)', 'Sabit 3,3 V', 'Düşme ~1,1 V'], ['LM317', 'Ayarlı 1,25–37 V', 'V_out = 1,25·(1 + R2/R1)']] } },
        { formula: 'P_kayıp = (V_giriş − V_çıkış) · I_yük        η ≈ V_çıkış / V_giriş', where: '**Düşme (dropout) gerilimi:** regülasyon için gereken en küçük V_giriş − V_çıkış farkı. Giriş bunun altına inerse çıkış girişi izleyerek düşer.' },
        { formula: 'Zener: R = (V_giriş − V_Z) / (I_yük + I_Z(min))        LM317: V_out = 1,25 · (1 + R2/R1)', where: 'Zener direncinde standart değer **küçük** tarafa yuvarlanır (zener akımı biraz artar). LM317’de R1 OUT–ADJ arasına (genellikle 240 Ω), R2 ADJ–GND arasına bağlanır.' },
        { box: 'tip', text: 'Verim önemliyse (pilli cihazlar, büyük akım, büyük gerilim farkı) **anahtarlamalı (buck)** dönüştürücü kullanılır: fazlayı ısıya çevirmek yerine bobin ve hızlı anahtarlamayla dönüştürür; verimi %85–95’e ulaşır.' },
        { box: 'mistake', text: 'Bacak sırasını tahmin etmek (7805: GİRİŞ–GND–ÇIKIŞ; LM317: ADJ–OUT–IN), ısıyı hesaba katmamak (12 V → 5 V, 0,5 A = 3,5 W, soğutucu şart) ve pil boşaldıkça düşme gerilimini unutmak.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Gerilim regülatörü ne işe yarar? Doğrusal bir regülatör çıkışı nasıl sabit tutar ve fazla gerilim nereye gider?',
          solution: ['Regülatör, değişken ve daha yüksek bir giriş geriliminden sabit bir çıkış gerilimi üretir; böylece pil boşalsa ya da yük değişse de devre aynı gerilimi görür.', 'İçeride çıkış (bir bölücüyle küçültülerek) sabit bir referansla karşılaştırılır; fark büyürse seri transistör biraz daha açılır, küçülürse kısılır: sürekli ayarlanan bir direnç gibidir.', 'Giriş ile çıkış arasındaki fark bu seri transistörün üzerinde kalır ve (V_giriş − V_çıkış) · I kadar güç **ısıya** dönüşür.'],
          answer: 'Sabit çıkış üretir; seri transistör farkı üstlenir ve fark × akım kadar ısı harcar.',
        },
        {
          kind: 'hesap', diff: 1,
          q: `Uygulamadaki 7805, ${R1.vin} V girişten ${R1.vout} V verirken yük ${fmt(R1.I * 1000, 0)} mA çekiyor. Regülatörde kaç W ısı oluşur?`,
          solution: [`Regülatörün üzerinde kalan gerilim: ${R1.vin} − ${R1.vout} = ${R1.vin - R1.vout} V; yük akımının tamamı seri transistörden geçer.`, `P = (${R1.vin} − ${R1.vout}) × ${fmt(R1.I, 2)} = ${fmt(R1.P, 2)} W.`, 'Yük 1 A çekseydi kayıp 7 W olurdu: büyük bir soğutucu gerekirdi.'],
          answer: `P = ${fmt(R1.P, 2)} W`,
          verify: [[R1.P, 0.35, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: `LM317’de R1 = ${R2.r1} Ω, R2 = ${R2.r2} Ω. Çıkış gerilimi kaç volttur?`,
          solution: ['LM317 formülü: V_out = 1,25 · (1 + R2/R1).', `R2/R1 = ${R2.r2}/${R2.r1} = ${fmt(R2.r2 / R2.r1, 0)} ⇒ V_out = 1,25 × ${fmt(1 + R2.r2 / R2.r1, 0)} = ${fmt(R2.vout, 2)} V.`],
          answer: `V_out = ${fmt(R2.vout, 2)} V`,
          verify: [[R2.vout, 5, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `LM317 ile ${R3.target} V elde etmek istiyorsun (R1 = ${R3.r1} Ω). R2 ne olmalı? E12’de alt değer ile en yakın değer çıkışları ne verir, hangisini seçersin?`,
          solution: [`R2 = R1 · (V_out / 1,25 − 1) = ${R3.r1} × (${R3.target}/1,25 − 1) = ${fmt(R3.r2, 0)} Ω.`, `Alt E12 değeri ${ohm(R3.down)}: V_out = 1,25 × (1 + ${R3.down}/${R3.r1}) = ${fmt(R3.vDown, 2)} V (çok düşük).`, `En yakın E12 değeri ${ohm(R3.near)}: V_out = 1,25 × (1 + ${R3.near}/${R3.r1}) ≈ ${fmt(R3.vNear, 2)} V (hedefin %${fmt((R3.vNear / R3.target - 1) * 100, 1)} üstü).`, 'Burada “güvenli tarafa yuvarlama” kuralı yoktur; amaç hedefe en yakın gerilimdir: en yakın değer seçilir (ya da seri/trimpot ile ince ayar yapılır).'],
          answer: `R2 = ${fmt(R3.r2, 0)} Ω → ${ohm(R3.near)} (≈ ${fmt(R3.vNear, 2)} V)`,
          verify: [[R3.r2, 1488, 0.001], [R3.vNear, 9.0625, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `${R4.V} V’tan ${fmt(R4.vz, 1)} V’luk bir zenerle ${fmt(R4.il * 1000, 0)} mA çeken bir yükü besleyeceksin; zenerden en az ${fmt(R4.izmin * 1000, 0)} mA akmalı. Seri direnci hesapla ve seç; direncin ve zenerin gücünü bul.`,
          solution: [`Dirençten yük + zener akımı geçer: ${fmt(R4.il * 1000, 0)} + ${fmt(R4.izmin * 1000, 0)} = ${fmt((R4.il + R4.izmin) * 1000, 0)} mA.`, `R = (${R4.V} − ${fmt(R4.vz, 1)}) / ${fmt((R4.il + R4.izmin) * 1000, 0)} mA = ${fmt(R4.r, 0)} Ω → küçük tarafa: ${ohm(R4.std)}.`, `${ohm(R4.std)} ile toplam akım ${fmt(R4.itot * 1000, 2)} mA, zener akımı ${fmt(R4.iz * 1000, 2)} mA.`, `Direncin gücü: ${fmt(R4.V - R4.vz, 1)} × ${fmt(R4.itot * 1000, 2)} mA ≈ ${fmt(R4.pR * 1000, 0)} mW; zener: ${fmt(R4.vz, 1)} × ${fmt(R4.iz * 1000, 2)} mA ≈ ${fmt(R4.vz * R4.iz * 1000, 0)} mW.`],
          answer: `R = ${fmt(R4.r, 0)} Ω → ${ohm(R4.std)}; P_R ≈ ${fmt(R4.pR * 1000, 0)} mW, P_Z ≈ ${fmt(R4.vz * R4.iz * 1000, 0)} mW`,
          verify: [[R4.r, 276, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `7805 ${R5.vin} V girişten ${fmt(R5.I * 1000, 0)} mA’lik bir yükü besliyor. Kayıp ve verim nedir (regülatörün kendi tüketimini ihmal et)?`,
          solution: [`P_kayıp = (${R5.vin} − ${R5.vout}) × ${fmt(R5.I, 1)} = ${fmt(R5.P, 2)} W.`, `P_çıkış = ${R5.vout} × ${fmt(R5.I, 1)} = ${fmt(R5.vout * R5.I, 2)} W; P_giriş = ${R5.vin} × ${fmt(R5.I, 1)} = ${fmt(R5.vin * R5.I, 2)} W.`, `η = ${fmt(R5.vout * R5.I, 2)} / ${fmt(R5.vin * R5.I, 2)} = ${R5.vout}/${R5.vin} ≈ %${fmt(R5.eta * 100, 1)}.`],
          answer: `${fmt(R5.P, 2)} W kayıp, verim ≈ %${fmt(R5.eta * 100, 0)}`,
          verify: [[R5.eta, 0.4167, 0.01]],
        },
        {
          kind: 'yorum', diff: 2,
          q: '9 V’luk pille beslenen 7805’li bir devre başta sorunsuz çalışıyor; birkaç saat sonra mikrodenetleyici kendini sıfırlamaya başlıyor. Ölçümde pil 6,5 V, regülatör çıkışı 4,5 V. Ölçümleri yorumla ve çözüm öner.',
          solution: ['7805 düzgün regülasyon için girişin çıkıştan ~2 V yüksek olmasını, yani en az ~7 V ister (düşme gerilimi).', 'Pil 6,5 V’a inince bu koşul bozulmuş: çıkış girişi izleyerek ~6,5 − 2 = 4,5 V’a düşmüş.', 'Mikrodenetleyici 4,5 V’ta (özellikle anlık akım artışlarında) besleme eşiğinin altına inip kendini sıfırlıyor (brown-out).', 'Çözüm: düşük düşmeli (LDO) bir 5 V regülatör, daha yüksek gerilimli bir pil paketi ya da verimli bir anahtarlamalı dönüştürücü kullanmak.'],
          answer: 'Giriş düşme sınırının (≈ 7 V) altında: regülasyon kayboldu. LDO ya da daha yüksek gerilimli besleme kullan.',
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Doğrusal regülatör ile anahtarlamalı (buck) dönüştürücüyü verim, ısı, gürültü ve karmaşıklık açısından karşılaştır. Hangisini ne zaman seçersin?',
          solution: ['Verim: doğrusal regülatörde η ≈ V_çıkış / V_giriş (12 → 5 V’ta ~%42); buck dönüştürücüde %85–95.', 'Isı: doğrusal regülatör farkı ısıya çevirir, büyük akım ve farkta soğutucu ister; buck çok az ısınır.', 'Gürültü: doğrusal regülatörün çıkışı temizdir; buck anahtarlama gürültüsü (dalgalanma) üretir ve filtre ister.', 'Karmaşıklık/maliyet: doğrusal regülatör tek parça + iki kondansatördür; buck bobin, diyot/anahtar ve dikkatli yerleşim ister (hazır modüller bunu kolaylaştırır).', 'Seçim: küçük akım ve küçük gerilim farkında ya da hassas analog devrede doğrusal; pilli cihazda, büyük akımda ya da büyük farkta buck.'],
          answer: 'Doğrusal: basit, temiz ama verimsiz. Buck: verimli ama gürültülü ve karmaşık; büyük fark/akımda buck seç.',
        },
        {
          kind: 'hesap', diff: 3,
          q: `Soğutucusuz bir 7805’in en fazla ${fmt(R6.pmax, 1)} W harcamasına izin veriyorsun. ${R6.vin} V girişte en fazla kaç mA yük çekebilirsin? Zenerli devrede (önceki soru) yük çıkarılırsa zener kaç mW harcar?`,
          solution: [`I_max = P_max / (V_giriş − V_çıkış) = ${fmt(R6.pmax, 1)} / (${R6.vin} − ${R6.vout}) ≈ ${fmt(R6.imax * 1000, 0)} mA.`, `Zenerli devrede yük ayrılınca dirençten geçen akımın tamamı (${fmt(R4.itot * 1000, 2)} mA) zenerden akar.`, `P_Z = ${fmt(R4.vz, 1)} × ${fmt(R4.itot * 1000, 2)} mA ≈ ${fmt(R4.pZ0 * 1000, 0)} mW: zenerin gücü bu en kötü duruma göre seçilmeli (ör. 500 mW’lık zener yeter).`],
          answer: `≈ ${fmt(R6.imax * 1000, 0)} mA; yüksüz zener ≈ ${fmt(R4.pZ0 * 1000, 0)} mW`,
          verify: [[R6.imax * 1000, 214.3, 0.01], [R4.pZ0 * 1000, 130.3, 0.01]],
        },
        {
          kind: 'turetme', diff: 3,
          q: `LM317 OUT ile ADJ arasında sabit 1,25 V referans tutar. R1 (OUT–ADJ) ve R2 (ADJ–GND) ile V_out = 1,25·(1 + R2/R1) + I_ADJ·R2 olduğunu türet. I_ADJ ≈ ${fmt(R8.iadj * 1e6, 0)} µA iken R1 = ${R8.r1} Ω, R2 = ${R8.r2} Ω için ihmal edilen terimin büyüklüğünü bul.`,
          solution: ['R1 üzerinde sabit 1,25 V vardır ⇒ R1’den I₁ = 1,25 / R1 akım akar.', 'Bu akım ve ADJ pininden çıkan küçük I_ADJ birlikte R2’den GND’ye akar: V_R2 = (I₁ + I_ADJ) · R2.', 'V_out = V_R1 + V_R2 = 1,25 + (1,25/R1 + I_ADJ) · R2 = 1,25 · (1 + R2/R1) + I_ADJ · R2.', `Sayılar: I_ADJ · R2 = ${fmt(R8.iadj * 1e6, 0)} µA × ${R8.r2} Ω = ${fmt(R8.err * 1000, 0)} mV; ana terim ${fmt(1.25 * (1 + R8.r2 / R8.r1), 2)} V’un yalnızca %${fmt((R8.err / (1.25 * (1 + R8.r2 / R8.r1))) * 100, 2)}’i.`, 'R1’i küçük (240 Ω gibi) seçmek I₁’i (~5 mA) I_ADJ’ye göre büyük tutar; ihmal bu yüzden geçerlidir.'],
          answer: `V_out = 1,25(1 + R2/R1) + I_ADJ·R2; ek terim ≈ ${fmt(R8.err * 1000, 0)} mV (ihmal edilebilir).`,
          verify: [[R8.err * 1000, 36, 0.001]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: `İki seri Li-ion hücreyle (${fmt(R7.vmin, 1)}–${fmt(R7.vmax, 1)} V) ${fmt(R7.vout, 1)} V, ${fmt(R7.I * 1000, 0)} mA çeken bir cihaz besleyeceksin. Doğrusal bir LDO ile %${fmt(R7.buck * 100, 0)} verimli bir buck dönüştürücüyü kayıp ve pil ömrü açısından karşılaştır ve seçimini gerekçelendir.`,
          solution: [`LDO, en kötü durum (${fmt(R7.vmax, 1)} V): P = (${fmt(R7.vmax, 1)} − ${fmt(R7.vout, 1)}) × ${fmt(R7.I, 1)} ≈ ${fmt(R7.pLin, 2)} W; verim ≈ ${fmt(R7.vout, 1)}/${fmt(R7.vmax, 1)} ≈ %${fmt(R7.etaLin * 100, 0)}. Küçük bir kılıf için fazla ısı.`, `Buck: P_çıkış = ${fmt(R7.vout * R7.I, 2)} W; kayıp = P_çıkış · (1/η − 1) ≈ ${fmt(R7.pBuck * 1000, 0)} mW.`, 'Pil ömrü: LDO’da pilden çıkış akımı kadar (300 mA) akım çekilir; buck’ta pilden çekilen akım ≈ P_çıkış / (η · V_pil), yani ~130–185 mA. Buck pil ömrünü yaklaşık iki katına çıkarır.', `Düşme: LDO en düşük pil geriliminde de (${fmt(R7.vmin, 1)} V) rahatça çalışır; sorun düşme değil ısı ve verim.`, 'Seçim: buck dönüştürücü; gürültüye hassas analog bir bölüm varsa buck’ın ardından küçük bir LDO ile temizlenebilir.'],
          answer: `Buck: kayıp ≈ ${fmt(R7.pBuck * 1000, 0)} mW (LDO’da ≈ ${fmt(R7.pLin, 2)} W) ve pil ömrü ~2 kat.`,
          verify: [[R7.pLin, 1.53, 0.001], [R7.pBuck, 0.11, 0.01]],
        },
        {
          kind: 'devre', diff: 3,
          q: 'Bir 7805 devresinde çıkış 5 V yerine sürekli olarak girişin ~2 V altında (12 V girişte ~10 V) ölçülüyor ve regülatör çok ısınıyor. Bacakların yerleşimini düşünerek olası bağlantı hatasını bul ve doğru bağlantıyı yaz.',
          solution: ['7805’in bacakları ön yüzden soldan: 1 GİRİŞ, 2 GND, 3 ÇIKIŞ.', 'LM317’nin sırası farklıdır (ADJ, OUT, IN). Aynı TO-220 kılıfta olduklarından karıştırılmaları sık görülür; ayrıca GND bacağının boşta kalması da benzer belirti verir.', 'GND (2. bacak) bağlanmazsa regülatörün referansı “yüzer”; iç devre çıkışı referanslayamaz ve çıkış girişin yaklaşık bir düşme gerilimi altına kadar yükselir. Yük akımı × büyük fark nedeniyle regülatör ısınır.', 'Doğru bağlantı: GİRİŞ → kaynak + (girişte 0,33 µF), GND → ortak toprak, ÇIKIŞ → yük (çıkışta 0,1 µF). Düzeltmeden sonra çıkışta 5 V ölçülmeli.'],
          answer: 'GND bacağı bağlı değil (ya da bacaklar karışmış); 1 GİRİŞ – 2 GND – 3 ÇIKIŞ olarak bağla.',
        },
      ],
    },

    // ================================================================ 4.5
    {
      id: 'l4-opamp',
      intro: [
        { h: 'İşlemsel yükselteç' },
        { p: 'Op-amp’in iki girişi vardır: **evirmeyen (+)** ve **eviren (−)**. Çıkış, ikisi arasındaki farkı çok büyük bir **açık çevrim kazancıyla** (A ≈ 100 000) yükseltir: V_çıkış = A · (V+ − V−). Çıkış besleme sınırlarını aşamayacağı için, milivoltluk bir fark bile çıkışı bir sınıra “yapıştırır”.' },
        { formula: 'V+ > V− → çıkış ≈ üst sınır        V+ < V− → çıkış ≈ 0 V', where: 'Geri beslemesiz kullanım: **karşılaştırıcı**. LM358’in çıkışı 0 ile VCC − 1,5 V arasında salınır.' },
        { h: 'Gece lambası' },
        { p: 'Üstte 10 kΩ, altta LDR olan bölücünün orta noktası + girişe gider: V+ = V · R_LDR / (10 kΩ + R_LDR). Karanlıkta LDR büyür, V+ yükselir. Potansiyometre − girişe sabit bir **eşik** verir. V+ eşiği geçince çıkış yükselir ve LED yanar. Eşiği düşürmek lambayı daha aydınlıkta yakar.' },
        { formula: 'Evirmeyen yükselteç: G = 1 + R_f / R_g', where: 'Çıkıştan − girişe R_f, − girişten GND’ye R_g. Geri besleme op-amp’i V− ≈ V+ olacak noktaya getirir; kazancı dirençler belirler. Çıkış yine besleme sınırlarının içinde kalır.' },
        { table: { head: ['LM358 pin', 'Görevi'], rows: [['1 / 7', 'Çıkış 1 / 2'], ['2 / 6', 'Eviren giriş 1 / 2'], ['3 / 5', 'Evirmeyen giriş 1 / 2'], ['4', 'GND'], ['8', 'VCC (3–32 V)']] } },
        { box: 'tip', text: 'Eşiğe çok yakın, gürültülü bir girişte karşılaştırıcının çıkışı hızla gidip gelir. Çıkıştan + girişe küçük bir pozitif geri besleme (**histerezis**, Schmitt tetikleyici) açma ve kapama eşiklerini ayırır.' },
        { box: 'mistake', text: '+ ve − girişleri karıştırmak (lamba aydınlıkta yanar), çıkıştan doğrudan büyük yük sürmek (LM358 birkaç on mA verir; röle/motor için transistör gerekir) ve LM358 çıkışının VCC’ye kadar çıkacağını sanmak (5 V’ta HIGH ≈ 3,5 V).' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Op-amp’in + ve − girişleri nedir? Geri beslemesiz kullanımda (karşılaştırıcı) çıkışın neden hep bir sınırda olduğunu açıkla.',
          solution: ['+ evirmeyen, − eviren giriştir; çıkış ideal olarak A · (V+ − V−) olurdu.', 'A çok büyüktür (~100 000): 1 mV’luk bir fark bile 100 V’luk bir çıkış isterdi.', 'Çıkış besleme gerilimini aşamadığı için ya üst ya alt sınıra yapışır (doyum). Farkın büyüklüğü değil yalnızca işareti önemlidir: V+ > V− ise HIGH, değilse LOW.'],
          answer: 'Kazanç çok büyük olduğundan en küçük fark bile çıkışı sınıra götürür; işarete göre HIGH ya da LOW.',
        },
        {
          kind: 'hesap', diff: 1,
          q: `Gece lambasında ışık ${O1.lx} lx. LDR modeli R = 10 kΩ · (lx/10)^(−0,8), bölücü ${O1.V} V ve üstte ${O1.top / 1000} kΩ. V+ kaç volttur? Pot ortadayken (V− = 4,5 V) LED yanar mı?`,
          solution: [`R_LDR = 10 kΩ × (${O1.lx}/10)^(−0,8) ≈ ${fmt(O1.r, 0)} Ω.`, `V+ = ${O1.V} × ${fmt(O1.r, 0)} / (${O1.top} + ${fmt(O1.r, 0)}) ≈ ${fmt(O1.vp, 2)} V.`, `${fmt(O1.vp, 2)} V < 4,5 V ⇒ çıkış LOW, LED sönük.`],
          answer: `V+ ≈ ${fmt(O1.vp, 2)} V; LED sönük.`,
          verify: [[O1.vp, 0.5557, 0.01]],
        },
        {
          kind: 'hesap', diff: 1,
          q: `Pot, − girişe ${O2.vn} V verecek şekilde ayarlandı (${O2.V} V, üstte ${O2.top / 1000} kΩ, altta LDR). LED hangi LDR direncinde yanmaya başlar? Bu, yaklaşık kaç lükse karşılık gelir?`,
          solution: [`Eşik: ${O2.V} · R / (${O2.top / 1000} kΩ + R) = ${O2.vn} ⇒ R = ${O2.top / 1000} kΩ × ${O2.vn} / (${O2.V} − ${O2.vn}) = ${fmt(O2.r / 1000, 0)} kΩ.`, `LDR modelinden: lx = 10 × (R / 10 kΩ)^(−1/0,8) = 10 × ${fmt(O2.r / 10000, 0)}^(−1,25) ≈ ${fmt(O2.lux, 1)} lx.`, 'Eşik yükseldiği için lamba daha karanlıkta (pot ortadayken ~10 lx idi) yanmaya başlar.'],
          answer: `R_LDR = ${fmt(O2.r / 1000, 0)} kΩ (≈ ${fmt(O2.lux, 1)} lx)`,
          verify: [[O2.r, 20000, 0.001], [O2.lux, 4.204, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `LM358 (${O3.V} V besleme) ile evirmeyen yükselteç: R_f = ${O3.rf / 1000} kΩ, R_g = ${O3.rg / 1000} kΩ. Girişe ${fmt(O3.v1, 1)} V ve ${fmt(O3.v2, 1)} V verilirse çıkış ne olur?`,
          solution: [`G = 1 + ${O3.rf / 1000}/${O3.rg / 1000} = ${fmt(O3.G, 0)}.`, `${fmt(O3.v1, 1)} V: ${fmt(O3.G, 0)} × ${fmt(O3.v1, 1)} = ${fmt(O3.o1, 1)} V; tavanın (${O3.V} − 1,5 = ${fmt(O3.hi, 1)} V) altında, geçerli.`, `${fmt(O3.v2, 1)} V: ${fmt(O3.o2, 0)} V olmalıydı, ama çıkış ${fmt(O3.hi, 1)} V’u aşamaz: kırpılır.`],
          answer: `${fmt(O3.o1, 1)} V ve ~${fmt(O3.hi, 1)} V (kırpılmış)`,
          verify: [[O3.o1, 3.3, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Açık çevrim kazancı 100 000 olan bir op-amp’te V+ − V− = ${fmt(O4.d * 1000, 0)} mV. İdeal çıkış kaç volt olurdu, gerçekte ne olur (0–9 V besleme)?`,
          solution: [`İdeal: A · fark = 100 000 × ${fmt(O4.d, 3)} V = ${fmt(O4.out, 0)} V.`, 'Böyle bir gerilim mümkün değil; çıkış üst sınıra (LM358’de ~7,5 V) yapışır: HIGH.'],
          answer: `İdeal ${fmt(O4.out, 0)} V; gerçekte üst sınırda (HIGH).`,
          verify: [[O4.out, 200, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Gece lambasında LM358 çıkışı HIGH iken ≈ ${fmt(O5.hi, 1)} V. Çıkışta ${O5.R} Ω + beyaz LED (V_f ≈ ${fmt(O5.vf, 1)} V) var. LED akımı yaklaşık kaç mA’dir? Bu akım LM358 için uygun mu?`,
          solution: [`I = (${fmt(O5.hi, 1)} − ${fmt(O5.vf, 1)}) / ${O5.R} ≈ ${fmt(O5.I * 1000, 2)} mA.`, 'LM358 çıkışı birkaç on mA verebilir; ~9 mA güvenli. Gerçekte çıkışın iç direnci yüzünden HIGH seviyesi biraz düşer ve akım biraz daha az çıkar.'],
          answer: `≈ ${fmt(O5.I * 1000, 1)} mA; uygun.`,
          verify: [[O5.I * 1000, 9.362, 0.01]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Gece lambasını kuran bir öğrenci, LDR bölücüsünü − girişe, potu + girişe bağlamış. Lamba nasıl davranır? Gözlemi açıkla ve iki düzeltme yolu öner.',
          solution: ['Karar kuralı değişmez: V+ > V− ise çıkış HIGH.', 'Şimdi V+ sabit eşik, V− sensör gerilimi. Karanlıkta V− yükselir ve eşiği geçince V+ < V− olur: çıkış LOW, LED söner. Aydınlıkta V− düşük, çıkış HIGH: LED yanar. Lamba **ters** çalışır.', 'Düzeltme 1: bağlantıları değiştir (sensör + girişe, pot − girişe).', 'Düzeltme 2: bölücüde LDR ile 10 kΩ’un yerini değiştir; sensör gerilimi karanlıkta düşer ve − girişte doğru kararı verir.'],
          answer: 'Lamba ters çalışır (aydınlıkta yanar). Girişleri değiştir ya da LDR ile sabit direncin yerini değiştir.',
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Histerezis nedir? Gece lambasında ışık tam eşik civarındayken histerezis olmazsa ne olur, histerezis bunu nasıl önler?',
          solution: ['Işık eşik civarındayken V+ ile V− çok yakındır; küçük gürültüler (titreyen ışık, elektriksel gürültü) farkın işaretini sürekli değiştirir.', 'Histerezis yoksa çıkış hızla HIGH–LOW arasında gidip gelir: lamba titrer, röle sürülüyorsa “tıkırdar” ve kontakları aşınır.', 'Histerezis: çıkıştan + girişe bir direnç ile küçük bir **pozitif** geri besleme. Çıkış HIGH olunca eşik biraz kayar, LOW olunca öbür yöne kayar: açma ve kapama eşikleri ayrılır.', 'Böylece giriş, iki eşik arasındaki bant içinde gürültülü olsa da çıkış değişmez (Schmitt tetikleyici).'],
          answer: 'Açma ve kapama eşiklerini ayıran pozitif geri besleme; eşik civarındaki titremeyi önler.',
        },
        {
          kind: 'turetme', diff: 3,
          q: 'Evirmeyen yükselteçte çıkıştan − girişe R_f, − girişten GND’ye R_g bağlı; giriş + uca uygulanıyor. Op-amp’in sonlu kazancı A ile V_çıkış = A · (V+ − V−) yazarak kazancı türet; A → çok büyük iken G = 1 + R_f/R_g olduğunu göster.',
          solution: ['Geri besleme bölücüsü: V− = V_çıkış · R_g / (R_f + R_g) = β_g · V_çıkış (β_g = R_g / (R_f + R_g)).', 'V_çıkış = A · (V_giriş − β_g · V_çıkış) ⇒ V_çıkış · (1 + A·β_g) = A · V_giriş.', 'G = V_çıkış / V_giriş = A / (1 + A·β_g).', 'A ≫ 1/β_g ise G ≈ 1/β_g = (R_f + R_g)/R_g = 1 + R_f/R_g.', 'Örnek: R_f/R_g = 10 ve A = 100 000 için G = 100 000 / (1 + 100 000/11) ≈ 10,999: ideal 11’den farkı on binde bir mertebesinde; kazancı op-amp değil dirençler belirler.'],
          answer: 'G = A/(1 + A·R_g/(R_f+R_g)) → 1 + R_f/R_g (A büyükken).',
          verify: [[100000 / (1 + 100000 / 11), 11, 0.001]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: `LM358 karşılaştırıcısıyla ${O6.V} V’ta çalışan bir fan termostatı tasarla: sıcaklık ${O6.T} °C’u geçince çıkış HIGH olsun (fanı bir transistör sürecek). 10 kΩ NTC (B = 3950) ve 10 kΩ sabit direnç kullan. NTC’yi bölücünün hangi koluna, bölücüyü hangi girişe bağlarsın? Eşik kaç volt olmalı?`,
          solution: [`${O6.T} °C’ta NTC ≈ 10 kΩ · e^(3950·(1/${fmt(O6.T + 273.15, 2)} − 1/298,15)) ≈ ${fmt(O6.ntc / 1000, 2)} kΩ.`, 'Sıcaklık artınca NTC küçülür. Bölücü çıkışının sıcaklıkla **artması** için NTC üst kola, 10 kΩ alt kola konur ve orta nokta + girişe bağlanır.', `${O6.T} °C’ta V+ = ${O6.V} × 10 / (10 + ${fmt(O6.ntc / 1000, 2)}) ≈ ${fmt(O6.vNtcTop, 2)} V. − girişe pot ile bu eşik verilir.`, `Alternatif: NTC alt kolda ise çıkış sıcaklıkla azalır (${O6.T} °C’ta ≈ ${fmt(O6.vNtcBottom, 2)} V); o zaman bölücü − girişe, eşik + girişe bağlanır.`, 'Çıkış bir NPN/MOSFET üzerinden fanı sürer (fan için serbest geçiş diyotu); fanın eşik civarında açılıp kapanmaması için birkaç derecelik histerezis eklenir.'],
          answer: `NTC üstte, orta nokta + girişe; eşik (− giriş) ≈ ${fmt(O6.vNtcTop, 2)} V.`,
          verify: [[O6.ntc, 5301, 0.01], [O6.vNtcTop, 5.882, 0.01]],
        },
        {
          kind: 'hesap', diff: 3,
          q: `LM358 ${O7.V} V ile beslenen bir karşılaştırıcıda çıkışa kırmızı LED (${fmt(O7.vf, 1)} V) bağlanacak ve LED ${fmt(O7.I * 1000, 0)} mA ile yanacak. Çıkışın VCC’ye kadar çıktığını varsayan biri hangi direnci seçerdi, doğrusu nedir?`,
          solution: [`Yanlış varsayım (HIGH = ${O7.V} V): R = (${O7.V} − ${fmt(O7.vf, 1)}) / ${fmt(O7.I, 2)} = ${fmt((O7.V - O7.vf) / O7.I, 0)} Ω.`, `Doğrusu: HIGH ≈ ${O7.V} − 1,5 = ${fmt(O7.hi, 1)} V ⇒ R = (${fmt(O7.hi, 1)} − ${fmt(O7.vf, 1)}) / ${fmt(O7.I, 2)} = ${fmt(O7.R, 0)} Ω.`, `310 Ω kullanılsaydı akım (${fmt(O7.hi, 1)} − ${fmt(O7.vf, 1)}) / 310 ≈ ${fmt(((O7.hi - O7.vf) / 310) * 1000, 1)} mA olurdu: LED hedefin yarısıyla sönük yanardı.`, 'Standart değer: 150 Ω (≈ 10,7 mA) ya da 180 Ω (≈ 8,9 mA).'],
          answer: `${fmt(O7.R, 0)} Ω (150–180 Ω); 310 Ω LED’i yarı akımda bırakırdı.`,
          verify: [[O7.R, 160, 0.001]],
        },
      ],
    },

    // ================================================================ 4.6
    {
      id: 'l4-555',
      intro: [
        { h: '555’in içi' },
        { p: '555; üç eşit dirençli bir bölücü (⅓·VCC ve ⅔·VCC referansları), iki **karşılaştırıcı**, bir **flip-flop** (iki durumdan birini hatırlayan bellek hücresi) ve bir **deşarj transistörü** içerir. THR (6) ⅔·VCC’yi geçince flip-flop sıfırlanır (çıkış LOW, DIS GND’ye bağlanır); TRIG (2) ⅓·VCC’nin altına inince flip-flop kurulur (çıkış HIGH).' },
        { h: 'Astable (serbest çalışan) devre' },
        { steps: ['Kondansatör R1 + R2 üzerinden dolar; çıkış HIGH.', 'V_C = ⅔·VCC: çıkış LOW, DIS pini R1 ile R2’nin birleşim noktasını GND’ye çeker.', 'Kondansatör R2 üzerinden DIS’e boşalır.', 'V_C = ⅓·VCC: çıkış HIGH, döngü baştan.'] },
        { formula: 't_H = 0,693·(R1 + R2)·C    t_L = 0,693·R2·C    f ≈ 1,44 / ((R1 + 2·R2)·C)    D = (R1 + R2)/(R1 + 2·R2)', where: '0,693 = ln 2: her yarım periyotta kondansatörün hedefe kalan farkı yarıya iner. Doluluk oranı D her zaman %50’nin üstündedir; R1 ≪ R2 iken %50’ye yaklaşır.' },
        { fig: plot({ series: [{ pts: (() => { const p = []; const tH = 0.6931 * 48000 * 10e-6; const tL = 0.6931 * 47000 * 10e-6; let t = 0; for (let k = 0; k < 3; k++) { for (let i = 0; i <= 30; i++) { const s = (tH * i) / 30; p.push([t + s, 9 - 6 * Math.exp(-s / (48000 * 10e-6))]); } t += tH; for (let i = 0; i <= 30; i++) { const s = (tL * i) / 30; p.push([t + s, 6 * Math.exp(-s / (47000 * 10e-6))]); } t += tL; } return p; })(), label: 'V_C (V)' }], x0: 0, x1: 2, y0: 0, y1: 9, xlabel: 'Zaman (s)', ylabel: 'V_C (V)', hlines: [{ y: 6, label: '⅔·VCC' }, { y: 3, label: '⅓·VCC' }] }), caption: '9 V, R1 = 1 kΩ, R2 = 47 kΩ, C = 10 µF: kondansatör 3 V ile 6 V arasında gidip gelir.' },
        { table: { head: ['Pin', 'Adı', 'Astable devrede'], rows: [['1', 'GND', 'Toprak'], ['2', 'TRIG', 'Kondansatöre (6 ile birleşik)'], ['3', 'OUT', 'Çıkış'], ['4', 'RESET', 'VCC’ye'], ['5', 'CTRL', 'Boş ya da 10 nF ile GND’ye'], ['6', 'THR', 'Kondansatöre'], ['7', 'DIS', 'R1–R2 birleşimi'], ['8', 'VCC', '4,5–16 V']] } },
        { box: 'mistake', text: 'Birimleri karıştırmak (1 kΩ × 1 µF = 1 ms), RESET’i boşta bırakmak (gerçek 555’te devre rastgele durabilir) ve R2’yi sıfır yapmak (boşalma yolu kısa devre olur).' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: '555’in içinde hangi bloklar vardır? Astable devrede kondansatör gerilimi neden ⅓·VCC ile ⅔·VCC arasında gidip gelir?',
          solution: ['İçeride: üç eşit dirençli bölücü (⅓ ve ⅔·VCC referansları), iki karşılaştırıcı, bir flip-flop ve bir deşarj transistörü vardır.', 'THR ve TRIG birlikte kondansatöre bağlıdır. V_C ⅔·VCC’ye ulaşınca üst karşılaştırıcı flip-flop’u sıfırlar: çıkış LOW olur, deşarj transistörü açılır ve kondansatör boşalmaya başlar.', 'V_C ⅓·VCC’ye inince alt karşılaştırıcı flip-flop’u kurar: çıkış HIGH, deşarj kapanır ve kondansatör yeniden dolar.', 'Böylece gerilim iki eşik arasında hapsolur ve çıkış kare dalga olur.'],
          answer: 'Bölücü + 2 karşılaştırıcı + flip-flop + deşarj transistörü; eşiklerde flip-flop durum değiştirir.',
        },
        {
          kind: 'hesap', diff: 1,
          q: `Uygulamadaki flaşör: R1 = ${ohm(N1.R1)}, R2 = ${ohm(N1.R2)}, C = ${fmt(N1.C * 1e6, 0)} µF. Frekansı hesapla.`,
          solution: [`R1 + 2·R2 = ${N1.R1 / 1000} + ${(2 * N1.R2) / 1000} = ${(N1.R1 + 2 * N1.R2) / 1000} kΩ.`, `f = 1,44 / (${N1.R1 + 2 * N1.R2} Ω × ${fmt(N1.C, 5)} F) ≈ ${fmt(N1.f, 2)} Hz: saniyede ~1,5 kez.`],
          answer: `f ≈ ${fmt(N1.f, 2)} Hz`,
          verify: [[N1.f, 1 / (LN2 * (N1.R1 + 2 * N1.R2) * N1.C), 0.01]],
        },
        {
          kind: 'hesap', diff: 1,
          q: `Aynı devrede (R1 = ${ohm(N1.R1)}, R2 = ${ohm(N1.R2)}) doluluk oranı yüzde kaçtır? LED her seferinde ne kadar süre yanar?`,
          solution: [`D = (R1 + R2) / (R1 + 2·R2) = ${(N1.R1 + N1.R2) / 1000} / ${(N1.R1 + 2 * N1.R2) / 1000} ≈ %${fmt(N1.D * 100, 1)}.`, `t_H = 0,693 × ${(N1.R1 + N1.R2) / 1000} kΩ × ${fmt(N1.C * 1e6, 0)} µF ≈ ${fmt(N1.tH, 3)} s (LED çıkış HIGH iken yanar).`],
          answer: `D ≈ %${fmt(N1.D * 100, 1)}, t_H ≈ ${fmt(N1.tH, 2)} s`,
          verify: [[N1.D * 100, (48 / 95) * 100, 0.001], [N1.tH, 0.3327, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `R1 = ${ohm(N2.R1)}, R2 = ${ohm(N2.R2)}, C = ${fmt(N2.C * 1e6, 0)} µF olan bir astable devrede t_H, t_L, frekans ve doluluk oranını bul.`,
          solution: [`t_H = 0,693 × ${fmt((N2.R1 + N2.R2) / 1000, 1)} kΩ × ${fmt(N2.C * 1e6, 0)} µF ≈ ${fmt(N2.tH * 1000, 1)} ms.`, `t_L = 0,693 × ${fmt(N2.R2 / 1000, 0)} kΩ × ${fmt(N2.C * 1e6, 0)} µF ≈ ${fmt(N2.tL * 1000, 1)} ms.`, `T = ${fmt((N2.tH + N2.tL) * 1000, 1)} ms ⇒ f ≈ ${fmt(N2.f, 2)} Hz.`, `D = ${fmt(N2.tH * 1000, 1)} / ${fmt((N2.tH + N2.tL) * 1000, 1)} ≈ %${fmt(N2.D * 100, 1)}: R1, R2’ye göre küçük olmadığı için %50’den belirgin biçimde büyük.`],
          answer: `t_H ≈ ${fmt(N2.tH * 1000, 0)} ms, t_L ≈ ${fmt(N2.tL * 1000, 0)} ms, f ≈ ${fmt(N2.f, 2)} Hz, D ≈ %${fmt(N2.D * 100, 0)}`,
          verify: [[N2.f, 1.44 / ((N2.R1 + 2 * N2.R2) * N2.C), 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Uygulamada kondansatör ${fmt(N3.C * 1e6, 0)} µF, R2 de ${ohm(N3.R2)} yapılıyor (R1 = ${ohm(N3.R1)}). Yeni frekans ve doluluk oranı nedir?`,
          solution: [`R1 + 2·R2 = ${(N3.R1 + 2 * N3.R2) / 1000} kΩ.`, `f = 1,44 / (${N3.R1 + 2 * N3.R2} × ${fmt(N3.C, 6)}) ≈ ${fmt(N3.f, 2)} Hz.`, `D = ${(N3.R1 + N3.R2) / 1000} / ${(N3.R1 + 2 * N3.R2) / 1000} ≈ %${fmt(N3.D * 100, 1)}.`],
          answer: `f ≈ ${fmt(N3.f, 2)} Hz, D ≈ %${fmt(N3.D * 100, 1)}`,
          verify: [[N3.f, 3.117, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `C = ${fmt(N4.C * 1e6, 0)} µF ve R1 = ${ohm(N4.R1)} ile LED’in saniyede ${N4.f} kez yanıp sönmesini istiyorsun. R2’yi hesapla, E12’den seç ve gerçek frekansı bul.`,
          solution: [`R1 + 2·R2 = 1,44 / (f·C) = 1,44 / (${N4.f} × ${fmt(N4.C, 5)}) = ${fmt(1.44 / (N4.f * N4.C) / 1000, 0)} kΩ.`, `R2 = (${fmt(1.44 / (N4.f * N4.C) / 1000, 0)} − ${N4.R1 / 1000}) / 2 = ${fmt(N4.r2 / 1000, 1)} kΩ.`, `E12’de alt değer ${ohm(N4.std)}: f = 1,44 / ((${N4.R1 / 1000} + ${(2 * N4.std) / 1000}) kΩ × ${fmt(N4.C * 1e6, 0)} µF) ≈ ${fmt(N4.fNew, 3)} Hz.`, 'Tam 1 Hz için R2’ye seri küçük bir direnç ya da trimpot eklenir; elektrolitiğin ±%20 toleransı da frekansı kaydırır.'],
          answer: `R2 ≈ ${fmt(N4.r2 / 1000, 1)} kΩ → ${ohm(N4.std)}, f ≈ ${fmt(N4.fNew, 2)} Hz`,
          verify: [[N4.r2, 71500, 0.001], [N4.fNew, 1.051, 0.01]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Bir 555 flaşörün beslemesi 9 V’tan 6 V’a düşürülüyor. Bir öğrenci “gerilim azaldı, kondansatör daha yavaş dolar, frekans düşer” diyor. Bu yorumu değerlendir.',
          solution: ['Kondansatörün dolum hızı (V/s) gerçekten azalır, çünkü hedef gerilim (VCC) küçülmüştür.', 'Ama eşikler de VCC’nin kesirleridir (⅓ ve ⅔·VCC): kondansatörün katetmesi gereken gerilim aralığı da aynı oranda küçülür.', 'Süre denklemi t = R·C·ln 2’de VCC hiç yoktur: oranlar aynı kaldığı için dolma ve boşalma süreleri değişmez.', 'Sonuç: frekans pratikte değişmez; öğrencinin yorumu yanlıştır. (Yalnızca çıkış HIGH seviyesi ve LED akımı azalır.)'],
          answer: 'Yanlış: eşikler VCC ile orantılı olduğu için frekans pratikte değişmez.',
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Klasik 555 astable devresinde doluluk oranı neden %50’nin altına inemez? %50’nin altına inmek için devrede ne değiştirilir?',
          solution: ['Dolma yolu R1 + R2, boşalma yolu yalnız R2’dir.', 't_H ∝ (R1 + R2), t_L ∝ R2 ⇒ R1 > 0 olduğu sürece t_H > t_L, yani D > %50.', 'R1 sıfır yapılamaz: o zaman DIS transistörü boşalma anında VCC’yi doğrudan kısa devre eder.', 'Çözüm: R2’ye paralel bir diyot (anot R1–R2 birleşiminde, katot kondansatör tarafında). Dolma akımı diyottan geçer, t_H ∝ R1 olur; boşalma R2’den yapılır, t_L ∝ R2 olur. R1 < R2 seçilerek D < %50 elde edilir.'],
          answer: 't_H (R1 + R2) her zaman t_L’den (R2) uzun; R2’ye paralel diyotla dolma yolu ayrılır.',
        },
        {
          kind: 'turetme', diff: 3,
          q: 'RC devresinde kondansatör V_hedef’e doğru V_C(t) = V_hedef − (V_hedef − V_başlangıç)·e^(−t/τ) ile yaklaşır. 555 astable devresinde hem dolma (⅓ → ⅔·VCC, hedef VCC) hem boşalma (⅔ → ⅓·VCC, hedef 0) süresinin t = τ·ln 2 olduğunu türet ve f ≈ 1,44 / ((R1 + 2R2)·C) formülünü elde et.',
          solution: ['Dolma: V_başlangıç = ⅓·VCC, V_hedef = VCC. ⅔·VCC = VCC − ⅔·VCC·e^(−t/τ) ⇒ e^(−t/τ) = ½ ⇒ t = τ·ln 2.', 'Boşalma: V_başlangıç = ⅔·VCC, V_hedef = 0. ⅓·VCC = ⅔·VCC·e^(−t/τ) ⇒ e^(−t/τ) = ½ ⇒ t = τ·ln 2.', 'Dolmada τ = (R1 + R2)·C, boşalmada τ = R2·C: t_H = ln 2·(R1 + R2)·C, t_L = ln 2·R2·C.', 'T = t_H + t_L = ln 2·(R1 + 2R2)·C ⇒ f = 1 / (0,693·(R1 + 2R2)·C) ≈ 1,44 / ((R1 + 2R2)·C).', 'VCC sonuçta sadeleşir: frekans beslemeden bağımsızdır.'],
          answer: 'Her iki yarıda kalan fark yarıya iner: t = τ·ln 2 ⇒ f = 1/(ln 2·(R1+2R2)C) ≈ 1,44/((R1+2R2)C).',
          verify: [[1 / LN2, 1.4427, 0.001]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: `Bir 555 ile yaklaşık ${N5.f} Hz’lik, doluluk oranı %50’ye yakın bir ses üreteci tasarla (C = ${fmt(N5.C * 1e9, 0)} nF, R1 = ${ohm(N5.R1)}). R2’yi hesapla ve E12’den seç; frekansı ve doluluk oranını bul. Hoparlörü nasıl sürersin?`,
          solution: [`R1 + 2·R2 = 1,44 / (${N5.f} × ${fmt(N5.C * 1e9, 0)} nF) = ${fmt(1.44 / (N5.f * N5.C) / 1000, 0)} kΩ ⇒ R2 = ${fmt(N5.r2 / 1000, 1)} kΩ.`, `E12’de alt değer ${ohm(N5.std)}: f = 1,44 / ((${N5.R1 / 1000} + ${(2 * N5.std) / 1000}) kΩ × ${fmt(N5.C * 1e9, 0)} nF) ≈ ${fmt(N5.fNew, 0)} Hz.`, `D = (${N5.R1 / 1000} + ${N5.std / 1000}) / (${N5.R1 / 1000} + ${(2 * N5.std) / 1000}) ≈ %${fmt(N5.D * 100, 1)}: R1 ≪ R2 seçildiği için %50’ye çok yakın.`, 'Kondansatör olarak film/seramik (düşük toleranslı) seçilir; elektrolitik gerekmez.', 'Hoparlör: 8 Ω’luk hoparlör 555 çıkışını zorlar; çıkış bir NPN/MOSFET’i sürsün, hoparlör seri bir direnç (ya da kuplaj kondansatörü) ile transistörün kollektörüne bağlansın. Ses şiddeti için seri direnç ya da pot.'],
          answer: `R2 = ${ohm(N5.std)}; f ≈ ${fmt(N5.fNew, 0)} Hz, D ≈ %${fmt(N5.D * 100, 1)}; hoparlör transistörle sürülür.`,
          verify: [[N5.fNew, 1051, 0.01]],
        },
        {
          kind: 'hesap', diff: 3,
          q: `Uygulamadaki flaşörde (${N6.V} V, R1 = ${ohm(N1.R1)}, R2 = ${ohm(N1.R2)}, C = ${fmt(N1.C * 1e6, 0)} µF) kondansatör başlangıçta boş. Besleme verildikten sonraki **ilk** HIGH süresi ne kadardır? Neden sonraki HIGH sürelerinden uzundur?`,
          solution: ['İlk döngüde kondansatör ⅓·VCC’den değil 0 V’tan dolmaya başlar.', `0’dan ⅔·VCC’ye (hedef VCC): ⅔ = 1 − e^(−t/τ) ⇒ t = τ · ln 3, τ = (R1 + R2)·C = ${fmt((N1.R1 + N1.R2) * N1.C, 2)} s.`, `t₁ = ${fmt((N1.R1 + N1.R2) * N1.C, 2)} × ${fmt(Math.log(3), 4)} ≈ ${fmt(N6.t1, 3)} s.`, `Sonraki HIGH süreleri τ·ln 2 ≈ ${fmt(N1.tH, 3)} s’dir. İlk darbe ≈ ${fmt(N6.t1 / N1.tH, 2)} kat (ln 3 / ln 2) uzundur, çünkü kondansatör daha geniş bir gerilim aralığını katetmek zorundadır.`],
          answer: `t₁ ≈ ${fmt(N6.t1, 2)} s (sonrakiler ≈ ${fmt(N1.tH, 2)} s); 0 V’tan başladığı için.`,
          verify: [[N6.t1, 0.5273, 0.01]],
        },
      ],
    },
  ],
};

void sketch;
void sym;
