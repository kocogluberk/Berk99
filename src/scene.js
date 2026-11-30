// Three.js sahnesi: devrenin 3B gösterimi, akım animasyonu ve fare etkileşimi.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { TYPES, termKey } from './circuit.js';
import { buildComponent, placeComponent, updateComponentVisual, WIRE_Y } from './models.js';
import { fmt, componentValueText } from './format.js';

const WIRE_COLORS = [0xe63946, 0x1d3557, 0xf4a261, 0x2a9d8f, 0x8338ec, 0xffbe0b, 0x3a86ff, 0x06d6a0];
const MAX_PARTICLES = 4000;
const PARTICLE_SPACING = 0.55;
const GRID = 0.5;

export class CircuitView {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.cb = callbacks;
    this.circuit = null;
    this.compObjs = new Map();
    this.wireObjs = new Map();
    this.labels = new Map();
    this.conductors = [];
    this.mode = 'select';
    this.selected = null; // {kind:'comp'|'wire', id}
    this.pendingTerm = null;
    this.probe = [];
    this.showLabels = true;
    this.voltageColors = false;
    this.showFlow = true;

    this._initRenderer();
    this._initScene();
    this._initInteraction();
    this.clock = new THREE.Clock();
    this.renderer.setAnimationLoop(() => this._tick());
  }

  _initRenderer() {
    const r = new THREE.WebGLRenderer({ antialias: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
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
      r.setSize(w, h);
      lr.setSize(w, h);
      if (this.camera) {
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
      }
    };
    new ResizeObserver(this._resize).observe(this.container);
  }

  _initScene() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e1116);
    scene.fog = new THREE.Fog(0x0e1116, 60, 140);
    this.scene = scene;

    const w = this.container.clientWidth || 800;
    const h = this.container.clientHeight || 600;
    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 500);
    this.camera.position.set(0, 18, 18);
    this._resize();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = Math.PI / 2.05;
    this.controls.minDistance = 3;
    this.controls.maxDistance = 120;

    scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1d22, 0.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(10, 25, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = sc.bottom = -35;
    sc.right = sc.top = 35;
    sc.far = 80;
    scene.add(sun);

    // Devre tahtası (PCB görünümü)
    const boardTex = makeBoardTexture();
    boardTex.wrapS = boardTex.wrapT = THREE.RepeatWrapping;
    boardTex.repeat.set(60, 40);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(60, 0.4, 40),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: boardTex, roughness: 0.85 }),
    );
    board.position.y = -0.2;
    board.receiveShadow = true;
    board.name = 'board';
    scene.add(board);
    this.board = board;
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    this.circuitGroup = new THREE.Group();
    scene.add(this.circuitGroup);

    // Akım parçacıkları
    const pg = new THREE.SphereGeometry(0.075, 8, 6);
    const pm = new THREE.MeshBasicMaterial({ color: 0x7cf7ff });
    this.particles = new THREE.InstancedMesh(pg, pm, MAX_PARTICLES);
    this.particles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particles.count = 0;
    this.particles.frustumCulled = false;
    scene.add(this.particles);

    // Seçim halkası
    this.selRing = new THREE.Mesh(
      new THREE.RingGeometry(1.25, 1.42, 48),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
    );
    this.selRing.rotation.x = -Math.PI / 2;
    this.selRing.position.y = 0.02;
    this.selRing.visible = false;
    scene.add(this.selRing);

    // Kablo çekerken önizleme çizgisi
    this.previewLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineDashedMaterial({ color: 0xfacc15, dashSize: 0.3, gapSize: 0.2 }),
    );
    this.previewLine.visible = false;
    scene.add(this.previewLine);

    // Voltmetre prob işaretleri
    this.probeMarkers = [0xef4444, 0x111827].map((c) => {
      const m = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.7, 16),
        new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4 }),
      );
      m.rotation.x = Math.PI;
      m.visible = false;
      scene.add(m);
      return m;
    });
  }

  // ---------------------------------------------------------------- yapı

  setCircuit(circuit) {
    this.circuit = circuit;
    this.selected = null;
    this.pendingTerm = null;
    this.clearProbe();
    this.rebuild();
    this.fitView();
  }

  rebuild() {
    for (const lbl of this.labels.values()) lbl.element.remove();
    this.circuitGroup.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    this.circuitGroup.clear();
    this.compObjs.clear();
    this.wireObjs.clear();
    this.labels.clear();
    if (!this.circuit) return;
    for (const c of this.circuit.components) this._addCompObj(c);
    for (const w of this.circuit.wires) this._addWireObj(w);
    this._rebuildConductors();
    this._updateSelectionVisual();
  }

  _addCompObj(c) {
    const obj = buildComponent(c);
    this.circuitGroup.add(obj);
    this.compObjs.set(c.id, obj);
    if (c.type !== 'junction') {
      const el = document.createElement('div');
      el.className = 'comp-label';
      const lbl = new CSS2DObject(el);
      lbl.position.set(0, c.type === 'lamp' ? 2.2 : c.type === 'motor' ? 2.0 : 1.4, 0);
      lbl.center.set(0.5, 1);
      obj.add(lbl);
      lbl.visible = this.showLabels;
      this.labels.set(c.id, lbl);
      this._updateLabel(c);
    }
  }

  _wirePoints(w) {
    const ca = this.circuit.getComponent(w.a.id);
    const cb = this.circuit.getComponent(w.b.id);
    const pa = this.circuit.terminalPos(ca, w.a.t);
    const pb = this.circuit.terminalPos(cb, w.b.t);
    const pts = [new THREE.Vector3(pa.x, WIRE_Y, pa.z)];
    if (Math.abs(pa.x - pb.x) > 1e-3 && Math.abs(pa.z - pb.z) > 1e-3) {
      pts.push(new THREE.Vector3(pb.x, WIRE_Y, pa.z));
    }
    pts.push(new THREE.Vector3(pb.x, WIRE_Y, pb.z));
    return pts;
  }

  _addWireObj(w) {
    const pts = this._wirePoints(w);
    const color = WIRE_COLORS[parseInt(w.id.slice(1), 10) % WIRE_COLORS.length];
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.1, emissive: 0x000000 });
    const mesh = new THREE.Mesh(wireGeometry(pts), mat);
    mesh.castShadow = true;
    mesh.userData.wireId = w.id;
    mesh.userData.baseColor = color;
    this.circuitGroup.add(mesh);
    this.wireObjs.set(w.id, mesh);
  }

  _refreshWire(w) {
    const mesh = this.wireObjs.get(w.id);
    if (!mesh) return;
    mesh.geometry.dispose();
    mesh.geometry = wireGeometry(this._wirePoints(w));
  }

  _rebuildConductors() {
    const list = [];
    for (const w of this.circuit.wires) {
      list.push({ kind: 'wire', id: w.id, path: new Polyline(this._wirePoints(w)), travel: 0 });
    }
    for (const c of this.circuit.components) {
      if (TYPES[c.type].terms !== 2) continue;
      const a = this.circuit.terminalPos(c, 0);
      const b = this.circuit.terminalPos(c, 1);
      const y = c.type === 'switch' ? WIRE_Y + 0.3 : WIRE_Y;
      list.push({
        kind: 'comp',
        id: c.id,
        path: new Polyline([new THREE.Vector3(a.x, y, a.z), new THREE.Vector3(b.x, y, b.z)]),
        travel: 0,
      });
    }
    this.conductors = list;
  }

  /** Bileşen taşındı/döndürüldü: yerleşimi ve bağlı kabloları günceller. */
  refreshComponent(id) {
    const c = this.circuit.getComponent(id);
    const obj = this.compObjs.get(id);
    if (!c || !obj) return;
    placeComponent(obj, c);
    for (const w of this.circuit.wiresOf(id)) this._refreshWire(w);
    const old = new Map(this.conductors.map((k) => [k.kind + k.id, k.travel]));
    this._rebuildConductors();
    for (const k of this.conductors) k.travel = old.get(k.kind + k.id) || 0;
    this._updateSelectionVisual();
  }

  /** Çözüm sonuçlarını sahneye yansıtır. */
  applyResult() {
    const res = this.circuit?.result;
    if (!res) return;
    let maxI = 0;
    for (const r of res.comp.values()) maxI = Math.max(maxI, Math.abs(r.I));
    for (const I of res.wire.values()) maxI = Math.max(maxI, Math.abs(I));
    this.maxCurrent = maxI;
    for (const c of this.circuit.components) this._updateLabel(c);
    this._updateWireColors();
    this._updateProbeReading();
  }

  _updateLabel(c) {
    const lbl = this.labels.get(c.id);
    if (!lbl) return;
    const r = this.circuit.result?.comp.get(c.id);
    let extra = '';
    if (r && c.type !== 'switch') extra = `<span class="lbl-live">${fmt(Math.abs(r.I), 'A')}</span>`;
    if (c.type === 'lamp' && c.props.burned) extra = '<span class="lbl-bad">YANDI</span>';
    lbl.element.innerHTML = `<b>${c.label}</b> ${componentValueText(c)} ${extra}`;
    lbl.element.classList.toggle('selected', this.selected?.kind === 'comp' && this.selected.id === c.id);
  }

  _updateWireColors() {
    const res = this.circuit.result;
    const vmax = Math.max(1e-9, ...[...(res?.nodeV.values() || [])].map(Math.abs));
    for (const w of this.circuit.wires) {
      const mesh = this.wireObjs.get(w.id);
      if (!mesh) continue;
      const sel = this.selected?.kind === 'wire' && this.selected.id === w.id;
      if (this.voltageColors && res) {
        const v = res.nodeV.get(termKey(w.a.id, w.a.t)) ?? 0;
        const t = Math.max(0, Math.min(1, v / vmax));
        mesh.material.color.copy(voltageColor(t));
      } else {
        mesh.material.color.setHex(mesh.userData.baseColor);
      }
      mesh.material.emissive.setHex(sel ? 0x38bdf8 : 0x000000);
      mesh.material.emissiveIntensity = sel ? 0.6 : 0;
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

  fitView() {
    if (!this.circuit || this.circuit.components.length === 0) return;
    const box = new THREE.Box3();
    for (const c of this.circuit.components) box.expandByPoint(new THREE.Vector3(c.pos.x, 0, c.pos.z));
    box.expandByScalar(2);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const span = Math.max(size.x / Math.max(this.camera.aspect, 0.6), size.z * 1.3, 8);
    const dist = span / (2 * Math.tan((this.camera.fov * Math.PI) / 360)) * 1.05;
    this.controls.target.copy(center);
    this.camera.position.set(center.x, dist * 0.82, center.z + dist * 0.62);
    this.controls.update();
  }

  // ---------------------------------------------------------------- seçim & modlar

  setMode(mode) {
    this.mode = mode;
    this.pendingTerm = null;
    this.previewLine.visible = false;
    if (mode !== 'probe') this.clearProbe();
    this.renderer.domElement.dataset.mode = mode;
  }

  select(sel) {
    this.selected = sel;
    this._updateSelectionVisual();
    this.cb.onSelect?.(sel);
  }

  _updateSelectionVisual() {
    const s = this.selected;
    if (s?.kind === 'comp' && this.circuit?.getComponent(s.id)) {
      const c = this.circuit.getComponent(s.id);
      this.selRing.visible = true;
      this.selRing.position.set(c.pos.x, 0.02, c.pos.z);
      this.selRing.scale.setScalar(c.type === 'junction' ? 0.35 : c.type === 'battery' ? 1.1 : 1);
    } else {
      this.selRing.visible = false;
    }
    if (this.circuit) {
      for (const c of this.circuit.components) this._updateLabel(c);
      this._updateWireColors();
    }
  }

  clearProbe() {
    this.probe = [];
    for (const m of this.probeMarkers) m.visible = false;
    this.cb.onProbe?.(null);
  }

  _updateProbeReading() {
    if (this.probe.length !== 2 || !this.circuit?.result) {
      if (this.probe.length === 1) this.cb.onProbe?.({ stage: 1 });
      return;
    }
    const nv = this.circuit.result.nodeV;
    const [a, b] = this.probe;
    const va = nv.get(a.key) ?? 0;
    const vb = nv.get(b.key) ?? 0;
    this.cb.onProbe?.({ stage: 2, a, b, V: va - vb });
  }

  // ---------------------------------------------------------------- etkileşim

  _initInteraction() {
    const el = this.renderer.domElement;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.drag = null;

    el.addEventListener('pointerdown', (e) => this._onDown(e));
    el.addEventListener('pointermove', (e) => this._onMove(e));
    el.addEventListener('pointerup', (e) => this._onUp(e));
    el.addEventListener('pointerleave', () => this.cb.onHover?.(null));
  }

  _setPointer(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
  }

  _pick() {
    const hits = this.raycaster.intersectObjects(this.circuitGroup.children, true);
    for (const h of hits) {
      let o = h.object;
      if (o.userData.wireId) return { kind: 'wire', id: o.userData.wireId, point: h.point };
      if (o.userData.compId) {
        const term = o.name === 'terminal' ? o.userData.terminal : null;
        return { kind: 'comp', id: o.userData.compId, term, point: h.point };
      }
    }
    return null;
  }

  _groundPoint() {
    const p = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.groundPlane, p) ? p : null;
  }

  _nearestTerm(compId, point) {
    const c = this.circuit.getComponent(compId);
    const n = TYPES[c.type].terms;
    if (n === 1) return 0;
    const p0 = this.circuit.terminalPos(c, 0);
    const p1 = this.circuit.terminalPos(c, 1);
    const d0 = (p0.x - point.x) ** 2 + (p0.z - point.z) ** 2;
    const d1 = (p1.x - point.x) ** 2 + (p1.z - point.z) ** 2;
    return d0 <= d1 ? 0 : 1;
  }

  _onDown(e) {
    if (e.button !== 0 || !this.circuit) return;
    this._setPointer(e);
    const hit = this._pick();
    this.downInfo = { x: e.clientX, y: e.clientY, hit };
    if (this.mode === 'select' && hit?.kind === 'comp') {
      const c = this.circuit.getComponent(hit.id);
      const gp = this._groundPoint();
      if (gp) {
        this.drag = { id: c.id, offX: c.pos.x - gp.x, offZ: c.pos.z - gp.z, moved: false };
        this.controls.enabled = false;
        this.renderer.domElement.setPointerCapture(e.pointerId);
      }
    }
  }

  _onMove(e) {
    if (!this.circuit) return;
    this._setPointer(e);
    if (this.drag) {
      const gp = this._groundPoint();
      if (!gp) return;
      const c = this.circuit.getComponent(this.drag.id);
      const nx = clamp(snap(gp.x + this.drag.offX), -29, 29);
      const nz = clamp(snap(gp.z + this.drag.offZ), -19, 19);
      const dist = Math.hypot(e.clientX - this.downInfo.x, e.clientY - this.downInfo.y);
      if (!this.drag.moved && dist < 5) return;
      if (nx !== c.pos.x || nz !== c.pos.z) {
        c.pos.x = nx;
        c.pos.z = nz;
        this.drag.moved = true;
        this.refreshComponent(c.id);
      }
      return;
    }
    const hit = this._pick();
    if (this.mode === 'wire' && this.pendingTerm) {
      const c = this.circuit.getComponent(this.pendingTerm.id);
      const p = this.circuit.terminalPos(c, this.pendingTerm.t);
      const gp = hit?.point || this._groundPoint();
      if (gp) {
        const pos = this.previewLine.geometry.attributes.position;
        pos.setXYZ(0, p.x, WIRE_Y + 0.05, p.z);
        pos.setXYZ(1, gp.x, WIRE_Y + 0.05, gp.z);
        pos.needsUpdate = true;
        this.previewLine.geometry.computeBoundingSphere();
        this.previewLine.computeLineDistances();
        this.previewLine.visible = true;
      }
    }
    this.renderer.domElement.style.cursor = hit ? 'pointer' : '';
    this.cb.onHover?.(hit ? { ...hit, clientX: e.clientX, clientY: e.clientY } : null);
  }

  _onUp(e) {
    if (!this.circuit || !this.downInfo) return;
    const moved = Math.hypot(e.clientX - this.downInfo.x, e.clientY - this.downInfo.y) > 5;
    const hit = this.downInfo.hit;
    const drag = this.drag;
    this.drag = null;
    this.controls.enabled = true;
    this.downInfo = null;
    if (drag?.moved) {
      this.cb.onMoved?.(drag.id);
      return;
    }
    if (moved) return; // kamera döndürüldü

    if (this.mode === 'select') {
      if (!hit) return this.select(null);
      if (hit.kind === 'comp') {
        const c = this.circuit.getComponent(hit.id);
        const already = this.selected?.kind === 'comp' && this.selected.id === hit.id;
        this.select({ kind: 'comp', id: hit.id });
        if (c.type === 'switch' && already) this.cb.onToggleSwitch?.(c.id);
      } else {
        this.select({ kind: 'wire', id: hit.id });
      }
    } else if (this.mode === 'wire') {
      let term = null;
      if (hit?.kind === 'comp') term = { id: hit.id, t: hit.term ?? this._nearestTerm(hit.id, hit.point) };
      else if (hit?.kind === 'wire') {
        // Kabloya tıklandı: kablonun tıklanan noktaya en yakın ucunu kullan
        const w = this.circuit.getWire(hit.id);
        const d = (end) => {
          const p = this.circuit.terminalPos(this.circuit.getComponent(end.id), end.t);
          return (p.x - hit.point.x) ** 2 + (p.z - hit.point.z) ** 2;
        };
        term = { ...(d(w.a) <= d(w.b) ? w.a : w.b) };
      } else if (!hit) {
        // Boş tahtaya tıklama: yeni bağlantı noktası oluştur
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
        this.pendingTerm = term;
        this.cb.onStatus?.('Kablonun ikinci ucunu seçin (iptal: Esc).');
      } else {
        const a = this.pendingTerm;
        this.pendingTerm = term;
        this.previewLine.visible = false;
        this.cb.onConnect?.(a, term);
        this.cb.onStatus?.('Kablo eklendi. Devam etmek için bir sonraki terminali seçin ya da Esc.');
      }
    } else if (this.mode === 'probe') {
      let key = null;
      let pos = null;
      if (hit?.kind === 'comp') {
        const t = hit.term ?? this._nearestTerm(hit.id, hit.point);
        const c = this.circuit.getComponent(hit.id);
        key = termKey(c.id, t);
        const p = this.circuit.terminalPos(c, t);
        pos = new THREE.Vector3(p.x, WIRE_Y, p.z);
      } else if (hit?.kind === 'wire') {
        const w = this.circuit.getWire(hit.id);
        key = termKey(w.a.id, w.a.t);
        pos = hit.point.clone();
      }
      if (!key) return;
      if (this.probe.length >= 2) this.probe = [];
      const name = probeName(this.circuit, key);
      this.probe.push({ key, pos, name });
      this.probeMarkers.forEach((m, i) => {
        const p = this.probe[i];
        m.visible = !!p;
        if (p) m.position.set(p.pos.x, p.pos.y + 0.55, p.pos.z);
      });
      this._updateProbeReading();
    }
  }

  cancel() {
    this.pendingTerm = null;
    this.previewLine.visible = false;
    if (this.mode === 'probe') this.clearProbe();
  }

  // ---------------------------------------------------------------- animasyon

  _tick() {
    const dt = Math.min(0.05, this.clock.getDelta());
    this.controls.update();
    const res = this.circuit?.result;
    if (this.circuit) {
      for (const c of this.circuit.components) {
        const obj = this.compObjs.get(c.id);
        if (obj) updateComponentVisual(obj, c, res?.comp.get(c.id), dt, this.maxCurrent || 0);
      }
    }
    this._updateParticles(dt, res);
    const t = performance.now() / 1000;
    this.selRing.material.opacity = 0.6 + 0.3 * Math.sin(t * 4);
    this.renderer.render(this.scene, this.camera);
    this.labelRenderer.render(this.scene, this.camera);
  }

  _updateParticles(dt, res) {
    const inst = this.particles;
    if (!res || !this.showFlow) {
      inst.count = 0;
      return;
    }
    const maxI = this.maxCurrent || 0;
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    let idx = 0;
    for (const k of this.conductors) {
      const I = k.kind === 'wire' ? res.wire.get(k.id) : res.comp.get(k.id)?.I;
      if (I == null || Math.abs(I) < 1e-6 || maxI <= 0) continue;
      const ratio = Math.min(1, Math.abs(I) / maxI);
      const speed = Math.sign(I) * (0.4 + 3.6 * ratio);
      const L = k.path.length;
      if (L < 1e-6) continue;
      k.travel = (k.travel + speed * dt) % PARTICLE_SPACING;
      const n = Math.floor(L / PARTICLE_SPACING);
      for (let i = 0; i <= n && idx < MAX_PARTICLES; i++) {
        let s = i * PARTICLE_SPACING + k.travel;
        if (s < 0) s += PARTICLE_SPACING;
        if (s > L) continue;
        k.path.at(s, p);
        m.makeScale(0.6 + ratio * 0.6, 0.6 + ratio * 0.6, 0.6 + ratio * 0.6);
        m.setPosition(p.x, p.y + 0.02, p.z);
        inst.setMatrixAt(idx++, m);
      }
    }
    inst.count = idx;
    inst.instanceMatrix.needsUpdate = true;
  }

}

// ---------------------------------------------------------------- yardımcılar

function snap(v) {
  return Math.round(v / GRID) * GRID;
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function probeName(circuit, key) {
  const [id, t] = key.split(':');
  const c = circuit.getComponent(id);
  if (!c) return key;
  if (c.type === 'junction') return `${c.label}`;
  if (c.type === 'battery') return `${c.label} ${t === '0' ? '(+)' : '(−)'}`;
  return `${c.label} ucu ${Number(t) + 1}`;
}

function voltageColor(t) {
  // 0 V: mavi → yüksek gerilim: kırmızı
  const c = new THREE.Color();
  c.setHSL((1 - t) * 0.66, 0.85, 0.5);
  return c;
}

function wireGeometry(pts) {
  // Köşeleri hafifçe yuvarlatılmış tüp
  const path = new THREE.CurvePath();
  const r = 0.25;
  const P = pts;
  let start = P[0].clone();
  for (let i = 1; i < P.length; i++) {
    const cur = P[i];
    if (i < P.length - 1) {
      const next = P[i + 1];
      const dIn = cur.clone().sub(P[i - 1]);
      const dOut = next.clone().sub(cur);
      const rr = Math.min(r, dIn.length() / 2, dOut.length() / 2);
      const a = cur.clone().sub(dIn.normalize().multiplyScalar(rr));
      const b = cur.clone().add(dOut.normalize().multiplyScalar(rr));
      if (start.distanceTo(a) > 1e-4) path.add(new THREE.LineCurve3(start, a));
      path.add(new THREE.QuadraticBezierCurve3(a, cur.clone(), b));
      start = b;
    } else if (start.distanceTo(cur) > 1e-4) {
      path.add(new THREE.LineCurve3(start, cur.clone()));
    }
  }
  if (path.curves.length === 0) path.add(new THREE.LineCurve3(P[0].clone(), P[0].clone().add(new THREE.Vector3(0.001, 0, 0))));
  const segs = Math.max(8, Math.ceil(path.getLength() * 6));
  return new THREE.TubeGeometry(path, segs, 0.07, 10, false);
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

function makeBoardTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f5132';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 64, 64);
  ctx.fillStyle = '#8a7440';
  ctx.beginPath();
  ctx.arc(32, 32, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a2e1e';
  ctx.beginPath();
  ctx.arc(32, 32, 2.5, 0, Math.PI * 2);
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
