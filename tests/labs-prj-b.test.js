// Föy partisi prj-b: "Simülasyon" sütunundaki her sayısal değer devre çalıştırılıp yeniden ölçülür.
import './helpers/canvas-stub.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../src/projects.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { projectBatch } from '../src/labs/index.js';
import { runBode, cutoff } from '../src/ui/bode.js';
import { labNumber, labError } from '../src/labs/num.js';
import LABS from '../src/labs/prj-b.js';

const MINE = PROJECTS.filter((p) => projectBatch(p) === 'prj-b');

/** Projeyi kurar; süre ölçümleri sim.time ile alınır (dinamik ağda bir adım en az sim.h'dir) */
function kit(name, kod) {
  const c = MINE.find((p) => p.name === name).build();
  if (kod) for (const b of c.components) if (b.props.code) b.props.code = kod(b.props.code);
  const sim = new Simulation(c);
  const all = (type) => c.components.filter((x) => x.type === type);
  const find = (type, i = 0) => all(type)[i];
  const R = (comp) => sim.result.comp.get(comp.id) || {};
  const step = () => sim.advance(sim.h);
  const run = (s) => {
    const t = sim.time + s - 1e-9;
    if (!sim.net?.dynamic && !sim.dirty) return sim.advance(s);
    while (sim.time < t) {
      const t0 = sim.time;
      sim.advance(Math.min(1 / 60, t - sim.time));
      if (sim.time === t0) break; // durağan ağ: tek çözüm yeter
    }
  };
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const press = (b, s = 0.2, after = 0.2) => {
    set(b, { pressed: true });
    run(s);
    set(b, { pressed: false });
    run(after);
  };
  const board = c.components.find((k) => getPart(k.type).board);
  /** Pinin toprağa göre gerilimi: pin adı ya da sırası; ref: aynı parçadaki toprak pini */
  const nv = (comp, pin) => {
    const i = typeof pin === 'number' ? pin : c.terminalsOf(comp).findIndex((t) => t.name === pin || t.name.startsWith(`${pin} `));
    assert.ok(i >= 0, `${comp.label}: ${pin} pini yok`);
    return sim.terminalVoltage(comp, i);
  };
  const v = (comp, pin, ref = 'GND') => nv(comp, pin) - nv(comp, ref);
  const st = (comp = board) => sim.states.get(comp.id);
  const lines = () => {
    assert.ok(!st()?.error, st()?.error?.message);
    return st()?.serial ?? []; // ilk çözümden önce kart durumu yoktur
  };
  const last = () => lines().at(-1);
  /** Yükselen/düşen kenarlardan periyot, frekans, yüksek ve alçak süre */
  const wave = (fn, secs, th) => {
    const t1 = sim.time + secs;
    let p = null;
    const up = [];
    const dn = [];
    let hi = -Infinity;
    let lo = Infinity;
    while (sim.time < t1) {
      step();
      const y = fn();
      hi = Math.max(hi, y);
      lo = Math.min(lo, y);
      const q = y > th;
      if (p === false && q) up.push(sim.time);
      if (p === true && !q) dn.push(sim.time);
      p = q;
    }
    const T = (up.at(-1) - up[0]) / (up.length - 1);
    const hs = up.map((u) => dn.find((d) => d > u) - u).filter((x) => x > 0);
    const high = hs.reduce((a, b) => a + b, 0) / hs.length;
    return { T, f: 1 / T, high, low: T - high, duty: high / T, hi, lo };
  };
  /** Osiloskop belleğinden son `win` saniye */
  const scope = (ch, win) => {
    const b = st(find('scope')).buf;
    const ys = b.filter((x) => x[0] >= b.at(-1)[0] - win && x[ch] != null).map((x) => x[ch]);
    const hi = Math.max(...ys);
    const lo = Math.min(...ys);
    return { hi, lo, pp: hi - lo };
  };
  /** fn'in `secs` süresince en büyük değeri */
  const peak = (fn, secs) => {
    let m = -Infinity;
    const t1 = sim.time + secs;
    while (sim.time < t1) {
      step();
      m = Math.max(m, fn());
    }
    return m;
  };
  /** Koşul gerçekleşene dek geçen süre */
  const until = (fn, max = 5) => {
    const t0 = sim.time;
    for (let n = 0; !fn(); n++) {
      assert.ok(sim.time - t0 < max && n < 1e6, 'koşul gerçekleşmedi');
      step();
    }
    return sim.time - t0;
  };
  /** Butona kısa basıp LED'in yanık kaldığı süreyi, akımını ve kondansatörün tepe gerilimini ölç (tek atımlı 555) */
  const trigger = () => {
    set(find('button'), { pressed: true });
    run(0.05);
    set(find('button'), { pressed: false });
    const out = { high: 0.05, I: 0, Vc: 0 };
    out.high += until(() => {
      out.I = Math.max(out.I, R(find('led')).I);
      out.Vc = Math.max(out.Vc, R(find('electrolytic')).V);
      return R(find('led')).I < 1e-3;
    });
    return out;
  };
  const mm = () => R(find('multimeter')).reading.value;
  return { c, sim, all, find, R, step, run, set, press, nv, v, board, st, lines, last, wave, scope, peak, until, trigger, mm, I: (k) => R(k).I, V: (k) => R(k).V, led: (i = 0) => R(find('led', i)).I };
}

const digits = (s) => Number(/-?\d+(\.\d+)?/.exec(s)[0]);

/** Föy → satır adı → ölçüm. Aynı föyün satırları aynı devrede sırayla ölçülür. [değer, pay] biçimi: %3 yerine kullanılan pay. */
const OLCUM = {
  '555 yanıp sönen LED': {
    'Yanıp sönme frekansı': (k) => {
      k.w = k.wave(() => k.v(k.find('ne555'), 'OUT'), 4, 4);
      return k.w.f;
    },
    'LED’in bir yanışta yanık kaldığı süre': (k) => k.w.high,
    'C1 geriliminin tepe değeri': (k) => {
      k.cw = k.wave(() => k.V(k.find('electrolytic')), 1.5, 4.5);
      return k.cw.hi;
    },
    'C1 geriliminin en alt değeri': (k) => k.cw.lo,
    'LED1 akımı (yanarken)': (k) => k.peak(k.led, 0.8),
  },
  'Gece lambası (LDR + LM358)': {
    'Eşik gerilimi IN1− (POT1 %50)': (k) => {
      k.run(0.3);
      return k.v(k.find('lm358'), 'IN1−');
    },
    'IN1+ gerilimi (300 lx, aydınlık)': (k) => k.v(k.find('lm358'), 'IN1+'),
    'IN1+ gerilimi (20 lx, loş)': (k) => {
      k.set(k.find('ldr'), { lux: 20 });
      k.run(0.3);
      assert.ok(k.led() < 1e-4, '20 lx’te sönük');
      return k.v(k.find('lm358'), 'IN1+');
    },
    'LED1 akımı (0 lx, karanlık)': (k) => {
      k.set(k.find('ldr'), { lux: 0 });
      k.run(0.3);
      return k.led();
    },
    'Eşik gerilimi (POT1 %80)': (k) => {
      k.set(k.find('potentiometer'), { position: 80 });
      const at = [60, 50].map((lux) => {
        k.set(k.find('ldr'), { lux });
        k.run(0.3);
        return k.led() > 1e-3;
      });
      assert.deepEqual(at, [false, true], '60 lx sönük, 50 lx yanık');
      return k.v(k.find('lm358'), 'IN1−');
    },
  },
  'AND kapısı': {
    'LED1 akımı (iki buton basılı)': (k) => {
      const [a, b] = k.all('button');
      k.set(a, { pressed: true });
      k.run(0.1);
      assert.ok(k.led() < 1e-4, 'tek butonda sönük');
      k.set(b, { pressed: true });
      k.run(0.1);
      assert.equal(k.R(k.find('logicprobe')).level, 1);
      return k.led();
    },
    '1Y çıkış gerilimi (iki buton basılı)': (k) => k.v(k.find('hc08'), '1Y'),
    'Basılı butonun çekme direncindeki akım': (k) => Math.abs(k.I(k.find('resistor', 0))),
  },
  '74HC595 ile 8 LED': {
    'LED1 (QA) yanıp sönme frekansı': (k) => k.wave(k.led, 4, 0.005).f,
    'Kırmızı LED1 akımı (yanarken)': (k) => k.peak(k.led, 0.7),
    'Turuncu LED2 akımı (yanarken)': (k) => k.peak(() => k.led(1), 1.3),
    'sayi = 5 iken seri porta yazılan': (k) => Number(k.lines()[5]),
  },
  '7805 regülatör': {
    'Çıkış gerilimi (12 V girişte)': (k) => {
      k.run(1);
      return k.mm();
    },
    'LED1 akımı': (k) => k.led(),
    'U1’de ısıya giden güç (12 V girişte)': (k) => k.R(k.find('lm7805')).P,
    'Çıkış gerilimi (6,5 V girişte)': (k) => {
      k.set(k.find('battery'), { voltage: 6.5 });
      k.run(1);
      return k.mm();
    },
  },
  '555 tek atımlık zamanlayıcı': {
    'Darbe süresi (R1 = 100 kΩ)': (k) => {
      k.run(0.3);
      k.w = k.trigger();
      return k.w.high;
    },
    'LED1 akımı (darbe sırasında)': (k) => k.w.I,
    'C1 geriliminin tepe değeri': (k) => k.w.Vc,
    'Darbe süresi (R1 = 220 kΩ)': (k) => {
      k.set(k.find('resistor', 0), { resistance: 220e3 });
      k.run(0.3);
      return k.trigger().high;
    },
  },
  '555 ile PWM görev oranı': {
    'Görev oranı (POT1 %10)': (k) => {
      k.pwm = (position) => {
        k.set(k.find('potentiometer'), { position });
        k.run(0.5);
        return k.wave(() => k.v(k.find('ne555'), 'OUT'), 2, 4);
      };
      return k.pwm(10).duty;
    },
    'Görev oranı (POT1 %50)': (k) => {
      k.w = k.pwm(50);
      return k.w.duty;
    },
    'Görev oranı (POT1 %90)': (k) => k.pwm(90).duty,
    'Periyot (POT1 %50)': (k) => k.w.T,
    'LED1 akımı (yanarken)': (k) => k.peak(k.led, 0.5),
  },
  'NAND ile SR mandal (74HC00)': {
    'Açılış sıfırlamasının süresi (R̅ 3,5 V olana dek)': (k) => {
      const u = k.find('hc00');
      k.step();
      return k.until(() => k.v(u, '2A') >= 3.5) + k.sim.h;
    },
    'LED2 (Q̅) akımı, açılışta': (k) => {
      k.run(0.3);
      assert.ok(k.led(0) < 1e-4, 'açılışta Q = 0');
      return k.led(1);
    },
    'LED1 (Q) akımı, SET’ten sonra': (k) => {
      k.press(k.find('button', 0));
      assert.ok(k.led(1) < 1e-4, 'Q̅ söner');
      return k.led(0);
    },
    'Q çıkışının gerilimi, SET’ten sonra': (k) => {
      const q = k.v(k.find('hc00'), '1Y');
      k.press(k.find('button', 1));
      assert.ok(k.led(0) < 1e-4 && k.led(1) > 1e-3, 'RESET');
      return q;
    },
  },
  'Yarım toplayıcı (74HC86 + 74HC08)': {
    'TOPLAM LED1 akımı (1 + 0)': (k) => {
      k.set(k.find('button', 0), { pressed: true });
      k.run(0.1);
      assert.ok(k.led(1) < 1e-4, 'ELDE 0');
      return k.led(0);
    },
    'ELDE LED2 akımı (1 + 1)': (k) => {
      k.set(k.find('button', 1), { pressed: true });
      k.run(0.1);
      assert.ok(k.led(0) < 1e-4, 'TOPLAM 0');
      return k.led(1);
    },
    'ELDE çıkışının gerilimi (1 + 1)': (k) => k.v(k.find('hc08'), '1Y'),
  },
  'NOT kapısı evirici (74HC04)': {
    'LED1 akımı (buton bırakılmış)': (k) => {
      k.run(0.1);
      return k.led();
    },
    '1Y çıkış gerilimi (buton bırakılmış)': (k) => k.v(k.find('hc04'), '1Y'),
    'R1 akımı (buton basılı)': (k) => {
      k.set(k.find('button'), { pressed: true });
      k.run(0.1);
      assert.ok(k.led() < 1e-4, 'basılıyken sönük');
      return Math.abs(k.I(k.find('resistor', 0)));
    },
  },
  'D flip-flop ile frekans bölücü (74HC74)': {
    'Saat frekansı (LED1)': (k) => k.wave(() => k.led(0), 4, 0.004).f,
    'Q çıkışının frekansı (LED2)': (k) => {
      k.w = k.wave(() => k.led(1), 4.5, 0.004);
      return k.w.f;
    },
    'Q çıkışının görev oranı': (k) => k.w.duty,
    'LED2 akımı (yanarken)': (k) => k.peak(() => k.led(1), 1.5),
  },
  'Elektronik zar (555 + CD4017)': {
    'Saat frekansı (555 OUT)': (k) => {
      k.set(k.find('button'), { pressed: true });
      k.run(0.3);
      return k.wave(() => k.v(k.find('ne555'), 'OUT'), 1.5, 4).f;
    },
    'Bir LED’in dönerken yanık kaldığı süre': (k) => {
      k.w = k.wave(() => k.led(0), 2, 0.004);
      return k.w.high;
    },
    'LED1’in tekrar yanma süresi (bir tam tur)': (k) => k.w.T,
    'Kırmızı LED1 akımı': (k) => k.peak(() => k.led(0), 0.5),
    'Mavi LED4 akımı': (k) => k.peak(() => k.led(3), 0.5),
  },
  '4 kademeli voltaj göstergesi (LM339)': {
    'Birinci eşik (en alt nokta)': (k) => {
      k.run(0.1);
      k.esik = ['IN1+', 'IN2+', 'IN3+', 'IN4+'].map((p) => k.v(k.find('lm339'), p)).sort((a, b) => a - b);
      return k.esik[0];
    },
    'İkinci eşik': (k) => k.esik[1],
    'Üçüncü eşik': (k) => k.esik[2],
    'Dördüncü eşik': (k) => k.esik[3],
    'Yeşil LED1 akımı (POT1 %90)': (k) => {
      const yanik = [10, 21, 50, 61, 90].map((position) => {
        k.set(k.find('potentiometer'), { position });
        k.run(0.1);
        return k.all('led').filter((_, i) => k.led(i) > 1e-3).length;
      });
      assert.deepEqual(yanik, [0, 1, 2, 3, 4]);
      return k.led(0);
    },
  },
  'Optokuplör ile yalıtım (PC817)': {
    'Giriş akımı (LED1, R1 = 1 kΩ)': (k) => {
      k.run(0.1);
      assert.ok(k.led(1) < 1e-4, 'buton bırakılmışken sönük');
      k.set(k.find('button'), { pressed: true });
      k.run(0.1);
      return k.led(0);
    },
    'Çıkış akımı (LED2, R1 = 1 kΩ)': (k) => k.led(1),
    'Çıkış akımı (LED2, R1 = 4,7 kΩ)': (k) => {
      k.set(k.find('resistor', 0), { resistance: 4700 });
      k.run(0.1);
      return k.led(1);
    },
  },
  'L293D ile motor yön kontrolü': {
    'Motor akımı (S1 kapalı)': (k) => {
      k.set(k.find('switch', 0), { closed: true });
      k.run(0.3);
      return Math.abs(k.I(k.find('motor')));
    },
    'Motor gerilimi (ileri)': (k) => k.V(k.find('motor')),
    'Motor gerilimi (geri, S2 kapalı)': (k) => {
      k.set(k.find('switch', 0), { closed: false });
      k.set(k.find('switch', 1), { closed: true });
      k.run(0.3);
      return k.V(k.find('motor'));
    },
    'Pilin uç gerilimi (motor dönerken)': (k) => {
      const v = Math.abs(k.V(k.find('battery')));
      k.set(k.find('switch', 0), { closed: true });
      k.run(0.3);
      assert.ok(Math.abs(k.V(k.find('motor'))) < 0.05, 'iki giriş aynıyken durur');
      return v;
    },
  },
  'CD4060 ile dört hızlı flaşör': {
    'LED1 (Q4) periyodu': (k) => k.wave(() => k.led(0), 6, 0.002).T,
    'LED2 (Q5) periyodu': (k) => k.wave(() => k.led(1), 11, 0.002).T,
    'LED4 (Q7) periyodu': (k) => 2 * k.wave(() => k.led(3), 29, 0.002).high,
    'Kırmızı LED1 akımı': (k) => k.peak(() => k.led(0), 1.8),
    'Mavi LED4 akımı': (k) => k.peak(() => k.led(3), 14),
  },
  'İkili sayıcı (74HC161 + ULN2803)': {
    'Saat frekansı (555 OUT)': (k) => k.wave(() => k.v(k.find('ne555'), 'OUT'), 3, 2.5).f,
    'LED1 (QA) periyodu': (k) => k.wave(() => k.led(0), 4, 0.003).T,
    '7805 çıkış gerilimi': (k) => k.v(k.find('lm7805'), 'ÇIKIŞ'),
    'Kırmızı LED1 akımı': (k) => k.peak(() => k.led(0), 1),
    'Mavi LED4 akımı': (k) => k.peak(() => k.led(3), 8),
  },
  'CD4026 ile 0–9 sayaç (7 segment)': {
    'Toplam akım, 0 rakamı (6 segment)': (k) => {
      k.run(0.1);
      k.say = (n) => {
        for (let i = 0; i < n; i++) k.press(k.find('button', 0), 0.05, 0.05);
      };
      k.toplam = () => Math.abs(k.I(k.find('battery')));
      return k.toplam();
    },
    'Toplam akım, 1 rakamı (2 segment)': (k) => {
      k.say(1);
      return k.toplam();
    },
    'Toplam akım, 8 rakamı (7 segment)': (k) => {
      k.say(2);
      k.co = k.v(k.find('cd4026'), 'CO', 'VSS');
      k.say(5);
      assert.ok(k.v(k.find('cd4026'), 'CO', 'VSS') < 0.1, '8’de CO düşük');
      return k.toplam();
    },
    'CO çıkışı, 3 rakamında': (k) => k.co,
    'Onuncu basıştan sonra göstergedeki rakam': (k) => {
      k.say(2);
      return k.R(k.find('cd4026')).digit;
    },
  },
  'Düşük akü uyarıcı (LM311)': {
    'IN+ gerilimi (akü 12,6 V)': (k) => {
      k.run(0.1);
      assert.ok(k.led() < 1e-4, '12,6 V’ta sönük');
      return k.v(k.find('lm311'), 'IN+');
    },
    'Referans gerilimi IN−': (k) => k.v(k.find('lm311'), 'IN−'),
    'LED’in yandığı akü gerilimi': (k) => {
      k.esik = (from) => {
        for (let mV = from; mV > 10000; mV -= 10) {
          k.set(k.find('dcsupply'), { voltage: mV / 1000 });
          k.run(0.02);
          if (k.led() > 1e-3) return mV / 1000;
        }
        return NaN;
      };
      return k.esik(11600);
    },
    'LED1 akımı (akü 11,0 V)': (k) => {
      k.set(k.find('dcsupply'), { voltage: 11 });
      k.run(0.05);
      return k.led();
    },
    'Eşik (R1 = 15 kΩ)': (k) => {
      k.set(k.find('resistor', 0), { resistance: 15000 });
      return k.esik(13200);
    },
  },
  'Hoparlör yükselteci (TDA2030A)': {
    'Gerilim kazancı (CH2 / CH1)': (k) => {
      k.run(0.1);
      k.y = k.scope(2, 0.02);
      return k.y.pp / k.scope(1, 0.02).pp;
    },
    'Çıkışın tepe gerilimi (50 mV girişte)': (k) => k.y.pp / 2,
    'Hoparlöre giden ortalama güç': (k) => (k.y.pp / 2) ** 2 / (2 * 8),
    'Kırpılan çıkışın tepesi (0,35 V girişte)': (k) => {
      k.set(k.find('funcgen'), { amplitude: 0.35 });
      k.run(0.1);
      return k.scope(2, 0.02).hi;
    },
    'Gerilim kazancı (R2 = 1 kΩ)': (k) => {
      k.set(k.find('funcgen'), { amplitude: 0.05 });
      k.set(k.find('resistor', 1), { resistance: 1000 });
      k.run(0.1);
      return k.scope(2, 0.02).pp / k.scope(1, 0.02).pp;
    },
  },
  'Servo + potansiyometre': {
    'A0 gerilimi (POT1 %30)': (k) => {
      k.pot = (position) => {
        k.set(k.find('potentiometer'), { position });
        k.run(0.6);
        return k.R(k.find('servo')).angle;
      };
      k.a30 = k.pot(30);
      return k.v(k.board, 'A0');
    },
    'Servo açısı (POT1 %30)': (k) => k.a30,
    'Servo açısı (POT1 %75)': (k) => k.pot(75),
    'D9 görev oranı (54°)': (k) => {
      k.pot(30);
      return k.st().pins.get(9).duty;
    },
    '0°’den 180°’ye dönme süresi': (k) => {
      k.pot(0);
      k.set(k.find('potentiometer'), { position: 100 });
      k.until(() => k.R(k.find('servo')).angle > 1);
      return k.until(() => k.R(k.find('servo')).angle > 179);
    },
  },
  'LCD hava durumu (DHT11)': {
    'Ekrandaki sıcaklık (DHT1 23 °C)': (k) => {
      k.run(1.5);
      return digits(k.R(k.find('lcd')).rows[0]);
    },
    'Ekrandaki nem (DHT1 %48)': (k) => digits(k.R(k.find('lcd')).rows[1]) / 100,
    'Ekrandaki sıcaklık (DHT1 31 °C)': (k) => {
      k.set(k.find('dht11'), { temperature: 31 });
      k.run(1.2);
      return digits(k.R(k.find('lcd')).rows[0]);
    },
    'Ekran ve sensörün toplam akımı': (k) => k.I(k.find('lcd')) + k.I(k.find('dht11')),
  },
  'Park sensörü': {
    'Seri porttaki uzaklık (engel 60 cm)': (k) => {
      k.run(1);
      return digits(k.last());
    },
    'Bip aralığı (60 cm)': (k) => {
      k.bip = (distance) => {
        k.set(k.find('hcsr04'), { distance });
        k.run(1);
        const n = k.lines().length;
        k.until(() => k.lines().length > n);
        return k.until(() => k.lines().length > n + 5) / 5;
      };
      return k.bip(60);
    },
    'Bip aralığı (30 cm)': (k) => k.bip(30),
    'Bip aralığı (10 cm)': (k) => {
      const t = k.bip(10);
      k.set(k.find('hcsr04'), { distance: 100 });
      k.run(0.5);
      assert.ok(k.peak(() => (k.R(k.find('buzzer')).sounding ? 1 : 0), 0.5) === 0, '100 cm’de ses yok');
      return t;
    },
  },
  'NeoPixel gökkuşağı': {
    'Halkanın akımı (parlaklık 60)': (k) => {
      k.run(0.5);
      return k.I(k.find('neopixel'));
    },
    'Halkanın akımı (parlaklık 255)': () => {
      const q = kit('NeoPixel gökkuşağı', (src) => src.replace('setBrightness(60)', 'setBrightness(255)'));
      q.run(0.5);
      return q.I(q.find('neopixel'));
    },
    'Bir renk turunun süresi': (k) => {
      const renk = () => String(k.R(k.find('neopixel')).colors[0]);
      const ilk = renk();
      k.until(() => renk() !== ilk);
      const ref = renk();
      k.until(() => renk() !== ref);
      return k.until(() => renk() === ref) + 0.03;
    },
  },
  'Step motor': {
    'Çeyrek turun süresi (512 adım)': (k) => {
      const aci = () => k.R(k.find('stepper')).angle;
      k.until(() => k.lines().length === 1);
      const n = k.lines().length;
      k.ileri = 0;
      k.ara = k.until(() => {
        k.ileri = Math.max(k.ileri, aci());
        return k.lines().length > n;
      });
      return k.ara - 0.8;
    },
    'Çeyrek turda dönülen açı': (k) => k.ileri,
    'İki seri port mesajı arasındaki süre': (k) => k.ara,
    'Motorun akımı (iki bobin açık)': (k) => k.I(k.find('stepper')),
  },
  'BME280 hava istasyonu (LCD)': {
    'Yükseklik (1005 hPa)': (k) => {
      k.h = (pressure) => {
        k.set(k.find('bme280'), { pressure });
        k.run(1.2);
        return Number(/h=(-?\d+)/.exec(k.last())[1]);
      };
      return k.h(1005);
    },
    'Yükseklik (1013 hPa)': (k) => k.h(1013),
    'Yükseklik (900 hPa)': (k) => k.h(900),
    'Ekrandaki basınç (1005 hPa)': (k) => {
      k.h(1005);
      return digits(k.R(k.find('lcd')).rows[1]);
    },
  },
  'NEMA17 step motor (A4988 + AccelStepper)': {
    'Bir turun süresi (200 adım, 800 adım/s²)': (k) => {
      const aci = () => k.R(k.find('nema17')).angle;
      k.until(() => k.lines().length === 1);
      k.aci = aci();
      const iz = [];
      const t = k.until(() => {
        if (iz.at(-1)?.[1] !== aci()) iz.push([k.sim.time, aci()]);
        return k.lines().length === 2;
      });
      k.hiz = Math.max(...iz.slice(20).map((p, i) => Math.abs(p[1] - iz[i][1]) / 1.8 / (p[0] - iz[i][0])));
      return t;
    },
    'Milin döndüğü açı': (k) => k.aci,
    'En yüksek adım hızı': (k) => k.hiz,
    'Bobin akımı sınırı (Vref 0,8 V)': (k) => k.R(k.find('a4988')).itrip,
    'Tam adımda bobin akımı': (k) => Math.abs(k.R(k.find('a4988')).ia),
  },
  'Manyetik düğmeyle servo (AS5600)': {
    'Servo açısı (mıknatıs 120°)': (k) => {
      k.aci = (angle) => {
        k.set(k.find('as5600'), { angle });
        k.run(0.8);
        return k.R(k.find('servo')).angle;
      };
      return k.aci(120);
    },
    'Servo açısı (mıknatıs 300°)': (k) => k.aci(300),
    'Servo açısı (mıknatıs 45,3°)': (k) => k.aci(45.3),
    'Seri porttaki açı (mıknatıs 45,3°)': (k) => {
      const v = digits(k.last());
      k.set(k.find('as5600'), { magnet: 'weak' });
      k.run(0.5);
      assert.ok(k.lines().slice(-2).includes('Miknatis zayif!'));
      return v;
    },
  },
  'MP3 çalar (DFPlayer Mini)': {
    'LED1 akımı (parça çalarken)': (k) => {
      k.run(1);
      return k.led();
    },
    'Bir parçanın çalma süresi': (k) => {
      k.busy = k.v(k.find('dfplayer'), 'BUSY');
      k.set(k.find('button'), { pressed: true });
      k.until(() => k.last() === 'Caliyor: 2');
      k.set(k.find('button'), { pressed: false });
      const t0 = k.sim.time;
      while (k.R(k.find('dfplayer')).playing && k.sim.time < t0 + 30) k.run(1 / 60);
      const t = k.sim.time - t0;
      k.set(k.find('button'), { pressed: true });
      k.run(1.1);
      k.set(k.find('button'), { pressed: false });
      assert.deepEqual(k.lines().slice(-4), ['Caliyor: 3', 'Caliyor: 4', 'Caliyor: 5', 'Caliyor: 1']);
      return t;
    },
    'BUSY gerilimi (çalarken)': (k) => k.busy,
  },
  'Renkli TFT termometre (ST7735 + SHT31)': {
    'Ekrandaki sıcaklık': (k) => {
      k.op = (op) => k.R(k.find('st7735')).ops.find((o) => o.op === op && (op !== 'text' || o.size === 3));
      k.run(1.5);
      return digits(k.op('text').s);
    },
    'Nem çubuğunun uzunluğu (%48)': (k) => k.op('frect').w,
    'Nem çubuğunun uzunluğu (%80)': (k) => {
      k.set(k.find('sht31'), { hum: 80 });
      const renk = [30.1, 17.9].map((temp) => {
        k.set(k.find('sht31'), { temp });
        k.run(1.2);
        return k.op('text').fg;
      });
      assert.deepEqual(renk, ['#ff0000', '#0000ff'], '30,1 kırmızı, 17,9 mavi');
      return k.op('frect').w;
    },
  },
  'Trafo + doğrultucu (osiloskop)': {
    'Çıkışın tepe gerilimi (CH1 Vmaks)': (k) => {
      k.run(1);
      k.y = k.scope(1, 0.04);
      return k.y.hi;
    },
    'Çıkıştaki dalgalanma (CH1 Vpp)': (k) => k.y.pp,
    'Dalgalanmanın frekansı': (k) => k.wave(() => k.V(k.find('electrolytic')), 0.5, (k.y.hi + k.y.lo) / 2).f,
    'LED1 akımı': (k) => k.led(),
  },
  'RC filtre (jeneratör + osiloskop)': {
    'CH2 tepeden tepeye (20 Hz kare)': (k) => {
      k.run(1);
      k.y = k.scope(2, 0.1);
      return k.y.pp;
    },
    'CH2 en yüksek değer (20 Hz kare)': (k) => k.y.hi,
    'CH2 tepeden tepeye (100 Hz kare)': (k) => {
      k.set(k.find('funcgen'), { freq: 100 });
      k.run(1);
      return k.scope(2, 0.1).pp;
    },
    'Çıkış / giriş oranı (15,9 Hz sinüs)': (k) => {
      k.set(k.find('funcgen'), { freq: 15.9, waveform: 'sine' });
      k.run(1);
      return k.scope(2, 0.2).pp / k.scope(1, 0.2).pp;
    },
  },
  'Bode: RC alçak geçiren filtre': {
    'Kesim frekansı (−3 dB)': async (k) => {
      const tara = (o) => runBode(k.c.toJSON(), { fgId: k.find('funcgen').id, scopeId: k.find('scope').id, ...o });
      k.kHz = async (f) => (await tara({ fmin: f, fmax: f * 1.0001, points: 2 }))[0];
      return cutoff(await tara({ points: 24 }));
    },
    'Kazanç (1 kHz)': async (k) => (k.p = await k.kHz(1000)).gainDb,
    'Kazanç (5 kHz)': async (k) => (await k.kHz(5000)).gainDb,
    'Faz kayması (1 kHz)': (k) => k.p.phaseDeg,
  },
  'Güneş paneli ile pil şarjı': {
    'Şarj akımı (800 W/m²)': (k) => {
      k.run(0.2);
      k.pil = k.mm();
      return k.I(k.find('ammeter'));
    },
    'Şarj akımı (400 W/m²)': (k) => {
      k.guc = k.R(k.find('solar')).P;
      k.set(k.find('solar'), { irradiance: 400 });
      k.run(0.2);
      return k.I(k.find('ammeter'));
    },
    'Pil gerilimi (800 W/m²)': (k) => k.pil,
    'Panelin verdiği güç (800 W/m²)': (k) => {
      k.set(k.find('solar'), { irradiance: 0 });
      k.run(0.2);
      assert.ok(Math.abs(k.I(k.find('ammeter'))) < 1e-4, 'gece geri akım yok');
      return k.guc;
    },
  },
  'Pilin iç direncini ölç': {
    'Boştaki gerilim E': (k) => {
      k.run(0.1);
      return (k.E = k.mm());
    },
    'Yüklü gerilim V (47 Ω)': (k) => {
      k.set(k.find('switch'), { closed: true });
      k.run(0.1);
      return (k.Vy = k.mm());
    },
    'Yük akımı I (47 Ω)': (k) => (k.Iy = k.I(k.find('ammeter'))),
    'Ölçümden çıkan iç direnç r': (k) => (k.E - k.Vy) / k.Iy,
  },
  'LED akım–gerilim ölçümü': {
    'LED akımı (POT1 %10)': (k) => {
      k.pot = (position) => {
        k.set(k.find('potentiometer'), { position });
        k.run(0.1);
        return k.I(k.find('ammeter'));
      };
      return k.pot(10);
    },
    'LED gerilimi (POT1 %10)': (k) => k.V(k.find('voltmeter')),
    'LED akımı (POT1 %50)': (k) => k.pot(50),
    'LED gerilimi (POT1 %50)': (k) => k.V(k.find('voltmeter')),
    'LED akımı (POT1 %0)': (k) => k.pot(0),
  },
  'AC gerilim: tepe, tepe-tepe ve RMS': {
    'Tepe değer (sinüs)': (k) => {
      k.run(0.5);
      k.y = k.scope(1, 0.04);
      return k.y.hi;
    },
    'Tepeden tepeye değer (sinüs)': (k) => k.y.pp,
    'RMS değer (sinüs)': (k) => k.mm(),
    'RMS değer (kare)': (k) => {
      k.set(k.find('funcgen'), { waveform: 'square' });
      k.run(0.5);
      return k.mm();
    },
    'RMS değer (üçgen)': (k) => {
      k.set(k.find('funcgen'), { waveform: 'triangle' });
      k.run(0.5);
      return k.mm();
    },
  },
  'Yarım dalga doğrultma (osiloskop)': {
    'Çıkışın tepe değeri (CH2)': (k) => {
      k.run(0.5);
      k.y = k.scope(1, 0.04);
      return k.scope(2, 0.04).hi;
    },
    'Girişin artı tepesi (CH1)': (k) => k.y.hi,
    'Girişin eksi tepesi (CH1)': (k) => k.y.lo,
    'Tepede diyodun gerilimi': (k) => k.y.hi - k.scope(2, 0.04).hi,
    'Çıkışın frekansı': (k) => k.wave(() => k.V(k.find('resistor')), 0.5, 2.5).f,
  },
  'Multimetreyle eşdeğer direnç': {
    'Eşdeğer direnç (R1 + R2 ∥ R3)': (k) => {
      k.run(0.1);
      return k.mm();
    },
    'Eşdeğer direnç (R3 sökülmüş)': () => {
      const q = kit('Multimetreyle eşdeğer direnç');
      q.c.removeComponent(q.find('resistor', 2).id);
      q.sim.changed();
      q.run(0.1);
      return q.mm();
    },
    'Eşdeğer direnç (R3 = 10 kΩ)': (k) => {
      k.set(k.find('resistor', 2), { resistance: 10000 });
      k.run(0.1);
      return k.mm();
    },
  },
  'Ohm yasasıyla etiketsiz direnci bulma': {
    'Akım (6 V)': (k) => {
      k.run(0.1);
      k.Rx = k.V(k.find('voltmeter')) / k.I(k.find('ammeter'));
      return k.I(k.find('ammeter'));
    },
    'Akım (12 V)': (k) => {
      k.set(k.find('dcsupply'), { voltage: 12 });
      k.run(0.1);
      return k.I(k.find('ammeter'));
    },
    'Ölçümden çıkan direnç V / I': (k) => k.Rx,
    'Rx’te ısıya giden güç (12 V)': (k) => k.R(k.find('resistor')).P,
  },
  '555 frekansını osiloskopla ölçme': {
    'Frekans (CH1)': (k) => {
      k.run(0.5);
      k.w = k.wave(() => k.v(k.find('ne555'), 'OUT'), 1, 4);
      k.y = k.scope(2, 0.05);
      return k.w.f;
    },
    Periyot: (k) => k.w.T,
    'Görev oranı': (k) => k.w.duty,
    'C1 geriliminin tepe değeri (CH2)': (k) => k.y.hi,
    'C1 geriliminin en alt değeri (CH2)': (k) => k.y.lo,
  },
  'OLED sıcaklık göstergesi': {
    'Ekrandaki sıcaklık (DHT1 24 °C)': (k) => {
      k.run(1.3);
      k.ops = (op) => k.R(k.find('oled')).ops.filter((o) => o.op === op);
      return digits(k.ops('text')[1].s);
    },
    'Çubuğun dolu bölümü (24 °C)': (k) => k.ops('fillrect')[0].w,
    'Çubuğun dolu bölümü (45 °C)': (k) => {
      k.set(k.find('dht11'), { temperature: 45 });
      k.run(1.2);
      return k.ops('fillrect')[0].w;
    },
    'Ekran ve sensörün toplam akımı': (k) => k.I(k.find('oled')) + k.I(k.find('dht11')),
  },
  'Tuş takımı şifreli kilit': {
    'Kırmızı LED2 akımı (kilitliyken)': (k) => {
      k.run(0.5);
      k.yaz = (metin) => {
        for (const key of metin)
          for (const t of [key, null]) {
            k.find('keypad').props.key = t;
            k.sim.needSolve = true;
            k.run(0.12);
          }
      };
      return k.led(1);
    },
    'Yeşil LED1 akımı (açıkken)': (k) => {
      k.yaz('1234');
      k.find('keypad').props.key = '#';
      k.sim.needSolve = true;
      k.until(() => k.led(0) > 1e-3);
      k.t0 = k.sim.time;
      k.find('keypad').props.key = null;
      k.run(0.5);
      k.servo = k.R(k.find('servo')).angle;
      return k.led(0);
    },
    'Kapının açık kalma süresi': (k) => {
      k.until(() => k.led(0) < 1e-3);
      const t = k.sim.time - k.t0;
      k.run(0.3);
      k.yaz('1235#');
      assert.match(k.last(), /Yanlis sifre$/);
      return t;
    },
    'Servo açısı (kapı açıkken)': (k) => k.servo,
  },
  'Enkoderle LED parlaklığı': {
    'PWM görev oranı (seviye 5)': (k) => {
      k.run(0.3);
      return k.st().pins.get(9).duty;
    },
    'LED1 ortalama akımı (seviye 5)': (k) => k.led(),
    'PWM görev oranı (seviye 10)': (k) => {
      const e = k.find('encoder');
      for (let i = 0; i < 7; i++) {
        getPart('encoder').turn(e, k.st(e), 1);
        k.run(0.05);
      }
      k.run(0.3);
      assert.equal(k.last(), '10', '10’da durur');
      return k.st().pins.get(9).duty;
    },
    'LED1 ortalama akımı (seviye 10)': (k) => k.led(),
  },
  'IR kumandayla LED': {
    'Kırmızı LED1 akımı (1 tuşundan sonra)': (k) => {
      k.run(0.3);
      k.tus = (kod) => {
        k.st(k.find('irrecv')).queue.push(kod);
        k.run(0.2);
      };
      k.tus(0x0c);
      assert.equal(k.last(), 'C');
      return k.led(0);
    },
    'Sarı LED2 akımı (2 tuşundan sonra)': (k) => {
      k.tus(0x18);
      return k.led(1);
    },
    'Yeşil LED3 akımı (3 tuşundan sonra)': (k) => {
      k.tus(0x5e);
      const I = k.led(2);
      k.tus(0x16);
      assert.ok([0, 1, 2].every((i) => k.led(i) < 1e-4), '0 hepsini söndürür');
      return I;
    },
  },
  'TM1637 saat / sayaç': {
    'İki noktanın periyodu': (k) => {
      k.run(0.3);
      k.w = k.wave(() => (k.R(k.find('tm1637')).segs[1] >> 7) & 1, 6, 0.5);
      return k.w.T;
    },
    'İki noktanın yanık kalma oranı': (k) => {
      k.run(65.4 - k.sim.time);
      assert.deepEqual(
        k.R(k.find('tm1637')).segs.map((s) => s & 0x7f),
        [0x3f, 0x06, 0x3f, 0x6d],
        '01:05',
      );
      return k.w.duty;
    },
  },
  'LED matris kayan kalp': {
    'Kalbin bir tam turu': (k) => {
      const say = () => k.R(k.find('max7219')).rows.reduce((n, r) => n + r.toString(2).replaceAll('0', '').length, 0);
      k.run(0.1);
      assert.equal(say(), 0, 'turun başında boş');
      const tam = () => k.until(() => say() === 32);
      tam();
      k.until(() => say() < 32);
      k.tam = 32;
      const t = k.sim.time;
      tam();
      k.until(() => say() < 32);
      return k.sim.time - t;
    },
    'Kalp ortadayken yanık LED sayısı': (k) => k.tam, // yukarıda 32'ye ulaştığı doğrulandı
  },
  'MPU6050 su terazisi': {
    'Seri porttaki açı (X eğimi 8°)': (k) => {
      k.run(0.5);
      return digits(k.last());
    },
    'Yeşil LED2 akımı (düzken)': (k) => {
      k.eg = (tiltX) => {
        k.set(k.find('mpu6050'), { tiltX });
        k.run(0.3);
        return [0, 1, 2].map((i) => k.led(i));
      };
      assert.ok(k.eg(-4)[0] > 1e-3, '−4°’de D5');
      return k.eg(3)[1];
    },
    'Kırmızı LED3 akımı (8° eğimde)': (k) => k.eg(8)[2],
  },
  'Bluetooth ile LED (HC-05)': {
    'LED1 akımı (1 gönderilince)': (k) => {
      k.run(0.3);
      k.yolla = (t) => {
        k.st(k.find('hc05')).outbox.push(t);
        k.run(0.3);
        return k.st(k.find('hc05')).log.at(-1).text;
      };
      assert.equal(k.yolla('1'), 'LED acik');
      return k.led();
    },
    'LED1 gerilimi (yanarken)': (k) => {
      const v = k.V(k.find('led'));
      assert.equal(k.yolla('0'), 'LED kapali');
      return v;
    },
  },
  'Seri porttan komut': {
    'LED1 akımı (ac)': (k) => {
      k.run(0.3);
      k.yolla = (t) => {
        k.st().rx = `${k.st().rx || ''}${t}\n`;
        k.run(0.3);
        return k.led();
      };
      return k.yolla('ac');
    },
    'LED1 ortalama akımı (parlak 128)': (k) => {
      const I = k.yolla('parlak 128');
      k.d9 = k.v(k.board, '9');
      return I;
    },
    'LED1 ortalama akımı (parlak 64)': (k) => k.yolla('parlak 64'),
    'D9’un ortalama gerilimi (parlak 128)': (k) => {
      k.yolla('PARLAK 10');
      assert.equal(k.last(), 'Bilinmeyen komut: PARLAK 10');
      return k.d9;
    },
  },
  'Nabız ölçer (MAX30102 + SH1106)': {
    'Ekrandaki nabız (ayar 72)': (k) => {
      k.bpm = (bpm) => {
        k.set(k.find('max30102'), { bpm });
        k.run(4);
        return digits(k.last());
      };
      return k.bpm(72);
    },
    'Ekrandaki nabız (ayar 120)': (k) => k.bpm(120),
    'Ekrandaki nabız (ayar 60)': (k) => {
      const v = k.bpm(60);
      k.set(k.find('max30102'), { finger: false });
      k.run(0.2);
      const n = k.lines().length;
      k.run(2);
      assert.equal(k.lines().length, n, 'parmaksız yeni satır yok');
      return v;
    },
  },
  'Nokia 5110 nem göstergesi (AHT20)': {
    'Ekrandaki sıcaklık': (k) => {
      k.run(1.3);
      k.ops = (op) => k.R(k.find('nokia5110')).ops.filter((o) => o.op === op);
      return digits(k.ops('text')[1].s);
    },
    'Nem çubuğunun uzunluğu (%41)': (k) => k.ops('frect')[0].w,
    'Nem çubuğunun uzunluğu (%80)': (k) => {
      k.set(k.find('aht20'), { hum: 80 });
      k.run(1.2);
      return k.ops('frect')[0].w;
    },
  },
  'Enkoderli motor devir ölçer (N20 + DRV8833)': {
    'Devir (yüksüz, 6 V)': (k) => {
      k.run(1.6);
      return digits(k.last());
    },
    'Devir (yük %50)': (k) => {
      k.set(k.find('n20enc'), { load: 50 });
      k.run(1.2);
      return digits(k.last());
    },
    'Motor akımı (yük %50)': (k) => k.I(k.find('n20enc')),
    'Devir (yüksüz, 3 V)': (k) => {
      k.set(k.find('n20enc'), { load: 0 });
      k.set(k.find('battery'), { voltage: 3 });
      k.run(1.2);
      return digits(k.last());
    },
  },
  'El hareketiyle LED (APDS-9960)': {
    'Kırmızı LED1 akımı (sola)': (k) => {
      k.run(0.5);
      k.el = (gesture, i) => {
        k.set(k.find('apds9960'), { gesture });
        k.run(0.4);
        assert.ok([0, 1, 2].every((j) => j === i || k.led(j) < 1e-4), 'tek LED');
        return k.led(i);
      };
      assert.equal(k.el('down', 1) > 1e-3 && k.last(), 'Yukari/Asagi');
      return k.el('left', 0);
    },
    'Yeşil LED3 akımı (sağa)': (k) => k.el('right', 2),
    'Sarı LED2 akımı (yukarı)': (k) => k.el('up', 1),
  },
  'Alkol buharı göstergesi (MQ-3)': {
    'analogRead (0,1 mg/L)': (k) => {
      k.mq = (alcohol) => {
        k.set(k.find('mq3'), { alcohol });
        k.run(0.6);
        return Number(/MQ-3: (\d+)/.exec(k.last())[1]);
      };
      const v = k.mq(0.1);
      k.yesil = k.led(0);
      return v;
    },
    'analogRead (0,6 mg/L)': (k) => k.mq(0.6),
    'analogRead (1,5 mg/L)': (k) => k.mq(1.5),
    'Kırmızı LED’in yandığı derişim': (k) => {
      for (let c = 100; c < 115; c++) {
        k.mq(c / 100);
        if (k.led(2) > 1e-3) return c / 100;
      }
      return NaN;
    },
    'Yeşil LED1 akımı (0,1 mg/L)': (k) => k.yesil,
  },
};

/** Kuramla farkı %5'i aşan, nedeni föyde açıklanan satırlar */
const FARKLI = new Set([
  'NEMA17 step motor (A4988 + AccelStepper): Bir turun süresi (200 adım, 800 adım/s²)',
  'Trafo + doğrultucu (osiloskop): Çıkıştaki dalgalanma (CH1 Vpp)', // ΔV = I / (2fC) üst sınırdır
]);

test('partideki her projenin föyü ve ölçümü var', () => {
  const names = MINE.map((p) => p.name).sort();
  assert.deepEqual(Object.keys(LABS).sort(), names);
  assert.deepEqual(Object.keys(OLCUM).sort(), names);
});

for (const [name, rows] of Object.entries(OLCUM))
  test(`föy ölçümleri: ${name}`, async () => {
    const table = LABS[name].expected.slice(1);
    const numeric = table.filter((r) => labNumber(r[2]));
    assert.ok(numeric.length >= 1, 'en az bir sayısal satır');
    assert.deepEqual(Object.keys(rows), numeric.map((r) => r[0]), 'her sayısal satır ölçülür');
    const k = kit(name);
    for (const [row, theory, cell] of numeric) {
      const m = [await rows[row](k)].flat();
      const [got, tol = 0.03] = m;
      const want = labNumber(cell).v / (labNumber(cell).unit === '%' ? 100 : 1);
      if (process.env.YAZ) console.log(`${name} | ${row} | ${theory} | ${cell} | ${got}`);
      assert.ok(Math.abs(got - want) <= tol * Math.abs(want) + 1e-9, `${row}: föyde ${cell}, ölçülen ${got}`);
      const e = labError(theory, cell);
      if (e != null) assert.equal(Math.abs(e) > 5, FARKLI.has(`${name}: ${row}`), `${row}: kuramla fark %${e.toFixed(1)}`);
    }
  });
