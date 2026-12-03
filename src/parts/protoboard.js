// Lehimlenebilir kartlar: delikli pertinaks, şeritli pertinaks (stripboard) ve baskı devre (PCB) kitleri.
// Breadboard gibi delikler terminaldir ve bacaklar deliklere oturur; ama bir bacak (ya da kablo ucu) pede ancak
// iyi bir lehim eklemiyle bağlanır. Eklem durumları props.joints içinde (delik indeksi → eklem) saklanır.
import { localTerminals } from './index.js';
import { KITS } from '../solder/kits.js';

export const PB_PITCH = 0.5;
export const PB_TOP = 0.22; // kart üst yüzeyi (1,6 mm kart + ayaklar)
const CONNECTS = new Set(['good', 'little', 'much', 'bridge']);
export const ROW_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const cache = new Map();

/** Izgara yerleşimi: { cols, rows, terms, strips?, kit?, nets (statik bağlantılar), width, depth } */
export function protoLayout(c) {
  const kind = c.type === 'stripboard' ? 'strip' : c.type === 'pcbkit' ? 'pcb' : 'perf';
  const kit = kind === 'pcb' ? KITS[c.props.kit] || KITS.led : null;
  const size = kind === 'pcb' ? c.props.kit || 'led' : c.props.size || '20x14';
  const key = `${kind}:${size}`;
  if (cache.has(key)) return cache.get(key);
  let cols, rows;
  if (kit) ({ cols, rows } = kit);
  else [cols, rows] = size.split('x').map(Number);
  // delikler sahne ızgarasına (0,5) otursun: çift sayıda delikte kart merkezi çeyrek aralık kayar (cx, cz)
  const x0 = -Math.floor(cols / 2) * PB_PITCH;
  const z0 = -Math.floor(rows / 2) * PB_PITCH;
  const cx = x0 + ((cols - 1) / 2) * PB_PITCH;
  const cz = z0 + ((rows - 1) / 2) * PB_PITCH;
  const terms = [];
  for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) terms.push({ x: x0 + col * PB_PITCH, z: z0 + r * PB_PITCH, name: `${ROW_LETTERS[r]}${col + 1}`, row: r, col });
  const L = { kind, cols, rows, terms, cx, cz, width: cols * PB_PITCH + 0.5, depth: rows * PB_PITCH + 0.5, idx: (col, r) => r * cols + col, kit: null, nets: [] };
  if (kit) L.kit = resolveKit(kit, L);
  cache.set(key, L);
  return L;
}

/** Kitteki parça yerlerini deliklere çevirir: { footprints: [{ ...fp, pos, holes }], pads, nets: [[delik…]] } */
function resolveKit(kit, L) {
  const holeAt = (x, z) => {
    const col = Math.round((x - L.terms[0].x) / PB_PITCH);
    const r = Math.round((z - L.terms[0].z) / PB_PITCH);
    if (col < 0 || r < 0 || col >= L.cols || r >= L.rows) throw new Error(`Kit dışı bacak: ${kit.name}`);
    return L.idx(col, r);
  };
  const rotate = (p, rot) => {
    const a = (rot * Math.PI) / 2;
    const ca = Math.round(Math.cos(a));
    const sa = Math.round(Math.sin(a));
    return { x: p.x * ca + p.z * sa, z: -p.x * sa + p.z * ca, name: p.name };
  };
  const pinOf = new Map();
  const footprints = kit.footprints.map((fp) => {
    const lt = localTerminals({ type: fp.type, props: { ...fp.props } }).map((p) => rotate(p, fp.rot || 0));
    const h0 = L.terms[L.idx(fp.at[0], fp.at[1])];
    const pos = { x: h0.x - lt[0].x, z: h0.z - lt[0].z };
    const holes = lt.map((p) => holeAt(pos.x + p.x, pos.z + p.z));
    lt.forEach((p, i) => {
      pinOf.set(`${fp.ref}.${i + 1}`, holes[i]);
      pinOf.set(`${fp.ref}.${p.name}`, holes[i]);
      const short = String(p.name).split(' ')[0];
      if (!pinOf.has(`${fp.ref}.${short}`)) pinOf.set(`${fp.ref}.${short}`, holes[i]);
    });
    return { ...fp, pos, holes };
  });
  const pads = kit.pads.map((p) => ({ ...p, hole: L.idx(p.at[0], p.at[1]) }));
  for (const p of pads) pinOf.set(p.name, p.hole);
  const nets = kit.nets.map((n) =>
    n.map((s) => {
      if (s.startsWith('@')) {
        const [col, r] = s.slice(1).split(',').map(Number);
        return L.idx(col, r);
      }
      const h = pinOf.get(s);
      if (h === undefined) throw new Error(`Kit ${kit.name}: bilinmeyen uç ${s}`);
      return h;
    }),
  );
  L.nets = nets;
  return { ...kit, footprints, pads, nets };
}

/** Şerit grupları (stripboard): her satır, kesik noktalarında bölünür; kesilen delik şeritten ayrılır */
function stripGroups(c, L) {
  const cuts = new Set(c.props.cuts || []);
  const out = [];
  for (let r = 0; r < L.rows; r++) {
    let g = [];
    for (let col = 0; col < L.cols; col++) {
      const i = L.idx(col, r);
      if (cuts.has(i)) {
        if (g.length > 1) out.push(g);
        g = [];
        continue;
      }
      g.push(i);
    }
    if (g.length > 1) out.push(g);
  }
  return out;
}

/** Kartın elektriksel bağlantı grupları: şeritler / izler (kalkmış pedler hariç) + lehim köprüleri */
export function protoLinks(c) {
  const L = protoLayout(c);
  const joints = c.props.joints || {};
  const lifted = (i) => !!joints[i]?.lifted;
  const base = L.kind === 'strip' ? stripGroups(c, L) : L.kind === 'pcb' ? L.nets : [];
  const out = [];
  for (const g of base) {
    const k = g.filter((i) => !lifted(i));
    if (k.length > 1) out.push(k);
  }
  const ok = (i) => Number.isInteger(i) && i >= 0 && i < L.terms.length;
  for (const [k, j] of Object.entries(joints)) {
    const i = Number(k);
    if (j?.q === 'bridge' && ok(i) && ok(j.to) && i !== j.to && !lifted(i) && !lifted(j.to)) out.push([i, j.to]);
  }
  return out;
}

/** Bu delikteki bacak / kablo ucu pede bağlı mı? */
export function jointConnects(c, t) {
  const j = c.props.joints?.[t];
  return !!j && !j.lifted && CONNECTS.has(j.q);
}

const common = {
  prefix: 'PB',
  category: 'Montaj',
  breadboard: true,
  solderable: true,
  topY: PB_TOP,
  termY: PB_TOP,
  terminals: (c) => protoLayout(c).terms,
  links: protoLinks,
  jointConnects,
};

export const PARTS = [
  {
    ...common,
    type: 'perfboard',
    name: 'Delikli pertinaks',
    desc: 'Lehimli devre kartı: her delikte ayrı bir bakır ped vardır, pedler birbirine bağlı değildir. Parçaları yerleştir, Havya aracıyla bacakları pede lehimle; bağlantıları kablo ya da lehim köprüsüyle yap.',
    defaults: () => ({ size: '20x14', joints: {} }),
    schema: [
      {
        key: 'size',
        label: 'Boyut',
        kind: 'select',
        rebuild: true,
        options: [
          ['20x14', '20 × 14 delik (5 × 3,5 cm)'],
          ['30x20', '30 × 20 delik (7,5 × 5 cm)'],
        ],
      },
    ],
  },
  {
    ...common,
    type: 'stripboard',
    name: 'Şeritli pertinaks',
    desc: 'Her satırdaki delikler bir bakır şeritle bağlıdır (breadboard gibi ama lehimli). Şerit kesici ile bir delikte şeridi kesip devreyi ayırabilirsin.',
    defaults: () => ({ size: '20x14', joints: {}, cuts: [] }),
    schema: [
      {
        key: 'size',
        label: 'Boyut',
        kind: 'select',
        rebuild: true,
        options: [
          ['20x14', '20 × 14 delik'],
          ['30x20', '30 × 20 delik'],
        ],
      },
    ],
  },
  {
    ...common,
    prefix: 'PCB',
    type: 'pcbkit',
    name: 'Baskı devre kiti (PCB)',
    desc: 'Hazır bakır izli baskı devre kartı. Beyaz baskı parçaların yerini gösterir; parçaları yerlerine tak ve tüm bacakları lehimle.',
    defaults: () => ({ kit: 'led', joints: {} }),
    schema: [
      {
        key: 'kit',
        label: 'Kit',
        kind: 'select',
        rebuild: true,
        options: Object.entries(KITS).map(([k, v]) => [k, v.name]),
      },
    ],
  },
];
