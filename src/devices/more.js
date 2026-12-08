// Cihaz kataloğuna eklenen yeni cihazlar (catalog.js'deki DEVICES dizisine eklenir).
// build: sadeleştirilmiş devre (simülatörde açılır); project: aynı ilkeyi gösteren hazır proje.
import { table } from "../presets-extra.js";

// ---------------------------------------------------------------- sadeleştirilmiş devreler

/** Kettle: NTC + LM358 karşılaştırıcı → röle → ısıtıcı; su ~95 °C’ye gelince keser */
function kettle() {
  const { c, add, W } = table();
  const ps = add("dcsupply", { voltage: 12 }, { x: -15, z: 0 });
  const reg = add("lm7805", {}, { x: -10, z: -7 });
  const rd = add("resistor", { resistance: 1000 }, { x: -6, z: -2 }, 1);
  const ntc = add("ntc", { temperature: 25 }, { x: -6, z: 5 }, 1);
  const pot = add(
    "potentiometer",
    { resistance: 10000, position: 44 },
    { x: -1, z: 9 },
  );
  const op = add("lm358", {}, { x: 2, z: 1 });
  const rel = add("relaymod", { trigger: "high" }, { x: 9, z: -6 });
  const heat = add(
    "resistor",
    { resistance: 10, ratedPower: 20 },
    { x: 15, z: -2 },
    1,
  );
  const led = add("led", { color: "red" }, { x: 12, z: 6 }, 1);
  const rl = add("resistor", { resistance: 1000 }, { x: 12, z: 10 }, 1);
  W(ps, "+", reg, "GİRİŞ", "red");
  W(reg, "GND", ps, "−", "black");
  W(reg, "ÇIKIŞ", op, "VCC", "orange");
  W(op, "GND", ps, "−", "black");
  // bölücü: üstte sabit direnç, altta NTC → ısındıkça gerilim düşer
  W(reg, "ÇIKIŞ", rd, 0, "orange");
  W(rd, 1, ntc, 0, "yellow");
  W(ntc, 1, ps, "−", "black");
  W(rd, 1, op, "IN1+", "yellow");
  W(reg, "ÇIKIŞ", pot, 2, "orange");
  W(pot, 0, ps, "−", "black");
  W(pot, "Orta", op, "IN1−", "green");
  W(op, "OUT1", rel, "IN", "purple");
  W(reg, "ÇIKIŞ", rel, "VCC", "orange");
  W(rel, "GND", ps, "−", "black");
  W(ps, "+", rel, "COM", "red");
  W(rel, "NO", heat, 0, "red");
  W(heat, 1, ps, "−", "black");
  W(rel, "NO", led, "Anot", "red");
  W(led, "Katot", rl, 0, "red");
  W(rl, 1, ps, "−", "black");
  return c;
}

/** Ekmek kızartma makinesi: kol (buton) 555 tek atımlığı tetikler; süre bitene dek röle ısıtıcıyı çalıştırır */
function toaster() {
  const { c, add, W } = table();
  const ps = add("dcsupply", { voltage: 12 }, { x: -15, z: 0 });
  const reg = add("lm7805", {}, { x: -10, z: -8 });
  const t = add("ne555", {}, { x: 0, z: 0 });
  const rp = add("resistor", { resistance: 10000 }, { x: -6, z: 6 }, 1);
  const btn = add("button", {}, { x: -6, z: 11 });
  const rt = add("resistor", { resistance: 100000 }, { x: 5, z: -7 }, 1);
  const ct = add(
    "electrolytic",
    { capacitance: 22, ratedVoltage: 16 },
    { x: 5, z: 7 },
    1,
  );
  const cc = add("capacitor", { capacitance: 0.01 }, { x: 2, z: 8 }, 1);
  const rel = add("relaymod", { trigger: "high" }, { x: 10, z: -6 });
  const heat = add(
    "resistor",
    { resistance: 10, ratedPower: 20 },
    { x: 16, z: -2 },
    1,
  );
  W(ps, "+", reg, "GİRİŞ", "red");
  W(reg, "GND", ps, "−", "black");
  W(reg, "ÇIKIŞ", t, "VCC", "orange");
  W(reg, "ÇIKIŞ", t, "RESET", "orange");
  W(t, "GND", ps, "−", "black");
  W(reg, "ÇIKIŞ", rp, 0, "orange");
  W(rp, 1, t, "TRIG", "yellow");
  W(t, "TRIG", btn, 0, "yellow");
  W(btn, 1, ps, "−", "black");
  W(reg, "ÇIKIŞ", rt, 0, "orange");
  W(rt, 1, t, "THR", "green");
  W(t, "THR", t, "DIS", "green");
  W(t, "THR", ct, "+", "green");
  W(ct, "−", ps, "−", "black");
  W(t, "CTRL", cc, 0, "blue");
  W(cc, 1, ps, "−", "black");
  W(t, "OUT", rel, "IN", "purple");
  W(reg, "ÇIKIŞ", rel, "VCC", "orange");
  W(rel, "GND", ps, "−", "black");
  W(ps, "+", rel, "COM", "red");
  W(rel, "NO", heat, 0, "red");
  W(heat, 1, ps, "−", "black");
  return c;
}

const KLIMA_CODE = `// Klima termostatı: LM35 -> A0, röle (kompresör/fan) -> 7, kart LED’i -> 13
// Histerezis: 26 °C üstünde çalışır, 24 °C altında durur.
const float UST = 26.0, ALT = 24.0;
bool calisiyor = false;

void setup() {
  pinMode(7, OUTPUT);
  pinMode(13, OUTPUT);
  Serial.begin(9600);
  Serial.println("Klima hazir");
}

void loop() {
  float derece = analogRead(A0) * 500.0 / 1023.0;
  if (!calisiyor && derece > UST) {
    calisiyor = true;
    Serial.println("Sicak: sogutma basladi");
  }
  if (calisiyor && derece < ALT) {
    calisiyor = false;
    Serial.println("Serin: sogutma durdu");
  }
  digitalWrite(7, calisiyor ? HIGH : LOW);
  digitalWrite(13, calisiyor ? HIGH : LOW);
  Serial.print("Oda: ");
  Serial.print(derece);
  Serial.println(" C");
  delay(250);
}
`;
/** Klima: LM35 + Arduino histerezisli termostat → röle → 12 V fan (kompresör yerine) */
function airCon() {
  const { c, b, add, W } = table("uno", KLIMA_CODE);
  const lm = add("lm35", { temperature: 22 }, { x: -6, z: 10 });
  const rel = add("relaymod", { trigger: "high" }, { x: 9, z: -10 });
  const ps = add("dcsupply", { voltage: 12 }, { x: 16, z: 2 });
  const fan = add("fan", {}, { x: 16, z: -10 });
  W(b, "5V", lm, 0, "red");
  W(lm, 2, b, "GND", "black");
  W(lm, 1, b, "A0", "green");
  W(b, "5V", rel, "VCC", "red");
  W(rel, "GND", b, "GND", "black");
  W(b, "7", rel, "IN", "purple");
  W(ps, "+", rel, "COM", "red");
  W(rel, "NO", fan, "+", "red");
  W(fan, "−", ps, "−", "black");
  return c;
}

/** Bluetooth hoparlör: USB 5 V beslemeli; ses sinyali (jeneratör, Bluetooth çipinin DAC çıkışı yerine) → LM386 → 220 µF → 8 Ω hoparlör */
function speakerAmp() {
  const { c, add, W } = table();
  const usb = add("usbc", {}, { x: -15, z: 6 });
  const fg = add(
    "funcgen",
    { waveform: "sine", freq: 440, amplitude: 0.1 },
    { x: -14, z: -6 },
  );
  const cin = add(
    "capacitor",
    { capacitance: 0.47, kind: "film" },
    { x: -8, z: -4 },
  );
  const pot = add(
    "potentiometer",
    { resistance: 10000, position: 80 },
    { x: -4, z: -8 },
  );
  const amp = add("lm386", {}, { x: 2, z: 0 });
  const cs = add(
    "electrolytic",
    { capacitance: 100, ratedVoltage: 16 },
    { x: -2, z: 8 },
    1,
  );
  const co = add(
    "electrolytic",
    { capacitance: 220, ratedVoltage: 16 },
    { x: 8, z: -2 },
  );
  const sp = add("speaker", {}, { x: 14, z: 0 });
  W(fg, "Çıkış", cin, 0, "yellow");
  W(cin, 1, pot, 2, "yellow");
  W(pot, 0, usb, "GND", "black");
  W(fg, "GND", usb, "GND", "black");
  W(pot, "Orta", amp, "IN+", "green");
  W(amp, "IN−", usb, "GND", "black");
  W(amp, "GND", usb, "GND", "black");
  W(usb, "VBUS", amp, "VS", "red");
  W(usb, "VBUS", cs, "+", "red");
  W(cs, "−", usb, "GND", "black");
  W(amp, "OUT", co, "+", "orange");
  W(co, "−", sp, "+", "orange");
  W(sp, "−", usb, "GND", "black");
  return c;
}

/** Powerbank (şarj tarafı): USB-C 5 V → TP4056 → LiPo hücre; dolum LED’i; çıkışta yük */
function powerbank() {
  const { c, add, W } = table();
  const usb = add("usbc", {}, { x: -14, z: 0 });
  const sw = add("switch", { closed: true }, { x: -9, z: -5 });
  const ch = add("tp4056", { iset: 1 }, { x: -2, z: 0 });
  const cell = add("lipo", { voltage: 3.7 }, { x: 4, z: 8 });
  const led = add("led", { color: "red" }, { x: -6, z: 8 }, 1);
  const rl = add("resistor", { resistance: 1000 }, { x: -6, z: 12 }, 1);
  const am = add("ammeter", {}, { x: 4, z: -6 });
  const load = add("resistor", { resistance: 47 }, { x: 11, z: 2 }, 1);
  W(usb, "VBUS", sw, 0, "red");
  W(sw, 1, ch, "IN+", "red");
  W(usb, "GND", ch, "IN−", "black");
  W(sw, 1, led, "Anot", "red");
  W(led, "Katot", rl, 0, "red");
  W(rl, 1, usb, "GND", "black");
  W(ch, "B+", am, "+", "red");
  W(am, "−", cell, "+", "red");
  W(ch, "B−", cell, "−", "black");
  W(ch, "OUT+", load, 0, "orange");
  W(load, 1, ch, "OUT−", "black");
  return c;
}

const PAD_CODE = `// Oyun kumandası: joystick X -> A0, Y -> A1, SW -> 2; titreşim (transistör) -> 5
void setup() {
  pinMode(2, INPUT_PULLUP);
  pinMode(5, OUTPUT);
  Serial.begin(9600);
  Serial.println("Kumanda hazir");
}

void loop() {
  int x = analogRead(A0);
  int y = analogRead(A1);
  int dx = x - 512;
  int dy = y - 512;
  if (dx > -60 && dx < 60) dx = 0;   // olu bolge: kol ortadayken titremeyi yok say
  if (dy > -60 && dy < 60) dy = 0;
  Serial.print("X=");
  Serial.print(dx);
  Serial.print(" Y=");
  Serial.println(dy);
  if (digitalRead(2) == LOW) {
    Serial.println("Ates! titresim");
    digitalWrite(5, HIGH);
  } else {
    digitalWrite(5, LOW);
  }
  delay(100);
}
`;
/** Oyun kumandası: joystick + Arduino + transistörlü titreşim motoru */
function gamepad() {
  const { c, b, add, W } = table("uno", PAD_CODE);
  const js = add("joystick", { x: 50, y: 50 }, { x: -6, z: 10 });
  const rb = add("resistor", { resistance: 1000 }, { x: 6, z: -8 });
  const q = add("npn", { model: "BC547" }, { x: 10, z: -6 });
  const vm = add("vibmotor", {}, { x: 14, z: -12 });
  const d = add("diode", { model: "1N4148" }, { x: 14, z: -8 }, 2);
  W(b, "5V", js, "5V", "red");
  W(js, "GND", b, "GND", "black");
  W(js, "VRx", b, "A0", "green");
  W(js, "VRy", b, "A1", "blue");
  W(js, "SW", b, "2", "yellow");
  W(b, "5", rb, 0, "orange");
  W(rb, 1, q, "B", "orange");
  W(q, "E", b, "GND", "black");
  W(b, "3V3", vm, "+", "red");
  W(vm, "−", q, "C", "purple");
  W(vm, "−", d, "Anot", "white");
  W(d, "Katot", vm, "+", "white");
  return c;
}

/** Hırsız alarmı: kapı kapalıyken mıknatıs reed’i kapatır, transistör kesimdedir; kapı açılınca alarm */
function burglar() {
  const { c, add, W } = table();
  const bat = add(
    "battery",
    { model: "9v", voltage: 9, internalR: 1.5 },
    { x: -14, z: 0 },
    1,
  );
  const arm = add("switch", { closed: true }, { x: -9, z: -7 });
  const rp = add("resistor", { resistance: 10000 }, { x: -4, z: -4 }, 1);
  const reed = add("reed", { magnet: true }, { x: -4, z: 5 }, 1);
  const rb = add("resistor", { resistance: 4700 }, { x: 1, z: 0 });
  const q = add("npn", { model: "BC547" }, { x: 5, z: 2 });
  const bz = add("buzzer", {}, { x: 9, z: -7 });
  const led = add("led", { color: "red" }, { x: 13, z: -7 }, 1);
  const rl = add("resistor", { resistance: 1000 }, { x: 13, z: -3 }, 1);
  W(bat, "+", arm, 0, "red");
  W(arm, 1, rp, 0, "red");
  W(rp, 1, reed, 0, "yellow");
  W(reed, 1, bat, "−", "black");
  W(rp, 1, rb, 0, "yellow");
  W(rb, 1, q, "B", "yellow");
  W(q, "E", bat, "−", "black");
  W(arm, 1, bz, "+", "red");
  W(bz, "−", q, "C", "orange");
  W(arm, 1, led, "Anot", "red");
  W(led, "Katot", rl, 0, "red");
  W(rl, 1, q, "C", "orange");
  return c;
}

const PARK_CODE = `// Park sensörü: HC-SR04 TRIG -> 9, ECHO -> 10; buzzer -> 8; LED -> 13
const int TRIG = 9, ECHO = 10, BUZZER = 8, LED = 13;

long mesafeOlc() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long sure = pulseIn(ECHO, HIGH);
  return sure / 58;            // ses gidip gelir: 1 cm ~ 58 us
}

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(BUZZER, OUTPUT);
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  long cm = mesafeOlc();
  Serial.print("Mesafe: ");
  Serial.print(cm);
  Serial.println(" cm");
  if (cm > 0 && cm < 30) {
    Serial.println("DUR!");
    digitalWrite(BUZZER, HIGH);   // cok yakin: surekli ses
    digitalWrite(LED, HIGH);
    delay(100);
  } else if (cm < 100) {
    digitalWrite(BUZZER, HIGH);   // yaklastikca bip sikilasir
    digitalWrite(LED, HIGH);
    delay(60);
    digitalWrite(BUZZER, LOW);
    digitalWrite(LED, LOW);
    delay(cm * 5);
  } else {
    digitalWrite(BUZZER, LOW);
    digitalWrite(LED, LOW);
    delay(150);
  }
}
`;
function parkSensor() {
  const { c, b, add, W } = table("uno", PARK_CODE);
  const us = add("hcsr04", { distance: 150 }, { x: 4, z: -10 });
  const bz = add("buzzer", {}, { x: 11, z: -8 });
  const r = add("resistor", { resistance: 220 }, { x: -6, z: -9 }, 1);
  const led = add("led", { color: "red" }, { x: -10, z: -9 }, 1);
  W(b, "5V", us, "VCC", "red");
  W(us, "GND", b, "GND", "black");
  W(b, "9", us, "TRIG", "yellow");
  W(b, "10", us, "ECHO", "green");
  W(b, "8", bz, "+", "orange");
  W(bz, "−", b, "GND", "black");
  W(b, "13", r, 1, "red");
  W(r, 0, led, "Anot", "red");
  W(led, "Katot", b, "GND", "black");
  return c;
}

/** Su baskın alarmı: problar ıslanınca transistör iletime geçer, buzzer öter */
function floodAlarm() {
  const { c, add, W } = table();
  const bat = add(
    "battery",
    { model: "9v", voltage: 9, internalR: 1.5 },
    { x: -14, z: 0 },
    1,
  );
  const reg = add("l78l05", {}, { x: -9, z: -7 });
  const wl = add("waterlevel", { depth: 0 }, { x: -4, z: 6 });
  const rb = add("resistor", { resistance: 4700 }, { x: 1, z: 0 });
  const rbe = add("resistor", { resistance: 10000 }, { x: 1, z: 6 }, 1);
  const q = add("npn", { model: "BC547" }, { x: 5, z: 2 });
  const bz = add("buzzer", {}, { x: 9, z: -7 });
  const led = add("led", { color: "blue" }, { x: 13, z: -7 }, 1);
  const rl = add("resistor", { resistance: 680 }, { x: 13, z: -3 }, 1);
  W(bat, "+", reg, "GİRİŞ", "red");
  W(reg, "GND", bat, "−", "black");
  W(reg, "ÇIKIŞ", wl, "+", "orange");
  W(wl, "−", bat, "−", "black");
  W(wl, "S", rb, 0, "yellow");
  W(rb, 1, q, "B", "yellow");
  W(q, "B", rbe, 0, "yellow");
  W(rbe, 1, bat, "−", "black");
  W(q, "E", bat, "−", "black");
  W(bat, "+", bz, "+", "red");
  W(bz, "−", q, "C", "orange");
  W(bat, "+", led, "Anot", "red");
  W(led, "Katot", rl, 0, "red");
  W(rl, 1, q, "C", "orange");
  return c;
}

const CO_CODE = `// CO dedektörü: MQ-7 AO -> A0; buzzer -> 8; kırmızı LED -> 13, yeşil LED -> 12
const int ESIK = 300;   // ham ADC esigi: bu modulde yaklasik 150 ppm CO

void setup() {
  pinMode(8, OUTPUT);
  pinMode(12, OUTPUT);
  pinMode(13, OUTPUT);
  Serial.begin(9600);
  Serial.println("CO dedektoru: isiniyor...");
}

void loop() {
  int ham = analogRead(A0);
  Serial.print("Sensor: ");
  Serial.println(ham);
  if (ham > ESIK) {
    Serial.println("ALARM: karbon monoksit!");
    digitalWrite(12, LOW);
    digitalWrite(13, HIGH);
    digitalWrite(8, HIGH);
    delay(200);
    digitalWrite(8, LOW);
    delay(100);
  } else {
    digitalWrite(12, HIGH);
    digitalWrite(13, LOW);
    digitalWrite(8, LOW);
    delay(300);
  }
}
`;
function coAlarm() {
  const { c, b, add, W } = table("uno", CO_CODE);
  const mq = add("mq7", { ppm: 10 }, { x: -6, z: 10 });
  const bz = add("buzzer", {}, { x: 11, z: -8 });
  const r1 = add("resistor", { resistance: 220 }, { x: -6, z: -9 }, 1);
  const l1 = add("led", { color: "red" }, { x: -10, z: -9 }, 1);
  const r2 = add("resistor", { resistance: 220 }, { x: 2, z: -9 }, 1);
  const l2 = add("led", { color: "green" }, { x: -2, z: -9 }, 1);
  W(b, "5V", mq, "VCC", "red");
  W(mq, "GND", b, "GND", "black");
  W(mq, "AO", b, "A0", "green");
  W(b, "8", bz, "+", "orange");
  W(bz, "−", b, "GND", "black");
  W(b, "13", r1, 1, "red");
  W(r1, 0, l1, "Anot", "red");
  W(l1, "Katot", b, "GND", "black");
  W(b, "12", r2, 1, "green");
  W(r2, 0, l2, "Anot", "green");
  W(l2, "Katot", b, "GND", "black");
  return c;
}

/** Güneş şarj kontrolcüsü: panel → LM317 (13,8 V sabit gerilim) → engelleme diyotu → 12 V akü; gece ters akım yok */
function solarCharger() {
  const { c, add, W } = table();
  const pv = add(
    "solar",
    { irradiance: 800, voc: 18, watts: 5 },
    { x: -15, z: -2 },
  );
  const cin = add(
    "electrolytic",
    { capacitance: 100, ratedVoltage: 35 },
    { x: -11, z: 4 },
    1,
  );
  const reg = add("lm317", {}, { x: -6, z: -6 });
  const r1 = add("resistor", { resistance: 240 }, { x: -2, z: -2 }, 1);
  const r2 = add("resistor", { resistance: 2400 }, { x: -2, z: 4 }, 1);
  const d = add("schottky", {}, { x: 3, z: -8 });
  const am = add("ammeter", {}, { x: 7, z: -8 });
  const bat = add(
    "battery",
    { model: "custom", voltage: 12.4, internalR: 0.05 },
    { x: 11, z: 2 },
    1,
  );
  const led = add("led", { color: "green" }, { x: 2, z: 6 }, 1);
  const rl = add("resistor", { resistance: 2200 }, { x: 2, z: 10 }, 1);
  W(pv, "+", reg, "IN", "red");
  W(pv, "+", cin, "+", "red");
  W(cin, "−", pv, "−", "black");
  W(reg, "OUT", r1, 0, "orange");
  W(r1, 1, reg, "ADJ", "yellow");
  W(r1, 1, r2, 0, "yellow");
  W(r2, 1, pv, "−", "black");
  W(reg, "OUT", d, "Anot", "orange");
  W(d, "Katot", am, "+", "orange");
  W(am, "−", bat, "+", "red");
  W(bat, "−", pv, "−", "black");
  W(reg, "OUT", led, "Anot", "orange");
  W(led, "Katot", rl, 0, "green");
  W(rl, 1, pv, "−", "black");
  return c;
}

/** UPS (DC): adaptör ve akü diyotlarla yükü besler; elektrik kesilince akü kesintisiz devralır */
function ups() {
  const { c, add, W } = table();
  const ps = add("dcsupply", { voltage: 13.8 }, { x: -15, z: -4 });
  const mains = add("switch", { closed: true }, { x: -10, z: -8 });
  const d1 = add("diode", { model: "1N5408" }, { x: -4, z: -8 });
  const rc = add(
    "resistor",
    { resistance: 47, ratedPower: 1 },
    { x: -6, z: 2 },
  );
  const dc = add("diode", {}, { x: -2, z: 2 });
  const bat = add(
    "battery",
    {
      model: "custom",
      voltage: 12.6,
      internalR: 0.05,
      realistic: true,
      capacity: 7000,
      soc: 0.9,
    },
    { x: 2, z: 8 },
    1,
  );
  const d2 = add("diode", { model: "1N5408" }, { x: 4, z: 0 });
  const load = add(
    "lamp",
    { resistance: 24, ratedPower: 10 },
    { x: 11, z: -4 },
  );
  const led = add("led", { color: "green" }, { x: -8, z: -14 }, 1);
  const rl = add("resistor", { resistance: 1000 }, { x: -4, z: -14 }, 1);
  W(ps, "+", mains, 0, "red");
  W(mains, 1, d1, "Anot", "red");
  W(d1, "Katot", load, 0, "orange");
  W(mains, 1, rc, 0, "red");
  W(rc, 1, dc, "Anot", "red");
  W(dc, "Katot", bat, "+", "red");
  W(bat, "+", d2, "Anot", "red");
  W(d2, "Katot", load, 0, "orange");
  W(load, 1, ps, "−", "black");
  W(bat, "−", ps, "−", "black");
  W(mains, 1, led, "Anot", "green");
  W(led, "Katot", rl, 0, "green");
  W(rl, 1, ps, "−", "black");
  return c;
}

const TRAFFIC_CODE = `// Yaya butonlu trafik ışığı: modül R -> 4, Y -> 3, G -> 2; yaya butonu -> 7 (GND'ye)
// Süreler simülasyonda kısaltıldı (gerçekte araçlar için 30-90 s yeşil).
void setup() {
  pinMode(2, OUTPUT);
  pinMode(3, OUTPUT);
  pinMode(4, OUTPUT);
  pinMode(7, INPUT_PULLUP);
  Serial.begin(9600);
}

void yak(int r, int y, int g) {
  digitalWrite(4, r);
  digitalWrite(3, y);
  digitalWrite(2, g);
}

void loop() {
  yak(LOW, LOW, HIGH);
  Serial.println("Araclara YESIL");
  unsigned long bas = millis();
  while (millis() - bas < 5000) {
    if (digitalRead(7) == LOW) {
      Serial.println("Yaya bekliyor");
      break;
    }
    delay(20);
  }
  yak(LOW, HIGH, LOW);
  Serial.println("SARI");
  delay(1000);
  yak(HIGH, LOW, LOW);
  Serial.println("KIRMIZI: yaya gecebilir");
  delay(3000);
  yak(HIGH, HIGH, LOW);
  delay(700);
}
`;
function trafficLight() {
  const { c, b, add, W } = table("uno", TRAFFIC_CODE);
  const tl = add("trafficmod", {}, { x: 8, z: -10 });
  const btn = add("button", {}, { x: -6, z: -10 });
  W(b, "4", tl, "R", "red");
  W(b, "3", tl, "Y", "yellow");
  W(b, "2", tl, "G", "green");
  W(tl, "GND", b, "GND", "black");
  W(b, "7", btn, 0, "yellow");
  W(btn, 1, b, "GND", "black");
  return c;
}

const METER_CODE = `// Akıllı sayaç: ACS712-05B OUT -> A0. 12 V hattaki akımı ölçer, güç ve enerjiyi hesaplar.
const float GERILIM = 12.0;
float enerjiWh = 0;

void setup() {
  Serial.begin(9600);
  Serial.println("Sayac basladi");
}

void loop() {
  long toplam = 0;
  for (int i = 0; i < 10; i++) toplam += analogRead(A0);
  float volt = (toplam / 10.0) * 5.0 / 1023.0;
  float akim = (volt - 2.5) / 0.185;          // 185 mV/A
  if (akim < 0.05) akim = 0;                   // gurultu esigi
  float guc = GERILIM * akim;
  enerjiWh += guc * 0.5 / 3600.0;              // yarim saniyelik dilim
  Serial.print("Akim: ");
  Serial.print(akim);
  Serial.print(" A  Guc: ");
  Serial.print(guc);
  Serial.println(" W");
  delay(500);
}
`;
function smartMeter() {
  const { c, b, add, W } = table("uno", METER_CODE);
  const ps = add("dcsupply", { voltage: 12 }, { x: -16, z: -6 });
  const cs = add("acs712", { range: 5 }, { x: -6, z: -10 });
  const sw = add("switch", { closed: true }, { x: 4, z: -14 });
  const lamp = add(
    "lamp",
    { resistance: 24, ratedPower: 10 },
    { x: 10, z: -14 },
  );
  const sw2 = add("switch", { closed: false }, { x: 4, z: -18 });
  const heat = add(
    "resistor",
    { resistance: 12, ratedPower: 20 },
    { x: 10, z: -18 },
  );
  W(ps, "+", cs, "IP+", "red");
  W(cs, "IP−", sw, 0, "red");
  W(sw, 1, lamp, 0, "red");
  W(lamp, 1, ps, "−", "black");
  W(cs, "IP−", sw2, 0, "red");
  W(sw2, 1, heat, 0, "red");
  W(heat, 1, ps, "−", "black");
  W(b, "5V", cs, "VCC", "red");
  W(cs, "GND", b, "GND", "black");
  W(cs, "OUT", b, "A0", "green");
  W(ps, "−", b, "GND", "black");
  return c;
}

// ---------------------------------------------------------------- katalog

const P = (name, role, type) => ({ name, role, type });

export const MORE_DEVICES = [
  // ======================================================== EV ALETLERİ
  {
    id: "su-isiticisi",
    cat: "home",
    icon: "🫖",
    name: "Elektrikli su ısıtıcısı (kettle)",
    summary:
      "Tabandaki rezistans suyu ısıtır; su kaynayınca buhar bir bimetal diski büker ve cihaz kendini kapatır.",
    steps: [
      "Anahtar kapanınca şebeke akımı tabandaki gizli rezistansa ulaşır; 2000 W’lık bir ısıtıcı yaklaşık 9 A çeker.",
      "Rezistans suyu ısıtır; su 100 °C’ye gelince kaynamaya başlar ve buhar üretir.",
      "Buhar bir kanaldan geçerek anahtarın arkasındaki bimetal diske ulaşır.",
      "Isınan bimetal disk “tık” diye ters yöne bükülür ve anahtarı mekanik olarak açar.",
      "Suyu olmadan çalıştırılırsa tabandaki ikinci bimetal (kuru çalışma koruması) ve termik sigorta akımı keser.",
    ],
    blocks: [
      ["230 V AC"],
      ["Açma-kapama anahtarı", "switch"],
      ["Bimetal termostat"],
      ["Rezistans", "resistor"],
      ["Termik sigorta", "fuse"],
    ],
    parts: [
      P(
        "Gizli (taban) rezistans",
        "Paslanmaz çelik tabanın altında, elektriği ısıya çevirir.",
        "resistor",
      ),
      P("Bimetal buhar termostatı", "Buharla ısınınca bükülüp anahtarı açar."),
      P(
        "Kuru çalışma koruması",
        "Su yokken taban aşırı ısınırsa devreyi keser.",
      ),
      P(
        "Termik sigorta",
        "Termostatlar arızalanırsa son güvenlik; bir kez atar.",
        "fuse",
      ),
      P(
        "Işıklı anahtar",
        "Çalıştığını gösteren lamba ya da LED’li anahtar.",
        "switch",
      ),
      P(
        "NTC sensör (elektronik modeller)",
        "Sıcaklık ayarlı modellerde suyu ölçer.",
        "ntc",
      ),
    ],
    safety:
      "Su ısıtıcısı şebekeyle ve yüksek akımla çalışır; kabloyu ıslak elle tutma, gövdeyi açma, kaynar sudan ve buhardan uzak dur.",
    fact: "Bimetal termostatı 1930’larda bulunan basit bir buluştur ve bugün de neredeyse bütün kettle’larda kullanılır.",
    detail: [
      "Kettle, elektrik enerjisini doğrudan ısıya çeviren en verimli ev aletlerinden biridir. Rezistanstan geçen akım, telin atomlarıyla çarpışan elektronlar yüzünden ısı üretir (P = U·I). 230 V’ta 2000 W çeken bir ısıtıcının direnci R = U²/P ≈ 26 Ω, akımı yaklaşık 8,7 A’dir. Isıtıcı suyun içinde ya da hemen altında olduğu için üretilen ısının yaklaşık %80–90’ı suya geçer.",
      "Bir litre suyu 20 °C’den 100 °C’ye çıkarmak için Q = m·c·ΔT = 1 kg × 4186 J/(kg·°C) × 80 °C ≈ 335 kJ gerekir. 2000 W’lık ısıtıcı saniyede 2000 J verdiğine göre kayıplarla birlikte bu iş yaklaşık 3 dakika sürer. Bu yüzden kettle’ı yalnızca ihtiyacın kadar suyla doldurmak doğrudan enerji ve zaman tasarrufudur.",
      "Kapanma işini çoğu modelde elektronik değil, bimetal disk yapar. Bimetal, ısıyla farklı oranlarda genleşen iki metalin (ör. çelik ve pirinç) birbirine kaynatılmasıyla yapılır. Isınınca bir yüzü diğerinden daha çok uzadığı için disk bükülür ve belirli bir sıcaklıkta aniden ters yöne “atlar”. Buhar yalnızca su kaynadığında oluştuğu için disk tam doğru anda ısınır.",
      "Simülasyondaki devre aynı işi elektronik olarak yapar: NTC termistörün direnci sıcaklık arttıkça düşer, LM358 karşılaştırıcı bu gerilimi potansiyometreyle ayarlanan eşikle karşılaştırır. Su yaklaşık 96 °C’yi geçince karşılaştırıcının çıkışı düşer, röle bırakır ve ısıtıcı durur. Sıcaklık ayarlı (ör. çay için 80 °C) kettle’lar tam olarak bu ilkeyle çalışır.",
      "Kireç, ısıtıcı yüzeyini bir yalıtkan gibi kaplar; ısı suya daha zor geçer, taban daha çok ısınır ve kaynama süresi uzar. Bu yüzden sert suyun olduğu yerlerde ara sıra sirke ya da limon tuzuyla kireç çözmek hem cihazın ömrünü uzatır hem de enerji kaybını azaltır.",
    ],
    specs: [
      ["Güç", "1800–2200 W"],
      ["Şebeke akımı", "~8–10 A"],
      ["Kapasite", "1,5–1,7 L"],
      ["1 L suyu kaynatma süresi", "~3 dakika"],
      ["Kapanma", "Bimetal, buharla ~100 °C’de"],
      ["Koruma", "Kuru çalışma bimetali + termik sigorta"],
    ],
    faults: [
      [
        "Su kaynıyor ama cihaz kapanmıyor",
        "Kapak açık kalmış ya da buhar kanalı tıkanmış olabilir; kapağı kapat. Devam ederse bimetal arızalıdır: kullanmayı bırak, yetkili servise götür.",
      ],
      [
        "Hiç ısıtmıyor, ışık yanmıyor",
        "Priz, fiş ya da tabandaki bağlantı kontrol edilir. Kuru çalıştırıldıysa termik sigorta atmış olabilir; değişimi yetkili servis yapmalıdır.",
      ],
      [
        "Kaynama çok uzun sürüyor",
        "Tabanda kalın kireç birikmiştir; kireç çözücüyle temizle.",
      ],
      [
        "Sigorta (şalter) atıyor",
        "Isıtıcıda kaçak ya da kısa devre olabilir; cihazı kullanma, yetkili servise göster.",
      ],
    ],
    tips: [
      "Yalnızca ihtiyacın kadar su kaynat; fazla su fazla enerji demektir.",
      "Kettle’ı güçlü başka bir cihazla (fırın, ısıtıcı) aynı uzatma kablosuna takma.",
      "Ayda bir kireç çözmek kaynama süresini kısaltır.",
    ],
    keywords: ["kettle", "bimetal", "termostat", "çaydanlık", "su ısıtıcı"],
    build: kettle,
  },
  {
    id: "ekmek-kizartma",
    cat: "home",
    icon: "🍞",
    name: "Ekmek kızartma makinesi",
    summary:
      "Kolu indirince bir zamanlayıcı başlar; süre dolana kadar ısıtıcı teller ekmeği kızartır, sonra yay ekmeği yukarı fırlatır.",
    steps: [
      "Kolu indirmek ekmeği aşağı taşır ve güç kontağını kapatır.",
      "Elektromıknatıs kolu aşağıda tutar; zamanlayıcı devresi saymaya başlar.",
      "Krom-nikel ısıtıcı teller kızarıp kızılötesi ışınımla ekmeğin yüzeyini kızartır.",
      "Kızartma düğmesi zamanlayıcının süresini (RC değerini) değiştirir.",
      "Süre dolunca elektromıknatıs bırakır, yay kolu ve ekmeği yukarı iter, ısıtıcı kapanır.",
    ],
    blocks: [
      ["Kol + kontak", "button"],
      ["Zamanlayıcı (555)", "ne555"],
      ["Röle / elektromıknatıs", "relaymod"],
      ["Isıtıcı teller", "resistor"],
    ],
    parts: [
      P(
        "Nikrom ısıtıcı teller",
        "Mika levhalara sarılı; kızarıp ısı yayar.",
        "resistor",
      ),
      P(
        "Zamanlayıcı devresi",
        "Kızartma süresini sayar (çoğu modelde RC + entegre).",
        "ne555",
      ),
      P(
        "Kızartma ayar düğmesi",
        "Süreyi belirleyen potansiyometre.",
        "potentiometer",
      ),
      P(
        "Elektromıknatıs",
        "Kolu süre bitene dek aşağıda tutar.",
        "electromagnet",
      ),
      P(
        "Zamanlama kondansatörü",
        "Direnç üzerinden yavaşça dolarak süreyi belirler.",
        "electrolytic",
      ),
      P("Termik sigorta", "Aşırı ısınmada akımı keser.", "fuse"),
    ],
    safety:
      "Çalışan makinenin içine asla çatal ya da bıçak sokma: teller şebeke gerilimindedir. Sıkışan ekmeği fişi çektikten ve makine soğuduktan sonra çıkar.",
    fact: "Isıtıcı teller 600 °C’nin üstüne çıkar; turuncu parıltının nedeni budur.",
    detail: [
      "Ekmek kızartma makinesi aslında ısıtıcı + zamanlayıcıdır. Ekmeğin her iki yanında mika levhalara sarılmış nikrom (nikel-krom) teller vardır. Nikromun direnci yüksektir ve kızgın hâlde bile oksitlenmez; 800–1000 W’lık bir makinede teller 600–800 °C’ye çıkar ve turuncu renkte parlar. Isı ekmeğe çoğunlukla kızılötesi ışınım olarak ulaşır; bu yüzden ekmek tele değmeden kızarır.",
      "Kızarma, ekmekteki şeker ve proteinlerin yaklaşık 140–160 °C’de girdiği Maillard tepkimesidir. Yüzey önce suyunu kaybeder, sonra renk ve aroma oluşur. Bu yüzden süre, sıcaklıktan daha önemli bir ayardır: aynı tel sıcaklığında 1 dakika açık, 3 dakika koyu kızartır.",
      "Zamanlayıcı genellikle bir direnç-kondansatör (RC) devresidir. Kondansatör direnç üzerinden dolar; gerilimi belirli bir eşiğe ulaşınca devre durumu değiştirir. Simülasyondaki 555 tek atımlık devresinde süre t = 1,1 · R · C ile hesaplanır: 100 kΩ ve 22 µF ile t ≈ 2,4 s olur (gerçek makinede yüzlerce kΩ ve daha büyük kondansatörlerle 1–4 dakika). Kızartma düğmesi bu direnci değiştirerek süreyi ayarlar.",
      "Süre dolunca 555’in çıkışı LOW olur, röle bırakır ve ısıtıcı durur. Gerçek makinede aynı anda kolu tutan elektromıknatıs da bırakır ve yay ekmeği yukarı fırlatır. Eski modellerde zamanlayıcının yerinde bir bimetal şerit vardı: ekmeğin yanında ısınan şerit bükülünce mandalı açardı.",
      "Ekmek kırıntıları dipte birikir ve yanabilir; bu yüzden makinelerin altında çıkarılabilir kırıntı tepsisi bulunur. Teller şebekeye doğrudan bağlı olduğundan makine açıkken içine metal sokmak elektrik çarpmasına yol açar.",
    ],
    specs: [
      ["Güç", "700–1000 W"],
      ["Tel sıcaklığı", "~600–800 °C"],
      ["Kızartma süresi", "1–4 dakika (6–7 kademe)"],
      ["Zamanlayıcı", "RC devresi / mikrodenetleyici"],
      ["Isıtıcı malzemesi", "Nikrom (Ni-Cr) tel, mika levha"],
    ],
    faults: [
      [
        "Kol aşağıda durmuyor",
        "Elektromıknatıs ya da zamanlayıcı kartı beslenmiyor; fiş ve prizi kontrol et. Sorun sürerse yetkili servise başvur.",
      ],
      [
        "Ekmeğin bir yüzü kızarmıyor",
        "Bir taraftaki ısıtıcı tel kopmuştur; tel değişimi yetkili serviste yapılır.",
      ],
      [
        "Kızartma ayarı tutmuyor",
        "Zamanlayıcıdaki ayar potansiyometresi ya da kondansatör yaşlanmıştır; servis gerektirir.",
      ],
      [
        "Yanık kokusu, duman",
        "Kırıntı tepsisi dolmuş; fişi çek, soğuyunca tepsiyi boşalt.",
      ],
    ],
    tips: [
      "Kırıntı tepsisini düzenli boşalt; birikmiş kırıntı yanar.",
      "Makineyi perde ve dolap altından uzak, açık bir yerde kullan.",
      "Tereyağlı ya da kremalı ekmek kızartma; damlayan yağ tellerde yanar.",
    ],
    keywords: ["tost", "555", "zamanlayıcı", "nikrom"],
    build: toaster,
  },
  {
    id: "induksiyon-ocak",
    cat: "home",
    icon: "🍳",
    name: "İndüksiyon ocak",
    summary:
      "Cam yüzeyin altındaki bobin hızla değişen bir manyetik alan üretir; bu alan tencerenin tabanında girdap akımları doğurup tencereyi doğrudan ısıtır.",
    steps: [
      "Şebeke gerilimi köprü diyotla doğrultulur.",
      "IGBT transistörler bu gerilimi 20–40 kHz’lik yüksek frekanslı akıma çevirir.",
      "Bu akım camın altındaki yassı bakır bobinde hızla yön değiştiren bir manyetik alan oluşturur.",
      "Alan, demir içeren tencere tabanında girdap akımları doğurur; tabanın direnci bu akımla ısınır.",
      "Kontrol kartı tencere olup olmadığını algılar, sıcaklığı NTC ile izler ve gücü ayarlar.",
    ],
    blocks: [
      ["230 V AC"],
      ["Doğrultucu", "bridge"],
      ["IGBT ile 20–40 kHz evirici"],
      ["Isıtma bobini", "inductor"],
      ["Tencere tabanı"],
      ["NTC + kontrol kartı", "ntc"],
    ],
    parts: [
      P("Köprü diyot", "Şebekeyi doğru gerilime çevirir.", "bridge"),
      P("IGBT", "Yüksek akımı on binlerce kez anahtarlayan güç transistörü."),
      P(
        "Litz telli bobin",
        "İnce tellerin örgüsü; yüksek frekansta kaybı azaltır.",
        "inductor",
      ),
      P(
        "Rezonans kondansatörü",
        "Bobinle birlikte rezonans devresi kurar.",
        "capacitor",
      ),
      P("NTC sensör", "Cam yüzeyin sıcaklığını ölçer.", "ntc"),
      P("Soğutma fanı", "IGBT ve bobini soğutur.", "fan"),
      P(
        "Mikrodenetleyici",
        "Güç kademesini, zamanlayıcıyı ve korumaları yönetir.",
      ),
    ],
    safety:
      "İçinde 300 V’u aşan doğru gerilim ve güçlü manyetik alan vardır; kalp pili kullananlar üreticinin önerdiği mesafeye dikkat etmeli. Ocağı açma.",
    fact: "Cam yüzey ısınmaz, ısınan tencerenin kendisidir; cam yalnızca tencereden geri ısınır.",
    detail: [
      "İndüksiyon ocak Faraday’ın indüksiyon yasasına dayanır: değişen bir manyetik alan, yakındaki bir iletkende gerilim ve akım doğurur. Trafoda bu akım ikinci bir sargıdan alınır; indüksiyon ocakta “ikinci sargı” tencerenin tabanıdır. Tabanda daireler çizen bu akımlara girdap (Foucault) akımları denir ve tabanın direncinde ısıya dönüşür (P = I²·R).",
      "Şebekenin 50 Hz’i bu iş için çok yavaştır. Ocak önce şebekeyi doğrultur (yaklaşık 325 V DC), sonra IGBT adlı güç transistörleriyle 20–40 kHz’de anahtarlar. Frekans yükseldikçe akımlar tabanın ince bir yüzey katmanında toplanır (deri etkisi); bu ince katmanın direnci büyük olduğu için ısınma çok etkili olur. 20 kHz insan kulağının üst sınırına yakındır; bazı tencerelerde hafif vızıltı duyulmasının nedeni budur.",
      "Tencerenin demir içermesi (ferromanyetik olması) gerekir. Demir manyetik alanı tabana yoğunlaştırır ve ek histerezis kaybıyla ısınmaya katkı yapar. Alüminyum ve bakır tencerelerin direnci çok küçük olduğu için yeterince ısınmaz; uygun olup olmadığını tabana bir mıknatıs tutarak anlayabilirsin.",
      "Verim yaklaşık %85–90’dır; gazlı ocakta bu oran %40, klasik elektrikli rezistanslı ocakta %70 civarındadır. Isı doğrudan tencerede oluştuğu için su çok hızlı kaynar ve tencere kaldırılınca ısıtma hemen durur. Kart, bobinden çekilen akımdaki değişimden tencerenin varlığını anlar; tencere yoksa ocak çalışmaz.",
      "Simülatörde yüksek frekanslı evirici yerine aynı ilkeyi gösteren trafo devresini açabilirsin: birinci sargıdaki değişen akım ikinci sargıda gerilim oluşturur. İndüksiyon ocakta ikinci sargının yerini tencere tabanı alır ve bu gerilim kısa devre akımı olarak tabanı ısıtır.",
    ],
    specs: [
      ["Göz başına güç", "1,4–3,7 kW"],
      ["Anahtarlama frekansı", "20–40 kHz"],
      ["DC bara gerilimi", "~325 V"],
      ["Verim", "%85–90"],
      ["Uygun tencere", "Mıknatıs tutan (demir içeren) taban"],
      ["Sıcaklık algılama", "Camın altında NTC"],
    ],
    faults: [
      [
        "Ekranda “tencere yok” uyarısı",
        "Tencere tabanı manyetik değil ya da çok küçük; mıknatısla dene, uygun tencere kullan.",
      ],
      [
        "Ocak kendi kendine kapanıyor",
        "Fan tozla tıkanmış ya da hava kanalı kapalı olabilir; aşırı ısınma koruması devreye girer. Sorun sürerse yetkili servise başvur.",
      ],
      [
        "Sigorta atıyor, hata kodu veriyor",
        "IGBT ya da doğrultucu arızası olabilir; içinde yüksek gerilim vardır, yalnız yetkili servis açmalıdır.",
      ],
      [
        "Cam yüzeyde çatlak",
        "Ocağı kullanma ve fişten/sigortadan kapat; cam değişimi yetkili servis işidir.",
      ],
    ],
    tips: [
      "Tencere tabanı ocak gözüyle aynı boyda olsun; küçük tabanda enerji boşa gider.",
      "Ocağın altındaki havalandırma boşluğunu kapatma.",
      "Kullanım sonrası cam bir süre sıcak kalır; sıcaklık uyarı ışığına dikkat et.",
    ],
    keywords: ["indüksiyon", "girdap akımı", "IGBT", "manyetik alan", "ocak"],
    project: "Trafo + doğrultucu (osiloskop)",
    simNote:
      "Aynı ilke: birinci sargıdaki değişen akım manyetik alanla ikinci sargıda gerilim oluşturur (ocakta ikinci sargı tencere tabanıdır).",
  },
  {
    id: "klima",
    cat: "home",
    icon: "❄️",
    name: "Klima (ısı pompası)",
    summary:
      "Soğutucu gazı sıkıştırıp genleştirerek odadaki ısıyı dışarı taşır; termostat oda sıcaklığına göre kompresörü yönetir.",
    steps: [
      "İç ünitedeki sensör oda sıcaklığını ölçer; kart bunu kumandadaki ayarla karşılaştırır.",
      "Oda sıcaksa kompresör çalışır ve soğutucu gazı sıkıştırarak ısıtır.",
      "Sıcak gaz dış ünitedeki radyatörde (kondenser) ısısını dışarı verir ve sıvılaşır.",
      "Sıvı, genleşme valfinden geçerken basıncı düşer ve çok soğur.",
      "Soğuk akışkan iç ünitedeki radyatörde (evaporatör) odanın ısısını emer; fan soğuk havayı odaya üfler.",
      "Kışın dört yollu vana akışı ters çevirir ve klima ısı pompası olarak ısıtır.",
    ],
    blocks: [
      ["Sıcaklık sensörü", "lm35"],
      ["Kontrol kartı", "uno"],
      ["Röle / inverter", "relaymod"],
      ["Kompresör"],
      ["Fan", "fan"],
    ],
    parts: [
      P("Sıcaklık sensörü (NTC)", "Oda ve boru sıcaklıklarını ölçer.", "lm35"),
      P(
        "Mikrodenetleyici kart",
        "Termostat, zamanlayıcı ve kumanda alıcısı.",
        "uno",
      ),
      P(
        "Kompresör",
        "Soğutucu gazı sıkıştırır; klimanın en çok enerji harcayan parçası.",
        "motor",
      ),
      P("İç ve dış fan", "Radyatörlerden hava geçirir.", "fan"),
      P(
        "Röle / inverter sürücü",
        "Kompresörü açıp kapatır ya da hızını ayarlar.",
        "relaymod",
      ),
      P("IR alıcı", "Kumandadan gelen komutu alır.", "irrecv"),
      P(
        "Dört yollu vana",
        "Soğutma ve ısıtma arasında akışı çevirir.",
        "solenoid",
      ),
    ],
    safety:
      "Klimalar ayrı hattan yüksek akım çeker ve soğutucu gaz basınç altındadır; montaj ve gaz dolumu yalnızca yetkili servis işidir.",
    fact: "Isı pompası, harcadığı her 1 kWh elektrikle odaya 3–4 kWh ısı taşıyabilir; çünkü ısıyı üretmez, dışarıdan taşır.",
    detail: [
      "Klima ısıyı “yok etmez”, bir yerden başka bir yere taşır. Bunun için soğutucu akışkanın (ör. R32) buharlaşırken çevresinden ısı alması ve yoğuşurken ısı vermesi kullanılır. Islak elini üflediğinde serinlemenin nedeni de aynıdır: buharlaşan su derinden ısı çeker.",
      "Kompresör gazı sıkıştırınca gazın basıncı ve sıcaklığı artar (bisiklet pompasının ısınması gibi). Bu sıcak gaz dış ünitede dış havadan daha sıcak olduğu için ısısını dışarı verir ve sıvılaşır. Sıvı dar bir genleşme valfinden geçince basıncı aniden düşer, kaynama noktası düşer ve odadan bile soğuk hâle gelir. İç ünitede buharlaşırken odanın ısısını emer, döngü yeniden başlar.",
      "Verim COP (performans katsayısı) ile ölçülür: taşınan ısı / harcanan elektrik. İyi bir inverter klimada COP 3–5 arasıdır; yani 1 kW elektrikle 3–5 kW ısı taşınır. Dış hava ile oda arasındaki sıcaklık farkı büyüdükçe COP düşer. Bu yüzden klimayı 18 °C yerine 24–26 °C’ye ayarlamak, her derece için yaklaşık %5–8 tasarruf sağlar.",
      "Termostat histerezis kullanır: simülasyondaki kodda klima oda 26 °C’yi geçince çalışır, 24 °C’nin altına inince durur. İki eşik arasındaki bu boşluk, kompresörün birkaç saniyede bir açılıp kapanmasını önler; çünkü her kalkışta motor büyük akım çeker ve yıpranır. İnverter klimalar bunun yerine kompresörün hızını sürekli ayarlar, böylece sıcaklık daha sabit kalır.",
      "Simülasyonda LM35 sensörü 10 mV/°C verir; Arduino analogRead ile okuyup dereceye çevirir (derece = okuma × 500 / 1023), röle ise kompresör yerine 12 V fanı çalıştırır. Gerçek klimada aynı karar bir mikrodenetleyicide verilir ama kompresör şebekeden beslenir.",
    ],
    specs: [
      ["Soğutma kapasitesi", "9000–24000 BTU/h (2,6–7 kW)"],
      ["Elektrik gücü", "~0,8–2,5 kW"],
      ["COP / SEER", "3–5 / 6–8"],
      ["Önerilen yaz ayarı", "24–26 °C"],
      ["Soğutucu gaz", "R32 / R410A"],
      ["Termostat histerezisi", "~1–2 °C"],
    ],
    faults: [
      [
        "Soğutmuyor, sadece fan çalışıyor",
        "Gaz eksik ya da kompresör çalışmıyor olabilir; gaz devresi yalnızca yetkili servis tarafından kontrol edilir.",
      ],
      [
        "İç üniteden su damlıyor",
        "Yoğuşma suyu tahliye borusu tıkanmış; yetkili servise temizlet.",
      ],
      [
        "Kötü koku, zayıf hava akışı",
        "Filtreler tozlanmış; iç ünite filtresini çıkarıp yıka ve kurut.",
      ],
      [
        "Sık açılıp kapanıyor",
        "Ayar sıcaklığı oda sıcaklığına çok yakın ya da sensör güneş alıyor; sorun sürerse servis çağır.",
      ],
    ],
    tips: [
      "Filtreleri 2–4 haftada bir temizle; tıkalı filtre tüketimi artırır.",
      "Kapı ve pencereleri kapalı tut, güneşli camlara perde çek.",
      "Dış sıcaklıkla iç ayar arasındaki farkı 6–8 °C’yi geçmeyecek biçimde tut.",
    ],
    keywords: [
      "klima",
      "ısı pompası",
      "kompresör",
      "termostat",
      "histerezis",
      "inverter",
    ],
    build: airCon,
  },

  // ======================================================== KİŞİSEL ELEKTRONİK
  {
    id: "bluetooth-hoparlor",
    cat: "personal",
    icon: "🔊",
    name: "Bluetooth hoparlör",
    summary:
      "Telefondan kablosuz gelen ses verisini analog sinyale çevirir, bir ses yükselteciyle güçlendirip hoparlör zarını titreştirir.",
    steps: [
      "Bluetooth çipi telefondan sıkıştırılmış ses verisini (SBC, AAC) alır ve açar.",
      "DAC (sayısaldan analoğa çevirici) sayıları değişen bir gerilime dönüştürür.",
      "Ses seviyesi bu küçük sinyali ayarlar; yükselteç onu hoparlörü sürebilecek güce çıkarır.",
      "Hoparlörün bobinindeki akım mıknatısla etkileşir, zar ileri geri titreşir ve hava basınç dalgaları (ses) oluşur.",
      "İçteki Li-ion pil bir şarj devresiyle USB’den dolar.",
    ],
    blocks: [
      ["Bluetooth modülü", "hc05"],
      ["DAC / ses sinyali", "funcgen"],
      ["Ses ayarı", "potentiometer"],
      ["Yükselteç", "lm386"],
      ["Hoparlör", "speaker"],
    ],
    parts: [
      P(
        "Bluetooth ses çipi",
        "Kablosuz veriyi alır, açar ve DAC’a verir.",
        "hc05",
      ),
      P(
        "Ses yükselteci (LM386 / D sınıfı)",
        "Zayıf sinyali hoparlörü sürecek güce çıkarır.",
        "lm386",
      ),
      P(
        "Hoparlör (sürücü)",
        "Elektrik sinyalini havada titreşime çevirir.",
        "speaker",
      ),
      P(
        "Çıkış kondansatörü",
        "DC’yi keser, yalnız ses (AC) hoparlöre geçer.",
        "electrolytic",
      ),
      P(
        "Ses ayar potansiyometresi",
        "Girişteki sinyali böler.",
        "potentiometer",
      ),
      P("Li-ion pil + şarj modülü", "Taşınabilir enerji.", "tp4056"),
    ],
    safety:
      "Kulağa yakın, yüksek seste uzun süre dinleme işitmeye kalıcı zarar verir. Şişmiş pilli hoparlörü şarj etme.",
    fact: "Küçük hoparlörlerdeki pasif radyatör (motorsuz ikinci zar), kutudaki hava basıncıyla titreşip bası güçlendirir.",
    detail: [
      "Ses, havadaki basınç dalgalarıdır. Hoparlörde kalıcı bir mıknatısın içinde hareket edebilen bir bobin ve ona bağlı hafif bir zar vardır. Bobinden geçen akım yön değiştirdikçe mıknatısla bobin arasındaki kuvvet (F = B·I·L) yön değiştirir ve zar ileri geri itilir. 440 Hz’lik bir sinyal, zarın saniyede 440 kez gidip gelmesi ve “la” notası demektir.",
      "Bluetooth ile gelen ses sayılardır. Çip bu sayıları DAC’a verir ve saniyede 44 100 ya da 48 000 kez yeni bir gerilim değeri üretir. Bu sinyal birkaç yüz milivolttur ve 8 Ω’luk hoparlörü sürecek akımı veremez. Yükselteç, küçük giriş gerilimini aynı biçimde ama daha büyük gerilim ve akımla tekrarlar.",
      "Simülasyondaki LM386 klasik bir küçük güç yükseltecidir; iç kazancı 20’dir (26 dB). USB’den 5 V ile beslendiğinde çıkışı yaklaşık 2,5 V etrafında salınır. Hoparlöre doğrudan bağlanırsa bu DC gerilim bobinden sürekli akım geçirip onu ısıtır; bu yüzden araya 220 µF kondansatör konur: kondansatör DC’yi engeller, değişen ses sinyalini geçirir. 0,1 V’luk giriş ~1,1 V tepe çıkışa dönüşür; hoparlöre yaklaşık 0,1 W düşer.",
      "Modern taşınabilir hoparlörlerde D sınıfı yükselteçler kullanılır: çıkış transistörlerini yüzlerce kHz’de açıp kapatır (PWM) ve ortalama gerilimle sesi oluşturur. Transistörler ya tam açık ya tam kapalı olduğu için verim %90’a çıkar; LM386 gibi doğrusal yükselteçlerde bu oran %50’nin altındadır. Pilin uzun dayanmasının sırrı budur.",
      "Ses gücü ile algılanan ses şiddeti doğru orantılı değildir: gücü 10 katına çıkarmak sesi yaklaşık 10 dB artırır ve kulağa “iki kat” yüksek gelir. Bu yüzden 5 W ve 10 W hoparlörlerin ses farkı sanıldığı kadar büyük değildir; kutunun yapısı ve hoparlörün verimi en az güç kadar önemlidir.",
    ],
    specs: [
      ["Çıkış gücü", "3–20 W"],
      ["Frekans aralığı", "~80 Hz – 20 kHz"],
      ["Pil", "3,7 V Li-ion, 1000–5000 mAh"],
      ["Çalma süresi", "6–20 saat"],
      ["Bluetooth menzili", "~10 m (açık alanda)"],
      ["Yükselteç verimi", "D sınıfı ~%90, LM386 ~%50"],
    ],
    faults: [
      [
        "Ses cızırtılı ya da bozuk",
        "Ses çok yüksek (kırpılma) ya da hoparlör zarı yırtılmış; sesi biraz kıs, sürerse hoparlörü kontrol ettir.",
      ],
      [
        "Eşleşmiyor",
        "Hoparlörü eşleşme moduna al, telefonda eski kaydı sil ve yeniden eşleştir.",
      ],
      [
        "Şarj olmuyor, pil şişmiş",
        "Pil ömrünü doldurmuş; kullanma ve şarj etme, pil değişimi için servise götür.",
      ],
      [
        "Ses kesik kesik",
        "Arada duvar ya da Wi-Fi yoğunluğu var; telefonu yaklaştır.",
      ],
    ],
    tips: [
      "Pili tamamen bitirmeden şarj et; Li-ion piller %20–80 arasında daha uzun yaşar.",
      "Hoparlörü köşeye koymak bası güçlendirir.",
      "Yüksek seste uzun süre dinleme; arada mola ver.",
    ],
    keywords: ["hoparlör", "amfi", "yükselteç", "LM386", "ses", "bluetooth"],
    build: speakerAmp,
  },
  {
    id: "powerbank",
    cat: "personal",
    icon: "🔋",
    name: "Powerbank (taşınabilir şarj cihazı)",
    summary:
      "İçindeki Li-ion hücreleri USB’den güvenle doldurur; telefonu şarj ederken hücrenin 3,7 V’unu USB’nin 5 V’una yükseltir.",
    steps: [
      "USB girişinden gelen 5 V şarj entegresine (ör. TP4056) gider.",
      "Entegre hücreyi önce sabit akımla, 4,2 V’a yaklaşınca sabit gerilimle doldurur.",
      "Koruma devresi aşırı şarj, aşırı deşarj ve kısa devrede hücreyi ayırır.",
      "Telefon takılınca yükseltici (boost) dönüştürücü 3,0–4,2 V’u 5 V’a çıkarır.",
      "LED’ler ya da küçük ekran hücrenin gerilimine bakarak doluluk oranını gösterir.",
    ],
    blocks: [
      ["USB giriş", "usbc"],
      ["Şarj entegresi", "tp4056"],
      ["Li-ion hücre", "lipo"],
      ["Yükseltici 5 V"],
      ["USB çıkış"],
    ],
    parts: [
      P(
        "Li-ion / Li-po hücreler",
        "Enerjiyi kimyasal olarak depolar (3,7 V nominal).",
        "lipo",
      ),
      P("Şarj entegresi", "Sabit akım / sabit gerilim şarj yapar.", "tp4056"),
      P(
        "Koruma entegresi + MOSFET",
        "Aşırı şarj, deşarj ve kısa devreye karşı keser.",
        "nmos",
      ),
      P(
        "Yükseltici dönüştürücü bobini",
        "Enerjiyi depolayıp daha yüksek gerilimde bırakır.",
        "inductor",
      ),
      P("USB-C konnektör", "Giriş ve çıkış.", "usbc"),
      P("Doluluk LED’leri", "Kalan enerjiyi gösterir.", "led"),
    ],
    safety:
      "Şişmiş, ezilmiş ya da ısınan powerbank’ı kullanma ve şarj etme; Li-ion hücreler yangın çıkarabilir. Uçakta bagaja değil kabine al.",
    fact: "10 000 mAh yazan bir powerbank 3,7 V’ta 37 Wh enerji taşır; 5 V çıkışta kayıplarla birlikte telefona ancak ~6000–6500 mAh aktarabilir.",
    detail: [
      "Powerbank’ın kalbi Li-ion hücrelerdir. Bir hücre tam doluyken 4,2 V, nominal 3,6–3,7 V, boşken yaklaşık 3,0 V verir. Şarj olurken lityum iyonları katottan anoda, kullanılırken anottan katoda geçer. Hücre 4,2 V’un üstüne zorlanırsa ya da 2,5 V’un altına boşaltılırsa kimyasal yapısı bozulur; bu yüzden her hücrenin yanında bir koruma devresi vardır.",
      "Şarj iki aşamalıdır. Önce sabit akım (CC): TP4056 gibi bir entegre hücreye ayarlı akımı (ör. 1 A) basar ve gerilim yavaşça yükselir. Gerilim 4,2 V’a ulaşınca sabit gerilim (CV) aşamasına geçilir: gerilim sabit tutulur, akım kendiliğinden azalır. Akım ayarın onda birine düşünce şarj biter. Simülasyonda ampermetre bu akımı gösterir: USB takılıyken hücreye yaklaşık 0,9 A girer.",
      "Telefon 5 V ister ama hücre 3,7 V’tur. Bu yüzden çıkışta bir yükseltici (boost) dönüştürücü vardır: bir MOSFET bobini yüzlerce kHz’de toprağa bağlayıp bırakır. Bağlıyken bobinde manyetik enerji birikir; bırakılınca bobin akımı sürdürmek için gerilimini yükseltir ve diyot üzerinden çıkış kondansatörünü 5 V’a doldurur. Verim %85–92’dir.",
      "mAh değerinin yanıltıcı olmasının nedeni budur: 10 000 mAh × 3,7 V = 37 Wh. Bu enerji 5 V’a yükseltilirken %10–15 kaybolur; 5 V’ta yaklaşık 6500 mAh kalır. Telefonun kendi pili de şarj olurken ısınarak enerji kaybeder; sonuçta 4000 mAh’lik bir telefonu yaklaşık 1,5 kez doldurabilirsin.",
      "Simülasyondaki devre şarj tarafını gösterir: USB-C girişi TP4056 üzerinden hücreyi doldurur, kırmızı LED girişin bağlı olduğunu gösterir; USB çekilince yük OUT uçlarından doğrudan hücreden beslenmeye devam eder. Yükseltici kısım simülatörde ayrı bir parça olmadığından metinle anlatılmıştır.",
    ],
    specs: [
      ["Hücre gerilimi", "3,0–4,2 V (nominal 3,7 V)"],
      ["Tipik kapasite", "5000–20 000 mAh (18–74 Wh)"],
      ["Çıkış", "5 V / 2–3 A; hızlı şarjda 9–12 V"],
      ["Dönüştürücü verimi", "%85–92"],
      ["Şarj yöntemi", "Sabit akım + sabit gerilim (CC/CV)"],
      ["Ömür", "~300–500 tam döngü"],
    ],
    faults: [
      [
        "Çok çabuk bitiyor",
        "Hücreler yaşlanmış ve kapasite düşmüştür; yenisiyle değiştir, eskisini pil toplama kutusuna at.",
      ],
      [
        "Telefonu şarj etmiyor",
        "Kablo ya da USB ucu arızalı olabilir; başka kabloyla dene. Hızlı şarj uyumsuzluğunda farklı çıkışı kullan.",
      ],
      [
        "Şişme, ısınma, koku",
        "Hücre hasarlı: hemen kullanmayı bırak, yanmaz bir yüzeye koy ve toplama noktasına teslim et.",
      ],
      [
        "LED’ler hep aynı doluluğu gösteriyor",
        "Ölçüm devresi kalibrasyonu kaçmış olabilir; bir kez tamamen doldur.",
      ],
    ],
    tips: [
      "Uzun süre kullanmayacaksan %40–60 dolulukta sakla.",
      "Kaliteli, uygun akımlı kablo kullan; ince kablolar ısınır.",
      "Powerbank’ı güneşte, arabada bırakma; ısı hücreyi yaşlandırır.",
    ],
    keywords: ["powerbank", "li-ion", "tp4056", "mah", "boost", "şarj"],
    build: powerbank,
  },
  {
    id: "oyun-kumandasi",
    cat: "personal",
    icon: "🎮",
    name: "Oyun kumandası",
    summary:
      "Analog kolların konumunu potansiyometrelerle ölçer, düğmeleri okur ve oyuna gönderir; titreşim motoruyla geri bildirim verir.",
    steps: [
      "Her analog kolun altında iki potansiyometre vardır: biri X, biri Y eksenini ölçer.",
      "Mikrodenetleyici ADC ile bu gerilimleri sayıya çevirir (0–1023).",
      "Kolun ortada titrememesi için küçük değişimler “ölü bölge” ile yok sayılır.",
      "Düğmeler iletken kauçukla devreyi kapatır; işlemci hangisine basıldığını okur.",
      "Veri kablo ya da Bluetooth ile konsola gider; oyun isterse titreşim motorları çalıştırılır.",
    ],
    blocks: [
      ["Analog kol", "joystick"],
      ["Mikrodenetleyici", "uno"],
      ["Bluetooth / USB", "hc05"],
      ["Transistör sürücü", "npn"],
      ["Titreşim motoru", "vibmotor"],
    ],
    parts: [
      P(
        "Analog kol (2 potansiyometre + buton)",
        "Konumu iki gerilimle bildirir.",
        "joystick",
      ),
      P("Mikrodenetleyici", "Girişleri okur, veriyi paketler.", "uno"),
      P(
        "Titreşim motoru (eksantrik ağırlıklı)",
        "Dengesiz ağırlığı dönünce kumandayı sarsar.",
        "vibmotor",
      ),
      P(
        "Transistör + koruma diyotu",
        "Motoru pin yerine taşıyıcı akımla sürer.",
        "npn",
      ),
      P(
        "Düğmeler (iletken kauçuk)",
        "Basınca kart üzerindeki pedleri birleştirir.",
        "button",
      ),
      P("Bluetooth modülü", "Kablosuz bağlantı.", "hc05"),
      P(
        "İvmeölçer/jiroskop (bazı modellerde)",
        "Hareketle kontrol.",
        "mpu6050",
      ),
    ],
    safety:
      "Güvenlidir. Şarjlı modellerde şişmiş pili kullanma; kabloyu çekerek değil fişten tutarak çıkar.",
    fact: "Zamanla kolun kendiliğinden hareket etmesi (“drift”), potansiyometrenin karbon izinin aşınmasından kaynaklanır; yeni kumandalarda bu yüzden Hall sensörlü kollar kullanılır.",
    detail: [
      "Analog kol aslında birbirine dik iki potansiyometredir. Potansiyometre bir gerilim bölücüdür: 5 V ile toprak arasındaki direnç yolunda kayan bir uç vardır. Kol ortadayken orta uç yaklaşık 2,5 V verir; sağa itilince 5 V’a, sola itilince 0 V’a yaklaşır. Mikrodenetleyicinin 10 bitlik ADC’si bunu 0–1023 arası sayıya çevirir; orta değer yaklaşık 512’dir.",
      "Mekanik parçalar mükemmel değildir: kol ortaya döndüğünde tam 512 yerine 498 ya da 525 okunabilir. Oyunda karakterin kendi kendine yürümemesi için yazılım ortadaki küçük bir aralığı sıfır kabul eder; buna ölü bölge (dead zone) denir. Simülasyondaki kod ±60’lık bir ölü bölge kullanır ve sapmayı −512…+511 arası bir sayı olarak seri porta yazar.",
      "Düğmelerde INPUT_PULLUP kullanılır: pin içerideki yaklaşık 30–50 kΩ’luk dirençle 5 V’a çekilir, düğmeye basınca toprağa bağlanır ve LOW okunur. Böylece fazladan direnç gerekmez. Gerçek kumandalarda düğmeler bir tuş matrisi ya da kaydırma yazmacıyla okunur, işlemci saniyede yüzlerce kez tüm girişleri tarar.",
      "Titreşim motorunun milinde dengesiz bir ağırlık vardır; motor dönünce merkezkaç kuvveti kumandayı sarsar. Motor 60–100 mA çeker, Arduino pininin güvenli sınırı ise yaklaşık 20 mA’dir. Bu yüzden motor bir transistörle sürülür: pin yalnızca birkaç mA’lik baz akımı verir, transistör motorun akımını taşır. Motora ters paralel bağlı diyot, motor kapanırken bobinin oluşturduğu ters gerilim darbesini söndürür.",
      "Kablosuz kumandalar saniyede 100–1000 kez veri paketi gönderir; gecikme (input lag) birkaç milisaniyedir. Yeni nesil kollarda potansiyometre yerine Hall sensörü ve mıknatıs kullanılır: temas olmadığı için aşınma da, drift de olmaz.",
    ],
    specs: [
      ["Analog eksen çözünürlüğü", "8–16 bit (Arduino ADC: 10 bit)"],
      ["Kol potansiyometresi", "~10 kΩ"],
      ["Titreşim motoru", "3 V, 60–100 mA"],
      ["Veri gönderme hızı", "125–1000 Hz"],
      ["Pil", "Li-ion 600–1500 mAh ya da 2 × AA"],
    ],
    faults: [
      [
        "Karakter kendi kendine yürüyor (drift)",
        "Kol potansiyometresi aşınmış ya da kirlenmiş; kalibrasyon yap, düzelmezse kol modülü değiştirilir.",
      ],
      [
        "Bir düğme bazen basmıyor",
        "İletken kauçuk ya da ped kirlenmiş; servis ya da temizlik gerekir.",
      ],
      [
        "Titreşim yok",
        "Motor bağlantısı kopmuş ya da motor sıkışmıştır; ayarlarda titreşimin açık olduğunu kontrol et.",
      ],
      [
        "Sık bağlantı kopması",
        "Pil zayıf ya da arada engel var; şarj et, konsola yaklaş.",
      ],
    ],
    tips: [
      "Kumandayı düşürme; kol mekanizması darbeye hassastır.",
      "Kolları kirli ve yağlı elle kullanma; toz potansiyometreye girer.",
      "Oyunun ayarlarındaki ölü bölge değerini kumandanın durumuna göre ayarlayabilirsin.",
    ],
    keywords: ["gamepad", "joystick", "kol", "titreşim", "ölü bölge", "konsol"],
    build: gamepad,
  },
  {
    id: "akilli-saat",
    cat: "personal",
    icon: "⌚",
    name: "Akıllı saat / bileklik",
    summary:
      "İvmeölçerle adımlarını sayar, yeşil LED ve ışık sensörüyle nabzını ölçer, verileri Bluetooth ile telefona gönderir.",
    steps: [
      "İvmeölçer bileğin her yöndeki hareketini saniyede onlarca kez ölçer.",
      "Yazılım yürürken oluşan düzenli tepe noktalarını sayarak adım hesaplar.",
      "Arkadaki yeşil LED’ler cilde ışık verir; fotodiyot geri dönen ışığı ölçer.",
      "Kalp her attığında damarlardaki kan artar, daha çok yeşil ışık emilir; bu küçük dalgalanmalardan nabız bulunur.",
      "Sonuçlar ekranda gösterilir ve Bluetooth Low Energy ile telefona aktarılır.",
    ],
    blocks: [
      ["İvmeölçer / jiroskop", "mpu6050"],
      ["Nabız sensörü (LED + fotodiyot)", "photodiode"],
      ["Mikrodenetleyici"],
      ["Ekran", "oled"],
      ["Bluetooth LE", "hc05"],
      ["Li-ion pil", "lipo"],
    ],
    parts: [
      P(
        "MEMS ivmeölçer + jiroskop",
        "Hareketi ve dönmeyi ölçer; adım sayar.",
        "mpu6050",
      ),
      P("Fotodiyot", "Ciltten dönen ışığı akıma çevirir.", "photodiode"),
      P("Yeşil LED’ler", "Cilde ışık gönderir.", "led"),
      P("OLED ekran", "Az enerjiyle parlak görüntü.", "oled"),
      P("Titreşim motoru", "Bildirimleri titreşimle bildirir.", "vibmotor"),
      P("Li-po pil", "İnce ve hafif enerji deposu.", "lipo"),
      P("Bluetooth LE radyo", "Telefonla az enerjiyle haberleşir.", "hc05"),
    ],
    safety:
      "Güvenlidir; ancak tıbbi cihaz değildir. Nabız ya da oksijen değerleri sağlık kararı için tek başına kullanılmamalı, şüphede doktora danışılmalı.",
    fact: "Yeşil ışık kullanılır çünkü kan (hemoglobin) yeşil ışığı kırmızıdan çok daha güçlü emer; nabız sinyali daha belirgin olur.",
    detail: [
      "Akıllı saatin içindeki ivmeölçer, telefonlardakiyle aynı MEMS (mikro elektromekanik sistem) teknolojisini kullanır. Silisyumdan oyulmuş, yaylarla asılı minicik bir kütle vardır; bilek hızlanınca kütle eylemsizlik yüzünden geride kalır ve çevresindeki kapasitörlerin aralığı değişir. Bu kapasite değişimi ölçülerek ivme bulunur. Yürürken her adımda bilekte düzenli bir ivme tepesi oluşur; yazılım bu tepeleri sayar ve sallanmayı adımdan ayırmak için ritim ve büyüklük kontrolü yapar.",
      "Nabız ölçümü fotopletismografi (PPG) adını taşır. Saatin arkasındaki yeşil LED’ler cilde ışık verir, ışığın bir kısmı doku ve kan tarafından emilir, kalanı fotodiyota geri döner. Kalp her kasıldığında atardamarlardaki kan hacmi biraz artar ve geri dönen ışık yaklaşık %1–2 azalır. Saat bu küçük dalgalanmanın periyodunu ölçer: tepeler arası 0,8 s ise nabız 60 / 0,8 = 75 atım/dakikadır.",
      "Asıl zorluk gürültüdür. Kol hareket ettiğinde sensör cilde göre kayar ve nabızdan çok daha büyük sinyaller oluşur. Bu yüzden saat ivmeölçer verisini de kullanır: hareketten kaynaklanan değişimi sinyalden çıkarmaya çalışır. Koşarken ölçümlerin daha az güvenilir olması bundandır. Kan oksijeni (SpO₂) ölçen modeller kırmızı ve kızılötesi ışığın emilme oranını karşılaştırır.",
      "Pil genellikle 200–500 mAh’dir. Uzun dayanması için işlemci çoğu zaman uykudadır; sensörler kendi küçük belleklerinde veri biriktirip işlemciyi ara sıra uyandırır. Bluetooth Low Energy (BLE) kısa veri paketlerini milisaniyeler içinde gönderip radyoyu kapatır. Ekran en çok enerji harcayan parçadır; bu yüzden bilek kalkınca açılır.",
      "Simülatörde aynı MEMS ilkesini MPU6050 ivmeölçerli su terazisi projesiyle deneyebilirsin: kartı eğdikçe ivme eksenlerinin nasıl değiştiğini görürsün. Adım sayar, bu verinin zaman içinde tepe noktalarını sayan bir programdır.",
    ],
    specs: [
      ["İvmeölçer aralığı", "±2 … ±16 g"],
      ["Nabız ölçüm yöntemi", "PPG, yeşil LED (~530 nm)"],
      ["Nabız aralığı", "30–220 atım/dk"],
      ["Pil", "200–500 mAh Li-po"],
      ["Pil ömrü", "1–14 gün"],
      ["Kablosuz", "Bluetooth Low Energy"],
    ],
    faults: [
      [
        "Nabız tutarsız ölçülüyor",
        "Saat gevşek takılmış ya da sensör kirli; bileğe biraz daha sıkı tak, arka yüzü temizle.",
      ],
      [
        "Adım sayısı az/çok",
        "Saat yanlış bilekte ayarlanmış olabilir; uygulamada bilek ve boy bilgisini düzelt.",
      ],
      [
        "Pil çabuk bitiyor",
        "Sürekli açık ekran, GPS ya da sık bildirim; ayarlardan kapat. Pil yaşlandıysa servis.",
      ],
      [
        "Telefona bağlanmıyor",
        "Bluetooth’u kapatıp aç, uygulamayı güncelle, saati yeniden başlat.",
      ],
    ],
    tips: [
      "Nabız için saati bilek kemiğinin bir parmak üstüne tak.",
      "Saati suya dayanıklılık sınıfına uygun kullan; sıcak suda ve saunada takma.",
      "Sağlık verilerini eğilim olarak yorumla, tek ölçüme güvenme.",
    ],
    keywords: [
      "akıllı saat",
      "bileklik",
      "nabız",
      "PPG",
      "adım sayar",
      "ivmeölçer",
    ],
    project: "MPU6050 su terazisi",
    simNote:
      "Aynı MEMS ilkesi: MPU6050 ivmeölçerle eğim ve hareketi ölçme (adım sayar bu verinin tepe noktalarını sayar).",
  },

  // ======================================================== GÜVENLİK VE BİNA
  {
    id: "hirsiz-alarmi",
    cat: "safety",
    icon: "🚨",
    name: "Kapı / pencere hırsız alarmı",
    summary:
      "Kapı kasasındaki reed anahtar, kapıdaki mıknatıs uzaklaşınca açılır; alarm devresi bunu algılayıp siren çalar.",
    steps: [
      "Kapı kasasına reed anahtar, kapı kanadına küçük bir mıknatıs yerleştirilir.",
      "Kapı kapalıyken mıknatıs reed’in dillerini birleştirir: devre kapalıdır.",
      "Kapı açılınca mıknatıs uzaklaşır, reed açılır.",
      "Alarm devresi kurulu (devrede) ise transistör iletime geçer ve siren çalar.",
      "Gelişmiş sistemlerde kart birkaç saniyelik giriş süresi tanır, şifre girilmezse sireni çalar ve telefona mesaj gönderir.",
    ],
    blocks: [
      ["Reed anahtar + mıknatıs", "reed"],
      ["Kurma anahtarı", "switch"],
      ["Transistör", "npn"],
      ["Siren", "buzzer"],
      ["Uyarı LED’i", "led"],
    ],
    parts: [
      P(
        "Reed anahtar",
        "Mıknatıs yakınken kapanır; kapının konumunu bildirir.",
        "reed",
      ),
      P("Mıknatıs", "Kapı kanadına takılır."),
      P(
        "Kurma anahtarı / tuş takımı",
        "Alarmı devreye alır ya da çıkarır.",
        "switch",
      ),
      P("NPN transistör", "Küçük sinyalle sireni sürer.", "npn"),
      P("Siren / buzzer", "Yüksek sesli uyarı.", "buzzer"),
      P("Pull-up direnci", "Reed açılınca tabana akım sağlar.", "resistor"),
      P("Yedek pil", "Elektrik kesilse de çalışmasını sağlar.", "battery"),
    ],
    safety:
      "Devre 9 V ile güvenlidir. Bina alarm sistemlerinin şebeke ve telefon bağlantılarını yetkili kurulumcu yapmalıdır.",
    fact: "Bu devre “normalde kapalı” döngü kullanır: hırsız kabloyu keserse de alarm çalar, çünkü kesik kablo açık kapıyla aynı görünür.",
    detail: [
      "Reed anahtar, içinde soy gaz bulunan küçük bir cam tüptür. Tüpün içinde birbirine çok yakın iki ince ferromanyetik metal dil vardır. Mıknatıs yaklaşınca diller mıknatıslanır, birbirini çeker ve değer; devre kapanır. Mıknatıs 1–2 cm’den fazla uzaklaşınca dillerin yay kuvveti baskın gelir ve ayrılırlar. Hareketli parçası çok küçük olduğu için milyonlarca kez açılıp kapanabilir.",
      "Simülasyondaki devrede transistörün tabanı 10 kΩ’luk bir dirençle artıya çekilmiştir. Kapı kapalıyken reed kapalıdır ve tabanı doğrudan toprağa bağlar: tabanda gerilim yoktur, transistör kesimdedir, siren susar. Kapı açılınca reed açılır; artık 10 kΩ ve 4,7 kΩ üzerinden tabana yaklaşık 0,5 mA akar. BC547’nin akım kazancı 100’ün üzerinde olduğundan bu, buzzer ve LED’in 40–50 mA’ini rahatça çekmeye yeter.",
      "Bu düzen bilinçli olarak “normalde kapalı” seçilmiştir. Kapı ile alarm arasındaki kablo kesilirse devre, kapı açılmış gibi davranır ve alarm yine çalar. Normalde açık bir düzende kablo kesmek alarmı tamamen etkisiz bırakırdı. Profesyonel sistemler buna ek olarak döngüye bilinen bir direnç koyar (EOL direnci): kısa devre de, kesik de ayrı ayrı fark edilir.",
      "Kurma anahtarı açıkken devrenin beslemesi kesilir ve kapı rahatça açılıp kapanabilir. Gerçek alarm panellerinde bu işi şifreli tuş takımı yapar; panel bir mikrodenetleyicidir ve “kurulu”, “giriş gecikmesi”, “alarm” gibi durumlar arasında geçiş yapan bir durum makinesi çalıştırır. Simülatördeki “Hırsız alarmı (durum makinesi)” projesi bu yazılım tarafını gösterir.",
      "Kapı ve pencere sensörleri genellikle PIR hareket sensörleriyle birlikte kullanılır: reed, kapının açıldığını; PIR, içeride biri dolaştığını söyler. Sirenler 100–120 dB ses verir; elektrik kesildiğinde sistemin çalışmaya devam etmesi için panelde yedek akü bulunur.",
    ],
    specs: [
      ["Reed anahtarlama mesafesi", "~10–20 mm"],
      ["Reed ömrü", "10⁷–10⁹ anahtarlama"],
      ["Siren ses seviyesi", "100–120 dB"],
      ["Bekleme akımı", "birkaç mA"],
      ["Besleme", "9–12 V + yedek akü"],
    ],
    faults: [
      [
        "Kapı kapalıyken alarm çalıyor",
        "Mıknatıs ile reed arası açılmış ya da hizası kaymış; mıknatısı reed’e 1 cm kadar yaklaştır.",
      ],
      [
        "Kapı açılınca alarm çalmıyor",
        "Reed’in dilleri yapışmış olabilir ya da alarm kurulu değil; reed’i değiştir, kurma anahtarını kontrol et.",
      ],
      ["Siren zayıf ses veriyor", "Pil ya da yedek akü zayıflamış; değiştir."],
    ],
    tips: [
      "Mıknatısı kapının açılan tarafına, menteşeden uzağa yerleştir.",
      "Alarmı ayda bir dene.",
      "Şifreyi doğum tarihi gibi tahmin edilebilir sayılardan seçme.",
    ],
    keywords: ["alarm", "reed", "manyetik kontak", "kapı sensörü", "hırsız"],
    build: burglar,
  },
  {
    id: "park-sensoru",
    cat: "safety",
    icon: "🚗",
    name: "Araç park sensörü",
    summary:
      "Tampondaki ultrasonik sensörler ses darbesi gönderip yankısının dönüş süresinden engele uzaklığı hesaplar; yaklaştıkça bip sesi sıklaşır.",
    steps: [
      "Kontrol ünitesi sensöre kısa bir tetik darbesi gönderir.",
      "Sensör 40 kHz’lik, insanın duyamayacağı bir ses darbesi yayar.",
      "Ses engele çarpıp geri döner; sensör yankıyı algılar.",
      "Gidiş-dönüş süresinden mesafe hesaplanır: mesafe = ses hızı × süre / 2.",
      "Mesafe azaldıkça bip aralığı kısalır; çok yakında sürekli ses verilir.",
    ],
    blocks: [
      ["Ultrasonik sensör", "hcsr04"],
      ["Kontrol ünitesi", "uno"],
      ["Buzzer", "buzzer"],
      ["Uyarı LED’i", "led"],
    ],
    parts: [
      P(
        "Ultrasonik sensör (piezo)",
        "Ses darbesi gönderir ve yankıyı alır.",
        "hcsr04",
      ),
      P("Mikrodenetleyici", "Süreyi ölçer, mesafeyi hesaplar.", "uno"),
      P("Buzzer", "Bip sesleriyle uyarır.", "buzzer"),
      P("LED / ekran", "Görsel uyarı.", "led"),
      P(
        "Geri vites sinyali",
        "Sistemi yalnızca geri viteste çalıştırır.",
        "switch",
      ),
    ],
    safety:
      "Park sensörü yardımcıdır; ince direkleri, zincirleri ve çok alçak engelleri göremeyebilir. Aynalara ve kameraya da bak.",
    fact: "Yarasalar ve yunuslar da aynı yöntemle (ekolokasyon) yön bulur.",
    detail: [
      "Ses havada saniyede yaklaşık 343 metre (20 °C’de) yol alır. 1 cm’yi gidip gelmek 2 cm yol demektir; bu 2 / 34 300 s ≈ 58 mikrosaniye sürer. Bu yüzden HC-SR04 gibi sensörlerde mesafe (cm) = yankı süresi (µs) / 58 formülü kullanılır. Simülasyondaki kod da pulseIn ile ECHO darbesinin süresini ölçüp 58’e böler.",
      "Sensörün içinde piezoelektrik bir disk vardır: gerilim uygulanınca titreşir ve ses üretir, ses çarpınca da gerilim üretir. 40 kHz seçilir çünkü insan kulağı en fazla 20 kHz’i duyar ve yüksek frekanslı ses dar bir koni içinde yayılarak yönlü ölçüm sağlar. Gönderimden hemen sonra disk hâlâ titreştiği için çok yakın (2 cm’den az) engeller ölçülemez; buna kör bölge denir.",
      "Ses hızı sıcaklıkla değişir: her 1 °C için yaklaşık 0,6 m/s. Kışın −10 °C’de ses 325 m/s’ye düşer; düzeltme yapılmazsa 1 m’lik mesafe yaklaşık 5 cm hatalı ölçülür. Otomobil sistemleri bu yüzden dış sıcaklık sensörünü de kullanır.",
      "Uyarı mantığı basittir: simülasyondaki kodda 100 cm’den uzaksa ses yoktur; 30–100 cm arasında bip aralığı mesafeyle orantılıdır (mesafe × 5 ms); 30 cm’nin altında buzzer sürekli öter ve seri porta “DUR!” yazılır. Gerçek araçlarda tampona 4–6 sensör yerleştirilir ve her biri sırayla ölçer ki birbirinin yankısını karıştırmasın.",
      "Yumuşak ve eğik yüzeyler sesi sensöre geri yansıtmak yerine emer ya da başka yöne saptırır; bu yüzden kar, çalı veya eğimli bir rampa yanlış ölçülebilir. Sensörlerin üstündeki çamur ve buz da ölçümü bozar. Bu nedenle park sensörleri kamera ile birlikte kullanıldığında en güvenilirdir.",
    ],
    specs: [
      ["Ultrason frekansı", "40 kHz"],
      ["Ölçüm aralığı", "~0,25–2,5 m (araç), 2–400 cm (HC-SR04)"],
      ["Mesafe formülü", "cm = µs / 58"],
      ["Sürekli ses mesafesi", "~30 cm"],
      ["Sensör sayısı", "Tampon başına 4–6"],
    ],
    faults: [
      [
        "Engel yokken sürekli bip",
        "Sensörün üstü çamur, kar ya da buzla kaplı; temizle. Sürerse sensör arızalıdır, yetkili servise göster.",
      ],
      [
        "Bazı engelleri görmüyor",
        "İnce direkler ve alçak engeller kör bölgededir; ayna ve kamerayla kontrol et.",
      ],
      [
        "Tek sensör çalışmıyor",
        "Kablo bağlantısı ya da sensör arızası; servis kontrolü gerekir.",
      ],
    ],
    tips: [
      "Sensörleri yıkamada basınçlı suyla çok yakından tutma.",
      "Bip sesini duyduğunda yavaşla; sürekli seste dur.",
      "Römork takılıyken arka sensörleri kapat.",
    ],
    keywords: ["park", "ultrasonik", "HC-SR04", "mesafe", "sonar", "yankı"],
    build: parkSensor,
  },
  {
    id: "su-baskin-alarmi",
    cat: "safety",
    icon: "💧",
    name: "Su baskını alarmı",
    summary:
      "Yere yakın iki metal prob suyla ıslanınca aralarından küçük bir akım geçer; transistör bu akımla alarmı çalıştırır.",
    steps: [
      "Alarm, çamaşır makinesi ya da kombi gibi su kaçırabilecek cihazların yanında yere konur.",
      "Altındaki metal problar kuruyken birbirinden yalıtılmıştır.",
      "Su probları birleştirince içindeki çözünmüş tuzlar sayesinde zayıf bir akım geçer.",
      "Bu akım transistörün tabanına ulaşır; transistör iletime geçer.",
      "Buzzer öter ve LED yanar; akıllı modeller telefona bildirim gönderir ya da su vanasını kapatır.",
    ],
    blocks: [
      ["Su probları", "waterlevel"],
      ["Transistör", "npn"],
      ["Buzzer", "buzzer"],
      ["LED", "led"],
    ],
    parts: [
      P("Su sensörü / problar", "Islanınca iletken hâle gelir.", "waterlevel"),
      P("NPN transistör", "Zayıf prob akımını yükseltir.", "npn"),
      P("Buzzer", "Yüksek sesli uyarı.", "buzzer"),
      P("LED", "Görsel uyarı.", "led"),
      P("Taban direnci", "Transistörü ve probları korur.", "resistor"),
      P("9 V pil", "Elektrik kesintisinde de çalışır.", "battery"),
      P(
        "Motorlu vana (akıllı modeller)",
        "Su girişini otomatik kapatır.",
        "solenoid",
      ),
    ],
    safety:
      "Alarm pille çalışır ve güvenlidir. Su basmış bir odada elektrik çarpma tehlikesi vardır: suya girmeden önce sigortaları kapat.",
    fact: "Saf su neredeyse yalıtkandır; musluk suyunu iletken yapan içindeki çözünmüş tuzlar ve minerallerdir.",
    detail: [
      "Su kendi başına iyi bir iletken değildir; saf (damıtılmış) suyun direnci çok yüksektir. Ancak musluk suyunda kalsiyum, magnezyum, sodyum gibi çözünmüş iyonlar bulunur. İki prob arasına gerilim uygulanınca bu iyonlar hareket eder ve küçük bir akım taşır. Tipik musluk suyunda 1 cm arayla duran iki prob arasında birkaç kΩ ile birkaç yüz kΩ arası direnç ölçülür.",
      "Bu akım bir buzzer’ı doğrudan çalıştırmaya yetmez; bu yüzden bir transistör yükselteç olarak kullanılır. Simülasyonda su sensörünün çıkışı kuruyken yaklaşık 0,1 V’tur; transistörün tabanını açmak için gereken ~0,6 V’a ulaşmaz. Sensör 5 mm kadar ıslanınca çıkış 1,5 V’un üstüne çıkar, 4,7 kΩ üzerinden tabana akım akar ve BC547 iletime geçip buzzer’ı ve LED’i çalıştırır. Tabandaki 10 kΩ’luk direnç, nemden kaynaklanan küçük kaçak akımların alarmı yanlışlıkla çalıştırmasını önler.",
      "Problardan sürekli doğru akım geçmesi elektroliz yapar: metal yüzey zamanla aşınır ve oksitlenir. Ticari alarmlar bunun için probları yalnızca kısa aralıklarla ölçer ya da alternatif akım kullanır. Prob olarak paslanmaz çelik ya da altın kaplama tercih edilir.",
      "Bekleme durumunda devre neredeyse hiç akım çekmez; transistör kesimdeyken yalnızca birkaç mikroamper kaçak vardır. Bu sayede 9 V’luk bir pil 1–3 yıl dayanabilir. Akıllı sistemlerde sensör kablosuz olarak bir merkeze haber verir; merkez, ana su girişindeki motorlu vanayı kapatabilir.",
      "Su baskınları çoğunlukla çamaşır/bulaşık makinesi hortumlarının patlaması, kombi emniyet ventilinin açılması ya da su ısıtıcının sızdırmasıyla başlar. Alarmın erken ötmesi, hasarın parkeye ve alt kattaki komşuya ulaşmadan durdurulmasını sağlar.",
    ],
    specs: [
      ["Besleme", "9 V pil ya da 2–3 × AAA"],
      ["Bekleme akımı", "< 10 µA"],
      ["Alarm sesi", "85–100 dB"],
      ["Algılama", "Problar 0,5 mm su ile kapanır"],
      ["Pil ömrü", "1–3 yıl"],
    ],
    faults: [
      ["Kuru zeminde ötüyor", "Problar nemli ya da kirli; kurulayıp temizle."],
      [
        "Islakken ötmüyor",
        "Pil bitmiş ya da problar oksitlenmiş; pili değiştir, probları ince zımparayla temizle.",
      ],
      ["Ses çok zayıf", "Pil zayıflamış; yenisiyle değiştir."],
    ],
    tips: [
      "Alarmı suyun ilk toplanacağı en alçak noktaya yerleştir.",
      "Ayda bir problara ıslak bezle dokunarak dene.",
      "Ana su vanasının yerini bil; alarm ötünce önce suyu kes.",
    ],
    keywords: ["su baskını", "sızıntı", "su kaçağı", "prob", "alarm"],
    build: floodAlarm,
  },
  {
    id: "co-dedektoru",
    cat: "safety",
    icon: "☠️",
    name: "Karbonmonoksit (CO) dedektörü",
    summary:
      "Kokusuz ve görünmez karbonmonoksit gazını bir sensörle ölçer; tehlikeli düzeye ulaşınca yüksek sesle uyarır.",
    steps: [
      "Sensör ortam havasını sürekli örnekler.",
      "Yarı iletken (MQ-7) sensörde ısıtılan kalay dioksit katmanının direnci CO varken düşer; elektrokimyasal sensörlerde ise CO küçük bir akım üretir.",
      "Mikrodenetleyici sensör gerilimini ADC ile okur.",
      "Değer eşiği aşınca buzzer kesik kesik öter ve kırmızı LED yanar.",
      "Gerçek dedektörler hem yoğunluğa hem süreye bakar: düşük düzeyde dakikalar, yüksek düzeyde saniyeler içinde alarm verir.",
    ],
    blocks: [
      ["CO sensörü", "mq7"],
      ["Mikrodenetleyici", "uno"],
      ["Buzzer", "buzzer"],
      ["LED’ler", "led"],
    ],
    parts: [
      P(
        "CO sensörü (MQ-7 / elektrokimyasal)",
        "Karbonmonoksit yoğunluğunu gerilime çevirir.",
        "mq7",
      ),
      P("Mikrodenetleyici", "Ölçer, eşiği ve süreyi denetler.", "uno"),
      P("Buzzer", "85 dB’lik alarm.", "buzzer"),
      P("Kırmızı ve yeşil LED", "Alarm ve “çalışıyor” göstergesi.", "led"),
      P("Test düğmesi", "Alarmı elle denemeye yarar.", "button"),
      P("Pil", "Elektrik kesintisinde de koruma.", "battery"),
    ],
    safety:
      "CO alarmı öterse hemen pencereleri aç, yanan cihazları (soba, şofben, kombi) kapat, binadan çık ve 112’yi ara. Baş ağrısı, mide bulantısı ve uyku hâli CO zehirlenmesinin belirtileri olabilir.",
    fact: "Kanın içindeki hemoglobin karbonmonoksite oksijenden yaklaşık 200–250 kat daha sıkı bağlanır; bu yüzden düşük yoğunluklar bile zamanla tehlikelidir.",
    detail: [
      "Karbonmonoksit (CO), karbon içeren yakıtlar (doğalgaz, kömür, odun, benzin) yeterli oksijen olmadan yandığında oluşur. Renksiz, kokusuz ve tatsızdır; bu yüzden insan onu fark edemez. Kanda oksijen taşıyan hemoglobine oksijenden çok daha sıkı bağlanır ve vücudun oksijen almasını engeller. Kapalı ortamda arızalı soba, bacası tıkalı şofben ya da garajda çalışan araç başlıca nedenlerdir.",
      "Etkiler hem yoğunluğa hem süreye bağlıdır: 50 ppm’de (milyonda 50) birkaç saat sonra hafif baş ağrısı, 200 ppm’de 2–3 saat içinde baş ağrısı ve bulantı, 800 ppm’de 45 dakikada bilinç kaybı görülebilir. Avrupa standardı EN 50291’e göre dedektör 50 ppm’de 60–90 dakika, 100 ppm’de 10–40 dakika, 300 ppm’de 3 dakika içinde alarm vermelidir.",
      "Ev tipi dedektörlerin çoğu elektrokimyasal hücre kullanır: CO, bir elektrotta oksitlenir ve yoğunlukla orantılı küçük bir akım üretir; çok az enerji harcar, pille yıllarca çalışır. Simülasyondaki MQ-7 ise yarı iletken bir sensördür: ısıtılmış kalay dioksit (SnO₂) yüzeyine CO tutununca yüzeydeki oksijen azalır ve direnç düşer. Gerçek ölçüm için ısıtıcısı 5 V ve 1,4 V arasında döngüyle sürülür.",
      "Simülasyondaki kod sensör gerilimini analogRead ile okur ve 300’lük ham değeri (bu modelde yaklaşık 150 ppm) eşik olarak kullanır. Eşik altında yeşil LED yanar; eşik aşılınca kırmızı LED yanar, buzzer kesik kesik öter ve seri porta “ALARM” yazılır. Gerçek bir dedektör ayrıca zamanı da hesaba katar; ani ve kısa bir artışta (ör. mutfakta) hemen ötmez, yüksek yoğunlukta ise hiç beklemez.",
      "CO havayla hemen hemen aynı yoğunlukta olduğu için odada eşit dağılır; dedektör yatak odasına ve yakıt yakan cihazın bulunduğu odaya, cihazdan 1–3 m uzağa, göz hizasına ya da tavana yakın konur. Sensörler yaşlanır; çoğu dedektörün 7–10 yıllık bir ömrü vardır ve süre dolunca uyarı verir.",
    ],
    specs: [
      [
        "Alarm eşikleri (EN 50291)",
        "50 ppm: 60–90 dk; 100 ppm: 10–40 dk; 300 ppm: < 3 dk",
      ],
      ["Sensör tipi", "Elektrokimyasal ya da yarı iletken (MQ-7)"],
      ["Alarm sesi", "≥ 85 dB (3 m’de)"],
      ["Sensör ömrü", "7–10 yıl"],
      ["Besleme", "Pil (1–10 yıl) ya da şebeke + yedek pil"],
    ],
    faults: [
      [
        "Kısa kısa bip, alarm değil",
        "Pil zayıf ya da sensör ömrü dolmuş; pili değiştir, kılavuza bak, gerekiyorsa dedektörü yenile.",
      ],
      [
        "Test düğmesinde ses yok",
        "Pil bitmiş ya da buzzer arızalı; dedektörü değiştir.",
      ],
      [
        "Alarm çalıyor",
        "Arıza sanma: pencereleri aç, yakıtlı cihazları kapat, dışarı çık ve 112’yi ara. Cihazları yetkili servise kontrol ettir.",
      ],
    ],
    tips: [
      "Her yakıtlı cihaz (kombi, şofben, soba) bulunan eve CO dedektörü tak.",
      "Ayda bir test düğmesine bas.",
      "Baca ve kombi bakımını her yıl yetkili servise yaptır.",
    ],
    keywords: ["karbonmonoksit", "CO", "MQ-7", "zehirlenme", "gaz", "soba"],
    build: coAlarm,
  },

  // ======================================================== ENERJİ VE ULAŞIM
  {
    id: "gunes-sarj-kontrolcusu",
    cat: "energy",
    icon: "☀️",
    name: "Güneş paneli şarj kontrolcüsü",
    summary:
      "Panelin değişken gerilimini aküye uygun gerilimle sınırlar, aküyü aşırı şarjdan korur ve gece akünün panele geri boşalmasını engeller.",
    steps: [
      "Güneş paneli ışık şiddetine göre değişen gerilim ve akım üretir (12 V’luk panelde açık devre ~18–22 V).",
      "Kontrolcü bu gerilimi akünün istediği şarj gerilimine (kurşun asitte ~13,8–14,4 V) düşürür ve sınırlar.",
      "Engelleme diyotu ya da MOSFET, gece panel geriliminin akünün altına düşmesiyle akımın ters akmasını önler.",
      "Akü dolunca kontrolcü şarj akımını azaltır (yüzdürme şarjı).",
      "Akü çok boşalırsa yük çıkışını keser (düşük gerilim koruması).",
    ],
    blocks: [
      ["Güneş paneli", "solar"],
      ["Gerilim regülatörü", "lm317"],
      ["Engelleme diyotu", "schottky"],
      ["Akü", "battery"],
      ["Yük"],
    ],
    parts: [
      P("Güneş paneli", "Işığı elektriğe çevirir.", "solar"),
      P("Ayarlı regülatör", "Şarj gerilimini sınırlar.", "lm317"),
      P(
        "Schottky diyot",
        "Gece ters akımı engeller; düşük gerilim kaybı.",
        "schottky",
      ),
      P("12 V akü", "Enerjiyi depolar.", "battery"),
      P("Ayar dirençleri", "Çıkış gerilimini belirler.", "resistor"),
      P("MOSFET (PWM/MPPT modellerde)", "Verimli anahtarlama.", "nmos"),
      P("Sigorta", "Akü kısa devresine karşı korur.", "fuse"),
    ],
    safety:
      "Akülerin kısa devre akımı yüzlerce amperdir; uçları metal aletle birleştirme. Bağlantıda önce aküyü, sonra paneli bağla; kurşun asit akü şarjda hidrojen çıkarır, ortamı havalandır.",
    fact: "MPPT kontrolcüler panelin en verimli çalışma noktasını sürekli arayarak basit kontrolcülere göre %10–30 daha fazla enerji toplar.",
    detail: [
      "Güneş hücresi bir diyot gibi davranan büyük bir silisyum levhadır. Işık fotonları elektronları serbest bırakır ve hücre yaklaşık 0,5–0,6 V üretir; 36 hücre seri bağlanınca “12 V” panel elde edilir. Bu panelin açık devre gerilimi 18–22 V, en verimli çalışma gerilimi ise yaklaşık 17–18 V’tur. Akımı ışık şiddetiyle neredeyse doğru orantılıdır: bulutlu havada akım birkaç kat azalır.",
      "Panel doğrudan aküye bağlanırsa iki sorun çıkar. Gündüz akü dolduktan sonra da panel onu zorlar; aşırı şarj kurşun asit aküde suyu ayrıştırır, lityum aküde ise tehlikelidir. Gece ise panel gerilimi sıfıra düşer ve akü, panelin hücreleri üzerinden yavaşça boşalabilir. Kontrolcü bu iki sorunu çözer: üst gerilimi sınırlar ve ters akımı engeller.",
      "Simülasyondaki devrede LM317 regülatörü 240 Ω ve 2,4 kΩ’luk dirençlerle Vout = 1,25 × (1 + 2400/240) ≈ 13,75 V’a ayarlanmıştır; bu, 12 V kurşun asit akü için güvenli yüzdürme gerilimidir. Arkasındaki Schottky diyot (1N5819) yalnızca ~0,3–0,4 V düşürür. Gündüz ampermetre aküye giden şarj akımını gösterir; panelin ışığı sıfıra indirildiğinde akım yaklaşık sıfıra düşer, akü geri boşalmaz.",
      "Doğrusal regülatör fazla gerilimi ısı olarak harcar. Ticari PWM kontrolcüler paneli MOSFET ile hızla açıp kapatarak akünün ortalama akımını ayarlar; MPPT kontrolcüler ise bir DC-DC dönüştürücüyle paneli en çok güç verdiği gerilimde (maksimum güç noktası) çalıştırır ve fazlalığı akıma çevirir. Örneğin 18 V × 5 A = 90 W’lık panel gücü, 13 V’ta 6,5 A’e yakın akıma dönüşebilir.",
      "Kurşun asit akünün ömrü boşalma derinliğine bağlıdır: her gün %80 boşaltılırsa birkaç yüz döngüde biter, %30 boşaltılırsa binlerce döngü dayanır. Bu yüzden kontrolcünün yük çıkışı, akü gerilimi ~11,5 V’un altına inince yükü keser. Lityum demir fosfat (LiFePO₄) aküler daha derin boşaltılabilir ama kendi BMS’leri ile kullanılmalıdır.",
    ],
    specs: [
      ["12 V panel açık devre gerilimi", "18–22 V"],
      ["Kurşun asit şarj / yüzdürme", "14,4 V / 13,6–13,8 V"],
      ["Düşük gerilim kesme", "~11,5 V"],
      ["Schottky diyot düşümü", "0,3–0,45 V"],
      ["PWM / MPPT verimi", "%75–80 / %93–98"],
    ],
    faults: [
      [
        "Akü hiç dolmuyor",
        "Panel gölgede ya da kirli, bağlantı gevşek olabilir; paneli temizle, kabloları kontrol et.",
      ],
      [
        "Gece akü boşalıyor",
        "Engelleme diyotu ya da MOSFET arızalı olabilir; kontrolcüyü değiştir.",
      ],
      [
        "Yük sabah kapanıyor",
        "Akü kapasitesi düşmüş ya da yük fazla; akü durumunu ölçtür, tüketimi azalt.",
      ],
      [
        "Kontrolcü çok ısınıyor",
        "Akım değeri panel için küçük seçilmiş; daha yüksek akımlı kontrolcü kullan.",
      ],
    ],
    tips: [
      "Paneli güneye bakacak ve enlem açısına yakın eğimle yerleştir.",
      "Panel yüzeyini toz ve kardan temiz tut.",
      "Kontrolcüyü aküye yakın, havalandırılan bir yere monte et.",
    ],
    keywords: [
      "güneş",
      "solar",
      "şarj kontrolcüsü",
      "MPPT",
      "PWM",
      "akü",
      "LM317",
    ],
    build: solarCharger,
  },
  {
    id: "ups",
    cat: "energy",
    icon: "🔌",
    name: "Kesintisiz güç kaynağı (UPS)",
    summary:
      "Elektrik varken aküyü dolu tutar; elektrik kesildiği anda yükü aküden beslemeye geçer, böylece bilgisayar ya da modem kapanmaz.",
    steps: [
      "Şebeke varken şarj devresi aküyü doldurur ve yük şebekeden beslenir.",
      "Kart şebeke gerilimini sürekli izler.",
      "Elektrik kesilince yük birkaç milisaniye içinde aküye aktarılır.",
      "Evirici (inverter) akünün 12 V DC’sini 230 V AC’ye çevirir.",
      "Akü azalınca UPS uyarı verir ve bilgisayarın düzgün kapanması için zaman tanır.",
    ],
    blocks: [
      ["Şebeke / adaptör", "dcsupply"],
      ["Şarj devresi", "resistor"],
      ["Akü", "battery"],
      ["Diyot seçici", "diode"],
      ["Evirici + yük", "lamp"],
    ],
    parts: [
      P("Kurşun asit akü (12 V 7 Ah)", "Kesintide enerji verir.", "battery"),
      P("Şarj devresi", "Aküyü dolu tutar.", "resistor"),
      P("Güç diyotları / röle", "Kaynaktan kaynağa geçişi yapar.", "diode"),
      P(
        "Evirici (MOSFET + trafo)",
        "DC’yi 230 V AC’ye çevirir.",
        "transformer",
      ),
      P("Röle", "Şebeke ile evirici arasında geçiş yapar.", "relay"),
      P("Buzzer", "Kesinti ve düşük akü uyarısı.", "buzzer"),
      P("Sigorta", "Aşırı yüke karşı korur.", "fuse"),
    ],
    safety:
      "UPS kapalıyken bile akü ve evirici çıkışı tehlikeli gerilim üretebilir; kasayı açma. Akü değişimini yetkili servise bırak.",
    fact: "Ev tipi “line-interactive” UPS’ler 2–10 ms içinde aküye geçer; bilgisayar güç kaynağındaki kondansatörler bu kısa boşluğu fark ettirmez.",
    detail: [
      "UPS’in görevi iki enerji kaynağı arasında fark ettirmeden geçiş yapmaktır. En basit hâli simülasyondaki DC devredir: 13,8 V adaptör ve 12,6 V akü yükü iki ayrı diyotla besler. Diyot yalnızca anot katottan daha pozitifken iletir; bu yüzden hangi kaynağın gerilimi yüksekse yükü o besler. Elektrik varken adaptör kazanır, akü yalnızca 47 Ω ve bir diyot üzerinden küçük bir akımla doldurulur. Anahtar açılınca (kesinti) akünün diyotu hiçbir bekleme olmadan iletime geçer.",
      "Modemler ve güvenlik kameraları için satılan “DC mini UPS”ler tam olarak böyle çalışır. Bilgisayar için kullanılan UPS’ler ise 230 V AC vermek zorundadır. Bunun için bir evirici kullanılır: MOSFET’ler akünün 12 V’unu saniyede yüzlerce/binlerce kez yön değiştirerek bir trafoya verir, trafo gerilimi 230 V’a yükseltir. Ucuz modeller kare dalgaya yakın “modifiye sinüs”, iyi modeller saf sinüs üretir.",
      "Üç tip UPS vardır. Off-line (bekleme) tipinde yük normalde doğrudan şebekededir, kesintide röle aküye geçer (5–10 ms). Line-interactive tipte ayrıca bir otomatik trafo düşük ve yüksek şebeke gerilimini düzeltir. On-line (çift dönüşümlü) tipte yük her zaman eviriciden beslenir; şebeke yalnızca aküyü doldurur, bu yüzden geçiş süresi sıfırdır ve hastane, sunucu odası gibi yerlerde kullanılır.",
      "Yedekleme süresi akü enerjisinden hesaplanır: 12 V × 7 Ah = 84 Wh. Evirici verimi %85 ise kullanılabilir enerji yaklaşık 70 Wh’tir. 100 W çeken bir masaüstü bilgisayar bunu teorik olarak 40 dakikada bitirir; ancak kurşun asit akülerin kapasitesi yüksek akımda düşer (Peukert etkisi), gerçekte 15–25 dakika beklenir.",
      "UPS aküleri her gün kullanılmasa bile yaşlanır; sıcaklık arttıkça yaşlanma hızlanır. 25 °C’de 3–5 yıl dayanan bir akü, 35 °C’lik bir odada bunun yarısına iner. Bu nedenle UPS serin ve havadar bir yere konmalı, akü periyodik olarak test edilmelidir.",
    ],
    specs: [
      ["Akü", "12 V 7–9 Ah kurşun asit (ev tipi)"],
      ["Güç", "600–1500 VA"],
      ["Geçiş süresi", "Off-line 5–10 ms, on-line 0 ms"],
      ["Yedekleme süresi", "5–30 dakika (yüke bağlı)"],
      ["Akü ömrü", "3–5 yıl (25 °C)"],
    ],
    faults: [
      [
        "Kesintide hemen kapanıyor",
        "Akü ömrünü doldurmuş; akü değişimi için yetkili servise başvur.",
      ],
      [
        "Sürekli bip sesi",
        "Aşırı yük ya da akü arızası; bağlı cihazları azalt, sürerse servis.",
      ],
      [
        "UPS çalışırken vızıltı",
        "Evirici modunda normal olabilir; şebekedeyken sürekliyse servis kontrolü gerekir.",
      ],
      [
        "Akü şişmiş",
        "Aşırı şarj ya da ısı; UPS’i kapat, kullanma ve yetkili servise götür.",
      ],
    ],
    tips: [
      "UPS’e yalnızca bilgisayar, modem gibi önemli cihazları bağla; yazıcı ve ısıtıcı bağlama.",
      "Kesinti başlayınca açık dosyaları kaydedip bilgisayarı düzgün kapat.",
      "Yılda bir kez elektrik keserek yedekleme süresini dene.",
    ],
    keywords: ["UPS", "kesintisiz", "akü", "evirici", "inverter", "yedek güç"],
    build: ups,
  },
  {
    id: "trafik-lambasi",
    cat: "energy",
    icon: "🚦",
    name: "Yaya butonlu trafik lambası",
    summary:
      "Bir denetleyici kırmızı, sarı ve yeşil ışıkları programlı sürelerle sırayla yakar; yaya butonuna basılınca araç yeşilini kısaltıp yayaya geçiş verir.",
    steps: [
      "Kavşak denetleyicisi bir zaman planına göre ışık evrelerini sırayla değiştirir.",
      "Araçlara yeşil yanarken yaya butonu dinlenir.",
      "Butona basılınca (ya da süre dolunca) sarıya geçilir; sürücüler durmaya hazırlanır.",
      "Araçlara kırmızı yanar, yayalara yeşil verilir.",
      "Kırmızı + sarı birlikte yanarak araçlara “hazırlan” denir, sonra döngü başa döner.",
    ],
    blocks: [
      ["Yaya butonu", "button"],
      ["Denetleyici", "uno"],
      ["LED sürücüler"],
      ["Kırmızı / sarı / yeşil", "trafficmod"],
    ],
    parts: [
      P(
        "Denetleyici (mikrodenetleyici)",
        "Evreleri ve süreleri yönetir.",
        "uno",
      ),
      P(
        "LED ışık modülleri",
        "Yüzlerce LED’den oluşan parlak lambalar.",
        "trafficmod",
      ),
      P("Yaya butonu", "Geçiş isteğini bildirir.", "button"),
      P("Zamanlama kristali / RTC", "Saatlere göre farklı planlar.", "ds3231"),
      P("Araç dedektörü (döngü bobini)", "Yoldaki aracı algılar.", "inductor"),
      P(
        "Kesintisiz güç kaynağı",
        "Elektrik kesilince ışıkları açık tutar.",
        "battery",
      ),
    ],
    safety:
      "Gerçek trafik denetleyicilerine yalnızca yetkili ekipler müdahale eder. Yaya ışığı yeşil yansa da geçmeden önce sağa sola bak.",
    fact: "Eski akkor trafik lambaları ~70–100 W harcardı; LED lambalar aynı parlaklığı ~10–15 W ile verir ve yıllarca dayanır.",
    detail: [
      "Trafik lambası bir durum makinesidir: sistem her an belirli bir durumdadır (araçlara yeşil, sarı, kırmızı, kırmızı-sarı) ve bir koşul gerçekleşince (süre doldu, butona basıldı) bir sonraki duruma geçer. Simülasyondaki Arduino kodu aynı mantığı izler: yeşil evrede en fazla 5 s bekler ama bu sırada butonu her 20 ms’de bir okur; basıldığında beklemeyi keser ve sarıya geçer.",
      "Gerçek sürelerde sarı ışık, sürücünün güvenle durabilmesine göre seçilir: 50 km/sa hızda reaksiyon ve fren mesafesi düşünülerek 3 saniye kullanılır. Yeşil süreleri kavşağın yoğunluğuna göre 15–90 s arasındadır. Yayaların geçiş süresi yürüme hızına (yaklaşık 1,2 m/s) göre hesaplanır; 12 m’lik bir yol için en az 10 s gerekir. Simülasyonda süreler kolay izlenebilsin diye kısaltılmıştır.",
      "Butonu okumak için INPUT_PULLUP kullanılır: pin içeriden 5 V’a çekilir, butona basınca toprağa bağlanıp LOW okunur. Trafik modülündeki her LED’in kendi 220 Ω direnci vardır; böylece Arduino pinlerinden yaklaşık 10–15 mA akar, güvenli sınırın altındadır.",
      "Akıllı kavşaklarda denetleyici yalnız zamanla değil, verilerle karar verir. Asfaltın altına gömülü döngü bobinleri, üzerine metal araç gelince endüktansları değiştiği için aracı algılar; kameralar ve radarlar kuyruk uzunluğunu ölçer. Bir yolda araç yoksa yeşil kısaltılır, ambulans yaklaşırsa öncelik verilir. Birbirine bağlı kavşaklar “yeşil dalga” oluşturarak araçların arka arkaya yeşile denk gelmesini sağlar.",
      "Güvenlik için denetleyicide ayrı bir çakışma denetimi vardır: iki çakışan yöne aynı anda yeşil yanarsa sistem bunu algılar ve tüm ışıkları sarı yanıp sönmeye geçirir. Elektrik kesintisinde LED’lerin düşük gücü sayesinde akülü yedek kaynak kavşağı saatlerce çalıştırabilir.",
    ],
    specs: [
      ["Sarı süresi", "~3 s (50 km/sa yol)"],
      ["Yeşil süresi", "15–90 s (yoğunluğa göre)"],
      ["Yaya yürüme hızı hesabı", "~1,2 m/s"],
      ["LED lamba gücü", "~10–15 W"],
      ["Arduino LED akımı", "~10–15 mA (220 Ω ile)"],
    ],
    faults: [
      [
        "Tüm ışıklar sarı yanıp sönüyor",
        "Denetleyici arıza ya da çakışma algılamış; bakım ekibi kontrol eder, kavşakta dikkatli geç.",
      ],
      [
        "Yaya butonu tepki vermiyor",
        "Buton kirli ya da kablo kopmuş; belediyeye bildir.",
      ],
      [
        "Bir renk hiç yanmıyor",
        "LED modülü ya da sürücü arızalı; trafik ekiplerine bildir.",
      ],
    ],
    tips: [
      "Yaya butonuna bir kez basmak yeterli; tekrar basmak süreyi kısaltmaz.",
      "Sarıda hızlanma; durmaya hazırlan.",
      "Kendi devrende durum makinesini önce kâğıda çiz.",
    ],
    keywords: ["trafik", "lamba", "durum makinesi", "yaya", "kavşak"],
    build: trafficLight,
  },
  {
    id: "akilli-sayac",
    cat: "energy",
    icon: "📟",
    name: "Akıllı elektrik sayacı",
    summary:
      "Hattan geçen akımı ve gerilimi saniyede binlerce kez ölçer, anlık gücü ve harcanan enerjiyi (kWh) hesaplar ve uzaktan okunmak üzere gönderir.",
    steps: [
      "Akım sensörü (şönt, akım trafosu ya da Hall sensörü) hattan geçen akımı küçük bir gerilime çevirir.",
      "Gerilim bölücü şebeke gerilimini ölçülebilir düzeye indirir.",
      "Ölçüm entegresi akım ve gerilimi anlık çarpar, ortalama gücü (W) bulur.",
      "Güç zamanla toplanarak enerji (kWh) hesaplanır ve bellekte saklanır.",
      "Veriler optik port, RF ya da GSM üzerinden dağıtım şirketine gönderilir.",
    ],
    blocks: [
      ["Akım sensörü", "acs712"],
      ["ADC + işlemci", "uno"],
      ["Ekran", "lcd"],
      ["Haberleşme modülü"],
      ["Ölçülen yükler", "lamp"],
    ],
    parts: [
      P("Akım sensörü", "Akımı orantılı gerilime çevirir.", "acs712"),
      P(
        "Ölçüm entegresi / mikrodenetleyici",
        "Gücü ve enerjiyi hesaplar.",
        "uno",
      ),
      P("LCD ekran", "kWh ve tarife bilgisini gösterir.", "lcd"),
      P(
        "Gerçek zaman saati",
        "Gündüz/puant/gece tarifelerini ayırır.",
        "ds3231",
      ),
      P("Haberleşme (GSM/RF/PLC)", "Uzaktan okuma.", "nrf24"),
      P("Röle (bazı modellerde)", "Uzaktan bağlantı kesme.", "relay"),
    ],
    safety:
      "Sayaç şebekeye bağlıdır ve mühürlüdür; açmak hem tehlikeli hem yasaktır. Arıza için dağıtım şirketini ara.",
    fact: "Elektrik faturası güce (W) değil enerjiye (kWh) göre kesilir: 1000 W’lık ısıtıcı 1 saatte, 10 W’lık LED ampul 100 saatte 1 kWh harcar.",
    detail: [
      "Güç, gerilim ile akımın çarpımıdır: P = U × I. Enerji ise gücün zamanla toplanmasıdır: E = P × t. Sayaç her iki büyüklüğü de ölçmek zorundadır. Simülasyondaki 12 V devrede gerilim sabit kabul edilmiştir; Arduino yalnızca akımı ölçer, gücü 12 × I olarak hesaplar ve her yarım saniyelik dilimi enerjiye ekler.",
      "ACS712 akım sensörü Hall etkisiyle çalışır: ölçülen akım çipin içindeki bakır yoldan geçerken bir manyetik alan oluşturur, Hall elemanı bu alanla orantılı gerilim üretir. Akım sıfırken çıkış VCC/2 = 2,5 V’tur; 5 A’lik modelde her amper çıkışı 185 mV değiştirir. Kod bu yüzden akım = (gerilim − 2,5) / 0,185 formülünü kullanır. Ölçülen devre ile Arduino arasında elektriksel bağlantı olmadığı için (yalıtım) güvenlidir. Gürültüyü azaltmak için 10 ölçümün ortalaması alınır.",
      "Simülasyonda 24 Ω’luk lamba 12 V’ta 0,5 A çeker ve sayaç yaklaşık 6 W gösterir. İkinci anahtarla 12 Ω’luk ısıtıcı da eklenince toplam akım 1,5 A’e, güç 18 W’a çıkar. Bu, evde yeni bir cihaz açıldığında sayacın hızlanmasının küçük ölçekli karşılığıdır.",
      "Şebekede iş biraz daha karmaşıktır çünkü gerilim ve akım saniyede 50 kez yön değiştirir ve birbirine göre kayabilir (faz farkı). Motorlu cihazlar ve adaptörler akımı gerilimden kaydırır ya da bozar. Bu yüzden akıllı sayaçlar akım ve gerilimi saniyede binlerce kez örnekler ve her örnekte anlık çarpımı alır; bunların ortalaması gerçek (aktif) gücü verir. Basitçe Urms × Irms çarpmak görünür gücü (VA) verir, faturaya esas olan aktif güçten büyük olabilir.",
      "Akıllı sayaçlar zaman tarifesini (gündüz, puant, gece) uygular, ölçümleri belirli aralıklarla kaydeder ve uzaktan okunur. Sayaçtaki yanıp sönen LED genellikle her watt-saatte (ör. 1000 imp/kWh) bir kez yanar; LED’in yanma sıklığını sayarak evin anlık tüketimini kendin hesaplayabilirsin.",
    ],
    specs: [
      ["Ölçüm doğruluğu", "Sınıf 1 (±%1)"],
      ["Örnekleme hızı", "~4000–8000 örnek/s (şebeke)"],
      ["Darbe LED’i", "1000–10 000 imp/kWh"],
      ["ACS712-05B duyarlılığı", "185 mV/A, sıfırda 2,5 V"],
      ["Haberleşme", "Optik port, RF, GSM, PLC"],
    ],
    faults: [
      [
        "Ekran boş",
        "Sayaç beslemesi ya da ekran arızası olabilir; sayacı açma, dağıtım şirketine bildir.",
      ],
      [
        "Tüketim beklenenden çok yüksek",
        "Bekleme modunda kalan cihazları ve ısıtıcıları kontrol et; tüm sigortalar kapalıyken sayaç dönüyorsa dağıtım şirketine başvur.",
      ],
      [
        "Kendi ölçüm devrende akım sıfırda bile 0,1 A görünüyor",
        "ACS712’nin sıfır noktası kaymış; akım yokken ölçüp bu değeri çıkararak kalibre et.",
      ],
    ],
    tips: [
      "Tüm cihazlar kapalıyken sayacın darbe LED’ini izle: gizli tüketimi bulursun.",
      "Yüksek güçlü cihazları gece tarifesinde çalıştır.",
      "Güç (W) ile enerjiyi (kWh) karıştırma: fatura kWh’tir.",
    ],
    keywords: ["sayaç", "kWh", "akım sensörü", "ACS712", "güç", "enerji"],
    build: smartMeter,
  },
];
