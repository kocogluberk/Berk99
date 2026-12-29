// Kart çalışma zamanındaki düzeltmelerin sınamaları: kesmede saat, telsizle dizi/metin, faz ortalaması.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation, blend } from '../src/sim/simulation.js';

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
