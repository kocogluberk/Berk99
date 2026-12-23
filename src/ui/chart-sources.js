// Ölçüm ekranlarındaki veriyi yazdırma penceresinin grafik biçimine çevirir (saf işlevler; bkz. chart-print.js).
import { scopeStart } from '../models/extra.js';
import { parseNumbers } from './plotter.js';
import { frequency } from './meter-math.js';
import { siFmt } from './data-core.js';

const val = (v, unit) => {
  if (v == null || !Number.isFinite(v)) return '—';
  const s = siFmt(Math.abs(v) < 5e-13 ? 0 : v, 4);
  return `${s}${/[a-zµ]$/i.test(s) ? '' : ' '}${unit}`;
};
const same = (s) => s;

/** Osiloskop ekranında o an görünen pencere; genlikler çok farklıysa kanallar ayrı grafiğe ayrılır */
export function scopeCharts(c, st, t = same) {
  const buf = st?.buf || [];
  if (buf.length < 2) return [];
  const span = c.props.timeDiv * 10;
  const from = scopeStart(buf, span, st.trigLevel ?? 0);
  const win = buf.filter((b) => b[0] >= from && b[0] <= from + span);
  const x = win.map((b) => b[0] - from);
  const series = [1, 2].map((ch) => ({ name: `CH${ch}`, c: ch - 1, y: win.map((b) => b[ch] ?? NaN) })).filter((s) => s.y.some(Number.isFinite));
  if (!series.length) return [];
  const pp = (s) => {
    const v = s.y.filter(Number.isFinite);
    return Math.max(...v) - Math.min(...v);
  };
  const f = series.map((s) => [s.name, frequency(win.map((b, i) => ({ t: b[0], v: s.y[i] })).filter((q) => Number.isFinite(q.v)))]).filter(([, q]) => q);
  const note = [`${val(c.props.timeDiv, 's')}/${t('bölme')}`, ...f.map(([n, q]) => `f(${n}) = ${val(q, 'Hz')}`)].join(' · ');
  const base = { kind: 'line', x, xMin: 0, xMax: span, xLabel: `${t('Zaman')} (s)`, yLabel: `${t('Gerilim')} (V)`, unit: 'V', wave: true, note };
  const name = `${t('Osiloskop')}${c.label ? ` ${c.label}` : ''}`;
  const [a, b] = series.map(pp);
  if (series.length === 2 && Math.max(a, b) > 12 * Math.max(Math.min(a, b), 1e-9)) return series.map((s) => ({ ...base, title: `${name} — ${s.name}`, series: [s], yLabel: `${s.name} (V)` }));
  return [{ ...base, title: name, series }];
}

/** Frekans taraması: kazanç ve faz ayrı grafiklerde */
export function bodeCharts(points, fc, t = same) {
  if (!points?.length) return [];
  const x = points.map((p) => p.f);
  const marks = fc ? [{ x: fc, label: `−3 dB: ${val(fc, 'Hz')}` }] : [];
  const base = { kind: 'line', x, logX: true, xLabel: `${t('Frekans')} (Hz)`, marks };
  // faz ±180° sınırında sıçramasın
  const ph = [];
  points.forEach((p, i) => ph.push(i ? p.phaseDeg - 360 * Math.round((p.phaseDeg - ph[i - 1]) / 360) : p.phaseDeg));
  return [
    { ...base, title: `Bode — ${t('Kazanç')}`, yLabel: `${t('Kazanç')} (dB)`, series: [{ name: `${t('Kazanç')} (dB)`, y: points.map((p) => p.gainDb), points: true }] },
    { ...base, title: `Bode — ${t('Faz')}`, yLabel: `${t('Faz')} (°)`, series: [{ name: `${t('Faz')} (°)`, y: ph, points: true }] },
  ];
}

/** Mantık analizörü: ekrandaki zaman penceresi */
export function logicCharts(ev, names, { timeDiv, tEnd, label = '' }, t = same) {
  const span = timeDiv * 10;
  const t0 = tEnd - span;
  const rows = names.map((name, ch) => {
    let lv = null;
    const out = [];
    for (const e of ev) {
      if (e[1] !== ch || e[0] > tEnd) continue;
      if (e[0] <= t0) lv = e[2];
      else out.push([e[0] - t0, e[2]]);
    }
    return { name, ev: lv == null ? out : [[0, lv], ...out] };
  });
  if (!rows.some((r) => r.ev.length)) return [];
  const used = rows.filter((r) => r.ev.length);
  return [{ kind: 'logic', title: `${t('Mantık analizörü')}${label ? ` ${label}` : ''}`, rows: used, t0: 0, t1: span, xLabel: `${t('Zaman')} (s)`, note: `${val(timeDiv, 's')}/${t('bölme')}` }];
}

/** Seri çizici: ekrandaki son 300 satır */
export function serialCharts(lines, t = same) {
  const rows = lines.slice(-300).map(parseNumbers).filter((r) => r.length);
  if (rows.length < 2) return [];
  const n = Math.max(...rows.map((r) => r.length));
  const series = Array.from({ length: n }, (_, k) => ({ name: rows.at(-1)[k]?.name || `${t('değer')} ${k + 1}`, y: rows.map((r) => r[k]?.v ?? NaN) }));
  return [{ kind: 'line', title: t('Seri port grafiği'), x: rows.map((_, i) => i + 1), xLabel: t('Örnek'), yLabel: n === 1 ? series[0].name : t('Değer'), series, wave: true }];
}

/** Canlı ölçümler: gerilim ve (varsa) akım */
export function meterCharts(buf, label, t = same) {
  if (buf.length < 2) return [];
  const x = buf.map((s) => s.t - buf[0].t);
  const f = frequency(buf);
  const base = { kind: 'line', x, xLabel: `${t('Zaman')} (s)`, wave: true };
  const out = [{ ...base, title: `${label} — ${t('Gerilim')}`, yLabel: `${t('Gerilim')} (V)`, unit: 'V', series: [{ name: t('Gerilim'), y: buf.map((s) => s.v), step: true }], ...(f ? { note: `f = ${val(f, 'Hz')}` } : {}) }];
  if (buf.some((s) => s.i != null)) out.push({ ...base, title: `${label} — ${t('Akım')}`, yLabel: `${t('Akım')} (A)`, unit: 'A', series: [{ name: t('Akım'), y: buf.map((s) => s.i ?? NaN), step: true }] });
  return out;
}

/** Robot telemetrisi: her büyüklük kendi ekseninde */
export function telemetryCharts(rows, sensorLabel, t = same) {
  if (rows.length < 2) return [];
  const x = rows.map((r) => r.t);
  const base = { kind: 'line', x, xLabel: `${t('Zaman')} (s)`, wave: true };
  const out = [
    { ...base, title: t('Motor gerilimleri'), yLabel: `${t('Gerilim')} (V)`, unit: 'V', series: [{ name: t('sol motor'), y: rows.map((r) => r.VL) }, { name: t('sağ motor'), y: rows.map((r) => r.VR) }] },
    { ...base, title: t('Robot hızı'), yLabel: `${t('hız')} (cm/s)`, series: [{ name: t('hız'), y: rows.map((r) => r.v) }] },
  ];
  if (rows.some((r) => r.s != null)) out.push({ ...base, title: sensorLabel, yLabel: sensorLabel, series: [{ name: sensorLabel, y: rows.map((r) => r.s ?? NaN) }] });
  return out;
}

/** Drone uçuş kaydı (kara kutu) */
export function flightCharts(rows, t = same) {
  if (rows.length < 2) return [];
  const x = rows.map((r) => r.t - rows[0].t);
  const has = (k) => rows.some((r) => Number.isFinite(r[k]));
  const mk = (title, unit, list) => {
    const s = list.filter(([k]) => has(k));
    return s.length ? [{ kind: 'line', x, xLabel: `${t('Zaman')} (s)`, title: t(title), yLabel: unit, series: s.map(([k, n]) => ({ name: t(n), y: rows.map((r) => r[k]) })) }] : [];
  };
  const out = [
    ...mk('Roll dönüş hızı', '°/s', [['spRoll', 'hedef'], ['gyroRoll', 'ölçüm']]),
    ...mk('Pitch dönüş hızı', '°/s', [['spPitch', 'hedef'], ['gyroPitch', 'ölçüm']]),
    ...mk('Yaw dönüş hızı', '°/s', [['spYaw', 'hedef'], ['gyroYaw', 'ölçüm']]),
    ...mk('Eğim açıları', '°', [['roll', 'roll'], ['pitch', 'pitch']]),
    ...mk('Yükseklik', 'm', [['alt', 'yükseklik']]),
    ...mk('Pil gerilimi', 'V', [['vbat', 'pil gerilimi (V)']]),
    ...mk('Pil akımı', 'A', [['ibat', 'pil akımı (A)']]),
  ];
  const n = rows.find((r) => Array.isArray(r.motors))?.motors.length;
  if (n) out.push({ kind: 'line', x, xLabel: `${t('Zaman')} (s)`, title: t('Motor çıkışları (%)'), yLabel: '%', yMin: 0, yMax: 100, series: Array.from({ length: n }, (_, k) => ({ name: `M${k + 1}`, y: rows.map((r) => (r.motors?.[k] ?? NaN) * 100) })) });
  return out;
}

/** Drone atölyesindeki tuval grafiği; farklı birimli seriler ayrı grafiğe ayrılır (tek eksen) */
export function canvasCharts(series, o, t = same) {
  const unit = (s) => (/\(([^()]+)\)\s*$/.exec(s.label || '') || [])[1] || '';
  const units = [...new Set(series.map(unit).filter(Boolean))];
  const groups = units.length > 1 ? units.map((q) => series.filter((s) => unit(s) === q)) : [series];
  return groups.map((g) => ({
    kind: 'line',
    title: units.length > 1 ? `${t(o.title || '')}: ${t(g[0].label)}` : t(o.title || ''),
    x: g[0].x,
    xLabel: t(o.xLabel || ''),
    yLabel: t(g.find(unit)?.label || ''),
    yMin: o.yMin,
    yMax: o.yMax,
    marks: (o.marks || []).map((m) => ({ x: m.x, y: m.y, label: t(m.label || '') })),
    series: g.map((s) => ({ name: t(s.label || ''), x: s.x, y: s.y })),
  }));
}
