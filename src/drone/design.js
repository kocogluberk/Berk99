// Drone tasarım hesapları (saf): pervane–motor–pil denge noktası, itki/ağırlık, askı gazı,
// akımlar, uçuş süresi, verim, en yüksek hız, ısınma ve uyarılar.
// Birimler: SI (N, m, s, A, V, W); arayüzde g, mAh, dk, km/sa gösterilir.
import {
  FRAMES,
  MOTORS,
  PROPS,
  ESCS,
  BATTERIES,
  FCS,
  EXTRAS,
} from "./catalog.js";

export const RHO = 1.225; // kg/m³ deniz seviyesi
export const G = 9.81;
const IN = 0.0254;
const TAU = Math.PI * 2;

/**
 * Pervane katsayıları (statik): itki Ct ve güç Cp (T = Ct·ρ·n²·D⁴, P = Cp·ρ·n³·D⁵, n dev/s).
 * Adım/çap oranı ve kanat sayısından ampirik (UIUC statik ölçümlerine yakın).
 */
export function propCoeffs(p) {
  const pd = p.pitch / p.d;
  const bk = p.blades / 2;
  const ct = 0.125 * Math.pow(pd / 0.5, 0.45) * Math.pow(bk, 0.55);
  const cp = 0.045 * Math.pow(pd / 0.5, 1.3) * Math.pow(bk, 0.75);
  return { ct, cp, cq: cp / TAU };
}

/** Hücre başına açık devre gerilimi (V), şarj durumu 0..1. */
export function cellOCV(soc, chem = "lipo") {
  const pts =
    chem === "liion"
      ? [
          [0, 3.0],
          [0.05, 3.25],
          [0.1, 3.4],
          [0.2, 3.52],
          [0.4, 3.65],
          [0.6, 3.8],
          [0.8, 3.98],
          [1, 4.2],
        ]
      : [
          [0, 3.3],
          [0.05, 3.5],
          [0.1, 3.6],
          [0.2, 3.7],
          [0.4, 3.78],
          [0.6, 3.87],
          [0.8, 4.0],
          [1, 4.2],
        ];
  const s = Math.max(0, Math.min(1, soc));
  for (let i = 1; i < pts.length; i++)
    if (s <= pts[i][0]) {
      const [a, va] = pts[i - 1];
      const [b, vb] = pts[i];
      return va + ((vb - va) * (s - a)) / (b - a);
    }
  return 4.2;
}

/**
 * Bir motor + pervane, verilen etkin gerilimde (duty × Vbat) denge: ω (rad/s), akım, itki, güç.
 * Motor: I = (V − ω/Kv)/Rm, tork Kt·(I − I0) = Q_pervane(ω). ω bisection ile.
 */
export function motorPoint(m, p, Veff, duct = 1) {
  const kvr = (m.kv * TAU) / 60; // rad/s/V
  const kt = 1 / kvr;
  const D = p.d * IN;
  const { ct, cq } = propCoeffs(p);
  const Q = (w) => cq * RHO * (w / TAU) ** 2 * D ** 5;
  const f = (w) => kt * ((Veff - w / kvr) / m.rm - m.i0) - Q(w);
  let lo = 0;
  let hi = Math.max(0, Veff * kvr);
  if (Veff <= 0 || f(0) <= 0)
    return { w: 0, rpm: 0, I: 0, T: 0, Pin: 0, Pmech: 0, eta: 0, Q: 0 };
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0) lo = mid;
    else hi = mid;
  }
  const w = (lo + hi) / 2;
  const n = w / TAU;
  const I = (Veff - w / kvr) / m.rm;
  const T = ct * duct * RHO * n * n * D ** 4;
  const Pmech = Q(w) * w;
  const Pin = Veff * I;
  return {
    w,
    rpm: (w * 60) / TAU,
    I,
    T,
    Pin,
    Pmech,
    eta: Pin > 0 ? Pmech / Pin : 0,
    Q: Q(w),
  };
}

/** Seçimden parça nesneleri (geçersiz anahtarda ilk kayıt). */
export function parts(sel) {
  const pick = (tbl, k) => tbl[k] || Object.values(tbl)[0];
  return {
    frame: pick(FRAMES, sel.frame),
    motor: pick(MOTORS, sel.motor),
    prop: pick(PROPS, sel.prop),
    esc: pick(ESCS, sel.esc),
    battery: pick(BATTERIES, sel.battery),
    fc: pick(FCS, sel.fc),
    extras: (sel.extras || []).map((k) => EXTRAS[k]).filter(Boolean),
  };
}

/** Ağırlık dökümü (g). */
export function weights(sel) {
  const P = parts(sel);
  const n = P.frame.arms;
  const escW = P.esc.kind === "single" ? P.esc.weight * n : P.esc.weight;
  const items = [
    ["Gövde", P.frame.weight],
    ["Motorlar", P.motor.weight * n],
    ["Pervaneler", P.prop.weight * n],
    ["ESC", escW],
    ["Uçuş kartı", P.fc.weight],
    ["Pil", P.battery.weight],
    ["Ekipman", P.extras.reduce((s, e) => s + e.weight, 0)],
    ["Yük", +sel.payload || 0],
  ];
  const sub = items.reduce((s, [, w]) => s + w, 0);
  items.push(["Kablo, vida, bant", Math.round(sub * 0.05 * 10) / 10]);
  const total = items.reduce((s, [, w]) => s + w, 0);
  return { items, total };
}

/** Ekipmanın gövdedeki yeri: x ileri (yarıçap R'nin oranı), z yukarı (mm). */
const EXTRA_POS = {
  rx: [-0.3, 5],
  gps: [-0.35, 30],
  camw: [0.3, 5],
  cama: [0.35, 5],
  o3: [-0.1, 10],
  hd: [0.15, 35],
  gimbal: [0.3, -40],
  lidar: [0, -8],
  tof: [0.42, 0],
};

/** Pilin varsayılan yeri: büyük gövdede altta, diğerlerinde üstte. */
export const defaultBatPos = (sel) => (parts(sel).frame.wheelbase >= 400 ? "bottom" : "top");

/**
 * Ağırlık merkezi ve askıda motor yükleri.
 * sel.batPos: 'top' | 'bottom', sel.batShift: pilin ileri kayması (mm, + ön).
 * Dönüş: { x, z (mm; x + ön, z + yukarı), loads: [motor başına askı payı, 1 = eşit], maxLoad, front (ön motorların payı) }
 */
export function balance(sel) {
  const P = parts(sel);
  const W = weights(sel);
  const n = P.frame.arms;
  const R = P.frame.wheelbase / 2;
  const pos = new Map([
    ["Gövde", [0, 0]],
    ["Motorlar", [0, 12]],
    ["Pervaneler", [0, 22]],
    ["ESC", [0, 6]],
    ["Uçuş kartı", [0, 12]],
    ["Yük", [0, -50]],
    ["Kablo, vida, bant", [0, 0]],
  ]);
  const top = (sel.batPos || defaultBatPos(sel)) !== "bottom";
  const th = 2.2 * Math.cbrt(P.battery.weight);
  pos.set("Pil", [+sel.batShift || 0, top ? 14 + th : -(10 + th)]);
  let ex = 0;
  let ez = 0;
  let ew = 0;
  for (const k of sel.extras || []) {
    const e = EXTRAS[k];
    const [fx, z] = EXTRA_POS[k] || [0, 0];
    if (!e) continue;
    ex += e.weight * fx * R;
    ez += e.weight * z;
    ew += e.weight;
  }
  pos.set("Ekipman", ew ? [ex / ew, ez / ew] : [0, 0]);
  let mx = 0;
  let mz = 0;
  const items = W.items.map(([name, w]) => {
    const [x, z] = pos.get(name) || [0, 0];
    mx += w * x;
    mz += w * z;
    return [name, w, x, z];
  });
  const x = mx / W.total;
  const z = mz / W.total;
  // en küçük normlu itki dağılımı: Σf = 1, Σf·xi = x (yunuslama dengesi), yuvarlanma simetrik
  const xs = Array.from({ length: n }, (_, i) => R * Math.cos((n === 4 ? Math.PI / 4 : Math.PI / 6) + (i * 2 * Math.PI) / n));
  const sxx = xs.reduce((s, v) => s + v * v, 0);
  const loads = xs.map((xi) => (1 / n + (x * xi) / sxx) * n);
  const front = xs.reduce((s, xi, i) => s + (xi > 1e-9 ? loads[i] / n : Math.abs(xi) <= 1e-9 ? loads[i] / n / 2 : 0), 0);
  return { x, z, items, loads, maxLoad: Math.max(...loads), front, top };
}

/**
 * Tüm tasarım: N motor aynı gazla. Pil iç direnciyle sarkma, ESC'de duty → pil akımı = duty·I_motor.
 * throttle 0..1 → { V, Ibat, motor{...}, thrust (N toplam) }
 */
export function operatingPoint(sel, throttle, soc = 0.85) {
  const P = parts(sel);
  const n = P.frame.arms;
  const b = P.battery;
  const Voc = cellOCV(soc, b.chem) * b.cells;
  const Rp = b.rcell * b.cells + 0.004; // paket + kablo
  const avi = 0.35 + (P.extras.length ? 0.25 : 0); // aviyonik
  const at = (V) => {
    const mp = motorPoint(P.motor, P.prop, throttle * V * 0.985, P.frame.duct || 1); // ESC kaybı ~%1,5
    return { mp, Ibat: n * mp.I * throttle + avi };
  };
  // V = Voc − Ibat(V)·Rp: sağ taraf V ile artar, fark azalan → bisection (sabit nokta yinelemesi salınır)
  let lo = 0.5 * Voc;
  let hi = Voc;
  if (Voc - at(lo).Ibat * Rp <= lo) hi = lo;
  else
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (Voc - at(mid).Ibat * Rp > mid) lo = mid;
      else hi = mid;
    }
  const V = (lo + hi) / 2;
  const { mp, Ibat } = at(V);
  return { V, Voc, Ibat, motor: mp, thrust: n * mp.T, throttle };
}

/** Verilen toplam itkiyi (N) sağlayan gaz (bisection; erişilemezse 1). */
export function throttleFor(sel, thrustN, soc = 0.85) {
  if (operatingPoint(sel, 1, soc).thrust < thrustN) return 1;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (operatingPoint(sel, mid, soc).thrust < thrustN) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Tasarım raporu: ağırlık, itki, T/W, askı, uçuş süresi, akımlar, verim, hız, ısınma, uyarılar, eğriler.
 */
export function analyze(sel) {
  const P = parts(sel);
  const n = P.frame.arms;
  const W = weights(sel);
  const mass = W.total / 1000;
  const weightN = mass * G;
  const full = operatingPoint(sel, 1);
  const hoverThr = throttleFor(sel, weightN);
  const hover = operatingPoint(sel, hoverThr);
  // agresif uçuş: ortalama 1,9 kat askı itkisi (ivmelenme, tırmanma, keskin dönüş karışımı)
  const aggThr = throttleFor(sel, Math.min(full.thrust, weightN * 1.9));
  const agg = operatingPoint(sel, aggThr, 0.6);
  const capAh = P.battery.mah / 1000;
  const usable = P.battery.chem === "liion" ? 0.85 : 0.8;
  // %80 (Li-ion %85) kullanılabilir kapasite, ×0,9 rüzgâr/manevra/soğuk kaybı
  const tHover = ((capAh * usable) / hover.Ibat) * 60 * 0.9;
  const tAgg = ((capAh * usable) / agg.Ibat) * 60 * 0.9;
  const tw = full.thrust / weightN;
  // en yüksek yatay hız: sürükleme = itkinin yatay bileşeni, pervane adım hızıyla sınırlı
  const Fh = Math.sqrt(Math.max(0, full.thrust ** 2 - weightN ** 2));
  const vDrag = Math.sqrt((2 * Fh) / (RHO * P.frame.cda));
  const vPitch = (full.motor.rpm / 60) * P.prop.pitch * IN * 0.9;
  const vmax = Math.min(vDrag, vPitch);
  const D = P.prop.d * IN;
  const tipMach = (Math.PI * D * (full.motor.rpm / 60)) / 343;
  const heatFull = full.motor.I ** 2 * P.motor.rm; // bakır kaybı (W, motor başına)
  const heatHover = hover.motor.I ** 2 * P.motor.rm;
  const cLoad = full.Ibat / capAh;
  const effHover =
    hover.motor.T > 0
      ? ((hover.motor.T / G) * 1000) / (hover.motor.Pin || 1)
      : 0; // g/W
  const price =
    (P.frame.price || 0) +
    (P.motor.price || 0) * n +
    (P.prop.price || 0) * Math.ceil(n / 4) * 2 +
    (P.esc.kind === "single" ? P.esc.price * n : P.esc.price) +
    P.battery.price +
    P.fc.price +
    P.extras.reduce((s, e) => s + (e.price || 0), 0);
  // uyarılar
  const warn = [];
  const add = (level, text) => warn.push({ level, text });
  if (P.prop.d > P.frame.maxProp + 1e-6)
    add(
      "err",
      `Pervane (${P.prop.d}") gövdeye sığmıyor: en fazla ${P.frame.maxProp}" — pervaneler birbirine ya da gövdeye çarpar.`,
    );
  if (P.frame.maxProp - P.prop.d > 1.5)
    add(
      "info",
      `Pervane gövdeye göre küçük (${P.prop.d}" / ${P.frame.maxProp}"): daha büyük pervane daha verimli olur.`,
    );
  if (tw < 1.05)
    add("err", `İtki/ağırlık ${tw.toFixed(2)}: drone yerden kalkamaz.`);
  else if (tw < 2)
    add(
      "err",
      `İtki/ağırlık ${tw.toFixed(2)} < 2: zor kontrol edilir, rüzgârda tutunamaz (en az 2, tercihen 3+).`,
    );
  else if (tw > 13)
    add(
      "warn",
      `İtki/ağırlık ${tw.toFixed(1)} çok yüksek: gaz çok hassas, askı gazı düşük — daha düşük KV ya da daha az hücre düşün.`,
    );
  if (hoverThr > 0.7)
    add(
      "err",
      `Askı gazı %${Math.round(hoverThr * 100)}: manevra payı yok (en fazla %50–60 olmalı).`,
    );
  else if (hoverThr > 0.55)
    add(
      "warn",
      `Askı gazı %${Math.round(hoverThr * 100)}: biraz yüksek, manevra payı az.`,
    );
  if (full.motor.I > P.esc.amps)
    add(
      "err",
      `Tam gazda motor akımı ${full.motor.I.toFixed(1)} A > ESC ${P.esc.amps} A: ESC yanabilir.`,
    );
  else if (full.motor.I > P.esc.amps * 0.85)
    add(
      "warn",
      `ESC payı az: tam gazda ${full.motor.I.toFixed(1)} A / ${P.esc.amps} A.`,
    );
  if (full.motor.I > P.motor.imax)
    add(
      "err",
      `Motor akımı ${full.motor.I.toFixed(1)} A > motorun sınırı ${P.motor.imax} A: sargılar aşırı ısınır.`,
    );
  if (
    P.battery.chem === "liion" &&
    cLoad > P.battery.c &&
    cLoad <= P.battery.c * 2
  )
    add(
      "warn",
      `Li-ion pil tam gazda ${cLoad.toFixed(0)}C çeker (sınır ${P.battery.c}C): uzun menzil için doğru seçim ama tam gazı kısa tut ya da gaz sınırı (%70) koy.`,
    );
  else if (cLoad > P.battery.c * 1.3)
    add(
      "err",
      `Pil yükü ${cLoad.toFixed(0)}C > pilin ${P.battery.c}C değeri: gerilim çöker, pil şişer.`,
    );
  else if (cLoad > P.battery.c)
    add(
      "warn",
      `Tam gazda pil ${cLoad.toFixed(0)}C çeker (${P.battery.c}C): yalnızca kısa patlamalarda kabul edilir.`,
    );
  else if (cLoad > P.battery.c * 0.8)
    add("warn", `Pil C yükü yüksek: ${cLoad.toFixed(0)}C / ${P.battery.c}C.`);
  if (P.battery.cells < P.motor.cells[0] || P.battery.cells > P.motor.cells[1])
    add(
      P.battery.cells > P.motor.cells[1] ? "err" : "warn",
      `${P.motor.name} ${P.motor.cells[0]}–${P.motor.cells[1]}S için; pil ${P.battery.cells}S.`,
    );
  if (P.battery.cells < P.esc.cells[0] || P.battery.cells > P.esc.cells[1])
    add(
      "err",
      `ESC ${P.esc.cells[0]}–${P.esc.cells[1]}S destekler; pil ${P.battery.cells}S.`,
    );
  if (P.esc.kind === "aio" && P.fc !== FCS.f4aio)
    add("warn", "AIO ESC seçili ama uçuş kartı AIO değil: ayrı ESC gerekir.");
  if (tipMach > 0.6)
    add(
      "warn",
      `Pervane uç hızı Mach ${tipMach.toFixed(2)}: verim düşer, gürültü artar (KV × gerilim × çap fazla).`,
    );
  if (heatFull > 2.5 * P.motor.weight)
    add(
      "warn",
      `Motor tam gazda ${heatFull.toFixed(0)} W bakır kaybı: uzun tam gaz motoru ısıtır.`,
    );
  if (tHover < 3)
    add("warn", `Uçuş süresi kısa: askıda ${tHover.toFixed(1)} dk.`);
  if (W.total > 249 && W.total < 260)
    add(
      "info",
      `Kalkış ağırlığı ${Math.round(W.total)} g: 250 g sınırına çok yakın.`,
    );
  const bal = balance(sel);
  const off = Math.abs(bal.x);
  if (bal.maxLoad * hoverThr > 0.92)
    add(
      "err",
      `Ağırlık merkezi ${off.toFixed(0)} mm ${bal.x > 0 ? "önde" : "arkada"}: en yüklü motor askıda bile tam gaza dayanıyor. Pili ${bal.x > 0 ? "geriye" : "öne"} kaydır.`,
    );
  else if (bal.maxLoad > 1.12)
    add(
      "warn",
      `Ağırlık merkezi ${off.toFixed(0)} mm ${bal.x > 0 ? "önde" : "arkada"}: ${bal.x > 0 ? "ön" : "arka"} motorlar askıda %${Math.round((bal.maxLoad - 1) * 100)} fazla çalışır, ısınır ve yunuslama otoritesi azalır. Pili ${bal.x > 0 ? "geriye" : "öne"} kaydır.`,
    );
  if (!warn.length) add("ok", "Tasarım dengeli: itki, akım ve pil uyumlu.");
  return {
    parts: P,
    arms: n,
    weight: W,
    balance: bal,
    mass,
    full,
    hover,
    hoverThr,
    agg,
    tw,
    tHover,
    tAgg,
    vmax,
    vmaxKmh: vmax * 3.6,
    tipMach,
    heatFull,
    heatHover,
    cLoad,
    effHover,
    price,
    warn,
  };
}

/** Gaz eğrileri: 0..100 % → toplam itki (g), pil akımı (A), verim (g/W), motor devri. */
export function curves(sel, steps = 20) {
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const th = i / steps;
    const op = operatingPoint(sel, th);
    const Pin = op.Ibat * op.V;
    out.push({
      throttle: th,
      thrustG: (op.thrust / G) * 1000,
      amps: op.Ibat,
      eff: Pin > 1 ? ((op.thrust / G) * 1000) / Pin : 0,
      rpm: op.motor.rpm,
      volts: op.V,
    });
  }
  return out;
}

/** Dinamik benzetim için türetilmiş fiziksel model (dynamics.js kullanır). */
export function physicalModel(sel) {
  const P = parts(sel);
  const W = weights(sel);
  const n = P.frame.arms;
  const arm = P.frame.wheelbase / 2 / 1000; // merkezden motora (m)
  const mass = W.total / 1000;
  const mMotor = (P.motor.weight + P.prop.weight) / 1000;
  const mCore = mass - n * mMotor;
  // gövde: merkez kütle küçük kutu + motorlar nokta kütle
  const s = Math.max(0.03, arm * 0.5);
  const Icore = (mCore * (s * s + (s * 0.4) ** 2)) / 12;
  const Ixy = Icore + (n * mMotor * arm * arm) / 2;
  const Iz = Icore * 1.6 + n * mMotor * arm * arm;
  const D = P.prop.d * IN;
  const { ct, cq } = propCoeffs(P.prop);
  // rotor ataleti (pervane + motor çanı): ince çubuk yaklaşımı
  const Jr =
    ((P.prop.weight / 1000) * D * D) / 12 +
    (P.motor.weight / 1000) * 0.35 * (P.motor.kv > 5000 ? 0.004 : 0.012) ** 2;
  return {
    P,
    n,
    arm,
    mass,
    Ixx: Ixy,
    Iyy: Ixy,
    Izz: Iz,
    D,
    ct,
    cq,
    Jr,
    cda: P.frame.cda,
    cgX: balance(sel).x / 1000, // ağırlık merkezinin ileri kayması (m)
  };
}
