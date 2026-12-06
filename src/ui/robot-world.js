// Robot dünyası penceresi: devredeki motorlar bir robot arabanın tekerleklerini, sensörler gövdedeki
// TCRT5000 / HC-SR04'ü sürer. Ayrı küçük three.js sahnesi; yalnızca bir şey değişince çizer.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RobotWorld, TRACKS, TRACK_IDS, ROBOT, LINE_WIDTH, lineOffsets, SONAR_DIRS } from '../robot/world.js';
import { autoMap, advanceWithRobot, MOTOR_TYPES } from '../robot/bind.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmtT = (s) => (s == null ? '—' : `${s.toFixed(1).replace('.', ',')} s`);
const WALL_H = 14;

function floorTexture(track) {
  const { w, h } = track.size;
  const k = Math.min(4, 2048 / Math.max(w, h));
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * k);
  cv.height = Math.round(h * k);
  const g = cv.getContext('2d');
  const X = (x) => (x + w / 2) * k;
  const Z = (z) => (z + h / 2) * k;
  g.fillStyle = track.kind === 'line' ? '#eceff3' : track.kind === 'maze' ? '#d9c9a8' : '#cfd6de';
  g.fillRect(0, 0, cv.width, cv.height);
  // 10 cm ızgara
  g.strokeStyle = 'rgba(0,0,0,0.06)';
  g.lineWidth = 1;
  for (let x = -w / 2; x <= w / 2; x += 10) {
    g.beginPath();
    g.moveTo(X(x), 0);
    g.lineTo(X(x), cv.height);
    g.stroke();
  }
  for (let z = -h / 2; z <= h / 2; z += 10) {
    g.beginPath();
    g.moveTo(0, Z(z));
    g.lineTo(cv.width, Z(z));
    g.stroke();
  }
  // siyah bant
  g.strokeStyle = '#111';
  g.lineWidth = LINE_WIDTH * k;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  for (const L of track.lines) {
    g.beginPath();
    L.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
    if (L.closed) g.closePath();
    g.stroke();
  }
  // başlangıç işareti ve hedef
  const s = track.start;
  g.fillStyle = 'rgba(99,102,241,0.35)';
  g.beginPath();
  g.arc(X(s.x), Z(s.z), 12 * k, 0, Math.PI * 2);
  g.fill();
  if (track.goal) {
    const t = track.goal;
    g.fillStyle = 'rgba(34,197,94,0.45)';
    g.beginPath();
    g.arc(X(t.x), Z(t.z), t.r * k, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#14532d';
    g.font = `bold ${10 * k}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('🏁', X(t.x), Z(t.z));
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function std(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...o });
}

/** Basit robot araba modeli (cm). Yerel +x ileri, +z sağ. */
function buildRobot(nLines, nSonars) {
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  // şasi (akrilik plaka)
  add(new THREE.BoxGeometry(21, 0.4, 13.5), std(0x2b3a67, { roughness: 0.25, transparent: true, opacity: 0.9 }), 0.5, 5.2, 0);
  // TT motorlar (sarı) + tekerlekler
  const wheels = [];
  for (const side of [-1, 1]) {
    add(new THREE.BoxGeometry(7, 2.2, 2.2), std(0xf2c14e), 0, 3.3, side * 3.6);
    const w = new THREE.Group();
    w.position.set(0, ROBOT.wheelR, side * (ROBOT.track / 2));
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(ROBOT.wheelR, ROBOT.wheelR, 2.4, 28), std(0x1a1a1a, { roughness: 0.9 }));
    tire.rotation.x = Math.PI / 2;
    tire.castShadow = true;
    const hub = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.6, 2.5), std(0xf5d76e));
    w.add(tire, hub);
    g.add(w);
    wheels.push(w);
  }
  // sarhoş teker
  add(new THREE.SphereGeometry(1.2, 16, 12), std(0xc0c4cc, { metalness: 0.8, roughness: 0.3 }), -8, 1.2, 0);
  add(new THREE.CylinderGeometry(0.4, 0.4, 3.2, 8), std(0xc0c4cc, { metalness: 0.8 }), -8, 3.6, 0);
  // Arduino Uno, L298N (kırmızı + soğutucu), pil yuvası
  add(new THREE.BoxGeometry(6.9, 0.25, 5.3), std(0x0f7c8a), -1.5, 5.6, -2.8);
  add(new THREE.BoxGeometry(1.6, 1.1, 1.2), std(0xb0b6bd, { metalness: 0.7 }), -4.4, 6.2, -4.2);
  add(new THREE.BoxGeometry(4.3, 0.25, 4.3), std(0xc62828), 3.5, 5.6, 3.3);
  add(new THREE.BoxGeometry(2.2, 2.4, 2.4), std(0x222222, { metalness: 0.5 }), 3.5, 6.9, 3.3);
  add(new THREE.BoxGeometry(7.6, 1.9, 4.4), std(0x111111), -5.5, 6.3, 3.6);
  for (const dz of [-1, 1]) {
    const cell = add(new THREE.CylinderGeometry(0.9, 0.9, 6.5, 16), std(0x2563eb, { roughness: 0.35 }), -5.5, 6.8, 3.6 + dz * 1);
    cell.rotation.z = Math.PI / 2;
  }
  // çizgi sensörleri: ön alt; gösterge LED'i
  const lineLeds = [];
  lineOffsets(nLines || 0).forEach((o) => {
    if (!nLines) return;
    add(new THREE.BoxGeometry(1.2, 0.2, 1.8), std(0x1e3a8a), ROBOT.lineAhead, 1.1, o);
    add(new THREE.BoxGeometry(0.4, 4, 0.4), std(0x777777, { metalness: 0.6 }), ROBOT.lineAhead - 0.6, 3.1, o);
    const led = add(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }), ROBOT.lineAhead + 0.2, 1.4, o);
    lineLeds.push(led);
  });
  // ultrason sensörleri: ön / sağ / sol
  const sonarBeams = [];
  for (let i = 0; i < Math.min(3, nSonars || 0); i++) {
    const dir = SONAR_DIRS[i];
    const s = new THREE.Group();
    const ahead = i === 0 ? ROBOT.sonarAhead : 0;
    const side = i === 1 ? ROBOT.radius - 3 : i === 2 ? -(ROBOT.radius - 3) : 0;
    s.position.set(ahead + (i === 0 ? 3 : 0), 7.4, side);
    s.rotation.y = -dir;
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2, 4.5), std(0x1d4ed8));
    s.add(board);
    for (const dz of [-1.3, 1.3]) {
      const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.2, 18), std(0xd1d5db, { metalness: 0.8, roughness: 0.25 }));
      eye.rotation.z = Math.PI / 2;
      eye.position.set(0.7, 0, dz);
      s.add(eye);
    }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.02, 1, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
    beam.rotation.z = -Math.PI / 2;
    s.add(beam);
    g.add(s);
    sonarBeams.push(beam);
  }
  return { g, wheels, lineLeds, sonarBeams };
}

export class RobotWindow {
  /**
   * @param modal #robot-modal
   * @param o { getCircuit(), getSim(), isRunning(), toggleRun(), resetSim(), occlude(on), toast(m,k), onDone(trackId, stats) }
   */
  constructor(modal, o) {
    this.m = modal;
    this.o = o;
    this.trackId = 'oval';
    this.cam = 'follow';
    this.map = null;
    this.world = new RobotWorld(this.trackId);
    modal.innerHTML = `
      <div class="modal-card rw-card" role="dialog" aria-modal="true" aria-label="Robot dünyası">
        <div class="modal-head"><div><h2>🤖 Robot dünyası</h2><p class="muted">Devrendeki motorlar tekerlekleri, sensörler gerçek pisti görür. Kodu değiştir, robotun nasıl davrandığını izle.</p></div><button type="button" class="ds-close" title="Kapat (Esc)">✕</button></div>
        <div class="rw-body">
          <div class="rw-view"><div class="rw-canvas"></div><div class="rw-hud no-i18n"></div><div class="rw-done" hidden>🏁 Görev tamamlandı!</div></div>
          <aside class="rw-side">
            <label class="rw-field">Pist <select class="rw-track">${TRACK_IDS.map((id) => `<option value="${id}">${esc(TRACKS[id].name)}</option>`).join('')}</select></label>
            <p class="rw-goal muted"></p>
            <div class="rw-actions">
              <button type="button" class="primary rw-run"></button>
              <button type="button" class="rw-reset" title="Robotu başa al, programı yeniden başlat">↺ Baştan</button>
            </div>
            <div class="rw-seg seg2" role="group" aria-label="Kamera">
              <button type="button" data-cam="follow">Takip</button>
              <button type="button" data-cam="top">Üstten</button>
              <button type="button" data-cam="free">Serbest</button>
            </div>
            <h4>Bağlantılar</h4>
            <div class="rw-map"></div>
          </aside>
        </div>
      </div>`;
    const $ = (s) => modal.querySelector(s);
    this.$ = $;
    $('.ds-close').onclick = () => this.close();
    modal.addEventListener('click', (e) => e.target === modal && this.close());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        e.stopPropagation();
        this.close();
      }
    });
    $('.rw-track').onchange = (e) => this.setTrack(e.target.value);
    $('.rw-run').onclick = () => {
      this.o.toggleRun();
      this._syncRun();
    };
    $('.rw-reset').onclick = () => this.restart();
    modal.querySelectorAll('[data-cam]').forEach((b) => (b.onclick = () => this.setCam(b.dataset.cam)));
  }

  get isOpen() {
    return !this.m.hidden;
  }

  /** Ana döngü robotu ilerletsin mi? */
  get active() {
    return this.isOpen && !!this.map && (this.map.left || this.map.right);
  }

  open({ track } = {}) {
    this.m.hidden = false;
    this.o.occlude(true);
    if (track && TRACKS[track]) this.trackId = track;
    this.$('.rw-track').value = this.trackId;
    this._rebind();
    this._mount();
    this.setCam(this.cam);
    this._syncRun();
  }

  close() {
    this.m.hidden = true;
    this.o.occlude(false);
    this._unmount();
  }

  setTrack(id) {
    this.trackId = id;
    this._rebind(true);
    this._buildScene();
    this.setCam(this.cam);
  }

  /** Robotu başa al ve programı baştan başlat. */
  restart() {
    this.world.reset();
    this.$('.rw-done').hidden = true;
    this._doneShown = false;
    this.o.resetSim();
    this._dirty = 2;
  }

  setCam(mode) {
    this.cam = mode;
    this.m.querySelectorAll('[data-cam]').forEach((b) => b.classList.toggle('on', b.dataset.cam === mode));
    if (!this.controls) return;
    this.controls.enabled = mode === 'free';
    const { w, h } = this.world.track.size;
    if (mode !== 'follow') {
      const span = Math.max(w, h * 1.6);
      this.camera.position.set(0, span * (mode === 'top' ? 0.95 : 0.6), mode === 'top' ? span * 0.12 : span * 0.65);
      this.controls.target.set(0, 0, 0);
      this.camera.lookAt(0, 0, 0);
      this.controls.update();
    }
    this._dirty = 2;
  }

  /** Ana döngüden: simülasyonu robot dünyasıyla birlikte ilerlet. */
  advance(sim, simDt) {
    const c = this.o.getCircuit();
    // ana sahne örtülü (20 Hz): kare aralığının ~%60'ı simülasyona; çizim bu pencerenin kendi döngüsünde
    const now = performance.now();
    const gap = this._advAt ? now - this._advAt : 50;
    this._advAt = now;
    const res = advanceWithRobot(sim, simDt, this.world, c, this.map, { budgetMs: Math.min(35, Math.max(10, gap * 0.6)) });
    if (!this._doneShown && this.world.done()) {
      this._doneShown = true;
      this.$('.rw-done').hidden = false;
      this.o.toast?.(`🏁 ${TRACKS[this.trackId].name}: görev tamamlandı!`, 'ok');
      this.o.onDone?.(this.trackId, { ...this.world.stats });
    }
    return res;
  }

  /** Devre değişince (parça eklendi/silindi) eşlemeyi tazele. */
  refresh() {
    if (!this.isOpen) return;
    const before = JSON.stringify(this.map);
    this._rebind();
    if (JSON.stringify(this.map) !== before) this._buildRobot();
  }

  _rebind(newWorld = false) {
    const c = this.o.getCircuit();
    this.map = autoMap(c, this.map);
    const opts = { lines: this.map.lines.length, sonars: this.map.sonars.length };
    if (newWorld || this.world.track.id !== this.trackId) this.world = new RobotWorld(this.trackId, opts);
    else this.world.opts = { ...this.world.opts, ...opts };
    globalThis.__robotWorld = this.world;
    this.$('.rw-goal').textContent = `Görev: ${TRACKS[this.trackId].goalText}`;
    this.$('.rw-done').hidden = !this.world.done();
    this._doneShown = this.world.done();
    this._renderMap();
  }

  _renderMap() {
    const c = this.o.getCircuit();
    const comps = c.components;
    const lab = (id) => esc(comps.find((x) => x.id === id)?.label ?? '—');
    const motors = comps.filter((x) => MOTOR_TYPES.includes(x.type));
    const host = this.$('.rw-map');
    if (!motors.length) {
      host.innerHTML = `<p class="muted">Devrede motor yok. <b>Projeler → Robotlar</b> bölümünden bir robot aç ya da iki <b>TT redüktörlü motor</b> ekle.</p>`;
      return;
    }
    const sel = (key) => `<select data-k="${key}">${motors.map((m) => `<option value="${m.id}" ${this.map[key] === m.id ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}</select>`;
    const sonarDir = ['ön', 'sağ', 'sol'];
    host.innerHTML = `
      <label class="rw-field">Sol tekerlek ${sel('left')}</label>
      <label class="rw-field">Sağ tekerlek ${sel('right')}</label>
      <ul class="rw-list">
        ${this.map.lines.map((id, i, a) => `<li>〰 ${lab(id)} → çizgi sensörü (${a.length === 1 ? 'orta' : i === 0 ? 'sol' : i === a.length - 1 ? 'sağ' : 'orta'})</li>`).join('')}
        ${this.map.sonars.map((id, i) => `<li>📡 ${lab(id)} → ultrason (${sonarDir[i]})</li>`).join('')}
        ${!this.map.lines.length && !this.map.sonars.length ? '<li class="muted">Sensör yok: robot yalnızca kodla sürülür.</li>' : ''}
      </ul>
      <p class="muted rw-note">Motor ilk ucu (+) daha yüksek gerilimdeyse tekerlek ileri döner. Sensörler etiket sırasıyla yerleşir.</p>`;
    host.querySelectorAll('select[data-k]').forEach(
      (s) =>
        (s.onchange = () => {
          this.map[s.dataset.k] = s.value;
        }),
    );
  }

  _syncRun() {
    const on = this.o.isRunning();
    const b = this.$('.rw-run');
    b.textContent = on ? '⏸ Duraklat' : '▶ Başlat';
    b.classList.toggle('on', on);
  }

  // ---------------------------------------------------------------- 3B

  _mount() {
    if (this.renderer) return;
    const host = this.$('.rw-canvas');
    const coarse = matchMedia('(pointer: coarse)').matches;
    this.coarse = coarse;
    const r = new THREE.WebGLRenderer({ antialias: !coarse, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    r.setPixelRatio(Math.min(coarse ? 1.5 : 2, window.devicePixelRatio || 1));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = !coarse;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    host.innerHTML = '';
    host.appendChild(r.domElement);
    this.renderer = r;
    this.camera = new THREE.PerspectiveCamera(45, 1, 1, 5000);
    this.controls = new OrbitControls(this.camera, r.domElement);
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.addEventListener('change', () => (this._dirty = Math.max(this._dirty, 2)));
    this._buildScene();
    const size = () => {
      const w = Math.max(50, host.clientWidth);
      const h = Math.max(50, host.clientHeight);
      r.setSize(w, h, false);
      r.domElement.style.width = '100%';
      r.domElement.style.height = '100%';
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this._dirty = 2;
    };
    this.ro = new ResizeObserver(size);
    this.ro.observe(host);
    size();
    this._last = performance.now();
    this._hudAt = 0;
    const loop = (now) => {
      if (!this.renderer) return;
      this.raf = requestAnimationFrame(loop);
      const minMs = this.coarse ? 1000 / 30 : 1000 / 60;
      if (now - this._last < minMs - 1) return;
      const dt = Math.min(0.1, (now - this._last) / 1000);
      this._last = now;
      this.controls.update();
      const v = this.world.version;
      if (v !== this._seen) {
        this._seen = v;
        this._sync(dt);
        this._dirty = Math.max(this._dirty, 1);
      }
      if (now - this._hudAt > 200) {
        this._hudAt = now;
        this._hud();
      }
      if (this._dirty > 0) {
        this._dirty--;
        this.renderer.render(this.scene, this.camera);
      }
    };
    this.raf = requestAnimationFrame(loop);
  }

  _unmount() {
    if (!this.renderer) return;
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    this.controls.dispose();
    this._disposeScene();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
    this.renderer = null;
  }

  _disposeScene() {
    this.scene?.traverse((o) => {
      o.geometry?.dispose();
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of ms) {
        m.map?.dispose();
        m.dispose();
      }
    });
  }

  _buildScene() {
    if (!this.renderer) return;
    this._disposeScene();
    const tr = this.world.track;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1b1e2e);
    scene.fog = new THREE.Fog(0x1b1e2e, 600, 1600);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x404060, 1.4);
    const sun = new THREE.DirectionalLight(0xffffff, 1.8);
    sun.position.set(-120, 300, 160);
    sun.castShadow = true;
    const S = Math.max(tr.size.w, tr.size.h) * 0.6;
    Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 10, far: 800 });
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(hemi, sun);
    // zemin (pist) ve masa
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(tr.size.w, tr.size.h), new THREE.MeshStandardMaterial({ map: floorTexture(tr), roughness: 0.85 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const table = new THREE.Mesh(new THREE.BoxGeometry(tr.size.w + 60, 4, tr.size.h + 60), std(0x2a2f45, { roughness: 0.9 }));
    table.position.y = -2.05;
    scene.add(table);
    // duvarlar (dış çerçeve alçak kenar, iç engeller/labirent tam yükseklik)
    const wallMat = std(tr.kind === 'maze' ? 0xb08d57 : 0x64748b, { roughness: 0.7 });
    const edgeMat = std(0x3b4261, { roughness: 0.7 });
    const { w, h } = tr.size;
    for (const [x1, z1, x2, z2] of tr.walls) {
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.5) continue;
      const border = (Math.abs(Math.abs(x1) - w / 2) < 0.5 && Math.abs(Math.abs(x2) - w / 2) < 0.5) || (Math.abs(Math.abs(z1) - h / 2) < 0.5 && Math.abs(Math.abs(z2) - h / 2) < 0.5);
      const hh = border && tr.kind !== 'maze' ? 6 : WALL_H;
      const m = new THREE.Mesh(new THREE.BoxGeometry(len + 2, hh, 2), border && tr.kind !== 'maze' ? edgeMat : wallMat);
      m.position.set((x1 + x2) / 2, hh / 2, (z1 + z2) / 2);
      m.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
    }
    this.scene = scene;
    this._buildRobot();
  }

  _buildRobot() {
    if (!this.scene) return;
    if (this.robot) {
      this.scene.remove(this.robot.g);
      this.robot.g.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose?.();
      });
    }
    this.robot = buildRobot(this.map?.lines.length || 0, this.map?.sonars.length || 0);
    this.scene.add(this.robot.g);
    this._sync(0);
    this._dirty = 2;
  }

  /** Robot modelini dünya durumuna getir; takip kamerası. */
  _sync(dt) {
    const R = this.world.robot;
    const rb = this.robot;
    if (!rb) return;
    rb.g.position.set(R.x, 0, R.z);
    rb.g.rotation.y = -R.th;
    // tekerlek dönüşü (yerel z ekseni etrafında; ileri = −)
    rb.wheels[0].rotation.z -= (R.vl * dt) / ROBOT.wheelR;
    rb.wheels[1].rotation.z -= (R.vr * dt) / ROBOT.wheelR;
    const ls = this.map?.lines.length ? this.world.lineSensors(this.map.lines.length) : [];
    rb.lineLeds.forEach((m, i) => m.material.color.setHex(ls[i] ? 0xef4444 : 0x22c55e));
    rb.sonarBeams.forEach((b, i) => {
      const d = this.world.sonar(i);
      const len = Math.min(d, 120);
      b.scale.setScalar(len);
      b.position.x = len / 2 + 0.8;
    });
    if (this.cam === 'follow' && this.camera) {
      const c = Math.cos(R.th);
      const s = Math.sin(R.th);
      const want = new THREE.Vector3(R.x - c * 55, 42, R.z - s * 55);
      const k = dt > 0 ? 1 - Math.exp(-dt * 4) : 1;
      this.camera.position.lerp(want, k);
      this.camera.lookAt(R.x + c * 25, 0, R.z + s * 25);
    }
  }

  _hud() {
    const st = this.world.stats;
    const tr = this.world.track;
    const ls = this.map?.lines.length ? this.world.lineSensors(this.map.lines.length) : [];
    const rows = [
      ['⏱', fmtT(st.time)],
      ['📏', `${(st.distance / 100).toFixed(1).replace('.', ',')} m`],
      ['💥', String(st.collisions)],
    ];
    if (tr.kind === 'line') rows.push(['🔁', `${st.laps}${st.bestLap != null ? ` · en iyi ${fmtT(st.bestLap)}` : ''}`]);
    if (tr.goal) rows.push(['🏁', st.goal ? `ulaşıldı (${fmtT(st.goalTime)})` : 'henüz değil']);
    if (ls.length) rows.push(['〰', ls.map((b) => (b ? '■' : '□')).join(' ')]);
    (this.map?.sonars || []).forEach((_, i) => rows.push(['📡', `${['ön', 'sağ', 'sol'][i]} ${Math.round(this.world.sonar(i))} cm`]));
    const html = rows.map(([k, v]) => `<span><b>${k}</b> ${esc(v)}</span>`).join('');
    const hud = this.$('.rw-hud');
    if (hud.innerHTML !== html) hud.innerHTML = html;
    this._syncRun();
  }
}
