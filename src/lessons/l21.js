// Seviye 21 — Drone
// İtki ve pervane, motor KV ve pil, tasarım hesabı, PID ayarı, uçuş modları, otonom görev kodu, engel algılama ve keşif.
// Devre dersleri itki standıyla; tasarım/uçuş dersleri Drone atölyesinde (Araçlar → 🛩 Drone atölyesi) yapılır.
import { DRONE_PROJECTS } from '../presets-drone.js';
import { MOTORS, PROPS, BATTERIES, PRESETS as DESIGNS } from '../drone/catalog.js';
import { motorPoint, propCoeffs, cellOCV, analyze } from '../drone/design.js';
import { serialHas, lastNum, stateOf, sketch, sym, ARROW_DEF, plot } from './kit.js';

/** Drone atölyesi açıldıysa son durum (ders adımları okur). */
const drone = () => globalThis.__droneShop?.lessonStats?.() || null;
const project = (name) => DRONE_PROJECTS.find((p) => p.name.startsWith(name)).build();
const bldc = (x) => stateOf(x, 'bldc');
const escSt = (x) => stateOf(x, 'esc');

// ------------------------------------------------------------------ konu anlatımı: sayılar ve şekiller
// Örneklerdeki bütün sayılar aşağıdaki sabitlerden ve simülatörün kendi modelinden (drone/design.js) üretilir.
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
/** Tam sayı; beş ve daha çok basamakta binlik boşluğu (29 400). */
const bin = (v) => {
  const s = String(Math.round(v));
  return s.length > 4 ? s.replace(/\B(?=(\d{3})+$)/g, ' ') : s;
};
/** Bilimsel gösterim: 2,82·10⁻⁴ */
const sci = (v, d = 2) => {
  const [m, e] = v.toExponential(d).split('e');
  const up = { '-': '⁻', '+': '', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  return `${m.replace('.', ',')}·10${[...e].map((ch) => up[ch]).join('')}`;
};
const G0 = 9.81;
const RHO0 = 1.225;
const IN = 0.0254;
const rad = (deg) => (deg * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

/** İtki standı (21.1, 21.2): 2207 2450KV + 5×4,3×3, pil 16,0 V / 26 mΩ, iki güç kablosu 1 mΩ. */
const ST = { m: MOTORS.m2207a, p: PROPS.p5, E: 16.0, Rpil: 0.026, Rkablo: 0.002 };
function standAt(thr) {
  const R = ST.Rpil + ST.Rkablo;
  const at = (V) => {
    const mp = motorPoint(ST.m, ST.p, thr * V * 0.985);
    return { mp, Ibat: mp.I * thr };
  };
  let lo = ST.E * 0.5;
  let hi = ST.E;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (ST.E - at(mid).Ibat * R > mid) lo = mid;
    else hi = mid;
  }
  const V = (lo + hi) / 2;
  const { mp, Ibat } = at(V);
  return { V, Vpil: ST.E - Ibat * ST.Rpil, rpm: mp.rpm, n: mp.rpm / 60, I: mp.I, Ibat, g: (mp.T / G0) * 1000, N: mp.T, P: V * Ibat };
}
/** ESC'nin darbe genişliğinden gaz hesabı (parts/drone.js escStep ile aynı). */
const escThr = (us, min = 1000, max = 2000) => Math.max(0, Math.min(1, (us - min - 20) / (max - min - 20)));
const CT5 = propCoeffs(ST.p).ct;
const D5 = ST.p.d * IN;
const S25 = standAt(0.25);
const S50 = standAt(0.5);
const S75 = standAt(0.75);
const S100 = standAt(1);

const thrustCurve = plot({
  series: [
    { fn: (g) => standAt(g).g, label: 'itki standı (model)', color: '#38bdf8', n: 50 },
    { fn: (g) => S100.g * g * g, label: 'ideal: itki ∝ gaz²', color: '#f59e0b', dash: true },
  ],
  x0: 0,
  x1: 1,
  y0: 0,
  y1: Math.ceil(S100.g / 200) * 200 + 200,
  xlabel: 'gaz (0–1)',
  ylabel: 'itki (g)',
  marks: [{ x: 0.5, y: S50.g, label: `%50 gaz: ${bin(S50.g)} g` }],
});

const stepFig = plot({
  series: [
    { pts: [[0, 0], [0.3, 0], [0.3, 1], [1.5, 1]], label: 'hedef', color: '#94a3b8', dash: true },
    { fn: (t) => (t < 0.3 ? 0 : 1 - Math.exp(-(t - 0.3) * 9) * Math.cos((t - 0.3) * 16) * 1), label: 'az sönümlü', color: '#f59e0b' },
    { fn: (t) => (t < 0.3 ? 0 : 1 - Math.exp(-(t - 0.3) * 14)), label: 'iyi', color: '#22c55e' },
  ],
  x0: 0,
  x1: 1.5,
  y0: -0.1,
  y1: 1.5,
  xlabel: 'zaman (s)',
  ylabel: 'açı / hedef',
});

// ---- 21.1 itki standı
const standFig = sketch(
  `${ARROW_DEF}${sym.box(38, 75, 56, 30, 'Pot A0')}${sym.arrow(66, 75, 93, 75)}${sym.box(128, 75, 70, 30, 'Arduino')}${sym.arrow(163, 75, 198, 75)}${sym.text(180, 53, '1000–2000 µs', 'sk-al')}` +
    `${sym.box(228, 75, 60, 30, 'ESC')}${sym.arrow(258, 75, 288, 75)}${sym.box(326, 75, 76, 30, 'Motor+perv.')}` +
    `${sym.box(228, 22, 64, 26, 'LiPo 4S')}${sym.wire([[228, 35], [228, 60]])}` +
    `${sym.arrow(326, 90, 326, 125)}${sym.text(334, 112, 'itki', 'sk-al', 'start')}${sym.box(326, 140, 80, 30, 'Yük hücresi')}` +
    `${sym.arrow(286, 140, 163, 140, 'mV düzeyinde fark')}${sym.box(128, 140, 70, 30, 'HX711')}${sym.arrow(128, 125, 128, 90)}${sym.text(136, 112, 'DT 3 · SCK 2', 'sk-al', 'start')}`,
  380,
  165,
);
const HX = { sifir: 84213, katsayi: 420, gram: 300 };
const HX_HAM = HX.sifir + HX.gram * HX.katsayi;
const NK = { rpm1: 8000, g1: 250, rpm2: 12000 };
const NK_G2 = NK.g1 * (NK.rpm2 / NK.rpm1) ** 2;
const T50_N = CT5 * RHO0 * S50.n ** 2 * D5 ** 4;
const TIP = Math.PI * D5 * S100.n;
const standRow = (pct, s) => [`%${pct}`, bin(s.rpm), `${bin(s.g)} g`, `${fmt(s.Ibat, 1)} A`, `${fmt(s.g / s.P, 1)} g/W`];

// ---- 21.2 KV, ESC, LiPo
/** Servo darbesi zaman diyagramı: 20 ms çerçeve içinde 1000 / 1500 / 2000 µs. */
const pwmFig = (() => {
  const x0 = 70;
  const W = 240; // 20 ms
  const k = W / 20; // px / ms
  const row = (y, ms, left, right) =>
    `<path class="sk-w" d="M${x0 - 14} ${y} H${x0} V${y - 20} H${x0 + ms * k} V${y} H${x0 + W} V${y - 20} H${x0 + W + ms * k} V${y} H${x0 + W + 50}"/>` + sym.text(x0 - 18, y - 6, left, 'sk-t', 'end') + sym.text(x0 + 46, y - 26, right, 'sk-al', 'start');
  const guide = (x) => `<path class="sk-s" style="stroke-width:.7;stroke-dasharray:2 3;opacity:.55" d="M${x} 14 V150"/>`;
  return sketch(
    `${ARROW_DEF}${guide(x0)}${guide(x0 + W)}${row(50, 1, '1000 µs', 'motor durur (silahlanma)')}${row(95, 1.5, '1500 µs', 'yaklaşık yarım gaz')}${row(140, 2, '2000 µs', 'tam gaz')}` +
      `<path class="sk-a" d="M${x0} 160 H${x0 + W}" marker-end="url(#ar)" marker-start="url(#ar)"/>${sym.text(x0 + W / 2, 174, 'çerçeve: 20 ms (50 Hz)', 'sk-al')}`,
    380,
    180,
  );
})();
const lipoFig = plot({
  series: [{ fn: (s) => 4 * cellOCV(s, 'lipo'), label: '4S LiPo, yüksüz', color: '#38bdf8' }],
  x0: 0,
  x1: 1,
  y0: 12.5,
  y1: 17,
  xlabel: 'şarj durumu (0 = boş, 1 = dolu)',
  ylabel: 'paket gerilimi (V)',
  hlines: [{ y: 14.8, label: 'nominal 14,8 V' }, { y: 13.2, label: 'boş 13,2 V' }],
});
const KV = { kv: ST.m.kv, V: ST.E };
const KV_RPM0 = KV.kv * KV.V;
const PW = { us: 1450 };
const PW_THR = escThr(PW.us);
const B4 = BATTERIES.b4s1300;
const BAT = { ah: B4.mah / 1000, c: B4.c, I: Math.round(S75.Ibat) };
const BAT_V = ST.E - BAT.I * ST.Rpil;
const BAT_C = BAT.I / BAT.ah;
const BAT_MIN = ((0.8 * BAT.ah) / BAT.I) * 60;
const usRow = (us) => [`${us} µs`, `%${bin(escThr(us) * 100)}`];

// ---- 21.3 tasarım hesabı: atölyenin kendi çözümleyicisinden (design.js analyze)
const AN = Object.fromEntries(Object.entries(DESIGNS).map(([k, s]) => [k, analyze(s)]));
const gTot = (a) => (a.full.thrust / G0) * 1000; // tam gaz toplam itki (g)
const designRow = (k) => [DESIGNS[k].name, `${bin(AN[k].weight.total)} g`, fmt(AN[k].tw, 1), `%${bin(AN[k].hoverThr * 100)}`, `${fmt(AN[k].tHover, 1)} dk`, `${fmt(AN[k].tAgg, 1)} dk`];
const powerFig = sketch(
  `${ARROW_DEF}${sym.box(46, 60, 72, 34, 'LiPo')}${sym.arrow(82, 60, 126, 60)}${sym.text(104, 48, 'toplam', 'sk-al')}${sym.box(176, 60, 100, 44, '4’ü 1 arada ESC')}` +
    [20, 48, 76, 104].map((y, i) => `${sym.arrow(226, 60, 290, y)}${sym.box(318, y, 52, 22, `M${i + 1}`)}`).join('') +
    `${sym.text(350, 126, 'motor başına akım', 'sk-al', 'end')}` +
    `${sym.box(176, 146, 100, 30, 'Uçuş kartı')}${sym.arrow(152, 82, 152, 131)}${sym.text(146, 110, 'BEC 5 V', 'sk-al', 'end')}${sym.arrow(200, 131, 200, 82)}${sym.text(206, 110, '4 × gaz sinyali', 'sk-al', 'start')}` +
    `${sym.box(320, 152, 80, 26, 'Alıcı, GPS')}${sym.arrow(280, 152, 226, 148)}`,
  380,
  172,
);
/** Ağırlık sarmalı: 5" gövdede aynı hücre tipinden daha büyük pil. Askı akımı ∝ kütle^1,5 (itki için gereken güç). */
const SP = { m0: AN.fs5.weight.total - BATTERIES.b4s1300.weight, k: BATTERIES.b4s1300.weight / BATTERIES.b4s1300.mah, mRef: AN.fs5.weight.total, iRef: AN.fs5.hover.Ibat };
const spiralT = (mah) => (((mah / 1000) * 0.8 * 0.9) / (SP.iRef * ((SP.m0 + SP.k * mah) / SP.mRef) ** 1.5)) * 60;
const SP_BEST = (2 * SP.m0) / SP.k;
const spiralFig = plot({
  series: [{ fn: spiralT, label: 'askı süresi (dk)', color: '#22c55e' }],
  x0: 500,
  x1: 12000,
  y0: 0,
  y1: Math.ceil(spiralT(SP_BEST) / 5) * 5 + 5,
  xlabel: 'pil kapasitesi (mAh)',
  ylabel: 'askı süresi (dk)',
  marks: [{ x: SP_BEST, y: spiralT(SP_BEST), label: `tepe ≈ ${bin(SP_BEST / 100) * 100} mAh` }],
  ticksX: [2000, 4000, 6000, 8000, 10000, 12000],
});
const HX6 = AN.hex;
const LR = AN.lr7;
const LR_B = BATTERIES.b6s4000;
const LR_T = (((LR_B.mah / 1000) * 0.85) / LR.hover.Ibat) * 60 * 0.9;
const FS = AN.fs5;
const FS_B = BATTERIES.b4s1300;

// ---- 21.4 PID
/** Dört rotorlu X düzeni (üstten): komşu pervaneler zıt, çapraz pervaneler aynı yönde döner. */
const quadFig = (() => {
  const cx = 190;
  const cy = 92;
  const M = [
    [252, 40, 'M1', 0],
    [252, 144, 'M2', 1],
    [128, 144, 'M3', 0],
    [128, 40, 'M4', 1],
  ];
  let s = ARROW_DEF;
  for (const [x, y, name, cw] of M) {
    s += `<path class="sk-s" d="M${cx} ${cy} L${x} ${y}"/><circle class="sk-s" style="stroke-dasharray:3 3;opacity:.7" cx="${x}" cy="${y}" r="34"/>`;
    s += cw ? `<path class="sk-a" d="M${x - 22} ${y} A22 22 0 0 1 ${x} ${y - 22}" marker-end="url(#ar)"/>` : `<path class="sk-a" d="M${x + 22} ${y} A22 22 0 0 0 ${x} ${y - 22}" marker-end="url(#ar)"/>`;
    s += sym.text(x, y + 14, name);
  }
  s += sym.box(cx, cy, 34, 44, '') + sym.arrow(cx, cy + 8, cx, cy - 34) + sym.text(cx, cy - 40, 'ön', 'sk-al');
  s += sym.text(318, 44, 'sağ', 'sk-t', 'start') + sym.text(62, 44, 'sol', 'sk-t', 'end');
  s += sym.text(cx, 196, 'M1, M3: saat yönünün tersi · M2, M4: saat yönü', 'sk-t');
  return sketch(s, 380, 204);
})();
const PIDX = { sp: 200, y: 150, yPrev: 140, dt: 0.002, kp: 0.002, ki: 0.01, kd: 0.00001, iPrev: 0.01 };
const PID_E = PIDX.sp - PIDX.y;
const PID_P = PIDX.kp * PID_E;
const PID_I = PIDX.iPrev + PIDX.ki * PID_E * PIDX.dt;
const PID_DR = (PIDX.y - PIDX.yPrev) / PIDX.dt;
const PID_D = -PIDX.kd * PID_DR;
const PID_U = PID_P + PID_I + PID_D;
const OVX = { sp: 198, peak: 230 };
const OV_PCT = ((OVX.peak - OVX.sp) / OVX.sp) * 100;
const MX = { thr: 0.4, roll: 0.06, pitch: 0.03 };
// işaretler: sağa yatış için sol motorlar (+), ileri yunuslama için arka motorlar (+)
const MX_OUT = [MX.thr - MX.roll - MX.pitch, MX.thr - MX.roll + MX.pitch, MX.thr + MX.roll + MX.pitch, MX.thr + MX.roll - MX.pitch];

export const L21 = [
  // ------------------------------------------------------------------ 21.1 itki
  {
    id: 'l21-itki',
    level: 21,
    title: '21.1 İtki ve pervane',
    tagline: 'Pervane havayı aşağı iter, hava drone’u yukarı',
    duration: '35 dk',
    parts: ['Arduino Uno', '4S LiPo', '45 A ESC', '2207 fırçasız motor + 5" pervane', 'HX711 + yük hücresi', 'Potansiyometre'],
    goals: ['Statik itkinin devrin karesiyle arttığını ölçmek', 'Pervane çapı ve adımının etkisini bilmek', 'İtki standında gaz–itki eğrisi çıkarmak'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Kargo drone’u tasarlayan bir mühendisin ilk sorusu şudur: “Bu pervane bu motorla kaç gram kaldırır ve bunun için kaç amper ister?” Katalog sayıları iyimserdir. Bu yüzden ciddi her ekip motoru bir **itki standına** bağlar ve kendi gaz–itki eğrisini çıkarır. Bu derste aynısını yapacaksın.' },
      { p: 'Drone havada asılı kalmak için tam ağırlığı kadar itki üretmelidir: 550 g’lık dört motorlu bir drone’da her pervane yaklaşık 138 g taşır. Fazlası tırmanma ve manevra payıdır. İtkinin neye bağlı olduğunu bilirsen pervane, motor ve pil seçimini deneme yanılmaya bırakmazsın.' },
      { h: 'İtki nereden gelir?' },
      { p: 'Pervane kanatları birer küçük kanat profilidir: döndükçe havayı aşağı doğru hızlandırır. Newton’un üçüncü yasası: hava aşağı itilince pervane yukarı itilir. Motor dururken (drone ilerlemiyorken) ölçülen itkiye **statik itki** denir.' },
      { formula: 'T = Ct · ρ · n² · D⁴', where: `T: itki (N), n: devir (dev/s), D: pervane çapı (m), ρ ≈ 1,225 kg/m³ hava yoğunluğu, Ct: pervaneye özgü itki katsayısı (tipik 0,08–0,2; standdaki 5×4,3×3 pervane için simülatörde ${fmt(CT5, 3)})` },
      { p: '**Neden n² ve D⁴?** Pervanenin süpürdüğü dairenin alanı D² ile, kanat ucunun hızı n·D ile orantılıdır. Havaya verilen hız uç hızıyla orantılı olduğu için saniyede itilen hava kütlesi ρ·D²·(n·D) kadardır; her kilograma verilen hız da yine n·D’dir. İtki, kütle akışı ile hızın çarpımıdır: ρ·D²·(n·D)·(n·D) = ρ·n²·D⁴. Kanadın şekli (adım, kanat sayısı, profil) tek bir sayıda, Ct’de toplanır.' },
      { box: 'note', title: 'Benzetme: kürek', text: 'Pervaneyi suyu geriye iten bir kürek gibi düşünebilirsin: ne kadar çok suyu ne kadar hızlı itersen o kadar ileri gidersin. Benzetmenin bozulduğu yer: kürek suyu düz bir yüzeyle iter, pervane kanadı ise uçak kanadı gibi **kaldırma kuvveti** üretir. Bu yüzden kanadın açısı (adım) fazla büyürse hava kanattan ayrılır ve itki artmak yerine düşer.' },
      { fig: thrustCurve, caption: 'Standdaki motor–pervane–pil modelinin gaz–itki eğrisi (mavi) ve “devir gazla orantılı” varsayımının verdiği karesel eğri (kesikli).' },
      { p: `İtki **devrin karesiyle** artar; pervaneyi çevirmek için gereken güç ise yaklaşık **n³** ile. Devir gazla tam orantılı olsaydı yarım gaz, tam itkinin dörtte birini verirdi (kesikli eğri). Standda %50 gazda ${bin(S50.g)} g ölçersin: tam gazdaki ${bin(S100.g)} g’ın yaklaşık %${bin((S50.g / S100.g) * 100)}’i. Fark tam gaz tarafından gelir: akım büyüdükçe pil gerilimi sarkar ve sargı direnci devri keser, eğrinin ucu “ideal”in altında kalır.` },
      { table: { head: ['Gaz', 'Devir (dev/dk)', 'İtki', 'Pil akımı', 'Verim'], rows: [standRow(25, S25), standRow(50, S50), standRow(75, S75), standRow(100, S100)] } },
      { p: 'Tablonun son sütununa bak: gaz arttıkça her watt başına alınan itki (**g/W**) düşer. Tam gaz pahalıdır; verimli uçuş düşük gazda, büyük pervaneyle olur.' },
      { h: 'Çap, adım, kanat sayısı' },
      { table: { head: ['Değişiklik', 'İtki', 'Akım / güç', 'Not'], rows: [['Çap ↑ (5" → 6")', '× (6/5)⁴ ≈ 2,1', 'çok artar', 'gövdeye sığmalı'], ['Adım ↑ (4,3 → 5)', '↑ (ileri uçuşta daha çok)', '↑', 'daha hızlı uçar'], ['Kanat 2 → 3', '≈ %15–25 ↑', '↑', 'daha çok tutuş, daha az verim'], ['Devir ↑', '∝ n²', '∝ n³', 'uç hızı Mach 0,6’yı geçmemeli']] } },
      { p: '**Adım** (pitch), pervanenin bir turda kaymadan ilerleyeceği mesafedir: 5×4,3 pervane 5 inç çaplı, 4,3 inç adımlıdır. Tablodaki oranlar “aynı devirde” içindir. Gerçekte daha büyük pervane motoru daha çok yükler, motor aynı devre çıkamaz ve akım hızla artar.' },
      { h: 'İtki standı nasıl ölçer?' },
      { p: 'Motor bir **yük hücresi**nin ucuna bağlanır. Yük hücresi, üstüne yapıştırılmış gerinim ölçerlerin direnci eğilince değişen alüminyum bir çubuktur; itki kadar kuvvet, milivoltun altında bir gerilim farkı üretir. **HX711**, bu farkı yükseltip 24 bit sayıya çeviren ADC’dir. Kod önce boşta **dara** alır (tare), sonra bilinen bir ağırlıkla bulunan katsayıya bölerek gram verir.' },
      { fig: standFig, caption: 'İtki standının sinyal yolu: pot gazı belirler, ESC motoru sürer, yük hücresi itkiyi tartar.' },
      { code: `tarti.set_scale(420.0);          // katsayı: ham değer / gram
tarti.tare(10);                  // motor dururken 10 örnek ortalaması = sıfır noktası
float itki = tarti.get_units(4); // (ham − dara) / katsayı, 4 örnek ortalaması` },
      { example: { title: 'Örnek 1: Ham değerden grama', q: `HX711 motor dururken ${bin(HX.sifir)} okuyor (dara). Motor çalışırken ham değer ${bin(HX_HAM)} oldu. Katsayı ${HX.katsayi} ham/gram ise itki kaç gram?`, given: [`dara = ${bin(HX.sifir)}`, `ham = ${bin(HX_HAM)}`, `katsayı = ${HX.katsayi} ham/g`], steps: [`Daradan arındır: ${bin(HX_HAM)} − ${bin(HX.sifir)} = ${bin(HX_HAM - HX.sifir)}.`, `Katsayıya böl: ${bin(HX_HAM - HX.sifir)} / ${HX.katsayi} = ${bin((HX_HAM - HX.sifir) / HX.katsayi)} g.`], result: `İtki ${HX.gram} g. Dara alınmasaydı sonuç ${bin(HX_HAM / HX.katsayi)} g çıkardı: yük hücresinin kendi sıfır kayması itki sanılırdı.`, verify: [(HX_HAM - HX.sifir) / HX.katsayi, HX.gram, 1e-9] } },
      { example: { title: 'Örnek 2: Devir artınca itki', q: `Bir pervane ${bin(NK.rpm1)} dev/dk’da ${NK.g1} g itki veriyor. Aynı pervane ${bin(NK.rpm2)} dev/dk’da yaklaşık kaç gram verir?`, steps: [`Devir oranı: ${bin(NK.rpm2)} / ${bin(NK.rpm1)} = ${fmt(NK.rpm2 / NK.rpm1, 1)}.`, `İtki devrin karesiyle artar: ${fmt(NK.rpm2 / NK.rpm1, 1)}² = ${fmt((NK.rpm2 / NK.rpm1) ** 2, 2)}.`, `Yeni itki: ${NK.g1} × ${fmt((NK.rpm2 / NK.rpm1) ** 2, 2)} = ${fmt(NK_G2, 1)} g.`], result: `Yaklaşık ${bin(NK_G2)} g. Devir yalnızca %50 arttı ama itki iki katını geçti; gereken güç ise ${fmt((NK.rpm2 / NK.rpm1) ** 3, 2)} katına çıktı (n³).`, verify: [NK_G2, 562.5, 1e-6] } },
      { example: { title: 'Örnek 3: Formülle standdaki itki', q: `Standda %50 gazda motor ${bin(S50.rpm)} dev/dk dönüyor. Pervane 5,1 inç (D = ${fmt(D5, 4)} m), Ct = ${fmt(CT5, 3)}. Statik itki kaç newton ve kaç gram?`, given: [`n = ${bin(S50.rpm)} / 60 = ${fmt(S50.n, 1)} dev/s`, `D⁴ = ${sci(D5 ** 4, 3)} m⁴`, 'ρ = 1,225 kg/m³'], steps: [`n² = ${fmt(S50.n, 1)}² ≈ ${bin(S50.n ** 2)}.`, `T = ${fmt(CT5, 3)} · 1,225 · ${bin(S50.n ** 2)} · ${sci(D5 ** 4, 3)} ≈ ${fmt(T50_N, 2)} N.`, `Grama çevir: ${fmt(T50_N, 2)} / 9,81 · 1000 ≈ ${bin((T50_N / G0) * 1000)} g.`], result: `Yaklaşık ${fmt(T50_N, 2)} N, yani ${bin((T50_N / G0) * 1000)} g: tablodaki %50 satırıyla aynı. Yük hücresi ve formül aynı şeyi iki ayrı yoldan söyler.`, verify: [T50_N, S50.N, 1e-6] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Darayı motor dönerken almak: o anki itki “sıfır” sayılır ve bütün ölçümler o kadar eksik çıkar. `tare()` her zaman motor dururken çağrılır.' },
      { box: 'mistake', text: 'Gazı itkiyle doğru orantılı sanmak: “%50 gaz = yarım itki” değildir. Askıda kalma gazını tahmin ederken eğriyi kullan, cetveli değil.' },
      { h: 'Simülatör ve gerçek stand' },
      { list: [`**Modellenir:** pilin iç direnci (${bin(ST.Rpil * 1000)} mΩ) ve gerilim sarkması, her biri 1 mΩ olan kablolar, HX711 ham değerindeki küçük gürültü (gram olarak yarım gramın altında).`, '**Modellenmez:** motorun titreşimi, yer ve duvar yakınlığının hava akışına etkisi, motor ısındıkça artan sargı direnci. Standdaki pil deney boyunca boşalmaz; şarj durumunu parça ayarından sen seçersin.', `Standdaki ESC parçası 30 A’lık ayarla gelir. Tam gazda motor yaklaşık ${bin(S100.Ibat)} A çeker ve simülatör aşırı akım uyarısı yazar; gerçek bir ESC bu akımda yanar.`] },
      { box: 'warn', text: `Gerçek standda: pervaneyi ilk denemede **takma**, motoru sağlam vidala, pervanenin dönme düzleminde durma, gözlük tak. Bu standda tam gazda kanat ucu saniyede ${bin(TIP)} m (saatte yaklaşık ${bin(TIP * 3.6)} km, Mach ${fmt(TIP / 343, 2)}) hızla döner; kırılan bir kanat mermi gibi fırlar.` },
      { recap: ['Statik itki T = Ct·ρ·n²·D⁴: devrin karesi, çapın dördüncü kuvveti.', 'Güç yaklaşık n³ ile artar; gaz yükseldikçe g/W verimi düşer.', 'Gaz–itki eğrisi doğrusal değildir; tam gaza yakın pil sarkması eğriyi yatırır.', 'İtki standı: yük hücresi + HX711; önce dara, sonra katsayı.', 'Pervane takılı motor tehlikelidir: dönme düzleminden uzak dur.'] },
      { check: [{ q: 'Aynı devirde 5 inç yerine 7 inç pervane takılırsa itki kabaca kaç katına çıkar?', a: '(7/5)⁴ ≈ 3,8 katına. İtki çapın dördüncü kuvvetiyle artar; ama motor o yükte aynı devri tutamaz.' }, { q: 'Devir %10 artarsa itki ve güç yaklaşık yüzde kaç artar?', a: 'İtki 1,1² = 1,21, yani %21; güç 1,1³ ≈ 1,33, yani %33 artar.' }, { q: 'Kod `tare()` çağırmadan `get_units()` okursa ne görürsün?', a: 'Yük hücresinin sıfır kayması da grama çevrilir; motor dururken bile yüzlerce gram okunur.' }, { q: 'Tabloda gaz arttıkça g/W neden düşüyor?', a: 'İtki n² ile, güç n³ ile arttığı için itki/güç oranı 1/n gibi azalır; ayrıca akım büyüdükçe sargı ve pil kayıpları (I²·R) artar.' }, { q: 'Yüksek rakımlı bir yerde (hava daha seyrek) aynı devirde itki ne olur?', a: 'Azalır: itki hava yoğunluğu ρ ile doğru orantılıdır.' }] },
    ],
    setup: () => project('Drone motoru itki'),
    setupText: 'İtki standı hazır: pot **A0** → gaz (1000–2000 µs) → ESC (pin 9) → 2207 motor + 5" pervane; HX711 DT 3, SCK 2. Pot başta en düşükte: ESC silahlanır.',
    steps: [
      { text: 'Simülasyonu başlat, ESC silahlansın; sonra **Gaz** potunu yaklaşık **%40**’a çevir. Motor en az **10 000 dev/dk** dönsün.', check: (x) => escSt(x)?.phase === 'armed' && (bldc(x)?.rpm ?? 0) > 10000, why: 'ESC açılışta gazı en düşük görünce silahlanır; pot darbe genişliğini artırınca motor hızlanır.' },
      { kind: 'measure', text: 'Bu gazda itki kaç gram? (Seri çizicideki **itki_g** ya da motor kartındaki itki)', unit: 'g', answer: (x) => bldc(x)?.thrustG ?? 0, tol: 0.1, abs: 15, why: 'Yük hücresi motorun itkisini doğrudan ölçer; değer birkaç gram titrer (4 örnek ortalaması).' },
      { kind: 'calc', text: '10 000 dev/dk’da itki **400 g**. Aynı pervanede **20 000 dev/dk**’da yaklaşık kaç g?', unit: 'g', answer: 1600, tol: 0.03, why: 'T ∝ n²: devir 2 katı → itki 4 katı = 1600 g.' },
      { kind: 'predict', text: 'Aynı devirde 5" yerine **6"** pervane takarsan itki yaklaşık ne olur?', options: ['%20 artar', '~2 katına çıkar', 'Değişmez', 'Azalır'], answer: 1, why: 'T ∝ D⁴: (6/5)⁴ ≈ 2,07. Ama motor aynı devri bu yükte veremez: akım çok artar.' },
      { kind: 'calc', text: 'Ct = **0,1**, ρ = 1,225 kg/m³, n = **400 dev/s**, D = **0,127 m**. Statik itki kaç N?', unit: 'N', answer: 5.1, tol: 0.03, why: 'T = 0,1 · 1,225 · 400² · 0,127⁴ ≈ 5,1 N ≈ 520 g.' },
      { text: 'Gazı **tam**a aç: itki **1200 g**’ın üzerine çıksın. Seri porttaki `itki_g` değerini izle.', check: (x) => (bldc(x)?.thrustG ?? 0) > 1200 && (lastNum(x, /itki_g:(-?\d+)/) ?? 0) > 1000, why: '2207 1750KV + 5" pervane 4S’de ~1,7–1,9 kg itki verir; pil sarkması bunu biraz düşürür.' },
    ],
    quiz: [
      { q: 'Devir iki katına çıkarsa itki?', options: ['2 kat', '4 kat', '8 kat', 'Değişmez'], answer: 1, explain: 'T ∝ n².' },
      { q: 'HX711’in görevi nedir?', options: ['Motoru sürmek', 'Yük hücresinin mikrovolt seviyesindeki sinyalini sayıya çevirmek', 'Pili şarj etmek', 'PWM üretmek'], answer: 1, explain: '24 bit ADC + kazanç yükselteci.' },
      { q: 'Pervane uç hızı neden sınırlanır?', options: ['Renk değiştirir', 'Ses hızına yaklaşınca verim düşer, gürültü artar', 'Pil patlar', 'ESC yanar'], answer: 1, explain: 'Mach 0,6 üstünde sıkıştırılabilirlik etkileri başlar.' },
    ],
    summary: ['T = Ct·ρ·n²·D⁴: itki devrin karesi, çapın dördüncü kuvveti.', 'Güç ∝ n³: tam gaz çok pahalıdır.', 'İtki standı: yük hücresi + HX711, dara ve katsayı.'],
    further: 'Gazı %10 adımlarla artırıp her adımda itkiyi ve pil akımını (ESC kartı) not et; **g/W verim**inin gaz arttıkça nasıl düştüğünü çiz.',
  },

  // ------------------------------------------------------------------ 21.2 KV ve pil
  {
    id: 'l21-kv',
    level: 21,
    title: '21.2 Motor KV, ESC ve LiPo pil',
    tagline: 'KV × gerilim = devir; C × kapasite = akım',
    duration: '35 dk',
    parts: ['Arduino Uno', '4S 1300 mAh LiPo', '45 A ESC', '2207 1750KV motor', 'Buton'],
    goals: ['KV değerinden boşta devri hesaplamak', 'LiPo C değeri ve hücre sayısını okumak', 'ESC kalibrasyonunu ve silahlanmayı anlamak'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Aynı 2207 motor gövdesi mağazada iki ayrı KV ile satılır: 1750KV ve 2450KV. Yanlışını 6S pile takarsan pervane ucu ses hızına yaklaşır, motor dakikalar içinde yanar. Pilin üstündeki “4S 1300 mAh 100C” yazısı da süs değildir: kaç volt, ne kadar süre ve en çok kaç amper sorularının cevabıdır.' },
      { h: 'KV nedir?' },
      { p: '**KV**, fırçasız motorun yüksüz devrinin volt başına değeridir: 1750KV motor 16,8 V’ta yüksüz ~**29 400 dev/dk** döner. Yük altında (pervane) devir düşer. Düşük KV motor büyük pervaneyi yüksek gerilimle; yüksek KV motor küçük pervaneyi düşük gerilimle sürer. **Kt = 9,55 / KV** (N·m/A): düşük KV → amper başına daha çok tork.' },
      { p: '**Neden böyle?** Dönen her motor aynı zamanda bir üreteçtir: sargılarında devirle orantılı bir **ters gerilim** (ters EMK) oluşur, büyüklüğü devir / KV kadardır. Sargıdan akan akımı pil gerilimi ile ters gerilimin farkı belirler. Yüksüz motor, ters gerilim pil gerilimine neredeyse eşitlenene kadar hızlanır; o noktada akım çok küçüktür. Pervane takınca motor yavaşlar, fark büyür, akım ve tork artar.' },
      { formula: 'I = (V − n / KV) / Rm', where: 'V: motora uygulanan gerilim, n: devir (dev/dk), Rm: sargı direnci (standdaki 2207 için 0,052 Ω)' },
      { box: 'note', title: 'Benzetme: bisiklet vitesi', text: 'Düşük KV düşük vitese benzer: az hız, çok tork, büyük pervaneyi rahat çevirir. Yüksek KV yüksek vitestir. Benzetmenin bozulduğu yer: vitesi yolda değiştirebilirsin, KV ise sargının tel sayısıyla fabrikada belirlenir. Hızı sen ancak gerilimle (hücre sayısı ve gaz) değiştirirsin.' },
      { table: { head: ['Drone', 'Motor', 'KV', 'Pil', 'Pervane'], rows: [['Tiny whoop', '0802', '19 000', '1S', '31 mm'], ['5" freestyle', '2207', '1750–2450', '4–6S', '5"'], ['7" uzun menzil', '2806,5', '1300', '6S', '7"'], ['F450', '2212', '920', '3S', '10"']] } },
      { h: 'ESC: elektronik hız kontrolcüsü' },
      { p: 'Fırçasız motorun üç sargısı sırayla anahtarlanmalıdır: ESC bunu MOSFET köprüleriyle yapar. Girişi servo gibi **1000–2000 µs** darbedir. Açılışta gaz en düşükteyse **silahlanır** (bip bip); açılışta gaz en yüksekteyse **kalibrasyon** kipine girer ve sonraki en düşük değeri kaydeder.' },
      { fig: sketch(`${ARROW_DEF}${sym.box(60, 80, 80, 44, 'Arduino')}${sym.arrow(100, 80, 150, 80, '1000–2000 µs')}${sym.box(195, 80, 80, 44, 'ESC')}${sym.arrow(235, 80, 285, 80, 'A B C')}${sym.box(325, 80, 70, 44, 'BLDC')}${sym.box(195, 150, 80, 30, 'LiPo 4S')}${sym.wire([[195, 135], [195, 102]])}`, 380, 175), caption: 'Güç pilden ESC’ye, oradan üç faz kablosuyla motora gider. Arduino yalnızca ince bir sinyal teliyle “ne kadar gaz” olduğunu söyler.' },
      { fig: pwmFig, caption: 'Gaz bilgisi darbenin genişliğindedir. Arduino Servo kütüphanesi darbeyi 20 ms’de bir yineler; `writeMicroseconds()` yalnızca genişliği değiştirir.' },
      { table: { head: ['Darbe', 'ESC’nin gördüğü gaz'], rows: [usRow(1000), usRow(1020), usRow(1250), usRow(1500), usRow(1750), usRow(2000)] } },
      { p: 'Tablonun ilk iki satırı aynı: bu ESC en alttaki 20 µs’yi **ölü bölge** sayar, böylece 1000 µs’deki küçük titremeler motoru kıpırdatmaz. Silahlanma için darbenin açılıştan sonra yaklaşık 0,3 s boyunca en düşükte kalması gerekir. Sinyal kesilirse motor durur ve ESC yeniden silahlanmayı bekler: bu bir güvenlik önlemidir.' },
      { h: 'LiPo pil' },
      { p: 'Bir LiPo hücresi 4,2 V dolu, 3,7 V nominal, **3,3–3,5 V** boş sayılır (altı hücreye zarar verir). **4S** = 4 seri hücre (16,8 V dolu). **C değeri** sürekli akım sınırıdır: 1300 mAh 100C → 130 A. Gerçekte iç direnç akımla gerilimi düşürür (**sarkma**); yüksek akımda pil ısınır.' },
      { formula: 'V = E − I · R_iç', where: `E: yüksüz pil gerilimi, I: çekilen akım, R_iç: paketin iç direnci (standdaki 4S pilde ${bin(ST.Rpil * 1000)} mΩ)` },
      { fig: lipoFig, caption: 'Yüksüz 4S LiPo gerilimi şarj durumuna göre (drone atölyesindeki pil modeli). Eğri ortada yatay, sonda diktir: gerilim 14 V’un altına indiyse geriye çok az enerji kalmıştır.' },
      { box: 'tip', text: 'Kullanılabilir kapasite ~%80’dir: uçuş süresi ≈ 0,8 · kapasite (Ah) / ortalama akım (A) · 60 dk.' },
      { example: { title: 'Örnek 1: KV’den devir', q: `Standdaki 2207 motor ${KV.kv}KV. Pil ${fmt(KV.V, 1)} V iken yüksüz kaç dev/dk döner? Pervaneyle tam gazda ölçülen ${bin(S100.rpm)} dev/dk bunun yüzde kaçı?`, steps: [`Yüksüz devir = KV × V = ${KV.kv} × ${fmt(KV.V, 1)} = ${bin(KV_RPM0)} dev/dk.`, `Yük altındaki oran: ${bin(S100.rpm)} / ${bin(KV_RPM0)} = ${fmt(S100.rpm / KV_RPM0, 2)}.`], result: `Yüksüz ${bin(KV_RPM0)} dev/dk; pervaneyle bunun yaklaşık %${bin((S100.rpm / KV_RPM0) * 100)}’i. Aradaki fark, sargı direncinde ve sarkan pilde kaybolan gerilimdir.`, verify: [KV_RPM0, 39200, 1e-9] } },
      { example: { title: 'Örnek 2: Darbe genişliğinden gaz', q: `Kod \`esc.writeMicroseconds(${PW.us})\` gönderiyor. ESC 1000–2000 µs’ye kalibreli ve alttaki 20 µs ölü bölge. Motor yüzde kaç gaz görür?`, given: ['min = 1000 µs, max = 2000 µs', 'ölü bölge = 20 µs'], steps: [`Kullanılabilir aralık: 2000 − 1000 − 20 = 980 µs.`, `Darbenin ölü bölgeden sonraki kısmı: ${PW.us} − 1000 − 20 = ${PW.us - 1020} µs.`, `Gaz = ${PW.us - 1020} / 980 = ${fmt(PW_THR, 3)}.`], result: `Yaklaşık %${bin(PW_THR * 100)} gaz. Ölü bölge yüzünden “(µs − 1000) / 10” kestirmesi birkaç puan fazla söyler.`, verify: [PW_THR, 430 / 980, 1e-9] } },
      { example: { title: 'Örnek 3: Pil bu akıma dayanır mı?', q: `Standda %75 gazda ESC pilden yaklaşık ${BAT.I} A çekiyor. Pil 4S ${B4.mah} mAh ${BAT.c}C, yüksüz ${fmt(ST.E, 1)} V, iç direnci ${bin(ST.Rpil * 1000)} mΩ. Pil ucundaki gerilim, C yükü ve bu akımda dayanma süresi nedir?`, steps: [`Sarkma: I · R_iç = ${BAT.I} × ${fmt(ST.Rpil, 3)} = ${fmt(BAT.I * ST.Rpil, 2)} V; pil ucu ${fmt(ST.E, 1)} − ${fmt(BAT.I * ST.Rpil, 2)} = ${fmt(BAT_V, 2)} V.`, `C yükü: ${BAT.I} A / ${fmt(BAT.ah, 1)} Ah = ${bin(BAT_C)}C; sınır ${BAT.c}C (${bin(BAT.ah * BAT.c)} A).`, `Süre: 0,8 × ${fmt(BAT.ah, 1)} / ${BAT.I} × 60 = ${fmt(BAT_MIN, 1)} dk.`], result: `Pil ${fmt(BAT_V, 2)} V’a sarkar, ${bin(BAT_C)}C ile rahat çalışır ama bu gazda yalnızca ${fmt(BAT_MIN, 1)} dakika dayanır. Akım sınırı bol olsa da enerji çabuk biter.`, verify: [BAT_MIN, (0.8 * 1.3 * 60) / BAT.I, 1e-9] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Kalibrasyonu pervane takılıyken yapmak: kalibrasyon tam gaz darbesiyle başlar. ESC onu kalibrasyon yerine gaz sanarsa motor bir anda tam devire çıkar. Pervaneyi sök, önce Arduino’yu çalıştır, sonra pili tak.' },
      { box: 'mistake', text: 'ESC’yi pilin C değerine bakarak seçmek: ESC’nin amper değeri **motorun** tam gazda çektiği akımdan büyük olmalıdır. Pil 130 A verebiliyor diye 30 A’lık ESC 50 A’ya dayanmaz.' },
      { h: 'Simülatör ve gerçek dünya' },
      { list: ['Simülatör üç fazın tek tek anahtarlanmasını ve motorun dönüş yönünü modellemez; gerçekte iki faz kablosunun yerini değiştirmek yönü çevirir.', 'Kalibrasyon ve silahlanma sıraları ile sinyal kesilince durma modellenir. Standdaki pilin gerilimi akımla sarkar ama pil boşalmaz ve ısınmaz.', 'Simülatörün C yorumlayıcısı `int` ara sonuçlarında 16 bit taşmayı uygulamaz. Gerçek Uno’da `gaz * 1000` gibi bir çarpım 32 767’yi aşınca taşar: büyük ara sonuçlarda `long` kullan.'] },
      { box: 'warn', title: 'LiPo güvenliği', text: 'LiPo delinirse, kısa devre olursa ya da hücresi 4,2 V’un üstüne şarj edilirse alev alabilir. Yalnızca **dengeli (balance)** şarj aleti kullan, şarj sırasında başından ayrılma, pili yanmaz torbada sakla. Hücre başına 3,3 V’un altına indirme; şişmiş pili kullanma. Uzun süre bekleyecek pili hücre başına yaklaşık 3,8 V’ta bırak.' },
      { recap: ['Yüksüz devir = KV × gerilim; yük altında devir düşer, akım artar: I = (V − n/KV) / Rm.', 'Kt = 9,55 / KV: düşük KV amper başına daha çok tork verir, büyük pervane ister.', 'ESC girişi 1000–2000 µs darbedir; açılışta düşük gaz silahlar, yüksek gaz kalibrasyona sokar.', 'LiPo: hücre 4,2 V dolu, 3,3 V altı zararlı; C × Ah = akım sınırı; V = E − I·R_iç.', 'Uçuş süresi ≈ 0,8 · Ah / A · 60 dakika.'] },
      { check: [{ q: '920KV motor 3S dolu pille (12,6 V) yüksüz kaç dev/dk döner?', a: '920 × 12,6 ≈ 11 600 dev/dk. Büyük pervaneli F450 bu yüzden yavaş ama verimli döner.' }, { q: 'Motor pervaneyle yavaşlayınca akım neden artar?', a: 'Ters gerilim devirle orantılıdır; devir düşünce pil gerilimi ile ters gerilim arasındaki fark büyür ve I = (V − n/KV)/Rm artar.' }, { q: 'ESC açılışta 1500 µs görürse ne yapar?', a: 'Ne silahlanır ne kalibrasyona girer: gaz en düşükte olmadığı için bekler ve uyarı bipleri verir. Bu, motorun kazara dönmesini önler.' }, { q: '2200 mAh 40C pil sürekli en çok kaç amper verebilir?', a: '2,2 Ah × 40 = 88 A.' }, { q: 'İki pilin kapasitesi aynı, birinin iç direnci iki kat. Tam gazda fark ne olur?', a: 'İç direnci büyük olan daha çok sarkar (I·R_iç iki kat), motor daha az devir ve itki verir, pil de daha çok ısınır.' }] },
    ],
    setup: () => project('ESC kalibrasyonu'),
    setupText: 'ESC kalibrasyon devresi: kod açılışta 2000 µs, sonra 1000 µs gönderir; butona (pin 4) her basışta gaz %10 artar.',
    steps: [
      { text: 'Simülasyonu başlat. ESC kalibrasyonu bitsin ve silahlansın (seri port: **“Hazir”**).', check: (x) => serialHas(x, 'Hazir') && escSt(x)?.phase === 'armed', why: 'Açılışta 2000 µs → kalibrasyon kipi; ardından 1000 µs en düşük olarak kaydedilir ve ESC silahlanır.' },
      { kind: 'calc', text: '**1750KV** motor dolu 4S pille (**16,8 V**) yüksüz kaç dev/dk döner?', unit: 'dev/dk', answer: 29400, tol: 0.02, why: '1750 × 16,8 = 29 400 dev/dk. Pervaneyle yük altında ~%70’i kadar.' },
      { text: 'Butona basarak gazı **%30**’a çıkar; motor dönsün.', check: (x) => (lastNum(x, /Gaz: %(\d+)/) ?? 0) >= 30 && (bldc(x)?.rpm ?? 0) > 5000, why: 'writeMicroseconds(1000 + gaz·10): %30 → 1300 µs.' },
      { kind: 'measure', text: 'ESC’nin pilden çektiği akım kaç A? (ESC kartında **I**)', unit: 'A', answer: (x) => Math.abs(escSt(x)?.I ?? 0), tol: 0.12, abs: 0.3, why: 'Akım gazla hızla artar: güç ∝ n³.' },
      { kind: 'calc', text: '**1300 mAh 100C** pilin izin verdiği sürekli akım kaç A?', unit: 'A', answer: 130, tol: 0.01, why: '1,3 Ah × 100 = 130 A. 4 motor × 30 A tam gaz = 120 A: sınıra yakın.' },
      { kind: 'calc', text: 'Ortalama **15 A** çeken drone, 1300 mAh pilin %80’ini kullanırsa kaç dakika uçar?', unit: 'dk', answer: 4.16, tol: 0.03, why: '0,8 · 1,3 / 15 · 60 ≈ 4,2 dk. Freestyle uçuşları bu yüzden kısadır.' },
      { kind: 'predict', text: '2207 motora **2450KV** yerine aynı pil ve pervaneyle takarsan?', options: ['Daha az akım', 'Daha çok devir ve akım; motor ve pil daha çok ısınır', 'Değişmez', 'Motor dönmez'], answer: 1, why: 'Aynı gerilimde daha yüksek devir → itki ve güç (∝ n³) artar.' },
    ],
    quiz: [
      { q: 'KV değeri neyi gösterir?', options: ['Volt başına yüksüz devir', 'Kilovolt', 'Kilogram itki', 'Verim'], answer: 0, explain: 'dev/dk/V.' },
      { q: 'Bir LiPo hücresi hangi gerilimin altına düşürülmemeli?', options: ['4,2 V', '3,7 V', '~3,3–3,5 V', '1,5 V'], answer: 2, explain: 'Aşırı boşalma hücreyi kalıcı bozar, şişirir.' },
      { q: 'ESC açılışta tam gaz görürse?', options: ['Silahlanır', 'Kalibrasyon kipine girer', 'Yanar', 'Ters döner'], answer: 1, explain: 'Sonraki en düşük değeri de kaydedip aralığı öğrenir.' },
    ],
    summary: ['Yüksüz devir = KV × V; Kt = 9,55/KV.', 'C × kapasite = sürekli akım; uçuş süresi ≈ 0,8·Ah/A·60.', 'ESC: 1000–2000 µs; açılışta düşük → silahlanma, yüksek → kalibrasyon.'],
    further: 'İtki standı projesinde pot tam gazdayken LiPo kartında gerilimin ne kadar sarktığına bak: V = E − I·R_iç.',
  },

  // ------------------------------------------------------------------ 21.3 tasarım
  {
    id: 'l21-tasarim',
    level: 21,
    title: '21.3 Drone tasarım hesabı',
    tagline: 'İtki/ağırlık, askı gazı, uçuş süresi',
    duration: '40 dk',
    parts: ['Drone atölyesi (Tasarla)'],
    goals: ['İtki/ağırlık oranını ve askı gazını yorumlamak', 'Uçuş süresi–ağırlık dengesini kurmak', 'Uyarıları okuyup tasarımı düzeltmek'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'İlk drone’unu yapanların en sık yaşadığı hayal kırıklığı: parçalar tek tek iyi, ama drone ya ağır kalıyor ya üç dakikada pili bitiriyor ya da ilk tam gazda ESC yanıyor. Hepsi lehimden önce, bir sayfalık hesapla görülebilir. Atölyenin **Tasarla** sekmesi bu hesabı yapar; bu derste sayıların nereden geldiğini öğreneceksin.' },
      { h: 'İtki/ağırlık (T/W)' },
      { p: 'Tüm motorların tam gaz itkisinin kalkış ağırlığına oranıdır. **T/W = 1** ancak havada asılı kalır; **2** sakin uçuş; **4–6** kameralı/uzun menzil; **8–12** freestyle/yarış. T/W yükseldikçe manevra payı artar ama motor ve pil ağırlaşır.' },
      { formula: 'T/W = (motor sayısı × motor başına tam gaz itkisi) / kalkış ağırlığı', where: 'itki ve ağırlık aynı birimde (ikisi de gram ya da ikisi de newton)' },
      { p: '**Kalkış ağırlığı** gövde, motorlar, pervaneler, ESC, uçuş kartı, pil, kamera ve yükün toplamıdır. Atölye buna kablo, vida ve bant için %5 ekler: bu küçük kalemler gerçekte de unutulur ve drone hep hesaptan ağır çıkar. **Tam gaz itkisi** katalogdaki tek motor değeri değildir: dört motor aynı anda tam gaz çekince pil sarkar ve her motor tek başına verdiğinden azını verir.' },
      { table: { head: ['Tür', 'T/W', 'Askı gazı', 'Uçuş'], rows: [['Kameralı / F450', '3–5', '%35–45', '12–20 dk'], ['5" freestyle', '8–12', '%20–30', '3–6 dk agresif'], ['7" uzun menzil', '4–6', '%25–35', '15–30 dk'], ['Kargo heksa', '2,5–3,5', '%45–55', '10–18 dk']] } },
      { p: 'Atölyedeki üç hazır tasarımın hesaplanmış değerleri (5 inç freestyle’ı uygulamada kendin okuyacaksın):' },
      { table: { head: ['Hazır tasarım', 'Ağırlık', 'T/W', 'Askı gazı', 'Askı süresi', 'Agresif süre'], rows: [designRow('whoop'), designRow('lr7'), designRow('hex')] } },
      { h: 'Askı noktası' },
      { p: 'Askıda her motor ağırlığın 1/n’ini taşır. Atölye bu itki için motor–pervane–pil denge noktasını çözer: **V_eff = d·V_pil**, **I = (V_eff − ω/Kv)/Rm**, motor torku = pervane torku. Sonuç: askı gazı, akım, verim (g/W) ve uçuş süresi.' },
      { p: `Bu üç eşitliği sırayla oku. ESC gazı **d** oranında açık kalan bir anahtardır, motor ortalamada pil geriliminin d katını görür. Akım, bu gerilim ile motorun ters geriliminin farkından doğar (21.2). Devir, motorun torku pervanenin istediği torka eşit olana kadar değişir. **Askı gazı**, bu dengede toplam itkinin ağırlığa eşit olduğu gazdır. Kaba bir üst sınır istersen itkinin gazın karesiyle arttığını varsay: gaz ≈ 1/√(T/W). Heksa için bu %${bin(100 / Math.sqrt(HX6.tw))} verir; atölye pil sarkmasını da çözdüğü için %${bin(HX6.hoverThr * 100)} bulur.` },
      { box: 'tip', text: 'Askı gazı %50’yi geçiyorsa drone rüzgâra ve ani manevraya cevap veremez; %20’nin altındaysa gaz çubuğu çok hassaslaşır. Kameralı uçuş için %30–45 rahat bir aralıktır.' },
      { h: 'Akım bütçesi ve güç dağıtımı' },
      { fig: powerFig, caption: 'Güç dağıtımı: pil bütün motorların toplam akımını verir, her ESC kanalı kendi motorunun akımını taşır. Uçuş kartı ve alıcı ESC’nin 5 V çıkışından (BEC) beslenir.' },
      { list: ['**ESC**: amper değeri, tek motorun tam gazdaki akımından büyük olmalı. Atölye %85’in üstünde sarı, %100’ün üstünde kırmızı uyarı verir.', '**Pil**: C × Ah, bütün motorların toplam akımını karşılamalı. Kısa süreli aşım (patlama) kabul edilir, sürekli aşım pili şişirir.', '**Motor**: kendi en büyük akımı vardır; fazla büyük pervane ya da fazla hücre bu sınırı aşar ve sargıyı yakar.', '**Kablo ve konnektör**: 150 A ince kabloyu lehiminden söker. Atölye kablolar için 4 mΩ ek direnç sayar.'] },
      { h: 'Ağırlık sarmalı' },
      { p: 'Daha büyük pil daha uzun uçuş verir, ama daha ağırdır → askı akımı artar → kazanç azalır. Bir noktadan sonra pil büyütmek süreyi **kısaltır**. Uzun menzil için düşük KV + büyük pervane + yüksek enerji yoğunluklu **Li-ion** iyi bir çözümdür (ama C değeri düşüktür).' },
      { fig: spiralFig, caption: `Basit model: 5 inç gövdeye (pilsiz ${bin(SP.m0)} g) aynı hücre tipinden gittikçe büyük pil takılıyor. Askı akımı ağırlığın 1,5’inci kuvvetiyle artar; süre önce uzar, sonra kısalır.` },
      { p: `Eğrinin tepesi, pilin ağırlığı drone’un geri kalanının iki katına ulaştığı yerdedir (burada yaklaşık ${bin(SP_BEST / 100) * 100} mAh). Gerçekte oraya varılmaz: çok önce askı gazı %50’yi aşar ve drone uçulmaz hâle gelir.` },
      { example: { title: 'Örnek 1: Heksa kargonun T/W oranı', q: `Heksa kargo tasarımının kalkış ağırlığı ${bin(HX6.weight.total)} g (500 g yük dahil). Altı motor tam gazda toplam ${bin(gTot(HX6))} g itki veriyor. T/W kaç? Askıda her motor kaç gram taşır?`, steps: [`T/W = ${bin(gTot(HX6))} / ${bin(HX6.weight.total)} = ${fmt(gTot(HX6) / HX6.weight.total, 2)}.`, `Askıda motor başına: ${bin(HX6.weight.total)} / 6 = ${bin(HX6.weight.total / 6)} g.`, `Motor başına tam gaz itkisi ${bin(gTot(HX6) / 6)} g olduğundan askıda itkinin %${bin((HX6.weight.total / gTot(HX6)) * 100)}’i kullanılır.`], result: `T/W ≈ ${fmt(HX6.tw, 1)}: kargo için yeterli, akrobasi için az. Yükü artırırsan oran hızla 2’ye yaklaşır.`, verify: [gTot(HX6) / HX6.weight.total, HX6.tw, 1e-6] } },
      { example: { title: 'Örnek 2: 7 inç uzun menzilin askı süresi', q: `7 inç tasarım askıda pilden ${fmt(LR.hover.Ibat, 2)} A çekiyor. Pil 6S ${LR_B.mah} mAh Li-ion (kullanılabilir kapasite %85). Rüzgâr ve manevra için %10 pay bırakırsan askı süresi kaç dakika?`, given: [`kapasite = ${fmt(LR_B.mah / 1000, 1)} Ah`, 'kullanılabilir oran = 0,85 (LiPo’da 0,80)', 'pay çarpanı = 0,9'], steps: [`Kullanılabilir yük: ${fmt(LR_B.mah / 1000, 1)} × 0,85 = ${fmt((LR_B.mah / 1000) * 0.85, 2)} Ah.`, `Saat olarak süre: ${fmt((LR_B.mah / 1000) * 0.85, 2)} / ${fmt(LR.hover.Ibat, 2)} = ${fmt(((LR_B.mah / 1000) * 0.85) / LR.hover.Ibat, 3)} sa.`, `Dakika ve pay: ${fmt(((LR_B.mah / 1000) * 0.85) / LR.hover.Ibat, 3)} × 60 × 0,9 ≈ ${fmt(LR_T, 1)} dk.`], result: `Yaklaşık ${bin(LR_T)} dakika. Aynı drone agresif uçuşta ${fmt(LR.tAgg, 1)} dakika dayanır: ortalama akım iki katını geçer.`, verify: [LR_T, LR.tHover, 1e-6] } },
      { example: { title: 'Örnek 3: 5 inç freestyle’ın akım bütçesi', q: `5 inç freestyle tam gazda motor başına ${fmt(FS.full.motor.I, 1)} A, pilden toplam ${bin(FS.full.Ibat)} A çekiyor. ESC ${FS.parts.esc.amps} A, pil ${FS_B.mah} mAh ${FS_B.c}C. ESC ve pil yeterli mi?`, steps: [`ESC: ${fmt(FS.full.motor.I, 1)} / ${FS.parts.esc.amps} = %${bin((FS.full.motor.I / FS.parts.esc.amps) * 100)}. Sınırın altında ama pay az.`, `Pilin sürekli sınırı: ${fmt(FS_B.mah / 1000, 1)} Ah × ${FS_B.c} = ${bin((FS_B.mah / 1000) * FS_B.c)} A.`, `Pilin gördüğü yük: ${bin(FS.full.Ibat)} A / ${fmt(FS_B.mah / 1000, 1)} Ah = ${bin(FS.cLoad)}C.`], result: `ESC dayanır. Pil ise tam gazda ${bin(FS.cLoad)}C ile ${FS_B.c}C sınırını aşar: atölyenin sarı uyarısı budur. Freestyle’da tam gaz birkaç saniye sürdüğü için kabul edilir.`, verify: [FS.full.Ibat / (FS_B.mah / 1000), FS.cLoad, 1e-9] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'T/W’yi katalogdaki “tek motor, taze pil” itkisinden hesaplamak. Dört motor birlikte tam gaz çekince pil sarkar; gerçek toplam itki dört katın belirgin biçimde altında kalır.' },
      { box: 'mistake', text: 'Uçuş süresini uzatmak için durmadan pil büyütmek. Kazanç küçülür, askı gazı yükselir. Önce verimi artır: daha büyük pervane, daha düşük KV, daha hafif gövde.' },
      { box: 'warn', text: 'Atölyedeki **⛔ kırmızı** uyarılar (pervane gövdeye sığmıyor, ESC/pil aşırı akım) gerçek hayatta yanık ya da kırık demektir. **⚠ sarı** uyarılar sınırda çalışma demektir.' },
      { h: 'Atölye ve gerçek drone' },
      { p: 'Atölye pil sarkmasını, ESC kaybını ve ağırlık merkezinin kaymasını hesaba katar. Hava yoğunluğunu deniz seviyesinde sabit alır; yüksek rakım ve sıcak hava modellenmez. Pervanelerin birbirinin ve gövdenin hava akışını bozması da hesapta yoktur: gerçek drone’da itki hesabın biraz altında kalır.' },
      { recap: ['T/W = toplam tam gaz itkisi / kalkış ağırlığı; kullanım amacına göre 2 ile 12 arasında seçilir.', 'Askı gazı %50’nin altında olmalı; kaba üst sınır 1/√(T/W).', 'Akım bütçesi: ESC motor akımından, pilin C × Ah değeri toplam akımdan büyük olmalı.', 'Uçuş süresi ≈ kullanılabilir Ah / ortalama akım × 60; atölye ayrıca %10 pay düşer.', 'Ağırlık sarmalı: pili büyütmenin getirisi azalır, bir noktadan sonra süre kısalır.'] },
      { check: [{ q: 'Kalkış ağırlığı 1200 g, dört motorun her biri tam gazda 900 g veriyor. T/W kaç ve bu drone ne için uygun?', a: '3600 / 1200 = 3. Sakin kameralı uçuş için uygun; akrobasi için az.' }, { q: 'T/W = 4 olan bir drone için kaba askı gazı tahmini nedir?', a: '1/√4 = 0,5, yani en çok %50. Pil sarkması hesaba katılınca gerçek değer bunun altında çıkar.' }, { q: 'Tek motor tam gazda 25 A çekiyor. 20 A, 30 A ve 45 A ESC’lerden hangisi en hafif güvenli seçimdir?', a: '30 A: akım sınırın %83’ünde kalır. 20 A yanar, 45 A gereksiz ağırlıktır.' }, { q: 'Aynı kapasitede LiPo yerine Li-ion takınca neden daha uzun uçulur ama tam gaz zayıflar?', a: 'Li-ion gram başına daha çok enerji taşır ve daha derin boşaltılabilir, ama C değeri düşük, iç direnci yüksektir: yüksek akımda gerilimi çok sarkar.' }, { q: 'Drone’a 150 g’lık kamera ekledin. Hangi üç değer kötüleşir?', a: 'T/W düşer, askı gazı ve askı akımı artar, dolayısıyla uçuş süresi kısalır.' }] },
    ],
    world: { drone: { tab: 'design' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Tasarla** sekmesi.',
    steps: [
      { text: 'Drone atölyesinde **Tasarla** sekmesini aç ve **5" Freestyle (4S)** hazır tasarımını seç.', check: () => drone()?.sel?.frame === 'fs5', why: 'Hazır tasarım gerçekçi bir başlangıçtır: 2207 motor, 5" pervane, 4S 1300 mAh.' },
      { kind: 'measure', text: 'Kartlarda **itki/ağırlık** oranı kaç?', unit: '', answer: () => drone()?.design?.tw ?? 8.5, tol: 0.05, why: '4 × ~1,85 kg itki / ~0,55 kg ≈ 8,5: freestyle için tipik.' },
      { kind: 'calc', text: 'Kalkış ağırlığı **870 g**, dört motorun toplam tam gaz itkisi **3490 g**. T/W kaç?', unit: '', answer: 4.01, tol: 0.02, why: '3490 / 870 ≈ 4,0: kameralı drone için uygun, akrobasi için az.' },
      { kind: 'predict', text: '5" tasarıma **4S 1300** yerine çok daha büyük bir pil takarsan askı gazı ne olur?', options: ['Düşer', 'Artar (ağırlık arttı)', 'Değişmez', 'Sıfır olur'], answer: 1, why: 'Ağırlık arttıkça askıda gereken itki ve gaz artar; manevra payı azalır.' },
      { text: '**Tasarım görevi:** Parçaları değiştirerek **T/W ≥ 4** ve **agresif uçuş süresi ≥ 8 dk** olan, kırmızı uyarısı olmayan bir tasarım yap.', check: () => { const A = drone()?.design; return !!A && A.tw >= 4 && A.tAgg >= 8 && !A.warn.some((w) => w.level === 'err'); }, why: 'Düşük KV motor + büyük pervane + Li-ion pil: verim (g/W) yükselir, uçuş süresi uzar.' },
    ],
    quiz: [
      { q: 'T/W = 1 olan drone?', options: ['Hızla tırmanır', 'Ancak tam gazda asılı kalır', 'Uçamaz', 'Ters uçar'], answer: 1, explain: 'Hiç manevra payı yok.' },
      { q: 'Askı gazı %75 çıktı. Ne yapılmalı?', options: ['Daha ağır pil', 'Daha güçlü motor/pervane ya da daha hafif gövde', 'PID artır', 'Hiçbir şey'], answer: 1, explain: 'Askı gazı ~%50’nin altında olmalı ki manevra ve rüzgâr payı kalsın.' },
    ],
    summary: ['T/W: manevra payı; askı gazı ≤ %50.', 'Uçuş süresi ≈ 0,8·Ah / I_ort; ağırlık sarmalına dikkat.', 'Kırmızı uyarı = gerçek hayatta arıza.'],
    further: 'Heksa kargo tasarımında yükü 500 g’dan 900 g’a çıkar; T/W hangi değerin altına düşünce atölye uyarı veriyor?',
  },

  // ------------------------------------------------------------------ 21.4 PID
  {
    id: 'l21-pid',
    level: 21,
    title: '21.4 Uçuş kartı ve PID ayarı',
    tagline: 'Hedef açıya hızlı, aşmadan, salınmadan',
    duration: '45 dk',
    parts: ['Drone atölyesi (PID ayarı)'],
    goals: ['Çift döngülü (açı → oran) kontrolü anlamak', 'Adım cevabında yükselme, aşım ve oturma süresini okumak', 'P, D ve FF ile cevabı düzeltmek'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Dört pervaneli bir drone kendi hâline bırakılırsa bir saniyeden kısa sürede devrilir: onu havada tutan, saniyede yüzlerce kez düzeltme yapan uçuş kartıdır. Aynı gövde kötü PID ayarıyla titrer, motorlarını ısıtır ve videoyu jöle gibi sallar; iyi ayarla raya oturmuş gibi uçar. Parçaları değiştirmeden, yalnızca üç dört sayıyla.' },
      { h: 'Kontrol döngüleri' },
      { p: 'Uçuş kartı saniyede binlerce kez jiroskobu okur. **Dış döngü** (açı modu) açı hatasını istenen **dönüş hızına** çevirir; **iç döngü** (oran PID) bu hıza ulaşmak için motorlara fark komutu verir. **Mikser** roll/pitch/yaw komutlarını dört motora dağıtır.' },
      { fig: sketch(`${ARROW_DEF}${sym.box(55, 70, 70, 36, 'açı P')}${sym.arrow(90, 70, 135, 70, 'ω hedef')}${sym.box(175, 70, 70, 36, 'oran PID')}${sym.arrow(210, 70, 245, 70)}${sym.box(280, 70, 60, 36, 'mikser')}${sym.arrow(310, 70, 350, 70, 'M1–4')}${sym.text(190, 140, 'jiroskop (gyro) → iç döngü, açı tahmini → dış döngü')}`, 380, 160), caption: 'İç içe iki döngü: dıştaki “hangi hızla dönmeliyim” der, içteki o hızı tutturur.' },
      { p: '**Neden iki döngü?** Jiroskop dönüş **hızını** doğrudan ve çok az gecikmeyle ölçer; açı ise hesapla tahmin edilir ve daha yavaştır. Hızlı ölçülen büyüklüğü içte, yavaş olanı dışta denetlemek hem kararlı hem çevik bir sistem verir. Motorlar ise yalnızca itki üretebilir: bir ekseni döndürmenin tek yolu bir taraftaki motorları hızlandırıp karşı taraftakileri yavaşlatmaktır.' },
      { fig: quadFig, caption: 'Üstten X düzeni. Komşu pervaneler zıt yönde döner; böylece gövdeye verdikleri tepki torkları birbirini götürür ve drone kendi ekseninde dönmez.' },
      { table: { head: ['İstek', 'Hızlanan motorlar', 'Yavaşlayan motorlar'], rows: [['Sağa yat (roll)', 'sol: M3, M4', 'sağ: M1, M2'], ['Burnu indir, ileri git (pitch)', 'arka: M2, M3', 'ön: M1, M4'], ['Sağa dön (yaw)', 'saat tersi dönenler: M1, M3', 'saat yönü dönenler: M2, M4'], ['Yüksel', 'hepsi', 'yok']] } },
      { p: 'Yaw satırı en az sezgisel olanıdır: pervane bir yöne dönerken gövdeyi ters yöne iter. Saat yönünün tersine dönen iki pervaneyi hızlandırırsan gövde saat yönünde, yani sağa döner. Toplam itki değişmediği için drone yükselmez.' },
      { h: 'Terimler' },
      { table: { head: ['Terim', 'Etkisi', 'Fazlası'], rows: [['P', 'hataya orantılı tepki: hız', 'aşım, hızlı titreşim'], ['I', 'kalıcı hatayı ve rüzgârı siler', 'yavaş salınım, “I-windup”'], ['D', 'hatanın değişimine karşı: sönüm', 'gürültü, motor ısınması'], ['FF (ileri besleme)', 'çubuk hareketine doğrudan tepki', 'aşım (P’den bağımsız)']] } },
      { p: '**Hata**, hedef ile ölçüm arasındaki farktır. Bir benzetme: direksiyonu şeride göre çeviren sürücü. P “şeritten ne kadar uzağım” diye bakar, I “uzun süredir hep aynı yana mı kayıyorum” diye, D “şeride ne hızla yaklaşıyorum, frenlemeli miyim” diye. Benzetmenin bozulduğu yer: sürücü yolu **görür** ve virajı önceden alır; PID yalnızca geçmişe ve şimdiye bakar. Önceden davranmayı FF sağlar: çubuk oynar oynamaz, hata oluşmasını beklemeden komut verir.' },
      { code: `// Oran döngüsünün bir turu (sadeleştirilmiş), dt = 0,002 s
hata = hedef - olcum;
P = Kp * hata;
I = I + Ki * hata * dt;               // birikir: kalıcı hatayı siler
D = -Kd * (olcum - oncekiOlcum) / dt; // ölçümün değişimine karşı fren
komut = P + I + D + FF;
oncekiOlcum = olcum;` },
      { p: 'D terimi hatadan değil **ölçümden** alınır: çubuğu aniden oynattığında hedef sıçrar, hatanın türevi dev bir “tekme” üretirdi. Ölçüm ise sıçramaz. I terimi motorlar doyduğunda (tam gaz ya da rölanti) dondurulur; yoksa birikmeye devam eder ve drone hedefi geçtikten sonra da uzun süre aynı yöne iter (**windup**).' },
      { h: 'Adım cevabını okumak' },
      { fig: stepFig, caption: 'Şematik adım cevabı: hedef (kesikli) aniden değişir; az sönümlü sistem hedefi aşar ve salınır, iyi ayarlı sistem hızla oturur.' },
      { p: '**Yükselme süresi** (%10 → %90), **aşım** (% olarak hedefin ne kadar üstüne çıktı), **oturma süresi** (±%5 bandına girip kaldığı an), **salınım** sayısı. İyi bir ayar: hızlı yükselme, %10’dan az aşım, salınım yok.' },
      { steps: ['Hazır bir profille başla ve **oran darbesi**ni çalıştır: önce iç döngü ayarlanır.', 'Cevap yavaşsa P’yi artır; aşım ve hızlı titreşim başlayınca bir adım geri al.', 'Aşımı D ile söndür. D’yi gereğinden fazla açma: gürültüyü motorlara taşır.', 'Çubuk tepkisi geç geliyorsa FF ekle; aşım FF’den geliyorsa azalt.', 'Askıda yavaş kayma ya da kalıcı hata varsa I’yı artır. En son açı adımıyla dış döngüye bak.'] },
      { example: { title: 'Örnek 1: Aşım yüzdesi', q: `Oran darbesinde hedef ${OVX.sp} °/s. Grafikte cevabın tepesi ${OVX.peak} °/s. Aşım yüzde kaç? ±%5 oturma bandı hangi aralıktır?`, steps: [`Aşım = (tepe − hedef) / hedef = (${OVX.peak} − ${OVX.sp}) / ${OVX.sp} = ${fmt(OV_PCT / 100, 3)}.`, `Yüzde olarak %${fmt(OV_PCT, 1)}.`, `Oturma bandı: ${OVX.sp} ± ${fmt(OVX.sp * 0.05, 1)} → ${fmt(OVX.sp * 0.95, 1)} ile ${fmt(OVX.sp * 1.05, 1)} °/s arası.`], result: `Aşım %${fmt(OV_PCT, 1)}: “%12’den az” hedefini tutturmaz. D’yi artırmak ya da P’yi biraz azaltmak gerekir.`, verify: [OV_PCT, 16.1616, 1e-4] } },
      { example: { title: 'Örnek 2: PID’in bir adımı', q: `Hedef ${PIDX.sp} °/s, jiroskop ${PIDX.y} °/s okuyor; bir önceki okuma ${PIDX.yPrev} °/s idi. dt = ${fmt(PIDX.dt, 3)} s, Kp = ${fmt(PIDX.kp, 3)}, Ki = ${fmt(PIDX.ki, 2)}, Kd = ${sci(PIDX.kd, 0)}, I’nın eski değeri ${fmt(PIDX.iPrev, 3)}. Bu turda komut kaç olur? (FF = 0)`, steps: [`Hata = ${PIDX.sp} − ${PIDX.y} = ${PID_E} °/s.`, `P = ${fmt(PIDX.kp, 3)} × ${PID_E} = ${fmt(PID_P, 3)}.`, `I = ${fmt(PIDX.iPrev, 3)} + ${fmt(PIDX.ki, 2)} × ${PID_E} × ${fmt(PIDX.dt, 3)} = ${fmt(PID_I, 3)}.`, `Ölçümün değişim hızı = (${PIDX.y} − ${PIDX.yPrev}) / ${fmt(PIDX.dt, 3)} = ${bin(PID_DR)} °/s²; D = −${sci(PIDX.kd, 0)} × ${bin(PID_DR)} = ${fmt(PID_D, 3)}.`, `Komut = ${fmt(PID_P, 3)} + ${fmt(PID_I, 3)} − ${fmt(-PID_D, 3)} = ${fmt(PID_U, 3)}.`], result: `Komut ${fmt(PID_U, 3)} (gaz farkı olarak). P tek başına ${fmt(PID_P, 2)} isterdi; ölçüm hedefe hızla yaklaştığı için D bunun yarısını geri aldı. Sönüm tam olarak budur.`, verify: [PID_U, 0.061, 1e-6] } },
      { example: { title: 'Örnek 3: Mikser', q: `Toplam gaz ${fmt(MX.thr, 2)}. PID sağa yatış için ${fmt(MX.roll, 2)}, ileri yunuslama için ${fmt(MX.pitch, 2)} istiyor (yaw 0). Dört motorun komutu ne olur?`, given: ['Sağa yatış: sol motorlar +, sağ motorlar −', 'İleri: arka motorlar +, ön motorlar −'], steps: [`M1 (ön sağ) = ${fmt(MX.thr, 2)} − ${fmt(MX.roll, 2)} − ${fmt(MX.pitch, 2)} = ${fmt(MX_OUT[0], 2)}.`, `M2 (arka sağ) = ${fmt(MX.thr, 2)} − ${fmt(MX.roll, 2)} + ${fmt(MX.pitch, 2)} = ${fmt(MX_OUT[1], 2)}.`, `M3 (arka sol) = ${fmt(MX.thr, 2)} + ${fmt(MX.roll, 2)} + ${fmt(MX.pitch, 2)} = ${fmt(MX_OUT[2], 2)}.`, `M4 (ön sol) = ${fmt(MX.thr, 2)} + ${fmt(MX.roll, 2)} − ${fmt(MX.pitch, 2)} = ${fmt(MX_OUT[3], 2)}.`], result: `Komutlar ${MX_OUT.map((v) => fmt(v, 2)).join(' / ')}. Ortalamaları yine ${fmt(MX_OUT.reduce((a, b) => a + b, 0) / 4, 2)}: toplam itki yaklaşık aynı kalır, yalnızca dağılımı değişir.`, verify: [MX_OUT.reduce((a, b) => a + b, 0) / 4, MX.thr, 1e-9] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Aşımı görünce yalnızca P’yi kısmak: aşım azalır ama drone hantallaşır. Önce D ile sönüm ekle; P’yi ancak hızlı titreşim varsa azalt.' },
      { box: 'mistake', text: 'İki üç değeri aynı anda değiştirmek. Hangisinin neyi düzelttiğini bilemezsin. Her denemede tek değeri değiştir, manevrayı yeniden çalıştır, metrikleri karşılaştır.' },
      { h: 'Atölye ve gerçek drone' },
      { p: 'Atölyedeki PID sayıları Betaflight ölçeğindedir (dengeli profil: P 45, I 80, D 30, FF 120) ve gövdenin ataletine göre fiziksel kazançlara çevrilir; bu yüzden aynı sayılar küçük ve büyük drone’da makul uçar. Jiroskop gürültüsü, gazla artan gövde titreşimi ve motor gecikmesi modellenir. Eğik pervane ya da gevşek bir kol gibi mekanik arızalar modellenmez; gerçekte kötü ayarın en sık nedeni bunlardır.' },
      { box: 'tip', text: 'Gerçek drone’da D terimi gürültüyü de büyütür: D-terimi **alçak geçiren filtre**den geçer ve ölçümden (setpoint’ten değil) alınır. Motorlar sıcaksa D fazladır.' },
      { box: 'warn', text: 'Gerçek drone’da PID denemelerini pervaneler takılıyken masada yapma. Kötü bir ayar motorları bir anda tam gaza çıkarabilir; denemeyi açık alanda, drone’dan uzakta ve düşük irtifada yap.' },
      { recap: ['Dış döngü açı hatasını dönüş hızı hedefine, iç döngü (oran PID) hız hatasını motor komutuna çevirir.', 'Mikser: eksen komutları motor çiftleri arasında gaz farkı olarak dağıtılır; komşu pervaneler zıt döner.', 'P hız, D sönüm, I kalıcı hata, FF çubuk tepkisi.', 'Adım cevabı: yükselme süresi, aşım, oturma süresi ve salınım sayısıyla okunur.', 'Her denemede tek değeri değiştir; önce iç döngü, sonra dış döngü.'] },
      { check: [{ q: 'Hedef 300 °/s, tepe 318 °/s. Aşım yüzde kaç?', a: '(318 − 300) / 300 = %6. İyi ayar sınırının (%10) altında.' }, { q: 'D terimi neden hatadan değil ölçümden hesaplanır?', a: 'Çubuk aniden oynayınca hata sıçrar ve türevi çok büyük bir tekme üretir. Ölçüm sıçramaz; sönüm etkisi aynı kalır.' }, { q: 'Drone’u sola döndürmek (yaw) için hangi pervaneler hızlanır?', a: 'Saat yönünde dönenler (M2, M4): gövdeye saat yönünün tersine tepki torku verirler.' }, { q: 'Cevap hızlı ama hedef çevresinde saniyede 10–15 kez titriyor. İlk şüpheli hangisi?', a: 'P çok yüksek (ya da D çok düşük). P’yi azalt ya da D ile sönüm ekle.' }, { q: 'Askıda drone rüzgâra karşı hep birkaç derece yatık kalıyor ama düzeltmiyor. Hangi terim eksik?', a: 'I: sürekli bir dış etkiyi yalnızca biriken integral terimi tam olarak karşılar.' }] },
    ],
    world: { drone: { tab: 'pid' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **PID ayarı** sekmesi.',
    steps: [
      { text: 'PID sekmesinde **Oran darbesi (akro)** manevrasını çalıştır.', check: () => drone()?.tune?.kind === 'rate', why: 'Oran adımı iç döngüyü doğrudan dener: çubuk aniden tam sağa.' },
      { kind: 'measure', text: 'Metrik tablosunda **aşım** yüzde kaç?', unit: '%', answer: () => drone()?.tune?.metrics?.overshoot ?? 0, tol: 0.1, abs: 1, why: 'Dengeli profilde aşım ~%10: FF ve P birlikte hızlı tepki verir.' },
      { kind: 'predict', text: 'Roll **D**’yi 30’dan 5’e düşürürsen oran darbesinde ne görürsün?', options: ['Daha az aşım', 'Büyük aşım ve salınım', 'Hiç tepki yok', 'Daha yavaş yükselme, aşımsız'], answer: 1, why: 'Sönüm (D) azalınca P’nin itişini frenleyen kuvvet kalmaz.' },
      { text: 'Roll **P**’yi **110**’a, **D**’yi **5**’e çek ve oran darbesini yeniden çalıştır: **aşım %30’u aşsın**.', check: () => (drone()?.tune?.kind === 'rate' && (drone()?.tune?.metrics?.overshoot ?? 0) > 30) || false, why: 'Az sönümlü sistem: cevap hedefi aşar ve birkaç kez salınır (grafikte ~12 Hz titreşim).' },
      { text: '**Ayar görevi:** P, D ve FF’yi düzelt; oran darbesinde **aşım < %12**, salınım **≤ 1** olsun.', check: () => { const t = drone()?.tune; return t?.kind === 'rate' && t.metrics && t.metrics.overshoot < 12 && t.metrics.osc <= 1; }, why: 'D sönüm ekler, P’yi azaltmak itişi yumuşatır; FF çubuk tepkisini P’ye yük bindirmeden hızlandırır.' },
    ],
    quiz: [
      { q: 'Drone’un motorları uçuştan sonra çok sıcak ve titreşimli. Olası neden?', options: ['D çok yüksek', 'I çok düşük', 'Pil dolu', 'Pervane büyük'], answer: 0, explain: 'D gürültüyü büyütür: motorlar yüksek frekansta sürekli düzeltir.' },
      { q: 'Rüzgârda drone yavaşça bir yana kayıyor (açı modunda). Hangi terim düzeltir?', options: ['P', 'I', 'D', 'FF'], answer: 1, explain: 'Sürekli dış etkiye karşı integral birikir.' },
      { q: 'FF neye tepki verir?', options: ['Hataya', 'Çubuk (setpoint) değişimine', 'Pile', 'GPS’e'], answer: 1, explain: 'İleri besleme hatayı beklemeden komut verir.' },
    ],
    summary: ['Açı döngüsü → oran PID → mikser → motorlar.', 'Yükselme, aşım, oturma, salınım: adım cevabının dili.', 'P hız, D sönüm, I kalıcı hata, FF çubuk tepkisi.'],
    further: 'Gürültü kutusunu aç; D’yi 45’e çıkarınca motor komutlarındaki titreşim grafikte nasıl değişiyor?',
  },

  // ------------------------------------------------------------------ 21.5 uçuş modları
  {
    id: 'l21-mod',
    level: 21,
    title: '21.5 Uçuş modları',
    tagline: 'Akro, açı, irtifa tut, konum tut',
    duration: '35 dk',
    parts: ['Drone atölyesi (Uç)'],
    goals: ['Modların hangi sensörü ve döngüyü kullandığını bilmek', 'Klavye/joystick ile kalkış, askı ve iniş yapmak', 'Rüzgârda konum tutmayı gözlemek'],
    theory: [
      { h: 'Modlar' },
      { table: { head: ['Mod', 'Çubuk ne ister', 'Sensör', 'Bırakınca'], rows: [['Akro (oran)', 'dönüş hızı', 'jiroskop', 'olduğu açıda kalır'], ['Açı', 'eğim açısı', 'jiro + ivmeölçer', 'düzleşir, sürüklenir'], ['İrtifa tut', 'açı + tırmanma hızı', '+ barometre', 'yükseklik sabit'], ['Konum tut (GPS)', 'hız', '+ GPS/pusula', 'yerinde durur']] } },
      { h: 'Mode 2 kumanda' },
      { p: 'Sol çubuk: **gaz** (yukarı/aşağı) ve **yaw** (sola/sağa dönüş). Sağ çubuk: **pitch** (ileri/geri) ve **roll** (yana yatma). Atölyede klavye: **W/S** gaz, **A/D** yaw, **oklar** pitch/roll, **Boşluk** silahla, **T** otomatik kalkış, **L** iniş, **H** eve dönüş.' },
      { h: 'Güvenlik' },
      { p: 'Uçuş kartı ancak gaz sıfır ve drone düzken **silahlanır**. Kumanda sinyali kesilirse (**failsafe**) ya da pil kritikse otomatik iner; GPS varsa eve döner. Drone ters dönerse ya da çarparsa motorlar kapanır.' },
      { box: 'tip', text: 'Yeni başlayan için **Konum tut** en kolayı, **Akro** en zorudur ama freestyle ve yarış pilotları akroda uçar: drone tam olarak istediğin açıda kalır.' },
    ],
    world: { drone: { tab: 'fly' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Uç** sekmesi.',
    steps: [
      { text: '**Uç** sekmesinde silahla ve kalk (**T** otomatik kalkış ya da W): drone en az **2 m** yükselsin.', check: () => (drone()?.flight?.maxAlt ?? 0) >= 2, why: 'Otomatik kalkış irtifa döngüsüyle 2–3 m’ye çıkar, sonra kumandayı sana bırakır.' },
      { kind: 'predict', text: '**Açı** modunda sağ çubuğu bırakırsan drone ne yapar?', options: ['Olduğu eğimde kalır', 'Düzleşir ama rüzgârla sürüklenebilir', 'Yere iner', 'Ters döner'], answer: 1, why: 'Açı modu hedef eğimi sıfıra çeker; konum tutmadığı için rüzgâr onu sürükler.' },
      { text: '**İrtifa tut** ya da **Konum tut** kipinde **10 saniye** uç.', check: () => (drone()?.flight?.modeT ?? 0) >= 10, why: 'Barometre ve (varsa) GPS döngüleri gazı ve eğimi senin yerine ayarlar.' },
      { kind: 'calc', text: 'Drone 5 m/s rüzgârda açı modunda bırakıldı ve 4 s boyunca rüzgârla aynı hızda sürüklendi. Ne kadar kaydı?', unit: 'm', answer: 20, tol: 0.02, why: '5 × 4 = 20 m. Konum tut modu bu kaymayı GPS ile sıfıra çeker.' },
    ],
    quiz: [
      { q: 'Hangi modda çubuğu bırakınca drone olduğu açıda kalır?', options: ['Açı', 'Akro', 'Konum tut', 'İrtifa tut'], answer: 1, explain: 'Akro yalnızca dönüş hızını kontrol eder; hız sıfır → açı sabit.' },
      { q: 'İrtifa tutma için hangi sensör gerekir?', options: ['GPS', 'Barometre (ya da lidar)', 'Kamera', 'Pusula'], answer: 1, explain: 'Hava basıncı yükseklikle düşer.' },
    ],
    summary: ['Akro: oran; Açı: eğim; İrtifa: + barometre; Konum: + GPS.', 'Mode 2: sol gaz/yaw, sağ pitch/roll.', 'Silahlanma koşulları ve failsafe güvenlik içindir.'],
    further: 'Rüzgârı 6 m/s yap ve sırasıyla açı, irtifa ve konum modlarında askıda kal; hangisinde ne kadar sürüklendiğini karşılaştır.',
  },

  // ------------------------------------------------------------------ 21.6 otonom görev
  {
    id: 'l21-gorev',
    level: 21,
    title: '21.6 Otonom görev kodu',
    tagline: 'kalkis(), git(), in(): drone’u kodla uçur',
    duration: '45 dk',
    parts: ['Drone atölyesi (Görev)'],
    goals: ['Görev API’sini (kalkis, git, bekle, in, yukBirak) kullanmak', 'Koordinat sisteminde rota planlamak', 'Halka parkurunu ve hassas inişi kodla bitirmek'],
    theory: [
      { h: 'Görev kartı' },
      { p: 'Görev sekmesindeki kod Arduino’ya benzer: `setup()` bir kez çalışır. Hareket komutları **engelleyicidir**: `git(x, y, h)` drone hedefe varınca (ya da zaman aşımında) döner. Konumlar metre: **X doğu, Y kuzey, h yükseklik**. Uçuş kartı arka planda konum tutma ve PID döngülerini çalıştırır.' },
      { table: { head: ['Komut', 'Ne yapar'], rows: [['kalkis(h)', 'silahlan, h metreye tırman'], ['git(x, y, h)', 'noktaya uç (hizAyarla ile hız)'], ['ileri(m), don(°)', 'burnun yönüne göre hareket'], ['bekle(ms)', 'yerinde bekle'], ['in()', 'bulunduğu yere in, motorları kapat'], ['yukBirak()', 'paketi bırak'], ['irtifa(), konumX(), pil()', 'durum oku']] } },
      { h: 'Rota planlama' },
      { p: 'Engellerin üstünden geç: önce **yüksel**, sonra yatay git, hedefin üstünde **alçal**. Halkadan geçmek için halkanın **önündeki** ve **arkasındaki** noktaları sırayla ver: drone düz bir çizgide geçer.' },
      { fig: sketch(`${ARROW_DEF}${sym.dot(40, 130)}${sym.text(40, 150, 'ev (0,0)')}${sym.arrow(40, 130, 40, 60, 'kalkis(3)')}${sym.arrow(40, 60, 200, 60, 'git(12,0,3)')}${sym.box(130, 60, 10, 30)}${sym.arrow(200, 60, 320, 60)}${sym.arrow(320, 60, 320, 125, 'in()')}`, 380, 165) },
      { box: 'tip', text: 'Hassas inişte hedefin üstünde **alçalıp bekle** (`bekle(1500)`): drone sallanmayı bitirsin, sonra `in()`. Rüzgârlı görevde konum tutma her şeyi düzeltmez; düşük hız (`hizAyarla(2)`) daha isabetlidir.' },
    ],
    world: { drone: { tab: 'mission', mission: 'halka' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi.',
    steps: [
      { text: '**Görev** sekmesinde **Halka parkuru**nu seç ve örnek kodu çalıştır: dört halkadan sırayla geç.', check: () => { const m = drone()?.mission; return m?.id === 'halka' && m.ok; }, why: 'git() komutları her halkanın önünden ve arkasından geçen bir çizgi çizer.' },
      { kind: 'calc', text: 'Drone (0, 0)’dan (12, 16)’ya **4 m/s** ile düz uçuyor. Kaç saniye sürer?', unit: 's', answer: 5, tol: 0.03, why: 'Uzaklık √(12² + 16²) = 20 m; 20 / 4 = 5 s (hızlanma/yavaşlama hariç).' },
      { kind: 'predict', text: 'Hassas inişte `git()` ile hedefe varır varmaz `in()` dersen ne olur?', options: ['Tam merkeze iner', 'Sallanma bitmeden indiği için merkezden kayar', 'İnmez', 'Kalkış noktasına döner'], answer: 1, why: 'Drone hedefe varırken hâlâ biraz hızlıdır ve eğimlidir; kısa bekleme salınımı söndürür.' },
      { text: '**Kod görevi:** **Hassas iniş** görevini en az **★★** ile bitir (merkeze yakın in).', check: () => { const m = drone()?.mission; return m?.id === 'inis' && m.ok && m.stars >= 2; }, why: 'Yüksekten git → hedefin üstünde alçal → bekle → in: endüstriyel teslimat dronlarının iniş sırası.' },
      { text: '**Paket teslimatı** görevini bitir: paketi alana bırak ve eve dön.', check: () => { const m = drone()?.mission; return m?.id === 'teslimat' && m.ok; }, why: 'yukBirak() sonrası drone hafifler: askı gazı düşer, uçuş kartı I terimiyle bunu düzeltir.' },
    ],
    quiz: [
      { q: 'git(x, y, h) neden “engelleyici”dir?', options: ['Kod hata verir', 'Drone hedefe varmadan sonraki satıra geçilmez', 'Motoru durdurur', 'GPS’i kapatır'], answer: 1, explain: 'Sıralı görev mantığı basitleşir.' },
      { q: 'Bir binanın arkasındaki hedefe en güvenli rota?', options: ['Doğrudan alçak uçuş', 'Önce binadan yükseğe çık, sonra git, sonra alçal', 'Binanın içinden', 'Geri geri'], answer: 1, explain: 'Dikey ayırma çarpışmayı önler.' },
    ],
    summary: ['kalkis → git … → in; konumlar X doğu, Y kuzey, h yükseklik.', 'Yüksel → yatay git → alçal → bekle → in.', 'Görev kodu uçuş kartının üstünde çalışır; PID ve konum döngüleri arka planda.'],
    further: '**Kare çiz** görevinde köşelere `bekle(500)` ekleyerek ortalama sapmayı düşürmeyi dene; **Rüzgârlı gün**de hızı düşürmenin etkisini ölç.',
  },

  // ------------------------------------------------------------------ 21.7 engelden kaçınma ve keşif
  {
    id: 'l21-engel',
    level: 21,
    title: '21.7 Engel algılama ve keşif uçuşu',
    tagline: 'onMesafe() ile ağaçların arasından geç, hedefleri fotoğrafla',
    duration: '45 dk',
    parts: ['Drone atölyesi (Görev)', 'Ön engel sensörü (ToF)'],
    goals: ['ToF mesafe sensörünün ölçüm ışınını ve sınırlarını anlamak', 'Durma mesafesini hıza göre hesaplamak', 'Sensörle karar veren bir döngü kurmak (ara → kay → ilerle)', 'Nokta listesiyle keşif rotası yazmak'],
    theory: [
      { h: 'ToF: ışığın gidiş-dönüş süresi' },
      { p: 'Ön engel sensörü (VL53L1X benzeri) kızılötesi bir darbe gönderir ve yansımanın dönüş süresini ölçer: **d = c·t / 2**. Menzili birkaç metredir; ölçüm tek bir çizgi değil, **dar bir koni**dir. Atölyede `onMesafe()` burnun önündeki engele uzaklığı (m, en çok 4) verir; `mesafeYon(a)` burundan **a derece** sağa (+) ya da sola (−) bakar.' },
      { table: { head: ['Komut', 'Değer'], rows: [['onMesafe()', 'öndeki engele uzaklık (m); engel yoksa 4'], ['mesafeYon(35)', '35° sağdaki uzaklık'], ['mesafeYon(-35)', '35° soldaki uzaklık'], ['(sensör yoksa)', '−1']] } },
      { h: 'Durma mesafesi' },
      { p: 'Engeli gördüğün an duramazsın: önce kod döngüsü ve sensör gecikmesi (**tepki süresi t_r**), sonra fren (**a** yavaşlama). Toplam: **d = v·t_r + v² / (2a)**. Drone yatırarak fren yapar; 25° eğimle a ≈ g·tan25° ≈ 4,6 m/s². Hız iki katına çıkınca fren mesafesi **dört katına** çıkar: sık ağaçlıkta yavaş uç.' },
      { box: 'mistake', text: 'Sensör yalnızca burnun yönüne bakar. `git()` yalnızca uzun yolda burnu hedefe çevirir; yan yana kayarken burun eski yönde kalır. Ormanda önce `don(-90)` ile burnu kuzeye çevir, sonra kısa adımlarla ilerle.' },
      { h: 'Keşif rotası: diziler ve döngü' },
      { p: 'Birden çok hedef noktasını iki diziye yaz (`float hx[] = {…}`, `float hy[] = {…}`) ve `for` döngüsüyle sırayla git → bekle → `fotografCek()`. Fotoğraf yalnızca hedefin **2 m** yakınında ve **4–10 m** yükseklikte sayılır: kamera yere bakar, çok alçakta görüş alanı dar, çok yüksekte çözünürlük düşük.' },
      { box: 'tip', text: 'Görev sekmesinde 2B haritada drone’un izine bak: ormanda sıra önünde yana kaydığı “merdiven” deseni, sensörle karar verdiği yerlerdir.' },
    ],
    world: { drone: { tab: 'mission', mission: 'orman' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi. Orman görevi tasarıma ön engel sensörünü (ToF) kendisi ekler.',
    steps: [
      { text: '**Görev** sekmesinde **Orman geçidi**ni seç ve örnek kodu çalıştır: drone taçların altında kalarak açıklığa insin.', check: () => { const m = drone()?.mission; return m?.id === 'orman' && m.ok; }, why: 'Her sıranın önünde onMesafe() < 3 olunca drone yana kayar; geçidi bulunca ileri devam eder.' },
      { kind: 'calc', text: 'Drone **2 m/s** ile uçuyor, tepki süresi **0,2 s**, fren yavaşlaması **4 m/s²**. Engeli gördükten sonra kaç metrede durur?', unit: 'm', answer: 0.9, tol: 0.05, why: 'd = v·t_r + v²/(2a) = 2·0,2 + 4/8 = 0,4 + 0,5 = 0,9 m. Sensör eşiği (3 m) bunun epey üstünde: güvenli.' },
      { kind: 'predict', text: 'Aynı kodda `hizAyarla(1.5)` yerine `hizAyarla(6)` yazarsan en olası sonuç?', options: ['Daha hızlı ve aynı güvenlikte biter', 'Fren mesafesi ~16 kat artar; drone ağaca çarpabilir', 'Sensör daha uzağı görür', 'Drone yükselir'], answer: 1, why: 'v²/(2a): hız 4 kat → fren mesafesi 16 kat. Üstelik adımlar uzayınca sensör seyrek okunur.' },
      { text: '**Keşif görevi:** **Keşif turu**nu bitir: dört hedefin fotoğrafını çek ve eve in (en az ★★).', check: () => { const m = drone()?.mission; return m?.id === 'kesif' && m.ok && m.stars >= 2; }, why: 'Dizi + for döngüsü: aynı git → bekle → fotoğraf sırası her hedefe uygulanır; sabit noktalar yerine liste kullanmak rotayı değiştirmeyi kolaylaştırır.' },
      { kind: 'predict', text: 'Ormanda drone sıranın önünde **iki ağacın arasındaki dar boşluğu** (gövdeden biraz geniş) geçit sanıp girmeye çalışıyor. Hangi düzeltme en doğru?', options: ['Daha hızlı uç', 'Işını “şişir”: tek çizgi yerine gövde genişliği kadar şeridi ya da birkaç açıyı (±10°) kontrol et', 'Sensörü kapat', 'Daha yüksekten uç'], answer: 1, why: 'Tek çizgi ışın dar boşluğu açık görür; gövdenin kendisi + pervaneler sığmaz. Gerçek sistemler çoklu ışın ya da derinlik haritası kullanır.' },
    ],
    quiz: [
      { q: 'ToF sensörü 20 ns’lik gidiş-dönüş süresi ölçtü. Engel kaç metrede? (c = 3·10⁸ m/s)', options: ['6 m', '3 m', '1,5 m', '0,3 m'], answer: 1, explain: 'd = c·t/2 = 3·10⁸ · 20·10⁻⁹ / 2 = 3 m.' },
      { q: 'Hız iki katına çıkarsa fren (yavaşlama) mesafesi?', options: ['Aynı kalır', 'İki katına çıkar', 'Dört katına çıkar', 'Yarıya iner'], answer: 2, explain: 'v²/(2a): karesel.' },
      { q: 'Orman görevinde neden taçların üstünden uçmak yasak?', options: ['Pil biter', 'Görev, sensörle engelden kaçınmayı öğretmek için 4,5 m tavan koyar (gerçekte: GPS’siz orman altı, kablo, tavan vb.)', 'Rüzgâr yok', 'Kamera çalışmaz'], answer: 1, explain: 'Gerçek uygulamalarda (orman envanteri, bina içi, köprü altı) yükselmek her zaman mümkün değildir.' },
    ],
    summary: ['ToF: d = c·t/2; ölçüm dar bir konidir, burnun yönüne bakar.', 'Durma mesafesi = v·t_r + v²/(2a): sık engelde yavaş uç.', 'Karar döngüsü: ölç → (kapalıysa) yana kay → (açıksa) ilerle; hedef listesi için dizi + for.'],
    further: 'Orman kodunda yana kayma adımını 1,5 m’den 1 m’ye düşür ve süreyi karşılaştır; ardından mesafeYon(±20) ile iki açıyı daha kontrol ederek dar boşluklara hiç girmeyen bir sürüm yaz.',
  },
  {
    id: 'l21-platform',
    level: 21,
    title: '21.8 Hareketli hedefe hassas iniş',
    tagline: 'GPS ile yaklaş, kamerayla kilitlen, göreli konumla in',
    duration: '45 dk',
    parts: ['Drone atölyesi (Görev)', 'Aşağı bakan kamera (iniş işareti)'],
    goals: ['GPS ile göreli (kamera) konum ölçümünün farkını anlamak', 'Hareketli hedefe öngörüyle yaklaşmak', 'Güvenli bırakma yüksekliğini düşme hızından hesaplamak', 'Lidarın alttaki yüzeyi ölçtüğünü hesaba katmak'],
    theory: [
      { h: 'İki aşamalı yaklaşma' },
      { p: 'Uzaktayken araç konumu GPS’ten gelir (`hedefX/Y`): metre düzeyinde doğrudur, yaklaşmaya yeter. Güvertenin 1,6 × 1,0 m olduğunu düşün: iniş için **santimetre** gerekir. Aşağı bakan kamera iniş işaretini görünce (`isaretGor()`) **göreli** konumu verir (`isaretX/Y`): drone’un kendi GPS hatası bu farkta **sadeleşir**, çünkü hedef = kendi tahminim + göreli fark.' },
      { table: { head: ['Ölçüm', 'Kaynak', 'Doğruluk', 'Ne zaman'], rows: [['hedefX/Y', 'araçtaki GPS vericisi', '~1 m', 'uzaktan yaklaşma'], ['isaretX/Y', 'kamera + işaret', '~2 cm', 'işaret görüş alanındayken'], ['mesafe()', 'alttaki lidar', '~1 cm', 'alttaki yüzeye (güverteye!) uzaklık']] } },
      { h: 'Öngörü ve alçalma' },
      { p: 'Araç 1,2 m/s gider; hedefi o an olduğu yere verirsen drone hep geride kalır. Aracın hızını iki ölçüm arasındaki farktan kestir ve **biraz ilerisini** (≈ 0,6 s) hedefle. Yalnızca işaret ortadayken (**d < 0,4 m**) alçal, kaçırırsan yüksel: bu, gerçek hassas iniş sistemlerinin de kullandığı “**koni**” kuralıdır.' },
      { h: 'Ne zaman bırakmalı?' },
      { p: 'Güvertenin üstünde motorları kapatınca drone serbest düşer: çarpma hızı **v = √(2·g·h)**. 20 cm’den 2 m/s (iniş takımı dayanır), 1 m’den 4,4 m/s (kırılır). Uçuş kartı ayrıca, alçalma komutuna rağmen dikey hız sıfırsa (yüksek bir yüzeye değdi) kendiliğinden iner.' },
      { box: 'mistake', text: 'Lidarlı tasarımda `irtifa()` güvertenin üstüne gelince **birden düşer**: lidar alttaki yüzeyi (güverteyi) ölçer. Bırakma kararını “irtifa < 0,9 m” gibi yerden bir eşikle verirsen lidarlı drone güvertenin 0,9 m üstünde motor kapatır ve çarpar. Örnek kod `mesafe() >= 0` ile lidar olup olmadığına bakar.' },
    ],
    world: { drone: { tab: 'mission', mission: 'platform' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Hareketli araca iniş**.',
    steps: [
      { text: '**Hareketli araca iniş** görevini örnek kodla çalıştır: drone güvertedeki işarete insin (en az ★★).', check: () => { const m = drone()?.mission; return m?.id === 'platform' && m.ok && m.stars >= 2; }, why: 'GPS ile aracın üstüne gelir, işaret görününce göreli konumla kilitlenir, ortadayken alçalır ve güvertenin ~20 cm üstünde motorları kapatır.' },
      { kind: 'calc', text: 'Drone güvertenin **0,2 m** üstünde motorları kapattı. Güverteye çarpma hızı kaç m/s? (g = 9,81 m/s²)', unit: 'm/s', answer: 1.98, tol: 0.05, why: 'v = √(2·9,81·0,2) = √3,92 ≈ 1,98 m/s: iniş takımının dayanacağı bir hız.' },
      { kind: 'predict', text: 'Drone’un GPS’i 0,8 m kuzeye kaymış. Hedefi `konumX() + isaretX()` ile verdiğinde ne olur?', options: ['Drone da 0,8 m kuzeye iner', 'Kayma sadeleşir: hedef de aynı tahmin çerçevesinde olduğu için drone işarete iner', 'Drone hiç alçalmaz', 'İşaret görünmez olur'], answer: 1, why: 'Kendi tahmini konumuna, kamerayla ölçülen göreli farkı ekler; sonra yine aynı tahmine göre uçar. Ortak hata iki tarafta da vardır ve birbirini götürür.' },
      { kind: 'predict', text: 'Araç **daha hızlı** (3 m/s) gitseydi, öngörü süresini (0,6 s) ne yapmak gerekirdi?', options: ['Kısaltmak', 'Aynı bırakmak ya da biraz uzatmak; asıl sorun drone’un hızlanma gecikmesi', 'Sıfır yapmak', 'Negatif yapmak'], answer: 1, why: 'Öngörü, drone’un tepki gecikmesini telafi eder; hedef hızlandıkça gecikmenin yol karşılığı (v·t) büyür, kalan hata da artar.' },
    ],
    quiz: [
      { q: 'İşaret kamerası neden GPS’ten daha iyi iniş sağlar?', options: ['Daha uzaktan görür', 'Göreli konum verir; iki taraftaki ortak GPS hatası sadeleşir', 'Rüzgârı ölçer', 'Pil harcamaz'], answer: 1, explain: 'Hassas iniş göreli konumla yapılır (IR-LOCK, ArUco işaretleri, RTK GPS).' },
      { q: '1 m yükseklikten motor kapatan drone güverteye kaç m/s ile çarpar?', options: ['~1 m/s', '~2 m/s', '~4,4 m/s', '~10 m/s'], answer: 2, explain: 'v = √(2·9,81·1) ≈ 4,43 m/s: iniş takımının sınırının üstünde.' },
      { q: 'Lidarlı drone güvertenin üstüne gelince irtifa ölçümü neden aniden azalır?', options: ['Lidar bozulur', 'Lidar alttaki yüzeye uzaklığı ölçer; güverte yerden 0,68 m yüksek', 'Barometre karışır', 'GPS kopar'], answer: 1, explain: 'Menzil sensörü “yerden yükseklik” değil “alttaki yüzeye uzaklık” verir.' },
    ],
    summary: ['Uzakta GPS, yakında kamera: göreli ölçüm ortak hatayı sadeleştirir.', 'Hareketli hedefte hızı kestir, ilerisini hedefle; yalnızca ortadayken alçal.', 'Bırakma yüksekliği: v = √(2gh); lidar alttaki yüzeyi ölçer.'],
    further: 'Örnek kodda öngörü süresini 0 ve 1,2 s yapıp iniş süresini ve işarete uzaklığı karşılaştır; ardından alçalma hızını işaretin merkezden uzaklığına göre kademeli yap (yakında hızlı, kenarda yavaş).',
  },
  {
    id: 'l21-aski',
    level: 21,
    title: '21.9 Askılı yük: drone ve sarkaç',
    tagline: 'İpteki yük bir sarkaçtır: yavaş hızlan, salınımı bekle, yere koy',
    duration: '40 dk',
    parts: ['Drone atölyesi (Görev)', '3 m ip + paket'],
    goals: ['Askılı yükün sarkaç gibi davrandığını ve periyodunu hesaplamak', 'İvmenin yükü ne kadar açılandırdığını bulmak', 'Yükü havadan bırakmanın çarpma hızını hesaplamak', 'Sensörle (salınım, yukYerde) karar veren bir teslimat yazmak'],
    theory: [
      { h: 'İp gergin: drone + sarkaç' },
      { p: 'Yük drone’a **ip** ile bağlı: ip yalnızca **çeker**, iter. Kalkışta ip gevşektir; drone 3 m’yi geçince gerilir ve paketi yerden kaldırır. Havada paket, asılma noktası hareket eden bir **sarkaçtır**: küçük açılarda periyodu **T = 2π·√(L/g)**, kütleden bağımsızdır. 3 m ipte T ≈ 3,5 s.' },
      { p: 'Drone **a** ivmesiyle hızlanınca, ipin dengede durduğu açı **tan θ = a/g** olur: 2 m/s² için ~11,5°. Hızlanma bitince yük bu açıdan geri salınır; hava sürüklemesi dışında onu durduran bir şey yoktur. Yükün kütlesi drone’un %25’i olduğundan salınım drone’u da çeker.' },
      { table: { head: ['Büyüklük', 'Formül', '3 m ip'], rows: [['periyot', 'T = 2π√(L/g)', '3,5 s'], ['denge açısı', 'tan θ = a/g', 'a = 2 m/s² → 11,5°'], ['düşme çarpması', 'v = √(2gh)', '1 m → 4,4 m/s']] } },
      { h: 'Yumuşak teslimat' },
      { p: 'Paketi havadan bırakmak hem hedefi ıskalatır (salınım) hem de paketi kırar. Doğru sıra: **yavaş uç** (küçük ivme, küçük salınım), hedefte **salınımın dinmesini bekle** (`salinim()` birkaç derecenin altında kalsın), **adım adım alçal**, paket yere değince (`yukYerde()`) ip gevşer: o an ipi çöz.' },
      { box: 'mistake', text: 'Salınımı bekleme süresini sabit (ör. `bekle(3000)`) yazmak: rüzgârda ya da farklı bir tasarımda salınım daha uzun sürer. Sensöre bak: “5°’nin altında 0,5 s kaldıysa” devam et.' },
      { box: 'tip', text: 'Gerçek kargo dronları da aynı sorunla uğraşır: vinçlerdeki “salınım önleyici” (anti-sway) kontrol, asılma noktasını yükün hızına göre hafifçe ileri-geri oynatarak salınımı söndürür. `salinimX/Y()` ile bunu deneyebilirsin.' },
    ],
    world: { drone: { tab: 'mission', mission: 'aski' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Askılı yük**.',
    steps: [
      { text: '**Askılı yük** görevini örnek kodla çalıştır: paket alana yumuşakça konsun (en az ★★).', check: () => { const m = drone()?.mission; return m?.id === 'aski' && m.ok && m.stars >= 2; }, why: 'Yavaş seyir, hedefte salınımı bekleme ve 0,25 m’lik alçalma adımları paketi ~0,5 m/s ile yere koyar.' },
      { kind: 'calc', text: '3 m ipteki paketin salınım periyodu kaç saniye? (g = 9,81 m/s²)', unit: 's', answer: 3.47, tol: 0.05, why: 'T = 2π·√(3/9,81) = 2π·0,553 ≈ 3,47 s.' },
      { kind: 'calc', text: 'Drone yatayda **2 m/s²** ile hızlanıyor. İp düşeyle kaç derece açı yapar?', unit: '°', answer: 11.5, tol: 0.3, why: 'tan θ = a/g = 2/9,81 = 0,204 → θ ≈ 11,5°.' },
      { kind: 'predict', text: 'Paketi yerden **1 m** yüksekte bırakırsan ne olur?', options: ['Yumuşakça konar', 'Yere ~4,4 m/s ile çarpar; üstelik salınıyorsa hedeften kayar', 'Havada kalır', 'Drone düşer'], answer: 1, why: 'v = √(2·9,81·1) ≈ 4,4 m/s: hassas yük için fazla. Örnek kod paket yere değdikten sonra ipi çözer.' },
    ],
    quiz: [
      { q: 'Askılı yükün salınım periyodu neye bağlıdır?', options: ['Yükün kütlesine', 'İpin boyuna (ve g’ye)', 'Drone’un hızına', 'Pil gerilimine'], answer: 1, explain: 'T = 2π√(L/g): kütle sadeleşir. Uzun ip daha yavaş salınır.' },
      { q: 'Salınımı azaltmanın en basit yolu nedir?', options: ['Daha hızlı uçmak', 'Yavaş ve yumuşak hızlanmak, hedefte beklemek', 'İpi kısaltıp hızlı dönmek', 'Motorları kapatmak'], answer: 1, explain: 'Denge açısı ivmeyle orantılı: küçük ivme küçük salınım demektir.' },
      { q: 'Paket yere değince ip neden gevşer?', options: ['Paket hafifler', 'Yer paketi taşır; ip artık çekmek zorunda değildir', 'İp kopar', 'Drone yükselir'], answer: 1, explain: 'İp yalnızca çeker; zemin tepkisi ağırlığı karşılayınca gerilme sıfıra iner, salinim() de 0 olur.' },
    ],
    summary: ['İpteki yük sarkaçtır: T = 2π√(L/g), kütleden bağımsız.', 'İvme a → denge açısı tan θ = a/g; yavaş uç.', 'Salınımı sensörle bekle, yere koy, sonra ipi çöz.'],
    further: 'hizAyarla(2) yerine 6 ile uç: en büyük salınım ve bekleme süresi nasıl değişti? Sonra hedefte `yonel(14 − k·salinimX(), …)` gibi küçük düzeltmelerle salınımı söndürmeyi dene; k’nin işareti önemli.',
  },
  {
    id: 'l21-yasak',
    level: 21,
    title: '21.10 Yol planlama: yasak bölgeler ve BFS',
    tagline: 'Haritayı ızgaraya böl, genişlik öncelikli ara, ara noktaları kısalt',
    duration: '45 dk',
    parts: ['Drone atölyesi (Görev)'],
    goals: ['Haritayı hücrelere bölüp engelleri “kapalı hücre” olarak işaretlemek', 'Genişlik öncelikli aramanın (BFS) en kısa ızgara yolunu neden bulduğunu anlamak', 'onceki[] dizisiyle yolu hedeften geri izlemek', 'Görüş hattı kontrolüyle ızgara yolunu birkaç ara noktaya indirmek', 'GPS hatası için güvenlik payı bırakmak'],
    theory: [
      { h: 'Yasak bölge = kapalı hücre' },
      { p: 'Hastane, trafo merkezi ve okul gibi yerlerin üstü uçuşa yasaktır (gerçekte: havaalanı çevresi, askerî alan, kalabalık). Drone yükselerek kurtulamaz: **etrafından dolaşmak** gerekir. Bunu planlamanın en basit yolu haritayı **ızgaraya** bölmektir: her 2 m × 2 m hücre ya **açık** ya **kapalı**dır. `yasakMi(x, y, pay)` hücrenin merkezi, bölgenin **pay** kadar genişletilmiş hâlinin içindeyse 1 döndürür.' },
      { h: 'Genişlik öncelikli arama (BFS)' },
      { p: 'BFS başlangıç hücresinden başlar ve bir **kuyruk** kullanır: önce 1 adım uzaktaki komşuları, sonra 2 adım uzaktakileri… sırayla ziyaret eder. Her hücreyi ilk kez gördüğünde **nereden geldiğini** `onceki[hücre]` içine yazar. Hücreler mesafe sırasıyla çıktığı için hedefe ilk ulaşıldığında bulunan yol **en az adımlı** yoldur. Sonra hedeften başlayıp `onceki[]` zincirini izleyerek yolu geriye doğru çıkarırsın.' },
      { table: { head: ['Adım', 'Ne yapar'], rows: [['onceki[] = −1', 'hiçbir hücre ziyaret edilmedi'], ['kuyruğa başlangıcı koy', 'onceki[bas] = bas'], ['kuyruktan al, 4 komşuya bak', 'açık ve ziyaret edilmemişse onceki[] yaz, kuyruğa ekle'], ['hedef çıkınca dur', 'onceki[] zincirini hedeften geri izle']] } },
      { h: 'Merdivenden düz çizgiye' },
      { p: 'Dört komşulu ızgara yolu basamaklıdır: 26 hücrelik yol 50 m tutar ve drone her köşede yavaşlar. **Görüş hattı** ile kısalt: bulunduğun noktadan, yolda hedefe en yakın ve arada yasak bölge olmayan hücreye **doğrudan** git. Doğru parçasını 0,5 m adımla örnekleyip her noktayı `yasakMi` ile denemek yeterlidir. Örnek kodda yol üç ara noktaya iner: (2, 14) → (26, 18) → (26, 24), toplam ~44,5 m.' },
      { box: 'tip', text: 'Daha büyük haritalarda **A\*** algoritması BFS’nin akıllı hâlidir: kuyruğu “gidilen yol + hedefe kuş uçuşu” toplamına göre sıralar ve hedefe doğru olan hücreleri önce açar. Robot süpürgeler ve oyunlardaki karakterler yollarını böyle bulur.' },
      { box: 'mistake', text: 'Payı sıfır almak: plan bölgenin tam kenarından geçer, GPS’in ±1 m hatası ve köşelerdeki taşma drone’u bölgeye sokar. Pay en az GPS hatası + taşma kadar olmalı (örnekte 1,5 m); ama çok büyük pay dar geçitleri kapatır ve yol uzar.' },
    ],
    world: { drone: { tab: 'mission', mission: 'yasak' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Yasak bölgeler**.',
    steps: [
      { text: '**Yasak bölgeler** görevini örnek kodla çalıştır: drone bölgelere girmeden (26, 24) pistine insin (★★★).', check: () => { const m = drone()?.mission; return m?.id === 'yasak' && m.ok && m.stars >= 3; }, why: 'BFS en kısa ızgara yolunu bulur, görüş hattı onu üç ara noktaya indirir; 1,5 m pay GPS hatasını karşılar.' },
      { kind: 'calc', text: 'Izgara X ve Y’de **−10 … 34 m** aralığını **2 m** adımla kaplıyor (iki uç dahil). Toplam kaç hücre var?', unit: 'hücre', answer: 529, tol: 0.5, why: 'Her eksende (34 − (−10)) / 2 + 1 = 23 hücre; 23 × 23 = 529. Bu yüzden diziler 529 elemanlı.' },
      { kind: 'calc', text: 'BFS yolu **26 hücre** (başlangıç ve hedef dahil), hücreler 2 m arayla. Drone bu basamaklı yolu aynen uçsa kaç metre yol alır?', unit: 'm', answer: 50, tol: 0.5, why: '26 hücre arasında 25 adım vardır: 25 × 2 = 50 m. Görüş hattıyla kısaltılmış yol ~44,5 m.' },
      { kind: 'predict', text: 'Hedefe hiç yol yoksa (tüm geçitler kapalı) BFS ne yapar?', options: ['Sonsuza dek döner', 'Kuyruk boşalır ve onceki[hedef] −1 kalır: “yol yok” denebilir', 'En yakın bölgeden geçen bir yol döndürür', 'Rastgele bir yol bulur'], answer: 1, why: 'Her hücre en çok bir kez kuyruğa girer; açık hücreler bitince arama durur. Örnek kod bu durumda “Yol bulunamadı!” yazar ve kalkmaz.' },
    ],
    quiz: [
      { q: 'BFS neden en kısa (en az adımlı) ızgara yolunu bulur?', options: ['Rastgele denediği için', 'Hücreleri başlangıca uzaklık sırasıyla ziyaret ettiği için: hedefe ilk varış en kısa yoldandır', 'Her yolu sonuna kadar denediği için', 'Hedefe doğru baktığı için'], answer: 1, explain: 'Kuyruk “önce yakınlar” sırasını korur; bu, kenar ağırlıkları eşit olan ızgaralarda en kısa yolu verir.' },
      { q: 'onceki[] dizisi ne işe yarar?', options: ['Ziyaret sayısını tutar', 'Her hücreye hangi hücreden gelindiğini saklar; yol hedeften geri izlenir', 'Yasak hücreleri işaretler', 'Hızı saklar'], answer: 1, explain: '−1 = henüz ziyaret edilmedi; aynı dizi hem “görüldü mü” hem “nereden” bilgisini taşır.' },
      { q: 'Güvenlik payı neden gerekir?', options: ['Pil tasarrufu için', 'GPS hatası ve köşelerdeki taşma drone’u planlanan çizgiden saptırır', 'Yasak bölgeler hareket ettiği için', 'BFS daha hızlı çalışsın diye'], answer: 1, explain: 'Plan bölgelerin pay kadar dışından geçer; gerçek uçuştaki sapma bu payın içinde kalır.' },
    ],
    summary: ['Engeller → kapalı hücreler; pay GPS hatasını karşılar.', 'BFS + onceki[] → en kısa ızgara yolu, hedeften geri izlenir.', 'Görüş hattıyla basamakları birkaç ara noktaya indir.'],
    further: 'PAY’ı 0,5 ve 3 yap: hangisinde yol bulunamıyor, hangisinde bölgeye giriliyor? Ardından 8 komşulu ızgara dene (çapraz adımlar √2·H): görüş hattı kısaltması olmadan yol ne kadar kısalır?',
  },
  {
    id: 'l21-hat',
    level: 21,
    title: '21.11 Hat izleme: P denetimi ve ileri bakış',
    tagline: 'Hatta olan sapmayı düzelt, hat boyunca ileriye bak, virajda yavaşla',
    duration: '40 dk',
    parts: ['Drone atölyesi (Görev)', 'Aşağı bakan kamera'],
    goals: ['Kameranın yerde gördüğü alanın yükseklikle büyüdüğünü hesaplamak', 'Hedef noktayı “yana düzeltme + ileri bakış” olarak kurmak', 'İleri bakış mesafesi ve hızın viraj kesmeye etkisini görmek', 'Sapmayı karesel ortalamayla ölçmek'],
    theory: [
      { h: 'Kamera ne görür?' },
      { p: 'Aşağı bakan kameranın görüş açısı sabittir; yerde gördüğü dairenin yarıçapı **yükseklikle orantılı** büyür (örnekte ~0,45·h). 8 m’de ~3,6 m yarıçap: hat bu dairenin dışına çıkarsa **kaybolur**. Yüksek uçmak hattı tutmayı kolaylaştırır ama ayrıntı azalır; ağaçların (7 m) üstünde kalmak da gerekir.' },
      { h: 'Hedef = düzeltme + ileri bakış' },
      { p: 'Kamera iki şey söyler: hatta en yakın noktaya vektör **(hatX, hatY)** ve hattın o noktadaki **yönü**. Hedefi şöyle kur: **hedef = konum + KP·(hatX, hatY) + L·(cos a, sin a)**. İlk terim drone’u hattın üstüne çeker (P denetimi), ikincisi hat boyunca **L metre ileriye** taşır. Yalnız ilk terimle drone hattın üstünde durur; yalnız ikincisiyle hattan uzaklaşır. Kara araçlarındaki “saf takip” (pure pursuit) da aynı fikirdir.' },
      { table: { head: ['Ayar', 'Etki'], rows: [['L büyük', 'yumuşak ama virajın içinden keser'], ['L küçük', 'virajda hatta yakın ama yavaş ve titrek'], ['hız yüksek', 'virajlarda dışa açılır, sapma artar'], ['KP büyük', 'hızlı düzeltir; çok büyükse hat üstünde salınır']] } },
      { box: 'tip', text: 'Sapmayı **karesel ortalama** (RMS) ile ölç: √(Σd²/n). Büyük sapmalar karesiyle cezalandırılır; birkaç kötü viraj ortalamayı belirgin büyütür. Görev puanı da böyle hesaplanır.' },
      { box: 'mistake', text: 'Yönü hedef olarak vermek: `yonel(konumX() + cos(a), …)` gibi çok yakın bir hedef drone’u durdurup kaldırır, GPS gürültüsü sapmayı büyütür. İleri bakışı en az 2–3 m yap ve döngüyü ~10 Hz (bekle(100)) çalıştır.' },
    ],
    world: { drone: { tab: 'mission', mission: 'hat' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Boru hattı denetimi**.',
    steps: [
      { text: '**Boru hattı denetimi** görevini örnek kodla çalıştır: drone hattın %90’ından fazlasını izleyip eve insin (★★★).', check: () => { const m = drone()?.mission; return m?.id === 'hat' && m.ok && m.stars >= 3; }, why: 'Yana düzeltme (KP = 1,5) drone’u hattın üstünde tutar, 3 m ileri bakış hat boyunca taşır; 2 m/s’de virajlarda açılmaz.' },
      { kind: 'calc', text: 'Kamera yerde **0,45·h** yarıçaplı daire görüyor. Drone **8 m**’deyse hattı görmek için en çok kaç metre yana sapabilir?', unit: 'm', answer: 3.6, tol: 0.05, why: '0,45 × 8 = 3,6 m. 4 m’de bu 1,8 m’ye iner: alçak uçuşta hat kolayca kaybolur.' },
      { kind: 'calc', text: 'Drone hattın **1 m** solunda; hat tam kuzeye gidiyor. KP = 1,5, ileri bakış 3 m. Hedef nokta drone’dan kaç metre uzakta? (doğu 1,5 m, kuzey 3 m)', unit: 'm', answer: 3.35, tol: 0.05, why: '√(1,5² + 3²) = √11,25 ≈ 3,35 m. Hedef hem hatta doğru hem ileride: drone çapraz yaklaşır.' },
      { kind: 'predict', text: 'Hızı 2 m/s’den **3 m/s**’ye çıkarırsan sapma ne olur?', options: ['Değişmez', 'Virajlarda drone dışa açılır, ortalama sapma büyür', 'Azalır, çünkü daha az zaman geçer', 'Drone hattı hiç göremez'], answer: 1, why: 'Hızlı giden drone’un yönünü değiştirmesi için daha büyük ivme gerekir; konum denetimi gecikir ve virajın dışına taşar (örnekte 0,6 m → ~1,1 m).' },
    ],
    quiz: [
      { q: 'İleri bakış (L) terimi olmadan ne olur?', options: ['Drone daha hızlı gider', 'Drone hattın üstüne gelir ve orada durur; hat boyunca ilerlemez', 'Hattı kaybeder', 'Hiçbir şey'], answer: 1, explain: 'Yalnız düzeltme terimi hatta en yakın noktayı hedefler: varınca hedef konumla aynı olur.' },
      { q: 'Kamera neden yükseklikle daha geniş alan görür?', options: ['Daha parlak olduğu için', 'Görüş açısı sabit: yarıçap ≈ h·tan(açı/2), yükseklikle orantılı', 'Pil daha çok harcandığı için', 'Görmez'], answer: 1, explain: 'Aynı açı daha uzaktaki yerde daha büyük daire kaplar.' },
      { q: 'Sapmayı RMS ile ölçmek neyi öne çıkarır?', options: ['Küçük sapmaları', 'Büyük sapmaları (kareleri alındığı için)', 'Süreyi', 'Pil tüketimini'], answer: 1, explain: 'Birkaç kötü viraj RMS’i belirgin artırır; puan buna göre düşer.' },
    ],
    summary: ['Kamera alanı yükseklikle büyür: 0,45·h.', 'Hedef = konum + KP·sapma + L·yön (saf takip).', 'Hız ve L virajda kesmeyi belirler; RMS ile ölç.'],
    further: 'ILERI’yi 1,5 / 3 / 5 m ve hızı 2 / 3 m/s yap; görev sonucu yazan sapmayı bir tabloya geçir. Hangi birleşim en kısa sürede en az sapmayı veriyor?',
  },
  {
    id: 'l21-kule',
    level: 21,
    title: '21.12 Kule denetimi: kutupsal koordinat ve yönelim',
    tagline: 'Bir yapının çevresinde eşit aralıklı noktalar üret, kamerayı yapıya çevir',
    duration: '35 dk',
    parts: ['Drone atölyesi (Görev)', 'GPS + pusula', 'Ön kamera'],
    goals: ['Bir merkez çevresindeki noktaları kutupsal koordinatla (R, a) hesaplamak', 'Konum ile yönelimi (burun yönü) ayrı ayrı denetlemek', 'Bir noktaya dönmek için atan2 ile yön açısını bulmak', 'İç içe döngülerle (yükseklik × yan) denetim planı kurmak'],
    theory: [
      { h: 'Merkez çevresinde noktalar' },
      { p: 'Kule (TX, TY)’de ise ondan **R** uzaklıkta, **a** açısındaki nokta **x = TX + R·cos a**, **y = TY + R·sin a** olur (a = 0 doğu, 90° kuzey). Dört yan için a = 0°, 90°, 180°, 270°: `for (k = 0; k < 4; k++) a = k·π/2`. Daha çok fotoğraf istersen 8 ya da 12 eşit açı kullan.' },
      { h: 'Konum ayrı, yön ayrı' },
      { p: 'Çok rotorlu drone her yöne kayabilir: gittiği yön ile **burnunun baktığı yön** aynı olmak zorunda değil. `git()` burnu gidiş yönüne çevirir; kule için fotoğraf çekmeden önce burnu kuleye döndürmek gerekir: **bak(TX, TY)**. İçeride yapılan, hedef açıyı **atan2(TY − y, TX − x)** ile bulup yaw denetleyicisine vermektir.' },
      { table: { head: ['Yan', 'a', 'Nokta (R = 7)', 'Burun yönü'], rows: [['Doğu', '0°', '(17, 15)', '180° (batı)'], ['Kuzey', '90°', '(10, 22)', '270° (güney)'], ['Batı', '180°', '(3, 15)', '0° (doğu)'], ['Güney', '270°', '(10, 8)', '90° (kuzey)']] } },
      { p: 'Bir yandan ötekine düz uçarken yol kuleye **R·cos 45° ≈ 0,71·R** kadar yaklaşır. R = 7 m’de bu ~5 m: 3 m’lik kule için güvenli. R’yi çok küçültürsen köşeden geçerken kuleye çarparsın.' },
      { box: 'tip', text: 'Fotoğraftan önce kısa bir **bekle(500)** koy: dönüşten sonra drone birkaç derece salınır; fotoğrafın geçerli olması için kule kadrajın ±20° içinde olmalı.' },
      { box: 'mistake', text: '`git()` ile noktaya varıp hemen `fotografCek()` demek: burun gidiş yönüne baktığı için kamera kuleyi değil yanındaki boşluğu çeker. Görev sonucu “0/8 geçerli fotoğraf” der.' },
    ],
    world: { drone: { tab: 'mission', mission: 'kule' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Kule denetimi**.',
    steps: [
      { text: '**Kule denetimi** görevini örnek kodla çalıştır: drone 8 geçerli fotoğrafı çekip eve insin (★★★).', check: () => { const m = drone()?.mission; return m?.id === 'kule' && m.ok && m.stars >= 3; }, why: 'İç döngü dört yanı (a = k·90°), dış döngü iki yüksekliği dolaşır; bak() her fotoğraftan önce kamerayı kuleye çevirir.' },
      { kind: 'calc', text: 'Kule (10, 15)’te, R = 7 m. **a = 90°** (kuzey) noktasının **y** koordinatı kaç?', unit: 'm', answer: 22, tol: 0.05, why: 'y = 15 + 7·sin 90° = 22; x = 10 + 7·cos 90° = 10.' },
      { kind: 'calc', text: 'Drone (17, 15)’te, kule (10, 15)’te. Kuleye bakmak için burun açısı kaç derece olmalı? (0 = doğu, 90 = kuzey)', unit: '°', answer: 180, tol: 0.5, why: 'atan2(15 − 15, 10 − 17) = atan2(0, −7) = 180°: batıya bak.' },
      { kind: 'predict', text: 'Koddan **bak(TX, TY)** satırını silersen ne olur?', options: ['Hiçbir şey; drone zaten kuleye bakar', 'Fotoğraflar gidiş yönüne bakar; geçerli fotoğraf sayısı düşer (0/8)', 'Drone kuleye çarpar', 'Fotoğraf çekilmez'], answer: 1, why: 'git() burnu gidiş yönüne çevirir: doğudan kuzeye giderken burun kuzeybatıya bakar, kule güneyde kalır.' },
    ],
    quiz: [
      { q: 'Merkezden R uzaklıkta, a açısındaki noktanın x’i nedir?', options: ['TX + R·sin a', 'TX + R·cos a', 'R·a', 'TX·cos a'], answer: 1, explain: 'Kutupsal → kartezyen: x = R·cos a, y = R·sin a (merkeze eklenerek).' },
      { q: 'Çok rotorlu drone için “gittiği yön” ile “baktığı yön” arasındaki ilişki?', options: ['Her zaman aynı', 'Bağımsız: yaw ayrı denetlenir', 'Her zaman zıt', 'Baktığı yön değiştirilemez'], answer: 1, explain: 'Drone yatma ile her yöne kayar; yaw ayrı bir eksendir.' },
      { q: 'İki komşu yan noktası arasında düz uçarken kuleye en çok ne kadar yaklaşılır (R = 7)?', options: ['7 m', '~5 m (R·cos 45°)', '0 m', '3,5 m'], answer: 1, explain: 'Kirişin ortası merkeze R·cos(45°) uzaklıktadır.' },
    ],
    summary: ['Merkez çevresi: x = TX + R·cos a, y = TY + R·sin a.', 'Konum ve yaw ayrıdır: fotoğraftan önce bak() ile kameraya yön ver.', 'Kirişler kuleye 0,71·R kadar yaklaşır: R’yi güvenli seç.'],
    further: 'Dört yan yerine 8 eşit açı ve üç yükseklik (5, 10, 15 m) kullan; 24 fotoğraflık bir “sarmal” plan yap. Süre ve pil (mAh) nasıl değişiyor?',
  },
  {
    id: 'l21-cati',
    level: 21,
    title: '21.13 Çatı takibi: lidar, ön sensör ve yerden yükseklik',
    tagline: 'Altındaki yüzeyi lidarla, öndeki duvarı ön sensörle gör; önce yüksel, sonra ilerle',
    duration: '40 dk',
    parts: ['Drone atölyesi (Görev)', 'Alt lidar', 'Ön ToF sensörü'],
    goals: ['İrtifa (kalkış noktasına göre) ile yerden yüksekliği (AGL) ayırmak', 'Altındaki yüzeyin yüksekliğini irtifa − lidar ile bulmak', 'Lidarın yalnız aşağıyı gördüğünü, basamaklar için ileriye bakmak gerektiğini anlamak', '“Önce yükseklik, sonra ilerleme” kuralıyla güvenli denetim yazmak'],
    theory: [
      { h: 'İki farklı yükseklik' },
      { p: '**İrtifa** barometreyle ölçülür ve kalkış noktasına göredir; drone binanın üstünde de aynı kalır. **Yerden yükseklik (AGL)** ise altındaki yüzeye uzaklıktır: aşağı bakan **lidar** bunu ölçer ve bir çatının üstüne gelince birden küçülür. İkisinin farkı altındaki yüzeyin yüksekliğidir: **yüzey = irtifa − lidar**.' },
      { p: 'Uçuş kartı da lidarı kullanır: yere yakınken irtifa tahminini lidarla düzeltir. Ama lidar barometreyle 1 m’den fazla çelişiyorsa (bina üstü) bu düzeltmeyi bırakır; yoksa çatıya gelince “alçaldım” sanıp tırmanırdı.' },
      { h: 'Lidar yalnız aşağıyı görür' },
      { p: 'Önündeki bina senden yüksekse lidar onu ancak **üstüne geldiğinde** görür; o zaman çok geçtir: duvara çarparsın. Basamaklar için **ön sensör** (ToF, ~4 m menzil) gerekir: duvarı görünce dur ve duvarın görünmediği yüksekliğe kadar tırman. Duvarın üstü açıldığında bulunduğun yükseklik yaklaşık çatı yüksekliğidir: AGL kadar daha yüksel ve çatıya geç.' },
      { table: { head: ['Durum', 'Ne yap'], rows: [['Önde duvar (onMesafe < 1,5)', 'ilerleme, tırman'], ['Duvarın üstü açıldı', 'taban = irtifa + AGL'], ['Yükseklik hatası > 1 m', 'önce yüksekliği düzelt'], ['Yeni çatının üstündesin', 'taban’ı bırak, yüzey + AGL’yi izle']] } },
      { box: 'tip', text: 'Puan yol boyunca 0,5 m’lik hücrelerde ölçülür: duvar önünde durup tırmanmak tek hücre sayılır, ama tırmanırken ilerlemek birçok hücreyi bandın dışına taşır. Bu yüzden “önce yükseklik, sonra ilerleme”.' },
      { box: 'mistake', text: 'Yalnız lidarla AGL tutmak: düz zeminde ve aşağı basamakta işe yarar, ama 2 m’lik çatıdan 7 m’lik binaya geçerken drone duvara çarpar.' },
    ],
    world: { drone: { tab: 'mission', mission: 'cati' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Çatı takibi**.',
    steps: [
      { text: '**Çatı takibi** görevini örnek kodla çalıştır: drone yolun %75’inden fazlasında 1,5–4,5 m AGL’de kalsın ve piste insin (★★★).', check: () => { const m = drone()?.mission; return m?.id === 'cati' && m.ok && m.stars >= 3; }, why: 'Lidar yüzeyi, ön sensör basamağı gösterir; yükseklik hatası büyükken ilerlemeyen drone kenarlarda bile bandın içinde kalır.' },
      { kind: 'calc', text: 'İrtifa **10 m**, lidar **3 m** okuyor. Altındaki çatı kaç metre yüksekliğinde?', unit: 'm', answer: 7, tol: 0.05, why: 'Yüzey = irtifa − lidar = 10 − 3 = 7 m (2. bina).' },
      { kind: 'predict', text: 'Koddan ön sensör (onMesafe) kısmını silip yalnız “yüzey + 3” yüksekliğinde uçarsan ne olur?', options: ['Aynı başarıyla biter', '2 m’lik çatıda 5 m’de uçarken 7 m’lik binanın duvarına çarpar', 'Daha hızlı ve daha iyi biter', 'Kalkamaz'], answer: 1, why: 'Lidar yeni binayı ancak üstüne gelince görür; 5 m’deki drone 7 m’lik duvara o andan önce çarpar.' },
    ],
    quiz: [
      { q: 'İrtifa ile yerden yükseklik (AGL) arasındaki fark nedir?', options: ['Aynı şeydir', 'İrtifa kalkış noktasına, AGL altındaki yüzeye göredir', 'AGL her zaman büyüktür', 'İrtifa lidarla ölçülür'], answer: 1, explain: 'Bina üstünde AGL küçülür, irtifa değişmez.' },
      { q: 'Neden ön sensör gerekir?', options: ['Lidar pahalı olduğu için', 'Lidar yalnız aşağıyı görür; yüksek bir basamağı ancak üstüne gelince fark eder', 'GPS için', 'Gerekmez'], answer: 1, explain: 'Basamağı önceden görmek için ileriye bakan bir sensör gerekir.' },
      { q: '“Önce yükseklik, sonra ilerleme” kuralı neyi önler?', options: ['Pil tüketimini', 'Tırmanırken/inerken ilerleyip AGL bandının dışına çıkmayı (ve çarpmayı)', 'GPS hatasını', 'Rüzgârı'], answer: 1, explain: 'Yükseklik hatası büyükken ilerlemek, kenarlarda bandın dışında yol almak demektir.' },
    ],
    summary: ['AGL = irtifa − yüzey; yüzey = irtifa − lidar.', 'Lidar aşağıyı, ön sensör ileriyi görür: basamak için ikisi birlikte.', 'Yükseklik hatası büyükken ilerleme.'],
    further: 'ADIM’ı 1,5’ten 3’e, hızı 1,5’ten 3 m/s’ye çıkar: yolun yüzde kaçı bantta kalıyor, süre ne kadar kısalıyor? Sonra AGL’yi 2 m yap; ön sensörün tetik mesafesini neden büyütmen gerekir?',
  },
  {
    id: 'l21-ikmal',
    level: 21,
    title: '21.14 Rüzgârda hava ikmali: sürüklenmeyi hesapla',
    tagline: 'Paket rüzgârla birlikte düşer: bırakma noktasını rüzgâra karşı kaydır',
    duration: '35 dk',
    parts: ['Drone atölyesi (Görev)', 'Anemometre (ruzgarX/Y)', 'Paraşütlü yük'],
    goals: ['Paraşütlü yükün düşüş süresini yükseklik ve iniş hızından hesaplamak', 'Sürüklenme = rüzgâr × süre bağıntısını kullanmak', 'Türbülanslı ölçümü ortalamayla yumuşatmak', 'Bırakmadan önce durmanın (ilk hız) önemini görmek'],
    theory: [
      { h: 'Paket nereye düşer?' },
      { p: 'Paraşüt açılınca paket kısa sürede sabit bir iniş hızına (burada **~4 m/s**) ulaşır. **h** metreden bırakılan paket yaklaşık **t ≈ h / 4** saniyede yere iner. Bu sürede havayla birlikte hareket eder: yatayda **rüzgâr hızına** yetişir (~0,6 s) ve rüzgârla sürüklenir.' },
      { p: '**Sürüklenme ≈ rüzgâr × (t − 0,3 s)**. 14 m’den, 4 m/s rüzgârda: t ≈ 3,5 s → paket ~13 m sürüklenir. Bu yüzden bırakma noktası hedeften rüzgârın **geldiği yöne** doğru o kadar kaydırılır: **bx = hedefX − rüzgârX · t**, **by = hedefY − rüzgârY · t**.' },
      { table: { head: ['Etken', 'Etkisi'], rows: [['Daha yüksekten bırakmak', 't uzar, sürüklenme ve belirsizlik büyür'], ['Daha güçlü rüzgâr', 'sürüklenme rüzgârla doğru orantılı'], ['Drone hareket halindeyken bırakmak', 'paket drone’un hızıyla başlar, ek kayma'], ['Hamle (türbülans)', 'ölçüm oynar: birkaç saniye ortala']] } },
      { p: 'Anemometre **ruzgarX()** ve **ruzgarY()** rüzgârın **estiği yönü** verir (doğu ve kuzey bileşen, m/s). Anlık değer hamlelerle oynar; 40 ölçümün ortalaması gerçek ortalama rüzgâra çok daha yakındır.' },
      { box: 'tip', text: 'Bıraktıktan sonra bir süre bekle: paket inmeden eve dönersen sonucu göremezsin. Sonucu Seri monitördeki 📦 satırında görürsün.' },
      { box: 'mistake', text: 'Tam hedefin üstünden bırakmak: 14 m’den, ~4 m/s rüzgârda paket hedeften ~13 m uzağa, ağaçların arasına düşer.' },
    ],
    world: { drone: { tab: 'mission', mission: 'ikmal' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Rüzgârda hava ikmali**.',
    steps: [
      { text: '**Rüzgârda hava ikmali** görevini örnek kodla çalıştır: paket hedefe 3 m’den yakın insin ve drone eve dönsün.', check: () => { const m = drone()?.mission; return m?.id === 'ikmal' && m.ok; }, why: 'Kod rüzgârı 4 s ortalayarak ölçer, düşüş süresini irtifa / 4 ile hesaplar ve bırakma noktasını rüzgâra karşı kaydırır.' },
      { kind: 'calc', text: 'Paket **16 m**’den bırakılıyor, paraşütle **4 m/s** iniyor. Rüzgâr doğuya **3 m/s**. Paket yaklaşık kaç metre doğuya sürüklenir? (t = h/4 al)', unit: 'm', answer: 12, tol: 0.05, why: 't = 16 / 4 = 4 s; sürüklenme = 3 × 4 = 12 m. Bırakma noktası hedefin 12 m batısı olmalı.' },
      { kind: 'predict', text: 'Rüzgâr kuzeye 2 m/s esiyor. Bırakma noktasını hedefin hangi yanına koymalısın?', options: ['Kuzeyine', 'Güneyine', 'Doğusuna', 'Tam üstüne'], answer: 1, why: 'Paket kuzeye sürüklenir; rüzgârın geldiği yöne, yani güneye kaydırarak bırakılır.' },
    ],
    quiz: [
      { q: 'Paraşütlü paketin sürüklenmesi neye bağlıdır?', options: ['Yalnız paketin ağırlığına', 'Rüzgâr hızı × düşüş süresine', 'Drone’un pilinin dolu olmasına', 'Hiçbir şeye'], answer: 1, explain: 'Paket havayla birlikte hareket eder: d ≈ w · t.' },
      { q: 'Anemometre okumasını neden ortalarız?', options: ['Hız için', 'Hamleler (türbülans) anlık değeri oynatır', 'Pil tasarrufu için', 'Gerekmez'], answer: 1, explain: 'Ortalama, gerçek ortalama rüzgâra yaklaşır.' },
      { q: 'Neden bırakmadan önce drone durdurulur?', options: ['Paket drone’un hızıyla başlar; hareket ek kayma yaratır', 'Motor soğusun diye', 'GPS için', 'Gerekmez'], answer: 0, explain: 'Paketin ilk yatay hızı drone’un hızıdır.' },
    ],
    summary: ['t ≈ h / iniş hızı; sürüklenme ≈ rüzgâr × t.', 'Bırakma noktası = hedef − rüzgâr · t (rüzgâra karşı).', 'Ölçümü ortala, bırakmadan önce dur.'],
    further: 'H’yi 12 ve 20 m yap: isabet nasıl değişiyor? Ortalama sayısını 40’tan 5’e indir: sonuçlar neden dağılıyor? Rüzgârı ölçmeyi bırakma noktasında tekrarlayıp ikinci bir düzeltme yap.',
  },
];
