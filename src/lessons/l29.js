// Seviye 29 — Devre Teorisi 2: ileri konular (üniversite)
// Bağımlı kaynaklı devrelerde Thevenin (test kaynağı), iki kapılı devre parametreleri (z, h, ABCD) ve kaskad,
// üç fazlı sistemler (yıldız, √3, nötr akımı), bağlaşımlı bobinler (karşılıklı endüktans, nokta kuralı),
// ikinci derece bant durduran / bant geçiren süzgeç tasarımı ve ölçekleme.
import { lab, first, comps, I, plot, sketch, sym, byLabel, ARROW_DEF } from './kit.js';
import { phaseDeg } from './l16.js';

export const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
 // eksi işaretli değerler için tipografik eksi
export const par = (a, b) => (a * b) / (a + b);
const amp = (x, label) => I(x, comps(x, 'ammeter').find((c) => c.label === label));
const vm = (x, label) => {
  const m = comps(x, 'voltmeter').find((c) => c.label === label);
  return x.sim.result?.comp.get(m?.id)?.V ?? 0;
};
const mm = (x, label) => {
  const m = comps(x, 'multimeter').find((c) => c.label === label);
  return x.sim.result?.comp.get(m?.id)?.reading?.value ?? 0;
};
const res = (x, label) => byLabel(x, label)?.props.resistance ?? 0;
const closed = (x, label) => !!byLabel(x, label)?.props.closed;
const fgen = (x) => first(x, 'funcgen');

// ---------------------------------------------------------------- 29.1 bağımlı kaynak (evirici op-amp: v_o = −K·v_a)
export const D1 = { VS: 3, R1: 2000, RG: 10000, RF: 10000, R3: 5000 };
export const K1 = D1.RF / D1.RG;
const gth1 = (rf) => 1 / D1.R1 + 1 / D1.RG + (1 + rf / D1.RG) / D1.R3;
export const RTH1 = 1 / gth1(D1.RF); // 1 kΩ
export const ISC1 = D1.VS / D1.R1; // 1,5 mA
export const VOC1 = ISC1 * RTH1; // 1,5 V
export const RWRONG1 = 1 / (1 / D1.R1 + 1 / D1.RG + 1 / D1.R3); // bağımlı kaynağı da sıfırlayınca (yanlış)
const RF500 = ((1 / 500 - 1 / D1.R1 - 1 / D1.RG) * D1.R3 - 1) * D1.RG; // 60 kΩ
const testMode = (x) => (byLabel(x, 'V_s')?.props.voltage ?? 9) <= 0.01 && !closed(x, 'Kısa devre') && closed(x, 'Test');

// ---------------------------------------------------------------- 29.2 iki kapılı (T ağı)
export const T2 = { V1: 12, RA: 1000, RB: 2000, RC: 3000 };
export const Z11 = T2.RA + T2.RC;
export const Z21 = T2.RC;
const H11 = T2.RA + par(T2.RB, T2.RC);
const H21 = -T2.RC / (T2.RB + T2.RC);
export const AP = 1 + T2.RA / T2.RC;
export const BP = T2.RA + T2.RB + (T2.RA * T2.RB) / T2.RC;
export const CP = 1 / T2.RC;
export const ATOT = AP * AP + BP * CP; // 3
const I1OPEN = T2.V1 / Z11;
const I2SC = (T2.V1 / H11) * -H21;

// ---------------------------------------------------------------- 29.3 üç faz (op-amp’lı faz kaydırıcılarla)
const P3 = { VM: 5, F: 50, C: 1e-6, RL: 1000 };
export const W50 = 2 * Math.PI * 50;
export const RPH3 = Math.round(Math.sqrt(3) / (W50 * P3.C)); // 5513 Ω: her kat −120°
export const VF3 = P3.VM / Math.SQRT2;
const VL3 = Math.sqrt(3) * VF3;
const IN3 = (VF3 / 500 - VF3 / P3.RL) * 1000; // R_A = 500 Ω iken nötr akımı (mA)
const inMa = (x) => mm(x, 'I_N (V/1 Ω)') * 1000;

// ---------------------------------------------------------------- 29.4 bağlaşımlı bobinler (trafo modeli: L₁ = 2 H, k = 1)
export const C4 = { V: 12, L1: 2, N: 0.5, RS: 10 };
export const L2_4 = C4.N * C4.N * C4.L1; // 0,5 H
export const M4 = C4.N * C4.L1; // 1 H
export const LAID = C4.L1 + L2_4 + 2 * M4; // 4,5 H
export const LOPP = C4.L1 + L2_4 - 2 * M4; // 0,5 H
const I1_4 = C4.V / (W50 * C4.L1); // A
const iMa4 = (x) => mm(x, 'I (V/10 Ω)') * 100; // V/10 Ω → mA
const pos = (x, label) => (byLabel(x, label)?.props.toB ? 'B' : 'A');

// ---------------------------------------------------------------- 29.5 bant durduran (çentik) süzgeç
export const F5 = { R: 200, L: 1, RL: 10, C: 10e-6 };
export const F05 = 1 / (2 * Math.PI * Math.sqrt(F5.L * F5.C));
export const Q5 = Math.sqrt(F5.L / F5.C) / (F5.R + F5.RL);
export const BW5 = F05 / Q5;
export const F1_5 = F05 * (Math.sqrt(1 + 1 / (4 * Q5 * Q5)) - 1 / (2 * Q5));
export const F2_5 = F05 * (Math.sqrt(1 + 1 / (4 * Q5 * Q5)) + 1 / (2 * Q5));
export const DEPTH5 = F5.RL / (F5.R + F5.RL);
const lc5 = (x) => {
  const L = byLabel(x, 'L').props.inductance * 1e-3;
  const C = byLabel(x, 'C').props.capacitance * 1e-6;
  return { L, C, f0: 1 / (2 * Math.PI * Math.sqrt(L * C)) };
};
const ratio5 = (x) => {
  const vi = mm(x, 'V_giriş');
  return vi > 1e-6 ? mm(x, 'V_çıkış') / vi : 1;
};
const orig5 = (x) => byLabel(x, 'L').props.inductance === F5.L * 1000 && byLabel(x, 'C').props.capacitance === F5.C * 1e6 && res(x, 'R') === F5.R;

export const L29 = [
  // ------------------------------------------------------------------ 29.1
  {
    id: 'l29-bagimli',
    level: 29,
    title: '29.1 Bağımlı kaynaklı devreler ve test kaynağı ile Thevenin',
    tagline: 'Bağımlı kaynak sıfırlanmaz',
    duration: '40 dk',
    parts: ['Op-amp (µA741) — bağımlı kaynak', '±12 V çift besleme', 'Ayarlı kaynak (V_s)', 'Test kaynağı (1 V)', 'Dirençler', 'Voltmetre', '2 ampermetre', '2 anahtar'],
    goals: ['Dört bağımlı kaynak türünü tanımak ve op-amp ile gerçeklemek', 'Bağımlı kaynak içeren devrede düğüm denklemini yazmak', 'Thevenin direncini V_ad / I_kd ve test kaynağı yöntemleriyle bulmak', 'Bağımlı kaynağın eşdeğer direnci nasıl değiştirdiğini ölçmek'],
    setup() {
      const L = lab();
      const sp = L.add('dcsupply', { voltage: 12 }, -15, -3, 1);
      const sn = L.add('dcsupply', { voltage: 12 }, -15, 3, 1);
      const g = L.add('ground', {}, -12, 0);
      const G = L.T(g, 0);
      const vs = L.add('dcsupply', { voltage: D1.VS }, -9, 2, 1);
      const r1 = L.add('resistor', { resistance: D1.R1 }, -6, -3);
      const rg = L.add('resistor', { resistance: D1.RG }, -1, -3);
      const u = L.add('lm741', {}, 4, 0);
      const rf = L.add('resistor', { resistance: D1.RF }, 4, -5);
      const r3 = L.add('resistor', { resistance: D1.R3 }, 1, -9);
      const v = L.add('voltmeter', {}, -4, 4, 1);
      const sw = L.add('switch', { closed: false }, -1, 7);
      const am = L.add('ammeter', {}, 3, 7);
      const vt = L.add('dcsupply', { voltage: 1 }, 12, 9, 1);
      const swt = L.add('switch', { closed: false }, 8, 11);
      const amt = L.add('ammeter', {}, 3, 11);
      sp.label = '+12 V';
      sn.label = '−12 V';
      vs.label = 'V_s';
      r1.label = 'R₁';
      rg.label = 'R_g';
      rf.label = 'R_f';
      r3.label = 'R₃';
      v.label = 'V_a';
      sw.label = 'Kısa devre';
      am.label = 'I_kd';
      vt.label = 'V_t';
      swt.label = 'Test';
      amt.label = 'I_t';
      const a = L.T(r1, 1);
      L.wire(L.T(sp, '−'), G, 'black');
      L.wire(L.T(sn, '+'), G, 'black');
      L.wire(L.T(u, 'V+'), L.T(sp, '+'), 'red');
      L.wire(L.T(u, 'V−'), L.T(sn, '−'), 'blue');
      L.wire(L.T(vs, '−'), G, 'black');
      L.wire(L.T(vs, '+'), L.T(r1, 0), 'red');
      L.wire(a, L.T(rg, 0), 'yellow');
      L.wire(L.T(rg, 1), L.T(u, 'IN−'), 'yellow');
      L.wire(L.T(u, 'IN−'), L.T(rf, 0), 'green');
      L.wire(L.T(rf, 1), L.T(u, 'OUT'), 'green');
      L.wire(L.T(u, 'IN+'), G, 'black');
      L.wire(a, L.T(r3, 0), 'orange');
      L.wire(L.T(r3, 1), L.T(u, 'OUT'), 'orange');
      L.wire(L.T(v, '+'), a, 'yellow');
      L.wire(L.T(v, '−'), G, 'black');
      L.wire(a, L.T(sw, 0), 'yellow');
      L.wire(L.T(sw, 1), L.T(am, 0), 'yellow');
      L.wire(L.T(am, 1), G, 'black');
      L.wire(L.T(vt, '+'), L.T(swt, 1), 'red');
      L.wire(L.T(swt, 0), L.T(amt, 1), 'red');
      L.wire(L.T(amt, 0), a, 'yellow');
      L.wire(L.T(vt, '−'), G, 'black');
      L.note('a düğümü: R₁, R_g, R₃ ve ölçü aletlerinin birleştiği nokta\nOp-amp çıkışı = −(R_f/R_g)·v_a  (bağımlı kaynak)', -2, -13);
      return L.c;
    },
    setupText: `**V_s = 3 V** → **R₁ = 2 kΩ** → **a** düğümü. Evirici op-amp (R_g = R_f = 10 kΩ → K = ${fmt(K1, 0)}) a düğümünün gerilimini ölçüp çıkışında **−K·v_a** üretiyor; **R₃ = 5 kΩ** bu çıkışı a’ya geri bağlıyor. Eşdeğeri aranan uçlar: **a–toprak**. “Kısa devre” anahtarı uçları I_kd ampermetresi üzerinden kısa devre eder; “Test” anahtarı 1 V’luk test kaynağını I_t ampermetresi üzerinden a’ya bağlar. İkisi de açık. (İki anahtarı aynı anda kapatma: test kaynağını kısa devre edersin.)`,
    steps: [
      { kind: 'calc', text: 'a–toprak uçlarından görülen Thevenin direnci kaç **Ω**? (G_th = 1/R₁ + 1/R_g + (1 + K)/R₃, K = 1)', unit: 'Ω', answer: RTH1, tol: 0.02, why: `0,5 + 0,1 + 0,4 = 1 mS → ${fmt(RTH1, 0)} Ω. Bağımlı kaynak yok sayılsaydı ${fmt(RWRONG1, 0)} Ω çıkardı.` },
      { kind: 'measure', text: 'Açık devre gerilimi V_ad = V_a kaç volt?', unit: 'V', answer: (x) => vm(x, 'V_a'), tol: 0.02, abs: 0.01, why: `v_a = (V_s/R₁)·R_th = 1,5 mA × 1 kΩ = ${fmt(VOC1, 2)} V. Op-amp çıkışı −1,5 V’tur.` },
      { text: '**Kısa devre** anahtarını kapat: a–toprak uçları ampermetre üzerinden kısa devre olsun.', hint: 'Anahtara iki kez tıkla. I_kd ampermetresi 1,5 mA göstermeli.', check: (x) => closed(x, 'Kısa devre') && !closed(x, 'Test') && Math.abs(amp(x, 'I_kd') - ISC1) <= 0.05 * ISC1, why: 'v_a = 0 olunca kontrol gerilimi sıfırlanır: bağımlı kaynak 0 V üretir, R_g ve R₃’ten akım geçmez. Kısa devre akımını yalnız V_s ve R₁ belirler.' },
      { kind: 'measure', text: 'Kısa devre akımı I_kd kaç **mA**?', unit: 'mA', answer: (x) => amp(x, 'I_kd') * 1000, tol: 0.02, abs: 0.01, why: `V_s/R₁ = 3/2000 = ${fmt(ISC1 * 1000, 1)} mA → R_th = V_ad/I_kd = 1,5 V / 1,5 mA = 1 kΩ: hesapla aynı.` },
      { text: '**Test kaynağı yöntemi:** Kısa devre anahtarını aç, bağımsız kaynağı sıfırla (**V_s = 0 V**), sonra **Test** anahtarını kapat.', hint: 'Önce Kısa devre’yi aç. V_s’yi seç → Gerilim = 0. Test anahtarını kapat. Op-amp beslemelerine dokunma: bağımlı kaynak çalışmaya devam etmeli.', check: (x) => testMode(x) && amp(x, 'I_t') > 1e-4, why: 'V_s = 0 V kısa devre demektir: R₁’in sol ucu toprağa bağlanır. Bağımlı kaynak ise hâlâ −K·v_a üretir; yöntemin bütün inceliği budur.' },
      { kind: 'measure', text: 'V_t = 1 V için test akımı I_t kaç **mA**? (Ampermetre ters bağlı olduğu için eksi gösterebilir; büyüklüğünü yaz.)', unit: 'mA', answer: (x) => amp(x, 'I_t') * 1000, tol: 0.02, abs: 0.01, why: 'I_t = V_t·G_th = 1 V × 1 mS = 1 mA → R_th = V_t/I_t = 1 kΩ. Üç yol (hesap, V_ad/I_kd, test kaynağı) aynı sonucu verdi.' },
      { text: 'Test düzeninde kal. Yalnız **R_f**’yi değiştirerek Thevenin direncini **500 Ω**’a indir (I_t = 2 mA ± %5).', hint: `G_th = 2 mS olmalı: (1 + K)/5k = 1,4 mS → K = 6 → R_f = ${fmt(RF500 / 1000, 0)} kΩ.`, check: (x) => testMode(x) && res(x, 'R₁') === D1.R1 && res(x, 'R_g') === D1.RG && res(x, 'R₃') === D1.R3 && Math.abs(amp(x, 'I_t') - 0.002) <= 1e-4, why: 'Hiçbir direnç 500 Ω’a yakın değil; eşdeğer direnci kazanç belirledi. Geri beslemeli yükselteçlerin giriş/çıkış dirençleri bu yolla istenen değere çekilir.' },
    ],
    quiz: [
      { q: 'Thevenin direnci bulunurken hangi kaynaklar sıfırlanır?', options: ['Tüm kaynaklar', 'Yalnız bağımsız kaynaklar', 'Yalnız bağımlı kaynaklar', 'Hiçbiri'], answer: 1, explain: 'Bağımlı kaynak kontrol büyüklüğüne bağlıdır; devrenin parçası olarak yerinde kalır.' },
      { q: 'Bir devrenin uçlarında V_ad = 6 V, I_kd = 4 mA ölçülüyor. R_th?', options: ['24 Ω', '667 Ω', '1,5 kΩ', '2,4 kΩ'], answer: 2, explain: 'R_th = V_ad / I_kd = 6 / 0,004 = 1500 Ω.' },
      { q: 'İçinde yalnız dirençler ve bağımlı kaynaklar olan (bağımsız kaynaksız) bir devrenin Thevenin eşdeğeri?', options: ['V_th ≠ 0, R_th = 0', 'Yalnız R_th (V_th = 0); test kaynağıyla bulunur', 'Eşdeğeri yoktur', 'Yalnız V_th'], answer: 1, explain: 'Uyaracak bağımsız kaynak olmadığından V_th = 0; R_th = V_t/I_t.' },
      { q: 'Kazancı −K olan yükseltecin girişi ile çıkışı arasına R bağlanmış. Girişten bu direnç nasıl görünür?', options: ['R·(1 + K)', 'R / (1 + K)', 'R', 'K·R'], answer: 1, explain: 'Uçlarındaki gerilim (1 + K)·v: akım (1 + K) katına çıkar (Miller etkisi).' },
    ],
    summary: ['Bağımlı kaynak: değeri devredeki bir v ya da i ile orantılı (GKGK, AKAK, GKAK, AKGK).', 'Analizde kontrol bağıntısı ek denklemdir; yalnız bağımsız kaynaklar sıfırlanır.', 'R_th = V_ad / I_kd ya da test kaynağı ile V_t / I_t.', 'Bağımlı kaynak eşdeğer direnci değiştirir: burada R₃ → R₃/(1 + K).'],
  },

  // ------------------------------------------------------------------ 29.2
  {
    id: 'l29-ikikapili',
    level: 29,
    title: '29.2 İki kapılı devre parametreleri: z, h, ABCD ve kaskad',
    tagline: 'Kutunun içini açmadan dört sayıyla tanı',
    duration: '40 dk',
    parts: ['Ayarlı kaynak (12 V)', 'İki T ağı (6 direnç)', '2 ampermetre', '2 voltmetre', '2 anahtar'],
    goals: ['Açık devre deneyiyle z parametrelerini ölçmek', 'Kısa devre deneyiyle h₁₁, h₂₁ ve B parametrelerini bulmak', 'T ağının parametrelerini eleman değerlerinden yazmak', 'Kaskad bağlantıda ABCD matrislerinin çarpıldığını doğrulamak'],
    setup() {
      const L = lab();
      const s = L.add('dcsupply', { voltage: T2.V1 }, -15, 1, 1);
      const a1 = L.add('ammeter', {}, -12, -4);
      const ra = L.add('resistor', { resistance: T2.RA }, -8, -4);
      const rc = L.add('resistor', { resistance: T2.RC }, -5, 0, 1);
      const rb = L.add('resistor', { resistance: T2.RB }, -2, -4);
      const v2 = L.add('voltmeter', {}, 1, 1, 1);
      const sk = L.add('switch', { closed: false }, 1, -8);
      const a2 = L.add('ammeter', {}, 5, -8);
      const sc = L.add('switch', { closed: false }, 4, -4);
      const ra2 = L.add('resistor', { resistance: T2.RA }, 8, -4);
      const rc2 = L.add('resistor', { resistance: T2.RC }, 11, 0, 1);
      const rb2 = L.add('resistor', { resistance: T2.RB }, 14, -4);
      const v3 = L.add('voltmeter', {}, 17, 1, 1);
      const g = L.add('ground', {}, -5, 6);
      const G = L.T(g, 0);
      s.label = 'V₁';
      a1.label = 'I₁';
      ra.label = 'R_a';
      rb.label = 'R_b';
      rc.label = 'R_c';
      v2.label = 'V₂';
      sk.label = 'Kısa devre';
      a2.label = 'I₂';
      sc.label = 'Kaskad';
      ra2.label = 'R_a2';
      rb2.label = 'R_b2';
      rc2.label = 'R_c2';
      v3.label = 'V₃';
      L.wire(L.T(s, '+'), L.T(a1, 0), 'red');
      L.wire(L.T(a1, 1), L.T(ra, 0), 'red');
      L.wire(L.T(ra, 1), L.T(rc, 0), 'orange');
      L.wire(L.T(ra, 1), L.T(rb, 0), 'orange');
      L.wire(L.T(rc, 1), G, 'black');
      L.wire(L.T(s, '−'), G, 'black');
      const p2 = L.T(rb, 1);
      L.wire(L.T(v2, '+'), p2, 'yellow');
      L.wire(L.T(v2, '−'), G, 'black');
      L.wire(p2, L.T(sk, 0), 'yellow');
      L.wire(L.T(sk, 1), L.T(a2, 0), 'yellow');
      L.wire(L.T(a2, 1), G, 'black');
      L.wire(p2, L.T(sc, 0), 'green');
      L.wire(L.T(sc, 1), L.T(ra2, 0), 'green');
      L.wire(L.T(ra2, 1), L.T(rc2, 0), 'orange');
      L.wire(L.T(ra2, 1), L.T(rb2, 0), 'orange');
      L.wire(L.T(rc2, 1), G, 'black');
      L.wire(L.T(v3, '+'), L.T(rb2, 1), 'blue');
      L.wire(L.T(v3, '−'), G, 'black');
      L.note('1. kat: R_a–R_c–R_b (T ağı) · Kapı 2: V₂ voltmetresinin uçları\n2. kat (özdeş) “Kaskad” anahtarıyla eklenir', 0, 9);
      return L.c;
    },
    setupText: '**V₁ = 12 V** kaynak, I₁ ampermetresi üzerinden bir **T ağını** (R_a = 1 kΩ, R_b = 2 kΩ, R_c = 3 kΩ) besliyor. Kapı 2 şu an **açık**: V₂ voltmetresi açık devre gerilimini gösteriyor. “Kısa devre” anahtarı kapı 2’yi I₂ ampermetresi üzerinden kısa devre eder; “Kaskad” anahtarı özdeş ikinci T ağını ekler (çıkışı V₃).',
    steps: [
      { kind: 'measure', text: 'Kapı 2 açıkken giriş akımı I₁ kaç **mA**?', unit: 'mA', answer: (x) => amp(x, 'I₁') * 1000, tol: 0.02, abs: 0.01, why: `z₁₁ = V₁/I₁ = 12 V / ${fmt(I1OPEN * 1000, 0)} mA = ${fmt(Z11 / 1000, 0)} kΩ = R_a + R_c. R_b’den akım geçmediği için sonuca girmez.` },
      { kind: 'calc', text: 'V₂ voltmetresini oku ve z₂₁ = V₂ / I₁ değerini **kΩ** olarak hesapla.', unit: 'kΩ', answer: Z21 / 1000, tol: 0.02, why: `V₂ = 9 V → 9 / 3 mA = ${fmt(Z21 / 1000, 0)} kΩ = R_c: iki kapının ortak kolu. Aynı ölçümden A = V₁/V₂ = 12/9 = ${fmt(AP, 3)}.` },
      { text: '**Kısa devre deneyi:** “Kısa devre” anahtarını kapat (V₂ = 0).', hint: 'Anahtara iki kez tıkla; V₂ voltmetresi 0 V, I₂ ampermetresi ≈ 3,27 mA göstermeli.', check: (x) => closed(x, 'Kısa devre') && !closed(x, 'Kaskad') && Math.abs(amp(x, 'I₂') - I2SC) <= 0.05 * I2SC, why: `Girişten görülen direnç artık h₁₁ = R_a + R_b ‖ R_c = ${fmt(H11 / 1000, 1)} kΩ: I₁ ${fmt((T2.V1 / H11) * 1000, 2)} mA’ya çıktı.` },
      { kind: 'measure', text: 'Kısa devre edilen kapıdan geçen akımın büyüklüğü |I₂| kaç **mA**?', unit: 'mA', answer: (x) => amp(x, 'I₂') * 1000, tol: 0.02, abs: 0.01, why: `Akım bölücü: I₁ · R_c/(R_b + R_c) = ${fmt((T2.V1 / H11) * 1000, 2)} × 0,6 ≈ ${fmt(I2SC * 1000, 2)} mA. B = V₁/|I₂| = 12 V / ${fmt(I2SC * 1000, 2)} mA ≈ ${fmt(BP, 0)} Ω.` },
      { kind: 'calc', text: 'İleri akım kazancı h₂₁ = I₂ / I₁ kaç? (**İşaretiyle**: I₂ devreye giren yönde tanımlı.)', unit: '', answer: H21, tol: 0.03, why: `Akım kapı 2’den dışarı çıkıyor: I₂ negatif. h₂₁ = −R_c/(R_b + R_c) = ${fmt(H21, 1)}. Pasif devrede |h₂₁| ≤ 1; transistörde aynı parametre β’dır (≈ 100–300).` },
      { text: '**Kaskad:** “Kısa devre” anahtarını aç, “Kaskad” anahtarını kapat. İkinci katın açık devre çıkışı V₃ voltmetresinde.', hint: 'Önce Kısa devre’yi aç, sonra Kaskad’ı kapat. V₃ ≈ 4 V olmalı.', check: (x) => closed(x, 'Kaskad') && !closed(x, 'Kısa devre') && Math.abs(vm(x, 'V₃') - T2.V1 / ATOT) <= 0.1, why: `V₂ artık 9 V değil ≈ 5,33 V: ikinci kat (giriş direnci 4 kΩ) birinciyi yükledi. Bu yüzden toplam oran A·A değildir.` },
      { kind: 'calc', text: 'İki özdeş katın toplam A parametresi (A_top = A·A + B·C = V₁/V₃) kaç?', unit: '', answer: ATOT, tol: 0.02, why: `(${fmt(AP, 3)})² + ${fmt(BP, 0)} × ${fmt(CP * 1000, 3)} mS = ${fmt(AP * AP, 3)} + ${fmt(BP * CP, 3)} = ${fmt(ATOT, 0)} → V₃ = 12/3 = 4 V: voltmetreyle aynı.` },
    ],
    quiz: [
      { q: 'z₁₁ nasıl ölçülür?', options: ['Çıkış kısa devre iken V₁/I₁', 'Çıkış açık iken V₁/I₁', 'Giriş açık iken V₂/I₂', 'Çıkış açık iken V₂/V₁'], answer: 1, explain: 'z parametreleri karşı kapı açıkken (I₂ = 0) ölçülür.' },
      { q: 'R_a = 10 Ω, R_b = 20 Ω, R_c = 30 Ω olan T ağında z₂₂?', options: ['30 Ω', '40 Ω', '50 Ω', '60 Ω'], answer: 2, explain: 'z₂₂ = R_b + R_c = 50 Ω.' },
      { q: 'Kaskad bağlı iki kapılılarda hangi parametre matrisleri doğrudan çarpılır?', options: ['z', 'y', 'h', 'ABCD'], answer: 3, explain: 'Bir katın çıkışı (V₂, −I₂) ötekinin girişidir: iletim (ABCD) matrisleri çarpılır.' },
      { q: 'Karşılıklı (resiprok) bir iki kapılı için hangisi doğrudur?', options: ['z₁₁ = z₂₂', 'z₁₂ = z₂₁ ve AD − BC = 1', 'h₂₁ = 1', 'B = C'], answer: 1, explain: 'z₁₁ = z₂₂ ise devre ayrıca simetriktir; karşılıklılık z₁₂ = z₂₁ demektir.' },
    ],
    summary: ['İki kapılı devre dört parametreyle tanımlanır; akımlar devreye giren yönde pozitiftir.', 'z: açık devre deneyi; y: kısa devre deneyi; h: karma; ABCD: iletim.', 'T ağı: z₁₁ = R_a + R_c, z₂₂ = R_b + R_c, z₁₂ = z₂₁ = R_c.', 'Kaskadda ABCD matrisleri çarpılır: A_top = A₁A₂ + B₁C₂ (yükleme dahil).'],
  },

  // ------------------------------------------------------------------ 29.3
  {
    id: 'l29-ucfaz',
    level: 29,
    title: '29.3 Üç fazlı sistemler: yıldız bağlantı, √3 ve nötr akımı',
    tagline: '120° aralıklı üç sinüs',
    duration: '45 dk',
    parts: ['Sinyal jeneratörü (50 Hz sinüs)', '2 × LM358 (izleyici + iki faz kaydırıcı)', '±9 V çift besleme', 'Yıldız bağlı yük (3 × 1 kΩ)', 'Nötr şöntü (1 Ω) ve anahtarı', '3 multimetre (AC)', 'Osiloskop'],
    goals: ['Dengeli üç fazlı gerilimleri fazörle yazmak', 'Yıldız bağlantıda hat gerilimi = √3 × faz gerilimi ilişkisini ölçmek', 'Dengeli yükte nötr akımının sıfır olduğunu, dengesiz yükte fazör toplamı kadar aktığını göstermek', 'Nötrü kopuk dengesiz yükte yıldız noktası kaymasını hesaplamak'],
    setup() {
      const L = lab();
      const sp = L.add('dcsupply', { voltage: 9 }, -18, -3, 1);
      const sn = L.add('dcsupply', { voltage: 9 }, -18, 3, 1);
      const g = L.add('ground', {}, -15, 0);
      const G = L.T(g, 0);
      const fg = L.add('funcgen', { waveform: 'sine', freq: P3.F, amplitude: P3.VM }, -12, 2, 1);
      const u1 = L.add('lm358', {}, -6, -2);
      const u2 = L.add('lm358', {}, -6, 8);
      sp.label = '+9 V';
      sn.label = '−9 V';
      u1.label = 'U1';
      u2.label = 'U2';
      L.wire(L.T(sp, '−'), G, 'black');
      L.wire(L.T(sn, '+'), G, 'black');
      L.wire(L.T(fg, 'GND'), G, 'black');
      for (const u of [u1, u2]) {
        L.wire(L.T(u, 'VCC'), L.T(sp, '+'), 'red');
        L.wire(L.T(u, 'GND'), L.T(sn, '−'), 'blue');
      }
      // A fazı: gerilim izleyici
      L.wire(L.T(fg, 'Çıkış'), L.T(u1, 'IN1+'), 'red');
      L.wire(L.T(u1, 'IN1−'), L.T(u1, 'OUT1'), 'red');
      const A = L.T(u1, 'OUT1');
      const B = L.T(u1, 'OUT2');
      const C = L.T(u2, 'OUT1');
      // tüm geçiren kat: giriş → çıkış arasında −120°
      const allpass = (inT, u, k, z, name) => {
        const r1 = L.add('resistor', { resistance: 10000 }, -1, z);
        const r2 = L.add('resistor', { resistance: 10000 }, 3, z);
        const rp = L.add('resistor', { resistance: RPH3 }, -1, z + 3);
        const c = L.add('capacitor', { capacitance: P3.C * 1e6, kind: 'film' }, 3, z + 3);
        rp.label = `R_φ${name}`;
        c.label = `C_φ${name}`;
        L.wire(inT, L.T(r1, 0), 'yellow');
        L.wire(L.T(r1, 1), L.T(u, `IN${k}−`), 'yellow');
        L.wire(L.T(u, `IN${k}−`), L.T(r2, 0), 'green');
        L.wire(L.T(r2, 1), L.T(u, `OUT${k}`), 'green');
        L.wire(inT, L.T(rp, 0), 'yellow');
        L.wire(L.T(rp, 1), L.T(u, `IN${k}+`), 'orange');
        L.wire(L.T(u, `IN${k}+`), L.T(c, 0), 'orange');
        L.wire(L.T(c, 1), G, 'black');
      };
      allpass(A, u1, 2, -9, 'B');
      allpass(B, u2, 1, 12, 'C');
      const ra = L.add('resistor', { resistance: P3.RL }, 9, -4);
      const rb = L.add('resistor', { resistance: P3.RL }, 9, 0);
      const rc = L.add('resistor', { resistance: P3.RL }, 9, 4);
      const rn = L.add('resistor', { resistance: 1 }, 14, 6);
      const swn = L.add('switch', { closed: true }, 14, 9);
      const mab = L.add('multimeter', { mode: 'vac' }, 9, -9);
      const man = L.add('multimeter', { mode: 'vac' }, 14, -6);
      const mn = L.add('multimeter', { mode: 'vac' }, 19, 6);
      const sc = L.add('scope', { timeDiv: 0.005, vDiv1: 2, vDiv2: 2 }, 18, -1);
      ra.label = 'R_A';
      rb.label = 'R_B';
      rc.label = 'R_C';
      rn.label = 'R_N (1 Ω)';
      swn.label = 'Nötr';
      mab.label = 'V_AB';
      man.label = 'V_AN′';
      mn.label = 'I_N (V/1 Ω)';
      L.wire(A, L.T(ra, 0), 'red');
      L.wire(B, L.T(rb, 0), 'yellow');
      L.wire(C, L.T(rc, 0), 'blue');
      const N = L.T(ra, 1);
      L.wire(N, L.T(rb, 1), 'white');
      L.wire(L.T(rb, 1), L.T(rc, 1), 'white');
      L.wire(N, L.T(rn, 0), 'white');
      L.wire(L.T(rn, 1), L.T(swn, 0), 'white');
      L.wire(L.T(swn, 1), G, 'black');
      L.wire(L.T(mab, 0), A, 'red');
      L.wire(L.T(mab, 1), B, 'yellow');
      L.wire(L.T(man, 0), A, 'red');
      L.wire(L.T(man, 1), N, 'white');
      L.wire(L.T(mn, 0), L.T(rn, 0), 'white');
      L.wire(L.T(mn, 1), L.T(rn, 1), 'white');
      L.wire(L.T(sc, 'CH1'), A, 'red');
      L.wire(L.T(sc, 'CH2'), B, 'yellow');
      L.wire(L.T(sc, 'GND'), G, 'black');
      L.note('Üç faz kaynağı: A = izleyici (0°) · B = A’dan −120° · C = B’den −120° (= +120°)\nYük: yıldız bağlı R_A, R_B, R_C · yıldız noktası N′, nötr hattı R_N + anahtar', 2, -14);
      return L.c;
    },
    setupText: `50 Hz, 5 V tepe sinüsten üç faz üretiliyor: **A** (izleyici çıkışı), **B** (A’dan 120° geride), **C** (B’den 120° geride). Yük **yıldız** bağlı üç adet **1 kΩ**; yıldız noktası N′, **1 Ω**’luk nötr şöntü ve kapalı “Nötr” anahtarı üzerinden kaynağın nötrüne (toprak) bağlı. Multimetreler V_AB (hat), V_AN′ (faz) ve nötr şöntündeki gerilimi (1 mV = 1 mA) gösteriyor; osiloskopta CH1 = A, CH2 = B.`,
    steps: [
      { kind: 'calc', text: 'Faz gerilimi V_f = 5/√2 V (RMS). Hat gerilimi V_AB kaç volt (RMS)?', unit: 'V', answer: VL3, tol: 0.02, why: `√3 × ${fmt(VF3, 3)} = ${fmt(VL3, 2)} V. Şebekede aynı oran: 230 V → 400 V.` },
      { kind: 'measure', text: 'V_AB multimetresi kaç volt gösteriyor?', unit: 'V', answer: (x) => mm(x, 'V_AB'), tol: 0.02, abs: 0.03, why: `≈ ${fmt(VL3, 2)} V: 2·V_f (7,07 V) değil √3·V_f. V_AN′ multimetresi ise ${fmt(VF3, 2)} V gösterir; oranları 1,73.` },
      { kind: 'measure', text: 'Osiloskopta B fazı A fazından kaç **derece geride**?', unit: '°', answer: (x) => -(phaseDeg(x, first(x, 'scope'), P3.F) ?? 0), tol: 0.03, abs: 3, why: 'Δt ≈ 6,67 ms; 360° × 6,67/20 = 120°. Tüm geçiren kat genliği değiştirmeden yalnız fazı kaydırdı.' },
      { kind: 'measure', text: 'Dengeli yükte nötr akımı kaç **mA**? (I_N multimetresi: 1 mV = 1 mA)', unit: 'mA', answer: inMa, tol: 0.1, abs: 0.2, why: `Her faz ${fmt(VF3, 2)} mA taşıyor ama fazör toplamları sıfır: nötrde yalnız faz kaydırıcıların küçük hatasından kalan ≈ 0,05 mA var. Dengeli sistemde nötr iletkeni kaldırılabilir (üç telli iletim).` },
      { text: 'Yükü **dengesiz** yap: yalnız **R_A**’yı **500 Ω**’a düşür (nötr bağlı kalsın).', hint: 'R_A’yı seç → Direnç = 500 Ω. I_N multimetresi ≈ 3,5 mV göstermeli.', check: (x) => res(x, 'R_A') === 500 && res(x, 'R_B') === P3.RL && res(x, 'R_C') === P3.RL && closed(x, 'Nötr') && Math.abs(inMa(x) - IN3) <= 0.3, why: 'Nötr bağlıyken her faz hâlâ kendi V_f’sini görür: V_AN′ değişmedi, yalnız I_A iki katına çıktı. Dengesizliğin farkı nötrden döner.' },
      { kind: 'calc', text: 'Bu durumda nötr akımı |I_A + I_B + I_C| kaç **mA**? (I_A = V_f/500, I_B = I_C = V_f/1000 büyüklüğünde)', unit: 'mA', answer: IN3, tol: 0.03, why: `I_B + I_C = −(V_f/1000)∠0° (dengeli üçlünün iki üyesi, üçüncüsünün eksilisidir). I_N = ${fmt(VF3 * 2, 2)} − ${fmt(VF3, 2)} = ${fmt(IN3, 2)} mA; multimetre de bunu gösteriyor.` },
      { text: '**Nötr kopması:** yük dengesizken “Nötr” anahtarını **aç** ve V_AN′ multimetresini izle.', hint: 'Anahtara iki kez tıkla. V_AN′ 3,54 V’tan ≈ 2,65 V’a düşmeli.', check: (x) => !closed(x, 'Nötr') && res(x, 'R_A') === 500 && Math.abs(mm(x, 'V_AN′') - 0.75 * VF3) <= 0.15, why: `Millman: V_N′N = V_f·(2 − 1)/(2 + 1 + 1) = V_f/4 ≈ ${fmt(VF3 / 4, 2)} V. Ağır yüklü A fazı 0,75·V_f = ${fmt(0.75 * VF3, 2)} V’a düştü; B ve C fazları ≈ ${fmt(VF3 * Math.sqrt(1.3125), 2)} V’a yükseldi. Gerçek tesisatta bu, hafif yüklü fazdaki cihazları yakar.` },
    ],
    quiz: [
      { q: 'Yıldız bağlı dengeli sistemde hat gerilimi 380 V. Faz gerilimi?', options: ['127 V', '190 V', '≈ 219 V', '380 V'], answer: 2, explain: '380 / √3 ≈ 219 V.' },
      { q: 'Dengeli üç fazlı yıldız yükte nötr akımı neden sıfırdır?', options: ['Nötr iletkeni ince olduğu için', 'Eşit genlikli, 120° aralıklı üç fazörün toplamı sıfır olduğu için', 'Yük akım çekmediği için', 'Güç faktörü 1 olduğu için'], answer: 1, explain: 'I_A + I_B + I_C = 0; güç faktöründen bağımsızdır.' },
      { q: 'Kol empedansı 30 Ω olan dengeli üçgen yükün yıldız eşdeğerinde kol empedansı?', options: ['10 Ω', '17,3 Ω', '30 Ω', '90 Ω'], answer: 0, explain: 'Z_Y = Z_Δ / 3.' },
      { q: 'V_h = 400 V, I_h = 10 A, cos φ = 0,8 olan dengeli yükün aktif gücü?', options: ['3,2 kW', '≈ 5,54 kW', '6,93 kW', '9,6 kW'], answer: 1, explain: '√3 · 400 · 10 · 0,8 ≈ 5543 W.' },
    ],
    summary: ['Dengeli üç faz: eşit genlik, 120° aralık; fazör toplamı sıfır.', 'Yıldız: V_h = √3·V_f, I_h = I_f. Üçgen: V_h = V_f, I_h = √3·I_f. Z_Δ = 3·Z_Y.', 'Dengeli yükte I_N = 0; dengesiz yükte I_N = I_A + I_B + I_C.', 'Nötr yoksa yıldız noktası kayar (Millman): faz gerilimleri dengesizleşir.'],
  },

  // ------------------------------------------------------------------ 29.4
  {
    id: 'l29-baglasim',
    level: 29,
    title: '29.4 Bağlaşımlı bobinler: karşılıklı endüktans ve nokta kuralı',
    tagline: 'L₁ + L₂ ± 2M',
    duration: '40 dk',
    parts: ['AC kaynak (12 V, 50 Hz)', 'Transformatör (2:1) — bağlaşımlı iki bobin', 'Şönt direnç (10 Ω)', '2 SPDT anahtar', '2 multimetre (AC)'],
    goals: ['Bağlaşımlı iki bobinin fazör denklemlerini M ile yazmak', 'Nokta kuralıyla karşılıklı gerilimin işaretini belirlemek', 'Açık devre deneyiyle M’yi ölçmek', 'Seri yardımlaşan ve karşıt bağlantıdan M ve k’yi bulmak'],
    setup() {
      const L = lab();
      const s = L.add('acsource', { vrms: C4.V, freq: 50 }, -12, 0, 1);
      const r = L.add('resistor', { resistance: C4.RS, ratedPower: 5, kind: 'wire' }, -7, -4);
      const t = L.add('transformer', { ratio: C4.N }, 0, 0);
      const sa = L.add('spdt', { toB: false }, 0, 6);
      const sb = L.add('spdt', { toB: true }, 7, 6);
      const mi = L.add('multimeter', { mode: 'vac' }, -7, -9);
      const m2 = L.add('multimeter', { mode: 'vac' }, 8, -2);
      r.label = 'R_ş';
      t.label = 'T';
      sa.label = 'S_a';
      sb.label = 'S_b';
      mi.label = 'I (V/10 Ω)';
      m2.label = 'V₂';
      L.wire(L.T(s, 'L'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(t, 'Primer 1'), 'red');
      L.wire(L.T(t, 'Primer 2'), L.T(sa, 'COM'), 'orange');
      L.wire(L.T(sa, 'A'), L.T(t, 'Sekonder 1'), 'yellow');
      L.wire(L.T(sa, 'B'), L.T(t, 'Sekonder 2'), 'green');
      L.wire(L.T(s, 'N'), L.T(sb, 'COM'), 'black');
      L.wire(L.T(sb, 'A'), L.T(t, 'Sekonder 2'), 'green');
      L.wire(L.T(sb, 'B'), L.T(t, 'Sekonder 1'), 'yellow');
      L.wire(L.T(mi, 0), L.T(r, 0), 'blue');
      L.wire(L.T(mi, 1), L.T(r, 1), 'blue');
      L.wire(L.T(m2, 0), L.T(t, 'Sekonder 1'), 'yellow');
      L.wire(L.T(m2, 1), L.T(t, 'Sekonder 2'), 'green');
      L.note('S_a: Primer 2 → A = Sekonder 1 / B = Sekonder 2\nS_b: kaynak N → A = Sekonder 2 / B = Sekonder 1\n(A, B) sekonder açık · (A, A) yardımlaşan · (B, B) karşıt', 2, 11);
      return L.c;
    },
    setupText: '12 V, 50 Hz kaynak → **10 Ω** şönt → trafonun primeri (noktalı uç: Primer 1). Trafo **2:1** (n = 0,5). İki SPDT anahtar sekonderin devreye nasıl gireceğini seçer: **S_a = A, S_b = B** (şimdiki durum) → primer doğrudan kaynağa döner, **sekonder açık**; **(A, A)** → sekonder primere seri, akım iki sargıya da noktalı uçtan girer (**yardımlaşan**); **(B, B)** → sekonder ters çevrilmiş seri (**karşıt**). Multimetreler şönt gerilimini (I = V/10 Ω) ve sekonder gerilimi V₂’yi gösteriyor.',
    steps: [
      { kind: 'measure', text: 'Sekonder açıkken primer akımı kaç **mA**? (I = şönt gerilimi / 10 Ω)', unit: 'mA', answer: iMa4, tol: 0.03, abs: 0.3, why: `I₁ ≈ V/(ωL₁) = 12 / (314,2 × 2) ≈ ${fmt(I1_4 * 1000, 1)} mA → L₁ = V/(ω·I₁) ≈ 2 H. (10,7 Ω’luk toplam direnç 628 Ω’luk reaktansın yanında ihmal edilir.)` },
      { kind: 'measure', text: 'Açık sekonderde V₂ kaç volt (RMS)?', unit: 'V', answer: (x) => mm(x, 'V₂'), tol: 0.03, abs: 0.05, why: 'Sekonderden akım geçmiyor; bu gerilim yalnız primer akımının endüklediği jωM·I₁’dir.' },
      { kind: 'calc', text: 'Bu iki ölçümden karşılıklı endüktans M = V₂ / (ω·I₁) kaç **H**? (ω = 314,2 rad/s)', unit: 'H', answer: M4, tol: 0.04, why: `≈ 6,0 V / (314,2 × 0,0191 A) ≈ ${fmt(M4, 0)} H. Model değeri M = n·L₁ = 0,5 × 2 = 1 H.` },
      { kind: 'calc', text: 'L₁ = 2 H, L₂ = 0,5 H, M = 1 H. **Yardımlaşan** seri bağlantının eşdeğer endüktansı kaç **H**?', unit: 'H', answer: LAID, tol: 0.02, why: `2 + 0,5 + 2·1 = ${fmt(LAID, 1)} H → beklenen akım 12/(314,2 × 4,5) ≈ ${fmt((C4.V / (W50 * LAID)) * 1000, 2)} mA.` },
      { text: 'Sargıları **yardımlaşan** seri bağla: **S_b**’yi A konumuna çevir (S_a = A, S_b = A).', hint: 'S_b’ye iki kez tıkla. Akım ≈ 8,5 mA’ya düşmeli.', check: (x) => pos(x, 'S_a') === 'A' && pos(x, 'S_b') === 'A' && Math.abs(iMa4(x) - (C4.V / (W50 * LAID)) * 1000) <= 0.6, why: `Akım Primer 1’den (noktalı) girip Primer 2’den çıkıyor, sonra Sekonder 1’den (noktalı) giriyor: akılar toplanır. L = V/(ω·I) ≈ ${fmt(LAID, 1)} H: L₁ + L₂ = 2,5 H’den çok büyük.` },
      { text: 'Şimdi **karşıt** bağla: iki anahtarı da B konumuna getir (S_a = B, S_b = B).', hint: 'S_a ve S_b’ye birer kez daha iki kez tıkla. Akım belirgin biçimde artmalı.', check: (x) => pos(x, 'S_a') === 'B' && pos(x, 'S_b') === 'B' && iMa4(x) > 60, why: 'Akım sekondere bu kez noktasız uçtan (Sekonder 2) giriyor: sekonderin akısı primerinkine karşı. Eşdeğer endüktans küçüldü, akım arttı.' },
      { kind: 'measure', text: 'Karşıt bağlantıda akım kaç **mA**?', unit: 'mA', answer: iMa4, tol: 0.03, abs: 1, why: `L_karşıt = V/(ω·I) ≈ 12/(314,2 × 0,076) ≈ ${fmt(LOPP, 1)} H = 2 + 0,5 − 2·1. M = (L_yard − L_karşıt)/4 = (4,5 − 0,5)/4 = 1 H: açık devre deneyiyle aynı. k = M/√(L₁L₂) = 1/√1 = 1.` },
    ],
    quiz: [
      { q: 'L₁ = 8 mH, L₂ = 2 mH, k = 0,5. Karşılıklı endüktans M?', options: ['1 mH', '2 mH', '4 mH', '5 mH'], answer: 1, explain: 'M = k·√(L₁L₂) = 0,5 · √16 = 2 mH.' },
      { q: 'Seri yardımlaşan bağlantıda 14 mH, karşıt bağlantıda 6 mH ölçülüyor. M?', options: ['2 mH', '4 mH', '8 mH', '10 mH'], answer: 0, explain: 'M = (14 − 6)/4 = 2 mH.' },
      { q: 'Akım birinci sargıya noktalı ucundan giriyor, ikinci sargıdan noktalı ucundan çıkıyor. M’li terimlerin işareti?', options: ['Artı', 'Eksi', 'Sıfır', 'Frekansa bağlı'], answer: 1, explain: 'Biri girip öteki çıkıyorsa akılar zıttır: −jωM·I.' },
      { q: 'Sekonderi açık bağlaşımlı bobinde primerden 2 A (RMS), 50 Hz akım geçiyor; M = 0,1 H. Sekonder gerilimi?', options: ['0,2 V', '10 V', '≈ 31,4 V', '≈ 62,8 V'], answer: 3, explain: 'V₂ = ωM·I₁ = 314,2 × 0,1 × 2 ≈ 62,8 V.' },
    ],
    summary: ['V₁ = jωL₁I₁ ± jωMI₂, V₂ = ±jωMI₁ + jωL₂I₂; M = k√(L₁L₂).', 'Nokta kuralı: akımların ikisi de noktalı uçtan giriyorsa M’li terimler artı.', 'Açık devre: M = V₂/(ωI₁). Seri: L = L₁ + L₂ ± 2M, M = (L_yard − L_karşıt)/4.', 'İdeal trafo k = 1, L → ∞ sınır durumudur.'],
  },

  // ------------------------------------------------------------------ 29.5
  {
    id: 'l29-suzgec',
    level: 29,
    title: '29.5 Pasif süzgeç tasarımı: bant durduran, bant genişliği ve ölçekleme',
    tagline: '50 Hz uğultusunu söndür, sonra süzgeci taşı',
    duration: '45 dk',
    parts: ['Sinyal jeneratörü (sinüs)', 'Direnç (200 Ω)', 'Bobin (1 H, 10 Ω)', 'Kondansatör (10 µF)', '2 multimetre (AC)'],
    goals: ['İkinci derece bant geçiren ve bant durduran transfer fonksiyonlarını standart biçimde yazmak', 'Merkez frekans, Q ve bant genişliğinden eleman değerlerini seçmek', 'Kesim frekanslarını hesaplayıp ölçümle doğrulamak', 'Empedans ve frekans ölçeklemeyle hazır bir tasarımı yeni koşullara taşımak'],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'sine', freq: 20, amplitude: 5 }, -11, 1, 1);
      const r = L.add('resistor', { resistance: F5.R }, -5, -4);
      const ind = L.add('inductor', { inductance: F5.L * 1000, resistance: F5.RL }, 1, -1, 1);
      const c = L.add('capacitor', { capacitance: F5.C * 1e6, kind: 'film' }, 1, 4, 1);
      const mi = L.add('multimeter', { mode: 'vac' }, -8, -9);
      const mo = L.add('multimeter', { mode: 'vac' }, 7, 1);
      r.label = 'R';
      ind.label = 'L';
      c.label = 'C';
      mi.label = 'V_giriş';
      mo.label = 'V_çıkış';
      L.wire(L.T(g, 'Çıkış'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(ind, 0), 'orange');
      L.wire(L.T(ind, 1), L.T(c, 0), 'orange');
      L.wire(L.T(c, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(mi, 0), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(mi, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(mo, 0), L.T(r, 1), 'blue');
      L.wire(L.T(mo, 1), L.T(g, 'GND'), 'black');
      L.note('Bant durduran: giriş → R → çıkış düğümü → L → C → toprak\n|H| = V_çıkış / V_giriş', 0, -13);
      return L.c;
    },
    setupText: 'Sinüs jeneratörü (5 V tepe, şu an **20 Hz**) → **R = 200 Ω** → çıkış düğümü → **L = 1 H** (sargı direnci 10 Ω) → **C = 10 µF** → toprak. V_giriş multimetresi jeneratörün çıkış ucundaki, V_çıkış ise L + C kolu üzerindeki gerilimi (RMS) gösteriyor. Kazanç **|H| = V_çıkış / V_giriş**; giriş jeneratörün ucunda ölçüldüğü için 50 Ω’luk iç direnç hesaba girmez.',
    steps: [
      { kind: 'calc', text: 'Çentiğin merkez frekansı f₀ = 1/(2π√(LC)) kaç **Hz**?', unit: 'Hz', answer: F05, tol: 0.02, why: `1 / (2π·√(1 × 10⁻⁵)) ≈ ${fmt(F05, 1)} Hz.` },
      { kind: 'calc', text: 'Bant genişliği BG = (R + r)/(2πL) kaç **Hz**? (R + r = 210 Ω)', unit: 'Hz', answer: BW5, tol: 0.03, why: `210 / (2π × 1) ≈ ${fmt(BW5, 1)} Hz; Q = f₀/BG ≈ ${fmt(Q5, 2)}. Geniş bir çentik: düşük Q.` },
      { text: 'Jeneratör frekansını **çentiğin dibine** ayarla: V_çıkış en küçük olsun (|H| < 0,1).', hint: `f₀ ≈ ${fmt(F05, 1)} Hz. Frekansı değiştirdikten sonra multimetrelerin oturması için kısa bir süre bekle.`, check: (x) => orig5(x) && Math.abs(fgen(x).props.freq - F05) <= 0.02 * F05 && ratio5(x) < 0.1, why: 'X_L = X_C: L + C kolunun reaktansı sıfır, geriye yalnız sargı direnci kalıyor. 20 Hz’de |H| ≈ 0,95 idi; burada giriş neredeyse tümüyle R üzerinde düşüyor.' },
      { kind: 'measure', text: 'Çentiğin dibinde |H| = V_çıkış / V_giriş yüzde kaç?', unit: '%', answer: (x) => ratio5(x) * 100, tol: 0.08, abs: 0.4, why: `Kuramsal dip r/(R + r) = 10/210 ≈ %${fmt(DEPTH5 * 100, 1)}; ölçüm %5–6 dolayında (dip çok dar olduğundan frekansın tam oturmaması ve sayısal çözümün küçük faz hatası birkaç binde ekler). 50 Hz uğultusu yaklaşık 20’de birine iniyor.` },
      { text: 'Frekansı **alt kesim frekansı f₁**’e ayarla: f₀’ın altında |H| = 0,707 ± 0,03 olan nokta.', hint: `f₁ = f₀·(√(1 + 1/(4Q²)) − 1/(2Q)) ≈ ${fmt(F1_5, 1)} Hz.`, check: (x) => orig5(x) && fgen(x).props.freq < F05 * 0.9 && Math.abs(ratio5(x) - Math.SQRT1_2) <= 0.03, why: `≈ ${fmt(F1_5, 1)} Hz. Üst kesim f₂ = f₀²/f₁ ≈ ${fmt(F2_5, 1)} Hz: f₀’a uzaklıkları eşit değil (14 Hz ve 19 Hz), oranları eşit. Farkları BG ≈ ${fmt(BW5, 1)} Hz.` },
      { text: '**Frekans ölçekleme (k_f = 10):** yalnız L ve C’yi değiştirerek çentiği **≈ 503 Hz**’e taşı (Q aynı kalsın), sonra jeneratörü yeni f₀’a ayarlayıp çentiği doğrula.', hint: 'L′ = L/10 = 100 mH, C′ = C/10 = 1 µF; R ve sargı direnci aynı. Jeneratör ≈ 503 Hz.', check: (x) => { const p = lc5(x); return res(x, 'R') === F5.R && Math.abs(p.L - F5.L / 10) <= 0.02 * (F5.L / 10) && Math.abs(p.C - F5.C / 10) <= 0.02 * (F5.C / 10) && Math.abs(fgen(x).props.freq - p.f0) <= 0.02 * p.f0 && ratio5(x) < 0.1; }, why: `√(L/C) = √(0,1/10⁻⁶) = 316,2 Ω değişmedi: Q hâlâ ${fmt(Q5, 2)}, BG ise 10 katına (${fmt(BW5 * 10, 0)} Hz) çıktı. Eğrinin logaritmik eksendeki biçimi aynı, yalnız yeri kaydı.` },
      { kind: 'calc', text: '**Empedans ölçekleme (k_m = 10):** bu 503 Hz’lik süzgeçte R = 2 kΩ kullanmak istiyorsun (L′ = 1 H olur). Aynı f₀ ve Q için C kaç **µF** olmalı?', unit: 'µF', answer: 0.1, tol: 0.02, why: 'C′ = C/k_m = 1 µF / 10 = 0,1 µF. Denetim: f₀ = 1/(2π√(1 × 10⁻⁷)) ≈ 503 Hz, bobinin 10 Ω direnci de 100 Ω’a ölçeklenirse Q = √(L/C)/(R + r) = 3162/2100 ≈ 1,51, öncekiyle aynı. Empedans düzeyi 10 kat arttı: süzgeç kaynağı 10 kat daha az yükler.' },
    ],
    quiz: [
      { q: 'f₀ = 1 kHz, Q = 5 olan bant geçiren süzgecin bant genişliği?', options: ['50 Hz', '200 Hz', '500 Hz', '5 kHz'], answer: 1, explain: 'BG = f₀/Q = 200 Hz.' },
      { q: 'Seri RLC’de bant **durduran** çıkış hangi eleman(lar) üzerinden alınır?', options: ['R', 'Yalnız L', 'Yalnız C', 'Seri L + C'], answer: 3, explain: 'f₀’da L + C kolunun toplam reaktansı sıfırdır: çıkış söner.' },
      { q: 'Bir süzgeçte tüm dirençler ve endüktanslar 100 ile çarpılıp tüm kapasiteler 100’e bölünüyor. Ne değişir?', options: ['f₀ 100 katına çıkar', 'Q 100 katına çıkar', 'Yalnız empedans düzeyi; f₀ ve Q aynı kalır', 'Hiçbir şey, akımlar da aynı kalır'], answer: 2, explain: 'Empedans ölçekleme: LC çarpımı ve √(L/C)/R oranı korunur; akımlar 100’de bire iner.' },
      { q: 'Normalize prototip: R = 1 Ω, L = 1 H, C = 1 F (ω₀ = 1 rad/s). R = 1 kΩ ve ω₀ = 10⁴ rad/s için L ve C?', options: ['100 mH, 100 nF', '1 H, 1 µF', '10 mH, 1 µF', '100 mH, 10 µF'], answer: 0, explain: 'L′ = k_m/k_f = 1000/10⁴ = 0,1 H; C′ = 1/(k_m·k_f) = 10⁻⁷ F.' },
    ],
    summary: ['Seri RLC: çıkış R’den → bant geçiren, L + C’den → bant durduran; H_BG + H_BD = 1.', 'f₀ = 1/(2π√(LC)), Q = √(L/C)/R, BG = f₀/Q = R/(2πL); f₁·f₂ = f₀².', 'Çentik derinliği bobin direnciyle sınırlıdır: r/(R + r).', 'Empedans ölçekleme: R, L × k_m; C ÷ k_m. Frekans ölçekleme: L, C ÷ k_f. İkisi de Q’yu korur.'],
  },
];
