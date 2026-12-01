// Python (MicroPython / Raspberry Pi) alt kümesi için ayrıştırıcı.
import { lexPy, CodeError } from './lexer.js';

export function parsePy(src) {
  const toks = lexPy(src);
  let p = 0;
  const peek = (o = 0) => toks[p + o];
  const isOp = (v, o = 0) => {
    const t = toks[p + o];
    return t && t.t === 'op' && t.v === v;
  };
  const isKw = (v, o = 0) => {
    const t = toks[p + o];
    return t && t.t === 'id' && t.v === v;
  };
  const next = () => toks[p++];
  const err = (msg, t = peek()) => new CodeError(msg, t.line);
  const expectOp = (v, what) => {
    if (!isOp(v)) throw err(`'${v}' bekleniyordu${what ? ` (${what})` : ''}, '${show(peek())}' bulundu.`);
    return next();
  };
  const expectKw = (v) => {
    if (!isKw(v)) throw err(`'${v}' bekleniyordu, '${show(peek())}' bulundu.`);
    return next();
  };
  const name = (what = 'isim') => {
    const t = peek();
    if (t.t !== 'id' || KEYWORDS.has(t.v)) throw err(`${what} bekleniyordu, '${show(t)}' bulundu.`);
    return next().v;
  };
  const endLine = () => {
    if (peek().t === 'nl') next();
    else if (peek().t !== 'eof' && peek().t !== 'dedent') throw err(`Satır sonu bekleniyordu, '${show(peek())}' bulundu.`);
  };

  // Öncelik zinciri: | ^ & << >> + - * / // % (tekli) **
  const mulE = binLevel(unaryExpr, ['*', '/', '//', '%', '@']);
  const addE = binLevel(mulE, ['+', '-']);
  const shiftE = binLevel(addE, ['<<', '>>']);
  const bandE = binLevel(shiftE, ['&']);
  const xorE = binLevel(bandE, ['^']);
  const BITOR = binLevel(xorE, ['|']);

  const body = [];
  while (peek().t !== 'eof') {
    if (peek().t === 'nl') {
      next();
      continue;
    }
    if (peek().t === 'indent') throw err('Beklenmeyen girinti (satır başında fazladan boşluk).');
    body.push(...statement());
  }
  return { body };

  function suite() {
    expectOp(':', 'blok başlangıcı');
    if (peek().t !== 'nl') {
      const s = simpleStmts();
      return s;
    }
    next();
    if (peek().t !== 'indent') throw err("Girintili blok bekleniyordu (':' sonrasındaki satırlar içeri girintili olmalı).");
    next();
    const out = [];
    while (peek().t !== 'dedent' && peek().t !== 'eof') {
      if (peek().t === 'nl') {
        next();
        continue;
      }
      out.push(...statement());
    }
    if (peek().t === 'dedent') next();
    return out;
  }

  function statement() {
    const t = peek();
    const line = t.line;
    if (t.t === 'id') {
      switch (t.v) {
        case 'if': {
          next();
          const branches = [{ cond: expr(), body: suite() }];
          let els = null;
          for (;;) {
            if (isKw('elif')) {
              next();
              branches.push({ cond: expr(), body: suite() });
            } else if (isKw('else')) {
              next();
              els = suite();
              break;
            } else break;
          }
          return [{ k: 'If', branches, els, line }];
        }
        case 'while': {
          next();
          const cond = expr();
          const b = suite();
          let els = null;
          if (isKw('else')) {
            next();
            els = suite();
          }
          return [{ k: 'While', cond, body: b, els, line }];
        }
        case 'for': {
          next();
          const target = targetList();
          expectKw('in');
          const iter = exprList();
          const b = suite();
          let els = null;
          if (isKw('else')) {
            next();
            els = suite();
          }
          return [{ k: 'For', target, iter, body: b, els, line }];
        }
        case 'def': {
          next();
          const fname = name('fonksiyon adı');
          expectOp('(');
          const params = [];
          while (!isOp(')')) {
            const pn = name('parametre adı');
            let def = null;
            if (isOp('=')) {
              next();
              def = expr();
            }
            params.push({ name: pn, def });
            if (!isOp(')')) expectOp(',');
          }
          next();
          if (isOp('->')) {
            next();
            expr();
          }
          return [{ k: 'Def', name: fname, params, body: suite(), line }];
        }
        case 'try': {
          next();
          const b = suite();
          const handlers = [];
          let fin = null;
          let els = null;
          while (isKw('except')) {
            next();
            let types = null;
            let as = null;
            if (!isOp(':')) {
              types = expr();
              if (isKw('as')) {
                next();
                as = name();
              }
            }
            handlers.push({ types, as, body: suite() });
          }
          if (isKw('else')) {
            next();
            els = suite();
          }
          if (isKw('finally')) {
            next();
            fin = suite();
          }
          return [{ k: 'Try', body: b, handlers, els, fin, line }];
        }
        case 'class':
          throw err('Sınıf (class) tanımları desteklenmiyor.');
        case 'with':
          throw err("'with' deyimi desteklenmiyor.");
        default:
          break;
      }
    }
    return simpleStmts();
  }

  function simpleStmts() {
    const out = [simple()];
    while (isOp(';')) {
      next();
      if (peek().t === 'nl' || peek().t === 'eof') break;
      out.push(simple());
    }
    endLine();
    return out;
  }

  function simple() {
    const t = peek();
    const line = t.line;
    if (t.t === 'id') {
      switch (t.v) {
        case 'pass':
          next();
          return { k: 'Pass', line };
        case 'break':
          next();
          return { k: 'Break', line };
        case 'continue':
          next();
          return { k: 'Continue', line };
        case 'return': {
          next();
          const e = peek().t === 'nl' || isOp(';') || peek().t === 'eof' ? null : exprList();
          return { k: 'Return', e, line };
        }
        case 'global': {
          next();
          const names = [name()];
          while (isOp(',')) {
            next();
            names.push(name());
          }
          return { k: 'Global', names, line };
        }
        case 'import': {
          next();
          const items = [];
          do {
            const mod = dotted();
            let as = null;
            if (isKw('as')) {
              next();
              as = name();
            }
            items.push({ mod, as });
          } while (isOp(',') && next());
          return { k: 'Import', items, line };
        }
        case 'from': {
          next();
          const mod = dotted();
          expectKw('import');
          const names = [];
          const paren = isOp('(');
          if (paren) next();
          if (isOp('*')) {
            next();
            names.push({ name: '*', as: null });
          } else {
            do {
              const n = name();
              let as = null;
              if (isKw('as')) {
                next();
                as = name();
              }
              names.push({ name: n, as });
            } while (isOp(',') && next() && !isOp(')'));
          }
          if (paren) expectOp(')');
          return { k: 'From', mod, names, line };
        }
        case 'del':
        case 'assert':
        case 'yield':
        case 'async':
        case 'await':
          throw err(`'${t.v}' desteklenmiyor.`);
        default:
          break;
      }
    }
    const e = exprList();
    const op = peek();
    if (op.t === 'op' && op.v === '=') {
      const targets = [e];
      let value;
      for (;;) {
        next();
        value = exprList();
        if (isOp('=')) targets.push(value);
        else break;
      }
      for (const tg of targets) checkTarget(tg);
      return { k: 'Assign', targets, value, line };
    }
    if (op.t === 'op' && AUG.has(op.v)) {
      next();
      checkTarget(e);
      return { k: 'Aug', op: op.v.slice(0, -1), target: e, value: expr(), line };
    }
    return { k: 'Expr', e, line };
  }

  function checkTarget(e) {
    if (e.k === 'Name' || e.k === 'Index' || e.k === 'Attr') return;
    if (e.k === 'Tuple' || e.k === 'List') return e.items.forEach(checkTarget);
    throw new CodeError('Atamanın sol tarafı geçersiz.', e.line);
  }

  function dotted() {
    let n = name('modül adı');
    while (isOp('.')) {
      next();
      n += `.${name()}`;
    }
    return n;
  }

  function targetList() {
    const first = bitor();
    if (!isOp(',')) return first;
    const items = [first];
    while (isOp(',')) {
      next();
      items.push(bitor());
    }
    return { k: 'Tuple', items, line: first.line };
  }

  function exprList() {
    const first = expr();
    if (!isOp(',')) return first;
    const items = [first];
    while (isOp(',')) {
      next();
      if (peek().t === 'nl' || isOp('=') || isOp(')')) break;
      items.push(expr());
    }
    return { k: 'Tuple', items, line: first.line };
  }

  function expr() {
    if (isKw('lambda')) {
      // lambda x, y=1: ifade  → tek ifadeli isimsiz fonksiyon
      const line = next().line;
      const params = [];
      while (!isOp(':')) {
        const pn = name('parametre adı');
        let def = null;
        if (isOp('=')) {
          next();
          def = orExpr();
        }
        params.push({ name: pn, def });
        if (!isOp(':')) expectOp(',');
      }
      next();
      const body = expr();
      return { k: 'Lambda', params, body: [{ k: 'Return', e: body, line }], name: '<lambda>', line };
    }
    const e = orExpr();
    if (isKw('if')) {
      const line = next().line;
      const c = orExpr();
      expectKw('else');
      const b = expr();
      return { k: 'Cond', c, a: e, b, line };
    }
    return e;
  }

  function orExpr() {
    let l = andExpr();
    while (isKw('or')) {
      const line = next().line;
      l = { k: 'Or', l, r: andExpr(), line };
    }
    return l;
  }

  function andExpr() {
    let l = notExpr();
    while (isKw('and')) {
      const line = next().line;
      l = { k: 'And', l, r: notExpr(), line };
    }
    return l;
  }

  function notExpr() {
    if (isKw('not')) {
      const line = next().line;
      return { k: 'Not', e: notExpr(), line };
    }
    return comparison();
  }

  function comparison() {
    const first = bitor();
    const ops = [];
    const rest = [];
    for (;;) {
      let op = null;
      const t = peek();
      if (t.t === 'op' && ['<', '>', '==', '!=', '<=', '>='].includes(t.v)) {
        next();
        op = t.v;
      } else if (isKw('in')) {
        next();
        op = 'in';
      } else if (isKw('not') && isKw('in', 1)) {
        next();
        next();
        op = 'not in';
      } else if (isKw('is')) {
        next();
        if (isKw('not')) {
          next();
          op = '!=';
        } else op = '==';
      }
      if (!op) break;
      ops.push(op);
      rest.push(bitor());
    }
    if (!ops.length) return first;
    return { k: 'Cmp', first, ops, rest, line: first.line };
  }

  function binLevel(sub, ops) {
    return () => {
      let l = sub();
      for (;;) {
        const t = peek();
        if (t.t !== 'op' || !ops.includes(t.v)) return l;
        next();
        l = { k: 'Bin', op: t.v, l, r: sub(), line: t.line };
      }
    };
  }
  function bitor() {
    return BITOR();
  }
  function unaryExpr() {
    const t = peek();
    if (t.t === 'op' && (t.v === '-' || t.v === '+' || t.v === '~')) {
      next();
      return { k: 'Un', op: t.v, e: unaryExpr(), line: t.line };
    }
    return power();
  }
  function power() {
    const base = postfix(atom());
    if (isOp('**')) {
      const line = next().line;
      return { k: 'Bin', op: '**', l: base, r: unaryExpr(), line };
    }
    return base;
  }

  function postfix(e) {
    for (;;) {
      if (isOp('(')) {
        const line = next().line;
        const args = [];
        const kwargs = [];
        while (!isOp(')')) {
          if (peek().t === 'id' && isOp('=', 1)) {
            const k = next().v;
            next();
            kwargs.push({ name: k, value: expr() });
          } else {
            if (isOp('*')) throw err('*args desteklenmiyor.');
            args.push(expr());
          }
          if (!isOp(')')) expectOp(',', 'argüman ayırıcı');
        }
        next();
        e = { k: 'Call', fn: e, args, kwargs, line };
      } else if (isOp('[')) {
        const line = next().line;
        let idx;
        // a[i], a[x:y], a[x:y:adım] (her parça isteğe bağlı)
        const a = isOp(':') ? null : expr();
        if (isOp(':')) {
          next();
          const b = isOp(']') || isOp(':') ? null : expr();
          let c = null;
          if (isOp(':')) {
            next();
            c = isOp(']') ? null : expr();
          }
          idx = { k: 'Slice', a, b, c };
        } else idx = a;
        expectOp(']');
        e = { k: 'Index', obj: e, idx, line };
      } else if (isOp('.')) {
        const line = next().line;
        e = { k: 'Attr', obj: e, attr: name('özellik adı'), line };
      } else return e;
    }
  }

  function atom() {
    const t = next();
    const line = t.line;
    if (t.t === 'num') return { k: 'Num', v: t.v, isFloat: t.isFloat, line };
    if (t.t === 'str' || t.t === 'fstr') {
      const parts = [t.t === 'fstr' ? fstring(t.v, line) : { k: 'Str', v: t.v, line }];
      while (peek().t === 'str' || peek().t === 'fstr') {
        const u = next();
        parts.push(u.t === 'fstr' ? fstring(u.v, line) : { k: 'Str', v: u.v, line });
      }
      if (parts.length === 1) return parts[0];
      return { k: 'Concat', parts, line };
    }
    if (t.t === 'id') {
      if (t.v === 'True') return { k: 'Const', v: true, line };
      if (t.v === 'False') return { k: 'Const', v: false, line };
      if (t.v === 'None') return { k: 'Const', v: null, line };
      if (KEYWORDS.has(t.v)) throw new CodeError(`Beklenmeyen anahtar sözcük '${t.v}'.`, line);
      return { k: 'Name', name: t.v, line };
    }
    if (t.t === 'op' && t.v === '(') {
      if (isOp(')')) {
        next();
        return { k: 'Tuple', items: [], line };
      }
      const first = expr();
      if (isOp(')')) {
        next();
        return first;
      }
      const items = [first];
      while (isOp(',')) {
        next();
        if (isOp(')')) break;
        items.push(expr());
      }
      expectOp(')');
      return { k: 'Tuple', items, line };
    }
    if (t.t === 'op' && t.v === '[') {
      const items = [];
      if (!isOp(']')) {
        const first = expr();
        if (isKw('for')) {
          next();
          const target = targetList();
          expectKw('in');
          const iter = orExpr();
          let cond = null;
          if (isKw('if')) {
            next();
            cond = orExpr();
          }
          expectOp(']');
          return { k: 'Comp', elt: first, target, iter, cond, line };
        }
        items.push(first);
        while (isOp(',')) {
          next();
          if (isOp(']')) break;
          items.push(expr());
        }
      }
      expectOp(']');
      return { k: 'List', items, line };
    }
    if (t.t === 'op' && t.v === '{') {
      const items = [];
      while (!isOp('}')) {
        const k = expr();
        expectOp(':');
        items.push([k, expr()]);
        if (!isOp('}')) expectOp(',');
      }
      next();
      return { k: 'Dict', items, line };
    }
    if (t.t === 'nl' || t.t === 'eof') throw new CodeError('İfade eksik (satır yarıda kalmış).', line);
    if (t.t === 'indent') throw new CodeError('Beklenmeyen girinti.', line);
    throw new CodeError(`Beklenmeyen '${show(t)}'.`, line);
  }

  function fstring(s, line) {
    const parts = [];
    let i = 0;
    let lit = '';
    while (i < s.length) {
      if (s[i] === '{' && s[i + 1] === '{') {
        lit += '{';
        i += 2;
      } else if (s[i] === '}' && s[i + 1] === '}') {
        lit += '}';
        i += 2;
      } else if (s[i] === '{') {
        const end = s.indexOf('}', i);
        if (end < 0) throw new CodeError("f-string içinde '}' eksik.", line);
        if (lit) parts.push({ k: 'Str', v: lit, line });
        lit = '';
        let inner = s.slice(i + 1, end);
        let fmt = null;
        const ci = inner.lastIndexOf(':');
        if (ci > 0 && !/[\]\)]/.test(inner.slice(ci))) {
          fmt = inner.slice(ci + 1);
          inner = inner.slice(0, ci);
        }
        const sub = parsePy(`__fx__ = ${inner}\n`).body[0].value;
        parts.push({ k: 'Fmt', e: sub, fmt, line });
        i = end + 1;
      } else lit += s[i++];
    }
    if (lit || !parts.length) parts.push({ k: 'Str', v: lit, line });
    return { k: 'Concat', parts, line };
  }
}

const AUG = new Set(['+=', '-=', '*=', '/=', '//=', '%=', '**=', '&=', '|=', '^=', '<<=', '>>=']);
const KEYWORDS = new Set([
  'if', 'elif', 'else', 'while', 'for', 'in', 'def', 'return', 'and', 'or', 'not', 'is', 'pass', 'break', 'continue', 'import', 'from', 'as',
  'global', 'try', 'except', 'finally', 'class', 'with', 'lambda', 'del', 'assert', 'yield', 'True', 'False', 'None', 'raise', 'nonlocal',
]);

function show(t) {
  if (!t) return 'dosya sonu';
  if (t.t === 'nl') return 'satır sonu';
  if (t.t === 'eof') return 'dosya sonu';
  if (t.t === 'indent' || t.t === 'dedent') return 'girinti';
  return t.v;
}
