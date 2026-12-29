// Drone görevleri, ikinci bölüm: haritalama, ilaçlama, türbin denetimi, ışık gösterisi, çok duraklı dağıtım, kanyon.
// Görev kancaları: init(run) · tick(run, dt) her 50 ms · photo(run, foto) · api(run, num) ek komutlar.
import { CodeError } from '../mcu/lexer.js';
import { box, tree, wall, capsule, SCENERY } from './field.js';
import { yuzde, yuzdede } from './ek.js';

const D2R = Math.PI / 180;
const HOME = { X: 0, Y: 0, r: 1, kind: 'home' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const landedHome = (run, r = 3) => !run.fc.armed && run.body.onGround && !run.body.crashed && Math.hypot(run.body.pos[0], run.body.pos[2]) < r;

/** Tarla/harita alanı için kare hücreli tablo. */
function grid(A, cell) {
  const nx = Math.round((A.X2 - A.X1) / cell);
  const ny = Math.round((A.Y2 - A.Y1) / cell);
  return { ...A, cell, nx, ny, v: new Float32Array(nx * ny), rev: 0 };
}
const cellAt = (G, X, Y) => {
  const i = Math.floor((X - G.X1) / G.cell);
  const j = Math.floor((Y - G.Y1) / G.cell);
  return i >= 0 && j >= 0 && i < G.nx && j < G.ny ? j * G.nx + i : -1;
};
const share = (G, ok) => G.v.reduce((n, x) => n + (ok(x) ? 1 : 0), 0) / G.v.length;

// ---------------------------------------------------------------- haritalama
/** Kamera karesinin yerdeki boyu: gidiş yönünde 0,8·h, yana 1,2·h. */
export const FOOT = { along: 0.8, across: 1.2, maxH: 11, maxV: 6 };

const harita = {
  name: 'Arazi haritalama',
  desc: '28 × 20 m kazı alanının haritasını çıkar: şerit şerit uçup aşağı bakan kamerayla fotoğraf çek. 3B model için her nokta en az üç fotoğrafta görünmeli; 11 m’den yüksekten ya da 6 m/s’den hızlı çekilen kare sayılmaz. Bitince eve dön.',
  limit: 200,
  area: { X1: 6, Y1: -6, X2: 34, Y2: 14 },
  view: { eye: [16, -24, 21], look: [19, 3, 2] },
  obstacles: () => [box(14, 6, 4, 3, 3, 'Kazı evi'), box(26, -1, 3, 3, 2.5, 'Depo'), tree(20, 0, 5, 1.3), tree(-14, 10), tree(-18, -6, 7), tree(8, 26, 7), tree(30, 22, 6), tree(18, -14, 6)],
  pads: [HOME],
  init(run) {
    run.map = grid(this.area, 1);
    run.shots = [];
  },
  photo(run, p) {
    const why = p.h > FOOT.maxH ? 'çok yüksekten: ayrıntı yetmez' : p.v > FOOT.maxV ? 'çok hızlı: görüntü bulanık' : p.h < 3 ? 'çok alçaktan' : '';
    if (why) return run._print(`   sayılmadı, ${why}\n`);
    const G = run.map;
    const a = (FOOT.along * p.h) / 2;
    const b = (FOOT.across * p.h) / 2;
    const c = Math.cos(p.yaw);
    const s = Math.sin(p.yaw);
    for (let j = 0; j < G.ny; j++)
      for (let i = 0; i < G.nx; i++) {
        const dx = G.X1 + (i + 0.5) * G.cell - p.X;
        const dy = G.Y1 + (j + 0.5) * G.cell - p.Y;
        if (Math.abs(dx * c + dy * s) <= a && Math.abs(-dx * s + dy * c) <= b) G.v[j * G.nx + i]++;
      }
    G.rev++;
    run.shots.push({ ...p, a, b });
  },
  code: `// Arazi haritalama: alanı şerit şerit tara, kareleri üst üste bindir
// Kameranın yerde gördüğü alan: gidiş yönünde 0,8·h, yana 1,2·h
const float X1 = 6, Y1 = -6, X2 = 34, Y2 = 14;   // kazı alanı (m)
const float H = 10;                              // uçuş yüksekliği
const float ONDE = 0.70;                         // art arda iki karenin bindirmesi
const float YANDA = 0.55;                        // komşu iki şeridin bindirmesi

void serit(float y, float xa, float xb, float adim) {
  git(xa, y, H);                                 // şeridin başına gel
  yonel(xb, y, H);                               // sonuna doğru yola çık, durup bekleme
  float sonraki = 0;
  float L = abs(xb - xa);
  while (sonraki <= L + 0.1) {
    float yol = abs(konumX() - xa);
    if (yol >= sonraki - 0.3) {                  // her "adim" metrede bir kare
      fotografCek();
      sonraki += adim;
    }
    bekle(50);
  }
}

void setup() {
  Serial.begin(9600);
  float adim = 0.8 * H * (1 - ONDE);             // kareler arası yol
  float aralik = 1.2 * H * (1 - YANDA);          // şeritler arası uzaklık
  int n = (int)((Y2 - Y1) / aralik) + 1;         // şerit sayısı
  float pay = (Y2 - Y1) / n;                     // alanı eşit böl
  Serial.print(n); Serial.print(" serit, "); Serial.print(adim); Serial.println(" m'de bir kare");

  hizAyarla(4);
  kalkis(H);
  for (int i = 0; i < n; i++) {
    float y = Y1 + pay * (i + 0.5);
    if (i % 2 == 0) serit(y, X1, X2, adim);      // gidiş
    else serit(y, X2, X1, adim);                 // dönüş (yılankavi)
  }
  Serial.print("Pil: %"); Serial.println(pil());
  eveDon();
}

void loop() {}
`,
  score(run) {
    const c1 = share(run.map, (v) => v >= 1);
    const c3 = share(run.map, (v) => v >= 3);
    const home = landedHome(run);
    const score = Math.round(40 * Math.min(1, c1 / 0.99) + 45 * Math.min(1, c3 / 0.95) + (home ? 15 : 0));
    return { ok: c1 >= 0.95 && c3 >= 0.7 && home, score: run.shots.length ? score : 0, text: `${run.shots.length} kare: alanın ${yuzde(c1 * 100)} görüldü, ${yuzde(c3 * 100)} en az üç karede${home ? '' : '; eve inilmedi'}` };
  },
};

// ---------------------------------------------------------------- ilaçlama
/**
 * Püskürtme: Q mL/s, etkin şerit genişliği 1,5·h (en çok 4 m), damla düşüşü h/3 s.
 * Koninin kenarlarında ilaç azalır (yamuk dağılım): komşu şeritlerin kenarları üst üste binince doz düzgünleşir.
 */
export const SPRAY = { Q: 12, tank: 700, width: (h) => Math.min(4, 1.5 * h), fall: (h) => h / 3, lo: 1.2, hi: 3 };
const SPRAY_N = 20;
const SPRAY_W = Array.from({ length: SPRAY_N }, (_, k) => {
  const u = Math.abs((k + 0.5) / SPRAY_N - 0.5) * 2; // 0 orta, 1 en dış kenar (etkin genişliğin 1,33 katı)
  return u < 0.5 ? 1 : (1 - u) * 2;
});
const SPRAY_S = SPRAY_W.reduce((a, b) => a + b, 0);

const ilac = {
  name: 'Tarla ilaçlama',
  desc: '24 × 12 m tarlaya metrekareye 2 mL düşecek biçimde ilaç püskürt. Pompa sabit akıtır (12 mL/s): doz uçuş hızına bağlıdır. Damlalar rüzgârla sürüklenir, tarla dışına düşen ilaç ziyandır. Depoda 700 mL var ve drone uçtukça hafifler.',
  limit: 170,
  area: { X1: 6, Y1: 2, X2: 30, Y2: 14 },
  view: { eye: [14, -8, 10], look: [18, 7, 0] },
  payload: 0.22,
  rtk: true,
  wind: [0, 0, -1.4],
  gust: 0.15,
  obstacles: () => [...SCENERY],
  pads: [HOME],
  init(run) {
    run.dose = grid(this.area, 1);
    run.spray = { on: false, left: SPRAY.tank, used: 0, out: 0, full: run.payloadKg };
  },
  tick(run, dt) {
    const S = run.spray;
    const h = run.body.pos[1];
    if (!S.on || S.left <= 0 || h < 0.4) return;
    const q = Math.min(S.left, SPRAY.Q * dt);
    S.left -= q;
    S.used += q;
    run.body.extraMass = S.full * (S.left / SPRAY.tank);
    const W = run.body.windNow();
    const tf = SPRAY.fall(h);
    const w = SPRAY.width(h);
    const yaw = run.fc.est.yaw;
    const G = run.dose;
    for (let k = 0; k < SPRAY_N; k++) {
      const u = ((k + 0.5) / SPRAY_N - 0.5) * w * (4 / 3);
      const part = (q * SPRAY_W[k]) / SPRAY_S;
      const X = run.body.pos[0] - Math.sin(yaw) * u + W[0] * tf;
      const Y = -run.body.pos[2] + Math.cos(yaw) * u - W[2] * tf;
      const c = cellAt(G, X, Y);
      if (c < 0) S.out += part;
      else G.v[c] += part / (G.cell * G.cell);
    }
    G.rev++;
    if (S.left <= 0) run._print('Depo boşaldı\n');
  },
  api: (run, num) => ({
    pompa: ([on]) => {
      run.spray.on = !!num(on);
      return run.spray.on ? 1 : 0;
    },
    tank: () => Math.round(run.spray.left),
  }),
  code: `// Tarla ilaçlama: doz = debi / (hız × şerit genişliği)
const float X1 = 6, Y1 = 2, X2 = 30, Y2 = 14;    // tarla (m)
const float H = 2;                               // alçak uç: damla az sürüklenir
const float DEBI = 12;                           // pompa, mL/s
const float DOZ = 2;                             // hedef, mL/m²
const float GEN = 1.5 * H;                       // püskürtme genişliği (m)

float kayma;                                     // rüzgârın damlaları kuzeye taşıdığı yol

// Şerit çizgisinde kal: hedef hep 3 m önde, rüzgâr yana ittikçe hedef ters yana kayar
void cizgideGit(float yl, float xSon, int yonu) {
  while ((konumX() - xSon) * yonu < 0) {
    float sapma = konumY() - yl;
    yonel(konumX() + 3 * yonu, yl - sapma, H);
    bekle(50);
  }
}

void serit(float y, float xa, float xb) {
  int yonu = xb > xa ? 1 : -1;
  float yl = y - kayma;
  git(xa - 4 * yonu, yl, H);                     // tarlanın 4 m dışında hizaya gir
  cizgideGit(yl, xa, yonu);                      // sabit hıza ulaş
  pompa(1);                                      // tarla başladı
  cizgideGit(yl, xb, yonu);
  pompa(0);                                      // tarla bitti
}

void setup() {
  Serial.begin(9600);
  float hiz = DEBI / (DOZ * GEN);                // dozu tutturan hız
  Serial.print("Hız: "); Serial.print(hiz); Serial.println(" m/s");
  kalkis(H);

  float w = 0;                                   // rüzgârı 3 s ortalamayla ölç
  for (int i = 0; i < 30; i++) { w += ruzgarY(); bekle(100); }
  kayma = w / 30 * H / 3;                        // damla H/3 saniyede düşer
  Serial.print("Rüzgâr payı: "); Serial.print(kayma); Serial.println(" m");

  hizAyarla(hiz);
  int n = (int)((Y2 - Y1) / GEN + 0.5);
  for (int i = 0; i < n; i++) {
    float y = Y1 + GEN * (i + 0.5);
    if (i % 2 == 0) serit(y, X1, X2); else serit(y, X2, X1);
  }
  Serial.print("Kalan ilaç: "); Serial.print(tank()); Serial.println(" mL");
  hizAyarla(4);
  eveDon();
}

void loop() {}
`,
  score(run) {
    const S = run.spray;
    const good = share(run.dose, (v) => v >= SPRAY.lo && v <= SPRAY.hi);
    const waste = S.used ? S.out / S.used : 0;
    const home = landedHome(run);
    const score = Math.round(75 * Math.min(1, good / 0.95) + 15 * clamp(1 - waste / 0.2, 0, 1) + (home ? 10 : 0));
    return { ok: good >= 0.75 && home, score: S.used ? score : 0, text: S.used ? `Tarlanın ${yuzdede(good * 100)} doz doğru, ilacın ${yuzde(waste * 100)} dışarı düştü${home ? '' : '; eve inilmedi'}` : 'İlaç püskürtülmedi.' };
  },
};

// ---------------------------------------------------------------- rüzgâr türbini
export const TURBINE = { X: 14, Y: 20, hub: 22, L: 9, a: 25, front: 1.4 };
const bladePt = (a, r) => [TURBINE.X + r * Math.cos(a * D2R), TURBINE.Y - TURBINE.front, TURBINE.hub + r * Math.sin(a * D2R)];
const TURB_PTS = [0, 120, 240].flatMap((d, i) => [4.5, 8.3].map((r) => ({ blade: i + 1, r, p: bladePt(TURBINE.a + d, r) })));

const turbin = {
  name: 'Rüzgâr türbini denetimi',
  desc: 'Durdurulmuş türbinin üç kanadını denetle: her kanadın ortasını ve ucunu 3–8 m uzaktan, kamera oraya bakarken fotoğrafla. Kanatların açısını rotorAci() verir; noktaları sinüs ve kosinüsle bulacaksın. Rüzgâr var, kanatlara 2 m’den çok yaklaşma.',
  limit: 200,
  wind: [2.2, 0, 1.8],
  gust: 0.25,
  turbine: TURBINE,
  view: { eye: [2, -14, 15], look: [13, 18, 17] },
  obstacles: () => [
    capsule([TURBINE.X, TURBINE.Y, 0], [TURBINE.X, TURBINE.Y, TURBINE.hub - 0.8], 0.75, 'Türbin kulesine çarptı', 'tower'),
    capsule([TURBINE.X, TURBINE.Y - 0.8, TURBINE.hub], [TURBINE.X, TURBINE.Y + 2.4, TURBINE.hub], 0.9, 'Türbin gövdesine çarptı', 'nacelle'),
    ...[0, 120, 240].map((d) => capsule(bladePt(TURBINE.a + d, 0), bladePt(TURBINE.a + d, TURBINE.L), 0.3, 'Kanada çarptı', 'blade')),
    ...SCENERY,
  ],
  pads: [HOME],
  init(run) {
    run.blades = new Set();
    run.near = Infinity;
  },
  tick(run) {
    const p = run.body.pos;
    for (const o of run.body.obstacles) {
      if (o.type !== 'capsule') continue;
      const ab = o.b.map((v, i) => v - o.a[i]);
      const k = clamp(ab.reduce((s, v, i) => s + v * (p[i] - o.a[i]), 0) / ab.reduce((s, v) => s + v * v, 0), 0, 1);
      run.near = Math.min(run.near, Math.hypot(...p.map((v, i) => v - o.a[i] - k * ab[i])) - o.r);
    }
  },
  photo(run, f) {
    let hit = '';
    for (const [i, q] of TURB_PTS.entries()) {
      const dx = q.p[0] - f.X;
      const dy = q.p[1] - f.Y;
      const d = Math.hypot(dx, dy);
      const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - f.yaw), Math.cos(Math.atan2(dy, dx) - f.yaw))) / D2R;
      if (d > 3 && d < 8 && off < 12 && Math.abs(q.p[2] - f.h) < 1.5) {
        run.blades.add(i);
        hit = `${q.blade}. kanat, ${q.r > 6 ? 'uç' : 'orta'}`;
      }
    }
    run._print(hit ? `   ✔ ${hit}\n` : '   karede denetim noktası yok\n');
  },
  api: () => ({ rotorAci: () => TURBINE.a }),
  code: `// Rüzgâr türbini denetimi: kanat üstündeki noktayı kutupsal koordinattan bul
const float TX = 14, TY = 20, GOBEK = 22;        // kule konumu ve göbek yüksekliği (m)
const float UZAK = 6;                            // rotorun önünde durulacak uzaklık
float yaricap[2] = {4.5, 8.3};                   // kanadın ortası ve ucu

void setup() {
  Serial.begin(9600);
  hizAyarla(3);
  float a0 = rotorAci();                         // 1. kanadın açısı (0 = sağ, 90 = yukarı)
  Serial.print("Rotor açısı: "); Serial.println(a0);
  float y = TY - UZAK;                           // hep rotor düzleminin güneyinde kal
  kalkis(14);
  git(TX, y, 14);

  for (int k = 0; k < 3; k++) {                  // üç kanat, 120° arayla
    float a = radians(a0 + 120 * k);
    for (int i = 0; i < 2; i++) {
      float x = TX + yaricap[i] * cos(a);        // sağ-sol
      float h = GOBEK + yaricap[i] * sin(a);     // yukarı-aşağı
      git(x, y, h);
      bak(x, TY);                                // kamerayı kanada çevir
      bekle(700);                                // rüzgârda sallanma dursun
      fotografCek();
    }
  }
  eveDon();
}

void loop() {}
`,
  score(run) {
    const n = run.blades.size;
    const home = landedHome(run);
    const near = clamp((run.near - 1) / 1.5, 0, 1);
    return { ok: n === 6 && home, score: Math.round(n * 12 + (home ? 14 : 0) + (n ? 14 * near : 0)), text: `6 denetim noktasının ${n} tanesi çekildi, kanatlara en yakın ${Number.isFinite(run.near) ? run.near.toFixed(1).replace('.', ',') : '–'} m${home ? '' : '; eve inilmedi'}` };
  },
};

// ---------------------------------------------------------------- ışık gösterisi
const HEART = { Y: 14, k: 0.32, h0: 10 };
/** Kalp eğrisi: u 0…2π → (X, h). */
export const heartPt = (u) => [HEART.k * 16 * Math.sin(u) ** 3, HEART.h0 + HEART.k * (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u))];
export const HEART_PTS = Array.from({ length: 160 }, (_, i) => heartPt((i / 160) * 2 * Math.PI));

const gosteri = {
  name: 'Gece ışık gösterisi',
  desc: 'Gece uçuşu: drone’un altındaki RGB LED’i yakıp gökyüzüne ışıkla kalp çiz. Uzun pozlama yapan bir kamera ışığın izini kaydeder. Kalp, 14 m kuzeydeki düşey düzlemde; ışık yalnız şeklin üstündeyken yanmalı.',
  limit: 150,
  night: true,
  view: { eye: [0, -3, 5], look: [0, 14, 9.2] },
  rtk: true,
  shape: HEART_PTS.map(([X, h]) => [X, HEART.Y, h]),
  obstacles: () => [...SCENERY],
  pads: [HOME],
  init(run) {
    run.led = [0, 0, 0];
    run.light = [];
  },
  tick(run) {
    if (!run.led.some((v) => v > 8)) return;
    const p = run.body.pos;
    run.light.push({ X: p[0], Y: -p[2], h: p[1], c: run.led });
  },
  api: (run, num) => ({
    isik: ([r, g, b]) => {
      run.led = [r, g, b].map((v) => clamp(Math.round(num(v)), 0, 255));
      return 1;
    },
  }),
  code: `// Gece ışık gösterisi: parametrik eğriyi zamanla gezerek gökyüzüne kalp çiz
const float DUZLEM = 14;                         // çizimin yapıldığı düşey düzlem (Y)
const float OLCEK = 0.32, ORTA = 10;             // büyüklük ve orta yükseklik (m)
const float HIZ = 1.1;                           // eğri üstünde m/s (dikey hız sınırı 1,2)

float egriX(float u) { return OLCEK * 16 * pow(sin(u), 3); }
float egriH(float u) {
  return ORTA + OLCEK * (13 * cos(u) - 5 * cos(2 * u) - 2 * cos(3 * u) - cos(4 * u));
}

void setup() {
  Serial.begin(9600);
  hizAyarla(3);
  kalkis(6);
  git(egriX(0), DUZLEM, egriH(0));               // ışık kapalıyken başlangıca git
  bekle(1000);
  hizAyarla(2);

  float u = 0;
  isik(255, 40, 90);
  while (u < 2 * PI) {
    float x = egriX(u), h = egriH(u);
    float dx = egriX(u + 0.01) - x, dh = egriH(u + 0.01) - h;
    float ds = sqrt(dx * dx + dh * dh) / 0.01;   // u bir birim artınca alınan yol
    u += HIZ * 0.05 / max(ds, 0.6);              // hız sabit kalsın diye u'yu yavaşlat
    yonel(egriX(u), DUZLEM, egriH(u));           // hedef noktayı eğri boyunca kaydır
    bekle(50);
  }
  isik(0, 0, 0);
  hizAyarla(3);
  eveDon();
}

void loop() {}
`,
  score(run) {
    const L = run.light;
    const home = landedHome(run);
    if (L.length < 40) return { ok: false, score: 0, text: 'Işık yakılmadı ya da çok kısa yandı.' };
    let e = 0;
    const seen = new Set();
    for (const p of L) {
      let best = Infinity;
      let bi = 0;
      for (const [i, [X, h]] of HEART_PTS.entries()) {
        const d = Math.hypot(p.X - X, p.h - h, p.Y - HEART.Y);
        if (d < best) [best, bi] = [d, i];
      }
      e += best;
      if (best < 0.7) for (let k = -2; k <= 2; k++) seen.add((bi + k + 160) % 160);
    }
    e /= L.length;
    run.shapeErr = e;
    const cov = seen.size / 160;
    const score = Math.round(50 * Math.min(1, cov / 0.97) + 40 * clamp(1 - (e - 0.25) / 0.6, 0, 1) + (home ? 10 : 0));
    return { ok: cov > 0.85 && e < 0.6 && home, score, text: `Kalbin ${yuzde(cov * 100)} çizildi, ortalama sapma ${e.toFixed(2).replace('.', ',')} m${home ? '' : '; eve inilmedi'}` };
  },
};

// ---------------------------------------------------------------- çok duraklı dağıtım
const STOPS = [[20, -6], [-8, 12], [28, 8], [9, -10], [4, 18], [16, 9], [19, 21]];
let bestTour = null;
/** En kısa turun uzunluğu (0,0 → bütün duraklar → 0,0), bütün sıralar denenerek. */
export function shortestTour(P = STOPS) {
  if (P === STOPS && bestTour) return bestTour;
  let best = Infinity;
  const used = new Array(P.length).fill(false);
  const go = (x, y, n, len) => {
    if (len >= best) return;
    if (n === P.length) {
      best = Math.min(best, len + Math.hypot(x, y));
      return;
    }
    for (let i = 0; i < P.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      go(P[i][0], P[i][1], n + 1, len + Math.hypot(P[i][0] - x, P[i][1] - y));
      used[i] = false;
    }
  };
  go(0, 0, 0, 0);
  if (P === STOPS) bestTour = best;
  return best;
}

const dagitim = {
  name: 'Çok duraklı dağıtım',
  desc: 'Yedi kapıya küçük paketler bırak ve eve dön. Siparişler karışık sırada geldi: listedeki sırayla gidersen yol neredeyse iki katına çıkar. En kısa turu programa buldur; alınan yol puanlanır. teslimEt() yalnız durağın üstünde, 3,5 m’nin altında ve dururken çalışır.',
  limit: 260,
  stops: STOPS,
  view: { eye: [8, -32, 25], look: [10, 4, 0] },
  payload: 0.14,
  obstacles: () => [box(24, -3, 4, 3, 4, 'Ev'), box(12, 4, 3, 4, 5, 'Ev'), box(-3, 14, 4, 4, 4, 'Ev'), box(23, 15, 4, 3, 4.5, 'Ev'), tree(-14, 6), tree(14, -14, 6), tree(30, 18, 7), tree(8, 26, 7), tree(0, -12, 5)],
  pads: [HOME, ...STOPS.map(([X, Y], i) => ({ X, Y, r: 1.5, kind: 'photo', label: i + 1 }))],
  init(run) {
    run.delivered = new Set();
    run.order = [];
    run.path = 0;
    run.fullKg = run.payloadKg;
  },
  tick(run) {
    const p = run.body.pos;
    const q = run.lastP;
    if (q && p[1] > 0.3) run.path += Math.hypot(p[0] - q[0], p[2] - q[1]) > 0.03 ? Math.hypot(p[0] - q[0], p[2] - q[1]) : 0;
    run.lastP = [p[0], p[2]];
  },
  api: (run, num) => ({
    durakSayisi: () => STOPS.length,
    durakX: ([i]) => STOPS[num(i)]?.[0] ?? 0,
    durakY: ([i]) => STOPS[num(i)]?.[1] ?? 0,
    teslimEt: () => {
      const p = run.body.pos;
      const i = STOPS.findIndex(([X, Y]) => Math.hypot(p[0] - X, -p[2] - Y) < 1.8);
      const v = Math.hypot(run.body.vel[0], run.body.vel[2]);
      if (i < 0) return run._print('Teslim edilmedi: durağın üstünde değilsin\n'), 0;
      if (p[1] > 3.5) return run._print('Teslim edilmedi: 3,5 m’nin altına in\n'), 0;
      if (v > 0.8) return run._print('Teslim edilmedi: önce dur\n'), 0;
      if (run.delivered.has(i)) return 0;
      run.delivered.add(i);
      run.order.push(i);
      run.body.extraMass = run.fullKg * (1 - run.delivered.size / STOPS.length);
      run.body.events.push({ type: 'drop', t: run.t });
      run._print(`📦 ${i + 1}. durağa teslim edildi\n`);
      return 1;
    },
  }),
  code: `// Çok duraklı dağıtım: en yakın komşu + 2-opt ile kısa tur bul
const int N = 7;
float x[8], y[8];                                // 0: ev, 1..7: duraklar
int tur[8];                                      // ziyaret sırası

float uzak(int a, int b) {
  return sqrt((x[a] - x[b]) * (x[a] - x[b]) + (y[a] - y[b]) * (y[a] - y[b]));
}

float turBoyu() {
  float t = uzak(tur[N], 0);                     // son duraktan eve
  for (int i = 0; i < N; i++) t += uzak(tur[i], tur[i + 1]);
  return t;
}

void enYakinKomsu() {                            // 1. adım: hep en yakındaki durağa git
  bool gidildi[8];
  for (int i = 0; i <= N; i++) gidildi[i] = false;
  tur[0] = 0;
  for (int k = 1; k <= N; k++) {
    int enIyi = -1;
    for (int j = 1; j <= N; j++)
      if (!gidildi[j] && (enIyi < 0 || uzak(tur[k - 1], j) < uzak(tur[k - 1], enIyi))) enIyi = j;
    tur[k] = enIyi;
    gidildi[enIyi] = true;
  }
}

void ikiOpt() {                                  // 2. adım: turun bir parçasını ters çevir, kısaldıysa sakla
  bool degisti = true;
  while (degisti) {
    degisti = false;
    for (int i = 1; i < N; i++)
      for (int j = i + 1; j <= N; j++) {
        float once = turBoyu();
        for (int a = i, b = j; a < b; a++, b--) { int g = tur[a]; tur[a] = tur[b]; tur[b] = g; }
        if (turBoyu() < once - 0.01) degisti = true;
        else for (int a = i, b = j; a < b; a++, b--) { int g = tur[a]; tur[a] = tur[b]; tur[b] = g; }
      }
  }
}

void setup() {
  Serial.begin(9600);
  x[0] = 0; y[0] = 0;
  for (int i = 0; i < N; i++) { x[i + 1] = durakX(i); y[i + 1] = durakY(i); }
  for (int i = 0; i <= N; i++) tur[i] = i;
  Serial.print("Listedeki sıra: "); Serial.print(turBoyu()); Serial.println(" m");
  enYakinKomsu();
  Serial.print("En yakın komşu: "); Serial.print(turBoyu()); Serial.println(" m");
  ikiOpt();
  Serial.print("2-opt sonrası: "); Serial.print(turBoyu()); Serial.println(" m");

  hizAyarla(5);
  kalkis(7);                                     // evler 5 m: üstlerinden geç
  for (int k = 1; k <= N; k++) {
    int d = tur[k];
    git(x[d], y[d], 7);
    git(x[d], y[d], 3);
    teslimEt();
    git(x[d], y[d], 7);
  }
  git(0, 0, 7);
  in();
}

void loop() {}
`,
  score(run) {
    const n = run.delivered.size;
    const home = landedHome(run);
    const r = run.path / shortestTour();
    const score = Math.round((n / STOPS.length) * 50 + (n === STOPS.length ? 38 * clamp(1 - (r - 1.06) / 0.6, 0, 1) : 0) + (home ? 12 : 0));
    return { ok: n === STOPS.length && home, score, text: `${n}/${STOPS.length} teslimat, yol ${run.path.toFixed(0)} m (en kısa tur ${shortestTour().toFixed(0)} m)${home ? '' : '; eve inilmedi'}` };
  },
};

// ---------------------------------------------------------------- kanyon
const CANYON = [[4, 0], [12, 0], [19, 4], [22, 12], [17, 19], [8, 20], [-1, 24]];
const HALF = 2.5;
/** Orta çizgiden ±HALF kaydırılmış iki kıyı (köşelerde gönye). */
export function canyonSides(P = CANYON, w = HALF) {
  const side = (s) =>
    P.map((p, i) => {
      const dir = (a, b) => {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      };
      const d1 = i ? dir(P[i - 1], p) : dir(p, P[1]);
      const d2 = i < P.length - 1 ? dir(p, P[i + 1]) : d1;
      const n = [-(d1[1] + d2[1]), d1[0] + d2[0]];
      const L = Math.hypot(...n);
      const k = w / ((n[0] / L) * -d1[1] + (n[1] / L) * d1[0]);
      return [p[0] + (n[0] / L) * k * s, p[1] + (n[1] / L) * k * s];
    });
  return [side(1), side(-1)];
}
const EXIT = [-7, 26];
const noGps = (run) => () => {
  throw new CodeError('Kanyonda GPS sinyali yok: git ve konum kullanılamaz. hizVer() ile uç, mesafeYon() ile ölç.', run.line);
};

const kanyon = {
  name: 'GPS’siz kanyon geçişi',
  desc: 'Kıvrılan, 5 m genişliğinde bir kanyondan geç. İçeride GPS yok: konum ve git() çalışmaz. mesafeYon() ile iki yandaki duvarı ölç, hizVer() ile hız komutu vererek ortada kal ve çıkışta in. 6 m’nin üstüne çıkmak yasak.',
  limit: 110,
  needs: ['tof'],
  canyon: CANYON,
  view: { eye: [4, -16, 27], look: [10, 10, 0] },
  obstacles: () => {
    const W = [];
    for (const s of canyonSides()) for (let i = 1; i < s.length; i++) W.push(wall(s[i - 1][0], s[i - 1][1], s[i][0], s[i][1], 9));
    return [...W, tree(-14, 8), tree(28, 22, 7), tree(8, -10, 6), tree(26, -8, 7), tree(10, 8, 5, 1.4)];
  },
  pads: [HOME, { X: EXIT[0], Y: EXIT[1], r: 2.5, kind: 'target' }],
  init(run) {
    run.near = Infinity;
    run.maxH = 0;
    run.inside = false;
  },
  tick(run) {
    const p = run.body.pos;
    run.maxH = Math.max(run.maxH, p[1]);
    if (p[1] < 0.5) return;
    for (const o of run.body.obstacles) {
      if (o.type !== 'wall') continue;
      const ex = o.x2 - o.x1;
      const ez = o.z2 - o.z1;
      const k = clamp(((p[0] - o.x1) * ex + (p[2] - o.z1) * ez) / (ex * ex + ez * ez), 0, 1);
      const d = Math.hypot(p[0] - o.x1 - k * ex, p[2] - o.z1 - k * ez);
      run.near = Math.min(run.near, d);
    }
  },
  api: (run) => ({ git: noGps(run), ileri: noGps(run), yonel: noGps(run), konumX: noGps(run), konumY: noGps(run), eveDon: noGps(run) }),
  code: `// GPS'siz kanyon: iki yandaki uzaklığı eşitle, burnu açık yöne çevir
const float ILERI = 1.6;                         // m/s
const float K_YAN = 0.6;                         // ortaya kayma kazancı
const float K_DON = 22;                          // dönüş kazancı (°/s, metre başına)

void setup() {
  Serial.begin(9600);
  kalkis(2.5);
  hizVer(ILERI, 0, 0, 0);                        // kanyonun ağzına gir
  while (mesafeYon(90) > 3.9 || mesafeYon(-90) > 3.9) bekle(50);
  Serial.println("Kanyondayım");

  int acik = 0;
  while (acik < 6) {                             // iki yan da uzun süre boşsa çıktık
    float sag = mesafeYon(90), sol = mesafeYon(-90);
    float capSag = mesafeYon(40), capSol = mesafeYon(-40);
    float on = onMesafe();
    float yan = K_YAN * (sag - sol) / 2;         // sağ genişse sağa kay
    float don = K_DON * (capSag - capSol);       // hangi çapraz daha açıksa oraya dön
    float v = on < 3 ? ILERI * 0.5 : ILERI;      // önü kapalıysa yavaşla
    hizVer(v, constrain(yan, -0.8, 0.8), 0, constrain(don, -70, 70));
    if (sag > 3.9 && sol > 3.9) acik++; else acik = 0;
    bekle(50);
  }
  Serial.println("Çıkış");
  hizVer(1.5, 0, 0, 0);
  bekle(3000);                                   // piste kadar düz git
  hizVer(0, 0, 0, 0);
  bekle(1500);
  in();
}

void loop() {}
`,
  score(run) {
    const d = Math.hypot(run.body.pos[0] - EXIT[0], -run.body.pos[2] - EXIT[1]);
    const landed = !run.fc.armed && run.body.onGround && !run.body.crashed;
    if (run.maxH > 6.5) return { ok: false, score: 0, text: `Kanyonun üstüne çıkıldı (${run.maxH.toFixed(1).replace('.', ',')} m, en çok 6 m).` };
    const out = d < 7;
    const score = Math.round((out && landed ? 50 : 0) + (out ? 20 * clamp(1 - (d - 2.5) / 4, 0, 1) + 15 * clamp((run.near - 0.6) / 1, 0, 1) + 15 * clamp((75 - run.t) / 30, 0, 1) : 0));
    return { ok: out && landed, score, text: out ? `Kanyon geçildi: duvara en yakın ${run.near.toFixed(1).replace('.', ',')} m, piste ${d.toFixed(1).replace('.', ',')} m` : 'Kanyonun çıkışına varılmadı.' };
  },
};

export const MISSIONS2 = { harita, ilac, turbin, gosteri, dagitim, kanyon };

/** Yalnız bu görevlerde çalışan komutlar (başka görevde açık bir hata verir). */
export const MISSION_API2 = [
  ['pompa(acik)', 'pump', 'İlaçlama pompasını aç (1) ya da kapat (0); yalnız “Tarla ilaçlama” görevinde.'],
  ['tank()', 'tankLeft', 'Depoda kalan ilaç (mL); yalnız “Tarla ilaçlama” görevinde.'],
  ['rotorAci()', 'rotorAngle', 'Türbinin 1. kanadının açısı (°, güneyden bakınca 0 = sağ, 90 = yukarı).'],
  ['isik(r, g, b)', 'light', 'Alttaki RGB LED’in rengi (0–255); 0, 0, 0 söndürür. Yalnız “Gece ışık gösterisi” görevinde.'],
  ['durakSayisi()', 'stopCount', 'Dağıtım listesindeki durak sayısı.'],
  ['durakX(i)', 'stopX', 'i. durağın doğu konumu (m), i = 0’dan başlar.'],
  ['durakY(i)', 'stopY', 'i. durağın kuzey konumu (m).'],
  ['teslimEt()', 'deliver', 'Altındaki durağa paketi bırak: 3,5 m’nin altında ve dururken çalışır; başarılıysa 1.'],
];
