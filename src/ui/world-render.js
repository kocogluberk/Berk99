// Robot dünyası ve drone atölyesi için ortak görüntü katmanı: kalite kademesi, ton eşleme, ortam yansıması
// (PMREM), gökyüzü / stüdyo arka planı. Ana sahnedeki (src/scene.js) kalite ayarını izler.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { QUALITY, worldStep } from '../render-quality.js';
import { setWorldTier } from '../models/real/textures.js';

/**
 * Dünya kademesi ('high' | 'balanced' | 'low'): sabit kalite seçimi ya da (Otomatik kipte) ana sahnenin
 * o an çalıştığı basamak. Tezgâhı Yüksek'te çizebilen telefon ve tablet robot/drone pencerelerini de Yüksek'te açar.
 */
export function pickTier(env = globalThis) {
  return worldStep(env).q;
}

/** Kademe ayarları */
export function tierOpts(tier) {
  const Q = QUALITY[tier] || QUALITY.high;
  return {
    tier,
    antialias: Q.antialias,
    pixelRatio: Q.pixelRatio,
    shadows: Q.shadows,
    shadowSize: Q.shadowSize,
    soft: Q.softShadows,
    // ortam yansıması (PMREM) yalnız yüksek kipte: telefonda piksel başına en pahalı terim
    env: Q.environment && tier === 'high',
  };
}

/** Kademeye göre WebGLRenderer kurar ve doku kademesini ayarlar. */
export function makeWorldRenderer(tier) {
  // kademe verilmediyse ana sahnenin basamağı: piksel oranı sınırı da oradan gelir
  const step = tier ? { q: tier, pr: Infinity } : worldStep();
  tier = step.q;
  const o = tierOpts(tier);
  o.pixelRatio = Math.min(o.pixelRatio, step.pr);
  setWorldTier(tier);
  const r = new THREE.WebGLRenderer({ antialias: o.antialias, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  r.setPixelRatio(Math.min(o.pixelRatio, window.devicePixelRatio || 1));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = o.shadows;
  r.shadowMap.type = o.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  r.userData = { ...(r.userData || {}), world: o };
  return r;
}

/** Güneş gölge haritası boyutu (kademe) */
export const shadowSize = (r, base = 2048) => Math.min(base, r.userData?.world?.shadowSize || 1024);

function equirect(draw, w = 512, h = 256) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

/** Açık hava göğü: zenitte koyu mavi, ufukta açık pus, yerde yeşil-gri; güneş halesi. */
export function skyTexture({ sunAz = 0.62, sunEl = 0.62, hi = false } = {}) {
  return equirect((g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#3d79c7');
    gr.addColorStop(0.32, '#78aee6');
    gr.addColorStop(0.48, '#cfe3f3');
    gr.addColorStop(0.5, '#d4e2ea');
    gr.addColorStop(0.56, '#c8d7de');
    gr.addColorStop(1, '#a9b8b4');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    // güneş
    const sx = sunAz * w;
    const sy = (0.5 - sunEl / Math.PI) * h;
    const halo = g.createRadialGradient(sx, sy, 0, sx, sy, h * 0.35);
    halo.addColorStop(0, 'rgba(255,250,235,1)');
    halo.addColorStop(0.05, 'rgba(255,246,220,0.9)');
    halo.addColorStop(0.25, 'rgba(255,236,200,0.25)');
    halo.addColorStop(1, 'rgba(255,236,200,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, w, h);
    // ince bulut tülleri
    const k = w / 512;
    g.globalAlpha = 0.18;
    g.fillStyle = '#ffffff';
    let s = 7;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 40; i++) {
      const x = r() * w;
      const y = h * (0.12 + r() * 0.3);
      g.beginPath();
      g.ellipse(x, y, (30 + r() * 70) * k, (4 + r() * 8) * k, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    // ufuk çizgisinde uzak ağaç/tepe silueti: metallerde ve camda gerçekçi yansıma kenarı verir
    g.fillStyle = 'rgba(96,118,104,0.55)';
    g.beginPath();
    g.moveTo(0, h * 0.5);
    for (let x = 0; x <= w; x += 4 * k) {
      const t = x / w;
      const hill = 0.012 * Math.sin(t * Math.PI * 6) + 0.008 * Math.sin(t * Math.PI * 22 + 1) + 0.004 * Math.sin(t * Math.PI * 70);
      g.lineTo(x, h * (0.497 - Math.max(0, hill)));
    }
    g.lineTo(w, h * 0.5);
    g.closePath();
    g.fill();
  }, hi ? 1024 : 512, hi ? 512 : 256);
}

/** Stüdyo: koyu lacivert, ufukta hafif aydınlık bant (yansımalarda yumuşak ışık kutusu). */
export function studioTexture() {
  return equirect((g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#20253f');
    gr.addColorStop(0.42, '#2c3253');
    gr.addColorStop(0.5, '#3a4166');
    gr.addColorStop(0.56, '#20243a');
    gr.addColorStop(1, '#121424');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    // üstte iki ışık kutusu (metallerde parlama verir)
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.fillRect(w * 0.2, h * 0.12, w * 0.12, h * 0.08);
    g.fillRect(w * 0.62, h * 0.16, w * 0.1, h * 0.06);
  });
}

/** Ekran arka planı: gökte zenitten ufuk pusuna, stüdyoda koyu lacivert gradyan */
export function screenGradient(kind = 'studio') {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  if (kind === 'sky') {
    gr.addColorStop(0, '#4f87cf');
    gr.addColorStop(0.45, '#8dbbe8');
    gr.addColorStop(0.8, '#c6dcec');
    gr.addColorStop(1, '#d6e3ea');
  } else {
    gr.addColorStop(0, '#262b48');
    gr.addColorStop(0.6, '#1d2138');
    gr.addColorStop(1, '#14172a');
  }
  g.fillStyle = gr;
  g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Sahneye arka plan + ortam yansıması uygular. kind: 'sky' | 'studio'
 * Dönen nesne dispose() ile serbest bırakılır.
 */
export function applyBackdrop(renderer, scene, kind = 'studio', { fog = null } = {}) {
  const o = renderer.userData?.world || tierOpts('high');
  // görünen arka plan: ekran düzleminde dikey gradyan (küre örneklemeye göre çok ucuz); küre doku yalnız yansıma için
  // dokulu arka plan tam ekran bir çizim daha demek: telefonda (dengeli/pil) düz renk yeter
  const bg = o.tier === 'high' ? screenGradient(kind) : null;
  scene.background = bg || new THREE.Color(kind === 'sky' ? 0xa9cbea : 0x1d2138);
  const eq = o.env && kind === 'sky' ? skyTexture({ hi: o.tier === 'high' }) : null;
  let envTex = null;
  if (o.env) {
    const pm = new THREE.PMREMGenerator(renderer);
    if (kind === 'sky') envTex = pm.fromEquirectangular(eq).texture;
    else envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    scene.environment = envTex;
    scene.environmentIntensity = kind === 'sky' ? 0.8 : 0.55;
  }
  if (fog) scene.fog = fog;
  return {
    dispose() {
      bg?.dispose();
      eq?.dispose();
      envTex?.dispose();
    },
  };
}
