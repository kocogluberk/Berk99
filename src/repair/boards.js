// Tamir tezgâhındaki kartlar ve nesneler (yalnız veri; DOM ve Three.js yok → testlerde de yüklenir).
// Birim: santimetre. x sağa, z kameraya doğru, y yukarı. Kartın üst yüzü y = TOP.
// Her parça: { id, kind, x, z, rot (derece, y ekseni), val (üstte yazan değer), ...biçim ayarları }.
// pins: prob ucunun değdiği noktalar (parça yerel koordinatında [dx, dz, y]); yoksa kind'a göre varsayılan.

export const TOP = 0.16;

// ---------------------------------------------------------------- pin haritaları
const row = (names, pitch, z, y = TOP + 0.02, x0 = null) => {
  const start = x0 ?? (-(names.length - 1) * pitch) / 2;
  return Object.fromEntries(names.map((n, i) => [n, [start + i * pitch, z, y]]));
};

/** Parçanın yerel pin konumları: { ad: [dx, dz, y] } */
export function pinMap(c) {
  if (c.pins) return c.pins;
  switch (c.kind) {
    case 'res':
    case 'diode':
    case 'ntc': {
      const L = c.len ?? 1.0;
      return { 1: [-L / 2 - 0.2, 0, TOP + 0.03], 2: [L / 2 + 0.2, 0, TOP + 0.03] };
    }
    case 'fuse':
      return { 1: [-1.25, 0, TOP + 0.55], 2: [1.25, 0, TOP + 0.55] };
    case 'ecap': {
      const r = c.r ?? 0.5;
      return { '+': [-r - 0.15, 0.1, TOP + 0.03], '−': [r + 0.15, 0.1, TOP + 0.03] };
    }
    case 'film':
      return { 1: [-(c.w ?? 1.3) / 2 - 0.15, 0, TOP + 0.03], 2: [(c.w ?? 1.3) / 2 + 0.15, 0, TOP + 0.03] };
    case 'bridge':
      return row(['~1', '+', '−', '~2'], 0.5, 0.55);
    case 'to220':
      return row(c.legs ?? ['G', 'D', 'S'], 0.254, 0.85, TOP + 0.05);
    case 'to92':
      return row(c.legs ?? ['E', 'B', 'C'], 0.127, 0.35, TOP + 0.05);
    case 'dip': {
      const n = c.n ?? 8;
      const out = {};
      for (let i = 0; i < n / 2; i++) {
        out[i + 1] = [-((n / 2 - 1) * 0.254) / 2 + i * 0.254, 0.42, TOP + 0.05];
        out[n - i] = [-((n / 2 - 1) * 0.254) / 2 + i * 0.254, -0.42, TOP + 0.05];
      }
      return out;
    }
    case 'sot223':
      return { IN: [-0.23, 0.52, TOP + 0.03], GND: [0, 0.52, TOP + 0.03], OUT: [0.23, 0.52, TOP + 0.03], TAB: [0, -0.45, TOP + 0.2] };
    case 'qfp':
      return { VCC: [-0.55, 0.78, TOP + 0.03], GND: [-0.35, 0.78, TOP + 0.03], IO: [0.78, 0.2, TOP + 0.03] };
    case 'usb':
      return { VBUS: [-0.14, 0.42, TOP + 0.02], GND: [0.14, 0.42, TOP + 0.02], SH: [0.42, 0.05, TOP + 0.05] };
    case 'btn':
      return { 1: [-0.42, -0.24, TOP + 0.02], 2: [0.42, -0.24, TOP + 0.02], 3: [-0.42, 0.24, TOP + 0.02], 4: [0.42, 0.24, TOP + 0.02] };
    case 'relay':
      return { A1: [-0.75, 0.55, TOP + 0.03], A2: [-0.75, -0.55, TOP + 0.03], COM: [0.85, 0, TOP + 0.03], NO: [0.85, 0.55, TOP + 0.03], NC: [0.85, -0.55, TOP + 0.03] };
    case 'term': {
      const n = c.n ?? 2;
      return row(
        Array.from({ length: n }, (_, i) => String(i + 1)),
        0.5,
        -0.05,
        TOP + 1.0,
      );
    }
    case 'header':
      return row(
        Array.from({ length: c.n ?? 4 }, (_, i) => String(i + 1)),
        0.254,
        0,
        TOP + 0.85,
      );
    case 'led':
    case 'smdled':
      return { A: [-0.2, 0.25, TOP + 0.03], K: [0.2, 0.25, TOP + 0.03] };
    case 'xfmr':
      return { P1: [-1.05, 0.75, TOP + 0.03], P2: [-1.05, -0.75, TOP + 0.03], S1: [1.05, 0.75, TOP + 0.03], S2: [1.05, -0.75, TOP + 0.03] };
    case 'choke':
    case 'toroid':
      return { 1: [-(c.r ?? 0.7) - 0.2, 0.3, TOP + 0.03], 2: [(c.r ?? 0.7) + 0.2, 0.3, TOP + 0.03] };
    case 'xtal':
      return { 1: [-0.25, 0, TOP + 0.03], 2: [0.25, 0, TOP + 0.03] };
    case 'cell':
      return { '+': [0, -(c.len ?? 6.5) / 2 - 0.05, 0.9], '−': [0, (c.len ?? 6.5) / 2 + 0.05, 0.9] };
    case 'motor':
      return { '+': [-0.5, 1.6, 1.6], '−': [0.5, 1.6, 1.6] };
    default:
      return {};
  }
}

const rotP = ([x, z], deg) => {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  // y ekseni etrafında dönüş (Three.js ile aynı yön: +açı x'i -z'ye çevirir)
  return [x * c + z * s, -x * s + z * c];
};

/** 'F1' (parçanın üstü) ya da 'F1.2' (pin) → dünya (kart) koordinatı [x, y, z]; bulunamazsa null */
export function pointOf(board, ref) {
  if (Array.isArray(ref)) return ref;
  const [id, pin] = String(ref).split('.');
  const c = board.comps.find((k) => k.id === id);
  if (!c) return null;
  if (pin == null) return [c.x, TOP + (c.h ?? heightOf(c)), c.z];
  const p = pinMap(c)[pin];
  if (!p) return null;
  const [dx, dz] = rotP([p[0], p[1]], c.rot || 0);
  return [c.x + dx, p[2] ?? TOP + 0.03, c.z + dz];
}

/** Parçanın yaklaşık yüksekliği (etiket ve kamera için) */
export function heightOf(c) {
  return (
    {
      res: 0.3,
      diode: 0.3,
      ntc: 0.9,
      fuse: 0.75,
      ecap: (c.hgt ?? 1.2) + 0.1,
      film: 1.0,
      bridge: 1.9,
      to220: c.sink ? 2.8 : 1.6,
      to92: 0.6,
      dip: 0.45,
      sot223: 0.2,
      qfp: 0.18,
      usb: 0.35,
      btn: 0.6,
      relay: 1.6,
      term: 1.05,
      header: 0.9,
      led: 0.9,
      smdled: 0.12,
      xfmr: 2.3,
      choke: 1.1,
      toroid: 0.7,
      xtal: 0.45,
      cell: 1.85,
      motor: 3.2,
      heatsink: 2.6,
      chip: 0.3,
    }[c.kind] ?? 0.5
  );
}

// ---------------------------------------------------------------- kartlar
export const BOARDS = {
  /** Anahtarlamalı güç kaynağı (adaptör) kartı: 230 V AC → 12 V DC */
  psu: {
    title: 'Anahtarlamalı güç kaynağı kartı (230 V → 12 V)',
    base: 'pcb',
    w: 15,
    d: 9.5,
    color: '#2f6b3a',
    comps: [
      { id: 'J1', kind: 'term', n: 2, x: -6.6, z: 2.6, rot: 90, val: 'AC', color: 0x2e7d32 },
      { id: 'CX1', kind: 'film', x: -5.2, z: 3.7, w: 1.6, val: '0,1µF X2', color: 0xf2c230 },
      { id: 'F1', kind: 'fuse', x: -5.2, z: 1.2, val: 'T2A 250V' },
      { id: 'NTC1', kind: 'ntc', x: -5.4, z: -0.8, val: '5D-9' },
      { id: 'LF1', kind: 'choke', x: -3.4, z: 3.0, r: 0.85, val: '10mH' },
      { id: 'BR1', kind: 'bridge', x: -3.0, z: 0.2, val: 'GBU4J' },
      { id: 'C1', kind: 'ecap', x: -2.2, z: -2.6, r: 0.9, hgt: 2.4, val: '100µF 400V', sleeve: 0x111827 },
      { id: 'R1', kind: 'res', x: -0.6, z: 3.6, val: '330kΩ', ohms: 330000 },
      { id: 'U1', kind: 'dip', n: 8, x: -0.2, z: 1.5, val: 'UC3842' },
      { id: 'R3', kind: 'res', x: 0.9, z: 0.2, rot: 90, val: '22Ω', ohms: 22, len: 0.8 },
      { id: 'R2', kind: 'res', x: 0.6, z: -1.1, val: '0,33Ω', ohms: 0.33, len: 1.2 },
      { id: 'Q1', kind: 'to220', x: 0.2, z: -3.0, sink: true, val: '10N60', legs: ['G', 'D', 'S'] },
      { id: 'T1', kind: 'xfmr', x: 2.9, z: 1.4, val: 'EE25' },
      { id: 'U2', kind: 'dip', n: 4, x: 2.6, z: -1.3, val: 'PC817' },
      { id: 'D2', kind: 'to220', x: 4.8, z: -3.0, sink: true, val: 'MBR20100', legs: ['A', 'K', 'A2'] },
      { id: 'C5', kind: 'ecap', x: 4.8, z: 1.0, r: 0.5, hgt: 1.3, val: '1000µF 25V', sleeve: 0x1e40af },
      { id: 'C6', kind: 'ecap', x: 5.95, z: 1.0, r: 0.5, hgt: 1.3, val: '1000µF 25V', sleeve: 0x1e40af },
      { id: 'L2', kind: 'toroid', x: 5.3, z: 3.1, r: 0.55, val: '4,7µH' },
      { id: 'U3', kind: 'to92', x: 3.9, z: -0.9, val: 'TL431' },
      { id: 'LED1', kind: 'led', x: 6.6, z: -1.6, color: 0x22c55e, val: '' },
      { id: 'J2', kind: 'term', n: 2, x: 6.7, z: 1.4, rot: -90, val: '12V', color: 0x2563eb },
    ],
    // bakır yollar: [x, z] noktaları (kart üstü, lehim maskesi altında açık renkli)
    traces: [
      [[-6.6, 2.35], [-5.9, 2.35], [-5.9, 1.2], [-6.45, 1.2]],
      [[-3.95, 1.2], [-3.4, 1.2], [-3.4, 0.75]],
      [[-6.6, 2.85], [-6.0, 2.85], [-6.0, 4.4], [-3.0, 4.4], [-3.0, 3.6]],
      [[-2.25, 0.75], [-2.25, -1.5]],
      [[-2.75, 0.75], [-2.75, -0.1], [-1.0, -0.1], [-1.0, -2.6]],
      [[-1.3, -2.5], [0.2, -2.15]],
      [[0.454, -2.15], [0.454, -1.1], [1.4, -1.1]],
      [[-1.3, 3.6], [-0.6, 2.6], [-0.58, 1.92]],
      [[0.18, 1.08], [0.9, 0.6]],
      [[0.9, -0.2], [-0.05, -2.15]],
      [[1.85, 0.65], [1.0, -2.3], [0.2, -2.3]],
      [[3.95, 2.15], [4.55, 2.15], [4.55, -2.15]],
      [[4.65, 1.1], [6.1, 1.1], [6.1, 1.15], [6.95, 1.15]],
      [[5.3, 2.4], [5.3, 1.1]],
      [[6.15, 1.1], [6.6, -1.35]],
      [[3.9, -0.55], [2.85, -0.88]],
    ],
    // kartta yalnız birincil (şebeke) taraf: güvenlik için yarı saydam kırmızı bölge
    zones: [{ x0: -7.4, x1: 1.7, z0: -4.6, z1: 4.6, label: '⚠ 230 V / 325 V DC' }],
    silk: [{ x: 1.95, z0: -4.4, z1: 4.4 }],
  },

  /** Mikrodenetleyicili kontrol kartı (5 V USB beslemeli, 3,3 V lojik, röle çıkışlı) */
  ctrl: {
    title: 'Kontrol kartı (USB 5 V, 3,3 V regülatör, MCU, röle)',
    base: 'pcb',
    w: 13,
    d: 8.5,
    color: '#1d4f8f',
    comps: [
      { id: 'J1', kind: 'usb', x: -6.0, z: 0.6, rot: 90, val: '' },
      { id: 'F1', kind: 'smdfuse', x: -4.7, z: 1.9, val: '500mA', pins: { 1: [-0.2, 0, TOP + 0.03], 2: [0.2, 0, TOP + 0.03] } },
      { id: 'C1', kind: 'ecap', x: -4.7, z: -1.1, r: 0.32, hgt: 0.7, val: '10µF', sleeve: 0x111827 },
      { id: 'U1', kind: 'sot223', x: -3.3, z: 0.7, val: 'AMS1117-3.3' },
      { id: 'C2', kind: 'ecap', x: -2.2, z: -1.1, r: 0.32, hgt: 0.7, val: '22µF', sleeve: 0x111827 },
      { id: 'U2', kind: 'qfp', x: 0.3, z: 0.6, val: 'MCU' },
      { id: 'Y1', kind: 'xtal', x: 0.3, z: -1.6, val: '16.000' },
      { id: 'J3', kind: 'header', n: 6, x: 0.3, z: 3.4, val: 'PROG' },
      { id: 'SW1', kind: 'btn', x: -3.8, z: -2.9, val: 'RESET' },
      { id: 'SW2', kind: 'btn', x: -1.8, z: -2.9, val: 'MODE', cap: 0x2563eb },
      { id: 'R5', kind: 'res', x: 2.1, z: -2.0, val: '330Ω', ohms: 330, len: 0.8 },
      { id: 'LED1', kind: 'led', x: 2.1, z: -3.2, color: 0x22c55e },
      { id: 'LED2', kind: 'led', x: 3.0, z: -3.2, color: 0xef4444 },
      { id: 'Q1', kind: 'to92', x: 2.6, z: 1.7, val: 'BC547', legs: ['E', 'B', 'C'] },
      { id: 'D1', kind: 'diode', x: 2.6, z: 3.2, val: '1N4148', len: 0.7 },
      { id: 'K1', kind: 'relay', x: 4.2, z: 0.8, val: '5V 10A' },
      { id: 'J2', kind: 'term', n: 3, x: 5.9, z: 0.8, rot: -90, val: 'NO C NC', color: 0x2563eb },
      // kart düzeyinde arıza bölgeleri: kopabilen yol (traces[3]: regülatör çıkışı → MCU) ve korozyon lekesi
      { id: 'TR', kind: 'trace', idx: 3, x: 0, z: 0, gap: [-1.9, 2.4], pins: { a: [-2.5, 2.4, TOP + 0.02], b: [-1.3, 2.4, TOP + 0.02] } },
      { id: 'COR', kind: 'corrosion', x: -2.7, z: -2.3, r: 1.7 },
    ],
    traces: [
      [[-5.6, 0.47], [-5.2, 0.47], [-5.2, 1.9], [-4.9, 1.9]],
      [[-4.5, 1.9], [-3.53, 1.9], [-3.53, 1.22]],
      [[-4.7, -0.95], [-4.7, 0.2], [-3.53, 0.2], [-3.53, 1.22]],
      [[-3.07, 1.22], [-3.07, 2.4], [-1.0, 2.4], [-0.25, 1.38]],
      [[-2.2, -0.95], [-2.2, 0.2], [-3.07, 0.2]],
      [[1.08, 0.8], [1.8, 0.8], [2.47, 1.35]],
      [[2.73, 1.35], [3.45, 1.35]],
      [[1.08, 0.4], [1.6, -1.3], [1.6, -2.0]],
      [[2.5, -2.0], [2.1, -2.95]],
      [[5.05, 0.8], [5.85, 0.8]],
      [[0.05, -1.6], [0.05, -0.18]],
      [[0.55, -1.6], [0.55, -0.18]],
      [[-3.38, -2.66], [-1.0, -2.0], [-0.35, -0.18]],
    ],
    zones: [],
    silk: [],
  },

  /** Kablo: cihaz gövdesi (kapak açık), klemens, gerilme önleyici, kablo ve fiş */
  cord: {
    title: 'Cihaz güç kablosu ve fiş',
    base: 'mat',
    w: 26,
    d: 14,
    comps: [
      { id: 'BOX', kind: 'enclosure', x: -6, z: -1.5, w: 9, d: 7, h: 3.2 },
      { id: 'TB1', kind: 'term', n: 3, x: -6.5, z: -1.6, rot: 90, val: 'L N PE', color: 0x9ca3af },
      { id: 'SR1', kind: 'grommet', x: -1.45, z: -1.6, val: '' },
      { id: 'W1', kind: 'cord', x: 0, z: 0, path: [[-1.45, -1.6], [2, -1.6], [5, -0.3], [8.5, 1.6], [11.5, 1.9]], val: '3×0,75 mm²' },
      { id: 'P1', kind: 'plug', x: 12.4, z: 1.9, rot: -90, val: '' },
    ],
    traces: [],
    zones: [],
    silk: [],
  },

  /** Li-ion batarya paketi: 3S2P 18650, nikel şeritler, BMS kartı */
  pack: {
    title: 'Li-ion batarya paketi (3S2P, 18650) ve BMS',
    base: 'mat',
    w: 20,
    d: 13,
    comps: [
      { id: 'B1a', kind: 'cell', x: -2.0, z: -1.05, len: 6.5, flip: false, wrap: 0x2563eb },
      { id: 'B1b', kind: 'cell', x: -2.0, z: 0.95, len: 6.5, flip: false, wrap: 0x2563eb },
      { id: 'B2a', kind: 'cell', x: 0.0, z: -1.05, len: 6.5, flip: true, wrap: 0x16a34a },
      { id: 'B2b', kind: 'cell', x: 0.0, z: 0.95, len: 6.5, flip: true, wrap: 0x16a34a },
      { id: 'B3a', kind: 'cell', x: 2.0, z: -1.05, len: 6.5, flip: false, wrap: 0x2563eb },
      { id: 'B3b', kind: 'cell', x: 2.0, z: 0.95, len: 6.5, flip: false, wrap: 0x2563eb },
      { id: 'BMS', kind: 'bms', x: 6.2, z: 0, val: '3S 20A' },
      { id: 'BAL', kind: 'balance', x: 0, z: 0, val: '' },
    ],
    traces: [],
    zones: [],
    silk: [],
  },

  /** Fırçalı DC motor (arka kapak açık) + pervane + sürücü kartı */
  fan: {
    title: 'Fırçalı DC motor ve pervane (arka kapak açık)',
    base: 'mat',
    w: 22,
    d: 13,
    comps: [
      { id: 'M1', kind: 'motor', x: -1.0, z: 0, val: '12V' },
      { id: 'BR', kind: 'brushes', x: -1.0, z: 0, val: '' },
      { id: 'FAN', kind: 'blade', x: -1.0, z: 0, val: '' },
      { id: 'CAP', kind: 'endcap', x: 4.6, z: 2.6, val: '' },
      { id: 'DRV', kind: 'minipcb', x: 5.6, z: -2.4, val: 'Sürücü' },
    ],
    traces: [],
    zones: [],
    silk: [],
  },

  /** Açılmış LED ampul: alüminyum LED kartı (12 seri LED) ve sürücü */
  led: {
    title: 'LED ampul: alüminyum LED kartı ve sürücü',
    base: 'mat',
    w: 20,
    d: 13,
    comps: [
      { id: 'PCB', kind: 'alupcb', x: -1.8, z: 0, r: 3.2, val: '' },
      ...Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        return { id: `D${i + 1}`, kind: 'smdled', x: +(-1.8 + Math.cos(a) * 2.15).toFixed(3), z: +(Math.sin(a) * 2.15).toFixed(3), rot: -((a * 180) / Math.PI) - 90 };
      }),
      { id: 'DRV', kind: 'minipcb', x: 4.6, z: 0.2, w: 3.4, d: 2.0, val: 'CC sürücü' },
      { id: 'CD', kind: 'ecap', x: 4.0, z: 0.2, r: 0.4, hgt: 1.0, val: '4,7µF 400V', sleeve: 0x111827, onBase: 0.3 },
    ],
    traces: [],
    zones: [],
    silk: [],
  },

  /** Soğutucu: ana kart üzerinde işlemci, alüminyum soğutucu ve fan */
  cooler: {
    title: 'İşlemci soğutması: soğutucu, termal macun ve fan',
    base: 'pcb',
    w: 14,
    d: 10,
    color: '#1f2937',
    comps: [
      { id: 'CPU', kind: 'chip', x: -1.2, z: 0, val: 'SoC' },
      { id: 'HS', kind: 'heatsink', x: -1.2, z: 0, val: '' },
      { id: 'FAN', kind: 'pcfan', x: -1.2, z: 0, val: '' },
      { id: 'J4', kind: 'header', n: 3, x: 4.2, z: -2.8, val: 'FAN' },
      { id: 'C11', kind: 'ecap', x: 4.0, z: 1.6, r: 0.4, hgt: 0.9, val: '470µF', sleeve: 0x111827 },
      { id: 'C12', kind: 'ecap', x: 5.0, z: 1.6, r: 0.4, hgt: 0.9, val: '470µF', sleeve: 0x111827 },
      { id: 'L1', kind: 'choke', x: 4.5, z: 3.2, r: 0.45, val: 'R47' },
    ],
    traces: [],
    zones: [],
    silk: [],
  },
};

export const boardById = (id) => BOARDS[id] || null;
