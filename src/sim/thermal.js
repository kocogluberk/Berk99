// Basit birinci derece ısıl model: güç / anma gücü oranına zamanla yaklaşan "ısı" değeri.
// heat > 1,5: duman; heat > 3 (yaklaşık 2 s aşırı yük): parça yanar ve açık devre olur.
import { getPart } from '../parts/index.js';

const TAU = 2; // s

export function ratingOf(c) {
  const def = getPart(c.type);
  if (def.handlesBurn) return null; // ampul / LED kendi yanma kuralını kullanır
  if (c.props.ratedPower) return c.props.ratedPower;
  return def.pRated ? def.pRated(c) : null;
}

export function thermalStep(sim, dt) {
  const events = [];
  const res = sim.result;
  // yakınsamamış bir çözümün ara akımları fiziksel değildir; ısıya katılmaz
  if (!res || !(dt > 0) || res.converged === false) return events;
  for (const c of sim.circuit.components) {
    const rated = ratingOf(c);
    if (!rated || c.props.burned) continue;
    const r = res.comp.get(c.id);
    if (!r) continue;
    const st = sim.states.get(c.id) || {};
    if (!sim.states.has(c.id)) sim.states.set(c.id, st);
    const target = Math.abs(r.P || 0) / rated;
    const k = Math.min(1, dt / TAU);
    st.heat = (st.heat || 0) + (target - (st.heat || 0)) * k;
    if (st.heat < 0.01) st.heat = 0;
    r.heat = st.heat;
    if (st.heat > 3) {
      c.props.burned = true;
      st.heat = 0;
      st.fire = 1;
      events.push(`🔥 ${c.label} aşırı ısındı ve YANDI (${(r.P || 0).toFixed(2)} W, anma gücü ${rated} W). Yenisiyle değiştir.`);
      sim.needSolve = true;
      sim.dirty = true;
    }
  }
  return events;
}
