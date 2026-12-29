import * as N_R5A from './r5a-names.js';
import * as N_R5B from './r5b-names.js';
import * as N_R5C from './r5c-names.js';
import * as N_R5D from './r5d-names.js';
import * as N_R5E from './r5e-names.js';
import * as N_R5F from './r5f-names.js';
// Arduino C/C++ alt kümesi için ayrıştırıcı (parser). Tür bilgisi taşıyan AST üretir.
import { lexC, CodeError } from './lexer.js';

// Tür kodları: i8 u8 i16 u16 i32 u32 f(float) b(bool) s(String) v(void)
const TYPE_WORDS = new Set([
  'int', 'long', 'short', 'char', 'byte', 'word', 'bool', 'boolean', 'float', 'double', 'void', 'String', 'unsigned', 'signed',
  'uint8_t', 'int8_t', 'uint16_t', 'int16_t', 'uint32_t', 'int32_t', 'uint64_t', 'int64_t', 'size_t',
  'DateTime', 'File', 'TimeSpan', // kütüphane nesne türleri (RTClib, SD)
  'IPAddress', // Wi-Fi: IP adresi metin olarak tutulur
]);
const QUALIFIERS = new Set(['const', 'static', 'volatile', 'inline', 'extern', 'register', 'constexpr']);

/** Desteklenen Arduino kütüphane sınıfları (nesne bildirimi: Servo s; LiquidCrystal_I2C lcd(0x27, 16, 2);) */
export const C_CLASSES = [
  'Servo', 'LiquidCrystal_I2C', 'DHT', 'Adafruit_NeoPixel', 'Stepper', 'TwoWire', 'SoftwareSerial', 'Adafruit_SSD1306', 'Keypad', 'TM1637Display', 'LedControl', 'MPU6050', 'IRrecv',
  'MFRC522', 'RF24', 'RTC_DS3231', 'RTC_DS1307', 'Adafruit_BMP280', 'BH1750', 'QMC5883LCompass', 'TinyGPSPlus', 'Adafruit_TCS34725', 'HX711',
  'WebServer', 'WiFiClient', 'PubSubClient', // ESP32 Wi-Fi
  'OneWire', 'DallasTemperature', 'MAX6675', 'Adafruit_INA219', 'Adafruit_ADS1115', 'Adafruit_MCP4725', 'VL53L0X', 'Adafruit_MLX90614', // r4c modülleri
  ...[N_R5A, N_R5B, N_R5C, N_R5D, N_R5E, N_R5F].flatMap((n) => n.CLASSES), // r5 parçaları
];
const CLASS_SET = new Set(C_CLASSES);

export const FLOAT_FUNCS = new Set(['sqrt', 'pow', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'exp', 'log', 'log10', 'fabs', 'floor', 'ceil', 'round', 'fmod', 'radians', 'degrees', 'float']);
// float döndüren kütüphane metotları (Serial.print 2 basamakla yazar, tamsayı bölmesi yapılmaz)
const FLOAT_METHODS = new Set(['toFloat', 'parseFloat', 'readTemperature', 'readHumidity', 'computeHeatIndex', 'readPressure', 'readAltitude', 'seaLevelForAltitude', 'readLightLevel', 'getTemperature', 'getAngleX', 'getAngleY', 'getAngleZ', 'getAccX', 'getAccY', 'getAccZ', 'getGyroX', 'getGyroY', 'getGyroZ', 'getTemp', 'get_units', 'get_value', 'get_scale', 'lat', 'lng', 'kmph', 'mps', 'knots', 'meters', 'hdop', 'getTempCByIndex', 'getTempFByIndex', 'getTempC', 'getTempF', 'readCelsius', 'readFahrenheit', 'getBusVoltage_V', 'getShuntVoltage_mV', 'getCurrent_mA', 'getPower_mW', 'computeVolts', 'readObjectTempC', 'readAmbientTempC', 'readObjectTempF', 'readAmbientTempF', ...[N_R5A, N_R5B, N_R5C, N_R5D, N_R5E, N_R5F].flatMap((n) => n.FLOAT_METHODS)]);
const SAME_TYPE_FUNCS = new Set(['min', 'max', 'abs', 'constrain', 'sq']);
const STRING_FUNCS = new Set(['String']);
// metin döndüren metotlar (+ birleştirme ve Serial.print doğru çalışsın)
const STRING_METHODS = new Set(['readString', 'readStringUntil', 'substring', 'toUpperCase', 'toLowerCase', 'toString', 'localIP', 'softAPIP', 'gatewayIP', 'subnetMask', 'macAddress', 'SSID', 'getHostname', 'arg', 'argName', 'uri', 'scanSSID', ...[N_R5A, N_R5B, N_R5C, N_R5D, N_R5E, N_R5F].flatMap((n) => n.STRING_METHODS)]);

export function parseC(src, opts = {}) {
  const intBits = opts.intBits || 16;
  const toks = lexC(src);
  let p = 0;
  const peek = (o = 0) => toks[p + o];
  const at = (v, o = 0) => {
    const t = toks[p + o];
    return t && (t.t === 'op' || t.t === 'id') && t.v === v;
  };
  const next = () => toks[p++];
  const err = (msg, t = peek()) => new CodeError(msg, t.line);
  const expect = (v, what) => {
    if (!at(v)) {
      const t = peek();
      throw err(`'${v}' bekleniyordu${what ? ` (${what})` : ''}, '${t.v ?? 'dosya sonu'}' bulundu.`);
    }
    return next();
  };
  const ident = (what = 'isim') => {
    const t = peek();
    if (t.t !== 'id') throw err(`${what} bekleniyordu, '${t.v ?? 'dosya sonu'}' bulundu.`);
    return next().v;
  };

  // ---------------------------------------------------------------- türler
  const isClassStart = () => peek().t === 'id' && CLASS_SET.has(peek().v) && peek(1).t === 'id';
  const objDecl = () => {
    const line = peek().line;
    const cls = next().v;
    const out = [];
    for (;;) {
      const name = ident('nesne adı');
      const args = [];
      if (at('=')) {
        next();
        if (peek().t === 'id' && peek().v === cls) next();
        else throw err(`'${cls}(...)' bekleniyordu.`);
      }
      if (at('(')) {
        next();
        while (!at(')')) {
          args.push(assign());
          if (!at(')')) expect(',', 'argüman ayırıcı');
        }
        next();
      }
      declare(name, { ty: 'obj' });
      out.push({ k: 'ObjDecl', cls, name, args, line });
      if (!at(',')) break;
      next();
    }
    expect(';', 'bildirim sonu');
    return out;
  };
  const enumTypes = new Set(); // enum Durum {...} sonrası 'Durum' bir tamsayı türü gibi kullanılabilir
  const isTypeStart = (o = 0) => {
    const t = peek(o);
    return t && t.t === 'id' && (TYPE_WORDS.has(t.v) || QUALIFIERS.has(t.v) || enumTypes.has(t.v));
  };
  /** enum [Ad] { A, B = 5, C }; → tamsayı sabitleri */
  const enumDecl = () => {
    const line = peek().line;
    next(); // enum
    if (at('class') || at('struct')) next();
    if (peek().t === 'id' && !at('{')) enumTypes.add(next().v);
    if (at(':')) {
      next();
      parseType();
    }
    expect('{', 'enum gövdesi');
    const out = [];
    let val = 0;
    while (!at('}')) {
      const tok = peek();
      const name = ident('enum sabiti');
      if (at('=')) {
        next();
        let neg = false;
        if (at('-')) (neg = true), next();
        const v = peek();
        if (v.t !== 'num') throw err('enum değeri bir tamsayı olmalı (ör. KIRMIZI = 2).');
        next();
        val = neg ? -v.v : v.v;
      }
      declare(name, { ty: 'i32', arr: false, isConst: true });
      out.push({ k: 'Decl', name, ty: 'i32', isArr: false, size: null, dims: [], init: { k: 'Num', v: val, ty: 'i32', line: tok.line }, isConst: true, line });
      val++;
      if (!at('}')) expect(',', 'enum ayırıcı');
    }
    next();
    // enum Durum { ... } d; biçimi
    while (peek().t === 'id') {
      const vn = next().v;
      let init = null;
      if (at('=')) (next(), (init = assign()));
      declare(vn, { ty: 'i32', arr: false });
      out.push({ k: 'Decl', name: vn, ty: 'i32', isArr: false, size: null, dims: [], init, isConst: false, line });
      if (at(',')) next();
    }
    expect(';', 'enum sonu');
    return out;
  };
  const parseType = () => {
    const words = [];
    while (isTypeStart()) words.push(next().v);
    let ptr = false;
    let ref = false;
    while (at('*') || at('&')) next().v === '*' ? (ptr = true) : (ref = true); // işaretçi değer gibi ele alınır
    const r = typeOf(words.filter((w) => !QUALIFIERS.has(w)), words.includes('const'));
    if (words.includes('static')) r.isStatic = true;
    // float &x: çağıranın değişkeninin kendisi (const ise kopya yeter)
    if (ref && !ptr && !r.isConst) r.ref = true;
    // char* metin demektir: String gibi ele al
    if (ptr && words.includes('char')) r.ty = 's';
    // byte* / uint8_t* (ör. MQTT yükü) dizi olarak geçer
    else if (ptr && (r.ty === 'u8' || r.ty === 'i8')) r.ptrArr = true;
    return r;
  };
  function typeOf(words, isConst) {
    const has = (w) => words.includes(w);
    const unsigned = has('unsigned');
    let ty;
    if (has('void')) ty = 'v';
    else if (has('DateTime') || has('File') || has('TimeSpan')) ty = 'obj'; // kütüphane nesneleri (RTClib, SD)
    else if (has('IPAddress')) ty = 's';
    else if (has('float') || has('double')) ty = 'f';
    else if (has('bool') || has('boolean')) ty = 'b';
    else if (has('String')) ty = 's';
    else if (has('char')) ty = unsigned ? 'u8' : 'i8';
    else if (has('byte') || has('uint8_t')) ty = 'u8';
    else if (has('int8_t')) ty = 'i8';
    else if (has('word') || has('uint16_t')) ty = 'u16';
    else if (has('int16_t') || has('short')) ty = unsigned ? 'u16' : 'i16';
    else if (has('long') || has('int32_t') || has('uint32_t') || has('size_t') || has('int64_t') || has('uint64_t')) ty = unsigned || has('uint32_t') || has('size_t') || has('uint64_t') ? 'u32' : 'i32';
    else ty = intBits === 16 ? (unsigned ? 'u16' : 'i16') : unsigned ? 'u32' : 'i32';
    return { ty, isConst };
  }

  // Fonksiyon dönüş türlerini önceden topla (tanımdan önce çağrılabilsinler)
  const funcTypes = new Map();
  {
    let depth = 0;
    for (let k = 0; k < toks.length; k++) {
      const t = toks[k];
      if (t.t === 'op' && t.v === '{') depth++;
      else if (t.t === 'op' && t.v === '}') depth--;
      else if (depth === 0 && t.t === 'id' && toks[k + 1]?.t === 'op' && toks[k + 1].v === '(' && k > 0) {
        const words = [];
        let j = k - 1;
        let ptr = false;
        while (j >= 0 && toks[j].t === 'op' && toks[j].v === '*') (ptr = true), j--;
        while (j >= 0 && toks[j].t === 'id' && (TYPE_WORDS.has(toks[j].v) || QUALIFIERS.has(toks[j].v))) words.unshift(toks[j--].v);
        if (words.length) funcTypes.set(t.v, ptr && words.includes('char') ? 's' : typeOf(words, false).ty);
      }
    }
  }

  // ---------------------------------------------------------------- kapsamlar
  const scopes = [new Map()];
  const declare = (name, info) => scopes[scopes.length - 1].set(name, info);
  const lookup = (name) => {
    for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i].has(name)) return scopes[i].get(name);
    return null;
  };

  // ---------------------------------------------------------------- program
  const globals = [];
  const funcs = new Map();
  while (peek().t !== 'eof') {
    if (at(';')) {
      next();
      continue;
    }
    if (isClassStart()) {
      globals.push(...objDecl());
      continue;
    }
    if (at('typedef')) next();
    if (at('enum')) {
      globals.push(...enumDecl());
      continue;
    }
    if (at('struct') || at('class') || at('union')) throw err(`'${peek().v}' tanımları desteklenmiyor — bunun yerine ayrı değişkenler ya da diziler kullan (ör. int x[3], y[3];).`);
    if (!isTypeStart()) throw err(`Bildirim bekleniyordu (ör. 'int x = 0;' ya da 'void setup() {'), '${peek().v}' bulundu.`);
    const startLine = peek().line;
    const { ty, isConst } = parseType();
    const name = ident('isim');
    if (at('(')) {
      next();
      const params = [];
      if (!at(')')) {
        if (at('void') && peek(1).t === 'op' && peek(1).v === ')') next();
        else {
          do {
            const pt = parseType();
            const pn = ident('parametre adı');
            let arr = !!pt.ptrArr;
            if (at('[')) {
              next();
              while (!at(']')) next();
              next();
              arr = true;
            }
            params.push({ name: pn, ty: pt.ty, arr, ref: !!pt.ref && !arr });
          } while (at(',') && next());
        }
      }
      expect(')');
      if (at(';')) {
        next(); // prototip
        continue;
      }
      if (funcs.has(name)) throw err(`'${name}' fonksiyonu iki kez tanımlanmış.`);
      scopes.push(new Map(params.map((q) => [q.name, { ty: q.ty, arr: q.arr }])));
      const body = block();
      scopes.pop();
      funcs.set(name, { name, ty, params, body, line: startLine });
    } else {
      globals.push(...declRest(ty, isConst, name, startLine));
      expect(';', 'bildirim sonu');
    }
  }
  return { globals, funcs };

  // ---------------------------------------------------------------- bildirimler
  function declRest(ty, isConst, firstName, line) {
    const out = [];
    let name = firstName;
    const initList = () => {
      expect('{');
      const items = [];
      while (!at('}')) {
        items.push(at('{') ? initList() : assign());
        if (!at('}')) expect(',');
      }
      next();
      return { k: 'List', items, line };
    };
    for (;;) {
      let size = null;
      const dims = [];
      let isArr = false;
      while (at('[')) {
        next();
        isArr = true;
        dims.push(at(']') ? null : expr());
        expect(']');
      }
      size = dims[0] ?? null;
      let init = null;
      if (at('=')) {
        next();
        if (at('{')) {
          init = initList();
          isArr = true;
        } else init = assign();
      } else if (at('(') && !isArr) {
        // Servo s(…) gibi yapıcı çağrıları desteklenmez
        throw err('Nesne oluşturma (sınıflar) desteklenmiyor.');
      }
      let dty = ty;
      let ddims = dims;
      if ((ty === 'i8' && dims.length === 1 && (!init || init.k === 'Str')) || (ty === 'u8' && dims.length === 1 && init?.k === 'Str')) {
        // char m[] = "selam";  char buf[20];  → metin (String) olarak tutulur
        dty = 's';
        isArr = false;
        size = null;
        ddims = [];
      } else if (ty === 'i8' && dims.length === 2 && init?.k === 'List' && init.items.every((x) => x.k === 'Str')) {
        // char adlar[3][10] = {"a", "b", "c"};  → metin dizisi
        dty = 's';
        ddims = [dims[0]];
        size = dims[0];
      }
      declare(name, { ty: dty, arr: isArr, isConst });
      out.push({ k: 'Decl', name, ty: dty, isArr, size, dims: ddims, init, isConst, line });
      if (!at(',')) break;
      next();
      name = ident('değişken adı');
    }
    return out;
  }

  // ---------------------------------------------------------------- deyimler
  function block() {
    expect('{', 'blok başlangıcı');
    scopes.push(new Map());
    const body = [];
    while (!at('}')) {
      if (peek().t === 'eof') throw err("'}' eksik: blok kapanmamış.");
      body.push(...stmt());
    }
    next();
    scopes.pop();
    return { k: 'Block', body };
  }

  function stmtAsBlock() {
    if (at('{')) return block();
    scopes.push(new Map());
    const body = stmt();
    scopes.pop();
    return { k: 'Block', body };
  }

  function stmt() {
    const t = peek();
    const line = t.line;
    if (at('{')) return [block()];
    if (at(';')) {
      next();
      return [];
    }
    if (t.t === 'id') {
      switch (t.v) {
        case 'if': {
          next();
          expect('(');
          const cond = expr();
          expect(')');
          const then = stmtAsBlock();
          let els = null;
          if (at('else')) {
            next();
            els = stmtAsBlock();
          }
          return [{ k: 'If', cond, then, els, line }];
        }
        case 'while': {
          next();
          expect('(');
          const cond = expr();
          expect(')');
          return [{ k: 'While', cond, body: stmtAsBlock(), line }];
        }
        case 'do': {
          next();
          const body = stmtAsBlock();
          expect('while');
          expect('(');
          const cond = expr();
          expect(')');
          expect(';');
          return [{ k: 'DoWhile', cond, body, line }];
        }
        case 'for': {
          next();
          expect('(');
          scopes.push(new Map());
          let init = [];
          if (!at(';')) {
            if (isTypeStart()) {
              const ty = parseType();
              init = declRest(ty.ty, ty.isConst, ident(), line);
            } else init = [{ k: 'Expr', e: expr(), line }];
          }
          expect(';');
          const cond = at(';') ? null : expr();
          expect(';');
          const update = at(')') ? null : expr();
          expect(')');
          const body = stmtAsBlock();
          scopes.pop();
          return [{ k: 'For', init, cond, update, body, line }];
        }
        case 'switch': {
          next();
          expect('(');
          const disc = expr();
          expect(')');
          expect('{');
          const cases = [];
          scopes.push(new Map());
          while (!at('}')) {
            if (at('case')) {
              next();
              const test = cond();
              expect(':');
              cases.push({ test, body: [] });
            } else if (at('default')) {
              next();
              expect(':');
              cases.push({ test: null, body: [] });
            } else {
              if (!cases.length) throw err("switch içinde 'case' bekleniyordu.");
              cases[cases.length - 1].body.push(...stmt());
            }
          }
          next();
          scopes.pop();
          return [{ k: 'Switch', disc, cases, line }];
        }
        case 'break':
          next();
          expect(';');
          return [{ k: 'Break', line }];
        case 'continue':
          next();
          expect(';');
          return [{ k: 'Continue', line }];
        case 'return': {
          next();
          const e = at(';') ? null : expr();
          expect(';', 'return sonu');
          return [{ k: 'Return', e, line }];
        }
        default:
          break;
      }
      if (isClassStart()) return objDecl();
      if (isTypeStart()) {
        const ty = parseType();
        const d = declRest(ty.ty, ty.isConst, ident('değişken adı'), line);
        expect(';', 'bildirim sonu');
        // fonksiyon içindeki static: değer çağrılar arasında korunur
        if (ty.isStatic) for (const x of d) x.isStatic = true;
        return d;
      }
    }
    const e = expr();
    if (!at(';')) throw err(`';' eksik (satır sonunda noktalı virgül unutulmuş olabilir).`, toks[p - 1]);
    next();
    return [{ k: 'Expr', e, line }];
  }

  // ---------------------------------------------------------------- ifadeler
  function expr() {
    let e = assign();
    while (at(',')) {
      next();
      const r = assign();
      e = { k: 'Seq', a: e, b: r, ty: r.ty, line: e.line };
    }
    return e;
  }

  function assign() {
    const left = cond();
    const t = peek();
    if (t.t === 'op' && ['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='].includes(t.v)) {
      next();
      if (!['Name', 'Index'].includes(left.k)) throw new CodeError('Atamanın sol tarafı bir değişken olmalı.', t.line);
      checkConst(left, t.line);
      const value = assign();
      const op = t.v.slice(0, -1);
      return {
        k: 'Assign',
        op,
        target: left,
        value,
        ty: left.ty,
        intDiv: op === '/' && isInt(left.ty) && isInt(value.ty),
        chrR: op === '+' && left.ty === 's' && value.ty === 'i8',
        line: t.line,
      };
    }
    return left;
  }

  function checkConst(target, line) {
    if (target.k === 'Name') {
      const info = lookup(target.name);
      if (info?.isConst) throw new CodeError(`'${target.name}' sabit (const) olduğu için değiştirilemez.`, line);
    }
  }

  function cond() {
    const c = binary(0);
    if (at('?')) {
      const line = next().line;
      const a = assign();
      expect(':');
      const b = assign();
      return { k: 'Cond', c, a, b, ty: a.ty === 'f' || b.ty === 'f' ? 'f' : a.ty === 's' || b.ty === 's' ? 's' : a.ty, line };
    }
    return c;
  }

  function binary(minPrec) {
    let left = unary();
    for (;;) {
      const t = peek();
      const prec = t.t === 'op' ? PREC[t.v] : undefined;
      if (prec === undefined || prec < minPrec) break;
      next();
      const right = binary(prec + 1);
      left = mkBinary(t.v, left, right, t.line);
    }
    return left;
  }

  /** İki tamsayının işlem türü. 16 bit kartta (Uno) küçük sabit int'tir; `unsigned int` işlemi 16 bitte sarar. */
  function intTy(l, r) {
    if (intBits !== 16) return wider(l.ty, r.ty) === 'u16' ? 'i32' : wider(l.ty, r.ty);
    const ty = (x) => (x.k === 'Num' && x.ty === 'i32' && Math.abs(x.v) <= 32767 ? 'i16' : x.ty);
    const w = wider(ty(l), ty(r));
    return w === 'u16' ? 'u16' : wider(l.ty, r.ty);
  }

  function mkBinary(op, l, r, line) {
    let ty;
    if (['==', '!=', '<', '>', '<=', '>=', '&&', '||'].includes(op)) ty = 'b';
    else if (op === '+' && (l.ty === 's' || r.ty === 's')) ty = 's';
    else if (l.ty === 'f' || r.ty === 'f') ty = 'f';
    else ty = intTy(l, r);
    // String + char: karakter kodu değil karakterin kendisi eklenir
    const chrL = op === '+' && r.ty === 's' && l.ty === 'i8';
    const chrR = op === '+' && l.ty === 's' && r.ty === 'i8';
    return { k: 'Bin', op, l, r, ty, intDiv: (op === '/' || op === '%') && isInt(l.ty) && isInt(r.ty), chrL, chrR, line };
  }

  function unary() {
    const t = peek();
    if (t.t === 'op') {
      if (t.v === '!' || t.v === '-' || t.v === '+' || t.v === '~') {
        next();
        const e = unary();
        return { k: 'Un', op: t.v, e, ty: t.v === '!' ? 'b' : e.ty === 'b' ? 'i32' : e.ty, line: t.line };
      }
      if (t.v === '++' || t.v === '--') {
        next();
        const e = unary();
        checkConst(e, t.line);
        return { k: 'Upd', op: t.v, prefix: true, target: e, ty: e.ty, line: t.line };
      }
      if (t.v === '(' && isTypeStart(1)) {
        // tür dönüşümü: (float) x
        next();
        const { ty } = parseType();
        expect(')');
        const e = unary();
        return { k: 'Cast', to: ty, e, ty, line: t.line };
      }
      if (t.v === '&') {
        // adres alma (&Wire, &Serial): nesnenin kendisi geçirilir
        next();
        return unary();
      }
      if (t.v === '*') throw err('İşaretçiler (pointer) desteklenmiyor.');
    }
    if (t.t === 'id' && t.v === 'sizeof') {
      next();
      expect('(');
      let target;
      if (isTypeStart()) target = { k: 'TypeSize', ty: parseType().ty };
      else target = expr();
      expect(')');
      return { k: 'Sizeof', target, ty: 'u32', line: t.line };
    }
    return postfix(primary());
  }

  function postfix(e) {
    for (;;) {
      const t = peek();
      if (at('(')) {
        next();
        const args = [];
        while (!at(')')) {
          args.push(assign());
          if (!at(')')) expect(',', 'argüman ayırıcı');
        }
        next();
        let ty = 'i32';
        if (e.k === 'Name') {
          if (funcTypes.has(e.name)) ty = funcTypes.get(e.name);
          else if (FLOAT_FUNCS.has(e.name)) ty = e.name === 'round' ? 'i32' : 'f';
          else if (STRING_FUNCS.has(e.name)) ty = 's';
          else if (e.name === 'millis' || e.name === 'micros') ty = 'u32';
          else if (opts.floatFuncs?.has(e.name)) ty = 'f';
          // Arduino'da bunlar makro: sonuç, verilenlerin türündedir (min(1.5, x) / 2 tamsayı bölmesi olmaz)
          else if (SAME_TYPE_FUNCS.has(e.name) && args.some((a) => a.ty === 'f')) ty = 'f';
        } else if (e.k === 'Member' && STRING_METHODS.has(e.prop)) ty = 's';
        else if (e.k === 'Member' && FLOAT_METHODS.has(e.prop)) ty = 'f';
        else if (e.k === 'Member' && e.prop === 'charAt') ty = 'i8';
        e = { k: 'Call', fn: e, args, ty, line: t.line, user: e.k === 'Name' && funcTypes.has(e.name) };
      } else if (at('[')) {
        next();
        const idx = expr();
        expect(']');
        // String'in bir karakteri char'dır (Serial.print harf basar); String dizisinin elemanı ise String
        e = { k: 'Index', obj: e, idx, ty: e.ty === 's' && !e.arr ? 'i8' : e.ty, line: t.line };
      } else if (at('.') || at('->')) {
        next();
        const prop = ident('özellik adı');
        e = { k: 'Member', obj: e, prop, ty: 'i32', line: t.line };
      } else if (at('::')) {
        next();
        const prop = ident('isim');
        e = { k: 'Name', name: `${e.name}::${prop}`, ty: 'i32', line: t.line };
      } else if (at('++') || at('--')) {
        next();
        checkConst(e, t.line);
        e = { k: 'Upd', op: t.v, prefix: false, target: e, ty: e.ty, line: t.line };
      } else return e;
    }
  }

  function primary() {
    const t = next();
    if (t.t === 'num') return { k: 'Num', v: t.v, ty: t.isFloat ? 'f' : t.isChar ? 'i8' : 'i32', line: t.line };
    if (t.t === 'str') {
      let s = t.v;
      while (peek().t === 'str') s += next().v; // bitişik metinler birleşir
      return { k: 'Str', v: s, ty: 's', line: t.line };
    }
    if (t.t === 'id') {
      if (t.v === 'true' || t.v === 'false') return { k: 'Num', v: t.v === 'true' ? 1 : 0, ty: 'b', line: t.line };
      if (TYPE_WORDS.has(t.v) && at('(')) {
        // fonksiyon biçimli dönüşüm: float(x), int(x), String(x)
        const { ty } = typeOf([t.v], false);
        if (ty === 's') return { k: 'Name', name: 'String', ty: 's', line: t.line };
        next();
        const e = expr();
        expect(')');
        return { k: 'Cast', to: ty, e, ty, line: t.line };
      }
      const info = lookup(t.v);
      return { k: 'Name', name: t.v, ty: info ? info.ty : CONST_TYPES[t.v] || 'i32', arr: !!info?.arr, line: t.line };
    }
    if (t.t === 'op' && t.v === '(') {
      const e = expr();
      expect(')');
      return e;
    }
    if (t.t === 'eof') throw new CodeError('Beklenmeyen dosya sonu: kapanmamış parantez veya süslü parantez olabilir.', t.line);
    throw new CodeError(`Beklenmeyen '${t.v}'.`, t.line);
  }
}

const CONST_TYPES = { PI: 'f', HALF_PI: 'f', TWO_PI: 'f', DEG_TO_RAD: 'f', RAD_TO_DEG: 'f' };

const PREC = {
  '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10,
};

export function isInt(ty) {
  return ty !== 'f' && ty !== 's';
}

function wider(a, b) {
  const rank = { b: 0, i8: 1, u8: 1, i16: 2, u16: 3, i32: 4, u32: 5 };
  return (rank[a] ?? 4) >= (rank[b] ?? 4) ? (a === 'b' ? 'i32' : a) : b === 'b' ? 'i32' : b;
}
