// Robot telemetrisi: son N saniyenin motor gerilimleri, hız ve sensör değeri (PID ayarı için).
// Saf tampon + CSV; çizim tuval (canvas) 2B bağlamıyla yapılır, DOM'a bağlı değildir.

export class Telemetry {
  constructor(window = 10) {
    this.window = window; // s
    this.rows = [];
    this.sensorLabel = '';
  }

  clear() {
    this.rows.length = 0;
  }

  /** Örnek ekle: t (s), VL/VR (V), v (cm/s), s (sensör değeri ya da null). Zaman geri giderse (baştan) temizler. */
  push(t, VL, VR, v, s = null) {
    const last = this.rows[this.rows.length - 1];
    if (last && t < last.t - 1e-9) this.clear();
    else if (last && t - last.t < 0.015) return; // ~60 Hz'den sık örnek alma
    this.rows.push({ t, VL, VR, v, s });
    const from = t - this.window;
    let k = 0;
    while (k < this.rows.length && this.rows[k].t < from) k++;
    if (k) this.rows.splice(0, k);
  }

  /** Basit özet: ortalama hız, motor gerilimi farkı (dönme isteği) ve sensörün salınım genliği. */
  stats() {
    const R = this.rows;
    if (!R.length) return null;
    const avg = (f) => R.reduce((a, r) => a + f(r), 0) / R.length;
    const sv = R.filter((r) => r.s != null).map((r) => r.s);
    const sMean = sv.length ? sv.reduce((a, b) => a + b, 0) / sv.length : null;
    const sRms = sv.length ? Math.sqrt(sv.reduce((a, b) => a + (b - sMean) ** 2, 0) / sv.length) : null;
    // sıfır geçişleri (ortalama etrafında) → salınım frekansı
    let cross = 0;
    for (let i = 1; i < sv.length; i++) if ((sv[i - 1] - sMean) * (sv[i] - sMean) < 0) cross++;
    const span = R[R.length - 1].t - R[0].t;
    return {
      v: avg((r) => Math.abs(r.v)),
      dV: avg((r) => r.VL - r.VR),
      sMean,
      sRms,
      freq: span > 0.5 && sv.length ? cross / 2 / span : null,
    };
  }

  csv() {
    const head = `t_s,sol_V,sag_V,hiz_cm_s,${this.sensorLabel ? this.sensorLabel.replace(/[^\wçğıöşüÇĞİÖŞÜ]+/g, '_') : 'sensor'}`;
    return [head, ...this.rows.map((r) => [r.t.toFixed(3), r.VL.toFixed(2), r.VR.toFixed(2), r.v.toFixed(1), r.s == null ? '' : +r.s.toFixed(3)].join(','))].join('\n');
  }

  /** Tuvale çiz: üst bant motor gerilimleri, alt bant hız + sensör (sağ eksen). */
  draw(cv, opts = {}) {
    const g = cv.getContext?.('2d');
    if (!g) return;
    const dpr = opts.dpr || 1;
    const W = cv.clientWidth || cv.width / dpr;
    const H = cv.clientHeight || cv.height / dpr;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(15,17,30,0.82)';
    g.fillRect(0, 0, W, H);
    const R = this.rows;
    const L = opts.labels || {};
    const padL = 34;
    const padR = 40;
    const x0 = padL;
    const x1 = W - padR;
    const tEnd = R.length ? R[R.length - 1].t : 0;
    const tStart = tEnd - this.window;
    const X = (t) => x0 + ((t - tStart) / this.window) * (x1 - x0);
    g.font = '10px system-ui, sans-serif';
    g.textBaseline = 'middle';
    const band = (y0, y1, lo, hi, series, unit, right) => {
      g.strokeStyle = 'rgba(255,255,255,0.08)';
      g.lineWidth = 1;
      g.beginPath();
      for (const f of [0, 0.5, 1]) {
        const y = y1 - f * (y1 - y0);
        g.moveTo(x0, y);
        g.lineTo(x1, y);
      }
      g.stroke();
      g.fillStyle = '#9aa3c7';
      g.textAlign = 'right';
      g.fillText(`${+hi.toFixed(1)}`, x0 - 4, y0 + 4);
      g.fillText(`${+lo.toFixed(1)}`, x0 - 4, y1 - 4);
      g.textAlign = 'left';
      g.fillText(unit, 4, (y0 + y1) / 2);
      for (const sr of series) {
        const Y = (v) => y1 - ((v - sr.lo) / (sr.hi - sr.lo || 1)) * (y1 - y0);
        g.strokeStyle = sr.color;
        g.lineWidth = 1.6;
        g.beginPath();
        let pen = false;
        for (const r of R) {
          const v = sr.get(r);
          if (v == null) {
            pen = false;
            continue;
          }
          const px = X(r.t);
          const py = Math.max(y0, Math.min(y1, Y(v)));
          if (pen) g.lineTo(px, py);
          else g.moveTo(px, py);
          pen = true;
        }
        g.stroke();
      }
      if (right) {
        g.fillStyle = right.color;
        g.textAlign = 'left';
        g.fillText(`${+right.hi.toFixed(1)}`, x1 + 4, y0 + 4);
        g.fillText(`${+right.lo.toFixed(1)}`, x1 + 4, y1 - 4);
      }
    };
    const mid = H / 2;
    // motor gerilimleri (simetrik eksen)
    const vMax = Math.max(1, ...R.map((r) => Math.max(Math.abs(r.VL), Math.abs(r.VR))));
    const vm = Math.ceil(vMax);
    band(6, mid - 3, -vm, vm, [
      { get: (r) => r.VL, color: '#60a5fa', lo: -vm, hi: vm },
      { get: (r) => r.VR, color: '#f472b6', lo: -vm, hi: vm },
    ], 'V');
    // hız + sensör
    const sp = Math.max(10, ...R.map((r) => Math.abs(r.v)));
    const spM = Math.ceil(sp / 10) * 10;
    const sv = R.filter((r) => r.s != null).map((r) => r.s);
    let sLo = sv.length ? Math.min(...sv) : 0;
    let sHi = sv.length ? Math.max(...sv) : 1;
    if (sHi - sLo < 1e-6) {
      sLo -= 1;
      sHi += 1;
    }
    const series = [{ get: (r) => r.v, color: '#34d399', lo: -spM, hi: spM }];
    if (sv.length) series.push({ get: (r) => r.s, color: '#fbbf24', lo: sLo, hi: sHi });
    band(mid + 3, H - 6, -spM, spM, series, 'cm/s', sv.length ? { lo: sLo, hi: sHi, color: '#fbbf24' } : null);
    // açıklama
    g.textAlign = 'right';
    const leg = [
      ['#60a5fa', L.left || 'sol motor'],
      ['#f472b6', L.right || 'sağ motor'],
      ['#34d399', L.speed || 'hız'],
    ];
    if (sv.length) leg.push(['#fbbf24', this.sensorLabel]);
    let lx = x1;
    for (let i = leg.length - 1; i >= 0; i--) {
      const [c, txt] = leg[i];
      g.fillStyle = '#dfe3f5';
      g.fillText(txt, lx, 10);
      const w = g.measureText(txt).width;
      g.fillStyle = c;
      g.fillRect(lx - w - 12, 7, 8, 6);
      lx -= w + 22;
    }
  }
}
