// Drone görevleri: Arduino-benzeri C koduyla otonom uçuş (mevcut CInterp yorumlayıcısı, sanal uçuş kartı).
// Kullanıcı koordinatları: X doğu, Y kuzey (m), yükseklik h (m, kalkış noktasına göre).
// Engelleyici çağrılar (kalkis, git, ileri, don, in, bekle) drone işi bitirene kadar programı bekletir.
import { yuzde } from './ek.js';
import { parseC } from '../mcu/cparser.js';
import { CInterp, cFormat } from '../mcu/cinterp.js';
import { CodeError } from '../mcu/lexer.js';
import { DroneBody, rng } from './dynamics.js';
import { FlightController, stepFlight, DT } from './fc.js';
import { G, analyze } from './design.js';
import { ring, tree, box, zone, pipe, inZone, nearestOnPath, toW, SCENERY } from './field.js';
import { MISSIONS2, MISSION_API2 } from './missions2.js';

export { ring, tree, box, inZone, nearestOnPath, SCENERY };

const STMT = 4e-6;
const D2R = Math.PI / 180;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Hareketli aracın güvertesindeki işaretin konumu (X doğu, Y kuzey). */
export function deckMarker(m, t) {
  const p = m.mover(t);
  return { X: p.X + m.deck.off * Math.cos(p.heading), Y: p.Y + m.deck.off * Math.sin(p.heading), p };
}

export const MISSIONS = {
  halka: {
    name: 'Halka parkuru',
    desc: 'Dört halkanın ortasından sırayla geç, sonra kalkış pistine in. Süre ve sıra puanlanır.',
    limit: 150,
    obstacles: () => [ring(1, 8, 0, 3, 0), ring(2, 16, 8, 4, 90), ring(3, 8, 16, 5, 180), ring(4, 0, 8, 3, 270), ...SCENERY],
    pads: [{ X: 0, Y: 0, r: 1, kind: 'home' }],
    code: `// Halka parkuru: halkaların ortasından sırayla geç
// Koordinatlar: X doğu, Y kuzey (metre), h yükseklik
void setup() {
  Serial.begin(9600);
  hizAyarla(4);          // m/s
  kalkis(3);             // 3 m yüksel
  git(4, 0, 3);          // 1. halkanın önü
  git(12, 0, 3);         // 1. halkadan geç
  git(16, 4, 4);
  git(16, 12, 4);        // 2. halka
  git(12, 16, 5);
  git(4, 16, 5);         // 3. halka
  git(0, 12, 3);
  git(0, 4, 3);          // 4. halka
  git(0, 0, 2);
  Serial.print("Pil: %");
  Serial.println(pil());
  in();
}

void loop() {}
`,
  },
  inis: {
    name: 'Hassas iniş',
    desc: 'Kuzeydoğudaki iniş pistinin tam ortasına in. Merkeze uzaklık puanlanır (≤ 0,3 m tam puan).',
    limit: 90,
    obstacles: () => [box(10, 6, 3, 3, 4, 'Depo binası'), ...SCENERY],
    pads: [
      { X: 0, Y: 0, r: 1, kind: 'home' },
      { X: 18, Y: 12, r: 1.5, kind: 'target' },
    ],
    code: `// Hassas iniş: (18, 12) noktasındaki pistin ortasına in
void setup() {
  Serial.begin(9600);
  kalkis(6);             // binanın (4 m) üstünden geç
  hizAyarla(5);
  git(18, 12, 6);
  git(18, 12, 2);        // alçal, konumu oturt
  bekle(1500);           // sallanma dursun
  Serial.print("Konum: ");
  Serial.print(konumX());
  Serial.print(", ");
  Serial.println(konumY());
  in();
}

void loop() {}
`,
    score(run) {
      const d = Math.hypot(run.body.pos[0] - 18, -run.body.pos[2] - 12);
      const landed = !run.fc.armed && run.body.pos[1] < 0.05 && !run.body.crashed;
      if (!landed) return { ok: false, score: 0, text: 'Pistte inmedi.' };
      const score = Math.round(Math.max(0, Math.min(100, 100 - Math.max(0, d - 0.3) * 60)));
      return { ok: d < 1.5, score, text: `Merkeze uzaklık ${d.toFixed(2)} m` };
    },
  },
  teslimat: {
    name: 'Paket teslimatı',
    desc: 'Paketi (kalkış ağırlığının %20\'si) teslimat alanına bırak, eve dön ve in. Bırakınca drone hafifler.',
    limit: 160,
    payload: 0.2,
    obstacles: () => [box(-4, 12, 4, 6, 5, 'Bina'), tree(-12, 20, 7), ...SCENERY],
    pads: [
      { X: 0, Y: 0, r: 1, kind: 'home' },
      { X: -10, Y: 24, r: 2, kind: 'drop' },
    ],
    code: `// Paket teslimatı: (-10, 24) alanına bırak, eve dön
void setup() {
  Serial.begin(9600);
  hizAyarla(5);
  kalkis(7);             // binanın üstünden uç
  git(-10, 24, 7);
  git(-10, 24, 2);       // paketi alçaktan bırak
  yukBirak();
  Serial.println("Paket bırakıldı");
  git(-10, 24, 7);
  git(0, 0, 7);
  in();
}

void loop() {}
`,
    score(run) {
      const drop = run.drops[0];
      const home = Math.hypot(run.body.pos[0], run.body.pos[2]);
      const landed = !run.fc.armed && run.body.pos[1] < 0.05 && !run.body.crashed;
      if (!drop) return { ok: false, score: 0, text: 'Paket bırakılmadı.' };
      const d = Math.hypot(drop.X + 10, drop.Y - 24);
      const inZone = d < 2;
      const score = (inZone ? 60 : 0) + (drop.h < 3 ? 10 : 0) + (landed && home < 2 ? 30 : 0);
      return { ok: inZone && landed && home < 3, score, text: `Paket alana ${d.toFixed(1)} m, eve ${home.toFixed(1)} m` };
    },
  },
  ikmal: {
    name: 'Rüzgârda hava ikmali',
    desc: 'Dağdaki ekibe ilaç kutusunu paraşütle bırak: hedef (0, 30), etrafı ağaçlarla çevrili, 12 m’nin altına inmek yasak. Paraşütlü paket ~4 m/s ile iner ve rüzgârla birlikte sürüklenir. Rüzgârı anemometreyle (ruzgarX/Y) ölç, düşüş süresini hesapla ve bırakma noktasını rüzgâra karşı kaydır; sonra eve dön.',
    limit: 120,
    wind: [3.2, 0, 2.4],
    gust: 0.2,
    payload: 0.12,
    airdrop: { sink: 4, tauV: 0.35, tauH: 0.6, minAlt: 12, target: [0, 30] },
    obstacles: () => [tree(-5, 26, 9), tree(5, 34, 10), tree(4, 25, 8), tree(-4, 35, 9), ...SCENERY],
    pads: [
      { X: 0, Y: 0, r: 1, kind: 'home' },
      { X: 0, Y: 30, r: 2, kind: 'drop' },
    ],
    code: `// Rüzgârda hava ikmali: paketi (0, 30) hedefine paraşütle bırak.
// Paket bırakıldığı yükseklikten ~4 m/s ile iner; düşerken yatayda rüzgârla birlikte gider.
// Sürüklenme ≈ rüzgâr × düşüş süresi → bırakma noktasını rüzgâra KARŞI o kadar kaydır.
const float TX = 0, TY = 30;
const float H = 14;           // bırakma yüksekliği (12 m altı yasak)
const float INIS = 4.0;       // paraşütle iniş hızı (m/s)

void setup() {
  Serial.begin(9600);
  hizAyarla(5);
  kalkis(H);
  git(TX, TY - 8, H);         // hedefin önüne gel, rüzgârı ölç
  float wx = 0, wy = 0;
  for (int i = 0; i < 40; i++) { // 4 s ortalama: hamleleri bastır
    wx += ruzgarX(); wy += ruzgarY();
    bekle(100);
  }
  wx /= 40; wy /= 40;
  // düşüş süresi h / 4 m/s; paket rüzgâr hızına ~0,6 s'de yetişir, o kadar az sürüklenir
  float t = irtifa() / INIS - 0.3;
  float bx = TX - wx * t, by = TY - wy * t;
  Serial.print("Rüzgâr "); Serial.print(wx); Serial.print(", "); Serial.print(wy);
  Serial.print(" m/s → bırakma noktası "); Serial.print(bx); Serial.print(", "); Serial.println(by);
  git(bx, by, H);
  bekle(1500);                // dur: paketin ilk hızı drone'un hızıdır
  yukBirak();
  bekle(4000);                // paket insin
  eveDon();
}

void loop() {}
`,
    score(run) {
      const drop = run.drops[0];
      const home = Math.hypot(run.body.pos[0], run.body.pos[2]);
      const landed = !run.fc.armed && run.body.pos[1] < 0.05 && !run.body.crashed;
      if (!drop) return { ok: false, score: 0, text: 'Paket bırakılmadı.' };
      if (run.lowAlt) return { ok: false, score: 0, text: `Hedef çevresinde 12 m’nin altına inildi (${run.lowAlt.toFixed(1)} m).` };
      if (!Number.isFinite(drop.X)) return { ok: false, score: 0, text: 'Paket henüz inmedi.' };
      const d = Math.hypot(drop.X - 0, drop.Y - 30);
      const score = Math.round(Math.max(0, Math.min(100, 100 - Math.max(0, d - 1) * 12)) - (landed && home < 2 ? 0 : 30));
      return { ok: d < 3 && landed && home < 3, score: Math.max(0, score), text: `Paket hedefe ${d.toFixed(1)} m (bırakma ${drop.h.toFixed(0)} m), eve ${home.toFixed(1)} m` };
    },
  },
  kare: {
    name: 'Kare çiz',
    desc: '10 m kenarlı bir kare çiz (köşe (0,0) → (10,0) → (10,10) → (0,10)) ve başladığın yere in. İzin kareye uzaklığı puanlanır.',
    limit: 120,
    obstacles: () => [...SCENERY],
    pads: [{ X: 0, Y: 0, r: 1, kind: 'home' }],
    code: `// Kare: döngü ve dönüşle
void setup() {
  Serial.begin(9600);
  hizAyarla(3);
  kalkis(3);
  for (int i = 0; i < 4; i++) {
    ileri(10);           // burnun baktığı yöne 10 m
    don(-90);            // sola 90° (eksi = sola)
  }
  in();
}

void loop() {}
`,
    score(run) {
      // izin her noktasının kare kenarına uzaklığı
      const pts = run.trail.filter((p) => p.h > 1.5);
      if (pts.length < 20) return { ok: false, score: 0, text: 'Kare çizilmedi.' };
      const seg = (px, py, ax, ay, bx, by) => {
        const vx = bx - ax;
        const vy = by - ay;
        const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)));
        return Math.hypot(px - ax - t * vx, py - ay - t * vy);
      };
      const C = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
      let sum = 0;
      for (const p of pts) {
        let m = Infinity;
        for (let i = 0; i < 4; i++) m = Math.min(m, seg(p.X, p.Y, ...C[i], ...C[i + 1]));
        sum += m;
      }
      const avg = sum / pts.length;
      const cover = [[10, 0], [10, 10], [0, 10]].every(([x, y]) => pts.some((p) => Math.hypot(p.X - x, p.Y - y) < 1.5));
      // GPS ±1 m: konum tutmanın gürültü tabanı ~0,3 m; bu payın üstündeki sapma puan kaybettirir
      const score = cover ? Math.round(Math.max(0, Math.min(100, 100 - Math.max(0, avg - 0.3) * 70))) : 0;
      const home = !run.fc.armed && run.body.onGround && Math.hypot(run.body.pos[0], run.body.pos[2]) < 3;
      return { ok: cover && avg < 0.6 && home, score: home ? score : Math.min(score, 40), text: `Ortalama sapma ${avg.toFixed(2)} m${cover ? '' : ', köşelere varılmadı'}${home ? '' : '; başladığın yere inilmedi'}` };
    },
  },
  ruzgar: {
    name: 'Rüzgârlı gün',
    desc: '6 m/s rüzgâr ve sağanakta 5 m yükseklikte 20 s konum tut. Ortalama sapma puanlanır.',
    limit: 70,
    wind: [-4.5, 0, -4],
    gust: 0.7,
    obstacles: () => [...SCENERY],
    pads: [{ X: 0, Y: 0, r: 1, kind: 'home' }],
    code: `// Rüzgârda konum tut: GPS'li konum tutma 20 s
void setup() {
  Serial.begin(9600);
  kalkis(5);
  unsigned long t0 = millis();
  while (millis() - t0 < 20000) {
    Serial.print("Sapma (m): ");
    Serial.println(sqrt(konumX() * konumX() + konumY() * konumY()));
    bekle(2000);
  }
  in();
}

void loop() {}
`,
    score(run) {
      const pts = run.trail.filter((p) => p.t > run.holdFrom && p.t < run.holdFrom + 20 && p.h > 3);
      if (pts.length < 50) return { ok: false, score: 0, text: '20 s havada kalınmadı.' };
      const avg = pts.reduce((s, p) => s + Math.hypot(p.X, p.Y), 0) / pts.length;
      return { ok: avg < 1.5, score: Math.round(Math.max(0, 100 - avg * 40)), text: `Ortalama sapma ${avg.toFixed(2)} m` };
    },
  },
  kesif: {
    name: 'Fotoğraf keşfi',
    desc: 'Haritadaki dört keşif işaretinin her birinin üstünden 4–10 m yükseklikte fotoğraf çek (fotografCek), sonra eve dönüp in.',
    limit: 150,
    targets: [[12, -6], [22, 8], [6, 18], [-10, 8]],
    obstacles: () => [box(14, 2, 3, 4, 6, 'Su deposu'), ...SCENERY],
    pads: [
      { X: 0, Y: 0, r: 1, kind: 'home' },
      ...[[12, -6], [22, 8], [6, 18], [-10, 8]].map(([X, Y], i) => ({ X, Y, r: 1.2, kind: 'photo', label: i + 1 })),
    ],
    code: `// Fotoğraf keşfi: dört işaretin üstünden fotoğraf çek
// Diziler ve döngüyle: her hedefe git, sallanma dursun, çek
float hx[4] = {12, 22, 6, -10};
float hy[4] = {-6, 8, 18, 8};

void setup() {
  Serial.begin(9600);
  hizAyarla(6);
  kalkis(8);               // su deposu (6 m) üstünden güvenle uç
  for (int i = 0; i < 4; i++) {
    git(hx[i], hy[i], 8);
    bekle(600);            // görüntü bulanık olmasın
    fotografCek();
  }
  eveDon();
}

void loop() {}
`,
    score(run) {
      const T = MISSIONS.kesif.targets;
      const got = T.map(([X, Y]) => run.photos.some((p) => Math.hypot(p.X - X, p.Y - Y) < 2 && p.h >= 4 && p.h <= 10));
      const n = got.filter(Boolean).length;
      const home = Math.hypot(run.body.pos[0], run.body.pos[2]);
      const landed = !run.fc.armed && run.body.pos[1] < 0.05 && !run.body.crashed && home < 2.5;
      const t = run.landT ?? run.t;
      const score = Math.max(0, Math.min(100, n * 20 + (landed ? 20 : 0) - (n === 4 ? Math.max(0, Math.round((t - 80) / 3)) : 0)));
      return { ok: n === 4 && landed, score, text: `${n}/4 hedef fotoğraflandı${landed ? '' : ', eve inilmedi'}, süre ${t.toFixed(1)} s` };
    },
  },
  takip: {
    name: 'Araç takibi',
    desc: 'Elips yolda dolaşan kara aracını 3–8 m yükseklikte izle: 15.–55. saniyeler arasında aracın üstünde kal (hedefX/hedefY), sonra eve dönüp in.',
    limit: 120,
    obstacles: () => [...SCENERY],
    pads: [{ X: 0, Y: 0, r: 1, kind: 'home' }],
    // araç: (0, 15) merkezli 12 × 7 m elips, ~2 m/s; 60. saniyede durur
    mover(t) {
      const w = 0.2;
      const tt = Math.min(Math.max(0, t), 60);
      const a = w * tt - Math.PI / 2;
      const X = 12 * Math.cos(a);
      const Y = 15 + 7 * Math.sin(a);
      const moving = t > 0 && t < 60;
      const vx = moving ? -12 * w * Math.sin(a) : 0;
      const vy = moving ? 7 * w * Math.cos(a) : 0;
      return { X, Y, vx, vy, heading: Math.atan2(7 * Math.cos(a), -12 * Math.sin(a)) };
    },
    code: `// Araç takibi: hareketli aracın üstünde kal
// hedefX(), hedefY(): aracın konumu (m) — araçtaki GPS vericisinden
// yonel(x, y, h): beklemeden hedef ver (git() gibi varmayı beklemez)
void setup() {
  Serial.begin(9600);
  hizAyarla(6);
  kalkis(5);
  float eskiX = hedefX(), eskiY = hedefY();
  unsigned long son = millis();
  while (millis() < 58000) {
    float x = hedefX(), y = hedefY();
    float dt = (millis() - son) / 1000.0;
    // aracın hızını kestir ve biraz ilerisini hedefle (öngörü)
    float vx = 0, vy = 0;
    if (dt > 0) { vx = (x - eskiX) / dt; vy = (y - eskiY) / dt; }
    yonel(x + vx * 0.8, y + vy * 0.8, 5);
    eskiX = x; eskiY = y; son = millis();
    bekle(100);
  }
  Serial.println("Takip bitti, eve dönüyorum");
  eveDon();
}

void loop() {}
`,
    score(run) {
      const S = run.follow || [];
      const landed = !run.fc.armed && run.body.pos[1] < 0.05 && !run.body.crashed;
      const home = Math.hypot(run.body.pos[0], run.body.pos[2]);
      if (S.length < 20) return { ok: false, score: 0, text: 'Takip penceresi (15–55 s) tamamlanmadı.' };
      const good = S.filter((s) => s.d < 3 && s.h >= 3 && s.h <= 8).length / S.length;
      const avg = S.reduce((a, s) => a + s.d, 0) / S.length;
      const pct = Math.round(good * 100);
      if (good < 0.6) return { ok: false, score: 0, text: `Aracın üstünde kalma %${pct} (en az %60), ortalama uzaklık ${avg.toFixed(1)} m` };
      if (!landed || home > 3) return { ok: false, score: 0, text: `Takip %${pct}; ama eve inilmedi.` };
      const score = Math.round(Math.max(0, Math.min(100, good * 100 - Math.max(0, avg - 1) * 12)));
      return { ok: true, score, text: `Aracın üstünde %${pct}, ortalama uzaklık ${avg.toFixed(1)} m` };
    },
  },
  platform: {
    name: 'Hareketli araca iniş',
    desc: 'Oval yolda ~1,2 m/s giden aracın güvertesindeki işarete in. Aşağı bakan kamera işareti yakından görür (isaretGor, isaretX/Y); üstteyken motorKapat() ile bırak. İşaret merkezine uzaklık puanlanır.',
    limit: 110,
    obstacles: () => [...SCENERY],
    pads: [{ X: 0, Y: 0, r: 1, kind: 'home' }],
    // araç: (0, 14) merkezli 14 × 9 m oval, ~1,2 m/s; durmaz
    mover(t) {
      const w = 0.1;
      const a = w * Math.max(0, t) - Math.PI / 2;
      const X = 14 * Math.cos(a);
      const Y = 14 + 9 * Math.sin(a);
      const vx = -14 * w * Math.sin(a);
      const vy = 9 * w * Math.cos(a);
      return { X, Y, vx, vy, heading: Math.atan2(vy, vx) };
    },
    // güverte: aracın üstü (1,6 × 1,0 m, 0,68 m yükseklik); işaret burnun 0,3 m gerisinde
    deck: { off: -0.3, top: 0.68, hx: 0.8, hz: 0.5 },
    code: `// Hareketli araca iniş
// hedefX/Y(): aracın konumu (araçtaki GPS vericisi) — yaklaşmak için
// isaretGor(): kamera güvertedeki işareti görüyor mu (alçakta, yakında)
// isaretX/Y(): işaretin drone'a göre konumu (m, doğu/kuzey) — cm hassasiyet
// motorKapat(): motorları durdur (üstündeyken bırakmak için)
void setup() {
  Serial.begin(9600);
  hizAyarla(6);
  kalkis(4);
  float h = 4;
  int alcak = 0;          // güvertenin üstünde kaç döngüdür bekliyor
  // lidar varsa irtifa alttaki yüzeyden (güverteden) ölçülür; yoksa barometre: yerden
  float taban = mesafe() >= 0 ? 0 : 0.68;
  float eskiX = hedefX(), eskiY = hedefY();
  unsigned long son = millis();
  while (millis() < 100000) {
    float x = hedefX(), y = hedefY();
    float dt = (millis() - son) / 1000.0;
    float vx = 0, vy = 0;
    if (dt > 0) { vx = (x - eskiX) / dt; vy = (y - eskiY) / dt; }
    eskiX = x; eskiY = y; son = millis();
    float hx = x, hy = y;
    if (isaretGor()) {
      float ix = isaretX(), iy = isaretY();
      hx = konumX() + ix;
      hy = konumY() + iy;
      float d = sqrt(ix * ix + iy * iy);
      if (d < 0.4 && h > taban + 0.2) h = h - 0.05;   // ortadaysan alçal
      if (d > 1.0 && h < 3) h = h + 0.1;      // kaçırdıysan yüksel
      if (h <= taban + 0.2) alcak++; else alcak = 0;
      // güvertenin ~20 cm üstünde 1 s oturduysa ve tam ortadaysa bırak
      if (alcak > 10 && d < 0.25 && irtifa() < taban + 0.35) {
        motorKapat();
        break;
      }
    }
    yonel(hx + vx * 0.6, hy + vy * 0.6, h);   // aracın biraz önünü hedefle
    bekle(100);
  }
  Serial.println("Araca indim!");
}

void loop() {}
`,
    score(run) {
      const b = run.body;
      if (!b.onPlatform || run.fc.armed) return { ok: false, score: 0, text: 'Aracın üstüne inilmedi.' };
      const m = deckMarker(run.mission, run.t);
      const d = Math.hypot(b.pos[0] - m.X, -b.pos[2] - m.Y);
      const score = Math.round(Math.max(0, Math.min(100, 100 - Math.max(0, d - 0.15) * 120)));
      return { ok: true, score, text: `Güvertede; işarete uzaklık ${d.toFixed(2)} m` };
    },
  },
  devriye: {
    name: 'Pil bütçeli devriye',
    desc: 'Pil yıpranmış: tam dolu ama kapasitesi düşük. Sekiz devriye noktasını sırayla dolaş (her biri +10 puan) ve pil bitmeden eve dön (+20). Pil kritik düzeye inerse drone olduğu yere iner: görev başarısız. Ne zaman dönmen gerektiğini pil() ile hesapla.',
    limit: 240,
    obstacles: () => [...SCENERY],
    // yıpranmış pil: tam dolu ama kapasite ~52 s askıya yetecek kadar (~52 s, tasarıma göre); sekiz noktanın hepsine yetmez
    capacity: (A) => Math.min(1, (52 * 0.8) / (0.9 * Math.max(0.5, A.tHover) * 60)),
    points: [[14, 4], [22, 14], [12, 24], [-2, 28], [-14, 20], [-22, 8], [-18, -6], [-6, -12]],
    pads: [
      { X: 0, Y: 0, r: 1, kind: 'home' },
      ...[[14, 4], [22, 14], [12, 24], [-2, 28], [-14, 20], [-22, 8], [-18, -6], [-6, -12]].map(([X, Y], i) => ({ X, Y, r: 1.2, kind: 'photo', label: String(i + 1) })),
    ],
    code: `// Pil bütçeli devriye: kaç noktaya gidip güvenle dönebilirim?
// pil(): kalan şarj (%). Kendi tüketimini ölç: harcanan % / geçen süre.
float px[] = {14, 22, 12, -2, -14, -22, -18, -6};
float py[] = {4, 14, 24, 28, 20, 8, -6, -12};
const float HIZ = 5;        // m/s
const float YEDEK = 12;     // % güvenlik payı (iniş + ölçüm hatası)

void setup() {
  Serial.begin(9600);
  hizAyarla(HIZ);
  int bas = pil();
  unsigned long t0 = millis();
  kalkis(10);            // ağaçların (en çok 8 m) üstünde uç
  for (int i = 0; i < 8; i++) {
    float gecen = (millis() - t0) / 1000.0;
    float oran = (bas - pil()) / gecen;           // %/s
    if (oran < 0.2) oran = 0.2;                   // ilk ölçüm kaba: alt sınır
    float x = konumX(), y = konumY();
    float d1 = sqrt(pow(px[i] - x, 2) + pow(py[i] - y, 2));
    float d2 = sqrt(px[i] * px[i] + py[i] * py[i]);
    float gerek = oran * ((d1 + d2) / HIZ + 12);  // git + eve dön + iniş/hızlanma payı
    Serial.print("Pil %");
    Serial.print(pil());
    Serial.print(", gereken %");
    Serial.println(gerek + YEDEK);
    if (pil() < gerek + YEDEK) {
      Serial.println("Pil yetmez: eve dönüyorum");
      break;
    }
    git(px[i], py[i], 10);
    Serial.print("Nokta ");
    Serial.println(i + 1);
  }
  eveDon();
}

void loop() {}
`,
    score(run) {
      const n = run.visited.size;
      const landed = !run.fc.armed && run.body.pos[1] < 0.05 && !run.body.crashed;
      const home = Math.hypot(run.body.pos[0], run.body.pos[2]);
      const batt = run.fc.failsafe === 'bat';
      if (batt || (landed && home > 3)) return { ok: false, score: 0, text: `Pil bitti, ${home.toFixed(0)} m uzağa inildi (${n} nokta).` };
      if (!landed) return { ok: false, score: 0, text: `Eve inilmedi (${n} nokta).` };
      if (n < 3) return { ok: false, score: 0, text: `Yalnızca ${n} nokta (en az 3).` };
      const score = Math.min(100, n * 10 + 20);
      return { ok: true, score, text: `${n}/8 nokta, eve dönüldü (pil %${Math.round(run.body.soc * 100)})` };
    },
  },
  arama: {
    name: 'Arama-kurtarma',
    desc: 'Kayıp bir yürüyüşçü 40 × 28 m’lik arama alanında (X −20…20, Y 6…34) bir yerde; konumu her denemede değişir. Termal kamerayla (isiVar, isiX/Y) alanı tara, kazazedenin üstünde isaretle() ile konumu bildir ve eve in. Bulma süresi puanlanır.',
    limit: 200,
    obstacles: () => [...SCENERY],
    pads: [{ X: 0, Y: 0, r: 1, kind: 'home' }],
    search: { x0: -20, x1: 20, y0: 6, y1: 34 },
    code: `// Arama-kurtarma: termal kamerayla tara, bul, işaretle, eve dön
// isiVar(): kamera görüş alanında (yerde ~0,45·h yarıçap) ısı kaynağı var mı
// isiX(), isiY(): ısı kaynağının drone'a göre konumu (m, doğu/kuzey)
// isaretle(): şu anki konumu kurtarma ekibine bildir
const float H = 10;                        // 10 m'de görüş yarıçapı ~4,5 m
float serit[] = {-16, -8, 0, 8, 16};       // şeritler arası 8 m: boşluk kalmasın
void setup() {
  Serial.begin(9600);
  hizAyarla(6);
  kalkis(H);
  bool bulundu = false;
  for (int i = 0; i < 5 && !bulundu; i++) {
    float y1 = (i % 2 == 0) ? 6 : 34;      // zikzak (biçerdöver) deseni
    float y2 = (i % 2 == 0) ? 34 : 6;
    git(serit[i], y1, H);
    yonel(serit[i], y2, H);
    while (true) {
      if (isiVar()) { bulundu = true; break; }
      if (abs(konumY() - y2) < 1) break;   // şeridin sonu
      bekle(100);
    }
  }
  if (bulundu) {
    Serial.println("Isı kaynağı görüldü!");
    for (int k = 0; k < 3; k++) {          // üstüne gel, sallanma dinsin, düzelt
      if (isiVar()) git(konumX() + isiX(), konumY() + isiY(), H);
      bekle(600);
    }
    isaretle();
  } else Serial.println("Bulunamadı");
  eveDon();
}

void loop() {}
`,
    score(run) {
      const v = run.victim;
      const landed = !run.fc.armed && run.body.onGround && !run.body.crashed;
      const home = Math.hypot(run.body.pos[0], run.body.pos[2]);
      const m = run.marks[0];
      if (!m) return { ok: false, score: 0, text: 'Kazazede işaretlenmedi.' };
      const d = Math.hypot(m.X - v.X, m.Y - v.Y);
      if (d > 3) return { ok: false, score: 0, text: `İşaret kazazededen ${d.toFixed(1)} m uzakta (en çok 3 m).` };
      const tb = Math.max(0, Math.min(1, (150 - m.t) / 90));
      const score = Math.round(60 + 25 * tb + (landed && home < 3 ? 15 : 0));
      return { ok: landed && home < 3, score, text: `Kazazede ${m.t.toFixed(0)}. saniyede bulundu, işaret ${d.toFixed(1)} m${landed && home < 3 ? '' : '; eve inilmedi'}` };
    },
  },
  aski: {
    name: 'Askılı yük',
    desc: 'Drone’un altında 3 m’lik ipin ucunda paket (kalkış ağırlığının %25’i) var. Kalkınca ip gerilir ve paket yerden kalkar; hızlanıp yavaşlarken sarkaç gibi sallanır. Paketi (14, 12) alanına yavaşça yere koy, ipi bırak ve eve dön. Yere sert çarpma ve sallanarak bırakma puan kaybettirir.',
    limit: 160,
    sling: { L: 3, frac: 0.25 },
    obstacles: () => [...SCENERY],
    pads: [
      { X: 0, Y: 0, r: 1, kind: 'home' },
      { X: 14, Y: 12, r: 1.5, kind: 'drop' },
    ],
    code: `// Askılı yük: 3 m ipteki paketi (14, 12) alanına yavaşça koy
// salinim(): ipin düşeyle açısı (°), yukYerde(): paket yerde mi
// Sarkaç periyodu T = 2π·√(L/g) ≈ 3,5 s: ani hızlanma paketi sallar.
const float H = 6;                 // paket yerden ~3 m yüksekte uçar

void sakinlesmeyiBekle() {         // açı 5 derecenin altında 0,5 s kalana dek
  int sakin = 0;
  while (sakin < 5) {
    if (salinim() < 5) sakin++; else sakin = 0;
    bekle(100);
  }
}

void setup() {
  Serial.begin(9600);
  hizAyarla(2);                    // yavaş seyir: küçük ivme, küçük salınım
  kalkis(H);                       // ip gerilir, paket yerden kalkar
  sakinlesmeyiBekle();
  git(14, 12, H);
  sakinlesmeyiBekle();
  hizAyarla(0.6);
  float h = H;
  while (!yukYerde() && h > 2.5) { // paket yere değene dek yavaşça alçal
    h -= 0.25;
    git(14, 12, h);
  }
  Serial.print("Paket yerde, salınım ");
  Serial.println(salinim());
  bekle(500);
  yukBirak();
  hizAyarla(4);
  eveDon();
}

void loop() {}
`,
    score(run) {
      const S = run.body.sling;
      const drop = run.drops[0];
      const landed = !run.fc.armed && run.body.onGround && !run.body.crashed;
      const home = Math.hypot(run.body.pos[0], run.body.pos[2]);
      if (!drop) return { ok: false, score: 0, text: 'İp bırakılmadı.' };
      const X = S.p[0];
      const Y = -S.p[2];
      const d = Math.hypot(X - 14, Y - 12);
      const imp = S.impact;
      if (d > 1.5) return { ok: false, score: 0, text: `Paket alana ${d.toFixed(1)} m uzakta (en çok 1,5 m).` };
      const sw = (S.maxSwing * 180) / Math.PI;
      const score = Math.round(40 + (drop.h < 0.3 ? 20 : drop.h < 1 ? 8 : 0) + (imp < 1 ? 15 : imp < 2 ? 7 : 0) + (sw < 15 ? 10 : sw < 25 ? 5 : 0) + (landed && home < 3 ? 15 : 0));
      return {
        ok: landed && home < 3 && drop.h < 1,
        score,
        text: `Paket alana ${d.toFixed(1)} m, bırakırken ${drop.h < 0.05 ? 'yerdeydi' : `${drop.h.toFixed(1)} m yüksekteydi`}; yere çarpma ${imp.toFixed(1)} m/s, en büyük salınım ${sw.toFixed(0)}°${landed && home < 3 ? '' : '; eve inilmedi'}`,
      };
    },
  },
  yasak: {
    name: 'Yasak bölgeler',
    desc: 'Hastane, trafo merkezi ve okulun üstü uçuşa yasak (her yükseklikte). Kalkış noktasından (26, 24) pistine yasak bölgelere girmeden, kısa bir yoldan uç ve in.',
    limit: 150,
    zones: [zone('Hastane', 5, -6, 12, 12), zone('Trafo merkezi', 12, 4, 30, 10), zone('Okul', 15, 19, 21, 32)],
    obstacles() {
      return [...this.zones, ...SCENERY];
    },
    pads: [
      { X: 0, Y: 0, r: 1, kind: 'home' },
      { X: 26, Y: 24, r: 2, kind: 'target' },
    ],
    code: `// Yasak bölgeler: 2 m'lik ızgarada BFS ile en kısa yolu bul, görüş hattıyla kısalt.
// yasakMi(x, y, pay): nokta, payla genişletilmiş bir yasak bölgenin içindeyse 1.
const int N = 23;                 // 23 × 23 hücre → X, Y: −10 … 34 m
const float X0 = -10, Y0 = -10, H = 2;
const float PAY = 1.5;            // bölge kenarından güvenlik payı (m)
const float HX = 26, HY = 24;     // hedef pist
int onceki[529];                  // BFS: her hücreye hangi hücreden gelindi
int kuyruk[529];
int yol[529];

float hx(int i) { return X0 + (i % N) * H; }
float hy(int i) { return Y0 + (i / N) * H; }
int hucre(float x, float y) { return (int)((y - Y0) / H + 0.5) * N + (int)((x - X0) / H + 0.5); }

// İki nokta arasındaki doğru parçası yasak bölgelere değmiyor mu? (0,5 m adımla örnekle)
bool hatAcik(float x1, float y1, float x2, float y2) {
  float d = sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1));
  int n = (int)(d / 0.5) + 1;
  for (int k = 0; k <= n; k++) {
    float t = (float)k / n;
    if (yasakMi(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, PAY)) return false;
  }
  return true;
}

void setup() {
  Serial.begin(9600);
  Serial.print("Yasak bölge sayısı: ");
  Serial.println(bolgeSayisi());
  int bas = hucre(0, 0), son = hucre(HX, HY);
  for (int i = 0; i < N * N; i++) onceki[i] = -1;
  int ilk = 0, bit = 0;
  kuyruk[bit++] = bas;
  onceki[bas] = bas;
  int dx[4] = {1, -1, 0, 0};
  int dy[4] = {0, 0, 1, -1};
  while (ilk < bit) {                       // genişlik öncelikli arama
    int c = kuyruk[ilk++];
    if (c == son) break;
    for (int k = 0; k < 4; k++) {
      int cx = c % N + dx[k], cy = c / N + dy[k];
      if (cx < 0 || cy < 0 || cx >= N || cy >= N) continue;
      int nb = cy * N + cx;
      if (onceki[nb] != -1 || yasakMi(hx(nb), hy(nb), PAY)) continue;
      onceki[nb] = c;
      kuyruk[bit++] = nb;
    }
  }
  if (onceki[son] == -1) { Serial.println("Yol bulunamadı!"); return; }
  int n = 0;                                // hedeften geriye izle: yol[0] = hedef
  for (int c = son; c != bas; c = onceki[c]) yol[n++] = c;
  yol[n++] = bas;
  Serial.print("Izgara yolu: ");
  Serial.print(n);
  Serial.println(" hücre");

  hizAyarla(4);
  kalkis(10);                               // ağaçların (8 m) üstünde uç
  float x = 0, y = 0;
  int i = n - 1;
  while (i > 0) {
    int j = 0;                              // hedefe en yakın, düz görülen hücre
    while (j < i - 1 && !hatAcik(x, y, hx(yol[j]), hy(yol[j]))) j++;
    x = hx(yol[j]);
    y = hy(yol[j]);
    Serial.print("Ara nokta: ");
    Serial.print(x);
    Serial.print(", ");
    Serial.println(y);
    git(x, y, 10);
    i = j;
  }
  in();
}

void loop() {}
`,
    score(run) {
      const d = Math.hypot(run.body.pos[0] - 26, -run.body.pos[2] - 24);
      const landed = !run.fc.armed && run.body.pos[1] < 0.05 && !run.body.crashed;
      const z = Object.entries(run.zoneT || {});
      if (z.length) return { ok: false, score: 0, text: `Yasak bölgeye girildi: ${z.map(([n, t]) => `${n} (${t.toFixed(1).replace('.', ',')} s)`).join(', ')}` };
      if (!landed || d > 3) return { ok: false, score: 0, text: 'Hedef piste inilmedi.' };
      let L = 0;
      for (let k = 1; k < run.trail.length; k++) L += Math.hypot(run.trail[k].X - run.trail[k - 1].X, run.trail[k].Y - run.trail[k - 1].Y);
      const score = Math.round(Math.max(0, Math.min(100, 100 - Math.max(0, L - 58) * 1.5 - Math.max(0, d - 1.5) * 10)));
      return { ok: true, score, text: `Yol ${L.toFixed(1)} m, hedefe ${d.toFixed(1)} m` };
    },
  },
  hat: {
    name: 'Boru hattı denetimi',
    desc: 'Yerdeki ~58 m’lik kıvrımlı boru hattını (vana: (0, 6)) baştan sona aşağı bakan kamerayla izle (hatGor, hatX/Y, hatYon), sonra eve dönüp in. Hattın en az %90’ı 2 m’den yakından görülmeli; hattın üstünden ne kadar az saparsan o kadar puan.',
    limit: 150,
    path: [[0, 6], [0, 14], [6, 20], [6, 28], [-4, 34], [-14, 30], [-18, 20]],
    obstacles() {
      return [pipe(this.path), ...SCENERY];
    },
    pads: [{ X: 0, Y: 0, r: 1, kind: 'home' }],
    code: `// Boru hattı denetimi: aşağı bakan kamerayla hattı izle (P denetimi + ileri bakış).
// hatGor(): kamera hattı görüyor mu · hatX(), hatY(): hatta en yakın noktaya vektör (m)
// hatYon(): hattın o noktadaki yönü (°, 0 = doğu, 90 = kuzey) · hatSonu(): hattın sonundaysan 1
const float H = 8;          // ağaçların (7 m) üstünde; kamera yerde ~3,6 m yarıçap görür
const float ILERI = 3.0;    // hat boyunca ileri bakış mesafesi (m)
const float KP = 1.5;       // yana sapmayı düzeltme kazancı

void setup() {
  Serial.begin(9600);
  hizAyarla(2);             // hızlı uçarsan virajlarda hattan açılırsın
  kalkis(H);
  git(0, 6, H);             // hattın başlangıcı (vana)
  while (!hatSonu()) {
    if (!hatGor()) { Serial.println("Hat kayboldu!"); break; }
    float a = hatYon() * PI / 180;
    // hedef = hattın üstündeki en yakın nokta + hat yönünde biraz ileri
    float hx = konumX() + KP * hatX() + ILERI * cos(a);
    float hy = konumY() + KP * hatY() + ILERI * sin(a);
    yonel(hx, hy, H);
    bekle(100);
  }
  Serial.println("Hattın sonu: eve dönülüyor");
  eveDon();
}

void loop() {}
`,
    score(run) {
      const H = run.pipeT;
      const landed = !run.fc.armed && run.body.onGround && !run.body.crashed;
      const home = Math.hypot(run.body.pos[0], run.body.pos[2]);
      const total = nearestOnPath(this.path, 0, 0).total;
      const cov = H ? H.cells.size / Math.ceil(total) : 0;
      if (cov < 0.9) return { ok: false, score: 0, text: `Hattın ${yuzde(cov * 100)} izlendi (en az %90).` };
      const rms = Math.sqrt(H.sq / Math.max(1, H.n));
      const ok = landed && home < 3;
      const score = Math.round(Math.max(0, Math.min(100, 100 - Math.max(0, rms - 0.6) * 30 - (1 - cov) * 100 - (ok ? 0 : 30))));
      return { ok, score, text: `Hattın ${yuzde(cov * 100)} izlendi, sapma ${rms.toFixed(2)} m${ok ? '' : '; eve inilmedi'}` };
    },
  },
  kule: {
    name: 'Kule denetimi',
    desc: 'İletişim kulesini (10, 15) dört yandan (doğu, kuzey, batı, güney) ve iki yükseklikten (6 m ve 14 m) fotoğrafla: kuleye 5–9 m uzaktan, kameran kuleye dönük (bak) olmalı. 8 fotoğraftan sonra eve dönüp in.',
    limit: 200,
    tower: { X: 10, Y: 15, levels: [6, 14] },
    obstacles: () => [{ ...box(10, 15, 3, 3, 20, 'İletişim kulesi'), style: 'tower' }, ...SCENERY.filter((o) => Math.hypot(o.x - 10, -o.z - 15) > 12)],
    pads: [{ X: 0, Y: 0, r: 1, kind: 'home' }, ...['D', 'K', 'B', 'G'].map((label, k) => ({ X: 10 + 7 * Math.cos((k * Math.PI) / 2), Y: 15 + 7 * Math.sin((k * Math.PI) / 2), r: 1, kind: 'photo', label }))],
    code: `// Kule denetimi: kulenin çevresinde dört yandan, iki yükseklikte fotoğraf.
// Kutupsal koordinat: kule merkezinden R uzaklıkta, a açısında nokta
//   x = TX + R·cos(a), y = TY + R·sin(a)   (a: 0 = doğu, 90° = kuzey)
// bak(x, y): drone'u o noktaya döndürür (kamera burunda).
const float TX = 10, TY = 15;   // kule
const float R = 7;              // kuleye uzaklık (m)
float seviye[2] = {6, 14};

void setup() {
  Serial.begin(9600);
  hizAyarla(4);
  kalkis(6);
  for (int s = 0; s < 2; s++) {
    for (int k = 0; k < 4; k++) {
      float a = k * PI / 2;
      git(TX + R * cos(a), TY + R * sin(a), seviye[s]);
      bak(TX, TY);           // kamerayı kuleye çevir
      bekle(500);            // sallanma dursun
      fotografCek();
    }
  }
  eveDon();
}

void loop() {}
`,
    // fotoğraf → (yan, seviye) anahtarı ya da null: uzaklık 5–9 m, yan ±25°, kule kadrajda ±20°, yükseklik ±1,5 m
    shot(p) {
      const T = this.tower;
      const dx = p.X - T.X;
      const dy = p.Y - T.Y;
      const d = Math.hypot(dx, dy);
      if (d < 5 || d > 9) return null;
      const b = Math.atan2(dy, dx);
      const side = ((Math.round(b / (Math.PI / 2)) % 4) + 4) % 4;
      const off = Math.abs(wrap(b - (side * Math.PI) / 2));
      if (off > (25 * Math.PI) / 180) return null;
      const face = Math.abs(wrap(p.yaw - Math.atan2(-dy, -dx)));
      if (face > (20 * Math.PI) / 180) return null;
      const lv = T.levels.findIndex((h) => Math.abs(p.h - h) <= 1.5);
      if (lv < 0) return null;
      return `${side}:${lv}`;
    },
    score(run) {
      const got = new Set(run.photos.map((p) => this.shot(p)).filter(Boolean));
      const n = got.size;
      const home = Math.hypot(run.body.pos[0], run.body.pos[2]);
      const landed = !run.fc.armed && run.body.onGround && !run.body.crashed && home < 2.5;
      const t = run.landT ?? run.t;
      const score = Math.max(0, Math.min(100, n * 10 + (landed ? 20 : 0) - (n === 8 ? Math.max(0, Math.round((t - 110) / 3)) : 0)));
      return { ok: n === 8 && landed, score, text: `${n}/8 geçerli fotoğraf (${run.photos.length} çekildi)${landed ? '' : ', eve inilmedi'}, süre ${t.toFixed(1)} s` };
    },
  },
  cati: {
    name: 'Çatı takibi',
    desc: 'Kuzeye uzanan basamaklı binaların (2, 7, 3 ve 8 m) üstünden alçak uç: Y = 6…38 arasında altındaki yüzeye (zemin ya da çatı) uzaklığın 1,5–4,5 m olsun. Aşağıyı alt lidarla (mesafe), öndeki duvarı ön sensörle (onMesafe) gör; sonra (0, 44) pistine in.',
    limit: 200,
    needs: ['lidar', 'tof'],
    roofs: [
      [6, 14, 2],
      [14, 22, 7],
      [22, 30, 3],
      [30, 38, 8],
    ],
    obstacles() {
      return [...this.roofs.map(([y1, y2, h], i) => box(0, (y1 + y2) / 2, 10, y2 - y1, h, `Bina ${i + 1}`)), ...SCENERY.filter((o) => Math.abs(o.x) > 9 || -o.z < 0 || -o.z > 46)];
    },
    pads: [
      { X: 0, Y: 0, r: 1, kind: 'home' },
      { X: 0, Y: 44, r: 1.5, kind: 'target' },
    ],
    // altındaki yüzeyin yüksekliği (m)
    surface(X, Y) {
      let h = 0;
      for (const [y1, y2, hh] of this.roofs) if (Math.abs(X) < 5 && Y >= y1 && Y < y2) h = Math.max(h, hh);
      return h;
    },
    code: `// Çatı takibi: binaların üstünden sabit yerden yükseklikte (AGL) uç.
// mesafe(): alt lidar — altındaki yüzeye (zemin ya da çatı) uzaklık (m)
// onMesafe(): ön sensör — burnun önündeki engele uzaklık (m, en çok 4)
// irtifa(): kalkış noktasına göre yükseklik. Altındaki yüzey = irtifa() − mesafe()
const float AGL = 3;           // istenen yerden yükseklik
const float ADIM = 1.5;        // hedefin ne kadar önde olduğu (m)
float taban = 0;               // duvar görülünce: yeni çatıya varana dek inilmeyecek yükseklik
bool duvarVardi = false;

void setup() {
  Serial.begin(9600);
  hizAyarla(1.5);
  kalkis(AGL);
  don(-90);                    // burnu kuzeye çevir (ön sensör kuzeye baksın)
  while (konumY() < 40) {
    float yuzey = irtifa() - mesafe();
    bool duvar = onMesafe() < 1.5;
    if (duvar) taban = irtifa() + 0.5;              // duvar hâlâ önde: tırman
    else if (duvarVardi) taban = irtifa() + AGL;    // duvarın üstü açıldı: çatıya AGL kadar yüksel
    duvarVardi = duvar;
    if (yuzey + AGL >= taban - 0.5) taban = 0;     // yeni çatının üstündeyiz
    float h = max(yuzey + AGL, taban);
    float ileri = ADIM;
    if (duvar || abs(irtifa() - h) > 1.0) ileri = 0;   // önce yüksekliği düzelt, sonra ilerle
    yonel(0, konumY() + ileri, h);
    bekle(100);
  }
  git(0, 44, AGL);
  in();
}

void loop() {}
`,
    score(run) {
      const cells = run.roofT ? [...run.roofT.cells.values()] : [];
      const landed = !run.fc.armed && run.body.onGround && !run.body.crashed;
      const d = Math.hypot(run.body.pos[0], -run.body.pos[2] - 44);
      if (cells.length < 48) return { ok: false, score: 0, text: 'Binaların üstünden geçilmedi.' };
      const frac = cells.filter((a) => a >= 1.5 && a <= 4.5).length / 64;
      const rms = Math.sqrt(cells.reduce((s, a) => s + (a - 3) * (a - 3), 0) / cells.length);
      const ok = landed && d < 2 && frac >= 0.75;
      const score = Math.round(Math.max(0, Math.min(100, 100 - Math.max(0, 0.9 - frac) * 150 - Math.max(0, rms - 1) * 10 - (landed && d < 2 ? 0 : 40))));
      return { ok, score, text: `Yolun ${yuzde(frac * 100)} 1,5–4,5 m bandında, AGL sapması ${rms.toFixed(2)} m${landed && d < 2 ? '' : '; pistin üstüne inilmedi'}` };
    },
  },
  orman: {
    name: 'Orman geçidi',
    desc: 'Ağaçların arasından kuzeydeki açıklığa (0, 32) uç ve in. Taçların üstüne çıkmak yasak (en çok 4,5 m); ön engel sensörüyle (onMesafe) yolunu bul.',
    limit: 200,
    needs: ['tof'],
    ceiling: 4.5,
    // üç sıra ağaç; her sırada tek geçit (X = 4, −3, 1)
    obstacles: () => [
      ...[[8, 4], [16, -3], [24, 1]].flatMap(([Y, gap], k) =>
        [-13, -10.2, -7.4, -4.6, -1.8, 1, 3.8, 6.6, 9.4, 12.2]
          .map((X) => X + k * 0.7)
          .filter((X) => Math.abs(X - gap) > 2.9)
          .concat([gap - 3.3, gap + 3.3])
          .map((X, i) => tree(X, Y + (i % 2) * 0.4, 6 + ((i * 7) % 5) * 0.4, 1.5)),
      ),
      ...SCENERY,
    ],
    pads: [
      { X: 0, Y: 0, r: 1, kind: 'home' },
      { X: 0, Y: 32, r: 2, kind: 'target' },
    ],
    code: `// Orman geçidi: ön engel sensörüyle ağaçların arasından geç
// onMesafe(): burnun önündeki engele uzaklık (m, en çok 4)
// mesafeYon(a): burundan a derece sağa (+) / sola (−) bakan ölçüm
void setup() {
  Serial.begin(9600);
  hizAyarla(1.5);          // yavaş: sensörün tepki süresi olsun
  kalkis(3);               // taçların altında kal (en çok 4,5 m)
  float x = 0, y = 0;
  int yonX = 1;            // arama yönü: +1 doğu (sağ), −1 batı (sol)
  bool ariyor = false;     // bir sıranın önünde geçit mi arıyoruz?
  don(-90);                // burnu kuzeye çevir (kısa git() yönü değiştirmez)
  while (y < 29) {
    if (onMesafe() < 3) {
      // önü kapalı: sıra boyunca yana kayarak geçit ara
      if (!ariyor) {
        // yeni sıra: çapraz bakışla hangi yan daha açık?
        yonX = (mesafeYon(35) >= mesafeYon(-35)) ? 1 : -1;
        ariyor = true;
      }
      if (x > 10) yonX = -1;
      if (x < -10) yonX = 1;
      x += 1.5 * yonX;
      Serial.print("Engel! x = ");
      Serial.println(x);
      git(x, y, 3);        // yana kay (burun kuzeyde kalır)
    } else {
      ariyor = false;
      y = konumY() + 1;    // 1 m ileri
      git(x, y, 3);
    }
  }
  git(0, 32, 3);
  in();
}

void loop() {}
`,
    score(run) {
      const d = Math.hypot(run.body.pos[0], -run.body.pos[2] - 32);
      const landed = !run.fc.armed && run.body.pos[1] < 0.05 && !run.body.crashed;
      const maxH = run.trail.reduce((m, p) => Math.max(m, p.h), 0);
      if (maxH > 4.5) return { ok: false, score: 0, text: `Taçların üstüne çıkıldı (en yüksek ${maxH.toFixed(1)} m > 4,5 m)` };
      if (!landed || d > 4) return { ok: false, score: 0, text: 'Açıklığa inilmedi.' };
      const t = run.landT ?? run.t;
      const score = Math.round(Math.max(0, Math.min(100, 100 - Math.max(0, d - 1) * 15 - Math.max(0, t - 100) / 2)));
      return { ok: true, score, text: `Açıklığa ${d.toFixed(1)} m, süre ${t.toFixed(1)} s` };
    },
  },
};

// halka puanı
MISSIONS.halka.score = (run) => {
  const order = run.rings;
  let next = 1;
  for (const id of order) if (id === next) next++;
  const passed = next - 1;
  const landed = !run.fc.armed && run.body.pos[1] < 0.05 && !run.body.crashed;
  const t = run.landT ?? run.t;
  const score = passed * 20 + (landed ? 20 : 0) - (passed === 4 ? Math.max(0, Math.round((t - 60) / 3)) : 0);
  return { ok: passed === 4 && landed, score: Math.max(0, Math.min(100, score)), text: `${passed}/4 halka sırayla, süre ${t.toFixed(1)} s` };
};

Object.assign(MISSIONS, MISSIONS2);

export const MISSION_API = [
  ['kalkis(h)', 'takeoff', 'Silahlan ve h metreye yüksel (bekler).'],
  ['git(x, y, h)', 'goTo', 'Noktaya uç: X doğu, Y kuzey, h yükseklik (bekler).'],
  ['ileri(m)', 'forward', 'Burnun baktığı yöne m metre (bekler).'],
  ['don(derece)', 'turn', 'Yerinde dön: + sağa, − sola (bekler).'],
  ['in()', 'land', 'Bulunduğun yere yumuşak in ve motorları kapat.'],
  ['eveDon()', 'returnHome', 'Güvenli yüksekliğe çık, kalkış noktasına dön ve in.'],
  ['bekle(ms)', 'wait', 'Havada konum tutarak bekle.'],
  ['hizAyarla(m/s)', 'setSpeed', 'Yatay seyir hızı (0,5–15).'],
  ['irtifa()', 'altitude', 'Kalkış noktasına göre yükseklik (m).'],
  ['konumX(), konumY()', 'posX/posY', 'Konum (m), GPS tahmini.'],
  ['yon()', 'heading', 'Burun yönü (°, 0 = doğu, 90 = kuzey).'],
  ['hiz()', 'speed', 'Yatay hız (m/s).'],
  ['pil()', 'battery', 'Pil yüzdesi (%).'],
  ['pilGerilim()', 'batteryVoltage', 'Pil gerilimi (V).'],
  ['mesafe()', 'distance', 'Alt lidarla altındaki yüzeye (zemin ya da çatı) uzaklık (m); lidar yoksa −1.'],
  ['onMesafe()', 'frontDistance', 'Öndeki engele uzaklık (m, en çok 4); ToF sensörü yoksa −1.'],
  ['mesafeYon(derece)', 'distanceAt', 'Burundan derece kadar sağa (+) / sola (−) ölçüm (m); ToF yoksa −1.'],
  ['hedefX(), hedefY()', 'targetX', 'Takip edilen aracın konumu (m); araç yoksa 0.'],
  ['yonel(x, y, h)', 'steerTo', 'Hedef noktayı ver ama bekleme (hareketli hedef için).'],
  ['isaretGor()', 'markerSeen', 'Aşağı bakan kamera araçtaki iniş işaretini görüyorsa 1.'],
  ['isaretX(), isaretY()', 'markerX', 'İşaretin drone’a göre konumu (m, doğu/kuzey).'],
  ['isiVar()', 'heatSeen', 'Termal kamera görüş alanında ısı kaynağı varsa 1 (yerde ~0,45·h yarıçap).'],
  ['isiX(), isiY()', 'heatX', 'Isı kaynağının drone’a göre konumu (m, doğu/kuzey).'],
  ['isaretle()', 'mark', 'Şu anki konumu kurtarma ekibine bildir.'],
  ['motorKapat()', 'disarm', 'Motorları hemen durdur (havadaysa düşer!).'],
  ['yukBirak()', 'dropPayload', 'Yükü bırak (kütle azalır); askılı yükte ipi çözer; hava ikmalinde paraşütlü paket düşer.'],
  ['ruzgarX()', 'windX', 'Anemometre: rüzgârın doğu bileşeni (m/s, rüzgârın estiği yön; anlık, türbülanslı).'],
  ['ruzgarY()', 'windY', 'Anemometre: rüzgârın kuzey bileşeni (m/s).'],
  ['salinim()', 'swingAngle', 'Askılı yükün ipinin düşeyle açısı (°); ip gevşekse 0.'],
  ['salinimX(), salinimY()', 'swingX', 'Salınım açısının doğu / kuzey bileşeni (°, yük o yönde).'],
  ['yukYerde()', 'loadOnGround', 'Askılı yük yere değiyorsa 1.'],
  ['hatGor()', 'lineSeen', 'Aşağı bakan kamera yerdeki hattı görüyorsa 1 (yerde ~0,45·h yarıçap).'],
  ['hatX(), hatY()', 'lineX', 'Hatta en yakın noktanın drone’a göre konumu (m, doğu/kuzey).'],
  ['hatYon()', 'lineHeading', 'Hattın o noktadaki yönü (°, 0 = doğu, 90 = kuzey; baştan sona doğru).'],
  ['hatSonu()', 'lineEnd', 'Hattın son 1,5 metresinin üstündeysen 1.'],
  ['bolgeSayisi()', 'zoneCount', 'Uçuşa yasak bölge sayısı.'],
  ['bolgeX1(i), bolgeY1(i), bolgeX2(i), bolgeY2(i)', 'zoneX1', 'i. yasak bölgenin köşeleri (m): X1…X2 doğu, Y1…Y2 kuzey.'],
  ['yasakMi(x, y, pay)', 'isForbidden', '(x, y) noktası pay metre genişletilmiş bir yasak bölgedeyse 1.'],
  ['bak(x, y)', 'lookAt', 'Yerinde dönerek burnu (kamerayı) (x, y) noktasına çevir (bekler).'],
  ['fotografCek()', 'takePhoto', 'Konumu ve kamera yönünü kaydeden fotoğraf.'],
  ['hizVer(ileri, sag, yukari, donus)', 'setVelocity', 'Hız komutu (m/s ve °/s, + sağa döner): yeni komut gelene dek sürer, program beklemez.'],
  ...MISSION_API2,
];

/** Komutların İngilizce adları. */
const API_ALIAS = { takeoff: 'kalkis', goTo: 'git', forward: 'ileri', turn: 'don', land: 'in', returnHome: 'eveDon', wait: 'bekle', setSpeed: 'hizAyarla', altitude: 'irtifa', posX: 'konumX', posY: 'konumY', heading: 'yon', speed: 'hiz', battery: 'pil', batteryVoltage: 'pilGerilim', distance: 'mesafe', frontDistance: 'onMesafe', targetX: 'hedefX', targetY: 'hedefY', steerTo: 'yonel', distanceAt: 'mesafeYon', markerSeen: 'isaretGor', markerX: 'isaretX', markerY: 'isaretY', disarm: 'motorKapat', heatSeen: 'isiVar', heatX: 'isiX', heatY: 'isiY', mark: 'isaretle', dropPayload: 'yukBirak', takePhoto: 'fotografCek', swingAngle: 'salinim', swingX: 'salinimX', swingY: 'salinimY', loadOnGround: 'yukYerde', lineSeen: 'hatGor', lineX: 'hatX', lineY: 'hatY', lineHeading: 'hatYon', lineEnd: 'hatSonu', zoneCount: 'bolgeSayisi', zoneX1: 'bolgeX1', zoneY1: 'bolgeY1', zoneX2: 'bolgeX2', zoneY2: 'bolgeY2', isForbidden: 'yasakMi', lookAt: 'bak', windX: 'ruzgarX', windY: 'ruzgarY', setVelocity: 'hizVer' };

// Ondalık değer döndüren komutlar: irtifa() / 2 tamsayı bölmesi olmasın
const FLOAT_API = new Set('irtifa konumX konumY yon hiz pilGerilim mesafe onMesafe mesafeYon hedefX hedefY isaretX isaretY isiX isiY ruzgarX ruzgarY salinim salinimX salinimY hatX hatY hatYon bolgeX1 bolgeY1 bolgeX2 bolgeY2 tank rotorAci durakX durakY'.split(' '));
for (const [en, tr] of Object.entries(API_ALIAS)) if (FLOAT_API.has(tr)) FLOAT_API.add(en);
for (const [sig, en] of MISSION_API2) if (en && FLOAT_API.has(sig.match(/^\w+/)[0])) FLOAT_API.add(en);

/**
 * Görev çalıştırıcı. sel: drone tasarımı; mission: MISSIONS anahtarı; code: C kaynak.
 */
export class MissionRun {
  constructor(sel, missionId, code, opts = {}) {
    // görev kimliği ya da doğrudan görev tanımı (uçuş okulunun sahneleri)
    this.mission = typeof missionId === 'object' && missionId ? missionId : MISSIONS[missionId] || MISSIONS.halka;
    this.id = typeof missionId === 'object' ? missionId?.id : missionId;
    const m = this.mission;
    this.notes = [];
    let s = { ...sel, extras: [...(sel.extras || [])] };
    if (!s.extras.includes('gps')) {
      s.extras.push('gps');
      this.notes.push('Görev için tasarıma GPS + pusula eklendi (+9 g).');
    }
    for (const k of m.needs || []) {
      if (s.extras.includes(k)) continue;
      s.extras.push(k);
      if (k === 'tof') this.notes.push('Görev için tasarıma ön engel sensörü (ToF) eklendi (+3 g).');
      if (k === 'lidar') this.notes.push('Görev için tasarıma alt lidar eklendi (+5 g).');
    }
    this.sel = s;
    this.body = new DroneBody(s, { noise: opts.noise ?? 1, seed: opts.seed ?? 11, wind: m.wind || [0, 0, 0], gust: m.gust || 0, gpsErr: m.rtk ? 0.05 : 1 });
    if (m.rtk) this.notes.push('Bu görevde GPS’e yerdeki sabit istasyon düzeltme yolluyor (RTK): konum hatası metre yerine birkaç santimetre.');
    this.body.obstacles = m.obstacles();
    if (m.capacity) {
      const P = this.body.m.P;
      const k = m.capacity(analyze(s));
      this.body.m.P = { ...P, battery: { ...P.battery, mah: P.battery.mah * k } };
      this.notes.push(`Yıpranmış pil: kapasite ${Math.round(P.battery.mah * k)} mAh (%${Math.round(k * 100)}).`);
    }
    this.payloadKg = m.payload ? this.body.m.mass * m.payload : 0;
    if (m.sling) this.body.attachSling(m.sling.L, this.body.m.mass * m.sling.frac);
    this.body.extraMass = this.payloadKg;
    this.fc = new FlightController(s, { gps: true });
    if (m.deck && m.mover) {
      const dk = m.deck;
      this.body.platform = (t) => {
        const p = m.mover(t);
        return { x: p.X, z: -p.Y, vx: p.vx, vz: -p.vy, heading: p.heading, top: dk.top, hx: dk.hx, hz: dk.hz };
      };
    }
    this.serial = [];
    this.partial = '';
    this.t = 0;
    this.time = 0; // program zamanı
    this.limit = 0;
    this.wait = null;
    this.speed = 3;
    this.done = false;
    this.error = null;
    this.trail = [];
    this.rings = [];
    this.drops = [];
    this.photos = [];
    this.follow = [];
    this.visited = new Set();
    this.marks = [];
    if (m.search) {
      // kazazede: ağaçlardan uzakta rastgele (tohumlu) bir nokta
      const R = rng(Math.imul((opts.victimSeed ?? 7) + 1, 2654435761) >>> 0);
      for (let k = 0; k < 4; k++) R.u();
      const A = m.search;
      const trees = this.body.obstacles.filter((o) => o.type === 'tree');
      for (let k = 0; k < 50; k++) {
        const X = A.x0 + 2 + R.u() * (A.x1 - A.x0 - 4);
        const Y = A.y0 + 2 + R.u() * (A.y1 - A.y0 - 4);
        this.victim = { X, Y };
        if (trees.every((o) => Math.hypot(o.x - X, -o.z - Y) > 3)) break;
      }
    }
    this.flown = false;
    this.landT = null;
    this.holdFrom = null;
    this.result = null;
    this.timeLimit = opts.limit ?? m.limit ?? 120;
    m.init?.(this);
    try {
      const prog = parseC(code, { intBits: 32, floatFuncs: FLOAT_API });
      this.interp = new CInterp(prog, this._hw());
      this.gen = this.interp.main();
    } catch (e) {
      this._fail(e);
    }
  }

  _fail(e) {
    this.done = true;
    this.error = e instanceof CodeError ? { message: e.message, line: e.line } : { message: String(e?.message || e), line: this.line };
    this._print(`⚠ Hata (satır ${this.error.line ?? '?'}): ${this.error.message}\n`);
    if (this.fc.armed && this.body.pos[1] > 0.2) this.fc.land();
  }

  _print(txt) {
    this.partial += txt;
    const parts = this.partial.split('\n');
    this.partial = parts.pop();
    for (const p of parts) this.serial.push({ t: this.t, text: p });
    if (this.serial.length > 400) this.serial.splice(0, this.serial.length - 400);
  }

  /** Engelleyici komut: koşul sağlanana dek (ya da zaman aşımında) program bekler. */
  _block(kind, cond, timeout) {
    this.wait = { kind, cond, until: this.t + timeout };
  }

  _hw() {
    const run = this;
    const fc = this.fc;
    const num = (v) => (typeof v === 'number' ? v : Number(v) || 0);
    const est = () => fc.est;
    const needArmed = (name) => {
      if (!fc.armed) throw new CodeError(`${name}: drone havada değil — önce kalkis() çağır.`, run.line);
    };
    const fmt = (v, node, base) => {
      if (typeof v === 'string') return v;
      if (base !== undefined) return Number(v).toFixed(base);
      if (node?.args?.[0]?.ty === 'f' || !Number.isInteger(v)) return Number(v).toFixed(2);
      return String(v);
    };
    const Serial = {
      begin: () => undefined,
      print: (a, n) => (run._print(fmt(a[0], n, a[1])), 0),
      println: (a, n) => (run._print(`${a.length ? fmt(a[0], n, a[1]) : ''}\n`), 0),
      printf: (a) => (run._print(cFormat(a[0], a.slice(1))), 0),
      available: () => 0,
      read: () => -1,
    };
    const api = {
      kalkis: ([h]) => {
        const r = fc.takeoff(Math.max(0.5, Math.min(60, num(h) || 2)));
        if (!r.ok) throw new CodeError(`kalkis: ${r.reason}`, run.line);
        run.flown = true;
        run._block('kalkis', () => fc.navDone, 30);
        return 1;
      },
      git: ([X, Y, h]) => {
        needArmed('git');
        const w = toW(num(X), num(Y));
        fc.goto(w.x, w.z, fc.home.alt + (h === undefined ? est().z - fc.home.alt : num(h)), run.speed);
        run._block('git', () => fc.navDone, 90);
        return 1;
      },
      ileri: ([m]) => {
        needArmed('ileri');
        const e = est();
        const yaw = fc.yawSp;
        const d = num(m);
        fc.goto(e.x + Math.cos(yaw) * d, e.zz - Math.sin(yaw) * d, fc.target?.alt ?? e.z, run.speed, yaw);
        run._block('ileri', () => fc.navDone, 90);
        return 1;
      },
      don: ([deg]) => {
        needArmed('don');
        const e = est();
        const t = fc.target || { x: e.x, z: e.zz, alt: e.z };
        fc.goto(t.x, t.z, t.alt, run.speed, wrap(fc.yawSp - num(deg) * D2R));
        run._block('don', () => fc.navDone, 30);
        return 1;
      },
      bak: ([X, Y]) => {
        needArmed('bak');
        const e = est();
        const w = toW(num(X), num(Y));
        const t = fc.target || { x: e.x, z: e.zz, alt: e.z };
        fc.goto(t.x, t.z, t.alt, run.speed, Math.atan2(-(w.z - e.zz), w.x - e.x));
        run._block('bak', () => fc.navDone, 30);
        return 1;
      },
      in: () => {
        if (!fc.armed) return 0;
        fc.land();
        run._block('in', () => !fc.armed, 120);
        return 1;
      },
      eveDon: () => {
        if (!fc.armed) return 0;
        fc.rth();
        run._block('eveDon', () => !fc.armed, 180);
        return 1;
      },
      bekle: ([ms]) => {
        run.time += Math.max(0, num(ms)) / 1000;
        return 0;
      },
      hizAyarla: ([v]) => {
        run.speed = Math.max(0.5, Math.min(15, num(v)));
        if (fc.target) fc.target.speed = run.speed;
        return 0;
      },
      irtifa: () => est().z - fc.home.alt,
      konumX: () => est().x,
      konumY: () => -est().zz,
      yon: () => (((est().yaw / D2R) % 360) + 360) % 360,
      hiz: () => Math.hypot(est().vx, est().vzz),
      pil: () => Math.round(run.body.soc * 100),
      pilGerilim: () => run.body.vbat,
      mesafe: () => (run.sel.extras.includes('lidar') ? run.body.sensors().lidar : -1),
      onMesafe: () => (run.sel.extras.includes('tof') ? run.body.rayFront(4) : -1),
      hedefX: () => (run.mission.mover ? run.mission.mover(run.t).X : 0),
      hedefY: () => (run.mission.mover ? run.mission.mover(run.t).Y : 0),
      yonel: ([X, Y, h]) => {
        needArmed('yonel');
        const w = toW(num(X), num(Y));
        fc.goto(w.x, w.z, fc.home.alt + (h === undefined ? est().z - fc.home.alt : num(h)), run.speed);
        return 1;
      },
      isaretGor: () => {
        if (!run.mission.deck) return 0;
        const m = deckMarker(run.mission, run.t);
        const b = run.body.pos;
        const agl = b[1] - run.mission.deck.top;
        return agl > 0.05 && agl < 8 && Math.hypot(b[0] - m.X, -b[2] - m.Y) < agl * 0.8 + 0.6 ? 1 : 0;
      },
      isaretX: () => {
        if (!run.mission.deck) return 0;
        return deckMarker(run.mission, run.t).X - run.body.pos[0] + run.body.R.n() * 0.02;
      },
      isaretY: () => {
        if (!run.mission.deck) return 0;
        return deckMarker(run.mission, run.t).Y + run.body.pos[2] + run.body.R.n() * 0.02;
      },
      isiVar: () => {
        const v = run.victim;
        if (!v) return 0;
        const b = run.body.pos;
        return b[1] > 2 && b[1] < 16 && Math.hypot(b[0] - v.X, -b[2] - v.Y) < b[1] * 0.45 ? 1 : 0;
      },
      isiX: () => (run.victim ? run.victim.X - run.body.pos[0] + run.body.R.n() * 0.3 : 0),
      isiY: () => (run.victim ? run.victim.Y + run.body.pos[2] + run.body.R.n() * 0.3 : 0),
      isaretle: () => {
        const e = est();
        run.marks.push({ X: e.x, Y: -e.zz, t: run.t });
        run._print(`📍 İşaret: (${e.x.toFixed(1)}, ${(-e.zz).toFixed(1)})\n`);
        return run.marks.length;
      },
      motorKapat: () => {
        if (!fc.armed) return 0;
        fc.disarm('Motorlar kapatıldı');
        return 1;
      },
      mesafeYon: ([deg]) => (run.sel.extras.includes('tof') ? run.body.rayFront(4, -num(deg) * D2R) : -1),
      yukBirak: () => {
        const S = run.body.sling;
        if (S?.attached) {
          const a = run.body.slingAngle();
          run.drops.push({ X: S.p[0], Y: -S.p[2], h: S.p[1] - 0.1, swing: a.a / D2R, t: run.t });
          run.body.releaseSling();
          run.body.events.push({ type: 'drop', t: run.t });
          return 1;
        }
        if (!run.payloadKg) {
          run._print('Uyarı: bu görevde taşınan yük yok.\n');
          return 0;
        }
        const e = est();
        if (run.mission.airdrop) {
          // paraşütlü paket: bırakıldığı yerden düşmeye başlar, iniş noktası yere değince yazılır
          const B = run.body;
          run.parcel = { p: [B.pos[0], B.pos[1] - 0.15, B.pos[2]], v: [B.vel[0], B.vel[1], B.vel[2]], landed: false };
          run.drops.push({ X: NaN, Y: NaN, relX: B.pos[0], relY: -B.pos[2], h: B.pos[1], t: run.t });
        } else run.drops.push({ X: e.x, Y: -e.zz, h: e.z - fc.home.alt, t: run.t });
        run.body.extraMass = 0;
        run.payloadKg = 0;
        run.body.events.push({ type: 'drop', t: run.t });
        return 1;
      },
      ruzgarX: () => {
        const w = run.body.windNow();
        return Math.round((w[0] + run.body.R.n() * 0.15) * 100) / 100;
      },
      ruzgarY: () => {
        const w = run.body.windNow();
        return Math.round((-w[2] + run.body.R.n() * 0.15) * 100) / 100;
      },
      salinim: () => run.body.slingAngle().a / D2R,
      salinimX: () => run.body.slingAngle().ax / D2R,
      salinimY: () => -run.body.slingAngle().az / D2R,
      yukYerde: () => (run.body.sling?.onGround ? 1 : 0),
      hatGor: () => {
        const P = run.mission.path;
        if (!P) return 0;
        const b = run.body.pos;
        return b[1] > 2 && b[1] < 16 && nearestOnPath(P, b[0], -b[2]).d < b[1] * 0.45 ? 1 : 0;
      },
      hatX: () => (run.mission.path ? nearestOnPath(run.mission.path, run.body.pos[0], -run.body.pos[2]).qx - run.body.pos[0] + run.body.R.n() * 0.15 : 0),
      hatY: () => (run.mission.path ? nearestOnPath(run.mission.path, run.body.pos[0], -run.body.pos[2]).qy + run.body.pos[2] + run.body.R.n() * 0.15 : 0),
      hatYon: () => (run.mission.path ? (nearestOnPath(run.mission.path, run.body.pos[0], -run.body.pos[2]).dir * 180) / Math.PI : 0),
      hatSonu: () => {
        const P = run.mission.path;
        if (!P) return 0;
        const n = nearestOnPath(P, run.body.pos[0], -run.body.pos[2]);
        return n.total - n.s < 1.5 && n.d < 3 ? 1 : 0;
      },
      bolgeSayisi: () => (run.mission.zones || []).length,
      bolgeX1: ([i]) => run.mission.zones?.[num(i)]?.X1 ?? 0,
      bolgeY1: ([i]) => run.mission.zones?.[num(i)]?.Y1 ?? 0,
      bolgeX2: ([i]) => run.mission.zones?.[num(i)]?.X2 ?? 0,
      bolgeY2: ([i]) => run.mission.zones?.[num(i)]?.Y2 ?? 0,
      yasakMi: ([x, y, pay]) => ((run.mission.zones || []).some((o) => inZone(o, num(x), num(y), num(pay))) ? 1 : 0),
      hizVer: ([f, r, u, w]) => {
        needArmed('hizVer');
        const lim = (v, m) => Math.max(-m, Math.min(m, num(v)));
        fc.setVel(lim(f, 8), lim(r, 8), lim(u, 1.5), -lim(w, 120) * D2R);
        return 1;
      },
      fotografCek: () => {
        const e = est();
        run.photos.push({ X: e.x, Y: -e.zz, h: e.z - fc.home.alt, yaw: e.yaw, v: Math.hypot(e.vx, e.vzz), t: run.t });
        run.mission.photo?.(run, run.photos.at(-1));
        run._print(`📷 Fotoğraf ${run.photos.length}: (${e.x.toFixed(1)}, ${(-e.zz).toFixed(1)}) h ${(e.z - fc.home.alt).toFixed(1)} m\n`);
        return run.photos.length;
      },
      millis: () => Math.floor(run.time * 1000) >>> 0,
      delay: ([ms]) => {
        run.time += Math.max(0, num(ms)) / 1000;
        return 0;
      },
      abs: ([a]) => Math.abs(a),
      sqrt: ([a]) => Math.sqrt(a),
      pow: ([a, b]) => a ** b,
      sin: ([a]) => Math.sin(a),
      cos: ([a]) => Math.cos(a),
      atan2: ([a, b]) => Math.atan2(a, b),
      radians: ([a]) => a * D2R,
      degrees: ([a]) => a / D2R,
      min: ([a, b]) => Math.min(a, b),
      max: ([a, b]) => Math.max(a, b),
      constrain: ([x, a, b]) => Math.min(Math.max(x, a), b),
      round: ([a]) => Math.round(a),
      floor: ([a]) => Math.floor(a),
      map: ([x, a, b, c, d]) => (b === a ? c : Math.trunc(((x - a) * (d - c)) / (b - a)) + c),
      random: ([a, b]) => {
        const lo = b === undefined ? 0 : a;
        const hi = b === undefined ? a : b;
        return lo + Math.floor(run.body.R.u() * Math.max(0, hi - lo));
      },
    };
    const alias = { ...API_ALIAS };
    Object.assign(api, this.mission.api?.(run, num));
    for (const [, en, ] of MISSION_API2) if (en) alias[en] = MISSION_API2.find((q) => q[1] === en)[0].match(/^\w+/)[0];
    for (const [en, tr] of Object.entries(alias)) if (api[tr]) api[en] = api[tr];
    // görevin sağlamadığı donanım: çağrılırsa açık bir hata ver
    for (const [sig, en] of MISSION_API2)
      for (const name of [...sig.matchAll(/(\w+)\(/g)].map((q) => q[1]).concat(en || []))
        api[name] ||= () => {
          throw new CodeError(`${name}: bu görevde bu donanım yok.`, run.line);
        };
    return {
      builtins: new Map(Object.entries(api)),
      objects: { Serial },
      classes: {},
      consts: { HIGH: 1, LOW: 0, true: 1, false: 0, PI: Math.PI },
      intBits: 32,
      line: () => run.line,
      syncEnter: () => run.sync++,
      syncExit: () => run.sync--,
      tick: function* (n, line) {
        if (line) run.line = line;
        run.time += n * STMT;
        while ((run.wait || run.time >= run.limit) && !run.sync) yield;
      },
    };
  }

  /** dt saniye ilerlet (2 ms adımlarla). */
  step(dt) {
    const n = Math.max(1, Math.round(dt / DT));
    for (let i = 0; i < n && !this.result; i++) this._step();
  }

  /** Paraşütlü paket: düşey hız ~4 m/s'ye, yatay hız rüzgâra yaklaşır (τ ≈ 0,6 s). */
  _parcelStep(h) {
    const P = this.parcel;
    const A = this.mission.airdrop;
    const W = this.body.windNow ? this.body.windNow() : this.mission.wind || [0, 0, 0];
    const kx = h / A.tauH;
    P.v[0] += (W[0] - P.v[0]) * kx;
    P.v[2] += (W[2] - P.v[2]) * kx;
    P.v[1] += (-A.sink - P.v[1]) * (h / A.tauV);
    for (let i = 0; i < 3; i++) P.p[i] += P.v[i] * h;
    if (P.p[1] <= 0.1) {
      P.p[1] = 0.1;
      P.landed = true;
      const d = this.drops[this.drops.length - 1];
      if (d) Object.assign(d, { X: P.p[0], Y: -P.p[2], landT: this.t });
      this._print(`📦 Paket yere indi: (${P.p[0].toFixed(1)}, ${(-P.p[2]).toFixed(1)})\n`);
    }
  }

  _step() {
    this.sync = this.sync || 0;
    this.t += DT;
    // program
    if (this.wait && (this.wait.cond() || this.t > this.wait.until)) {
      if (!this.wait.cond()) this._print(`⚠ ${this.wait.kind}: zaman aşımı, sonraki komuta geçildi.\n`);
      if (this.wait.kind === 'kalkis' && this.holdFrom == null) this.holdFrom = this.t;
      this.wait = null;
      this.time = this.t;
    }
    if (!this.wait && this.time < this.t) this.time = Math.max(this.time, this.t - 0.05);
    this.limit = this.t;
    if (!this.done && !this.wait && this.time < this.limit) {
      try {
        const r = this.gen.next();
        if (r.done) {
          this.done = true;
          this.fc.stopVel(); // program bitti: hız komutu sürüp gitmesin, olduğu yerde kal
        }
      } catch (e) {
        this._fail(e);
      }
    }
    // uçuş
    const before = this.body.events.length;
    stepFlight(this.body, this.fc, DT);
    for (let k = before; k < this.body.events.length; k++) {
      const ev = this.body.events[k];
      if (ev.type === 'ring') this.rings.push(ev.id);
      if (ev.type === 'crash') {
        this._print(`💥 ${ev.reason}\n`);
        this.done = true;
      }
    }
    if (this.parcel && !this.parcel.landed) this._parcelStep(DT);
    const AD = this.mission.airdrop;
    if (AD && this.body.pos[1] > 0.3) {
      const dT = Math.hypot(this.body.pos[0] - AD.target[0], -this.body.pos[2] - AD.target[1]);
      if (dT < 10 && this.body.pos[1] < AD.minAlt - 0.5) this.lowAlt = Math.min(this.lowAlt ?? Infinity, this.body.pos[1]);
    }
    const e = this.body.pos;
    if (Math.round(this.t / DT) % 25 === 0) {
      this.trail.push({ t: this.t, X: e[0], Y: -e[2], h: e[1] });
      this.mission.tick?.(this, 25 * DT);
      if (this.mission.path && e[1] > 2 && e[1] < 16) {
        const n = nearestOnPath(this.mission.path, e[0], -e[2]);
        const H = (this.pipeT ||= { cells: new Set(), sq: 0, n: 0 });
        if (!H.end && n.d < 2) H.cells.add(Math.floor(n.s));
        if (n.total - n.s < 1.5 && n.d < 3) H.end = true; // hattın sonu: sapma ölçümü biter
        if (H.cells.size > 0 && !H.end) {
          H.sq += n.d * n.d;
          H.n++;
        }
      }
      if (this.mission.roofs && this.flown) {
        // çatı takibi: Y = 6…38 arasında altındaki yüzeye göre yükseklik (AGL)
        const Y = -e[2];
        if (Y >= 6 && Y < 38 && Math.abs(e[0]) < 5) {
          // yol boyunca 0,5 m’lik hücreler: her hücrede son ölçülen AGL (durup tırmanmak tek hücre sayılır)
          const C = (this.roofT ||= { cells: new Map() });
          C.cells.set(Math.floor(Y * 2), e[1] - this.mission.surface(e[0], Y));
        }
      }
      if (this.mission.zones && e[1] > 0.3) {
        for (const o of this.mission.zones) if (inZone(o, e[0], -e[2])) (this.zoneT ||= {})[o.name] = (this.zoneT[o.name] || 0) + 25 * DT;
      }
      for (const [i, [X, Y]] of (this.mission.points || []).entries()) if (e[1] > 1 && Math.hypot(e[0] - X, -e[2] - Y) < 2.5) this.visited.add(i);
      const mv = this.mission.mover;
      if (mv && this.t >= 15 && this.t <= 55) {
        const p = mv(this.t);
        this.follow.push({ t: this.t, d: Math.hypot(e[0] - p.X, -e[2] - p.Y), h: e[1] });
      }
    }
    if (this.flown && !this.fc.armed && this.landT == null && !this.wait) this.landT = this.t;
    // bitiş: indi ve program bitti / bekliyor değil; çarpma; süre sınırı
    const landedIdle = this.flown && !this.fc.armed && this.body.onGround && (this.done || !this.wait) && this.t - (this.landT ?? this.t) > 0.5;
    if (landedIdle || this.body.crashed || this.t > this.timeLimit || (this.error && !this.fc.armed)) this._finish();
  }

  _finish() {
    if (this.result) return;
    const sc = this.mission.score ? this.mission.score(this) : { ok: true, score: 100, text: '' };
    if (this.body.crashed) Object.assign(sc, { ok: false, score: 0, text: `Kaza: ${this.body.crashReason}` });
    else if (this.t > this.timeLimit) Object.assign(sc, { ok: false, text: `Süre doldu (${this.timeLimit} s). ${sc.text}` });
    else if (this.error) Object.assign(sc, { ok: false, score: 0, text: `Kod hatası: ${this.error.message}` });
    sc.stars = !sc.ok ? 0 : sc.score >= 90 ? 3 : sc.score >= 70 ? 2 : 1;
    sc.t = this.t;
    sc.mah = this.body.mah;
    this.result = sc;
    if (this.partial) this._print('\n');
  }
}

export { toW };
export const MISSION_G = G;

/**
 * Skor tablosuna ekle: puana göre azalan, eşitlikte kısa süre önde; en çok `max` kayıt.
 * Dönüş: { list, rank } (rank 1'den başlar; tabloya giremezse 0).
 */
export function rankScore(list, entry, max = 10) {
  const all = [...(Array.isArray(list) ? list : []), entry].sort((a, b) => b.score - a.score || a.t - b.t || a.date - b.date);
  const top = all.slice(0, max);
  const i = top.indexOf(entry);
  return { list: top, rank: i + 1 };
}
