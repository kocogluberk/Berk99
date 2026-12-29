// Devre ↔ robot dünyası bağlantısı: motor gerilimlerini okur, sensör değerlerini parçalara yazar.
import { MOTORS } from './physics.js';

export const MOTOR_TYPES = ['ttmotor', 'motor'];
export const LINE_TYPES = ['tcrt5000', 'irobstacle'];
export const SONAR_TYPES = ['hcsr04'];
export const ARRAY_TYPES = ['linearray5'];
export const ENC_TYPES = ['wheelenc'];
export const IR_TYPES = ['sharpir'];
export const COLOR_TYPES = ['tcs34725'];
export const BUMPER_TYPES = ['microswitch'];
export const IMU_TYPES = ['mpu6050'];
export const SERVO_TYPES = ['servo'];
export const BT_TYPES = ['hc05'];
export const LDR_TYPES = ['ldr'];
export const FLAME_TYPES = ['flame'];
export const FAN_TYPES = ['fan'];
export const ARM_KEYS = ['base', 'shoulder', 'elbow', 'grip'];

const num = (l) => {
  const m = /(\d+)\s*$/.exec(l || '');
  return m ? +m[1] : 0;
};
const byLabel = (a, b) => num(a.label) - num(b.label) || String(a.label).localeCompare(String(b.label));

/**
 * Devredeki robot parçalarını otomatik eşle (id'ler):
 * {left, right, lines[], sonars[], arrays[], encoders[], irs[], colors[], bumpers[], scan (sonarı taşıyan servo)}
 */
export function autoMap(circuit, prev = null) {
  const pick = (types) => circuit.components.filter((c) => types.includes(c.type)).sort(byLabel);
  const motors = pick(MOTOR_TYPES);
  const ids = new Set(circuit.components.map((c) => c.id));
  const keep = (id) => (id && ids.has(id) ? id : null);
  const list = (types, n, key) => {
    const auto = pick(types).map((c) => c.id).slice(0, n);
    const p = prev?.[key];
    return p?.length && p.length === auto.length && p.every((id) => ids.has(id)) ? p.slice() : auto;
  };
  const map = {
    left: keep(prev?.left) ?? motors[0]?.id ?? null,
    right: keep(prev?.right) ?? motors.find((m) => m.id !== (keep(prev?.left) ?? motors[0]?.id))?.id ?? null,
    lines: list(LINE_TYPES, 5, 'lines'),
    sonars: list(SONAR_TYPES, 3, 'sonars'),
    arrays: list(ARRAY_TYPES, 1, 'arrays'),
    encoders: list(ENC_TYPES, 2, 'encoders'),
    irs: list(IR_TYPES, 1, 'irs'),
    colors: list(COLOR_TYPES, 1, 'colors'),
    bumpers: list(BUMPER_TYPES, 2, 'bumpers'),
    imus: list(IMU_TYPES, 1, 'imus'),
    arm: list(SERVO_TYPES, 4, 'arm'),
    ldrs: list(LDR_TYPES, 2, 'ldrs'),
    flames: list(FLAME_TYPES, 3, 'flames'),
    bt: pick(BT_TYPES)[0]?.id ?? null,
    fan: pick(FAN_TYPES)[0]?.id ?? null,
    scan: null,
    pen: null,
  };
  // servo + ön sonar → tarayan radar (sonar servonun üstünde)
  const servos = pick(SERVO_TYPES);
  if (servos.length && map.sonars.length) map.scan = keep(prev?.scan) ?? servos[0].id;
  if (prev && 'scan' in prev && prev.scan === null && prev.scanOff) map.scan = null;
  // tekerlekli robotta sonarsız tek servo → kalem kaldırıcı
  if (servos.length === 1 && !map.sonars.length && map.left) map.pen = servos[0].id;
  return map;
}

/** Robot kolun servo açıları (derece): taban, omuz, dirsek, kıskaç (etiket sırasıyla). */
export function armAngles(sim, map) {
  const out = {};
  (map.arm || []).forEach((id, i) => {
    const st = sim?.states.get(id);
    if (st && ARM_KEYS[i]) out[ARM_KEYS[i]] = st.angle ?? 90;
  });
  return out;
}

/** Bluetooth kumanda: HC-05'e telefondan bir karakter/mesaj gönder (kart seri girişinden okur). */
export function btSend(sim, map, text) {
  if (!map?.bt || !sim) return false;
  const st = sim.states.get(map.bt);
  if (!st?.outbox) return false;
  st.outbox.push(text);
  (st.log ||= []).push({ dir: 'out', text });
  if (st.log.length > 200) st.log.splice(0, st.log.length - 200);
  return true;
}

/** Robot dünyasının bilmesi gereken donanım seçenekleri (görsel model ve sensör kurulumu). */
export function worldOpts(map) {
  return {
    lines: map.lines.length,
    sonars: map.sonars.length,
    array: map.arrays.length > 0,
    encoders: map.encoders.length,
    ir: map.irs.length > 0,
    color: map.colors.length > 0,
    bumpers: map.bumpers.length,
    scan: !!map.scan,
    imu: map.imus.length > 0,
    ldrs: map.ldrs?.length || 0,
    flames: map.flames?.length || 0,
    fan: !!map.fan,
    pen: !!map.pen,
  };
}

/** Devredeki motor parçasından fizik parametreleri (direnç parçadan). */
export function motorParams(comp) {
  if (!comp) return MOTORS.ttmotor;
  const base = MOTORS[comp.type] || MOTORS.ttmotor;
  const R = +comp.props?.resistance;
  return R > 0 && R !== base.R ? { ...base, R } : base;
}

/** Dünyanın motor parametrelerini eşlenen parçalara göre ayarla. */
export function applyMotors(world, circuit, map) {
  const byId = (id) => circuit.components.find((c) => c.id === id);
  world.setMotors(motorParams(byId(map.left)), motorParams(byId(map.right)));
}

/** Dönen tekerleklerin geri EMF'sini motor parçalarına yaz (devre akımı hızla düşer). */
export function writeEmf(world, circuit, map) {
  if (world.isArm) return;
  const R = world.robot;
  for (const [id, wh] of [
    [map.left, R.wl],
    [map.right, R.wr],
  ]) {
    if (!id) continue;
    const c = circuit.components.find((x) => x.id === id);
    if (c) c.emf = wh.emf || 0;
  }
}

/** Robot penceresi kapanınca dünyanın yazdığı çalışma zamanı değerlerini temizle. */
export function clearEmf(circuit) {
  for (const c of circuit.components) {
    if (c.emf) c.emf = 0;
    if (c.rgb) delete c.rgb;
    if (c.gyro) delete c.gyro;
  }
}

/** Sonuçtan motor gerilimi (V, ilk uç + ise ileri). */
export function motorVolts(res, id) {
  if (!id || !res?.comp) return 0;
  const r = res.comp.get(id);
  return Number.isFinite(r?.V) ? r.V : 0;
}

/** Sonarı taşıyan servonun açısı (rad, + sağa; 90° = ileri). */
export function scanAngle(sim, map) {
  if (!map.scan || !sim) return 0;
  const st = sim.states.get(map.scan);
  const deg = st?.angle ?? 90;
  return ((90 - deg) * Math.PI) / 180; // servo 0° → sağ, 180° → sol (üstten)
}

/** Robotun üstündeki eyleyiciler: fan dönüyor mu, kalem yerde mi (servo 45° ve altı = kalem aşağıda). */
export function readActuators(world, sim, map, res) {
  if (!world.act) return;
  world.act.fan = !!map.fan && Math.abs(motorVolts(res, map.fan)) > 4;
  if (map.pen) world.act.pen = (sim?.states.get(map.pen)?.angle ?? 90) <= 45;
}

/** Sensör değerlerini devre parçalarına yaz. Değişen varsa true. */
export function writeSensors(world, circuit, map, sim = null) {
  let changed = false;
  const byId = (id) => circuit.components.find((c) => c.id === id);
  if (world.isArm) {
    // kol masası: yalnızca besleme noktasındaki renk sensörü
    const c = map.colors?.length && world.color ? byId(map.colors[0]) : null;
    if (c) {
      const rgb = world.color();
      if (!c.rgb || c.rgb[0] !== rgb[0] || c.rgb[1] !== rgb[1] || c.rgb[2] !== rgb[2]) {
        c.rgb = rgb;
        changed = true;
      }
    }
    return changed;
  }
  const set = (c, k, v) => {
    if (c.props[k] !== v) {
      c.props[k] = v;
      changed = true;
    }
  };
  if (map.lines.length) {
    const vals = world.lineSensors(map.lines.length);
    map.lines.forEach((id, i) => {
      const c = byId(id);
      if (c) set(c, 'obstacle', !vals[i]); // TCRT5000: beyaz zemin = yansıma var (obstacle=true → OUT LOW)
    });
  }
  const scan = scanAngle(sim, map);
  map.sonars.forEach((id, i) => {
    const c = byId(id);
    if (!c) return;
    const ex = i === 0 ? scan : 0;
    const d = world.sonar(i, ex);
    set(c, 'distance', Math.round(d));
    world.mapRay?.(i, ex, d);
  });
  if (map.arrays?.length) {
    const c = byId(map.arrays[0]);
    if (c) world.lineArray(5).forEach((v, i) => set(c, `s${i + 1}`, Math.round(v * 100)));
  }
  if (map.irs?.length) {
    const c = byId(map.irs[0]);
    if (c) set(c, 'distance', Math.round(world.irDistance() * 2) / 2);
  }
  if (map.colors?.length) {
    const c = byId(map.colors[0]);
    if (c) {
      const rgb = world.color();
      if (!c.rgb || c.rgb[0] !== rgb[0] || c.rgb[1] !== rgb[1] || c.rgb[2] !== rgb[2]) {
        c.rgb = rgb;
        changed = true;
      }
    }
  }
  if (map.ldrs?.length && world.ldrLux) {
    // LDR: etiket sırasıyla sol, sağ (LDR1 sol)
    world.ldrLux(map.ldrs.length).forEach((lx, i) => {
      const c = byId(map.ldrs[i]);
      if (c) set(c, 'lux', lx);
    });
  }
  if (map.flames?.length && world.flameSensors) {
    world.flameSensors(map.flames.length).forEach((v, i) => {
      const c = byId(map.flames[i]);
      if (c) set(c, 'flame', v);
    });
  }
  if (map.bumpers?.length) {
    const b = world.bumpers();
    map.bumpers.forEach((id, i) => {
      const c = byId(id);
      if (c) set(c, 'pressed', map.bumpers.length === 1 ? b[0] || b[1] : b[i]);
    });
  }
  if (map.imus?.length) {
    const c = byId(map.imus[0]);
    const R = world.robot;
    if (c) {
      const deg = (r) => Math.round((r * 180) / Math.PI);
      set(c, 'tiltX', R.tilt != null ? Math.round(R.tilt * 1800 / Math.PI) / 10 : deg(R.roll || 0));
      if (R.tilt == null) set(c, 'tiltY', deg(R.pitch || 0));
      // °/s; Z ekseni yukarı (gerçek MPU6050 gibi): sola dönüş +, robotun th’si ise sağa artar
      c.gyro = [R.tiltRate != null ? (R.tiltRate * 180) / Math.PI : 0, 0, (-R.w * 180) / Math.PI];
    }
  }
  // tekerlek enkoderleri: disk açısından kenar sayısı (20 delik → tur başına 40 kenar)
  if (map.encoders?.length) {
    const R = world.robot;
    map.encoders.forEach((id, i) => {
      const c = byId(id);
      const wh = i === 0 ? R.wl : R.wr;
      if (!c || !wh) return;
      const key = i === 0 ? '_encL' : '_encR';
      const ang = wh.ang || 0;
      const last = world[key] ?? ang;
      world[key] = ang;
      const edges = (Math.abs(ang - last) / (2 * Math.PI)) * (c.props.slots || 20) * 2;
      if (edges > 0) c.encEdges = (c.encEdges || 0) + edges;
    });
  }
  return changed;
}

/**
 * Simülasyonu simDt kadar ilerletirken dünyayı küçük dilimlerle eşzamanlar
 * (program sensörü her 10 ms'de yeni değerle görür; enkoder varsa 5 ms). Olayları birleştirir.
 */
export function advanceWithRobot(sim, simDt, world, circuit, map, { chunk = 0.01, budgetMs = 14 } = {}) {
  const t0 = performance.now();
  const events = [];
  const oldBudget = sim.timeBudget;
  if (map.encoders?.length || map.imus?.length) chunk = Math.min(chunk, 0.005);
  // Dilim hep aynı boyda; artan süre bir sonraki kareye kalır. Böylece robotun davranışı kare hızına bağlı olmaz.
  let rem = simDt + (world.carry || 0);
  while (rem > chunk - 1e-7) {
    const h = chunk;
    const tb = sim.time;
    sim.timeBudget = Math.max(1, budgetMs - (performance.now() - t0));
    const res = sim.advance(h);
    if (res?.events?.length) events.push(...res.events);
    const ran = sim.time > tb ? sim.time - tb : h;
    if (world.isArm) world.step(ran, armAngles(sim, map));
    else {
      readActuators(world, sim, map, res);
      world.step(ran, motorVolts(res, map.left), motorVolts(res, map.right));
    }
    writeEmf(world, circuit, map);
    if (writeSensors(world, circuit, map, sim)) sim.needSolve = true;
    rem -= h;
    if (performance.now() - t0 > budgetMs) {
      rem = 0; // yetişemiyor: geciken süre atılır, ağır çekimde sürer
      break;
    }
  }
  world.carry = Math.max(0, rem);
  sim.timeBudget = oldBudget;
  if (sim.result) sim.result.events = events;
  return sim.result;
}
