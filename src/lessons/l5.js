// Seviye 5 — Alternatif akım ve ölçüm
import { lab, first, comps, I, V, rep, meter, plot, sketch, sym, preset, scopePP } from './kit.js';

const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const SQ2 = Math.SQRT2;

// 5.1: uygulama ve örnek sayıları
const AC_RMS = 12;
const AC_F = 50;
const AC_VP = AC_RMS * SQ2;
const MAINS = 230;
const E1_RMS = 24;
const E1_VP = E1_RMS * SQ2;
const E2_F = 400;
const E2_T = 1000 / E2_F; // ms
const E2_DIV = 1; // ms/bölme
const E2_N = (10 * E2_DIV) / E2_T;
const E3_RMS = 6;
const E3_R = 100;
const E3_I = E3_RMS / (2 * E3_R);
const E3_P = E3_I ** 2 * E3_R;
const K1_VPP = 50;
const K1_RMS = K1_VPP / 2 / SQ2;

// 5.2
const S1_TDIV = 2; // ms/bölme
const S1_DX = 2.5;
const S1_VDIV = 0.5;
const S1_DY = 6;
const S1_T = S1_DX * S1_TDIV; // ms
const S1_F = 1000 / S1_T;
const S1_VPP = S1_DY * S1_VDIV;
const S2_F = 300;
const S2_T = 1000 / S2_F; // ms
const S2_OPTS = [0.5, 1, 2, 5];
const S2_N = (10 * 1) / S2_T;
const FG_R = 50; // jeneratör çıkış direnci (simülatör)
const FG_A = 2;
const S3_RL = 220;
const S3_VP = (FG_A * S3_RL) / (S3_RL + FG_R);

// 5.3
const VD = 0.7;
const TR_K = 0.0261;
const TR_VS = MAINS * TR_K;
const TR_IS = 0.5;
const TR_IP = TR_IS * TR_K;
const CAP_UF = 470;
const R6_VP = 6 * SQ2;
const R6_VDC = R6_VP - 2 * VD;
const R6_I = R6_VDC / 1000;
const R6_DV = R6_I / (2 * AC_F * CAP_UF * 1e-6);
const C3_I = 0.1;
const C3_DV = 1;
const C3_UF = (C3_I / (2 * AC_F * C3_DV)) * 1e6;
const K3_VDC = 24 * SQ2 - 2 * VD;

// 5.4
const XC = (f, c) => 1 / (2 * Math.PI * f * c);
const XC50 = XC(50, 1e-6);
const XC5K = XC(5000, 1e-6);
const F2_R = 4700;
const F2_C = 10e-9;
const F2_FC = 1 / (2 * Math.PI * F2_R * F2_C);
const F2_F = 1000;
const F2_G = 1 / Math.sqrt(1 + (F2_F / F2_FC) ** 2);
const F3_R = 1000;
const F3_C = 1e-7;
const F3_F = 3000;
const F3_XC = XC(F3_F, F3_C);
const F3_Z = Math.sqrt(F3_R ** 2 + F3_XC ** 2);
const F3_G = F3_XC / F3_Z;
const F3_PH = (Math.atan(F3_R / F3_XC) * 180) / Math.PI;
const RC_ROWS = [0.1, 0.5, 1, 2, 10].map((k) => {
  const g = 1 / Math.sqrt(1 + k * k);
  return [String(k).replace('.', ','), fmt(g, 3), fmt(20 * Math.log10(g), 1), `−${fmt((Math.atan(k) * 180) / Math.PI, 0)}°`];
});

// Trafo + köprü + filtre şeması
const coil = (x, y0, dir) => `<path class="sk-s" d="M${x} ${y0}${Array.from({ length: 4 }, () => ` a8 8 0 0 ${dir > 0 ? 1 : 0} 0 16`).join('')}"/>`;
const PSU_FIG = sketch(
  `<circle class="sk-s" cx="30" cy="75" r="14"/>${sym.text(30, 80, '~')}${sym.text(30, 108, '230 V')}` +
    sym.wire([[30, 61], [30, 30], [80, 30], [80, 43]]) +
    sym.wire([[30, 89], [30, 120], [80, 120], [80, 107]]) +
    coil(80, 43, 1) +
    coil(106, 43, -1) +
    `<path class="sk-s" d="M91 40 V110 M95 40 V110"/>${sym.text(93, 22, 'trafo')}${sym.text(118, 140, '12 V ~', 'sk-t')}` +
    sym.wire([[106, 43], [106, 62], [142, 62]]) +
    sym.wire([[106, 107], [106, 88], [142, 88]]) +
    sym.box(170, 75, 56, 56) +
    sym.text(150, 66, '~') + sym.text(150, 92, '~') + sym.text(190, 66, '+') + sym.text(190, 92, '−') + sym.text(170, 118, 'köprü') +
    sym.wire([[198, 62], [215, 62], [215, 30], [320, 30], [320, 50]]) +
    sym.wire([[198, 88], [215, 88], [215, 120], [320, 120], [320, 100]]) +
    sym.wire([[260, 30], [260, 50]]) + sym.wire([[260, 100], [260, 120]]) +
    sym.cap(260, 75, '470 µF', true) + sym.resistor(320, 75, '1 kΩ', true) +
    sym.dot(260, 30) + sym.dot(260, 120) + sym.text(236, 24, '+ V_DC') + sym.text(236, 138, '−'),
  380,
  150,
);

// Seri R + paralel C alçak geçiren filtre şeması
const RC_FIG = sketch(
  `<circle class="sk-s" cx="40" cy="80" r="14"/>${sym.text(40, 85, '~')}${sym.text(20, 84, 'Vg', 'sk-t', 'end')}` +
    sym.wire([[40, 66], [40, 35], [95, 35]]) +
    sym.resistor(120, 35, 'R') +
    sym.wire([[145, 35], [250, 35]]) +
    sym.wire([[200, 35], [200, 55]]) +
    sym.cap(200, 80, 'C', true) +
    sym.wire([[200, 105], [200, 125]]) +
    sym.wire([[40, 94], [40, 125], [250, 125]]) +
    sym.dot(200, 35) + sym.dot(200, 125) +
    `<circle class="sk-s" cx="254" cy="35" r="3"/><circle class="sk-s" cx="254" cy="125" r="3"/>` +
    sym.text(270, 84, 'Vç', 'sk-t', 'start') +
    sym.text(310, 50, 'düşük f: geçer', 'sk-t') + sym.text(310, 112, 'yüksek f: C’den', 'sk-t') + sym.text(310, 126, 'toprağa akar', 'sk-t'),
  380,
  145,
);

export const L5 = [
  // ------------------------------------------------------------------ 5.1
  {
    id: 'l5-ac',
    level: 5,
    title: '5.1 Alternatif akım: sinüs, tepe değer ve RMS',
    tagline: 'Prizdeki elektrik nasıl bir şey?',
    duration: '25 dk',
    parts: ['AC kaynak', 'Direnç', 'Osiloskop', 'Multimetre'],
    goals: ['AC ile DC farkını açıklamak', 'Tepe (Vp), tepe-tepe (Vpp) ve etkin (RMS) değerleri ilişkilendirmek', 'Frekans ve periyodu hesaplamak'],
    theory: [
      { h: 'Yönü değişen akım' },
      { p: 'Pilden gelen **DC** (doğru akım) hep aynı yönde akar. Santrallerdeki jeneratörler ise dönen bir mıknatısla **AC** (alternatif akım) üretir: gerilim sinüs biçiminde artıp azalır ve saniyede 50 kez (Türkiye ve Avrupa’da **50 Hz**) yön değiştirir.' },
      { formula: 'v(t) = Vp · sin(2π · f · t)        T = 1 / f', where: 'Vp: tepe gerilimi · f: frekans (Hz) · T: periyot (s). 50 Hz → T = 20 ms.' },
      { fig: plot({ series: [{ fn: (t) => 16.97 * Math.sin(2 * Math.PI * 50 * t / 1000), label: '12 V RMS, 50 Hz' }], x0: 0, x1: 40, y0: -20, y1: 20, xlabel: 'Zaman (ms)', ylabel: 'Gerilim (V)', hlines: [{ y: 16.97, label: 'Vp = 16,97 V' }, { y: 12, label: 'RMS = 12 V' }] }) },
      { h: 'Etkin (RMS) değer' },
      { p: 'Sürekli değişen bir gerilimin “ne kadar iş yaptığını” anlatmak için **RMS** (etkin) değer kullanılır: bir dirençte aynı ısıyı üreten DC gerilime eşittir. Prizdeki “230 V” bir RMS değeridir; tepe değeri 325 V’tur!' },
      { formula: 'V_RMS = Vp / √2 ≈ 0,707 · Vp        Vpp = 2 · Vp', where: 'Yalnızca sinüs için geçerli. Kare dalgada RMS = Vp.' },
      { table: { head: ['Değer', '12 V RMS sinüs', 'Şebeke (230 V)'], rows: [['Tepe (Vp)', '16,97 V', '325 V'], ['Tepe-tepe (Vpp)', '33,9 V', '650 V'], ['RMS', '12 V', '230 V'], ['Periyot (50 Hz)', '20 ms', '20 ms']] } },
      { box: 'warn', text: 'Şebeke gerilimi öldürücüdür. Bu derste simülasyonda güvenle çalışıyoruz; gerçekte trafo ile düşürülmüş, yalıtılmış düşük gerilimlerle deney yapılır.' },
      { box: 'history', text: '1880’lerde Edison DC’yi, Tesla ve Westinghouse AC’yi savundu (“akımların savaşı”). AC kazandı çünkü trafolarla gerilimi yükseltip uzak mesafelere düşük kayıpla taşımak kolaydı.' },
      { calc: { title: 'AC dönüştürücü', inputs: [{ k: 'r', label: 'RMS', unit: 'V', v: 230 }, { k: 'f', label: 'Frekans', unit: 'Hz', v: 50 }], out: (v) => `Vp = **${(v.r * Math.SQRT2).toFixed(1)} V**, Vpp = ${(2 * v.r * Math.SQRT2).toFixed(1)} V, T = ${(1000 / v.f).toFixed(2)} ms` } },
    ],
    setup() {
      const L = lab();
      const ac = L.add('acsource', { vrms: 12, freq: 50 }, -9, 0, 1);
      const r = L.add('resistor', { resistance: 100, ratedPower: 5 }, -2, -4);
      const r2 = L.add('resistor', { resistance: 100, ratedPower: 5 }, 3, 0, 1);
      L.wire(L.T(ac, 'L'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(r2, 0), 'yellow');
      L.wire(L.T(r2, 1), L.T(ac, 'N'), 'blue');
      const sc = L.add('scope', { timeDiv: 0.01, vDiv1: 5, vDiv2: 5 }, 0, 8);
      L.wire(L.T(sc, 'CH1'), L.T(ac, 'L'), 'yellow');
      L.wire(L.T(sc, 'GND'), L.T(ac, 'N'), 'black');
      const mm = L.add('multimeter', { mode: 'vac' }, 9, 0, 1);
      L.wire(L.T(mm, 'V'), L.T(ac, 'L'), 'red');
      L.wire(L.T(mm, 'COM'), L.T(ac, 'N'), 'black');
      return L.c;
    },
    setupText: '**12 V RMS, 50 Hz** AC kaynak iki adet 100 Ω yükü besliyor. Osiloskop CH1 ve multimetre (**V∿** kademesi) kaynağın uçlarında.',
    steps: [
      { kind: 'measure', text: 'Multimetrenin gösterdiği **AC gerilimi** yaz.', unit: 'V', answer: (x) => meter(x, 'vac'), why: 'Multimetre AC kademesinde RMS değeri gösterir: 12 V.' },
      { kind: 'calc', text: 'Bu sinüsün **tepe** değeri kaç V?', unit: 'V', answer: 12 * Math.SQRT2, tol: 0.01, why: 'Vp = 12 × 1,414 ≈ 16,97 V.' },
      { text: 'Osiloskobu seç ve **Zaman / bölme**’yi **5 ms** yap: ekranda 2,5 periyot görmelisin.', check: (x) => Math.abs((first(x, 'scope')?.props.timeDiv ?? 0) - 0.005) < 1e-6, why: 'Ekran 10 bölme = 50 ms; bir periyot (20 ms) 4 bölme tutar.' },
      { kind: 'measure', text: 'Osiloskopta dalganın **tepe-tepe** (Vpp) değerini oku ve yaz. (CH1 5 V/bölme: tepe-tepe yaklaşık 6,8 bölme)', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 1), tol: 0.06, why: 'Vpp = 2 × 16,97 ≈ 33,9 V. Osiloskop gerçek değeri, multimetre RMS’yi gösterir.' },
      { kind: 'calc', text: 'Her bir 100 Ω direncin ortalama gücü kaç W? (Akım RMS = 12 / 200)', unit: 'W', answer: 0.06 * 0.06 * 100, tol: 0.02, why: 'I_RMS = 60 mA → P = I² · R = 0,0036 × 100 = 0,36 W. RMS’nin değeri tam da budur: güç hesapları DC gibi yapılır.' },
      { kind: 'predict', text: 'Frekansı **60 Hz** yaparsak multimetrenin gösterdiği RMS değeri?', options: ['Artar', 'Azalır', 'Aynı kalır (frekans RMS’yi değiştirmez)'], answer: 2, why: 'RMS yalnızca genliğe bağlıdır. Frekans periyodu değiştirir: 60 Hz → 16,7 ms.' },
    ],
    quiz: [
      { q: 'Şebekenin 230 V değeri neyi ifade eder?', options: ['Tepe', 'Tepe-tepe', 'RMS (etkin)', 'Ortalama'], answer: 2, explain: 'Gerilim değerleri aksi belirtilmedikçe RMS’dir; tepe ~325 V.' },
      { q: '100 Hz sinyalin periyodu?', options: ['100 ms', '10 ms', '1 ms', '0,1 ms'], answer: 1, explain: 'T = 1/f = 1/100 = 10 ms.' },
      { q: 'Vp = 10 V sinüsün RMS’si?', options: ['10 V', '7,07 V', '14,1 V', '5 V'], answer: 1, explain: '10 / √2 ≈ 7,07 V.' },
    ],
    summary: ['AC sinüs biçiminde yön değiştirir; Türkiye’de **50 Hz**.', '**V_RMS = Vp / √2**, **Vpp = 2·Vp**.', 'Güç hesapları RMS ile DC gibi yapılır.', 'Multimetre RMS, osiloskop dalganın kendisini gösterir.'],
  },

  // ------------------------------------------------------------------ 5.2
  {
    id: 'l5-osiloskop',
    level: 5,
    title: '5.2 Osiloskop ve sinyal jeneratörü',
    tagline: 'Gerilimi zamanla görmek',
    duration: '25 dk',
    parts: ['Sinyal jeneratörü', 'Osiloskop', 'Direnç'],
    goals: ['Osiloskobun yatay (zaman) ve dikey (gerilim) ayarlarını kullanmak', 'Ekrandan periyot, frekans ve genlik ölçmek', 'Dalga biçimlerini ve DC kaymayı tanımak'],
    theory: [
      { h: 'Osiloskop ekranı' },
      { p: 'Osiloskop gerilimi **dikey**, zamanı **yatay** eksende çizer. Ekran ızgaralara (bölme) ayrılmıştır. Ayarlar bir bölmenin ne kadar zamanı/gerilimi temsil ettiğini belirler.' },
      { formula: 'Periyot = (bir dalganın kapladığı bölme) × (zaman/bölme)        Gerilim = (bölme) × (V/bölme)', where: 'f = 1 / T. Örnek: bir dalga 4 bölme, 0,5 ms/bölme → T = 2 ms → f = 500 Hz.' },
      { fig: sketch(`${Array.from({ length: 11 }, (_, i) => `<line x1="${30 + i * 30}" y1="20" x2="${30 + i * 30}" y2="160" class="fig-grid"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<line x1="30" y1="${20 + i * 20}" x2="330" y2="${20 + i * 20}" class="fig-grid"/>`).join('')}<path d="${Array.from({ length: 301 }, (_, i) => `${i ? 'L' : 'M'}${30 + i} ${90 - 55 * Math.sin((2 * Math.PI * i) / 120)}`).join(' ')}" class="fig-line" style="stroke:#22c55e"/>${sym.text(90, 175, '← 1 periyot = 4 bölme →', 'sk-t')}`, 360, 185), caption: 'Bir sinüs periyodu 4 bölme kaplıyor.' },
      { h: 'Sinyal jeneratörü' },
      { p: 'Sinyal jeneratörü ayarlanabilir frekans, genlik ve biçimde gerilim üretir: **sinüs, kare, üçgen, testere**. **DC kayma (offset)** dalgayı yukarı/aşağı kaydırır — örneğin 0–5 V arası bir kare dalga (dijital saat sinyali) için genlik 2,5 V, kayma 2,5 V seçilir.' },
      { table: { head: ['Dalga', 'Nerede görülür?'], rows: [['Sinüs', 'Şebeke, ses tonu, radyo'], ['Kare', 'Dijital saat, PWM, 555 çıkışı'], ['Üçgen', 'Fonksiyon üreteçleri, PWM karşılaştırma'], ['Testere', 'Tarama devreleri, eski TV’ler']] } },
      { box: 'tip', text: 'Bu simülasyonda osiloskobu seçince sağ panelde büyük ekran açılır. Zaman/bölme ayarını, ekranda 2–3 periyot görecek şekilde seç.' },
    ],
    setup() {
      const L = lab();
      const fg = L.add('funcgen', { waveform: 'sine', freq: 500, amplitude: 2, offset: 0 }, -8, 0, 1);
      const r = L.add('resistor', { resistance: 1000 }, 0, -4);
      L.wire(L.T(fg, 'Çıkış'), L.T(r, 0), 'yellow');
      L.wire(L.T(r, 1), L.T(fg, 'GND'), 'black');
      const sc = L.add('scope', { timeDiv: 0.01, vDiv1: 1, vDiv2: 1 }, 0, 6);
      L.wire(L.T(sc, 'CH1'), L.T(fg, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'GND'), L.T(fg, 'GND'), 'black');
      return L.c;
    },
    setupText: 'Sinyal jeneratörü (**500 Hz sinüs, 2 V tepe**) bir 1 kΩ yükü sürüyor; osiloskop CH1 çıkışta. Osiloskop şu an 10 ms/bölme’de — dalgalar sıkışık görünüyor.',
    steps: [
      { text: 'Osiloskobu seç ve zaman/bölme’yi **0,5 ms** yap: dalgalar net görünsün.', check: (x) => Math.abs((first(x, 'scope')?.props.timeDiv ?? 0) - 0.0005) < 1e-7, why: '500 Hz’in periyodu 2 ms = 4 bölme: ekranda 2,5 dalga.' },
      { kind: 'calc', text: 'Bir dalga ekranda **4 bölme** kaplıyor (0,5 ms/bölme). Frekans kaç Hz?', unit: 'Hz', answer: 500, tol: 0.01, why: 'T = 4 × 0,5 ms = 2 ms → f = 1 / 0,002 = 500 Hz.' },
      { kind: 'measure', text: 'Tepe-tepe gerilimi (Vpp) ekrandan oku ve yaz.', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 1), tol: 0.06, why: 'Genlik 2 V tepe → Vpp = 4 V: 1 V/bölme’de 4 bölme yükseklik.' },
      { text: 'Jeneratörü seç ve dalgayı **kare** yap.', check: (x) => first(x, 'funcgen')?.props.waveform === 'square', why: 'Kare dalga iki seviye arasında anında geçer: dijital sinyallerin temeli.' },
      { text: 'Şimdi **DC kaymayı 2 V** yap: dalga 0 V ile 4 V arasında salınmalı.', check: (x) => Math.abs((first(x, 'funcgen')?.props.offset ?? 0) - 2) < 0.05, why: 'Kayma tüm dalgayı yukarı taşıdı. 0–4 V kare dalga, bir mantık devresine saat sinyali olarak verilebilir.' },
      { kind: 'predict', text: 'Frekansı **1 kHz** yaparsak aynı zaman/bölme ayarında ekranda kaç dalga görürüz?', options: ['2,5', '5', '1,25'], answer: 1, why: 'Periyot 1 ms = 2 bölme → 10 bölmede 5 dalga.' },
    ],
    quiz: [
      { q: 'Osiloskopta bir dalga 5 bölme, ayar 2 ms/bölme. Frekans?', options: ['10 Hz', '100 Hz', '1 kHz', '500 Hz'], answer: 1, explain: 'T = 10 ms → f = 100 Hz.' },
      { q: 'Dikey ayar 2 V/bölme, dalga 3 bölme yüksekliğinde (tepe-tepe). Vpp?', options: ['3 V', '6 V', '1,5 V', '12 V'], answer: 1, explain: '3 × 2 = 6 V.' },
      { q: 'DC kayma ne yapar?', options: ['Frekansı değiştirir', 'Dalgayı dikeyde kaydırır', 'Dalga biçimini değiştirir', 'Genliği ikiye katlar'], answer: 1, explain: 'Sinyale sabit bir DC ekler.' },
    ],
    summary: ['Osiloskop: yatay = zaman/bölme, dikey = V/bölme.', 'Periyot ekrandan okunur, **f = 1/T**.', 'Sinyal jeneratörü sinüs/kare/üçgen/testere ve DC kayma üretir.', 'Zaman/bölme’yi ekranda 2–3 dalga görecek şekilde seç.'],
  },

  // ------------------------------------------------------------------ 5.3
  {
    id: 'l5-dogrultma',
    level: 5,
    title: '5.3 Trafo, doğrultma ve filtreleme',
    tagline: 'Şebekeden DC güç kaynağı yapmak',
    duration: '25 dk',
    parts: ['AC kaynak', 'Trafo', 'Köprü diyot', 'Kondansatör', 'Osiloskop'],
    goals: ['Trafonun gerilimi sarım oranıyla düşürdüğünü görmek', 'Köprü doğrultucunun AC’yi tek yönlüye çevirmesini anlamak', 'Filtre kondansatörünün dalgalanmayı (ripple) azaltmasını ölçmek'],
    theory: [
      { h: 'Adaptörün içinde ne var?' },
      { steps: ['**Trafo:** 230 V AC’yi 12 V AC’ye düşürür (ve şebekeden yalıtır).', '**Köprü doğrultucu:** 4 diyotla AC’nin eksi yarım dalgalarını ters çevirir.', '**Filtre kondansatörü:** tepeler arasında dolup boşalarak gerilimi düzleştirir.', '(İsteğe bağlı) **Regülatör:** kalan dalgalanmayı da temizleyip sabit DC verir.'] },
      { formula: 'V_s / V_p = N_s / N_p        V_DC ≈ V_p(ikincil) − 2 · 0,7 V', where: 'Köprüde akım her yarım dalgada iki diyottan geçer: ~1,4 V kayıp.' },
      { fig: plot({ series: [{ fn: (t) => Math.abs(16.97 * Math.sin(2 * Math.PI * 50 * t / 1000)) - 1.4, label: 'doğrultulmuş (filtresiz)', color: '#f59e0b', dash: true }, { pts: (() => { const p = []; let v = 15.5; for (let i = 0; i <= 400; i++) { const t = (i / 400) * 40; const s = Math.abs(16.97 * Math.sin(2 * Math.PI * 50 * t / 1000)) - 1.4; v = Math.max(s, v - (0.03 / 470e-6) * (0.1 / 1000)); p.push([t, v]); } return p; })(), label: 'filtreli (470 µF)' }], x0: 0, x1: 40, y0: 0, y1: 18, xlabel: 'Zaman (ms)', ylabel: 'Gerilim (V)' }), caption: 'Kondansatör, tepeler arasında yükü besleyerek gerilimi düzleştirir.' },
      { formula: 'ΔV ≈ I_yük / (2 · f · C)', where: 'Tam dalga doğrultmada dalgalanma frekansı 2f = 100 Hz. Büyük C veya küçük yük akımı → az dalgalanma.' },
      { box: 'life', text: 'Eski tip ağır adaptörler tam da bu devredir. Modern telefon şarj cihazları ise anahtarlamalı (SMPS) devrelerle çok daha küçük ve verimlidir.' },
      { calc: { title: 'Dalgalanma hesabı', inputs: [{ k: 'i', label: 'Yük akımı', unit: 'mA', v: 30 }, { k: 'c', label: 'C', unit: 'µF', v: 470 }], out: (v) => `ΔV ≈ **${(v.i / 1000 / (100 * v.c * 1e-6)).toFixed(2)} V** (tepe-tepe)` } },
    ],
    setup() {
      return preset('Trafo + doğrultucu (osiloskop)');
    },
    setupText: 'Hazır proje: **230 V** → trafo (**12 V**) → köprü diyot → **470 µF** → 1 kΩ yük + LED. Osiloskop: CH1 = DC çıkış, CH2 = trafo çıkışı.',
    steps: [
      { kind: 'calc', text: 'Trafonun ikincilinden 12 V RMS alınıyor. Filtre kondansatörü yaklaşık kaç V’a dolar?', unit: 'V', answer: 12 * Math.SQRT2 - 1.4, tol: 0.05, why: 'Tepe 16,97 V − iki diyot (1,4 V) ≈ 15,6 V.' },
      { kind: 'measure', text: 'Kondansatörü seç ve gerilimini yaz.', unit: 'V', answer: (x) => V(x, first(x, 'electrolytic')), tol: 0.06, why: 'Kondansatör tepe değere yakın doluyor; yük akım çektikçe tepeler arasında biraz boşalıyor.' },
      { kind: 'observe', text: 'Osiloskobu seç: CH2 (trafo) sinüs, CH1 (çıkış) neredeyse düz bir çizgi. Üst çizgideki küçük testere dişlerine dikkat et.', why: 'Testere dişleri dalgalanmadır (ripple): kondansatör her 10 ms’de bir tepede dolar, arada yükü besleyerek biraz boşalır.' },
      { kind: 'predict', text: 'Kondansatörü **47 µF** yaparsak dalgalanma?', options: ['Azalır', 'Yaklaşık 10 kat artar', 'Değişmez'], answer: 1, why: 'ΔV ∝ 1/C: 470 → 47 µF, dalgalanma ~0,6 V’tan ~6 V’a çıkar.' },
      { text: 'Deneyelim: kondansatörü **47 µF** yap. Osiloskopta çıkışın dalgalandığını gör.', check: (x) => { const sc = first(x, 'scope'); const pp = scopePP(x, sc, 1); return first(x, 'electrolytic')?.props.capacitance <= 50 && pp != null && pp > 2; }, why: 'Küçük kondansatör tepeler arasında yükü besleyemiyor: çıkış büyük ölçüde dalgalanıyor. Bu yüzden güç kaynaklarında yüzlerce–binlerce µF kullanılır.' },
      { kind: 'calc', text: 'Yük ~28 mA çekiyorsa **470 µF** ile dalgalanma kaç V?', unit: 'V', answer: 0.028 / (100 * 470e-6), tol: 0.05, why: 'ΔV = 0,028 / (2 × 50 × 0,00047) ≈ 0,6 V.' },
    ],
    quiz: [
      { q: 'Trafo 230 V’u 23 V’a düşürüyor. Sarım oranı Ns/Np?', options: ['10', '0,1', '0,01', '1'], answer: 1, explain: '23 / 230 = 0,1.' },
      { q: 'Köprü doğrultucuda kaç diyot vardır?', options: ['1', '2', '4', '6'], answer: 2, explain: 'Dört diyot her iki yarım dalgayı da aynı yöne çevirir.' },
      { q: 'Dalgalanmayı azaltmak için?', options: ['Daha küçük kondansatör', 'Daha büyük kondansatör', 'Daha çok yük', 'Diyotları kaldırmak'], answer: 1, explain: 'ΔV = I / (2fC): C büyüdükçe dalgalanma azalır.' },
    ],
    summary: ['Trafo: **Vs/Vp = Ns/Np**; ayrıca yalıtım sağlar.', 'Köprü doğrultucu AC’yi tek yönlüye çevirir (~1,4 V kayıp).', 'Filtre kondansatörü tepe değere dolar: **V_DC ≈ Vp − 1,4 V**.', 'Dalgalanma **ΔV ≈ I / (2fC)**.'],
    further: 'Çıkışa bir **7805** ekle: dalgalanmalı 15 V’tan pürüzsüz 5 V elde et (Ders 4.4).',
  },

  // ------------------------------------------------------------------ 5.4
  {
    id: 'l5-filtre',
    level: 5,
    title: '5.4 RC filtre ve frekans cevabı (Bode)',
    tagline: 'Kondansatör frekansa göre davranır',
    duration: '25 dk',
    parts: ['Sinyal jeneratörü', 'Direnç', 'Kondansatör', 'Osiloskop'],
    goals: ['Kondansatörün empedansının frekansla azaldığını anlamak', 'Alçak geçiren filtrenin kesim frekansını hesaplamak', 'Kazancı dB olarak okumak ve Bode grafiğini yorumlamak'],
    theory: [
      { h: 'Kondansatörün AC direnci: reaktans' },
      { formula: 'X_C = 1 / (2π · f · C)', where: 'Düşük frekansta X_C çok büyük (açık devre gibi), yüksek frekansta küçük (kısa devre gibi).' },
      { h: 'Alçak geçiren RC filtre' },
      { p: 'Seri R, çıkışa paralel C. Düşük frekanslarda C açık devre gibidir, sinyal olduğu gibi geçer. Yüksek frekanslarda C sinyali toprağa kısa devre eder, çıkış küçülür. Bu bir frekansa bağlı **gerilim bölücüdür**.' },
      { formula: 'f_c = 1 / (2π · R · C)        |Vç/Vg| = 1 / √(1 + (f/f_c)²)', where: 'Kesim frekansında çıkış girişin 0,707’sidir = −3 dB. Üstünde her 10 kat frekansta 10 kat (−20 dB) azalır.' },
      { fig: plot({ series: [{ pts: Array.from({ length: 121 }, (_, i) => { const f = 10 ** (1 + i / 30); return [Math.log10(f), 20 * Math.log10(1 / Math.sqrt(1 + (f / 1591) ** 2))]; }), label: 'Kazanç (dB)' }], x0: 1, x1: 5, y0: -45, y1: 3, xlabel: 'log₁₀ f (1 = 10 Hz … 5 = 100 kHz)', ylabel: 'dB', vlines: [{ x: Math.log10(1591), label: 'fc ≈ 1,6 kHz' }], hlines: [{ y: -3, label: '−3 dB' }] }), caption: 'R = 1 kΩ, C = 0,1 µF alçak geçiren filtrenin Bode genlik grafiği.' },
      { formula: 'Kazanç (dB) = 20 · log₁₀(Vç / Vg)', where: '−3 dB ≈ 0,707 · −6 dB ≈ 0,5 · −20 dB = 0,1' },
      { box: 'life', text: 'Hoparlör ayırıcıları (bas/tiz), ses kartlarındaki gürültü filtreleri, sensör okumalarındaki parazit temizliği ve Arduino’da PWM’i analog gerilime çevirmek — hepsi RC filtredir.' },
      { calc: { title: 'Kesim frekansı', inputs: [{ k: 'r', label: 'R', unit: 'kΩ', v: 1 }, { k: 'c', label: 'C', unit: 'µF', v: 0.1 }], out: (v) => `fc = **${(1 / (2 * Math.PI * v.r * 1000 * v.c * 1e-6)).toFixed(1)} Hz**` } },
    ],
    setup() {
      return preset('Bode: RC alçak geçiren filtre');
    },
    setupText: 'Hazır proje: jeneratör (**1 kHz sinüs, 1 V**) → **1 kΩ** → **0,1 µF** → GND. Osiloskop: CH1 giriş, CH2 çıkış.',
    steps: [
      { kind: 'calc', text: 'Kesim frekansını hesapla.', unit: 'Hz', answer: 1 / (2 * Math.PI * 1000 * 1e-7), tol: 0.02, why: '1 / (2π × 1000 × 0,0000001) ≈ 1592 Hz.' },
      { kind: 'measure', text: '1 kHz’de çıkışın (CH2) tepe-tepe gerilimini yaz.', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 2), tol: 0.07, why: 'f < fc olduğu için sinyal az zayıflar: 2 / √(1 + 0,63²) ≈ 1,69 Vpp.' },
      { text: 'Jeneratörün frekansını kesim frekansına (**≈ 1590 Hz**) ayarla.', check: (x) => Math.abs((first(x, 'funcgen')?.props.freq ?? 0) - 1592) < 80, why: 'Şimdi çıkış girişin 0,707’si olmalı.' },
      { kind: 'measure', text: 'Bu frekansta **Vç / Vg** oranını ölç (CH2 Vpp / CH1 Vpp).', unit: '', answer: (x) => { const s = first(x, 'scope'); const a = scopePP(x, s, 1); const b = scopePP(x, s, 2); return a && b ? b / a : null; }, tol: 0.06, why: '≈ 0,707 = −3 dB. Kesim frekansının tanımı budur. Ayrıca çıkış 45° geride kalır.' },
      { kind: 'predict', text: 'Frekansı **16 kHz** (10 × fc) yaparsak oran yaklaşık?', options: ['0,7', '0,1', '0,5'], answer: 1, why: 'fc’nin çok üstünde oran ≈ fc/f = 0,1 (−20 dB).' },
      { kind: 'observe', text: 'Osiloskobu seç ve **📈 Frekans taraması (Bode)** düğmesine bas: simülasyon frekansı tarayıp kazanç ve faz grafiğini çizecek, −3 dB noktasını işaretleyecek.', why: 'Bode grafiği bir filtrenin tüm frekanslardaki davranışını tek bakışta gösterir. Ses, haberleşme ve kontrol mühendisliğinin temel aracıdır.' },
    ],
    quiz: [
      { q: 'R = 10 kΩ, C = 10 nF. fc?', options: ['159 Hz', '1,59 kHz', '15,9 kHz', '159 kHz'], answer: 1, explain: '1 / (2π × 10⁴ × 10⁻⁸) ≈ 1592 Hz.' },
      { q: '−20 dB kazanç hangi orana karşılık gelir?', options: ['0,5', '0,1', '0,707', '0,01'], answer: 1, explain: '20·log(0,1) = −20 dB.' },
      { q: 'Yüksek geçiren filtre için R ve C’nin yeri?', options: ['Aynı', 'Yer değiştirir: seri C, çıkışa paralel R', 'İki R', 'İki C'], answer: 1, explain: 'Seri kondansatör düşük frekansları engeller, yüksekleri geçirir.' },
    ],
    summary: ['**X_C = 1 / (2πfC)**: kondansatör yüksek frekansları geçirir.', 'RC alçak geçiren: **fc = 1 / (2πRC)**, fc’de −3 dB (0,707).', 'fc’nin üstünde 10 kat frekansta −20 dB.', 'Bode grafiği genlik ve fazı frekansa göre gösterir.'],
  },
];

void comps;
void I;
void rep;
