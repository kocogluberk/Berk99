// Anahtarlamalı güç kaynağı entegreleri: LM2575 (tümleşik düşürücü), UC3842/43/44/45 (akım kipli PWM denetleyici),
// TL494 (gerilim kipli PWM denetleyici) ve MC34063A (kapılı osilatörlü dönüştürücü).
//
// Gerçek anahtarlama çözülür: entegre her kabul edilen adımın sonunda (commit) osilatör, mandal ve karşılaştırıcı
// durumlarını günceller; nextStep() bir sonraki anahtarlama anına kalan süreyi verir, benzetim adımı orada biter
// (bkz. Simulation._advanceEvents). Böylece darbe genişliği adım uzunluğuna yuvarlanmaz.
import { stampNumeric, softmin, softmax, clamp } from './util.js';
import { dip } from './digital.js';

const FLOAT = -2;
const DIV = 24; // anahtarlama periyodu başına en az adım
/** x'i [lo, hi] aralığında yumuşak sınırla (Newton için türevlenebilir) */
const slim = (x, lo, hi) => {
  const k = 0.008 * (hi - lo);
  return softmin(softmax(x, lo, k), hi, k);
};
/** Yumuşak doğrultma: x > 0 iken x, değilse 0 */
const sp = (x, k = 0.02) => (x > 40 * k ? x : x < -40 * k ? 0 : k * Math.log1p(Math.exp(x / k)));
const sat = (v, s = 0.2) => Math.tanh(v / s);
const snapI = (I) => (Math.abs(I) < 1e-9 ? 0 : I);
const F = (v, d = 2) => v.toFixed(d).replace('.', ',');

/**
 * Dış CT üzerindeki testere/üçgen dalgayı izler. Eşiğe varışı son eğimden öngörür.
 * o: { ph: 'c' (dolma) | 'd' (boşalma), v, sl (eğim), age (periyot içi süre), T (son periyot) }
 */
const osc0 = () => ({ ph: 'c', v: null, sl: 0, age: 0, T: 0 });
function oscCommit(o, v, dt, lo, hi) {
  const eps = 0.002 * (hi - lo);
  o.age += dt;
  o.sl = o.v == null || !(dt > 0) ? 0 : (v - o.v) / dt;
  o.v = v;
  if (o.ph === 'c' && v >= hi - eps) {
    o.ph = 'd';
    o.sl = 0;
    return 'peak';
  }
  if (o.ph === 'd' && v <= lo + eps) {
    o.ph = 'c';
    o.sl = 0;
    if (o.seen) o.T = o.age;
    o.seen = true;
    o.age = 0;
    return 'valley';
  }
  return null;
}
/** Eşiğe (th) kalan süre; eğim bilinmiyorsa küçük bir yoklama adımı */
function eta(v, sl, th, probe) {
  if (!sl) return probe;
  const t = (th - v) / sl;
  return t > 0 ? Math.max(t, probe / 50) : Infinity;
}
const probeOf = (T) => (T ? Math.max(T, 1e-6) / 400 : 1e-7);
function oscNext(o, lo, hi) {
  const p = probeOf(o.T);
  if (o.v == null) return p;
  // ilk periyot bilinmezken eşiğe kalan sürenin 1/DIV'i kadar ilerle
  const t = eta(o.v, o.sl, o.ph === 'c' ? hi : lo, p);
  return Math.min(t, o.T ? o.T / DIV : Math.max(p, t / DIV));
}

/** Tek kutuplu hata yükselteci: örtük Euler adımıyla çıkış hedefi (kazanç A, birim kazanç bant genişliği GBW) */
function ampTarget(va, err, dt, A, gbw) {
  if (!dt) return A * err;
  const k = 2 * Math.PI * gbw * dt;
  return (va + k * err) / (1 + k / A);
}

/** Beslemeden türetilen gerilim referansı: VCC'den REF ucuna akan akım */
const refI = (vcc, vref, V, imax) => slim((Math.min(V, vcc - 1) - vref) / 0.5, -1e-6, imax);

// ================================================================ LM2575

export const LM2575_V = { ADJ: 1.23, 3.3: 3.3, 5: 5, 12: 12, 15: 15 };
export const LM = { f: 52e3, fmin: 18e3, vsat0: 0.65, rsat: 0.25, ilim: 2.2, dmax: 0.98, iq: 5e-3, istby: 50e-6, vinMin: 4.75, vinMax: 40 };
export const LM_PID = { kp: 1.6, ki: 2600, kd: 4e-4 };
const lmRef = (c) => LM2575_V[c.props.vout] ?? 5;
const lmFast = (c) => c.props.model !== 'sw';

const LM2575 = {
  type: 'lm2575',
  name: 'Anahtarlamalı düşürücü regülatör (LM2575)',
  prefix: 'U',
  category: 'Entegre',
  desc: '52 kHz’lik tümleşik düşürücü (buck) regülatör: 4,75 – 40 V girişten sabit 3,3 / 5 / 12 / 15 V ya da ayarlı (1,23 – 37 V) çıkış, 1 A. Güç transistörü, osilatör ve denetim içindedir; dışarıya yalnız bobin (330 µH), Schottky diyot ve iki kondansatör gerekir. Lineer regülatör gibi ısıya çevirmez: 12 V → 5 V’ta verim ≈ %77 – 80. ON/OFF ucu GND’ye bağlanınca çalışır.',
  // TO-220-5: 1-3-5 önde, 2-4 arkada (0,1" ızgara)
  terminals: [
    { x: -1, z: 0.5, name: 'VIN', pin: 1 },
    { x: -0.5, z: -0.5, name: 'OUT', pin: 2 },
    { x: 0, z: 0.5, name: 'GND', pin: 3 },
    { x: 0.5, z: -0.5, name: 'FB', pin: 4 },
    { x: 1, z: 0.5, name: 'ON/OFF', pin: 5 },
  ],
  nonlinear: true,
  dynamic: true,
  defaults: () => ({ vout: '5', model: 'avg' }),
  schema: [
    { key: 'vout', label: 'Çıkış', kind: 'select', options: [['3.3', '3,3 V (LM2575-3.3)'], ['5', '5 V (LM2575-5.0)'], ['12', '12 V (LM2575-12)'], ['15', '15 V (LM2575-15)'], ['ADJ', 'Ayarlı (LM2575-ADJ)']], rebuild: true },
    { key: 'model', label: 'Benzetim', kind: 'select', options: [['avg', 'Hızlı: ortalama değer (gerçek zamanlı)'], ['sw', 'Ayrıntılı: 52 kHz anahtarlama (yavaş çekim)']] },
  ],
  switching: (c) => c.props.model === 'sw',
  pRated: () => 2.5, // soğutucusuz TO-220: ≈ 65 °C/W, 85 °C ortam payıyla
  initState: () => ({ out: 0, phi: 0, D: 0.03, e1: null, dNow: 0, f: LM.f, i: 0, iPrev: null, di: 0, off: 0 }),
  nextStep(c, st) {
    if (st.off) return Infinity;
    const T = 1 / st.f;
    let t = Math.min(T - st.phi, T / DIV);
    if (st.out) {
      t = Math.min(t, Math.max(st.ton - st.phi, 0));
      if (st.di > 0) t = Math.min(t, Math.max((LM.ilim - st.i) / st.di, T / 2000));
      else t = Math.min(t, T / 200);
    }
    return t;
  },
  stamp(ctx, c, st, e) {
    const [vin, out, gnd, fb, on] = e.nodes;
    if (vin === FLOAT || gnd === FLOAT) return;
    st.floatOn = on === FLOAT || (!!ctx.uses && ctx.uses(on) <= 1);
    st.floatFb = fb === FLOAT || (!!ctx.uses && ctx.uses(fb) <= 1);
    ctx.g(on, gnd, 1 / 200e3);
    const vr = lmRef(c);
    // sabit gerilimli türlerde içteki bölücü (R1 = 1 kΩ); ayarlıda yalnız öngerilim akımı
    ctx.g(fb, gnd, vr > 1.3 ? 1 / (1000 * (vr / 1.23)) : 1 / 25e6);
    const iq = st.off ? LM.istby : LM.iq;
    if (st.off || !lmFast(c)) {
      stampNumeric(ctx, [vin, out, gnd], (v) => {
        const vio = v[0] - v[1];
        // iletimde V_sat ≈ 0,65 V + 0,25 Ω·I; kesimde sızıntı. Çıkış toprağın 1,2 V altına inerse gövde diyotu iletir
        const i = st.out && !st.off ? sp(vio - LM.vsat0) / LM.rsat : vio * 1e-7;
        const sub = sp(v[2] - v[1] - 1.2) / 0.05;
        const q = iq * sat(v[0] - v[2], 0.5);
        return [i + q, -i - sub, sub - q];
      });
      return;
    }
    // ortalama model: OUT, bir periyodun ortalamasıdır; D geri beslemeden bulunur (yakalama diyodu 0,4 V sayılır)
    stampNumeric(ctx, [vin, out, gnd, fb], (v) => {
      const V = v[0] - v[2];
      const err = 1 - (v[3] - v[2]) / vr;
      const D = LM.dmax * slim(0.5 + 300 * err, 0, 1) * sat(sp(V - 3.5), 0.3);
      const vt = D * (V - LM.vsat0 + 0.4) - 0.4;
      const io = slim((vt - (v[1] - v[2])) / LM.rsat, -1e-6, LM.ilim);
      const ii = D * io;
      const q = iq * sat(V, 0.5);
      return [ii + q, -io, io - ii - q, 0];
    });
  },
  commit(c, st, S, dt) {
    const g = S.v(2);
    const vin = S.floating(0) ? 0 : S.v(0) - g;
    const on = S.floating(4) ? 0 : S.v(4) - g;
    st.vin = vin;
    st.off = vin < 3.5 || on > 1.4 ? 1 : 0;
    const vr = lmRef(c);
    const e = 1 - (S.floating(3) ? 0 : S.v(3) - g) / vr;
    if (lmFast(c) || st.off || !dt) {
      if (st.off) Object.assign(st, { out: 0, phi: 0, D: 0.03, e1: null, iPrev: null, di: 0 });
      return;
    }
    const i = st.out ? sp(S.v(0) - S.v(1) - LM.vsat0) / LM.rsat : 0;
    st.di = st.out && st.iPrev != null ? (i - st.iPrev) / dt : 0;
    st.iPrev = st.out ? i : null;
    st.i = i;
    st.phi += dt;
    const T = 1 / st.f;
    const eps = T * 1e-6;
    if (st.out && (st.phi >= st.ton - eps || i >= LM.ilim * 0.998)) {
      st.lim = i >= LM.ilim * 0.998 ? 1 : 0;
      st.dNow = st.phi / T;
      st.out = 0;
      st.iPrev = null;
      st.di = 0;
    }
    if (st.phi >= T - eps) {
      // yeni periyot: hata bir kez örneklenir (çıkış dalgalanması türev terimini bozmasın)
      const de = st.e1 == null ? 0 : (e - st.e1) / T;
      st.e1 = e;
      if (!st.lim || e < 0) st.D = clamp(st.D * (1 + LM_PID.ki * e * T * 0.5), 0.02, LM.dmax);
      if (st.lim && e > 0) st.D = Math.min(st.D, Math.max(st.dNow * 1.5, 0.05));
      const d = clamp(st.D * (1 + LM_PID.kp * e + LM_PID.kd * de), 0, LM.dmax);
      // çıkış %40'tan çok düşükse (kısa devre, kalkış) frekans ≈ 18 kHz'e iner
      st.f = e > 0.4 ? LM.fmin : LM.f;
      st.phi = 0;
      st.ton = d / st.f;
      st.out = d > 0.005 ? 1 : 0;
      if (!st.out) st.dNow = 0;
      st.lim = 0;
    }
  },
  report(c, st, S) {
    const g = S.v(2);
    const vin = S.floating(0) ? 0 : S.v(0) - g;
    const vo = S.v(1) - g;
    const vfb = S.floating(3) ? 0 : S.v(3) - g;
    if (st.off || !lmFast(c)) {
      const i = st.out && !st.off ? sp(vin - vo - LM.vsat0) / LM.rsat : 0;
      return { V: vfb, I: snapI(i), P: i * (vin - vo) + (st.off ? LM.istby : LM.iq) * vin, vin, vfb, duty: st.off ? 0 : st.dNow, fsw: st.off ? 0 : st.f, vsw: vo };
    }
    const vr = lmRef(c);
    const D = LM.dmax * slim(0.5 + 300 * (1 - vfb / vr), 0, 1) * sat(sp(vin - 3.5), 0.3);
    const vt = D * (vin - LM.vsat0 + 0.4) - 0.4;
    const io = slim((vt - vo) / LM.rsat, -1e-6, LM.ilim);
    return { V: vfb, I: snapI(io), P: Math.max(0, D * io * (LM.vsat0 + LM.rsat * io)) + LM.iq * vin, vin, vfb, duty: D, fsw: LM.f, vsw: vo };
  },
  warn(c, st, r) {
    if (r.vin > 40.5) return `${c.label}: giriş ${F(r.vin, 1)} V — LM2575 en fazla 40 V (HV türü 60 V).`;
    if (r.vin > 1 && st.floatOn) return `${c.label}: ON/OFF ucu boşta — çalışması için GND’ye bağla.`;
    if (r.vin > 1 && r.vin < LM.vinMin) return `${c.label}: giriş ${F(r.vin, 1)} V — en az 4,75 V gerekir.`;
    if (r.vin > 5 && !st.off && st.floatFb) return `${c.label}: FB (geri besleme) boşta — çıkış denetimsiz yükselir; çıkış kondansatörünün + ucuna bağla.`;
    if (r.vsw < -1.1) return `${c.label}: OUT ${F(r.vsw, 1)} V — yakalama diyodu yok ya da ters; OUT ile GND arasına Schottky (katot OUT’ta) bağla.`;
    if (r.I > LM.ilim * 0.97) return `${c.label}: akım sınırında (≈ ${F(LM.ilim, 1)} A) — yük fazla ya da çıkış kısa devre.`;
    if (r.P > 1.5) return `${c.label}: ${F(r.P, 1)} W ısı — TO-220’ye soğutucu tak.`;
    return null;
  },
};

// ================================================================ UC384x

export const UC_MODELS = {
  UC3842: { on: 16, off: 10, half: false },
  UC3843: { on: 8.4, off: 7.6, half: false },
  UC3844: { on: 16, off: 10, half: true },
  UC3845: { on: 8.4, off: 7.6, half: true },
};
export const UC = { vref: 5, vfb: 2.5, lo: 1.1, hi: 2.8, idis: 8.3e-3, off: 1.4, gain: 3, vcs: 1, iq: 11e-3, ist: 0.5e-3, A: 1e4, gbw: 1e6, vz: 34 };
const ucM = (c) => UC_MODELS[c.props.model] || UC_MODELS.UC3843;
/** Akım algılama eşiği: (V_COMP − 1,4 V)/3, en çok 1 V */
export const ucVth = (vcomp) => clamp((vcomp - UC.off) / UC.gain, 0, UC.vcs);

const UC384X = {
  type: 'uc3843',
  name: 'Akım kipli PWM denetleyici (UC3843)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Şebeke adaptörlerinin ve yükselticilerin klasik denetleyicisi: her periyotta MOSFET’i açar, ISENSE gerilimi hata yükseltecinin belirlediği tepe değere varınca kapatır (akım kipi, darbe darbe akım sınırı 1 V). Frekans f ≈ 1,72 / (RT·CT). 2,5 V’luk iç referansla VFB’yi karşılaştırır, 1 A tepe akımlı totem kutup çıkışıyla MOSFET kapısını doğrudan sürer. Türler: 3842/3844 16 V’ta, 3843/3845 8,4 V’ta kalkar; 3844/3845’in doluluğu en çok %50’dir.',
  terminals: dip(['COMP', 'VFB', 'ISENSE', 'RT/CT', 'GND', 'OUT', 'VCC', 'VREF']),
  nonlinear: true,
  dynamic: true,
  defaults: () => ({ model: 'UC3843' }),
  schema: [
    { key: 'model', label: 'Model', kind: 'select', options: [['UC3843', 'UC3843 (8,4 V kalkış, %≈100)'], ['UC3842', 'UC3842 (16 V kalkış, %≈100)'], ['UC3845', 'UC3845 (8,4 V kalkış, en çok %50)'], ['UC3844', 'UC3844 (16 V kalkış, en çok %50)']], rebuild: true },
  ],
  pRated: () => 1,
  initState: () => ({ run: 0, out: 0, osc: osc0(), va: 0, ff: 0, dPrev: null, dRate: 0, on: 0, duty: 0 }),
  nextStep(c, st) {
    if (!st.run) return Infinity;
    let t = oscNext(st.osc, UC.lo, UC.hi);
    if (st.out) t = Math.min(t, st.dRate > 0 ? Math.max(st.dPrev / st.dRate, probeOf(st.osc.T) / 20) : probeOf(st.osc.T));
    return t;
  },
  stamp(ctx, c, st, e) {
    const [comp, fb, is, ct, gnd, out, vcc, ref] = e.nodes;
    if (vcc === FLOAT || gnd === FLOAT) return;
    st.noCt = ct === FLOAT || (!!ctx.uses && ctx.uses(ct) <= 1);
    st.noFb = fb === FLOAT || (!!ctx.uses && ctx.uses(fb) <= 1);
    ctx.g(fb, gnd, 1 / 1e7);
    ctx.g(is, gnd, 1 / 1e6);
    ctx.g(ct, gnd, 1 / 1e8);
    ctx.g(ref, gnd, 1 / 1e5);
    const { run, out: hi, va } = st;
    const dis = st.osc.ph === 'd';
    const dt = ctx.dt;
    stampNumeric(ctx, [comp, fb, ct, out, vcc, ref, gnd], (v) => {
      const g = v[6];
      const Vcc = v[4] - g;
      let icc = (run ? UC.iq : UC.ist) * sat(Vcc, 0.5) + sp(Vcc - UC.vz) / 5;
      let iref = 0;
      let icomp;
      let ict = 0;
      let iout;
      if (run) {
        const ir = refI(Vcc, v[5] - g, UC.vref, 0.06);
        iref = -ir;
        icc += ir;
        const vt = slim(ampTarget(va, UC.vfb - (v[1] - g), dt, UC.A, UC.gbw), 0.7, 6);
        const ic = slim((vt - (v[0] - g)) / 150, -6e-3, 1e-3);
        icomp = -ic;
        icc += sp(ic, 1e-5);
        if (dis) ict = UC.idis * sat(v[2] - g, 0.1);
      } else icomp = (v[0] - g) / 5000;
      if (run && hi) {
        const io = Math.tanh((Vcc - 1.3 - (v[3] - g)) / 8);
        iout = -io;
        icc += io;
      } else iout = Math.tanh((v[3] - g) / 8);
      return [icomp, 0, ict, iout, icc, iref, -(icomp + ict + iout + icc + iref)];
    });
  },
  commit(c, st, S, dt) {
    const g = S.v(4);
    const vcc = S.floating(6) ? 0 : S.v(6) - g;
    const m = ucM(c);
    st.vcc = vcc;
    const run = vcc > (st.run ? m.off : m.on) ? 1 : 0;
    if (!run) {
      Object.assign(st, { run: 0, out: 0, va: 0, dPrev: null, dRate: 0, duty: 0, stuck: 0 });
      st.osc = osc0();
      return;
    }
    if (!st.run) {
      st.run = 1;
      return;
    }
    if (!dt) return;
    st.va = clamp(ampTarget(st.va, UC.vfb - (S.floating(1) ? 0 : S.v(1) - g), dt, UC.A, UC.gbw), 0.6, 6.2);
    const vcomp = S.floating(0) ? st.va : S.v(0) - g;
    const vth = ucVth(vcomp);
    st.vcomp = vcomp;
    if (st.out) {
      st.on += dt;
      const d = vth - (S.floating(2) ? 0 : S.v(2) - g);
      st.dRate = st.dPrev == null ? 0 : (st.dPrev - d) / dt;
      st.dPrev = d;
      if (d <= 0.001) st.out = 0;
      st.ilim = d <= 0.001 && vth > 0.99 ? 1 : 0;
    }
    const vct = S.floating(3) ? 0 : S.v(3) - g;
    const ev = oscCommit(st.osc, vct, dt, UC.lo, UC.hi);
    st.stuck = ev ? 0 : (st.stuck || 0) + dt;
    if (ev === 'peak') st.out = 0;
    else if (ev === 'valley') {
      const T = st.osc.T || 0;
      st.ff ^= 1;
      // 3844/3845'te flip-flop her ikinci osilatör darbesini atlar: doluluk iki osilatör periyodunda ölçülür
      if (!m.half || st.ff) {
        if (T) st.duty = clamp(st.on / (m.half ? 2 * T : T), 0, 1);
        st.on = 0;
      }
      st.out = vth > 0.004 && (!m.half || st.ff) ? 1 : 0;
      st.dPrev = null;
      st.dRate = 0;
    }
  },
  report(c, st, S) {
    const g = S.v(4);
    const vcc = S.floating(6) ? 0 : S.v(6) - g;
    const vo = S.v(5) - g;
    const io = st.run && st.out ? Math.tanh((vcc - 1.3 - vo) / 8) : -Math.tanh(vo / 8);
    const f = st.osc.T ? 1 / st.osc.T : 0;
    const P = vcc * (st.run ? UC.iq : UC.ist) + (io > 0 ? (vcc - vo) * io : -vo * io) + (vcc > UC.vz ? ((vcc - UC.vz) / 5) * vcc : 0);
    return { V: vo, I: snapI(io), P: Math.max(0, P), vcc, vcomp: st.vcomp ?? 0, duty: st.duty, fsw: ucM(c).half ? f / 2 : f, run: st.run };
  },
  warn(c, st, r) {
    const n = c.props.model || 'UC3843';
    const m = ucM(c);
    if (r.vcc > 30.5) return `${c.label}: VCC ${F(r.vcc, 1)} V — ${n} en fazla 30 V (içteki 34 V zener ısınır).`;
    if (r.vcc > 1 && !st.run) return `${c.label}: VCC ${F(r.vcc, 1)} V — ${n} ${F(m.on, 1)} V’ta kalkar (düşük gerilim kilidi).`;
    if (st.run && st.noCt) return `${c.label}: RT/CT bağlı değil — VREF ile RT/CT arasına RT, RT/CT ile GND arasına CT koy.`;
    if (st.run && st.stuck > 0.05) return `${c.label}: osilatör çalışmıyor — RT çok küçük ya da CT kısa devre (RT ≥ 1 kΩ olmalı).`;
    if (st.run && st.noFb) return `${c.label}: VFB boşta — çıkış denetimsiz; gerilim bölücüyü VFB’ye bağla.`;
    if (st.ilim) return `${c.label}: darbe darbe akım sınırında (ISENSE = 1 V) — aşırı yük ya da kalkış.`;
    return null;
  },
};

// ================================================================ TL494

export const TL = { vref: 5, lo: 0.05, hi: 3, vrt: 3.5, kdis: 16.5, fbOff: 0.5, dtOff: 0.11, isink: 0.7e-3, isrc: 2e-3, A: 1e4, gbw: 8e5, iq: 7.5e-3, vce0: 0.7, rce: 2, imax: 0.25 };
const tlI = (v) => sp(v - TL.vce0) / TL.rce;

const TL494 = {
  type: 'tl494',
  name: 'PWM denetleyici (TL494)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Eski ATX güç kaynaklarının ve ayarlı laboratuvar kaynaklarının denetleyicisi: ayarlı testere osilatör (f ≈ 1,1 / (RT·CT)), iki hata yükselteci (biri gerilim, biri akım için), ölü zaman denetimi, 5 V referans ve iki adet 200 mA açık uçlu (C ve E ayrı) çıkış transistörü. OUTPUT CTRL ucu GND’de iki çıkış birlikte, REF’te sırayla (push-pull) çalışır. Besleme 7 – 40 V.',
  terminals: dip(['1IN+', '1IN−', 'FEEDBACK', 'DTC', 'CT', 'RT', 'GND', 'C1', 'E1', 'E2', 'C2', 'VCC', 'OUTPUT CTRL', 'REF', '2IN−', '2IN+']),
  nonlinear: true,
  dynamic: true,
  defaults: () => ({}),
  pRated: () => 1,
  initState: () => ({ run: 0, o1: 0, o2: 0, osc: osc0(), va1: 0, va2: 0, ff: 0, irt: 0, thr: 5, on: 0, duty: 0 }),
  nextStep(c, st) {
    if (!st.run) return Infinity;
    const o = st.osc;
    let t = oscNext(o, TL.lo, TL.hi);
    // testere, denetim gerilimini geçince çıkış açılır
    if (o.ph === 'c' && !st.pwm && o.v != null && st.thr > o.v && st.thr < TL.hi) t = Math.min(t, eta(o.v, o.sl, st.thr, probeOf(o.T)));
    return t;
  },
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    const [vcc, gnd] = [n[11], n[6]];
    if (vcc === FLOAT || gnd === FLOAT) return;
    const u = (k) => n[k] === FLOAT || (!!ctx.uses && ctx.uses(n[k]) <= 1);
    st.noOsc = u(4) || u(5);
    st.noDtc = u(3);
    for (const k of [0, 1, 14, 15, 3, 12]) ctx.g(n[k], gnd, 1 / 1e7);
    ctx.g(n[4], gnd, 1 / 1e8);
    ctx.g(n[13], gnd, 1 / 1e5);
    for (const [o, k, m] of [[st.o1, 7, 8], [st.o2, 10, 9]]) {
      if (n[k] === FLOAT || n[m] === FLOAT) continue;
      if (st.run && o) stampNumeric(ctx, [n[k], n[m]], (v) => { const i = tlI(v[0] - v[1]); return [i, -i]; });
      else ctx.g(n[k], n[m], 1e-7);
    }
    const { run, va1, va2 } = st;
    const dt = ctx.dt;
    if (!run) {
      stampNumeric(ctx, [vcc, gnd], (v) => { const i = 2e-3 * sat(v[0] - v[1], 1); return [i, -i]; });
      ctx.g(n[2], gnd, 1e-4);
      return;
    }
    const dis = st.osc.ph === 'd';
    const irt0 = st.irt;
    // [VCC, REF, RT, CT, GND]
    stampNumeric(ctx, [vcc, n[13], n[5], n[4], gnd], (v) => {
      const g = v[4];
      const V = v[0] - g;
      const ir = refI(V, v[1] - g, TL.vref, 0.025);
      const irt = slim((TL.vrt - (v[2] - g)) / 20, 0, 6e-3); // RT ucu ≈ 3,5 V'ta tutulur
      const ic = dis ? 0 : irt * sat(sp(V - 1 - (v[3] - g)), 0.2);
      const id = dis ? TL.kdis * irt0 * sat(v[3] - g, 0.03) : 0;
      const q = TL.iq * sat(V, 1);
      return [ir + irt + ic + q, -ir, -irt, id - ic, -(ir + irt + ic + q) + ir + irt + ic - id];
    });
    // iki hata yükselteci FEEDBACK ucunda diyotlarla VEYA'lanır; uç sabit akımla aşağı çekilir
    stampNumeric(ctx, [n[2], n[0], n[1], n[15], n[14], vcc, gnd], (v) => {
      const a1 = ampTarget(va1, v[1] - v[2], dt, TL.A, TL.gbw);
      const a2 = ampTarget(va2, v[3] - v[4], dt, TL.A, TL.gbw);
      const vm = slim(softmax(slim(a1, -0.2, 4.6), slim(a2, -0.2, 4.6), 0.01), 0, 4.5);
      const v3 = v[0] - v[6];
      const src = slim((vm - v3) / 100, 0, TL.isrc);
      const snk = TL.isink * sat(v3, 0.1);
      return [snk - src, 0, 0, 0, 0, src, -snk];
    });
  },
  commit(c, st, S, dt) {
    const g = S.v(6);
    const V = (t) => (S.floating(t) ? 0 : S.v(t) - g);
    const vcc = V(11);
    const run = vcc > (st.run ? 5.8 : 6.4) ? 1 : 0;
    st.vcc = vcc;
    if (!run) {
      Object.assign(st, { run: 0, o1: 0, o2: 0, pwm: 0, va1: 0, va2: 0, duty: 0 });
      st.osc = osc0();
      return;
    }
    if (!st.run) {
      st.run = 1;
      return;
    }
    if (!dt) return;
    st.va1 = clamp(ampTarget(st.va1, V(0) - V(1), dt, TL.A, TL.gbw), -0.3, 4.7);
    st.va2 = clamp(ampTarget(st.va2, V(15) - V(14), dt, TL.A, TL.gbw), -0.3, 4.7);
    st.irt = slim((TL.vrt - V(5)) / 20, 0, 6e-3);
    const pp = V(12) > 2.4;
    st.pp = pp;
    st.v3 = V(2);
    st.thr = Math.max(st.v3 - TL.fbOff, V(3) + TL.dtOff, TL.lo);
    if (st.pwm) st.on += dt;
    const v = V(4);
    const ev = oscCommit(st.osc, v, dt, TL.lo, TL.hi);
    if (ev === 'valley') {
      if (st.osc.T) st.duty = clamp(st.on / st.osc.T, 0, 1);
      st.on = 0;
      st.ff ^= 1;
    }
    st.pwm = st.osc.ph === 'c' && v >= st.thr - 0.002 && st.thr < TL.hi - 0.01 ? 1 : 0;
    st.o1 = st.pwm && (!pp || !st.ff) ? 1 : 0;
    st.o2 = st.pwm && (!pp || st.ff) ? 1 : 0;
  },
  report(c, st, S) {
    const vcc = S.floating(11) || S.floating(6) ? 0 : S.v(11) - S.v(6);
    const i1 = st.run && st.o1 && !S.floating(7) && !S.floating(8) ? tlI(S.v(7) - S.v(8)) : 0;
    const i2 = st.run && st.o2 && !S.floating(10) && !S.floating(9) ? tlI(S.v(10) - S.v(9)) : 0;
    const f = st.osc.T ? 1 / st.osc.T : 0;
    const P = vcc * TL.iq + i1 * (S.v(7) - S.v(8)) + i2 * (S.v(10) - S.v(9));
    return { V: vcc, I: snapI(i1 + i2), P: Math.max(0, P), i1, i2, vcc, vcomp: st.v3 ?? 0, duty: st.duty, fsw: st.pp ? f / 2 : f, run: st.run };
  },
  warn(c, st, r) {
    if (r.vcc > 40.5) return `${c.label}: VCC ${F(r.vcc, 1)} V — TL494 en fazla 41 V (önerilen 7 – 40 V).`;
    if (r.vcc > 1 && r.vcc < 7) return `${c.label}: VCC ${F(r.vcc, 1)} V — TL494 en az 7 V ister.`;
    if (st.run && st.noOsc) return `${c.label}: RT ya da CT bağlı değil — RT (pin 6) ve CT (pin 5) ile GND arasına direnç ve kondansatör koy.`;
    if (st.run && st.noDtc) return `${c.label}: DTC (ölü zaman) boşta — GND’ye bağla (en çok ≈ %96 doluluk).`;
    if (Math.max(r.i1, r.i2) > TL.imax) return `${c.label}: çıkış transistörü ${Math.round(Math.max(r.i1, r.i2) * 1000)} mA — sınır 250 mA; dışarıya güç transistörü ekle.`;
    return null;
  },
};

// ================================================================ MC34063A

/** CT = 4·10⁻⁵·t_on tasarım bağıntısı ve t_dolma/t_boşalma ≈ 6,5 oranı (0,5 V'luk salınım) */
export const MC = { vref: 1.25, lo: 0.75, hi: 1.25, ich: 20e-6, idis: 130e-6, iboost: 5e-3, vipk: 0.3, vce0: 0.62, rce: 0.38, vce1: 0.25, iq: 2.5e-3, imax: 1.5 };

const MC34063 = {
  type: 'mc34063',
  name: 'DC-DC dönüştürücü (MC34063A)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Düşürücü, yükseltici ve ters çeviren dönüştürücü kurulabilen ucuz tümleşik devre: 1,25 V referans, karşılaştırıcı, kapılı osilatör ve 1,5 A’lik Darlington anahtar. Geri besleme 1,25 V’un altındaysa anahtar her osilatör darbesinde açılır, üstündeyse darbe atlanır. VCC–IPK arasındaki direnç tepe akımı sınırlar: Ipk = 0,3 V / RSC. Besleme 3 – 40 V, CT = 4·10⁻⁵·t_on.',
  terminals: dip(['SWC', 'SWE', 'CT', 'GND', 'FB', 'VCC', 'IPK', 'DRC']),
  nonlinear: true,
  dynamic: true,
  defaults: () => ({}),
  pRated: () => 1.25,
  initState: () => ({ run: 0, out: 0, trip: 0, osc: osc0(), on: 0, duty: 0, sPrev: null, sRate: 0 }),
  nextStep(c, st) {
    if (!st.run) return Infinity;
    const p = probeOf(st.osc.T);
    let t = oscNext(st.osc, MC.lo, MC.hi);
    if (st.trip) t = Math.min(t, p);
    else if (st.out) t = Math.min(t, st.sRate > 0 ? Math.max((MC.vipk - st.sPrev) / st.sRate, p / 20) : p);
    return t;
  },
  stamp(ctx, c, st, e) {
    const [swc, swe, ct, gnd, fb, vcc, ipk, drc] = e.nodes;
    if (vcc === FLOAT || gnd === FLOAT) return;
    const u = (k) => k === FLOAT || (!!ctx.uses && ctx.uses(k) <= 1);
    st.noCt = u(ct);
    st.noFb = u(fb);
    st.noIpk = u(ipk);
    st.noDrc = u(drc);
    ctx.g(fb, gnd, 1 / 3e7);
    ctx.g(ct, gnd, 1 / 1e8);
    ctx.g(ipk, vcc, 1 / 1e5);
    const { run, trip: boost } = st;
    const dis = st.osc.ph === 'd';
    if (run && st.out && !st.noDrc) {
      stampNumeric(ctx, [swc, swe, drc], (v) => {
        const id = slim((v[2] - v[1] - 1.3) / 60, 0, 0.1); // sürücü transistörü
        const i = sp(v[0] - v[1] - (id > 0.004 ? MC.vce1 : MC.vce0) ) / MC.rce;
        return [i, -i - id, id];
      });
    } else ctx.g(swc, swe, 1e-7);
    stampNumeric(ctx, [vcc, ct, gnd], (v) => {
      const V = v[0] - v[2];
      const vc = v[1] - v[2];
      const q = (run ? MC.iq : 1e-4) * sat(V, 1);
      // tepe akımı aşılınca CT hızla (≈ 5 mA) üst eşiğe çekilir, normal boşalma süresi korunur
      const ic = !run ? 0 : dis ? -MC.idis * sat(vc, 0.05) : (MC.ich + (boost ? MC.iboost * sat(sp(MC.hi + 0.02 - vc, 0.003), 0.03) : 0)) * sat(sp(V - 1 - vc), 0.2);
      const isrc = Math.max(ic, 0);
      return [q + isrc, -ic, ic - q - isrc];
    });
  },
  commit(c, st, S, dt) {
    const g = S.v(3);
    const V = (t) => (S.floating(t) ? 0 : S.v(t) - g);
    const vcc = V(5);
    st.vcc = vcc;
    const run = vcc > (st.run ? 2.5 : 2.8) ? 1 : 0;
    if (!run) {
      Object.assign(st, { run: 0, out: 0, trip: 0, duty: 0, sPrev: null, sRate: 0 });
      st.osc = osc0();
      return;
    }
    if (!st.run) {
      st.run = 1;
      return;
    }
    if (!dt) return;
    const vs = st.noIpk ? 0 : vcc - V(6);
    const ev = oscCommit(st.osc, V(2), dt, MC.lo, MC.hi);
    if (st.out) {
      st.on += dt;
      st.sRate = st.sPrev == null ? 0 : (vs - st.sPrev) / dt;
      st.sPrev = vs;
      if (!st.trip && vs >= MC.vipk * 0.997 && st.osc.ph === 'c') {
        st.trip = 1;
        st.osc.sl = 0; // CT'nin eğimi değişti
      }
    }
    if (ev === 'peak') st.trip = 0;
    if (ev === 'valley') {
      if (st.osc.T) st.duty = 0.8 * st.duty + 0.2 * clamp(st.on / st.osc.T, 0, 1);
      st.on = 0;
    }
    const was = st.out;
    if (st.osc.ph === 'd') st.out = 0;
    else if (V(4) < MC.vref) st.out = 1; // mandal: açıldıysa dolma bitene kadar kapanmaz
    if (st.out !== was || !st.out) {
      st.sPrev = null;
      st.sRate = 0;
    }
  },
  report(c, st, S) {
    const vcc = S.floating(5) || S.floating(3) ? 0 : S.v(5) - S.v(3);
    const vce = S.v(0) - S.v(1);
    const id = st.run && st.out && !st.noDrc ? slim((S.v(7) - S.v(1) - 1.3) / 60, 0, 0.1) : 0;
    const i = st.run && st.out && !st.noDrc ? sp(vce - (id > 0.004 ? MC.vce1 : MC.vce0)) / MC.rce : 0;
    return { V: vce, I: snapI(i), P: Math.max(0, i * vce + id * (S.v(7) - S.v(1)) + vcc * MC.iq), vcc, vfb: S.floating(4) ? 0 : S.v(4) - S.v(3), duty: st.duty, fsw: st.osc.T ? 1 / st.osc.T : 0, run: st.run };
  },
  warn(c, st, r) {
    if (r.vcc > 40.5) return `${c.label}: VCC ${F(r.vcc, 1)} V — MC34063A en fazla 40 V.`;
    if (r.vcc > 0.5 && r.vcc < 3) return `${c.label}: VCC ${F(r.vcc, 1)} V — en az 3 V gerekir.`;
    if (st.run && st.noCt) return `${c.label}: CT bağlı değil — pin 3 ile GND arasına zamanlama kondansatörü koy.`;
    if (st.run && st.noDrc) return `${c.label}: DRC (sürücü kollektörü, pin 8) boşta — SWC’ye ya da bir dirençle beslemeye bağla.`;
    if (st.run && st.noFb) return `${c.label}: FB boşta — çıkış denetimsiz; gerilim bölücüyü pin 5’e bağla.`;
    if (r.I > MC.imax) return `${c.label}: anahtar akımı ${F(r.I, 1)} A — sınır 1,5 A; RSC’yi büyüt (Ipk = 0,3 V / RSC).`;
    if (st.run && st.noIpk) return `${c.label}: IPK boşta — akım sınırı yok; VCC ile IPK arasına RSC koy.`;
    return null;
  },
};

export const PARTS = [LM2575, UC384X, TL494, MC34063];

// ---------------------------------------------------------------- temel bilgi kartları

const S = (specs, pins, principle, usage, cautions) => ({ specs, pins, principle, usage, cautions });
const LAYOUT = 'Hızlı akım çevresini (anahtar – diyot – giriş kondansatörü) kısa ve geniş tut; geri besleme yolunu bobinden uzak geçir.';

export const SHEETS = {
  lm2575: S(
    [['Giriş (VIN)', '4,75 – 40 V (HV türü 60 V)'], ['Çıkış', '3,3 / 5 / 12 / 15 V sabit ya da 1,23 – 37 V ayarlı'], ['Yük akımı', '1 A'], ['Anahtarlama', '52 kHz (sabit, içeride)'], ['Doyum gerilimi', '≈ 0,9 V @ 1 A'], ['Kapalıyken çektiği', '≈ 50 µA (ON/OFF = HIGH)'], ['Kılıf', 'TO-220-5']],
    { VIN: 'Giriş gerilimi; dibine 100 µF giriş kondansatörü (pin 1)', OUT: 'İç güç transistörünün çıkışı (anahtar düğümü) — bobin ve yakalama diyodu buraya (pin 2)', GND: 'Toprak, soğutma sekmesine bağlı (pin 3)', FB: 'Geri besleme: sabit türde doğrudan çıkışa, ayarlı türde bölücüye (pin 4)', 'ON/OFF': 'LOW = çalış, HIGH (> 1,4 V) = kapat; kullanılmıyorsa GND (pin 5)' },
    'İçteki NPN güç transistörü girişi 52 kHz ile açıp kapatır. Transistör açıkken bobin akımı artar ve enerji depolar; kapanınca akım yakalama diyodundan döner. Hata yükselteci FB’yi 1,23 V’luk referansla karşılaştırıp açık kalma süresini ayarlar. Transistör ya tam açık ya kapalı olduğu için lineer regülatör gibi (Vg − Vç)·I kadar ısı üretmez.',
    ['12 / 24 V’tan 5 V besleme (Arduino, röle kartı)', 'Araç ve pano elektroniği', 'Lineer regülatörün fazla ısındığı her yer'],
    ['Diyot Schottky (1N5819, 1N5822) ya da çok hızlı olmalı; 1N4007 çok yavaştır.', 'Çıkış kondansatörü düşük ESR’li olsun; dalgalanmayı ESR belirler.', LAYOUT],
  ),
  uc3843: S(
    [['Besleme (VCC)', 'kalkış 8,4 V / kapanış 7,6 V (3842, 3844: 16 / 10 V), en çok 30 V'], ['Denetim', 'akım kipi, sabit frekans (500 kHz’e kadar)'], ['Osilatör', 'f ≈ 1,72 / (RT·CT), RT > 5 kΩ'], ['Referans', '5 V (VREF), hata yükselteci 2,5 V'], ['Çıkış', '±1 A tepe, totem kutup'], ['En büyük doluluk', '≈ %100 (3844, 3845: %50)'], ['Kılıf', 'DIP-8, SOIC-8']],
    { COMP: 'Hata yükselteci çıkışı — dengeleme (kompanzasyon) RC’si VFB’ye (pin 1)', VFB: 'Hata yükselteci eviren girişi; çıkış bölücüsü, 2,5 V’a oturur (pin 2)', ISENSE: 'Akım algılama: kaynak direncinin gerilimi, en çok 1 V (pin 3)', 'RT/CT': 'Osilatör: RT VREF’e, CT GND’ye (pin 4)', GND: 'Toprak (pin 5)', OUT: 'MOSFET kapı çıkışı, 10 – 22 Ω seri dirençle (pin 6)', VCC: 'Besleme; dibine 100 nF + 10 – 100 µF (pin 7)', VREF: '5 V referans çıkışı, 100 nF ile GND’ye (pin 8)' },
    'Osilatör her periyodun başında bir mandalı kurar, çıkış HIGH olur ve MOSFET açılır. Bobin akımı artarken kaynak direncindeki gerilim de artar; ISENSE eşiği (V_COMP − 1,4 V)/3 aşılınca mandal silinir ve MOSFET kapanır. Hata yükselteci çıkış gerilimini değil, periyot başına tepe akımını ayarlamış olur. 3844/3845’te bir flip-flop her ikinci darbeyi atlar.',
    ['Şebeke adaptörleri (flyback)', 'Yükseltici (boost) dönüştürücü', 'LED sürücü, akü şarj cihazı'],
    ['Doluluk %50’yi aşıyorsa eğim dengelemesi gerekir, yoksa alt harmonik salınım başlar.', 'ISENSE’e küçük bir RC süzgeç (1 kΩ + 470 pF) koy: açılış sivrisi erken kapatmasın.', LAYOUT],
  ),
  tl494: S(
    [['Besleme (VCC)', '7 – 40 V'], ['Denetim', 'gerilim kipi, sabit frekans'], ['Osilatör', 'f ≈ 1,1 / (RT·CT), 1 – 300 kHz'], ['Referans', '5 V, 10 mA'], ['Hata yükselteci', '2 adet (gerilim ve akım için)'], ['Çıkış', '2 × 200 mA, C ve E ayrı'], ['Kılıf', 'DIP-16, SOIC-16']],
    { '1IN+': '1. hata yükselteci, evirmeyen giriş (pin 1)', '1IN−': '1. hata yükselteci, eviren giriş (pin 2)', FEEDBACK: 'İki yükseltecin ortak çıkışı / PWM girişi; yükselince doluluk azalır (pin 3)', DTC: 'Ölü zaman denetimi: 0 V en çok doluluk, ≈ 3 V sıfır (pin 4)', CT: 'Zamanlama kondansatörü (pin 5)', RT: 'Zamanlama direnci (pin 6)', GND: 'Toprak (pin 7)', C1: '1. çıkış transistörü kollektörü (pin 8)', E1: '1. çıkış transistörü emetörü (pin 9)', E2: '2. çıkış transistörü emetörü (pin 10)', C2: '2. çıkış transistörü kollektörü (pin 11)', VCC: 'Besleme (pin 12)', 'OUTPUT CTRL': 'GND: çıkışlar birlikte, REF: sırayla (push-pull) (pin 13)', REF: '5 V referans çıkışı (pin 14)', '2IN−': '2. hata yükselteci, eviren giriş; kullanılmıyorsa REF’e (pin 15)', '2IN+': '2. hata yükselteci, evirmeyen giriş; kullanılmıyorsa GND’ye (pin 16)' },
    'RT’nin belirlediği sabit akım CT’yi 0’dan 3 V’a doldurur, sonra hızla boşaltır: testere dalga. Testere, FEEDBACK gerilimini ve ölü zaman gerilimini geçtiği sürece çıkış transistörü iletir. Çıkış gerilimi yükselirse hata yükselteci FEEDBACK’i yükseltir, testere onu daha geç geçer ve doluluk azalır. Çıkış transistörlerinin iki ucu da serbesttir: kollektörden (kapı aşağı çekilir) ya da emetörden alınabilir.',
    ['ATX bilgisayar güç kaynağı', 'Ayarlı laboratuvar kaynağı (gerilim + akım denetimi)', 'Push-pull evirici, 12 V → 220 V'],
    ['Kullanılmayan yükselteci boşta bırakma: + ucu GND’ye, − ucu REF’e.', 'DTC boşta kalmasın; RC ile GND’ye bağlarsan yumuşak kalkış olur.', LAYOUT],
  ),
  mc34063: S(
    [['Besleme (VCC)', '3 – 40 V'], ['Düzen', 'düşürücü, yükseltici, ters çeviren'], ['Anahtar', '1,5 A tepe (Darlington)'], ['Osilatör', '100 Hz – 100 kHz; CT = 4·10⁻⁵·t_açık'], ['Referans', '1,25 V, ±%2'], ['Akım sınırı', 'Ipk = 0,3 V / RSC'], ['Kılıf', 'DIP-8, SOIC-8']],
    { SWC: 'Anahtar transistörünün kollektörü (pin 1)', SWE: 'Anahtar transistörünün emetörü (pin 2)', CT: 'Zamanlama kondansatörü (pin 3)', GND: 'Toprak; ters çeviren düzende −Vçıkış’a (pin 4)', FB: 'Karşılaştırıcı girişi: 1,25 V’a oturan bölücü ucu (pin 5)', VCC: 'Besleme (pin 6)', IPK: 'Tepe akımı algılama: VCC ile arasına RSC (pin 7)', DRC: 'Sürücü transistörünün kollektörü; SWC’ye ya da dirençle beslemeye (pin 8)' },
    'CT küçük bir sabit akımla dolar, yaklaşık altı kat büyük akımla boşalır. CT dolarken ve FB 1,25 V’un altındayken anahtar açılır; CT boşalırken anahtar hep kapalıdır. Çıkış yeterliyse darbe tümüyle atlanır. RSC üzerindeki gerilim 0,3 V’a varınca CT hızla doldurulur ve darbe erken biter: akım sınırı böyle çalışır.',
    ['5 V’tan ±12 V op-amp beslemesi', '12 V’tan 5 V ya da 24 V, düşük güç', 'Araç şarj cihazı (eski tip)'],
    ['Darlington anahtarda ≈ 1 V kaybolur: düşük girişte verim %60’lara iner.', 'Darbe atladığı için çıkış dalgalanması büyüktür; hassas devrede ek LC süzgeç koy.', 'RSC en az 0,2 Ω: anahtar akımı 1,5 A’i aşmasın.'],
  ),
};

export const PRICES = { lm2575: 45, uc3843: 15, tl494: 15, mc34063: 12 };

export const EN = {
  lm2575: 'Step-down switching regulator (LM2575)',
  uc3843: 'Current-mode PWM controller (UC3843)',
  tl494: 'PWM controller (TL494)',
  mc34063: 'DC-DC converter controller (MC34063A)',
};

export const GLYPHS = { lm2575: '⤵️', uc3843: '⎍', tl494: '🎛️', mc34063: '🔀' };
