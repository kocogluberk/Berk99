// Oda planı çizim penceresi: dik açılı (90° köşeli) çokgen. Duvarı sürükleyerek taşı, duvara girinti ekle,
// girintiyi düzle, duvar boyunu yaz; hazır dikdörtgen / L / T / U planlarından başla.
// Kaydedince çağırana normalize edilmiş köşeler döner (room-shape.js biçimi).

import { makeShape, normalize, presetPoints, validate } from './room-shape.js';
import { t } from '../i18n.js';
import { ICON } from './icons.js';

/** Düğmelerdeki küçük plan çizimleri (ortak simge ölçüsünde) */
const shapeIcon = (d) => `<svg class="ico" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

const SNAP = 0.05;
// SVG koordinatları cm (çok küçük yazı boyutlarında tarayıcılar harfleri bozuk çizer)
const K = 100;
const snap = (v) => Math.round(v / SNAP) * SNAP;
const fmt = (v, d = 2) => (+v.toFixed(d)).toLocaleString('tr-TR', { maximumFractionDigits: d });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Kenar i'nin yönü ve dışa normali (köşe sırası room-shape ile aynı: içerisi solda) */
function edgeInfo(pts, i) {
  const a = pts[i];
  const b = pts[(i + 1) % pts.length];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  return { a, b, len, d, n: [d[1], -d[0]], horiz: Math.abs(d[1]) < 1e-9 };
}

/** Plan düzenleme işlemleri (saf; testlerde de kullanılır) */
export const planOps = {
  /** Kenarı kendi doğrultusuna dik kaydır (delta: dışa doğru +) */
  moveEdge(pts, i, delta) {
    const e = edgeInfo(pts, i);
    const j = (i + 1) % pts.length;
    return pts.map((p, k) => (k === i || k === j ? [snap(p[0] + e.n[0] * delta), snap(p[1] + e.n[1] * delta)] : p));
  },
  /** Kenarın boyunu değiştir: sonraki kenar kaydırılır */
  setLength(pts, i, len) {
    const e = edgeInfo(pts, i);
    const delta = len - e.len;
    const j = (i + 1) % pts.length;
    const k = (i + 2) % pts.length;
    return pts.map((p, m) => (m === j || m === k ? [snap(p[0] + e.d[0] * delta), snap(p[1] + e.d[1] * delta)] : p));
  },
  /** Kenarın ortasına içeri doğru girinti ekle */
  addNotch(pts, i, depth = 0.6) {
    const e = edgeInfo(pts, i);
    if (e.len < 0.9) return null;
    const w = snap(Math.max(0.3, e.len / 3));
    const s0 = snap(e.len / 2 - w / 2);
    for (const dp of [depth, depth / 2, 0.3]) {
      const p1 = [snap(e.a[0] + e.d[0] * s0), snap(e.a[1] + e.d[1] * s0)];
      const p2 = [snap(p1[0] - e.n[0] * dp), snap(p1[1] - e.n[1] * dp)];
      const p3 = [snap(p2[0] + e.d[0] * w), snap(p2[1] + e.d[1] * w)];
      const p4 = [snap(p3[0] + e.n[0] * dp), snap(p3[1] + e.n[1] * dp)];
      const out = [...pts.slice(0, i + 1), p1, p2, p3, p4, ...pts.slice(i + 1)];
      if (!validate(out)) return out;
    }
    return null;
  },
  /** Kenarı paralel komşusunun hizasına getir (girinti / çıkıntıyı kaldırır) */
  flatten(pts, i) {
    const n = pts.length;
    if (n <= 4) return null;
    const e = edgeInfo(pts, i);
    const c = e.horiz ? e.a[1] : e.a[0];
    const cands = [(i - 2 + n) % n, (i + 2) % n]
      .map((k) => edgeInfo(pts, k))
      .filter((o) => o.horiz === e.horiz)
      .map((o) => (o.horiz ? o.a[1] : o.a[0]) - c)
      .sort((x, y) => Math.abs(x) - Math.abs(y));
    for (const dc of cands) {
      // dc dünya ekseninde; normal yönünde işaretli kayma
      const delta = dc * (e.horiz ? e.n[1] : e.n[0]);
      const moved = planOps.moveEdge(pts, i, delta);
      const out = normalize(moved);
      if (!validate(out)) return out;
    }
    return null;
  },
};

/**
 * Pencereyi aç. o: { pts, onSave(pts) }
 */
export function openPlanEditor(o) {
  document.querySelector('.pe-modal')?.remove();
  let pts = normalize(o.pts);
  let sel = null;
  const undo = [];
  const wrap = document.createElement('div');
  wrap.className = 'pe-modal';
  wrap.innerHTML = `<div class="pe-dlg" role="dialog" aria-modal="true" aria-label="${esc(t('Oda planı'))}">
    <div class="pe-head"><b>${esc(t('Oda planı'))}</b><span class="pe-sub">${esc(t('Duvarı sürükle, girinti ekle; köşeler 90°'))}</span><button type="button" class="pe-x" aria-label="${esc(t('Kapat'))}">${ICON.close}</button></div>
    <div class="pe-bar">
      <span class="pe-group">${[
        ['rect', shapeIcon('M2.5 4h11v8h-11z'), 'Dikdörtgen'],
        ['L', shapeIcon('M2.5 2.5h5v6h6v5h-11z'), 'L biçimli'],
        ['T', shapeIcon('M2 3h12v5H10.5v5.5h-5V8H2z'), 'T biçimli'],
        ['U', shapeIcon('M2.5 2.5h4v6h3v-6h4v11h-11z'), 'U biçimli'],
      ]
        .map(([k, ic, tip]) => `<button type="button" class="small pe-pre" data-pre="${k}" title="${esc(t(tip))}" aria-label="${esc(t(tip))}">${ic}</button>`)
        .join('')}</span>
      <button type="button" class="small pe-notch" disabled title="${esc(t('Seçili duvarın ortasına içeri doğru girinti ekler'))}">${shapeIcon('M2 4h4v4h4V4h4')} ${esc(t('Girinti'))}</button>
      <button type="button" class="small pe-flat" disabled title="${esc(t('Seçili duvarı komşu duvarın hizasına getirir'))}">${shapeIcon('M2 11.5h12M8 3v5M5.8 5.8 8 8l2.2-2.2')} ${esc(t('Düzle'))}</button>
      <label class="pe-len" hidden>${esc(t('Duvar boyu'))}<input type="text" inputmode="decimal" spellcheck="false"/><span>m</span></label>
      <button type="button" class="small pe-undo" disabled title="${esc(t('Geri al'))}" aria-label="${esc(t('Geri al'))}">${ICON.undo}</button>
    </div>
    <svg class="pe-svg" tabindex="0"></svg>
    <div class="pe-foot"><span class="pe-info"></span><span class="pe-err" role="status"></span>
      <span class="pe-act"><button type="button" class="small pe-cancel">${esc(t('Vazgeç'))}</button><button type="button" class="small primary pe-save">${esc(t('Kaydet'))}</button></span></div>
  </div>`;
  document.body.appendChild(wrap);
  const svg = wrap.querySelector('.pe-svg');
  const info = wrap.querySelector('.pe-info');
  const errEl = wrap.querySelector('.pe-err');
  const lenBox = wrap.querySelector('.pe-len');
  const lenIn = lenBox.querySelector('input');
  let view = null;

  const fitView = () => {
    const xs = pts.map((p) => p[0]);
    const zs = pts.map((p) => p[1]);
    const m = Math.max(1.2, 0.18 * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)));
    view = { x: Math.min(...xs) - m, z: Math.min(...zs) - m, w: Math.max(...xs) - Math.min(...xs) + 2 * m, h: Math.max(...zs) - Math.min(...zs) + 2 * m };
  };
  const push = (next) => {
    undo.push(pts);
    if (undo.length > 50) undo.shift();
    pts = next;
  };
  const setErr = (m) => {
    errEl.textContent = m ? t(m) : '';
  };

  const draw = () => {
    const sh = makeShape(pts);
    const { x, z, w, h } = view;
    const q = (v) => (v * K).toFixed(1);
    svg.setAttribute('viewBox', `${q(x)} ${q(z)} ${q(w)} ${q(h)}`);
    const fs = Math.max(w, h) / 34;
    let grid = '';
    for (let gx = Math.ceil(x * 2) / 2; gx <= x + w; gx += 0.5) grid += `<line x1="${q(gx)}" y1="${q(z)}" x2="${q(gx)}" y2="${q(z + h)}" class="${Math.abs(gx - Math.round(gx)) < 1e-6 ? 'pe-g1' : 'pe-g'}"/>`;
    for (let gz = Math.ceil(z * 2) / 2; gz <= z + h; gz += 0.5) grid += `<line x1="${q(x)}" y1="${q(gz)}" x2="${q(x + w)}" y2="${q(gz)}" class="${Math.abs(gz - Math.round(gz)) < 1e-6 ? 'pe-g1' : 'pe-g'}"/>`;
    const poly = `<path d="${pts.map((p, i) => `${i ? 'L' : 'M'}${q(p[0])} ${q(p[1])}`).join(' ')}Z" class="pe-room"/>`;
    // kapı (en öndeki ön duvar) ve pencere (en arkadaki arka duvar) — 3B görünüm ve tesisat bunlara göre
    const mark = (face, txt) => {
      let best = null;
      for (const e of sh.edges) if (e.face === face && (!best || (face === 'S' ? e.c > best.c + 1e-6 : e.c < best.c - 1e-6) || (Math.abs(e.c - best.c) < 1e-6 && e.len > best.len))) best = e;
      if (!best) return '';
      const mx = face === 'S' ? best.a0 + Math.min(0.65, best.len / 2) : (best.a0 + best.a1) / 2;
      // odanın içinde, duvarın hemen önünde
      const off = face === 'S' ? -fs * 0.7 : fs * 1.3;
      return `<text x="${q(mx)}" y="${q(best.c + off)}" class="pe-mark" font-size="${q(fs * 0.8)}" text-anchor="middle">${esc(t(txt))}</text>`;
    };
    let edges = '';
    let dims = '';
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length];
      const ei = edgeInfo(pts, i);
      edges += `<line x1="${q(a[0])}" y1="${q(a[1])}" x2="${q(b[0])}" y2="${q(b[1])}" class="pe-edge${sel === i ? ' sel' : ''}" data-i="${i}"/>`;
      edges += `<line x1="${q(a[0])}" y1="${q(a[1])}" x2="${q(b[0])}" y2="${q(b[1])}" class="pe-hit" data-i="${i}"/>`;
      const mx = (a[0] + b[0]) / 2 + ei.n[0] * fs * 1.3;
      const mz = (a[1] + b[1]) / 2 + ei.n[1] * fs * 1.1 + fs * 0.35;
      // kısa duvarların ölçüsü yalnız seçilince (yazılar üst üste binmesin)
      if (ei.len >= 0.9 || sel === i) dims += `<text x="${q(mx)}" y="${q(mz)}" font-size="${q(fs)}" class="pe-dim${sel === i ? ' sel' : ''}" text-anchor="middle">${fmt(ei.len)} m</text>`;
    });
    const verts = pts.map((p) => `<circle cx="${q(p[0])}" cy="${q(p[1])}" r="${q(fs * 0.28)}" class="pe-v"/>`).join('');
    svg.innerHTML = `${grid}${poly}${edges}${verts}${dims}${mark('S', 'Kapı')}${mark('N', 'Pencere')}`;
    info.textContent = `${t('Alan')} ${fmt(sh.A, 1)} m² · ${t('çevre')} ${fmt(sh.P, 1)} m · ${fmt(sh.L)} × ${fmt(sh.W)} m · ${pts.length} ${t('duvar')}`;
    const has = sel != null && sel < pts.length;
    wrap.querySelector('.pe-notch').disabled = !has;
    wrap.querySelector('.pe-flat').disabled = !has || pts.length <= 4;
    wrap.querySelector('.pe-undo').disabled = !undo.length;
    lenBox.hidden = !has;
    if (has && document.activeElement !== lenIn) lenIn.value = fmt(edgeInfo(pts, sel).len);
  };

  const toWorld = (e) => {
    const r = svg.getBoundingClientRect();
    // viewBox oranı korunur (xMidYMid meet)
    const s = Math.min(r.width / view.w, r.height / view.h);
    const ox = r.left + (r.width - view.w * s) / 2;
    const oy = r.top + (r.height - view.h * s) / 2;
    return [view.x + (e.clientX - ox) / s, view.z + (e.clientY - oy) / s];
  };

  let drag = null;
  svg.addEventListener('pointerdown', (e) => {
    const hit = e.target.closest?.('[data-i]');
    if (!hit) {
      sel = null;
      draw();
      return;
    }
    e.preventDefault();
    sel = Number(hit.dataset.i);
    drag = { i: sel, start: toWorld(e), base: pts, last: pts, id: e.pointerId };
    svg.setPointerCapture(e.pointerId);
    setErr('');
    draw();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const p = toWorld(e);
    const ei = edgeInfo(drag.base, drag.i);
    const delta = snap((p[0] - drag.start[0]) * ei.n[0] + (p[1] - drag.start[1]) * ei.n[1]);
    const next = planOps.moveEdge(drag.base, drag.i, delta);
    const err = validate(next);
    if (!err) {
      pts = next;
      drag.last = next;
      setErr('');
    } else setErr(err);
    draw();
  });
  const end = () => {
    if (!drag) return;
    const { base, last } = drag;
    drag = null;
    if (last !== base) {
      undo.push(base);
      const nn = normalize(last);
      // birleşen kenarlar seçimi kaydırabilir
      if (nn.length !== last.length) sel = null;
      pts = last.length === nn.length ? last : nn;
      fitView();
    }
    draw();
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);

  wrap.querySelectorAll('.pe-pre').forEach((b) =>
    b.addEventListener('click', () => {
      const sh = makeShape(pts);
      const next = normalize(presetPoints(b.dataset.pre, Math.max(2.5, sh.L), Math.max(2.5, sh.W)));
      if (validate(next)) return setErr('Bu ölçülerde bu plan çizilemiyor.');
      push(next);
      sel = null;
      fitView();
      setErr('');
      draw();
    }),
  );
  wrap.querySelector('.pe-notch').addEventListener('click', () => {
    if (sel == null) return;
    const next = planOps.addNotch(pts, sel);
    if (!next) return setErr('Bu duvar girinti için kısa.');
    push(next);
    sel = null;
    setErr('');
    draw();
  });
  wrap.querySelector('.pe-flat').addEventListener('click', () => {
    if (sel == null) return;
    const next = planOps.flatten(pts, sel);
    if (!next) return setErr('Bu duvar düzlenemiyor.');
    push(next);
    sel = null;
    fitView();
    setErr('');
    draw();
  });
  wrap.querySelector('.pe-undo').addEventListener('click', () => {
    if (!undo.length) return;
    pts = undo.pop();
    sel = null;
    fitView();
    setErr('');
    draw();
  });
  const applyLen = () => {
    if (sel == null) return;
    const v = Number(String(lenIn.value).replace(',', '.'));
    if (!(v > 0)) return;
    const next = planOps.setLength(pts, sel, snap(v));
    const err = validate(next);
    if (err) {
      setErr(err);
      return;
    }
    push(next);
    setErr('');
    fitView();
    draw();
  };
  lenIn.addEventListener('change', applyLen);
  lenIn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyLen();
    }
  });

  const close = () => {
    wrap.remove();
    document.removeEventListener('keydown', onKey, true);
  };
  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.target !== lenIn) {
      e.preventDefault();
      e.stopPropagation();
      wrap.querySelector('.pe-undo').click();
    }
  };
  document.addEventListener('keydown', onKey, true);
  wrap.querySelector('.pe-x').addEventListener('click', close);
  wrap.querySelector('.pe-cancel').addEventListener('click', close);
  wrap.addEventListener('pointerdown', (e) => {
    if (e.target === wrap) close();
  });
  wrap.querySelector('.pe-save').addEventListener('click', () => {
    const out = normalize(pts);
    const err = validate(out);
    if (err) return setErr(err);
    close();
    o.onSave?.(out);
  });

  fitView();
  draw();
  svg.focus({ preventScroll: true });
  return { close };
}
