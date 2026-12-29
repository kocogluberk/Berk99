// Föy partisi prj-g (drone masa projeleri): "Simülasyon" sütunundaki her sayı devrede yeniden ölçülür.
//   OLC=1 node --test tests/labs-prj-g.test.js   → ölçülen değerleri yazar
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../src/projects.js';
import { projectBatch, loadProjectLab } from '../src/labs/index.js';
import { labNumber, labError } from '../src/labs/num.js';
import LABS from '../src/labs/prj-g.js';
import { CF, MX, RC, RTH } from '../src/presets-drone2.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';

function kit(name) {
  const c = PROJECTS.find((q) => q.name === name).build();
  const boards = c.components.filter((x) => getPart(x.type).board);
  let sim = null;
  const pin = (x, n) => (typeof n === 'number' ? n : c.terminalsOf(x).findIndex((t) => t.name === n));
  const k = {
    c,
    boards,
    get sim() {
      return (sim ??= new Simulation(c));
    },
    lab: (l) => c.components.find((x) => x.label === l),
    find: (type) => c.components.find((x) => x.type === type),
    set(l, props) {
      Object.assign((typeof l === 'string' ? k.lab(l) : l).props, props);
      k.sim.changed();
      return k;
    },
    run(s) {
      for (let i = 0; i < Math.round(s * 60); i++) k.sim.advance(1 / 60);
      return k;
    },
    /** ok() doğru olana dek geçen süre (s) */
    sure(ok, max) {
      const t0 = k.sim.time;
      while (!ok() && k.sim.time - t0 < max) k.sim.advance(1 / 60);
      assert.ok(ok(), `${name}: ${max} s içinde beklenen olmadı`);
      return k.sim.time - t0;
    },
    volt(a, an, b, bn) {
      const v = c.addComponent('voltmeter', {}, { x: 0, z: 30 });
      c.addWire({ id: v.id, t: 0 }, { id: a.id, t: pin(a, an) });
      c.addWire({ id: v.id, t: 1 }, { id: b.id, t: pin(b, bn) });
      k.sim.changed();
      return () => k.R(v).V;
    },
    R: (x) => k.sim.result.comp.get(x.id),
    mA: (l) => k.R(k.lab(l)).I * 1000,
    aci: (l) => k.R(k.lab(l)).angle,
    out: (i = 0) => (k.sim.states.get(boards[i].id)?.serial || []).join('\n'),
    nums: (re, i = 0) => [...k.out(i).matchAll(re)].map((m) => +m[1]),
    last: (re, i = 0) => k.nums(re, i).at(-1),
  };
  return k;
}
const ort = (a) => a.reduce((s, v) => s + v, 0) / a.length;

// k: föyün tek devresi; satırlar sırayla ölçülür
const OLCUM = {
  'Tümler filtre: jiroskop ile ivmeölçeri birleştir (MPU6050)': {
    'İvmeölçer açısının hatası (RMS)': (k) => {
      // seri tampon son 400 satırı tutar: özet satırları 5 s’de bir toplanır
      k.rms = [];
      for (let t = 0; t < 12; t++) k.rms.push(/ivme=([\d.]+) jiro=([\d.]+) tumler=([\d.]+)/.exec(k.run(t ? 5 : 5.5).out().split('\n').filter((x) => x.startsWith('RMS')).at(-1)).slice(1).map(Number));
      return ort(k.rms.map((r) => r[0]));
    },
    'Jiroskop açısının hatası (ilk 5 s, RMS)': (k) => k.rms[0][1],
    'Tümler filtre hatası (RMS, 60 s)': (k) => ort(k.rms.map((r) => r[2])),
    'Jiroskop kayması (60. saniye)': (k) => k.last(/ jiro:(-?[\d.]+)/g) - k.last(/gercek:(-?[\d.]+)/g) - CF.eGyro(k.sim.time - 60),
    'Süzgecin zaman sabiti (40° eğim)': (k) => {
      k.set(k.find('mpu6050'), { tiltX: 40 });
      const t0 = k.sim.time;
      let son = k.out();
      const p = [];
      while (k.sim.time - t0 < 0.7) {
        k.sim.advance(0.001);
        if (k.out() === son) continue;
        son = k.out();
        p.push([k.sim.time, Math.log(k.last(/gercek:(-?[\d.]+)/g) - k.last(/tumler:(-?[\d.]+)/g) + CF.eFilt())]);
      }
      const [mx, my] = [ort(p.map((q) => q[0])), ort(p.map((q) => q[1]))];
      return -p.reduce((s, q) => s + (q[0] - mx) ** 2, 0) / p.reduce((s, q) => s + (q[0] - mx) * (q[1] - my), 0); // ln(fark) doğrusunun eğimi −1/τ
    },
  },
  'Motor mikseri: gaz, yatış, yunuslama ve sapmadan dört motora': {
    'Yatış potunun orta ucu (%75)': (k) => {
      const v = k.volt(k.lab('Yatış'), 'Orta', k.boards[0], 'GND');
      k.run(0.5);
      return v();
    },
    'M4 PWM (yatış %75)': (k) => k.last(/M4:(\d+)/g),
    'M1 PWM (yatış %75)': (k) => k.last(/M1:(\d+)/g),
    'M4 LED akımı (yatış %75)': (k) => k.mA('M4 ön sol'),
    'M4 PWM (gaz ve yatış %100)': (k) => k.set('Gaz', { position: 100 }).set('Yatış', { position: 100 }).run(0.45).last(/M4:(\d+)/g),
    'M1 PWM (gaz ve yatış %100)': (k) => k.last(/M1:(\d+)/g),
    'Toplu gaz (gaz ve yatış %100)': (k) => k.last(/taban:(\d+)/g),
  },
  'RC alıcı kanalı okuma ve failsafe (1000–2000 µs)': {
    'İki darbe arası': (k) => {
      k.run(0.8);
      const p = k.sim.states.get(k.boards[1].id).pins.get(3);
      const t = [];
      let on = p.value;
      while (t.length < 21) {
        k.sim.advance(0.0005);
        if (p.value && !on) t.push(k.sim.time);
        on = p.value;
      }
      return ((t.at(-1) - t[0]) / 20) * 1000;
    },
    'Darbe genişliği (çubuk %50)': (k) => ort(k.set('Gaz çubuğu', { position: 50 }).run(1.6).nums(/us:(\d+)/g).slice(-10)),
    'Motor LED akımı (çubuk %50)': (k) => k.mA('Motor gazı'),
    'Kablo kopunca motorun durma süresi': (k) => k.set('Sinyal kablosu', { closed: false }).sure(() => k.mA('Motor gazı') < 0.01, 1),
    'Failsafe LED akımı': (k) => k.run(0.1).mA('Failsafe'),
  },
  'Eve dönüş oku: GPS uzaklığı ve pusulaya göre yön': {
    'Eve uzaklık (başlangıç)': (k) => k.run(1.6).last(/uzaklik:([\d.]+)/g),
    'Eve kerteriz (başlangıç)': (k) => k.last(/kerteriz:([\d.]+)/g),
    'Bağıl yön (pusula 80°)': (k) => k.last(/bagil:(-?[\d.]+)/g),
    'Ok servosu (pusula 80°)': (k) => k.aci('Ev oku'),
    'Eve uzaklık (ev kaydedilip 0,001° kuzeye gidince)': (k) =>
      k.set('Evi kaydet', { pressed: true }).run(0.4).set('Evi kaydet', { pressed: false }).set('GPS', { lat: RTH.gps[0] + 0.001 }).run(1.4).last(/uzaklik:([\d.]+)/g),
  },
  'Pusula ile burun yönü: sapma düzeltmesi ve en kısa dönüş': {
    'Hedef potunun orta ucu (%6)': (k) => {
      const v = k.volt(k.lab('Hedef yön'), 'Orta', k.boards[0], 'GND');
      k.run(0.5);
      return v();
    },
    'Ham fark (pusula 350°)': (k) => k.last(/ham:(-?\d+)/g),
    'Sarılmış hata (pusula 350°)': (k) => k.last(/hata:(-?[\d.]+)/g),
    'Mavi LED akımı (sağa dön)': (k) => k.mA('Sağa dön'),
    'Sarılmış hata (pusula 40°)': (k) => k.set('Pusula', { heading: 40 }).run(0.45).last(/hata:(-?[\d.]+)/g),
    'Sarılmış hata (pusula 200°)': (k) => k.set('Pusula', { heading: 200 }).run(0.45).last(/hata:(-?[\d.]+)/g),
  },
  'İrtifa kestirimi: barometre ve ivmeyi birleştir': {
    'Barometre hatası (RMS)': (k) => ort(k.run(31).nums(/baro=([\d.]+)/g)),
    'Yalnız ivmeyle hesabın 10 s sonundaki hatası': (k) => ort(k.nums(/ ivme=([\d.]+)/g)),
    'Gözlemcinin hatası (RMS)': (k) => ort(k.nums(/kestirim=([\d.]+)/g)),
    'Asılı dururken kestirilen dikey hız': (k) => ort(k.nums(/hiz:(-?[\d.]+)/g).slice(-150)),
    'Gösterge servosu (hedef potu %50)': (k) => {
      let s = 0;
      for (let i = 0; i < 180; i++) {
        k.sim.advance(1 / 60);
        s += k.aci('İrtifa göstergesi');
      }
      return s / 180;
    },
  },
  'nRF24 kumanda ve telemetri: arm, failsafe, pil gerilimi': {
    'Pil gerilimi A0’da (pil 3,7 V)': (k) => {
      const v = k.volt(k.boards[1], 'A0', k.boards[1], 'GND');
      k.run(1.2);
      return v();
    },
    'Kumandada okunan pil gerilimi': (k) => k.last(/pil:([\d.]+)/g),
    'Dümen servosu (yön potu %80)': (k) => k.set('ARM', { closed: true }).run(0.3).set('Gaz', { position: 60 }).set('Yön', { position: 80 }).run(0.6).aci('Dümen'),
    'Motor LED akımı (silahlı, gaz %60)': (k) => k.mA('Motor gazı'),
    'Kumanda kapanınca motorun durma süresi': (k) => k.set(k.boards[0], { usb: false }).sure(() => k.mA('Motor gazı') < 0.01, 1),
    'Failsafe LED akımı': (k) => k.run(0.1).mA('Failsafe'),
  },
};

// geniş paylı satırlar: [bağıl pay, neden]
const PAY = {
  'Asılı dururken kestirilen dikey hız': [0.1, 'barometre gürültüsü'],
};

const batch = PROJECTS.filter((p) => projectBatch(p) === 'prj-g').map((p) => p.name);

test('prj-g: föy ve ölçüm tablosu aynı projeleri kapsar, föyler yüklenir', async () => {
  assert.equal(batch.length, 7);
  assert.deepEqual(Object.keys(LABS).sort(), [...batch].sort());
  assert.deepEqual(Object.keys(OLCUM).sort(), [...batch].sort());
  for (const n of batch) assert.equal((await loadProjectLab(n)).aim, LABS[n].aim);
  assert.ok(MX.pots.yatis === 75 && RTH.pusula === 80 && RC.kayip === 500, 'föydeki satır adları sabitlerle aynı');
});

for (const name of batch) {
  test(`föy ölçümleri: ${name}`, () => {
    const rows = new Map(LABS[name]?.expected.slice(1).map((r) => [r[0], r]));
    if (!process.env.OLC) assert.deepEqual([...rows.keys()], Object.keys(OLCUM[name]), 'satırlar');
    const k = kit(name);
    for (const [r, olc] of Object.entries(OLCUM[name])) {
      const got = olc(k);
      if (process.env.OLC) {
        console.log(`${r}: ${got}   [föy: ${rows.get(r)?.slice(1).join(' | ') ?? '—'}]`);
        continue;
      }
      const [, kuram, cell] = rows.get(r);
      const want = labNumber(cell);
      assert.ok(want, `sayı okunamadı: ${r}: ${cell}`);
      const g = /\b(mA|ms)$/.test(cell) ? got / 1000 : /µs$/.test(cell) ? got / 1e6 : got;
      const pay = PAY[r]?.[0] ?? 0.03;
      assert.ok(Math.abs(g - want.v) <= pay * Math.abs(want.v), `${r}: föyde ${cell}, ölçülen ${got}`);
      const hata = labError(kuram, cell);
      assert.ok(hata != null && Math.abs(hata) < 15, `${r}: kuram ${kuram}, simülasyon ${cell} (%${hata})`);
    }
  });
}
