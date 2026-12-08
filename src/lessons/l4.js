// Seviye 4 — Yarı iletkenler ve analog devreler
import { lab, first, comps, I, V, rep, plot, sketch, sym, ARROW_DEF, lit, preset } from './kit.js';
import { BJT_MODELS, NMOS_MODELS, LED_COLORS } from '../parts/semi.js';
import { ldrR } from '../parts/basic.js';

// ---------------------------------------------------------------- konu anlatımı için sayılar (elle yazılmaz, buradan üretilir)
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const grp = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
/** E12 serisinde r’yi aşmayan en büyük değer (baz direncini küçük tarafa yuvarlamak doyumu korur) */
const stdDown = (r) => {
  let best = 10;
  for (let d = 1; d <= 1e6; d *= 10) for (const e of E12) if (e * d <= r + 1e-9) best = e * d;
  return best;
};
const ohm = (r) => (r >= 1e6 ? `${fmt(r / 1e6, r % 1e6 ? 1 : 0)} MΩ` : r >= 1000 ? `${fmt(r / 1000, r % 1000 ? 1 : 0)} kΩ` : `${fmt(r, 0)} Ω`);
const BC = BJT_MODELS.npn.BC547; // simülatördeki BC547: β = bf
const VBE = 0.7;
const VCES = 0.1;

// 4.1 — transistör anahtar
const T1 = { V: 9, RC: 470, RB: 10000 };
const T1E1 = { ib: 40e-6 };
T1E1.ic = BC.bf * T1E1.ib;
T1E1.ie = T1E1.ic + T1E1.ib;
const T1E2 = { V: 12, vf: LED_COLORS.red.vf, R: 680, vpin: 5, bmin: 100, k: 5 };
T1E2.ic = (T1E2.V - T1E2.vf - VCES) / T1E2.R;
T1E2.ibMin = T1E2.ic / T1E2.bmin;
T1E2.ib = T1E2.ibMin * T1E2.k;
T1E2.rb = (T1E2.vpin - VBE) / T1E2.ib;
T1E2.rbStd = stdDown(T1E2.rb);
T1E2.ipin = (T1E2.vpin - VBE) / T1E2.rbStd;
T1E2.pSat = VCES * T1E2.ic;
T1E2.vHalf = (T1E2.V - T1E2.vf) / 2;
T1E2.iHalf = T1E2.vHalf / T1E2.R;
T1E2.pHalf = T1E2.vHalf * T1E2.iHalf;
const T1E3 = { rb: 47000 };
T1E3.icMax = (T1.V - VCES) / T1.RC;
T1E3.ib = (T1.V - VBE) / T1E3.rb;
T1E3.bib = BC.bf * T1E3.ib;
T1E3.ratio = T1E3.bib / T1E3.icMax;
T1E3.rbLim = ((T1.V - VBE) * BC.bf) / T1E3.icMax;

// 4.2 — β ve aktif bölge
const T2 = { V: 9, RC: 470 };
const ALPHA = BC.bf / (BC.bf + 1);
const betaOf = (a) => a / (1 - a);
const T2E1 = { ib: 40e-6, ic: 9.2e-3 };
T2E1.beta = T2E1.ic / T2E1.ib;
const T2E2 = { rb: 330000 };
T2E2.ib = (T2.V - VBE) / T2E2.rb;
T2E2.ic = BC.bf * T2E2.ib;
T2E2.vce = T2.V - T2E2.ic * T2.RC;
T2E2.p = T2E2.vce * T2E2.ic;
const T2E3 = { RC: 1000 };
T2E3.icSat = (T2.V - VCES) / T2E3.RC;
T2E3.ibEdge = T2E3.icSat / BC.bf;
T2E3.rbEdge = (T2.V - VBE) / T2E3.ibEdge;
const t2Row = (rb) => {
  const ib = (T2.V - VBE) / rb;
  const icMax = (T2.V - VCES) / T2.RC;
  const sat = BC.bf * ib > icMax;
  const ic = sat ? icMax : BC.bf * ib;
  return [ohm(rb), fmt(ib * 1e6, 1), fmt(ic * 1e3, 1), sat ? `≈ ${fmt(VCES, 1)}` : fmt(T2.V - ic * T2.RC, 1), sat ? '**Doyum**' : 'Aktif'];
};

// 4.3 — güç sürme
const T3 = { V: 12, RB: 2200, vbe: 1.4, beta: 1000, Rm: 20 };
T3.ib = (T3.V - T3.vbe) / T3.RB;
T3.icCap = T3.beta * T3.ib;
T3.iMax = T3.V / T3.Rm;
T3.ratio = T3.icCap / T3.iMax;
const T3E1 = { b1: 30, b2: 40 };
T3E1.approx = T3E1.b1 * T3E1.b2;
T3E1.exact = T3E1.b1 * T3E1.b2 + T3E1.b1 + T3E1.b2;
const NM = NMOS_MODELS;
/** Simülatördeki kare yasası modelinde küçük V_DS için iletim direnci: 1 / (k · (V_GS − V_th)) */
const rOn = (m, vgs) => (vgs > m.vth ? 1 / (m.k * (vgs - m.vth)) : Infinity);
const T3E3 = { I: 2, vceD: 1.0 };
T3E3.pD = T3E3.vceD * T3E3.I;
T3E3.r5 = rOn(NM.IRLZ44N, 5);
T3E3.p5 = T3E3.I ** 2 * T3E3.r5;
T3E3.r33 = rOn(NM.IRLZ44N, 3.3);
T3E3.p33 = T3E3.I ** 2 * T3E3.r33;
const rOnTxt = (m, vgs) => {
  const r = rOn(m, vgs);
  if (!Number.isFinite(r)) return 'iletmez';
  return r >= 1 ? `${fmt(r, 2)} Ω` : `${fmt(r * 1000, 0)} mΩ`;
};

// 4.4 — regülatör
const T4Z = { V: 9, vz: 5.1, il: 0.01, izmin: 0.005 };
T4Z.r = (T4Z.V - T4Z.vz) / (T4Z.il + T4Z.izmin);
T4Z.rStd = stdDown(T4Z.r);
T4Z.itot = (T4Z.V - T4Z.vz) / T4Z.rStd;
T4Z.iz = T4Z.itot - T4Z.il;
T4Z.pR = (T4Z.V - T4Z.vz) * T4Z.itot;
T4Z.pZ = T4Z.vz * T4Z.iz;
const T4E2 = { vin: 9, vout: 5, RL: 100, iq: 0.005 };
T4E2.il = T4E2.vout / T4E2.RL;
T4E2.p = (T4E2.vin - T4E2.vout) * T4E2.il;
T4E2.etaIdeal = T4E2.vout / T4E2.vin;
T4E2.pin = T4E2.vin * (T4E2.il + T4E2.iq);
T4E2.pout = T4E2.vout * T4E2.il;
T4E2.eta = T4E2.pout / T4E2.pin;
const T4E3 = { r1: 240, target: 3.3 };
T4E3.r2 = T4E3.r1 * (T4E3.target / 1.25 - 1);
T4E3.r2Std = stdDown(T4E3.r2);
T4E3.vout = 1.25 * (1 + T4E3.r2Std / T4E3.r1);

// 4.5 — op-amp
const T5 = { V: 9, Rtop: 10000, vneg: 4.5, rled: 470, vfW: LED_COLORS.white.vf };
T5.hi = T5.V - 1.5;
const vPlus = (lux) => (T5.V * ldrR(lux)) / (T5.Rtop + ldrR(lux));
const T5E1 = { vp: 2.4, vn: 2.5, A: 100000 };
T5E1.ideal = Math.round(T5E1.A * (T5E1.vp - T5E1.vn));
const T5E2 = { lux: 50, vn2: 3 };
T5E2.r = ldrR(T5E2.lux);
T5E2.vp = vPlus(T5E2.lux);
T5E2.rTh = (T5.Rtop * T5E2.vn2) / (T5.V - T5E2.vn2);
T5E2.luxTh = 10 * (T5E2.rTh / 10000) ** (-1 / 0.8); // simülatördeki LDR: R = 10 kΩ · (lx / 10)^−0,8
T5E2.iled = (T5.hi - T5.vfW) / T5.rled;
const T5E3 = { rf: 47000, rg: 10000, v1: 0.5, v2: 1.5 };
T5E3.G = 1 + T5E3.rf / T5E3.rg;
T5E3.o1 = T5E3.G * T5E3.v1;
T5E3.o2 = T5E3.G * T5E3.v2;

// 4.6 — 555
const LN2 = Math.log(2);
const T6 = { V: 9, R1: 1000, R2: 47000, C: 10e-6, rled: 330, vfR: LED_COLORS.red.vf };
const T6E1 = { R1: 10000, R2: 22000, C: 4.7e-6 };
T6E1.tH = LN2 * (T6E1.R1 + T6E1.R2) * T6E1.C;
T6E1.tL = LN2 * T6E1.R2 * T6E1.C;
T6E1.f = 1 / (T6E1.tH + T6E1.tL);
T6E1.D = T6E1.tH / (T6E1.tH + T6E1.tL);
const T6E2 = {};
T6E2.tH = LN2 * (T6.R1 + T6.R2) * T6.C;
T6E2.iled = (T6.V - T6.vfR) / T6.rled;
const T6E3 = { f: 2, C: 10e-6, R1: 1000 };
T6E3.r2 = (1.44 / (T6E3.f * T6E3.C) - T6E3.R1) / 2;
T6E3.r2Std = stdDown(T6E3.r2);
T6E3.fNew = 1.44 / ((T6E3.R1 + 2 * T6E3.r2Std) * T6E3.C);
T6E3.D = (T6E3.R1 + T6E3.r2Std) / (T6E3.R1 + 2 * T6E3.r2Std);


export const L4 = [
  // ------------------------------------------------------------------ 4.1
  {
    id: 'l4-transistor-anahtar',
    level: 4,
    title: '4.1 Transistör bir anahtardır',
    tagline: 'Küçük akımla büyük akımı kontrol etmek',
    duration: '25 dk',
    parts: ['Pil', 'Anahtar', 'NPN (BC547)', 'Dirençler', 'LED'],
    goals: ['NPN transistörün bacaklarını (C, B, E) tanımak', 'Baz akımının kollektör akımını açıp kapattığını görmek', 'Doyumda çalışan anahtar devresi için baz direncini hesaplamak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Bir röle bobini, küçük bir motor ya da bir metre LED şerit, mikrodenetleyici pininin verebileceğinden çok daha fazla akım ister. Çözüm, küçük bir kontrol akımıyla büyük bir yük akımını açıp kapatan **elektronik bir anahtar**dır: transistör. Mekanik anahtarın aksine aşınmaz ve saniyede binlerce kez açılıp kapanabilir.' },
      { box: 'life', text: 'Arduino pini en fazla ~20–40 mA verebilir. Bir röleyi, motoru ya da çok sayıda LED’i sürmek için pin bir transistörün bazını sürer, büyük akımı transistör taşır.' },
      { h: 'Üç bacaklı yarı iletken' },
      { p: 'Bipolar transistör (BJT) iki p-n ekleminden oluşur. NPN tipinde: **Kollektör (C)**, **Baz (B)**, **Emiter (E)**. Bazdan emitere küçük bir akım (I_B) akınca, kollektörden emitere çok daha büyük bir akım (I_C) akabilir.' },
      { p: 'Neden böyle? NPN’de emiter çok **katkılıdır** (içine bol serbest elektron verecek atomlar eklenmiştir), baz ise çok ince ve az katkılıdır. Baz–emiter eklemi ~0,7 V ile iletime girince emiterden baza elektronlar akar; çok azı bazda kalıp baz akımını oluşturur, çoğu ince bazı geçip kollektöre kapılır. Bu yüzden küçük bir I_B, kendisinin β katı bir I_C’ye yol açar.' },
      { formula: 'I_C = β · I_B        I_E = I_C + I_B', where: `β (hFE): akım kazancı. Gerçek BC547’lerde 110–800 arasında değişir; simülatördeki BC547 modelinde β = ${BC.bf}. Baz–emiter gerilimi iletimde ≈ 0,7 V.` },
      { fig: sketch(`${ARROW_DEF}<circle cx="190" cy="85" r="34" class="sk-s"/><path class="sk-s" d="M178 60 V110 M120 85 H178 M178 72 L210 52 V25 M178 98 L210 118 V150"/><path class="sk-a" d="M196 110 L208 117" marker-end="url(#ar)"/>${sym.text(110, 80, 'B', 'sk-m')}${sym.text(222, 30, 'C', 'sk-m')}${sym.text(222, 150, 'E', 'sk-m')}${sym.arrow(260, 25, 260, 140, 'I_C')}${sym.arrow(60, 70, 110, 70, 'I_B')}`, 340, 165), caption: 'NPN transistör: oku emiterde, dışarı doğru.' },
      { box: 'note', title: 'Benzetme ve sınırı', text: 'Transistörü bir su vanasına benzetebilirsin: koluna (baz) dokunan küçük bir el, borudaki (kollektör → emiter) büyük akışı yönetir. Benzetme şurada bozulur: vananın kolu çevrilince öyle kalır, transistörde ise baz akımı **sürekli** akmalıdır; kesilirse anahtar açılır.' },
      { table: { head: ['Bacak', 'Adı', 'Görevi', 'Uygulama devresinde'], rows: [['**C**', 'Kollektör', 'Yük akımının girdiği uç', 'LED’in katoduna'], ['**B**', 'Baz', 'Kontrol ucu: küçük akım buradan girer', `${ohm(T1.RB)} üzerinden anahtara`], ['**E**', 'Emiter (oklu uç)', 'I_C ve I_B birlikte buradan çıkar', 'Pilin − ucuna (GND)']] } },
      { h: 'Üç çalışma bölgesi' },
      { table: { head: ['Bölge', 'Koşul', 'Davranış'], rows: [['**Kesim**', 'V_BE < 0,6 V, I_B ≈ 0', 'Açık anahtar: I_C ≈ 0'], ['**Aktif**', 'I_C = β·I_B, V_CE > ~0,3 V', 'Yükselteç'], ['**Doyum**', 'β·I_B, yükün izin verdiğinden büyük', 'Kapalı anahtar: V_CE ≈ 0,1–0,2 V']] } },
      { p: 'Anahtar olarak yalnız iki uç bölge kullanılır. **Kesimde** (cutoff) transistör açık anahtardır. **Doyumda** (saturation) β·I_B yükün izin verdiği akımı aşar; transistör “daha fazla açılamaz” ve akımı yük belirler. Aradaki **aktif bölge** yükselteçlerindir (Ders 4.2).' },
      { p: `Neden doyum? Transistörde harcanan güç P = V_CE · I_C’dir; doyumda V_CE çok küçüktür: ${fmt(T1E2.ic * 1000, 1)} mA’lik bir yükte P ≈ ${fmt(VCES, 1)} V × ${fmt(T1E2.ic * 1000, 1)} mA ≈ ${fmt(T1E2.pSat * 1000, 1)} mW. Yarı açık kalsa (V_CE ≈ ${fmt(T1E2.vHalf, 1)} V, I_C ≈ ${fmt(T1E2.iHalf * 1000, 1)} mA) ${fmt(T1E2.pHalf * 1000, 0)} mW harcar: yaklaşık ${Math.round(T1E2.pHalf / T1E2.pSat)} katı.` },
      { h: 'Anahtar tasarımı' },
      { steps: ['Yükün akımını bul: I_C = (V − V_yük − V_CE(sat)) / R_yük.', 'Gerekli en küçük baz akımı: I_B = I_C / β_min.', 'Güvenli doyum için 3–10 kat fazlasını ver.', 'R_B = (V_sürücü − 0,7) / I_B.'] },
      { fig: sketch(`${ARROW_DEF}${sym.battery(40, 100, `${T1.V} V`)}${sym.wire([[40, 75], [40, 25], [260, 25], [260, 30]])}${sym.resistor(260, 55, `${T1.RC} Ω`, true)}${sym.wire([[260, 80], [260, 85]])}${sym.led(260, 110, 'LED', true)}${sym.wire([[260, 135], [260, 144]])}<path class="sk-s" d="M240 148 V172 M240 154 L260 144 M240 166 L260 176 V188"/><path class="sk-a" d="M248 170 L258 175" marker-end="url(#ar)"/>${sym.wire([[90, 25], [90, 160], [95, 160]])}${sym.dot(90, 25)}${sym.switch(120, 160, 'anahtar')}${sym.wire([[145, 160], [170, 160]])}${sym.resistor(195, 160, `R_B = ${ohm(T1.RB)}`)}${sym.wire([[220, 160], [240, 160]])}${sym.wire([[260, 188], [40, 188], [40, 125]])}${sym.text(232, 157, 'B', 'sk-t')}${sym.text(272, 148, 'C', 'sk-t')}${sym.text(272, 184, 'E', 'sk-t')}`, 380, 200), caption: 'Uygulama devresi: yük (direnç + LED) + ile kollektör arasında, emiter GND’de. Anahtar kapanınca baza akım girer.' },
      { box: 'example', text: '9 V, LED + 470 Ω, I_C ≈ 15 mA, β_min = 100 → I_B ≥ 0,15 mA. 5 kat güvenlik: 0,75 mA → R_B = (9 − 0,7) / 0,00075 ≈ 11 kΩ → **10 kΩ**.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: kollektör ve emiter akımı', q: `Simülatördeki BC547 (β = ${BC.bf}) aktif bölgede çalışıyor ve bazına ${fmt(T1E1.ib * 1e6, 0)} µA giriyor. Kollektör ve emiter akımları kaç mA?`, given: [`β = ${BC.bf}`, `I_B = ${fmt(T1E1.ib * 1e6, 0)} µA`], steps: [`I_C = β · I_B = ${BC.bf} × ${fmt(T1E1.ib * 1e6, 0)} µA = ${fmt(T1E1.ic * 1000, 1)} mA.`, `I_E = I_C + I_B = ${fmt(T1E1.ic * 1000, 2)} + ${fmt(T1E1.ib * 1000, 2)} = ${fmt(T1E1.ie * 1000, 2)} mA.`, `I_B, I_E’nin yalnızca %${fmt((T1E1.ib / T1E1.ie) * 100, 1)}’i: çoğu hesapta I_E ≈ I_C alınır.`], result: `I_C = ${fmt(T1E1.ic * 1000, 1)} mA, I_E = ${fmt(T1E1.ie * 1000, 2)} mA.`, verify: [T1E1.ic * 1000, 10, 0.001] } },
      { example: { title: 'Örnek 2: Arduino pininden baz direnci', q: `${T1E2.V} V’luk bir kaynaktan beslenen kırmızı LED + ${T1E2.R} Ω’luk yükü, ${T1E2.vpin} V’luk bir Arduino pini ile NPN üzerinden süreceksin. β_min = ${T1E2.bmin}, ${T1E2.k} kat güvenlik payı istiyorsun. Baz direnci ne olmalı?`, given: [`V = ${T1E2.V} V, R = ${T1E2.R} Ω`, `Kırmızı LED: Vf ≈ ${fmt(T1E2.vf, 1)} V`, `V_CE(sat) ≈ ${fmt(VCES, 1)} V, V_BE ≈ ${fmt(VBE, 1)} V`], steps: [`Yük akımı: I_C = (${T1E2.V} − ${fmt(T1E2.vf, 1)} − ${fmt(VCES, 1)}) / ${T1E2.R} ≈ ${fmt(T1E2.ic * 1000, 1)} mA.`, `En küçük baz akımı: I_C / β_min = ${fmt(T1E2.ibMin * 1000, 3)} mA; ${T1E2.k} kat pay: I_B = ${fmt(T1E2.ib * 1000, 3)} mA.`, `R_B = (${T1E2.vpin} − ${fmt(VBE, 1)}) / ${fmt(T1E2.ib * 1000, 3)} mA ≈ ${ohm(Math.round(T1E2.rb))}.`, `Standart değeri **küçük** tarafa yuvarla: ${ohm(T1E2.rbStd)}. Pin akımı ${fmt(T1E2.ipin * 1000, 2)} mA, sınırın çok altında.`], result: `R_B ≈ ${ohm(Math.round(T1E2.rb))} hesaplanır, ${ohm(T1E2.rbStd)} takılır.`, verify: [T1E2.rb, 5848, 0.01] } },
      { example: { title: 'Örnek 3: uygulama devresinde doyum sınırı', q: `Uygulamadaki devrede (${T1.V} V, ${T1.RC} Ω, LED) baz direncini ${ohm(T1E3.rb)} yaparsan transistör doyumda kalır mı? Doyum sınırı hangi R_B’dedir?`, given: [`β = ${BC.bf}`, `V_BE ≈ ${fmt(VBE, 1)} V, V_CE(sat) ≈ ${fmt(VCES, 1)} V`], steps: [`Yük akımına üst sınır (LED’i saymadan): I_C ≤ (${T1.V} − ${fmt(VCES, 1)}) / ${T1.RC} ≈ ${fmt(T1E3.icMax * 1000, 1)} mA.`, `${ohm(T1E3.rb)} ile baz akımı: I_B = (${T1.V} − ${fmt(VBE, 1)}) / ${ohm(T1E3.rb)} ≈ ${fmt(T1E3.ib * 1e6, 0)} µA.`, `β · I_B ≈ ${fmt(T1E3.bib * 1000, 1)} mA. Bu, ${fmt(T1E3.icMax * 1000, 1)} mA’lik üst sınırın ${fmt(T1E3.ratio, 1)} katı: transistör doyumda.`, `Sınır: β · (${T1.V} − ${fmt(VBE, 1)}) / R_B = ${fmt(T1E3.icMax * 1000, 1)} mA ⇒ R_B ≈ ${fmt(T1E3.rbLim / 1000, 0)} kΩ.`], result: `${ohm(T1E3.rb)} ile de doyum var; R_B ≈ ${fmt(T1E3.rbLim / 1000, 0)} kΩ’un üstünde doyum garanti değildir.`, verify: [T1E3.rbLim / 1000, 109.6, 0.01] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Bazı dirençsiz olarak 5 V’a bağlamak. Baz–emiter eklemi bir diyottur: 0,7 V’un üstünde akım üstel büyür, transistör de pin de zarar görür.' },
      { box: 'mistake', text: 'Yükü emiter tarafına koymak. Emiter bazın ~0,7 V altında kalır; 5 V’luk pinle sürülen yük en fazla ~4,3 V görür ve transistör doyuma giremez.' },
      { box: 'note', title: 'Simülatör ve gerçek', text: `Simülatördeki NPN’de β sabittir (BC547 için ${BC.bf}; tolerans ayarı onu değiştirmez), sıcaklık 25 °C kabul edilir ve Early etkisi modellenmez. Doyumda V_CE burada 0,1 V’un altına inebilir; gerçek BC547’de 0,1–0,3 V görürsün. Bacak sırası simülatörde hep C, B, E’dir; gerçek parçalarda kılıfa göre değişir (ör. 2N3904’te E, B, C).` },
      { recap: ['NPN’de küçük baz akımı büyük kollektör akımını kontrol eder: I_C = β·I_B, I_E = I_C + I_B.', 'Kesim = açık anahtar (I_B ≈ 0), doyum = kapalı anahtar (V_CE ≈ 0,1–0,2 V).', 'Anahtar tasarımı: I_C’yi yükten bul, I_B = I_C / β_min, 3–10 kat pay ver, R_B = (V_sürücü − 0,7) / I_B.', 'Doyumda transistör çok az güç harcar; yarı açıkken çok daha fazla ısınır.', 'NPN anahtarda yük + ile kollektör arasına, emiter GND’ye bağlanır.'] },
      { check: [{ q: 'Baz akımı 0,5 mA, kollektör akımı 40 mA. Emiterden çıkan akım kaç mA?', a: 'I_E = I_C + I_B = 40,5 mA. Baz akımı da emiterden çıkar.' }, { q: 'β·I_B = 60 mA çıkıyor ama yük en fazla 15 mA’e izin veriyor. Transistör hangi bölgede, I_C kaç?', a: 'Doyumda; I_C ≈ 15 mA. Akımı artık β değil, yük belirler.' }, { q: 'Baz direncini adım adım büyütürsen LED’e ne olur?', a: 'Bir noktaya kadar değişmez (doyum). β·I_B yükün akımının altına inince transistör aktif bölgeye geçer ve LED kısılmaya başlar.' }, { q: 'Bir NPN anahtarda yükü emiter ile GND arasına koymak neden kötü bir fikir?', a: 'Emiter bazdan ~0,7 V aşağıda kalır; transistör doyuma giremez, yük eksik gerilim alır ve transistör ısınır.' }] },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9, internalR: 0 }, -11, 0, 1);
      const s = L.add('switch', { closed: false }, -6, 4);
      const rb = L.add('resistor', { resistance: 10000 }, -1, 4);
      const q = L.add('npn', {}, 4, 2);
      const rc = L.add('resistor', { resistance: 470 }, -2, -5);
      const led = L.add('led', { color: 'green' }, 3, -3, 1);
      L.wire(L.T(b, '+'), L.T(s, 0), 'red');
      L.wire(L.T(s, 1), L.T(rb, 0), 'orange');
      L.wire(L.T(rb, 1), L.T(q, 'B'), 'orange');
      L.wire(L.T(b, '+'), L.T(rc, 0), 'red');
      L.wire(L.T(rc, 1), L.T(led, 'Anot'), 'yellow');
      L.wire(L.T(led, 'Katot'), L.T(q, 'C'), 'yellow');
      L.wire(L.T(q, 'E'), L.T(b, '−'), 'black');
      return L.c;
    },
    setupText: 'Yük devresi: 9 V → 470 Ω → LED → transistörün **kollektörü**. Kontrol devresi: anahtar → **10 kΩ** → **baz**. Emiter GND’de.',
    steps: [
      { kind: 'predict', text: 'Anahtar açıkken LED yanar mı?', options: ['Evet', 'Hayır — baz akımı yok, transistör kesimde'], answer: 1, why: 'I_B = 0 → I_C = 0. Transistör açık bir anahtar gibi.' },
      { text: 'Anahtarı kapat: LED yansın.', check: (x) => lit(x, first(x, 'led'), 0.008), why: 'Baza ~0,83 mA girdi; β × 0,83 mA yükün ihtiyacından çok büyük olduğu için transistör doyuma girdi, kapalı bir anahtar gibi davrandı.' },
      { kind: 'calc', text: 'Baz akımını hesapla (V_BE = 0,7 V).', unit: 'mA', answer: 0.83, tol: 0.03, why: '(9 − 0,7) / 10 000 = 0,83 mA.' },
      { kind: 'measure', text: 'LED’i seç ve akımını yaz (mA). Bu, kollektör akımıdır.', unit: 'mA', answer: (x) => I(x, first(x, 'led')) * 1000, why: '~14–15 mA: LED ve 470 Ω’u yük olarak sınırlıyor. Baz akımının ~18 katı — küçük akım büyük akımı kontrol ediyor.' },
      { kind: 'predict', text: 'Baz direncini **1 MΩ** yaparsak LED?', options: ['Aynı parlaklıkta', 'Çok sönük yanar (aktif bölge)', 'Yanar ve bozulur'], answer: 1, why: 'I_B ≈ 8,3 µA → I_C ≈ β × 8,3 µA ≈ 2 mA. Transistör artık doyumda değil, aktif bölgede: akımı baz akımı belirliyor.' },
      { text: 'Deneyelim: baz direncini **1 MΩ** yap.', check: (x) => { const i = I(x, first(x, 'led')); return comps(x, 'resistor').some((r) => r.props.resistance >= 900000) && i > 0.0003 && i < 0.006; }, why: 'Kollektör akımı ~2 mA’e düştü. Anahtar olarak kullanırken baz direnci yeterince küçük seçilmeli ki transistör tam doyuma girsin.' },
    ],
    quiz: [
      { q: 'NPN transistörü iletime sokmak için ne gerekir?', options: ['Kollektöre gerilim', 'Bazdan emitere akım (V_BE ≈ 0,7 V)', 'Emiteri açık bırakmak', 'Ters gerilim'], answer: 1, explain: 'Baz–emiter eklemi iletime girince kollektör akımı akabilir.' },
      { q: 'β = 200, I_B = 0,1 mA. Aktif bölgede I_C?', options: ['0,02 mA', '20 mA', '2 mA', '200 mA'], answer: 1, explain: 'I_C = 200 × 0,1 mA = 20 mA.' },
      { q: 'Transistör doyumdayken V_CE yaklaşık?', options: ['Kaynak gerilimi', '0,1–0,2 V', '0,7 V', '5 V'], answer: 1, explain: 'Doyumda transistör kapalı anahtar gibidir; üzerinde çok küçük bir gerilim kalır.' },
    ],
    summary: ['NPN: küçük **I_B** büyük **I_C**’yi kontrol eder: I_C = β·I_B (aktif bölge).', 'Anahtar olarak kullanırken transistörü **doyuma** sok: I_B yükün gerektirdiğinin birkaç katı.', '**R_B = (V − 0,7) / I_B**.', 'Kesim = açık anahtar, doyum = kapalı anahtar.'],
  },

  // ------------------------------------------------------------------ 4.2
  {
    id: 'l4-kazanc',
    level: 4,
    title: '4.2 Akım kazancı (β) ve aktif bölge',
    tagline: 'Transistörü ölçerek tanımak',
    duration: '20 dk',
    parts: ['Pil', 'NPN', '2 ampermetre', 'Dirençler', 'Voltmetre'],
    goals: ['β’yı ölçümle bulmak', 'Aktif bölgede I_C’nin I_B ile orantılı olduğunu görmek', 'Doyumun nasıl ortaya çıktığını anlamak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Bir mikrofonun ürettiği sinyal birkaç milivolttur; hoparlörü sürmek için çok daha büyük bir akım gerekir. Bu büyütmeyi yapan devrelerin kalbinde aktif bölgede çalışan bir transistör vardır. Aktif bölgeyi anlamak, β’nın ne olduğunu ve neden ona körü körüne güvenilmemesi gerektiğini anlamaktır.' },
      { box: 'life', text: 'Ses yükselteçleri, radyo alıcıları ve mikrofon ön yükselteçleri transistörün aktif bölgesini kullanır: küçük bir sinyal akımı büyük bir kopya akımı kontrol eder.' },
      { h: 'Ortak emiterli devre' },
      { p: 'Baz bir direnç üzerinden beslenir, kollektöre bir yük direnci (R_C) konur. Aktif bölgede kollektör akımı yalnızca baz akımına bağlıdır; R_C ise V_CE’yi belirler:' },
      { formula: 'V_CE = V_CC − I_C · R_C', where: 'I_C artarken V_CE düşer. V_CE ~0,2 V’a inince transistör doyuma girer ve I_C daha fazla artamaz.' },
      { p: 'Devrede iki döngü var. **Giriş döngüsü**: V_CC → R_B → baz–emiter eklemi → GND. Buradan I_B = (V_CC − 0,7) / R_B bulunur; R_B büyük olduğu için V_BE’deki küçük değişimler I_B’yi pek etkilemez. **Çıkış döngüsü**: V_CC → R_C → kollektör–emiter → GND. Aktif bölgede I_C’yi β·I_B belirler; V_CE ise R_C’den “geriye kalan” gerilimdir. Kollektör akımı R_C’ye neredeyse hiç bağlı değildir: transistör burada bir **akım kaynağı** gibi davranır.' },
      { h: 'β nereden gelir?' },
      { p: 'Emiterden çıkan elektronların büyük kısmı kollektöre ulaşır; bu orana **α** denir. Küçük bir kısmı (1 − α) bazda kalıp baz akımını oluşturur. İkisini oranlarsan β’yı bulursun:' },
      { formula: 'α = I_C / I_E        β = I_C / I_B = α / (1 − α)', where: `Simülatördeki BC547’de β = ${BC.bf} ⇒ α ≈ ${fmt(ALPHA, 4)}: emiter akımının yalnızca %${fmt((1 - ALPHA) * 100, 1)}’i bazdan gelir.` },
      { p: `α’daki küçük bir fark β’yı çok değiştirir: α = 0,990 ise β = ${Math.round(betaOf(0.99))}, α = 0,998 ise β = ${Math.round(betaOf(0.998))}. Baz kalınlığındaki ve katkı oranındaki küçük üretim farkları bu yüzden β’yı geniş bir aralığa yayar.` },
      { box: 'note', text: 'β sabit değildir: transistörden transistöre, sıcaklığa ve akıma göre değişir (BC547’de 110–800!). İyi tasarımlar β’ya bağımlı olmayacak şekilde yapılır: anahtarlarda doyum, yükselteçlerde geri besleme kullanılır.' },
      { h: 'Grafikler: aktif bölgeden doyuma' },
      { fig: plot({ series: [{ fn: (ib) => Math.min(250 * ib, (9 - 0.15) / 0.47), label: 'I_C (mA)' }], x0: 0, x1: 0.1, y0: 0, y1: 25, xlabel: 'I_B (mA)', ylabel: 'I_C (mA)', vlines: [{ x: 0.075, label: 'doyum başlar' }] }), caption: 'R_C = 470 Ω, V_CC = 9 V, β = 250: I_C önce doğrusal artar, sonra ~19 mA’de doyar.' },
      { fig: plot({ series: [{ fn: (ib) => Math.max(0.15, 9 - 0.47 * 250 * ib), label: 'V_CE (V)', color: '#f59e0b' }], x0: 0, x1: 0.1, y0: 0, y1: 10, xlabel: 'I_B (mA)', ylabel: 'V_CE (V)', vlines: [{ x: 0.075, label: 'doyum' }] }), caption: 'Aynı devrede V_CE: baz akımı arttıkça doğrusal düşer, doyumda ~0,1–0,2 V’ta kalır.' },
      { table: { head: ['R_B', 'I_B (µA)', 'I_C (mA)', 'V_CE (V)', 'Bölge'], rows: [1e6, 470000, 150000, 100000, 47000].map(t2Row) } },
      { p: `Tablo ${T2.V} V, R_C = ${T2.RC} Ω ve β = ${BC.bf} ile, V_BE ≈ 0,7 V alınarak hesaplandı. R_B küçüldükçe I_C orantılı artar; bir noktadan sonra artış durur ve V_CE dibe oturur.` },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: ölçümden β', q: `Bir transistörün aktif bölgede baz akımı ${fmt(T2E1.ib * 1e6, 0)} µA, kollektör akımı ${fmt(T2E1.ic * 1000, 1)} mA ölçülüyor. β kaçtır? Simülatördeki BC547 ile karşılaştır.`, steps: ['Önce birimleri eşitle: her ikisini de mA yaz.', `β = I_C / I_B = ${fmt(T2E1.ic * 1000, 1)} / ${fmt(T2E1.ib * 1000, 3)} = ${Math.round(T2E1.beta)}.`, `Simülatördeki BC547’nin β’sı ${BC.bf}; bu parça ondan biraz düşük ama gerçek BC547 aralığının (110–800) içinde.`], result: `β ≈ ${Math.round(T2E1.beta)}.`, verify: [T2E1.beta, 230, 0.001] } },
      { example: { title: 'Örnek 2: uygulama devresinde başka bir baz direnci', q: `Uygulamadaki devrede (${T2.V} V, R_C = ${T2.RC} Ω) baz direnci ${ohm(T2E2.rb)} olsaydı I_B, I_C ve V_CE ne olurdu? Transistör ne kadar güç harcardı?`, given: [`β = ${BC.bf}`, `V_BE ≈ ${fmt(VBE, 1)} V`], steps: [`I_B = (${T2.V} − ${fmt(VBE, 1)}) / ${ohm(T2E2.rb)} ≈ ${fmt(T2E2.ib * 1e6, 1)} µA.`, `I_C = β · I_B = ${BC.bf} × ${fmt(T2E2.ib * 1e6, 1)} µA ≈ ${fmt(T2E2.ic * 1000, 2)} mA.`, `V_CE = ${T2.V} − ${fmt(T2E2.ic * 1000, 2)} mA × ${T2.RC} Ω ≈ ${fmt(T2E2.vce, 2)} V. 0,3 V’tan büyük: aktif bölge varsayımı doğru.`, `P = V_CE · I_C ≈ ${fmt(T2E2.vce, 2)} × ${fmt(T2E2.ic * 1000, 2)} mA ≈ ${fmt(T2E2.p * 1000, 0)} mW.`], result: `I_B ≈ ${fmt(T2E2.ib * 1e6, 1)} µA, I_C ≈ ${fmt(T2E2.ic * 1000, 2)} mA, V_CE ≈ ${fmt(T2E2.vce, 2)} V, P ≈ ${fmt(T2E2.p * 1000, 0)} mW. Uygulamadaki ${ohm(220000)} için aynı yolu sen izleyeceksin.`, verify: [T2E2.ic * 1000, 6.29, 0.01] } },
      { example: { title: 'Örnek 3: R_C değişince doyum sınırı kayar', q: `Aynı ${T2.V} V devrede R_C’yi ${ohm(T2E3.RC)} yaparsan transistör hangi baz direncinin altında doyuma girer?`, steps: [`Yükün izin verdiği en büyük akım: I_C(sat) = (${T2.V} − ${fmt(VCES, 1)}) / ${ohm(T2E3.RC)} = ${fmt(T2E3.icSat * 1000, 1)} mA.`, `Bunu sağlayan baz akımı: I_B = ${fmt(T2E3.icSat * 1000, 1)} mA / ${BC.bf} ≈ ${fmt(T2E3.ibEdge * 1e6, 1)} µA.`, `R_B = (${T2.V} − ${fmt(VBE, 1)}) / ${fmt(T2E3.ibEdge * 1e6, 1)} µA ≈ ${fmt(T2E3.rbEdge / 1000, 0)} kΩ.`], result: `R_B ≈ ${fmt(T2E3.rbEdge / 1000, 0)} kΩ’un altında doyum. R_C büyüdükçe doyum daha küçük baz akımında başlar: ${ohm(T2E3.RC)}’luk yükte ${ohm(220000)} bile transistörü doyuma sokar.`, verify: [T2E3.rbEdge / 1000, 233, 0.01] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Doyumdaki bir transistörde β’yı I_C / I_B ile “ölçmek”. Doyumda I_C’yi yük belirler; oran gerçek β’dan küçük çıkar. β’yı yalnızca aktif bölgede (V_CE belirgin biçimde 0,3 V’un üstündeyken) ölç.' },
      { box: 'mistake', text: 'Voltmetreyi kollektör ile pilin + ucu arasına bağlayıp V_CE sanmak. O zaman R_C üzerindeki gerilimi okursun. V_CE, kollektör ile emiter arasında ölçülür.' },
      { box: 'mistake', text: 'Aktif bölgede çalışan bir devreyi tek bir β değerine göre tasarlamak. Aynı paketten iki transistör farklı I_C verir. Gerçek yükselteçlerde emiter direnci ve geri besleme bu farkı bastırmak için kullanılır.' },
      { box: 'note', title: 'Simülatör ve gerçek', text: `Simülatörde her BC547’nin β’sı tam ${BC.bf}’dir ve sıcaklıkla değişmez; bu yüzden ölçtüğün oran her seferinde aynı çıkar. Gerçek bir transistör ısındıkça β ve I_C artar, bu da daha çok ısınmaya yol açabilir. Aktif bölgede I_C’nin V_CE ile hafifçe artması (Early etkisi) burada modellenmez: yatay kısımlar tam düzdür.` },
      { recap: ['Aktif bölgede I_C = β·I_B; transistör R_C’den bağımsız bir akım kaynağı gibi davranır.', 'V_CE = V_CC − I_C·R_C: I_C arttıkça V_CE düşer.', 'β = α / (1 − α); α’daki küçük farklar β’yı çok değiştirir, bu yüzden β parçadan parçaya değişir.', 'V_CE ~0,2 V’a inince doyum başlar; doyum sınırı R_C büyüdükçe daha küçük I_B’ye kayar.', 'β’yı yalnızca aktif bölgede ölç; tasarımı β’ya bağımlı yapma.'] },
      { check: [{ q: 'α = 0,995 olan bir transistörün β’sı kaçtır?', a: `β = 0,995 / 0,005 = ${Math.round(betaOf(0.995))}.` }, { q: 'Aktif bölgede R_C’yi biraz büyütürsen I_C ve V_CE nasıl değişir?', a: 'I_C neredeyse aynı kalır (β·I_B), R_C’deki düşüm büyür, V_CE azalır. R_C çok büyürse transistör doyuma girer.' }, { q: 'V_CE = 0,08 V, I_C = 18 mA, I_B = 0,4 mA ölçtün. β = 45 diyebilir misin?', a: 'Hayır. V_CE çok küçük: transistör doyumda, oran β’yı göstermez.' }, { q: 'Baz döngüsünde R_B çok büyükken V_BE’nin 0,65 V ya da 0,75 V alınması I_B’yi çok değiştirir mi?', a: 'Hayır. I_B = (V_CC − V_BE) / R_B; 9 V’luk bir kaynakta 0,1 V’luk fark I_B’yi yalnızca ~%1 değiştirir.' }] },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9, internalR: 0 }, -11, 0, 1);
      const rb = L.add('resistor', { resistance: 220000 }, -6, 4);
      const ab = L.add('ammeter', {}, -1, 4);
      const q = L.add('npn', {}, 4, 2);
      const rc = L.add('resistor', { resistance: 470, ratedPower: 0.5 }, -4, -5);
      const ac = L.add('ammeter', {}, 2, -5);
      const vm = L.add('voltmeter', {}, 9, 3, 1);
      L.wire(L.T(b, '+'), L.T(rb, 0), 'red');
      L.wire(L.T(rb, 1), L.T(ab, '+'), 'orange');
      L.wire(L.T(ab, '−'), L.T(q, 'B'), 'orange');
      L.wire(L.T(b, '+'), L.T(rc, 0), 'red');
      L.wire(L.T(rc, 1), L.T(ac, '+'), 'yellow');
      L.wire(L.T(ac, '−'), L.T(q, 'C'), 'yellow');
      L.wire(L.T(q, 'E'), L.T(b, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(q, 'C'), 'yellow');
      L.wire(L.T(vm, '−'), L.T(q, 'E'), 'black');
      return L.c;
    },
    setupText: 'Baz: 9 V → **220 kΩ** → ampermetre A1 → baz. Kollektör: 9 V → **470 Ω** → ampermetre A2 → kollektör. Voltmetre C–E arasında.',
    steps: [
      { kind: 'measure', text: 'Baz akımını (A1) **µA** olarak yaz.', unit: 'µA', answer: (x) => I(x, comps(x, 'ammeter')[0]) * 1e6, why: '(9 − 0,65) / 220 kΩ ≈ 38 µA.' },
      { kind: 'measure', text: 'Kollektör akımını (A2) **mA** olarak yaz.', unit: 'mA', answer: (x) => I(x, comps(x, 'ammeter')[1]) * 1000, why: 'Yaklaşık 9–10 mA: baz akımının yüzlerce katı.' },
      { kind: 'measure', text: 'Ölçümlerinden **β = I_C / I_B** hesapla.', unit: '', answer: (x) => I(x, comps(x, 'ammeter')[1]) / Math.max(1e-12, I(x, comps(x, 'ammeter')[0])), why: 'Bu transistörün akım kazancı ~250. Gerçek BC547’ler 110–800 arasında değişir.' },
      { kind: 'predict', text: 'Baz direncini **440 kΩ** yaparsak (I_B yarıya inerse) I_C?', options: ['Yarıya iner', 'Değişmez', 'İki katına çıkar'], answer: 0, why: 'Aktif bölgede I_C = β·I_B: orantılı olarak yarıya iner.' },
      { text: 'Deneyelim: baz direncini **440 kΩ** yap.', check: (x) => { const ic = I(x, comps(x, 'ammeter')[1]); return comps(x, 'resistor').some((r) => Math.abs(r.props.resistance - 440000) < 5000) && ic > 0.003 && ic < 0.0065; }, why: 'I_C yaklaşık yarıya indi ve V_CE yükseldi (R_C’de daha az gerilim düşüyor).' },
      { text: 'Şimdi baz direncini **22 kΩ** yap ve voltmetreye bak: V_CE 0,3 V’un altına inmeli (doyum).', check: (x) => comps(x, 'resistor').some((r) => Math.abs(r.props.resistance - 22000) < 500) && V(x, first(x, 'voltmeter')) < 0.3, why: 'β·I_B ≈ 95 mA olurdu ama R_C en fazla ~19 mA’e izin veriyor. Transistör doyuma girdi: artık I_C’yi R_C belirliyor, β değil.' },
    ],
    quiz: [
      { q: 'I_C = 12 mA, I_B = 60 µA. β = ?', options: ['20', '200', '2000', '0,005'], answer: 1, explain: '12 mA / 0,06 mA = 200.' },
      { q: 'Doyumda I_C’yi ne belirler?', options: ['β·I_B', 'Kollektör devresindeki yük', 'Baz direnci', 'Emiter rengi'], answer: 1, explain: 'Transistör tam açıkken akımı yük (R_C ve kaynak) sınırlar.' },
      { q: 'Aktif bölgede I_B artarsa V_CE?', options: ['Artar', 'Azalır', 'Değişmez'], answer: 1, explain: 'I_C artar, R_C’deki düşüm artar, V_CE = V_CC − I_C·R_C azalır.' },
    ],
    summary: ['Aktif bölgede **I_C = β·I_B**; β transistörden transistöre çok değişir.', '**V_CE = V_CC − I_C·R_C**.', 'V_CE ~0,2 V’a inince doyum: I_C’yi yük belirler.', 'Yükselteçler aktif bölgeyi, anahtarlar doyum/kesimi kullanır.'],
  },

  // ------------------------------------------------------------------ 4.3
  {
    id: 'l4-motor',
    level: 4,
    title: '4.3 Güç sürme: TIP120, MOSFET ve serbest geçiş diyotu',
    tagline: 'Motorları ve röleleri güvenle sürmek',
    duration: '25 dk',
    parts: ['Pil', 'TIP120', 'Motor', 'Diyot', 'Anahtar'],
    goals: ['Darlington transistörün yüksek kazancını kullanmak', 'Güç transistöründeki ısınmayı hesaplamak', 'Endüktif yüklerde serbest geçiş diyotunun görevini anlamak', 'MOSFET ile karşılaştırmak'],
    theory: [
      { h: 'Neden güç transistörü?' },
      { p: 'Motorlar yüzlerce mA – birkaç A çeker. BC547 en fazla ~100 mA taşır ve β’sı bu akımları küçük bir baz akımıyla sağlamaya yetmez. **Darlington** (TIP120) iki transistörü art arda bağlar: kazançlar çarpılır (β ≈ 1000+), 5 A’e kadar akım taşır.' },
      { box: 'life', text: 'Bir 3B yazıcının fanları, sulama sisteminin selenoid vanası ya da oyuncak arabanın motoru: hepsi mikrodenetleyici pininden, araya giren bir güç transistörü ya da MOSFET ile sürülür.' },
      { h: 'Darlington ve MOSFET' },
      { p: 'Darlington’da birinci transistörün emiter akımı ikincinin baz akımı olur. Birincinin β₁ katı büyüttüğü akımı ikinci β₂ kat daha büyütür; toplam kazanç yaklaşık β₁·β₂’dir. Bedeli: iki baz–emiter eklemi yüzünden V_BE ≈ 1,4 V olur, V_CE(sat) da BC547’ninkinden büyüktür.' },
      { p: '**MOSFET** (metal oksit yarı iletken alan etkili transistör) ise akımla değil gerilimle kontrol edilir. Üç bacağı **Gate** (kapı), **Drain** (akaç) ve **Source**’tur (kaynak). Gate, ince bir oksit tabakasıyla kanaldan yalıtılmıştır; bu yüzden DC’de gate’ten akım akmaz. V_GS, **eşik gerilimini** (V_th) aştıkça drain–source arasında iletken bir kanal açılır ve kanal direnci (R_DS(on)) küçülür.' },
      { formula: 'P_transistör = V_CE · I_C', where: 'Darlington doyumda V_CE ≈ 0,8–1 V düşürür; 1 A’de ~1 W ısı demektir. MOSFET’te P = I² · R_DS(on): IRLZ44N için çok daha az.' },
      { table: { head: ['Özellik', 'BJT / Darlington', 'MOSFET'], rows: [['Kontrol', 'Akımla (baz akımı)', 'Gerilimle (gate gerilimi)'], ['Kontrol tarafı tüketim', 'mA seviyesinde', 'Neredeyse sıfır (DC)'], ['İletimde kayıp', 'V_CE(sat) · I', 'I² · R_DS(on)'], ['Örnek', 'TIP120', 'IRLZ44N (N), IRF9540 (P)']] } },
      { table: { head: ['Parça', 'Bacaklar (ön yüz, soldan)', 'Simülatör modelinde V_th', 'R_DS: kapı 5 V', 'R_DS: kapı 3,3 V'], rows: [['IRLZ44N', 'G D S', `${fmt(NM.IRLZ44N.vth, 1)} V`, rOnTxt(NM.IRLZ44N, 5), rOnTxt(NM.IRLZ44N, 3.3)], ['IRF540N', 'G D S', `${fmt(NM.IRF540N.vth, 1)} V`, rOnTxt(NM.IRF540N, 5), rOnTxt(NM.IRF540N, 3.3)], ['2N7000', 'S G D (TO-92)', `${fmt(NM['2N7000'].vth, 1)} V`, rOnTxt(NM['2N7000'], 5), rOnTxt(NM['2N7000'], 3.3)]] } },
      { p: 'Tablodaki dirençler simülatörün MOSFET modelinden, küçük V_DS için R_DS ≈ 1 / (k · (V_GS − V_th)) ile hesaplandı. “Mantık seviyeli” IRLZ44N 3,3 V’luk pinle bile iyi iletir; eşiği 4 V olan IRF540N’i 3,3 V hiç açmaz, 5 V zayıf açar. Gerçek parçanın değerlerini datasheet’teki R_DS(on) – V_GS tablosundan oku. TIP120’nin bacakları ise ön yüzden soldan B, C, E’dir ve metal sekme kollektöre bağlıdır.' },
      { h: 'Serbest geçiş (flyback) diyotu' },
      { p: 'Motor ve röle bobinleri endüktiftir (Ders 3.5). Transistör kapanınca bobin akımı aniden kesilmeye çalışır ve **yüzlerce voltluk** bir darbe oluşur; bu darbe transistörü deler. Bobine **ters paralel** bağlanan bir diyot, akıma kapanma anında dolaşacağı bir yol verir ve darbeyi söndürür.' },
      { fig: sketch(`${sym.wire([[60, 20], [260, 20]])}${sym.text(40, 24, '+12 V', 'sk-t')}${sym.wire([[150, 20], [150, 45]])}<circle cx="150" cy="70" r="20" class="sk-s"/>${sym.text(150, 75, 'M', 'sk-m')}${sym.wire([[150, 90], [150, 115]])}${sym.wire([[220, 20], [220, 42]])}<g transform="rotate(180 220 67)">${sym.diode(220, 67, '', true)}</g>${sym.wire([[220, 92], [220, 108], [150, 108]])}${sym.text(250, 72, 'flyback', 'sk-t')}<path class="sk-s" d="M150 115 V125 M135 125 V155 M135 140 H100 M135 132 L150 125 M135 148 L150 155 V165"/>${sym.text(80, 144, 'B', 'sk-m')}${sym.ground(150, 165)}`, 300, 190), caption: 'Alt taraf (low-side) anahtarlama: motor + ile kollektör arasında, diyotun katodu (çizgili ucu) + tarafta.' },
      { box: 'warn', text: 'Diyotu ters takarsan (katot transistör tarafında) diyot doğrudan kaynağı kısa devre eder! Bant (katot) daima **+** tarafa gelir.' },
      { fig: plot({ series: [{ fn: (i) => T3E3.vceD * i, label: `Darlington (V_CE ≈ ${fmt(T3E3.vceD, 1)} V)` }, { fn: (i) => i * i * T3E3.r5, label: `MOSFET (R ≈ ${fmt(T3E3.r5 * 1000, 0)} mΩ)`, color: '#22c55e' }], x0: 0, x1: 3, y0: 0, y1: 3, xlabel: 'Yük akımı (A)', ylabel: 'Isı (W)' }), caption: 'Transistörde harcanan güç: Darlington’da akımla doğrusal, MOSFET’te akımın karesiyle artar ama birkaç amperde bile çok daha küçüktür.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: Darlington kazancı', q: `Bir Darlington çiftinde birinci transistörün β’sı ${T3E1.b1}, ikincininki ${T3E1.b2}. Toplam akım kazancı yaklaşık kaçtır?`, steps: [`Birinci transistör baz akımını β₁ kat büyütür; çıkan akım (I_B · (β₁ + 1)) ikincinin bazına girer.`, `İkinci transistör bunu β₂ kat daha büyütür. Kaba hesap: β ≈ β₁ · β₂ = ${T3E1.b1} × ${T3E1.b2} = ${T3E1.approx}.`, `İki kollektör akımı toplanınca tam sonuç β₁·β₂ + β₁ + β₂ = ${T3E1.exact}; fark %${fmt(((T3E1.exact - T3E1.approx) / T3E1.exact) * 100, 0)} kadar.`], result: `β ≈ ${T3E1.approx} (tam hesapla ${T3E1.exact}). İki zayıf transistör birlikte güçlü bir kazanç verir.`, verify: [T3E1.exact, 1270, 0.001] } },
      { example: { title: 'Örnek 2: uygulama devresinde baz akımı ve doyum payı', q: `Uygulamadaki devrede TIP120’nin bazı ${T3.V} V’tan ${ohm(T3.RB)} ile besleniyor. Baz akımı kaç mA? Bu baz akımıyla TIP120 (β = ${T3.beta}) en fazla ne kadar kollektör akımı taşıyabilir ve ${T3.Rm} Ω’luk motor için bu yeter mi?`, given: [`Darlington V_BE ≈ ${fmt(T3.vbe, 1)} V`, `β = ${T3.beta}`, `Motor sargısı ${T3.Rm} Ω`], steps: [`I_B = (${T3.V} − ${fmt(T3.vbe, 1)}) / ${ohm(T3.RB)} ≈ ${fmt(T3.ib * 1000, 2)} mA. Darlington’da 0,7 değil ~1,4 V çıkarılır.`, `Aktif bölgede taşıyabileceği akım: β · I_B ≈ ${fmt(T3.icCap, 1)} A.`, `Motorun çekebileceği akıma bir üst sınır: transistörü kusursuz kısa devre sayarsan I ≤ ${T3.V} / ${T3.Rm} = ${fmt(T3.iMax, 1)} A.`, `${fmt(T3.icCap, 1)} A, bu sınırın ~${Math.round(T3.ratio)} katı: transistör kesinlikle doyuma girer.`], result: `I_B ≈ ${fmt(T3.ib * 1000, 2)} mA; ~${Math.round(T3.ratio)} kat doyum payı var. Gerçek motor akımını ve gereken en küçük baz akımını uygulamada sen bulacaksın.`, verify: [T3.ib * 1000, 4.82, 0.01] } },
      { example: { title: 'Örnek 3: Darlington mı MOSFET mi?', q: `${T3E3.I} A çeken bir LED şeridi 12 V’ta süreceksin. Darlington doyumda ~${fmt(T3E3.vceD, 1)} V düşürüyor. Simülatördeki IRLZ44N (V_th = ${fmt(NM.IRLZ44N.vth, 1)} V, k = ${NM.IRLZ44N.k} A/V²) 5 V ve 3,3 V kapı gerilimiyle sürülürse her birinde ne kadar ısı oluşur?`, steps: [`Darlington: P = V_CE · I = ${fmt(T3E3.vceD, 1)} × ${T3E3.I} = ${fmt(T3E3.pD, 1)} W. TIP120’nin soğutucusuz sınırı ~2 W: tam sınırda, soğutucu şart.`, `MOSFET, 5 V kapı: R_DS ≈ 1 / (${NM.IRLZ44N.k} × (5 − ${fmt(NM.IRLZ44N.vth, 0)})) ≈ ${fmt(T3E3.r5 * 1000, 1)} mΩ ⇒ P = I² · R = ${T3E3.I ** 2} × ${fmt(T3E3.r5, 4)} ≈ ${fmt(T3E3.p5, 2)} W.`, `MOSFET, 3,3 V kapı: R_DS ≈ 1 / (${NM.IRLZ44N.k} × ${fmt(3.3 - NM.IRLZ44N.vth, 1)}) ≈ ${fmt(T3E3.r33 * 1000, 1)} mΩ ⇒ P ≈ ${fmt(T3E3.p33, 2)} W.`], result: `Darlington ${fmt(T3E3.pD, 1)} W, MOSFET ${fmt(T3E3.p5, 2)} W (5 V) ya da ${fmt(T3E3.p33, 2)} W (3,3 V). Kapı gerilimi eşiğe yaklaştıkça MOSFET’in direnci ve ısısı artar.`, verify: [T3E3.p5, 0.133, 0.01] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'MOSFET’in gate’ini boşta bırakmak. Yalıtılmış gate yük tutar; boşta kalınca yarı açık kalabilir. Gate’i 10–100 kΩ ile GND’ye çek.' },
      { box: 'mistake', text: 'Mantık seviyeli olmayan bir MOSFET’i (ör. IRF540N) 3,3 V ya da 5 V pinle sürmek. Eşik gerilimi civarında kanal yarı açıktır, direnç büyüktür ve parça çok ısınır. Datasheet’te R_DS(on)’un hangi V_GS’de verildiğine bak.' },
      { box: 'mistake', text: 'Darlington’un baz direncini 0,7 V ile hesaplamak. İki eklem olduğu için ~1,4 V çıkar; düşük sürücü gerilimlerinde (3,3 V) bu fark baz akımını belirgin biçimde azaltır.' },
      { box: 'note', title: 'Simülatör ve gerçek', text: `Tezgâhtaki motor parçası yalnızca sargı direnciyle (${T3.Rm} Ω) modellenir; sargı endüktansı yoktur. Bu yüzden burada diyotu çıkarsan bile kapanma darbesini göremezsin; gerçek bir motorda ya da rölede darbe oluşur ve diyot şarttır. Simülatördeki TIP120 doyumda ~0,6 V düşürür; gerçek TIP120’de bu akıma göre ~0,9–2 V’tur. TIP120’nin β’sı burada ${T3.beta}’dir.` },
      { recap: ['Büyük yükler için Darlington (TIP120) ya da MOSFET kullanılır; küçük sinyal transistörü yetmez.', 'Darlington: β ≈ β₁·β₂, ama V_BE ≈ 1,4 V ve V_CE(sat) ≈ 1 V.', 'Isı: BJT’de P = V_CE·I, MOSFET’te P = I²·R_DS(on).', 'MOSFET gerilimle kontrol edilir; V_GS eşiği ne kadar aşarsa kanal o kadar iyi iletir.', 'Bobinli yüklere ters paralel diyot: katot + tarafta.'] },
      { check: [{ q: 'β₁ = 50, β₂ = 20 olan Darlington’un yaklaşık kazancı nedir?', a: 'β ≈ 50 × 20 = 1000 (tam hesap 50·20 + 50 + 20 = 1070).' }, { q: 'Bir MOSFET’i 3,3 V’luk pinle süreceksin. Datasheet’te neye bakarsın?', a: 'V_th’nin 3,3 V’tan belirgin biçimde küçük olduğuna ve R_DS(on)’un V_GS = 3,3 V (ya da yakını) için verildiğine; yani mantık seviyeli bir parça seçmeye.' }, { q: 'Simülatörde serbest geçiş diyotunu çıkarınca transistör neden bozulmuyor?', a: 'Tezgâhtaki motor saf direnç olarak modelleniyor; endüktans olmadığı için kapanma darbesi oluşmuyor. Gerçekte oluşur.' }, { q: '1 A’lik yükte Darlington (V_CE ≈ 1 V) ile R_DS = 25 mΩ’luk MOSFET’in ısısını karşılaştır.', a: 'Darlington 1 W, MOSFET 1² × 0,025 = 0,025 W: MOSFET ~40 kat daha az ısınır.' }] },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 12, internalR: 0.1 }, -11, 0, 1);
      const s = L.add('switch', { closed: false }, -6, 5);
      const rb = L.add('resistor', { resistance: 2200 }, -1, 5);
      const q = L.add('tip120', {}, 4, 3);
      const m = L.add('motor', { resistance: 20, ratedPower: 10 }, 2, -4);
      const d = L.add('diode', {}, 8, -2, 3);
      L.wire(L.T(b, '+'), L.T(s, 0), 'red');
      L.wire(L.T(s, 1), L.T(rb, 0), 'orange');
      L.wire(L.T(rb, 1), L.T(q, 'B'), 'orange');
      L.wire(L.T(b, '+'), L.T(m, 0), 'red');
      L.wire(L.T(m, 1), L.T(q, 'C'), 'blue');
      L.wire(L.T(q, 'E'), L.T(b, '−'), 'black');
      L.wire(L.T(d, 'Anot'), L.T(q, 'C'), 'blue');
      L.wire(L.T(d, 'Katot'), L.T(b, '+'), 'red');
      return L.c;
    },
    setupText: '12 V → **motor (20 Ω)** → **TIP120** kollektörü; baz, anahtar ve **2,2 kΩ** üzerinden beslenir. Motora ters paralel **1N4007 serbest geçiş diyotu**.',
    steps: [
      { text: 'Anahtarı kapat: motor dönsün.', check: (x) => I(x, first(x, 'motor')) > 0.4, why: 'Baza ~4,8 mA girdi; β ≈ 1000 ile transistör rahatça doyuma girdi.' },
      { kind: 'measure', text: 'Motoru seç: akımı kaç **A**?', unit: 'A', answer: (x) => I(x, first(x, 'motor')), why: '(12 − ~0,6) / 20 ≈ 0,57 A. Darlington’un doyum gerilimi BC547’den büyüktür: simülatörde ~0,6 V, gerçek TIP120’de 0,9–2 V.' },
      { kind: 'measure', text: 'TIP120’yi seç: üzerinde harcanan **güç** kaç W?', unit: 'W', answer: (x) => Math.abs(rep(x, first(x, 'tip120'))?.P ?? NaN), why: 'P = V_CE · I_C ≈ 0,63 × 0,57 ≈ 0,36 W (gerçek parçada V_CE daha büyük olduğundan 0,5 W ve üstü). Gövde ısınır; 1 W’ı aşan uygulamalarda soğutucu gerekir.' },
      { kind: 'calc', text: 'Motoru doyumda sürmek için gereken **en küçük** baz akımı kaç mA? (I_C = 0,55 A, β = 1000)', unit: 'mA', answer: 0.55, tol: 0.03, why: 'I_B = I_C / β = 0,55 mA. Biz ~9 kat fazlasını veriyoruz: β düşük çıksa bile doyum garanti.' },
      { kind: 'predict', text: 'Serbest geçiş diyotu, anahtar **kapalıyken** (motor dönerken) akım taşır mı?', options: ['Evet, motorla aynı akımı', 'Hayır — ters kutuplu, yalnızca kapanma anında iletir'], answer: 1, why: 'Normal çalışmada diyotun katodu (+12 V) anodundan yüksektir; ters kutuplanmıştır. Transistör kapanınca bobin gerilimi tersine döner ve akım diyot üzerinden motora geri dolaşır.' },
      { text: 'Anahtarı aç: motor dursun. Gerçek bir motorda diyot, kapanma anındaki gerilim darbesini söndürür.', check: (x) => I(x, first(x, 'motor')) < 0.01 && !first(x, 'switch')?.props.closed, why: 'Motor durdu. Gerçek motorun sargısında diyot olmasaydı kapanma anında kollektörde yüzlerce volt oluşabilirdi; simülatördeki motorun endüktansı olmadığı için bu darbe burada görünmez.' },
    ],
    quiz: [
      { q: 'Darlington transistörün avantajı?', options: ['Çok yüksek akım kazancı', 'Sıfır V_CE', 'Gerilimle kontrol', 'Daha hızlı'], answer: 0, explain: 'İki transistörün kazançları çarpılır: β ≈ 1000+.' },
      { q: 'Serbest geçiş diyotu nasıl bağlanır?', options: ['Motora seri', 'Motora ters paralel (katot + tarafta)', 'Baza', 'Toprağa'], answer: 1, explain: 'Normalde ters kutuplu, kapanma anında bobin akımına yol açar.' },
      { q: 'MOSFET’in BJT’ye göre kontrol avantajı?', options: ['Gate’ten neredeyse akım çekmez', 'Daha ucuzdur', 'Daha büyük V_CE', 'Diyotu yoktur'], answer: 0, explain: 'MOSFET gerilimle kontrol edilir; DC’de gate akımı yok denecek kadar azdır.' },
    ],
    summary: ['Büyük yükler için güç transistörü (TIP120) ya da MOSFET kullan.', 'Isı: **P = V_CE · I** (BJT) veya **I²·R_DS(on)** (MOSFET).', 'Motor/röle gibi bobinlere **ters paralel diyot** şart.', 'Yük + ile transistör arasında: **alt taraf (low-side)** anahtarlama.'],
    further: 'TIP120’yi silip bir **N-MOSFET (IRLZ44N)** koy: gate’i anahtar + 1 kΩ ile sür, 100 kΩ ile GND’ye çek. Transistörün harcadığı gücü karşılaştır.',
  },

  // ------------------------------------------------------------------ 4.4
  {
    id: 'l4-regulator',
    level: 4,
    title: '4.4 Gerilim regülatörleri: zener, 7805, LM317',
    tagline: 'Sabit ve temiz besleme',
    duration: '20 dk',
    parts: ['Güç kaynağı', '7805', 'Yük direnci', 'Voltmetre'],
    goals: ['Regülatörün giriş değişse de çıkışı sabit tuttuğunu görmek', 'Düşme (dropout) gerilimini anlamak', 'Doğrusal regülatördeki ısı kaybını hesaplamak'],
    theory: [
      { h: 'Neden regülatör?' },
      { p: 'Piller boşaldıkça gerilimleri düşer, adaptörlerin çıkışı yükle değişir. Mikrodenetleyiciler ve sensörler ise sabit bir gerilim (5 V, 3,3 V) ister. **Regülatör**, girişindeki daha yüksek ve değişken gerilimden sabit bir çıkış üretir.' },
      { box: 'life', text: 'Bir Arduino Uno’yu 9 V’luk adaptörle beslediğinde kartın üzerindeki regülatör bunu 5 V’a indirir. Uzun süre çalışınca o küçük siyah parçanın ısındığını hissedebilirsin: aradaki gerilim farkı ısıya dönüşmektedir.' },
      { table: { head: ['Tür', 'Çıkış', 'Not'], rows: [['Zener + direnç', 'Vz (ör. 5,1 V)', 'Basit, küçük akımlar için; dirençte kayıp'], ['**7805**', 'Sabit 5 V', 'Giriş ≥ 7 V; 1 A’e kadar'], ['AMS1117-3.3', 'Sabit 3,3 V', 'Düşük düşmeli (~1,1 V)'], ['**LM317**', 'Ayarlı 1,25–37 V', 'Vout = 1,25·(1 + R2/R1)']] } },
      { h: 'Doğrusal regülatör nasıl çalışır?' },
      { p: 'İçeride, çıkışı bir referansla karşılaştırıp aradaki farkı bir **seri transistör** üzerinde “yakan” bir geri besleme devresi vardır. Fazla gerilim ısıya dönüşür:' },
      { p: 'Mekanizmayı adım adım düşün: çıkış gerilimi bir bölücüyle küçültülüp sabit bir referansla (ör. 1,25 V) karşılaştırılır. Yük daha çok akım çekip çıkış düşmeye başlarsa fark büyür, kontrol devresi seri transistörü biraz daha açar ve çıkış geri yükselir. Giriş yükselirse transistör biraz kısılır. Seri transistör, sürekli ayarlanan bir direnç gibidir.' },
      { box: 'note', title: 'Benzetme ve sınırı', text: 'Regülatörü, gelen suyun basıncına göre musluğu sürekli ayarlayan bir el gibi düşünebilirsin: musluktan çıkan akış sabit kalır. Benzetme şurada bozulur: musluk ancak basıncı azaltabilir. Regülatör de girişten yüksek bir çıkış üretemez; giriş, çıkış + düşme geriliminin altına inince sabitlik kaybolur.' },
      { formula: 'P_kayıp = (V_giriş − V_çıkış) · I_yük', where: 'Düşme gerilimi: regülasyon için gereken en küçük V_giriş − V_çıkış farkı (7805’te ~2 V).' },
      { fig: plot({ series: [{ fn: (v) => Math.max(0, Math.min(5, v - 2)), label: '7805 çıkışı' }], x0: 0, x1: 15, y0: 0, y1: 6, xlabel: 'Giriş gerilimi (V)', ylabel: 'Çıkış (V)', vlines: [{ x: 7, label: '7 V' }] }), caption: 'Giriş 7 V’un altına inince regülasyon kaybolur; çıkış girişi ~2 V geriden izler.' },
      { fig: sketch(`${sym.text(30, 44, 'V_giriş', 'sk-t')}${sym.wire([[55, 40], [150, 40]])}${sym.box(190, 40, 80, 34, '7805')}${sym.wire([[230, 40], [340, 40]])}${sym.wire([[190, 57], [190, 120]])}${sym.wire([[55, 120], [340, 120]])}${sym.wire([[100, 40], [100, 55]])}${sym.cap(100, 80, '0,33 µF', true)}${sym.wire([[100, 105], [100, 120]])}${sym.wire([[270, 40], [270, 55]])}${sym.cap(270, 80, '0,1 µF', true)}${sym.wire([[270, 105], [270, 120]])}${sym.wire([[330, 40], [330, 55]])}${sym.resistor(330, 80, 'yük', true)}${sym.wire([[330, 105], [330, 120]])}${sym.dot(100, 40)}${sym.dot(270, 40)}${sym.dot(190, 120)}${sym.ground(190, 120)}${sym.text(158, 30, 'GİRİŞ', 'sk-p')}${sym.text(222, 30, 'ÇIKIŞ', 'sk-p')}${sym.text(200, 100, 'GND', 'sk-p', 'start')}`, 380, 150), caption: '7805’in datasheet’teki bağlantısı: girişte 0,33 µF, çıkışta 0,1 µF kondansatör, orta bacak GND.' },
      { box: 'tip', text: 'Verim önemliyse (pilli cihazlar, büyük akımlar) **anahtarlamalı (buck)** dönüştürücü kullanılır: fazla gerilimi ısıya çevirmek yerine bobin ve hızlı anahtarlamayla dönüştürür, verim %90’ı bulur.' },
      { calc: { title: 'LM317 çıkışı', inputs: [{ k: 'r1', label: 'R1 (OUT–ADJ)', unit: 'Ω', v: 240 }, { k: 'r2', label: 'R2 (ADJ–GND)', unit: 'Ω', v: 720 }], out: (v) => `Vout = 1,25 × (1 + ${v.r2}/${v.r1}) = **${(1.25 * (1 + v.r2 / v.r1)).toFixed(2)} V**` } },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: zener ile basit regülatör', q: `${T4Z.V} V’tan ${fmt(T4Z.vz, 1)} V’luk bir zenerle ${fmt(T4Z.il * 1000, 0)} mA çeken bir sensörü besleyeceksin. Zenerden en az ${fmt(T4Z.izmin * 1000, 0)} mA akmalı ki gerilimi tutabilsin. Seri direnç ne olmalı, direnç ve zener ne kadar ısınır?`, steps: [`Dirençten hem yük hem zener akımı geçer: I = ${fmt(T4Z.il * 1000, 0)} + ${fmt(T4Z.izmin * 1000, 0)} = ${fmt((T4Z.il + T4Z.izmin) * 1000, 0)} mA.`, `R = (${T4Z.V} − ${fmt(T4Z.vz, 1)}) / ${fmt((T4Z.il + T4Z.izmin) * 1000, 0)} mA = ${fmt(T4Z.r, 0)} Ω. Küçük tarafa yuvarla: ${ohm(T4Z.rStd)} (zener akımı biraz artar, daha güvenli).`, `${ohm(T4Z.rStd)} ile toplam akım ${fmt(T4Z.itot * 1000, 1)} mA, zener akımı ${fmt(T4Z.iz * 1000, 1)} mA.`, `Isı: direnç ${fmt(T4Z.V - T4Z.vz, 1)} V × ${fmt(T4Z.itot * 1000, 1)} mA ≈ ${fmt(T4Z.pR * 1000, 0)} mW, zener ${fmt(T4Z.vz, 1)} V × ${fmt(T4Z.iz * 1000, 1)} mA ≈ ${fmt(T4Z.pZ * 1000, 0)} mW.`], result: `R = ${ohm(T4Z.rStd)}. Yük akımı değişirse zener akımı da değişir; yük ayrılınca tüm ${fmt(T4Z.itot * 1000, 1)} mA zenerden geçer. Zener yalnız küçük akımlar için uygundur.`, verify: [T4Z.r, 260, 0.001] } },
      { example: { title: 'Örnek 2: uygulama devresinde 9 V girişle kayıp ve verim', q: `Uygulamadaki 7805 devresinde (${T4E2.RL} Ω yük) giriş ${T4E2.vin} V iken regülatörde ne kadar güç ısıya dönüşür? Verim yüzde kaçtır?`, given: [`V_çıkış = ${T4E2.vout} V`, `Regülatörün kendi tüketimi (GND bacağından) ≈ ${fmt(T4E2.iq * 1000, 0)} mA`], steps: [`Yük akımı: I = ${T4E2.vout} V / ${T4E2.RL} Ω = ${fmt(T4E2.il * 1000, 0)} mA.`, `Kayıp: P = (${T4E2.vin} − ${T4E2.vout}) × ${fmt(T4E2.il, 2)} A = ${fmt(T4E2.p, 2)} W.`, `İdeal verim: η = P_çıkış / P_giriş = V_çıkış / V_giriş = ${T4E2.vout} / ${T4E2.vin} ≈ %${fmt(T4E2.etaIdeal * 100, 1)}.`, `Regülatörün kendi ${fmt(T4E2.iq * 1000, 0)} mA’ini de katarsan: P_giriş = ${T4E2.vin} × ${fmt((T4E2.il + T4E2.iq) * 1000, 0)} mA = ${fmt(T4E2.pin, 3)} W, η ≈ %${fmt(T4E2.eta * 100, 1)}.`], result: `${fmt(T4E2.p, 2)} W ısı; verim yaklaşık %${fmt(T4E2.etaIdeal * 100, 0)} (iç tüketimle %${fmt(T4E2.eta * 100, 0)}). 12 V girişteki kaybı uygulamada sen hesaplayacaksın.`, verify: [T4E2.p, 0.2, 0.001] } },
      { example: { title: 'Örnek 3: LM317 ile 3,3 V', q: `LM317’de R1 = ${T4E3.r1} Ω. Çıkışın ${fmt(T4E3.target, 1)} V olması için R2 ne olmalı? E12 serisinden seçince çıkış kaç volt olur?`, steps: ['Formülü R2 için çöz: R2 = R1 · (V_çıkış / 1,25 − 1).', `R2 = ${T4E3.r1} × (${fmt(T4E3.target, 1)} / 1,25 − 1) ≈ ${fmt(T4E3.r2, 1)} Ω.`, `En yakın E12 değeri ${ohm(T4E3.r2Std)}: V_çıkış = 1,25 × (1 + ${T4E3.r2Std}/${T4E3.r1}) ≈ ${fmt(T4E3.vout, 3)} V.`, `Girişin en az ~${fmt(T4E3.target + 2, 1)} V olması gerekir (LM317’nin düşmesi ~2 V).`], result: `R2 = ${ohm(T4E3.r2Std)} ile çıkış ≈ ${fmt(T4E3.vout, 2)} V; hedefin %${fmt(Math.abs(T4E3.vout / T4E3.target - 1) * 100, 1)} altında, 3,3 V’luk devreler için yeterince yakın.`, verify: [T4E3.vout, 3.281, 0.001] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Regülatörün bacak sırasını tahmin etmek. 7805’te (ön yüzden) GİRİŞ, GND, ÇIKIŞ; LM317’de ise ADJ, OUT, IN sıralıdır. İkisi aynı kılıfta olsa da bacaklar farklıdır.' },
      { box: 'mistake', text: 'Isıyı hesaba katmamak. 12 V’tan 5 V’a 0,5 A çekmek 3,5 W eder; soğutucusuz bir TO-220 kılıf bunu taşıyamaz ve iç koruma devreye girip çıkışı keser. Büyük farklarda anahtarlamalı dönüştürücü seç.' },
      { box: 'mistake', text: 'Pil boşaldıkça düşme gerilimini unutmak. 9 V’luk pil 7 V’un altına inince 7805 artık 5 V veremez; devre “bozuk” sanılır. Düşük düşmeli (LDO) bir regülatör pilden daha uzun süre yararlanır.' },
      { box: 'note', title: 'Simülatör ve gerçek', text: `Simülatördeki 7805 ideal bir 5 V kaynağı gibi davranır, ~2 V düşme gerilimini ve GND bacağından çektiği ~${fmt(T4E2.iq * 1000, 0)} mA’lik iç tüketimi hesaba katar; ${fmt(1.5, 1)} W’ı aşan kayıpta uyarı verir. Giriş ve çıkış kondansatörleri olmadan oluşabilecek salınım, ısınınca devreye giren koruma ve ±%4’lük üretim toleransı modellenmez; gerçek devrede kondansatörleri yine de tak.` },
      { recap: ['Regülatör değişken bir girişten sabit bir çıkış üretir; doğrusal regülatör fazlayı ısıya çevirir.', 'Kayıp: P = (V_giriş − V_çıkış) · I; verim yaklaşık V_çıkış / V_giriş.', '7805 = 5 V, giriş en az ~7 V (düşme ~2 V).', 'Zener + direnç yalnız küçük akımlarda; LM317 ile Vout = 1,25·(1 + R2/R1).', 'Verim önemliyse anahtarlamalı (buck) dönüştürücü kullanılır.'] },
      { check: [{ q: '7805’e 24 V veriyorsun, yük 200 mA. Kayıp ve verim kaç?', a: '(24 − 5) × 0,2 = 3,8 W; verim ≈ 5/24 ≈ %21. Soğutucu şart, buck dönüştürücü daha mantıklı.' }, { q: 'Zenerli regülatörde yük çıkarılınca zener akımına ne olur?', a: 'Dirençten geçen akımın tamamı zenerden akar; zener daha çok ısınır.' }, { q: 'LM317 ile 9 V çıkış için R1 = 240 Ω ise R2 yaklaşık kaç olmalı?', a: 'R2 = 240 × (9/1,25 − 1) = 1488 Ω; ~1,5 kΩ.' }, { q: 'Bir 3,3 V regülatörünün düşmesi 1,1 V ise giriş en az kaç volt olmalı?', a: '3,3 + 1,1 = 4,4 V.' }] },
    ],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 12, internalR: 0.01 }, -9, 0, 1);
      const u = L.add('lm7805', {}, -2, -4);
      const load = L.add('resistor', { resistance: 100, ratedPower: 1 }, 4, 0, 1);
      const vm = L.add('voltmeter', {}, 8, 0, 1);
      L.wire(L.T(ps, '+'), L.T(u, 'GİRİŞ'), 'red');
      L.wire(L.T(u, 'GND'), L.T(ps, '−'), 'black');
      L.wire(L.T(u, 'ÇIKIŞ'), L.T(load, 0), 'orange');
      L.wire(L.T(load, 1), L.T(ps, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(load, 0), 'orange');
      L.wire(L.T(vm, '−'), L.T(load, 1), 'black');
      return L.c;
    },
    setupText: 'Ayarlı kaynak (12 V) → **7805** → **100 Ω** yük. Voltmetre çıkışta.',
    steps: [
      { kind: 'measure', text: 'Çıkış gerilimini yaz.', unit: 'V', answer: (x) => V(x, first(x, 'voltmeter')), why: '7805 çıkışı 5 V’ta sabitledi; yük 50 mA çekiyor.' },
      { text: 'Girişi **9 V**’a düşür. Çıkış hâlâ ~5 V olmalı.', check: (x) => Math.abs(first(x, 'dcsupply').props.voltage - 9) < 0.15 && Math.abs(V(x, first(x, 'voltmeter')) - 5) < 0.15, why: 'Giriş değişti ama çıkış değişmedi: regülasyon. Fark (4 V) regülatörde ısıya dönüşüyor.' },
      { kind: 'calc', text: 'Giriş 12 V iken regülatörün harcadığı güç kaç W? (I = 50 mA)', unit: 'W', answer: 0.35, tol: 0.03, why: '(12 − 5) × 0,05 = 0,35 W. Yük 1 A çekseydi 7 W — büyük bir soğutucu gerekirdi!' },
      { kind: 'predict', text: 'Girişi **6 V**’a düşürürsek çıkış?', options: ['5 V kalır', '~4 V’a düşer (regülasyon kaybolur)', '6 V olur'], answer: 1, why: '7805’in ~2 V düşmeye ihtiyacı var: 6 − 2 = ~4 V.' },
      { text: 'Deneyelim: girişi **6 V** yap. Regülatörü seçince uyarıyı da gör.', check: (x) => first(x, 'dcsupply').props.voltage <= 6.3 && V(x, first(x, 'voltmeter')) < 4.6, why: 'Çıkış düştü: pil boşaldıkça bir 7805 devresi belli bir noktada çalışmayı bırakır. Daha düşük düşmeli (LDO) regülatörler bu yüzden vardır.' },
    ],
    quiz: [
      { q: '7805 en az kaç volt girişle 5 V verir?', options: ['5 V', '~7 V', '12 V', '3,3 V'], answer: 1, explain: 'Düşme gerilimi ~2 V: 5 + 2 = 7 V.' },
      { q: '12 V → 5 V, 0,5 A yük. Regülatör kaybı?', options: ['2,5 W', '3,5 W', '6 W', '0,5 W'], answer: 1, explain: '(12 − 5) × 0,5 = 3,5 W.' },
      { q: 'LM317’de R1 = 240 Ω, R2 = 480 Ω. Vout?', options: ['2,5 V', '3,75 V', '5 V', '1,25 V'], answer: 1, explain: '1,25 × (1 + 2) = 3,75 V.' },
    ],
    summary: ['Regülatör değişken girişten **sabit** çıkış üretir.', '7805 = 5 V, giriş ≥ 7 V (düşme ~2 V).', 'Doğrusal regülatör kaybı: **(Vg − Vç)·I** — ısınır.', 'LM317: **Vout = 1,25·(1 + R2/R1)**.'],
    further: '7805’i bir **LM317** ile değiştir: OUT–ADJ arasına 240 Ω, ADJ–GND arasına 390 Ω koyup 3,3 V elde et.',
  },

  // ------------------------------------------------------------------ 4.5
  {
    id: 'l4-opamp',
    level: 4,
    title: '4.5 Op-amp karşılaştırıcı: otomatik gece lambası',
    tagline: 'İki gerilimi kıyaslayıp karar vermek',
    duration: '20 dk',
    parts: ['LM358', 'LDR', 'Potansiyometre', 'LED'],
    goals: ['İşlemsel yükseltecin (op-amp) girişlerini tanımak', 'Karşılaştırıcı olarak kullanmak', 'Eşik ayarını potansiyometreyle yapmak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Sokak lambaları hava kararınca kendiliğinden yanar; bir termostat oda soğuyunca kombiyi çalıştırır. İkisinde de devre bir sensör gerilimini bir **eşikle** karşılaştırıp “evet/hayır” kararı verir. Bu kararı veren en yaygın parça, karşılaştırıcı olarak kullanılan işlemsel yükselteçtir (op-amp).' },
      { h: 'İşlemsel yükselteç' },
      { p: 'Op-amp’in iki girişi vardır: **evirmeyen (+)** ve **eviren (−)**. Çıkış, ikisi arasındaki farkı çok büyük bir kazançla (≈ 100 000) yükseltir. Bu yüzden geri besleme olmadan kullanıldığında çıkış ya en üste ya en alta “yapışır”:' },
      { formula: 'V+ > V− → çıkış ≈ VCC          V+ < V− → çıkış ≈ 0 V', where: 'LM358’in çıkışı 0 ile VCC − 1,5 V arasında salınır.' },
      { p: 'Neden böyle? Çıkış ideal olarak A · (V+ − V−) olurdu; A (açık çevrim kazancı) çok büyük olduğu için girişler arasındaki milivoltluk bir fark bile yüzlerce voltluk bir çıkış ister. Çıkış besleme gerilimini aşamayacağı için sınıra dayanır. Bu sınırlara **doyum** denir; karşılaştırıcıda op-amp hep doyumdadır, yalnızca hangi sınırda olduğu değişir.' },
      { fig: sketch(`<polygon points="120,30 120,130 220,80" class="sk-s"/>${sym.text(132, 60, '+', 'sk-m')}${sym.text(132, 112, '−', 'sk-m')}${sym.wire([[60, 55], [120, 55]])}${sym.wire([[60, 105], [120, 105]])}${sym.wire([[220, 80], [290, 80]])}${sym.text(40, 59, 'LDR bölücü', 'sk-t')}${sym.text(40, 109, 'Pot. (eşik)', 'sk-t')}${sym.text(310, 84, 'LED', 'sk-t')}`, 360, 160), caption: 'Karanlık → LDR bölücüsü yükselir → V+ > V− → çıkış HIGH → LED yanar.' },
      { h: 'Gece lambası nasıl karar verir?' },
      { p: `Üstte ${ohm(T5.Rtop)}, altta LDR olan bölücünün orta noktası + girişe gider: V+ = ${T5.V} · R_LDR / (${ohm(T5.Rtop)} + R_LDR). LDR’nin (ışığa bağımlı direnç) direnci karanlıkta büyür, bu yüzden hava karardıkça V+ yükselir. Potansiyometre − girişe sabit bir **eşik** gerilimi verir. V+ eşiği geçtiği an çıkış yukarı fırlar ve LED yanar.` },
      { fig: plot({ series: [{ fn: (lx) => vPlus(lx), label: 'V+ (LDR bölücü)' }], x0: 1, x1: 100, y0: 0, y1: 9, xlabel: 'Işık (lx)', ylabel: 'Gerilim (V)', hlines: [{ y: T5.vneg, label: `eşik ${fmt(T5.vneg, 1)} V (pot ortada)` }] }), caption: 'Simülatördeki LDR ile V+: ışık azaldıkça yükselir. Eğrinin eşiğin üstünde kaldığı bölgede LED yanar.' },
      { table: { head: ['Pin', 'Adı', 'Görevi'], rows: [['1', 'OUT1', '1. op-amp çıkışı'], ['2', 'IN1−', '1. op-amp eviren giriş'], ['3', 'IN1+', '1. op-amp evirmeyen giriş'], ['4', 'GND', 'Besleme (−)'], ['5', 'IN2+', '2. op-amp evirmeyen giriş'], ['6', 'IN2−', '2. op-amp eviren giriş'], ['7', 'OUT2', '2. op-amp çıkışı'], ['8', 'VCC', 'Besleme (+), 3–32 V']] } },
      { h: 'Geri beslemeli kullanım' },
      { p: 'Çıkıştan eviren girişe direnç ile geri besleme yapılırsa op-amp kontrollü bir **yükselteç** olur. Evirmeyen yükseltecin kazancı **1 + R_f/R_g**’dir. Filtreler, ses yükselteçleri ve sensör arayüzleri böyle yapılır.' },
      { p: 'Formül nereden gelir? Çıkış, R_f ve R_g’den oluşan bir bölücüyle − girişe geri verilir: V− = V_çıkış · R_g / (R_f + R_g). Kazanç çok büyük olduğu için op-amp çıkışı, iki giriş neredeyse eşit olana kadar ayarlar: V− ≈ V+ = V_giriş. Bu ikisini eşitleyince V_çıkış = V_giriş · (1 + R_f/R_g) bulunur. Kazancı artık op-amp’in kendisi değil, iki direnç belirler.' },
      { box: 'tip', text: 'Karşılaştırıcının eşiğe çok yakın girişte titremesini (açıp kapama) önlemek için çıkıştan + girişe küçük bir pozitif geri besleme (histerezis) eklenir: Schmitt tetikleyici.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: çıkış neden sınıra yapışır?', q: `Bir op-amp’in açık çevrim kazancı ${grp(T5E1.A)}. V+ = ${fmt(T5E1.vp, 1)} V, V− = ${fmt(T5E1.vn, 1)} V ve besleme 0–${T5.V} V. Çıkış ne olur?`, steps: [`Fark: V+ − V− = ${fmt(T5E1.vp - T5E1.vn, 1).replace('-', '−')} V.`, `İdeal çıkış: A · fark = ${grp(T5E1.A)} × (${fmt(T5E1.vp - T5E1.vn, 1).replace('-', '−')}) = ${grp(T5E1.ideal).replace('-', '−')} V. Böyle bir gerilim olamaz.`, 'Çıkış, ulaşabileceği en düşük değere, yani ~0 V’a yapışır.'], result: 'Çıkış LOW (~0 V). Farkın büyüklüğü değil, yalnızca işareti önemlidir.', verify: [T5E1.ideal, -10000, 0.001] } },
      { example: { title: 'Örnek 2: uygulama devresinde 50 lx ve başka bir eşik', q: `Uygulamadaki gece lambasında (${T5.V} V, üst direnç ${ohm(T5.Rtop)}) ışık ${T5E2.lux} lx. Simülatördeki LDR bu ışıkta ${ohm(Math.round(T5E2.r))} gösteriyor. Pot ortadayken (V− = ${fmt(T5.vneg, 1)} V) LED yanar mı? Potu V− = ${fmt(T5E2.vn2, 0)} V olacak şekilde çevirirsen LED hangi LDR direncinde yanmaya başlar?`, given: ['Simülatördeki LDR: R = 10 kΩ · (lx / 10)^−0,8'], steps: [`V+ = ${T5.V} × ${fmt(T5E2.r, 0)} / (${T5.Rtop} + ${fmt(T5E2.r, 0)}) ≈ ${fmt(T5E2.vp, 2)} V.`, `${fmt(T5E2.vp, 2)} V < ${fmt(T5.vneg, 1)} V ⇒ çıkış LOW, LED sönük.`, `Yeni eşik: ${T5.V} · R / (${T5.Rtop} + R) = ${fmt(T5E2.vn2, 0)} ⇒ R = ${T5.Rtop} × ${fmt(T5E2.vn2, 0)} / (${T5.V} − ${fmt(T5E2.vn2, 0)}) = ${ohm(T5E2.rTh)}.`, `LDR formülünden bu direnç ≈ ${fmt(T5E2.luxTh, 0)} lx’a karşılık gelir: eşik düşünce lamba daha aydınlıkta yanmaya başlar.`], result: `${T5E2.lux} lx’ta LED sönük. Eşik ${fmt(T5E2.vn2, 0)} V iken LED, LDR ${ohm(T5E2.rTh)}’u (≈ ${fmt(T5E2.luxTh, 0)} lx) geçince yanar. Pot ortadaki eşik için aynı hesabı uygulamada sen yapacaksın.`, verify: [T5E2.rTh, 5000, 0.001] } },
      { example: { title: 'Örnek 3: evirmeyen yükselteç ve tavan', q: `LM358 ile ${T5.V} V beslemeli evirmeyen bir yükselteç kuruyorsun: R_f = ${ohm(T5E3.rf)}, R_g = ${ohm(T5E3.rg)}. Girişe ${fmt(T5E3.v1, 1)} V ve ${fmt(T5E3.v2, 1)} V verirsen çıkış ne olur?`, steps: [`Kazanç: G = 1 + ${T5E3.rf / 1000} / ${T5E3.rg / 1000} = ${fmt(T5E3.G, 1)}.`, `${fmt(T5E3.v1, 1)} V giriş: ${fmt(T5E3.G, 1)} × ${fmt(T5E3.v1, 1)} = ${fmt(T5E3.o1, 2)} V. Bu, çıkışın tavanının (${T5.V} − 1,5 = ${fmt(T5.hi, 1)} V) altında: geçerli.`, `${fmt(T5E3.v2, 1)} V giriş: ${fmt(T5E3.G, 1)} × ${fmt(T5E3.v2, 1)} = ${fmt(T5E3.o2, 2)} V olmalıydı; ama LM358 ${fmt(T5.hi, 1)} V’un üstüne çıkamaz.`], result: `${fmt(T5E3.o1, 2)} V ve ~${fmt(T5.hi, 1)} V (kırpılır). Yükselteç ancak çıkış sınırlarının içinde doğrusaldır.`, verify: [T5E3.o1, 2.85, 0.001] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: '+ ve − girişleri karıştırmak. Bölücüleri ters bağlarsan lamba karanlıkta söner, aydınlıkta yanar. Karar kuralı hep aynıdır: + girişi büyükse çıkış HIGH.' },
      { box: 'mistake', text: 'Op-amp çıkışından doğrudan büyük yük sürmek. LM358 çıkışı birkaç on mA verebilir; LED için seri direnç, röle ya da motor için transistör gerekir (Ders 4.1).' },
      { box: 'mistake', text: 'LM358 çıkışının VCC’ye kadar çıkacağını sanmak. Bu op-amp’in çıkışı ancak VCC − 1,5 V’a kadar yükselir; 5 V beslemede HIGH yaklaşık 3,5 V’tur.' },
      { box: 'note', title: 'Simülatör ve gerçek', text: `Simülatördeki LM358 modelinin açık çevrim kazancı gerçek parçanınkinden küçüktür (20 000) ama karşılaştırıcı davranışı aynıdır. Çıkış 0 V ile VCC − 1,5 V arasında sınırlanır; LED yanarken çıkış, iç direnci yüzünden bunun biraz altında kalır (LED akımı (${fmt(T5.hi, 1)} − ${fmt(T5.vfW, 1)}) / ${T5.rled} ≈ ${fmt(T5E2.iled * 1000, 1)} mA tahmininden biraz az çıkar). Gerçek LM358’in birkaç mV’luk giriş ofseti ve sınırlı hızı burada modellenmez; hızlı karar gereken yerlerde LM393 gibi özel karşılaştırıcılar kullanılır.` },
      { recap: ['Op-amp + ve − girişleri arasındaki farkı çok büyük bir kazançla yükseltir.', 'Geri beslemesiz kullanımda karşılaştırıcıdır: V+ > V− ise çıkış HIGH, değilse LOW.', 'Eşik, potansiyometreli bir bölücüyle − girişe verilir; sensör bölücüsü + girişe.', 'Evirmeyen yükselteç: G = 1 + R_f/R_g; çıkış besleme sınırlarını aşamaz.', 'Eşik civarındaki titremeyi histerezis (Schmitt tetikleyici) önler.'] },
      { check: [{ q: 'V+ = 4,51 V, V− = 4,50 V. Çıkış ne olur, neden?', a: 'HIGH: fark yalnızca 10 mV ama kazanç o kadar büyük ki çıkış üst sınıra yapışır.' }, { q: 'Gece lambasında LDR ile 10 kΩ’un yerini değiştirirsen ne olur?', a: 'Karanlıkta V+ düşer, aydınlıkta yükselir: lamba aydınlıkta yanar. Davranış tersine döner.' }, { q: 'Evirmeyen yükselteçte R_f = 0 (kısa devre) olursa kazanç kaç olur?', a: 'G = 1 + 0 = 1: çıkış girişi aynen izler (gerilim izleyici, tampon).' }, { q: 'LM358’i 5 V ile besleyip karşılaştırıcı yaptın. Çıkışı bir mikrodenetleyicinin 5 V girişine bağlarsan HIGH olarak okunur mu?', a: 'Çıkış en fazla ~3,5 V olur; çoğu 5 V girişte HIGH sayılır ama sınıra yakındır. Emin olmak için gerçek karşılaştırıcı (LM393 + pull-up) tercih edilir.' }] },
    ],
    setup() {
      return preset('Gece lambası (LDR + LM358)');
    },
    setupText: 'Hazır **gece lambası**: 10 kΩ + LDR bölücüsü LM358’in **+** girişine, potansiyometre (eşik) **−** girişine bağlı. Çıkışta beyaz LED.',
    steps: [
      { kind: 'observe', text: 'Ortam aydınlık (300 lx): LED sönük. LM358’i seç ve çıkış gerilimine bak.', why: 'LDR’nin direnci küçük, + girişi ~0,6 V; − girişi (pot) ~4,5 V. V+ < V− → çıkış ≈ 0.' },
      { text: 'LDR’yi seç ve ışığı **5 lx**’a indir: LED yansın.', check: (x) => first(x, 'ldr').props.lux <= 10 && lit(x, first(x, 'led')), why: 'Karanlıkta LDR’nin direnci arttı, + girişi 4,5 V’u geçti ve çıkış HIGH oldu.' },
      { kind: 'calc', text: 'Pot ortadayken (− giriş = 4,5 V) LED hangi LDR direncinde yanmaya başlar? (Üst direnç 10 kΩ, besleme 9 V)', unit: 'kΩ', answer: 10, tol: 0.02, why: 'V+ = 9·R_LDR / (10k + R_LDR) = 4,5 V → R_LDR = 10 kΩ. Bu ~10 lx’a karşılık gelir.' },
      { text: 'Işığı tekrar **300 lx** yap; LED sönsün.', check: (x) => first(x, 'ldr').props.lux >= 250 && !lit(x, first(x, 'led')), why: 'Aydınlıkta + girişi eşiğin altına düştü.' },
      { kind: 'predict', text: 'LED’in 300 lx’ta bile yanmasını istiyorsak potansiyometre çıkışını (− giriş)…', options: ['artırmalıyız', 'azaltmalıyız (0,6 V’un altına)'], answer: 1, why: 'Eşik (−) düşerse + girişindeki küçük gerilim bile onu geçer.' },
      { text: 'Potansiyometreyi çevirerek LED’i **300 lx’ta** yak.', check: (x) => first(x, 'ldr').props.lux >= 250 && lit(x, first(x, 'led')), why: 'Eşiği düşürdün: lamba artık loş ortamda da yanıyor. Gerçek ürünlerde bu ayar, lambanın hangi karanlıkta devreye gireceğini belirler.' },
    ],
    quiz: [
      { q: 'Karşılaştırıcıda V+ = 2 V, V− = 3 V. Çıkış?', options: ['HIGH', 'LOW', '2,5 V', 'Belirsiz'], answer: 1, explain: 'V+ < V− → çıkış alta yapışır.' },
      { q: 'Op-amp’in açık çevrim kazancı yaklaşık?', options: ['1', '10', '100 000', '0'], answer: 2, explain: 'Çok büyük kazanç yüzünden geri beslemesiz kullanımda çıkış hep doyuma gider.' },
      { q: 'Histerezis ne işe yarar?', options: ['Kazancı artırır', 'Eşik civarındaki titremeyi önler', 'Akımı sınırlar', 'Isıyı azaltır'], answer: 1, explain: 'Açma ve kapama eşiklerini ayırarak gürültüde çıkışın gidip gelmesini engeller.' },
    ],
    summary: ['Op-amp + ve − girişleri arasındaki farkı yükseltir.', 'Geri beslemesiz: **karşılaştırıcı** (çıkış HIGH ya da LOW).', 'Eşik, potansiyometreli bir bölücüyle ayarlanır.', 'Geri beslemeyle kontrollü yükselteç olur.'],
  },

  // ------------------------------------------------------------------ 4.6
  {
    id: 'l4-555',
    level: 4,
    title: '4.6 555 zamanlayıcı: kendi saatini üret',
    tagline: 'Astable (serbest çalışan) osilatör',
    duration: '25 dk',
    parts: ['NE555', 'Dirençler', 'Kondansatör', 'LED'],
    goals: ['555’in iç yapısını (iki karşılaştırıcı + flip-flop) kavramak', 'Frekans ve doluluk oranını hesaplamak', 'R ve C ile hızı değiştirmek'],
    theory: [
      { h: 'Bir efsane entegre' },
      { p: '1972’den beri milyarlarca üretilen 555; içinde iki **karşılaştırıcı**, bir **flip-flop** ve bir **deşarj transistörü** barındırır. Eşikler VCC’nin ⅓’ü ve ⅔’üdür.' },
      { box: 'life', text: 'Yanıp sönen ikaz ışıkları, basit ses üreteçleri, PWM motor sürücüler ve dijital devrelere saat sinyali: 555’in klasik kullanımları.' },
      { p: 'Bir devrenin kendi kendine, düzenli aralıklarla bir şey yapması için bir **saate** (osilatöre) ihtiyacı vardır. Mikrodenetleyici olmadan bu saati üretmenin en kolay yolu 555’tir: bir kondansatörün dolma ve boşalma süresini ölçerek kare dalga üretir.' },
      { h: 'İçeride ne var?' },
      { p: '**Flip-flop**, iki durumdan birini hatırlayan bir bellek hücresidir: S (kur) girişi onu 1’e, R (sıfırla) girişi 0’a çeker ve yeni bir komut gelene kadar o durumda kalır. İçteki üç eşit direnç (her biri 5 kΩ) VCC’yi bölerek ⅔·VCC ve ⅓·VCC referanslarını üretir. THR girişi ⅔·VCC’yi geçince üst karşılaştırıcı flip-flop’u sıfırlar; TRIG girişi ⅓·VCC’nin altına inince alt karşılaştırıcı onu kurar.' },
      { fig: sketch(`${sym.text(60, 16, 'VCC (8)', 'sk-t')}${sym.wire([[60, 20], [60, 25]])}${sym.resistor(60, 50, '5 k', true)}${sym.resistor(60, 100, '5 k', true)}${sym.resistor(60, 150, '5 k', true)}${sym.ground(60, 175)}${sym.dot(60, 75)}${sym.dot(60, 125)}${sym.wire([[60, 75], [125, 75]])}${sym.wire([[60, 125], [125, 125]])}${sym.text(95, 70, '⅔ VCC', 'sk-p')}${sym.text(95, 120, '⅓ VCC', 'sk-p')}${sym.box(160, 75, 70, 30, 'Kar. 1')}${sym.box(160, 125, 70, 30, 'Kar. 2')}${sym.text(160, 52, 'THR (6)', 'sk-p')}${sym.text(160, 155, 'TRIG (2)', 'sk-p')}${sym.wire([[195, 75], [215, 75], [215, 88], [235, 88]])}${sym.wire([[195, 125], [215, 125], [215, 112], [235, 112]])}${sym.box(270, 100, 70, 60, 'FF')}${sym.text(243, 84, 'R', 'sk-p', 'start')}${sym.text(243, 120, 'S', 'sk-p', 'start')}${sym.wire([[305, 100], [330, 100]])}${sym.text(352, 104, 'OUT (3)', 'sk-p')}${sym.wire([[270, 130], [270, 150]])}${sym.text(270, 165, 'DIS (7) transistörü', 'sk-p')}`, 380, 190), caption: '555’in içi: üç 5 kΩ’luk bölücü iki eşik üretir; karşılaştırıcılar flip-flop’u (FF) kurar ya da sıfırlar.' },
      { table: { head: ['Pin', 'Adı', 'Astable devrede'], rows: [['1', 'GND', 'Toprak'], ['2', 'TRIG', 'Kondansatöre (6 ile birleşik)'], ['3', 'OUT', 'Çıkış: LED + direnç'], ['4', 'RESET', 'VCC’ye (aktif LOW)'], ['5', 'CTRL', 'Boş ya da 10 nF ile GND’ye'], ['6', 'THR', 'Kondansatöre'], ['7', 'DIS', 'R1 ile R2’nin birleştiği nokta'], ['8', 'VCC', 'Besleme (4,5–16 V)']] } },
      { h: 'Astable döngü' },
      { steps: ['Kondansatör R1 + R2 üzerinden dolar; çıkış HIGH.', 'Gerilim ⅔·VCC’ye ulaşınca üst karşılaştırıcı flip-flop’u sıfırlar: çıkış LOW, DIS pini GND’ye bağlanır.', 'Kondansatör R2 üzerinden DIS’e boşalır.', 'Gerilim ⅓·VCC’ye inince alt karşılaştırıcı flip-flop’u kurar: çıkış HIGH, döngü baştan.'] },
      { fig: plot({ series: [{ pts: (() => { const p = []; let v = 3; let t = 0; let up = true; for (let i = 0; i < 600; i++) { const dt = 0.005; if (up) { v += ((9 - v) / (0.048 * 10)) * dt; if (v >= 6) up = false; } else { v -= (v / (0.047 * 10)) * dt; if (v <= 3) up = true; } t += dt; p.push([t, v]); } return p; })(), label: 'V_C' }, { pts: (() => { const p = []; let v = 3; let t = 0; let up = true; for (let i = 0; i < 600; i++) { const dt = 0.005; if (up) { v += ((9 - v) / 0.48) * dt; if (v >= 6) up = false; } else { v -= (v / 0.47) * dt; if (v <= 3) up = true; } t += dt; p.push([t, up ? 8.5 : 0.2]); } return p; })(), label: 'Çıkış', color: '#f59e0b' }], x0: 0, x1: 3, y0: 0, y1: 9.5, xlabel: 'Zaman (s)', ylabel: 'Gerilim (V)', hlines: [{ y: 6, label: '⅔ VCC' }, { y: 3, label: '⅓ VCC' }] }), caption: 'Kondansatör ⅓ ile ⅔ VCC arasında gidip gelir; çıkış kare dalgadır.' },
      { h: '0,693 nereden geliyor?' },
      { p: 'Bir RC devresinde kondansatör, hedef gerilime doğru üstel olarak yaklaşır. Zaman sabiti τ = R·C’dir. Dolma sırasında hedef VCC, başlangıç ⅓·VCC’dir:' },
      { formula: 'V_C(t) = V_hedef − (V_hedef − V_başlangıç) · e^(−t/τ)', where: 'Dolma: ⅓·VCC’den ⅔·VCC’ye, hedef VCC. Kalan fark ⅔·VCC’den ⅓·VCC’ye iner, yani yarıya: e^(−t/τ) = ½ ⇒ t = τ · ln 2 ≈ 0,693·τ. Boşalmada da (⅔ → ⅓, hedef 0) oran yine ½ çıkar.' },
      { p: 'Dolma yolunda R1 + R2, boşalma yolunda yalnız R2 vardır (DIS pini R1’in alt ucunu GND’ye çeker). Bu yüzden:' },
      { formula: 't_H = 0,693·(R1 + R2)·C    t_L = 0,693·R2·C    f ≈ 1,44 / ((R1 + 2·R2)·C)', where: 'Doluluk oranı D = t_H / (t_H + t_L) = (R1 + R2) / (R1 + 2·R2): her zaman %50’nin üstünde. 1,44 ≈ 1 / 0,693.' },
      { calc: { title: '555 frekansı', inputs: [{ k: 'r1', label: 'R1', unit: 'kΩ', v: 1 }, { k: 'r2', label: 'R2', unit: 'kΩ', v: 47 }, { k: 'c', label: 'C', unit: 'µF', v: 10 }], out: (v) => { const f = 1.44 / ((v.r1 + 2 * v.r2) * 1000 * v.c * 1e-6); return `f = **${f.toFixed(3)} Hz** (periyot ${(1000 / f).toFixed(0)} ms), doluluk %${(((v.r1 + v.r2) / (v.r1 + 2 * v.r2)) * 100).toFixed(1)}`; } } },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: süreler, frekans ve doluluk', q: `Bir 555 astable devresinde R1 = ${ohm(T6E1.R1)}, R2 = ${ohm(T6E1.R2)}, C = ${fmt(T6E1.C * 1e6, 1)} µF. HIGH ve LOW süreleri, frekans ve doluluk oranı nedir?`, steps: [`t_H = 0,693 × (${T6E1.R1 / 1000} + ${T6E1.R2 / 1000}) kΩ × ${fmt(T6E1.C * 1e6, 1)} µF ≈ ${fmt(T6E1.tH * 1000, 1)} ms.`, `t_L = 0,693 × ${T6E1.R2 / 1000} kΩ × ${fmt(T6E1.C * 1e6, 1)} µF ≈ ${fmt(T6E1.tL * 1000, 1)} ms.`, `T = t_H + t_L ≈ ${fmt((T6E1.tH + T6E1.tL) * 1000, 1)} ms ⇒ f = 1 / T ≈ ${fmt(T6E1.f, 2)} Hz.`, `D = ${fmt(T6E1.tH * 1000, 1)} / ${fmt((T6E1.tH + T6E1.tL) * 1000, 1)} ≈ %${fmt(T6E1.D * 100, 1)}.`], result: `t_H ≈ ${fmt(T6E1.tH * 1000, 0)} ms, t_L ≈ ${fmt(T6E1.tL * 1000, 0)} ms, f ≈ ${fmt(T6E1.f, 2)} Hz, D ≈ %${fmt(T6E1.D * 100, 0)}. R1, R2’ye göre küçük olmadığı için doluluk %50’den belirgin biçimde büyük.`, verify: [T6E1.f, 5.686, 0.01] } },
      { example: { title: 'Örnek 2: uygulama devresinde HIGH süresi ve LED akımı', q: `Uygulamadaki flaşörde (R1 = ${ohm(T6.R1)}, R2 = ${ohm(T6.R2)}, C = ${fmt(T6.C * 1e6, 0)} µF, ${T6.V} V) LED her seferinde ne kadar süre yanar? Yanarken akımı yaklaşık kaç mA?`, given: [`LED: kırmızı, Vf ≈ ${fmt(T6.vfR, 1)} V, seri ${T6.rled} Ω`, 'Simülatörde çıkış HIGH ≈ VCC'], steps: [`LED çıkış HIGH iken yanar: t_H = 0,693 × (${T6.R1 / 1000} + ${T6.R2 / 1000}) kΩ × ${fmt(T6.C * 1e6, 0)} µF ≈ ${fmt(T6E2.tH, 3)} s.`, `LED akımı: I = (${T6.V} − ${fmt(T6.vfR, 1)}) / ${T6.rled} Ω ≈ ${fmt(T6E2.iled * 1000, 1)} mA.`, 'Gerçek NE555’te çıkış HIGH, VCC’den ~1,5 V aşağıda kalır; aynı devrede akım daha az çıkar.'], result: `LED her seferinde ~${fmt(T6E2.tH, 2)} s yanar, akımı ≈ ${fmt(T6E2.iled * 1000, 1)} mA. Frekansı ve doluluk oranını uygulamada sen hesaplayacaksın.`, verify: [T6E2.tH, 0.3327, 0.01] } },
      { example: { title: 'Örnek 3: istenen frekansa göre R2 seçmek', q: `C = ${fmt(T6E3.C * 1e6, 0)} µF ve R1 = ${ohm(T6E3.R1)} ile LED’in saniyede ${T6E3.f} kez yanıp sönmesini istiyorsun. R2 ne olmalı? E12 değeriyle frekans ne çıkar?`, steps: [`f = 1,44 / ((R1 + 2·R2)·C) ⇒ R1 + 2·R2 = 1,44 / (f·C) = 1,44 / (${T6E3.f} × ${fmt(T6E3.C * 1e6, 0)} µF) = ${ohm(1.44 / (T6E3.f * T6E3.C))}.`, `R2 = (${fmt(1.44 / (T6E3.f * T6E3.C) / 1000, 0)} − ${T6E3.R1 / 1000}) / 2 kΩ = ${fmt(T6E3.r2 / 1000, 1)} kΩ.`, `E12’de alt değer ${ohm(T6E3.r2Std)}: f = 1,44 / ((${T6E3.R1 / 1000} + ${(2 * T6E3.r2Std) / 1000}) kΩ × ${fmt(T6E3.C * 1e6, 0)} µF) ≈ ${fmt(T6E3.fNew, 2)} Hz.`, `Doluluk: (${T6E3.R1 / 1000} + ${T6E3.r2Std / 1000}) / (${T6E3.R1 / 1000} + ${(2 * T6E3.r2Std) / 1000}) ≈ %${fmt(T6E3.D * 100, 1)}.`], result: `R2 = ${ohm(T6E3.r2Std)} ile f ≈ ${fmt(T6E3.fNew, 2)} Hz. Tam ${T6E3.f} Hz için 33 kΩ’a seri küçük bir direnç ya da trimpot eklenir; elektrolitik kondansatörün ±%20’lik toleransı da frekansı aynı oranda kaydırabilir.`, verify: [T6E3.r2, 35500, 0.001] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'RESET pinini (4) boşta bırakmak. Gerçek 555’te boştaki RESET gürültü toplar ve devre rastgele durabilir; her zaman VCC’ye bağla. Simülatör boştaki RESET’i HIGH sayar, bu yüzden hatayı burada görmezsin.' },
      { box: 'mistake', text: 'R2’yi sıfır yapmak (DIS’i doğrudan kondansatöre bağlamak). Boşalma yolu direnç olmadan kısa devre olur, DIS transistöründen büyük akım akar ve osilasyon bozulur.' },
      { box: 'mistake', text: 'Frekansı yalnız C ile hesaplayıp birimleri karıştırmak: kΩ ile µF çarpılınca sonuç milisaniyedir (1 kΩ × 1 µF = 1 ms).' },
      { box: 'note', title: 'Simülatör ve gerçek', text: 'Simülatördeki 555, iç bölücüyü (3 × 5 kΩ) ve iki karşılaştırıcı eşiğini gerçeğe uygun kurar; kendi besleme akımını da (5 V’ta ~3 mA) hesaba katar. Çıkış HIGH iken çıkış neredeyse VCC’ye ulaşır; gerçek bipolar NE555’te HIGH seviyesi VCC’den ~1,5 V düşüktür. Elektrolitik kondansatörün ±%20 toleransı ve dirençlerin ±%5’i yalnızca tolerans ayarı açıkken uygulanır; kapalıyken ölçtüğün frekans formülle neredeyse birebir örtüşür.' },
      { recap: ['555 = üç eşit dirençli bölücü + iki karşılaştırıcı + flip-flop + deşarj transistörü.', 'Astable modda kondansatör ⅓ ile ⅔ VCC arasında dolup boşalır; çıkış kare dalgadır.', 'Her yarım periyot t = 0,693·R·C: dolmada R1 + R2, boşalmada R2.', 'f ≈ 1,44 / ((R1 + 2·R2)·C); doluluk her zaman %50’nin üstünde.', 'RESET’i VCC’ye bağla; R ya da C büyüdükçe frekans düşer.'] },
      { check: [{ q: 'R1 = 1 kΩ, R2 = 10 kΩ, C = 100 µF. t_L yaklaşık kaç saniye?', a: 't_L = 0,693 × 10 kΩ × 100 µF ≈ 0,69 s.' }, { q: 'Astable devrede THR (6) ve TRIG (2) neden birlikte kondansatöre bağlanır?', a: 'İki karşılaştırıcı aynı kondansatör gerilimini izler: THR üst eşiği (⅔·VCC), TRIG alt eşiği (⅓·VCC) yakalar; böylece gerilim iki eşik arasında gidip gelir.' }, { q: 'Doluluk oranını %50’ye yaklaştırmak için R1 ve R2 nasıl seçilmeli?', a: 'R1 ≪ R2: o zaman (R1 + R2) / (R1 + 2·R2) ≈ ½ olur.' }, { q: 'Besleme 9 V’tan 6 V’a düşerse frekans değişir mi?', a: 'Neredeyse değişmez: eşikler VCC’nin kesirleri olduğu için dolma ve boşalma oranları aynı kalır.' }] },
    ],
    setup() {
      return preset('555 yanıp sönen LED');
    },
    setupText: 'Hazır **555 flaşör**: R1 = 1 kΩ, R2 = 47 kΩ, C = 10 µF, çıkışta 330 Ω + kırmızı LED.',
    steps: [
      { kind: 'calc', text: 'Yanıp sönme frekansını hesapla.', unit: 'Hz', answer: 1.44 / ((1000 + 94000) * 10e-6), tol: 0.03, why: '1,44 / (95 000 × 0,00001) ≈ 1,52 Hz — saniyede ~1,5 kez.' },
      { kind: 'calc', text: 'Doluluk oranı yüzde kaç?', unit: '%', answer: (48 / 95) * 100, tol: 0.02, why: '(1 + 47) / (1 + 94) ≈ %50,5. R1 ≪ R2 olduğu için neredeyse simetrik.' },
      { kind: 'observe', text: 'LED’in yanıp söndüğünü gör. 555’i seçip simülasyon zamanını izle: bir saniyede kaç kez yanıyor?', why: 'Yaklaşık 1,5 kez. Ölçüm hesapla örtüşüyor.' },
      { kind: 'predict', text: 'Kondansatörü **22 µF** yaparsak yanıp sönme?', options: ['Hızlanır', 'Yavaşlar (~2,2 kat)', 'Değişmez'], answer: 1, why: 'f ∝ 1/C: C 2,2 katına çıkınca frekans 2,2’ye bölünür (~0,69 Hz).' },
      { text: 'Kondansatörü seçip kapasitesini **22 µF** yap.', check: (x) => comps(x, 'electrolytic').some((c) => Math.abs(c.props.capacitance - 22) < 1), why: 'LED artık daha yavaş yanıp sönüyor. Zaman sabiti büyüdü.' },
      { text: 'Şimdi **R2**’yi (47 kΩ) **10 kΩ** yaparak yeniden hızlandır.', check: (x) => comps(x, 'resistor').some((r) => Math.abs(r.props.resistance - 10000) < 100), why: 'f = 1,44 / ((1 + 20) kΩ × 22 µF) ≈ 3,1 Hz. Ayrıca doluluk oranı (11/21 ≈ %52) da değişti.' },
    ],
    quiz: [
      { q: '555 astable’da kondansatör hangi gerilimler arasında salınır?', options: ['0 – VCC', '⅓ VCC – ⅔ VCC', '0 – ½ VCC', '0,7 V – VCC'], answer: 1, explain: 'İçteki karşılaştırıcıların eşikleri ⅓ ve ⅔ VCC’dir.' },
      { q: 'R2 iki katına çıkarsa frekans yaklaşık?', options: ['İki katına çıkar', 'Yarıya iner', 'Değişmez', 'Dört katına çıkar'], answer: 1, explain: 'R1 ≪ R2 iken f ≈ 1,44 / (2·R2·C): R2 iki katı → f yarı.' },
      { q: 'Klasik 555 astable devresinde doluluk oranı neden %50’nin altına inemez?', options: ['C yüzünden', 't_H, R1 + R2 ile; t_L yalnız R2 ile belirlendiği için', 'Çıkış zayıf olduğu için', 'İner'], answer: 1, explain: 't_H > t_L her zaman; altına inmek için R2’ye paralel diyot eklenir.' },
    ],
    summary: ['555 = iki karşılaştırıcı + flip-flop + deşarj transistörü.', 'Astable: kondansatör ⅓–⅔ VCC arasında salınır, çıkış kare dalga.', '**f ≈ 1,44 / ((R1 + 2·R2)·C)**.', 'R veya C büyüdükçe frekans düşer.'],
    further: 'Çıkışa LED yerine bir **CD4017** sayıcının CLK girişini bağla ve 10 LED’le yürüyen ışık yap (Seviye 6’da yapacağız).',
  },
];

void sym;
void ARROW_DEF;
void plot;
void sketch;
