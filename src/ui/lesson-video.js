// Videolu ders anlatımı: SVG sahnelerden oluşan, uygulama içinde canlı çizilen animasyon oynatıcısı.
// Sahne: { d: süre (s), cap: altyazı (HTML, yalnızca <b>), dy?: dikey kaydırma, build(g, k), draw(t, g, k) }
// draw yalnızca sahne içi zamana (t) bağlı olmalı: sarma ve duraklatma bu sayede doğru çalışır.

const NS = 'http://www.w3.org/2000/svg';
export const W = 1280;
export const H = 720;

/** SVG öğesi oluştur ve ebeveyne ekle */
export function el(parent, tag, attrs = {}, text) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  parent.appendChild(e);
  return e;
}
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = (x) => {
  x = clamp(x);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};
/** t, [a, b] aralığında 0 → 1 */
export const fade = (t, a, b) => clamp((t - a) / (b - a));
/** Kapalı bir çokgen yol üzerinde u ∈ R konumundaki nokta (u'nun kesirli kısmı kullanılır) */
export function along(pts, u) {
  let L = 0;
  const segs = pts.map((a, i) => {
    const b = pts[(i + 1) % pts.length];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    L += d;
    return [a, b, d];
  });
  let s = (((u % 1) + 1) % 1) * L;
  for (const [a, b, d] of segs) {
    if (s <= d) return [a[0] + ((b[0] - a[0]) * s) / d, a[1] + ((b[1] - a[1]) * s) / d];
    s -= d;
  }
  return pts[0];
}
/** Sözde rastgele (tekrarlanabilir) sayı üreteci */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
export const C = { orange: '#f59e0b', amber: '#fbbf24', blue: '#38bdf8', green: '#22c55e', red: '#f87171', text: '#f4f4f5', muted: '#a1a1aa', dim: '#3f3f46', wire: '#71717a', panel: '#1c1c1e', copper: '#b45309' };

export const totalDuration = (scenes) => scenes.reduce((a, s) => a + s.d, 0);
export const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Toplam süreye göre hangi sahne ve sahne içi zaman */
export function locate(scenes, T) {
  let acc = 0;
  for (let i = 0; i < scenes.length; i++) {
    if (T < acc + scenes[i].d || i === scenes.length - 1) return { i, t: Math.min(T - acc, scenes[i].d), start: acc };
    acc += scenes[i].d;
  }
  return { i: 0, t: 0, start: 0 };
}

const ICON = {
  play: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z" fill="currentColor"/></svg>',
  replay: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/></svg>',
  prev: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M6 5h2v14H6zM20 5v14L9 12z" fill="currentColor"/></svg>',
  next: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M16 5h2v14h-2zM4 5v14l11-7z" fill="currentColor"/></svg>',
  full: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
};

export class LessonVideo {
  /**
   * @param host kapsayıcı öğe
   * @param video { title, tag, scenes }
   * @param opts { onDone(), t: çeviri }
   */
  constructor(host, video, opts = {}) {
    this.v = video;
    this.scenes = video.scenes;
    this.total = totalDuration(this.scenes);
    this.opts = opts;
    this.T = 0;
    this.speed = 1;
    this.playing = false;
    this.cur = -1;
    this.done = false;
    const t = opts.t || ((s) => s);
    host.innerHTML = `
      <div class="lv" tabindex="0">
        <div class="lv-screen">
          <svg class="lv-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg>
          <div class="lv-tag">${video.tag || ''}</div>
          <div class="lv-cap" aria-live="polite"></div>
          <div class="lv-end" hidden><b>${t('Anlatım bitti')}</b><div><button type="button" class="lv-again">${ICON.replay} ${t('Yeniden izle')}</button><button type="button" class="primary lv-go">${t('Uygulamaya geç →')}</button></div></div>
          <button type="button" class="lv-bigplay" aria-label="${t('Oynat')}">${ICON.play}</button>
        </div>
        <div class="lv-ctrl">
          <button type="button" class="lv-play" title="${t('Oynat / duraklat (boşluk)')}">${ICON.play}</button>
          <button type="button" class="lv-prev" title="${t('Önceki sahne')}">${ICON.prev}</button>
          <button type="button" class="lv-next" title="${t('Sonraki sahne')}">${ICON.next}</button>
          <div class="lv-track" role="slider" aria-label="${t('İlerleme')}" tabindex="0"><div class="lv-fill"></div>${this.scenes
            .slice(1)
            .map((_, i) => `<i style="left:${(totalDuration(this.scenes.slice(0, i + 1)) / this.total) * 100}%"></i>`)
            .join('')}</div>
          <span class="lv-time">0:00 / ${fmtTime(this.total)}</span>
          <select class="lv-speed" title="${t('Hız')}"><option value="0.75">0,75×</option><option value="1" selected>1×</option><option value="1.5">1,5×</option></select>
          <button type="button" class="lv-cc on" title="${t('Altyazı')}">CC</button>
          <button type="button" class="lv-full" title="${t('Tam ekran')}">${ICON.full}</button>
        </div>
      </div>`;
    this.root = host.querySelector('.lv');
    this.svg = this.root.querySelector('.lv-svg');
    this.cap = this.root.querySelector('.lv-cap');
    const q = (s) => this.root.querySelector(s);
    q('.lv-play').onclick = () => this.toggle();
    q('.lv-bigplay').onclick = () => this.play();
    this.svg.addEventListener('click', () => this.toggle());
    q('.lv-prev').onclick = () => this.seekScene(-1);
    q('.lv-next').onclick = () => this.seekScene(1);
    q('.lv-speed').onchange = (e) => (this.speed = Number(e.target.value) || 1);
    q('.lv-cc').onclick = (e) => {
      e.currentTarget.classList.toggle('on');
      this.cap.hidden = !e.currentTarget.classList.contains('on');
    };
    q('.lv-full').onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen?.();
      else this.root.requestFullscreen?.().catch(() => {});
    };
    q('.lv-again').onclick = () => {
      this.seek(0);
      this.play();
    };
    q('.lv-go').onclick = () => opts.onDone?.();
    const track = q('.lv-track');
    const seekAt = (x) => {
      const r = track.getBoundingClientRect();
      this.seek(clamp((x - r.left) / r.width) * this.total);
    };
    track.addEventListener('pointerdown', (e) => {
      seekAt(e.clientX);
      track.setPointerCapture(e.pointerId);
      const mv = (ev) => seekAt(ev.clientX);
      track.addEventListener('pointermove', mv);
      track.addEventListener('pointerup', () => track.removeEventListener('pointermove', mv), { once: true });
    });
    this.root.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'k') {
        e.preventDefault();
        e.stopPropagation();
        this.toggle();
      } else if (e.key === 'ArrowRight') {
        e.stopPropagation();
        this.seek(this.T + 5);
      } else if (e.key === 'ArrowLeft') {
        e.stopPropagation();
        this.seek(this.T - 5);
      }
    });
    this._vis = () => document.hidden && this.pause();
    document.addEventListener('visibilitychange', this._vis);
    this.render();
  }

  play() {
    if (this.done) this.seek(0);
    this.playing = true;
    this.root.classList.add('playing');
    this.root.querySelector('.lv-play').innerHTML = ICON.pause;
    this.last = performance.now();
    const loop = (now) => {
      if (!this.playing) return;
      if (!this.root.isConnected) return this.destroy();
      this.T = Math.min(this.total, this.T + ((now - this.last) / 1000) * this.speed);
      this.last = now;
      this.render();
      if (this.T >= this.total) return this.finish();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  pause() {
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.root.classList.remove('playing');
    this.root.querySelector('.lv-play').innerHTML = ICON.play;
  }
  toggle() {
    this.playing ? this.pause() : this.play();
  }
  finish() {
    this.pause();
    this.done = true;
    this.root.querySelector('.lv-end').hidden = false;
    this.opts.onEnd?.();
  }
  seek(T) {
    this.T = clamp(T, 0, this.total);
    this.done = false;
    this.root.querySelector('.lv-end').hidden = true;
    this.render();
  }
  seekScene(dir) {
    const { i, t } = locate(this.scenes, this.T);
    const target = dir < 0 && t > 1.5 ? i : clamp(i + dir, 0, this.scenes.length - 1);
    this.seek(totalDuration(this.scenes.slice(0, target)) + 0.001);
  }
  render() {
    const { i, t } = locate(this.scenes, this.T);
    const s = this.scenes[i];
    if (i !== this.cur) {
      this.svg.innerHTML = '';
      const outer = el(this.svg, 'g');
      this.g = el(outer, 'g', { transform: `translate(0 ${s.dy || 0})` });
      this.outer = outer;
      this.k = {};
      s.build(this.g, this.k);
      this.cap.innerHTML = s.cap;
      this.cur = i;
    }
    s.draw(t, this.g, this.k);
    const o = Math.min(1, t / 0.35, (s.d - t) / 0.35);
    this.outer.setAttribute('opacity', String(i === this.scenes.length - 1 ? Math.min(1, t / 0.35) : clamp(o)));
    this.root.querySelector('.lv-fill').style.width = `${(this.T / this.total) * 100}%`;
    this.root.querySelector('.lv-time').textContent = `${fmtTime(this.T)} / ${fmtTime(this.total)}`;
  }
  destroy() {
    this.pause();
    document.removeEventListener('visibilitychange', this._vis);
  }
}
