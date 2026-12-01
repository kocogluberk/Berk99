// Python alt kümesi yorumlayıcısı (Raspberry Pi RPi.GPIO / gpiozero ve Pico MicroPython).
import { CodeError } from './lexer.js';

const BREAK = { k: 'break' };
const CONTINUE = { k: 'continue' };

export class PyError extends CodeError {}

/** Yerel (native) Python nesnesi oluşturur: metotlar (args, kwargs, node) => değer. */
export function pyObj(typeName, attrs) {
  return Object.assign(Object.create(null), { __type: typeName }, attrs);
}

export class PyInterp {
  constructor(prog, hw) {
    this.prog = prog;
    this.hw = hw; // { modules: {name: obj}, builtins: {...}, tick, print }
    this.globals = new Map([['__name__', '__main__']]);
    this.depth = 0;
  }

  *main() {
    yield* this.execBody(this.prog.body, null);
  }

  *execBody(stmts, frame) {
    for (const s of stmts) {
      const sig = yield* this.exec(s, frame);
      if (sig) return sig;
    }
    return null;
  }

  lookup(name, frame, line) {
    if (frame && frame.vars.has(name)) return frame.vars.get(name);
    if (this.globals.has(name)) return this.globals.get(name);
    const b = this.hw.builtins[name];
    if (b !== undefined) return b;
    throw new PyError(`'${name}' tanımlı değil (NameError). Yazım hatası veya eksik import olabilir.`, line);
  }

  setVar(name, v, frame) {
    if (frame && !frame.globals.has(name)) frame.vars.set(name, v);
    else this.globals.set(name, v);
  }

  *exec(s, frame) {
    this.curFrame = frame;
    yield* this.hw.tick(1, s.line);
    switch (s.k) {
      case 'Expr':
        yield* this.evG(s.e, frame);
        return null;
      case 'Assign': {
        const v = yield* this.evG(s.value, frame);
        for (const t of s.targets) this.assignTo(t, v, frame);
        return null;
      }
      case 'Aug': {
        const old = this.ev(s.target, frame);
        const r = yield* this.evG(s.value, frame);
        this.assignTo(s.target, this.binop(s.op, old, r, s), frame);
        return null;
      }
      case 'Pass':
      case 'Global':
        if (s.k === 'Global' && frame) for (const n of s.names) frame.globals.add(n);
        return null;
      case 'If': {
        for (const b of s.branches) {
          if (truthy(yield* this.evG(b.cond, frame))) return yield* this.execBody(b.body, frame);
        }
        if (s.els) return yield* this.execBody(s.els, frame);
        return null;
      }
      case 'While': {
        while (truthy(yield* this.evG(s.cond, frame))) {
          const sig = yield* this.execBody(s.body, frame);
          if (sig === BREAK) return null;
          if (sig && sig.k === 'return') return sig;
          yield* this.hw.tick(1, s.line);
        }
        if (s.els) return yield* this.execBody(s.els, frame);
        return null;
      }
      case 'For': {
        const it = this.iterate(yield* this.evG(s.iter, frame), s.line);
        for (const v of it) {
          this.assignTo(s.target, v, frame);
          const sig = yield* this.execBody(s.body, frame);
          if (sig === BREAK) return null;
          if (sig && sig.k === 'return') return sig;
          yield* this.hw.tick(1, s.line);
        }
        if (s.els) return yield* this.execBody(s.els, frame);
        return null;
      }
      case 'Break':
        return BREAK;
      case 'Continue':
        return CONTINUE;
      case 'Return':
        return { k: 'return', v: s.e ? yield* this.evG(s.e, frame) : null };
      case 'Def': {
        const defaults = s.params.map((p) => (p.def ? this.ev(p.def, frame) : undefined));
        this.setVar(s.name, { __type: 'function', def: s, defaults }, frame);
        return null;
      }
      case 'Import':
        for (const it of s.items) {
          const mod = this.module(it.mod, s.line);
          if (it.as) this.setVar(it.as, mod, frame);
          else {
            // "import RPi.GPIO" → RPi adı altında
            const top = it.mod.split('.')[0];
            this.setVar(top, it.mod.includes('.') ? this.module(top, s.line) : mod, frame);
          }
        }
        return null;
      case 'From': {
        const mod = this.module(s.mod, s.line);
        for (const n of s.names) {
          if (n.name === '*') {
            for (const [k, v] of Object.entries(mod)) if (!k.startsWith('__')) this.setVar(k, v, frame);
            continue;
          }
          if (!(n.name in mod)) throw new PyError(`'${s.mod}' modülünde '${n.name}' yok.`, s.line);
          this.setVar(n.as || n.name, mod[n.name], frame);
        }
        return null;
      }
      case 'Try': {
        let sig = null;
        try {
          sig = yield* this.execBody(s.body, frame);
          if (!sig && s.els) sig = yield* this.execBody(s.els, frame);
        } catch (e) {
          if (!(e instanceof CodeError) || e.fatal) throw e;
          const h = s.handlers.find((hh) => !hh.types || matchesException(hh.types));
          if (!h) throw e;
          if (h.as) this.setVar(h.as, e.message, frame);
          sig = yield* this.execBody(h.body, frame);
        } finally {
          if (s.fin) {
            const fs = yield* this.execBody(s.fin, frame);
            if (fs) sig = fs;
          }
        }
        return sig;
      }
      default:
        throw new PyError(`Desteklenmeyen deyim: ${s.k}`, s.line);
    }
  }

  module(name, line) {
    const m = this.hw.modules[name];
    if (!m) throw new PyError(`'${name}' modülü bu kartta yok. Kullanılabilir: ${Object.keys(this.hw.modules).join(', ')}.`, line);
    return m;
  }

  iterate(v, line) {
    if (Array.isArray(v)) return [...v];
    if (typeof v === 'string') return [...v];
    if (v && v.__type === 'range') return rangeIter(v);
    if (v && v.__type === 'dict') return [...v.map.keys()];
    throw new PyError('Bu değer üzerinde for ile dönülemez.', line);
  }

  assignTo(t, v, frame) {
    if (t.k === 'Name') return this.setVar(t.name, v, frame);
    if (t.k === 'Tuple' || t.k === 'List') {
      const vals = this.iterate(v, t.line);
      if (vals.length !== t.items.length) throw new PyError(`${t.items.length} değer bekleniyordu, ${vals.length} geldi.`, t.line);
      t.items.forEach((it, i) => this.assignTo(it, vals[i], frame));
      return;
    }
    if (t.k === 'Index') {
      const obj = this.ev(t.obj, frame);
      const idx = this.ev(t.idx, frame);
      if (Array.isArray(obj)) {
        obj[normIndex(obj, idx, t.line)] = v;
        return;
      }
      if (obj && obj.__type === 'dict') {
        obj.map.set(idx, v);
        return;
      }
      if (obj && typeof obj.__setitem === 'function') {
        obj.__setitem(idx, v);
        return;
      }
      throw new PyError('Bu değere indeksle atama yapılamaz.', t.line);
    }
    if (t.k === 'Attr') {
      const obj = this.ev(t.obj, frame);
      if (obj && typeof obj === 'object' && typeof obj.__setattr === 'function') {
        obj.__setattr(t.attr, v);
        return;
      }
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
        obj[t.attr] = v;
        return;
      }
      throw new PyError('Özellik ataması yapılamaz.', t.line);
    }
    throw new PyError('Geçersiz atama hedefi.', t.line);
  }

  *evG(e, frame) {
    if (e.k === 'Call') {
      const fn = this.ev(e.fn, frame);
      if (fn && fn.__input) {
        // input(): seri port ekranından satır gelene kadar bekle
        const prompt = e.args.length ? this.ev(e.args[0], frame) : '';
        if (prompt !== '') this.hw.print(String(prompt));
        for (;;) {
          const line = this.hw.readLine();
          if (line != null) return line;
          yield* this.hw.waitStep();
        }
      }
      if (fn && fn.__type === 'function') {
        const args = [];
        for (const a of e.args) args.push(yield* this.evG(a, frame));
        const kw = {};
        for (const k of e.kwargs) kw[k.name] = yield* this.evG(k.value, frame);
        return yield* this.callUser(fn, args, kw, e.line);
      }
    }
    return this.ev(e, frame);
  }

  *callUser(fn, args, kw, line) {
    const d = fn.def;
    if (++this.depth > 200) throw new PyError('Çok derin özyineleme.', line);
    const frame = { vars: new Map(fn.closure || []), globals: new Set() };
    d.params.forEach((p, i) => {
      let v;
      if (i < args.length) v = args[i];
      else if (p.name in kw) v = kw[p.name];
      else if (fn.defaults[i] !== undefined) v = fn.defaults[i];
      else throw new PyError(`${d.name}() '${p.name}' argümanı eksik.`, line);
      frame.vars.set(p.name, v);
    });
    if (args.length > d.params.length) throw new PyError(`${d.name}() en fazla ${d.params.length} argüman alır.`, line);
    try {
      const sig = yield* this.execBody(d.body, frame);
      return sig && sig.k === 'return' ? sig.v : null;
    } finally {
      this.depth--;
    }
  }

  runSync(gen) {
    // Eşzamanlı çalıştırırken zaman sınırında beklenmez (aksi halde sonsuz döngü olur)
    this.hw.syncEnter?.();
    try {
      let r = gen.next();
      while (!r.done) r = gen.next();
      return r.value;
    } finally {
      this.hw.syncExit?.();
    }
  }

  /** Hata ayıklayıcı için değişkenler (yerel → global; modül ve fonksiyonlar hariç). */
  snapshotVars() {
    const out = [];
    const add = (map, scope) => {
      for (const [name, v] of map) {
        if (name.startsWith('__') || out.some((o) => o.name === name)) continue;
        if (v && typeof v === 'object' && (v.__type === 'module' || v.__type === 'function')) continue;
        if (typeof v === 'function') continue;
        out.push({ name, type: typeName(v), value: repr(v), scope });
      }
    };
    if (this.curFrame) add(this.curFrame.vars, 'yerel');
    add(this.globals, 'global');
    return out;
  }

  /** Python fonksiyon nesnesini (geri çağırma) eşzamanlı çalıştırır. */
  callFunction(fn, args = []) {
    if (fn && fn.__type === 'function') return this.runSync(this.callUser(fn, args.slice(0, fn.def.params.length), {}, 0));
    if (typeof fn === 'function') return fn(args, {}, { line: 0 });
    throw new PyError('Geri çağırma bir fonksiyon değil.', 0);
  }

  ev(e, frame) {
    switch (e.k) {
      case 'Num':
      case 'Str':
      case 'Const':
        return e.v;
      case 'Name':
        return this.lookup(e.name, frame, e.line);
      case 'Concat':
        return e.parts.map((p) => (p.k === 'Fmt' ? formatValue(this.ev(p.e, frame), p.fmt) : p.k === 'Concat' ? this.ev(p, frame) : p.v)).join('');
      case 'Tuple':
      case 'List':
        return e.items.map((x) => this.ev(x, frame));
      case 'Dict':
        return { __type: 'dict', map: new Map(e.items.map(([k, v]) => [this.ev(k, frame), this.ev(v, frame)])) };
      case 'Lambda': {
        const defaults = e.params.map((p) => (p.def ? this.ev(p.def, frame) : undefined));
        // kapanış: tanımlandığı yerdeki yerel değişkenlerin anlık kopyası
        return { __type: 'function', def: e, defaults, closure: frame ? new Map(frame.vars) : null };
      }
      case 'Comp': {
        const out = [];
        for (const v of this.iterate(this.ev(e.iter, frame), e.line)) {
          const f = frame || { vars: new Map(), globals: new Set() };
          this.assignTo(e.target, v, f);
          if (e.cond && !truthy(this.ev(e.cond, f))) continue;
          out.push(this.ev(e.elt, f));
        }
        return out;
      }
      case 'Cond':
        return truthy(this.ev(e.c, frame)) ? this.ev(e.a, frame) : this.ev(e.b, frame);
      case 'Or': {
        const l = this.ev(e.l, frame);
        return truthy(l) ? l : this.ev(e.r, frame);
      }
      case 'And': {
        const l = this.ev(e.l, frame);
        return truthy(l) ? this.ev(e.r, frame) : l;
      }
      case 'Not':
        return !truthy(this.ev(e.e, frame));
      case 'Un': {
        const v = num(this.ev(e.e, frame), e.line);
        return e.op === '-' ? -v : e.op === '~' ? ~v : v;
      }
      case 'Bin':
        return this.binop(e.op, this.ev(e.l, frame), this.ev(e.r, frame), e);
      case 'Cmp': {
        let left = this.ev(e.first, frame);
        for (let i = 0; i < e.ops.length; i++) {
          const right = this.ev(e.rest[i], frame);
          if (!compare(e.ops[i], left, right, e.line)) return false;
          left = right;
        }
        return true;
      }
      case 'Index': {
        const obj = this.ev(e.obj, frame);
        if (e.idx.k === 'Slice') {
          const a = e.idx.a ? this.ev(e.idx.a, frame) : undefined;
          const b = e.idx.b ? this.ev(e.idx.b, frame) : undefined;
          const c = e.idx.c ? this.ev(e.idx.c, frame) : undefined;
          if (!Array.isArray(obj) && typeof obj !== 'string') throw new PyError('Dilimleme yalnızca liste ve metinlerde yapılabilir.', e.line);
          if (c === undefined || c === 1) return obj.slice(a, b);
          return pySlice(obj, a, b, c, e.line);
        }
        const idx = this.ev(e.idx, frame);
        if (Array.isArray(obj) || typeof obj === 'string') return obj[normIndex(obj, idx, e.line)];
        if (obj && obj.__type === 'dict') {
          if (!obj.map.has(idx)) throw new PyError(`Anahtar bulunamadı: ${repr(idx)}`, e.line);
          return obj.map.get(idx);
        }
        if (obj && typeof obj.__getitem === 'function') return obj.__getitem(idx);
        throw new PyError('Bu değer indekslenemez.', e.line);
      }
      case 'Attr': {
        const obj = this.ev(e.obj, frame);
        return getAttr(obj, e.attr, e.line, this);
      }
      case 'Call': {
        const fn = this.ev(e.fn, frame);
        const args = e.args.map((a) => this.ev(a, frame));
        const kw = {};
        for (const k of e.kwargs) kw[k.name] = this.ev(k.value, frame);
        if (fn && fn.__type === 'function') return this.runSync(this.callUser(fn, args, kw, e.line));
        if (typeof fn === 'function') return fn(args, kw, e);
        throw new PyError(`${describe(e.fn)} çağrılabilir bir fonksiyon değil.`, e.line);
      }
      default:
        throw new PyError(`Desteklenmeyen ifade: ${e.k}`, e.line);
    }
  }

  binop(op, a, b, e) {
    if (op === '+') {
      if (typeof a === 'string' || typeof b === 'string') {
        if (typeof a !== typeof b) throw new PyError('Metin ile sayı toplanamaz; str() kullanın (ör. "Değer: " + str(x)).', e.line);
        return a + b;
      }
      if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
    }
    if (op === '*' && Array.isArray(a)) return Array.from({ length: Math.max(0, num(b, e.line)) }, () => a).flat();
    if (op === '*' && typeof a === 'string') return a.repeat(Math.max(0, num(b, e.line)));
    if (op === '%' && typeof a === 'string') return pyPercent(a, b);
    const x = num(a, e.line);
    const y = num(b, e.line);
    switch (op) {
      case '+':
        return x + y;
      case '-':
        return x - y;
      case '*':
        return x * y;
      case '/':
        if (y === 0) throw new PyError('Sıfıra bölme (ZeroDivisionError).', e.line);
        return x / y;
      case '//':
        if (y === 0) throw new PyError('Sıfıra bölme (ZeroDivisionError).', e.line);
        return Math.floor(x / y);
      case '%':
        if (y === 0) throw new PyError('Sıfıra bölme (ZeroDivisionError).', e.line);
        return ((x % y) + y) % y;
      case '**':
        return x ** y;
      case '&':
        return x & y;
      case '|':
        return x | y;
      case '^':
        return x ^ y;
      case '<<':
        return x << y;
      case '>>':
        return x >> y;
      default:
        throw new PyError(`Desteklenmeyen işleç: ${op}`, e.line);
    }
  }
}

function matchesException() {
  return true; // tüm hatalar Exception kabul edilir
}

function num(v, line) {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  throw new PyError(`Sayı bekleniyordu, ${typeName(v)} bulundu.`, line);
}

function normIndex(obj, idx, line) {
  if (typeof idx !== 'number' || !Number.isInteger(idx)) throw new PyError('İndeks tam sayı olmalı.', line);
  const i = idx < 0 ? obj.length + idx : idx;
  if (i < 0 || i >= obj.length) throw new PyError(`İndeks aralık dışında (IndexError): ${idx}, uzunluk ${obj.length}.`, line);
  return i;
}

function compare(op, a, b, line) {
  switch (op) {
    case '==':
      return eq(a, b);
    case '!=':
      return !eq(a, b);
    case 'in':
      return contains(b, a, line);
    case 'not in':
      return !contains(b, a, line);
    default: {
      const x = typeof a === 'string' && typeof b === 'string' ? a : num(a, line);
      const y = typeof a === 'string' && typeof b === 'string' ? b : num(b, line);
      if (op === '<') return x < y;
      if (op === '>') return x > y;
      if (op === '<=') return x <= y;
      return x >= y;
    }
  }
}

function eq(a, b) {
  if (typeof a === 'boolean') a = a ? 1 : 0;
  if (typeof b === 'boolean') b = b ? 1 : 0;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => eq(v, b[i]));
  return a === b;
}

function contains(container, v, line) {
  if (Array.isArray(container)) return container.some((x) => eq(x, v));
  if (typeof container === 'string') return container.includes(v);
  if (container && container.__type === 'dict') return container.map.has(v);
  if (container && container.__type === 'range') return rangeIter(container).includes(v);
  throw new PyError("'in' bu değerle kullanılamaz.", line);
}

export function rangeIter(r) {
  const out = [];
  if (r.step > 0) for (let i = r.start; i < r.stop; i += r.step) out.push(i);
  else for (let i = r.start; i > r.stop; i += r.step) out.push(i);
  if (out.length > 1e6) throw new PyError('range çok büyük.', 0);
  return out;
}

/** Adımlı dilim (Python semantiği; negatif adım dahil). */
function pySlice(obj, a, b, step, line) {
  if (!Number.isInteger(step) || step === 0) throw new PyError('Dilim adımı sıfır olmayan bir tamsayı olmalı.', line);
  const n = obj.length;
  const norm = (v, def, lo, hi) => {
    if (v === undefined || v === null) return def;
    if (v < 0) v += n;
    return Math.max(lo, Math.min(hi, v));
  };
  const out = [];
  if (step > 0) for (let i = norm(a, 0, 0, n); i < norm(b, n, 0, n); i += step) out.push(obj[i]);
  else for (let i = norm(a, n - 1, -1, n - 1); i > norm(b, -1, -1, n - 1); i += step) out.push(obj[i]);
  return typeof obj === 'string' ? out.join('') : out;
}

export function truthy(v) {
  if (v === null || v === undefined || v === false || v === 0 || v === '') return false;
  if (Array.isArray(v)) return v.length > 0;
  if (v && v.__type === 'dict') return v.map.size > 0;
  return true;
}

function getAttr(obj, attr, line, interp) {
  if (typeof obj === 'string') {
    const m = STR_METHODS[attr];
    if (m) return (args) => m(obj, args, line);
  }
  if (Array.isArray(obj)) {
    if (attr === 'sort')
      return (args, kw = {}) => {
        const keyOf = kw.key ? (x) => interp.callFunction(kw.key, [x]) : (x) => x;
        const keyed = obj.map((v, i) => ({ v, k: keyOf(v), i }));
        keyed.sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : a.i - b.i));
        if (truthy(kw.reverse ?? false)) keyed.reverse();
        keyed.forEach((x, i) => (obj[i] = x.v));
        return null;
      };
    const m = LIST_METHODS[attr];
    if (m) return (args) => m(obj, args, line);
  }
  if (obj && obj.__type === 'dict') {
    const m = DICT_METHODS[attr];
    if (m) return (args) => m(obj, args, line);
  }
  if (obj && (typeof obj === 'object' || typeof obj === 'function') && attr in obj) return obj[attr];
  throw new PyError(`${typeName(obj)} nesnesinde '${attr}' özelliği yok (AttributeError).`, line);
}

const STR_METHODS = {
  upper: (s) => s.toUpperCase(),
  lower: (s) => s.toLowerCase(),
  strip: (s) => s.trim(),
  split: (s, a) => (a[0] == null ? s.trim().split(/\s+/) : s.split(a[0])),
  replace: (s, a) => s.split(a[0]).join(a[1]),
  startswith: (s, a) => s.startsWith(a[0]),
  endswith: (s, a) => s.endsWith(a[0]),
  format: (s, a) => {
    let i = 0;
    return s.replace(/\{(\d*)(?::([^}]*))?\}/g, (_, n, f) => formatValue(a[n === '' ? i++ : Number(n)], f || null));
  },
  join: (s, a) => a[0].map(String).join(s),
  find: (s, a) => s.indexOf(a[0]),
  rfind: (s, a) => s.lastIndexOf(a[0]),
  index: (s, a, line) => {
    const i = s.indexOf(a[0]);
    if (i < 0) throw new PyError('Alt metin bulunamadı (ValueError).', line);
    return i;
  },
  count: (s, a) => (a[0] === '' ? s.length + 1 : s.split(a[0]).length - 1),
  lstrip: (s, a) => (a[0] == null ? s.replace(/^\s+/, '') : s.replace(new RegExp(`^[${escRe(a[0])}]+`), '')),
  rstrip: (s, a) => (a[0] == null ? s.replace(/\s+$/, '') : s.replace(new RegExp(`[${escRe(a[0])}]+$`), '')),
  isdigit: (s) => s.length > 0 && /^[0-9]+$/.test(s),
  isalpha: (s) => s.length > 0 && /^\p{L}+$/u.test(s),
  isalnum: (s) => s.length > 0 && /^[\p{L}0-9]+$/u.test(s),
  isspace: (s) => s.length > 0 && /^\s+$/.test(s),
  isupper: (s) => /\p{L}/u.test(s) && s === s.toUpperCase(),
  islower: (s) => /\p{L}/u.test(s) && s === s.toLowerCase(),
  title: (s) => s.toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (_, p, c) => p + c.toUpperCase()),
  capitalize: (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(),
  zfill: (s, a) => (s[0] === '-' || s[0] === '+' ? s[0] + s.slice(1).padStart(a[0] - 1, '0') : s.padStart(a[0], '0')),
  center: (s, a) => {
    const w = a[0];
    const f = a[1] ?? ' ';
    if (s.length >= w) return s;
    const left = Math.floor((w - s.length) / 2);
    return f.repeat(left) + s + f.repeat(w - s.length - left);
  },
  ljust: (s, a) => s.padEnd(a[0], a[1] ?? ' '),
  rjust: (s, a) => s.padStart(a[0], a[1] ?? ' '),
  encode: (s) => s,
};

const escRe = (x) => String(x).replace(/[\]\\^-]/g, '\\$&');

const DICT_METHODS = {
  get: (d, a) => (d.map.has(a[0]) ? d.map.get(a[0]) : (a[1] ?? null)),
  keys: (d) => [...d.map.keys()],
  values: (d) => [...d.map.values()],
  items: (d) => [...d.map.entries()].map(([k, v]) => [k, v]),
  pop: (d, a, line) => {
    if (d.map.has(a[0])) {
      const v = d.map.get(a[0]);
      d.map.delete(a[0]);
      return v;
    }
    if (a.length > 1) return a[1];
    throw new PyError(`Anahtar bulunamadı: ${repr(a[0])} (KeyError)`, line);
  },
  update: (d, a, line) => {
    const o = a[0];
    if (o && o.__type === 'dict') for (const [k, v] of o.map) d.map.set(k, v);
    else if (Array.isArray(o)) for (const [k, v] of o) d.map.set(k, v);
    else throw new PyError('update() bir sözlük bekler.', line);
    return null;
  },
  setdefault: (d, a) => {
    if (!d.map.has(a[0])) d.map.set(a[0], a[1] ?? null);
    return d.map.get(a[0]);
  },
  clear: (d) => {
    d.map.clear();
    return null;
  },
  copy: (d) => ({ __type: 'dict', map: new Map(d.map) }),
};

const LIST_METHODS = {
  extend: (l, a) => {
    l.push(...a[0]);
    return null;
  },
  clear: (l) => {
    l.length = 0;
    return null;
  },
  copy: (l) => l.slice(),
  append: (l, a) => {
    l.push(a[0]);
    return null;
  },
  pop: (l, a, line) => {
    if (!l.length) throw new PyError('Boş listeden pop yapılamaz.', line);
    return a.length ? l.splice(a[0] < 0 ? l.length + a[0] : a[0], 1)[0] : l.pop();
  },
  insert: (l, a) => {
    l.splice(a[0], 0, a[1]);
    return null;
  },
  remove: (l, a, line) => {
    const i = l.findIndex((x) => eq(x, a[0]));
    if (i < 0) throw new PyError('Listede yok (ValueError).', line);
    l.splice(i, 1);
    return null;
  },
  index: (l, a) => l.findIndex((x) => eq(x, a[0])),
  reverse: (l) => {
    l.reverse();
    return null;
  },
  sort: (l) => {
    l.sort((x, y) => (x < y ? -1 : x > y ? 1 : 0));
    return null;
  },
  count: (l, a) => l.filter((x) => eq(x, a[0])).length,
};

export function typeName(v) {
  if (v === null || v === undefined) return 'None';
  if (typeof v === 'boolean') return 'bool';
  if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float';
  if (typeof v === 'string') return 'str';
  if (Array.isArray(v)) return 'list';
  if (typeof v === 'function') return 'builtin_function';
  return v.__type || 'object';
}

function describe(e) {
  if (e.k === 'Name') return `'${e.name}'`;
  if (e.k === 'Attr') return `'${e.attr}'`;
  return 'Bu ifade';
}

export function repr(v) {
  if (typeof v === 'string') return `'${v}'`;
  return str(v);
}

export function str(v) {
  if (v === null || v === undefined) return 'None';
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return v > 0 ? 'inf' : v < 0 ? '-inf' : 'nan';
    return Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(15)));
  }
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return `[${v.map(repr).join(', ')}]`;
  if (v.__type === 'dict') return `{${[...v.map].map(([k, x]) => `${repr(k)}: ${repr(x)}`).join(', ')}}`;
  if (v.__type === 'range') return `range(${v.start}, ${v.stop})`;
  if (v.__type === 'function') return `<function ${v.def.name}>`;
  if (v.__repr) return v.__repr();
  return `<${v.__type || 'object'}>`;
}

export function formatValue(v, fmt) {
  if (!fmt) return str(v);
  const m = /^([<>^])?(\d+)?(?:\.(\d+))?([fdxbeo%s])?$/.exec(fmt);
  if (!m) return str(v);
  let s;
  const [, align, width, prec, type] = m;
  if (type === 'f' || (prec && !type)) s = Number(v).toFixed(prec ? Number(prec) : 6);
  else if (type === 'd') s = String(Math.trunc(v));
  else if (type === 'x') s = Math.trunc(v).toString(16);
  else if (type === 'b') s = Math.trunc(v).toString(2);
  else if (type === '%') s = `${(Number(v) * 100).toFixed(prec ? Number(prec) : 6)}%`;
  else s = str(v);
  if (width && s.length < Number(width)) {
    const pad = ' '.repeat(Number(width) - s.length);
    s = align === '<' ? s + pad : align === '^' ? pad.slice(0, pad.length >> 1) + s + pad.slice(pad.length >> 1) : pad + s;
  }
  return s;
}

function pyPercent(fmt, args) {
  const list = Array.isArray(args) ? args : [args];
  let i = 0;
  return fmt.replace(/%(\.\d+)?([sdfi%])/g, (_, p, t) => {
    if (t === '%') return '%';
    const v = list[i++];
    if (t === 'd' || t === 'i') return String(Math.trunc(v));
    if (t === 'f') return Number(v).toFixed(p ? Number(p.slice(1)) : 6);
    return str(v);
  });
}
