// Tasarım görevleri: açık uçlu problemler. Öğrenci devreyi kendi tasarlar; program devrenin bir kopyası
// üzerinde test tezgâhı kurarak (ışığı değiştir, anahtarlara bas, potu çevir…) otomatik puanlar.
import { Circuit } from '../circuit.js';
import { Simulation } from '../sim/simulation.js';
import { lab, comps, rep, I, lit, sameNet, meter, boards, preset } from './kit.js';
import { find555 } from '../ui/explain.js';
import { nearestE, E12 } from '../ui/calculators.js';
import { perfResistors, kitBoard, brokenBoard, summary as solderSummary } from './l13.js';
import { solderPerfect, clearJoint } from '../solder/board.js';
import { createWorld } from '../robot/world.js';
import { autoMap, advanceWithRobot, worldOpts, applyMotors } from '../robot/bind.js';
import { robotCircuit, ROBOT_CODE, ROBOT_PROJECTS } from '../presets-robot.js';
import { PRESETS as DRONE_PRESETS } from '../drone/catalog.js';
import { analyze as analyzeDrone } from '../drone/design.js';
import { runManeuver } from '../drone/tune.js';
import { MissionRun, MISSIONS } from '../drone/mission.js';

// ---------------------------------------------------------------- yardımcılar

/** Devrenin kopyasını kur, değiştir, bir süre çalıştır → { circuit, sim } */
export function bench(x, mutate, secs = 0.4) {
  const c = Circuit.fromJSON(x.circuit.toJSON());
  mutate?.(c);
  const sim = new Simulation(c);
  for (let k = 0; k < Math.round(secs * 60); k++) sim.advance(1 / 60);
  return { circuit: c, sim };
}
const setAll = (c, type, props) => c.components.filter((k) => k.type === type).forEach((k) => Object.assign(k.props, props));

/** a.ta ile b.tb doğrudan ya da tek bir direnç üzerinden bağlı mı? */
function linked(x, a, ta, b, tb) {
  if (sameNet(x, a, ta, b, tb)) return true;
  return comps(x, 'resistor').some((r) => (sameNet(x, a, ta, r, 0) && sameNet(x, r, 1, b, tb)) || (sameNet(x, a, ta, r, 1) && sameNet(x, r, 0, b, tb)));
}

const IGNORE = new Set(['breadboard', 'perfboard', 'stripboard', 'pcbkit', 'ground', 'note', 'junction', 'multimeter']);
function allowedCheck(x, allowed) {
  const bad = [...new Set(x.circuit.components.filter((c) => !IGNORE.has(c.type) && !allowed.includes(c.type)).map((c) => c.type))];
  return { text: bad.length ? `Yalnızca izin verilen parçalar (fazla: ${bad.join(', ')})` : 'Yalnızca izin verilen parçalar kullanıldı', ok: !bad.length, req: true };
}
const noBurn = (x) => ({ text: 'Hiçbir parça yanmadı / patlamadı', ok: !x.circuit.components.some((c) => c.props.burned || c.props.blown), req: true });
const mA = (a) => `${(a * 1000).toFixed(1)} mA`;

/** checks → { ok, stars (0–3), checks } */
export function grade(checks) {
  const ok = checks.filter((c) => c.req).every((c) => c.ok);
  const bonus = checks.filter((c) => !c.req && c.ok).length;
  return { ok, stars: ok ? Math.min(3, 1 + bonus) : 0, checks };
}

/** Robot görevleri: devrenin kopyasını robot dünyasında başsız çalıştır. */
export function robotRun(x, track, secs, stopWhenDone = true) {
  const c = Circuit.fromJSON(x.circuit.toJSON());
  const sim = new Simulation(c);
  const map = autoMap(c);
  const w = createWorld(track, worldOpts(map));
  if (!w.isArm) applyMotors(w, c, map);
  const ok = w.isArm ? map.arm.length >= 3 : !!(map.left && map.right);
  if (ok) for (let k = 0; k < secs * 25 && !(stopWhenDone && w.done()); k++) advanceWithRobot(sim, 1 / 25, w, c, map, { budgetMs: 1e9 });
  const err = c.components.map((k) => sim.states.get(k.id)?.error).find(Boolean);
  return { w, st: w.stats, motors: ok, err };
}
const robotBase = (r) => [
  { text: 'Devrede iki tekerlek motoru var', ok: r.motors, req: true },
  { text: r.err ? `Program hatasız çalışıyor (hata: ${r.err.message})` : 'Program hatasız çalışıyor', ok: !r.err, req: true },
];
const sec = (s) => `${s.toFixed(1).replace('.', ',')} s`;
const ARM_SORT_STUB = `#include <Servo.h>
#include <Wire.h>
#include <Adafruit_TCS34725.h>
Servo taban, omuz, dirsek, kiskac;
Adafruit_TCS34725 renk;

void setup() {
  Serial.begin(9600);
  taban.attach(3); omuz.attach(5); dirsek.attach(6); kiskac.attach(9);
  renk.begin();
}

void loop() {
  // besleme noktasındaki rengi oku ve yazdır; kolu sen sür
  Serial.print(renk.readRed()); Serial.print(" ");
  Serial.print(renk.readGreen()); Serial.print(" ");
  Serial.println(renk.readBlue());
  delay(500);
}
`;
const ROBOT_STUB = `const int ENA = 5, IN1 = 7, IN2 = 8, IN3 = 9, IN4 = 10, ENB = 6;

void motorlar(int sol, int sag) {      // -255 .. 255 (+ ileri)
  digitalWrite(IN1, sol > 0); digitalWrite(IN2, sol < 0); analogWrite(ENA, abs(sol));
  digitalWrite(IN3, sag > 0); digitalWrite(IN4, sag < 0); analogWrite(ENB, abs(sag));
}

void setup() {
  int p[] = {ENA, IN1, IN2, IN3, IN4, ENB};
  for (int i = 0; i < 6; i++) pinMode(p[i], OUTPUT);
}

void loop() {
  motorlar(150, 150);   // TODO: sensörleri oku ve karar ver
}
`;

// ---------------------------------------------------------------- v1.20 robot / drone görev yardımcıları
const robotProject = (name, code) => {
  const c = ROBOT_PROJECTS.find((p) => p.name.startsWith(name)).build();
  if (code != null) c.components.find((k) => k.type === 'uno').props.code = code;
  return c;
};
/** Hiç hareket etmeyen başlangıç kodu (motorlar duruk) */
const IDLE_STUB = ROBOT_STUB.replace('motorlar(150, 150);   // TODO: sensörleri oku ve karar ver', 'motorlar(0, 0);   // TODO: sensörleri oku ve karar ver');
const armStub = () =>
  robotProject(
    'Robot kol: ters',
    `#include <Servo.h>
// Robot kol: taban → 3, omuz → 5, dirsek → 6, kıskaç → 9
Servo taban, omuz, dirsek, kiskac;

void setup() {
  taban.attach(3); omuz.attach(5); dirsek.attach(6); kiskac.attach(9);
  // TODO: ters kinematikle küpleri kutulara taşı
}

void loop() {}
`,
  );

/** Drone görev tezgâhı: devre boş, drone durumu devreye iliştirilir (atölye açıksa onun durumu puanlanır). */
function droneBench(st) {
  const c = new Circuit();
  const codes = {};
  for (const id of Object.keys(MISSIONS)) codes[id] = st.codes?.[id] ?? MISSION_STUB;
  c.drone = { profile: 'dengeli', ...st, codes };
  return c;
}
const droneState = (x) => globalThis.__droneShop?.challengeState?.() || x.circuit.drone || { sel: { ...DRONE_PRESETS.fs5 }, codes: {} };
const MISSION_STUB = `// Görev kodu: kalkis(m), git(x, y, h), bekle(ms), in(), yukBirak() …
void setup() {
  kalkis(3);
  // TODO: rotayı yaz
  in();
}

void loop() {}
`;
function flyMission(d, id) {
  const r = new MissionRun(d.sel, id, d.codes?.[id] ?? '');
  while (!r.result && r.t < 400) r.step(0.1);
  return r.result || { ok: false, score: 0, stars: 0, text: 'Süre doldu', t: r.t, mah: 0 };
}
const MISSION_CH = {
  halka: { title: 'Drone görevi: halka parkuru', diff: 2, brief: 'Dört halkanın ortasından **sırayla** geç ve kalkış pistine in. Halkalar: 1 (8, 0) h 3, 2 (16, 8) h 4, 3 (8, 16) h 5, 4 (0, 8) h 3 — X doğu, Y kuzey, metre.', hint: 'Her halka için önündeki ve arkasındaki noktayı sırayla git() ile ver; halkanın yüksekliğinde uç.', bonus: [(r) => ({ text: '★★ ya da daha iyi', ok: r.stars >= 2 }), (r) => ({ text: `★★★ (${r.score} puan)`, ok: r.stars >= 3 })] },
  inis: { title: 'Drone görevi: hassas iniş', diff: 2, brief: 'Kuzeydoğudaki iniş pistinin (18, 12) **tam ortasına** in. Arada 4 m’lik bir bina var.', hint: 'Binanın üstünden yüksekte uç, hedefin üstünde alçal, bekle(1500) ile sallanmayı söndür, sonra in().', bonus: [(r) => ({ text: `Puan ≥ 70 (${r.score})`, ok: r.score >= 70 }), (r) => ({ text: `40 s’den kısa (${sec(r.t)})`, ok: r.t < 40 })] },
  teslimat: { title: 'Drone görevi: paket teslimatı', diff: 3, brief: 'Paketi (−10, 24) noktasındaki teslim alanına **bırak** (yukBirak) ve eve dön. Paket drone’un kütlesine eklenir.', hint: 'Yüksekten uç, alanın üstünde alçal, yukBirak(), sonra yeniden yüksel ve eve dön.', bonus: [(r) => ({ text: '★★ ya da daha iyi', ok: r.stars >= 2 }), (r) => ({ text: `★★★ (${r.score} puan)`, ok: r.stars >= 3 })] },
  kesif: { title: 'Drone görevi: fotoğraf keşfi', diff: 2, brief: 'Dört keşif işaretinin — (12, −6), (22, 8), (6, 18), (−10, 8) — her birinin **üstünden 4–10 m yükseklikte** fotoğraf çek (fotografCek), sonra eve dönüp in. Arada 6 m’lik bir su deposu var.', hint: 'Koordinatları iki diziye koy, for döngüsüyle her hedefe git(); fotoğraftan önce bekle(600) ile sallanmayı söndür. Sonunda eveDon().', bonus: [(r) => ({ text: `★★★ (${r.score} puan)`, ok: r.stars >= 3 }), (r) => ({ text: `70 s’den kısa (${sec(r.t)})`, ok: r.t < 70 })] },
  takip: { title: 'Drone görevi: araç takibi', diff: 3, brief: '(0, 15) merkezli elips yolda ~2 m/s giden kara aracını **15.–55. saniyeler** arasında **3–8 m** yükseklikte izle (zamanın en az %60’ında araca 3 m’den yakın ol), sonra eve dönüp in. Aracın konumu: hedefX(), hedefY().', hint: 'git() varmayı beklediği için hareketli hedefte geride kalır; döngüde yonel(x, y, h) + bekle(100) kullan. Aracın hızını iki ölçüm arasındaki farktan kestirip biraz ilerisini hedeflersen (öngörü) gecikme azalır.', bonus: [(r) => ({ text: `★★★ (${r.score} puan)`, ok: r.stars >= 3 }), (r) => ({ text: `90 s’den kısa (${sec(r.t)})`, ok: r.t < 90 })] },
  devriye: { title: 'Drone görevi: pil bütçeli devriye', diff: 3, brief: '**Yıpranmış pil** (tam dolu ama kapasitesi ~1 dakikalık askıya yetiyor) ile sekiz devriye noktasını — (14, 4), (22, 14), (12, 24), (−2, 28), (−14, 20), (−22, 8), (−18, −6), (−6, −12) — sırayla dolaş ve **pil bitmeden** eve in. Her nokta +10, eve dönüş +20 puan; pil kritik düzeye inerse drone olduğu yere iner ve görev başarısız olur. Ağaçlar 8 m’ye kadar: 10 m’de uç.', hint: 'Uçarken tüketimini ölç: oran = (başlangıç pili − pil()) / geçen süre. Bir sonraki noktaya gitmeden önce “oraya git + oradan eve dön” süresini hesapla; gereken pil + güvenlik payı (%10–15) kalan pilden fazlaysa döngüden çık ve eveDon().', bonus: [(r) => ({ text: `En az 4 nokta (${r.score} puan)`, ok: r.score >= 60 }), (r) => ({ text: `En az 5 nokta (${r.score} puan)`, ok: r.score >= 70 })] },
  platform: { title: 'Drone görevi: hareketli araca iniş', diff: 3, brief: 'Oval yolda ~1,2 m/s giden aracın **güvertesindeki işarete** in. Araç durmaz; aşağı bakan kamera işareti yakından görür (isaretGor, isaretX/Y). Güvertenin üstündeyken motorKapat() ile bırak — yüksekten bırakırsan çarpar.', hint: 'Önce hedefX/hedefY ile aracın üstüne gel (yonel + öngörü). İşaret görününce hedefi konumX()+isaretX() yap ve ortadayken yavaşça alçal; kaçırırsan yüksel. Güvertenin ~20 cm üstünde bir süre sabit kalınca motorKapat().', bonus: [(r) => ({ text: `★★★ (${r.score} puan)`, ok: r.stars >= 3 }), (r) => ({ text: `30 s’den kısa (${sec(r.t)})`, ok: r.t < 30 })] },
  arama: { title: 'Drone görevi: arama-kurtarma', diff: 3, brief: 'Kayıp yürüyüşçü 40 × 28 m’lik arama alanında (X −20…20, Y 6…34) — konumu her denemede değişir. Termal kamerayla (isiVar, isiX/Y) alanı tara, kazazedenin **3 m yakınında** isaretle() çağır, eve dön ve in. Ne kadar erken bulursan o kadar puan.', hint: 'Biçerdöver (zikzak) deseni: 10 m’de kamera yerde ~4,5 m yarıçap görür, şeritleri 8 m arayla koy ki boşluk kalmasın. Şerit boyunca yonel() ile uç ve isiVar()’ı döngüde kontrol et; görünce git(konumX() + isiX(), konumY() + isiY(), h), bekle, gerekirse düzelt, sonra isaretle().', bonus: [(r) => ({ text: `★★ ya da daha iyi (${r.score} puan)`, ok: r.stars >= 2 }), (r) => ({ text: `★★★ (${r.score} puan)`, ok: r.stars >= 3 })] },
  aski: { title: 'Drone görevi: askılı yük', diff: 3, brief: '3 m’lik ipin ucunda sallanan paketi **(14, 12)** alanına taşı; paket **yere değdikten sonra** yukBirak() ile ipi çöz, eve dön ve in. Paketi havadan bırakmak, yere sert çarptırmak ve sallanarak uçmak puan kaybettirir.', hint: 'Ani hızlanma yükü sallar (sarkaç periyodu ≈ 3,5 s): hizAyarla(2) ile yavaş uç, hedefe varınca salinim() birkaç derecenin altına inene dek bekle. Sonra 0,25 m’lik adımlarla alçal; yukYerde() 1 olunca biraz bekle ve ipi bırak.', bonus: [(r) => ({ text: `★★ ya da daha iyi (${r.score} puan)`, ok: r.stars >= 2 }), (r) => ({ text: `★★★ (${r.score} puan)`, ok: r.stars >= 3 })] },
  hat: { title: 'Drone görevi: boru hattı denetimi', diff: 3, lesson: 'l21-hat', brief: 'Yerdeki ~58 m’lik kıvrımlı boru hattını **(0, 6)**’daki vanadan başlayıp sonuna dek **aşağı bakan kamerayla** izle, sonra eve dönüp in. Kamera hattı 0,45·h yarıçapta görür: hatGor(), hatta en yakın noktaya vektör hatX()/hatY(), hattın yönü hatYon(), sonu hatSonu(). Hattın **%90’ı** 2 m’den yakından görülmeli; ortalama sapma ne kadar küçükse o kadar puan.', hint: 'Döngüde hedef = konum + KP·(hatX, hatY) + ileri·(cos, sin)(hatYon) olsun ve yonel(hedef, h) + bekle(100) kullan: KP yana sapmayı düzeltir, ileri bakış drone’u hat boyunca taşır. Virajlarda açılıyorsan hızı düşür (hizAyarla(2)).', bonus: [(r) => ({ text: `★★★ (${r.score} puan)`, ok: r.stars >= 3 }), (r) => ({ text: `80 s’den kısa (${sec(r.t)})`, ok: r.t < 80 })] },
  ikmal: { title: 'Drone görevi: rüzgârda hava ikmali', diff: 2, lesson: 'l21-ikmal', brief: 'İlaç kutusunu paraşütle **(0, 30)** hedefine bırak: hedefin 10 m çevresinde **12 m’nin altına inmek yasak**. Paket ~**4 m/s** ile iner ve düşerken rüzgârla sürüklenir. Anemometre: ruzgarX(), ruzgarY() (m/s, rüzgârın estiği yön). Paketi 3 m’den yakına indir ve eve dön.', hint: 'Rüzgârı birkaç saniye ortala. Düşüş süresi t ≈ irtifa() / 4 − 0,3. Bırakma noktası (TX − rüzgârX·t, TY − rüzgârY·t). Orada dur (bekle), yukBirak(), paket insin diye bekle, eveDon().', bonus: [(r) => ({ text: `★★★ (${r.score} puan)`, ok: r.stars >= 3 }), (r) => ({ text: `70 s’den kısa (${sec(r.t)})`, ok: r.t < 70 })] },
  cati: { title: 'Drone görevi: çatı takibi', diff: 3, lesson: 'l21-cati', brief: 'Kuzeye uzanan dört binanın (2, 7, 3, 8 m) üstünden **alçak** uç: Y = 6…38 boyunca altındaki yüzeye (zemin ya da çatı) uzaklığın **1,5–4,5 m** olsun (yolun en az %75’inde), sonra **(0, 44)** pistine in. Alt lidar: mesafe() — altındaki yüzeye uzaklık; ön sensör: onMesafe() — öndeki duvara uzaklık.', hint: 'Altındaki yüzey = irtifa() − mesafe(); hedef yükseklik = yüzey + 3. Önde duvar varsa (onMesafe() < 1,5) ilerleme, tırman; duvarın üstü açılınca o yüksekliğin 3 m üstüne çık. Yükseklik hatası 1 m’den büyükken ilerleme (önce yükseklik).', bonus: [(r) => ({ text: `★★★ (${r.score} puan)`, ok: r.stars >= 3 }), (r) => ({ text: `70 s’den kısa (${sec(r.t)})`, ok: r.t < 70 })] },
  kule: { title: 'Drone görevi: kule denetimi', diff: 3, lesson: 'l21-kule', brief: '**(10, 15)**’teki 20 m’lik iletişim kulesini **dört yandan** (doğu, kuzey, batı, güney) ve **iki yükseklikten** (6 m ve 14 m) fotoğrafla, sonra eve dönüp in. Her fotoğraf kuleye **5–9 m** uzaktan, yanın ortasından (±25°) çekilmeli ve kamera kuleye **dönük** olmalı (±20°). Burnu bir noktaya çevirmek için bak(x, y).', hint: 'İki iç içe döngü: dışta yükseklik, içte a = k·π/2. Nokta: (TX + R·cos a, TY + R·sin a), R ≈ 7. Vardıktan sonra bak(TX, TY), bekle(500), fotografCek(). Sonunda eveDon().', bonus: [(r) => ({ text: `★★★ (${r.score} puan)`, ok: r.stars >= 3 }), (r) => ({ text: `100 s’den kısa (${sec(r.t)})`, ok: r.t < 100 })] },
  yasak: { title: 'Drone görevi: yasak bölgeler', diff: 3, lesson: 'l21-yasak', brief: 'Hastane, trafo merkezi ve okulun üstü **her yükseklikte** uçuşa yasak. Kalkış noktasından **(26, 24)** pistine bölgelere **girmeden** uç ve in. Bölgeleri koddan oku (bolgeSayisi, bolgeX1/Y1/X2/Y2 ya da yasakMi) ve yolu kendin planla; yol ne kadar kısaysa o kadar puan.', hint: 'Haritayı 2 m’lik hücrelere böl; payla genişletilmiş bölgelere düşen hücreleri kapalı say. Başlangıçtan genişlik öncelikli arama (BFS) yap, her hücrenin nereden geldiğini (onceki[]) sakla ve hedeften geri izle. Sonra yoldaki hücreleri “düz görülen en uzak hücreye atla” kuralıyla birkaç ara noktaya indir.', bonus: [(r) => ({ text: `★★ ya da daha iyi (${r.score} puan)`, ok: r.stars >= 2 }), (r) => ({ text: `★★★ (${r.score} puan)`, ok: r.stars >= 3 })] },
  orman: { title: 'Drone görevi: orman geçidi', diff: 3, brief: 'Üç sıra ağacın arasındaki **geçitleri** ön engel sensörüyle (onMesafe) bul ve kuzeydeki açıklığa (0, 32) in. **4,5 m’nin üstüne çıkma** (taçların üstünden uçmak yasak).', hint: 'Burnu kuzeye çevir (don(-90)), 1 m’lik adımlarla ilerle; onMesafe() < 3 ise ileri gitme, sıra boyunca 1,5 m yana kay ve yeniden bak. Kenara gelince arama yönünü çevir.', bonus: [(r) => ({ text: `Puan ≥ 80 (${r.score})`, ok: r.score >= 80 }), (r) => ({ text: `120 s’den kısa (${sec(r.t)})`, ok: r.t < 120 })] },
  ruzgar: { title: 'Drone görevi: rüzgârlı gün', diff: 3, brief: 'Güçlü ve hamleli rüzgârda **20 s** havada kal ve verilen noktalar arasında uç; ortalama sapma puanlanır.', hint: 'Düşük hız (hizAyarla(2)) ve noktalarda kısa bekleme isabeti artırır. Konum tutma rüzgârı düzeltir ama gecikmeyle.', bonus: [(r) => ({ text: `Puan ≥ 65 (${r.score})`, ok: r.score >= 65 }), (r) => ({ text: `80 mAh’ten az pil (${Math.round(r.mah || 0)} mAh)`, ok: (r.mah || 0) < 80 })] },
};
function missionChallenge(id) {
  const M = MISSION_CH[id];
  return {
    id: `c-drone-${id}`,
    title: M.title,
    difficulty: M.diff,
    drone: { tab: 'mission', mission: id },
    brief: `**Drone atölyesi → Görev** sekmesinde **${MISSIONS[id].name}** haritasını seç ve görev kodunu yaz. ${M.brief}`,
    allowed: ['uno'],
    hint: M.hint,
    lesson: M.lesson || 'l21-gorev',
    start: () => droneBench({ sel: { ...DRONE_PRESETS.fs5 } }),
    score(x) {
      const r = flyMission(droneState(x), id);
      return grade([{ text: `Görev başarılı (${r.text})`, ok: !!r.ok, req: true }, ...M.bonus.map((b) => ({ ...b(r), ok: !!r.ok && b(r).ok }))]);
    },
    solution: () => droneBench({ sel: { ...DRONE_PRESETS.fs5 }, codes: { [id]: MISSIONS[id].code } }),
  };
}

// ---------------------------------------------------------------- görevler

export const CHALLENGES = [
  {
    id: 'c-robot-tur',
    title: 'Çizgi izleyen robot: hızlı tur',
    difficulty: 2,
    robot: 'oval',
    brief: 'Robot dünyasındaki **oval pistte** çizgiyi kaybetmeden **bir tur** at. İki TCRT5000 sensörü (pin 2 ve 3) siyah bantta **HIGH** verir. 30 s altı tur 2. yıldızı getirir.',
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'tcrt5000', 'irobstacle'],
    hint: 'Sol sensör siyahı görünce sola dön (sol tekerleği yavaşlat ya da geri çevir), sağ sensör görünce sağa. İkisi de beyazsa düz git. Hızı artırırsan virajda çizgiyi kaçırabilirsin.',
    lesson: 'l12-robot',
    start: () => robotCircuit('line', ROBOT_STUB),
    score(x) {
      const r = robotRun(x, 'oval', 45);
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: `45 s içinde bir tur (tur: ${r.st.laps})`, ok: r.st.laps >= 1, req: true },
        { text: `Tur 30 s'den kısa (${r.st.bestLap != null ? sec(r.st.bestLap) : '—'})`, ok: r.st.bestLap != null && r.st.bestLap < 30 },
        { text: `Çizgiden neredeyse hiç çıkmadı (${sec(r.st.offLine)})`, ok: r.st.laps >= 1 && r.st.offLine < 1 },
      ]);
    },
    solution: () => robotCircuit('line', ROBOT_CODE.line),
  },
  {
    id: 'c-robot-engel',
    title: 'Engel parkurunda çarpmadan dolaş',
    difficulty: 2,
    robot: 'obstacles',
    brief: 'Robot dünyasının **engel parkurunda** 60 s boyunca **hiç çarpmadan** en az **5 m** yol al. Ön HC-SR04: TRIG 11, ECHO 12.',
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'hcsr04'],
    hint: 'pulseIn(ECHO, HIGH) / 58 ≈ cm. 40 cm’den yakında önce biraz geri çekil, sonra dön; ses dalgası dar bir koni olduğu için köşelere yandan sürtünmemek için erken dön.',
    lesson: 'l12-robot',
    start: () => robotCircuit('avoid', ROBOT_STUB),
    score(x) {
      const r = robotRun(x, 'obstacles', 60, false);
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: `Çarpışma yok (çarpışma: ${r.st.collisions})`, ok: r.st.collisions === 0, req: true },
        { text: `En az 5 m yol (${(r.st.distance / 100).toFixed(1).replace('.', ',')} m)`, ok: r.st.distance >= 500, req: true },
        { text: 'En az 10 m yol', ok: r.st.distance >= 1000 },
        { text: 'Hep hareket hâlinde (60 s’de 8 m üstü)', ok: r.st.distance >= 800 },
      ]);
    },
    solution: () => robotCircuit('avoid', ROBOT_CODE.avoid),
  },
  {
    id: 'c-robot-labirent',
    title: 'Labirentten çık',
    difficulty: 3,
    robot: 'maze',
    brief: 'Robot dünyasının **labirentinde** sol alttan başlayıp sağ üstteki **çıkışa** ulaş. Ön HC-SR04 (11/12) ve sağ HC-SR04 (3/4) var.',
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'hcsr04'],
    hint: 'Sağ el kuralı: sağ duvara sabit uzaklıkta (≈20 cm) kal. Sağ açılırsa sağa sap, önün kapanırsa sola dön.',
    lesson: 'l12-robot',
    start: () => robotCircuit('maze', ROBOT_STUB),
    score(x) {
      const r = robotRun(x, 'maze', 60);
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: `60 s içinde çıkışa ulaştı${r.st.goal ? ` (${sec(r.st.goalTime)})` : ''}`, ok: r.st.goal, req: true },
        { text: '30 s’den kısa sürede', ok: r.st.goal && r.st.goalTime < 30 },
        { text: `Hiç çarpmadı (çarpışma: ${r.st.collisions})`, ok: r.st.goal && r.st.collisions === 0 },
      ]);
    },
    solution: () => robotCircuit('maze', ROBOT_CODE.maze),
  },
  {
    id: 'c-led10',
    title: 'LED’den tam 10 mA geçir',
    difficulty: 1,
    brief: '9 V pil ile kırmızı LED’den **10 mA (±%10)** akım geçen bir devre kur. LED yanmasın!',
    allowed: ['battery', 'resistor', 'led', 'switch'],
    hint: 'R = (V − V_f) / I = (9 − 1,9) / 0,010. Araçlar → LED seri direnci hesaplayıcısı yardımcı olur.',
    lesson: 'l3-led',
    start() {
      const { c, add } = lab();
      add('battery', { voltage: 9 }, -6, 0, 1);
      add('led', { color: 'red' }, 4, 0);
      return c;
    },
    score(x) {
      const leds = comps(x, 'led');
      const best = leds.map((l) => I(x, l)).sort((a, b) => Math.abs(a - 0.01) - Math.abs(b - 0.01))[0] ?? 0;
      const rs = comps(x, 'resistor');
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `LED akımı 9–11 mA (şu an ${mA(best)})`, ok: best >= 0.009 && best <= 0.011, req: true },
        { text: 'Hassas: 9,5–10,5 mA', ok: best >= 0.0095 && best <= 0.0105 },
        { text: 'Standart (E12) direnç değeri kullanıldı', ok: rs.length > 0 && rs.every((r) => Math.abs(nearestE(r.props.resistance, E12) - r.props.resistance) < 0.5) },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const b = add('battery', { voltage: 9 }, -6, 0, 1);
      const r = add('resistor', { resistance: 680 }, 0, -3);
      const l = add('led', { color: 'red' }, 4, 0);
      wire(T(b, '+'), T(r, 0));
      wire(T(r, 1), T(l, 'Anot'));
      wire(T(l, 'Katot'), T(b, '−'));
      return c;
    },
  },
  {
    id: 'c-paralel',
    title: 'İki LED, eşit parlaklık',
    difficulty: 1,
    brief: '9 V’tan beslenen **iki LED** paralel kollarda, ikisi de **8–15 mA** arasında ve birbirine yakın (fark < %10) parlaklıkta yansın.',
    allowed: ['battery', 'resistor', 'led', 'switch'],
    hint: 'Her LED’e ayrı direnç koy: ortak direnç kullanırsan LED’lerin küçük farkları akımı eşitsiz böler.',
    lesson: 'l2-paralel',
    start() {
      const { c, add } = lab();
      add('battery', { voltage: 9 }, -8, 0, 1);
      add('led', { color: 'green' }, 4, -3);
      add('led', { color: 'green' }, 4, 3);
      return c;
    },
    score(x) {
      const cur = comps(x, 'led').map((l) => I(x, l)).filter((i) => i > 0.001);
      const two = cur.length >= 2;
      const [a, b] = cur;
      const inRange = two && cur.every((i) => i >= 0.008 && i <= 0.015);
      const bat = comps(x, 'battery')[0];
      const total = Math.abs(rep(x, bat)?.output ?? rep(x, bat)?.I ?? 0);
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `İki LED yanıyor ve 8–15 mA (${cur.map(mA).join(', ') || '—'})`, ok: inRange, req: true },
        { text: 'Parlaklık farkı < %10', ok: two && Math.abs(a - b) / Math.max(a, b) < 0.1, req: true },
        { text: 'Her LED’in kendi direnci var', ok: comps(x, 'resistor').length >= 2 },
        { text: `Toplam akım < 30 mA (${mA(total)})`, ok: two && total < 0.03 },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const b = add('battery', { voltage: 9 }, -8, 0, 1);
      for (const z of [-3, 3]) {
        const r = add('resistor', { resistance: 560 }, -1, z);
        const l = add('led', { color: 'green' }, 4, z);
        wire(T(b, '+'), T(r, 0));
        wire(T(r, 1), T(l, 'Anot'));
        wire(T(l, 'Katot'), T(b, '−'));
      }
      return c;
    },
  },
  {
    id: 'c-3v3',
    title: '5 V’tan 3,3 V elde et',
    difficulty: 2,
    brief: '5 V kaynaktan multimetrenin göstereceği **3,3 V (±0,1 V)** bir çıkış üret. Multimetreyi çıkış ile eksi arasına bağla.',
    allowed: ['dcsupply', 'resistor', 'potentiometer', 'zener', 'ams1117'],
    hint: 'Gerilim bölücü: V_çıkış = 5 · R2 / (R1 + R2). Akımı küçük tutmak için kΩ’lar seç. (AMS1117 regülatör de bir çözüm!)',
    lesson: 'l2-bolucu',
    start() {
      const { c, add } = lab();
      add('dcsupply', { voltage: 5 }, -8, 0, 1);
      add('multimeter', { mode: 'vdc' }, 8, 4);
      return c;
    },
    score(x) {
      const v = meter(x, 'vdc');
      const sup = comps(x, 'dcsupply')[0];
      const total = Math.abs(rep(x, sup)?.output ?? 0);
      return grade([
        allowedCheck(x, this.allowed),
        { text: `Multimetre 3,2–3,4 V gösteriyor (${v == null ? '—' : `${v.toFixed(3)} V`})`, ok: v != null && v >= 3.2 && v <= 3.4, req: true },
        { text: 'Hassas: ±%1 (3,27–3,33 V)', ok: v != null && v >= 3.267 && v <= 3.333 },
        { text: `Az enerji: kaynak akımı < 1 mA (${mA(total)})`, ok: total < 0.001 },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const s = add('dcsupply', { voltage: 5 }, -8, 0, 1);
      const r1 = add('resistor', { resistance: 10000 }, 0, -3, 1);
      const r2 = add('resistor', { resistance: 20000 }, 0, 3, 1);
      const m = add('multimeter', { mode: 'vdc' }, 8, 4);
      wire(T(s, '+'), T(r1, 0));
      wire(T(r1, 1), T(r2, 0));
      wire(T(r2, 1), T(s, '−'));
      wire(T(r2, 0), T(m, 0));
      wire(T(m, 1), T(s, '−'));
      return c;
    },
  },
  {
    id: 'c-zener',
    title: 'Zener ile sabit 5,1 V',
    difficulty: 2,
    brief: '9 V kaynaktan **zener diyot** ve bir dirençle 4,9–5,3 V’luk sabit gerilim elde et; multimetreyle göster.',
    allowed: ['dcsupply', 'battery', 'resistor', 'zener'],
    hint: 'Zener ters bağlanır: katot (+) tarafa. Seri direnç akımı sınırlar: R = (9 − 5,1) / I_z.',
    lesson: 'l3-diyot',
    start() {
      const { c, add } = lab();
      add('dcsupply', { voltage: 9 }, -8, 0, 1);
      add('zener', { vz: 5.1 }, 4, 2, 1);
      add('multimeter', { mode: 'vdc' }, 9, 4);
      return c;
    },
    score(x) {
      const v = meter(x, 'vdc');
      const z = comps(x, 'zener')[0];
      const iz = z ? I(x, z) : 0;
      const rs = comps(x, 'resistor');
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `Çıkış 4,9–5,3 V (${v == null ? '—' : `${v.toFixed(2)} V`})`, ok: v != null && v >= 4.9 && v <= 5.3, req: true },
        { text: `Zener akımı 5–30 mA (${mA(iz)})`, ok: iz >= 0.005 && iz <= 0.03 },
        { text: 'Seri direnç anma gücünün yarısının altında', ok: rs.length > 0 && rs.every((r) => (rep(x, r)?.P ?? 0) < r.props.ratedPower / 2) },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const s = add('dcsupply', { voltage: 9 }, -8, 0, 1);
      const r = add('resistor', { resistance: 220 }, 0, -3);
      const z = add('zener', { vz: 5.1 }, 4, 2, 1);
      const m = add('multimeter', { mode: 'vdc' }, 9, 4);
      wire(T(s, '+'), T(r, 0));
      wire(T(r, 1), T(z, 'Katot'));
      wire(T(z, 'Anot'), T(s, '−'));
      wire(T(z, 'Katot'), T(m, 0));
      wire(T(m, 1), T(s, '−'));
      return c;
    },
  },
  {
    id: 'c-150',
    title: 'Sadece 100 Ω’larla 150 Ω',
    difficulty: 2,
    brief: 'Elinde yalnızca **100 Ω** dirençler var. Seri/paralel bağlayarak kaynağın gördüğü eşdeğer direnci **150 Ω** yap.',
    allowed: ['dcsupply', 'resistor'],
    hint: 'İki 100 Ω paralel = 50 Ω. Buna bir 100 Ω seri eklersen?',
    lesson: 'l2-paralel',
    start() {
      const { c, add } = lab();
      add('dcsupply', { voltage: 3 }, -8, 0, 1);
      return c;
    },
    score(x) {
      const rs = comps(x, 'resistor');
      const sup = comps(x, 'dcsupply')[0];
      const i = Math.abs(rep(x, sup)?.output ?? 0);
      const req = i > 1e-6 ? sup.props.voltage / i : Infinity;
      return grade([
        allowedCheck(x, this.allowed),
        { text: 'Tüm dirençler 100 Ω', ok: rs.length > 0 && rs.every((r) => r.props.resistance === 100), req: true },
        { text: `Eşdeğer direnç 147–153 Ω (${Number.isFinite(req) ? `${req.toFixed(1)} Ω` : 'akım yok'})`, ok: req >= 147 && req <= 153, req: true },
        { text: 'En az parça: 3 direnç', ok: rs.length === 3 },
        { text: 'Kaynak kısa devre değil', ok: i < 0.5 },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const s = add('dcsupply', { voltage: 3 }, -8, 0, 1);
      const r1 = add('resistor', { resistance: 100 }, -2, -4);
      const r2 = add('resistor', { resistance: 100 }, 4, -2, 1);
      const r3 = add('resistor', { resistance: 100 }, 7, -2, 1);
      wire(T(s, '+'), T(r1, 0));
      wire(T(r1, 1), T(r2, 0));
      wire(T(r1, 1), T(r3, 0));
      wire(T(r2, 1), T(s, '−'));
      wire(T(r3, 1), T(s, '−'));
      return c;
    },
  },
  {
    id: 'c-rc2s',
    title: 'RC ile 2 saniyelik zaman sabiti',
    difficulty: 2,
    brief: 'Bir direnç ve bir kondansatörü seri bağlayıp pile bağla; zaman sabiti **τ = R·C ≈ 2 s (±%20)** olsun.',
    allowed: ['battery', 'resistor', 'capacitor', 'electrolytic', 'switch', 'led'],
    hint: 'τ = R · C. Örneğin 100 µF ile R = 2 / 0,0001 = 20 kΩ.',
    lesson: 'l3-kondansator',
    start() {
      const { c, add } = lab();
      add('battery', { voltage: 9 }, -8, 0, 1);
      return c;
    },
    score(x) {
      let best = null;
      for (const r of comps(x, 'resistor'))
        for (const k of [...comps(x, 'capacitor'), ...comps(x, 'electrolytic')])
          for (const tr of [0, 1])
            for (const tk of [0, 1])
              if (sameNet(x, r, tr, k, tk)) {
                const tau = r.props.resistance * k.props.capacitance * 1e-6;
                if (!best || Math.abs(tau - 2) < Math.abs(best - 2)) best = tau;
              }
      const powered = [...comps(x, 'capacitor'), ...comps(x, 'electrolytic')].some((k) => Math.abs(rep(x, k)?.V ?? 0) > 0.05);
      const el = comps(x, 'electrolytic');
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `Seri RC çifti τ = 1,6–2,4 s (${best == null ? '—' : `${best.toFixed(2)} s`})`, ok: best != null && best >= 1.6 && best <= 2.4, req: true },
        { text: 'Kondansatör şarj oluyor (devre kaynağa bağlı)', ok: powered, req: true },
        { text: 'Hassas: ±%5', ok: best != null && best >= 1.9 && best <= 2.1 },
        { text: 'Elektrolitik doğru kutuplu', ok: el.every((k) => (rep(x, k)?.V ?? 0) >= -0.05) },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const b = add('battery', { voltage: 9 }, -8, 0, 1);
      const r = add('resistor', { resistance: 20000 }, 0, -3);
      const k = add('electrolytic', { capacitance: 100 }, 5, 0, 1);
      wire(T(b, '+'), T(r, 0));
      wire(T(r, 1), T(k, '+'));
      wire(T(k, '−'), T(b, '−'));
      return c;
    },
  },
  {
    id: 'c-555',
    title: '555 ile 1 Hz flaşör',
    difficulty: 3,
    brief: 'NE555 kararsız devresiyle LED’i saniyede bir (**1 Hz ±%20**) yakıp söndür.',
    allowed: ['battery', 'dcsupply', 'ne555', 'resistor', 'capacitor', 'electrolytic', 'led'],
    hint: 'f = 1,44 / ((R1 + 2·R2) · C). R1: VCC–DIS, R2: DIS–THR, C: THR–GND; TRIG’i THR’ye, RESET’i VCC’ye bağla. Araçlar → 555 hesaplayıcısı hedef frekans için R2’yi bulur.',
    lesson: 'l4-555',
    start() {
      const { c, add } = lab();
      add('battery', { voltage: 9 }, -10, 0, 1);
      add('ne555', {}, 2, 0);
      return c;
    },
    score(x) {
      const u = comps(x, 'ne555')[0];
      let f = null;
      let duty = null;
      if (u) {
        const { R1, R2, C } = find555(x.sim, u);
        if (R1 && R2 && C) {
          const r1 = R1.props.resistance;
          const r2 = R2.props.resistance;
          f = 1.44 / ((r1 + 2 * r2) * C.props.capacitance * 1e-6);
          duty = (r1 + r2) / (r1 + 2 * r2);
        }
      }
      const out = u ? 2 : 0;
      const ledOk = !!u && comps(x, 'led').some((l) => linked(x, u, out, l, 0));
      // test tezgâhı: 3 saniyede LED kaç kez yanıp söndü?
      let toggles = 0;
      if (f != null && ledOk) {
        const b = bench(x, null, 0.05);
        const led = b.circuit.components.find((k) => k.type === 'led');
        let prev = null;
        for (let k = 0; k < 180; k++) {
          b.sim.advance(1 / 60);
          const on = Math.abs(b.sim.result?.comp.get(led.id)?.I ?? 0) > 0.002;
          if (prev != null && on !== prev) toggles++;
          prev = on;
        }
      }
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `Zamanlama R1/R2/C bulundu, f = 0,8–1,2 Hz (${f == null ? '—' : `${f.toFixed(2)} Hz`})`, ok: f != null && f >= 0.8 && f <= 1.2, req: true },
        { text: 'LED, 555 çıkışına (pin 3) dirençle bağlı', ok: ledOk, req: true },
        { text: `LED gerçekten yanıp sönüyor (3 s’de ${toggles} değişim)`, ok: toggles >= 3, req: true },
        { text: 'Hassas: ±%5', ok: f != null && f >= 0.95 && f <= 1.05 },
        { text: `Doluluk ≈ %50 (R2 ≫ R1) (${duty == null ? '—' : `%${(duty * 100).toFixed(0)}`})`, ok: duty != null && duty < 0.6 },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const b = add('battery', { voltage: 9 }, -10, 0, 1);
      const u = add('ne555', {}, 2, 0);
      const r1 = add('resistor', { resistance: 2200 }, 2, -6);
      const r2 = add('resistor', { resistance: 68000 }, 6, -6);
      const k = add('electrolytic', { capacitance: 10 }, 8, 4, 1);
      const rl = add('resistor', { resistance: 330 }, -2, 6);
      const l = add('led', { color: 'red' }, 3, 7);
      wire(T(b, '+'), T(u, 'VCC'));
      wire(T(b, '+'), T(u, 'RESET'));
      wire(T(b, '−'), T(u, 'GND'));
      wire(T(u, 'VCC'), T(r1, 0));
      wire(T(r1, 1), T(u, 'DIS'));
      wire(T(u, 'DIS'), T(r2, 0));
      wire(T(r2, 1), T(u, 'THR'));
      wire(T(u, 'THR'), T(u, 'TRIG'));
      wire(T(u, 'THR'), T(k, '+'));
      wire(T(k, '−'), T(b, '−'));
      wire(T(u, 'OUT'), T(rl, 0));
      wire(T(rl, 1), T(l, 'Anot'));
      wire(T(l, 'Katot'), T(b, '−'));
      return c;
    },
  },
  {
    id: 'c-ldr',
    title: 'Karanlıkta kendiliğinden yanan lamba',
    difficulty: 3,
    brief: 'Ortam **karanlıkken** LED yansın, **aydınlıkken** sönsün. Program LDR’nin ışığını değiştirerek devreni test eder.',
    allowed: ['battery', 'resistor', 'potentiometer', 'ldr', 'npn', 'led', 'lm358'],
    hint: 'LDR ile bir direnç gerilim bölücü kursun; karanlıkta LDR’nin direnci artar. Bölücünün ortası bir NPN transistörün bazını (1 kΩ üzerinden) sürsün, LED kollektörde olsun.',
    lesson: 'l3-sensor',
    start() {
      const { c, add } = lab();
      add('battery', { voltage: 9 }, -10, 0, 1);
      add('ldr', { lux: 300 }, -3, 4, 1);
      add('led', { color: 'yellow' }, 6, -3);
      return c;
    },
    score(x) {
      const run = (lux) => {
        const b = bench(x, (c) => setAll(c, 'ldr', { lux }), 0.3);
        return comps(b, 'led').map((l) => I(b, l));
      };
      const dark = run(2);
      const bright = run(3000);
      const darkOn = dark.some((i) => i >= 0.003);
      const brightOff = bright.length > 0 && bright.every((i) => i < 0.001);
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `Karanlıkta (2 lüks) LED yanıyor (${dark.map(mA).join(', ') || '—'})`, ok: darkOn, req: true },
        { text: `Aydınlıkta (3000 lüks) LED sönük (${bright.map(mA).join(', ') || '—'})`, ok: brightOff, req: true },
        { text: 'Transistör ya da op-amp ile güçlendirme', ok: comps(x, 'npn').length + comps(x, 'lm358').length > 0 },
        { text: 'Karanlıkta LED akımı ≤ 20 mA', ok: darkOn && dark.every((i) => i <= 0.02) },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const b = add('battery', { voltage: 9 }, -10, 0, 1);
      const rt = add('resistor', { resistance: 10000 }, -3, -4, 1);
      const ldr = add('ldr', { lux: 300 }, -3, 4, 1);
      const rb = add('resistor', { resistance: 1000 }, 1, 0);
      const q = add('npn', {}, 6, 2);
      const rc = add('resistor', { resistance: 470 }, 6, -7);
      const l = add('led', { color: 'yellow' }, 6, -3, 1);
      wire(T(b, '+'), T(rt, 0));
      wire(T(rt, 1), T(ldr, 0));
      wire(T(ldr, 1), T(b, '−'));
      wire(T(rt, 1), T(rb, 0));
      wire(T(rb, 1), T(q, 'B'));
      wire(T(q, 'E'), T(b, '−'));
      wire(T(b, '+'), T(rc, 0));
      wire(T(rc, 1), T(l, 'Anot'));
      wire(T(l, 'Katot'), T(q, 'C'));
      return c;
    },
  },
  {
    id: 'c-motor',
    title: 'Arduino ile 12 V motor sür',
    difficulty: 3,
    brief: 'Arduino’nun **9. pini** HIGH yapıyor. Bu pinle **12 V’luk motoru** çalıştır — ama pinden 20 mA’den fazla çekme! (Kod hazır.)',
    allowed: ['uno', 'dcsupply', 'motor', 'npn', 'nmos', 'tip120', 'resistor', 'diode', 'schottky'],
    hint: 'Pin → 1 kΩ → NPN baz (ya da MOSFET kapısı); motor 12 V ile kollektör arasında; emiter ve 12 V kaynağın eksisi Arduino GND’ye. Motora ters paralel diyot ekle.',
    lesson: 'l4-motor',
    start() {
      const { c, add } = lab();
      add('uno', { code: 'void setup() {\n  pinMode(9, OUTPUT);\n  digitalWrite(9, HIGH);   // motoru çalıştır\n}\n\nvoid loop() {\n}\n' }, -8, 2);
      add('dcsupply', { voltage: 12 }, 10, -6, 1);
      add('motor', {}, 10, 4, 1);
      return c;
    },
    score(x) {
      const m = comps(x, 'motor')[0];
      const im = m ? I(x, m) : 0;
      const u = boards(x)[0];
      const pinI = Math.abs(rep(x, u)?.pins?.get(9)?.i ?? 0);
      const flyback = !!m && [...comps(x, 'diode'), ...comps(x, 'schottky')].some((d) => (sameNet(x, d, 0, m, 0) && sameNet(x, d, 1, m, 1)) || (sameNet(x, d, 0, m, 1) && sameNet(x, d, 1, m, 0)));
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `Motor çalışıyor: akım > 0,3 A (${im.toFixed(2)} A)`, ok: im > 0.3, req: true },
        { text: `Arduino pin akımı < 20 mA (${mA(pinI)})`, ok: pinI < 0.02, req: true },
        { text: 'Motora ters paralel (flyback) diyot', ok: flyback },
        { text: 'Pin akımı < 5 mA (baz/kapı direnci doğru)', ok: pinI < 0.005 },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const u = add('uno', { code: 'void setup() {\n  pinMode(9, OUTPUT);\n  digitalWrite(9, HIGH);\n}\n\nvoid loop() {\n}\n' }, -8, 2);
      const s = add('dcsupply', { voltage: 12 }, 10, -6, 1);
      const m = add('motor', {}, 10, 4, 1);
      const rb = add('resistor', { resistance: 1000 }, 2, 0);
      const q = add('tip120', {}, 6, 2);
      const d = add('diode', { model: '1N4007' }, 14, 4, 1);
      wire(T(u, '9'), T(rb, 0));
      wire(T(rb, 1), T(q, 0));
      wire(T(s, '+'), T(m, 0));
      wire(T(m, 1), T(q, 1));
      wire(T(q, 2), T(s, '−'));
      wire(T(s, '−'), T(u, 'GND'));
      wire(T(d, 'Katot'), T(m, 0));
      wire(T(d, 'Anot'), T(m, 1));
      return c;
    },
  },
  {
    id: 'c-xor',
    title: 'Yalnızca NAND ile XOR',
    difficulty: 3,
    brief: 'Tek bir **74HC00** (4 NAND kapısı) ile XOR yap: A ve B anahtarlarından **yalnızca biri** açıkken LED yansın. Program 4 kombinasyonu da dener.',
    allowed: ['dcsupply', 'switch', 'resistor', 'led', 'hc00'],
    hint: 'N = NAND(A, B); X = NAND(A, N); Y = NAND(B, N); Çıkış = NAND(X, Y). Entegrenin VCC (14) ve GND (7) pinlerini beslemeyi unutma.',
    lesson: 'l6-kapilar',
    start() {
      const { c, add, T, wire, note } = lab();
      const s = add('dcsupply', { voltage: 5 }, -12, 0, 1);
      const sa = add('switch', { closed: false }, -6, -6);
      const sb = add('switch', { closed: false }, -6, 6);
      const ra = add('resistor', { resistance: 10000 }, -2, -3, 1);
      const rb = add('resistor', { resistance: 10000 }, -2, 9, 1);
      const ro = add('resistor', { resistance: 330 }, 12, 2);
      const l = add('led', { color: 'green' }, 16, 4, 1);
      wire(T(s, '+'), T(sa, 0));
      wire(T(s, '+'), T(sb, 0));
      wire(T(sa, 1), T(ra, 0));
      wire(T(ra, 1), T(s, '−'));
      wire(T(sb, 1), T(rb, 0));
      wire(T(rb, 1), T(s, '−'));
      wire(T(ro, 1), T(l, 'Anot'));
      wire(T(l, 'Katot'), T(s, '−'));
      note('A girişi: anahtar A’nın sağ ucu', -6, -10);
      note('B girişi: anahtar B’nin sağ ucu', -6, 12);
      note('Çıkış: direncin sol ucu', 12, -2);
      return c;
    },
    score(x) {
      const chips = comps(x, 'hc00');
      let right = 0;
      const rows = [];
      for (const [a, b] of [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ]) {
        const bb = bench(
          x,
          (c) => {
            const sw = c.components.filter((k) => k.type === 'switch');
            if (sw[0]) sw[0].props.closed = !!a;
            if (sw[1]) sw[1].props.closed = !!b;
          },
          0.2,
        );
        const on = comps(bb, 'led').some((l) => lit(bb, l));
        if (on === (a !== b)) right++;
        rows.push(`${a}${b}→${on ? 1 : 0}`);
      }
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `Doğruluk tablosu XOR (${right}/4 doğru: ${rows.join(' ')})`, ok: right === 4, req: true },
        { text: 'Tek entegre (4 NAND) yetti', ok: chips.length === 1 },
        { text: 'Kapı girişlerinin hiçbiri boşta değil', ok: chips.length > 0 && !chips.some((k) => x.sim.states.get(k.id)?.floatIn) },
      ]);
    },
    solution() {
      const c = this.start();
      const x = { circuit: c };
      const [s, sa, sb] = [c.components.find((k) => k.type === 'dcsupply'), ...c.components.filter((k) => k.type === 'switch')];
      const ro = c.components.find((k) => k.type === 'resistor' && k.props.resistance === 330);
      const u = c.addComponent('hc00', {}, { x: 4, z: 0 });
      const T = (comp, name) => ({ id: comp.id, t: typeof name === 'number' ? name : c.terminalsOf(comp).findIndex((p) => p.name === name) });
      const w = (a, b) => c.addWire(a, b);
      w(T(s, '+'), T(u, 'VCC'));
      w(T(s, '−'), T(u, 'GND'));
      const A = T(sa, 1);
      const B = T(sb, 1);
      w(A, T(u, '1A'));
      w(B, T(u, '1B'));
      w(A, T(u, '2A'));
      w(T(u, '1Y'), T(u, '2B'));
      w(B, T(u, '3A'));
      w(T(u, '1Y'), T(u, '3B'));
      w(T(u, '2Y'), T(u, '4A'));
      w(T(u, '3Y'), T(u, '4B'));
      w(T(u, '4Y'), T(ro, 0));
      void x;
      return c;
    },
  },
  {
    id: 'c-pot',
    title: 'Potla LED parlaklığı (kodla)',
    difficulty: 2,
    brief: 'Devre hazır: pot A0’da, LED 9. pinde. **Kodu sen yaz:** pot kısıkken LED sönük, açıkken parlak olsun. Program potu farklı konumlara çevirip PWM’i ölçer.',
    allowed: ['uno', 'potentiometer', 'resistor', 'led', 'breadboard'],
    hint: '`analogWrite(9, analogRead(A0) / 4);` ya da `map(okuma, 0, 1023, 0, 255)`.',
    lesson: 'l6-pwm',
    start() {
      const { c, add, T, wire } = lab();
      const u = add('uno', { code: '// pot A0, LED 9 (PWM)\nvoid setup() {\n  pinMode(9, OUTPUT);\n}\n\nvoid loop() {\n  // kodunu buraya yaz\n}\n' }, -8, 2);
      const p = add('potentiometer', { position: 50 }, 6, 6);
      const r = add('resistor', { resistance: 220 }, 4, -4);
      const l = add('led', { color: 'blue' }, 9, -4);
      wire(T(p, 0), T(u, 'GND'), 'black');
      wire(T(u, '5V'), T(p, 2), 'red');
      wire(T(p, 1), T(u, 'A0'), 'green');
      wire(T(u, '9'), T(r, 0));
      wire(T(r, 1), T(l, 'Anot'));
      wire(T(l, 'Katot'), T(u, 'GND'), 'black');
      return c;
    },
    score(x) {
      const level = (pos) => {
        const b = bench(x, (c) => setAll(c, 'potentiometer', { position: pos }), 0.5);
        const u = boards(b)[0];
        const ps = b.sim.states.get(u?.id)?.pins?.get(9);
        if (!ps || ps.mode !== 'out') return null;
        return ps.duty != null ? ps.duty : ps.value;
      };
      const lo = level(10);
      const mid = level(50);
      const hi = level(90);
      const err = boards(x).some((u) => x.sim.states.get(u.id)?.error);
      const f = (v) => (v == null ? '—' : `%${Math.round(v * 100)}`);
      return grade([
        { text: 'Program hatasız çalışıyor', ok: !err, req: true },
        { text: `Pot %10’da LED kısık (doluluk ${f(lo)})`, ok: lo != null && lo < 0.3, req: true },
        { text: `Pot %90’da LED parlak (doluluk ${f(hi)})`, ok: hi != null && hi > 0.7, req: true },
        { text: `Ara konumda ara parlaklık (pot %50 → ${f(mid)})`, ok: mid != null && mid > 0.35 && mid < 0.65 },
        { text: 'map() ya da ölçekleme kullanıldı', ok: /map\s*\(|\/\s*4\b/.test(boards(x)[0]?.props.code || '') },
      ]);
    },
    solution() {
      const c = this.start();
      c.components.find((k) => k.type === 'uno').props.code = 'void setup() {\n  pinMode(9, OUTPUT);\n}\n\nvoid loop() {\n  int okuma = analogRead(A0);\n  analogWrite(9, map(okuma, 0, 1023, 0, 255));\n  delay(10);\n}\n';
      return c;
    },
  },
  // ---------------------------------------------------------------- v1.6: güç, sensör ve tasarım görevleri
  {
    id: 'c-buck',
    title: '12 V’tan verimli 5 V',
    difficulty: 2,
    brief: '12 V kaynaktan **20 Ω’luk yükü 5 V (±0,25 V)** ile besle. Kaynaktan çekilen güç, yüke giden gücün en fazla **1,35 katı** olsun (verim ≥ %75).',
    allowed: ['dcsupply', 'lm7805', 'lm2596', 'ams1117', 'resistor', 'zener', 'ammeter', 'multimeter', 'electrolytic', 'capacitor'],
    hint: 'Doğrusal regülatör (7805) 12 → 5 V’ta en fazla %42 verir: fark ısıya gider. Anahtarlamalı düşürücü (LM2596) %85 civarı verir; trimpotunu 5 V’a ayarla.',
    lesson: 'l10-regulator',
    start() {
      const { c, add } = lab();
      add('dcsupply', { voltage: 12 }, -10, 0, 1);
      const r = add('resistor', { resistance: 20, ratedPower: 2 }, 8, 0, 1);
      r.label = 'YUK';
      return c;
    },
    score(x) {
      const load = x.circuit.components.find((k) => k.label === 'YUK') || comps(x, 'resistor')[0];
      const vl = load ? Math.abs(rep(x, load)?.V ?? 0) : 0;
      const pl = (vl * vl) / 20;
      const ps = comps(x, 'dcsupply').reduce((a, s) => a + Math.abs((rep(x, s)?.I ?? 0) * s.props.voltage), 0);
      const eff = ps > 0.01 ? pl / ps : 0;
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `Yük gerilimi 4,75–5,25 V (${vl.toFixed(2)} V)`, ok: vl >= 4.75 && vl <= 5.25, req: true },
        { text: `Verim ≥ %75 (%${(eff * 100).toFixed(0)})`, ok: eff >= 0.75, req: true },
        { text: 'Verim ≥ %80', ok: eff >= 0.8 },
        { text: 'Çıkışa kondansatör eklendi (dalgalanmayı azaltır)', ok: comps(x, 'electrolytic').length + comps(x, 'capacitor').length > 0 },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const s = add('dcsupply', { voltage: 12 }, -10, 0, 1);
      const b = add('lm2596', { vout: 5 }, -2, 0);
      const r = add('resistor', { resistance: 20, ratedPower: 2 }, 8, 0, 1);
      r.label = 'YUK';
      const cap = add('electrolytic', { capacitance: 100e-6, voltage: 25 }, 4, 4, 1);
      wire(T(s, '+'), T(b, 'IN+'));
      wire(T(s, '−'), T(b, 'IN−'));
      wire(T(b, 'OUT+'), T(r, 0));
      wire(T(r, 1), T(b, 'OUT−'));
      wire(T(cap, 0), T(b, 'OUT+'));
      wire(T(cap, 1), T(b, 'OUT−'));
      return c;
    },
  },
  {
    id: 'c-fan',
    title: 'Fanı güvenle sür',
    difficulty: 3,
    brief: 'Arduino **pin 9** yarım saniyede bir HIGH/LOW oluyor. Bu pinle **12 V fanı** aç-kapat: pin HIGH iken fan dönsün (> 80 mA), LOW iken dursun. Pinden 5 mA’den fazla çekme. (Kod hazır.)',
    allowed: ['uno', 'dcsupply', 'fan', 'nmos', 'npn', 'tip120', 'resistor', 'diode', 'schottky'],
    hint: 'Lojik seviyeli MOSFET (IRLZ44N) düşük tarafta: fan + 12 V’a, fan − Drain’e, Source GND’ye. Gate’e 220 Ω seri, gate–GND arası 10 kΩ. Fana ters paralel diyot. GND’leri birleştir.',
    lesson: 'l10-mosfet',
    code: 'void setup() {\n  pinMode(9, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(9, HIGH);\n  delay(500);\n  digitalWrite(9, LOW);\n  delay(500);\n}\n',
    start() {
      const { c, add } = lab();
      add('uno', { code: this.code }, -8, 2);
      add('dcsupply', { voltage: 12 }, 10, -6, 1);
      add('fan', {}, 10, 4, 1);
      return c;
    },
    score(x) {
      const on = bench(x, (c) => (c.components.find((k) => k.type === 'uno').props.code = 'void setup(){ pinMode(9, OUTPUT); digitalWrite(9, HIGH); }\nvoid loop(){}\n'), 0.4);
      const off = bench(x, (c) => (c.components.find((k) => k.type === 'uno').props.code = 'void setup(){ pinMode(9, OUTPUT); digitalWrite(9, LOW); }\nvoid loop(){}\n'), 0.4);
      const fanI = (y) => { const f = comps(y, 'fan')[0]; return f ? I(y, f) : 0; };
      const u = boards(on)[0];
      const pinI = Math.abs(rep(on, u)?.pins?.get(9)?.i ?? 0);
      const f = comps(x, 'fan')[0];
      const flyback = !!f && [...comps(x, 'diode'), ...comps(x, 'schottky')].some((d) => (sameNet(x, d, 0, f, 1) && sameNet(x, d, 1, f, 0)));
      const q = comps(x, 'nmos')[0];
      const pulldown = !!q && comps(x, 'resistor').some((r) => r.props.resistance >= 4700 && ((sameNet(x, r, 0, q, 0) && sameNet(x, r, 1, q, 2)) || (sameNet(x, r, 1, q, 0) && sameNet(x, r, 0, q, 2))));
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `Pin HIGH → fan dönüyor (${mA(fanI(on))})`, ok: fanI(on) > 0.08, req: true },
        { text: `Pin LOW → fan duruyor (${mA(fanI(off))})`, ok: fanI(off) < 0.01, req: true },
        { text: `Pin akımı < 5 mA (${mA(pinI)})`, ok: pinI < 0.005, req: true },
        { text: 'Fana ters paralel (flyback) diyot', ok: flyback },
        { text: 'MOSFET gate’inde pull-down direnci', ok: pulldown },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const u = add('uno', { code: this.code }, -8, 2);
      const s = add('dcsupply', { voltage: 12 }, 10, -6, 1);
      const f = add('fan', {}, 10, 4, 1);
      const q = add('nmos', { model: 'IRLZ44N' }, 6, 6);
      const rg = add('resistor', { resistance: 220 }, 1, 6);
      const rpd = add('resistor', { resistance: 10000 }, 3, 10, 1);
      const d = add('diode', {}, 14, 4, 1);
      wire(T(s, '+'), T(f, '+'));
      wire(T(f, '−'), T(q, 'Drain'));
      wire(T(q, 'Source'), T(s, '−'));
      wire(T(u, '9'), T(rg, 0));
      wire(T(rg, 1), T(q, 'Gate'));
      wire(T(rpd, 0), T(q, 'Gate'));
      wire(T(rpd, 1), T(q, 'Source'));
      wire(T(d, 'Anot'), T(f, '−'));
      wire(T(d, 'Katot'), T(f, '+'));
      wire(T(u, 'GND'), T(s, '−'));
      return c;
    },
  },
  {
    id: 'c-ultra',
    title: 'Çarpışma uyarısı (kod)',
    difficulty: 2,
    brief: 'Devre hazır: HC-SR04 (TRIG 9, ECHO 10), buzzer (8). **Kodu yaz:** engel **20 cm’den yakınsa** buzzer ötsün (`tone`), uzaksa sussun. Program engeli 10 cm ve 50 cm’ye koyup dener.',
    allowed: ['uno', 'hcsr04', 'buzzer', 'resistor', 'led'],
    hint: 'Mesafe = pulseIn(ECHO, HIGH) / 58. `if (cm < 20) tone(8, 2000); else noTone(8);`',
    lesson: 'l8-mesafe',
    code: '// HC-SR04: TRIG 9, ECHO 10. Buzzer 8.\nconst int TRIG = 9, ECHO = 10, BUZ = 8;\n\nvoid setup() {\n  pinMode(TRIG, OUTPUT);\n  pinMode(ECHO, INPUT);\n  pinMode(BUZ, OUTPUT);\n}\n\nvoid loop() {\n  // mesafeyi ölç, 20 cm altında buzzer ötsün\n}\n',
    start() {
      const { c, add, T, wire } = lab();
      const u = add('uno', { code: this.code }, -6, 0);
      const s = add('hcsr04', { distance: 50 }, 6, -6);
      const bz = add('buzzer', {}, 6, 5);
      wire(T(s, 'VCC'), T(u, '5V'), 'red');
      wire(T(s, 'GND'), T(u, 'GND'), 'black');
      wire(T(s, 'TRIG'), T(u, '9'), 'yellow');
      wire(T(s, 'ECHO'), T(u, '10'), 'green');
      wire(T(bz, '+'), T(u, '8'), 'orange');
      wire(T(bz, '−'), T(u, 'GND'), 'black');
      return c;
    },
    score(x) {
      const tones = (y) => { const u = boards(y)[0]; const p = u && y.sim.states.get(u.id)?.pins?.get(8); return !!p && (p.tone > 0 || (comps(y, 'buzzer')[0] && I(y, comps(y, 'buzzer')[0]) > 0.002)); };
      const near = bench(x, (c) => setAll(c, 'hcsr04', { distance: 10 }), 1.2);
      const far = bench(x, (c) => setAll(c, 'hcsr04', { distance: 50 }), 1.2);
      const mid = bench(x, (c) => setAll(c, 'hcsr04', { distance: 25 }), 1.2);
      const err = boards(near)[0] && near.sim.states.get(boards(near)[0].id)?.error;
      return grade([
        allowedCheck(x, this.allowed),
        { text: err ? `Program hatası: ${err.message}` : 'Program hatasız çalışıyor', ok: !err, req: true },
        { text: '10 cm’de buzzer ötüyor', ok: tones(near), req: true },
        { text: '50 cm’de buzzer susuyor', ok: !tones(far), req: true },
        { text: '25 cm’de de susuyor (eşik doğru)', ok: !tones(mid) },
        { text: '`pulseIn` ile ölçüm yapıldı', ok: /pulseIn\s*\(/.test(boards(x)[0]?.props.code || '') },
      ]);
    },
    solution() {
      const c = this.start();
      c.components.find((k) => k.type === 'uno').props.code = this.code.replace('  // mesafeyi ölç, 20 cm altında buzzer ötsün\n', '  digitalWrite(TRIG, LOW);\n  delayMicroseconds(2);\n  digitalWrite(TRIG, HIGH);\n  delayMicroseconds(10);\n  digitalWrite(TRIG, LOW);\n  long cm = pulseIn(ECHO, HIGH) / 58;\n  if (cm > 0 && cm < 20) tone(BUZ, 2000);\n  else noTone(BUZ);\n  delay(60);\n');
      return c;
    },
  },
  {
    id: 'c-servo',
    title: 'Sınırlı servo (kod)',
    difficulty: 2,
    brief: 'Potansiyometre (A0) servoyu (pin 9) çeviriyor ama servo kolu **30° altına ve 150° üstüne** çıkarsa mekanizma kırılıyor. **Kodu düzelt:** pot en solda 30°, en sağda 150°, ortada 90° olsun.',
    allowed: ['uno', 'servo', 'potentiometer'],
    hint: '`int aci = map(analogRead(A0), 0, 1023, 30, 150);` ya da `constrain(aci, 30, 150)`.',
    lesson: 'l8-servo',
    start() {
      const c = preset('Servo + potansiyometre');
      return c;
    },
    score(x) {
      const ang = (pos) => { const y = bench(x, (c) => setAll(c, 'potentiometer', { position: pos }), 1.5); return y.sim.states.get(comps(y, 'servo')[0]?.id)?.angle ?? -1; };
      const a0 = ang(0);
      const a50 = ang(50);
      const a100 = ang(100);
      return grade([
        allowedCheck(x, this.allowed),
        { text: `Pot %0 → 30° (±3) (${a0.toFixed(0)}°)`, ok: Math.abs(a0 - 30) <= 3, req: true },
        { text: `Pot %100 → 150° (±3) (${a100.toFixed(0)}°)`, ok: Math.abs(a100 - 150) <= 3, req: true },
        { text: `Pot %50 → ~90° (${a50.toFixed(0)}°)`, ok: Math.abs(a50 - 90) <= 6 },
        { text: 'map() ile tüm pot aralığı kullanıldı (ölü bölge yok)', ok: /map\s*\([^)]*30\s*,\s*150/.test(boards(x)[0]?.props.code || '') },
      ]);
    },
    solution() {
      const c = this.start();
      const u = c.components.find((k) => k.type === 'uno');
      u.props.code = u.props.code.replace(/map\(deger, 0, 1023, 0, 180\)/, 'map(deger, 0, 1023, 30, 150)');
      return c;
    },
  },
  {
    id: 'c-budget',
    title: 'Pil bütçesi: 3 LED',
    difficulty: 2,
    brief: '**4×AA (6 V)** pille kırmızı, sarı ve yeşil LED’in üçü de **en az 5 mA** ile yansın; ama pilin verdiği **toplam akım 30 mA’i** aşmasın (pil ömrü!).',
    allowed: ['battery', 'resistor', 'led', 'switch'],
    hint: 'Her LED’e ayrı direnç: R = (6 − V_f) / I. 8 mA hedefle: kırmızı ≈ 510 Ω, sarı ≈ 470 Ω, yeşil ≈ 470 Ω. Toplam ≈ 24 mA.',
    lesson: 'l10-pil',
    start() {
      const { c, add } = lab();
      add('battery', { voltage: 6, model: 'custom' }, -8, 0, 1);
      add('led', { color: 'red' }, 4, -5);
      add('led', { color: 'yellow' }, 4, 0);
      add('led', { color: 'green' }, 4, 5);
      return c;
    },
    score(x) {
      const cur = comps(x, 'led').map((l) => I(x, l));
      const total = comps(x, 'battery').reduce((a, b) => a + Math.abs(rep(x, b)?.I ?? 0), 0);
      const all = cur.length >= 3 && cur.every((i) => i >= 0.005);
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `Üç LED de ≥ 5 mA (${cur.map(mA).join(', ')})`, ok: all, req: true },
        { text: `Toplam akım ≤ 30 mA (${mA(total)})`, ok: total <= 0.03 && total > 0, req: true },
        { text: 'Toplam ≤ 25 mA (daha uzun pil ömrü)', ok: all && total <= 0.025 },
        { text: 'Her LED’in kendi direnci var', ok: comps(x, 'resistor').length >= 3 },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const b = add('battery', { voltage: 6, model: 'custom' }, -8, 0, 1);
      [['red', 560, -5], ['yellow', 560, 0], ['green', 560, 5]].forEach(([color, R, z]) => {
        const r = add('resistor', { resistance: R }, -1, z);
        const l = add('led', { color }, 4, z);
        wire(T(b, '+'), T(r, 0));
        wire(T(r, 1), T(l, 'Anot'));
        wire(T(l, 'Katot'), T(b, '−'));
      });
      return c;
    },
  },
  {
    id: 'c-protect',
    title: 'Ters pile dayanıklı devre',
    difficulty: 2,
    brief: 'Devrede **elektrolitik kondansatör** var: pil ters takılırsa patlar! Devreyi öyle koru ki pil **ters** takılınca hiçbir şey zarar görmesin, **doğru** takılınca LED yine yansın. Program pili ters çevirip dener.',
    allowed: ['battery', 'resistor', 'led', 'electrolytic', 'diode', 'schottky', 'fuse', 'pmos', 'switch'],
    hint: 'Pilin + ucu ile devrenin geri kalanı arasına seri bir diyot (anot pile) koy: ters bağlantıda akım geçmez. Kondansatöre paralel 10 kΩ “boşaltma” direnci, diyot kapalıyken kondansatör düğümünü 0 V’ta tutar. (Diğer yol: girişe ters paralel diyot + sigorta.)',
    lesson: 'l10-koruma',
    start() {
      const { c, add, T, wire } = lab();
      const b = add('battery', { voltage: 9 }, -10, 0, 1);
      const cap = add('electrolytic', { capacitance: 100e-6, voltage: 16 }, -2, 4, 1);
      const r = add('resistor', { resistance: 470 }, 3, -4);
      const l = add('led', { color: 'green' }, 8, 0, 1);
      wire(T(b, '+'), T(cap, 0), 'red');
      wire(T(cap, 1), T(b, '−'), 'black');
      wire(T(cap, 0), T(r, 0), 'red');
      wire(T(r, 1), T(l, 'Anot'), 'orange');
      wire(T(l, 'Katot'), T(b, '−'), 'black');
      return c;
    },
    score(x) {
      const fwd = bench(x, null, 0.4);
      const rev = bench(x, (c) => setAll(c, 'battery', { voltage: -Math.abs(c.components.find((k) => k.type === 'battery')?.props.voltage ?? 9) }), 0.6);
      const ledOn = comps(fwd, 'led').some((l) => I(fwd, l) > 0.005);
      // sigortanın atması bir koruma yöntemidir, hasar sayılmaz
      const revDamage = rev.circuit.components.some((c) => c.props.burned || c.props.exploded || (c.props.blown && c.type !== 'fuse'));
      const revI = comps(rev, 'battery').reduce((a, b) => a + Math.abs(rep(rev, b)?.I ?? 0), 0);
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: 'Pil doğru takılıyken LED yanıyor (> 5 mA)', ok: ledOn, req: true },
        { text: 'Pil ters takılınca hiçbir parça zarar görmüyor', ok: !revDamage, req: true },
        { text: `Ters bağlantıda akım < 1 mA (${mA(revI)})`, ok: revI < 0.001 },
        { text: 'Kondansatör hâlâ devrede (filtre görevi)', ok: comps(x, 'electrolytic').length > 0 },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const b = add('battery', { voltage: 9 }, -10, 0, 1);
      const d = add('diode', {}, -6, -4);
      const cap = add('electrolytic', { capacitance: 100e-6, voltage: 16 }, -2, 4, 1);
      const r = add('resistor', { resistance: 470 }, 3, -4);
      const l = add('led', { color: 'green' }, 8, 0, 1);
      const rb = add('resistor', { resistance: 10000 }, 1, 6, 1);
      wire(T(rb, 0), T(cap, 0));
      wire(T(rb, 1), T(cap, 1));
      wire(T(b, '+'), T(d, 'Anot'), 'red');
      wire(T(d, 'Katot'), T(cap, 0), 'red');
      wire(T(cap, 1), T(b, '−'), 'black');
      wire(T(cap, 0), T(r, 0), 'red');
      wire(T(r, 1), T(l, 'Anot'), 'orange');
      wire(T(l, 'Katot'), T(b, '−'), 'black');
      return c;
    },
  },
  // ------------------------------------------------------------ lehim görevleri
  {
    id: 'c-solder5',
    title: 'On kusursuz eklem',
    difficulty: 1,
    brief: 'Pertinakstaki **beş direncin on bacağını** Havya aracıyla lehimle. Hepsi bağlı olmalı; parlak **iyi eklem** oranı ve yanmamış pedler yıldız getirir.',
    allowed: ['resistor'],
    hint: 'Isıt (1–2 sn) → “Tel ver” (≈1 sn; bilgisayarda S) → önce teli, sonra havyayı çek. İstasyon kartındaki Lehim çubuğu iki işaretin arasında kalsın.',
    lesson: 'l13-eklem',
    start: () => perfResistors(5).c,
    score(x) {
      const s = solderSummary(x);
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `On bacak da pedine bağlı (lehimsiz / soğuk / kalkmış yok: ${s.none + s.cold + s.burnt})`, ok: s.total >= 10 && s.none + s.cold + s.burnt === 0, req: true },
        { text: `En az 9 iyi eklem (${s.good})`, ok: s.good >= 9 },
        { text: 'Köprü ya da fazla lehim yok', ok: s.bridge === 0 && s.much === 0 },
      ]);
    },
    solution() {
      const b = perfResistors(5);
      solderPerfect(b.c, b.bb);
      return b.c;
    },
  },
  {
    id: 'c-kit555',
    title: '555 flaşör kitini lehimle',
    difficulty: 2,
    brief: '555 flaşör kitindeki parçalar yerinde, pil kabloları pedlere değiyor. **Tüm eklemleri** lehimle: LED yanıp sönsün; köprü ve soğuk eklem kalmasın.',
    allowed: ['battery', 'ne555', 'resistor', 'electrolytic', 'led'],
    hint: '18 eklem var: entegre bacaklarını çapraz sırayla lehimle (ısı birikmesin). Pil kablolarının + ve − pedlerini de unutma.',
    lesson: 'l13-kit',
    start: () => kitBoard('flasher').c,
    score(x) {
      const c = Circuit.fromJSON(x.circuit.toJSON());
      const sim = new Simulation(c);
      const led = c.components.find((k) => k.type === 'led');
      let on = 0;
      let off = 0;
      for (let k = 0; k < 150; k++) {
        sim.advance(1 / 60);
        if (k % 3) continue;
        if ((Math.abs(sim.result?.comp.get(led?.id)?.I ?? 0)) > 0.003) on++;
        else off++;
      }
      const s = solderSummary(x);
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `LED yanıp sönüyor (yanık ${on} / sönük ${off} örnek)`, ok: on >= 3 && off >= 3, req: true },
        { text: 'Zararlı köprü ve soğuk eklem yok', ok: s.cold === 0 && s.bridge - s.harmlessBridge === 0 },
        { text: `Tüm eklemler iyi (${s.good}/${s.total})`, ok: s.total > 0 && s.good === s.total },
      ]);
    },
    solution() {
      const k = kitBoard('flasher');
      solderPerfect(k.c, k.bb);
      return k.c;
    },
  },
  {
    id: 'c-repair',
    title: 'Arızalı kartı onar',
    difficulty: 3,
    brief: 'Bu LED kartında **üç arıza** var: bir soğuk eklem, LED’i kısa devre eden bir lehim köprüsü ve kalkmış bir ped. Kartı onar: LED yansın.',
    allowed: ['battery', 'resistor', 'led', 'junction'],
    hint: 'İstasyon kartındaki özet arızaları sayar. Soğuk eklem: yeniden ısıt. Köprü: Fitil. Kalkmış ped (A3): direncin o bacağından A şeridindeki boş bir deliğe kablo çek ve lehimle.',
    lesson: 'l13-sokme',
    start: () => brokenBoard().c,
    score(x) {
      const led = comps(x, 'led')[0];
      const s = solderSummary(x);
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `LED yanıyor (${mA(I(x, led))})`, ok: lit(x, led), req: true },
        { text: 'Soğuk eklem kalmadı', ok: s.cold === 0 },
        { text: 'Zararlı lehim köprüsü kalmadı', ok: s.bridge - s.harmlessBridge === 0 },
      ]);
    },
    solution() {
      const b = brokenBoard();
      const h = (n) => b.hole(n).ref.t;
      clearJoint(b.bb, h('E10'));
      clearJoint(b.bb, h('G10'));
      solderPerfect(b.c, b.bb, [h('E8')]);
      const r = b.c.components.find((k) => k.type === 'resistor');
      b.wire({ id: r.id, t: 0 }, 'A5', 'blue');
      solderPerfect(b.c, b.bb, [h('A5')]);
      return b.c;
    },
  },
  // ================================================================ v1.20 robot görevleri
  {
    id: 'c-robot-kol',
    title: 'Robot kol: tüm küpleri taşı',
    difficulty: 3,
    robot: 'arm',
    brief: 'Dört servolu robot kolla masadaki **renkli küpleri** kendi renklerindeki kutulara taşı. Servolar: taban **3**, omuz **5**, dirsek **6**, kıskaç **9**. Küplerin ve kutuların konumları sahnede yazar (cm).',
    allowed: ['uno', 'servo', 'battery', 'joystick'],
    hint: 'Ters kinematik: d² = r² + (h − H₀)², cos θ₂ = (d² − L₁² − L₂²)/(2L₁L₂). Her küp için: üstüne git → in → kıskacı kapat → kalk → kutunun üstüne git → bırak. Servoları küçük adımlarla sür.',
    lesson: 'l20-kol',
    start: () => armStub(),
    score(x) {
      const r = robotRun(x, 'arm', 25);
      return grade([
        allowedCheck(x, this.allowed),
        { text: 'Devrede en az 3 servo (kol eklemleri)', ok: r.motors, req: true },
        { text: r.err ? `Program hatasız çalışıyor (hata: ${r.err.message})` : 'Program hatasız çalışıyor', ok: !r.err, req: true },
        { text: `En az bir küp kutusunda (${r.st.placed ?? 0})`, ok: (r.st.placed ?? 0) >= 1, req: true },
        { text: 'Tüm küpler kutularında', ok: !!r.st.goal },
        { text: `15 s içinde bitti (${r.st.goalTime != null ? sec(r.st.goalTime) : '—'})`, ok: r.st.goalTime != null && r.st.goalTime < 15 },
      ]);
    },
    solution: () => robotProject('Robot kol: ters'),
  },
  {
    id: 'c-robot-kule',
    title: 'Robot kol: üç küplük kule',
    difficulty: 3,
    robot: 'armstack',
    brief: 'Masadaki üç küpü **(6, 12)** noktasına **üst üste** koy: altta **kırmızı** (16, 5), ortada **yeşil** (15, −6), üstte **mavi** (11, −13). Küp kenarı **3 cm**: her kat bir öncekinin 3 cm üstüne bırakılmalı. Servolar: taban **3**, omuz **5**, dirsek **6**, kıskaç **9**.',
    allowed: ['uno', 'servo', 'battery'],
    hint: 'Küpü almak için kıskaç ucu y ≈ 2,1 cm’e iner. k. katta (0’dan) bırakma yüksekliği y = 2,1 + 3·k (+0,4 pay). Kuleye giderken bir üst katın üstünden geç (y + 4), yoksa taşıdığın küp kuleye çarpar. Bırakmadan önce yavaş in: kule ortadan kaymasın.',
    lesson: 'l20-kol',
    start: () => robotProject('Robot kol: üç', armStub().components.find((k) => k.type === 'uno').props.code.replace('küpleri kutulara taşı', 'küpleri (6, 12) noktasına üst üste diz')),
    score(x) {
      const r = robotRun(x, 'armstack', 30);
      const st = r.st;
      return grade([
        allowedCheck(x, this.allowed),
        { text: 'Devrede en az 3 servo (kol eklemleri)', ok: r.motors, req: true },
        { text: r.err ? `Program hatasız çalışıyor (hata: ${r.err.message})` : 'Program hatasız çalışıyor', ok: !r.err, req: true },
        { text: `Kule doğru sırayla tamam (${st.placed ?? 0}/3 kat)`, ok: !!st.goal, req: true },
        { text: `Kulede yanlış küp yok (${st.wrong ?? 0})`, ok: !!st.goal && !st.wrong },
        { text: `12 s içinde bitti (${st.goalTime != null ? sec(st.goalTime) : '—'})`, ok: st.goalTime != null && st.goalTime < 12 },
      ]);
    },
    solution: () => robotProject('Robot kol: üç'),
  },
  {
    id: 'c-robot-ayiklama',
    title: 'Robot kol: renk ayıklama bandı',
    difficulty: 3,
    robot: 'armsort',
    brief: 'Besleme noktasına **(17, 0)** sırayla 6 küp gelir (biri alınınca 1 s sonra sıradaki). Noktanın altındaki **TCS34725** renk sensörü (SDA → **A4**, SCL → **A5**) küpün rengini okur. Her küpü kendi rengindeki kutuya koy: kırmızı **(3, 16)**, yeşil **(3, −16)**, mavi **(13, −12)**. Servolar: taban **3**, omuz **5**, dirsek **6**, kıskaç **9**.',
    allowed: ['uno', 'servo', 'battery', 'tcs34725'],
    hint: 'readRed/readGreen/readBlue ham değerlerinin en büyüğü rengi söyler; kanallar birbirine yakınsa (en büyük < 1,5 × en küçük) noktada küp yok demektir. loop() içinde: renk yoksa bekle; varsa al → kutunun üstüne git → bırak → bekleme konumuna dön.',
    lesson: 'l20-kol',
    start: () => robotProject('Robot kol: renk', ARM_SORT_STUB),
    score(x) {
      const r = robotRun(x, 'armsort', 60);
      const st = r.st;
      return grade([
        allowedCheck(x, this.allowed),
        { text: 'Devrede en az 3 servo (kol eklemleri)', ok: r.motors, req: true },
        { text: r.err ? `Program hatasız çalışıyor (hata: ${r.err.message})` : 'Program hatasız çalışıyor', ok: !r.err, req: true },
        { text: `6 küp de doğru kutuda (${st.placed ?? 0}/6)`, ok: !!st.goal, req: true },
        { text: `Yanlış kutuya küp yok (${st.wrong ?? 0})`, ok: !!st.goal && !st.wrong },
        { text: `30 s içinde bitti (${st.goalTime != null ? sec(st.goalTime) : '—'})`, ok: st.goalTime != null && st.goalTime < 30 },
      ]);
    },
    solution: () => robotProject('Robot kol: renk'),
  },
  {
    id: 'c-robot-sumo',
    title: 'Sumo: maçı kazan',
    difficulty: 3,
    robot: 'sumo',
    brief: 'Sumo ringinde rakip robotu **iki raunt** yen. Kenar sensörleri (TCRT5000) pin **2** ve **3**, rakip sonarı HC-SR04 **TRIG 11 / ECHO 12**. Ringin beyaz kenarına basan robot çıkmış sayılır.',
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'tcrt5000', 'hcsr04', 'sharpir', 'irobstacle'],
    hint: 'Durum makinesi: ARA (yerinde dön) → rakip < 40 cm → SALDIR (tam gaz). Her döngüde önce kenar sensörlerine bak: beyaz görürsen geri çekil ve dön.',
    lesson: 'l20-sumo',
    start: () => robotProject('Mini sumo', IDLE_STUB),
    score(x) {
      const r = robotRun(x, 'sumo', 40);
      const s = r.st.sumo || { wins: 0, losses: 0 };
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: `En az bir raunt kazandı (${s.wins})`, ok: s.wins >= 1, req: true },
        { text: 'Maçı kazandı (2 raunt)', ok: s.wins >= 2 },
        { text: `Hiç raunt kaybetmedi (${s.losses})`, ok: s.wins >= 1 && s.losses === 0 },
      ]);
    },
    solution: () => robotProject('Mini sumo'),
  },
  {
    id: 'c-robot-denge',
    title: 'Denge robotu: 30 saniye ayakta',
    difficulty: 3,
    robot: 'balance',
    brief: 'İki tekerlekli **denge robotunu** devrilmeden ayakta tut. MPU6050 eğim açısını ve açısal hızı verir; motorlar L298N’de. 30 s ayakta kalmak ve yerinden çok kaymamak yıldız getirir.',
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'mpu6050'],
    hint: 'u = Kp·açı + Kd·açısal_hız. Önce Kd = 0 ile Kp’yi robot devrilmeye direnip salınana kadar artır, sonra Kd ile salınımı söndür. Döngüde delay kullanma.',
    lesson: 'l20-denge',
    start: () => robotProject('Denge robotu', ROBOT_CODE.balance.replace(/float Kp = [^;]+;/, 'float Kp = 0;').replace(/float Kd = [^;]+;/, 'float Kd = 0;')),
    score(x) {
      const r = robotRun(x, 'balance', 31);
      const up = r.st.upright ?? 0;
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: `En az 15 s ayakta (${sec(up)})`, ok: up >= 15, req: true },
        { text: '30 s devrilmedi', ok: up >= 30 && !r.st.fallen },
        { text: `Yerinden 20 cm’den az kaydı (${Math.abs(r.w.robot?.x ?? 0).toFixed(0)} cm)`, ok: up >= 15 && Math.abs(r.w.robot?.x ?? 99) < 20 },
      ]);
    },
    solution: () => robotProject('Denge robotu'),
  },
  {
    id: 'c-robot-enkoder',
    title: 'Enkoder: tam 1 metre + 90°',
    difficulty: 2,
    robot: 'free',
    brief: 'Tekerlek enkoderlerini (sol D0 → **2**, sağ D0 → **3**, 20 delik, Ø6,6 cm) kesmeyle say. Robot **tam 1 m** düz gitsin, sonra yerinde **90° sağa** dönsün ve dursun.',
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'wheelenc'],
    hint: '1 m ≈ 96,5 darbe. Yerinde 90° için her tekerlek π·13/4 ≈ 10,2 cm ≈ 9,9 darbe. Sol − sağ darbe farkını PWM’e ekleyerek düz git; hedefe yaklaşınca yavaşla.',
    lesson: 'l20-enkoder',
    start: () => robotProject('Enkoderle', IDLE_STUB),
    score(x) {
      const r = robotRun(x, 'free', 10, false);
      const R = r.w.robot || { x: 0, z: 0, th: 0 };
      const d = Math.hypot(R.x, R.z);
      const deg = (((R.th * 180) / Math.PI) % 360 + 360) % 360;
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: `Başlangıçtan 1 m ± 8 cm uzakta (${d.toFixed(0)} cm)`, ok: Math.abs(d - 100) < 8, req: true },
        { text: `90° ± 12° döndü (${deg.toFixed(0)}°)`, ok: Math.abs(d - 100) < 8 && Math.abs(deg - 90) < 12 },
        { text: '1 m ± 3 cm (hassas)', ok: Math.abs(d - 100) < 3 },
      ]);
    },
    solution: () => robotProject('Enkoderle'),
  },
  {
    id: 'c-robot-pid',
    title: 'PID çizgi: S-viraj',
    difficulty: 3,
    robot: 'scurve',
    brief: "5'li analog çizgi sensörü (A0–A4) ile **S-viraj** pistini sonuna kadar izle. Hedefe 9 s’den kısa sürede ve çizgiden neredeyse hiç çıkmadan varmak yıldız getirir.",
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'linearray5'],
    hint: 'Konum = Σ vᵢ·(i−2)·1000 / Σ vᵢ. Sol = taban + u, sağ = taban − u, u = Kp·e + Kd·Δe. Kp ≈ 0,07, Kd ≈ 0,9 iyi bir başlangıçtır.',
    lesson: 'l20-pid',
    start: () => robotProject('PID çizgi', ROBOT_CODE.pidLine.replace('float Kp = 0.07, Ki = 0.0, Kd = 0.9;', 'float Kp = 0.0, Ki = 0.0, Kd = 0.0;')),
    score(x) {
      const r = robotRun(x, 'scurve', 30);
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: 'S-virajın sonuna vardı', ok: !!r.st.goal, req: true },
        { text: `9 s’den kısa (${r.st.goalTime != null ? sec(r.st.goalTime) : '—'})`, ok: r.st.goalTime != null && r.st.goalTime < 9 },
        { text: `Çizgiden neredeyse hiç çıkmadı (${sec(r.st.offLine)})`, ok: !!r.st.goal && r.st.offLine < 0.5 },
      ]);
    },
    solution: () => robotProject('PID çizgi'),
  },
  {
    id: 'c-robot-cizgilabirent',
    title: 'Çizgi labirenti: sol el kuralı',
    difficulty: 3,
    robot: 'linemaze',
    brief: "5'li çizgi dizisiyle (A0–A4) **çizgi labirentinin** bitişine (sağ alttaki daire) ulaş. Labirentte T ve + kavşaklar, köşeler ve **çıkmaz yollar** var; başlangıç kodu yalnızca çizgiyi izliyor. 60 s’den kısa sürmek yıldız getirir.",
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'linearray5'],
    hint: "Kenar sensörü (S1 ya da S5) ortadakiyle birlikte siyahsa kavşaktasın: tekerlekler kavşağa gelene dek ~0,25 s ilerle, yolları not et. Öncelik **sol > düz > sağ**; hiçbir sensör siyah değilse çıkmazdasın, yerinde dön. Dönüşü ortadaki sensör çizgiyi yeniden bulunca bitir.",
    lesson: 'l20-pid',
    start: () => robotCircuit('lineMaze', ROBOT_CODE.pidLine),
    score(x) {
      const r = robotRun(x, 'linemaze', 120);
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: 'Labirentin bitişine vardı', ok: !!r.st.goal, req: true },
        { text: `60 s’den kısa (${r.st.goalTime != null ? sec(r.st.goalTime) : '—'})`, ok: r.st.goalTime != null && r.st.goalTime < 60 },
        { text: `40 s’den kısa (${r.st.goalTime != null ? sec(r.st.goalTime) : '—'})`, ok: r.st.goalTime != null && r.st.goalTime < 40 },
      ]);
    },
    solution: () => robotProject('Çizgi labirenti'),
  },
  {
    id: 'c-robot-cizgiengel',
    title: 'Çizgide engel: dolaş ve geri dön',
    difficulty: 3,
    robot: 'lineblock',
    brief: 'Oval çizgi pistinin karşı düzlüğünde **çizginin tam üstünde 14 × 14 cm’lik bir kutu** var. Çizgiyi izle; önündeki HC-SR04 (TRIG **11**, ECHO **12**) kutuyu görünce **çarpmadan etrafından dolaş**, çizgiye geri dön ve turu tamamla. Başlangıç kodu yalnızca çizgiyi izliyor: kutuya çarpar.',
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'tcrt5000', 'hcsr04'],
    hint: 'Sonarı her döngüde değil ~40 ms’de bir ölç (pulseIn zaman alır). 18 cm’den yakında: dur, yerinde sağa 90°, ~30 cm ilerle, sola 90°, kutuyu geçecek kadar ilerle, sola 90°, sensör çizgiyi görene dek ilerle. Çizgiyi bulunca biraz ilerleyip sensör çizgiyi yeniden görene dek sağa dön: çizgi izleme kaldığı yerden devam eder.',
    lesson: 'l20-engel',
    start: () => robotProject('Çizgide engel', ROBOT_CODE.line),
    score(x) {
      const r = robotRun(x, 'lineblock', 60);
      const st = r.st;
      const t = st.lapTimes?.[0];
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: `Kutuya çarpmadı (${st.collisions} çarpma)`, ok: st.laps >= 1 && st.collisions === 0, req: true },
        { text: `Bir tur tamamlandı (${st.laps})`, ok: st.laps >= 1, req: true },
        { text: `Tur 30 s’den kısa (${t != null ? sec(t) : '—'})`, ok: t != null && t < 30 },
        { text: `Çizgi dışında 6 s’den az (${sec(st.offLine)})`, ok: st.laps >= 1 && st.offLine < 6 },
      ]);
    },
    solution: () => robotProject('Çizgide engel'),
  },
  {
    id: 'c-robot-koridor',
    title: 'Koridor ortası: PD ayarı',
    difficulty: 3,
    robot: 'corridor',
    brief: '50 cm genişliğinde, sağa ve sola kıvrılan bir koridor. Robotta üç HC-SR04 var: ön (TRIG **11**, ECHO **12**), sağ (**3**, **4**) ve sol (**2**, **13**). Başlangıç kodu PD denetimini kuruyor ama kazançlar kötü: **KP = 5, KD = 0** ile robot salınır ve ilk virajda duvara çarpar. Kazançları (ve gerekirse hızı) ayarla: koridorun sonuna **çarpmadan**, ortadan az saparak ulaş.',
    lesson: 'l20-koridor',
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'hcsr04'],
    hint: 'Önce KD = 0 bırakıp KP’yi düşür (ör. 1,5–2,5): salınım küçülür. Sonra KD ekle: türev ms başına hata olduğu için KD 100–200 gibi büyük sayılar gerekir. Düzeltmeyi ±80 ile sınırla; önde duvar yakınsa yavaşla.',
    start: () => robotProject('Koridor ortası', ROBOT_CODE.corridor.replace('KP = 2.5, KD = 150.0', 'KP = 5.0, KD = 0.0')),
    score(x) {
      const r = robotRun(x, 'corridor', 40);
      const st = r.st;
      const e = st.centerErr;
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: `Koridorun sonuna ulaştı (${st.goal ? sec(st.goalTime) : '—'})`, ok: st.goal, req: true },
        { text: `Duvara çarpmadı (${st.collisions} çarpma)`, ok: st.goal && st.collisions === 0, req: true },
        { text: `Ortadan ortalama sapma 7 cm’den az (${e != null ? e.toFixed(1).replace('.', ',') : '—'} cm)`, ok: st.goal && e != null && e < 7 },
        { text: `Süre 14 s’den kısa (${st.goal ? sec(st.goalTime) : '—'})`, ok: st.goal && st.goalTime < 14 },
      ]);
    },
    solution: () => robotProject('Koridor ortası'),
  },
  {
    id: 'c-robot-park',
    title: 'Paralel park',
    difficulty: 3,
    robot: 'parking',
    brief: 'Kaldırım boyunca üç araç park etmiş; aralarında **30 cm** (dar) ve **50 cm** (uygun) iki boşluk var. Robotun sağ yanında bir HC-SR04 (TRIG **4**, ECHO **13**), önünde bir HC-SR04 (**11/12**) ve iki tekerlek enkoderi (**2**, **3**) var. Kod boşlukları ölçüp **38 cm**’den uzun olanı arıyor ama hiçbirini bulamıyor. Düzelt: robot dar boşluğu geçsin, uygun boşluğa **çarpmadan** girsin ve kaldırıma **paralel** dursun.',
    lesson: 'l20-park',
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'hcsr04', 'wheelenc'],
    hint: 'Seri monitöre bak: ölçülen boşluklar 14,5 ve 33,7 cm. Sonarın ±15° konisi köşeleri erken görür ve boşluğu ~16 cm kısa ölçer. GEREKEN’i iki ölçümün arasına (ör. 25) koy.',
    start: () => robotProject('Paralel park', ROBOT_CODE.parking.replace('const float GEREKEN = 25;', 'const float GEREKEN = 38;')),
    score(x) {
      const r = robotRun(x, 'parking', 20);
      const st = r.st;
      const ang = st.parkIn ? `${st.parkAng.toFixed(1).replace('.', ',')}°` : '—';
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: 'Uygun boşluğa girdi ve durdu', ok: !!st.parkIn && st.parkStill > 0.5, req: true },
        { text: `Hiçbir araca ya da kaldırıma çarpmadı (${st.collisions})`, ok: st.collisions === 0, req: true },
        { text: `Kaldırıma paralel: 6°’den az (${ang})`, ok: !!st.parkIn && st.parkAng < 6 },
        { text: `Boşluğun ortasına 8 cm’den yakın (${st.parkIn ? st.parkErr.toFixed(1).replace('.', ',') : '—'} cm)`, ok: !!st.parkIn && st.parkErr < 8 },
      ]);
    },
    solution: () => robotProject('Paralel park'),
  },
  {
    id: 'c-robot-hiz',
    title: 'Tepede sabit hız: PI hız denetimi',
    difficulty: 3,
    robot: 'hillspeed',
    brief: 'Düz bir şeritte ~9,5°’lik bir rampa var: 60 cm çıkış, 60 cm düz tepe, 60 cm iniş. Robot şerit boyunca **30 cm/s** gitmeli: hızın hedeften sapmasının karekök ortalaması (RMS) **6,5 cm/s’ten küçük** olsun ve sondaki hedefe varsın. İki tekerlek enkoderi var (**2**, **3**, CHANGE: turda 40 kenar); ama kod sabit PWM veriyor ve robot yokuşta duruyor.',
    lesson: 'l20-hiz',
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'wheelenc'],
    hint: 'Her 100 ms’de kenar sayısından hız: v = kenar × (20,73/40) / 0,1. Ölçümü eskisiyle harmanla. PWM = 95 + KP·hata + KI·∫hata (integrali sınırla); her teker için ayrı.',
    start: () => robotProject('Tepede sabit hız', ROBOT_CODE.hillspeed.replace('const float KP = 6.0, KI = 15.0;', 'const float KP = 0, KI = 0;')),
    score(x) {
      const r = robotRun(x, 'hillspeed', 20);
      const st = r.st;
      const f = (v) => (v != null && Number.isFinite(v) ? v.toFixed(1).replace('.', ',') : '—');
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: 'Rampayı aşıp hedefe vardı', ok: !!st.goal && st.collisions === 0, req: true },
        { text: `Hız sapması (RMS) 6,5 cm/s’ten küçük (${f(st.speedRms)} cm/s)`, ok: (st.speedRms ?? 99) < 6.5, req: true },
        { text: `RMS 5,5 cm/s’ten küçük (${f(st.speedRms)} cm/s)`, ok: (st.speedRms ?? 99) < 5.5 },
        { text: `Yokuşta hiç 12 cm/s’in altına düşmedi (en düşük ${f(st.speedLog?.min)} cm/s)`, ok: (st.speedLog?.min ?? 0) >= 12 },
      ]);
    },
    solution: () => robotProject('Tepede sabit hız'),
  },
  {
    id: 'c-robot-supurge',
    title: 'Robot süpürge: odayı süpür',
    difficulty: 2,
    robot: 'vacuum',
    brief: 'Mobilyalı bir odada (kanepe, dolap, saksı, bacaklı masa) robot süpürge **90 saniyede** zeminin en az **%55’ini** süpürmeli. Önde iki tampon anahtarı var (**2** sol, **3** sağ; INPUT_PULLUP, basılıyken LOW). Şimdiki kod her çarpmada ~180° dönüyor ve aynı şeritte gidip geliyor.',
    lesson: 'l20-supurge',
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'microswitch', 'hcsr04'],
    hint: '180°’den farklı bir dönüş açısı (ör. 250 ms + rastgele 0–150 ms) robotu odaya dağıtır. Başta ve arada spiral at (iç teker zamanla hızlansın); art arda iki çarpmada daha uzun dön.',
    start: () => robotProject('Robot süpürge', ROBOT_CODE.vacuum.replace('const int DONUS = 250;', 'const int DONUS = 700;').replace('const int RASTGELE = 150;', 'const int RASTGELE = 0;')),
    score(x) {
      const r = robotRun(x, 'vacuum', 90, false);
      const st = r.st;
      const pc = (v) => `%${((v || 0) * 100).toFixed(1).replace('.', ',')}`;
      const under = r.w.cleanedIn(r.w.track.table);
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: `90 s’de odanın en az %55’i süpürüldü (${pc(st.cleaned)})`, ok: (st.cleaned || 0) >= 0.55, req: true },
        { text: `%62’den fazlası süpürüldü (${pc(st.cleaned)})`, ok: (st.cleaned || 0) >= 0.62 },
        { text: `Masanın altının yarısından fazlası süpürüldü (${pc(under)})`, ok: under >= 0.5 },
      ]);
    },
    solution: () => robotProject('Robot süpürge'),
  },
  {
    id: 'c-robot-isik',
    title: 'Işığa git: Braitenberg aracı',
    difficulty: 2,
    robot: 'light',
    brief: 'Arenada sırayla yanan üç lamba var: robot yanan lambaya varınca o söner, sıradakini yakarsın. Robotun önünde iki **LDR** gözü (A0 sol, A1 sağ; 1 kΩ bölücü) var ama kod düz bağlı ve robot ışıktan kaçıyor. **A, B, C** lambalarına ortadaki kutuya çarpmadan ulaş.',
    lesson: 'l20-isik',
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'ldr', 'resistor'],
    hint: 'Çapraz bağla: sağ göz parlaksa SOL tekeri hızlandır (motorlar(BAZ + d, BAZ − d), d = K·(sağ − sol)). İki göz de karanlıksa lamba arkadadır: yerinde dönüp ara.',
    start: () => robotProject('Işığa giden robot', ROBOT_CODE.light.replace('motorlar(BAZ + d, BAZ - d);                // çapraz: sağ parlak → sol hızlı → sağa dön', 'motorlar(BAZ - d, BAZ + d);                // düz: sağ parlak → sağ hızlı → sola dön')),
    score(x) {
      const r = robotRun(x, 'light', 30);
      const st = r.st;
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: `A, B, C lambalarına ulaştı (${st.checkpoints}/3)`, ok: st.checkpoints >= 3, req: true },
        { text: 'Kutuya ya da duvara çarpmadı', ok: st.collisions === 0, req: true },
        { text: `15 s’den kısa (${st.checkpoints >= 3 ? sec(st.time) : '—'})`, ok: st.checkpoints >= 3 && st.time < 15 },
        { text: `Yol 650 cm’den kısa: lambalara dolanmadan gitti (${Math.round(st.distance)} cm)`, ok: st.checkpoints >= 3 && st.distance < 650 },
      ]);
    },
    solution: () => robotProject('Işığa giden robot'),
  },
  {
    id: 'c-robot-jiro',
    title: 'Kaygan zeminde kare: jiroskop',
    difficulty: 3,
    robot: 'gyrosquare',
    brief: 'Zemin kaygan (μ 0,3). Robot kenarı **100 cm** olan kareyi çizip başlangıca dönmeli: **A, B, C** köşelerinden geç, başlangıçta dur. İki tekerlek enkoderi (**2**, **3**) ve bir **MPU6050** (A4/A5) var; ama kod yönü yalnız enkoderle ölçüyor ve her yerinde dönüşte tekerlekler kayıyor. Yönü gövdeden ölç.',
    lesson: 'l20-jiro',
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'wheelenc', 'mpu6050'],
    hint: 'mpu.update() her döngüde; mpu.getAngleZ() sola dönüşte artar (°). Dönüşü hedef açıya göre bitir (yaklaşınca yavaşla, durunca kalan hatayı düzelt), düz giderken (hedef − açı) ile küçük bir P düzeltmesi yap.',
    start: () => robotProject('Jiroskopla kare', ROBOT_CODE.gyro.replace('const bool JIRO = true;', 'const bool JIRO = false;')),
    score(x) {
      const r = robotRun(x, 'gyrosquare', 25);
      const st = r.st;
      const e = st.homeErr;
      const fmt = (v) => (v != null ? v.toFixed(1).replace('.', ',') : '—');
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: `A, B, C köşelerinden sırayla geçti (${st.checkpoints}/3)`, ok: st.checkpoints >= 3, req: true },
        { text: `Başlangıca döndü ve durdu (${fmt(e)} cm)`, ok: st.goal && st.homeStill > 0.5 && st.collisions === 0, req: true },
        { text: `Başlangıca 3 cm’den yakın (${fmt(e)} cm)`, ok: st.goal && e != null && e < 3 },
        { text: `18 s’den kısa (${st.goal ? sec(st.time) : '—'})`, ok: st.goal && st.time < 18 },
      ]);
    },
    solution: () => robotProject('Jiroskopla kare'),
  },
  {
    id: 'c-robot-odometri',
    title: 'Odometri: enkoderle konum hesabı',
    difficulty: 3,
    robot: 'odometry',
    brief: 'Robotun yalnız iki tekerlek enkoderi var (sol D0 → **2**, sağ D0 → **3**; disk 20 delik, tekerlek Ø66 mm): ne çizgi ne sonar. Kod her tekerleğin aldığı yoldan konumunu (x, y, θ) hesaplayıp **A (80, 0) → B (120, 60) → C (40, 90)** noktalarına ve başlangıca gidiyor (x ileri, y sağ, cm). Ama robot noktaları ıskalıyor: enkoder sayımı ile yol hesabı birbirini tutmuyor. Hatayı bul ve düzelt; üç noktadan geçip başlangıca **6 cm’den yakın** dur.',
    lesson: 'l20-odometri',
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'wheelenc'],
    hint: 'Kesmeler RISING ile kuruluysa bir turda 20 darbe sayılır; ADIM = ÇEVRE / 40 ise her darbe yarım delik sayılır ve robot her yolu iki kat gider. Ya ADIM’ı ÇEVRE / 20 yap ya da (daha iyi) CHANGE ile iki kenarı say: çözünürlük iki katına çıkar, açı hatası yarıya iner.',
    start: () => robotProject('Odometri', ROBOT_CODE.odometry.replaceAll('CHANGE', 'RISING')),
    score(x) {
      const r = robotRun(x, 'odometry', 40);
      const st = r.st;
      const e = st.homeErr;
      const fmt = (v) => (v != null ? v.toFixed(1).replace('.', ',') : '—');
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: `A, B, C noktalarından sırayla geçti (${st.checkpoints}/3)`, ok: st.checkpoints >= 3, req: true },
        { text: `Başlangıca döndü ve durdu (${fmt(e)} cm)`, ok: st.goal && st.homeStill > 0.5 && st.collisions === 0, req: true },
        { text: `Başlangıca 6 cm’den yakın (${fmt(e)} cm)`, ok: st.goal && e != null && e < 6 },
        { text: `20 s’den kısa (${st.goal ? sec(st.time) : '—'})`, ok: st.goal && st.time < 20 },
      ]);
    },
    solution: () => robotProject('Odometri'),
  },
  {
    id: 'c-robot-konvoy',
    title: 'Konvoy: adaptif takip mesafesi',
    difficulty: 3,
    robot: 'convoy',
    brief: 'Öndeki mavi lider robot çizgide hızlanıp yavaşlıyor, ara ara duruyor. Robotun önündeki HC-SR04 (TRIG **11**, ECHO **12**) aralığı ölçüyor; çizgi sensörleri **2** ve **3**. Başlangıç kodu yalnız P denetimi kullanıyor (**KI = 0, KD = 0**): lider sabit hızla giderken robot hep geride kalır, frenlerken de liderin arkasına çarpar. I ve D terimlerini ekle: 40 s boyunca **30 cm** arayı koru, **çarpma**.',
    lesson: 'l20-konvoy',
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'hcsr04', 'tcrt5000', 'irobstacle'],
    hint: 'P tek başına kalıcı hata bırakır: lider 30 cm/s giderken PWM’i sıfırdan büyük tutmak için hata sıfır olamaz. I terimi bu PWM’i biriktirir (KI 2–4); sarmayı sınırla. D terimi (KD 1–3) lider frenlerken aralığın hızla kapandığını görür ve erken yavaşlatır.',
    start: () => robotProject('Konvoy', ROBOT_CODE.convoy.replace('KP = 5.0, KI = 3.0, KD = 2.0', 'KP = 5.0, KI = 0.0, KD = 0.0')),
    score(x) {
      const r = robotRun(x, 'convoy', 42);
      const st = r.st;
      const f = st.follow || {};
      const rms = f.rms;
      const fmt = (v) => (v != null ? v.toFixed(1).replace('.', ',') : '—');
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: `40 s takip etti (${sec(st.time)})`, ok: st.time >= 40, req: true },
        { text: `Lidere çarpmadı (${st.collisions} çarpma)`, ok: st.time >= 40 && st.collisions === 0, req: true },
        { text: `Aralık hatası (karesel ort.) 10 cm’den az (${fmt(rms)} cm)`, ok: rms != null && rms < 10, req: true },
        { text: `En yakın aralık 15 cm’den fazla (${fmt(f.min)} cm)`, ok: f.min != null && f.min > 15 },
        { text: `Aralık hatası 8 cm’den az (${fmt(rms)} cm)`, ok: rms != null && rms < 8 },
      ]);
    },
    solution: () => robotProject('Konvoy'),
  },
  {
    id: 'c-robot-labirent2tur',
    title: 'Çizgi labirenti: öğren ve kısa yoldan git',
    difficulty: 3,
    robot: 'linemaze2',
    brief: "**İki turlu çizgi labirenti:** 1. turda labirenti gez ve kararlarını kaydet; bitişteki **siyah diskte** (5 sensör de siyah) dur — robot 1 s sonra başlangıca taşınır. 2. turda kaydettiğin yolu **sadeleştirip** çıkmazlara girmeden bitişe git. 2. tur süresi puanlanır.",
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'linearray5'],
    hint: "Her kavşak kararını bir char dizisine yaz (L, S, R; çıkmazda B). Dizinin sonu ‘x B y’ olduğunda üçünü tek karara indir: açıları topla (L = 270, S = 0, R = 90, B = 180), 360’a göre kalanı yeniden harfe çevir. Bitişte motorları durdur, sensörler diskten çıkana (başa taşınana) dek bekle, sonra kavşaklarda dizideki kararları sırayla uygula.",
    lesson: 'l20-labirent',
    start: () => robotCircuit('lineMaze', ROBOT_CODE.lineMaze),
    score(x) {
      const r = robotRun(x, 'linemaze2', 150);
      const s2 = r.st.run2;
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: `1. turu bitirip bitişte durdu${r.st.run1 != null ? ` (${sec(r.st.run1)})` : ''}`, ok: r.st.run1 != null, req: true },
        { text: '2. turda bitişe vardı', ok: !!r.st.goal && s2 != null, req: true },
        { text: `2. tur, 1. turun %70’inden kısa (${s2 != null ? sec(s2) : '—'})`, ok: s2 != null && s2 < r.st.run1 * 0.7 },
        { text: `2. tur 20 s’den kısa (${s2 != null ? sec(s2) : '—'})`, ok: s2 != null && s2 < 20 },
      ]);
    },
    solution: () => robotProject('Çizgi labirenti: öğren'),
  },
  {
    id: 'c-robot-yaris',
    title: 'Yarış: sekiz pistinde tur',
    difficulty: 2,
    robot: 'eight',
    brief: 'İki TCRT5000 (pin 2 ve 3) ile **sekiz pistinde** bir tur at. Ortadaki **kesişimde** iki sensör birlikte siyah görür: robot kolunu şaşırmamalı. Hızlı tur ve çarpışmasız sürüş yıldız getirir.',
    allowed: ['uno', 'l298n', 'ttmotor', 'motor', 'battery', 'tcrt5000', 'irobstacle'],
    hint: 'İki sensör de siyahsa **düz git**: kesişim böyle geçilir. Robot dünyasının 🏁 yarış modu en iyi turunu hayalet olarak gösterir.',
    lesson: 'l12-robot',
    start: () => robotCircuit('line', ROBOT_STUB),
    score(x) {
      const r = robotRun(x, 'eight', 65);
      return grade([
        allowedCheck(x, this.allowed),
        ...robotBase(r),
        { text: `65 s içinde bir tur (${r.st.laps})`, ok: r.st.laps >= 1, req: true },
        { text: `Tur 62 s’den kısa (${r.st.bestLap != null ? sec(r.st.bestLap) : '—'})`, ok: r.st.bestLap != null && r.st.bestLap < 62 },
        { text: 'Hiç çarpmadı ve çizgiden çıkmadı', ok: r.st.laps >= 1 && r.st.collisions === 0 && r.st.offLine < 1 },
      ]);
    },
    solution: () => robotCircuit('line', ROBOT_CODE.line),
  },

  // ================================================================ v1.20 drone görevleri
  {
    id: 'c-drone-tasarim',
    title: 'Drone: uzun uçuş tasarımı',
    difficulty: 2,
    drone: { tab: 'design' },
    brief: '**Drone atölyesi → Tasarla**’da parçaları seç: **itki/ağırlık ≥ 4** ve **agresif uçuşta ≥ 8 dk** uçan bir drone tasarla. Görev 5" freestyle tasarımıyla başlar (agresif uçuş ~4,5 dk).',
    allowed: ['uno'],
    hint: 'Düşük KV motor + büyük pervane + yüksek enerjili pil (Li-ion) verimi (g/W) yükseltir. Gövde pervaneyi sığdırmalı. Kırmızı uyarı bırakma.',
    lesson: 'l21-tasarim',
    start: () => droneBench({ sel: { ...DRONE_PRESETS.fs5 } }),
    score(x) {
      const d = droneState(x);
      const A = analyzeDrone(d.sel);
      const errs = A.warn.filter((w) => w.level === 'err');
      return grade([
        { text: `İtki/ağırlık ≥ 4 (${A.tw.toFixed(1)})`, ok: A.tw >= 4, req: true },
        { text: `Agresif uçuş ≥ 8 dk (${A.tAgg.toFixed(1)} dk)`, ok: A.tAgg >= 8, req: true },
        { text: errs.length ? `Kırmızı uyarı yok (${errs[0].text})` : 'Kırmızı uyarı yok', ok: !errs.length },
        { text: `Fiyat ≤ 20 000 TL (${Math.round(A.price).toLocaleString('tr-TR')} TL)`, ok: A.price <= 20000 },
      ]);
    },
    solution: () => droneBench({ sel: { ...DRONE_PRESETS.lr7 } }),
  },
  {
    id: 'c-drone-pid',
    title: 'Drone: aşımsız PID',
    difficulty: 3,
    drone: { tab: 'pid' },
    brief: '**Drone atölyesi → PID ayarı**. Görev roll eksenini kötü ayarlanmış (P yüksek, D çok düşük) olarak başlatır: oran darbesinde büyük aşım ve titreşim var. Ayarı düzelt: **aşım < %15**.',
    allowed: ['uno'],
    hint: 'D sönüm ekler, P’yi azaltmak aşımı düşürür; FF çubuk tepkisini hızlandırır. “Dengeli” profil iyi bir referanstır.',
    lesson: 'l21-pid',
    start: () => droneBench({ sel: { ...DRONE_PRESETS.fs5 }, profile: 'dengeli', pid: { roll: { p: 120, i: 80, d: 5, ff: 120 } } }),
    score(x) {
      const d = droneState(x);
      const m = runManeuver(d.sel, 'rate', d.pid || null, { profile: d.profile }).metrics;
      const os = m ? m.overshoot : Infinity;
      return grade([
        { text: m ? 'Manevra çarpmadan tamamlandı' : 'Drone manevrada düştü', ok: !!m, req: true },
        { text: `Oran darbesinde aşım < %15 (%${Number.isFinite(os) ? os.toFixed(0) : '—'})`, ok: os < 15, req: true },
        { text: `Aşım < %11 ve en fazla 1 salınım (${m ? m.osc : '—'})`, ok: !!m && os < 11 && m.osc <= 1 },
        { text: `Oturma süresi < 0,1 s (${m?.settle != null ? `${(m.settle * 1000).toFixed(0)} ms` : '—'})`, ok: m?.settle != null && m.settle < 0.1 },
      ]);
    },
    solution: () => droneBench({ sel: { ...DRONE_PRESETS.fs5 }, profile: 'dengeli', pid: { roll: { p: 45, i: 80, d: 30, ff: 120 } } }),
  },
  ...['halka', 'inis', 'teslimat', 'kesif', 'takip', 'platform', 'arama', 'aski', 'devriye', 'orman', 'yasak', 'hat', 'ruzgar'].map((id) => missionChallenge(id)),
];

/** Her görevin "boş/başlangıç" hâli puan almamalı, çözümü 3 yıldız almalı (testler bunu doğrular). */
export function scoreChallenge(ch, ctx) {
  try {
    return ch.score(ctx);
  } catch (e) {
    return { ok: false, stars: 0, checks: [{ text: `Değerlendirilemedi: ${e.message}`, ok: false, req: true }] };
  }
}
