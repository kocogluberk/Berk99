// Asistan için drone tasarımı: özet metni ve drone_design aracı (saf; atölye köprüsü dışarıdan verilir).
import { CATALOG, EXTRAS, PRESETS } from '../drone/catalog.js';
import { analyze } from '../drone/design.js';

const n1 = (v) => (Number.isFinite(v) ? v.toFixed(1) : '—');
const SLOTS = ['frame', 'motor', 'prop', 'esc', 'battery', 'fc'];

/** Tasarım + hesapların okunur özeti (asistanın <circuit> bloğuna eklenir). */
export function droneSummary(sel, extra = {}) {
  const A = analyze(sel);
  const L = ['## Drone atölyesi tasarımı'];
  for (const k of SLOTS) L.push(`- ${k}: ${sel[k]} — ${CATALOG[k][sel[k]]?.name || '?'}`);
  L.push(`- ekler: ${(sel.extras || []).map((e) => EXTRAS[e]?.name || e).join(', ') || 'yok'}; faydalı yük ${sel.payload || 0} g`);
  L.push(
    `Hesaplar: kalkış ağırlığı ${Math.round(A.weight.total)} g, itki/ağırlık ${n1(A.tw)}, askı gazı %${Math.round(A.hoverThr * 100)}, askıda pil akımı ${n1(A.hover?.Ibat)} A, verim ${n1(A.effHover)} g/W, uçuş süresi askıda ${n1(A.tHover)} dk / agresif ${n1(A.tAgg)} dk, en yüksek hız ${Math.round(A.vmaxKmh)} km/s, pil yükü ${n1(A.cLoad)}C, pervane ucu Mach ${A.tipMach.toFixed(2)}, fiyat ${Math.round(A.price)} TL.`,
  );
  const b = A.balance;
  if (b)
    L.push(
      `Denge: pil ${sel.batPos === 'bottom' ? 'altta' : sel.batPos === 'top' ? 'üstte' : 'varsayılan yerde'}, ${sel.batShift || 0} mm kaydırılmış; ağırlık merkezi ${n1(b.x)} mm (+ ön), ön motorların payı %${Math.round(b.front * 100)}, en yüklü motor ×${b.maxLoad.toFixed(2)}.`,
    );
  if (A.warn.length) L.push(`Uyarılar: ${A.warn.map((w) => `[${w.level}] ${w.text}`).join(' | ')}`);
  if (extra.tune?.metrics) {
    const m = extra.tune.metrics;
    L.push(`Son PID manevrası (${extra.tune.kind}): yükselme ${m.rise != null ? Math.round(m.rise * 1000) : '—'} ms, aşım %${n1(m.overshoot)}, oturma ${m.settle != null ? Math.round(m.settle * 1000) : '—'} ms, salınım ${m.osc}.`);
  }
  if (extra.mission) L.push(`Son görev (${extra.mission.id}): ${extra.mission.ok ? 'başarılı' : 'başarısız'}, ${extra.mission.score} puan — ${extra.mission.text}`);
  return L.join('\n');
}

const keys = (o) => Object.keys(o);
export const DRONE_TOOL = {
  name: 'drone_design',
  description: `Drone atölyesindeki tasarımı okur ya da değiştirir. Girdisiz çağrı mevcut tasarımı ve hesaplarını (itki/ağırlık, askı gazı, uçuş süresi, akım, uyarılar) döndürür. preset ya da parça anahtarları verilirse tasarım değişir, atölye Tasarla sekmesinde açılır ve yeni hesaplar döner. Parçalar: ${SLOTS.map((k) => `${k} = ${keys(CATALOG[k]).map((id) => `${id} (${CATALOG[k][id].name})`).join(', ')}`).join('; ')}. Ekler: ${keys(EXTRAS).join(', ')}.`,
  input_schema: {
    type: 'object',
    additionalProperties: false,
    properties: {
      preset: { type: 'string', enum: keys(PRESETS) },
      ...Object.fromEntries(SLOTS.map((k) => [k, { type: 'string', enum: keys(CATALOG[k]) }])),
      extras: { type: 'array', items: { type: 'string', enum: keys(EXTRAS) }, maxItems: 8 },
      payload: { type: 'number', minimum: 0, maximum: 3000 },
      batPos: { type: 'string', enum: ['top', 'bottom'], description: 'Pil gövdenin üstünde mi altında mı' },
      batShift: { type: 'number', minimum: -40, maximum: 40, description: 'Pilin ileri (+) / geri (−) kayması, mm' },
    },
  },
};

/** app.droneDesign() → sel | null, app.setDrone(sel) → atölyeye uygula */
export async function applyDroneTool(app, input) {
  let sel = app.droneDesign?.() || { ...PRESETS.fs5 };
  const change = Object.keys(input || {}).length > 0;
  if (input.preset) sel = { ...PRESETS[input.preset] };
  for (const k of SLOTS) if (input[k]) sel = { ...sel, [k]: input[k] };
  if (input.extras) sel = { ...sel, extras: [...new Set(input.extras)] };
  if (input.payload != null) sel = { ...sel, payload: input.payload };
  if (input.batPos) sel = { ...sel, batPos: input.batPos };
  if (input.batShift != null) sel = { ...sel, batShift: Math.max(-40, Math.min(40, input.batShift)) };
  if (change) await app.setDrone?.(sel);
  const A = analyze(sel);
  return {
    text: droneSummary(sel),
    label: change ? `🛩 Tasarım: T/W ${n1(A.tw)}, ${n1(A.tHover)} dk` : '🛩 Drone tasarımı okundu',
  };
}
