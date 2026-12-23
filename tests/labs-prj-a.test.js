// Föy partisi prj-a: beklenen sonuçlar tablosundaki her Simülasyon hücresi devre yeniden kurulup ölçülerek denetlenir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../src/projects.js';
import { projectBatch } from '../src/labs/index.js';
import { labNumber, labError } from '../src/labs/num.js';
import LABS from '../src/labs/prj-a.js';
import { buildCircuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';

const LOG = !!process.env.LAB_LOG;
const TOL = 0.03;

/** Form tanımlı (Temel) projeleri uygulamanın “Devre oluştur” sekmesi gibi kurar (main.js: readSpec) */
const fromForm = (f) =>
  buildCircuit({
    voltage: f.voltage,
    internalR: f.internalR,
    hasSwitch: f.hasSwitch,
    components: f.rows.map((r, i) => ({ type: r.type, value: r.value, ratedPower: r.power, branch: f.topology === 'parallel' ? i + 1 : f.topology === 'mixed' ? r.branch : 0 })),
  });

/** Projeyi kurar; parçalara etiketiyle (R1, LED1…) erişilen ölçüm takımı. Akım ve gerilim mutlak değerdir. */
function open(name) {
  const p = PROJECTS.find((q) => q.name === name);
  const c = p.form ? fromForm(p.form) : p.build();
  const sim = new Simulation(c);
  const by = (label) => c.components.find((x) => x.label === label) ?? assert.fail(`${name}: ${label} yok`);
  const board = c.components.find((x) => getPart(x.type).board);
  const r = (label) => sim.result.comp.get(by(label).id);
  const k = {
    c,
    sim,
    by,
    r,
    run(s) {
      for (let i = 0; i < Math.max(1, Math.round(s * 60)); i++) sim.advance(1 / 60);
      return k;
    },
    set(label, props) {
      Object.assign(by(label).props, props);
      sim.changed();
      return k.run(0);
    },
    /** Ölçü aleti ya da parça ekler; uçlar [etiket, uç sırası] */
    add(type, props, ...ends) {
      const x = c.addComponent(type, props, { x: 0, z: 20 });
      ends.forEach(([label, t], i) => c.addWire({ id: x.id, t: i }, { id: by(label).id, t }));
      sim.changed();
      k.run(0);
      return x.label;
    },
    /** Verilen iki deliğe (ya da ray adına) giden kabloyu siler */
    cut(a, b) {
      const at = (e) => {
        const t = c.terminalsOf(c.getComponent(e.id))[e.t];
        return t.rail || t.name;
      };
      const w = c.wires.find((q) => [at(q.a), at(q.b)].sort().join() === [a, b].sort().join()) ?? assert.fail(`${name}: ${a}–${b} kablosu yok`);
      c.removeWire(w.id);
      sim.changed();
      return k.run(0);
    },
    V: (label) => Math.abs(r(label).V),
    I: (label) => Math.abs(r(label).I),
    P: (label) => Math.abs(r(label).P),
    out: (label) => r(label).output,
    pin: (g) => sim.result.comp.get(board.id).pins.get(g),
    log: () => sim.states.get(board.id).serial.join('\n'),
    /** Seri porttaki son eşleşmenin sayısı */
    num: (re) => Number([...k.log().matchAll(re)].at(-1)?.[1]),
    count: (re) => [...k.log().matchAll(re)].length,
    /** Kodda değişiklik yapıp kartı yeniden başlatır */
    edit(from, to) {
      assert.ok(board.props.code.includes(from), `${name}: kodda “${from}” yok`);
      board.props.code = board.props.code.replaceAll(from, to);
      return k.set(board.label, {});
    },
    press(label, s = 0.1) {
      k.set(label, { pressed: true }).run(s);
      return k.set(label, { pressed: false }).run(0.1);
    },
    /** Koşul sağlanana kadar 0,5 ms adımlarla ilerler; geçen süre (s) */
    until(cond, max = 12) {
      const t0 = sim.time;
      while (!cond()) {
        sim.advance(5e-4);
        if (sim.time - t0 > max) assert.fail(`${name}: ${max} s içinde olmadı`);
      }
      return sim.time - t0;
    },
    lit: (label) => k.I(label) > 1e-3,
    /** LED’in bir sonraki yanışının süresi */
    onTime(label) {
      k.until(() => !k.lit(label));
      k.until(() => k.lit(label));
      return k.until(() => !k.lit(label));
    },
    /** LED’in iki yanışı arasındaki süre */
    period(label) {
      k.until(() => !k.lit(label));
      k.until(() => k.lit(label));
      return k.until(() => !k.lit(label)) + k.until(() => k.lit(label));
    },
  };
  return k.run(0);
}

/** { proje: { 'Ölçüm adı': (kit) => SI birimde sayı ya da [ölçüm, tolerans] } } */
const M = {
  'Basit ampul': {
    'Akım (9 V)': (k) => k.I('L1'),
    'Ampulün gücü (9 V)': (k) => k.P('L1'),
    'Akım (4,5 V)': (k) => k.set('V1', { voltage: 4.5 }).I('L1'),
    'Ampulün gücü (4,5 V)': (k) => k.set('V1', { voltage: 4.5 }).P('L1'),
  },
  'Seri dirençler': {
    'Akım I': (k) => k.I('R1'),
    'R1 gerilimi': (k) => k.V('R1'),
    'R2 gerilimi': (k) => k.V('R2'),
    'R3 gerilimi': (k) => k.V('R3'),
    'Akım (R1 = 1 kΩ)': (k) => k.set('R1', { resistance: 1000 }).I('R1'),
  },
  'Paralel ampuller': {
    'L1 akımı (12 Ω)': (k) => k.I('L1'),
    'L2 akımı (24 Ω)': (k) => k.I('L2'),
    'L3 akımı (36 Ω)': (k) => k.I('L3'),
    'Toplam akım': (k) => k.out('V1'),
    'L1 gücü': (k) => k.P('L1'),
  },
  'Karma devre': {
    'Toplam akım': (k) => k.out('V1'),
    'Paralel kolların gerilimi': (k) => k.V('L1'),
    'L1 akımı': (k) => k.I('L1'),
    'M1 akımı': (k) => k.I('M1'),
    'Pilin uç gerilimi': (k) => k.V('V1'),
  },
  'LED + direnç': {
    'LED akımı (470 Ω)': (k) => k.I('LED1'),
    'R1 gerilimi (470 Ω)': (k) => k.V('R1'),
    'LED akımı (1 kΩ)': (k) => k.set('R1', { resistance: 1000 }).I('LED1'),
    'LED akımı (470 Ω, mavi LED)': (k) => k.set('LED1', { color: 'blue' }).I('LED1'),
  },
  'RC şarj / deşarj': {
    'Buton basılıyken V_C (son değer)': (k) => k.set('BTN1', { pressed: true }).run(4).V('C1'),
    'LED akımı (buton basılı, son değer)': (k) => k.set('BTN1', { pressed: true }).run(4).I('LED1'),
    'LED kolu ayrıkken 5,69 V’a dolma süresi': (k) => {
      k.cut('a12', 'a16');
      const t0 = k.sim.time;
      k.set('BTN1', { pressed: true }).until(() => k.V('C1') >= 9 * (1 - Math.exp(-1)));
      return k.sim.time - t0;
    },
    'LED kolu ayrıkken 5 s sonra V_C': (k) => k.cut('a12', 'a16').set('BTN1', { pressed: true }).run(5).V('C1'),
  },
  'Transistörle motor': {
    'Motor akımı': (k) => k.set('Q1', { model: '2N2222' }).set('BTN1', { pressed: true }).I('M1'),
    'Motor gerilimi': (k) => k.set('Q1', { model: '2N2222' }).set('BTN1', { pressed: true }).V('M1'),
    'Baz akımı': (k) => k.set('Q1', { model: '2N2222' }).set('BTN1', { pressed: true }).I('R1'),
    // hücre tek anlamlı basamakla yazılı (0,06 V)
    'V_CE (doyum)': [(k) => k.set('Q1', { model: '2N2222' }).set('BTN1', { pressed: true }).V('Q1'), 0.08],
    'Motor akımı (R1 = 10 kΩ)': (k) => k.set('Q1', { model: '2N2222' }).set('R1', { resistance: 10000 }).set('BTN1', { pressed: true }).I('M1'),
  },
  'Zener regülatör': {
    'Zener gerilimi V_Z': (k) => k.V('VM1'),
    'R1 akımı': (k) => k.I('R1'),
    'LED (yük) akımı': (k) => k.I('LED1'),
    'Zener akımı': (k) => k.I('DZ1'),
    'V_Z (pil 15 V)': (k) => k.set('V1', { voltage: 15 }).V('VM1'),
    'V_Z (pil 9 V)': (k) => k.set('V1', { voltage: 9 }).V('VM1'),
  },
  Blink: {
    'LED akımı (13 HIGH)': (k) => k.run(0.2).I('LED1'),
    '13. pinin gerilimi (HIGH)': (k) => k.run(0.2).pin(13).v,
    'Yanıp sönme periyodu': (k) => k.period('LED1'),
    'Periyot (delay 100)': (k) => k.edit('delay(500)', 'delay(100)').period('LED1'),
  },
  'Trafik ışığı': {
    'Tam döngü süresi': (k) => k.period('LED1'),
    'Kırmızının yanma süresi': (k) => k.onTime('LED1'),
    'Sarının yanma süresi': (k) => k.onTime('LED2'),
    'Kırmızı LED akımı': (k) => k.run(0.5).I('LED1'),
    'Yeşil LED akımı': (k) => (k.until(() => k.lit('LED3')), k.I('LED3')),
  },
  'Butonla LED': {
    '2. pin gerilimi (buton boşta)': (k) => k.run(0.1).pin(2).v,
    'LED akımı (buton basılı)': (k) => k.run(0.1).set('BTN1', { pressed: true }).run(0.1).I('LED1'),
    'Buton akımı (basılı)': (k) => k.run(0.1).set('BTN1', { pressed: true }).run(0.1).I('BTN1'),
    'Üç basıştan sonra sayaç': (k) => k.run(0.1).press('BTN1').press('BTN1').press('BTN1').num(/sayisi: (\d+)/g),
  },
  Potansiyometre: {
    'A0 gerilimi (konum %50)': (k) => k.run(0.3).pin(14).v,
    'ADC değeri (konum %50)': (k) => k.run(0.3).num(/A0 = (\d+)/g),
    '9. pinin PWM doluluğu (konum %50)': (k) => k.run(0.3).pin(9).duty * 100,
    'LED’in ortalama akımı (konum %50)': (k) => k.run(0.3).I('LED1'),
    'ADC değeri (konum %80)': (k) => k.set('POT1', { position: 80 }).run(0.5).num(/A0 = (\d+)/g),
  },
  'Kayan ışık': {
    'Bir LED’in yanma süresi': (k) => k.onTime('LED3'),
    'Uçtaki LED1’in tekrar süresi': (k) => k.period('LED1'),
    'Kırmızı LED akımı (LED1)': (k) => (k.until(() => k.lit('LED1')), k.I('LED1')),
    'Beyaz LED akımı (LED6)': (k) => (k.until(() => k.lit('LED6')), k.I('LED6')),
  },
  '7 segment sayaç': {
    'Bir segmentin akımı': (k) => k.run(0.2).I('R1'),
    'Göstergenin toplam akımı (“8”)': (k) => k.run(6.8).I('DS1'),
    'Göstergenin toplam akımı (“1”)': (k) => k.run(1).I('DS1'),
    '0’dan 9’a bir turun süresi': (k) => {
      k.run(0.2).until(() => !k.lit('R4')); // d segmenti yalnız 1, 4 ve 7’de söner
      const t0 = k.sim.time;
      k.until(() => k.lit('R4')); // 2
      for (let i = 0; i < 3; i++) {
        k.until(() => !k.lit('R4'));
        if (i < 2) k.until(() => k.lit('R4'));
      }
      return k.sim.time - t0;
    },
  },
  'Buzzer melodisi': {
    'İlk notanın frekansı (Do)': (k) => k.run(0.1).pin(8).tone,
    'Son notanın frekansı (Do, bir oktav yukarı)': (k) => k.run(2.2).pin(8).tone,
    'Buzzer’ın ortalama akımı': (k) => k.run(0.1).I('BZ1'),
    'Ezginin tekrar süresi': (k) => {
      const first = () => k.pin(8).tone === 262;
      k.until(() => !first());
      k.until(first);
      const t0 = k.sim.time;
      k.until(() => !first());
      k.until(first);
      return k.sim.time - t0;
    },
  },
  'Pi LED (RPi.GPIO)': {
    'LED akımı': (k) => k.run(0.2).I('LED1'),
    'GPIO17 gerilimi (HIGH)': (k) => k.run(0.2).pin(17).v,
    'Yanıp sönme periyodu': (k) => k.period('LED1'),
    'LED akımı (100 Ω ile)': (k) => k.set('R1', { resistance: 100 }).run(0.2).I('LED1'),
  },
  'Pi buton (gpiozero)': {
    'GPIO2 gerilimi (buton boşta)': (k) => k.run(0.1).pin(2).v,
    'LED akımı (buton basılı)': (k) => k.set('BTN1', { pressed: true }).run(0.2).I('LED1'),
    'GPIO17 gerilimi (buton basılı)': (k) => k.set('BTN1', { pressed: true }).run(0.2).pin(17).v,
  },
  'Pico Blink': {
    'LED akımı': (k) => k.run(0.2).I('LED1'),
    'GP15 gerilimi (HIGH)': (k) => k.run(0.2).pin(15).v,
    'Yanıp sönme periyodu': (k) => k.period('LED1'),
    'Periyot (sleep 0.1)': (k) => k.edit('time.sleep(0.5)', 'time.sleep(0.1)').period('LED1'),
  },
  'Pico potansiyometre': {
    'GP26 gerilimi (konum %40)': (k) => k.run(0.3).pin(26).v,
    'read_u16 değeri (konum %40)': (k) => k.run(0.3).num(/ADC: (\d+)/g),
    'GP15 PWM doluluğu (konum %40)': (k) => k.run(0.3).pin(15).duty * 100,
    'LED’in ortalama akımı (konum %100)': (k) => k.set('POT1', { position: 100 }).run(0.5).I('LED1'),
  },
  'Pico servo': {
    'Bir gidiş-dönüşün süresi': (k) => {
      const zero = () => k.r('SV1').target < 1;
      k.until(() => !zero());
      k.until(zero);
      const t0 = k.sim.time;
      k.until(() => !zero());
      k.until(zero);
      return k.sim.time - t0;
    },
    '90° için PWM doluluğu': (k) => (k.until(() => Math.abs(k.r('SV1').target - 90) < 1), k.pin(15).duty * 100),
    'Servo akımı (dönerken)': (k) => (k.run(0.2).until(() => k.I('SV1') > 0.05), k.I('SV1')),
    'Servo akımı (beklerken)': (k) => (k.run(0.2).until(() => k.I('SV1') < 0.05), k.I('SV1')),
    'Ulaşılan en büyük açı': (k) => {
      let a = 0;
      for (let i = 0; i < 180; i++) a = Math.max(a, k.run(0).r('SV1').angle);
      return a;
    },
  },
  'Pi mesafe uyarısı': {
    'Yazılan mesafe (engel 50 cm)': (k) => k.run(0.5).num(/Mesafe: (\d+)/g),
    'Yazılan mesafe (engel 20 cm)': (k) => k.set('US1', { distance: 20 }).run(0.5).num(/Mesafe: (\d+)/g),
    'LED akımı (engel 20 cm)': (k) => k.set('US1', { distance: 20 }).run(0.5).I('LED1'),
    'Sensörün akımı': (k) => k.run(0.5).I('US1'),
  },
  'Gerilim bölücü (voltmetreyle)': {
    'R2 gerilimi (çıkış)': (k) => k.V('VM1'),
    'R1 gerilimi': (k) => k.V('R1'),
    'Bölücünün akımı': (k) => k.I('R1'),
    'Çıkış (R2’ye paralel 1 kΩ yük)': (k) => {
      k.add('resistor', { resistance: 1000 }, ['R2', 0], ['R2', 1]);
      return k.V('VM1');
    },
  },
  'Merdiven otomatiği (iki komütatör)': {
    'Ampul akımı (A–A)': (k) => k.I('L1'),
    'Ampul gücü (A–A)': (k) => k.P('L1'),
    'Ampul akımı (B–B)': (k) => k.set('S1', { toB: true }).set('S2', { toB: true }).I('L1'),
    'Ampul akımı (A–B)': (k) => k.set('S2', { toB: true }).I('L1'),
  },
  'Pilleri seri ve paralel bağlama': {
    'Seri çiftin gerilimi (VM1)': (k) => k.V('VM1'),
    'L1 akımı (seri çift)': (k) => k.I('L1'),
    'Paralel çiftin gerilimi (VM2)': (k) => k.V('VM2'),
    'L2 akımı (paralel çift)': (k) => k.I('L2'),
    'V3’ün verdiği akım': (k) => k.I('V3'),
  },
  'Sigorta ve kısa devre': {
    'Normal akım': (k) => k.I('F1'),
    'Pilin uç gerilimi (normal)': (k) => k.V('V1'),
    'Kısa devre akımı (sigorta 10 A)': (k) => k.set('F1', { rating: 10 }).set('BTN1', { pressed: true }).I('F1'),
    'Pilin içinde ısıya dönen güç (kısa devrede)': (k) => k.set('F1', { rating: 10 }).set('BTN1', { pressed: true }).I('V1') ** 2 * 1.5,
  },
  'Kondansatörle yavaş sönen LED': {
    'LED akımı (anahtar kapalı)': (k) => k.run(3).I('LED1'),
    'C1 gerilimi (anahtar kapalı)': (k) => k.run(3).V('C1'),
    'LED akımı (açıldıktan 2,2 s sonra)': (k) => k.run(3).set('S1', { closed: false }).run(2.2 - 1 / 60).I('LED1'),
  },
  'Potansiyometreyle LED parlaklığı': {
    'LED akımı (konum %0)': (k) => k.set('POT1', { position: 0 }).I('LED1'),
    'LED akımı (konum %20)': (k) => k.I('LED1'),
    'LED akımı (konum %50)': (k) => k.set('POT1', { position: 50 }).I('LED1'),
    'LED akımı (konum %100)': (k) => k.set('POT1', { position: 100 }).I('LED1'),
  },
  'Diyotun iletim yönü (iki LED)': {
    'LED1 akımı (D1 doğru yönde)': (k) => k.I('LED1'),
    'D1 gerilimi': (k) => k.V('D1'),
    'R1 gerilimi': (k) => k.V('R1'),
    'LED2 akımı (D2 ters)': (k) => k.I('LED2'),
  },
  'Butonlarla VE / VEYA': {
    'LED1 akımı (BTN1 ve BTN2 basılı)': (k) => k.set('BTN1', { pressed: true }).set('BTN2', { pressed: true }).I('LED1'),
    'LED1 akımı (yalnız BTN1 basılı)': (k) => k.set('BTN1', { pressed: true }).I('LED1'),
    'LED2 akımı (yalnız BTN3 basılı)': (k) => k.set('BTN3', { pressed: true }).I('LED2'),
    'LED2 akımı (BTN3 ve BTN4 basılı)': (k) => k.set('BTN3', { pressed: true }).set('BTN4', { pressed: true }).I('LED2'),
  },
  'Transistörlü evirici (DEĞİL kapısı)': {
    'LED akımı (buton boşta)': (k) => k.I('LED1'),
    'Q1 kollektör gerilimi (buton boşta)': (k) => k.V('Q1'),
    'Kollektör akımı (buton basılı)': (k) => k.set('BTN1', { pressed: true }).I('R3'),
    'Baz akımı (buton basılı)': (k) => k.set('BTN1', { pressed: true }).I('R1'),
    'LED akımı (buton basılı)': (k) => k.set('BTN1', { pressed: true }).I('LED1'),
  },
  'DIP anahtarla RGB renk karıştırma': {
    'Kırmızı akımı (R1)': (k) => k.I('R1'),
    'Mavi akımı (R3)': (k) => k.I('R3'),
    'Yeşil akımı (R2, 2. kol açılınca)': (k) => k.set('SW1', { s2: true }).I('R2'),
    'Toplam akım (kırmızı + mavi)': (k) => k.I('RGB1'),
    'Toplam akım (üç renk)': (k) => k.set('SW1', { s2: true }).I('RGB1'),
  },
  'LED bar voltmetre (5 LED)': {
    'Seri porttaki gerilim (konum %60)': (k) => k.run(0.3).num(/Gerilim: ([\d.]+)/g),
    'Yanan LED sayısı (konum %60)': (k) => k.run(0.3).num(/LED: (\d)/g),
    'Yeşil LED akımı (LED1)': (k) => k.run(0.3).I('LED1'),
    'Sarı LED akımı (LED3)': (k) => k.run(0.3).I('LED3'),
    'Beş LED’in toplam akımı (konum %100)': (k) => {
      k.set('POT1', { position: 100 }).run(0.5);
      return [1, 2, 3, 4, 5].reduce((a, i) => a + k.I('LED' + i), 0);
    },
  },
  'Butonla sayaç (debounce)': {
    'Beş basıştan sonra sayaç': (k) => {
      k.run(0.1);
      for (let i = 0; i < 5; i++) k.press('BTN1');
      return k.num(/Sayac: (\d+)/g);
    },
    'LED akımı (5. basıştan sonra)': (k) => {
      k.run(0.1);
      for (let i = 0; i < 5; i++) k.press('BTN1');
      return k.I('LED1');
    },
    'LED akımı (10. basıştan sonra)': (k) => {
      k.run(0.1);
      for (let i = 0; i < 10; i++) k.press('BTN1');
      return k.I('LED1');
    },
    'Buton akımı (basılı)': (k) => k.run(0.1).set('BTN1', { pressed: true }).I('BTN1'),
  },
  'NTC ile dijital termometre': {
    'A0 gerilimi (25 °C)': (k) => k.run(0.2).pin(14).v,
    'A0 gerilimi (40 °C)': (k) => k.set('TH1', { temperature: 40 }).run(0.2).pin(14).v,
    'NTC direnci (40 °C)': (k) => k.set('TH1', { temperature: 40 }).run(0.2).r('TH1').R,
    'Seri porttaki sıcaklık (40 °C)': (k) => k.set('TH1', { temperature: 40 }).run(0.6).num(/Sicaklik: ([\d.]+)/g),
    'LED akımı (40 °C)': (k) => k.set('TH1', { temperature: 40 }).run(0.6).I('LED1'),
  },
  'PIR hareket alarmı (LED + buzzer)': {
    '2. pinin gerilimi (hareket varken)': (k) => k.run(0.1).set('PIR1', { motion: true }).run(0.1).pin(2).v,
    'Alarmın süresi': (k) => {
      k.run(0.1).set('PIR1', { motion: true }).until(() => k.pin(8).tone > 0);
      return k.until(() => !k.pin(8).tone);
    },
    // döngü 20 ms’de bir baktığı için periyot ±20 ms oynayabilir
    'LED’in yanıp sönme periyodu': [(k) => k.run(0.1).set('PIR1', { motion: true }).period('LED1'), 0.06],
    'LED akımı (yanarken)': (k) => {
      k.run(0.1).set('PIR1', { motion: true }).until(() => k.lit('LED1'));
      return k.I('LED1');
    },
    'Buzzer frekansı': (k) => k.run(0.1).set('PIR1', { motion: true }).run(0.2).pin(8).tone,
  },
  'Arduino gece lambası (LDR + histerezis)': {
    'Işık sayısı (300 lx)': (k) => k.run(0.2).num(/Isik: (\d+)/g),
    'Işık sayısı (10 lx)': (k) => k.set('LDR1', { lux: 10 }).run(0.5).num(/Isik: (\d+)/g),
    'Işık sayısı (R1 = 2,2 kΩ, 30 lx)': (k) => k.set('R1', { resistance: 2200 }).set('LDR1', { lux: 30 }).run(0.5).num(/Isik: (\d+)/g),
    'Lamba akımı (karanlıkta)': (k) => k.set('LDR1', { lux: 0 }).run(0.5).I('LED1'),
  },
  'Pi trafik ışığı (gpiozero)': {
    'Tam döngü süresi': (k) => k.period('LED1'),
    'Kırmızının yanma süresi': (k) => (k.until(() => !k.lit('LED1')), k.onTime('LED1')),
    'Yeşilin yanma süresi': (k) => k.onTime('LED3'),
    'Kırmızı LED akımı': (k) => k.run(1).I('LED1'),
    'Yeşil LED akımı': (k) => (k.until(() => k.lit('LED3')), k.I('LED3')),
  },
  'Pi hareket alarmı (PIR + buzzer)': {
    'Buzzer akımı (alarmda)': (k) => k.run(0.1).set('PIR1', { motion: true }).run(0.3).I('BZ1'),
    'GPIO18 gerilimi (alarmda)': (k) => k.run(0.1).set('PIR1', { motion: true }).run(0.3).pin(18).v,
    'LED akımı (alarmda)': (k) => k.run(0.1).set('PIR1', { motion: true }).run(0.3).I('LED1'),
    // program çıkışı 0,1 s’de bir yokladığı için ±0,1 s oynayabilir
    'Hareket bitince alarmın sürmesi': [(k) => {
      k.run(0.1).set('PIR1', { motion: true }).run(1).set('PIR1', { motion: false });
      return k.until(() => !k.lit('LED1'));
    }, 0.06],
  },
  'Pi butonlu servo kilit (AngularServo)': {
    'GPIO17 PWM doluluğu (0°)': (k) => k.run(0.3).pin(17).duty * 100,
    'GPIO17 PWM doluluğu (90°)': (k) => k.run(0.3).press('BTN1').run(0.3).pin(17).duty * 100,
    'Kol açısı (kilitli)': (k) => k.run(0.5).press('BTN1').run(0.5).r('SV1').angle,
    'Servo akımı (dönerken)': (k) => {
      k.run(0.5).set('BTN1', { pressed: true }).until(() => k.I('SV1') > 0.05);
      return k.I('SV1');
    },
    'LED akımı (kilitli)': (k) => k.run(0.5).press('BTN1').run(0.3).I('LED1'),
  },
  'Pi LCD termometre (DHT11 + RPLCD)': {
    'Okunan sıcaklık': (k) => k.run(0.5).num(/T=(\d+)/g),
    'Okunan nem': (k) => k.run(0.5).num(/H=%(\d+)/g),
    'LCD akımı': (k) => k.run(0.5).I('LCD1'),
    'DHT11 akımı': (k) => k.run(0.5).I('DHT1'),
    'İki okuma arasındaki süre': (k) => {
      k.run(0.5).until(() => k.count(/T=/g) === 2);
      const t0 = k.sim.time;
      k.until(() => k.count(/T=/g) === 3);
      return k.sim.time - t0;
    },
  },
  'Pico gece lambası (LDR + PWM)': {
    'GP26 gerilimi (300 lx)': (k) => k.run(0.3).pin(26).v,
    'Işık sayısı (300 lx)': (k) => k.run(0.3).num(/Isik: (\d+)/g),
    'GP26 gerilimi (10 lx)': (k) => k.set('LDR1', { lux: 10 }).run(0.5).pin(26).v,
    'GP15 PWM doluluğu (10 lx)': (k) => k.set('LDR1', { lux: 10 }).run(0.5).pin(15).duty * 100,
    'LED’in ortalama akımı (10 lx)': (k) => k.set('LDR1', { lux: 10 }).run(0.5).I('LED1'),
  },
  'Renk kodlu dirençlerle üç parlaklıkta LED': {
    'A1 (R1 = 470 Ω)': (k) => k.I('A1'),
    'A2 (R2 = 1 kΩ)': (k) => k.I('A2'),
    'A3 (R3 = 4,7 kΩ)': (k) => k.I('A3'),
    'Pilden çekilen toplam akım': (k) => k.out('V1'),
  },
  'Güç direnciyle 12 V ısıtıcı (P = V²/R)': {
    'Akım (12 V)': (k) => k.I('A1'),
    'Isıtıcının gücü (12 V)': (k) => k.P('Isıtıcı'),
    'Isıtıcının gücü (6 V)': (k) => k.set('PS1', { voltage: 6 }).P('Isıtıcı'),
    'Isıtıcının gücü (15 V)': (k) => k.set('PS1', { voltage: 15 }).P('Isıtıcı'),
  },
  'Breadboard’da dört LED: üst ve alt yarıyı besleme': {
    'LED1 akımı (kırmızı)': (k) => k.I('LED1'),
    'LED3 akımı (yeşil, alt yarı)': (k) => k.I('LED3'),
    'LED4 akımı (mavi, alt yarı)': (k) => k.I('LED4'),
    'Pilden çekilen toplam akım': (k) => k.out('V1'),
    'Toplam akım (+ köprüsü sökülünce)': (k) => k.cut('top+', 'bot+').out('V1'),
  },
  'Ortalamalı voltmetre (hata ayıklayıcıyla izle)': {
    'Seri porttaki ortalama (konum %50)': (k) => k.run(0.5).num(/Ortalama: (\d+)/g),
    'Seri porttaki gerilim (konum %75)': (k) => k.set('POT1', { position: 75 }).run(0.7).num(/Gerilim: ([\d.]+)/g),
    '9. pinin PWM doluluğu (konum %50)': (k) => k.run(0.5).pin(9).duty * 100,
    'LED’in ortalama akımı (konum %50)': (k) => k.run(0.5).I('LED1'),
    'İki yazdırma arasındaki süre': (k) => {
      k.run(0.1).until(() => k.count(/Ortalama/g) === 2);
      const t0 = k.sim.time;
      k.until(() => k.count(/Ortalama/g) === 3);
      return k.sim.time - t0;
    },
  },
  'Çalışma süresi sayacı (değişken türleri)': {
    'LED akımı': (k) => k.run(0.2).I('LED1'),
    'Yanıp sönme periyodu': (k) => k.period('LED1'),
    '“Sure 00:00:10” yazan ilk satırdaki tur': (k) => Number(/Sure 00:00:10 {2}Tur: (\d+)/.exec(k.run(10.3).log())[1]),
    '36. saniyede “Saat” değeri': (k) => k.run(36.2).num(/Saat: ([\d.]+)/g),
  },
  'Pil test cihazı: if / else if ile üç LED': {
    'A0 gerilimi (pil 9 V)': (k) => k.run(0.2).pin(14).v,
    'Seri porttaki pil gerilimi (pil 9 V)': (k) => k.run(0.2).num(/Pil: ([\d.]+)/g),
    'Pilden çekilen akım (pil 9 V)': (k) => k.run(0.2).out('V1'),
    'Yeşil LED akımı (pil 9 V)': (k) => k.run(0.2).I('LED1'),
    'Sarı LED akımı (pil 7,5 V)': (k) => k.set('V1', { voltage: 7.5 }).run(0.5).I('LED2'),
  },
  'Gereksinimden prototipe: üç LED’li el feneri': {
    'Bir LED’in akımı': (k) => k.I('LED1'),
    'Toplam akım (A1)': (k) => k.I('A1'),
    'R1 gerilimi': (k) => k.V('R1'),
    'Toplam akım (pil 3,9 V)': (k) => k.set('V1', { voltage: 3.9 }).I('A1'),
  },
  'Güvenilir buton: dış pull-up ve RC debounce': {
    '2. pin gerilimi (buton boşta)': (k) => k.run(0.1).pin(2).v,
    'R1 akımı (buton basılı)': (k) => k.run(0.1).set('BTN1', { pressed: true }).run(0.1).I('R1'),
    '2. pinin 3,16 V’a dolma süresi (C1 = 10 µF)': (k) => {
      k.set('C1', { capacitance: 10 }).run(0.3).set('BTN1', { pressed: true }).run(0.1);
      const t0 = k.sim.time;
      k.set('BTN1', { pressed: false }).until(() => k.V('C1') >= 5 * (1 - Math.exp(-1)));
      return k.sim.time - t0;
    },
    'LED akımı (1. basıştan sonra)': (k) => k.run(0.1).press('BTN1').I('LED1'),
    'Üç basıştan sonra sayaç': (k) => k.run(0.1).press('BTN1').press('BTN1').press('BTN1').num(/BASILDI: (\d+)/g),
  },
};

const names = PROJECTS.filter((p) => projectBatch(p) === 'prj-a').map((p) => p.name);

test('prj-a: her projenin föyü ve ölçüm tablosu var', () => {
  assert.deepEqual(Object.keys(LABS).sort(), [...names].sort());
  assert.deepEqual(Object.keys(M).sort(), [...names].sort());
});

for (const name of names) {
  test(`prj-a: ${name}`, () => {
    const lab = LABS[name];
    if (!LOG) assert.ok(lab, 'föy yok');
    for (const [row, m] of Object.entries(M[name] || {})) {
      const [fn, tol] = Array.isArray(m) ? m : [m, TOL];
      const got = fn(open(name));
      const line = lab?.expected.find((x) => x[0] === row);
      if (LOG) console.log(`${name} | ${row} | ${line?.[1]} | ${line?.[2]} | ölçülen ${got} | sapma ${line && labError(line[1], line[2])?.toFixed(1)}%`);
      else {
        assert.ok(line, `föyde satır yok: ${row}`);
        const cell = labNumber(line[2]);
        assert.ok(cell, `sayı okunamadı: ${line[2]}`);
        // 0 yazan hücrede yalnız mikroamper altı sızıntı kabul edilir
        assert.ok(Math.abs(got - cell.v) <= (tol * Math.abs(cell.v) || 1e-6), `${row}: ölçülen ${got}, föyde ${line[2]}`);
      }
    }
    // tablodaki sayısal her simülasyon hücresinin bir ölçümü olmalı
    if (!LOG) for (const x of lab.expected.slice(1)) if (labNumber(x[2])?.v) assert.ok(M[name]?.[x[0]], `ölçümü yok: ${x[0]}`);
  });
}
