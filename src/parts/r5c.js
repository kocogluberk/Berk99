// r5c yeni parçalar: sensör modülleri (gerçek modül kartları).
// BME280, SHT31, AHT20, BMP180, MAX30102, MPU9250, AS5600, APDS9960, GP2Y1010, MQ-3, JSN-SR04T, SEN0189, PH-4502C,
// ZMPT101B, SCT-013, CCS811. I2C modüllerin Arduino kütüphane bağlamaları src/mcu/r5c-libs.js içinde.
// Dışa aktarımlar kayıt dosyalarına bağlıdır (parts/index.js, datasheets.js, prices.js, i18n.js, ui/library.js).
import { clamp, stampNumeric, softmax, echoOut, echoDone } from './util.js';
import { row, power, drive, digitalOut, analogSensor, inputOf } from './v9.js';
import { gearCoef, gearCommit } from './basic.js';

const CAT = 'Modüller';
const load = (ctx, vcc, gnd, I, V = 3.3) => ctx.g(vcc, gnd, I / V);
/** Uç voltajı (GND'ye göre); boşta ise null */
const pinV = (S, t, g) => (S.floating(t) || S.floating(g) ? null : S.v(t) - S.v(g));
const supplyWarn = (lo, hi, what) => (c, st, r) =>
  r.V > hi ? `${c.label}: besleme ${r.V.toFixed(1)} V > ${hi} V — ${what}` : r.V > 0.5 && r.V < lo ? `${c.label}: besleme ${r.V.toFixed(1)} V — en az ${lo} V gerekir.` : null;

// ---------------------------------------------------------------- yardımcı fizik

/** MQ-3: Rs/R0 ≈ (c / 0,4 mg/L)^−0,641 (datasheet eğrisi 0,1 → 2,4; 10 → 0,13); kart RL ile bölücü */
export const mq3Frac = (mgL) => {
  const rsRl = 2.37 * Math.pow(Math.max(0.01, mgL) / 0.4, -0.641);
  return 1 / (1 + rsRl);
};
/** SEN0189 bulanıklık → çıkış gerilimi (5 V beslemede); DFRobot eğrisi NTU = −1120,4 V² + 5742,3 V − 4352,9 tersi */
export function turbidityV(ntu) {
  const n = clamp(Number(ntu) || 0, 0, 3000);
  const a = 1120.4;
  const b = 5742.3;
  const disc = b * b - 4 * a * (4352.9 + n);
  return (b + Math.sqrt(Math.max(0, disc))) / (2 * a);
}
export const ntuOf = (V) => clamp(-1120.4 * V * V + 5742.3 * V - 4352.9, 0, 3000);
/** PH-4502C: PO = VCC/2 − 0,05916·3·(pH − 7)·(T/298,15)  (Nernst eğimi × ~3 kazanç) */
export const phVolt = (pH, tC, vcc = 5) => vcc / 2 - 0.1775 * (pH - 7) * ((tC + 273.15) / 298.15);
/** GP2Y1010: Vo = Voc + 0,5 V / (0,1 mg/m³) (5 V), doyma ≈ 3,6 V */
export const dustV = (mg) => Math.min(0.9 + 5 * Math.max(0, mg), 3.6);

// SCT-013 mıknatıslanma zaman sabiti (f_c = 1/(2π·τ) ≈ 0,32 Hz) ve i_m iç düğümünün ölçeği (V/A)
const CT_TAU = 0.5;
const IM_K = 1000;

// Tepe izleyici: ≈ 0,2 s zaman sabitiyle söner (adım sayısından bağımsız).
const peakDecay = (S) => (S.dt ? Math.exp(-S.dt / 0.2) : 0);

export const PARTS = [
  // ---------------------------------------------------------------- BME280
  {
    type: 'bme280',
    name: 'Sıcaklık, nem ve basınç sensörü (BME280)',
    prefix: 'BME',
    category: CAT,
    desc: 'Bosch BME280: tek yongada sıcaklık (±1 °C), bağıl nem (±%3) ve hava basıncı (±1 hPa). I2C adresi SDO ucuyla: GND/boşta 0x76, VCC 0x77. Mor GY-BME280 kartı 3,3 V’tur (regülatörsüz). Adafruit_BME280 ile okunur; begin() varsayılan 0x77 arar.',
    terminals: row(['VCC', 'GND', 'SCL', 'SDA', 'CSB', 'SDO']),
    prunable: true,
    defaults: () => ({ temp: 22, hum: 45, pressure: 1013 }),
    schema: [
      { key: 'temp', label: 'Sıcaklık', kind: 'range', unit: '°C', min: -40, max: 85, step: 0.5 },
      { key: 'hum', label: 'Bağıl nem', kind: 'range', unit: '%', min: 0, max: 100, step: 1 },
      { key: 'pressure', label: 'Basınç', kind: 'range', unit: 'hPa', min: 300, max: 1100, step: 1 },
    ],
    stamp(ctx, c, st, e) {
      const [vcc, gnd, , , csb, sdo] = e.nodes;
      load(ctx, vcc, gnd, 0.0007);
      ctx.g(csb, vcc, 1 / 10000); // kart üstü CSB çekme: HIGH → I2C kipi
      ctx.g(sdo, gnd, 1 / 10000); // SDO kart üstü çekme: boşta 0x76
    },
    report(c, st, S) {
      const V = power(S, 0, 1);
      const csb = pinV(S, 4, 1);
      const sdo = pinV(S, 5, 1);
      return { V, I: 0, P: 0, addr: sdo != null && sdo > 0.5 * V && V > 1 ? 0x77 : 0x76, i2c: csb == null || csb > 0.5 * V };
    },
    warn(c, st, r) {
      if (r.V > 3.6) return `${c.label}: besleme ${r.V.toFixed(1)} V — GY-BME280 kartı regülatörsüzdür, BME280 en çok 3,6 V (mutlak 4,25 V). 3,3 V’a bağla.`;
      if (r.V > 1.7 && !r.i2c) return `${c.label}: CSB LOW — açılışta CSB LOW olursa yonga SPI kipine geçer, I2C’den görünmez.`;
      return r.V > 0.5 && r.V < 1.71 ? `${c.label}: besleme ${r.V.toFixed(1)} V — en az 1,71 V gerekir.` : null;
    },
  },
  // ---------------------------------------------------------------- SHT31
  {
    type: 'sht31',
    name: 'Hassas sıcaklık ve nem sensörü (SHT31)',
    prefix: 'SHT',
    category: CAT,
    desc: 'Sensirion SHT31-DIS: ±0,3 °C ve ±%2 bağıl nem doğruluğunda dijital sensör; yoğuşmayı kurutmak için dahili ısıtıcısı var. I2C 0x44 (ADR boşta/GND), 0x45 (ADR → VIN). GY-SHT31-D kartı 2,4 – 5,5 V. Adafruit_SHT31 ile okunur.',
    terminals: row(['VIN', 'GND', 'SCL', 'SDA', 'ADR', 'ALR']),
    prunable: true,
    defaults: () => ({ temp: 23, hum: 50 }),
    schema: [
      { key: 'temp', label: 'Sıcaklık', kind: 'range', unit: '°C', min: -40, max: 125, step: 0.1 },
      { key: 'hum', label: 'Bağıl nem', kind: 'range', unit: '%', min: 0, max: 100, step: 0.5 },
    ],
    stamp(ctx, c, st, e) {
      const [vin, gnd, , , adr, alr] = e.nodes;
      load(ctx, vin, gnd, 0.0008);
      ctx.g(adr, gnd, 1 / 10000); // ADR kart üstü çekme
      ctx.g(alr, gnd, 1 / 100000); // ALERT çıkışı: uyarı yok → LOW
    },
    report(c, st, S) {
      const V = power(S, 0, 1);
      const adr = pinV(S, 4, 1);
      return { V, I: 0, P: 0, addr: adr != null && adr > 0.5 * V && V > 1 ? 0x45 : 0x44 };
    },
    warn: supplyWarn(2.4, 5.5, 'GY-SHT31-D kartı en çok 5,5 V.'),
  },
  // ---------------------------------------------------------------- AHT20
  {
    type: 'aht20',
    name: 'Sıcaklık ve nem sensörü (AHT20)',
    prefix: 'AHT',
    category: CAT,
    desc: 'Aosong AHT20: kalibre edilmiş dijital sıcaklık (±0,3 °C) ve bağıl nem (±%2) sensörü, DHT11/DHT22’nin I2C’li modern karşılığı. Sabit adres 0x38. Kart 2,0 – 5,5 V. Adafruit_AHTX0 (getEvent) ya da AHT20 kütüphanesiyle okunur.',
    terminals: row(['VIN', 'GND', 'SCL', 'SDA']),
    prunable: true,
    defaults: () => ({ temp: 23, hum: 50 }),
    schema: [
      { key: 'temp', label: 'Sıcaklık', kind: 'range', unit: '°C', min: -40, max: 85, step: 0.1 },
      { key: 'hum', label: 'Bağıl nem', kind: 'range', unit: '%', min: 0, max: 100, step: 0.5 },
    ],
    stamp(ctx, c, st, e) {
      load(ctx, e.nodes[0], e.nodes[1], 0.00098);
    },
    report(c, st, S) {
      return { V: power(S, 0, 1), I: 0, P: 0 };
    },
    warn: supplyWarn(2, 5.5, 'AHT20 kartı en çok 5,5 V.'),
  },
  // ---------------------------------------------------------------- BMP180
  {
    type: 'bmp180',
    name: 'Basınç sensörü (BMP180, GY-68)',
    prefix: 'BMP',
    category: CAT,
    desc: 'Bosch BMP180: hava basıncı (300 – 1100 hPa, ±0,12 hPa göreli) ve sıcaklık; basınçtan yükseklik hesaplanır (≈ 8,3 m / hPa). Sabit I2C adresi 0x77. GY-68 kartında 3,3 V regülatör var (VIN 3,3 – 5 V). Adafruit_BMP085 kütüphanesiyle okunur (BMP085 ile yazılım uyumlu).',
    terminals: row(['VIN', 'GND', 'SCL', 'SDA']),
    prunable: true,
    defaults: () => ({ temp: 22, pressure: 1013 }),
    schema: [
      { key: 'temp', label: 'Sıcaklık', kind: 'range', unit: '°C', min: -40, max: 85, step: 0.1 },
      { key: 'pressure', label: 'Basınç', kind: 'range', unit: 'hPa', min: 300, max: 1100, step: 0.5 },
    ],
    stamp(ctx, c, st, e) {
      load(ctx, e.nodes[0], e.nodes[1], 0.001, 5);
    },
    report(c, st, S) {
      return { V: power(S, 0, 1), I: 0, P: 0 };
    },
    warn: supplyWarn(3, 5.5, 'GY-68 kartının regülatörü en çok ≈ 6 V’a dayanır.'),
  },
  // ---------------------------------------------------------------- MAX30102
  {
    type: 'max30102',
    name: 'Nabız ve SpO₂ sensörü (MAX30102)',
    prefix: 'HR',
    category: CAT,
    desc: 'Maxim MAX30102: kırmızı (660 nm) ve kızılötesi (880 nm) LED + fotodiyot + 18 bit ADC. Parmaktan yansıyan ışığın atım başına değişiminden nabız, kırmızı/IR oranından kandaki oksijen doygunluğu (SpO₂) hesaplanır. I2C 0x57. SparkFun MAX3010x (MAX30105.h) kütüphanesiyle okunur. Tıbbi cihaz değildir.',
    terminals: row(['VIN', 'SCL', 'SDA', 'INT', 'IRD', 'RD', 'GND']),
    prunable: true,
    defaults: () => ({ finger: true, bpm: 72, spo2: 98 }),
    toggleKey: 'finger',
    schema: [
      { key: 'finger', label: 'Parmak', kind: 'toggle', on: '☝ Parmağı çek', off: '☝ Parmağı sensöre koy' },
      { key: 'bpm', label: 'Nabız', kind: 'range', unit: 'BPM', min: 40, max: 200, step: 1 },
      { key: 'spo2', label: 'Oksijen doygunluğu', kind: 'range', unit: '%', min: 80, max: 100, step: 1 },
    ],
    stamp(ctx, c, st, e) {
      const [vin, , , int, , , gnd] = e.nodes;
      load(ctx, vin, gnd, 0.006, 5); // LED darbeleri dahil ortalama
      ctx.g(int, vin, 1 / 4700); // INT açık drenaj, kart üstü 4,7 kΩ
    },
    report(c, st, S) {
      return { V: power(S, 0, 6), I: 0, P: 0, finger: !!c.props.finger, bpm: c.props.bpm };
    },
    warn: supplyWarn(1.8, 5.5, 'MAX30102 kartının regülatörleri en çok 5,5 V’a dayanır.'),
  },
  // ---------------------------------------------------------------- MPU9250
  {
    type: 'mpu9250',
    name: '9 eksen IMU (MPU-9250)',
    prefix: 'IMU',
    category: CAT,
    desc: 'TDK InvenSense MPU-9250: 3 eksen ivmeölçer + 3 eksen jiroskop + AK8963 3 eksen manyetometre (pusula). Füzyon algoritmasıyla yalpa (roll), yunuslama (pitch) ve manyetik kuzeye göre yön (yaw) bulunur. I2C 0x68 (AD0 boşta/GND), 0x69 (AD0 → VCC). GY-9250 kartı 3,3 – 5 V. MPU9250 (hideakitai) kütüphanesiyle okunur.',
    terminals: row(['VCC', 'GND', 'SCL', 'SDA', 'EDA', 'ECL', 'AD0', 'INT', 'NCS', 'FSYNC']),
    prunable: true,
    defaults: () => ({ roll: 0, pitch: 0, yaw: 0, temp: 25 }),
    schema: [
      { key: 'roll', label: 'Yalpa (roll, X)', kind: 'range', unit: '°', min: -180, max: 180, step: 1 },
      { key: 'pitch', label: 'Yunuslama (pitch, Y)', kind: 'range', unit: '°', min: -90, max: 90, step: 1 },
      { key: 'yaw', label: 'Yön (yaw, manyetik kuzeye göre)', kind: 'range', unit: '°', min: 0, max: 359, step: 1 },
      { key: 'temp', label: 'Yonga sıcaklığı', kind: 'range', unit: '°C', min: -40, max: 85, step: 1 },
    ],
    stamp(ctx, c, st, e) {
      const [vcc, gnd, , , , , ad0, , ncs, fsync] = e.nodes;
      load(ctx, vcc, gnd, 0.0037, 5);
      ctx.g(ad0, gnd, 1 / 10000); // AD0 kart üstü çekme → 0x68
      ctx.g(ncs, vcc, 1 / 10000); // nCS HIGH → I2C
      ctx.g(fsync, gnd, 1 / 10000);
    },
    report(c, st, S) {
      const V = power(S, 0, 1);
      const ad0 = pinV(S, 6, 1);
      return { V, I: 0, P: 0, addr: ad0 != null && ad0 > 0.5 * V && V > 1 ? 0x69 : 0x68 };
    },
    warn: supplyWarn(3, 5.5, 'GY-9250 kartının regülatörü en çok ≈ 6 V.'),
  },
  // ---------------------------------------------------------------- AS5600
  {
    type: 'as5600',
    name: 'Manyetik açı sensörü (AS5600)',
    prefix: 'ENC',
    category: CAT,
    desc: 'ams AS5600: yongadan 0,5 – 3 mm yukarıdaki çapsal mıknatısın açısını 12 bit (4096 adım, ≈ 0,088°) ölçen temassız döner kodlayıcı. OUT ucundan açıyla orantılı analog gerilim (0 – %100 VDD), I2C 0x36’dan sayısal açı. DIR: GND → saat yönünde artar, VDD → tersine. Mıknatıs yoksa ya da çok uzak/yakınsa durum bitleri uyarır. AS5600 (Rob Tillaart) kütüphanesiyle okunur.',
    terminals: row(['VCC', 'OUT', 'GND', 'DIR', 'SCL', 'SDA', 'GPO']),
    prunable: true,
    dynamic: true,
    defaults: () => ({ angle: 90, magnet: 'ok' }),
    schema: [
      { key: 'angle', label: 'Mıknatıs açısı', kind: 'range', unit: '°', min: 0, max: 359.9, step: 0.1 },
      {
        key: 'magnet',
        label: 'Mıknatıs',
        kind: 'select',
        options: [
          ['ok', 'Uygun mesafede (≈ 1 – 2 mm)'],
          ['weak', 'Çok uzak (alan zayıf)'],
          ['strong', 'Çok yakın (alan güçlü)'],
          ['none', 'Mıknatıs yok'],
        ],
      },
    ],
    stamp(ctx, c, st, e) {
      const [vcc, out, gnd, dir, , , gpo] = e.nodes;
      load(ctx, vcc, gnd, 0.0065, 5);
      ctx.g(dir, gnd, 1 / 10000); // DIR kart üstü çekme (≈): boşta saat yönü
      ctx.g(gpo, gnd, 1 / 100000);
      const vs = ctx.v(vcc) - ctx.v(gnd);
      const dv = ctx.v(dir) - ctx.v(gnd);
      const ccw = vs > 1 && dv > 0.5 * vs;
      const a = ((Number(c.props.angle) % 360) + 360) % 360;
      const raw = c.props.magnet === 'none' ? 0 : ccw ? (360 - a) % 360 : a;
      drive(ctx, out, gnd, vcc, raw / 360, 100);
    },
    report(c, st, S) {
      const V = power(S, 0, 2);
      const dir = pinV(S, 3, 2);
      return { V, I: 0, P: 0, out: S.v(1) - S.v(2), ccw: dir != null && V > 1 && dir > 0.5 * V, magnet: c.props.magnet };
    },
    warn(c, st, r) {
      if (r.V > 0.5 && c.props.magnet === 'none') return `${c.label}: mıknatıs algılanmıyor — yonganın tam üstüne 0,5 – 3 mm mesafede çapsal mıknatıs koy.`;
      return supplyWarn(3, 5.5, 'AS5600 en çok 5,5 V (mutlak 6 V).')(c, st, r);
    },
  },
  // ---------------------------------------------------------------- APDS9960
  {
    type: 'apds9960',
    name: 'Hareket, renk ve yakınlık sensörü (APDS-9960)',
    prefix: 'GST',
    category: CAT,
    desc: 'Broadcom APDS-9960: IR LED + dört yönlü fotodiyot dizisiyle el hareketi (yukarı/aşağı/sola/sağa), 0 – 255 yakınlık ve RGBC renk/ortam ışığı ölçer. I2C 0x39, INT açık drenaj kesme çıkışı. Kart 3,3 V’tur (VCC 2,4 – 3,6 V); VL IR LED beslemesidir (kart üstü köprüyle VCC’ye bağlı). Adafruit_APDS9960 ile okunur.',
    terminals: row(['VL', 'GND', 'VCC', 'SDA', 'SCL', 'INT']),
    prunable: true,
    defaults: () => ({ proximity: 0, gesture: 'none', color: 'white' }),
    schema: [
      { key: 'proximity', label: 'Yakınlık (0 uzak – 255 çok yakın)', kind: 'range', unit: '', min: 0, max: 255, step: 1 },
      {
        key: 'gesture',
        label: 'El hareketi',
        kind: 'select',
        options: [
          ['none', 'Hareket yok'],
          ['up', '⬆ Yukarı'],
          ['down', '⬇ Aşağı'],
          ['left', '⬅ Sola'],
          ['right', '➡ Sağa'],
        ],
      },
      {
        key: 'color',
        label: 'Önündeki yüzey / ışık',
        kind: 'select',
        options: [
          ['white', 'Beyaz'],
          ['red', 'Kırmızı'],
          ['green', 'Yeşil'],
          ['blue', 'Mavi'],
          ['yellow', 'Sarı'],
          ['dark', 'Karanlık'],
        ],
      },
    ],
    stamp(ctx, c, st, e) {
      const [vl, gnd, vcc, , , int] = e.nodes;
      load(ctx, vcc, gnd, 0.0008);
      ctx.g(vl, vcc, 1 / 0.5); // PS köprüsü: VL = VCC
      ctx.g(int, vcc, 1 / 10000); // INT kart üstü çekme
    },
    report(c, st, S) {
      return { V: power(S, 2, 1), I: 0, P: 0, proximity: c.props.proximity, gesture: c.props.gesture };
    },
    warn: supplyWarn(2.4, 3.6, 'APDS-9960 kartı 3,3 V’tur (mutlak 3,8 V); 5 V yongayı bozar.'),
  },
  // ---------------------------------------------------------------- GP2Y1010AU0F
  {
    type: 'gp2y1010',
    name: 'Optik toz sensörü (Sharp GP2Y1010AU0F)',
    prefix: 'PM',
    category: CAT,
    desc: 'Sharp GP2Y1010AU0F: kızılötesi LED ve fototransistörlü hava kanalı; içinden geçen toz parçacıklarının saçtığı ışıkla analog gerilim üretir (≈ 0,5 V / 0,1 mg/m³). LED ucu LOW iken LED yanar; ölçüm her 10 ms’de 0,32 ms’lik darbenin 0,28 ms’sinde alınır. V-LED’e 150 Ω seri direnç ve 220 µF kondansatör gerekir.',
    terminals: row(['V-LED', 'LED-GND', 'LED', 'S-GND', 'VO', 'VCC']),
    dynamic: true,
    defaults: () => ({ dust: 0.05 }),
    schema: [{ key: 'dust', label: 'Toz yoğunluğu', kind: 'range', unit: 'mg/m³', min: 0, max: 0.8, step: 0.01 }],
    initState: () => ({ active: false }),
    tick(c, st, sim) {
      // LED ucu bir kart pinine bağlıysa darbeli sürüldüğü varsayılır; değilse LOW'a çekili mi?
      const net = sim.netOfTerm(c, 2);
      const byPin = net != null && sim.boardPinsOnNet(net).length > 0;
      const lv = inputOf(sim, c, 2, 5).level;
      st.active = byPin || lv === 0;
    },
    stamp(ctx, c, st, e) {
      const [vled, ledg, led, sg, vo, vcc] = e.nodes;
      load(ctx, vcc, sg, 0.011, 5); // ≈ 11 mA
      ctx.g(led, vcc, 1 / 47000); // LED girişi boşta HIGH (LED sönük)
      if (st.active) ctx.g(vled, ledg, 1 / 6000); // LED kolu: darbeli ≈ 20 mA × 0,032 doluluk eşdeğeri
      const vs = ctx.v(vcc) - ctx.v(sg);
      const frac = st.active && vs > 1 ? (dustV(c.props.dust) * (vs / 5)) / vs : 0.02;
      drive(ctx, vo, sg, vcc, frac, 1000);
    },
    report(c, st, S) {
      const direct = !S.floating(0) && !S.floating(5) && Math.abs(S.v(0) - S.v(5)) < 1e-6;
      return { V: power(S, 5, 3), I: 0, P: 0, vo: S.v(4) - S.v(3), active: !!st.active, direct };
    },
    warn(c, st, r) {
      if (r.direct && r.V > 1) return `${c.label}: V-LED doğrudan VCC’ye bağlı — LED’i korumak için 150 Ω seri direnç ve V-LED ile LED-GND arasına 220 µF kondansatör koy.`;
      if (r.V > 0.5 && !r.active) return `${c.label}: LED ucu sürülmüyor (boşta HIGH, LED sönük) — LED’i bir kart pinine bağla ve LOW darbe ver.`;
      return supplyWarn(4.5, 5.5, 'GP2Y1010 en çok 7 V’a dayanır; çalışma 5 ± 0,5 V.')(c, st, r);
    },
  },
  // ---------------------------------------------------------------- MQ-3
  analogSensor({
    type: 'mq3',
    name: 'Alkol sensörü (MQ-3)',
    prefix: 'MQ',
    desc: 'SnO₂ ısıtmalı yarı iletken alkol (etanol) buharı sensörü: 0,05 – 10 mg/L. Alkol arttıkça direnci düşer, AO gerilimi yükselir; DO, trimpot eşiği aşılınca LOW. Isıtıcısı ~150 mA çeker, ilk kullanımda 24 – 48 saat ön ısıtma önerilir. Alkolmetre değildir.',
    prop: 'alcohol',
    label: 'Alkol buharı',
    unit: 'mg/L',
    min: 0.05,
    max: 10,
    step: 0.05,
    def: 0.1,
    aoFrac: (v) => mq3Frac(v),
    trig: (v, th) => mq3Frac(v) * 100 > th,
    current: 0.15,
  }),
  // ---------------------------------------------------------------- JSN-SR04T
  {
    type: 'jsnsr04t',
    name: 'Su geçirmez ultrasonik sensör (JSN-SR04T)',
    prefix: 'US',
    category: CAT,
    desc: 'Kablolu, su geçirmez tek dönüştürücülü (verici + alıcı aynı) ultrasonik mesafe sensörü: 25 – 450 cm, ≈ 40 kHz. HC-SR04 ile aynı TRIG/ECHO zamanlaması (cm = µs / 58), fakat tek dönüştürücünün çınlaması yüzünden ≈ 25 cm kör bölgesi var. Su deposu seviyesi, otopark ve dış ortam için. NewPing ya da pulseIn ile okunur.',
    terminals: row(['5V', 'TRIG', 'ECHO', 'GND'], -1),
    prunable: true,
    drives: [[2, 0]], // ECHO, HIGH iken besleme gerilimindedir
    defaults: () => ({ distance: 100 }),
    schema: [{ key: 'distance', label: 'Hedef mesafesi', kind: 'range', unit: 'cm', min: 5, max: 600, step: 1 }],
    stamp(ctx, c, st, e) {
      load(ctx, e.nodes[0], e.nodes[3], 0.008, 5);
      echoOut(ctx, st, e.nodes[2], e.nodes[0], e.nodes[3]);
    },
    commit: echoDone,
    report(c, st, S) {
      return { V: power(S, 0, 3), I: 0, P: 0, distance: c.props.distance };
    },
    warn(c, st, r) {
      if (r.V > 0.5 && c.props.distance < 25) return `${c.label}: ${c.props.distance} cm kör bölgede (< 25 cm) — tek dönüştürücü çınlarken yankı alınamaz, okuma 0 ya da hatalı olur.`;
      return supplyWarn(3, 5.5, 'JSN-SR04T 3 – 5,5 V ile çalışır.')(c, st, r);
    },
  },
  // ---------------------------------------------------------------- SEN0189
  {
    type: 'sen0189',
    name: 'Bulanıklık sensörü (DFRobot SEN0189)',
    prefix: 'TU',
    category: CAT,
    desc: 'Sıvıdan geçen kızılötesi ışığın azalmasından bulanıklığı (NTU) ölçer: temiz suda ≈ 4,1 – 4,2 V, bulandıkça düşer (≈ 2,5 V @ 3000 NTU). Dönüştürücü kartta analog/dijital anahtarı var; dijital kipte trimpot eşiğine göre HIGH/LOW. Bulaşık/çamaşır makinesi, akvaryum, su arıtma.',
    terminals: row(['A', '+', '−']),
    defaults: () => ({ ntu: 10, mode: 'analog', threshold: 1000 }),
    schema: [
      { key: 'ntu', label: 'Bulanıklık', kind: 'range', unit: 'NTU', min: 0, max: 3000, step: 10 },
      {
        key: 'mode',
        label: 'Kart anahtarı',
        kind: 'select',
        options: [
          ['analog', 'A (analog çıkış)'],
          ['digital', 'D (dijital, eşikli)'],
        ],
      },
      { key: 'threshold', label: 'Dijital eşik (trimpot)', kind: 'range', unit: 'NTU', min: 0, max: 3000, step: 50 },
    ],
    stamp(ctx, c, st, e) {
      const [a, vcc, gnd] = e.nodes;
      load(ctx, vcc, gnd, 0.04, 5); // ≈ 40 mA (IR LED)
      if (c.props.mode === 'digital') digitalOut(ctx, a, gnd, vcc, Number(c.props.ntu) < Number(c.props.threshold));
      else drive(ctx, a, gnd, vcc, turbidityV(c.props.ntu) / 5, 1000);
    },
    report(c, st, S) {
      return { V: power(S, 1, 2), I: 0, P: 0, out: S.v(0) - S.v(2), ntu: c.props.ntu };
    },
    warn: supplyWarn(4.5, 5.5, 'SEN0189 5 V ile çalışır (eğri 5 V içindir).'),
  },
  // ---------------------------------------------------------------- PH-4502C
  {
    type: 'ph4502c',
    name: 'pH ölçüm kartı + sonda (PH-4502C)',
    prefix: 'PH',
    category: CAT,
    desc: 'Cam elektrotlu pH sondası (BNC) ve yükselteç kartı. Sonda Nernst denklemine göre 25 °C’de ≈ −59,16 mV/pH üretir; kart bunu ≈ 3 kat yükseltip VCC/2 çevresine kaydırır: PO ≈ 2,5 V @ pH 7, ≈ −0,18 V/pH. DO, pH sınır trimpotuna göre eşik çıkışı; TO kart üstü termistör çıkışı. pH 4 / 7 tampon çözeltileriyle kalibre edilir.',
    terminals: row(['TO', 'DO', 'PO', 'GND', 'GND2', 'V+']),
    dynamic: true,
    defaults: () => ({ ph: 7, temp: 25, limit: 10 }),
    schema: [
      { key: 'ph', label: 'Çözelti pH’ı', kind: 'range', unit: 'pH', min: 0, max: 14, step: 0.1 },
      { key: 'temp', label: 'Çözelti sıcaklığı', kind: 'range', unit: '°C', min: 0, max: 60, step: 1 },
      { key: 'limit', label: 'DO sınırı (pH, trimpot)', kind: 'range', unit: 'pH', min: 0, max: 14, step: 0.5 },
    ],
    stamp(ctx, c, st, e) {
      const [to, dO, po, gnd, gnd2, vcc] = e.nodes;
      load(ctx, vcc, gnd, 0.005, 5);
      ctx.g(gnd2, gnd, 1 / 0.05); // iki GND kart üstünde ortak
      const vs = Math.max(ctx.v(vcc) - ctx.v(gnd), 0);
      const p = Number(c.props.ph);
      const t = Number(c.props.temp);
      const vpo = clamp(phVolt(p, t, vs), 0.02, Math.max(vs - 1.4, 0.03)); // LM358 çıkış salınımı
      drive(ctx, po, gnd, vcc, vs > 1 ? vpo / vs : 0, 1000);
      // termistör bölücüsü (≈): 10 kΩ NTC (B 3950) + 10 kΩ
      const rt = 10000 * Math.exp(3950 * (1 / (t + 273.15) - 1 / 298.15));
      drive(ctx, to, gnd, vcc, rt / (rt + 10000), 10000);
      digitalOut(ctx, dO, gnd, vcc, !(p > Number(c.props.limit)), 1000);
    },
    report(c, st, S) {
      return { V: power(S, 5, 3), I: 0, P: 0, po: S.v(2) - S.v(3), ph: c.props.ph };
    },
    warn: supplyWarn(4.5, 5.5, 'PH-4502C 5 V ile çalışır.'),
  },
  // ---------------------------------------------------------------- ZMPT101B
  {
    type: 'zmpt101b',
    name: 'AC gerilim sensörü (ZMPT101B)',
    prefix: 'VS',
    category: CAT,
    desc: 'ZMPT101B 1:1 akım transformatörlü (2 mA) şebeke gerilimi ölçme modülü: L–N gerilimi seri dirençle küçük bir primer akıma çevrilir, sekonder LM358 ile yükseltilip VCC/2 çevresine bindirilir. OUT = VCC/2 + kazanç × v(t). Kazanç mavi trimpotla ayarlanır; ADC ile örnekleyip RMS hesaplanır. Yalıtımlıdır ama klemens tarafı şebekededir!',
    // 4 pin başlık bir kısa kenarda (z boyunca), şebeke klemensi (5,08 mm) karşı kenarda
    terminals: [
      { x: 4, z: -0.5, name: 'VCC' },
      { x: 4, z: 0, name: 'OUT' },
      { x: 4, z: 0.5, name: 'GND' },
      { x: -4, z: -0.5, name: 'L' },
      { x: -4, z: 0.5, name: 'N' },
    ],
    nonlinear: true,
    defaults: () => ({ gain: 3 }),
    schema: [{ key: 'gain', label: 'Kazanç (trimpot)', kind: 'range', unit: 'mV/V', min: 1, max: 10, step: 0.1 }],
    initState: () => ({ peak: 0 }),
    stamp(ctx, c, st, e) {
      const [vcc, out, gnd, l, n] = e.nodes;
      load(ctx, vcc, gnd, 0.004, 5);
      ctx.g(l, n, 1 / 115000); // primer seri direnç (≈ 230 V → 2 mA)
      const k = Number(c.props.gain) / 1000;
      stampNumeric(ctx, [vcc, gnd, out, l, n], (v) => {
        const vs = Math.max(0, v[0] - v[1]);
        const hi = Math.max(vs - 1.5, 0.05); // LM358 çıkışı VCC − 1,5 V’a kadar çıkar
        const raw = vs / 2 + k * (v[3] - v[4]);
        const tgt = v[1] + Math.min(Math.max(raw, 0.02), hi);
        const Iout = (v[2] - tgt) / 100; // ≈ 100 Ω çıkış
        const src = Math.max(0, -Iout);
        return [src, -src - Iout, Iout, 0, 0];
      });
    },
    report(c, st, S) {
      const vac = S.floating(3) || S.floating(4) ? 0 : S.v(3) - S.v(4);
      st.peak = Math.max(Math.abs(vac), (st.peak || 0) * peakDecay(S));
      return { V: power(S, 0, 2), I: 0, P: 0, out: S.v(1) - S.v(2), vac, peak: st.peak };
    },
    warn(c, st, r) {
      if (r.peak / Math.SQRT2 > 250) return `${c.label}: giriş ≈ ${(r.peak / Math.SQRT2).toFixed(0)} V RMS — ZMPT101B modülü en çok ≈ 250 V RMS için.`;
      if (r.V > 2 && r.peak * (Number(c.props.gain) / 1000) > r.V / 2 - 0.1) return `${c.label}: çıkış kırpılıyor — kazancı (trimpot) azalt; tepe VCC/2’yi aşmamalı.`;
      return supplyWarn(4.5, 5.5, 'modül 5 V ile çalışır.')(c, st, r);
    },
  },
  // ---------------------------------------------------------------- SCT-013
  {
    type: 'sct013',
    name: 'Ayrık çekirdekli akım trafosu (SCT-013)',
    prefix: 'CT',
    category: CAT,
    desc: 'YHDC SCT-013 kıskaç akım trafosu: kablo kesilmeden, tek iletkenin etrafına takılır; AC akımı yalıtımlı olarak ölçer (DC ölçmez). -030 sürümünde iç yük direnci vardır: 30 A → 1 V. -000 sürümü akım çıkışlıdır (100 A → 50 mA), dışına yük direnci (ör. 33 Ω) takılmalıdır. 3,5 mm jaklı kablo; ADC için VCC/2 ofset devresi gerekir.',
    // ölçülen iletkenin iki ucu kıskacın iki yanında; çıkış kablosunun soyulmuş uçları önde
    terminals: [
      { x: -3, z: -1, name: 'I+' },
      { x: 3, z: -1, name: 'I−' },
      { x: -0.25, z: 2.5, name: 'OUT' },
      { x: 0.25, z: 2.5, name: 'COM' },
    ],
    nonlinear: true,
    defaults: () => ({ model: '030' }),
    schema: [
      {
        key: 'model',
        label: 'Model',
        kind: 'select',
        options: [
          ['005', 'SCT-013-005 (5 A → 1 V)'],
          ['030', 'SCT-013-030 (30 A → 1 V)'],
          ['000', 'SCT-013-000 (100 A → 50 mA, yük direnci dışarıda)'],
        ],
      },
    ],
    initState: () => ({ ip: 0, peak: 0, im: 0 }),
    // Mıknatıslanma endüktansı: sekonder akımının bir kısmı (i_m) çekirdeği mıknatıslar ve çıkışa ulaşmaz.
    // τ·di_m/dt = i_s − i_m → çıkış = i_s − i_m, köşesi f_c = 1/(2π·τ) ≈ 0,3 Hz olan birinci dereceden yüksek
    // geçiren: 50 Hz’de genlik hatası ≈ %0,002, faz önü ≈ 0,36°; DC birincil akımda çıkış τ ile sıfıra söner.
    // i_m bir iç düğümün gerilimi olarak tutulur (IM_K V/A); böylece yük direncinden bağımsızdır.
    dynamic: true,
    internalNodes: () => 1,
    stamp(ctx, c, st, e) {
      const [ip, im, out, com] = e.nodes;
      const mn = e.internal[0];
      const Rp = 0.001;
      ctx.g(ip, im, 1 / Rp);
      const m = c.props.model;
      const N = m === '000' ? 2000 : m === '005' ? 1800 : 1800;
      const Rb = m === '000' ? 0 : m === '005' ? 1800 / 5 : 60; // iç yük direnci: tam ölçekte 1 V
      // i_m düğümü: 1 S toprağa + τ F kondansatör (geri Euler / Gear-2); DC çalışma noktasında v_m = K·i_s
      ctx.g(mn, -1, 1);
      if (ctx.dt) {
        if (st.x1 !== st.vm) {
          st.x1 = st.vm ?? 0;
          st.n2 = false;
        }
        const k = gearCoef(st, ctx.dt);
        ctx.g(mn, -1, (k.a * CT_TAU) / ctx.dt);
        ctx.i(mn, -1, (-CT_TAU / ctx.dt) * k.h);
      }
      stampNumeric(ctx, [ip, im, out, com, mn, -1], (v) => {
        const Is = (v[0] - v[1]) / Rp / N; // sekonder akımı
        const vo = v[2] - v[3];
        let I = -(Is - v[4] / IM_K); // OUT ucundan elemana giren: mıknatıslanma akımı düşülmüş kaynak akımı dışarı
        if (Rb > 0) I += vo / Rb;
        else I += vo / 1e5 + (softmax(vo - 22, 0, 0.2) - softmax(-vo - 22, 0, 0.2)) / 2; // ≈ 22 V koruma
        return [0, 0, I, -I, -IM_K * Is, IM_K * Is];
      });
    },
    commit(c, st, S, dt) {
      st.vm = S.int(0);
      gearCommit(st, st.vm, dt);
    },
    report(c, st, S) {
      const I = (S.v(0) - S.v(1)) / 0.001;
      const out = S.v(2) - S.v(3);
      st.peak = Math.max(Math.abs(I), (st.peak || 0) * peakDecay(S));
      st.outPeak = Math.max(Math.abs(out), (st.outPeak || 0) * peakDecay(S));
      return { V: 0, I, P: I * I * 0.001, out, peak: st.peak, outPeak: st.outPeak };
    },
    warn(c, st, r) {
      const full = { '005': 5, '030': 30, '000': 100 }[c.props.model] ?? 30;
      if (r.peak / Math.SQRT2 > full * 1.2) return `${c.label}: ≈ ${(r.peak / Math.SQRT2).toFixed(1)} A RMS — ölçüm aralığı ${full} A; çekirdek doyar, okuma kırpılır.`;
      if (c.props.model === '000' && r.outPeak > 5) return `${c.label}: SCT-013-000 yük dirençsiz — sekonder açık bırakılan akım trafosunda gerilim tehlikeli biçimde yükselir; OUT–COM arasına yük direnci (ör. 33 Ω) bağla.`;
      return null;
    },
  },
  // ---------------------------------------------------------------- CCS811
  {
    type: 'ccs811',
    name: 'Hava kalitesi sensörü (CCS811, eCO₂/TVOC)',
    prefix: 'AQ',
    category: CAT,
    desc: 'ScioSense (ams) CCS811: ısıtmalı metal oksit sensör + mikrodenetleyici; uçucu organik bileşikleri (TVOC, 0 – 1187 ppb) ölçer ve eşdeğer CO₂ (eCO₂, 400 – 8192 ppm) tahmin eder. I2C 0x5A (ADD → GND), 0x5B (ADD → VCC). WAK ucu LOW olmadan haberleşmez! CJMCU-811 kartı 3,3 V. Adafruit_CCS811 ile okunur; 20 dk ısınma, 48 saat ilk alıştırma.',
    terminals: row(['VCC', 'GND', 'SCL', 'SDA', 'WAK', 'INT', 'RST', 'ADD']),
    prunable: true,
    defaults: () => ({ eco2: 450, tvoc: 8 }),
    schema: [
      { key: 'eco2', label: 'eCO₂', kind: 'range', unit: 'ppm', min: 400, max: 8192, step: 10 },
      { key: 'tvoc', label: 'TVOC', kind: 'range', unit: 'ppb', min: 0, max: 1187, step: 1 },
    ],
    stamp(ctx, c, st, e) {
      const [vcc, gnd, , , , int, rst, add] = e.nodes;
      load(ctx, vcc, gnd, 0.03); // ısıtıcı: kip 1’de ≈ 30 mA
      ctx.g(int, vcc, 1 / 10000);
      ctx.g(rst, vcc, 1 / 10000);
      ctx.g(add, gnd, 1 / 10000); // (≈) kart üstü çekme → 0x5A
    },
    report(c, st, S) {
      const V = power(S, 0, 1);
      const wak = pinV(S, 4, 1);
      const add = pinV(S, 7, 1);
      const rst = pinV(S, 6, 1);
      return { V, I: 0, P: 0, wakLow: wak != null && wak < 0.3 * Math.max(V, 1), addr: add != null && V > 1 && add > 0.5 * V ? 0x5b : 0x5a, reset: rst != null && V > 1 && rst < 0.3 * V };
    },
    warn(c, st, r) {
      if (r.V > 3.6) return `${c.label}: besleme ${r.V.toFixed(1)} V — CJMCU-811 regülatörsüzdür, CCS811 en çok 3,6 V (mutlak 5,5 V).`;
      if (r.V > 1.8 && !r.wakLow) return `${c.label}: WAK ucu LOW değil — CCS811 uyku kipinde kalır, I2C’ye cevap vermez. WAK’ı GND’ye ya da LOW yapılan bir pine bağla.`;
      return r.V > 0.5 && r.V < 1.8 ? `${c.label}: besleme ${r.V.toFixed(1)} V — en az 1,8 V gerekir.` : null;
    },
  },
];

// ---------------------------------------------------------------- temel bilgi kartları

const S = (specs, pins, principle, usage, cautions) => ({ specs, pins, principle, usage, cautions });

export const SHEETS = {
  bme280: S(
    [['Sıcaklık', '−40 … +85 °C, ±1 °C (0 … 65 °C)'], ['Bağıl nem', '%0 – 100, ±%3 (%20 – 80)'], ['Basınç', '300 – 1100 hPa, ±1 hPa mutlak, ±0,12 hPa göreli'], ['Besleme (GY-BME280)', '1,71 – 3,6 V, ≈ 3,6 µA @ 1 Hz'], ['Arayüz', 'I2C (≤ 3,4 MHz) ya da SPI'], ['I2C adresi', '0x76 (SDO GND) / 0x77 (SDO VCC)'], ['Kılıf', 'LGA-8, 2,5 × 2,5 × 0,93 mm metal kapak']],
    { VCC: 'Besleme 1,71 – 3,6 V (kart regülatörsüz: 3,3 V’a bağla)', GND: 'Toprak', SCL: 'I2C saat (SPI’de SCK)', SDA: 'I2C veri (SPI’de SDI)', CSB: 'Çip seçme — HIGH/boşta: I2C, açılışta LOW: SPI', SDO: 'Adres biti (GND/boşta 0x76, VCC 0x77); SPI’de veri çıkışı' },
    'Piezo dirençli basınç zarı, kapasitif nem algılayıcısı ve diyot tabanlı sıcaklık sensörü tek yongadadır. Ham değerler ADC ile ölçülür, fabrikada yongaya yazılan kalibrasyon katsayılarıyla (trimming) sıcaklık dengelenmiş fiziksel değerlere çevrilir.',
    ['Hava istasyonu: sıcaklık, nem, basınç', 'Basınçtan yükseklik (drone, irtifa ölçer)', 'İç ortam iklim izleme, çiğ noktası hesabı'],
    ['Mor 6 pinli kart 3,3 V’tur; 5 V yongayı bozabilir.', 'Adafruit begin() varsayılan 0x77 arar; bu kartlar çoğunlukla 0x76’dır: bme.begin(0x76).', 'Kartı ısı kaynaklarından (regülatör, MCU) uzak tut; kendi ısınması sıcaklığı yükseltir.'],
  ),
  sht31: S(
    [['Sıcaklık', '−40 … +125 °C, ±0,3 °C (0 … 90 °C)'], ['Bağıl nem', '%0 – 100, ±%2 (%10 – 90)'], ['Tepki süresi (nem)', '8 s (τ63%)'], ['Besleme (kart)', '2,4 – 5,5 V, ≈ 0,8 mA ölçümde'], ['Isıtıcı', 'Dahili, ≈ 3,6 – 33 mW'], ['I2C adresi', '0x44 (ADR GND) / 0x45 (ADR VIN)'], ['Kılıf', 'DFN-8, 2,5 × 2,5 × 0,9 mm']],
    { VIN: 'Besleme 2,4 – 5,5 V', GND: 'Toprak', SCL: 'I2C saat', SDA: 'I2C veri', ADR: 'Adres seçimi: GND/boşta 0x44, VIN 0x45', ALR: 'Uyarı çıkışı (eşik aşılınca HIGH)' },
    'Kapasitif nem sensörü ve bant aralığı sıcaklık sensörü, 16 bit ADC ve kalibrasyon belleğiyle tek yongadadır. Her ölçüm CRC-8 ile korunarak I2C’den okunur; doğrusallaştırılmış sonuç RH = 100·S/65535, T = −45 + 175·S/65535 ile hesaplanır.',
    ['Hassas iklim izleme, sera ve inkübatör', 'Veri kaydedici, HVAC kontrolü', 'Yoğuşma riski olan ortamlar (ısıtıcıyla kurutma)'],
    ['Isıtıcı açıkken sıcaklık okuması yükselir; ölçümden önce kapat.', 'Sensör penceresini lehim akısı ve tozdan koru.', 'Uzun süre yüksek nemde kalırsa küçük bir sapma olur; ısıtıcıyla giderilir.'],
  ),
  aht20: S(
    [['Sıcaklık', '−40 … +85 °C, ±0,3 °C'], ['Bağıl nem', '%0 – 100, ±%2'], ['Çözünürlük', '0,01 °C, %0,024 RH (20 bit)'], ['Ölçüm süresi', '≈ 80 ms'], ['Besleme (kart)', '2,0 – 5,5 V, ≈ 980 µA ölçümde'], ['I2C adresi', '0x38 (sabit)'], ['Kılıf', 'DFN-6, 3 × 3 × 1,0 mm']],
    { VIN: 'Besleme 2,0 – 5,5 V', GND: 'Toprak', SCL: 'I2C saat', SDA: 'I2C veri' },
    'Kapasitif nem algılayıcısı ve sıcaklık sensörü ASIC’e bağlıdır; 0xAC komutuyla başlatılan ölçüm ≈ 80 ms sürer ve 20 bit nem, 20 bit sıcaklık verisi döner. RH = S/2²⁰ × 100, T = S/2²⁰ × 200 − 50.',
    ['DHT11/DHT22 yerine daha doğru, I2C’li ölçüm', 'Oda termostatı, nem göstergesi', 'Pil ile çalışan veri kaydedici'],
    ['Okuma aralığını ≥ 2 s tut; sık ölçüm kendi kendini ısıtır.', 'Adres sabittir; aynı hatta ikinci AHT20 için I2C çoklayıcı (TCA9548A) gerekir.', 'Lehimden sonra nem doğruluğu birkaç gün içinde oturur.'],
  ),
  bmp180: S(
    [['Basınç', '300 – 1100 hPa (+9000 … −500 m)'], ['Doğruluk', '±0,12 hPa göreli (≈ ±1 m), ±1 hPa mutlak'], ['Sıcaklık', '0 … 65 °C, ±0,5 °C'], ['Dönüşüm süresi', '4,5 ms (ULP) … 25,5 ms (UHR)'], ['Besleme (GY-68)', 'VIN 3,3 – 5 V (kart üstü 3,3 V regülatör)'], ['I2C adresi', '0x77 (sabit)'], ['Kılıf', 'LGA-7, 3,6 × 3,8 × 0,93 mm metal kapak']],
    { VIN: 'Besleme 3,3 – 5 V (kart üstü regülatöre)', GND: 'Toprak', SCL: 'I2C saat', SDA: 'I2C veri' },
    'Piezo dirençli basınç sensörünün ham değeri (UP) ve sıcaklık (UT) yongadaki 11 kalibrasyon katsayısıyla tam sayı aritmetiğinde dengelenir. Yükseklik uluslararası barometrik formülle hesaplanır: h = 44330·(1 − (p/p₀)^(1/5,255)).',
    ['Basit yükseklik ölçer, hava basıncı izleme', 'Hava durumu tahmini (basınç eğilimi)', 'Eski BMP085 projelerinin doğrudan yerine'],
    ['Üretimi durdurulmuştur; yeni tasarımda BMP280/BMP390 tercih et.', 'Yükseklik için deniz seviyesi basıncını (p₀) güncel hava raporundan al.', 'Rüzgâr ve güneş ışığı okumayı oynatır; sensörü delikli bir kutuda koru.'],
  ),
  max30102: S(
    [['LED’ler', 'Kırmızı 660 nm, IR 880 nm (0 – 50 mA, programlanır)'], ['ADC', '18 bit, 50 – 3200 örnek/s'], ['Örnek belleği', '32 örnekli FIFO'], ['Besleme (kart)', 'VIN 1,8 – 5,5 V (kart üstü 1,8 V ve 3,3 V regülatör)'], ['Akım', '≈ 600 µA (+ LED darbeleri)'], ['I2C adresi', '0x57'], ['Kılıf', 'OESIP-14, 5,6 × 3,3 × 1,55 mm, cam pencereli']],
    { VIN: 'Besleme 1,8 – 5,5 V', SCL: 'I2C saat', SDA: 'I2C veri', INT: 'Kesme çıkışı (açık drenaj, LOW etkin)', IRD: 'IR LED katodu (genellikle boş bırakılır)', RD: 'Kırmızı LED katodu (genellikle boş bırakılır)', GND: 'Toprak' },
    'LED’ler sırayla darbelenir; parmaktan geri saçılan ışık fotodiyotla ölçülür. Kan hacmi her kalp atımında arttığından IR sinyalinde küçük bir dalgalanma (AC) görülür: tepeler arası süre nabzı verir. Oksijenli hemoglobin kırmızıyı daha az soğurur; R = (ACkırmızı/DCkırmızı)/(ACIR/DCIR) oranından SpO₂ hesaplanır.',
    ['Nabız ölçer ve parmak oksimetresi denemeleri', 'Giyilebilir sağlık ve egzersiz projeleri', 'Yakınlık algılama (parmak var/yok)'],
    ['Tıbbi cihaz değildir; teşhis için kullanılamaz.', 'Parmağı sabit ve hafif bastırarak tut; hareket ve ortam ışığı sinyali bozar.', 'Bazı klon kartlarda I2C pull-up’lar 1,8 V’a bağlıdır; 5 V Arduino ile seviye sorununu kontrol et.'],
  ),
  mpu9250: S(
    [['İvmeölçer', '±2 / 4 / 8 / 16 g, 16 bit'], ['Jiroskop', '±250 / 500 / 1000 / 2000 °/s, 16 bit'], ['Manyetometre (AK8963)', '±4800 µT, 14/16 bit, 0,6 / 0,15 µT/LSB'], ['Besleme (GY-9250)', '3,3 – 5 V (kart üstü 3,3 V regülatör), ≈ 3,7 mA'], ['Arayüz', 'I2C 400 kHz / SPI 1 MHz (20 MHz okuma)'], ['I2C adresi', '0x68 (AD0 GND) / 0x69 (AD0 VCC); AK8963 0x0C'], ['Kılıf', 'QFN-24, 3 × 3 × 1 mm']],
    { VCC: 'Besleme 3,3 – 5 V', GND: 'Toprak', SCL: 'I2C saat (SPI SCLK)', SDA: 'I2C veri (SPI SDI)', EDA: 'Yardımcı I2C veri (harici sensör için)', ECL: 'Yardımcı I2C saat', AD0: 'Adres biti (GND/boşta 0x68, VCC 0x69); SPI’de SDO', INT: 'Kesme çıkışı', NCS: 'SPI çip seçme (HIGH/boşta: I2C)', FSYNC: 'Çerçeve eşitleme girişi (kullanılmıyorsa GND)' },
    'MEMS ivmeölçer yerçekimine göre eğimi, MEMS jiroskop dönüş hızını, AK8963 Hall manyetometresi dünya manyetik alanını ölçer. Madgwick/Mahony füzyon filtresi jiroskobu kısa süreli, ivmeölçer ve manyetometreyi uzun süreli doğru kabul ederek kaymayan yalpa, yunuslama ve yön açıları üretir.',
    ['Drone ve dengeleyici uçuş kartları', 'Yön göstergeli robot, AHRS', 'Hareket yakalama, VR kafa takibi'],
    ['Manyetometreyi kullanmadan önce sekiz çizerek kalibre et (sert/yumuşak demir düzeltmesi).', 'Motorlar, hoparlör ve demir parçalar yön okumasını saptırır.', 'MPU-9250 üretimden kalkmıştır; yeni tasarımlarda ICM-20948 kullanılır.'],
  ),
  as5600: S(
    [['Çözünürlük', '12 bit (4096 adım, ≈ 0,088°)'], ['Çıkış', 'Analog (%0 – 100 ya da %10 – 90 VDD) / PWM / I2C'], ['Mıknatıs', 'Çapsal (diametrik) Ø 6 × 2,5 mm, mesafe 0,5 – 3 mm'], ['Alan aralığı', '30 – 90 mT'], ['Besleme', '3,3 V ya da 5 V, ≈ 6,5 mA'], ['I2C adresi', '0x36 (sabit; AS5600L 0x40)'], ['Kılıf', 'SOIC-8, 4,9 × 3,9 mm']],
    { VCC: 'Besleme 3,3 – 5 V', OUT: 'Analog/PWM açı çıkışı', GND: 'Toprak', DIR: 'Dönüş yönü: GND → saat yönünde artar, VCC → tersine', SCL: 'I2C saat', SDA: 'I2C veri', GPO: 'Programlama ucu (OTP yakma); normalde boş' },
    'Yongadaki dört Hall elemanı mıknatısın alan vektörünün düzlemdeki yönünü ölçer; CORDIC hesaplayıcı X/Y bileşenlerinden açıyı bulur. Otomatik kazanç denetimi (AGC) mesafe değişimini dengeler; alan çok zayıf (MH) ya da çok güçlüyse (ML) durum bitleri uyarır.',
    ['Temassız potansiyometre ve döner düğme', 'Robot eklemi, gimbal ve step motor kapalı çevrim konum geri beslemesi', 'Rüzgâr yönü göstergesi'],
    ['Mıknatıs çapsal mıknatıslanmış olmalı (eksenel mıknatıs çalışmaz).', 'Mıknatısı yonganın tam ekseninde tut; eksen kayması doğrusallığı bozar.', 'GPO/OTP yazmaları yalnız 3 kez yapılabilir; denemede yakma (burn) komutu kullanma.'],
  ),
  apds9960: S(
    [['Hareket', '4 yön (yukarı, aşağı, sol, sağ), ≈ 10 – 20 cm'], ['Yakınlık', '0 – 255 (8 bit), ≈ 10 – 20 cm'], ['Renk / ışık', 'RGBC 16 bit, UV ve IR süzgeçli'], ['IR LED', '950 nm, 12,5 – 100 mA darbe'], ['Besleme', 'VCC 2,4 – 3,6 V, ≈ 0,8 mA etkin'], ['I2C adresi', '0x39 (sabit)'], ['Kılıf', '3,94 × 2,36 × 1,35 mm optik modül']],
    { VL: 'IR LED beslemesi (kart üstü PS köprüsüyle VCC’ye bağlı)', GND: 'Toprak', VCC: 'Besleme 2,4 – 3,6 V', SDA: 'I2C veri', SCL: 'I2C saat', INT: 'Kesme çıkışı (açık drenaj, LOW etkin)' },
    'IR LED darbelenir, yansıyan ışık dört yöne bakan fotodiyotlarla ölçülür; elin geçişi sırasında hangi diyotun önce aydınlandığı hareketin yönünü verir. Yakınlık, toplam yansımanın büyüklüğüdür. Ayrı RGBC fotodiyotları süzgeçlerle renk ve ortam ışığı ölçer.',
    ['El hareketiyle menü/ışık kontrolü', 'Telefon ekranı gibi yakınlık algılama', 'Renk tanıma ve ortam ışığına göre parlaklık'],
    ['5 V’a bağlama: VCC en çok 3,8 V.', 'Cam ya da şeffaf kapak arkasında IR yansıması yakınlığı bozar; ara bölme gerekir.', 'Hareket algısı güneş ışığında zayıflar.'],
  ),
  gp2y1010: S(
    [['Algılama', 'Toz yoğunluğu (≥ 0,8 µm parçacık)'], ['Duyarlılık', '0,5 V / (0,1 mg/m³) tipik'], ['Temiz hava çıkışı (Voc)', '0 – 1,5 V (tipik 0,9 V)'], ['Ölçüm aralığı', '≈ 0 – 0,5 mg/m³ (doğrusal)'], ['LED darbesi', '0,32 ms / 10 ms; örnekleme darbe başından 0,28 ms sonra'], ['Besleme', '5 ± 0,5 V, ≤ 20 mA'], ['Gövde', '46 × 30 × 17,6 mm, 6 uçlu JST (1,5 mm)']],
    { 'V-LED': 'LED beslemesi — 150 Ω ile 5 V’a, 220 µF ile LED-GND’ye', 'LED-GND': 'LED toprağı', LED: 'LED kontrol: LOW → LED yanar (darbe)', 'S-GND': 'Sinyal toprağı', VO: 'Analog çıkış (toz yoğunluğuyla artar)', VCC: 'Besleme 5 V' },
    'Gövdenin ortasındaki delikten geçen hava kanalına IR LED eğik açıyla ışık tutar; toz parçacıkları ışığı saçar, fototransistör bu saçılmayı algılar. Sinyal yükseltilir ve kısa LED darbesi sırasında örneklenmelidir; çıkış, darbe başlangıcından ≈ 0,28 ms sonra en büyüktür.',
    ['Hava temizleyici ve klima toz göstergesi', 'Sigara dumanı / iç ortam hava kalitesi', 'Basit PM izleme istasyonu'],
    ['LED’i sürekli yakma; 10 ms’de bir 0,32 ms darbe ver, analogRead’i darbe içinde yap.', 'Toz kanalı dikey konumda en iyi çalışır; deliği kapatma.', 'Mutlak doğruluk düşüktür; kalibre edilmiş PM2.5 sensörü (PMS5003, SDS011) ile karşılaştır.'],
  ),
  mq3: S(
    [['Algılanan gaz', 'Etanol (alkol) buharı; benzine az duyarlı'], ['Ölçüm aralığı', '0,05 – 10 mg/L'], ['Isıtıcı', '5 V ± 0,1 V, ≈ 150 mA (≈ 750 mW)'], ['Yük direnci (RL)', 'Ayarlanabilir, önerilen ≈ 200 kΩ (kartta çoğunlukla sabit)'], ['Ön ısınma', '24 – 48 saat (ilk kullanım), her açılışta ≈ 1 – 3 dk'], ['Modül çıkışları', 'AO (analog), DO (LM393 eşik, LOW etkin)'], ['Kart', '≈ 32 × 22 mm, 4 pin']],
    { VCC: 'Besleme 5 V (ısıtıcı dahil ≈ 150 mA)', GND: 'Toprak', DO: 'Dijital çıkış: eşik aşılınca LOW', AO: 'Analog çıkış: alkol arttıkça yükselir' },
    'Isıtılmış kalay dioksit (SnO₂) yüzeyine temiz havada oksijen tutunur ve iletkenliği düşürür. Alkol buharı bu oksijenle tepkimeye girince sensör direnci (Rs) düşer; kart üstü yük direnciyle kurulan gerilim bölücüde AO yükselir. Rs/R0 oranı derişimin kuvvet fonksiyonudur.',
    ['Alkol buharı algılama deneyleri', 'Etanol sızıntı / fermantasyon izleme', 'Eğitim amaçlı “nefes testi” projeleri'],
    ['Alkolmetre değildir; yasal ya da güvenlik kararı için kullanılamaz.', 'Isıtıcı sıcak olur ve USB portunun akımını zorlar; ayrı 5 V kaynak kullan.', 'Nem ve sıcaklık okumayı etkiler; R0’ı temiz havada kalibre et.'],
  ),
  jsnsr04t: S(
    [['Ölçüm aralığı', '25 – 450 cm (v2.0), kör bölge ≈ 25 cm'], ['Doğruluk', '≈ ±1 cm'], ['Frekans', '40 kHz'], ['Işın açısı', '≈ 75°'], ['Besleme', '3,0 – 5,5 V, < 8 mA çalışma'], ['Dönüştürücü', 'Su geçirmez Ø 22 mm başlık, 2,5 m kablo'], ['Kart', '≈ 41 × 28 mm, 4 pin + 2 pin sonda konnektörü']],
    { '5V': 'Besleme 3,0 – 5,5 V', TRIG: 'Tetik girişi: ≥ 10 µs HIGH darbe (v2.0’da ≈ 20 µs önerilir)', ECHO: 'Yankı çıkışı: süre = gidiş-dönüş zamanı', GND: 'Toprak' },
    'TRIG darbesiyle kart 40 kHz’lik bir ses patlaması üretir ve aynı dönüştürücü bu kez alıcı olarak yankıyı dinler. ECHO ucu yankı gelene kadar HIGH kalır; ses hızı ≈ 343 m/s olduğundan mesafe (cm) = süre (µs) / 58. Verici sustuktan sonra dönüştürücü bir süre çınladığından yakın yankılar kaybolur.',
    ['Su deposu ve kuyu seviyesi ölçümü', 'Otopark ve dış ortam engel algılama', 'Islak/tozlu ortamda robotlar'],
    ['25 cm’den yakın cisimler ölçülemez; sensörü hedefin en az 25 cm üstüne yerleştir.', 'Ardışık ölçümler arasında ≥ 50 ms bekle (yankıların sönmesi için).', 'Tank içinde duvar yankılarına dikkat: başlığı dar boru içinde kullanma.'],
  ),
  sen0189: S(
    [['Ölçülen', 'Bulanıklık (askıdaki parçacık), NTU'], ['Çıkış (analog)', '≈ 4,2 V (0 NTU) … ≈ 2,5 V (3000 NTU), 5 V besleme'], ['Çıkış (dijital)', 'HIGH/LOW, trimpot eşiği'], ['Tepki süresi', '< 500 ms'], ['Besleme', '5 V, ≤ 40 mA'], ['Çalışma sıcaklığı', '5 – 90 °C'], ['Sonda', 'Su geçirmez üst kısım hariç; kart 38 × 28 mm']],
    { A: 'Sinyal çıkışı (analog ya da dijital, kart anahtarına göre)', '+': 'Besleme 5 V', '−': 'Toprak' },
    'Sondanın iki kolu arasında bir IR LED ve karşısında bir fototransistör bulunur. Sıvıdaki parçacıklar ışığı saçar ve soğurur; bulanıklık arttıkça alıcıya ulaşan ışık, dolayısıyla çıkış gerilimi azalır. DFRobot eğrisi: NTU = −1120,4·V² + 5742,3·V − 4352,9 (2,5 – 4,2 V).',
    ['Bulaşık ve çamaşır makinesi durulama kontrolü', 'Akvaryum ve havuz suyu izleme', 'Su arıtma ve filtre tıkanma uyarısı'],
    ['Sondanın üst kısmı (kablo çıkışı) su geçirmez değildir; yalnız alt kolları sıvıya daldır.', 'Ortam ışığı ve hava kabarcıkları okumayı bozar; koyu bir kapta ölç.', 'Eğri 5 V ve belirli bir sonda içindir; temiz su ile kendi kalibrasyonunu yap.'],
  ),
  ph4502c: S(
    [['Ölçüm aralığı', 'pH 0 – 14'], ['Doğruluk', '≈ ±0,1 pH (25 °C, kalibre)'], ['Sonda eğimi', '≈ −59,16 mV/pH (25 °C, Nernst)'], ['Kart çıkışı (PO)', '≈ 2,5 V @ pH 7, ≈ −0,18 V/pH'], ['Tepki süresi', '≤ 1 dk'], ['Besleme', '5 ± 0,2 V, ≈ 5 – 10 mA'], ['Bağlantı', 'BNC sonda, 6 pin başlık, 2 trimpot']],
    { TO: 'Sıcaklık çıkışı (kart üstü termistör bölücüsü)', DO: 'pH sınır çıkışı (trimpotla ayarlı eşik)', PO: 'pH analog çıkışı', GND: 'Toprak', GND2: 'Toprak (ikinci uç, kart üstünde ortak)', 'V+': 'Besleme 5 V' },
    'Cam elektrotun ince zarı içindeki tampon ile ölçülen çözelti arasındaki H⁺ farkı bir gerilim oluşturur: E = E₀ − 2,303·RT/F·pH (25 °C’de 59,16 mV/pH). Yüksek empedanslı (≈ 100 MΩ) sonda gerilimi op-amp ile tamponlanır, yükseltilir ve 2,5 V ofsetle ADC aralığına taşınır.',
    ['Akvaryum, hidroponik ve havuz suyu pH izleme', 'Kimya ve biyoloji laboratuvarı deneyleri', 'Toprak ve içme suyu analizi'],
    ['Kullanmadan önce pH 7 ve pH 4 tampon çözeltisiyle kalibre et; ofset trimpotunu pH 7’de 2,5 V’a ayarla.', 'Cam ucu kurutma: kullanımlar arasında KCl saklama çözeltisinde tut.', 'Sonda kablosu yüksek empedanslıdır; uzatma, ıslatma ve motor kablolarının yanından geçirme.'],
  ),
  zmpt101b: S(
    [['Giriş', 'AC ≈ 0 – 250 V RMS, 50/60 Hz'], ['Transformatör', 'ZMPT101B, 2 mA : 2 mA, yalıtım 4 kV'], ['Çıkış', 'VCC/2 ± kazanç × v(t), analog'], ['Kazanç', 'Çok turlu trimpotla ayarlı'], ['Besleme', '5 V (3,3 V ile kısıtlı salınım), ≈ 4 mA'], ['Doğrusallık', '≈ %0,2 (transformatör)'], ['Kart', '≈ 49 × 19 mm, 2 pin klemens + 4 pin başlık']],
    { VCC: 'Besleme 5 V', OUT: 'Analog çıkış (VCC/2 çevresinde sinüs)', GND: 'Toprak', L: 'Şebeke faz girişi (klemens)', N: 'Şebeke nötr girişi (klemens)' },
    'L–N gerilimi kart üstü seri dirençle primerde ≈ 2 mA’lik bir akıma dönüşür; 1:1 akım transformatörü bunu yalıtarak sekondere aktarır. LM358 sekonder akımını gerilime çevirip yükseltir ve VCC/2 ofsetine bindirir. ADC ile periyot boyunca örneklenen değerlerden RMS hesaplanır ve kalibrasyon katsayısıyla volta çevrilir.',
    ['Şebeke gerilimi izleme ve enerji ölçer', 'Gerilim düşüklüğü/yüksekliği alarmı', 'SCT-013 ile birlikte güç ve güç faktörü ölçümü'],
    ['Klemens tarafı şebeke gerilimindedir: kutulu kullan, enerji varken dokunma.', 'Kazancı çıkış sinüsünün tepesi 0 V ve VCC − 1,5 V arasında kalacak biçimde ayarla.', 'Gerçek gerilimi bilinen bir multimetreyle karşılaştırarak kalibrasyon katsayısını bul.'],
  ),
  sct013: S(
    [['Giriş akımı', '-005: 5 A, -030: 30 A, -000: 100 A (RMS)'], ['Çıkış', '-005/-030: 0 – 1 V (iç yük direnci), -000: 0 – 50 mA'], ['Sarım oranı', '-000: 1:2000, -030: ≈ 1:1800'], ['Doğrusallık', '±%1 – 3 (%10 – 120 aralık)'], ['Yalıtım', '≥ 1 kV AC, 1 dk (dielektrik dayanım ≈ 6 kV)'], ['Çekirdek açıklığı', '13 × 13 mm'], ['Kablo', '1 m, 3,5 mm stereo jak']],
    { 'I+': 'Ölçülen iletkenin bir ucu (kıskacın içinden geçen tek tel)', 'I−': 'Ölçülen iletkenin diğer ucu', OUT: 'Çıkış (jak ucu, tip)', COM: 'Çıkış ortak ucu (jak gövdesi, sleeve)' },
    'Kıskacın ferrit çekirdeği ölçülen iletkeni tek sarımlı primer olarak çevreler; sekonder sarımda primer akımın 1/N’i kadar akım indüklenir. -030 sürümünde bu akım iç yük direncinde gerilime dönüşür (30 A → 1 V). Yalnız değişen (AC) akımda çalışır; DC akımda çıkış sıfırdır.',
    ['Ev enerji izleme (OpenEnergyMonitor, EmonLib)', 'Makine/kompresör çalışıyor mu algılama', 'Güneş inverteri ve şarj istasyonu akım ölçümü'],
    ['Kıskacı yalnız TEK iletkenin etrafına tak; faz + nötr birlikte geçerse alanlar birbirini götürür, okuma 0 olur.', 'SCT-013-000’ü yük direnci takılı değilken akım geçen kabloya takma: açık sekonder tehlikeli gerilim üretir.', 'ADC için çıkışı iki 10 kΩ + 10 µF ile VCC/2 ofsetine oturt; eksi yarım dalga kırpılmasın.'],
  ),
  ccs811: S(
    [['eCO₂', '400 – 8192 ppm (TVOC’tan hesaplanır)'], ['TVOC', '0 – 1187 ppb'], ['Ölçüm kipleri', '1 s, 10 s, 60 s, 250 ms (ham)'], ['Isınma', '≈ 20 dk her açılış, 48 saat ilk alıştırma'], ['Besleme', '1,8 – 3,6 V, ≈ 30 mA (kip 1, 1 s)'], ['I2C adresi', '0x5A (ADD GND) / 0x5B (ADD VCC); WAK LOW olmalı'], ['Kılıf', 'LGA-10, 2,7 × 4,0 × 1,1 mm']],
    { VCC: 'Besleme 1,8 – 3,6 V (CJMCU-811 regülatörsüz)', GND: 'Toprak', SCL: 'I2C saat (saat uzatma kullanır)', SDA: 'I2C veri', WAK: 'Uyandırma — LOW iken I2C etkin; GND’ye bağla', INT: 'Veri hazır / eşik kesmesi (açık drenaj, LOW etkin)', RST: 'Sıfırlama (LOW etkin)', ADD: 'Adres seçimi: GND 0x5A, VCC 0x5B' },
    'Metal oksit (MOX) algılayıcı ısıtıcıyla ≈ 300 °C’ye ısıtılır; uçucu organik bileşikler yüzey direncini düşürür. Yongadaki mikrodenetleyici bu direnç değişimini algoritmayla TVOC ve eşdeğer CO₂ değerine çevirir. Doğruluk için sıcaklık ve nem ENV_DATA ile bildirilmeli, taban çizgisi (baseline) saklanmalıdır.',
    ['İç ortam hava kalitesi göstergesi, havalandırma kontrolü', 'Ofis/sınıf “pencereyi aç” uyarısı', 'Akıllı ev ve hava temizleyici'],
    ['eCO₂ gerçek CO₂ ölçümü değildir (NDIR değil); gerçek CO₂ için SCD40/MH-Z19 kullan.', 'WAK ucunu boşta bırakma: sensör uyur ve I2C’de görünmez.', 'ESP8266 gibi saat uzatmayı iyi desteklemeyen kartlarda I2C hızını düşür.'],
  ),
};

export const PRICES = {
  bme280: 95,
  sht31: 140,
  aht20: 55,
  bmp180: 45,
  max30102: 85,
  mpu9250: 260,
  as5600: 70,
  apds9960: 110,
  gp2y1010: 190,
  mq3: 60,
  jsnsr04t: 220,
  sen0189: 380,
  ph4502c: 650,
  zmpt101b: 110,
  sct013: 320,
  ccs811: 330,
};

export const EN = {
  bme280: 'Temperature, humidity and pressure sensor (BME280)',
  sht31: 'Precision temperature and humidity sensor (SHT31)',
  aht20: 'Temperature and humidity sensor (AHT20)',
  bmp180: 'Pressure sensor (BMP180, GY-68)',
  max30102: 'Pulse oximeter sensor (MAX30102)',
  mpu9250: '9-axis IMU (MPU-9250)',
  as5600: 'Magnetic angle sensor (AS5600)',
  apds9960: 'Gesture, color and proximity sensor (APDS-9960)',
  gp2y1010: 'Optical dust sensor (Sharp GP2Y1010AU0F)',
  mq3: 'Alcohol sensor (MQ-3)',
  jsnsr04t: 'Waterproof ultrasonic sensor (JSN-SR04T)',
  sen0189: 'Turbidity sensor (DFRobot SEN0189)',
  ph4502c: 'pH meter board + probe (PH-4502C)',
  zmpt101b: 'AC voltage sensor (ZMPT101B)',
  sct013: 'Split-core current transformer (SCT-013)',
  ccs811: 'Air quality sensor (CCS811, eCO2/TVOC)',
};

export const GLYPHS = {
  bme280: '🌦️',
  sht31: '💧',
  aht20: '🌡️',
  bmp180: '⛰️',
  max30102: '❤️',
  mpu9250: '🧭',
  as5600: '🔄',
  apds9960: '👋',
  gp2y1010: '🌫️',
  mq3: '🍷',
  jsnsr04t: '📏',
  sen0189: '🥛',
  ph4502c: '🧪',
  zmpt101b: '〰️',
  sct013: '🔌',
  ccs811: '🍃',
};
