// Soru Bankası — Seviye 17: diyot, BJT ve MOSFET devreleri (üniversite)
// Tüm sayılar aşağıdaki sabitlerden hesaplanır; ders dosyasındaki değerler yalnız bağımsız denetim (verify) için alınır.
import { plot } from '../lessons/kit.js';
import { D1, Q as LQ, GM as LGM, ID5, VOV5, GM5, VG5, NVT as LNVT } from '../lessons/l17.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',').replace('-', '−');
const Q = (kind, diff, q, solution, answer, more = {}) => ({ kind, diff, q, solution, answer, ...more });
const par = (a, b) => (a * b) / (a + b);

// ---------------------------------------------------------------- 17.1 diyot
const VT = 0.02585; // 25 °C
const N = 1.9;
const NVT = N * VT;
const IS = 0.01 * Math.exp(-0.72 / NVT); // 10 mA’de 0,72 V noktasından
const vd = (I) => NVT * Math.log(I / IS + 1);
/** Seri R’li diyot devresinde çalışma noktası (akımı yük doğrusundan, gerilimi logaritmadan güncelle) */
function solveD(Vs, R, steps = 50) {
  let I = (Vs - 0.7) / R;
  const it = [];
  for (let k = 0; k < steps; k++) {
    const V = vd(I);
    I = (Vs - V) / R;
    if (k < 3) it.push({ V, I });
  }
  return { I, V: vd(I), it };
}
const d1 = solveD(5, 1000);
const d1rd = NVT / d1.I;
const dDec = NVT * Math.log(10);
const d7 = { vac: 0.1, R: 1000 };
d7.v = (d7.vac * d1rd) / (d7.R + d1rd);
const d10 = { Vs: 5, I: 1e-3, Rsel: 4300 };
d10.Vd = vd(d10.I);
d10.R = (d10.Vs - d10.Vd) / d10.I;
d10.op = solveD(d10.Vs, d10.Rsel);
d10.rd = NVT / d10.op.I;
const d12 = solveD(2, 100);
// Parçalı doğrusal model: 1 mA ve 10 mA noktalarından geçen doğru
const pwl = { rD: (vd(10e-3) - vd(1e-3)) / 9e-3 };
pwl.Vg = vd(1e-3) - pwl.rD * 1e-3;
pwl.I = (5 - pwl.Vg) / (1000 + pwl.rD);

const ivPlot = plot({
  series: [
    { fn: (v) => IS * (Math.exp(v / NVT) - 1) * 1000, label: '1N4148 (üstel)' },
    { fn: (v) => (5 - v) / 1000 * 1000, label: 'yük doğrusu', dash: true },
  ],
  x0: 0, x1: 0.8, y0: 0, y1: 8,
  xlabel: 'V_D / V', ylabel: 'I_D / mA',
  marks: [{ x: d1.V, y: d1.I * 1000, label: 'Q' }],
});

// ---------------------------------------------------------------- 17.2 kırpıcı
const RC_ = 1050;
const k4 = { Vp: 5, Vb: 3 };
{
  let v = k4.Vb + 0.7;
  for (let i = 0; i < 50; i++) v = k4.Vb + vd((k4.Vp - v) / RC_);
  k4.vout = v;
  k4.I = (k4.Vp - v) / RC_;
}
const k7 = { Vp: 5, I: 1e-3, f: 50, C: 100e-6 };
k7.dV = k7.I / (k7.f * k7.C);
k7.V0 = 2 * k7.Vp - 2 * 0.7;
k7.Vout = k7.V0 - k7.dV;
const k9 = { f: 1e3, RL: 10e3, C: 1e-6 };
k9.T = 1 / k9.f;
k9.sag = k9.T / 2 / (k9.RL * k9.C);
k9.sagExact = 1 - Math.exp(-k9.T / 2 / (k9.RL * k9.C));
const k11 = { Vin: 12, Vdd: 3.3, Vf: 0.3, Imax: 1e-3, Rsel: 10e3 };
k11.R = (k11.Vin - k11.Vdd - k11.Vf) / k11.Imax;
k11.I = (k11.Vin - k11.Vdd - k11.Vf) / k11.Rsel;

const clipPlot = plot({
  series: [
    { fn: (t) => 5 * Math.sin(2 * Math.PI * 50 * t * 1e-3), label: 'giriş', dash: true, color: '#94a3b8' },
    { fn: (t) => { const v = 5 * Math.sin(2 * Math.PI * 50 * t * 1e-3); return Math.max(-0.68, Math.min(3.68, v)); }, label: 'çıkış (V_bias = 3 V)' },
  ],
  x0: 0, x1: 40, y0: -5.5, y1: 5.5,
  xlabel: 't / ms', ylabel: 'V',
  hlines: [{ y: 3.68, label: '≈ V_bias + V_D' }, { y: -0.68, label: '≈ −V_D' }],
});

// ---------------------------------------------------------------- 17.3 BJT kutuplama
const B = { Vcc: 12, R1: 22e3, R2: 4.7e3, RC: 2.2e3, RE: 470, beta: 250, Vbe: 0.68 };
B.Vth = (B.Vcc * B.R2) / (B.R1 + B.R2);
B.Rth = par(B.R1, B.R2);
const bjt = (beta, Vbe = B.Vbe, RE = B.RE, Vth = B.Vth, Rth = B.Rth) => {
  const Ib = (Vth - Vbe) / (Rth + (beta + 1) * RE);
  const Ic = beta * Ib;
  const Ie = (beta + 1) * Ib;
  return { Ib, Ic, Ie };
};
const b3 = bjt(B.beta);
b3.Vce = B.Vcc - b3.Ic * B.RC - b3.Ie * B.RE;
const b5 = bjt(150);
const b6 = { Ic: (B.Vth - B.Vbe) / B.RE };
const b7 = { Ib: (B.Vth - B.Vbe) / B.Rth };
b7.Ic = B.beta * b7.Ib;
b7.Isat = (B.Vcc - 0.2) / B.RC;
const b9 = { S: (B.Rth + B.RE) / (B.Rth + (B.beta + 1) * B.RE) };
const b11 = { Vcc: 12, Ic: 2e-3, VE: 1.2, betaMin: 100, Vbe: 0.68 };
b11.RCcalc = (b11.Vcc - b11.VE) / 2 / b11.Ic;
b11.RC = 2700;
b11.REcalc = b11.VE / b11.Ic;
b11.RE = 620;
b11.VB = b11.VE + b11.Vbe;
b11.Idiv = 10 * (b11.Ic / b11.betaMin);
b11.R2calc = b11.VB / b11.Idiv;
b11.R2 = 9.1e3;
b11.R1calc = (b11.Vcc - b11.VB) / (b11.Idiv + b11.Ic / b11.betaMin);
b11.R1 = 47e3;
b11.Vth = (b11.Vcc * b11.R2) / (b11.R1 + b11.R2);
b11.Rth = par(b11.R1, b11.R2);
b11.op250 = bjt(250, b11.Vbe, b11.RE, b11.Vth, b11.Rth);
b11.op100 = bjt(100, b11.Vbe, b11.RE, b11.Vth, b11.Rth);
b11.Vce = b11.Vcc - b11.op250.Ic * b11.RC - b11.op250.Ie * b11.RE;

// ---------------------------------------------------------------- 17.4 ortak emetör (I_C dersteki 17.3 değeri)
const IC4 = LQ.Ic;
const gm = IC4 / VT;
const rpi = 250 / gm;
const re = 1 / gm;
const AvB = -gm * 2200;
const AvU = -2200 / (re + 470);
const AvUx = (-250 * 2200) / (rpi + 251 * 470);
const RinB = par(B.Rth, rpi);
const RinU = par(B.Rth, 251 * (re + 470));
const c7 = { RL: 10e3, Rs: 600 };
c7.Av = -gm * par(2200, c7.RL);
c7.k = RinB / (RinB + c7.Rs);
c7.Avs = c7.Av * c7.k;
const c2 = { Ic: 1e-3, beta: 100 };
c2.gm = c2.Ic / VT;
c2.rpi = c2.beta / c2.gm;
const hd2 = 0.004 / (4 * VT);
const c11 = { target: 20, fmin: 100 };
c11.RE1calc = 2200 / c11.target - re;
c11.RE1 = 100;
c11.RE2 = 360;
c11.Av = 2200 / (re + c11.RE1);
c11.Cmin = 1 / (2 * Math.PI * c11.fmin * ((re + c11.RE1) / 10));

// ---------------------------------------------------------------- 17.5 MOSFET
const M = { Vdd: 12, R1: 1e6, R2: 680e3, RS: 470, RD: 1000, k: 0.3, Vth: 2.1 };
M.VG = (M.Vdd * M.R2) / (M.R1 + M.R2);
M.Vov = (-1 + Math.sqrt(1 + 2 * M.k * M.RS * (M.VG - M.Vth))) / (M.k * M.RS);
M.ID = (M.k / 2) * M.Vov ** 2;
M.VS = M.ID * M.RS;
M.VD = M.Vdd - M.ID * M.RD;
M.VDS = M.VD - M.VS;
M.gm = M.k * M.Vov;
M.Av = -M.gm * M.RD;
M.Av510 = -M.gm * 510;
const m2 = { k: 2e-3, Vth: 1, Vgs: 3 };
m2.ID = (m2.k / 2) * (m2.Vgs - m2.Vth) ** 2;
const m10 = { gmB: M.ID / VT };
const m11 = { ID: 2e-3, RS: 470, R2: 680e3, R1sel: 1.8e6, RD: 3300 };
m11.Vov = Math.sqrt((2 * m11.ID) / M.k);
m11.VS = m11.ID * m11.RS;
m11.VG = M.Vth + m11.Vov + m11.VS;
m11.R1 = (m11.R2 * (M.Vdd - m11.VG)) / m11.VG;
m11.VGsel = (M.Vdd * m11.R2) / (m11.R1sel + m11.R2);
m11.Vov2 = (-1 + Math.sqrt(1 + 2 * M.k * m11.RS * (m11.VGsel - M.Vth))) / (M.k * m11.RS);
m11.ID2 = (M.k / 2) * m11.Vov2 ** 2;
m11.VD = M.Vdd - m11.ID2 * m11.RD;
m11.VDS = m11.VD - m11.ID2 * m11.RS;
m11.Av = M.k * m11.Vov2 * m11.RD;
const vthShift = (Vth) => { const v = (-1 + Math.sqrt(1 + 2 * M.k * m11.RS * (m11.VGsel - Vth))) / (M.k * m11.RS); return (M.k / 2) * v * v; };
m11.IDlo = vthShift(M.Vth + 0.1);

export default {
  level: 17,
  lessons: [
    // ================================================================ 17.1
    {
      id: 'l17-diyot',
      intro: [
        { h: 'Shockley denklemi' },
        { formula: 'I_D = I_S · (e^(V_D / nV_T) − 1)      V_D = nV_T · ln(I_D/I_S + 1)      V_T = kT/q ≈ 25,85 mV (25 °C)', where: `I_S: doyma akımı (fA–nA), n: idealite faktörü (1–2). Derste kullanılan 1N4148 modeli: 10 mA’de 0,72 V, n = 1,9 → nV_T ≈ ${fmt(NVT * 1000, 1)} mV, I_S ≈ ${fmt(IS * 1e9, 1)} nA.` },
        { p: 'Diyot doğrusal olmayan bir elemandır: gerilim akımın **logaritmasıyla** büyür. Akım 10 kat artınca V_D yalnız nV_T·ln 10 kadar (n = 1’de ≈ 60 mV, n = 1,9’da ≈ 113 mV) artar; “iletimde ≈ 0,7 V” yaklaşımının işe yaramasının nedeni budur.' },
        { h: 'Çalışma noktası' },
        { p: 'KGY: V_s = I_D·R + V_D → I_D = (V_s − V_D)/R. Bu **yük doğrusu** eksenleri (V_s, 0) ve (0, V_s/R) noktalarında keser; diyot eğrisiyle kesişimi çalışma noktası **Q**’dur. Kapalı çözüm yoktur: grafikle ya da yinelemeyle bulunur. Yinelemede akım yük doğrusundan, gerilim logaritmadan güncellenir (ters sıra ıraksar).' },
        { fig: ivPlot, caption: 'Uygulama devresi (5 V, 1 kΩ): diyot eğrisi ile yük doğrusunun kesişimi Q.' },
        { table: { head: ['Model', 'Varsayım', '5 V / 1 kΩ devresinde I_D'], rows: [['İdeal', 'İletimde 0 V', '5,00 mA'], ['Sabit düşüm', 'İletimde 0,7 V', '4,30 mA'], ['Parçalı doğrusal', `V_γ ≈ ${fmt(pwl.Vg, 3)} V + r_D ≈ ${fmt(pwl.rD, 1)} Ω`, `${fmt(pwl.I * 1000, 2)} mA`], ['Üstel (Shockley)', 'Tam denklem', `${fmt(d1.I * 1000, 2)} mA (V_D ≈ ${fmt(d1.V, 3)} V)`]] } },
        { formula: 'r_d = dV_D/dI_D = n·V_T / I_D', where: `Dinamik (küçük sinyal) direnç: Q noktasındaki eğimin tersi. Uygulamada ≈ ${fmt(d1rd, 1)} Ω. Akım iki katına çıkarsa yarıya iner.` },
        { box: 'mistake', text: `Dinamik direnci DC dirençle (V_D/I_D) karıştırmak: uygulamada V_D/I_D ≈ ${fmt(d1.V / d1.I, 0)} Ω, r_d ise ≈ ${fmt(d1rd, 1)} Ω. Küçük sinyal hesabında her zaman eğim kullanılır.` },
        { box: 'note', text: 'Gerçek silisyum diyotta sabit akımda V_D sıcaklıkla yaklaşık −2 mV/°C değişir; ters kırılma, eklem kapasitesi ve ters toparlanma süresi de vardır. Basit modeller bunları içermez.' },
      ],
      questions: [
        Q('kavram', 1, 'Shockley diyot denklemindeki I_S, n ve V_T parametrelerinin anlamını açıkla. Akım 10 kat artınca diyot gerilimi neden yalnız ~0,1 V artar?', [
          'I_D = I_S(e^(V_D/nV_T) − 1). I_S: doyma (ters sızıntı) akımı, çok küçüktür (fA–nA); eklem alanı ve malzemeyle belirlenir.',
          'V_T = kT/q ısıl gerilimdir; 25 °C’de ≈ 25,85 mV. Taşıyıcıların ısıl enerjisini gerilim cinsinden ifade eder.',
          'n (idealite faktörü, 1–2): ideal eklemden sapmaları (yeniden birleşme vb.) toplayan düzeltme.',
          'Denklem tersine çevrilirse V_D = nV_T·ln(I_D/I_S): gerilim akımın logaritmasıdır. 10 kat akım, nV_T·ln 10 kadar gerilim artışı demektir (n = 1,9 için ≈ 113 mV).',
        ], 'I_S sızıntı akımı, V_T ısıl gerilim, n idealite faktörü; V_D akımın logaritmasıyla büyüdüğünden 10 kat akım ≈ nV_T·ln 10 ≈ 0,1 V artış getirir.'),
        Q('hesap', 1, '5 V kaynak, 1 kΩ direnç ve ileri yönde bir silisyum diyot seri bağlı. Diyot akımını ideal model ve sabit düşüm (0,7 V) modeliyle bul.', [
          'İdeal model (iletimde 0 V): I_D = 5/1000 = 5,00 mA.',
          'Sabit düşüm: I_D = (5 − 0,7)/1000 = 4,30 mA.',
          'Fark %14: kaynak gerilimi diyot gerilimine göre büyüdükçe modeller birbirine yaklaşır.',
        ], 'İdeal: 5,00 mA; sabit düşüm: 4,30 mA', {
          verify: [[(5 - 0.7) / 1000, 4.3e-3, 0.001]],
        }),
        Q('hesap', 2, `Aynı devrede 1N4148 için üstel modeli kullan (nV_T = ${fmt(NVT * 1000, 1)} mV, I_S = ${fmt(IS * 1e9, 1)} nA). Çalışma noktasını yinelemeyle bul.`, [
          'Başlangıç: I₀ = 4,30 mA (sabit düşüm).',
          ...d1.it.map((s, k) => `Adım ${k + 1}: V_D = nV_T·ln(I/I_S + 1) = ${fmt(s.V, 4)} V → I = (5 − V_D)/1 kΩ = ${fmt(s.I * 1000, 4)} mA.`),
          `Yakınsama: I_D ≈ ${fmt(d1.I * 1000, 3)} mA, V_D ≈ ${fmt(d1.V, 4)} V. Sabit düşüm modelinin hatası %${fmt(Math.abs(4.3e-3 / d1.I - 1) * 100, 1)}.`,
        ], `I_D ≈ ${fmt(d1.I * 1000, 2)} mA, V_D ≈ ${fmt(d1.V, 3)} V`, {
          given: ['V_s = 5 V', 'R = 1 kΩ', `nV_T = ${fmt(NVT * 1000, 2)} mV`, `I_S = ${fmt(IS * 1e9, 2)} nA`],
          hint: 'Akımı yük doğrusundan, gerilimi logaritmadan güncelle.',
          verify: [[d1.I, D1.Id, 0.002], [d1.V, D1.Vd, 0.002]],
        }),
        Q('hesap', 2, 'Bulduğun çalışma noktasında diyodun dinamik direnci nedir? DC direnciyle karşılaştır.', [
          `r_d = nV_T/I_D = ${fmt(NVT * 1000, 2)} mV / ${fmt(d1.I * 1000, 3)} mA = ${fmt(d1rd, 2)} Ω.`,
          `DC direnç V_D/I_D = ${fmt(d1.V, 3)}/${fmt(d1.I * 1000, 3)} mA = ${fmt(d1.V / d1.I, 1)} Ω: yaklaşık ${fmt(d1.V / d1.I / d1rd, 0)} kat büyük.`,
          'Küçük AC sinyal diyodu r_d kadar bir direnç olarak görür; DC direnç yalnız o noktaya giden doğrunun eğimidir, küçük sinyal için anlamsızdır.',
        ], `r_d ≈ ${fmt(d1rd, 1)} Ω (DC direnç ≈ ${fmt(d1.V / d1.I, 0)} Ω)`, {
          verify: [[d1rd, LNVT / D1.Id, 0.002]],
        }),
        Q('hesap', 2, 'Diyot akımı 10 kat artarsa (n = 1,9) V_D ne kadar artar? n = 1 olsaydı ne olurdu?', [
          'V_D = nV_T·ln(I/I_S) → ΔV = nV_T·ln(I₂/I₁) = nV_T·ln 10.',
          `n = 1,9: ΔV = ${fmt(NVT * 1000, 2)} mV × 2,3026 = ${fmt(dDec * 1000, 1)} mV.`,
          `n = 1: ΔV = 25,85 × 2,3026 = ${fmt(VT * Math.log(10) * 1000, 1)} mV.`,
        ], `≈ ${fmt(dDec * 1000, 0)} mV (n = 1’de ≈ ${fmt(VT * Math.log(10) * 1000, 0)} mV)`, {
          verify: [[dDec, vd(1e-2) - vd(1e-3), 0.001]],
        }),
        Q('hesap', 1, '5 V, 1 kΩ’luk diyot devresinin yük doğrusunun eksenleri kestiği noktaları bul ve anlamlarını açıkla.', [
          'Yük doğrusu: I_D = (5 − V_D)/1 kΩ.',
          'I_D = 0 → V_D = 5 V: diyot açık devre olsaydı uçlarında görülecek gerilim.',
          'V_D = 0 → I_D = 5 mA: diyot kısa devre olsaydı akacak akım.',
          'Doğrunun eğimi −1/R’dir; çalışma noktası bu iki uç arasında, diyot eğrisiyle kesişimdedir.',
        ], '(5 V; 0) ve (0; 5 mA)', {
          verify: [[5 / 1000, 5e-3, 0.001]],
        }),
        Q('hesap', 3, 'Uygulama devresinde 5 V DC kaynağa seri 100 mV tepe genlikli küçük bir AC sinyal ekleniyor. Diyot üzerindeki AC gerilimin tepe değeri nedir? Sabit düşüm modeli bu soruya ne cevap verirdi?', [
          `DC çalışma noktası değişmez: I_D ≈ ${fmt(d1.I * 1000, 2)} mA, r_d ≈ ${fmt(d1rd, 2)} Ω.`,
          'AC eşdeğer: kaynak, R = 1 kΩ ve r_d seri (DC kaynak AC’de kısa devre).',
          `v_d = 100 mV × r_d/(R + r_d) = 100 × ${fmt(d1rd, 2)}/${fmt(1000 + d1rd, 2)} = ${fmt(d7.v * 1000, 3)} mV.`,
          'Sabit düşüm modeli diyodu sabit 0,7 V’luk kaynak sayar, AC gerilimi sıfır bulurdu: bu soruyu yalnız küçük sinyal modeli cevaplar.',
          `Küçük sinyal koşulu: v_d ≪ nV_T (${fmt(d7.v * 1000, 2)} mV ≪ ${fmt(NVT * 1000, 0)} mV) sağlanıyor.`,
        ], `v_d ≈ ${fmt(d7.v * 1000, 2)} mV tepe`, {
          verify: [[d7.v, 0.1 * (LNVT / D1.Id) / (1000 + LNVT / D1.Id), 0.002]],
        }),
        Q('turetme', 2, 'Shockley denkleminden başlayarak dinamik direncin r_d = nV_T/I_D olduğunu türet. Hangi yaklaşım yapılır?', [
          'İletimde e^(V_D/nV_T) ≫ 1 olduğundan −1 terimi atılır: I_D ≈ I_S·e^(V_D/nV_T).',
          'Türev: dI_D/dV_D = I_S·e^(V_D/nV_T)·(1/nV_T) = I_D/nV_T.',
          'Dinamik direnç türevin tersidir: r_d = dV_D/dI_D = nV_T/I_D.',
          'Anlamı: Q noktasındaki teğet, küçük bir Δv için Δi ≈ Δv/r_d verir. Büyük sinyalde eğim değişir, model bozulur.',
        ], 'I_D ≈ I_S·e^(V_D/nV_T) → dI_D/dV_D = I_D/nV_T → r_d = nV_T/I_D.'),
        Q('yorum', 2, `Uygulama devresinde voltmetre V_D = ${fmt(d1.V, 3)} V, ampermetre ${fmt(d1.I * 1000, 2)} mA gösteriyor. Öğrenci “diyot 0,7 V düşürür, ölçüm yanlış” diyor. Ölçümü yorumla ve dört modelin bu devredeki yeterliliğini değerlendir.`, [
          '0,7 V bir kuraldır, sabit değil: V_D akıma (logaritmik) ve sıcaklığa bağlıdır. 1N4148 modeli 10 mA’de 0,72 V verir; 4,3 mA’de ≈ 0,68 V beklenir. Ölçüm doğrudur.',
          `Model hataları: ideal %${fmt((5e-3 / d1.I - 1) * 100, 1)}, sabit düşüm %${fmt(Math.abs(4.3e-3 / d1.I - 1) * 100, 2)}, parçalı doğrusal %${fmt(Math.abs(pwl.I / d1.I - 1) * 100, 2)}.`,
          'Kaynak gerilimi (5 V) diyot geriliminden çok büyük olduğundan, V_D’deki 20 mV’luk hata akımı %0,5 kadar değiştirir; sabit düşüm modeli bu devre için yeterlidir.',
          'Kaynak gerilimi 1 V civarında olsaydı ya da sıcaklık/küçük sinyal davranışı sorulsaydı üstel model (ve r_d) gerekirdi. Beklenen noktalar: logaritmik bağımlılık, model hatalarının sayısal karşılaştırması, “ne zaman yeterli” ölçütü.',
        ], 'Ölçüm doğru; V_D akıma bağlıdır. Bu devrede sabit düşüm modeli %1’in altında hata verir ve yeterlidir.'),
        Q('tasarim', 3, `5 V kaynaktan 1N4148 diyodunu yaklaşık 1 mA’de kutuplayacak seri direnci seç (E24). Gerçek çalışma noktasını ve diyodun küçük sinyal direncini bul; bu düzenin bir “sinyal zayıflatıcı / sıcaklık algılayıcı” olarak kullanımını tartış.`, [
          `1 mA’de V_D = nV_T·ln(1 mA/I_S) = ${fmt(d10.Vd, 4)} V → R = (5 − ${fmt(d10.Vd, 3)})/1 mA = ${fmt(d10.R, 0)} Ω.`,
          `E24’te en yakın: ${fmt(d10.Rsel / 1000, 1)} kΩ. Yineleme: I_D = ${fmt(d10.op.I * 1000, 3)} mA, V_D = ${fmt(d10.op.V, 4)} V.`,
          `r_d = nV_T/I_D = ${fmt(d10.rd, 1)} Ω. AC zayıflatma oranı r_d/(R + r_d) = ${fmt(d10.rd / (d10.Rsel + d10.rd), 4)}; I_D değiştirilerek (R ya da bir akım kaynağıyla) bu oran ayarlanabilir: akım kontrollü direnç.`,
          'Sıcaklık algılama: sabit akımda V_D ≈ −2 mV/°C değişir; R büyük ve kaynak kararlıysa akım neredeyse sabittir. Ölçüm için V_D bir ADC’ye verilir; kalibrasyon gerekir (ofset parçadan parçaya değişir).',
          'Gerekçe: 5 V ≫ V_D olduğundan akım kaynağa ve R’ye bağlıdır; kaynak gerilimi değişirse akım da değişir: hassas uygulamada akım kaynağı kullanılmalı.',
        ], `R = ${fmt(d10.Rsel / 1000, 1)} kΩ → I_D ≈ ${fmt(d10.op.I * 1000, 2)} mA, V_D ≈ ${fmt(d10.op.V, 3)} V, r_d ≈ ${fmt(d10.rd, 0)} Ω`, {
          verify: [[d10.op.I * d10.Rsel + d10.op.V, 5, 0.0005]],
        }),
        Q('kavram', 2, 'Aynı diyot DC’de “0,7 V’luk bir eleman”, küçük AC sinyalde ise “birkaç ohmluk bir direnç” gibi davranıyor. Bu iki bakış nasıl bağdaşır? Küçük sinyal modelinin geçerlilik koşulunu yaz.', [
          'DC (büyük sinyal) analizi çalışma noktasını belirler: V_D ≈ 0,7 V, I_D birkaç mA.',
          'Q etrafında küçük bir değişim için eğri, teğetiyle (bir doğruyla) değiştirilebilir. Teğetin eğimi 1/r_d’dir; doğrusal eleman = direnç.',
          'Süperpozisyon: toplam = DC çözüm + AC küçük sinyal çözümü. DC kaynaklar AC’de kısa devre, diyot r_d olur.',
          'Geçerlilik: e^x ≈ 1 + x yaklaşımı için v_d ≪ nV_T (birkaç mV). Daha büyük sinyalde r_d sabit kalmaz, dalga bozulur (harmonik).',
        ], 'DC çalışma noktasını, AC ise o noktadaki eğimi (r_d) kullanır; v_d ≪ nV_T olduğunda doğrusal model geçerlidir.'),
        Q('hesap', 3, `Bu kez 2 V kaynak ve 100 Ω direnç 1N4148’i sürüyor. Çalışma noktasını yinelemeyle bul ve sabit düşüm modelinin hatasını hesapla.`, [
          'Başlangıç: I = (2 − 0,7)/100 = 13 mA.',
          ...d12.it.map((s, k) => `Adım ${k + 1}: V_D = ${fmt(s.V, 4)} V → I = (2 − V_D)/100 = ${fmt(s.I * 1000, 3)} mA.`),
          `Sonuç: I_D ≈ ${fmt(d12.I * 1000, 2)} mA, V_D ≈ ${fmt(d12.V, 3)} V.`,
          `Sabit düşüm modeli 13 mA verirdi: hata %${fmt(Math.abs(13e-3 / d12.I - 1) * 100, 1)}. Kaynak gerilimi küçük olduğu için V_D’deki birkaç on mV’luk fark akımı belirgin etkiler.`,
        ], `I_D ≈ ${fmt(d12.I * 1000, 1)} mA, V_D ≈ ${fmt(d12.V, 3)} V (sabit düşüm hatası ≈ %${fmt(Math.abs(13e-3 / d12.I - 1) * 100, 1)})`, {
          verify: [[d12.I * 100 + NVT * Math.log(d12.I / IS + 1), 2, 0.0005]],
        }),
      ],
    },

    // ================================================================ 17.2
    {
      id: 'l17-kirpici',
      intro: [
        { h: 'Kırpıcı (sınırlayıcı)' },
        { p: 'Seri bir direnç ve çıkışa paralel bağlı diyot(lar): diyot iletime geçtiğinde çıkışı yaklaşık sabit bir seviyede tutar; fazla gerilimi seri direnç üstlenir ve akımı sınırlar. Diyotla seri bir DC kaynak (V_bias) kırpma seviyesini kaydırır.' },
        { formula: 'v_çıkış ≈ v_giriş            (−V_D < v_giriş < V_bias + V_D)\nv_çıkış ≈ V_bias + V_D      (üstte, D1 iletimde)\nv_çıkış ≈ −V_D              (altta, ters yönlü D2 iletimde)', where: 'V_D sabit değildir: iletimdeki diyodun akımına, yani (v_giriş − v_çıkış)/R’ye bağlıdır. Bu yüzden kırpılmış tepeler tam düz değil, hafif yuvarlaktır.' },
        { fig: clipPlot, caption: '5 V tepe giriş, V_bias = 3 V: üst taraf ≈ 3,7 V’ta, alt taraf ≈ −0,7 V’ta kırpılıyor (sabit düşüm yaklaşımı).' },
        { h: 'Kenetleyici (DC seviye kaydırıcı)' },
        { p: 'Seri kondansatör + çıkışa paralel diyot: kondansatör bir tepede ≈ V_p − V_D’ye dolar ve sonra seri bir “pil” gibi davranır. Dalga şekli ve tepe-tepe değeri korunur, yalnız DC seviyesi kayar. Örneğin 10 V tepe sinüs, alt ucu −0,7 V’a oturtulursa −0,7 … +19,3 V arasında salınır.' },
        { p: 'Kondansatör, diyot kesimdeyken yük direnci R_L üzerinden boşalır; sarkmanın küçük olması için R_L·C ≫ T olmalıdır (bağıl sarkma ≈ T/(2R_L·C)).' },
        { h: 'Gerilim katlayıcı' },
        { formula: 'V_çıkış ≈ 2·V_p − 2·V_D      (yarım dalga katlayıcı: kenetleyici + tepe dedektörü)\nYük altında düşüm ve dalgalanma ≈ I/(f·C)', where: 'Kademe eklenerek ×3, ×4… elde edilir (Cockcroft–Walton). Yük akımı büyüdükçe çıkış hızla düşer: düşük akımlı yüksek gerilim uygulamaları içindir.' },
        { box: 'mistake', text: 'Kırpıcıda seri direnci unutmak: diyot iletime geçince kaynağı doğrudan kısa devre eder, akım yalnız kaynağın iç direnciyle sınırlanır ve diyot yanar.' },
        { box: 'tip', text: 'Kenetleyicide tepe-tepe değer değişmez; osiloskopu DC kuplajda kullanarak seviye kaymasını gör (AC kuplaj kaymayı gizler).' },
      ],
      questions: [
        Q('kavram', 1, 'Paralel diyotlu kırpıcının nasıl çalıştığını açıkla. Seri direncin görevi nedir?', [
          'Giriş, diyotların iletim eşikleri arasında kaldıkça diyotlar kesimdedir; akım akmaz, R’de düşüm yoktur ve çıkış girişi izler.',
          'Giriş eşiği aşınca ilgili diyot iletime geçer; iletimdeki diyot gerilimi ≈ sabit olduğundan çıkış o seviyede (ör. V_bias + V_D) “kırpılır”.',
          'Aradaki fark (v_giriş − v_çıkış) seri direnç üzerine düşer; direnç diyot akımını (v_giriş − v_çıkış)/R ile sınırlar.',
          'Seri direnç olmasaydı iletimdeki diyot kaynağı kısa devre ederdi: aşırı akım, diyot ya da kaynak hasarı.',
        ], 'Diyot eşiği aşılınca iletime geçip çıkışı sabit tutar; fazla gerilimi seri R üstlenir ve akımı sınırlar.'),
        Q('hesap', 1, 'İki ters paralel silisyum diyotlu kırpıcıda (V_bias = 0) 5 V tepe sinüs uygulanıyor. Sabit düşüm modeliyle çıkışın tepe-tepe değeri nedir?', [
          'Pozitif yarıda D1, negatif yarıda D2 iletime geçer.',
          'Çıkış ≈ −0,7 V ile +0,7 V arasında kalır.',
          `Tepe-tepe = 2 × 0,7 = ${fmt(1.4, 1)} V (gerçek modelde diyot akımı küçük olduğundan ≈ 2 × 0,68 V).`,
        ], 'Yaklaşık 1,4 V tepe-tepe (±0,7 V)', {
          verify: [[2 * 0.7, 1.4, 0.001]],
        }),
        Q('hesap', 1, 'Pozitif kırpma seviyesinin 3,7 V olması isteniyor (silisyum diyot, 0,7 V). V_bias kaç volt olmalıdır?', [
          'Kırpma seviyesi = V_bias + V_D.',
          'V_bias = 3,7 − 0,7 = 3,0 V.',
        ], 'V_bias = 3,0 V', {
          verify: [[3.7 - 0.7, 3.0, 0.001]],
        }),
        Q('hesap', 2, `V_bias = ${k4.Vb} V, giriş 5 V tepe, toplam seri direnç ${RC_} Ω (1 kΩ + 50 Ω jeneratör). Giriş tepedeyken D1’in akımını ve çıkışın gerçek tepe değerini üstel modelle bul (nV_T = ${fmt(NVT * 1000, 1)} mV, I_S = ${fmt(IS * 1e9, 1)} nA).`, [
          `İlk tahmin: v_çıkış ≈ ${k4.Vb} + 0,7 = 3,7 V → I = (5 − 3,7)/${RC_} = ${fmt((5 - 3.7) / RC_ * 1000, 3)} mA.`,
          `V_D = nV_T·ln(I/I_S) = ${fmt(vd((5 - 3.7) / RC_), 4)} V → v_çıkış = ${fmt(k4.Vb + vd((5 - 3.7) / RC_), 3)} V.`,
          `Yinelemeyle: I ≈ ${fmt(k4.I * 1000, 3)} mA, V_D ≈ ${fmt(k4.vout - k4.Vb, 3)} V → v_çıkış ≈ ${fmt(k4.vout, 3)} V.`,
          'Yorum: akım yalnız ≈ 1,3 mA olduğundan V_D 0,7 V’tan küçüktür; kırpma seviyesi beklenen 3,7 V’un biraz altında kalır.',
        ], `I ≈ ${fmt(k4.I * 1000, 2)} mA, v_çıkış,tepe ≈ ${fmt(k4.vout, 2)} V`, {
          verify: [[k4.Vb + vd(k4.I) + k4.I * RC_, 5, 0.0005]],
        }),
        Q('hesap', 2, '5 V tepe girişli yarım dalga gerilim katlayıcının (silisyum diyotlar, 0,7 V) yüksüz DC çıkışı nedir? Adım adım açıkla.', [
          'Negatif yarıda D1 iletir, C1 ≈ V_p − V_D = 4,3 V’a dolar (kenetleyici).',
          'Pozitif yarıda giriş ile C1 seri toplanır: tepe 5 + 4,3 = 9,3 V.',
          'D2 bu tepeyi C2’ye aktarır (tepe dedektörü), bir diyot düşümü daha: 9,3 − 0,7 = 8,6 V.',
          `Genel: V_çıkış ≈ 2V_p − 2V_D = ${fmt(k7.V0, 1)} V.`,
        ], `≈ ${fmt(k7.V0, 1)} V`, {
          verify: [[k7.V0, 5 + (5 - 0.7) - 0.7, 0.001]],
        }),
        Q('hesap', 2, '10 V tepe sinüsü, alt ucu −0,7 V’a oturacak şekilde kenetleyen devrenin çıkışı hangi aralıkta salınır? Ortalama (DC) değeri nedir?', [
          'Tepe-tepe değer korunur: 20 V.',
          'Alt uç −0,7 V’a oturur → üst uç −0,7 + 20 = 19,3 V.',
          `DC seviye (simetrik sinüs için orta nokta): (−0,7 + 19,3)/2 = ${fmt((19.3 - 0.7) / 2, 1)} V; kondansatör ≈ 9,3 V’luk kayma sağlar.`,
        ], '−0,7 V … +19,3 V; ortalama ≈ 9,3 V', {
          verify: [[(-0.7 + 19.3) / 2, 10 - 0.7, 0.001]],
        }),
        Q('devre', 3, `Önceki katlayıcı (5 V tepe, 50 Hz, C = ${fmt(k7.C * 1e6, 0)} µF) ${fmt(k7.I * 1000, 0)} mA’lik bir yükü besliyor. Çıkış dalgalanmasını ve ortalama çıkış gerilimini tahmin et.`, [
          'Katlayıcıda çıkış kondansatörü her periyotta bir kez (T = 1/f) doldurulur; arada yük akımını tek başına verir.',
          `Dalgalanma δV ≈ I/(f·C) = ${fmt(k7.I * 1000, 0)} mA/(50 × ${fmt(k7.C * 1e6, 0)} µF) = ${fmt(k7.dV, 2)} V tepe-tepe.`,
          `Yarım dalga katlayıcı (n = 1) için ortalama düşüm de ≈ I/(f·C) = ${fmt(k7.dV, 2)} V → V_ort ≈ ${fmt(k7.V0, 1)} − ${fmt(k7.dV, 1)} = ${fmt(k7.Vout, 1)} V.`,
          'Yorum: akım 10 kat artarsa düşüm 2 V’a çıkar: katlayıcılar düşük akım içindir. Daha büyük C ya da yüksek frekans düşümü azaltır.',
        ], `δV ≈ ${fmt(k7.dV, 1)} V, V_ort ≈ ${fmt(k7.Vout, 1)} V`, {
          verify: [[k7.dV, 0.2, 0.001]],
        }),
        Q('turetme', 2, 'Seri C + paralel D’den oluşan kenetleyicide (diyot katodu çıkışta, anodu toprakta) 10 V tepe sinüs giriş için çıkışın v_ç(t) = v_g(t) + (V_p − V_D) olduğunu açıkla ve tepe-tepe değerin korunduğunu göster.', [
          'Girişin ilk negatif tepesinde (−V_p) diyot iletir; çıkış −V_D’de tutulur. KGY: kondansatör gerilimi v_C = v_çıkış − v_giriş = −V_D + V_p = V_p − V_D’ye dolar (kondansatörün çıkış tarafı pozitif).',
          'Sonrasında diyot kesimdedir (çıkış hiçbir zaman −V_D’nin altına inmez); yük çok büyükse kondansatör boşalamaz, gerilimi sabit kalır.',
          'Sabit gerilimli kondansatör seri bir pil gibidir: v_ç(t) = v_g(t) + (V_p − V_D).',
          'Her ana aynı sabit eklendiği için en büyük ile en küçük değer farkı (tepe-tepe) değişmez: 2V_p.',
          'Sayısal: V_p = 10 V → çıkış −0,7 … 19,3 V.',
        ], 'C tepe anında V_p − V_D’ye dolar ve seri sabit kaynak olur: v_ç = v_g + (V_p − V_D); tepe-tepe 2V_p korunur.'),
        Q('turetme', 3, `Kenetleyicinin çıkışına R_L yükü bağlanınca kondansatör diyot kesimdeyken R_L üzerinden boşalır. Bağıl sarkmanın yaklaşık T/(2R_L·C) olduğunu türet; f = ${fmt(k9.f / 1000, 0)} kHz, R_L = ${fmt(k9.RL / 1000, 0)} kΩ, C = ${fmt(k9.C * 1e6, 0)} µF için hesapla.`, [
          'Diyot kesimdeyken kondansatör yük direnci üzerinden üstel boşalır: v(t) = V₀·e^(−t/(R_L·C)).',
          'Diyot her periyotta bir kez iletir; boşalma süresi yaklaşık yarım periyot (T/2) alınır (kare dalga girişte tam olarak T/2).',
          'Bağıl sarkma: ΔV/V₀ = 1 − e^(−T/(2R_LC)). x = T/(2R_LC) ≪ 1 ise e^(−x) ≈ 1 − x → ΔV/V₀ ≈ T/(2R_LC).',
          `Sayısal: x = ${fmt(k9.T * 1e3, 1)} ms/(2 × ${fmt(k9.RL * k9.C * 1e3, 0)} ms) = ${fmt(k9.sag, 3)} (%${fmt(k9.sag * 100, 1)}); tam ifade %${fmt(k9.sagExact * 100, 2)}.`,
          'Tasarım kuralı: R_L·C ≥ 10T → sarkma ≤ %5.',
        ], `ΔV/V ≈ T/(2R_LC) = %${fmt(k9.sag * 100, 1)}`, {
          verify: [[k9.sag, k9.sagExact, 0.03]],
        }),
        Q('yorum', 2, `V_bias = 3 V iken osiloskopta çıkışın üst tepesi 3,7 V yerine ≈ ${fmt(k4.vout, 2)} V görünüyor ve kırpılmış kısım tam düz değil, hafif yuvarlak. Bu gözlemi yorumla.`, [
          'Kırpma seviyesi V_bias + V_D’dir ve V_D sabit değildir: diyot akımına logaritmik bağlıdır.',
          `Tepedeki diyot akımı (5 − 3,6)/1050 ≈ ${fmt(k4.I * 1000, 1)} mA gibi küçük bir değerdir; bu akımda V_D ≈ ${fmt(vd(k4.I), 2)} V’tur, 0,7 V değil. Bu yüzden tepe ≈ ${fmt(k4.vout, 2)} V.`,
          'Giriş tepeye yaklaşırken diyot akımı sıfırdan başlayıp artar; V_D de buna bağlı olarak yavaşça yükselir. Bu, keskin bir köşe yerine yuvarlak bir geçiş üretir.',
          'Sonuç: ölçüm, sabit düşüm modelinin değil üstel modelin öngördüğü davranıştır; daha keskin kırpma için op-amp’lı (hassas) sınırlayıcı kullanılır.',
        ], 'V_D akıma bağlıdır: ≈ 1,3 mA’de ≈ 0,62 V olduğundan tepe ≈ 3,6 V’ta kalır ve akım kademeli arttığı için köşe yuvarlaktır.'),
        Q('tasarim', 3, `Bir sensör sinyali ±${k11.Vin} V’a kadar çıkabiliyor; ${fmt(k11.Vdd, 1)} V beslemeli bir ADC girişini korumak istiyorsun (girişin −0,3 … V_DD + 0,3 V dışına çıkmaması, enjekte akımın ≤ ${fmt(k11.Imax * 1000, 0)} mA olması gerekiyor). Kırpıcıyı tasarla: diyot tipi, bağlantı ve seri direnç.`, [
          'Yapı: seri R, ardından girişten V_DD’ye bir diyot (anot girişte) ve topraktan girişe bir diyot (anot toprakta). Giriş V_DD + V_F’nin üstüne ya da −V_F’nin altına çıkamaz.',
          'Diyot tipi: silisyum (0,7 V) sınırı aşar (4,0 V > 3,6 V); Schottky (V_F ≈ 0,3 V) gerekir.',
          `Seri direnç: R ≥ (V_giriş,max − V_DD − V_F)/I_max = (${k11.Vin} − ${fmt(k11.Vdd, 1)} − ${fmt(k11.Vf, 1)})/${fmt(k11.Imax * 1000, 0)} mA = ${fmt(k11.R / 1000, 1)} kΩ → ${fmt(k11.Rsel / 1000, 0)} kΩ seçilir; en kötü akım ${fmt(k11.I * 1000, 2)} mA.`,
          'Kontroller: (1) R ile ADC’nin örnekleme kondansatörü bir RC oluşturur; örnekleme süresi yetmezse ölçüm hatalanır, girişe küçük bir kondansatör (ör. 10 nF) eklenir. (2) V_DD’ye akan akım, beslemeyi yükseltebilir (regülatör akım çekemiyorsa); hafif yüklü devrelerde bir Zener/TVS ya da V_DD’ye yük direnci gerekir. (3) Schottky’nin ters sızıntısı yüksek empedanslı sensörlerde hata yaratır.',
          'Beklenen noktalar: doğru diyot tipi gerekçesi, R hesabı, ADC/RC etkisi ve beslemeye geri besleme riski.',
        ], `Schottky diyotlarla V_DD ve toprağa kırpma + ${fmt(k11.Rsel / 1000, 0)} kΩ seri direnç (en kötü ≈ ${fmt(k11.I * 1000, 2)} mA)`, {
          verify: [[k11.R, 8400, 0.001]],
        }),
        Q('hesap', 1, 'Paralel kırpıcının negatif kolunda ters yönlü diyota seri 2 V’luk bir kaynak (katot tarafı −2 V) eklendi. 5 V tepe girişte çıkış hangi aralıkta kalır? (Pozitif taraf V_bias = 0, silisyum diyotlar)', [
          'Negatif taraf: D2, çıkış −(2 + 0,7) = −2,7 V’un altına inmeye çalıştığında iletir.',
          'Pozitif taraf: D1, +0,7 V’ta iletir.',
          `Çıkış aralığı: −2,7 V … +0,7 V (tepe-tepe ${fmt(3.4, 1)} V).`,
        ], '−2,7 V … +0,7 V', {
          verify: [[0.7 - -(2 + 0.7), 3.4, 0.001]],
        }),
      ],
    },

    // ================================================================ 17.3
    {
      id: 'l17-bjt-kutup',
      intro: [
        { h: 'Neden kutuplama?' },
        { p: 'Transistörün küçük bir sinyali bozmadan yükseltebilmesi için önce **aktif bölgede** bir DC çalışma noktasına (Q noktası: I_C, V_CE) oturtulması gerekir. NPN’de aktif bölge: BE eklemi ileri (V_BE ≈ 0,6–0,7 V), BC eklemi ters kutuplu; I_C = β·I_B. İkisi ileri ise **doyum**, ikisi ters ise **kesim**.' },
        { h: 'Gerilim bölücü kutuplama' },
        { formula: 'V_th = V_CC · R2/(R1 + R2)      R_th = R1 ‖ R2\nI_B = (V_th − V_BE)/(R_th + (β+1)·R_E)      I_C = β·I_B      V_CE = V_CC − I_C·R_C − I_E·R_E', where: `Uygulama: V_CC = 12 V, R1 = 22 kΩ, R2 = 4,7 kΩ, R_C = 2,2 kΩ, R_E = 470 Ω, β = 250, V_BE ≈ 0,68 V → V_th ≈ ${fmt(B.Vth, 3)} V, R_th ≈ ${fmt(B.Rth / 1000, 2)} kΩ, I_C ≈ ${fmt(b3.Ic * 1000, 2)} mA, V_CE ≈ ${fmt(b3.Vce, 2)} V.` },
        { p: 'Bölücü, bazdan bakan Thevenin eşdeğerine (V_th, R_th) indirgenir. Emetör direnci bazdan bakıldığında (β+1) kat büyük görünür (I_E = (β+1)I_B).' },
        { h: 'Kararlılık' },
        { p: '(β+1)·R_E ≫ R_th ise I_C ≈ (V_th − V_BE)/R_E olur: akım β’dan neredeyse bağımsızdır. Neden? I_C artarsa V_E = I_E·R_E artar, V_BE küçülür, I_B azalır: **negatif DC geri besleme**. Aynı mekanizma sıcaklıkla artan akımı da sınırlar (ısıl kaçağa karşı).' },
        { list: ['Tasarım kuralları (yaklaşık): V_E ≈ V_CC/10, V_CE ≈ V_CC/2 civarı (iki yönde salınım payı), bölücü akımı ≈ 10·I_B.', 'Normalize duyarlılık: (β/I_C)·∂I_C/∂β = (R_th + R_E)/(R_th + (β+1)R_E).', 'R_E = 0 ise I_C = β·I_B tamamen β’ya bağlıdır; transistör kolayca doyuma gider.'] },
        { box: 'mistake', text: 'Bölücüyü yüksüz sanmak: V_B = V_th yalnız baz akımı sıfırken doğrudur. Baz akımı R_th üzerinde de düşüm yapar: V_B = V_th − I_B·R_th.' },
        { box: 'tip', text: 'Hesaptan sonra mutlaka aktif bölge kontrolü yap: V_CE > V_CE,sat (≈ 0,2 V). Değilse transistör doyumdadır ve I_C = β·I_B geçersizdir.' },
      ],
      questions: [
        Q('kavram', 1, 'NPN transistörün aktif, doyum ve kesim bölgelerini eklemlerin kutuplanmasıyla tanımla. Yükselteç için neden aktif bölge gerekir?', [
          'Aktif: BE ileri, BC ters. I_C = β·I_B; kollektör akımı baz tarafından kontrol edilir, V_CE’den neredeyse bağımsızdır.',
          'Doyum: BE ve BC ikisi de ileri. V_CE ≈ 0,1–0,2 V; I_C dış devreyle sınırlanır, I_C < β·I_B. (Anahtar “kapalı”.)',
          'Kesim: ikisi de ters (ya da V_BE eşiğin altında). I_C ≈ 0. (Anahtar “açık”.)',
          'Yükselteçte çıkış girişle orantılı değişmelidir; bu yalnız aktif bölgede olur. Q noktası aktif bölgenin ortasına konursa sinyal iki yönde de kesim/doyuma girmeden salınır.',
        ], 'Aktif: BE ileri/BC ters; doyum: ikisi ileri; kesim: ikisi ters. Doğrusal yükseltme yalnız aktif bölgede olur.'),
        Q('hesap', 1, 'Uygulama devresinde (V_CC = 12 V, R1 = 22 kΩ, R2 = 4,7 kΩ) bölücünün Thevenin gerilimi ve direnci nedir?', [
          `V_th = 12 × 4,7/(22 + 4,7) = 12 × 4,7/26,7 = ${fmt(B.Vth, 4)} V.`,
          `R_th = R1 ‖ R2 = 22 × 4,7/26,7 kΩ = ${fmt(B.Rth, 0)} Ω.`,
        ], `V_th ≈ ${fmt(B.Vth, 3)} V, R_th ≈ ${fmt(B.Rth / 1000, 2)} kΩ`, {
          verify: [[B.Vth, LQ.vth, 0.001], [B.Rth, LQ.rth, 0.001]],
        }),
        Q('hesap', 2, 'Aynı devrede R_C = 2,2 kΩ, R_E = 470 Ω, β = 250, V_BE ≈ 0,68 V. I_B, I_C ve V_CE’yi hesapla; aktif bölgede olduğunu doğrula.', [
          `I_B = (V_th − V_BE)/(R_th + (β+1)R_E) = (${fmt(B.Vth, 3)} − 0,68)/(${fmt(B.Rth, 0)} + 251 × 470) = ${fmt(B.Vth - B.Vbe, 3)}/${fmt(B.Rth + 251 * 470, 0)} = ${fmt(b3.Ib * 1e6, 2)} µA.`,
          `I_C = β·I_B = ${fmt(b3.Ic * 1000, 3)} mA; I_E = ${fmt(b3.Ie * 1000, 3)} mA.`,
          `V_CE = 12 − I_C·2200 − I_E·470 = 12 − ${fmt(b3.Ic * 2200, 2)} − ${fmt(b3.Ie * 470, 2)} = ${fmt(b3.Vce, 2)} V.`,
          `V_CE ≫ 0,2 V → aktif bölge ✓. (Ders yinelemesi V_BE’yi akıma göre güncelleyerek I_C ≈ ${fmt(LQ.Ic * 1000, 2)} mA bulur; fark %${fmt(Math.abs(b3.Ic / LQ.Ic - 1) * 100, 1)}.)`,
        ], `I_B ≈ ${fmt(b3.Ib * 1e6, 1)} µA, I_C ≈ ${fmt(b3.Ic * 1000, 2)} mA, V_CE ≈ ${fmt(b3.Vce, 2)} V`, {
          given: ['V_CC = 12 V', 'R1 = 22 kΩ, R2 = 4,7 kΩ', 'R_C = 2,2 kΩ, R_E = 470 Ω', 'β = 250, V_BE = 0,68 V'],
          verify: [[b3.Ic, LQ.Ic, 0.01], [b3.Vce, LQ.Vc - LQ.Ve, 0.01]],
        }),
        Q('hesap', 1, 'V_CC = 10 V, I_C = 2 mA, R_C = 2 kΩ, R_E = 500 Ω (I_E ≈ I_C). V_CE nedir?', [
          'V_CE = V_CC − I_C·R_C − I_E·R_E.',
          `= 10 − 2 mA × 2 kΩ − 2 mA × 0,5 kΩ = 10 − 4 − 1 = ${fmt(10 - 4 - 1, 0)} V.`,
        ], 'V_CE ≈ 5 V', {
          verify: [[10 - 2e-3 * 2000 - 2e-3 * 500, 5, 0.001]],
        }),
        Q('hesap', 2, 'Uygulama devresinde transistör β = 150 olan bir başkasıyla değiştiriliyor (V_BE aynı kabul). I_C yüzde kaç değişir? β yüzde kaç değişti?', [
          `β = 150: I_B = ${fmt(B.Vth - B.Vbe, 3)}/(${fmt(B.Rth, 0)} + 151 × 470) = ${fmt(b5.Ib * 1e6, 2)} µA → I_C = ${fmt(b5.Ic * 1000, 3)} mA.`,
          `Değişim: (${fmt(b5.Ic * 1000, 3)} − ${fmt(b3.Ic * 1000, 3)})/${fmt(b3.Ic * 1000, 3)} = %${fmt((b5.Ic / b3.Ic - 1) * 100, 2)}.`,
          `β %${fmt((150 / 250 - 1) * 100, 0)} değişti, I_C yalnız %${fmt(Math.abs(b5.Ic / b3.Ic - 1) * 100, 1)}: R_E’nin geri beslemesi.`,
        ], `I_C ${fmt(b3.Ic * 1000, 2)} → ${fmt(b5.Ic * 1000, 2)} mA (%${fmt((b5.Ic / b3.Ic - 1) * 100, 1)})`, {
          verify: [[b5.Ic, 2.871e-3, 0.01]],
        }),
        Q('hesap', 2, 'Uygulama devresi için I_C ≈ (V_th − V_BE)/R_E yaklaşımını kullan; tam formülle karşılaştır ve yaklaşımın neden iyi olduğunu açıkla.', [
          `Yaklaşık: I_C ≈ (${fmt(B.Vth, 3)} − 0,68)/470 = ${fmt(b6.Ic * 1000, 3)} mA.`,
          `Tam (β = 250): ${fmt(b3.Ic * 1000, 3)} mA. Fark %${fmt((b6.Ic / b3.Ic - 1) * 100, 1)}.`,
          `Neden: (β+1)R_E = ${fmt(251 * 470 / 1000, 1)} kΩ, R_th = ${fmt(B.Rth / 1000, 2)} kΩ’un yaklaşık ${fmt((251 * 470) / B.Rth, 0)} katı; bazdaki bölücü “sert” bir gerilim kaynağı gibidir.`,
        ], `≈ ${fmt(b6.Ic * 1000, 2)} mA (tam değerden %${fmt((b6.Ic / b3.Ic - 1) * 100, 0)} fazla)`, {
          verify: [[b6.Ic / b3.Ic, (B.Rth + 251 * B.RE) / (250 * B.RE), 0.001]],
        }),
        Q('devre', 3, 'Uygulama devresinde R_E kısa devre edilirse (emetör doğrudan toprakta) ne olur? I_B’yi, “β·I_B” akımını ve doyum akımını hesaplayıp transistörün hangi bölgede olduğunu belirle.', [
          `I_B = (V_th − V_BE)/R_th = (${fmt(B.Vth, 3)} − 0,68)/${fmt(B.Rth, 0)} = ${fmt(b7.Ib * 1e6, 0)} µA.`,
          `Aktif bölge varsayımı: I_C = 250 × ${fmt(b7.Ib * 1e6, 0)} µA = ${fmt(b7.Ic * 1000, 0)} mA.`,
          `Ama R_C’nin izin verdiği en büyük akım I_C,sat ≈ (12 − 0,2)/2200 = ${fmt(b7.Isat * 1000, 2)} mA.`,
          `${fmt(b7.Ic * 1000, 0)} mA > ${fmt(b7.Isat * 1000, 2)} mA → varsayım çelişkili: transistör **doyumda**, V_CE ≈ 0,2 V, I_C ≈ ${fmt(b7.Isat * 1000, 1)} mA.`,
          'Ayrıca β’ya ve sıcaklığa tam bağımlı olur; bu devre yükselteç olarak kullanılamaz (çıkış salınımı yok). Ders: R_E olmadan bu bölücü değerleri anlamsızdır.',
        ], `β·I_B ≈ ${fmt(b7.Ic * 1000, 0)} mA > I_C,sat ≈ ${fmt(b7.Isat * 1000, 1)} mA → doyum`, {
          verify: [[b7.Isat, 5.364e-3, 0.001]],
        }),
        Q('turetme', 2, 'Gerilim bölücü kutuplamada baz akımı formülü I_B = (V_th − V_BE)/(R_th + (β+1)R_E)’yi türet.', [
          'Bazdan sola bakınca R1–R2 bölücüsü Thevenin eşdeğerine indirgenir: V_th = V_CC·R2/(R1 + R2), R_th = R1 ‖ R2.',
          'Baz–emetör çevresinde KGY: V_th = I_B·R_th + V_BE + I_E·R_E.',
          'Aktif bölgede I_E = I_B + I_C = (β+1)·I_B.',
          'Yerine koy: V_th − V_BE = I_B·[R_th + (β+1)R_E].',
          'I_B = (V_th − V_BE)/(R_th + (β+1)R_E). Yorum: R_E bazdan bakıldığında (β+1) kat büyük görünür (empedans yansıtma).',
        ], 'KGY: V_th = I_B·R_th + V_BE + (β+1)I_B·R_E → I_B = (V_th − V_BE)/(R_th + (β+1)R_E).'),
        Q('turetme', 3, 'I_C = β(V_th − V_BE)/(R_th + (β+1)R_E) ifadesinden normalize β duyarlılığını (β/I_C)·(∂I_C/∂β) türet ve uygulama devresi için hesapla.', [
          'I_C = β·K/D, K = V_th − V_BE, D = R_th + (β+1)R_E.',
          '∂I_C/∂β = K·[D − β·R_E]/D² = K·(R_th + R_E)/D².',
          '(β/I_C)·∂I_C/∂β = (β·K(R_th + R_E)/D²)/(βK/D) = (R_th + R_E)/(R_th + (β+1)R_E).',
          `Uygulama: (${fmt(B.Rth, 0)} + 470)/(${fmt(B.Rth, 0)} + 251 × 470) = ${fmt(b9.S, 4)}.`,
          `Anlamı: β’daki %1’lik değişim I_C’yi yalnız %${fmt(b9.S, 3)} değiştirir. R_E = 0’da oran 1 olurdu (tam bağımlılık).`,
        ], `S = (R_th + R_E)/(R_th + (β+1)R_E) ≈ ${fmt(b9.S, 3)}`, {
          verify: [[b9.S, (bjt(250 * 1.001).Ic / b3.Ic - 1) / 0.001, 0.01]],
        }),
        Q('yorum', 2, 'Bir öğrenci kurduğu gerilim bölücü kutuplamalı devrede V_CE = 0,15 V ölçüyor. Bu ölçümü yorumla: transistör hangi bölgede, olası nedenler neler ve nasıl kontrol edersin?', [
          'V_CE ≈ 0,15 V: transistör doyumdadır (BC eklemi de ileri). Yükselteç olarak çalışamaz.',
          'Olası nedenler: R_E yanlışlıkla kısa devre ya da çok küçük; R1 ile R2 yer değiştirmiş (V_th çok büyük); R_C hesaplanandan büyük (ör. 22 kΩ yerine); emetör direnci yerine yanlış bağlantı.',
          'Kontrol: V_B ve V_E’yi ölç. V_E/R_E ile I_E’yi, (V_CC − V_C)/R_C ile I_C’yi bul. V_B ≈ V_th mi? V_E ≈ V_B − 0,68 mi? Renk kodlarını ve bağlantıyı kontrol et.',
          'Beklenen tutarlılık: tasarımda I_C ≈ 2,9 mA ve V_CE ≈ 4,2 V; I_C·R_C + V_E + V_CE = V_CC denklemi her zaman sağlanmalıdır.',
        ], 'Transistör doyumda; R_E kısa/küçük, bölücü ters ya da R_C büyük olabilir. V_B, V_E, V_C ölçülerek akımlar kontrol edilir.'),
        Q('tasarim', 3, `V_CC = 12 V ile I_C = 2 mA’de çalışan, β = 100–250 aralığında kararlı bir gerilim bölücü kutuplama tasarla (V_E ≈ V_CC/10, bölücü akımı ≈ 10·I_B,max). E-serisinden değerleri seç ve β = 100 ile 250 için I_C’yi kontrol et.`, [
          `V_E = 1,2 V → R_E = 1,2 V/2 mA = ${fmt(b11.REcalc, 0)} Ω → E24: ${b11.RE} Ω.`,
          `V_CE ≈ V_RC olsun: kalan 12 − 1,2 = 10,8 V ikiye bölünür, 5,4 V R_C’ye düşer: R_C = 5,4/2 mA = ${fmt(b11.RCcalc, 0)} Ω → ${fmt(b11.RC / 1000, 1)} kΩ.`,
          `V_B = V_E + 0,68 = ${fmt(b11.VB, 2)} V. I_B,max = 2 mA/100 = 20 µA → bölücü akımı ${fmt(b11.Idiv * 1e6, 0)} µA: R2 = ${fmt(b11.VB, 2)}/${fmt(b11.Idiv * 1e6, 0)} µA = ${fmt(b11.R2calc / 1000, 2)} kΩ → ${fmt(b11.R2 / 1000, 1)} kΩ; R1 = (12 − ${fmt(b11.VB, 2)})/${fmt((b11.Idiv + 20e-6) * 1e6, 0)} µA = ${fmt(b11.R1calc / 1000, 1)} kΩ → ${fmt(b11.R1 / 1000, 0)} kΩ.`,
          `Kontrol: V_th = ${fmt(b11.Vth, 3)} V, R_th = ${fmt(b11.Rth / 1000, 2)} kΩ. β = 250: I_C = ${fmt(b11.op250.Ic * 1000, 3)} mA; β = 100: I_C = ${fmt(b11.op100.Ic * 1000, 3)} mA (değişim %${fmt((1 - b11.op100.Ic / b11.op250.Ic) * 100, 1)}).`,
          `V_CE (β = 250) = ${fmt(b11.Vce, 2)} V: aktif bölge, iki yönde salınım payı var. Gerekçe: (β+1)R_E ≫ R_th sağlandığı için akım β’ya duyarsız; E-serisi yuvarlamaları I_C’yi hedeften birkaç % kaydırır.`,
        ], `R1 = 47 kΩ, R2 = 9,1 kΩ, R_C = 2,7 kΩ, R_E = 620 Ω → I_C ≈ ${fmt(b11.op100.Ic * 1000, 2)}–${fmt(b11.op250.Ic * 1000, 2)} mA, V_CE ≈ ${fmt(b11.Vce, 1)} V`, {
          verify: [[b11.op250.Ic, 2e-3, 0.06]],
        }),
        Q('kavram', 2, 'Emetör direncinin Q noktasını sıcaklık artışına karşı nasıl kararlı tuttuğunu geri besleme zinciriyle açıkla. Isıl kaçak nedir?', [
          'Sıcaklık artınca aynı V_BE’de I_C artar (V_BE yaklaşık −2 mV/°C kayar, β da artar).',
          'R_E varken: I_C ↑ → V_E = I_E·R_E ↑ → baz gerilimi bölücüyle yaklaşık sabit olduğundan V_BE = V_B − V_E ↓ → I_B ↓ → I_C’nin artışı büyük ölçüde geri alınır (negatif geri besleme).',
          'Isıl kaçak: geri besleme yoksa I_C artışı transistörün gücünü (V_CE·I_C) ve sıcaklığını artırır, bu da I_C’yi daha da artırır; döngü transistörü yakabilir.',
          'R_E ve uygun Q noktası (V_CE < V_CC/2 olan katlarda akım artınca güç azalır) ve soğutucu bu döngüyü kırar.',
        ], 'I_C artışı V_E’yi artırıp V_BE’yi düşürür (negatif geri besleme); bu, sıcaklık–akım–güç döngüsünün (ısıl kaçak) önünü keser.'),
      ],
    },

    // ================================================================ 17.4
    {
      id: 'l17-ce',
      intro: [
        { h: 'Küçük sinyal fikri' },
        { p: 'DC kutuplama Q noktasını belirler; küçük bir AC sinyal bu noktanın etrafında **doğrusal** davranır. Transistör, Q noktasındaki eğimlerle tanımlanan bir doğrusal modelle (hibrit-π) değiştirilir. Gösterim: I_C (DC), i_c (yalnız AC), i_C = I_C + i_c (toplam).' },
        { formula: 'g_m = I_C/V_T      r_π = β/g_m      r_e = 1/g_m ≈ V_T/I_E', where: `g_m: geçiş iletkenliği [S], r_π: bazdan görülen küçük sinyal direnci, r_e: emetörden görülen. Uygulama (I_C ≈ ${fmt(IC4 * 1000, 2)} mA): g_m ≈ ${fmt(gm * 1000, 0)} mS, r_π ≈ ${fmt(rpi / 1000, 2)} kΩ, r_e ≈ ${fmt(re, 2)} Ω.` },
        { p: 'Türetme: i_C = I_S·e^(v_BE/V_T) = I_C·e^(v_be/V_T) ≈ I_C·(1 + v_be/V_T) → i_c = (I_C/V_T)·v_be. g_m yalnız I_C’ye bağlıdır; β yalnız giriş direncini (r_π) belirler.' },
        { h: 'Ortak emetör kazancı' },
        { formula: 'R_E baypaslı:   A_v ≈ −g_m · R_C        Baypassız:   A_v = −β·R_C/(r_π + (β+1)R_E) ≈ −R_C/(r_e + R_E) ≈ −R_C/R_E\nGiriş direnci:  R_g = R_th ‖ r_π (baypaslı),   R_th ‖ (β+1)(r_e + R_E) (baypassız)', where: 'Eksi işaret: çıkış girişle 180° ters fazlıdır. Yük bağlanırsa R_C yerine R_C ‖ R_L yazılır.' },
        { table: { head: ['Parametre', 'Baypaslı', 'Baypassız'], rows: [['Gerilim kazancı', `≈ ${fmt(AvB, 0)}`, `≈ ${fmt(AvU, 2)}`], ['Giriş direnci', `≈ ${fmt(RinB / 1000, 2)} kΩ`, `≈ ${fmt(RinU / 1000, 2)} kΩ`], ['Doğrusallık', 'Zayıf', 'İyi'], ['g_m/sıcaklık bağımlılığı', 'Yüksek', 'Düşük']] } },
        { p: '**Küçük ne kadar küçük?** e^x ≈ 1 + x için x = v_be/V_T ≪ 1 olmalı. İkinci harmonik bozulma yaklaşık HD2 ≈ v̂_be/(4V_T): 4 mV tepe girişte ≈ %4. Baypassız R_E, v_be’yi (1 + g_m·R_E) kat küçülterek bozulmayı da bastırır.' },
        { box: 'mistake', text: 'Kazancı artırmak için yalnız R_C’yi büyütmek: I_C·R_C artar, V_CE küçülür, çıkışın aşağı salınım payı biter ve dalga dipte doyuma girer. Kazanç ve salınım payı birlikte tasarlanır.' },
        { box: 'tip', text: 'Tek bakışta: baypaslı ve yüksüz |A_v| ≈ I_C·R_C/V_T, yani R_C üzerindeki DC gerilimin V_T’ye oranı (5 V düşüm → ≈ 190).' },
      ],
      questions: [
        Q('kavram', 1, 'Küçük sinyal analizinin fikrini açıkla. Doğrusal olmayan bir transistör neden doğrusal bir modelle temsil edilebilir?', [
          'Transistörün i_C–v_BE ilişkisi üsteldir (doğrusal değil).',
          'DC kutuplama bir çalışma noktası (Q) belirler. Sinyal Q etrafında küçük kaldıkça eğri, o noktadaki teğetiyle (doğru) iyi yaklaşılır.',
          'Teğetin eğimi g_m = I_C/V_T’dir; giriş tarafında r_π = β/g_m. Bu doğrusal elemanlarla (hibrit-π) AC devre süperpozisyonla çözülür: DC kaynaklar AC’de kısa devre, büyük kondansatörler AC’de kısa devre.',
          'Koşul: v_be ≪ V_T (birkaç mV). Büyük sinyalde eğim değişir, çıkış bozulur.',
        ], 'Q etrafında küçük sinyal için üstel eğri teğetiyle değiştirilir; teğetin eğimleri (g_m, r_π) doğrusal modeli verir. Koşul v_be ≪ V_T.'),
        Q('hesap', 1, `I_C = 1 mA ve β = ${c2.beta} olan bir BJT’nin g_m, r_π ve r_e değerlerini bul (V_T = 25,85 mV).`, [
          `g_m = I_C/V_T = 1 mA/25,85 mV = ${fmt(c2.gm * 1000, 2)} mS.`,
          `r_π = β/g_m = ${c2.beta}/${fmt(c2.gm * 1000, 2)} mS = ${fmt(c2.rpi / 1000, 3)} kΩ.`,
          `r_e ≈ 1/g_m = ${fmt(1 / c2.gm, 2)} Ω.`,
        ], `g_m ≈ ${fmt(c2.gm * 1000, 1)} mS, r_π ≈ ${fmt(c2.rpi / 1000, 2)} kΩ, r_e ≈ ${fmt(1 / c2.gm, 1)} Ω`, {
          verify: [[c2.rpi, (c2.beta * VT) / c2.Ic, 0.001], [c2.gm, 0.03868, 0.001]],
        }),
        Q('hesap', 2, `Uygulama devresinde I_C ≈ ${fmt(IC4 * 1000, 2)} mA, β = 250. g_m, r_π ve r_e’yi hesapla.`, [
          `g_m = ${fmt(IC4 * 1000, 3)} mA/25,85 mV = ${fmt(gm * 1000, 1)} mS.`,
          `r_π = 250/g_m = ${fmt(rpi, 0)} Ω.`,
          `r_e = 1/g_m = ${fmt(re, 2)} Ω (emetörden bakınca transistörün “içsel” direnci).`,
        ], `g_m ≈ ${fmt(gm * 1000, 0)} mS, r_π ≈ ${fmt(rpi / 1000, 2)} kΩ, r_e ≈ ${fmt(re, 1)} Ω`, {
          verify: [[gm, LGM, 0.001]],
        }),
        Q('hesap', 2, 'Baypaslı ortak emetör katında (R_C = 2,2 kΩ, yük yok) gerilim kazancı nedir? Girişe 4 mV tepe sinüs uygulanırsa çıkışın tepe-tepe değeri ne olur?', [
          `A_v ≈ −g_m·R_C = −${fmt(gm * 1000, 1)} mS × 2,2 kΩ = ${fmt(AvB, 1)}.`,
          `Çıkış tepe: ${fmt(Math.abs(AvB), 1)} × 4 mV = ${fmt(Math.abs(AvB) * 0.004, 3)} V → tepe-tepe ≈ ${fmt(Math.abs(AvB) * 0.008, 2)} V, girişle ters fazlı.`,
          `Salınım payı kontrolü: V_C ≈ ${fmt(12 - IC4 * 2200, 2)} V, V_E ≈ ${fmt(LQ.Ve, 2)} V; ±1 V salınım doyuma ya da kesime götürmez.`,
        ], `A_v ≈ ${fmt(AvB, 0)}; çıkış ≈ ${fmt(Math.abs(AvB) * 0.008, 1)} V tepe-tepe`, {
          verify: [[AvB, -(IC4 * 2200) / VT, 0.001]],
        }),
        Q('hesap', 2, 'Baypas kondansatörü çıkarılırsa (R_E = 470 Ω AC’de de etkin) kazanç ne olur? Tam hibrit-π ifadesiyle ve −R_C/R_E yaklaşımıyla karşılaştır.', [
          `Yaklaşık: A_v ≈ −R_C/(r_e + R_E) = −2200/(${fmt(re, 2)} + 470) = ${fmt(AvU, 3)}.`,
          `Tam: A_v = −β·R_C/(r_π + (β+1)R_E) = −250 × 2200/(${fmt(rpi, 0)} + 251 × 470) = ${fmt(AvUx, 3)}.`,
          `Kaba: −R_C/R_E = ${fmt(-2200 / 470, 3)}.`,
          'Yorum: kazanç ≈ 54 kat düştü ama artık g_m’den (sıcaklık ve I_C’den) neredeyse bağımsız ve çok daha doğrusal.',
        ], `A_v ≈ ${fmt(AvU, 2)} (tam ${fmt(AvUx, 2)})`, {
          verify: [[AvUx, (-gm * 2200) / (1 + gm * 470 * (251 / 250)), 0.001], [AvU, AvUx, 0.01]],
        }),
        Q('hesap', 2, 'Uygulama katının girişten (kuplaj kondansatörünün arkasından) görülen giriş direncini baypaslı ve baypassız durum için hesapla.', [
          `R_th = ${fmt(B.Rth, 0)} Ω (bölücü AC’de girişe paraleldir, V_CC AC toprağıdır).`,
          `Baypaslı: R_g = R_th ‖ r_π = ${fmt(B.Rth, 0)} ‖ ${fmt(rpi, 0)} = ${fmt(RinB, 0)} Ω.`,
          `Baypassız: bazdan görülen r_π + (β+1)R_E ≈ (β+1)(r_e + R_E) = ${fmt(251 * (re + 470) / 1000, 1)} kΩ → R_g = ${fmt(B.Rth, 0)} ‖ ${fmt(251 * (re + 470), 0)} = ${fmt(RinU, 0)} Ω.`,
          'Yorum: baypassız durumda giriş direncini artık bölücü belirler.',
        ], `Baypaslı ≈ ${fmt(RinB / 1000, 2)} kΩ, baypassız ≈ ${fmt(RinU / 1000, 2)} kΩ`, {
          verify: [[RinU, par(B.Rth, rpi + 251 * 470), 0.001]],
        }),
        Q('devre', 3, `Baypaslı kata ${fmt(c7.RL / 1000, 0)} kΩ’luk bir yük kuplaj kondansatörüyle bağlanıyor ve kat, iç direnci ${c7.Rs} Ω olan bir kaynakla sürülüyor. Kaynaktan yüke toplam gerilim kazancı nedir?`, [
          `Çıkış: R_C ‖ R_L = 2,2 kΩ ‖ ${fmt(c7.RL / 1000, 0)} kΩ = ${fmt(par(2200, c7.RL), 0)} Ω → A_v = −g_m·(R_C ‖ R_L) = ${fmt(c7.Av, 1)}.`,
          `Giriş: R_g = ${fmt(RinB, 0)} Ω; kaynak bölücüsü R_g/(R_g + R_s) = ${fmt(c7.k, 4)}.`,
          `Toplam: A_vs = ${fmt(c7.k, 4)} × (${fmt(c7.Av, 1)}) = ${fmt(c7.Avs, 1)}.`,
          `Yorum: yüksüz ${fmt(AvB, 0)}’lik kazanç yük ve kaynak direnci yüzünden ${fmt(c7.Avs, 0)}’e indi. Düşük giriş direnci, baypaslı CE’nin zayıf yanıdır.`,
        ], `A_vs ≈ ${fmt(c7.Avs, 0)}`, {
          verify: [[c7.Avs, (-gm * 2200 * c7.RL / (2200 + c7.RL)) * RinB / (RinB + c7.Rs), 0.001]],
        }),
        Q('turetme', 2, 'i_C = I_S·e^(v_BE/V_T) bağıntısından g_m = I_C/V_T ve r_π = β/g_m ifadelerini türet.', [
          'v_BE = V_BE + v_be yaz: i_C = I_S·e^(V_BE/V_T)·e^(v_be/V_T) = I_C·e^(v_be/V_T).',
          'Küçük x için e^x ≈ 1 + x: i_C ≈ I_C + (I_C/V_T)·v_be.',
          'AC kısım i_c = (I_C/V_T)·v_be → g_m = ∂i_C/∂v_BE |_Q = I_C/V_T.',
          'Baz akımı i_b = i_c/β = (g_m/β)·v_be → bazdan görülen direnç r_π = v_be/i_b = β/g_m.',
          'Emetörden: i_e = (β+1)i_b → r_e = r_π/(β+1) ≈ 1/g_m.',
        ], 'i_C ≈ I_C(1 + v_be/V_T) → g_m = I_C/V_T; i_b = i_c/β → r_π = β/g_m.'),
        Q('turetme', 3, 'Hibrit-π modeliyle, emetörü baypassız (R_E) ortak emetör katının gerilim kazancını türet ve A_v = −g_m·R_C/(1 + g_m·R_E·(β+1)/β) ≈ −R_C/(r_e + R_E) olduğunu göster.', [
          'Model: baz–emetör arası r_π, kollektörde β·i_b akım kaynağı; emetör R_E üzerinden toprakta.',
          'Giriş çevresi: v_g = i_b·r_π + (β+1)·i_b·R_E → i_b = v_g/(r_π + (β+1)R_E).',
          'Çıkış: v_ç = −β·i_b·R_C → A_v = −β·R_C/(r_π + (β+1)R_E).',
          'Pay ve paydayı β’ya böl, r_π/β = 1/g_m: A_v = −R_C/(1/g_m + R_E·(β+1)/β) = −g_m·R_C/(1 + g_m·R_E·(β+1)/β).',
          'β ≫ 1 için (β+1)/β ≈ 1: A_v ≈ −R_C/(r_e + R_E); g_m·R_E ≫ 1 ise ≈ −R_C/R_E. (1 + g_m·R_E) çarpanı geri besleme miktarıdır: kazancı düşürür, doğrusallığı ve kararlılığı aynı oranda artırır.',
        ], 'A_v = −βR_C/(r_π + (β+1)R_E) ≈ −R_C/(r_e + R_E) ≈ −R_C/R_E.'),
        Q('yorum', 2, 'Osiloskopta baypaslı katın çıkışı girişle ters fazlı ve tepe-tepe değeri teorinin biraz üstünde; ayrıca pozitif ve negatif yarı tepeleri eşit değil. Bu gözlemleri açıkla.', [
          'Ters faz: v_be artınca i_c artar, R_C’deki düşüm artar, v_C = V_CC − i_C·R_C düşer → 180° faz farkı (A_v’nin eksi işareti).',
          `Asimetri: i_C = I_C·e^(v_be/V_T) üsteldir; 4 mV tepede x = ${fmt(0.004 / VT, 3)}. Akım pozitif tepede e^x − 1 ≈ %${fmt((Math.exp(0.004 / VT) - 1) * 100, 1)} artar, negatif tepede 1 − e^(−x) ≈ %${fmt((1 - Math.exp(-0.004 / VT)) * 100, 1)} azalır: çıkışın aşağı inen tepesi (akım artışı) daha büyüktür.`,
          `Bu asimetri ikinci harmonik bozulmadır: HD2 ≈ x/4 ≈ %${fmt(hd2 * 100, 1)}. Tepe-tepe, (e^x − e^(−x)) ≈ 2x(1 + x²/6) olduğundan doğrusal tahminden biraz büyüktür.`,
          'Çare: giriş genliğini küçültmek ya da R_E’nin bir kısmını baypassız bırakmak (yerel geri besleme).',
        ], 'Ters faz evirici yapıdan; asimetri ve hafif büyük tepe-tepe üstel i_C–v_BE ilişkisinden (ikinci harmonik ≈ %4).'),
        Q('tasarim', 3, `Uygulama katının (I_C ≈ ${fmt(IC4 * 1000, 2)} mA, R_C = 2,2 kΩ, R_E toplamı ≈ 470 Ω) kazancını ≈ −${c11.target} yapmak istiyorsun; DC kutuplama değişmesin. R_E’yi baypaslı/baypassız iki parçaya böl, değerleri seç ve en düşük ${c11.fmin} Hz için baypas kondansatörünü belirle.`, [
          `A_v ≈ −R_C/(r_e + R_E1) = −${c11.target} → R_E1 = 2200/${c11.target} − ${fmt(re, 2)} = ${fmt(c11.RE1calc, 1)} Ω → ${c11.RE1} Ω (E12).`,
          `DC toplamı korunmalı: R_E2 = 470 − ${c11.RE1} = 370 Ω → E24: ${c11.RE2} Ω (toplam ${c11.RE1 + c11.RE2} Ω; I_C ≈ %2 artar, kabul edilebilir).`,
          `Gerçek kazanç: −2200/(${fmt(re, 2)} + ${c11.RE1}) = ${fmt(-c11.Av, 1)}.`,
          `C_E (R_E2’ye paralel): f_min’de reaktansı (r_e + R_E1)’in onda biri olsun: X_C ≤ ${fmt((re + c11.RE1) / 10, 1)} Ω → C ≥ 1/(2π·${c11.fmin}·${fmt((re + c11.RE1) / 10, 1)}) = ${fmt(c11.Cmin * 1e6, 0)} µF → 220 µF (≥ 6,3 V).`,
          'Gerekçe: baypassız R_E1 yerel geri besleme sağlar; kazanç g_m’den büyük ölçüde bağımsızlaşır, bozulma (1 + g_m·R_E1) ≈ 12 kat azalır, giriş direnci artar. Beklenen noktalar: R_E1 hesabı, DC’nin korunması, C_E seçimi.',
        ], `R_E1 = ${c11.RE1} Ω (baypassız) + R_E2 = ${c11.RE2} Ω (220 µF ile baypaslı) → A_v ≈ ${fmt(-c11.Av, 1)}`, {
          verify: [[c11.Av, c11.target, 0.02]],
        }),
        Q('kavram', 2, 'Baypaslı ortak emetör katına girişte 20 mV tepe sinüs uygulanırsa ne olur? Küçük sinyal modelinin sınırlarını ve çıkış salınım payını tartış.', [
          `Doğrusal tahmin: |A_v|·20 mV ≈ ${fmt(Math.abs(AvB) * 0.02, 1)} V tepe; çıkışın ±${fmt(Math.abs(AvB) * 0.02, 1)} V salınması gerekir.`,
          `Q noktasında V_C ≈ ${fmt(12 - IC4 * 2200, 1)} V: yukarıda V_CC’ye ≈ ${fmt(IC4 * 2200, 1)} V, aşağıda doyuma (V_E + 0,2 ≈ ${fmt(LQ.Ve + 0.2, 1)} V) ≈ ${fmt(12 - IC4 * 2200 - LQ.Ve - 0.2, 1)} V pay var.`,
          'İstenen salınım payların çok üstünde: dalga üstte kesimde (V_CC’ye yaklaşma), altta doyumda kırpılır.',
          `Ayrıca x = 20/25,85 ≈ ${fmt(0.02 / VT, 2)}, ≪ 1 değil: kırpılmadan önce bile üstel eğri ciddi bozulma üretir. Küçük sinyal modeli geçersizdir.`,
        ], 'Çıkış hem salınım payını aşar (kesim/doyumda kırpılır) hem de v_be ≪ V_T koşulu bozulur; model geçersizdir.'),
      ],
    },

    // ================================================================ 17.5
    {
      id: 'l17-mosfet',
      intro: [
        { h: 'Kare yasası' },
        { formula: 'Kesim (V_GS < V_th):   I_D ≈ 0\nTriyot (V_DS < V_ov):   I_D = k·(V_ov·V_DS − V_DS²/2)\nDoyma (V_DS ≥ V_ov):   I_D = (k/2)·V_ov²·(1 + λV_DS),   V_ov = V_GS − V_th', where: 'k = µ_n·C_ox·(W/L) [A/V²]; V_ov: aşırı sürme gerilimi. Derste 2N7000 modeli: V_th = 2,1 V, k = 0,3 A/V², λ = 0,01 V⁻¹. Kapı akımı ≈ 0: giriş direnci çok yüksektir.' },
        { p: 'Yükselteç olarak MOSFET **doyma** bölgesinde çalışır: akaç akımı V_DS’den (λ ihmal edilirse) bağımsızdır, akaç bir akım kaynağı gibi davranır. (BJT’deki “doyum” ile karıştırma: adlandırmalar terstir.)' },
        { h: 'Kaynak dirençli kutuplama' },
        { formula: 'V_G = V_DD·R2/(R1 + R2)      V_GS = V_G − I_D·R_S\nV_ov = [−1 + √(1 + 2k·R_S·(V_G − V_th))]/(k·R_S)      I_D = (k/2)·V_ov²', where: `Kapı akımı olmadığı için bölücü yüksüzdür. Negatif kök V_GS < V_th (kesim) verir, fiziksel değildir. Uygulama: V_G ≈ ${fmt(M.VG, 3)} V, I_D ≈ ${fmt(M.ID * 1000, 2)} mA, V_ov ≈ ${fmt(M.Vov, 3)} V.` },
        { h: 'g_m ve kazanç' },
        { formula: 'g_m = ∂I_D/∂V_GS = k·V_ov = 2·I_D/V_ov = √(2k·I_D)      A_v ≈ −g_m·R_D  (R_S baypaslı)', where: `Uygulama: g_m ≈ ${fmt(M.gm * 1000, 1)} mS, R_D = 1 kΩ → A_v ≈ ${fmt(M.Av, 1)}.` },
        { table: { head: ['Özellik', 'BJT', 'MOSFET'], rows: [['Kontrol', 'Akım (I_B)', 'Gerilim (V_GS), I_G ≈ 0'], ['g_m', 'I_C/V_T (akımla doğrusal)', '2I_D/V_ov (√I_D ile)'], ['Aynı akımda g_m', 'Daha büyük', 'Daha küçük (V_ov/2 ≫ V_T)'], ['Giriş direnci', 'r_π (kΩ)', 'Çok yüksek (GΩ)']] } },
        { box: 'mistake', text: 'Doyma koşulunu kontrol etmemek: V_DS ≥ V_ov sağlanmıyorsa MOSFET triyottadır ve kare yasası geçersizdir. Ayrıca ikinci derece denklemin negatif kökünü almak.' },
        { box: 'note', text: 'Gerçek 2N7000’de V_th parçadan parçaya geniş bir aralıkta (veri sayfasında yaklaşık 0,8–3 V) değişir; tasarım R_S geri beslemesiyle bu değişime duyarsızlaştırılmalıdır. Kanal boyu modülasyonu (λ) ölçülen akımı hesaptan biraz büyük yapar.' },
      ],
      questions: [
        Q('kavram', 1, 'n-kanallı MOSFET’in kesim, triyot ve doyma bölgelerini koşullarıyla tanımla. Yükselteçte hangisi kullanılır, neden?', [
          'Kesim: V_GS < V_th, kanal oluşmaz, I_D ≈ 0.',
          'Triyot (doğrusal): V_GS > V_th ve V_DS < V_ov. Kanal boydan boya vardır; I_D hem V_GS’ye hem V_DS’ye bağlıdır (küçük V_DS’de direnç gibi: anahtar olarak “kapalı”).',
          'Doyma: V_GS > V_th ve V_DS ≥ V_ov. Kanal akaç ucunda kısılır; I_D = (k/2)V_ov², V_DS’den (neredeyse) bağımsızdır.',
          'Yükselteçte doyma kullanılır: akaç, V_GS ile kontrol edilen bir akım kaynağıdır; bu da R_D üzerinde orantılı gerilim değişimi (kazanç) üretir.',
        ], 'Kesim V_GS < V_th; triyot V_DS < V_ov; doyma V_DS ≥ V_ov. Yükselteç doymada çalışır (gerilim kontrollü akım kaynağı).'),
        Q('hesap', 1, `k = 2 mA/V², V_th = 1 V, V_GS = 3 V olan bir MOSFET doymadadır. I_D nedir?`, [
          `V_ov = 3 − 1 = 2 V.`,
          `I_D = (k/2)·V_ov² = (2 mA/V²/2) × 4 V² = ${fmt(m2.ID * 1000, 0)} mA.`,
        ], `I_D = ${fmt(m2.ID * 1000, 0)} mA`, {
          verify: [[m2.ID, 4e-3, 0.001]],
        }),
        Q('hesap', 1, 'Uygulama devresinde V_DD = 12 V, R1 = 1 MΩ, R2 = 680 kΩ. Kapı gerilimi nedir? Neden bölücüyü yüksüz kabul edebiliriz?', [
          `V_G = 12 × 680/(1000 + 680) = ${fmt(M.VG, 4)} V.`,
          'MOSFET’in kapısı yalıtılmıştır: DC kapı akımı ≈ 0 (pA–nA). Bölücüden akım çekilmediği için yüksüz bölücü formülü tam geçerlidir; bu yüzden MΩ’luk dirençler kullanılabilir (yüksek giriş direnci).',
        ], `V_G ≈ ${fmt(M.VG, 3)} V`, {
          verify: [[M.VG, VG5, 0.001]],
        }),
        Q('hesap', 2, 'Uygulama devresi: V_G ≈ 4,857 V, R_S = 470 Ω, 2N7000 (k = 0,3 A/V², V_th = 2,1 V, λ ihmal). I_D’yi ikinci derece denklemi çözerek bul.', [
          'V_GS = V_G − I_D·R_S ve I_D = (k/2)V_ov² → V_ov = V_G − V_th − (k/2)·R_S·V_ov².',
          `Düzenle: (k·R_S/2)·V_ov² + V_ov − (V_G − V_th) = 0 → ${fmt((M.k * M.RS) / 2, 2)}·V_ov² + V_ov − ${fmt(M.VG - M.Vth, 4)} = 0.`,
          `Pozitif kök: V_ov = [−1 + √(1 + 2·0,3·470·${fmt(M.VG - M.Vth, 4)})]/(0,3·470) = ${fmt(M.Vov, 4)} V.`,
          `I_D = 0,15 × ${fmt(M.Vov, 4)}² = ${fmt(M.ID * 1000, 3)} mA. (Negatif kök V_ov < 0, yani kesim verirdi: geçersiz.)`,
        ], `I_D ≈ ${fmt(M.ID * 1000, 2)} mA (V_ov ≈ ${fmt(M.Vov, 3)} V)`, {
          verify: [[M.ID, ID5, 0.001], [M.VG - M.Vth - M.ID * M.RS, M.Vov, 0.001]],
        }),
        Q('hesap', 2, 'Aynı çalışma noktasında g_m’yi iki farklı formülle hesapla.', [
          `g_m = k·V_ov = 0,3 × ${fmt(M.Vov, 4)} = ${fmt(M.gm * 1000, 2)} mS.`,
          `g_m = 2I_D/V_ov = 2 × ${fmt(M.ID * 1000, 3)} mA/${fmt(M.Vov, 4)} V = ${fmt(((2 * M.ID) / M.Vov) * 1000, 2)} mS ✓.`,
          `Üçüncü yol: √(2k·I_D) = ${fmt(Math.sqrt(2 * M.k * M.ID) * 1000, 2)} mS.`,
        ], `g_m ≈ ${fmt(M.gm * 1000, 1)} mS`, {
          verify: [[M.gm, (2 * M.ID) / M.Vov, 0.001], [M.gm, GM5, 0.001]],
        }),
        Q('hesap', 2, 'Aynı devrede R_D = 1 kΩ. V_S, V_D ve V_DS’yi bul; MOSFET’in doymada olduğunu doğrula.', [
          `V_S = I_D·R_S = ${fmt(M.ID * 1000, 3)} mA × 470 Ω = ${fmt(M.VS, 3)} V (V_GS = ${fmt(M.VG - M.VS, 3)} V).`,
          `V_D = 12 − I_D·R_D = ${fmt(M.VD, 3)} V.`,
          `V_DS = ${fmt(M.VDS, 3)} V ≥ V_ov = ${fmt(M.Vov, 3)} V → doyma ✓ (geniş pay).`,
        ], `V_S ≈ ${fmt(M.VS, 2)} V, V_D ≈ ${fmt(M.VD, 2)} V, V_DS ≈ ${fmt(M.VDS, 2)} V (doyma)`, {
          verify: [[M.VD - M.VS + M.ID * (M.RD + M.RS), M.Vdd, 0.001]],
        }),
        Q('hesap', 2, 'R_S baypaslı ortak kaynak katında kazanç nedir? R_D 1 kΩ’dan 510 Ω’a düşürülürse kazanç ve I_D nasıl değişir?', [
          `A_v ≈ −g_m·R_D = −${fmt(M.gm * 1000, 2)} mS × 1 kΩ = ${fmt(M.Av, 1)}.`,
          `R_D = 510 Ω: A_v ≈ ${fmt(M.Av510, 1)} (yaklaşık yarısı).`,
          'I_D değişmez: doymada akım R_D’den bağımsızdır (V_GS ve R_S belirler). Yalnız V_D yükselir; doyma koşulu daha da rahat sağlanır.',
        ], `A_v ≈ ${fmt(M.Av, 0)} → ${fmt(M.Av510, 0)}; I_D aynı`, {
          verify: [[M.Av510 / M.Av, 0.51, 0.001]],
        }),
        Q('turetme', 2, 'Kaynak dirençli kutuplamada V_ov = [−1 + √(1 + 2kR_S(V_G − V_th))]/(kR_S) ifadesini türet ve negatif kökün neden atıldığını açıkla.', [
          'Kapı–kaynak çevresi: V_G = V_GS + I_D·R_S (kapı akımı yok).',
          'V_GS = V_th + V_ov ve I_D = (k/2)V_ov² koy: V_G − V_th = V_ov + (k·R_S/2)·V_ov².',
          'İkinci derece denklem: (kR_S/2)V_ov² + V_ov − (V_G − V_th) = 0.',
          'Kökler: V_ov = [−1 ± √(1 + 2kR_S(V_G − V_th))]/(kR_S).',
          'Eksi işaretli kök V_ov < 0, yani V_GS < V_th verir; o durumda transistör kesimde olur ve I_D = (k/2)V_ov² formülü zaten geçersizdir. Fiziksel çözüm pozitif köktür.',
        ], 'V_G − V_th = V_ov + (kR_S/2)V_ov² denkleminin pozitif kökü; negatif kök kesime (V_GS < V_th) karşılık gelir.'),
        Q('turetme', 3, 'Doyma bölgesindeki MOSFET için g_m = k·V_ov = 2I_D/V_ov = √(2k·I_D) olduğunu türet. g_m/I_D oranını BJT’ninkiyle (1/V_T) karşılaştırarak hangisinin “akım başına” daha verimli olduğunu göster.', [
          'I_D = (k/2)(V_GS − V_th)² → g_m = ∂I_D/∂V_GS = k(V_GS − V_th) = k·V_ov.',
          'I_D = (k/2)V_ov² → k = 2I_D/V_ov² → g_m = 2I_D/V_ov.',
          'V_ov = √(2I_D/k) → g_m = k·√(2I_D/k) = √(2k·I_D).',
          'Verimlilik: MOSFET g_m/I_D = 2/V_ov; BJT g_m/I_C = 1/V_T. MOSFET’in BJT’yi yakalaması için V_ov = 2V_T ≈ 52 mV gerekir; tipik V_ov 0,1–0,3 V olduğundan aynı akımda BJT’nin g_m’si daha büyüktür.',
          `Uygulama: V_ov ≈ ${fmt(M.Vov, 3)} V → g_m/I_D ≈ ${fmt(2 / M.Vov, 1)} V⁻¹, BJT’de ${fmt(1 / VT, 1)} V⁻¹.`,
        ], 'g_m = kV_ov = 2I_D/V_ov = √(2kI_D); g_m/I_D = 2/V_ov < 1/V_T (V_ov > 2V_T olduğu sürece).'),
        Q('yorum', 2, `Aynı ${fmt(M.ID * 1000, 2)} mA akımda bir BJT ile bu MOSFET’in g_m’lerini karşılaştır. Sonucu yorumla: MOSFET neden yine de çok kullanılır?`, [
          `BJT: g_m = I_C/V_T = ${fmt(M.ID * 1000, 2)} mA/25,85 mV = ${fmt(m10.gmB * 1000, 0)} mS.`,
          `MOSFET: g_m = ${fmt(M.gm * 1000, 1)} mS → BJT ≈ ${fmt(m10.gmB / M.gm, 1)} kat büyük.`,
          'Yorum: aynı akımda BJT daha fazla kazanç üretir (V_T ≪ V_ov/2).',
          'MOSFET’in üstünlükleri: kapı akımı yok → çok yüksek giriş direnci (yüksek empedanslı sensörler, bölücü MΩ olabilir); anahtarlamada düşük sürme gücü; tümleşik devrelerde küçük alan ve CMOS’ta düşük statik güç; ısıl kaçağa daha az eğilim (yüksek akımda kanal direnci sıcaklıkla arttığı için akım kendini sınırlar; bu da paralel bağlamayı kolaylaştırır).',
        ], `BJT ≈ ${fmt(m10.gmB * 1000, 0)} mS, MOSFET ≈ ${fmt(M.gm * 1000, 0)} mS; MOSFET yüksek giriş direnci ve tümleşik devre avantajları için tercih edilir.`),
        Q('tasarim', 3, `Aynı 2N7000 (k = 0,3 A/V², V_th = 2,1 V) ve V_DD = 12 V ile I_D = 2 mA’de çalışan bir ortak kaynak katı tasarla: R_S = 470 Ω, R2 = 680 kΩ sabit. R1’i ve R_D’yi seç, doyma koşulunu ve kazancı kontrol et; V_th’nin parçadan parçaya değişimine karşı devrenin duyarlılığını tartış.`, [
          `V_ov = √(2I_D/k) = ${fmt(m11.Vov, 4)} V; V_S = I_D·R_S = ${fmt(m11.VS, 2)} V → V_G = V_th + V_ov + V_S = ${fmt(m11.VG, 3)} V.`,
          `R1 = R2·(V_DD − V_G)/V_G = ${fmt(m11.R1 / 1e6, 3)} MΩ → E12: ${fmt(m11.R1sel / 1e6, 1)} MΩ. Gerçek V_G = ${fmt(m11.VGsel, 3)} V → I_D = ${fmt(m11.ID2 * 1000, 3)} mA (pozitif kök).`,
          `R_D = 3,3 kΩ → V_D = ${fmt(m11.VD, 2)} V, V_DS = ${fmt(m11.VDS, 2)} V ≥ V_ov ✓ (doyma, iki yönde salınım payı).`,
          `Kazanç (R_S baypaslı): |A_v| = k·V_ov·R_D = ${fmt(m11.Av, 0)}.`,
          `Duyarlılık: V_th 0,1 V artarsa I_D ${fmt(m11.ID2 * 1000, 2)} → ${fmt(m11.IDlo * 1000, 2)} mA (%${fmt((m11.IDlo / m11.ID2 - 1) * 100, 0)}). V_ov küçük olduğu için akım V_th’ye çok duyarlıdır; gerçek 2N7000’de V_th’nin yayılımı (≈ 0,8–3 V) bu tasarımı kullanılamaz kılar. Çözüm: daha büyük R_S ve daha yüksek V_G (geri besleme payı büyür), ya da akım kaynağı/ayar trimpotu. Beklenen noktalar: doğru V_G ve kök seçimi, doyma kontrolü, V_th duyarlılığı.`,
        ], `R1 = ${fmt(m11.R1sel / 1e6, 1)} MΩ, R_D = 3,3 kΩ → I_D ≈ ${fmt(m11.ID2 * 1000, 2)} mA, |A_v| ≈ ${fmt(m11.Av, 0)}; V_th’ye çok duyarlı`, {
          verify: [[(M.k / 2) * m11.Vov ** 2, m11.ID, 0.001], [m11.VGsel - M.Vth - m11.ID2 * m11.RS, m11.Vov2, 0.001]],
        }),
        Q('kavram', 2, 'Uygulamada ampermetrenin gösterdiği I_D, kare yasasıyla bulunan değerden biraz büyük çıkıyor. Bunun nedeni nedir? Kanal boyu modülasyonunun kazanca etkisini açıkla.', [
          'Gerçek (ve dersteki) model doymada I_D = (k/2)V_ov²·(1 + λV_DS) kullanır; el hesabında λ ihmal edildi.',
          `V_DS ≈ ${fmt(M.VDS, 1)} V, λ = 0,01 V⁻¹ → akım yaklaşık %${fmt(0.01 * M.VDS * 100, 0)} büyür (R_S geri beslemesi bu artışı bir miktar azaltır).`,
          'Fiziksel neden: V_DS arttıkça kısılma noktası kaynağa yaklaşır, etkin kanal boyu kısalır, akım artar.',
          'Kazanca etkisi: akaç sonlu bir çıkış direnci r_o ≈ 1/(λI_D) kazanır; kazanç A_v = −g_m·(R_D ‖ r_o) olur. R_D ≪ r_o iken etkisi küçüktür; içsel kazanç g_m·r_o ≈ 2/(λV_ov) en büyük ulaşılabilir kazancı sınırlar.',
        ], 'λ (kanal boyu modülasyonu) ihmal edildiği için; akım (1 + λV_DS) kadar büyür ve kazanç R_D ‖ r_o ile hafifçe azalır.'),
      ],
    },
  ],
};
