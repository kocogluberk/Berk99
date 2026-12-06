// Devre ↔ robot dünyası bağlantısı: motor gerilimlerini okur, sensör değerlerini parçalara yazar.
import { MOTORS } from './physics.js';

export const MOTOR_TYPES = ['ttmotor', 'motor'];
export const LINE_TYPES = ['tcrt5000', 'irobstacle'];
export const SONAR_TYPES = ['hcsr04'];

const num = (l) => {
  const m = /(\d+)\s*$/.exec(l || '');
  return m ? +m[1] : 0;
};
const byLabel = (a, b) => num(a.label) - num(b.label) || String(a.label).localeCompare(String(b.label));

/** Devredeki robot parçalarını otomatik eşle: {left, right, lines:[], sonars:[]} (id'ler). */
export function autoMap(circuit, prev = null) {
  const pick = (types) => circuit.components.filter((c) => types.includes(c.type)).sort(byLabel);
  const motors = pick(MOTOR_TYPES);
  const ids = new Set(circuit.components.map((c) => c.id));
  const keep = (id) => (id && ids.has(id) ? id : null);
  const map = {
    left: keep(prev?.left) ?? motors[0]?.id ?? null,
    right: keep(prev?.right) ?? motors.find((m) => m.id !== (keep(prev?.left) ?? motors[0]?.id))?.id ?? null,
    lines: pick(LINE_TYPES).map((c) => c.id).slice(0, 5),
    sonars: pick(SONAR_TYPES).map((c) => c.id).slice(0, 3),
  };
  if (prev?.lines?.length && prev.lines.every((id) => ids.has(id))) map.lines = prev.lines.slice();
  if (prev?.sonars?.length && prev.sonars.every((id) => ids.has(id))) map.sonars = prev.sonars.slice();
  return map;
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

/** Robot penceresi kapanınca EMF'leri temizle. */
export function clearEmf(circuit) {
  for (const c of circuit.components) if (c.emf) c.emf = 0;
}

/** Sonuçtan motor gerilimi (V, ilk uç + ise ileri). */
export function motorVolts(res, id) {
  if (!id || !res?.comp) return 0;
  const r = res.comp.get(id);
  return Number.isFinite(r?.V) ? r.V : 0;
}

/** Sensör değerlerini devre parçalarına yaz. Değişen varsa true. */
export function writeSensors(world, circuit, map) {
  let changed = false;
  const byId = (id) => circuit.components.find((c) => c.id === id);
  if (map.lines.length) {
    const vals = world.lineSensors(map.lines.length);
    map.lines.forEach((id, i) => {
      const c = byId(id);
      if (!c) return;
      const white = !vals[i]; // TCRT5000: beyaz zemin = yansıma var (obstacle=true → OUT LOW)
      if (c.props.obstacle !== white) {
        c.props.obstacle = white;
        changed = true;
      }
    });
  }
  map.sonars.forEach((id, i) => {
    const c = byId(id);
    if (!c) return;
    const d = Math.round(world.sonar(i));
    if (c.props.distance !== d) {
      c.props.distance = d;
      changed = true;
    }
  });
  return changed;
}

/**
 * Simülasyonu simDt kadar ilerletirken dünyayı küçük dilimlerle eşzamanlar
 * (program sensörü her ~10 ms'de yeni değerle görür). Olayları birleştirir.
 */
export function advanceWithRobot(sim, simDt, world, circuit, map, { chunk = 0.01, budgetMs = 14 } = {}) {
  const t0 = performance.now();
  const events = [];
  let rem = simDt;
  const oldBudget = sim.timeBudget;
  while (rem > 1e-7) {
    const h = Math.min(chunk, rem);
    const tb = sim.time;
    sim.timeBudget = Math.max(1, budgetMs - (performance.now() - t0));
    const res = sim.advance(h);
    if (res?.events?.length) events.push(...res.events);
    const ran = sim.time > tb ? sim.time - tb : h;
    world.step(ran, motorVolts(res, map.left), motorVolts(res, map.right));
    writeEmf(world, circuit, map);
    if (writeSensors(world, circuit, map)) sim.needSolve = true;
    rem -= h;
    if (performance.now() - t0 > budgetMs) break;
  }
  sim.timeBudget = oldBudget;
  if (sim.result) sim.result.events = events;
  return sim.result;
}
