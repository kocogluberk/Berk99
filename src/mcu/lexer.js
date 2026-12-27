// Arduino C ve Python alt kümeleri için ortak sözcük çözümleyici (lexer).

export class CodeError extends Error {
  constructor(message, line) {
    super(message);
    this.line = line;
  }
}

const C_OPS = [
  '<<=', '>>=', '==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>', '->', '::',
  '+', '-', '*', '/', '%', '<', '>', '=', '!', '~', '&', '|', '^', '?', ':', ';', ',', '.', '(', ')', '[', ']', '{', '}',
];
const PY_OPS = [
  '**=', '//=', '>>=', '<<=', '**', '//', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>', '->',
  '+', '-', '*', '/', '%', '<', '>', '=', '~', '&', '|', '^', ':', ',', '.', '(', ')', '[', ']', '{', '}', ';', '@',
];

const isIdStart = (ch) => /[A-Za-z_]/.test(ch);
const isId = (ch) => /[A-Za-z0-9_]/.test(ch);
const isDigit = (ch) => ch >= '0' && ch <= '9';

const ESC = { n: '\n', t: '\t', r: '\r', '0': '\0', '\\': '\\', "'": "'", '"': '"' };

/** C kaynağını token listesine çevirir (#define makroları açılır, #include atlanır). */
export function lexC(src) {
  const toks = [];
  const macros = new Map();
  const pmacros = new Map(); // parametreli makrolar: KARE(x) ((x)*(x))
  let i = 0;
  let line = 1;
  const push = (t, v, extra) => toks.push({ t, v, line, ...extra });
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\n') {
      line++;
      i++;
      continue;
    }
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (src.startsWith('//', i)) {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    if (src.startsWith('/*', i)) {
      const end = src.indexOf('*/', i + 2);
      const stop = end < 0 ? src.length : end + 2;
      for (let k = i; k < stop; k++) if (src[k] === '\n') line++;
      i = stop;
      continue;
    }
    if (ch === '#') {
      let j = i;
      while (j < src.length && src[j] !== '\n') j++;
      const text = src.slice(i, j);
      const m = /^#\s*define\s+([A-Za-z_]\w*)(\([^)]*\))?\s*(.*)$/.exec(text);
      if (m) {
        const body = lexC(m[3].replace(/\/\/.*$/, '')).filter((t) => t.t !== 'eof');
        if (m[2]) {
          const params = m[2]
            .slice(1, -1)
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean);
          pmacros.set(m[1], { params, body });
          macros.delete(m[1]);
        } else {
          macros.set(m[1], body);
          pmacros.delete(m[1]);
        }
      } else if (!/^#\s*(include|pragma|ifndef|ifdef|endif|if|else|undef)\b/.test(text)) {
        throw new CodeError(`Tanınmayan önişlemci komutu: ${text.trim()}`, line);
      }
      i = j;
      continue;
    }
    if (isDigit(ch) || (ch === '.' && isDigit(src[i + 1] || ''))) {
      const m = /^(0[xX][0-9a-fA-F]+|0[bB][01]+|\d*\.\d+(?:[eE][+-]?\d+)?|\d+\.?(?:[eE][+-]?\d+)?)([uUlLfF]*)/.exec(src.slice(i));
      const raw = m[1];
      let v;
      let isFloat = false;
      if (/^0[xX]/.test(raw)) v = parseInt(raw.slice(2), 16);
      else if (/^0[bB]/.test(raw)) v = parseInt(raw.slice(2), 2);
      else {
        v = Number(raw);
        isFloat = /[.eE]/.test(raw) || /[fF]/.test(m[2]);
      }
      push('num', v, { isFloat });
      i += m[0].length;
      continue;
    }
    // C++11 ham metin: R"html( ... )html" (ESP32 web sayfaları böyle gömülür)
    if (ch === 'R' && src[i + 1] === '"') {
      const open = src.indexOf('(', i + 2);
      const delim = open > 0 ? src.slice(i + 2, open) : null;
      if (delim != null && /^[^\s()\\]{0,16}$/.test(delim)) {
        const close = src.indexOf(`)${delim}"`, open + 1);
        if (close < 0) throw new CodeError(`Kapanmamış ham metin: )${delim}" bulunamadı.`, line);
        const text = src.slice(open + 1, close);
        push('str', text);
        for (const c of text) if (c === '\n') line++;
        i = close + delim.length + 2;
        continue;
      }
    }
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      let s = '';
      while (j < src.length && src[j] !== ch) {
        if (src[j] === '\n') throw new CodeError('Kapanmamış metin (tırnak eksik).', line);
        if (src[j] === '\\') {
          s += ESC[src[j + 1]] ?? src[j + 1];
          j += 2;
        } else s += src[j++];
      }
      if (j >= src.length) throw new CodeError('Kapanmamış metin (tırnak eksik).', line);
      if (ch === "'") push('num', s.charCodeAt(0) || 0, { isFloat: false, isChar: true });
      else push('str', s);
      i = j + 1;
      continue;
    }
    if (isIdStart(ch)) {
      let j = i;
      while (j < src.length && isId(src[j])) j++;
      const word = src.slice(i, j);
      if (word === 'PROGMEM') {
        i = j; // flash bellek niteleyicisi: simülasyonda anlamsız
        continue;
      }
      if (macros.has(word)) for (const t of macros.get(word)) toks.push({ ...t, line });
      else if (pmacros.has(word)) push('id', word, { pmacro: true });
      else push('id', word);
      i = j;
      continue;
    }
    const op = C_OPS.find((o) => src.startsWith(o, i));
    if (!op) throw new CodeError(`Beklenmeyen karakter: '${ch}'`, line);
    push('op', op);
    i += op.length;
  }
  toks.push({ t: 'eof', v: null, line });
  return pmacros.size ? expandMacros(toks, pmacros) : toks;
}

/** Parametreli makroları token düzeyinde açar (metinsel yerine koyma, C'deki gibi). */
function expandMacros(toks, pmacros, depth = 0) {
  if (depth > 20) throw new CodeError('Makrolar çok derin iç içe (kendini çağıran #define?).', toks[0]?.line ?? 0);
  const out = [];
  let changed = false;
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k];
    const mac = t.t === 'id' && pmacros.get(t.v);
    const nx = toks[k + 1];
    if (!mac || !nx || nx.t !== 'op' || nx.v !== '(') {
      out.push(t);
      continue;
    }
    // argümanları üst düzey virgüllerle ayır
    const args = [[]];
    let d = 0;
    let j = k + 2;
    for (; j < toks.length; j++) {
      const a = toks[j];
      if (a.t === 'eof') throw new CodeError(`'${t.v}(' makro çağrısı kapanmamış.`, t.line);
      if (a.t === 'op' && '([{'.includes(a.v)) d++;
      if (a.t === 'op' && ')]}'.includes(a.v)) {
        if (d === 0 && a.v === ')') break;
        d--;
      }
      if (a.t === 'op' && a.v === ',' && d === 0) args.push([]);
      else args[args.length - 1].push(a);
    }
    if (args.length === 1 && !args[0].length) args.length = 0;
    if (args.length !== mac.params.length) throw new CodeError(`'${t.v}' makrosu ${mac.params.length} argüman bekliyor, ${args.length} verildi.`, t.line);
    for (const b of mac.body) {
      const pi = b.t === 'id' ? mac.params.indexOf(b.v) : -1;
      if (pi >= 0) for (const a of args[pi]) out.push({ ...a, line: t.line });
      else out.push({ ...b, line: t.line });
    }
    k = j;
    changed = true;
  }
  return changed ? expandMacros(out, pmacros, depth + 1) : out;
}

/** Python kaynağını girinti (indent/dedent) tokenlarıyla birlikte çözümler. */
export function lexPy(src) {
  const toks = [];
  const lines = src.replace(/\r\n?/g, '\n').split('\n');
  const indents = [0];
  let depth = 0; // parantez derinliği
  for (let ln = 0; ln < lines.length; ln++) {
    const text = lines[ln];
    const line = ln + 1;
    let i = 0;
    if (depth === 0) {
      // boş veya yorum satırı
      const stripped = text.replace(/\t/g, '    ');
      const m = /^( *)(.*)$/.exec(stripped);
      const rest = m[2];
      if (rest === '' || rest.startsWith('#')) continue;
      const ind = m[1].length;
      if (ind > indents[indents.length - 1]) {
        indents.push(ind);
        toks.push({ t: 'indent', line });
      } else {
        while (ind < indents[indents.length - 1]) {
          indents.pop();
          toks.push({ t: 'dedent', line });
        }
        if (ind !== indents[indents.length - 1]) throw new CodeError('Girinti hatası: satır başı boşlukları önceki bloklarla uyuşmuyor.', line);
      }
    }
    const s = text;
    while (i < s.length) {
      const ch = s[i];
      if (ch === '#') break;
      if (ch === ' ' || ch === '\t') {
        i++;
        continue;
      }
      if (ch === '\\' && i === s.length - 1) {
        i++;
        continue;
      }
      if (isDigit(ch) || (ch === '.' && isDigit(s[i + 1] || ''))) {
        const m = /^(0[xX][0-9a-fA-F_]+|0[bB][01_]+|\d[\d_]*\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)/.exec(s.slice(i));
        const raw = m[1].replace(/_/g, '');
        let v;
        if (/^0[xX]/.test(raw)) v = parseInt(raw.slice(2), 16);
        else if (/^0[bB]/.test(raw)) v = parseInt(raw.slice(2), 2);
        else v = Number(raw);
        toks.push({ t: 'num', v, isFloat: /[.eE]/.test(raw) && !/^0[xX]/.test(raw), line });
        i += m[0].length;
        continue;
      }
      const sm = /^([fFrRbB]{0,2})("""|'''|"|')/.exec(s.slice(i));
      if (sm && (sm[1] === '' || /^[fFrRbB]+$/.test(sm[1]))) {
        const prefix = sm[1].toLowerCase();
        const q = sm[2];
        let j = i + sm[0].length;
        let str = '';
        let closed = false;
        while (j < s.length) {
          if (s.startsWith(q, j)) {
            closed = true;
            j += q.length;
            break;
          }
          const hex = s[j] === '\\' && !prefix.includes('r') && /^\\x([0-9a-fA-F]{2})/.exec(s.slice(j, j + 4));
          if (hex) {
            str += String.fromCharCode(parseInt(hex[1], 16));
            j += 4;
          } else if (s[j] === '\\' && !prefix.includes('r')) {
            str += ESC[s[j + 1]] ?? s[j + 1];
            j += 2;
          } else str += s[j++];
        }
        if (!closed) throw new CodeError('Kapanmamış metin (tırnak eksik; çok satırlı metin desteklenmiyor).', line);
        toks.push({ t: prefix.includes('f') ? 'fstr' : 'str', v: str, line });
        i = j;
        continue;
      }
      if (isIdStart(ch)) {
        let j = i;
        while (j < s.length && isId(s[j])) j++;
        toks.push({ t: 'id', v: s.slice(i, j), line });
        i = j;
        continue;
      }
      const op = PY_OPS.find((o) => s.startsWith(o, i));
      if (!op) throw new CodeError(`Beklenmeyen karakter: '${ch}'`, line);
      if ('([{'.includes(op)) depth++;
      if (')]}'.includes(op)) depth = Math.max(0, depth - 1);
      toks.push({ t: 'op', v: op, line });
      i += op.length;
    }
    if (depth === 0 && !(s.trimEnd().endsWith('\\'))) toks.push({ t: 'nl', line });
  }
  const last = lines.length;
  if (toks.length && toks[toks.length - 1].t !== 'nl') toks.push({ t: 'nl', line: last });
  while (indents.length > 1) {
    indents.pop();
    toks.push({ t: 'dedent', line: last });
  }
  toks.push({ t: 'eof', line: last });
  return toks;
}
