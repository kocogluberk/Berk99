// Föy partisi prj-d: "Simülasyon" sütunundaki her sayı devre yeniden çalıştırılarak ölçülür.
// Ölçülenleri görmek için: OLC=1 node --test tests/labs-prj-d.test.js ; tek föy için: FOY='Mors' OLC=1 …
import { test } from 'node:test';
import assert from 'node:assert/strict';
import LABS from '../src/labs/prj-d.js';
import { labNumber, labError } from '../src/labs/num.js';
import { PROJECTS } from '../src/projects.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { request, listServers, panelPublish } from '../src/mcu/wifi.js';

function kit(name) {
  const c = PROJECTS.find((q) => q.name === name).build();
  const sim = new Simulation(c);
  sim.advance(1e-4); // sim.result dolsun
  const by = (label) => c.components.find((x) => x.label === label) ?? assert.fail(`${name}: ${label} yok`);
  const board = c.components.find((x) => getPart(x.type).board);
  const k = { c, sim, by, board };
  /** Bir adım; zamana bağlı parçası olmayan devrede sim.time ilerlemez, false döner */
  const adim = (dt) => {
    const t0 = sim.time;
    sim.advance(dt);
    return sim.time > t0;
  };
  k.run = (s) => {
    const t1 = sim.time + s - 1e-9;
    while (sim.time < t1 && adim(Math.min(1 / 60, t1 - sim.time)));
    return k;
  };
  k.rep = (l) => sim.result.comp.get(by(l).id);
  k.I = (l) => Math.abs(k.rep(l).I);
  k.V = (l) => Math.abs(k.rep(l).V);
  k.P = (l) => Math.abs(k.rep(l).P);
  k.v = (l, t) => sim.terminalVoltage(by(l), t);
  k.set = (l, props) => {
    Object.assign(by(l).props, props);
    sim.changed();
    return k;
  };
  k.st = () => sim.states.get(board.id);
  k.pin = (g) => k.rep(board.label).pins.get(g);
  k.serial = () => k.st().serial.map(String);
  k.send = (text) => (k.st().rt.rxSet ? k.st().rt.rxSet(text) : k.st().rx.push(...text));
  /** s saniye boyunca [zaman, f()] örnekleri */
  k.trace = (s, f, dt = 1e-3) => {
    const out = [];
    for (const t1 = sim.time + s; sim.time < t1 && adim(dt); ) out.push([sim.time, f()]);
    return out;
  };
  /** Koşul sağlanana kadar geçen süre */
  k.until = (f, max = 60, dt = 1e-3) => {
    const t0 = sim.time;
    while (!f()) {
      assert.ok(sim.time - t0 < max && adim(dt), `${name}: koşul ${max} s içinde sağlanmadı`);
    }
    return sim.time - t0;
  };
  k.press = (l, s = 0.1) => {
    k.set(l, { pressed: true }).run(s);
    return k.set(l, { pressed: false });
  };
  k.max = (s, f, dt) => Math.max(...vals(k.trace(s, f, dt)));
  k.min = (s, f, dt) => Math.min(...vals(k.trace(s, f, dt)));
  k.mean = (s, f, dt) => mean(vals(k.trace(s, f, dt)));
  k.rms = (l, s = 0.2) => Math.sqrt(k.mean(s, () => k.rep(l).I ** 2, 2e-4));
  return k;
}
const vals = (tr) => tr.map((x) => x[1]);
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const pp = (tr) => Math.max(...vals(tr)) - Math.min(...vals(tr));
/** Yükselen kenar anları (%60/%40 histerezis) */
function rises(tr) {
  const x = vals(tr);
  const [lo, hi] = [Math.min(...x), Math.max(...x)];
  let on = x[0] > lo + 0.6 * (hi - lo);
  const out = [];
  for (const [t, v] of tr) {
    if (!on && v >= lo + 0.6 * (hi - lo)) out.push(t);
    on = on ? v > lo + 0.4 * (hi - lo) : v >= lo + 0.6 * (hi - lo);
  }
  return out;
}
const period = (tr) => {
  const e = rises(tr);
  return (e.at(-1) - e[0]) / (e.length - 1);
};
const duty = (tr) => (100 * vals(tr).filter((v) => v > (Math.max(...vals(tr)) + Math.min(...vals(tr))) / 2).length) / tr.length;

/** Kuramdan %5'ten çok sapan satırlar; nedeni föyün kuram maddesinde ya da sorusunda anlatılır. */
const FARK = {
  'Gecikmeli kapanan merdiven lambası': ['Sönmenin başlaması (LED akımı %90)'],
  'UJT ile testere dişi osilatör': ['Periyot (C1 = 10 µF)'],
  'UJT gevşemeli osilatör (2N2646)': ['Sonraki periyotlar'],
};

const merdiven = (k) => {
  k.press('BTN1', 0.5);
  return k;
};
const suzgec = (f) => (k) => {
  k.set('FG1', { freq: f }).run(0.3);
  const n = f >= 500 ? 1e-5 : 1e-4;
  return pp(k.trace(4 / f, () => k.v('OSC1', 1), n)) / pp(k.trace(4 / f, () => k.v('OSC1', 0), n));
};
const schmitt = (from, to, hit) => (k) => {
  k.set('LDR1', { lux: to > from ? 0 : 300 }).run(0.1);
  const d = to > from ? 0.05 : -0.05;
  for (let lux = from; d > 0 ? lux < to : lux > to; lux += d) {
    k.set('LDR1', { lux }).run(0.05);
    if (hit(k.I('LED1'))) return lux;
  }
  return NaN;
};
const bobin = (k) => {
  k.set('S1', { closed: true }).run(0.6);
  return k;
};

/** Ölçümler: SI biriminde (A, V, s, Hz…); % satırları yüzde olarak. Dizi: [ölçüm, bağıl pay]. */
const OLC = {
  'Gecikmeli kapanan merdiven lambası': {
    'LED1 akımı (buton basılı)': (k) => k.set('BTN1', { pressed: true }).run(0.5).I('LED1'),
    'C1 gerilimi (dolu)': (k) => k.set('BTN1', { pressed: true }).run(0.5).v('C1', 0),
    'C1 gerilimi (bıraktıktan 4,7 s sonra)': (k) => merdiven(k).run(4.7).v('C1', 0),
    'Sönmenin başlaması (LED akımı %90)': (k) => {
      const I0 = k.set('BTN1', { pressed: true }).run(0.5).I('LED1');
      k.set('BTN1', { pressed: false });
      return k.until(() => k.I('LED1') < 0.9 * I0, 20, 1 / 60);
    },
  },
  'İki transistörlü flaşör (astable multivibratör)': {
    'Periyot T': (k) => period(k.run(3).trace(6.5, () => k.I('LED1'), 2e-3)),
    'LED1 en büyük akımı': (k) => k.run(3).max(1.5, () => k.I('LED1')),
    'Q1 bazının en düşük gerilimi': (k) => k.run(3).min(1.5, () => k.v('Q1', 1)),
    'Periyot (C1 = C2 = 47 µF)': (k) => {
      k.set('C1', { capacitance: 47 }).set('C2', { capacitance: 47 }).run(4);
      return period(k.trace(9, () => k.I('LED1'), 2e-3));
    },
  },
  'Karanlıkta yanan lamba (LDR + transistör)': {
    'Bölücü gerilimi (300 lx)': (k) => k.run(0.1).v('LDR1', 0),
    'LED akımı (10 lx)': (k) => k.set('LDR1', { lux: 10 }).run(0.1).I('LED1'),
    'LED’in yarı parlaklıkta olduğu ışık': (k) => {
      let lux = 100;
      while (k.set('LDR1', { lux }).run(0.05).I('LED1') < 6.2e-3) lux -= 0.5;
      return lux;
    },
  },
  'Dokunmatik anahtar (Darlington)': {
    'R1 akımı (baz akımı)': (k) => k.set('BTN1', { pressed: true }).run(0.2).I('R1'),
    'LED akımı (R1 = 1 MΩ)': (k) => k.set('BTN1', { pressed: true }).run(0.2).I('LED1'),
    'LED akımı (R1 = 100 kΩ, doyum)': (k) => k.set('BTN1', { pressed: true }).set('R1', { resistance: 1e5 }).run(0.2).I('LED1'),
  },
  'Sıcaklık alarmı (NTC + LM358)': {
    'IN1+ gerilimi (25 °C)': (k) => k.set('TH1', { temperature: 25 }).run(0.1).v('U1', 2),
    'IN1− eşik gerilimi': (k) => k.run(0.1).v('U1', 1),
    'Alarm sıcaklığı': (k) => {
      let temperature = 33;
      while (k.set('TH1', { temperature }).run(0.05).I('BZ1') < 0.01) temperature += 0.05;
      return temperature;
    },
    'LED akımı (alarmda)': (k) => k.set('TH1', { temperature: 40 }).run(0.1).I('LED1'),
    'Buzzer akımı (alarmda)': (k) => k.set('TH1', { temperature: 40 }).run(0.1).I('BZ1'),
  },
  '555 ile motor hız kontrolü (PWM)': {
    'Periyot (POT1 %50)': (k) => period(k.run(1.5).trace(3.2, () => k.I('M1'))),
    'Doluluk (POT1 %20)': (k) => dolu(k.set('POT1', { position: 20 }).run(1.5), 'M1'),
    'Doluluk (POT1 %80)': (k) => dolu(k.set('POT1', { position: 80 }).run(1.5), 'M1'),
    'Motorun iletim akımı': (k) => k.run(1.5).max(0.8, () => k.I('M1')),
  },
  'Koşan ışık (555 + CD4017)': {
    'Saat periyodu': (k) => period(k.run(1.5).trace(3.5, () => k.v('U1', 2))),
    'Bir tur süresi': (k) => period(k.run(1.5).trace(7.5, () => k.I('LED1'))),
    'LED1 (kırmızı) akımı': (k) => k.run(1).max(3.4, () => k.I('LED1')),
    'LED5 (beyaz) akımı': (k) => k.run(1).max(3.4, () => k.I('LED5')),
  },
  'Ayarlı güç kaynağı (LM317)': {
    'Çıkış (POT1 %0)': (k) => k.set('POT1', { position: 0 }).run(0.5).V('VM1'),
    'Çıkış (POT1 %20)': (k) => k.set('POT1', { position: 20 }).run(0.5).V('VM1'),
    'Çıkış (POT1 %40)': (k) => k.set('POT1', { position: 40 }).run(0.5).V('VM1'),
    'Çıkış (POT1 %100, sınırda)': (k) => k.set('POT1', { position: 100 }).run(0.5).V('VM1'),
  },
  'Su seviyesi uyarıcı (şamandıra)': {
    'R1 akımı': (k) => k.set('S1', { magnet: true }).run(0.2).I('R1'),
    'Buzzer akımı': (k) => k.set('S1', { magnet: true }).run(0.2).I('BZ1'),
    'LED akımı': (k) => k.set('S1', { magnet: true }).run(0.2).I('LED1'),
    'Q1 kollektör akımı': (k) => k.set('S1', { magnet: true }).run(0.2).I('Q1'),
  },
  'UJT ile testere dişi osilatör': {
    'Tepe gerilimi V_P': (k) => k.run(0.5).max(0.8, () => k.v('C1', 0), 5e-4),
    'B2–B1 gerilimi (dolarken)': (k) => {
      k.run(1).until(() => k.v('C1', 0) > 4 && k.v('C1', 0) < 6);
      return k.v('Q1', 2) - k.v('Q1', 1);
    },
    'Periyot (C1 = 10 µF)': (k) => period(k.run(1).trace(1.6, () => k.v('C1', 0), 5e-4)),
    'Periyot (C1 = 22 µF)': (k) => period(k.set('C1', { capacitance: 22 }).run(1).trace(3.3, () => k.v('C1', 0), 5e-4)),
  },
  'Transistörlü seri regülatör (zener + BD139)': {
    'Çıkış gerilimi (220 Ω yük)': (k) => k.run(0.5).V('VM1'),
    'Zener akımı (220 Ω yük)': (k) => k.run(0.5).I('DZ1'),
    'Çıkış gerilimi (47 Ω yük)': (k) => k.set('R2', { resistance: 47, ratedPower: 2 }).run(0.5).V('VM1'),
    'Q1 kayıp gücü (220 Ω yük)': (k) => k.run(0.5).P('Q1'),
  },
  'Histerezisli alacakaranlık anahtarı (Schmitt)': {
    'Eşik (LED sönükken)': (k) => k.run(0.2).v('U1', 2),
    'Eşik (LED yanıkken)': (k) => k.set('LDR1', { lux: 0 }).run(0.2).v('U1', 2),
    'LED’in yandığı ışık': schmitt(10, 7, (I) => I > 1e-3),
    'LED’in söndüğü ışık': schmitt(9.5, 13, (I) => I < 1e-3),
    'LED akımı': (k) => k.set('LDR1', { lux: 0 }).run(0.2).I('LED1'),
  },
  'Pencere karşılaştırıcı (LM393)': {
    'Alt eşik': (k) => Math.min(k.run(0.1).v('R1', 1), k.v('R2', 1)),
    'Üst eşik': (k) => Math.max(k.run(0.1).v('R1', 1), k.v('R2', 1)),
    'LED akımı (pencere içinde)': (k) => k.set('POT1', { position: 50 }).run(0.1).I('LED1'),
    'Ortak çıkış gerilimi (pencere dışında)': (k) => k.set('POT1', { position: 20 }).run(0.1).v('U1', 0),
  },
  'Aktif alçak geçiren süzgeç (TL072)': {
    'Kazanç (50 Hz)': suzgec(50),
    'Kazanç (159 Hz)': suzgec(159),
    'Kazanç (1000 Hz)': suzgec(1000),
    'En büyük çıkış tepe değeri': (k) => k.set('FG1', { freq: 50, amplitude: 12 }).run(0.3).max(0.04, () => k.v('OSC1', 1), 1e-4),
  },
  'Bobinin geri tepmesi: anahtar açılınca çakan LED': {
    'Kararlı bobin akımı': (k) => bobin(k).I('A1'),
    'Akımın kurulma zaman sabiti': (k) => {
      k.set('S1', { closed: false }).run(0.5);
      k.set('S1', { closed: true });
      return k.until(() => k.I('A1') > 0.632 * (5 / 221), 1, 2e-4);
    },
    'LED’in yanma süresi': (k) => {
      bobin(k).set('S1', { closed: false }).sim.advance(1e-3);
      return k.until(() => k.I('LED1') < 2e-4, 1, 5e-4);
    },
    'Bobin ucundaki en düşük gerilim': (k) => bobin(k).set('S1', { closed: false }).min(0.02, () => k.v('L1', 0), 1e-4),
  },
  'Datasheet’e göre röle sürücü (BC547 + 1N4148)': {
    'Bobin (kollektör) akımı': (k) => k.set('S1', { closed: true }).run(0.2).I('A1'),
    'Baz akımı': (k) => k.set('S1', { closed: true }).run(0.2).I('R1'),
    'Lamba akımı': (k) => k.set('S1', { closed: true }).run(0.2).I('L1'),
    'Bobin akımı (R1 = 47 kΩ)': (k) => k.set('R1', { resistance: 47e3 }).set('S1', { closed: true }).run(0.2).I('A1'),
  },
  'RGB renk karıştırıcı': {
    'POT1 orta ucu (%80)': (k) => k.run(0.5).v('POT1', 1),
    'Seri monitörde R (POT1 %80)': (k) => sayi(k.run(0.5), /R=(\d+)/),
    'Kırmızı ortalama akımı (%80)': (k) => k.run(0.5).I('R1'),
    'Mavi ortalama akımı (POT3 %20)': (k) => k.run(0.5).I('R3'),
  },
  'Reaksiyon süresi oyunu': {
    'LED akımı': (k) => (k.until(() => k.I('LED1') > 5e-3), k.I('LED1')),
    'Tepki süresi (LED’den 250 ms sonra basınca)': (k) => {
      k.until(() => k.I('LED1') > 5e-3);
      k.run(0.25).press('BTN1');
      return sayi(k, /Tepki suresi: (\d+)/) / 1e3;
    },
    '“Cok yavas!” yazısına kadar geçen süre': (k) => {
      k.until(() => k.I('LED1') > 5e-3);
      return k.until(() => /Cok yavas/.test(k.serial().at(-1)), 5);
    },
  },
  'Elektronik zar': {
    'Yuvarlanma süresi': (k) => {
      k.run(0.2).set('BTN1', { pressed: true });
      return k.until(() => /Zar: /.test(k.serial().at(-1)));
    },
    'Bir LED’in akımı': (k) => k.run(0.2).I('LED4'),
    '6 atılınca LED’lerin toplam akımı': (k) => zar(k, 6).reduce((s, x) => s + x, 0),
    '5 atılınca yanan LED': (k) => zar(k, 5).filter((x) => x > 5e-3).length,
  },
  'Termometre (LM35 + LCD)': {
    'Vout gerilimi (24 °C)': (k) => k.run(0.2).v('U1', 1),
    'Seri monitördeki sıcaklık (24 °C)': (k) => sayi(k.run(0.2), /Sicaklik: ([\d.]+)/),
    'Seri monitördeki sıcaklık (100 °C)': (k) => sayi(k.set('U1', { temperature: 100 }).run(1.2), /Sicaklik: ([\d.]+)/),
    'Okumanın en küçük adımı': (k) => {
      const okunan = new Set();
      for (let temperature = 24; temperature < 25; temperature += 0.1) okunan.add(sayi(k.set('U1', { temperature }).run(1.1), /Sicaklik: ([\d.]+)/));
      const x = [...okunan].sort((a, b) => a - b);
      return (x.at(-1) - x[0]) / (x.length - 1);
    },
  },
  'Otomatik bitki sulama': {
    'AO gerilimi (nem %30)': (k) => k.run(0.2).v('SM1', 2),
    'Seri monitördeki nem (%30)': (k) => sayi(k.run(0.2), /Nem: %(\d+)/),
    'Pompa akımı': (k) => k.run(0.7).I('M1'),
    'Pompanın durduğu nem': (k) => {
      let moisture = 50;
      while (k.set('SM1', { moisture }).run(1).I('M1') > 0.1) moisture++;
      return moisture;
    },
    'Pompanın yeniden çalıştığı nem': (k) => {
      let moisture = 60;
      while (k.set('SM1', { moisture }).run(1).I('M1') < 0.1 || moisture === 60) moisture = moisture === 60 ? 45 : moisture - 1;
      return moisture;
    },
  },
  'Akıllı fan (DHT11 + MOSFET)': {
    'PWM değeri (30 °C)': (k) => sayi(k.run(2.2), /Fan: (\d+)/),
    'Fanın ortalama gerilimi (30 °C)': (k) => k.run(2.2).V('FAN1'),
    'Fanın ortalama akımı (30 °C)': (k) => k.run(2.2).I('FAN1'),
    'Fan akımı (35 °C, tam hız)': (k) => k.set('DHT1', { temperature: 35 }).run(2.2).I('FAN1'),
  },
  'Kronometre (TM1637)': {
    'Ekrandaki süre (10,00 s sonra durdurunca)': (k) => {
      k.run(0.3).press('BTN1').run(9.9);
      k.press('BTN1').run(0.1);
      return hane(k) / 100;
    },
    'Ekranın bir saniyede yenilenmesi': (k) => {
      const x = vals(k.run(0.3).press('BTN1').trace(1, () => hane(k)));
      return x.filter((v, i) => i && v !== x[i - 1]).length;
    },
  },
  'Işık takip eden servo': {
    'A0 gerilimi (400 lx)': (k) => k.run(0.1).v('R1', 0),
    'A1 gerilimi (20 lx)': (k) => k.run(0.1).v('R2', 0),
    'Seri monitörde Sol': (k) => sayi(k.run(0.1), /Sol: (\d+)/),
    '90°’den 180°’ye dönüş süresi': (k) => k.until(() => /Aci: 180/.test(k.serial().at(-1))),
  },
  'Simon hafıza oyunu': {
    'Bir öğenin yanma süresi': (k) => (k.until(() => k.I('LED1') > 5e-3), k.until(() => k.I('LED1') < 1e-3)),
    'Kırmızı LED’in notası': (k) => (k.until(() => k.I('LED1') > 5e-3), k.pin(6).tone),
    'Kırmızı LED akımı': (k) => (k.until(() => k.I('LED1') > 5e-3), k.I('LED1')),
    'Hiç basılmayınca oyunun bitmesi (LED söndükten sonra)': (k) => {
      k.until(() => k.I('LED1') > 5e-3);
      k.until(() => k.I('LED1') < 1e-3);
      return k.until(() => /Oyun bitti/.test(k.serial().at(-1)), 6);
    },
  },
  'Mors kodu çalıcı': {
    'Nokta süresi': (k) => mors(k, 'E'),
    'Çizgi süresi': (k) => mors(k, 'T'),
    'SOS’un toplam süresi': (k) => {
      k.run(0.2).send('SOS\n');
      k.until(() => k.serial().some((x) => /Caliniyor/.test(x)));
      return k.until(() => k.serial().at(-1) === 'Bitti');
    },
    'Ton frekansı': (k) => (mors(k, 'E', true), k.pin(8).tone),
    'LED akımı': (k) => (mors(k, 'E', true), k.I('LED1')),
  },
  'Otopark bariyeri (HC-SR04 + servo)': {
    'Bariyerin açıldığı ilk mesafe': (k) => {
      let distance = 20;
      while (k.set('US1', { distance }).run(0.4).rep('SV1').angle < 45) distance--;
      return distance;
    },
    'Bariyerin açık açısı': (k) => k.set('US1', { distance: 10 }).run(1).rep('SV1').angle,
    'Araç gidince kapanma süresi': (k) => {
      k.set('US1', { distance: 10 }).run(0.5).set('US1', { distance: 60 });
      return k.until(() => /kapandi/.test(k.serial().at(-1)), 5);
    },
    'Yeşil LED akımı': (k) => k.set('US1', { distance: 10 }).run(0.5).I('LED1'),
    'Kırmızı LED akımı': (k) => k.run(0.5).I('LED2'),
  },
  'Sayı tahmin oyunu (seri port)': {
    'En çok deneme (ikili arama)': (k) => Math.max(...tahmin(k, 40)),
    'Ortalama deneme (40 oyun)': (k) => mean(tahmin(k, 40)),
    'Tutulan sayı 1 iken deneme': (k) => tahmin(k, 1)[0],
  },
  'İki oyunculu refleks yarışı': {
    'Beyaz LED akımı': (k) => (k.until(() => k.I('LED1') > 3e-3), k.I('LED1')),
    'Kazananın LED akımı (oyuncu 1, kırmızı)': (k) => (k.until(() => k.I('LED1') > 3e-3), k.press('BTN1').I('LED2')),
    'Kazanan LED’in yanma süresi': (k) => {
      k.until(() => k.I('LED1') > 3e-3);
      k.set('BTN1', { pressed: true });
      k.until(() => k.I('LED2') > 3e-3);
      k.set('BTN1', { pressed: false });
      return k.until(() => k.I('LED2') < 1e-3);
    },
  },
  'Işıklı theremin (LDR + buzzer)': {
    'A0 gerilimi (300 lx)': (k) => k.run(0.2).v('R1', 0),
    'Frekans (300 lx)': (k) => k.run(0.2).pin(8).tone,
    'Frekans (50 lx)': (k) => k.set('LDR1', { lux: 50 }).run(0.2).pin(8).tone,
    'Frekans (10 lx)': (k) => k.set('LDR1', { lux: 10 }).run(0.2).pin(8).tone,
  },
  'Akıllı sera (DHT11 + LDR + röle)': {
    'Fanın açıldığı sıcaklık': (k) => {
      let temperature = 24;
      while (k.set('DHT1', { temperature }).run(2.2).I('FAN1') < 0.01) temperature++;
      return temperature;
    },
    'Fanın kapandığı sıcaklık': (k) => {
      let temperature = 30;
      while (k.set('DHT1', { temperature }).run(2.2).I('FAN1') > 0.01) temperature--;
      return temperature;
    },
    'Fan akımı': (k) => k.run(1.2).I('FAN1'),
    'LED’in yandığı ışık': (k) => {
      let lux = 6.5;
      while (k.set('LDR1', { lux }).run(1.1).I('LED1') < 1e-3) lux -= 0.05;
      return lux;
    },
  },
  'Histerezisli akvaryum ısıtıcısı (LM35 + röle)': {
    'Isıtıcı akımı': (k) => k.run(0.6).I('Isıtıcı'),
    'Isıtıcı gücü': (k) => k.run(0.6).P('Isıtıcı'),
    'Isıtıcının kapandığı sıcaklık': (k) => {
      let temperature = 22;
      while (k.set('U1', { temperature }).run(0.6).I('Isıtıcı') > 0.1) temperature++;
      return temperature;
    },
    'Isıtıcının yeniden açıldığı sıcaklık': (k) => {
      let temperature = 28;
      while (k.set('U1', { temperature }).run(0.6).I('Isıtıcı') < 0.1) temperature--;
      return temperature;
    },
  },
  'ESP32 dokunmatik lamba': {
    'SIG gerilimi (dokunurken)': (k) => k.set('TCH1', { touched: true }).run(0.1).v('TCH1', 2),
    'LED akımı': (k) => k.run(0.1).set('TCH1', { touched: true }).run(0.1).I('LED1'),
    'Tepki gecikmesi (en çok)': (k) => {
      let en = 0;
      for (let i = 0; i < 25; i++) {
        const once = k.run(0.1 + i * 0.0013).I('LED1') > 1e-3;
        k.set('TCH1', { touched: true });
        en = Math.max(en, k.until(() => k.I('LED1') > 1e-3 !== once, 1, 5e-4));
        k.run(0.05).set('TCH1', { touched: false });
      }
      return en;
    },
  },
  'ESP32 nefes alan LED': {
    'Bir nefesin süresi': (k) => period(k.trace(5, () => k.I('LED1'))),
    'En büyük LED akımı': (k) => k.max(1.6, () => k.I('LED1')),
    'Ortalama LED akımı': (k) => k.mean(3.12, () => k.I('LED1')),
  },
  'ESP32 RFID yoklama': {
    'Yeşil LED’in yanma süresi': (k) => (kart(k), k.until(() => k.I('LED1') < 1e-3)),
    'Yeşil LED akımı': (k) => (kart(k), k.I('LED1')),
  },
  'ESP32 web sunucuyla LED': {
    'Bağlantı süresi': (k) => k.until(() => listServers(k.sim).length, 5),
    'HTTP yanıt kodu (/ac)': async (k) => (await http(k, '/ac')).code,
    'LED akımı (/ac sonrası)': async (k) => (await http(k, '/ac'), k.run(0.1).I('LED1')),
  },
  'ESP32 web termometre (DHT11)': {
    'Sayfanın hazır olması': (k) => k.until(() => listServers(k.sim).length, 5),
    '/veri yanıtındaki sıcaklık': async (k) => JSON.parse((await http(k, '/veri')).body).t,
    '/veri yanıtındaki nem': async (k) => JSON.parse((await http(k, '/veri')).body).h,
    'Sıcaklık 31 °C yapılınca /veri': async (k) => JSON.parse((await http(k.set('DHT1', { temperature: 31 }).run(3), '/veri')).body).t,
  },
  'ESP32 MQTT ile uzaktan kontrol': {
    'Mavi LED akımı': (k) => mqttAc(k).I('LED1'),
    'Kırmızı LED akımı (renk değişince)': (k) => mqttAc(k.set('LED1', { color: 'red' })).I('LED1'),
    'Üç basışta ev/buton mesajı': (k) => {
      const say = () => k.sim.wifi.broker.log.filter((m) => m.topic === 'ev/buton').length;
      k.run(2);
      const once = say();
      for (let i = 0; i < 3; i++) k.press('BTN1').run(0.1);
      return say() - once;
    },
    'Aracıya bağlanma anı': [(k) => k.until(() => /tamam/.test(k.serial().join()), 5), 0.05],
  },
  'Pico hava istasyonu (OLED)': {
    'Çubuğun boyu (22 °C)': (k) => cubuk(k),
    'Çubuğun boyu (35 °C)': (k) => cubuk(k.set('DHT1', { temperature: 35 })),
    'OLED akımı': (k) => k.run(1.2).I('OLED1'),
  },
  'Pico NeoPixel seviye göstergesi': {
    'Orta uç gerilimi (%60)': (k) => k.run(0.3).v('POT1', 1),
    'Yanan LED (%60)': (k) => sayi(k.run(0.3), /Seviye: (\d)/),
    'Halka akımı (%60)': (k) => k.run(0.5).I('NP1'),
    'Halka akımı (%100)': (k) => k.set('POT1', { position: 100 }).run(0.5).I('NP1'),
    'İlk LED’in yandığı konum': (k) => {
      let position = 5;
      while (sayi(k.set('POT1', { position }).run(0.5), /Seviye: (\d)/) < 1) position++;
      return position;
    },
  },
  'Pico step motor': {
    'Dönüş açısı (512 yarım adım)': (k) => k.max(1.4, () => k.rep('STP1').angle),
    'Ileri ile Geri arasındaki süre': (k) => {
      k.until(() => k.serial().at(-1) === 'Ileri');
      return k.until(() => k.serial().at(-1) === 'Geri');
    },
    'En büyük akım (iki bobin)': (k) => k.run(0.1).max(0.05, () => k.I('STP1')),
    'En küçük akım (tek bobin)': (k) => k.run(0.1).min(0.05, () => k.I('STP1')),
  },
  'ESP32 hava istasyonu (BME280)': {
    'Seri monitördeki sıcaklık': (k) => sayi(k.run(0.5), /Sicaklik: ([\d.]+)/),
    'Seri monitördeki nem': (k) => sayi(k.run(0.5), /Nem: %(\d+)/),
    'Seri monitördeki basınç': (k) => sayi(k.run(0.5), /Basinc: (\d+)/),
    'İki ölçüm arasındaki süre': (k) => satirArasi(k, 'Sicaklik'),
  },
  'ESP32 su sıcaklığı (DS18B20)': {
    'Okunan sıcaklık': (k) => sayi(k.run(1), /Su: (-?[\d.]+)/),
    'İki ölçüm arasındaki süre': (k) => satirArasi(k, 'Su:'),
    'LED’in yandığı ilk sıcaklık (0,5 °C adımla)': (k) => {
      let temp = 29;
      while (k.set('TS1', { temp }).run(3.6).I('LED1') < 1e-3) temp += 0.5;
      return temp;
    },
    'LED akımı': (k) => k.set('TS1', { temp: 35 }).run(1.5).I('LED1'),
    'Çekme direnci sökülünce okunan': (k) => {
      k.c.removeComponent(k.by('R1').id);
      k.sim.changed();
      return sayi(k.run(3.6), /Su: (-?[\d.]+)/);
    },
  },
  'ESP32 potansiyometreyle servo': {
    'Orta uç gerilimi (%50)': (k) => k.run(0.3).v('POT1', 1),
    'ADC (POT1 %50)': (k) => sayi(k.run(0.3), /ADC: (\d+)/),
    'Servo açısı (POT1 %50)': (k) => k.run(1.2).rep('SV1').angle,
    'Servo açısı (POT1 %25)': (k) => k.set('POT1', { position: 25 }).run(1.2).rep('SV1').angle,
    'Servo açısı (POT1 %100)': (k) => k.set('POT1', { position: 100 }).run(1.2).rep('SV1').angle,
  },
  'Pico kesmeyle buton sayacı (IRQ)': {
    'Yedi basıştan sonra sayaç': (k) => {
      k.run(0.2);
      for (let i = 0; i < 7; i++) k.press('BTN1').run(0.1);
      return sayi(k, /Basis: (\d+)/);
    },
    '5 Hz kare dalgada 4 saniyedeki artış': (k) => uretec(k, 5),
    'LED akımı': (k) => k.run(0.2).press('BTN1').run(0.1).I('LED1'),
  },
  'Pico PWM ile melodi': {
    'İlk notanın frekansı (Do)': (k) => k.run(0.1).pin(16).tone,
    'İki nota arasındaki süre': (k) => satirArasi(k, 'Nota'),
    'Bir turun süresi': (k) => {
      k.until(() => k.serial().length === 1);
      return k.until(() => k.serial().length === 15, 8);
    },
    'Buzzer ortalama akımı (nota çalarken)': (k) => k.run(0.1).I('BZ1'),
  },
  'Tristörlü kapı alarmı (mandallı)': {
    'Buzzer akımı (alarmda)': (k) => k.press('S2').run(0.2).I('BZ1'),
    'R1 akımı (S2 basılı)': (k) => k.set('S2', { pressed: true }).run(0.1).I('R1'),
    'Tristörün üzerindeki gerilim': (k) => k.press('S2').run(0.2).V('Q1'),
  },
  'TL431 hassas 5 V referans': {
    'Çıkış gerilimi (12 V giriş)': (k) => k.run(0.1).V('VM1'),
    'TL431 akımı (12 V giriş)': (k) => k.run(0.1).I('U1'),
    'TL431 akımı (9 V giriş)': (k) => k.set('J1', { voltage: 9 }).run(0.1).I('U1'),
    'Çıkış gerilimi (R2 = 20 kΩ)': (k) => k.set('R2', { resistance: 20e3 }).run(0.1).V('VM1'),
    'Çıkış gerilimi (5 V giriş)': (k) => k.set('J1', { voltage: 5 }).run(0.1).V('VM1'),
  },
  'Karanlık algılayıcı (LM393 + LDR modülü)': {
    'S gerilimi (2 lx)': (k) => k.run(0.1).v('LDR1', 0),
    'Eşik gerilimi (POT1 %50)': (k) => k.run(0.1).v('POT1', 1),
    'LED akımı': (k) => k.run(0.1).I('LED1'),
    'LED’in yandığı ışık (POT1 %50)': (k) => kararma(k, 50, 12),
    'LED’in yandığı ışık (POT1 %30)': (k) => kararma(k, 30, 4),
  },
  'Schmitt NAND flaşör (CD4093)': {
    Periyot: (k) => period(k.run(2).trace(8.5, () => k.v('U1', 2), 2e-3)),
    Doluluk: (k) => {
      const tr = k.run(2).trace(6, () => k.v('U1', 2), 2e-3);
      const [a, b] = rises(tr);
      return duty(tr.filter(([t]) => t >= a && t < b));
    },
    'C1’in en yüksek gerilimi': (k) => k.run(2).max(3, () => k.v('C1', 0), 2e-3),
    'C1’in en düşük gerilimi': (k) => k.run(2).min(3, () => k.v('C1', 0), 2e-3),
    'LED akımı': (k) => k.run(2).max(3, () => k.I('LED1'), 2e-3),
  },
  'Ses yükselteci (LM386)': {
    'OUT tepe genliği (200 Hz)': (k) => pp(k.run(3).trace(0.02, () => k.v('U1', 4), 5e-5)) / 2,
    'Hoparlör tepe genliği (200 Hz)': (k) => pp(k.run(3).trace(0.02, () => k.v('SP1', 0), 5e-5)) / 2,
    'Hoparlör tepe genliği (50 Hz)': (k) => pp(k.set('FG1', { freq: 50 }).run(3).trace(0.04, () => k.v('SP1', 0), 1e-4)) / 2,
    'OUT doğru gerilimi': (k) => k.run(3).mean(0.02, () => k.v('U1', 4), 5e-5),
    'Kırpılma sınırı (0,3 V girişte OUT tepe)': (k) => pp(k.run(1).set('FG1', { amplitude: 0.3 }).run(2).trace(0.02, () => k.v('U1', 4), 5e-5)) / 2,
  },
  'Kontaktörle motor yol verme (start/stop + termik)': {
    'Yük akımı (etkin)': (k) => k.run(0.1).press('BTN1').run(0.3).rms('LA1'),
    'Bobin akımı (etkin)': (k) => k.run(0.1).press('BTN1').run(0.3).rms('K1'),
    'İki lambayla yük akımı (etkin)': (k) => ikinciLamba(k).run(0.1).press('BTN1').run(0.3).rms('F2'),
    'İki lambayla termiğin atma süresi': (k) => ikinciLamba(k).run(0.1).press('BTN1').until(() => k.by('F2').props.tripped, 200, 0.05),
  },
  'Kaçak akım rölesi testi (MCB + RCD)': {
    'Lamba akımı (etkin)': (k) => k.run(0.3).rms('LA1'),
    'Kaçak akım (6,8 kΩ, 300 mA RCD ile sürekli)': (k) => k.set('Q1', { sens: 0.3 }).set('BTN1', { pressed: true }).run(0.2).rms('R1'),
    'Açma süresi (34 mA)': [(k) => (k.run(0.2).set('BTN1', { pressed: true }), k.until(() => !k.by('Q1').props.closed, 1, 1e-3)), 0.05],
    'Kaçak akım (22 kΩ)': (k) => k.set('R1', { resistance: 22e3 }).set('BTN1', { pressed: true }).run(0.5).rms('R1'),
  },
  'Gecikmeli lamba (zaman rölesi)': {
    'Lambanın yanma anı (hazır ayar)': (k) => k.until(() => k.I('LA1') > 0.02, 8),
    'Lambanın yanma anı (5 s ayarı)': (k) => k.set('KT1', { delay: 5 }).until(() => k.I('LA1') > 0.02, 8),
    'Lamba akımı (etkin)': (k) => k.run(3.5).rms('LA1'),
  },
  'Optokuplörle yalıtılmış anahtarlama (4N35)': {
    'Giriş akımı I_F': (k) => k.set('BTN1', { pressed: true }).run(0.1).I('R1'),
    'LED akımı': (k) => k.set('BTN1', { pressed: true }).run(0.1).I('LED1'),
    'V_CE (doyum)': (k) => k.set('BTN1', { pressed: true }).run(0.1).v('U1', 4) - k.v('U1', 3),
    'Giriş akımı (R1 = 4,7 kΩ)': (k) => k.set('BTN1', { pressed: true }).set('R1', { resistance: 4700 }).run(0.1).I('R1'),
    'LED akımı (R1 = 4,7 kΩ)': (k) => k.set('BTN1', { pressed: true }).set('R1', { resistance: 4700 }).run(0.1).I('LED1'),
  },
  'UJT gevşemeli osilatör (2N2646)': {
    'İlk ateşleme anı': (k) => {
      const tr = k.trace(0.7, () => k.v('C1', 0), 5e-4);
      const i = tr.findIndex((x, j) => j && x[1] < tr[j - 1][1] - 0.2);
      return tr[i][0];
    },
    'Tepe gerilimi V_P': (k) => k.run(1).max(0.7, () => k.v('C1', 0), 5e-4),
    'Sonraki periyotlar': (k) => period(k.run(1).trace(1.5, () => k.v('C1', 0), 5e-4)),
    'Vadi gerilimi (R3 = 100 Ω)': (k) => k.run(1).min(0.7, () => k.v('C1', 0), 5e-4),
    'B1 darbesinin tepesi': (k) => k.run(1).max(0.7, () => k.v('Q1', 1), 5e-4),
  },
  'Ürünleşmiş USB-C gösterge modülü': {
    'LED akımı': (k) => k.run(0.1).I('LED1'),
    'Schottky gerilimi': (k) => k.run(0.1).V('D1'),
    'R1 gerilimi': (k) => k.run(0.1).V('R1'),
    'R1 gücü': (k) => k.run(0.1).P('R1'),
    'LED akımı (kırmızı LED)': (k) => k.set('LED1', { color: 'red' }).run(0.1).I('LED1'),
  },
};
/** Desenle başlayan iki ardışık seri satır arasındaki süre */
function satirArasi(k, bas) {
  const say = () => k.serial().filter((x) => x.startsWith(bas)).length;
  k.until(() => say() === 1);
  return k.until(() => say() === 2);
}
/** Butonun uçlarına kare dalga üreteci bağlar; 4 saniyede sayılan basış */
function uretec(k, freq) {
  const g = k.c.addComponent('funcgen', { waveform: 'square', freq, amplitude: 1.65, offset: 1.65 }, { x: 60, z: 60 }, 0);
  for (const t of [0, 1]) k.c.addWire({ id: g.id, t }, { id: k.by('BTN1').id, t });
  k.sim.changed();
  const once = sayi(k.run(0.6), /Basis: (\d+)/);
  return sayi(k.run(4), /Basis: (\d+)/) - once;
}
/** Işık azalırken LED'in ilk tam yandığı aydınlık (lx) */
function kararma(k, position, lux) {
  k.set('POT1', { position });
  while (k.set('LDR1', { lux }).run(0.05).I('LED1') < 1e-3) lux -= 0.02;
  return lux;
}
/** LA1'e paralel ikinci 100 W ampul */
function ikinciLamba(k) {
  const b = k.c.addComponent('e27bulb', { watt: 100 }, { x: 80, z: 60 }, 0);
  for (const t of [0, 1]) k.c.addWire({ id: b.id, t }, { id: k.by('LA1').id, t });
  k.sim.changed();
  return k;
}
/** n oyunu ikili aramayla oynar; oyun başına deneme sayılarını verir */
function tahmin(k, n) {
  const out = [];
  for (k.run(0.1); out.length < n; k.run(0.6)) {
    for (let lo = 1, hi = 100, son = ''; !/BILDIN/.test(son); ) {
      const m = Math.floor((lo + hi) / 2);
      k.send(`${m}\n`);
      k.run(0.03);
      son = k.serial().filter((x) => /->/.test(x)).at(-1);
      if (/BUYUK/.test(son)) lo = m + 1;
      else hi = m - 1;
      if (/BILDIN/.test(son)) out.push(Number(/Deneme: (\d+)/.exec(son)[1]));
    }
  }
  return out;
}
/** Kayıtlı kartı okutur, LED yanana kadar bekler */
function kart(k) {
  k.run(0.3).set('RFID1', { card: 'DE AD BE EF' });
  k.until(() => k.I('LED1') > 1e-3);
}
/** Kartın web sunucusuna GET isteği (sanal ağ) */
async function http(k, path) {
  k.until(() => listServers(k.sim).length, 5);
  let res = null;
  request(k.sim, { ip: listServers(k.sim)[0].ip, path }).then((r) => (res = r));
  for (let i = 0; i < 200 && !res; i++) {
    k.run(0.02);
    await Promise.resolve();
  }
  return res;
}
/** MQTT panelinden "ac" gönderir */
function mqttAc(k) {
  k.run(2);
  panelPublish(k.sim, 'ev/led', 'ac');
  return k.run(0.2);
}
/** OLED'deki dolu çubuğun genişliği (piksel) */
function cubuk(k) {
  const o = k.run(1.5).rep('OLED1').ops.filter((x) => /rect/i.test(x.op)).at(-1);
  return o.w;
}
/** Seri monitörün desene uyan son satırındaki sayı */
function sayi(k, re) {
  const m = k.serial().map((x) => re.exec(x)).filter(Boolean).at(-1);
  return m ? Number(m[1]) : NaN;
}
/** İstenen yüz gelene kadar zar atar; LED akımlarını verir */
function zar(k, yuz) {
  for (let i = 0; i < 40; i++) {
    k.run(0.5).press('BTN1').run(0.6);
    if (sayi(k, /Zar: (\d)/) === yuz) return [1, 2, 3, 4, 5, 6, 7].map((n) => k.I(`LED${n}`));
  }
  return [];
}
/** TM1637 ekranındaki dört hane tek sayı olarak */
function hane(k) {
  return Number(k.rep('DISP1').segs.map((s) => [63, 6, 91, 79, 102, 109, 125, 7, 127, 111].indexOf(s & 127)).join(''));
}
/** Metni gönderir, LED'in ilk yanışını bekler; süreyi (ya da yanarken bırakarak devreyi) verir */
function mors(k, metin, yanarken = false) {
  k.run(0.2).send(`${metin}\n`);
  k.until(() => k.I('LED1') > 5e-3);
  return yanarken ? k.sim.advance(1e-3) : k.until(() => k.I('LED1') < 1e-3);
}
/** Bir tam periyot boyunca doluluk (%) */
function dolu(k, l) {
  const tr = k.trace(2.6, () => k.I(l));
  const [a, b] = rises(tr);
  return duty(tr.filter(([t]) => t >= a && t < b));
}

for (const [ad, lab] of Object.entries(LABS)) {
  if (process.env.FOY && !ad.includes(process.env.FOY)) continue;
  test(ad, async () => {
    const satirlar = lab.expected.slice(1).filter((r) => labNumber(r[2]));
    assert.ok(satirlar.length > 0, 'sayısal ölçüm yok');
    for (const [olcum, kuram, sim] of satirlar) {
      const o = OLC[ad]?.[olcum];
      assert.ok(o, `ölçümü yazılmamış satır: ${olcum}`);
      const [f, pay] = Array.isArray(o) ? o : [o, 0.03];
      const x = await f(kit(ad));
      const y = labNumber(sim);
      const hata = labError(kuram, sim);
      if (process.env.OLC) console.log(`${ad} | ${olcum} | kuram ${kuram} | föy ${sim} | ölçülen ${x} ${y.unit}${hata != null && Math.abs(hata) > 5 ? ` | FARK %${hata.toFixed(1)}` : ''}`);
      assert.ok(Math.abs(x - y.v) <= pay * Math.abs(y.v), `${olcum}: ölçülen ${x}, föyde ${sim}`);
      if (hata != null && !FARK[ad]?.includes(olcum)) assert.ok(Math.abs(hata) <= 5, `${olcum}: kuram ${kuram}, simülasyon ${sim} (%${hata.toFixed(1)})`);
    }
    for (const n of Object.keys(OLC[ad] || {})) assert.ok(satirlar.some((r) => r[0] === n), `föyde olmayan ölçüm: ${n}`);
  });
}
