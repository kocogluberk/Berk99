import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analyze,
  motorPoint,
  cellOCV,
  curves,
  physicalModel,
} from "../src/drone/design.js";
import { PRESETS, MOTORS, PROPS } from "../src/drone/catalog.js";

test('drone: 5" freestyle gerçek değerlerle tutarlı', () => {
  const a = analyze(PRESETS.fs5);
  assert.ok(a.tw > 8);
  assert.ok(a.tw < 12);
  assert.ok(a.hoverThr > 0.2);
  assert.ok(a.hoverThr < 0.35);
  assert.ok(a.tAgg > 4);
  assert.ok(a.tAgg < 7);
  assert.ok(a.weight.total > 450);
  assert.ok(a.weight.total < 650);
});

test("drone: hazır tasarımlarda hata yok", () => {
  for (const p of Object.values(PRESETS)) {
    const a = analyze(p);
    assert.deepEqual(
      a.warn.filter((w) => w.level === "err"),
      [],
    );
    assert.ok(a.tw > 2);
  }
});

test("drone: yanlış seçimler uyarı verir", () => {
  const big = analyze({ ...PRESETS.fs5, prop: "p7" });
  assert.ok(big.warn.some((w) => w.level === "err" && /sığmıyor/.test(w.text)));
  const lowC = analyze({ ...PRESETS.fs5, battery: "b6s4000", motor: "m2207b" });
  assert.ok(lowC.warn.some((w) => /C/.test(w.text) && w.level !== "ok"));
  const esc = analyze({ ...PRESETS.fs5, esc: "e20" });
  assert.ok(esc.warn.some((w) => w.level === "err" && /ESC/.test(w.text)));
  const heavy = analyze({ ...PRESETS.whoop, payload: 60 });
  assert.ok(heavy.warn.some((w) => w.level === "err"));
});

test("drone: motor çalışma noktası gazla artar", () => {
  let prev = { T: 0, I: 0, rpm: 0 };
  for (const v of [4, 8, 12, 16]) {
    const r = motorPoint(MOTORS.m2207a, PROPS.p5, v);
    assert.ok(r.T > prev.T);
    assert.ok(r.I > prev.I);
    assert.ok(r.rpm > prev.rpm);
    prev = r;
  }
});

test("drone: pil açık devre gerilimi", () => {
  assert.ok(Math.abs(cellOCV(1) - 4.2) < 0.05);
  assert.ok(cellOCV(0) < 3.5);
  assert.ok(cellOCV(0.5) > 3.6);
  assert.ok(cellOCV(0.5) < 3.9);
  assert.ok(cellOCV(0.3) < cellOCV(0.7));
});

test("drone: eğriler ve fiziksel model", () => {
  const c = curves(PRESETS.f450);
  assert.ok(c.length > 10);
  const m = physicalModel(PRESETS.hex);
  assert.equal(m.n, 6);
  assert.ok(m.Izz > m.Ixx);
  assert.ok(m.mass > 2);
});
