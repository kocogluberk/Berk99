// v1.16.2 Entegreler projeleri: katalogda olup hiçbir projede kullanılmayan entegreleri (74HC00/04/86/74, CD4017,
// LM339, PC817, L293D) ve 555'in farklı kiplerini tanıtan masa devreleri.
import { table } from './presets-extra.js';

const G = 'Entegreler';

/** 555 kararlı tek atım: buton TRIG'i bir an GND'ye çeker, çıkış T ≈ 1,1·R·C ≈ 1,1 sn HIGH kalır. */
function mono555() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1 }, { x: -14, z: 0 }, 1);
  const t = add('ne555', {}, { x: 0, z: 0 });
  const rt = add('resistor', { resistance: 100000 }, { x: -6, z: -7 }, 1);
  const ct = add('electrolytic', { capacitance: 10, ratedVoltage: 16 }, { x: 4, z: -7 }, 1);
  const pu = add('resistor', { resistance: 10000 }, { x: -8, z: 7 }, 1);
  const btn = add('button', {}, { x: -4, z: 8 });
  const rl = add('resistor', { resistance: 330 }, { x: 8, z: 5 }, 1);
  const led = add('led', { color: 'green' }, { x: 11, z: 5 }, 1);
  W(bat, '+', t, 'VCC', 'red');
  W(bat, '+', t, 'RESET', 'red');
  W(t, 'GND', bat, '−', 'black');
  W(bat, '+', rt, 0, 'red');
  W(rt, 1, t, 'DIS', 'yellow');
  W(t, 'DIS', t, 'THR', 'yellow');
  W(t, 'THR', ct, '+', 'yellow');
  W(ct, '−', bat, '−', 'black');
  W(bat, '+', pu, 0, 'red');
  W(pu, 1, t, 'TRIG', 'blue');
  W(t, 'TRIG', btn, 0, 'blue');
  W(btn, 1, bat, '−', 'black');
  W(t, 'OUT', rl, 0, 'orange');
  W(rl, 1, led, 'Anot', 'orange');
  W(led, 'Katot', bat, '−', 'black');
  return c;
}

/** 555 ile görev oranı ayarı: şarj D1 + potun sol yarısından, deşarj D2 + sağ yarısından geçer; frekans sabit kalır, oran değişir. */
function pwm555() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1 }, { x: -15, z: 0 }, 1);
  const t = add('ne555', {}, { x: 0, z: 0 });
  const ra = add('resistor', { resistance: 1000 }, { x: -6, z: -7 }, 1);
  const pot = add('potentiometer', { resistance: 10000, position: 50 }, { x: -6, z: -12 });
  const d1 = add('diode', {}, { x: -10, z: 7 });
  const d2 = add('diode', {}, { x: -4, z: 7 }, 2);
  const ct = add('electrolytic', { capacitance: 47, ratedVoltage: 16 }, { x: -7, z: 11 }, 1);
  const rl = add('resistor', { resistance: 330 }, { x: 8, z: 5 }, 1);
  const led = add('led', { color: 'white' }, { x: 11, z: 5 }, 1);
  W(bat, '+', t, 'VCC', 'red');
  W(bat, '+', t, 'RESET', 'red');
  W(t, 'GND', bat, '−', 'black');
  W(bat, '+', ra, 0, 'red');
  W(ra, 1, t, 'DIS', 'yellow');
  W(t, 'DIS', pot, 'Orta', 'yellow');
  W(pot, 0, d1, 'Anot', 'yellow');
  W(d1, 'Katot', ct, '+', 'yellow');
  W(ct, '+', d2, 'Anot', 'blue');
  W(d2, 'Katot', pot, 2, 'blue');
  W(ct, '+', t, 'THR', 'yellow');
  W(t, 'THR', t, 'TRIG', 'yellow');
  W(ct, '−', bat, '−', 'black');
  W(t, 'OUT', rl, 0, 'orange');
  W(rl, 1, led, 'Anot', 'orange');
  W(led, 'Katot', bat, '−', 'black');
  return c;
}

/** Ortak 5 V besleme, bir 74HC/CD kapı entegresi ve kullanılmayan girişleri GND'ye bağlama */
function logicBench(type, used) {
  const k = table();
  const { add, W } = k;
  const usb = add('usbc', {}, { x: -16, z: 0 }, 1);
  const u = add(type, {}, { x: 0, z: 0 });
  W(usb, 'VBUS', u, 'VCC', 'red');
  W(u, 'GND', usb, 'GND', 'black');
  const inputs = { hc00: ['1A', '1B', '2A', '2B', '3A', '3B', '4A', '4B'], hc08: ['1A', '1B', '2A', '2B', '3A', '3B', '4A', '4B'], hc86: ['1A', '1B', '2A', '2B', '3A', '3B', '4A', '4B'], hc04: ['1A', '2A', '3A', '4A', '5A', '6A'] }[type];
  const unused = () => inputs.filter((n) => !used.includes(n)).forEach((n) => W(u, n, usb, 'GND', 'black'));
  return { ...k, usb, u, unused };
}

/** Giriş butonu: basınca 5 V, bırakınca 10k ile GND */
function inputButton(k, to, pin, pos) {
  const { add, W, usb } = k;
  const btn = add('button', {}, pos);
  const pd = add('resistor', { resistance: 10000 }, { x: pos.x, z: pos.z + 4 }, 1);
  W(usb, 'VBUS', btn, 0, 'red');
  W(btn, 1, to, pin, 'blue');
  W(to, pin, pd, 0, 'blue');
  W(pd, 1, usb, 'GND', 'black');
  return btn;
}

/** Çıkış LED'i: çıkış → 330 Ω → LED → GND */
function outputLed(k, from, pin, color, pos) {
  const { add, W, usb } = k;
  const rl = add('resistor', { resistance: 330 }, pos, 1);
  const led = add('led', { color }, { x: pos.x + 3, z: pos.z }, 1);
  W(from, pin, rl, 0, 'orange');
  W(rl, 1, led, 'Anot', 'orange');
  W(led, 'Katot', usb, 'GND', 'black');
  return led;
}

/** İki NAND kapısıyla SR mandal: S̅ ve R̅ normalde 10k ile HIGH; butona basınca LOW olur, Q durumunu hatırlar. R̅'deki kondansatör açılışta sıfırlar. */
function nandLatch() {
  const k = logicBench('hc00', ['1A', '1B', '2A', '2B']);
  const { c, add, W, usb, u } = k;
  W(u, '1B', u, '2Y', 'purple');
  W(u, '2B', u, '1Y', 'purple');
  const pin = (name, x, color) => {
    const pu = add('resistor', { resistance: 10000 }, { x, z: -8 }, 1);
    const btn = add('button', {}, { x, z: 8 });
    W(usb, 'VBUS', pu, 0, 'red');
    W(pu, 1, u, name, color);
    W(u, name, btn, 0, color);
    W(btn, 1, usb, 'GND', 'black');
  };
  pin('1A', -8, 'green'); // S̅ (SET)
  pin('2A', -4, 'blue'); // R̅ (RESET)
  // açılış sıfırlaması: kondansatör dolana kadar R̅ LOW kalır, mandal Q = 0 ile başlar
  const por = add('electrolytic', { capacitance: 10, ratedVoltage: 16 }, { x: -4, z: 13 }, 1);
  W(u, '2A', por, '+', 'blue');
  W(por, '−', usb, 'GND', 'black');
  outputLed(k, u, '1Y', 'red', { x: 7, z: -6 });
  outputLed(k, u, '2Y', 'blue', { x: 7, z: 6 });
  k.unused();
  return c;
}

/** Yarım toplayıcı: A ⊕ B = TOPLAM (74HC86), A · B = ELDE (74HC08). */
function halfAdder() {
  const k = logicBench('hc86', ['1A', '1B']);
  const { c, add, W, usb, u } = k;
  const and = add('hc08', {}, { x: 0, z: 10 });
  W(usb, 'VBUS', and, 'VCC', 'red');
  W(and, 'GND', usb, 'GND', 'black');
  inputButton(k, u, '1A', { x: -9, z: -10 });
  inputButton(k, u, '1B', { x: -5, z: -10 });
  W(u, '1A', and, '1A', 'blue');
  W(u, '1B', and, '1B', 'blue');
  outputLed(k, u, '1Y', 'green', { x: 8, z: -2 });
  outputLed(k, and, '1Y', 'red', { x: 8, z: 10 });
  k.unused();
  for (const n of ['2A', '2B', '3A', '3B', '4A', '4B']) W(and, n, usb, 'GND', 'black');
  return c;
}

/** NOT kapısı: buton girişi HIGH yapınca çıkış LOW olur ve LED söner. */
function notGate() {
  const k = logicBench('hc04', ['1A']);
  inputButton(k, k.u, '1A', { x: -8, z: -8 });
  outputLed(k, k.u, '1Y', 'yellow', { x: 7, z: -4 });
  k.unused();
  return k.c;
}

/** Saat kaynağı: 555 kararsız, R1 1k, R2 47k, C 10 µF (≈1,5 Hz) */
function clock555(k, vcc, gnd, x, z) {
  const { add, W } = k;
  const t = add('ne555', {}, { x, z });
  const ra = add('resistor', { resistance: 1000 }, { x: x - 4, z: z - 7 }, 1);
  const rb = add('resistor', { resistance: 47000 }, { x, z: z - 7 }, 1);
  const ct = add('electrolytic', { capacitance: 10, ratedVoltage: 16 }, { x, z: z + 7 }, 1);
  W(vcc[0], vcc[1], t, 'VCC', 'red');
  W(vcc[0], vcc[1], t, 'RESET', 'red');
  W(t, 'GND', gnd[0], gnd[1], 'black');
  W(vcc[0], vcc[1], ra, 0, 'red');
  W(ra, 1, t, 'DIS', 'yellow');
  W(t, 'DIS', rb, 0, 'yellow');
  W(rb, 1, t, 'THR', 'yellow');
  W(t, 'THR', t, 'TRIG', 'yellow');
  W(t, 'THR', ct, '+', 'yellow');
  W(ct, '−', gnd[0], gnd[1], 'black');
  return { t, ct, rb };
}

/** 74HC74 D flip-flop: Q̅ D'ye bağlı, her yükselen kenarda Q tersine döner → saatin yarı frekansı. */
function flipFlopDivider() {
  const k = table();
  const { c, add, W } = k;
  const usb = add('usbc', {}, { x: -18, z: 0 }, 1);
  k.usb = usb;
  const V = [usb, 'VBUS'];
  const GN = [usb, 'GND'];
  const { t } = clock555(k, V, GN, -8, 0);
  const ff = add('hc74', {}, { x: 4, z: 0 });
  W(usb, 'VBUS', ff, 'VCC', 'red');
  W(ff, 'GND', usb, 'GND', 'black');
  W(usb, 'VBUS', ff, '1CLR̅', 'red');
  W(usb, 'VBUS', ff, '1PRE̅', 'red');
  W(t, 'OUT', ff, '1CLK', 'purple');
  W(ff, '1Q̅', ff, '1D', 'purple');
  W(ff, '2CLK', usb, 'GND', 'black');
  W(ff, '2D', usb, 'GND', 'black');
  outputLed(k, t, 'OUT', 'yellow', { x: -2, z: 10 });
  outputLed(k, ff, '1Q', 'red', { x: 10, z: 6 });
  return c;
}

/** Elektronik zar: butona basılıyken INH LOW olur ve CD4017 hızlı sayar; Q6 sayacı sıfırlar, bırakınca bir LED yanık kalır. */
function dice() {
  const k = table();
  const { c, add, W } = k;
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1 }, { x: -18, z: 0 }, 1);
  const V = [bat, '+'];
  const GN = [bat, '−'];
  const { t, ct, rb } = clock555(k, V, GN, -9, 0);
  ct.props.capacitance = 4.7;
  rb.props.resistance = 10000;
  const ic = add('cd4017', {}, { x: 3, z: 0 });
  const pu = add('resistor', { resistance: 10000 }, { x: 0, z: -9 }, 1);
  const btn = add('button', {}, { x: 0, z: 10 });
  const rl = add('resistor', { resistance: 470 }, { x: 15, z: 8 }, 1);
  W(bat, '+', ic, 'VDD', 'red');
  W(ic, 'VSS', bat, '−', 'black');
  W(t, 'OUT', ic, 'CLK', 'purple');
  W(ic, 'Q6', ic, 'RST', 'blue');
  W(bat, '+', pu, 0, 'red');
  W(pu, 1, ic, 'INH', 'green');
  W(ic, 'INH', btn, 0, 'green');
  W(btn, 1, bat, '−', 'black');
  const cols = ['red', 'yellow', 'green', 'blue', 'white', 'orange'];
  ['Q0', 'Q1', 'Q2', 'Q3', 'Q4', 'Q5'].forEach((q, i) => {
    const led = add('led', { color: cols[i] }, { x: 9 + i * 1.6, z: -7 }, 1);
    W(ic, q, led, 'Anot', 'orange');
    W(led, 'Katot', rl, 0, 'black');
  });
  W(rl, 1, bat, '−', 'black');
  return c;
}

/** LM339 ile 4 kademeli gösterge: 5 eşit dirençli merdiven 1,8/3,6/5,4/7,2 V eşikleri verir; giriş eşiği aşınca açık kollektör çıkış LED'i yakar. */
function barMeter() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1 }, { x: -18, z: 0 }, 1);
  const u = add('lm339', {}, { x: 0, z: 0 });
  const pot = add('potentiometer', { resistance: 10000, position: 50 }, { x: -9, z: 9 });
  W(bat, '+', u, 'VCC', 'red');
  W(u, 'GND', bat, '−', 'black');
  W(bat, '+', pot, 2, 'red');
  W(pot, 0, bat, '−', 'black');
  const ladder = [0, 1, 2, 3, 4].map((i) => add('resistor', { resistance: 10000 }, { x: -12 + i * 3, z: -9 }, 1));
  W(bat, '+', ladder[0], 0, 'red');
  for (let i = 0; i < 4; i++) W(ladder[i], 1, ladder[i + 1], 0, 'yellow');
  W(ladder[4], 1, bat, '−', 'black');
  const cols = ['green', 'green', 'yellow', 'red'];
  for (let n = 1; n <= 4; n++) {
    // n. kademe eşiği: merdivende alttan n. düğüm (n·1,8 V)
    W(ladder[4 - n], 1, u, `IN${n}+`, 'yellow');
    W(pot, 'Orta', u, `IN${n}−`, 'blue');
    const r = add('resistor', { resistance: 1000 }, { x: 8, z: -9 + n * 3.5 }, 1);
    const led = add('led', { color: cols[n - 1] }, { x: 12, z: -9 + n * 3.5 }, 1);
    W(bat, '+', r, 0, 'red');
    W(r, 1, led, 'Anot', 'orange');
    W(led, 'Katot', u, `OUT${n}`, 'orange');
  }
  return c;
}

/** Optokuplör: giriş devresi (9 V pil) ile çıkış devresi (USB 5 V) arasında elektriksel bağ yok; ışıkla iletilir. */
function optoIsolation() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1 }, { x: -16, z: 0 }, 1);
  const btn = add('button', {}, { x: -9, z: -6 });
  const ri = add('resistor', { resistance: 1000 }, { x: -5, z: -6 });
  const ledIn = add('led', { color: 'red' }, { x: -6, z: 6 }, 1);
  const ok = add('pc817', {}, { x: 1, z: 0 });
  const usb = add('usbc', {}, { x: 16, z: 0 }, 3);
  const ro = add('resistor', { resistance: 470 }, { x: 8, z: -6 }, 1);
  const led = add('led', { color: 'green' }, { x: 11, z: -6 }, 1);
  W(bat, '+', btn, 0, 'red');
  W(btn, 1, ri, 0, 'red');
  W(ri, 1, ledIn, 'Anot', 'orange');
  W(ledIn, 'Katot', ok, 'Anot', 'orange');
  W(ok, 'Katot', bat, '−', 'black');
  W(usb, 'VBUS', ro, 0, 'red');
  W(ro, 1, led, 'Anot', 'green');
  W(led, 'Katot', ok, 'Kollektör', 'green');
  W(ok, 'Emiter', usb, 'GND', 'black');
  return c;
}

/** L293D H köprüsü: 1A/2A anahtarları motoru ileri, geri sürer ya da durdurur. Mantık 5 V USB'den, motor 9 V pilden. */
function motorDriver() {
  const { c, add, W } = table();
  const usb = add('usbc', {}, { x: -18, z: 0 }, 1);
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1 }, { x: 14, z: 8 }, 1);
  const u = add('l293d', {}, { x: 0, z: 0 });
  const m = add('motor', {}, { x: 12, z: -6 });
  W(usb, 'VBUS', u, 15, 'red'); // VCC1 (5 V)
  W(bat, '+', u, 7, 'red'); // VCC2 (motor)
  W(u, 3, usb, 'GND', 'black');
  W(u, 12, bat, '−', 'black');
  W(bat, '−', usb, 'GND', 'black');
  W(usb, 'VBUS', u, 0, 'red'); // EN1,2 etkin
  W(u, 8, usb, 'GND', 'black'); // EN3,4 kapalı
  W(u, 9, usb, 'GND', 'black');
  W(u, 14, usb, 'GND', 'black');
  [1, 6].forEach((pin, i) => {
    const sw = add('switch', { closed: false }, { x: -10 + i * 4, z: -9 });
    const pd = add('resistor', { resistance: 10000 }, { x: -10 + i * 4, z: 9 }, 1);
    W(usb, 'VBUS', sw, 0, 'red');
    W(sw, 1, u, pin, 'blue');
    W(u, pin, pd, 0, 'blue');
    W(pd, 1, usb, 'GND', 'black');
  });
  W(u, 2, m, 0, 'orange'); // 1Y
  W(m, 1, u, 5, 'orange'); // 2Y
  return c;
}

export const IC_PROJECTS = [
  { group: G, name: '555 tek atımlık zamanlayıcı', build: mono555 },
  { group: G, name: '555 ile PWM görev oranı', build: pwm555 },
  { group: G, name: 'NAND ile SR mandal (74HC00)', build: nandLatch },
  { group: G, name: 'Yarım toplayıcı (74HC86 + 74HC08)', build: halfAdder },
  { group: G, name: 'NOT kapısı evirici (74HC04)', build: notGate },
  { group: G, name: 'D flip-flop ile frekans bölücü (74HC74)', build: flipFlopDivider },
  { group: G, name: 'Elektronik zar (555 + CD4017)', build: dice },
  { group: G, name: '4 kademeli voltaj göstergesi (LM339)', build: barMeter },
  { group: G, name: 'Optokuplör ile yalıtım (PC817)', build: optoIsolation },
  { group: G, name: 'L293D ile motor yön kontrolü', build: motorDriver },
];

export const IC_META = {
  '555 tek atımlık zamanlayıcı': { lvl: 2, lesson: 'l4-555', desc: 'Monostable 555: butona bir kez dokun, LED yaklaşık 1,1·R·C ≈ 1,1 saniye yanıp kendiliğinden söner.' },
  '555 ile PWM görev oranı': { lvl: 3, lesson: 'l4-555', desc: 'İki diyot şarj ve deşarj yollarını ayırır; potansiyometre frekansı değiştirmeden LED’in yanık kalma oranını ayarlar.' },
  'NAND ile SR mandal (74HC00)': { lvl: 2, lesson: 'l6-flipflop', desc: 'Çapraz bağlı iki NAND kapısı bir bit hafıza oluşturur: SET butonu Q’yu yakar, RESET söndürür; bırakınca durum korunur.' },
  'Yarım toplayıcı (74HC86 + 74HC08)': { lvl: 2, lesson: 'l6-kapilar', desc: 'İki biti toplar: XOR kapısı toplamı, AND kapısı eldeyi verir. A ve B butonlarıyla doğruluk tablosunu dene.' },
  'NOT kapısı evirici (74HC04)': { lvl: 1, lesson: 'l6-kapilar', desc: 'Evirici girişin tersini verir: buton bırakıkken LED yanar, basınca söner.' },
  'D flip-flop ile frekans bölücü (74HC74)': { lvl: 3, lesson: 'l6-flipflop', desc: '555 saat üretir; Q̅ çıkışı D girişine bağlı flip-flop her kenarda durum değiştirir ve frekansı ikiye böler.' },
  'Elektronik zar (555 + CD4017)': { lvl: 3, lesson: 'l6-sayici', desc: 'Butona basılıyken sayaç 1’den 6’ya hızla döner; bıraktığın anda yanık kalan LED zarın sonucudur.' },
  '4 kademeli voltaj göstergesi (LM339)': { lvl: 3, lesson: 'l4-opamp', desc: 'Dört karşılaştırıcı, direnç merdiveninin eşikleriyle giriş gerilimini kıyaslar; potansiyometreyi çevirdikçe LED çubuğu dolar.' },
  'Optokuplör ile yalıtım (PC817)': { lvl: 2, desc: 'Giriş ve çıkış devreleri ayrı beslemeli; butona basınca optokuplörün içindeki IR LED ışığıyla çıkış transistörü iletir.' },
  'L293D ile motor yön kontrolü': { lvl: 2, lesson: 'l10-hkopru', desc: 'L293D H köprüsü: 1A’yı açınca motor bir yöne, 2A’yı açınca ters yöne döner; ikisi aynıyken durur.' },
};
