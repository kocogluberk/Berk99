// Robot dünyası ve drone atölyesi için son işleme (yalnız Yüksek kip):
// MSAA → ortam gölgelendirmesi (GTAO, yarım çözünürlük) → [alan derinliği (isteğe bağlı)] → ışıma (bloom) → vinyet → ton eşleme.
// Dengeli / Pil tasarrufu kiplerinde render() doğrudan renderer.render çağırır (ek maliyet yok).
// Kare hızı düşerse sırayla alan derinliği, AO, bloom kapanır, yetmezse çözünürlük iner; düzelince geri açılır.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';

/** Son işleme bu kademede açık mı */
export const postFor = (tier) => tier === 'high';

/** Kare bütçesi: ardışık çizimlerin ortancası bu süreyi aşarsa sırayla (alan derinliği), AO, bloom kapanır */
export const BUDGET_MS = 42;
/** Efektler kapandıktan sonra da bütçe aşılıyorsa piksel oranı bu katsayılarla düşer (telefonda Yüksek kip için güvenlik ağı) */
export const GUARD_SCALES = [0.8, 0.65];

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    vignette: { value: 0.22 },
    warmth: { value: 0.015 },
    contrast: { value: 1.04 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float vignette, warmth, contrast;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      // doğrusal uzayda hafif kontrast (orta gri etrafında, log benzeri)
      vec3 l = max(c.rgb, 0.0);
      l = pow(l / 0.18, vec3(contrast)) * 0.18;
      // sıcak ışık / soğuk gölge dengesi
      float lum = dot(l, vec3(0.2126, 0.7152, 0.0722));
      l *= 1.0 + warmth * vec3(1.0, 0.2, -0.8) * clamp(lum * 2.0 - 0.4, -1.0, 1.0);
      // vinyet (köşelere doğru yumuşak kararma)
      vec2 d = vUv - 0.5;
      l *= 1.0 - vignette * smoothstep(0.25, 0.85, dot(d, d) * 2.2);
      gl_FragColor = vec4(l, c.a);
    }`,
};

/**
 * Çalışma süresi ölçeri (saf, test edilebilir).
 * recover > 0 ise kapatılan efekt geri açılır: ortanca bütçenin `recover` katının altında `hold` kare boyunca
 * kalırsa bir düzey geri çıkar; geri açınca yine yavaşlarsa bekleme süresi iki katına çıkar (salınım olmasın).
 */
export function frameGuard({ budget = BUDGET_MS, window = 12, gap = 1500, levels = 2, recover = 0, hold = 240 } = {}) {
  const s = [];
  let last = 0;
  let level = 0; // 0: hepsi açık; her düzeyde bir efekt daha kapanır (en çok `levels`)
  let calm = 0; // ortancanın eşiğin altında kaldığı kare sayısı
  let wait = hold;
  let since = Infinity; // son geri açmadan beri ölçülen kare sayısı
  return {
    get level() {
      return level;
    },
    /**
     * Her çizimde çağrılır; düzey değiştiyse true döner.
     * now: zaman damgası; cost: bu çizimin kendi süresi (ms). Kareler arası süre (gap'e kadar) ölçülür;
     * daha uzun aralıkta yalnız çizimin kendisi bütçeyi aşıyorsa o süre sayılır. Karar ortancaya göre verilir.
     */
    tick(now, cost = 0) {
      const dt = now - last;
      last = now;
      let sample;
      if (dt > 0 && dt <= gap) sample = Math.max(dt, cost);
      else if (cost > budget) sample = cost;
      else return false;
      s.push(sample);
      if (s.length > window) s.shift();
      since++;
      if (s.length < window) return false;
      // ortanca: isteğe bağlı çizimde araya giren tek uzun bekleme yanlış alarm vermesin
      const med = [...s].sort((a, b) => a - b)[s.length >> 1];
      if (med > budget) {
        calm = 0;
        if (level >= levels) return false;
        if (since < wait * 2) wait = Math.min(wait * 2, 7200);
        level++;
        s.length = 0;
        return true;
      }
      if (recover > 0 && level > 0 && med < budget * recover) {
        if (++calm >= wait) {
          level--;
          calm = 0;
          since = 0;
          s.length = 0;
          return true;
        }
      } else calm = 0;
      return false;
    },
    reset() {
      s.length = 0;
      level = 0;
      last = 0;
      calm = 0;
      wait = hold;
      since = Infinity;
    },
  };
}

/** Stüdyo ton eğrisiyle son çıktı (three'nin OutputPass'i özel ton eğrisini tanımaz): ton eşleme + sRGB */
export const StudioOutShader = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  // ton eşleme ve renk uzayı kodunu three kendi ekler (çizicinin ton eşlemesi = stüdyo eğrisi)
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    void main() {
      gl_FragColor = texture2D(tDiffuse, vUv);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

/**
 * opts.enabled: kademeden bağımsız aç/kapa (tezgâh); opts.tone: 'studio' → stüdyo ton eğrisi;
 * opts.grade: false → renk/köşe karartma geçişi yok; opts.guard: false → kare koruyucu yok, 'fx' → yalnız efekt kapatır
 * opts.ao: { radius, thickness, intensity } — sahnenin birim ölçeğine göre (robot cm, drone m)
 * opts.dof: { aperture, maxblur } — alan derinliği geçişi kurulur (başta kapalı; setDOF ile açılır)
 */
export function makePost(renderer, scene, camera, opts = {}) {
  const tier = renderer.userData?.world?.tier || 'high';
  const st = { scene, camera };
  if (!(opts.enabled ?? postFor(tier))) {
    return {
      enabled: false,
      render(s = st.scene, c = st.camera) {
        renderer.render(s, c);
      },
      setSize() {},
      setAO() {},
      setDOF() {},
      dispose() {},
    };
  }
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const w = Math.max(2, size.x);
  const h = Math.max(2, size.y);
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  const rp = new RenderPass(scene, camera);
  composer.addPass(rp);

  const ao = new GTAOPass(scene, camera, w, h);
  // yarım çözünürlükte AO (normal + derinlik + AO + gürültü azaltma); harmanlama tam çözünürlükte
  const aoSetSize = ao.setSize.bind(ao);
  ao.setSize = (sw, sh) => aoSetSize(Math.max(2, sw >> 1), Math.max(2, sh >> 1));
  ao.setSize(w, h);
  // normal/derinlik çiziminde sahne arka planı kapatılır: dokulu arka plan düzlemi overrideMaterial ile
  // dünya uzayında çizilip derinliğe yazılıyor ve ekranın yarısını yanlışça gölgeliyordu
  // derinliğe yazmayan saydam yüzeyler (ışınlar, hayalet tur, pervane diski, iz) AO'ya katılmaz
  const aoHide = ao.overrideVisibility.bind(ao);
  ao.overrideVisibility = () => {
    aoHide();
    ao.scene.traverse((o) => {
      const m = o.material;
      if (o.visible && m && !Array.isArray(m) && m.transparent && (!m.depthWrite || m.opacity < 0.5)) o.visible = false;
    });
  };
  const aoOverride = ao.renderOverride.bind(ao);
  ao.renderOverride = (r, m, t, c, a) => {
    const bg = ao.scene.background;
    ao.scene.background = null;
    try {
      aoOverride(r, m, t, c, a);
    } finally {
      ao.scene.background = bg;
    }
  };
  const { intensity: _aoI, denoise: aoDn, ...aoUser } = opts.ao || {};
  const aoOpts = { radius: 0.25, distanceExponent: 1.6, thickness: 1, scale: 1, samples: 12, ...aoUser };
  ao.updateGtaoMaterial(aoOpts);
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12, ...(aoDn || {}) });
  ao.blendIntensity = opts.ao?.intensity ?? 0.9;
  composer.addPass(ao);

  // alan derinliği: odak dışı arka plan hafif bulanık (yakın çekim fotoğraf hissi); kare bütçesinde ilk kapanan
  let dof = null;
  if (opts.dof) {
    dof = new BokehPass(scene, camera, { focus: 50, aperture: opts.dof.aperture ?? 0.00003, maxblur: opts.dof.maxblur ?? 0.005 });
    dof.enabled = false;
    // derinlik çiziminde arka plan rengi derinlik gibi okunmasın (AO'daki gibi)
    const dofRender = dof.render.bind(dof);
    dof.render = (...a) => {
      const bg = dof.scene.background;
      dof.scene.background = null;
      try {
        dofRender(...a);
      } finally {
        dof.scene.background = bg;
      }
    };
    composer.addPass(dof);
  }
  let dofWant = false;

  const bloom = new UnrealBloomPass(new THREE.Vector2(w >> 1, h >> 1), opts.bloom?.strength ?? 0.3, 0.4, opts.bloom?.threshold ?? 1.7);
  // opts.bloom.scale: ışıma zinciri daha küçük tabandan başlar (tezgâhta 0,5 → çeyrek çözünürlük)
  const bloomScale = opts.bloom?.scale ?? 1;
  if (bloomScale !== 1) {
    const bloomSetSize = bloom.setSize.bind(bloom);
    bloom.setSize = (sw, sh) => bloomSetSize(Math.max(8, Math.round(sw * bloomScale)), Math.max(8, Math.round(sh * bloomScale)));
    bloom.setSize(w, h);
  }
  composer.addPass(bloom);

  const grade = new ShaderPass(GradeShader);
  if (opts.grade !== false) composer.addPass(grade);
  let out = null;
  if (opts.tone === 'studio') {
    out = new ShaderPass(StudioOutShader);
    composer.addPass(out);
  } else composer.addPass(new OutputPass());

  const off = dof ? 1 : 0; // alan derinliği varsa ilk kapanan odur
  const fx = 2 + off;
  const guard = frameGuard({ levels: opts.guard === 'fx' ? fx : fx + GUARD_SCALES.length, recover: 0.6 });
  const basePR = renderer.getPixelRatio();
  const applyLevel = () => {
    if (dof) dof.enabled = dofWant && guard.level < 1;
    ao.enabled = guard.level < 1 + off;
    bloom.enabled = guard.level < fx;
    // efektlerin hepsi kapalıyken de yavaşsa çözünürlük düşer (kare hızı düzelince geri çıkar)
    const pr = basePR * (guard.level > fx ? GUARD_SCALES[guard.level - fx - 1] : 1);
    if (Math.abs(renderer.getPixelRatio() - pr) > 1e-3) {
      const sz = renderer.getSize(new THREE.Vector2());
      renderer.setPixelRatio(pr);
      composer.setPixelRatio(pr);
      composer.setSize(sz.x, sz.y);
    }
  };
  return {
    enabled: true,
    composer,
    passes: { rp, ao, bloom, grade, dof },
    guard,
    render(s = st.scene, c = st.camera) {
      if (s !== rp.scene || c !== rp.camera) {
        rp.scene = ao.scene = s;
        rp.camera = ao.camera = c;
        if (dof) {
          dof.scene = s;
          dof.camera = c;
        }
        ao.gtaoMaterial.defines.PERSPECTIVE_CAMERA = c.isPerspectiveCamera ? 1 : 0;
        ao.gtaoMaterial.needsUpdate = true;
      }
      const t0 = performance.now();
      composer.render();
      if (opts.guard !== false && !globalThis.__noPostGuard && guard.tick(t0, performance.now() - t0)) applyLevel();
    },
    setSize(sw, sh) {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(sw, sh);
    },
    /** Alan derinliği aç/kapa; focus: kameradan odak uzaklığı (sahne birimi) */
    setDOF(on, focus) {
      if (!dof) return;
      dofWant = !!on;
      dof.enabled = dofWant && guard.level < 1;
      if (focus != null) dof.uniforms.focus.value = focus;
    },
    setAO(p = {}) {
      ao.updateGtaoMaterial(p);
      if (p.intensity != null) ao.blendIntensity = p.intensity;
    },
    dispose() {
      ao.dispose();
      bloom.dispose();
      dof?.dispose();
      composer.dispose();
      rt.dispose();
    },
  };
}
