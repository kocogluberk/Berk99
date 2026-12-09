// r4 yeni parçalar (r4c): sensör, ölçüm, güç ve sürücü modülleri.
// DS18B20, MAX6675, INA219, ADS1115, MCP4725, VL53L0X, MT3608, TB6612FNG, RCWL-0516, YF-S201, PulseSensor, MLX90614.
// MCU ile konuşanların Arduino kütüphane bağlamaları src/mcu/libs.js (r4cClasses) içinde.
import { clamp, stampNumeric, softmin, softmax } from './util.js';
import { row, power, drive, digitalOut, inputOf } from './v9.js';

const CAT = 'Modüller';
const load = (ctx, vcc, gnd, I, V = 5) => ctx.g(vcc, gnd, I / V);

/** PWM fazına göre anlık seviye (v9 L298N ile aynı) */
function phaseLevel(ctx, inp, dflt = 0) {
  if (inp.duty != null) {
    const ph = ctx.sim?.pwmPhase;
    return ph == null ? inp.duty : ph < inp.duty ? 1 : 0;
  }
  return inp.level == null ? dflt : inp.level;
}

/** I2C sensör kartı ortak alanları */
const i2cSupplyWarn = (lo, hi, what) => (c, st, r) =>
  r.V > hi ? `${c.label}: besleme ${r.V.toFixed(1)} V > ${hi} V — ${what}` : r.V > 0.5 && r.V < lo ? `${c.label}: besleme ${r.V.toFixed(1)} V — en az ${lo} V gerekir.` : null;

// ---------------------------------------------------------------- MT3608 yükseltici: ortak hesap

const MT_ETA = 0.93;
const MT_ROUT = 0.05;
const MT_VF = 0.4; // çıkış Schottky diyotu (SS34) — boşta giriş çıkışa bu düşümle geçer
function mtTarget(vin, vset) {
  const pass = Math.max(0, vin - MT_VF);
  if (vin < 2) return pass; // UVLO: anahtarlama yok
  return softmax(vset, pass, 0.02);
}
function mtCurrents(v, vset) {
  const vin = v[0] - v[1];
  const target = v[1] + mtTarget(vin, vset);
  const Iout = (v[2] - target) / MT_ROUT; // OUT+ ucundan elemana giren akım (kaynak olunca negatif)
  const src = Math.max(0, -Iout);
  const pout = src * Math.max(v[2] - v[1], 0);
  const boost = vin > 1 ? pout / (MT_ETA * vin) : 0;
  const iin = Math.max(boost, src) + (vin >= 2 ? 0.0015 * Math.tanh(vin) : 0); // LED + IC boşta ~1,5 mA
  return { iin, Iout, src };
}

// ---------------------------------------------------------------- TB6612FNG

const TB_R = 0.25; // Ω — her MOSFET (üst + alt ≈ 0,5 Ω, datasheet Vsat 0,5 V @ 1 A)
/** Kanal modu: 'cw' (O1=VM, O2=GND), 'ccw', 'brake' (ikisi GND), 'stop' (yüksek empedans) */
function tbMode(in1, in2, pwm, stby) {
  if (!stby) return 'stop';
  if (in1 && in2) return 'brake';
  if (!in1 && !in2) return 'stop';
  if (!pwm) return 'brake';
  return in1 ? 'cw' : 'ccw';
}

// ---------------------------------------------------------------- PulseSensor dalga biçimi

/** Bir kalp atımı (faz 0..1) boyunca VCC/2 çevresindeki göreli genlik: sistolik tepe + dikrotik çentik */
export function pulseWave(p) {
  const gx = (c, w) => Math.exp(-(((p - c) / w) ** 2));
  return 0.17 * gx(0.12, 0.05) - 0.035 * gx(0.27, 0.04) + 0.045 * gx(0.36, 0.06) - 0.02 * gx(0.62, 0.2);
}

export const PARTS = [
  {
    type: 'ds18b20',
    name: 'Su geçirmez sıcaklık sensörü (DS18B20)',
    prefix: 'TS',
    category: CAT,
    desc: 'Paslanmaz çelik kılıflı dijital termometre (−55 … +125 °C, ±0,5 °C). 1-Wire: tek veri hattına birden çok sensör bağlanır. DQ ile VDD arasına 4,7 kΩ pull-up şart; yoksa okuma −127 °C olur. OneWire + DallasTemperature kütüphanesiyle okunur.',
    terminals: row(['VDD', 'DQ', 'GND']),
    prunable: true,
    defaults: () => ({ temp: 24 }),
    schema: [{ key: 'temp', label: 'Ölçülen sıcaklık', kind: 'range', unit: '°C', min: -55, max: 125, step: 0.5 }],
    stamp(ctx, c, st, e) {
      const [vdd, , gnd] = e.nodes;
      load(ctx, vdd, gnd, 0.001); // dönüşümde ~1 mA, beklemede < 1 µA
    },
    report(c, st, S) {
      const V = power(S, 0, 2);
      const dq = S.floating(1) ? null : S.v(1) - S.v(2);
      return { V, I: 0, P: 0, dq, pulled: dq != null && V > 2.9 && dq > 0.7 * V };
    },
    warn(c, st, r) {
      if (r.V > 6) return `${c.label}: besleme ${r.V.toFixed(1)} V — DS18B20 en çok 6 V’a dayanır.`;
      if (r.V >= 3 && r.dq != null && !r.pulled) return `${c.label}: DQ hattı ${r.dq.toFixed(2)} V — DQ ile VDD arasına 4,7 kΩ pull-up direnci gerekir (yoksa okuma −127 °C).`;
      if (r.V > 0.5 && r.V < 3) return `${c.label}: besleme ${r.V.toFixed(1)} V — en az 3,0 V gerekir.`;
      return null;
    },
  },
  {
    type: 'max6675',
    name: 'K tipi termokupl modülü (MAX6675)',
    prefix: 'TC',
    category: CAT,
    desc: 'K tipi termokuplun mikrovoltluk gerilimini soğuk uç dengelemesiyle 12 bit dijitale çevirir: 0 … 1024 °C, 0,25 °C çözünürlük. SPI benzeri salt okunur arayüz (SO, CS, SCK). Termokupl takılı değilse kütüphane NAN döndürür.',
    terminals: row(['GND', 'VCC', 'SCK', 'CS', 'SO']),
    prunable: true,
    defaults: () => ({ temp: 250, open: false }),
    schema: [
      { key: 'temp', label: 'Termokupl ucu sıcaklığı', kind: 'range', unit: '°C', min: 0, max: 1000, step: 1 },
      { key: 'open', label: 'Termokupl', kind: 'toggle', on: '🔌 Termokuplu tak', off: '✂ Termokuplu çıkar (açık devre)' },
    ],
    stamp(ctx, c, st, e) {
      const [gnd, vcc, sck, cs, so] = e.nodes;
      load(ctx, vcc, gnd, 0.0015);
      ctx.g(so, gnd, 1 / 1e6); // CS HIGH iken SO yüksek empedans
      void sck;
      void cs;
    },
    report(c, st, S) {
      return { V: power(S, 1, 0), I: 0, P: 0, temp: c.props.temp, open: !!c.props.open };
    },
    warn: i2cSupplyWarn(3, 5.5, 'MAX6675 en çok 5,5 V (mutlak 6 V).'),
  },
  {
    type: 'ina219',
    name: 'Akım / gerilim / güç modülü (INA219)',
    prefix: 'INA',
    category: CAT,
    desc: 'Yük akımı VIN+ → VIN− arasındaki 0,1 Ω şönt dirençten geçer; INA219 şönt gerilimini (±320 mV) ve VIN− ucundaki hat gerilimini (0 – 26 V) 12 bit ölçer, akımı ve gücü hesaplar. I2C 0x40 (A0/A1 köprüleriyle 0x41/0x44/0x45). Adafruit_INA219 ile okunur.',
    terminals: row(['VCC', 'GND', 'SCL', 'SDA', 'VIN−', 'VIN+']),
    prunable: true,
    defaults: () => ({ addr: 0x40 }),
    schema: [
      {
        key: 'addr',
        label: 'I2C adresi (A1/A0 köprüleri)',
        kind: 'select',
        options: [
          [0x40, '0x40 (köprüsüz)'],
          [0x41, '0x41 (A0)'],
          [0x44, '0x44 (A1)'],
          [0x45, '0x45 (A0 + A1)'],
        ],
      },
    ],
    stamp(ctx, c, st, e) {
      const [vcc, gnd, , , vm, vp] = e.nodes;
      load(ctx, vcc, gnd, 0.001, 3.3);
      ctx.g(vp, vm, 1 / 0.1); // R100 şönt
      ctx.g(vm, gnd, 1 / 320e3); // hat gerilimi girişi ≈ 320 kΩ
    },
    report(c, st, S) {
      const shunt = S.v(5) - S.v(4);
      const I = shunt / 0.1;
      return { V: power(S, 0, 1), I, P: I * I * 0.1, shunt, bus: S.v(4) - S.v(1) };
    },
    warn(c, st, r) {
      if (r.bus > 26) return `${c.label}: VIN gerilimi ${Math.max(r.bus, 0).toFixed(1)} V > 26 V — INA219 girişleri zarar görür.`;
      if (Math.abs(r.shunt) > 0.32) return `${c.label}: şönt gerilimi ${(r.shunt * 1000).toFixed(0)} mV — ölçüm sınırı ±320 mV (±3,2 A) aşıldı, okuma doyar.`;
      if (r.P > 0.25) return `${c.label}: 0,1 Ω şönt ${r.P.toFixed(2)} W harcıyor — 2512 şönt ~1 – 2 W’a kadar; uzun süre ısınır.`;
      return i2cSupplyWarn(3, 5.5, 'INA219 en çok 6 V.')(c, st, r);
    },
  },
  {
    type: 'ads1115',
    name: '16 bit ADC modülü (ADS1115)',
    prefix: 'ADC',
    category: CAT,
    desc: 'Dört kanallı 16 bit delta-sigma ADC: programlanabilir kazanç (±0,256 … ±6,144 V tam ölçek), 8 – 860 örnek/s. A0–A3 tek uçlu ya da fark ölçer. I2C adresi ADDR ucuyla: GND 0x48, VDD 0x49, SDA 0x4A, SCL 0x4B. Adafruit_ADS1115 ile okunur.',
    terminals: row(['VDD', 'GND', 'SCL', 'SDA', 'ADDR', 'ALRT', 'A0', 'A1', 'A2', 'A3']),
    prunable: true,
    defaults: () => ({}),
    stamp(ctx, c, st, e) {
      const [vdd, gnd, , , addr] = e.nodes;
      load(ctx, vdd, gnd, 0.0002, 3.3);
      ctx.g(addr, gnd, 1 / 10000); // kart üstü 10 kΩ çekme (boşta 0x48)
    },
    report(c, st, S) {
      const ain = [6, 7, 8, 9].map((t) => (S.floating(t) ? 0 : S.v(t) - S.v(1)));
      return { V: power(S, 0, 1), I: 0, P: 0, ain };
    },
    warn(c, st, r) {
      const hi = Math.max(...r.ain);
      const lo = Math.min(...r.ain);
      if (r.V > 0.5 && (hi > r.V + 0.3 || lo < -0.3)) return `${c.label}: analog giriş ${(hi > r.V + 0.3 ? hi : lo).toFixed(2)} V — GND − 0,3 V … VDD + 0,3 V dışına çıkmamalı.`;
      return i2cSupplyWarn(2, 5.5, 'ADS1115 en çok 5,5 V (mutlak 7 V).')(c, st, r);
    },
  },
  {
    type: 'mcp4725',
    name: '12 bit DAC modülü (MCP4725)',
    prefix: 'DAC',
    category: CAT,
    desc: 'Tek kanallı 12 bit dijital-analog çevirici: OUT = değer / 4096 × VDD, raydan raya tamponlu çıkış (kısa devre akımı ≤ ~24 mA). Ayar EEPROM’a yazılırsa açılışta geri yüklenir. I2C 0x62 (Adafruit) / 0x60 (genel modül), A0 HIGH ise +1. Adafruit_MCP4725 ile sürülür.',
    terminals: row(['VDD', 'GND', 'SCL', 'SDA', 'A0', 'OUT']),
    prunable: true,
    dynamic: true,
    nonlinear: true,
    defaults: () => ({ addr: 0x62, eeprom: 0 }),
    schema: [
      {
        key: 'addr',
        label: 'Temel I2C adresi',
        kind: 'select',
        options: [
          [0x62, '0x62 (Adafruit, MCP4725A1)'],
          [0x60, '0x60 (genel modül, MCP4725A0)'],
        ],
      },
      { key: 'eeprom', label: 'EEPROM’daki değer (açılış)', kind: 'range', unit: '', min: 0, max: 4095, step: 1 },
    ],
    initState: (c) => ({ code: clamp(Math.round(Number(c?.props?.eeprom) || 0), 0, 4095) }),
    stamp(ctx, c, st, e) {
      const [vdd, gnd, , , a0, out] = e.nodes;
      load(ctx, vdd, gnd, 0.0002);
      ctx.g(a0, gnd, 1 / 10000); // A0 kart üstü çekme direnci
      const frac = clamp((st.code ?? 0) / 4096, 0, 4095 / 4096);
      stampNumeric(ctx, [vdd, gnd, out], (v) => {
        const vs = Math.max(0, v[0] - v[1]);
        const target = v[1] + frac * vs;
        const Iout = 0.024 * Math.tanh((v[2] - target) / 0.024); // ~1 Ω, kısa devrede ≤ 24 mA
        const src = Math.max(0, -Iout);
        return [src, -src - Iout, Iout];
      });
    },
    report(c, st, S) {
      return { V: power(S, 0, 1), I: 0, P: 0, out: S.v(5) - S.v(1), code: st.code ?? 0 };
    },
    warn: i2cSupplyWarn(2.7, 5.5, 'MCP4725 en çok 5,5 V (mutlak 6,5 V).'),
  },
  {
    type: 'vl53l0x',
    name: 'Lazer mesafe sensörü (VL53L0X ToF)',
    prefix: 'TOF',
    category: CAT,
    desc: '940 nm görünmez lazerin (VCSEL) yansıyıp dönme süresinden mesafe ölçer: 30 – 1200 mm (uzun menzil ayarıyla ~2 m), ±%3. Rengin ve ışığın ultrasonik sensörden çok daha az etkilediği dar (25°) ışın. I2C 0x29, XSHUT LOW → kapalı. Pololu VL53L0X kütüphanesiyle okunur.',
    terminals: row(['VIN', 'GND', 'SCL', 'SDA', 'GPIO1', 'XSHUT']),
    prunable: true,
    defaults: () => ({ distance: 250, target: true }),
    schema: [
      { key: 'distance', label: 'Hedef mesafesi', kind: 'range', unit: 'mm', min: 20, max: 2500, step: 5 },
      { key: 'target', label: 'Hedef', kind: 'toggle', on: '✋ Hedefi kaldır (boşluk)', off: '✋ Önüne hedef koy' },
    ],
    stamp(ctx, c, st, e) {
      const [vin, gnd, , , gpio1, xshut] = e.nodes;
      load(ctx, vin, gnd, 0.019, 3.3); // ölçüm sırasında ~19 mA
      ctx.g(xshut, vin, 1 / 10000); // kart üstü 10 kΩ pull-up
      ctx.g(gpio1, vin, 1 / 10000);
    },
    report(c, st, S) {
      const V = power(S, 0, 1);
      const xs = S.floating(5) ? V : S.v(5) - S.v(1); // boşta: kart üstü pull-up → açık
      return { V, I: 0, P: 0, on: V >= 2.6 && xs > 1.0, distance: c.props.distance };
    },
    warn: i2cSupplyWarn(2.6, 5.5, 'GY-530 kartı en çok 5,5 V.'),
  },
  {
    type: 'mt3608',
    name: 'DC-DC yükseltici (MT3608)',
    prefix: 'DC',
    category: CAT,
    desc: 'Anahtarlamalı gerilim yükseltici (boost): 2 – 24 V girişten ayarlı en çok 28 V çıkış, ~%93 verim, ~2 A anahtar akımı (modül). Çıkış girişten düşük ayarlanamaz: trimpot girişin altına çekilirse çıkış ≈ giriş − 0,4 V (diyot) olur. Giriş akımı çıkış akımından büyüktür.',
    terminals: [...row(['VIN+', 'VIN−'], -0.5, -2), ...row(['VOUT+', 'VOUT−'], -0.5, 1.5)],
    nonlinear: true,
    defaults: () => ({ vout: 12 }),
    schema: [{ key: 'vout', label: 'Çıkış (trimpot)', kind: 'range', unit: 'V', min: 3, max: 28, step: 0.1 }],
    stamp(ctx, c, st, e) {
      const [inp, inm, outp, outm] = e.nodes;
      ctx.g(inm, outm, 1 / 0.01); // ortak toprak
      const vset = c.props.vout;
      stampNumeric(ctx, [inp, inm, outp], (v) => {
        const { iin, Iout } = mtCurrents(v, vset);
        return [iin, -iin - Iout, Iout];
      });
    },
    report(c, st, S) {
      const v = [S.v(0), S.v(1), S.v(2)];
      const { iin, src } = mtCurrents(v, c.props.vout);
      const vin = v[0] - v[1];
      const vo = S.v(2) - S.v(3);
      return { V: vo, I: src, P: Math.max(0, vin * iin - vo * src), vin, vout: vo, iin, iout: src };
    },
    warn(c, st, r) {
      if (r.vin > 24) return `${c.label}: giriş ${r.vin.toFixed(1)} V > 24 V sınırı!`;
      if (r.iin > 2) return `${c.label}: giriş akımı ${r.iin.toFixed(2)} A — modül ~2 A sürekli anahtar akımını aşıyor; çıkış düşer, IC ısınır.`;
      if (r.vin > 0.5 && r.vin < 2) return `${c.label}: giriş ${r.vin.toFixed(1)} V — MT3608 en az 2 V ister (anahtarlama yok).`;
      if (r.vin > 2 && c.props.vout < r.vin - 0.3) return `${c.label}: yükseltici düşüremez — ayar (${c.props.vout} V) girişten düşük; çıkış ≈ giriş − 0,4 V.`;
      return null;
    },
  },
  {
    type: 'tb6612',
    name: 'Çift motor sürücü (TB6612FNG)',
    prefix: 'MD',
    category: CAT,
    desc: 'MOSFET H köprülü iki kanallı DC motor sürücü: kanal başına 1,2 A sürekli (3,2 A tepe), VM 2,5 – 13,5 V, mantık 2,7 – 5,5 V. AIN1/AIN2 yön, PWMA hız (≤100 kHz). STBY LOW iken bütün çıkışlar kapalı. L298N’den farkı: ~0,5 V düşüm (L298N ~2 V), soğutucu gerekmez.',
    terminals: [...row(['VM', 'VCC', 'GND', 'AO1', 'AO2', 'BO2', 'BO1'], -1.5, -1.5), ...row(['PWMA', 'AIN2', 'AIN1', 'STBY', 'BIN1', 'BIN2', 'PWMB'], 1.5, -1.5)],
    dynamic: true,
    defaults: () => ({}),
    initState: () => ({ in: [{}, {}, {}, {}, {}, {}, {}], modes: ['stop', 'stop'], vcc: 5 }),
    tick(c, st, sim) {
      st.in = [7, 8, 9, 10, 11, 12, 13].map((t) => inputOf(sim, c, t, st.vcc > 1 ? st.vcc : 5));
    },
    stamp(ctx, c, st, e) {
      const [vm, vcc, gnd, ao1, ao2, bo2, bo1, pwma, ain2, ain1, stby, bin1, bin2, pwmb] = e.nodes;
      load(ctx, vcc, gnd, 0.0011);
      load(ctx, vm, gnd, 0.0002, 12);
      for (const k of [pwma, ain2, ain1, stby, bin1, bin2, pwmb]) ctx.g(k, gnd, 1 / 200000); // dahili 200 kΩ çekme
      const vl = ctx.v(vcc) - ctx.v(gnd);
      const lv = (k) => phaseLevel(ctx, st.in?.[k] || {}, 0);
      const on = vl > 2.7 ? lv(3) : 0;
      const chan = (o1, o2, i1, i2, p) => {
        const d = lv(p); // PWM: yüksekken sür, düşükken kısa fren
        const a = lv(i1) > 0.5;
        const b = lv(i2) > 0.5;
        const mode = tbMode(a, b, d > 0, on > 0.5);
        if (mode === 'stop') return mode;
        if (mode === 'brake') {
          ctx.g(o1, gnd, 1 / TB_R);
          ctx.g(o2, gnd, 1 / TB_R);
          return mode;
        }
        const [hi, lo] = mode === 'cw' ? [o1, o2] : [o2, o1];
        ctx.g(hi, vm, d / TB_R);
        if (d < 1) ctx.g(hi, gnd, (1 - d) / TB_R);
        ctx.g(lo, gnd, 1 / TB_R);
        return mode;
      };
      st.modes = [chan(ao1, ao2, 2, 1, 0), chan(bo1, bo2, 4, 5, 6)];
    },
    report(c, st, S) {
      st.vcc = S.v(1) - S.v(2);
      const ia = st.modes?.[0] === 'cw' ? S.v(4) - S.v(2) : st.modes?.[0] === 'ccw' ? S.v(3) - S.v(2) : 0;
      const ib = st.modes?.[1] === 'cw' ? S.v(5) - S.v(2) : st.modes?.[1] === 'ccw' ? S.v(6) - S.v(2) : 0;
      return {
        V: power(S, 0, 2),
        I: 0,
        P: 0,
        vcc: st.vcc,
        motorA: S.v(3) - S.v(4),
        motorB: S.v(6) - S.v(5),
        iA: Math.abs(ia) / TB_R,
        iB: Math.abs(ib) / TB_R,
        modes: st.modes,
      };
    },
    warn(c, st, r) {
      if (r.V > 13.5) return `${c.label}: VM ${r.V.toFixed(1)} V > 13,5 V (mutlak 15 V) — TB6612 zarar görür.`;
      if (r.vcc > 5.5) return `${c.label}: mantık beslemesi ${r.vcc.toFixed(1)} V > 5,5 V.`;
      const imax = Math.max(r.iA, r.iB);
      if (imax > 3.2) return `${c.label}: çıkış akımı ${imax.toFixed(1)} A — 3,2 A tepe sınırı aşıldı, ısıl koruma keser.`;
      if (imax > 1.2) return `${c.label}: çıkış akımı ${imax.toFixed(2)} A — kanal başına 1,2 A sürekli sınırın üstünde.`;
      if (r.V > 0.5 && r.vcc < 2.7) return `${c.label}: VCC (mantık) ${r.vcc.toFixed(1)} V — 2,7 – 5,5 V verilmezse çıkışlar kapalı kalır.`;
      return null;
    },
  },
  {
    type: 'rcwl0516',
    name: 'Mikrodalga hareket sensörü (RCWL-0516)',
    prefix: 'MW',
    category: CAT,
    desc: '~3,2 GHz Doppler radarı: 5 – 7 m içinde hareket olunca OUT ~2 s boyunca 3,3 V olur (hareket sürdükçe yenilenir). PIR’dan farkı: ısıya değil harekete bakar, ince plastik ve ahşabın arkasından da görür. VIN 4 – 28 V; 3V3 ucu kart üstü regülatör çıkışıdır (≤100 mA). CDS LOW → algılama kapalı.',
    terminals: row(['3V3', 'GND', 'OUT', 'VIN', 'CDS']),
    dynamic: true,
    defaults: () => ({ motion: false }),
    toggleKey: 'motion',
    schema: [{ key: 'motion', label: 'Hareket', kind: 'toggle', on: '🚶 Hareketi durdur', off: '🚶 Önünde hareket et' }],
    initState: () => ({ until: -1, high: false, enabled: true }),
    tick(c, st, sim, t) {
      const cds = inputOf(sim, c, 4, 3.3).level;
      st.enabled = cds !== 0;
      if (c.props.motion && st.enabled) st.until = t + 2;
      const high = t < st.until;
      if (high !== st.high) {
        st.high = high;
        sim.needSolve = true;
      }
    },
    stamp(ctx, c, st, e) {
      const [v33, gnd, out, vin, cds] = e.nodes;
      load(ctx, vin, gnd, 0.0028);
      // kart üstü 3,3 V regülatör (VIN ≥ ~3,6 V)
      stampNumeric(ctx, [vin, gnd, v33], (v) => {
        const target = v[1] + Math.max(0, softmin(3.3, softmax(v[0] - v[1] - 0.3, 0)));
        const I = (v[2] - target) / 0.5;
        const src = Math.max(0, -I);
        return [src, -src - I, I];
      });
      ctx.g(cds, v33, 1 / 1e6);
      digitalOut(ctx, out, gnd, v33, !!st.high, 100);
    },
    nonlinear: true,
    report(c, st, S) {
      return { V: power(S, 3, 1), I: 0, P: 0, out: S.v(2) - S.v(1), detect: !!st.high, enabled: st.enabled !== false };
    },
    warn(c, st, r) {
      if (r.V > 28) return `${c.label}: VIN ${r.V.toFixed(1)} V > 28 V sınırı.`;
      if (r.V > 0.5 && r.V < 4) return `${c.label}: VIN ${r.V.toFixed(1)} V — en az 4 V gerekir (3V3 ucu bir çıkıştır, besleme girişi değil).`;
      return null;
    },
  },
  {
    type: 'yfs201',
    name: 'Su akış sensörü (YF-S201)',
    prefix: 'FL',
    category: CAT,
    desc: '1/2" boru tipi su sayacı: içindeki çark mıknatıslıdır, Hall sensörü her turda darbe üretir. F (Hz) = 7,5 × Q (L/dk) → litre başına ~450 darbe. 1 – 30 L/dk, 5 – 18 V. Darbeler attachInterrupt ile sayılır.',
    terminals: row(['VCC', 'GND', 'OUT']),
    dynamic: true,
    defaults: () => ({ flow: 10 }),
    schema: [{ key: 'flow', label: 'Debi', kind: 'range', unit: 'L/dk', min: 0, max: 30, step: 0.5 }],
    initState: () => ({ ph: 0, t: null, level: 1, pulses: 0 }),
    tick(c, st, sim, t) {
      const q = Number(c.props.flow) || 0;
      const f = q >= 1 ? 7.5 * q : 0; // ~1 L/dk altında çark dönmez
      const dt = Math.max(0, t - (st.t ?? t));
      st.t = t;
      st.ph = (st.ph || 0) + f * dt;
      const level = st.ph % 1 < 0.5 ? 1 : 0;
      if (level !== st.level) {
        if (level) st.pulses = (st.pulses || 0) + 1;
        st.level = level;
        sim.needSolve = true;
      }
    },
    stamp(ctx, c, st, e) {
      const [vcc, gnd, out] = e.nodes;
      load(ctx, vcc, gnd, 0.005);
      ctx.g(out, vcc, 1 / 10000); // açık kollektör çıkış, kart içi çekme
      const vs = ctx.v(vcc) - ctx.v(gnd);
      if (!st.level && vs > 3) ctx.g(out, gnd, 1 / 50);
    },
    report(c, st, S) {
      return { V: power(S, 0, 1), I: 0, P: 0, flow: c.props.flow, pulses: st.pulses || 0, hz: (Number(c.props.flow) || 0) >= 1 ? 7.5 * c.props.flow : 0 };
    },
    warn: (c, st, r) => (r.V > 24 ? `${c.label}: besleme ${r.V.toFixed(1)} V > 24 V.` : r.V > 0.5 && r.V < 4.5 ? `${c.label}: besleme ${r.V.toFixed(1)} V — 5 – 18 V gerekir.` : null),
  },
  {
    type: 'pulsesensor',
    name: 'Optik nabız sensörü (PulseSensor)',
    prefix: 'HR',
    category: CAT,
    desc: 'Yeşil LED parmak ucunu aydınlatır, ışık sensörü kan hacmindeki değişimi (fotopletismografi) okur; op-amp yükseltip VCC/2 çevresinde nabız dalgası verir. Her atımda keskin tepe + dikrotik çentik. Analog girişe bağlanır, eşik geçişlerinden BPM bulunur.',
    terminals: row(['S', '+', '−']),
    dynamic: true,
    defaults: () => ({ bpm: 72, finger: true }),
    schema: [
      { key: 'bpm', label: 'Nabız', kind: 'range', unit: 'BPM', min: 40, max: 180, step: 1 },
      { key: 'finger', label: 'Parmak', kind: 'toggle', on: '☝ Parmağı çek', off: '☝ Parmağı koy' },
    ],
    initState: () => ({ ph: 0, t: 0, frac: 0.5 }),
    tick(c, st, sim, t) {
      const dt = Math.max(0, t - (st.t ?? t));
      st.t = t;
      st.ph = ((st.ph || 0) + ((Number(c.props.bpm) || 72) / 60) * dt) % 1;
      st.frac = c.props.finger ? 0.5 + pulseWave(st.ph) : 0.5;
      st.beat = c.props.finger && st.ph < 0.2;
    },
    stamp(ctx, c, st, e) {
      const [s, vp, vm] = e.nodes;
      load(ctx, vp, vm, 0.004);
      drive(ctx, s, vm, vp, st.frac ?? 0.5, 470);
    },
    report(c, st, S) {
      return { V: power(S, 1, 2), I: 0, P: 0, s: S.v(0) - S.v(2), beat: !!st.beat, bpm: c.props.bpm };
    },
    warn: i2cSupplyWarn(3, 5.5, 'PulseSensor 3 – 5,5 V ile çalışır.'),
  },
  {
    type: 'mlx90614',
    name: 'Temassız IR termometre (MLX90614)',
    prefix: 'IRT',
    category: CAT,
    desc: 'Termopil + 17 bit ADC + DSP: cismin yaydığı kızılötesi ışınımdan yüzey sıcaklığını temas etmeden ölçer (−70 … +380 °C, 0,02 °C çözünürlük, 35° görüş açısı); ortam sıcaklığını da verir. I2C (SMBus) 0x5A. Adafruit_MLX90614 ile okunur.',
    terminals: row(['VIN', 'GND', 'SCL', 'SDA']),
    prunable: true,
    defaults: () => ({ object: 36.5, ambient: 24 }),
    schema: [
      { key: 'object', label: 'Cisim sıcaklığı', kind: 'range', unit: '°C', min: -70, max: 380, step: 0.5 },
      { key: 'ambient', label: 'Ortam sıcaklığı', kind: 'range', unit: '°C', min: -40, max: 125, step: 0.5 },
    ],
    stamp(ctx, c, st, e) {
      load(ctx, e.nodes[0], e.nodes[1], 0.0015, 3.3);
    },
    report(c, st, S) {
      return { V: power(S, 0, 1), I: 0, P: 0, object: c.props.object, ambient: c.props.ambient };
    },
    warn: i2cSupplyWarn(2.6, 5.5, 'GY-906 kartı en çok 5,5 V (çıplak MLX90614BAA 3,6 V).'),
  },
];

// ---------------------------------------------------------------- temel bilgi kartları

const S = (specs, pins, principle, usage, cautions) => ({ specs, pins, principle, usage, cautions });

export const SHEETS = {
  ds18b20: S(
    [['Ölçüm aralığı', '−55 … +125 °C'], ['Doğruluk', '±0,5 °C (−10 … +85 °C)'], ['Çözünürlük', '9 – 12 bit (0,5 … 0,0625 °C)'], ['Dönüşüm süresi', '93,75 ms (9 bit) … 750 ms (12 bit)'], ['Besleme', '3,0 – 5,5 V'], ['Arayüz', '1-Wire (64 bit benzersiz ROM)'], ['Kılıf', 'Ø6 × 50 mm paslanmaz çelik, ~1 m kablo']],
    { VDD: 'Besleme 3,0 – 5,5 V (kırmızı kablo)', DQ: 'Veri (sarı kablo) — 4,7 kΩ ile VDD’ye çek', GND: 'Toprak (siyah kablo)' },
    'Sensör içindeki sıcaklığa bağlı osilatörlerle sıcaklığı doğrudan dijital sayıya çevirir ve 1-Wire hattından gönderir. Hat açık-drenajdır: lojik 1’i yalnız dış pull-up direnci üretir. Her sensörün 64 bit kimliği olduğundan aynı hatta çok sayıda sensör okunabilir.',
    ['Akvaryum, kazan, toprak ve sıvı sıcaklığı ölçümü', 'Tek pinle çok noktalı sıcaklık izleme', 'Termostat ve veri kaydedici projeleri'],
    ['DQ–VDD arasına 4,7 kΩ pull-up koymadan okuma −127 °C (bağlantı yok) döner.', 'İlk dönüşümden önce okunan 85 °C açılış değeridir, gerçek ölçüm değil.', 'Uzun kabloda (>10 m) pull-up’ı küçült (2,2 kΩ) ya da hattı yavaşlat.'],
  ),
  max6675: S(
    [['Ölçüm aralığı', '0 … +1023,75 °C'], ['Çözünürlük', '0,25 °C (12 bit)'], ['Doğruluk', '±3 °C (0 … 700 °C, tipik ±2 °C)'], ['Dönüşüm süresi', '~170 – 220 ms'], ['Besleme', '3,0 – 5,5 V, ~1,5 mA'], ['Arayüz', 'SPI uyumlu, salt okunur (SO, CS, SCK)'], ['Sensör', 'K tipi termokupl (kromel–alümel)']],
    { GND: 'Toprak', VCC: 'Besleme 3,0 – 5,5 V', SCK: 'Seri saat girişi (≤4,3 MHz)', CS: 'Çip seçme — LOW iken veri okunur, HIGH’a dönünce yeni dönüşüm başlar', SO: 'Seri veri çıkışı (16 bit, MSB önce)' },
    'Termokuplun sıcak ve soğuk uç arasındaki ~41 µV/°C’lik gerilimi yükseltilir; çip kendi sıcaklığını (soğuk uç) ölçüp dengeler ve sonucu 12 bit sayı olarak verir. Termokupl kopuksa D2 biti 1 olur.',
    ['Fırın, ocak ve 3B yazıcı tablası sıcaklığı', 'Lehim istasyonu ve reflow fırını kontrolü', 'Egzoz / baca sıcaklığı izleme'],
    ['Okumalar arasında en az ~250 ms bekle; CS’yi erken LOW yapmak dönüşümü yarıda keser.', 'Termokupl uçları + / − kutupludur; ters bağlanırsa ısıtınca okuma düşer.', 'Topraklı metal yüzeye değen termokupl gürültü yapabilir.'],
  ),
  ina219: S(
    [['Hat gerilimi (bus)', '0 – 26 V, 4 mV adım'], ['Şönt gerilimi', '±40 / 80 / 160 / 320 mV (PGA)'], ['Şönt direnci', '0,1 Ω (R100, 2512)'], ['Akım aralığı', '±3,2 A (0,8 mA çözünürlükte ±400 mA mod)'], ['ADC', '12 bit, 532 µs dönüşüm'], ['Besleme', '3,0 – 5,5 V, ~1 mA'], ['I2C adresi', '0x40 … 0x45 (A0/A1)']],
    { VCC: 'Mantık beslemesi 3,0 – 5,5 V', GND: 'Ortak toprak (ölçülen devreyle de ortak olmalı)', SCL: 'I2C saat', SDA: 'I2C veri', 'VIN−': 'Şöntün yük tarafı — hat gerilimi buradan ölçülür', 'VIN+': 'Şöntün kaynak tarafı — kaynağın + ucu' },
    'Yük akımı 0,1 Ω şönt dirençten geçer; INA219 şönt üzerindeki milivoltluk farkı PGA ve 12 bit ADC ile ölçer, kalibrasyon kaydıyla akıma çevirir ve hat gerilimiyle çarparak gücü hesaplar.',
    ['Pil / güneş paneli enerji ölçer', 'Motor ve servo akımı izleme', 'USB güç ölçer, aşırı akım koruması'],
    ['Yüksek taraf ölçer: şönt, kaynak + ile yük arasına seri girer.', 'Ölçülen devrenin toprağı INA219 GND’ye bağlı olmalı.', '26 V üstü hat gerilimi girişleri bozar; 3,2 A üstü okuma doyar.'],
  ),
  ads1115: S(
    [['Çözünürlük', '16 bit (işaretli, ±32767)'], ['Kanal', '4 tek uçlu / 2 fark'], ['Tam ölçek (PGA)', '±6,144 / 4,096 / 2,048 / 1,024 / 0,512 / 0,256 V'], ['Örnekleme', '8 – 860 örnek/s'], ['Besleme', '2,0 – 5,5 V, ~150 µA'], ['Giriş aralığı', 'GND − 0,3 V … VDD + 0,3 V'], ['I2C adresi', '0x48 / 0x49 / 0x4A / 0x4B (ADDR)']],
    { VDD: 'Besleme 2,0 – 5,5 V', GND: 'Toprak', SCL: 'I2C saat', SDA: 'I2C veri', ADDR: 'Adres seçimi: GND 0x48, VDD 0x49, SDA 0x4A, SCL 0x4B', ALRT: 'Karşılaştırıcı / dönüşüm hazır çıkışı (açık drenaj)', A0: 'Analog giriş 0', A1: 'Analog giriş 1', A2: 'Analog giriş 2', A3: 'Analog giriş 3' },
    'Çoğullayıcıyla seçilen giriş programlanabilir kazançlı yükseltece, oradan delta-sigma ADC’ye gider. Dahili referans sayesinde sonuç besleme geriliminden bağımsızdır; kod = V / tam ölçek × 32768.',
    ['Arduino’nun 10 bit ADC’sinden 64 kat ince ölçüm', 'Yük hücresi, termokupl, pH sondası gibi küçük sinyaller', 'ESP32’nin doğrusal olmayan ADC’sinin yerine'],
    ['Giriş hiçbir kazançta VDD + 0,3 V’u geçmemeli (±6,144 V ölçek 5 V’u aşmayı sağlamaz).', 'Tam ölçeği sinyale göre seç: küçük sinyale yüksek kazanç.', 'Kanal değiştirince ilk okuma için bir dönüşüm süresi bekle.'],
  ),
  mcp4725: S(
    [['Çözünürlük', '12 bit (4096 adım)'], ['Çıkış', '0 … VDD, raydan raya tamponlu'], ['Adım (5 V)', '≈1,22 mV'], ['Oturma süresi', '~6 µs'], ['Kısa devre akımı', '~15 mA tipik, 24 mA en çok'], ['Besleme', '2,7 – 5,5 V'], ['Bellek', 'EEPROM (açılış değeri), I2C 0x60 – 0x63']],
    { VDD: 'Besleme ve referans (2,7 – 5,5 V)', GND: 'Toprak', SCL: 'I2C saat', SDA: 'I2C veri', A0: 'Adres biti (GND → taban adres, VDD → +1)', OUT: 'Analog gerilim çıkışı' },
    'Direnç dizili (string) 12 bit DAC, besleme gerilimini referans alarak 4096 eşit adıma böler; çıkış tamponu raydan raya op-amp’tır. Yazılan değer istenirse EEPROM’a kaydedilir ve her açılışta yüklenir.',
    ['Programlanabilir gerilim kaynağı, test sinyali', 'Ses / dalga biçimi üretimi (düşük hızda)', 'Analog girişli sürücülere (VFD, LED sürücü) ayar gerilimi'],
    ['Referans VDD’dir: besleme dalgalanırsa çıkış da dalgalanır.', 'EEPROM ~1 milyon yazmaya dayanır; döngü içinde setVoltage(x, true) kullanma.', 'Çıkıştan birkaç mA’den fazla çekme; yük için op-amp tampon ya da transistör ekle.'],
  ),
  vl53l0x: S(
    [['Ölçüm aralığı', '30 – 1200 mm (varsayılan), ~2000 mm (uzun menzil)'], ['Doğruluk', '±%3 (iç ortam, beyaz hedef)'], ['Işık kaynağı', '940 nm VCSEL lazer, Sınıf 1'], ['Görüş açısı', '25°'], ['Ölçüm süresi', '~33 ms (varsayılan zaman bütçesi)'], ['Besleme (GY-530)', '2,6 – 5,5 V, ~19 mA ölçümde'], ['I2C adresi', '0x29 (yazılımla değiştirilebilir)']],
    { VIN: 'Besleme 2,6 – 5,5 V (kart üstü 2,8 V regülatör)', GND: 'Toprak', SCL: 'I2C saat', SDA: 'I2C veri', GPIO1: 'Ölçüm hazır kesme çıkışı (açık drenaj)', XSHUT: 'Kapatma girişi — LOW: sensör kapalı (çoklu sensörde adres atamak için)' },
    'Lazer darbesinin hedefe gidip dönme süresini SPAD dizisiyle ölçer (Time-of-Flight). Süre ışık hızıyla çarpılıp ikiye bölünerek mesafe bulunur; hedefin rengi ve yansıtıcılığı menzili etkiler, sonucu pek etkilemez.',
    ['Robotlarda engel algılama', 'Seviye ölçümü, el hareketi algılama', 'Drone iniş yüksekliği'],
    ['Koruyucu bandı sensör penceresinden çıkar.', 'Aynı hatta birden çok sensörde XSHUT ile sırayla açıp setAddress() ile farklı adres ver.', 'Güneş ışığı ve camın arkası menzili kısaltır.'],
  ),
  mt3608: S(
    [['Giriş', '2 – 24 V'], ['Çıkış', 'Vgiriş … 28 V (trimpot)'], ['Verim', '~%85 – 93'], ['Anahtar akımı', '~2 A sürekli (MT3608 içi 4 A sınırı)'], ['Anahtarlama frekansı', '1,2 MHz'], ['Geri besleme', '0,6 V referans'], ['Kart', '36 × 17 mm']],
    { 'VIN+': 'Giriş +', 'VIN−': 'Giriş − (çıkış − ile ortak)', 'VOUT+': 'Yükseltilmiş çıkış +', 'VOUT−': 'Çıkış − (ortak toprak)' },
    'İçteki MOSFET bobini 1,2 MHz’de toprağa kısa devre edip açar; bobinin açılırken oluşturduğu gerilim Schottky diyottan çıkış kondansatörüne aktarılır. Geri besleme bölücüsü (trimpot) çıkışı 0,6 V referansa göre ayarlar.',
    ['Tek Li-ion hücreden (3,7 V) 5 V / 9 V / 12 V elde etmek', 'USB 5 V’tan 12 V LED şerit / röle beslemesi', 'Pil gerilimi düştükçe sabit çıkış'],
    ['Çıkış girişten düşük ayarlanamaz; yükseltici düşürmez.', 'Giriş akımı ≈ Pçıkış / (verim × Vgiriş): kaynak bunu verebilmeli.', 'Trimpotu ilk kullanımdan önce yüksüz ayarla (fabrika ayarı bilinmez).'],
  ),
  tb6612: S(
    [['Motor beslemesi (VM)', '2,5 – 13,5 V (mutlak 15 V)'], ['Mantık beslemesi (VCC)', '2,7 – 5,5 V'], ['Çıkış akımı', '1,2 A sürekli / 3,2 A tepe (kanal başına)'], ['Açık direnç', '~0,5 Ω (üst + alt MOSFET)'], ['PWM frekansı', '≤100 kHz'], ['Koruma', 'Isıl kapatma, düşük gerilim kesmesi'], ['Kılıf', 'SSOP-24, kart 20 × 20 mm']],
    { VM: 'Motor beslemesi 2,5 – 13,5 V', VCC: 'Mantık beslemesi 2,7 – 5,5 V', GND: 'Ortak toprak', AO1: 'A motoru ucu 1', AO2: 'A motoru ucu 2', BO2: 'B motoru ucu 2', BO1: 'B motoru ucu 1', PWMA: 'A kanalı hız (PWM)', AIN2: 'A yön girişi 2', AIN1: 'A yön girişi 1', STBY: 'Bekleme — HIGH: çalış, LOW: tüm çıkışlar kapalı', BIN1: 'B yön girişi 1', BIN2: 'B yön girişi 2', PWMB: 'B kanalı hız (PWM)' },
    'Her kanal dört MOSFET’li bir H köprüsüdür. IN1/IN2 yönü seçer; PWM HIGH iken motor sürülür, LOW iken iki alt anahtar kapanıp motoru frenler (kısa fren). IN1 = IN2 = LOW çıkışları serbest bırakır, ikisi HIGH ise fren yapar.',
    ['Küçük robot arabalar (N20, TT motor)', '6 – 12 V DC motor ve bipolar step motor sürme', 'Pille çalışan projelerde L298N yerine'],
    ['STBY’yi HIGH’a bağlamayı unutma; boşta LOW sayılır.', 'VM ile motor arasına 10 µF + 100 nF kondansatör koy.', '1,2 A’den fazla çeken motorlar için daha büyük sürücü kullan.'],
  ),
  rcwl0516: S(
    [['Algılama yöntemi', 'Doppler mikrodalga radar (~3,2 GHz)'], ['Menzil', '5 – 7 m (CDS ve yön bağımlı)'], ['Tutma süresi', '~2 s (yeniden tetiklenebilir; C-TM ile uzatılır)'], ['Çıkış', '3,3 V HIGH / 0 V LOW, ~100 mA’e kadar'], ['Besleme (VIN)', '4 – 28 V, ~2,8 mA'], ['3V3 ucu', 'Regülatör çıkışı, ≤100 mA'], ['Kart', '36 × 17 mm']],
    { '3V3': 'Kart üstü 3,3 V regülatör ÇIKIŞI (besleme girişi değil)', GND: 'Toprak', OUT: 'Hareket çıkışı: 3,3 V HIGH ~2 s', VIN: 'Besleme girişi 4 – 28 V', CDS: 'Işık sensörü girişi — LOW: algılama kapalı (LDR ile gece modu)' },
    'Kart üstündeki transistörlü osilatör ~3,2 GHz yayar; hareket eden cisimden yansıyan dalganın frekansı Doppler kaymasıyla değişir. Alınan ve yayılan sinyalin farkı RCWL-9196 çipinde yükseltilip eşiklenir, OUT tutma süresi boyunca HIGH kalır.',
    ['Otomatik aydınlatma (ince bir kapağın arkasına gizlenebilir)', 'Alarm ve kapı önü algılama', 'PIR’ın zayıf kaldığı sıcak ortamlar'],
    ['Metal kutu içine koyma; bileşen tarafının önünde 1 cm boşluk bırak.', 'Kablolar ve motorlar yanlış tetiklemeye yol açar; besleme kablosunu sensörün arkasından götür.', 'Duvarın arkasındaki hareketi de görebilir: menzili hassasiyet direnciyle (R-GN) kısalt.'],
  ),
  yfs201: S(
    [['Debi aralığı', '1 – 30 L/dk'], ['Darbe frekansı', 'F = 7,5 × Q (Hz, Q: L/dk)'], ['Darbe / litre', '~450'], ['Doğruluk', '±%10 (kalibrasyonsuz)'], ['Besleme', '5 – 18 V, ≤15 mA'], ['En yüksek basınç', '≤1,75 MPa'], ['Bağlantı', 'G1/2" dış diş']],
    { VCC: 'Besleme 5 – 18 V (kırmızı)', GND: 'Toprak (siyah)', OUT: 'Darbe çıkışı (sarı), %50 doluluk' },
    'Su akışı plastik çarkı döndürür; çarkın içindeki mıknatıs her turda Hall sensöründen geçer ve kare dalga darbe üretilir. Darbe frekansı debiyle orantılıdır; toplam darbe sayısı geçen su hacmini verir.',
    ['Akıllı su sayacı ve tüketim takibi', 'Sulama sistemi ve kahve makinesi debi kontrolü', 'Sıvı soğutma devresinde akış alarmı'],
    ['Darbeleri delay’li döngüde değil kesmeyle say (attachInterrupt).', 'Gerçek debi kalibrasyonu: bilinen hacmi geçir, darbe/litre sabitini düzelt.', '3,3 V kartlarda (ESP32) çıkışı gerilim bölücüyle düşür.'],
  ),
  pulsesensor: S(
    [['Yöntem', 'Fotopletismografi (yansıma)'], ['Işık kaynağı', 'Yeşil LED'], ['Sensör', 'APDS-9008 ışık sensörü + MCP6001 op-amp'], ['Çıkış', 'Analog, VCC/2 çevresinde nabız dalgası'], ['Besleme', '3 – 5,5 V, ~4 mA'], ['Çap', 'Ø16 mm'], ['Nabız aralığı', '~40 – 200 BPM']],
    { S: 'Analog sinyal çıkışı (mor kablo)', '+': 'Besleme 3 – 5,5 V (kırmızı)', '−': 'Toprak (siyah)' },
    'Kalp her attığında parmak ucundaki kılcal damarlara dolan kan, yeşil ışığın daha çok soğurulmasına yol açar. Işık sensörünün akımındaki bu küçük değişim yükseltilip filtrelenir: çıkışta her atım için keskin bir tepe ve ardından dikrotik çentik görülür.',
    ['Nabız ölçer, BPM göstergesi', 'Biyogeri bildirim ve egzersiz projeleri', 'Seri çizici ile kalp dalgası gösterimi'],
    ['Tıbbi cihaz değildir; teşhis için kullanılamaz.', 'Parmağı hafifçe tut: çok bastırmak kan akışını keser, dalga düzleşir.', 'Ön yüzü vinil çıkartmayla kapat; ter ve dokunma kısa devreye yol açabilir.'],
  ),
  mlx90614: S(
    [['Cisim sıcaklığı', '−70 … +380 °C'], ['Ortam sıcaklığı', '−40 … +125 °C'], ['Doğruluk', '±0,5 °C (0 … 50 °C ortam ve cisim)'], ['Çözünürlük', '0,02 °C'], ['Görüş açısı', '35° (BAA)'], ['Besleme (GY-906)', '3,3 – 5 V (kart üstü regülatörlü)'], ['Arayüz', 'SMBus / I2C, 0x5A; PWM çıkışı']],
    { VIN: 'Besleme (kart üstü regülatöre)', GND: 'Toprak', SCL: 'I2C saat', SDA: 'I2C veri' },
    'Termopil, cismin yaydığı uzun dalga kızılötesi ışınımı (5,5 – 14 µm) küçük bir gerilime çevirir; içteki termistör sensörün kendi sıcaklığını ölçer. 17 bit ADC ve DSP iki ölçümü birleştirip yayınırlık (emisivite) 1,0 varsayımıyla cisim sıcaklığını hesaplar.',
    ['Temassız ateş ölçer (alın termometresi)', 'Motor, rulman ve devre kartı sıcaklık izleme', 'Yemek / kahve sıcaklığı'],
    ['Ölçülen alan mesafeyle büyür (35°): ölçülecek cisim görüş konisini doldurmalı.', 'Parlak metal yüzeyler (düşük yayınırlık) gerçek sıcaklıktan düşük okunur.', 'Cam ve plastik pencere arkasından ölçmez.'],
  ),
};

export const PRICES = { ds18b20: 45, max6675: 110, ina219: 65, ads1115: 90, mcp4725: 70, vl53l0x: 85, mt3608: 20, tb6612: 60, rcwl0516: 25, yfs201: 110, pulsesensor: 60, mlx90614: 260 };

export const EN = {
  ds18b20: 'Waterproof temperature sensor (DS18B20)',
  max6675: 'K-type thermocouple module (MAX6675)',
  ina219: 'Current / voltage / power module (INA219)',
  ads1115: '16-bit ADC module (ADS1115)',
  mcp4725: '12-bit DAC module (MCP4725)',
  vl53l0x: 'Laser distance sensor (VL53L0X ToF)',
  mt3608: 'DC-DC boost converter (MT3608)',
  tb6612: 'Dual motor driver (TB6612FNG)',
  rcwl0516: 'Microwave motion sensor (RCWL-0516)',
  yfs201: 'Water flow sensor (YF-S201)',
  pulsesensor: 'Optical pulse sensor (PulseSensor)',
  mlx90614: 'Contactless IR thermometer (MLX90614)',
};

export const GLYPHS = { ds18b20: '🌡️', max6675: '🔥', ina219: '⚡', ads1115: '📏', mcp4725: '〽️', vl53l0x: '📐', mt3608: '⏫', tb6612: '🛞', rcwl0516: '📡', yfs201: '💧', pulsesensor: '❤️', mlx90614: '🌡' };
