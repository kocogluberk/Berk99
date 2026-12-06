// Buzzer sesleri (Web Audio). Her öten buzzer için bir osilatör.
let ctx = null;
const voices = new Map();
let muted = false;
let volume = 0.06;

/** Ses seviyesi 0–1 (ayarlardaki kaydırıcı) */
export function setVolume(v) {
  volume = Math.max(0, Math.min(1, v)) * 0.12;
  for (const x of voices.values()) x.gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.02);
}

export function getVolume() {
  return volume / 0.12;
}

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

/**
 * Tarayıcılar (özellikle Android WebView) sesi ancak bir kullanıcı dokunuşundan sonra başlatır:
 * ilk dokunuş / tuşta ses bağlamını oluşturup sessiz bir kısa ses çal, bağlam "running" olsun.
 */
export function installUnlock(target = window) {
  const go = () => {
    const a = ac();
    if (!a) return;
    try {
      const b = a.createBuffer(1, 1, 22050);
      const src = a.createBufferSource();
      src.buffer = b;
      src.connect(a.destination);
      src.start(0);
    } catch {
      /* yok say */
    }
    if (a.state === 'running') for (const ev of EVENTS) target.removeEventListener(ev, go, true);
  };
  const EVENTS = ['pointerdown', 'touchend', 'keydown', 'click'];
  for (const ev of EVENTS) target.addEventListener(ev, go, true);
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
      // piezo buzzer tınısı: kare dalga → rezonans (bant geçiren, notayı izler) → alçak frekansları kes
      const osc = a.createOscillator();
      const reso = a.createBiquadFilter();
      const hp = a.createBiquadFilter();
      const gain = a.createGain();
      osc.type = 'square';
      reso.type = 'peaking';
      reso.frequency.value = Math.min(4000, f * 1.5);
      reso.Q.value = 2;
      reso.gain.value = 6;
      hp.type = 'highpass';
      hp.frequency.value = 180;
      gain.gain.value = 0;
      osc.connect(reso).connect(hp).connect(gain).connect(a.destination);
      osc.start();
      gain.gain.setTargetAtTime(volume, a.currentTime, 0.008);
      v = { osc, gain, reso };
      voices.set(id, v);
    }
    v.osc.frequency.setTargetAtTime(f, a.currentTime, 0.004);
    v.reso.frequency.setTargetAtTime(Math.min(4000, f * 1.5), a.currentTime, 0.004);
    v.gain.gain.setTargetAtTime(volume, a.currentTime, 0.02);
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

/** Uygulama arka plandayken ses bağlamını askıya al / geri getir */
export function suspendAudio(on) {
  if (!ctx) return;
  if (on) {
    stopAll();
    ctx.suspend().catch(() => {});
  } else ctx.resume().catch(() => {});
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
