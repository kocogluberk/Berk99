// prj-c föyleri: "Simülasyon" sütunundaki sayılar devre gerçekten çalıştırılarak yeniden ölçülür.
// Her projenin ölçümleri aynı devrede, tablodaki sırayla alınır (öğrencinin föyde izlediği sıra).
// Değerleri görmek için: YAZ=1 node --test tests/labs-prj-c.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../src/projects.js';
import { projectBatch } from '../src/labs/index.js';
import { labNumber, labError } from '../src/labs/num.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { panelPublish } from '../src/mcu/wifi.js';
import { solderPerfect, isSolderable, boardSummary, applyGrade, clearJoint, occupants } from '../src/solder/board.js';
import { stepJoint, makeJoint, runSequence, gradeJoint } from '../src/solder/joint.js';
import LABS from '../src/labs/prj-c.js';

const DT = 1 / 60;

function kit(name) {
  const c = PROJECTS.find((q) => q.name === name).build();
  const x = { name, c, sim: new Simulation(c) };
  x.run = (s, each) => {
    const t0 = x.sim.time;
    for (let t = 0; t < s - 1e-6; ) {
      const h = Math.min(DT, s - t);
      x.sim.advance(h);
      t = x.sim.time > t0 ? x.sim.time - t0 : t + h; // kart ya da kondansatör olmayan devrede simülasyon saati işlemez
      each?.(x.sim.time);
    }
    return x;
  };
  /** Koşul sağlanana dek ilerlet; geçen süre (s). adım: örnekleme aralığı */
  x.until = (cond, max = 10, dt = 1 / 500) => {
    const t0 = x.sim.time;
    while (x.sim.time - t0 < max) {
      x.sim.advance(dt);
      if (cond()) return x.sim.time - t0;
    }
    throw new Error(`${name}: beklenen olay ${max} s içinde olmadı`);
  };
  x.f = (type, i = 0) => c.components.filter((k) => k.type === type)[i];
  x.l = (label) => c.components.find((k) => k.label === label);
  x.R = (k) => x.sim.result.comp.get(k.id);
  x.I = (k) => Math.abs(x.R(k).I);
  x.V = (k) => Math.abs(x.R(k).V);
  x.on = (k) => x.I(k) > 0.003;
  x.set = (k, props) => {
    Object.assign(k.props, props);
    x.sim.changed();
    return x;
  };
  x.press = (k, s = 0.2, after = 0.2) => x.set(k, { pressed: true }).run(s).set(k, { pressed: false }).run(after);
  const boards = () => c.components.filter((k) => getPart(k.type).board);
  x.st = (i = 0) => x.sim.states.get(boards()[i].id);
  x.out = (i = 0) => x.st(i).serial.join('\n');
  x.send = (t) => x.st().rt.rxSet(t);
  /** Seri monitördeki düzenli ifadenin son eşleşmesi (sayı) */
  x.last = (re, i = 0) => {
    const m = [...x.out(i).matchAll(new RegExp(re.source, 'g'))].pop();
    assert.ok(m, `${name}: ${re} seri çıktıda yok: ${x.out(i).slice(-150)}`);
    return Number(m[1]);
  };
  x.count = (re, i = 0) => [...x.out(i).matchAll(new RegExp(re.source, 'g'))].length;
  const ti = (k, t) => (typeof t === 'number' ? t : c.terminalsOf(k).findIndex((q) => q.name === t));
  /** k parçasının t bacağının gerilimi, g parçasının h bacağına göre (voltmetre bağlar gibi) */
  x.v = (k, t, g, h) => (x.sim.terminalVoltage(k, ti(k, t)) ?? 0) - (g ? (x.sim.terminalVoltage(g, ti(g, h)) ?? 0) : 0);
  x.pin = (n, i = 0) => {
    const b = boards()[i];
    return x.st(i).pins.get(getPart(b.type).spec.pins[ti(b, String(n))].gpio) ?? { tone: 0 };
  };
  x.uno = (n, i = 0) => x.v(boards()[i], String(n), boards()[i], 'GND');
  /** Ölçü aleti ekle: uçlar [[aletin bacağı, parça, parçanın bacağı], …] */
  x.add = (type, props, ws) => {
    const k = c.addComponent(type, props, { x: 40, z: 40 + c.components.length });
    for (const [t, q, s] of ws) c.addWire({ id: k.id, t: ti(k, t) }, { id: q.id, t: ti(q, s) });
    x.sim.changed();
    return k;
  };
  /** s saniye boyunca en büyük / ortalama değer */
  x.max = (fn, s) => {
    let m = -Infinity;
    x.run(s, () => (m = Math.max(m, fn())));
    return m;
  };
  x.avg = (fn, s, dt = 1 / 500) => {
    let a = 0;
    const n = Math.round(s / dt);
    for (let k = 0; k < n; k++) {
      x.sim.advance(dt);
      a += fn();
    }
    return a / n;
  };
  /** Boole işaretin yükselen kenarlarının ortalama aralığı (s) */
  x.period = (fn, s, dt = 1 / 500) => {
    const ts = [];
    let p = !!fn();
    const t0 = x.sim.time;
    while (x.sim.time - t0 < s) {
      x.sim.advance(dt);
      const q = !!fn();
      if (q && !p) ts.push(x.sim.time);
      p = q;
    }
    assert.ok(ts.length > 1, `${name}: tekrar eden kenar yok`);
    return (ts.at(-1) - ts[0]) / (ts.length - 1);
  };
  // lehim
  x.bd = c.components.find(isSolderable);
  x.sum = () => boardSummary(c, x.bd);
  x.hole = (n) => c.terminalsOf(x.bd).findIndex((t) => t.name === n);
  x.solder = () => {
    solderPerfect(c, x.bd);
    x.sim.changed();
    return x;
  };
  x.legs = () => occupants(c, x.bd).size;
  return x;
}
/** Yeni bir eklemde pedin (ya da bacağın) erime sıcaklığına ulaşma süresi (s) */
const heatTime = (board, tip, melt, key = 'Tp') => {
  const j = makeJoint(true);
  let t = 0;
  while (j[key] < melt) {
    stepJoint(j, { tip, board, contact: true }, 0.001);
    t += 0.001;
  }
  return t;
};

/** Koşulun sağlandığı ilk ışık (lx): önce 10'ar, sonra geri dönüp birer lx artırılır (föydeki yöntem) */
const ilkIsik = (ok) => {
  let l = 0;
  while (l < 1000 && !ok(l)) l += 10;
  for (let k = Math.max(0, l - 9); k <= l; k++) if (ok(k)) return k;
  return NaN;
};

/** Föydeki her sayısal "Simülasyon" değerinin yeniden ölçümü (SI biriminde; yüzde ise yüzde) */
const OLC = {
  // ---------------------------------------------------------------- IoT ve güç
  'RFID kapı kilidi': {
    'Okuyucunun besleme gerilimi': (x) => x.run(0.3).V(x.f('rc522')),
    'Yeşil LED akımı (yetkili kart)': (x) => x.set(x.f('rc522'), { card: 'DE AD BE EF' }).run(0.3).I(x.f('led', 0)),
    'LED’in yanık kalma süresi': (x) => {
      x.run(3).set(x.f('rc522'), { card: 'none' }).run(2);
      x.set(x.f('rc522'), { card: 'DE AD BE EF' });
      x.until(() => x.on(x.f('led', 0)));
      const t = x.until(() => !x.on(x.f('led', 0)));
      return t;
    },
    'Kırmızı LED akımı (yetkisiz kart)': (x) => {
      x.set(x.f('rc522'), { card: 'none' }).run(2).set(x.f('rc522'), { card: '04 B2 9E 61' });
      x.until(() => x.on(x.f('led', 1)));
      return x.run(0.1).I(x.f('led', 1));
    },
  },
  'SD karta veri kaydı': {
    'A0 gerilimi (potansiyometre %40)': (x) => x.run(0.5).uno('A0'),
    'Kaydedilen değer (%40)': (x) => x.run(1).last(/: (\d+)/),
    'İki satır arasındaki süre': (x) => {
      x.run(9);
      const t = x.f('sdcard').props.files['veri.csv'].trim().split(/\r?\n/).slice(1).map((l) => +l.split(',')[0]);
      return (t.at(-1) - t[0]) / (t.length - 1) / 1000;
    },
    'Kaydedilen değer (%75)': (x) => x.set(x.f('potentiometer'), { position: 75 }).run(1.2).last(/: (\d+)/),
  },
  'nRF24 kablosuz iki kart': {
    'Modül beslemesi (VCC–GND)': (x) => x.run(0.5).V(x.f('nrf24', 1)),
    'Paketler arası süre': (x) => {
      const n = () => x.count(/(gonderildi|yok)/);
      const n0 = n();
      return x.until(() => n() > n0) && x.until(() => n() >= n0 + 6) / 5;
    },
    'Alıcı LED’inin yanıp sönme periyodu': (x) => x.period(() => x.on(x.f('led')), 9),
    'LED akımı (tek sayılı pakette)': (x) => {
      x.until(() => !x.on(x.f('led')));
      x.until(() => x.on(x.f('led')));
      return x.run(0.1).I(x.f('led'));
    },
  },
  'L298N ile iki motor': {
    'Motor uçlarındaki ortalama gerilim (ileri, 200/255)': (x) => x.run(0.5).V(x.f('motor', 0)),
    'Motor akımı (ileri, 200/255)': (x) => x.I(x.f('motor', 0)),
    'Sol motor gerilimi (sola dönüşte, 150/255)': (x) => {
      x.until(() => x.R(x.f('motor', 0)).V < 0);
      return x.run(0.2).R(x.f('motor', 0)).V;
    },
    'Kaynaktan çekilen akım (dururken)': (x) => {
      x.until(() => /Dur/.test(x.out()));
      return x.run(0.2).I(x.f('dcsupply'));
    },
  },
  'Gaz alarmı (MQ-2 + röle + fan)': {
    'A0 gerilimi (temiz hava, 300 ppm)': (x) => x.run(1.5).uno('A0'),
    'Seri monitörde Gaz (300 ppm)': (x) => x.last(/Gaz: (\d+)/),
    'Alarmın başladığı yoğunluk': (x) => {
      for (let p = 1200; p < 2400; p += 50) {
        x.set(x.f('mq2'), { ppm: p }).run(0.5);
        if (/GAZ ALGILANDI/.test(x.out())) return p;
      }
      return NaN;
    },
    'Fan akımı (alarmda)': (x) => x.run(0.3).I(x.f('fan')),
    'Alarmın bittiği yoğunluk': (x) => {
      for (let p = 1700; p > 600; p -= 50) {
        x.set(x.f('mq2'), { ppm: p }).run(0.5);
        if (/Hava temiz/.test(x.out())) return p;
      }
      return NaN;
    },
  },
  'Hava istasyonu (BMP280 + BH1750)': {
    'Sıcaklık (ayar 22 °C)': (x) => x.run(0.5).last(/Sicaklik: ([\d.]+)/),
    'Yükseklik (1013 hPa)': (x) => x.last(/Yukseklik: ([\d.]+)/),
    'Yükseklik (900 hPa)': (x) => x.set(x.f('bmp280'), { pressure: 900 }).run(2.2).last(/Yukseklik: ([\d.]+)/),
    'Işık (ayar 420 lx)': (x) => x.last(/Isik: ([\d.]+)/),
    'Sensörlerin beslemesi': (x) => x.V(x.f('bmp280')),
  },
  'Gerçek zaman saati (DS3231)': {
    'Yılbaşına kalan süre (ayar: 10 s önce)': (x) => {
      x.set(x.f('ds3231'), { source: '2026-12-31T23:59:50' });
      x.sim.reset();
      return x.until(() => /2027/.test(x.out()), 15);
    },
    'Satırlar arası süre': (x) => {
      const n0 = x.count(/\d C/);
      x.until(() => x.count(/\d C/) > n0);
      return x.until(() => x.count(/\d C/) >= n0 + 6) / 5;
    },
    'Okunan sıcaklık (ayar 24 °C)': (x) => x.last(/([\d.]+) C/),
    'Modül beslemesi (VCC–GND)': (x) => x.V(x.f('ds3231')),
  },
  '4 haneli sayaç (çoklama)': {
    'Bir hanenin yenilenme periyodu': (x) => x.run(0.2).period(() => x.uno('10') < 2.5, 1, 1 / 4000),
    'Tek segment akımı (“0” rakamı, hane yanıkken)': (x) => {
      x.sim.reset();
      x.run(0.05);
      let m = 0;
      for (let k = 0; k < 80; k++) {
        x.sim.advance(1 / 2000);
        m = Math.max(m, x.I(x.f('resistor', 0)));
      }
      return m;
    },
    'Başladıktan 10 s sonra ekrandaki sayı': (x) => {
      x.sim.reset();
      x.run(10);
      const RAKAM = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
      const lit = x.R(x.f('sevseg4')).lit;
      return [0, 1, 2, 3].reduce((v, d) => v * 10 + RAKAM.indexOf([0, 1, 2, 3, 4, 5, 6].reduce((m, k) => m | (lit[d * 8 + k] > 0.1 ? 1 << k : 0), 0)), 0);
    },
  },
  'ESP32 MQTT hava istasyonu (BME280)': {
    'Yayınlar arası süre': (x) => {
      const n = () => x.count(/Yayin/);
      x.until(() => n() === 1);
      return x.until(() => n() === 4) / 3;
    },
    'ev/sicaklik konusundaki değer': (x) => Number(x.sim.wifi.broker.log.filter((m) => m.topic === 'ev/sicaklik').at(-1).payload),
    'LED akımı (ev/led ← ac)': (x) => {
      panelPublish(x.sim, 'ev/led', 'ac');
      return x.run(0.5).I(x.f('led'));
    },
    'BME280 beslemesi (VCC–GND)': (x) => x.V(x.f('bme280')),
  },
  'LoRa ile uzak sensör (Ra-02)': {
    'Gönderilen seviye (potansiyometre %70)': (x) => x.run(1.5).last(/Gonderildi: (\d+)/),
    'Paketler arası süre': (x) => {
      const n = () => x.count(/Gonderildi/);
      const n0 = n();
      x.until(() => n() > n0);
      return x.until(() => n() === n0 + 3) / 2;
    },
    'Alıcıdaki RSSI (1,5 km)': (x) => x.last(/RSSI (-?\d+)/, 1),
    'Alıcı LED akımı': (x) => x.I(x.f('led')),
    'Alıcıdaki RSSI (6 km)': (x) => {
      x.set(x.f('sx1278', 0), { dist: 6000 }).set(x.f('sx1278', 1), { dist: 6000 }).run(4.5);
      return x.last(/RSSI (-?\d+)/, 1);
    },
  },
  'RS-485 ile uzak röle (MAX485)': {
    'Hattın boştaki fark gerilimi (A–B)': (x) => x.run(0.5).v(x.f('max485', 0), 'A', x.f('max485', 0), 'B'),
    'Lamba akımı (AC komutundan sonra)': (x) => x.press(x.f('button'), 0.2, 0.8).I(x.f('lamp')),
    'Röle modülünün bobin akımı': (x) => x.I(x.f('relaymod')),
    'Lamba akımı (hat koparılınca, KAPA basılı)': (x) => {
      const u = x.f('max485', 0);
      const w = x.c.wires.find((k) => [k.a, k.b].some((e) => e.id === u.id && x.c.terminalsOf(u)[e.t].name === 'A'));
      x.c.removeWire(w.id);
      x.sim.changed();
      return x.press(x.f('button'), 0.2, 0.8).I(x.f('lamp'));
    },
  },
  'Güneş paneliyle MPPT şarj (CN3791)': {
    'Panel gerilimi (1000 W/m²)': (x) => x.run(0.5).V(x.f('voltmeter')),
    'Panelden alınan güç (1000 W/m²)': (x) => x.R(x.f('cn3791')).pin,
    'Şarj akımı (1000 W/m²)': (x) => x.I(x.f('ammeter')),
    'Şarj akımı (500 W/m²)': (x) => x.set(x.f('solar'), { irradiance: 500 }).run(0.5).I(x.f('ammeter')),
    'Panel gerilimi (500 W/m²)': (x) => x.V(x.f('voltmeter')),
  },
  '2S Li-ion paket + BMS + 12 V yükseltici': {
    'Paket gerilimi (B+–B−)': (x) => x.run(0.5).V(x.f('bms')),
    'Çıkış gerilimi (panel voltmetre)': (x) => x.R(x.f('panelvolt')).vmeas,
    'Paketten çekilen akım': (x) => x.I(x.f('battery')),
    'Fan akımı': (x) => x.I(x.f('fan')),
  },
  // ---------------------------------------------------------------- Telefon sensörleri
  'Alkışla LED (mikrofon)': {
    'AO gerilimi (45 dB)': (x) => x.run(0.5).R(x.f('soundsensor')).ao,
    'LED’i değiştiren en düşük ses (eşik %50)': (x) => {
      for (let d = 60; d < 90; d++) {
        x.set(x.f('soundsensor'), { db: d }).run(0.1);
        if (/Isik acik/.test(x.out())) return d;
      }
      return NaN;
    },
    'LED akımı': (x) => x.I(x.f('led')),
    'Ses kesilmezse LED’in değişme aralığı': (x) => {
      const n = () => x.count(/Isik/);
      const n0 = n();
      x.until(() => n() > n0);
      return x.until(() => n() >= n0 + 6) / 5;
    },
  },
  'Eğimle servo (telefonu yatır)': {
    'Servo açısı (eğim 0°)': (x) => x.run(0.5).R(x.f('servo')).angle,
    'Servo açısı (eğim 30°)': (x) => x.set(x.f('mpu6050'), { tiltX: 30 }).run(1.5).R(x.f('servo')).angle,
    'Sinyal pininin ortalama gerilimi (90°)': (x) => x.set(x.f('mpu6050'), { tiltX: 0 }).run(1.5).uno('9'),
    'Servo akımı (dururken)': (x) => x.I(x.f('servo')),
    'Servo akımı (dönerken)': (x) => x.set(x.f('mpu6050'), { tiltX: 60 }).max(() => x.I(x.f('servo')), 0.2),
  },
  'Dijital pusula': {
    'LCD’deki açı (yön 30°)': (x) => Number(/Yon: (\d+)/.exec(x.run(0.6).R(x.f('lcd')).rows.join(' '))[1]),
    '“K” yazısının “KD”ye döndüğü açı': (x) => {
      for (let h = 15; h < 40; h++) {
        x.set(x.f('qmc5883'), { heading: h }).run(0.5);
        if (/^KD/.test(x.R(x.f('lcd')).rows[1])) return h;
      }
      return NaN;
    },
    'LCD’nin çektiği akım (arka ışık açık)': (x) => x.I(x.f('lcd')),
  },
  'GPS konum': {
    'Enlem': (x) => x.run(2.5).last(/Enlem: ([\d.]+)/),
    'Uydu sayısı': (x) => x.last(/Uydu: (\d+)/),
    'Hız (ayar 60 km/sa)': (x) => x.set(x.f('neo6m'), { speed: 60 }).run(2.5).last(/Hiz: ([\d.]+)/),
    'GPS modülünün akımı': (x) => x.I(x.f('neo6m')),
  },
  'Sallayınca alarm': {
    'LED akımı (alarmda)': (x) => {
      x.run(0.3).set(x.f('sw420'), { vibrating: true });
      x.until(() => x.on(x.f('led')));
      return x.run(0.1).I(x.f('led'));
    },
    'Buzzer’ın frekansı': (x) => x.pin(8).tone,
    'LED’in bir sarsıntıda yanık kalma süresi': (x) => {
      x.set(x.f('sw420'), { vibrating: false }).run(1).set(x.f('sw420'), { vibrating: true });
      x.until(() => x.on(x.f('led')));
      x.set(x.f('sw420'), { vibrating: false });
      return x.until(() => !x.on(x.f('led')));
    },
    'Sesin süresi': (x) => {
      x.run(0.5).set(x.f('sw420'), { vibrating: true });
      x.until(() => x.pin(8).tone > 0);
      x.set(x.f('sw420'), { vibrating: false });
      return x.until(() => !x.pin(8).tone);
    },
  },
  'Işık seviyesi göstergesi (LDR + 5 LED)': {
    'A0 gerilimi (300 lx)': (x) => x.run(0.5).uno('A0'),
    'LDR direnci (300 lx, seri monitör)': (x) => x.last(/LDR: (\d+)/),
    'Yanan LED sayısı (300 lx)': (x) => [0, 1, 2, 3, 4].filter((i) => x.on(x.f('led', i))).length,
    'Kırmızı LED akımı': (x) => x.I(x.f('led', 0)),
    'LDR direnci (1000 lx, seri monitör)': (x) => x.set(x.f('ldr'), { lux: 1000 }).run(0.5).last(/LDR: (\d+)/),
  },
  'Eğim joystick’i: 4 yön LED’i': {
    'VRx gerilimi (X ekseni %80)': (x) => x.run(0.2).set(x.f('joystick'), { x: 80 }).run(0.3).uno('A0'),
    'Seri monitörde x (X ekseni %80)': (x) => x.last(/x: (-?\d+)/),
    '“Sağ” LED’inin yandığı en küçük X': (x) => {
      for (let p = 50; p < 90; p++) {
        x.set(x.f('joystick'), { x: p }).run(0.12);
        if (x.on(x.l('Sağ'))) return p;
      }
      return NaN;
    },
    '“Sağ” LED akımı (yeşil)': (x) => x.I(x.l('Sağ')),
    'Kola basınca yanan LED sayısı': (x) => x.set(x.f('joystick'), { x: 50, pressed: true }).run(0.2) && ['Yukarı', 'Sağ', 'Aşağı', 'Sol'].filter((l) => x.on(x.l(l))).length,
  },
  'Dokunmatik lamba: kısa dokun aç, uzun bas karart': {
    'LED akımı (%100 kademe)': (x) => {
      const t = x.f('touch');
      x.run(0.2).set(t, { touched: true }).run(0.2).set(t, { touched: false }).run(0.2);
      return x.I(x.f('led'));
    },
    'Uzun dokunuşun algılanma süresi': (x) => {
      x.set(x.f('touch'), { touched: true });
      return x.until(() => /Parlaklik/.test(x.out()));
    },
    'Ortalama LED akımı (%25 kademe)': (x) => x.set(x.f('touch'), { touched: false }).run(0.3).I(x.f('led')),
    'Ortalama LED akımı (%50 kademe)': (x) => x.set(x.f('touch'), { touched: true }).run(0.8).set(x.f('touch'), { touched: false }).run(0.2).I(x.f('led')),
  },
  'Ses ölçer: mikrofonla NeoPixel VU çubuğu': {
    'AO gerilimi (80 dB)': (x) => x.set(x.f('soundsensor'), { db: 80 }).run(0.5).R(x.f('soundsensor')).ao,
    'Seri monitörde ses (80 dB)': (x) => x.last(/Ses: ~(\d+)/),
    'Yanan LED sayısı (80 dB)': (x) => x.last(/LED: (\d+)/),
    'Yanan LED sayısı (105 dB)': (x) => x.set(x.f('soundsensor'), { db: 105 }).run(0.5).last(/LED: (\d+)/),
    'İlk LED’in yandığı ses düzeyi': (x) => {
      for (let d = 45; d < 70; d++) if (x.set(x.f('soundsensor'), { db: d }).run(0.2).last(/LED: (\d+)/) > 0) return d;
      return NaN;
    },
  },
  'GPS ile eve uzaklık ve yön (haversine)': {
    'Eve uzaklık (enlem +0,0100°)': (x) => {
      const g = x.f('neo6m');
      return x.run(2.5).set(g, { lat: 39.9308 }).run(2.5).last(/Eve: (\d+)/);
    },
    'Eve dönüş yönü (enlem +0,0100°)': (x) => x.last(/yon: (\d+)/),
    'Eve uzaklık (boylam +0,0100°)': (x) => x.set(x.f('neo6m'), { lat: 39.9208, lon: 32.8641 }).run(2.5).last(/Eve: (\d+)/),
    'Eve dönüş yönü (boylam +0,0100°)': (x) => x.last(/yon: (\d+)/),
  },
  // ---------------------------------------------------------------- Mini projeler
  'Üç bölgeli park sensörü': {
    'Seri monitörde mesafe (engel 60 cm)': (x) => x.run(0.5).last(/Mesafe: (\d+)/),
    'YAVAS bölgesinin başladığı mesafe': (x) => {
      for (let d = 63; d > 50; d--) if (/YAVAS/.test(x.set(x.f('hcsr04'), { distance: d }).run(0.4).out().slice(-40))) return d / 100;
      return NaN;
    },
    'DUR bölgesinin başladığı mesafe': (x) => {
      for (let d = 23; d > 10; d--) if (/DUR/.test(x.set(x.f('hcsr04'), { distance: d }).run(0.4).out().slice(-40))) return d / 100;
      return NaN;
    },
    'Buzzer frekansı (10 cm)': (x) => x.set(x.f('hcsr04'), { distance: 10 }).run(0.5).pin(8).tone,
    'LED akımı (10 cm)': (x) => x.I(x.f('led')),
  },
  'Akıllı ev ışığı (PIR + LDR + röle)': {
    'Seri monitörde Isik (300 lx)': (x) => x.run(0.5).last(/Isik: (\d+)/),
    'Seri monitörde Isik (10 lx)': (x) => x.set(x.f('ldr'), { lux: 10 }).run(0.5).last(/Isik: (\d+)/),
    'Lamba akımı (0 lx, hareket var)': (x) => x.set(x.f('ldr'), { lux: 0 }).set(x.f('pir'), { motion: true }).run(0.6).I(x.f('lamp')),
    'Lambanın gücü': (x) => x.R(x.f('lamp')).P,
    'Hareket bitince sönme süresi': (x) => {
      x.set(x.f('pir'), { motion: false });
      return x.until(() => x.I(x.f('lamp')) < 0.01);
    },
  },
  'OLED hava istasyonu': {
    'Seri monitörde basınç (ayar 1013 hPa)': (x) => x.run(1.5).last(/Basinc: ([\d.]+)/),
    'Ekranın yenilenme aralığı': (x) => {
      const n = () => x.count(/Basinc/);
      const n0 = n();
      x.until(() => n() > n0);
      return x.until(() => n() >= n0 + 4) / 3;
    },
    'OLED akımı': (x) => x.I(x.f('oled')),
    'Üç modülün toplam akımı': (x) => x.I(x.f('uno')),
  },
  'Hırsız alarmı (durum makinesi)': {
    'Sirenin tiz notası': (x) => {
      x.run(0.3).set(x.f('sw420'), { vibrating: true }).run(0.2).set(x.f('sw420'), { vibrating: false });
      return x.max(() => x.pin(8).tone, 0.5);
    },
    'Notalar arası geçiş süresi': (x) => x.period(() => x.pin(8).tone > 2000, 3) / 2,
    'LED akımı (alarmda)': (x) => x.I(x.f('led')),
    'LED akımı (yanlış şifreden sonra)': (x) => {
      x.send('0000');
      return x.run(0.5).I(x.f('led'));
    },
    'LED akımı (1234 gönderilince)': (x) => {
      x.send('1234');
      return x.run(0.5).I(x.f('led'));
    },
  },
  'Kapı açık uyarısı (reed + buzzer)': {
    'Pull-up akımı (kapı kapalı)': (x) => x.run(0.5).I(x.f('reed')),
    'Uyarının başlama süresi': (x) => {
      x.set(x.f('reed'), { magnet: false });
      return x.until(() => x.on(x.f('led')));
    },
    'LED akımı': (x) => x.run(0.1).I(x.f('led')),
    'Uyarının tekrar periyodu': (x) => x.period(() => x.on(x.f('led')), 3),
    'Buzzer frekansı': (x) => x.max(() => x.pin(8).tone, 0.5),
  },
  'Ziyaretçi sayacı (IR engel sensörü)': {
    'OUT gerilimi (engel yok)': (x) => x.run(0.5).v(x.f('irobstacle'), 'OUT', x.f('irobstacle'), 'GND'),
    'Yeşil LED’in yanma süresi': (x) => {
      x.set(x.f('irobstacle'), { obstacle: true });
      x.until(() => x.on(x.f('led', 0)));
      const t = x.until(() => !x.on(x.f('led', 0)));
      x.set(x.f('irobstacle'), { obstacle: false }).run(0.2);
      return t;
    },
    'Sayaç (5 geçişten sonra)': (x) => {
      for (let i = 0; i < 4; i++) x.set(x.f('irobstacle'), { obstacle: true }).run(0.3).set(x.f('irobstacle'), { obstacle: false }).run(0.2);
      return x.last(/Ziyaretci: (\d+)/);
    },
    'Kırmızı LED akımı (DOLU)': (x) => x.I(x.f('led', 1)),
  },
  'Otomatik gece lambası (LDR + PWM)': {
    'A0 gerilimi (5 lx)': (x) => x.run(0.5).uno('A0'),
    'Seri monitörde Isik (5 lx)': (x) => x.last(/Isik: (\d+)/),
    'Seri monitörde Parlaklik (5 lx)': (x) => x.last(/Parlaklik: (\d+)/),
    'Ortalama LED akımı (5 lx)': (x) => x.I(x.f('led')),
    'Seri monitörde Parlaklik (20 lx)': (x) => x.set(x.f('ldr'), { lux: 20 }).run(0.6).last(/Parlaklik: (\d+)/),
    'LED’in söndüğü ışık': (x) => {
      const sonuk = (l) => x.set(x.f('ldr'), { lux: l }).run(0.6).last(/Parlaklik: (\d+)/) === 0;
      return ilkIsik(sonuk);
    },
  },
  'Kapı zili (buton + melodi)': {
    'Birinci notanın frekansı': (x) => {
      x.run(0.2).set(x.f('button'), { pressed: true });
      x.until(() => x.pin(8).tone > 0);
      return x.pin(8).tone;
    },
    'İkinci notanın frekansı': (x) => {
      x.until(() => x.pin(8).tone < 700);
      return x.pin(8).tone;
    },
    'Zilin toplam süresi': (x) => {
      x.set(x.f('button'), { pressed: false }).run(1).set(x.f('button'), { pressed: true });
      x.until(() => x.pin(8).tone > 0);
      return x.until(() => !x.pin(8).tone);
    },
    'LED akımı (zil çalarken)': (x) => {
      x.set(x.f('button'), { pressed: false }).run(1).set(x.f('button'), { pressed: true });
      x.until(() => x.pin(8).tone > 0);
      return x.run(0.1).I(x.f('led'));
    },
  },
  'Su deposu seviye göstergesi': {
    'Sensör gerilimi (15 mm)': (x) => x.run(0.5).uno('A0'),
    'Seri monitörde Seviye (15 mm)': (x) => x.last(/Seviye: (\d+)/),
    'Sarı LED’in yandığı derinlik': (x) => {
      for (let d = 5; d < 40; d++) if (x.set(x.f('waterlevel'), { depth: d }).run(0.4) && x.on(x.f('led', 1))) return d / 1000;
      return NaN;
    },
    'Taşma uyarısının başladığı derinlik': (x) => {
      for (let d = 20; d < 40; d++) if (x.set(x.f('waterlevel'), { depth: d }).run(0.4) && x.on(x.f('led', 2))) return d / 1000;
      return NaN;
    },
    'Yeşil LED akımı': (x) => x.I(x.f('led', 0)),
  },
  // ---------------------------------------------------------------- Güç elektroniği
  'Li-ion şarj (TP4056)': {
    'Şarj akımı (Rprog = 1,2 kΩ)': (x) => x.run(0.5).I(x.f('ammeter')),
    'TP4056’nın harcadığı güç (1 A)': (x) => x.R(x.f('tp4056')).P,
    'Pil ucundaki gerilim (şarj olurken)': (x) => x.V(x.f('battery')),
    'Şarj akımı (Rprog = 2,4 kΩ)': (x) => x.set(x.f('tp4056'), { iset: 0.5 }).run(0.2).I(x.f('ammeter')),
    'Şarj akımı (pil 4,2 V, 1 A ayarı)': (x) => x.set(x.f('tp4056'), { iset: 1 }).set(x.f('battery'), { voltage: 4.2 }).run(0.2).I(x.f('ammeter')),
  },
  '7805 mi, buck mı? (verim karşılaştırması)': {
    '7805 kolunun giriş akımı (A1)': (x) => x.run(0.5).I(x.l('A1')),
    'Buck kolunun giriş akımı (A2)': (x) => x.I(x.l('A2')),
    '7805’in ısıya çevirdiği güç': (x) => x.R(x.f('lm7805')).P,
    '7805 kolunun verimi': (x) => (x.R(x.f('resistor', 0)).P / (12 * x.I(x.l('A1')))) * 100,
    'Buck kolunun verimi': (x) => (x.R(x.f('resistor', 1)).P / (12 * x.I(x.l('A2')))) * 100,
    'Buck kolunun giriş akımı (24 V)': (x) => x.set(x.f('dcsupply'), { voltage: 24 }).run(0.1).I(x.l('A2')),
  },
  'MOSFET ile 12 V fan': {
    'Seri monitörde Ayar (%80)': (x) => x.run(0.2).set(x.f('potentiometer'), { position: 80 }).run(0.5).last(/Ayar: (\d+)/),
    'Fan akımı (%80)': (x) => x.I(x.f('ammeter')),
    'Kapı gerilimi V_GS (%80)': (x) => x.R(x.f('nmos')).vgs,
    'V_DS (%80)': (x) => x.V(x.f('nmos')),
    'Fanın açıldığı potansiyometre konumu': (x) => {
      for (let p = 45; p < 60; p++) if (x.set(x.f('potentiometer'), { position: p }).run(0.5).I(x.f('fan')) > 0.05) return p;
      return NaN;
    },
  },
  'Sigorta ve ters polarite koruması': {
    'Normal çalışma akımı (ampermetre)': (x) => x.run(0.2).I(x.f('ammeter')),
    'Koruma diyotundaki gerilim': (x) => x.V(x.f('diode')),
    'Kısa devre akımı (sigorta atarken)': (x) => {
      x.set(x.f('switch'), { closed: true });
      const ev = [];
      for (let k = 0; k < 10; k++) ev.push(...(x.sim.advance(DT).events || []));
      return Number(/attı: ([\d.,]+) A/.exec(ev.join('\n'))[1].replace(',', '.'));
    },
    'Akım (sigorta attıktan sonra)': (x) => x.run(0.2).I(x.f('ammeter')),
    'Akım (pil ters bağlı, sigorta yeni)': (x) => {
      const b = x.f('battery');
      for (const w of x.c.wires) for (const e of [w.a, w.b]) if (e.id === b.id) e.t = 1 - e.t;
      return x.set(x.f('switch'), { closed: false }).set(x.f('fuse'), { blown: false }).run(0.2).I(x.f('ammeter'));
    },
  },
  'USB’den 12 V fan (XL6009 yükseltici)': {
    'Çıkış gerilimi (panel voltmetre)': (x) => x.run(0.5).R(x.f('panelvolt')).vmeas,
    'Fan akımı': (x) => x.I(x.f('fan')),
    'Girişten çekilen akım (ampermetre)': (x) => x.I(x.f('ammeter')),
    'Giriş akımı / çıkış akımı': (x) => x.R(x.f('xl6009')).iin / x.R(x.f('xl6009')).iout,
    'XL6009’un verimi': (x) => x.R(x.f('xl6009')).eff * 100,
  },
  'Sabit akım ve sabit gerilim (XL4015)': {
    'Çıkış gerilimi (yalnız 10 Ω, CV)': (x) => x.run(0.5).V(x.f('voltmeter')),
    'Yük akımı (yalnız 10 Ω, CV)': (x) => x.I(x.f('ammeter')),
    'Yük akımı (10 Ω ∥ 2,2 Ω, CC)': (x) => x.set(x.f('switch'), { closed: true }).run(0.5).I(x.f('ammeter')),
    'Çıkış gerilimi (10 Ω ∥ 2,2 Ω, CC)': (x) => x.V(x.f('voltmeter')),
    'Çıkış gerilimi (akım sınırı 3 A)': (x) => x.set(x.f('xl4015'), { iset: 3 }).run(0.5).V(x.f('voltmeter')),
  },
  '24 V’tan 5 V düşürücü (MP1584)': {
    'Çıkış gerilimi (voltmetre)': (x) => x.run(0.5).V(x.f('voltmeter')),
    'Çıkış akımı (A_çıkış)': (x) => x.I(x.l('A_çıkış')),
    'Giriş akımı (A_giriş, 24 V)': (x) => x.I(x.l('A_giriş')),
    'MP1584’ün verimi (24 V)': (x) => x.R(x.f('mp1584')).eff * 100,
    'Giriş akımı (A_giriş, 12 V)': (x) => x.set(x.f('dcsupply'), { voltage: 12 }).run(0.5).I(x.l('A_giriş')),
  },
  'IGBT ile 24 V lamba anahtarlama': {
    'Kapı–emiter gerilimi (buton basılı)': (x) => x.run(0.2).set(x.f('button'), { pressed: true }).run(0.3).R(x.f('igbt')).vge,
    'Lamba akımı (buton basılı)': (x) => x.I(x.f('ammeter')),
    'IGBT’nin V_CE gerilimi (iletimde)': (x) => x.V(x.f('igbt')),
    'Zener akımı (buton basılı)': (x) => x.I(x.f('zener')),
    'IGBT’nin V_CE gerilimi (buton bırakık)': (x) => x.set(x.f('button'), { pressed: false }).run(0.3).V(x.f('igbt')),
  },
  'Tristörlü aşırı gerilim koruması (crowbar)': {
    'Fan gerilimi (12 V besleme)': (x) => x.run(0.3).V(x.f('voltmeter')),
    'Tetiklenmenin olduğu kaynak gerilimi': (x) => {
      for (let v = 14; v < 19; v += 0.1) if (x.set(x.f('dcsupply'), { voltage: +v.toFixed(1) }).run(0.05).R(x.f('scr')).on) return +v.toFixed(1);
      return NaN;
    },
    'Fan gerilimi (tetiklendikten sonra)': (x) => x.run(0.3).V(x.f('voltmeter')),
    'Kaynak akımı (PTC attıktan sonra)': (x) => x.I(x.f('dcsupply')),
    'Fan gerilimi (kaynak yeniden 12 V, sıfırlamadan)': (x) => x.set(x.f('dcsupply'), { voltage: 12 }).run(0.3).V(x.f('voltmeter')),
  },
  'Güç bütçesi: 12 V adaptörde fan, LED’ler ve 5 V hat': {
    'Toplam akım (fan açık)': (x) => x.run(0.3).I(x.f('ammeter')),
    'Fan akımı': (x) => x.I(x.f('fan')),
    'İki LED’in toplam akımı': (x) => x.I(x.f('led', 0)) + x.I(x.f('led', 1)),
    '7805’in ısıya çevirdiği güç': (x) => x.R(x.f('lm7805')).P,
    'Toplam akım (fan kapalı)': (x) => x.set(x.f('switch'), { closed: false }).run(0.3).I(x.f('ammeter')),
  },
  // ---------------------------------------------------------------- Lehim atölyesi
  'İlk eklemler (pertinaks)': {
    'Kart özetindeki eklem sayısı': (x) => x.solder().sum().good,
    'Pedin 183 °C’ye ulaşma süresi (uç 330 °C)': () => heatTime('perf', 330, 183),
    'Bacağın 183 °C’ye ulaşma süresi (uç 330 °C)': () => heatTime('perf', 330, 183, 'Tl'),
    'Pedin 217 °C’ye ulaşma süresi (uç 330 °C)': () => heatTime('perf', 330, 217),
    'R5’in direnci (multimetre, Ω kademesi)': (x) => {
      const r = x.f('resistor', 4);
      const m = x.add('multimeter', { mode: 'ohm' }, [[0, r, 0], [1, r, 1]]);
      x.run(0.3);
      return x.R(m).reading.value;
    },
  },
  'LED + direnç (şeritli pertinaks)': {
    'LED akımı (lehimsiz)': (x) => x.run(0.2).I(x.f('led')),
    'Kart özetindeki eklem sayısı': (x) => x.solder().sum().good,
    'LED akımı (lehimli)': (x) => x.run(0.2).I(x.f('led')),
    'R1’in uçlarındaki gerilim': (x) => x.V(x.f('resistor')),
    'Pedin 183 °C’ye ulaşma süresi (uç 330 °C)': () => heatTime('strip', 330, 183),
  },
  'LED kiti (PCB)': {
    'Kart özetindeki eklem sayısı': (x) => x.solder().sum().good,
    'LED akımı': (x) => x.run(0.2).I(x.f('led')),
    'R1’in harcadığı güç': (x) => x.R(x.f('resistor')).P,
    'LED’in uçlarındaki gerilim': (x) => x.V(x.f('led')),
  },
  '555 flaşör kiti (PCB)': {
    'Kart özetindeki eklem sayısı': (x) => x.solder().sum().good,
    'Yanıp sönme frekansı': (x) => 1 / x.run(2).period(() => x.on(x.f('led')), 4),
    'C1’in tepe gerilimi': (x) => x.max(() => x.V(x.f('electrolytic')), 1.4),
    'C1’in dip gerilimi': (x) => -x.max(() => -x.V(x.f('electrolytic')), 1.4),
    'LED akımı (yanarken)': (x) => x.max(() => x.I(x.f('led')), 1),
  },
  'Transistörlü anahtar kiti (PCB)': {
    'Kart özetindeki eklem sayısı': (x) => x.solder().sum().good,
    'LED akımı (buton bırakık)': (x) => x.run(0.2).I(x.f('led')),
    'Baz akımı (buton basılı)': (x) => x.set(x.f('button'), { pressed: true }).run(0.2).I(x.f('resistor', 0)),
    'LED akımı (buton basılı)': (x) => x.I(x.f('led')),
    'V_CE (buton basılı)': (x) => x.V(x.f('npn')),
  },
  'Arızalı kart: tamir et': {
    'Kart özetindeki sorunlu eklem sayısı': (x) => x.sum().problems,
    'LED akımı (arızalı)': (x) => x.run(0.2).I(x.f('led')),
    'Pil akımı (yalnız kalkmış ped onarılınca)': (x) => {
      // A3'ün pedi kalkık: R1'in bacağından A şeridindeki A5 deliğine jumper kablo
      const h = x.hole('A5');
      x.c.addWire({ id: x.f('resistor').id, t: 0 }, { id: x.bd.id, t: h });
      solderPerfect(x.c, x.bd, [h]);
      x.sim.changed();
      return x.run(0.2).I(x.f('battery'));
    },
    'Pedin kalkma süresi (uç 450 °C)': () => {
      const j = makeJoint(true);
      let t = 0;
      for (; !j.lifted && t < 30; t += 0.005) stepJoint(j, { tip: 450, contact: true, feed: false, alloy: 'sn63', board: 'strip', tipSize: 'chisel' }, 0.005);
      return t;
    },
    'LED akımı (köprü temizlenip soğuk eklem ısıtılınca)': (x) => {
      for (const n of ['E10', 'F10', 'G10']) clearJoint(x.bd, x.hole(n));
      solderPerfect(x.c, x.bd, [x.hole('E8'), ...['E10', 'G10'].filter((n) => occupants(x.c, x.bd).has(x.hole(n))).map(x.hole)]);
      x.sim.changed();
      return x.run(0.2).I(x.f('led'));
    },
  },
  'Kapı zili kartı (şeritli pertinaks)': {
    'Kart özetindeki eklem sayısı': (x) => x.solder().sum().good,
    'Pil akımı (buton bırakık)': (x) => x.run(0.2).I(x.f('battery')),
    'Buzzer akımı (buton basılı)': (x) => x.set(x.f('button'), { pressed: true }).run(0.2).I(x.f('buzzer')),
    'LED akımı (buton basılı)': (x) => x.I(x.f('led')),
    'Pil akımı (buton basılı)': (x) => x.I(x.f('battery')),
  },
  'Karanlık sensörü kartı (şeritli pertinaks)': {
    'Kart özetindeki eklem sayısı': (x) => x.solder().sum().good,
    'LDR gerilimi (300 lx)': (x) => x.run(0.2).V(x.f('ldr')),
    'LED akımı (0 lx)': (x) => x.set(x.f('ldr'), { lux: 0 }).run(0.2).I(x.f('led')),
    'Baz gerilimi (0 lx)': (x) => x.V(x.f('ldr')),
    'LED’in söndüğü ışık': (x) => {
      const sonuk = (l) => x.set(x.f('ldr'), { lux: l }).run(0.05).I(x.f('led')) < 0.001;
      return ilkIsik(sonuk);
    },
  },
  '7805 regülatör kartı (şeritli pertinaks)': {
    'Kart özetindeki eklem sayısı': (x) => x.solder().sum().good,
    'Çıkış gerilimi (voltmetre)': (x) => x.run(0.5).V(x.f('voltmeter')),
    'LED akımı': (x) => x.I(x.f('led')),
    'Pil akımı': (x) => x.I(x.f('battery')),
    'Çıkış gerilimi (pil 6 V)': (x) => x.set(x.f('battery'), { voltage: 6 }).run(0.5).V(x.f('voltmeter')),
  },
  '555 flaşör (şeritli pertinaks, şerit kesme)': {
    'Kart özetindeki eklem sayısı': (x) => x.solder().sum().good,
    'Yanıp sönme frekansı': (x) => 1 / x.run(2).period(() => x.on(x.f('led')), 4),
    'LED akımı (yanarken)': (x) => x.max(() => x.I(x.f('led')), 1),
    'C1’in tepe gerilimi': (x) => x.max(() => x.V(x.f('electrolytic')), 1.4),
    'Yanıp sönme frekansı (R2 = 100 kΩ)': (x) => 1 / x.set(x.f('resistor', 1), { resistance: 100000 }).run(2).period(() => x.on(x.f('led')), 6),
  },
  'Arızalı 555 kartı: tamir et': {
    'Kart özetindeki sorunlu eklem sayısı': (x) => x.sum().problems,
    'R1’in akımı (arızalı)': (x) => x.run(0.5).I(x.f('resistor', 0)),
    'LED akımı (arızalı)': (x) => x.I(x.f('led')),
    'Yanıp sönme frekansı (tamirden sonra)': (x) => {
      x.bd.props.cuts = [...x.bd.props.cuts, x.hole('G10')];
      clearJoint(x.bd, x.hole('F12'));
      clearJoint(x.bd, x.hole('G12'));
      solderPerfect(x.c, x.bd, ['C3', 'F12', 'G12'].map(x.hole));
      x.sim.changed();
      return 1 / x.run(2).period(() => x.on(x.f('led')), 4);
    },
    'LED akımı (tamirden sonra, yanarken)': (x) => x.max(() => x.I(x.f('led')), 1),
  },
  'Lehim dumanı emici kartı (şeritli pertinaks)': {
    'Kart özetindeki eklem sayısı': (x) => x.solder().sum().good,
    'Fan akımı': (x) => x.run(0.2).I(x.f('fan')),
    'LED akımı': (x) => x.I(x.f('led')),
    'Kaynaktan çekilen akım': (x) => x.I(x.f('dcsupply')),
    'Kaynaktan çekilen akım (anahtar açık)': (x) => x.set(x.f('switch'), { closed: false }).run(0.2).I(x.f('dcsupply')),
  },
  'PCB’ye hazır alacakaranlık anahtarı': {
    'Baz gerilimi (300 lx)': (x) => x.run(0.2).V(x.f('ldr')),
    'Pil akımı (300 lx)': (x) => x.I(x.f('battery')),
    'LED akımı (0 lx)': (x) => x.set(x.f('ldr'), { lux: 0 }).run(0.2).I(x.f('led')),
    'Baz akımı (0 lx)': (x) => x.R(x.f('npn')).Ib,
    'LED’in söndüğü ışık': (x) => {
      const sonuk = (l) => x.set(x.f('ldr'), { lux: l }).run(0.05).I(x.f('led')) < 0.001;
      return ilkIsik(sonuk);
    },
  },
};

/** Kabul edilen fark: %3; zamanı örnekleyerek bulunan ya da tam sayıya yuvarlanan ölçümlerde gerekçesiyle daha geniş */
const TOL = {};

const NAMES = PROJECTS.filter((p) => projectBatch(p) === 'prj-c').map((p) => p.name);

for (const name of NAMES) {
  if (process.env.AD && !name.includes(process.env.AD)) continue;
  test(`föy ölçümleri: ${name}`, () => {
    const x = kit(name);
    const vals = {};
    for (const [row, fn] of Object.entries(OLC[name] || {})) vals[row] = fn(x);
    if (process.env.YAZ) console.log(name, vals);
    for (const k of x.c.components) if (getPart(k.type).board) assert.equal(x.sim.states.get(k.id)?.error ?? null, null, `${name}: kart hatası`);
    if (process.env.YAZ) return;
    const lab = LABS[name];
    assert.ok(lab, `föy yok: ${name}`);
    const rows = new Map(lab.expected.slice(1).map((r) => [r[0], r]));
    assert.ok(Object.keys(vals).length > 0, `${name}: denetlenen sayısal satır yok`);
    for (const [row, v] of Object.entries(vals)) {
      const r = rows.get(row);
      assert.ok(r, `${name}: tabloda "${row}" satırı yok`);
      const w = labNumber(r[2]);
      assert.ok(w, `${name} / ${row}: "${r[2]}" sayı değil`);
      const tol = TOL[`${name} | ${row}`] ?? 0.03;
      assert.ok(Math.abs(w.v - v) <= tol * Math.abs(v) + 1e-12, `${name} / ${row}: föyde ${w.v}, ölçülen ${v}`);
      rows.delete(row);
    }
    // sayı yazılmış her Simülasyon hücresi denetlenmiş olmalı
    for (const [row, r] of rows) assert.equal(labNumber(r[2]), null, `${name}: "${row}" satırı ölçülmüyor`);
  });
}

test('prj-c: kuram ve simülasyon sütunları aynı birimde, okunabilir', () => {
  for (const [name, lab] of Object.entries(LABS)) {
    assert.ok(NAMES.includes(name), `bilinmeyen proje: ${name}`);
    for (const [row, th, sim] of lab.expected.slice(1)) {
      const a = labNumber(th);
      if (!a || !labNumber(sim)) continue;
      const e = labError(th, sim);
      if (a.v !== 0) assert.ok(e !== null, `${name} / ${row}: birimler farklı (${th} ↔ ${sim})`);
      if (process.env.FARK && Math.abs(e) > 5) console.log(`fark %${e.toFixed(1)}: ${name} / ${row}: ${th} ↔ ${sim}`);
    }
  }
});
