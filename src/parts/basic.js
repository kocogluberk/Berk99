// Kaynaklar, pasif parçalar, giriş/çıkış ve ölçü aletleri.
import { twoTerm, clamp } from './util.js';

const SW_R = 1e-3;

/** İki uçlu dirençsel parça şablonu. getR null dönerse açık devre. */
function resistive(getR) {
  return {
    stamp(ctx, c, st, e) {
      const R = getR(c, st);
      if (R == null) return;
      ctx.g(e.nodes[0], e.nodes[1], 1 / Math.max(R, 1e-6));
    },
    current(c, st, S) {
      const R = getR(c, st);
      return R == null ? 0 : (S.v(0) - S.v(1)) / Math.max(R, 1e-6);
    },
  };
}

const BATTERY_MODELS = {
  custom: null,
  aa: { voltage: 1.5, internalR: 0.15, name: 'AA kalem pil (1,5 V)' },
  aaa: { voltage: 1.5, internalR: 0.25, name: 'AAA ince pil (1,5 V)' },
  '9v': { voltage: 9, internalR: 1.5, name: '9 V pil' },
  cr2032: { voltage: 3, internalR: 15, name: 'CR2032 düğme pil (3 V)' },
  liion: { voltage: 3.7, internalR: 0.08, name: 'Li-ion 18650 (3,7 V)' },
  pack4aa: { voltage: 6, internalR: 0.6, name: '4×AA pil yuvası (6 V)' },
};

function voltageSource(extra) {
  return {
    category: 'Kaynaklar',
    branches: () => 1,
    internalNodes: () => 1,
    sourceNeg: 1,
    source: (c) => c.props.voltage,
    stamp(ctx, c, st, e) {
      const [p, n] = e.nodes;
      const inner = e.internal[0];
      ctx.g(p, inner, 1 / Math.max(c.props.internalR || 0, 1e-4));
      ctx.vsrc(e.branches[0], inner, n, c.props.voltage);
    },
    report(c, st, S) {
      const out = snapI(-S.br(0)); // + uçtan dış devreye çıkan akım
      const V = S.v(0) - S.v(1);
      return { V, I: -out, P: V * out, output: out };
    },
    ...extra,
  };
}

function snapI(I) {
  return Math.abs(I) < 1e-9 ? 0 : I;
}

export const PARTS = [
  {
    type: 'battery',
    name: 'Pil',
    prefix: 'V',
    desc: 'Doğru akım kaynağı. Hazır pil modellerinden birini seçebilir ya da gerilimi kendin girebilirsin.',
    terminals: twoTerm(1.5, ['+', '−']),
    defaults: () => ({ voltage: 9, internalR: 0, model: 'custom' }),
    schema: [
      {
        key: 'model',
        label: 'Pil modeli',
        kind: 'select',
        options: [['custom', 'Özel'], ...Object.entries(BATTERY_MODELS).filter(([, v]) => v).map(([k, v]) => [k, v.name])],
        apply: (c, v) => {
          const m = BATTERY_MODELS[v];
          if (m) Object.assign(c.props, { voltage: m.voltage, internalR: m.internalR });
        },
      },
      { key: 'voltage', label: 'Gerilim', kind: 'number', unit: 'V', min: 0.1, max: 1000, slider: [0.5, 48, 0.5], custom: true },
      { key: 'internalR', label: 'İç direnç', kind: 'number', unit: 'Ω', min: 0, max: 1000, custom: true },
    ],
    ...voltageSource({}),
  },
  {
    type: 'dcsupply',
    name: 'Ayarlı güç kaynağı',
    prefix: 'PS',
    desc: 'Laboratuvar tipi ayarlanabilir DC güç kaynağı (0–30 V).',
    terminals: twoTerm(1.5, ['+', '−']),
    defaults: () => ({ voltage: 12, internalR: 0.01 }),
    schema: [{ key: 'voltage', label: 'Gerilim', kind: 'number', unit: 'V', min: 0, max: 30, slider: [0, 30, 0.1] }],
    ...voltageSource({}),
  },
  {
    type: 'ground',
    name: 'Toprak (GND)',
    prefix: 'GND',
    category: 'Kaynaklar',
    desc: 'Referans noktası (0 V). Ölçümler buna göre yapılır.',
    terminals: [{ x: 0, z: 0, name: 'GND' }],
    isGround: true,
    defaults: () => ({}),
  },
  {
    type: 'junction',
    name: 'Bağlantı noktası',
    prefix: 'J',
    category: 'Montaj',
    hidden: true,
    terminals: [{ x: 0, z: 0, name: 'J' }],
    defaults: () => ({}),
  },
  {
    type: 'resistor',
    name: 'Direnç',
    prefix: 'R',
    category: 'Pasif',
    desc: 'Akımı sınırlar. Renk bantları değerini gösterir. Anma gücü aşılırsa ısınır.',
    terminals: twoTerm(1),
    defaults: () => ({ resistance: 220, ratedPower: 0.25 }),
    schema: [
      { key: 'resistance', label: 'Direnç', kind: 'number', unit: 'Ω', min: 0.001, log: [0, 6.5] },
      {
        key: 'resistance',
        label: 'Standart değer',
        kind: 'select',
        options: [10, 47, 100, 220, 330, 470, 1000, 2200, 4700, 10000, 47000, 100000, 1000000].map((v) => [v, ohm(v)]),
      },
      { key: 'ratedPower', label: 'Anma gücü', kind: 'number', unit: 'W', min: 0.01 },
    ],
    ...resistive((c) => c.props.resistance),
    warn: (c, st, r) => (r.P > c.props.ratedPower ? `${c.label} aşırı ısınıyor: ${r.P.toFixed(2)} W > ${c.props.ratedPower} W anma gücü.` : null),
  },
  {
    type: 'potentiometer',
    name: 'Potansiyometre',
    prefix: 'POT',
    category: 'Pasif',
    desc: 'Ayarlı direnç. Orta uç (silici) iki uç arasında gerilim bölücü oluşturur.',
    terminals: [
      { x: -1, z: 0, name: '1' },
      { x: 0, z: 0, name: 'Orta' },
      { x: 1, z: 0, name: '3' },
    ],
    defaults: () => ({ resistance: 10000, position: 50 }),
    schema: [
      { key: 'position', label: 'Konum', kind: 'range', unit: '%', min: 0, max: 100, step: 1 },
      { key: 'resistance', label: 'Toplam direnç', kind: 'number', unit: 'Ω', min: 1, log: [1, 6] },
    ],
    stamp(ctx, c, st, e) {
      const [a, w, b] = e.nodes;
      const p = clamp(c.props.position / 100, 0, 1);
      ctx.g(a, w, 1 / Math.max(p * c.props.resistance, 0.5));
      ctx.g(w, b, 1 / Math.max((1 - p) * c.props.resistance, 0.5));
    },
    report(c, st, S) {
      const p = clamp(c.props.position / 100, 0, 1);
      const Ia = (S.v(0) - S.v(1)) / Math.max(p * c.props.resistance, 0.5);
      const Ib = (S.v(1) - S.v(2)) / Math.max((1 - p) * c.props.resistance, 0.5);
      const V = S.v(0) - S.v(2);
      return { V, I: snapI(Ia), P: Math.abs((S.v(0) - S.v(1)) * Ia) + Math.abs((S.v(1) - S.v(2)) * Ib), wiper: S.v(1) - S.v(2) };
    },
  },
  {
    type: 'ldr',
    name: 'LDR (ışık sensörü)',
    prefix: 'LDR',
    category: 'Pasif',
    desc: 'Işık arttıkça direnci düşer. Karanlıkta ~1 MΩ, aydınlıkta birkaç yüz Ω.',
    terminals: twoTerm(0.5),
    defaults: () => ({ lux: 300 }),
    schema: [{ key: 'lux', label: 'Ortam ışığı', kind: 'range', unit: 'lx', min: 0, max: 2000, step: 10 }],
    ...resistive((c) => ldrR(c.props.lux)),
    report(c, st, S) {
      const R = ldrR(c.props.lux);
      const V = S.v(0) - S.v(1);
      return { V, I: snapI(V / R), P: (V * V) / R, R };
    },
  },
  {
    type: 'ntc',
    name: 'NTC termistör',
    prefix: 'TH',
    category: 'Pasif',
    desc: 'Sıcaklık arttıkça direnci düşer (10 kΩ, B=3950).',
    terminals: twoTerm(0.5),
    defaults: () => ({ temperature: 25 }),
    schema: [{ key: 'temperature', label: 'Sıcaklık', kind: 'range', unit: '°C', min: -20, max: 120, step: 1 }],
    ...resistive((c) => ntcR(c.props.temperature)),
    report(c, st, S) {
      const R = ntcR(c.props.temperature);
      const V = S.v(0) - S.v(1);
      return { V, I: snapI(V / R), P: (V * V) / R, R };
    },
  },
  {
    type: 'capacitor',
    name: 'Kondansatör (seramik)',
    prefix: 'C',
    category: 'Pasif',
    desc: 'Elektrik yükü depolar. Kutupsuzdur.',
    terminals: twoTerm(0.5),
    defaults: () => ({ capacitance: 0.1, ratedVoltage: 50 }),
    schema: [
      { key: 'capacitance', label: 'Kapasite', kind: 'number', unit: 'µF', min: 1e-6, log: [-6, 4] },
      { key: 'ratedVoltage', label: 'Dayanma gerilimi', kind: 'number', unit: 'V', min: 1 },
    ],
    ...capacitor(false),
  },
  {
    type: 'electrolytic',
    name: 'Elektrolitik kondansatör',
    prefix: 'C',
    category: 'Pasif',
    desc: 'Büyük kapasiteli, kutuplu kondansatör. Ters bağlanırsa veya gerilimi aşılırsa patlar!',
    terminals: twoTerm(0.5, ['+', '−']),
    defaults: () => ({ capacitance: 100, ratedVoltage: 16, blown: false }),
    schema: [
      { key: 'capacitance', label: 'Kapasite', kind: 'number', unit: 'µF', min: 0.1, log: [-1, 4.5] },
      { key: 'ratedVoltage', label: 'Dayanma gerilimi', kind: 'number', unit: 'V', min: 1 },
      { kind: 'action', label: 'Yenisiyle değiştir', action: 'repair', when: (c) => c.props.blown },
    ],
    ...capacitor(true),
  },
  {
    type: 'inductor',
    name: 'Bobin',
    prefix: 'L',
    category: 'Pasif',
    desc: 'Manyetik alanda enerji depolar; akımdaki ani değişime karşı koyar.',
    terminals: twoTerm(1),
    dynamic: true,
    defaults: () => ({ inductance: 10, resistance: 1 }),
    schema: [
      { key: 'inductance', label: 'Endüktans', kind: 'number', unit: 'mH', min: 0.001, log: [-3, 4] },
      { key: 'resistance', label: 'Sargı direnci', kind: 'number', unit: 'Ω', min: 0.001 },
    ],
    initState: () => ({ i: 0 }),
    internalNodes: () => 1,
    stamp(ctx, c, st, e) {
      const [a, b] = e.nodes;
      const m = e.internal[0];
      ctx.g(a, m, 1 / Math.max(c.props.resistance, 1e-3));
      if (ctx.dt) {
        const G = ctx.dt / (c.props.inductance * 1e-3);
        ctx.g(m, b, G);
        ctx.i(m, b, st.i);
      } else ctx.g(m, b, 1e3);
    },
    current(c, st, S) {
      return (S.v(0) - S.int(0)) / Math.max(c.props.resistance, 1e-3);
    },
    commit(c, st, S, dt) {
      st.i = (S.v(0) - S.int(0)) / Math.max(c.props.resistance, 1e-3);
    },
  },
  {
    type: 'fuse',
    name: 'Sigorta',
    prefix: 'F',
    category: 'Pasif',
    desc: 'Akım sınırını aşınca atar ve devreyi keser.',
    terminals: twoTerm(1),
    defaults: () => ({ rating: 0.5, blown: false }),
    schema: [
      { key: 'rating', label: 'Atma akımı', kind: 'number', unit: 'A', min: 0.01 },
      { kind: 'action', label: 'Sigortayı değiştir', action: 'repair', when: (c) => c.props.blown },
    ],
    ...resistive((c) => (c.props.blown ? null : 0.05)),
    check(c, st, r, S, env) {
      if (!c.props.blown && Math.abs(r.I) > c.props.rating) {
        c.props.blown = true;
        env.events.push(`${c.label} attı: ${Math.abs(r.I).toFixed(2)} A > ${c.props.rating} A.`);
        return true;
      }
      return false;
    },
  },
  {
    type: 'switch',
    name: 'Anahtar',
    prefix: 'S',
    category: 'Giriş',
    desc: 'Açma-kapama anahtarı. 3B sahnede iki kez tıklayarak aç/kapat.',
    terminals: twoTerm(1),
    defaults: () => ({ closed: true }),
    schema: [{ key: 'closed', label: 'Kapalı', kind: 'toggle', on: 'Anahtarı aç', off: 'Anahtarı kapat' }],
    ...resistive((c) => (c.props.closed ? SW_R : null)),
  },
  {
    type: 'button',
    name: 'Buton (push button)',
    prefix: 'BTN',
    category: 'Giriş',
    desc: 'Basılı tutulduğu sürece devreyi kapatır. 3B sahnede üzerine basılı tut.',
    terminals: twoTerm(1),
    defaults: () => ({ pressed: false }),
    schema: [{ kind: 'action', label: 'Basılı tut', action: 'press' }],
    ...resistive((c) => (c.props.pressed ? SW_R : null)),
  },
  {
    type: 'relay',
    name: 'Röle (5 V)',
    prefix: 'K',
    category: 'Giriş',
    desc: 'Bobinden akım geçince kontak değiştirir: COM, NO (normalde açık) ya da NC (normalde kapalı) uca bağlanır.',
    terminals: [
      { x: -1, z: 0.5, name: 'Bobin+' },
      { x: -1, z: -0.5, name: 'Bobin−' },
      { x: 1, z: 0, name: 'COM' },
      { x: 0.5, z: -1, name: 'NO' },
      { x: 0.5, z: 1, name: 'NC' },
    ],
    defaults: () => ({ coilVoltage: 5 }),
    initState: () => ({ on: false }),
    stamp(ctx, c, st, e) {
      const [c1, c2, com, no, nc] = e.nodes;
      ctx.g(c1, c2, 1 / 70);
      ctx.g(com, st.on ? no : nc, 1 / SW_R);
    },
    report(c, st, S) {
      const V = S.v(0) - S.v(1);
      const I = snapI(V / 70);
      return { V, I, P: V * I, on: st.on };
    },
    check(c, st, r, S, env) {
      const I = Math.abs(r.I);
      if (!st.on && I > 0.045) {
        st.on = true;
        env.events.push(`${c.label} çekti (tık!).`);
        return true;
      }
      if (st.on && I < 0.02) {
        st.on = false;
        return true;
      }
      return false;
    },
  },
  {
    type: 'lamp',
    name: 'Ampul',
    prefix: 'L',
    category: 'Çıkış',
    desc: 'Akkor flamanlı ampul. Anma gücünün 2 katı aşılırsa yanar.',
    terminals: twoTerm(1),
    defaults: () => ({ resistance: 30, ratedPower: 3, burned: false }),
    schema: [
      { key: 'resistance', label: 'Direnç', kind: 'number', unit: 'Ω', min: 0.1, log: [0, 4] },
      { key: 'ratedPower', label: 'Anma gücü', kind: 'number', unit: 'W', min: 0.01 },
      { kind: 'action', label: 'Ampulü değiştir', action: 'repair', when: (c) => c.props.burned },
    ],
    ...resistive((c) => (c.props.burned ? null : c.props.resistance)),
    check(c, st, r, S, env) {
      if (!c.props.burned && r.P > 2 * c.props.ratedPower) {
        c.props.burned = true;
        env.events.push(`${c.label} aşırı güç nedeniyle yandı (${r.P.toFixed(2)} W > ${c.props.ratedPower} W anma gücü).`);
        return true;
      }
      return false;
    },
  },
  {
    type: 'motor',
    name: 'DC motor',
    prefix: 'M',
    category: 'Çıkış',
    desc: 'Akımla orantılı hızda döner. Yönü akım yönüne bağlıdır.',
    terminals: twoTerm(1),
    defaults: () => ({ resistance: 20, ratedPower: 5 }),
    schema: [
      { key: 'resistance', label: 'Sargı direnci', kind: 'number', unit: 'Ω', min: 0.1, log: [0, 3] },
      { key: 'ratedPower', label: 'Anma gücü', kind: 'number', unit: 'W', min: 0.01 },
    ],
    ...resistive((c) => c.props.resistance),
    warn: (c, st, r) => (r.P > c.props.ratedPower ? `${c.label} aşırı ısınıyor: ${r.P.toFixed(2)} W > ${c.props.ratedPower} W anma gücü.` : null),
  },
  {
    type: 'buzzer',
    name: 'Buzzer',
    prefix: 'BZ',
    category: 'Çıkış',
    desc: 'Aktif buzzer: gerilim verilince öter. Arduino tone() ile farklı notalar çalar.',
    terminals: twoTerm(0.5, ['+', '−']),
    defaults: () => ({}),
    ...resistive(() => 200),
    report(c, st, S, sim) {
      const V = S.v(0) - S.v(1);
      const I = snapI(V / 200);
      return { V, I, P: V * I, sounding: V > 1.5 };
    },
  },
  {
    type: 'ammeter',
    name: 'Ampermetre',
    prefix: 'A',
    category: 'Ölçü',
    desc: 'Devreye seri bağlanır, üzerinden geçen akımı gösterir.',
    terminals: twoTerm(1, ['+', '−']),
    defaults: () => ({}),
    ...resistive(() => 0.01),
  },
  {
    type: 'voltmeter',
    name: 'Voltmetre',
    prefix: 'VM',
    category: 'Ölçü',
    desc: 'Paralel bağlanır, iki ucu arasındaki gerilimi gösterir (10 MΩ iç direnç).',
    terminals: twoTerm(1, ['+', '−']),
    defaults: () => ({}),
    ...resistive(() => 1e7),
  },
];

function capacitor(polar) {
  return {
    dynamic: true,
    initState: () => ({ v: 0 }),
    onReset(c) {
      // durum sıfırlanır; patlamış parça değiştirilene kadar patlamış kalır
    },
    stamp(ctx, c, st, e) {
      if (polar && c.props.blown) return;
      const [a, b] = e.nodes;
      if (ctx.dt) {
        const G = (c.props.capacitance * 1e-6) / ctx.dt;
        ctx.g(a, b, G);
        ctx.i(a, b, -G * st.v);
      }
    },
    current(c, st, S) {
      if (!S.dt || (polar && c.props.blown)) return 0;
      return ((c.props.capacitance * 1e-6) / S.dt) * (S.v(0) - S.v(1) - st.v);
    },
    report(c, st, S) {
      const V = S.v(0) - S.v(1);
      const I = S.dt && !(polar && c.props.blown) ? snapI(((c.props.capacitance * 1e-6) / S.dt) * (V - st.v)) : 0;
      return { V, I, P: Math.abs(V * I), energy: 0.5 * c.props.capacitance * 1e-6 * V * V };
    },
    commit(c, st, S, dt) {
      st.iLast = ((c.props.capacitance * 1e-6) / dt) * (S.v(0) - S.v(1) - st.v);
      st.v = polar && c.props.blown ? 0 : S.v(0) - S.v(1);
    },
    check(c, st, r, S, env) {
      if (!polar || c.props.blown) return false;
      const V = r.V;
      if (V < -1.5 || V > c.props.ratedVoltage * 1.2) {
        c.props.blown = true;
        st.v = 0;
        env.events.push(
          V < 0
            ? `${c.label} PATLADI: elektrolitik kondansatör ters bağlandı (${V.toFixed(1)} V).`
            : `${c.label} PATLADI: dayanma gerilimi aşıldı (${V.toFixed(1)} V > ${c.props.ratedVoltage} V).`,
        );
        return true;
      }
      return false;
    },
    warn: (c, st, r) => (!polar || c.props.blown || r.V >= -0.3 ? null : `${c.label} ters kutuplanmış!`),
  };
}

export function ldrR(lux) {
  if (lux <= 0.5) return 1e6;
  return clamp(10000 * Math.pow(lux / 10, -0.8), 100, 1e6);
}

export function ntcR(tc) {
  const T = tc + 273.15;
  return 10000 * Math.exp(3950 * (1 / T - 1 / 298.15));
}

function ohm(v) {
  if (v >= 1e6) return `${v / 1e6} MΩ`;
  if (v >= 1e3) return `${v / 1e3} kΩ`;
  return `${v} Ω`;
}

// Akım raporunu direnç tanımlarında kullanmak için
export const currentOf = (def, c, st, S) => (def.current ? def.current(c, st, S) : 0);
