// Soru Bankası — Seviye 15: birinci ve ikinci derece devrelerde geçici hal (üniversite)
// Tüm sayılar aşağıdaki sabitlerden hesaplanır; metinler şablonla bu değerleri kullanır.
import { plot } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',').replace('-', '−');
const pc = (x, d = 1) => fmt(x * 100, d);
const E = Math.exp;
const Q = (kind, diff, q, solution, answer, more = {}) => ({ kind, diff, q, solution, answer, ...more });

/** Seri RLC parametreleri */
function rlc(R, L, C) {
  const w0 = 1 / Math.sqrt(L * C);
  const a = R / (2 * L);
  const z = a / w0;
  const wd = z < 1 ? w0 * Math.sqrt(1 - z * z) : 0;
  const Mp = z < 1 ? E((-Math.PI * z) / Math.sqrt(1 - z * z)) : 0;
  return { w0, a, z, wd, Mp };
}
/** Aşmadan sönüm oranı */
const zetaOfMp = (M) => -Math.log(M) / Math.sqrt(Math.PI ** 2 + Math.log(M) ** 2);

// ---------------------------------------------------------------- 15.1 RC
const rc2 = { V: 12, R: 10e3, C: 22e-6 };
rc2.tau = rc2.R * rc2.C;
rc2.i0 = rc2.V / rc2.R;
const rc3 = { V: 5, R: 4750, C: 4.7e-6, t: 10e-3 };
rc3.tau = rc3.R * rc3.C;
rc3.v = rc3.V * (1 - E(-rc3.t / rc3.tau));
const rc4 = { V0: 9, R: 1e3, C: 10e-6, Vt: 1 };
rc4.tau = rc4.R * rc4.C;
rc4.t = rc4.tau * Math.log(rc4.V0 / rc4.Vt);
const rc5 = { V: 12, R1: 10e3, R2: 10e3, C: 10e-6, v0: 2, t: 50e-3 };
rc5.Rth = (rc5.R1 * rc5.R2) / (rc5.R1 + rc5.R2);
rc5.vinf = (rc5.V * rc5.R2) / (rc5.R1 + rc5.R2);
rc5.tau = rc5.Rth * rc5.C;
rc5.v = rc5.vinf + (rc5.v0 - rc5.vinf) * E(-rc5.t / rc5.tau);
const rc6 = { v0: 2, vinf: 10, tau: 1e-3, vt: 8 };
rc6.t = rc6.tau * Math.log((rc6.v0 - rc6.vinf) / (rc6.vt - rc6.vinf));
const rc10 = { V: 12, C: 100e-6 };
rc10.W = 0.5 * rc10.C * rc10.V ** 2;
rc10.Wsrc = rc10.C * rc10.V * rc10.V; // Q·V
const rc11 = { Vcc: 3.3, th: 0.7, tmin: 20e-3, R: 22e3, C: 1e-6 };
rc11.k = Math.log(1 / (1 - rc11.th));
rc11.tauMin = rc11.tmin / rc11.k;
rc11.t = rc11.R * rc11.C * rc11.k;
const rc12 = { R: 4750, t63: 22.3e-3 };
rc12.C = rc12.t63 / rc12.R;

const rcPlot = plot({
  series: [
    { fn: (t) => 1 - E(-t), label: 'v_C / V' },
    { fn: (t) => E(-t), label: 'i / I₀' },
  ],
  x0: 0, x1: 5, y0: 0, y1: 1.05,
  xlabel: 't / τ', ylabel: 'oran',
  marks: [{ x: 1, y: 1 - E(-1), label: '%63,2' }],
  vlines: [{ x: 1, label: 'τ' }, { x: 5, label: '5τ' }],
});

// ---------------------------------------------------------------- 15.2 RL
const rl2 = { L: 50e-3, R: 100, V: 10 };
rl2.tau = rl2.L / rl2.R;
rl2.I = rl2.V / rl2.R;
const rl3 = { V: 12, L: 0.1, R: 47, t: 1e-3 };
rl3.tau = rl3.L / rl3.R;
rl3.I = rl3.V / rl3.R;
rl3.i = rl3.I * (1 - E(-rl3.t / rl3.tau));
const rl4 = { V: 10, L: 10, R: 470, Rt: 521, t: 2e-3 };
rl4.didt = rl4.V / rl4.L;
rl4.tau = rl4.L / rl4.Rt;
rl4.i = (rl4.V / rl4.Rt) * (1 - E(-rl4.t / rl4.tau));
rl4.vR = rl4.R * rl4.i;
const rly = { V: 12, L: 0.1, R: 400, dt: 1e-6 };
rly.I0 = rly.V / rly.R;
rly.vpk = (rly.L * rly.I0) / rly.dt;
rly.tau = rly.L / rly.R;
rly.W = 0.5 * rly.L * rly.I0 ** 2;
const t0Of = (Vk) => rly.tau * Math.log(1 + (rly.R * rly.I0) / Vk);
const iOff = (Vk, t) => (rly.I0 + Vk / rly.R) * E(-t / rly.tau) - Vk / rly.R;
rly.tD = t0Of(0.7);
const rl9 = { L: 10, Rt: 521 };
rl9.tau = rl9.L / rl9.Rt;
rl9.t90 = rl9.tau * Math.log(10);
const rl10 = { V: 24, R1: 12, R2: 100, L: 0.6 };
rl10.I0 = rl10.V / rl10.R1;
rl10.tau = rl10.L / (rl10.R1 + rl10.R2);
rl10.vR2 = rl10.I0 * rl10.R2;
const rl11 = { Vceo: 40, margin: 0.8, Vz: 18 };
rl11.VzMax = rl11.Vceo * rl11.margin - rly.V - 0.7;
rl11.Vk = rl11.Vz + 0.7;
rl11.t0 = t0Of(rl11.Vk);
rl11.Vsw = rly.V + rl11.Vk;

// ---------------------------------------------------------------- 15.3 RLC
const P0 = rlc(151, 10, 22e-6);
const r2 = rlc(1, 1, 1e-6); // yalnız ω₀ için (R önemsiz)
const r6 = rlc(20, 0.1, 10e-6);
const r10 = { M: 0.4, T: 0.1, C: 22e-6 };
r10.z = zetaOfMp(r10.M);
r10.wd = (2 * Math.PI) / r10.T;
r10.w0 = r10.wd / Math.sqrt(1 - r10.z ** 2);
r10.L = 1 / (r10.w0 ** 2 * r10.C);
const r11 = { fd: 10, z: 0.1, C: 22e-6 };
r11.w0 = (2 * Math.PI * r11.fd) / Math.sqrt(1 - r11.z ** 2);
r11.L = 1 / (r11.w0 ** 2 * r11.C);
r11.R = 2 * r11.z * Math.sqrt(r11.L / r11.C);
const Td0 = (2 * Math.PI) / P0.wd;
const dec0 = P0.a * Td0;

const dampPlot = plot({
  series: [0.15, 1, 2.5].map((z) => ({
    fn: (t) => {
      if (z < 1) { const wd = Math.sqrt(1 - z * z); return 1 - E(-z * t) * (Math.cos(wd * t) + (z / wd) * Math.sin(wd * t)); }
      if (z === 1) return 1 - E(-t) * (1 + t);
      const r = Math.sqrt(z * z - 1); const s1 = -z + r; const s2 = -z - r;
      return 1 + (s2 * E(s1 * t) - s1 * E(s2 * t)) / (s1 - s2);
    },
    label: `ζ = ${String(z).replace('.', ',')}`,
  })),
  x0: 0, x1: 16, y0: 0, y1: 1.7,
  xlabel: 'ω₀·t', ylabel: 'v_C / V',
  hlines: [{ y: 1, label: 'son değer' }],
});

// ---------------------------------------------------------------- 15.4 Sönüm
const Rc2 = 2 * Math.sqrt(0.1 / 10e-6);
const RcL = 2 * Math.sqrt(10 / 22e-6); // toplam
const RcPart = RcL - 51;
const Mp02 = E((-Math.PI * 0.2) / Math.sqrt(1 - 0.04));
const od = rlc(4751, 10, 22e-6);
od.s1 = -od.a + Math.sqrt(od.a ** 2 - od.w0 ** 2);
od.s2 = -od.a - Math.sqrt(od.a ** 2 - od.w0 ** 2);
const cr = { a: 1 / Math.sqrt(10 * 22e-6) };
cr.t1 = 1 / cr.a;
cr.f1 = 1 - 2 * E(-1);
cr.f4 = 1 - 5 * E(-4);
cr.t4 = 4 / cr.a;
const ts0 = 4 / P0.a;
const s10 = { Mp: 0.05 };
s10.z = zetaOfMp(s10.Mp);
s10.Rt = s10.z * RcL;
s10.Rpart = s10.Rt - 51;
s10.Rsel = 910;
s10.zSel = (s10.Rsel + 51) / RcL;
s10.MpSel = E((-Math.PI * s10.zSel) / Math.sqrt(1 - s10.zSel ** 2));
const s12 = { dz: 0.05 + 0.5 * 0.1 + 0.5 * 0.1 };
s12.zLo = 1 - s12.dz;
s12.MpLo = E((-Math.PI * s12.zLo) / Math.sqrt(1 - s12.zLo ** 2));

// ---------------------------------------------------------------- 15.5 Laplace
const lp = rlc(3301, 1, 10e-6);
lp.s1 = -lp.a + Math.sqrt(lp.a ** 2 - lp.w0 ** 2);
lp.s2 = -lp.a - Math.sqrt(lp.a ** 2 - lp.w0 ** 2);
const lp5 = { V: 10, t: 50e-3 };
lp5.v = lp5.V * (1 + (lp.s2 * E(lp.s1 * lp5.t) - lp.s1 * E(lp.s2 * lp5.t)) / (lp.s1 - lp.s2));
lp5.vDom = lp5.V * (1 - (lp.s2 / (lp.s2 - lp.s1)) * E(lp.s1 * lp5.t));
const pf6 = { K0: 10 / (1 * 5), K1: 10 / (-1 * 4), K2: 10 / (-5 * -4) };
const lp7 = { V0: 3, R: 1e3, C: 1e-6 };
lp7.i0 = lp7.V0 / lp7.R;
lp7.tau = lp7.R * lp7.C;
const lp11 = { L: 1, C: 10e-6, Rw: 1 };
lp11.Rc = 2 * Math.sqrt(lp11.L / lp11.C);
lp11.Rpart = lp11.Rc - lp11.Rw;
lp11.Rsel = 620;
lp11.z = (lp11.Rsel + lp11.Rw) / lp11.Rc;
lp11.a = (lp11.Rsel + lp11.Rw) / (2 * lp11.L);
lp11.w0 = 1 / Math.sqrt(lp11.L * lp11.C);
lp11.wd = Math.sqrt(lp11.w0 ** 2 - lp11.a ** 2);
const lp12 = { a: 2, wd: 10 };
lp12.w0 = Math.hypot(lp12.a, lp12.wd);
lp12.z = lp12.a / lp12.w0;
lp12.Mp = E((-Math.PI * lp12.a) / lp12.wd);

export default {
  level: 15,
  lessons: [
    // ================================================================ 15.1
    {
      id: 'l15-rc',
      intro: [
        { h: 'Birinci derece devre ve geçici hal' },
        { p: 'Kondansatör enerji depolar ve bu enerji bir anda değişemez; bu yüzden bir anahtar konum değiştirdiğinde gerilimler yeni değerlerine **üstel** bir geçişle ulaşır. Bu geçiş bölgesine **geçici hal**, sonrasına **kalıcı (son) durum** denir. Tek bir enerji deposu (bir C ya da bir L) içeren devreler **birinci derece** diferansiyel denklemle anlatılır.' },
        { formula: 'RC · dv_C/dt + v_C = V      →      v_C(t) = V + (v_C(0) − V) · e^(−t/τ),   τ = R·C', where: 'KGY (V = R·i + v_C) ile i = C·dv_C/dt birleştirilir. τ: zaman sabiti [s]; R [Ω], C [F].' },
        { p: 'Bu sonuç her birinci derece devreye genellenir. Yalnız üç şey bulunur: **başlangıç değeri** x(0⁺), **son değer** x(∞) ve **zaman sabiti** τ = R_th·C. R_th, kaynaklar sıfırlanıp (gerilim kaynağı kısa devre, akım kaynağı açık devre) kondansatörün uçlarından bakılan Thevenin direncidir.' },
        { formula: 'x(t) = x(∞) + [x(0⁺) − x(∞)] · e^(−t/τ)        i(t) = C·dv_C/dt = [(V − v_C(0)) / R] · e^(−t/τ)' },
        { fig: rcPlot, caption: 'Normalize şarj gerilimi ve akım. t = τ’da fark %63,2 kapanır; 5τ’da geçici hal pratikte biter.' },
        { table: { head: ['Geçen süre', 'Kapanan fark', 'Kalan fark'], rows: [1, 2, 3, 4, 5].map((n) => [`${n}τ`, `%${pc(1 - E(-n))}`, `%${pc(E(-n))}`]) } },
        { list: ['**Süreklilik:** v_C(0⁺) = v_C(0⁻). Gerilimin sıçraması sonsuz akım ister; akım ise sıçrayabilir.', '**t = 0⁺:** boş kondansatör kısa devre gibidir, i(0⁺) = V/R.', '**t → ∞ (DC):** kondansatör açık devredir, akım sıfıra iner.', '**τ ölçümü:** son değerin %63’üne varış süresi ya da t = 0’daki teğetin son değer çizgisini kestiği an.'] },
        { box: 'mistake', text: 'Kaynağın (ör. sinyal jeneratörünün 50 Ω) iç direncini ya da kondansatöre paralel bağlı direnci unutup τ’yu yalnız seri R ile hesaplamak. Doğrusu τ = R_th·C; paralel direnç varsa son değer de bölücü oranında düşer.' },
        { box: 'note', text: 'Şarj sırasında dirençte harcanan enerji, R’nin değerinden bağımsız olarak ½·C·V²’dir: kaynak C·V² verir, yarısı kondansatörde depolanır, yarısı ısıya gider.' },
      ],
      questions: [
        Q('kavram', 1, 'Kondansatör gerilimi neden anlık olarak değişemez? Anahtar kapandığı anda (t = 0⁺) ve çok uzun süre sonra (t → ∞) boş bir kondansatör devrede nasıl davranır?', [
          'q = C·v_C olduğundan gerilimin sıfır sürede değişmesi, sonlu bir yükün sıfır sürede taşınması, yani i = dq/dt → ∞ demektir. Seri direnç sonsuz akıma izin vermez; bu yüzden v_C(0⁺) = v_C(0⁻).',
          't = 0⁺’da boş kondansatörün gerilimi hâlâ 0 V’tur; uçlarında gerilim olmayan eleman **kısa devre** gibi görünür ve akım yalnız R ile sınırlanır: i(0⁺) = V/R.',
          't → ∞’da gerilim artık değişmez: i = C·dv_C/dt = 0. Akım geçirmeyen eleman **açık devre** gibidir.',
          'Değerlendirmede beklenen ana noktalar: yük–gerilim ilişkisi, sonsuz akım gerekçesi, iki uç durumun doğru eşdeğeri (kısa / açık devre).',
        ], 'v_C süreklidir (sıçraması sonsuz akım ister). t = 0⁺’da boş C kısa devre, DC son durumda açık devre gibi davranır.'),
        Q('hesap', 1, `${rc2.V} V’luk ideal kaynak, R = ${fmt(rc2.R / 1e3, 0)} kΩ ve başlangıçta boş C = ${fmt(rc2.C * 1e6, 0)} µF seri bağlanıp t = 0’da anahtar kapatılıyor. Zaman sabitini, ilk akımı ve geçici halin pratikte bittiği süreyi bul.`, [
          `τ = R·C = ${fmt(rc2.R, 0)} Ω × ${fmt(rc2.C * 1e6, 0)}·10⁻⁶ F = ${fmt(rc2.tau, 2)} s.`,
          `t = 0⁺’da v_C = 0, bütün gerilim R’de: i(0⁺) = V/R = ${rc2.V} / ${fmt(rc2.R, 0)} = ${fmt(rc2.i0 * 1e3, 1)} mA.`,
          `Geçici hal 5τ’da %99,3 tamamlanır: 5 × ${fmt(rc2.tau, 2)} = ${fmt(5 * rc2.tau, 1)} s.`,
        ], `τ = ${fmt(rc2.tau, 2)} s, i(0⁺) = ${fmt(rc2.i0 * 1e3, 1)} mA, ≈ ${fmt(5 * rc2.tau, 1)} s’de oturur.`, {
          given: [`V = ${rc2.V} V`, `R = ${fmt(rc2.R / 1e3, 0)} kΩ`, `C = ${fmt(rc2.C * 1e6, 0)} µF`, 'v_C(0) = 0'],
          hint: 'τ = R·C; t = 0⁺’da boş kondansatör kısa devre gibidir.',
          verify: [[rc2.tau, 0.22, 0.01], [rc2.i0, 1.2e-3, 0.01]],
        }),
        Q('hesap', 1, `0–5 V kare dalga, 50 Ω çıkış dirençli jeneratörden R = 4,7 kΩ ve C = 4,7 µF’lık seri devreye uygulanıyor. Kondansatör başta boşsa yükselen kenardan ${fmt(rc3.t * 1e3, 0)} ms sonra v_C kaç volttur?`, [
          `Toplam seri direnç: 4700 + 50 = ${fmt(rc3.R, 0)} Ω → τ = ${fmt(rc3.R, 0)} × 4,7·10⁻⁶ = ${fmt(rc3.tau * 1e3, 2)} ms.`,
          'Boş başlangıç, son değer 5 V: v_C(t) = 5·(1 − e^(−t/τ)).',
          `t/τ = ${fmt(rc3.t * 1e3, 0)} / ${fmt(rc3.tau * 1e3, 2)} = ${fmt(rc3.t / rc3.tau, 3)} → e^(−${fmt(rc3.t / rc3.tau, 3)}) = ${fmt(E(-rc3.t / rc3.tau), 3)}.`,
          `v_C = 5 × (1 − ${fmt(E(-rc3.t / rc3.tau), 3)}) = ${fmt(rc3.v, 2)} V.`,
        ], `v_C ≈ ${fmt(rc3.v, 2)} V`, {
          given: ['V = 5 V (adım)', 'R = 4,7 kΩ + 50 Ω', 'C = 4,7 µF'],
          hint: 'Jeneratörün iç direnci de seri dirence eklenir.',
          verify: [[rc3.v, 1.806, 0.01]],
        }),
        Q('hesap', 2, `${rc4.V0} V’a dolu C = ${fmt(rc4.C * 1e6, 0)} µF, t = 0’da R = ${fmt(rc4.R / 1e3, 0)} kΩ üzerinden boşalmaya bırakılıyor. Gerilim ne zaman ${rc4.Vt} V’a iner?`, [
          `Boşalma: v_C(t) = ${rc4.V0}·e^(−t/τ), τ = R·C = ${fmt(rc4.tau * 1e3, 0)} ms.`,
          `${rc4.Vt} = ${rc4.V0}·e^(−t/τ) → t = τ·ln(${rc4.V0}/${rc4.Vt}) = ${fmt(rc4.tau * 1e3, 0)} ms × ${fmt(Math.log(rc4.V0 / rc4.Vt), 3)}.`,
          `t = ${fmt(rc4.t * 1e3, 1)} ms (≈ ${fmt(rc4.t / rc4.tau, 2)}τ).`,
        ], `t ≈ ${fmt(rc4.t * 1e3, 1)} ms`, {
          given: [`v_C(0) = ${rc4.V0} V`, `R = ${fmt(rc4.R / 1e3, 0)} kΩ`, `C = ${fmt(rc4.C * 1e6, 0)} µF`],
          hint: 'Üstel ifadeyi eşitleyip doğal logaritma al.',
          verify: [[rc4.V0 * E(-rc4.t / rc4.tau), rc4.Vt, 0.001]],
        }),
        Q('devre', 2, `12 V kaynak, R1 = 10 kΩ üzerinden bir düğümü besliyor; bu düğümden toprağa R2 = 10 kΩ ve C = 10 µF paralel bağlı. Kondansatörde başlangıçta ${rc5.v0} V var. Anahtar kapandıktan ${fmt(rc5.t * 1e3, 0)} ms sonra v_C kaç volttur?`, [
          `Kondansatörün uçlarından Thevenin eşdeğeri: V_th = 12·R2/(R1 + R2) = ${fmt(rc5.vinf, 0)} V, R_th = R1 ‖ R2 = ${fmt(rc5.Rth / 1e3, 0)} kΩ.`,
          `τ = R_th·C = ${fmt(rc5.Rth, 0)} × 10·10⁻⁶ = ${fmt(rc5.tau * 1e3, 0)} ms. Son değer v_C(∞) = V_th = ${fmt(rc5.vinf, 0)} V (12 V değil!).`,
          `v_C(t) = ${fmt(rc5.vinf, 0)} + (${rc5.v0} − ${fmt(rc5.vinf, 0)})·e^(−t/τ); t = ${fmt(rc5.t * 1e3, 0)} ms = 1τ → e^(−1) = ${fmt(E(-1), 3)}.`,
          `v_C = ${fmt(rc5.vinf, 0)} − ${fmt(rc5.vinf - rc5.v0, 0)} × ${fmt(E(-1), 3)} = ${fmt(rc5.v, 2)} V.`,
        ], `v_C(${fmt(rc5.t * 1e3, 0)} ms) ≈ ${fmt(rc5.v, 2)} V`, {
          given: ['V = 12 V', 'R1 = R2 = 10 kΩ', 'C = 10 µF', `v_C(0) = ${rc5.v0} V`],
          hint: 'Önce kondansatörün gördüğü Thevenin eşdeğerini bul.',
          verify: [[rc5.v, 4.528, 0.01]],
        }),
        Q('hesap', 2, `Bir birinci derece devrede v_C(0) = ${rc6.v0} V, son değer ${rc6.vinf} V ve τ = ${fmt(rc6.tau * 1e3, 0)} ms. Gerilim kaç ms sonra ${rc6.vt} V’a ulaşır?`, [
          `Genel çözüm: v(t) = ${rc6.vinf} + (${rc6.v0} − ${rc6.vinf})·e^(−t/τ) = ${rc6.vinf} − ${rc6.vinf - rc6.v0}·e^(−t/τ).`,
          `${rc6.vt} = ${rc6.vinf} − ${rc6.vinf - rc6.v0}·e^(−t/τ) → e^(−t/τ) = ${rc6.vinf - rc6.vt}/${rc6.vinf - rc6.v0} = ${fmt((rc6.vinf - rc6.vt) / (rc6.vinf - rc6.v0), 2)}.`,
          `t = τ·ln(${rc6.vinf - rc6.v0}/${rc6.vinf - rc6.vt}) = ${fmt(rc6.tau * 1e3, 0)} ms × ${fmt(Math.log(4), 3)} = ${fmt(rc6.t * 1e3, 3)} ms.`,
        ], `t ≈ ${fmt(rc6.t * 1e3, 2)} ms`, {
          given: [`v(0) = ${rc6.v0} V`, `v(∞) = ${rc6.vinf} V`, `τ = ${fmt(rc6.tau * 1e3, 0)} ms`],
          verify: [[rc6.vinf + (rc6.v0 - rc6.vinf) * E(-rc6.t / rc6.tau), rc6.vt, 0.001], [rc6.t, 2 * Math.LN2 * 1e-3, 0.001]],
        }),
        Q('yorum', 2, 'Uygulamadaki RC devresinde (τ ≈ 22,3 ms) kare dalga frekansı 4 Hz’den 40 Hz’e çıkarıldığında osiloskopta kondansatör gerilimi neye benzer? Gözlemi zaman sabitiyle yorumla.', [
          '4 Hz’de yarım periyot 125 ms ≈ 5,6τ’dur: kondansatör her yarım periyotta neredeyse tamamen dolar ve boşalır, CH2 üstel kenarlı bir kare dalgaya benzer.',
          '40 Hz’de yarım periyot 12,5 ms’dir, τ’dan kısadır (≈ 0,56τ). Kondansatör son değere yaklaşamadan giriş yön değiştirir.',
          'Sonuç: CH2 ortalama değer (≈ 2,5 V) etrafında küçük genlikli, üçgene benzeyen bir dalga olur. Üstel eğrinin yalnız başlangıçtaki neredeyse doğrusal kısmı kullanılır.',
          'Yorum: bu, RC alçak geçiren filtrenin zaman domenindeki görünümüdür; frekans arttıkça çıkış genliği düşer. Beklenen noktalar: yarım periyot–τ karşılaştırması, ortalama değer, üçgen dalga, filtre bağlantısı.',
        ], 'Yarım periyot τ’dan kısa olduğu için C tam dolamaz; çıkış ≈ 2,5 V etrafında küçük bir üçgen dalgaya dönüşür (alçak geçiren davranış).'),
        Q('turetme', 2, 'Seri RC devresine t = 0’da V adım gerilimi uygulanıyor, v_C(0) = V₀. Kirchhoff’un gerilim yasasından başlayarak v_C(t) ve i(t) ifadelerini türet.', [
          'KGY: V = R·i + v_C. Kondansatör denklemi: i = C·dv_C/dt. Birleştir: RC·dv_C/dt + v_C = V.',
          'Değişkenleri ayır: dv_C/(V − v_C) = dt/(RC). İntegral: −ln(V − v_C) = t/(RC) + K.',
          't = 0’da v_C = V₀ → K = −ln(V − V₀). Yerine koy: V − v_C = (V − V₀)·e^(−t/RC).',
          'Sonuç: v_C(t) = V + (V₀ − V)·e^(−t/τ), τ = RC.',
          'Akım: i = C·dv_C/dt = C·(V − V₀)/(RC)·e^(−t/τ) = [(V − V₀)/R]·e^(−t/τ). t = 0⁺’da (V − V₀)/R’ye sıçrar ve üstel olarak söner.',
        ], 'v_C(t) = V + (V₀ − V)·e^(−t/RC); i(t) = [(V − V₀)/R]·e^(−t/RC).'),
        Q('turetme', 3, 'Boş bir kondansatör R direnci üzerinden V gerilimine doldurulurken dirençte harcanan toplam enerjinin R’den bağımsız olarak ½·C·V² olduğunu göster. Kaynağın verdiği enerji ve şarj verimi nedir?', [
          'Akım i(t) = (V/R)·e^(−t/τ), τ = RC.',
          'Dirençteki enerji: W_R = ∫₀^∞ i²R dt = (V²/R)·∫₀^∞ e^(−2t/τ) dt = (V²/R)·(τ/2) = (V²/R)·(RC/2) = ½·C·V². R sadeleşti.',
          'Kaynağın verdiği enerji: W_k = ∫ V·i dt = V·Q = V·(C·V) = C·V².',
          'Kondansatörde depolanan: ½·C·V². Enerji korunumu: C·V² = ½·C·V² + ½·C·V² ✓.',
          'Verim %50’dir ve R küçültülerek iyileştirilemez: R küçülürse akım büyür, süre kısalır ama çarpım aynı kalır. (Verimli şarj için anahtarlamalı/endüktif yöntemler kullanılır.)',
        ], 'W_R = ½CV² (R’den bağımsız); kaynak CV² verir; verim %50.'),
        Q('hesap', 3, `C = ${fmt(rc10.C * 1e6, 0)} µF boş kondansatör ${rc10.V} V’a bir direnç üzerinden dolduruluyor. Depolanan enerjiyi, kaynağın verdiği enerjiyi ve ısıya giden enerjiyi bul.`, [
          `Depolanan: W_C = ½·C·V² = 0,5 × ${fmt(rc10.C * 1e6, 0)}·10⁻⁶ × ${rc10.V}² = ${fmt(rc10.W * 1e3, 1)} mJ.`,
          `Taşınan yük Q = C·V = ${fmt(rc10.C * rc10.V * 1e3, 1)} mC; kaynak sabit V’da bu yükü verir: W_k = Q·V = ${fmt(rc10.Wsrc * 1e3, 1)} mJ.`,
          `Isıya giden: W_R = W_k − W_C = ${fmt((rc10.Wsrc - rc10.W) * 1e3, 1)} mJ (direncin değeri ne olursa olsun).`,
        ], `W_C = ${fmt(rc10.W * 1e3, 1)} mJ, W_kaynak = ${fmt(rc10.Wsrc * 1e3, 1)} mJ, W_R = ${fmt((rc10.Wsrc - rc10.W) * 1e3, 1)} mJ`, {
          given: [`C = ${fmt(rc10.C * 1e6, 0)} µF`, `V = ${rc10.V} V`],
          verify: [[rc10.W, 7.2e-3, 0.001], [rc10.Wsrc - rc10.W, rc10.W, 0.001]],
        }),
        Q('tasarim', 3, `Bir mikrodenetleyicinin reset girişi ${fmt(rc11.Vcc, 1)} V beslemeye bir R’den, toprağa bir C’den bağlanacak. Giriş, gerilim V_CC’nin %${fmt(rc11.th * 100, 0)}’ini geçince reset’ten çıkıyor. Besleme geldikten sonra en az ${fmt(rc11.tmin * 1e3, 0)} ms reset’te kalınsın. R ve C’yi seç, gerekçelendir ve gerçek süreyi hesapla.`, [
          `Şarj: v(t) = V_CC·(1 − e^(−t/τ)). Eşiğe varış: t = τ·ln[1/(1 − ${fmt(rc11.th, 1)})] = ${fmt(rc11.k, 3)}·τ.`,
          `Koşul t ≥ ${fmt(rc11.tmin * 1e3, 0)} ms → τ ≥ ${fmt(rc11.tmin * 1e3, 0)} / ${fmt(rc11.k, 3)} = ${fmt(rc11.tauMin * 1e3, 1)} ms.`,
          `Seçim: C = 1 µF (seramik, düşük sızıntı) ve R = ${fmt(rc11.R / 1e3, 0)} kΩ → τ = ${fmt(rc11.R * rc11.C * 1e3, 0)} ms, t = ${fmt(rc11.t * 1e3, 1)} ms (pay ≈ %${fmt((rc11.t / rc11.tmin - 1) * 100, 0)}).`,
          'Gerekçe: R çok büyük seçilirse (MΩ) pinin sızıntı akımı ve iç pull-up direnci eşiği kaydırır; bu yüzden onlarca kΩ ve µF mertebesi tercih edilir. Elektrolitik yerine seramik/film, toleransı düşük olduğu için uygun.',
          'Ek tasarım notları (beklenen noktalar): besleme kesilince C’nin hızlı boşalması için R’ye ters paralel bir diyot; eşik toleransı için pay bırakmak; besleme yükselme süresi uzunsa gerçek gecikmenin değişeceğini belirtmek.',
        ], `Örn. R = ${fmt(rc11.R / 1e3, 0)} kΩ, C = 1 µF → reset süresi ≈ ${fmt(rc11.t * 1e3, 1)} ms (≥ ${fmt(rc11.tmin * 1e3, 0)} ms).`, {
          verify: [[rc11.Vcc * (1 - E(-rc11.t / (rc11.R * rc11.C))), rc11.th * rc11.Vcc, 0.001]],
        }),
        Q('hesap', 2, `Osiloskopta, toplam seri direnci ${fmt(rc12.R, 0)} Ω olan bir RC devresine 5 V adım uygulanınca kondansatör geriliminin 3,16 V’a ${fmt(rc12.t63 * 1e3, 1)} ms’de ulaştığı ölçülüyor. Kondansatörün değeri nedir?`, [
          '3,16 V, 5 V’un %63,2’sidir (1 − e^(−1)): bu süre doğrudan τ’dur.',
          `C = τ/R = ${fmt(rc12.t63 * 1e3, 1)}·10⁻³ / ${fmt(rc12.R, 0)} = ${fmt(rc12.C * 1e6, 2)} µF.`,
          'Yorum: etiket değeri 4,7 µF ile uyumlu; fark ölçüm çözünürlüğü ve tolerans içinde.',
        ], `C ≈ ${fmt(rc12.C * 1e6, 2)} µF`, {
          given: [`R_toplam = ${fmt(rc12.R, 0)} Ω`, `t(%63) = ${fmt(rc12.t63 * 1e3, 1)} ms`],
          verify: [[rc12.C, 4.7e-6, 0.01], [5 * (1 - E(-1)), 3.16, 0.01]],
        }),
      ],
    },

    // ================================================================ 15.2
    {
      id: 'l15-rl',
      intro: [
        { h: 'RL devresi' },
        { p: 'Bobin akım geçtiğinde manyetik alanında enerji depolar; uçlarındaki gerilim akımın değişim hızıyla orantılıdır: v_L = L·di/dt (L: endüktans, birimi henry, H = V·s/A). Kondansatör gerilimdeki ani değişime, bobin **akımdaki** ani değişime karşı koyar.' },
        { formula: 'L · di/dt + R·i = V      →      i(t) = (V/R) · (1 − e^(−t/τ)),   τ = L/R', where: 'R: döngüdeki toplam seri direnç (sargı direnci ve kaynak iç direnci dahil). v_L(t) = V·e^(−t/τ).' },
        { p: 'Genel kalıp aynıdır: i(t) = i(∞) + [i(0⁺) − i(∞)]·e^(−t/τ). R büyüdükçe τ **küçülür**: başlangıçta akım di/dt = V/L hızıyla artar (R’den bağımsız), hedef akım V/R ise küçülür; hedefe daha çabuk varılır.' },
        { table: { head: ['Özellik', 'Kondansatör', 'Bobin'], rows: [['Sürekli büyüklük', 'Gerilim v_C', 'Akım i_L'], ['t = 0⁺ (enerjisizken)', 'Kısa devre', 'Açık devre'], ['DC son durum', 'Açık devre', 'Kısa devre'], ['Zaman sabiti', 'R·C', 'L / R'], ['Enerji', '½·C·v²', '½·L·i²']] } },
        { h: 'Bobinli devreyi kesmek' },
        { p: 'Akım taşıyan bobinin devresi aniden açılırsa di/dt çok büyür ve v = L·di/dt yüzlerce, binlerce volta çıkar (ateşleme bobininin çalışma ilkesi; röle sürücüsündeki transistörün düşmanı). Ters paralel **serbest geçiş diyotu** akıma yol açar; bobin gerilimi ≈ 0,7 V’ta kalır, akım L/R ile yavaşça söner. Daha hızlı söndürme için diyota seri Zener eklenir.' },
        { formula: 'Kenetleme gerilimi V_k ile söndürme:  i(t) = (I₀ + V_k/R)·e^(−t/τ) − V_k/R,    t₀ = τ · ln(1 + R·I₀/V_k)' },
        { box: 'mistake', text: 'τ = L/R hesabında sargı direncini ve kaynak iç direncini unutmak; ya da RC’deki alışkanlıkla “R artınca τ artar” sanmak. RL’de tersidir.' },
        { box: 'tip', text: 'Osiloskop doğrudan akım ölçmez: seri dirence bağlanan kanal v_R = R·i gösterir, yani akımın şeklini verir.' },
      ],
      questions: [
        Q('kavram', 1, 'Bobin akımı neden anlık değişemez? Enerjisiz bir bobin t = 0⁺’da ve DC son durumda nasıl davranır? Kondansatörle karşılaştır.', [
          'v_L = L·di/dt: akımın sıfır sürede değişmesi di/dt → ∞, yani sonsuz gerilim ister. Enerji açısından da ½·L·i² sonlu güçle sıfır sürede değişemez. Bu yüzden i_L(0⁺) = i_L(0⁻).',
          't = 0⁺’da enerjisiz bobinin akımı hâlâ sıfırdır: **açık devre** gibi görünür, kaynağın gerilimi bobin üzerinde belirir.',
          'DC son durumda di/dt = 0 → v_L = 0: bobin **kısa devre** gibidir; akımı yalnız seri direnç sınırlar.',
          'Kondansatörde roller ters: sürekli olan gerilimdir, t = 0⁺’da kısa devre, DC’de açık devredir (dualite).',
        ], 'i_L süreklidir. Bobin t = 0⁺’da açık devre, DC’de kısa devre gibidir; kondansatörün tam tersi.'),
        Q('hesap', 1, `L = ${fmt(rl2.L * 1e3, 0)} mH ve toplam R = ${rl2.R} Ω seri bağlı, ${rl2.V} V adım uygulanıyor. Zaman sabiti ve son akım nedir?`, [
          `τ = L/R = ${fmt(rl2.L, 2)} / ${rl2.R} = ${fmt(rl2.tau * 1e3, 1)} ms.`,
          `Son durumda bobin kısa devre: I∞ = V/R = ${rl2.V}/${rl2.R} = ${fmt(rl2.I * 1e3, 0)} mA.`,
          `Akım ≈ 5τ = ${fmt(5 * rl2.tau * 1e3, 1)} ms sonra son değere oturur.`,
        ], `τ = ${fmt(rl2.tau * 1e3, 1)} ms, I∞ = ${fmt(rl2.I * 1e3, 0)} mA`, {
          given: [`L = ${fmt(rl2.L * 1e3, 0)} mH`, `R = ${rl2.R} Ω`, `V = ${rl2.V} V`],
          verify: [[rl2.tau, 0.5e-3, 0.001], [rl2.I, 0.1, 0.001]],
        }),
        Q('hesap', 1, `${rl3.V} V kaynak, L = 100 mH ve toplam R = ${rl3.R} Ω seri bağlı. Anahtar kapandıktan ${fmt(rl3.t * 1e3, 0)} ms sonra akım kaç mA’dir?`, [
          `τ = L/R = 0,1/${rl3.R} = ${fmt(rl3.tau * 1e3, 3)} ms.`,
          `I∞ = V/R = ${rl3.V}/${rl3.R} = ${fmt(rl3.I * 1e3, 1)} mA.`,
          `t/τ = ${fmt(rl3.t / rl3.tau, 3)} → 1 − e^(−${fmt(rl3.t / rl3.tau, 3)}) = ${fmt(1 - E(-rl3.t / rl3.tau), 3)}.`,
          `i = ${fmt(rl3.I * 1e3, 1)} × ${fmt(1 - E(-rl3.t / rl3.tau), 3)} = ${fmt(rl3.i * 1e3, 1)} mA.`,
        ], `i(1 ms) ≈ ${fmt(rl3.i * 1e3, 1)} mA`, {
          given: [`V = ${rl3.V} V`, 'L = 100 mH', `R = ${rl3.R} Ω`],
          verify: [[rl3.i, 0.09574, 0.01]],
        }),
        Q('hesap', 2, `Uygulamadaki devre: 0–10 V kare dalga, L = 10 H (sargı 1 Ω), R = 470 Ω, jeneratör 50 Ω. Yükselen kenardan hemen sonra bobin gerilimi ve akımın artış hızı nedir? ${fmt(rl4.t * 1e3, 0)} ms sonra R üzerinde kaç volt görülür?`, [
          't = 0⁺’da akım sıfırdır (süreklilik); dirençlerde düşüm yok, bütün 10 V bobindedir: v_L(0⁺) = 10 V.',
          `di/dt(0⁺) = v_L/L = 10/10 = ${fmt(rl4.didt, 0)} A/s (= 1 mA/ms).`,
          `τ = 10/${rl4.Rt} = ${fmt(rl4.tau * 1e3, 2)} ms. ${fmt(rl4.t * 1e3, 0)} ms ≪ τ olduğundan artış neredeyse doğrusaldır; tam ifade: i = (10/${rl4.Rt})·(1 − e^(−t/τ)) = ${fmt(rl4.i * 1e3, 3)} mA.`,
          `v_R = 470 × i = ${fmt(rl4.vR, 3)} V. (Doğrusal yaklaşım 2 mA × 470 Ω = 0,94 V verir; fark %${fmt((0.94 / rl4.vR - 1) * 100, 0)}.)`,
        ], `v_L(0⁺) = 10 V, di/dt = 1 A/s, v_R(2 ms) ≈ ${fmt(rl4.vR, 2)} V`, {
          given: ['V = 10 V', 'L = 10 H', 'R = 470 Ω + 50 Ω + 1 Ω'],
          verify: [[rl4.vR, 0.8928, 0.01], [rl4.didt * rl4.t * rl4.R, 0.94, 0.001]],
        }),
        Q('hesap', 2, `${rly.V} V’luk röle bobini: L = 0,1 H, sargı direnci ${rly.R} Ω. Transistör akımı 1 µs’de keserse diyotsuz bobin uçlarında yaklaşık ne gerilim oluşur? Ters paralel diyot varken transistör ne görür?`, [
          `Kesilmeden önceki akım: I₀ = ${rly.V}/${rly.R} = ${fmt(rly.I0 * 1e3, 0)} mA.`,
          `Diyotsuz: v ≈ L·ΔI/Δt = 0,1 × ${fmt(rly.I0, 2)} / 10⁻⁶ = ${fmt(rly.vpk, 0)} V. Gerçekte bu değere varmadan transistör delinir ya da ark oluşur.`,
          `Diyotla: bobin gerilimi ≈ 0,7 V’ta kenetlenir; transistörün kollektörü ≈ ${rly.V} + 0,7 = ${fmt(rly.V + 0.7, 1)} V görür.`,
          `Akım diyot–bobin halkasında τ = L/R = ${fmt(rly.tau * 1e3, 2)} ms ile söner; sıfıra inme süresi ≈ τ·ln(1 + R·I₀/0,7) = ${fmt(rly.tD * 1e3, 2)} ms.`,
        ], `Diyotsuz ≈ ${fmt(rly.vpk / 1e3, 0)} kV; diyotla transistör ≈ ${fmt(rly.V + 0.7, 1)} V görür.`, {
          given: [`V = ${rly.V} V`, 'L = 0,1 H', `R = ${rly.R} Ω`, 'Δt = 1 µs'],
          verify: [[rly.vpk, 3000, 0.001], [rly.tD, 0.7245e-3, 0.01]],
        }),
        Q('hesap', 1, `Önceki röle bobininde (L = 0,1 H, I₀ = ${fmt(rly.I0 * 1e3, 0)} mA) depolanan manyetik enerji ne kadardır? Bu enerji söndürme sırasında nereye gider?`, [
          `W = ½·L·I₀² = 0,5 × 0,1 × ${fmt(rly.I0, 3)}² = ${fmt(rly.W * 1e6, 0)} µJ.`,
          'Diyotlu söndürmede bu enerjinin çoğu bobinin sargı direncinde, küçük bir kısmı diyotta ısıya dönüşür.',
          'Diyotsuz kesmede ise enerji kıvılcımda ya da transistörün çığ delinmesinde harcanır; tekrarlı olursa elemanı bozar.',
        ], `W = ${fmt(rly.W * 1e6, 0)} µJ`, {
          verify: [[rly.W, 45e-6, 0.001]],
        }),
        Q('yorum', 2, 'Seri RC devresinde R büyüdükçe zaman sabiti büyür, seri RL devresinde ise küçülür. Bu farkı fiziksel olarak açıkla.', [
          'RL: t = 0⁺’da akım sıfır, bütün V bobindedir; akım di/dt = V/L hızıyla artar. Bu başlangıç hızı R’den bağımsızdır.',
          'Hedef akım V/R’dir. Başlangıç hızıyla gidilse hedefe (V/R)/(V/L) = L/R sürede varılırdı. R büyürse hedef küçülür, aynı hızla daha çabuk varılır → τ küçülür.',
          'RC: hedef gerilim V, R’den bağımsızdır; dolum akımı ise V/R ile sınırlıdır. R büyürse akım küçülür, aynı yükü (CV) toplamak uzar → τ = RC büyür.',
          'Beklenen ana fikir: “sabit olan” büyüklük (RL’de başlangıç eğimi, RC’de hedef) ile R’ye bağlı olan büyüklüğün oranı zaman sabitini verir.',
        ], 'RL’de başlangıç eğimi V/L sabit, hedef V/R küçülür → τ = L/R azalır; RC’de hedef sabit, akım V/R küçülür → τ = RC artar.'),
        Q('turetme', 2, 'Seri RL devresine t = 0’da V adımı uygulanıyor, i(0) = 0. i(t) ve v_L(t) ifadelerini türet; t = 0’daki teğetin son değeri tam τ’da kestiğini göster.', [
          'KGY: V = R·i + L·di/dt → (L/R)·di/dt + i = V/R.',
          'Homojen çözüm K·e^(−t/τ), τ = L/R; özel çözüm i_p = V/R. Genel: i = V/R + K·e^(−t/τ).',
          'i(0) = 0 → K = −V/R. Sonuç: i(t) = (V/R)·(1 − e^(−t/τ)).',
          'v_L = L·di/dt = L·(V/R)·(1/τ)·e^(−t/τ) = V·e^(−t/τ): t = 0⁺’da V’ye sıçrar, sonra söner.',
          'Teğet: di/dt(0) = V/L. Doğrusu i = (V/L)·t; V/R’ye eşitlenince t = L/R = τ. ✓',
        ], 'i(t) = (V/R)(1 − e^(−tR/L)), v_L(t) = V·e^(−tR/L); başlangıç teğeti son değere t = τ’da ulaşır.'),
        Q('hesap', 2, `Uygulamadaki RL devresinde (L = 10 H, R_toplam = ${rl9.Rt} Ω) akım son değerinin %90’ına ne kadar sürede ulaşır?`, [
          `τ = ${rl9.L}/${rl9.Rt} = ${fmt(rl9.tau * 1e3, 2)} ms.`,
          '0,9 = 1 − e^(−t/τ) → e^(−t/τ) = 0,1 → t = τ·ln 10 ≈ 2,303τ.',
          `t = 2,303 × ${fmt(rl9.tau * 1e3, 2)} = ${fmt(rl9.t90 * 1e3, 1)} ms.`,
        ], `t₉₀ ≈ ${fmt(rl9.t90 * 1e3, 1)} ms`, {
          verify: [[1 - E(-rl9.t90 / rl9.tau), 0.9, 0.001]],
        }),
        Q('devre', 3, `${rl10.V} V kaynak bir anahtar üzerinden bir düğümü besliyor. Düğümden toprağa iki kol var: L = ${fmt(rl10.L, 1)} H ile seri R1 = ${rl10.R1} Ω, ve R2 = ${rl10.R2} Ω. Devre uzun süre kapalı kaldıktan sonra t = 0’da anahtar açılıyor. i_L(0⁺), R2 üzerindeki gerilim ve söndürme zaman sabiti nedir?`, [
          `Kalıcı durumda bobin kısa devre: i_L(0⁻) = ${rl10.V}/${rl10.R1} = ${fmt(rl10.I0, 1)} A (R2’den de ${fmt(rl10.V / rl10.R2, 2)} A geçer ama bu kaynağa aittir).`,
          `Anahtar açılınca bobin akımı süreklidir: i_L(0⁺) = ${fmt(rl10.I0, 1)} A ve artık yalnız R2 üzerinden dolaşır.`,
          `v_R2(0⁺) = ${fmt(rl10.I0, 1)} A × ${rl10.R2} Ω = ${fmt(rl10.vR2, 0)} V: kaynağın ${rl10.V} V’undan çok büyük (ve yönü ters)!`,
          `Döngü direnci R1 + R2 = ${rl10.R1 + rl10.R2} Ω → τ = ${fmt(rl10.L, 1)}/${rl10.R1 + rl10.R2} = ${fmt(rl10.tau * 1e3, 2)} ms. i_L(t) = ${fmt(rl10.I0, 1)}·e^(−t/τ) A.`,
        ], `i_L(0⁺) = ${fmt(rl10.I0, 1)} A, v_R2(0⁺) = ${fmt(rl10.vR2, 0)} V, τ = ${fmt(rl10.tau * 1e3, 2)} ms`, {
          given: [`V = ${rl10.V} V`, `L = ${fmt(rl10.L, 1)} H`, `R1 = ${rl10.R1} Ω`, `R2 = ${rl10.R2} Ω`],
          hint: 'Açılma anında bobin bir akım kaynağı gibi davranır.',
          verify: [[rl10.vR2, 200, 0.001], [rl10.tau, 0.6 / 112, 0.001]],
        }),
        Q('tasarim', 3, `Röle bobini (${rly.V} V, 0,1 H, ${rly.R} Ω) V_CEO = ${rl11.Vceo} V olan bir transistörle sürülüyor. Röle bırakma süresini kısaltmak istiyorsun. Yalnız diyot ile diyot + Zener çözümlerini karşılaştır; Zener gerilimini %${fmt((1 - rl11.margin) * 100, 0)} güvenlik payıyla seç ve söndürme sürelerini hesapla.`, [
          `Söndürme süresi: t₀ = τ·ln(1 + R·I₀/V_k), τ = ${fmt(rly.tau * 1e3, 2)} ms, R·I₀ = ${rly.V} V.`,
          `Yalnız diyot (V_k ≈ 0,7 V): t₀ = ${fmt(rly.tD * 1e3, 3)} ms; transistör ${fmt(rly.V + 0.7, 1)} V görür.`,
          `Zener sınırı: V_CC + V_Z + 0,7 ≤ ${fmt(rl11.margin, 1)} × ${rl11.Vceo} = ${fmt(rl11.margin * rl11.Vceo, 0)} V → V_Z ≤ ${fmt(rl11.VzMax, 1)} V. Standart değer: ${rl11.Vz} V.`,
          `Zener’li (V_k = ${fmt(rl11.Vk, 1)} V): t₀ = ${fmt(rly.tau * 1e3, 2)} × ln(1 + ${rly.V}/${fmt(rl11.Vk, 1)}) = ${fmt(rl11.t0 * 1e3, 3)} ms; transistör ${fmt(rl11.Vsw, 1)} V görür.`,
          `Karşılaştırma: Zener söndürmeyi ≈ ${fmt(rly.tD / rl11.t0, 1)} kat hızlandırır; bedeli transistör gerilim stresinin artması ve enerjinin Zener’de harcanmasıdır. Beklenen noktalar: formülün doğru kullanımı, V_CEO payı, hız–stres ödünleşimi.`,
        ], `V_Z = ${rl11.Vz} V; söndürme ${fmt(rly.tD * 1e3, 2)} ms → ${fmt(rl11.t0 * 1e3, 2)} ms, transistör en çok ≈ ${fmt(rl11.Vsw, 1)} V görür.`, {
          verify: [[iOff(rl11.Vk, rl11.t0), 0, 1e-9], [iOff(0.7, rly.tD), 0, 1e-9]],
        }),
        Q('yorum', 1, 'Uygulamada bobin akımını görmek için osiloskobun ikinci kanalı neden bobine değil de seri dirence bağlanıyor? Ekranda görülen dalga şeklini yorumla.', [
          'Osiloskop gerilim ölçer. Direnç üzerindeki gerilim v_R = R·i olduğundan akımla orantılıdır; ölçeği R kadar farklı olan akım dalga şeklini verir.',
          'Bobine bağlansaydı v_L = L·di/dt, yani akımın türevi görülürdü: kenarlarda sıçrayıp sönen sivri darbeler.',
          'R üzerindeki dalga sıçramaz; her kenardan sonra üstel olarak yükselip düşer. Bu, bobin akımının sürekliliğinin doğrudan gözlemidir.',
        ], 'v_R = R·i akımla orantılıdır; ekranda sıçramayan, üstel yükselip düşen akım şekli görülür.'),
      ],
    },

    // ================================================================ 15.3
    {
      id: 'l15-rlc',
      intro: [
        { h: 'İki enerji deposu: ikinci derece devre' },
        { p: 'Seri RLC’de enerji bobinin manyetik alanı ile kondansatörün elektrik alanı arasında gidip gelebilir; direnç her turda bir kısmını ısıya çevirir. Bu yüzden cevap **salınımlı** olabilir. Devre iki türev içeren bir denklemle anlatılır.' },
        { formula: 'LC · d²v_C/dt² + RC · dv_C/dt + v_C = V\nKarakteristik denklem:  s² + 2α·s + ω₀² = 0      s₁,₂ = −α ± √(α² − ω₀²)', where: 'α = R/(2L): sönüm katsayısı [1/s]; ω₀ = 1/√(LC): doğal (sönümsüz) açısal frekans [rad/s]; ζ = α/ω₀ = (R/2)·√(C/L): sönüm oranı (birimsiz).' },
        { list: ['**ζ < 1 (az sönüm):** karmaşık eşlenik kökler, sönen salınım.', '**ζ = 1 (kritik):** çakışık reel kök, aşmasız en hızlı oturma.', '**ζ > 1 (aşırı sönüm):** iki farklı negatif reel kök, yavaş ve aşmasız.'] },
        { formula: 'ω_d = ω₀·√(1 − ζ²)      v_C(t) = V − V·e^(−αt)·[cos ω_d t + (α/ω_d)·sin ω_d t]\nt_p = π/ω_d      M_p = e^(−απ/ω_d) = e^(−πζ/√(1 − ζ²))', where: 'Başlangıçta boş C ve akımsız L için az sönümlü adım cevabı. ω_d: sönümlü salınım frekansı, t_p: ilk tepe anı, M_p: ilk aşma oranı (tepe = V·(1 + M_p)).' },
        { fig: dampPlot, caption: 'Normalize adım cevabı: ζ = 0,15 salınımlı, ζ = 1 kritik, ζ = 2,5 aşırı sönümlü.' },
        { p: `Uygulamadaki devre: R_toplam = 151 Ω, L = 10 H, C = 22 µF → ω₀ ≈ ${fmt(P0.w0, 1)} rad/s, ζ ≈ ${fmt(P0.z, 3)}, f_d ≈ ${fmt(P0.wd / (2 * Math.PI), 2)} Hz, M_p ≈ %${fmt(P0.Mp * 100, 0)}.` },
        { box: 'mistake', text: 'ω₀ (rad/s) ile f₀ (Hz) karıştırılır: f = ω/2π. Ayrıca ölçülen salınım frekansı ω₀ değil ω_d’dir; ζ küçükse ikisi çok yakındır.' },
        { box: 'tip', text: 'Ardışık iki tepenin oranı e^(−α·T_d)’dir (logaritmik azalma δ = α·T_d). Osiloskopta tepe oranı ve periyot ölçülerek α ve ζ bulunabilir.' },
      ],
      questions: [
        Q('kavram', 1, 'Seri RLC devresi neden salınım yapabilir, RC ya da RL devresi neden yapamaz? Direncin rolünü açıkla.', [
          'Salınım için enerjinin iki farklı biçim arasında gidip gelmesi gerekir. RLC’de kondansatör (elektrik alanı, ½Cv²) ve bobin (manyetik alan, ½Li²) iki ayrı depodur.',
          'Kondansatör boşalırken akım bobinde enerji biriktirir; bobin bu akımı sürdürüp kondansatörü ters yönde doldurur; döngü tekrarlanır.',
          'RC ve RL’de tek depo vardır; enerji yalnız dirençte harcanabilir, geri dönebileceği ikinci bir depo yoktur. Bu yüzden cevap tek yönlü üsteldir (karakteristik denklemin tek reel kökü).',
          'Direnç her turda enerjinin bir kısmını ısıya çevirir: salınımın zarfı e^(−αt), α = R/2L ile söner. R yeterince büyükse salınım hiç oluşmaz (ζ ≥ 1).',
        ], 'İki farklı enerji deposu (L ve C) enerjiyi karşılıklı aktarır; R bunu söndürür. Tek depolu devrede salınım olmaz.'),
        Q('hesap', 1, 'L = 1 H ve C = 1 µF olan seri LC devresinin doğal açısal frekansı ve hertz cinsinden frekansı nedir?', [
          `ω₀ = 1/√(LC) = 1/√(1 × 10⁻⁶) = ${fmt(r2.w0, 0)} rad/s.`,
          `f₀ = ω₀/2π = ${fmt(r2.w0, 0)}/6,283 = ${fmt(r2.w0 / (2 * Math.PI), 1)} Hz.`,
        ], `ω₀ = ${fmt(r2.w0, 0)} rad/s, f₀ ≈ ${fmt(r2.w0 / (2 * Math.PI), 1)} Hz`, {
          verify: [[r2.w0 / (2 * Math.PI), 159.155, 0.001]],
        }),
        Q('hesap', 1, 'Uygulamadaki seri RLC: R_toplam = 151 Ω, L = 10 H, C = 22 µF. ω₀, α ve ζ’yı hesapla; cevabın türünü belirt.', [
          `ω₀ = 1/√(10 × 22·10⁻⁶) = 1/√(2,2·10⁻⁴) = ${fmt(P0.w0, 2)} rad/s.`,
          `α = R/(2L) = 151/20 = ${fmt(P0.a, 2)} s⁻¹.`,
          `ζ = α/ω₀ = ${fmt(P0.a, 2)}/${fmt(P0.w0, 2)} = ${fmt(P0.z, 3)}. (Kontrol: (R/2)·√(C/L) = 75,5 × √(2,2·10⁻⁶) = ${fmt(75.5 * Math.sqrt(2.2e-6), 3)}.)`,
          'ζ < 1 → az sönümlü: aşmalı, sönen salınım.',
        ], `ω₀ ≈ ${fmt(P0.w0, 1)} rad/s, α = ${fmt(P0.a, 2)} s⁻¹, ζ ≈ ${fmt(P0.z, 3)} (az sönümlü)`, {
          given: ['R = 151 Ω', 'L = 10 H', 'C = 22 µF'],
          verify: [[P0.z, 75.5 * Math.sqrt(22e-6 / 10), 0.001], [P0.w0, 67.42, 0.01]],
        }),
        Q('hesap', 2, 'Aynı devrede sönümlü salınım frekansını (rad/s ve Hz) ve salınım periyodunu bul.', [
          `ω_d = ω₀·√(1 − ζ²) = ${fmt(P0.w0, 2)} × √(1 − ${fmt(P0.z, 3)}²) = ${fmt(P0.wd, 2)} rad/s.`,
          `f_d = ω_d/2π = ${fmt(P0.wd / (2 * Math.PI), 3)} Hz.`,
          `T_d = 1/f_d = ${fmt(Td0 * 1e3, 0)} ms. ζ küçük olduğu için ω_d ≈ ω₀.`,
        ], `ω_d ≈ ${fmt(P0.wd, 1)} rad/s, f_d ≈ ${fmt(P0.wd / (2 * Math.PI), 2)} Hz, T_d ≈ ${fmt(Td0 * 1e3, 0)} ms`, {
          verify: [[P0.wd ** 2 + P0.a ** 2, P0.w0 ** 2, 0.001], [Math.sqrt(1 / (10 * 22e-6) - (151 / 20) ** 2) / (2 * Math.PI), 10.663, 0.001]],
        }),
        Q('hesap', 2, '0–5 V adım uygulandığında aynı devrede kondansatör geriliminin ilk tepe değeri ve bu tepenin zamanı nedir?', [
          `t_p = π/ω_d = 3,1416/${fmt(P0.wd, 2)} = ${fmt((Math.PI / P0.wd) * 1e3, 1)} ms.`,
          `M_p = e^(−πζ/√(1 − ζ²)) = e^(−${fmt((Math.PI * P0.z) / Math.sqrt(1 - P0.z ** 2), 3)}) = ${fmt(P0.Mp, 3)} (%${fmt(P0.Mp * 100, 1)}).`,
          `İlk tepe: 5 × (1 + ${fmt(P0.Mp, 3)}) = ${fmt(5 * (1 + P0.Mp), 2)} V.`,
          'Kontrol: aynı değer e^(−α·t_p) ile de bulunur; zarf t_p anında o kadar sönmüştür.',
        ], `t_p ≈ ${fmt((Math.PI / P0.wd) * 1e3, 1)} ms, v_tepe ≈ ${fmt(5 * (1 + P0.Mp), 2)} V (%${fmt(P0.Mp * 100, 0)} aşma)`, {
          verify: [[P0.Mp, E(-P0.a * (Math.PI / P0.wd)), 0.001]],
        }),
        Q('hesap', 2, 'R = 20 Ω, L = 0,1 H, C = 10 µF olan seri RLC’nin karakteristik denkleminin köklerini bul.', [
          `α = R/(2L) = 20/0,2 = ${fmt(r6.a, 0)} s⁻¹; ω₀ = 1/√(0,1 × 10⁻⁵) = ${fmt(r6.w0, 0)} rad/s.`,
          `α < ω₀ → karmaşık kökler: s₁,₂ = −α ± j√(ω₀² − α²) = −${fmt(r6.a, 0)} ± j${fmt(r6.wd, 1)} s⁻¹.`,
          `ζ = ${fmt(r6.z, 2)}. Kontrol: |s|² = α² + ω_d² = ω₀² = ${fmt(r6.w0 ** 2, 0)}.`,
        ], `s₁,₂ = −${fmt(r6.a, 0)} ± j${fmt(r6.wd, 1)} s⁻¹ (ζ = ${fmt(r6.z, 2)})`, {
          verify: [[Math.hypot(r6.a, r6.wd), r6.w0, 0.001], [r6.wd, 994.99, 0.001]],
        }),
        Q('turetme', 2, 'Seri RLC devresine V adım gerilimi uygulanıyor. Kondansatör gerilimi için diferansiyel denklemi kur ve karakteristik denklemi α ve ω₀ cinsinden yaz.', [
          'KGY: V = R·i + L·di/dt + v_C.',
          'Seri devrede akım ortaktır ve i = C·dv_C/dt; türevi di/dt = C·d²v_C/dt².',
          'Yerine koy: LC·v_C″ + RC·v_C′ + v_C = V.',
          'LC’ye böl: v_C″ + (R/L)·v_C′ + (1/LC)·v_C = V/(LC). Tanımlar: 2α = R/L, ω₀² = 1/(LC).',
          'Homojen kısmı e^(st) ile dene: s² + 2α·s + ω₀² = 0 → s₁,₂ = −α ± √(α² − ω₀²). Özel çözüm v_C = V (son değer).',
        ], 'LC·v″ + RC·v′ + v = V; karakteristik denklem s² + 2αs + ω₀² = 0, α = R/2L, ω₀ = 1/√(LC).'),
        Q('turetme', 3, 'Az sönümlü adım cevabının türevinin v_C′(t) = V·(ω₀²/ω_d)·e^(−αt)·sin(ω_d t) olduğunu kullanarak ilk tepenin zamanını ve aşma oranının M_p = e^(−πζ/√(1−ζ²)) olduğunu göster.', [
          'Tepe noktalarında türev sıfırdır: sin(ω_d t) = 0 → ω_d t = kπ. t = 0 başlangıçtır; ilk tepe k = 1: t_p = π/ω_d.',
          'v_C(t) = V − V·e^(−αt)·[cos ω_d t + (α/ω_d)·sin ω_d t]. t = t_p’de cos π = −1, sin π = 0.',
          'v_C(t_p) = V + V·e^(−απ/ω_d) → aşma oranı M_p = e^(−απ/ω_d).',
          'α = ζω₀ ve ω_d = ω₀√(1 − ζ²) yerine konursa α/ω_d = ζ/√(1 − ζ²) → M_p = e^(−πζ/√(1 − ζ²)).',
          'Sonuç: aşma yalnız ζ’ya bağlıdır (ω₀’dan bağımsız); ζ → 0’da %100’e, ζ → 1’de 0’a gider.',
        ], 't_p = π/ω_d; M_p = e^(−απ/ω_d) = e^(−πζ/√(1−ζ²)), yalnız ζ’ya bağlı.'),
        Q('yorum', 2, 'Uygulamada C, 22 µF’tan 88 µF’a çıkarıldı (L ve R aynı). Osiloskopta salınım periyodu, aşma ve sönme hızı nasıl değişir? Gerekçelendir.', [
          'ω₀ = 1/√(LC): C 4 katına çıkınca ω₀ yarıya iner → salınım periyodu yaklaşık iki katına çıkar.',
          'α = R/2L C’den bağımsızdır: zarf e^(−αt) aynı hızda söner (saniye cinsinden).',
          'ζ = α/ω₀ iki katına çıkar (≈ 0,112 → 0,224): aşma azalır (≈ %70 → ≈ %49).',
          'Periyot uzadığı, zarf ise aynı hızda söndüğü için her periyotta daha çok sönme olur: salınım daha az sayıda tepede biter.',
        ], 'Periyot ≈ 2 katı, ζ 2 katı, aşma küçülür; zarfın sönme hızı (α) değişmez, periyot başına sönme artar.'),
        Q('hesap', 3, `Bir seri RLC’nin adım cevabında aşma %${fmt(r10.M * 100, 0)} ve salınım periyodu ${fmt(r10.T * 1e3, 0)} ms ölçülüyor. C = 22 µF ise ζ, ω₀ ve L nedir?`, [
          `M_p = e^(−πζ/√(1−ζ²)) tersine çevrilir: ζ = −ln M_p / √(π² + ln² M_p). ln ${fmt(r10.M, 1)} = ${fmt(Math.log(r10.M), 4)}.`,
          `ζ = ${fmt(-Math.log(r10.M), 4)} / √(${fmt(Math.PI ** 2, 4)} + ${fmt(Math.log(r10.M) ** 2, 4)}) = ${fmt(r10.z, 4)}.`,
          `ω_d = 2π/T_d = ${fmt(r10.wd, 2)} rad/s → ω₀ = ω_d/√(1 − ζ²) = ${fmt(r10.w0, 2)} rad/s.`,
          `L = 1/(ω₀²·C) = 1/(${fmt(r10.w0 ** 2, 0)} × 22·10⁻⁶) = ${fmt(r10.L, 2)} H.`,
        ], `ζ ≈ ${fmt(r10.z, 3)}, ω₀ ≈ ${fmt(r10.w0, 1)} rad/s, L ≈ ${fmt(r10.L, 2)} H`, {
          given: [`M_p = %${fmt(r10.M * 100, 0)}`, `T_d = ${fmt(r10.T * 1e3, 0)} ms`, 'C = 22 µF'],
          hint: 'Önce ζ’yı yalnız aşmadan çöz.',
          verify: [[E((-Math.PI * r10.z) / Math.sqrt(1 - r10.z ** 2)), r10.M, 0.001], [r10.z, 0.28, 0.01]],
        }),
        Q('tasarim', 3, `C = 22 µF hazır. Sönümlü salınım frekansı ${r11.fd} Hz ve sönüm oranı ζ = ${fmt(r11.z, 1)} olan bir seri RLC tasarla: L ve toplam R’yi bul, uygulanabilirliğini yorumla.`, [
          `ω_d = 2π·${r11.fd} = ${fmt(2 * Math.PI * r11.fd, 2)} rad/s → ω₀ = ω_d/√(1 − ζ²) = ${fmt(r11.w0, 2)} rad/s.`,
          `L = 1/(ω₀²·C) = ${fmt(r11.L, 3)} H.`,
          `R_toplam = 2ζ·√(L/C) = 2 × ${fmt(r11.z, 1)} × √(${fmt(r11.L, 3)}/22·10⁻⁶) = ${fmt(r11.R, 1)} Ω.`,
          `Uygulanabilirlik: ${fmt(r11.L, 2)} H büyük ve ağır bir bobindir; sargı direnci tek başına onlarca–yüzlerce ohm olabilir ve R_toplam’ın içine sayılmalıdır. Jeneratör 50 Ω ise seri eklenecek direnç R_toplam − 50 − R_sargı olur.`,
          'Alternatif: daha yüksek frekansta (ör. kHz) aynı ζ ile mH–nF mertebesinde çok daha küçük elemanlar kullanılır. Beklenen noktalar: doğru formüller, R’nin toplam direnç olduğu, gerçek bobin sınırlamaları.',
        ], `L ≈ ${fmt(r11.L, 2)} H, R_toplam ≈ ${fmt(r11.R, 0)} Ω`, {
          verify: [[rlc(r11.R, r11.L, r11.C).wd / (2 * Math.PI), r11.fd, 0.001]],
        }),
        Q('hesap', 2, 'Uygulamadaki devrede (α ≈ 7,55 s⁻¹) ardışık iki aynı yönlü tepenin genlik oranı nedir? Logaritmik azalmayı ζ ile de hesaplayıp karşılaştır.', [
          `Ardışık tepeler bir T_d = ${fmt(Td0 * 1e3, 1)} ms arayla gelir; zarf oranı e^(−α·T_d).`,
          `δ = α·T_d = ${fmt(P0.a, 2)} × ${fmt(Td0, 4)} = ${fmt(dec0, 3)} → oran = e^(−${fmt(dec0, 3)}) = ${fmt(E(-dec0), 3)}.`,
          `ζ ile: δ = 2πζ/√(1 − ζ²) = ${fmt((2 * Math.PI * P0.z) / Math.sqrt(1 - P0.z ** 2), 3)} ✓.`,
          `Yorum: her periyotta genlik yaklaşık %${fmt((1 - E(-dec0)) * 100, 0)} azalır.`,
        ], `δ ≈ ${fmt(dec0, 3)}, tepe oranı ≈ ${fmt(E(-dec0), 3)}`, {
          verify: [[dec0, (2 * Math.PI * P0.z) / Math.sqrt(1 - P0.z ** 2), 0.001]],
        }),
      ],
    },

    // ================================================================ 15.4
    {
      id: 'l15-sonum',
      intro: [
        { h: 'Üç rejim ve kritik direnç' },
        { p: 'Seri RLC’de L ve C sabitken cevabın şeklini **toplam seri direnç** belirler. Kökler s₁,₂ = −α ± √(α² − ω₀²) olduğundan sınır α = ω₀, yani ζ = 1’dir.' },
        { formula: 'ζ = 1  ⇔  R_kritik = 2·√(L/C)', where: `R_kritik toplam seri dirençtir (kaynak ve sargı dirençleri dahil). L = 10 H, C = 22 µF → ≈ ${fmt(RcL, 0)} Ω.` },
        { table: { head: ['Rejim', 'Kökler', 'Cevap'], rows: [['Az sönüm (ζ < 1)', '−α ± jω_d', 'Aşmalı, sönen salınım'], ['Kritik (ζ = 1)', 's = −α (çift)', 'v = V[1 − (1 + αt)e^(−αt)], aşmasız en hızlı'], ['Aşırı sönüm (ζ > 1)', 'İki farklı negatif reel', 'Aşmasız, baskın (yavaş) kutup s₁ belirler']] } },
        { formula: 'Aşırı sönüm:  v_C(t) = V·[1 + (s₂·e^(s₁t) − s₁·e^(s₂t)) / (s₁ − s₂)],   s₁·s₂ = ω₀²,   s₁ + s₂ = −2α' },
        { formula: 'Oturma süresi (%2 bandı):  t_s ≈ 4/(ζω₀) = 4/α   (az sönüm)', where: 'Kritik sönümde ≈ 5,8/ω₀. Aşırı sönümde baskın kutup |s₁| küçüldükçe t_s ≈ 4/|s₁| uzar.' },
        { p: 'Tasarımda sık seçim ζ ≈ 0,7’dir: %5’in altında aşma ile hızlı yükselme arasında iyi bir uzlaşma (kontrol sistemleri, filtreler, ölçü aletleri).' },
        { box: 'mistake', text: 'Kritik direnci hesaplayıp onu seri dirence koymak: jeneratörün 50 Ω’u ve bobinin sargı direnci de toplamın parçasıdır; eklenecek direnç R_kritik − (diğer dirençler) olmalı.' },
        { box: 'note', text: 'Toleranslar ζ’yı kaydırır: Δζ/ζ ≈ ΔR/R + ½·ΔC/C − ½·ΔL/L. ζ = 1 tasarlanan devre üretimde hafifçe az sönümlü olabilir.' },
      ],
      questions: [
        Q('kavram', 1, 'Seri RLC’de az, kritik ve aşırı sönüm rejimlerini karakteristik denklemin kökleriyle tanımla ve her birinin adım cevabının şeklini anlat.', [
          'Kökler s₁,₂ = −α ± √(α² − ω₀²). Diskriminantın işareti rejimi belirler.',
          'α < ω₀ (ζ < 1): karmaşık eşlenik kökler −α ± jω_d → son değeri aşan, e^(−αt) zarfıyla sönen salınım.',
          'α = ω₀ (ζ = 1): çift reel kök −α → aşma olmadan, salınımsız en hızlı oturma.',
          'α > ω₀ (ζ > 1): iki farklı negatif reel kök → aşmasız ama yavaş; yavaş kök (|s₁| küçük) süreyi belirler.',
        ], 'ζ < 1 karmaşık kök/salınım, ζ = 1 çift kök/aşmasız en hızlı, ζ > 1 iki reel kök/yavaş aşmasız.'),
        Q('hesap', 1, 'L = 0,1 H ve C = 10 µF için kritik toplam seri direnç kaç ohm’dur?', [
          'R_kritik = 2·√(L/C).',
          `√(0,1/10⁻⁵) = √10⁴ = 100 → R_kritik = ${fmt(Rc2, 0)} Ω.`,
        ], `R_kritik = ${fmt(Rc2, 0)} Ω`, {
          verify: [[rlc(Rc2, 0.1, 10e-6).z, 1, 0.001]],
        }),
        Q('hesap', 1, 'Uygulamada L = 10 H (sargı 1 Ω), C = 22 µF ve jeneratör 50 Ω’dur. Kritik sönüm için direnç parçasına hangi değer verilmelidir?', [
          `R_kritik (toplam) = 2·√(10/22·10⁻⁶) = ${fmt(RcL, 1)} Ω.`,
          `Devrede zaten 50 + 1 = 51 Ω var: R = ${fmt(RcL, 1)} − 51 = ${fmt(RcPart, 1)} Ω.`,
          'Standart değer: 1,3 kΩ (ζ ≈ 1,002) ya da 1,2 kΩ (ζ ≈ 0,93).',
        ], `R ≈ ${fmt(RcPart, 0)} Ω (standart 1,3 kΩ)`, {
          verify: [[rlc(RcPart + 51, 10, 22e-6).z, 1, 0.001], [RcL, 1348.4, 0.001]],
        }),
        Q('hesap', 2, 'ζ = 0,2 olan bir ikinci derece sistemin adım cevabında aşma yüzde kaçtır? ζ = 0,7 ile karşılaştır.', [
          `M_p = e^(−πζ/√(1−ζ²)); ζ = 0,2: üs = −π·0,2/√0,96 = −${fmt((Math.PI * 0.2) / Math.sqrt(0.96), 4)} → M_p = ${fmt(Mp02, 3)} (%${fmt(Mp02 * 100, 1)}).`,
          `ζ = 0,7: üs = −π·0,7/√0,51 = −${fmt((Math.PI * 0.7) / Math.sqrt(0.51), 3)} → M_p = %${fmt(E((-Math.PI * 0.7) / Math.sqrt(0.51)) * 100, 1)}.`,
          'Yorum: ζ’yı 0,2’den 0,7’ye çıkarmak aşmayı yaklaşık on kat azaltır.',
        ], `ζ = 0,2 → %${fmt(Mp02 * 100, 1)}; ζ = 0,7 → %${fmt(E((-Math.PI * 0.7) / Math.sqrt(0.51)) * 100, 1)}`, {
          verify: [[Mp02, 0.5266, 0.001]],
        }),
        Q('hesap', 2, 'Uygulama devresinde R = 4,7 kΩ yapıldı (R_toplam = 4751 Ω, L = 10 H, C = 22 µF). Kökleri bul ve baskın kutbun zaman sabitini hesapla.', [
          `α = 4751/20 = ${fmt(od.a, 2)} s⁻¹, ω₀ = ${fmt(od.w0, 2)} rad/s → ζ = ${fmt(od.z, 2)} (aşırı sönüm).`,
          `√(α² − ω₀²) = ${fmt(Math.sqrt(od.a ** 2 - od.w0 ** 2), 2)} → s₁ = ${fmt(od.s1, 2)} s⁻¹, s₂ = ${fmt(od.s2, 1)} s⁻¹.`,
          `Baskın kutup s₁: zaman sabiti 1/|s₁| = ${fmt((1 / -od.s1) * 1e3, 0)} ms. Kontrol: s₁·s₂ = ${fmt(od.s1 * od.s2, 0)} = ω₀², s₁ + s₂ = −2α.`,
          `Yorum: %2’ye oturma ≈ 4/|s₁| ≈ ${fmt((4 / -od.s1) * 1e3, 0)} ms; 1 Hz kare dalganın 500 ms’lik yarım periyodu bunu ancak karşılar: kenardan 500 ms sonra v_C ≈ %${fmt((1 + (od.s2 * E(od.s1 * 0.5) - od.s1 * E(od.s2 * 0.5)) / (od.s1 - od.s2)) * 100, 1)} (kritik sönümde aynı yüzdeye ≈ 100 ms’de varılır). R daha da büyütülürse yarım periyot yetmez olur.`,
        ], `s₁ ≈ ${fmt(od.s1, 2)} s⁻¹, s₂ ≈ ${fmt(od.s2, 0)} s⁻¹; baskın zaman sabiti ≈ ${fmt((1 / -od.s1) * 1e3, 0)} ms`, {
          verify: [[od.s1 * od.s2, od.w0 ** 2, 0.001], [od.s1 + od.s2, -2 * od.a, 0.001]],
        }),
        Q('hesap', 2, 'Uygulama devresi kritik sönüme ayarlandığında (α = ω₀ ≈ 67,4 s⁻¹) kondansatör gerilimi 5 V’luk adımın yüzde kaçına t = 1/α ve t = 4/α anlarında ulaşır? Bu anlar kaç ms’dir?', [
          'Kritik sönüm: v_C/V = 1 − (1 + αt)·e^(−αt).',
          `αt = 1: 1 − 2e^(−1) = ${fmt(cr.f1, 3)} (%${fmt(cr.f1 * 100, 1)}); t = ${fmt(cr.t1 * 1e3, 1)} ms.`,
          `αt = 4: 1 − 5e^(−4) = ${fmt(cr.f4, 3)} (%${fmt(cr.f4 * 100, 1)}); t = ${fmt(cr.t4 * 1e3, 1)} ms.`,
          'Yorum: birinci derece devrenin 1τ’daki %63’üne göre başlangıç daha yavaştır (S biçimli eğri), ama aşma yoktur.',
        ], `t = ${fmt(cr.t1 * 1e3, 1)} ms’de %${fmt(cr.f1 * 100, 1)}, t = ${fmt(cr.t4 * 1e3, 1)} ms’de %${fmt(cr.f4 * 100, 1)}`, {
          verify: [[cr.f1, 0.2642, 0.001], [cr.f4, 0.9084, 0.001]],
        }),
        Q('hesap', 2, 'R_toplam = 151 Ω olan az sönümlü uygulama devresinin (%2 bandına) oturma süresi yaklaşık kaçtır? 1 Hz kare dalganın yarım periyoduyla karşılaştır.', [
          `t_s ≈ 4/α = 4/${fmt(P0.a, 2)} = ${fmt(ts0 * 1e3, 0)} ms (eşdeğeri 4/(ζω₀)).`,
          `Yarım periyot 500 ms < ${fmt(ts0 * 1e3, 0)} ms: salınım bir sonraki kenar geldiğinde tamamen sönmemiştir (zarf %${fmt(E(-P0.a * 0.5) * 100, 0)} kalmıştır).`,
        ], `t_s ≈ ${fmt(ts0 * 1e3, 0)} ms (> 500 ms)`, {
          verify: [[ts0, 4 / (P0.z * P0.w0), 0.001]],
        }),
        Q('turetme', 3, 'Kritik sönümde (α = ω₀) karakteristik denklemin çift kökü vardır. Bu durumda başlangıçta boş C ve akımsız L için adım cevabının v_C(t) = V·[1 − (1 + αt)·e^(−αt)] olduğunu göster.', [
          'Çift kök s = −α için homojen çözüm (A + Bt)·e^(−αt) biçimindedir (ikinci bağımsız çözüm t·e^(−αt)).',
          'Genel çözüm: v_C = V + (A + Bt)·e^(−αt).',
          'v_C(0) = 0 → V + A = 0 → A = −V.',
          'i(0) = C·v_C′(0) = 0. v_C′ = [B − α(A + Bt)]·e^(−αt) → v_C′(0) = B − αA = 0 → B = αA = −αV.',
          'Sonuç: v_C = V − V(1 + αt)·e^(−αt) = V·[1 − (1 + αt)e^(−αt)]. Türev V·α²·t·e^(−αt) ≥ 0: hiçbir zaman azalmaz, aşma yoktur.',
        ], 'v_C(t) = V[1 − (1 + αt)e^(−αt)]; türevi hep ≥ 0 olduğundan aşma yoktur.'),
        Q('yorum', 2, 'Hangi ζ değeri aşmasız en hızlı oturmayı sağlar? Pratikte neden çoğu zaman ζ ≈ 0,7 seçildiğini açıkla.', [
          'Aşma yasaksa en hızlı cevap ζ = 1’dir: daha küçük ζ aşma doğurur, daha büyük ζ’da baskın kutup sıfıra yaklaşır ve cevap yavaşlar.',
          'ζ ≈ 0,7’de aşma yaklaşık %4,6’dır; yükselme süresi kritik sönümdekinden belirgin kısadır ve %5 bandına oturma süresi de genellikle daha kısadır.',
          'Ayrıca frekans domeninde ζ = 1/√2 en düz genlik cevabını (Butterworth) verir: tepe yapmadan en geniş bant.',
          'Toleranslar ζ’yı kaydırdığı için ζ = 1 hedeflemek de riskli olabilir; 0,7 civarı küçük sapmalarda davranışı belirgin değiştirmez.',
        ], 'Aşmasız en hızlı ζ = 1; ζ ≈ 0,7 küçük (≈ %5) aşmayla daha hızlı yükselme ve düz frekans cevabı verdiği için tercih edilir.'),
        Q('tasarim', 3, 'Uygulama devresinde (L = 10 H, C = 22 µF, jeneratör + sargı = 51 Ω) adım cevabının aşması %5’i geçmesin, ama olabildiğince hızlı otursun. R’yi E24 serisinden seç ve gerçek aşmayı hesapla.', [
          `Aşma sınırından ζ: ζ_min = −ln 0,05/√(π² + ln² 0,05) = ${fmt(s10.z, 4)}.`,
          `R_toplam = 2ζ√(L/C) = ζ·R_kritik = ${fmt(s10.z, 4)} × ${fmt(RcL, 1)} = ${fmt(s10.Rt, 1)} Ω → R = ${fmt(s10.Rt, 1)} − 51 = ${fmt(s10.Rpart, 1)} Ω.`,
          `E24’te bu değerin hemen üstü ${s10.Rsel} Ω’dur (aşağı yuvarlamak aşmayı %5’in üstüne çıkarır). ζ = (${s10.Rsel} + 51)/${fmt(RcL, 1)} = ${fmt(s10.zSel, 3)}.`,
          `Gerçek aşma: M_p = e^(−πζ/√(1−ζ²)) = %${fmt(s10.MpSel * 100, 2)} < %5 ✓. Oturma ≈ 4/(ζω₀) = ${fmt((4 / (s10.zSel * P0.w0)) * 1e3, 0)} ms.`,
          'Gerekçe: daha büyük R aşmayı daha da azaltır ama cevabı yavaşlatır; toleransları (özellikle C’nin ±%10’u) hesaba katmak için bir kademe yukarısı (1 kΩ) da savunulabilir.',
        ], `R = ${s10.Rsel} Ω → ζ ≈ ${fmt(s10.zSel, 2)}, aşma ≈ %${fmt(s10.MpSel * 100, 1)}`, {
          verify: [[E((-Math.PI * s10.z) / Math.sqrt(1 - s10.z ** 2)), 0.05, 0.001], [s10.z, 0.69, 0.01]],
        }),
        Q('kavram', 2, 'Aşırı sönümlü bir devrede direnci artırmak cevabı neden yavaşlatır? “Baskın kutup” kavramıyla açıkla.', [
          'Aşırı sönümde iki reel kök vardır: s₁ = −α + √(α² − ω₀²) (küçük büyüklüklü) ve s₂ = −α − √(α² − ω₀²) (büyük).',
          'e^(s₂t) çok çabuk söner; uzun vadede cevabı e^(s₁t) belirler: s₁ **baskın kutuptur**.',
          's₁·s₂ = ω₀² sabittir. R arttıkça α ve dolayısıyla |s₂| büyür, |s₁| = ω₀²/|s₂| küçülür → baskın zaman sabiti 1/|s₁| uzar.',
          'Büyük α’da |s₁| ≈ ω₀²/(2α) = 1/(RC): devre, büyük R üzerinden dolan bir RC devresi gibi davranır; bobinin etkisi yalnız başlangıçtadır.',
        ], 's₁·s₂ = ω₀² sabit; R arttıkça baskın kutup |s₁| ≈ 1/(RC) sıfıra yaklaşır ve cevap yavaşlar.'),
        Q('hesap', 3, 'Kritik sönüm (ζ = 1) için tasarlanan bir devrede R ±%5, C ±%10, L ±%10 toleranslı. En kötü durumda ζ ne kadar düşebilir ve bu durumda aşma ne olur?', [
          'Duyarlılık: Δζ/ζ ≈ ΔR/R + ½·ΔC/C − ½·ΔL/L.',
          `ζ’yı düşüren en kötü durum: R −%5, C −%10, L +%10 → Δζ/ζ ≈ −(0,05 + 0,05 + 0,05) = −${fmt(s12.dz, 2)}.`,
          `ζ ≈ ${fmt(s12.zLo, 2)} → M_p = e^(−π·${fmt(s12.zLo, 2)}/√(1 − ${fmt(s12.zLo, 2)}²)) = %${fmt(s12.MpLo * 100, 2)}.`,
          `Tam hesapla kontrol: ζ = 0,95·√0,9/√1,1 = ${fmt((0.95 * Math.sqrt(0.9)) / Math.sqrt(1.1), 3)} (doğrusal yaklaşım iyi).`,
          'Yorum: aşma çok küçük kalır; kritik tasarım toleranslara karşı oldukça dayanıklıdır, ama “kesinlikle aşmasız” isteniyorsa ζ ≈ 1,2 hedeflenmelidir.',
        ], `ζ ≈ ${fmt(s12.zLo, 2)}’e düşebilir; aşma ≈ %${fmt(s12.MpLo * 100, 1)}`, {
          verify: [[s12.zLo, (0.95 * Math.sqrt(0.9)) / Math.sqrt(1.1), 0.02], [s12.MpLo, 0.00629, 0.02]],
        }),
      ],
    },

    // ================================================================ 15.5
    {
      id: 'l15-laplace',
      intro: [
        { h: 'Laplace dönüşümü: türevden cebire' },
        { p: 'Laplace dönüşümü F(s) = ∫₀^∞ f(t)·e^(−st) dt, zaman domenindeki diferansiyel denklemi s domeninde **cebirsel** bir denkleme çevirir. Başlangıç koşulları da kendiliğinden denkleme girer.' },
        { formula: 'L{df/dt} = s·F(s) − f(0⁻)      L{1} = 1/s      L{e^(−at)} = 1/(s + a)      L{e^(−at)·sin ωt} = ω/[(s + a)² + ω²]' },
        { formula: 'Empedanslar:  Z_R = R    Z_L = sL    Z_C = 1/(sC)\nBaşlangıç koşulu: bobine seri L·i(0) kaynağı, kondansatöre seri v(0)/s kaynağı', where: 's: karmaşık frekans [1/s]. s = jω konulursa fazör empedansları elde edilir.' },
        { formula: 'Seri RLC (çıkış v_C):  H(s) = (1/sC)/(R + sL + 1/sC) = ω₀² / (s² + 2αs + ω₀²)', where: 'Paydanın kökleri **kutuplar**dır = karakteristik denklemin kökleri. Her kutup cevapta bir e^(s·t) terimi doğurur.' },
        { list: ['**Kararlılık:** bütün kutuplar sol yarı düzlemde (Re s < 0) ise cevap söner.', '**Kısmi kesirler:** F(s) = Σ K_i/(s − p_i), K_i = (s − p_i)·F(s)|ₛ₌ₚᵢ → f(t) = Σ K_i·e^(p_i t).', '**Başlangıç değeri:** f(0⁺) = lim(s→∞) s·F(s).', '**Son değer:** f(∞) = lim(s→0) s·F(s); yalnız s·F(s)’nin kutupları sol yarı düzlemdeyse geçerli.'] },
        { box: 'mistake', text: 'Kararsız (sağ yarı düzlem kutuplu) ya da salınımlı (jω ekseninde kutuplu) sistemlerde son değer teoremini uygulamak. Teorem bir sayı verir ama f(t) o sayıya yaklaşmaz.' },
        { box: 'tip', text: 'Bir sonucu kontrol etmenin hızlı yolu: s → ∞ (başlangıç) ve s → 0 (son değer) limitlerinin devrenin t = 0⁺ ve DC eşdeğerleriyle uyuşup uyuşmadığına bakmak.' },
      ],
      questions: [
        Q('kavram', 1, 'Devre analizinde Laplace dönüşümü neden kullanılır? Türevin s ile çarpmaya dönüşmesinin pratik faydası nedir?', [
          'RLC devreleri diferansiyel denklemlerle anlatılır; yüksek dereceli denklemleri zaman domeninde çözmek zahmetlidir.',
          'Laplace dönüşümünde d/dt → s (başlangıç koşulu ek terim olarak) olur; diferansiyel denklem s’ye göre cebirsel bir denkleme dönüşür.',
          'Böylece elemanlar empedans (R, sL, 1/sC) olarak yazılır ve DC devre teknikleri (KGY, KAY, düğüm, Thevenin, bölücü) aynen kullanılır.',
          'Kutuplar doğrudan kararlılığı ve cevabın biçimini (sönme hızı, salınım frekansı) gösterir; ters dönüşüm tablo ve kısmi kesirlerle yapılır.',
        ], 'Diferansiyel denklemleri cebire çevirir; empedanslarla DC teknikleri kullanılır, başlangıç koşulları otomatik girer, kutuplar davranışı gösterir.'),
        Q('hesap', 1, 'F(s) = 5 / [s·(s + 2)] fonksiyonunun son değerini teoremle bul ve zaman fonksiyonuyla doğrula.', [
          's·F(s) = 5/(s + 2); kutbu s = −2 sol yarı düzlemde → teorem geçerli.',
          `f(∞) = lim(s→0) 5/(s + 2) = ${fmt(5 / 2, 1)}.`,
          'Kısmi kesir: 5/[s(s + 2)] = 2,5/s − 2,5/(s + 2) → f(t) = 2,5·(1 − e^(−2t)), t → ∞’da 2,5 ✓.',
        ], 'f(∞) = 2,5', {
          verify: [[2.5 * (1 - E(-2 * 20)), 5 / 2, 0.001]],
        }),
        Q('hesap', 1, 'f(t) = 2 − 2·e^(−4t) için F(s)’yi bul; başlangıç ve son değer teoremleriyle kontrol et.', [
          'Doğrusallık ve tablo: F(s) = 2/s − 2/(s + 4).',
          'Ortak payda: F(s) = [2(s + 4) − 2s]/[s(s + 4)] = 8/[s(s + 4)].',
          'Başlangıç: lim(s→∞) s·F(s) = lim 8/(s + 4) = 0 = f(0) ✓.',
          'Son değer: lim(s→0) s·F(s) = 8/4 = 2 = f(∞) ✓.',
        ], 'F(s) = 8/[s(s + 4)]; f(0⁺) = 0, f(∞) = 2', {
          verify: [[8 / (1 * (1 + 4)), 2 / 1 - 2 / (1 + 4), 0.001]],
        }),
        Q('hesap', 2, 'Uygulama devresi: R = 3301 Ω (sargı dahil), L = 1 H, C = 10 µF, 10 V adım. α, ω₀, ζ ve kutupları bul.', [
          `α = R/(2L) = ${fmt(lp.a, 1)} s⁻¹; ω₀ = 1/√(1 × 10⁻⁵) = ${fmt(lp.w0, 1)} rad/s.`,
          `ζ = α/ω₀ = ${fmt(lp.z, 2)} > 1 → aşırı sönüm.`,
          `s₁,₂ = −α ± √(α² − ω₀²) = −${fmt(lp.a, 1)} ± ${fmt(Math.sqrt(lp.a ** 2 - lp.w0 ** 2), 1)} → s₁ = ${fmt(lp.s1, 2)} s⁻¹, s₂ = ${fmt(lp.s2, 0)} s⁻¹.`,
          `Baskın kutup s₁: zaman sabiti ≈ ${fmt((-1 / lp.s1) * 1e3, 1)} ms; 5 zaman sabiti ≈ ${fmt((-5 / lp.s1) * 1e3, 0)} ms’de oturur.`,
        ], `ζ ≈ ${fmt(lp.z, 2)}; s₁ ≈ ${fmt(lp.s1, 1)} s⁻¹, s₂ ≈ ${fmt(lp.s2, 0)} s⁻¹`, {
          verify: [[lp.s1 * lp.s2, 1e5, 0.001], [lp.s1, -30.6, 0.01]],
        }),
        Q('hesap', 2, `Aynı devrede anahtar kapandıktan ${fmt(lp5.t * 1e3, 0)} ms sonra kondansatör gerilimini aşırı sönüm çözümüyle hesapla. Yalnız baskın kutbu kullanan yaklaşımla karşılaştır.`, [
          'Aşırı sönüm: v_C = V·[1 + (s₂·e^(s₁t) − s₁·e^(s₂t))/(s₁ − s₂)].',
          `e^(s₁t) = e^(${fmt(lp.s1 * lp5.t, 3)}) = ${fmt(E(lp.s1 * lp5.t), 4)}; e^(s₂t) ≈ 0 (üs ≈ ${fmt(lp.s2 * lp5.t, 0)}).`,
          `v_C = 10 × [1 + (${fmt(lp.s2, 1)} × ${fmt(E(lp.s1 * lp5.t), 4)})/(${fmt(lp.s1 - lp.s2, 1)})] = ${fmt(lp5.v, 3)} V.`,
          `Baskın kutup yaklaşımı v ≈ V·[1 − (s₂/(s₂ − s₁))·e^(s₁t)] = ${fmt(lp5.vDom, 3)} V: hızlı kutbun terimi çoktan sönmüş olduğundan sonuç aynıdır.`,
        ], `v_C(${fmt(lp5.t * 1e3, 0)} ms) ≈ ${fmt(lp5.v, 2)} V`, {
          verify: [[lp5.v, lp5.vDom, 0.001]],
        }),
        Q('hesap', 2, 'F(s) = 10 / [s·(s + 1)·(s + 5)] fonksiyonunun ters Laplace dönüşümünü kısmi kesirlerle bul.', [
          'F(s) = K₀/s + K₁/(s + 1) + K₂/(s + 5).',
          `K₀ = s·F|ₛ₌₀ = 10/(1·5) = ${fmt(pf6.K0, 1)}.`,
          `K₁ = (s + 1)·F|ₛ₌₋₁ = 10/[(−1)(4)] = ${fmt(pf6.K1, 1)}.`,
          `K₂ = (s + 5)·F|ₛ₌₋₅ = 10/[(−5)(−4)] = ${fmt(pf6.K2, 1)}.`,
          `f(t) = ${fmt(pf6.K0, 1)} − ${fmt(-pf6.K1, 1)}·e^(−t) + ${fmt(pf6.K2, 1)}·e^(−5t). Kontrol: f(0) = ${fmt(pf6.K0 + pf6.K1 + pf6.K2, 1)} (başlangıç değeri teoremiyle uyumlu), f(∞) = 2.`,
        ], 'f(t) = 2 − 2,5·e^(−t) + 0,5·e^(−5t)', {
          verify: [[pf6.K0 + pf6.K1 + pf6.K2, 0, 1e-9], [pf6.K0, 2, 0.001]],
        }),
        Q('devre', 2, 'Başlangıçta 3 V’a dolu C = 1 µF, t = 0’da R = 1 kΩ’a bağlanıyor. s domeni modeliyle I(s)’yi yaz, i(t)’yi bul ve başlangıç değeri teoremiyle kontrol et.', [
          'Dolu kondansatör modeli: 1/(sC) empedansına seri 3/s kaynağı.',
          'Halka: I(s) = (3/s) / (R + 1/(sC)) = 3C/(RCs + 1) = (3/R)/(s + 1/RC).',
          `Ters dönüşüm: i(t) = (3/R)·e^(−t/RC) = ${fmt(lp7.i0 * 1e3, 0)} mA·e^(−t/${fmt(lp7.tau * 1e3, 0)} ms).`,
          `Başlangıç değeri: lim(s→∞) s·I(s) = 3/R = ${fmt(lp7.i0 * 1e3, 0)} mA ✓ (t = 0⁺’da bütün 3 V dirençte).`,
        ], `i(t) = ${fmt(lp7.i0 * 1e3, 0)}·e^(−t/1 ms) mA`, {
          verify: [[lp7.i0, 3e-3, 0.001]],
        }),
        Q('turetme', 2, 'L{df/dt} = s·F(s) − f(0⁻) bağıntısını kısmi integrasyonla türet. Bunu kullanarak bobinin s domeni modelini (sL ve başlangıç koşulu kaynağı) çıkar.', [
          'L{f′} = ∫₀^∞ f′(t)·e^(−st) dt. Kısmi integrasyon: u = e^(−st), dv = f′dt.',
          '= [f(t)·e^(−st)]₀^∞ + s·∫₀^∞ f(t)·e^(−st) dt = (0 − f(0⁻)) + s·F(s) (Re s yeterince büyükken üst sınır sıfır).',
          'Bobin: v = L·di/dt → V(s) = L·[s·I(s) − i(0⁻)] = sL·I(s) − L·i(0⁻).',
          'Yorum: sL empedansına seri, L·i(0⁻) büyüklüğünde bir gerilim kaynağı (uygun yönde). i(0) = 0 ise yalnız sL kalır.',
          'Aynı yolla kondansatör: i = C·dv/dt → I = sC·V − C·v(0) → V = I/(sC) + v(0)/s.',
        ], 'L{f′} = sF(s) − f(0⁻); bobin: V = sL·I − L·i(0⁻) (sL + seri L·i(0) kaynağı).'),
        Q('turetme', 3, 'Seri RLC’de çıkış kondansatör gerilimi olmak üzere H(s) = V_C(s)/V(s) transfer fonksiyonunu empedanslarla türet; paydanın karakteristik denklemle aynı olduğunu ve H(0) = 1 olduğunu göster.', [
          'Gerilim bölücü: H(s) = Z_C / (Z_R + Z_L + Z_C) = (1/sC) / (R + sL + 1/sC).',
          'Pay ve paydayı sC ile çarp: H(s) = 1/(s²LC + sRC + 1).',
          'LC’ye böl: H(s) = (1/LC)/(s² + (R/L)s + 1/LC) = ω₀²/(s² + 2αs + ω₀²).',
          'Payda s² + 2αs + ω₀², zaman domenindeki karakteristik denklemle aynıdır: kutuplar = doğal frekanslar.',
          'H(0) = ω₀²/ω₀² = 1: DC’de C açık devre, akım yok, bütün giriş C üzerinde. Adım cevabının son değeri V·H(0) = V (son değer teoremi).',
        ], 'H(s) = ω₀²/(s² + 2αs + ω₀²); payda = karakteristik polinom; H(0) = 1.'),
        Q('yorum', 2, 'F(s) = 1/[s·(s − 2)] için son değer teoremi f(∞) = −1/2 veriyor. Bu sonuç doğru mu? Kutuplar üzerinden yorumla.', [
          's·F(s) = 1/(s − 2): kutbu s = +2, sağ yarı düzlemde. Son değer teoreminin koşulu sağlanmıyor.',
          'Kısmi kesir: F(s) = −0,5/s + 0,5/(s − 2) → f(t) = (e^(2t) − 1)/2.',
          'f(t) sınırsız büyür; −1/2 anlamsızdır. Teorem bir sayı üretir ama sistem kararsız olduğu için o sayıya yaklaşılmaz.',
          'Ders: son değer teoremini kullanmadan önce s·F(s)’nin bütün kutuplarının sol yarı düzlemde olduğunu kontrol et.',
        ], 'Hayır. s = 2 kutbu kararsız; f(t) = (e^(2t) − 1)/2 sonsuza gider, teorem geçersiz.'),
        Q('tasarim', 3, `Uygulama devresinin (L = 1 H, sargı 1 Ω, C = 10 µF) çok yavaş (baskın zaman sabiti ≈ 33 ms) olduğu görülüyor. Aşmasız en hızlı cevap için R’yi seç; kutupları ve oturma süresini eski durumla karşılaştır.`, [
          `Aşmasız en hızlı: ζ = 1 → R_toplam = 2√(L/C) = ${fmt(lp11.Rc, 1)} Ω → seri direnç ≈ ${fmt(lp11.Rpart, 1)} Ω.`,
          `E24 seçimi: ${lp11.Rsel} Ω → ζ = ${fmt(lp11.z, 3)}. Kutuplar −${fmt(lp11.a, 1)} ± j${fmt(lp11.wd, 1)} s⁻¹ (neredeyse çift kök); aşma e^(−πζ/√(1−ζ²)) ≈ ${fmt(E((-Math.PI * lp11.z) / Math.sqrt(1 - lp11.z ** 2)) * 1e6, 2)}·10⁻⁶, yani ihmal edilebilir.`,
          `Oturma: kritik sönümde %2’ye ≈ 5,8/ω₀ = ${fmt((5.8 / lp11.w0) * 1e3, 0)} ms; eski devrede ≈ 4/|s₁| = ${fmt((4 / -lp.s1) * 1e3, 0)} ms. Yaklaşık ${fmt(4 / -lp.s1 / (5.8 / lp11.w0), 1)} kat hızlanma.`,
          'Gerekçe: R’yi 3,3 kΩ’dan düşürmek α’yı azaltır; baskın kutup −ω₀²/(2α)’dan −ω₀’a doğru sola kayar. ζ < 1’e inilirse kutuplar karmaşık olur ve aşma başlar. Beklenen noktalar: kutup konumu–hız ilişkisi, E24 seçimi, aşma kontrolü.',
        ], `R = ${lp11.Rsel} Ω (ζ ≈ ${fmt(lp11.z, 2)}): oturma ≈ ${fmt((4 / -lp.s1) * 1e3, 0)} ms → ≈ ${fmt((5.8 / lp11.w0) * 1e3, 0)} ms`, {
          verify: [[lp11.Rc, 632.46, 0.001]],
        }),
        Q('hesap', 3, 'Bir ikinci derece sistemin kutupları s = −2 ± j10 s⁻¹. ω₀, ζ, salınım frekansı (Hz), zarf zaman sabiti ve adım cevabının aşmasını bul.', [
          `α = 2 s⁻¹, ω_d = 10 rad/s → ω₀ = √(α² + ω_d²) = √104 = ${fmt(lp12.w0, 3)} rad/s.`,
          `ζ = α/ω₀ = ${fmt(lp12.z, 4)}.`,
          `f_d = 10/2π = ${fmt(10 / (2 * Math.PI), 3)} Hz; zarf e^(−2t), zaman sabiti 1/α = 0,5 s.`,
          `M_p = e^(−απ/ω_d) = e^(−${fmt((2 * Math.PI) / 10, 4)}) = ${fmt(lp12.Mp, 4)} (%${fmt(lp12.Mp * 100, 1)}).`,
        ], `ω₀ ≈ ${fmt(lp12.w0, 2)} rad/s, ζ ≈ ${fmt(lp12.z, 3)}, f_d ≈ ${fmt(10 / (2 * Math.PI), 2)} Hz, aşma ≈ %${fmt(lp12.Mp * 100, 0)}`, {
          verify: [[lp12.Mp, E((-Math.PI * lp12.z) / Math.sqrt(1 - lp12.z ** 2)), 0.001]],
        }),
      ],
    },
  ],
};
