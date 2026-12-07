// PID ayar tezgâhı (saf): test manevrası uçur, setpoint–ölçüm serilerini topla, metrikleri hesapla, öneri üret.
import { DroneBody, qEuler } from './dynamics.js';
import { FlightController, stepFlight, DT } from './fc.js';

const R2D = 180 / Math.PI;

export const MANEUVERS = {
  roll: { name: '30° yatış adımı', unit: '°', desc: 'Açı modunda sağa 30° yatış, sonra geri. Açı döngüsünün tepkisi.' },
  rate: { name: 'Oran darbesi (akro)', unit: '°/s', desc: 'Akro modunda 0,25 s +250 °/s, sonra 0,25 s −250 °/s yatış oranı (düze döner). Oran (iç) döngüsünün tepkisi.' },
  yaw: { name: 'Yaw 90° dönüş', unit: '°', desc: 'Yerinde 90° sola dönüş. Yaw döngüsü (pervane tork farkı).' },
  alt: { name: 'İrtifa basamağı +2 m', unit: 'm', desc: 'İrtifa tutma modunda hedef 2 m yükselir.' },
};

/**
 * Basamak tepkisi metrikleri. t, y, sp: diziler; t0: basamak anı; S: hedef değişimi (y0'dan).
 */
export function stepMetrics(t, y, t0, y0, S, tEnd = Infinity) {
  const idx = [];
  for (let i = 0; i < t.length; i++) if (t[i] >= t0 && t[i] <= tEnd) idx.push(i);
  if (!idx.length || !S) return null;
  const rel = idx.map((i) => (y[i] - y0) / S);
  const tt = idx.map((i) => t[i] - t0);
  let t10 = null;
  let t90 = null;
  let peak = -Infinity;
  let peakT = 0;
  for (let k = 0; k < rel.length; k++) {
    if (t10 == null && rel[k] >= 0.1) t10 = tt[k];
    if (t90 == null && rel[k] >= 0.9) t90 = tt[k];
    if (rel[k] > peak) {
      peak = rel[k];
      peakT = tt[k];
    }
  }
  let settle = null;
  for (let k = rel.length - 1; k >= 0; k--) {
    if (Math.abs(rel[k] - 1) > 0.05) {
      settle = k === rel.length - 1 ? null : tt[k + 1];
      break;
    }
    if (k === 0) settle = 0;
  }
  const tail = rel.filter((_, k) => tt[k] > tt[tt.length - 1] - 0.3);
  const longEnough = tt[tt.length - 1] > 0.6;
  const ss = longEnough && tail.length ? tail.reduce((s, x) => s + x, 0) / tail.length - 1 : null;
  // salınım: tepeden sonra hedef çevresindeki işaret değişimleri
  let cross = 0;
  let firstC = null;
  let lastC = null;
  for (let k = 1; k < rel.length; k++) {
    if (tt[k] < peakT) continue;
    if (Math.sign(rel[k] - 1) !== Math.sign(rel[k - 1] - 1) && Math.abs(rel[k] - 1) < 0.5) {
      cross++;
      if (firstC == null) firstC = tt[k];
      lastC = tt[k];
    }
  }
  const freq = cross >= 3 && lastC > firstC ? (cross - 1) / 2 / (lastC - firstC) : 0;
  return {
    rise: t10 != null && t90 != null ? t90 - t10 : null,
    overshoot: Math.max(0, (peak - 1) * 100),
    peakT,
    settle,
    ssErr: ss == null ? null : ss * 100,
    osc: cross,
    freq,
  };
}

/** Metriklerden Türkçe öneriler. */
export function suggest(m, kind, g = null) {
  const out = [];
  if (!m) return [{ level: 'warn', text: 'Ölçülemedi: drone manevrayı tamamlayamadı.' }];
  const slow = { roll: 0.45, rate: 0.12, yaw: 1.4, alt: 2.5 }[kind] ?? 0.5;
  if (m.overshoot > 25) out.push({ level: 'err', text: `Aşım %${m.overshoot.toFixed(0)}: çok yüksek. D'yi %20–30 artır ya da P'yi %15 azalt.` });
  else if (m.overshoot > 12) out.push({ level: 'warn', text: `Aşım %${m.overshoot.toFixed(0)}: D'yi %15 artır (sönüm) ya da FF'yi azalt.` });
  const hiD = g && g.d > 60;
  if (m.freq > 10) out.push({ level: 'warn', text: hiD ? `${m.freq.toFixed(0)} Hz titreşim: D çok yüksek — D'yi azalt.` : `${m.freq.toFixed(0)} Hz salınım: P çok yüksek — P'yi %20 azalt.` });
  else if (m.osc >= 4) out.push({ level: 'warn', text: `Hedef çevresinde ${m.osc} kez salınım (${m.freq.toFixed(1)} Hz): P'yi %10 azalt, D'yi artır.` });
  if (m.rise != null && m.rise > slow) out.push({ level: 'info', text: `Yükselme süresi ${(m.rise * 1000).toFixed(0)} ms: yavaş. P'yi %15 artır${kind === 'roll' || kind === 'rate' ? ' ya da FF ekle' : ''}.` });
  if (m.rise == null) out.push({ level: 'err', text: 'Hedefin %90\'ına ulaşılamadı: P çok düşük ya da motorlar doyuyor.' });
  if (m.ssErr != null && Math.abs(m.ssErr) > 4) out.push({ level: 'warn', text: `Kalıcı hata %${m.ssErr.toFixed(1)}: I'yı %20 artır.` });
  if (g && g.d > 80) out.push({ level: 'info', text: `D = ${g.d}: çok yüksek D gürültüyü motorlara taşır, motorlar ısınır. Gerekenden fazlasını kullanma.` });
  if (!out.length) out.push({ level: 'ok', text: 'İyi ayarlanmış: hızlı, az aşımlı, kalıcı hatasız.' });
  return out;
}

/**
 * Manevrayı başsız uçur. pid: { roll:{p,i,d,ff}, pitch, yaw, rate, angle } (kısmi olabilir).
 * Dönüş: { t[], sp[], y[], terms{p,i,d}[], motors[][], metrics, tips, unit, csv }
 */
export function runManeuver(sel, kind = 'roll', pid = null, opts = {}) {
  const body = new DroneBody(sel, { noise: opts.noise ?? 1, seed: opts.seed ?? 5, wind: opts.wind || [0, 0, 0], gust: opts.gust || 0 });
  const fc = new FlightController(sel, { gps: true, profile: opts.profile });
  if (pid) fc.setPid(pid);
  stepFlight(body, fc, 0.1);
  fc.takeoff(5);
  stepFlight(body, fc, 5);
  fc.bb.clear();
  const out = { t: [], sp: [], y: [], p: [], i: [], d: [], motors: [], unit: MANEUVERS[kind]?.unit || '' };
  let t0 = 0.3;
  let y0 = 0;
  let S = 0;
  let dur = 3;
  if (kind === 'roll' || kind === 'alt') fc.setMode('alt');
  if (kind === 'rate') {
    fc.setMode('acro');
    dur = 1.6;
  }
  const e = fc.est;
  const startYaw = qEuler(body.q).yaw;
  const startAlt = body.pos[1];
  const maxAngle = fc.maxAngle;
  let rateStick = 0;
  if (kind === 'roll') {
    fc.maxAngle = 30;
    S = 30;
  } else if (kind === 'rate') {
    rateStick = Math.min(1, 250 / fc.rate);
    S = rateStick * fc.rate * (1 - fc.expo) + rateStick ** 3 * fc.expo * fc.rate;
  } else if (kind === 'yaw') S = 90;
  else if (kind === 'alt') S = 2;
  const hoverThr = fc.thr ?? fc.uh;
  let tEnd = Infinity;
  for (let k = 0; k * DT < dur; k++) {
    const t = k * DT;
    const on = t >= t0;
    if (kind === 'roll') {
      const back = t > t0 + 1.4;
      fc.setRC({ thr: 0.5, roll: on && !back ? 1 : 0, pitch: 0, yaw: 0 });
      if (back && tEnd === Infinity) tEnd = t0 + 1.4;
    } else if (kind === 'rate') {
      const ph = !on ? 0 : t < t0 + 0.25 ? 1 : t < t0 + 0.5 ? -1 : 0;
      fc.setRC({ thr: hoverThr, roll: ph * rateStick, pitch: 0, yaw: 0 });
      tEnd = t0 + 0.25;
    } else if (kind === 'yaw') {
      if (on && !out._y) {
        fc.yawSp = startYaw + Math.PI / 2;
        out._y = true;
      }
    } else if (kind === 'alt') {
      fc.setRC({ thr: 0.5 });
      if (on && !out._a) {
        fc.altSp = e.z + 2;
        out._a = true;
      }
    }
    stepFlight(body, fc, DT);
    if (k % 2) continue; // 250 Hz kayıt
    const eu = qEuler(body.q);
    const tm = fc.lastTerms?.[kind === 'yaw' ? 'yaw' : 'roll'];
    let sp;
    let y;
    if (kind === 'roll') {
      sp = (fc.spAngle?.roll ?? 0) * R2D;
      y = eu.roll * R2D;
    } else if (kind === 'rate') {
      sp = (tm?.sp ?? 0) * R2D;
      y = body.w[0] * R2D;
    } else if (kind === 'yaw') {
      sp = (on ? 90 : 0);
      let d = (eu.yaw - startYaw) * R2D;
      if (d < -180) d += 360;
      y = d;
    } else {
      sp = on ? 2 : 0;
      y = body.pos[1] - startAlt;
    }
    out.t.push(t);
    out.sp.push(sp);
    out.y.push(y);
    out.p.push(tm?.p ?? 0);
    out.i.push(tm?.i ?? 0);
    out.d.push(tm?.d ?? 0);
    out.motors.push(fc.out.slice());
    if (body.crashed) break;
  }
  delete out._y;
  delete out._a;
  fc.maxAngle = maxAngle;
  y0 = 0;
  out.metrics = body.crashed ? null : stepMetrics(out.t, out.y, t0, y0, S, tEnd);
  out.tips = suggest(out.metrics, kind, fc.pid[kind === 'yaw' ? 'yaw' : 'roll']);
  out.crashed = body.crashed;
  out.csv = fc.bb.csv();
  out.kind = kind;
  out.S = S;
  out.t0 = t0;
  out.tEnd = tEnd;
  return out;
}
