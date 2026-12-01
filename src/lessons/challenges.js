// Tasarım görevleri: açık uçlu problemler. Öğrenci devreyi kendi tasarlar; program devrenin bir kopyası
// üzerinde test tezgâhı kurarak (ışığı değiştir, anahtarlara bas, potu çevir…) otomatik puanlar.
import { Circuit } from '../circuit.js';
import { Simulation } from '../sim/simulation.js';
import { lab, comps, rep, I, lit, sameNet, meter, boards } from './kit.js';
import { find555 } from '../ui/explain.js';
import { nearestE, E12 } from '../ui/calculators.js';

// ---------------------------------------------------------------- yardımcılar

/** Devrenin kopyasını kur, değiştir, bir süre çalıştır → { circuit, sim } */
export function bench(x, mutate, secs = 0.4) {
  const c = Circuit.fromJSON(x.circuit.toJSON());
  mutate?.(c);
  const sim = new Simulation(c);
  for (let k = 0; k < Math.round(secs * 60); k++) sim.advance(1 / 60);
  return { circuit: c, sim };
}
const setAll = (c, type, props) => c.components.filter((k) => k.type === type).forEach((k) => Object.assign(k.props, props));

/** a.ta ile b.tb doğrudan ya da tek bir direnç üzerinden bağlı mı? */
function linked(x, a, ta, b, tb) {
  if (sameNet(x, a, ta, b, tb)) return true;
  return comps(x, 'resistor').some((r) => (sameNet(x, a, ta, r, 0) && sameNet(x, r, 1, b, tb)) || (sameNet(x, a, ta, r, 1) && sameNet(x, r, 0, b, tb)));
}

const IGNORE = new Set(['breadboard', 'ground', 'note', 'junction', 'multimeter']);
function allowedCheck(x, allowed) {
  const bad = [...new Set(x.circuit.components.filter((c) => !IGNORE.has(c.type) && !allowed.includes(c.type)).map((c) => c.type))];
  return { text: bad.length ? `Yalnızca izin verilen parçalar (fazla: ${bad.join(', ')})` : 'Yalnızca izin verilen parçalar kullanıldı', ok: !bad.length, req: true };
}
const noBurn = (x) => ({ text: 'Hiçbir parça yanmadı / patlamadı', ok: !x.circuit.components.some((c) => c.props.burned || c.props.blown), req: true });
const mA = (a) => `${(a * 1000).toFixed(1)} mA`;

/** checks → { ok, stars (0–3), checks } */
export function grade(checks) {
  const ok = checks.filter((c) => c.req).every((c) => c.ok);
  const bonus = checks.filter((c) => !c.req && c.ok).length;
  return { ok, stars: ok ? Math.min(3, 1 + bonus) : 0, checks };
}

// ---------------------------------------------------------------- görevler

export const CHALLENGES = [
  {
    id: 'c-led10',
    title: 'LED’den tam 10 mA geçir',
    difficulty: 1,
    brief: '9 V pil ile kırmızı LED’den **10 mA (±%10)** akım geçen bir devre kur. LED yanmasın!',
    allowed: ['battery', 'resistor', 'led', 'switch'],
    hint: 'R = (V − V_f) / I = (9 − 1,9) / 0,010. Araçlar → LED seri direnci hesaplayıcısı yardımcı olur.',
    lesson: 'l3-led',
    start() {
      const { c, add } = lab();
      add('battery', { voltage: 9 }, -6, 0, 1);
      add('led', { color: 'red' }, 4, 0);
      return c;
    },
    score(x) {
      const leds = comps(x, 'led');
      const best = leds.map((l) => I(x, l)).sort((a, b) => Math.abs(a - 0.01) - Math.abs(b - 0.01))[0] ?? 0;
      const rs = comps(x, 'resistor');
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `LED akımı 9–11 mA (şu an ${mA(best)})`, ok: best >= 0.009 && best <= 0.011, req: true },
        { text: 'Hassas: 9,5–10,5 mA', ok: best >= 0.0095 && best <= 0.0105 },
        { text: 'Standart (E12) direnç değeri kullanıldı', ok: rs.length > 0 && rs.every((r) => Math.abs(nearestE(r.props.resistance, E12) - r.props.resistance) < 0.5) },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const b = add('battery', { voltage: 9 }, -6, 0, 1);
      const r = add('resistor', { resistance: 680 }, 0, -3);
      const l = add('led', { color: 'red' }, 4, 0);
      wire(T(b, '+'), T(r, 0));
      wire(T(r, 1), T(l, 'Anot'));
      wire(T(l, 'Katot'), T(b, '−'));
      return c;
    },
  },
  {
    id: 'c-paralel',
    title: 'İki LED, eşit parlaklık',
    difficulty: 1,
    brief: '9 V’tan beslenen **iki LED** paralel kollarda, ikisi de **8–15 mA** arasında ve birbirine yakın (fark < %10) parlaklıkta yansın.',
    allowed: ['battery', 'resistor', 'led', 'switch'],
    hint: 'Her LED’e ayrı direnç koy: ortak direnç kullanırsan LED’lerin küçük farkları akımı eşitsiz böler.',
    lesson: 'l2-paralel',
    start() {
      const { c, add } = lab();
      add('battery', { voltage: 9 }, -8, 0, 1);
      add('led', { color: 'green' }, 4, -3);
      add('led', { color: 'green' }, 4, 3);
      return c;
    },
    score(x) {
      const cur = comps(x, 'led').map((l) => I(x, l)).filter((i) => i > 0.001);
      const two = cur.length >= 2;
      const [a, b] = cur;
      const inRange = two && cur.every((i) => i >= 0.008 && i <= 0.015);
      const bat = comps(x, 'battery')[0];
      const total = Math.abs(rep(x, bat)?.output ?? rep(x, bat)?.I ?? 0);
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `İki LED yanıyor ve 8–15 mA (${cur.map(mA).join(', ') || '—'})`, ok: inRange, req: true },
        { text: 'Parlaklık farkı < %10', ok: two && Math.abs(a - b) / Math.max(a, b) < 0.1, req: true },
        { text: 'Her LED’in kendi direnci var', ok: comps(x, 'resistor').length >= 2 },
        { text: `Toplam akım < 30 mA (${mA(total)})`, ok: two && total < 0.03 },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const b = add('battery', { voltage: 9 }, -8, 0, 1);
      for (const z of [-3, 3]) {
        const r = add('resistor', { resistance: 560 }, -1, z);
        const l = add('led', { color: 'green' }, 4, z);
        wire(T(b, '+'), T(r, 0));
        wire(T(r, 1), T(l, 'Anot'));
        wire(T(l, 'Katot'), T(b, '−'));
      }
      return c;
    },
  },
  {
    id: 'c-3v3',
    title: '5 V’tan 3,3 V elde et',
    difficulty: 2,
    brief: '5 V kaynaktan multimetrenin göstereceği **3,3 V (±0,1 V)** bir çıkış üret. Multimetreyi çıkış ile eksi arasına bağla.',
    allowed: ['dcsupply', 'resistor', 'potentiometer', 'zener', 'ams1117'],
    hint: 'Gerilim bölücü: V_çıkış = 5 · R2 / (R1 + R2). Akımı küçük tutmak için kΩ’lar seç. (AMS1117 regülatör de bir çözüm!)',
    lesson: 'l2-bolucu',
    start() {
      const { c, add } = lab();
      add('dcsupply', { voltage: 5 }, -8, 0, 1);
      add('multimeter', { mode: 'vdc' }, 8, 4);
      return c;
    },
    score(x) {
      const v = meter(x, 'vdc');
      const sup = comps(x, 'dcsupply')[0];
      const total = Math.abs(rep(x, sup)?.output ?? 0);
      return grade([
        allowedCheck(x, this.allowed),
        { text: `Multimetre 3,2–3,4 V gösteriyor (${v == null ? '—' : `${v.toFixed(3)} V`})`, ok: v != null && v >= 3.2 && v <= 3.4, req: true },
        { text: 'Hassas: ±%1 (3,27–3,33 V)', ok: v != null && v >= 3.267 && v <= 3.333 },
        { text: `Az enerji: kaynak akımı < 1 mA (${mA(total)})`, ok: total < 0.001 },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const s = add('dcsupply', { voltage: 5 }, -8, 0, 1);
      const r1 = add('resistor', { resistance: 10000 }, 0, -3, 1);
      const r2 = add('resistor', { resistance: 20000 }, 0, 3, 1);
      const m = add('multimeter', { mode: 'vdc' }, 8, 4);
      wire(T(s, '+'), T(r1, 0));
      wire(T(r1, 1), T(r2, 0));
      wire(T(r2, 1), T(s, '−'));
      wire(T(r2, 0), T(m, 0));
      wire(T(m, 1), T(s, '−'));
      return c;
    },
  },
  {
    id: 'c-zener',
    title: 'Zener ile sabit 5,1 V',
    difficulty: 2,
    brief: '9 V kaynaktan **zener diyot** ve bir dirençle 4,9–5,3 V’luk sabit gerilim elde et; multimetreyle göster.',
    allowed: ['dcsupply', 'battery', 'resistor', 'zener'],
    hint: 'Zener ters bağlanır: katot (+) tarafa. Seri direnç akımı sınırlar: R = (9 − 5,1) / I_z.',
    lesson: 'l3-diyot',
    start() {
      const { c, add } = lab();
      add('dcsupply', { voltage: 9 }, -8, 0, 1);
      add('zener', { vz: 5.1 }, 4, 2, 1);
      add('multimeter', { mode: 'vdc' }, 9, 4);
      return c;
    },
    score(x) {
      const v = meter(x, 'vdc');
      const z = comps(x, 'zener')[0];
      const iz = z ? I(x, z) : 0;
      const rs = comps(x, 'resistor');
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `Çıkış 4,9–5,3 V (${v == null ? '—' : `${v.toFixed(2)} V`})`, ok: v != null && v >= 4.9 && v <= 5.3, req: true },
        { text: `Zener akımı 5–30 mA (${mA(iz)})`, ok: iz >= 0.005 && iz <= 0.03 },
        { text: 'Seri direnç anma gücünün yarısının altında', ok: rs.length > 0 && rs.every((r) => (rep(x, r)?.P ?? 0) < r.props.ratedPower / 2) },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const s = add('dcsupply', { voltage: 9 }, -8, 0, 1);
      const r = add('resistor', { resistance: 220 }, 0, -3);
      const z = add('zener', { vz: 5.1 }, 4, 2, 1);
      const m = add('multimeter', { mode: 'vdc' }, 9, 4);
      wire(T(s, '+'), T(r, 0));
      wire(T(r, 1), T(z, 'Katot'));
      wire(T(z, 'Anot'), T(s, '−'));
      wire(T(z, 'Katot'), T(m, 0));
      wire(T(m, 1), T(s, '−'));
      return c;
    },
  },
  {
    id: 'c-150',
    title: 'Sadece 100 Ω’larla 150 Ω',
    difficulty: 2,
    brief: 'Elinde yalnızca **100 Ω** dirençler var. Seri/paralel bağlayarak kaynağın gördüğü eşdeğer direnci **150 Ω** yap.',
    allowed: ['dcsupply', 'resistor'],
    hint: 'İki 100 Ω paralel = 50 Ω. Buna bir 100 Ω seri eklersen?',
    lesson: 'l2-paralel',
    start() {
      const { c, add } = lab();
      add('dcsupply', { voltage: 3 }, -8, 0, 1);
      return c;
    },
    score(x) {
      const rs = comps(x, 'resistor');
      const sup = comps(x, 'dcsupply')[0];
      const i = Math.abs(rep(x, sup)?.output ?? 0);
      const req = i > 1e-6 ? sup.props.voltage / i : Infinity;
      return grade([
        allowedCheck(x, this.allowed),
        { text: 'Tüm dirençler 100 Ω', ok: rs.length > 0 && rs.every((r) => r.props.resistance === 100), req: true },
        { text: `Eşdeğer direnç 147–153 Ω (${Number.isFinite(req) ? `${req.toFixed(1)} Ω` : 'akım yok'})`, ok: req >= 147 && req <= 153, req: true },
        { text: 'En az parça: 3 direnç', ok: rs.length === 3 },
        { text: 'Kaynak kısa devre değil', ok: i < 0.5 },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const s = add('dcsupply', { voltage: 3 }, -8, 0, 1);
      const r1 = add('resistor', { resistance: 100 }, -2, -4);
      const r2 = add('resistor', { resistance: 100 }, 4, -2, 1);
      const r3 = add('resistor', { resistance: 100 }, 7, -2, 1);
      wire(T(s, '+'), T(r1, 0));
      wire(T(r1, 1), T(r2, 0));
      wire(T(r1, 1), T(r3, 0));
      wire(T(r2, 1), T(s, '−'));
      wire(T(r3, 1), T(s, '−'));
      return c;
    },
  },
  {
    id: 'c-rc2s',
    title: 'RC ile 2 saniyelik zaman sabiti',
    difficulty: 2,
    brief: 'Bir direnç ve bir kondansatörü seri bağlayıp pile bağla; zaman sabiti **τ = R·C ≈ 2 s (±%20)** olsun.',
    allowed: ['battery', 'resistor', 'capacitor', 'electrolytic', 'switch', 'led'],
    hint: 'τ = R · C. Örneğin 100 µF ile R = 2 / 0,0001 = 20 kΩ.',
    lesson: 'l3-kondansator',
    start() {
      const { c, add } = lab();
      add('battery', { voltage: 9 }, -8, 0, 1);
      return c;
    },
    score(x) {
      let best = null;
      for (const r of comps(x, 'resistor'))
        for (const k of [...comps(x, 'capacitor'), ...comps(x, 'electrolytic')])
          for (const tr of [0, 1])
            for (const tk of [0, 1])
              if (sameNet(x, r, tr, k, tk)) {
                const tau = r.props.resistance * k.props.capacitance * 1e-6;
                if (!best || Math.abs(tau - 2) < Math.abs(best - 2)) best = tau;
              }
      const powered = [...comps(x, 'capacitor'), ...comps(x, 'electrolytic')].some((k) => Math.abs(rep(x, k)?.V ?? 0) > 0.05);
      const el = comps(x, 'electrolytic');
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `Seri RC çifti τ = 1,6–2,4 s (${best == null ? '—' : `${best.toFixed(2)} s`})`, ok: best != null && best >= 1.6 && best <= 2.4, req: true },
        { text: 'Kondansatör şarj oluyor (devre kaynağa bağlı)', ok: powered, req: true },
        { text: 'Hassas: ±%5', ok: best != null && best >= 1.9 && best <= 2.1 },
        { text: 'Elektrolitik doğru kutuplu', ok: el.every((k) => (rep(x, k)?.V ?? 0) >= -0.05) },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const b = add('battery', { voltage: 9 }, -8, 0, 1);
      const r = add('resistor', { resistance: 20000 }, 0, -3);
      const k = add('electrolytic', { capacitance: 100 }, 5, 0, 1);
      wire(T(b, '+'), T(r, 0));
      wire(T(r, 1), T(k, '+'));
      wire(T(k, '−'), T(b, '−'));
      return c;
    },
  },
  {
    id: 'c-555',
    title: '555 ile 1 Hz flaşör',
    difficulty: 3,
    brief: 'NE555 kararsız devresiyle LED’i saniyede bir (**1 Hz ±%20**) yakıp söndür.',
    allowed: ['battery', 'dcsupply', 'ne555', 'resistor', 'capacitor', 'electrolytic', 'led'],
    hint: 'f = 1,44 / ((R1 + 2·R2) · C). R1: VCC–DIS, R2: DIS–THR, C: THR–GND; TRIG’i THR’ye, RESET’i VCC’ye bağla. Araçlar → 555 hesaplayıcısı hedef frekans için R2’yi bulur.',
    lesson: 'l4-555',
    start() {
      const { c, add } = lab();
      add('battery', { voltage: 9 }, -10, 0, 1);
      add('ne555', {}, 2, 0);
      return c;
    },
    score(x) {
      const u = comps(x, 'ne555')[0];
      let f = null;
      let duty = null;
      if (u) {
        const { R1, R2, C } = find555(x.sim, u);
        if (R1 && R2 && C) {
          const r1 = R1.props.resistance;
          const r2 = R2.props.resistance;
          f = 1.44 / ((r1 + 2 * r2) * C.props.capacitance * 1e-6);
          duty = (r1 + r2) / (r1 + 2 * r2);
        }
      }
      const out = u ? 2 : 0;
      const ledOk = !!u && comps(x, 'led').some((l) => linked(x, u, out, l, 0));
      // test tezgâhı: 3 saniyede LED kaç kez yanıp söndü?
      let toggles = 0;
      if (f != null && ledOk) {
        const b = bench(x, null, 0.05);
        const led = b.circuit.components.find((k) => k.type === 'led');
        let prev = null;
        for (let k = 0; k < 180; k++) {
          b.sim.advance(1 / 60);
          const on = Math.abs(b.sim.result?.comp.get(led.id)?.I ?? 0) > 0.002;
          if (prev != null && on !== prev) toggles++;
          prev = on;
        }
      }
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `Zamanlama R1/R2/C bulundu, f = 0,8–1,2 Hz (${f == null ? '—' : `${f.toFixed(2)} Hz`})`, ok: f != null && f >= 0.8 && f <= 1.2, req: true },
        { text: 'LED, 555 çıkışına (pin 3) dirençle bağlı', ok: ledOk, req: true },
        { text: `LED gerçekten yanıp sönüyor (3 s’de ${toggles} değişim)`, ok: toggles >= 3, req: true },
        { text: 'Hassas: ±%5', ok: f != null && f >= 0.95 && f <= 1.05 },
        { text: `Doluluk ≈ %50 (R2 ≫ R1) (${duty == null ? '—' : `%${(duty * 100).toFixed(0)}`})`, ok: duty != null && duty < 0.6 },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const b = add('battery', { voltage: 9 }, -10, 0, 1);
      const u = add('ne555', {}, 2, 0);
      const r1 = add('resistor', { resistance: 2200 }, 2, -6);
      const r2 = add('resistor', { resistance: 68000 }, 6, -6);
      const k = add('electrolytic', { capacitance: 10 }, 8, 4, 1);
      const rl = add('resistor', { resistance: 330 }, -2, 6);
      const l = add('led', { color: 'red' }, 3, 7);
      wire(T(b, '+'), T(u, 'VCC'));
      wire(T(b, '+'), T(u, 'RESET'));
      wire(T(b, '−'), T(u, 'GND'));
      wire(T(u, 'VCC'), T(r1, 0));
      wire(T(r1, 1), T(u, 'DIS'));
      wire(T(u, 'DIS'), T(r2, 0));
      wire(T(r2, 1), T(u, 'THR'));
      wire(T(u, 'THR'), T(u, 'TRIG'));
      wire(T(u, 'THR'), T(k, '+'));
      wire(T(k, '−'), T(b, '−'));
      wire(T(u, 'OUT'), T(rl, 0));
      wire(T(rl, 1), T(l, 'Anot'));
      wire(T(l, 'Katot'), T(b, '−'));
      return c;
    },
  },
  {
    id: 'c-ldr',
    title: 'Karanlıkta kendiliğinden yanan lamba',
    difficulty: 3,
    brief: 'Ortam **karanlıkken** LED yansın, **aydınlıkken** sönsün. Program LDR’nin ışığını değiştirerek devreni test eder.',
    allowed: ['battery', 'resistor', 'potentiometer', 'ldr', 'npn', 'led', 'lm358'],
    hint: 'LDR ile bir direnç gerilim bölücü kursun; karanlıkta LDR’nin direnci artar. Bölücünün ortası bir NPN transistörün bazını (1 kΩ üzerinden) sürsün, LED kollektörde olsun.',
    lesson: 'l3-sensor',
    start() {
      const { c, add } = lab();
      add('battery', { voltage: 9 }, -10, 0, 1);
      add('ldr', { lux: 300 }, -3, 4, 1);
      add('led', { color: 'yellow' }, 6, -3);
      return c;
    },
    score(x) {
      const run = (lux) => {
        const b = bench(x, (c) => setAll(c, 'ldr', { lux }), 0.3);
        return comps(b, 'led').map((l) => I(b, l));
      };
      const dark = run(2);
      const bright = run(3000);
      const darkOn = dark.some((i) => i >= 0.003);
      const brightOff = bright.length > 0 && bright.every((i) => i < 0.001);
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `Karanlıkta (2 lüks) LED yanıyor (${dark.map(mA).join(', ') || '—'})`, ok: darkOn, req: true },
        { text: `Aydınlıkta (3000 lüks) LED sönük (${bright.map(mA).join(', ') || '—'})`, ok: brightOff, req: true },
        { text: 'Transistör ya da op-amp ile güçlendirme', ok: comps(x, 'npn').length + comps(x, 'lm358').length > 0 },
        { text: 'Karanlıkta LED akımı ≤ 20 mA', ok: darkOn && dark.every((i) => i <= 0.02) },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const b = add('battery', { voltage: 9 }, -10, 0, 1);
      const rt = add('resistor', { resistance: 10000 }, -3, -4, 1);
      const ldr = add('ldr', { lux: 300 }, -3, 4, 1);
      const rb = add('resistor', { resistance: 1000 }, 1, 0);
      const q = add('npn', {}, 6, 2);
      const rc = add('resistor', { resistance: 470 }, 6, -7);
      const l = add('led', { color: 'yellow' }, 6, -3, 1);
      wire(T(b, '+'), T(rt, 0));
      wire(T(rt, 1), T(ldr, 0));
      wire(T(ldr, 1), T(b, '−'));
      wire(T(rt, 1), T(rb, 0));
      wire(T(rb, 1), T(q, 'B'));
      wire(T(q, 'E'), T(b, '−'));
      wire(T(b, '+'), T(rc, 0));
      wire(T(rc, 1), T(l, 'Anot'));
      wire(T(l, 'Katot'), T(q, 'C'));
      return c;
    },
  },
  {
    id: 'c-motor',
    title: 'Arduino ile 12 V motor sür',
    difficulty: 3,
    brief: 'Arduino’nun **9. pini** HIGH yapıyor. Bu pinle **12 V’luk motoru** çalıştır — ama pinden 20 mA’den fazla çekme! (Kod hazır.)',
    allowed: ['uno', 'dcsupply', 'motor', 'npn', 'nmos', 'tip120', 'resistor', 'diode', 'schottky'],
    hint: 'Pin → 1 kΩ → NPN baz (ya da MOSFET kapısı); motor 12 V ile kollektör arasında; emiter ve 12 V kaynağın eksisi Arduino GND’ye. Motora ters paralel diyot ekle.',
    lesson: 'l4-motor',
    start() {
      const { c, add } = lab();
      add('uno', { code: 'void setup() {\n  pinMode(9, OUTPUT);\n  digitalWrite(9, HIGH);   // motoru çalıştır\n}\n\nvoid loop() {\n}\n' }, -8, 2);
      add('dcsupply', { voltage: 12 }, 10, -6, 1);
      add('motor', {}, 10, 4, 1);
      return c;
    },
    score(x) {
      const m = comps(x, 'motor')[0];
      const im = m ? I(x, m) : 0;
      const u = boards(x)[0];
      const pinI = Math.abs(rep(x, u)?.pins?.get(9)?.i ?? 0);
      const flyback = !!m && [...comps(x, 'diode'), ...comps(x, 'schottky')].some((d) => (sameNet(x, d, 0, m, 0) && sameNet(x, d, 1, m, 1)) || (sameNet(x, d, 0, m, 1) && sameNet(x, d, 1, m, 0)));
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `Motor çalışıyor: akım > 0,3 A (${im.toFixed(2)} A)`, ok: im > 0.3, req: true },
        { text: `Arduino pin akımı < 20 mA (${mA(pinI)})`, ok: pinI < 0.02, req: true },
        { text: 'Motora ters paralel (flyback) diyot', ok: flyback },
        { text: 'Pin akımı < 5 mA (baz/kapı direnci doğru)', ok: pinI < 0.005 },
      ]);
    },
    solution() {
      const { c, add, T, wire } = lab();
      const u = add('uno', { code: 'void setup() {\n  pinMode(9, OUTPUT);\n  digitalWrite(9, HIGH);\n}\n\nvoid loop() {\n}\n' }, -8, 2);
      const s = add('dcsupply', { voltage: 12 }, 10, -6, 1);
      const m = add('motor', {}, 10, 4, 1);
      const rb = add('resistor', { resistance: 1000 }, 2, 0);
      const q = add('tip120', {}, 6, 2);
      const d = add('diode', { model: '1N4007' }, 14, 4, 1);
      wire(T(u, '9'), T(rb, 0));
      wire(T(rb, 1), T(q, 0));
      wire(T(s, '+'), T(m, 0));
      wire(T(m, 1), T(q, 1));
      wire(T(q, 2), T(s, '−'));
      wire(T(s, '−'), T(u, 'GND'));
      wire(T(d, 'Katot'), T(m, 0));
      wire(T(d, 'Anot'), T(m, 1));
      return c;
    },
  },
  {
    id: 'c-xor',
    title: 'Yalnızca NAND ile XOR',
    difficulty: 3,
    brief: 'Tek bir **74HC00** (4 NAND kapısı) ile XOR yap: A ve B anahtarlarından **yalnızca biri** açıkken LED yansın. Program 4 kombinasyonu da dener.',
    allowed: ['dcsupply', 'switch', 'resistor', 'led', 'hc00'],
    hint: 'N = NAND(A, B); X = NAND(A, N); Y = NAND(B, N); Çıkış = NAND(X, Y). Entegrenin VCC (14) ve GND (7) pinlerini beslemeyi unutma.',
    lesson: 'l6-kapilar',
    start() {
      const { c, add, T, wire, note } = lab();
      const s = add('dcsupply', { voltage: 5 }, -12, 0, 1);
      const sa = add('switch', { closed: false }, -6, -6);
      const sb = add('switch', { closed: false }, -6, 6);
      const ra = add('resistor', { resistance: 10000 }, -2, -3, 1);
      const rb = add('resistor', { resistance: 10000 }, -2, 9, 1);
      const ro = add('resistor', { resistance: 330 }, 12, 2);
      const l = add('led', { color: 'green' }, 16, 4, 1);
      wire(T(s, '+'), T(sa, 0));
      wire(T(s, '+'), T(sb, 0));
      wire(T(sa, 1), T(ra, 0));
      wire(T(ra, 1), T(s, '−'));
      wire(T(sb, 1), T(rb, 0));
      wire(T(rb, 1), T(s, '−'));
      wire(T(ro, 1), T(l, 'Anot'));
      wire(T(l, 'Katot'), T(s, '−'));
      note('A girişi: anahtar A’nın sağ ucu', -6, -10);
      note('B girişi: anahtar B’nin sağ ucu', -6, 12);
      note('Çıkış: direncin sol ucu', 12, -2);
      return c;
    },
    score(x) {
      const chips = comps(x, 'hc00');
      let right = 0;
      const rows = [];
      for (const [a, b] of [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ]) {
        const bb = bench(
          x,
          (c) => {
            const sw = c.components.filter((k) => k.type === 'switch');
            if (sw[0]) sw[0].props.closed = !!a;
            if (sw[1]) sw[1].props.closed = !!b;
          },
          0.2,
        );
        const on = comps(bb, 'led').some((l) => lit(bb, l));
        if (on === (a !== b)) right++;
        rows.push(`${a}${b}→${on ? 1 : 0}`);
      }
      return grade([
        allowedCheck(x, this.allowed),
        noBurn(x),
        { text: `Doğruluk tablosu XOR (${right}/4 doğru: ${rows.join(' ')})`, ok: right === 4, req: true },
        { text: 'Tek entegre (4 NAND) yetti', ok: chips.length === 1 },
        { text: 'Kapı girişlerinin hiçbiri boşta değil', ok: chips.length > 0 && !chips.some((k) => x.sim.states.get(k.id)?.floatIn) },
      ]);
    },
    solution() {
      const c = this.start();
      const x = { circuit: c };
      const [s, sa, sb] = [c.components.find((k) => k.type === 'dcsupply'), ...c.components.filter((k) => k.type === 'switch')];
      const ro = c.components.find((k) => k.type === 'resistor' && k.props.resistance === 330);
      const u = c.addComponent('hc00', {}, { x: 4, z: 0 });
      const T = (comp, name) => ({ id: comp.id, t: typeof name === 'number' ? name : c.terminalsOf(comp).findIndex((p) => p.name === name) });
      const w = (a, b) => c.addWire(a, b);
      w(T(s, '+'), T(u, 'VCC'));
      w(T(s, '−'), T(u, 'GND'));
      const A = T(sa, 1);
      const B = T(sb, 1);
      w(A, T(u, '1A'));
      w(B, T(u, '1B'));
      w(A, T(u, '2A'));
      w(T(u, '1Y'), T(u, '2B'));
      w(B, T(u, '3A'));
      w(T(u, '1Y'), T(u, '3B'));
      w(T(u, '2Y'), T(u, '4A'));
      w(T(u, '3Y'), T(u, '4B'));
      w(T(u, '4Y'), T(ro, 0));
      void x;
      return c;
    },
  },
  {
    id: 'c-pot',
    title: 'Potla LED parlaklığı (kodla)',
    difficulty: 2,
    brief: 'Devre hazır: pot A0’da, LED 9. pinde. **Kodu sen yaz:** pot kısıkken LED sönük, açıkken parlak olsun. Program potu farklı konumlara çevirip PWM’i ölçer.',
    allowed: ['uno', 'potentiometer', 'resistor', 'led', 'breadboard'],
    hint: '`analogWrite(9, analogRead(A0) / 4);` ya da `map(okuma, 0, 1023, 0, 255)`.',
    lesson: 'l6-pwm',
    start() {
      const { c, add, T, wire } = lab();
      const u = add('uno', { code: '// pot A0, LED 9 (PWM)\nvoid setup() {\n  pinMode(9, OUTPUT);\n}\n\nvoid loop() {\n  // kodunu buraya yaz\n}\n' }, -8, 2);
      const p = add('potentiometer', { position: 50 }, 6, 6);
      const r = add('resistor', { resistance: 220 }, 4, -4);
      const l = add('led', { color: 'blue' }, 9, -4);
      wire(T(p, 0), T(u, 'GND'), 'black');
      wire(T(u, '5V'), T(p, 2), 'red');
      wire(T(p, 1), T(u, 'A0'), 'green');
      wire(T(u, '9'), T(r, 0));
      wire(T(r, 1), T(l, 'Anot'));
      wire(T(l, 'Katot'), T(u, 'GND'), 'black');
      return c;
    },
    score(x) {
      const level = (pos) => {
        const b = bench(x, (c) => setAll(c, 'potentiometer', { position: pos }), 0.5);
        const u = boards(b)[0];
        const ps = b.sim.states.get(u?.id)?.pins?.get(9);
        if (!ps || ps.mode !== 'out') return null;
        return ps.duty != null ? ps.duty : ps.value;
      };
      const lo = level(10);
      const mid = level(50);
      const hi = level(90);
      const err = boards(x).some((u) => x.sim.states.get(u.id)?.error);
      const f = (v) => (v == null ? '—' : `%${Math.round(v * 100)}`);
      return grade([
        { text: 'Program hatasız çalışıyor', ok: !err, req: true },
        { text: `Pot %10’da LED kısık (doluluk ${f(lo)})`, ok: lo != null && lo < 0.3, req: true },
        { text: `Pot %90’da LED parlak (doluluk ${f(hi)})`, ok: hi != null && hi > 0.7, req: true },
        { text: `Ara konumda ara parlaklık (pot %50 → ${f(mid)})`, ok: mid != null && mid > 0.35 && mid < 0.65 },
        { text: 'map() ya da ölçekleme kullanıldı', ok: /map\s*\(|\/\s*4\b/.test(boards(x)[0]?.props.code || '') },
      ]);
    },
    solution() {
      const c = this.start();
      c.components.find((k) => k.type === 'uno').props.code = 'void setup() {\n  pinMode(9, OUTPUT);\n}\n\nvoid loop() {\n  int okuma = analogRead(A0);\n  analogWrite(9, map(okuma, 0, 1023, 0, 255));\n  delay(10);\n}\n';
      return c;
    },
  },
];

/** Her görevin "boş/başlangıç" hâli puan almamalı, çözümü 3 yıldız almalı (testler bunu doğrular). */
export function scoreChallenge(ch, ctx) {
  try {
    return ch.score(ctx);
  } catch (e) {
    return { ok: false, stars: 0, checks: [{ text: `Değerlendirilemedi: ${e.message}`, ok: false, req: true }] };
  }
}
