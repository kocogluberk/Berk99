// Drone itki test standı parçaları: 4S LiPo, BLHeli ESC, fırçasız (BLDC) motor + pervane, HX711 yük hücresi.
// Motor–pervane dengesi drone atölyesindeki modelle aynıdır (src/drone/design.js motorPoint).
import { clamp, twoTerm } from './util.js';
import { PARTS as BASIC } from './basic.js';
import { row, power } from './v9.js';
import { MOTORS, PROPS } from '../drone/catalog.js';
import { motorPoint } from '../drone/design.js';

const DCS = BASIC.find((p) => p.type === 'dcsupply');
const snapI = (I) => (Math.abs(I) < 1e-9 ? 0 : I);

/** Sinyal pinindeki servo darbesi (µs) ya da null (darbe yok). */
export function pulseUs(sim, c, t) {
  for (const d of sim.boardPinsOnNet(sim.netOfTerm(c, t))) {
    const ps = d.ps;
    if (!ps || ps.mode !== 'out') continue;
    if (ps.servo != null) return 500 + (ps.servo / 180) * 2000;
    if (ps.duty != null && ps.freq >= 40 && ps.freq <= 500 && ps.duty > 0 && ps.duty < 1) return (ps.duty / ps.freq) * 1e6;
  }
  return null;
}

/** ESC durum makinesi (saf; testlerde doğrudan kullanılır). us: darbe (µs) | null, vbat: pil gerilimi, dt. */
export function escStep(st, props, us, vbat, dt) {
  const min = props.min ?? 1000;
  const max = props.max ?? 2000;
  if (vbat < 5.5) {
    Object.assign(st, { phase: 'off', armT: 0, thr: 0, cal: null });
    return st;
  }
  if (st.phase === 'off') {
    st.phase = 'boot';
    st.bootT = 0;
    st.beeps = '♪ açılış';
  }
  if (us == null) {
    // sinyal yok: güvenlik için motor durur, yeniden silahlanma gerekir
    if (st.phase === 'armed') st.beeps = '⚠ sinyal kesildi';
    st.phase = st.phase === 'cal-high' ? 'cal-high' : 'boot';
    st.armT = 0;
    st.thr = 0;
    return st;
  }
  if (st.phase === 'boot') {
    st.bootT = (st.bootT || 0) + dt;
    if (us > max - 100 && st.bootT < 0.5) {
      // açılışta tam gaz: kalibrasyon kipi (en yüksek değer kaydedilir)
      st.phase = 'cal-high';
      st.calMax = us;
      st.beeps = '♪♪ kalibrasyon: en yüksek gaz kaydedildi — şimdi en düşüğe çek';
      return st;
    }
    if (us < min + 50) {
      st.armT = (st.armT || 0) + dt;
      if (st.armT > 0.3) {
        st.phase = 'armed';
        st.beeps = '♪♪♪ ♪ silahlandı';
      }
    } else {
      st.armT = 0;
      if (st.bootT > 0.5) st.beeps = 'bip… bip… (gaz en düşükte değil, silahlanmıyor)';
    }
    st.thr = 0;
    return st;
  }
  if (st.phase === 'cal-high') {
    st.calMax = Math.max(st.calMax, us);
    if (us < st.calMax - 600) {
      st.calMinT = (st.calMinT || 0) + dt;
      if (st.calMinT > 0.3) {
        props.max = Math.round(st.calMax);
        props.min = Math.round(us);
        st.phase = 'armed';
        st.beeps = `♪♪♪ kalibre edildi: ${props.min}–${props.max} µs`;
      }
    } else st.calMinT = 0;
    st.thr = 0;
    return st;
  }
  // armed
  const span = Math.max(100, max - min);
  st.thr = clamp((us - min - 20) / (span - 20), 0, 1);
  return st;
}

/** BLDC motor + pervane: gaz (0..1) ve pil geriliminden birinci derece gecikmeli ω, itki, akım. */
export function bldcStep(st, props, thr, vbat, dt) {
  const m = MOTORS[props.motor] || MOTORS.m2207a;
  const p = PROPS[props.prop] || PROPS.p5;
  const tau = clamp(0.012 + p.d * 0.008, 0.015, 0.12); // büyük pervane yavaş hızlanır
  st.level = (st.level || 0) + (clamp(thr, 0, 1) - (st.level || 0)) * Math.min(1, dt / tau);
  if (st.level < 1e-3 || vbat < 1) {
    Object.assign(st, { rpm: (st.rpm || 0) * Math.max(0, 1 - dt / tau), I: 0, Ibat: 0, thrustG: 0, P: 0 });
    return st;
  }
  const mp = motorPoint(m, p, st.level * vbat * 0.985);
  st.rpm = mp.rpm;
  st.I = mp.I;
  st.Ibat = mp.I * st.level;
  st.thrustG = (mp.T / 9.81) * 1000;
  st.P = mp.Pin;
  st.eff = mp.Pin > 0.5 ? st.thrustG / mp.Pin : 0;
  st.heat = mp.I * mp.I * m.rm;
  return st;
}

const MOTOR_OPTS = Object.entries(MOTORS).map(([k, m]) => [k, `${m.name} (${m.cells[0]}–${m.cells[1]}S)`]);
const PROP_OPTS = Object.entries(PROPS).map(([k, p]) => [k, p.name]);

export const PARTS = [
  {
    ...DCS,
    type: 'lipo4s',
    name: 'LiPo pil 4S 1300 mAh (XT60)',
    prefix: 'BAT',
    category: 'Kaynaklar',
    desc: '4 hücre seri LiPo: dolu 16,8 V, nominal 14,8 V, boş 13,2 V. 100C → 130 A anlık akım verebilir; hücre başına ~5,5 mΩ iç direnç tam gazda gerilimi birkaç volt düşürür (sarkma). XT60 konnektör. Drone ve itki standı için.',
    terminals: twoTerm(1, ['+', '−']),
    termY: undefined,
    maxCurrent: 130, // 1300 mAh · 100C: motor yükü 20 A'i aşar, kısa devre değildir
    defaults: () => ({ voltage: 16.0, internalR: 0.026 }),
    schema: [
      {
        key: 'voltage',
        label: 'Şarj durumu',
        kind: 'select',
        options: [
          [16.8, '16,8 V (tam dolu)'],
          [16.0, '16,0 V (%80)'],
          [14.8, '14,8 V (nominal)'],
          [14.0, '14,0 V (azalmış)'],
          [13.2, '13,2 V (boş — hemen şarj et)'],
        ],
      },
    ],
    warn: (c, st, r) =>
      r && Math.abs(r.I) > 130 ? `${c.label}: ${Math.abs(r.I).toFixed(0)} A > 130 A (100C): pil şişer.` : c.props.voltage <= 13.2 ? `${c.label}: hücre başına 3,3 V — LiPo derin boşalmadan zarar görür.` : null,
  },
  {
    type: 'esc',
    name: 'ESC 30 A (BLHeli_S, BEC 5 V)',
    prefix: 'ESC',
    category: 'Modüller',
    desc: 'Elektronik hız kontrolcüsü: pilden aldığı DC’yi üç fazlı darbelere çevirip fırçasız motoru döndürür. SİN ucuna servo darbesi (1000 µs = dur, 2000 µs = tam gaz; Arduino Servo kütüphanesi writeMicroseconds). Açılışta gaz en düşükte olmalı, yoksa güvenlik için silahlanmaz. Açılışta tam gaz verilirse kalibrasyon kipine girer. BEC çıkışı 5 V / 2 A verir (Arduino’yu besleyebilir).',
    terminals: row(['B+', 'B−', 'SİN', '5V', 'GND', 'A', 'B', 'C']),
    dynamic: true,
    defaults: () => ({ amps: 30, min: 1000, max: 2000 }),
    schema: [
      { key: 'amps', label: 'Sürekli akım', kind: 'select', options: [[20, '20 A'], [30, '30 A'], [45, '45 A']] },
      { kind: 'action', label: '↺ Kalibrasyonu sıfırla (1000–2000 µs)', action: 'escReset' },
    ],
    actions: {
      escReset(c) {
        c.props.min = 1000;
        c.props.max = 2000;
      },
    },
    initState: () => ({ phase: 'off', thr: 0, vb: 0, Ibat: 0, beeps: '' }),
    tick(c, st, sim, t) {
      const dt = clamp(t - (st.t ?? t), 0, 0.05);
      st.t = t;
      const us = pulseUs(sim, c, 2);
      st.us = us;
      escStep(st, c.props, us, st.vb || 0, dt);
      // aynı faz ağındaki motorlar
      let I = 0;
      let Im = 0; // MOSFET'lerden geçen motor akımı (kısmi gazda pil akımından büyüktür)
      const nA = sim.netOfTerm(c, 5);
      for (const m of sim.circuit.components) {
        if (m.type !== 'bldc') continue;
        if (nA == null || sim.netOfTerm(m, 0) !== nA) continue;
        let ms = sim.states.get(m.id);
        if (!ms) sim.states.set(m.id, (ms = {}));
        ms.cmd = { thr: st.thr, V: st.vb || 0, t };
        I += ms.Ibat || 0;
        Im += ms.I || 0;
      }
      const prev = st.Ibat || 0;
      st.Ibat = I;
      st.Im = Im;
      if (Math.abs(I - prev) > 0.02) sim.needSolve = true;
    },
    stamp(ctx, c, st, e) {
      const [bp, bn, sig, v5, gnd] = e.nodes;
      ctx.g(sig, gnd, 1e-5);
      ctx.g(bp, bn, 1 / 5000); // boşta ~3 mA
      // motor akımı: pilden çekilen güç, son çözülen gerilime göre iletkenlik (Newton dostu)
      const vb = Math.max(st.vb || 0, 3);
      const I = (st.Ibat || 0) + (st.becI || 0) * 0.4;
      if (I > 0) ctx.g(bp, bn, I / vb);
      // BEC: 5 V Norton kaynağı (pil 6 V üstündeyken)
      if ((st.vb || 0) > 6) {
        const R = 0.05;
        ctx.g(v5, gnd, 1 / R);
        ctx.i(gnd, v5, 5 / R);
      }
    },
    report(c, st, S) {
      const vb = power(S, 0, 1);
      st.vb = vb;
      const becV = S.floating(3) || S.floating(4) ? 0 : S.v(3) - S.v(4);
      const I = (st.Ibat || 0) + 0.003;
      return {
        V: vb,
        I: snapI(I),
        P: vb * I,
        phase: st.phase,
        throttle: st.thr || 0,
        us: st.us,
        status: st.beeps || '',
        bec: becV,
      };
    },
    warn: (c, st, r) => {
      if (!r) return null;
      if (r.V > 26) return `${c.label}: ${r.V.toFixed(1)} V — bu ESC en fazla 6S (25,2 V) ister.`;
      const I = Math.max(r.I, st?.Im || 0);
      if (I > c.props.amps) return `${c.label}: ${I.toFixed(1)} A > ${c.props.amps} A — ESC aşırı ısınır, MOSFET yanar.`;
      return null;
    },
  },
  {
    type: 'bldc',
    name: 'Fırçasız motor + pervane (BLDC)',
    prefix: 'M',
    category: 'Çıkış',
    desc: 'Üç fazlı fırçasız dış rotorlu (outrunner) motor ve pervane. Üç faz kablosu ESC’nin A/B/C çıkışlarına bağlanır (iki kablonun yerini değiştirmek dönüş yönünü çevirir). KV: volt başına boşta dev/dk. İtkisi yük hücresiyle (HX711) ölçülür; motor ve pervane drone atölyesindeki kataloğun aynısıdır.',
    terminals: row(['A', 'B', 'C']),
    dynamic: true,
    defaults: () => ({ motor: 'm2207a', prop: 'p5' }),
    schema: [
      { key: 'motor', label: 'Motor', kind: 'select', rebuild: true, options: MOTOR_OPTS },
      { key: 'prop', label: 'Pervane', kind: 'select', rebuild: true, options: PROP_OPTS },
    ],
    initState: () => ({ level: 0, rpm: 0, thrustG: 0, I: 0, Ibat: 0 }),
    tick(c, st, sim, t) {
      const dt = clamp(t - (st.t ?? t), 0, 0.05);
      st.t = t;
      const cmd = st.cmd && t - st.cmd.t < 0.1 ? st.cmd : { thr: 0, V: 0 };
      bldcStep(st, c.props, cmd.thr, cmd.V, dt);
    },
    stamp(ctx, c, st, e) {
      // fazlar ESC'ye aittir: küçük bağlantı iletkenliği (açık uçlar yüzmesin)
      ctx.g(e.nodes[0], e.nodes[1], 1e-6);
      ctx.g(e.nodes[1], e.nodes[2], 1e-6);
    },
    report(c, st) {
      return { V: 0, I: snapI(st.I || 0), P: st.P || 0, rpm: st.rpm || 0, thrust: st.thrustG || 0, eff: st.eff || 0, heat: st.heat || 0 };
    },
    warn: (c, st, r) => {
      const m = MOTORS[c.props.motor] || MOTORS.m2207a;
      const p = PROPS[c.props.prop] || PROPS.p5;
      if (r && r.I > m.imax) return `${c.label}: ${r.I.toFixed(1)} A > ${m.imax} A — motor yanar (pervane çok büyük ya da gerilim çok yüksek).`;
      if (r && r.rpm > 1000 && Math.PI * p.d * 0.0254 * (r.rpm / 60) > 0.6 * 343) return `${c.label}: pervane ucu ses hızına yaklaşıyor — verim düşer.`;
      return null;
    },
  },
  {
    type: 'hx711',
    name: 'Yük hücresi + HX711 (5 kg)',
    prefix: 'LC',
    category: 'Modüller',
    desc: 'Alüminyum gerinim ölçerli yük hücresi (köprü devresi) ve 24 bit HX711 yükselteç/ADC. DT ve SCK iki dijital pine bağlanır; HX711 kütüphanesiyle okunur: tare() ile sıfırla, set_scale() ile gram katsayısını ver, get_units() ile gram oku. İtki standında motorun itkisini ölçer (devredeki BLDC motorların itkisi + üstteki kütle).',
    terminals: row(['VCC', 'GND', 'DT', 'SCK']),
    dynamic: true,
    prunable: true,
    defaults: () => ({ mass: 0, rawPerGram: 420 }),
    schema: [
      { key: 'mass', label: 'Üstüne konan kütle', kind: 'range', unit: 'g', min: 0, max: 5000, step: 10 },
      { key: 'rawPerGram', label: 'Ham değer / gram', kind: 'number', min: 1, max: 5000 },
    ],
    initState: () => ({ grams: 0 }),
    tick(c, st, sim) {
      let g = +c.props.mass || 0;
      for (const m of sim.circuit.components) if (m.type === 'bldc') g += sim.states.get(m.id)?.thrustG || 0;
      st.grams = g;
    },
    stamp(ctx, c, st, e) {
      const [vcc, gnd, dt, sck] = e.nodes;
      ctx.g(vcc, gnd, 0.0015 / 5);
      ctx.g(dt, gnd, 1e-5);
      ctx.g(sck, gnd, 1e-5);
    },
    report(c, st, S) {
      const V = power(S, 0, 1);
      return { V, I: V > 0 ? 0.0015 : 0, P: V * 0.0015, grams: st.grams || 0 };
    },
    warn: (c, st, r) => (r && r.grams > 5000 ? `${c.label}: ${(r.grams / 1000).toFixed(1)} kg > 5 kg — yük hücresi kalıcı olarak eğilir.` : null),
  },
];
