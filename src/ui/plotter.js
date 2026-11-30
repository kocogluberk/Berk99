// Seri çizici: seri port satırlarındaki sayıları grafik olarak çizer (Arduino Serial Plotter gibi).
const COLORS = ['#facc15', '#22d3ee', '#f472b6', '#4ade80'];

/** Bir satırdaki sayılar: "12", "a:1, b:2", "1 2 3", "x=3.5\ty=2". */
export function parseNumbers(line) {
  const out = [];
  const re = /(?:([A-Za-zÇĞİÖŞÜçğıöşü_][\wÇĞİÖŞÜçğıöşü]*)\s*[:=]\s*)?(-?\d+(?:[.,]\d+)?(?:[eE][+-]?\d+)?)/g;
  let m;
  while ((m = re.exec(line)) && out.length < 4) out.push({ name: m[1] || null, v: Number(m[2].replace(',', '.')) });
  return out;
}

export function drawPlot(canvas, lines) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#05080c';
  ctx.fillRect(0, 0, w, h);
  const rows = lines
    .slice(-300)
    .map(parseNumbers)
    .filter((r) => r.length);
  if (!rows.length) {
    ctx.fillStyle = '#6b7280';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Grafik için Serial.println(deger) ile sayı yazdır.', w / 2, h / 2);
    return;
  }
  const series = Math.max(...rows.map((r) => r.length));
  let lo = Infinity;
  let hi = -Infinity;
  for (const r of rows) for (const p of r) {
    lo = Math.min(lo, p.v);
    hi = Math.max(hi, p.v);
  }
  if (hi - lo < 1e-9) {
    hi += 1;
    lo -= 1;
  }
  const pad = (hi - lo) * 0.08;
  lo -= pad;
  hi += pad;
  const X = (i) => 40 + (i / Math.max(rows.length - 1, 1)) * (w - 50);
  const Y = (v) => h - 20 - ((v - lo) / (hi - lo)) * (h - 34);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.fillStyle = '#6b7280';
  ctx.font = '11px ui-monospace, monospace';
  ctx.textAlign = 'right';
  for (let k = 0; k <= 4; k++) {
    const v = lo + ((hi - lo) * k) / 4;
    const y = Y(v);
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(w - 10, y);
    ctx.stroke();
    ctx.fillText(Number(v.toPrecision(4)).toString(), 36, y + 4);
  }
  for (let s = 0; s < series; s++) {
    ctx.strokeStyle = COLORS[s];
    ctx.lineWidth = 2;
    ctx.beginPath();
    let started = false;
    rows.forEach((r, i) => {
      if (!r[s]) return;
      const x = X(i);
      const y = Y(r[s].v);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else ctx.lineTo(x, y);
    });
    ctx.stroke();
    const name = rows.at(-1)[s]?.name || `değer ${s + 1}`;
    ctx.fillStyle = COLORS[s];
    ctx.textAlign = 'left';
    ctx.fillText(`■ ${name}: ${rows.at(-1)[s]?.v ?? ''}`, 46 + s * 120, 14);
  }
}
