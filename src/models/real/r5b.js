// r5b 3B modelleri (gerçek ölçülü): DIP entegreler gerçek üst baskılarıyla (JEDEC MS-001 gövde, pin 1 çentiği),
// LM334/LM385 TO-92, TDA2030A Pentawatt-5 (ST mekanik çizimi: gövde 10,4 × 9 × 4,6 mm, 1,7 mm bacak aralığı).
import * as THREE from 'three';
import { mm, M, at, rbox, decal, strip, extrudeXZ, circlePts } from './kit.js';
import { dipWith, pkg92 } from './passive.js';
import { localTerminals } from '../../parts/index.js';

const DIP_MARKS = {
  hc161: { lines: ['SN74HC161N'], sub: 'K2341  E4', logo: 'TI' },
  hc164: { lines: ['SN74HC164N'], sub: 'K2337  E4', logo: 'TI' },
  hc245: { lines: ['SN74HC245N'], sub: '2343  E4', logo: 'TI' },
  hc125: { lines: ['SN74HC125N'], sub: 'K2336', logo: 'TI' },
  hc574: { lines: ['SN74HC574N'], sub: '2339  E4', logo: 'TI' },
  cd4060: { lines: ['CD4060BE'], sub: '2334  G4', logo: 'TI' },
  cd4026: { lines: ['CD4026BE'], sub: '2321  G4', logo: 'TI' },
  cd4013: { lines: ['CD4013BE'], sub: '2340  G4', logo: 'TI' },
  lm311: { lines: ['LM311P'], sub: '2338 HN', logo: 'TI' },
  ne5532: { lines: ['NE5532P'], sub: '2342 KJ', logo: 'TI' },
  ca3140: { lines: ['CA3140EZ'], sub: 'H 2317' },
  ina128: { lines: ['INA128PA'], sub: 'BB  2336' },
  uln2803: { lines: ['ULN2803A'], sub: '2341 E4', logo: 'TI' },
  ir2110: { lines: ['IR2110'], sub: 'P 336D', logo: 'IR' },
};
const dipR5b = dipWith(DIP_MARKS);

/**
 * Pentawatt-5 dik montaj (TDA2030A): epoksi gövde 10,4 × 9 × 4,6 mm, arkada 1,3 mm nikel kaplı soğutma sekmesi
 * (−VS’ye bağlı) üstte 6,6 mm uzar ve Ø 3,75 mm delik taşır. Bacaklar 0,8 × 0,5 mm, 1,7 mm aralıkla çıkar;
 * 1-3-5 önde, 2-4 arkada iki sıraya bükülür (terminal konumları).
 */
export function pentawatt(c, marks = { logo: 'ST', lines: ['TDA2030A'], sub: 'GK 323  CHN' }) {
  const g = new THREE.Group();
  const pins = localTerminals(c).map((p) => [p.x, p.z]);
  const cx = pins.reduce((s, p) => s + p[0], 0) / pins.length;
  const cz = -0.25;
  const W = mm(10.4);
  const H = mm(9);
  const Tk = mm(4.6);
  const y0 = mm(3.5);
  const body = rbox(W, H, Tk, M.epoxy(), mm(0.35));
  g.add(at(body, cx, y0 + H / 2, cz));
  // soğutma sekmesi (gövdenin arka yüzünü kaplar, üstte delikli uzantı)
  const tabH = mm(15.6);
  const tabT = mm(1.3);
  const tab = extrudeXZ(
    [[-W / 2, 0], [W / 2, 0], [W / 2, tabH - mm(0.6)], [W / 2 - mm(0.6), tabH], [-W / 2 + mm(0.6), tabH], [-W / 2, tabH - mm(0.6)]],
    tabT,
    M.nickel(),
    [circlePts(0, tabH - mm(2.9), mm(1.875), 24)],
  );
  tab.rotation.set(-Math.PI / 2, 0, 0);
  tab.position.set(cx, y0, cz - Tk / 2 - mm(0.01));
  g.add(tab);
  // ön yüz baskısı: ST logosu, tip, tarih kodu
  const t = decal(W * 0.86, H * 0.72, (ctx, w, h) => {
    ctx.fillStyle = '#d4d6da';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `italic 800 ${h * 0.26}px Arial, sans-serif`;
    ctx.fillText(marks.logo, w / 2, h * 0.17);
    ctx.font = `600 ${h * 0.2}px Arial, sans-serif`;
    marks.lines.forEach((s, i) => ctx.fillText(s, w / 2, h * (marks.lines.length > 1 ? 0.42 + i * 0.2 : 0.5), w * 0.96));
    ctx.font = `600 ${h * 0.15}px Arial, sans-serif`;
    ctx.fillText(marks.sub, w / 2, h * 0.84, w * 0.96);
  }, { opacity: 0.85 });
  t.position.set(cx, y0 + H * 0.52, cz + Tk / 2 + mm(0.02));
  g.add(t);
  // bacaklar: gövde altında 1,7 mm aralık, omuz + bükülüp terminale iner
  pins.forEach(([px, pz], i) => {
    const sx = cx + (i - (pins.length - 1) / 2) * mm(1.7);
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(1.2), mm(1.6), mm(0.5)), M.tin()), sx, y0 - mm(0.8), cz));
    g.add(strip([sx, y0 - mm(1.6), cz], [sx, y0 - mm(2.2), cz], mm(0.8), mm(0.5)));
    g.add(strip([sx, y0 - mm(2.2), cz], [px, mm(0.7), pz], mm(0.8), mm(0.5)));
    g.add(strip([px, mm(0.7), pz], [px, 0, pz], mm(0.8), mm(0.5)));
  });
  g.userData.topY = y0 + tabH;
  return g;
}

export const MODELS = {
  ...Object.fromEntries(Object.keys(DIP_MARKS).map((k) => [k, { build: dipR5b }])),
  lm334: { build: pkg92(['LM334Z', '3J']) },
  lm385: { build: pkg92(['LM385', 'Z-1.2']) },
  tda2030: { build: (c) => pentawatt(c) },
};
