// Robot okulu pistleri. school: true → pist listesinde görünmez, yalnız okul adımlarında açılır.
import { TRACKS, SCENES } from '../robot/world.js';

const box = (x, z, w, h) => {
  const a = x - w / 2;
  const b = z - h / 2;
  return [[a, b, a + w, b], [a + w, b, a + w, b + h], [a + w, b + h, a, b + h], [a, b + h, a, b]];
};
const border = (w, h) => box(0, 0, w, h);
const GREEN = '#7fd6a0';
const zone = (x, z, w, h, label, color = GREEN) => ({ x, z, w, h, color, label, name: label });

export const SCHOOL_TRACKS = {
  'o-duz': {
    name: 'Okul: düz yol', kind: 'arena', size: { w: 340, h: 160 }, lines: [], walls: border(340, 160),
    zones: [zone(5, 0, 16, 60, '100 cm')],
    start: { x: -95, z: 0, th: 0 }, goalText: 'Yeşil şeritte dur (başlangıçtan 100 cm uzakta)',
  },
  'o-alan': {
    name: 'Okul: boş alan', kind: 'arena', size: { w: 340, h: 260 }, lines: [], walls: border(340, 260),
    zones: [zone(-50, -50, 26, 26, 'başlangıç', '#bcd4ff')],
    start: { x: -50, z: -50, th: 0 }, goalText: 'Boş alan: çizim ve dönüş denemeleri',
  },
  'o-duvar': {
    name: 'Okul: duvara yaklaş', kind: 'arena', size: { w: 340, h: 160 }, lines: [], walls: [...border(340, 160), ...box(110, 0, 12, 110)],
    zones: [zone(82, 0, 14, 60, '15–25 cm')],
    start: { x: -120, z: 0, th: 0 }, goalText: 'Duvara 15–25 cm kala dur',
  },
  'o-serit': {
    name: 'Okul: çizgileri say', kind: 'line', size: { w: 400, h: 140 },
    lines: [-90, -45, 0, 45, 90].map((x) => ({ pts: [[x, -45], [x, 45]], closed: false })), walls: border(400, 140),
    start: { x: -150, z: 0, th: 0 }, goalText: 'Üçüncü çizgide dur',
  },
  'o-engel': {
    name: 'Okul: engelli oda', kind: 'arena', size: { w: 320, h: 240 }, lines: [],
    walls: [...border(320, 240), ...box(10, -20, 40, 30), ...box(-60, 70, 30, 24), ...box(100, 60, 26, 40)],
    start: { x: -120, z: -20, th: 0 }, goalText: 'Hiçbir şeye çarpmadan dolaş',
  },
  'o-merdiven': {
    name: 'Okul: basamaklar', kind: 'arena', size: { w: 340, h: 260 }, lines: [], walls: border(340, 260),
    checks: [{ x: -60, z: -40, r: 10, label: '1' }, { x: 0, z: 10, r: 10, label: '2' }, { x: 60, z: 60, r: 10, label: '3' }],
    start: { x: -120, z: -90, th: 0 }, goalText: 'Basamakların dış köşelerindeki 1, 2 ve 3 noktalarından geç',
  },
  'o-kavsak': {
    name: 'Okul: kavşaklar', kind: 'line', size: { w: 340, h: 220 },
    lines: [{ pts: [[-150, 50], [140, 50]], closed: false }, { pts: [[-60, 85], [-60, -60]], closed: false }, { pts: [[40, 85], [40, -70]], closed: false }], walls: border(340, 220),
    start: { x: -140, z: 50, th: 0 }, goal: { x: 40, z: -66, r: 12 }, goalText: 'İkinci kavşakta sola dön ve çizginin sonuna ulaş',
  },
  'o-takip': {
    name: 'Okul: öndeki robot', kind: 'line', size: { w: 420, h: 120 },
    lines: [{ pts: [[-190, 0], [190, 0]], closed: false }], walls: border(420, 120),
    start: { x: -170, z: 0, th: 0 }, goalText: 'Öndeki robotu 30 cm arayla izle',
    leader: { r: 8, gap0: 45, target: 30, warm: 3, accel: 40, decel: 60, period: 30, profile: [[8, 18], [11, 0], [16, 22], [19, 0], [30, 0]] },
  },
};

for (const [id, tr] of Object.entries(SCHOOL_TRACKS)) {
  tr.id = id;
  tr.school = true;
  TRACKS[id] = tr;
  SCENES[id] = tr;
}
