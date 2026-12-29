// Kart çalışma zamanındaki düzeltmelerin sınamaları: kesmede saat, telsizle dizi/metin, faz ortalaması.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation, blend } from '../src/sim/simulation.js';
import { MissionRun } from '../src/drone/mission.js';
import { PRESETS } from '../src/drone/catalog.js';

const T = (c, k, n) => {
  const t = c.terminalsOf(k).findIndex((q) => q.name === n);
  assert.ok(t >= 0, `${k.type}: ${n} ucu yok`);
  return { id: k.id, t };
};
const steps = (s, sn, dt = 0.02) => {
  for (let k = 0; k < Math.round(sn / dt); k++) s.advance(dt);
};

const text = (s, u) => {
  const st = s.states.get(u.id);
  assert.equal(st.error, null, st.error?.message);
  return st.serial.join('\n');
};

test('kesme: loop delay() ile beklerken micros() kenarın anını verir', () => {
  const c = new Circuit();
  const gen = c.addComponent('uno', { code: 'void setup() { pinMode(8, OUTPUT); }\nvoid loop() { digitalWrite(8, HIGH); delay(20); digitalWrite(8, LOW); delay(30); }' }, { x: -12, z: 0 });
  const u = c.addComponent(
    'uno',
    {
      code: `volatile unsigned long t0 = 0, genislik = 0;
void kenar() {
  if (digitalRead(2) == HIGH) t0 = micros();
  else if (t0 > 0) genislik = micros() - t0;
}
void setup() { Serial.begin(9600); pinMode(2, INPUT); attachInterrupt(digitalPinToInterrupt(2), kenar, CHANGE); }
void loop() { delay(100); Serial.println(genislik); }`,
    },
    { x: 12, z: 0 },
  );
  c.addWire(T(c, gen, '8'), T(c, u, '2'));
  c.addWire(T(c, gen, 'GND'), T(c, u, 'GND'));
  const s = new Simulation(c);
  steps(s, 0.65);
  const w = text(s, u).split('\n').filter(Boolean).map(Number).slice(1);
  assert.ok(w.length >= 4, `${w}`);
  for (const v of w) assert.ok(Math.abs(v - 20000) < 1500, `darbe 20 ms, okunan ${v} µs`);
  // delay() kesme yüzünden uzamaz
  assert.ok(Math.abs(w.length + 1 - 6) <= 1);
});

function radioPair(tx, rx) {
  const c = new Circuit();
  const mk = (x, code) => {
    const u = c.addComponent('uno', { code }, { x, z: 6 });
    const m = c.addComponent('nrf24', {}, { x, z: -4 });
    for (const [a, b] of [['9', 'CE'], ['10', 'CSN'], ['11', 'MOSI'], ['12', 'MISO'], ['13', 'SCK'], ['3V3', 'VCC'], ['GND', 'GND']]) c.addWire(T(c, u, a), T(c, m, b));
    return u;
  };
  const head = 'RF24 radio(9, 10);\nconst byte adres[6] = "00001";\n';
  const a = mk(-12, head + tx);
  const b = mk(12, head + rx);
  const s = new Simulation(c);
  steps(s, 1.2);
  text(s, a);
  return text(s, b);
}

test('nRF24: dizi ve metin paketleri &ad ile okunur', () => {
  const send = (decl, body) => `${decl}\nvoid setup() { radio.begin(); radio.openWritingPipe(adres); radio.stopListening(); }\nvoid loop() { ${body} delay(200); }`;
  const recv = (decl, body) => `${decl}\nvoid setup() { Serial.begin(9600); radio.begin(); radio.openReadingPipe(0, adres); radio.startListening(); }\nvoid loop() { if (radio.available()) { ${body} } }`;
  for (const amp of ['&', '']) {
    const o = radioPair(send('int paket[3] = {7, 8, 9};', `radio.write(${amp}paket, sizeof(paket));`), recv('int gelen[3];', `radio.read(${amp}gelen, sizeof(gelen)); Serial.print(gelen[0]); Serial.print(","); Serial.println(gelen[2]);`));
    assert.match(o, /7,9/);
    const m = radioPair(send('', `const char yazi[] = "merhaba"; radio.write(${amp}yazi, sizeof(yazi));`), recv('', `char gelen[32] = ""; radio.read(${amp}gelen, sizeof(gelen)); Serial.println(gelen);`));
    assert.match(m, /merhaba/);
  }
});

test('faz ortalaması değişmeyen değeri bozmaz (I2C adresi 118 kalır)', () => {
  const w = [0.1, 0.2, 0.3, 0.15, 0.25];
  const parts = w.map((_, i) => ({ addr: 118, v: i, in: [{ addr: 119 }], n: 3.3 }));
  const r = blend(parts, w);
  assert.equal(r.addr, 118);
  assert.equal(r.in[0].addr, 119);
  assert.equal(r.n, 3.3);
  assert.ok(Math.abs(r.v - (0.2 + 0.6 + 0.45 + 1)) < 1e-9);
});

const run1 = (code, sn = 0.3) => {
  const c = new Circuit();
  const u = c.addComponent('uno', { code }, { x: 0, z: 0 });
  const s = new Simulation(c);
  steps(s, sn);
  return text(s, u).split('\n').filter(Boolean);
};

test('başvuru parametresi (float &x) çağıranın değişkenini ve dizi elemanını değiştirir', () => {
  const o = run1(`float a = 1; int d[3] = {1, 2, 3}; long say = 0;
void topla(float v, float &t) { t += v; }
void takas(int &x, int &y) { int g = x; x = y; y = g; }
void artir(long &n) { n++; if (n < 5) artir(n); }
int kopya(int x) { x = 99; return x; }
void sabit(const int &x) { Serial.println(x); }
bool cozum(float r, int &p, int &q) { delay(1); p = r * 2; q = r * 3; return true; }
void setup() {
  Serial.begin(9600);
  topla(2.5, a); topla(1, a); Serial.println(a);
  int p = 7, q = 8; takas(p, q); Serial.print(p); Serial.print(","); Serial.println(q);
  takas(d[0], d[2]); Serial.print(d[0]); Serial.print(","); Serial.println(d[2]);
  artir(say); Serial.println(say);
  int k = 5; kopya(k); Serial.println(k);
  sabit(k); sabit(12);
  if (cozum(1.5, p, d[1])) { Serial.print(p); Serial.print(","); Serial.println(d[1]); }
}
void loop() {}`);
  assert.deepEqual(o, ['4.50', '8,7', '3,1', '5', '5', '5', '12', '3,4']);
});

test('unsigned long farkı sarar; işaretli değişkende doğru eksi değer kalır', () => {
  const o = run1(`unsigned long a = 5, b = 10;
void setup() {
  Serial.begin(9600);
  Serial.println(a - b);
  long f = a - b; Serial.println(f);
  Serial.println((long)(a - b));
  unsigned long once = 4294967290UL, simdi = 4; Serial.println(simdi - once >= 10UL);
  int x = 3, y = 8; Serial.println(x - y);
}
void loop() {}`);
  assert.deepEqual(o, ['4294967291', '-5', '-5', '1', '-5']);
});

test('işaretsiz toplam ve çarpım da sarar; Uno’da unsigned int 16 bittir', () => {
  const o = run1(`unsigned long a = 4294966296UL; unsigned int u = 5, w = 65535;
void setup() {
  Serial.begin(9600);
  Serial.println(a + 2000);
  Serial.println(a * 2);
  Serial.println(u - 10);
  Serial.println(w + 1);
  Serial.println(u * 2);
  Serial.println(u + 0.5);
  long t = (long)u - 10; Serial.println(t);
}
void loop() {}`);
  assert.deepEqual(o, ['1000', '4294965296', '65531', '0', '10', '5.50', '-5']);
});

test('min, max, abs, constrain ondalık değerle ondalık kalır; tamsayıyla tamsayı', () => {
  const o = run1(`float x = 2.5; int n = 7;
void setup() {
  Serial.begin(9600);
  Serial.println(max(x, 1.0) / 2);
  Serial.println(abs(-x));
  Serial.println(constrain(x * 3, 0, 5) / 2);
  Serial.println(min(n, 9) / 2);
  Serial.println(abs(-n));
}
void loop() {}`);
  assert.deepEqual(o, ['1.25', '2.50', '2.50', '3', '7']);
});

test('uçuş görevi kodunda irtifa() / 2 küsuratı atmaz (İngilizce adla da)', () => {
  for (const f of ['irtifa', 'altitude']) {
    const m = new MissionRun(PRESETS.fs5, 'halka', `void setup() { kalkis(3); float a = ${f}(); Serial.println(${f}() / 2 - a / 2, 3); Serial.println(pil() / 200); }\nvoid loop() {}`);
    for (let i = 0; i < 1500 && m.serial.length < 2 && !m.result; i++) m.step(0.02);
    const say = m.serial.map((q) => q.text).filter((q) => /^-?\d/.test(q));
    assert.equal(say.length, 2, say.join('|'));
    assert.ok(Math.abs(+say[0]) < 0.05, say[0]);
    assert.equal(say[1], '0');
  }
});
