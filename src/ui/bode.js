// Bode çizici: sinyal jeneratörü frekansını tarayıp osiloskop CH2/CH1 kazanç ve fazını ölçer.
import { Circuit } from '../circuit.js';
import { Simulation } from '../sim/simulation.js';

/** Bir kanalın f frekansındaki genlik ve fazı (tek frekanslı DFT). */
function tone(buf, ch, f, tFrom) {
  let s = 0;
  let c = 0;
  let n = 0;
  let mean = 0;
  for (const b of buf) if (b[0] >= tFrom && b[ch] != null) {
    mean += b[ch];
    n++;
  }
  if (!n) return null;
  mean /= n;
  for (const b of buf) {
    if (b[0] < tFrom || b[ch] == null) continue;
    const w = 2 * Math.PI * f * b[0];
    s += (b[ch] - mean) * Math.sin(w);
    c += (b[ch] - mean) * Math.cos(w);
  }
  return { amp: (2 * Math.hypot(s, c)) / n, phase: Math.atan2(c, s) };
}

/**
 * json: devrenin toJSON çıktısı; fgId / scopeId: jeneratör ve osiloskop kimlikleri.
 * Dönen: [{ f, gainDb, phaseDeg }]
 */
export async function runBode(json, { fgId, scopeId, fmin = 10, fmax = 5000, points = 24, onProgress } = {}) {
  const out = [];
  for (let k = 0; k < points; k++) {
    const f = fmin * (fmax / fmin) ** (k / (points - 1));
    const c = Circuit.fromJSON(json);
    const fg = c.getComponent(fgId);
    const sc = c.getComponent(scopeId);
    fg.props.waveform = 'sine';
    fg.props.freq = f;
    sc.props.timeDiv = 1;
    const sim = new Simulation(c);
    sim.h = Math.min(0.5e-3, 1 / (60 * f));
    const T = 1 / f;
    const settle = 6 * T;
    const total = settle + 4 * T;
    const step = T / 60;
    for (let t = 0; t < total; t += step) sim.advance(step);
    const buf = sim.states.get(scopeId)?.buf || [];
    const a = tone(buf, 1, f, settle);
    const b = tone(buf, 2, f, settle);
    if (a && b && a.amp > 1e-6) {
      let ph = ((b.phase - a.phase) * 180) / Math.PI;
      while (ph > 180) ph -= 360;
      while (ph < -180) ph += 360;
      out.push({ f, gainDb: 20 * Math.log10(Math.max(b.amp, 1e-9) / a.amp), phaseDeg: ph });
    }
    onProgress?.((k + 1) / points);
    await new Promise((r) => setTimeout(r, 0));
  }
  return out;
}

/** −3 dB noktası (düşük frekans kazancına göre). */
export function cutoff(points) {
  if (!points.length) return null;
  const ref = points[0].gainDb;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if ((a.gainDb - ref + 3) * (b.gainDb - ref + 3) <= 0) {
      const t = (ref - 3 - a.gainDb) / (b.gainDb - a.gainDb || 1);
      return a.f * (b.f / a.f) ** t;
    }
  }
  return null;
}

export function drawBode(canvas, points, fc) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.fillStyle = '#05080c';
  ctx.fillRect(0, 0, W, H);
  if (!points.length) return;
  const fmin = points[0].f;
  const fmax = points.at(-1).f;
  const L = 50;
  const X = (f) => L + (Math.log10(f / fmin) / Math.log10(fmax / fmin)) * (W - L - 12);
  const half = (H - 30) / 2;
  const gMax = Math.max(3, ...points.map((p) => p.gainDb));
  const gMin = Math.min(-40, ...points.map((p) => p.gainDb));
  const YG = (g) => 10 + ((gMax - g) / (gMax - gMin)) * (half - 14);
  const YP = (p) => half + 10 + ((90 - p) / 270) * (half - 14);
  ctx.font = '11px ui-monospace, monospace';
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.fillStyle = '#6b7280';
  for (let d = Math.ceil(Math.log10(fmin)); d <= Math.floor(Math.log10(fmax)); d++) {
    const x = X(10 ** d);
    ctx.beginPath();
    ctx.moveTo(x, 6);
    ctx.lineTo(x, H - 20);
    ctx.stroke();
    ctx.fillText(10 ** d >= 1000 ? `${10 ** d / 1000}k` : `${10 ** d}`, x - 8, H - 6);
  }
  for (const g of [0, -10, -20, -30, -40]) {
    if (g < gMin || g > gMax) continue;
    ctx.fillText(`${g} dB`, 2, YG(g) + 4);
  }
  for (const p of [0, -90, -180]) ctx.fillText(`${p}°`, 8, YP(p) + 4);
  const line = (color, ys) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(X(p.f), ys(p)) : ctx.moveTo(X(p.f), ys(p))));
    ctx.stroke();
  };
  line('#facc15', (p) => YG(p.gainDb));
  line('#22d3ee', (p) => YP(p.phaseDeg));
  if (fc) {
    ctx.strokeStyle = '#f87171';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(X(fc), 6);
    ctx.lineTo(X(fc), H - 20);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f87171';
    ctx.fillText(`−3 dB: ${fc >= 1000 ? `${(fc / 1000).toFixed(2)} kHz` : `${fc.toFixed(1)} Hz`}`, X(fc) + 4, 22);
  }
  ctx.fillStyle = '#facc15';
  ctx.fillText('kazanç', W - 60, 18);
  ctx.fillStyle = '#22d3ee';
  ctx.fillText('faz', W - 60, half + 22);
}
