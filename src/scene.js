// Three.js sahnesi: devrenin 3B gösterimi, akım animasyonu ve fare etkileşimi.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { studioEnv, fitShadow, useStudioTone, KEY_DIR } from './render-env.js';
import { setSurfaceTier, surfaceTier, surfStd, surfPhys } from './models/real/surface.js';
import { QUALITY, AUTO, AUTO_STEPS, AutoQuality, RefreshMeter, expectedInterval, autoStart, gpuName, saveAutoStep, setLiveStep, savedQuality, pixelRatioFor } from './render-quality.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { hdAllowed, hdTexture, applyHD, restoreProcedural, disposeHDSet } from './content/textures.js';
import { termKey } from './circuit.js';
import { getPart, localTerminals } from './parts/index.js';
import { buildModel, updateModel, modelBounds } from './models/index.js';
import { fmt, componentValueText } from './format.js';
import { frameBox } from './ui/frame-box.js';

const escHtml = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

export const WIRE_COLORS = [0xe63946, 0x1d3557, 0xf4a261, 0x2a9d8f, 0x8338ec, 0xffbe0b, 0x3a86ff, 0x06d6a0, 0x111111, 0xf8fafc];
const MAX_PARTICLES = 5000;
const PARTICLE_SPACING = 0.55;
const GRID = 0.5;
const LIGHT_POOL = 6;
const TABLE_W = 80;
const TABLE_D = 56;

/** Ortada opak, kenarlara doğru saydam doku (alphaMap: yeşil kanal okunur) */
function makeEdgeFade(n = 128, band = 0.3) {
  const px = new Uint8Array(n * n * 4);
  const f = (i) => {
    const k = Math.min(1, Math.min(i, n - 1 - i) / (n * band));
    return k * k * (3 - 2 * k);
  };
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const a = Math.round(255 * f(x) * f(y));
      px.set([a, a, a, 255], (y * n + x) * 4);
    }
  const tex = new THREE.DataTexture(px, n, n);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
// isteğe bağlı çizim: son değişiklikten sonra modeller bu kadar süre daha canlandırılır (sönümleme, parlaklık geçişi)
const IDLE_GRACE_MS = 1200;
// simülasyon çalışırken gölge haritası en fazla bu aralıkla yenilenir (hareketli parçalar için)
const LIVE_SHADOW_MS = 200;
const LIVE_SHADOW_MS_TOUCH = 1000;
// kare hızı üst sınırları (90/120 Hz ekranlarda boşuna iş yapılmaz)
const FRAME_MS = 1000 / 60;
const FRAME_MS_LIVE_TOUCH = 1000 / 30; // dokunmatikte simülasyon canlıyken, etkileşim yokken
const FRAME_MS_IDLE = 1000 / 20; // çizim gerekmiyorken onFrame (simülasyon/lehim kontrolü) sıklığı
const COARSE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
// tezgâh pozlaması (ton eğrisi: render-env.js → useStudioTone)
const EXPOSURE = 1.0;
// ışık şiddetleri: yukarı bakan beyaz yüzeyde anahtar ≈ %50, ortam (yansıma haritası + yarımküre + kenar) ≈ %50
// → gölge içi aydınlığın yarısı kadar kalır (yumuşak stüdyo gölgesi), beyazlar patlamaz
const KEY_LIGHT = 2.0;
const RIM_LIGHT = 0.5;
// kare başına çağrılan işlevlerin geçici nesneleri (her karede yeni nesne → çöp toplayıcı takılmaları)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _box = new THREE.Box3();
const _box2 = new THREE.Box3();
// açık temada stüdyo zaten aydınlık: yansıma şiddeti bu katsayıyla çarpılır
const ENV_LIGHT_THEME = 0.8;
// anizotropik süzmenin uygulandığı doku yuvaları
const TEX_SLOTS = ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'alphaMap', 'clearcoatNormalMap'];
const _m1 = new THREE.Matrix4();

export class CircuitView {
  constructor(container, callbacks = {}) {
    /** Parçanın t ucuna kablo takılı mı? (modeller prob kablosunu doğru jaka çizmek için sorar) */
    this._wired = (id, t) => !!this.circuit?.wires.some((w) => (w.a.id === id && w.a.t === t) || (w.b.id === id && w.b.t === t));
    this.container = container;
    this.cb = callbacks;
    this.circuit = null;
    this.compObjs = new Map();
    this.wireObjs = new Map();
    this.labels = new Map();
    this.conductors = [];
    this.mode = 'select';
    this.selected = null;
    this.pendingTerm = null;
    this.probe = [];
    this.showLabels = true;
    this.voltageColors = false;
    this.showFlow = true;
    this.maxCurrent = 0;
    this.result = null;
    this.states = null;

    this._initRenderer();
    this._initScene();
    this._initInteraction();
    this.clock = new THREE.Clock();
    // İsteğe bağlı çizim: sahne yalnızca bir şey değiştiğinde çizilir; boştayken GPU dinlenir.
    this.live = false; // simülasyon çalışıyor (main.js ayarlar)
    this.renderCount = 0;
    this._activeUntil = 0;
    this._fastUntil = 0;
    this._tickAt = 0;
    this._refresh = new RefreshMeter();
    this._sinceRender = 0;
    this._emitters = [];
    this._shadowAt = 0;
    this._loopOn = false;
    // kamera değişimi _tick içinde ölçülür (sönümlemenin gözle görülmeyen kuyruğu çizimi sürdürmesin)
    this._camPos = new THREE.Vector3();
    this._camQuat = new THREE.Quaternion();
    // görünümü değiştiren genel yöntemler çağrılınca yeniden çiz
    for (const name of ['setCircuit', 'select', 'selectAll', 'setLabelsVisible', 'setVoltageColors', 'setFlowVisible', 'zoomBy', 'snapView', 'fitView', 'focusSelected', 'focusBoard', 'setMode', 'clearProbe', 'addVia', 'removeSelectedVia', 'cancel', 'refreshComponent', 'refreshPositions', 'emit']) {
      const fn = this[name];
      if (typeof fn !== 'function') continue;
      this[name] = (...a) => {
        const r = fn.apply(this, a);
        this.invalidate();
        return r;
      };
    }
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'wheel'])
      this.container.addEventListener(
        ev,
        () => {
          this.invalidate();
          this._fastUntil = performance.now() + 400;
        },
        { passive: true },
      );
    window.addEventListener('keydown', () => this.invalidate());
    // arka plan: sekme gizli, Android'de uygulama arka planda (Capacitor pause/resume), Electron simge durumunda
    const vis = () => this._setLoop(!document.hidden);
    document.addEventListener('visibilitychange', vis);
    document.addEventListener('pause', () => this._setLoop(false));
    document.addEventListener('resume', () => this._setLoop(true));
    this._setLoop(!document.hidden);
  }

  _setLoop(on) {
    if (on === this._loopOn) return;
    this._loopOn = on;
    this.renderer.setAnimationLoop(on ? () => this._tick() : null);
    this._prevRendered = false;
    if (on) {
      this.clock.getDelta();
      this.invalidate();
    }
  }

  /** Sahneyi yeniden çizdir (ve kısa bir süre modelleri canlandırmaya devam et). */
  invalidate(ms = IDLE_GRACE_MS) {
    const until = performance.now() + ms;
    if (until > this._activeUntil) this._activeUntil = until;
  }

  /** Gölge haritasını bir sonraki karede yenile (parça/kablo yeri ya da yapı değişti). */
  markShadows() {
    this.renderer.shadowMap.needsUpdate = true;
    this.invalidate();
  }

  /** Simülasyon çalışıyor mu? Çalışırken sahne sürekli çizilir. */
  setLive(on) {
    if (this.live !== on) this.invalidate();
    this.live = !!on;
  }

  /** 3B sahne tamamen örtülü mü (2B şema görünümü)? Örtülüyken çizilmez. */
  setOccluded(on) {
    this.occluded = !!on;
    this.invalidate();
  }

  /** Döndürme sönümlemesinden kalan ivmeyi sıfırla (kamera yeniden konumlanırken eski hareket sürmesin). */
  _stopOrbit() {
    const c = this.controls;
    if (!c.enableDamping) return;
    c.enableDamping = false;
    c.update();
    c.enableDamping = this.prefs?.damping ?? true;
  }

  /** Kamera son çizimden beri gözle fark edilir biçimde hareket etti mi? (sönümleme kuyruğu ~sonsuza dek sürer) */
  _cameraMoved() {
    const c = this.camera;
    const dist = Math.max(1, c.position.distanceTo(this.controls.target));
    const moved = c.position.distanceTo(this._camPos) > dist * 2e-4 || 1 - Math.abs(c.quaternion.dot(this._camQuat)) > 1e-8;
    if (moved) {
      this._camPos.copy(c.position);
      this._camQuat.copy(c.quaternion);
    }
    return moved;
  }

  /** Bu karede çizim gerekli mi? */
  _needsRender(now) {
    if (this.occluded) return false;
    if (this.live || now < this._activeUntil || this.guideGroup.children.length) return true;
    if (this.fx.some((p) => p.sp.visible)) return true;
    return this.toolGroup.children.some((o) => o.visible);
  }

  _initRenderer() {
    // kalite ayarı (Otomatik / Yüksek / Dengeli / Pil tasarrufu): piksel oranı, gölge, ortam yansıması, ışık sayısı
    this.qualityMode = savedQuality();
    // otomatik kip: ekran kartı sınıfına (ve bu cihazda daha önce oturan basamağa) göre başlar
    const first = this.qualityMode === AUTO ? AUTO_STEPS[autoStart().step] : { q: this.qualityMode, pr: Infinity };
    this.quality = first.q;
    const Q = QUALITY[this.quality];
    // MSAA yalnızca oluştururken seçilebilir: pil tasarrufunda kapalı (değişiklik yeniden başlatınca geçerli)
    const r = new THREE.WebGLRenderer({ antialias: Q.antialias, powerPreference: 'high-performance' });
    r.setPixelRatio(pixelRatioFor(this.quality, window.devicePixelRatio, first.pr));
    r.shadowMap.enabled = Q.shadows;
    r.shadowMap.type = Q.softShadows ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    // statik gölge: yalnızca sahne yapısı değişince (markShadows) ya da sim çalışırken seyrek yenilenir
    r.shadowMap.autoUpdate = false;
    r.shadowMap.needsUpdate = true;
    // ürün renkleri (direnç bantları, kablo ve LED renkleri) solmasın, koyular ezilmesin: stüdyo ton eğrisi
    useStudioTone(r, EXPOSURE);
    r.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(r.domElement);
    this.renderer = r;

    const lr = new CSS2DRenderer();
    lr.domElement.className = 'label-layer';
    this.container.appendChild(lr.domElement);
    this.labelRenderer = lr;

    this._resize = () => {
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      if (!w || !h) return; // sahne gizli (geniş okuma düzeni): son boyutu koru
      r.setSize(w, h);
      lr.setSize(w, h);
      this.post?.setSize(w, h);
      this.invalidate?.();
      if (this.camera) {
        this.camera.aspect = w / Math.max(h, 1);
        this.camera.updateProjectionMatrix();
      }
    };
    new ResizeObserver(this._resize).observe(this.container);
  }

  _initScene() {
    const scene = new THREE.Scene();
    scene.background = makeBackground(false);
    scene.fog = new THREE.Fog(0x1b1f3c, 90, 200); // uzaklıkları _syncFog ayarlar
    this.scene = scene;

    const w = this.container.clientWidth || 800;
    const h = this.container.clientHeight || 600;
    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 500);
    this.camera.position.set(0, 18, 18);
    this._resize();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = Math.PI / 2.05;
    this.controls.minDistance = 2;
    this.controls.maxDistance = 150;

    this.toolGroup = new THREE.Group(); // havya, lehim teli gibi araç modelleri (devreden bağımsız)
    scene.add(this.toolGroup);
    // Stüdyo düzeni: anahtar (önden-soldan, gölge düşürür) + arkadan kenar ışığı + zayıf ortam; yumuşak dolgu
    // ve yansımalar stüdyo ortam haritasından gelir (render-env.js). Şiddetler kademeye göre _applyQuality'de.
    this.hemi = new THREE.HemisphereLight(0xe6ecf5, 0x14173a, 0.85);
    scene.add(this.hemi);
    const rim = new THREE.DirectionalLight(0xdfe7f5, RIM_LIGHT);
    rim.position.set(16, 12, -14);
    scene.add(rim);
    this.rim = rim;
    const sun = new THREE.DirectionalLight(0xfffaf2, KEY_LIGHT);
    sun.position.copy(KEY_DIR).multiplyScalar(36);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    this.sun = sun;
    const sc = sun.shadow.camera;
    sc.left = sc.bottom = -40;
    sc.right = sc.top = 40;
    sc.far = 90;
    scene.add(sun);
    scene.add(sun.target); // gölge kamerası devrenin üstüne taşınır (_fitShadow): hedef de sahne ağacında olmalı

    // Işık havuzu: en parlak ampul / LED'lere atanır (sabit sayı → gölgelendirici yeniden derlenmez)
    this.lightPool = [];
    for (let i = 0; i < LIGHT_POOL; i++) {
      const l = new THREE.PointLight(0xffffff, 0, 7, 1.7);
      scene.add(l);
      this.lightPool.push(l);
    }

    const boardTex = makeTableTexture(false);
    const table = new THREE.Mesh(
      new THREE.BoxGeometry(TABLE_W, 0.4, TABLE_D),
      surfStd({ color: 0xffffff, map: boardTex, roughness: 0.92, metalness: 0.0, surf: 'esd' }),
    );
    table.position.y = -0.2;
    table.geometry.setDrawRange(12, 6); // yalnız üst yüz: yan yüzler saydam kenarda ince bir çizgi gibi görünüyordu
    table.receiveShadow = true;
    // masa kenara doğru saydamlaşır: uzaklaşınca sert bir kenar yerine arka plana karışır
    table.material.transparent = true;
    table.material.alphaMap = makeEdgeFade();
    table.renderOrder = -1;
    scene.add(table);
    this.table = table;
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    this.circuitGroup = new THREE.Group();
    scene.add(this.circuitGroup);
    // rehberli kurulum: hedef parçanın hayaleti ve bağlanacak uç işaretleri
    this.guideGroup = new THREE.Group();
    scene.add(this.guideGroup);

    const pg = new THREE.SphereGeometry(0.07, 8, 6);
    this.particles = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ color: 0x5fd3dc }), MAX_PARTICLES);
    this.particles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particles.count = 0;
    this.particles.frustumCulled = false;
    scene.add(this.particles);

    this.selRing = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 1, 64),
      new THREE.MeshBasicMaterial({ color: 0x6d6af7, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false }),
    );
    this.selRing.rotation.x = -Math.PI / 2;
    this.selRing.visible = false;
    scene.add(this.selRing);
    this.selRings = [this.selRing];
    // Kablo büküm noktası tutamakları
    this.viaGroup = new THREE.Group();
    scene.add(this.viaGroup);
    this.viaGeo = new THREE.SphereGeometry(0.16, 14, 10);
    this.viaMat = surfStd({ color: 0x6d6af7, emissive: 0x0b3a80, roughness: 0.4 });
    this.viaSelMat = surfStd({ color: 0xf97316, emissive: 0xc2410c, roughness: 0.4 });
    this.selectedVia = null;

    // Fare altındaki terminal vurgusu
    this.termHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.17, 0.26, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthTest: false }),
    );
    this.termHalo.rotation.x = -Math.PI / 2;
    this.termHalo.visible = false;
    this.termHalo.renderOrder = 10;
    scene.add(this.termHalo);

    this.previewLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineDashedMaterial({ color: 0x6d6af7, dashSize: 0.3, gapSize: 0.2 }),
    );
    this.previewLine.visible = false;
    scene.add(this.previewLine);

    this._initEffects(scene);
    this.setQuality(this.qualityMode);

    this.probeMarkers = [0xef4444, 0x111827].map((c) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.7, 16), surfStd({ color: c, emissive: c, emissiveIntensity: 0.4 }));
      m.rotation.x = Math.PI;
      m.visible = false;
      scene.add(m);
      return m;
    });
  }

  // ---------------------------------------------------------------- duman / ateş efektleri

  _initEffects(scene) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    this.fx = [];
    for (let i = 0; i < 160; i++) {
      const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 });
      const sp = new THREE.Sprite(m);
      sp.visible = false;
      scene.add(sp);
      this.fx.push({ sp, life: 0, max: 1, vel: new THREE.Vector3(), kind: 'smoke' });
    }
    this.fxNext = 0;
  }

  _emit(pos, kind) {
    const p = this.fx[this.fxNext];
    this.fxNext = (this.fxNext + 1) % this.fx.length;
    p.kind = kind;
    p.life = 0;
    p.max = kind === 'fire' ? 0.6 + Math.random() * 0.4 : kind === 'flux' ? 1 + Math.random() * 0.5 : 1.6 + Math.random();
    const spread = kind === 'flux' ? 0.12 : 0.4;
    p.sp.position.copy(pos).add(_v2.set((Math.random() - 0.5) * spread, 0, (Math.random() - 0.5) * spread));
    p.vel.set((Math.random() - 0.5) * 0.3, kind === 'fire' ? 1.6 : kind === 'flux' ? 0.5 + Math.random() * 0.3 : 0.9 + Math.random() * 0.4, (Math.random() - 0.5) * 0.3);
    p.sp.visible = true;
  }

  /** Dışarıdan parçacık (ör. lehim dumanı) */
  emit(pos, kind = 'smoke') {
    this._emit(pos, kind);
  }

  _updateEffects(dt) {
    if (this.circuit && this.result) {
      for (const c of this.circuit.components) {
        const r = this.result.comp.get(c.id);
        const st = this.states?.get(c.id);
        const obj = this.compObjs.get(c.id);
        if (!obj) continue;
        const heat = r?.heat || 0;
        const fire = st?.fire || 0;
        if (heat < 1.2 && fire <= 0) continue;
        const b = obj.userData.bounds;
        const top = _v1.set((b.min.x + b.max.x) / 2, b.max.y + 0.1, (b.min.z + b.max.z) / 2).applyMatrix4(obj.matrixWorld);
        if (fire > 0) {
          st.fire = Math.max(0, fire - dt * 0.5);
          for (let k = 0; k < 3; k++) this._emit(top, 'fire');
          if (Math.random() < 0.5) this._emit(top, 'smoke');
        } else if (Math.random() < Math.min(1, (heat - 1.1) * 0.6)) this._emit(top, 'smoke');
      }
    }
    for (const p of this.fx) {
      if (!p.sp.visible) continue;
      p.life += dt;
      const k = p.life / p.max;
      if (k >= 1) {
        p.sp.visible = false;
        continue;
      }
      p.sp.position.addScaledVector(p.vel, dt);
      const m = p.sp.material;
      if (p.kind === 'fire') {
        m.color.setHSL(0.08 - k * 0.07, 1, 0.55);
        m.opacity = 0.9 * (1 - k);
        p.sp.scale.setScalar(0.5 + k * 0.4);
      } else if (p.kind === 'flux') {
        m.color.setRGB(0.86, 0.87, 0.92);
        m.opacity = 0.38 * (1 - k);
        p.sp.scale.setScalar(0.12 + k * 0.7);
      } else {
        m.color.setRGB(0.35, 0.35, 0.37);
        m.opacity = 0.45 * (1 - k);
        p.sp.scale.setScalar(0.4 + k * 1.6);
      }
    }
  }

  // ---------------------------------------------------------------- yapı

  setCircuit(circuit, { keepCamera = false } = {}) {
    this.circuit = circuit;
    this.presses?.clear();
    this.latched?.clear();
    this.selected = null;
    this.pendingTerm = null;
    this.clearProbe();
    this.rebuild();
    if (!keepCamera) this.fitView();
  }

  /** Görüntü kalitesi: 'auto' | 'high' | 'balanced' | 'low' */
  setQuality(mode) {
    this.qualityMode = mode === AUTO || QUALITY[mode] ? mode : 'high';
    if (this.qualityMode === AUTO) {
      this.auto = new AutoQuality(autoStart());
      this._autoSaved = this.auto.step;
      setLiveStep(this.auto.step);
      const s = AUTO_STEPS[this.auto.step];
      this._applyQuality(s.q, s.pr);
    } else {
      this.auto = null;
      setLiveStep(null);
      this._applyQuality(this.qualityMode);
    }
  }

  /**
   * Pahalı malzeme özelliklerini kaliteye uydurur. Geçirgenlik (transmission) three.js'te her karede
   * tüm opak sahneyi ikinci kez çizdirir: yüksek kalite dışında yerine düz saydamlık kullanılır.
   * Doku anizotropisi de kademeye çekilir (Yüksek: cihazın en yükseği; eğik bakışta yazı ve kart dokuları net kalır).
   */
  _liteMats(root) {
    const Q = QUALITY[this.quality] || QUALITY.high;
    root.traverse((o) => {
      if (!o.material) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        const ud = m.userData;
        if (m.transmission > 0 || ud.tx != null) {
          if (ud.tx == null) ud.tx = { t: m.transmission, o: m.opacity, tr: m.transparent };
          const want = Q.transmission ? ud.tx.t : 0;
          if (m.transmission !== want) {
            m.transmission = want;
            m.transparent = want ? ud.tx.tr : true;
            m.opacity = want ? ud.tx.o : Math.min(ud.tx.o, 0.82);
            m.needsUpdate = true;
          }
        }
        for (const k of TEX_SLOTS) if (m[k]) this._setAniso(m[k], Q.aniso);
      }
    });
  }

  /**
   * Dokunun anizotropik süzme düzeyi. Doku ekran kartına yüklenmişse yeniden yüklemeden (görüntüyü baştan
   * göndermeden) yalnız süzme parametresi değiştirilir; yüklenmemişse ilk yüklemede uygulanır.
   */
  _setAniso(tex, n) {
    if (tex.anisotropy === n || !tex.isTexture || tex.isCubeTexture) return;
    tex.anisotropy = n;
    const r = this.renderer;
    const p = r.properties.get(tex);
    // three ile aynı koşul: yalnız mip zinciri olan, doğrusal süzülen dokular
    if (!p.__webglTexture || tex.magFilter === THREE.NearestFilter) return;
    if (tex.minFilter !== THREE.LinearMipmapLinearFilter && tex.minFilter !== THREE.NearestMipmapLinearFilter) return;
    if (!r.extensions.has('EXT_texture_filter_anisotropic')) return;
    const gl = r.getContext();
    r.state.bindTexture(gl.TEXTURE_2D, p.__webglTexture);
    gl.texParameterf(gl.TEXTURE_2D, r.extensions.get('EXT_texture_filter_anisotropic').TEXTURE_MAX_ANISOTROPY_EXT, Math.max(1, Math.min(n, r.capabilities.getMaxAnisotropy())));
    p.__currentAnisotropy = n;
  }

  _applyQuality(q, pr = Infinity) {
    const Q = QUALITY[q];
    const prev = QUALITY[this.quality];
    setSurfaceTier(q);
    const first = this._qualityApplied !== true;
    this._qualityApplied = true;
    this.quality = q;
    if (first || prev.transmission !== Q.transmission || prev.aniso !== Q.aniso) {
      this._liteMats(this.circuitGroup);
      this._liteMats(this.toolGroup);
      this._setAniso(this.table.material.map, Q.aniso);
    }
    const r = this.renderer;
    r.setPixelRatio(pixelRatioFor(q, window.devicePixelRatio, pr));
    this.lightPool.forEach((l, i) => (l.visible = i < Q.lights));
    if (r.shadowMap.enabled !== Q.shadows || (Q.shadows && this.sun.shadow.mapSize.x !== Q.shadowSize)) {
      r.shadowMap.enabled = Q.shadows;
      r.shadowMap.type = Q.softShadows ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
      this.sun.shadow.mapSize.set(Q.shadowSize, Q.shadowSize);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
      // gölge ayarı değişince malzemeler yeniden derlenmeli
      this.scene.traverse((o) => {
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => (m.needsUpdate = true));
      });
    }
    this._applyEnv();
    this.hemi.intensity = Q.hemi;
    this._syncHDTable();
    this._syncPost();
    this._resize?.();
    this.markShadows();
  }

  /** Ortam yansıması: stüdyo ışık düzeni (tema başına bir harita; Pil tasarrufunda kapalı) */
  _applyEnv() {
    const Q = QUALITY[this.quality];
    const light = this._theme === 'light';
    if (Q.environment) {
      this.scene.environment = studioEnv(this.renderer, { light });
      this.scene.environmentIntensity = Q.envIntensity * (light ? ENV_LIGHT_THEME : 1);
    } else this.scene.environment = null;
  }

  /** Gölge kamerasını devrenin (ve araçların) sınırlarına oturt: aynı haritayla daha ince gölge */
  _fitShadow() {
    const box = _box.setFromObject(this.circuitGroup);
    if (this.toolGroup.children.length) box.union(_box2.setFromObject(this.toolGroup));
    const { texel } = fitShadow(this.sun, box, { dir: KEY_DIR });
    const sh = this.sun.shadow;
    // sapma doku pikseliyle ölçeklenir: ince dokuda leke (acne) ve kopma (peter-panning) olmasın
    sh.normalBias = texel * 1.6;
    sh.bias = (-texel * 0.5) / (sh.camera.far - sh.camera.near);
  }

  /** Sis: devre her zaman net, masanın uzak kenarı gökyüzüne karışır (sert ufuk çizgisi kalmasın). */
  _syncFog() {
    const cam = this.camera.position;
    const to = this.controls.target;
    const d = cam.distanceTo(to);
    // bakış yönünde masanın bittiği yere uzaklık
    const dx = to.x - cam.x;
    const dz = to.z - cam.z;
    const h = Math.hypot(dx, dz) || 1e-6;
    const tx = dx ? (Math.sign(dx) * (TABLE_W / 2) - cam.x) / (dx / h) : Infinity;
    const tz = dz ? (Math.sign(dz) * (TABLE_D / 2) - cam.z) / (dz / h) : Infinity;
    // sis, kameranın bakış ekseni boyunca derinliğe göre hesaplanır
    const edge = (Math.max(0, Math.min(tx, tz)) * h + cam.y * (cam.y - to.y)) / d;
    const fog = this.scene.fog;
    fog.far = Math.max(d * 1.8, Math.min(edge, 200));
    fog.near = Math.max(d * 1.3, fog.far * 0.5);
  }

  /** Açık / koyu tema: sahne arka planı ve masa tonu. */
  setTheme(theme) {
    const light = theme === 'light';
    if (this._theme === theme) return;
    this._theme = theme;
    this.scene.background?.dispose?.();
    this.scene.background = makeBackground(light);
    this.scene.fog.color.setHex(light ? 0xfafaff : 0x1b1f3c); // ufuktaki gökyüzü rengi: masa kenarı arka plana karışır
    this._applyEnv();
    const tm = this.table.material;
    const fresh = makeTableTexture(light);
    fresh.anisotropy = QUALITY[this.quality].aniso;
    if (tm.userData.proc) {
      // HD doku takılı: prosedürel yedek yenilenir, temanın HD albedosu _syncHDTable'da gelir
      tm.userData.proc.map?.dispose();
      tm.userData.proc.map = fresh;
    } else {
      const old = tm.map;
      tm.map = fresh;
      tm.needsUpdate = true;
      old?.dispose();
    }
    this._syncHDTable();
    this.invalidate();
  }

  /**
   * Masa tablası: içerik paketinde HD doku varsa yalnız Yüksek kademede (masaüstü) takılır; tema başına ayrı albedo
   * (aynı nokta ızgarası), ortak normal/pürüz. Kademe düşünce prosedürel dokuya dönülür ve HD kopyalar atılır.
   */
  _syncHDTable() {
    if (!this.table) return;
    const theme = this._theme === 'light' ? 'light' : 'dark';
    const key = this.quality === 'high' && hdAllowed('high') ? theme : null;
    if (this._hdTableKey === key) return;
    this._hdTableKey = key;
    const seq = (this._hdTableSeq = (this._hdTableSeq || 0) + 1);
    const m = this.table.material;
    if (!key) {
      const prev = m.userData.hd;
      if (prev) {
        restoreProcedural(m);
        disposeHDSet(prev, 'bench');
        this.invalidate();
      }
      return;
    }
    hdTexture('bench', `table_${key}`, { owner: 'bench' }).then((set) => {
      if (!set) return;
      if (seq !== this._hdTableSeq) return disposeHDSet(set, 'bench');
      // masa birimi 5,08 mm (0,1 inç): doku bir tekrarda tile_m metre
      const ru = (TABLE_W * 0.00508) / set.tile_m;
      const rv = (TABLE_D * 0.00508) / set.tile_m;
      for (const k of ['map', 'normalMap', 'roughnessMap']) set[k]?.repeat.set(ru, rv);
      const prev = m.userData.hd;
      applyHD(m, set, { normal: 0.6, rough: 1, aoMap: false });
      if (prev) disposeHDSet(prev, 'bench');
      this.invalidate();
    });
  }

  /** Bir kare çizer: Yüksek kademede son işlemeyle (temas gölgesi + ışıma), diğerlerinde doğrudan */
  _renderFrame() {
    this._syncFog();
    if (this.post) this.post.render(this.scene, this.camera);
    else this.renderer.render(this.scene, this.camera);
  }

  /**
   * Son işleme yalnız Yüksek kademede kurulur. Otomatik kipte kare hızı düşerse önce temas gölgesi, sonra ışıma
   * kapanır (yetmezse kademe iner); elle seçilen Yüksek'te hiçbir şey kapanmaz.
   */
  _syncPost() {
    const want = this.quality === 'high';
    const guard = this.qualityMode === AUTO ? 'fx' : false;
    if (this.post && (!want || this._postGuard !== guard)) {
      this.post.dispose();
      this.post = null;
    }
    if (want && !this.post && !this._postLoading) {
      // son işleme kodu yalnız gerektiğinde yüklenir (Dengeli / Pil tasarrufunda hiç inmez)
      this._postLoading = true;
      import('./ui/world-post.js')
        .then(({ makePost }) => {
          this._postLoading = false;
          if (this.quality !== 'high' || this.post) return;
          this._postGuard = this.qualityMode === AUTO ? 'fx' : false;
          // sahne birimi 5,08 mm: parça–tahta temasında birkaç milimetrelik gölge
          this.post = makePost(this.renderer, this.scene, this.camera, { enabled: true, tone: 'studio', grade: false, guard: this._postGuard, ao: { radius: 0.45, thickness: 1.2, intensity: 0.85, samples: 6, denoise: { samples: 6, rings: 1, radius: 5 } }, bloom: { strength: 0.22, threshold: 1.3, scale: 0.5 } });
          this._resize?.();
        })
        .catch(() => {
          this._postLoading = false;
        });
    }
  }

  /** Görünümün PNG ekran görüntüsü (data URL). */
  screenshot() {
    this._syncWireEnds();
    if (this.renderer.shadowMap.needsUpdate && this.renderer.shadowMap.enabled) this._fitShadow();
    this._renderFrame();
    return this.renderer.domElement.toDataURL('image/png');
  }

  rebuild() {
    this.markShadows();
    for (const lbl of this.labels.values()) lbl.element.remove();
    this.circuitGroup.traverse((o) => {
      if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose?.();
    });
    this.circuitGroup.clear();
    this.compObjs.clear();
    this.wireObjs.clear();
    this._endsDirty = true;
    this.labels.clear();
    if (!this.circuit) return;
    for (const c of this.circuit.components) this._addCompObj(c);
    this._laneKey = null;
    for (const w of this.circuit.wires) this._addWireObj(w);
    this._lanesDrawn = this._lanesVer;
    this._rebuildConductors();
    this._updateSelectionVisual();
    this._placeEndLabels(null);
    this._syncEndLabels();
  }

  _addCompObj(c) {
    const obj = buildModel(c);
    this._liteMats(obj);
    this._place(obj, c);
    this.circuitGroup.add(obj);
    this.compObjs.set(c.id, obj);
    const def = getPart(c.type);
    obj.updateMatrixWorld(true);
    const b = modelBounds(obj);
    obj.userData.bounds = b;
    if (c.type !== 'junction' && c.type !== 'note' && !def.breadboard) {
      const el = document.createElement('div');
      el.className = 'comp-label';
      const lbl = new CSS2DObject(el);
      const top = def.labelY ?? Math.max(1.0, b.max.y + 0.35);
      lbl.position.set((b.min.x + b.max.x) / 2, top, (b.min.z + b.max.z) / 2);
      lbl.center.set(0.5, 1);
      obj.add(lbl);
      lbl.visible = this.showLabels;
      this.labels.set(c.id, lbl);
      this._updateLabel(c);
    }
  }

  _place(obj, c) {
    this.markShadows();
    obj.position.set(c.pos.x, this.circuit.elev.get(c.id) || 0, c.pos.z);
    obj.rotation.y = (c.rot * Math.PI) / 2;
  }

  terminalPoint(id, t) {
    const c = this.circuit.getComponent(id);
    const p = this.circuit.terminalPos(c, t);
    return new THREE.Vector3(p.x, this.circuit.terminalY(c, t), p.z);
  }

  /** Kablonun yerdeki temel güzergâhı (xz): uç → köşeler/ara noktalar → uç; eksenlere paralel parçalar */
  _wireRoute(w) {
    const a = this.terminalPoint(w.a.id, w.a.t);
    const b = this.terminalPoint(w.b.id, w.b.t);
    const raw = [{ x: a.x, z: a.z }];
    let prev = raw[0];
    for (const v of [...(w.via || []), b]) {
      if (Math.abs(prev.x - v.x) > 1e-3 && Math.abs(prev.z - v.z) > 1e-3) raw.push({ x: v.x, z: prev.z });
      raw.push({ x: v.x, z: v.z });
      prev = v;
    }
    const pts = [raw[0]];
    for (const q of raw.slice(1)) {
      const l = pts[pts.length - 1];
      if (Math.abs(q.x - l.x) > 1e-3 || Math.abs(q.z - l.z) > 1e-3) pts.push(q);
    }
    return { a, b, pts };
  }

  /**
   * Kablo şeritleri: aynı çizgide üst üste binecek kablolara farklı şerit (yana kaydırma + yükseklik) verir,
   * böylece yan yana pinlere giden kablolar ayrı görünür. Sonuç kablo listesine göre önbelleğe alınır.
   */
  _wireLanes() {
    const wires = this.circuit?.wires || [];
    const routes = new Map(wires.map((w) => [w.id, this._wireRoute(w)]));
    const key = wires.map((w) => `${w.id}:${routes.get(w.id).pts.map((p) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`).join(';')}`).join('|');
    if (key === this._laneKey) return this._lanes;
    const segs = (pts) => {
      const out = [];
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i - 1];
        const q = pts[i];
        if (Math.abs(p.z - q.z) < 1e-3) out.push({ ax: 'x', c: p.z, lo: Math.min(p.x, q.x), hi: Math.max(p.x, q.x) });
        else out.push({ ax: 'z', c: p.x, lo: Math.min(p.z, q.z), hi: Math.max(p.z, q.z) });
      }
      return out;
    };
    const clash = (A, B) => A.some((s) => B.some((t) => s.ax === t.ax && Math.abs(s.c - t.c) < 0.22 && Math.min(s.hi, t.hi) - Math.max(s.lo, t.lo) > 0.05));
    const done = [];
    const lanes = new Map();
    for (const w of wires) {
      const S = segs(routes.get(w.id).pts);
      const used = new Set(done.filter((d) => clash(S, d.S)).map((d) => d.lane));
      let lane = 0;
      while (used.has(lane)) lane++;
      lanes.set(w.id, lane);
      done.push({ S, lane });
    }
    this._laneKey = key;
    this._lanes = lanes;
    this._lanesVer = (this._lanesVer || 0) + 1;
    return lanes;
  }

  /** Kablonun yatay kısmının yüksekliği: pinlerin üstü + kablonun yükseklik ayarı (w.h) + şerit payı */
  _wireLift(w, a, b, lane = this._wireLanes().get(w.id) || 0) {
    const h = Number.isFinite(w.h) ? Math.max(0.3, Math.min(4, w.h)) : 0.34;
    return Math.max(a.y, b.y) + h + Math.min(lane, 8) * 0.07;
  }

  /** Kablonun 3B uzunluğu (sahne birimi; 1 birim = 5,08 mm) */
  wireLength(id) {
    const w = this.circuit?.getWire(id);
    if (!w) return 0;
    const p = this._wirePoints(w);
    let L = 0;
    for (let i = 1; i < p.length; i++) L += p[i].distanceTo(p[i - 1]);
    return L;
  }

  _wirePoints(w) {
    const { a, b, pts } = this._wireRoute(w);
    const lane = this._wireLanes().get(w.id) || 0;
    const o = lane ? Math.ceil(lane / 2) * 0.16 * (lane % 2 ? 1 : -1) : 0;
    const lift = this._wireLift(w, a, b, lane);
    const V = (x, z) => new THREE.Vector3(x, lift, z);
    const raw = [a, V(a.x, a.z)];
    if (pts.length > 1) {
      const n = pts.length - 1;
      const xRun = (i) => Math.abs(pts[i].z - pts[i + 1].z) < 1e-3; // i → i+1 x yönünde mi
      // şerit kaydırması: ilk parçaya dik küçük bir sapma, ara köşeler (o, o) kayar, sonda geri döner
      raw.push(xRun(0) ? V(a.x, a.z + o) : V(a.x + o, a.z));
      for (let i = 1; i < n; i++) raw.push(V(pts[i].x + o, pts[i].z + o));
      raw.push(xRun(n - 1) ? V(b.x, b.z + o) : V(b.x + o, b.z));
    }
    raw.push(V(b.x, b.z), b);
    const out = [raw[0]];
    for (let i = 1; i < raw.length; i++) if (raw[i].distanceTo(out[out.length - 1]) > 1e-3) out.push(raw[i]);
    if (out.length === 1) out.push(b.clone().add(new THREE.Vector3(0.001, 0, 0)));
    return out;
  }

  wireColor(w) {
    return w.color ?? WIRE_COLORS[parseInt(w.id.slice(1), 10) % 8];
  }

  _addWireObj(w) {
    // PVC yalıtım: hafif parlak (clearcoat); uçlarda soyulmuş bakır/kalaylı tel
    const mesh = new THREE.Mesh(wireGeometry(this._wirePoints(w)), this._wireMat(this.wireColor(w), false));
    mesh.castShadow = true;
    mesh.userData.wireId = w.id;
    this.circuitGroup.add(mesh);
    this.wireObjs.set(w.id, mesh);
    this._wireEnds(mesh, w);
  }

  /**
   * Kablo malzemesi renk (ve seçim) başına paylaşılır: her kabloya ayrı fizik tabanlı malzeme yerine birkaç tane.
   * PVC yalıtım: hafif parlak (clearcoat).
   */
  _wireMat(hex, sel) {
    this._wireMats ??= new Map();
    const key = `${hex}|${sel ? 1 : 0}`;
    let m = this._wireMats.get(key);
    if (!m) {
      m = surfPhys({ color: hex, roughness: 0.42, metalness: 0, clearcoat: 0.45, clearcoatRoughness: 0.35, surf: 'pvc' });
      if (sel) {
        m.emissive.setHex(0x6d6af7);
        m.emissiveIntensity = 0.6;
      }
      this._wireMats.set(key, m);
    }
    return m;
  }

  _setWireMat(mesh, mat) {
    if (mesh.material === mat) return false;
    mesh.material = mat;
    this._endsDirty = true; // başlıklar kablo rengini örnek rengi olarak taşır
    return true;
  }

  /**
   * Kablo uçları: pine geçen metal uç + kablo renginde konektör başlığı (hangi pine gittiği renginden okunur).
   * Başlık kablonun çocuğu (seçilebilir); metal uç ve pin halkası tüm kablolar için tek bir örneklenmiş mesh'te çizilir.
   */
  _wireEnds(mesh, w) {
    if (!this._sleeveGeo) {
      this._sleeveGeo = new THREE.BoxGeometry(0.17, 0.26, 0.17);
      this._sleeveGeo.userData.shared = true;
    }
    mesh.userData.ends = [];
    for (const end of [w.a, w.b]) mesh.userData.ends.push(this.terminalPoint(end.id, end.t));
    this._endsDirty = true;
  }

  /** Tüm kabloların metal uçlarını ve pin halkalarını iki örneklenmiş mesh'e yazar (2 çizim çağrısı). */
  _syncWireEnds() {
    if (!this._endsDirty) return;
    this._endsDirty = false;
    const n = this.wireObjs.size * 2;
    if (!this._tips || this._tips.instanceMatrix.count < n) {
      const cap = Math.max(64, n * 2);
      for (const o of [this._tips, this._rings, this._sleeves]) if (o) (this.scene.remove(o), o.dispose());
      const tipGeo = (this._tipGeo ??= new THREE.CylinderGeometry(0.035, 0.035, 0.16, 8));
      const ringGeo = (this._ringGeo ??= new THREE.TorusGeometry(0.13, 0.022, 4, 12));
      this._tips = new THREE.InstancedMesh(tipGeo, surfStd({ color: 0xd3d5d8, metalness: 1, roughness: 0.28, surf: 'tin' }), cap);
      this._rings = new THREE.InstancedMesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }), cap);
      this._rings.renderOrder = 2;
      // kablo renginde konektör başlıkları: renk örnek başına (instanceColor), tek çizim çağrısı
      if (!this._sleeveGeo) {
        this._sleeveGeo = new THREE.BoxGeometry(0.17, 0.26, 0.17);
        this._sleeveGeo.userData.shared = true;
      }
      this._sleeves = new THREE.InstancedMesh(this._sleeveGeo, surfPhys({ color: 0xffffff, roughness: 0.42, metalness: 0, clearcoat: 0.45, clearcoatRoughness: 0.35, surf: 'pvc' }), cap);
      this._sleeves.castShadow = true;
      this._sleeves.setColorAt(0, new THREE.Color());
      for (const o of [this._tips, this._rings, this._sleeves]) {
        o.frustumCulled = false;
        this.scene.add(o);
      }
    }
    const m = new THREE.Matrix4();
    const rx = new THREE.Matrix4().makeRotationX(Math.PI / 2);
    let i = 0;
    for (const mesh of this.wireObjs.values()) {
      for (const p of mesh.userData.ends || []) {
        this._tips.setMatrixAt(i, m.makeTranslation(p.x, p.y + 0.04, p.z));
        this._rings.setMatrixAt(i, m.copy(rx).setPosition(p.x, p.y + 0.012, p.z));
        this._sleeves.setMatrixAt(i, m.makeTranslation(p.x, p.y + 0.21, p.z));
        this._sleeves.setColorAt(i, mesh.material.color);
        i++;
      }
    }
    this._tips.count = this._rings.count = this._sleeves.count = i;
    this._tips.instanceMatrix.needsUpdate = this._rings.instanceMatrix.needsUpdate = this._sleeves.instanceMatrix.needsUpdate = true;
    if (this._sleeves.instanceColor) this._sleeves.instanceColor.needsUpdate = true;
  }

  _refreshWire(w) {
    const mesh = this.wireObjs.get(w.id);
    if (!mesh) return;
    this.markShadows();
    mesh.geometry.dispose();
    mesh.geometry = wireGeometry(this._wirePoints(w));
    this._wireEnds(mesh, w);
    // şeritler değiştiyse (başka kablolar da kaydı) hepsini yeniden çiz
    if (this._lanesVer !== this._lanesDrawn && !this._lanesBusy) {
      this._lanesBusy = true;
      this._lanesDrawn = this._lanesVer;
      for (const x of this.circuit.wires) if (x.id !== w.id) this._refreshWire(x);
      this._lanesBusy = false;
    }
    if (this._endLblWire === w.id) this._placeEndLabels(w.id);
    if (this.selected?.kind === 'wire' && this.selected.id === w.id && !this._lanesBusy) this._updateViaHandles();
  }

  /** Kablo uç etiketleri: üzerine gelinen ya da seçili kablonun iki ucundaki pin adları */
  _placeEndLabels(id) {
    if (!this._endLbls) {
      this._endLbls = [0, 1].map(() => {
        const el = document.createElement('div');
        el.className = 'wire-end-lbl';
        const o = new CSS2DObject(el);
        o.visible = false;
        this.scene.add(o);
        return o;
      });
    }
    const w = id ? this.circuit?.getWire(id) : null;
    this._endLblWire = w ? w.id : null;
    [w?.a, w?.b].forEach((end, i) => {
      const L = this._endLbls[i];
      if (!end) {
        L.visible = false;
        L.element.style.display = 'none';
        return;
      }
      const p = this.terminalPoint(end.id, end.t);
      L.position.set(p.x, p.y + 1.05, p.z);
      const txt = this.termName(end);
      if (L.element.textContent !== txt) L.element.textContent = txt;
      L.element.style.borderColor = `#${new THREE.Color(this.wireColor(w)).getHexString()}`;
      L.element.style.display = '';
      L.visible = true;
    });
  }

  _syncEndLabels(hoverId = null) {
    const sel = this.selected?.kind === 'wire' ? this.selected.id : null;
    const id = hoverId || sel;
    if (id !== this._endLblWire) this._placeEndLabels(id);
  }

  _rebuildConductors() {
    const old = new Map(this.conductors.map((k) => [k.kind + k.id, k.travel]));
    const list = [];
    for (const w of this.circuit.wires) list.push({ kind: 'wire', id: w.id, path: new Polyline(this._wirePoints(w)), travel: 0 });
    for (const c of this.circuit.components) {
      const def = getPart(c.type);
      if (def.breadboard || def.board || localTerminals(c).length !== 2) continue;
      const a = this.terminalPoint(c.id, 0);
      const b = this.terminalPoint(c.id, 1);
      a.y += 0.05;
      b.y += 0.05;
      list.push({ kind: 'comp', id: c.id, path: new Polyline([a, b]), travel: 0 });
    }
    for (const k of list) k.travel = old.get(k.kind + k.id) || 0;
    this.conductors = list;
  }

  /** Konum/yükseklik değişikliklerini yansıtır (tüm parçalar). */
  refreshPositions() {
    for (const c of this.circuit.components) {
      const obj = this.compObjs.get(c.id);
      if (obj) this._place(obj, c);
    }
    for (const w of this.circuit.wires) this._refreshWire(w);
    this._rebuildConductors();
    this._updateSelectionVisual();
  }

  refreshComponent(id) {
    const c = this.circuit.getComponent(id);
    const obj = this.compObjs.get(id);
    if (!c || !obj) return;
    this._place(obj, c);
    for (const w of this.circuit.wiresOf(id)) this._refreshWire(w);
    this._rebuildConductors();
    this._updateSelectionVisual();
  }

  /** Parçanın modelini yeniden oluşturur (ör. LED rengi, breadboard boyutu değişti). */
  /** Parçanın zemindeki kapladığı alan (dünya xz dikdörtgeni) ya da null */
  footprint(id) {
    const o = this.compObjs.get(id);
    const b = o?.userData.bounds;
    if (!o || !b || b.isEmpty()) return null;
    o.updateMatrixWorld(true);
    const v = new THREE.Vector3();
    const r = { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity };
    for (const x of [b.min.x, b.max.x])
      for (const z of [b.min.z, b.max.z]) {
        v.set(x, 0, z).applyMatrix4(o.matrixWorld);
        r.x0 = Math.min(r.x0, v.x);
        r.x1 = Math.max(r.x1, v.x);
        r.z0 = Math.min(r.z0, v.z);
        r.z1 = Math.max(r.z1, v.z);
      }
    return r;
  }

  rebuildComponent(id) {
    const old = this.compObjs.get(id);
    const c = this.circuit.getComponent(id);
    if (!old || !c) return;
    const lbl = this.labels.get(id);
    if (lbl) lbl.element.remove();
    this.labels.delete(id);
    this.circuitGroup.remove(old);
    old.traverse((o) => {
      if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose?.();
    });
    this.compObjs.delete(id);
    this.markShadows();
    this._addCompObj(c);
    for (const w of this.circuit.wiresOf(id)) this._refreshWire(w);
    this._rebuildConductors();
  }

  setResult(result, states) {
    if (result === this.result && states === this.states) return;
    this.invalidate();
    this.result = result;
    this.states = states;
    if (!result) return;
    let maxI = 0;
    for (const r of result.comp.values()) if (Math.abs(r.I) < 50) maxI = Math.max(maxI, Math.abs(r.I));
    for (const I of result.wire.values()) if (Math.abs(I) < 50) maxI = Math.max(maxI, Math.abs(I));
    this.maxCurrent = maxI;
  }

  /** Etiketleri ve kablo renklerini günceller (saniyede birkaç kez yeterli). */
  refreshLabels() {
    if (!this.circuit) return;
    for (const c of this.circuit.components) this._updateLabel(c);
    this._updateWireColors();
    this._updateProbeReading();
  }

  _updateLabel(c) {
    const lbl = this.labels.get(c.id);
    if (!lbl) return;
    const r = this.result?.comp.get(c.id);
    const def = getPart(c.type);
    let extra = '';
    if (r && !def.board && c.type !== 'switch' && c.type !== 'button' && c.type !== 'ground' && c.type !== 'note') extra = `<span class="lbl-live">${fmt(Math.abs(def.source ? r.output ?? 0 : r.I), 'A')}</span>`;
    if (def.board) {
      const st = this.states?.get(c.id);
      extra = st?.error ? '<span class="lbl-bad">HATA</span>' : c.props.running ? '<span class="lbl-ok">● çalışıyor</span>' : '<span class="lbl-live">durdu</span>';
    }
    if (c.props.burned) extra = '<span class="lbl-bad">YANDI</span>';
    if (c.props.blown) extra = `<span class="lbl-bad">${c.type === 'fuse' ? 'ATTI' : 'PATLADI'}</span>`;
    const hz = this.hazards?.get(c.id);
    const badge = hz === 'danger' ? '<span class="lbl-haz danger" title="Güvenlik: tehlike">⛔</span>' : hz === 'warn' ? '<span class="lbl-haz warn" title="Güvenlik: dikkat">⚠</span>' : '';
    const html = `${badge}<b>${escHtml(c.label)}</b> ${escHtml(componentValueText(c))} ${extra}`;
    if (lbl.element.innerHTML !== html) lbl.element.innerHTML = html;
    lbl.element.classList.toggle('selected', this.selectedIds().includes(c.id));
    lbl.element.classList.toggle('haz-danger', hz === 'danger');
  }

  _updateWireColors() {
    const res = this.result;
    let vmax = 1e-9;
    if (res) for (const v of res.nodeV.values()) vmax = Math.max(vmax, Math.abs(v));
    for (const w of this.circuit.wires) {
      const mesh = this.wireObjs.get(w.id);
      if (!mesh) continue;
      const sel = this.selected?.kind === 'wire' && this.selected.id === w.id;
      let hex = this.wireColor(w);
      if (this.voltageColors && res) {
        const v = res.nodeV.get(termKey(w.a.id, w.a.t)) ?? 0;
        // 32 kademe: paylaşılan malzeme sayısı sınırlı kalır, renk farkı gözle ayırt edilmez
        hex = voltageColor(Math.round(Math.max(0, Math.min(1, v / vmax)) * 32) / 32).getHex();
      }
      if (this._setWireMat(mesh, this._wireMat(hex, sel))) this.invalidate();
    }
  }

  setLabelsVisible(v) {
    this.showLabels = v;
    for (const l of this.labels.values()) l.visible = v;
  }

  setVoltageColors(v) {
    this.voltageColors = v;
    this._updateWireColors();
  }

  setFlowVisible(v) {
    this.showFlow = v;
  }

  /** Kamerayı hedefe doğru yaklaştır (f < 1) ya da uzaklaştır (f > 1) */
  zoomBy(f) {
    const c = this.camera.position;
    const t = this.controls.target;
    const d = c.distanceTo(t);
    const nd = Math.max(this.controls.minDistance, Math.min(this.controls.maxDistance, d * f));
    c.sub(t).setLength(nd).add(t);
    this.controls.update();
  }

  /**
   * Kamerayı hedef çevresinde hazır bir yöne çevir (görünüm küpü).
   * dir: 'top' | 'front' | 'back' | 'left' | 'right' | 'iso'
   */
  snapView(dir) {
    this._stopOrbit();
    const t = this.controls.target;
    const d = this.camera.position.distanceTo(t);
    const el = { top: 89.5, iso: 50 }[dir] ?? 18; // ufuktan yükseklik açısı (°)
    const az = { front: 0, top: 0, iso: 0, right: 90, back: 180, left: -90 }[dir] ?? 0; // +z (ön) etrafında
    const e = (el * Math.PI) / 180;
    const a = (az * Math.PI) / 180;
    this.camera.position.set(t.x + d * Math.cos(e) * Math.sin(a), t.y + d * Math.sin(e), t.z + d * Math.cos(e) * Math.cos(a));
    this.controls.update();
  }

  /** Kameranın hedefe göre açıları (°): az (0 = önden, + = sağdan), el (ufuktan yükseklik) */
  viewAngles() {
    const v = this.camera.position.clone().sub(this.controls.target);
    const r = v.length() || 1;
    return { az: (Math.atan2(v.x, v.z) * 180) / Math.PI, el: (Math.asin(Math.max(-1, Math.min(1, v.y / r))) * 180) / Math.PI };
  }

  /** Seçili parçaya odaklan (yoksa görünümü sığdır) */
  focusSelected() {
    this._stopOrbit();
    const ids = this.selectedIds();
    if (!ids.length) return this.fitView();
    const box = new THREE.Box3();
    for (const id of ids) {
      const o = this.compObjs.get(id);
      if (o) box.expandByObject(o);
    }
    if (box.isEmpty()) return this.fitView();
    const center = box.getCenter(new THREE.Vector3());
    const size = Math.max(4, box.getSize(new THREE.Vector3()).length());
    const dir = this.camera.position.clone().sub(this.controls.target).normalize();
    this.controls.target.copy(center);
    this.camera.position.copy(center).addScaledVector(dir, size * 1.6);
    this.controls.update();
  }

  fitView() {
    this._stopOrbit();
    if (!this.circuit || this.circuit.components.length === 0) return;
    const box = new THREE.Box3();
    for (const obj of this.compObjs.values()) box.expandByObject(obj);
    box.expandByScalar(0.6);
    const center = box.getCenter(new THREE.Vector3());
    center.y = 0;
    const size = box.getSize(new THREE.Vector3());
    // dar ekran (telefon): devre genişliğe tam sığsın; üstteki araç çubuğu ve alttaki düğme için pay bırakılır
    if (this.camera.aspect < 0.9) {
      const dir = new THREE.Vector3(0, 0.78, 0.66).normalize();
      const { target } = frameBox(this.camera, { L: Math.max(size.x, 5), W: Math.max(size.z, 5), H: Math.max(box.max.y, 0.5) }, dir, { left: -0.93, right: 0.93, top: 0.7, bottom: -0.76 });
      target.addScaledVector(dir, -target.y / dir.y); // yörünge merkezi masada kalsın (bakış değişmez)
      this.controls.target.copy(target).add(center);
      this.camera.position.add(center);
      this.controls.update();
      return;
    }
    // eğik bakışta derinlik ekranda kısalır: z boyutu daha az ağırlıkla
    const span = Math.max(size.x / Math.max(this.camera.aspect, 0.6), size.z * 1.05, 7);
    // 1,15: perspektifte öndeki iri parçalar ve etiketler kenara taşmasın
    const dist = (span / (2 * Math.tan((this.camera.fov * Math.PI) / 360))) * 1.15;
    this.controls.target.copy(center);
    this.camera.position.set(center.x, dist * 0.78, center.z + dist * 0.66);
    this.controls.update();
  }

  // ---------------------------------------------------------------- seçim & modlar

  setMode(mode) {
    if (this.soldering && mode !== 'solder') this._endSolder();
    this.mode = mode;
    this.pendingTerm = null;
    this.wireDrag = null;
    this.previewLine.visible = false;
    if (mode !== 'probe') this.clearProbe();
    this.renderer.domElement.dataset.mode = mode;
    this._updateViaHandles();
  }

  select(sel) {
    if (sel?.kind === 'multi') {
      const ids = [...new Set(sel.ids)].filter((id) => this.circuit?.getComponent(id));
      sel = ids.length === 0 ? null : ids.length === 1 ? { kind: 'comp', id: ids[0] } : { kind: 'multi', ids };
    }
    if (sel?.kind !== 'wire' || sel.id !== this.selected?.id) this.selectedVia = null;
    this.selected = sel;
    this._updateSelectionVisual();
    this._syncEndLabels();
    this.cb.onSelect?.(sel);
  }

  /** Sahnedeki bütün parçaları seçer */
  selectAll() {
    this.select({ kind: 'multi', ids: (this.circuit?.components ?? []).map((c) => c.id) });
  }

  /** Seçili parça kimlikleri (tekli ya da çoklu seçim). */
  selectedIds() {
    const s = this.selected;
    if (s?.kind === 'comp') return [s.id];
    if (s?.kind === 'multi') return s.ids;
    return [];
  }

  _updateSelectionVisual() {
    const ids = this.selectedIds();
    ids.forEach((id, i) => {
      const obj = this.compObjs.get(id);
      if (!this.selRings[i]) {
        const r = this.selRing.clone();
        this.selRings.push(r);
        this.scene.add(r);
      }
      const ring = this.selRings[i];
      if (!obj) {
        ring.visible = false;
        return;
      }
      const b = obj.userData.bounds;
      const local = b.getCenter(new THREE.Vector3());
      obj.updateMatrixWorld(true);
      const world = local.clone().applyMatrix4(obj.matrixWorld);
      const size = b.getSize(new THREE.Vector3());
      const r = Math.max(0.45, Math.hypot(size.x, size.z) / 2 + 0.3);
      ring.visible = true;
      ring.position.set(world.x, obj.position.y + 0.03, world.z);
      ring.scale.setScalar(r);
    });
    for (let i = ids.length; i < this.selRings.length; i++) this.selRings[i].visible = false;
    this._updateViaHandles();
    if (this.circuit) {
      for (const c of this.circuit.components) this._updateLabel(c);
      this._updateWireColors();
    }
  }

  _updateViaHandles() {
    const s = this.selected;
    const w = s?.kind === 'wire' ? this.circuit?.getWire(s.id) : null;
    // uç tutamakları: sürükleyip başka bir pine/deliğe bırakınca kablo oraya bağlanır
    if (!this.endGroup) {
      this.endGroup = new THREE.Group();
      this.scene.add(this.endGroup);
      const geo = new THREE.SphereGeometry(0.17, 16, 12);
      const mat = surfStd({ color: 0x22c55e, emissive: 0x0f5132, roughness: 0.35, transparent: true, opacity: 0.92, depthTest: false });
      for (const end of ['a', 'b']) {
        const m = new THREE.Mesh(geo, mat);
        m.userData.wireEnd = end;
        m.renderOrder = 5;
        this.endGroup.add(m);
      }
    }
    for (const m of this.endGroup.children) {
      const end = w && !(this.drag?.end && this.drag.end === m.userData.wireEnd) ? w[m.userData.wireEnd] : null;
      m.visible = !!end && this.mode === 'select';
      if (!m.visible) continue;
      const p = this.terminalPoint(end.id, end.t);
      m.position.set(p.x, p.y + 0.5, p.z);
    }
    const vias = w?.via || [];
    while (this.viaGroup.children.length < vias.length) {
      const m = new THREE.Mesh(this.viaGeo, this.viaMat);
      this.viaGroup.add(m);
    }
    this.viaGroup.children.forEach((m, i) => {
      m.visible = i < vias.length;
      if (!m.visible) return;
      const a = this.terminalPoint(w.a.id, w.a.t);
      const b = this.terminalPoint(w.b.id, w.b.t);
      m.position.set(vias[i].x, this._wireLift(w, a, b), vias[i].z);
      m.material = this.selectedVia === i ? this.viaSelMat : this.viaMat;
      m.userData.viaIndex = i;
    });
  }

  /** Kabloya, tıklanan noktaya en yakın bacağa büküm noktası ekler. */
  addVia(wireId, point) {
    const w = this.circuit.getWire(wireId);
    if (!w) return;
    const a = this.circuit.terminalPos(this.circuit.getComponent(w.a.id), w.a.t);
    const b = this.circuit.terminalPos(this.circuit.getComponent(w.b.id), w.b.t);
    const stops = [a, ...(w.via || []), b];
    const segD = (p, q, r) => {
      const dx = q.x - p.x;
      const dz = q.z - p.z;
      const L = dx * dx + dz * dz;
      const t = L ? clamp(((r.x - p.x) * dx + (r.z - p.z) * dz) / L, 0, 1) : 0;
      return Math.hypot(p.x + t * dx - r.x, p.z + t * dz - r.z);
    };
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i + 1 < stops.length; i++) {
      const corner = { x: stops[i + 1].x, z: stops[i].z };
      const d = Math.min(segD(stops[i], corner, point), segD(corner, stops[i + 1], point));
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    const v = { x: snap(point.x), z: snap(point.z) };
    w.via = [...(w.via || [])];
    w.via.splice(best, 0, v);
    this._refreshWire(w);
    this._rebuildConductors();
    this.selectedVia = best;
    this.select({ kind: 'wire', id: w.id });
    this.selectedVia = best;
    this._updateViaHandles();
  }

  /** Seçili büküm noktasını siler; silindiyse true. */
  removeSelectedVia() {
    const s = this.selected;
    const w = s?.kind === 'wire' ? this.circuit.getWire(s.id) : null;
    if (!w || this.selectedVia == null || !w.via?.[this.selectedVia]) return false;
    w.via.splice(this.selectedVia, 1);
    if (!w.via.length) delete w.via;
    this.selectedVia = null;
    this._refreshWire(w);
    this._rebuildConductors();
    this._updateViaHandles();
    return true;
  }

  clearProbe() {
    this.probe = [];
    for (const m of this.probeMarkers) m.visible = false;
    this.cb.onProbe?.(null);
  }

  _updateProbeReading() {
    if (this.probe.length !== 2 || !this.result) {
      if (this.probe.length === 1) this.cb.onProbe?.({ stage: 1 });
      return;
    }
    const nv = this.result.nodeV;
    const [a, b] = this.probe;
    const va = nv.get(a.key);
    const vb = nv.get(b.key);
    this.cb.onProbe?.({ stage: 2, a, b, V: va == null || vb == null ? null : va - vb });
  }

  // ---------------------------------------------------------------- etkileşim

  _initInteraction() {
    const el = this.renderer.domElement;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.drag = null;
    // dokunmatik: ikinci parmak gelince parça sürükleme bırakılır, kamera (iki parmakla yakınlaştır/kaydır) devralır.
    // Yakalama aşamasında çalışır ki OrbitControls ikinci parmağı görmeden önce yeniden etkinleşsin.
    this.touchIds = new Set();
    // basılı butonlar: işaretçi (parmak / fare) → parça. Birden çok parmak aynı anda ayrı butonları basılı tutabilir.
    this.presses = new Map();
    this.latched = new Set(); // çift tıkla basılı kilitlenen butonlar (fareyle iki butona birden basmak için)
    el.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType !== 'touch') return;
        this.touchIds.add(e.pointerId);
        // havya basılıyken ikinci parmak: lehim teli ver
        if (this.touchIds.size > 1 && this.soldering) {
          this.feedTouch = e.pointerId;
          this.cb.onSolderFeed?.(true);
          e.stopImmediatePropagation();
          return;
        }
        if (this.touchIds.size > 1) {
          // bir buton basılıyken ikinci parmak başka bir butona geldiyse o da basılır (kamera hareketi başlamaz)
          if (this.presses.size && this.circuit && this.mode !== 'solder') {
            this._setPointer(e);
            const hit = this._pick();
            if (hit?.kind === 'comp' && this._pressable(hit.id)) {
              this._press(e.pointerId, hit.id);
              e.stopImmediatePropagation();
              return;
            }
          }
          this._releaseForGesture();
        }
      },
      true,
    );
    const touchEnd = (e) => {
      if (e.pointerType !== 'touch') return;
      this.touchIds.delete(e.pointerId);
      if (e.pointerId === this.feedTouch) {
        this.feedTouch = null;
        this.cb.onSolderFeed?.(false);
      }
      if (!this.touchIds.size) {
        this.cb.onHover?.(null);
        this.termHalo.visible = false;
      }
    };
    el.addEventListener('pointerup', touchEnd);
    el.addEventListener('pointercancel', touchEnd);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    this._initContextMenu(el);
    el.addEventListener('pointerdown', (e) => this._onDown(e));
    el.addEventListener('pointermove', (e) => this._onMove(e));
    el.addEventListener('pointerup', (e) => this._onUp(e));
    el.addEventListener('pointercancel', (e) => this._onUp(e));
    el.addEventListener('pointerleave', () => {
      this.cb.onHover?.(null);
      this.termHalo.visible = false;
    });
    el.addEventListener('dblclick', (e) => {
      if (this.mode !== 'select' || !this.circuit) return;
      this._setPointer(e);
      const hit = this._pick();
      if (hit?.kind !== 'wire') return;
      this.cb.onBeforeEdit?.();
      this.addVia(hit.id, hit.point);
      this.cb.onEdited?.();
    });
    this.boxEl = document.createElement('div');
    this.boxEl.className = 'select-box';
    this.boxEl.hidden = true;
    this.container.appendChild(this.boxEl);
    el.addEventListener('dragover', (e) => e.preventDefault());
    el.addEventListener('drop', (e) => {
      e.preventDefault();
      const type = e.dataTransfer?.getData('text/x-part');
      if (!type) return;
      this._setPointer(e);
      const gp = this._groundPoint();
      if (gp) this.cb.onDropPart?.(type, { x: snap(gp.x), z: snap(gp.z) });
    });
  }

  _setPointer(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
  }

  /** Işın altındaki nesne: {kind:'comp', id, term?, point} | {kind:'wire', id, point}. */
  _pick(skipWire = null) {
    const hits = this.raycaster.intersectObjects(this.circuitGroup.children, true);
    for (const h of hits) {
      const o = h.object;
      if (o.isCSS2DObject) continue;
      if (skipWire && o.userData.wireId === skipWire) continue;
      if (o.userData.wireId) return { kind: 'wire', id: o.userData.wireId, point: h.point };
      if (o.userData.compId) {
        let term = null;
        if (o.name === 'terminal') term = o.userData.terminal;
        else if (o.name === 'holes' && h.instanceId != null) term = h.instanceId;
        else if (o.name === 'joint') term = o.userData.hole;
        // alet/kaynak uçları: bağlantı direği, onu tutan prob ucu ya da timsah da "uç" sayılır (yakalaması kolay olsun)
        else if (h.point.y < 2.2) term = this._stationTerm(o.userData.compId, h.point);
        return { kind: 'comp', id: o.userData.compId, term, point: h.point };
      }
    }
    return null;
  }

  /** Işının y = h düzlemiyle kesişimi (kart yüzeyi) */
  _planePoint(h) {
    const p = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -h), p) ? p : null;
  }

  _groundPoint() {
    const p = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.groundPlane, p) ? p : null;
  }

  /**
   * Etiketli (direkli) uçlardan tıklanan noktaya en yakın olanı; yoksa null.
   * Direğin kendisi yatayda 0,45 birim içinde sayılır. Direği tutan prob/timsah öne (aletten uzağa) doğru yatık
   * durduğu için yukarı çıktıkça izin verilen uzaklık artar; aletin arkadaki gövdesi (yerel −z) hiç sayılmaz.
   */
  _stationTerm(compId, point) {
    const c = this.circuit.getComponent(compId);
    if (!c) return null;
    const a = (c.rot * Math.PI) / 2;
    const fx = Math.round(Math.sin(a)); // parçanın yerel +z (ön) yönü, dünya ekseninde
    const fz = Math.round(Math.cos(a));
    const reach = 0.45 + 1.05 * Math.max(0, point.y - (this.circuit.elev?.get(compId) || 0) - 0.4);
    let best = null;
    let bd = reach ** 2;
    this.circuit.terminalsOf(c).forEach((p, t) => {
      if (!p.tag) return;
      const dx = point.x - p.x;
      const dz = point.z - p.z;
      if (dx * fx + dz * fz < -0.25) return;
      const d = dx * dx + dz * dz;
      if (d < bd) {
        bd = d;
        best = t;
      }
    });
    return best;
  }

  _nearestTerm(compId, point) {
    const c = this.circuit.getComponent(compId);
    const terms = this.circuit.terminalsOf(c);
    let best = 0;
    let bd = Infinity;
    terms.forEach((p, t) => {
      const d = (p.x - point.x) ** 2 + (p.z - point.z) ** 2;
      if (d < bd) {
        bd = d;
        best = t;
      }
    });
    return best;
  }

  /** Parmak için tolerans: ekranda dokunulan noktaya en yakın uç (r piksel içinde), yoksa null. */
  _touchTerm(e, r = 24) {
    if (!this.circuit) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const v = new THREE.Vector3();
    let best = null;
    let bd = r * r;
    for (const c of this.circuit.components) {
      this.circuit.terminalsOf(c).forEach((_, t) => {
        v.copy(this.terminalPoint(c.id, t)).project(this.camera);
        if (v.z > 1) return;
        const dx = rect.left + ((v.x + 1) / 2) * rect.width - e.clientX;
        const dy = rect.top + ((1 - v.y) / 2) * rect.height - e.clientY;
        const d = dx * dx + dy * dy;
        if (d < bd) {
          bd = d;
          best = { id: c.id, t };
        }
      });
    }
    return best;
  }

  _termFromHit(hit) {
    if (!hit) return null;
    if (hit.kind === 'comp') {
      const def = getPart(this.circuit.getComponent(hit.id).type);
      // breadboard gövdesine/kart gövdesine tıklama: en yakın delik/pin
      return { id: hit.id, t: hit.term ?? this._nearestTerm(hit.id, hit.point), exact: hit.term != null || !def.breadboard };
    }
    if (hit.kind === 'wire') {
      const w = this.circuit.getWire(hit.id);
      const d = (end) => {
        const p = this.circuit.terminalPos(this.circuit.getComponent(end.id), end.t);
        return (p.x - hit.point.x) ** 2 + (p.z - hit.point.z) ** 2;
      };
      return { ...(d(w.a) <= d(w.b) ? w.a : w.b) };
    }
    return null;
  }

  // ---------------------------------------------------------------- sağ tık / uzun basma menüsü
  /** Sağ tık (sürüklemeden) ya da parmakla ~0,5 sn basılı tutma → cb.onContextMenu({ hit, x, y }) */
  _initContextMenu(el) {
    let rdown = null;
    let lp = null;
    const clearLP = () => {
      if (lp) clearTimeout(lp.timer);
      lp = null;
    };
    const fire = (x, y) => {
      if (!this.circuit) return;
      const rect = el.getBoundingClientRect();
      this.pointer.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hit = this._pick();
      this.cb.onContextMenu?.({ hit, x, y });
    };
    el.addEventListener('pointerdown', (e) => {
      if (this.mode === 'solder') return;
      if (e.button === 2) rdown = { x: e.clientX, y: e.clientY };
      if (e.pointerType === 'touch' && e.isPrimary && (this.mode === 'select' || this.mode === 'area')) {
        clearLP();
        lp = { x: e.clientX, y: e.clientY, id: e.pointerId };
        lp.timer = setTimeout(() => {
          const p = lp;
          lp = null;
          if (!p || this.touchIds?.size > 1 || this.drag?.moved || this.box?.x1 != null) return;
          // simülasyon çalışırken butonu basılı tutmak butonun işidir: menü açılmaz, buton bırakılmaz
          if (this.presses.size && this.live) return;
          // basılı tutma bir tıklama sayılmasın: süren sürükleme / kutu / basma iptal
          this._releaseAll();
          this.drag = null;
          if (this.box) this.boxEl.hidden = true;
          this.box = null;
          this.downInfo = null;
          this.controls.enabled = true;
          // tuval dokunmayı yakalamış kalır: parmak kalkınca pointerup tuvale gelir (OrbitControls ve dokunma kaydı temizlenir)
          if (!el.hasPointerCapture?.(p.id)) this.touchIds?.delete(p.id);
          if (this.prefs?.haptics !== false) navigator.vibrate?.(15);
          fire(p.x, p.y);
        }, 520);
      }
    });
    el.addEventListener('pointermove', (e) => {
      if (lp && e.pointerId === lp.id && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 8) clearLP();
    });
    const up = (e) => {
      if (lp && e.pointerId === lp.id) clearLP();
      if (e.button === 2 && rdown && this.mode !== 'solder') {
        const still = Math.hypot(e.clientX - rdown.x, e.clientY - rdown.y) < 6;
        rdown = null;
        if (still && e.type === 'pointerup') fire(e.clientX, e.clientY);
      }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  // ---------------------------------------------------------------- havya kipi
  _solderDown(e) {
    if (e.pointerType === 'touch' && this.touchIds.size > 1) return;
    if (e.button === 2) {
      this.cb.onSolderFeed?.(true);
      return;
    }
    if (e.button !== 0) return;
    this._setPointer(e);
    const hit = this._pick();
    if (!this.cb.onSolderDown?.(hit, this._planePoint(0.22))) return;
    this.soldering = true;
    this.solderPointer = e.pointerId;
    this.controls.enabled = false;
    this.renderer.domElement.setPointerCapture(e.pointerId);
  }

  _endSolder() {
    this.soldering = false;
    this.solderPointer = null;
    this.controls.enabled = true;
    this.cb.onSolderUp?.();
  }

  /** Lehimlenebilir karta yakın plan ve eğik bakış */
  focusBoard(id, { left = 0, right = 0 } = {}) {
    this._stopOrbit();
    const o = this.compObjs.get(id);
    if (!o) return;
    const box = new THREE.Box3().expandByObject(o);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const W = this.renderer.domElement.clientWidth || 800;
    const free = Math.max(0.35, (W - left - right) / W); // kartların kapatmadığı genişlik oranı
    const aspect = Math.max(this.camera.aspect * free, 0.5);
    const span = Math.max(size.x / aspect, size.z * 1.1, 4);
    const dist = (span / (2 * Math.tan((this.camera.fov * Math.PI) / 360))) * 1.18;
    // görünür genişlik (dünya birimi) → serbest alanın ortasına kaydır
    const visW = 2 * dist * Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect;
    const shift = ((left - right) / 2 / W) * visW;
    const tgt = center.clone();
    tgt.x -= shift;
    this.controls.target.copy(tgt);
    this.camera.position.set(tgt.x, tgt.y + dist * 0.8, tgt.z + dist * 0.6);
    this.controls.update();
  }

  /** Parça basılı tutulabilen bir buton mu? */
  _pressable(id) {
    const c = this.circuit?.getComponent(id);
    if (!c) return false;
    const def = getPart(c.type);
    return c.type === 'button' || (!!def.pressable && !def.toggleKey);
  }

  _press(pointerId, id) {
    this.presses.set(pointerId, id);
    this.controls.enabled = false;
    this.cb.onPress?.(id, true);
  }

  _release(pointerId) {
    const id = this.presses.get(pointerId);
    if (id == null) return;
    this.presses.delete(pointerId);
    // aynı butonu başka bir parmak da tutuyorsa ya da kilitliyse basılı kalır
    if (![...this.presses.values()].includes(id) && !this.latched.has(id)) this.cb.onPress?.(id, false);
  }

  _releaseAll() {
    for (const pid of [...this.presses.keys()]) this._release(pid);
  }

  /** Geriye dönük: basılı (ilk) butonun kimliği */
  get pressing() {
    return this.presses.size ? this.presses.values().next().value : null;
  }

  /** Çok parmaklı harekete geçerken süren tek parmak işlemini bitirir */
  /** Kablo aracında uçtan başlayan basışın bitişi (bkz. _onDown). */
  _endWireDrag(e) {
    const wd = this.wireDrag;
    const down = this.downInfo;
    this.wireDrag = null;
    this.downInfo = null;
    this.controls.enabled = true;
    const same = (p, q) => p && q && p.id === q.id && p.t === q.t;
    const cancel = () => {
      if (wd.hadPending) return;
      this.pendingTerm = null;
      this.previewLine.visible = false;
    };
    if (e.type === 'pointercancel' || !this.circuit) return cancel();
    const moved = down ? Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 : false;
    let end = null;
    if (moved) {
      this._setPointer(e);
      const hit = this._pick();
      end = (hit ? this._termFromHit(hit) : null) || (e.pointerType === 'touch' ? this._touchTerm(e) : null);
      if (end) end = { id: end.id, t: end.t };
    }
    const connect = (a, b) => {
      this.pendingTerm = { id: b.id, t: b.t };
      this.previewLine.visible = false;
      this.termHalo.visible = false;
      this.cb.onConnect?.(a, b);
      this.cb.onStatus?.('Kablo eklendi. Devam etmek için sonraki ucu seçin ya da Esc.');
    };
    // sürükleyerek çekildi: basılan uçtan bırakılan uca
    if (moved && end && !same(end, wd.start)) return connect(wd.start, end);
    this.previewLine.visible = false;
    // boşlukta bırakılan sürükleme: kablo yok, önceki durum korunur
    if (moved && !end) {
      if (!wd.hadPending) this.cb.onStatus?.(`Başlangıç: ${this.termName(wd.start)}. Şimdi ikinci ucu seçin (iptal: Esc).`);
      return;
    }
    // dokunma (ya da aynı uçta bırakılan küçük kayma)
    if (!wd.hadPending) {
      this.cb.onStatus?.(`Başlangıç: ${this.termName(wd.start)}. Şimdi ikinci ucu seçin (iptal: Esc).`);
      return;
    }
    if (same(wd.start, this.pendingTerm)) return;
    connect(this.pendingTerm, wd.start);
  }

  _releaseForGesture() {
    this.pressDrag = null;
    if (this.wireDrag) {
      if (!this.wireDrag.hadPending) {
        this.pendingTerm = null;
        this.previewLine.visible = false;
      }
      this.wireDrag = null;
    }
    this._releaseAll();
    const drag = this.drag;
    this.drag = null;
    if (drag?.via != null && drag.moved) {
      this._rebuildConductors();
      this.cb.onEdited?.();
    } else if (drag?.moved) this.cb.onMoved?.(drag.id, !drag.group);
    if (this.box) {
      this.box = null;
      this.boxEl.hidden = true;
    }
    this.downInfo = null;
    this.controls.enabled = true;
  }

  _onDown(e) {
    if (this.mode === 'solder' && this.circuit) return this._solderDown(e);
    if (e.button !== 0 || !this.circuit) return;
    if (e.pointerType === 'touch' && this.touchIds.size > 1) return;
    this._setPointer(e);
    const hit = this._pick();
    this.downInfo = { x: e.clientX, y: e.clientY, hit, shift: e.shiftKey };
    // alan seçimi aracı: fareyle ya da parmakla sürükleyerek kutu çiz (parçaların üstünden başlasa da)
    if (this.mode === 'area') {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.box = { x0: e.clientX - rect.left, y0: e.clientY - rect.top, rect, add: e.shiftKey || e.ctrlKey || e.metaKey, area: true };
      this.controls.enabled = false;
      this.renderer.domElement.setPointerCapture(e.pointerId);
      return;
    }
    // kablo aracı: bir uca (pin/delik) basılınca kamera kilitlenir; parmak/fare sürüklenip başka uçta bırakılırsa kablo çekilir,
    // yerinde bırakılırsa eskisi gibi "dokun-dokun" çalışır. Boşluktan başlayan hareket kamerayı döndürmeye devam eder.
    if (this.mode === 'wire') {
      const term = (hit ? this._termFromHit(hit) : null) || (e.pointerType === 'touch' ? this._touchTerm(e) : null);
      if (!term) return;
      this.wireDrag = { pointerId: e.pointerId, start: { id: term.id, t: term.t }, hadPending: !!this.pendingTerm };
      if (!this.pendingTerm) this.pendingTerm = { id: term.id, t: term.t };
      this.controls.enabled = false;
      this._stopOrbit();
      this.renderer.domElement.setPointerCapture?.(e.pointerId);
      return;
    }
    if (this.mode !== 'select') return;
    // büküm tutamağı
    if (this.viaGroup.children.some((m) => m.visible)) {
      const vh = this.raycaster.intersectObjects(this.viaGroup.children.filter((m) => m.visible), false)[0];
      if (vh) {
        this.selectedVia = vh.object.userData.viaIndex;
        this._updateViaHandles();
        this.drag = { via: this.selectedVia, wireId: this.selected.id, moved: false };
        this.controls.enabled = false;
        this.renderer.domElement.setPointerCapture(e.pointerId);
        return;
      }
    }
    // seçili kablonun uç tutamağı: kabloyu başka pine taşı
    if (this.endGroup?.children.some((m) => m.visible)) {
      const eh = this.raycaster.intersectObjects(this.endGroup.children.filter((m) => m.visible), false)[0];
      if (eh) {
        this.drag = { end: eh.object.userData.wireEnd, wireId: this.selected.id, moved: false, term: null };
        this.controls.enabled = false;
        this.renderer.domElement.setPointerCapture(e.pointerId);
        return;
      }
    }
    // seçili kablonun gövdesi: sürükleyince güzergâh (yatay kısım) taşınır
    if (hit?.kind === 'wire' && this.selected?.kind === 'wire' && this.selected.id === hit.id) {
      const w = this.circuit.getWire(hit.id);
      const gp = this._groundPoint();
      if (w && gp) {
        this.drag = { body: true, wireId: w.id, moved: false, gx: gp.x, gz: gp.z, via: null, base: w.via ? w.via.map((p) => ({ ...p })) : null };
        this.controls.enabled = false;
        this.renderer.domElement.setPointerCapture(e.pointerId);
        return;
      }
    }
    if (!hit && e.shiftKey) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.box = { x0: e.clientX - rect.left, y0: e.clientY - rect.top, rect, add: true };
      this.controls.enabled = false;
      this.renderer.domElement.setPointerCapture(e.pointerId);
      return;
    }
    if (hit?.kind !== 'comp') return;
    const c = this.circuit.getComponent(hit.id);
    // simülasyon dururken buton sıradan bir parça gibi seçilir / taşınır
    if (this.live && this._pressable(c.id)) {
      // fareyle çift tık: buton basılı kilitlenir (ikinci butona basabilmek için); tek tık kilidi çözer
      const now = performance.now();
      const dbl = e.pointerType !== 'touch' && this._lastPress?.id === c.id && now - this._lastPress.t < 320;
      this._lastPress = { id: c.id, t: dbl ? 0 : now };
      if (dbl) this.latched.add(c.id);
      else this.latched.delete(c.id);
      this._press(e.pointerId, c.id);
      // basılıyken belirgin sürükleme: basma bırakılır, parça taşınır (bkz. _onMove)
      this.pressDrag = { pointerId: e.pointerId, id: c.id, x: e.clientX, y: e.clientY, shift: e.shiftKey, touch: e.pointerType === 'touch' };
      return;
    }
    this._startCompDrag(e, c);
  }

  /** Parça sürüklemesini başlatır (seçili çoklu parçalar ve breadboard üstündekiler birlikte). */
  _startCompDrag(e, c) {
    const gp = this._groundPoint();
    if (gp) {
      this.drag = { id: c.id, offX: c.pos.x - gp.x, offZ: c.pos.z - gp.z, moved: false };
      const sel = this.selectedIds();
      const base = sel.length > 1 && sel.includes(c.id) && !e.shiftKey ? sel : [c.id];
      // breadboard / delikli kart taşınırken üstüne takılı parçalar da onunla gelir
      const ids = this.prefs?.carryRiders === false ? base : this._withRiders(base);
      if (ids.length > 1) {
        const set = new Set(ids);
        this.drag.group = ids.map((id) => {
          const k = this.circuit.getComponent(id);
          return { c: k, x: k.pos.x, z: k.pos.z };
        });
        this.drag.vias = this.circuit.wires
          .filter((w) => w.via?.length && set.has(w.a.id) && set.has(w.b.id))
          .map((w) => ({ w, pts: w.via.map((p) => ({ ...p })) }));
        this.drag.start = { x: c.pos.x, z: c.pos.z };
      }
      this.controls.enabled = false;
      this.renderer.domElement.setPointerCapture(e.pointerId);
    }
  }

  _onMove(e) {
    if (!this.circuit) return;
    this._setPointer(e);
    const pd = this.pressDrag;
    if (pd && e.pointerId === pd.pointerId && this.presses.size === 1 && !this.latched.has(pd.id)) {
      if (Math.hypot(e.clientX - pd.x, e.clientY - pd.y) > (pd.touch ? 16 : 8)) {
        this.pressDrag = null;
        this._release(e.pointerId);
        const c = this.circuit.getComponent(pd.id);
        if (c) {
          this.downInfo = { x: pd.x, y: pd.y, hit: { kind: 'comp', id: c.id }, shift: pd.shift };
          this._startCompDrag(e, c);
        } else this.controls.enabled = true;
      }
    }
    if (this.mode === 'solder') {
      if (e.pointerId === this.feedTouch) return;
      const hit = this._pick();
      this.cb.onSolderMove?.(hit, this._planePoint(0.22), !!this.soldering);
      this.termHalo.visible = false;
      return;
    }
    if (this.box) {
      const b = this.box;
      const x1 = e.clientX - b.rect.left;
      const y1 = e.clientY - b.rect.top;
      Object.assign(this.boxEl.style, {
        left: `${Math.min(b.x0, x1)}px`,
        top: `${Math.min(b.y0, y1)}px`,
        width: `${Math.abs(x1 - b.x0)}px`,
        height: `${Math.abs(y1 - b.y0)}px`,
      });
      this.boxEl.hidden = false;
      b.x1 = x1;
      b.y1 = y1;
      return;
    }
    if (this.drag?.end) {
      const d = this.drag;
      const w = this.circuit.getWire(d.wireId);
      if (!w) return;
      const fixed = w[d.end === 'a' ? 'b' : 'a'];
      const t = this._termFromHit(this._pick(w.id));
      const ok = t && !(t.id === fixed.id && t.t === fixed.t) && this.circuit.getComponent(t.id)?.type !== undefined;
      d.term = ok ? { id: t.id, t: t.t } : null;
      d.moved = true;
      const a = this.terminalPoint(fixed.id, fixed.t);
      const gp = d.term ? this.terminalPoint(d.term.id, d.term.t) : this._planePoint(0.3) || this._groundPoint();
      if (gp) {
        const pos = this.previewLine.geometry.attributes.position;
        pos.setXYZ(0, a.x, a.y + 0.3, a.z);
        pos.setXYZ(1, gp.x, gp.y + 0.3, gp.z);
        pos.needsUpdate = true;
        this.previewLine.geometry.computeBoundingSphere();
        this.previewLine.computeLineDistances();
        this.previewLine.visible = true;
      }
      if (d.term) {
        const p = this.terminalPoint(d.term.id, d.term.t);
        this.termHalo.position.set(p.x, p.y + 0.02, p.z);
        this.termHalo.visible = true;
      } else this.termHalo.visible = false;
      this._updateViaHandles();
      this.cb.onStatus?.(d.term ? `Bırak: kablo ucu → ${this.termName(d.term)}` : 'Kablo ucunu bir pine ya da breadboard deliğine sürükle (iptal: Esc).');
      return;
    }
    if (this.drag?.body) {
      const d = this.drag;
      const w = this.circuit.getWire(d.wireId);
      const gp = this._groundPoint();
      if (!w || !gp) return;
      if (!d.moved && Math.hypot(e.clientX - this.downInfo.x, e.clientY - this.downInfo.y) < 5) return;
      const dx = snap(gp.x - d.gx);
      const dz = snap(gp.z - d.gz);
      if (d.moved && dx === d.dx && dz === d.dz) return;
      if (!d.moved) this.cb.onBeforeEdit?.();
      d.moved = true;
      d.dx = dx;
      d.dz = dz;
      if (d.base) w.via = d.base.map((p) => ({ x: p.x + dx, z: p.z + dz }));
      else {
        // büküm yoksa: iki uçtan kalkıp kaydırılmış bir yoldan giden iki büküm noktası
        const A = this.circuit.terminalPos(this.circuit.getComponent(w.a.id), w.a.t);
        const B = this.circuit.terminalPos(this.circuit.getComponent(w.b.id), w.b.t);
        w.via = dx || dz ? [{ x: snap(A.x) + dx, z: snap(A.z) + dz }, { x: snap(B.x) + dx, z: snap(B.z) + dz }] : undefined;
        if (!w.via) delete w.via;
      }
      this._refreshWire(w);
      this._updateViaHandles();
      return;
    }
    if (this.drag?.via != null) {
      const gp = this._groundPoint();
      const w = this.circuit.getWire(this.drag.wireId);
      if (!gp || !w?.via?.[this.drag.via]) return;
      const nx = snap(gp.x);
      const nz = snap(gp.z);
      const v = w.via[this.drag.via];
      if (nx === v.x && nz === v.z) return;
      if (!this.drag.moved) this.cb.onBeforeEdit?.();
      this.drag.moved = true;
      w.via[this.drag.via] = { x: nx, z: nz };
      this._refreshWire(w);
      this._updateViaHandles();
      return;
    }
    if (this.drag?.group) {
      const gp = this._groundPoint();
      if (!gp) return;
      const dist = Math.hypot(e.clientX - this.downInfo.x, e.clientY - this.downInfo.y);
      if (!this.drag.moved && dist < 5) return;
      const dx = snap(gp.x + this.drag.offX) - this.drag.start.x;
      const dz = snap(gp.z + this.drag.offZ) - this.drag.start.z;
      const lead = this.circuit.getComponent(this.drag.id);
      if (lead.pos.x === this.drag.start.x + dx && lead.pos.z === this.drag.start.z + dz) return;
      if (!this.drag.moved) this.cb.onDragStart?.(lead.id);
      this.drag.moved = true;
      for (const g of this.drag.group) {
        g.c.pos.x = g.x + dx;
        g.c.pos.z = g.z + dz;
      }
      for (const v of this.drag.vias) v.w.via = v.pts.map((p) => ({ x: p.x + dx, z: p.z + dz }));
      this.cb.onDragMove?.(null);
      this.refreshPositions();
      this.cb.onHover?.(null);
      return;
    }
    if (this.drag) {
      const gp = this._groundPoint();
      if (!gp) return;
      const c = this.circuit.getComponent(this.drag.id);
      let nx = clamp(snap(gp.x + this.drag.offX), -TABLE_W / 2 + 1, TABLE_W / 2 - 1);
      let nz = clamp(snap(gp.z + this.drag.offZ), -TABLE_D / 2 + 1, TABLE_D / 2 - 1);
      const dist = Math.hypot(e.clientX - this.downInfo.x, e.clientY - this.downInfo.y);
      if (!this.drag.moved && dist < 5) return;
      // lehimli parça sökülmeden taşınamaz
      if (!this.drag.moved && this.cb.canDrag && !this.cb.canDrag(c.id)) {
        this.drag = null;
        this.controls.enabled = true;
        return;
      }
      ;[nx, nz] = this._seatOnBoard(c, nx, nz);
      if (nx !== c.pos.x || nz !== c.pos.z) {
        if (!this.drag.moved) this.cb.onDragStart?.(c.id);
        c.pos.x = nx;
        c.pos.z = nz;
        this.drag.moved = true;
        this.cb.onDragMove?.(c.id);
        this.refreshComponent(c.id);
      }
      this.cb.onHover?.(null);
      return;
    }
    const hit = this._pick();
    // terminal vurgusu
    const term = hit && (hit.term != null || this.mode !== 'select') ? this._termFromHit(hit) : null;
    if (term && (this.mode !== 'select' || hit.term != null)) {
      const p = this.terminalPoint(term.id, term.t);
      this.termHalo.position.set(p.x, p.y + 0.02, p.z);
      this.termHalo.visible = true;
    } else this.termHalo.visible = false;

    if (this.mode === 'wire' && this.pendingTerm) {
      const a = this.terminalPoint(this.pendingTerm.id, this.pendingTerm.t);
      const gp = term ? this.terminalPoint(term.id, term.t) : hit?.point || this._groundPoint();
      if (gp) {
        const pos = this.previewLine.geometry.attributes.position;
        pos.setXYZ(0, a.x, a.y + 0.05, a.z);
        pos.setXYZ(1, gp.x, gp.y + 0.05, gp.z);
        pos.needsUpdate = true;
        this.previewLine.geometry.computeBoundingSphere();
        this.previewLine.computeLineDistances();
        this.previewLine.visible = true;
      }
    }
    this.renderer.domElement.style.cursor = hit ? 'pointer' : '';
    this._syncEndLabels(hit?.kind === 'wire' ? hit.id : null);
    this.cb.onHover?.(hit ? { ...hit, term: term?.t ?? hit.term, termId: term?.id, clientX: e.clientX, clientY: e.clientY } : null);
  }

  _onUp(e) {
    if (this.mode === 'solder') {
      if (e.button === 2) this.cb.onSolderFeed?.(false);
      else if (this.soldering && e.pointerId === this.solderPointer) this._endSolder();
      return;
    }
    if (this.pressDrag?.pointerId === e.pointerId) this.pressDrag = null;
    if (this.presses.size) {
      // yalnız kalkan parmağın butonu bırakılır; diğerleri basılı kalır
      const id = this.presses.get(e.pointerId);
      if (id == null && e.pointerType === 'touch') return;
      if (id != null) this._release(e.pointerId);
      else this._releaseAll();
      if (!this.presses.size) {
        this.controls.enabled = true;
        this.downInfo = null;
      }
      return;
    }
    if (this.box) {
      const b = this.box;
      const down = this.downInfo;
      this.box = null;
      this.boxEl.hidden = true;
      this.controls.enabled = true;
      this.downInfo = null;
      if (e.type === 'pointercancel') return;
      // dokunma / tıklama (sürüklemeden): alan aracında parçayı seçime ekle/çıkar, boşlukta seçimi temizle
      if (b.x1 == null || Math.hypot(b.x1 - b.x0, b.y1 - b.y0) < 6) {
        if (!b.area) return;
        const hit = down?.hit;
        if (hit?.kind === 'comp') {
          const ids = this.selectedIds();
          return this.select({ kind: 'multi', ids: ids.includes(hit.id) ? ids.filter((i) => i !== hit.id) : [...ids, hit.id] });
        }
        return this.select(null);
      }
      const [xa, xb] = [Math.min(b.x0, b.x1), Math.max(b.x0, b.x1)];
      const [ya, yb] = [Math.min(b.y0, b.y1), Math.max(b.y0, b.y1)];
      const ids = [];
      for (const c of this.circuit.components) {
        const obj = this.compObjs.get(c.id);
        if (!obj) continue;
        const p = new THREE.Vector3(c.pos.x, obj.position.y + 0.2, c.pos.z).project(this.camera);
        const sx = ((p.x + 1) / 2) * b.rect.width;
        const sy = ((1 - p.y) / 2) * b.rect.height;
        if (sx >= xa && sx <= xb && sy >= ya && sy <= yb) ids.push(c.id);
      }
      this.select({ kind: 'multi', ids: [...(b.add ? this.selectedIds() : []), ...ids] });
      return;
    }
    if (this.wireDrag) {
      if (e.pointerId !== this.wireDrag.pointerId) return;
      return this._endWireDrag(e);
    }
    if (!this.circuit || !this.downInfo) return;
    const moved = Math.hypot(e.clientX - this.downInfo.x, e.clientY - this.downInfo.y) > 5;
    const hit = this.downInfo.hit;
    const shift = this.downInfo.shift;
    const drag = this.drag;
    this.drag = null;
    this.controls.enabled = true;
    this.downInfo = null;
    if (drag?.end) {
      this.previewLine.visible = false;
      this.termHalo.visible = false;
      const w = this.circuit.getWire(drag.wireId);
      if (w && drag.term && e.type !== 'pointercancel') {
        const other = w[drag.end === 'a' ? 'b' : 'a'];
        const same = (p, q) => p.id === q.id && p.t === q.t;
        const dup = this.circuit.wires.some((x) => x !== w && ((same(x.a, other) && same(x.b, drag.term)) || (same(x.b, other) && same(x.a, drag.term))));
        if (dup) this.cb.onStatus?.('Bu iki nokta arasında zaten bir kablo var.');
        else if (!same(w[drag.end], drag.term)) {
          this.cb.onBeforeEdit?.();
          w[drag.end] = { id: drag.term.id, t: drag.term.t };
          this._refreshWire(w);
          this._rebuildConductors();
          this.cb.onEdited?.();
          this.cb.onStatus?.(`Kablo: ${this.termName(w.a)} ↔ ${this.termName(w.b)}`);
        }
      }
      this._updateViaHandles();
      this._syncEndLabels();
      return;
    }
    if (drag?.body) {
      if (drag.moved) {
        this._rebuildConductors();
        this.cb.onEdited?.();
      }
      return;
    }
    if (drag?.via != null) {
      if (drag.moved) {
        this._rebuildConductors();
        this.cb.onEdited?.();
      }
      return;
    }
    if (drag?.moved) {
      this.cb.onMoved?.(drag.id, !drag.group);
      return;
    }
    if (moved || e.type === 'pointercancel') return;

    if (this.mode === 'select') {
      if (!hit) return this.select(null);
      if (shift && hit.kind === 'comp') {
        const ids = this.selectedIds();
        return this.select({ kind: 'multi', ids: ids.includes(hit.id) ? ids.filter((i) => i !== hit.id) : [...ids, hit.id] });
      }
      if (hit.kind === 'comp' && this.selected?.kind === 'multi' && this.selected.ids.includes(hit.id)) return this.select({ kind: 'comp', id: hit.id });
      if (hit.kind === 'comp') {
        const c = this.circuit.getComponent(hit.id);
        const already = this.selected?.kind === 'comp' && this.selected.id === hit.id;
        this.select({ kind: 'comp', id: hit.id });
        if ((c.type === 'switch' || getPart(c.type).toggleKey) && already) this.cb.onToggleSwitch?.(c.id);
      } else this.select({ kind: 'wire', id: hit.id });
    } else if (this.mode === 'wire') {
      let term = this._termFromHit(hit);
      if (!hit) {
        const gp = this._groundPoint();
        if (gp && this.pendingTerm) {
          const j = this.cb.onCreateJunction?.({ x: snap(gp.x), z: snap(gp.z) });
          if (j) term = { id: j.id, t: 0 };
        } else {
          this.pendingTerm = null;
          this.previewLine.visible = false;
          return;
        }
      }
      if (!term) return;
      if (!this.pendingTerm) {
        this.pendingTerm = { id: term.id, t: term.t };
        this.cb.onStatus?.(`Başlangıç: ${this.termName(term)}. Şimdi ikinci ucu seçin (iptal: Esc).`);
      } else {
        const a = this.pendingTerm;
        this.pendingTerm = { id: term.id, t: term.t };
        this.previewLine.visible = false;
        this.cb.onConnect?.(a, { id: term.id, t: term.t });
        this.cb.onStatus?.('Kablo eklendi. Devam etmek için sonraki ucu seçin ya da Esc.');
      }
    } else if (this.mode === 'probe') {
      const term = this._termFromHit(hit);
      if (!term) return;
      const key = termKey(term.id, term.t);
      const pos = this.terminalPoint(term.id, term.t);
      if (this.probe.length >= 2) this.probe = [];
      this.probe.push({ key, pos, name: this.termName(term) });
      this.probeMarkers.forEach((m, i) => {
        const p = this.probe[i];
        m.visible = !!p;
        if (p) m.position.set(p.pos.x, p.pos.y + 0.55, p.pos.z);
      });
      this._updateProbeReading();
    }
  }

  termName(term) {
    const c = this.circuit.getComponent(term.id);
    if (!c) return '?';
    const def = getPart(c.type);
    if (c.type === 'junction') return c.label;
    const n = this.circuit.terminalName(c, term.t);
    if (def.breadboard) return `${c.label} ${n}`;
    return localTerminals(c).length > 1 ? `${c.label} ${n}` : c.label;
  }

  cancel() {
    this.pendingTerm = null;
    this.previewLine.visible = false;
    if (this.mode === 'probe') this.clearProbe();
  }

  // ---------------------------------------------------------------- animasyon

  /**
   * Rehber işaretleri. g = null | { part: comp (hedef), y } | { points: [{x,y,z}, {x,y,z}] }
   * Parça hayaleti yarı saydam, uç işaretleri yanıp söner.
   */
  setGuide(g) {
    this.guideGroup.traverse((o) => {
      if ((o.isMesh || o.isLine) && o.userData.ghostMat) o.material.dispose();
    });
    this.guideGroup.clear();
    this.invalidate();
    if (!g) return;
    if (g.part) {
      const obj = buildModel(g.part);
      obj.position.set(g.part.pos.x, (g.y || 0) + 0.02, g.part.pos.z);
      obj.rotation.y = (g.part.rot * Math.PI) / 2;
      obj.traverse((o) => {
        if (!o.isMesh) return;
        const m = new THREE.MeshBasicMaterial({ color: 0x5fb0ff, transparent: true, opacity: 0.38, depthWrite: false });
        o.material = m;
        o.userData.ghostMat = true;
        o.castShadow = false;
        o.receiveShadow = false;
        o.renderOrder = 5;
      });
      // altına hedef çerçevesi
      obj.updateMatrixWorld(true);
      const b = modelBounds(obj);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.1, 0.16, 24),
        new THREE.MeshBasicMaterial({ color: 0x6d6af7, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }),
      );
      ring.userData.ghostMat = true;
      ring.rotation.x = -Math.PI / 2;
      ring.position.set((b.min.x + b.max.x) / 2, (g.y || 0) + 0.03, (b.min.z + b.max.z) / 2);
      ring.scale.setScalar(Math.max(b.max.x - b.min.x, b.max.z - b.min.z, 1) * 4);
      ring.userData.pulse = true;
      this.guideGroup.add(obj, ring);
    }
    if (g.points) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.95, depthWrite: false });
      for (const p of g.points) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), mat.clone());
        m.userData.ghostMat = true;
        m.userData.pulse = true;
        m.position.set(p.x, p.y + 0.1, p.z);
        m.renderOrder = 6;
        this.guideGroup.add(m);
      }
      if (g.points.length === 2) {
        const [a, b] = g.points;
        const lift = Math.max(a.y, b.y) + 0.5;
        const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a.x, a.y + 0.1, a.z), new THREE.Vector3(a.x, lift, a.z), new THREE.Vector3(b.x, lift, b.z), new THREE.Vector3(b.x, b.y + 0.1, b.z)]);
        const line = new THREE.Line(geo, new THREE.LineDashedMaterial({ color: 0xffd34d, dashSize: 0.25, gapSize: 0.15, transparent: true, opacity: 0.9, depthWrite: false }));
        line.computeLineDistances();
        line.material.userData = {};
        line.userData.ghostMat = true;
        this.guideGroup.add(line);
      }
      mat.dispose();
    }
  }

  /** Bu karede ne kadar süre beklenmeli (kare hızı sınırı) */
  _frameBudget(now) {
    if (this.occluded) return FRAME_MS_IDLE;
    const touching = now < this._fastUntil;
    if (!touching && !this._needsRender(now)) return FRAME_MS_IDLE;
    if (COARSE && this.live && !touching && now >= this._activeUntil) return FRAME_MS_LIVE_TOUCH;
    return FRAME_MS;
  }

  _tick() {
    const t0 = performance.now();
    // ekranın yenileme aralığı (rAF her ekran karesinde gelir): otomatik kalite beklenen kare aralığını buna göre hesaplar
    const period = this._refresh.tick(t0, this._sinceRender >= 2);
    this._sinceRender++;
    const budget = this._frameBudget(t0);
    // 1 ms tolerans: rAF zamanlaması titrer, 60 Hz ekranda kare atlanmasın
    if (t0 - this._tickAt < budget - 1.5) {
      // çizim gerekmediği için beklenen kare: bir sonraki çizimle arası kare süresi sayılmaz
      if (budget === FRAME_MS_IDLE) this._prevRendered = false;
      return;
    }
    this._tickAt = t0;
    // boşta/örtülüyken kareler ~50–67 ms arayla gelir: sınır bundan büyük olmalı, yoksa simülasyon gerçek zamanın gerisinde kalır
    const dt = Math.min(0.1, this.clock.getDelta());
    this.cb.onFrame?.(dt);
    // sönümleme sürüyorsa update() true döner → çizime devam
    if (this.controls.update() && this._cameraMoved()) {
      this.invalidate(300);
      this._fastUntil = performance.now() + 300;
    }
    const now = performance.now();
    if (!this._needsRender(now)) {
      this._prevRendered = false;
      return;
    }
    if (this.live && now - this._shadowAt > (COARSE ? LIVE_SHADOW_MS_TOUCH : LIVE_SHADOW_MS)) this.renderer.shadowMap.needsUpdate = true;
    this._syncWireEnds();
    if (this.renderer.shadowMap.needsUpdate) {
      this._shadowAt = now;
      if (this.renderer.shadowMap.enabled) this._fitShadow();
    }
    // otomatik kalite: art arda çizilen karelerin aralığını, bu ekranda ve bu kare sınırında beklenen aralıkla karşılaştır.
    // Bilerek 30 kareye sınırlanan (dokunmatikte simülasyon sürerken) ya da 60 Hz'den yavaş ekranda gelen kareler
    // kaliteyi yükseltmek için kanıt sayılmaz; sınırı tutturdukları sürece düşürmek için de sebep değildir.
    if (this.auto && this._lastRenderAt && this._prevRendered) {
      const step = this.auto.sample(now - this._lastRenderAt, expectedInterval(budget, period), budget <= FRAME_MS + 0.5 && !this._refresh.slow);
      if (step != null) {
        const s = AUTO_STEPS[step];
        setLiveStep(step);
        this._applyQuality(s.q, s.pr);
        this.cb.onQualityAuto?.(s.q);
      } else if (this.auto.settled && this._autoSaved !== this.auto.step) {
        // basamak bir süredir değişmedi: bu ekran kartı için hatırla (sonraki açılış buradan başlar)
        this._autoSaved = this.auto.step;
        saveAutoStep(this.auto.step, gpuName());
      }
    }
    this._lastRenderAt = now;
    this._prevRendered = true;
    this._sinceRender = 0;
    if (this.guideGroup.children.length) {
      const k = 0.55 + 0.45 * Math.sin(performance.now() / 260);
      this.guideGroup.children.forEach((o) => {
        if (o.userData.pulse && o.material) o.material.opacity = 0.35 + 0.6 * k;
      });
    }
    const res = this.result;
    const emitters = this._emitters;
    emitters.length = 0;
    if (this.circuit) {
      for (const c of this.circuit.components) {
        const obj = this.compObjs.get(c.id);
        if (!obj) continue;
        updateModel(obj, c, res?.comp.get(c.id), dt, { maxCurrent: this.maxCurrent, state: this.states?.get(c.id), wired: this._wired });
        const ud = obj.userData;
        if (ud.glow && ud.glowLevel > 0.03) emitters.push([obj, ud]);
      }
    }
    this._assignLights(emitters);
    this._updateParticles(dt, res);
    this._updateEffects(dt);
    const t = performance.now() / 1000;
    this.selRing.material.opacity = 0.6 + 0.3 * Math.sin(t * 4);
    for (const r of this.selRings) r.material = this.selRing.material;
    this._renderFrame();
    this.labelRenderer.render(this.scene, this.camera);
    this._declutterLabels();
    this.renderCount++;
  }

  /**
   * Yakın parçaların etiketleri ekranda üst üste binmesin: öncelik sırasıyla (seçili, tehlikeli,
   * kameraya yakın) yerleştirilir; çakışan etiket yukarı/aşağı/yana kaydırılır, yer kalmazsa gizlenir.
   * Okunur ve ucuz kalsın diye ~8 Hz'de çalışır; kaydırma CSS `translate` ile yapılır
   * (CSS2DRenderer'ın her karede yazdığı `transform`a dokunmaz).
   */
  _declutterLabels() {
    if (this.prefs?.declutter === false) {
      if (this._declutterOn) for (const l of this.labels.values()) this._setLabelOff(l.element, 0, 0, true);
      this._declutterOn = false;
      return;
    }
    this._declutterOn = true;
    const now = performance.now();
    const wait = 120 - (now - (this._declutterT || 0));
    if (wait > 0) {
      // isteğe bağlı çizimde son kare kaçmasın: bekleyen bir geç çalıştırma kur
      if (!this._declutterTimer) this._declutterTimer = setTimeout(() => {
        this._declutterTimer = null;
        this._declutterLabels();
      }, wait + 5);
      return;
    }
    this._declutterT = now;
    const items = [];
    const cam = this.camera.position;
    const wp = new THREE.Vector3();
    for (const [id, lbl] of this.labels) {
      const el = lbl.element;
      if (!lbl.visible || el.style.display === 'none' || !el.isConnected) {
        el._off = null;
        continue;
      }
      // kaydırmasız konum: CSS2DRenderer'ın yazdığı transform'daki ekran noktası (geçiş animasyonundan bağımsız)
      const m = /translate\(([-\d.e]+)px,\s*([-\d.e]+)px\)\s*$/.exec(el.style.transform);
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (!m || !w) continue;
      lbl.getWorldPosition(wp);
      const pri = (el.classList.contains('selected') ? 0 : el.classList.contains('haz-danger') ? 1 : 2) * 1e6 + wp.distanceTo(cam);
      items.push({ id, el, pri, x: +m[1] - w * lbl.center.x, y: +m[2] - h * lbl.center.y, w, h });
    }
    if (items.length < 2) {
      for (const it of items) this._setLabelOff(it.el, 0, 0, true);
      return;
    }
    items.sort((a, b) => a.pri - b.pri);
    const placed = [];
    const PAD = 2;
    const hits = (x, y, w, h) => placed.some((p) => x < p.x + p.w + PAD && x + w + PAD > p.x && y < p.y + p.h + PAD && y + h + PAD > p.y);
    for (const it of items) {
      const dy = it.h + PAD;
      const dx = it.w / 2 + PAD;
      const tries = [[0, 0], [0, -dy], [0, dy], [dx, 0], [-dx, 0], [0, -2 * dy], [0, 2 * dy], [dx, -dy], [-dx, -dy], [dx, dy], [-dx, dy], [0, -3 * dy]];
      let ok = null;
      for (const [ox, oy] of tries) {
        if (!hits(it.x + ox, it.y + oy, it.w, it.h)) {
          ok = [ox, oy];
          break;
        }
      }
      if (ok || it.pri < 2e6) {
        const [ox, oy] = ok || [0, 0];
        placed.push({ x: it.x + ox, y: it.y + oy, w: it.w, h: it.h });
        this._setLabelOff(it.el, ox, oy, true);
      } else this._setLabelOff(it.el, 0, 0, false);
    }
  }

  _setLabelOff(el, ox, oy, show) {
    const o = el._off;
    if (!o || o[0] !== ox || o[1] !== oy) {
      el._off = [ox, oy];
      el.style.translate = ox || oy ? `${Math.round(ox)}px ${Math.round(oy)}px` : '';
    }
    const v = show ? '' : 'hidden';
    if (el.style.visibility !== v) el.style.visibility = v;
  }

  _assignLights(emitters) {
    emitters.sort((a, b) => b[1].glowLevel - a[1].glowLevel);
    const v = _v1;
    this.lightPool.forEach((l, i) => {
      const e = l.visible && emitters[i];
      if (!e) {
        l.intensity = 0;
        return;
      }
      const [obj, ud] = e;
      v.set(ud.glow.x ?? 0, ud.glow.y, ud.glow.z ?? 0);
      obj.localToWorld(v);
      l.position.copy(v);
      l.color.setHex(ud.glow.color);
      if (ud.lamp) {
        // ampul: geniş menzilli sıcak ışık
        l.intensity = Math.min(1.6, ud.glowLevel) * 12;
        l.distance = 8;
        l.decay = 1.6;
      } else if (ud.glowFx) {
        // LED: kısa menzilli, belirgin renkli ışık — altındaki breadboard'a renk vurur
        l.intensity = Math.min(1.6, ud.glowLevel) * 14;
        l.distance = 4;
        l.decay = 2;
      } else {
        l.intensity = Math.min(1.6, ud.glowLevel) * 3;
        l.distance = 7;
        l.decay = 1.7;
      }
    });
  }

  _updateParticles(dt, res) {
    const inst = this.particles;
    if (!res || !this.showFlow) {
      inst.count = 0;
      return;
    }
    const maxI = this.maxCurrent || 0;
    const m = _m1;
    const p = _v1;
    let idx = 0;
    for (const k of this.conductors) {
      const I = k.kind === 'wire' ? res.wire.get(k.id) : res.comp.get(k.id)?.I;
      if (I == null || Math.abs(I) < 1e-6 || maxI <= 0 || Math.abs(I) > 50) continue;
      const ratio = Math.min(1, Math.abs(I) / maxI);
      const speed = Math.sign(I) * (0.4 + 3.6 * ratio);
      const L = k.path.length;
      if (L < 1e-6) continue;
      k.travel = (k.travel + speed * dt) % PARTICLE_SPACING;
      const n = Math.floor(L / PARTICLE_SPACING);
      const s0 = 0.6 + ratio * 0.6;
      for (let i = 0; i <= n && idx < MAX_PARTICLES; i++) {
        let s = i * PARTICLE_SPACING + k.travel;
        if (s < 0) s += PARTICLE_SPACING;
        if (s > L) continue;
        k.path.at(s, p);
        m.makeScale(s0, s0, s0);
        m.setPosition(p.x, p.y + 0.02, p.z);
        inst.setMatrixAt(idx++, m);
      }
    }
    inst.count = idx;
    inst.instanceMatrix.needsUpdate = true;
  }
  /** Kimliklere, içlerindeki breadboard/delikli kartlara takılı parçaları ekler (kart üstünde kart da olabilir). */
  _withRiders(ids) {
    const out = new Set(ids);
    const ins = this.circuit.inserted;
    if (!ins?.size) return [...out];
    let grew = true;
    while (grew) {
      grew = false;
      for (const k of this.circuit.components) {
        if (out.has(k.id)) continue;
        const n = this.circuit.terminalsOf(k).length;
        for (let t = 0; t < n; t++) {
          const host = ins.get(termKey(k.id, t));
          if (host && out.has(host)) {
            out.add(k.id);
            grew = true;
            break;
          }
        }
      }
    }
    return [...out];
  }

  /**
   * Parça bir breadboard / pertinaks / PCB üzerine bırakılıyorsa bacaklarını deliklere oturt:
   * ilk bacağa en yakın deliğe (≤ 0,3) göre küçük bir kaydırma yapar (ızgaraya oturmayan modüller için).
   */
  _seatOnBoard(c, x, z) {
    const def = getPart(c.type);
    if (def.breadboard || def.board) return [x, z];
    const legs = this.circuit.terminalsOf({ ...c, id: `${c.id}~seat`, pos: { x, z } });
    if (!legs.length) return [x, z];
    let best = null;
    for (const b of this.circuit.components) {
      if (b.id === c.id || !getPart(b.type).breadboard) continue;
      for (const h of this.circuit.terminalsOf(b)) {
        const d = Math.hypot(h.x - legs[0].x, h.z - legs[0].z);
        if (d <= 0.3 && (!best || d < best.d)) best = { d, dx: h.x - legs[0].x, dz: h.z - legs[0].z };
      }
    }
    this.circuit._termCache?.delete(`${c.id}~seat`);
    if (!best || best.d < 1e-6) return [x, z];
    return [Math.round((x + best.dx) * 1000) / 1000, Math.round((z + best.dz) * 1000) / 1000];
  }
}


// ---------------------------------------------------------------- yardımcılar

function snap(v) {
  return Math.round(v / GRID) * GRID;
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function voltageColor(t) {
  const c = new THREE.Color();
  c.setHSL((1 - t) * 0.66, 0.85, 0.5);
  return c;
}

function wireGeometry(pts) {
  const path = new THREE.CurvePath();
  const r = 0.2;
  let start = pts[0].clone();
  for (let i = 1; i < pts.length; i++) {
    const cur = pts[i];
    if (i < pts.length - 1) {
      const nxt = pts[i + 1];
      const dIn = cur.clone().sub(pts[i - 1]);
      const dOut = nxt.clone().sub(cur);
      const rr = Math.min(r, dIn.length() / 2, dOut.length() / 2);
      const a = cur.clone().sub(dIn.normalize().multiplyScalar(rr));
      const b = cur.clone().add(dOut.normalize().multiplyScalar(rr));
      if (start.distanceTo(a) > 1e-4) path.add(new THREE.LineCurve3(start, a));
      if (rr > 1e-4) path.add(new THREE.QuadraticBezierCurve3(a, cur.clone(), b));
      start = b;
    } else if (start.distanceTo(cur) > 1e-4) path.add(new THREE.LineCurve3(start, cur.clone()));
  }
  if (path.curves.length === 0) path.add(new THREE.LineCurve3(pts[0].clone(), pts[0].clone().add(new THREE.Vector3(0.001, 0, 0))));
  // boy başına 3 halka ve 6 kenar: kıvrımlar hâlâ yuvarlak görünür, üçgen sayısı ~%45 azalır
  const segs = Math.max(6, Math.ceil(path.getLength() * 3));
  return new THREE.TubeGeometry(path, segs, 0.065, surfaceTier() === 'high' ? 10 : 6, false);
}

class Polyline {
  constructor(points) {
    this.points = points;
    this.cum = [0];
    for (let i = 1; i < points.length; i++) this.cum.push(this.cum[i - 1] + points[i].distanceTo(points[i - 1]));
    this.length = this.cum[this.cum.length - 1];
  }
  at(s, out) {
    const { points, cum } = this;
    for (let i = 1; i < points.length; i++) {
      if (s <= cum[i] || i === points.length - 1) {
        const seg = cum[i] - cum[i - 1] || 1;
        return out.lerpVectors(points[i - 1], points[i], Math.min(1, Math.max(0, (s - cum[i - 1]) / seg)));
      }
    }
    return out.copy(points[0]);
  }
}

/** Masa: antrasit ESD mat görünümü, 0,5 birim ince ve 5 birim kalın CAD ızgarası. */
function makeTableTexture(light) {
  const U = 64; // piksel / birim
  const N = 5; // doku 5×5 birim
  const c = document.createElement('canvas');
  c.width = c.height = U * N;
  const ctx = c.getContext('2d');
  ctx.fillStyle = light ? '#f5f5fc' : '#161a36';
  ctx.fillRect(0, 0, c.width, c.height);
  // modern noktalı ızgara: her yarım birimde küçük nokta, her birimde biraz daha belirgin
  for (let i = 0; i < N * 2; i++)
    for (let j = 0; j < N * 2; j++) {
      const major = i % 2 === 0 && j % 2 === 0;
      ctx.fillStyle = light ? `rgba(30,27,75,${major ? 0.22 : 0.1})` : `rgba(200,205,255,${major ? 0.18 : 0.08})`;
      const r = major ? 1.6 : 1.1;
      ctx.beginPath();
      ctx.arc(i * (U / 2) + U / 4, j * (U / 2) + U / 4, r, 0, Math.PI * 2);
      ctx.fill();
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(TABLE_W / N, TABLE_D / N);
  return t;
}

/** Arka plan: dikey koyu gradyan (açık temada açık gri). */
function makeBackground(light) {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  if (light) {
    g.addColorStop(0, '#fafaff');
    g.addColorStop(1, '#e4e5f3');
  } else {
    g.addColorStop(0, '#1b1f3c');
    g.addColorStop(1, '#10122a');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
