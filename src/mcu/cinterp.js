// Arduino C alt kümesi yorumlayıcısı. delay() simülasyon zamanında bekler (üreteç/generator ile).
import { CodeError } from './lexer.js';

const BREAK = { k: 'break' };
const CONTINUE = { k: 'continue' };

class Scope {
  constructor(parent) {
    this.parent = parent;
    this.vars = new Map();
  }
  find(name) {
    let s = this;
    while (s) {
      const v = s.vars.get(name);
      if (v) return v;
      s = s.parent;
    }
    return null;
  }
}

/** Başvuru parametresi (float &x): çağıranın değişkeni ya da dizi elemanı. */
class Ref {
  constructor(v) {
    this.v = v;
  }
}

export function coerce(ty, v) {
  if (typeof v === 'string') {
    if (ty === 's') return v;
    v = Number(v) || 0;
  }
  if (ty === 's') return String(v);
  if (typeof v === 'boolean') v = v ? 1 : 0;
  switch (ty) {
    case 'f':
      return v;
    case 'b':
      return v ? 1 : 0;
    case 'u8':
      return Math.trunc(v) & 0xff;
    case 'i8':
      return ((Math.trunc(v) & 0xff) << 24) >> 24;
    case 'u16':
      return Math.trunc(v) & 0xffff;
    case 'i16':
      return ((Math.trunc(v) & 0xffff) << 16) >> 16;
    case 'u32':
      return Math.trunc(v) >>> 0;
    case 'i32':
      return Math.trunc(v) | 0;
    default:
      return v;
  }
}

const TYPE_NAMES = { i8: 'char', u8: 'byte', i16: 'int', u16: 'unsigned int', i32: 'long', u32: 'unsigned long', f: 'float', b: 'bool', s: 'String', obj: 'nesne' };

function showValue(v) {
  if (Array.isArray(v)) {
    const items = v.slice(0, 12).map(showValue);
    return `{${items.join(', ')}${v.length > 12 ? ', …' : ''}}`;
  }
  if (typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v.toFixed(3);
  if (v && typeof v === 'object') return '(nesne)';
  return String(v);
}

const SIZES = { b: 1, i8: 1, u8: 1, i16: 2, u16: 2, i32: 4, u32: 4, f: 4, s: 6 };

/**
 * prog: parseC çıktısı. hw: { builtins: Map(name -> fn(args, node)), objects: {Serial: {...}}, consts: {...}, tick(cost), intBits }
 */
export class CInterp {
  constructor(prog, hw) {
    this.prog = prog;
    this.hw = hw;
    this.globals = new Scope(null);
    this.depth = 0;
  }

  *main() {
    for (const d of this.prog.globals) {
      if (d.k === 'ObjDecl') this.createObj(d, this.globals);
      else this.declare(d, this.globals);
    }
    const setup = this.prog.funcs.get('setup');
    const loop = this.prog.funcs.get('loop');
    if (!setup) throw new CodeError("'void setup()' fonksiyonu bulunamadı.", 1);
    if (!loop) throw new CodeError("'void loop()' fonksiyonu bulunamadı.", 1);
    yield* this.callUser(setup, [], 0);
    for (;;) {
      yield* this.callUser(loop, [], 0);
      yield* this.hw.tick(1); // loop() çağrıları arasında küçük bir gecikme
    }
  }

  declare(d, scope) {
    let val;
    if (d.isArr && d.dims && d.dims.length > 1) {
      const build = (dims, init) => {
        const items = init && init.k === 'List' ? init.items : [];
        const n = dims[0] ? Math.trunc(this.ev(dims[0], scope)) : items.length;
        if (!(n >= 0) || n > 4096) throw new CodeError(`Geçersiz dizi boyutu: ${n}`, d.line);
        return Array.from({ length: n }, (_, i) =>
          dims.length > 1 ? build(dims.slice(1), items[i]) : i < items.length ? coerce(d.ty, this.ev(items[i], scope)) : 0,
        );
      };
      val = build(d.dims, d.init);
    } else if (d.isArr) {
      let items = d.init && d.init.k === 'List' ? d.init.items.map((e) => coerce(d.ty, this.ev(e, scope))) : [];
      if (d.init && d.init.k === 'Str') items = [...d.init.v].map((ch) => ch.charCodeAt(0)).concat([0]);
      const n = d.size ? Math.trunc(this.ev(d.size, scope)) : items.length;
      if (!(n >= 0) || n > 4096) throw new CodeError(`Geçersiz dizi boyutu: ${n}`, d.line);
      val = Array.from({ length: n }, (_, i) => (i < items.length ? items[i] : d.ty === 's' ? '' : 0));
    } else {
      val = d.init ? coerce(d.ty, this.ev(d.init, scope)) : d.ty === 's' ? '' : 0;
    }
    scope.vars.set(d.name, { ty: d.ty, val, arr: d.isArr });
  }

  createObj(d, scope) {
    const cls = this.hw.classes?.[d.cls];
    if (!cls) throw new CodeError(`${d.cls} kütüphanesi bu kartta desteklenmiyor.`, d.line);
    const obj = cls(
      d.args.map((a) => this.ev(a, scope)),
      d,
    );
    scope.vars.set(d.name, { ty: 'obj', val: obj, arr: false });
  }

  /** Parametre başvuruysa (float &x) değişkenin kendisini verir; değilse null (değer kopyalanır). */
  refArg(p, a, scope) {
    if (!p?.ref) return null;
    if (a.k === 'Name') {
      const v = scope.find(a.name);
      return v && !v.arr ? new Ref(v) : null;
    }
    if (a.k !== 'Index') return null;
    this.ev(a, scope); // sınır denetimi
    const arr = this.ev(a.obj, scope);
    const i = Math.trunc(this.ev(a.idx, scope));
    if (!Array.isArray(arr)) return null;
    return new Ref({
      ty: p.ty,
      arr: false,
      get val() {
        return arr[i];
      },
      set val(x) {
        arr[i] = x;
      },
    });
  }

  *callUser(fn, args, line) {
    if (args.length !== fn.params.length) {
      throw new CodeError(`'${fn.name}' ${fn.params.length} argüman bekliyor, ${args.length} verildi.`, line);
    }
    if (++this.depth > 200) throw new CodeError('Çok derin özyineleme (fonksiyon kendini sonsuz çağırıyor olabilir).', line);
    const scope = new Scope(this.globals);
    fn.params.forEach((p, i) => scope.vars.set(p.name, args[i] instanceof Ref ? args[i].v : { ty: p.ty, val: p.arr ? args[i] : coerce(p.ty, args[i]), arr: p.arr }));
    let ret = fn.ty === 'v' ? undefined : 0;
    try {
      const sig = yield* this.execBlock(fn.body.body, scope);
      if (sig && sig.k === 'return') ret = fn.ty === 'v' ? undefined : coerce(fn.ty, sig.v);
    } finally {
      this.depth--;
    }
    return ret;
  }

  *execBlock(stmts, parent) {
    const scope = new Scope(parent);
    for (const s of stmts) {
      const sig = yield* this.exec(s, scope);
      if (sig) return sig;
    }
    return null;
  }

  *exec(s, scope) {
    this.curScope = scope;
    yield* this.hw.tick(1, s.line);
    switch (s.k) {
      case 'Expr':
        yield* this.evG(s.e, scope);
        return null;
      case 'Decl':
        if (s.isStatic) {
          // static yerel: ilk çalışmada bir kez kurulur, sonra aynı değişken nesnesi kullanılır
          this.statics ??= new Map();
          let v = this.statics.get(s);
          if (!v) {
            this.declare(s, scope);
            v = scope.vars.get(s.name);
            this.statics.set(s, v);
          } else scope.vars.set(s.name, v);
          return null;
        }
        if (s.init && !s.isArr && hasUserCall(s.init)) {
          const v = yield* this.evG(s.init, scope);
          scope.vars.set(s.name, { ty: s.ty, val: coerce(s.ty, v), arr: false });
        } else this.declare(s, scope);
        return null;
      case 'ObjDecl':
        this.createObj(s, scope);
        return null;
      case 'Block':
        return yield* this.execBlock(s.body, scope);
      case 'If': {
        const c = yield* this.evG(s.cond, scope);
        if (truthy(c)) return yield* this.execBlock(s.then.body, scope);
        if (s.els) return yield* this.execBlock(s.els.body, scope);
        return null;
      }
      case 'While':
        while (truthy(yield* this.evG(s.cond, scope))) {
          const sig = yield* this.execBlock(s.body.body, scope);
          if (sig === BREAK) break;
          if (sig && sig.k === 'return') return sig;
          yield* this.hw.tick(1, s.line);
        }
        return null;
      case 'DoWhile':
        do {
          const sig = yield* this.execBlock(s.body.body, scope);
          if (sig === BREAK) break;
          if (sig && sig.k === 'return') return sig;
          yield* this.hw.tick(1, s.line);
        } while (truthy(yield* this.evG(s.cond, scope)));
        return null;
      case 'For': {
        const fs = new Scope(scope);
        for (const d of s.init) yield* this.exec(d, fs);
        while (!s.cond || truthy(yield* this.evG(s.cond, fs))) {
          const sig = yield* this.execBlock(s.body.body, fs);
          if (sig === BREAK) break;
          if (sig && sig.k === 'return') return sig;
          if (s.update) yield* this.evG(s.update, fs);
          yield* this.hw.tick(1, s.line);
        }
        return null;
      }
      case 'Switch': {
        const v = yield* this.evG(s.disc, scope);
        let start = s.cases.findIndex((c) => c.test && this.ev(c.test, scope) === v);
        if (start < 0) start = s.cases.findIndex((c) => !c.test);
        if (start < 0) return null;
        const ss = new Scope(scope);
        for (let i = start; i < s.cases.length; i++) {
          for (const st of s.cases[i].body) {
            const sig = yield* this.exec(st, ss);
            if (sig === BREAK) return null;
            if (sig) return sig;
          }
        }
        return null;
      }
      case 'Break':
        return BREAK;
      case 'Continue':
        return CONTINUE;
      case 'Return':
        return { k: 'return', v: s.e ? yield* this.evG(s.e, scope) : undefined };
      default:
        throw new CodeError(`Desteklenmeyen deyim: ${s.k}`, s.line);
    }
  }

  /** Kullanıcı fonksiyon çağrısı içeren ifadeleri üreteçle değerlendirir (delay() doğru beklesin). */
  *evG(e, scope) {
    if (!e.uc && e.uc !== undefined) return this.ev(e, scope);
    if (e.uc === undefined) e.uc = hasUserCall(e);
    if (!e.uc) return this.ev(e, scope);
    if (e.k === 'Call' && e.user) {
      const fn = this.prog.funcs.get(e.fn.name);
      const args = [];
      for (const [i, a] of e.args.entries()) args.push(this.refArg(fn.params[i], a, scope) ?? (yield* this.evG(a, scope)));
      return yield* this.callUser(fn, args, e.line);
    }
    if (e.k === 'Assign' && e.value.k === 'Call' && e.value.user) {
      const v = yield* this.evG(e.value, scope);
      return this.assign(e, scope, v);
    }
    // Diğer durumlar: kullanıcı fonksiyonu eşzamanlı çalıştırılır
    return this.ev(e, scope);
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

  /** Hata ayıklayıcı için görünür değişkenler (yerel → global). */
  snapshotVars() {
    const out = [];
    const seen = new Set();
    let sc = this.curScope;
    while (sc) {
      const isGlobal = sc === this.globals;
      for (const [name, v] of sc.vars) {
        if (seen.has(name)) continue;
        seen.add(name);
        out.push({ name, type: TYPE_NAMES[v.ty] || v.ty, value: showValue(v.val), scope: isGlobal ? 'global' : 'yerel' });
      }
      sc = sc.parent;
    }
    return out;
  }

  /** Kesme hizmet fonksiyonunu (ISR) eşzamanlı çalıştırır. */
  callFunction(ref, args = []) {
    const name = ref && ref.fnName ? ref.fnName : ref;
    const fn = this.prog.funcs.get(name);
    if (!fn) throw new CodeError(`Kesme fonksiyonu bulunamadı: ${name}`, this.hw.line?.() ?? 0);
    return this.runSync(this.callUser(fn, args.slice(0, fn.params.length), 0));
  }

  // ---------------------------------------------------------------- eşzamanlı ifade değerlendirme

  ev(e, scope) {
    switch (e.k) {
      case 'Num':
      case 'Str':
        return e.v;
      case 'Name': {
        const v = scope.find(e.name);
        if (v) return v.val;
        if (e.name in this.hw.consts) return this.hw.consts[e.name];
        if (this.hw.objects[e.name]) return this.hw.objects[e.name];
        if (this.prog.funcs.has(e.name) || this.hw.builtins.has(e.name)) return { fnName: e.name };
        throw new CodeError(`'${e.name}' tanımlı değil. Değişkeni kullanmadan önce bildirin (ör. int ${e.name} = 0;).`, e.line);
      }
      case 'Bin':
        return this.bin(e, scope);
      case 'Un': {
        const v = this.ev(e.e, scope);
        if (e.op === '!') return truthy(v) ? 0 : 1;
        if (e.op === '-') return -v;
        if (e.op === '~') return ~v;
        return +v;
      }
      case 'Cond':
        return truthy(this.ev(e.c, scope)) ? this.ev(e.a, scope) : this.ev(e.b, scope);
      case 'Cast':
        return coerce(e.to, this.ev(e.e, scope));
      case 'Seq':
        this.ev(e.a, scope);
        return this.ev(e.b, scope);
      case 'Assign':
        return this.assign(e, scope, this.ev(e.value, scope));
      case 'Upd': {
        const old = Number(this.read(e.target, scope));
        const nv = e.op === '++' ? old + 1 : old - 1;
        const stored = this.write(e.target, scope, nv);
        return e.prefix ? stored : old;
      }
      case 'Index': {
        const arr = this.ev(e.obj, scope);
        const i = Math.trunc(this.ev(e.idx, scope));
        if (typeof arr === 'string') return arr.charCodeAt(i) || 0;
        if (!Array.isArray(arr)) throw new CodeError('Yalnızca diziler indekslenebilir.', e.line);
        if (i < 0 || i >= arr.length) throw new CodeError(`Dizi sınırı aşıldı: indeks ${i}, dizi boyutu ${arr.length}.`, e.line);
        return arr[i];
      }
      case 'Sizeof': {
        if (e.target.k === 'TypeSize') return sizeOf(e.target.ty, this.hw.intBits);
        if (e.target.k === 'Name') {
          const v = scope.find(e.target.name);
          if (v && v.arr) return v.val.length * sizeOf(v.ty, this.hw.intBits);
          if (v) return sizeOf(v.ty, this.hw.intBits);
        }
        if (e.target.k === 'Index' && e.target.obj.k === 'Name') {
          const v = scope.find(e.target.obj.name);
          if (v) return sizeOf(v.ty, this.hw.intBits);
        }
        return 4;
      }
      case 'Member': {
        const obj = this.ev(e.obj, scope);
        if (typeof obj === 'string' && e.prop === 'length') return obj.length;
        if (obj && typeof obj === 'object' && e.prop in obj) return obj[e.prop];
        throw new CodeError(`'${e.prop}' özelliği bulunamadı.`, e.line);
      }
      case 'Call':
        return this.call(e, scope);
      case 'List':
        return e.items.map((x) => this.ev(x, scope));
      default:
        throw new CodeError(`Desteklenmeyen ifade: ${e.k}`, e.line);
    }
  }

  bin(e, scope) {
    const op = e.op;
    if (op === '&&') return truthy(this.ev(e.l, scope)) && truthy(this.ev(e.r, scope)) ? 1 : 0;
    if (op === '||') return truthy(this.ev(e.l, scope)) || truthy(this.ev(e.r, scope)) ? 1 : 0;
    const a = this.ev(e.l, scope);
    const b = this.ev(e.r, scope);
    return binop(op, a, b, e);
  }

  call(e, scope) {
    const user = e.fn.k === 'Name' ? this.prog.funcs.get(e.fn.name) : null;
    if (user) return this.runSync(this.callUser(user, e.args.map((a, i) => this.refArg(user.params[i], a, scope) ?? this.ev(a, scope)), e.line));
    const args = e.args.map((a) => this.ev(a, scope));
    if (e.fn.k === 'Name') {
      const name = e.fn.name;
      const b = this.hw.builtins.get(name);
      if (b) return b(args, e);
      if (C_STR_FUNCS[name]) {
        const r = C_STR_FUNCS[name](args, e);
        // sprintf/strcpy/strcat/itoa/dtostrf: sonuç ilk (ya da belirtilen) argüman değişkenine yazılır
        if (r && r.out !== undefined) {
          const ti = r.target ?? 0;
          const t = e.args[ti];
          if (!t || (t.k !== 'Name' && t.k !== 'Index')) throw new CodeError(`${name}: hedef bir metin değişkeni olmalı (ör. char buf[20];).`, e.line);
          this.write(t, scope, r.out);
          return r.ret;
        }
        return r;
      }
      throw new CodeError(`'${name}' fonksiyonu tanımlı değil.`, e.line);
    }
    if (e.fn.k === 'Member') {
      const obj = this.ev(e.fn.obj, scope);
      if (typeof obj === 'string') {
        const r = stringMethod(obj, e.fn.prop, args, e);
        // Arduino String'in yerinde değiştiren metotları
        if (['trim', 'toUpperCase', 'toLowerCase', 'replace'].includes(e.fn.prop) && e.fn.obj.k === 'Name') {
          this.write(e.fn.obj, scope, r);
          return undefined;
        }
        return r;
      }
      const m = obj && obj[e.fn.prop];
      // &değişken ile geçirilen argümanlar (radio.read(&veri, …)) yazılabilsin diye ayarlayıcılar
      const refs = e.args.map((a) => (a.k === 'Name' || a.k === 'Index' ? (v) => this.write(a, scope, v) : null));
      if (typeof m === 'function') return m(args, e, refs);
      throw new CodeError(`'${e.fn.prop}' metodu bulunamadı.`, e.line);
    }
    throw new CodeError('Geçersiz fonksiyon çağrısı.', e.line);
  }

  read(t, scope) {
    if (t.k === 'Name') {
      const v = scope.find(t.name);
      if (!v) throw new CodeError(`'${t.name}' tanımlı değil.`, t.line);
      return v.val;
    }
    return this.ev(t, scope);
  }

  write(t, scope, value) {
    if (t.k === 'Name') {
      const v = scope.find(t.name);
      if (!v) throw new CodeError(`'${t.name}' tanımlı değil. Önce bildirin (ör. int ${t.name};).`, t.line);
      if (v.arr) throw new CodeError('Diziye doğrudan atama yapılamaz; elemanlarına tek tek atayın.', t.line);
      v.val = coerce(v.ty, value);
      return v.val;
    }
    if (t.k === 'Index') {
      const arr = this.ev(t.obj, scope);
      const i = Math.trunc(this.ev(t.idx, scope));
      if (typeof arr === 'string') {
        // char buf[..] metin olarak tutulur: buf[i] = 'x' karakteri değiştirir, buf[i] = 0 ('\0') metni keser
        if (i < 0 || i > 255) throw new CodeError(`Metin sınırı aşıldı: indeks ${i}.`, t.line);
        const ch = Math.trunc(Number(value)) & 0xff;
        const s = ch === 0 ? arr.slice(0, i) : arr.padEnd(i, ' ').slice(0, i) + String.fromCharCode(ch) + arr.slice(i + 1);
        this.write(t.obj, scope, s);
        return ch;
      }
      if (!Array.isArray(arr)) throw new CodeError('Yalnızca diziler indekslenebilir.', t.line);
      if (i < 0 || i >= arr.length) throw new CodeError(`Dizi sınırı aşıldı: indeks ${i}, dizi boyutu ${arr.length}.`, t.line);
      let root = t.obj;
      while (root.k === 'Index') root = root.obj;
      const v = root.k === 'Name' ? scope.find(root.name) : null;
      arr[i] = coerce(v ? v.ty : 'f', value);
      return arr[i];
    }
    throw new CodeError('Atama hedefi geçersiz.', t.line);
  }

  assign(e, scope, value) {
    if (e.op === '') return this.write(e.target, scope, value);
    const old = this.read(e.target, scope);
    return this.write(e.target, scope, binop(e.op, old, value, e));
  }
}

/** printf biçimlendirmesi (%d %i %u %ld %lu %f %.2f %s %c %x %X %o %%, genişlik ve 0 doldurma) */
export function cFormat(fmt, vals) {
  let i = 0;
  return String(fmt).replace(/%([-+0 #]*)(\d*)(?:\.(\d+))?(?:ll|l|h|hh)?([diufFeEsxXoc%])/g, (_, flags, w, prec, t) => {
    if (t === '%') return '%';
    const v = vals[i++];
    let out;
    if (t === 'f' || t === 'F') out = Number(v).toFixed(prec ? Number(prec) : 6);
    else if (t === 'e' || t === 'E') out = Number(v).toExponential(prec ? Number(prec) : 6);
    else if (t === 'x' || t === 'X') out = (Number(v) >>> 0).toString(16)[t === 'X' ? 'toUpperCase' : 'toString']();
    else if (t === 'o') out = (Number(v) >>> 0).toString(8);
    else if (t === 'c') out = typeof v === 'string' ? v[0] || '' : String.fromCharCode(v);
    else if (t === 's') out = String(v ?? '');
    else if (t === 'u') out = String(Math.trunc(Number(v)) >>> 0);
    else out = String(Math.trunc(Number(v)));
    if (flags.includes('+') && /^[0-9]/.test(out) && 'difFeE'.includes(t)) out = `+${out}`;
    const width = Number(w) || 0;
    if (out.length < width) {
      if (flags.includes('-')) out = out.padEnd(width);
      else if (flags.includes('0') && t !== 's' && t !== 'c') out = out[0] === '-' || out[0] === '+' ? out[0] + out.slice(1).padStart(width - 1, '0') : out.padStart(width, '0');
      else out = out.padStart(width);
    }
    return out;
  });
}

/** C metin (char dizisi) fonksiyonları: char buf[] metin olarak tutulduğundan basit karşılıklar. */
const C_STR_FUNCS = {
  sprintf: (a) => {
    const out = cFormat(a[1], a.slice(2));
    return { out, ret: out.length };
  },
  snprintf: (a) => {
    const out = cFormat(a[2], a.slice(3)).slice(0, Math.max(0, Number(a[1]) - 1));
    return { out, ret: out.length };
  },
  strcpy: (a) => ({ out: String(a[1]), ret: 0 }),
  strncpy: (a) => ({ out: String(a[1]).slice(0, Number(a[2])), ret: 0 }),
  strcat: (a) => ({ out: String(a[0]) + String(a[1]), ret: 0 }),
  strncat: (a) => ({ out: String(a[0]) + String(a[1]).slice(0, Number(a[2])), ret: 0 }),
  strlen: (a) => String(a[0]).length,
  strcmp: (a) => {
    const x = String(a[0]);
    const y = String(a[1]);
    return x < y ? -1 : x > y ? 1 : 0;
  },
  strncmp: (a) => {
    const x = String(a[0]).slice(0, Number(a[2]));
    const y = String(a[1]).slice(0, Number(a[2]));
    return x < y ? -1 : x > y ? 1 : 0;
  },
  strstr: (a) => (String(a[0]).includes(String(a[1])) ? String(a[0]).slice(String(a[0]).indexOf(String(a[1]))) : ''),
  atoi: (a) => parseInt(String(a[0]), 10) || 0,
  atol: (a) => parseInt(String(a[0]), 10) || 0,
  atof: (a) => parseFloat(String(a[0])) || 0,
  // itoa(deger, buf, taban)
  itoa: (a) => ({ out: Math.trunc(Number(a[0])).toString(Number(a[2]) || 10), target: 1, ret: 0 }),
  // dtostrf(deger, genislik, ondalik, buf)
  dtostrf: (a) => ({ out: Number(a[0]).toFixed(Number(a[2])).padStart(Number(a[1]) || 0), target: 3, ret: 0 }),
  isDigit: (a) => (a[0] >= 48 && a[0] <= 57 ? 1 : 0),
  isAlpha: (a) => (/[A-Za-z]/.test(String.fromCharCode(a[0])) ? 1 : 0),
  isSpace: (a) => (/\s/.test(String.fromCharCode(a[0])) ? 1 : 0),
  isUpperCase: (a) => (a[0] >= 65 && a[0] <= 90 ? 1 : 0),
  isLowerCase: (a) => (a[0] >= 97 && a[0] <= 122 ? 1 : 0),
  toupper: (a) => String.fromCharCode(a[0]).toUpperCase().charCodeAt(0),
  tolower: (a) => String.fromCharCode(a[0]).toLowerCase().charCodeAt(0),
};

/** İşaretsiz tamsayı işleminin sonucu 32 (ya da Uno'da unsigned int için 16) bitte sarar. */
function wrapU(v, e) {
  if (typeof v !== 'number') return v;
  return e?.ty === 'u32' ? Math.trunc(v) >>> 0 : e?.ty === 'u16' ? Math.trunc(v) & 0xffff : v;
}

function binop(op, a, b, e) {
  switch (op) {
    case '+':
      if (e?.chrL && typeof a === 'number') a = String.fromCharCode(a);
      if (e?.chrR && typeof b === 'number') b = String.fromCharCode(b);
      return typeof a === 'string' || typeof b === 'string' ? String(a) + String(b) : wrapU(a + b, e);
    case '-':
      // unsigned long farkı sarar: 5 − 10 = 4294967291 (millis() taşmasında süre hesabı bu yüzden doğru kalır)
      return wrapU(a - b, e);
    case '*':
      return e?.ty === 'u32' && Math.abs(a * b) > Number.MAX_SAFE_INTEGER ? Number(BigInt.asUintN(32, BigInt(Math.trunc(a)) * BigInt(Math.trunc(b)))) : wrapU(a * b, e);
    case '/':
      if (e.intDiv) {
        if (b === 0) throw new CodeError('Sıfıra bölme hatası.', e.line);
        return Math.trunc(a / b);
      }
      return a / b;
    case '%':
      if (b === 0) throw new CodeError('Sıfıra bölme hatası (mod).', e.line);
      return e.intDiv ? Math.trunc(a) % Math.trunc(b) : a % b;
    case '==':
      return a == b ? 1 : 0;
    case '!=':
      return a != b ? 1 : 0;
    case '<':
      return a < b ? 1 : 0;
    case '>':
      return a > b ? 1 : 0;
    case '<=':
      return a <= b ? 1 : 0;
    case '>=':
      return a >= b ? 1 : 0;
    case '&':
      return a & b;
    case '|':
      return a | b;
    case '^':
      return a ^ b;
    case '<<':
      return a << b;
    case '>>':
      return a >> b;
    default:
      throw new CodeError(`Desteklenmeyen işleç: ${op}`, e.line);
  }
}

function stringMethod(s, name, args, e) {
  switch (name) {
    case 'length':
      return s.length;
    case 'toInt':
      return parseInt(s, 10) || 0;
    case 'toFloat':
      return parseFloat(s) || 0;
    case 'substring':
      return s.substring(args[0], args[1]);
    case 'indexOf':
      return s.indexOf(typeof args[0] === 'number' ? String.fromCharCode(args[0]) : args[0]);
    case 'concat':
      return s + String(args[0]);
    case 'charAt':
      return s.charCodeAt(args[0]) || 0;
    case 'toUpperCase':
      return s.toUpperCase();
    case 'toLowerCase':
      return s.toLowerCase();
    case 'equals':
      return s === args[0] ? 1 : 0;
    case 'trim':
      return s.trim();
    case 'replace':
      return s.split(String(args[0])).join(String(args[1]));
    case 'startsWith':
      return s.startsWith(args[0]) ? 1 : 0;
    case 'endsWith':
      return s.endsWith(args[0]) ? 1 : 0;
    case 'c_str':
    case 'toString':
      return s;
    case 'isEmpty':
      return s.length ? 0 : 1;
    case 'lastIndexOf':
      return s.lastIndexOf(String(args[0]));
    default:
      throw new CodeError(`String.${name}() desteklenmiyor.`, e.line);
  }
}

function sizeOf(ty, intBits) {
  if (ty === 'i32' && intBits === 16) return 4;
  return SIZES[ty] ?? 4;
}

export function truthy(v) {
  return typeof v === 'string' ? v.length > 0 : !!v;
}

function hasUserCall(e) {
  if (!e || typeof e !== 'object') return false;
  if (e.k === 'Call' && e.user) return true;
  for (const key of ['l', 'r', 'e', 'a', 'b', 'c', 'value', 'target', 'obj', 'idx', 'fn']) {
    if (e[key] && hasUserCall(e[key])) return true;
  }
  if (e.args) return e.args.some(hasUserCall);
  if (e.items) return e.items.some(hasUserCall);
  return false;
}
