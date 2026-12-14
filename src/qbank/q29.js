// Soru Bankası — Seviye 29: Devre Teorisi 2, ileri konular (üniversite)
// Tüm sayılar aşağıdaki sabitlerden hesaplanır; verify ikinci bir yoldan (farklı formül / elle doğrulanmış sabit) denetler.
const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
const fmtS = (x, d = 2) => (x < 0 ? '−' : '') + fmt(Math.abs(x), d);
const par = (a, b) => (a * b) / (a + b);
const SQ3 = Math.sqrt(3);

// küçük karmaşık sayı yardımcıları (fazör hesabı için)
const cx = (re, im = 0) => ({ re, im });
const cadd = (a, b) => cx(a.re + b.re, a.im + b.im);
const csub = (a, b) => cx(a.re - b.re, a.im - b.im);
const cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const cdiv = (a, b) => {
  const d = b.re * b.re + b.im * b.im;
  return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
};
const cabs = (a) => Math.hypot(a.re, a.im);
const polar = (m, deg) => cx(m * Math.cos((deg * Math.PI) / 180), m * Math.sin((deg * Math.PI) / 180));

// ================================================================ 29.1 bağımlı kaynak
const B = { VS: 3, R1: 2000, RG: 10000, RF: 10000, R3: 5000 };
const gth = (K, R1 = B.R1, RG = B.RG, R3 = B.R3) => 1 / R1 + 1 / RG + (1 + K) / R3;
const RTH1 = 1 / gth(1);
const RWRONG = 1 / (1 / B.R1 + 1 / B.RG + 1 / B.R3);
const ISC1 = B.VS / B.R1;
const VOC1 = ISC1 * RTH1;
// K = 3
const RTH3 = 1 / gth(3);
const VOC3 = ISC1 * RTH3;
// basit V_ad / I_kd
const Q1V = 7.2;
const Q1I = 2.4e-3;
const Q1R = Q1V / Q1I;
// GKAK + R kutusu
const NR = { R: 4000, g1: 0.1e-3, g2: 0.5e-3 };
const NR1 = 1 / (1 / NR.R - NR.g1);
const NR2 = 1 / (1 / NR.R - NR.g2);
// R_th = 625 Ω tasarımı
const RT625 = 625;
const K625 = (1 / RT625 - 1 / B.R1 - 1 / B.RG) * B.R3 - 1;
const RF625 = K625 * B.RG;
// R_th = 250 Ω tasarımı
const RT250 = 250;
const K250 = (1 / RT250 - 1 / B.R1 - 1 / B.RG) * B.R3 - 1;
const RF250 = K250 * B.RG;
const VOC250 = ISC1 * RT250;
const VO250 = -K250 * VOC250;
// emetör izleyici çıkış direnci
const EF = { RS: 1000, RPI: 2500, BETA: 100, RE: 1000 };
const EF_R1 = (EF.RS + EF.RPI) / (EF.BETA + 1);
const EF_ROUT = par(EF_R1, EF.RE);
// test kaynağıyla bağımsız denetim: v_t = 1 V uygula, akımları topla
const EF_IT = (() => {
  const vt = 1;
  const ib = vt / (EF.RS + EF.RPI); // beyz akımı (beyzden dışarı, emetörden giren yönde)
  return vt / EF.RE + ib * (EF.BETA + 1);
})();
// AKGK örneği
const CV = { VS: 10, R1: 2000, R2: 3000, r: 5000 };
const CV_I1oc = CV.VS / (CV.R1 + CV.R2 + CV.r);
const CV_VOC = CV_I1oc * (CV.R2 + CV.r);
const CV_ISC = (CV.VS / CV.R1) * (1 + CV.r / CV.R2);
const CV_RTH = CV_VOC / CV_ISC;
const CV_RTH2 = (CV.R1 * CV.R2) / (CV.R1 + CV.R2 + CV.r);

// ================================================================ 29.2 iki kapılı
const T = { V1: 12, RA: 1000, RB: 2000, RC: 3000 };
const z11 = T.RA + T.RC;
const z22 = T.RB + T.RC;
const z12 = T.RC;
const z21 = T.RC;
const dz = z11 * z22 - z12 * z21;
const h11 = T.RA + par(T.RB, T.RC);
const h12 = T.RC / (T.RB + T.RC);
const h21 = -T.RC / (T.RB + T.RC);
const h22 = 1 / (T.RB + T.RC);
const Ap = z11 / z21;
const Bp = dz / z21;
const Cp = 1 / z21;
const Dp = z22 / z21;
const I1o = T.V1 / z11;
const V2o = I1o * z21;
const I1s = T.V1 / h11;
const I2s = I1s * h21;
const ATOT = Ap * Ap + Bp * Cp;
const V3 = T.V1 / ATOT;
const ZL1 = z11; // ikinci katın açık çıkışlı giriş direnci
const V2c = (T.V1 * z21 * ZL1) / (z11 * (z22 + ZL1) - z12 * z21);
const RL = 6000;
const ZIN6 = z11 - (z12 * z21) / (z22 + RL);
const ZIN6b = T.RA + par(T.RC, T.RB + RL);
const GV6 = (z21 * RL) / (z11 * (z22 + RL) - z12 * z21);
const GV6b = (par(T.RC, T.RB + RL) / (T.RA + par(T.RC, T.RB + RL))) * (RL / (T.RB + RL));
// ölçümden T ağı çıkarma
const M2 = { RA: 2000, RB: 6000, RC: 3000, V1: 10 };
const M2_I1o = M2.V1 / (M2.RA + M2.RC);
const M2_V2o = M2_I1o * M2.RC;
const M2_h11 = M2.RA + par(M2.RB, M2.RC);
const M2_I1s = M2.V1 / M2_h11;
const M2_I2s = -M2_I1s * (M2.RC / (M2.RB + M2.RC));
const M2_z11 = M2.V1 / M2_I1o;
const M2_z21 = M2_V2o / M2_I1o;
const M2_RApred = M2_z11 - M2_z21;
const M2_RBpred = 1 / (1 / (M2.V1 / M2_I1s - M2_RApred) - 1 / M2_z21);
// eşlenmiş T zayıflatıcı
const PAD = { R0: 600, K: 2 };
const PAD_RA = (PAD.R0 * (PAD.K - 1)) / (PAD.K + 1);
const PAD_RC = (2 * PAD.R0 * PAD.K) / (PAD.K * PAD.K - 1);
const PAD_ZIN = PAD_RA + par(PAD_RC, PAD_RA + PAD.R0);
const PAD_GAIN = (par(PAD_RC, PAD_RA + PAD.R0) / PAD_ZIN) * (PAD.R0 / (PAD_RA + PAD.R0));

// ================================================================ 29.3 üç faz
const VF230 = 230;
const VH230 = SQ3 * VF230;
const VFL = 5 / Math.SQRT2;
const VHL = SQ3 * VFL;
const VHL_ph = cabs(csub(polar(VFL, 0), polar(VFL, -120)));
const PW = { VH: 400, I: 16, pf: 0.85 };
const PW_P = SQ3 * PW.VH * PW.I * PW.pf;
const PW_S = SQ3 * PW.VH * PW.I;
const PW_Q = PW_S * Math.sqrt(1 - PW.pf * PW.pf);
const PW_P2 = 3 * (PW.VH / SQ3) * PW.I * PW.pf;
const DL = { VH: 400, Z: 30 };
const DL_If = DL.VH / DL.Z;
const DL_Ih = SQ3 * DL_If;
const DL_IhY = DL.VH / SQ3 / (DL.Z / 3);
const UN = { RA: 500, R: 1000 };
const UN_IN = (VFL / UN.RA - VFL / UN.R) * 1000; // mA
const UN_INph = cabs(cadd(cadd(cdiv(polar(VFL, 0), cx(UN.RA)), cdiv(polar(VFL, -120), cx(UN.R))), cdiv(polar(VFL, 120), cx(UN.R)))) * 1000;
const NB = { VF: 230, RA: 50, R: 100 };
const NB_YA = 1 / NB.RA;
const NB_YB = 1 / NB.R;
const NB_VA = polar(NB.VF, 0);
const NB_VB = polar(NB.VF, -120);
const NB_VC = polar(NB.VF, 120);
const NB_VN = cdiv(cadd(cadd(cmul(NB_VA, cx(NB_YA)), cmul(NB_VB, cx(NB_YB))), cmul(NB_VC, cx(NB_YB))), cx(NB_YA + 2 * NB_YB));
const NB_VAN = cabs(csub(NB_VA, NB_VN));
const NB_VBN = cabs(csub(NB_VB, NB_VN));
const NB_VNN = cabs(NB_VN);
const W50 = 2 * Math.PI * 50;
const PS = { C: 1e-6 };
const PS_R = SQ3 / (W50 * PS.C);
const PS_phase = (-2 * Math.atan(W50 * PS_R * PS.C) * 180) / Math.PI;
const TW = { VH: 400, I: 10, phi: 30 };
const rad = (d) => (d * Math.PI) / 180;
const TW_W1 = TW.VH * TW.I * Math.cos(rad(30 - TW.phi));
const TW_W2 = TW.VH * TW.I * Math.cos(rad(30 + TW.phi));
const TW_P = SQ3 * TW.VH * TW.I * Math.cos(rad(TW.phi));
const TW_phi = (Math.atan((SQ3 * (TW_W1 - TW_W2)) / (TW_W1 + TW_W2)) * 180) / Math.PI;
const RLY = { VH: 400, R: 30, X: 40 };
const RLY_Z = Math.hypot(RLY.R, RLY.X);
const RLY_I = RLY.VH / SQ3 / RLY_Z;
const RLY_pf = RLY.R / RLY_Z;
const RLY_P = SQ3 * RLY.VH * RLY_I * RLY_pf;
const RLY_P2 = 3 * RLY_I * RLY_I * RLY.R;

// ================================================================ 29.4 bağlaşımlı bobinler
const CB = { L1: 0.05, L2: 0.018, k: 0.6 };
const CB_M = CB.k * Math.sqrt(CB.L1 * CB.L2);
const CB_LA = CB.L1 + CB.L2 + 2 * CB_M;
const CB_LO = CB.L1 + CB.L2 - 2 * CB_M;
const TR = { V: 12, L1: 2, L2: 0.5, M: 1 };
const TR_I1 = TR.V / (W50 * TR.L1);
const TR_V2 = W50 * TR.M * TR_I1;
const TR_IA = TR.V / (W50 * (TR.L1 + TR.L2 + 2 * TR.M));
const TR_IO = TR.V / (W50 * (TR.L1 + TR.L2 - 2 * TR.M));
const TR_LA = TR.V / (W50 * TR_IA);
const TR_LO = TR.V / (W50 * TR_IO);
const TR_M = (TR_LA - TR_LO) / 4;
// yüklü sekonder
const RF = { w: 1000, L1: 0.01, L2: 0.04, M: 0.015, RL: 30, V: 10 };
const RF_Z1 = cx(0, RF.w * RF.L1);
const RF_Z2 = cx(RF.RL, RF.w * RF.L2);
const RF_ZM = cx(0, RF.w * RF.M);
const RF_ZIN = cadd(RF_Z1, cdiv(cx(RF.w * RF.M * RF.w * RF.M), RF_Z2));
// bağımsız: çevre denklemleri (Cramer) — [Z1, −ZM; −ZM, Z2]·[I1; I2] = [V; 0], I2 yükten noktasız uca dönen akım
const RF_det = csub(cmul(RF_Z1, RF_Z2), cmul(RF_ZM, RF_ZM));
const RF_I1c = cdiv(cmul(cx(RF.V), RF_Z2), RF_det);
const RF_ZINb = cdiv(cx(RF.V), RF_I1c);
const RF_I1 = RF.V / cabs(RF_ZIN);
const RF_I2 = (RF.w * RF.M * RF_I1) / cabs(RF_Z2);
const RF_PL = RF_I2 * RF_I2 * RF.RL;
const RF_Pin = RF_I1 * RF_I1 * RF_ZIN.re;
const RF_k = RF.M / Math.sqrt(RF.L1 * RF.L2);
// kısa devre deneyinden k
const SC = { L1: 2, Lsc: 0.08, L2: 0.5 };
const SC_k = Math.sqrt(1 - SC.Lsc / SC.L1);
const SC_M = SC_k * Math.sqrt(SC.L1 * SC.L2);
const SC_Lsc2 = SC.L1 - (SC_M * SC_M) / SC.L2;
// rezonanslı bağlaşım
const WP = { L: 24e-6, f: 100e3, k: 0.1 };
const WP_w = 2 * Math.PI * WP.f;
const WP_C = 1 / (WP_w * WP_w * WP.L);
const WP_M = WP.k * WP.L;
const WP_XM = WP_w * WP_M;
const WP_fchk = 1 / (2 * Math.PI * Math.sqrt(WP.L * WP_C));

// ================================================================ 29.5 süzgeç
const F = { R: 200, L: 1, r: 10, C: 10e-6 };
const f0 = 1 / (2 * Math.PI * Math.sqrt(F.L * F.C));
const w0 = 2 * Math.PI * f0;
const Qn = Math.sqrt(F.L / F.C) / (F.R + F.r);
const BWn = f0 / Qn;
const BWn2 = (F.R + F.r) / (2 * Math.PI * F.L);
const f1 = f0 * (Math.sqrt(1 + 1 / (4 * Qn * Qn)) - 1 / (2 * Qn));
const f2 = f0 * (Math.sqrt(1 + 1 / (4 * Qn * Qn)) + 1 / (2 * Qn));
const DEPTH = F.r / (F.R + F.r);
const DEPTHdB = 20 * Math.log10(DEPTH);
const Hbs = (f, C = F.C, L = F.L) => {
  const w = 2 * Math.PI * f;
  const zlc = cx(F.r, w * L - 1 / (w * C));
  return cabs(cdiv(zlc, cadd(cx(F.R), zlc)));
};
const Hbp = (f) => {
  const w = 2 * Math.PI * f;
  const zlc = cx(F.r, w * F.L - 1 / (w * F.C));
  return cdiv(cx(F.R), cadd(cx(F.R), zlc));
};
const H20 = Hbs(20);
const H20b = cabs(csub(cx(1), Hbp(20)));
const H0 = Hbs(f0);
const BPQ = { f0: 2000, Q: 8 };
const BPQ_BW = BPQ.f0 / BPQ.Q;
const BPD = { f0: 1000, BW: 100, R: 100 };
const BPD_L = BPD.R / (2 * Math.PI * BPD.BW);
const BPD_C = 1 / ((2 * Math.PI * BPD.f0) ** 2 * BPD_L);
const BPD_Q = Math.sqrt(BPD_L / BPD_C) / BPD.R;
const SCL = { R: 600, f: 1000 };
const SCL_km = SCL.R;
const SCL_kf = 2 * Math.PI * SCL.f;
const SCL_L = SCL_km / SCL_kf;
const SCL_C = 1 / (SCL_km * SCL_kf);
const SCL_f = 1 / (2 * Math.PI * Math.sqrt(SCL_L * SCL_C));
const NH = { f0: 50, BW: 10, R1: 1000, R2: 100 };
const NH_L1 = NH.R1 / (2 * Math.PI * NH.BW);
const NH_L2 = NH.R2 / (2 * Math.PI * NH.BW);
const NH_C2 = 1 / ((2 * Math.PI * NH.f0) ** 2 * NH_L2);
const NH_Q = Math.sqrt(NH_L2 / NH_C2) / NH.R2;
const TOL = 1.05;
const f0tol = f0 / Math.sqrt(TOL);
const dfrel = (f0tol / f0 - 1) * 100;
const Htol = Hbs(f0, F.C * TOL);

export default {
  level: 29,
  lessons: [
    // ------------------------------------------------------------------ 29.1
    {
      id: 'l29-bagimli',
      intro: [
        { h: 'Bağımlı (kontrollü) kaynak' },
        { p: 'Bağımsız kaynağın değeri devreden etkilenmez; **bağımlı kaynağın** değeri ise devredeki başka bir gerilim ya da akımla orantılıdır. Transistörün ve op-amp’in doğrusal modeli tam olarak budur, bu yüzden elektronik devre analizi bağımlı kaynaklı devre analizidir.' },
        { table: { head: ['Tür', 'Bağıntı', 'Tipik gerçekleme'], rows: [['GKGK (gerilim kontrollü gerilim kaynağı)', 'v = μ·v_x', 'Op-amp yükselteç'], ['AKAK (akım kontrollü akım kaynağı)', 'i = β·i_x', 'BJT: i_c = β·i_b'], ['GKAK (gerilim kontrollü akım kaynağı)', 'i = g_m·v_x', 'MOSFET / BJT küçük sinyal modeli'], ['AKGK (akım kontrollü gerilim kaynağı)', 'v = r·i_x', 'Geçiş direnci (transimpedans) yükselteci']] } },
        { p: 'Düğüm ve çevre yöntemleri aynen geçerlidir; yalnız bağımlı kaynağın **kontrol bağıntısı** ek denklem olarak yazılır. Süperpozisyonda ve Thevenin direncini bulurken **yalnız bağımsız kaynaklar sıfırlanır** (gerilim kaynağı kısa devre, akım kaynağı açık devre); bağımlı kaynak devrenin bir özelliği olarak yerinde kalır.' },
        { h: 'Thevenin direncini bulmanın iki yolu' },
        { formula: '1)  R_th = V_ad / I_kd\n2)  bağımsız kaynaklar sıfır, uçlara V_t:  R_th = V_t / I_t', where: 'V_ad: açık devre gerilimi, I_kd: kısa devre akımı, I_t: test kaynağının + ucundan devreye **giren** akım. Hiç bağımsız kaynak yoksa V_ad = I_kd = 0 (0/0); tek yol test kaynağıdır.' },
        { p: `Dersin devresinde V_s = 3 V, R₁ = 2 kΩ üzerinden a düğümünü besler; evirici op-amp (K = R_f/R_g = 1) çıkışında −K·v_a üretir ve R₃ = 5 kΩ bu çıkışı a’ya geri bağlar. R₃’ün uçları arasındaki gerilim (1 + K)·v_a olduğundan a düğümünde KAY:` },
        { formula: 'G_th = 1/R₁ + 1/R_g + (1 + K)/R₃', where: `Sayılarla 0,5 + 0,1 + 0,4 = 1 mS → R_th = ${fmt(RTH1, 0)} Ω. Kısa devrede v_a = 0 olduğundan bağımlı kaynak susar: I_kd = V_s/R₁ = ${fmt(ISC1 * 1000, 1)} mA, V_ad = ${fmt(VOC1, 1)} V.` },
        { box: 'mistake', text: `Bağımlı kaynağı da “sıfırlayıp” dirençleri paralel toplamak: R₁ ‖ R_g ‖ R₃ = ${fmt(RWRONG, 0)} Ω bulunur, doğrusu ${fmt(RTH1, 0)} Ω’dur. Bağımlı kaynak eşdeğer direnci küçültebilir, büyütebilir, hatta negatif yapabilir.` },
        { box: 'tip', title: 'Miller etkisi', text: 'Kazancı −K olan yükseltecin girişi ile çıkışı arasındaki Z, girişten **Z/(1 + K)** olarak görünür. Sağlama için iki uç durumu dene: K = 0’da sonuç dirençlerin paralel eşdeğerine iner; K → ∞’da R_th → 0.' },
        { recap: ['Yalnız bağımsız kaynaklar sıfırlanır.', 'R_th = V_ad/I_kd ya da V_t/I_t.', 'Kısa devre deneyinde kontrol büyüklüğü sıfırlanıyorsa bağımlı kaynak susar; her devrede böyle değildir.', 'Negatif R_th, devrenin güç verdiğini gösterir (osilatörlerin ilkesi).'] },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Thevenin direnci bulunurken bağımsız kaynaklar sıfırlanır ama bağımlı kaynaklar neden yerinde bırakılır? Açıkla.',
          solution: [
            'Bağımsız kaynağı sıfırlamak “dış uyarıyı kapat, devrenin kendi tepkisine bak” demektir; R_th tam olarak bu iç tepkidir.',
            'Bağımlı kaynak bir dış uyarı değildir: transistörün ya da op-amp’in nasıl çalıştığının (i_c = β·i_b, v_o = −K·v_a) tarifidir. Kontrol büyüklüğü sıfırdan farklı olduğu sürece kaynak da değer üretir.',
            'Onu sıfırlamak, ölçüm yaparken yükselteci devreden söküp atmak olur; bulunan direnç gerçek devreye ait olmaz.',
            'Değerlendirmede beklenen ana noktalar: (1) yalnız bağımsız kaynaklar sıfırlanır, (2) bağımlı kaynak devrenin bir özelliğidir, (3) aksi hâlde R_th yanlış çıkar (bu derste 1250 Ω yerine 1000 Ω doğru).',
          ],
          answer: 'Bağımlı kaynak bir uyarı değil, devrenin (yükseltecin) davranışının parçasıdır; sıfırlanırsa başka bir devrenin direnci bulunur.',
        },
        {
          kind: 'hesap', diff: 1,
          q: `Bir devrenin a–b uçlarında açık devre gerilimi ${fmt(Q1V, 1)} V, kısa devre akımı ${fmt(Q1I * 1000, 1)} mA ölçülüyor. Thevenin eşdeğerini yaz.`,
          given: [`V_ad = ${fmt(Q1V, 1)} V`, `I_kd = ${fmt(Q1I * 1000, 1)} mA`],
          hint: 'V_th ve R_th iki ölçümden doğrudan çıkar.',
          solution: [
            `V_th = V_ad = ${fmt(Q1V, 1)} V.`,
            `R_th = V_ad / I_kd = ${fmt(Q1V, 1)} V / ${fmt(Q1I * 1000, 1)} mA = ${fmt(Q1R / 1000, 1)} kΩ.`,
            'Bu yol devrenin içinde bağımlı kaynak olsa da geçerlidir; iki ölçüm de bağımlı kaynak yerindeyken yapılır.',
          ],
          answer: `${fmt(Q1V, 1)} V ile seri ${fmt(Q1R / 1000, 1)} kΩ`,
          verify: [[Q1R, 3000, 0.001]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Dersin devresinde (V_s = 3 V, R₁ = 2 kΩ, R_g = R_f = 10 kΩ, R₃ = 5 kΩ, v_o = −K·v_a) a–toprak uçlarından görülen R_th, I_kd ve V_ad nedir? Bağımlı kaynak yok sayılsaydı hangi (yanlış) değer bulunurdu?',
          given: ['K = R_f / R_g', 'Op-amp’in − girişi sanal toprak', 'R₃, op-amp çıkışını a düğümüne bağlar'],
          hint: 'a düğümünde KAY yaz; R₃’ün uçları arasında v_a − (−K·v_a) vardır.',
          solution: [
            'K = 10 kΩ / 10 kΩ = 1.',
            `G_th = 1/R₁ + 1/R_g + (1 + K)/R₃ = 0,5 + 0,1 + 0,4 = 1 mS → R_th = ${fmt(RTH1, 0)} Ω.`,
            `Kısa devrede v_a = 0 → bağımlı kaynak 0 V üretir; I_kd = V_s/R₁ = ${fmt(ISC1 * 1000, 1)} mA.`,
            `V_ad = I_kd·R_th = ${fmt(ISC1 * 1000, 1)} mA × ${fmt(RTH1 / 1000, 0)} kΩ = ${fmt(VOC1, 1)} V (op-amp çıkışı ${fmtS(-VOC1, 1)} V).`,
            `Yanlış yol: R₁ ‖ R_g ‖ R₃ = 1/(0,5 + 0,1 + 0,2 mS) = ${fmt(RWRONG, 0)} Ω.`,
          ],
          answer: `R_th = ${fmt(RTH1, 0)} Ω, I_kd = ${fmt(ISC1 * 1000, 1)} mA, V_ad = ${fmt(VOC1, 1)} V; yanlış değer ${fmt(RWRONG, 0)} Ω`,
          verify: [[RTH1, 1000, 0.001], [RWRONG, 1250, 0.001], [VOC1, 1.5, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Aynı devrede yalnız R_f = 30 kΩ yapılırsa (K = 3) R_th ve V_ad ne olur? I_kd neden değişmez?',
          given: ['V_s = 3 V, R₁ = 2 kΩ, R_g = 10 kΩ, R₃ = 5 kΩ', 'R_f = 30 kΩ'],
          solution: [
            'K = 30/10 = 3.',
            `G_th = 0,5 + 0,1 + (1 + 3)/5 = 0,5 + 0,1 + 0,8 = 1,4 mS → R_th = ${fmt(RTH3, 1)} Ω.`,
            `Kısa devrede v_a = 0, bağımlı kaynak yine susar: I_kd = ${fmt(ISC1 * 1000, 1)} mA (K’dan bağımsız).`,
            `V_ad = I_kd·R_th = 1,5 mA × ${fmt(RTH3, 1)} Ω = ${fmt(VOC3, 3)} V.`,
            'Yorum: kazanç, Norton akımına dokunmadan yalnız iç direnci (ve onunla V_ad’yi) ayarlıyor.',
          ],
          answer: `R_th ≈ ${fmt(RTH3, 1)} Ω, V_ad ≈ ${fmt(VOC3, 3)} V, I_kd = 1,5 mA`,
          verify: [[RTH3, 1000 / 1.4, 0.001], [VOC3, 1.5 / 1.4, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'İki uçlu bir kutuda uçlar arasına R = 4 kΩ ve uç gerilimi v ile kontrol edilen, üst uca doğru g_m·v akım basan bir GKAK bağlı. g_m = 0,1 mS ve g_m = 0,5 mS için uçlardan görülen direnç nedir?',
          given: ['R = 4 kΩ', 'GKAK: i = g_m·v, akım üst uca doğru', 'Bağımsız kaynak yok'],
          hint: 'Bağımsız kaynak yok: test kaynağı kullan. Bağımlı kaynağın bastığı akım, test kaynağının vermesi gereken akımı azaltır.',
          solution: [
            'V_ad = I_kd = 0 olduğundan oran belirsiz; uçlara V_t uygula.',
            'R’den V_t/R akar; GKAK aynı düğüme g_m·V_t bastığı için I_t = V_t/R − g_m·V_t → G = 1/R − g_m.',
            `g_m = 0,1 mS: G = 0,25 − 0,1 = 0,15 mS → R_th = ${fmt(NR1 / 1000, 2)} kΩ.`,
            `g_m = 0,5 mS: G = 0,25 − 0,5 = −0,25 mS → R_th = ${fmtS(NR2 / 1000, 0)} kΩ.`,
            'Negatif direnç: uçlara gerilim uygulanınca kutu akımı geri iter, yani güç verir; enerjiyi bağımlı kaynağın beslemesi sağlar.',
          ],
          answer: `${fmt(NR1 / 1000, 2)} kΩ ve ${fmtS(NR2 / 1000, 0)} kΩ (negatif direnç)`,
          verify: [[NR1, 20000 / 3, 0.001], [NR2, -4000, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Dersin devresinde (R₁ = 2 kΩ, R_g = 10 kΩ, R₃ = 5 kΩ) R_th’yi 625 Ω yapmak için R_f kaç olmalı?',
          given: ['G_th = 1/R₁ + 1/R_g + (1 + K)/R₃', 'K = R_f/R_g'],
          solution: [
            `İstenen G_th = 1/625 Ω = ${fmt(1000 / RT625, 1)} mS.`,
            `Sabit kısım 1/R₁ + 1/R_g = 0,6 mS; kalan (1 + K)/R₃ = ${fmt(1000 / RT625 - 0.6, 1)} mS.`,
            `1 + K = ${fmt(1000 / RT625 - 0.6, 1)} mS × 5 kΩ = ${fmt(1 + K625, 0)} → K = ${fmt(K625, 0)}.`,
            `R_f = K·R_g = ${fmt(RF625 / 1000, 0)} kΩ.`,
          ],
          answer: `R_f = ${fmt(RF625 / 1000, 0)} kΩ`,
          verify: [[RF625, 40000, 0.001], [1 / gth(RF625 / B.RG), RT625, 0.001]],
        },
        {
          kind: 'devre', diff: 3,
          q: 'Emetör izleyicinin küçük sinyal modeli: kaynak direnci R_s beyze bağlı, beyz–emetör arasında r_π, emetörden toprağa R_E; kolektör akımı β·i_b (AKAK). Emetörden görülen çıkış direncini (kaynak sıfırken) bul.',
          given: [`R_s = ${fmt(EF.RS / 1000, 0)} kΩ`, `r_π = ${fmt(EF.RPI / 1000, 1)} kΩ`, `β = ${EF.BETA}`, `R_E = ${fmt(EF.RE / 1000, 0)} kΩ`],
          hint: 'Emetöre V_t uygula. Beyz akımı R_s + r_π üzerinden akar; emetör düğümüne (β + 1)·i_b katılır.',
          solution: [
            'Kaynağı sıfırla (R_s’nin ucu toprak). Emetöre V_t uygula.',
            'i_b = −V_t/(R_s + r_π) (beyzden toprağa doğru akar); emetör akımı (β + 1)·i_b büyüklüğündedir ve test kaynağından çekilir.',
            'I_t = V_t/R_E + (β + 1)·V_t/(R_s + r_π) → R_çıkış = R_E ‖ (R_s + r_π)/(β + 1).',
            `(R_s + r_π)/(β + 1) = 3500/101 = ${fmt(EF_R1, 2)} Ω; ${fmt(EF.RE, 0)} Ω ile paralel: ${fmt(EF_ROUT, 2)} Ω.`,
            'Yorum: dirençlerden hiçbiri 33 Ω’a yakın değil; değeri akım kazancı belirledi. Emetör izleyici bu yüzden iyi bir tampondur.',
          ],
          answer: `R_çıkış ≈ ${fmt(EF_ROUT, 1)} Ω`,
          verify: [[EF_ROUT, 1 / EF_IT, 0.001]],
        },
        {
          kind: 'devre', diff: 3,
          q: 'V_s = 10 V, R₁ = 2 kΩ üzerinden a düğümünü besliyor. a’dan toprağa R₂ = 3 kΩ ile seri bir AKGK var: değeri v = r·i₁ (r = 5 kΩ, i₁: R₁’den a’ya akan akım, + ucu R₂ tarafında). a–toprak Thevenin eşdeğerini iki yoldan bul.',
          given: ['V_s = 10 V, R₁ = 2 kΩ, R₂ = 3 kΩ', 'AKGK: v = r·i₁, r = 5 kΩ (5 V/mA)'],
          hint: 'Açık devrede i₁ hem R₁’den hem R₂ kolundan geçer. Kısa devrede i₁ = V_s/R₁ ama bağımlı kaynak susmaz.',
          solution: [
            `Açık devre: V_s − i₁R₁ = i₁R₂ + r·i₁ → i₁ = V_s/(R₁ + R₂ + r) = ${fmt(CV_I1oc * 1000, 1)} mA; V_ad = i₁(R₂ + r) = ${fmt(CV_VOC, 1)} V.`,
            `Kısa devre: v_a = 0 → i₁ = V_s/R₁ = 5 mA. R₂ kolunda 0 = i₂R₂ + r·i₁ → i₂ = −r·i₁/R₂; I_kd = i₁ − i₂ = i₁(1 + r/R₂) = ${fmt(CV_ISC * 1000, 2)} mA.`,
            `R_th = V_ad/I_kd = ${fmt(CV_VOC, 1)} V / ${fmt(CV_ISC * 1000, 2)} mA = ${fmt(CV_RTH, 0)} Ω.`,
            `Test kaynağıyla (V_s = 0): i₁ = −V_t/R₁, I_t = V_t/R₁ + (V_t + r·V_t/R₁)/R₂ → R_th = R₁R₂/(R₁ + R₂ + r) = 6/10 kΩ = ${fmt(CV_RTH2, 0)} Ω: aynı.`,
            'Dikkat: burada kısa devre deneyinde bağımlı kaynak susmadı, çünkü kontrol büyüklüğü uç gerilimi değil, R₁ akımıdır.',
          ],
          answer: `V_th = ${fmt(CV_VOC, 1)} V, R_th = ${fmt(CV_RTH, 0)} Ω`,
          verify: [[CV_RTH, CV_RTH2, 0.001], [CV_VOC, 8, 0.001]],
        },
        {
          kind: 'turetme', diff: 3,
          q: 'Göster ki: kazancı −K olan ideal bir gerilim yükseltecinin girişi ile çıkışı arasına bağlanan Z empedansı, girişten bakınca Z/(1 + K), çıkıştan bakınca Z·K/(1 + K) olarak görünür (Miller teoremi). Sonucu bu dersin R₃ terimiyle ilişkilendir.',
          hint: 'Z’den geçen akımı önce giriş, sonra çıkış gerilimi cinsinden yaz.',
          solution: [
            'Giriş gerilimi v₁, çıkış v₂ = −K·v₁. Z’den girişten çıkışa akan akım: i = (v₁ − v₂)/Z = v₁(1 + K)/Z.',
            'Girişten görülen empedans Z₁ = v₁/i = Z/(1 + K). Yani Z, girişte (1 + K) kat küçük bir empedans gibi davranır.',
            'Çıkış tarafında akım çıkış düğümüne girer: −i = (v₂ − v₁)/Z = v₂(1 + 1/K)/Z → Z₂ = v₂/(−i) = Z·K/(1 + K). K ≫ 1 için Z₂ ≈ Z.',
            'Bu derste R₃ tam bu konumdadır: a düğümüne (1 + K)/R₃ iletkenlik ekler, yani R₃/(1 + K) gibi görünür. K = 1 için 5 kΩ → 2,5 kΩ.',
            'Kapasite için Z = 1/(jωC) → girişte C·(1 + K): yükselteçlerin bant genişliğini sınırlayan Miller sığası budur.',
          ],
          answer: 'Z₁ = Z/(1 + K), Z₂ = Z·K/(1 + K); dersin devresinde R₃ → R₃/(1 + K).',
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Yalnız dirençler ve bağımlı kaynaklar içeren (hiç bağımsız kaynak olmayan) bir devrenin Thevenin eşdeğeri nedir ve neden V_ad/I_kd yöntemiyle bulunamaz?',
          solution: [
            'Devreyi uyaracak bağımsız kaynak yoksa tüm gerilim ve akımlar sıfırdır: V_ad = 0, I_kd = 0.',
            'R_th = V_ad/I_kd = 0/0 belirsizdir; oran tanımsız kalır.',
            'Thevenin eşdeğeri yalnız bir dirençtir (V_th = 0). Bu direnç, uçlara dışarıdan V_t uygulanıp devreye giren I_t bulunarak elde edilir: R_th = V_t/I_t.',
            'Beklenen noktalar: V_th = 0, 0/0 belirsizliği, test kaynağı yöntemi; R_th negatif de çıkabilir.',
          ],
          answer: 'V_th = 0; eşdeğer yalnız R_th’dir ve test kaynağıyla (V_t/I_t) bulunur, çünkü V_ad/I_kd = 0/0.',
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Dersin devresindeki test kaynağı deneyinde (V_s = 0) V_t = 1 V uygulanıyor ve test ampermetresi −1,00 mA gösteriyor. Bir öğrenci “devrenin direnci −1 kΩ, yani negatif direnç” diyor. Bu ölçümü yorumla; öğrencinin vardığı sonuç doğru mu?',
          solution: [
            'R_th = V_t/I_t formülünde I_t, test kaynağının + ucundan çıkıp devreye **giren** akımdır.',
            'Ampermetrenin işareti, akımın onun hangi ucundan girdiğine bağlıdır. Ampermetre ters bağlıysa (akım − ucundan giriyorsa) doğru yönlü bir akımı eksi gösterir.',
            'Bu derste I_t ampermetresi tam böyle bağlıdır ve hesap G_th = 1 mS (R_th = 1 kΩ) verir: büyüklük 1 mA ile uyumlu.',
            'Sonucun gerçekten negatif direnç olup olmadığını anlamak için akımın yönü devre üzerinde izlenmeli: test kaynağı güç veriyor mu (pozitif direnç) yoksa güç mü alıyor (negatif direnç)?',
            'Beklenen noktalar: akım yönü tanımı, ampermetre polaritesi, hesapla karşılaştırma; negatif direnç ancak kaynak güç **alıyorsa** söz konusudur.',
          ],
          answer: 'Hayır; eksi işaret ampermetrenin ters bağlanmasından gelir. Akım devreye giriyor, R_th = +1 kΩ.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Dersin devresinde (V_s = 3 V, R₁ = 2 kΩ, R_g = 10 kΩ, R₃ = 5 kΩ, op-amp ±12 V ile beslenip çıkışı en çok ≈ ±10 V’a çıkabiliyor) yalnız R_f değiştirerek a–toprak çıkış direncini 250 Ω’a indir. R_f’yi seç, açık devrede op-amp’in doymadığını denetle ve tasarımı gerekçelendir.',
          given: ['Hedef R_th = 250 Ω', 'Op-amp çıkış sınırı ≈ ±10 V'],
          solution: [
            `Hedef G_th = 1/250 Ω = 4 mS. Sabit kısım 0,6 mS → (1 + K)/R₃ = 3,4 mS → 1 + K = 17 → K = ${fmt(K250, 0)}.`,
            `R_f = K·R_g = ${fmt(RF250 / 1000, 0)} kΩ (160 kΩ, E24 serisinde standart bir değerdir).`,
            `Denetim: I_kd = 1,5 mA (değişmez) → V_ad = 1,5 mA × 250 Ω = ${fmt(VOC250, 3)} V; op-amp çıkışı −K·v_a = ${fmtS(VO250, 1)} V, ±10 V sınırının içinde: model geçerli.`,
            'Gerekçe: hiçbir direnç 250 Ω’a yakın değildir; düşük çıkış direnci kazançla (geri beslemeyle) elde edildi. Daha düşük bir R_th istenirse K büyür ve çıkış daha büyük V_ad’de doyar; o zaman R₃ küçültülmeli ya da V_s düşürülmelidir.',
            'Değerlendirme: K’nın doğru bulunması, R_f, doyma denetimi ve sınırların tartışılması.',
          ],
          answer: `R_f = ${fmt(RF250 / 1000, 0)} kΩ (K = ${fmt(K250, 0)}); V_ad ≈ ${fmt(VOC250, 3)} V, op-amp çıkışı ≈ ${fmtS(VO250, 0)} V, doyma yok.`,
          verify: [[1 / gth(K250), RT250, 0.001], [RF250, 160000, 0.001]],
        },
      ],
    },
    // ------------------------------------------------------------------ 29.2
    {
      id: 'l29-ikikapili',
      intro: [
        { h: 'İki kapılı devre' },
        { p: 'Bir giriş (V₁, I₁) ve bir çıkış (V₂, I₂) kapısı olan doğrusal devre, içi ne olursa olsun dört parametreyle tanımlanır. Akımlar **her iki kapıda da devreye giren yönde** pozitif alınır. Hangi iki büyüklüğün bağımsız seçildiğine göre farklı parametre takımları vardır.' },
        { table: { head: ['Takım', 'Denklemler', 'Ölçüm koşulu'], rows: [['z (empedans)', 'V₁ = z₁₁I₁ + z₁₂I₂;  V₂ = z₂₁I₁ + z₂₂I₂', 'karşı kapı açık (I = 0)'], ['y (admitans)', 'I₁ = y₁₁V₁ + y₁₂V₂;  I₂ = y₂₁V₁ + y₂₂V₂', 'karşı kapı kısa (V = 0)'], ['h (karma)', 'V₁ = h₁₁I₁ + h₁₂V₂;  I₂ = h₂₁I₁ + h₂₂V₂', 'h₁₁, h₂₁: çıkış kısa; h₁₂, h₂₂: giriş açık'], ['ABCD (iletim)', 'V₁ = A·V₂ − B·I₂;  I₁ = C·V₂ − D·I₂', 'A, C: çıkış açık; B, D: çıkış kısa']] } },
        { h: 'T ağının parametreleri' },
        { formula: 'z₁₁ = R_a + R_c   z₂₂ = R_b + R_c   z₁₂ = z₂₁ = R_c\nh₁₁ = R_a + R_b ‖ R_c   h₂₁ = −R_c/(R_b + R_c)\nA = 1 + R_a/R_c   B = R_a + R_b + R_aR_b/R_c   C = 1/R_c   D = 1 + R_b/R_c', where: `Dersin ağı (R_a = 1 kΩ, R_b = 2 kΩ, R_c = 3 kΩ): z₁₁ = 4 kΩ, z₂₁ = 3 kΩ, h₁₁ = ${fmt(h11 / 1000, 1)} kΩ, h₂₁ = ${fmtS(h21, 1)}, A = ${fmt(Ap, 3)}, B ≈ ${fmt(Bp / 1000, 3)} kΩ, C ≈ ${fmt(Cp * 1000, 3)} mS.` },
        { p: '**Karşılıklılık:** yalnız R, L, C ve bağlaşımlı bobin içeren devrelerde z₁₂ = z₂₁ (eşdeğer olarak AD − BC = 1, h₁₂ = −h₂₁). Ayrıca z₁₁ = z₂₂ ise devre **simetriktir**. Bağımlı kaynaklı devreler (transistör) genelde karşılıklı değildir.' },
        { h: 'Yük ve kaskad' },
        { formula: 'Z_giriş = z₁₁ − z₁₂z₂₁/(z₂₂ + Z_L)\n[ABCD]_top = [ABCD]₁ · [ABCD]₂  →  A_top = A₁A₂ + B₁C₂', where: 'Kaskadda bir katın çıkışı (V₂, −I₂) bir sonrakinin girişidir; bu yüzden iletim matrisleri çarpılır ve ikinci katın birinciyi yüklemesi otomatik hesaba girer.' },
        { box: 'mistake', text: `Kaskad kazancını tek tek açık devre oranlarının çarpımı sanmak: iki özdeş katta 12 × 0,75 × 0,75 = 6,75 V beklenir, gerçek çıkış ${fmt(V3, 0)} V’tur (A_top = A² + BC = ${fmt(ATOT, 0)}). Aradaki fark, ikinci katın birincinin çıkışını yüklemesidir.` },
        { box: 'tip', text: 'I₂’nin işaretine dikkat: çıkış kısa devre edildiğinde akım kapıdan **dışarı** çıkar, bu yüzden pasif bir ağda h₂₁ negatiftir ve |h₂₁| ≤ 1.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'z₁₁ parametresi hangi deneyle ölçülür ve fiziksel olarak neyi anlatır? z₂₁ ile farkını açıkla.',
          solution: [
            'z₁₁ = V₁/I₁ (I₂ = 0): çıkış kapısı açıkken girişten görülen empedanstır (açık devre giriş empedansı).',
            'z₂₁ = V₂/I₁ (I₂ = 0): aynı deneyde girişe verilen akımın çıkışta oluşturduğu gerilimdir (açık devre geçiş empedansı).',
            'İkisi de tek bir deneyle (çıkış açık, girişe kaynak) ölçülür; z₁₁ “kendi” kapısını, z₂₁ kapılar arası aktarımı anlatır.',
          ],
          answer: 'Çıkış açıkken V₁/I₁ ölçülür; z₁₁ giriş empedansıdır, z₂₁ ise girişten çıkışa geçişi (V₂/I₁) anlatır.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'R_a = 1 kΩ, R_b = 2 kΩ, R_c = 3 kΩ olan T ağının z parametrelerini bul ve karşılıklı ve simetrik olup olmadığını söyle.',
          given: ['R_a = 1 kΩ (giriş kolu)', 'R_b = 2 kΩ (çıkış kolu)', 'R_c = 3 kΩ (ortak kol)'],
          solution: [
            `Çıkış açık: I₁, R_a ve R_c’den geçer → z₁₁ = R_a + R_c = ${fmt(z11 / 1000, 0)} kΩ; V₂ = I₁R_c → z₂₁ = ${fmt(z21 / 1000, 0)} kΩ.`,
            `Giriş açık: z₂₂ = R_b + R_c = ${fmt(z22 / 1000, 0)} kΩ; z₁₂ = R_c = ${fmt(z12 / 1000, 0)} kΩ.`,
            'z₁₂ = z₂₁ → karşılıklı; z₁₁ ≠ z₂₂ → simetrik değil.',
          ],
          answer: `z₁₁ = ${fmt(z11 / 1000, 0)} kΩ, z₂₂ = ${fmt(z22 / 1000, 0)} kΩ, z₁₂ = z₂₁ = ${fmt(z21 / 1000, 0)} kΩ; karşılıklı, simetrik değil`,
          verify: [[z22, 5000, 0.001], [z11, 4000, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Aynı T ağının h parametrelerini (h₁₁, h₁₂, h₂₁, h₂₂) eleman değerlerinden bul; sonucu z parametrelerinden dönüşümle doğrula.',
          given: ['R_a = 1 kΩ, R_b = 2 kΩ, R_c = 3 kΩ', 'Dönüşüm: h₁₁ = Δz/z₂₂, h₂₁ = −z₂₁/z₂₂, h₁₂ = z₁₂/z₂₂, h₂₂ = 1/z₂₂'],
          solution: [
            `Çıkış kısa: girişten R_a + R_b ‖ R_c = 1 + 1,2 = ${fmt(h11 / 1000, 1)} kΩ → h₁₁.`,
            `Akım bölücü: I₂ = −I₁·R_c/(R_b + R_c) → h₂₁ = ${fmtS(h21, 1)}.`,
            `Giriş açık: h₂₂ = 1/(R_b + R_c) = ${fmt(h22 * 1000, 1)} mS; V₁ = V₂·R_c/(R_b + R_c) → h₁₂ = ${fmt(h12, 1)}.`,
            `Dönüşümle: Δz = 4·5 − 3·3 = ${fmt(dz / 1e6, 0)} (kΩ)² → h₁₁ = 11/5 = 2,2 kΩ; h₂₁ = −3/5 = −0,6. Aynı. h₁₂ = −h₂₁: karşılıklılığın h biçimi.`,
          ],
          answer: `h₁₁ = ${fmt(h11 / 1000, 1)} kΩ, h₁₂ = ${fmt(h12, 1)}, h₂₁ = ${fmtS(h21, 1)}, h₂₂ = ${fmt(h22 * 1000, 1)} mS`,
          verify: [[h11, dz / z22, 0.001], [h21, -z21 / z22, 0.001], [h11, 2200, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Aynı T ağının ABCD parametrelerini bul ve AD − BC = 1 olduğunu sayıyla göster.',
          given: ['A = z₁₁/z₂₁, B = Δz/z₂₁, C = 1/z₂₁, D = z₂₂/z₂₁'],
          solution: [
            `A = 4/3 = ${fmt(Ap, 3)} (= 1 + R_a/R_c).`,
            `B = 11/3 kΩ = ${fmt(Bp / 1000, 3)} kΩ (= R_a + R_b + R_aR_b/R_c = 1 + 2 + 0,667).`,
            `C = 1/3 mS = ${fmt(Cp * 1000, 3)} mS; D = 5/3 = ${fmt(Dp, 3)}.`,
            `AD − BC = 20/9 − 11/9 = ${fmt(Ap * Dp - Bp * Cp, 3)}: devre karşılıklıdır.`,
          ],
          answer: `A = ${fmt(Ap, 3)}, B ≈ ${fmt(Bp / 1000, 3)} kΩ, C ≈ ${fmt(Cp * 1000, 3)} mS, D ≈ ${fmt(Dp, 3)}; AD − BC = 1`,
          verify: [[Ap, 1 + T.RA / T.RC, 0.001], [Bp, T.RA + T.RB + (T.RA * T.RB) / T.RC, 0.001], [Ap * Dp - Bp * Cp, 1, 0.001]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'T ağının girişine 12 V uygulanıyor. (a) Çıkış açıkken I₁ ve V₂, (b) çıkış kısa devreyken I₁ ve I₂ kaç olur?',
          given: ['V₁ = 12 V', 'R_a = 1 kΩ, R_b = 2 kΩ, R_c = 3 kΩ', 'I₂ devreye giren yönde pozitif'],
          solution: [
            `(a) I₁ = V₁/z₁₁ = 12/4 k = ${fmt(I1o * 1000, 0)} mA; V₂ = z₂₁·I₁ = ${fmt(V2o, 0)} V.`,
            `(b) I₁ = V₁/h₁₁ = 12/2,2 k = ${fmt(I1s * 1000, 3)} mA.`,
            `I₂ = h₂₁·I₁ = −0,6 × ${fmt(I1s * 1000, 3)} = ${fmtS(I2s * 1000, 3)} mA (akım kapıdan dışarı çıkıyor).`,
            `Aynı ölçümlerden A = V₁/V₂ = 12/9 = ${fmt(Ap, 3)} ve B = V₁/|I₂| ≈ ${fmt(T.V1 / Math.abs(I2s), 0)} Ω.`,
          ],
          answer: `(a) 3 mA, 9 V; (b) I₁ ≈ ${fmt(I1s * 1000, 2)} mA, I₂ ≈ ${fmtS(I2s * 1000, 2)} mA`,
          verify: [[V2o, 9, 0.001], [T.V1 / Math.abs(I2s), Bp, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'T ağının çıkışına R_L = 6 kΩ bağlanıyor. Girişten görülen direnci (a) z parametreleri formülüyle, (b) seri/paralel indirgemeyle bul.',
          given: ['R_L = 6 kΩ', 'z₁₁ = 4 kΩ, z₁₂ = z₂₁ = 3 kΩ, z₂₂ = 5 kΩ'],
          solution: [
            `(a) Z_giriş = z₁₁ − z₁₂z₂₁/(z₂₂ + R_L) = 4 − 9/11 = ${fmt(ZIN6 / 1000, 4)} kΩ.`,
            `(b) R_a + R_c ‖ (R_b + R_L) = 1 + 3 ‖ 8 = 1 + 24/11 = ${fmt(ZIN6b / 1000, 4)} kΩ.`,
            'İki yol aynı; parametreli formül, ağın içini bilmeden (yalnız ölçülen z’lerle) çalışır.',
          ],
          answer: `Z_giriş ≈ ${fmt(ZIN6 / 1000, 3)} kΩ`,
          verify: [[ZIN6, ZIN6b, 0.001]],
        },
        {
          kind: 'devre', diff: 3,
          q: 'Aynı yüklü ağda (R_L = 6 kΩ) gerilim kazancı V₂/V₁ nedir? z parametreleriyle ve gerilim bölücülerle ayrı ayrı hesapla; V₁ = 12 V için V₂ kaç volt?',
          given: ['V₂/V₁ = z₂₁Z_L / [z₁₁(z₂₂ + Z_L) − z₁₂z₂₁]'],
          solution: [
            `z ile: 3·6 / [4·11 − 9] = 18/35 = ${fmt(GV6, 4)}.`,
            `Bölücülerle: ortak düğüm V_c = V₁·(24/11)/(35/11) = V₁·24/35; V₂ = V_c·R_L/(R_b + R_L) = V₁·(24/35)(6/8) = ${fmt(GV6b, 4)}·V₁.`,
            `V₁ = 12 V → V₂ = ${fmt(GV6 * T.V1, 3)} V (açık devrede 9 V idi; yük gerilimi düşürdü).`,
          ],
          answer: `V₂/V₁ = 18/35 ≈ ${fmt(GV6, 3)}; V₂ ≈ ${fmt(GV6 * T.V1, 2)} V`,
          verify: [[GV6, GV6b, 0.001], [GV6, 18 / 35, 0.001]],
        },
        {
          kind: 'devre', diff: 3,
          q: 'İki özdeş T ağı (R_a = 1 kΩ, R_b = 2 kΩ, R_c = 3 kΩ) kaskad bağlanıyor, girişte 12 V, son çıkış açık. A_top’u bul; ara düğüm gerilimi V₂ ve çıkış V₃ kaç volt?',
          given: ['A = 4/3, B = 11/3 kΩ, C = 1/3 mS, D = 5/3', 'A_top = A₁A₂ + B₁C₂'],
          hint: 'Çıkış açık olduğundan V₁ = A_top·V₃.',
          solution: [
            `A_top = (4/3)² + (11/3)(1/3) = 16/9 + 11/9 = ${fmt(ATOT, 0)}.`,
            `V₃ = V₁/A_top = 12/3 = ${fmt(V3, 0)} V.`,
            `Ara düğüm: ikinci katın açık çıkışlı giriş direnci z₁₁ = 4 kΩ, birinci katın yükü olur. V₂ = V₁·z₂₁Z_L/[z₁₁(z₂₂ + Z_L) − z₁₂z₂₁] = 12·12/27 = ${fmt(V2c, 3)} V.`,
            `Sağlama: ikinci kat açık çıkışta bölücüdür, V₃ = V₂·R_c/(R_a + R_c) = ${fmt(V2c, 3)} × 0,75 = ${fmt(V2c * 0.75, 2)} V: aynı.`,
          ],
          answer: `A_top = ${fmt(ATOT, 0)}; V₂ ≈ ${fmt(V2c, 2)} V, V₃ = ${fmt(V3, 0)} V`,
          verify: [[V3, V2c * (T.RC / (T.RA + T.RC)), 0.001], [ATOT, 3, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'İçi bilinmeyen bir T ağında şu ölçümler yapılıyor: V₁ = 10 V; çıkış açıkken I₁ = 2 mA, V₂ = 6 V; çıkış kısayken I₁ = 2,5 mA, I₂ ≈ −0,833 mA. z₁₁, z₂₁, h₁₁, h₂₁ parametrelerini bul ve R_a, R_b, R_c değerlerini çıkar.',
          given: ['V₁ = 10 V', 'Açık: I₁ = 2 mA, V₂ = 6 V', 'Kısa: I₁ = 2,5 mA, I₂ ≈ −0,833 mA'],
          solution: [
            `z₁₁ = 10/2 mA = ${fmt(M2_z11 / 1000, 0)} kΩ; z₂₁ = 6/2 mA = ${fmt(M2_z21 / 1000, 0)} kΩ.`,
            `h₁₁ = 10/2,5 mA = ${fmt(M2_h11 / 1000, 0)} kΩ; h₂₁ = I₂/I₁ = ${fmtS(M2_I2s / M2_I1s, 3)}.`,
            `T ağı için R_c = z₂₁ = 3 kΩ, R_a = z₁₁ − R_c = ${fmt(M2_RApred / 1000, 0)} kΩ.`,
            `h₁₁ = R_a + R_b ‖ R_c → R_b ‖ 3k = 2 kΩ → R_b = ${fmt(M2_RBpred / 1000, 0)} kΩ. Sağlama: h₂₁ = −R_c/(R_b + R_c) = −3/9 = −0,333 ✓.`,
          ],
          answer: `z₁₁ = 5 kΩ, z₂₁ = 3 kΩ, h₁₁ = 4 kΩ, h₂₁ ≈ −0,333; R_a = 2 kΩ, R_b = 6 kΩ, R_c = 3 kΩ`,
          verify: [[M2_RBpred, M2.RB, 0.001], [M2_V2o, 6, 0.001], [M2_I2s * 1000, -0.8333, 0.001]],
        },
        {
          kind: 'turetme', diff: 3,
          q: 'Kaskad bağlı iki iki-kapılı için toplam iletim matrisinin [ABCD]₁·[ABCD]₂ olduğunu türet. Sonra özdeş iki T ağı için A_top = A² + BC sonucunun neden açık devre oranlarının çarpımı (A²) olmadığını açıkla.',
          hint: 'İletim denklemleri çıkış büyüklüklerini (V₂, −I₂) giriş büyüklüklerine bağlar.',
          solution: [
            'Bir katın iletim denklemi: [V₁; I₁] = [A B; C D]·[V₂; −I₂].',
            'Kaskadda birinci katın çıkışı ikinci katın girişidir: V₂⁽¹⁾ = V₁⁽²⁾ ve −I₂⁽¹⁾ = I₁⁽²⁾ (birincinin çıkışından çıkan akım ikinciye girer).',
            'Böylece [V₁⁽¹⁾; I₁⁽¹⁾] = T₁·[V₁⁽²⁾; I₁⁽²⁾] = T₁·T₂·[V₂⁽²⁾; −I₂⁽²⁾] → T_top = T₁T₂.',
            'Çarpımın sol üst elemanı A_top = A₁A₂ + B₁C₂. İkinci terim B₁C₂: birinci katın seri “direnci” B₁ ile ikinci katın çektiği akım C₂·V₃’ün etkisidir, yani **yükleme** terimidir.',
            'A² yalnız ikinci kat birinciden akım çekmeseydi (C₂ = 0, sonsuz giriş direnci) doğru olurdu. Gerçekte ikinci katın giriş direnci 4 kΩ’dur; ara gerilim 9 V’tan 5,33 V’a düşer ve A_top = 16/9 + 11/9 = 3 olur.',
          ],
          answer: 'T_top = T₁T₂ çünkü (V₂, −I₂)₁ = (V₁, I₁)₂; A_top = A₁A₂ + B₁C₂, ikinci terim yüklemeyi temsil eder.',
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Transistör kataloglarında neden z ya da y değil de h parametreleri verilir? h₂₁ ve h₁₁’in transistördeki anlamını açıkla.',
          solution: [
            'h₁₁ ve h₂₁ çıkış **kısa devre**yken ölçülür; transistörün kolektörü bir kondansatörle AC olarak kolayca kısa devre edilir. h₁₂ ve h₂₂ ise giriş **açık**ken ölçülür; beyzin AC açık devre edilmesi de kolaydır.',
            'Transistörün çıkış direnci çok büyük, giriş direnci küçük–orta büyüklüktedir. Bir kapıyı “açık” saymak için oraya bağlanan empedans kapınınkinden çok büyük, “kısa” saymak için çok küçük olmalıdır. z takımı yüksek dirençli çıkışı AC açık bırakmayı, y takımı düşük dirençli girişi AC kısa devre etmeyi ister; ikisi de pratikte zordur. h takımı ise yüksek dirençli çıkışı kısa, düşük dirençli girişi açık tutar: her iki kapıda kolay sağlanan koşulu kullanır.',
            'h₂₁ = h_fe ≈ β: ileri akım kazancı (tipik 100–300). h₁₁ = h_ie ≈ r_π: giriş direnci (birkaç kΩ). h₂₂ = h_oe: çıkış iletkenliği (küçük), h₁₂ = h_re: geri besleme oranı (çok küçük).',
            'Beklenen noktalar: ölçüm kolaylığı, β ve r_π ile ilişki, transistörün karşılıklı olmadığı (h₁₂ ≠ −h₂₁).',
          ],
          answer: 'h parametreleri transistörde kolay sağlanan koşullarla (çıkış AC kısa, giriş AC açık) ölçülür; h₂₁ ≈ β, h₁₁ ≈ r_π.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: '600 Ω’luk bir hatta kullanılmak üzere giriş ve çıkışı 600 Ω ile eşlenmiş, gerilimi yarıya indiren (6 dB) simetrik bir T zayıflatıcı tasarla. R_a = R_b ve R_c’yi bul, eşlemeyi ve zayıflatmayı denetle.',
          given: ['R₀ = 600 Ω', 'K = V₁/V₂ = 2 (R₀ yüklüyken)', 'Simetrik T: R_a = R_b'],
          hint: 'Koşullar: R₀ ile yüklendiğinde giriş direnci R₀ olsun; V₂/V₁ = 1/K.',
          solution: [
            'Bilinen tasarım formülleri: R_a = R_b = R₀·(K − 1)/(K + 1), R_c = 2R₀K/(K² − 1). Bunlar iki koşuldan (Z_giriş = R₀, V₂/V₁ = 1/K) çözülerek elde edilir.',
            `R_a = 600·1/3 = ${fmt(PAD_RA, 0)} Ω; R_c = 2·600·2/3 = ${fmt(PAD_RC, 0)} Ω.`,
            `Eşleme denetimi: Z_giriş = R_a + R_c ‖ (R_b + R₀) = 200 + 800 ‖ 800 = ${fmt(PAD_ZIN, 0)} Ω ✓.`,
            `Zayıflatma: ortak düğüm V₁·400/600 = 2/3·V₁; V₂ = 2/3·V₁·600/800 = ${fmt(PAD_GAIN, 2)}·V₁ ✓ (−6 dB).`,
            'Gerekçe: eşlenmiş zayıflatıcı hattın yansımasız sonlanmasını bozmaz; simetrik olduğu için ters yönde de aynı davranır. Standart değer olarak 200 Ω ve 820 Ω (ya da 806 Ω %1) kullanılabilir.',
          ],
          answer: `R_a = R_b = ${fmt(PAD_RA, 0)} Ω, R_c = ${fmt(PAD_RC, 0)} Ω`,
          verify: [[PAD_ZIN, PAD.R0, 0.001], [PAD_GAIN, 0.5, 0.001]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Bir öğrenci iki özdeş T ağını kaskad bağlıyor. Tek katın açık devre gerilim oranı 9/12 = 0,75 olduğu için çıkışta 12 × 0,75² = 6,75 V bekliyor ama 4,00 V ölçüyor. Ölçümü yorumla: ölçüm mü hatalı, beklenti mi?',
          solution: [
            '0,75 oranı birinci katın çıkışı **açıkken** geçerlidir. Kaskadda birinci katın çıkışına ikinci kat bağlıdır; onun giriş direnci (z₁₁ = 4 kΩ) birinci katı yükler.',
            'Yüklenen birinci kat 9 V yerine ≈ 5,33 V verir; ikinci kat bunu (açık çıkışta) 0,75 ile çarpar: 5,33 × 0,75 = 4 V.',
            'ABCD ile: A_top = A² + BC = 16/9 + 11/9 = 3 → V₃ = 12/3 = 4 V. Ölçüm doğrudur.',
            'Beklenen noktalar: yükleme etkisi, açık devre oranlarının çarpılamayacağı, iletim matrisi çarpımı, ara düğüm gerilimi.',
          ],
          answer: 'Beklenti hatalı: ikinci kat birinciyi yükler; doğru oran 1/A_top = 1/3 → 4 V.',
        },
      ],
    },
    // ------------------------------------------------------------------ 29.3
    {
      id: 'l29-ucfaz',
      intro: [
        { h: 'Dengeli üç fazlı kaynak' },
        { p: 'Üç fazlı sistemde üç sinüs gerilimi eşit genlikli ve birbirinden **120°** kaydırılmıştır. a = 1∠120° ile V_A = V_f∠0°, V_B = V_f∠−120°, V_C = V_f∠+120°. Eşit genlikli, 120° aralıklı üç fazörün toplamı sıfırdır: 1 + a + a² = 0.' },
        { h: 'Yıldız (Y) ve üçgen (Δ) bağlantı' },
        { formula: 'Yıldız:  V_h = √3·V_f,  I_h = I_f      (V_AB, V_AN’den 30° ileride)\nÜçgen:  V_h = V_f,  I_h = √3·I_f\nZ_Y = Z_Δ / 3\nP = √3·V_h·I_h·cos φ = 3·V_f·I_f·cos φ', where: 'V_f: faz (yıldızda faz–nötr) gerilimi, V_h: hat (faz–faz) gerilimi, φ: yük empedansının açısı. Şebekede 230 V faz → ≈ 400 V hat.' },
        { h: 'Nötr akımı' },
        { p: `Yıldız yükte nötr akımı I_N = I_A + I_B + I_C’dir. **Dengeli** yükte bu fazör toplamı sıfırdır (güç faktöründen bağımsız) ve nötr iletkeni kaldırılabilir. **Dengesiz** yükte nötr, farkı taşır. Dersin deneyinde V_f = 5/√2 ≈ ${fmt(VFL, 2)} V, R_A = 500 Ω, R_B = R_C = 1 kΩ iken I_N ≈ ${fmt(UN_IN, 2)} mA olur.` },
        { formula: 'Nötr kopuk:  V_N′N = (V_A·Y_A + V_B·Y_B + V_C·Y_C) / (Y_A + Y_B + Y_C)   (Millman)', where: 'Yıldız noktası kayar: az yüklü (yüksek empedanslı) fazların gerilimi artar, çok yüklü fazınki düşer.' },
        { box: 'mistake', text: 'Hat gerilimini 2·V_f sanmak. Fazörler 120° aralıklı olduğundan farkın büyüklüğü 2·V_f·sin 60° = √3·V_f’dir.' },
        { box: 'warn', text: 'Binalarda nötr kopması tehlikelidir: dengesiz tek fazlı yüklerde az yüklü fazın prizindeki gerilim 230 V’un çok üstüne çıkabilir ve cihazları yakar. Bu yüzden nötr hattına sigorta konmaz.' },
        { box: 'tip', title: 'İki wattmetre yöntemi', text: 'Üç telli sistemde iki wattmetrenin okumalarının toplamı toplam aktif güçtür: P = W₁ + W₂. Dengeli yükte tan φ = √3·(W₁ − W₂)/(W₁ + W₂).' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Dengeli üç fazlı bir sistemi tanımla. Dengeli yıldız yükte nötr akımının neden sıfır olduğunu fazörlerle açıkla.',
          solution: [
            'Dengeli sistem: üç faz gerilimi eşit genlikli, birbirinden 120° kaymış; yük empedansları eşit.',
            'Faz akımları da eşit genlikli ve 120° aralıklı olur: I_A = I∠−φ, I_B = I∠(−120° − φ), I_C = I∠(120° − φ).',
            'Toplam I·e^(−jφ)·(1 + a² + a) = 0, çünkü 1 + a + a² = 0 (üç birim fazör uç uca eklenince eşkenar üçgen kapanır).',
            'Bu sonuç φ’den bağımsızdır: güç faktörü ne olursa olsun nötr akımı sıfırdır.',
          ],
          answer: 'Eşit genlikli, 120° aralıklı üç akım fazörünün toplamı sıfırdır (1 + a + a² = 0); bu yüzden I_N = 0.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Şebekede faz–nötr gerilimi 230 V (RMS). Yıldız bağlı sistemde hat (faz–faz) gerilimi kaç volttur?',
          given: ['V_f = 230 V'],
          solution: ['Yıldız bağlantıda hat gerilimi iki faz geriliminin fazör farkıdır; 120° aralıklı eşit fazörlerin farkı √3·V_f büyüklüğündedir.', `V_h = √3·V_f = 1,732 × 230 = ${fmt(VH230, 1)} V ≈ 400 V (şebekedeki 230/400 V gösterimi).`],
          answer: `V_h ≈ ${fmt(VH230, 0)} V`,
          verify: [[VH230, 398.37, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Dersin düzeneğinde faz gerilimi 5 V tepe sinüstür. V_f (RMS) ve V_AB (RMS) kaç volttur? Sonucu fazör farkının büyüklüğüyle doğrula.',
          given: ['V_A = V_f∠0°, V_B = V_f∠−120°', 'Tepe değer 5 V'],
          solution: [
            `V_f = 5/√2 = ${fmt(VFL, 3)} V.`,
            `V_AB = √3·V_f = ${fmt(VHL, 3)} V.`,
            `Fazörle: V_A − V_B = V_f[(1 − (−0,5)) + j(0 − (−0,866))] = V_f(1,5 + j0,866); büyüklük V_f·√3 = ${fmt(VHL_ph, 3)} V ✓.`,
          ],
          answer: `V_f ≈ ${fmt(VFL, 2)} V, V_AB ≈ ${fmt(VHL, 2)} V`,
          verify: [[VHL, VHL_ph, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Dengeli üç fazlı bir motor 400 V hat geriliminde hat başına 16 A çekiyor, cos φ = 0,85 (endüktif). Aktif, reaktif ve görünür gücü bul.',
          given: ['V_h = 400 V', 'I_h = 16 A', 'cos φ = 0,85'],
          solution: [
            `S = √3·V_h·I_h = 1,732 × 400 × 16 = ${fmt(PW_S, 0)} VA.`,
            `P = S·cos φ = ${fmt(PW_P, 0)} W.`,
            `Q = S·sin φ = ${fmt(PW_S, 0)} × ${fmt(Math.sqrt(1 - PW.pf ** 2), 4)} = ${fmt(PW_Q, 0)} VAr.`,
            `Sağlama (faz başına): 3 × (400/√3) × 16 × 0,85 = ${fmt(PW_P2, 0)} W.`,
          ],
          answer: `P ≈ ${fmt(PW_P / 1000, 2)} kW, Q ≈ ${fmt(PW_Q / 1000, 2)} kVAr, S ≈ ${fmt(PW_S / 1000, 2)} kVA`,
          verify: [[PW_P, PW_P2, 0.001], [Math.hypot(PW_P, PW_Q), PW_S, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Kol direnci 30 Ω olan dengeli üçgen yük 400 V hat gerilimine bağlı. Faz (kol) akımını ve hat akımını bul; sonucu yıldız eşdeğeriyle doğrula.',
          given: ['Z_Δ = 30 Ω (omik)', 'V_h = 400 V'],
          solution: [
            `Üçgende her kolun gerilimi hat gerilimidir: I_f = 400/30 = ${fmt(DL_If, 2)} A.`,
            `Hat akımı I_h = √3·I_f = ${fmt(DL_Ih, 2)} A.`,
            `Yıldız eşdeğeri: Z_Y = 30/3 = 10 Ω, faz gerilimi 400/√3 = ${fmt(DL.VH / SQ3, 1)} V → I_h = ${fmt(DL_IhY, 2)} A ✓.`,
          ],
          answer: `I_f ≈ ${fmt(DL_If, 2)} A, I_h ≈ ${fmt(DL_Ih, 2)} A`,
          verify: [[DL_Ih, DL_IhY, 0.001]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Dersin deneyinde nötr bağlıyken R_A = 500 Ω, R_B = R_C = 1 kΩ yapılıyor (V_f ≈ 3,536 V). Nötr akımı kaç mA? Hem kısa yoldan hem fazör toplamıyla hesapla.',
          given: ['V_f = 5/√2 V', 'R_A = 500 Ω, R_B = R_C = 1 kΩ', 'Nötr bağlı: her faz kendi V_f’sini görür'],
          hint: 'I_B + I_C, dengeli bir üçlünün iki üyesidir.',
          solution: [
            `I_A = V_f/500 = ${fmt((VFL / 500) * 1000, 3)} mA ∠0°; I_B, I_C büyüklüğü V_f/1000 = ${fmt(VFL, 3)} mA.`,
            'Kısa yol: I_B + I_C = −(V_f/1000)∠0° (1 + a + a² = 0). I_N = V_f/500 − V_f/1000 = V_f/1000.',
            `I_N = ${fmt(UN_IN, 3)} mA.`,
            `Fazör toplamı (her terim ayrı ayrı karmaşık olarak) aynı sonucu verir: |I_A + I_B + I_C| = ${fmt(UN_INph, 3)} mA.`,
          ],
          answer: `I_N ≈ ${fmt(UN_IN, 2)} mA`,
          verify: [[UN_IN, UN_INph, 0.001]],
        },
        {
          kind: 'devre', diff: 3,
          q: '230 V faz gerilimli dengeli bir kaynağa yıldız bağlı omik yük bağlı: R_A = 50 Ω, R_B = R_C = 100 Ω. Nötr kopuyor. Yıldız noktasının kayması V_N′N’yi ve A ile B fazlarındaki yük gerilimlerini bul.',
          given: ['V_f = 230 V', 'R_A = 50 Ω, R_B = R_C = 100 Ω', 'Nötr kopuk'],
          hint: 'Millman: V_N′N = ΣV_iY_i / ΣY_i.',
          solution: [
            'Y_A = 20 mS, Y_B = Y_C = 10 mS; ΣY = 40 mS.',
            `ΣV_iY_i = V_f·(20 + 10a² + 10a) mS = V_f·(20 − 10) mS → V_N′N = V_f·10/40 = V_f/4 = ${fmt(NB_VNN, 1)} V (∠0°).`,
            `V_AN′ = V_A − V_N′N = 0,75·V_f = ${fmt(NB_VAN, 1)} V.`,
            `V_BN′ = |V_f∠−120° − V_f/4| = V_f·|−0,75 − j0,866| = V_f·√1,3125 = ${fmt(NB_VBN, 1)} V (C fazı da aynı).`,
            'Yorum: çok yüklü A fazının gerilimi düştü, az yüklü B ve C fazlarınınki ≈ %15 arttı.',
          ],
          answer: `V_N′N ≈ ${fmt(NB_VNN, 1)} V; V_AN′ ≈ ${fmt(NB_VAN, 1)} V, V_BN′ = V_CN′ ≈ ${fmt(NB_VBN, 1)} V`,
          verify: [[NB_VAN, 0.75 * 230, 0.001], [NB_VBN, 230 * Math.sqrt(1.3125), 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Dengeli bir yükün gücü iki wattmetre yöntemiyle ölçülüyor: V_h = 400 V, I_h = 10 A, yük açısı φ = 30° (endüktif). Wattmetrelerin okumalarını (W₁ = V_h·I_h·cos(30° − φ), W₂ = V_h·I_h·cos(30° + φ)) bul; toplamın aktif güce eşit olduğunu ve okumalardan φ’nin geri bulunduğunu göster.',
          given: ['V_h = 400 V, I_h = 10 A, φ = 30°'],
          solution: [
            `W₁ = 4000·cos 0° = ${fmt(TW_W1, 0)} W; W₂ = 4000·cos 60° = ${fmt(TW_W2, 0)} W.`,
            `W₁ + W₂ = ${fmt(TW_W1 + TW_W2, 0)} W; √3·400·10·cos 30° = ${fmt(TW_P, 0)} W ✓.`,
            `tan φ = √3·(W₁ − W₂)/(W₁ + W₂) = √3·2000/6000 = 0,577 → φ = ${fmt(TW_phi, 1)}° ✓.`,
            'Not: φ > 60° olursa W₂ negatif okur; toplam yine aktif güçtür (işaretiyle toplanır).',
          ],
          answer: `W₁ = ${fmt(TW_W1, 0)} W, W₂ = ${fmt(TW_W2, 0)} W, P = ${fmt(TW_P, 0)} W, φ = 30°`,
          verify: [[TW_W1 + TW_W2, TW_P, 0.001], [TW_phi, 30, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Faz başına Z = 30 + j40 Ω olan dengeli yıldız yük 400 V hat gerilimine bağlı. Hat akımını, güç faktörünü ve toplam aktif gücü bul.',
          given: ['Z = 30 + j40 Ω (yıldız)', 'V_h = 400 V'],
          solution: [
            `|Z| = √(30² + 40²) = ${fmt(RLY_Z, 0)} Ω; V_f = 400/√3 = ${fmt(RLY.VH / SQ3, 1)} V.`,
            `I = V_f/|Z| = ${fmt(RLY_I, 3)} A; cos φ = 30/50 = ${fmt(RLY_pf, 1)} (geri).`,
            `P = √3·V_h·I·cos φ = ${fmt(RLY_P, 0)} W.`,
            `Sağlama: P = 3·I²·R = 3 × ${fmt(RLY_I ** 2, 3)} × 30 = ${fmt(RLY_P2, 0)} W.`,
          ],
          answer: `I ≈ ${fmt(RLY_I, 2)} A, cos φ = 0,6, P ≈ ${fmt(RLY_P, 0)} W`,
          verify: [[RLY_P, RLY_P2, 0.001]],
        },
        {
          kind: 'turetme', diff: 3,
          q: 'Göster ki: yıldız bağlı dengeli kaynakta V_AB = √3·V_f∠30°, yani hat gerilimi faz geriliminin √3 katıdır ve ondan 30° ileridedir. Sonra üçgen yükte I_h = √3·I_f bağıntısının aynı yoldan çıktığını açıkla.',
          solution: [
            'V_A = V_f∠0° = V_f(1 + j0), V_B = V_f∠−120° = V_f(−1/2 − j√3/2).',
            'V_AB = V_A − V_B = V_f(3/2 + j√3/2).',
            'Büyüklük: V_f·√(9/4 + 3/4) = V_f·√3. Açı: arctan((√3/2)/(3/2)) = arctan(1/√3) = 30°.',
            'Böylece V_AB = √3·V_f∠30°. Diğer hat gerilimleri de 120° aralıklarla gelir.',
            'Üçgen yükte hat akımı iki kol akımının farkıdır: I_A = I_AB − I_CA. Kol akımları 120° aralıklı ve eşit büyüklükte olduğundan aynı hesap |I_A| = √3·I_f verir (açı bu kez 30° geri).',
          ],
          answer: 'V_A − V_B = V_f(3/2 + j√3/2) = √3·V_f∠30°; üçgende I_h = I_AB − I_CA aynı nedenle √3·I_f olur.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Laboratuvarda tek fazlı 50 Hz sinüsten üç faz üretmek için op-amp’lı tüm geçiren (all-pass) faz kaydırıcı katlar kullanılacak; her kat genliği değiştirmeden fazı −2·arctan(ωRC) kadar kaydırıyor. C = 1 µF ile her katın −120° kaydırması için R’yi seç; sistemi (kaç kat, hangi çıkış hangi faz) tasarla ve gerekçelendir.',
          given: ['f = 50 Hz', 'C = 1 µF', 'φ = −2·arctan(ωRC)'],
          solution: [
            '−2·arctan(ωRC) = −120° → arctan(ωRC) = 60° → ωRC = tan 60° = √3.',
            `R = √3/(ωC) = 1,732 / (314,16 × 10⁻⁶) = ${fmt(PS_R, 0)} Ω (≈ 5,5 kΩ; 5,49 kΩ %1 standart değer).`,
            `Denetim: −2·arctan(314,16 × ${fmt(PS_R, 0)} × 10⁻⁶) = ${fmtS(PS_phase, 1)}°.`,
            'Düzen: A fazı kaynağın kendisi (izleyici çıkışı); 1. kat çıkışı B = A∠−120°; 2. kat (B’yi besler) çıkışı C = A∠−240° = A∠+120°. İki kat yeterli.',
            'Gerekçe: tüm geçiren kat genliği frekanstan bağımsız 1 tuttuğu için üç faz eşit genlikli olur; R toleransı yalnız fazı bozar (küçük bir nötr akımı bırakır). Frekans değişirse faz da değişir: düzen yalnız 50 Hz için dengelidir.',
          ],
          answer: `R ≈ ${fmt(PS_R, 0)} Ω (ωRC = √3), iki kat: A → B (−120°) → C (−240°).`,
          verify: [[PS_phase, -120, 0.001]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Dengesiz yüklü bir binada nötr iletkeni kopunca bazı dairelerde lambalar sönükleşirken bazılarında ampuller ve cihazlar yanıyor. Bu gözlemi açıkla ve nötr iletkenine neden sigorta konmadığını yorumla.',
          solution: [
            'Nötr bağlıyken her faz, yükten bağımsız olarak kendi 230 V’unu görür; dengesizlik farkı nötrden akar.',
            'Nötr kopunca yıldız noktası serbest kalır ve Millman bağıntısına göre çok yüklü (düşük empedanslı) faza doğru kayar.',
            'Sonuç: çok yüklü fazdaki dairelerde gerilim düşer (lambalar sönük), az yüklü fazlardakilerde 230 V’un çok üstüne (ağır dengesizlikte 400 V’a yaklaşan) gerilim oluşur; cihazlar yanar.',
            'Nötre sigorta konursa sigorta attığında tam bu tehlikeli durum yaratılmış olur; bu yüzden nötr kesintisiz tutulur, koruma faz iletkenlerinde yapılır.',
            'Beklenen noktalar: yıldız noktası kayması, az yüklü fazda aşırı gerilim, sigorta yasağı.',
          ],
          answer: 'Nötr kopunca yıldız noktası kayar: çok yüklü fazın gerilimi düşer, az yüklülerinki yükselir; bu yüzden nötr asla sigortayla kesilmez.',
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Aynı gücü aynı mesafeye taşımak için üç fazlı sistemin tek fazlıdan neden daha avantajlı olduğunu açıkla (iletken miktarı ve anlık güç açısından).',
          solution: [
            'Anlık güç: dengeli üç fazlı sistemde üç fazın anlık güçlerinin toplamı sabittir, p(t) = 3·V_f·I_f·cos φ; tek fazlıda güç 2ω frekansında salınır. Sabit güç motorlarda titreşimsiz moment demektir.',
            'İletken: dengeli yükte nötr akımı sıfır olduğundan üç telle (nötrsüz) iletim mümkündür. Aynı güç ve aynı hat kaybı için gereken toplam bakır, tek fazlı iki telli sisteme göre yaklaşık %25 daha azdır (iletkenler arası gerilim her iki sistemde aynı alınırsa).',
            'Ayrıca üç faz, döner manyetik alanı doğal olarak üretir: asenkron motorlar ek bir yol verme düzeni olmadan döner.',
            'Beklenen noktalar: sabit anlık güç, nötrsüz iletim / bakır tasarrufu, döner alan.',
          ],
          answer: 'Sabit anlık güç (titreşimsiz motor), dengeli yükte nötrsüz iletim ile daha az iletken ve kendiliğinden döner alan.',
        },
      ],
    },
    // ------------------------------------------------------------------ 29.4
    {
      id: 'l29-baglasim',
      intro: [
        { h: 'Bağlaşımlı bobin denklemleri' },
        { p: 'Bir bobinin akısının bir kısmı ikinci bobini de keserse, birinci akımın değişimi ikincide de gerilim endükler. Bu ortak etkinin ölçüsü **karşılıklı endüktans** M’dir (birimi henry).' },
        { formula: 'V₁ = jωL₁·I₁ ± jωM·I₂\nV₂ = ±jωM·I₁ + jωL₂·I₂\nM = k·√(L₁L₂),   0 ≤ k ≤ 1', where: 'k: bağlaşım katsayısı (k = 1 kaçaksız, ideal trafo sınırı). İşaret nokta kuralından gelir.' },
        { h: 'Nokta kuralı' },
        { p: 'Her sargının bir ucu noktayla işaretlenir. **İki akım da noktalı uçlardan giriyorsa** (ya da ikisi de çıkıyorsa) akılar yardımlaşır ve M’li terimler **artı**dır; biri girip öteki çıkıyorsa **eksi**dir. Bir sargıda açık devre gerilimi ölçülürken, öteki sargıdaki akımın noktalı uçtan girmesi, ölçülen sargının noktalı ucunu pozitif yapar.' },
        { h: 'Ölçme yolları' },
        { formula: 'Açık devre:  M = V₂ / (ω·I₁)\nSeri:  L_yard = L₁ + L₂ + 2M,  L_karşıt = L₁ + L₂ − 2M  →  M = (L_yard − L_karşıt)/4\nKısa devre sekonder:  L_kd = L₁·(1 − k²)', where: `Dersin trafosu: L₁ = 2 H, L₂ = 0,5 H, M = 1 H (k = 1). 12 V, 50 Hz’de açık sekonderde I₁ ≈ ${fmt(TR_I1 * 1000, 1)} mA, V₂ ≈ ${fmt(TR_V2, 1)} V; yardımlaşan seride ≈ ${fmt(TR_IA * 1000, 2)} mA, karşıtta ≈ ${fmt(TR_IO * 1000, 1)} mA.` },
        { formula: 'Yansıyan empedans:  Z_giriş = jωL₁ + ω²M² / (Z_L + jωL₂)', where: 'Sekonderdeki yük primere ω²M²/(Z₂₂) olarak yansır; omik yük primerde omik + kapasitif bileşen gibi görünür.' },
        { box: 'mistake', text: 'M’li terimin işaretini sargının sarılış yönünden değil, akım yönünün noktaya göre durumundan bulmak gerekir. Akım yönünü değiştirmek de işareti değiştirir.' },
        { box: 'tip', text: 'Noktası bilinmeyen bir trafoda iki sargıyı seri bağlayıp akımı ölç; sonra birini ters çevir. Akımın **küçük** olduğu bağlantı yardımlaşandır: akım birinci sargının hangi ucundan giriyorsa, ikinci sargıda da o bağlantıda akımın girdiği uç noktalıdır.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Karşılıklı endüktans M ve bağlaşım katsayısı k ne anlatır? k neden 1’den büyük olamaz?',
          solution: [
            'M, bir bobindeki akım değişiminin öteki bobinde endüklediği gerilimin katsayısıdır: v₂ = M·di₁/dt.',
            'k = M/√(L₁L₂), birinci bobinin akısının ne kadarının ikinciyi kestiğini anlatır: k = 1 tüm akı ortak (kaçaksız), k = 0 bağlaşım yok.',
            'Enerji gereği: iki bobinde depolanan enerji W = ½L₁i₁² ± M·i₁i₂ + ½L₂i₂² her akım çifti için ≥ 0 olmalıdır; bu ancak M² ≤ L₁L₂, yani k ≤ 1 ise sağlanır.',
          ],
          answer: 'M ortak akının ölçüsüdür, k = M/√(L₁L₂) ortak akı oranıdır; enerji negatif olamayacağı için k ≤ 1.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'L₁ = 50 mH, L₂ = 18 mH, k = 0,6 olan iki bobinin karşılıklı endüktansı kaç mH?',
          given: ['L₁ = 50 mH', 'L₂ = 18 mH', 'k = 0,6'],
          solution: [
            '√(L₁L₂) = √(50 × 18) mH = √900 = 30 mH.',
            `M = k·√(L₁L₂) = 0,6 × 30 = ${fmt(CB_M * 1000, 0)} mH.`,
          ],
          answer: `M = ${fmt(CB_M * 1000, 0)} mH`,
          verify: [[CB_M, 0.018, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Aynı bobinler (L₁ = 50 mH, L₂ = 18 mH, M = 18 mH) seri yardımlaşan ve seri karşıt bağlanıyor. Eşdeğer endüktanslar nedir? İki sonuçtan M’yi geri bul.',
          given: ['L₁ = 50 mH, L₂ = 18 mH, M = 18 mH'],
          solution: [
            `Yardımlaşan: 50 + 18 + 2·18 = ${fmt(CB_LA * 1000, 0)} mH.`,
            `Karşıt: 50 + 18 − 2·18 = ${fmt(CB_LO * 1000, 0)} mH.`,
            `M = (L_yard − L_karşıt)/4 = (104 − 32)/4 = ${fmt(((CB_LA - CB_LO) / 4) * 1000, 0)} mH ✓.`,
          ],
          answer: `${fmt(CB_LA * 1000, 0)} mH ve ${fmt(CB_LO * 1000, 0)} mH`,
          verify: [[(CB_LA - CB_LO) / 4, CB_M, 0.001], [CB_LA, 0.104, 0.001]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Dersin trafosunda (L₁ = 2 H, M = 1 H) sekonder açıkken primere 12 V, 50 Hz uygulanıyor (dirençler ihmal). Primer akımı ve sekonderin açık devre gerilimi nedir?',
          given: ['V = 12 V, f = 50 Hz', 'L₁ = 2 H, M = 1 H', 'Sekonder açık (I₂ = 0)'],
          solution: [
            'ω = 2π·50 = 314,16 rad/s.',
            `I₁ = V/(ωL₁) = 12/(314,16 × 2) = ${fmt(TR_I1 * 1000, 2)} mA.`,
            `V₂ = ωM·I₁ = 314,16 × 1 × ${fmt(TR_I1, 5)} = ${fmt(TR_V2, 2)} V.`,
            'Kısa yol: V₂/V₁ = M/L₁ = 0,5 → 6 V; ω sadeleşir. Bu oran k = 1 iken √(L₂/L₁) = n’dir.',
          ],
          answer: `I₁ ≈ ${fmt(TR_I1 * 1000, 1)} mA, V₂ = ${fmt(TR_V2, 1)} V`,
          verify: [[TR_V2, (TR.V * TR.M) / TR.L1, 0.001]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Aynı sargılar (L₁ = 2 H, L₂ = 0,5 H, M = 1 H) seri bağlanıp 12 V, 50 Hz’e bağlanıyor. Yardımlaşan ve karşıt bağlantıda akımlar kaç mA olur? Bu iki akım ölçümünden M’yi geri hesapla.',
          given: ['V = 12 V, 50 Hz', 'L₁ = 2 H, L₂ = 0,5 H, M = 1 H'],
          solution: [
            `Yardımlaşan: L = 4,5 H → I = 12/(314,16 × 4,5) = ${fmt(TR_IA * 1000, 2)} mA.`,
            `Karşıt: L = 0,5 H → I = 12/(314,16 × 0,5) = ${fmt(TR_IO * 1000, 2)} mA.`,
            `Ölçümden: L_yard = V/(ωI) = ${fmt(TR_LA, 2)} H, L_karşıt = ${fmt(TR_LO, 2)} H → M = (4,5 − 0,5)/4 = ${fmt(TR_M, 2)} H.`,
            'k = M/√(L₁L₂) = 1/√1 = 1: kaçaksız (model) trafo.',
          ],
          answer: `≈ ${fmt(TR_IA * 1000, 2)} mA ve ≈ ${fmt(TR_IO * 1000, 1)} mA; M = 1 H`,
          verify: [[TR_M, 1, 0.001], [TR_IO / TR_IA, 9, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'ω = 1000 rad/s’de L₁ = 10 mH, L₂ = 40 mH, M = 15 mH olan bağlaşımlı bobinlerin sekonderine R_L = 30 Ω bağlı. Primerden görülen giriş empedansını bul.',
          given: ['ω = 1000 rad/s', 'L₁ = 10 mH, L₂ = 40 mH, M = 15 mH', 'R_L = 30 Ω'],
          hint: 'Z_giriş = jωL₁ + (ωM)²/(R_L + jωL₂).',
          solution: [
            'ωL₁ = 10 Ω, ωL₂ = 40 Ω, ωM = 15 Ω.',
            '(ωM)² = 225 Ω²; Z₂₂ = 30 + j40 Ω, |Z₂₂|² = 2500.',
            `Yansıyan: 225/(30 + j40) = 225·(30 − j40)/2500 = ${fmt((225 * 30) / 2500, 1)} − j${fmt((225 * 40) / 2500, 1)} Ω.`,
            `Z_giriş = j10 + 2,7 − j3,6 = ${fmt(RF_ZIN.re, 1)} + j${fmt(RF_ZIN.im, 1)} Ω.`,
            'Yorum: sekonderdeki omik yük, primerde direnç ve (endüktansı azaltan) kapasitif bir bileşen olarak görünür.',
          ],
          answer: `Z_giriş = ${fmt(RF_ZIN.re, 1)} + j${fmt(RF_ZIN.im, 1)} Ω`,
          verify: [[RF_ZIN.re, RF_ZINb.re, 0.001], [RF_ZIN.im, RF_ZINb.im, 0.001]],
        },
        {
          kind: 'devre', diff: 3,
          q: 'Önceki devrenin primerine 10 V (RMS, ω = 1000 rad/s) uygulanıyor. Primer ve sekonder akımlarının büyüklüğünü ve yükte harcanan gücü bul; güç dengesini denetle. Bağlaşım katsayısı kaçtır?',
          given: ['V₁ = 10 V', 'Z_giriş = 2,7 + j6,4 Ω', 'ωM = 15 Ω, Z₂₂ = 30 + j40 Ω'],
          solution: [
            `|I₁| = 10/|2,7 + j6,4| = 10/${fmt(cabs(RF_ZIN), 4)} = ${fmt(RF_I1, 4)} A.`,
            `Sekonder çevresi: 0 = −jωM·I₁ + Z₂₂·I₂ → |I₂| = ωM·|I₁|/|Z₂₂| = 15 × ${fmt(RF_I1, 4)}/50 = ${fmt(RF_I2, 4)} A.`,
            `P_yük = |I₂|²·R_L = ${fmt(RF_PL, 3)} W.`,
            `Primerin çektiği aktif güç: |I₁|²·Re(Z_giriş) = ${fmt(RF_I1 ** 2, 4)} × 2,7 = ${fmt(RF_Pin, 3)} W: aynı (bobinler kayıpsız).`,
            `k = 15/√(10 × 40) = ${fmt(RF_k, 2)}.`,
          ],
          answer: `|I₁| ≈ ${fmt(RF_I1, 3)} A, |I₂| ≈ ${fmt(RF_I2, 3)} A, P ≈ ${fmt(RF_PL, 2)} W, k = 0,75`,
          verify: [[RF_PL, RF_Pin, 0.001], [RF_k, 0.75, 0.001]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'Seri bağlı iki bağlaşımlı bobinin eşdeğer endüktansının L₁ + L₂ ± 2M olduğunu nokta kuralından türet. M’nin iki seri ölçümden (L_yard − L_karşıt)/4 ile bulunduğunu göster.',
          solution: [
            'Seri bağlantıda iki sargıdan aynı i akımı geçer.',
            'Yardımlaşan: akım iki sargıya da noktalı uçtan girer. v₁ = L₁·di/dt + M·di/dt, v₂ = L₂·di/dt + M·di/dt.',
            'Toplam v = (L₁ + L₂ + 2M)·di/dt → L_yard = L₁ + L₂ + 2M.',
            'Karşıt: akım birine noktalı, ötekine noktasız uçtan girer; M’li terimler eksi olur → L_karşıt = L₁ + L₂ − 2M.',
            'Farkları: L_yard − L_karşıt = 4M → M = (L_yard − L_karşıt)/4. L₁ ve L₂’yi ayrıca bilmeye gerek yoktur.',
          ],
          answer: 'v = (L₁ + L₂ ± 2M)·di/dt; iki ölçümün farkı 4M’dir.',
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Bir devre çiziminde iki bobinin noktalı uçları gösterilmiş. Birinci sargıya akım noktalı uçtan giriyor, ikinci sargıdan ise noktalı uçtan çıkıyor. Denklemlerdeki M’li terimlerin işareti nedir? Nedenini akılarla açıkla.',
          solution: [
            'Nokta, sargıların sarılış yönünü eşleyen işarettir: iki noktalı uçtan giren akımlar çekirdekte aynı yönde akı üretir.',
            'Burada akım ikinci sargıya noktasız uçtan giriyor (noktalı uçtan çıkıyor): ürettiği akı birincininkine **zıt**tır.',
            'Ortak akı azalır; her sargıda ötekinin endüklediği gerilim kendi gerilimine karşı koyar: M’li terimler **eksi** (−jωM·I).',
          ],
          answer: 'Eksi: akılar zıt yönlüdür, karşılıklı gerilimler kendi gerilimlere karşı koyar.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Kablosuz şarj için her biri L = 24 µH olan iki özdeş bobin, aralarındaki mesafede k = 0,1 bağlaşımlı. Çalışma frekansı 100 kHz. Her iki tarafa seri rezonans kondansatörü seç; M ve karşılıklı reaktans ωM’yi hesapla; rezonansın neden gerekli olduğunu gerekçelendir.',
          given: ['L₁ = L₂ = 24 µH', 'k = 0,1', 'f = 100 kHz'],
          solution: [
            `C = 1/(ω²L) = 1/((2π·10⁵)² × 24·10⁻⁶) = ${fmt(WP_C * 1e9, 1)} nF (pratikte 100 nF + 5,6 nF paralel; ince ayar ölçerek yapılır).`,
            `Denetim: f₀ = 1/(2π√(LC)) = ${fmt(WP_fchk / 1000, 1)} kHz.`,
            `M = k·L = ${fmt(WP_M * 1e6, 1)} µH; ωM = ${fmt(WP_XM, 2)} Ω.`,
            `Gerekçe: ωL = ${fmt(WP_w * WP.L, 1)} Ω’luk öz reaktans (çoğu kaçak akıya ait), ωM = ${fmt(WP_XM, 2)} Ω’luk bağlaşımdan çok büyüktür; rezonanssız devrede kaynak çoğunlukla reaktif akım sürer. Seri kondansatörler her iki taraftaki jωL’yi sıfırlar; geriye yalnız direnç ve ωM kalır ve zayıf bağlaşımda bile güç aktarılabilir.`,
            'Yansıyan direnç (ωM)²/R_yük: en yüksek verim için ωM, sargı dirençleri ve yük direnciyle uyumlu seçilir; frekans ya da L bu yüzden mesafeye göre ayarlanır.',
          ],
          answer: `C ≈ ${fmt(WP_C * 1e9, 0)} nF her tarafta; M = 2,4 µH, ωM ≈ ${fmt(WP_XM, 2)} Ω.`,
          verify: [[WP_fchk, WP.f, 0.001], [WP_XM, 2 * Math.PI * 1e5 * 2.4e-6, 0.001]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Dersin deneyinde sargılar yardımlaşan seri bağlanınca akım ≈ 8,5 mA, karşıt bağlanınca ≈ 76 mA ölçülüyor. Bir öğrenci “karşıt bağlantıda akım arttı, demek ki sargılar birbirini kısa devre etti” diyor. Ölçümü yorumla.',
          solution: [
            'Kısa devre değil, eşdeğer endüktansın azalmasıdır: karşıt bağlantıda akılar birbirini kısmen yok eder.',
            'L_karşıt = L₁ + L₂ − 2M = 2 + 0,5 − 2 = 0,5 H; L_yard = 4,5 H. Akım reaktansla ters orantılı: 76/8,5 ≈ 9 = 4,5/0,5.',
            'Ölçümler modelle tutarlı ve M = (4,5 − 0,5)/4 = 1 H verir; k = 1.',
            'Pratik not: k ≈ 1 ve L₁ = 4L₂ olduğu için karşıt bağlantıda endüktans çok küçülür ve akım artar; gerçek bir trafoda bu, sargı dirençleri ve doyma yüzünden ısınmaya yol açabilir.',
            'Beklenen noktalar: L ± 2M, oran 9, M ve k’nın çıkarılması, “kısa devre” iddiasının yanlışlığı.',
          ],
          answer: 'Akım artışı eşdeğer endüktansın 4,5 H’den 0,5 H’e düşmesindendir (L₁ + L₂ − 2M); kısa devre yok.',
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Bir trafonun primer endüktansı sekonder açıkken 2 H ölçülüyor; sekonder kısa devre edilince primerden görülen endüktans 0,08 H’e düşüyor. Bağlaşım katsayısı k nedir? L₂ = 0,5 H ise M kaçtır?',
          given: ['L₁ = 2 H (sekonder açık)', 'L_kd = 0,08 H (sekonder kısa)', 'L₂ = 0,5 H'],
          hint: 'Sekonder kısa: Z_giriş = jωL₁ + ω²M²/(jωL₂).',
          solution: [
            'Kısa sekonderde Z_giriş = jωL₁ + ω²M²/(jωL₂) = jω(L₁ − M²/L₂) = jωL₁(1 − k²).',
            `1 − k² = 0,08/2 = 0,04 → k = √0,96 = ${fmt(SC_k, 4)}.`,
            `M = k·√(L₁L₂) = ${fmt(SC_k, 4)} × 1 = ${fmt(SC_M, 3)} H.`,
            `Sağlama: L₁ − M²/L₂ = 2 − ${fmt(SC_M ** 2, 3)}/0,5 = ${fmt(SC_Lsc2, 3)} H ✓.`,
          ],
          answer: `k ≈ ${fmt(SC_k, 3)}, M ≈ ${fmt(SC_M, 2)} H`,
          verify: [[SC_Lsc2, SC.Lsc, 0.001], [SC_k, 0.9798, 0.001]],
        },
        {
          kind: 'kavram', diff: 3,
          q: 'İdeal trafo, bağlaşımlı bobin modelinin hangi sınır durumudur? Bu sınırda V₂/V₁ = n = √(L₂/L₁) olduğunu ve primer akımının neden yalnız yüke bağlı kaldığını açıkla.',
          solution: [
            'İdeal trafo: k = 1 (kaçak akı yok) ve L₁, L₂ → ∞ (mıknatıslama akımı sıfır), L₂/L₁ = n² sabit.',
            'k = 1 iken M = √(L₁L₂). Açık devre: V₂/V₁ = jωM·I₁/(jωL₁·I₁) = M/L₁ = √(L₂/L₁) = n. Sargı sayısı oranıyla aynı, çünkü L ∝ N².',
            'Yüklü durumda V₁ = jωL₁I₁ + jωMI₂; L₁ → ∞ iken I₁ sonlu kalabilmesi için I₁ ≈ −(M/L₁)·I₂ = −n·I₂ olmalıdır: primer akımı yalnız sekonder akımıyla (yükle) belirlenir.',
            'Gerçek trafoda sonlu L₁ küçük bir mıknatıslama akımı, k < 1 ise kaçak endüktans (yük altında gerilim düşümü) bırakır.',
          ],
          answer: 'k = 1 ve L₁, L₂ → ∞ (oran sabit) sınırı; M/L₁ = √(L₂/L₁) = n, mıknatıslama akımı sıfıra gider ve I₁ = −n·I₂ olur.',
        },
      ],
    },
    // ------------------------------------------------------------------ 29.5
    {
      id: 'l29-suzgec',
      intro: [
        { h: 'Aynı devre, iki süzgeç' },
        { p: 'Seri RLC devresinde çıkış **R** üzerinden alınırsa **bant geçiren**, **L + C** kolu üzerinden alınırsa **bant durduran (çentik)** süzgeç elde edilir. İki çıkışın toplamı girişe eşittir: H_BG + H_BD = 1.' },
        { formula: 'H_BG(s) = (s·R/L) / (s² + s·R/L + 1/(LC))\nH_BD(s) = (s² + 1/(LC)) / (s² + s·R/L + 1/(LC))', where: 'R: kayıp dahil toplam seri direnç. Paydaki s² + ω₀² terimi ω₀’da sıfır olur: çentik.' },
        { formula: 'f₀ = 1 / (2π√(LC))    Q = √(L/C) / R    BG = f₀/Q = R/(2πL)\nf₁,₂ = f₀·(√(1 + 1/(4Q²)) ∓ 1/(2Q))    f₁·f₂ = f₀²', where: `Dersin çentiği (R = 200 Ω, r = 10 Ω, L = 1 H, C = 10 µF): f₀ ≈ ${fmt(f0, 2)} Hz, Q ≈ ${fmt(Qn, 3)}, BG ≈ ${fmt(BWn, 2)} Hz, f₁ ≈ ${fmt(f1, 1)} Hz, f₂ ≈ ${fmt(f2, 1)} Hz.` },
        { p: `Kesim frekansları f₀’a göre **geometrik** olarak simetriktir (oranları eşit), aritmetik olarak değil. Gerçek bobinin sargı direnci r, çentiğin dibini sınırlar: |H(f₀)| = r/(R + r) ≈ %${fmt(DEPTH * 100, 2)} (≈ ${fmtS(DEPTHdB, 1)} dB).` },
        { h: 'Ölçekleme' },
        { table: { head: ['Ölçekleme', 'R', 'L', 'C', 'Değişen', 'Korunan'], rows: [['Empedans (k_m)', '× k_m', '× k_m', '÷ k_m', 'empedans düzeyi', 'f₀, Q'], ['Frekans (k_f)', 'aynı', '÷ k_f', '÷ k_f', 'f₀ → k_f·f₀', 'Q, empedans düzeyi']] } },
        { p: 'Normalize bir prototipten (R = 1 Ω, L = 1 H, C = 1 F, ω₀ = 1 rad/s) gerçek değerlere geçmek için iki ölçekleme birlikte uygulanır: L′ = k_m/k_f, C′ = 1/(k_m·k_f).' },
        { box: 'mistake', text: 'BG’yi f₀ etrafında aritmetik simetrik sanıp f₁ = f₀ − BG/2 yazmak. Düşük Q’da bu ciddi hata verir; doğru bağıntı f₁·f₂ = f₀², f₂ − f₁ = BG.' },
        { box: 'warn', text: 'Çentik süzgeci eleman toleransına duyarlıdır: f₀ ∝ 1/√(LC) olduğundan C’de %5’lik sapma f₀’ı ≈ %2,4 kaydırır; dar ve derin bir çentik hedef frekansı kaçırabilir.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Seri RLC devresinden hem bant geçiren hem bant durduran süzgeç nasıl elde edilir? Neden H_BG + H_BD = 1 olduğunu açıkla.',
          solution: [
            'Seri devrede aynı akım R’den ve L + C kolundan geçer. Çıkış R üzerinden alınırsa bant geçiren, L + C üzerinden alınırsa bant durduran olur.',
            'f₀’da L ve C’nin reaktansları birbirini götürür: L + C kolunun gerilimi sıfıra iner (çentik), giriş tümüyle R üzerinde kalır (geçirme tepesi).',
            'KVL: V_giriş = V_R + V_LC. İki tarafı V_giriş’e bölünce H_BG + H_BD = 1 (karmaşık olarak).',
          ],
          answer: 'Çıkış R’den → bant geçiren, L + C’den → bant durduran; KVL gereği iki çıkışın toplamı girişe eşittir.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'L = 1 H ve C = 10 µF ile kurulan seri rezonans devresinin merkez frekansı kaç Hz’dir?',
          given: ['L = 1 H', 'C = 10 µF'],
          solution: [
            'LC = 10⁻⁵ s² → √(LC) = 3,162 ms.',
            `f₀ = 1/(2π × 3,162·10⁻³) = ${fmt(f0, 2)} Hz (ω₀ = ${fmt(w0, 1)} rad/s).`,
          ],
          answer: `f₀ ≈ ${fmt(f0, 1)} Hz`,
          verify: [[f0, 50.329, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Merkez frekansı 2 kHz, kalite faktörü 8 olan bant geçiren süzgecin bant genişliği nedir? Kesim frekanslarının çarpımı neye eşittir?',
          given: ['f₀ = 2 kHz', 'Q = 8'],
          solution: [
            `BG = f₀/Q = 2000/8 = ${fmt(BPQ_BW, 0)} Hz.`,
            'f₁·f₂ = f₀² = 4·10⁶ Hz².',
          ],
          answer: `BG = ${fmt(BPQ_BW, 0)} Hz; f₁·f₂ = 4·10⁶ Hz²`,
          verify: [[BPQ_BW, 250, 0.001]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Dersin çentik süzgecinde R = 200 Ω, bobinin sargı direnci r = 10 Ω, L = 1 H, C = 10 µF. Q ve bant genişliğini iki yoldan hesapla.',
          given: ['R + r = 210 Ω', 'L = 1 H, C = 10 µF'],
          solution: [
            `√(L/C) = √(10⁵) = ${fmt(Math.sqrt(F.L / F.C), 1)} Ω → Q = ${fmt(Math.sqrt(F.L / F.C), 1)}/210 = ${fmt(Qn, 3)}.`,
            `BG = f₀/Q = ${fmt(f0, 2)}/${fmt(Qn, 3)} = ${fmt(BWn, 2)} Hz.`,
            `İkinci yol: BG = (R + r)/(2πL) = 210/6,283 = ${fmt(BWn2, 2)} Hz ✓.`,
            'Q ≈ 1,5: geniş, sığ kenarlı bir çentik.',
          ],
          answer: `Q ≈ ${fmt(Qn, 2)}, BG ≈ ${fmt(BWn, 1)} Hz`,
          verify: [[BWn, BWn2, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Aynı çentiğin alt ve üst kesim frekanslarını (|H| = 0,707) bul. f₀’a aritmetik uzaklıklarını karşılaştır ve f₁·f₂ = f₀², f₂ − f₁ = BG bağıntılarını denetle.',
          given: [`f₀ ≈ ${fmt(f0, 2)} Hz`, `Q ≈ ${fmt(Qn, 3)}`],
          solution: [
            `1/(2Q) = ${fmt(1 / (2 * Qn), 4)}; √(1 + 1/(4Q²)) = ${fmt(Math.sqrt(1 + 1 / (4 * Qn * Qn)), 4)}.`,
            `f₁ = f₀ × (${fmt(Math.sqrt(1 + 1 / (4 * Qn * Qn)) - 1 / (2 * Qn), 4)}) = ${fmt(f1, 2)} Hz; f₂ = f₀ × (${fmt(Math.sqrt(1 + 1 / (4 * Qn * Qn)) + 1 / (2 * Qn), 4)}) = ${fmt(f2, 2)} Hz.`,
            `Uzaklıklar: f₀ − f₁ = ${fmt(f0 - f1, 1)} Hz, f₂ − f₀ = ${fmt(f2 - f0, 1)} Hz: eşit değil (geometrik simetri).`,
            `f₁·f₂ = ${fmt(f1 * f2, 1)} = f₀² = ${fmt(f0 * f0, 1)} ✓; f₂ − f₁ = ${fmt(f2 - f1, 2)} Hz = BG ✓.`,
          ],
          answer: `f₁ ≈ ${fmt(f1, 1)} Hz, f₂ ≈ ${fmt(f2, 1)} Hz`,
          verify: [[f1 * f2, f0 * f0, 0.001], [f2 - f1, BWn2, 0.001], [Hbs(f1), Math.SQRT1_2, 0.01]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Çentiğin dibinde (f = f₀) |H| = V_çıkış/V_giriş ne olur? Desibel olarak ifade et. Neden sıfır değildir?',
          given: ['R = 200 Ω, r = 10 Ω', 'Çıkış L (r dahil) + C kolundan'],
          solution: [
            'f₀’da ωL = 1/(ωC): L + C kolunun reaktansı sıfır, geriye yalnız sargı direnci r kalır.',
            `|H(f₀)| = r/(R + r) = 10/210 = ${fmt(DEPTH, 4)} (%${fmt(DEPTH * 100, 2)}).`,
            `dB: 20·log₁₀(${fmt(DEPTH, 4)}) = ${fmtS(DEPTHdB, 1)} dB.`,
            `Karmaşık hesapla (f = f₀’da tam devre) |H| = ${fmt(H0, 4)} ✓. Sıfır olmamasının nedeni bobinin kaybıdır; ideal bobinle çentik sonsuz derin olurdu.`,
          ],
          answer: `|H(f₀)| ≈ ${fmt(DEPTH, 3)} (≈ ${fmtS(DEPTHdB, 1)} dB)`,
          verify: [[H0, DEPTH, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Aynı çentik süzgecinde giriş 20 Hz iken |H| kaçtır? (Çıkış, r dahil L + C kolu üzerinde.)',
          given: ['f = 20 Hz', 'R = 200 Ω, r = 10 Ω, L = 1 H, C = 10 µF'],
          hint: 'Önce L + C kolunun empedansını karmaşık olarak yaz.',
          solution: [
            `ω = 2π·20 = ${fmt(2 * Math.PI * 20, 2)} rad/s; ωL = ${fmt(2 * Math.PI * 20, 1)} Ω, 1/(ωC) = ${fmt(1 / (2 * Math.PI * 20 * F.C), 1)} Ω.`,
            `Z_LC = 10 + j(${fmt(2 * Math.PI * 20, 1)} − ${fmt(1 / (2 * Math.PI * 20 * F.C), 1)}) = 10 − j${fmt(1 / (2 * Math.PI * 20 * F.C) - 2 * Math.PI * 20, 1)} Ω.`,
            `|H| = |Z_LC|/|200 + Z_LC| = ${fmt(H20, 3)}.`,
            `Sağlama: 1 − H_BG ile de aynı: ${fmt(H20b, 3)}. Çentiğin dışında giriş neredeyse olduğu gibi geçer.`,
          ],
          answer: `|H(20 Hz)| ≈ ${fmt(H20, 2)}`,
          verify: [[H20, H20b, 0.001]],
        },
        {
          kind: 'turetme', diff: 3,
          q: 'Seri RLC’de L + C kolu üzerinden alınan çıkış için H_BD(s)’yi türet; standart biçime getir ve kutup polinomundan BG = R/(2πL) ile f₁·f₂ = f₀² bağıntılarını göster.',
          solution: [
            'Gerilim bölücü: H_BD = (sL + 1/(sC)) / (R + sL + 1/(sC)). Pay ve paydayı sC/(LC) ile çarp: H_BD = (s² + 1/(LC)) / (s² + s·R/L + 1/(LC)).',
            'Standart biçim: (s² + ω₀²)/(s² + s·ω₀/Q + ω₀²) → ω₀² = 1/(LC), ω₀/Q = R/L → Q = ω₀L/R = √(L/C)/R.',
            's = jω: |H|² = (ω₀² − ω²)² / [(ω₀² − ω²)² + (ωR/L)²]. |H|² = 1/2 için |ω₀² − ω²| = ω·R/L.',
            'İki pozitif kök: ω² ± ω·R/L − ω₀² = 0 → ω₂ − ω₁ = R/L (kökler farkı) ve ω₁·ω₂ = ω₀² (Vieta).',
            'Hz cinsinden: BG = (R/L)/(2π) = R/(2πL) = f₀/Q ve f₁·f₂ = f₀².',
          ],
          answer: 'H_BD = (s² + 1/LC)/(s² + sR/L + 1/LC); |ω₀² − ω²| = ωR/L’nin kökleri ω₂ − ω₁ = R/L, ω₁ω₂ = ω₀² verir.',
        },
        {
          kind: 'tasarim', diff: 2,
          q: 'Çıkışı R üzerinden alınan seri RLC ile merkez frekansı 1 kHz, bant genişliği 100 Hz olan bir bant geçiren süzgeç tasarla. R = 100 Ω kullan; L ve C’yi seç, Q’yu denetle ve eleman seçimini gerekçelendir.',
          given: ['f₀ = 1 kHz', 'BG = 100 Hz', 'R = 100 Ω (kaynak direnci dahil toplam)'],
          solution: [
            `BG = R/(2πL) → L = 100/(2π·100) = ${fmt(BPD_L * 1000, 1)} mH.`,
            `C = 1/(ω₀²L) = 1/((2π·1000)² × ${fmt(BPD_L, 4)}) = ${fmt(BPD_C * 1e9, 1)} nF.`,
            `Denetim: Q = √(L/C)/R = ${fmt(Math.sqrt(BPD_L / BPD_C), 0)}/100 = ${fmt(BPD_Q, 1)} = f₀/BG ✓.`,
            'Gerekçe: R kaynak iç direncini ve bobinin sargı direncini de içermelidir; bobinin r’si ihmal edilemezse R direnci o kadar küçültülür. Standart değerler: 150 mH + 10 mH ayarlı bobin, 150 nF + 10 nF kondansatör; ince ayar f₀’ı ölçerek yapılır.',
          ],
          answer: `L ≈ ${fmt(BPD_L * 1000, 0)} mH, C ≈ ${fmt(BPD_C * 1e9, 0)} nF, Q = 10`,
          verify: [[BPD_Q, 10, 0.001], [BPD_L, 0.15915, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Normalize bant geçiren prototip R = 1 Ω, L = 1 H, C = 1 F (ω₀ = 1 rad/s). Bunu R = 600 Ω, f₀ = 1 kHz olacak biçimde ölçekle: L ve C kaç olur?',
          given: ['k_m = 600', 'k_f = ω₀′/ω₀ = 2π·1000'],
          solution: [
            `k_m = 600; k_f = 2π·1000 = ${fmt(SCL_kf, 1)}.`,
            `L′ = L·k_m/k_f = 600/${fmt(SCL_kf, 1)} = ${fmt(SCL_L * 1000, 2)} mH.`,
            `C′ = C/(k_m·k_f) = 1/(600 × ${fmt(SCL_kf, 1)}) = ${fmt(SCL_C * 1e9, 1)} nF.`,
            `Denetim: f₀ = 1/(2π√(L′C′)) = ${fmt(SCL_f, 1)} Hz; Q = √(L′/C′)/R′ = 1 (prototipteki gibi).`,
          ],
          answer: `L ≈ ${fmt(SCL_L * 1000, 1)} mH, C ≈ ${fmt(SCL_C * 1e9, 0)} nF`,
          verify: [[SCL_f, 1000, 0.001], [Math.sqrt(SCL_L / SCL_C) / SCL.R, 1, 0.001]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: '50 Hz şebeke uğultusunu bastırmak için pasif seri RLC çentik tasarlanacak: f₀ = 50 Hz, BG = 10 Hz (Q = 5). Önce R = 1 kΩ, sonra R = 100 Ω için gereken L ve C’yi bul. Sonuçları yorumla: hangisi uygulanabilir, düşük frekanslı dar çentikler için hangi yollar seçilir?',
          given: ['f₀ = 50 Hz, BG = 10 Hz', 'BG = R/(2πL)'],
          solution: [
            `R = 1 kΩ: L = 1000/(2π·10) = ${fmt(NH_L1, 2)} H. Bu, demir çekirdekli büyük bir bobindir: ağır, doymaya ve uğultu toplamaya açık; uygulanamaz.`,
            `R = 100 Ω: L = 100/(2π·10) = ${fmt(NH_L2, 3)} H, C = 1/(ω₀²L) = ${fmt(NH_C2 * 1e6, 2)} µF (Q = ${fmt(NH_Q, 1)} ✓). Hâlâ büyük bir bobin; ayrıca süzgeci süren kaynağın çıkış direnci 100 Ω’un yanında küçük olmalı ve bobinin sargı direnci (r) çentik derinliğini r/(R + r) ile sınırlar.`,
            'Yorum: BG = R/(2πL) bağıntısı düşük frekansta dar çentik için büyük L/R oranı ister. Bu yüzden pratikte bobinsiz çözümler seçilir: ikiz-T RC çentiği, op-amp’lı aktif çentik ya da bobini taklit eden jiratör (op-amp + C).',
            'Değerlendirme: L ve C’nin doğru bulunması, büyüklüklerin pratik açıdan eleştirilmesi, kaynak/sargı direncinin etkisi ve alternatiflerin gerekçelendirilmesi.',
          ],
          answer: `R = 1 kΩ → L ≈ ${fmt(NH_L1, 1)} H (uygulanamaz); R = 100 Ω → L ≈ ${fmt(NH_L2, 2)} H, C ≈ ${fmt(NH_C2 * 1e6, 2)} µF. Pratikte aktif/RC çentik tercih edilir.`,
          verify: [[NH_Q, 5, 0.001], [1 / (2 * Math.PI * Math.sqrt(NH_L2 * NH_C2)), 50, 0.001]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Dersin çentiğinde kuramsal dip r/(R + r) ≈ %4,8 iken ölçümde %5–6 dolayında bir değer görülüyor. Bu farkı yorumla. Çentiği derinleştirmek için ne yapılabilir ve bunun bant genişliğine etkisi ne olur?',
          solution: [
            'Dip çok dar bir noktadır: frekans f₀’a tam oturmazsa reaktans sıfır olmaz ve |H| hızla büyür; ölçümün biraz yüksek çıkması beklenir. Eleman toleransları ve ölçüm cihazının çözünürlüğü de katkı verir.',
            'Derinliği belirleyen r/(R + r) oranıdır: daha derin çentik için daha düşük kayıplı (kalın telli, yüksek Q’lu) bobin seçilir ya da R büyütülür.',
            'R büyütülürse BG = (R + r)/(2πL) de büyür: çentik derinleşir ama genişler; yakın frekanslar da zayıflatılır.',
            'Dar ve derin çentik için r’yi küçültmek (bobin kalitesi) ve L/C oranıyla Q’yu ayarlamak gerekir.',
            'Beklenen noktalar: dar dip ve frekans hatası, r’nin rolü, R–BG ilişkisi, tasarım ödünleşimi.',
          ],
          answer: 'Fark dar dibin tam bulunamamasından ve toleranslardan gelir. Derinleştirmek için r küçültülür ya da R büyütülür; R büyürse çentik genişler.',
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Dersin çentiğinde kondansatör toleransı yüzünden C %5 büyük çıkıyor (10,5 µF). Çentik frekansı yüzde kaç kayar? Asıl hedef frekansta (≈ 50,33 Hz) |H| ne olur?',
          given: ['C′ = 1,05·C', 'R = 200 Ω, r = 10 Ω, L = 1 H'],
          solution: [
            `f₀′ = f₀/√1,05 = ${fmt(f0tol, 2)} Hz → kayma ${fmtS(dfrel, 2)} % (yaklaşık −%2,5 = −½·%5: f₀ ∝ C^(−1/2)).`,
            `Hedef frekansta artık ωL ≠ 1/(ωC′): Z_LC = 10 + j(${fmt(w0 * F.L, 1)} − ${fmt(1 / (w0 * F.C * TOL), 1)}) Ω.`,
            `|H| = |Z_LC|/|200 + Z_LC| = ${fmt(Htol, 3)} (%${fmt(Htol * 100, 1)}); toleranssız %${fmt(DEPTH * 100, 1)} idi.`,
            `Yorum: zayıflama ≈ ${fmt(-DEPTHdB, 0)} dB’den ≈ ${fmt(-20 * Math.log10(Htol), 0)} dB’e geriledi. Q büyüdükçe aynı kayma çok daha büyük bir kayıp yaratır; dar çentiklerde ayarlanabilir eleman ya da sıkı toleranslı (%1) kondansatör gerekir.`,
          ],
          answer: `f₀ ≈ ${fmt(f0tol, 2)} Hz (${fmtS(dfrel, 1)} %); hedefte |H| ≈ ${fmt(Htol, 3)}`,
          verify: [[dfrel / 100, Math.pow(1.05, -0.5) - 1, 0.001], [f0tol, 49.116, 0.001], [Htol, cabs(csub(cx(1), cdiv(cx(F.R), cx(F.R + F.r, w0 * F.L - 1 / (w0 * F.C * TOL))))), 0.001]],
        },
      ],
    },
  ],
};
