// r5d yeni parçalar: çıkış elemanları, ekranlar, motorlar ve sürücüleri.
// Ekranlar: 1,8" TFT (ST7735), 2,2" TFT (ILI9341), Nokia 5110 (PCD8544), 1,3" OLED (SH1106), 8×8 LED matris (1088AS).
// Motorlar: NEMA17 adım motoru, A4988 / DRV8825 adım sürücüleri, FS90R sürekli dönen servo, N20 enkoderli redüktörlü motor.
// H köprüleri: BTS7960 (IBT-2), DRV8833, L9110S. Ses: DFPlayer Mini.
// Dışa aktarımlar kayıt dosyalarına bağlıdır (parts/index.js, datasheets.js, prices.js, i18n.js, ui/library.js).
// MCU ile konuşanların Arduino kütüphane bağlamaları src/mcu/r5d-libs.js içinde.
import { clamp, stampNumeric, softmin, stampDiode, diodeIV } from './util.js';
import { row, power, digitalOut, inputOf } from './v9.js';
import { dip } from './digital.js';
import { ledParams } from './semi.js';
import { i2cBoard } from './modules.js';

const MOD = 'Modüller';
const OUT = 'Çıkış';
const load = (ctx, vcc, gnd, I, V = 5) => ctx.g(vcc, gnd, I / V);
const snapI = (I) => (Math.abs(I) < 1e-9 ? 0 : I);

/** PWM fazına göre anlık seviye (L298N / TB6612 ile aynı kural) */
function phaseLevel(ctx, inp, dflt = 0) {
  if (inp?.duty != null) {
    const ph = ctx.sim?.pwmPhase;
    return ph == null ? inp.duty : ph < inp.duty ? 1 : 0;
  }
  return inp?.level == null ? dflt : inp.level;
}

/** Bir terminalin ağına bağlı kart pinleri */
const boardPins = (sim, c, t) => sim.boardPinsOnNet(sim.netOfTerm(c, t));

/**
 * İki çıkışlı H köprüsü: a, b = IN1 / IN2'nin (PWM fazlı) seviyeleri 0..1.
 * İleri (a·(1−b)): o1 → V+, o2 → GND · geri: tersi · fren: ikisi GND · serbest (coast00 ise 00): ikisi açık.
 */
function hbridge(ctx, o1, o2, vp, gnd, a, b, R, coast00) {
  const fwd = a * (1 - b);
  const rev = b * (1 - a);
  const brk = a * b + (coast00 ? 0 : (1 - a) * (1 - b));
  if (fwd > 0) ctx.g(o1, vp, fwd / R);
  if (rev > 0) ctx.g(o2, vp, rev / R);
  if (rev + brk > 0) ctx.g(o1, gnd, (rev + brk) / R);
  if (fwd + brk > 0) ctx.g(o2, gnd, (fwd + brk) / R);
  const mode = fwd > rev ? 'fwd' : rev > fwd ? 'rev' : brk > 0 ? 'brake' : 'coast';
  return { fwd, rev, brk, mode };
}
/** H köprüsünün o1 ucundan yüke verdiği ortalama akım (terminal numaralarıyla) */
function hbCurrent(S, h, o1, vpT, gT, R) {
  if (!h) return 0;
  const v1 = S.v(o1);
  return (h.fwd * (S.v(vpT) - v1) + (h.rev + h.brk) * (S.v(gT) - v1)) / R;
}

// ---------------------------------------------------------------- grafik ekranlar (ortak)

/**
 * Ekran modülü: kütüphane (r5d-libs.js gfx) çizimleri modülün durumuna (st.gfx) yazar; burada besleme, arka ışık ve
 * bağlantı denetlenir, 3B model r.ops listesini ekran dokusuna çizer.
 */
function displayPart({ type, name, prefix, desc, terminals, vT, gT, ledT, minV, maxV, iq, link, bl, warnMore }) {
  return {
    type,
    name,
    prefix,
    category: MOD,
    desc,
    terminals,
    dynamic: true,
    prunable: true,
    defaults: () => (type === 'sh1106' ? { addr: 0x3c } : {}),
    schema: type === 'sh1106' ? [{ key: 'addr', label: 'I2C adresi', kind: 'select', options: [[0x3c, '0x3C'], [0x3d, '0x3D']] }] : undefined,
    initState: () => ({ gfx: null, pw: 0, linked: false }),
    tick(c, st, sim) {
      st.linked = link(sim, c);
    },
    stamp(ctx, c, st, e) {
      const n = e.nodes;
      load(ctx, n[vT], n[gT], iq, 5);
      if (ledT != null) ctx.g(n[ledT], n[gT], 0.02 / 3.3); // arka ışık LED'leri + seri direnç (≈ 20 mA @ 3,3 V)
    },
    report(c, st, S) {
      const pw = power(S, vT, gT);
      st.pw = pw;
      const on = pw >= minV && pw <= maxV + 1.5 && !!st.gfx && st.linked;
      const g = st.gfx;
      const light = bl ? bl(S, pw) : pw >= minV ? 1 : 0;
      const ledI = ledT != null && !S.floating(ledT) ? Math.max(0, S.v(ledT) - S.v(gT)) * (0.02 / 3.3) : 0;
      return {
        V: pw,
        I: pw > 0 ? iq * (pw / 5) + ledI : 0,
        P: 0,
        on,
        bl: light,
        ops: on ? g.shown : [],
        ver: on ? g.ver : -1,
        rot: g?.rot ?? 0,
        invert: !!g?.invert,
        contrast: g?.contrast ?? 50,
      };
    },
    warn(c, st, r) {
      if (r.V > maxV + 0.3) return `${c.label}: besleme ${r.V.toFixed(1)} V > ${String(maxV).replace('.', ',')} V sınırı.`;
      if (r.V > 0.5 && r.V < minV) return `${c.label}: besleme ${r.V.toFixed(1)} V — en az ${String(minV).replace('.', ',')} V gerekir.`;
      if (r.V >= minV && !st.linked) return `${c.label}: veri hatları bir karta bağlı değil.`;
      return warnMore ? warnMore(c, st, r) : null;
    },
  };
}

/** SPI ekranında CS ucu bir kart pinine bağlı mı? */
const spiLinked = (csT) => (sim, c) => boardPins(sim, c, csT).length > 0;
/** TFT arka ışığı: LED ucu gerilimine göre parlaklık (≈ 2,6 V altında söner) */
const tftLight = (ledT, gT) => (S, pw) => (pw < 2.7 || S.floating(ledT) ? 0 : clamp((S.v(ledT) - S.v(gT) - 2.4) / 0.9, 0, 1));

// ---------------------------------------------------------------- 8×8 LED matris (1088AS)

// 1088AS bacak sırası (1–16): satırlar (R, katot) ve sütunlar (C, anot)
const MX_PINS = ['R5', 'R7', 'C2', 'C3', 'R8', 'C5', 'R6', 'R3', 'R1', 'C4', 'C6', 'R4', 'C1', 'R2', 'C7', 'C8'];
const MX_R = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => MX_PINS.indexOf(`R${i}`));
const MX_C = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => MX_PINS.indexOf(`C${i}`));
export const MATRIX1088 = { MX_PINS, MX_R, MX_C };

// ---------------------------------------------------------------- adım motoru sürücüleri

const STEP_DRIVERS = new Set(['a4988', 'drv8825']);
/** Sargı A ve B'nin uçları: [A+, A−, B+, B−] terminal numaraları (aşağıda terminal adlarından doldurulur) */
const DRV_COILS = {};

/** Kıyıcılı (chopper) H köprüsü: sargıdan Id akımını geçirmeye çalışır, en çok VM uygulayabilir. */
function chopI(vs, vd, Id, Ron) {
  const a = Math.abs(Id);
  if (a < 1e-6 || vs < 0.5) return vd / 2e4; // kapalı / sıfır akım adımı: yavaş sönüm, yüksek empedans
  const s = Id > 0 ? 1 : -1;
  return s * softmin(a, (vs - s * vd) / Ron, 0.01);
}
function stampChopper(ctx, vm, gnd, o1, o2, Id, Ron) {
  stampNumeric(ctx, [vm, gnd, o1, o2], (v) => {
    const vs = Math.max(0, v[0] - v[1]);
    const vd = v[2] - v[3];
    const I = chopI(vs, vd, Id, Ron);
    const P = Math.max(0, I * vd) + I * I * Ron;
    const Ivm = vs > 0.5 ? P / vs / 0.9 : 0;
    return [Ivm, -Ivm, I, -I];
  });
  ctx.g(o1, gnd, 1e-7);
  ctx.g(o2, gnd, 1e-7);
}

/**
 * A4988 / DRV8825 ortak tanımı. cfg: terminal adları ve mod tabloları.
 * Konum st.pos: 1/32 tam adım biriminde (her STEP yükselen kenarında 32/çözünürlük kadar).
 */
function stepDriver(cfg) {
  const T = Object.fromEntries(cfg.terminals.map((p, i) => [p.name, i]));
  const res = (sim, c) => {
    const lv = (n) => inputOf(sim, c, T[n], 5).level ?? 0; // MSx / Mx: dahili çekme → LOW
    return cfg.resOf(lv(cfg.ms[0]), lv(cfg.ms[1]), lv(cfg.ms[2]));
  };
  const imax = (c) => cfg.imax(Number(c.props.vref) || 0);
  return {
    type: cfg.type,
    name: cfg.name,
    prefix: 'DRV',
    category: MOD,
    desc: cfg.desc,
    terminals: cfg.terminals,
    dynamic: true,
    nonlinear: true,
    defaults: () => ({ vref: cfg.vref }),
    schema: [{ key: 'vref', label: 'Vref (akım ayarı trimpotu)', kind: 'range', unit: 'V', min: 0, max: cfg.vrefMax, step: 0.01 }],
    initState: () => ({ pos: 0, steps: 0, res: 1, active: false, step: 0, vm: 0, ia: 0, ib: 0, why: '' }),
    edgeInputs: () => [T.STEP],
    onEdge(c, st, t, level, sim) {
      if (t !== T.STEP) return;
      const was = st.step;
      st.step = level;
      if (!level || was) return;
      if (!st.awake) return; // uyku / reset: adım yok sayılır
      const dir = inputOf(sim, c, T.DIR, 5).level ? 1 : -1;
      st.res = res(sim, c);
      st.pos += (dir * 32) / st.res;
      st.steps += dir;
      sim.needSolve = true;
    },
    tick(c, st, sim) {
      const lv = (n, d) => {
        const v = inputOf(sim, c, T[n], 5).level;
        return v == null ? d : v;
      };
      const rst = lv(cfg.rst, null);
      const slp = lv(cfg.slp, cfg.slpDefault);
      const en = lv(cfg.en, 0);
      st.res = res(sim, c);
      st.rstFloat = rst == null;
      const awake = rst === 1 && slp === 1 && st.vm >= cfg.vmMin && (!cfg.logicOk || cfg.logicOk(st));
      if (rst === 0) st.pos = 0; // çevirici (translator) başlangıç konumuna döner
      if (awake !== st.awake) sim.needSolve = true;
      st.awake = awake;
      const active = awake && en === 0;
      if (active !== st.active) sim.needSolve = true;
      st.active = active;
      st.why = rst == null ? 'reset' : rst === 0 ? 'reset' : slp !== 1 ? 'sleep' : en !== 0 ? 'enable' : st.vm < cfg.vmMin ? 'uvlo' : '';
    },
    stamp(ctx, c, st, e) {
      const n = e.nodes;
      const gnd = n[T.GND];
      cfg.stampLogic(ctx, n, T);
      // 4 kΩ eşdeğeri boşta akım (VM) — IC'nin iç regülatörü
      load(ctx, n[T.VMOT], gnd, 0.004, 12);
      const th = Math.PI / 4 + (st.pos / 32) * (Math.PI / 2);
      const I0 = st.active ? imax(c) : 0;
      // tam adımda iki sargı %70,7 (45° noktaları); ara adımlar sinüs/kosinüs tablosu
      const ia = I0 * Math.cos(th);
      const ib = I0 * Math.sin(th);
      const q = (x) => (Math.abs(x) < 1e-9 ? 0 : x);
      const [a1, a2, b1, b2] = DRV_COILS[c.type];
      stampChopper(ctx, n[T.VMOT], gnd, n[a1], n[a2], q(ia), cfg.ron);
      stampChopper(ctx, n[T.VMOT], gnd, n[b1], n[b2], q(ib), cfg.ron);
      st.ida = q(ia);
      st.idb = q(ib);
    },
    report(c, st, S) {
      const [a1, a2, b1, b2] = DRV_COILS[c.type];
      const vm = power(S, T.VMOT, T.GND);
      st.vm = vm;
      const ia = chopI(vm, S.v(a1) - S.v(a2), st.ida || 0, cfg.ron);
      const ib = chopI(vm, S.v(b1) - S.v(b2), st.idb || 0, cfg.ron);
      st.ia = ia;
      st.ib = ib;
      return {
        V: vm,
        I: 0,
        P: (ia * ia + ib * ib) * cfg.ron,
        pos: st.pos / 32,
        steps: st.steps,
        res: st.res,
        active: st.active,
        why: st.why,
        ia,
        ib,
        itrip: imax(c),
      };
    },
    warn(c, st, r) {
      if (r.V > cfg.vmMax) return `${c.label}: VMOT ${r.V.toFixed(1)} V > ${cfg.vmMax} V sınırı!`;
      if (r.V > 0.5 && r.V < cfg.vmMin) return `${c.label}: VMOT ${r.V.toFixed(1)} V — en az ${cfg.vmMin} V gerekir (düşük gerilim kesmesi).`;
      if (r.itrip > cfg.iWarn) return `${c.label}: Vref ${c.props.vref} V → ${r.itrip.toFixed(2)} A — soğutucusuz ${cfg.iWarn} A üstü aşırı ısınır.`;
      if (r.V >= cfg.vmMin && st.rstFloat && cfg.rstWarn) return `${c.label}: ${cfg.rstWarn}`;
      if (r.V >= cfg.vmMin && r.why === 'sleep') return `${c.label}: ${cfg.slp} LOW — sürücü uykuda, motor tutmuyor.`;
      return cfg.warnMore ? cfg.warnMore(c, st, r) : null;
    },
  };
}

const A4988_TERMS = [
  ...row(['EN', 'MS1', 'MS2', 'MS3', 'RST', 'SLP', 'STEP', 'DIR'], 1.25, -1.75),
  ...row(['VMOT', 'GND', '2B', '2A', '1A', '1B', 'VDD', 'GND2'], -1.25, -1.75),
];
const DRV8825_TERMS = [
  ...row(['EN', 'M0', 'M1', 'M2', 'RST', 'SLP', 'STEP', 'DIR'], 1.25, -1.75),
  ...row(['VMOT', 'GND', 'B2', 'B1', 'A1', 'A2', 'FAULT', 'GND2'], -1.25, -1.75),
];
// sargı uçları (DRV_COILS ile aynı sıra: A+, A−, B+, B−)
DRV_COILS.a4988 = ['1A', '1B', '2A', '2B'].map((n) => A4988_TERMS.findIndex((p) => p.name === n));
DRV_COILS.drv8825 = ['A1', 'A2', 'B1', 'B2'].map((n) => DRV8825_TERMS.findIndex((p) => p.name === n));

/** NEMA17'nin bağlı olduğu adım sürücüsü ve sargı eşlemesinin yönü (+1 / −1) */
function motorDriver(sim, m) {
  const nets = [0, 1, 2, 3].map((t) => sim.netOfTerm(m, t));
  for (const d of sim.circuit.components) {
    if (!STEP_DRIVERS.has(d.type)) continue;
    const coil = DRV_COILS[d.type].map((t) => sim.netOfTerm(d, t));
    // sürücü çıkışı k → motor terminali; A+/A− = 0/1, B+/B− = 2/3
    const at = coil.map((n) => (n == null || n < -1 ? -1 : nets.indexOf(n)));
    if (at.some((x) => x < 0)) continue;
    const sgn = (i, j) => (at[i] === j * 2 && at[i + 1] === j * 2 + 1 ? 1 : at[i] === j * 2 + 1 && at[i + 1] === j * 2 ? -1 : 0);
    // sürücünün A sargısı motorun A ya da B sargısında olabilir; işaretli permütasyonun determinantı yönü verir
    const m00 = sgn(0, 0);
    const m01 = sgn(0, 1);
    const m10 = sgn(2, 0);
    const m11 = sgn(2, 1);
    const det = m00 * m11 - m01 * m10;
    if (det !== 0) return { d, dir: det };
  }
  return null;
}

// ---------------------------------------------------------------- DFPlayer

const DF_T = Object.fromEntries(dip(['VCC', 'RX', 'TX', 'DAC_R', 'DAC_L', 'SPK_1', 'GND', 'SPK_2', 'IO_1', 'GND2', 'IO_2', 'ADKEY_1', 'ADKEY_2', 'USB+', 'USB−', 'BUSY'], 1.75).map((p, i) => [p.name, i]));

/** DFPlayer çalma durumunu bir parça adımı ilerletir (kütüphane ve tick ortak kullanır) */
export function dfAdvance(st, t, nTracks, len) {
  if (st.t == null) st.t = t;
  const dt = Math.max(0, t - st.t);
  st.t = t;
  if (!st.playing || st.paused) return;
  st.elapsed += dt;
  if (st.elapsed >= len) {
    st.events.push({ type: 5, value: st.track }); // DFPlayerPlayFinished
    if (st.loop || st.loopAll) {
      if (st.loopAll) st.track = (st.track % nTracks) + 1;
      st.elapsed = 0;
    } else {
      st.playing = false;
      st.elapsed = 0;
    }
  }
}

// ---------------------------------------------------------------- parça tanımları

export const PARTS = [
  displayPart({
    type: 'st7735',
    name: 'TFT renkli ekran 1,8" 128×160 (ST7735)',
    prefix: 'TFT',
    desc: '1,8" renkli TFT LCD (128×160, 65 536 renk) ve ST7735S sürücüsü; SPI ile çizilir. Kartta 3,3 V regülatör ve seviye uyumlu girişler vardır: VCC 3,3 – 5 V. SDA (MOSI) → D11, SCK → D13; CS, A0 (DC) ve RESET herhangi bir pine. LED ucu arka ışığıdır (3,3 V). Adafruit_ST7735 + Adafruit_GFX ile kullanılır.',
    terminals: row(['VCC', 'GND', 'CS', 'RESET', 'A0', 'SDA', 'SCK', 'LED'], 0, -2),
    vT: 0,
    gT: 1,
    ledT: 7,
    minV: 3,
    maxV: 5.5,
    iq: 0.012,
    link: spiLinked(2),
    bl: tftLight(7, 1),
    warnMore: (c, st, r) => (r.V >= 3 && r.bl === 0 ? `${c.label}: LED (arka ışık) ucu beslenmiyor — ekran karanlık.` : null),
  }),
  displayPart({
    type: 'ili9341',
    name: 'TFT renkli ekran 2,2" 240×320 (ILI9341)',
    prefix: 'TFT',
    desc: '2,2" renkli TFT LCD (240×320, 262 bin renk) ve ILI9341 sürücüsü; SPI ile çizilir. VCC 3,3 – 5 V (kart üstü regülatör), mantık girişleri 3,3 V’tur — 5 V’luk Uno ile seri direnç ya da seviye dönüştürücü önerilir. SDI (MOSI) → D11, SCK → D13, SDO (MISO) → D12. Adafruit_ILI9341 + Adafruit_GFX ile kullanılır.',
    terminals: row(['VCC', 'GND', 'CS', 'RESET', 'DC', 'SDI', 'SCK', 'LED', 'SDO'], 0, -2),
    vT: 0,
    gT: 1,
    ledT: 7,
    minV: 3,
    maxV: 5.5,
    iq: 0.02,
    link: spiLinked(2),
    bl: tftLight(7, 1),
    warnMore: (c, st, r) => (r.V >= 3 && r.bl === 0 ? `${c.label}: LED (arka ışık) ucu beslenmiyor — ekran karanlık.` : null),
  }),
  displayPart({
    type: 'nokia5110',
    name: 'Nokia 5110 LCD 84×48 (PCD8544)',
    prefix: 'LCD',
    desc: 'Eski Nokia telefonlarının 84×48 piksel tek renkli LCD’si (PCD8544 sürücüsü, SPI). VCC 2,7 – 3,3 V; 5 V’luk karttan sürerken veri hatlarına seri 10 kΩ / CE’ye 1 kΩ konur. BL arka ışık LED’leridir (dört mavi LED, ~3,3 V). Ekran yansıtıcıdır: arka ışık sönükken de okunur. Adafruit_PCD8544 + Adafruit_GFX ile kullanılır.',
    terminals: row(['RST', 'CE', 'DC', 'DIN', 'CLK', 'VCC', 'BL', 'GND'], 0, -1.75),
    vT: 5,
    gT: 7,
    ledT: 6,
    minV: 2.7,
    maxV: 3.6,
    iq: 0.0003,
    link: spiLinked(1),
    bl: (S) => (S.floating(6) ? 0 : clamp((S.v(6) - S.v(7) - 2.5) / 0.8, 0, 1)),
  }),
  displayPart({
    type: 'sh1106',
    name: 'OLED ekran 1,3" 128×64 (SH1106)',
    prefix: 'OLED',
    desc: '1,3" tek renk OLED (128×64, beyaz), SH1106 sürücüsü, I2C (0x3C). 0,96" SSD1306’dan büyük; sürücüsü farklı olduğu için SSD1306 kütüphanesi kayık görüntü verir — Adafruit_SH110X (Adafruit_SH1106G) ya da U8g2 kullanılır. VCC 3,3 – 5 V, Uno’da SDA → A4, SCL → A5.',
    terminals: row(['VCC', 'GND', 'SCL', 'SDA'], 0, -0.75),
    vT: 0,
    gT: 1,
    ledT: null,
    minV: 3,
    maxV: 5.5,
    iq: 0.02,
    link: (sim, c) => !!i2cBoard(sim, c, 3, 2),
  }),
  {
    type: 'matrix1088',
    name: 'LED matris 8×8 (1088AS, sürücüsüz)',
    prefix: 'MX',
    category: OUT,
    desc: 'Sürücüsüz 32 × 32 mm kırmızı nokta matris: 64 LED, 16 bacak. Satır uçları (R1–R8) LED katotları, sütun uçları (C1–C8) anotlarıdır. Satırları sırayla LOW yapıp o satırın sütunlarını sürerek (çoklama) desen gösterilir; her sütuna 220 – 330 Ω direnç koy. Bacak sırası karışıktır (1: R5, 9: R1, 13: C1 …).',
    terminals: dip(MX_PINS, 2.5),
    dynamic: true,
    nonlinear: true,
    defaults: () => ({}),
    initState: () => ({ acc: new Float64Array(64), win: 0, lit: new Array(64).fill(0) }),
    stamp(ctx, c, st, e) {
      const p = ledParams('red');
      for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) stampDiode(ctx, e.nodes[MX_C[k]], e.nodes[MX_R[r]], st, `d${r}${k}`, p);
    },
    tick(c, st, sim, t) {
      // görüntü kalıcılığı: 20 ms pencerede her LED'in ortalama akımı
      const r = sim.result?.comp.get(c.id);
      const dt = Math.max(0, t - (st.lastT ?? t));
      st.lastT = t;
      if (!r?.inst) return;
      for (let i = 0; i < 64; i++) st.acc[i] += r.inst[i] * dt;
      st.win += dt;
      if (st.win >= 0.02) {
        for (let i = 0; i < 64; i++) st.lit[i] = clamp(st.acc[i] / st.win / 0.004, 0, 1.4);
        st.acc.fill(0);
        st.win = 0;
      }
    },
    report(c, st, S) {
      const p = ledParams('red');
      const inst = new Array(64);
      let tot = 0;
      let imax = 0;
      let rowMax = 0;
      for (let r = 0; r < 8; r++) {
        let rs = 0;
        for (let k = 0; k < 8; k++) {
          const i = Math.max(0, diodeIV(S.v(MX_C[k]) - S.v(MX_R[r]), p).I);
          inst[r * 8 + k] = i;
          tot += i;
          rs += i;
          imax = Math.max(imax, i);
        }
        rowMax = Math.max(rowMax, rs);
      }
      return { V: 0, I: tot, P: 0, inst, imax, rowMax, lit: st.lit ? [...st.lit] : [] };
    },
    warn(c, st, r) {
      if (r.imax > 0.03) return `${c.label}: bir LED’den ${(r.imax * 1000).toFixed(0)} mA geçiyor — sütunlara seri direnç koy (sürekli en çok 20 – 25 mA).`;
      if (r.rowMax > 0.04) return `${c.label}: bir satır ucu ${(r.rowMax * 1000).toFixed(0)} mA topluyor — Uno pini en çok 40 mA; satırı transistörle sür ya da dirençleri büyüt.`;
      return null;
    },
  },
  {
    type: 'fs90r',
    name: 'Sürekli dönen servo (FS90R)',
    prefix: 'SV',
    category: MOD,
    desc: 'SG90 boyutunda, 360° sürekli dönen servo: açı yerine hız ve yön ayarlanır. 1,5 ms darbe (Servo.write(90)) durur; 1,5 ms’den uzak darbe bir yöne, kısa darbe öbür yöne döner — sapma büyüdükçe hız artar (6 V’ta ≈ 130 dev/dk). Kahverengi GND, kırmızı 4,8 – 6 V, turuncu sinyal. Tekerlekli küçük robotlarda motor + sürücü yerine.',
    terminals: row(['GND', '5V', 'SİNYAL']),
    dynamic: true,
    defaults: () => ({ trim: 0 }),
    schema: [{ key: 'trim', label: 'Durma noktası kayması (orta trimpot)', kind: 'range', unit: 'µs', min: -60, max: 60, step: 1 }],
    initState: () => ({ rpm: 0, angle: 0, pulse: null, pw: 0 }),
    tick(c, st, sim, t) {
      const dt = Math.max(0, t - (st.t ?? t));
      st.t = t;
      let pulse = null;
      for (const d of boardPins(sim, c, 2)) {
        const ps = d.ps;
        if (!ps || ps.mode !== 'out') continue;
        if (ps.servo != null) pulse = 0.0005 + (ps.servo / 180) * 0.002;
        else if (ps.duty != null && ps.freq >= 40 && ps.freq <= 400) pulse = ps.duty / ps.freq;
      }
      st.pulse = pulse;
      const vmax = st.pw < 3.5 ? 0 : clamp(110 + 16.7 * (st.pw - 4.8), 0, 150) * clamp((st.pw - 3.5) / 0.8, 0, 1); // 4,8 V ≈ 110, 6 V ≈ 130 dev/dk
      let target = 0;
      if (pulse != null && st.pw >= 4) {
        const dev = (pulse - 0.0015 - (Number(c.props.trim) || 0) * 1e-6) * 1e6; // µs
        const dz = 8; // ölü bant ±8 µs
        if (Math.abs(dev) > dz) target = -Math.sign(dev) * vmax * clamp((Math.abs(dev) - dz) / 400, 0, 1);
      }
      st.rpm += (target - st.rpm) * clamp(dt / 0.08, 0, 1);
      if (Math.abs(st.rpm) < 0.05 && target === 0) st.rpm = 0;
      st.angle = (st.angle + st.rpm * 6 * dt) % 360;
    },
    stamp(ctx, c, st, e) {
      const k = Math.abs(st.rpm) / 130;
      load(ctx, e.nodes[1], e.nodes[0], 0.006 + 0.14 * k);
      ctx.g(e.nodes[2], e.nodes[0], 1e-5);
    },
    report(c, st, S) {
      const pw = power(S, 1, 0);
      st.pw = pw;
      const I = pw > 0 ? (0.006 + 0.14 * (Math.abs(st.rpm) / 130)) * (pw / 5) : 0;
      return { V: pw, I: snapI(I), P: pw * I, rpm: st.rpm, angle: st.angle, pulse: st.pulse };
    },
    warn(c, st, r) {
      if (r.V > 6.5) return `${c.label}: besleme ${r.V.toFixed(1)} V > 6 V — dişli ve sürücü zarar görür.`;
      if (r.V > 0.5 && r.V < 4) return `${c.label}: besleme ${r.V.toFixed(1)} V — en az 4,8 V gerekir.`;
      return null;
    },
  },
  {
    type: 'n20enc',
    name: 'N20 redüktörlü motor + enkoder (6 V, 1:100)',
    prefix: 'M',
    category: OUT,
    desc: '12 mm’lik mikro metal redüktörlü DC motor (6 V, 1:100 → ≈ 150 dev/dk) ve mil ucunda manyetik Hall enkoder: motor milinin her turunda kanal başına 7 darbe → çıkış milinde 700 darbe/tur. C1 ve C2 90° kaymalıdır: hangisinin önde olduğu yönü verir. M1/M2 motor uçları sürücüye (DRV8833, TB6612), VCC 3,3 – 5 V enkoder beslemesi.',
    terminals: row(['M1', 'GND', 'C1', 'C2', 'VCC', 'M2']),
    dynamic: true,
    defaults: () => ({ load: 0 }),
    schema: [{ key: 'load', label: 'Mildeki yük', kind: 'range', unit: '%', min: 0, max: 100, step: 1 }],
    initState: () => ({ w: 0, ph: 0, q: 0, count: 0, angle: 0, vm: 0, qOut: 0 }),
    maxFreq: () => 500,
    tick(c, st, sim, t) {
      const dt = Math.max(0, t - (st.t ?? t));
      st.t = t;
      // ω (motor mili, rad/s): V = I·R + Ke·ω; yük ve sürtünme torku sabit akım gibi
      const R = 8;
      const Ke = 0.0036;
      const I0 = 0.04 + 0.5 * (Number(c.props.load) || 0) / 100;
      // PWM'de her faz ayrı çözülür; report() son fazın (kapalı) gerilimini yazar. Ortalama (harmanlanmış) sonucu kullan.
      const v = sim.result?.comp.get(c.id)?.V ?? st.vm;
      const target = Math.sign(v) * Math.max(0, Math.abs(v) - I0 * R) / Ke;
      st.w += (target - st.w) * clamp(dt / 0.04, 0, 1);
      if (Math.abs(st.w) < 0.5 && target === 0) st.w = 0;
      // enkoder: motor milinde 7 darbe/tur → 28 dörtlü durum/tur
      st.ph += (st.w / (2 * Math.PI)) * 28 * dt;
      const want = Math.floor(st.ph);
      if (want !== st.q) {
        st.q += Math.sign(want - st.q); // adım başına en çok bir durum değişimi (kesmeler kaçmasın)
        sim.needSolve = true;
      }
      st.angle = ((((st.ph / 28) * 360) / 100) % 360 + 360) % 360;
    },
    stamp(ctx, c, st, e) {
      const [m1, gnd, c1, c2, vcc, m2] = e.nodes;
      const R = 8;
      const emf = 0.0036 * st.w;
      ctx.g(m1, m2, 1 / R);
      ctx.i(m1, m2, -emf / R);
      load(ctx, vcc, gnd, 0.005);
      const q = ((st.q % 4) + 4) % 4;
      const a = q === 1 || q === 2 ? 1 : 0; // C1 önde (ileri yönde)
      const b = q === 2 || q === 3 ? 1 : 0;
      const vs = ctx.v(vcc) - ctx.v(gnd);
      for (const [n, lv] of [[c1, a], [c2, b]]) {
        ctx.g(n, vcc, 1 / 10000); // açık kollektör Hall çıkışı, kart üstü çekme
        if (!lv && vs > 2.5) ctx.g(n, gnd, 1 / 100);
      }
    },
    report(c, st, S) {
      const vm = S.v(0) - S.v(5);
      st.vm = vm;
      const I = (vm - 0.0036 * st.w) / 8;
      return { V: vm, I: snapI(I), P: vm * I, rpm: (st.w * 60) / (2 * Math.PI) / 100, count: st.q, angle: st.angle, vcc: power(S, 4, 1) };
    },
    warn(c, st, r) {
      if (Math.abs(r.V) > 7.5) return `${c.label}: motor gerilimi ${Math.abs(r.V).toFixed(1)} V > 6 V anma — fırçalar ve dişliler çabuk aşınır.`;
      if (Math.abs(r.I) > 0.45 && Math.abs(r.rpm) < 5) return `${c.label}: motor kilitli (stall), ${Math.abs(r.I).toFixed(2)} A çekiyor — uzun sürerse sargı ısınır.`;
      if (r.vcc > 5.5) return `${c.label}: enkoder beslemesi ${r.vcc.toFixed(1)} V > 5,5 V.`;
      return null;
    },
  },
  {
    type: 'nema17',
    name: 'Adım motoru NEMA17 (17HS4401, 1,8°)',
    prefix: 'STP',
    category: OUT,
    desc: '42 × 42 mm iki fazlı (bipolar) hibrit adım motoru: tam adım 1,8° (200 adım/tur), faz akımı 1,7 A, faz direnci 1,5 Ω, tutma torku 0,4 N·m. 3B yazıcı ve CNC’nin standart motoru. Dört kablo: siyah A+, yeşil A−, kırmızı B+, mavi B−. Doğrudan pine bağlanmaz: A4988 / DRV8825 gibi akım ayarlı bir sürücüyle sürülür.',
    terminals: row(['A+', 'A−', 'B+', 'B−'], 0, -0.75),
    dynamic: true,
    defaults: () => ({}),
    initState: () => ({ deg: 0, ph: null, base: null, link: null }),
    tick(c, st, sim) {
      const r = sim.result?.comp.get(c.id);
      const drv = motorDriver(sim, c);
      if (drv) {
        const ds = sim.states.get(drv.d.id);
        const pos = ds?.pos ?? 0; // 1/32 tam adım
        const key = drv.d.id;
        if (st.link !== key) {
          st.link = key;
          st.base = pos;
          st.deg0 = st.deg;
        }
        // sürücü kapalıyken (EN HIGH / uyku) rotor tutulmaz ama dönmez de
        if (ds?.active) st.deg = st.deg0 + ((drv.dir * (pos - st.base)) / 32) * 1.8;
        else {
          st.base = pos;
          st.deg0 = st.deg;
        }
        st.ph = null;
        return;
      }
      st.link = null;
      // başka sürücü (L298N, TB6612 …): sargı akımlarının işaretinden yarım adım fazı izlenir
      if (!r) return;
      const s = (x) => (Math.abs(x) < 0.05 ? 0 : Math.sign(x));
      const a = s(r.ia);
      const b = s(r.ib);
      if (!a && !b) return;
      const ph = Math.round(Math.atan2(b, a) / (Math.PI / 4)); // −3 … 4 (45° birimi)
      if (st.ph != null) {
        let d = (((ph - st.ph) % 8) + 8) % 8;
        if (d > 4) d -= 8;
        if (Math.abs(d) <= 3) st.deg += d * 0.9;
      }
      st.ph = ph;
    },
    stamp(ctx, c, st, e) {
      const [ap, am, bp, bm] = e.nodes;
      ctx.g(ap, am, 1 / 1.5);
      ctx.g(bp, bm, 1 / 1.5);
    },
    report(c, st, S) {
      const ia = (S.v(0) - S.v(1)) / 1.5;
      const ib = (S.v(2) - S.v(3)) / 1.5;
      const P = 1.5 * (ia * ia + ib * ib);
      return { V: Math.max(Math.abs(S.v(0) - S.v(1)), Math.abs(S.v(2) - S.v(3))), I: Math.hypot(ia, ib), P, ia, ib, angle: st.deg };
    },
    warn(c, st, r) {
      const i = Math.max(Math.abs(r.ia), Math.abs(r.ib));
      if (i > 2.2) return `${c.label}: faz akımı ${i.toFixed(2)} A > 1,7 A anma — motor ve sürücü aşırı ısınır (Vref’i düşür).`;
      if (r.V > 12 && i > 1) return `${c.label}: sargıya doğrudan ${r.V.toFixed(1)} V uygulanıyor — akım sınırlı bir sürücü kullan.`;
      return null;
    },
  },
  stepDriver({
    type: 'a4988',
    name: 'Adım motoru sürücüsü (A4988)',
    desc: 'Pololu boyutunda (15 × 20 mm) bipolar adım motoru sürücüsü: STEP ucundaki her yükselen kenarda bir (mikro)adım, DIR yönü seçer. MS1–MS3 ile tam, 1/2, 1/4, 1/8, 1/16 adım. Faz akımı trimpotla ayarlanır: Imax = Vref / (8 · Rs), Rs = 0,1 Ω (R100). VMOT 8 – 35 V (VMOT–GND arasına 100 µF), VDD 3 – 5,5 V. RST boşta bırakılmaz: SLP ile birleştir. AccelStepper ile sürülür.',
    terminals: A4988_TERMS,
    ms: ['MS1', 'MS2', 'MS3'],
    resOf: (a, b, c) => ({ '000': 1, 100: 2, '010': 4, 110: 8, 111: 16 })[`${a}${b}${c}`] ?? 16,
    imax: (v) => v / (8 * 0.1),
    vref: 0.8,
    vrefMax: 1.6,
    vmMin: 8,
    vmMax: 35,
    iWarn: 1.2,
    ron: 0.4,
    rst: 'RST',
    slp: 'SLP',
    en: 'EN',
    slpDefault: 1,
    rstWarn: 'RST ucu boşta — sürücü reset durumunda kalır; RST’yi SLP’ye bağla.',
    stampLogic(ctx, n, T) {
      const vdd = n[T.VDD];
      const gnd = n[T.GND2];
      ctx.g(n[T.GND], gnd, 1 / 0.01); // iki GND kart üstünde birleşik
      load(ctx, vdd, gnd, 0.005);
      ctx.g(n[T.SLP], vdd, 1 / 10000); // kartta 10 kΩ ile VDD'ye çekili
      ctx.g(n[T.EN], gnd, 1 / 100000);
      ctx.g(n[T.MS1], gnd, 1 / 100000);
      ctx.g(n[T.MS2], gnd, 1 / 50000);
      ctx.g(n[T.MS3], gnd, 1 / 50000);
    },
    logicOk: (st) => st.vdd >= 3,
    warnMore(c, st) {
      return st.vm >= 8 && st.vdd < 3 ? `${c.label}: VDD (mantık beslemesi) yok — çevirici çalışmaz.` : null;
    },
  }),
  stepDriver({
    type: 'drv8825',
    name: 'Adım motoru sürücüsü (DRV8825)',
    desc: 'A4988 ile bacak uyumlu, daha güçlü bipolar adım sürücüsü (TI DRV8825): VMOT 8,2 – 45 V, soğutucuyla 2,2 A’e kadar, 1/32’ye kadar mikroadım (M0–M2). Imax = 2 · Vref. VDD ucu yoktur (mantık beslemesini VMOT’tan üretir); A4988’in VDD’sinin yerindeki FAULT ucu 10 kΩ ile SLP’ye bağlıdır. RST ve SLP entegre içinde LOW’a çekilidir: ikisi de HIGH’a bağlanmalı.',
    terminals: DRV8825_TERMS,
    ms: ['M0', 'M1', 'M2'],
    resOf: (a, b, c) => [1, 2, 4, 8, 16, 32, 32, 32][a + 2 * b + 4 * c],
    imax: (v) => 2 * v,
    vref: 0.5,
    vrefMax: 1.25,
    vmMin: 8.2,
    vmMax: 45,
    iWarn: 1.5,
    ron: 0.6,
    rst: 'RST',
    slp: 'SLP',
    en: 'EN',
    slpDefault: 0,
    rstWarn: 'RST ucu boşta — entegre içi çekme LOW yapar, sürücü çalışmaz; RST ve SLP’yi 5 V’a bağla.',
    stampLogic(ctx, n, T) {
      const gnd = n[T.GND2];
      ctx.g(n[T.GND], gnd, 1 / 0.01);
      for (const k of ['EN', 'M0', 'M1', 'M2', 'RST', 'SLP']) ctx.g(n[T[k]], gnd, 1 / 100000); // entegre içi 100 kΩ
      ctx.g(n[T.FAULT], n[T.SLP], 1 / 10000); // A4988 uyumluluğu: FAULT–SLP arası 10 kΩ
    },
  }),
  {
    type: 'bts7960',
    name: 'Yüksek akım H köprüsü (BTS7960, IBT-2)',
    prefix: 'MD',
    category: MOD,
    desc: 'İki BTS7960 yarım köprüsünden oluşan 43 A’lik motor sürücü kartı (IBT-2), büyük alüminyum soğutuculu. B+ / B− 6 – 27 V besleme, M+ / M− motor. RPWM HIGH → M+ = B+ (ileri), LPWM HIGH → M− = B+ (geri); ikisi LOW → fren. R_EN ve L_EN HIGH olmazsa çıkışlar kapalı. R_IS / L_IS akım algılama çıkışları (I / 8500, 1 kΩ üzerinde). Mantık 5 V (74HC244 tamponlu).',
    terminals: [...row(['RPWM', 'LPWM', 'R_EN', 'L_EN', 'R_IS', 'L_IS', 'VCC', 'GND'], 0, -1.75), ...[['M+', -1.5], ['M−', -0.5], ['B+', 0.5], ['B−', 1.5]].map(([name, x]) => ({ x, z: -7.5, name }))],
    dynamic: true,
    defaults: () => ({}),
    initState: () => ({ in: [{}, {}, {}, {}], mode: 'off', iM: 0 }),
    tick(c, st, sim) {
      st.in = [0, 1, 2, 3].map((t) => inputOf(sim, c, t, 5));
    },
    stamp(ctx, c, st, e) {
      const [rpwm, lpwm, ren, len, ris, lis, vcc, gnd, mp, mm, bp, bm] = e.nodes;
      void rpwm;
      void lpwm;
      ctx.g(gnd, bm, 1 / 0.002); // mantık toprağı güç toprağına bağlı
      load(ctx, vcc, gnd, 0.004);
      for (const k of [ren, len]) ctx.g(k, gnd, 1 / 10000);
      const vl = ctx.v(vcc) - ctx.v(gnd);
      const lv = (k) => phaseLevel(ctx, st.in?.[k], 0);
      const ok = vl > 4;
      const R = 0.008; // Ω — yarım köprü başına (toplam yol ≈ 16 mΩ)
      const half = (out, inK, enK) => {
        const en = ok ? lv(enK) : 0;
        if (en < 0.5) return null;
        const d = lv(inK);
        if (d > 0) ctx.g(out, bp, d / R);
        if (d < 1) ctx.g(out, bm, (1 - d) / R);
        return d;
      };
      st.dA = half(mp, 0, 2);
      st.dB = half(mm, 1, 3);
      const a = st.dA != null;
      const b = st.dB != null;
      st.mode = a || b ? 'on' : 'off';
      // akım algılama: IS = I_yük / 8500, kartta 1 kΩ ile GND'ye
      const iis = Math.abs(st.iM || 0) / 8500;
      ctx.g(ris, gnd, 1 / 1000);
      ctx.g(lis, gnd, 1 / 1000);
      if (st.iM > 0 && a) ctx.i(gnd, ris, iis);
      if (st.iM < 0 && b) ctx.i(gnd, lis, iis);
    },
    report(c, st, S) {
      const vb = power(S, 10, 11);
      const vmot = S.v(8) - S.v(9);
      const R = 0.008;
      // M+ yarım köprüsünün motora verdiği ortalama akım
      const d = st.dA;
      const iM = d == null ? 0 : (d * (S.v(10) - S.v(8)) + (1 - d) * (S.v(11) - S.v(8))) / R;
      st.iM = iM;
      return { V: vb, I: Math.abs(iM), P: iM * iM * 2 * R, motor: vmot, iM, vcc: power(S, 6, 7), ris: S.v(4) - S.v(7), lis: S.v(5) - S.v(7) };
    },
    warn(c, st, r) {
      if (r.V > 27.5) return `${c.label}: B+ ${r.V.toFixed(1)} V > 27 V sınırı!`;
      if (r.I > 43) return `${c.label}: motor akımı ${r.I.toFixed(0)} A > 43 A — akım sınırlaması devreye girer, kart aşırı ısınır.`;
      if (r.I > 15) return `${c.label}: ${r.I.toFixed(1)} A — 15 A üstünde fan ya da daha büyük soğutucu gerekir.`;
      if (r.V > 0.5 && r.V < 5.5) return `${c.label}: B+ ${r.V.toFixed(1)} V — en az 6 V önerilir (düşük gerilim kesmesi ≈ 5,4 V).`;
      if (r.V >= 6 && r.vcc < 4) return `${c.label}: VCC (5 V mantık) bağlı değil — çıkışlar kapalı kalır.`;
      return null;
    },
  },
  {
    type: 'drv8833',
    name: 'Çift motor sürücü (DRV8833)',
    prefix: 'MD',
    category: MOD,
    desc: 'TI DRV8833 çift H köprülü küçük sürücü kartı: VCC (motor + mantık) 2,7 – 10,8 V, kanal başına 1,5 A sürekli / 2 A tepe, köprü direnci ≈ 0,36 Ω. Hız PWM’i doğrudan IN uçlarına verilir: IN1 = PWM, IN2 = LOW ileri (sönümde serbest). 00 serbest, 11 fren. EEP (nSLEEP) LOW iken uyur; kartta 10 kΩ ile VCC’ye çekilidir. ULT (nFAULT) aşırı akım / ısıda LOW olur.',
    terminals: [...row(['VCC', 'GND', 'AO1', 'AO2', 'BO2', 'BO1'], -1.5, -1.25), ...row(['AIN1', 'AIN2', 'BIN1', 'BIN2', 'EEP', 'ULT'], 1.5, -1.25)],
    dynamic: true,
    defaults: () => ({}),
    initState: () => ({ in: [{}, {}, {}, {}], modes: ['coast', 'coast'], fault: false }),
    tick(c, st, sim) {
      st.in = [6, 7, 8, 9].map((t) => inputOf(sim, c, t, 3.3));
    },
    stamp(ctx, c, st, e) {
      const [vcc, gnd, ao1, ao2, bo2, bo1, ain1, ain2, bin1, bin2, eep, ult] = e.nodes;
      load(ctx, vcc, gnd, 0.0017, 5);
      for (const k of [ain1, ain2, bin1, bin2]) ctx.g(k, gnd, 1 / 100000); // entegre içi 100 kΩ
      ctx.g(eep, vcc, 1 / 10000);
      if (st.fault) ctx.g(ult, gnd, 1 / 50);
      else ctx.g(ult, gnd, 1e-9);
      const vs = ctx.v(vcc) - ctx.v(gnd);
      const awake = (ctx.v(eep) - ctx.v(gnd)) > 1.5 && vs > 2.6 && !st.fault;
      if (!awake) {
        st.hb = [null, null];
        st.modes = ['sleep', 'sleep'];
        return;
      }
      const lv = (k) => phaseLevel(ctx, st.in?.[k], 0);
      const R = 0.18;
      st.hb = [hbridge(ctx, ao1, ao2, vcc, gnd, lv(0), lv(1), R, true), hbridge(ctx, bo1, bo2, vcc, gnd, lv(2), lv(3), R, true)];
      st.modes = st.hb.map((h) => h.mode);
    },
    report(c, st, S) {
      const R = 0.18;
      const iA = hbCurrent(S, st.hb?.[0], 2, 0, 1, R);
      const iB = hbCurrent(S, st.hb?.[1], 5, 0, 1, R);
      return { V: power(S, 0, 1), I: 0, P: (iA * iA + iB * iB) * 2 * R, motorA: S.v(2) - S.v(3), motorB: S.v(5) - S.v(4), iA, iB, modes: st.modes };
    },
    check(c, st, r) {
      // aşırı akım koruması (≈ 2 A): çıkışlar kapanır, ULT LOW
      const over = Math.max(Math.abs(r.iA), Math.abs(r.iB)) > 2.2;
      if (over && !st.fault) {
        st.fault = true;
        return true;
      }
      return false;
    },
    warn(c, st, r) {
      if (r.V > 11.8) return `${c.label}: VCC ${r.V.toFixed(1)} V > 10,8 V (mutlak 11,8 V) — DRV8833 zarar görür.`;
      if (st.fault) return `${c.label}: aşırı akım koruması devrede (ULT LOW) — motor 2 A’den fazla çekiyor; kapatıp aç.`;
      const i = Math.max(Math.abs(r.iA), Math.abs(r.iB));
      if (i > 1.5) return `${c.label}: kanal akımı ${i.toFixed(2)} A > 1,5 A sürekli sınır.`;
      if (r.V > 0.5 && r.V < 2.7) return `${c.label}: VCC ${r.V.toFixed(1)} V — en az 2,7 V gerekir.`;
      return null;
    },
  },
  {
    type: 'l9110s',
    name: 'Çift motor sürücü (L9110S)',
    prefix: 'MD',
    category: MOD,
    desc: 'İki L9110S entegreli çok ucuz çift DC motor kartı: VCC 2,5 – 12 V, kanal başına 800 mA sürekli (≈ 1,5 A tepe). Her kanalda iki giriş: A-IA = PWM, A-IB = LOW ileri; A-IA = LOW, A-IB = HIGH geri; ikisi aynıysa çıkışlar LOW (fren). Ayrı enable ucu yoktur. Mavi vidalı klemenslere motorlar bağlanır.',
    terminals: [...row(['B-IA', 'B-IB', 'GND', 'VCC', 'A-IA', 'A-IB'], 0, -1.25), ...[['MB1', -2], ['MB2', -1], ['MA1', 1], ['MA2', 2]].map(([name, x]) => ({ x, z: -4.5, name }))],
    dynamic: true,
    defaults: () => ({}),
    initState: () => ({ in: [{}, {}, {}, {}], modes: ['brake', 'brake'] }),
    tick(c, st, sim) {
      st.in = [4, 5, 0, 1].map((t) => inputOf(sim, c, t, 5));
    },
    stamp(ctx, c, st, e) {
      const [bia, bib, gnd, vcc, aia, aib, mb1, mb2, ma1, ma2] = e.nodes;
      load(ctx, vcc, gnd, 0.002, 5);
      for (const k of [bia, bib, aia, aib]) ctx.g(k, gnd, 1 / 50000);
      const vs = ctx.v(vcc) - ctx.v(gnd);
      if (vs < 2.2) {
        st.hb = [null, null];
        st.modes = ['off', 'off'];
        return;
      }
      const lv = (k) => phaseLevel(ctx, st.in?.[k], 0);
      const R = 0.5;
      st.hb = [hbridge(ctx, ma1, ma2, vcc, gnd, lv(0), lv(1), R, false), hbridge(ctx, mb1, mb2, vcc, gnd, lv(2), lv(3), R, false)];
      st.modes = st.hb.map((h) => h.mode);
    },
    report(c, st, S) {
      const R = 0.5;
      const iA = hbCurrent(S, st.hb?.[0], 8, 3, 2, R);
      const iB = hbCurrent(S, st.hb?.[1], 6, 3, 2, R);
      return { V: power(S, 3, 2), I: 0, P: (iA * iA + iB * iB) * 2 * R, motorA: S.v(8) - S.v(9), motorB: S.v(6) - S.v(7), iA, iB, modes: st.modes };
    },
    warn(c, st, r) {
      if (r.V > 12.5) return `${c.label}: VCC ${r.V.toFixed(1)} V > 12 V sınırı.`;
      const i = Math.max(Math.abs(r.iA), Math.abs(r.iB));
      if (i > 1.5) return `${c.label}: kanal akımı ${i.toFixed(2)} A — L9110S tepe sınırını (≈ 1,5 A) aşıyor, entegre yanabilir.`;
      if (i > 0.8) return `${c.label}: kanal akımı ${i.toFixed(2)} A > 800 mA sürekli sınır — entegre ısınır.`;
      return null;
    },
  },
  {
    type: 'dfplayer',
    name: 'MP3 çalar (DFPlayer Mini)',
    prefix: 'MP3',
    category: MOD,
    desc: '20 × 20 mm MP3 / WAV çalar: microSD karttaki dosyaları (0001.mp3 …) çözer, 3 W’lık sınıf-D yükseltecle 4 – 8 Ω hoparlörü doğrudan sürer (SPK_1 / SPK_2). 9600 baud UART ile komut alır (RX ucuna 1 kΩ seri direnç). Ses 0 – 30. BUSY çalarken LOW. IO_1 / IO_2’ye kısa basış önceki / sonraki parça. VCC 3,2 – 5 V. DFRobotDFPlayerMini ile kullanılır.',
    terminals: dip(['VCC', 'RX', 'TX', 'DAC_R', 'DAC_L', 'SPK_1', 'GND', 'SPK_2', 'IO_1', 'GND2', 'IO_2', 'ADKEY_1', 'ADKEY_2', 'USB+', 'USB−', 'BUSY'], 1.75),
    dynamic: true,
    defaults: () => ({ tracks: 5, length: 20 }),
    schema: [
      { key: 'tracks', label: 'Karttaki MP3 sayısı (0 = kart yok)', kind: 'range', unit: '', min: 0, max: 30, step: 1 },
      { key: 'length', label: 'Parça süresi', kind: 'range', unit: 's', min: 2, max: 240, step: 1 },
    ],
    initState: () => ({ playing: false, paused: false, track: 1, volume: 30, eq: 0, elapsed: 0, events: [], io: [1, 1], sign: 1, pw: 0, loop: false, loopAll: false }),
    tick(c, st, sim, t) {
      const n = Number(c.props.tracks) || 0;
      dfAdvance(st, t, Math.max(1, n), Number(c.props.length) || 20);
      if (st.pw < 3) st.playing = false;
      // IO_1 / IO_2 tuşları: düşen kenarda önceki / sonraki parça
      const keys = [DF_T.IO_1, DF_T.IO_2].map((k) => inputOf(sim, c, k, 3.3).level ?? 1);
      keys.forEach((lv, i) => {
        if (st.io[i] === 1 && lv === 0 && n > 0 && st.pw >= 3) {
          st.track = i === 0 ? (st.track <= 1 ? n : st.track - 1) : (st.track % n) + 1;
          st.playing = true;
          st.paused = false;
          st.elapsed = 0;
        }
        st.io[i] = lv;
      });
      const busy = st.playing && !st.paused;
      if (busy) {
        st.sign = -st.sign; // ses: hoparlör uçlarında her adımda yön değiştiren (AC) sürüş
        sim.needSolve = true;
      }
      if (busy !== st.busy) sim.needSolve = true;
      st.busy = busy;
    },
    stamp(ctx, c, st, e) {
      const n = e.nodes;
      const vcc = n[DF_T.VCC];
      const gnd = n[DF_T.GND];
      ctx.g(n[DF_T.GND2], gnd, 1 / 0.01);
      load(ctx, vcc, gnd, st.busy ? 0.024 : 0.015);
      const vs = ctx.v(vcc) - ctx.v(gnd);
      // TX çıkışı boşta HIGH (3,3 V mantık), RX girişi
      digitalOut(ctx, n[DF_T.TX], gnd, vcc, true, 1000);
      ctx.g(n[DF_T.RX], gnd, 1 / 100000);
      for (const k of [DF_T.IO_1, DF_T.IO_2, DF_T.ADKEY_1, DF_T.ADKEY_2]) ctx.g(n[k], vcc, 1 / 100000);
      digitalOut(ctx, n[DF_T.BUSY], gnd, vcc, !st.busy, 1000);
      // DAC çıkışları (hat seviyesi), boşta toprağa
      ctx.g(n[DF_T.DAC_R], gnd, 1 / 10000);
      ctx.g(n[DF_T.DAC_L], gnd, 1 / 10000);
      // köprü yükselteç (8002): ses düzeyine göre ≈ RMS genlikli AC sürüş, iç direnç ~1 Ω
      const s1 = n[DF_T.SPK_1];
      const s2 = n[DF_T.SPK_2];
      ctx.g(s1, s2, 1 / 1);
      if (st.busy && vs >= 3) {
        const A = (st.volume / 30) * Math.min(1.6, 0.35 * vs) * st.sign;
        ctx.i(s2, s1, A / 1);
      }
    },
    report(c, st, S) {
      const pw = power(S, DF_T.VCC, DF_T.GND);
      st.pw = pw;
      const spk = S.v(DF_T.SPK_1) - S.v(DF_T.SPK_2);
      return { V: pw, I: pw > 0 ? (st.busy ? 0.024 : 0.015) : 0, P: 0, playing: !!st.busy, track: st.track, volume: st.volume, elapsed: st.elapsed, spk, card: (Number(c.props.tracks) || 0) > 0 };
    },
    warn(c, st, r) {
      if (r.V > 5.5) return `${c.label}: VCC ${r.V.toFixed(1)} V > 5 V (mutlak 5,5 V).`;
      if (r.V > 0.5 && r.V < 3.2) return `${c.label}: VCC ${r.V.toFixed(1)} V — en az 3,2 V gerekir.`;
      if (r.V >= 3.2 && !r.card) return `${c.label}: microSD kart yok — parça çalınamaz.`;
      return null;
    },
  },
];

// A4988 VDD gerilimini sürücü durumuna yaz (uyarı için)
{
  const a = PARTS.find((p) => p.type === 'a4988');
  const rep = a.report;
  a.report = (c, st, S) => {
    st.vdd = power(S, 14, 15);
    return rep(c, st, S);
  };
}

export const DRIVERS = { motorDriver, DRV_COILS, chopI, DF_T };

// ---------------------------------------------------------------- temel bilgi kartları

const S = (specs, pins, principle, usage, cautions) => ({ specs, pins, principle, usage, cautions });

export const SHEETS = {
  st7735: S(
    [['Ekran', '1,8" TFT LCD, 128 × 160 piksel, 16 bit renk (RGB565)'], ['Sürücü', 'ST7735S (SPI, ≤ 15 MHz yazma)'], ['Besleme', '3,3 – 5 V (kart üstü 3,3 V regülatör), ≈ 10 – 15 mA'], ['Arka ışık', 'LED ucu, ≈ 20 – 40 mA @ 3,3 V'], ['Etkin alan', '28,03 × 35,04 mm'], ['Kart', '≈ 34 × 56 mm, 8 pin + SD kart yuvası']],
    { VCC: 'Besleme 3,3 – 5 V', GND: 'Toprak', CS: 'Çip seçme (LOW = seçili)', RESET: 'Donanım reseti (LOW)', A0: 'Veri / komut seçimi (DC)', SDA: 'SPI veri girişi (MOSI) — Uno D11', SCK: 'SPI saati — Uno D13', LED: 'Arka ışık anodu (3,3 V; PWM ile kısılabilir)' },
    'Her piksel üç alt pikselli (kırmızı, yeşil, mavi) bir sıvı kristal hücredir; arkadaki beyaz LED ışığını renk süzgeçlerinden geçirir. ST7735S sürücüsü 128 × 160 × 18 bitlik görüntü belleğini tutar ve ekranı kendisi tazeler; mikrodenetleyici yalnız değişen bölgeyi SPI ile yazar (A0 = LOW komut, HIGH veri).',
    ['Renkli ölçüm ve durum göstergeleri', 'Küçük oyun ve menü arayüzleri', 'Sensör grafikleri (sıcaklık, nem)'],
    ['Uno’da donanım SPI zorunlu değildir ama yazılım SPI çok yavaştır; SDA → D11, SCK → D13 bağla.', 'initR() sekme rengine (BLACKTAB, GREENTAB) uymazsa görüntü kayar ya da renkler ters olur.', 'LED ucunu 5 V’a doğrudan bağlama; 3,3 V ya da seri direnç kullan.'],
  ),
  ili9341: S(
    [['Ekran', '2,2" TFT LCD, 240 × 320 piksel, 16/18 bit renk'], ['Sürücü', 'ILI9341 (SPI, yazma ≤ 10 MHz tipik)'], ['Besleme', '3,3 – 5 V (kart üstü regülatör), ≈ 20 mA + arka ışık'], ['Mantık seviyesi', '3,3 V (5 V tolerans yok)'], ['Etkin alan', '33,84 × 45,12 mm'], ['Kart', '≈ 40 × 67 mm, 9 pin + SD yuvası']],
    { VCC: 'Besleme 3,3 – 5 V', GND: 'Toprak', CS: 'Çip seçme (LOW = seçili)', RESET: 'Donanım reseti (LOW)', DC: 'Veri / komut seçimi', SDI: 'SPI veri girişi (MOSI) — Uno D11', SCK: 'SPI saati — Uno D13', LED: 'Arka ışık (3,3 V)', SDO: 'SPI veri çıkışı (MISO) — Uno D12, yalnız okuma için' },
    'ILI9341, 240 × 320 piksellik görüntü belleğini (172 kB) içinde tutan TFT sürücüsüdür. Mikrodenetleyici önce bir pencere (sütun/satır aralığı) seçer, sonra piksel renklerini art arda gönderir; sürücü ekranı 60 – 70 Hz’de kendisi tazeler. Büyük çözünürlük yüzünden tam ekran boyama Uno’da ≈ 0,2 – 0,3 s sürer.',
    ['Grafik arayüz, büyük yazılı göstergeler', 'Osiloskop / veri kaydedici ekranı', 'ESP32 ile hızlı animasyon'],
    ['5 V’luk Uno’nun veri hatlarına 1 – 4,7 kΩ seri direnç ya da seviye dönüştürücü koy.', 'Tam ekran fillScreen() yavaştır; yalnız değişen bölgeyi yeniden çiz.', 'SD yuvası ile ekran aynı SPI hattını paylaşır; CS uçları ayrı olmalı.'],
  ),
  nokia5110: S(
    [['Ekran', '84 × 48 piksel tek renkli yansıtıcı LCD'], ['Sürücü', 'PCD8544 (SPI, ≤ 4 MHz)'], ['Besleme', '2,7 – 3,3 V, ≈ 0,3 mA (arka ışık hariç)'], ['Arka ışık', '4 mavi LED, BL ucu (≈ 3,3 V, 10 – 20 mA)'], ['Etkin alan', '≈ 30 × 22 mm'], ['Kart', '≈ 45 × 45 mm, 8 pin (üst ve alt sıra)']],
    { RST: 'Reset (LOW) — açılışta bir kez darbe gerekir', CE: 'Çip seçme (SCE, LOW = seçili)', DC: 'Veri / komut seçimi', DIN: 'Seri veri girişi', CLK: 'Seri saat', VCC: 'Besleme 2,7 – 3,3 V', BL: 'Arka ışık LED’leri (seri dirençli, 3,3 V)', GND: 'Toprak' },
    'PCD8544, 84 × 48 bitlik belleği yatay 6 sıra × 84 sütun baytlık düzende tutar; her bit bir pikselin sıvı kristalini çevirerek koyulaştırır. Ekran arka ışık olmadan da okunur, çok az akım çeker. Kontrast (Vop) yazılımla ayarlanır: düşükse soluk, yüksekse bütün ekran kararır.',
    ['Pille çalışan göstergeler', 'Basit oyun (yılan, tetris)', 'Menü ve ayar ekranı'],
    ['5 V kartla sürerken veri hatlarına seri 10 kΩ, CE’ye 1 kΩ koy; VCC’yi 3,3 V’tan besle.', 'Kontrastı (setContrast) 45 – 65 arasında dene; her modülde farklıdır.', 'Ekranın metal çerçevesi ve iletken lastik şeridi bükülürse satırlar kaybolur.'],
  ),
  sh1106: S(
    [['Ekran', '1,3" OLED, 128 × 64 piksel, beyaz (ya da mavi)'], ['Sürücü', 'SH1106 (132 × 64 bellek, I2C 400 kHz)'], ['I2C adresi', '0x3C (0x3D direnç köprüsüyle)'], ['Besleme', '3,3 – 5 V (kart üstü regülatör), ≈ 10 – 25 mA'], ['Etkin alan', '29,42 × 14,7 mm'], ['Kart', '≈ 35 × 33,5 mm, 4 pin']],
    { VCC: 'Besleme 3,3 – 5 V', GND: 'Toprak', SCL: 'I2C saat — Uno A5', SDA: 'I2C veri — Uno A4' },
    'Her piksel kendi ışığını üreten organik LED’dir; arka ışık yoktur, siyah gerçekten siyahtır. SH1106’nın belleği 132 sütundur ve ekran 2. sütundan başlar; SSD1306 kütüphanesi bunu bilmediği için görüntü 2 piksel kayar ve sayfa adresleme farklıdır. Bu yüzden SH1106’ya özel kütüphane gerekir.',
    ['0,96" OLED’den daha okunaklı gösterge', 'Saat, menü, sensör ekranı', 'Pille çalışan cihazlar (yalnız yanan pikseller akım çeker)'],
    ['Adafruit_SSD1306 ile görüntü kayar; Adafruit_SH1106G ya da U8g2 kullan.', 'Bazı kartlarda VCC ve GND yer değiştirir (GND VCC SCL SDA) — bağlamadan önce baskıyı oku.', 'Aynı görüntüyü saatlerce göstermek OLED’de iz bırakır; ekran koruyucu kullan.'],
  ),
  matrix1088: S(
    [['Düzen', '8 × 8 = 64 kırmızı LED (Ø 3 mm nokta)'], ['Yapı', 'Satır ortak katot, sütun anot'], ['İleri gerilim', '≈ 1,8 – 2,1 V @ 20 mA'], ['LED akımı', '≤ 20 – 25 mA sürekli, tepe ≈ 100 mA (1/10 doluluk)'], ['Boyut', '32 × 32 × 8 mm, 16 bacak']],
    { R1: 'Satır 1 (katot)', R2: 'Satır 2 (katot)', R3: 'Satır 3 (katot)', R4: 'Satır 4 (katot)', R5: 'Satır 5 (katot) — bacak 1', R6: 'Satır 6 (katot)', R7: 'Satır 7 (katot)', R8: 'Satır 8 (katot)', C1: 'Sütun 1 (anot) — dirençle', C2: 'Sütun 2 (anot)', C3: 'Sütun 3 (anot)', C4: 'Sütun 4 (anot)', C5: 'Sütun 5 (anot)', C6: 'Sütun 6 (anot)', C7: 'Sütun 7 (anot)', C8: 'Sütun 8 (anot)' },
    'Her LED bir satır ve bir sütunun kesişimindedir: sütun HIGH, satır LOW iken yanar. Aynı anda yalnız bir satır seçilip o satırın deseni sütunlara verilir; satırlar saniyede yüzlerce kez sırayla taranınca göz bütün deseni görür (çoklama, görüntü kalıcılığı). 16 pinle 64 LED sürülür.',
    ['Kayan yazı, simge ve basit animasyon', 'Çoklama (multiplexing) öğrenmek', 'MAX7219 / 74HC595 ile sürücülü gösterge'],
    ['Sütun dirençsiz sürülürse LED’ler ve pin yanar; her sütuna 220 – 330 Ω koy.', 'Bir satır ucu 8 LED’in akımını taşır: Uno pini 40 mA’i geçmemeli — gerekirse transistör ya da ULN2803.', 'Bacak sırası satır/sütun sırasıyla aynı değildir; pin tablosuna bak.'],
  ),
  fs90r: S(
    [['Tür', '360° sürekli dönen mikro servo'], ['Hız (yüksüz)', '≈ 110 dev/dk @ 4,8 V, ≈ 130 dev/dk @ 6 V'], ['Tork', '≈ 1,3 kg·cm (0,13 N·m) @ 4,8 V'], ['Darbe', '700 – 2300 µs, durma 1500 µs (ölü bant ≈ ±8 µs)'], ['Besleme', '4,8 – 6 V, boşta ≈ 6 mA, dönerken 100 – 200 mA'], ['Boyut / kütle', '23,2 × 12,5 × 22 mm, ≈ 9 g']],
    { GND: 'Toprak (kahverengi kablo)', '5V': 'Besleme 4,8 – 6 V (kırmızı kablo)', SİNYAL: 'Kontrol darbesi 50 Hz (turuncu kablo)' },
    'İçinde normal servodaki gibi bir motor, dişli kutusu ve kontrol kartı vardır ama konum potansiyometresi sabit bir orta noktaya ayarlanmıştır. Kontrol kartı gelen darbe genişliğini bu sabit "orta" ile karşılaştırır: fark yönü ve büyüklüğü motorun dönüş yönünü ve hızını belirler. Bu yüzden açı değil, hız kontrolü yapılır.',
    ['İki tekerlekli küçük robot (sürücüsüz)', 'Döner tabla, konveyör, vinç', 'Sürekli dönen kol ya da mekanizma'],
    ['Servo.write(90) tam durmuyorsa alttaki trimpotla durma noktasını ayarla.', 'Konum kontrolü yoktur; belirli bir açıya gitmek için enkoder ya da zamanlama gerekir.', 'Uno’nun 5 V’undan iki servo sürmek kartı resetleyebilir; ayrı 5 – 6 V besleme kullan.'],
  ),
  n20enc: S(
    [['Motor', '12 mm N20 fırçalı DC, 6 V anma'], ['Redüktör', '1:100 metal dişli → ≈ 150 dev/dk yüksüz'], ['Akım', '≈ 40 mA yüksüz, ≈ 0,7 A kilitli (stall)'], ['Enkoder', 'Manyetik Hall, 2 kanal (A/B), 7 darbe / motor turu → 700 darbe / çıkış turu'], ['Enkoder beslemesi', '3,3 – 5 V'], ['Mil', 'Ø3 mm D profil, 10 mm']],
    { M1: 'Motor ucu 1 (kırmızı)', GND: 'Enkoder toprağı (siyah)', C1: 'Enkoder A kanalı (sarı)', C2: 'Enkoder B kanalı (yeşil)', VCC: 'Enkoder beslemesi 3,3 – 5 V (mavi)', M2: 'Motor ucu 2 (beyaz)' },
    'Motor milinin ucundaki küçük mıknatıs disk döndükçe 90° aralıklı iki Hall sensörü sırayla tetiklenir ve iki kare dalga (C1, C2) üretir. Darbeler sayılarak mildeki açı ve hız bulunur; C1 yükselirken C2’nin seviyesi yönü gösterir. Dişli kutusu motorun yüksek devrini düşürüp torku 100 kat artırır.',
    ['Hız ve konum kontrollü (PID) robot tekerleği', 'Odometri: robotun gittiği yolu ölçmek', 'Küçük robot kol eklemleri'],
    ['Motor uçlarını doğrudan Arduino pinine bağlama; DRV8833 / TB6612 gibi bir sürücü kullan.', 'Enkoder darbelerini attachInterrupt ile say; loop içinde digitalRead ile kaçırırsın.', 'Mili kilitli tutma: stall akımı sargıyı ve sürücüyü ısıtır.'],
  ),
  nema17: S(
    [['Model', '17HS4401 (NEMA17, 42 × 42 × 40 mm)'], ['Adım açısı', '1,8° (200 adım / tur), ±%5'], ['Faz akımı / direnç', '1,7 A / 1,5 Ω (≈ 2,55 V anma)'], ['Endüktans', '≈ 2,8 mH / faz'], ['Tutma torku', '≈ 0,4 N·m (40 N·cm)'], ['Mil', 'Ø5 mm D profil, 24 mm; ağırlık ≈ 280 g']],
    { 'A+': 'A sargısı başı (siyah)', 'A−': 'A sargısı sonu (yeşil)', 'B+': 'B sargısı başı (kırmızı)', 'B−': 'B sargısı sonu (mavi)' },
    'Rotor, dişli iki yarısı arasında kalıcı mıknatıs taşır; statordaki iki sargı (A, B) sırayla ve yön değiştirerek akımla beslenince manyetik alan 90° adımlarla döner ve rotorun 50 dişi bir sonraki konuma çekilir: her tam adım 1,8°. Sargı akımları sinüs/kosinüs oranında bölünürse (mikroadım) rotor ara konumlarda da durur.',
    ['3B yazıcı, CNC freze ve lazer kesici eksenleri', 'Kamera kaydırıcı, döner tabla', 'Hassas konumlama gereken her mekanizma'],
    ['Sürücüye bağlıyken kabloları sökme ya da takma: sürücü yanar.', 'Sürücünün akımını (Vref) motorun anma akımının %70 – 90’ına ayarla.', 'Hızlandırmadan yüksek hıza çıkmaya çalışma: motor adım kaçırır (AccelStepper ivmesi kullan).'],
  ),
  a4988: S(
    [['Motor beslemesi (VMOT)', '8 – 35 V'], ['Mantık beslemesi (VDD)', '3 – 5,5 V'], ['Faz akımı', '≈ 1 A soğutucusuz, 2 A’e kadar soğutuculu'], ['Mikroadım', 'tam, 1/2, 1/4, 1/8, 1/16'], ['Akım ayarı', 'Imax = Vref / (8 · Rs); Rs = 0,1 Ω (R100) klon, 0,068 Ω Pololu'], ['Koruma', 'Isıl kapatma, düşük gerilim kesmesi, kısa devre']],
    { EN: 'Etkinleştirme (LOW = çıkışlar açık, dahili çekme LOW)', MS1: 'Mikroadım seçimi 1 (dahili 100 kΩ LOW)', MS2: 'Mikroadım seçimi 2 (dahili 50 kΩ LOW)', MS3: 'Mikroadım seçimi 3 (dahili 50 kΩ LOW)', RST: 'Reset (LOW) — boşta bırakılmaz, SLP’ye bağla', SLP: 'Uyku (LOW) — kartta 10 kΩ ile VDD’ye çekili', STEP: 'Her yükselen kenar bir adım (≥ 1 µs darbe)', DIR: 'Dönüş yönü', VMOT: 'Motor beslemesi 8 – 35 V (100 µF kondansatörle)', GND: 'Güç toprağı', '2B': 'B sargısı ucu 2', '2A': 'B sargısı ucu 1', '1A': 'A sargısı ucu 1', '1B': 'A sargısı ucu 2', VDD: 'Mantık beslemesi 3 – 5,5 V', GND2: 'Mantık toprağı' },
    'Çevirici (translator) her STEP darbesinde sargı akımlarını bir sonraki sinüs/kosinüs değerine götürür; iki H köprüsü bu akımları PWM kıyıcıyla (chopper) sabit tutar: akım ayarlanan sınıra ulaşınca köprü kapanır, sargı endüktansı akımı yavaşça düşürür, sonra yeniden açılır. Bu sayede motor anma geriliminin çok üstündeki VMOT ile sürülür ve yüksek hızda torkunu korur.',
    ['3B yazıcı ve CNC denetleyici kartları (RAMPS, CNC Shield)', 'NEMA17 ile kamera kaydırıcı, döner tabla', 'Arduino + AccelStepper ile hassas konumlama'],
    ['VMOT’a sürücünün yanına en az 47 – 100 µF elektrolitik koy; gerilim sıçraması kartı yakar.', 'Akımı Vref ile ayarla; ayarsız klon kartlar motoru aşırı ısıtabilir.', 'Motor bağlıyken sürücü beslemesini kesmeden kablo çıkarma.'],
  ),
  drv8825: S(
    [['Motor beslemesi (VMOT)', '8,2 – 45 V'], ['Faz akımı', '≈ 1,5 A soğutucusuz, 2,2 A soğutucu + fanla'], ['Mikroadım', 'tam, 1/2, 1/4, 1/8, 1/16, 1/32'], ['Akım ayarı', 'Imax = 2 · Vref (Rs = 0,1 Ω)'], ['Mantık', '2,5 – 5,25 V girişler, iç regülatör (VDD ucu yok)'], ['Koruma', 'Aşırı akım, ısıl kapatma, düşük gerilim; FAULT çıkışı']],
    { EN: 'Etkinleştirme (LOW = açık, dahili çekme LOW)', M0: 'Mikroadım seçimi 0 (dahili 100 kΩ LOW)', M1: 'Mikroadım seçimi 1 (dahili 100 kΩ LOW)', M2: 'Mikroadım seçimi 2 (dahili 100 kΩ LOW)', RST: 'Reset (LOW) — entegre içinde LOW’a çekili, HIGH’a bağla', SLP: 'Uyku (LOW) — entegre içinde LOW’a çekili, HIGH’a bağla', STEP: 'Her yükselen kenar bir adım (≥ 1,9 µs darbe)', DIR: 'Dönüş yönü', VMOT: 'Motor beslemesi 8,2 – 45 V (100 µF)', GND: 'Güç toprağı', B2: 'B sargısı ucu 2', B1: 'B sargısı ucu 1', A1: 'A sargısı ucu 1', A2: 'A sargısı ucu 2', FAULT: 'Hata çıkışı (açık drenaj) — SLP’ye 10 kΩ ile bağlı', GND2: 'Mantık toprağı' },
    'A4988 gibi çevirici + iki kıyıcılı H köprüsünden oluşur; daha düşük direnli MOSFET’ler ve 1/32 mikroadım tablosu sayesinde daha yüksek akım ve daha sessiz, pürüzsüz dönüş sağlar. Akım sınırı Vref ile ayarlanır (Imax = 2 · Vref). Mantık beslemesini VMOT’tan iç regülatörle ürettiği için VDD ucu yoktur.',
    ['24 V’luk 3B yazıcı ve CNC eksenleri', 'Daha yüksek akım isteyen NEMA17 / NEMA23 (küçük)', 'Sessiz, ince mikroadımlı konumlama'],
    ['RST ve SLP’yi 5 V’a bağla — boşta bırakılınca sürücü çalışmaz.', 'Kart A4988 yuvasına ters takılırsa yanar: trimpot konumuna dikkat (DRV8825’te trimpot diğer uçtadır).', '1,5 A üstünde soğutucu ve hava akışı şart.'],
  ),
  bts7960: S(
    [['Besleme (B+)', '6 – 27 V'], ['Çıkış akımı', '43 A tepe (akım sınırlamalı), ≈ 15 A soğutucuyla sürekli'], ['Köprü direnci', '≈ 16 mΩ (üst + alt, 25 °C)'], ['PWM frekansı', '≤ 25 kHz'], ['Mantık', '5 V (74HC244 tampon), girişler 3,3 V ile de sürülebilir'], ['Akım algılama', 'IS = I / 8500 (kartta 1 kΩ ile gerilime çevrilir)']],
    { RPWM: 'İleri PWM girişi (M+ yarım köprüsü)', LPWM: 'Geri PWM girişi (M− yarım köprüsü)', R_EN: 'Sağ yarım köprü etkinleştirme (HIGH)', L_EN: 'Sol yarım köprü etkinleştirme (HIGH)', R_IS: 'Sağ akım algılama çıkışı', L_IS: 'Sol akım algılama çıkışı', VCC: 'Mantık beslemesi 5 V', GND: 'Mantık toprağı', 'M+': 'Motor ucu +', 'M−': 'Motor ucu −', 'B+': 'Güç beslemesi + (6 – 27 V)', 'B−': 'Güç beslemesi − (toprak)' },
    'BTS7960 bir P kanallı üst ve N kanallı alt MOSFET’i, sürücüsünü ve korumalarını tek pakette taşıyan yarım köprüdür. Kartta iki tanesi H köprüsü oluşturur: RPWM M+ ucunu, LPWM M− ucunu besleme ile toprak arasında anahtarlar. Hangi PWM sürülürse motor o yönde döner; ikisi LOW iken iki uç toprağa bağlanır (fren).',
    ['Akülü araç, scooter ve büyük robot motorları', 'Elektrikli kapı, pencere, vinç', '12 – 24 V yüksek akımlı DC motor hız kontrolü'],
    ['Beslemeyi ters bağlama: köprü korumasızdır ve yanar.', 'RPWM ve LPWM’yi aynı anda HIGH yapma (iki uç B+’ya gider, motor durur ama gereksiz).', 'Kalın kablo ve sigorta kullan; 10 A üstünde klemens bağlantıları ısınır.'],
  ),
  drv8833: S(
    [['Besleme (VCC = VM)', '2,7 – 10,8 V'], ['Çıkış akımı', '1,5 A sürekli, 2 A tepe (kanal başına); paralelde 3 A'], ['Köprü direnci', '≈ 360 mΩ (üst + alt)'], ['Giriş', '1,8 – 7 V uyumlu, dahili çekme LOW'], ['Uyku akımı', '≈ 1,6 µA (EEP LOW)'], ['Koruma', 'Aşırı akım, ısıl kapatma, düşük gerilim (nFAULT)']],
    { VCC: 'Motor ve mantık beslemesi 2,7 – 10,8 V', GND: 'Toprak', AO1: 'A motoru ucu 1', AO2: 'A motoru ucu 2', BO2: 'B motoru ucu 2', BO1: 'B motoru ucu 1', AIN1: 'A kanalı giriş 1 (PWM)', AIN2: 'A kanalı giriş 2', BIN1: 'B kanalı giriş 1', BIN2: 'B kanalı giriş 2', EEP: 'Uyku (nSLEEP) — LOW uyur, kartta VCC’ye çekili', ULT: 'Hata çıkışı (nFAULT, açık drenaj, LOW = hata)' },
    'Her kanal dört N kanallı MOSFET’li bir H köprüsüdür. IN1/IN2 = 10 ileri, 01 geri, 11 fren, 00 serbest (coast). Hız için PWM bir girişe verilir; diğer giriş LOW ise PWM’in LOW fazında motor serbest kalır (hızlı sönüm), diğer giriş HIGH tutulup PWM tersine çevrilirse fren fazı kullanılır (yavaş sönüm, daha doğrusal hız).',
    ['Pille çalışan küçük robotlar (N20, TT motor, 2S Li-ion)', 'Küçük bipolar adım motorları', '3,3 V’luk ESP32 / Pico ile motor sürme'],
    ['10,8 V üstü (ör. 3S Li-ion 12,6 V) kartı yakar.', 'Motor gürültüsü için motor uçlarına 100 nF koy.', 'İki kanal paralel bağlanacaksa girişler de birlikte sürülmeli.'],
  ),
  l9110s: S(
    [['Besleme (VCC)', '2,5 – 12 V'], ['Çıkış akımı', '800 mA sürekli, ≈ 1,5 A tepe (kanal başına)'], ['Doyum gerilimi', '≈ 0,4 – 0,8 V (800 mA’de)'], ['Giriş', 'TTL / CMOS, 2,5 V’tan HIGH'], ['Kılıf', '2 × L9110S (SOP-8), 29 × 23 mm kart'], ['Bağlantı', '6 pin başlık + 2 × 2 vidalı klemens']],
    { 'B-IA': 'B kanalı giriş A (PWM)', 'B-IB': 'B kanalı giriş B (yön)', GND: 'Toprak', VCC: 'Besleme 2,5 – 12 V', 'A-IA': 'A kanalı giriş A (PWM)', 'A-IB': 'A kanalı giriş B (yön)', MB1: 'B motoru ucu 1 (OB-A)', MB2: 'B motoru ucu 2 (OB-B)', MA1: 'A motoru ucu 1 (OA-A)', MA2: 'A motoru ucu 2 (OA-B)' },
    'L9110S, dört transistörlü küçük bir H köprüsü ve ters EMK diyotlarını tek 8 bacaklı pakette taşır. IA = HIGH, IB = LOW iken OA HIGH, OB LOW olur (ileri); tersinde geri. İki giriş aynı seviyedeyken iki çıkış da LOW olur ve motor frenlenir. Ayrı hız ucu olmadığından hız, girişlerden birine PWM verilerek ayarlanır.',
    ['Oyuncak ve küçük robot araba (TT motor, 6 V)', 'Fan, pompa gibi küçük DC yükler', 'Çok ucuz, basit iki motor sürme'],
    ['800 mA’den çok çeken motorlarda entegreler ısınıp kapanmaz — yanar (ısıl koruması zayıf).', 'Geri yönde PWM verirken diğer girişin HIGH olduğunu unutma: PWM doluluğu tersine döner.', 'Besleme ters bağlanırsa iki entegre de bozulur.'],
  ),
  dfplayer: S(
    [['Biçimler', 'MP3, WAV, WMA; 8 – 48 kHz örnekleme'], ['Ortam', 'microSD (≤ 32 GB, FAT16/FAT32), U disk'], ['Yükselteç', '3 W sınıf-D (8002), 4 Ω’ta; 8 Ω’ta ≈ 1,5 W'], ['Ses / EQ', '30 kademe; 6 eşitleyici ayarı'], ['Haberleşme', 'UART 9600 baud, 3,3 V mantık'], ['Besleme', '3,2 – 5 V, boşta ≈ 15 – 20 mA'], ['Boyut', '20 × 20 mm, 2 × 8 pin']],
    { VCC: 'Besleme 3,2 – 5 V', RX: 'UART giriş — Arduino TX’ine 1 kΩ seri dirençle', TX: 'UART çıkış — Arduino RX’ine', DAC_R: 'Sağ kanal hat çıkışı (harici yükseltece)', DAC_L: 'Sol kanal hat çıkışı', SPK_1: 'Hoparlör + (dahili yükselteç)', GND: 'Toprak', SPK_2: 'Hoparlör −', IO_1: 'Tuş: kısa basış önceki parça, uzun basış ses −', GND2: 'Toprak (ikinci uç)', IO_2: 'Tuş: kısa basış sonraki parça, uzun basış ses +', ADKEY_1: 'Dirençli tuş dizisi girişi 1 (ADC)', ADKEY_2: 'Dirençli tuş dizisi girişi 2', 'USB+': 'USB D+ (U disk)', 'USB−': 'USB D− (U disk)', BUSY: 'Meşgul çıkışı: çalarken LOW' },
    'Kart üstündeki ses çözücü işlemci (YX5200 / MH2024K) microSD karttaki dosyayı okur, sıkıştırılmış sesi çözüp DAC ile analog sinyale çevirir; sinyal hem DAC_L/DAC_R hat çıkışlarına hem de köprü bağlı 3 W yükseltece gider. Mikrodenetleyici 10 baytlık seri komutlarla (çal, durdur, ses, klasör) yönetir; modül de yanıt ve "parça bitti" bildirimleri gönderir.',
    ['Sesli uyarı, anons ve konuşan cihazlar', 'Kapı zili, oyuncak, müze rehberi', 'Arduino ile basit MP3 çalar'],
    ['RX ucuna 1 kΩ seri direnç koy: 5 V UART sinyali gürültü ve parazit sesine yol açar.', 'Hoparlörü SPK_1/SPK_2’ye bağla; uçlardan birini GND’ye bağlama (köprü çıkış).', 'Dosyaları kökte 0001.mp3, 0002.mp3 … ya da /mp3 klasöründe sıralı adlandır.'],
  ),
};

export const PRICES = { st7735: 170, ili9341: 260, nokia5110: 110, sh1106: 160, matrix1088: 30, fs90r: 90, n20enc: 220, nema17: 420, a4988: 50, drv8825: 75, bts7960: 230, drv8833: 45, l9110s: 35, dfplayer: 70 };

export const EN = {
  st7735: '1.8" color TFT display 128×160 (ST7735)',
  ili9341: '2.2" color TFT display 240×320 (ILI9341)',
  nokia5110: 'Nokia 5110 LCD 84×48 (PCD8544)',
  sh1106: '1.3" OLED display 128×64 (SH1106)',
  matrix1088: '8×8 LED matrix (1088AS, no driver)',
  fs90r: 'Continuous rotation servo (FS90R)',
  n20enc: 'N20 gear motor with encoder (6 V, 1:100)',
  nema17: 'NEMA17 stepper motor (17HS4401, 1.8°)',
  a4988: 'Stepper motor driver (A4988)',
  drv8825: 'Stepper motor driver (DRV8825)',
  bts7960: 'High-current H-bridge (BTS7960, IBT-2)',
  drv8833: 'Dual motor driver (DRV8833)',
  l9110s: 'Dual motor driver (L9110S)',
  dfplayer: 'MP3 player module (DFPlayer Mini)',
};

export const GLYPHS = { st7735: '🖼️', ili9341: '📺', nokia5110: '📟', sh1106: '🔲', matrix1088: '🔴', fs90r: '🔄', n20enc: '⚙️', nema17: '⚙️', a4988: '🎛️', drv8825: '🎛️', bts7960: '🛞', drv8833: '🛞', l9110s: '🛞', dfplayer: '🎵' };
