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

const LED_NAMES = { red: 'kırmızı', orange: 'turuncu', yellow: 'sarı', green: 'yeşil', blue: 'mavi', white: 'beyaz' };

export function componentValueText(c) {
  const p = c.props;
  switch (c.type) {
    case 'battery':
    case 'dcsupply':
      return fmt(p.voltage, 'V');
    case 'resistor':
    case 'lamp':
    case 'motor':
    case 'potentiometer':
      return fmt(p.resistance, 'Ω');
    case 'capacitor':
    case 'electrolytic':
      return fmt(p.capacitance * 1e-6, 'F');
    case 'npn':
    case 'pnp':
    case 'nmos':
    case 'diode':
      return p.model || '';
    case 'inductor':
      return fmt(p.inductance * 1e-3, 'H');
    case 'fuse':
      return fmt(p.rating, 'A');
    case 'zener':
      return `${String(p.vz).replace('.', ',')} V`;
    case 'led':
    case 'sevenseg':
      return LED_NAMES[p.color] || '';
    case 'ldr':
      return `${p.lux} lx`;
    case 'ntc':
      return `${p.temperature} °C`;
    case 'supercap':
      return fmt(p.capacitance * 1e-6, 'F');
    case 'spdt':
      return p.toB ? '→B' : '→A';
    case 'reed':
      return p.magnet ? 'kapalı' : 'açık';
    case 'tilt':
      return p.tilted ? 'eğik (açık)' : 'dik (kapalı)';
    case 'speaker':
      return '8 Ω';
    case 'lm35':
      return `${p.temperature} °C`;
    case 'phototr':
      return `${p.lux} lx`;
    case 'dipswitch':
      return [1, 2, 3, 4].map((k) => (p[`s${k}`] ? '1' : '0')).join('');
    case 'switch':
      return p.closed ? 'Kapalı' : 'Açık';
    case 'button':
      return p.pressed ? 'Basılı' : '';
    case 'breadboard':
      return p.size === 'full' ? 'tam' : 'yarım';
    case 'perfboard':
    case 'stripboard':
      return (p.size || '20x14').replace('x', '×');
    case 'pcbkit':
      return { led: 'LED', flasher: '555', switch: 'NPN' }[p.kit] || '';
    default:
      return '';
  }
}
