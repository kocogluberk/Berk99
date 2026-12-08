// Tesisat önizlemesi: Tesisat sekmesindeki hesaplayıcıya girilen değerlerle mekânı 3B canlandırır.
//  lux    → oda, tavandaki armatür ızgarası, çalışma düzleminde aydınlık haritası (lx) + ölçek için masa ve insan
//  line   → linye: pano, kablo güzergâhı (gerilim düşümüne göre renk, akan akım), lambalar / prizler / cihaz
//  cable  → panodan yüke kablo: kesite göre kalınlık, damar renkleri, gerilim düşümü
//  demand → daire planı: odalara dağılmış lambalar, prizler ve sabit cihazlar
//  energy → gün döngüsü: lambalar akşam yanar, sayaç kWh ve fatura biriktirir
// Masaüstünde sahne alanını, Android yatayda panelin sağını kaplar; telefonda hesaplayıcıların üstünde durur.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { luxGrid, lampGrid, heatRGB, dropColor, pathLength, pointAt, lineLayout, apartmentLayout, lampsOn, onHoursUntil, daylight, clockText } from './room-model.js';

const nf = (x, d = 1) => (Number.isFinite(x) ? x.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const LAMP_COLOR = { incandescent: '#ffb35c', halogen: '#ffd08a', cfl: '#f3f1e4', led: '#fff4e2', other: '#fff4e2' };
const DAY_S = 16; // enerji görünümünde bir gün kaç saniyede geçer

/** Kenarlı yazı etiketi (her zaman önde) */
function label(text, { h = 0.3, color = '#eef1ff', bg = 'rgba(16,19,44,0.82)', border = 'rgba(140,150,255,0.45)' } = {}) {
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d');
  const fs = 44;
  ctx.font = `600 ${fs}px system-ui, sans-serif`;
  const w = Math.ceil(ctx.measureText(text).width) + 36;
  cv.width = w;
  cv.height = fs + 26;
  ctx.font = `600 ${fs}px system-ui, sans-serif`;
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect?.(2, 2, w - 4, cv.height - 4, 16);
  if (!ctx.roundRect) ctx.rect(2, 2, w - 4, cv.height - 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 18, cv.height / 2 + 2);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.scale.set((h * cv.width) / cv.height, h, 1);
  sp.renderOrder = 20;
  return sp;
}

let glowTex = null;
function glowTexture() {
  if (glowTex) return glowTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(cv);
  return glowTex;
}

function woodTexture() {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext('2d');
  for (let i = 0; i < 8; i++) {
    const l = 62 + ((i * 37) % 9);
    ctx.fillStyle = `hsl(32, 34%, ${l}%)`;
    ctx.fillRect(0, i * 32, 256, 32);
    ctx.fillStyle = 'rgba(80,50,20,0.18)';
    ctx.fillRect(0, i * 32, 256, 1.5);
    ctx.fillRect(((i * 97) % 200) + 20, i * 32, 1.5, 32);
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Yolu izleyen boru; u koordinatı boyunca başlangıç → bitiş renk geçişi */
function gradientTube(pts, radius, c0, c1) {
  const path = new THREE.CurvePath();
  for (let i = 1; i < pts.length; i++) {
    const a = new THREE.Vector3(...pts[i - 1]);
    const b = new THREE.Vector3(...pts[i]);
    if (a.distanceTo(b) > 1e-4) path.add(new THREE.LineCurve3(a, b));
  }
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 4;
  const ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, c0);
  g.addColorStop(1, c1);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 4);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const segs = Math.max(24, Math.round(pathLength(pts) * 12));
  const geo = new THREE.TubeGeometry(path, segs, radius, 8, false);
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: 0x111111, emissiveMap: tex, emissiveIntensity: 0.35 }));
}

export class RoomSim {
  /**
   * @param o { pane: #pane-install, stage: #stage, setup: #setup, app: #app, isPhone(): bool, t(s) }
   */
  constructor(o) {
    this.o = o;
    this.t = o.t || ((s) => s);
    this.data = null;
    this.hidden = false; // kullanıcı kapattı
    this.el = document.createElement('section');
    this.el.className = 'room-sim';
    this.el.setAttribute('aria-label', this.t('Mekân önizlemesi'));
    this.el.innerHTML = `
      <header class="rs-head">
        <b class="rs-title">🏠 ${esc(this.t('Mekân önizlemesi'))}</b>
        <span class="rs-sub"></span>
        <span class="rs-tools">
          <button type="button" class="small ghost rs-heat" aria-pressed="true" title="${esc(this.t('Zeminde aydınlık haritasını göster / gizle'))}">🌡 ${esc(this.t('Isı haritası'))}</button>
          <button type="button" class="small ghost rs-fit" title="${esc(this.t('Görünümü sığdır'))}">⤢</button>
          <button type="button" class="small ghost rs-close" title="${esc(this.t('Önizlemeyi kapat'))}">✕</button>
        </span>
      </header>
      <div class="rs-view"><canvas></canvas><div class="rs-legend"></div><p class="rs-empty" hidden></p></div>`;
    this.reopen = document.createElement('button');
    this.reopen.type = 'button';
    this.reopen.className = 'small rs-reopen';
    this.reopen.textContent = `🏠 ${this.t('Mekân önizlemesini göster')}`;
    this.reopen.hidden = true;
    this.canvas = this.el.querySelector('canvas');
    this.legend = this.el.querySelector('.rs-legend');
    this.sub = this.el.querySelector('.rs-sub');
    this.emptyEl = this.el.querySelector('.rs-empty');
    this.heatBtn = this.el.querySelector('.rs-heat');
    this.heat = true;
    this.heatBtn.addEventListener('click', () => {
      this.heat = !this.heat;
      this.heatBtn.setAttribute('aria-pressed', this.heat);
      this.build();
    });
    this.el.querySelector('.rs-fit').addEventListener('click', () => this.fit());
    this.el.querySelector('.rs-close').addEventListener('click', () => {
      this.hidden = true;
      this.sync();
    });
    this.reopen.addEventListener('click', () => {
      this.hidden = false;
      this.sync();
    });
    document.body.appendChild(this.el);
    const sync = () => this.sync();
    new MutationObserver(sync).observe(o.app, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(sync).observe(o.pane, { attributes: true, attributeFilter: ['hidden'] });
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(sync);
      ro.observe(o.setup);
      ro.observe(o.stage);
    }
    window.addEventListener('resize', sync);
    document.addEventListener('visibilitychange', sync);
    this.sync();
  }

  /** ToolsPanel'den: etkin hesaplayıcının sonucu */
  update(calc, vals, res) {
    const sim = res?.sim || null;
    const same = this.data && sim && this.data.kind === sim.kind;
    this.data = sim;
    this.calcTitle = calc?.title || '';
    if (!this.renderer) return this.sync();
    this.build(!same);
  }

  // ------------------------------------------------------------ yerleşim

  sync() {
    const o = this.o;
    const paneOn = !o.pane.hidden;
    const phone = o.isPhone?.();
    const drawer = o.app.classList.contains('drawer-open');
    let mode = 'off';
    let rect = null;
    if (paneOn && !document.hidden) {
      if (phone) mode = 'inline';
      else if (drawer) {
        const s = o.setup.getBoundingClientRect();
        const st = o.stage.getBoundingClientRect();
        if (st.width > 200 && st.left >= s.right - 2) rect = { left: st.left, top: st.top, width: st.width, height: st.height };
        else {
          const right = window.innerWidth - Math.max(8, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sair')) || 8);
          const w = right - (s.right + 10);
          if (w >= 240) rect = { left: s.right + 10, top: s.top, width: w, height: s.height };
        }
        mode = rect ? 'side' : 'inline';
      }
    }
    if (mode !== 'off' && this.hidden) {
      this.el.hidden = true;
      this.placeReopen(mode, rect);
      return this.setActive(false);
    }
    this.reopen.hidden = true;
    if (mode === 'off') {
      this.el.hidden = true;
      return this.setActive(false);
    }
    this.el.hidden = false;
    if (mode === 'inline') {
      const host = o.pane.querySelector('.tools') || o.pane;
      const after = host.querySelector('.pane-title')?.nextElementSibling;
      if (this.el.parentElement !== host) host.insertBefore(this.el, after || host.firstChild);
      this.el.classList.add('inline');
      this.el.style.cssText = '';
    } else {
      if (this.el.parentElement !== document.body) document.body.appendChild(this.el);
      this.el.classList.remove('inline');
      Object.assign(this.el.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
    }
    this.setActive(true);
  }

  placeReopen(mode, rect) {
    this.reopen.hidden = false;
    if (mode === 'inline') {
      const host = this.o.pane.querySelector('.tools') || this.o.pane;
      const after = host.querySelector('.pane-title')?.nextElementSibling;
      if (this.reopen.parentElement !== host) host.insertBefore(this.reopen, after || host.firstChild);
      this.reopen.classList.add('inline');
      this.reopen.style.cssText = '';
    } else {
      if (this.reopen.parentElement !== document.body) document.body.appendChild(this.reopen);
      this.reopen.classList.remove('inline');
      Object.assign(this.reopen.style, { left: `${rect.left + 12}px`, top: `${rect.top + 12}px` });
    }
  }

  setActive(on) {
    if (on && !this.renderer) this.init();
    this.active = on;
    if (on) {
      this.resize();
      if (!this.raf) this.loop();
    }
  }

  // ------------------------------------------------------------ Three.js

  init() {
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
    } catch {
      this.renderer = null;
      this.emptyEl.hidden = false;
      this.emptyEl.textContent = this.t('Bu cihazda 3B önizleme açılamadı.');
      return;
    }
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.05, 200);
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = Math.PI * 0.47;
    this.controls.addEventListener('change', () => (this.dirty = true));
    // kullanıcı kamerayı oynatmadıkça pencere boyutu değişince görünüm yeniden sığdırılır
    this.controls.addEventListener('start', () => (this.userMoved = true));
    this.hemi = new THREE.HemisphereLight(0xdfe6ff, 0x3a2f28, 1.1);
    this.sun = new THREE.DirectionalLight(0xffffff, 0.9);
    this.sun.position.set(4, 9, 6);
    this.scene.add(this.hemi, this.sun);
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.wood = woodTexture();
    this.clock = 17;
    this.lastT = performance.now();
    this.build(true);
  }

  resize() {
    if (!this.renderer) return;
    const r = this.canvas.parentElement.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width));
    const h = Math.max(1, Math.round(r.height));
    if (this.size?.[0] === w && this.size?.[1] === h) return;
    this.size = [w, h];
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (!this.userMoved) this.fit();
    this.dirty = true;
  }

  loop() {
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      if (!this.active || !this.renderer) return;
      this.resize();
      const now = performance.now();
      const dt = Math.min(0.1, (now - this.lastT) / 1000);
      this.lastT = now;
      this.controls.update();
      if (this.animate) this.animate(dt);
      this.cutaway();
      if (this.dirty || this.animate) {
        this.renderer.render(this.scene, this.camera);
        this.dirty = false;
      }
      this.loop();
    });
  }

  /** Kameraya bakan duvarları gizle (kesit / "bebek evi" görünümü) */
  cutaway() {
    if (!this.walls) return;
    const c = this.camera.position;
    for (const w of this.walls) {
      const n = w.userData.out;
      const show = (c.x - w.position.x) * n.x + (c.z - w.position.z) * n.z < 0;
      if (w.visible !== show) {
        w.visible = show;
        this.dirty = true;
      }
    }
  }

  clear() {
    this.root.traverse((m) => {
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mt of mats) {
        if (mt.map && mt.map !== this.wood && mt.map !== glowTex) mt.map.dispose();
        mt.dispose();
      }
    });
    this.root.clear();
    this.walls = [];
    this.animate = null;
  }

  fit() {
    const b = this.bounds || { L: 5, W: 4, H: 2.8 };
    const span = Math.max(b.L, b.W, 3);
    // odanın sınır küresi görüş açısına sığsın (dar / dikey pencerede yatay açı belirler)
    const r = 0.5 * Math.hypot(b.L, b.W, b.H);
    const v = THREE.MathUtils.degToRad(this.camera.fov);
    const hfov = 2 * Math.atan(Math.tan(v / 2) * this.camera.aspect);
    const dist = (r / Math.sin(Math.min(v, hfov) / 2)) * 1.02;
    const dir = new THREE.Vector3(0.38, 0.78, 0.82).normalize();
    // hedef biraz aşağıda: oda ekranın üst kısmına çıkar, alttaki bilgi kutusuyla çakışmaz
    this.controls.target.set(0, -b.H * 0.3, b.W * 0.08);
    this.camera.position.copy(this.controls.target).addScaledVector(dir, dist);
    this.controls.minDistance = 1;
    this.controls.maxDistance = span * 4;
    this.controls.update();
    this.dirty = true;
  }

  build(refit = false) {
    if (!this.renderer) return;
    this.clear();
    const d = this.data;
    this.emptyEl.hidden = !!d;
    this.heatBtn.hidden = d?.kind !== 'lux';
    this.legend.hidden = !d;
    if (!d) {
      this.emptyEl.textContent = this.t('Bir hesaplayıcı aç ve değerleri gir; mekân burada canlanır.');
      this.sub.textContent = '';
      this.bounds = { L: 5, W: 4, H: 2.8 };
      this.dirty = true;
      return;
    }
    this.sub.textContent = this.calcTitle ? this.t(this.calcTitle) : '';
    this.scene.background = new THREE.Color(0x111428);
    this.hemi.intensity = 1.1;
    this.sun.intensity = 0.9;
    ({ lux: this.buildLux, line: this.buildLine, cable: this.buildCable, demand: this.buildDemand, energy: this.buildEnergy })[d.kind]?.call(this, d);
    if (refit || !this.fitted) {
      this.userMoved = false;
      this.fit();
    }
    this.fitted = true;
    this.dirty = true;
  }

  // ------------------------------------------------------------ yapı taşları

  room(L, W, H, { floor = null, wallH = H, color = 0xd9dce6 } = {}) {
    const g = new THREE.Group();
    const fm = floor || new THREE.MeshStandardMaterial({ map: this.wood, roughness: 0.8 });
    if (!floor) this.wood.repeat.set(L / 2, W / 2);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(L, W), fm);
    f.rotation.x = -Math.PI / 2;
    g.add(f);
    const wm = new THREE.MeshStandardMaterial({ color, roughness: 0.92, side: THREE.DoubleSide });
    const walls = [
      [L, [0, wallH / 2, -W / 2], 0, new THREE.Vector3(0, 0, -1)],
      [L, [0, wallH / 2, W / 2], Math.PI, new THREE.Vector3(0, 0, 1)],
      [W, [-L / 2, wallH / 2, 0], Math.PI / 2, new THREE.Vector3(-1, 0, 0)],
      [W, [L / 2, wallH / 2, 0], -Math.PI / 2, new THREE.Vector3(1, 0, 0)],
    ];
    for (const [len, pos, ry, out] of walls) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(len, wallH), wm);
      m.position.set(...pos);
      m.rotation.y = ry;
      m.userData.out = out;
      g.add(m);
      this.walls.push(m);
    }
    // taban çizgisi: duvar gizlense de odanın sınırı görünsün
    const edge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(L, 0.001, W)),
      new THREE.LineBasicMaterial({ color: 0x8b93c9 }),
    );
    edge.position.y = 0.005;
    g.add(edge);
    this.root.add(g);
    this.bounds = { L, W, H };
    this.labelScale = Math.min(2.4, Math.max(1, Math.max(L, W) / 5.5));
    return g;
  }

  lamp(x, y, z, { color = '#fff4e2', on = true, cone = 0, r = 0.16 } = {}) {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.035, 24), new THREE.MeshBasicMaterial({ color: on ? color : '#777b88' }));
    g.add(disc);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: on ? 0.9 : 0 }));
    glow.scale.set(r * 4.5, r * 4.5, 1);
    g.add(glow);
    if (cone > 0) {
      // zeminde yumuşak ışık havuzu (lambanın yüksekliği kadar yarıçap)
      const pool = new THREE.Mesh(
        new THREE.PlaneGeometry(cone * 2.2, cone * 2.2),
        new THREE.MeshBasicMaterial({ map: glowTexture(), color, transparent: true, opacity: on ? 0.32 : 0, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      pool.rotation.x = -Math.PI / 2;
      pool.position.y = -cone + 0.012;
      g.add(pool);
      g.userData.cone = pool;
    }
    g.position.set(x, y, z);
    g.userData.disc = disc;
    g.userData.glow = glow;
    g.userData.color = color;
    this.root.add(g);
    return g;
  }

  setLamp(g, on) {
    g.userData.disc.material.color.set(on ? g.userData.color : '#777b88');
    g.userData.glow.material.opacity = on ? 0.9 : 0;
    if (g.userData.cone) g.userData.cone.material.opacity = on ? 0.32 : 0;
  }

  box(w, h, d, color, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
    m.position.set(x, y + h / 2, z);
    this.root.add(m);
    return m;
  }

  tag(text, x, y, z, o = {}) {
    const s = label(text, { ...o, h: (o.h || 0.3) * (this.labelScale || 1) });
    s.position.set(x, y, z);
    this.root.add(s);
    return s;
  }

  /** Ölçek için masa ve 1,75 m'lik insan silueti */
  furniture(x, z, work = 0.75) {
    this.box(1.2, 0.04, 0.7, 0x8a6a4a, x, work - 0.04, z);
    for (const [dx, dz] of [
      [-0.55, -0.3],
      [0.55, -0.3],
      [-0.55, 0.3],
      [0.55, 0.3],
    ])
      this.box(0.04, work - 0.04, 0.04, 0x5b4430, x + dx, 0, z + dz);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 1.15, 6, 12), new THREE.MeshStandardMaterial({ color: 0x6d7bd8, roughness: 0.7 }));
    body.position.set(x + 1.0, 0.17 + 1.15 / 2, z + 0.1);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe9c5a5, roughness: 0.7 }));
    head.position.set(x + 1.0, 1.63, z + 0.1);
    this.root.add(body, head);
  }

  panel(x, y, z, ry = Math.PI / 2) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.12), new THREE.MeshStandardMaterial({ color: 0xe8e9ee, roughness: 0.5 }));
    g.add(b);
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.03), new THREE.MeshStandardMaterial({ color: i === 1 ? 0x4f6bff : 0x333844 }));
      s.position.set(-0.13 + i * 0.087, 0.06, 0.07);
      g.add(s);
    }
    g.position.set(x, y, z);
    g.rotation.y = ry;
    this.root.add(g);
    return g;
  }

  /** Yol boyunca akan akım noktacıkları */
  flow(pts, count, speed, color = '#9ff2ff') {
    const total = pathLength(pts);
    const dots = [];
    const mat = new THREE.MeshBasicMaterial({ color });
    const geo = new THREE.SphereGeometry(0.035, 8, 6);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.userData.s = (i / count) * total;
      this.root.add(m);
      dots.push(m);
    }
    return (dt) => {
      for (const m of dots) {
        m.userData.s = (m.userData.s + dt * speed) % total;
        m.position.set(...pointAt(pts, m.userData.s));
      }
    };
  }

  legendHTML(rows, extra = '') {
    this.legend.innerHTML = `${rows.map(([k, v, cls]) => `<div class="rs-row${cls ? ` ${cls}` : ''}"><span>${esc(this.t(k))}</span><b>${esc(v)}</b></div>`).join('')}${extra}`;
  }

  // ------------------------------------------------------------ 1) oda aydınlatması

  buildLux(d) {
    const { L, W, H, nx, ny, flux, work, Eact, E } = d;
    const g = luxGrid({ L, W, H, nx, ny, flux, work, Eact });
    let floor = null;
    if (this.heat) {
      const cv = document.createElement('canvas');
      cv.width = g.nx;
      cv.height = g.nz;
      const ctx = cv.getContext('2d');
      const img = ctx.createImageData(g.nx, g.nz);
      const top = Math.max(g.max, E * 1.25);
      for (let i = 0; i < g.vals.length; i++) {
        const [r, gg, b] = heatRGB(g.vals[i] / top);
        img.data.set([r, gg, b, 255], i * 4);
      }
      ctx.putImageData(img, 0, 0);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.magFilter = THREE.LinearFilter;
      floor = new THREE.MeshBasicMaterial({ map: tex });
    }
    this.room(L, W, H, { floor });
    // armatür sayısı büyükse ışık konileri kalabalık yapmasın
    const many = nx * ny > 16;
    for (const [x, z] of lampGrid(L, W, nx, ny)) this.lamp(x, H - 0.02, z, { cone: many || this.heat ? 0 : H - 0.05, r: Math.min(0.2, Math.max(0.08, Math.min(L / nx, W / ny) * 0.16)) });
    if (L >= 2.6 && W >= 2) this.furniture(-Math.min(0.6, L * 0.12), 0, work);
    this.tag(`${nf(L, 2)} m`, 0, 0.05, W / 2 + 0.35, { h: 0.26 });
    this.tag(`${nf(W, 2)} m`, L / 2 + 0.45, 0.05, 0, { h: 0.26 });
    this.tag(`${nf(H, 2)} m`, -L / 2 - 0.1, H / 2, W / 2 + 0.1, { h: 0.24 });
    this.tag(`${nx} × ${ny} = ${nx * ny} ${this.t('armatür')}`, 0, H + 0.35, 0, { h: 0.3 });
    const bar = Array.from({ length: 6 }, (_, i) => `rgb(${heatRGB(i / 5).join(',')})`).join(',');
    const top = Math.max(g.max, E * 1.25);
    this.legendHTML(
      [
        ['Hedef', `${nf(E, 0)} lx`],
        ['Ortalama', `${nf(g.avg, 0)} lx`, g.avg >= E * 0.95 ? 'rs-ok' : 'rs-warn'],
        ['En düşük / en yüksek', `${nf(g.min, 0)} / ${nf(g.max, 0)} lx`],
        ['Düzgünlük (Emin/Eort)', nf(g.u0, 2), g.u0 >= 0.6 ? 'rs-ok' : 'rs-warn'],
        ['Toplam güç', `${nf(d.P, 0)} W`],
      ],
      this.heat
        ? `<div class="rs-scale"><i style="background:linear-gradient(90deg,${bar})"></i><span>0</span><span>${nf(top / 2, 0)}</span><span>${nf(top, 0)} lx</span></div><p class="rs-note">${esc(this.t('Renkler 0,75 m çalışma düzlemindeki aydınlığı gösterir.'))}</p>`
        : '',
    );
  }

  // ------------------------------------------------------------ 2) linye

  buildLine(d) {
    const lay = lineLayout(d);
    const { L, W, H } = lay;
    this.room(L, W, H);
    this.panel(...lay.panel);
    this.tag(`${this.t('Pano')} · B${d.In}`, lay.panel[0] + 0.2, lay.panel[1] + 0.55, lay.panel[2], { h: 0.26 });
    const endCol = dropColor(d.drop, d.limit);
    const r = 0.018 + 0.006 * Math.sqrt(d.S);
    this.root.add(gradientTube(lay.path, r, '#22c55e', endCol));
    const lamps = [];
    for (const q of lay.points) {
      if (q.kind === 'lamp') lamps.push(this.lamp(q.p[0], q.p[1], q.p[2], { cone: lay.points.length <= 9 ? H - 0.05 : 0, r: 0.14 }));
      else if (q.kind === 'socket') {
        const s = this.box(0.09, 0.09, 0.025, 0xf4f4f6, q.p[0], q.p[1] - 0.045, q.p[2]);
        s.rotation.y = q.face === 1 ? Math.PI / 2 : 0;
      } else {
        this.box(0.6, 0.85, 0.6, 0xc9ced8, q.p[0], 0, q.p[2]);
        this.box(0.5, 0.35, 0.02, 0x20242c, q.p[0], 0.3, q.p[2] + 0.31);
      }
    }
    const end = lay.path[lay.path.length - 1];
    this.tag(`%${nf(d.drop, 2)}${d.drop > d.limit ? ' ⚠' : ''}`, end[0], end[1] + 0.35, end[2], { h: 0.28, border: endCol });
    this.tag(`3 × ${nf(d.S, 1)} mm² · ${nf(d.len, 0)} m`, 0, H + 0.3, -W / 2, { h: 0.26 });
    // akım hızı: akımla orantılı (görsel)
    this.animate = this.flow(lay.path, Math.min(60, Math.round(pathLength(lay.path) * 4)), 0.4 + Math.min(3, d.I * 0.25));
    const kind = { light: 'Aydınlatma linyesi', socket: 'Priz linyesi', special: 'Özel hat' }[d.type];
    this.legendHTML([
      ['Devre', this.t(kind)],
      ['Toplam güç', `${nf(d.P, 0)} W`],
      ['Akım', `${nf(d.I, 2)} A`],
      ['Sigorta / kablo', `B${d.In} · 3×${nf(d.S, 1)} mm²`],
      ['Gerilim düşümü', `%${nf(d.drop, 2)} / sınır %${nf(d.limit, 1)}`, d.drop <= d.limit ? 'rs-ok' : 'rs-warn'],
    ], `<p class="rs-note">${esc(this.t('Kablo rengi panodan uca gerilim düşümünü, akan noktalar akımı gösterir. Oda ölçüsü hat uzunluğuna göre temsilîdir.'))}</p>`);
  }

  // ------------------------------------------------------------ 3) kablo

  buildCable(d) {
    const vis = Math.min(14, Math.max(4, d.len * 0.5));
    const L = vis + 2;
    const W = 2.2;
    const H = 2.6;
    this.room(L, W, H, { wallH: 0.6 });
    const x0 = -L / 2 + 0.3;
    const x1 = L / 2 - 0.9;
    this.panel(x0 - 0.2, 1.2, 0, Math.PI / 2);
    this.tag(`${this.t('Pano')}${d.In ? ` · ${d.In} A` : ''}`, x0, 1.75, 0, { h: 0.26 });
    const ok = d.S != null;
    const endCol = ok ? dropColor(d.drop, d.limit) : '#ef4444';
    const S = d.S || 1.5;
    const r = 0.025 + 0.012 * Math.sqrt(S);
    const pts = [
      [x0, 1.0, 0],
      [x0, 0.06, 0],
      [x1, 0.06, 0],
      [x1, 0.45, 0],
    ];
    this.root.add(gradientTube(pts, r, '#22c55e', endCol));
    // panodan çıkan uçta damarlar (tek faz: L N PE · üç faz: L1 L2 L3 N PE)
    const cores = d.phase === 3 ? ['#7a4a26', '#1f2125', '#8a8f98', '#2f6fdc', '#9bc53d'] : ['#7a4a26', '#2f6fdc', '#9bc53d'];
    cores.forEach((c, i) => {
      const a = (i / cores.length) * Math.PI * 2;
      const off = [Math.cos(a) * r * 1.8, Math.sin(a) * r * 1.8];
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.35, 10), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
      m.position.set(x0 + off[0], 1.17, off[1]);
      this.root.add(m);
    });
    const load = this.box(0.7, 0.9, 0.6, 0xc9ced8, x1 + 0.45, 0, 0);
    load.material.emissive = new THREE.Color(endCol).multiplyScalar(0.12);
    this.tag(`${nf(d.P / 1000, 2)} kW`, x1 + 0.45, 1.25, 0, { h: 0.28 });
    this.tag(`${nf(d.len, 1)} m${vis < d.len ? ` (${this.t('kısaltılmış')})` : ''}`, (x0 + x1) / 2, 0.35, W / 2 - 0.2, { h: 0.26 });
    this.tag(ok ? `${nf(S, 1)} mm² · %${nf(d.drop, 2)}` : this.t('Uygun kesit yok'), (x0 + x1) / 2, 0.75, 0, { h: 0.28, border: endCol });
    this.animate = this.flow(pts, Math.round(pathLength(pts) * 5), 0.4 + Math.min(4, d.I * 0.08));
    this.legendHTML([
      ['Akım', `${nf(d.I, 2)} A`],
      ['Sigorta', d.In ? `${d.In} A` : '—'],
      ['Kesit', ok ? `${nf(S, 1)} mm² ${d.mat === 'al' ? 'Al' : 'Cu'}` : '—'],
      ['Gerilim düşümü', ok ? `%${nf(d.drop, 2)} / sınır %${nf(d.limit, 1)}` : '—', ok && d.drop <= d.limit ? 'rs-ok' : 'rs-warn'],
      ['Damarlar', d.phase === 3 ? 'L1 L2 L3 N PE' : 'L N PE'],
    ]);
  }

  // ------------------------------------------------------------ 4) daire

  buildDemand(d) {
    const rooms = apartmentLayout(d);
    const L = 10;
    const W = 8;
    const H = 2.7;
    this.room(L, W, H, { wallH: 1.0, color: 0xc7cbd8 });
    const wm = new THREE.MeshStandardMaterial({ color: 0xb9bfd0, roughness: 0.9 });
    // iç bölmeler (alçak kesit)
    for (const [x0, z0, x1, z1] of [
      [1, -4, 1, 0.5],
      [-5, 0.5, 5, 0.5],
      [0, 0.5, 0, 4],
      [2.5, 0.5, 2.5, 4],
    ]) {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const m = new THREE.Mesh(new THREE.BoxGeometry(x0 === x1 ? 0.08 : len, 1.0, x0 === x1 ? len : 0.08), wm);
      m.position.set((x0 + x1) / 2, 0.5, (z0 + z1) / 2);
      this.root.add(m);
    }
    for (const room of rooms) {
      const [x0, z0, x1, z1] = room.r;
      this.tag(this.t(room.name), (x0 + x1) / 2, 0.25, room.id === 'hall' ? (z0 + z1) / 2 - 0.6 : (z0 + z1) / 2, { h: 0.26, bg: 'rgba(16,19,44,0.6)' });
      for (const [x, z] of room.lampsAt) this.lamp(x, H - 0.3, z, { r: 0.13 });
      for (const p of room.socketsAt) this.box(0.1, 0.1, 0.1, 0xffffff, p[0], p[1] - 0.05, p[2]);
      room.appliances.forEach((a, i) => {
        const cx = (x0 + x1) / 2 + (i - 0.5) * 0.9;
        const cz = z0 + 0.6;
        this.box(0.6, 0.85, 0.55, 0xdde1ea, cx, 0, cz).material.emissive = new THREE.Color(0xff9a3c).multiplyScalar(0.15);
        this.tag(`${this.t(a.name)} ${nf(a.W / 1000, 1)} kW`, cx, 1.25, cz, { h: 0.24 });
      });
    }
    this.panel(4.9, 1.6, 3.3, -Math.PI / 2);
    this.tag(`${this.t('Ana sigorta')} ${d.In ? `${d.In} A` : '—'}`, 4.4, 2.6, 3.3, { h: 0.24 });
    const pct = d.installed > 0 ? Math.round((d.demand / d.installed) * 100) : 0;
    this.legendHTML(
      [
        ['Lamba / priz', `${d.lamps} / ${d.sockets}`],
        ['Kurulu güç', `${nf(d.installed, 2)} kW`],
        ['Talep gücü', `${nf(d.demand, 2)} kW`],
        ['Akım', `${nf(d.I, 1)} A`],
        ['Ana sigorta', d.In ? `${d.In} A` : '—'],
      ],
      `<div class="rs-bars"><div><span>${esc(this.t('Kurulu'))}</span><i style="width:100%"></i></div><div><span>${esc(this.t('Talep'))}</span><i style="width:${pct}%"></i></div></div><p class="rs-note">${esc(this.t('Hepsi aynı anda çalışmadığı için talep, kurulu gücün altında kalır.'))}</p>`,
    );
  }

  // ------------------------------------------------------------ 5) enerji

  buildEnergy(d) {
    const L = 4.5;
    const W = 3.6;
    const H = 2.7;
    this.room(L, W, H);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.1), new THREE.MeshBasicMaterial({ color: 0x87b8ff }));
    win.position.set(0, 1.55, -W / 2 + 0.01);
    this.root.add(win);
    const isLamp = d.type !== 'other';
    const n = Math.min(24, d.count);
    const nx = Math.max(1, Math.round(Math.sqrt((n * L) / W)));
    const ny = Math.max(1, Math.ceil(n / nx));
    const lamps = [];
    const color = LAMP_COLOR[d.type] || '#fff4e2';
    for (let k = 0; k < n; k++) {
      const i = k % nx;
      const j = Math.floor(k / nx);
      if (isLamp) lamps.push(this.lamp(-L / 2 + ((i + 0.5) / nx) * L, H - 0.02, -W / 2 + ((j + 0.5) / ny) * W, { color, r: 0.12 }));
      else {
        const b = this.box(0.4, 0.4, 0.4, 0xdde1ea, -L / 2 + ((i + 0.5) / nx) * L, 0, -W / 2 + ((j + 0.5) / ny) * W);
        lamps.push(b);
      }
    }
    // sayaç
    const meter = this.box(0.3, 0.42, 0.12, 0xf1f2f6, -L / 2 + 0.08, 1.3, W / 2 - 0.5);
    meter.rotation.y = Math.PI / 2;
    const readout = label('0,00 kWh', { h: 0.2 });
    this.labelScale = 1;
    readout.position.set(-L / 2 + 0.3, 1.95, W / 2 - 0.5);
    this.root.add(readout);
    const clock = label('17:00', { h: 0.34 });
    clock.position.set(0, H + 0.4, 0);
    this.root.add(clock);
    const totalW = d.W * d.count;
    let kwh = 0;
    let yesterday = null;
    let lastOn = null;
    let lastText = '';
    let lastClock = '';
    const sky = new THREE.Color();
    const night = new THREE.Color(0x0b1030);
    const day = new THREE.Color(0x8cc0ff);
    const dusk = new THREE.Color(0xff9d5c);
    this.animate = (dt) => {
      const prev = this.clock;
      this.clock = (this.clock + (dt * 24) / DAY_S) % 24;
      if (this.clock < prev) yesterday = (totalW / 1000) * onHoursUntil(24, d.hours);
      const on = lampsOn(this.clock, d.hours);
      kwh = (totalW / 1000) * onHoursUntil(this.clock, d.hours);
      const sun = daylight(this.clock);
      if (sun < 0.35) sky.lerpColors(night, dusk, sun / 0.35);
      else sky.lerpColors(dusk, day, Math.min(1, (sun - 0.35) / 0.4));
      win.material.color.copy(sky);
      const lum = isLamp ? Math.min(1, (d.lm * d.count) / 9000) : 0.2;
      this.hemi.intensity = 0.25 + sun * 0.95 + (on ? lum * 0.7 : 0);
      this.sun.intensity = sun * 0.9;
      this.scene.background.copy(sky).multiplyScalar(0.22);
      if (on !== lastOn) {
        lastOn = on;
        for (const g of lamps) {
          if (isLamp) this.setLamp(g, on);
          else g.material.emissive = new THREE.Color(on ? 0x55ff99 : 0x000000).multiplyScalar(on ? 0.25 : 0);
        }
      }
      const ct = clockText(this.clock);
      if (ct.slice(0, 4) !== lastClock) {
        lastClock = ct.slice(0, 4);
        clock.material.map.dispose();
        const c2 = label(`${ct} ${on ? '💡' : sun > 0 ? '☀' : '🌙'}`, { h: 0.34 });
        clock.material.map = c2.material.map;
        clock.scale.copy(c2.scale);
        c2.material.dispose();
      }
      const txt = `${nf(kwh, 2)} kWh`;
      if (txt !== lastText) {
        lastText = txt;
        readout.material.map.dispose();
        const r2 = label(txt, { h: 0.2 });
        readout.material.map = r2.material.map;
        readout.scale.copy(r2.scale);
        r2.material.dispose();
        this.legend.querySelector('[data-today]')?.replaceChildren(`${txt}${d.price ? ` · ${nf(kwh * d.price, 2)} TL` : ''}`);
        if (yesterday != null) this.legend.querySelector('[data-yday]')?.replaceChildren(`${nf(yesterday, 2)} kWh`);
      }
    };
    const kinds = { led: 'LED lamba', incandescent: 'Akkor ampul', halogen: 'Halojen', cfl: 'Kompakt floresan', other: 'Cihaz' };
    this.legendHTML(
      [
        [this.t(kinds[d.type] || 'Cihaz'), `${d.count} × ${nf(d.W, 0)} W`],
        ['Günde çalışma', `${nf(d.hours, 1)} saat`],
        ['Günlük hesap', `${nf(d.kWhDay, 2)} kWh`],
      ],
      `<div class="rs-row"><span>${esc(this.t('Bugün (canlı)'))}</span><b data-today>0,00 kWh</b></div><div class="rs-row"><span>${esc(this.t('Dün'))}</span><b data-yday>—</b></div><p class="rs-note">${esc(this.t('Bir gün 16 saniyede geçer; lambalar akşam 23:30’da bitecek biçimde yanar.'))}</p>`,
    );
  }
}
