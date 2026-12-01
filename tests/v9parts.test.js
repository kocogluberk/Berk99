// v9 malzemeleri: sensörler, motor/güç, ekran ve IoT modülleri + kütüphaneleri
import { test } from "node:test";
import assert from "node:assert/strict";
import { Circuit } from "../src/circuit.js";
import { Simulation } from "../src/sim/simulation.js";
import { PARTS as V9 } from "../src/parts/v9.js";
import { PARTS as IOT } from "../src/parts/iot.js";
import { EXAMPLES } from "../src/mcu/examples.js";
import { prepareSketch } from "../src/mcu/arduinoExport.js";

const T = (c, k, n) => {
  const t = c.terminalsOf(k).findIndex((q) => q.name === n);
  assert.ok(t >= 0, `${k.type}: '${n}' ucu yok`);
  return { id: k.id, t };
};
const steps = (s, sec) => {
  for (let i = 0; i < Math.round(sec * 60); i++) s.advance(1 / 60);
};

function rig(mod, wiring, code, props) {
  const c = new Circuit();
  const u = c.addComponent("uno", { code }, { x: -10, z: 6 });
  const m = c.addComponent(mod, props || {}, { x: 6, z: 0 });
  for (const [a, b] of wiring) c.addWire(T(c, u, a), T(c, m, b));
  const s = new Simulation(c);
  const out = () => {
    const st = s.states.get(u.id);
    assert.equal(
      st.error,
      null,
      st.error && `${st.error.message} (satır ${st.error.line})`,
    );
    return st.serial.join("\n");
  };
  return { c, u, m, s, run: (sec) => steps(s, sec), out };
}
const exCode = (id) => EXAMPLES.find((e) => e.id === id).code;
const I2C = [
  ["A4", "SDA"],
  ["A5", "SCL"],
  ["GND", "GND"],
];

test("tüm yeni parçalar tek başına eklenince simülasyon çökmez", () => {
  for (const p of [...V9, ...IOT]) {
    const c = new Circuit();
    c.addComponent(p.type, {}, { x: 0, z: 0 });
    const s = new Simulation(c);
    assert.doesNotThrow(() => steps(s, 0.1), p.type);
  }
});

test("L298N: 12 V, IN1 yüksek → motor döner; 5 V regülatör çıkışı", () => {
  const c = new Circuit();
  const b12 = c.addComponent("dcsupply", { voltage: 12 }, { x: -10, z: 0 });
  const b5 = c.addComponent("dcsupply", { voltage: 5 }, { x: -10, z: 6 });
  const d = c.addComponent("l298n", {}, { x: 0, z: 0 });
  const m = c.addComponent("motor", { resistance: 20 }, { x: 6, z: 0 });
  c.addWire(T(c, b12, "+"), T(c, d, "12V"));
  c.addWire(T(c, b12, "−"), T(c, d, "GND"));
  c.addWire(T(c, b5, "−"), T(c, d, "GND"));
  c.addWire(T(c, b5, "+"), T(c, d, "IN1"));
  c.addWire(T(c, d, "OUT1"), { id: m.id, t: 0 });
  c.addWire(T(c, d, "OUT2"), { id: m.id, t: 1 });
  const s = new Simulation(c);
  steps(s, 0.2);
  const I = Math.abs(s.result.comp.get(m.id).I);
  assert.ok(I > 0.4 && I < 0.6, `motor akımı ${I}`);
  assert.ok(Math.abs(s.result.comp.get(d.id).v5 - 5) < 0.3);
});

test("LM2596: 12 V → 5 V, giriş akımı çıkıştan az (verimli dönüştürücü)", () => {
  const c = new Circuit();
  const src = c.addComponent("dcsupply", { voltage: 12 }, { x: -10, z: 0 });
  const bk = c.addComponent("lm2596", { vout: 5 }, { x: 0, z: 0 });
  const r = c.addComponent(
    "resistor",
    { resistance: 10, ratedPower: 5 },
    { x: 6, z: 0 },
  );
  c.addWire(T(c, src, "+"), T(c, bk, "IN+"));
  c.addWire(T(c, src, "−"), T(c, bk, "IN−"));
  c.addWire(T(c, bk, "OUT+"), { id: r.id, t: 0 });
  c.addWire(T(c, bk, "OUT−"), { id: r.id, t: 1 });
  const s = new Simulation(c);
  s.advance(1 / 60);
  const vout = s.result.comp.get(bk.id).vout;
  const Iload = Math.abs(s.result.comp.get(r.id).I);
  assert.ok(Math.abs(vout - 5) < 0.1, `vout ${vout}`);
  assert.ok(Iload > 0.45);
});

test('4 haneli gösterge: çoklama ile "1234" görünür', () => {
  const c = new Circuit();
  const code = exCode("sevseg4-count")
    .replace("int sayi = 0;", "int sayi = 1234;")
    .replace("sayi = (sayi + 1) % 10000;", "");
  const u = c.addComponent("uno", { code }, { x: -10, z: 6 });
  const d = c.addComponent("sevseg4", {}, { x: 6, z: 0 });
  const segs = ["a", "b", "c", "d", "e", "f", "g", "dp"];
  segs.forEach((n, i) => {
    const r = c.addComponent(
      "resistor",
      { resistance: 220 },
      { x: -2 + i * 1.2, z: -8 },
    );
    c.addWire(T(c, u, String(2 + i)), { id: r.id, t: 0 });
    c.addWire({ id: r.id, t: 1 }, T(c, d, n));
  });
  ["D1", "D2", "D3", "D4"].forEach((dn, i) =>
    c.addWire(T(c, u, String(10 + i)), T(c, d, dn)),
  );
  const s = new Simulation(c);
  steps(s, 1);
  assert.equal(s.states.get(u.id).error, null);
  const lit = s.states.get(d.id).lit;
  const show = (k) =>
    segs.map((n, i) => (lit[k * 8 + i] > 0.15 ? n : "")).join("");
  assert.deepEqual([0, 1, 2, 3].map(show), ["bc", "abdeg", "abcdg", "bcfg"]);
});

test("BMP280 + BH1750 (hava istasyonu örneği): basınç, yükseklik ve ışık", () => {
  const c = new Circuit();
  const u = c.addComponent(
    "uno",
    { code: exCode("weather-bmp") },
    { x: -10, z: 6 },
  );
  const bmp = c.addComponent("bmp280", { pressure: 900 }, { x: 6, z: 0 });
  const bh = c.addComponent("bh1750", { lux: 750 }, { x: 6, z: -6 });
  for (const m of [bmp, bh]) {
    for (const [a, b] of I2C) c.addWire(T(c, u, a), T(c, m, b));
    c.addWire(T(c, u, "3V3"), T(c, m, "VCC"));
  }
  const s = new Simulation(c);
  steps(s, 2.5);
  const st = s.states.get(u.id);
  assert.equal(st.error, null, st.error?.message);
  const out = st.serial.join("\n");
  assert.match(out, /Basinc: 900\.00 hPa/);
  const alt = Number(/Yukseklik: ([\d.]+)/.exec(out)[1]);
  assert.ok(alt > 950 && alt < 1020, `yükseklik ${alt}`);
  assert.match(out, /Isik: 750\.00 lx/);
});

test("DS3231: saat ilerler, gün devrilir, haftanın günü doğru", () => {
  const r = rig("ds3231", [...I2C, ["5V", "VCC"]], exCode("rtc-clock"), {
    source: "2026-12-31T23:59:58",
  });
  r.run(3.2);
  const out = r.out();
  assert.match(out, /31\.12\.2026 {2}23:59:58 {2}Persembe/);
  assert.match(out, /01\.01\.2027 {2}00:00:0[01] {2}Cuma/);
});

test("RTC bağlı değilken rtc.now() çökmez (gerçek karttaki gibi anlamsız tarih)", () => {
  const r = rig(
    "led",
    [],
    "RTC_DS3231 rtc;\nvoid setup(){ Serial.begin(9600); Serial.println(rtc.begin()); Serial.println(rtc.now().hour()); }\nvoid loop(){}",
  );
  r.run(0.2);
  assert.match(r.out(), /^0\n165/);
});

test("SD kart: veri kaydı örneği dosyaya yazar; kart yokken begin() başarısız", () => {
  const W = [
    ["4", "CS"],
    ["11", "MOSI"],
    ["12", "MISO"],
    ["13", "SCK"],
    ["5V", "VCC"],
    ["GND", "GND"],
  ];
  const r = rig("sdcard", W, exCode("sd-logger"));
  r.run(3.3);
  assert.match(r.out(), /Kayit basladi/);
  const csv = r.m.props.files["veri.csv"];
  const lines = csv.trim().split(/\r?\n/);
  assert.equal(lines[0], "zaman_ms,deger");
  assert.ok(lines.length >= 4, csv);
  assert.match(lines[1], /^\d+,\d+$/);

  // okuma, exists, remove
  const r2 = rig(
    "sdcard",
    W,
    'void setup(){ Serial.begin(9600); SD.begin(4);\n File f = SD.open("a.txt", FILE_WRITE); f.print("merhaba"); f.close();\n File g = SD.open("a.txt"); while (g.available()) Serial.write(g.read()); g.close();\n Serial.println(""); Serial.println(SD.exists("a.txt")); SD.remove("a.txt"); Serial.println(SD.exists("a.txt")); }\nvoid loop(){}',
  );
  r2.run(0.3);
  assert.match(r2.out(), /merhaba\n1\n0/);

  const r3 = rig("sdcard", W, exCode("sd-logger"), {
    inserted: false,
    files: {},
  });
  r3.run(0.3);
  assert.match(r3.out(), /SD kart baslatilamadi/);
});

test("RFID kapı kilidi örneği: yetkili kart yeşil LED, diğeri reddedilir", () => {
  const W = [
    ["10", "SDA"],
    ["13", "SCK"],
    ["11", "MOSI"],
    ["12", "MISO"],
    ["9", "RST"],
    ["3V3", "3.3V"],
    ["GND", "GND"],
  ];
  const r = rig("rc522", W, exCode("rfid-lock"));
  r.run(0.3);
  r.m.props.card = "DE AD BE EF";
  r.s.changed();
  r.run(0.5);
  assert.match(r.out(), /Kart: DEADBEEF\r?\nKapi acildi/);
  r.run(2);
  r.m.props.card = "A3 5F 1C 0B";
  r.s.changed();
  r.run(0.5);
  assert.match(r.out(), /Kart: A35F1C0B\r?\nYetkisiz kart!/);
});

test("nRF24: verici ve alıcı örnekleri iki kart arasında haberleşir", () => {
  const c = new Circuit();
  const mk = (x, code) => {
    const u = c.addComponent("uno", { code }, { x, z: 6 });
    const m = c.addComponent("nrf24", {}, { x, z: -4 });
    for (const [a, b] of [
      ["9", "CE"],
      ["10", "CSN"],
      ["11", "MOSI"],
      ["12", "MISO"],
      ["13", "SCK"],
      ["3V3", "VCC"],
      ["GND", "GND"],
    ])
      c.addWire(T(c, u, a), T(c, m, b));
    return u;
  };
  const tx = mk(-12, exCode("nrf-tx"));
  const rx = mk(12, exCode("nrf-rx"));
  const s = new Simulation(c);
  steps(s, 3.5);
  const o = (u) => {
    const st = s.states.get(u.id);
    assert.equal(st.error, null, st.error?.message);
    return st.serial.join("\n");
  };
  assert.match(o(tx), /2 gonderildi/);
  assert.match(o(rx), /Alindi: 2/);
});

test('nRF24: alıcı yoksa verici "alici yok" der', () => {
  const W = [
    ["9", "CE"],
    ["10", "CSN"],
    ["11", "MOSI"],
    ["12", "MISO"],
    ["13", "SCK"],
    ["3V3", "VCC"],
    ["GND", "GND"],
  ];
  const r = rig("nrf24", W, exCode("nrf-tx"));
  r.run(1.2);
  assert.match(r.out(), /1 alici yok/);
});

test("3,3 V modülleri 5 V ile beslenince uyarı verir", () => {
  for (const type of ["rc522", "nrf24"]) {
    const p = IOT.find((q) => q.type === type);
    assert.ok(p.warn({ label: "X" }, {}, { V: 5 }), type);
    assert.equal(p.warn({ label: "X" }, {}, { V: 3.3 }), null);
  }
});

test("gerçek karta aktarım: yeni kütüphaneler için doğru #include ve kütüphane adları", () => {
  const want = {
    "rfid-lock": ["MFRC522.h", "MFRC522"],
    "nrf-tx": ["RF24.h", "RF24"],
    "rtc-clock": ["RTClib.h", "RTClib"],
    "sd-logger": ["SD.h", "SD"],
    "weather-bmp": ["Adafruit_BMP280.h", "Adafruit BMP280 Library"],
  };
  for (const [id, [h, lib]] of Object.entries(want)) {
    const { ino, libs, errors } = prepareSketch(exCode(id), "uno");
    assert.deepEqual(errors, []);
    assert.ok(ino.includes(`#include <${h}>`), `${id}: ${h}`);
    assert.ok(libs.includes(lib), `${id}: ${lib}`);
  }
  assert.ok(
    prepareSketch(exCode("weather-bmp"), "uno").libs.includes("BH1750"),
  );
});

test("IoT ve güç projeleri hatasız kurulur ve çalışır", async () => {
  const { PRESETS, buildPreset } = await import("../src/presets.js");
  const list = PRESETS.filter((p) => p.group === "IoT ve güç");
  assert.equal(list.length, 8);
  for (const p of list) {
    const c = buildPreset(p);
    const s = new Simulation(c);
    steps(s, 1.5);
    assert.ok(s.result.converged !== false, `${p.name}: yakınsamadı`);
    for (const comp of c.components.filter((x) => x.type === "uno")) {
      const st = s.states.get(comp.id);
      assert.equal(st.error, null, `${p.name}: ${st.error?.message}`);
    }
  }
});

test("gaz alarmı projesi: gaz artınca röle fanı çalıştırır", async () => {
  const { PRESETS, buildPreset } = await import("../src/presets.js");
  const c = buildPreset(PRESETS.find((p) => p.name.startsWith("Gaz alarmı")));
  const s = new Simulation(c);
  steps(s, 1.5);
  const fan = c.components.find((x) => x.type === "fan");
  const mq = c.components.find((x) => x.type === "mq2");
  assert.ok(Math.abs(s.result.comp.get(fan.id).I) < 0.01, "başta fan durmalı");
  mq.props.ppm = 6000;
  s.changed();
  steps(s, 1);
  assert.ok(s.result.comp.get(fan.id).speed > 0.5, "gaz varken fan dönmeli");
  const uno = c.components.find((x) => x.type === "uno");
  assert.match(s.states.get(uno.id).serial.join("\n"), /GAZ ALGILANDI/);
});

test("L298N projesi: motorlar ileri döner", async () => {
  const { PRESETS, buildPreset } = await import("../src/presets.js");
  const c = buildPreset(PRESETS.find((p) => p.name === "L298N ile iki motor"));
  const s = new Simulation(c);
  steps(s, 1);
  const motors = c.components.filter((x) => x.type === "motor");
  for (const m of motors)
    assert.ok(
      s.result.comp.get(m.id).I > 0.05,
      `motor akımı ${s.result.comp.get(m.id).I}`,
    );
});
