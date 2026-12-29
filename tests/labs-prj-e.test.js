// Föy partisi prj-e (robotlar ve drone): "Simülasyon" sütunundaki her sayı devrede yeniden ölçülür.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../src/projects.js';
import { ROBOT2_PROJECTS } from '../src/presets-robot2.js';
import { projectBatch } from '../src/labs/index.js';
import { labNumber } from '../src/labs/num.js';
import LABS from '../src/labs/prj-e.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { createWorld } from '../src/robot/world.js';
import { autoMap, worldOpts, applyMotors, advanceWithRobot } from '../src/robot/bind.js';

/** Tezgâh (motorlar sıkışık sayılır) ve başsız pist için küçük ölçüm seti */
function kit(name) {
  const p = PROJECTS.find((q) => q.name === name);
  const c = p.build();
  const board = c.components.find((x) => getPart(x.type).board);
  let sim = null;
  let map = null;
  const pin = (x, n) => (typeof n === 'number' ? n : c.terminalsOf(x).findIndex((t) => t.name === n));
  const k = {
    c,
    world: null,
    get sim() {
      return (sim ??= new Simulation(c));
    },
    find: (type, i = 0) => c.components.filter((x) => x.type === type)[i],
    lab: (label) => c.components.find((x) => x.label === label),
    code(...pairs) {
      for (const [a, b] of pairs) {
        assert.ok(board.props.code.includes(a), `${name}: kodda yok: ${a}`);
        board.props.code = board.props.code.replace(a, b);
      }
      return k;
    },
    set(x, props) {
      Object.assign(x.props, props);
      k.sim.changed();
      return k;
    },
    run(s) {
      for (let i = 0; i < Math.round(s * 60); i++) k.sim.advance(1 / 60);
      return k;
    },
    /** en çok `max` saniye, `ok()` doğru olana dek; sonunda sim zamanı */
    until(ok, max) {
      for (let i = 0; i < max * 60 && !ok(); i++) k.sim.advance(1 / 60);
      assert.ok(ok(), `${name}: ${max} s içinde beklenen olmadı`);
      return k.sim.time;
    },
    drive(s, stop) {
      if (!k.world) {
        map = autoMap(c);
        k.world = createWorld(p.robot.track, worldOpts(map));
        if (!k.world.isArm) applyMotors(k.world, c, map);
      }
      for (let i = 0; i < Math.round(s * 25) && !stop?.(k.world); i++) advanceWithRobot(k.sim, 1 / 25, k.world, c, map, { budgetMs: 1e9 });
      return k;
    },
    volt(a, an, b, bn) {
      const v = c.addComponent('voltmeter', {}, { x: 0, z: 30 });
      c.addWire({ id: v.id, t: 0 }, { id: a.id, t: pin(a, an) });
      c.addWire({ id: v.id, t: 1 }, { id: b.id, t: pin(b, bn) });
      if (sim) sim.changed();
      return () => k.R(v).V;
    },
    R: (x) => k.sim.result.comp.get(x.id),
    st: (x) => k.sim.states.get(x.id),
    out: () => (k.sim.states.get(board.id)?.serial || []).join('\n'),
    nums: (re) => [...k.out().matchAll(re)].map((m) => +m[1]),
    last: (re) => k.nums(re).at(-1),
    V: (i = 0) => k.R(k.find('ttmotor', i)).V, // PWM'in ortalaması
    I: (i = 0) => k.R(k.find('ttmotor', i)).I,
    aci: (i = 0) => k.R(k.find('servo', i)).angle,
    mA: (label) => k.R(k.lab(label)).I * 1000,
    bt: (ch) => k.st(k.find('hc05')).outbox.push(ch),
    /** s saniye boyunca f() değerinin en küçüğü / en büyüğü */
    uc(s, f, en) {
      k.sim.advance(1 / 60);
      let m = f();
      for (let i = 0; i < Math.round(s * 60); i++) {
        k.sim.advance(1 / 60);
        m = en(m, f());
      }
      return m;
    },
  };
  return k;
}
const min = (k, s, f) => k.uc(s, f, Math.min);
const max = (k, s, f) => k.uc(s, f, Math.max);
const siyah = { obstacle: false };
const beyaz = { obstacle: true };

// k: föyün tezgâhtaki tek devresi (satırlar sırayla ölçülür) · y(): yeni devre (pist denemesi ya da değişmiş kod)
const M = {
  'Çizgi izleyen robot': {
    'M1 gerilimi (iki sensör beyazda)': (k) => k.run(0.3).V(),
    'M1 akımı (iki sensör beyazda)': (k) => k.I() * 1000,
    'M1 gerilimi (sol sensör siyahta)': (k) => k.set(k.find('tcrt5000', 0), siyah).run(0.2).V(),
    'M2 gerilimi (sol sensör siyahta)': (k) => k.V(1),
    'Düz yolda hız': (k, y) => y().drive(1.2).world.robot.v,
  },
  'Engelden kaçan robot': {
    'M1 gerilimi (engel 100 cm)': (k) => k.run(0.3).V(),
    'Seri monitördeki mesafe (engel 40 cm)': (k) => k.set(k.find('hcsr04'), { distance: 40 }).run(0.15).last(/Engel: (\d+)/g),
    'M1 gerilimi (geri çekilirken)': (k) => k.V(),
    'Açık alanda hız': (k, y) => y().drive(1).world.robot.v,
  },
  'Labirent çözen robot': {
    'M1 gerilimi (sağ duvar 20 cm)': (k) => k.set(k.find('hcsr04', 1), { distance: 20 }).run(0.4).V(),
    'M1 gerilimi (sağ duvar 25 cm)': (k) => k.set(k.find('hcsr04', 1), { distance: 25 }).run(0.2).V(),
    'M2 gerilimi (sağ duvar 25 cm)': (k) => k.V(1),
    'M2 gerilimi (sağda boşluk)': (k) => k.set(k.find('hcsr04', 1), { distance: 100 }).run(0.2).V(1),
    'M1 gerilimi (ön duvar 15 cm)': (k) => k.set(k.find('hcsr04', 1), { distance: 25 }).set(k.find('hcsr04', 0), { distance: 15 }).run(0.2).V(),
  },
  'Mini sumo robotu': {
    'M1 gerilimi (beyaz kenarda geri)': (k) => k.run(0.65).V(),
    'M1 gerilimi (rakip ararken)': (k) => k.set(k.find('tcrt5000', 0), siyah).set(k.find('tcrt5000', 1), siyah).run(1).V(),
    'M1 gerilimi (rakip 60 cm’de)': (k) => k.set(k.find('hcsr04'), { distance: 60 }).run(0.3).V(),
    'M1 gücü (tam güç, teker sıkışık)': (k) => k.R(k.find('ttmotor')).P,
  },
  'Denge robotu (ters sarkaç)': {
    'M1 gerilimi (yalnız P, 1° eğim)': (k, y) => {
      const q = y().code(['Ki = 40', 'Ki = 0'], ['Kd = 6', 'Kd = 0'], ['Kv = 0.015', 'Kv = 0']);
      return q.set(q.find('mpu6050'), { tiltX: 1 }).run(0.5).V();
    },
    'M1 gerilimi (özgün kod, 2° eğim)': (k) => k.set(k.find('mpu6050'), { tiltX: 2 }).run(1).V(),
    'M1 gerilimi (50° eğim)': (k) => k.set(k.find('mpu6050'), { tiltX: 50 }).run(0.5).V(),
    'Ayakta kalma süresi (Kp, Ki, Kd sıfır)': (k, y) => y().code(['Kp = 150', 'Kp = 0'], ['Ki = 40', 'Ki = 0'], ['Kd = 6', 'Kd = 0']).drive(2, (w) => w.stats.fallen).world.stats.upright,
  },
  'Bluetooth kumandalı araba': {
    'M1 gerilimi (F komutu)': (k) => {
      k.run(0.3).bt('F');
      return k.run(0.2).V();
    },
    'M1 gerilimi (L komutu)': (k) => {
      k.bt('L');
      return k.run(0.2).V();
    },
    'M1 gerilimi (6 ve F komutu)': (k) => {
      k.bt('6');
      k.run(0.1).bt('F');
      return k.run(0.2).V();
    },
    'Düz gidişte hız (hız 180)': (k, y) => {
      const q = y().drive(0.4);
      q.bt('F');
      return q.drive(1.5).world.robot.v;
    },
  },
  'Joystick ile robot kol': {
    'Pil akımı (servolar dururken)': (k) => -k.run(0.5).R(k.find('battery')).I * 1000,
    'Taban açısı (X %75, 0,5 s)': (k) => k.set(k.find('joystick', 0), { x: 75 }).run(0.5).aci(0),
    'VRx gerilimi (X %75)': (k, y) => {
      const q = y();
      const v = q.volt(q.find('joystick', 0), 'VRx', q.find('joystick', 0), 'GND');
      q.set(q.find('joystick', 0), { x: 75 }).run(0.1);
      return v();
    },
    'Taban açısı (X %100, 0,5 s)': (k, y) => {
      const q = y().run(0.5);
      return q.set(q.find('joystick', 0), { x: 100 }).run(0.5).aci(0);
    },
    'Kıskaç açısı (SW bir kez basıldı)': (k) => k.set(k.find('joystick', 1), { pressed: true }).run(0.4).aci(3),
  },
  'Robot kol: ters kinematikle al-bırak': {
    'Taban açısı (kırmızı küpün üstünde)': (k) => k.run(1.35).aci(0),
    'Omuz açısı (küpü tutarken)': (k) => k.run(0.25).aci(1),
    'Dirsek açısı (küpü tutarken)': (k) => k.aci(2),
    'Görev süresi': (k) => k.until(() => /tamam/.test(k.out()), 10),
  },
  'Robot kol: renk sensörüyle ayıklama': {
    'Omuz açısı (besleme noktasında tutarken)': (k) => {
      k.run(0.6).set(k.find('tcs34725'), { color: 'green' }).run(0.3);
      let taban = 180;
      k.omuz = min(k, 3.3, () => {
        taban = Math.min(taban, k.aci(0));
        return k.aci(1);
      });
      k.taban = taban;
      return k.omuz;
    },
    'Taban açısı (yeşil kutunun üstünde)': (k) => k.taban,
    'Bir küpün çevrim süresi': (k, y) => {
      const q = y().run(0.6);
      q.set(q.find('tcs34725'), { color: 'blue' });
      const n = (i) => () => (q.out().match(/kup/g) || []).length >= i;
      const t0 = q.until(n(1), 2);
      return q.until(n(2), 5) - t0;
    },
  },
  'Robot kol: üç küplük kule': {
    'Taban açısı (kule noktasında)': (k) => max(k, 3, () => k.aci(0)),
    'Görev süresi': (k) => k.until(() => /tamam/.test(k.out()), 8),
    'Kule yüksekliği': (k, y) => y().drive(12, (w) => w.stats.goal).world.stats.height,
  },
  "PID çizgi izleyen (5'li dizi)": {
    'S3 gerilimi (siyah üstünde)': (k) => {
      const la = k.find('linearray5');
      const v3 = k.volt(la, 'S3', la, 'GND');
      k.v1 = k.volt(la, 'S1', la, 'GND');
      k.set(la, { s3: 100 }).run(0.3);
      return v3();
    },
    'S1 gerilimi (beyaz üstünde)': (k) => k.v1(),
    'M1 gerilimi (S2 ve S3 siyah)': (k) => k.set(k.find('linearray5'), { s2: 100 }).run(0.3).V(),
    'M1 gerilimi (yalnız S4 siyah)': (k) => k.set(k.find('linearray5'), { s2: 0, s3: 0, s4: 100 }).run(0.3).V(),
    'M2 gerilimi (çizgi sağdan kayboldu)': (k) => k.set(k.find('linearray5'), { s4: 0 }).run(0.3).V(1),
  },
  'Enkoderle 1 m + 90° dönüş': {
    'M1 gerilimi (ilk düz gidiş)': (k) => k.run(0.5).V(),
    'Sol tekerlek darbesi (1 m)': (k, y) => {
      k.pist = y().drive(4);
      return k.pist.last(/Sol: (\d+)/g);
    },
    'Gidilen gerçek yol': (k) => k.pist.world.robot.x - k.pist.world.track.start.x,
    'Gerçek dönüş açısı': (k) => (k.pist.world.robot.th * 180) / Math.PI,
  },
  'Tarayan radarlı engelden kaçan': {
    'M1 gerilimi (önü açık)': (k) => k.run(0.3).V(),
    'Servo açısı (sağa bakarken)': (k) => k.set(k.find('hcsr04'), { distance: 40 }) && min(k, 1, () => k.aci(0)),
    'Servo açısı (sol ölçümde ulaşılan)': (k) => max(k, 1.6, () => k.aci(0)),
    'M1 gerilimi (sağa dönerken)': (k) => max(k, 1, () => k.V()),
    'M1 gerilimi (iki yan da 25 cm)': (k) => k.set(k.find('hcsr04'), { distance: 25 }) && min(k, 1.5, () => k.V()),
  },
  'Çizgi labirenti çözen robot (sol el kuralı)': {
    'M1 gerilimi (yalnız S3 siyah)': (k) => k.set(k.find('linearray5'), { s3: 100 }).run(0.6).V(),
    'M1 gerilimi (S2 ve S3 siyah)': (k) => k.set(k.find('linearray5'), { s2: 100 }).run(0.3).V(),
    'M2 gerilimi (sola dönerken)': (k) => k.set(k.find('linearray5'), { s1: 100, s3: 100 }) && k.run(0.35).V(1),
    'Düz yolda hız': (k, y) => y().drive(1.5).world.robot.v,
  },
  'Çizgi labirenti: öğren ve kısa yoldan git (2 tur)': {
    'M1 gerilimi (düz yolda)': (k) => k.set(k.find('linearray5'), { s3: 100 }).run(0.6).V(),
    'M1 gerilimi (bitiş diskinde)': (k) => k.set(k.find('linearray5'), { s1: 100, s2: 100, s4: 100, s5: 100 }).run(0.5).V(),
    'Düz yolda hız': (k, y) => y().drive(1.5).world.robot.v,
  },
  'Çizgide engel: dolaş ve çizgiye dön': {
    'M1 gerilimi (çizgide düz)': (k) => k.run(0.3).V(),
    'M1 gerilimi (sağa 90° dönerken)': (k) => {
      k.set(k.find('hcsr04'), { distance: 15 });
      const t0 = k.until(() => Math.abs(k.V()) < 0.05, 1);
      k.run(0.25);
      const v = k.V();
      // son ileri sürüş: üçüncü dönüşten sonra M1 yeniden artı
      let eksi = 0;
      let once = false;
      const t1 = k.until(() => {
        const e = k.V() < -1;
        if (once && !e) eksi++;
        once = e;
        return eksi === 2;
      }, 5);
      k.sure = t1 - t0;
      return v;
    },
    'Durmadan çizgi aramaya kadar süre': (k) => k.sure,
    'Düz yolda hız': (k, y) => y().drive(1.2).world.robot.v,
  },
  'Koridor ortası: iki yan sonarla PD': {
    'M1 gerilimi (iki yan 19 cm)': (k) => k.set(k.find('hcsr04', 1), { distance: 19 }).set(k.find('hcsr04', 2), { distance: 19 }).run(0.3).V(),
    'M1 gerilimi (sağ 25, sol 13 cm)': (k) => k.set(k.find('hcsr04', 1), { distance: 25 }).set(k.find('hcsr04', 2), { distance: 13 }).run(0.3).V(),
    'M2 gerilimi (sağ 25, sol 13 cm)': (k) => k.V(1),
    'M2 gerilimi (sağ 60, sol 13 cm)': (k) => k.set(k.find('hcsr04', 1), { distance: 60 }).run(0.3).V(1),
    'Koridorda hız': (k, y) => y().drive(1).world.robot.v,
  },
  'Konvoy: lideri 30 cm arayla takip (PID)': {
    'M1 gerilimi (aralık 40 cm, 1 s sonra)': (k) => k.set(k.find('hcsr04'), { distance: 30 }).run(0.5).set(k.find('hcsr04'), { distance: 40 }).run(1).V(),
    'M1 gerilimi (aralık 40 cm, 2 s sonra)': (k) => k.run(1).V(),
    'M1 gerilimi (aralık 10 cm)': (k) => k.set(k.find('hcsr04'), { distance: 10 }).run(0.2).V(),
  },
  'Odometri: enkoderle üç nokta ve eve dönüş': {
    'M1 gerilimi (düz gidişte)': (k) => k.run(0.8).V(),
    'A noktasında yazılan x': (k, y) => {
      k.pist = y();
      k.pist.drive(4, () => /Tahmin/.test(k.pist.out()));
      return k.pist.last(/x=([-\d.]+)/g);
    },
    'A noktasında sol enkoder kenarı': (k) => k.pist.find('wheelenc', 0).encEdges,
  },
  'Paralel park: yan sonarla boşluk ölçme': {
    'M1 gerilimi (kaldırım boyunca)': (k) => k.run(0.3).V(),
    'Birinci boşluk (gerçekte 30 cm)': (k, y) => {
      const q = y();
      q.drive(9, () => q.nums(/Bosluk: ([\d.]+)/g).length > 1);
      k.bosluk = q.nums(/Bosluk: ([\d.]+)/g);
      return k.bosluk[0];
    },
    'İkinci boşluk (gerçekte 50 cm)': (k) => k.bosluk[1],
  },
  'Jiroskopla kare: kaygan zeminde yön tutma': {
    'M1 gerilimi (kenar boyunca)': (k) => k.run(0.5).V(),
    'Yazılan yön (1. köşe)': (k, y) => {
      k.pist = y();
      k.pist.drive(6, () => /Köşe 1/.test(k.pist.out()));
      return k.pist.last(/yön (-?[\d.]+)/g);
    },
    'Kenar uzunluğu': (k) => k.pist.world.robot.x - k.pist.world.track.start.x,
  },
  'Işığa giden robot: iki LDR ile Braitenberg aracı': {
    'A0 gerilimi (20 lx)': (k) => {
      const v = k.volt(k.find('ldr', 0), 1, k.find('uno'), 'GND');
      k.a0 = v;
      k.run(0.3);
      return v();
    },
    'A0 gerilimi (200 lx)': (k) => k.set(k.find('ldr', 0), { lux: 200 }).set(k.find('ldr', 1), { lux: 200 }).run(0.2).a0(),
    'M1 gerilimi (sol 200, sağ 300 lx)': (k) => k.set(k.find('ldr', 1), { lux: 300 }).run(0.2).V(),
    'M2 gerilimi (sol 200, sağ 300 lx)': (k) => k.V(1),
  },
  'Robot süpürge: tamponla çarp-dön ve spiral': {
    'D2 gerilimi (tampon serbest)': (k) => {
      k.d2 = k.volt(k.find('uno'), '2', k.find('uno'), 'GND');
      k.run(3);
      return k.d2();
    },
    'M2 gerilimi (spiralin ortası, 3 s)': (k) => k.V(1),
    'M1 gerilimi (düz süpürme)': (k) => k.run(3.2).V(),
    'M1 gerilimi (sol tampon basılı)': (k) => k.set(k.find('microswitch', 0), { pressed: true }).run(0.1).V(),
  },
  'Tepede sabit hız: enkoder + PI hız denetimi': {
    'M1 gerilimi (tezgâhta, tekerlek dönmüyor)': (k) => k.run(0.6).V(),
    'Bir delik çevrilince yazılan hız': (k) => {
      const e = k.find('wheelenc', 0);
      getPart('wheelenc').turn(e, k.st(e), 1);
      const n = k.out().length;
      k.run(0.35);
      return Math.max(...[...k.out().slice(n).matchAll(/^([\d.]+),/gm)].map((m) => +m[1]));
    },
    'Düz zeminde ortalama hız (1,2–2,4 s)': (k, y) => {
      const q = y().drive(1.2);
      const x = q.world.robot.x;
      return (q.drive(1.2).world.robot.x - x) / 1.2;
    },
  },
  'Drone motoru itki test standı': {
    'İtki (gaz %50)': (k) => k.run(2.2).set(k.lab('Gaz'), { position: 50 }).run(1).last(/itki_g:(-?\d+)/g),
    'Pil akımı (gaz %50)': (k) => Math.abs(k.R(k.find('lipo4s')).I),
    'Pil gücü (gaz %50)': (k) => Math.abs(k.R(k.find('lipo4s')).I * k.R(k.find('lipo4s')).V),
    'İtki (gaz %30)': (k) => k.set(k.lab('Gaz'), { position: 30 }).run(1.5).last(/itki_g:(-?\d+)/g),
  },
  'ESC kalibrasyonu ve Servo ile gaz': {
    'Darbe genişliği (3 basış, %30)': (k) => {
      k.run(5);
      for (let i = 0; i < 3; i++) k.set(k.find('button'), { pressed: true }).run(0.1).set(k.find('button'), { pressed: false }).run(0.6);
      return k.run(0.6).R(k.find('esc')).us * 1e-6;
    },
    'Pil akımı (%30)': (k) => Math.abs(k.R(k.find('lipo4s')).I),
    'Pil gücü (%30)': (k) => Math.abs(k.R(k.find('lipo4s')).I * k.R(k.find('lipo4s')).V),
  },
  'Sekiz pisti: üç sensörle kesişimden düz geç': {
    'M1 gerilimi (yalnız orta siyah)': (k) => k.set(k.lab('IR2 (orta)'), siyah).run(0.2).V(),
    'M1 gerilimi (sol ve orta siyah)': (k) => k.set(k.lab('IR1 (sol)'), siyah).run(0.2).V(),
    'Seri monitörde kesişim sayısı (üçü siyah)': (k) => k.set(k.lab('IR3 (sağ)'), siyah).run(0.2).last(/Kesisim: (\d+)/g),
    'M1 gerilimi (yalnız sol siyah)': (k) => k.set(k.lab('IR2 (orta)'), beyaz).set(k.lab('IR3 (sağ)'), beyaz).run(0.2).V(),
  },
  'Kesikli çizgi: boşlukta hafızayla devam': {
    'M1 gerilimi (S3 ve S4 siyah)': (k) => k.set(k.find('linearray5'), { s3: 100, s4: 100 }).run(0.4).V(),
    'M1 gerilimi (boşlukta, ilk 0,2 s)': (k) => k.set(k.find('linearray5'), { s3: 0, s4: 0 }).run(0.2).V(),
    'M2 gerilimi (boşluk 0,6 s sürünce)': (k) => k.run(0.4).V(1),
    'İki boşluk arasındaki süre': (k, y) => {
      const q = y();
      const t = [];
      q.drive(4, () => {
        while (q.nums(/gecildi: (\d+)/g).length > t.length) t.push(q.sim.time);
        return t.length > 6;
      });
      return (t[6] - t[1]) / 5;
    },
  },
  'Rampada çizgi izleme: MPU6050 ile yokuş gazı': {
    'M1 gerilimi (düz zemin)': (k) => k.run(0.3).V(),
    'M1 gerilimi (Y eğimi 5°)': (k) => k.set(k.find('mpu6050'), { tiltY: 5 }).run(0.6).V(),
    'M1 gerilimi (Y eğimi −5°)': (k) => k.set(k.find('mpu6050'), { tiltY: -5 }).run(0.6).V(),
    'Rampada gövde eğimi': (k, y) => {
      let m = 0;
      y().drive(4, (w) => {
        m = Math.max(m, (w.robot.pitch * 180) / Math.PI);
        return m > 12.5 && w.robot.pitch < 0.1;
      });
      return m;
    },
  },
  'Renkli işaretler: dur, hızlan, korna çal': {
    'M1 gerilimi (işaret yok)': (k) => k.run(1.7).V(),
    'M1 gerilimi (yeşil işaret)': (k) => k.set(k.find('tcs34725'), { color: 'green' }).run(0.3).V(),
    'Kırmızıda bekleme süresi': (k) => {
      k.set(k.find('tcs34725'), { color: 'white' }).run(1.6).set(k.find('tcs34725'), { color: 'red' });
      const t0 = k.until(() => Math.abs(k.V()) < 0.05, 1);
      k.set(k.find('tcs34725'), { color: 'white' });
      return k.until(() => k.V() > 1, 3) - t0;
    },
    'Buzzer akımı (mavi işaret)': (k) => k.run(1.8).set(k.find('tcs34725'), { color: 'blue' }).run(0.15).R(k.find('buzzer')).I * 1000,
  },
  'Bluetooth araba + Sharp IR çarpışma freni': {
    'VO gerilimi (40 cm)': (k) => {
      const ir = k.find('sharpir');
      k.vo = k.volt(ir, 'VO', ir, 'GND');
      k.run(0.2).bt('F');
      k.set(ir, { distance: 40 }).run(0.3);
      return k.vo();
    },
    'M1 gerilimi (F komutu, 40 cm)': (k) => k.V(),
    'VO gerilimi (24 cm)': (k) => k.set(k.find('sharpir'), { distance: 24 }).run(0.2).vo(),
    'M1 gerilimi (F komutu, 24 cm)': (k) => k.V(),
  },
  'LiPo 4S gerilim izleme ve düşük pil alarmı': {
    'A0 gerilimi (pil 16,0 V)': (k) => {
      const r2 = k.find('resistor', 1);
      const v = k.volt(r2, 0, r2, 1);
      k.run(0.6);
      return Math.abs(v());
    },
    'Bölücü akımı (pil 16,0 V)': (k) => Math.abs(k.R(k.find('resistor', 0)).I) * 1000,
    'Yazılan hücre gerilimi (pil 14,8 V)': (k) => k.set(k.find('lipo4s'), { voltage: 14.8 }).run(1.1).last(/hucre: ([\d.]+)/g),
    'Kırmızı LED akımı (pil 13,2 V)': (k) => k.set(k.find('lipo4s'), { voltage: 13.2 }).run(1.1).R(k.find('led', 0)).I * 1000,
  },
  'Otomatik itki taraması: akım, güç ve g/W': {
    'ACS712 çıkışı (0 A)': (k) => {
      const v = k.volt(k.find('acs712'), 'OUT', k.find('acs712'), 'GND');
      k.run(1.6);
      const v0 = v();
      k.until(() => {
        const bitti = /gaz:50 /.test(k.out()); // satır yazılınca gaz hemen %60'a geçer: bir önceki kareyi tut
        if (!bitti) k.yuk = v();
        return bitti;
      }, 12);
      return v0;
    },
    'ACS712 çıkışı (gaz %50)': (k) => k.yuk,
    'Yazılan akım (gaz %50)': (k) => k.last(/gaz:50 .*akim_A:([\d.]+)/g),
    'Yazılan itki (gaz %50)': (k) => k.last(/gaz:50 itki_g:(\d+)/g),
    'Yazılan verim (gaz %50)': (k) => k.last(/gaz:50 .*verim:([\d.]+)/g),
  },
  'Arm anahtarı ve gaz güvenliği': {
    'Silahlı LED akımı': (k) => k.run(0.5).set(k.lab('ARM'), { toB: true }).run(0.3).R(k.find('led')).I * 1000,
    'Pil akımı (silahlı, gaz %40)': (k) => Math.abs(k.set(k.lab('Gaz'), { position: 40 }).run(1.5).R(k.find('lipo4s')).I),
    'Darbe genişliği (disarm sonrası)': (k) => k.set(k.lab('ARM'), { toB: false }).run(0.1).R(k.find('esc')).us * 1e-6,
    'Pil akımı (disarmdan 0,5 s sonra)': (k) => Math.abs(k.run(0.5).R(k.find('lipo4s')).I) * 1000,
  },
  'İki eksenli kamera gimbali (MPU6050 + 2 servo)': {
    'Süzgecin %90’a varması': (k) => {
      k.run(1);
      const n = k.nums(/servo (\d+)/g).length;
      k.set(k.find('mpu6050'), { tiltX: 40, tiltY: -15 }).run(0.6);
      const s = k.nums(/servo (\d+)/g).slice(n);
      const i0 = s.findIndex((a) => a < 90);
      return s.findIndex((a) => a <= 54) - i0 + 1;
    },
    'Yatış servosu (X eğimi 40°)': (k) => k.run(0.5).R(k.lab('Yatış servosu')).angle,
    'Yunuslama servosu (Y eğimi −15°)': (k) => k.R(k.lab('Yunuslama servosu')).angle,
  },
  'Barometrik altimetre ve variometre (BME280)': {
    'Süzgeçli irtifa (5. satır, 1001 hPa)': (k) => {
      k.run(1.5);
      const n = k.nums(/irtifa: (-?[\d.]+)/g).length;
      k.set(k.find('bme280'), { pressure: 1001 }).run(1.6);
      const h = k.nums(/irtifa: (-?[\d.]+)/g).slice(n);
      return h[h.findIndex((x) => x > 5) + 4];
    },
    'Yerleşmiş irtifa (1001 hPa)': (k) => k.run(6).last(/irtifa: (-?[\d.]+)/g),
    'Yerleşmiş irtifa (1012 hPa)': (k) => {
      const n = k.set(k.find('bme280'), { pressure: 1012 }).run(6).nums(/irtifa: (-?[\d.]+)/g).length;
      k.run(3);
      const h = k.nums(/irtifa: (-?[\d.]+)/g).slice(n);
      return h.reduce((a, b) => a + b, 0) / h.length;
    },
  },
  'Motor karakteristiği: PWM basamaklarında enkoderle hız': {
    'M1 gerilimi (tezgâhta, PWM 100)': (k) => max(k, 4.6, () => k.V()),
    'Hız (PWM 100)': (k, y) => {
      k.pist = y().drive(12.2);
      return k.pist.last(/pwm:100 hiz:([\d.]+)/g);
    },
    'Hız (PWM 150)': (k) => k.pist.last(/pwm:150 hiz:([\d.]+)/g),
    'Hız (PWM 255)': (k) => k.pist.last(/pwm:255 hiz:([\d.]+)/g),
  },
  'Tek eksen PID tezgâhı: potlarla P–D ayarı': {
    'Kp potunun orta ucu (%50)': (k) => {
      const v = k.volt(k.lab('Kp'), 'Orta', k.find('uno'), 'GND');
      k.run(3.2);
      return v();
    },
    'Aşma (Kd potu %38)': (k) => k.last(/asim %([\d.]+)/g),
    'Aşma (Kd potu %10)': (k) => k.set(k.lab('Kd'), { position: 10 }).run(6.1).last(/asim %([\d.]+)/g),
    'Aşma (Kd potu %70)': (k) => k.set(k.lab('Kd'), { position: 70 }).run(6.1).last(/asim %([\d.]+)/g),
  },
  'Görev durum makinesi: kalkış, ara noktalar, iniş': {
    'Yazılan plan yolu': (k) => k.run(0.2).last(/yol ([\d.]+) m/g),
    'Kırmızı LED akımı (beklerken)': (k) => k.mA('Bekle / indi'),
    'KALKIS ile INDI arasındaki gerçek süre': (k) => {
      const t0 = k.until(() => /KALKIS/.test(k.out()), 2);
      return k.until(() => /INDI/.test(k.out()), 8) - t0;
    },
    'Yazılan görev süresi': (k) => k.last(/gorev suresi ([\d.]+)/g),
  },
  'ToF ile hıza bağlı durma mesafesi uyarısı': {
    'Durma mesafesi (hız potu %50)': (k) => k.run(0.6).last(/dDur:([\d.]+)/g),
    'Durma mesafesi (hız potu %100)': (k) => k.set(k.lab('Hız'), { position: 100 }).run(0.4).last(/dDur:([\d.]+)/g),
    'Sarı LED akımı (engel 500 mm, pot %50)': (k) => k.set(k.lab('Hız'), { position: 50 }).set(k.find('vl53l0x'), { distance: 500 }).run(0.3).mA('Yavaşla'),
  },
  'Lidarla güvenli bırakma yüksekliği ve kanca': {
    'Yazılan bırakma eşiği': (k) => k.run(0.6).last(/Esik: (\d+)/g) / 1000,
    'Çarpma hızı (800 mm)': (k) => k.last(/carpma:([\d.]+)/g),
    'Çarpma hızı (400 mm)': (k) => k.set(k.find('vl53l0x'), { distance: 400 }).run(0.3).last(/carpma:([\d.]+)/g),
    'Kanca açısı (110 mm)': (k) => k.set(k.find('vl53l0x'), { distance: 110 }).run(0.7).R(k.lab('Kanca')).angle,
  },
  'Askılı yük sarkacı: periyot ve salınım bekleme': {
    'Ölçülen periyot (ip potu %50)': (k) => k.run(12).nums(/olculen = ([\d.]+)/g)[1],
    'Ardışık iki genliğin oranı': (k) => {
      const g = k.nums(/genlik = ([\d.]+)/g);
      return g[1] / g[0];
    },
    'Ölçülen periyot (ip potu %0)': (k, y) => {
      const q = y();
      return q.set(q.lab('İp boyu'), { position: 0 }).run(7).nums(/olculen = ([\d.]+)/g)[1];
    },
  },
  'BFS yol planlama: 8×8 LED matriste yasak bölgeler': {
    'Açılan hücre': (k) => k.run(0.5).last(/hucre: (\d+)/g),
    'Yol uzunluğu': (k) => k.last(/uzunlugu: (\d+)/g),
  },
  'İleri bakışlı hat takibi: sapmadan dümen açısı': {
    'Dümen komutu ψ (pot %75)': (k) => k.run(0.5).last(/psi:(-?[\d.]+)/g),
    'Servo açısı (pot %75)': (k) => k.R(k.lab('Dümen (ψ)')).angle,
    'Dümen komutu ψ (pot %100)': (k) => k.set(k.lab('Yan sapma'), { position: 100 }).run(0.4).last(/psi:(-?[\d.]+)/g),
    'Görüş genişliği': (k) => k.last(/gorus:([\d.]+)/g),
  },
  'Kule çevresinde kutupsal ara noktalar ve kamera yönü': {
    'x koordinatı (#1)': (k) => k.run(0.7).last(/#1 x=([\d.]+)/g),
    'Pan servosu (#1)': (k) => k.R(k.lab('Kamera pan')).angle,
    'Denetim süresi': (k) => k.until(() => /bitti/.test(k.out()), 8),
  },
  'Rüzgârda bırakma noktası: anemometre ortalaması': {
    'Ortalama rüzgâr (pot %12)': (k) => {
      const r = k.run(8.5).nums(/ort:([\d.]+)/g);
      k.d = k.nums(/surukleme:([\d.]+)/g);
      return r.reduce((a, b) => a + b, 0) / r.length;
    },
    'Sürüklenme (pot %12)': (k) => k.d.reduce((a, b) => a + b, 0) / k.d.length,
    'Kırmızı LED akımı (pot %30)': (k) => k.set(k.lab('Anemometre (0,4–2 V)'), { position: 30 }).run(1).R(k.find('led')).I * 1000,
  },
};

// Föyün geniş paylı satırları: [bağıl pay, neden]
const PAY = {
  'Ayakta kalma süresi (Kp, Ki, Kd sıfır)': [0.1, 'pist adımı 40 ms'],
  'Yerleşmiş irtifa (1012 hPa)': [0.05, 'sensör gürültüsü ±0,1 m'],
  'Ortalama rüzgâr (pot %12)': [0.06, 'kodun eklediği rastgele hamle'],
  'Sürüklenme (pot %12)': [0.06, 'kodun eklediği rastgele hamle'],
  'Bir küpün çevrim süresi': [0.04, 'ekran karesi 17 ms, iki kenar'],
};

// ---- denetim
const E2 = new Set(ROBOT2_PROJECTS.map((p) => p.name)); // görev pistleri: labs-prj-e2.test.js denetler
const batch = PROJECTS.filter((p) => projectBatch(p) === 'prj-e' && !E2.has(p.name)).map((p) => p.name);

test('prj-e: föy ve ölçüm tablosu aynı projeleri kapsar', () => {
  assert.deepEqual(Object.keys(LABS).filter((n) => !E2.has(n)).sort(), [...batch].sort());
  assert.deepEqual(Object.keys(M).sort(), [...batch].sort());
});

for (const name of batch) {
  test(`föy ölçümleri: ${name}`, () => {
    const rows = new Map(LABS[name].expected.slice(1).map((r) => [r[0], r]));
    for (const [r, row] of rows) if (labNumber(row[2])) assert.ok(M[name][r], `sayısal satır ölçülmüyor: ${r}`);
    let bench = null;
    const lazy = new Proxy({}, { get: (_, q) => ((bench ??= kit(name)), bench[q]), set: (_, q, v) => (((bench ??= kit(name))[q] = v), true) });
    for (const [r, olc] of Object.entries(M[name])) {
      assert.ok(rows.has(r), `föyde yok: ${r}`);
      const cell = rows.get(r)[2];
      const want = labNumber(cell);
      assert.ok(want, `sayı okunamadı: ${r}: ${cell}`);
      const raw = olc(lazy, () => kit(name));
      const got = /\bmA$/.test(cell) ? raw / 1000 : raw;
      const pay = PAY[r]?.[0] ?? 0.03;
      assert.ok(Math.abs(got - want.v) <= (want.v ? pay * Math.abs(want.v) : 0.02), `${r}: föyde ${cell}, ölçülen ${got}`);
    }
  });
}
