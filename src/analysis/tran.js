// Geçici hal analizi (seçilen adım ve süreyle) ve dalga biçimi ölçümleri: ortalama, RMS, tepe, FFT, THD.
import { Simulation } from '../sim/simulation.js';
import { cloneCircuit, readOut, stepper, isSwitching, AnalysisError, tick } from './core.js';
import { getPart } from '../parts/index.js';

export const MAX_POINTS = 20000;

/**
 * @param spec { tStop, tStep, tStart?, outs[] } — kondansatörler boş, bobinler akımsız başlar (SPICE "uic")
 * @returns {{ t: number[], y: number[][], events: string[], warnings: string[] }}
 */
export async function transient(src, spec, { onProgress, cancelled } = {}) {
  const { tStop, tStep, tStart = 0, outs } = spec;
  if (!(tStop > 0) || !(tStep > 0) || tStep >= tStop) throw new AnalysisError('Süre ve adım pozitif, adım süreden küçük olmalı.');
  if ((tStop - tStart) / tStep > MAX_POINTS) throw new AnalysisError(`En çok ${MAX_POINTS} nokta: adımı büyüt ya da süreyi kısalt.`);
  const c = cloneCircuit(src);
  const sim = new Simulation(c);
  // kısa kayıtta iç adım daha ince: geri Euler salınımları olduğundan hızlı söndürmesin
  const step = stepper(sim, tStep, Math.min(20, Math.max(4, Math.round(40000 / (tStop / tStep)))));
  const t = [];
  const y = outs.map(() => []);
  const events = [];
  let bad = 0;
  const n = Math.round(tStop / tStep);
  let t0 = performance.now();
  for (let k = 1; k <= n; k++) {
    const r = step((q) => {
      if (q?.converged === false) bad++;
      if (q?.events?.length) events.push(...q.events);
    });
    if (r?.ok === false && !sim.x) throw new AnalysisError(r.warnings?.[0] || 'Devre çözülemedi.');
    const time = k * tStep;
    if (time >= tStart - 1e-12) {
      t.push(time);
      outs.forEach((o, i) => y[i].push(readOut(o, sim)));
    }
    if (performance.now() - t0 > 30) {
      onProgress?.(k / n);
      await tick();
      if (cancelled?.()) break;
      t0 = performance.now();
    }
  }
  const warnings = [];
  if (bad) warnings.push(`${bad} adım tam yakınsamadı.`);
  const fmax = Math.max(0, ...c.components.map((p) => getPart(p.type).maxFreq?.(p) || 0));
  for (const p of c.components) {
    const f = isSwitching(p) ? sim.result?.comp.get(p.id)?.fsw : 0;
    if (f && tStep > 1 / (10 * f)) warnings.push(`${p.label} ≈ ${Math.round(f / 1000)} kHz’te anahtarlıyor: dalga biçimini görmek için kayıt adımını ${String(Number((5e4 / f).toPrecision(1))).replace('.', ',')} µs ya da daha küçük seç (ortalama değerler doğrudur).`);
    if (getPart(p.type).nextStep && !isSwitching(p)) warnings.push(`${p.label} ortalama modelde çözüldü: anahtarlama dalgası için parçanın Benzetim ayarını “Ayrıntılı” yap.`);
  }
  if (fmax && tStep > 1 / (20 * fmax)) warnings.push('Kayıt adımı, kaynağın periyoduna göre kaba: periyot başına en az 20 nokta seç.');
  return { t, y, events: [...new Set(events)], warnings };
}

/** Dalga biçimi ölçümleri */
export function waveStats(y) {
  const v = y.filter(Number.isFinite);
  if (!v.length) return null;
  let min = Infinity;
  let max = -Infinity;
  let s = 0;
  let s2 = 0;
  for (const x of v) {
    if (x < min) min = x;
    if (x > max) max = x;
    s += x;
    s2 += x * x;
  }
  const mean = s / v.length;
  const rms = Math.sqrt(s2 / v.length);
  return { min, max, pp: max - min, mean, rms, ac: Math.sqrt(Math.max(0, rms * rms - mean * mean)) };
}

/** f frekansındaki bileşenin genliği (tek frekanslı DFT) */
function tone(y, dt, f) {
  let a = 0;
  let b = 0;
  const w = 2 * Math.PI * f * dt;
  for (let i = 0; i < y.length; i++) {
    a += y[i] * Math.cos(w * i);
    b += y[i] * Math.sin(w * i);
  }
  return (2 * Math.hypot(a, b)) / y.length;
}

/**
 * Temel frekans f0 için harmonikler ve THD. Kaydın sonundaki tam sayıda periyot kullanılır (sızıntı olmasın).
 * @returns {{ f0, harmonics: {n, f, amp, rel}[], thd } | null}
 */
export function harmonics(y, dt, f0, count = 10) {
  const per = 1 / (f0 * dt);
  const periods = Math.floor(y.length / per + 1e-9);
  if (periods < 1 || per < 4) return null;
  const n = Math.round(periods * per);
  const seg = y.slice(y.length - n).map((v) => (Number.isFinite(v) ? v : 0));
  const mean = seg.reduce((a, b) => a + b, 0) / n;
  const z = seg.map((v) => v - mean);
  const out = [];
  for (let k = 1; k <= count && k * f0 < 0.5 / dt; k++) out.push({ n: k, f: k * f0, amp: tone(z, dt, k * f0) });
  const a1 = out[0]?.amp || 0;
  for (const h of out) h.rel = a1 ? h.amp / a1 : 0;
  const thd = a1 ? Math.sqrt(out.slice(1).reduce((s, h) => s + h.amp ** 2, 0)) / a1 : null;
  return { f0, harmonics: out, thd, dc: mean };
}

/** Genlik spektrumu (radix-2 FFT, Hann penceresi; tepe genliğe ölçekli) */
export function spectrum(y, dt) {
  let n = 1;
  while (n * 2 <= y.length) n *= 2;
  if (n < 8) return [];
  const seg = y.slice(y.length - n).map((v) => (Number.isFinite(v) ? v : 0));
  const mean = seg.reduce((a, b) => a + b, 0) / n;
  const re = Float64Array.from(seg, (v, i) => (v - mean) * 0.5 * (1 - Math.cos((2 * Math.PI * i) / n)));
  const im = new Float64Array(n);
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) [re[i], re[j]] = [re[j], re[i]];
  }
  for (let len = 2; len <= n; len *= 2) {
    const a = (-2 * Math.PI) / len;
    for (let i = 0; i < n; i += len)
      for (let k = 0; k < len / 2; k++) {
        const wr = Math.cos(a * k);
        const wi = Math.sin(a * k);
        const p = i + k;
        const q = p + len / 2;
        const tr = re[q] * wr - im[q] * wi;
        const ti = re[q] * wi + im[q] * wr;
        re[q] = re[p] - tr;
        im[q] = im[p] - ti;
        re[p] += tr;
        im[p] += ti;
      }
  }
  const out = [];
  for (let k = 1; k < n / 2; k++) out.push({ f: k / (n * dt), amp: (4 * Math.hypot(re[k], im[k])) / n });
  return out;
}
