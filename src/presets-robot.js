// Robot dünyası projeleri: Uno + L298N + 2 TT motor + 2S Li-ion (7,4 V) + sensörler.
import { Circuit } from './circuit.js';
import { COLORS } from './presets.js';


const MOTORS = `// L298N: ENA→5, IN1→7, IN2→8, IN3→9, IN4→10, ENB→6
const int ENA = 5, IN1 = 7, IN2 = 8, IN3 = 9, IN4 = 10, ENB = 6;

void motorlar(int sol, int sag) {      // -255 .. 255 (+ ileri)
  digitalWrite(IN1, sol > 0); digitalWrite(IN2, sol < 0); analogWrite(ENA, abs(sol));
  digitalWrite(IN3, sag > 0); digitalWrite(IN4, sag < 0); analogWrite(ENB, abs(sag));
}

void motorKur() {
  int p[] = {ENA, IN1, IN2, IN3, IN4, ENB};
  for (int i = 0; i < 6; i++) pinMode(p[i], OUTPUT);
}
`;

const SONAR = `
long mesafe(int trig, int echo) {     // cm
  digitalWrite(trig, LOW);  delayMicroseconds(2);
  digitalWrite(trig, HIGH); delayMicroseconds(10);
  digitalWrite(trig, LOW);
  return pulseIn(echo, HIGH) / 58;
}
`;

export const ROBOT_CODE = {
  line: `// Çizgi izleyen robot — iki TCRT5000 çizginin iki yanında durur.
// Sensör siyah çizgiyi görünce HIGH verir: o tarafa dön.
${MOTORS}
const int SOL = 2, SAG = 3;
const int HIZ = 150;

void setup() {
  motorKur();
  pinMode(SOL, INPUT); pinMode(SAG, INPUT);
  Serial.begin(9600);
}

void loop() {
  bool s = digitalRead(SOL), r = digitalRead(SAG);
  if (s && !r)      motorlar(-70, HIZ + 20);   // çizgi solda → sola dön
  else if (!s && r) motorlar(HIZ + 20, -70);   // çizgi sağda → sağa dön
  else              motorlar(HIZ, HIZ);        // ikisi de beyaz (ya da kesişim) → düz
  delay(2);                                     // sensörü ~500 kez/s okumak yeter
}
`,
  avoid: `// Engelden kaçan robot — HC-SR04 önü ölçer; 45 cm'den yakında geri çekilip döner.
${MOTORS}${SONAR}
const int TRIG = 11, ECHO = 12;

void setup() {
  motorKur();
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  Serial.begin(9600);
}

void loop() {
  long d = mesafe(TRIG, ECHO);
  if (d < 45) {
    Serial.print("Engel: "); Serial.print(d); Serial.println(" cm");
    motorlar(-140, -140); delay(250);           // biraz geri
    motorlar(160, -160);  delay(350 + random(250)); // sağa dön
  } else {
    motorlar(130, 130);
  }
  delay(20);
}
`,
  maze: `// Labirent çözen robot — sağ duvarı takip et (sağ el kuralı).
// Ön sensör (US1) duvarı, sağ sensör (US2) sağdaki duvarı ölçer.
${MOTORS}${SONAR}
const int T1 = 11, E1 = 12;   // ön
const int T2 = 3,  E2 = 4;    // sağ
const int HEDEF = 20;         // sağ duvara istenen uzaklık (cm)

void setup() {
  motorKur();
  pinMode(T1, OUTPUT); pinMode(E1, INPUT);
  pinMode(T2, OUTPUT); pinMode(E2, INPUT);
  Serial.begin(9600);
}

void loop() {
  long on = mesafe(T1, E1);
  long sag = mesafe(T2, E2);
  if (sag > 45) {
    motorlar(170, 70);                    // sağda boşluk → sağa sap
  } else if (on < 22) {
    motorlar(-150, 150);                  // önü kapalı → yerinde sola dön
  } else {
    int hata = sag - HEDEF;
    int d = constrain(hata * 3, -45, 45); // duvardan uzaklaştıkça sağa yaklaş
    motorlar(150 + d, 150 - d);
  }
  delay(15);
}
`,
};

function base(codeText) {
  const c = new Circuit();
  const b = c.addComponent('uno', { code: codeText }, { x: 0, z: 0 });
  const P = (comp, name) => ({ id: comp.id, t: c.terminalsOf(comp).findIndex((p) => p.name === name) });
  const W = (a, bb, col) => c.addWire(a, bb, COLORS[col] ?? col);
  const d = c.addComponent('l298n', {}, { x: 4, z: -11 });
  const bat = c.addComponent('battery', { voltage: 7.4, model: 'custom' }, { x: 14, z: -4 });
  bat.label = 'Pil (2S Li-ion)';
  const mL = c.addComponent('ttmotor', { ratedPower: 3 }, { x: -4, z: -17 });
  const mR = c.addComponent('ttmotor', { ratedPower: 3 }, { x: 12, z: -17 });
  W(P(bat, '+'), P(d, '12V'), 'red');
  W(P(bat, '−'), P(d, 'GND'), 'black');
  W(P(b, 'GND'), P(d, 'GND'), 'black');
  for (const [pin, name, col] of [
    ['5', 'ENA', 'white'],
    ['7', 'IN1', 'yellow'],
    ['8', 'IN2', 'orange'],
    ['9', 'IN3', 'green'],
    ['10', 'IN4', 'blue'],
    ['6', 'ENB', 'purple'],
  ])
    W(P(b, pin), P(d, name), col);
  W(P(d, 'OUT1'), { id: mL.id, t: 0 }, 'red');
  W(P(d, 'OUT2'), { id: mL.id, t: 1 }, 'black');
  W(P(d, 'OUT3'), { id: mR.id, t: 0 }, 'red');
  W(P(d, 'OUT4'), { id: mR.id, t: 1 }, 'black');
  return { c, b, P, W };
}

function sonar({ c, b, P, W }, trig, echo, pos) {
  const us = c.addComponent('hcsr04', { distance: 100 }, pos);
  W(P(b, '5V'), P(us, 'VCC'), 'red');
  W(P(b, 'GND'), P(us, 'GND'), 'black');
  W(P(b, trig), P(us, 'TRIG'), 'yellow');
  W(P(b, echo), P(us, 'ECHO'), 'green');
  return us;
}

function lineFollower() {
  const k = base(ROBOT_CODE.line);
  const { c, b, P, W } = k;
  [
    ['2', -6],
    ['3', 2],
  ].forEach(([pin, x]) => {
    const s = c.addComponent('tcrt5000', {}, { x, z: 10 });
    W(P(b, '5V'), P(s, 'VCC'), 'red');
    W(P(b, 'GND'), P(s, 'GND'), 'black');
    W(P(b, pin), P(s, 'OUT'), pin === '2' ? 'blue' : 'green');
  });
  return c;
}

function obstacleAvoider() {
  const k = base(ROBOT_CODE.avoid);
  sonar(k, '11', '12', { x: 0, z: 10 });
  return k.c;
}

function mazeSolver() {
  const k = base(ROBOT_CODE.maze);
  sonar(k, '11', '12', { x: -4, z: 10 });
  sonar(k, '3', '4', { x: 8, z: 10 });
  return k.c;
}

/** Robot devresi: kind = line | avoid | maze; code verilirse kartın kodu o olur. */
export function robotCircuit(kind, code) {
  const c = { line: lineFollower, avoid: obstacleAvoider, maze: mazeSolver }[kind]();
  if (code != null) c.components.find((k) => k.type === 'uno').props.code = code;
  return c;
}

const G = 'Robotlar';
export const ROBOT_PROJECTS = [
  { group: G, name: 'Çizgi izleyen robot', build: lineFollower, robot: { track: 'oval' } },
  { group: G, name: 'Engelden kaçan robot', build: obstacleAvoider, robot: { track: 'obstacles' } },
  { group: G, name: 'Labirent çözen robot', build: mazeSolver, robot: { track: 'maze' } },
];
