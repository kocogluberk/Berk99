// Havya kipi denetleyicisi: basılı tutarak ısıtma, tel verme, pompa / fitil ile sökme, flux, şerit kesme.
// Sahne (scene.js) yalnız işaretçi olaylarını iletir; fizik joint.js / board.js'te, arayüz solder-station.js'tedir.
import { getPart } from '../parts/index.js';
import { PB_TOP, protoLayout } from '../parts/protoboard.js';
import { ALLOYS, pump, wick, fluxPen, QUALITY } from './joint.js';
import { heatHole, coolBoard, getJoint, regrade, clearJoint, occupants, boardSummary, isMolten, isSolderable, solderedLegs } from './board.js';
import { buildIron, buildSolderWire, buildPump, buildWick, buildTargetRing, setIronHeat } from './iron-model.js';
import { SolderStation, touchUI } from '../ui/solder-station.js';

export const TOOLS = ['iron', 'pump', 'wick', 'flux', 'cutter'];
const SAFETY_KEY = 'devre3b.solderSafety';

export class SolderTool {
  /**
   * o: { view, getCircuit, record, changed, toast, setStatus, t, stage (DOM) }
   */
  constructor(o) {
    this.o = o;
    this.t = o.t || ((s) => s);
    this.set = 330; // istasyon ayarı (°C)
    this.ironT = 25; // ucun gerçek sıcaklığı
    this.alloy = 'sn63';
    this.tipSize = 'chisel';
    this.tool = 'iron';
    this.feeding = false;
    this.pressing = false;
    this.active = null; // { boardId, hole }
    this.hover = null;
    this.lastGrade = null;
    this.lastHole = null;
    this.on = false;
    this.idle = 0;
    this._ui = 0;
    this._smoke = 0;
    const g = o.view.toolGroup;
    this.iron = buildIron();
    this.wire = buildSolderWire();
    this.pumpObj = buildPump();
    this.wickObj = buildWick();
    this.ring = buildTargetRing();
    g.add(this.iron, this.wire, this.pumpObj, this.wickObj, this.ring);
    this.station = new SolderStation(o.stage, this, this.t);
  }

  get circuit() {
    return this.o.getCircuit();
  }

  get melt() {
    return ALLOYS[this.alloy].melt;
  }

  /** Havya kipine giriş / çıkış */
  setActive(on) {
    if (this.on === on) return;
    this.on = on;
    this.station.show(on);
    if (!on) {
      this.pressing = false;
      this.active = null;
      this.feeding = false;
      for (const m of [this.iron, this.wire, this.pumpObj, this.wickObj, this.ring]) m.visible = false;
      return;
    }
    // yakın plan: tek kart varsa ona odaklan
    const boards = this.circuit.components.filter(isSolderable);
    if (boards.length) {
      const card = this.station.el.getBoundingClientRect();
      const vp = this.o.view.renderer.domElement.getBoundingClientRect();
      const overlaps = card.width > 0 && card.right > vp.left && card.left < vp.right;
      const onLeft = card.left - vp.left < vp.width / 2;
      const w = card.width + 16;
      this.o.view.focusBoard((boards.find((b) => this.o.view.selectedIds?.().includes(b.id)) || boards[0]).id, !overlaps ? {} : onLeft ? { left: w } : { right: w });
    }
    let seen = false;
    try {
      seen = localStorage.getItem(SAFETY_KEY) === '1';
    } catch {
      /* depolama yok */
    }
    if (!seen) {
      this.station.safety();
      try {
        localStorage.setItem(SAFETY_KEY, '1');
      } catch {
        /* yok */
      }
    }
    this.o.setStatus(
      boards.length
        ? touchUI()
          ? this.t('Havya: bir parmakla pede/bacağa basılı tut (ısıt), diğer başparmakla “Tel ver”e bas ya da ekrana ikinci parmakla dokun. Parmağını kaldırınca eklem değerlendirilir.')
          : this.t('Havya: pede/bacağa basılı tut (ısıt), sonra tel ver (S tuşu, sağ tık, ikinci parmak ya da “Tel ver”). Bırakınca eklem değerlendirilir.')
        : this.t('Havya: önce kütüphaneden bir delikli pertinaks ya da PCB kiti ekle (Montaj).'),
    );
  }

  setTool(tool) {
    if (!TOOLS.includes(tool)) return;
    this.tool = tool;
    this.station.render(true);
  }

  setFeed(on) {
    this.feeding = !!on;
    this.station.render(true);
  }

  /** İşaretçi altındaki hedef: { board, hole, p } */
  target(hit, pp = null) {
    const C = this.circuit;
    if (!C) return null;
    // kart yüzeyindeki nokta bir kartın üstündeyse: en yakın delik (parça gövdesi ışını kapatsa da)
    if (pp) {
      for (const b of C.components) {
        if (!isSolderable(b)) continue;
        const terms = C.terminalsOf(b);
        let best = -1;
        let bd = Infinity;
        terms.forEach((p, i) => {
          const d = (p.x - pp.x) ** 2 + (p.z - pp.z) ** 2;
          if (d < bd) {
            bd = d;
            best = i;
          }
        });
        if (best >= 0 && bd < 0.3 * 0.3) {
          const p = terms[best];
          return { board: b, hole: best, p: { x: p.x, y: PB_TOP, z: p.z }, name: p.name };
        }
      }
    }
    if (!hit) return null;
    const near = (terms, pt) => {
      let best = -1;
      let bd = Infinity;
      terms.forEach((p, i) => {
        const d = (p.x - pt.x) ** 2 + (p.z - pt.z) ** 2;
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      return { i: best, d: Math.sqrt(bd) };
    };
    const atPos = (x, z) => {
      for (const b of C.components) {
        if (!isSolderable(b)) continue;
        const terms = C.terminalsOf(b);
        const n = near(terms, { x, z });
        if (n.d < 0.05) return { board: b, hole: n.i };
      }
      return null;
    };
    let r = null;
    if (hit.kind === 'comp') {
      const c = C.getComponent(hit.id);
      if (!c) return null;
      if (isSolderable(c)) {
        const terms = C.terminalsOf(c);
        const hole = hit.term ?? near(terms, hit.point).i;
        r = { board: c, hole };
      } else if (!getPart(c.type).breadboard) {
        const terms = C.terminalsOf(c);
        const n = hit.term != null ? { i: hit.term } : near(terms, hit.point);
        const p = terms[n.i];
        if (p) r = atPos(p.x, p.z);
      }
    } else if (hit.kind === 'wire') {
      const w = C.getWire(hit.id);
      if (!w) return null;
      const ends = [w.a, w.b].map((e) => ({ e, p: C.terminalPos(C.getComponent(e.id), e.t) }));
      ends.sort((a, b) => (a.p.x - hit.point.x) ** 2 + (a.p.z - hit.point.z) ** 2 - ((b.p.x - hit.point.x) ** 2 + (b.p.z - hit.point.z) ** 2));
      for (const { p } of ends) {
        r = atPos(p.x, p.z);
        if (r) break;
      }
    }
    if (!r) return null;
    const p = C.terminalsOf(r.board)[r.hole];
    return { ...r, p: { x: p.x, y: PB_TOP, z: p.z }, name: p.name };
  }

  // ------------------------------------------------------------ işaretçi olayları (scene.js)
  down(hit, pp) {
    const tg = this.target(hit, pp);
    if (!tg) {
      this.o.toast(this.t('Havyayı bir kartın pedine ya da karttaki bir bacağa dayayın.'), 'warn');
      return false;
    }
    this.idle = 0;
    const b = tg.board;
    if (this.tool === 'cutter') {
      if (protoLayout(b).kind !== 'strip') {
        this.o.toast(this.t('Şerit kesici yalnız şeritli pertinakste kullanılır.'), 'warn');
        return false;
      }
      this.o.record();
      const cuts = new Set(b.props.cuts || []);
      if (cuts.has(tg.hole)) cuts.delete(tg.hole);
      else cuts.add(tg.hole);
      b.props.cuts = [...cuts].sort((x, y) => x - y);
      this.o.view.rebuildComponent(b.id);
      this.o.changed();
      this.o.setStatus(cuts.has(tg.hole) ? `${tg.name}: ${this.t('şerit kesildi; iki yanı artık ayrı.')}` : `${tg.name}: ${this.t('kesik geri alındı.')}`);
      return false;
    }
    if (this.tool === 'flux') {
      this.o.record();
      const occ = occupants(this.circuit, b).get(tg.hole);
      fluxPen(getJoint(b, tg.hole, !!occ));
      this.o.changed();
      this.o.setStatus(`${tg.name}: ${this.t('flux sürüldü: oksit çözülür, lehim daha kolay akar.')}`);
      return false;
    }
    if (this.ironT < this.melt) this.o.setStatus(this.t('Havya henüz ısınmadı: uç sıcaklığı erime noktasının altında.'));
    this.o.record();
    this.active = { boardId: b.id, hole: tg.hole, name: tg.name, p: tg.p };
    this.pressing = true;
    this._q0 = b.props.joints?.[tg.hole]?.q ?? 'none';
    return true;
  }

  move(hit, pp, pressing) {
    const tg = this.target(hit, pp);
    this.hover = tg ? tg.p : pp ? { x: pp.x, y: PB_TOP, z: pp.z } : null;
    this.hoverHit = !!tg;
    // basılıyken başka bir deliğe kayma: yeni deliği ısıtmaya başla
    if (pressing && this.pressing && tg && (tg.board.id !== this.active?.boardId || tg.hole !== this.active?.hole)) {
      this._finish(false);
      this.active = { boardId: tg.board.id, hole: tg.hole, name: tg.name, p: tg.p };
      this._q0 = tg.board.props.joints?.[tg.hole]?.q ?? 'none';
    }
  }

  up() {
    this._finish(true);
    this.pressing = false;
    this.active = null;
  }

  _finish(final) {
    const a = this.active;
    if (!a) return;
    const b = this.circuit.getComponent(a.boardId);
    if (!b) return;
    const j = b.props.joints?.[a.hole];
    if (this.tool === 'pump' && j) {
      const r = pump(j, this.melt);
      this.o.toast(this.t(r.msg), r.ok ? 'ok' : 'warn');
      if (r.ok && j.v === 0) clearJoint(b, a.hole);
    }
    if (j && j.v < 0.05 && !j.lifted && this.tool !== 'iron') clearJoint(b, a.hole);
    const g = b.props.joints?.[a.hole] ? regrade(b, a.hole) : { q: 'none', ...QUALITY.none };
    this.lastGrade = g;
    this.lastHole = a.name;
    this.station.inspect(a.name, g, b.props.joints?.[a.hole]);
    if (final) this.o.changed();
  }

  // ------------------------------------------------------------ zaman adımı (her karede)
  tick(frameDt) {
    const C = this.circuit;
    if (!C) return;
    // gerçek zamanla ilerle (yavaş cihazda kare süresi kırpılsa da ısınma süreleri doğru kalsın)
    const now = performance.now();
    const dt = this._last ? Math.min(0.25, Math.max(0, (now - this._last) / 1000)) : frameDt;
    this._last = now;
    // istasyon ısınır / soğur (havya kipi dışında istasyon kapalı sayılır)
    const goal = this.on ? this.set : 25;
    this.ironT = goal + (this.ironT - goal) * Math.exp(-dt / (this.on ? 1.4 : 6));
    let structural = false;
    let activeBoard = null;
    if (this.on && this.pressing && this.active) {
      const b = C.getComponent(this.active.boardId);
      if (!b) this.active = null;
      else {
        activeBoard = b;
        this.idle = 0;
        const feed = this.tool === 'iron' && this.feeding;
        const res = heatHole(C, b, this.active.hole, { tip: this.ironT, contact: true, feed, alloy: this.alloy, tipSize: this.tipSize }, dt);
        if (this.tool === 'wick' && isMolten(res.j, this.alloy)) wick(res.j, dt, this.melt);
        if (res.damaged.length) {
          for (const id of res.damaged) this.o.toast(`${C.getComponent(id).label}: ${this.t('bacak çok uzun ısındı, parça zarar gördü!')}`, 'bad');
          structural = true;
        }
        if (res.grade.q !== this._q0) {
          this._q0 = res.grade.q;
          structural = true;
        }
        // flux dumanı
        this._smoke += dt;
        if (res.j.flux > 0.05 && res.j.Tp > 160 && this._smoke > 0.06) {
          this._smoke = 0;
          this.o.view.emit({ x: this.active.p.x, y: PB_TOP + 0.25, z: this.active.p.z }, 'flux');
        }
        this.live = res;
      }
    } else if (this.on) this.idle += dt;
    for (const b of C.components) if (isSolderable(b)) coolBoard(b, dt, b === activeBoard ? this.active.hole : -1);
    if (structural) this.o.changed();
    this._pose();
    this._ui += dt;
    if (this._ui > 0.12) {
      this._ui = 0;
      this.station.render();
    }
  }

  /** Araç modellerinin konumu */
  _pose() {
    const show = this.on;
    const p = this.pressing && this.active ? this.active.p : this.hover;
    const at = (o, lift = 0) => {
      if (!p) return (o.visible = false);
      o.visible = true;
      o.position.set(p.x, (p.y ?? PB_TOP) + lift, p.z);
    };
    for (const m of [this.iron, this.wire, this.pumpObj, this.wickObj, this.ring]) m.visible = false;
    if (!show) return;
    const contact = this.pressing && this.active;
    if (this.tool === 'iron' || this.tool === 'wick' || this.tool === 'pump') at(this.iron, contact ? 0.02 : 0.45);
    if (this.tool === 'iron' && this.feeding && contact) at(this.wire, 0.05);
    if (this.tool === 'pump' && p) {
      at(this.pumpObj, contact ? 0.05 : 0.4);
      this.pumpObj.position.x -= 0.05;
    }
    if (this.tool === 'wick' && p) at(this.wickObj, 0.03);
    if (this.hoverHit || contact) at(this.ring, 0.02);
    setIronHeat(this.iron, (this.ironT - 150) / 250);
  }

  /** Durum: istasyon kartı için */
  state() {
    const C = this.circuit;
    const live = this.pressing && this.live ? this.live.j : null;
    let summary = null;
    const boards = C ? C.components.filter(isSolderable) : [];
    if (boards.length) {
      const s = { total: 0, good: 0, cold: 0, little: 0, much: 0, bridge: 0, burnt: 0, none: 0, harmlessBridge: 0, ok: 0, problems: 0 };
      for (const b of boards) {
        const k = boardSummary(C, b);
        for (const key of Object.keys(s)) s[key] += k[key] || 0;
      }
      summary = s;
    }
    return { live, summary, boards: boards.length };
  }

  /** Lehimli parça taşınamaz: engel mesajı ya da null */
  dragBlock(id) {
    const C = this.circuit;
    const c = C.getComponent(id);
    if (!c) return null;
    if (isSolderable(c)) {
      const occ = occupants(C, c);
      const soldered = [...occ.keys()].some((h) => (c.props.joints?.[h]?.v || 0) >= 0.05);
      return soldered ? this.t('Kart lehimli parçalar taşıyor: hepsini birlikte taşımak için Alan seç ile kartı ve parçaları seç.') : null;
    }
    return solderedLegs(C, c).length ? this.t('Bu parça karta lehimli: önce pompa ya da fitil ile lehimini sök (Havya → Pompa).') : null;
  }
}
