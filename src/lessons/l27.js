// Seviye 27 — Kontrol Sistemleri (üniversite, otomatik kontrol)
// Blok diyagram ve geri besleme duyarlılığı, birinci derece sistem tanılama, kalıcı durum hatası ve sistem tipi,
// ikinci derece kapalı çevrim ve aşım, Routh–Hurwitz kararlılığı ile kazanç/faz payı.
import { lab, first, comps, scopePP, plot, sketch, sym, byLabel, ARROW_DEF } from './kit.js';
import { scopeFit } from './l16.js';
import { scopeFreq } from './l18.js';

const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const GEN_R = 50;

/** ±V çift besleme + toprak düğümü */
function dual(L, x, z, v = 9) {
  const sp = L.add('dcsupply', { voltage: v }, x, z - 3, 1);
  const sn = L.add('dcsupply', { voltage: v }, x, z + 3, 1);
  const g = L.add('ground', {}, x + 3, z);
  sp.label = `+${v} V`;
  sn.label = `−${v} V`;
  L.wire(L.T(sp, '−'), L.T(g, 0), 'black');
  L.wire(L.T(sn, '+'), L.T(g, 0), 'black');
  return { gnd: L.T(g, 0), vcc: L.T(sp, '+'), vee: L.T(sn, '−') };
}
function opamp(L, x, z, P) {
  const u = L.add('lm358', {}, x, z);
  L.wire(L.T(u, 'VCC'), P.vcc, 'red');
  L.wire(L.T(u, 'GND'), P.vee, 'blue');
  return u;
}
/** LM358'in n. yarısını (1 ya da 2) gerilim izleyici yapar: giriş terminali → çıkış terminali */
function follower(L, u, n, from) {
  L.wire(from, L.T(u, `IN${n}+`), 'yellow');
  L.wire(L.T(u, `IN${n}−`), L.T(u, `OUT${n}`), 'green');
  return L.T(u, `OUT${n}`);
}
const vSigned = (x, label) => {
  const m = comps(x, 'voltmeter').find((c) => c.label === label);
  return x.sim.result?.comp.get(m?.id)?.V ?? 0;
};

/**
 * Osiloskop kaydından adım cevabı ölçüleri. CH1 = giriş (kare dalga), CH2 = çıkış.
 * Son tamamlanmış yükselen adım incelenir. Dönen: { y0, yf, t63, tr, ts, tp, mp } (süreler saniye, mp yüzde).
 */
export function stepInfo(x, scope) {
  const buf = x.sim.states.get(scope?.id)?.buf;
  if (!buf || buf.length < 20) return null;
  let lo = Infinity;
  let hi = -Infinity;
  for (const s of buf) {
    if (s[1] == null) continue;
    lo = Math.min(lo, s[1]);
    hi = Math.max(hi, s[1]);
  }
  if (!(hi - lo > 1e-3)) return null;
  const mid = (lo + hi) / 2;
  const ups = [];
  const downs = [];
  for (let i = 1; i < buf.length; i++) {
    if (buf[i - 1][1] < mid && buf[i][1] >= mid) ups.push(i);
    if (buf[i - 1][1] >= mid && buf[i][1] < mid) downs.push(i);
  }
  let a = -1;
  let b = -1;
  for (let k = ups.length - 1; k >= 0 && a < 0; k--) {
    const d = downs.find((i) => i > ups[k]);
    if (d != null) [a, b] = [ups[k], d];
  }
  if (a < 0 && ups.length) [a, b] = [ups[ups.length - 1], buf.length];
  if (a < 1 || b - a < 20) return null;
  const t0 = buf[a - 1][0];
  const y0 = buf[a - 1][2];
  const tail = Math.max(3, Math.floor((b - a) * 0.05));
  let yf = 0;
  for (let i = b - tail; i < b; i++) yf += buf[i][2] / tail;
  const d = yf - y0;
  if (Math.abs(d) < 1e-6) return null;
  const n = (i) => (buf[i][2] - y0) / d;
  const cross = (lv) => {
    for (let i = a; i < b; i++) {
      if (n(i) >= lv) {
        const p = n(i - 1);
        return buf[i - 1][0] + ((lv - p) / (n(i) - p)) * (buf[i][0] - buf[i - 1][0]) - t0;
      }
    }
    return null;
  };
  let pk = -Infinity;
  let tp = 0;
  let ts = 0;
  for (let i = a; i < b; i++) {
    if (n(i) > pk) [pk, tp] = [n(i), buf[i][0] - t0];
    if (Math.abs(n(i) - 1) > 0.02) ts = buf[i][0] - t0;
  }
  return { y0, yf, t63: cross(0.632), tr: (cross(0.9) ?? 0) - (cross(0.1) ?? 0), ts, tp, mp: Math.max(0, pk - 1) * 100 };
}
const info = (x) => stepInfo(x, first(x, 'scope'));

// ---------------------------------------------------------------- sayısal değerler
// 27.1: µA741 modeli — orta noktada açık çevrim kazancı A = aol/2 = 100 000; R_g = 100 Ω, R_f = 1 MΩ
const A1 = 1e5;
const RG1 = 100;
const RF1 = 1e6;
const VG1 = (1 * 10) / 100010; // giriş bölücüsü: 1 V · 10 Ω / (100 kΩ + 10 Ω)
const acl = (rf, rg = RG1, A = A1) => A / (1 + (A * rg) / (rg + rf));
const ID1 = 1 + RF1 / RG1;
const T1 = (A1 * RG1) / (RG1 + RF1);
// 27.2: R1 = 1 kΩ (+50 Ω jeneratör), R2 = 1 kΩ, C = 100 µF
const K2 = 1000 / (1000 + 1000 + GEN_R);
const RP2 = (1000 * (1000 + GEN_R)) / (2000 + GEN_R);
const TAU2 = RP2 * 100e-6;
const C2B = 0.02 / RP2 / 1e-6; // τ = 20 ms için µF
// 27.3: süreç τ = 10 kΩ · 10 µF = 0,1 s; K = R_f / R_i = 4; T_i = R_f · C_i
const K3 = 4;
// 27.4: iki tamponlu RC kademesi τ = 0,1 s; K = 1 + R_f/R_g
const TAU4 = 0.1;
const zetaOf = (K) => 1 / Math.sqrt(1 + K);
const mpOf = (z) => (z >= 1 ? 0 : Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)) * 100);
const tpOf = (K) => (Math.PI * TAU4) / Math.sqrt(K);
// 27.5: üç tamponlu RC kademesi τ = 10 ms
const TAU5 = 0.01;
const F180 = Math.sqrt(3) / (2 * Math.PI * TAU5);
const WC5 = Math.sqrt(4 ** (2 / 3) - 1); // K = 4 için kazanç geçiş frekansı (ωτ)
const PM5 = 180 - (3 * Math.atan(WC5) * 180) / Math.PI;

// ---------------------------------------------------------------- konu anlatımı örnekleri
const deg = (r) => (r * 180) / Math.PI;
// 27.1 Ö1: G = 500, H = 0,02; G %20 düşer
const E1G = 500;
const E1H = 0.02;
const E1T = E1G * E1H;
const E1Y = E1G / (1 + E1T);
const E1G2 = E1G * 0.8;
const E1Y2 = E1G2 / (1 + E1G2 * E1H);
const E1CH = (E1Y2 / E1Y - 1) * 100;
const E1S = -20 / (1 + E1T);
// 27.1 Ö2: R_f = 47 kΩ, R_g = 1 kΩ, A = 100 000
const E2RF = 47000;
const E2RG = 1000;
const E2ID = 1 + E2RF / E2RG;
const E2T = (A1 * E2RG) / (E2RG + E2RF);
const E2ACL = acl(E2RF, E2RG);
// 27.1 Ö3: iç çevrimli yapı G1 = 10, G2 = 5, H2 = 0,2, dış birim geri besleme
const E3G1 = 10;
const E3G2 = 5;
const E3H2 = 0.2;
const E3IN = E3G2 / (1 + E3G2 * E3H2);
const E3TOT = (E3G1 * E3IN) / (1 + E3G1 * E3IN);
// 27.2 Ö1: Δu = 2 V, y 1 V → 2,5 V, %63,2 anı 0,8 s
const B1DU = 2;
const B1Y0 = 1;
const B1YF = 2.5;
const B1K = (B1YF - B1Y0) / B1DU;
const B1TAU = 0.8;
// 27.2 Ö2: iki nokta yöntemi, t = 0,2 s'de son değişimin %40'ı
const B2T = 0.2;
const B2F = 0.4;
const B2TAU = -B2T / Math.log(1 - B2F);
// 27.2 Ö3: R1 = 2,2 kΩ (+50 Ω), R2 = 4,7 kΩ, C = 47 µF (simülatörde ölçülen: y(∞) ≈ 3,376 V, t63 ≈ 71,6 ms)
const B3R1 = 2200 + GEN_R;
const B3R2 = 4700;
const B3K = B3R2 / (B3R1 + B3R2);
const B3RP = (B3R1 * B3R2) / (B3R1 + B3R2);
const B3TAU = B3RP * 47e-6;
// 27.3 Ö1: L(s) = 9/(0,5s + 1), r = 2 V
const C1K = 9;
const C1R = 2;
const C1E = C1R / (1 + C1K);
// 27.3 Ö2: PI, K = 2, T_i = 50 ms, rampa 1 V/s; devrede R_i = 10 kΩ, C_i = 2,2 µF
const C2K = 2;
const C2TI = 0.05;
const C2KV = C2K / C2TI;
const C2E = 1 / C2KV;
const C2KV2 = 1 / (10000 * 2.2e-6);
// 27.3 Ö3: P (K = 4) + süreç girişinde d = 0,5 V bozucu, r = 1 V
const C3K = 4;
const C3D = 0.5;
const C3Y = (C3K * 1 + C3D) / (1 + C3K);
// 27.4 Ö1: s² + 4s + 20
const D1WN = Math.sqrt(20);
const D1Z = 4 / (2 * D1WN);
const D1WD = D1WN * Math.sqrt(1 - D1Z * D1Z);
// 27.4 Ö2: dersin çevrimi, K = 15 (simülatörde ölçülen aşım ≈ %44,4, t_p ≈ 81,5 ms)
const D2K = 15;
// 27.4 Ö3: M_p ≤ %10 tasarımı
const D3ZMIN = -Math.log(0.1) / Math.sqrt(Math.PI ** 2 + Math.log(0.1) ** 2);
const D3KMAX = 1 / D3ZMIN ** 2 - 1;
// 27.5 Ö1: s³ + 6s² + 8s + K
const F1KKR = 6 * 8;
const F1W = Math.sqrt(8);
// 27.5 Ö2: dersin süreci, K = 2
const F2K = 2;
const F2WC = Math.sqrt(F2K ** (2 / 3) - 1);
const F2PM = 180 - 3 * deg(Math.atan(F2WC));
/** Üç gecikmeli sürece T_d ölü zaman eklenince kritik kazanç ve salınım frekansı (sürekli zaman yaklaşımı) */
function kcrDelay(td, tau = TAU5) {
  let lo = 0;
  let hi = Math.sqrt(3) / tau;
  for (let i = 0; i < 60; i++) {
    const w = (lo + hi) / 2;
    if (3 * Math.atan(w * tau) + w * td < Math.PI) lo = w;
    else hi = w;
  }
  return { k: (1 + (lo * tau) ** 2) ** 1.5, f: lo / (2 * Math.PI) };
}
const F3TS = 0.002;
const F3A = kcrDelay(F3TS / 2);
const F3B = kcrDelay(1.5 * F3TS);
// ayrık zamanlı tam benzetimle (ZOH, 10 µs alt adım) bulunan kritik kazançlar: 6,25 ve 4,46
const F3A_SIM = 6.254;
const F3B_SIM = 4.458;
const TU5 = 1 / F180;
const PI_CODE = `float Ki = 20.0;         // K / T_i  (1/s)
float KP = 2.0;          // oransal kazanç
float integral = 0;      // integratörün hafızası, V
unsigned long onceki = 0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  float r = 2.5;                          // referans, V
  float y = analogRead(A0) * 5.0 / 1023;  // ölçülen çıkış, V
  float e = r - y;
  float dt = (millis() - onceki) / 1000.0;  // gerçek örnekleme aralığı, s
  onceki = millis();
  integral = constrain(integral + Ki * e * dt, 0, 5);  // sarma sınırı
  float u = constrain(KP * e + integral, 0, 5);
  analogWrite(9, (int)(u * 51));          // 0–5 V → 0–255
  Serial.println(y);
  delay(10);
}`;

/** s-düzlemi çizimi: kutuplar [[σ, ω], …] (piksel), etiketler */
const sPlane = (inner, w = 380, h = 190) =>
  sketch(
    `${ARROW_DEF}${sym.arrow(20, h / 2, w - 15, h / 2, '')}${sym.arrow(w - 90, h - 10, w - 90, 12, '')}${sym.text(w - 22, h / 2 + 16, 'σ')}${sym.text(w - 78, 20, 'jω')}${inner}`,
    w,
    h,
  );
const xMark = (x, y, lbl = '', dy = -10) => `<path class="sk-s" d="M${x - 6} ${y - 6} L${x + 6} ${y + 6} M${x - 6} ${y + 6} L${x + 6} ${y - 6}"/>${lbl ? sym.text(x, y + dy, lbl) : ''}`;

/** n özdeş gecikmeli (τ = 1) süreç + K kazançlı birim geri besleme: birim adım cevabı noktaları */
function loopStep(K, n, tEnd, ti = 0) {
  const xs = new Array(n).fill(0);
  let z = 0;
  const dt = 0.002;
  const pts = [];
  for (let t = 0; t <= tEnd; t += dt) {
    if (Math.round(t / dt) % 10 === 0) pts.push([t, xs[n - 1]]);
    const e = 1 - xs[n - 1];
    if (ti) z += (e * dt) / ti;
    let u = K * (e + z);
    for (let i = 0; i < n; i++) {
      xs[i] += (u - xs[i]) * dt;
      u = xs[i];
    }
  }
  return pts;
}

const loopFig = (g, h, r = 'R', e = 'E', y = 'Y') =>
  sketch(
    `${ARROW_DEF}${sym.arrow(15, 60, 78, 60, r)}<circle class="sk-s" cx="90" cy="60" r="12"/>${sym.text(72, 50, '+', 'sk-p')}${sym.text(76, 88, '−', 'sk-p')}${sym.arrow(102, 60, 160, 60, e)}${sym.box(200, 60, 80, 40, g)}${sym.arrow(240, 60, 360, 60, y)}${sym.dot(300, 60)}${sym.wire([[300, 60], [300, 130], [240, 130]])}${sym.box(200, 130, 80, 36, h)}${sym.wire([[160, 130], [90, 130]])}${sym.arrow(90, 130, 90, 73, '')}`,
    380,
    160,
  );

export const L27 = [
  // ------------------------------------------------------------------ 27.1
  {
    id: 'l27-geribesleme',
    level: 27,
    title: '27.1 Blok diyagram, kapalı çevrim ve duyarlılık',
    tagline: 'Geri besleme kazancı harcar, kararlılık satın alır',
    duration: '35 dk',
    parts: ['Op-amp (µA741)', 'Ayarlı güç kaynağı ×3', 'Direnç ×4', 'Voltmetre ×2'],
    goals: ['Blok diyagramı indirgeyip kapalı çevrim transfer fonksiyonunu yazmak', 'Çevrim kazancı T = Aβ ile ideal kazançtan sapmayı hesaplamak', 'Geri beslemenin ileri yol kazancındaki değişime duyarlılığı 1/(1 + T) oranında azalttığını ölçmek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Bir arabanın hız sabitleyicisini düşün. Motorun gücü yokuşta, yükte, sıcakta değişir; yine de araç 90 km/sa’te kalır. Bunun nedeni motorun “iyi” olması değil, hızın sürekli ölçülüp hedefle karşılaştırılmasıdır. Aynı fikir bir op-amp’in kazancını 10 000 kat değişkenlikten koruyan, bir fırını ±1 °C’de tutan, bir drone’u havada dengede tutan fikirdir: **geri besleme**.' },
      { p: 'Bu derste geri beslemenin matematiğini blok diyagramdan çıkaracak, kazancı neden “harcadığını” ve karşılığında ne aldığını göreceksin. Uygulamada tanıdık bir devreyi, evirmeyen yükselteci, bir kontrol çevrimi olarak okuyacaksın.' },
      { h: 'Açık ve kapalı çevrim' },
      { p: '**Açık çevrimde** çıkış, girişin ileri yol kazancıyla çarpımıdır: Y = G·R. G’deki her değişim (sıcaklık, yaşlanma, yük) çıkışa aynen yansır. **Kapalı çevrimde** çıkış ölçülür (H), referansla karşılaştırılır ve yalnızca **hata** E = R − H·Y yükseltilir.' },
      { p: 'Terimler: **referans** R istenen değer; **ileri yol** G hatayı çıkışa çeviren her şey (kontrolör + süreç); **geri besleme yolu** H çıkışı ölçen eleman (sensör, bölücü); **toplama noktası** R’den H·Y’yi çıkaran yer. Burada büyük harfler Laplace dönüşümlerini gösterir; sabit kazançlı bloklarda bunlar düz sayılardır.' },
      { fig: loopFig('G(s)', 'H(s)'), caption: 'Temel geri beslemeli yapı: toplama noktası, ileri yol G, geri besleme yolu H.' },
      { h: 'Kapalı çevrim formülünün türetilmesi' },
      { steps: ['Toplama noktası: E = R − H·Y.', 'İleri yol: Y = G·E = G·(R − H·Y).', 'Y’li terimleri bir tarafa topla: Y + G·H·Y = G·R → Y·(1 + G·H) = G·R.', 'Böl: Y/R = G/(1 + G·H). Paydadaki 1 + GH, çevrimin “dönüş farkı”dır.'] },
      { formula: 'Y = G·(R − H·Y)   →   Y/R = G / (1 + G·H)', where: 'G·H = T: **çevrim kazancı** (çevrim bir yerinden kesilip dolaşıldığında görülen kazanç). T ≫ 1 ise Y/R ≈ 1/H: sonuç yalnızca geri besleme elemanına bağlıdır.' },
      { p: '**Neden 1/H?** T büyükken küçücük bir hata bile G ile çarpılıp büyük bir düzeltme üretir. Çevrim, H·Y’yi R’ye eşitleyene kadar durmaz; denge ancak Y ≈ R/H iken kurulur. Benzetme: G güçlü ama dikkatsiz bir işçi, H titiz bir denetçidir; işin kalitesini denetçinin ölçütü belirler. Benzetme şurada bozulur: gerçek işçi “aşırı düzeltip” ileri geri sallanabilir. Bu da kararlılık konusudur (27.5).' },
      { table: { head: ['İndirgeme kuralı', 'Eşdeğer'], rows: [['Seri bloklar G₁, G₂', 'G₁·G₂'], ['Paralel bloklar', 'G₁ + G₂'], ['Negatif geri besleme', 'G / (1 + GH)'], ['Pozitif geri besleme', 'G / (1 − GH)']] } },
      { p: 'İç içe çevrimlerde içten dışa ilerlenir: önce en içteki çevrim tek bir bloğa indirilir, sonra o blok dış çevrimin ileri yoluna seri eklenir. Motor sürücülerinde akım çevrimi hız çevriminin, hız çevrimi konum çevriminin içinde böyle durur.' },
      { h: 'Evirmeyen yükselteç bir kontrol çevrimidir' },
      { p: 'Op-amp ileri yol (G = A), R_f–R_g bölücüsü geri besleme yoludur (H = β = R_g/(R_g + R_f)). İdeal kazanç 1/β = 1 + R_f/R_g; sonlu A ile gerçek kazanç biraz küçüktür.' },
      { formula: 'A_cl = A / (1 + A·β) = (1/β) · T/(1 + T)        bağıl hata ≈ 1/(1 + T)', where: `Simülatördeki µA741 modelinde çıkış sıfır civarındayken açık çevrim kazancı A ≈ ${A1.toLocaleString('tr')} (100 dB) alınır.` },
      { p: 'Bağıl hata ifadesi doğrudan çıkar: A_cl/(1/β) = T/(1 + T) = 1 − 1/(1 + T). İdealden eksik kalan pay tam olarak 1/(1 + T)’dir. Yani hatayı belirleyen tek sayı çevrim kazancıdır; A’nın kendisi değil.' },
      { h: 'Duyarlılık: geri besleme neyi satın alır?' },
      { formula: 'Duyarlılık:  S = (dA_cl/A_cl) / (dA/A) = 1 / (1 + A·β)', where: 'A %50 değişse bile kapalı çevrim kazancı yalnızca %50/(1 + T) kadar değişir. Bedeli: kazanç 1 + T kat küçülür.' },
      { p: 'Türetme: A_cl = A/(1 + Aβ) ifadesinin A’ya göre türevi dA_cl/dA = 1/(1 + Aβ)². Bunu A/A_cl = 1 + Aβ ile çarpınca S = 1/(1 + Aβ) kalır. Bu bir **küçük değişim** sonucudur; A yarıya inmek gibi büyük bir değişimde tam formülle hesaplamak daha doğrudur (Örnek 1).' },
      { fig: plot({ series: [{ fn: (t) => 100 / (1 + t), label: '100/(1 + T)' }], x0: 0, x1: 50, y0: 0, y1: 100, xlabel: 'çevrim kazancı T', ylabel: 'duyarlılık / hata (%)', marks: [{ x: 10, y: 100 / 11, label: 'T = 10: %9,1' }, { x: 40, y: 100 / 41, label: 'T = 40: %2,4' }] }), caption: 'Hata ve duyarlılık 1/(1 + T) ile düşer: ilk on kat çevrim kazancı en büyük kazanımı verir.' },
      { box: 'tip', text: 'Geri beslemenin dört kazanımı aynı çarpandan gelir: duyarlılık, doğrusal olmama (distorsiyon) ve çıkış empedansı 1 + T’ye bölünür; bant genişliği 1 + T ile çarpılır. Bu simülatördeki op-amp modeli frekanstan bağımsızdır; bant genişliği etkisi burada görülmez.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: Küçük değişim formülü ne kadar doğru?', q: `G = ${E1G}, H = ${fmt(E1H)} olan bir çevrimde G %20 düşüyor. Kapalı çevrim kazancı ne kadar değişir? Duyarlılık tahminiyle karşılaştır.`, given: [`G = ${E1G}`, `H = ${fmt(E1H)}`, 'ΔG/G = −%20'], steps: [`Çevrim kazancı T = G·H = ${fmt(E1T, 0)}.`, `Önce: Y/R = ${E1G}/(1 + ${fmt(E1T, 0)}) ≈ ${fmt(E1Y)}.`, `Sonra G = ${E1G2}: Y/R = ${E1G2}/(1 + ${fmt(E1G2 * E1H, 0)}) ≈ ${fmt(E1Y2)}.`, `Tam değişim: ${fmt(E1Y2)}/${fmt(E1Y)} − 1 ≈ −%${fmt(-E1CH)}.`, `Duyarlılık tahmini: −%20/(1 + ${fmt(E1T, 0)}) ≈ −%${fmt(-E1S)}.`], result: `G %20 düşerken kapalı çevrim kazancı yalnızca %${fmt(-E1CH)} düşer. S = 1/(1 + T) tahmini (%${fmt(-E1S)}) yakın ama biraz iyimserdir: değişim küçük değil, ve G düşünce T de düşer.`, verify: [E1CH, -2.222, 0.01] } },
      { example: { title: 'Örnek 2: Op-amp kazancının hatası', q: `µA741 modeli (A = ${A1.toLocaleString('tr')}) ile R_f = 47 kΩ, R_g = 1 kΩ evirmeyen yükselteç kuruluyor. İdeal kazanç, çevrim kazancı, gerçek kazanç ve bağıl hata nedir?`, given: ['R_f = 47 kΩ', 'R_g = 1 kΩ', `A = ${A1.toLocaleString('tr')}`], steps: [`İdeal kazanç 1/β = 1 + 47/1 = ${fmt(E2ID, 0)}.`, `β = 1/${fmt(E2ID, 0)} → T = A·β = ${A1.toLocaleString('tr')}/${fmt(E2ID, 0)} ≈ ${fmt(E2T, 0)}.`, `Gerçek kazanç A_cl = (1/β)·T/(1 + T) ≈ ${fmt(E2ACL, 3)}.`, `Bağıl hata 1/(1 + T) ≈ %${fmt(100 / (1 + E2T), 3)}.`], result: `Kazanç ≈ ${fmt(E2ACL, 3)}: idealden yalnızca on binde beş eksik. Uygulamadaki devrede ideal kazanç çok daha büyük, dolayısıyla T küçük ve hata çok daha büyüktür.`, verify: [E2ACL, 47.977, 0.001] } },
      { example: { title: 'Örnek 3: İç içe çevrimi indirgemek', q: `İleri yolda G₁ = ${E3G1} ve G₂ = ${E3G2} seri; G₂ çevresinde H₂ = ${fmt(E3H2, 1)} iç geri beslemesi, tümünün çevresinde birim dış geri besleme var. Y/R nedir?`, steps: [`İç çevrim: G₂/(1 + G₂H₂) = ${E3G2}/(1 + ${fmt(E3G2 * E3H2, 0)}) = ${fmt(E3IN, 1)}.`, `Seri: ileri yol G₁ · ${fmt(E3IN, 1)} = ${fmt(E3G1 * E3IN, 0)}.`, `Dış çevrim (H = 1): ${fmt(E3G1 * E3IN, 0)}/(1 + ${fmt(E3G1 * E3IN, 0)}).`], result: `Y/R ≈ ${fmt(E3TOT, 3)}: dış çevrim kazancı 25 olduğundan sonuç 1’e %${fmt((1 - E3TOT) * 100, 1)} yakın.`, verify: [E3TOT, 25 / 26, 1e-9] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'H’yi çevrim kazancına katmayı unutmak: T = G, değil T = G·H’dir. Evirmeyen yükselteçte A = 100 000 olsa da kazanç 10 001 ise T yalnızca ≈ 10’dur; “op-amp kazancı çok büyük, ideal sayarım” varsayımı burada %9 hata verir.' },
      { box: 'mistake', text: 'İşareti karıştırmak: toplama noktasında H·Y eklenirse (pozitif geri besleme) payda 1 − GH olur. GH = 1’e yaklaştıkça kazanç sonsuza gider: bu, yükselteç değil osilatör ya da kilitlenen bir karşılaştırıcıdır.' },
      { box: 'life', text: 'Gerçek bir µA741’in giriş ofset gerilimi tipik 1 mV mertebesindedir. Uygulamadaki 0,1 mV’luk giriş, ofsetin onda biridir: gerçek devrede çıkış büyük ölçüde ofsetle belirlenir, hatta 10 001 kazançla doyuma gider. Simülatördeki op-amp modelinde ofset, bant genişliği ve yükselme hızı modellenmez; yalnızca sonlu açık çevrim kazancı ve çıkış sınırı vardır. Bu yüzden deney simülatörde temiz çalışır.' },
      { recap: ['Kapalı çevrim: Y/R = G/(1 + GH); T = GH çevrim kazancıdır ve her şeyi o belirler.', 'T ≫ 1 iken kazanç ≈ 1/H: ölçüm elemanının doğruluğu kazancın doğruluğu olur.', 'İdealden bağıl sapma ve ileri yol değişimine duyarlılık 1/(1 + T).', 'Bedel: kazanç 1 + T kat küçülür; ileri yolun “fazla” kazancı doğruluğa çevrilir.', 'İç içe çevrimler içten dışa indirgenir.'] },
      { check: [{ q: 'G = 1000, H = 0,1 ise Y/R ve ideal değer nedir?', a: '1000/(1 + 100) ≈ 9,90; ideal 1/H = 10. Fark ≈ %1 = 1/(1 + T).' }, { q: 'Bir sensörün kazancı H %2 artarsa, T ≫ 1 olan çevrimin kazancı ne olur?', a: 'Yaklaşık %2 azalır: Y/R ≈ 1/H. Geri besleme ileri yolu düzeltir, ölçüm hatasını düzeltemez.' }, { q: 'Evirmeyen yükselteçte R_g’yi sabit tutup R_f’yi büyütürsen çevrim kazancı nasıl değişir?', a: 'β = R_g/(R_g + R_f) küçülür, T = Aβ düşer: kazanç artar ama idealden sapma büyür.' }, { q: 'Pozitif geri beslemede GH = 0,9 ise kazanç kaç kat büyür?', a: 'G/(1 − 0,9) = 10·G: on kat. GH → 1’de sınırsız büyür, sistem kararsızlığa yaklaşır.' }] },
    ],
    setup() {
      const L = lab();
      const sp = L.add('dcsupply', { voltage: 9 }, -13, -3, 1);
      const sn = L.add('dcsupply', { voltage: 9 }, -13, 3, 1);
      const g = L.add('ground', {}, -10, 0);
      const vs = L.add('dcsupply', { voltage: 1 }, -8, -6, 1);
      const ra = L.add('resistor', { resistance: 100000 }, -4, -8);
      const rb = L.add('resistor', { resistance: 10 }, -1, -5, 1);
      const u = L.add('lm741', {}, 3, 0);
      const rf = L.add('resistor', { resistance: RF1 }, 4, -5);
      const rg = L.add('resistor', { resistance: RG1 }, -1, 4, 1);
      const vi = L.add('voltmeter', {}, -5, 1, 1);
      const vo = L.add('voltmeter', {}, 10, 1, 1);
      sp.label = '+9 V';
      sn.label = '−9 V';
      vs.label = '1 V';
      ra.label = 'R_a';
      rb.label = 'R_b';
      rf.label = 'R_f';
      rg.label = 'R_g';
      vi.label = 'v_g';
      vo.label = 'v_çıkış';
      const G = L.T(g, 0);
      L.wire(L.T(sp, '−'), G, 'black');
      L.wire(L.T(sn, '+'), G, 'black');
      L.wire(L.T(u, 'V+'), L.T(sp, '+'), 'red');
      L.wire(L.T(u, 'V−'), L.T(sn, '−'), 'blue');
      L.wire(L.T(vs, '−'), G, 'black');
      L.wire(L.T(vs, '+'), L.T(ra, 0), 'red');
      L.wire(L.T(ra, 1), L.T(rb, 0), 'yellow');
      L.wire(L.T(rb, 1), G, 'black');
      L.wire(L.T(rb, 0), L.T(u, 'IN+'), 'yellow');
      L.wire(L.T(u, 'OUT'), L.T(rf, 1), 'green');
      L.wire(L.T(rf, 0), L.T(u, 'IN−'), 'green');
      L.wire(L.T(u, 'IN−'), L.T(rg, 0), 'green');
      L.wire(L.T(rg, 1), G, 'black');
      L.wire(L.T(vi, '+'), L.T(rb, 0), 'blue');
      L.wire(L.T(vi, '−'), G, 'black');
      L.wire(L.T(vo, '+'), L.T(u, 'OUT'), 'orange');
      L.wire(L.T(vo, '−'), G, 'black');
      L.note('Evirmeyen yükselteç: G = A (op-amp), H = β = R_g/(R_g + R_f)', 0, -11);
      return L.c;
    },
    setupText: '±9 V beslemeli µA741 **evirmeyen yükselteç**: R_f = 1 MΩ, R_g = 100 Ω. Giriş, 1 V’un 100 kΩ / 10 Ω bölücüsüyle elde edilen **v_g ≈ 0,1 mV**. Voltmetreler girişi ve çıkışı ölçüyor.',
    steps: [
      { kind: 'calc', text: 'İdeal (A → ∞) kapalı çevrim kazancı 1/β = 1 + R_f/R_g kaç?', unit: '', answer: ID1, tol: 0.01, why: '1 + 1 000 000 / 100 = 10 001.' },
      { kind: 'calc', text: `A = ${A1.toLocaleString('tr')} ile gerçek kapalı çevrim kazancı A/(1 + Aβ) kaç?`, unit: '', answer: acl(RF1), tol: 0.02, why: `T = Aβ = 100 000 / 10 001 ≈ ${fmt(T1)} → A_cl = 100 000 / ${fmt(1 + T1)} ≈ ${fmt(acl(RF1), 0)}. İdealden belirgin biçimde küçük.` },
      { kind: 'measure', text: 'Çıkış voltmetresi kaç **mV** gösteriyor?', unit: 'mV', answer: (x) => vSigned(x, 'v_çıkış') * 1000, tol: 0.02, abs: 2, why: `v_g ≈ ${fmt(VG1 * 1e6, 1)} µV × ${fmt(acl(RF1), 0)} ≈ ${fmt(VG1 * acl(RF1) * 1000, 0)} mV. İdeal kazançla 1000 mV olurdu.` },
      { kind: 'calc', text: 'Kazancın ideal değerden bağıl sapması 1/(1 + T) yüzde kaç?', unit: '%', answer: 100 / (1 + T1), tol: 0.03, why: `1 / (1 + ${fmt(T1)}) ≈ %${fmt(100 / (1 + T1), 1)}: çevrim kazancı yalnızca 10 olduğundan hata büyük.` },
      { text: 'Yalnızca **R_f**’yi değiştirerek ideal kazancı **101** yap: çevrim kazancı ≈ 1000’e çıksın.', hint: '1 + R_f/100 = 101 → R_f = 10 kΩ.', check: (x) => { const rf = byLabel(x, 'R_f').props.resistance; const rg = byLabel(x, 'R_g').props.resistance; return rg === RG1 && Math.abs(1 + rf / rg - 101) <= 3; }, why: 'Kazançtan vazgeçtikçe çevrim kazancı T = Aβ büyür; hata 1/(1 + T) ≈ %0,1’e iner.' },
      { kind: 'measure', text: 'Yeni çıkış gerilimi kaç **mV**?', unit: 'mV', answer: (x) => vSigned(x, 'v_çıkış') * 1000, tol: 0.02, abs: 0.05, why: `≈ ${fmt(VG1 * 1e6, 1)} µV × ${fmt(acl(1e4), 1)} ≈ ${fmt(VG1 * acl(1e4) * 1000, 2)} mV: ideal 101 ile fark binde bir.` },
      { kind: 'predict', text: 'Op-amp ısınıp açık çevrim kazancı yarıya (50 000) düşerse, kazancı 101 olan bu devrenin çıkışı ne kadar değişir?', options: ['%50 azalır', 'Yaklaşık %0,1 azalır', 'İki katına çıkar', 'Hiç değişmez, tam olarak aynı kalır'], answer: 1, why: `S = 1/(1 + T): %50’lik değişim ≈ %50/1000 mertebesine iner (${fmt(acl(1e4), 2)} → ${fmt(acl(1e4, RG1, 5e4), 2)}).` },
    ],
    quiz: [
      { q: 'G = 200, H = 0,1 olan negatif geri beslemeli sistemin kapalı çevrim kazancı?', options: ['20', '≈ 9,52', '200', '0,1'], answer: 1, explain: '200 / (1 + 20) ≈ 9,52; 1/H = 10’a yakın.' },
      { q: 'Çevrim kazancı T = 99 iken G %10 artarsa kapalı çevrim kazancı yaklaşık ne kadar artar?', options: ['%10', '%1', '%0,1', '%99'], answer: 2, explain: 'S = 1/(1 + T) = 1/100 → %10 × 0,01 = %0,1.' },
      { q: 'T ≫ 1 iken kapalı çevrim kazancını ne belirler?', options: ['İleri yol kazancı G', 'Geri besleme elemanı: 1/H', 'Besleme gerilimi', 'G·H çarpımı'], answer: 1, explain: 'G/(1 + GH) → 1/H.' },
      { q: 'Geri beslemenin bedeli nedir?', options: ['Duyarlılık artar', 'Kazanç 1 + T kat küçülür', 'Distorsiyon artar', 'Bant genişliği daralır'], answer: 1, explain: 'Kazanç harcanır; karşılığında duyarlılık ve distorsiyon azalır, bant genişler.' },
    ],
    summary: ['Kapalı çevrim: Y/R = G/(1 + GH); T = GH çevrim kazancıdır.', 'T ≫ 1 ise kazanç ≈ 1/H: yalnızca geri besleme elemanına bağlı.', 'İdealden sapma ve duyarlılık 1/(1 + T): T = 10’da %9, T = 1000’de %0,1.', 'Evirmeyen yükselteç: G = A, H = β = R_g/(R_g + R_f).'],
  },

  // ------------------------------------------------------------------ 27.2
  {
    id: 'l27-birinci',
    level: 27,
    title: '27.2 Birinci derece sistemin tanılanması',
    tagline: 'Adım cevabından K ve τ',
    duration: '30 dk',
    parts: ['Sinyal jeneratörü (kare)', 'Direnç ×2', 'Kondansatör (100 µF)', 'Osiloskop'],
    goals: ['Adım cevabından statik kazanç K ve zaman sabiti τ’yu çıkarmak', 'Yükselme ve yerleşme zamanını τ cinsinden ifade etmek', 'Kutbun yeri ile cevap hızı arasındaki ilişkiyi kurmak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Bir kontrolörü ayarlamadan önce neyi kontrol ettiğini bilmen gerekir. Endüstride ilk iş çoğu zaman şudur: ısıtıcıyı %20’den %30’a çıkar, sıcaklığın nasıl tırmandığını kaydet, eğriden iki sayı oku. Bu iki sayı (kazanç ve zaman sabiti) PID ayar kurallarının, simülasyon modellerinin ve 27.3–27.5’teki bütün hesapların girdisidir. Bu işe **sistem tanılama** denir.' },
      { h: 'Birinci derece model' },
      { formula: 'G(s) = K / (τ·s + 1)        y(t) = K·A·(1 − e^(−t/τ))', where: 'A: adım genliği. K: statik (DC) kazanç = Δy/Δu. τ: zaman sabiti. Kutup s = −1/τ’dadır; sola gittikçe cevap hızlanır.' },
      { p: 'Fırın, DC motor hızı, sıvı seviyesi, RC devresi… pek çok süreç iyi bir yaklaşıkla bu modele uyar. **Tanılama**: sürece bir adım uygula, çıkışı kaydet, iki sayıyı eğriden oku.' },
      { p: '**Model nereden gelir?** Ortak noktaları tek bir depolama elemanıdır (ısı kapasitesi, eylemsizlik, sıvı hacmi, kondansatör) ve depoya giren akışın “dolma miktarıyla” orantılı olarak azalmasıdır. RC için: C·dy/dt = (u − y)/R. Her iki tarafı R ile çarp: τ·dy/dt + y = u, τ = RC. Laplace dönüşümünde d/dt yerine s gelir: (τs + 1)·Y = U, yani G = 1/(τs + 1). Kazanç K, kaynağın bir kısmının bölücüde kaybolmasından gelir.' },
      { h: 'Adım cevabının türetilmesi ve okunması' },
      { steps: ['Adım girişi: U(s) = A/s. Çıkış Y(s) = K·A / (s·(τs + 1)).', 'Kısmi kesirler: Y(s) = K·A·[1/s − τ/(τs + 1)] = K·A·[1/s − 1/(s + 1/τ)].', 'Ters dönüşüm: y(t) = K·A·(1 − e^(−t/τ)).', 't = τ konursa: 1 − e⁻¹ = 0,632. “%63,2 kuralı” buradan gelir.', 'Başlangıç eğimi dy/dt(0) = K·A/τ: bu hızla gitseydi son değere tam τ’da varırdı (teğet yöntemi).'] },
      { fig: plot({ series: [{ fn: (t) => 1 - Math.exp(-t), label: 'y / (K·A)' }, { fn: (t) => t, label: 'başlangıç teğeti', dash: true }], x0: 0, x1: 5, y0: 0, y1: 1.1, xlabel: 't / τ', ylabel: 'y / y(∞)', marks: [{ x: 1, y: 0.632, label: '%63,2 (t = τ)' }, { x: 4, y: 0.982, label: '%98 (4τ)' }], hlines: [{ y: 1, label: 'son değer' }] }), caption: 'Normalize adım cevabı. Başlangıç teğeti son değeri t = τ’da keser.' },
      { table: { head: ['Ölçü', 'Tanım', 'Birinci derece için'], rows: [['Zaman sabiti τ', 'Son değerin %63,2’sine ulaşma', 'τ'], ['Yükselme zamanı t_r', '%10 → %90', 'τ·ln 9 ≈ 2,2 τ'], ['Yerleşme zamanı t_s', '±%2 bandına girme', 'τ·ln 50 ≈ 3,9 τ ≈ 4 τ'], ['Aşım', 'Tepe − son değer', 'Yok']] } },
      { p: 'Tablodaki katsayılar aynı üstelden çıkar: y oranı p’ye t = −τ·ln(1 − p) anında ulaşır. %10 için 0,105τ, %90 için 2,303τ; farkları τ·ln 9. ±%2 bandı için 1 − p = 0,02 → τ·ln 50. Bu formül **iki nokta yöntemini** de verir: eğri gürültülüyse %63,2 anını aramak yerine herhangi bir güvenilir noktadan τ hesaplanabilir (Örnek 2).' },
      { h: 'Kutup ve hız' },
      { p: 'G(s)’nin paydasını sıfır yapan s = −1/τ, sistemin **kutbudur**. Doğal cevap e^(st) = e^(−t/τ) biçimindedir; kutup sol yarı düzlemde ne kadar uzaktaysa üstel o kadar hızlı söner. Kutup sağ yarı düzlemde (s > 0) olsaydı üstel büyürdü: kararsızlık budur.' },
      { fig: sPlane(`${xMark(250, 95, 'τ = 100 ms', -12)}${xMark(210, 95, 'τ = 50 ms', 22)}${xMark(90, 95, 'τ = 20 ms', -12)}${sym.text(250, 135, '−10')}${sym.text(210, 135, '−20')}${sym.text(90, 135, '−50')}${sym.text(130, 170, 'daha hızlı ←', 'sk-t')}`), caption: 'Birinci derece kutupların s-düzleminde yeri (rad/s, ölçek yaklaşık): τ küçüldükçe kutup sola, cevap hızlanır.' },
      { h: 'Bu deneydeki süreç' },
      { p: 'Jeneratör (50 Ω) → R₁ → çıkış düğümü; düğümden toprağa R₂ ve C. Thévenin ile: K = R₂/(R₁′ + R₂), τ = (R₁′ ‖ R₂)·C; R₁′ = R₁ + 50 Ω.' },
      { p: 'Neden paralel? Kondansatörün “gördüğü” direnç, kaynak sıfırlanınca (gerilim kaynağı kısa devre) uçlarından bakılan dirençtir: R₁′ ve R₂ ikisi de toprağa gider, yani paraleldir. K ise DC’de kondansatör açık devre olduğundan yalnızca bölücüden gelir; C, K’yi değiştirmez.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: Kayıttan K ve τ', q: `Bir ısıtıcının girişi ${fmt(B1DU, 0)} V’luk adımla artırılıyor. Sıcaklık sensörünün çıkışı ${fmt(B1Y0, 0)} V’tan ${fmt(B1YF, 1)} V’a oturuyor; değişimin %63,2’si adımdan ${fmt(B1TAU, 1)} s sonra tamamlanıyor. K, τ, t_r ve t_s?`, steps: [`Δy = ${fmt(B1YF, 1)} − ${fmt(B1Y0, 0)} = ${fmt(B1YF - B1Y0, 1)} V; K = Δy/Δu = ${fmt(B1YF - B1Y0, 1)}/${fmt(B1DU, 0)} = ${fmt(B1K)}.`, `%63,2 noktası değişimin %63,2’sidir, mutlak değer ${fmt(B1Y0 + 0.632 * (B1YF - B1Y0), 2)} V: τ = ${fmt(B1TAU, 1)} s.`, `t_r = τ·ln 9 ≈ ${fmt(B1TAU * Math.log(9))} s.`, `t_s = τ·ln 50 ≈ ${fmt(B1TAU * Math.log(50))} s.`], result: `K = ${fmt(B1K)} (birimsiz, V/V), τ = ${fmt(B1TAU, 1)} s; yerleşme ≈ ${fmt(B1TAU * Math.log(50), 1)} s.`, verify: [B1K, 0.75, 1e-9] } },
      { example: { title: 'Örnek 2: İki nokta yöntemi', q: `Gürültülü bir kayıtta %63,2 anı belirsiz; ama adımdan ${fmt(B2T, 1)} s sonra çıkışın toplam değişimin %${fmt(B2F * 100, 0)}’ını yaptığı açıkça görülüyor. τ kaçtır?`, steps: [`y/y(∞) = 1 − e^(−t/τ) = ${fmt(B2F, 1)} → e^(−t/τ) = ${fmt(1 - B2F, 1)}.`, `−t/τ = ln ${fmt(1 - B2F, 1)} ≈ −${fmt(-Math.log(1 - B2F), 3)}.`, `τ = ${fmt(B2T, 1)}/${fmt(-Math.log(1 - B2F), 3)}.`], result: `τ ≈ ${fmt(B2TAU, 3)} s. Birkaç farklı noktadan hesaplayıp ortalamak gürültünün etkisini azaltır; sonuçlar birbirini tutmuyorsa süreç birinci derece değildir.`, verify: [B2TAU, 0.3915, 0.001] } },
      { example: { title: 'Örnek 3: Başka bir RC süreç', q: 'Dersin devresinde R1 = 2,2 kΩ, R2 = 4,7 kΩ, C = 47 µF olsaydı (jeneratör iç direnci 50 Ω, adım 0 → 5 V) K, son değer ve τ ne olurdu?', given: ['R1′ = 2,2 kΩ + 50 Ω = 2250 Ω', 'R2 = 4,7 kΩ', 'C = 47 µF'], steps: [`K = 4700/(2250 + 4700) ≈ ${fmt(B3K, 3)}.`, `Son değer = K · 5 V ≈ ${fmt(B3K * 5)} V.`, `R1′ ‖ R2 = 2250 · 4700 / 6950 ≈ ${fmt(B3RP, 0)} Ω.`, `τ = ${fmt(B3RP, 0)} Ω · 47 µF ≈ ${fmt(B3TAU * 1000, 1)} ms.`], result: `K ≈ ${fmt(B3K, 3)}, y(∞) ≈ ${fmt(B3K * 5)} V, τ ≈ ${fmt(B3TAU * 1000, 1)} ms. Simülatörde bu değerlerle ölçülen son değer ≈ 3,38 V ve %63,2 süresi ≈ 71,6 ms: hesapla uyumlu.`, verify: [B3TAU * 1000, 71.6, 0.01] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: '%63,2’yi yanlış şeyden almak: son değerin %63,2’si değil, **değişimin** %63,2’si gerekir. Çıkış 1 V’tan başlıyorsa hedef 1 V + 0,632·Δy’dir. Zamanı da adım kenarından saymak gerekir, ekranın solundan değil.' },
      { box: 'mistake', text: 'Jeneratörün iç direncini unutmak: 1 kΩ yanında 50 Ω %5 demektir; K ve τ’yı ikisini de etkiler. Ayrıca K’yi giriş adımına değil, sürecin **girişindeki** değişime göre hesapla.' },
      { box: 'tip', text: 'Gerçek süreçlerde çoğu zaman bir de **ölü zaman** (gecikme) görülür: G(s) = K·e^(−Ls)/(τs + 1). Simülatördeki RC süreçte ölü zaman yoktur; burada yalnızca K ve τ tanılanır.' },
      { box: 'life', text: 'Gerçek elektrolitik kondansatörlerin toleransı ±%20 olabilir; ölçülen τ etiketteki değerden bu kadar sapabilir. Simülatörde parça toleransları ayarlardan açılmadıkça kapasite tam etiket değeridir. Gerçek bir fırın da tam birinci derece değildir: birden çok ısıl kütle cevabı “S” biçimli yapar; o zaman ölü zaman + birinci derece modeli kullanılır.' },
      { recap: ['G(s) = K/(τs + 1): tek depolama elemanlı süreçlerin modeli.', 'K = Δy/Δu (değişimlerden), τ = değişimin %63,2’sine ulaşma süresi.', 't = −τ·ln(1 − p): t_r ≈ 2,2τ, t_s(±%2) ≈ 3,9τ; birinci derecede aşım yoktur.', 'Kutup s = −1/τ: sola gittikçe hızlanır; RC süreçte τ = (kaynağın gördüğü Thévenin direnci)·C.', 'K yalnızca DC bölücüden gelir; C değişince K değişmez.'] },
      { check: [{ q: 'Bir sürecin çıkışı adımdan 2 s sonra son değişimin %86,5’ini tamamlamış. τ?', a: '1 − e^(−2/τ) = 0,865 → e^(−2/τ) = 0,135 ≈ e⁻² → τ ≈ 1 s (2τ noktası).' }, { q: 'R1′ ‖ R2 aynı kalırken C’yi iki katına çıkarırsan K ve yükselme zamanı ne olur?', a: 'K değişmez (DC’de C açık devre); τ ve t_r iki katına çıkar.' }, { q: 'Adım cevabında bir aşım görürsen birinci derece model neden yetersizdir?', a: 'Tek gerçek kutup yalnızca üstel yaklaşım verir; aşım için en az iki kutup (karmaşık eşlenik) gerekir.' }, { q: 'G(s) = 3/(0,5s + 1) sürecinin kutbu nerede, 1 V adıma son değeri ne?', a: 'Kutup s = −2 rad/s; son değer 3 V.' }] },
    ],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'square', freq: 0.5, amplitude: 2.5, offset: 2.5 }, -11, 0, 1);
      const r1 = L.add('resistor', { resistance: 1000 }, -5, -4);
      const r2 = L.add('resistor', { resistance: 1000 }, 0, 0, 1);
      const c = L.add('electrolytic', { capacitance: 100, ratedVoltage: 16 }, 5, 0, 1);
      const sc = L.add('scope', { timeDiv: 0.2, vDiv1: 1, vDiv2: 1 }, 2, 8);
      r1.label = 'R1';
      r2.label = 'R2';
      c.label = 'C';
      L.wire(L.T(g, 'Çıkış'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(r2, 0), 'orange');
      L.wire(L.T(r1, 1), L.T(c, '+'), 'orange');
      L.wire(L.T(r2, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(c, '−'), L.T(g, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(r1, 1), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
      L.note('Süreç: u (CH1) → R1 → y (CH2); y’den toprağa R2 ‖ C', 0, -8);
      return L.c;
    },
    setupText: 'Jeneratör 0 ↔ 5 V kare dalga (0,5 Hz) üretiyor: her yükselen kenar bir **adım girişidir**. Süreç: **R1 = 1 kΩ**, toprağa **R2 = 1 kΩ ‖ C = 100 µF**. CH1 giriş u, CH2 çıkış y. İlk tam adım için birkaç saniye bekle.',
    steps: [
      { kind: 'measure', text: 'Adım sonunda çıkışın oturduğu **son değer** kaç V? (CH2)', unit: 'V', answer: (x) => info(x)?.yf ?? 0, tol: 0.03, abs: 0.03, why: `y(∞) = K · 5 V ≈ ${fmt(K2 * 5)} V.` },
      { kind: 'calc', text: 'Statik kazanç K = Δy/Δu = R2/(R1′ + R2) kaç? (R1′ = 1050 Ω)', unit: '', answer: K2, tol: 0.02, why: `1000 / 2050 ≈ ${fmt(K2, 3)}.` },
      { kind: 'calc', text: 'Zaman sabiti τ = (R1′ ‖ R2)·C kaç **ms**?', unit: 'ms', answer: TAU2 * 1000, tol: 0.02, why: `(1050 · 1000 / 2050) Ω · 100 µF ≈ ${fmt(RP2, 1)} Ω · 100 µF ≈ ${fmt(TAU2 * 1000, 1)} ms.` },
      { kind: 'measure', text: 'Osiloskopta çıkışın son değerin **%63,2**’sine ulaşma süresi kaç **ms**?', unit: 'ms', answer: (x) => (info(x)?.t63 ?? 0) * 1000, tol: 0.05, abs: 1.5, why: 'Tanım gereği bu süre τ’dur: hesapla aynı çıkmalı.' },
      { kind: 'measure', text: '%10 → %90 **yükselme zamanı** kaç **ms**?', unit: 'ms', answer: (x) => (info(x)?.tr ?? 0) * 1000, tol: 0.05, abs: 3, why: `t_r = τ·ln 9 ≈ 2,2 · ${fmt(TAU2 * 1000, 1)} ≈ ${fmt(TAU2 * 2197, 0)} ms.` },
      { kind: 'calc', text: '±%2 yerleşme zamanı t_s ≈ 4τ kaç **ms**?', unit: 'ms', answer: 4 * TAU2 * 1000, tol: 0.04, why: `4 · ${fmt(TAU2 * 1000, 1)} ≈ ${fmt(TAU2 * 4000, 0)} ms (tam değer τ·ln 50 ≈ 3,9τ).` },
      { text: 'Yalnızca **C**’yi değiştirerek süreci hızlandır: **τ = 20 ms ± %10** olsun.', hint: `C = τ / (R1′ ‖ R2) = 0,02 / ${fmt(RP2, 1)} ≈ ${fmt(C2B, 0)} µF.`, check: (x) => { const c = byLabel(x, 'C').props.capacitance; const tau = RP2 * c * 1e-6; return byLabel(x, 'R1').props.resistance === 1000 && byLabel(x, 'R2').props.resistance === 1000 && Math.abs(tau - 0.02) <= 0.002; }, why: 'Kutup s = −1/τ = −50 rad/s’ye taşındı; K değişmedi çünkü DC’de kondansatör açık devredir.' },
    ],
    quiz: [
      { q: 'Birinci derece bir süreçte adımdan 3 s sonra çıkış son değerin %63’ünde. Yerleşme zamanı (±%2)?', options: ['3 s', '6,6 s', '≈ 12 s', '30 s'], answer: 2, explain: 'τ = 3 s → t_s ≈ 4τ = 12 s.' },
      { q: 'G(s) = 5/(0,2s + 1). Kutup ve DC kazanç?', options: ['s = −0,2; 5', 's = −5; 5', 's = −5; 25', 's = +5; 1'], answer: 1, explain: 'Kutup −1/τ = −5 rad/s; G(0) = 5.' },
      { q: 'Giriş 2 V’luk adım, çıkış 0 V’tan 3 V’a oturuyor. K?', options: ['0,67', '1,5', '6', '3'], answer: 1, explain: 'K = Δy/Δu = 3/2.' },
      { q: 'Birinci derece sistemin adım cevabında aşım olur mu?', options: ['Evet, her zaman', 'Hayır: tek gerçek kutup üstel yaklaşır', 'Yalnızca K > 1 ise', 'Yalnızca τ küçükse'], answer: 1, explain: 'Salınım için karmaşık eşlenik kutup çifti gerekir.' },
    ],
    summary: ['G(s) = K/(τs + 1): K = Δy/Δu, τ = %63,2’ye ulaşma süresi.', 't_r ≈ 2,2τ, t_s(±%2) ≈ 4τ; aşım yok.', 'Kutup s = −1/τ: τ küçüldükçe kutup sola gider, cevap hızlanır.', 'RC süreçte K yalnızca dirençlere, τ direnç ve kondansatöre bağlıdır.'],
  },

  // ------------------------------------------------------------------ 27.3
  {
    id: 'l27-kalici',
    level: 27,
    title: '27.3 Kalıcı durum hatası ve sistem tipi',
    tagline: 'Oransal kontrol neden hedefe varamaz',
    duration: '35 dk',
    parts: ['Op-amp (LM358, çift)', 'Direnç ×4', 'Kondansatör ×2', 'Anahtar', 'Ayarlı güç kaynağı ×3', 'Voltmetre ×2'],
    goals: ['Son değer teoremiyle kalıcı durum hatasını hesaplamak', 'Tip 0 sistemde P kontrolün e_ss = r/(1 + K) hatasını ölçmek', 'İntegral etkisinin sistem tipini yükseltip hatayı sıfırladığını göstermek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Basit bir termostatı “sıcaklık farkıyla orantılı ısıt” diye kurduğunu düşün. Oda hedefe yaklaştıkça ısıtma azalır; ama oda sürekli ısı kaybettiği için ısıtıcının biraz çalışması gerekir. Isıtma ancak fark varken olduğundan oda hedefin hep biraz altında kalır. Bu kalıcı fark bir arıza değil, oransal kontrolün yapısal sonucudur. Endüstriyel kontrolörlerin neredeyse hepsinde bir **integral** terimi bulunmasının nedeni budur.' },
      { h: 'Son değer teoremi' },
      { p: 'Kalıcı durum hatası, geçici salınımlar söndükten sonra kalan e(∞) = r − y(∞) farkıdır. Bunu zaman bölgesinde çözmek yerine Laplace bölgesinde tek bir limitle bulabiliriz.' },
      { formula: 'E(s) = R(s) / (1 + L(s))        e_ss = lim(s→0) s·E(s)', where: 'L(s) = C(s)·G(s): açık çevrim transfer fonksiyonu (birim geri besleme). Yalnızca kapalı çevrim kararlıysa geçerlidir.' },
      { p: 'E(s) ifadesi 27.1’deki türetmenin aynısıdır: E = R − Y ve Y = L·E → E·(1 + L) = R. Son değer teoremi “t → ∞” ile “s → 0”ın karşılık geldiğini söyler: çok yavaş (DC) davranışı s = 0 civarı belirler.' },
      { p: 'L(s)’nin orijindeki kutup sayısı (serbest integratör sayısı) **sistem tipidir**. Adım girişte R(s) = r/s olduğundan e_ss = r/(1 + L(0)).' },
      { steps: ['Adım: R = r/s → e_ss = lim s·(r/s)/(1 + L) = r/(1 + L(0)). L(0) sonluysa (tip 0) hata sonlu, L(0) = ∞ ise (tip ≥ 1) sıfır.', 'Rampa: R = v/s² → e_ss = lim v/(s + s·L(s)) = v/lim s·L(s) = v/K_v.', 'Tip 0’da s·L(s) → 0, rampa hatası sonsuz; tip 1’de s·L(s) sonlu bir K_v’ye gider.'] },
      { table: { head: ['Tip', 'Adım (r)', 'Rampa (v·t)', 'Sabit'], rows: [['0', 'r / (1 + K_p)', '∞', 'K_p = L(0)'], ['1', '0', 'v / K_v', 'K_v = lim s·L(s)'], ['2', '0', '0', 'K_a = lim s²·L(s)']] } },
      { h: 'P kontrol + RC süreç (tip 0)' },
      { p: 'C(s) = K, G(s) = 1/(τs + 1) → L(0) = K. Çıkış y_ss = r·K/(1 + K), hata e_ss = r/(1 + K). Hata **zorunludur**: süreç y kadar giriş ister, P kontrolör ise ancak hata varken çıkış üretir (u = K·e).' },
      { p: 'Aynı sonucu denge mantığıyla da bulursun: kalıcı halde süreç DC kazancı 1 olduğundan y = u, kontrolör u = K·(r − y). Birleştir: y = K·r − K·y → y = r·K/(1 + K). Bu yöntem, Laplace kullanmadan, iki doğrunun kesişimi gibi düşünülebilir.' },
      { h: 'PI kontrol (tip 1)' },
      { formula: 'C(s) = K·(1 + 1/(T_i·s))   →   L(s) = K·(T_i·s + 1) / (T_i·s·(τs + 1))', where: 'Orijinde bir kutup: L(0) → ∞, adım hatası sıfır. İntegratör, hata sıfır olduktan sonra da gereken u değerini “hafızasında” tutar.' },
      { p: '**Neden sıfır?** İntegratörün çıkışı, girişi (hata) sıfırdan farklı olduğu sürece değişir. Kalıcı halde her şey durmuş olmalıdır; integratörün durabilmesinin tek yolu hatanın tam sıfır olmasıdır. Benzetme: bir kova, delik büyüdükçe musluğu biraz daha açan biri. Benzetmenin bozulduğu yer: integratör hafızası “şişebilir” (aşağıda sarma).' },
      { fig: plot({ series: [{ pts: loopStep(4, 1, 6), label: 'P (K = 4)' }, { pts: loopStep(4, 1, 6, 0.4), label: 'PI (T_i = 0,4τ)' }], x0: 0, x1: 6, y0: 0, y1: 1.2, xlabel: 't / τ', ylabel: 'y / r', hlines: [{ y: 1, label: 'referans' }, { y: 0.8, label: '' }] }), caption: 'P kontrol 0,8’de kalır (e_ss = %20); PI referansa oturur.' },
      { h: 'Devredeki kontrolör' },
      { p: 'Devrede kontrolör **evirici toplayıcıdır**: u = −(Z_f/R_i)·(v_ref + y). Toplayıcı işaret çevirdiği için referans −r olarak uygulanır; böylece u = K·(r − y). Z_f = R_f iken P (K = R_f/R_i); R_f’ye seri C_i eklenince PI olur (T_i = R_f·C_i).' },
      { p: 'Z_f = R_f + 1/(sC_i) yazıp R_i’ye bölersen: C(s) = (R_f/R_i)·(1 + 1/(s·R_f·C_i)). İntegral kazancı K/T_i = 1/(R_i·C_i) olur, R_f’den bağımsızdır. Bu yüzden R_f yalnızca oransal kısmı, C_i ise yalnızca integral hızını ayarlar.' },
      { h: 'Dijital PI: Arduino döngüsünde' },
      { p: 'Aynı kontrolör bir mikrodenetleyicide toplama ile yazılır: her döngüde integral += (K/T_i)·e·Δt. Aşağıdaki kod, simülatörde 9 numaralı pinin PWM’ini 10 kΩ ile 100 µF’a süren, A0 ile kondansatör gerilimini okuyan bir RC süreçte denendi; çıkış 2,50 V’a oturdu. Sabit kodda `Ki = 20`, yani T_i = K/Ki = 0,1 s.' },
      { code: PI_CODE },
      { p: 'Analog devreden üç farkı var: (1) Döngü **ayrık zamanlıdır**: hata yalnızca her ~10 ms’de bir okunur ve u bir sonraki okumaya kadar sabit kalır. Bu, çevrime yaklaşık yarım örnekleme aralığı kadar gecikme ekler ve 27.5’te göreceğin gibi kararlılık payını azaltır. (2) `constrain` ile integral sınırlanır: çıkış 0–5 V’ta doyarken integral büyümeye devam etmesin (**sarma**, windup). (3) PWM çıkışı RC ile süzülür; süzülmezse süreç kare dalga görür.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: Tip 0 hatası ve gereken kazanç', q: `L(s) = ${C1K}/(0,5s + 1) birim geri beslemeli çevrime r = ${fmt(C1R, 0)} V adım uygulanıyor. Kalıcı hata nedir? Hatayı %1’e indirmek için K kaç olmalı?`, steps: [`Tip 0: K_p = L(0) = ${C1K}.`, `e_ss = r/(1 + K_p) = ${fmt(C1R, 0)}/${C1K + 1}.`, '%1 hedefi: 1/(1 + K) ≤ 0,01 → 1 + K ≥ 100.'], result: `e_ss = ${fmt(C1E, 1)} V (y = ${fmt(C1R - C1E, 1)} V). %1 için K ≥ 99 gerekir: her on kat iyileşme yaklaşık on kat kazanç ister.`, verify: [C1E, 0.2, 1e-9] } },
      { example: { title: 'Örnek 2: PI ile rampa izleme', q: `PI kontrolörde K = ${C2K}, T_i = ${fmt(C2TI * 1000, 0)} ms; süreç 1/(τs + 1). Referans 1 V/s eğimle artıyor. Kalıcı hata nedir? Aynı integral hızını evirici toplayıcıda R_i = 10 kΩ, C_i = 2,2 µF ile kursan K_v ne olurdu?`, steps: [`K_v = lim s·L(s) = K/T_i = ${C2K}/${fmt(C2TI, 2)} = ${fmt(C2KV, 0)} s⁻¹.`, `e_ss = v/K_v = 1/${fmt(C2KV, 0)} V.`, `Devrede K/T_i = 1/(R_i·C_i) = 1/(10 000 · 2,2·10⁻⁶) ≈ ${fmt(C2KV2, 1)} s⁻¹.`], result: `Rampa hatası ${fmt(C2E * 1000, 0)} mV; devre seçeneğiyle K_v ≈ ${fmt(C2KV2, 1)} s⁻¹, hata ≈ ${fmt(1000 / C2KV2, 0)} mV. Tip 1 sistem adımı sıfır hatayla, rampayı sabit bir gecikmeyle izler.`, verify: [C2E * 1000, 25, 1e-9] } },
      { example: { title: 'Örnek 3: Bozucu ve integral', q: `P kontrol (K = ${C3K}), süreç DC kazancı 1, r = 1 V. Sürecin girişine sabit d = ${fmt(C3D, 1)} V bozucu ekleniyor (ör. ısı kaybı). Kalıcı y ne olur? PI ile ne olur?`, steps: ['Kalıcı halde y = u + d, u = K·(r − y).', `y = K·r − K·y + d → y·(1 + K) = K·r + d.`, `y = (${C3K} · 1 + ${fmt(C3D, 1)})/${1 + C3K}.`], result: `P ile y = ${fmt(C3Y, 2)} V: bozucunun ancak 1/(1 + K)’sı bastırılır. PI ile integratör, hata sıfır olana kadar u’yu kaydırır: y = 1 V, bozucu tamamen reddedilir.`, verify: [C3Y, 0.9, 1e-9] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: '“Kazancı çok büyütürsem hata sıfırlanır” düşüncesi yanlıştır: hata 1/(1 + K) ile küçülür ama sıfır olmaz; büyük K doyuma ve (yüksek dereceli süreçlerde) kararsızlığa götürür.' },
      { box: 'mistake', text: 'Son değer teoremini kararsız bir çevrime uygulamak: formül yine bir sayı verir ama çıkış hiç oturmaz. Önce kararlılığı kontrol et (27.5).' },
      { box: 'life', text: 'İntegratör sarması gerçek bir sorundur: çıkış doyumdayken (vana tam açık, motor tam güç) hata sürerse integral büyümeye devam eder; hedefe varılınca bu birikimi boşaltmak için büyük bir aşım olur. Simülatördeki op-amp çıkışı besleme sınırında doyduğu için bu etki analog devrede de görülebilir; gerçek kondansatörlerin sızıntısı ise integratörü “unutkan” yapar ve modellenmez.' },
      { recap: ['e_ss = lim s·R(s)/(1 + L(s)); yalnızca kararlı çevrimde geçerli.', 'Sistem tipi = L(s)’deki integratör sayısı; adım için tip 1, rampa için tip 2 sıfır hata verir.', 'Tip 0 + adım: e_ss = r/(1 + K_p); kazanç hatayı küçültür, sıfırlamaz.', 'PI’de kalıcı halde u’yu hata değil integratör taşır; sabit bozucular da reddedilir.', 'Dijital PI ayrık zamanlıdır ve integral sınırlaması (sarma önleme) ister.'] },
      { check: [{ q: 'L(s) = 50/(s(s + 10)) çevrimi birim adımda ve 2 V/s rampada ne hata verir?', a: 'Tip 1: adım hatası 0; K_v = 50/10 = 5 s⁻¹ → rampa hatası 2/5 = 0,4 V.' }, { q: 'P kontrolle y = 0,75 r kalıyor. K kaç? (süreç DC kazancı 1)', a: 'K/(1 + K) = 0,75 → K = 3.' }, { q: 'Devrede C_i’yi büyütürsen integral etkisi hızlanır mı yavaşlar mı?', a: 'Yavaşlar: K/T_i = 1/(R_i·C_i) küçülür, hata daha yavaş sıfırlanır.' }, { q: 'Dijital PI’de dt’yi sabit 10 ms varsayıp döngü aslında 25 ms sürerse ne olur?', a: 'İntegral gerçekte olması gerekenden 2,5 kat yavaş birikir; T_i fiilen 2,5 kat büyür. Bu yüzden kod gerçek Δt’yi millis() ile ölçer.' }] },
    ],
    setup() {
      const L = lab();
      const P = dual(L, -14, 0);
      const ref = L.add('dcsupply', { voltage: 1 }, -9, -6, 1);
      const rr = L.add('resistor', { resistance: 10000 }, -5, -8);
      const ry = L.add('resistor', { resistance: 10000 }, -5, -4);
      const u = opamp(L, 1, 0, P);
      const rf = L.add('resistor', { resistance: 40000 }, -1, -9);
      const ci = L.add('capacitor', { capacitance: 1, kind: 'film' }, 4, -9);
      const sw = L.add('switch', { closed: true }, 4, -12);
      const rp = L.add('resistor', { resistance: 10000 }, 7, -4);
      const cp = L.add('capacitor', { capacitance: 10, kind: 'film' }, 10, -1, 1);
      const vy = L.add('voltmeter', {}, 6, 7, 1);
      const vu = L.add('voltmeter', {}, 11, 7, 1);
      ref.label = 'Referans (−r)';
      rr.label = 'R_r';
      ry.label = 'R_y';
      rf.label = 'R_f';
      ci.label = 'C_i';
      sw.label = 'İntegral (aç = PI)';
      rp.label = 'R_s';
      cp.label = 'C_s';
      vy.label = 'y';
      vu.label = 'u';
      L.wire(L.T(ref, '+'), P.gnd, 'black');
      L.wire(L.T(ref, '−'), L.T(rr, 0), 'yellow');
      L.wire(L.T(rr, 1), L.T(u, 'IN1−'), 'yellow');
      L.wire(L.T(ry, 1), L.T(u, 'IN1−'), 'yellow');
      L.wire(L.T(u, 'IN1+'), P.gnd, 'black');
      L.wire(L.T(u, 'IN1−'), L.T(rf, 0), 'green');
      L.wire(L.T(rf, 1), L.T(ci, 0), 'green');
      L.wire(L.T(ci, 1), L.T(u, 'OUT1'), 'green');
      L.wire(L.T(sw, 0), L.T(ci, 0), 'white');
      L.wire(L.T(sw, 1), L.T(ci, 1), 'white');
      L.wire(L.T(u, 'OUT1'), L.T(rp, 0), 'orange');
      L.wire(L.T(rp, 1), L.T(cp, 0), 'orange');
      L.wire(L.T(cp, 1), P.gnd, 'black');
      const yb = follower(L, u, 2, L.T(rp, 1));
      L.wire(yb, L.T(ry, 0), 'blue');
      L.wire(L.T(vy, '+'), yb, 'blue');
      L.wire(L.T(vy, '−'), P.gnd, 'black');
      L.wire(L.T(vu, '+'), L.T(u, 'OUT1'), 'orange');
      L.wire(L.T(vu, '−'), P.gnd, 'black');
      L.note('Kontrolör (evirici toplayıcı) → süreç R_s·C_s (τ = 0,1 s) → izleyici → geri besleme', 0, -15);
      return L.c;
    },
    setupText: 'Referans **r = 1 V** (toplayıcıya −1 V olarak girer). Kontrolör: R_r = R_y = 10 kΩ, **R_f = 40 kΩ** → K = 4; C_i anahtarla kısa devre (P kontrol). Süreç: R_s = 10 kΩ, C_s = 10 µF (K_süreç = 1, τ = 0,1 s). Voltmetreler çıkış **y** ve kontrol işareti **u**’yu ölçüyor.',
    steps: [
      { kind: 'calc', text: 'P kontrolde (K = 4, r = 1 V) kalıcı durum hatası e_ss kaç V?', unit: 'V', answer: 1 / (1 + K3), tol: 0.02, why: 'e_ss = r/(1 + K) = 1/5 = 0,2 V → y_ss = 0,8 V.' },
      { kind: 'measure', text: '**y** voltmetresi kaç V gösteriyor?', unit: 'V', answer: (x) => vSigned(x, 'y'), tol: 0.02, abs: 0.01, why: 'y = r·K/(1 + K) = 0,8 V: referansın %20 altında kalıyor.' },
      { text: 'Yalnızca **R_f**’yi büyüterek (anahtar kapalı, P kontrol) hatayı **50 mV’un altına** indir.', hint: '1/(1 + K) ≤ 0,05 → K ≥ 19 → R_f ≥ 190 kΩ (ör. 200 kΩ).', check: (x) => first(x, 'switch').props.closed && Math.abs(1 - vSigned(x, 'y')) <= 0.05 && vSigned(x, 'y') < 0.999, why: 'K = 20 ile y ≈ 0,952 V: hata küçüldü ama sıfır olmadı. Her on kat iyileşme on kat kazanç ister.' },
      { kind: 'predict', text: 'Hata tam sıfır olsaydı P kontrolörün çıkışı u = K·e ne olurdu?', options: ['r kadar', 'Sıfır: süreç beslenmez, çıkış düşer', 'Sonsuz', 'K kadar'], answer: 1, why: 'Bu yüzden tip 0 çevrimde hata zorunludur: süreç girişini ancak sıfırdan farklı bir hata üretebilir.' },
      { text: '**İntegral** anahtarını **aç** (C_i devreye girsin): çıkış referansa otursun (|r − y| ≤ 5 mV).', hint: 'Anahtar açılınca Z_f = R_f + 1/(sC_i): PI kontrolör. Birkaç zaman sabiti bekle.', check: (x) => !first(x, 'switch').props.closed && Math.abs(1 - vSigned(x, 'y')) <= 0.005, why: 'Açık çevrimde orijine bir kutup eklendi: sistem tip 1 oldu, adım hatası sıfır.' },
      { kind: 'measure', text: 'Hata sıfırken kontrolör çıkışı **u** kaç V?', unit: 'V', answer: (x) => vSigned(x, 'u'), tol: 0.02, abs: 0.01, why: 'u = 1 V: süreç (K = 1) 1 V çıkış için 1 V giriş ister. Bu gerilimi artık hata değil, C_i üzerinde birikmiş integral sağlıyor.' },
      { kind: 'calc', text: 'PI ayarlıyken referans v = 2 V/s eğimli rampa olsaydı kalıcı hata v/K_v kaç **mV** olurdu? (K_v = K/T_i, K = 4, T_i = R_f·C_i = 40 ms)', unit: 'mV', answer: (2 / (4 / 0.04)) * 1000, tol: 0.02, why: 'K_v = lim s·L(s) = K/T_i = 100 s⁻¹ → e_ss = 2/100 = 0,02 V = 20 mV. Tip 1 sistem rampayı sabit hatayla izler. (K/T_i = 1/(R_y·C_i): R_f’den bağımsızdır.)' },
    ],
    quiz: [
      { q: 'L(s) = 10/((s + 1)(s + 2)) birim geri beslemede adım girişe kalıcı hata (r = 1)?', options: ['0', '1/11', '1/6', '1/5'], answer: 2, explain: 'K_p = L(0) = 5 → 1/(1 + 5).' },
      { q: 'L(s) = 20/(s(s + 4)). Sistem tipi ve birim rampa hatası?', options: ['Tip 0; ∞', 'Tip 1; 0,2', 'Tip 1; 0', 'Tip 2; 0'], answer: 1, explain: 'Bir integratör: K_v = 20/4 = 5 → 1/5.' },
      { q: 'PI kontrolörün adım hatasını sıfırlamasının nedeni?', options: ['Kazancı sonsuz yapması', 'Açık çevrime orijinde kutup eklemesi (DC kazanç sonsuz)', 'Süreci hızlandırması', 'Geri beslemeyi pozitif yapması'], answer: 1, explain: 'L(0) → ∞ ⇒ e_ss = r/(1 + L(0)) = 0.' },
      { q: 'Son değer teoremi hangi koşulda kullanılabilir?', options: ['Her zaman', 'Kapalı çevrim kararlıysa (s·E(s)’nin kutupları sol yarı düzlemde)', 'Yalnızca tip 0 sistemlerde', 'Yalnızca rampa girişte'], answer: 1, explain: 'Kararsız sistemde sınır yoktur; formül anlamsız bir sayı verir.' },
    ],
    summary: ['e_ss = lim s·R(s)/(1 + L(s)); sistem tipi = L(s)’deki integratör sayısı.', 'Tip 0 + adım: e_ss = r/(1 + K_p); kazanç hatayı küçültür, sıfırlamaz.', 'İntegral etkisi tipi 1 yapar: adım hatası 0, rampa hatası v/K_v.', 'PI’de kalıcı halde u’yu hata değil integratör taşır.'],
  },

  // ------------------------------------------------------------------ 27.4
  {
    id: 'l27-ikinci',
    level: 27,
    title: '27.4 İkinci derece kapalı çevrim: sönüm ve aşım',
    tagline: 'Kazanç arttıkça hızlanır ama sallanır',
    duration: '40 dk',
    parts: ['Op-amp (LM358, çift) ×2', 'Sinyal jeneratörü (kare)', 'Direnç ×8', 'Kondansatör ×2', 'Osiloskop'],
    goals: ['Kapalı çevrim karakteristik denkleminden ω_n ve ζ’yi bulmak', 'Yüzde aşım ve tepe zamanını ζ ve ω_n ile hesaplayıp ölçmek', 'Kazanç artışının kalıcı hata ile aşım arasındaki ödünleşimini görmek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Bir asansör hedef kata hızla varıp birkaç santimetre geçerse ve geri dönerse yolcular bunu hemen hisseder. Bir robot kolu hedefi aşarsa parçaya çarpar. Çoğu kontrol şartnamesi bu yüzden “yerleşme 0,5 s’den kısa, aşım %10’dan az” gibi iki sayıyla yazılır. Bu sayıları kutupların yerine bağlayan en önemli model **ikinci derece** sistemdir: daha karmaşık sistemlerin davranışı da çoğu zaman en baskın iki kutbuyla özetlenir.' },
      { h: 'Standart ikinci derece biçim' },
      { formula: 'T(s) = K_dc · ω_n² / (s² + 2ζω_n·s + ω_n²)', where: 'ω_n: doğal frekans, ζ: sönüm oranı. 0 < ζ < 1 ise kutuplar karmaşık eşleniktir: s = −ζω_n ± jω_n√(1 − ζ²).' },
      { p: 'Terimler: **ω_n** sönüm olmasaydı sistemin salınacağı açısal frekans; **ζ** (zeta) sönümün “kritik sönüm”e oranı. ζ = 1’de kutuplar çakışır (kritik sönüm, aşımsız en hızlı); ζ > 1’de iki ayrı gerçek kutup (aşırı sönüm); ζ < 1’de karmaşık eşlenik çift (az sönüm, aşım var). Kutbun sanal kısmı **ω_d = ω_n√(1 − ζ²)** gerçek salınım frekansıdır, gerçek kısmı **σ = ζω_n** zarfın sönme hızıdır.' },
      { h: 'Aşım ve tepe zamanının türetilmesi' },
      { steps: ['ζ < 1 için birim adım cevabı: y(t) = 1 − e^(−σt)·[cos ω_d t + (σ/ω_d)·sin ω_d t].', 'Türev alıp sıfıra eşitle: dy/dt = (ω_n²/ω_d)·e^(−σt)·sin ω_d t = 0 → sin ω_d t = 0.', 'İlk tepe: ω_d·t_p = π → t_p = π/ω_d.', 't_p’yi yerine koy: cos π = −1, sin π = 0 → y(t_p) = 1 + e^(−σπ/ω_d).', 'σ/ω_d = ζ/√(1 − ζ²) olduğundan M_p = exp(−πζ/√(1 − ζ²)).', 'Zarf e^(−σt) %2’ye 4/σ’da iner: t_s ≈ 4/(ζω_n).'] },
      { formula: 'M_p = exp(−πζ / √(1 − ζ²))        t_p = π / (ω_n·√(1 − ζ²))        t_s ≈ 4 / (ζ·ω_n)', where: 'M_p: aşımın son değere oranı; t_p: ilk tepeye ulaşma süresi; t_s: ±%2 yerleşme.' },
      { table: { head: ['ζ', '1,0', '0,707', '0,5', '0,333', '0,2'], rows: [['Aşım M_p', '%0', '%4,3', '%16,3', '%32,9', '%52,7']] } },
      { p: 'Geometrik yorum: kutbun orijine uzaklığı ω_n, negatif gerçek eksenle yaptığı açı θ ise cos θ = ζ’dir. Aynı açıdaki (orijinden çıkan aynı doğru üzerindeki) bütün kutuplar aynı aşımı verir; aynı düşey doğrudaki kutuplar aynı yerleşme zamanını verir. Ters yönde de çalışır: ölçülen aşımdan ζ = −ln M_p / √(π² + ln² M_p) bulunur.' },
      { h: 'İki gecikmeli süreç + oransal kontrol' },
      { p: 'Tamponla ayrılmış iki özdeş RC kademesi: G(s) = 1/(τs + 1)². Birim geri besleme ve K kazancıyla karakteristik denklem (τs + 1)² + K = 0, yani τ²s² + 2τs + (1 + K) = 0.' },
      { p: 'Neden tampon? Tampon olmadan ikinci RC birincinin kondansatörünü yükler; iki kutup özdeş kalmaz ve (τs + 1)² çarpımı geçersiz olur. Gerilim izleyici, kademeleri birbirinden yalıtarak transfer fonksiyonlarının basitçe çarpılmasını sağlar. Türetme: τ²’ye bölersen s² + (2/τ)·s + (1 + K)/τ² = 0; standart biçimle karşılaştır: ω_n² = (1 + K)/τ² ve 2ζω_n = 2/τ.' },
      { formula: 'ω_n = √(1 + K) / τ        ζ = 1 / √(1 + K)        y_ss = r·K / (1 + K)', where: 'ζ·ω_n = 1/τ sabittir: kutuplar düşey bir doğru üzerinde yukarı–aşağı açılır (kök yer eğrisi). Yerleşme zamanı değişmez; salınım frekansı ve aşım artar.' },
      { fig: sPlane(`<path class="sk-a" d="M210 15 V175" style="stroke-dasharray:4 4"/>${xMark(210, 95, 'K = 0 (çift)', 22)}${xMark(210, 60, 'K = 3')}${xMark(210, 130, '', 0)}${xMark(210, 38, 'K = 8', -6)}${xMark(210, 152, '', 0)}${sym.text(150, 185, 'σ = −1/τ', 'sk-t')}`), caption: 'Kök yer eğrisi: K = 0’da −1/τ’daki çift kutup, K arttıkça σ = −1/τ düşey doğrusunda ayrılır. Sanal kısım √K/τ ile büyür, ζ küçülür.' },
      { fig: plot({ series: [1, 3, 8].map((k) => ({ pts: loopStep(k, 2, 8).map(([t, y]) => [t, (y * (1 + k)) / k]), label: `K = ${k} (ζ = ${fmt(zetaOf(k))})` })), x0: 0, x1: 8, y0: 0, y1: 1.5, xlabel: 't / τ', ylabel: 'y / y(∞)', hlines: [{ y: 1, label: '' }] }), caption: 'Son değere göre normalize adım cevapları: K büyüdükçe ζ küçülür, aşım artar.' },
      { fig: loopFig('K', '1', 'r', 'e', 'y'), caption: 'Devrenin blok diyagramı: fark yükselteci (toplama noktası) → K → 1/(τs+1)² → y; birim geri besleme.' },
      { box: 'tip', text: 'Tasarım ödünleşimi: K’yi büyütmek kalıcı hatayı 1/(1 + K) ile küçültür ama ζ’yi düşürür. İkisini birlikte iyileştirmek için kontrolöre dinamik (PI, PD, öncü/artçı dengeleyici) eklemek gerekir.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: Karakteristik denklemden cevap', q: 'Kapalı çevrim karakteristik denklemi s² + 4s + 20 = 0. ω_n, ζ, aşım, tepe zamanı ve yerleşme zamanı nedir?', steps: [`ω_n = √20 ≈ ${fmt(D1WN, 3)} rad/s.`, `2ζω_n = 4 → ζ = 2/${fmt(D1WN, 3)} ≈ ${fmt(D1Z, 3)}.`, `ω_d = ω_n√(1 − ζ²) = ${fmt(D1WD, 0)} rad/s (kutuplar −2 ± j4).`, `M_p = exp(−π·${fmt(D1Z, 3)}/${fmt(Math.sqrt(1 - D1Z * D1Z), 3)}) ≈ %${fmt(mpOf(D1Z), 1)}.`, `t_p = π/ω_d ≈ ${fmt(Math.PI / D1WD, 3)} s; t_s ≈ 4/σ = 4/2 = 2 s.`], result: `Aşım ≈ %${fmt(mpOf(D1Z), 1)}, t_p ≈ ${fmt(Math.PI / D1WD, 2)} s, t_s ≈ 2 s.`, verify: [mpOf(D1Z), 20.79, 0.002] } },
      { example: { title: 'Örnek 2: Dersin çevriminde K = 15', q: `Uygulamadaki çevrimde (τ = ${fmt(TAU4, 1)} s, referans adımı 0,5 V) kazanç K = ${D2K} yapılsaydı ζ, ω_n, aşım, t_p ve son değer ne olurdu?`, steps: [`ζ = 1/√(1 + ${D2K}) = 1/4 = ${fmt(zetaOf(D2K))}.`, `ω_n = √${1 + D2K}/${fmt(TAU4, 1)} = ${fmt(Math.sqrt(1 + D2K) / TAU4, 0)} rad/s.`, `M_p = exp(−π·0,25/√0,9375) ≈ %${fmt(mpOf(zetaOf(D2K)), 1)}.`, `t_p = π·τ/√K = π · 0,1/√15 ≈ ${fmt(tpOf(D2K) * 1000, 1)} ms.`, `y_ss = 0,5 · ${D2K}/${D2K + 1} ≈ ${fmt(500 * D2K / (D2K + 1), 1)} mV.`], result: `Aşım ≈ %${fmt(mpOf(zetaOf(D2K)), 1)}, t_p ≈ ${fmt(tpOf(D2K) * 1000, 0)} ms, son değer ≈ ${fmt(500 * D2K / (D2K + 1), 0)} mV. Simülatörde R_f = 140 kΩ ile ölçülen aşım ≈ %44,4, tepe zamanı ≈ 81,5 ms: model tutuyor. Kalıcı hata %6’ya indi ama çıkış son değerini %44 aşıyor.`, verify: [mpOf(zetaOf(D2K)), 44.38, 0.01] } },
      { example: { title: 'Örnek 3: Aşım sınırından en büyük kazanç', q: 'Aynı yapıda aşımın %10’u geçmemesi isteniyor. İzin verilen en büyük K ve buna karşılık gelen kalıcı hata nedir?', steps: [`ζ = −ln 0,1/√(π² + ln² 0,1) ≈ ${fmt(D3ZMIN, 3)}.`, `ζ = 1/√(1 + K) → K = 1/ζ² − 1 ≈ ${fmt(D3KMAX, 2)}.`, `e_ss = 1/(1 + K) ≈ %${fmt(100 / (1 + D3KMAX), 1)}.`], result: `K ≤ ${fmt(D3KMAX, 2)}; ama bu kazançta kalıcı hata ≈ %${fmt(100 / (1 + D3KMAX), 0)}. Yalnız P kontrolle iki şartı birden sağlamak mümkün değil: integral ya da türev etkisi gerekir.`, verify: [D3KMAX, 1.862, 0.002] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Aşımı referansa göre ölçmek: P kontrollü çevrimde çıkış referansa değil r·K/(1 + K)’ye oturur. M_p, **son değere** göre tanımlıdır: (tepe − son)/(son − başlangıç). Referansa göre ölçersen aşımı olduğundan küçük bulursun.' },
      { box: 'mistake', text: 't_s ≈ 4/(ζω_n) formülünü kesin sanmak: bu zarf yaklaşımıdır ve küçük ζ için iyidir. ζ ≥ 0,7 civarında gerçek yerleşme zamanı formülden belirgin biçimde sapabilir; ölçümle karşılaştırırken bunu hesaba kat.' },
      { box: 'life', text: 'Büyük K’de kontrolör çıkışı adımın ilk anında K·r’ye sıçrar. K = 15 ve 0,5 V adımda bu 7,5 V’tur; LM358 çıkışı bu derste +9 V beslemede en çok ≈ 7,5 V’a çıkabildiği için doyum sınırındadır. Daha büyük K’de çıkış kırpılır ve cevap doğrusal modelden sapar. Gerçek süreçlerde ayrıca sürtünme, boşluk (backlash) ve sensör gürültüsü vardır; simülatördeki RC süreç bunlardan arınmıştır.' },
      { recap: ['Standart biçim: s² + 2ζω_n s + ω_n²; kutuplar −ζω_n ± jω_d, ω_d = ω_n√(1 − ζ²).', 'M_p = exp(−πζ/√(1 − ζ²)) yalnızca ζ’ye; t_p = π/ω_d; t_s ≈ 4/(ζω_n).', 'İki gecikme + K: ζ = 1/√(1 + K), ω_n = √(1 + K)/τ, ζω_n = 1/τ sabit.', 'K ↑ → kalıcı hata ↓, aşım ↑: P kontrolün temel ödünleşimi.', 'Ölçülen aşımdan ζ geri hesaplanabilir; aşım son değere göre ölçülür.'] },
      { check: [{ q: 'Kutuplar −3 ± j4 ise ζ ve ω_n?', a: 'ω_n = √(9 + 16) = 5 rad/s; ζ = 3/5 = 0,6 (aşım ≈ %9,5).' }, { q: 'Bu dersin yapısında τ’yu yarıya indirirsen (K sabit) aşım ve t_p nasıl değişir?', a: 'Aşım aynı kalır (ζ yalnız K’ye bağlı); ω_n iki katına çıkar, t_p yarıya iner.' }, { q: 'Ölçülen aşım %25 ise ζ yaklaşık kaçtır?', a: 'ln 0,25 ≈ −1,386 → ζ = 1,386/√(9,87 + 1,92) ≈ 0,40.' }, { q: 'K = 0’da kapalı çevrim kutupları nerededir, cevap nasıldır?', a: 'İkisi de −1/τ’da (çift kutup, ζ = 1). Her K > 0’da kutuplar −1/τ ± j√K/τ olur, yani hemen düşey doğruya ayrılır: bu yapıda aşımsız bir pozitif K yoktur.' }] },
    ],
    setup() {
      const L = lab();
      const P = dual(L, -17, 0);
      const g = L.add('funcgen', { waveform: 'square', freq: 0.5, amplitude: 0.25, offset: 0.25 }, -12, -7, 1);
      const ra = L.add('resistor', { resistance: 100000 }, -8, -9);
      const rb = L.add('resistor', { resistance: 100000 }, -5, -6, 1);
      const rc = L.add('resistor', { resistance: 100000 }, -8, 3);
      const rd = L.add('resistor', { resistance: 100000 }, -3, 6);
      const u1 = opamp(L, -2, 0, P);
      const rf = L.add('resistor', { resistance: 20000 }, 2, -6);
      const rg = L.add('resistor', { resistance: 10000 }, -1, -9, 1);
      const r1 = L.add('resistor', { resistance: 10000 }, 6, -6);
      const c1 = L.add('capacitor', { capacitance: 10, kind: 'film' }, 8, -3, 1);
      const u2 = opamp(L, 10, 2, P);
      const r2 = L.add('resistor', { resistance: 10000 }, 14, -4);
      const c2 = L.add('capacitor', { capacitance: 10, kind: 'film' }, 16, -1, 1);
      const sc = L.add('scope', { timeDiv: 0.2, vDiv1: 0.2, vDiv2: 0.2 }, 4, 11);
      rf.label = 'R_f';
      rg.label = 'R_g';
      r1.label = 'R1';
      c1.label = 'C1';
      r2.label = 'R2';
      c2.label = 'C2';
      u1.label = 'U1 (fark + K)';
      u2.label = 'U2 (tamponlar)';
      // toplama noktası: U1/1 birim kazançlı fark yükselteci → e = r − y
      L.wire(L.T(g, 'GND'), P.gnd, 'black');
      L.wire(L.T(g, 'Çıkış'), L.T(ra, 0), 'yellow');
      L.wire(L.T(ra, 1), L.T(u1, 'IN1+'), 'yellow');
      L.wire(L.T(u1, 'IN1+'), L.T(rb, 0), 'yellow');
      L.wire(L.T(rb, 1), P.gnd, 'black');
      L.wire(L.T(rc, 1), L.T(u1, 'IN1−'), 'blue');
      L.wire(L.T(u1, 'IN1−'), L.T(rd, 0), 'green');
      L.wire(L.T(rd, 1), L.T(u1, 'OUT1'), 'green');
      // kazanç: U1/2 evirmeyen, K = 1 + R_f/R_g
      L.wire(L.T(u1, 'OUT1'), L.T(u1, 'IN2+'), 'white');
      L.wire(L.T(u1, 'IN2−'), L.T(rg, 0), 'green');
      L.wire(L.T(rg, 1), P.gnd, 'black');
      L.wire(L.T(u1, 'IN2−'), L.T(rf, 0), 'green');
      L.wire(L.T(rf, 1), L.T(u1, 'OUT2'), 'green');
      // süreç: R1C1 → tampon → R2C2 → tampon
      L.wire(L.T(u1, 'OUT2'), L.T(r1, 0), 'orange');
      L.wire(L.T(r1, 1), L.T(c1, 0), 'orange');
      L.wire(L.T(c1, 1), P.gnd, 'black');
      const b1 = follower(L, u2, 1, L.T(r1, 1));
      L.wire(b1, L.T(r2, 0), 'orange');
      L.wire(L.T(r2, 1), L.T(c2, 0), 'orange');
      L.wire(L.T(c2, 1), P.gnd, 'black');
      const y = follower(L, u2, 2, L.T(r2, 1));
      L.wire(y, L.T(rc, 0), 'blue');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), y, 'blue');
      L.wire(L.T(sc, 'GND'), P.gnd, 'black');
      L.note('r (CH1) → [fark] → K = 1 + R_f/R_g → R1C1 → tampon → R2C2 → tampon → y (CH2)', 0, -13);
      return L.c;
    },
    setupText: 'Referans 0 ↔ 0,5 V kare dalga (0,5 Hz). U1’in ilk yarısı **fark yükselteci** (e = r − y), ikinci yarısı **K = 1 + R_f/R_g = 3** kazanç. Süreç: tamponla ayrılmış iki RC (10 kΩ, 10 µF; τ = 0,1 s). CH1 referans, CH2 çıkış. İlk tam adım için ~3 s bekle.',
    steps: [
      { kind: 'calc', text: 'K = 3 için sönüm oranı ζ = 1/√(1 + K) kaç?', unit: '', answer: zetaOf(3), tol: 0.02, why: '1/√4 = 0,5; ω_n = √4 / 0,1 = 20 rad/s.' },
      { kind: 'calc', text: 'Beklenen yüzde aşım M_p kaç?', unit: '%', answer: mpOf(zetaOf(3)), tol: 0.03, why: `exp(−π·0,5/√0,75) ≈ ${fmt(mpOf(0.5) / 100, 3)} → %${fmt(mpOf(0.5), 1)}.` },
      { kind: 'measure', text: 'Osiloskopta çıkışın (CH2) **yüzde aşımını** ölç: (tepe − son değer) / (son değer − başlangıç).', unit: '%', answer: (x) => info(x)?.mp ?? 0, tol: 0.08, abs: 1, why: 'Hesapla aynı: iki kutup −10 ± j17,3 rad/s’de.' },
      { kind: 'measure', text: 'Adımdan ilk tepeye kadar geçen süre t_p kaç **ms**?', unit: 'ms', answer: (x) => (info(x)?.tp ?? 0) * 1000, tol: 0.06, abs: 6, why: `t_p = π/(ω_n√(1 − ζ²)) = π·τ/√K ≈ ${fmt(tpOf(3) * 1000, 0)} ms.` },
      { kind: 'measure', text: 'Çıkışın oturduğu son değer kaç **mV**? (referans 500 mV)', unit: 'mV', answer: (x) => (info(x)?.yf ?? 0) * 1000, tol: 0.03, abs: 5, why: 'y_ss = r·K/(1 + K) = 500 · 3/4 = 375 mV: P kontrolün kalıcı hatası (27.3).' },
      { text: 'Kalıcı hatayı küçültmek için yalnızca **R_f**’yi değiştirerek **K = 8** yap ve yeni adımı bekle: çıkış en az 430 mV’a otursun.', hint: 'K = 1 + R_f/R_g = 8 → R_f = 70 kΩ. Yeni yükselen kenarın tamamlanması için ~3 s bekle.', check: (x) => { const k = 1 + byLabel(x, 'R_f').props.resistance / byLabel(x, 'R_g').props.resistance; const s = info(x); return Math.abs(k - 8) <= 0.5 && !!s && s.yf >= 0.43 && s.mp >= 25; }, why: 'y_ss = 500 · 8/9 ≈ 444 mV: hata %25’ten %11’e indi; ama ζ = 1/3 oldu.' },
      { kind: 'measure', text: 'K = 8 iken yüzde aşım kaç oldu?', unit: '%', answer: (x) => info(x)?.mp ?? 0, tol: 0.08, abs: 1.5, why: `ζ = 1/3 → M_p = exp(−π/√8) ≈ %${fmt(mpOf(1 / 3), 1)}: hata azaldı, aşım iki katına çıktı.` },
    ],
    quiz: [
      { q: 'ζ = 0,6 için yüzde aşım yaklaşık?', options: ['%0', '%9,5', '%16,3', '%25'], answer: 1, explain: 'exp(−π·0,6/0,8) = exp(−2,356) ≈ 0,095.' },
      { q: 's² + 6s + 25 = 0 için ω_n ve ζ?', options: ['25 rad/s; 6', '5 rad/s; 0,6', '5 rad/s; 1,2', '6 rad/s; 0,5'], answer: 1, explain: 'ω_n² = 25, 2ζω_n = 6 → ζ = 0,6.' },
      { q: 'Aşım yalnızca neye bağlıdır?', options: ['ω_n', 'ζ', 'Adım genliğine', 'K_dc'], answer: 1, explain: 'M_p = exp(−πζ/√(1 − ζ²)): yalnızca sönüm oranı.' },
      { q: 'Bu dersteki çevrimde K artınca yerleşme zamanı t_s ≈ 4/(ζω_n) nasıl değişir?', options: ['Kısalır', 'Uzar', 'Değişmez: ζω_n = 1/τ sabit', 'Sonsuz olur'], answer: 2, explain: 'Kutupların gerçek kısmı −1/τ’da kalır; yalnız sanal kısım büyür.' },
    ],
    summary: ['Standart biçim: s² + 2ζω_n s + ω_n²; kutuplar −ζω_n ± jω_n√(1 − ζ²).', 'M_p = exp(−πζ/√(1 − ζ²)) yalnızca ζ’ye bağlı; t_p = π/ω_d.', 'İki gecikme + K: ζ = 1/√(1 + K), ω_n = √(1 + K)/τ.', 'K ↑ → kalıcı hata ↓, aşım ↑: P kontrolün temel ödünleşimi.'],
  },

  // ------------------------------------------------------------------ 27.5
  {
    id: 'l27-kararlilik',
    level: 27,
    title: '27.5 Kararlılık: Routh–Hurwitz, kazanç ve faz payı',
    tagline: 'Üç kutup, kritik kazanç ve sürekli salınım',
    duration: '45 dk',
    parts: ['Op-amp (LM358, çift) ×2', 'Sinyal jeneratörü (sinüs)', 'Direnç ×6', 'Kondansatör ×3', 'Anahtar', 'Osiloskop'],
    goals: ['Routh–Hurwitz ölçütüyle kararlılık sınırındaki kazancı bulmak', 'Açık çevrim frekans cevabından faz geçiş frekansını, kazanç ve faz payını okumak', 'Kritik kazancın üstünde çevrimin sürekli salınıma girdiğini gözlemek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Mikrofonu hoparlöre yaklaştırınca duyulan çığlık, kazancı fazla açılmış bir sıcaklık kontrolörünün fırını sürekli ısıtıp soğutması, bir drone’un PID ayarı sert olunca titremesi: hepsi aynı olaydır. Geri besleme, düzeltmeyi geç ve fazla yaptığında kendi kendini besleyen bir salınıma dönüşür. Kontrol mühendisliğinde ilk soru “ne kadar iyi?” değil, “kararlı mı ve ne kadar paylı?” sorusudur.' },
      { h: 'Kararlılık' },
      { p: 'Doğrusal bir sistem, karakteristik denkleminin **tüm kökleri sol yarı düzlemdeyse** kararlıdır. Birinci ve ikinci derece çevrimler (27.3, 27.4) her pozitif K için kararlıdır; üçüncü kutup eklenince durum değişir.' },
      { p: 'Neden kökler? Kapalı çevrimin doğal cevabı Σ cᵢ·e^(sᵢt) toplamıdır; sᵢ karakteristik denklemin kökleri (kapalı çevrim kutupları). Gerçek kısmı negatif olan her terim söner, pozitif olan büyür, sıfır olan sabit genlikle sürer. Tek bir sağ yarı düzlem kökü bile çıkışı sonunda sınırsız büyütür; gerçekte bu büyümeyi doyum durdurur.' },
      { h: 'Routh–Hurwitz' },
      { p: 'Kökleri tek tek bulmadan işaretlerini öğrenmenin yolu Routh tablosudur. İlk iki satıra katsayılar sırayla, birer atlayarak yazılır; sonraki her satır üstteki iki satırdan çapraz çarpımla hesaplanır: b₁ = (a₁a₂ − a₀a₃)/a₁ biçiminde. **Birinci sütundaki işaret değişimi sayısı, sağ yarı düzlemdeki kök sayısına eşittir.** Üçüncü derece a₃s³ + a₂s² + a₁s + a₀ için bu, tüm katsayılar pozitifken tek bir koşula iner: a₂·a₁ > a₃·a₀.' },
      { p: 'Üç özdeş gecikme G(s) = 1/(τs + 1)³ ve K kazancı: (τs + 1)³ + K = 0 → τ³s³ + 3τ²s² + 3τs + (1 + K) = 0.' },
      { table: { head: ['Satır', '1. sütun', '2. sütun'], rows: [['s³', 'τ³', '3τ'], ['s²', '3τ²', '1 + K'], ['s¹', '(9τ³ − τ³(1 + K)) / 3τ² = τ(8 − K)/3', '0'], ['s⁰', '1 + K', '0']] } },
      { formula: 'Birinci sütunda işaret değişimi olmamalı:   −1 < K < 8        K_kr = 8,   ω_kr = √3 / τ', where: 'K = 8’de s¹ satırı sıfırlanır; yardımcı denklem 3τ²s² + 9 = 0 → s = ±j√3/τ: sönümsüz salınım.' },
      { p: 'Yardımcı denklem, sıfırlanan satırın hemen üstündeki satırdan kurulur: 3τ²s² + (1 + K) = 0, K = 8’de 3τ²s² + 9 = 0. Kökleri sanal eksen üzerindedir; çevrim tam bu frekansta, ne büyüyen ne sönen bir salınım yapar.' },
      { h: 'Frekans bölgesinde aynı sonuç' },
      { p: 'Her gecikme −arctan(ωτ) faz ekler. Toplam faz −180° olduğunda (her kademe −60°, ωτ = √3) negatif geri besleme pozitife döner. Bu **faz geçiş frekansında** süreç kazancı (1/√(1 + 3))³ = 1/8’dir: çevrim kazancı K/8 = 1 olursa salınım kendini besler (Barkhausen koşulu).' },
      { fig: plot({ series: [{ fn: (x) => -3 * deg(Math.atan(x)), label: '∠G (derece)' }], x0: 0, x1: 4, y0: -270, y1: 0, xlabel: 'ωτ', ylabel: 'faz (°)', hlines: [{ y: -180, label: '−180°' }], marks: [{ x: Math.sqrt(3), y: -180, label: 'ωτ = √3' }], ticksY: [-270, -180, -90, 0] }), caption: 'Üç gecikmeli sürecin fazı: her kademe en çok −90° ekler, toplam −180°’yi ωτ = √3’te keser.' },
      { fig: plot({ series: [4, 8].map((k) => ({ fn: (x) => k / (1 + x * x) ** 1.5, label: `K·|G|, K = ${k}` })), x0: 0, x1: 3, y0: 0, y1: 4, xlabel: 'ωτ', ylabel: '|L(jω)|', hlines: [{ y: 1, label: '|L| = 1' }], vlines: [{ x: Math.sqrt(3), label: 'faz −180°' }], marks: [{ x: Math.sqrt(3), y: 0.5, label: 'K = 4: 0,5' }] }), caption: 'Çevrim kazancının genliği: faz −180° iken K = 4 için 0,5 (kazanç payı 2), K = 8 için tam 1 (sınır).' },
      { formula: 'Kazanç payı  GM = K_kr / K  (dB: 20·log)        Faz payı  PM = 180° + ∠L(jω_c),  |L(jω_c)| = 1', where: `K = 4 için GM = 2 (6 dB); ω_c·τ ≈ ${fmt(WC5)} → PM ≈ ${fmt(PM5, 0)}°.` },
      { p: '**Kazanç payı**, kararsızlığa varmadan kazancın kaç kat artabileceğidir; **faz payı**, |L| = 1 olduğu frekansta (kazanç geçiş frekansı ω_c) kararsızlığa kaç derece faz gecikmesi kaldığıdır. Faz payı özellikle önemlidir: ölü zaman, örnekleme ve filtreler kazancı değil fazı bozar. Yaygın tasarım hedefi GM ≥ 6 dB, PM ≥ 45°’dir; K = 4 bu yüzden “sınırda” bir ayardır.' },
      { fig: plot({ series: [4, 8].map((k) => ({ pts: loopStep(k, 3, 16).map(([t, y]) => [t, (y * (1 + k)) / k]), label: `K = ${k}` })), x0: 0, x1: 16, y0: 0, y1: 2.2, xlabel: 't / τ', ylabel: 'y / y(∞)', hlines: [{ y: 1, label: '' }] }), caption: 'Üç gecikmeli çevrimin adım cevabı: K = 4’te sönümlü, K = K_kr = 8’de sabit genlikli salınım.' },
      { box: 'tip', text: `Ziegler–Nichols’ün “nihai kazanç” yöntemi tam olarak bu deneydir: K sürekli salınıma kadar artırılır (K_u), periyot ölçülür (T_u); P için K = 0,5·K_u, PI için K = 0,45·K_u ve T_i = T_u/1,2 seçilir. Bu süreçte K_u = 8, T_u = 2π/ω_kr ≈ ${fmt(TU5 * 1000, 1)} ms: PI için K ≈ ${fmt(0.45 * 8, 1)}, T_i ≈ ${fmt((TU5 / 1.2) * 1000, 1)} ms. Bu kural kaba bir başlangıçtır; çoğu zaman %25 civarı aşım verir.` },
      { h: 'Ayrık zamanlı kontrol: Arduino döngüsü' },
      { p: 'Bu derste kontrolör analog bir op-amp’tir ve her an çalışır. Aynı kontrolörü bir Arduino `loop()` içinde yazarsan çıkış yalnızca her T_s saniyede bir güncellenir ve arada sabit tutulur (sıfırıncı derece tutucu, ZOH). Basamaklı bir sinyal, ortalama olarak gerçek sinyalin T_s/2 gerisindedir. Hesap, okuma ile yazma arasında bir örnek sürerse gecikme yaklaşık 1,5·T_s olur. Gecikme T_d genliği değiştirmez ama −ω·T_d radyan faz ekler: faz geçiş frekansı aşağı kayar, orada süreç kazancı daha büyüktür, yani **kritik kazanç düşer**. Sürekli zaman formülü K_kr = 8, ayrık döngünün sınırını olduğundan iyimser gösterir.' },
      { formula: '3·arctan(ω·τ) + ω·T_d = π        K_kr = (1 + (ωτ)²)^(3/2)', where: 'T_d: döngünün eşdeğer gecikmesi (≈ T_s/2 ya da ≈ 1,5·T_s). T_d = 0’da ωτ = √3 ve K_kr = 8’e döner.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: Routh ile kararlılık aralığı', q: 'L(s) = K/(s(s + 2)(s + 4)) birim geri beslemeli çevrimde K’nin hangi aralığı kararlıdır? Sınırda hangi frekansta salınır?', steps: ['Karakteristik denklem: s(s + 2)(s + 4) + K = s³ + 6s² + 8s + K = 0.', 'Routh: s³ satırı [1, 8], s² satırı [6, K].', 's¹ satırı: (6 · 8 − 1 · K)/6 = (48 − K)/6; s⁰ satırı: K.', 'İkisi de pozitif olmalı: 0 < K < 48.', 'K = 48’de yardımcı denklem 6s² + 48 = 0 → s = ±j√8.'], result: `0 < K < ${F1KKR}; sınırda ω = √8 ≈ ${fmt(F1W)} rad/s’de sabit genlikli salınım.`, verify: [F1KKR, 48, 0] } },
      { example: { title: 'Örnek 2: Dersin sürecinde K = 2 için paylar', q: `Uygulamadaki süreç (τ = ${fmt(TAU5 * 1000, 0)} ms, üç özdeş gecikme) K = ${F2K} ile kapatılırsa kazanç payı ve faz payı ne olur?`, steps: [`GM = K_kr/K = 8/${F2K} = ${8 / F2K} → 20·log ${8 / F2K} ≈ ${fmt(20 * Math.log10(8 / F2K), 1)} dB.`, `|L| = 1 koşulu: ${F2K}/(1 + x²)^(3/2) = 1 → 1 + x² = ${F2K}^(2/3) → x = ω_c·τ ≈ ${fmt(F2WC, 3)}.`, `ω_c ≈ ${fmt(F2WC / TAU5, 1)} rad/s (≈ ${fmt(F2WC / TAU5 / (2 * Math.PI), 1)} Hz).`, `∠L = −3·arctan(${fmt(F2WC, 3)}) ≈ −${fmt(3 * deg(Math.atan(F2WC)), 1)}°.`, `PM = 180° − ${fmt(3 * deg(Math.atan(F2WC)), 1)}°.`], result: `GM ≈ ${fmt(20 * Math.log10(8 / F2K), 1)} dB, PM ≈ ${fmt(F2PM, 1)}°: K = 4’e göre (PM ≈ ${fmt(PM5, 0)}°) çok daha rahat bir ayar; bedeli daha büyük kalıcı hata (1/3).`, verify: [F2PM, 67.6, 0.002] } },
      { example: { title: 'Örnek 3: Aynı çevrim Arduino ile kurulsaydı', q: `Dersin süreci (τ = 10 ms) bir mikrodenetleyiciyle T_s = ${fmt(F3TS * 1000, 0)} ms örnekleme aralığında P kontrol ediliyor. (a) Hesaplanan çıkış aynı anda yazılırsa (T_d ≈ T_s/2), (b) bir sonraki döngüde yazılırsa (T_d ≈ 1,5·T_s) kritik kazanç yaklaşık kaçtır?`, steps: [`(a) T_d = ${fmt(F3TS * 500, 0)} ms: 3·arctan(ωτ) + ω·T_d = π denklemi sayısal çözülür → ω ≈ ${fmt(F3A.f * 2 * Math.PI, 0)} rad/s (${fmt(F3A.f, 1)} Hz).`, `K_kr = (1 + (ωτ)²)^(3/2) ≈ ${fmt(F3A.k, 2)}.`, `(b) T_d = ${fmt(F3TS * 1500, 0)} ms: ω ≈ ${fmt(F3B.f * 2 * Math.PI, 0)} rad/s (${fmt(F3B.f, 1)} Hz), K_kr ≈ ${fmt(F3B.k, 2)}.`, 'Karşılaştırma için ayrık döngünün tam (örnek örnek) benzetimi yapıldı: büyüyen ve sönen salınım arasındaki sınır aranarak kritik kazanç bulundu.'], result: `Kritik kazanç 8’den ≈ ${fmt(F3A.k, 1)}’ye, bir örnek gecikmeyle ≈ ${fmt(F3B.k, 1)}’e düşer (tam ayrık benzetim: ${fmt(F3A_SIM, 2)} ve ${fmt(F3B_SIM, 2)}). Bu dersteki K = 4 ayarı böyle bir dijital uygulamada sınıra çok yaklaşır: kazanç payı yaklaşık ${fmt(F3B.k / 4, 1)}’e iner.`, verify: [F3A.k, F3A_SIM, 0.02] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Katsayıların hepsi pozitif diye kararlı demek: bu, ikinci dereceye kadar yeterlidir, üçüncü dereceden itibaren yalnızca gereklidir. Bu dersteki denklemin bütün katsayıları her K > 0 için pozitiftir, yine de K > 8’de kararsızdır.' },
      { box: 'mistake', text: 'GM ile PM’yi karıştırmak: GM faz −180° iken okunan genlikten, PM ise genlik 1 iken okunan fazdan hesaplanır. İkisi farklı frekanslarda okunur.' },
      { box: 'mistake', text: 'Doğrusal kuram K > 8’de genliğin sınırsız büyüdüğünü söyler. Gerçekte (ve simülasyonda) op-amp çıkışı kendi çıkış sınırında doyar (bu derste LM358 yaklaşık −9 V ile +7,5 V arası); genlik sabitlenir, dalga kırpılır ve frekans ω_kr’den biraz sapar.' },
      { box: 'life', text: 'Simülatör, devreyi 0,5 ms’lik adımlarla sayısal olarak çözer. Bu adım τ = 10 ms’ye göre küçük olduğundan sınır neredeyse kuramsal değerdedir: dışarıdan küçük bir darbeyle başlatılan salınım K = 7,8’de yavaşça söner, K = 8,2’de doyuma kadar büyür. Simülatördeki op-amp modelinde bant genişliği (GBW) olmadığı için op-amp ek faz gecikmesi getirmez; gerçek bir LM358’in ~1 MHz GBW’si 28 Hz’te ihmal edilebilir, ama daha hızlı süreçlerde ek bir kutup olarak payı azaltır.' },
      { recap: ['Kararlılık: kapalı çevrim kutuplarının hepsi sol yarı düzlemde.', 'Routh tablosunun birinci sütunundaki işaret değişimi = sağ yarı düzlem kök sayısı; sıfırlanan satır sanal eksen köklerini verir.', '1/(τs + 1)³ + K: K_kr = 8, ω_kr = √3/τ; faz −180°’de süreç kazancı 1/8.', 'GM = K_kr/K, PM = 180° + ∠L(jω_c); hedef GM ≥ 6 dB, PM ≥ 45°.', 'Ölü zaman ve ayrık zamanlı döngüler faz ekler: kritik kazanç sürekli zaman hesabından düşüktür.'] },
      { check: [{ q: 's³ + 4s² + 5s + K = 0 hangi K aralığında kararlıdır?', a: 'a₂a₁ > a₃a₀ → 4 · 5 > K → 0 < K < 20.' }, { q: 'Faz geçiş frekansında |L| = 0,5 ise kazanç payı kaç dB?', a: 'GM = 1/0,5 = 2 → ≈ 6 dB.' }, { q: 'Dört özdeş gecikmeli süreçte faz −180° hangi ωτ’da olur?', a: 'Her kademe −45°: ωτ = tan 45° = 1; süreç kazancı (1/√2)⁴ = 1/4, K_kr = 4.' }, { q: 'Bir çevrime saf gecikme eklenirse kazanç payı neden düşer?', a: 'Gecikme genliği değiştirmez ama faz ekler; −180° daha düşük frekansa kayar, orada süreç kazancı daha büyüktür ve sınır kazancı küçülür.' }] },
    ],
    setup() {
      const L = lab();
      const P = dual(L, -17, 0);
      const g = L.add('funcgen', { waveform: 'sine', freq: 10, amplitude: 1 }, -12, -7, 1);
      const rr = L.add('resistor', { resistance: 40000 }, -8, -9);
      const ri = L.add('resistor', { resistance: 10000 }, -8, 4);
      const sw = L.add('switch', { closed: false }, -12, 7);
      const u1 = opamp(L, -2, 0, P);
      const rf = L.add('resistor', { resistance: 40000 }, -3, -6);
      const r1 = L.add('resistor', { resistance: 10000 }, 3, -6);
      const c1 = L.add('capacitor', { capacitance: 1, kind: 'film' }, 5, -3, 1);
      const r2 = L.add('resistor', { resistance: 10000 }, 3, 6);
      const c2 = L.add('capacitor', { capacitance: 1, kind: 'film' }, 6, 9, 1);
      const u2 = opamp(L, 10, 2, P);
      const r3 = L.add('resistor', { resistance: 10000 }, 14, -4);
      const c3 = L.add('capacitor', { capacitance: 1, kind: 'film' }, 16, -1, 1);
      const sc = L.add('scope', { timeDiv: 0.02, vDiv1: 1, vDiv2: 0.5 }, 2, 14);
      rr.label = 'R_r';
      ri.label = 'R_i';
      rf.label = 'R_f';
      sw.label = 'Çevrim';
      r1.label = 'R1';
      c1.label = 'C1';
      r2.label = 'R2';
      c2.label = 'C2';
      r3.label = 'R3';
      c3.label = 'C3';
      u1.label = 'U1 (−K, tampon 1)';
      u2.label = 'U2 (tampon 2, 3)';
      // evirici toplayıcı: u = −(R_f/R_r)·r − (R_f/R_i)·y
      L.wire(L.T(g, 'GND'), P.gnd, 'black');
      L.wire(L.T(g, 'Çıkış'), L.T(rr, 0), 'yellow');
      L.wire(L.T(rr, 1), L.T(u1, 'IN1−'), 'yellow');
      L.wire(L.T(ri, 1), L.T(u1, 'IN1−'), 'blue');
      L.wire(L.T(u1, 'IN1+'), P.gnd, 'black');
      L.wire(L.T(u1, 'IN1−'), L.T(rf, 0), 'green');
      L.wire(L.T(rf, 1), L.T(u1, 'OUT1'), 'green');
      // üç tamponlu RC kademesi
      L.wire(L.T(u1, 'OUT1'), L.T(r1, 0), 'orange');
      L.wire(L.T(r1, 1), L.T(c1, 0), 'orange');
      L.wire(L.T(c1, 1), P.gnd, 'black');
      const b1 = follower(L, u1, 2, L.T(r1, 1));
      L.wire(b1, L.T(r2, 0), 'orange');
      L.wire(L.T(r2, 1), L.T(c2, 0), 'orange');
      L.wire(L.T(c2, 1), P.gnd, 'black');
      const b2 = follower(L, u2, 1, L.T(r2, 1));
      L.wire(b2, L.T(r3, 0), 'orange');
      L.wire(L.T(r3, 1), L.T(c3, 0), 'orange');
      L.wire(L.T(c3, 1), P.gnd, 'black');
      const y = follower(L, u2, 2, L.T(r3, 1));
      L.wire(y, L.T(sw, 0), 'blue');
      L.wire(L.T(sw, 1), L.T(ri, 0), 'blue');
      L.wire(L.T(sc, 'CH1'), L.T(u1, 'OUT1'), 'yellow');
      L.wire(L.T(sc, 'CH2'), y, 'blue');
      L.wire(L.T(sc, 'GND'), P.gnd, 'black');
      L.note('u (CH1) → R1C1 → tampon → R2C2 → tampon → R3C3 → tampon → y (CH2) → [Çevrim] → R_i → −K', 0, -13);
      return L.c;
    },
    setupText: 'Üç tamponlu RC kademesi (10 kΩ, 1 µF; τ = 10 ms) ve evirici toplayıcı: K = R_f/R_i = 4. **Çevrim** anahtarı açık: şu an **açık çevrim** ölçülüyor; jeneratör (sinüs, 1 V, 10 Hz) R_r üzerinden u’yu sürüyor. CH1 süreç girişi u, CH2 süreç çıkışı y.',
    steps: [
      { kind: 'calc', text: 'Sürecin fazının −180° olduğu frekans f = √3/(2πτ) kaç **Hz**?', unit: 'Hz', answer: F180, tol: 0.02, why: `Her kademe −60°: ωτ = tan 60° = √3 → ω = 173,2 rad/s → f ≈ ${fmt(F180, 1)} Hz.` },
      { text: 'Jeneratör frekansını bu **faz geçiş frekansına** ayarla (± 0,5 Hz).', hint: `f ≈ ${fmt(F180, 1)} Hz. CH2, CH1’e göre tam ters fazda görünmeli.`, check: (x) => Math.abs(first(x, 'funcgen').props.freq - F180) <= 0.5 && !first(x, 'switch').props.closed, why: 'Bu frekansta süreç işareti tam ters çevirir: eviricinin −1’i ile birlikte çevrim fazı 360° olur.' },
      { kind: 'measure', text: 'Bu frekansta süreç kazancı |y| / |u| kaç? (CH2 genliği / CH1 genliği)', unit: '', answer: (x) => { const sc = first(x, 'scope'); const f = first(x, 'funcgen').props.freq; const a = scopeFit(x, sc, 1, f); const b = scopeFit(x, sc, 2, f); return a && b && a.amp > 1e-6 ? b.amp / a.amp : 0; }, tol: 0.05, abs: 0.005, why: '(1/√(1 + 3))³ = 1/8 = 0,125: her kademe genliği yarıya indirir.' },
      { kind: 'calc', text: 'Routh–Hurwitz’e göre kararlılık sınırındaki kazanç K_kr kaç?', unit: '', answer: 8, tol: 0.01, why: 's¹ satırı τ(8 − K)/3 = 0 → K = 8. Frekans bölgesinde de aynı: K · (1/8) = 1.' },
      { kind: 'calc', text: 'K = 4 için kazanç payı kaç **dB**?', unit: 'dB', answer: 20 * Math.log10(2), tol: 0.03, why: 'GM = K_kr/K = 2 → 20·log 2 ≈ 6,02 dB: kazanç iki katına çıkarsa çevrim sınıra gelir.' },
      { text: '**Çevrim** anahtarını kapat, jeneratör genliğini **0,1 V**’a indir (küçük bir bozucu kalsın) ve **R_f**’yi büyüterek **K ≥ 10** yap: çıkışta sürekli salınım oluşsun.', hint: 'K = R_f/R_i = 10 → R_f = 100 kΩ. Genlik büyüyüp op-amp doyuma girene kadar 1–2 s bekle.', check: (x) => { const k = byLabel(x, 'R_f').props.resistance / byLabel(x, 'R_i').props.resistance; const sc = first(x, 'scope'); return first(x, 'switch').props.closed && first(x, 'funcgen').props.amplitude <= 0.2 && k > 8 && (scopePP(x, sc, 2) ?? 0) >= 1.5; }, why: 'K > K_kr: bir kutup çifti sağ yarı düzleme geçti. Küçücük bozucu üstel olarak büyür, genliği yalnızca doyum sınırlar.' },
      { kind: 'measure', text: 'Salınımın frekansı kaç **Hz**? (CH2)', unit: 'Hz', answer: (x) => scopeFreq(x, first(x, 'scope'), 2), tol: 0.08, abs: 1.5, why: `Yaklaşık ω_kr/2π ≈ ${fmt(F180, 1)} Hz: çevrim, fazın −180° olduğu frekansta salınır. Doyum yüzünden biraz sapabilir.` },
    ],
    quiz: [
      { q: 's³ + 6s² + 11s + (6 + K) = 0 hangi K aralığında kararlıdır?', options: ['K < 6', '−6 < K < 60', 'K < 66', 'Her K > 0'], answer: 1, explain: 's¹ satırı (66 − 6 − K)/6 > 0 → K < 60; s⁰: 6 + K > 0.' },
      { q: 'Faz geçiş frekansında |L(jω)| = 0,25 ise kazanç payı?', options: ['0,25 (−12 dB)', '4 (≈ 12 dB)', '2 (6 dB)', '0'], answer: 1, explain: 'GM = 1/|L| = 4 → 20·log 4 ≈ 12 dB.' },
      { q: 'Kazanç geçiş frekansında ∠L = −135° ise faz payı?', options: ['135°', '45°', '−45°', '225°'], answer: 1, explain: 'PM = 180° − 135° = 45°.' },
      { q: 'İki kutuplu G(s) = 1/(τs + 1)² süreç, P kontrolle neden hiçbir K’de kararsız olmaz?', options: ['Kazancı küçüktür', 'Fazı −180°’ye yalnızca ω → ∞’da yaklaşır, hiç ulaşmaz', 'Geri besleme pozitiftir', 'Kutupları sağ yarı düzlemdedir'], answer: 1, explain: 'İki gecikme en çok −180° verir; sonlu frekansta faz payı her zaman pozitiftir.' },
    ],
    summary: ['Kararlılık: karakteristik denklemin tüm kökleri sol yarı düzlemde.', 'Routh tablosunun birinci sütununda işaret değişimi = sağ yarı düzlemdeki kök sayısı.', '1/(τs + 1)³ + K: K_kr = 8, ω_kr = √3/τ; faz −180°’de süreç kazancı 1/8.', 'GM = K_kr/K, PM = 180° + ∠L(jω_c); K > K_kr’de doyumla sınırlı sürekli salınım.'],
  },
];
