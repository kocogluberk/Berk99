// Seviye 13 — Lehim
// Havya kipiyle gerçek lehim tekniği: güvenlik ve ekipman, iyi eklem, hatalı eklemler, PCB kiti, sökme ve tamir.
import { first, lit, I, sketch, sym, preset, plot, ARROW_DEF } from './kit.js';
import { loadDesign } from '../pcb/place.js';
import { runDrc } from '../pcb/drc.js';
import { protoBench, placeKit, kitPad } from '../solder/bench.js';
import { solderPerfect, applyGrade, boardSummary, isSolderable, solderedLegs, occupants } from '../solder/board.js';
import { stepJoint, makeJoint, gradeJoint, runSequence, pump as pumpJoint, ALLOYS, BOARD_THERMAL, HEAT_LIMITS, FEED_RATE, AMBIENT, GOOD_SEQ, COLD_SEQ } from '../solder/joint.js';

/** Kaydedilmiş PCB tasarımı devreyle güncel ve DRC'si temiz mi */
function pcbClean(x) {
  if (!x.circuit.pcb?.tracks?.length) return false;
  const d = loadDesign(x.circuit, x.circuit.pcb);
  return !d.stale && runDrc(d).length === 0;
}

// ------------------------------------------------------------------ ortak kurulumlar (projeler ve görevler de kullanır)

/** Delikli pertinaks + n direnç (lehimsiz) */
export function perfResistors(n = 3) {
  const b = protoBench('perfboard', { size: '20x14' });
  const rows = ['C', 'F', 'I', 'L', 'N'];
  for (let i = 0; i < n; i++) {
    const r = rows[i % rows.length];
    const col = i < 5 ? 4 : 12;
    b.put('resistor', { resistance: [220, 470, 1000, 2200, 4700][i % 5] }, `${r}${col}`, `${r}${col + 4}`);
  }
  b.c.name = 'İlk eklemler';
  return b;
}

/** Şeritli pertinaksta pil + direnç + LED (lehimsiz). Pil + → A şeridi, R A3–E3, LED E8–G8, pil − → G şeridi */
export function stripLed({ resistance = 470, soldered = false } = {}) {
  const b = protoBench('stripboard', { size: '20x14' });
  const bat = b.c.addComponent('battery', { voltage: 5 }, { x: -8, z: 0 }, 1);
  b.put('resistor', { resistance }, 'A3', 'E3');
  b.put('led', { color: 'red' }, 'E8', 'G8');
  b.wire({ id: bat.id, t: 0 }, 'A1', 'red');
  b.wire({ id: bat.id, t: 1 }, 'G1', 'black');
  if (soldered) solderPerfect(b.c, b.bb);
  b.c.name = 'LED + direnç (şeritli pertinaks)';
  return b;
}
const H = (b, name) => b.hole(name).ref.t;

/** Arızalı kart: soğuk eklem (E8), LED'i kısa devre eden köprü (E10–F10–G10) */
export function faultyStrip() {
  const b = stripLed({ soldered: true });
  applyGrade(b.bb, H(b, 'E8'), 'cold');
  applyGrade(b.bb, H(b, 'E10'), 'bridge', H(b, 'F10'));
  applyGrade(b.bb, H(b, 'G10'), 'bridge', H(b, 'F10'));
  b.c.name = 'Arızalı kart: soğuk eklem ve köprü';
  return b;
}

/** Tamir kartı: kalkmış ped (G8, LED katodu) ve yanlış direnç (4,7 kΩ) */
export function repairStrip() {
  const b = stripLed({ resistance: 4700, soldered: true });
  applyGrade(b.bb, H(b, 'G8'), 'burnt');
  b.c.name = 'Tamir: kalkmış ped ve yanlış direnç';
  return b;
}

/** Arızalı kart (görev): soğuk eklem + köprü + kalkmış ped */
export function brokenBoard() {
  const b = faultyStrip();
  applyGrade(b.bb, H(b, 'A3'), 'burnt');
  b.c.name = 'Arızalı kart: tamir et';
  return b;
}

/** PCB kiti + parçaları yerinde + pil kablolu (lehimsiz) */
export function kitBoard(kit = 'led', voltage = 9) {
  const b = protoBench('pcbkit', { kit });
  const parts = placeKit(b);
  const bat = b.c.addComponent('battery', { voltage }, { x: b.bb.pos.x - 8, z: 0 }, 1);
  b.c.addWire({ id: bat.id, t: 0 }, kitPad(b, '+'), 0xdc2626);
  b.c.addWire({ id: bat.id, t: 1 }, kitPad(b, '−'), 0x18181b);
  b.c.name = { led: 'LED kiti (PCB)', flasher: '555 flaşör kiti (PCB)', switch: 'Transistörlü anahtar kiti (PCB)' }[kit];
  return { ...b, parts, bat, c: b.c, bb: b.bb };
}

// ------------------------------------------------------------------ kontrol yardımcıları

export const board = (x) => x.circuit.components.find(isSolderable);
export const summary = (x) => {
  const b = board(x);
  return b ? boardSummary(x.circuit, b) : { total: 0, good: 0, cold: 0, little: 0, much: 0, bridge: 0, burnt: 0, none: 0, harmlessBridge: 0, ok: 0, problems: 0 };
};
const jointAt = (x, name) => {
  const b = board(x);
  if (!b) return null;
  const i = x.circuit.terminalsOf(b).findIndex((t) => t.name === name);
  return b.props.joints?.[i] || null;
};
const connects = (j) => !!j && !j.lifted && ['good', 'little', 'much', 'bridge'].includes(j.q);
const harmfulBridges = (x) => {
  const s = summary(x);
  return s.bridge - s.harmlessBridge;
};
/** Dolu deliklerin hepsi bağlı mı (lehimsiz / soğuk / kalkmış yok) */
const allConnected = (x) => {
  const s = summary(x);
  const b = board(x);
  return !!b && occupants(x.circuit, b).size > 0 && s.cold + s.none + s.burnt === 0;
};

// ------------------------------------------------------------------ konu anlatımı: sayılar ve şekiller
// Anlatımdaki süre ve sıcaklıklar elle yazılmaz: lehim fiziği modelinden (solder/joint.js) hesaplanır.

const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const TIP = 330; // istasyonun varsayılan ayarı (°C)
const MELT_SN = ALLOYS.sn63.melt;
const MELT_SAC = ALLOYS.sac305.melt;
// joint.js içindeki (dışa aktarılmayan) sabitlerin kopyası; aşağıda modelle karşılaştırılarak doğrulanır
const TAU_LEG = 1.7; // bacağın ısınma zaman sabiti (s)
const FINE_F = 1.35; // ince uç: zaman sabiti çarpanı
const MOLTEN_K = 2.2; // erimiş lehim ısı aktarımını hızlandırır
const VOL = { little: 0.45, much: 1.7, bridge: 2.4 }; // lehim hacmi eşikleri (ideal ≈ 1 birim)
const WET_RATE = 1.6; // ıslatma hızı (1/s)
const WET_MIN = 0.6; // iyi eklem için gereken ıslatma
const FLUX_BURN = 0.3; // flux yanma hızı (1/s)
const OX_RATE = 0.22; // flux bitince oksitlenme hızı (1/s)
const OX_MAX = 0.6; // bu değerin üstü: soğuk (mat) eklem
const LIFT_T = 320; // ped ısı dozunun birikmeye başladığı sıcaklık (°C)
const LEG_T = 260; // parça ısı dozunun birikmeye başladığı bacak sıcaklığı (°C)
const PUMP_KEEP = 0.15; // pompa sonrası kalan lehim oranı
const PUMP_CLEAR = 0.2; // bu hacmin altı temiz sayılır
const WICK_RATE = 0.9; // fitilin emme hızı (birim/s)

/** Üstel ısınma: T(t) = T_uç − (T_uç − T_oda)·e^(−t/τ) → hedef sıcaklığa varış süresi */
const tReach = (tau, tip, target) => (tip > target ? tau * Math.log((tip - AMBIENT) / (tip - target)) : Infinity);
/** Bir eklemi koşul sağlanana dek modelle ısıt; geçen süre (s) */
function simUntil(ctx, pre, until, max = 120) {
  const j = Object.assign(makeJoint(true), pre);
  const dt = 0.005;
  for (let t = dt; t <= max; t += dt) {
    stepJoint(j, { tip: TIP, contact: true, board: 'perf', ...ctx }, dt);
    if (until(j)) return t;
  }
  return Infinity;
}
const simMelt = (ctx) => simUntil(ctx, {}, (j) => Math.min(j.Tp, j.Tl) >= ALLOYS[ctx.alloy || 'sn63'].melt);
/** Belirli bir ısıt / tel ver / beklet dizisinin verdiği eklem notu */
const gradeOf = (seq, ctx = {}, pre = {}) => gradeJoint(runSequence(Object.assign(makeJoint(true), pre), { tip: TIP, board: 'perf', ...ctx }, seq)).q;
const secs = (t) => (Number.isFinite(t) ? `${fmt(t, 1)} sn` : 'olmaz');

// ısıtma süreleri (yalnız temas, lehimsiz ped)
const H_PAD = tReach(BOARD_THERMAL.perf.tau, TIP, MELT_SN);
const H_LEG = tReach(TAU_LEG, TIP, MELT_SN);
const H_STRIP = tReach(BOARD_THERMAL.strip.tau, TIP, MELT_SN);
const H_PCB = tReach(BOARD_THERMAL.pcb.tau, TIP, MELT_SN);
const H_FINE = tReach(BOARD_THERMAL.perf.tau * FINE_F, TIP, MELT_SN);
const H_SAC = tReach(BOARD_THERMAL.perf.tau, TIP, MELT_SAC);
const TIP_SAC = 370;
const H_SAC_HOT = tReach(BOARD_THERMAL.perf.tau, TIP_SAC, MELT_SAC);
const TIP_LOW = 250;
const TIP_HIGH = 400;
const H_LOW = tReach(BOARD_THERMAL.perf.tau, TIP_LOW, MELT_SN);
const H_HIGH = tReach(BOARD_THERMAL.perf.tau, TIP_HIGH, MELT_SN);
// tel verme süreleri
const F_MIN = VOL.little / FEED_RATE;
const F_MAX = VOL.much / FEED_RATE;
const F_BRIDGE = VOL.bridge / FEED_RATE;
const F_GOOD = GOOD_SEQ[1][0];
const V_GOOD = F_GOOD * FEED_RATE;
const T_WET = WET_MIN / WET_RATE;
// hasar süreleri (lehimli, erimiş ekleme kesintisiz temas)
const WETJ = { v: 1, wet: 1 };
const liftTime = (tip, board) => simUntil({ tip, board }, WETJ, (j) => j.lifted);
const burnTime = (tip, board, lim) => simUntil({ tip, board }, WETJ, (j) => j.legDose > lim);
const DOSE_ROWS = [300, 330, 370, 400, 450].map((tip) => [`${tip} °C`, secs(tReach(BOARD_THERMAL.strip.tau, tip, MELT_SN)), secs(liftTime(tip, 'strip')), secs(burnTime(tip, 'strip', HEAT_LIMITS.led))]);
const LIFT_330 = liftTime(TIP, 'strip');
const LIFT_450 = liftTime(450, 'strip');
const LED_BURN_PCB = burnTime(TIP, 'pcb', HEAT_LIMITS.led);
// yeniden ısıtılan (flux'ı bitmiş) iyi eklemin matlaşma süresi
const REHEAT_COLD = simUntil({ board: 'strip' }, { v: 1, wet: 1, flux: 0 }, (j) => gradeJoint(j).q === 'cold');
// köprü ve sökme
const V_BRIDGE = 2.8; // arızalı karttaki köprünün hacmi (board.js applyGrade)
const WICK_UNBRIDGE = (V_BRIDGE - VOL.bridge) / WICK_RATE;
const WICK_IDEAL = (V_BRIDGE - VOL.much) / WICK_RATE;
const PUMP_ONE_MAX = PUMP_CLEAR / PUMP_KEEP;
const pumpCount = (v) => {
  const j = Object.assign(makeJoint(true), { v, wet: 1, Tp: TIP, Tl: TIP });
  let n = 0;
  while (j.v > 0 && n < 9) {
    pumpJoint(j);
    n++;
  }
  return n;
};
// LED devreleri
const VF = 1.9;
const V_STRIP = 5;
const R_OK = 470;
const R_WRONG = 4700;
const mA = (v, r) => ((v - VF) / r) * 1000;
const I_SHORT = (V_STRIP / R_OK) * 1000;
const I_STRIP = mA(V_STRIP, R_OK);
const I_WRONG = mA(V_STRIP, R_WRONG);
const I_WANT = 5; // mA
const R_MAX = (V_STRIP - VF) / (I_WANT / 1000);
const V_KIT = 9;
const R_EX = 1000;
const I_KIT_EX = mA(V_KIT, R_EX);
const P_KIT_EX = (I_KIT_EX / 1000) ** 2 * R_EX * 1000; // mW
const KIT_JOINTS = 6;
const T_JOINT_PCB = H_PCB + F_GOOD + GOOD_SEQ[2][0];
// PCB yolları: bakır özdirenci ve IPC-2221 (dış katman) akım kapasitesi
const RHO_CU = 1.72e-8; // Ω·m
const T_CU = 35e-6; // 1 oz bakır ≈ 35 µm
const W_SIG = 0.4;
const W_PWR = 0.8;
const CLEAR = 0.3;
const trackR = (wmm, lmm) => (RHO_CU * (lmm / 1000)) / ((wmm / 1000) * T_CU);
const ipcAmps = (wmm, dT = 10) => 0.048 * dT ** 0.44 * ((wmm / 0.0254) * (T_CU / 25.4e-6)) ** 0.725;
const L_TR = 50; // mm
const R_TR = trackR(W_SIG, L_TR);
const I_555 = 0.02;
const I_MOTOR = 1.5;
const PITCH = 2.54;
const PAD_IC = 1.6;
const GAP_IC = PITCH - PAD_IC;
const NEED_GAP = W_SIG + 2 * CLEAR;

// ---- şekiller
const SOL = 'style="fill:var(--muted);fill-opacity:.4"';
const HOT = 'style="fill:var(--warn);fill-opacity:.25"';
const CU = 'style="fill:var(--warn);fill-opacity:.18"';

/** Küçük eklem kesiti: kart, ped, bacak ve lehim biçimi */
function jointSec(x, kind, label, sub = '') {
  const y = 96;
  const lifted = kind === 'burnt';
  const py = lifted ? y - 9 : y;
  let s = `<rect x="${x - 50}" y="${y + 8}" width="100" height="12" class="sk-s"/>`;
  s += `<rect x="${x - 26}" y="${py}" width="22" height="8" class="sk-d"/><rect x="${x + 4}" y="${py}" width="22" height="8" class="sk-d"/>`;
  const shape = {
    good: `M${x - 26} ${y} Q${x - 8} ${y - 12} ${x - 2} ${y - 50} H${x + 2} Q${x + 8} ${y - 12} ${x + 26} ${y} Z`,
    little: `M${x - 9} ${y} Q${x - 3} ${y - 2} ${x - 2} ${y - 13} H${x + 2} Q${x + 3} ${y - 2} ${x + 9} ${y} Z`,
    much: `M${x - 24} ${y} C${x - 52} ${y - 58} ${x + 52} ${y - 58} ${x + 24} ${y} Z`,
    cold: `M${x - 13} ${y - 8} q-7 -12 3 -20 q8 -9 17 -1 q11 7 4 18 q-5 8 -12 6 q-7 1 -12 -3 Z`,
    burnt: `M${x - 26} ${py} Q${x - 8} ${py - 12} ${x - 2} ${py - 42} H${x + 2} Q${x + 8} ${py - 12} ${x + 26} ${py} Z`,
  }[kind];
  s += `<path d="${shape}" class="sk-s" ${SOL}/>`;
  s += `<path d="M${x} 22 V${y + 36}" class="sk-s"/>`;
  s += sym.text(x, 146, label, 'sk-t') + (sub ? sym.text(x, 159, sub, 'sk-al') : '');
  return s;
}

/** İyi eklem kesiti (büyük): içbükey (volkan) biçim */
const SOLDER_FIG = sketch(
  `<rect x="40" y="112" width="300" height="14" class="sk-s"/>
  <rect x="150" y="104" width="34" height="8" class="sk-d"/><rect x="196" y="104" width="34" height="8" class="sk-d"/>
  <path d="M150 104 Q178 90 187 38 H193 Q202 90 230 104 Z" class="sk-s" ${SOL}/>
  <path d="M190 14 V150" class="sk-s"/>
  ${sym.text(214, 22, 'bacak', 'sk-t')}
  ${sym.text(285, 100, 'ped (bakır)', 'sk-t')}
  ${sym.text(285, 140, 'kart', 'sk-t')}
  ${sym.text(108, 70, 'içbükey eklem', 'sk-t')}
  ${sym.text(108, 84, '(yanları çukur)', 'sk-t')}`,
  380,
  160,
);

/** İyi / az / fazla lehim */
const VOLUME_FIG = sketch(jointSec(70, 'good', 'iyi', `tel ≈ ${fmt(F_GOOD, 1)} sn`) + jointSec(190, 'little', 'az lehim', `tel < ${fmt(F_MIN, 1)} sn`) + jointSec(310, 'much', 'fazla lehim', `tel > ${fmt(F_MAX, 1)} sn`), 380, 168);

/** Soğuk eklem / köprü / kalkmış ped */
const FAULT_FIG = sketch(
  jointSec(62, 'cold', 'soğuk eklem', 'ıslatma yok') +
    // köprü: iki ped, iki bacak, tek damla
    `<rect x="124" y="104" width="132" height="12" class="sk-s"/>
    <rect x="138" y="96" width="14" height="8" class="sk-d"/><rect x="160" y="96" width="14" height="8" class="sk-d"/>
    <rect x="206" y="96" width="14" height="8" class="sk-d"/><rect x="228" y="96" width="14" height="8" class="sk-d"/>
    <path d="M138 96 C132 44 248 44 242 96 Z" class="sk-s" ${SOL}/>
    <path d="M156 22 V132 M224 22 V132" class="sk-s"/>
    ${sym.text(190, 146, 'köprü', 'sk-t')}${sym.text(190, 159, 'kısa devre', 'sk-al')}` +
    jointSec(318, 'burnt', 'kalkmış ped', 'iz koptu'),
  380,
  168,
);

/** Isıtma sırası: uç pede ve bacağa birlikte dayanır, tel karşıdan verilir */
const ORDER_FIG = sketch(
  `${ARROW_DEF}<rect x="60" y="120" width="260" height="14" class="sk-s"/>
  <rect x="150" y="112" width="34" height="8" class="sk-d"/><rect x="196" y="112" width="34" height="8" class="sk-d"/>
  <path d="M190 18 V158" class="sk-s"/>
  <path d="M194 110 L242 62 L258 78 Z" class="sk-a" ${HOT}/>
  <path d="M250 70 L316 22" class="sk-a" style="stroke-width:8"/>
  <path d="M184 108 L104 36" class="sk-s" style="stroke-width:3.5"/>
  ${sym.text(372, 96, 'havya ucu', 'sk-al', 'end')}
  ${sym.text(64, 30, 'lehim teli', 'sk-t', 'start')}
  ${sym.text(372, 152, '1: ucu pede VE bacağa daya', 'sk-al', 'end')}
  ${sym.text(8, 152, '2: teli karşıdan ver', 'sk-t', 'start')}
  ${sym.text(190, 172, '3: önce teli, sonra havyayı çek', 'sk-t')}`,
  380,
  180,
);

/** Islatma: oksitli yüzeyde top, temiz yüzeyde yayılan lehim + özlü tel kesiti */
const WET_FIG = sketch(
  `<circle cx="58" cy="70" r="30" class="sk-s" ${SOL}/><circle cx="58" cy="70" r="10" class="sk-s" ${HOT}/>
  ${sym.text(58, 122, 'tel kesiti:', 'sk-t')}${sym.text(58, 135, 'alaşım + flux özü', 'sk-t')}
  <path d="M122 104 H250" class="sk-s"/><path d="M122 100 H250" class="sk-a" style="stroke-dasharray:3 3"/>
  <circle cx="186" cy="76" r="24" class="sk-s" ${SOL}/>
  ${sym.text(186, 122, 'oksitli bakır:', 'sk-t')}${sym.text(186, 135, 'top olur, yapışmaz', 'sk-al')}
  <path d="M258 104 H366" class="sk-s"/>
  <path d="M266 104 Q312 74 358 104 Z" class="sk-s" ${SOL}/>
  ${sym.text(312, 122, 'temiz, sıcak bakır:', 'sk-t')}${sym.text(312, 135, 'yayılır, ıslatır', 'sk-al')}`,
  380,
  146,
);

const padT = (tip, tau) => (t) => tip - (tip - AMBIENT) * Math.exp(-t / tau);
/** Uç sıcaklığına göre pedin ısınması */
const TEMP_FIG = plot({
  series: [TIP_LOW, TIP, TIP_HIGH].map((tip) => ({ fn: padT(tip, BOARD_THERMAL.perf.tau), label: `uç ${tip} °C` })),
  x0: 0,
  x1: 6,
  y0: 0,
  y1: 550,
  xlabel: 'temas süresi (sn)',
  ylabel: 'ped sıcaklığı (°C)',
  hlines: [{ y: MELT_SN }, { y: MELT_SAC }],
  ticksY: [0, 100, MELT_SN, MELT_SAC, 300, 400, 500],
});

/** Doğru dizide ped ve bacak sıcaklığı (modelin kendi çıktısı) */
const SEQ_FIG = (() => {
  const j = makeJoint(true);
  const pad = [[0, AMBIENT]];
  const leg = [[0, AMBIENT]];
  let t = 0;
  const dt = 0.02;
  for (const [dur, s] of GOOD_SEQ)
    for (let k = 0; k < Math.round(dur / dt); k++) {
      stepJoint(j, { tip: TIP, board: 'perf', ...s }, dt);
      t += dt;
      pad.push([t, j.Tp]);
      leg.push([t, j.Tl]);
    }
  const a = GOOD_SEQ[0][0];
  const b = a + GOOD_SEQ[1][0];
  const c = b + GOOD_SEQ[2][0];
  return plot({
    series: [{ pts: pad, label: 'ped' }, { pts: leg, label: 'bacak' }],
    x0: 0,
    x1: 6.5,
    y0: 0,
    y1: 400,
    xlabel: 'süre (sn)',
    ylabel: 'sıcaklık (°C)',
    hlines: [{ y: MELT_SN }],
    vlines: [{ x: a, label: 'A' }, { x: b, label: 'B' }, { x: c, label: 'C' }],
    ticksY: [0, 100, MELT_SN, 300, 400],
  });
})();

/** Ped ısı dozu: 330 °C ve 450 °C uçla ped sıcaklığı, 320 °C eşiği */
const DOSE_FIG = plot({
  series: [{ fn: padT(TIP, BOARD_THERMAL.strip.tau), label: `uç ${TIP} °C` }, { fn: padT(450, BOARD_THERMAL.strip.tau), label: 'uç 450 °C' }],
  x0: 0,
  x1: 8,
  y0: 0,
  y1: 600,
  xlabel: 'temas süresi (sn)',
  ylabel: 'ped sıcaklığı (°C)',
  hlines: [{ y: LIFT_T }],
  ticksY: [0, 100, 200, LIFT_T, 400, 500, 600],
});

/** Şeritli pertinaks (A–G satırları, 1–12 sütunları) üstünde LED devresi; seçeneklerle arıza / tamir işaretleri */
const lbl = (x, y, s, cls = 'sk-t') => `<rect x="${x - s.length * 3.3 - 3}" y="${y - 10}" width="${s.length * 6.6 + 6}" height="14" rx="3" style="fill:var(--input-bg)"/>${sym.text(x, y, s, cls)}`;
function stripFig({ bridge = false, cold = false, lifted = false, jumper = false, rLabel = 'R' } = {}) {
  const X = (c) => 60 + (c - 1) * 24;
  const Y = (r) => 30 + r * 18;
  const rows = 'ABCDEFG';
  let s = '';
  for (let r = 0; r < rows.length; r++) {
    s += `<rect x="48" y="${Y(r) - 5}" width="288" height="10" rx="2" class="sk-s" ${CU} stroke-width="1"/>`;
    s += sym.text(350, Y(r) + 4, rows[r], 'sk-t');
    for (let c = 1; c <= 12; c++) s += `<circle cx="${X(c)}" cy="${Y(r)}" r="2" class="sk-d"/>`;
  }
  for (const c of [1, 3, 5, 8, 10, 12]) s += sym.text(X(c), 16, String(c), 'sk-t');
  // direnç A3–E3
  s += `<path d="M${X(3)} ${Y(0)} V${Y(4)}" class="sk-s" style="stroke-width:2.4"/><rect x="${X(3) - 6}" y="${Y(1) - 2}" width="12" height="40" rx="3" class="sk-s" style="fill:var(--input-bg)"/>`;
  s += lbl(X(3) + 36, Y(2) + 4, rLabel);
  // LED E8–G8
  s += `<path d="M${X(8)} ${Y(4)} V${Y(6)}" class="sk-s" style="stroke-width:2.4"/><circle cx="${X(8)}" cy="${Y(5)}" r="8" class="sk-s" style="fill:var(--input-bg)"/>`;
  s += lbl(X(8) + 25, Y(5) + 4, 'LED');
  // pil
  s += `<text x="16" y="${Y(0) + 4}" text-anchor="middle" class="sk-p">+</text><text x="16" y="${Y(6) + 4}" text-anchor="middle" class="sk-p">−</text>`;
  s += `<path d="M22 ${Y(0)} H${X(1)} M22 ${Y(6)} H${X(1)}" class="sk-w"/>`;
  if (bridge) {
    s += `<rect x="${X(10) - 8}" y="${Y(4) - 8}" width="16" height="52" rx="8" class="sk-s" ${SOL}/>`;
    s += sym.text(X(8) + 22, 156, 'köprü: E10–F10–G10', 'sk-al', 'start');
  }
  if (cold) {
    s += `<circle cx="${X(8)}" cy="${Y(4)}" r="6" class="sk-a"/>`;
    s += sym.text(X(8) + 10, 156, 'soğuk eklem: E8', 'sk-al', 'end');
  }
  if (lifted) {
    s += `<path d="M${X(8) - 6} ${Y(6) - 6} l12 12 m0 -12 l-12 12" class="sk-a" style="stroke-width:2.4"/>`;
    s += sym.text(X(8) - 4, 156, 'kalkmış ped: G8', 'sk-al', 'start');
  }
  if (jumper) {
    s += `<path d="M${X(8)} ${Y(5) + 12} Q${X(6.5)} ${Y(5) - 6} ${X(5)} ${Y(6)}" class="sk-w" style="stroke-width:2.4"/>`;
    s += sym.text(X(5) + 8, 156, 'jumper kablo → G5', 'sk-t', 'end');
  }
  return sketch(s, 380, 164);
}
const STRIP_FAULT_FIG = stripFig({ bridge: true, cold: true, rLabel: `${R_OK} Ω` });
const STRIP_REPAIR_FIG = stripFig({ lifted: true, jumper: true, rLabel: '4,7 kΩ' });

/** LED kitinin üstten görünüşü: beyaz baskı, pedler ve bakır izler */
const KIT_FIG = sketch(
  `<rect x="30" y="16" width="320" height="130" rx="8" class="sk-s"/>
  <path d="M62 112 V60 H104" class="sk-w"/><path d="M188 60 H250" class="sk-w"/><path d="M286 60 H318 V112" class="sk-w"/>
  <rect x="116" y="48" width="60" height="24" rx="3" class="sk-s"/><path d="M104 60 H116 M176 60 H188" class="sk-s"/>
  <circle cx="104" cy="60" r="5" class="sk-d"/><circle cx="188" cy="60" r="5" class="sk-d"/>
  ${sym.text(146, 42, 'R1', 'sk-t')}${sym.text(146, 64, `${R_OK} Ω`, 'sk-t')}
  <circle cx="268" cy="60" r="24" class="sk-s"/><path d="M288 47 V73" class="sk-s"/>
  <circle cx="250" cy="60" r="5" class="sk-d"/><circle cx="286" cy="60" r="5" class="sk-d"/>
  ${sym.text(268, 30, 'D1', 'sk-t')}<text x="234" y="52" text-anchor="middle" class="sk-p">+</text>
  <circle cx="62" cy="112" r="6" class="sk-d"/><circle cx="318" cy="112" r="6" class="sk-d"/>
  <text x="62" y="136" text-anchor="middle" class="sk-p">+</text><text x="318" y="136" text-anchor="middle" class="sk-p">−</text>
  ${sym.text(190, 136, 'LED-1', 'sk-t')}
  ${sym.text(190, 100, 'bakır iz (maskenin altında)', 'sk-al')}`,
  380,
  160,
);

/** PCB kesiti. via: iki katmanı bağlayan kaplamalı delik de çizilir */
function pcbSection(via = false) {
  let s = `<rect x="30" y="70" width="320" height="40" class="sk-s"/>`;
  if (!via) {
    // üst bakır iz + maske + beyaz baskı, sağda kaplamalı delikli ped ve lehimli bacak
    s += `<rect x="30" y="62" width="192" height="8" class="sk-d"/><rect x="30" y="56" width="176" height="6" class="sk-s" ${HOT}/>`;
    s += `<rect x="222" y="62" width="26" height="8" class="sk-d"/><rect x="262" y="62" width="26" height="8" class="sk-d"/><rect x="222" y="110" width="26" height="8" class="sk-d"/><rect x="262" y="110" width="26" height="8" class="sk-d"/>`;
    s += `<path d="M248 62 V118 M262 62 V118" class="sk-s" style="stroke-width:3"/>`;
    s += `<path d="M222 118 Q250 122 253 150 H257 Q260 122 288 118 Z" class="sk-s" ${SOL}/><path d="M255 24 V156" class="sk-s"/>`;
    s += sym.text(38, 50, 'lehim maskesi', 'sk-al', 'start') + sym.text(38, 36, 'R1 ← beyaz baskı', 'sk-t', 'start');
    s += sym.text(38, 85, '↑ bakır iz (maskenin altında)', 'sk-t', 'start') + sym.text(38, 102, 'FR4 taban (cam elyaf + epoksi)', 'sk-t', 'start');
    s += sym.text(264, 30, 'bacak', 'sk-t', 'start') + sym.text(232, 50, 'ped', 'sk-t') + sym.text(282, 142, 'lehim (alt yüz)', 'sk-t', 'start') + sym.text(214, 142, 'kaplamalı delik', 'sk-t', 'end');
    return sketch(s, 380, 164);
  }
  const top = 'style="fill:#ef4444;stroke:none"';
  const bot = 'style="fill:#3b82f6;stroke:none"';
  s += sym.text(344, 94, 'FR4 taban', 'sk-t', 'end');
  s += `<rect x="30" y="62" width="150" height="8" ${top}/><rect x="170" y="110" width="180" height="8" ${bot}/>`;
  s += `<rect x="150" y="62" width="14" height="8" ${top}/><rect x="176" y="62" width="14" height="8" ${top}/><rect x="150" y="110" width="14" height="8" ${bot}/>`;
  s += `<path d="M164 62 V118 M176 62 V118" class="sk-s" style="stroke-width:3"/>`;
  s += `<rect x="30" y="56" width="320" height="6" class="sk-s" ${HOT}/><rect x="30" y="118" width="320" height="6" class="sk-s" ${HOT}/>`;
  s += sym.text(80, 48, 'üst bakır (kırmızı)', 'sk-t') + sym.text(290, 140, 'alt bakır (mavi)', 'sk-t') + sym.text(170, 40, 'via', 'sk-al') + `<path d="M170 44 V58" class="sk-a"/>`;
  s += sym.text(290, 48, 'lehim maskesi', 'sk-al') + sym.text(80, 140, 'lehim maskesi', 'sk-al');
  s += sym.text(170, 156, `via: delik ${fmt(0.4, 1)} mm, bakır halka ${fmt(0.8, 1)} mm`, 'sk-t');
  return sketch(s, 380, 164);
}
const PCB_FIG = pcbSection(false);
const VIA_FIG = pcbSection(true);

/** Yol genişliği ve açıklık (üstten) */
const RULE_FIG = sketch(
  `${ARROW_DEF}<path d="M40 44 H340" style="stroke:#ef4444;stroke-width:16;fill:none;stroke-linecap:round"/>
  <path d="M40 92 H340" style="stroke:#ef4444;stroke-width:8;fill:none;stroke-linecap:round"/>
  <path d="M40 124 H250 L280 150 H340" style="stroke:#3b82f6;stroke-width:8;fill:none;stroke-linecap:round"/>
  ${sym.text(190, 28, `besleme yolu: ${fmt(W_PWR, 1)} mm`, 'sk-t')}
  ${sym.text(290, 78, `sinyal yolu: ${fmt(W_SIG, 1)} mm`, 'sk-t')}
  <path d="M96 53 V87" class="sk-a" marker-end="url(#ar)" marker-start="url(#ar)"/>
  ${sym.text(104, 74, `açıklık ≥ ${fmt(CLEAR, 1)} mm`, 'sk-al', 'start')}
  ${sym.text(190, 114, 'alt katman (mavi): üsttekiyle kısa devre olmaz', 'sk-t')}`,
  380,
  164,
);

// ------------------------------------------------------------------ dersler

export const L13 = [
  // ------------------------------------------------------------------ 13.1
  {
    id: 'l13-guvenlik',
    level: 13,
    title: '13.1 Havya, lehim ve güvenlik',
    tagline: 'Isı, alaşım ve flux',
    duration: '15 dk',
    parts: ['Delikli pertinaks', 'Direnç', 'Havya istasyonu'],
    goals: ['Havya istasyonunun parçalarını tanımak', 'Lehim alaşımlarının erime noktalarını bilmek', 'Güvenli çalışma kurallarını uygulamak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Breadboard’da kurduğun devre masada çalışır ama çantaya girince bir kablo yerinden çıkar. Televizyon kumandası, şarj aleti, Arduino kartı: hepsinde parçaları yerinde tutan ve akımı taşıyan şey **lehim eklemleridir**. Bir devreyi kalıcı yapmak istiyorsan lehim öğrenmek zorundasın.' },
      { box: 'life', text: 'Tek bir telefonun ana kartında binden fazla lehim eklemi vardır. Biri bile kötüyse telefon açılmaz ya da “arada bir” kapanır.' },
      { h: 'Lehim nedir?' },
      { p: '**Lehim**, iki metali (parça bacağı ve karttaki bakır **ped**) kendisinden daha düşük sıcaklıkta eriyen bir alaşımla birleştirmektir. Eriyen lehim iki yüzeyi de **ıslatır**, soğuyunca hem mekanik hem elektriksel bağlantı kurar.' },
      { p: '**Islatmak**, eriyik lehimin metal yüzeye yayılıp ona tutunması demektir. Lehim bir yapıştırıcı değildir: sıcak ve temiz bakırla temas ettiği ince tabakada bakırla karışır, yani gerçek bir metal bağı oluşur. Bakırın kendisi erimez (1085 °C’de erir), yalnız lehim erir.' },
      { p: 'Benzetme: temiz cama damlayan su yayılır, yağlı camda boncuk boncuk durur. Lehim de temiz bakırda yayılır, kirli (oksitli) bakırda top olur. Benzetmenin bozulduğu yer: su kuruyunca geriye bağ kalmaz, lehim donunca metal bağı kalır. Ayrıca su soğuk camı da ıslatır; lehim **soğuk metali ıslatmaz**.' },
      { fig: WET_FIG, caption: 'Solda: flux özlü lehim telinin kesiti. Ortada: oksitli ya da soğuk yüzeyde lehim top olur. Sağda: temiz ve sıcak yüzeyde yayılır.' },
      { h: 'Ekipman' },
      { list: ['**Havya istasyonu**: sıcaklığı ayarlanabilen uç (genelde 300–370 °C).', '**Lehim teli**: içinde **flux** (reçine) bulunan ince alaşım tel.', '**Pompa ve fitil**: sökmek için.', '**Yan keski**, pense, büyüteç, duman emici.', '**Islak sünger ya da pirinç tel yumağı**: ucu silmek için. Temiz uç parlak görünür ve ısıyı iyi aktarır.'] },
      { h: 'Alaşım ve sıcaklık seçimi' },
      { table: { head: ['Alaşım', 'Erime', 'Önerilen uç'], rows: [['Sn63Pb37 (kurşunlu)', `${MELT_SN} °C`, '300–330 °C'], ['SAC305 (kurşunsuz)', `${MELT_SAC} °C`, '340–370 °C']] } },
      { p: 'Sn63Pb37, %63 kalay ve %37 kurşundur. **Ötektik** bir alaşımdır: hamurumsu bir ara hâl olmadan tek sıcaklıkta erir ve donar. SAC305 kalay, gümüş ve bakırdan oluşur; kurşun içermez ama daha yüksek sıcaklık ister.' },
      { p: `Uç neden erime noktasından 120–150 °C daha sıcak ayarlanır? Çünkü ısı uçtan pede **akarak** geçer ve ped ucun sıcaklığına ancak yavaş yavaş yaklaşır. Uç ile erime noktası arasındaki fark küçükse ped o çizgiye çok geç varır. Fark çok büyükse bu kez kart ve parça zarar görür.` },
      { fig: TEMP_FIG, caption: `Pertinaks pedinin üç farklı uç sıcaklığında ısınması (simülatörün modeli). Kesikli çizgiler erime noktaları: ${MELT_SN} °C (Sn63Pb37) ve ${MELT_SAC} °C (SAC305).` },
      { table: { head: ['Uç ayarı', `Sn63Pb37 (${MELT_SN} °C)`, `SAC305 (${MELT_SAC} °C)`], rows: [TIP_LOW, TIP, TIP_SAC, TIP_HIGH].map((tip) => [`${tip} °C`, secs(tReach(BOARD_THERMAL.perf.tau, tip, MELT_SN)), secs(tReach(BOARD_THERMAL.perf.tau, tip, MELT_SAC))]) } },
      { p: 'Tablo, pertinaks pedinin erime sıcaklığına varması için gereken temas süresini gösterir. Sıcaklığı artırmak süreyi kısaltır ama kazanç giderek azalır; bedeli ise ped ve parça hasarıdır (13.5’te göreceksin).' },
      { h: 'Flux ne işe yarar?' },
      { p: 'Bakır havayla temas edince ince bir **oksit** tabakası oluşur; lehim oksite yapışmaz. Flux ısınınca oksidi çözer ve lehimin akmasını sağlar. Isıtırken çıkan beyaz duman flux’tır: **solunmamalıdır**.' },
      { p: `Flux sınırlıdır: sıcakta yanıp tükenir. Bu yüzden lehim önce uca eritilip sonra ekleme “taşınmaz”; tel doğrudan ısınmış ekleme verilir ki flux işini orada yapsın.` },
      { h: 'Güvenlik' },
      { box: 'warn', text: 'Uç 300 °C’nin üstündedir: havyayı yalnız sapından tut, kullanmadığında **standına** koy. Gözlük tak, odayı havalandır, kurşunlu lehimden sonra ellerini yıka.' },
      { list: ['**Gözlük**: fazla lehim silkelenirken ya da bacak kesilirken sıçrayabilir.', '**Duman**: yüzünü eklemin tam üstünde tutma; pencere aç ya da duman emici kullan.', '**Kurşun**: kurşunlu lehimle çalışırken yiyip içme, iş bitince ellerini sabunla yıka.', '**Yanık**: yanan yeri hemen en az 10 dakika soğuk akan suyun altında tut.', '**Kablo**: havyanın kendi kablosu uca değerse erir; kabloyu masanın arkasından geçir.'] },
      { h: 'Simülatör neyi modeller?' },
      { box: 'tip', text: 'Simülasyonda sol raydaki **Havya** aracını seç (kısayol **5**). Lehim istasyonu kartında sıcaklığı ayarla; uç birkaç saniyede ısınır.' },
      { list: [`Uç sıcaklığı 200–450 °C arasında ayarlanır; varsayılan ${TIP} °C.`, 'Ped ve bacak ayrı ayrı ısınır; istasyon kartındaki iki çubuk bunları, çubuklardaki çizgi de erime noktasını gösterir.', 'Uç erime noktasının altındaysa tel hiç erimez.', 'Gerçek havya 20–60 sn’de ısınır; simülatörde bu süre birkaç saniyeye kısaltılmıştır.', 'Yanık, duman ve kurşun gibi sağlık riskleri **modellenmez**: onları yalnız gerçek masada yaşarsın, o yüzden kuralları şimdiden alışkanlık yap.', 'Ucun kirlenmesi ve kalaylanması da modellenmez; simülatörde uç hep temizdir.'] },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Kaç saniye ısıtmalıyım?',
          q: `Uç ${TIP} °C, lehim Sn63Pb37. Grafikten ve tablodan yararlanarak pertinaks pedine teli kaçıncı saniyeden sonra vermen gerektiğini bul.`,
          given: [`Uç = ${TIP} °C`, `Erime = ${MELT_SN} °C`],
          steps: [`Tablonun ${TIP} °C satırına bak: ped erime noktasına ${secs(H_PAD)}’de varır.`, `İnce bacak daha çabuk ısınır (yaklaşık ${secs(H_LEG)}), ama lehim **ikisini de** ıslatmalıdır; yavaş olan pedi beklersin.`, 'Küçük bir güvenlik payı ekle: yaklaşık 2 sn ısıt, sonra tel ver.'],
          result: `Ped ${secs(H_PAD)}’de erime çizgisini geçer; pratikte “1–2 sn ısıt” kuralı buradan gelir.`,
          verify: [simMelt({}), H_PAD, 0.02],
        },
      },
      {
        example: {
          title: 'Örnek 2: Kurşunsuz lehime geçiş',
          q: `Alaşımı SAC305 yaptın ama ucu ${TIP} °C’de bıraktın. Ne değişir, ucu kaça ayarlamalısın?`,
          given: [`SAC305 erime = ${MELT_SAC} °C`, `Uç = ${TIP} °C`],
          steps: [`Erime çizgisi ${MELT_SAC - MELT_SN} °C yukarı çıktı; uç ile erime arasındaki fark ${TIP - MELT_SN} °C’den ${TIP - MELT_SAC} °C’ye düştü.`, `Tabloya göre ped artık ${secs(H_SAC)}’de eriyor (kurşunluda ${secs(H_PAD)} idi).`, `Ucu ${TIP_SAC} °C yaparsan süre ${secs(H_SAC_HOT)}’ye iner.`],
          result: `SAC305 için ucu 340–370 °C aralığına al; ${TIP} °C’de de olur ama her eklem daha uzun sürer ve acele edersen soğuk eklem çıkar.`,
          verify: [simMelt({ alloy: 'sac305', tip: TIP_SAC }), H_SAC_HOT, 0.02],
        },
      },
      {
        example: {
          title: 'Örnek 3: Sıcaklığı düşük tutmak daha mı güvenli?',
          q: 'Bir arkadaşın “kartı yakmamak için” ucu 200 °C’ye ayarlıyor ve Sn63Pb37 ile lehim yapmaya çalışıyor. Bu iyi bir fikir mi?',
          steps: [`200 °C, ${MELT_SN} °C’nin yalnız ${200 - MELT_SN} °C üstünde.`, `Ped ucun sıcaklığına yavaşlayarak yaklaşır; ${MELT_SN} °C’ye varması ${secs(tReach(BOARD_THERMAL.perf.tau, 200, MELT_SN))} sürer.`, 'Bu kadar uzun temas parçayı daha çok ısıtır; sabırsızlanıp teli erken verirsen de soğuk eklem olur.'],
          result: `Hayır. Düşük sıcaklık + uzun süre, doğru sıcaklık + kısa süreden daha zararlıdır. ${TIP} °C civarında kısa ve kararlı çalış.`,
        },
      },
      { box: 'mistake', title: 'Sonuna kadar açmak', text: 'Ucu 450 °C’ye çekmek işi hızlandırmaz, yalnız hata payını yok eder: flux anında yanar, ped birkaç saniyede karttan kalkar, uç da çabuk kararır.' },
      { box: 'mistake', title: 'Lehimi uçla taşımak', text: 'Teli önce uca eritip sonra ekleme götürürsen flux yolda yanıp biter. Lehim pede ulaştığında oksidi çözecek bir şey kalmaz.' },
      { recap: ['Lehim bir yapıştırıcı değildir: eriyik alaşım sıcak ve temiz metali ıslatır, donunca metal bağı kalır.', `Sn63Pb37 ${MELT_SN} °C’de, SAC305 ${MELT_SAC} °C’de erir; uç bunun 120–150 °C üstüne ayarlanır.`, 'Ped ucun sıcaklığına yavaş yavaş yaklaşır: önce 1–2 sn ısıtılır, sonra tel verilir.', 'Flux oksidi çözer, sıcakta tükenir; dumanı solunmaz.', 'Havya standında durur, gözlük takılır, oda havalandırılır, iş bitince eller yıkanır.'] },
      {
        check: [
          { q: 'Lehim yaparken bakır ped erir mi?', a: 'Hayır. Bakır 1085 °C’de erir; yalnız lehim erir ve bakırı ıslatır.' },
          { q: 'Ötektik alaşım ne demektir?', a: 'Tek bir sıcaklıkta eriyip donan alaşım. Sn63Pb37 hamurumsu ara hâl göstermeden 183 °C’de erir.' },
          { q: 'Aynı uç sıcaklığında SAC305 ile eklem neden daha uzun sürer?', a: 'Erime noktası daha yüksek olduğu için uç ile erime arasındaki fark küçülür; ped o sıcaklığa daha geç varır.' },
          { q: 'Flux bittikten sonra eklemi ısıtmaya devam edersen ne olur?', a: 'Sıcak lehim oksitlenir; yüzeyi matlaşır ve tutunması bozulur. Çözüm: flux ya da biraz taze tel.' },
          { q: 'Simülatörde hangi riskler yoktur ama gerçekte vardır?', a: 'Yanık, duman, kurşun ve kirlenen uç. Bunlar modellenmez; kuralları gerçek masa için öğrenirsin.' },
        ],
      },
    ],
    setup: () => perfResistors(1).c,
    setupText: 'Delikli pertinaksa bir direnç takılı, henüz lehimlenmedi.',
    steps: [
      { kind: 'predict', text: 'Kurşunlu **Sn63Pb37** lehim kaç °C’de erir?', options: ['120 °C', '183 °C', '217 °C', '330 °C'], answer: 1, why: 'Sn63Pb37 ötektik alaşımdır: 183 °C’de bir anda erir/donar. Kurşunsuz SAC305 217 °C’de erir.' },
      { kind: 'observe', text: '**Havya** aracını seç; istasyon kartındaki uç sıcaklığının ayara (330 °C) yükselmesini izle.', why: 'Gerçek havya da açıldıktan sonra 20–60 sn’de ısınır. Soğuk uçla lehim yapılamaz.' },
      { text: 'Direncin bir bacağına havyayı **basılı tut** (1–2 sn), sonra **Tel ver** ile (bilgisayarda S tuşu da olur) kısa süre tel ver, önce teli sonra havyayı çek: ilk **iyi eklem**.', hint: 'Pede ve bacağa birlikte dokun. Isıtma çubukları erime çizgisini geçince tel ver.', check: (x) => summary(x).good >= 1, why: 'Ped ve bacak erime noktasını geçtiği için lehim ikisini de ıslattı.' },
      { kind: 'predict', text: 'Isıtırken yükselen beyaz duman nedir?', options: ['Buharlaşan lehim', 'Yanan flux', 'Kartın erimesi', 'Su buharı'], answer: 1, why: 'Teldeki reçine (flux) yanarak oksidi temizler; dumanı solunmamalıdır.' },
    ],
    quiz: [
      { q: 'Lehim neden oksitli bakıra yapışmaz?', options: ['Bakır çok soğuktur', 'Oksit tabakası ıslanmayı engeller', 'Bakır manyetiktir', 'Lehim iletken değildir'], answer: 1, explain: 'Flux oksidi çözerek ıslatmayı mümkün kılar.' },
      { q: 'Havya kullanılmadığında nereye konur?', options: ['Masaya', 'Standına', 'Karta', 'Çekmeceye'], answer: 1, explain: 'Sıcak uç masayı, kabloları ve eli yakar.' },
    ],
    summary: ['Lehim, iki metali daha düşük sıcaklıkta eriyen alaşımla birleştirir.', 'Sn63Pb37 183 °C, SAC305 217 °C’de erir; uç 300–370 °C.', 'Flux oksidi çözer; dumanı solunmaz.'],
    further: 'İstasyonda alaşımı SAC305’e çevir: aynı 330 °C uçla eklemlerin ne kadar yavaş oluştuğunu karşılaştır.',
  },

  // ------------------------------------------------------------------ 13.2
  {
    id: 'l13-eklem',
    level: 13,
    title: '13.2 İyi bir eklem: ısıt → tel ver → çek',
    tagline: 'Volkan biçimli parlak eklem',
    duration: '20 dk',
    parts: ['Delikli pertinaks', '3 direnç'],
    goals: ['Doğru lehim sırasını uygulamak', 'İyi eklemi görünüşünden tanımak', 'Az / fazla lehimden kaçınmak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Küçük bir kitte bile onlarca eklem vardır ve devre, **en kötü eklemi kadar** güvenilirdir. İyi eklem şans işi değildir: her seferinde aynı dört hareketi aynı sırayla yaparsan her seferinde aynı sonucu alırsın. Bu derste o sırayı ve arkasındaki nedeni öğreneceksin.' },
      { h: 'Önce ısı, sonra lehim' },
      { p: 'İyi bir eklem için **önce ısı, sonra lehim**: havya ucu pede ve bacağa birlikte dayanır, ikisi de ısınınca tel **eklem ile uç arasına** verilir.' },
      { p: 'Nedeni basit: lehim yalnız erime sıcaklığının üstündeki metali ıslatır. Ped sıcak, bacak soğuksa lehim pede yapışır ama bacağın çevresinde boşluk kalır. Tersi de olur. O yüzden uç **ikisine birden** değmelidir.' },
      { fig: ORDER_FIG, caption: 'Uç pedle bacağın birleştiği köşeye dayanır; tel karşı taraftan, ısınmış ekleme verilir.' },
      { steps: ['Havyayı ped + bacağa daya (1–2 sn).', 'Teli eklem ile uç arasına ver (≈1 sn).', 'Önce teli çek.', 'Havyayı yarım saniye kadar daha tut, sonra çek; eklemi soğurken oynatma.'] },
      { h: 'Ped ile bacak aynı hızda ısınmaz' },
      { p: `İnce bacak çabuk ısınır, karta yapışık bakır ped ise ısıyı karta kaçırdığı için geride kalır. Simülatörün modelinde ${TIP} °C uçla bacak erime çizgisini ${secs(H_LEG)}’de, pertinaks pedi ${secs(H_PAD)}’de geçer. Eklemin sıcaklığı ikisinden **soğuk olanınki** sayılır; istasyon kartındaki iki çubuğun da çizgiyi geçmesini bekle.` },
      { fig: SEQ_FIG, caption: `Doğru dizide ped ve bacak sıcaklığı. A: tel verilmeye başlar (eğri dikleşir), B: tel çekilir, C: havya çekilir. Kesikli çizgi ${MELT_SN} °C.` },
      { p: `Grafikte A’dan sonra eğrilerin dikleştiğine dikkat et. Erimiş lehim, uç ile eklem arasındaki hava boşluğunu doldurup bir **ısı köprüsü** kurar; modelde ısı aktarımı yaklaşık ${fmt(MOLTEN_K, 1)} kat hızlanır. Teli uç ile eklemin arasına vermenin sebebi budur.` },
      { table: { head: ['Kart', 'Uç', 'Pedin erime çizgisine varışı'], rows: [['Delikli pertinaks', 'Keski (kalın)', secs(H_PAD)], ['Şeritli pertinaks', 'Keski (kalın)', secs(H_STRIP)], ['Baskı devre (FR4)', 'Keski (kalın)', secs(H_PCB)], ['Delikli pertinaks', 'Konik (ince)', secs(H_FINE)]] } },
      { p: 'Şerit ve geniş bakır alanlar ısıyı daha çok emer, ince uç ise daha az ısı taşır: ikisinde de biraz daha uzun beklersin.' },
      { h: 'Ne kadar tel?' },
      { p: `Simülatörde tel saniyede yaklaşık ${fmt(FEED_RATE, 1)} birim lehim verir; ideal eklem 1 birim dolayındadır. İstasyon kartındaki **Lehim** çubuğunda iki işaret vardır: alt işaret ${fmt(VOL.little)} birim, üst işaret ${fmt(VOL.much, 1)} birim. İstasyon hacmi yüzde olarak yazar: 1 birim = %100.` },
      { fig: VOLUME_FIG, caption: 'Soldan sağa: iyi (içbükey, pedi kaplar), az (ped açıkta kalır), fazla (top gibi şişkin).' },
      { table: { head: ['Tel süresi', 'Hacim', 'Sonuç'], rows: [[`< ${secs(F_MIN)}`, `< ${fmt(VOL.little)}`, 'Az lehim: bağlı ama zayıf'], [`${fmt(F_MIN, 1)}–${secs(F_MAX)}`, `${fmt(VOL.little)}–${fmt(VOL.much, 1)}`, 'İyi eklem'], [`> ${secs(F_MAX)}`, `> ${fmt(VOL.much, 1)}`, 'Fazla lehim: top'], [`> ${secs(F_BRIDGE)}`, `> ${fmt(VOL.bridge, 1)}`, 'Komşu pedde lehim varsa köprü']] } },
      { h: 'İyi eklem nasıl görünür?' },
      { p: '**Parlak**, pürüzsüz, **içbükey** (volkan/koni biçimli); pedi tamamen kaplar ve bacağı sarar. Top gibi şişkin eklem **fazla**, pedi örtmeyen ince halka **az** lehimdir.' },
      { fig: SOLDER_FIG, caption: 'İçbükey biçim, lehimin hem pede hem bacağa tutunup yayıldığının kanıtıdır. Şişkin bir top ise lehimin yüzeye tutunmadan kendi üstüne toplandığını düşündürür.' },
      { p: `Tel çekildikten sonra havyayı hemen kaldırma. Lehimin yayılıp tutunması zaman ister: modelde iyi bir ıslatma için erimiş lehimle en az ${secs(T_WET)} temas gerekir. Yarım saniye beklemek yeter; daha uzun beklersen flux tükenir.` },
      { box: 'life', text: 'Gerçekte lehim kartın **alt** yüzüne yapılır; simülasyonda kolaylık için pedler ve eklemler üst yüzde, bacakların dibinde gösterilir.' },
      { box: 'tip', text: 'İstasyon kartındaki **Lehim** çubuğunda iki işaret vardır: aralarında kalırsan hacim idealdir.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Tel süresinden hacme',
          q: `Pedi ısıttıktan sonra ${secs(F_GOOD)} boyunca tel verdin. Eklemde kaç birim lehim olur, sonuç hangi sınıfa girer?`,
          given: [`Tel hızı ≈ ${fmt(FEED_RATE, 1)} birim/sn`, `İdeal aralık: ${fmt(VOL.little)}–${fmt(VOL.much, 1)} birim`],
          steps: [`Hacim = hız × süre = ${fmt(FEED_RATE, 1)} × ${fmt(F_GOOD, 1)} ≈ ${fmt(V_GOOD)} birim.`, `${fmt(V_GOOD)}, ${fmt(VOL.little)} ile ${fmt(VOL.much, 1)} arasında: çubuktaki iki işaretin ortasındasın.`],
          result: `Yaklaşık ${fmt(V_GOOD)} birim: iyi eklem. “Yaklaşık 1 sn tel” kuralı buradan gelir.`,
          verify: [gradeOf(GOOD_SEQ) === 'good' ? V_GOOD : 0, 0.99, 0.01],
        },
      },
      {
        example: {
          title: 'Örnek 2: Bu eklemde hata ne?',
          q: `Aceleyle havyayı dokundurup hemen, ${secs(COLD_SEQ[0][0])} boyunca tel verdin ve çektin. Eklem mat bir topak gibi duruyor. Ne oldu, nasıl düzeltirsin?`,
          steps: [`${secs(COLD_SEQ[0][0])} içinde ped erime çizgisine varamaz (gereken: ${secs(H_PAD)}).`, 'Tel sıcak uçta eridi ama soğuk pede değince dondu: lehim var, ıslatma yok.', 'Sonuç **soğuk eklem**: görünüşte bağlı, elektriksel olarak açık devre.', 'Düzeltme: eklemi 2 sn kadar yeniden ısıt, çok az taze tel ver (içindeki flux işe yarar), yarım saniye bekle ve çek.'],
          result: 'Soğuk eklem. Lehim eklemek değil, **ısı** eksikti: yeniden ısıtınca aynı lehim akıp tutunur.',
          verify: [gradeOf(COLD_SEQ) === 'cold' ? 1 : 0, 1, 0],
        },
      },
      {
        example: {
          title: 'Örnek 3: Tel elimden kaçtı',
          q: `Doğru ısıttın ama teli ${secs(2.5)} boyunca verdin. Yandaki pedde de lehim var. Ne beklersin?`,
          given: [`Köprü eşiği: ${fmt(VOL.bridge, 1)} birim`],
          steps: [`Hacim ≈ ${fmt(FEED_RATE, 1)} × 2,5 = ${fmt(FEED_RATE * 2.5)} birim.`, `Bu, ${fmt(VOL.bridge, 1)} birimlik eşiğin üstünde: lehim pedden taşar.`, 'Komşu pedde lehim olduğu için iki damla birleşir: **köprü**. Komşu boş olsaydı yalnız “fazla lehim” olurdu.', 'Düzeltme: fitil ile fazlayı çek (13.3).'],
          result: 'Lehim köprüsü. Teli süreyle değil gözle ver: ped kaplanıp koni oluştuğu anda çek.',
          verify: [FEED_RATE * 2.5 > VOL.bridge ? 1 : 0, 1, 0],
        },
      },
      { box: 'mistake', title: 'Teli havyanın ucuna vermek', text: 'Tel uca değince hemen erir ve işin bittiğini sanarsın. Oysa lehim ucun üstünde top olur, pede akmaz. Teli **ısınmış pede ve bacağa** değdir; onlar eritiyorsa sıcaklık yeterlidir.' },
      { box: 'mistake', title: 'Havyayı bastırmak', text: 'Daha çok bastırmak daha çok ısı vermez, yalnız pedi zorlar. Isıyı artıran şey temas **yüzeyi** ve araya giren biraz erimiş lehimdir.' },
      { box: 'note', title: 'Gerçek dünyayla fark', text: 'Gerçekte eklem donarken parça oynarsa lehim çatlak ve mat donar (bozulmuş eklem); simülatörde bu **modellenmez**. Bacakların lehimden sonra yan keskiyle kısaltılması ve ucun arada bir silinip kalaylanması da modelde yoktur.' },
      { recap: ['Sıra: ısıt → tel ver → teli çek → kısa bekle → havyayı çek.', 'Uç pede ve bacağa birlikte değer; eklem, ikisinden soğuk olan kadar sıcaktır.', `${TIP} °C uçla pertinaks pedi yaklaşık ${secs(H_PAD)}’de erime çizgisine varır; şerit, FR4 ve ince uç daha yavaştır.`, 'Erimiş lehim ısı köprüsü kurar: tel uç ile eklemin arasına verilir.', 'Yaklaşık 1 sn tel ideal hacmi verir; azı zayıf, fazlası top ya da köprü olur.', 'İyi eklem parlak ve içbükeydir, pedi kaplar, bacağı sarar.'] },
      {
        check: [
          { q: 'Uç yalnız bacağa değiyor, pede değmiyorsa ne olur?', a: 'Bacak ısınır, ped soğuk kalır. Lehim bacağa tutunur ama pedi ıslatmaz: bağlantı kurulmaz.' },
          { q: 'Teli neden uç ile eklemin arasına veririz?', a: 'İlk eriyen lehim uç ile eklem arasında ısı köprüsü kurar, ısı aktarımı hızlanır; flux da tam eklemde açığa çıkar.' },
          { q: 'Şeritli pertinakste ısıtma neden biraz daha uzun sürer?', a: 'Uzun bakır şerit ısıyı emip yayar; ped erime sıcaklığına daha geç ulaşır.' },
          { q: 'İnce (konik) ucu ne zaman seçersin, bedeli nedir?', a: 'Sık aralıklı pedlerde komşuya değmemek için. Daha az ısı taşıdığı için ısıtma süresi uzar.' },
          { q: 'Tel çekildikten sonra havyayı neden hemen kaldırmıyorsun?', a: 'Lehimin ped ve bacağa yayılıp tutunması için kısa bir süre erimiş kalması gerekir; yarım saniye yeter.' },
        ],
      },
    ],
    setup: () => perfResistors(3).c,
    setupText: 'Pertinaksta üç direnç (6 bacak) takılı; hepsini lehimleyeceksin.',
    steps: [
      { text: 'İki bacağı lehimle: **2 iyi eklem**.', check: (x) => summary(x).good >= 2, why: 'Ped ve bacak önce ısındı, lehim akıp ikisini de ıslattı.' },
      { kind: 'predict', text: 'Tel, havya ucuna **ped ısınmadan** verilirse ne olur?', options: ['İyi eklem', 'Soğuk eklem: lehim pede yapışmaz', 'Lehim köprüsü', 'Ped kalkar'], answer: 1, why: 'Lehim uçta erir ama soğuk pede/bacağa değince donar: ıslatma yok, bağlantı yok.' },
      { text: 'Altı bacağın hepsini lehimle; **soğuk, az ya da lehimsiz** eklem kalmasın.', hint: 'Kötü bir eklemi yeniden ısıtıp biraz tel vererek düzeltebilirsin.', check: (x) => summary(x).good + summary(x).much >= 6 && summary(x).cold + summary(x).none + summary(x).little === 0, why: 'Her bacak pedine sağlam bağlandı.' },
      { kind: 'observe', text: 'Eklemlerden birine yakından bak: parlak ve konik mi? İstasyon kartındaki **inceleme** ne diyor?', why: 'Görsel muayene, gerçek üretimde de ilk kalite kontrol adımıdır.' },
    ],
    quiz: [
      { q: 'Doğru lehim sırası hangisi?', options: ['Tel ver → ısıt', 'Isıt → tel ver → teli çek → havyayı çek', 'Havyayı çek → teli çek', 'Teli uca erit → pede sür'], answer: 1, explain: 'Önce ısı, sonra lehim; önce tel, sonra havya çekilir.' },
      { q: 'İyi eklemin biçimi?', options: ['Top', 'İçbükey koni (volkan)', 'Düz', 'Delikli'], answer: 1, explain: 'Islanmış lehim pede ve bacağa doğru içbükey yayılır.' },
    ],
    summary: ['Isıt → tel ver → teli çek → havyayı çek.', 'İyi eklem: parlak, içbükey, pedi kaplar.', 'Az lehim zayıf, fazla lehim şüphelidir.'],
    further: 'Uç tipini **Konik (ince)** yap: ince uç daha az ısı taşıdığı için ısıtma süresi uzar.',
  },

  // ------------------------------------------------------------------ 13.3
  {
    id: 'l13-hatalar',
    level: 13,
    title: '13.3 Hatalı eklemler: soğuk eklem ve köprü',
    tagline: 'Tanı, açıkla, düzelt',
    duration: '20 dk',
    parts: ['Şeritli pertinaks', 'LED', 'Direnç', 'Pil'],
    goals: ['Soğuk eklemi ve lehim köprüsünü tanımak', 'Hatanın devreye etkisini açıklamak', 'Yeniden ısıtma ve fitil ile düzeltmek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: '“Dün çalışıyordu, bugün çalışmıyor” ya da “karta dokununca düzeliyor” türü arızaların büyük kısmı parçadan değil **eklemden** kaynaklanır. Hatalı eklemi görüp tanıyabilirsen, bozuk sandığın birçok cihazı birkaç dakikada onarırsın.' },
      { h: 'Şeritli pertinaks' },
      { p: '**Şeritli pertinaksta** her satır bir bakır şerittir: aynı satırdaki delikler zaten bağlıdır. Bu kartta LED’in iki bacağı **E** ve **G** şeritlerinde.' },
      { fig: STRIP_FAULT_FIG, caption: `Dersin kartı (bir bölümü). Pil + A şeridine, ${R_OK} Ω direnç A3–E3’e, LED E8–G8’e, pil − G şeridine bağlı. Arızalar: E8’de soğuk eklem, 10. sütunda E–F–G şeritlerini birleştiren köprü.` },
      { p: 'Akımın yolu: pil + → A şeridi → direnç → E şeridi → LED → G şeridi → pil −. Bu yolun üstündeki **her eklem** bir halkadır; biri koparsa zincir kopar. Şeritler arası istenmeyen bir bağlantı ise akıma kestirme yol açar.' },
      { h: 'Hata türleri' },
      { table: { head: ['Hata', 'Görünüş', 'Etkisi', 'Düzeltme'], rows: [['Soğuk eklem', 'Mat, gri, topak', 'Bağlantı yok (açık devre)', 'Yeniden ısıt, gerekirse flux'], ['Köprü', 'İki pedi birleştiren damla', 'Kısa devre', 'Fitil + havya'], ['Fazla lehim', 'Top', 'Bağlı ama şüpheli', 'Fitille fazlayı al'], ['Az lehim', 'İnce halka', 'Zayıf', 'Biraz tel ekle'], ['Kalkmış ped', 'Bakır karttan ayrılmış', 'Bağlantı yok', 'Jumper kablo (13.5)']] } },
      { fig: FAULT_FIG, caption: 'Soldan sağa: soğuk eklem (lehim bacakta topak, pede tutunmamış), köprü (tek damla iki pedi birleştirmiş), kalkmış ped (bakır karttan ayrılmış).' },
      { h: 'Soğuk eklem neden olur?' },
      { p: 'Ped ya da bacak erime sıcaklığına çıkmadan tel verilirse lehim yalnız uçta erir, soğuk metale değince hemen donar. Yüzeyleri **ıslatmaz**: dışarıdan bağlı görünür ama akım geçmez. En sinsi arızadır.' },
      { p: `İkinci yol **oksitlenmedir**. Flux yanıp bittikten sonra eklemi ısıtmaya devam edersen sıcak lehim havayla tepkimeye girer, yüzeyi matlaşıp pürüzlenir. Modelde flux’ı kalmamış iyi bir eklem, erimiş hâlde yaklaşık ${secs(REHEAT_COLD)} tutulursa soğuk ekleme döner. Bu yüzden bir eklemi “daha iyi olsun” diye uzun uzun ısıtmak onu bozar.` },
      { box: 'note', title: 'Gerçek dünyayla fark', text: 'Gerçek soğuk eklem çoğu zaman **aralıklı** temas eder: kart ısınınca, sallanınca ya da bastırınca çalışır, sonra kesilir. Simülatör bunu sadeleştirir: soğuk eklem her zaman açık devredir, köprü de dirençsiz (0 Ω) bir bağlantıdır.' },
      { h: 'Köprü' },
      { p: 'Fazla lehim komşu pede taşarsa iki ayrı noktayı birleştirir. Bu kartta E–F–G şeritleri köprülenmiş: LED’in iki bacağı **kısa devre** oldu, akım LED yerine köprüden geçiyor.' },
      { p: `Modelde köprü iki koşul birlikte sağlanınca oluşur: eklemdeki lehim ${fmt(VOL.bridge, 1)} birimi aşar **ve** dört komşu delikten (sağ, sol, üst, alt) en az birinde lehim vardır. Yani köprü boşluğa değil, lehimli komşuya doğru kurulur.` },
      { p: 'Her köprü zararlı değildir. Aynı şeritteki iki komşu delik (örneğin E10 ile E11) zaten aynı bakırdadır; aralarındaki köprü devreyi değiştirmez. İstasyon bunu “aynı bakır yolda: zararsız ama gereksiz” diye bildirir. Farklı şeritleri (E10 ile F10) birleştiren köprü ise kısa devredir.' },
      { h: 'Düzeltme' },
      { box: 'tip', text: '**Fitil** aracını seç ve köprüye basılı tut: eriyen lehim bakır örgüye çekilir. Soğuk eklemi düzeltmek için **Havya** ile 2 sn ısıt, az tel ver.' },
      { steps: ['**Bul**: kart özetine ve eklemlerin görünüşüne bak; mat topak ve iki pedi birleştiren damla ara.', '**Açıkla**: hata akım yolunu kesiyor mu (açık devre), yoksa kestirme mi açıyor (kısa devre)?', '**Düzelt**: soğuk ekleme ısı + az taze tel; köprüye fitil.', '**Doğrula**: istasyon incelemesine bak, sonra devreyi çalıştır.'] },
      { p: `Fitil, ince bakır tellerden örülmüş bir şerittir; eriyik lehimi sünger gibi emer. Yalnız **erimiş** lehimi çeker: önce eklemin ısınmasını beklersin. Modelde fitil saniyede yaklaşık ${fmt(WICK_RATE, 1)} birim lehim alır.` },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Köprü varken akım nereden geçer?',
          q: `Pil ${V_STRIP} V, direnç ${R_OK} Ω. LED’in iki bacağı köprüyle kısa devre. Dirençten ve LED’den geçen akım ne kadar olur?`,
          given: [`V = ${V_STRIP} V`, `R = ${R_OK} Ω`, 'Köprü direnci ≈ 0 Ω'],
          steps: ['Köprü LED’e paraleldir ve direnci sıfıra yakındır: LED’in uçları arasındaki gerilim 0 V olur.', 'LED’in yanması için uçlarında yaklaşık 1,9 V olmalı; 0 V ile hiç akım geçirmez.', `Pilin tüm gerilimi dirence düşer: I = V / R = ${V_STRIP} / ${R_OK} ≈ ${fmt(I_SHORT, 1)} mA.`, 'Bu akımın tamamı köprüden geçer.'],
          result: `Dirençten ${fmt(I_SHORT, 1)} mA geçer, LED’den 0 mA. Direnç sayesinde pil zarar görmez ama LED karanlık kalır.`,
          verify: [I_SHORT, 10.64, 0.01],
        },
      },
      {
        example: {
          title: 'Örnek 2: Fitili ne kadar tutmalı?',
          q: `Köprüdeki eklemde yaklaşık ${fmt(V_BRIDGE, 1)} birim lehim var. Lehim eridikten sonra fitili kaç saniye tutarsan köprü kalkar, kaç saniyede hacim ideal aralığa iner?`,
          given: [`Fitil ≈ ${fmt(WICK_RATE, 1)} birim/sn`, `Köprü eşiği ${fmt(VOL.bridge, 1)} birim`, `İdeal üst sınır ${fmt(VOL.much, 1)} birim`],
          steps: [`Köprünün kalkması için atılacak lehim: ${fmt(V_BRIDGE, 1)} − ${fmt(VOL.bridge, 1)} = ${fmt(V_BRIDGE - VOL.bridge, 1)} birim → ${fmt(V_BRIDGE - VOL.bridge, 1)} / ${fmt(WICK_RATE, 1)} ≈ ${secs(WICK_UNBRIDGE)}.`, `İdeal aralığa inmek için: ${fmt(V_BRIDGE, 1)} − ${fmt(VOL.much, 1)} = ${fmt(V_BRIDGE - VOL.much, 1)} birim → ≈ ${secs(WICK_IDEAL)}.`, 'Bu süreler lehim eridikten sonra başlar; önce 1–2 sn ısınma payı vardır.'],
          result: `Erimeden sonra yaklaşık ${secs(WICK_UNBRIDGE)}’de köprü kopar, ${secs(WICK_IDEAL)} dolayında hacim ideale iner. Daha uzun tutarsan eklem lehimsiz kalır ve yeniden lehimlemen gerekir.`,
          verify: [WICK_IDEAL, 1.22, 0.01],
        },
      },
      {
        example: {
          title: 'Örnek 3: Hangi köprü zararlı?',
          q: 'Şeritli pertinakste iki köprü buldun: biri A3 ile A4 arasında, diğeri E3 ile F3 arasında. Hangisini mutlaka temizlemelisin?',
          steps: ['A3 ve A4 aynı satırda, yani aynı bakır şeritte: zaten bağlılar. Köprü yeni bir bağlantı kurmuyor.', 'E3 ve F3 farklı satırlarda: iki ayrı şeridi birleştiriyor. F şeridinde başka bir parça varsa devre değişir.', 'Aynı şeritte olsa bile şerit iki delik arasında **kesilmişse** köprü kesiği kapatır ve yine zararlı olur.'],
          result: 'E3–F3 köprüsü kısa devredir, fitille alınmalı. A3–A4 köprüsü zararsızdır ama kötü işçilik sayılır; fırsat varken onu da temizle.',
        },
      },
      { box: 'mistake', title: 'Soğuk eklemin üstüne lehim yığmak', text: 'Sorun lehim azlığı değil ısı eksikliğiydi. Isıtmadan lehim eklersen topak büyür, altındaki boşluk aynı kalır. Önce ısıt, lehim akınca dur.' },
      { box: 'mistake', title: 'Köprüyü havyayla “sıyırmaya” çalışmak', text: 'Ucu iki pedin arasından geçirmek bazen işe yarar ama çoğu zaman lehimi başka bir komşuya taşır. Fazla lehimi **karttan uzaklaştıran** araç fitil ya da pompadır.' },
      { recap: ['Soğuk eklem: lehim var, ıslatma yok; mat ve topak görünür, açık devredir.', 'Uzun süre ısıtılan eklemde flux biter, lehim oksitlenir ve eklem yine bozulur.', 'Köprü: fazla lehim lehimli komşu pede taşar; farklı bakırları birleştirirse kısa devredir.', 'Aynı şerit üzerindeki köprü elektriksel olarak zararsızdır.', 'Soğuk ekleme ısı ve az taze tel, köprüye fitil; her düzeltmeden sonra doğrula.'] },
      {
        check: [
          { q: 'Mat ve topak görünen bir eklem neden şüphelidir?', a: 'Parlak ve içbükey biçim ıslatmanın işaretidir. Mat topak, lehimin yüzeye tutunmadan donduğunu ya da oksitlendiğini gösterir.' },
          { q: 'Soğuk eklem akım yolunu nasıl etkiler, köprü nasıl etkiler?', a: 'Soğuk eklem yolu keser (açık devre). Köprü istenmeyen bir kestirme yol açar (kısa devre).' },
          { q: 'Komşu delik boşken çok fazla tel verirsen simülatörde ne olur?', a: 'Köprü oluşmaz, eklem “fazla lehim” olarak değerlendirilir. Köprü için komşuda da lehim bulunmalıdır.' },
          { q: 'Fitil soğuk ekleme bastırılırsa lehimi çeker mi?', a: 'Hayır. Fitil yalnız erimiş lehimi emer; önce eklemin erime sıcaklığına çıkması gerekir.' },
          { q: 'Bir eklemi çok uzun ısıtmanın iki sakıncası nedir?', a: 'Flux tükenince lehim oksitlenir (mat, soğuk eklem) ve ped ısıdan karttan kalkabilir.' },
        ],
      },
    ],
    setup: () => faultyStrip().c,
    setupText: 'LED devresi lehimlenmiş ama çalışmıyor: kartta bir soğuk eklem ve bir lehim köprüsü var.',
    steps: [
      { kind: 'observe', text: 'Simülasyonu çalıştır: LED yanmıyor. İstasyon kartındaki **kart özetinde** hangi hatalar var?', why: 'Özet: 1 soğuk eklem, 2 köprü. Önce arızayı bulmak, sonra düzeltmek.' },
      { text: '**Soğuk eklemi** (LED anodu, E8) yeniden ısıtarak düzelt.', hint: 'Havya ile E8’e 2 sn basılı tut, kısa tel ver. İstasyon incelemesi “İyi eklem” demeli.', check: (x) => summary(x).cold === 0 && connects(jointAt(x, 'E8')), why: 'Yeniden ısıtınca lehim ped ve bacağı ıslattı: bağlantı kuruldu.' },
      { text: '**Köprüyü** fitille temizle (E10 ve G10).', hint: 'Fitil aracını seç, E10’a basılı tut; lehim örgüye çekilince G10 için tekrarla.', check: (x) => harmfulBridges(x) === 0, why: 'E ve G şeritleri artık ayrı: LED’in uçları kısa devre değil.' },
      { text: 'LED yansın.', check: (x) => lit(x, first(x, 'led')), why: 'Akım + → A şeridi → direnç → E şeridi → LED → G şeridi → −.' },
      { kind: 'predict', text: 'Köprü varken LED neden yanmıyordu?', options: ['Pil bitti', 'Akım LED yerine köprüden geçti (kısa devre)', 'LED ters', 'Direnç yandı'], answer: 1, why: 'Köprünün direnci ~0 Ω: LED’in uçları arasında gerilim kalmaz.' },
    ],
    quiz: [
      { q: 'Soğuk eklem devrede neye yol açar?', options: ['Kısa devre', 'Açık devre (bağlantı yok)', 'Daha fazla akım', 'Hiçbir şey'], answer: 1, explain: 'Islanma olmadığı için metal temas yoktur.' },
      { q: 'Lehim köprüsü nasıl temizlenir?', options: ['Daha çok lehim ekle', 'Fitil + havya', 'Su', 'Zımpara'], answer: 1, explain: 'Bakır örgü kılcallıkla eriyik lehimi emer.' },
    ],
    summary: ['Soğuk eklem: mat, topak, açık devre.', 'Köprü: komşu pedler arasında kısa devre.', 'Yeniden ısıt + flux; köprüye fitil.'],
    further: 'Bilerek bir köprü yap (komşu iki pede bol tel ver) ve multimetreyle iki şerit arasını ölç.',
  },

  // ------------------------------------------------------------------ 13.4
  {
    id: 'l13-kit',
    level: 13,
    title: '13.4 İlk PCB kiti: LED + direnç',
    tagline: 'Baskı devreye lehimle, çalıştır',
    duration: '20 dk',
    parts: ['PCB kiti', 'LED', 'Direnç', '9 V pil'],
    goals: ['Beyaz baskıyı (silkscreen) okumak', 'Kablo uçlarını pede lehimlemek', 'Kiti tamamlayıp çalıştırmak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Pertinakste bağlantıları sen kurarsın: hangi bacak hangi şeride, hangi kablo nereye. Baskı devrede bu iş **önceden yapılmıştır**; sana yalnız parçayı doğru yere, doğru yönde takıp lehimlemek kalır. Satın aldığın her elektronik kit ve her ticari cihaz böyle üretilir.' },
      { h: 'PCB’nin yapısı' },
      { p: '**Baskı devre kartında (PCB)** bağlantılar hazır bakır izlerle yapılmıştır; yeşil **lehim maskesi** izleri örter, yalnız pedler açıktır. **Beyaz baskı** her parçanın yerini ve yönünü gösterir.' },
      { fig: PCB_FIG, caption: 'Bir PCB’nin kesiti. Bacak kaplamalı delikten geçer; lehim alt yüzdeki pede ve deliğin içine tutunur.' },
      { table: { head: ['Katman', 'Malzeme', 'Görevi'], rows: [['Taban', 'FR4: cam elyaf + epoksi', 'Taşıyıcı ve yalıtkan'], ['Bakır', 'Yaklaşık 35 µm folyo', 'İzler ve pedler: akımı taşır'], ['Lehim maskesi', 'Isıya dayanıklı lak (çoğu zaman yeşil)', 'İzleri korur, lehimin yayılmasını önler'], ['Beyaz baskı', 'Boya', 'Parça adı, yeri ve yönü']] } },
      { p: 'Maskenin lehim açısından önemi büyüktür: lehim maskeye **tutunmaz**. Bu yüzden PCB’de lehim pedin üstünde toplanır ve komşu ize taşması pertinakse göre daha zordur. FR4 ayrıca pertinakstan (kâğıt + reçine) daha sağlamdır; pedleri ısıya daha uzun dayanır.' },
      { h: 'Beyaz baskıyı okumak' },
      { list: ['**R1**: direnç, yönü yoktur.', '**D1**: LED, **+** işaretli delik anottur (uzun bacak).', '**+ / −**: besleme pedleri; pil kabloları buraya lehimlenir.'] },
      { fig: KIT_FIG, caption: `LED kitinin üstten görünüşü. Akım + pedinden R1’e, oradan D1’e ve − pedine tek bir yol izler: bu bir seri devredir.` },
      { table: { head: ['Harf', 'Parça', 'Yönlü mü?'], rows: [['R', 'Direnç', 'Hayır'], ['C', 'Kondansatör', 'Elektrolitikse evet: gövdedeki şerit − bacağı gösterir'], ['D', 'Diyot, LED', 'Evet: uzun bacak anot (+), gövdenin düz kenarı katot'], ['Q', 'Transistör', 'Evet: gövdenin düz yüzü baskıdaki şekle uyar'], ['U', 'Entegre', 'Evet: çentik ya da nokta 1 numaralı bacağı gösterir'], ['S', 'Düğme, anahtar', 'Çoğunlukla hayır']] } },
      { h: 'Parça yerleşim sırası' },
      { box: 'tip', text: 'Kit işlerinde alçak parçalar önce lehimlenir (dirençler), sonra yüksek olanlar (LED, kondansatör).' },
      { p: 'Nedeni gerçek masada ortaya çıkar: lehim alt yüze yapıldığı için kartı ters çevirirsin ve parçalar masaya dayanır. Önce yüksek bir parça takılıysa kart onun üstünde durur, alçak parçalar deliklerinden kayıp düşer ya da havada eğri kalır. Alçaktan yükseğe gidersen her parça lehimlenirken karta yapışık durur.' },
      { table: { head: ['Sıra', 'Parça', 'Yaklaşık yükseklik'], rows: [['1', 'Yatık direnç, diyot', '2–3 mm'], ['2', 'Entegre (ya da soketi)', '4–5 mm'], ['3', 'Transistör, düğme', '5–7 mm'], ['4', 'LED (5 mm)', '9 mm'], ['5', 'Elektrolitik kondansatör', '11 mm ve üstü'], ['6', 'Kablolar ve pil bağlantısı', 'En son']] } },
      { h: 'Kablo lehimlemek' },
      { p: 'Kablo ucu da bir bacak gibidir: pedi ve teli birlikte ısıt, lehim ver. Lehimsiz kablo ucu devreye **bağlı değildir**.' },
      { p: 'Simülatör bunu aynen uygular: karta takılı ama lehimlenmemiş bir bacak ya da kablo ucu **kopuk** sayılır, o noktadan akım geçmez. Gerçekte lehimsiz bacak deliğin kenarına değip arada bir temas edebilir; buna güvenilmez.' },
      { h: 'PCB’de ısı' },
      { p: `FR4 üzerindeki ped ${TIP} °C uçla yaklaşık ${secs(H_PCB)}’de erime çizgisine varır; pertinaksten biraz yavaş, şeritli karttan biraz hızlı. Bir eklemin tamamı (ısıt, tel ver, kısa bekle) ${secs(T_JOINT_PCB)} kadar sürer.` },
      { p: `Parçalar da ısıdan etkilenir. Modelde bacak ${LEG_T} °C’nin üstünde kaldıkça parça “ısı dozu” biriktirir; LED ve elektrolitik kondansatör en hassas olanlardır, transistör ve entegreler biraz daha dayanıklıdır, direnç için sınır yoktur. ${TIP} °C uçla bir LED bacağına kesintisiz yaklaşık ${secs(LED_BURN_PCB)} dayanırsan LED bozulur. Tek eklem bunun yarısı kadar sürdüğü için doğru teknikte sorun çıkmaz; aynı bacağı defalarca düzeltmeye kalkarsan çıkar.` },
      { box: 'life', text: 'Hobi kitleri lehimi öğrenmenin en iyi yoludur: izler hazır olduğundan hatalar yalnız eklemlerden gelir.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Kitin direnci neye göre seçilmiş?',
          q: `Aynı kitte R1 yerine ${R_EX / 1000} kΩ takılsaydı ${V_KIT} V pille LED akımı ve dirençte harcanan güç ne olurdu?`,
          given: [`V = ${V_KIT} V`, `R = ${R_EX} Ω`, `V_f ≈ ${fmt(VF, 1)} V`],
          steps: [`Dirence kalan gerilim: ${V_KIT} − ${fmt(VF, 1)} = ${fmt(V_KIT - VF, 1)} V.`, `Akım: I = ${fmt(V_KIT - VF, 1)} / ${R_EX} ≈ ${fmt(I_KIT_EX, 1)} mA.`, `Güç: P = I² · R ≈ ${fmt(P_KIT_EX, 0)} mW; çeyrek watt’lık (250 mW) direnç için çok rahat.`],
          result: `Yaklaşık ${fmt(I_KIT_EX, 1)} mA: LED yanar ama daha sönük. Direnç küçüldükçe akım ve parlaklık artar; uygulamadaki soruyu aynı yolla çözeceksin.`,
          verify: [I_KIT_EX, 7.1, 0.01],
        },
      },
      {
        example: {
          title: 'Örnek 2: 555 flaşör kitinde sıra',
          q: 'Kitten şu parçalar çıktı: üç direnç, bir 555 entegresi, bir LED, bir 10 µF elektrolitik kondansatör ve pil kabloları. Hangi sırayla takıp lehimlersin, hangilerinin yönüne bakarsın?',
          steps: ['En alçaklar önce: üç direnç. Yönleri yok; yalnız değerlerini beyaz baskıdaki R1, R2, R3 ile eşleştir.', 'Sonra 555: çentiği baskıdaki çentikle aynı yöne bakmalı, yoksa 1 numaralı bacak yanlış deliğe girer.', 'Ardından LED: uzun bacak + işaretli deliğe.', 'Sonra elektrolitik kondansatör: gövdedeki şerit − tarafa.', 'En son pil kabloları: kırmızı +, siyah −.'],
          result: 'Dirençler → 555 → LED → kondansatör → kablolar. Yönüne bakılacaklar: 555, LED ve elektrolitik kondansatör.',
        },
      },
      {
        example: {
          title: 'Örnek 3: Kit kaç saniyelik iş?',
          q: `LED kitinde R1 ve D1’in dört bacağı ile iki kablo ucu lehimlenecek. Uç ${TIP} °C. Havyanın eklemlere değdiği toplam süre yaklaşık ne kadardır?`,
          given: [`Eklem sayısı = ${KIT_JOINTS}`, `Isıtma ≈ ${secs(H_PCB)}`, `Tel ≈ ${secs(F_GOOD)}`, `Bekleme ≈ ${secs(GOOD_SEQ[2][0])}`],
          steps: [`Bir eklem: ${fmt(H_PCB, 1)} + ${fmt(F_GOOD, 1)} + ${fmt(GOOD_SEQ[2][0], 1)} ≈ ${secs(T_JOINT_PCB)}.`, `${KIT_JOINTS} eklem: ${KIT_JOINTS} × ${fmt(T_JOINT_PCB, 1)} ≈ ${secs(KIT_JOINTS * T_JOINT_PCB)}.`, `Her LED bacağı yaklaşık ${secs(T_JOINT_PCB)} ısınır; bu, LED’in dayanabildiği ${secs(LED_BURN_PCB)}’nin oldukça altındadır.`],
          result: `Yaklaşık ${fmt(KIT_JOINTS * T_JOINT_PCB, 0)} sn. İşin asıl süresi havyada değil hazırlıkta geçer: parçayı tanımak, yönünü doğrulamak, eklemi incelemek.`,
          verify: [KIT_JOINTS * T_JOINT_PCB, KIT_JOINTS * (H_PCB + 1.5), 0.001],
        },
      },
      { box: 'mistake', title: 'Yönü lehimden sonra kontrol etmek', text: 'Ters takılmış bir LED’i ya da entegreyi sökmek, takmaktan çok daha zordur ve pedi yıpratır. Yönü **havyayı almadan önce** beyaz baskıyla karşılaştır.' },
      { box: 'mistake', title: 'Bütün parçaları takıp sonra lehimlemek', text: 'Kartı çevirdiğin anda yarısı düşer. Aynı yükseklikteki birkaç parçayı tak, lehimle, sonra bir üst yüksekliğe geç.' },
      { box: 'note', title: 'Gerçek dünyayla fark', text: 'Simülatörde parçalar deliklerine takılı gelir ve eklemler üst yüzde gösterilir. Gerçekte bacakları bükersin, kartı ters çevirirsin, lehimden sonra fazla bacağı yan keskiyle kesersin: bunlar **modellenmez**. Kaplamalı deliğin içine lehimin dolması da ayrıca hesaplanmaz.' },
      { recap: ['PCB’de bağlantılar bakır izlerle hazırdır; maske izleri örter, beyaz baskı parçanın yerini ve yönünü söyler.', 'Lehim maskeye tutunmaz, yalnız açık pedlere tutunur.', 'Yönlü parçalar: LED, elektrolitik kondansatör, transistör, entegre.', 'Sıra alçaktan yükseğe: direnç → entegre → LED → kondansatör → kablolar.', 'Lehimlenmemiş bacak ya da kablo ucu bağlı sayılmaz.', 'LED gibi parçalar ısıya duyarlıdır: aynı bacağı defalarca uzun ısıtma.'] },
      {
        check: [
          { q: 'Lehim maskesi olmasaydı lehim yaparken ne zorlaşırdı?', a: 'Lehim açıktaki bakır izlere de yayılır, komşu izler arasında köprü kurmak çok kolaylaşırdı.' },
          { q: 'Elektrolitik kondansatörün gövdesindeki şerit neyi gösterir?', a: 'Eksi (−) bacağı. Baskıdaki + işaretinin karşı tarafına gelmelidir.' },
          { q: 'Neden dirençler LED’den önce lehimlenir?', a: 'Daha alçaktırlar. Kart ters çevrildiğinde masaya dayanıp yerlerinde kalırlar; LED önce takılsaydı havada kalırlardı.' },
          { q: 'Kablo pede değiyor ama lehimli değil. Simülatör bunu nasıl değerlendirir?', a: 'Kopuk sayar: lehimsiz uçtan akım geçmez.' },
          { q: 'Bir LED bacağını üç kez yeniden lehimledin ve LED bozuldu. Neden?', a: 'Her ısıtma bacak üzerinden LED’e ısı taşır; toplam süre parçanın dayanabildiği sınırı aştı.' },
        ],
      },
    ],
    setup: () => kitBoard('led').c,
    setupText: 'LED kiti: R1 ve D1 yerlerine takılı, pil kabloları + ve − pedlerine değiyor; hiçbir şey lehimli değil.',
    steps: [
      { text: 'Pil kablolarının uçlarını **+** ve **−** pedlerine lehimle.', check: (x) => {
        const b = board(x);
        if (!b) return false;
        const pads = x.circuit.wires.flatMap((w) => [w.a, w.b]).filter((e) => e.id === b.id);
        return pads.length >= 2 && pads.every((e) => connects(b.props.joints?.[e.t]));
      }, why: 'Kablo uçları artık pede bağlı.' },
      { text: 'R1 ve D1’in dört bacağını lehimle: LED yansın.', check: (x) => lit(x, first(x, 'led')) && allConnected(x), why: 'Akım + pedinden iz → R1 → iz → D1 → iz → − pedine akıyor.' },
      { kind: 'calc', text: 'LED akımı kaç mA? (9 V, 470 Ω, V_f ≈ 1,9 V)', unit: 'mA', answer: (9 - 1.9) / 470 * 1000, tol: 0.1, why: '(9 − 1,9) / 470 ≈ 15 mA.' },
      { kind: 'predict', text: 'D1 ters takılıp lehimlenseydi ne olurdu?', options: ['Yine yanardı', 'Yanmazdı: ters polarma', 'Yanardı ama sönük', 'Patlardı'], answer: 1, why: 'LED diyottur: ters yönde akım geçirmez. Söküp çevirmek gerekirdi.' },
    ],
    quiz: [
      { q: 'PCB’de yeşil tabaka nedir?', options: ['Bakır', 'Lehim maskesi', 'Flux', 'Boya'], answer: 1, explain: 'Maske izleri korur, lehimin yalnız pedlere tutunmasını sağlar.' },
      { q: 'Beyaz baskı neyi gösterir?', options: ['Akım yönünü', 'Parça yerini, adını ve yönünü', 'Gerilimi', 'Hiçbir şeyi'], answer: 1, explain: 'Silkscreen montaj kılavuzudur.' },
    ],
    summary: ['PCB: hazır izler, maske, beyaz baskı.', 'Kablo uçları da lehimlenir.', 'Yönlü parçalara (LED, elektrolitik) dikkat.'],
    further: 'Projeler → Lehim atölyesi → **555 flaşör kiti**: 18 eklemli daha büyük bir kit.',
  },

  // ------------------------------------------------------------------ 13.5
  {
    id: 'l13-sokme',
    level: 13,
    title: '13.5 Sökme ve tamir',
    tagline: 'Pompa, fitil ve jumper kablo',
    duration: '25 dk',
    parts: ['Şeritli pertinaks', 'LED', 'Direnç', 'Kablo'],
    goals: ['Lehimli parçayı pompa ya da fitille sökmek', 'Kalkmış pedi jumper kabloyla onarmak', 'Yanlış parçayı değiştirmek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Herkes yanlış parça takar, ters LED lehimler ya da bir kondansatörü değiştirmek zorunda kalır. Sökmeyi bilen biri hatasını beş dakikada düzeltir; bilmeyen parçayı zorla çeker ve kartı çöpe atar. Tamir edebilmek, lehim becerisinin ikinci yarısıdır.' },
      { h: 'Önce lehimi al' },
      { p: 'Lehimli bir parça çekilerek çıkarılamaz: önce **lehim alınmalıdır**.' },
      { list: ['**Pompa**: eklemi erit, pompanın ucunu daya, düğmeye bas: vakum eriyik lehimi çeker.', '**Fitil**: bakır örgüyü ekleme koy, üstüne havyayla bastır: lehim örgüye emilir.'] },
      { p: 'İkisi de yalnız **erimiş** lehimde işe yarar. Katı lehim ne emilir ne çekilir; bu yüzden her iki araçta da önce eklemi erime sıcaklığına çıkarırsın.' },
      { table: { head: ['Özellik', 'Pompa', 'Fitil'], rows: [['Nasıl çalışır', 'Yaylı piston vakum yapar', 'Bakır örgü lehimi emer'], ['Simülatörde', `Bir basışta lehimin yaklaşık %${fmt((1 - PUMP_KEEP) * 100, 0)}’ini çeker`, `Saniyede yaklaşık ${fmt(WICK_RATE, 1)} birim alır`], ['En iyi olduğu iş', 'Delikteki bol lehimi boşaltmak', 'Köprü, ince kalıntı, yüzey temizliği'], ['Dikkat', 'Lehim erimeden basarsan boşa gider', 'Uzun tutarsan ped aşırı ısınır']] } },
      { p: `Modelde pompadan sonra eklemde ${fmt(PUMP_CLEAR, 1)} birimden az lehim kaldıysa eklem temiz sayılır ve bacak serbest kalır. Bu, başlangıçta en çok ${fmt(PUMP_ONE_MAX)} birim lehim olan bir eklemin **tek basışta** boşalacağı anlamına gelir; daha dolu eklemlere ikinci kez basarsın.` },
      { h: 'Kalkmış ped' },
      { p: 'Ped uzun süre aşırı ısıtılırsa yapıştırıcısı bozulur ve bakır karttan **kalkar**; bacak artık izden kopuktur. Onarım: bacaktan, aynı bağlantıdaki başka bir noktaya **jumper kablo** çekip lehimlemek.' },
      { p: `Simülatör bunu bir **ısı dozu** ile hesaplar. Ped ${LIFT_T} °C’nin altındayken doz birikmez. Üstüne çıktığında, ne kadar sıcaksa o kadar hızlı birikir; doz sınırı aşınca ped kalkar. Önemli bir ayrıntı: doz soğuyunca **sıfırlanmaz**. Eşiğin üstünde geçen süreler toplanır: aynı pedi birkaç kez aşırı ısıtmak, bir kez uzun ısıtmakla aynı yere varır.` },
      { fig: DOSE_FIG, caption: `Şeritli pertinakste ped sıcaklığı. ${TIP} °C uçla ped, eşiği ancak ${secs(tReach(BOARD_THERMAL.strip.tau, TIP, LIFT_T))} sonra ve az bir farkla aşar; 450 °C uçla ${secs(tReach(BOARD_THERMAL.strip.tau, 450, LIFT_T))}’de aşar ve doz çok hızlı birikir. Kesikli çizgi: ${LIFT_T} °C hasar eşiği.` },
      { table: { head: ['Uç ayarı', 'Lehimin erimesi', 'Pedin kalkması', 'LED’in bozulması'], rows: DOSE_ROWS } },
      { p: 'Tablo, lehimli bir ekleme havyanın **kesintisiz** dayandığı durumu gösterir (şeritli pertinaks). “Olmaz” yazan yerde uç, ped hasar eşiğinin altında kaldığı için ped ne kadar beklersen bekle kalkmaz. Sıcaklık arttıkça erime süresi az kısalır, hasara kalan pay ise çok daralır.' },
      { box: 'warn', text: 'Pedi kaldırmamak için: sıcaklığı gereğinden yüksek tutma, bir eklemi 4–5 sn’den uzun ısıtma; olmazsa soğumasını bekleyip tekrar dene.' },
      { h: 'Jumper kabloyla onarım' },
      { fig: STRIP_REPAIR_FIG, caption: 'Dersin kartı. LED’in katot bacağının pedi (G8) kalkmış; bacak G şeridinden kopuk. Jumper kablo bacağı aynı şeritteki sağlam bir deliğe (G5) bağlar.' },
      { p: 'Kalkmış ped geri yapıştırılmaz. Onun yerine şunu sorarsın: “Bu bacak **nereye** bağlı olmalıydı?” Cevap bir şerit ya da bir izdir; o bakırın sağlam herhangi bir noktası işini görür. Kabloyu olabildiğince kısa tut ve iki ucunu da lehimle.' },
      { box: 'tip', text: 'Kablo aracıyla LED’in bacağına (metal uç) tıklayıp G şeridindeki boş bir deliğe (ör. G5) kablo çek, sonra G5’i lehimle.' },
      { h: 'Parça değiştirme sırası' },
      { steps: ['Devrenin gücünü kes.', 'Parçanın bütün eklemlerinden lehimi al (pompa ya da fitil).', 'Bacakların serbest kaldığını doğrula; zorlamadan çıkar.', 'Delikleri ve pedleri kontrol et: kalıntı varsa fitille temizle.', 'Yeni parçayı doğru değer ve yönde tak, lehimle, eklemleri incele.'] },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Pompaya kaç kez basmalı?',
          q: `Bir eklemde 1 birim (ideal), bir diğerinde 2 birim (fazla) lehim var. Her biri için pompaya kaç kez basman gerekir?`,
          given: [`Her basışta lehimin %${fmt(PUMP_KEEP * 100, 0)}’i kalır`, `${fmt(PUMP_CLEAR, 1)} birimin altı temiz sayılır`],
          steps: [`1 birim: 1 × ${fmt(PUMP_KEEP)} = ${fmt(PUMP_KEEP)} birim kalır. ${fmt(PUMP_KEEP)} < ${fmt(PUMP_CLEAR, 1)}: temiz.`, `2 birim: 2 × ${fmt(PUMP_KEEP)} = ${fmt(2 * PUMP_KEEP)} birim kalır. ${fmt(2 * PUMP_KEEP)} > ${fmt(PUMP_CLEAR, 1)}: hâlâ lehim var.`, `İkinci basış: ${fmt(2 * PUMP_KEEP)} × ${fmt(PUMP_KEEP)} ≈ ${fmt(2 * PUMP_KEEP * PUMP_KEEP, 3)} birim: temiz.`, 'Her basıştan önce lehimin yeniden erimiş olması gerekir.'],
          result: 'İdeal eklem tek basışta, fazla lehimli eklem iki basışta boşalır. Kalan ince tabakayı fitil alır.',
          verify: [pumpCount(1) + pumpCount(2), 3, 0],
        },
      },
      {
        example: {
          title: 'Örnek 2: “Daha sıcak, daha hızlı” mı?',
          q: `İnatçı bir eklemi sökmek için ucu ${TIP} °C’den 450 °C’ye çıkarmayı düşünüyorsun. Tabloya göre ne kazanır, ne kaybedersin?`,
          steps: [`Erime süresi: ${DOSE_ROWS[1][1]} yerine ${DOSE_ROWS[4][1]}. Kazanç bir saniyeden az.`, `Pedin kalkması: ${DOSE_ROWS[1][2]} yerine ${DOSE_ROWS[4][2]}. Hata payın yaklaşık ${fmt(LIFT_330 / LIFT_450, 0)} kat küçüldü.`, 'Sökme işi lehimlemeden uzun sürer: ısıt, pompala, yeniden ısıt, fitille. 450 °C’de bu toplam süre pedin dayanma süresini kolayca aşar.'],
          result: `Değmez. ${TIP}–350 °C’de kal; eklem erimiyorsa sıcaklığı değil **ısı aktarımını** artır: ucu temizle, ekleme biraz taze lehim ver, sonra pompala.`,
          verify: [LIFT_330 > 3 * LIFT_450 ? 1 : 0, 1, 0],
        },
      },
      {
        example: {
          title: 'Örnek 3: Yanlış direnç ne kadar yanlış?',
          q: `Kartta ${V_STRIP} V pil ve kırmızı LED var. Direnç ${fmt(R_WRONG / 1000, 1)} kΩ takılmış. LED akımı ne kadar? LED’den en az ${I_WANT} mA geçmesi için direnç en çok kaç ohm olmalı?`,
          given: [`V = ${V_STRIP} V`, `V_f ≈ ${fmt(VF, 1)} V`, `R = ${R_WRONG} Ω`],
          steps: [`Dirence kalan gerilim: ${V_STRIP} − ${fmt(VF, 1)} = ${fmt(V_STRIP - VF, 1)} V.`, `Şimdiki akım: ${fmt(V_STRIP - VF, 1)} / ${R_WRONG} ≈ ${fmt(I_WRONG)} mA. LED zor seçilecek kadar sönük.`, `${I_WANT} mA için: R = ${fmt(V_STRIP - VF, 1)} V / ${fmt(I_WANT / 1000, 3)} A = ${fmt(R_MAX, 0)} Ω.`, `Bunun altındaki standart değerlerden biri seçilir: 560 Ω ya da ${R_OK} Ω.`],
          result: `${fmt(R_WRONG / 1000, 1)} kΩ ile yalnız ${fmt(I_WRONG)} mA geçer. Direnç ${fmt(R_MAX, 0)} Ω’un altına inmeli; bu yüzden parça sökülüp küçük değerli olanla değiştirilir.`,
          verify: [R_MAX, 620, 0.001],
        },
      },
      { box: 'mistake', title: 'Parçayı çekerek sökmek', text: 'Lehim erimeden bacağı penseyle çekersen ped bacakla birlikte gelir. Bacak ancak **bütün** eklemleri temizlenince serbest kalır; direnmiyorsa çıkar, direniyorsa lehim kalmıştır.' },
      { box: 'mistake', title: 'Pompayı soğuk ekleme basmak', text: 'Pompa katı lehimi çekemez. Önce erit, ucu yaklaştır, sonra bas. Lehim az ve inatçıysa önce biraz taze tel ekle: hem ısıyı taşır hem flux getirir.' },
      { box: 'note', title: 'Gerçek dünyayla fark', text: 'Simülatörde lehimli parça yerinden oynatılamaz; eklemleri temizlenince serbest kalır ve dersteki direncin değerini doğrudan değiştirirsin. Gerçekte parçayı fiziksel olarak çıkarıp yenisini takarsın. Pompanın geri tepmesi, fitilin ele ısı iletmesi ve ince izlerin kopması **modellenmez**.' },
      { recap: ['Lehimli parça çekilmez: önce lehim pompa ya da fitille alınır.', 'Pompa da fitil de yalnız erimiş lehimde çalışır.', `Ped ${LIFT_T} °C’nin üstünde ısı dozu biriktirir; doz soğuyunca sıfırlanmaz ve sınırı aşınca ped kalkar.`, 'Sıcaklığı artırmak erimeyi az hızlandırır, hasarı çok hızlandırır.', 'Kalkmış ped jumper kabloyla onarılır: bacak, bağlı olması gereken bakırın sağlam bir noktasına taşınır.', 'Değiştirme sırası: gücü kes, lehimi al, çıkar, temizle, yenisini tak ve incele.'] },
      {
        check: [
          { q: 'Köprü temizlemek için pompayı mı fitili mi seçersin?', a: 'Fitili. Yüzeydeki ince lehimi ve iki ped arasındaki fazlalığı kontrollü biçimde emer; pompa delikteki bol lehim için daha uygundur.' },
          { q: 'Aynı pedi kısa aralıklarla defalarca ısıtmak neden risklidir?', a: 'Isı dozu birikir ve soğuyunca sıfırlanmaz; toplam süre sınırı aşınca ped kalkar.' },
          { q: 'Uç 300 °C’deyken ped simülatörde neden hiç kalkmaz?', a: `Ped uçtan daha sıcak olamaz; ${LIFT_T} °C’lik hasar eşiğine hiç ulaşmaz, doz birikmez.` },
          { q: 'Jumper kablonun öbür ucunu nereye lehimleyeceğine nasıl karar verirsin?', a: 'Kalkan pedin bağlı olduğu bakırı (şerit ya da iz) izlersin; o bakır üzerindeki sağlam herhangi bir nokta olur.' },
          { q: 'İnatçı bir eklem erimiyorsa sıcaklığı artırmadan önce ne denersin?', a: 'Ucu temizlemek ve ekleme biraz taze lehim vermek: erimiş lehim ısı köprüsü kurar, flux oksidi çözer.' },
        ],
      },
    ],
    setup: () => repairStrip().c,
    setupText: 'LED devresinde iki sorun var: LED katodunun pedi (G8) kalkmış ve direnç yanlış (4,7 kΩ).',
    steps: [
      { text: 'Kalkmış pedi **jumper kabloyla** onar: LED’in katot bacağından G şeridindeki başka bir deliğe kablo çek ve o ucu lehimle. LED (sönük de olsa) ışık versin.', hint: 'Kablo aracı → LED’in sağ bacağı (katot) → G5. Sonra Havya ile G5’i lehimle.', check: (x) => I(x, first(x, 'led')) > 0.0003, why: 'Akım artık LED katodundan kabloyla G şeridine geçiyor.' },
      { text: '**R1’i sök**: iki eklemini pompa ya da fitille temizle.', hint: 'Pompa aracı → A3’e basılı tut (lehim erisin) → bırak. E3 için tekrarla.', check: (x) => solderedLegs(x.circuit, first(x, 'resistor')).length === 0, why: 'Bacaklar serbest: gerçekte parça artık çekilip çıkarılabilir.' },
      { text: 'R1’i **470 Ω** yap ve yeniden lehimle: LED parlak yansın.', hint: 'Seç aracıyla R1’e tıkla, direnci 470 Ω yap; sonra Havya ile A3 ve E3’ü lehimle.', check: (x) => first(x, 'resistor').props.resistance <= 680 && lit(x, first(x, 'led'), 0.005), why: '(5 − 1,9) / 470 ≈ 6,6 mA.' },
      { kind: 'predict', text: 'Pompa eklem **soğukken** kullanılırsa ne olur?', options: ['Lehimi çeker', 'Hiçbir şey: katı lehim çekilemez', 'Pedi koparır', 'Kartı deler'], answer: 1, why: 'Pompa yalnız eriyik lehimi vakumla çekebilir.' },
    ],
    quiz: [
      { q: 'Kalkmış ped nasıl onarılır?', options: ['Daha çok lehim', 'Bacaktan doğru noktaya jumper kablo', 'Yapıştırıcı', 'Onarılamaz'], answer: 1, explain: 'Kopan bağlantı bir kabloyla yeniden kurulur.' },
      { q: 'Fitil ne zaman tercih edilir?', options: ['Köprü ve ince temizlik için', 'Isıtmak için', 'Kesmek için', 'Hiçbir zaman'], answer: 0, explain: 'Fitil yüzeydeki ince lehimi ve köprüleri temizlemekte çok etkilidir.' },
    ],
    summary: ['Sökme: pompa (vakum) ya da fitil (emici örgü).', 'Kalkmış ped → jumper kablo.', 'Aşırı ısıdan kaçın: kısa ve yeterli ısıtma.'],
    further: 'Projeler → Lehim atölyesi → **Arızalı kart: tamir et** görevini dene.',
  },
  // ------------------------------------------------------------------ 13.6
  {
    id: 'l13-pcb',
    level: 13,
    title: '13.6 Kendi PCB’ni tasarla',
    tagline: 'Devreden üretime hazır Gerber dosyasına',
    duration: '20 dk',
    parts: ['555', 'LED', 'Direnç', 'Kondansatör', '9 V pil'],
    goals: ['Katman, yol genişliği ve açıklık kavramlarını öğrenmek', 'Otomatik yönlendirme ve DRC kullanmak', 'Gerber paketini üretmek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Breadboard denemek içindir, pertinaks tek bir örnek yapmak için. Aynı devreden on tane lazımsa ya da devre küçük bir kutuya sığmalıysa kendi kartını tasarlarsın. Bugün bu, bir dosya paketi hazırlayıp üreticiye yüklemek kadar kolaydır.' },
      { h: 'Devreden karta' },
      { p: 'Breadboard’da çalışan bir devre, kalıcı hâle getirilmek için **baskı devre kartına (PCB)** aktarılır. Kablo yerine kartın üzerindeki **bakır yollar** bağlantıyı yapar.' },
      { p: 'Tasarımın iki ayrı sorusu vardır. Şema “**ne neye bağlı?**” sorusunu yanıtlar. Kart ise “**bu bağlantılar fiziksel olarak nereden geçecek?**” sorusunu. Aynı noktaya bağlı bacakların kümesine **ağ (net)** denir; yönlendirmenin işi her ağın bacaklarını bakırla birleştirmek, farklı ağları ise birbirinden uzak tutmaktır.' },
      { list: ['**Katman**: iki katmanlı kartta üst (kırmızı) ve alt (mavi) bakır vardır; yol katman değiştirirken **via** (kaplamalı küçük delik) kullanır.', `**Yol genişliği**: sinyal yolları ${fmt(W_SIG, 1)} mm, besleme yolları daha çok akım taşıdığı için ${fmt(W_PWR, 1)} mm.`, `**Açıklık (clearance)**: farklı ağlara ait bakırlar arasında en az ${fmt(CLEAR, 1)} mm boşluk kalmalıdır.`, '**Ratsnest**: henüz yönlendirilmemiş bağlantıları gösteren ince çizgiler.'] },
      { fig: VIA_FIG, caption: 'İki katmanlı kartın kesiti. Üstteki yol via’dan geçip alt katmanda devam eder; böylece başka bir yolun “altından” geçebilir.' },
      { p: 'İki katmanın faydası kavşaklardadır. Tek katmanda iki yol kesişemez: kesişirlerse kısa devre olur. İki katmanda biri üstten, diğeri alttan geçer. Benzetme: üst geçitli bir yol kavşağı. Benzetmenin bozulduğu yer: arabalar için köprü yaparsın, bakır için ise karta delik delip içini kaplarsın.' },
      { h: 'Yol genişliği ve açıklık' },
      { fig: RULE_FIG, caption: 'Üstten görünüş. Kalın yol besleme, ince yol sinyal. Aynı katmandaki farklı ağlar arasında açıklık bırakılır; farklı katmandaki yollar üst üste gelebilir.' },
      { p: 'Bakır yol da bir dirençtir. Uzadıkça direnci artar, genişledikçe azalır:' },
      { formula: 'R = ρ · L / (w · t)', where: 'ρ: bakırın özdirenci (1,72 × 10⁻⁸ Ω·m), L: yol uzunluğu, w: genişlik, t: bakır kalınlığı (standart kartta 35 µm)' },
      { p: 'Akım geçtikçe yol ısınır (P = I² · R). Dar yoldan çok akım geçirirsen önce gerilim düşer, sonra yol ısınır, en sonunda sigorta teli gibi kopar. Bu yüzden pil ve toprak yolları kalın çizilir.' },
      { table: { head: ['Genişlik', `${L_TR} mm yolun direnci`, 'Güvenli akım (10 °C ısınma)'], rows: [0.25, W_SIG, W_PWR, 1.5].map((w) => [`${fmt(w)} mm`, `${fmt(trackR(w, L_TR) * 1000, 0)} mΩ`, `≈ ${fmt(ipcAmps(w), 1)} A`]) } },
      { p: 'Akım sütunu, sektörde yaygın kullanılan IPC-2221 yaklaşımıyla (dış katman, 35 µm bakır) hesaplanmıştır; kaba bir kılavuzdur, kesin sınır değildir.' },
      { p: `Açıklık kuralının iki nedeni vardır. Üretim: bakır asitle oyularak şekillenir ve çok dar aralıklar temiz açılmaz. Lehim: yakın duran iki ped arasında köprü kurmak kolaydır. Bu editörde kural ${fmt(CLEAR, 1)} mm’dir.` },
      { h: 'DRC ve Gerber' },
      { p: '**DRC (tasarım kuralı denetimi)** kısa devre, açıklık ihlali ve bağlanmamış ağları bulur. Temiz bir tasarım **Gerber** dosyalarına (her katman için bir dosya) ve **Excellon** delik dosyasına dönüştürülür; bu ZIP paketi doğrudan kart üreticisine yüklenir.' },
      { table: { head: ['DRC hatası', 'Anlamı', 'Çözüm'], rows: [['Kısa devre', 'Farklı ağların bakırları birbirine değiyor', 'Yolu kaydır ya da öbür katmana al'], ['Açıklık', `İki bakır arasında ${fmt(CLEAR, 1)} mm’den az boşluk var`, 'Parçaları ya da yolu biraz aç'], ['Kenar', 'Bakır kart kenarına çok yakın', 'Parçayı içeri çek'], ['Bağlanmamış ağ', 'Bir bağlantı hiç çizilmemiş', 'Yeniden yönlendir, gerekirse parçayı döndür']] } },
      { table: { head: ['Dosya', 'İçeriği'], rows: [['F_Cu (.gtl)', 'Üst bakır'], ['B_Cu (.gbl)', 'Alt bakır'], ['F_Mask (.gts)', 'Üst lehim maskesi açıklıkları'], ['B_Mask (.gbs)', 'Alt lehim maskesi açıklıkları'], ['F_Silkscreen (.gto)', 'Beyaz baskı'], ['Edge_Cuts (.gko)', 'Kartın dış hattı'], ['PTH (.drl)', 'Delikler: konum ve çap (Excellon)']] } },
      { p: 'Gerber bir **çizim** biçimidir: üreticinin makinesine “şuraya bakır koy, şurada maskeyi aç, şurayı del” der. Devrenin ne yaptığını, parçaların değerini ya da kodunu içermez.' },
      { h: 'Tasarım akışı' },
      { steps: ['**Şema**: devreyi kur ve çalıştığını simülasyonda doğrula.', '**Yerleşim**: parçaları karta diz; birbirine bağlı olanları yakın koy ki yollar kısa olsun.', '**Yönlendirme**: ratsnest çizgilerini bakır yollara çevir (otomatik ya da elle).', '**DRC**: listedeki her hatayı gider.', '**Gerber**: paketi indir, üreticiye yükle.', '**Montaj**: kart gelince bu seviyede öğrendiğin gibi lehimle.'] },
      { box: 'tip', text: 'PCB editörünü üst çubuktaki **Dışa aktar → PCB tasarla (Gerber)…** ile ya da komut paletinden açabilirsin.' },
      { box: 'life', text: 'Hobi üreticileri 100×100 mm’ye kadar 5 kartı birkaç dolara basıyor: tasarladığın kart birkaç gün içinde kapına gelebilir.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Sinyal yolunun direnci',
          q: `555’in çıkışından LED’e giden yol ${fmt(W_SIG, 1)} mm genişliğinde ve ${L_TR} mm uzunluğunda. Yoldan ${fmt(I_555 * 1000, 0)} mA geçiyor. Yolun direnci ve üzerindeki gerilim düşümü nedir?`,
          given: [`w = ${fmt(W_SIG, 1)} mm`, `L = ${L_TR} mm`, 't = 35 µm', 'ρ = 1,72 × 10⁻⁸ Ω·m'],
          steps: [`Kesit alanı: w · t = ${fmt(W_SIG, 1)} mm × 0,035 mm = ${fmt(W_SIG * 0.035, 3)} mm².`, `R = ρ · L / (w · t) ≈ ${fmt(R_TR * 1000, 0)} mΩ.`, `Gerilim düşümü: V = I · R = ${fmt(I_555, 2)} A × ${fmt(R_TR, 3)} Ω ≈ ${fmt(I_555 * R_TR * 1000, 1)} mV.`],
          result: `Yaklaşık ${fmt(R_TR * 1000, 0)} mΩ ve ${fmt(I_555 * R_TR * 1000, 1)} mV: 9 V’luk devrede önemsiz. Sinyal yolları için ${fmt(W_SIG, 1)} mm fazlasıyla yeter.`,
          verify: [R_TR * 1000, 61.4, 0.01],
        },
      },
      {
        example: {
          title: 'Örnek 2: Motor yolu için genişlik seçimi',
          q: `Karta ${fmt(I_MOTOR, 1)} A çeken bir motor bağlayacaksın. Besleme yolunu ${fmt(W_SIG, 1)} mm mi, ${fmt(W_PWR, 1)} mm mi çizmelisin?`,
          given: [`I = ${fmt(I_MOTOR, 1)} A`, `${fmt(W_SIG, 1)} mm → ≈ ${fmt(ipcAmps(W_SIG), 1)} A`, `${fmt(W_PWR, 1)} mm → ≈ ${fmt(ipcAmps(W_PWR), 1)} A`],
          steps: [`Tabloya göre ${fmt(W_SIG, 1)} mm yol yaklaşık ${fmt(ipcAmps(W_SIG), 1)} A’da 10 °C ısınır; ${fmt(I_MOTOR, 1)} A bunun üstünde.`, `${fmt(W_PWR, 1)} mm yol yaklaşık ${fmt(ipcAmps(W_PWR), 1)} A taşır; ${fmt(I_MOTOR, 1)} A için pay kalır.`, `Gerilim düşümüne de bak: ${L_TR} mm’lik ${fmt(W_PWR, 1)} mm yolda ${fmt(I_MOTOR, 1)} A × ${fmt(trackR(W_PWR, L_TR) * 1000, 0)} mΩ ≈ ${fmt(I_MOTOR * trackR(W_PWR, L_TR) * 1000, 0)} mV.`],
          result: `${fmt(W_PWR, 1)} mm. Kural: akımı taşıyan yol kalın, yalnız bilgi taşıyan yol ince olabilir. Yer varsa beslemeyi daha da kalın çizmek zarar vermez.`,
          verify: [ipcAmps(W_PWR) > I_MOTOR && ipcAmps(W_SIG) < I_MOTOR ? 1 : 0, 1, 0],
        },
      },
      {
        example: {
          title: 'Örnek 3: İki entegre bacağının arasından yol geçer mi?',
          q: `Entegre bacakları ${fmt(PITCH)} mm aralıklıdır ve pedleri ${fmt(PAD_IC, 1)} mm çapındadır. ${fmt(W_SIG, 1)} mm’lik bir yol, ${fmt(CLEAR, 1)} mm açıklık kuralıyla iki komşu pedin arasından geçebilir mi?`,
          given: [`Aralık = ${fmt(PITCH)} mm`, `Ped çapı = ${fmt(PAD_IC, 1)} mm`, `Yol = ${fmt(W_SIG, 1)} mm`, `Açıklık = ${fmt(CLEAR, 1)} mm`],
          steps: [`İki pedin kenarları arasındaki boşluk: ${fmt(PITCH)} − ${fmt(PAD_IC, 1)} = ${fmt(GAP_IC)} mm.`, `Yolun ihtiyacı: iki yanında açıklık + kendi genişliği = ${fmt(CLEAR, 1)} + ${fmt(W_SIG, 1)} + ${fmt(CLEAR, 1)} = ${fmt(NEED_GAP, 1)} mm.`, `${fmt(NEED_GAP, 1)} mm > ${fmt(GAP_IC)} mm: sığmaz.`],
          result: 'Geçemez; DRC açıklık hatası verir. Yol entegrenin çevresinden dolaşır ya da via ile alt katmana iner. Kalabalık kartlarda iki katmana bu yüzden ihtiyaç duyulur.',
          verify: [NEED_GAP > GAP_IC ? 1 : 0, 1, 0],
        },
      },
      { box: 'mistake', title: 'DRC’yi atlayıp üretime göndermek', text: 'Üretici dosyada ne varsa onu basar. Ekranda “neredeyse değmeyen” iki yol kartta kısa devre olarak gelir ve beş kartın beşi de aynı hatayı taşır.' },
      { box: 'mistake', title: 'Parçaları rastgele dizmek', text: 'Yönlendirmenin zorluğunu yerleşim belirler. Birbirine bağlı parçalar uzak düşerse yollar uzar, kesişir, via sayısı artar. Yönlendirme tıkanırsa yolu değil **parçayı** oynat.' },
      { box: 'note', title: 'Gerçek dünyayla fark', text: 'PCB editörü kartın **geometrisini** denetler. Yolların direnci, ısınması ve yüksek frekanslı sinyallerin birbirini etkilemesi devre simülasyonuna katılmaz; simülasyonda bağlantılar ideal kabul edilir. Örneklerdeki direnç ve akım hesaplarını bu yüzden elle yaparsın.' },
      { recap: ['Şema neyin neye bağlı olduğunu, kart bu bağlantıların nereden geçtiğini anlatır.', 'İki katman ve via sayesinde yollar kesişmeden birbirinin üstünden geçer.', `Yol direnci R = ρ · L / (w · t): besleme yolları kalın (${fmt(W_PWR, 1)} mm), sinyal yolları ince (${fmt(W_SIG, 1)} mm) çizilir.`, `Farklı ağlar arasında en az ${fmt(CLEAR, 1)} mm açıklık bırakılır.`, 'DRC temiz olmadan üretime gönderilmez.', 'Gerber paketi yalnız kartın çizimidir: bakır, maske, baskı, dış hat ve delikler.'] },
      {
        check: [
          { q: 'Ratsnest çizgisi kalmışsa bu ne anlama gelir?', a: 'O bağlantı henüz bakırla çizilmemiştir; DRC bunu bağlanmamış ağ olarak bildirir.' },
          { q: 'Bir yolun genişliğini iki katına çıkarırsan direnci nasıl değişir?', a: 'Yarıya iner: R, w ile ters orantılıdır (R = ρ · L / (w · t)).' },
          { q: 'Tek katmanlı kartta iki yol kesişmek zorunda kalırsa ne yapılır?', a: 'Kesişemezler. Yol dolaştırılır ya da bir tel köprü kullanılır; iki katmanlı kartta via ile öbür katmana geçilir.' },
          { q: 'Açıklık kuralının üretim ve lehim açısından faydası nedir?', a: 'Çok dar aralıklar üretimde temiz açılmaz, lehimlerken de kolayca köprü olur; açıklık ikisini de önler.' },
          { q: 'Üretici Gerber paketine bakarak devrenin ne işe yaradığını anlayabilir mi?', a: 'Hayır. Gerber yalnız çizimdir: bakırın, maskenin, baskının ve deliklerin yeri. Parça değerleri ve kod içinde yoktur.' },
        ],
      },
    ],
    setup: () => preset('555 yanıp sönen LED'),
    setupText: '555 flaşör devresi açık. PCB editörünü açıp kartı tasarla.',
    steps: [
      { text: '**Dışa aktar → PCB tasarla** ile editörü aç ve **Otomatik yönlendir** düğmesine bas: kartta bakır yollar oluşsun.', hint: 'Editör açılınca parçalar kendiliğinden yerleştirilir; yönlendirme birkaç saniye sürebilir.', check: (x) => (x.circuit.pcb?.tracks?.length ?? 0) > 0, why: 'Yönlendirici her ağı en kısa ve kurallara uygun yoldan bağladı.' },
      { text: 'DRC listesi **temiz** olsun: tüm ağlar bağlı, açıklık ihlali yok.', hint: 'Kırmızı ratsnest çizgisi kalırsa parçayı biraz kaydırıp yeniden yönlendir.', check: (x) => pcbClean(x), why: 'Kısa devre, açıklık ihlali ya da bağlanmamış ağ kalmadı: kart üretilebilir.' },
      { text: '**Gerber indir (.zip)** ile üretim paketini kaydet.', check: (x) => !!x.circuit.pcb?.exported && pcbClean(x), why: 'Paket 7 dosya içerir: üst/alt bakır, üst/alt maske, ipek baskı, kart dış hattı ve delikler.' },
      { kind: 'predict', text: 'Bir yol, katman değiştirmek zorunda kalınca ne kullanılır?', options: ['Jumper kablo', 'Via', 'Daha kalın yol', 'Lehim köprüsü'], answer: 1, why: 'Via, iki katmanı birbirine bağlayan kaplamalı deliktir.' },
    ],
    quiz: [
      { q: 'Besleme yolları neden sinyal yollarından kalındır?', options: ['Görünüş için', 'Daha çok akım taşıdıkları için', 'Üretici şart koşar', 'Gerilim yüksek olduğu için'], answer: 1, explain: 'Kalın yolun direnci düşüktür; ısınma ve gerilim düşümü azalır.' },
      { q: 'Gerber paketinde ne yoktur?', options: ['Bakır katmanları', 'Delik dosyası', 'Arduino kodu', 'Kart dış hattı'], answer: 2, explain: 'Gerber yalnızca kartın fiziksel üretim verisidir.' },
    ],
    summary: ['PCB: bakır yollar, via, maske, ipek baskı.', 'DRC temiz olmadan üretime gönderme.', 'Gerber + Excellon ZIP → kart üreticisi.'],
    further: 'Projeler → Entegreler → **Koşan ışık (555 + CD4017)** devresinin kartını tasarla ve 3B önizlemeye bak.',
  },
];

export { stripLed as solderStripLed };
