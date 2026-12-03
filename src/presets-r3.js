// v1.16 projeleri: yeni eklenen parçaları (tristör, TL431, LM393, CD4093, çizgi sensörü…) tanıtan masa devreleri.
import { table } from './presets-extra.js';

/** Kapı açılınca çalan ve kapı kapansa bile susmayan alarm: SCR kapı darbesiyle mandallanır, yalnızca reset anahtarı susturur. */
function scrAlarm() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1.5 }, { x: -12, z: 0 }, 1);
  const reset = add('rocker', { closed: true }, { x: -6, z: -6 });
  const bz = add('buzzer', {}, { x: 0, z: -6 });
  const scr = add('scr', {}, { x: 5, z: 0 });
  const door = add('microswitch', { pressed: false }, { x: -6, z: 6 });
  const rg = add('resistor', { resistance: 1000 }, { x: 0, z: 6 });
  const rgk = add('resistor', { resistance: 10000 }, { x: 4, z: 8 }, 1);
  W(bat, '+', reset, 0, 'red');
  W(reset, 1, bz, '+', 'red');
  W(bz, '−', scr, 'A', 'red');
  W(scr, 'K', bat, '−', 'black');
  W(bat, '+', door, 'COM', 'red');
  W(door, 'NO', rg, 0, 'yellow');
  W(rg, 1, scr, 'G', 'yellow');
  W(scr, 'G', rgk, 0, 'yellow');
  W(rgk, 1, bat, '−', 'black');
  return c;
}

/** TL431 ile hassas 5 V: REF bölücüsü (10k/10k) katodu 2·2,495 V’ta tutar; voltmetre çıkışı gösterir. */
function tl431Ref() {
  const { c, add, W } = table();
  const src = add('barreljack', { voltage: 12 }, { x: -12, z: 0 }, 1);
  const rs = add('resistor', { resistance: 1000 }, { x: -6, z: -5 });
  const u = add('tl431', {}, { x: 2, z: 2 });
  const r1 = add('resistor', { resistance: 10000 }, { x: 7, z: -4 }, 1);
  const r2 = add('resistor', { resistance: 10000 }, { x: 7, z: 4 }, 1);
  const vm = add('voltmeter', {}, { x: 13, z: 0 }, 1);
  W(src, '+', rs, 0, 'red');
  W(rs, 1, u, 'KATOT', 'red');
  W(u, 'ANOT', src, '−', 'black');
  W(u, 'KATOT', r1, 0, 'orange');
  W(r1, 1, u, 'REF', 'yellow');
  W(u, 'REF', r2, 0, 'yellow');
  W(r2, 1, src, '−', 'black');
  W(u, 'KATOT', vm, '+', 'red');
  W(vm, '−', src, '−', 'black');
  return c;
}

/** Karanlık algılayıcı: LDR modülünün çıkışı LM393’ün − girişinde, eşik potansiyometreden + girişte; karanlıkta çıkış LOW olup LED’i yakar. */
function darkDetector() {
  const { c, add, W } = table();
  const usb = add('usbc', {}, { x: -14, z: 0 }, 1);
  const ldr = add('ldrmod', { lux: 2 }, { x: -7, z: -6 });
  const pot = add('potentiometer', { resistance: 10000, position: 50 }, { x: -7, z: 6 });
  const u = add('lm393', {}, { x: 2, z: 0 });
  const pu = add('resistor', { resistance: 10000 }, { x: 9, z: -6 }, 1);
  const led = add('led', { color: 'yellow' }, { x: 12, z: -6 }, 1);
  const rl = add('resistor', { resistance: 330 }, { x: 12, z: 0 }, 1);
  W(usb, 'VBUS', u, 'VCC', 'red');
  W(usb, 'GND', u, 'GND', 'black');
  W(usb, 'VBUS', ldr, '+', 'red');
  W(ldr, '−', usb, 'GND', 'black');
  W(ldr, 'S', u, 'IN1−', 'green');
  W(usb, 'VBUS', pot, 0, 'red');
  W(pot, 2, usb, 'GND', 'black');
  W(pot, 'Orta', u, 'IN1+', 'blue');
  W(usb, 'VBUS', pu, 0, 'red');
  W(pu, 1, u, 'OUT1', 'yellow');
  W(usb, 'VBUS', led, 'Anot', 'red');
  W(led, 'Katot', rl, 0, 'yellow');
  W(rl, 1, u, 'OUT1', 'yellow');
  return c;
}

/** Tek kapılı Schmitt osilatör: CD4093’ün bir girişi VDD’de, diğeri kondansatörde; çıkış dirençle kondansatörü doldurup boşaltır. f ≈ 1/(0,8·R·C). */
function schmittFlasher() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1.5 }, { x: -12, z: 0 }, 1);
  const u = add('cd4093', {}, { x: 0, z: 0 });
  const r = add('resistor', { resistance: 220000 }, { x: 0, z: -6 });
  const cap = add('electrolytic', { capacitance: 4.7, ratedVoltage: 16 }, { x: -5, z: 6 }, 1);
  const led = add('led', { color: 'green' }, { x: 8, z: 4 }, 1);
  const rl = add('resistor', { resistance: 1000 }, { x: 8, z: 8 }, 1);
  W(bat, '+', u, 'VDD', 'red');
  W(bat, '−', u, 'VSS', 'black');
  W(bat, '+', u, 'A', 'red');
  W(u, 'J', r, 0, 'yellow');
  W(r, 1, u, 'B', 'yellow');
  W(u, 'B', cap, '+', 'blue');
  W(cap, '−', bat, '−', 'black');
  W(u, 'J', led, 'Anot', 'green');
  W(led, 'Katot', rl, 0, 'green');
  W(rl, 1, bat, '−', 'black');
  for (const n of ['C', 'D', 'E', 'F', 'G', 'H']) W(u, n, bat, '−', 'black');
  return c;
}

/** Ses yükselteci: LM386 kazanç 20; girişte 200 Hz sinüs (10 mV), çıkış 220 µF üzerinden 8 Ω hoparlöre. */
function lm386Amp() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1.5 }, { x: -14, z: 0 }, 1);
  const fg = add('funcgen', { waveform: 'sine', freq: 200, amplitude: 0.02, offset: 0 }, { x: -10, z: 10 });
  const u = add('lm386', {}, { x: 0, z: 0 });
  const co = add('electrolytic', { capacitance: 220, ratedVoltage: 16 }, { x: 7, z: -4 }, 1);
  const sp = add('speaker', {}, { x: 12, z: 0 });
  W(bat, '+', u, 'VS', 'red');
  W(bat, '−', u, 'GND', 'black');
  W(u, 'IN−', bat, '−', 'black');
  W(fg, 0, u, 'IN+', 'yellow');
  W(fg, 1, bat, '−', 'black');
  W(u, 'OUT', co, '+', 'orange');
  W(co, '−', sp, 0, 'orange');
  W(sp, 1, bat, '−', 'black');
  return c;
}

export const R3_PROJECTS = [
  { group: 'Yeni parçalarla', name: 'Tristörlü kapı alarmı (mandallı)', build: scrAlarm },
  { group: 'Yeni parçalarla', name: 'TL431 hassas 5 V referans', build: tl431Ref },
  { group: 'Yeni parçalarla', name: 'Karanlık algılayıcı (LM393 + LDR modülü)', build: darkDetector },
  { group: 'Yeni parçalarla', name: 'Schmitt NAND flaşör (CD4093)', build: schmittFlasher },
  { group: 'Yeni parçalarla', name: 'Ses yükselteci (LM386)', build: lm386Amp },
];

export const R3_META = {
  'Tristörlü kapı alarmı (mandallı)': { lvl: 2, desc: 'Kapı (mikro switch) bir kez açılınca tristör tetiklenir ve buzzer kapı kapansa bile çalar; yalnızca rocker anahtarla sıfırlanır.' },
  'TL431 hassas 5 V referans': { lvl: 2, desc: 'TL431 ayarlı şönt referans: iki eşit dirençle çıkış 2 × 2,495 V = 4,99 V’ta sabit kalır; adaptör gerilimini değiştirip dene.' },
  'Karanlık algılayıcı (LM393 + LDR modülü)': { lvl: 2, desc: 'LM393 karşılaştırıcı LDR modülünün gerilimini potansiyometre eşiğiyle kıyaslar; ortam kararınca açık kollektör çıkış LED’i yakar.' },
  'Schmitt NAND flaşör (CD4093)': { lvl: 2, desc: 'Tek Schmitt NAND kapısı, bir direnç ve bir kondansatörle osilatör: histerezis sayesinde kondansatör iki eşik arasında dolup boşalır.' },
  'Ses yükselteci (LM386)': { lvl: 3, desc: 'LM386 küçük sinyali 20 kat yükseltir; çıkış VS/2 etrafında salınır ve kuplaj kondansatörüyle hoparlöre aktarılır.' },
};
