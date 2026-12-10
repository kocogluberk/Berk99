// Proje partisi p6c: Entegreler, Analog devreler, Güç elektroniği ve Lehim atölyesi gruplarına beşer yeni proje.
// Masa devreleri table() kalıbıyla, lehim kartları l13.js'teki protoBench / solderPerfect kalıbıyla kurulur.
// Açıklamalardaki sayılar aşağıdaki sabitlerden hesaplanır; tests/presets-p6c.test.js simülasyonda doğrular.
import { table } from './presets-extra.js';
import { protoBench } from './solder/bench.js';
import { applyGrade, solderPerfect } from './solder/board.js';

/** Ondalık virgüllü sayı */
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ================================================================ sabitler (açıklamalar ve testler için)

/** CD4060 RC osilatörü: f ≈ 1 / (2,2·Rt·Ct) */
export const OSC = { Rt: 220000, Ct: 0.22, Rs: 1000000 };
OSC.f = 1 / (2.2 * OSC.Rt * OSC.Ct * 1e-6);
OSC.q4 = OSC.f / 16;
OSC.q7 = OSC.f / 128;

/** 555 astable saat: f = 1,44 / ((R1 + 2·R2)·C) */
export const CLK = { R1: 10000, R2: 68000, C: 4.7 };
CLK.f = 1.44 / ((CLK.R1 + 2 * CLK.R2) * CLK.C * 1e-6);

/** LM311 düşük akü uyarıcı: bölücü 12 kΩ / 10 kΩ, referans 5,1 V zener */
export const LOWBAT = { Rt: 12000, Rb: 10000, Vz: 5.1 };
LOWBAT.Vtrip = (LOWBAT.Vz * (LOWBAT.Rt + LOWBAT.Rb)) / LOWBAT.Rb;

/** TDA2030A evirmeyen yükselteç: G = 1 + Rf / Rg */
export const AMP = { Rf: 22000, Rg: 680, amp: 0.05, f: 200 };
AMP.G = 1 + AMP.Rf / AMP.Rg;

// ================================================================ ortak yardımcılar

/** ±V çift besleme (iki ayarlı kaynak + toprak) */
function dual(add, W, x, z, v = 12) {
  const sp = add('dcsupply', { voltage: v }, { x, z: z - 4 }, 1);
  const sn = add('dcsupply', { voltage: v }, { x, z: z + 4 }, 1);
  const g = add('ground', {}, { x: x + 4, z });
  sp.label = `+${v} V`;
  sn.label = `−${v} V`;
  W(sp, '−', g, 0, 'black');
  W(sn, '+', g, 0, 'black');
  return { sp, sn, g };
}

// ================================================================ Entegreler

const GI = 'Entegreler';

/** CD4060: dahili RC osilatör + 14 kademeli bölücü; Q4…Q7'de dört hızda yanıp sönen LED. */
function cd4060Flasher() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1 }, { x: -14, z: 0 }, 1);
  const u = add('cd4060', {}, { x: -2, z: 0 });
  const rt = add('resistor', { resistance: OSC.Rt }, { x: -9, z: -7 });
  const ct = add('capacitor', { capacitance: OSC.Ct }, { x: -4, z: -9 });
  const rs = add('resistor', { resistance: OSC.Rs }, { x: 2, z: -7 });
  W(bat, '+', u, 'VDD', 'red');
  W(u, 'VSS', bat, '−', 'black');
  W(u, 'MR', bat, '−', 'black');
  // ortak düğüm: Rt (RTC), Ct (CTC) ve Rs (RS) birleşir
  W(u, 'RTC', rt, 0, 'yellow');
  W(u, 'CTC', ct, 0, 'green');
  W(rt, 1, ct, 1, 'yellow');
  W(ct, 1, rs, 0, 'yellow');
  W(rs, 1, u, 'RS', 'yellow');
  const cols = ['red', 'yellow', 'green', 'blue'];
  ['Q4', 'Q5', 'Q6', 'Q7'].forEach((q, i) => {
    const r = add('resistor', { resistance: 1000 }, { x: 8 + i * 2.5, z: 4 }, 1);
    const led = add('led', { color: cols[i] }, { x: 8 + i * 2.5, z: 9 }, 1);
    W(u, q, r, 0, 'orange');
    W(r, 1, led, 'Anot', 'orange');
    W(led, 'Katot', bat, '−', 'black');
  });
  return c;
}

/** 555 saat → 74HC161 ikili sayıcı → ULN2803 → 9 V'tan beslenen dört LED (0–15 ikili). */
function hc161Counter() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 0.5 }, { x: -17, z: 0 }, 1);
  const reg = add('lm7805', {}, { x: -13, z: -8 });
  const cin = add('capacitor', { capacitance: 0.33 }, { x: -16, z: -12 }, 1);
  const cout = add('capacitor', { capacitance: 0.1 }, { x: -10, z: -12 }, 1);
  W(bat, '+', reg, 'GİRİŞ', 'red');
  W(reg, 'GND', bat, '−', 'black');
  W(reg, 'GİRİŞ', cin, 0, 'red');
  W(cin, 1, bat, '−', 'black');
  W(reg, 'ÇIKIŞ', cout, 0, 'orange');
  W(cout, 1, bat, '−', 'black');
  // 555 astable saat (5 V)
  const t = add('ne555', {}, { x: -8, z: 2 });
  const r1 = add('resistor', { resistance: CLK.R1 }, { x: -12, z: 7 }, 1);
  const r2 = add('resistor', { resistance: CLK.R2 }, { x: -9, z: 9 }, 1);
  const ck = add('electrolytic', { capacitance: CLK.C, ratedVoltage: 16 }, { x: -5, z: 9 }, 1);
  W(reg, 'ÇIKIŞ', t, 'VCC', 'orange');
  W(reg, 'ÇIKIŞ', t, 'RESET', 'orange');
  W(t, 'GND', bat, '−', 'black');
  W(reg, 'ÇIKIŞ', r1, 0, 'orange');
  W(r1, 1, t, 'DIS', 'yellow');
  W(t, 'DIS', r2, 0, 'yellow');
  W(r2, 1, t, 'THR', 'yellow');
  W(t, 'THR', t, 'TRIG', 'yellow');
  W(t, 'THR', ck, '+', 'yellow');
  W(ck, '−', bat, '−', 'black');
  // 74HC161: say, yükleme yok
  const u = add('hc161', {}, { x: 0, z: 2 });
  W(reg, 'ÇIKIŞ', u, 'VCC', 'orange');
  W(u, 'GND', bat, '−', 'black');
  for (const p of ['CLR̅', 'LOAD̅', 'ENP', 'ENT']) W(u, p, u, 'VCC', 'orange');
  for (const p of ['A', 'B', 'C', 'D']) W(u, p, u, 'GND', 'black');
  W(t, 'OUT', u, 'CLK', 'purple');
  // ULN2803: QA…QD → 1B…4B, kullanılmayan girişler GND
  const d = add('uln2803', {}, { x: 9, z: 2 });
  W(d, 'GND', bat, '−', 'black');
  W(d, 'COM', bat, '+', 'red');
  ['QA', 'QB', 'QC', 'QD'].forEach((q, i) => W(u, q, d, `${i + 1}B`, 'blue'));
  for (let i = 5; i <= 8; i++) W(d, `${i}B`, d, 'GND', 'black');
  const cols = ['red', 'yellow', 'green', 'blue'];
  for (let i = 0; i < 4; i++) {
    const r = add('resistor', { resistance: 1000 }, { x: 14 + i * 2.5, z: -8 }, 1);
    const led = add('led', { color: cols[i] }, { x: 14 + i * 2.5, z: -3 }, 1);
    W(bat, '+', r, 0, 'red');
    W(r, 1, led, 'Anot', 'red');
    W(led, 'Katot', d, `${i + 1}C`, 'white');
  }
  return c;
}

/** CD4026: butonla sayılan 0–9 sayaç, ortak katotlu 7 segment göstergeyi doğrudan sürer. */
function cd4026Counter() {
  const { c, add, W } = table();
  const bat = add('battery', { voltage: 6, internalR: 0.5 }, { x: -14, z: 0 }, 1);
  const u = add('cd4026', {}, { x: 0, z: 0 });
  const bc = add('button', {}, { x: -8, z: -7 });
  const pc = add('resistor', { resistance: 10000 }, { x: -6, z: -2 }, 1);
  const br = add('button', {}, { x: -8, z: 7 });
  const pr = add('resistor', { resistance: 10000 }, { x: -4, z: 9 }, 1);
  W(bat, '+', u, 'VDD', 'red');
  W(u, 'VSS', bat, '−', 'black');
  W(u, 'CLK INH', u, 'VSS', 'black');
  W(u, 'DEI', u, 'VDD', 'red');
  // SAY butonu + aşağı çekme
  W(bat, '+', bc, 0, 'red');
  W(bc, 1, u, 'CLK', 'yellow');
  W(u, 'CLK', pc, 0, 'yellow');
  W(pc, 1, bat, '−', 'black');
  // SIFIRLA butonu + aşağı çekme
  W(bat, '+', br, 0, 'red');
  W(br, 1, u, 'RESET', 'blue');
  W(u, 'RESET', pr, 0, 'blue');
  W(pr, 1, bat, '−', 'black');
  const seg = add('sevenseg', { color: 'red' }, { x: 10, z: 0 });
  for (const s of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) W(u, s, seg, s, 'green');
  W(seg, 2, bat, '−', 'black');
  return c;
}

/** LM311 düşük akü uyarıcı: akü gerilimi bölücüyle 5,1 V zener referansına kıyaslanır; düşükse LED yanar. */
function lm311LowBattery() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: 12.6 }, { x: -14, z: 0 }, 1);
  ps.label = 'Akü';
  const u = add('lm311', {}, { x: 2, z: 0 });
  const rt = add('resistor', { resistance: LOWBAT.Rt }, { x: -7, z: -6 }, 1);
  const rb = add('resistor', { resistance: LOWBAT.Rb }, { x: -7, z: 3 }, 1);
  const rz = add('resistor', { resistance: 2200 }, { x: -3, z: -6 }, 1);
  const zd = add('zener', { vz: LOWBAT.Vz }, { x: -3, z: 3 }, 3);
  const rl = add('resistor', { resistance: 1000 }, { x: 9, z: -7 }, 1);
  const led = add('led', { color: 'red' }, { x: 9, z: -2 }, 1);
  const vm = add('voltmeter', {}, { x: -10, z: 9 });
  W(ps, '+', u, 'V+', 'red');
  W(u, 'V−', ps, '−', 'black');
  W(u, 'GND', ps, '−', 'black');
  // ölçülen: akü gerilimi bölücüyle IN+
  W(ps, '+', rt, 0, 'red');
  W(rt, 1, rb, 0, 'yellow');
  W(rb, 1, ps, '−', 'black');
  W(rt, 1, u, 'IN+', 'yellow');
  // referans: zener IN−
  W(ps, '+', rz, 0, 'red');
  W(rz, 1, zd, 'Katot', 'green');
  W(zd, 'Anot', ps, '−', 'black');
  W(zd, 'Katot', u, 'IN−', 'green');
  // açık kollektör çıkış: LED + direnç aküden çıkışa
  W(ps, '+', rl, 0, 'red');
  W(rl, 1, led, 'Anot', 'orange');
  W(led, 'Katot', u, 'OUT', 'orange');
  W(vm, '+', ps, '+', 'red');
  W(vm, '−', ps, '−', 'black');
  return c;
}

/** TDA2030A evirmeyen güç yükselteci: ±12 V, 22 kΩ / 680 Ω geri besleme, 8 Ω hoparlör. */
function tda2030Amp() {
  const { c, add, W } = table();
  const P = dual(add, W, -15, 2);
  const fg = add('funcgen', { waveform: 'sine', freq: AMP.f, amplitude: AMP.amp }, { x: -8, z: -8 }, 1);
  const u = add('tda2030', {}, { x: 1, z: 0 });
  const rf = add('resistor', { resistance: AMP.Rf }, { x: 2, z: 7 });
  const rg = add('resistor', { resistance: AMP.Rg }, { x: -4, z: 6 }, 1);
  const spk = add('speaker', {}, { x: 10, z: 2 });
  const sc = add('scope', { timeDiv: 0.002, vDiv1: 0.05, vDiv2: 1 }, { x: 14, z: -7 });
  W(fg, 'GND', P.g, 0, 'black');
  W(fg, 'Çıkış', u, 'IN+', 'yellow');
  W(u, '+VS', P.sp, '+', 'red');
  W(u, '−VS', P.sn, '−', 'blue');
  W(u, 'OUT', rf, 1, 'orange');
  W(rf, 0, u, 'IN−', 'green');
  W(u, 'IN−', rg, 0, 'green');
  W(rg, 1, P.g, 0, 'black');
  W(u, 'OUT', spk, '+', 'orange');
  W(spk, '−', P.g, 0, 'black');
  W(sc, 'CH1', u, 'IN+', 'yellow');
  W(sc, 'CH2', u, 'OUT', 'orange');
  W(sc, 'GND', P.g, 0, 'black');
  return c;
}

// ================================================================ Analog devreler

const GA = 'Analog devreler';

/** UJT gevşemeli osilatör: kondansatör R üzerinden dolar, Vp'de UJT ateşler ve hızla boşaltır (testere dişi). */
export const UJTO = { V: 12, R: 47000, C: 10, eta: 0.65 };
UJTO.T = UJTO.R * UJTO.C * 1e-6 * Math.log(1 / (1 - UJTO.eta));
function ujtOscillator() {
  const { c, add, W } = table();
  const bat = add('battery', { voltage: UJTO.V, internalR: 0.5 }, { x: -13, z: 0 }, 1);
  const r = add('resistor', { resistance: UJTO.R }, { x: -6, z: -5 }, 1);
  const cap = add('electrolytic', { capacitance: UJTO.C, ratedVoltage: 25 }, { x: -6, z: 5 }, 1);
  const q = add('ujt', {}, { x: 1, z: 0 });
  const rb2 = add('resistor', { resistance: 470 }, { x: 4, z: -6 }, 1);
  const rb1 = add('resistor', { resistance: 47 }, { x: 4, z: 6 }, 1);
  const sc = add('scope', { timeDiv: 0.1, vDiv1: 2, vDiv2: 2 }, { x: 12, z: 0 });
  W(bat, '+', r, 0, 'red');
  W(r, 1, cap, '+', 'yellow');
  W(cap, '−', bat, '−', 'black');
  W(cap, '+', q, 'E (emiter)', 'yellow');
  W(bat, '+', rb2, 0, 'red');
  W(rb2, 1, q, 'B2', 'orange');
  W(q, 'B1', rb1, 0, 'blue');
  W(rb1, 1, bat, '−', 'black');
  W(sc, 'CH1', cap, '+', 'yellow');
  W(sc, 'CH2', q, 'B1', 'blue');
  W(sc, 'GND', bat, '−', 'black');
  return c;
}

/** Zener + transistör seri regülatör (emetör izleyici): çıkış ≈ Vz − Vbe, yük akımını transistör taşır. */
export const SERREG = { V: 12, Vz: 6.2, Rz: 1000, RL: 220 };
function seriesRegulator() {
  const { c, add, W } = table();
  const bat = add('battery', { voltage: SERREG.V, internalR: 0.5 }, { x: -14, z: 0 }, 1);
  const rz = add('resistor', { resistance: SERREG.Rz }, { x: -7, z: -6 }, 1);
  const zd = add('zener', { vz: SERREG.Vz }, { x: -7, z: 4 }, 3);
  const q = add('npn', { model: 'BD139' }, { x: 0, z: -7 });
  const ce = add('electrolytic', { capacitance: 100, ratedVoltage: 16 }, { x: 5, z: 3 }, 1);
  const rl = add('resistor', { resistance: SERREG.RL, ratedPower: 0.5 }, { x: 9, z: 3 }, 1);
  const vm = add('voltmeter', {}, { x: 14, z: 3 });
  W(bat, '+', rz, 0, 'red');
  W(rz, 1, zd, 'Katot', 'green');
  W(zd, 'Anot', bat, '−', 'black');
  W(zd, 'Katot', q, 'B (baz)', 'green');
  W(bat, '+', q, 'C (kollektör)', 'red');
  W(q, 'E (emiter)', ce, '+', 'orange');
  W(ce, '−', bat, '−', 'black');
  W(q, 'E (emiter)', rl, 0, 'orange');
  W(rl, 1, bat, '−', 'black');
  W(vm, '+', q, 'E (emiter)', 'red');
  W(vm, '−', bat, '−', 'black');
  return c;
}

/** Op-amp Schmitt tetikleyici: LDR'li bölücü IN−'de, IN+'daki eşik çıkıştan 100 kΩ ile geri beslenir (histerezis). */
function schmittTwilight() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1 }, { x: -14, z: 0 }, 1);
  const ldr = add('ldr', { lux: 300 }, { x: -8, z: -6 }, 1);
  const rd = add('resistor', { resistance: 10000 }, { x: -8, z: 4 }, 1);
  const ra = add('resistor', { resistance: 10000 }, { x: -3, z: -8 }, 1);
  const rb = add('resistor', { resistance: 10000 }, { x: -3, z: 7 }, 1);
  const op = add('lm358', {}, { x: 3, z: 0 });
  const rf = add('resistor', { resistance: 100000 }, { x: 3, z: -7 });
  const rl = add('resistor', { resistance: 470 }, { x: 11, z: -2 }, 1);
  const led = add('led', { color: 'yellow' }, { x: 11, z: 4 }, 1);
  W(bat, '+', op, 'VCC', 'red');
  W(op, 'GND', bat, '−', 'black');
  W(bat, '+', ldr, 0, 'red');
  W(ldr, 1, rd, 0, 'yellow');
  W(rd, 1, bat, '−', 'black');
  W(ldr, 1, op, 'IN1−', 'yellow');
  W(bat, '+', ra, 0, 'red');
  W(ra, 1, rb, 0, 'green');
  W(rb, 1, bat, '−', 'black');
  W(ra, 1, op, 'IN1+', 'green');
  W(op, 'OUT1', rf, 1, 'orange');
  W(rf, 0, op, 'IN1+', 'green');
  W(op, 'OUT1', rl, 0, 'orange');
  W(rl, 1, led, 'Anot', 'orange');
  W(led, 'Katot', bat, '−', 'black');
  // kullanılmayan yarı: izleyici, girişi GND
  W(op, 'OUT2', op, 'IN2−', 'white');
  W(op, 'IN2+', op, 'GND', 'black');
  return c;
}

/** LM393 pencere karşılaştırıcı: giriş 3 V ile 6 V arasındayken açık kollektör çıkışlar bırakır, yeşil LED yanar. */
export const WIN = { V: 9 };
WIN.lo = WIN.V / 3;
WIN.hi = (2 * WIN.V) / 3;
function windowComparator() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: WIN.V, internalR: 0.5 }, { x: -15, z: 0 }, 1);
  const pot = add('potentiometer', { resistance: 10000, position: 50 }, { x: -9, z: 9 });
  const r1 = add('resistor', { resistance: 10000 }, { x: -6, z: -8 }, 1);
  const r2 = add('resistor', { resistance: 10000 }, { x: -6, z: -2 }, 1);
  const r3 = add('resistor', { resistance: 10000 }, { x: -6, z: 4 }, 1);
  const u = add('lm393', {}, { x: 3, z: 0 });
  const rp = add('resistor', { resistance: 1000 }, { x: 11, z: -6 }, 1);
  const led = add('led', { color: 'green' }, { x: 11, z: 1 }, 1);
  const vm = add('voltmeter', {}, { x: -1, z: 9 });
  W(bat, '+', u, 'VCC', 'red');
  W(u, 'GND', bat, '−', 'black');
  // eşik merdiveni: 6 V (üst) ve 3 V (alt)
  W(bat, '+', r1, 0, 'red');
  W(r1, 1, r2, 0, 'blue');
  W(r2, 1, r3, 0, 'purple');
  W(r3, 1, bat, '−', 'black');
  W(r1, 1, u, 'IN1+', 'blue');
  W(r2, 1, u, 'IN2−', 'purple');
  // giriş: potansiyometre
  W(bat, '+', pot, 2, 'red');
  W(pot, 0, bat, '−', 'black');
  W(pot, 'Orta', u, 'IN1−', 'yellow');
  W(pot, 'Orta', u, 'IN2+', 'yellow');
  // ortak çıkış (kablolu VE): çekme direnci + LED
  W(u, 'OUT1', u, 'OUT2', 'orange');
  W(bat, '+', rp, 0, 'red');
  W(rp, 1, u, 'OUT1', 'orange');
  W(rp, 1, led, 'Anot', 'orange');
  W(led, 'Katot', bat, '−', 'black');
  W(vm, '+', pot, 'Orta', 'yellow');
  W(vm, '−', bat, '−', 'black');
  return c;
}

/** Birinci dereceden aktif alçak geçiren süzgeç (eviren, TL072): fc = 1 / (2π·Rf·Cf), geçirme bandında kazanç −Rf/Rin. */
export const ALP = { Rin: 10000, Rf: 10000, Cf: 0.1, amp: 1, f: 50 };
ALP.fc = 1 / (2 * Math.PI * ALP.Rf * ALP.Cf * 1e-6);
ALP.gain = (f) => ALP.Rf / ALP.Rin / Math.sqrt(1 + (f / ALP.fc) ** 2);
function activeLowPass() {
  const { c, add, W } = table();
  const P = dual(add, W, -15, 2, 9);
  const fg = add('funcgen', { waveform: 'sine', freq: ALP.f, amplitude: ALP.amp }, { x: -8, z: -8 }, 1);
  const rin = add('resistor', { resistance: ALP.Rin }, { x: -3, z: -2 });
  const u = add('tl072', {}, { x: 4, z: 1 });
  const rf = add('resistor', { resistance: ALP.Rf }, { x: 4, z: -6 });
  const cf = add('filmcap', { capacitance: ALP.Cf }, { x: 4, z: -9 });
  const sc = add('scope', { timeDiv: 0.005, vDiv1: 0.5, vDiv2: 0.5 }, { x: 14, z: 6 });
  W(fg, 'GND', P.g, 0, 'black');
  W(fg, 'Çıkış', rin, 0, 'yellow');
  W(rin, 1, u, 'IN1−', 'yellow');
  W(u, 'IN1+', P.g, 0, 'black');
  W(u, 'VCC', P.sp, '+', 'red');
  W(u, 'GND', P.sn, '−', 'blue');
  W(rf, 0, u, 'IN1−', 'green');
  W(rf, 1, u, 'OUT1', 'green');
  W(cf, 0, rf, 0, 'green');
  W(cf, 1, rf, 1, 'green');
  W(u, 'OUT2', u, 'IN2−', 'white');
  W(u, 'IN2+', P.g, 0, 'black');
  W(sc, 'CH1', fg, 'Çıkış', 'yellow');
  W(sc, 'CH2', u, 'OUT1', 'orange');
  W(sc, 'GND', P.g, 0, 'black');
  return c;
}

// ================================================================ Güç elektroniği

const GP = 'Güç elektroniği';

/** XL6009 yükseltici: USB-C'nin 5 V'u 12 V'a çıkar, 12 V fanı çalıştırır; panel voltmetre çıkışı gösterir. */
export const BOOST = { vin: 5, vout: 12 };
function xl6009Fan() {
  const { c, add, W } = table();
  const usb = add('usbc', {}, { x: -13, z: 0 }, 1);
  const ai = add('ammeter', {}, { x: -8, z: -6 });
  const m = add('xl6009', { vout: BOOST.vout }, { x: 0, z: 0 });
  const fan = add('fan', {}, { x: 10, z: -4 });
  const pv = add('panelvolt', {}, { x: 10, z: 7 });
  W(usb, 'VBUS', ai, '+', 'red');
  W(ai, '−', m, 'IN+', 'red');
  W(m, 'IN−', usb, 'GND', 'black');
  W(m, 'OUT+', fan, '+', 'orange');
  W(fan, '−', m, 'OUT−', 'black');
  W(m, 'OUT+', pv, 'V+', 'orange');
  W(pv, 'ÖLÇ', m, 'OUT+', 'yellow');
  W(pv, 'GND', m, 'OUT−', 'black');
  return c;
}

/** XL4015 sabit akım / sabit gerilim: 10 Ω yükte CV (5 V), anahtarla 2,2 Ω eklenince akım 1,5 A'de sınırlanır (CC). */
export const CCCV = { vin: 12, vout: 5, iset: 1.5, R1: 10, R2: 2.2 };
CCCV.Rpar = (CCCV.R1 * CCCV.R2) / (CCCV.R1 + CCCV.R2);
CCCV.Vcc = CCCV.iset * CCCV.Rpar;
function xl4015CcCv() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: CCCV.vin }, { x: -14, z: 0 }, 1);
  const m = add('xl4015', { vout: CCCV.vout, iset: CCCV.iset }, { x: -4, z: 0 });
  const am = add('ammeter', {}, { x: 4, z: -6 });
  const r1 = add('resistor', { resistance: CCCV.R1, ratedPower: 5 }, { x: 9, z: 0 }, 1);
  const sw = add('switch', { closed: false }, { x: 13, z: -6 });
  const r2 = add('resistor', { resistance: CCCV.R2, ratedPower: 10 }, { x: 15, z: 0 }, 1);
  const vm = add('voltmeter', {}, { x: 4, z: 7 });
  W(ps, '+', m, 'IN+', 'red');
  W(m, 'IN−', ps, '−', 'black');
  W(m, 'OUT+', am, '+', 'orange');
  W(am, '−', r1, 0, 'orange');
  W(r1, 1, m, 'OUT−', 'black');
  W(r1, 0, sw, 0, 'orange');
  W(sw, 1, r2, 0, 'orange');
  W(r2, 1, r1, 1, 'black');
  W(vm, '+', r1, 0, 'red');
  W(vm, '−', r1, 1, 'black');
  return c;
}

/** MP1584 düşürücü: 24 V'tan 5 V / 0,5 A; giriş ve çıkış ampermetreleri anahtarlamalı düşürücünün akım kazancını gösterir. */
export const BUCK = { vin: 24, vout: 5, RL: 10 };
function mp1584Buck() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: BUCK.vin }, { x: -14, z: 0 }, 1);
  const ai = add('ammeter', {}, { x: -8, z: -6 });
  const m = add('mp1584', { vout: BUCK.vout }, { x: 0, z: 0 });
  const ao = add('ammeter', {}, { x: 7, z: -6 });
  const rl = add('resistor', { resistance: BUCK.RL, ratedPower: 5 }, { x: 12, z: 0 }, 1);
  const vm = add('voltmeter', {}, { x: 7, z: 7 });
  ai.label = 'A_giriş';
  ao.label = 'A_çıkış';
  W(ps, '+', ai, '+', 'red');
  W(ai, '−', m, 'IN+', 'red');
  W(m, 'IN−', ps, '−', 'black');
  W(m, 'OUT+', ao, '+', 'orange');
  W(ao, '−', rl, 0, 'orange');
  W(rl, 1, m, 'OUT−', 'black');
  W(vm, '+', rl, 0, 'red');
  W(vm, '−', rl, 1, 'black');
  return c;
}

/** IGBT ile 24 V / 12 W lamba: butonla kapıya zener (15 V) sınırlı gerilim, 10 kΩ kapıyı boşaltır. */
export const IGBTL = { V: 24, Rlamp: 48, P: 12, Vz: 15 };
function igbtLamp() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: IGBTL.V }, { x: -14, z: 0 }, 1);
  const btn = add('button', {}, { x: -7, z: 6 });
  const rg = add('resistor', { resistance: 1000 }, { x: -2, z: 6 });
  const zd = add('zener', { vz: IGBTL.Vz }, { x: 2, z: 11 }, 3);
  const rpd = add('resistor', { resistance: 10000 }, { x: -1, z: 11 }, 1);
  const q = add('igbt', {}, { x: 5, z: 2 });
  const lamp = add('lamp', { resistance: IGBTL.Rlamp, ratedPower: IGBTL.P }, { x: 5, z: -8 });
  const am = add('ammeter', {}, { x: -5, z: -8 });
  W(ps, '+', am, '+', 'red');
  W(am, '−', lamp, 0, 'red');
  W(lamp, 1, q, 'C (kollektör)', 'orange');
  W(q, 'E (emiter)', ps, '−', 'black');
  W(ps, '+', btn, 0, 'red');
  W(btn, 1, rg, 0, 'yellow');
  W(rg, 1, q, 'G (kapı)', 'yellow');
  W(q, 'G (kapı)', zd, 'Katot', 'yellow');
  W(zd, 'Anot', q, 'E (emiter)', 'black');
  W(q, 'G (kapı)', rpd, 0, 'yellow');
  W(rpd, 1, q, 'E (emiter)', 'black');
  return c;
}

/** Tristörlü aşırı gerilim koruması (crowbar): besleme 15 V zener eşiğini aşınca SCR rayı kısa devre eder, PTC sigorta atar. */
export const CROW = { V: 12, Vz: 15, hold: 0.5 };
function scrCrowbar() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: CROW.V }, { x: -15, z: 0 }, 1);
  const pf = add('polyfuse', { hold: CROW.hold }, { x: -9, z: -7 });
  const zd = add('zener', { vz: CROW.Vz }, { x: -3, z: -2 }, 3);
  const rgt = add('resistor', { resistance: 470 }, { x: -3, z: 5 }, 1);
  const rgk = add('resistor', { resistance: 1000 }, { x: 1, z: 9 });
  const scr = add('scr', {}, { x: 3, z: 3 });
  const fan = add('fan', {}, { x: 11, z: -3 });
  const vm = add('voltmeter', {}, { x: 11, z: 7 });
  W(ps, '+', pf, 0, 'red');
  W(pf, 1, zd, 'Katot', 'red');
  W(zd, 'Anot', rgt, 0, 'yellow');
  W(rgt, 1, scr, 'G', 'yellow');
  W(scr, 'G', rgk, 1, 'yellow');
  W(rgk, 0, ps, '−', 'black');
  W(pf, 1, scr, 'A', 'red');
  W(scr, 'K', ps, '−', 'black');
  W(pf, 1, fan, '+', 'red');
  W(fan, '−', ps, '−', 'black');
  W(vm, '+', fan, '+', 'red');
  W(vm, '−', ps, '−', 'black');
  return c;
}

// ================================================================ Lehim atölyesi
// Kartlar lehimsiz kurulur (l13.js'teki stripLed / kitBoard gibi): bacaklar ve kablo uçları deliklerde, eklem yok.
// Şeritli pertinaksta her satır bir bakır şerittir; gerektiğinde şerit kesilir (cuts), satırlar arası tel köprü (kablo) ile bağlanır.

const GL = 'Lehim atölyesi';
const pk = (p) => `${Math.round(p.x * 100)},${Math.round(p.z * 100)}`;

/** Çok bacaklı parçayı döndürüp 1. bacağı verilen deliğe gelecek şekilde takar; tüm bacaklar deliğe oturmalı */
function seat(b, type, props, hole0, rot = 0) {
  const comp = b.c.addComponent(type, props, { x: 0, z: 0 }, rot);
  const t0 = b.c.terminalsOf(comp)[0];
  const h = b.hole(hole0).p;
  comp.pos = { x: h.x - t0.x, z: h.z - t0.z };
  const holes = new Set(b.terms.map(pk));
  for (const t of b.c.terminalsOf(comp)) if (!holes.has(pk(t))) throw new Error(`${type}: ${t.name} bacağı deliğe oturmuyor (${hole0})`);
  return comp;
}
/** Şerit kesikleri: delik adları */
const cut = (b, ...names) => {
  b.bb.props.cuts = [...(b.bb.props.cuts || []), ...names.map((n) => b.hole(n).ref.t)];
};

/** Kapı zili kartı: + şeridi (B) → buton (B–F) → buzzer (F–H) → − şeridi (H) */
export function bellBoard() {
  const b = protoBench('stripboard', { size: '20x14' });
  const bat = b.c.addComponent('battery', { voltage: 9, model: '9v', internalR: 1.5 }, { x: -8, z: 0 }, 1);
  b.put('button', {}, 'B6', 'F6');
  b.put('buzzer', {}, 'F12', 'H12');
  b.put('resistor', { resistance: 1000 }, 'B15', 'F15');
  b.put('led', { color: 'green' }, 'F17', 'H17');
  b.wire({ id: bat.id, t: 0 }, 'B1', 'red');
  b.wire({ id: bat.id, t: 1 }, 'H1', 'black');
  return b;
}

/** Karanlık sensörü kartı: LDR baz–GND, 10 kΩ baz–+; karanlıkta BC547 LED'i yakar. İki tel köprü. */
export function darkBoard() {
  const b = protoBench('stripboard', { size: '20x14' });
  const bat = b.c.addComponent('battery', { voltage: 9, model: '9v', internalR: 1.5 }, { x: -8, z: 0 }, 1);
  // satırlar: D (LDR alt ucu, köprüyle E'ye) · E (−) · F (baz) · G (kollektör) · I (LED anodu) · J (+) · M (köprüyle J'ye)
  b.put('ldr', { lux: 300 }, 'F5', 'D5');
  b.put('resistor', { resistance: 10000 }, 'F3', 'J3');
  seat(b, 'npn', { model: 'BC547' }, 'G10', 1); // C G10, B F10, E E10
  b.put('led', { color: 'red' }, 'I13', 'G13');
  b.put('resistor', { resistance: 470 }, 'I15', 'M15');
  b.wire('D8', 'E8', 'black');
  b.wire('J17', 'M17', 'red');
  b.wire({ id: bat.id, t: 0 }, 'J1', 'red');
  b.wire({ id: bat.id, t: 1 }, 'E1', 'black');
  return b;
}

/** Şeritli pertinaksta 555 flaşör: entegre şeritlere dik, altındaki şeritler 10. sütunda kesik; dört tel köprü. */
export const STRIP555 = { R1: 1000, R2: 47000, C: 10 };
STRIP555.f = 1.44 / ((STRIP555.R1 + 2 * STRIP555.R2) * STRIP555.C * 1e-6);
export function flasherStrip() {
  const b = protoBench('stripboard', { size: '20x14' });
  const bat = b.c.addComponent('battery', { voltage: 9, model: '9v', internalR: 1.5 }, { x: -8, z: 0 }, 1);
  // 555 dik: sağ sütun (12) E RESET · F OUT · G TRIG · H GND; sol sütun (9) E CTRL · F THR · G DIS · H VCC
  seat(b, 'ne555', {}, 'H12', 1);
  cut(b, 'E10', 'F10', 'G10', 'H10');
  b.put('resistor', { resistance: STRIP555.R1 }, 'C5', 'G5'); // + (C) → DIS
  b.put('resistor', { resistance: STRIP555.R2 }, 'G7', 'K7'); // DIS → THR (K)
  b.put('electrolytic', { capacitance: STRIP555.C, ratedVoltage: 16 }, 'K4', 'I4'); // THR → − (I)
  b.put('resistor', { resistance: 470 }, 'F16', 'J16'); // OUT → LED anodu (J)
  b.put('led', { color: 'green' }, 'J18', 'H18'); // katot H sağ (−)
  b.wire('H3', 'C3', 'red'); // VCC → +
  b.wire('E13', 'C13', 'red'); // RESET → +
  b.wire('F2', 'K2', 'yellow'); // THR → K
  b.wire('G14', 'K14', 'yellow'); // TRIG → K
  b.wire('H20', 'I20', 'black'); // GND → I
  b.wire({ id: bat.id, t: 0 }, 'C1', 'red');
  b.wire({ id: bat.id, t: 1 }, 'I1', 'black');
  return b;
}

/** Arızalı 555 kartı: lehimli ama VCC köprüsü soğuk, OUT–TRIG arasında lehim köprüsü, G satırındaki kesik unutulmuş */
export function faultyFlasher() {
  const b = flasherStrip();
  b.bb.props.cuts = b.bb.props.cuts.filter((t) => t !== b.hole('G10').ref.t);
  solderPerfect(b.c, b.bb);
  applyGrade(b.bb, b.hole('C3').ref.t, 'cold');
  applyGrade(b.bb, b.hole('F12').ref.t, 'bridge', b.hole('G12').ref.t);
  return b;
}

/** 7805 regülatör kartı: 9 V → 5 V, giriş/çıkış kondansatörleri ve gösterge LED'i; GND şeridi iki tel köprüyle çoğaltılır */
export function regBoard() {
  const b = protoBench('stripboard', { size: '20x14' });
  const bat = b.c.addComponent('battery', { voltage: 9, model: '9v', internalR: 1.5 }, { x: -8, z: 0 }, 1);
  // satırlar: B (−, köprü) · D GİRİŞ · E GND · F ÇIKIŞ · H (−, köprü) · J LED anodu
  seat(b, 'lm7805', {}, 'D8', 3); // GİRİŞ D8, GND E8, ÇIKIŞ F8
  b.put('capacitor', { capacitance: 0.33 }, 'D5', 'B5');
  b.put('electrolytic', { capacitance: 10, ratedVoltage: 16 }, 'F11', 'H11');
  b.put('resistor', { resistance: 330 }, 'F14', 'J14');
  b.put('led', { color: 'red' }, 'J16', 'H16');
  b.wire('B3', 'E3', 'black');
  b.wire('E18', 'H18', 'black');
  b.wire({ id: bat.id, t: 0 }, 'D1', 'red');
  b.wire({ id: bat.id, t: 1 }, 'E1', 'black');
  const vm = b.c.addComponent('voltmeter', {}, { x: 0, z: 6 });
  const cap = b.c.components.find((x) => x.type === 'electrolytic');
  b.c.addWire({ id: vm.id, t: 0 }, { id: cap.id, t: 0 }, 0xdc2626);
  b.c.addWire({ id: vm.id, t: 1 }, { id: cap.id, t: 1 }, 0x18181b);
  return b;
}

export const PROJECTS = [
  { group: GI, name: 'CD4060 ile dört hızlı flaşör', build: cd4060Flasher },
  { group: GI, name: 'İkili sayıcı (74HC161 + ULN2803)', build: hc161Counter },
  { group: GI, name: 'CD4026 ile 0–9 sayaç (7 segment)', build: cd4026Counter },
  { group: GI, name: 'Düşük akü uyarıcı (LM311)', build: lm311LowBattery },
  { group: GI, name: 'Hoparlör yükselteci (TDA2030A)', build: tda2030Amp },
  { group: GA, name: 'UJT ile testere dişi osilatör', build: ujtOscillator },
  { group: GA, name: 'Transistörlü seri regülatör (zener + BD139)', build: seriesRegulator },
  { group: GA, name: 'Histerezisli alacakaranlık anahtarı (Schmitt)', build: schmittTwilight },
  { group: GA, name: 'Pencere karşılaştırıcı (LM393)', build: windowComparator },
  { group: GA, name: 'Aktif alçak geçiren süzgeç (TL072)', build: activeLowPass },
  { group: GP, name: 'USB’den 12 V fan (XL6009 yükseltici)', build: xl6009Fan },
  { group: GP, name: 'Sabit akım ve sabit gerilim (XL4015)', build: xl4015CcCv },
  { group: GP, name: '24 V’tan 5 V düşürücü (MP1584)', build: mp1584Buck },
  { group: GP, name: 'IGBT ile 24 V lamba anahtarlama', build: igbtLamp },
  { group: GP, name: 'Tristörlü aşırı gerilim koruması (crowbar)', build: scrCrowbar },
  { group: GL, name: 'Kapı zili kartı (şeritli pertinaks)', build: () => bellBoard().c },
  { group: GL, name: 'Karanlık sensörü kartı (şeritli pertinaks)', build: () => darkBoard().c },
  { group: GL, name: '7805 regülatör kartı (şeritli pertinaks)', build: () => regBoard().c },
  { group: GL, name: '555 flaşör (şeritli pertinaks, şerit kesme)', build: () => flasherStrip().c },
  { group: GL, name: 'Arızalı 555 kartı: tamir et', build: () => faultyFlasher().c },
];

export const META = {};
/** Proje adları ve açıklamalarının İngilizcesi (i18n-extra.js'e bağlı) */
export const EN = {};
