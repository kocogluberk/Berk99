// Okul motoru: bir adımın koşullarını koşu sırasında denetler (robot ve drone okulu). Arayüzden bağımsızdır.
import { walk } from '../blockcode/blocks.js';

/**
 * Koşul: { t: metin, f(x) → doğru mu, v?(x) → ölçülen değer metni, live?: yalnız o anda doğruysa sayılır }
 * Adımda ayrıca fail(x) → hata iletisi (koşu biter) bulunabilir.
 */
export class StepRun {
  constructor(step) {
    this.step = step;
    this.reset();
  }

  reset() {
    this.got = this.step.checks.map(() => false);
    this.val = this.step.checks.map(() => '');
    this.failed = null;
    this.done = false;
    this.mem = {};
    this.still = 0;
    this._t = 0;
    this._th = null;
    this._turn = 0;
  }

  /** @returns {boolean} adım bu anda tamamlandı mı (yalnız bir kez doğru döner) */
  tick(x) {
    if (this.done || this.failed) return false;
    x.mem = this.mem;
    const time = x.time ?? 0;
    const dt = Math.max(0, time - this._t);
    this._t = time;
    this.still = x.moving ? 0 : this.still + dt;
    x.still = this.still;
    // yön açısı ±180°'de başa sarar; toplam dönüş biriktirilerek bulunur
    if (x.th != null) {
      if (this._th != null) this._turn += Math.atan2(Math.sin(x.th - this._th), Math.cos(x.th - this._th));
      this._th = x.th;
      x.turn = (this._turn * 180) / Math.PI;
    }
    this.step.each?.(x, dt);
    this.step.checks.forEach((c, i) => {
      if (this.got[i] && !c.live) return;
      const ok = !!c.f(x);
      this.got[i] = ok;
      if (c.v) this.val[i] = String(c.v(x) ?? '');
    });
    if (this.got.every(Boolean)) {
      this.done = true;
      return true;
    }
    const why = this.step.fail?.(x);
    if (why) this.failed = why;
    return false;
  }
}

/** Programda bir blok ya da C kalıbı kullanılmış mı? uses('tekrar', /\bfor\b/) */
export function usesIn(state, code) {
  const blocks = new Set();
  if (state?.prog && state.mode !== 'kod') walk(state.prog, (b) => blocks.add(b.t));
  return (types, re) => {
    if (state?.mode === 'kod') return re ? re.test(String(code).replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '')) : true;
    return [].concat(types).some((k) => blocks.has(k));
  };
}

const KEY = (kind) => `devre3b.school.${kind}`;
const store = () => {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
};

/** İlerleme: { done: {adım: 1}, prog: {adım: kod bölmesi durumu}, last } */
export function loadProgress(kind) {
  try {
    const p = JSON.parse(store()?.getItem(KEY(kind)) || 'null');
    return { done: {}, prog: {}, last: null, ...(p && typeof p === 'object' ? p : {}) };
  } catch {
    return { done: {}, prog: {}, last: null };
  }
}

export function saveProgress(kind, p) {
  try {
    store()?.setItem(KEY(kind), JSON.stringify(p));
  } catch {
    /* depo dolu ya da kapalı: ilerleme bu oturumda kalır */
  }
}

export const stepsOf = (school) => school.chapters.flatMap((c) => c.steps.map((s) => ({ ...s, chapter: c })));
