// Kaynaklar, pasif parçalar, giriş/çıkış ve ölçü aletleri.
import { NOTE_PAPERS, NOTE_INKS } from './note-style.js';
import { twoTerm, tagTerms, POST_Y, clamp, actual, diodeIV, stampDiode, vcritOf } from './util.js';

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
  aa: { voltage: 1.5, internalR: 0.15, capacity: 2500, name: 'AA kalem pil (1,5 V)' },
  aaa: { voltage: 1.5, internalR: 0.25, capacity: 1000, name: 'AAA ince pil (1,5 V)' },
  '9v': { voltage: 9, internalR: 1.5, capacity: 500, name: '9 V pil' },
  cr2032: { voltage: 3, internalR: 15, capacity: 220, name: 'CR2032 düğme pil (3 V)' },
  liion: { voltage: 3.7, internalR: 0.08, capacity: 3000, rechargeable: true, name: 'Li-ion 18650 (3,7 V, şarj edilebilir)' },
  pack4aa: { voltage: 6, internalR: 0.6, capacity: 2500, name: '4×AA pil yuvası (6 V)' },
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
      const { V, R } = batteryState(c);
      ctx.g(p, inner, 1 / Math.max(R, 1e-4));
      ctx.vsrc(e.branches[0], inner, n, V);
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

/** Gerçekçi boşalma açıksa şarj durumuna (soc) göre açık devre gerilimi ve iç direnç. */
export function batteryState(c) {
  const p = c.props;
  const R0 = p.internalR || 0;
  if (p.fault === 'dead') return { V: p.voltage * 0.05, R: R0 * 20 + 5 };
  if (!p.realistic || c.type !== 'battery') return { V: p.voltage, R: R0 };
  const soc = clamp(p.soc ?? 1, 0, 1);
  const curve = soc > 0.08 ? 0.86 + 0.14 * soc : (0.86 + 0.14 * 0.08) * (soc / 0.08);
  if (p.fault === 'dead') return { V: p.voltage * 0.05, R: R0 * 20 + 5 };
  return { V: p.voltage * curve, R: (R0 + 0.01) * (1 + 3 * (1 - soc)) };
}

export const PARTS = [
  {
    type: 'battery',
    name: 'Pil',
    prefix: 'V',
    desc: 'Doğru akım kaynağı. Hazır pil modellerinden birini seçebilir ya da gerilimi kendin girebilirsin.',
    terminals: twoTerm(1.5, ['+', '−']),
    defaults: () => ({ voltage: 9, internalR: 0, model: 'custom', realistic: false, capacity: 500, soc: 1 }),
    schema: [
      {
        key: 'model',
        label: 'Pil modeli',
        kind: 'select',
        rebuild: true,
        options: [['custom', 'Özel'], ...Object.entries(BATTERY_MODELS).filter(([, v]) => v).map(([k, v]) => [k, v.name])],
        apply: (c, v) => {
          const m = BATTERY_MODELS[v];
          if (m) Object.assign(c.props, { voltage: m.voltage, internalR: m.internalR, capacity: m.capacity, rechargeable: !!m.rechargeable, soc: 1 });
        },
      },
      { key: 'voltage', label: 'Gerilim', kind: 'number', unit: 'V', min: 0.1, max: 1000, slider: [0.5, 48, 0.5], custom: true },
      { key: 'internalR', label: 'İç direnç', kind: 'number', unit: 'Ω', min: 0, max: 1000, custom: true },
      { key: 'realistic', label: 'Gerçekçi boşalma', kind: 'toggle', on: '🔋 Gerçekçi boşalma: AÇIK', off: '🔋 Gerçekçi boşalmayı aç' },
      { key: 'capacity', label: 'Pil kapasitesi', kind: 'number', unit: 'mAh', min: 1, max: 100000, when: (c) => c.props.realistic },
      { kind: 'action', label: '🔄 Yeni pil tak (%100)', action: 'freshBattery', when: (c) => c.props.realistic },
    ],
    ...voltageSource({
      dynamic: (c) => !!c.props.realistic,
      commit(c, st, S, dt) {
        if (!c.props.realistic) return;
        const out = -S.br(0);
        const cap = Math.max(c.props.capacity || 1000, 1) * 3.6; // coulomb
        const rech = c.props.rechargeable || c.props.model === 'liion';
        let soc = (c.props.soc ?? 1) - (out * dt) / cap;
        if (!rech) soc = Math.min(soc, c.props.soc ?? 1);
        c.props.soc = clamp(soc, 0, 1);
      },
      report(c, st, S) {
        const out = snapI(-S.br(0));
        const V = S.v(0) - S.v(1);
        const r = { V, I: -out, P: V * out, output: out };
        if (c.props.realistic) {
          r.soc = c.props.soc ?? 1;
          r.hoursLeft = out > 1e-6 ? (r.soc * (c.props.capacity || 1000)) / 1000 / out : Infinity;
        }
        return r;
      },
      warn: (c, st, r) => (c.props.realistic && (c.props.soc ?? 1) < 0.05 ? `${c.label}: pil bitti (%${Math.round((c.props.soc ?? 0) * 100)}).` : null),
    }),
  },
  {
    type: 'dcsupply',
    name: 'Ayarlı güç kaynağı',
    prefix: 'PS',
    category: 'Kaynaklar',
    desc: 'Laboratuvar tipi ayarlanabilir DC güç kaynağı (0–30 V). Kırmızı direk +, siyah direk −.',
    terminals: tagTerms(twoTerm(1.5, ['+', '−']), [['red', '+'], ['black', '−']]),
    termY: POST_Y,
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
    type: 'note',
    name: 'Not kartı',
    prefix: 'N',
    category: 'Montaj',
    desc: 'Devreye açıklama yazmak için not. Elektriksel olarak devreye katılmaz.',
    terminals: [],
    labelY: 1.4,
    defaults: () => ({ text: 'Not: buraya açıklama yaz', color: 'yellow', ink: 'auto', fontSize: 'auto', size: 'medium', bold: true, align: 'left' }),
    schema: [
      { key: 'text', label: 'Metin', kind: 'text', placeholder: 'Notunu yaz… (Enter = yeni satır)' },
      { key: 'color', label: 'Kağıt rengi', kind: 'swatch', options: NOTE_PAPERS },
      { key: 'ink', label: 'Yazı rengi', kind: 'swatch', options: NOTE_INKS },
      { key: 'fontSize', label: 'Yazı boyutu', kind: 'select', options: [['auto', 'Otomatik sığdır'], ['small', 'Küçük'], ['medium', 'Orta'], ['large', 'Büyük']] },
      { key: 'size', label: 'Kart boyu', kind: 'select', rebuild: true, options: [['small', 'Küçük'], ['medium', 'Orta'], ['large', 'Büyük'], ['wide', 'Geniş']] },
      { key: 'align', label: 'Hizalama', kind: 'select', options: [['left', 'Sola'], ['center', 'Ortaya']] },
      { key: 'bold', label: 'Kalın yazı', kind: 'toggle', on: 'B  Kalın yazı: AÇIK', off: 'B  Kalın yazı: kapalı' },
    ],
  },
  {
    type: 'resistor',
    name: 'Direnç',
    prefix: 'R',
    category: 'Pasif',
    desc: 'Akımı sınırlar. Renk bantları değerini gösterir. Anma gücü aşılırsa ısınır.',
    terminals: twoTerm(1),
    defaults: () => ({ resistance: 220, ratedPower: 0.25, tolerance: 5, kind: 'carbon' }),
    schema: [
      {
        key: 'kind',
        label: 'Tip',
        kind: 'select',
        rebuild: true,
        options: [['carbon', 'Karbon film (bej, ±%5)'], ['metal', 'Metal film (mavi, ±%1)'], ['wire', 'Tel sargılı (seramik gövde, yüksek güç)']],
        apply: (c, v) => {
          c.props.tolerance = v === 'metal' ? 1 : 5;
          if (v === 'wire' && c.props.ratedPower < 2) c.props.ratedPower = 5;
          if (v !== 'wire' && c.props.ratedPower > 2) c.props.ratedPower = 0.25;
        },
      },
      { key: 'resistance', label: 'Direnç', kind: 'number', unit: 'Ω', min: 0.001, log: [0, 6.5] },
      {
        key: 'resistance',
        label: 'Standart değer',
        kind: 'select',
        options: [10, 47, 100, 220, 330, 470, 1000, 2200, 4700, 10000, 47000, 100000, 1000000].map((v) => [v, ohm(v)]),
      },
      { key: 'ratedPower', label: 'Anma gücü', kind: 'select', rebuild: true, options: [[0.125, '⅛ W (küçük)'], [0.25, '¼ W (standart)'], [0.5, '½ W'], [1, '1 W'], [2, '2 W'], [5, '5 W (tel sargılı)'], [10, '10 W (tel sargılı)']] },
      { key: 'tolerance', label: 'Tolerans', kind: 'select', options: [[1, '±%1 (kahverengi)'], [2, '±%2 (kırmızı)'], [5, '±%5 (altın)'], [10, '±%10 (gümüş)']] },
    ],
    ...resistive((c) => actual(c, 'resistance')),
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
    defaults: () => ({ resistance: 10000, position: 50, style: 'rotary' }),
    schema: [
      { key: 'position', label: 'Konum', kind: 'range', unit: '%', min: 0, max: 100, step: 1 },
      { key: 'style', label: 'Tip', kind: 'select', rebuild: true, options: [['rotary', 'Döner potansiyometre (milli)'], ['trimmer', 'Trimpot (tornavidayla ayarlı)']] },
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
    name: 'Kondansatör (kutupsuz)',
    prefix: 'C',
    category: 'Pasif',
    desc: 'Elektrik yükü depolar. Kutupsuzdur: iki yönde de takılabilir. Seramik (pF–µF, küçük, ucuz) ya da film/polyester (kararlı, ses ve zamanlama devreleri) tipleri vardır.',
    terminals: twoTerm(0.5),
    defaults: () => ({ capacitance: 0.1, ratedVoltage: 50, tolerance: 10, kind: 'ceramic' }),
    schema: [
      { key: 'kind', label: 'Tip', kind: 'select', rebuild: true, options: [['ceramic', 'Seramik disk'], ['film', 'Polyester film (MKT kutu)']], apply: (c, v) => (c.props.tolerance = v === 'film' ? 5 : 10) },
      { key: 'capacitance', label: 'Standart değer', kind: 'select', rebuild: true, options: [[0.0001, '100 pF (101)'], [0.001, '1 nF (102)'], [0.01, '10 nF (103)'], [0.022, '22 nF (223)'], [0.1, '100 nF (104)'], [0.47, '470 nF (474)'], [1, '1 µF (105)']] },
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
    defaults: () => ({ capacitance: 100, ratedVoltage: 16, blown: false, tolerance: 20 }),
    schema: [
      { key: 'capacitance', label: 'Kapasite', kind: 'number', unit: 'µF', min: 0.1, log: [-1, 4.5], rebuild: true },
      { key: 'ratedVoltage', label: 'Dayanma gerilimi', kind: 'select', rebuild: true, options: [6.3, 10, 16, 25, 35, 50, 63, 100].map((v) => [v, `${String(v).replace('.', ',')} V`]) },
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
        // L·di/dt = v  →  i = v·dt/(a·L) + h/a  (Gear-2 ya da geri Euler)
        if (st.x1 !== st.i) {
          st.x1 = st.i;
          st.n2 = false;
        }
        const k = gearCoef(st, ctx.dt);
        ctx.g(m, b, ctx.dt / (k.a * c.props.inductance * 1e-3));
        ctx.i(m, b, k.h / k.a);
      } else ctx.g(m, b, 1e3);
    },
    current(c, st, S) {
      return (S.v(0) - S.int(0)) / Math.max(c.props.resistance, 1e-3);
    },
    commit(c, st, S, dt) {
      st.i = (S.v(0) - S.int(0)) / Math.max(c.props.resistance, 1e-3);
      gearCommit(st, st.i, dt);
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
    desc: 'Basılı tutulduğu sürece devreyi kapatır. 3B sahnede üzerine basılı tut. İki butona birden: dokunmatikte iki parmakla; fareyle birine çift tıkla (basılı kilitlenir, tek tıkla bırakılır), ötekine bas.',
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
    handlesBurn: true,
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
    // c.emf: robot dünyası dönen motorun geri EMF'sini yazar (I = (V − E)/R)
    stamp(ctx, c, st, e) {
      const R = Math.max(c.props.resistance, 1e-6);
      ctx.g(e.nodes[0], e.nodes[1], 1 / R);
      if (c.emf) ctx.i(e.nodes[0], e.nodes[1], -c.emf / R);
    },
    current(c, st, S) {
      return (S.v(0) - S.v(1) - (c.emf || 0)) / Math.max(c.props.resistance, 1e-6);
    },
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
    desc: 'Devreye seri bağlanır, üzerinden geçen akımı gösterir. Akım kırmızı (+) uçtan girip siyah (−) uçtan çıkarsa okuma pozitiftir.',
    terminals: tagTerms(twoTerm(1, ['+', '−']), [['red', '+'], ['black', '−']]),
    termY: POST_Y,
    defaults: () => ({}),
    ...resistive(() => 0.01),
    warn: (c, st, r) => (Math.abs(r.I) > 10 ? `${c.label}: ${Math.abs(r.I).toFixed(0)} A — ampermetre kaynağa paralel bağlanmış olabilir. İç direnci çok küçüktür (0,01 Ω); yüke seri bağlanır.` : null),
  },
  {
    type: 'voltmeter',
    name: 'Voltmetre',
    prefix: 'VM',
    category: 'Ölçü',
    desc: 'Paralel bağlanır, iki ucu arasındaki gerilimi gösterir (10 MΩ iç direnç).',
    terminals: tagTerms(twoTerm(1, ['+', '−']), [['red', '+'], ['black', '−']]),
    termY: POST_Y,
    defaults: () => ({}),
    ...resistive(() => 1e7),
  },
];

/** Güneş paneli: ışık akımı kaynağı + paralel diyot (fotovoltaik model). */
const PV_A = 0.35; // n · Ns · Vt
function pvParams(c) {
  const isc = (c.props.watts / c.props.voc) * 1.25;
  const Is = isc / Math.exp(c.props.voc / PV_A);
  return { isc, d: { Is, nVt: PV_A, vcrit: vcritOf(Is, PV_A) } };
}

PARTS.push({
  type: 'solar',
  name: 'Güneş paneli',
  prefix: 'PV',
  category: 'Kaynaklar',
  desc: 'Işıkla elektrik üretir. Akım ışık şiddetiyle (W/m²) orantılıdır; açık devre gerilimi ~6 V. Diyotla bir pili (Li-ion) şarj edebilir.',
  terminals: twoTerm(1.5, ['+', '−']),
  nonlinear: true,
  sourceNeg: 1,
  source: (c) => c.props.voc,
  defaults: () => ({ irradiance: 800, voc: 6, watts: 1 }),
  schema: [
    { key: 'irradiance', label: 'Güneş ışığı', kind: 'range', unit: 'W/m²', min: 0, max: 1000, step: 10 },
    { key: 'watts', label: 'Panel gücü', kind: 'select', options: [[0.5, '0,5 W'], [1, '1 W'], [2, '2 W'], [5, '5 W']] },
    { key: 'voc', label: 'Açık devre gerilimi', kind: 'select', options: [[5, '5 V'], [6, '6 V'], [12, '12 V'], [18, '18 V']] },
  ],
  stamp(ctx, c, st, e) {
    const [p, n] = e.nodes;
    const { isc, d } = pvParams(c);
    const iph = (isc * clamp(c.props.irradiance, 0, 1200)) / 1000;
    ctx.i(n, p, iph);
    stampDiode(ctx, p, n, st, 'vd', d);
    ctx.g(p, n, 1 / 2000);
  },
  report(c, st, S) {
    const { isc, d } = pvParams(c);
    const V = S.v(0) - S.v(1);
    const iph = (isc * clamp(c.props.irradiance, 0, 1200)) / 1000;
    const out = snapI(iph - diodeIV(V, d).I - V / 2000);
    return { V, I: -out, P: V * out, output: out };
  },
});

/**
 * Enerji depolayan elemanların zaman ayrıklaştırması: adım sabitse 2. derece Gear (BDF2),
 * ilk adımda ya da adım boyu değiştiyse geri Euler. BDF2 AC’de geri Euler’in yapay sönümünü
 * (≈ ω·dt/2 oranında ek kayıp) ortadan kaldırır ve L-kararlıdır: kare dalga kenarlarında salınmaz.
 * Dönen { a, h }: x′ ≈ (a·x_n − h) / dt.
 */
export function gearCoef(st, dt) {
  if (st.n2 && st.dtp && Math.abs(st.dtp - dt) <= 1e-9 * dt) return { a: 1.5, h: 2 * st.x1 - 0.5 * st.x2 };
  return { a: 1, h: st.x1 ?? 0 };
}
/** Kabul edilen adımın değerini geçmişe yaz */
export function gearCommit(st, x, dt) {
  st.n2 = st.x1 !== undefined && !!st.dtp && Math.abs(st.dtp - dt) <= 1e-9 * dt;
  st.x2 = st.x1 ?? x;
  st.x1 = x;
  st.dtp = dt;
}

export function capacitor(polar) {
  const cap = (c) => actual(c, 'capacitance') * 1e-6;
  // geçmiş: st.x1 = st.v (son gerilim); st.v ayrıca başka yerlerce okunur
  const sync = (st) => {
    if (st.x1 !== st.v) {
      st.x1 = st.v;
      st.n2 = false;
    }
  };
  const iOf = (c, st, V, dt) => {
    sync(st);
    const { a, h } = gearCoef(st, dt);
    return (cap(c) / dt) * (a * V - h);
  };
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
        sync(st);
        const k = gearCoef(st, ctx.dt);
        const G0 = cap(c) / ctx.dt;
        ctx.g(a, b, k.a * G0);
        ctx.i(a, b, -G0 * k.h);
      }
    },
    current(c, st, S) {
      if (!S.dt || (polar && c.props.blown)) return 0;
      return iOf(c, st, S.v(0) - S.v(1), S.dt);
    },
    report(c, st, S) {
      const V = S.v(0) - S.v(1);
      const I = S.dt && !(polar && c.props.blown) ? snapI(iOf(c, st, V, S.dt)) : 0;
      return { V, I, P: Math.abs(V * I), energy: 0.5 * c.props.capacitance * 1e-6 * V * V };
    },
    commit(c, st, S, dt) {
      const V = S.v(0) - S.v(1);
      st.iLast = iOf(c, st, V, dt);
      st.v = polar && c.props.blown ? 0 : V;
      gearCommit(st, st.v, dt);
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
    warn: (c, st, r) => (!polar || c.props.blown || r.V >= -1 ? null : `${c.label} ters kutuplanmış!`),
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
