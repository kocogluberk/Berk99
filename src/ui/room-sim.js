// Tesisat önizlemesi: Tesisat sekmesindeki hesaplayıcıya girilen değerlerle mekânı gerçekçi 3B canlandırır.
//  lux      → döşenmiş oda, seçilen armatür modelleri gerçek ışık ve gölgeyle; zeminde aydınlık haritası
//  line     → linye: pano, tesisat bölgelerinden geçen kablo (gerilim düşümüne göre renk, akan akım), lambalar / prizler / cihaz
//  cable    → panodan yüke kablo: kesite göre kalınlık, damar renkleri, gerilim düşümü
//  demand   → daire planı: odalara dağılmış lambalar, prizler ve sabit cihazlar
//  energy   → gün döngüsü: gün ışığı pencereden girer, lambalar akşam yanar, sayaç kWh ve fatura biriktirir
//  fixture  → armatür kataloğu: seçilen model tavanda, ışın açısı konisiyle (oda içinden bakış)
//  socket   → priz kataloğu: duvarda priz, yanında patlatılmış görünüm (kasa, mekanizma, kapak), montaj yüksekliği
// "Tesisat" düğmesi duvarları saydamlaştırır: hangi kablonun nereden geçtiği, buatlar, kasalar ve tesisat bölgeleri görünür.
// Masaüstünde sahne alanını, Android yatayda panelin sağını kaplar; telefonda hesaplayıcıların üstünde durur.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { luxGrid, lampGrid, heatRGB, dropColor, pathLength, pointAt, lineLayout, apartmentLayout, lampsOn, onHoursUntil, daylight, clockText, roomInstall, CIRCUIT_COLORS } from './room-model.js';
import { fixtureById, beamM, FIXTURE_TYPES } from './fixtures.js';
import { socketById } from './sockets.js';
import { socketCount, socketFor } from './install-calcs.js';
import { check, clampIn, clearances, findSpot, footprint, hasPanel, loadFinish, loadSaved, resolveLayout, roomGeo, snapFloor, storeFinish, storeSaved, windowFor } from './room-layout.js';
import { edgeFor, edgeNear, mainEdge, makeShape, offsetPts } from './room-shape.js';
import { EYE, RUN_SPEED, WALK_SPEED, freeAt, moveVector, startSpot, startYaw, stepWalk, walkBlockers } from './room-walk.js';
import {
  cctColor,
  mat,
  wallMat,
  wallTileMat,
  wallSlab,
  doorModel,
  windowModel,
  socketModel,
  flushBox,
  switchModel,
  buatModel,
  panelModel,
  fixtureModel,
  setFixture,
  furnishItems,
  catalogItem,
  FURNITURE_CATALOG,
  FLOOR_OPTIONS,
  WALL_COLORS,
  applyItemEdit,
  itemColor,
  catalogKindOf,
  ITEM_SCALE,
  roomFinish,
  FLOORS,
  FLOOR_SIZE,
  scaleUV,
  parquetTex,
} from './room-props.js';
import { hdAllowed, hdTexture, applyHD, disposeHDSet, dropHD } from '../content/textures.js';
import { ICON } from './icons.js';
import { frameBox } from './frame-box.js';

const nf = (x, d = 1) => (Number.isFinite(x) ? x.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const LAMP_CCT = { incandescent: 2700, halogen: 3000, cfl: 4000, led: 3000, other: 3000 };
const DAY_S = 16; // enerji görünümünde bir gün kaç saniyede geçer
const WALL_T = 0.12;
/** Göz uyumu: ortalama aydınlığa göre pozlama (parlak oda yine biraz daha parlak görünür) */
const exposureFor = (E) => (1.5 * Math.PI) / (Math.max(15, E) ** 0.7 * 200 ** 0.3);

/**
 * Duvar kutusunun UV'sini dünya ölçüsüne çevir (metre / tile): parçalara bölünmüş duvarda (pencere, kapı boşluğu)
 * desen kesintisiz sürer. BoxGeometry yüz sırası: +x, −x, +y, −y, +z, −z (her yüz 4 köşe).
 */
function wallUV(mesh, tile) {
  const g = mesh.geometry;
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  const o = mesh.position;
  for (let i = 0; i < pos.count; i++) {
    const f = Math.floor(i / 4);
    const x = pos.getX(i) + o.x;
    const y = pos.getY(i) + o.y;
    const z = pos.getZ(i) + o.z;
    if (f < 2) uv.setXY(i, (f ? z : -z) / tile, y / tile);
    else if (f < 4) uv.setXY(i, x / tile, z / tile);
    else uv.setXY(i, (f === 4 ? x : -x) / tile, y / tile);
  }
  uv.needsUpdate = true;
  g.userData.hdUV = true;
}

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
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, toneMapped: false }));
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
  glowTex.userData.keep = true;
  return glowTex;
}

/** Çoklu doğru parçasından eğri (TubeGeometry için) */
function polyCurve(pts) {
  const path = new THREE.CurvePath();
  for (let i = 1; i < pts.length; i++) {
    const a = new THREE.Vector3(...pts[i - 1]);
    const b = new THREE.Vector3(...pts[i]);
    if (a.distanceTo(b) > 1e-4) path.add(new THREE.LineCurve3(a, b));
  }
  return path;
}

/** Yolu izleyen boru; u koordinatı boyunca başlangıç → bitiş renk geçişi */
function gradientTube(pts, radius, c0, c1) {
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
  const geo = new THREE.TubeGeometry(polyCurve(pts), segs, radius, 8, false);
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 }));
}

/** Tek renkli kablo borusu */
function cableTube(pts, radius, color, emissive = 0.35) {
  const segs = Math.max(16, Math.round(pathLength(pts) * 10));
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.5, emissive: color, emissiveIntensity: emissive });
  return new THREE.Mesh(new THREE.TubeGeometry(polyCurve(pts), segs, radius, 8, false), m);
}

/** Spiral (koruge) boru dokusu: halkalı, yarı saydam gri */
let ribTex = null;
function conduitTube(pts, radius) {
  if (!ribTex) {
    const cv = document.createElement('canvas');
    cv.width = 32;
    cv.height = 4;
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 32, 0);
    g.addColorStop(0, '#6d737c');
    g.addColorStop(0.5, '#e4e7ec');
    g.addColorStop(1, '#6d737c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 4);
    ribTex = new THREE.CanvasTexture(cv);
    ribTex.colorSpace = THREE.SRGBColorSpace;
    ribTex.wrapS = ribTex.wrapT = THREE.RepeatWrapping;
    ribTex.userData.keep = true;
  }
  const len = pathLength(pts);
  const tex = ribTex.clone();
  tex.userData = {};
  tex.repeat.set(Math.max(1, Math.round(len * 60)), 1);
  tex.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ color: 0xc4c9d1, map: tex, roughness: 0.55, transparent: true, opacity: 0.38, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(polyCurve(pts), Math.max(16, Math.round(len * 10)), radius, 10, false), m);
  mesh.renderOrder = 2;
  return mesh;
}

/** Eşya kataloğu açılır paneli: kategorilere göre düğmeler */
function catalogHTML(t) {
  const e = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ORDER = ['Oturma', 'Masa ve sandalye', 'Yatak odası', 'Çocuk', 'Depolama', 'Mutfak', 'Beyaz eşya', 'Elektrikli cihazlar', 'Hobi ve dekor', 'Duvar'];
  const rank = (c) => (ORDER.includes(c) ? ORDER.indexOf(c) : c === 'Duvar' ? 99 : 50);
  const cats = [...new Set(FURNITURE_CATALOG.map((c) => c.cat))].sort((a, b) => rank(a) - rank(b));
  return `<div class="rs-cat-head"><b>${e(t('Eşya ekle'))}</b><button type="button" class="small ghost rs-cat-x" title="${e(t('Kapat'))}">${ICON.close}</button></div>${cats
    .map((cat) => `<div class="rs-cat-group"><span>${e(t(cat))}</span><div>${FURNITURE_CATALOG.filter((c) => c.cat === cat)
      .map((c) => `<button type="button" class="rs-cat-item" data-kind="${c.kind}"><i>${c.icon}</i>${e(t(c.label))}</button>`)
      .join('')}</div></div>`)
    .join('')}`;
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
        <b class="rs-title">${esc(this.t('Mekân önizlemesi'))}</b>
        <span class="rs-sub"></span>
        <span class="rs-tools">
          <button type="button" class="small ghost rs-heat" aria-pressed="false" title="${esc(this.t('Zeminde aydınlık haritasını göster / gizle'))}">${ICON.heat} <span>${esc(this.t('Isı haritası'))}</span></button>
          <button type="button" class="small ghost rs-wire" aria-pressed="false" title="${esc(this.t('Duvarları saydamlaştır: kablolar nereden geçiyor?'))}">${ICON.wire} <span>${esc(this.t('Tesisat'))}</span></button>
          <button type="button" class="small ghost rs-insp" data-insp="fixture" aria-pressed="false" hidden title="${esc(this.t('Seçili armatürü yakından incele; tekrar basınca odaya döner'))}">${ICON.lamp} <span>${esc(this.t('Armatür'))}</span></button>
          <button type="button" class="small ghost rs-insp" data-insp="socket" aria-pressed="false" hidden title="${esc(this.t('Seçili prizi yakından incele; tekrar basınca odaya döner'))}">${ICON.plug} <span>${esc(this.t('Priz'))}</span></button>
          <button type="button" class="small ghost rs-paint" aria-expanded="false" title="${esc(this.t('Zemin ve duvar rengi'))}">${ICON.palette} <span>${esc(this.t('Renkler'))}</span></button>
          <button type="button" class="small ghost rs-move" aria-pressed="false" hidden title="${esc(this.t('Eşya ekle, taşı, döndür, kaldır'))}">${ICON.sofa} <span>${esc(this.t('Eşyalar'))}</span></button>
          <button type="button" class="small ghost rs-walk" aria-pressed="false" hidden title="${esc(this.t('Odanın içinde bir insan gibi yürü'))}">${ICON.walk} <span>${esc(this.t('Yürü'))}</span></button>
          <button type="button" class="small ghost rs-fit" title="${esc(this.t('Görünümü sığdır'))}" aria-label="${esc(this.t('Görünümü sığdır'))}">${ICON.fit}</button>
          <button type="button" class="small ghost rs-close" title="${esc(this.t('Önizlemeyi kapat'))}">${ICON.close}</button>
        </span>
      </header>
      <div class="rs-view"><canvas></canvas><div class="rs-legend"></div><p class="rs-empty" hidden></p>
        <div class="rs-movebar" hidden>
          <span class="rs-mv-info">${esc(this.t('Bir eşyayı sürükle'))}</span>
          <button type="button" class="small rs-add" aria-expanded="false" title="${esc(this.t('Katalogdan odaya eşya ekle'))}">${ICON.plus} <span>${esc(this.t('Eşya ekle'))}</span></button>
          <button type="button" class="small rs-del" disabled title="${esc(this.t('Seçili eşyayı odadan kaldır (Del)'))}">${ICON.trash} <span>${esc(this.t('Kaldır'))}</span></button>
          <button type="button" class="small rs-rot" disabled title="${esc(this.t('Seçili eşyayı 90° döndür (R)'))}">${ICON.rotate} <span>${esc(this.t('Döndür'))}</span></button>
          <span class="rs-edit" hidden>
            <label class="rs-ed-color" title="${esc(this.t('Seçili eşyanın rengi'))}">${ICON.palette}<input type="color" class="rs-color" value="#888888" aria-label="${esc(this.t('Eşya rengi'))}"></label>
            <button type="button" class="small rs-sz" data-d="-1" title="${esc(this.t('Küçült'))}">−</button><b class="rs-szv">100%</b><button type="button" class="small rs-sz" data-d="1" title="${esc(this.t('Büyüt'))}">＋</button>
            <button type="button" class="small rs-dup" title="${esc(this.t('Seçili eşyanın bir kopyasını ekle'))}">${ICON.copy} <span>${esc(this.t('Çoğalt'))}</span></button>
            <button type="button" class="small ghost rs-ed-reset" title="${esc(this.t('Rengi ve boyutu ilk haline döndür'))}">${ICON.reset}</button>
          </span>
          <button type="button" class="small rs-reset" title="${esc(this.t('Bu oda türünde eşyaları ilk yerlerine döndür'))}">${ICON.reset} <span>${esc(this.t('Sıfırla'))}</span></button>
          <button type="button" class="small primary rs-done">${esc(this.t('Bitti'))}</button>
        </div>
        <div class="rs-walkbar" hidden>
          <span class="rs-wk-info"></span>
          <button type="button" class="small rs-eye" title="${esc(this.t('Göz yüksekliği: yetişkin / çocuk'))}">${ICON.walk} <span>1,62 m</span></button>
          <button type="button" class="small rs-full" aria-pressed="false" title="${esc(this.t('Tam ekran'))}">${ICON.full}</button>
          <button type="button" class="small primary rs-wk-done">${esc(this.t('Çık'))}</button>
        </div>
        <div class="rs-stick" hidden aria-hidden="true"><i></i></div>
        <div class="rs-catalog" hidden>${catalogHTML(this.t)}</div>
        <div class="rs-finish" hidden></div></div>`;
    this.reopen = document.createElement('button');
    this.reopen.type = 'button';
    this.reopen.className = 'small rs-reopen';
    this.reopen.innerHTML = `${ICON.house} ${esc(this.t('Mekân önizlemesini göster'))}`;
    this.reopen.hidden = true;
    this.canvas = this.el.querySelector('canvas');
    this.legend = this.el.querySelector('.rs-legend');
    this.sub = this.el.querySelector('.rs-sub');
    this.emptyEl = this.el.querySelector('.rs-empty');
    this.legend.dataset.more = this.t('ayrıntı için dokun');
    this.legend.addEventListener('click', () => {
      this.legend.classList.toggle('collapsed');
    });
    this.heatBtn = this.el.querySelector('.rs-heat');
    this.wireBtn = this.el.querySelector('.rs-wire');
    this.heat = false;
    this.xray = false;
    this.heatBtn.addEventListener('click', () => {
      this.heat = !this.heat;
      if (this.heat) this.xray = false;
      this.build();
    });
    this.wireBtn.addEventListener('click', () => {
      this.xray = !this.xray;
      if (this.xray && this.heat) {
        this.heat = false;
        return this.build();
      }
      this.applyXray();
      this.legendFor?.();
    });
    this.el.querySelector('.rs-fit').addEventListener('click', () => this.fit());
    this.moveBtn = this.el.querySelector('.rs-move');
    this.moveBar = this.el.querySelector('.rs-movebar');
    this.moveBtn.addEventListener('click', () => this.setMoving(!this.moving));
    this.el.querySelector('.rs-done').addEventListener('click', () => this.setMoving(false));
    this.el.querySelector('.rs-rot').addEventListener('click', () => this.rotateSel());
    this.walkBtn = this.el.querySelector('.rs-walk');
    this.walkBar = this.el.querySelector('.rs-walkbar');
    this.stickEl = this.el.querySelector('.rs-stick');
    this.walkBtn.addEventListener('click', () => this.setWalking(!this.walking));
    this.el.querySelector('.rs-wk-done').addEventListener('click', () => this.setWalking(false));
    this.el.querySelector('.rs-eye').addEventListener('click', () => this.toggleEye());
    this.el.querySelector('.rs-full').addEventListener('click', () => this.setFull(!this.el.classList.contains('full')));
    this.catEl = this.el.querySelector('.rs-catalog');
    this.addBtn = this.el.querySelector('.rs-add');
    this.addBtn.addEventListener('click', () => this.showCatalog(this.catEl.hidden));
    this.catEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-kind]');
      if (b) this.addItem(b.dataset.kind);
      else if (e.target.closest('.rs-cat-x')) this.showCatalog(false);
    });
    this.el.querySelector('.rs-del').addEventListener('click', () => this.removeSel());
    this.colorIn = this.el.querySelector('.rs-color');
    this.colorIn.addEventListener('input', () => this.editSel({ color: this.colorIn.value }, false));
    this.colorIn.addEventListener('change', () => this.editSel({ color: this.colorIn.value }));
    for (const b of this.el.querySelectorAll('.rs-sz')) b.addEventListener('click', () => this.resizeSel(+b.dataset.d));
    this.el.querySelector('.rs-dup').addEventListener('click', () => this.duplicateSel());
    this.el.querySelector('.rs-ed-reset').addEventListener('click', () => this.editSel({ color: null, scale: 1 }));
    this.inspBtns = [...this.el.querySelectorAll('.rs-insp')];
    for (const b of this.inspBtns) b.addEventListener('click', () => this.setInspect(this.inspect === b.dataset.insp ? null : b.dataset.insp));
    this.paintBtn = this.el.querySelector('.rs-paint');
    this.finEl = this.el.querySelector('.rs-finish');
    this.paintBtn.addEventListener('click', () => this.showFinish(this.finEl.hidden));
    this.finEl.addEventListener('click', (e) => this.finishClick(e));
    this.finEl.addEventListener('input', (e) => {
      if (e.target.matches('.rs-fin-wallc')) this.setFinish({ wall: e.target.value });
    });
    this.el.querySelector('.rs-reset').addEventListener('click', () => {
      if (!this.furn) return;
      storeSaved(this.furn.room, {});
      this.sel = null;
      this.build();
    });
    this.el.addEventListener('keydown', (e) => {
      if (this.moving && (e.key === 'r' || e.key === 'R') && !e.target.closest('input,select,textarea')) this.rotateSel();
      if (this.moving && (e.key === 'Delete' || e.key === 'Backspace') && !e.target.closest('input,select,textarea')) this.removeSel();
      if (e.key === 'Escape' && !this.finEl.hidden) return this.showFinish(false);
      if (this.moving && e.key === 'Escape') {
        if (!this.catEl.hidden) this.showCatalog(false);
        else this.setMoving(false);
      }
    });
    this.canvas.tabIndex = 0;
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
    // her görünümün düğmeleri (Tesisat, ısı haritası) ve kamera açısı ayrı hatırlanır:
    // başka bir kısma geçip dönünce önizleme bırakıldığı gibi açılır
    this.viewMem ||= {};
    if (!same && this.walking) this.setWalking(false);
    if (!same && this.data) this.viewMem[this.data.kind] = this.inspect ? { xray: this.roomXray ?? false, heat: this.heat, cam: this.roomCam } : this.viewState();
    if (!same && this.inspect) {
      this.inspect = null;
      this.roomCam = null;
      this.roomXray = undefined;
    }
    let mem = null;
    if (!same && sim) {
      mem = this.viewMem[sim.kind] || null;
      // ilk açılışta varsayılanlar: linyede kablolar açık, diğerlerinde kapalı
      this.xray = mem ? mem.xray : sim.kind === 'line';
      this.heat = mem ? mem.heat : false;
    }
    this.data = sim;
    this.calcTitle = calc?.title || '';
    if (!this.renderer) return this.sync();
    clearTimeout(this.buildTimer);
    // aynı görünümde değer yazılırken her tuşta sahneyi baştan kurma: yazma durunca bir kez kur
    if (same) {
      this.buildTimer = setTimeout(() => this.build(false), 160);
      return;
    }
    this.build(!same && !mem?.cam);
    if (mem?.cam) this.restoreCam(mem.cam);
  }

  /** Seçili armatürü / prizi yakından göster (null: odaya dön); oda kamerası korunur */
  setInspect(what) {
    if (!this.data || this.data.kind !== 'lux') return;
    if (this.walking) this.setWalking(false);
    if (this.moving) this.setMoving(false);
    if (!this.inspect) this.roomCam = this.viewState().cam;
    this.inspect = what;
    const xr = this.xray;
    if (what) this.xray = what === 'socket';
    else this.xray = this.roomXray ?? false;
    if (what && this.roomXray === undefined) this.roomXray = xr;
    this.build(true);
    if (!what) {
      this.roomXray = undefined;
      if (this.roomCam) this.restoreCam(this.roomCam);
      this.roomCam = null;
    }
  }

  viewState() {
    const cam = this.renderer && this.userMoved
      ? { pos: this.camera.position.toArray(), target: this.controls.target.toArray() }
      : null;
    return { xray: this.xray, heat: this.heat, cam };
  }

  restoreCam(cam) {
    this.camera.position.fromArray(cam.pos);
    this.controls.target.fromArray(cam.target);
    this.controls.update();
    this.userMoved = true;
    this.fitted = true;
    this.dirty = true;
  }

  // ------------------------------------------------------------ yerleşim

  sync() {
    const o = this.o;
    const paneOn = !o.pane.hidden;
    if (this.el.classList.contains('full')) {
      // tam ekran yürüme: panel kapanınca çık, yoksa yerleşime dokunma
      if (paneOn && !document.hidden && !this.hidden) {
        this.setCover(true);
        return this.setActive(true);
      }
      this.setWalking(false);
      this.setFull(false);
    }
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
      this.setCover(false);
      this.placeReopen(mode, rect);
      return this.setActive(false);
    }
    this.reopen.hidden = true;
    if (mode === 'off') {
      this.el.hidden = true;
      this.setCover(false);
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
    // önizleme devre sahnesinin tamamını örtüyorsa arkadaki 3B devre çizilmez (çift çizim kasmaya yol açar)
    const st = o.stage.getBoundingClientRect();
    this.setCover(mode === 'side' && rect && rect.left <= st.left + 2 && rect.width >= st.width - 4);
    this.setActive(true);
  }

  setCover(on) {
    on = !!on;
    if (on === !!this.covering) return;
    this.covering = on;
    this.o.occlude?.(on);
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
    this.active = on;
    if (!on) return;
    if (!this.renderer) {
      // 3B kurulum (WebGL, ortam ışığı, sahne) sekmeye tıklamayı bekletmesin: panel önce çizilir, kurulum bir kare sonra
      if (!this.initRaf && !this.initFailed)
        this.initRaf = requestAnimationFrame(() => {
          this.initRaf = 0;
          if (!this.active || this.renderer) return;
          this.init();
          if (!this.renderer) return (this.initFailed = true);
          this.resize();
          if (!this.raf) this.loop();
        });
      return;
    }
    this.resize();
    if (!this.raf) this.loop();
  }

  // ------------------------------------------------------------ Three.js

  init() {
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false, powerPreference: 'default' });
    } catch {
      this.renderer = null;
      this.emptyEl.hidden = false;
      this.emptyEl.textContent = this.t('Bu cihazda 3B önizleme açılamadı.');
      return;
    }
    this.lowQ = !!this.o.isPhone?.() || /Android|iPhone|iPad/i.test(navigator.userAgent);
    this.basePR = Math.min(this.lowQ ? 1.5 : 2, window.devicePixelRatio || 1);
    // yüksek çözünürlüklü zemin/duvar dokuları (içerik paketi): yalnız masaüstünde ve Yüksek kademede
    this.hdOn = !this.lowQ && hdAllowed();
    this.scale = 1; // hareket sırasında uyarlanan çözünürlük çarpanı
    this.renderer.setPixelRatio(this.basePR);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this.envTex;
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.02, 200);
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.addEventListener('change', () => (this.dirty = true));
    // kullanıcı kamerayı oynatmadıkça pencere boyutu değişince görünüm yeniden sığdırılır
    this.controls.addEventListener('start', () => (this.userMoved = true));
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.initMove();
    this.initWalk();
    if (import.meta.env?.DEV) window.__roomSim = this; // ölçüm betikleri için (yalnız geliştirme)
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
    // dar pencerede düğmeler yalnız simge, bilgi kutusu ilk açılışta özet (dokununca tamamı)
    const narrow = w < 470 || h < 380;
    this.el.classList.toggle('narrow', w < 470);
    // başlıktaki düğmeler sığmıyorsa yalnız simge
    this.el.classList.toggle('icons', w < 640);
    if (narrow !== this.narrow) {
      this.narrow = narrow;
      this.legend.classList.toggle('collapsed', narrow);
    }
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
      if (this.walking) this.walkStep(dt);
      else this.controls.update();
      if (this.animate) this.animate(dt);
      this.cutaway();
      if ((this.dirty || this.animate) && !this.compiling) {
        this.adapt(now);
        this.renderer.render(this.scene, this.camera);
        this.dirty = false;
        this.idleTimer && clearTimeout(this.idleTimer);
        // hareket bitince tam çözünürlükte bir kare daha
        this.idleTimer = this.scale < 1 ? setTimeout(() => this.sharpen(), 220) : 0;
      }
      this.loop();
    });
  }

  /**
   * Uyarlanır çözünürlük: art arda çizilen karelerin süresi ~22 ms'yi (45 fps) aşarsa piksel oranı
   * kademeli düşer (en az %55), hızlı kalırsa geri yükselir. Durunca sharpen() tam çözünürlüğe döner.
   */
  adapt(now) {
    const gap = this.lastDraw ? now - this.lastDraw : 0;
    this.lastDraw = now;
    if (!gap || gap > 120) return; // tek tük çizim: ölçü değil
    this.frameMs = this.frameMs ? this.frameMs * 0.8 + gap * 0.2 : gap;
    let s = this.scale;
    if (this.frameMs > 22 && s > 0.55) s = Math.max(0.55, s * 0.88);
    else if (this.frameMs < 17.5 && s < 1) s = Math.min(1, s * 1.06);
    if (Math.abs(s - this.scale) > 0.01) this.setScale(s);
  }

  /**
   * Gölgelendiricileri arka planda derle (KHR_parallel_shader_compile): ilk çizim, derleme bitene kadar
   * ana iş parçacığını saniyelerce kilitlemesin. Derleme sürerken önceki kare ekranda kalır.
   */
  precompile() {
    const R = this.renderer;
    if (!R.compileAsync) return;
    const id = (this.compileId = (this.compileId || 0) + 1);
    this.compiling = true;
    R.compileAsync(this.scene, this.camera)
      .catch(() => {})
      .then(() => {
        if (id !== this.compileId) return;
        this.compiling = false;
        this.dirty = true;
      });
    // güvenlik: derleme bildirimi gelmezse en geç 4 sn sonra çiz
    setTimeout(() => {
      if (id === this.compileId && this.compiling) {
        this.compiling = false;
        this.dirty = true;
      }
    }, 4000);
  }

  setScale(s) {
    this.scale = s;
    this.renderer.setPixelRatio(this.basePR * s);
    const [w, h] = this.size || [1, 1];
    this.renderer.setSize(w, h, false);
  }

  sharpen() {
    this.idleTimer = 0;
    if (!this.renderer || this.scale >= 1) return;
    this.frameMs = 0;
    this.lastDraw = 0;
    this.setScale(1);
    this.dirty = true;
  }

  /** Kameraya bakan duvarları gizle (kesit / "bebek evi" görünümü) */
  cutaway() {
    if (!this.walls) return;
    const c = this.camera.position;
    for (const w of this.walls) {
      const n = w.userData.out;
      const p = w.userData.center || w.position;
      // içeride yürürken bütün duvarlar görünür
      const show = this.walking || (c.x - p.x) * n.x + (c.z - p.z) * n.z < 0;
      if (w.visible !== show) {
        w.visible = show;
        this.dirty = true;
      }
    }
  }

  clear() {
    this.root.traverse((m) => {
      if (m.isLight && m.shadow?.map) m.shadow.map.dispose();
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mt of mats) {
        if (mt.userData?.keep) continue;
        if (mt.map && !mt.map.userData?.keep && mt.map !== glowTex) mt.map.dispose();
        mt.dispose();
      }
    });
    this.root.clear();
    this.hdSeq = (this.hdSeq || 0) + 1;
    disposeHDSet(this.hdFloorSet, 'room');
    disposeHDSet(this.hdWallSet, 'room');
    this.hdFloorSet = this.hdWallSet = null;
    this.walls = [];
    this.wallGroups = {};
    this.shape = null;
    this.edgeGroups = null;
    this.selMark = null;
    this.xrayObjs = [];
    this.xrayMats = [];
    this.lights = [];
    this.animate = null;
    this.legendFor = null;
    this.inside = false;
  }

  fit() {
    if (this.walking) return;
    const b = this.bounds || { L: 5, W: 4, H: 2.8 };
    const fov = this.view?.fov || 45;
    if (this.camera.fov !== fov) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
    const v = THREE.MathUtils.degToRad(this.camera.fov);
    const hfov = 2 * Math.atan(Math.tan(v / 2) * this.camera.aspect);
    if (this.view) {
      // yakın / içeriden bakış: hedef nokta ve uzaklık görünüm tarafından verilir
      const { target, dir, r, minPolar = 0, maxPolar = Math.PI * 0.95, maxDist } = this.view;
      const dist = (r / Math.sin(Math.min(v, hfov) / 2)) * 1.02;
      this.controls.target.set(...target);
      this.camera.position.copy(this.controls.target).addScaledVector(new THREE.Vector3(...dir).normalize(), Math.min(dist, maxDist ?? Infinity));
      this.controls.minPolarAngle = minPolar;
      this.controls.maxPolarAngle = maxPolar;
      this.controls.minDistance = 0.15;
      this.controls.maxDistance = maxDist ?? dist * 3;
    } else {
      const span = Math.max(b.L, b.W, 3);
      // oda boş alana tam sığar: altta bilgi kutusu, çevrede ölçü etiketleri için pay bırakılır
      const vh = this.canvas.clientHeight || 1;
      const lg = this.legend.hidden || !this.legend.innerHTML ? 0 : this.legend.offsetHeight + 12;
      const wide = this.camera.aspect > 1.05;
      const bottom = Math.min(-0.82 + (2 * lg * (wide ? 0.4 : 0.9)) / vh, 0);
      const dir = new THREE.Vector3(0.38, 0.78, 0.82).normalize();
      const { target } = frameBox(this.camera, b, dir, { left: -0.9, right: 0.9, top: 0.93, bottom });
      this.controls.target.copy(target);
      this.controls.minPolarAngle = 0;
      this.controls.maxPolarAngle = Math.PI * 0.47;
      this.controls.minDistance = 1;
      this.controls.maxDistance = span * 4;
    }
    this.controls.update();
    this.dirty = true;
  }

  build(refit = false) {
    if (!this.renderer) return;
    this.clear();
    const d = this.data;
    this.emptyEl.hidden = !!d;
    this.heatBtn.hidden = d?.kind !== 'lux';
    this.wireBtn.hidden = !(d?.kind === 'lux' || d?.kind === 'line' || d?.kind === 'socket');
    this.heatBtn.setAttribute('aria-pressed', String(this.heat));
    this.wireBtn.setAttribute('aria-pressed', String(this.xray));
    this.legend.hidden = !d;
    this.view = null;
    this.curRoom = null;
    this.paintBtn.hidden = true;
    if (!d) {
      this.emptyEl.textContent = this.t('Bir hesaplayıcı aç ve değerleri gir; mekân burada canlanır.');
      this.sub.textContent = '';
      this.bounds = { L: 5, W: 4, H: 2.8 };
      this.scene.background = new THREE.Color(0x111428);
      this.dirty = true;
      return;
    }
    this.sub.textContent = this.calcTitle ? this.t(this.calcTitle) : '';
    this.scene.background = new THREE.Color(0x111428);
    this.scene.environmentIntensity = 0.3;
    this.renderer.toneMappingExposure = 1;
    // mekân tasarımında seçili armatür ya da priz odadan çıkmadan yakından incelenebilir
    const insp = d.kind === 'lux' && this.inspect ? (this.inspect === 'fixture' ? (d.fixture ? { kind: 'fixture', id: d.fixture } : null) : { kind: 'socket', id: d.socket || 'schuko' }) : null;
    if (d.kind === 'lux' && this.inspect && !insp) this.inspect = null;
    for (const b of this.inspBtns) {
      b.hidden = d.kind !== 'lux' || (b.dataset.insp === 'fixture' && !d.fixture);
      const on = this.inspect === b.dataset.insp;
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('span').textContent = on ? this.t('Odaya dön') : this.t(b.dataset.insp === 'fixture' ? 'Armatür' : 'Priz');
    }
    if (insp) {
      this.heatBtn.hidden = true;
      this.wireBtn.hidden = false;
    }
    const v = insp || d;
    ({ lux: this.buildLux, line: this.buildLine, cable: this.buildCable, demand: this.buildDemand, energy: this.buildEnergy, fixture: this.buildFixture, socket: this.buildSocket })[v.kind]?.call(this, v);
    this.applyXray();
    if (this.paintBtn.hidden && !this.finEl.hidden) this.showFinish(false);
    this.renderer.shadowMap.needsUpdate = true;
    this.precompile();
    this.walkBtn.hidden = !this.furn;
    if (this.walking && !this.furn) this.setWalking(false);
    if (refit || !this.fitted || !this.userMoved) {
      this.userMoved = false;
      this.fit();
    }
    this.fitted = true;
    this.dirty = true;
  }

  // ------------------------------------------------------------ ışık

  /** Basit stüdyo ışığı (şematik görünümler) */
  basicLights() {
    const hemi = new THREE.HemisphereLight(0xdfe6ff, 0x3a2f28, 1.2);
    const sun = new THREE.DirectionalLight(0xffffff, 1.0);
    sun.position.set(4, 9, 6);
    this.root.add(hemi, sun);
    this.renderer.toneMappingExposure = 1;
    this.scene.environmentIntensity = 0.35;
  }

  /**
   * Gerçek ışık kaynağı (fiziksel birim: kandela). Dar ışınlı armatürde spot, geniş/dağınıkta noktasal.
   * @returns THREE.Light
   */
  addLight(x, y, z, { I, color, beam = 120, shadow = false }) {
    let L;
    // gömme/sıva üstü armatür yalnız aşağı ışık verir: spot (en çok ~85°); her yöne veren (avize, küre) noktasal
    if (beam <= 160) {
      const ang = Math.min(1.48, THREE.MathUtils.degToRad(beam / 2) * 1.6);
      L = new THREE.SpotLight(color, I, 0, ang, 0.65, 2);
      L.target.position.set(x, 0, z);
      this.root.add(L.target);
    } else L = new THREE.PointLight(color, I, 0, 2);
    L.position.set(x, y, z);
    if (shadow) {
      L.castShadow = true;
      const s = this.lowQ ? 512 : 1024;
      L.shadow.mapSize.set(s, s);
      L.shadow.bias = -0.0006;
      L.shadow.normalBias = 0.02;
      L.shadow.camera.near = 0.05;
      L.shadow.camera.far = 30;
    }
    this.root.add(L);
    this.lights.push(L);
    return L;
  }

  /**
   * Armatür ızgarası için ışıklar: çok armatürde yakın olanlar tek kaynakta toplanır (gerçek zamanlı ışık bütçesi).
   * pts: [[x, y, z]], perI: armatür başı kandela
   */
  lightGrid(pts, perI, color, beam, nShadow) {
    const max = this.lowQ ? 6 : 10;
    let groups = pts.map((p) => ({ p, n: 1 }));
    if (pts.length > max) {
      const k = Math.ceil(Math.sqrt(pts.length / max));
      const cells = new Map();
      const xs = [...new Set(pts.map((p) => p[0].toFixed(3)))].sort((a, b) => a - b);
      const zs = [...new Set(pts.map((p) => p[2].toFixed(3)))].sort((a, b) => a - b);
      for (const p of pts) {
        const key = `${Math.floor(xs.indexOf(p[0].toFixed(3)) / k)},${Math.floor(zs.indexOf(p[2].toFixed(3)) / k)}`;
        const c = cells.get(key) || { s: [0, 0, 0], n: 0 };
        c.s = c.s.map((v, i) => v + p[i]);
        c.n++;
        cells.set(key, c);
      }
      groups = [...cells.values()].map((c) => ({ p: c.s.map((v) => v / c.n), n: c.n }));
    }
    const order = groups.map((g, i) => [Math.hypot(g.p[0], g.p[2]), i]).sort((a, b) => a[0] - b[0]);
    const sh = new Set(order.slice(0, nShadow).map(([, i]) => i));
    groups.forEach((g, i) => {
      const L = this.addLight(g.p[0], g.p[1], g.p[2], { I: perI * g.n, color, beam, shadow: sh.has(i) });
      L.userData.n = g.n;
    });
  }

  /** Dolaylı (yansıyan) ışık: gökyüzü yarım küresi + ortam yansıması, lümen yöntemindeki yansıma payını tamamlar */
  fill(E, { warm = 0xfff4e6, ground = 0xc9c1b4 } = {}) {
    const hemi = new THREE.HemisphereLight(warm, ground, E);
    this.root.add(hemi);
    this.scene.environmentIntensity = Math.max(0.03, 0.004 * E);
    return hemi;
  }

  /**
   * Armatürü sahneye hazırla: gölge vermez (ışık kendi gövdesinin içinde), gövdesi hafif aydınlık görünür
   * (yukarıdan "bebek evi" bakışında tavan gizli olduğundan gövdenin üstü görünür).
   */
  prepFixture(mdl, exp) {
    const em = new Set(mdl.userData.emitters || []);
    mdl.traverse((o) => {
      o.castShadow = false;
      if (!o.isMesh || em.has(o.material)) return;
      const m = o.material.clone();
      m.userData = {};
      m.emissive = new THREE.Color(0xffffff);
      m.emissiveIntensity = 0.32 / exp;
      o.material = m;
    });
    return mdl;
  }

  // ------------------------------------------------------------ mimari yapı taşları

  /**
   * Gerçekçi oda: kalın duvarlar (kapı ve pencere boşluklu), süpürgelik, zemin kaplaması, tavan.
   * Dönen nesne: { door, window, finish } ; duvar grupları this.wallGroups[N|S|W|E]
   */
  house({ L, W, H, room = 'living', floorMat = null, door = true, window: win = true, furniture = true, wallH = H, shape = null }) {
    this.curRoom = room;
    this.paintBtn.hidden = false;
    if (shape && !shape.rect) return this.housePoly({ L, W, H, room, floorMat, door, window: win, furniture, wallH, shape });
    this.shape = null;
    this.edgeGroups = null;
    const fin = roomFinish(room, loadFinish(room));
    const g = new THREE.Group();
    // kaplama dokusu gerçek ölçüde tekrar eder; ısı haritası ise zemine bir kez serilir
    const fgeo = floorMat ? new THREE.PlaneGeometry(L, W) : scaleUV(new THREE.PlaneGeometry(L, W), L / FLOOR_SIZE[fin.floor], W / FLOOR_SIZE[fin.floor]);
    const floor = new THREE.Mesh(fgeo, floorMat || FLOORS[fin.floor]());
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);
    // zeminin altı: kesit kalınlığı
    const slab = new THREE.Mesh(new THREE.BoxGeometry(L + 2 * WALL_T, 0.18, W + 2 * WALL_T), mat(0x9a9890, 0.9));
    slab.position.y = -0.091;
    g.add(slab);
    // tavan: yalnız alttan görünür (yukarıdan bakınca kendiliğinden kaybolur)
    this.ceilM = new THREE.MeshStandardMaterial({ color: 0xf6f6f3, roughness: 0.95 });
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(L, W), this.ceilM);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = wallH;
    ceil.receiveShadow = true;
    g.add(ceil);
    this.xrayMats.push(this.ceilM);
    const wm = (fin.wallTile ? wallTileMat() : wallMat(fin.wall)).clone();
    wm.userData = {};
    this.wallM = wm;
    this.xrayMats.push(wm);
    const skirt = room === 'bath' ? null : mat(0xf3f1ec, 0.45);
    const doorSpec = door ? { x0: -L / 2 + 0.2, x1: -L / 2 + 1.1, h: 2.05 } : null;
    const winSpec = win ? windowFor(room, L, wallH) : null;
    const walls = [
      ['N', L + 2 * WALL_T, [0, 0, -W / 2], 0, new THREE.Vector3(0, 0, -1), winSpec ? [{ a: winSpec.x0, b: winSpec.x1, y0: winSpec.y0, y1: winSpec.y1 }] : []],
      ['S', L + 2 * WALL_T, [0, 0, W / 2], Math.PI, new THREE.Vector3(0, 0, 1), doorSpec ? [{ a: -doorSpec.x1, b: -doorSpec.x0, y0: 0, y1: doorSpec.h }] : []],
      ['W', W, [-L / 2, 0, 0], Math.PI / 2, new THREE.Vector3(-1, 0, 0), []],
      ['E', W, [L / 2, 0, 0], -Math.PI / 2, new THREE.Vector3(1, 0, 0), []],
    ];
    for (const [face, len, pos, ry, out, holes] of walls) {
      const wg = new THREE.Group();
      // köşeleri N/S duvarları kapatır; yan duvarlar iç boyda
      const ns = face === 'N' || face === 'S';
      const slabG = wallSlab(ns ? len - 2 * WALL_T : len, wallH, WALL_T, wm, holes, { skirting: skirt, ext: ns ? WALL_T : 0 });
      slabG.traverse((o) => {
        if (o.isMesh) {
          o.receiveShadow = true;
          o.castShadow = true;
        }
      });
      wg.add(slabG);
      wg.position.set(...pos);
      wg.rotation.y = ry;
      wg.userData.out = out;
      wg.userData.center = new THREE.Vector3(...pos);
      // tesisat bölgeleri (yalnız Tesisat görünümünde)
      for (const [y0, y1] of [
        [wallH - 0.45, wallH - 0.15],
        [0.15, 0.45],
      ]) {
        const band = new THREE.Mesh(new THREE.PlaneGeometry(len - (face === 'N' || face === 'S' ? 2 * WALL_T : 0), y1 - y0), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.12, depthWrite: false, toneMapped: false }));
        band.position.set(0, (y0 + y1) / 2, 0.003);
        band.userData.xray = true;
        wg.add(band);
        this.xrayObjs.push(band);
      }
      g.add(wg);
      this.walls.push(wg);
      this.wallGroups[face] = wg;
    }
    if (doorSpec) this.mount(doorModel(doorSpec.x1 - doorSpec.x0, doorSpec.h, WALL_T), 'S', (doorSpec.x0 + doorSpec.x1) / 2, 0);
    this.entry = doorSpec ? { x: (doorSpec.x0 + doorSpec.x1) / 2, z: W / 2 } : null;
    if (winSpec) this.mount(windowModel(winSpec.x1 - winSpec.x0, winSpec.y1 - winSpec.y0, WALL_T), 'N', (winSpec.x0 + winSpec.x1) / 2, winSpec.y0);
    this.root.add(g);
    this.furn = null;
    if (furniture) this.placeFurniture(room, L, W, wallH, { door, window: win });
    this.moveBtn.hidden = !this.furn;
    if (!this.furn && this.moving) this.setMoving(false);
    this.bounds = { L, W, H: wallH };
    this.labelScale = Math.min(2.4, Math.max(1, Math.max(L, W) / 5.5));
    this.hdSurfaces(floorMat ? null : floor, fin, wm);
    return { door: doorSpec, window: winSpec, finish: fin };
  }

  /** Dikdörtgen olmayan (L, T, U, serbest) plan: kenar başına duvar, çokgen zemin ve tavan */
  housePoly({ L, W, H, room, floorMat, door, window: win, furniture, wallH, shape: sh }) {
    const fin = roomFinish(room, loadFinish(room));
    const g = new THREE.Group();
    this.shape = sh;
    this.edgeGroups = [];
    const geo = roomGeo(room, L, W, wallH, sh);
    const fs = FLOOR_SIZE[fin.floor];
    // zemin: çokgen; doku gerçek ölçüde, ısı haritası sınır kutusuna bir kez
    const flat = (pts, up) => {
      const shp = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, up ? -z : z)));
      const gg = new THREE.ShapeGeometry(shp);
      const pos = gg.attributes.position;
      const uv = gg.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = up ? pos.getY(i) : -pos.getY(i);
        if (floorMat) uv.setXY(i, (x + L / 2) / L, (y + W / 2) / W);
        else uv.setXY(i, (x + L / 2) / fs, (y + W / 2) / fs);
      }
      uv.needsUpdate = true;
      return gg;
    };
    const floor = new THREE.Mesh(flat(sh.pts, true), floorMat || FLOORS[fin.floor]());
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);
    const so = offsetPts(sh, WALL_T);
    const slabG = new THREE.ExtrudeGeometry(new THREE.Shape(so.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: 0.18, bevelEnabled: false });
    const slab = new THREE.Mesh(slabG, mat(0x9a9890, 0.9));
    slab.rotation.x = -Math.PI / 2;
    slab.position.y = -0.181;
    g.add(slab);
    this.ceilM = new THREE.MeshStandardMaterial({ color: 0xf6f6f3, roughness: 0.95 });
    const ceil = new THREE.Mesh(flat(sh.pts, false), this.ceilM);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = wallH;
    ceil.receiveShadow = true;
    g.add(ceil);
    this.xrayMats.push(this.ceilM);
    const wm = (fin.wallTile ? wallTileMat() : wallMat(fin.wall)).clone();
    wm.userData = {};
    this.wallM = wm;
    this.xrayMats.push(wm);
    const skirt = room === 'bath' ? null : mat(0xf3f1ec, 0.45);
    const doorSpec = door ? { x0: geo.door.x0, x1: geo.door.x1, h: geo.door.h, edge: geo.door.edge } : null;
    const winSpec = win ? { ...geo.win } : null;
    const RY = { N: 0, S: Math.PI, W: Math.PI / 2, E: -Math.PI / 2 };
    const OUT = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
    const n = sh.edges.length;
    for (const e of sh.edges) {
      const ns = e.face === 'N' || e.face === 'S';
      const mid = (e.a0 + e.a1) / 2;
      const sgn = e.face === 'N' || e.face === 'E' ? 1 : -1;
      // duvar boyunca dünya koordinatı → duvarın yerel x'i
      const lx = (a) => sgn * (a - mid);
      const holes = [];
      if (doorSpec && e.i === doorSpec.edge) holes.push({ a: Math.min(lx(doorSpec.x0), lx(doorSpec.x1)), b: Math.max(lx(doorSpec.x0), lx(doorSpec.x1)), y0: 0, y1: doorSpec.h });
      if (winSpec && e.i === winSpec.edge) holes.push({ a: Math.min(lx(winSpec.x0), lx(winSpec.x1)), b: Math.max(lx(winSpec.x0), lx(winSpec.x1)), y0: winSpec.y0, y1: winSpec.y1 });
      const wg = new THREE.Group();
      const slabW = wallSlab(e.len, wallH, WALL_T, wm, holes, { skirting: skirt, ext: 0 });
      // dış köşe dolgusu (köşeyi ön/arka duvarlar kapatır)
      if (ns)
        for (const vi of [e.i, (e.i + 1) % n]) {
          if (!sh.convex[vi]) continue;
          const post = new THREE.Mesh(new THREE.BoxGeometry(WALL_T, wallH, WALL_T), wm);
          const vx = lx(sh.pts[vi][0]);
          post.position.set(vx + (vx > 0 ? WALL_T / 2 : -WALL_T / 2), wallH / 2, -WALL_T / 2);
          slabW.add(post);
        }
      slabW.traverse((o) => {
        if (o.isMesh) {
          o.receiveShadow = true;
          o.castShadow = true;
        }
      });
      wg.add(slabW);
      const cx = ns ? mid : e.c;
      const cz = ns ? e.c : mid;
      wg.position.set(cx, 0, cz);
      wg.rotation.y = RY[e.face];
      wg.userData.out = new THREE.Vector3(OUT[e.face][0], 0, OUT[e.face][1]);
      wg.userData.center = new THREE.Vector3(cx, 0, cz);
      wg.userData.edge = e.i;
      for (const [y0, y1] of [
        [wallH - 0.45, wallH - 0.15],
        [0.15, 0.45],
      ]) {
        const band = new THREE.Mesh(new THREE.PlaneGeometry(e.len, y1 - y0), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.12, depthWrite: false, toneMapped: false }));
        band.position.set(0, (y0 + y1) / 2, 0.003);
        band.userData.xray = true;
        wg.add(band);
        this.xrayObjs.push(band);
      }
      g.add(wg);
      this.walls.push(wg);
      this.edgeGroups[e.i] = wg;
      if (!this.wallGroups[e.face] || (e.i === mainEdge(sh, e.face).i)) this.wallGroups[e.face] = wg;
    }
    if (doorSpec) this.mount(doorModel(doorSpec.x1 - doorSpec.x0, doorSpec.h, WALL_T), 'S', (doorSpec.x0 + doorSpec.x1) / 2, 0, 0, geo.door.c);
    this.entry = doorSpec ? { x: (doorSpec.x0 + doorSpec.x1) / 2, z: geo.door.c } : null;
    if (winSpec) this.mount(windowModel(winSpec.x1 - winSpec.x0, winSpec.y1 - winSpec.y0, WALL_T), 'N', (winSpec.x0 + winSpec.x1) / 2, winSpec.y0, 0, geo.win.c);
    this.root.add(g);
    this.furn = null;
    if (furniture) this.placeFurniture(room, L, W, wallH, { door, window: win, shape: sh });
    this.moveBtn.hidden = !this.furn;
    if (!this.furn && this.moving) this.setMoving(false);
    this.bounds = { L, W, H: wallH };
    this.labelScale = Math.min(2.4, Math.max(1, Math.max(L, W) / 5.5));
    this.hdSurfaces(floorMat ? null : floor, fin, wm);
    return { door: doorSpec, window: winSpec, finish: fin };
  }

  /**
   * Yüksek çözünürlüklü kaplama (içerik paketi varsa, Yüksek kademede): önce prosedürel doku görünür, HD doku
   * yüklenince zemine ve duvarlara takılır. Zeminin UV birimi FLOOR_SIZE'dır (tekrar = FLOOR_SIZE / tile_m);
   * duvar kutularının UV'si dünya ölçüsüne (metre / tile_m) çevrilir. Duvar boyası albedo × renk olarak kalır.
   */
  hdSurfaces(floor, fin, wm) {
    if (!this.hdOn) return;
    const seq = this.hdSeq;
    const live = () => seq === this.hdSeq && this.renderer;
    if (floor) {
      const key = fin.floor;
      if (this.hdFloorKey && this.hdFloorKey !== key) dropHD('floor', this.hdFloorKey, 'room');
      this.hdFloorKey = key;
      hdTexture('floor', key, { owner: 'room' }).then((set) => {
        if (!set) return;
        if (!live()) return disposeHDSet(set, 'room');
        const r = FLOOR_SIZE[key] / set.tile_m;
        for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) set[k]?.repeat.set(r, r);
        // paylaşılan (önbellekli) kaplama malzemesine dokunma: bu odaya ait kopya
        const m = floor.material.clone();
        m.userData = {};
        floor.material = m;
        applyHD(m, set, { normal: 1, rough: 1, ao: 0.8 });
        if (m.clearcoat) m.clearcoatRoughness = Math.max(m.clearcoatRoughness ?? 0.3, 0.25);
        this.hdFloorSet = set;
        this.hdDirty();
      });
    }
    const wkey = fin.wallTile ? 'tile' : 'plaster';
    if (this.hdWallKey && this.hdWallKey !== wkey) dropHD('wall', this.hdWallKey, 'room');
    this.hdWallKey = wkey;
    hdTexture('wall', wkey, { owner: 'room' }).then((set) => {
      if (!set) return;
      if (!live() || this.wallM !== wm) return disposeHDSet(set, 'room');
      for (const wg of this.walls)
        wg.traverse((o) => {
          if (o.isMesh && o.material === wm && o.geometry?.type === 'BoxGeometry' && !o.geometry.userData.hdUV) wallUV(o, set.tile_m);
        });
      // boya rengi korunur (fin.wall albedoyla çarpılır); fayans beyaz
      applyHD(wm, set, { color: fin.wallTile ? 0xffffff : fin.wall, normal: fin.wallTile ? 1 : 1.4, rough: 1, ao: 0.7 });
      this.hdWallSet = set;
      this.hdDirty();
    });
  }

  hdDirty() {
    this.dirty = true;
    if (this.renderer) this.renderer.shadowMap.needsUpdate = true;
  }

  // ------------------------------------------------------------ mobilya: yerleşim ve taşıma

  /** Eşyaları kurallara göre (kapı, pencere, pano önü boş; çakışma yok) ve kullanıcının taşıdığı yerlere koy */
  placeFurniture(room, L, W, H, opts) {
    const shape = opts.shape && !opts.shape.rect ? opts.shape : null;
    let items;
    if (shape) {
      // dikdörtgen olmayan planda oda sınır kutusuna göre döşenir; planın dışına düşen ya da kurallara
      // uymayan eşyalara yerleştirici en yakın uygun yeri arar. Mutfak tezgâhı pencereli arka duvar boyunca.
      const geo = roomGeo(room, L, W, H, shape);
      if (room === 'kitchen') {
        const w = geo.win;
        const fw = w.len;
        const fd = W / 2 - w.c;
        items = furnishItems(room, fw, fd, H);
        for (const it of items) {
          if (it.type === 'wall') it.along += it.face === 'N' || it.face === 'S' ? w.mid : w.c + fd / 2;
          else {
            it.x += w.mid;
            it.z += w.c + fd / 2;
          }
        }
      } else items = furnishItems(room, L, W, H);
      // radyatör pencerenin altında
      for (const it of items) if (it.id === 'radiator') Object.assign(it, { face: 'N', along: geo.win.mid });
    } else items = furnishItems(room, L, W, H);
    const zones = clearances(room, L, W, H, opts);
    const saved = loadSaved(room);
    // kullanıcının katalogdan eklediği eşyalar
    for (const [id, v] of Object.entries(saved)) {
      if (!v?.kind) continue;
      const it = catalogItem(v.kind, id, L, W);
      if (it) items.push(it);
    }
    // kullanıcının değiştirdiği renk ve boyut (yerleşimden önce: boyut ayak izini değiştirir)
    for (const it of items) {
      const v = saved[it.id];
      if (v && (v.color || v.scale) && !it.fixed) applyItemEdit(it, { color: v.color, scale: v.scale });
    }
    const pos = resolveLayout(items, { L, W, H, room, saved, zones, shape });
    const fg = new THREE.Group();
    this.root.add(fg);
    const byId = new Map();
    for (const it of items) {
      it.pos = pos[it.id];
      it.obj.userData.furnId = it.id;
      byId.set(it.id, it);
      if (!it.pos) continue;
      if (it.type === 'wall') this.mount(it.obj, it.pos.face, it.pos.along, it.my);
      else fg.add(it.obj);
      this.applyPos(it);
    }
    this.furn = { room, L, W, H, items, zones, byId, group: fg, saved, shape };
    if (this.sel && !byId.get(this.sel)?.pos) this.sel = null;
    this.showSel();
  }

  applyPos(it) {
    const p = it.pos;
    if (it.type === 'wall') {
      const { wg, lx } = this.wallRef(p.face, p.along);
      if (it.obj.parent !== wg) wg.add(it.obj);
      it.obj.position.set(lx, it.my, 0);
    } else {
      it.obj.position.set(p.x, 0, p.z);
      it.obj.rotation.y = p.ry;
    }
    if (this.renderer) this.renderer.shadowMap.needsUpdate = true;
    this.dirty = true;
  }

  others(it) {
    return this.furn.items.filter((o) => o !== it && o.pos);
  }

  initMove() {
    this.ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const floorP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitFloor = (e) => {
      const r = this.canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.ray.setFromCamera(ndc, this.camera);
      return this.ray.ray.intersectPlane(floorP, new THREE.Vector3());
    };
    const pick = (e) => {
      if (!this.furn) return null;
      const r = this.canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.ray.setFromCamera(ndc, this.camera);
      const objs = this.furn.items.filter((i) => i.pos && i.obj.parent?.visible !== false).map((i) => i.obj);
      for (const h of this.ray.intersectObjects(objs, true)) {
        let o = h.object;
        while (o && !o.userData.furnId) o = o.parent;
        if (o) return this.furn.byId.get(o.userData.furnId);
      }
      return null;
    };
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.moving || e.button > 0) return;
      const it = pick(e);
      if (!it) {
        this.sel = null;
        this.showSel();
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      this.controls.enabled = false;
      this.canvas.setPointerCapture(e.pointerId);
      const p = hitFloor(e);
      this.sel = it.id;
      this.drag = { it, start: { ...it.pos }, last: { ...it.pos }, off: p ? (it.type === 'wall' ? 0 : [it.pos.x - p.x, it.pos.z - p.z]) : [0, 0], id: e.pointerId };
      this.showSel();
    }, true);
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.moving) return;
      if (!this.drag) {
        this.canvas.style.cursor = pick(e) ? 'grab' : '';
        return;
      }
      const { it } = this.drag;
      const p = hitFloor(e);
      if (!p) return;
      const { L, W, shape } = this.furn;
      let cand;
      if (it.type === 'wall') {
        const f = it.pos.face;
        const ns = f === 'N' || f === 'S';
        const a = ns ? p.x : p.z;
        // çokgen planda aynı yöndeki duvarlardan imlece en yakın olanında kayar
        const e = shape ? edgeNear(shape, f, p.x, p.z) : { a0: ns ? -L / 2 : -W / 2, a1: ns ? L / 2 : W / 2 };
        cand = { face: f, along: Math.max(e.a0 + it.w / 2, Math.min(e.a1 - it.w / 2, Math.round(a / 0.05) * 0.05)) };
      } else {
        cand = clampIn(it, snapFloor(it, p.x + this.drag.off[0], p.z + this.drag.off[1], it.pos.ry, L, W, 0.15, shape), L, W);
      }
      it.pos = cand;
      const why = check(it, cand, this.others(it), { L, W, zones: this.furn.zones, shape });
      if (!why) this.drag.last = { ...cand };
      this.drag.bad = why;
      this.applyPos(it);
      this.showSel(why);
      this.canvas.style.cursor = 'grabbing';
    });
    const end = () => {
      if (!this.drag) return;
      const { it } = this.drag;
      // geçersiz yere bırakılırsa son geçerli konuma döner
      if (this.drag.bad) it.pos = this.drag.last;
      this.applyPos(it);
      this.saveItem(it);
      this.drag = null;
      this.controls.enabled = true;
      this.canvas.style.cursor = '';
      this.showSel();
    };
    this.canvas.addEventListener('pointerup', end);
    this.canvas.addEventListener('pointercancel', end);
  }

  saveItem(it) {
    const f = this.furn;
    const v = it.type === 'wall' ? { face: it.pos.face, along: +it.pos.along.toFixed(3) } : { x: +it.pos.x.toFixed(3), z: +it.pos.z.toFixed(3), ry: it.pos.ry };
    if (it.added) v.kind = it.kind;
    if (it.color) v.color = it.color;
    if (it.scale) v.scale = it.scale;
    f.saved = { ...loadSaved(f.room), [it.id]: v };
    storeSaved(f.room, f.saved);
  }

  showCatalog(on) {
    this.catEl.hidden = !on;
    this.addBtn.setAttribute('aria-expanded', String(!!on));
  }

  /** Katalogdan eşya ekle: kurallara uyan ilk boş yere konur, seçilir ve kaydedilir */
  addItem(kind, from = null) {
    const f = this.furn;
    if (!f) return;
    const id = `add-${kind}-${Date.now().toString(36)}${Math.floor(Math.random() * 36).toString(36)}`;
    const it = catalogItem(kind, id, f.L, f.W);
    if (!it) return;
    if (from && (from.color || from.scale)) applyItemEdit(it, { color: from.color, scale: from.scale });
    const ctx = { L: f.L, W: f.W, zones: f.zones, shape: f.shape };
    let want = it.type === 'wall' ? { face: it.face, along: it.along } : { x: it.x, z: it.z, ry: 0 };
    // kopya: aslının yanından aramaya başla
    if (from?.pos) want = it.type === 'wall' ? { face: from.pos.face, along: from.pos.along + from.w } : { x: from.pos.x + 0.3, z: from.pos.z + 0.3, ry: from.pos.ry };
    const placed = this.others(it).map((o) => ({ ...o }));
    const pos = findSpot(it, want, placed, ctx) || findSpot(it, want, placed, { ...ctx, soft: true });
    this.showCatalog(false);
    if (!pos) {
      it.obj.traverse((o) => o.isMesh && o.geometry?.dispose());
      const info = this.el.querySelector('.rs-mv-info');
      info.textContent = `${this.t(it.label)} — ${this.t('odada uygun boş yer yok')}`;
      info.classList.add('bad');
      return;
    }
    it.pos = pos;
    it.obj.userData.furnId = id;
    f.items.push(it);
    f.byId.set(id, it);
    if (it.type === 'wall') this.mount(it.obj, pos.face, pos.along, it.my);
    else f.group.add(it.obj);
    this.applyPos(it);
    this.saveItem(it);
    this.sel = id;
    this.showSel();
  }

  /** Seçili eşyayı kaldır: eklenmişse silinir, odanın kendi eşyasıysa gizlenir (Sıfırla geri getirir) */
  removeSel() {
    const f = this.furn;
    const it = this.sel && f?.byId.get(this.sel);
    if (!it?.pos || it.fixed) return;
    it.obj.parent?.remove(it.obj);
    it.pos = null;
    const saved = { ...loadSaved(f.room) };
    if (it.added) {
      delete saved[it.id];
      f.items = f.items.filter((o) => o !== it);
      f.byId.delete(it.id);
    } else saved[it.id] = { hidden: 1 };
    f.saved = saved;
    storeSaved(f.room, saved);
    this.sel = null;
    if (this.renderer) this.renderer.shadowMap.needsUpdate = true;
    this.showSel();
  }

  /** Seçili eşyanın rengi / boyutu; store=false iken yalnız görünür (renk seçici sürüklenirken) */
  editSel(edit, store = true) {
    const f = this.furn;
    const it = this.sel && f?.byId.get(this.sel);
    if (!it?.pos || it.fixed) return;
    applyItemEdit(it, edit);
    if (edit.scale !== undefined) {
      // büyüyünce çakışırsa en yakın uygun yere kayar; hiç yer yoksa eski boyutuna döner
      const placed = this.others(it).map((o) => ({ ...o }));
      const ctx = { L: f.L, W: f.W, zones: f.zones, shape: f.shape };
      const p = findSpot(it, { ...it.pos }, placed, ctx);
      if (!p) {
        applyItemEdit(it, { scale: edit.prev ?? 1 });
        this.applyPos(it);
        return this.showSel('size');
      }
      it.pos = p;
      if (it.type === 'wall') this.mount(it.obj, p.face, p.along, it.my);
      this.applyPos(it);
    }
    if (store) this.saveItem(it);
    if (this.renderer) this.renderer.shadowMap.needsUpdate = true;
    this.showSel();
  }

  resizeSel(d) {
    const it = this.sel && this.furn?.byId.get(this.sel);
    if (!it) return;
    const s0 = it.scale || 1;
    this.editSel({ scale: s0 + d * ITEM_SCALE.step, prev: s0 });
  }

  duplicateSel() {
    const it = this.sel && this.furn?.byId.get(this.sel);
    const kind = it && catalogKindOf(it);
    if (kind) this.addItem(kind, it);
  }

  // ------------------------------------------------------------ zemin ve duvar rengi

  showFinish(on) {
    this.finEl.hidden = !on;
    this.paintBtn.setAttribute('aria-expanded', String(!!on));
    if (!on) return;
    const room = this.curRoom;
    const cur = roomFinish(room, loadFinish(room));
    const custom = loadFinish(room) || {};
    const e = esc;
    const wallHex = `#${(cur.wall ?? 0xe8e1d6).toString(16).padStart(6, '0')}`;
    this.finEl.innerHTML = `<div class="rs-cat-head"><b>${e(this.t('Zemin ve duvar'))}</b><button type="button" class="small ghost rs-fin-x" title="${e(this.t('Kapat'))}">${ICON.close}</button></div>
      <div class="rs-cat-group"><span>${e(this.t('Zemin'))}</span><div class="rs-fsw">${FLOOR_OPTIONS.map(
        ([k, lbl, c]) => `<button type="button" class="rs-swatch${cur.floor === k ? ' on' : ''}" data-floor="${k}" title="${e(this.t(lbl))}" aria-label="${e(this.t(lbl))}" style="--c:${c}"><i></i><span>${e(this.t(lbl))}</span></button>`,
      ).join('')}</div></div>
      <div class="rs-cat-group"><span>${e(this.t('Duvar'))}</span><div class="rs-fsw rs-fsw-wall">${WALL_COLORS.map(
        (c) => `<button type="button" class="rs-dot${!cur.wallTile && wallHex === c ? ' on' : ''}" data-wall="${c}" title="${c}" aria-label="${c}" style="--c:${c}"></button>`,
      ).join('')}<label class="rs-dot rs-dot-pick" title="${e(this.t('Başka renk seç'))}">＋<input type="color" class="rs-fin-wallc" value="${wallHex}" aria-label="${e(this.t('Duvar rengi'))}"></label>
        <button type="button" class="small rs-fin-tile${cur.wallTile ? ' on' : ''}" data-wall="tile">▦ ${e(this.t('Fayans'))}</button></div></div>
      <div class="rs-fin-foot"><button type="button" class="small ghost rs-fin-def"${custom.floor || custom.wall ? '' : ' disabled'}>${ICON.reset} ${e(this.t('Varsayılan'))}</button></div>`;
  }

  finishClick(e) {
    if (e.target.closest('.rs-fin-x')) return this.showFinish(false);
    if (e.target.closest('.rs-fin-def')) return this.setFinish(null);
    const fb = e.target.closest('[data-floor]');
    if (fb) return this.setFinish({ floor: fb.dataset.floor });
    const wb = e.target.closest('[data-wall]');
    if (wb) this.setFinish({ wall: wb.dataset.wall });
  }

  /** Oda türüne göre zemin / duvar seçimini kaydet ve sahneyi yeniden kur (kamera yerinde kalır) */
  setFinish(v) {
    const room = this.curRoom;
    if (!room) return;
    const next = v ? { ...(loadFinish(room) || {}), ...v } : null;
    storeFinish(room, next);
    clearTimeout(this.finT);
    // renk seçici sürüklenirken sahneyi her adımda kurmamak için kısa gecikme
    this.finT = setTimeout(() => {
      this.build();
      if (!this.finEl.hidden) this.showFinish(true);
    }, v?.wall?.startsWith?.('#') && !WALL_COLORS.includes(v.wall) ? 120 : 0);
  }

  rotateSel() {
    const it = this.sel && this.furn?.byId.get(this.sel);
    if (!it?.pos || it.type === 'wall') return;
    const { L, W, zones, shape } = this.furn;
    const r0 = footprint(it, it.pos.x, it.pos.z, it.pos.ry);
    const ry = it.pos.ry - Math.PI / 2;
    // ayak izinin ortası yerinde kalsın
    const r1 = footprint(it, it.pos.x, it.pos.z, ry);
    const want = clampIn(it, { x: it.pos.x + (r0.x0 + r0.x1 - r1.x0 - r1.x1) / 2, z: it.pos.z + (r0.z0 + r0.z1 - r1.z0 - r1.z1) / 2, ry }, L, W);
    const p = findSpot(it, want, this.others(it).map((o) => ({ ...o })), { L, W, zones, shape });
    if (!p) return this.showSel('rotate');
    it.pos = p;
    this.applyPos(it);
    this.saveItem(it);
    this.showSel();
  }

  // ------------------------------------------------------------ yürüme (birinci şahıs)

  walkCtx() {
    const f = this.furn;
    return { L: f.L, W: f.W, shape: f.shape, blocks: walkBlockers(f.items) };
  }

  setWalking(on) {
    on = !!on && !!this.furn && !!this.renderer;
    if (on === !!this.walking) return;
    const cam = this.camera;
    if (on) {
      if (this.moving) this.setMoving(false);
      this.preWalk = { pos: cam.position.clone(), target: this.controls.target.clone(), fov: cam.fov, userMoved: this.userMoved };
      const ctx = this.walkCtx();
      const p = startSpot(this.entry, ctx);
      this.walk = { ...p, yaw: startYaw(p), pitch: -0.08, keys: new Set(), stick: [0, 0], bob: 0, goal: null, furn: this.furn, ctx, eye: this.walk?.eye ?? EYE };
      this.controls.enabled = false;
      cam.fov = 72;
      cam.updateProjectionMatrix();
    } else {
      const w = this.preWalk;
      cam.fov = w?.fov ?? 45;
      cam.updateProjectionMatrix();
      if (w) {
        cam.position.copy(w.pos);
        this.controls.target.copy(w.target);
        this.userMoved = w.userMoved;
      }
      this.controls.enabled = true;
      this.walk.keys.clear();
      this.walk.stick = [0, 0];
    }
    this.walking = on;
    this.walkBtn.setAttribute('aria-pressed', String(on));
    this.walkBar.hidden = !on;
    this.stickEl.hidden = !on;
    this.el.classList.toggle('walking', on);
    // telefonda (önizleme küçük) yürürken tam ekran
    this.setFull(on && (this.el.classList.contains('inline') || this.narrow));
    if (on) {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches;
      this.el.querySelector('.rs-wk-info').textContent = this.t(
        coarse ? 'Joystick: yürü · sürükle: etrafa bak · dokun: oraya yürü' : 'W A S D / oklar: yürü · Shift: koş · sürükle: etrafa bak · tıkla: oraya yürü',
      );
      this.eyeLabel();
      this.canvas.focus({ preventScroll: true });
    } else this.controls.update();
    this.cutaway();
    this.dirty = true;
  }

  setFull(on) {
    on = !!on;
    const was = this.el.classList.contains('full');
    // tam ekranda öğe gövdeye taşınır (panelin kaydırma/dönüşüm katmanının ve alt menünün üstünde kalsın)
    if (on && !was) {
      this.fullHome = { parent: this.el.parentElement, next: this.el.nextSibling, css: this.el.style.cssText };
      document.body.appendChild(this.el);
    }
    if (!on && was && this.fullHome) {
      const h = this.fullHome;
      this.fullHome = null;
      if (h.parent && h.parent !== document.body) h.parent.insertBefore(this.el, h.next && h.next.parentElement === h.parent ? h.next : null);
      this.el.style.cssText = h.css;
    }
    this.el.classList.toggle('full', on);
    this.el.querySelector('.rs-full')?.setAttribute('aria-pressed', String(!!on));
    this.size = null;
    this.dirty = true;
  }

  toggleEye() {
    if (!this.walk) return;
    this.walk.eye = this.walk.eye > 1.3 ? 1.1 : EYE;
    this.eyeLabel();
    this.dirty = true;
  }

  eyeLabel() {
    const b = this.el.querySelector('.rs-eye');
    const e = this.walk?.eye ?? EYE;
    b.innerHTML = `${ICON.walk} <span>${String(e.toFixed(2)).replace('.', ',')} m</span>`;
  }

  initWalk() {
    // bakış: sürükle; kısa tık/dokunuş: zemindeki o noktaya yürü
    const ndc = new THREE.Vector2();
    const floorP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    let look = null;
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.walking || e.button > 0) return;
      look = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, touch: e.pointerType !== 'mouse' };
      this.canvas.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.walking || !look || look.id !== e.pointerId) return;
      const k = look.touch ? 0.006 : 0.0042;
      const w = this.walk;
      w.yaw -= (e.clientX - look.x) * k;
      w.pitch = Math.max(-1.35, Math.min(1.35, w.pitch - (e.clientY - look.y) * k));
      look.x = e.clientX;
      look.y = e.clientY;
      if (Math.hypot(e.clientX - look.x0, e.clientY - look.y0) > 6) w.goal = null;
      this.dirty = true;
    });
    const up = (e) => {
      if (!look || look.id !== e.pointerId) return;
      const tap = Math.hypot(e.clientX - look.x0, e.clientY - look.y0) <= 6;
      look = null;
      if (!this.walking || !tap || e.type === 'pointercancel') return;
      const r = this.canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.ray.setFromCamera(ndc, this.camera);
      const p = this.ray.ray.intersectPlane(floorP, new THREE.Vector3());
      if (p && this.ray.ray.direction.y < -0.02) this.walk.goal = { x: p.x, z: p.z };
    };
    this.canvas.addEventListener('pointerup', up);
    this.canvas.addEventListener('pointercancel', up);
    this.canvas.addEventListener('wheel', (e) => {
      if (this.walking) e.preventDefault();
    }, { passive: false });
    // klavye: odak yazı alanında değilken
    const CODES = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'KeyQ', 'KeyE']);
    window.addEventListener('keydown', (e) => {
      if (!this.walking || e.target.closest?.('input,select,textarea,[contenteditable]')) return;
      if (e.key === 'Escape') return this.setWalking(false);
      if (!CODES.has(e.code)) return;
      e.preventDefault();
      this.walk.keys.add(e.code);
      if (!e.code.startsWith('Shift')) this.walk.goal = null;
    });
    window.addEventListener('keyup', (e) => this.walk?.keys.delete(e.code));
    window.addEventListener('blur', () => this.walk?.keys.clear());
    // ekran joystick'i
    const knob = this.stickEl.querySelector('i');
    let sid = null;
    const setStick = (e) => {
      const r = this.stickEl.getBoundingClientRect();
      const R = r.width / 2;
      let dx = (e.clientX - r.left - R) / R;
      let dy = (e.clientY - r.top - R) / R;
      const m = Math.hypot(dx, dy);
      if (m > 1) {
        dx /= m;
        dy /= m;
      }
      this.walk.stick = [dx, dy];
      this.walk.goal = null;
      knob.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`;
    };
    this.stickEl.addEventListener('pointerdown', (e) => {
      if (!this.walking) return;
      sid = e.pointerId;
      this.stickEl.setPointerCapture(e.pointerId);
      setStick(e);
      e.preventDefault();
    });
    this.stickEl.addEventListener('pointermove', (e) => e.pointerId === sid && setStick(e));
    const release = (e) => {
      if (e.pointerId !== sid) return;
      sid = null;
      if (this.walk) this.walk.stick = [0, 0];
      knob.style.transform = '';
    };
    this.stickEl.addEventListener('pointerup', release);
    this.stickEl.addEventListener('pointercancel', release);
  }

  /** Her karede: girdiden hareket, çarpışma, adım sallanması ve kamera */
  walkStep(dt) {
    const w = this.walk;
    if (w.furn !== this.furn) {
      // değerler değişti, oda yeniden kuruldu: engelleri yenile, duvarın/eşyanın içinde kalındıysa kapıya dön
      w.furn = this.furn;
      w.ctx = this.walkCtx();
      if (!freeAt(w.x, w.z, w.ctx)) Object.assign(w, startSpot(this.entry, w.ctx));
      w.goal = null;
    }
    const k = (c) => (w.keys.has(c) ? 1 : 0);
    let fwd = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') - w.stick[1];
    let side = k('KeyD') - k('KeyA') + k('KeyE') - k('KeyQ') + w.stick[0];
    const turn = k('ArrowLeft') - k('ArrowRight');
    if (turn) {
      w.yaw += turn * 1.9 * dt;
      w.goal = null;
    }
    const run = k('ShiftLeft') || k('ShiftRight') || Math.hypot(...w.stick) > 0.95;
    let speed = run ? RUN_SPEED : WALK_SPEED;
    if (w.goal && !fwd && !side) {
      const dx = w.goal.x - w.x;
      const dz = w.goal.z - w.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.08) w.goal = null;
      else {
        // hedefe dönerek yürü
        const want = Math.atan2(-dx, -dz);
        let da = want - w.yaw;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        w.yaw += Math.sign(da) * Math.min(Math.abs(da), 3.2 * dt);
        fwd = Math.abs(da) < 1.2 ? 1 : 0;
        speed = Math.min(WALK_SPEED, d / Math.max(dt, 1e-3));
      }
    }
    const [mx, mz] = moveVector(fwd, side, w.yaw, speed, dt);
    let moved = 0;
    if (mx || mz) {
      const r = stepWalk(w, mx, mz, w.ctx);
      moved = Math.hypot(r.x - w.x, r.z - w.z);
      w.x = r.x;
      w.z = r.z;
      if (w.goal && moved < 1e-4) w.goal = null; // önü kapalı
    }
    // yürürken hafif baş sallanması
    if (moved > 0) w.bob += moved * 5.2;
    else w.bob += (Math.round(w.bob / Math.PI) * Math.PI - w.bob) * Math.min(1, dt * 8);
    const cam = this.camera;
    const y = w.eye + Math.abs(Math.sin(w.bob)) * 0.022;
    if (cam.position.x !== w.x || cam.position.z !== w.z || cam.position.y !== y || cam.rotation.x !== w.pitch || cam.rotation.y !== w.yaw) {
      cam.position.set(w.x, y, w.z);
      cam.rotation.set(w.pitch, w.yaw, 0, 'YXZ');
      this.dirty = true;
    }
  }

  setMoving(on) {
    if (on && this.walking) this.setWalking(false);
    this.moving = !!on && !!this.furn;
    this.moveBtn.setAttribute('aria-pressed', String(this.moving));
    this.moveBar.hidden = !this.moving;
    this.el.classList.toggle('moving', this.moving);
    if (!this.moving) {
      this.showCatalog(false);
      this.sel = null;
      this.drag = null;
      if (this.controls) this.controls.enabled = true;
    } else this.canvas.focus({ preventScroll: true });
    this.showSel();
  }

  /** Seçili eşyanın zemindeki izi (yeşil: uygun, kırmızı: çakışıyor) ve bilgi satırı */
  showSel(why = null) {
    if (this.selMark) {
      this.selMark.parent?.remove(this.selMark);
      this.selMark.geometry.dispose();
      this.selMark.material.dispose();
      this.selMark = null;
    }
    const info = this.el.querySelector('.rs-mv-info');
    const rot = this.el.querySelector('.rs-rot');
    const it = this.moving && this.sel && this.furn?.byId.get(this.sel);
    rot.disabled = !it || it.type === 'wall';
    this.el.querySelector('.rs-del').disabled = !it?.pos || !!it.fixed;
    const ed = this.el.querySelector('.rs-edit');
    ed.hidden = !it?.pos || !!it.fixed;
    if (!ed.hidden) {
      if (document.activeElement !== this.colorIn) this.colorIn.value = itemColor(it);
      const s = it.scale || 1;
      this.el.querySelector('.rs-szv').textContent = `${Math.round(s * 100)}%`;
      const [dn, up] = this.el.querySelectorAll('.rs-sz');
      dn.disabled = s <= ITEM_SCALE.min + 1e-6;
      up.disabled = s >= ITEM_SCALE.max - 1e-6;
      this.el.querySelector('.rs-dup').disabled = !catalogKindOf(it);
      this.el.querySelector('.rs-ed-reset').disabled = !it.color && !it.scale;
    }
    if (!it?.pos) {
      info.textContent = this.t('Bir eşyayı sürükle');
      this.dirty = true;
      return;
    }
    const REASON = { door: 'kapının önü', window: 'pencerenin önü', panel: 'sigorta kutusunun önü', weak: 'zayıf akım kutusunun önü', switch: 'anahtarın önü', oven: 'fırın kolonu', ac: 'klima', bounds: 'oda dışı', rotate: 'döndürmeye yer yok', size: 'büyütmeye yer yok' };
    const other = why && this.furn.byId.get(why);
    const reason = why ? (REASON[why] ? this.t(REASON[why]) : other ? this.t(other.label) : why) : '';
    info.textContent = `${this.t(it.label)}${why ? ` — ${this.t('olmaz')}: ${reason}` : it.type === 'wall' ? ` · ${this.t('duvar boyunca kaydır')}` : ''}`;
    info.classList.toggle('bad', !!why);
    let geo;
    let y = 0.02;
    if (it.type === 'wall') {
      geo = new THREE.PlaneGeometry(it.w, it.h);
      y = 0;
    } else {
      const r = footprint(it, it.pos.x, it.pos.z, it.pos.ry);
      geo = new THREE.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0);
      geo.rotateX(-Math.PI / 2);
      geo.translate((r.x0 + r.x1) / 2, y, (r.z0 + r.z1) / 2);
    }
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: why ? 0xff4d5e : 0x4ade80, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false }));
    m.renderOrder = 5;
    if (it.type === 'wall') {
      const p = it.pos;
      const { wg, lx } = this.wallRef(p.face, p.along);
      m.position.set(lx, it.y + it.h / 2, 0.04);
      wg.add(m);
    } else this.root.add(m);
    this.selMark = m;
    this.dirty = true;
  }

  /** Duvara nesne tak: along = duvar boyunca dünya x (N/S) ya da z (W/E) koordinatı; out: duvardan dışarı (odaya) mesafe */
  mount(obj, face, along, y, out = 0, cross = null) {
    const { wg, lx } = this.wallRef(face, along, cross);
    obj.position.set(lx, y, out);
    wg.add(obj);
    return obj;
  }

  /**
   * Duvar grubu ve yerel x: dikdörtgende yüz adıyla; çokgen planda aynı yöndeki duvarlardan
   * cross (duvara dik koordinat) verilmişse en yakını, verilmemişse along'u kapsayan en dıştaki.
   */
  wallRef(face, along, cross = null) {
    const sgn = face === 'N' || face === 'E' ? 1 : -1;
    if (!this.shape) return { wg: this.wallGroups[face], lx: sgn * along };
    const ns = face === 'N' || face === 'S';
    const e = cross != null ? edgeNear(this.shape, face, ns ? along : cross, ns ? cross : along) : edgeFor(this.shape, face, along) || edgeNear(this.shape, face, ns ? along : 0, ns ? 0 : along);
    return { wg: this.edgeGroups[e.i], lx: sgn * (along - (e.a0 + e.a1) / 2) };
  }

  /** Dünya noktasındaki (p = [x, y, z]) duvara tak */
  mountP(obj, face, p, y = p[1], dAlong = 0) {
    const ns = face === 'N' || face === 'S';
    return this.mount(obj, face, (ns ? p[0] : p[2]) + dAlong, y, 0, ns ? p[2] : p[0]);
  }

  /** Tesisat çizimi: devre kabloları, buatlar, kasalar, pano, anahtar, prizler; dönen: devre listesi */
  drawInstall(inst, { sockLook = 'schuko', withLabels = true, cableColors = null } = {}) {
    const { L, W } = inst;
    if (inst.panel) this.mountP(panelModel(), inst.panel.face, inst.panel.p);
    if (inst.feed) {
      // antredeki daire tablosundan gelen hatların geçiş buatı (üst tesisat bölgesi)
      this.mountP(buatModel(), inst.feed.face, inst.feed.p);
      const fbx = flushBox([]);
      this.mountP(fbx, inst.feed.face, inst.feed.p);
      this.xrayObjs.push(fbx);
    }
    const swg = switchModel(1);
    this.mountP(swg, 'S', inst.switch.p);
    const fb = flushBox();
    this.mountP(fb, 'S', inst.switch.p);
    this.xrayObjs.push(fb);
    for (const b of inst.buat) {
      const m = buatModel();
      this.mountP(m, b.face, b.p);
      const box = flushBox([]);
      // içinde üç klemens (L, N, PE)
      ['#7a4a26', '#2f6fdc', '#9bc53d'].forEach((c, i) => {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.018, 0.012), new THREE.MeshStandardMaterial({ color: 0xf2f2ef, roughness: 0.4 }));
        w.position.set((i - 1) * 0.016, 0, -0.02);
        const lev = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.005, 0.012), new THREE.MeshStandardMaterial({ color: 0xf28c28, roughness: 0.45 }));
        lev.position.set((i - 1) * 0.016, 0.011, -0.02);
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.03, 6), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
        core.position.set((i - 1) * 0.016, -0.022, -0.02);
        box.add(w, lev, core);
      });
      this.mountP(box, b.face, b.p);
      this.xrayObjs.push(box);
    }
    for (const s of inst.sockets) {
      this.mountP(socketModel(sockLook), s.face, s.p);
      if (!['surface', 'cee-blue', 'cee-red'].includes(sockLook)) {
        const kb = flushBox();
        this.mountP(kb, s.face, s.p);
        this.xrayObjs.push(kb);
      }
    }
    if (inst.weakBox) {
      const wb = panelModel([['TV', '#34d399'], ['NET', '#34d399']]);
      wb.scale.setScalar(0.62);
      this.mountP(wb, inst.weakBox.face, inst.weakBox.p);
    }
    if (inst.weakOut) {
      this.mountP(socketModel('data'), inst.weakOut.face, inst.weakOut.p);
      this.mountP(socketModel('tv'), inst.weakOut.face, inst.weakOut.p, inst.weakOut.p[1], 0.1 * (inst.weakOut.face === 'E' || inst.weakOut.face === 'N' ? 1 : -1));
    }
    if (inst.special?.kind === 'klima') {
      const ac = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.28, 0.2), mat(0xf7f7f5, 0.35));
      body.position.set(0, 0, 0.1);
      ac.add(body);
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.012, 0.05), mat(0xe0e0de, 0.4));
      slat.position.set(0, -0.12, 0.2);
      slat.rotation.x = 0.5;
      ac.add(slat);
      ac.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = true));
      this.mountP(ac, 'E', inst.special.p, inst.special.p[1] + 0.25);
    } else if (inst.special) {
      const ov = new THREE.Group();
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.1, 0.58), mat(0xf2f0eb, 0.35));
      col.position.set(0, 1.05, 0.29);
      ov.add(col);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.02), mat(0x0d0e10, 0.08, 0, { clearcoat: 1 }));
      door.position.set(0, 1.1, 0.585);
      ov.add(door);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.03), mat(0xc9ccd2, 0.2, 1));
      bar.position.set(0, 1.38, 0.61);
      ov.add(bar);
      ov.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = true));
      this.mountP(ov, 'N', inst.special.p, 0);
    }
    // kablolar
    const cg = new THREE.Group();
    cg.userData.xray = true;
    for (const c of inst.circuits) {
      const col = cableColors?.[c.id] || c.color;
      if (Array.isArray(col)) cg.add(gradientTube(c.main, 0.011, col[0], col[1]));
      else cg.add(cableTube(c.main, 0.009, col));
      for (const b of c.branches) cg.add(cableTube(b, 0.008, Array.isArray(col) ? col[0] : col));
      // kablonun içinden geçtiği boru (sıva altı spiral boru)
      if (!c.noConduit) {
        cg.add(conduitTube(c.main, c.id === 'light' ? 0.017 : 0.02));
        for (const b of c.branches) cg.add(conduitTube(b, 0.017));
      }
      if (withLabels) {
        // en uzun yatay parçanın ortasına kısa etiket
        let best = null;
        for (let i = 1; i < c.main.length; i++) {
          const a = c.main[i - 1];
          const b = c.main[i];
          const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
          if (Math.abs(a[1] - b[1]) < 1e-6 && (!best || len > best.len)) best = { len, p: [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2] };
        }
        if (best) {
          const s = label(`${this.t(c.name)} · ${c.cable.replace('NYM ', '')}`, { h: 0.2 * (this.labelScale || 1), border: c.color });
          s.position.set(best.p[0], best.p[1] + 0.16, best.p[2]);
          cg.add(s);
        }
      }
    }
    if (withLabels) {
      // tesisat noktalarının adları (yalnız Tesisat görünümünde)
      const ls = 0.13 * (this.labelScale || 1);
      const tagAt = (text, face, p, dy, border) => {
        const tg = label(text, { h: ls, border });
        const ns = face === 'N' || face === 'S';
        const { wg: q, lx } = this.wallRef(face, ns ? p[0] : p[2], ns ? p[2] : p[0]);
        tg.position.set(lx, p[1] + dy, 0.12);
        q.add(tg);
        tg.userData.xray = true;
        this.xrayObjs.push(tg);
      };
      if (inst.panel) tagAt(this.t('Sigorta kutusu'), inst.panel.face, inst.panel.p, 0.4, '#9aa3b2');
      if (inst.feed) tagAt(this.t('Antredeki tablodan'), inst.feed.face, inst.feed.p, -0.16, '#9aa3b2');
      tagAt(this.t('Anahtar') + ' · 1,05 m', 'S', inst.switch.p, -0.17, CIRCUIT_COLORS.light);
      for (const b of inst.buat) tagAt(this.t('Buat'), b.face, b.p, -0.14, CIRCUIT_COLORS.light);
      inst.sockets.forEach((sk, i) => tagAt(`P${i + 1}`, sk.face, sk.p, 0.15, CIRCUIT_COLORS.socket));
      if (inst.weakBox) tagAt(this.t('Zayıf akım kutusu'), inst.weakBox.face, inst.weakBox.p, -0.27, CIRCUIT_COLORS.weak);
    }
    this.root.add(cg);
    this.xrayObjs.push(cg);
    return inst.circuits;
  }

  /** Tesisat görünümünü uygula: duvarlar saydam, kablolar ve kasalar görünür */
  applyXray() {
    this.wireBtn.setAttribute('aria-pressed', String(this.xray));
    this.heatBtn.setAttribute('aria-pressed', String(this.heat));
    for (const m of this.xrayMats || []) {
      m.transparent = this.xray;
      m.opacity = this.xray ? (m === this.ceilM ? 0.35 : 0.3) : 1;
      m.depthWrite = !this.xray;
      m.needsUpdate = true;
    }
    for (const o of this.xrayObjs || []) o.visible = this.xray;
    this.dirty = true;
  }

  circuitLegend(circuits, note = true) {
    return `<div class="rs-circ">${circuits
      .map((c) => {
        const pts = (c.points || []).filter(([n]) => n > 0).map(([n, w]) => `${n} ${this.t(w)}`).join(' · ');
        const cores = (c.cores || []).map((k) => `<i class="rs-core" style="background:${k}"></i>`).join('');
        const sub = c.conduit ? `<div class="rs-sub2">${cores}<span>${esc(this.t(c.conduit))}${pts ? ' · ' + esc(pts) : ''}</span></div>` : '';
        return `<div class="rs-row"><span><i class="rs-sw" style="background:${c.color}"></i>${esc(this.t(c.name))}</span><b>${esc(c.cable.replace('NYM ', ''))} · ${esc(c.breaker)} · ${nf(c.len, 1)} m</b></div>${sub}`;
      })
      .join('')}</div>${note ? `<p class="rs-note">${esc(this.t('Kablolar duvarda tesisat bölgelerinden (sarı şeritler: tavandan ve yerden 15–45 cm) yatay, köşe ve kapı kenarlarından dikey gider. Duvara delik açarken bu bölgelerden kaçın. Uzunluklar kutu paylarıyla birlikte metrajdır.'))}</p>` : ''}`;
  }

  // ------------------------------------------------------------ eski şematik yapı taşları (kablo / daire)

  room(L, W, H, { floor = null, wallH = H, color = 0xd9dce6 } = {}) {
    const g = new THREE.Group();
    const fm = floor || mat(0xffffff, 0.5, 0, { map: parquetTex('oak') });
    const f = new THREE.Mesh(scaleUV(new THREE.PlaneGeometry(L, W), L / 2, W / 2), fm);
    f.rotation.x = -Math.PI / 2;
    f.receiveShadow = true;
    g.add(f);
    const wm = wallMat(color);
    const walls = [
      [L, [0, wallH / 2, -W / 2 - 0.05], 0, new THREE.Vector3(0, 0, -1)],
      [L, [0, wallH / 2, W / 2 + 0.05], Math.PI, new THREE.Vector3(0, 0, 1)],
      [W, [-L / 2 - 0.05, wallH / 2, 0], Math.PI / 2, new THREE.Vector3(-1, 0, 0)],
      [W, [L / 2 + 0.05, wallH / 2, 0], -Math.PI / 2, new THREE.Vector3(1, 0, 0)],
    ];
    for (const [len, pos, ry, out] of walls) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(len + 0.2, wallH, 0.1), wm);
      m.position.set(...pos);
      m.rotation.y = ry;
      m.userData.out = out;
      g.add(m);
      this.walls.push(m);
    }
    this.root.add(g);
    this.bounds = { L, W, H };
    this.labelScale = Math.min(2.4, Math.max(1, Math.max(L, W) / 5.5));
    return g;
  }

  lamp(x, y, z, { color = '#fff4e2', on = true, r = 0.16 } = {}) {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.035, 24), new THREE.MeshBasicMaterial({ color: on ? color : '#777b88' }));
    g.add(disc);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: on ? 0.9 : 0 }));
    glow.scale.set(r * 4.5, r * 4.5, 1);
    g.add(glow);
    g.position.set(x, y, z);
    this.root.add(g);
    return g;
  }

  box(w, h, d, color, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
    m.position.set(x, y + h / 2, z);
    m.castShadow = m.receiveShadow = true;
    this.root.add(m);
    return m;
  }

  tag(text, x, y, z, o = {}) {
    const s = label(text, { ...o, h: (o.h || 0.3) * (this.labelScale || 1) });
    s.position.set(x, y, z);
    this.root.add(s);
    return s;
  }

  panel(x, y, z, ry = Math.PI / 2) {
    const g = panelModel();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    this.root.add(g);
    return g;
  }

  /** Yol boyunca akan akım noktacıkları */
  flow(pts, count, speed, color = '#9ff2ff') {
    const total = pathLength(pts);
    const dots = [];
    const mat0 = new THREE.MeshBasicMaterial({ color, toneMapped: false });
    const geo = new THREE.SphereGeometry(0.022, 8, 6);
    const grp = new THREE.Group();
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat0);
      m.userData.s = (i / count) * total;
      grp.add(m);
      dots.push(m);
    }
    this.root.add(grp);
    return { group: grp, step: (dt) => {
      for (const m of dots) {
        m.userData.s = (m.userData.s + dt * speed) % total;
        m.position.set(...pointAt(pts, m.userData.s));
      }
    } };
  }

  legendHTML(rows, extra = '') {
    this.legend.innerHTML = `${rows.map(([k, v, cls]) => `<div class="rs-row${cls ? ` ${cls}` : ''}"><span>${esc(this.t(k))}</span><b>${esc(v)}</b></div>`).join('')}${extra}`;
  }

  // ------------------------------------------------------------ 1) oda aydınlatması

  buildLux(d) {
    const { L, W, H, nx, ny, flux, work, Eact, E } = d;
    const fx = fixtureById(d.fixture);
    const m = d.m || 1;
    const drop = fx?.drop || 0;
    // oda planı: dikdörtgen değilse çokgen (armatürler plan parçalarına dağıtılmış olarak gelir)
    const sh = d.shape ? makeShape(d.shape) : null;
    const poly = sh && !sh.rect ? sh : null;
    const pts = d.lamps?.length ? d.lamps : lampGrid(L, W, nx, ny);
    const g = luxGrid({ L, W, H, nx, ny, flux, work, Eact, m, drop, lamps: pts, shape: poly });
    let floorMat = null;
    const top = Math.max(g.max, E * 1.25);
    if (this.heat) {
      const cv = document.createElement('canvas');
      cv.width = g.nx;
      cv.height = g.nz;
      const ctx = cv.getContext('2d');
      const img = ctx.createImageData(g.nx, g.nz);
      for (let i = 0; i < g.vals.length; i++) {
        // plan dışı hücre: kenarda renk karışmasın diye ortalama
        const [r, gg, b] = heatRGB((Number.isNaN(g.vals[i]) ? g.avg : g.vals[i]) / top);
        img.data.set([r, gg, b, 255], i * 4);
      }
      ctx.putImageData(img, 0, 0);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.magFilter = THREE.LinearFilter;
      floorMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    }
    const room = d.room || 'living';
    this.house({ L, W, H, room, floorMat, furniture: !this.heat, shape: poly });
    const color = cctColor(fx?.cct || 4000);
    const nLamps = pts.length;
    const exp = exposureFor(Eact);
    this.renderer.toneMappingExposure = exp;
    const glow = 3.2 / exp;
    const lightPts = [];
    if (fx?.type === 'strip') {
      // gizli ışık: tavan çevresinde alçı kartonpiyer, ışık tavana vurur
      const cove = mat(0xf6f6f3, 0.9);
      const em = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: color, emissiveIntensity: glow });
      // kartonpiyer duvarlar boyunca: çokgen planda her duvarın önünde (köşelerde üst üste biner)
      const runs = poly
        ? poly.edges.map((e) => {
            const ns = e.face === 'N' || e.face === 'S';
            const c = e.c - (e.face === 'N' || e.face === 'W' ? -0.15 : 0.15);
            const mid = (e.a0 + e.a1) / 2;
            return ns ? [e.len, mid, c, 0, 0, e.n[1]] : [e.len, c, mid, Math.PI / 2, e.n[0], 0];
          })
        : [
            [L, 0, -W / 2 + 0.15, 0, 0, -1],
            [L, 0, W / 2 - 0.15, 0, 0, 1],
            [W - 0.6, -L / 2 + 0.15, 0, Math.PI / 2, -1, 0],
            [W - 0.6, L / 2 - 0.15, 0, Math.PI / 2, 1, 0],
          ];
      for (const [w, x, z, ry, ox, oz] of runs) {
        const c = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 0.3), cove);
        c.position.set(x, H - 0.07 - 0.12, z);
        c.rotation.y = ry;
        c.castShadow = c.receiveShadow = true;
        this.root.add(c);
        const s = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.01, 0.02), em);
        s.position.set(x + 0.1 * ox, H - 0.12, z + 0.1 * oz);
        s.rotation.y = ry;
        this.root.add(s);
      }
      const ring = (poly ? offsetPts(poly, -0.3) : [[-L / 2 + 0.3, W / 2 - 0.3], [-L / 2 + 0.3, -W / 2 + 0.3], [L / 2 - 0.3, -W / 2 + 0.3], [L / 2 - 0.3, W / 2 - 0.3]]).map(([x, z]) => [x, 0, z]);
      ring.push(ring[0]);
      const per = pathLength(ring);
      const n = Math.min(this.lowQ ? 8 : 12, Math.max(4, Math.round(per / 2)));
      for (let i = 0; i < n; i++) {
        const p = pointAt(ring, ((i + 0.5) / n) * per);
        lightPts.push([p[0], H - 0.3, p[2]]);
      }
      this.lightGrid(lightPts, (flux * nLamps) / (Math.PI * lightPts.length) * 0.6, color, 160, this.lowQ ? 1 : 2);
    } else {
      const along = fx && (fx.type === 'batten' || fx.id === 'pn-30120' || fx.id === 'pd-linear' || fx.type === 'track') && L >= W;
      for (const [x, z] of pts) {
        const mdl = this.prepFixture(fixtureModel(fx || { type: 'downlight', id: 'dl-15' }, { color }), exp);
        if (along) mdl.rotation.y = Math.PI / 2;
        mdl.position.set(x, H, z);
        setFixture(mdl, true, glow);
        this.root.add(mdl);
        lightPts.push([x, H + mdl.userData.lightY - 0.04, z]);
      }
      // aşağı yönlü tepe şiddeti (cd): I0 = Φ(m+1)/2π ; geniş armatürde noktasal kaynak Φ/π
      const beam = fx?.beam ?? 120;
      const I0 = beam <= 110 ? (flux * (m + 1)) / (2 * Math.PI) : flux / Math.PI;
      this.lightGrid(lightPts, I0, color, beam, this.heat ? 0 : this.lowQ ? 1 : 2);
    }
    this.fill(Math.max(Eact * 0.12, (Eact - g.direct) * 0.6));
    // pencere dışı akşam: aydınlatma yapay
    this.scene.background = new THREE.Color(0x0e1224);
    // tesisat
    const special = { kitchen: 'firin', bath: null, corridor: null, workshop: null, store: null }[room];
    const sk = socketFor(d.socket, room);
    const sockLook = sk.look === 'popup' ? 'schuko' : sk.look;
    const inst = roomInstall({
      L,
      W,
      H,
      room,
      shape: poly,
      lamps: pts,
      sockets: d.sockets ?? socketCount(room, poly ? poly.A : L * W),
      socketH: sk.h ?? 0.4,
      special: special === undefined ? 'klima' : special,
      weak: ['living', 'study', 'class', 'shop'].includes(room),
      panel: hasPanel(room),
    });
    const circuits = this.drawInstall(inst, { sockLook });
    // ölçüler
    const dims = new THREE.Group();
    const lab = (txt, x, y, z) => {
      const s = label(txt, { h: 0.24 * this.labelScale });
      s.position.set(x, y, z);
      dims.add(s);
    };
    if (poly) {
      // her duvarın boyu, duvarın dışında
      for (const e of poly.edges) {
        if (e.len < 0.6) continue;
        const ns = e.face === 'N' || e.face === 'S';
        const mid = (e.a0 + e.a1) / 2;
        const o = e.c + (e.face === 'N' || e.face === 'W' ? -0.45 : 0.45);
        lab(`${nf(e.len, 2)} m`, ns ? mid : o, 0.05, ns ? o : mid);
      }
      const v = poly.pts.find((q, i) => poly.convex[i]) || poly.pts[0];
      lab(`${nf(H, 2)} m`, v[0] - 0.15, H / 2, v[1] - 0.15);
    } else {
      lab(`${nf(L, 2)} m`, 0, 0.05, W / 2 + 0.45);
      lab(`${nf(W, 2)} m`, L / 2 + 0.55, 0.05, 0);
      lab(`${nf(H, 2)} m`, -L / 2 - 0.15, H / 2, -W / 2 - 0.15);
    }
    this.root.add(dims);
    this.tag(poly ? `${nLamps} × ${fx ? this.t(fx.name) : this.t('armatür')} · ${nf(poly.A, 1)} m²` : `${nx} × ${ny} = ${nx * ny} × ${fx ? this.t(fx.name) : this.t('armatür')}`, 0, H + 0.4, 0, { h: 0.26 });
    const bar = Array.from({ length: 6 }, (_, i) => `rgb(${heatRGB(i / 5).join(',')})`).join(',');
    this.legendFor = () => {
      if (this.xray) {
        const pn = inst.panel
          ? this.t('Sigorta kutusu (daire tablosu) burada: girişin yanında, kolay erişilen kuru yerde (ETİY md. 51).')
          : room === 'class'
            ? this.t('Sigorta kutusu sınıfta değil, koridordaki kat tablosunda; hatlar oradan duvar içinden gelir.')
            : this.t('Sigorta kutusu bu odada değil, antredeki daire tablosunda (ETİY md. 51); hatlar oradan duvar içinden gelir.');
        this.legend.innerHTML = `<div class="rs-row"><span>${esc(this.t('Oda tesisatı'))}</span><b>${esc(this.t('örnek yerleşim'))}</b></div><div class="rs-note">${esc(pn)}</div>${this.circuitLegend(circuits)}`;
        return;
      }
      this.legendHTML(
        [
          ['Armatür', fx ? `${fx.name} · ${fx.cct} K` : `${nf(flux, 0)} lm`],
          ['Hedef', `${nf(E, 0)} lx`],
          ['Ortalama', `${nf(g.avg, 0)} lx`, g.avg >= E * 0.95 ? 'rs-ok' : 'rs-warn'],
          ['En düşük / en yüksek', `${nf(g.min, 0)} / ${nf(g.max, 0)} lx`],
          ['Düzgünlük (Emin/Eort)', nf(g.u0, 2), g.u0 >= 0.6 ? 'rs-ok' : 'rs-warn'],
          ['Toplam güç', `${nf(d.P, 0)} W`],
        ],
        this.heat
          ? `<div class="rs-scale"><i style="background:linear-gradient(90deg,${bar})"></i><span>0</span><span>${nf(top / 2, 0)}</span><span>${nf(top, 0)} lx</span></div><p class="rs-note">${esc(this.t('Renkler 0,75 m çalışma düzlemindeki aydınlığı gösterir.'))}</p>`
          : `<p class="rs-note">${esc(this.t('Işık ve gölgeler armatürün ışık akısı ve ışın açısıyla hesaplanır; "Tesisat" kabloların duvarda nereden geçtiğini gösterir.'))}</p>`,
      );
    };
    this.legendFor();
  }

  // ------------------------------------------------------------ 2) linye

  buildLine(d) {
    const sk = socketById(d.socket) || socketById('schuko');
    const lay = lineLayout({ ...d, socketH: sk.h });
    const { L, W, H } = lay;
    const lf = fixtureById(d.lamp) || fixtureById('dl-9');
    this.house({ L, W, H, room: d.type === 'special' ? 'kitchen' : 'living', furniture: d.type === 'light' });
    const endCol = dropColor(d.drop, d.limit);
    const circuits = this.drawInstall(lay.inst, { sockLook: sk.look === 'popup' ? 'schuko' : sk.look, withLabels: false, cableColors: { [lay.inst.circuits[0].id]: ['#22c55e', endCol] } });
    let totalLm = 0;
    if (d.type === 'light') {
      const color = cctColor(lf.cct);
      const pts = [];
      totalLm = lf.lm * lay.points.length;
      const E = (totalLm * 0.5 * 0.8) / (L * W);
      const exp = exposureFor(E);
      this.renderer.toneMappingExposure = exp;
      for (const q of lay.points) {
        const mdl = this.prepFixture(fixtureModel(lf, { color }), exp);
        mdl.position.set(q.p[0], H, q.p[2]);
        setFixture(mdl, true, 3.2 / exp);
        this.root.add(mdl);
        pts.push([q.p[0], H + mdl.userData.lightY - 0.04, q.p[2]]);
      }
      this.lightGrid(pts, lf.beam <= 95 ? (lf.lm * (beamM(lf.beam) + 1)) / (2 * Math.PI) : lf.lm / Math.PI, color, lf.beam, this.lowQ ? 1 : 2);
      this.fill(E * 0.35);
    } else {
      // gün ışığı yerine sıcak bir genel ışık
      const exp = exposureFor(220);
      this.renderer.toneMappingExposure = exp;
      this.addLight(0, H - 0.1, 0, { I: 600, color: cctColor(3500), beam: 120, shadow: !this.lowQ });
      this.fill(120);
    }
    this.scene.background = new THREE.Color(0x0e1224);
    const end = lay.path[lay.path.length - 1];
    const dropTag = label(`%${nf(d.drop, 2)}${d.drop > d.limit ? ' ⚠' : ''}`, { h: 0.28 * this.labelScale, border: endCol });
    dropTag.position.set(end[0], end[1] + 0.35, end[2]);
    this.root.add(dropTag);
    this.tag(`${this.t('Pano')} · B${d.In}`, lay.panel[0] + 0.6, lay.panel[1] + 0.5, lay.panel[2], { h: 0.24 });
    // prizler gerçek boyda küçük: numaralı işaret
    lay.points.forEach((q, i) => {
      if (q.kind !== 'socket') return;
      const n = { W: [1, 0], E: [-1, 0], N: [0, 1], S: [0, -1] }[q.face];
      this.tag(`P${i + 1}`, q.p[0] + n[0] * 0.25, q.p[1] + 0.25, q.p[2] + n[1] * 0.25, { h: 0.17 });
    });
    // akım hızı: akımla orantılı (görsel); noktalar yalnız Tesisat görünümünde
    const fl = this.flow(lay.path, Math.min(60, Math.round(pathLength(lay.path) * 4)), 0.4 + Math.min(3, d.I * 0.25));
    fl.group.userData.xray = true;
    this.xrayObjs.push(fl.group);
    this.animate = fl.step;
    const kind = { light: 'Aydınlatma linyesi', socket: 'Priz linyesi', special: 'Özel hat' }[d.type];
    const c0 = circuits[0];
    this.legendFor = () =>
      this.legendHTML(
        [
          ['Devre', this.t(kind)],
          [d.type === 'socket' ? 'Priz' : d.type === 'light' ? 'Armatür' : 'Cihaz', d.type === 'socket' ? `${d.n} × ${sk.name}` : d.type === 'light' ? `${d.n} × ${lf.name}` : this.t('Ankastre fırın / ocak')],
          ['Toplam güç', `${nf(d.P, 0)} W`],
          ['Akım', `${nf(d.I, 2)} A`],
          ['Sigorta / kablo', `B${d.In} · 3×${nf(d.S, 1)} mm²`],
          ['Kablo metrajı', `${nf(c0.len, 1)} m`],
          ['Gerilim düşümü', `%${nf(d.drop, 2)} / sınır %${nf(d.limit, 1)}`, d.drop <= d.limit ? 'rs-ok' : 'rs-warn'],
        ],
        `<p class="rs-note">${esc(this.t(this.xray ? 'Kablo duvarın içinde tesisat bölgelerinden geçer; rengi panodan uca gerilim düşümünü, akan noktalar akımı gösterir. Oda ölçüsü hat uzunluğuna göre temsilîdir.' : '"Tesisat" düğmesiyle duvarları saydamlaştır: kablonun nereden geçtiğini gör.'))}</p>`,
      );
    this.legendFor();
  }

  // ------------------------------------------------------------ 3) kablo

  buildCable(d) {
    this.basicLights();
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
    this.animate = this.flow(pts, Math.round(pathLength(pts) * 5), 0.4 + Math.min(4, d.I * 0.08)).step;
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
    this.basicLights();
    const rooms = apartmentLayout(d);
    const L = 10;
    const W = 8;
    const H = 2.7;
    this.room(L, W, H, { wallH: 1.0, color: 0xd8d4cc });
    const wm = wallMat(0xd2cec6);
    // iç bölmeler (alçak kesit)
    for (const [x0, z0, x1, z1] of [
      [1, -4, 1, 0.5],
      [-5, 0.5, 5, 0.5],
      [0, 0.5, 0, 4],
      [2.5, 0.5, 2.5, 4],
    ]) {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const m = new THREE.Mesh(new THREE.BoxGeometry(x0 === x1 ? 0.1 : len, 1.0, x0 === x1 ? len : 0.1), wm);
      m.position.set((x0 + x1) / 2, 0.5, (z0 + z1) / 2);
      this.root.add(m);
    }
    for (const room of rooms) {
      const [x0, z0, x1, z1] = room.r;
      if (room.id === 'bath' || room.id === 'kitchen') {
        const t = new THREE.Mesh(scaleUV(new THREE.PlaneGeometry(x1 - x0, z1 - z0), (x1 - x0) / 2.4, (z1 - z0) / 2.4), FLOORS.tile());
        t.rotation.x = -Math.PI / 2;
        t.position.set((x0 + x1) / 2, 0.004, (z0 + z1) / 2);
        this.root.add(t);
      }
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
    this.house({ L, W, H, room: 'living' });
    const isLamp = d.type !== 'other';
    const n = Math.min(24, Math.max(1, d.count));
    const nx = Math.max(1, Math.round(Math.sqrt((n * L) / W)));
    const ny = Math.max(1, Math.ceil(n / nx));
    const color = cctColor(LAMP_CCT[d.type] || 3000);
    const fx = { type: 'downlight', id: 'dl-9' };
    const lamps = [];
    const pts = [];
    const exp = exposureFor(160);
    this.renderer.toneMappingExposure = exp;
    for (let k = 0; k < n; k++) {
      const i = k % nx;
      const j = Math.floor(k / nx);
      const x = -L / 2 + ((i + 0.5) / nx) * L;
      const z = -W / 2 + ((j + 0.5) / ny) * W;
      if (isLamp) {
        const mdl = this.prepFixture(fixtureModel(fx, { color }), exp);
        mdl.position.set(x, H, z);
        this.root.add(mdl);
        lamps.push(mdl);
        pts.push([x, H - 0.06, z]);
      } else {
        const b = this.box(0.4, 0.4, 0.4, 0xdde1ea, x * 0.6, 0, z * 0.5 + 0.4);
        lamps.push(b);
      }
    }
    const perI = isLamp ? (d.lm || 800) / Math.PI : 0;
    if (isLamp) this.lightGrid(pts, 0, color, 120, this.lowQ ? 1 : 2);
    const lampLights = [...this.lights];
    // gün ışığı: pencereden güneş + gökyüzü
    const sunL = new THREE.DirectionalLight(0xfff1dc, 0);
    sunL.position.set(2.5, 6, -8);
    sunL.castShadow = true;
    sunL.shadow.mapSize.set(this.lowQ ? 512 : 1024, this.lowQ ? 512 : 1024);
    Object.assign(sunL.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 20 });
    sunL.shadow.bias = -0.0005;
    this.root.add(sunL);
    const hemi = this.fill(3);
    // sayaç
    const meter = new THREE.Group();
    meter.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.1), mat(0xf1f2f6, 0.4)));
    meter.children[0].position.z = 0.05;
    const scr = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.004), new THREE.MeshStandardMaterial({ color: 0x0b1a10, emissive: 0x3cff7a, emissiveIntensity: 0.5 / exp }));
    scr.position.set(0, 0.06, 0.102);
    meter.add(scr);
    this.mount(meter, 'W', W / 2 - 1.2, 1.5);
    const readout = label('0,00 kWh', { h: 0.2 });
    readout.position.set(-L / 2 + 0.3, 1.95, W / 2 - 1.2);
    this.root.add(readout);
    const clock = label('17:00', { h: 0.34 });
    clock.position.set(0, H + 0.4, 0);
    this.root.add(clock);
    const skyMesh = [];
    this.root.traverse((o) => o.userData.sky && skyMesh.push(o));
    const totalW = d.W * d.count;
    let kwh = 0;
    let yesterday = null;
    let lastOn = null;
    let lastText = '';
    let lastClock = '';
    let lastShadow = -1;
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
      for (const s of skyMesh) s.material.color.copy(sky).multiplyScalar(0.6 + sun * 1.4);
      // güneş: sabah doğudan, akşam batıdan
      const ang = ((this.clock - 6) / 14) * Math.PI;
      sunL.position.set(-Math.cos(ang) * 6, 2 + Math.sin(Math.max(0, ang)) * 6, -8);
      sunL.intensity = sun * 900;
      hemi.intensity = 14 + sun * 90;
      this.scene.background.copy(sky).multiplyScalar(0.22);
      const q = Math.round(sun * 20);
      if (q !== lastShadow) {
        lastShadow = q;
        this.renderer.shadowMap.needsUpdate = true;
      }
      if (on !== lastOn) {
        lastOn = on;
        for (const L0 of lampLights) L0.intensity = on ? perI * (L0.userData.n || 1) : 0;
        for (const g of lamps) {
          if (isLamp) setFixture(g, on, 3.2 / exp);
          else g.material.emissive = new THREE.Color(on ? 0x55ff99 : 0x000000).multiplyScalar(on ? 0.25 : 0);
        }
        this.renderer.shadowMap.needsUpdate = true;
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

  // ------------------------------------------------------------ 6) armatür kataloğu

  buildFixture(d) {
    const f = fixtureById(d.id);
    if (!f) return;
    const big = f.type === 'highbay';
    const H = big ? 7 : f.id === 'pd-linear' ? 3 : 2.8;
    const L = big ? 10 : f.id === 'pd-linear' || f.type === 'batten' ? 5 : 4.2;
    const W = big ? 8 : 4;
    const room = { panel: 'study', batten: 'workshop', highbay: 'store', downlight: 'living', spot: 'living', track: 'shop', pendant: 'kitchen', chandelier: 'living', surface: 'bed', strip: 'living', wall: 'corridor' }[f.type] || 'living';
    this.house({ L, W, H, room, furniture: true });
    const color = cctColor(f.cct);
    const m = beamM(f.beam);
    const work = 0.75;
    let mp;
    let lightP;
    const mdl = fixtureModel(f, { color });
    mdl.traverse((o) => (o.castShadow = false));
    if (f.type === 'wall') {
      this.mount(mdl, 'N', 0.9, 1.8, 0);
      mp = [0.9, 1.8, -W / 2 + 0.1];
      lightP = mp;
    } else {
      mdl.position.set(0, H, 0);
      if (f.type === 'track' || f.type === 'batten' || f.id === 'pn-30120' || f.id === 'pd-linear') mdl.rotation.y = Math.PI / 2;
      this.root.add(mdl);
      mp = [0, H, 0];
      lightP = [0, H + mdl.userData.lightY - 0.04, 0];
    }
    const hgt = Math.max(0.3, lightP[1] - work);
    const I0 = (f.lm * (m + 1)) / (2 * Math.PI);
    const Ebelow = I0 / (hgt * hgt);
    const Efloor = I0 / (lightP[1] * lightP[1]);
    const exp = exposureFor(Math.min(600, Math.max(60, Efloor * 0.7)));
    this.renderer.toneMappingExposure = exp;
    setFixture(mdl, true, 3.2 / exp);
    if (f.type === 'wall') {
      // aşağı-yukarı aplik: iki ayrı dar ışın
      for (const dir of f.id === 'wl-updown' ? [1, -1] : [-1]) {
        const L1 = new THREE.SpotLight(color, I0 * 0.5, 0, THREE.MathUtils.degToRad(f.id === 'wl-updown' ? 25 : 60), 0.7, 2);
        L1.position.set(lightP[0], lightP[1] + dir * 0.09, lightP[2] + 0.06);
        L1.target.position.set(lightP[0], dir > 0 ? H : 0, lightP[2] + 0.06);
        L1.castShadow = dir < 0;
        L1.shadow.mapSize.set(512, 512);
        this.root.add(L1, L1.target);
      }
    } else if (f.type === 'strip') {
      this.addLight(0, H - 0.3, 0, { I: f.lm / Math.PI, color, beam: 160, shadow: !this.lowQ });
    } else this.addLight(lightP[0], lightP[1], lightP[2], { I: f.beam <= 95 ? I0 : f.lm / Math.PI, color, beam: f.beam, shadow: true });
    this.fill(Math.max(15, ((f.lm * (f.ufMul || 1) * 0.5) / (L * W)) * 0.5));
    this.scene.background = new THREE.Color(0x0e1224);
    // ışın konisi (yarı şiddet açısı) — yalnız aşağı bakan armatürlerde
    if (f.type !== 'wall' && f.beam <= 150) {
      const half = THREE.MathUtils.degToRad(f.beam / 2);
      const h = lightP[1] - 0.02;
      const r = Math.tan(half) * h;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 48, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      cone.position.set(lightP[0], lightP[1] - h / 2, lightP[2]);
      this.root.add(cone);
      const ring = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.01, r - 0.015), r, 64), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.7, toneMapped: false, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(lightP[0], 0.01, lightP[2]);
      this.root.add(ring);
      this.labelScale = big ? 2.2 : 0.55;
      this.tag(`${f.beam}° · Ø${nf(2 * r, 1)} m`, lightP[0] - r * 0.6, 0.1, lightP[2] + r * 0.45, { h: 0.22, border: '#ffe08a' });
    }
    // içeriden bakış: göz hizasından, geniş açıyla armatür ve zemindeki ışık izi birlikte
    const tY = f.type === 'wall' ? 1.5 : big ? 4.2 : f.mount === 'pendant' ? 1.5 : 1.75;
    this.view = {
      fov: 72,
      target: [f.type === 'wall' ? 0.7 : 0, tY, f.type === 'wall' ? -W / 2 + 0.4 : 0],
      dir: f.type === 'wall' ? [0.15, 0.05, 1] : big ? [0.5, -0.45, 1] : f.mount === 'pendant' ? [0.5, 0.12, 1] : [0.5, -0.12, 1],
      r: 9,
      maxDist: Math.min(L, W) / 2 - 0.25,
      minPolar: Math.PI * 0.3,
      maxPolar: Math.PI * 0.8,
    };
    const tp = FIXTURE_TYPES.find((t) => t.id === f.type);
    this.legendHTML([
      ['Model', `${f.name}`],
      ['Tür', `${tp.icon} ${this.t(tp.name)}`],
      ['Güç / akı', `${f.W} W · ${nf(f.lm, 0)} lm (${nf(f.lm / f.W, 0)} lm/W)`],
      ['Işın açısı', f.beam > 180 ? this.t('her yöne') : `${f.beam}°`],
      ['Renk / CRI', `${f.cct} K · Ra ${f.cri} · ${f.ip}`],
      ['Ölçü', f.size],
      [f.type === 'wall' ? 'Işık şiddeti (tepe)' : 'Tam altında, 0,75 m', f.type === 'wall' ? `${nf(I0, 0)} cd` : `${nf(Ebelow, 0)} lx`],
    ], `<p class="rs-note">${esc(this.t('Görünüm göz hizasından; sürükleyerek etrafına bak. Sarı halka yarı şiddet açısının zemindeki izidir.'))}</p>`);
  }

  // ------------------------------------------------------------ 7) priz kataloğu

  buildSocket(d) {
    const sk = socketById(d.id);
    if (!sk) return;
    const L = 3;
    const W = 2.4;
    const H = 2.6;
    const room = sk.circuit === '3p' || sk.look === 'surface' || sk.look.startsWith('cee') ? 'workshop' : sk.look === 'ip44' ? 'bath' : sk.look === 'popup' ? 'kitchen' : 'living';
    this.house({ L, W, H, room, furniture: false, window: false });
    const exp = exposureFor(250);
    this.renderer.toneMappingExposure = exp;
    this.addLight(0.2, H - 0.05, 0.2, { I: 700, color: cctColor(4000), beam: 120, shadow: true });
    this.fill(110);
    this.scene.background = new THREE.Color(0x0e1224);
    this.labelScale = 0.32;
    const x = -0.35;
    let target;
    const flush = !['surface', 'cee-blue', 'cee-red', 'popup'].includes(sk.look);
    if (sk.look === 'popup') {
      // tezgâh içi: tezgâh üstünde yukarı doğru
      const counter = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.88, 0.62), mat(0xf2f0eb, 0.35));
      body.position.y = 0.44;
      counter.add(body);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.04, 0.64), mat(0x3a3b3f, 0.25, 0, { clearcoat: 0.6 }));
      top.position.y = 0.9;
      counter.add(top);
      counter.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = true));
      counter.position.set(0, 0, -W / 2 + 0.31);
      this.root.add(counter);
      const s = socketModel('popup');
      s.rotation.x = -Math.PI / 2;
      s.position.set(x, 0.92, -W / 2 + 0.36);
      this.root.add(s);
      target = [x + 0.1, 0.98, -W / 2 + 0.36];
    } else {
      this.mount(socketModel(sk.look), 'N', x, sk.h);
      if (flush) {
        const fb = flushBox();
        this.mount(fb, 'N', x, sk.h);
        this.xrayObjs.push(fb);
        // parçalar yan yana: sıva altı kasa → klemensli mekanizma → çerçeve / kapak
        const kb = flushBox();
        kb.userData.xray = false;
        kb.position.z = 0.045;
        this.mount(kb, 'N', x + 0.2, sk.h);
        const mech = socketModel(sk.look);
        mech.children.forEach((c, i) => i === 0 && (c.visible = false));
        this.mount(mech, 'N', x + 0.33, sk.h, 0.01);
        const frame = socketModel(sk.look);
        frame.children.forEach((c, i) => (c.visible = i === 0));
        this.mount(frame, 'N', x + 0.46, sk.h, 0.01);
        const lbl = (t, dx, dy) => this.tag(t, x + dx, sk.h + dy, -W / 2 + 0.06, { h: 0.045 });
        lbl(this.t('Kasa Ø68'), 0.2, -0.075);
        lbl(this.t('Mekanizma'), 0.33, 0.075);
        lbl(this.t('Çerçeve'), 0.46, -0.075);
        // kablo: tesisat bölgesinden dikey iniş
        const pts = [
          [x, H - 0.3, -W / 2 - 0.015],
          [x, sk.h + 0.04, -W / 2 - 0.015],
        ];
        const cg = new THREE.Group();
        cg.userData.xray = true;
        ['#7a4a26', '#2f6fdc', '#9bc53d'].forEach((c, i) => cg.add(cableTube(pts.map((p) => [p[0] + (i - 1) * 0.006, p[1], p[2]]), 0.0035, c, 0.15)));
        this.root.add(cg);
        this.xrayObjs.push(cg);
      }
      target = [x + (flush ? 0.2 : 0), sk.h, -W / 2 + 0.05];
      // montaj yüksekliği ölçü çizgisi
      const dim = new THREE.Mesh(new THREE.BoxGeometry(0.004, sk.h, 0.004), new THREE.MeshBasicMaterial({ color: 0xffe08a, toneMapped: false }));
      dim.position.set(x - 0.12, sk.h / 2, -W / 2 + 0.02);
      this.root.add(dim);
      this.tag(`${nf(sk.h, 2)} m`, x - 0.12, Math.min(sk.h / 2, sk.h - 0.12), -W / 2 + 0.06, { h: 0.07, border: '#ffe08a' });
    }
    this.view = {
      target,
      dir: [0.3, 0.28, 1],
      r: 0.3,
      maxDist: 1.8,
      minPolar: Math.PI * 0.15,
      maxPolar: Math.PI * 0.85,
    };
    this.legendFor = () =>
      this.legendHTML(
        [
          ['Priz', sk.name],
          ['Standart', sk.std],
          ['Koruma', sk.ip],
          ['Montaj yüksekliği', `${nf(sk.h, 2)} m`],
          ['Besleme', sk.circuit === 'weak' ? this.t('zayıf akım, ayrı boru') : sk.circuit === '3p' ? '5×2,5 mm² · C16' : '3×2,5 mm² · B16 + KAR'],
        ],
        flush ? `<p class="rs-note">${esc(this.t(this.xray ? 'Kablo üst tesisat bölgesinden prize dikey iner: kahverengi faz (L), mavi nötr (N), sarı-yeşil koruma (PE).' : 'Sağda prizin parçaları: duvardaki sıva altı kasa, klemensli mekanizma ve çerçeve. "Tesisat" ile kablonun inişini gör.'))}</p>` : '',
      );
    this.legendFor();
  }
}
