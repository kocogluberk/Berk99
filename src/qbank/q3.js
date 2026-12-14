// Soru Bankası — Seviye 3: Bileşenleri tanıyalım (breadboard, diyot, LED, kondansatör, bobin, sensörler, anahtarlar)
// Bütün sayılar aşağıdaki sabitlerden hesaplanır; verify alanları ikinci bir yoldan (ya da elle doğrulanmış sabitle) denetler.
import { plot, sketch, sym, loopSketch } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
/** Hesaplanan değerden büyük ya da ona eşit ilk E12 değeri */
const stdUp = (r) => {
  for (let d = 1; d <= 1e7; d *= 10) for (const e of E12) if (e * d >= r - 1e-9) return e * d;
  return r;
};
const ohm = (r) => (r >= 1e6 ? `${fmt(r / 1e6, r % 1e6 ? 1 : 0)} MΩ` : r >= 1000 ? `${fmt(r / 1000, r % 1000 ? 1 : 0)} kΩ` : `${fmt(r, r % 1 ? 1 : 0)} Ω`);
const VF = { red: 1.9, yellow: 2.05, green: 2.2, blue: 3.0, white: 3.1 };
const ldrR = (lx) => 10000 * Math.pow(lx / 10, -0.8); // 10 kΩ · (lx/10)^−0,8
const ntcR = (tc) => 10000 * Math.exp(3950 * (1 / (tc + 273.15) - 1 / 298.15)); // 25 °C’ta 10 kΩ, B = 3950

// ------------------------------------------------------------------ 3.1 breadboard
const B1 = { V: 9, R: 470, vf: VF.red };
B1.I = (B1.V - B1.vf) / B1.R;
B1.P = (B1.V - B1.vf) * B1.I;
const B2 = { V: 5, R: 220, vf: VF.red };
B2.I = (B2.V - B2.vf) / B2.R;
const B3 = { V: 9, R: 470 };
B3.iR = (B3.V - VF.red) / B3.R;
B3.iB = (B3.V - VF.blue) / B3.R;
B3.tot = B3.iR + B3.iB;
const B4 = { n: 3, cap: 500 };
B4.itot = B4.n * B1.I;
B4.h = B4.cap / (B4.itot * 1000);

// ------------------------------------------------------------------ 3.2 diyot
const D1 = { V: 5, R: 1000, vd: 0.7 };
D1.I = (D1.V - D1.vd) / D1.R;
const D2 = { V: 9, R: 2200, vd: 0.7 };
D2.I = (D2.V - D2.vd) / D2.R;
const D3 = { V: 9, R: 470, vd: 0.7, n: 2 };
D3.I = (D3.V - D3.n * D3.vd) / D3.R;
const D4 = { V: 3, R: 100, si: 0.7, sch: 0.3 };
D4.iSi = (D4.V - D4.si) / D4.R;
D4.iSch = (D4.V - D4.sch) / D4.R;
D4.pct = (D4.iSch / D4.iSi - 1) * 100;
const VT = 0.025852; // kT/q, 300 K
const D5 = { n: 1 };
D5.dec = D5.n * VT * Math.log(10);
const D6 = { V: 6, I: 0.2, need: 5.5, si: 0.7, sch: 0.3 };
D6.vSi = D6.V - D6.si;
D6.vSch = D6.V - D6.sch;
D6.pSi = D6.si * D6.I;
D6.pSch = D6.sch * D6.I;

// ------------------------------------------------------------------ 3.3 LED
const L1 = { V: 5, vf: VF.red, I: 0.015 };
L1.R = (L1.V - L1.vf) / L1.I;
L1.std = stdUp(L1.R);
L1.Ireal = (L1.V - L1.vf) / L1.std;
const L2 = { V: 9, vf: VF.red, I: 0.02 };
L2.R = (L2.V - L2.vf) / L2.I;
L2.std = stdUp(L2.R);
L2.Ireal = (L2.V - L2.vf) / L2.std;
const L3 = { V: 12, vf: VF.blue, I: 0.015 };
L3.R = (L3.V - L3.vf) / L3.I;
L3.std = stdUp(L3.R);
L3.Ireal = (L3.V - L3.vf) / L3.std;
L3.P = (L3.V - L3.vf) * L3.Ireal;
const L4 = { V: 3.3, vf: VF.red, I: 0.01 };
L4.R = (L4.V - L4.vf) / L4.I;
L4.std = stdUp(L4.R);
L4.Ireal = (L4.V - L4.vf) / L4.std;
const L5 = { V: 9, vf: VF.red, n: 2, I: 0.015 };
L5.R = (L5.V - L5.n * L5.vf) / L5.I;
L5.std = stdUp(L5.R);
L5.Ireal = (L5.V - L5.n * L5.vf) / L5.std;
const L6 = { V: 9, R: 330 };
L6.iR = (L6.V - VF.red) / L6.R;
L6.iB = (L6.V - VF.blue) / L6.R;
const L7 = { V: 9, R: 10, vf: 2.0, lim: 0.04 };
L7.I = (L7.V - L7.vf) / L7.R;
L7.k = L7.I / L7.lim;
const L8 = { V: 12, Vmax: 14.4, vf: VF.white, I: 0.02 };
L8.R3 = (L8.V - 3 * L8.vf) / L8.I;
L8.std3 = stdUp(L8.R3);
L8.i3n = (L8.V - 3 * L8.vf) / L8.std3;
L8.i3m = (L8.Vmax - 3 * L8.vf) / L8.std3;
L8.R2 = (L8.V - 2 * L8.vf) / L8.I;
L8.std2 = stdUp(L8.R2);
L8.i2n = (L8.V - 2 * L8.vf) / L8.std2;
L8.i2m = (L8.Vmax - 2 * L8.vf) / L8.std2;
const L9 = { V: 3.3, R: 10, vLo: 3.0, vHi: 3.2 };
L9.iLo = (L9.V - L9.vHi) / L9.R;
L9.iHi = (L9.V - L9.vLo) / L9.R;

// ------------------------------------------------------------------ 3.4 kondansatör
const C1 = { R: 22000, C: 100e-6 };
C1.tau = C1.R * C1.C;
const C2 = { C: 220e-6, V: 12 };
C2.Q = C2.C * C2.V;
C2.E = 0.5 * C2.C * C2.V ** 2;
const C3 = { V: 9, R: 10000, C: 470e-6, t: 2 };
C3.tau = C3.R * C3.C;
C3.v = C3.V * (1 - Math.exp(-C3.t / C3.tau));
const C4 = { V: 9, target: 5 };
C4.t = C3.tau * Math.log(C4.V / (C4.V - C4.target));
const C5 = { V0: 12, R: 47000, C: 100e-6, end: 3 };
C5.tau = C5.R * C5.C;
C5.t = C5.tau * Math.log(C5.V0 / C5.end);
const C6 = { V: 9, R: 10000 };
C6.i0 = C6.V / C6.R;
C6.i1 = C6.i0 * Math.exp(-1);
const C7 = { R: 10000, Cn: 470e-6, tol: 0.2 };
C7.tauN = C7.R * C7.Cn;
C7.tauMax = C7.tauN * (1 + C7.tol);
const C8 = { V: 9, vth: 6, t: 3, C: 100e-6 };
C8.k = Math.log(C8.V / (C8.V - C8.vth));
C8.tau = C8.t / C8.k;
C8.R = C8.tau / C8.C;
C8.Rstd = 27000;
C8.tReal = C8.Rstd * C8.C * C8.k;

// ------------------------------------------------------------------ 3.5 bobin
const I1 = { L: 0.5, R: 25 };
I1.tau = I1.L / I1.R;
const I2 = { V: 12, R: 10, Rw: 2 };
I2.I = I2.V / (I2.R + I2.Rw);
const I3 = { V: 5, R: 10, Rw: 1, L: 10, t: 1 };
I3.Rt = I3.R + I3.Rw;
I3.Ifin = I3.V / I3.Rt;
I3.tau = I3.L / I3.Rt;
I3.i = I3.Ifin * (1 - Math.exp(-I3.t / I3.tau));
I3.E = 0.5 * I3.L * I3.Ifin ** 2;
const I4 = { L: 0.05, dI: 0.1, dt: 0.002 };
I4.V = (I4.L * I4.dI) / I4.dt;
const I5 = { L: 0.1, I: 0.2, dt: 10e-6 };
I5.V = (I5.L * I5.I) / I5.dt;
const I6 = { V: 12, R: 400, L: 0.1 };
I6.I = I6.V / I6.R;
I6.tau = I6.L / I6.R;
I6.E = 0.5 * I6.L * I6.I ** 2;

// ------------------------------------------------------------------ 3.6 sensörler
const S1 = { v: 0.31 };
S1.T = S1.v / 0.01;
const S2 = { V: 5, top: 10000, ldr: 20000 };
S2.out = (S2.V * S2.ldr) / (S2.top + S2.ldr);
const S3 = { V: 5, top: 10000, lx: 3 };
S3.R = ldrR(S3.lx);
S3.out = (S3.V * S3.R) / (S3.top + S3.R);
const S4 = { V: 5, top: 10000, T: 0 };
S4.R = ntcR(S4.T);
S4.out = (S4.V * S4.R) / (S4.top + S4.R);
const S5 = { vref: 5, n: 1023, T: 25 };
S5.lsb = S5.vref / S5.n;
S5.code = Math.round((S5.T * 0.01) / S5.lsb);
S5.res = S5.lsb / 0.01;
const S6 = { V: 5, Rb: 3300 };
S6.r25 = ntcR(25);
S6.r50 = ntcR(50);
S6.v25 = (S6.V * S6.Rb) / (S6.r25 + S6.Rb);
S6.v50 = (S6.V * S6.Rb) / (S6.r50 + S6.Rb);
const S7 = { V: 5, top: 10000, ldr: 10000, load: 10000 };
S7.par = (S7.ldr * S7.load) / (S7.ldr + S7.load);
S7.out = (S7.V * S7.par) / (S7.top + S7.par);

// ------------------------------------------------------------------ 3.7 anahtarlar
const A1 = { V: 6, R: 30 };
A1.I = A1.V / A1.R;
A1.P = A1.V * A1.I;
const A2 = { n: 4 };
A2.comb = 2 ** A2.n;
A2.on = A2.comb / 2;
const A3 = { V: 9, R: 30, rc: 0.05 };
A3.I = A3.V / (A3.R + A3.rc);
A3.dv = A3.I * A3.rc;
A3.p = A3.I ** 2 * A3.rc;
const A4 = { bounce: 0.005, fs: 1000 };
A4.reads = A4.bounce * A4.fs;
const A5 = { V: 12, P: 10, reedMax: 0.5 };
A5.I = A5.P / A5.V;

export default {
  level: 3,
  lessons: [
    // ================================================================ 3.1
    {
      id: 'l3-breadboard',
      intro: [
        { h: 'Breadboard’un içi' },
        { p: 'Breadboard (devre tahtası), plastik gövdesinin altında **metal yaylı şeritler** bulunan lehimsiz bir deney tahtasıdır. Bir deliğe takılan bacak, aynı şeritteki diğer deliklerle kendiliğinden bağlanır. Bu yüzden breadboard’da devre kurmak, şemadaki her **düğüme** (aralarında parça olmadan birbirine bağlı noktaların tümü) bir şerit ayırmak demektir.' },
        { list: ['**Orta bölge:** her sütunda a–e delikleri birbirine bağlıdır; f–j delikleri ayrı bir 5’li gruptur. Ortadaki **kanal** iki grubu ayırır.', '**Güç rayları:** kenarlardaki uzun kırmızı (+) ve mavi (−) sıralar boydan boya iletkendir. Üst ve alt raylar birbirine kendiliğinden bağlı **değildir**; kabloyla birleştirilir.', 'Farklı sütunlar birbirine bağlı değildir; bağlamak için atlama kablosu (jumper) kullanılır.', '**Entegreler** kanalın üstüne oturur: karşılıklı bacaklar ayrı şeritlere düşer.'] },
        { table: { head: ['Delik', 'İçeride bağlı olduğu', 'Bağlı olmadığı'], rows: [['a10', 'b10, c10, d10, e10', 'f10 (kanalın öbür yanı), a11'], ['h4', 'f4, g4, i4, j4', 'e4, h5'], ['Üst + ray', 'Üst + rayın bütün delikleri', 'Alt + ray (kablo gerekir)']] } },
        { h: 'Şemadan tahtaya' },
        { steps: ['Şemadaki her düğüme bir ad ver (+, −, düğüm 1, düğüm 2…).', 'Her düğüme bir sütun ayır; + ve − için rayları kullan.', 'İki uçlu her parçanın bacaklarını, bağlı olduğu iki düğümün sütunlarına tak.', 'Enerji vermeden önce akımın yolunu + raydan − raya kadar parmağınla izle.'] },
        { formula: 'I = (V − V_f) / R', where: 'Uygulamadaki LED devresinin akımı: V kaynak gerilimi, V_f LED gerilimi (kırmızıda ≈ 1,9 V), R seri direnç. Breadboard şeritleri bu hesaba bir şey eklemez; yalnızca iletkendir.' },
        { box: 'mistake', text: 'İki uçlu bir parçanın iki bacağını **aynı 5’li sütuna** takmak parçayı kısa devre eder: akım parçanın içinden değil metal şeritten geçer ve parça hiç çalışmaz. Entegreyi kanalın yalnız bir yanına takmak da karşılıklı bacakları birbirine kısa devre eder.' },
        { box: 'tip', text: 'Gerçek tahtalarda yaylar zamanla gevşer ve temas sorunları çıkar; bazı uzun tahtalarda güç rayları ortadan ikiye bölünmüştür. Devre ara ara kesiliyorsa önce bacakların oturduğunu ve rayların sürekliliğini kontrol et.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Breadboard’da **a10** deliğine takılı bir bacak; e10, f10 ve a11 deliklerinden hangileriyle elektriksel olarak bağlıdır? Nedenini açıkla.',
          hint: 'Şeritler sütun boyunca 5’er delik uzanır; kanal ne yapar?',
          solution: ['a–e delikleri aynı sütunda tek bir metal şeride bağlıdır; a10 ile e10 aynı şeritte olduğu için **bağlıdır**.', 'f10 kanalın öbür yanındaki f–j şeridindedir; kanal iki grubu ayırdığı için a10 ile **bağlı değildir**.', 'a11 başka bir sütundur; farklı sütunlar ancak kabloyla bağlanır, yani **bağlı değildir**.'],
          answer: 'Yalnız e10 ile bağlı; f10 (kanal ayırır) ve a11 (başka sütun) ile bağlı değil.',
        },
        {
          kind: 'kavram', diff: 1,
          q: 'Güç rayları ne işe yarar? Üst raydan beslenen LED’ler yanarken alt raydan beslenenlerin yanmaması hangi bağlantının unutulduğunu gösterir?',
          solution: ['Güç rayları tahta boyunca uzanan + ve − hatlarıdır; pilin uçları buraya bağlanır ve her parça besleme alacağı noktaya kısa bir kabloyla ulaşır.', 'Üst ve alt raylar içeride birbirine bağlı değildir. Pil yalnız üst raylara bağlıysa alt raylara gerilim gitmez.', 'Çözüm: üst + rayı alt + raya, üst − rayı alt − raya iki kısa kabloyla bağlamak.'],
          answer: 'Raylar beslemeyi dağıtır; alt rayların üst raylara kabloyla bağlanması unutulmuştur.',
        },
        {
          kind: 'hesap', diff: 1,
          q: `Uygulamadaki devre: ${B1.V} V raylar, ${B1.R} Ω direnç ve kırmızı LED (V_f ≈ ${fmt(B1.vf, 1)} V) seri. LED akımı kaç mA’dir?`,
          given: [`V = ${B1.V} V`, `R = ${B1.R} Ω`, `V_f ≈ ${fmt(B1.vf, 1)} V`],
          hint: 'Önce direncin üzerinde kalan gerilimi bul.',
          solution: [`Direncin gerilimi: V_R = ${B1.V} − ${fmt(B1.vf, 1)} = ${fmt(B1.V - B1.vf, 1)} V.`, `Ohm yasası: I = V_R / R = ${fmt(B1.V - B1.vf, 1)} / ${B1.R} = ${fmt(B1.I, 4)} A.`, `mA’e çevir: ≈ ${fmt(B1.I * 1000, 1)} mA. Kırmızı LED için uygun bir akım (10–20 mA).`],
          answer: `I ≈ ${fmt(B1.I * 1000, 1)} mA`,
          verify: [[B1.I * 1000, 15.106, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Aynı breadboard’un raylarını ${B2.V} V’luk bir USB kaynağına bağlıyorsun ve kırmızı LED’e ${B2.R} Ω seri direnç takıyorsun. LED akımı kaç mA olur?`,
          given: [`V = ${B2.V} V`, `R = ${B2.R} Ω`, `V_f ≈ ${fmt(B2.vf, 1)} V`],
          solution: [`V_R = ${B2.V} − ${fmt(B2.vf, 1)} = ${fmt(B2.V - B2.vf, 1)} V.`, `I = ${fmt(B2.V - B2.vf, 1)} / ${B2.R} ≈ ${fmt(B2.I * 1000, 2)} mA.`, 'Kaynak gerilimi küçüldüğü için aynı akımı daha küçük bir dirençle elde ettik.'],
          answer: `I ≈ ${fmt(B2.I * 1000, 1)} mA`,
          verify: [[B2.I * 1000, 14.09, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Uygulamadaki ${B1.R} Ω’luk direncin harcadığı güç kaç mW’tır? ¼ W’lık bir direnç yeterli mi?`,
          given: [`I ≈ ${fmt(B1.I * 1000, 1)} mA`, `V_R = ${fmt(B1.V - B1.vf, 1)} V`],
          hint: 'P = V · I ya da P = V² / R.',
          solution: [`P = V_R · I = ${fmt(B1.V - B1.vf, 1)} V × ${fmt(B1.I * 1000, 2)} mA ≈ ${fmt(B1.P * 1000, 0)} mW.`, `Sağlama: P = V_R² / R = ${fmt(B1.V - B1.vf, 1)}² / ${B1.R} ≈ ${fmt(B1.P * 1000, 0)} mW.`, `¼ W = 250 mW; ${fmt(B1.P * 1000, 0)} mW bunun yarısından da küçük, direnç rahatça yeter.`],
          answer: `P ≈ ${fmt(B1.P * 1000, 0)} mW; ¼ W yeterli.`,
          verify: [[B1.P, 7.1 ** 2 / 470, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `${B3.V} V raylar arasına iki ayrı kol kuruyorsun: biri ${B3.R} Ω + kırmızı LED (${fmt(VF.red, 1)} V), öbürü ${B3.R} Ω + mavi LED (${fmt(VF.blue, 1)} V). Pilden çekilen toplam akım kaç mA?`,
          hint: 'Paralel kolların akımları toplanır.',
          solution: [`Kırmızı kol: (${B3.V} − ${fmt(VF.red, 1)}) / ${B3.R} ≈ ${fmt(B3.iR * 1000, 2)} mA.`, `Mavi kol: (${B3.V} − ${fmt(VF.blue, 1)}) / ${B3.R} ≈ ${fmt(B3.iB * 1000, 2)} mA.`, `İki kol da aynı + ve − raylara bağlı olduğu için paraleldir; toplam: ${fmt(B3.tot * 1000, 2)} mA.`],
          answer: `≈ ${fmt(B3.tot * 1000, 1)} mA (kırmızı ${fmt(B3.iR * 1000, 1)} mA + mavi ${fmt(B3.iB * 1000, 1)} mA)`,
          verify: [[B3.tot * 1000, ((2 * 9 - 1.9 - 3.0) / 470) * 1000, 0.01]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Bir öğrenci LED’in iki bacağını aynı 5’li sütuna (c12 ve d12) takmış, direnç de doğru bağlı. LED yanmıyor; LED’in uçlarında 0 V ölçülüyor. Bu ölçümü yorumla ve hatayı düzelt.',
          solution: ['c12 ve d12 aynı a–e şeridinde, yani aynı düğümde. LED’in anodu ile katodu metal şeritle birbirine kısa devre edilmiş.', 'Kısa devre edilmiş bir parçanın iki ucu aynı potansiyeldedir; bu yüzden LED üzerinde 0 V ölçülür ve akım LED yerine şeritten geçer.', 'Bu durumda akımı yalnız direnç sınırlar; direnç kaynağın tamamını üstlenir.', 'Düzeltme: LED’in bir bacağını başka bir sütuna (ör. c13) taşı ve o sütunu kabloyla − raya bağla.'],
          answer: 'LED’in bacakları kısa devre: 0 V bunu gösterir. Bacakları farklı sütunlara tak.',
        },
        {
          kind: 'devre', diff: 2,
          q: 'Üst + raydan a3’e bir kablo var. Direnç b3–b8’de, LED’in anodu c8’de, katodu c8’in yanındaki **d8**’de, d10’dan da − raya bir kablo gidiyor. LED yanar mı? Akım yolunu delik delik izle ve hatayı bul.',
          solution: ['+ ray → a3 → (aynı şerit) b3: direncin ilk bacağı.', 'Direncin öbür bacağı b8’de; c8 aynı şeritte, LED’in anodu direncin çıkışına bağlı.', 'LED’in katodu d8’de: o da aynı 8 numaralı şeritte! Anot ve katot aynı düğümde, LED kısa devre.', '− raya giden kablo d10’da; 10 numaralı şeritte hiçbir parça yok, yani devre − raya kapanmıyor bile.', 'Düzeltme: LED katodunu c10’a (ya da e10’a) tak; böylece 8 numaralı şerit → LED → 10 numaralı şerit → kablo → − ray yolu tamamlanır.'],
          answer: 'Yanmaz: katot d8’de olduğu için LED kısa devre ve döngü − raya kapanmıyor. Katodu 10 numaralı şeride al.',
        },
        {
          kind: 'hesap', diff: 3,
          q: `Uygulamadaki kolun aynısından ${B4.n} tane (${B1.V} V, ${B1.R} Ω, kırmızı LED) paralel kuruyorsun. Pil yaklaşık ${B4.cap} mAh kapasiteli ve gerilimi sabit kabul ediliyor. Pil kaç saat dayanır?`,
          given: [`Bir kol: ≈ ${fmt(B1.I * 1000, 1)} mA`, `Kapasite: ${B4.cap} mAh`],
          hint: 'Süre = kapasite / toplam akım.',
          solution: [`Bir kolun akımı (önceki soru): ${fmt(B1.I * 1000, 2)} mA.`, `${B4.n} paralel kol: ${B4.n} × ${fmt(B1.I * 1000, 2)} ≈ ${fmt(B4.itot * 1000, 1)} mA.`, `Süre: ${B4.cap} mAh / ${fmt(B4.itot * 1000, 1)} mA ≈ ${fmt(B4.h, 1)} saat.`, 'Gerçekte pilin gerilimi boşaldıkça düşer ve LED akımı azalır; bu yüzden süre kabaca bir tahmindir.'],
          answer: `≈ ${fmt(B4.h, 1)} saat`,
          verify: [[B4.h, (500 * 470) / (3 * 7.1 * 1000), 0.01]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Yarım breadboard üzerinde 9 V’tan beslenen iki LED’li (her birinin kendi direnci var) bir devre kuracaksın. Hangi parçayı hangi sütunlara takacağını gösteren bir yerleşim planı tasarla ve her kararını gerekçelendir.',
          hint: 'Önce düğümleri say; her düğüme bir sütun ayır.',
          solution: ['Düğümleri belirle: + (ray), − (ray), R1–LED1 birleşimi (düğüm 1), R2–LED2 birleşimi (düğüm 2). İki LED’in katotları doğrudan − raya gidebilir.', 'Örnek yerleşim: R1 a3’ten (sütun 3) a7’ye; sütun 3’ü kabloyla + raya bağla. LED1 anodu b7, katodu b9; sütun 9’dan − raya kablo.', 'R2 a14–a18; sütun 14 → + ray. LED2 anodu b18, katodu b20; sütun 20 → − ray.', 'Gerekçe: her parçanın iki bacağı farklı şeritte; iki kol birbirinden bağımsız (paralel) ve her LED akımı kendi direnciyle sınırlanıyor.', 'Kontrol: enerji vermeden önce her kolu + raydan − raya izle; LED’lerin uzun bacağının (anot) direnç tarafında olduğunu doğrula.'],
          answer: 'Her düğüme ayrı sütun, her kolda direnç + LED seri, kolların uçları + ve − raylara: iki bağımsız paralel kol.',
        },
        {
          kind: 'yorum', diff: 3,
          q: 'Uzun (tam boy) bir breadboard’da sol yarıdaki devreler çalışıyor, sağ yarıdakilerin hiçbiri çalışmıyor. Voltmetre sol yarıdaki + ray ile − ray arasında 9 V, sağ yarıdaki + ray ile − ray arasında 0 V gösteriyor. Ölçümü yorumla.',
          solution: ['Sağ yarıda raylar arasında 0 V olması, oraya besleme ulaşmadığını gösterir; parçalar sağlam olsa da çalışamazlar.', 'Bazı tam boy tahtalarda güç rayları ortadan ikiye bölünmüştür (rayın ortasındaki kırmızı/mavi çizginin kesik olmasıyla anlaşılır).', 'Pil sol yarıya bağlı olduğu için yalnız o bölüm beslenmektedir.', 'Çözüm: rayın iki yarısını ortadan kısa kablolarla birleştir ve ölçümü tekrarla; sağ yarıda da 9 V görmelisin.'],
          answer: 'Raylar ortadan bölünmüş; iki yarıyı kabloyla birleştir.',
        },
      ],
    },

    // ================================================================ 3.2
    {
      id: 'l3-diyot',
      intro: [
        { h: 'Tek yönlü kapı' },
        { p: 'Diyot, P ve N tipi iki silisyum katmanından oluşan bir **P-N eklemidir**. Eklemdeki ince **tükenme bölgesi** yalıtkandır. Anot (P tarafı) katoda göre yaklaşık **0,6–0,7 V** daha yüksek olunca (ileri kutuplama) bölge ortadan kalkar ve akım akar. Katot daha yüksekse (ters kutuplama) bölge genişler, akım pratikte sıfırdır (nanoamper düzeyinde sızıntı).' },
        { list: ['Gövdedeki **gri/beyaz bant katodu** gösterir; şemada üçgen akım yönünü, çizgi katodu temsil eder.', '“0,7 V” bir yaklaşıklıktır: birkaç mA’de silisyum diyot 0,5–0,6 V, yüz mA civarında ~0,7 V düşürür.', 'Akım 10 katına çıkınca diyot gerilimi yalnızca yaklaşık 0,06–0,1 V artar: eğri çok diktir.', 'Schottky diyot ~0,3 V düşürür; LED de bir diyottur (1,8–3,2 V).'] },
        { formula: 'I = (V_kaynak − V_D) / R', where: 'V_D ≈ 0,7 V (silisyum), ≈ 0,3 V (Schottky). Seri n diyot varsa n · V_D çıkarılır. Ters kutuplamada I ≈ 0 ve diyot kaynağın tamamını tutar.' },
        { fig: plot({ series: [{ fn: (v) => (v < 0 ? 0 : Math.min(100, 1.66e-8 * (Math.exp(v / 0.05) - 1) * 1000)), label: 'silisyum diyot (temsilî)' }], x0: -1, x1: 1, y0: 0, y1: 60, xlabel: 'Diyot gerilimi (V)', ylabel: 'Akım (mA)', vlines: [{ x: 0.7, label: '≈ 0,7 V' }] }), caption: 'Diyot eğrisi: eşiğe kadar neredeyse sıfır akım, sonra çok hızlı artış. Ters yönde akım pratikte sıfır.' },
        { table: { head: ['Kullanım', 'Diyotun görevi'], rows: [['Ters bağlantı koruması', 'Pil ters takılırsa akımı keser'], ['Doğrultma', 'AC’nin bir yönünü geçirip DC elde etmek (Seviye 5)'], ['Serbest geçiş', 'Bobin akımına kapanma anında yol açmak (Seviye 4)']] } },
        { box: 'warn', text: 'Diyot akımı **sınırlamaz**. İletimdeki diyot neredeyse kısa devre gibidir; gerilimdeki küçük bir artış akımı katlarca büyütür. Akımı daima seri direnç ya da yük belirler.' },
        { box: 'mistake', text: 'Akım hesabında diyotu unutup I = V / R yazmak. Önce kaynaktan diyot gerilimini çıkar, kalanı dirence böl; küçük kaynak gerilimlerinde (3 V gibi) fark büyüktür.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Diyotun anodu ve katodu nedir, gövde üzerinde katot nasıl tanınır? “İleri kutuplama” ve “ters kutuplama” ne demektir?',
          solution: ['Anot P tarafıdır (+), katot N tarafıdır (−). Akım ileri yönde anottan katoda akar.', 'Gövdedeki gri/beyaz bant katot tarafını gösterir; şemadaki çizgi de katottur.', 'İleri kutuplama: anot katottan ~0,7 V daha yüksek; diyot iletir. Ters kutuplama: katot anottan yüksek; diyot iletmez, akım ≈ 0.'],
          answer: 'Anot +, katot − (bant tarafı). İleri kutuplamada iletir, terste iletmez.',
        },
        {
          kind: 'hesap', diff: 1,
          q: `Uygulamadaki devre: ${D1.V} V, ${D1.R / 1000} kΩ direnç ve ileri yönde silisyum diyot. V_D = 0,7 V alarak devre akımını hesapla.`,
          given: [`V = ${D1.V} V`, `R = ${D1.R} Ω`, 'V_D ≈ 0,7 V'],
          solution: [`Direncin gerilimi: ${D1.V} − 0,7 = ${fmt(D1.V - D1.vd, 1)} V.`, `I = ${fmt(D1.V - D1.vd, 1)} / ${D1.R} = ${fmt(D1.I * 1000, 1)} mA.`],
          answer: `I = ${fmt(D1.I * 1000, 1)} mA`,
          verify: [[D1.I * 1000, 4.3, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: `${D2.V} V kaynak, ${fmt(D2.R / 1000, 1)} kΩ direnç ve ileri yönde bir 1N4007 seri bağlı. Akım kaç mA’dir (V_D ≈ 0,7 V)?`,
          given: [`V = ${D2.V} V`, `R = ${fmt(D2.R / 1000, 1)} kΩ`],
          solution: [`V_R = ${D2.V} − 0,7 = ${fmt(D2.V - D2.vd, 1)} V.`, `I = ${fmt(D2.V - D2.vd, 1)} / ${D2.R} ≈ ${fmt(D2.I * 1000, 2)} mA.`],
          answer: `I ≈ ${fmt(D2.I * 1000, 2)} mA`,
          verify: [[D2.I * 1000, 3.773, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `${D3.V} V kaynak, ${D3.R} Ω direnç ve **iki** silisyum diyot (ikisi de ileri yönde) seri bağlı. Akım kaç mA? Diyotlardan biri ters takılsaydı ne olurdu?`,
          solution: [`Her diyot ~0,7 V düşürür: toplam ${D3.n} × 0,7 = ${fmt(D3.n * D3.vd, 1)} V.`, `I = (${D3.V} − ${fmt(D3.n * D3.vd, 1)}) / ${D3.R} ≈ ${fmt(D3.I * 1000, 2)} mA.`, 'Biri ters takılırsa seri devrede bir “kapalı kapı” olur: akım ≈ 0 ve ters diyot kaynağın neredeyse tamamını (~9 V) tutar.'],
          answer: `≈ ${fmt(D3.I * 1000, 1)} mA; biri ters olsaydı akım ≈ 0.`,
          verify: [[D3.I * 1000, 16.17, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `${D4.V} V’luk bir kaynak, ${D4.R} Ω direnç ve bir diyot seri. Silisyum diyot (0,7 V) yerine Schottky (0,3 V) kullanırsan akım yüzde kaç artar?`,
          given: [`V = ${D4.V} V`, `R = ${D4.R} Ω`],
          solution: [`Silisyum: I = (${D4.V} − 0,7) / ${D4.R} = ${fmt(D4.iSi * 1000, 0)} mA.`, `Schottky: I = (${D4.V} − 0,3) / ${D4.R} = ${fmt(D4.iSch * 1000, 0)} mA.`, `Artış: ${fmt(D4.iSch * 1000, 0)} / ${fmt(D4.iSi * 1000, 0)} − 1 ≈ %${fmt(D4.pct, 1)}.`, 'Kaynak gerilimi küçük olduğu için diyot geriliminin seçimi sonucu belirgin biçimde değiştiriyor.'],
          answer: `${fmt(D4.iSi * 1000, 0)} mA → ${fmt(D4.iSch * 1000, 0)} mA, ≈ %${fmt(D4.pct, 1)} artış`,
          verify: [[D4.pct, (27 / 23 - 1) * 100, 0.01]],
        },
        {
          kind: 'kavram', diff: 2,
          q: '“Diyot zaten 0,7 V düşürüyor, o hâlde 1 V’luk bir kaynağa dirençsiz bağlarsam yalnızca biraz akım akar” düşüncesi neden yanlıştır? Açıkla.',
          solution: ['Diyotun akım–gerilim eğrisi üsteldir: gerilim biraz artınca akım katlarca büyür. 0,7 V sabit bir “direnç” değil, eğrinin dik bölgesinin başladığı yerdir.', 'Dirençsiz bağlantıda akımı sınırlayan tek şey kaynağın iç direnci ve kabloların direncidir; bunlar çok küçük olduğundan akım amperlere çıkabilir.', 'Sonuçta diyot aşırı ısınıp bozulur, kaynak da zorlanır.', 'Doğru yaklaşım: akımı daima seri bir direnç ya da yük sınırlamalıdır; diyot yalnızca yaklaşık sabit bir gerilim düşümü ekler.'],
          answer: 'Diyot eğrisi üsteldir ve diyot akımı sınırlamaz; dirençsiz bağlantıda akım çok büyür.',
        },
        {
          kind: 'yorum', diff: 2,
          q: '5 V → 1 kΩ → diyot → GND devresinde voltmetre diyotun uçlarında 5,0 V, dirençte 0 V gösteriyor. Ölçümleri yorumla: diyot bozuk mu?',
          solution: ['Dirençte 0 V: I = V / R’den akım sıfır.', 'Akım yokken dirençte gerilim düşmez; kaynağın tamamı akımı kesen elemanın (diyotun) uçlarında görülür.', 'Bu, “ters diyot” hatasının tipik imzasıdır: diyot ters takılmış (bant direnç tarafında).', 'Diyot bozuk olmayabilir; çevirip doğru takınca uçlarında ~0,6–0,7 V, dirençte ~4,3 V görülmelidir. Ters çevrilince de 5 V görülüyorsa diyot açık devre (kopuk) arızalıdır.'],
          answer: 'Akım yok, kaynak diyotun üzerinde: diyot büyük olasılıkla ters takılmış.',
        },
        {
          kind: 'turetme', diff: 3,
          q: 'Diyot denklemi I = I_S · e^(V/(n·V_T)) (ileri yönde, −1 terimi ihmal) ile verilir. Akım 10 katına çıktığında diyot geriliminin ne kadar arttığını türet; n = 1 ve V_T ≈ 25,85 mV için sayısal değeri bul.',
          hint: 'İki akım için denklemi yazıp oranla, sonra logaritma al.',
          solution: ['I₁ = I_S · e^(V₁/(n·V_T)), I₂ = I_S · e^(V₂/(n·V_T)).', 'Oranla: I₂ / I₁ = e^((V₂ − V₁)/(n·V_T)).', 'Logaritma al: ΔV = V₂ − V₁ = n · V_T · ln(I₂ / I₁).', `I₂ / I₁ = 10 için: ΔV = n · V_T · ln 10 = 1 × 25,85 mV × 2,303 ≈ ${fmt(D5.dec * 1000, 1)} mV.`, 'Yorum: akım on kat değişse bile diyot gerilimi yalnızca birkaç on mV değişir. Gerçek diyotlarda n 1–2 arasında olduğundan bu değer 60–120 mV’a çıkabilir; “0,7 V sabit” yaklaşımı bu yüzden işe yarar.'],
          answer: `ΔV = n·V_T·ln 10 ≈ ${fmt(D5.dec * 1000, 1)} mV (n = 1)`,
          verify: [[D5.dec * 1000, 59.5, 0.01]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: `${D6.V} V’luk pil paketiyle ${fmt(D6.I * 1000, 0)} mA çeken bir cihazı besleyeceksin; cihaz en az ${fmt(D6.need, 1)} V istiyor. Pil ters takılmasın diye artı hatta seri bir koruma diyotu koyacaksın. Silisyum (0,7 V) mi Schottky (0,3 V) mi seçersin? Sayılarla gerekçelendir.`,
          solution: [`Silisyum: cihaza ${D6.V} − 0,7 = ${fmt(D6.vSi, 1)} V kalır; ${fmt(D6.need, 1)} V’un **altında**, cihaz düzgün çalışmaz.`, `Schottky: ${D6.V} − 0,3 = ${fmt(D6.vSch, 1)} V; gereksinimi karşılar.`, `Isı kaybı: silisyumda ${fmt(D6.pSi * 1000, 0)} mW, Schottky’de ${fmt(D6.pSch * 1000, 0)} mW; Schottky pilden daha az enerji harcar.`, 'Seçim: Schottky (ör. 1N5819). Pil ters takılınca diyot ters kutuplanır, akım kesilir ve cihaz korunur.', 'Not: pil boşaldıkça gerilimi düşer; Schottky ile cihaz pil daha fazla boşalana kadar çalışmayı sürdürür.'],
          answer: `Schottky: cihaza ${fmt(D6.vSch, 1)} V kalır (silisyumda ${fmt(D6.vSi, 1)} V, yetersiz); kayıp ${fmt(D6.pSch * 1000, 0)} mW.`,
          verify: [[D6.vSch, 5.7, 0.001]],
        },
        {
          kind: 'kavram', diff: 3,
          q: 'P-N ekleminde tükenme bölgesi nasıl oluşur ve ileri/ters kutuplama bu bölgeyi nasıl değiştirir? Diyotun tek yönlü davranışını bu bölge üzerinden açıkla.',
          solution: ['N tipi bölgede fazla serbest elektron, P tipi bölgede elektron eksikliği (boşluk) vardır.', 'Eklemde elektronlar boşluklarla birleşir; ortada yük taşıyıcısı kalmayan ince bir **tükenme bölgesi** ve bir potansiyel engel (~0,6–0,7 V) oluşur. Bu bölge yalıtkandır.', 'İleri kutuplamada dışarıdan uygulanan gerilim engeli azaltır; ~0,7 V’ta bölge pratikte kalkar ve taşıyıcılar eklemden geçerek akım oluşturur.', 'Ters kutuplamada gerilim taşıyıcıları eklemden uzaklaştırır, bölge genişler ve yalnızca çok küçük bir sızıntı akımı kalır.', 'Bu yüzden diyot bir yönde iletir, öbür yönde iletmez.'],
          answer: 'Tükenme bölgesi ileri gerilimle kalkar (iletim), ters gerilimle genişler (kesim).',
        },
      ],
    },

    // ================================================================ 3.3
    {
      id: 'l3-led',
      intro: [
        { h: 'Işık yayan diyot' },
        { p: 'LED de bir diyottur; eklemde elektronlar boşluklarla birleşirken enerjilerini **ışık** olarak verir. Işığın rengi yarı iletken malzemeye bağlıdır ve renk değiştikçe **ileri gerilim (V_f)** de değişir: mavi ışığın fotonu kırmızınınkinden daha enerjili olduğu için mavi LED daha yüksek gerilim ister.' },
        { table: { head: ['Renk', 'V_f (yaklaşık)', 'Tipik akım'], rows: [['Kırmızı', '1,8–2,0 V', '10–20 mA'], ['Sarı / turuncu', '2,0–2,1 V', '10–20 mA'], ['Yeşil', '2,0–2,4 V', '10–20 mA'], ['Mavi / beyaz', '2,9–3,3 V', '10–20 mA']] } },
        { h: 'Seri direnç hesabı' },
        { p: 'LED’in akım–gerilim eğrisi çok diktir: V_f’nin biraz üstünde akım hızla artar. Bu yüzden LED’in akımı gerilimle değil, **seri dirençle** ayarlanır. Kaynak gerilimi direnç ile LED arasında paylaşılır: V = V_R + V_f.' },
        { formula: 'R = (V_kaynak − V_f) / I_LED        P_R = (V_kaynak − V_f) · I', where: 'Hesaplanan değerin **bir üstündeki** standart (E12: 100, 120, 150, 180, 220, 270, 330, 390, 470, 560, 680, 820…) direnci seç; akım hedefin biraz altında kalır, LED güvende olur. Direncin gücünü de kontrol et.' },
        { fig: loopSketch([{ kind: 'resistor', label: 'R' }, { kind: 'led', label: 'LED' }], 'V'), caption: 'Seri LED devresi: LED’in gerilimi neredeyse sabittir, akımı direncin üzerindeki gerilim belirler.' },
        { list: ['LED’in **uzun bacağı anottur (+)**; gövdenin düz kenarı katodu gösterir.', 'Kaynak gerilimi V_f’ye ne kadar yakınsa dirence o kadar az gerilim kalır ve akım küçük değişimlere o kadar duyarlı olur.', 'Seri LED’lerde V_f’ler toplanır; paralel LED’lerde her kola ayrı direnç konur.'] },
        { box: 'mistake', text: 'Paralel LED’lere tek ortak direnç koymak: V_f’si biraz küçük olan LED akımın çoğunu çeker ve önce o bozulur. Bir de hesaplanan değerin **altındaki** standart direnci seçmek: akım hedefin üstüne çıkar.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'LED’i bir pile neden doğrudan bağlamamalıyız? Seri direncin görevini açıkla.',
          solution: ['LED’in eğrisi çok diktir: V_f’nin birkaç yüz milivolt üstünde akım yüzlerce mA’e çıkar.', 'Pil gerilimi V_f’den büyükse fazlalığı karşılayacak bir eleman olmadan akım LED’in dayanabileceğinin çok üstüne çıkar ve LED yanar.', 'Seri direnç fazla gerilimi (V − V_f) üstlenir ve akımı I = (V − V_f) / R değerine sabitler.'],
          answer: 'Direnç olmadan akım sınırsız artar; seri direnç akımı belirler ve LED’i korur.',
        },
        {
          kind: 'hesap', diff: 1,
          q: `${L1.V} V kaynakla kırmızı LED’i (V_f = ${fmt(L1.vf, 1)} V) yaklaşık ${fmt(L1.I * 1000, 0)} mA ile yakmak istiyorsun. Hangi standart direnci seçersin, gerçek akım ne olur?`,
          given: [`V = ${L1.V} V`, `V_f = ${fmt(L1.vf, 1)} V`, `I = ${fmt(L1.I * 1000, 0)} mA`],
          solution: [`R = (${L1.V} − ${fmt(L1.vf, 1)}) / ${fmt(L1.I, 3)} ≈ ${fmt(L1.R, 1)} Ω.`, `Bir üstteki E12 değeri: ${L1.std} Ω.`, `Gerçek akım: ${fmt(L1.V - L1.vf, 1)} / ${L1.std} ≈ ${fmt(L1.Ireal * 1000, 1)} mA.`],
          answer: `${L1.std} Ω (I ≈ ${fmt(L1.Ireal * 1000, 1)} mA)`,
          verify: [[L1.R, 206.7, 0.01]],
        },
        {
          kind: 'hesap', diff: 1,
          q: `Uygulamadaki ${L2.V} V devrede kırmızı LED için **${fmt(L2.I * 1000, 0)} mA** veren direnci hesapla ve standart değeri seç.`,
          solution: [`R = (${L2.V} − ${fmt(L2.vf, 1)}) / ${fmt(L2.I, 2)} = ${fmt(L2.R, 0)} Ω.`, `Bir üstteki standart değer: ${L2.std} Ω → I ≈ ${fmt(L2.Ireal * 1000, 1)} mA.`, '330 Ω ile akım ~21,5 mA olurdu: 20 mA’lik tipik sürekli akım sınırının üstüne çıktığı için bir üstteki değer seçilir.'],
          answer: `R = ${fmt(L2.R, 0)} Ω → ${L2.std} Ω (≈ ${fmt(L2.Ireal * 1000, 1)} mA)`,
          verify: [[L2.R, 355, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `${L3.V} V’luk bir adaptörle mavi LED’i (V_f = ${fmt(L3.vf, 1)} V) en fazla ${fmt(L3.I * 1000, 0)} mA ile süreceksin. Direnci seç, gerçek akımı ve direncin gücünü bul.`,
          solution: [`R = (${L3.V} − ${fmt(L3.vf, 1)}) / ${fmt(L3.I, 3)} = ${fmt(L3.R, 0)} Ω → bir üstteki standart: ${L3.std} Ω.`, `I = ${fmt(L3.V - L3.vf, 1)} / ${L3.std} ≈ ${fmt(L3.Ireal * 1000, 2)} mA.`, `P = V_R · I = ${fmt(L3.V - L3.vf, 1)} × ${fmt(L3.Ireal * 1000, 2)} mA ≈ ${fmt(L3.P * 1000, 0)} mW: ¼ W’lık direnç yeter.`],
          answer: `${L3.std} Ω, I ≈ ${fmt(L3.Ireal * 1000, 1)} mA, P ≈ ${fmt(L3.P * 1000, 0)} mW`,
          verify: [[L3.P, 81 / 680, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `${fmt(L4.V, 1)} V ile çalışan bir kartın pininden kırmızı LED’i yaklaşık ${fmt(L4.I * 1000, 0)} mA ile yakmak için seri direnç ne olmalı?`,
          solution: [`Dirence kalan gerilim: ${fmt(L4.V, 1)} − ${fmt(L4.vf, 1)} = ${fmt(L4.V - L4.vf, 1)} V.`, `R = ${fmt(L4.V - L4.vf, 1)} / ${fmt(L4.I, 2)} = ${fmt(L4.R, 0)} Ω → standart ${L4.std} Ω.`, `Gerçek akım ≈ ${fmt(L4.Ireal * 1000, 2)} mA.`],
          answer: `${L4.std} Ω (≈ ${fmt(L4.Ireal * 1000, 1)} mA)`,
          verify: [[L4.R, 140, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `İki kırmızı LED’i **seri** bağlayıp ${L5.V} V’tan ${fmt(L5.I * 1000, 0)} mA ile besleyeceksin. Gereken direnç ve standart değerle akım nedir?`,
          solution: [`Seri LED’lerde gerilimler toplanır: 2 × ${fmt(L5.vf, 1)} = ${fmt(L5.n * L5.vf, 1)} V.`, `R = (${L5.V} − ${fmt(L5.n * L5.vf, 1)}) / ${fmt(L5.I, 3)} ≈ ${fmt(L5.R, 0)} Ω → standart ${L5.std} Ω.`, `I = ${fmt(L5.V - L5.n * L5.vf, 1)} / ${L5.std} ≈ ${fmt(L5.Ireal * 1000, 1)} mA. İki LED aynı akımı paylaşır, tek dirençle güvenle sürülür.`],
          answer: `${L5.std} Ω (≈ ${fmt(L5.Ireal * 1000, 1)} mA)`,
          verify: [[L5.R, 346.7, 0.01]],
        },
        {
          kind: 'yorum', diff: 2,
          q: `${L6.V} V ve ${L6.R} Ω ile parlak yanan kırmızı LED’i, direnci değiştirmeden maviyle değiştirdin. Mavi LED daha sönük görünüyor. Sayılarla açıkla.`,
          solution: [`Kırmızı: I = (${L6.V} − ${fmt(VF.red, 1)}) / ${L6.R} ≈ ${fmt(L6.iR * 1000, 1)} mA.`, `Mavi: I = (${L6.V} − ${fmt(VF.blue, 1)}) / ${L6.R} ≈ ${fmt(L6.iB * 1000, 1)} mA.`, 'Mavi LED’in V_f’si daha büyük olduğundan dirence daha az gerilim kalır ve akım düşer.', 'Ayrıca gözün farklı renklere duyarlılığı farklıdır; aynı akımda bile parlaklık algısı değişir. Ama akımdaki azalma ölçülebilir, asıl nedendir.'],
          answer: `Akım ${fmt(L6.iR * 1000, 1)} mA’den ${fmt(L6.iB * 1000, 1)} mA’e düştü: mavi LED’in V_f’si daha büyük.`,
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Paralel bağlı üç LED’e tek bir ortak direnç koymak neden kötü bir fikirdir? Doğru bağlantıyı açıkla.',
          solution: ['Paralel LED’lerin uçlarındaki gerilim aynıdır; LED’lerin V_f’leri ise üretimden dolayı birkaç on mV farklıdır.', 'Eğri çok dik olduğu için V_f’si en küçük LED akımın büyük kısmını çeker; ortak direnç yalnızca toplam akımı sınırlar, paylaşımı değil.', 'O LED aşırı akımla ısınır, V_f’si daha da düşer (daha çok akım çeker) ve önce o bozulur; sonra akım kalanlara biner.', 'Doğrusu: her LED’e kendi seri direncini vermek ya da LED’leri seri bağlayıp tek dirençle sürmek.'],
          answer: 'Akım eşit paylaşılmaz; her LED’e ayrı direnç kullan (ya da seri bağla).',
        },
        {
          kind: 'hesap', diff: 3,
          q: `Uygulamadaki deneyde direnç ${L7.R} Ω yapılıyor (${L7.V} V, LED ~${fmt(L7.vf, 1)} V). LED akımı kaç mA olur ve LED’in ~${fmt(L7.lim * 1000, 0)} mA sınırının kaç katıdır?`,
          solution: [`I = (${L7.V} − ${fmt(L7.vf, 1)}) / ${L7.R} = ${fmt(L7.I * 1000, 0)} mA.`, `Sınıra oran: ${fmt(L7.I * 1000, 0)} / ${fmt(L7.lim * 1000, 0)} = ${fmt(L7.k, 1)} kat.`, 'Bu akımda LED çok kısa sürede aşırı ısınıp kalıcı olarak bozulur. Onarımda önce nedeni (küçük direnç) gider, sonra LED’i değiştir.'],
          answer: `≈ ${fmt(L7.I * 1000, 0)} mA, sınırın ${fmt(L7.k, 1)} katı: LED yanar.`,
          verify: [[L7.I * 1000, 700, 0.001]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: `Bir araçta (${L8.V} V nominal, motor çalışırken ${fmt(L8.Vmax, 1)} V’a kadar çıkabilir) beyaz LED’lerle (V_f ≈ ${fmt(L8.vf, 1)} V, en fazla 30 mA) bir okuma lambası yapacaksın. Bir kolda 3 seri LED mi yoksa 2 seri LED mi kullanırsın? ${fmt(L8.I * 1000, 0)} mA hedefle tasarla ve gerekçelendir.`,
          hint: 'Her iki seçenek için direnci 12 V’ta seç, sonra 14,4 V’ta akımı kontrol et.',
          solution: [`3 LED: R = (${L8.V} − ${fmt(3 * L8.vf, 1)}) / ${fmt(L8.I, 2)} = ${fmt(L8.R3, 0)} Ω → ${L8.std3} Ω. 12 V’ta ${fmt(L8.i3n * 1000, 1)} mA, ${fmt(L8.Vmax, 1)} V’ta ${fmt(L8.i3m * 1000, 1)} mA: sınırın **üstünde**.`, `2 LED: R = (${L8.V} − ${fmt(2 * L8.vf, 1)}) / ${fmt(L8.I, 2)} = ${fmt(L8.R2, 0)} Ω → ${L8.std2} Ω. 12 V’ta ${fmt(L8.i2n * 1000, 1)} mA, ${fmt(L8.Vmax, 1)} V’ta ${fmt(L8.i2m * 1000, 1)} mA: güvenli.`, '3 LED’li kolda dirence az gerilim kaldığı için besleme değişimi akımı oransal olarak çok değiştirir; 2 LED’li kolda direnç gerilimi büyük, akım daha kararlıdır.', 'Seçim: 2 seri LED + 330 Ω’luk kollar, gerekirse birkaç kol paralel (her kolun kendi direnci). Bedeli: biraz daha fazla dirençte ısı kaybı.'],
          answer: `2 seri LED + ${L8.std2} Ω: 12 V’ta ≈ ${fmt(L8.i2n * 1000, 0)} mA, 14,4 V’ta ≈ ${fmt(L8.i2m * 1000, 0)} mA. 3 LED’li kol 14,4 V’ta ≈ ${fmt(L8.i3m * 1000, 0)} mA’e çıkar.`,
          verify: [[L8.i3m * 1000, 34, 0.001], [L8.i2m * 1000, (14.4 - 6.2) / 0.33, 0.001]],
        },
        {
          kind: 'yorum', diff: 3,
          q: `${fmt(L9.V, 1)} V’luk bir kartla beyaz LED’i ${L9.R} Ω seri dirençle sürüyorsun. Aynı paketten iki LED’in V_f’si ${fmt(L9.vLo, 1)} V ve ${fmt(L9.vHi, 1)} V çıkıyor. Akımları hesapla ve bu tasarımın neden kararsız olduğunu yorumla.`,
          solution: [`V_f = ${fmt(L9.vLo, 1)} V: I = (${fmt(L9.V, 1)} − ${fmt(L9.vLo, 1)}) / ${L9.R} = ${fmt(L9.iHi * 1000, 0)} mA.`, `V_f = ${fmt(L9.vHi, 1)} V: I = (${fmt(L9.V, 1)} − ${fmt(L9.vHi, 1)}) / ${L9.R} = ${fmt(L9.iLo * 1000, 0)} mA.`, `0,2 V’luk V_f farkı akımı ${fmt(L9.iHi / L9.iLo, 0)} katına değiştiriyor: dirence çok az gerilim kaldığı için küçük değişimler oransal olarak çok büyük.`, 'Çözüm: daha yüksek bir besleme (ör. 5 V ve ~100 Ω), düşük V_f’li bir renk ya da sabit akım sürücüsü kullanmak.'],
          answer: `${fmt(L9.iHi * 1000, 0)} mA ile ${fmt(L9.iLo * 1000, 0)} mA: kaynak V_f’ye çok yakın, akım kararsız.`,
        },
      ],
    },

    // ================================================================ 3.4
    {
      id: 'l3-kondansator',
      intro: [
        { h: 'Yük depolayan parça' },
        { p: 'Kondansatör, aralarında yalıtkan (dielektrik) bulunan iki iletken plakadır. Gerilim uygulanınca bir plakada + yük, öbüründe aynı miktarda − yük birikir. Biriken yük gerilimle orantılıdır; orantı sabiti **kapasite (C)**, birimi **farad (F)**’dır. Pratikte µF (10⁻⁶ F), nF ve pF kullanılır.' },
        { formula: 'Q = C · V        E = ½ · C · V²', where: 'Q: yük (coulomb, C) · C: kapasite (F) · V: gerilim (V) · E: enerji (J). Enerji gerilimin **karesiyle** artar.' },
        { h: 'RC şarjı ve deşarjı' },
        { p: 'Direnç üzerinden dolan bir kondansatörün akımı I = (V − V_C) / R’dir: başta en büyük, kondansatör doldukça küçülür. Bu yüzden dolum **üsteldir** ve hızını **zaman sabiti τ = R·C** belirler. Kalan fark her τ’da %37’sine iner.' },
        { formula: 'V_C(t) = V · (1 − e^(−t/τ))        V_C(t) = V₀ · e^(−t/τ)        τ = R · C', where: 'Soldaki şarj, ortadaki deşarj. Belli bir gerilime ulaşma süresi: t = τ · ln(V / (V − V_hedef)) (şarj), t = τ · ln(V₀ / V_son) (deşarj).' },
        { table: { head: ['Süre', 'Şarjda dolan', 'Deşarjda kalan'], rows: [1, 2, 3, 4, 5].map((n) => [`${n}τ`, `%${fmt((1 - Math.exp(-n)) * 100, 1)}`, `%${fmt(Math.exp(-n) * 100, 1)}`]) } },
        { fig: plot({ series: [{ fn: (t) => 9 * (1 - Math.exp(-t / 4.7)), label: 'şarj' }, { fn: (t) => 9 * Math.exp(-t / 4.7), label: 'deşarj', color: '#f59e0b', dash: true }], x0: 0, x1: 25, y0: 0, y1: 9.5, xlabel: 'Zaman (s)', ylabel: 'V_C (V)', hlines: [{ y: 9 * (1 - Math.exp(-1)), label: '%63' }] }), caption: '9 V, 10 kΩ, 470 µF (τ = 4,7 s) ile şarj ve deşarj.' },
        { box: 'mistake', text: 'Birimleri çevirmeden çarpmak (10 kΩ × 470 µF için “4700 s” yazmak): önce ohm ve farada çevir, 10 000 Ω × 0,000470 F = 4,7 s. Bir de “1τ’da dolar” sanmak: 1τ’da yalnız %63 dolar, pratikte 5τ beklenir.' },
        { box: 'warn', text: 'Elektrolitik kondansatörler **kutupludur** (− ucu gövdedeki şeritle gösterilir) ve bir dayanma gerilimleri vardır. Ters bağlanırsa ya da dayanma gerilimi aşılırsa ısınıp patlayabilir.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Kondansatör nasıl yük depolar? Q = C·V bağıntısındaki C’nin anlamını bir benzetmeyle açıkla.',
          solution: ['İki plaka arasında yalıtkan vardır; yük yalıtkanı geçmez. Kaynak bir plakadan elektron çekip öbürüne iter: bir plakada + yük, öbüründe eşit − yük birikir.', 'Biriken yük gerilimle orantılıdır; orantı sabiti kapasitedir: aynı gerilimde daha çok yük tutan kondansatörün kapasitesi büyüktür.', 'Benzetme: kondansatör bir su kabıdır; gerilim su seviyesi, yük içindeki su miktarı. Geniş tabanlı kap (büyük C) aynı seviye için daha çok su alır.', 'Benzetmenin sınırı: kaba su gerçekten girer, kondansatörde ise yük yalıtkanı geçmez; bir plakaya gelen kadar yük öbüründen ayrılır.'],
          answer: 'Plakalarda zıt yükler birikir; C, birim gerilim başına tutulan yüktür (Q = C·V).',
        },
        {
          kind: 'hesap', diff: 1,
          q: `R = ${C1.R / 1000} kΩ, C = ${fmt(C1.C * 1e6, 0)} µF olan bir RC devresinin zaman sabiti kaç saniyedir? Kondansatör pratikte ne kadar sürede dolu sayılır?`,
          given: [`R = ${C1.R} Ω`, `C = ${fmt(C1.C * 1e6, 0)} µF = ${fmt(C1.C * 1e4, 0)} · 10⁻⁴ F`],
          solution: [`τ = R · C = ${C1.R} Ω × ${fmt(C1.C, 4)} F = ${fmt(C1.tau, 1)} s.`, `Pratikte dolu sayılmak için 5τ: 5 × ${fmt(C1.tau, 1)} = ${fmt(5 * C1.tau, 0)} s (%99).`],
          answer: `τ = ${fmt(C1.tau, 1)} s; ≈ ${fmt(5 * C1.tau, 0)} s’de dolu sayılır.`,
          verify: [[C1.tau, 2.2, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: `${fmt(C2.C * 1e6, 0)} µF’lık bir kondansatör ${C2.V} V’a dolu. Kaç mC yük ve kaç mJ enerji depolar?`,
          solution: [`Q = C · V = ${fmt(C2.C * 1e6, 0)} · 10⁻⁶ × ${C2.V} = ${fmt(C2.Q * 1000, 2)} mC.`, `E = ½ · C · V² = ½ × ${fmt(C2.C * 1e6, 0)} · 10⁻⁶ × ${C2.V ** 2} = ${fmt(C2.E * 1000, 2)} mJ.`, `Sağlama: E = ½ · Q · V = ½ × ${fmt(C2.Q * 1000, 2)} mC × ${C2.V} V = ${fmt((C2.Q * C2.V * 1000) / 2, 2)} mJ.`],
          answer: `Q = ${fmt(C2.Q * 1000, 2)} mC, E = ${fmt(C2.E * 1000, 2)} mJ`,
          verify: [[C2.E, (C2.Q * C2.V) / 2, 0.001], [C2.Q * 1000, 2.64, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Uygulamadaki devrede (${C3.V} V, ${C3.R / 1000} kΩ, ${fmt(C3.C * 1e6, 0)} µF) boş kondansatör şarja başladıktan ${C3.t} s sonra kaç volttur?`,
          solution: [`τ = ${C3.R} × ${fmt(C3.C, 6)} = ${fmt(C3.tau, 1)} s.`, `t / τ = ${C3.t} / ${fmt(C3.tau, 1)} ≈ ${fmt(C3.t / C3.tau, 3)}; e^(−${fmt(C3.t / C3.tau, 3)}) ≈ ${fmt(Math.exp(-C3.t / C3.tau), 4)}.`, `V_C = ${C3.V} × (1 − ${fmt(Math.exp(-C3.t / C3.tau), 4)}) ≈ ${fmt(C3.v, 2)} V.`],
          answer: `V_C ≈ ${fmt(C3.v, 2)} V`,
          verify: [[C3.v, 3.119, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Aynı devrede (τ = ${fmt(C3.tau, 1)} s, ${C4.V} V) kondansatör kaç saniyede **${C4.target} V**’a ulaşır?`,
          hint: 'Şarj denklemini t için çöz.',
          solution: [`${C4.target} = ${C4.V} · (1 − e^(−t/τ)) ⇒ e^(−t/τ) = (${C4.V} − ${C4.target}) / ${C4.V} = ${fmt((C4.V - C4.target) / C4.V, 4)}.`, `t = τ · ln(${C4.V} / ${C4.V - C4.target}) = ${fmt(C3.tau, 1)} × ${fmt(Math.log(C4.V / (C4.V - C4.target)), 4)} ≈ ${fmt(C4.t, 2)} s.`],
          answer: `t ≈ ${fmt(C4.t, 2)} s`,
          verify: [[C4.t, 3.811, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `${C5.V0} V’a dolu ${fmt(C5.C * 1e6, 0)} µF’lık bir kondansatör ${C5.R / 1000} kΩ üzerinden boşalıyor. Gerilimi kaç saniyede ${C5.end} V’a iner?`,
          solution: [`τ = ${C5.R} × ${fmt(C5.C, 4)} = ${fmt(C5.tau, 1)} s.`, `Deşarj: ${C5.end} = ${C5.V0} · e^(−t/τ) ⇒ t = τ · ln(${C5.V0} / ${C5.end}) = ${fmt(C5.tau, 1)} × ln ${C5.V0 / C5.end}.`, `ln ${C5.V0 / C5.end} ≈ ${fmt(Math.log(C5.V0 / C5.end), 4)} ⇒ t ≈ ${fmt(C5.t, 2)} s.`, 'Sağlama: gerilim dörtte bire inmiş; her τ’da %37’ye indiğine göre 1τ ile 2τ arasında olmalı.'],
          answer: `t ≈ ${fmt(C5.t, 2)} s`,
          verify: [[C5.t, 6.516, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Uygulamadaki şarj devresinde (${C6.V} V, ${C6.R / 1000} kΩ) anahtar A’ya alındığı anda akım kaç mA? Bir τ sonra akım kaç mA olur?`,
          hint: 'İlk anda boş kondansatör kısa devre gibidir.',
          solution: [`t = 0’da V_C = 0; direncin üzerinde ${C6.V} V vardır: I₀ = ${C6.V} / ${C6.R} = ${fmt(C6.i0 * 1000, 2)} mA.`, `Akım da üstel azalır: I(t) = I₀ · e^(−t/τ).`, `t = τ’da I = ${fmt(C6.i0 * 1000, 2)} × 0,368 ≈ ${fmt(C6.i1 * 1000, 3)} mA. (V_C %63’e çıktığı için dirençte %37 kalmıştır.)`],
          answer: `I₀ = ${fmt(C6.i0 * 1000, 2)} mA, 1τ sonra ≈ ${fmt(C6.i1 * 1000, 2)} mA`,
          verify: [[C6.i1 * 1000, 0.3311, 0.01]],
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Kondansatör neden başta hızlı, sonra giderek yavaş dolar? Dolum akımı üzerinden açıkla.',
          solution: ['Dolum akımı direncin üzerindeki gerilimle belirlenir: I = (V − V_C) / R.', 'Başta V_C = 0: dirençte kaynağın tamamı vardır, akım en büyük, dolum en hızlıdır.', 'Kondansatör doldukça V_C kaynağa yaklaşır; aradaki fark ve dolayısıyla akım küçülür, dolum yavaşlar.', 'Dolum hızı kalan farkla orantılı olduğu için kalan fark her τ’da aynı oranda (%37’sine) iner: bu üstel davranıştır ve matematiksel olarak hiç tam dolmaz; pratikte 5τ’da %99 dolu sayılır.'],
          answer: 'Akım (V − V_C)/R ile kalan farka orantılı; fark küçüldükçe dolum yavaşlar (üstel).',
        },
        {
          kind: 'yorum', diff: 2,
          q: `10 kΩ ve etiketi 470 µF olan bir elektrolitikle %63’e dolma süresini ${fmt(C7.tauMax, 2)} s ölçtün; hesap ${fmt(C7.tauN, 1)} s diyordu. Ölçümü yorumla: devrede hata mı var?`,
          solution: [`Ölçülen τ’dan kapasiteyi geri hesapla: C = τ / R = ${fmt(C7.tauMax, 2)} / 10 000 = ${fmt((C7.tauMax / C7.R) * 1e6, 0)} µF.`, `Bu, etiket değerinin %${fmt(C7.tol * 100, 0)} üstü demek.`, 'Elektrolitik kondansatörlerin toleransı genellikle ±%20’dir; ölçüm bu aralığın sınırında, devre hatası göstermez.', 'Kesin zamanlama gereken yerlerde toleransı küçük (film/seramik) kondansatör ya da ayarlanabilir direnç kullanılır.'],
          answer: `C ≈ ${fmt((C7.tauMax / C7.R) * 1e6, 0)} µF: elektrolitiğin ±%20 toleransı içinde, hata yok.`,
        },
        {
          kind: 'turetme', diff: 3,
          q: 'Şarj denklemi V_C = V(1 − e^(−t/τ)) ile, kondansatörün kaynağın k kesrine (0 < k < 1) ulaşma süresinin t = τ · ln(1/(1 − k)) olduğunu göster. Buradan %63, %95 ve %99 için süreleri τ cinsinden bul.',
          solution: ['V_C = k · V koy: k · V = V(1 − e^(−t/τ)) ⇒ e^(−t/τ) = 1 − k.', 'İki tarafın doğal logaritmasını al: −t/τ = ln(1 − k) ⇒ t = τ · ln(1/(1 − k)).', `k = 0,632: t = τ · ln(1/0,368) ≈ ${fmt(Math.log(1 / 0.368), 2)} τ ≈ 1 τ.`, `k = 0,95: t = τ · ln 20 ≈ ${fmt(Math.log(20), 2)} τ ≈ 3 τ.`, `k = 0,99: t = τ · ln 100 ≈ ${fmt(Math.log(100), 2)} τ ≈ 5 τ (4,6τ). “5τ’da dolar” kuralı buradan gelir.`],
          answer: `t = τ·ln(1/(1−k)): %63 → 1τ, %95 → ${fmt(Math.log(20), 1)}τ, %99 → ${fmt(Math.log(100), 1)}τ`,
          verify: [[Math.log(100), 4.605, 0.001]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: `Bir kapı ışığı, düğmeye basıldıktan yaklaşık ${C8.t} s sonra yanmalı. Devrede ${C8.V} V, bir RC ve kondansatör gerilimi ${C8.vth} V’u geçince LED’i yakan bir karşılaştırıcı var. C = ${fmt(C8.C * 1e6, 0)} µF seçtin; R’yi hesapla, E12’den seç ve gerçek gecikmeyi bul.`,
          hint: 'Eşiğe ulaşma süresi t = τ · ln(V / (V − V_eşik)).',
          solution: [`Eşik kaynağın ${C8.vth}/${C8.V} = ⅔’si: t = τ · ln(${C8.V} / ${C8.V - C8.vth}) = τ · ln 3 ≈ ${fmt(C8.k, 4)} τ.`, `Gereken τ = ${C8.t} / ${fmt(C8.k, 4)} ≈ ${fmt(C8.tau, 3)} s.`, `R = τ / C = ${fmt(C8.tau, 3)} / ${fmt(C8.C, 4)} ≈ ${fmt(C8.R / 1000, 1)} kΩ → E12: ${C8.Rstd / 1000} kΩ.`, `Gerçek gecikme: ${C8.Rstd} × ${fmt(C8.C, 4)} × ${fmt(C8.k, 4)} ≈ ${fmt(C8.tReal, 2)} s.`, 'Not: elektrolitiğin ±%20 toleransı gecikmeyi aynı oranda kaydırır; ayar gerekiyorsa R’nin bir kısmını trimpot yap. Düğme bırakılınca kondansatörü boşaltacak bir yol (ör. ikinci direnç ya da SPDT) da gerekir.'],
          answer: `R ≈ ${fmt(C8.R / 1000, 1)} kΩ → ${C8.Rstd / 1000} kΩ; gecikme ≈ ${fmt(C8.tReal, 2)} s`,
          verify: [[C8.tReal, 2.966, 0.01]],
        },
      ],
    },

    // ================================================================ 3.5
    {
      id: 'l3-bobin',
      intro: [
        { h: 'Akımın değişimine direnen parça' },
        { p: 'Telden geçen akım çevresinde **manyetik alan** oluşturur; tel sarılarak bobin yapılınca alan güçlenir. Akım değişince alan da değişir ve bobinde bu değişime **karşı koyan** bir gerilim indüklenir (Lenz yasası). Bobinin bu özelliğinin ölçüsü **endüktans (L)**, birimi **henry (H)**’dir: 1 H’lik bobinde akım saniyede 1 A değişirse uçlarında 1 V indüklenir.' },
        { formula: 'V_L = L · dI/dt        E = ½ · L · I²', where: 'dI/dt: akımın değişim hızı (A/s). Enerji manyetik alanda depolanır ve akımın karesiyle büyür.' },
        { h: 'RL devresi' },
        { p: 'Anahtar kapandığı anda akım sıfırdır; dirençlerde gerilim düşmez, kaynağın tamamı bobinin üzerindedir ve akım en hızlı o anda artar. Akım büyüdükçe gerilim dirençlere geçer, bobine kalan gerilim ve artış hızı azalır. Sonunda akım değişmez, V_L = 0 olur: kararlı DC’de bobin yalnızca **sargı direnci** olan bir teldir.' },
        { formula: 'I(t) = (V / R) · (1 − e^(−t/τ))        τ = L / R', where: 'R: devrenin **toplam** direnci (bobinin sargı direnci dahil). 1τ’da %63, 5τ’da %99.' },
        { table: { head: ['Özellik', 'Kondansatör', 'Bobin'], rows: [['Enerji', 'Elektrik alanında, ½CV²', 'Manyetik alanda, ½LI²'], ['Ani değişmesine izin vermediği', 'Gerilim', 'Akım'], ['Zaman sabiti', 'τ = R·C', 'τ = L/R'], ['Kararlı DC’de', 'Açık devre', 'Kısa devre (sargı direnci)']] } },
        { box: 'mistake', text: 'τ’yu L·R diye yazmak. RL devresinde τ = L / R: direnç büyüdükçe akım **daha çabuk** oturur (RC’nin tersine). Bir de sargı direncini unutmak: DC’de akımı o da sınırlar.' },
        { box: 'warn', text: 'Bobinin akımı aniden kesilirse dI/dt çok büyür ve **yüzlerce volt**luk bir darbe oluşur; kontakta kıvılcım çıkar, transistörler bozulabilir. Röle ve motor bobinlerine bu yüzden **serbest geçiş diyotu** konur (Seviye 4).' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Bobin akıma mı, akımın değişimine mi karşı koyar? Kararlı DC’de bobin nasıl davranır? Açıkla.',
          solution: ['Bobin akımın kendisine değil **değişimine** karşı koyar: V_L = L · dI/dt, yani akım değişmiyorsa indüklenen gerilim sıfırdır.', 'Akım değişmeye çalışınca bobin, değişimi yavaşlatacak yönde bir gerilim üretir (Lenz yasası).', 'Kararlı DC’de akım sabit olduğundan V_L = 0; bobin yalnızca sargı direnci olan bir tel gibi davranır ve akımı dirençler belirler.'],
          answer: 'Değişimine karşı koyar; kararlı DC’de yalnız sargı direnci olan bir teldir.',
        },
        {
          kind: 'hesap', diff: 1,
          q: `L = ${fmt(I1.L, 1)} H’lik bir bobin, toplam ${I1.R} Ω dirençle bir kaynağa bağlanıyor. Zaman sabiti kaç ms’dir?`,
          solution: [`τ = L / R = ${fmt(I1.L, 1)} / ${I1.R} = ${fmt(I1.tau, 3)} s.`, `ms’ye çevir: ${fmt(I1.tau * 1000, 0)} ms. Akım ≈ 5τ = ${fmt(5 * I1.tau * 1000, 0)} ms’de oturur.`],
          answer: `τ = ${fmt(I1.tau * 1000, 0)} ms`,
          verify: [[I1.tau * 1000, 20, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: `${I2.V} V’luk bir kaynak, ${I2.R} Ω direnç ve sargı direnci ${I2.Rw} Ω olan bir bobin seri. Uzun süre sonra akım kaç A olur?`,
          solution: ['Kararlı DC’de bobin yalnızca sargı direncidir.', `Toplam direnç: ${I2.R} + ${I2.Rw} = ${I2.R + I2.Rw} Ω.`, `I = ${I2.V} / ${I2.R + I2.Rw} = ${fmt(I2.I, 2)} A.`],
          answer: `I = ${fmt(I2.I, 2)} A`,
          verify: [[I2.I, 1, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Uygulamadaki devrede (${I3.V} V, ${I3.R} Ω + ${I3.Rw} Ω sargı, ${I3.L} H) anahtar kapandıktan ${I3.t} s sonra akım kaç mA olur?`,
          solution: [`Son akım: I_son = ${I3.V} / ${I3.Rt} ≈ ${fmt(I3.Ifin * 1000, 1)} mA.`, `τ = ${I3.L} / ${I3.Rt} ≈ ${fmt(I3.tau, 3)} s; t / τ = ${fmt(I3.t / I3.tau, 2)}.`, `I = ${fmt(I3.Ifin * 1000, 1)} × (1 − e^(−${fmt(I3.t / I3.tau, 2)})) ≈ ${fmt(I3.Ifin * 1000, 1)} × ${fmt(1 - Math.exp(-I3.t / I3.tau), 4)} ≈ ${fmt(I3.i * 1000, 0)} mA.`],
          answer: `I ≈ ${fmt(I3.i * 1000, 0)} mA`,
          verify: [[I3.i * 1000, 303.2, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `${fmt(I4.L * 1000, 0)} mH’lik bir bobinden geçen akım ${fmt(I4.dt * 1000, 0)} ms içinde düzgün olarak 0’dan ${fmt(I4.dI * 1000, 0)} mA’e çıkıyor. Bu sürede bobinin uçlarında kaç volt indüklenir?`,
          solution: [`dI/dt = ${fmt(I4.dI, 1)} A / ${fmt(I4.dt, 3)} s = ${fmt(I4.dI / I4.dt, 0)} A/s.`, `V_L = L · dI/dt = ${fmt(I4.L, 2)} × ${fmt(I4.dI / I4.dt, 0)} = ${fmt(I4.V, 1)} V.`],
          answer: `V_L = ${fmt(I4.V, 1)} V`,
          verify: [[I4.V, 2.5, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Uygulamadaki ${I3.L} H’lik bobin, akım ${fmt(I3.Ifin * 1000, 0)} mA’e oturduğunda manyetik alanında kaç joule enerji depolar?`,
          solution: [`E = ½ · L · I² = ½ × ${I3.L} × ${fmt(I3.Ifin, 4)}².`, `${fmt(I3.Ifin, 4)}² ≈ ${fmt(I3.Ifin ** 2, 4)} ⇒ E ≈ ${fmt(I3.E, 3)} J.`, 'Bu enerji, akım kesilince bir yere aktarılmak zorundadır; yol yoksa yüksek gerilim darbesi olarak ortaya çıkar.'],
          answer: `E ≈ ${fmt(I3.E, 2)} J`,
          verify: [[I3.E, 1.033, 0.01]],
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Kondansatör ile bobini; depoladıkları enerji, ani değişmesine izin vermedikleri büyüklük, zaman sabiti ve kararlı DC davranışı bakımından karşılaştır.',
          solution: ['Enerji: kondansatör elektrik alanında (½·C·V²), bobin manyetik alanda (½·L·I²) depolar.', 'Ani değişim: kondansatörün gerilimi, bobinin akımı aniden değişemez.', 'Zaman sabiti: RC’de τ = R·C (R büyüdükçe yavaşlar), RL’de τ = L/R (R büyüdükçe hızlanır).', 'Kararlı DC: kondansatör açık devre (akım geçmez), bobin kısa devre (yalnız sargı direnci).'],
          answer: 'C: elektrik alanı, gerilim sürekli, τ = RC, DC’de açık. L: manyetik alan, akım sürekli, τ = L/R, DC’de kısa.',
        },
        {
          kind: 'yorum', diff: 2,
          q: `Uygulamadaki RL devresinde anahtar kapandıktan ${fmt(I3.tau, 2)} s sonra ampermetre ≈ ${fmt(I3.Ifin * (1 - Math.exp(-1)) * 1000, 0)} mA gösteriyor, birkaç saniye sonra ${fmt(I3.Ifin * 1000, 0)} mA’de duruyor. Bu ölçümler ne anlatıyor?`,
          solution: [`${fmt(I3.Ifin * (1 - Math.exp(-1)) * 1000, 0)} / ${fmt(I3.Ifin * 1000, 0)} ≈ 0,63: akım son değerinin %63’üne ${fmt(I3.tau, 2)} s’de ulaşmış. Demek ki bu süre devrenin zaman sabitidir.`, `τ = L / R’den L = τ · R = ${fmt(I3.tau, 3)} × ${I3.Rt} ≈ ${fmt(I3.tau * I3.Rt, 1)} H: bobinin endüktansı ölçümle doğrulanır.`, `Son akım ${fmt(I3.Ifin * 1000, 0)} mA = ${I3.V} V / ${I3.Rt} Ω: kararlı durumda akımı yalnızca dirençler (sargı dahil) belirliyor.`],
          answer: `Ölçüm τ ≈ ${fmt(I3.tau, 2)} s’yi ve L ≈ ${fmt(I3.tau * I3.Rt, 0)} H’yi doğrular; kararlı akım V / R_toplam.`,
        },
        {
          kind: 'hesap', diff: 3,
          q: `${fmt(I5.L * 1000, 0)} mH’lik bir röle bobininden ${fmt(I5.I * 1000, 0)} mA akıyor. Sürücü transistör akımı ${fmt(I5.dt * 1e6, 0)} µs içinde kesiyor. İndüklenen gerilimi kaba olarak hesapla ve sonucu yorumla.`,
          solution: [`dI/dt ≈ ${fmt(I5.I, 1)} A / ${fmt(I5.dt * 1e6, 0)} µs = ${fmt(I5.I / I5.dt, 0)} A/s.`, `V_L = L · dI/dt ≈ ${fmt(I5.L, 1)} × ${fmt(I5.I / I5.dt, 0)} = ${fmt(I5.V, 0)} V.`, 'Gerçekte gerilim bu değere çıkamadan transistör ya da kontak kırılır/ark yapar; yani bu darbe parçaları bozar.', 'Çözüm: bobine ters paralel bir diyot. Akım kesilince diyot iletir, bobin akımı diyot üzerinden dolaşıp söner; gerilim ~0,7 V ile sınırlanır.'],
          answer: `≈ ${fmt(I5.V, 0)} V: transistörü bozar; serbest geçiş diyotu gerekir.`,
          verify: [[I5.V, 2000, 0.001]],
        },
        {
          kind: 'turetme', diff: 3,
          q: 'Seri RL devresinde V = I·R + L·dI/dt yazılır. Anahtar kapandığı anda (I = 0) akımın artış hızının V/L olduğunu, bu başlangıç eğimiyle çizilen doğrunun son akım değerine tam τ = L/R anında ulaştığını göster.',
          hint: 'Doğru: I = (V/L)·t. Bunu V/R’ye eşitle.',
          solution: ['t = 0’da I = 0 ⇒ I·R = 0, dolayısıyla V = L · dI/dt ⇒ dI/dt = V / L.', 'Bu eğimle sabit artış sürseydi akım I = (V/L) · t olurdu.', 'Son akım V/R’dir (kararlı durumda dI/dt = 0 ⇒ V = I·R).', '(V/L) · t = V/R ⇒ t = L/R = τ.', 'Yorum: τ, akımın “başladığı hızla devam etseydi” son değerine ulaşacağı süredir; gerçek akım yavaşladığı için o anda yalnızca %63’e ulaşır. Aynı yorum RC devresi için de geçerlidir.'],
          answer: 'dI/dt(0) = V/L; (V/L)·t = V/R ⇒ t = L/R = τ.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: `${I6.V} V’luk, bobin direnci ${I6.R} Ω ve endüktansı yaklaşık ${fmt(I6.L * 1000, 0)} mH olan bir röleyi transistörle süreceksin. Serbest geçiş diyotunu nasıl bağlarsın, nasıl seçersin? Bobin akımını, depolanan enerjiyi ve kapanmadan sonra akımın sönme süresini kabaca hesaplayarak gerekçelendir.`,
          solution: [`Bobin akımı: I = ${I6.V} / ${I6.R} = ${fmt(I6.I * 1000, 0)} mA. Depolanan enerji: ½ × ${fmt(I6.L, 1)} × ${fmt(I6.I, 3)}² ≈ ${fmt(I6.E * 1e6, 0)} µJ.`, 'Bağlantı: diyot bobine **ters paralel**; katot +12 V tarafına, anot transistörün kollektörüne (bobinin alt ucuna). Normal çalışmada ters kutuplu olduğu için akım taşımaz.', `Akım kesilince bobin akımı diyot üzerinden dolaşır ve bobin direnciyle söner: τ ≈ L / R = ${fmt(I6.tau * 1000, 2)} ms, ~5τ ≈ ${fmt(5 * I6.tau * 1000, 2)} ms’de biter.`, `Diyot seçimi: tepe akımı bobin akımı kadardır (${fmt(I6.I * 1000, 0)} mA), ters gerilimi en az besleme kadar olmalı: 1N4148 ya da 1N4007 rahatça yeter.`, 'Bedeli: rölenin bırakması biraz yavaşlar; hızlı bırakma gerekirse diyota seri bir zener eklenir.'],
          answer: `Ters paralel diyot (katot +12 V’ta), ör. 1N4007; akım ${fmt(I6.I * 1000, 0)} mA, enerji ≈ ${fmt(I6.E * 1e6, 0)} µJ, sönme ≈ ${fmt(5 * I6.tau * 1000, 2)} ms.`,
          verify: [[I6.I * 1000, 30, 0.001]],
        },
      ],
    },

    // ================================================================ 3.6
    {
      id: 'l3-sensor',
      intro: [
        { h: 'Fiziksel büyüklükten gerilime' },
        { p: 'Bir devre ancak ölçebildiğine tepki verebilir. **Pasif sensörler** (LDR, NTC) kendi başına sinyal üretmez, yalnızca dirençleri değişir; **aktif sensörler** (LM35) beslemeyi alıp doğrudan gerilim verir. Mikrodenetleyiciler direnç değil gerilim ölçtüğü için pasif sensör bir **gerilim bölücünün** koluna konur.' },
        { formula: 'V_çıkış = V · R_alt / (R_üst + R_alt)', where: 'Sensör alt koldaysa sensör direnci artınca çıkış artar; üst koldaysa azalır. Sabit direnci, sensörün ilgilendiğin koşuldaki direncine yakın seçersen çıkış en duyarlı olur.' },
        { table: { head: ['Sensör', 'Ölçtüğü', 'Davranış'], rows: [['LDR', 'Işık', 'Aydınlıkta ~yüz Ω, karanlıkta ~MΩ; doğrusal değil'], ['NTC termistör', 'Sıcaklık', 'Isındıkça direnci düşer (25 °C’ta 10 kΩ); doğrusal değil'], ['LM35', 'Sıcaklık', 'Doğrudan 10 mV/°C, doğrusal']] } },
        { p: 'Bu bankadaki hesaplarda simülatördeki modeller kullanılır: LDR için R = 10 kΩ · (lüks / 10)^(−0,8); NTC için R = 10 kΩ · e^(3950 · (1/T − 1/298,15)), T kelvin cinsinden. LM35 için V_out = 0,01 V/°C · T.' },
        { formula: 'V_out(LM35) = 0,01 · T(°C)', where: '25 °C → 0,25 V; 100 °C → 1,00 V. Besleme 4–30 V.' },
        { fig: plot({ series: [{ fn: (lx) => (5 * ldrR(lx)) / (10000 + ldrR(lx)), label: 'bölücü çıkışı (V)' }], x0: 1, x1: 300, y0: 0, y1: 5, xlabel: 'Işık (lüks)', ylabel: 'V_çıkış (V)', hlines: [{ y: 2.5, label: '10 lx’ta 2,5 V' }] }), caption: '5 V, üstte 10 kΩ, altta LDR: karanlıkta çıkış yüksek, aydınlıkta hızla düşer.' },
        { box: 'mistake', text: 'Bölücünün çıkışına küçük dirençli bir yük bağlamak: yük alt kola paralel gelir ve oranı bozar. Bölücü çıkışı voltmetre ya da analog giriş gibi çok az akım çeken bir yere bağlanmalıdır. Sensörün hangi kolda olduğunu unutmak da programın ters karar vermesine yol açar.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Pasif ve aktif sensör arasındaki farkı açıkla; LDR, NTC ve LM35’i bu iki gruba ayır.',
          solution: ['Pasif sensör kendi başına sinyal üretmez; yalnızca bir özelliği (çoğunlukla direnci) değişir ve okumak için dışarıdan bir akım/gerilim gerekir.', 'Aktif sensör besleme alır ve ölçtüğü büyüklükle orantılı bir sinyali (gerilim) doğrudan üretir.', 'LDR (ışıkla direnç) ve NTC (sıcaklıkla direnç) pasiftir; bölücüyle okunur. LM35 aktiftir: 10 mV/°C çıkış verir.'],
          answer: 'Pasif: LDR, NTC (direnç değişir). Aktif: LM35 (doğrudan gerilim verir).',
        },
        {
          kind: 'hesap', diff: 1,
          q: `LM35’in çıkışında ${fmt(S1.v, 2)} V ölçülüyor. Ortam sıcaklığı kaç °C’tır?`,
          solution: ['LM35 her 1 °C için 10 mV = 0,01 V verir.', `T = ${fmt(S1.v, 2)} / 0,01 = ${fmt(S1.T, 0)} °C.`],
          answer: `T = ${fmt(S1.T, 0)} °C`,
          verify: [[S1.T, 31, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: `Uygulamadaki bölücüde (${S2.V} V, üstte ${S2.top / 1000} kΩ, altta LDR) LDR’nin direnci ${S2.ldr / 1000} kΩ olduğunda çıkış kaç volttur?`,
          solution: [`V = ${S2.V} × ${S2.ldr / 1000} / (${S2.top / 1000} + ${S2.ldr / 1000}) = ${fmt(S2.out, 3)} V.`, 'LDR üstteki dirençten büyük olduğu için çıkış kaynağın yarısından büyük.'],
          answer: `V ≈ ${fmt(S2.out, 2)} V`,
          verify: [[S2.out, 10 / 3, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Aynı bölücüde ortam ışığı ${S3.lx} lx (çok loş). LDR modeli R = 10 kΩ · (lx / 10)^(−0,8) ise LDR direnci ve çıkış gerilimi nedir?`,
          solution: [`R = 10 kΩ × (${S3.lx} / 10)^(−0,8) = 10 kΩ × ${fmt(Math.pow(S3.lx / 10, -0.8), 3)} ≈ ${fmt(S3.R / 1000, 1)} kΩ.`, `V = ${S3.V} × ${fmt(S3.R / 1000, 1)} / (${S3.top / 1000} + ${fmt(S3.R / 1000, 1)}) ≈ ${fmt(S3.out, 2)} V.`, 'Karanlıkta LDR büyüdü, alt kolun payı arttı; çıkış yükseldi.'],
          answer: `R ≈ ${fmt(S3.R / 1000, 1)} kΩ, V ≈ ${fmt(S3.out, 2)} V`,
          verify: [[S3.out, 3.619, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `LDR yerine 10 kΩ’luk NTC (B = 3950) alta konuyor (${S4.V} V, üstte ${S4.top / 1000} kΩ). NTC ${S4.T} °C’ta iken çıkış kaç volttur?`,
          given: ['R_NTC = 10 kΩ · e^(3950 · (1/T − 1/298,15)), T kelvin'],
          solution: [`T = ${S4.T} + 273,15 = ${fmt(S4.T + 273.15, 2)} K.`, `Üs: 3950 × (1/${fmt(S4.T + 273.15, 2)} − 1/298,15) ≈ ${fmt(3950 * (1 / (S4.T + 273.15) - 1 / 298.15), 4)} ⇒ R ≈ ${fmt(S4.R / 1000, 1)} kΩ.`, `V = ${S4.V} × ${fmt(S4.R / 1000, 1)} / (${S4.top / 1000} + ${fmt(S4.R / 1000, 1)}) ≈ ${fmt(S4.out, 2)} V.`, 'Soğukta NTC’nin direnci büyür; NTC alttayken çıkış 25 °C’taki 2,5 V’un üstüne çıkar.'],
          answer: `R_NTC ≈ ${fmt(S4.R / 1000, 1)} kΩ, V ≈ ${fmt(S4.out, 2)} V`,
          verify: [[S4.out, 3.853, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `LM35’in çıkışı ${S5.vref} V referanslı, 10 bitlik (0–${S5.n}) bir analog girişe bağlanıyor. ${S5.T} °C’ta okunan sayı yaklaşık kaçtır? Bir basamak kaç °C’a karşılık gelir?`,
          solution: [`Bir basamak: ${S5.vref} V / ${S5.n} ≈ ${fmt(S5.lsb * 1000, 2)} mV.`, `${S5.T} °C → ${fmt(S5.T * 0.01, 2)} V → ${fmt(S5.T * 0.01, 2)} / ${fmt(S5.lsb, 5)} ≈ ${S5.code}.`, `Çözünürlük: ${fmt(S5.lsb * 1000, 2)} mV / (10 mV/°C) ≈ ${fmt(S5.res, 2)} °C. Yarım dereceden ince farkları bu düzenle göremezsin.`],
          answer: `≈ ${S5.code}; bir basamak ≈ ${fmt(S5.res, 2)} °C`,
          verify: [[S5.res, 0.4888, 0.01]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Bir öğrenci LDR ile 10 kΩ’un yerini değiştirmiş (LDR üstte). Program “çıkış 2,5 V’un üstündeyse lambayı yak” diyor. Lamba gündüz yanıyor, gece sönüyor. Neden? İki farklı çözüm öner.',
          solution: ['LDR üstteyken çıkış, alttaki sabit 10 kΩ’un üzerindeki gerilimdir: V = V · 10k / (R_LDR + 10k).', 'Gündüz R_LDR küçük ⇒ çıkış yüksek; gece R_LDR büyük ⇒ çıkış düşük. Davranış tersine dönmüş, program da buna göre ters karar veriyor.', 'Çözüm 1: LDR’yi yeniden alt kola al (karanlıkta çıkış artar).', 'Çözüm 2: bağlantıyı bırak, programdaki koşulu tersine çevir (“2,5 V’un altındaysa yak”). İkisi de doğrudur; önemli olan donanım ile programın tutarlı olması.'],
          answer: 'LDR üstte olduğu için çıkış karanlıkta düşüyor; LDR’yi alta al ya da koşulu ters çevir.',
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Bölücüdeki sabit direnci neden sensörün ilgilendiğin koşuldaki direncine yakın seçeriz? Çok büyük ya da çok küçük seçersek ne olur?',
          solution: ['Bölücünün çıkışı, iki direnç birbirine yakınken en duyarlıdır: sensör direncindeki küçük bir değişim çıkışı en çok o bölgede oynatır.', 'Sabit direnç sensörden çok büyükse çıkış sıfıra, çok küçükse kaynağa yapışır; sensör değişse de çıkış neredeyse kımıldamaz.', 'Örnek: oda sıcaklığında 10 kΩ olan NTC için 10 kΩ seçilir; 25 °C civarında çıkış 2,5 V etrafında ve en hızlı değişir.'],
          answer: 'Eşit dirençlerde çıkış en duyarlıdır; uç değerlerde çıkış sınırlara yapışır.',
        },
        {
          kind: 'hesap', diff: 3,
          q: `Uygulamadaki bölücüde (${S7.V} V, ${S7.top / 1000} kΩ + LDR ${S7.ldr / 1000} kΩ) çıkışa ${S7.load / 1000} kΩ giriş dirençli bir modül bağlanıyor. Çıkış kaç volta düşer? Sonucu yorumla.`,
          solution: [`Yük alt kola paralel gelir: ${S7.ldr / 1000} kΩ ∥ ${S7.load / 1000} kΩ = ${fmt(S7.par / 1000, 1)} kΩ.`, `V = ${S7.V} × ${fmt(S7.par / 1000, 1)} / (${S7.top / 1000} + ${fmt(S7.par / 1000, 1)}) ≈ ${fmt(S7.out, 2)} V (yüksüz 2,5 V idi).`, 'Yük bölücünün oranını bozdu ve çıkış %33 düştü. Ölçüm sensörü değil yükü yansıtıyor.', 'Çözüm: girişi çok yüksek dirençli bir yere bağlamak (analog giriş, op-amp tamponu) ya da bölücü dirençlerini yükten çok küçük seçmek.'],
          answer: `≈ ${fmt(S7.out, 2)} V: yük alt kola paralel gelip oranı bozdu.`,
          verify: [[S7.out, 5 / 3, 0.001]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: `10 kΩ’luk NTC (B = 3950) ve ${S6.V} V ile bir “aşırı ısınma” göstergesi yapacaksın: sıcaklık arttıkça çıkış **artmalı** ve 50 °C civarında en duyarlı olmalı. NTC’yi hangi kola koyarsın, sabit direnç ne olmalı? 25 °C ve 50 °C’taki çıkışları hesapla.`,
          solution: ['Sıcaklık artınca NTC’nin direnci düşer. Çıkışın artması için NTC **üst** kola konur: üst kol küçüldükçe alt koldaki sabit direncin payı artar.', `50 °C’ta NTC: 10 kΩ · e^(3950 · (1/323,15 − 1/298,15)) ≈ ${fmt(S6.r50 / 1000, 2)} kΩ. En duyarlı nokta için sabit direnç buna yakın seçilir: E12’den ${S6.Rb / 1000} kΩ.`, `25 °C: V = ${S6.V} × ${fmt(S6.Rb / 1000, 1)} / (${fmt(S6.r25 / 1000, 1)} + ${fmt(S6.Rb / 1000, 1)}) ≈ ${fmt(S6.v25, 2)} V.`, `50 °C: V = ${S6.V} × ${fmt(S6.Rb / 1000, 1)} / (${fmt(S6.r50 / 1000, 2)} + ${fmt(S6.Rb / 1000, 1)}) ≈ ${fmt(S6.v50, 2)} V.`, 'Eşik olarak ~2,4 V seçen bir karşılaştırıcı ya da program 50 °C’ta alarm verir. Not: NTC’den geçen akım onu biraz ısıtır; bu yüzden bölücü akımını küçük tutmak iyidir.'],
          answer: `NTC üstte, alta ${S6.Rb / 1000} kΩ; 25 °C’ta ≈ ${fmt(S6.v25, 2)} V, 50 °C’ta ≈ ${fmt(S6.v50, 2)} V.`,
          verify: [[S6.r50, 3588, 0.01], [S6.v50, 2.395, 0.01]],
        },
        {
          kind: 'yorum', diff: 3,
          q: 'LM35 ile NTC bölücüsünü bir sıcaklık ölçümü için karşılaştır: doğrusallık, okuma kolaylığı, besleme ve ölçebildiği aralık açısından hangisini ne zaman seçersin?',
          solution: ['Doğrusallık: LM35 doğrusaldır (10 mV/°C), sıcaklık = gerilim / 0,01. NTC üsteldir; sıcaklığa çevirmek için formül ya da tablo gerekir.', 'Duyarlılık: NTC bölücüsü 25 °C civarında derece başına on milivoltlarca değişebilir; LM35’in 10 mV/°C’ı küçüktür ama sabittir.', 'Besleme: LM35 en az ~4 V ister; NTC bölücüsü 3,3 V’ta da çalışır.', 'Aralık: basit bağlantıdaki LM35 0 °C altını gösteremez; NTC eksi sıcaklıklarda da çalışır.', 'Seçim: hızlı ve kolay okuma için LM35; düşük gerilim, ucuzluk ya da eksi sıcaklık için NTC.'],
          answer: 'LM35: doğrusal, kolay; ≥4 V ister, 0 °C altı yok. NTC: ucuz, düşük gerilimde ve eksi sıcaklıkta çalışır ama doğrusal değil.',
        },
      ],
    },

    // ================================================================ 3.7
    {
      id: 'l3-anahtar',
      intro: [
        { h: 'Anahtarların dili' },
        { p: 'Anahtar adları iki kelimeyle çözülür. **Kutup (pole)**, anahtarın aynı anda kumanda ettiği ayrı devre sayısıdır; **konum (throw)**, her kutbun bağlanabildiği uç sayısıdır. Ortak uca **COM** denir. SPDT’de tek bir COM vardır ve ya A’ya ya B’ye bağlanır.' },
        { table: { head: ['Kısaltma', 'Anlamı', 'Uç sayısı', 'Örnek'], rows: [['SPST', 'Tek kutup, tek konum', '2', 'Aç/kapa, buton'], ['SPDT', 'Tek kutup, iki konum', '3', 'Vavien anahtarı'], ['DPDT', 'İki kutup, iki konum', '6', 'Motor yön değiştirme'], ['NO / NC', 'Normalde açık / kapalı', '—', 'Röle kontağı, kapı sensörü']] } },
        { h: 'Vavien (iki yerden kontrol)' },
        { p: 'İki SPDT’nin A uçları birbirine, B uçları birbirine bağlanır; bir anahtarın COM’u kaynağa, öbürününki lambaya gider. İki anahtar **aynı** hattı seçince yol tamamlanır; hangisi çevrilirse çevrilsin durum tersine döner. Ortaya hatları çaprazlayan anahtarlar (DPDT ile) eklenerek istenen sayıda noktadan kontrol edilebilir.' },
        { fig: sketch(`${sym.battery(30, 90, '9 V')}${sym.wire([[30, 65], [30, 40], [80, 40]])}${sym.dot(80, 40)}${sym.text(80, 30, 'S1', 'sk-t')}<path class="sk-s" d="M80 40 L130 25"/>${sym.dot(135, 25)}${sym.dot(135, 55)}${sym.wire([[135, 25], [225, 25]])}${sym.wire([[135, 55], [225, 55]])}${sym.dot(225, 25)}${sym.dot(225, 55)}<path class="sk-s" d="M280 40 L230 25"/>${sym.dot(280, 40)}${sym.text(280, 30, 'S2', 'sk-t')}${sym.wire([[280, 40], [320, 40], [320, 78]])}${sym.lamp(320, 90, '')}${sym.wire([[320, 102], [320, 150], [30, 150], [30, 115]])}${sym.text(180, 20, 'A hattı', 'sk-t')}${sym.text(180, 70, 'B hattı', 'sk-t')}`, 360, 165), caption: 'İki SPDT ile vavien: S1 A’da, S2 A’da → lamba yanar.' },
        { h: 'Akıllı anahtarlar ve mantık' },
        { list: ['**Reed:** cam tüpteki iki manyetik dil, mıknatıs yaklaşınca birleşir (kapı/pencere alarmı).', '**Eğim (tilt):** içindeki bilye dik konumda kontakları birleştirir, eğilince açar (devrilme alarmı).', '**Seri anahtarlar = VE (AND):** akım ancak hepsi kapalıyken geçer. **Paralel anahtarlar = VEYA (OR):** biri kapalı olması yeter.'] },
        { box: 'mistake', text: 'SPDT’nin COM ucunu A ya da B sanmak: kaynak ya da yük COM’a bağlanmalıdır, yoksa anahtar bir konumda devreyi hiç kapatmaz. Gerçek kontaklar kapanırken birkaç milisaniye **sıçrar**; reed ve eğim anahtarları da yalnız küçük akımlar içindir.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'SPST, SPDT ve DPDT anahtarlarda “kutup” ve “konum” ne demektir? Her birinin kaç ucu vardır?',
          solution: ['Kutup: anahtarın aynı anda kumanda ettiği ayrı devre sayısı. Konum: her kutbun bağlanabildiği uç sayısı.', 'SPST: 1 kutup, 1 konum → 2 uç (aç/kapa).', 'SPDT: 1 kutup, 2 konum → COM + A + B = 3 uç.', 'DPDT: 2 kutup, 2 konum → her kutup için 3 uç, toplam 6.'],
          answer: 'SPST 2 uç, SPDT 3 uç, DPDT 6 uç.',
        },
        {
          kind: 'kavram', diff: 1,
          q: 'Vavien devresinde iki SPDT nasıl bağlanır ve lamba hangi durumda yanar? Herhangi bir anahtarı çevirmenin neden lambanın durumunu tersine çevirdiğini açıkla.',
          solution: ['S1’in COM’u kaynağa, S2’nin COM’u lambaya; A uçları birbirine (A hattı), B uçları birbirine (B hattı) bağlanır.', 'İki anahtar aynı hattı seçince (A–A ya da B–B) kaynak → hat → lamba yolu tamamlanır: lamba yanar. Farklı hatları seçerlerse yol açıktır.', 'Bir anahtar çevrilince “aynı hat” durumu “farklı hat”a (ya da tersine) döner; bu yüzden hangisi çevrilirse çevrilsin lamba durumu değişir.'],
          answer: 'A–A ve B–B hatları; lamba iki anahtar aynı hattayken yanar, her çevirme durumu tersine çevirir.',
        },
        {
          kind: 'hesap', diff: 1,
          q: `Vavien devresindeki ampul ${A1.R} Ω dirençli ve ${A1.V} V’a bağlı. Yandığında akımı ve gücü nedir? Anahtar ve kablo dirençlerini ihmal et.`,
          solution: [`I = V / R = ${A1.V} / ${A1.R} = ${fmt(A1.I, 1)} A.`, `P = V · I = ${A1.V} × ${fmt(A1.I, 1)} = ${fmt(A1.P, 1)} W.`, `Sağlama: P = I² · R = ${fmt(A1.I, 1)}² × ${A1.R} = ${fmt(A1.I ** 2 * A1.R, 1)} W.`],
          answer: `I = ${fmt(A1.I, 1)} A, P = ${fmt(A1.P, 1)} W`,
          verify: [[A1.P, A1.I ** 2 * A1.R, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Uzun bir koridorda lamba ${A2.n} yerden kontrol ediliyor: iki uçta SPDT, ortada iki çapraz (DPDT) anahtar. Kaç farklı konum birleşimi vardır, lamba kaçında yanar?`,
          hint: 'Her anahtarı çevirmek lambayı tersine döndürür.',
          solution: [`Her anahtarın 2 konumu var: 2^${A2.n} = ${A2.comb} birleşim.`, 'Herhangi bir anahtarı çevirmek lambanın durumunu tersine çevirir.', `Birleşimleri, yalnızca bir anahtarın konumu farklı olan çiftlere ayırabiliriz; her çiftte biri yanık biri sönük. Bu yüzden tam yarısında yanar: ${A2.on}.`],
          answer: `${A2.comb} birleşimin ${A2.on}’inde yanar.`,
          verify: [[A2.on, 8, 0]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Alarm kolunda 5 V → reed → eğim anahtarı → buzzer seri bağlı. Reed mıknatıs yakınken kapanır, eğim anahtarı dikken kapalıdır. Dört durum için (mıknatıs yakın/uzak × dik/eğik) buzzer’ın öttüğü durumları tablo hâlinde yaz. Bu bağlantı hangi mantık işlemidir? Anahtarlar paralel olsaydı tablo nasıl olurdu?',
          solution: ['Seri bağlantıda akım ancak iki anahtar da kapalıyken geçer.', 'Mıknatıs yakın + dik: iki kontak kapalı → **öter**. Diğer üç durumda (biri ya da ikisi açık) → susar.', 'Bu, VE (AND) işlemidir: çıkış = reed VE eğim.', 'Paralel bağlansaydı akım iki koldan birinden geçebilirdi: yalnızca mıknatıs uzak + eğik durumunda susar, diğer üçünde öter: VEYA (OR).'],
          answer: 'Seri: yalnız “yakın + dik” durumunda öter (VE). Paralel: yalnız “uzak + eğik” durumunda susar (VEYA).',
        },
        {
          kind: 'hesap', diff: 2,
          q: `Kapalı bir anahtarın kontak direnci ${fmt(A3.rc * 1000, 0)} mΩ. ${A3.V} V ve ${A3.R} Ω’luk ampulle seri iken kontakta ne kadar gerilim düşer ve kaç mW ısı oluşur?`,
          solution: [`Akım: I = ${A3.V} / (${A3.R} + ${fmt(A3.rc, 2)}) ≈ ${fmt(A3.I, 3)} A (kontak direnci ihmal edilebilir).`, `Kontaktaki düşüm: V = I · R = ${fmt(A3.I, 3)} × ${fmt(A3.rc, 2)} ≈ ${fmt(A3.dv * 1000, 1)} mV.`, `Isı: P = I² · R ≈ ${fmt(A3.p * 1000, 1)} mW.`, 'Kapalı anahtar pratikte bir teldir; ama kontaklar oksitlenir ya da aşınırsa direnç büyür ve ısı artar.'],
          answer: `≈ ${fmt(A3.dv * 1000, 0)} mV ve ≈ ${fmt(A3.p * 1000, 1)} mW`,
          verify: [[A3.dv * 1000, 15, 0.01]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Kurulan vavien devresinde lamba yalnızca S2 A konumundayken yanıyor; S1’i çevirmek hiçbir şeyi değiştirmiyor. Kontrolde pilin + ucunun S1’in COM ucuna değil **A** ucuna bağlandığı görülüyor. Gözlemi açıkla ve düzelt.',
          solution: ['Pil S1’in A ucuna bağlanınca A hattına S1’in konumundan bağımsız olarak doğrudan gerilim gelir; S1’in COM’u boşta kalır.', 'B hattını besleyebilecek tek yol S1’in COM’u üzerindendi; COM boşta olduğu için B hattı hiçbir zaman gerilim almaz.', 'Bu yüzden lamba, yalnızca S2 A hattını seçtiğinde (A hattı → S2 COM → lamba) yanar; S1 artık devrede işlevsizdir.', 'Düzeltme: pilin + ucunu S1’in COM ucuna taşı. Kural: kaynak ve yük daima COM uçlarına, hatlar A ve B uçlarına bağlanır.'],
          answer: 'Pil A ucunda olduğu için A hattı hep beslenir, B hattı hiç beslenmez; pili S1’in COM ucuna bağla.',
        },
        {
          kind: 'hesap', diff: 3,
          q: `Bir buton kapanırken kontakları yaklaşık ${fmt(A4.bounce * 1000, 0)} ms boyunca sıçrıyor. Butonu saniyede ${A4.fs} kez okuyan bir devre bu sürede kaç okuma yapar? Bu neden sorun olur?`,
          solution: [`Okuma aralığı: 1 / ${A4.fs} = 1 ms.`, `${fmt(A4.bounce * 1000, 0)} ms boyunca ≈ ${fmt(A4.reads, 0)} okuma yapılır; bu okumalar açık/kapalı arasında rastgele değişebilir.`, 'Devre tek basışı birkaç basış sanabilir (ör. bir sayaç birden fazla artar).', 'Çözüm: okumayı birkaç on ms bekleterek doğrulamak ya da bir RC filtre ile kontağı yumuşatmak (debounce).'],
          answer: `≈ ${fmt(A4.reads, 0)} okuma; tek basış birden çok basış gibi algılanabilir.`,
          verify: [[A4.reads, 5, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Bir reed anahtarın kontakları en fazla ${fmt(A5.reedMax, 1)} A taşıyabiliyor. ${A5.V} V, ${A5.P} W’lık bir ampulü doğrudan bu reed ile anahtarlayabilir misin?`,
          solution: [`Ampul akımı: I = P / V = ${A5.P} / ${A5.V} ≈ ${fmt(A5.I, 2)} A.`, `${fmt(A5.I, 2)} A > ${fmt(A5.reedMax, 1)} A: reed’in sınırı aşılır; kontaklar ısınır, aşınır ya da kaynak yapar.`, 'Ayrıca soğuk ampulün ilk andaki direnci küçüktür; açılış akımı daha da büyüktür.', 'Çözüm: reed bir transistörü ya da röleyi sürsün, büyük akımı o taşısın.'],
          answer: `Hayır: ≈ ${fmt(A5.I, 2)} A, sınırın üstünde; reed bir röle/transistör sürmeli.`,
          verify: [[A5.I, 0.8333, 0.01]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Bir arabanın iç lambası, dört kapıdan **herhangi biri** açıldığında yanmalı; ama gece sürüşte sürücü lambayı ana bir anahtarla tamamen kapatabilmeli. Kapı anahtarları kapı açılınca kapanıyor. Devreyi anahtarlarla tasarla, mantık ifadesini yaz ve gerekçelendir.',
          solution: ['“Herhangi biri” koşulu VEYA’dır: dört kapı anahtarı **paralel** bağlanır (K1 ∨ K2 ∨ K3 ∨ K4).', '“Ana anahtar kapalıyken asla yanmasın” koşulu VE’dir: ana anahtar S bu paralel gruba **seri** bağlanır.', 'Mantık: Lamba = S ∧ (K1 ∨ K2 ∨ K3 ∨ K4).', 'Bağlantı: + → S → (dört kapı anahtarının paralel grubu) → lamba → −.', 'Gerekçe: S açıkken hiçbir yol yok; S kapalıyken kapılardan biri açılınca (anahtarı kapanınca) yol tamamlanır.'],
          answer: 'Kapı anahtarları paralel (VEYA), ana anahtar bunlara seri (VE): Lamba = S ∧ (K1 ∨ K2 ∨ K3 ∨ K4).',
        },
        {
          kind: 'turetme', diff: 3,
          q: 'İki uçta birer SPDT ve ortada n tane çapraz anahtar bulunan bir koridor devresinde, herhangi bir anahtarı çevirmenin lambanın durumunu tersine çevirdiğini kabul ederek lambanın toplam birleşimlerin tam yarısında yandığını göster.',
          hint: 'Bir anahtarı sabit seçip birleşimleri çiftlere ayır.',
          solution: ['Toplam anahtar sayısı n + 2; her biri iki konumlu ⇒ 2^(n+2) birleşim.', 'Herhangi bir anahtarı (ör. S1) seç. Her birleşimi, yalnızca S1’in konumu farklı olan birleşimle eşleştir; bu, birleşimleri 2^(n+1) çifte ayırır.', 'Varsayıma göre S1’i çevirmek lambayı tersine çevirir: her çiftte bir birleşimde lamba yanık, öbüründe sönüktür.', 'Dolayısıyla yanan birleşim sayısı tam olarak çift sayısıdır: 2^(n+1) = toplamın yarısı.', 'Örnek: n = 1 için 8 birleşimin 4’ünde, n = 2 için 16’nın 8’inde yanar.'],
          answer: 'Birleşimler S1’e göre çiftlere ayrılır, her çiftte bir yanık: yanan sayısı 2^(n+1), yani yarısı.',
        },
      ],
    },
  ],
};
