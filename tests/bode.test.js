import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { runBode, cutoff } from '../src/ui/bode.js';

test('Bode: RC alçak geçiren filtrenin −3 dB frekansı ≈ 1/(2πRC)', async () => {
  const c = new Circuit();
  const fg = c.addComponent('funcgen', { amplitude: 1 }, { x: 0, z: 0 });
  const r = c.addComponent('resistor', { resistance: 950 }, { x: 4, z: 0 }); // + 50 Ω çıkış
  const cap = c.addComponent('capacitor', { capacitance: 1 }, { x: 8, z: 0 });
  const sc = c.addComponent('scope', {}, { x: 4, z: 6 });
  c.addWire({ id: fg.id, t: 0 }, { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, { id: cap.id, t: 0 });
  c.addWire({ id: cap.id, t: 1 }, { id: fg.id, t: 1 });
  c.addWire({ id: sc.id, t: 0 }, { id: r.id, t: 0 });
  c.addWire({ id: sc.id, t: 1 }, { id: cap.id, t: 0 });
  c.addWire({ id: sc.id, t: 2 }, { id: fg.id, t: 1 });
  const pts = await runBode(c.toJSON(), { fgId: fg.id, scopeId: sc.id, fmin: 10, fmax: 3000, points: 16 });
  const fc = cutoff(pts);
  // CH1 jeneratör çıkışında (50 Ω sonrası) → R = 950 Ω, C = 1 µF → fc ≈ 167 Hz
  assert.ok(fc > 167 * 0.85 && fc < 167 * 1.15, `fc=${fc}`);
  assert.ok(pts.at(-1).phaseDeg < -60, `faz=${pts.at(-1).phaseDeg}`);
});
