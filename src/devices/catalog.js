// "Cihazlar nasıl çalışır?" kataloğu: günlük elektronik cihazların çalışma ilkesi, blok şeması,
// içindeki elektronik parçalar ve (varsa) simülatörde açılabilen sadeleştirilmiş devresi.
// parts[].type kütüphanedeki parçayı gösterir (3B küçük resim + teknik kart); type yoksa yalnız ad ve görev yazılır.
// build: bu dosyadaki sadeleştirilmiş devre; project: aynı ilkeyi gösteren hazır projenin adı.
import { table } from '../presets-extra.js';
import { DEVICE_DETAILS } from './details.js';
import { MORE_DEVICES } from './more.js';

export const DEVICE_CATS = [
  ['home', 'Ev aletleri'],
  ['personal', 'Kişisel elektronik'],
  ['safety', 'Güvenlik ve bina'],
  ['energy', 'Enerji ve ulaşım'],
];

// ---------------------------------------------------------------- sadeleştirilmiş devreler

/** LED ampul: kapasitif düşürücü + köprü + filtre + LED dizisi (şebekeye bağlıdır, dokunma!) */
function ledBulb() {
  const { c, add, W } = table();
  const ac = add('acsource', { vrms: 230, freq: 50 }, { x: -14, z: 0 }, 1);
  const fuse = add('fuse', { rating: 0.5 }, { x: -9, z: -6 });
  const rin = add('resistor', { resistance: 470, ratedPower: 1 }, { x: -5, z: -6 });
  const cx = add('capacitor', { capacitance: 0.22, ratedVoltage: 400, kind: 'film' }, { x: -1, z: -6 });
  const bleed = add('resistor', { resistance: 470000 }, { x: -1, z: -10 });
  const br = add('bridge', {}, { x: 4, z: 0 });
  const cf = add('electrolytic', { capacitance: 22, ratedVoltage: 100 }, { x: 8, z: 6 }, 1);
  W(ac, 'L', fuse, 0, 'red');
  W(fuse, 1, rin, 0, 'red');
  W(rin, 1, cx, 0, 'red');
  W(rin, 1, bleed, 0, 'red');
  W(cx, 1, bleed, 1, 'red');
  W(cx, 1, br, 1, 'red');
  W(ac, 'N', br, 2, 'blue');
  W(br, '+', cf, '+', 'orange');
  W(br, '−', cf, '−', 'black');
  let prev = { comp: br, t: '+' };
  for (let i = 0; i < 4; i++) {
    const led = add('led', { color: 'white', size: 5 }, { x: 11 + i * 1.8, z: -4 }, 1);
    W(prev.comp, prev.t, led, 'Anot', 'orange');
    prev = { comp: led, t: 'Katot' };
  }
  W(prev.comp, prev.t, br, '−', 'black');
  return c;
}

/** Klasik telefon şarj adaptörü: trafo + köprü + filtre + 7805 → 5 V USB */
function charger() {
  const { c, add, W } = table();
  const ac = add('acsource', { vrms: 230, freq: 50 }, { x: -14, z: 0 }, 1);
  const tr = add('transformer', { ratio: 0.0522 }, { x: -8, z: 0 });
  const br = add('bridge', {}, { x: -2, z: -4 });
  const cf = add('electrolytic', { capacitance: 1000, ratedVoltage: 25 }, { x: 2, z: 2 }, 1);
  const reg = add('lm7805', {}, { x: 6, z: -4 });
  const co = add('electrolytic', { capacitance: 100, ratedVoltage: 16 }, { x: 9, z: 2 }, 1);
  const load = add('resistor', { resistance: 10, ratedPower: 5 }, { x: 13, z: 2 }, 1);
  const led = add('led', { color: 'green' }, { x: 16, z: -3 }, 1);
  const rl = add('resistor', { resistance: 330 }, { x: 16, z: 1 }, 1);
  const vm = add('voltmeter', {}, { x: 12, z: 8 });
  W(ac, 'L', tr, 'Primer 1', 'red');
  W(ac, 'N', tr, 'Primer 2', 'blue');
  W(tr, 'Sekonder 1', br, 1, 'yellow');
  W(tr, 'Sekonder 2', br, 2, 'yellow');
  W(br, '+', cf, '+', 'red');
  W(br, '−', cf, '−', 'black');
  W(cf, '+', reg, 'GİRİŞ', 'red');
  W(reg, 'GND', cf, '−', 'black');
  W(reg, 'ÇIKIŞ', co, '+', 'orange');
  W(co, '−', cf, '−', 'black');
  W(reg, 'ÇIKIŞ', load, 0, 'orange');
  W(load, 1, cf, '−', 'black');
  W(reg, 'ÇIKIŞ', led, 'Anot', 'orange');
  W(led, 'Katot', rl, 0, 'green');
  W(rl, 1, cf, '−', 'black');
  W(vm, '+', reg, 'ÇIKIŞ', 'red');
  W(vm, '−', cf, '−', 'black');
  return c;
}

/** TV kumandası: tuşa basınca kızılötesi LED ışık verir (gözle görünmez, telefon kamerasıyla görünür) */
function remote() {
  const { c, add, W } = table();
  const bat = add('battery', { model: 'custom', voltage: 3, internalR: 0.5 }, { x: -10, z: 0 }, 1);
  const btn = add('button', {}, { x: -4, z: -5 });
  const r = add('resistor', { resistance: 33 }, { x: 1, z: -5 });
  const ir = add('irled', {}, { x: 5, z: -1 }, 1);
  const ind = add('led', { color: 'red', size: 3 }, { x: 8, z: -1 }, 1);
  const ri = add('resistor', { resistance: 1000 }, { x: 8, z: 3 }, 1);
  W(bat, '+', btn, 0, 'red');
  W(btn, 1, r, 0, 'yellow');
  W(r, 1, ir, 'Anot', 'yellow');
  W(ir, 'Katot', bat, '−', 'black');
  W(btn, 1, ind, 'Anot', 'yellow');
  W(ind, 'Katot', ri, 0, 'red');
  W(ri, 1, bat, '−', 'black');
  return c;
}

/** Buzdolabı termostatı: NTC + karşılaştırıcı → röle → kompresör motoru */
function fridge() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: 12 }, { x: -15, z: 0 });
  const reg = add('lm7805', {}, { x: -10, z: -6 });
  const ntc = add('ntc', { temperature: 8 }, { x: -6, z: -1 }, 1);
  const rd = add('resistor', { resistance: 10000 }, { x: -6, z: 6 }, 1);
  const pot = add('potentiometer', { resistance: 10000, position: 30 }, { x: -1, z: 9 });
  const op = add('lm358', {}, { x: 2, z: 1 });
  const rel = add('relaymod', { trigger: 'high' }, { x: 9, z: -6 });
  const mot = add('motor', { resistance: 24, ratedPower: 8 }, { x: 15, z: -10 });
  W(ps, '+', reg, 'GİRİŞ', 'red');
  W(reg, 'GND', ps, '−', 'black');
  W(reg, 'ÇIKIŞ', op, 'VCC', 'orange');
  W(op, 'GND', ps, '−', 'black');
  W(reg, 'ÇIKIŞ', ntc, 0, 'orange');
  W(ntc, 1, rd, 0, 'yellow');
  W(rd, 1, ps, '−', 'black');
  W(ntc, 1, op, 'IN1+', 'yellow');
  W(reg, 'ÇIKIŞ', pot, 2, 'orange');
  W(pot, 0, ps, '−', 'black');
  W(pot, 'Orta', op, 'IN1−', 'green');
  W(op, 'OUT1', rel, 'IN', 'purple');
  W(reg, 'ÇIKIŞ', rel, 'VCC', 'orange');
  W(rel, 'GND', ps, '−', 'black');
  W(ps, '+', rel, 'COM', 'red');
  W(rel, 'NO', mot, 0, 'red');
  W(mot, 1, ps, '−', 'black');
  return c;
}

/** Duman / gaz dedektörü: sensör gerilimi eşiği geçince buzzer öter */
function smokeAlarm() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: 5 }, { x: -14, z: 0 });
  const mq = add('mq2', { ppm: 300 }, { x: -7, z: -6 });
  const pot = add('potentiometer', { resistance: 10000, position: 40 }, { x: -6, z: 8 });
  const op = add('lm358', {}, { x: 1, z: 1 });
  const bz = add('buzzer', {}, { x: 8, z: -6 });
  const led = add('led', { color: 'red' }, { x: 10, z: 2 }, 1);
  const rl = add('resistor', { resistance: 220 }, { x: 10, z: 6 }, 1);
  W(ps, '+', mq, 'VCC', 'red');
  W(mq, 'GND', ps, '−', 'black');
  W(ps, '+', op, 'VCC', 'red');
  W(op, 'GND', ps, '−', 'black');
  W(mq, 'AO', op, 'IN1+', 'green');
  W(ps, '+', pot, 2, 'red');
  W(pot, 0, ps, '−', 'black');
  W(pot, 'Orta', op, 'IN1−', 'yellow');
  W(op, 'OUT1', bz, '+', 'orange');
  W(bz, '−', ps, '−', 'black');
  W(op, 'OUT1', led, 'Anot', 'orange');
  W(led, 'Katot', rl, 0, 'red');
  W(rl, 1, ps, '−', 'black');
  return c;
}

/** Hareket sensörlü lamba: PIR çıkışı transistörle röleyi çeker, lamba yanar */
function motionLamp() {
  const { c, add, W } = table();
  const logic = add('dcsupply', { voltage: 5 }, { x: -14, z: -4 });
  const power = add('dcsupply', { voltage: 12 }, { x: -14, z: 8 });
  const pir = add('pir', { motion: false, hold: 3 }, { x: -7, z: -8 });
  const rb = add('resistor', { resistance: 1000 }, { x: -2, z: -4 });
  const q = add('npn', { model: 'BC547' }, { x: 2, z: -2 });
  const rel = add('relay', { coilVoltage: 5 }, { x: 6, z: -8 });
  const fd = add('diode', {}, { x: 6, z: -12 }, 2);
  const lamp = add('lamp', { resistance: 30, ratedPower: 5 }, { x: 11, z: 6 });
  W(logic, '+', pir, 'VCC', 'red');
  W(pir, 'GND', logic, '−', 'black');
  W(pir, 'OUT', rb, 0, 'yellow');
  W(rb, 1, q, 'B', 'yellow');
  W(q, 'E', logic, '−', 'black');
  W(logic, '+', rel, 'Bobin+', 'red');
  W(rel, 'Bobin−', q, 'C', 'orange');
  W(rel, 'Bobin−', fd, 'Anot', 'white');
  W(fd, 'Katot', rel, 'Bobin+', 'white');
  W(power, '+', rel, 'COM', 'red');
  W(rel, 'NO', lamp, 0, 'red');
  W(lamp, 1, power, '−', 'black');
  W(logic, '−', power, '−', 'black');
  return c;
}

/** Kapı zili: buton devreyi kapatır, buzzer öter, ışıklı tuşun LED'i yanar */
function doorbell() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1.5 }, { x: -10, z: 0 }, 1);
  const btn = add('button', {}, { x: -4, z: -5 });
  const bz = add('buzzer', {}, { x: 4, z: -5 });
  const led = add('led', { color: 'yellow' }, { x: 2, z: 4 }, 1);
  const rl = add('resistor', { resistance: 1000 }, { x: 6, z: 4 });
  W(bat, '+', btn, 0, 'red');
  W(btn, 1, bz, '+', 'yellow');
  W(bz, '−', bat, '−', 'black');
  W(bat, '+', led, 'Anot', 'red');
  W(led, 'Katot', rl, 0, 'yellow');
  W(rl, 1, bat, '−', 'black');
  return c;
}

/** Güneş enerjili bahçe lambası: gündüz panel pili doldurur, karanlıkta LDR transistörü açar */
function gardenLight() {
  const { c, add, W } = table();
  const pv = add('solar', { irradiance: 800, voc: 6, watts: 1 }, { x: -14, z: -4 });
  const d = add('schottky', {}, { x: -9, z: -8 });
  const bat = add('battery', { model: 'custom', voltage: 3.7, internalR: 0.3, realistic: true, capacity: 600, soc: 0.6 }, { x: -6, z: 4 }, 1);
  const r1 = add('resistor', { resistance: 22000 }, { x: 0, z: -6 }, 1);
  const ldr = add('ldr', { lux: 5000 }, { x: 0, z: 4 }, 1);
  const rb = add('resistor', { resistance: 4700 }, { x: 4, z: -1 });
  const q = add('npn', { model: 'BC547' }, { x: 8, z: 1 });
  const led = add('led', { color: 'white' }, { x: 11, z: -8 }, 1);
  const rl = add('resistor', { resistance: 47 }, { x: 11, z: -4 }, 1);
  W(pv, '+', d, 'Anot', 'red');
  W(d, 'Katot', bat, '+', 'red');
  W(pv, '−', bat, '−', 'black');
  W(bat, '+', r1, 0, 'red');
  W(r1, 1, ldr, 0, 'yellow');
  W(ldr, 1, bat, '−', 'black');
  W(r1, 1, rb, 0, 'yellow');
  W(rb, 1, q, 'B', 'yellow');
  W(bat, '+', led, 'Anot', 'red');
  W(led, 'Katot', rl, 0, 'red');
  W(rl, 1, q, 'C', 'red');
  W(q, 'E', bat, '−', 'black');
  return c;
}

/** Saç kurutma makinesi: termik sigorta + anahtar + ısıtıcı rezistans ∥ fan motoru */
function hairDryer() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: 12 }, { x: -14, z: 0 });
  const fuse = add('fuse', { rating: 3 }, { x: -8, z: -6 });
  const sw = add('switch', { closed: false }, { x: -3, z: -6 });
  const heat = add('resistor', { resistance: 10, ratedPower: 20 }, { x: 3, z: 0 }, 1);
  const fan = add('motor', { resistance: 20, ratedPower: 10 }, { x: 8, z: 0 });
  const am = add('ammeter', {}, { x: -3, z: 6 });
  W(ps, '+', fuse, 0, 'red');
  W(fuse, 1, sw, 0, 'red');
  W(sw, 1, am, '+', 'red');
  W(am, '−', heat, 0, 'red');
  W(am, '−', fan, 0, 'red');
  W(heat, 1, ps, '−', 'black');
  W(fan, 1, ps, '−', 'black');
  return c;
}

/** Otomatik kapı: hareket algılanınca servo kapıyı açar, 3 sn sonra kapatır */
const DOOR_CODE = `// PIR OUT -> 2, servo (kapı) -> 9, uyarı LED'i -> 13
#include <Servo.h>
Servo kapi;
unsigned long sonHareket = 0;
bool acik = false;

void setup() {
  kapi.attach(9);
  kapi.write(0);
  pinMode(2, INPUT);
  pinMode(13, OUTPUT);
  Serial.begin(9600);
  Serial.println("Otomatik kapi hazir");
}

void loop() {
  if (digitalRead(2) == HIGH) {
    sonHareket = millis();
    if (!acik) {
      acik = true;
      kapi.write(90);
      digitalWrite(13, HIGH);
      Serial.println("Hareket var: kapi aciliyor");
    }
  }
  if (acik && millis() - sonHareket > 3000) {
    acik = false;
    kapi.write(0);
    digitalWrite(13, LOW);
    Serial.println("Kapi kapandi");
  }
  delay(50);
}
`;
function autoDoor() {
  const { c, b, add, W } = table('uno', DOOR_CODE);
  const pir = add('pir', { motion: false, hold: 2 }, { x: -6, z: 10 });
  W(b, '5V', pir, 'VCC', 'red');
  W(pir, 'GND', b, 'GND', 'black');
  W(pir, 'OUT', b, '2', 'yellow');
  const sv = add('servo', {}, { x: 9, z: -10 });
  W(b, '5V', sv, '5V', 'red');
  W(sv, 'GND', b, 'GND', 'black');
  W(b, '9', sv, 'SİNYAL', 'orange');
  const r = add('resistor', { resistance: 220 }, { x: 3, z: -7 }, 1);
  const led = add('led', { color: 'yellow' }, { x: 3, z: -11 }, 1);
  W(b, '13', r, 1, 'orange');
  W(r, 0, led, 'Anot', 'orange');
  W(led, 'Katot', b, 'GND', 'black');
  return c;
}

// ---------------------------------------------------------------- katalog

const P = (name, role, type) => ({ name, role, type });

export const DEVICES = [
  {
    id: 'led-ampul',
    cat: 'home',
    icon: '💡',
    name: 'LED ampul',
    summary: 'Şebekenin 230 V alternatif akımını LED’lerin istediği küçük, sabit doğru akıma çevirir.',
    steps: [
      'Duy üzerinden 230 V AC gelir; sigorta direnci kısa devreye karşı korur.',
      'Ucuz ampullerde bir kondansatör (kapasitif düşürücü) akımı birkaç on mA ile sınırlar; kaliteli ampullerde bu işi küçük bir sabit akım sürücü entegresi yapar.',
      'Köprü diyot AC’yi tek yönlü akıma çevirir, elektrolitik kondansatör dalgalanmayı düzeltir (titreşimi azaltır).',
      'Seri bağlı LED’ler ışık verir; alüminyum gövde ısıyı dışarı atar.',
    ],
    blocks: [
      ['230 V AC'],
      ['Sigorta direnci', 'fuse'],
      ['Akım sınırlama', 'capacitor'],
      ['Köprü doğrultucu', 'bridge'],
      ['Filtre', 'electrolytic'],
      ['LED dizisi', 'led'],
    ],
    parts: [
      P('Sigorta / sigorta direnci', 'Arıza olursa açılıp yangını önler.', 'fuse'),
      P('Kondansatör (X2 sınıfı)', 'AC’de direnç gibi davranıp akımı sınırlar, ısınmadan.', 'capacitor'),
      P('Köprü diyot', 'Dört diyotla AC’yi doğru akıma çevirir.', 'bridge'),
      P('Elektrolitik kondansatör', 'Gerilimi düzleştirir; titreşimi (flicker) azaltır.', 'electrolytic'),
      P('Yüksek parlaklıkta LED’ler', 'Elektriği doğrudan ışığa çevirir; akkor ampulün ~1/7 enerjisini harcar.', 'led'),
      P('Boşaltma direnci', 'Ampul söndüğünde kondansatördeki yükü boşaltır.', 'resistor'),
      P('Alüminyum ısı kartı', 'LED’lerin ısısını gövdeye taşır; LED ömrünü belirler.'),
    ],
    safety: 'Kapasitif düşürücülü devrelerin her noktası şebeke gerilimindedir: açık ampule asla dokunma, yalnız simülatörde incele.',
    fact: '9 W’lık bir LED ampul, 60 W’lık akkor ampul kadar ışık verir.',
    build: ledBulb,
  },
  {
    id: 'sarj-aleti',
    cat: 'personal',
    icon: '🔌',
    name: 'Telefon şarj adaptörü',
    summary: '230 V AC’yi telefonun istediği 5 V doğru akıma düşürür ve kullanıcıyı şebekeden yalıtır.',
    steps: [
      'Eski tip adaptörlerde ağır bir trafo gerilimi ~12 V AC’ye düşürür ve şebekeden yalıtır.',
      'Köprü diyot doğrultur, büyük bir kondansatör filtreler.',
      'Regülatör (7805) çıkışı tam 5 V’ta sabit tutar.',
      'Bugünkü hafif adaptörler anahtarlamalı güç kaynağıdır (SMPS): şebekeyi önce doğrultur, MOSFET ile saniyede on binlerce kez anahtarlar, küçük bir yüksek frekans trafosuyla düşürür; optokuplör çıkışı ölçüp geri bildirim verir.',
    ],
    blocks: [
      ['230 V AC'],
      ['Trafo', 'transformer'],
      ['Köprü doğrultucu', 'bridge'],
      ['Filtre', 'electrolytic'],
      ['Regülatör', 'lm7805'],
      ['USB 5 V'],
    ],
    parts: [
      P('Transformatör', 'Gerilimi düşürür ve kullanıcıyı şebekeden yalıtır.', 'transformer'),
      P('Köprü diyot', 'AC’yi doğrultur.', 'bridge'),
      P('Elektrolitik kondansatör', 'Doğrultulmuş gerilimi düzleştirir.', 'electrolytic'),
      P('7805 regülatör', 'Çıkışı 5 V’ta sabit tutar.', 'lm7805'),
      P('MOSFET (SMPS’de)', 'Yüksek frekansta anahtarlama yapar; verimin sırrı.', 'nmos'),
      P('Optokuplör (SMPS’de)', 'Çıkış gerilimini ışıkla, yalıtarak birinci tarafa bildirir.', 'pc817'),
      P('Sigorta', 'İç arızada adaptörü güvenle keser.', 'fuse'),
    ],
    safety: 'Şebeke tarafı (trafonun birincil sargısı) hayati tehlikelidir; kendi deneylerinde 12 V veya daha düşük kaynak kullan.',
    fact: 'Anahtarlamalı adaptörler aynı gücü verirken eski trafolu adaptörlerin yaklaşık onda biri ağırlığındadır.',
    build: charger,
  },
  {
    id: 'kumanda',
    cat: 'personal',
    icon: '📺',
    name: 'TV kumandası',
    summary: 'Tuşa basınca kızılötesi LED’den kodlanmış ışık darbeleri gönderir; televizyondaki alıcı bu kodu çözer.',
    steps: [
      'Tuşlar iletken kauçukla devre kartındaki pedleri kısa devre eder.',
      'Küçük bir mikrodenetleyici hangi tuşa basıldığını bulur ve ona özel bir kod (ör. NEC protokolü) üretir.',
      'Kod, 38 kHz’lik taşıyıcıyla yanıp sönen kızılötesi LED’le (940 nm) gönderilir.',
      'Televizyondaki IR alıcı yalnız 38 kHz’lik ışığı süzer ve kodu işlemcisine iletir.',
    ],
    blocks: [
      ['Tuş takımı', 'button'],
      ['Mikrodenetleyici'],
      ['Transistör sürücü', 'npn'],
      ['IR LED', 'irled'],
      ['TV’deki IR alıcı', 'irrecv'],
    ],
    parts: [
      P('Tuşlar (iletken kauçuk)', 'Basınca iki pedi birleştirir.', 'button'),
      P('Kızılötesi LED', 'Gözle görünmeyen 940 nm ışık yayar.', 'irled'),
      P('Transistör', 'LED’e kısa ama güçlü akım darbeleri verir.', 'npn'),
      P('Kristal / rezonatör', 'Mikrodenetleyiciye ve 38 kHz taşıyıcıya doğru zaman verir.'),
      P('IR alıcı modül (TV’de)', '38 kHz’lik ışığı süzüp dijital sinyale çevirir.', 'irrecv'),
      P('2 × AA pil', '3 V besleme.', 'battery'),
    ],
    safety: 'Güvenlidir. İpucu: telefon kamerasını kumandaya tutup tuşa basarsan IR LED’in yanıp söndüğünü görebilirsin.',
    fact: 'Bir kumanda pilleri yıllarca dayanır çünkü işlemci tuşa basılmadıkça derin uykudadır.',
    build: remote,
  },
  {
    id: 'buzdolabi',
    cat: 'home',
    icon: '🧊',
    name: 'Buzdolabı termostatı',
    summary: 'İç sıcaklığı ölçer; ayarlanan değerin üstüne çıkınca kompresörü çalıştırır, soğuyunca durdurur.',
    steps: [
      'NTC termistör iç sıcaklığı ölçer: sıcaklık arttıkça direnci düşer.',
      'Karşılaştırıcı (op-amp) bu gerilimi düğmeyle ayarlanan eşikle karşılaştırır.',
      'Eşik aşılınca röle kompresör motorunu çalıştırır; soğutucu gaz ısıyı dışarı taşır.',
      'Sıcaklık düşünce röle bırakır. Gerçek termostatlarda histerezis motorun sık aç-kapa yapmasını önler.',
    ],
    blocks: [
      ['NTC sensör', 'ntc'],
      ['Karşılaştırıcı', 'lm358'],
      ['Röle', 'relaymod'],
      ['Kompresör', 'motor'],
    ],
    parts: [
      P('NTC termistör', 'Sıcaklığı dirence çevirir.', 'ntc'),
      P('Op-amp karşılaştırıcı', 'Ölçülen ve istenen sıcaklığı karşılaştırır.', 'lm358'),
      P('Ayar düğmesi', 'Eşik gerilimini belirler.', 'potentiometer'),
      P('Röle', 'Küçük sinyalle kompresörün büyük akımını anahtarlar.', 'relaymod'),
      P('Kompresör motoru', 'Soğutucu gazı sıkıştırıp dolaştırır.', 'motor'),
      P('Kapı anahtarı + iç lamba', 'Kapı açılınca lambayı yakar.', 'switch'),
      P('İnverter kart (yeni modeller)', 'Kompresör hızını ayarlayarak enerji tasarrufu sağlar.'),
    ],
    safety: 'Kompresör şebekeyle çalışır; simülasyonda 12 V motorla temsil edilir.',
    fact: 'İnverter kompresörlü buzdolapları motoru durdurup kalkmak yerine yavaşlatır; bu %30’a varan tasarruf sağlar.',
    build: fridge,
  },
  {
    id: 'mikrodalga',
    cat: 'home',
    icon: '🍲',
    name: 'Mikrodalga fırın',
    summary: 'Magnetron 2,45 GHz’lik mikrodalga üretir; bu dalgalar yemekteki su moleküllerini titreştirerek ısıtır.',
    steps: [
      'Yüksek gerilim trafosu şebekeyi ~2000 V’a yükseltir.',
      'Yüksek gerilim diyotu ve kondansatörü bu gerilimi ~4000 V’a katlar.',
      'Magnetron bu gerilimle 2,45 GHz mikrodalga üretir; dalga kılavuzu bunu pişirme bölmesine yollar.',
      'Kontrol kartı süreyi sayar, kapı anahtarları kapı açılınca magnetronu anında keser.',
    ],
    blocks: [
      ['230 V AC'],
      ['Kontrol kartı + röle', 'relay'],
      ['YG trafo', 'transformer'],
      ['YG diyot + kondansatör', 'diode'],
      ['Magnetron'],
      ['Pişirme bölmesi'],
    ],
    parts: [
      P('Yüksek gerilim trafosu', 'Gerilimi binlerce volta yükseltir.', 'transformer'),
      P('Yüksek gerilim diyotu', 'Gerilim katlayıcının parçası.', 'diode'),
      P('Yüksek gerilim kondansatörü', 'Kapatılsa bile ölümcül yük tutabilir!', 'capacitor'),
      P('Magnetron', 'Elektronları manyetik alanda döndürerek mikrodalga üretir.'),
      P('Röle', 'Kontrol kartının komutuyla yüksek gücü anahtarlar.', 'relay'),
      P('Kapı emniyet anahtarları', 'Kapı açıksa çalışmayı engeller.', 'switch'),
      P('Termik sigorta', 'Aşırı ısınmada devreyi keser.', 'fuse'),
      P('Döner tabla motoru', 'Yemeği eşit ısıtmak için çevirir.', 'motor'),
    ],
    safety: 'Mikrodalga fırını asla açma: fişten çekilse bile yüksek gerilim kondansatörü ölümcül yük tutabilir.',
    fact: 'Kapıdaki metal ızgaranın delikleri 12 cm’lik mikrodalgadan çok küçük olduğu için dalgaları içeride tutar ama ışığı geçirir.',
    project: 'Trafo + doğrultucu (osiloskop)',
    simNote: 'Benzer ilke: trafo, diyot ve kondansatörle gerilim dönüştürme (düşük gerilimde).',
  },
  {
    id: 'sac-kurutma',
    cat: 'home',
    icon: '💨',
    name: 'Saç kurutma makinesi',
    summary: 'Bir fan havayı üfler, rezistans tel bu havayı ısıtır; termik sigorta aşırı ısınmayı önler.',
    steps: [
      'Anahtar kapanınca akım termik sigortadan geçer.',
      'Krom-nikel rezistans tel yüksek akımla kızarak ısınır (P = I²·R).',
      'Küçük bir DC motor, köprü diyot üzerinden beslenip fanı döndürür.',
      'Hava akışı durursa tel aşırı ısınır; termik sigorta ya da bimetal anahtar devreyi keser.',
    ],
    blocks: [
      ['Fiş'],
      ['Termik sigorta', 'fuse'],
      ['Anahtar', 'switch'],
      ['Rezistans', 'resistor'],
      ['Fan motoru', 'motor'],
    ],
    parts: [
      P('Rezistans teli', 'Elektriği ısıya çevirir.', 'resistor'),
      P('DC fan motoru', 'Havayı üfler.', 'motor'),
      P('Köprü diyot', 'Fan motoru için AC’yi DC’ye çevirir.', 'bridge'),
      P('Termik sigorta / bimetal', 'Aşırı ısınmada akımı keser.', 'fuse'),
      P('Kademe anahtarı', 'Sıcaklık ve hız seçimi.', 'switch'),
      P('Diyot (yarım güç kademesi)', 'AC’nin yarısını keserek gücü yarıya indirir.', 'diode'),
    ],
    safety: 'Islak elle kullanma; makineyi suya yakın prizde çalıştırma (kaçak akım rölesi hayat kurtarır).',
    fact: 'Basit bir “düşük” kademesi tek bir diyottur: AC’nin yarı dalgasını keser, güç yarıya iner.',
    build: hairDryer,
  },
  {
    id: 'camasir-makinesi',
    cat: 'home',
    icon: '🧺',
    name: 'Çamaşır makinesi',
    summary: 'Bir kontrol kartı motoru iki yöne döndürür, su vanalarını, ısıtıcıyı ve pompayı programa göre sırayla çalıştırır.',
    steps: [
      'Kapı kilidi kapanınca kart su giriş vanasını açar; basınç sensörü su seviyesini ölçer.',
      'NTC ile ölçülen su istenen sıcaklığa kadar rezistansla ısıtılır.',
      'Motor sürücü tamburu bir sağa bir sola döndürür (H-köprü / triyak); sıkmada hızı 1000 devrin üstüne çıkar.',
      'Tahliye pompası kirli suyu boşaltır; Hall sensörü ya da takojeneratör tambur hızını ölçer.',
    ],
    blocks: [
      ['Program düğmesi'],
      ['Kontrol kartı', 'uno'],
      ['Motor sürücü', 'l298n'],
      ['Tambur motoru', 'motor'],
      ['Isıtıcı + NTC', 'ntc'],
      ['Pompa + vana', 'solenoid'],
    ],
    parts: [
      P('Mikrodenetleyici kart', 'Programı adım adım yürütür.', 'uno'),
      P('Motor sürücü', 'Motoru iki yöne ve farklı hızlarda döndürür.', 'l298n'),
      P('Tambur motoru', 'Çamaşırı döndürür.', 'motor'),
      P('NTC sensör', 'Su sıcaklığını ölçer.', 'ntc'),
      P('Selenoid vana', 'Su girişini açıp kapatır.', 'solenoid'),
      P('Hall sensörü', 'Tambur hızını ölçer.', 'hall'),
      P('Röle', 'Isıtıcıyı ve pompayı anahtarlar.', 'relay'),
      P('Kapı kilidi (PTC’li)', 'Su varken kapının açılmasını engeller.'),
    ],
    safety: 'Su ve şebeke bir arada: makine mutlaka topraklı prize takılmalı.',
    fact: 'Fırçasız (inverter) motorlu makineler tamburu doğrudan döndürür; kayış yoktur, daha sessizdir.',
    project: 'L298N ile iki motor',
    simNote: 'Benzer ilke: H-köprü sürücüyle motoru iki yöne döndürme.',
  },
  {
    id: 'akilli-telefon',
    cat: 'personal',
    icon: '📱',
    name: 'Akıllı telefon',
    summary: 'Cebinde bir bilgisayar: işlemci, bellek, ekran, pil, kameralar, telsizler ve onlarca sensör tek bir kartta.',
    steps: [
      'Li-ion pil güç yönetim entegresine (PMIC) enerji verir; PMIC her bölüme ayrı gerilim üretir.',
      'Ana işlemci (SoC) uygulamaları çalıştırır, ekrana görüntü gönderir.',
      'İvmeölçer ve jiroskop telefonun duruşunu ölçer: ekran döner, adımlar sayılır.',
      'Manyetometre pusulayı, ışık sensörü ekran parlaklığını, yakınlık sensörü görüşmede ekranı kapatmayı sağlar.',
      'Modem, Wi-Fi ve Bluetooth radyoları antenlerle iletişim kurar; GPS uydulardan konum bulur.',
    ],
    blocks: [
      ['Li-ion pil', 'tp4056'],
      ['Güç yönetimi', 'lm2596'],
      ['İşlemci (SoC)', 'esp32'],
      ['Sensörler', 'mpu6050'],
      ['Ekran', 'oled'],
      ['Radyolar', 'hc05'],
    ],
    parts: [
      P('Li-ion pil ve şarj devresi', 'Enerjiyi depolar, güvenli şarj eder.', 'tp4056'),
      P('İvmeölçer + jiroskop', 'Eğimi ve dönmeyi ölçer.', 'mpu6050'),
      P('Manyetometre (pusula)', 'Dünyanın manyetik alanını ölçer.', 'qmc5883'),
      P('GPS alıcısı', 'Uydu sinyallerinden konum hesaplar.', 'neo6m'),
      P('Ortam ışığı sensörü', 'Ekran parlaklığını ayarlar.', 'bh1750'),
      P('Titreşim motoru', 'Sessiz modda titreşir.', 'vibmotor'),
      P('Bluetooth / Wi-Fi radyosu', 'Kablosuz iletişim.', 'hc05'),
      P('Hoparlör ve mikrofon', 'Sesi elektriğe, elektriği sese çevirir.', 'speaker'),
      P('Dokunmatik ekran', 'Parmağın değiştirdiği kapasiteyi algılar.', 'touch'),
    ],
    safety: 'Şişmiş Li-ion pili delme ya da ısıtma: yangın çıkarabilir.',
    fact: 'Telefondaki ivmeölçer, simülatördeki MPU6050’nin çok küçük bir kardeşidir; aynı MEMS ilkesiyle çalışır.',
    project: 'MPU6050 su terazisi',
    simNote: 'Benzer ilke: ivmeölçerle eğimi ölçen su terazisi.',
  },
  {
    id: 'kulaklik',
    cat: 'personal',
    icon: '🎧',
    name: 'Kablosuz kulaklık',
    summary: 'Telefondan Bluetooth ile gelen dijital sesi çözer, küçük bir hoparlörü süren sinyale dönüştürür.',
    steps: [
      'Bluetooth radyosu telefondan sıkıştırılmış ses verisini (ör. AAC) alır.',
      'Ses işlemcisi veriyi açar; DAC dijital sayıları analog gerilime çevirir.',
      'Küçük bir amfi hoparlör bobinini sürer; mıknatısın içindeki bobin zarı titreştirir.',
      'Mikrofonlar gürültü engelleme için ortam sesini dinler; Li-ion pil şarj kutusundan dolar.',
    ],
    blocks: [
      ['Bluetooth radyo', 'hc05'],
      ['Ses işlemcisi'],
      ['DAC + amfi'],
      ['Hoparlör', 'speaker'],
    ],
    parts: [
      P('Bluetooth modülü', 'Kablosuz ses verisini alır.', 'hc05'),
      P('Hoparlör (sürücü)', 'Elektrik sinyalini sese çevirir.', 'speaker'),
      P('Mikrofon', 'Sesli görüşme ve gürültü engelleme.', 'soundsensor'),
      P('Li-ion pil + şarj devresi', 'Birkaç saatlik enerji.', 'tp4056'),
      P('Dokunmatik kontrol', 'Dokunarak durdur/oynat.', 'touch'),
      P('Hall sensörü', 'Kutunun kapağı kapanınca kulaklığı kapatır.', 'hall'),
    ],
    safety: 'Yüksek seste uzun süre dinlemek kalıcı işitme kaybı yapar; %60 kuralı: en fazla %60 ses, 60 dakika.',
    fact: 'Aktif gürültü engelleme, ortam sesinin tersini (ters fazını) üretip onu sönümler.',
    project: 'Bluetooth ile LED (HC-05)',
    simNote: 'Benzer ilke: Bluetooth modülüyle kablosuz veri alma.',
  },
  {
    id: 'dijital-termometre',
    cat: 'personal',
    icon: '🌡️',
    name: 'Dijital ateş ölçer',
    summary: 'Ucundaki sıcaklık sensörünün gerilimini ölçer, dereceye çevirip ekranda gösterir.',
    steps: [
      'Uçtaki termistör ya da sıcaklık entegresi vücut ısısına göre gerilim verir.',
      'Mikrodenetleyicinin ADC’si bu gerilimi sayıya çevirir.',
      'Yazılım kalibrasyon tablosuyla dereceyi hesaplar; değer artık değişmeyince bip sesi verir.',
      'Sonuç LCD’de gösterilir.',
    ],
    blocks: [
      ['Sıcaklık sensörü', 'lm35'],
      ['ADC + işlemci', 'uno'],
      ['LCD ekran', 'lcd'],
      ['Bip', 'buzzer'],
    ],
    parts: [
      P('Sıcaklık sensörü', 'Sıcaklığı gerilime çevirir.', 'lm35'),
      P('Mikrodenetleyici', 'Ölçer, hesaplar, gösterir.', 'uno'),
      P('LCD ekran', 'Sonucu yazar.', 'lcd'),
      P('Buzzer', 'Ölçüm bitince bip.', 'buzzer'),
      P('Düğme pil', 'Uzun ömürlü 1,5 V besleme.', 'battery'),
    ],
    safety: 'Güvenlidir. Kızılötesi (temassız) modeller ise alnın yaydığı ısı ışınımını ölçer.',
    fact: 'Ölçüm “bip” ile biter çünkü cihaz değerin artık değişmediğini (dengeye geldiğini) anlar.',
    project: 'Termometre (LM35 + LCD)',
    simNote: 'Aynı ilke: LM35 sensörü + Arduino + LCD.',
  },
  {
    id: 'duman-dedektoru',
    cat: 'safety',
    icon: '🔥',
    name: 'Duman / gaz dedektörü',
    summary: 'Havadaki duman ya da gazı algılayınca yüksek sesli alarm verir.',
    steps: [
      'Optik dedektörlerde karanlık bir odacıkta IR LED ve fotodiyot vardır; duman girince ışık saçılır ve fotodiyota ulaşır.',
      'Gaz dedektörlerinde ısıtılmış bir sensörün (MQ serisi) direnci gaz varken düşer.',
      'Karşılaştırıcı sensör sinyalini eşikle karşılaştırır.',
      'Eşik aşılınca 85 dB’lik buzzer öter; LED yanıp söner.',
    ],
    blocks: [
      ['Duman/gaz sensörü', 'mq2'],
      ['Karşılaştırıcı', 'lm358'],
      ['Alarm', 'buzzer'],
      ['Uyarı LED’i', 'led'],
    ],
    parts: [
      P('Gaz / duman sensörü', 'Havadaki yanıcı gaz ve dumanı algılar.', 'mq2'),
      P('IR LED + fototransistör (optik tip)', 'Dumanın saçtığı ışığı algılar.', 'phototr'),
      P('Karşılaştırıcı', 'Eşik aşılınca çıkışı değiştirir.', 'lm358'),
      P('Eşik ayarı', 'Duyarlılığı belirler.', 'potentiometer'),
      P('Buzzer', 'Yüksek sesli alarm.', 'buzzer'),
      P('9 V pil', 'Elektrik kesilse de çalışır.', 'battery'),
    ],
    safety: 'Ayda bir test düğmesine bas; pili yılda bir değiştir. Gaz kokusu alırsan elektrik anahtarlarına dokunma.',
    fact: 'Optik duman dedektörleri için için yanan yangınları, iyonizasyon tipleri alevli yangınları daha erken fark eder.',
    build: smokeAlarm,
  },
  {
    id: 'hareket-lambasi',
    cat: 'safety',
    icon: '🚶',
    name: 'Hareket sensörlü lamba',
    summary: 'İnsan vücudunun yaydığı kızılötesi ısıyı algılayınca lambayı yakar, bir süre sonra söndürür.',
    steps: [
      'PIR sensördeki piroelektrik eleman kızılötesi ısıdaki değişimi algılar; Fresnel merceği görüş alanını bölgelere ayırır.',
      'Sensör kartı hareket görünce çıkışını birkaç saniye HIGH tutar.',
      'Bu sinyal röleyi (ya da triyakı) çeker ve lamba yanar.',
      'Birçok modelde bir LDR gündüz çalışmayı engeller.',
    ],
    blocks: [
      ['PIR sensör', 'pir'],
      ['Transistör', 'npn'],
      ['Röle', 'relay'],
      ['Lamba', 'lamp'],
    ],
    parts: [
      P('PIR hareket sensörü', 'Hareket eden sıcak cisimleri algılar.', 'pir'),
      P('LDR', 'Yalnız karanlıkta çalışmasını sağlar.', 'ldr'),
      P('Transistör', 'Sensörün zayıf çıkışıyla röle bobinini sürer.', 'npn'),
      P('Röle + koruma diyotu', 'Lambanın akımını anahtarlar; diyot bobinin ters gerilim darbesini söndürür.', 'relay'),
      P('Lamba', 'Aydınlatma.', 'lamp'),
      P('Süre ayar trimpotu', 'Lambanın ne kadar yanık kalacağını belirler.', 'potentiometer'),
    ],
    safety: 'Duvara monte modeller şebekeye bağlanır; montajı sigorta kapatılıp yapılmalı.',
    fact: 'PIR sensör sabit duran bir kişiyi göremez: yalnız ısıdaki değişimi algılar.',
    build: motionLamp,
  },
  {
    id: 'kapi-zili',
    cat: 'safety',
    icon: '🔔',
    name: 'Kapı zili',
    summary: 'Düğmeye basınca devre kapanır, zil ya da elektronik melodi çalar.',
    steps: [
      'Basit zillerde düğme devreyi kapatır, elektromıknatıs bir tokmağı metal çana vurdurur.',
      'Elektronik zillerde düğme bir melodi entegresini tetikler; küçük bir amfi hoparlörü sürer.',
      'Kablosuz modellerde düğmedeki verici radyo sinyali yollar, içerideki alıcı zili çalar.',
      'Işıklı düğmelerde küçük bir LED, karanlıkta düğmeyi bulmayı kolaylaştırır.',
    ],
    blocks: [
      ['Düğme', 'button'],
      ['Melodi entegresi'],
      ['Buzzer / hoparlör', 'buzzer'],
    ],
    parts: [
      P('Düğme', 'Devreyi kapatır.', 'button'),
      P('Buzzer / hoparlör', 'Sesi üretir.', 'buzzer'),
      P('Elektromıknatıs (mekanik zil)', 'Tokmağı çana çeker.', 'solenoid'),
      P('LED', 'Işıklı düğme.', 'led'),
      P('Kablosuz alıcı-verici (kablosuz zil)', 'Düğme ile zil arasında radyo bağlantısı.', 'nrf24'),
    ],
    safety: 'Pilli ve düşük gerilimli zil devreleri güvenlidir; trafo beslemeli eski ziller şebekeye bağlıdır.',
    fact: 'Klasik “ding-dong”, iki farklı uzunluktaki metal çubuğa sırayla vuran tek bir elektromıknatısın sesidir.',
    build: doorbell,
  },
  {
    id: 'otomatik-kapi',
    cat: 'safety',
    icon: '🚪',
    name: 'Otomatik kapı',
    summary: 'Hareket sensörü birini görünce motor kapıyı açar; kimse kalmayınca birkaç saniye sonra kapatır.',
    steps: [
      'Kapı üstündeki radar ya da PIR sensör yaklaşan kişiyi algılar.',
      'Kontrol kartı motora “aç” komutu verir; uç anahtarlar kapının sonuna geldiğini bildirir.',
      'Kapı açıkken kızılötesi bariyer aradaki kişiyi görürse kapı kapanmaz (güvenlik).',
      'Süre dolunca kart motoru ters yönde çalıştırıp kapıyı kapatır.',
    ],
    blocks: [
      ['Hareket sensörü', 'pir'],
      ['Kontrol kartı', 'uno'],
      ['Motor', 'servo'],
      ['Güvenlik bariyeri', 'irobstacle'],
    ],
    parts: [
      P('PIR / radar sensör', 'Yaklaşan kişiyi algılar.', 'pir'),
      P('Kontrol kartı', 'Açma-kapama sırasını yönetir.', 'uno'),
      P('Motor (servo ile temsil)', 'Kapıyı hareket ettirir.', 'servo'),
      P('Kızılötesi engel sensörü', 'Kapıda biri varken kapanmayı engeller.', 'irobstacle'),
      P('Uç anahtarlar (reed)', 'Kapının tam açık/kapalı konumunu bildirir.', 'reed'),
    ],
    safety: 'Güvenlik bariyeri devre dışı bırakılmamalı: kapı birinin üstüne kapanabilir.',
    fact: 'Mağaza kapılarının çoğu mikrodalga radarla çalışır; PIR’den farklı olarak sabit hızla yürüyen kişiyi de görür.',
    build: autoDoor,
  },
  {
    id: 'bahce-lambasi',
    cat: 'energy',
    icon: '🌙',
    name: 'Güneş enerjili bahçe lambası',
    summary: 'Gündüz güneş paneli pili doldurur; hava kararınca lamba kendiliğinden yanar.',
    steps: [
      'Güneş paneli ışığı elektriğe çevirir; Schottky diyot geceleyin pilin panele geri boşalmasını önler.',
      'Pil gündüz biriken enerjiyi saklar.',
      'Karanlık algılayıcı (LDR ya da panelin kendisi) ışık azalınca transistörü açar.',
      'LED yanar; birçok modelde bir “joule thief” devresi tek hücreden LED’in istediği gerilimi üretir.',
    ],
    blocks: [
      ['Güneş paneli', 'solar'],
      ['Schottky diyot', 'schottky'],
      ['Pil', 'battery'],
      ['Karanlık algılayıcı', 'ldr'],
      ['Transistör', 'npn'],
      ['LED', 'led'],
    ],
    parts: [
      P('Güneş paneli', 'Işığı elektriğe çevirir.', 'solar'),
      P('Schottky diyot', 'Pilin geceleyin panele boşalmasını önler.', 'schottky'),
      P('Şarj edilebilir pil', 'Enerjiyi depolar.', 'battery'),
      P('LDR', 'Gece-gündüz algılar.', 'ldr'),
      P('Transistör', 'LED’i anahtarlar.', 'npn'),
      P('Beyaz LED', 'Işık verir.', 'led'),
      P('Bobin (joule thief)', 'Düşük pil geriliminden LED’i yakacak gerilimi üretir.', 'inductor'),
    ],
    safety: 'Güvenlidir; yalnız pil değiştirirken kutup yönüne dikkat et.',
    fact: 'Kışın lamba daha kısa yanar: panel daha az ışık alır, pil tam dolmaz.',
    build: gardenLight,
  },
  {
    id: 'scooter',
    cat: 'energy',
    icon: '🛴',
    name: 'Elektrikli scooter',
    summary: 'Gaz kolu bir motor sürücüsüne hız komutu verir; sürücü bataryanın enerjisini PWM ile motora aktarır.',
    steps: [
      'Gaz kolundaki Hall sensörü ne kadar çevrildiğini gerilim olarak bildirir.',
      'Kontrolcü bu değere göre MOSFET’leri saniyede binlerce kez açıp kapatır (PWM); motor ortalama gerilimle döner.',
      'Fırçasız motordaki Hall sensörleri rotorun konumunu bildirir; kontrolcü bobinleri sırayla besler.',
      'Frenlemede motor jeneratör gibi çalışıp bataryayı biraz doldurur (rejeneratif fren). BMS her hücreyi korur.',
    ],
    blocks: [
      ['Li-ion batarya + BMS', 'battery'],
      ['Gaz kolu (Hall)', 'hall'],
      ['Kontrolcü', 'ne555'],
      ['MOSFET köprüsü', 'nmos'],
      ['Motor', 'motor'],
    ],
    parts: [
      P('Li-ion batarya paketi', 'Onlarca hücreden oluşan enerji deposu.', 'battery'),
      P('Hall sensörü', 'Gaz kolunun konumunu ve motor rotorunun yerini ölçer.', 'hall'),
      P('MOSFET’ler', 'Motor akımını PWM ile anahtarlar.', 'nmos'),
      P('Motor', 'Tekerleği döndürür (çoğunlukla tekerlek içi fırçasız motor).', 'motor'),
      P('Akım sensörü', 'Aşırı akımda kontrolcüyü korur.', 'acs712'),
      P('DC-DC dönüştürücü', 'Farlar ve ekran için düşük gerilim üretir.', 'lm2596'),
      P('Sigorta', 'Kısa devrede bataryayı korur.', 'fuse'),
    ],
    safety: 'Hasarlı ya da şişmiş batarya ile sürme ve şarj etme; şarjı gözetimsiz bırakma.',
    fact: 'Rejeneratif frenleme, yokuş aşağı inerken menzili birkaç yüzde artırabilir.',
    project: '555 ile motor hız kontrolü (PWM)',
    simNote: 'Benzer ilke: PWM ile MOSFET üzerinden motor hız kontrolü.',
  },
];

// yeni cihazlar + ayrıntılı anlatım alanları (detail, specs, faults, tips) birleştirilir
DEVICES.push(...MORE_DEVICES);
for (const d of DEVICES) Object.assign(d, DEVICE_DETAILS[d.id] || {});

/** Türkçe duyarsız arama */
const fold = (s) =>
  String(s)
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ı/g, 'i');

export function filterDevices(list, { q = '', cat = 'all', tr = null } = {}) {
  const words = fold(q).split(/\s+/).filter(Boolean);
  return list.filter((d) => {
    if (cat !== 'all' && d.cat !== cat) return false;
    if (!words.length) return true;
    const texts = [d.name, d.summary, ...d.parts.map((p) => p.name)];
    const hay = fold(`${texts.join(' ')} ${(d.keywords || []).join(' ')}${tr ? ` ${texts.map((x) => tr(x)).join(' ')}` : ''}`);
    return words.every((w) => hay.includes(w));
  });
}
