// Seviye 5 — Alternatif akım ve ölçüm
import { lab, first, comps, I, V, rep, meter, plot, sketch, sym, preset, scopePP } from './kit.js';

const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const fmtS = (v, d = 1) => fmt(v, d).replace(/^-(?=[0-9,]*[1-9])/, '−').replace(/^-/, '');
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
  return [String(k).replace('.', ','), fmt(g, 3), fmtS(20 * Math.log10(g), 1), `−${fmt((Math.atan(k) * 180) / Math.PI, 0)}°`];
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
      { h: 'Neden önemli?' },
      { p: `Evdeki her cihazın etiketinde “${MAINS} V ~ ${AC_F} Hz” gibi bir yazı vardır. Bu iki sayının ne anlattığını bilmezsen bir trafo seçemez, bir kondansatörün dayanma gerilimini belirleyemez, osiloskop ekranını yorumlayamazsın. Bu derste prizdeki elektriğin biçimini ve onu anlatan üç sayıyı öğreniyorsun.` },
      { h: 'Yönü değişen akım' },
      { p: 'Pilden gelen **DC** (doğru akım) hep aynı yönde akar. Santrallerdeki jeneratörler ise dönen bir mıknatısla **AC** (alternatif akım) üretir: gerilim sinüs biçiminde artıp azalır ve saniyede 50 kez (Türkiye ve Avrupa’da **50 Hz**) yön değiştirir.' },
      { p: '**Frekans** (f), saniyedeki tam salınım sayısıdır; birimi hertz (Hz). **Periyot** (T), bir tam salınımın süresidir. Biri diğerinin tersidir: saniyede 50 salınım varsa her biri 1/50 s = 20 ms sürer. Bir periyotta gerilim sıfırdan tepeye çıkar, sıfıra iner, ters yönde tepeye gider ve geri döner. **Tepe değer** (Vp), sıfırdan en yüksek noktaya olan uzaklıktır; **tepe-tepe** (Vpp) ise en alttan en üste olan uzaklıktır.' },
      { formula: 'v(t) = Vp · sin(2π · f · t)        T = 1 / f', where: 'Vp: tepe gerilimi · f: frekans (Hz) · T: periyot (s). 50 Hz → T = 20 ms.' },
      { fig: plot({ series: [{ fn: (t) => AC_VP * Math.sin(2 * Math.PI * AC_F * t / 1000), label: `${AC_RMS} V RMS, ${AC_F} Hz` }], x0: 0, x1: 40, y0: -20, y1: 20, xlabel: 'Zaman (ms)', ylabel: 'Gerilim (V)', hlines: [{ y: AC_VP, label: `Vp = ${fmt(AC_VP)} V` }, { y: AC_RMS, label: `RMS = ${AC_RMS} V` }] }), caption: `${AC_RMS} V RMS, ${AC_F} Hz sinüs: 40 ms’de iki periyot. Kesikli çizgiler tepe ve RMS düzeyleri.` },
      { box: 'note', title: 'Benzetme', text: 'AC’yi testereyle odun kesmeye benzetebilirsin: testere ileri geri gider, ortalama konumu hiç değişmez ama her iki yönde de kesme yapılır. Benzetmenin bozulduğu yer: testere neredeyse sabit hızla gider, sinüste ise “hız” (gerilim) tepede en büyük, yön değiştirme anında sıfırdır.' },
      { h: 'Etkin (RMS) değer' },
      { p: 'Sürekli değişen bir gerilimin “ne kadar iş yaptığını” anlatmak için **RMS** (etkin) değer kullanılır: bir dirençte aynı ısıyı üreten DC gerilime eşittir. Prizdeki “230 V” bir RMS değeridir; tepe değeri 325 V’tur!' },
      { p: 'Neden √2? Dirençteki anlık güç p = v² / R’dir. Gerilimin karesi alındığı için eksi yarım dalga da pozitif güç verir. sin² ifadesinin bir periyot boyunca ortalaması tam olarak 1/2’dir, yani ortalama güç tepe gücün yarısıdır. Aynı ısıyı verecek DC gerilim için V² / R = Vp² / (2R) yazarsın; buradan V = Vp / √2 çıkar. **RMS** adı da bu işlemi anlatır: karesini al (square), ortalamasını bul (mean), karekökünü al (root).' },
      { fig: plot({ series: [{ fn: (t) => Math.sin(2 * Math.PI * AC_F * t / 1000), label: 'v / Vp', dash: true }, { fn: (t) => Math.sin(2 * Math.PI * AC_F * t / 1000) ** 2, label: 'p / p_tepe' }], x0: 0, x1: 40, y0: -1.1, y1: 1.1, xlabel: 'Zaman (ms)', ylabel: 'Oran', hlines: [{ y: 0.5, label: 'ortalama güç = tepe / 2' }] }), caption: 'Anlık güç (turuncu) her yarım dalgada sıfır ile tepe arasında gider ve hiç eksiye düşmez; ortalaması tepe gücün yarısıdır.' },
      { formula: 'V_RMS = Vp / √2 ≈ 0,707 · Vp        Vpp = 2 · Vp', where: 'Yalnızca sinüs için geçerli. Kare dalgada RMS = Vp.' },
      { table: { head: ['Değer', '12 V RMS sinüs', 'Şebeke (230 V)'], rows: [['Tepe (Vp)', '16,97 V', '325 V'], ['Tepe-tepe (Vpp)', '33,9 V', '650 V'], ['RMS', '12 V', '230 V'], ['Periyot (50 Hz)', '20 ms', '20 ms']] } },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: etiketten tepe değere', q: `Bir AC kaynağın etiketinde “${E1_RMS} V ~” yazıyor. Gerilimin tepe ve tepe-tepe değerleri nedir?`, given: [`V_RMS = ${E1_RMS} V`, 'Dalga biçimi: sinüs'], steps: [`Etikette yazan değer RMS’dir. Tepe: Vp = V_RMS · √2 = ${E1_RMS} · 1,414 ≈ ${fmt(E1_VP)} V.`, `Gerilim ters yönde de aynı tepeye iner: en alt nokta −${fmt(E1_VP)} V.`, `Tepe-tepe: Vpp = 2 · Vp ≈ ${fmt(2 * E1_VP)} V.`], result: `Vp ≈ ${fmt(E1_VP)} V, Vpp ≈ ${fmt(2 * E1_VP)} V. Etiketteki ${E1_RMS} V, ısıtma etkisi aynı olan DC gerilimdir.`, verify: [E1_VP, 33.94, 0.001] } },
      { example: { title: 'Örnek 2: frekanstan periyoda, periyottan ekrana', q: `Uçaklarda elektrik şebekesi ${E2_F} Hz’dir. Periyodu kaç ms’dir? Osiloskop ${E2_DIV} ms/bölme’deyken (ekran 10 bölme) kaç tam periyot görünür?`, steps: [`T = 1 / f = 1 / ${E2_F} s = ${fmt(E2_T, 1)} ms.`, `Ekran genişliği: 10 bölme · ${E2_DIV} ms = ${10 * E2_DIV} ms.`, `Periyot sayısı: ${10 * E2_DIV} / ${fmt(E2_T, 1)} = ${E2_N}.`], result: `T = ${fmt(E2_T, 1)} ms; ekranda ${E2_N} periyot görünür. Yüksek frekans, aynı güç için daha küçük ve hafif trafo demektir; uçaklarda bu yüzden seçilir.`, verify: [E2_N, 4, 0] } },
      { example: { title: 'Örnek 3: iki dirençli devrede akım ve güç', q: `Uygulamadaki devrede kaynak ${E3_RMS} V RMS’ye ayarlansaydı (yine iki adet ${E3_R} Ω seri) RMS akım, her direncin ortalama gücü ve anlık gücün tepesi ne olurdu?`, given: [`V_RMS = ${E3_RMS} V`, `R_toplam = ${2 * E3_R} Ω`], steps: [`RMS değerlerle Ohm yasası DC’deki gibi çalışır: I_RMS = ${E3_RMS} / ${2 * E3_R} = ${fmt(E3_I * 1000, 0)} mA.`, `Her direncin ortalama gücü: P = I² · R = (${fmt(E3_I, 3)})² · ${E3_R} = ${fmt(E3_P)} W.`, `Ortalama güç tepe gücün yarısıydı; anlık güç bir an için ${fmt(2 * E3_P)} W’a çıkar.`], result: `I_RMS = ${fmt(E3_I * 1000, 0)} mA, ortalama güç ${fmt(E3_P)} W, tepe güç ${fmt(2 * E3_P)} W. Direncin ısınmasını ortalama güç belirler. Uygulamadaki ${AC_RMS} V için aynı yolu sen izle.`, verify: [E3_P, 0.09, 0.001] } },
      { h: 'Sık yapılan hatalar ve simülatör notları' },
      { box: 'mistake', text: `Tepe ile RMS’yi karıştırmak. Yalıtım ve dayanma gerilimleri tepe değere göre seçilir: ${AC_RMS} V RMS’lik bir hatta parçalar aslında ${fmt(AC_VP, 1)} V’u görür.` },
      { box: 'mistake', text: '√2 kuralını her dalgaya uygulamak. Vp / √2 yalnızca sinüs için doğrudur; kare dalgada RMS = Vp, üçgen dalgada Vp / √3’tür.' },
      { box: 'mistake', text: 'Multimetreyi DC kademesinde bırakmak. Gerçek bir multimetre DC kademesinde sinüsün ortalamasını, yani 0 V’a yakın bir değer gösterir. Simülatördeki multimetre ise DC kademesinde anlık gerilimi gösterir; sayı sürekli oynar. AC için **V∿** kademesini seç.' },
      { p: 'Simülatördeki AC kaynak ideal bir sinüs üretir ve içinde 0,2 Ω’luk küçük bir direnç vardır; her kablo da 1 mΩ’dur. Bu yüzden 200 Ω yük altında multimetre 12 V’tan çok az düşük okuyabilir. Multimetre son 0,1 saniyenin gerçek RMS değerini hesaplar, yani kare dalgada da doğru okur. Ucuz gerçek multimetrelerin çoğu sinüs varsayar ve bozuk dalgada yanlış gösterir. Şebekedeki harmonik bozulmalar modellenmez.' },
      { box: 'warn', text: 'Şebeke gerilimi öldürücüdür. Bu derste simülasyonda güvenle çalışıyoruz; gerçekte trafo ile düşürülmüş, yalıtılmış düşük gerilimlerle deney yapılır.' },
      { box: 'history', text: '1880’lerde Edison DC’yi, Tesla ve Westinghouse AC’yi savundu (“akımların savaşı”). AC kazandı çünkü trafolarla gerilimi yükseltip uzak mesafelere düşük kayıpla taşımak kolaydı.' },
      { calc: { title: 'AC dönüştürücü', inputs: [{ k: 'r', label: 'RMS', unit: 'V', v: 230 }, { k: 'f', label: 'Frekans', unit: 'Hz', v: 50 }], out: (v) => `Vp = **${(v.r * Math.SQRT2).toFixed(1)} V**, Vpp = ${(2 * v.r * Math.SQRT2).toFixed(1)} V, T = ${(1000 / v.f).toFixed(2)} ms` } },
      { recap: ['AC’de gerilim sinüs biçiminde yön değiştirir; Türkiye’de f = 50 Hz, T = 20 ms.', 'Vp = V_RMS · √2 ve Vpp = 2 · Vp; √2 kuralı yalnızca sinüs içindir.', 'RMS, aynı ısıyı üreten DC gerilimdir; akım ve güç hesapları RMS ile DC gibi yapılır.', 'Etiketlerdeki ve multimetredeki AC değerleri RMS’dir; yalıtım ve dayanma gerilimi tepeye göre seçilir.', `Şebeke (${MAINS} V RMS, tepe ${fmt(MAINS * SQ2, 0)} V) öldürücüdür; deneyler düşük gerilimli, yalıtılmış kaynakla yapılır.`] },
      { check: [
        { q: `Osiloskopta tepe-tepe ${K1_VPP} V olan bir sinüsün RMS değeri kaç V?`, a: `Önce tepe: ${K1_VPP} / 2 = ${K1_VPP / 2} V. RMS = ${K1_VPP / 2} / √2 ≈ ${fmt(K1_RMS)} V.` },
        { q: 'Bir sinüs 8 ms’de bir kendini tekrarlıyor. Frekansı kaç Hz?', a: 'f = 1 / T = 1 / 0,008 s = 125 Hz.' },
        { q: '12 V RMS AC ile aynı direnci aynı sıcaklığa getirmek için kaç voltluk DC gerekir?', a: '12 V. RMS değerin tanımı budur: aynı dirençte aynı ortalama gücü veren DC gerilim.' },
        { q: 'Gerilim sıfırdan geçtiği anda dirençteki anlık güç ne kadardır?', a: 'Sıfır. p = v² / R olduğundan v = 0 iken p = 0; güç her yarım dalgada sıfır ile tepe arasında salınır.' },
        { q: 'Tepe değeri 5 V olan kare dalganın RMS değeri nedir?', a: '5 V. Kare dalgada gerilim hep +5 ya da −5 V’tur; karesi hep 25 olduğundan ortalamanın karekökü yine 5 V’tur.' },
      ] },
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
      { h: 'Neden önemli?' },
      { p: 'Multimetre tek bir sayı verir; sinyalin biçimini, frekansını ya da üstündeki paraziti göstermez. Bir Arduino’nun PWM çıkışını gerçek bir multimetre ortalama bir değer olarak okur, oysa o çıkış 0 ile 5 V arasında hızla gidip gelen bir kare dalgadır. Hırıldayan bir ses devresini, titreyen bir motor sürücüsünü ya da bozuk bir haberleşme hattını anlamak için gerilimi zamanla izlemen gerekir. Bu işin aleti osiloskop, ona test sinyali veren alet de sinyal jeneratörüdür.' },
      { h: 'Osiloskop ekranı' },
      { p: 'Osiloskop gerilimi **dikey**, zamanı **yatay** eksende çizer. Ekran ızgaralara (bölme) ayrılmıştır. Ayarlar bir bölmenin ne kadar zamanı/gerilimi temsil ettiğini belirler.' },
      { p: 'Ayar düğmeleri sinyali değiştirmez, yalnızca ekrandaki ölçeği değiştirir. Zaman/bölme’yi küçültmek zamanı büyüteçle açmak gibidir; V/bölme’yi küçültmek dalgayı dikeyde büyütür. Osiloskobun **GND klipsi** ölçümün referans noktasıdır: ekrandaki her gerilim o noktaya göredir. İki kanalın toprağı ortaktır, yani iki kanal aynı referansa göre ölçer.' },
      { formula: 'Periyot = (bir dalganın kapladığı bölme) × (zaman/bölme)        Gerilim = (bölme) × (V/bölme)', where: 'f = 1 / T. Örnek: bir dalga 4 bölme, 0,5 ms/bölme → T = 2 ms → f = 500 Hz.' },
      { fig: sketch(`${Array.from({ length: 11 }, (_, i) => `<line x1="${30 + i * 30}" y1="20" x2="${30 + i * 30}" y2="160" class="fig-grid"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<line x1="30" y1="${20 + i * 20}" x2="330" y2="${20 + i * 20}" class="fig-grid"/>`).join('')}<path d="${Array.from({ length: 301 }, (_, i) => `${i ? 'L' : 'M'}${30 + i} ${90 - 55 * Math.sin((2 * Math.PI * i) / 120)}`).join(' ')}" class="fig-line" style="stroke:#22c55e"/>${sym.text(90, 175, '← 1 periyot = 4 bölme →', 'sk-t')}`, 360, 185), caption: 'Bir sinüs periyodu 4 bölme kaplıyor.' },
      { table: { head: ['Ayar', 'Ne yapar?', 'Nasıl seçilir?'], rows: [['Zaman / bölme', 'Bir yatay karenin süresi', 'Ekranda 2–3 periyot görünsün'], ['V / bölme (CH1, CH2)', 'Bir dikey karenin gerilimi', 'Dalga ekranın yarısından fazlasını kaplasın ama taşmasın'], ['Prob ×1 / ×10', 'Ölçülen noktaya 1 MΩ ya da 10 MΩ yük bağlar', 'Yüksek dirençli devrelerde ×10'], ['GND klipsi', 'Ölçümün referansı', 'Devrenin eksi ucuna / toprağına']] } },
      { h: 'Sinyal jeneratörü' },
      { p: 'Sinyal jeneratörü ayarlanabilir frekans, genlik ve biçimde gerilim üretir: **sinüs, kare, üçgen, testere**. **DC kayma (offset)** dalgayı yukarı/aşağı kaydırır: örneğin 0–5 V arası bir kare dalga (dijital saat sinyali) için genlik 2,5 V, kayma 2,5 V seçilir.' },
      { p: `Jeneratörün **genlik** ayarı tepe değerdir (Vp), tepe-tepe değil. Ayrıca jeneratörün içinde ${FG_R} Ω’luk bir **çıkış direnci** vardır: yük akım çektikçe bu dirençte gerilim düşer ve uçlardaki genlik ayarladığından biraz küçük olur. Bu bir gerilim bölücüdür; yük direnci ${FG_R} Ω’un çok üstündeyse fark küçük kalır.` },
      { fig: plot({ series: [{ fn: (t) => (Math.sin(Math.PI * t) >= 0 ? 2.5 : -2.5), label: 'kayma 0 V', dash: true, n: 400 }, { fn: (t) => (Math.sin(Math.PI * t) >= 0 ? 5 : 0), label: 'kayma 2,5 V', n: 400 }], x0: 0, x1: 4, y0: -3, y1: 6, xlabel: 'Zaman (ms)', ylabel: 'Gerilim (V)' }), caption: '500 Hz, 2,5 V genlikli kare dalga: kaymasızken −2,5 ile +2,5 V arasında, 2,5 V kaymayla 0 ile 5 V arasında salınır. Biçim ve frekans değişmez.' },
      { table: { head: ['Dalga', 'Nerede görülür?'], rows: [['Sinüs', 'Şebeke, ses tonu, radyo'], ['Kare', 'Dijital saat, PWM, 555 çıkışı'], ['Üçgen', 'Fonksiyon üreteçleri, PWM karşılaştırma'], ['Testere', 'Tarama devreleri, eski TV’ler']] } },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: ekrandan frekans ve genlik', q: `Osiloskop ${S1_TDIV} ms/bölme ve ${fmt(S1_VDIV, 1)} V/bölme’de. Bir sinüs periyodu yatayda ${fmt(S1_DX, 1)} bölme, tepe-tepe yüksekliği dikeyde ${S1_DY} bölme. Frekans, Vpp, Vp ve RMS nedir?`, steps: [`Periyot: T = ${fmt(S1_DX, 1)} · ${S1_TDIV} ms = ${S1_T} ms. Frekans: f = 1 / ${S1_T} ms = ${S1_F} Hz.`, `Tepe-tepe: Vpp = ${S1_DY} · ${fmt(S1_VDIV, 1)} V = ${S1_VPP} V.`, `Tepe: Vp = Vpp / 2 = ${fmt(S1_VPP / 2, 1)} V. RMS = ${fmt(S1_VPP / 2, 1)} / √2 ≈ ${fmt(S1_VPP / 2 / SQ2)} V.`], result: `f = ${S1_F} Hz, Vpp = ${S1_VPP} V, Vp = ${fmt(S1_VPP / 2, 1)} V, RMS ≈ ${fmt(S1_VPP / 2 / SQ2)} V.`, verify: [S1_F, 200, 0] } },
      { example: { title: 'Örnek 2: doğru zaman/bölme’yi seçmek', q: `${S2_F} Hz’lik bir sinyalde ekranda 2–3 periyot görmek istiyorsun. ${S2_OPTS.map((o) => fmt(o, o < 1 ? 1 : 0)).join(' / ')} ms/bölme seçeneklerinden hangisini seçersin?`, steps: [`Periyot: T = 1 / ${S2_F} s ≈ ${fmt(S2_T)} ms.`, `Ekran 10 bölme olduğu için görünen periyot sayısı 10 · ayar / T’dir: ${S2_OPTS.map((o) => `${fmt(o, o < 1 ? 1 : 0)} ms → ${fmt((10 * o) / S2_T, 1)}`).join('; ')}.`, '2–3 aralığına giren tek seçenek 1 ms/bölme.'], result: `1 ms/bölme: ekranda ${fmt(S2_N, 0)} periyot. Daha büyük ayarda dalgalar sıkışır, daha küçükte bir periyot bile sığmaz.`, verify: [S2_N, 3, 0.001] } },
      { example: { title: 'Örnek 3: jeneratörün çıkış direnci', q: `Uygulamadaki jeneratör ${FG_A} V genlikli sinüs veriyor. Çıkışa 1 kΩ yerine ${S3_RL} Ω bağlansaydı, osiloskop çıkış uçlarında hangi tepe gerilimini görürdü?`, given: [`Genlik (iç gerilim) = ${FG_A} V`, `Çıkış direnci = ${FG_R} Ω`, `Yük = ${S3_RL} Ω`], steps: [`İç direnç ile yük seri bir gerilim bölücü kurar: Vp = ${FG_A} · ${S3_RL} / (${S3_RL} + ${FG_R}).`, `Vp = ${FG_A} · ${fmt(S3_RL / (S3_RL + FG_R), 3)} ≈ ${fmt(S3_VP)} V; tepe-tepe ≈ ${fmt(2 * S3_VP)} V.`, `Ayarlanan genliğin yalnızca %${fmt((S3_RL / (S3_RL + FG_R)) * 100, 0)}’i yüke ulaşıyor.`], result: `Ekranda ≈ ${fmt(S3_VP)} V tepe görülür. Uygulamadaki 1 kΩ yük için aynı bölücüyü kurarsan ekranda neden tam ${2 * FG_A} V değil biraz daha az okuduğunu anlarsın.`, verify: [S3_VP, 1.63, 0.005] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Genliği tepe-tepe sanmak. Jeneratörde 3 V genlik, ekranda 6 V yükseklik (Vpp) demektir.' },
      { box: 'mistake', text: 'Periyodu rastgele iki noktadan ölçmek. Dalganın aynı yönde aynı düzeyden geçtiği iki ardışık anı seç: örneğin sıfırı aşağıdan yukarı kestiği iki an. Tepe-tepe için en alt ve en üst noktayı aynı periyottan al.' },
      { box: 'mistake', text: 'GND klipsini rastgele bir yere takmak. Gerçek masaüstü osiloskopların toprak klipsi çoğunlukla şebeke toprağına bağlıdır; şebekeye bağlı bir devrede yanlış noktaya takılırsa kısa devre yapar. Simülatördeki osiloskobun GND ucu yalnızca kendi kanallarının referansıdır, şebeke toprağına bağlı değildir; bu tehlike burada modellenmez.' },
      { p: 'Simülatörde osiloskop her kanalda ölçülen noktaya 1 MΩ (×10 probta 10 MΩ) yük bağlar. Gerçekte buna prob kablosunun kapasitesi de eklenir ve yüksek frekanslarda ölçümü bozar; bu kapasite modellenmez.' },
      { box: 'tip', text: 'Bu simülasyonda osiloskobu seçince sağ panelde büyük ekran açılır. Zaman/bölme ayarını, ekranda 2–3 periyot görecek şekilde seç.' },
      { recap: ['Osiloskop gerilimi dikeyde, zamanı yatayda çizer; ayarlar yalnızca ölçeği değiştirir.', 'T = bölme sayısı × zaman/bölme, f = 1 / T; Vpp = bölme sayısı × V/bölme.', 'Zaman/bölme ekranda 2–3 periyot, V/bölme ekranı dolduracak ama taşırmayacak şekilde seçilir.', `Jeneratörün genlik ayarı tepe değerdir; ${FG_R} Ω çıkış direnci yük altında genliği biraz düşürür.`, 'DC kayma dalgayı biçimini bozmadan yukarı ya da aşağı taşır; GND klipsi ölçümün referansıdır.'] },
      { check: [
        { q: '0,5 ms/bölme’de bir periyot 8 bölme kaplıyor. Frekans kaç Hz?', a: 'T = 8 · 0,5 ms = 4 ms, f = 1 / 0,004 s = 250 Hz.' },
        { q: 'Ekrandaki dalganın tepeleri ekranın dışına taşıyor. Hangi ayarı nasıl değiştirirsin?', a: 'Taşan kanalın V/bölme değerini büyütürsün; aynı gerilim daha az bölme tutar ve ekrana sığar.' },
        { q: 'Genliği 1 V, DC kayması −1 V olan sinüs hangi aralıkta salınır?', a: '−2 V ile 0 V arasında: kayma, ±1 V’luk salınımın merkezini −1 V’a taşır.' },
        { q: '1 kHz kare dalganın görev oranı %25. Bir periyotta çıkış ne kadar süre yüksektir?', a: 'Periyot 1 ms; bunun %25’i, yani 0,25 ms yüksek, 0,75 ms düşüktür.' },
        { q: 'Yüksek dirençli bir devrede neden ×10 prob tercih edilir?', a: 'Ölçülen noktaya 1 MΩ yerine 10 MΩ bağlar; devreden on kat daha az akım çekerek ölçtüğü gerilimi daha az bozar.' },
      ] },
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
      { kind: 'measure', text: 'Tepe-tepe gerilimi (Vpp) ekrandan oku ve yaz.', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 1), tol: 0.06, why: 'Genlik 2 V tepe → Vpp ≈ 4 V: 1 V/bölme’de yaklaşık 4 bölme. Jeneratörün 50 Ω çıkış direnci yüzünden ekranda biraz daha az (≈ 3,8 V) görürsün.' },
      { text: 'Jeneratörü seç ve dalgayı **kare** yap.', check: (x) => first(x, 'funcgen')?.props.waveform === 'square', why: 'Kare dalga iki seviye arasında anında geçer: dijital sinyallerin temeli.' },
      { text: 'Şimdi **DC kaymayı 2 V** yap: dalga yaklaşık 0 V ile 4 V arasında salınmalı.', check: (x) => Math.abs((first(x, 'funcgen')?.props.offset ?? 0) - 2) < 0.05, why: 'Kayma tüm dalgayı yukarı taşıdı. 0–4 V kare dalga, bir mantık devresine saat sinyali olarak verilebilir.' },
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
      { h: 'Neden önemli?' },
      { p: 'Modemini ya da Arduino’nu prize taktığında bir adaptör 230 V AC’yi birkaç voltluk DC’ye çevirir. Elektronik DC ister, şebeke AC verir. Bu ders o çeviriyi basamak basamak açıyor.' },
      { h: 'Adaptörün içinde ne var?' },
      { steps: ['**Trafo:** 230 V AC’yi 12 V AC’ye düşürür (ve şebekeden yalıtır).', '**Köprü doğrultucu:** 4 diyotla AC’nin eksi yarım dalgalarını ters çevirir.', '**Filtre kondansatörü:** tepeler arasında dolup boşalarak gerilimi düzleştirir.', '(İsteğe bağlı) **Regülatör:** kalan dalgalanmayı da temizleyip sabit DC verir.'] },
      { fig: PSU_FIG, caption: 'Basit DC güç kaynağı: trafo, köprü doğrultucu, filtre kondansatörü ve yük (uygulamadaki değerlerle).' },
      { h: 'Trafo: sarım oranı' },
      { p: '**Trafo** (transformatör), aynı demir çekirdeğe sarılmış iki bobindir. **Primer** sargıdaki AC akım çekirdekte yön değiştiren bir manyetik akı oluşturur; bu akı **sekonder** sargının her turunda aynı gerilimi indükler, yani gerilim tur sayısıyla orantılıdır. Güç (kayıplar dışında) korunduğu için gerilim düşerken akım aynı oranda büyür. Gerilim yalnızca akı değişirken indüklenir; trafo bu yüzden DC’de çalışmaz. Sargılar arasında tel bağlantısı olmadığından çıkış şebekeden **yalıtılmıştır**.' },
      { formula: 'V_s / V_p = N_s / N_p        V_DC ≈ V_p(ikincil) − 2 · 0,7 V', where: 'Köprüde akım her yarım dalgada iki diyottan geçer: ~1,4 V kayıp.' },
      { h: 'Doğrultma ve filtre' },
      { p: '**Diyot** akımı yalnızca bir yönde geçirir ve iletimde yaklaşık 0,7 V düşürür. Köprüde dört diyot öyle dizilir ki her yarım dalgada ikisi iletir ve akım yükten hep aynı yönde geçer. Çıkış artık yön değiştirmez ama 0 ile tepe arasında atar (tam dalga doğrultma). Her yarım dalga bir tepe verdiği için atım frekansı 2f = 100 Hz’dir.' },
      { table: { head: ['Yarım dalga', 'İleten diyotlar', 'Akımın yolu'], rows: [['~1 ucu pozitif', 'D1 ve D4', '~1 → D1 → + → yük → − → D4 → ~2'], ['~2 ucu pozitif', 'D2 ve D3', '~2 → D2 → + → yük → − → D3 → ~1']] } },
      { p: '**Filtre kondansatörü** tepe anında neredeyse tepe değere dolar. Gerilim düşmeye başlayınca diyotlar kesime gider; yükü kondansatör besler ve yavaşça boşalır, sonraki tepe onu yeniden doldurur. Geriye kalan küçük testere dişine **dalgalanma** (ripple) denir.' },
      { fig: plot({ series: [{ fn: (t) => Math.abs(16.97 * Math.sin(2 * Math.PI * 50 * t / 1000)) - 1.4, label: 'doğrultulmuş (filtresiz)', color: '#f59e0b', dash: true }, { pts: (() => { const p = []; let v = 15.5; for (let i = 0; i <= 400; i++) { const t = (i / 400) * 40; const s = Math.abs(16.97 * Math.sin(2 * Math.PI * 50 * t / 1000)) - 1.4; v = Math.max(s, v - (0.03 / 470e-6) * (0.1 / 1000)); p.push([t, v]); } return p; })(), label: 'filtreli (470 µF)' }], x0: 0, x1: 40, y0: 0, y1: 18, xlabel: 'Zaman (ms)', ylabel: 'Gerilim (V)' }), caption: 'Kondansatör, tepeler arasında yükü besleyerek gerilimi düzleştirir.' },
      { formula: 'ΔV ≈ I_yük / (2 · f · C)', where: 'Tam dalga doğrultmada dalgalanma frekansı 2f = 100 Hz. Büyük C veya küçük yük akımı → az dalgalanma.' },
      { p: 'Formülün kaynağı: sabit I akımı çekilen kondansatörün gerilimi Δt sürede ΔV = I · Δt / C düşer. Tam dalgada iki tepe arası Δt = 1 / (2f) = 10 ms’dir; yerine koyunca ΔV = I / (2fC) çıkar. Kondansatör 10 ms’nin bir kısmında yeniden dolduğu için formül dalgalanmayı biraz büyük tahmin eder (güvenli taraf); simülatörde ölçtüğün değer de biraz küçük çıkar.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: trafo oranı ve akımlar', q: `Bir trafo “230 V → 6 V” konumunda (Ns/Np = ${fmt(TR_K, 4)}). Sekonder gerilimi kaç V RMS’dir? Sekonderden ${fmt(TR_IS, 1)} A çekilirse primer kaç mA çeker (kayıpları ihmal et)?`, steps: [`V_s = V_p · Ns/Np = ${MAINS} · ${fmt(TR_K, 4)} ≈ ${fmt(TR_VS)} V.`, `Güç korunur, akım ters oranda değişir: I_p = I_s · Ns/Np = ${fmt(TR_IS, 1)} · ${fmt(TR_K, 4)} ≈ ${fmt(TR_IP * 1000, 1)} mA.`, `Kontrol: iki tarafta da güç ≈ ${fmt(TR_VS * TR_IS, 1)} W.`], result: `Sekonder ≈ ${fmt(TR_VS)} V RMS; primer yalnızca ≈ ${fmt(TR_IP * 1000, 1)} mA çeker.`, verify: [TR_VS, 6, 0.01] } },
      { example: { title: 'Örnek 2: aynı devre 6 V’luk trafoyla', q: `Uygulamadaki devrede trafo “230 V → 6 V” konumuna alınsaydı ve yalnızca 1 kΩ yük bağlı olsaydı (LED yok), kondansatör kaç volta dolar, yük kaç mA çeker, dalgalanma ne olurdu?`, given: ['V_s = 6 V RMS', `Diyot başına ≈ ${fmt(VD, 1)} V`, `C = ${CAP_UF} µF`, `f = ${AC_F} Hz`], steps: [`Sekonder tepesi: 6 · √2 ≈ ${fmt(R6_VP)} V.`, `İki diyot kaybı: V_DC ≈ ${fmt(R6_VP)} − ${fmt(2 * VD, 1)} ≈ ${fmt(R6_VDC)} V.`, `Yük akımı: I ≈ ${fmt(R6_VDC)} V / 1 kΩ ≈ ${fmt(R6_I * 1000, 1)} mA.`, `Dalgalanma: ΔV ≈ ${fmt(R6_I, 4)} / (2 · ${AC_F} · ${fmt(CAP_UF * 1e-6, 5)}) ≈ ${fmt(R6_DV)} V.`], result: `Kondansatör ≈ ${fmt(R6_VDC, 1)} V’a dolar, yük ≈ ${fmt(R6_I * 1000, 1)} mA çeker, dalgalanma ≈ ${fmt(R6_DV)} V (tepe-tepe). Uygulamadaki 12 V’luk trafo için aynı adımları sen uygula.`, verify: [R6_DV, 0.151, 0.01] } },
      { example: { title: 'Örnek 3: kondansatör seçmek', q: `Bir devre ${fmt(C3_I * 1000, 0)} mA çekecek ve dalgalanma en çok ${C3_DV} V olsun isteniyor. Köprü doğrultucuyla en az kaç µF gerekir? Tek diyotlu yarım dalga doğrultmada ne olurdu?`, given: [`I = ${fmt(C3_I, 1)} A`, `ΔV ≤ ${C3_DV} V`, `f = ${AC_F} Hz`], steps: [`Formülü C için çöz: C ≥ I / (2f · ΔV) = ${fmt(C3_I, 1)} / (${2 * AC_F} · ${C3_DV}) = ${fmt(C3_UF / 1e6, 3)} F = ${fmt(C3_UF, 0)} µF.`, `Yarım dalgada tepeler 20 ms arayla gelir, Δt iki katına çıkar: C ≥ I / (f · ΔV) = ${fmt(2 * C3_UF, 0)} µF.`, 'Dayanma gerilimi tepe değerin rahatça üstünde seçilir.'], result: `Köprüyle en az ${fmt(C3_UF, 0)} µF, yarım dalgada ${fmt(2 * C3_UF, 0)} µF gerekir. Tam dalga aynı işi yarı kapasiteyle görür.`, verify: [C3_UF, 1000, 0.001] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Filtre çıkışını trafonun RMS değeriyle karıştırmak. 12 V’luk trafodan filtreden sonra 12 V değil, tepe eksi diyot kayıpları kadar, daha yüksek bir DC alırsın.' },
      { box: 'mistake', text: 'Elektrolitik kondansatörü ters takmak ya da dayanma gerilimini tepe değerin altında seçmek. Bu kondansatör kutupludur: simülatörde de gerçekte de patlar. Uygulamadakinin 25 V’luk olması bu yüzdendir.' },
      { p: 'Simülatördeki trafo; ideal bir trafo, primerde 0,5 Ω ve sekonderde 0,2 Ω seri direnç ile 2 H’lik mıknatıslanma endüktansından oluşur. Çekirdek doyması, ısınma ve kaçak akı modellenmez. Köprü diyotlarının düşümü akıma bağlıdır. Uygulamada osiloskobun GND klipsi çıkışın eksi ucunda olduğundan CH2 trafo ucunu bu noktaya göre gösterir: negatif yarım dalgada köprü diyodu iletir ve iz yaklaşık −0,7 V’ta kırpılır.' },
      { box: 'warn', text: 'Trafonun primer tarafı şebeke gerilimindedir. Gerçek bir adaptörü açıp içine dokunma; büyük kondansatörler fiş çekildikten sonra bile yüklü kalabilir. Deneyleri kapalı kutulu, düşük gerilimli trafolarla yap.' },
      { box: 'life', text: 'Eski tip ağır adaptörler tam da bu devredir. Modern telefon şarj cihazları ise anahtarlamalı (SMPS) devrelerle çok daha küçük ve verimlidir.' },
      { calc: { title: 'Dalgalanma hesabı', inputs: [{ k: 'i', label: 'Yük akımı', unit: 'mA', v: 30 }, { k: 'c', label: 'C', unit: 'µF', v: 470 }], out: (v) => `ΔV ≈ **${(v.i / 1000 / (100 * v.c * 1e-6)).toFixed(2)} V** (tepe-tepe)` } },
      { recap: ['Trafo: Vs / Vp = Ns / Np; akım ters oranda değişir, DC’de çalışmaz ve şebekeden yalıtır.', 'Köprüde her yarım dalgada iki diyot iletir: çıkış tek yönlü, 100 Hz atımlı, ~1,4 V kayıplıdır.', 'Filtre kondansatörü tepeye dolar: V_DC ≈ Vp − 1,4 V (RMS değil).', 'Dalgalanma ΔV ≈ I / (2fC): yük akımıyla artar, kapasiteyle azalır.', 'Elektrolitik kondansatör doğru kutupla ve tepe değerin üstünde bir dayanma gerilimiyle seçilir.'] },
      { check: [
        { q: '24 V RMS’lik bir trafo köprü ve filtre kondansatörüyle yaklaşık kaç V DC verir?', a: `24 · √2 − 1,4 ≈ ${fmt(K3_VDC, 1)} V. Filtre tepe değere dolar, RMS’ye değil.` },
        { q: 'Trafonun primerine 12 V’luk bir DC pil bağlarsan sekonderde kalıcı bir gerilim görür müsün?', a: 'Hayır. Sabit akım sabit akı yaratır, gerilim indüklemez; primer yalnızca tel direnci gibi davranıp büyük akım çeker.' },
        { q: 'Köprüdeki diyotlardan biri kopsa (açık devre) çıkış nasıl değişir?', a: 'Yarım dalga doğrultucuya döner: tepeler 20 ms arayla gelir, dalgalanma yaklaşık iki katına çıkar.' },
        { q: 'Yük akımı iki katına çıkarsa dalgalanma ne olur?', a: 'ΔV ≈ I / (2fC) olduğundan o da yaklaşık iki katına çıkar.' },
        { q: 'Tam dalga doğrultmada dalgalanmanın frekansı neden 100 Hz’dir?', a: 'Her yarım dalga kondansatörü bir kez doldurur; 50 Hz’de saniyede 100 yarım dalga var.' },
      ] },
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
      { h: 'Neden önemli?' },
      { p: 'Müzik setinin bas ve tiz düğmeleri, titreyen bir sensör okumasını sakinleştiren devre, PWM’den analog gerilim elde etmek: hepsinde aynı fikir var. Bir sinyalin bazı frekanslarını geçirip bazılarını zayıflatmak. Bunun en basit yolu bir direnç ve bir kondansatördür.' },
      { h: 'Kondansatörün AC direnci: reaktans' },
      { p: '**Reaktans** (X_C), kondansatörün AC’ye gösterdiği zorluktur. Birimi ohm’dur ama direnç gibi ısı üretmez. Kondansatör plakalarında yük biriktirerek çalışır: frekans yüksekse her yarım periyot çok kısadır, plakalarda az yük birikir, gerilim fazla yükselemez ve akım kolayca gidip gelir. Frekans düştükçe plakalar dolmaya vakit bulur ve akıma karşı koyar; DC’de (f = 0) reaktans sonsuzdur.' },
      { formula: 'X_C = 1 / (2π · f · C)', where: 'Düşük frekansta X_C çok büyük (açık devre gibi), yüksek frekansta küçük (kısa devre gibi).' },
      { box: 'note', title: 'Benzetme', text: 'Kondansatörü esnek bir zarla kapatılmış boruya benzetebilirsin: su zardan geçemez ama zarı ileri geri itebilir. Tek yönlü sürekli itişte zar gerilir ve akış durur; hızlı ileri geri itişte zar az gerilir, su rahatça salınır. Benzetme şurada bozulur: gerçek bir zar sonunda yırtılır ya da sızdırır; ideal kondansatör ise DC’yi hiç geçirmez.' },
      { h: 'Alçak geçiren RC filtre' },
      { fig: RC_FIG, caption: 'Alçak geçiren RC filtre: R seri, C çıkışa paralel. Çıkış, C’nin uçlarından alınır.' },
      { p: 'Seri R, çıkışa paralel C. Düşük frekanslarda C açık devre gibidir, sinyal olduğu gibi geçer. Yüksek frekanslarda C sinyali toprağa kısa devre eder, çıkış küçülür. Bu bir frekansa bağlı **gerilim bölücüdür**.' },
      { p: 'Formülün kaynağı: R ile C’deki gerilimler aynı anda tepe yapmaz, aralarında 90° faz farkı vardır. **Faz**, bir dalganın diğerine göre ne kadar önde ya da geride olduğudur. Bu yüzden toplam engel düz toplanmaz, dik üçgenin hipotenüsü gibi bulunur: Z = √(R² + X_C²). Çıkış C üzerindeki pay olduğundan Vç / Vg = X_C / √(R² + X_C²). Pay ve paydayı X_C’ye bölersen 1 / √(1 + (R / X_C)²) kalır. R / X_C = 2πfRC = f / f_c olduğundan aşağıdaki formül çıkar. f = f_c’de R = X_C olur: kesim frekansı, direnç ile reaktansın eşitlendiği frekanstır.' },
      { formula: 'f_c = 1 / (2π · R · C)        |Vç/Vg| = 1 / √(1 + (f/f_c)²)', where: 'Kesim frekansında çıkış girişin 0,707’sidir = −3 dB. Üstünde her 10 kat frekansta 10 kat (−20 dB) azalır.' },
      { table: { head: ['f / f_c', 'Vç / Vg', 'Kazanç (dB)', 'Faz'], rows: RC_ROWS } },
      { fig: plot({ series: [{ pts: Array.from({ length: 121 }, (_, i) => { const f = 10 ** (1 + i / 30); return [Math.log10(f), 20 * Math.log10(1 / Math.sqrt(1 + (f / 1591) ** 2))]; }), label: 'Kazanç (dB)' }], x0: 1, x1: 5, y0: -45, y1: 3, xlabel: 'log₁₀ f (1 = 10 Hz … 5 = 100 kHz)', ylabel: 'dB', vlines: [{ x: Math.log10(1591), label: 'fc ≈ 1,6 kHz' }], hlines: [{ y: -3, label: '−3 dB' }] }), caption: 'R = 1 kΩ, C = 0,1 µF alçak geçiren filtrenin Bode genlik grafiği.' },
      { formula: 'Kazanç (dB) = 20 · log₁₀(Vç / Vg)', where: '−3 dB ≈ 0,707 · −6 dB ≈ 0,5 · −20 dB = 0,1' },
      { p: '**Desibel** (dB), oranları logaritmik ölçen bir birimdir. Kazancı dB ile yazmak, 1000 kat farklı değerleri aynı grafikte göstermeye ve art arda bağlı katların kazançlarını çarpmak yerine toplamaya yarar. **Bode grafiği** de bu yüzden frekansı logaritmik eksende, kazancı dB olarak çizer.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: reaktans frekansla nasıl değişir?', q: 'Bir 1 µF kondansatörün reaktansı 50 Hz’de ve 5 kHz’de kaç ohm’dur?', given: ['C = 1 µF = 10⁻⁶ F'], steps: [`50 Hz: X_C = 1 / (2π · 50 · 10⁻⁶) ≈ ${fmt(XC50, 0)} Ω.`, `5 kHz: X_C = 1 / (2π · 5000 · 10⁻⁶) ≈ ${fmt(XC5K, 1)} Ω.`, 'Frekans 100 kat arttı, reaktans 100 kat azaldı: ters orantı.'], result: `≈ ${fmt(XC50, 0)} Ω ve ≈ ${fmt(XC5K, 1)} Ω. Aynı kondansatör şebeke frekansına karşı koyar, ses frekanslarını rahatça geçirir.`, verify: [XC50, 3183, 0.001] } },
      { example: { title: 'Örnek 2: kesim frekansı ve 1 kHz’deki zayıflama', q: `R = ${fmt(F2_R / 1000, 1)} kΩ ve C = ${F2_C * 1e9} nF ile kurulan alçak geçiren filtrenin kesim frekansı nedir? ${F2_F / 1000} kHz’de Vç / Vg ve kazanç kaç dB olur?`, given: [`R = ${F2_R} Ω`, `C = ${F2_C * 1e9} nF`], steps: [`RC = ${F2_R} Ω · ${F2_C * 1e9} nF = ${fmt(F2_R * F2_C * 1e6, 0)} µs.`, `f_c = 1 / (2π · RC) ≈ ${fmt(F2_FC, 0)} Hz.`, `f / f_c = ${F2_F} / ${fmt(F2_FC, 0)} ≈ ${fmt(F2_F / F2_FC, 3)}. Oran = 1 / √(1 + ${fmt((F2_F / F2_FC) ** 2, 3)}) ≈ ${fmt(F2_G, 3)}.`, `Kazanç = 20 · log₁₀(${fmt(F2_G, 3)}) ≈ ${fmtS(20 * Math.log10(F2_G), 2)} dB.`], result: `f_c ≈ ${fmt(F2_FC, 0)} Hz; ${F2_F / 1000} kHz neredeyse kayıpsız geçer (≈ ${fmtS(20 * Math.log10(F2_G), 1)} dB).`, verify: [F2_FC, 3386, 0.001] } },
      { example: { title: 'Örnek 3: uygulamadaki filtre 3 kHz’de', q: `Uygulamadaki filtre (${F3_R / 1000} kΩ ve ${fmt(F3_C * 1e6, 1)} µF) 2 Vpp, ${F3_F / 1000} kHz sinüsle beslenseydi çıkış kaç Vpp olurdu ve faz ne kadar geride kalırdı? (Jeneratörün ${FG_R} Ω’unu ihmal et.)`, given: [`R = ${F3_R} Ω`, `C = ${fmt(F3_C * 1e6, 1)} µF`, `f = ${F3_F} Hz`], steps: [`Reaktans: X_C = 1 / (2π · ${F3_F} · 10⁻⁷) ≈ ${fmt(F3_XC, 1)} Ω.`, `Toplam engel: Z = √(${F3_R}² + ${fmt(F3_XC, 1)}²) ≈ ${fmt(F3_Z, 0)} Ω.`, `Oran: ${fmt(F3_XC, 1)} / ${fmt(F3_Z, 0)} ≈ ${fmt(F3_G, 3)}; çıkış ≈ 2 · ${fmt(F3_G, 3)} ≈ ${fmt(2 * F3_G)} Vpp (${fmtS(20 * Math.log10(F3_G), 1)} dB).`, `Faz gecikmesi: arctan(R / X_C) = arctan(${fmt(F3_R / F3_XC)}) ≈ ${fmt(F3_PH, 0)}°.`], result: `Çıkış ≈ ${fmt(2 * F3_G)} Vpp ve ≈ ${fmt(F3_PH, 0)}° geride. Kesim frekansını bilmeden yalnızca reaktansla hesaplayabildin; uygulamada aynı yolu 1 kHz için izleyebilirsin.`, verify: [F3_G, 0.469, 0.005] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'R ve C üzerindeki gerilimleri düz toplamak. f_c’de ikisinin de üzerinde girişin 0,707’si kadar gerilim vardır; toplamları 1’i aşıyor gibi görünür ama 90° faz farkı yüzünden çelişki yoktur.' },
      { box: 'mistake', text: 'dB’de 10 ile 20’yi karıştırmak. Gerilim oranı için 20 · log₁₀, güç oranı için 10 · log₁₀ kullanılır. −3 dB gerilimde 0,707, güçte 0,5 demektir.' },
      { box: 'mistake', text: 'Kesim frekansını “sinyalin kesildiği yer” sanmak. f_c’de çıkış hâlâ girişin %70’i kadardır; zayıflama yumuşak bir eğriyle artar.' },
      { p: `Simülatörde sinyal jeneratörünün ${FG_R} Ω çıkış direnci R’ye seri eklenir; bu yüzden ölçtüğün çıkış hesaptan biraz küçük, kesim frekansı biraz aşağıda çıkabilir. Osiloskop girişi 1 MΩ olduğundan çıkışı neredeyse hiç yüklemez. Gerçek bir filtreye sonraki katın giriş direnci bağlanırsa o direnç C’ye paralel girer ve kazancı düşürür.` },
      { box: 'life', text: 'Hoparlör ayırıcıları (bas/tiz), ses kartlarındaki gürültü filtreleri, sensör okumalarındaki parazit temizliği ve Arduino’da PWM’i analog gerilime çevirmek: hepsi RC filtredir.' },
      { calc: { title: 'Kesim frekansı', inputs: [{ k: 'r', label: 'R', unit: 'kΩ', v: 1 }, { k: 'c', label: 'C', unit: 'µF', v: 0.1 }], out: (v) => `fc = **${(1 / (2 * Math.PI * v.r * 1000 * v.c * 1e-6)).toFixed(1)} Hz**` } },
      { recap: ['X_C = 1 / (2πfC): frekans arttıkça kondansatör daha kolay geçirir; DC’de açık devredir.', 'Seri R ve çıkışa paralel C alçak geçiren filtredir; f_c = 1 / (2πRC), burada R = X_C olur.', 'f_c’de çıkış 0,707 (−3 dB) ve 45° geride; f_c’nin çok üstünde her on katta −20 dB.', 'R ve C gerilimleri 90° faz farkıyla toplanır: Z = √(R² + X_C²).', 'Kazanç (dB) = 20 · log₁₀(Vç / Vg); Bode grafiği kazancı ve fazı logaritmik frekansa göre çizer.'] },
      { check: [
        { q: 'Bir kondansatörün reaktansı 1 kHz’de 800 Ω. 4 kHz’de kaç ohm olur?', a: 'Reaktans frekansla ters orantılıdır: 800 / 4 = 200 Ω.' },
        { q: 'Alçak geçiren filtrede f = f_c / 10 iken Vç / Vg yaklaşık kaçtır?', a: `1 / √(1 + 0,01) ≈ ${fmt(1 / Math.sqrt(1.01), 3)}: sinyal neredeyse hiç zayıflamaz (≈ 0 dB).` },
        { q: 'Filtredeki R’yi iki katına çıkarırsan kesim frekansı ne olur?', a: 'f_c = 1 / (2πRC) olduğundan yarıya iner.' },
        { q: '−6 dB yaklaşık hangi gerilim oranına karşılık gelir?', a: '≈ 0,5: 20 · log₁₀(0,5) ≈ −6 dB.' },
        { q: 'Kesim frekansında R üzerindeki gerilim girişin kaçta kaçıdır?', a: '≈ 0,707: f_c’de R = X_C olduğundan gerilim ikisine eşit paylaşılır; faz farkı yüzünden her biri girişin 1/√2’si kadardır.' },
      ] },
    ],
    setup() {
      return preset('Bode: RC alçak geçiren filtre');
    },
    setupText: 'Hazır proje: jeneratör (**1 kHz sinüs, 1 V**) → **1 kΩ** → **0,1 µF** → GND. Osiloskop: CH1 giriş, CH2 çıkış.',
    steps: [
      { kind: 'calc', text: 'Kesim frekansını hesapla.', unit: 'Hz', answer: 1 / (2 * Math.PI * 1000 * 1e-7), tol: 0.02, why: '1 / (2π × 1000 × 0,0000001) ≈ 1592 Hz.' },
      { kind: 'measure', text: '1 kHz’de çıkışın (CH2) tepe-tepe gerilimini yaz.', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 2), tol: 0.07, why: 'f < fc olduğu için sinyal az zayıflar: 2 / √(1 + 0,63²) ≈ 1,69 Vpp; jeneratörün 50 Ω çıkış direnci yüzünden ekranda ≈ 1,66 Vpp okursun.' },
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
