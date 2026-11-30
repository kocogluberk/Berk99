// Sayı biçimlendirme yardımcıları (SI önekleri, Türkçe ondalık ayırıcı).

const PREFIXES = [
  [1e9, 'G'],
  [1e6, 'M'],
  [1e3, 'k'],
  [1, ''],
  [1e-3, 'm'],
  [1e-6, 'µ'],
  [1e-9, 'n'],
];

export function fmt(value, unit, digits = 3) {
  if (value == null || Number.isNaN(value)) return '—';
  if (!Number.isFinite(value)) return `∞ ${unit}`;
  const abs = Math.abs(value);
  if (abs < 1e-9) return `0 ${unit}`;
  for (const [f, p] of PREFIXES) {
    if (abs >= f * 0.9995) {
      const n = value / f;
      return `${trim(n, digits)} ${p}${unit}`;
    }
  }
  return `${trim(value / 1e-9, digits)} n${unit}`;
}

function trim(n, digits) {
  const s = Number(n.toPrecision(digits)).toString();
  return s.replace('.', ',');
}

export function componentValueText(c) {
  switch (c.type) {
    case 'battery':
      return fmt(c.props.voltage, 'V');
    case 'resistor':
    case 'lamp':
    case 'motor':
      return fmt(c.props.resistance, 'Ω');
    case 'switch':
      return c.props.closed ? 'Kapalı' : 'Açık';
    default:
      return '';
  }
}
