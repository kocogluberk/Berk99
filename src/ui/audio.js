// Buzzer sesleri (Web Audio). Her öten buzzer için bir osilatör.
let ctx = null;
const voices = new Map();
let muted = false;

export function setMuted(m) {
  muted = m;
  if (m) stopAll();
}

export function isMuted() {
  return muted;
}

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

/** active: Map(id -> frekans Hz) — o anda öten buzzer'lar. */
export function updateBuzzers(active) {
  if (muted) return;
  for (const [id, v] of voices) {
    if (!active.has(id)) {
      v.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.01);
      v.osc.stop(ctx.currentTime + 0.05);
      voices.delete(id);
    }
  }
  for (const [id, f] of active) {
    const a = ac();
    if (!a) return;
    let v = voices.get(id);
    if (!v) {
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = 'square';
      gain.gain.value = 0;
      osc.connect(gain).connect(a.destination);
      osc.start();
      gain.gain.setTargetAtTime(0.05, a.currentTime, 0.01);
      v = { osc, gain };
      voices.set(id, v);
    }
    v.osc.frequency.setTargetAtTime(f, a.currentTime, 0.005);
  }
}

export function stopAll() {
  updateBuzzers(new Map());
  for (const [id, v] of voices) {
    try {
      v.osc.stop();
    } catch {
      /* zaten durmuş */
    }
    voices.delete(id);
  }
}

/** Röle tıklaması gibi kısa ses. */
export function click() {
  if (muted) return;
  const a = ac();
  if (!a) return;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = 'square';
  osc.frequency.value = 1800;
  gain.gain.value = 0.06;
  gain.gain.setTargetAtTime(0, a.currentTime + 0.005, 0.008);
  osc.connect(gain).connect(a.destination);
  osc.start();
  osc.stop(a.currentTime + 0.05);
}
