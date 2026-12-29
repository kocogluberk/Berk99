// Blok programından okunaklı C kodu: robot → Arduino taslağı, drone → görev kodu.
import { BLOCKS, usable, walk } from './blocks.js';

const TR = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'C', Ğ: 'G', İ: 'I', Ö: 'O', Ş: 'S', Ü: 'U' };
const RESERVED = new Set('int long float double char bool boolean byte void if else for while do switch case break continue return const static volatile unsigned String true false HIGH LOW INPUT OUTPUT setup loop motorlar mesafe servo Serial delay millis map abs min max random constrain tone pil git in don bak ileri kalkis hiz yon solYol sagYol solTik sagTik cizgiKonumu ileriCm donDerece i j k m n p q'.split(' '));

/** Türkçe adı geçerli bir C adına çevir. */
export function ident(name, fallback = 'x') {
  let s = String(name ?? '').replace(/[çğıöşüÇĞİÖŞÜ]/g, (c) => TR[c]).replace(/[^A-Za-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
  if (!s) s = fallback;
  if (/^\d/.test(s)) s = `_${s}`;
  return RESERVED.has(s) ? `${s}_` : s;
}

const lit = (v) => {
  const x = Number(String(v).replace(',', '.'));
  if (!Number.isFinite(x)) return '0';
  return String(Math.round(x * 1e4) / 1e4);
};

/** Bütün ifadeyi saran gereksiz parantezi at: "(a + b)" → "a + b" (ama "(a) + (b)" olduğu gibi kalır). */
export function bare(s) {
  if (!s.startsWith('(') || !s.endsWith(')')) return s;
  let d = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') d++;
    else if (s[i] === ')' && --d === 0) return i === s.length - 1 ? s.slice(1, -1) : s;
  }
  return s;
}

const HELP = {
  motorlar: `// Motorları yüzde hızla sür: −100 (tam geri) … 100 (tam ileri)
void motorlar(int sol, int sag) {
  sol = constrain(sol, -100, 100);
  sag = constrain(sag, -100, 100);
  digitalWrite(SOL_ILERI, sol > 0);  digitalWrite(SOL_GERI, sol < 0);
  digitalWrite(SAG_ILERI, sag > 0);  digitalWrite(SAG_GERI, sag < 0);
  analogWrite(SOL_HIZ, abs(sol) * 255L / 100);
  analogWrite(SAG_HIZ, abs(sag) * 255L / 100);
}`,
  mesafe: `// HC-SR04: ses gidip gelene kadar geçen süreden uzaklık (cm)
int mesafe(int trig, int echo) {
  digitalWrite(trig, LOW);  delayMicroseconds(2);
  digitalWrite(trig, HIGH); delayMicroseconds(10);
  digitalWrite(trig, LOW);
  long us = pulseIn(echo, HIGH, 30000);
  return us == 0 ? 400 : us / 58;      // yankı yoksa "çok uzak" say
}`,
  cizgiKonumu: `// Çizginin konumu: −2000 (en sol) … 0 (orta) … 2000 (en sağ). Çizgi kaybolursa son görülen yan.
int sonKonum = 0;
int cizgiKonumu() {
  long toplam = 0, agirlik = 0;
  for (int i = 0; i < 5; i++) {
    int v = max(0, analogRead(DIZI[i]) - 150);   // beyaz zeminin payını çıkar
    toplam += (long)v * (i - 2) * 1000;
    agirlik += v;
  }
  if (agirlik < 200) return sonKonum < 0 ? -2000 : 2000;
  sonKonum = toplam / agirlik;
  return sonKonum;
}`,
  enkoder: `// Tekerlek enkoderi: 20 delikli disk, tekerlek 6,6 cm → turda 40 kenar, kenar başına 0,518 cm yol
volatile long solTik = 0, sagTik = 0;
void solSay() { solTik++; }
void sagSay() { sagTik++; }
float solYol() { return solTik * 0.518; }
float sagYol() { return sagTik * 0.518; }`,
  ileriCm: `// Enkoderle ölçerek ilerle: iki tekerleği eşitler, sona yaklaşınca yavaşlar
void ileriCm(float cm) {
  int yon = cm < 0 ? -1 : 1;
  cm = abs(cm);
  solTik = 0; sagTik = 0;
  while ((solYol() + sagYol()) / 2 < cm - 1.0) {
    float kalan = cm - (solYol() + sagYol()) / 2;
    int hiz = kalan > 15 ? 60 : 40;
    int duzelt = constrain((solTik - sagTik) * 3, -15, 15);
    motorlar(yon * (hiz - duzelt), yon * (hiz + duzelt));
    delay(5);
  }
  motorlar(0, 0);
  delay(250);
}`,
  donDerece: `// Enkoderle ölçerek yerinde dön (+ sağa, − sola). Tekerlek açıklığı 13 cm.
void donDerece(float derece) {
  int yon = derece < 0 ? -1 : 1;
  float yay = 3.1416 * 13.0 * abs(derece) / 360.0;   // her tekerleğin gideceği yol
  solTik = 0; sagTik = 0;
  while ((solYol() + sagYol()) / 2 < yay - 0.7) {
    motorlar(yon * 40, -yon * 40);
    delay(2);
  }
  motorlar(0, 0);
  delay(250);
}`,
};

/**
 * @param prog blok programı
 * @param profile robotProfile() çıktısı (drone'da gerekmez)
 * @returns {{ code: string, lines: {id: number, from: number, to: number}[], warn: string[], order: object[] }}
 *   order[id] = blok nesnesi; lines[].id bu dizideki sıradır (C satırı ↔ blok eşlemesi)
 */
export function generate(prog, profile = null) {
  const target = prog.target;
  const defs = BLOCKS[target];
  const used = new Set();
  const outs = new Set();
  const order = [];
  const warn = [];
  const need = { sonar: new Set(), line: new Set(), ldr: new Set(), bumper: new Set(), button: false, buzzer: false, serial: false };
  let depth = 0;
  const P = profile || {};
  const pin = (v, k) => {
    if (v == null) {
      if (!warn.includes(k)) warn.push(k);
      return '0';
    }
    return v;
  };
  const varNames = new Map((prog.vars || []).map((v) => [v, ident(v)]));
  const fnNames = new Map((prog.fns || []).map((f, i) => [f.name, ident(f.name, `blok${i + 1}`)]));

  const expr = (v, want) => {
    if (v == null || v === '') return want === 'bool' ? 'false' : '0';
    if (typeof v === 'object') {
      const d = defs[v.t];
      if (!d) return want === 'bool' ? 'false' : '0';
      if (!usable(d, profile)) miss(d);
      return d.c(g, v.a || {});
    }
    return want === 'bool' ? (v ? 'true' : 'false') : lit(v);
  };
  const miss = (d) => {
    const m = `“${d.label.replace(/\{\w+\}/g, '…')}” bloğu için gereken parça devrede yok.`;
    if (!warn.includes(m)) warn.push(m);
  };
  const SIDE = (y) => (y === 'sag' ? 'SAG' : 'SOL');
  const g = {
    wait: target === 'drone' ? 'bekle' : 'delay',
    poll: target === 'drone' ? 50 : 10,
    // ikinci değişken verilirse ifade başka bir işlemin içindedir: parantez korunur
    num: (v, inner) => (inner ? expr(v, 'num') : bare(expr(v, 'num'))),
    bool: (v, inner) => (inner ? expr(v, 'bool') : bare(expr(v, 'bool'))),
    div: (v) => (typeof v === 'object' && v ? `(float)${expr(v, 'num')}` : lit(v).includes('.') ? lit(v) : `${lit(v)}.0`),
    neg: (v) => {
      if (typeof v === 'object' && v) return `-(${bare(expr(v, 'num'))})`;
      const x = lit(v);
      return x.startsWith('-') ? x.slice(1) : x === '0' ? '0' : `-${x}`;
    },
    ms: (v) => (typeof v === 'object' && v ? `(${bare(expr(v, 'num'))}) * 1000` : String(Math.max(0, Math.round(Number(lit(v)) * 1000)))),
    str: (s) => `"${String(s ?? '').replace(/[\\"]/g, '\\$&').replace(/\n/g, ' ')}"`,
    v: (name) => {
      if (!varNames.has(name)) varNames.set(name, ident(name));
      return varNames.get(name);
    },
    fn: (name) => fnNames.get(name) || (warn.push(`“${name || '?'}” adlı blok tanımlı değil.`), 'delay(0);//'),
    idx: () => ['i', 'j', 'k', 'm', 'n', 'p', 'q'][Math.min(6, depth)],
    use: (k) => {
      if (k === 'ileriCm' || k === 'donDerece') (used.add('motorlar'), used.add('enkoder'));
      used.add(k);
    },
    motor: () => (used.add('motorlar'), 'motorlar'),
    serial: () => (need.serial = true),
    out: (p) => outs.add(p),
    sonar: (y) => {
      used.add('mesafe');
      const s = (P.sonars || []).find((x) => x.dir === y) || (P.sonars || [])[0];
      if (!s) return '400';
      const K = { on: 'ON', sag: 'SAG', sol: 'SOL' }[s.dir];
      need.sonar.add(s);
      return `mesafe(TRIG_${K}, ECHO_${K})`;
    },
    line: (y) => (need.line.add(y), `digitalRead(CIZGI_${SIDE(y)})`),
    ldr: (y) => (need.ldr.add(y), `analogRead(ISIK_${SIDE(y)})`),
    bumper: (y) => (need.bumper.add(y), `digitalRead(TAMPON_${SIDE(y)}) == LOW`),
    button: () => ((need.button = true), 'digitalRead(DUGME) == LOW'),
    buzzer: () => ((need.buzzer = true), 'BUZZER'),
  };

  // satırlar: { s: metin, id: blok sırası }
  const stmts = (list, ind) => {
    const rows = [];
    for (const b of list || []) {
      const d = defs[b.t];
      if (!d || d.kind === 'num' || d.kind === 'bool') continue;
      const id = order.push(b) - 1;
      if (!usable(d, profile)) {
        miss(d);
        rows.push({ s: `${ind}// (devrede parça yok) ${d.label.replace(/\{(\w+)\}/g, '…')}`, id });
        continue;
      }
      const M1 = '\u0001';
      const M2 = '\u0002';
      const has = (L) => (L || []).length;
      const lines = d.c(g, b.a || {}, [M1], [M2]);
      depth++;
      for (const s of lines) {
        if (s === M1) rows.push(...(has(b.b) ? stmts(b.b, `${ind}  `) : []));
        else if (s === M2) rows.push(...(has(b.e) ? stmts(b.e, `${ind}  `) : []));
        else rows.push({ s: ind + s, id });
      }
      depth--;
    }
    return rows;
  };
  const start = stmts(prog.start, '  ');
  const loop = stmts(prog.loop, '  ');
  const fns = (prog.fns || []).map((f) => ({ name: fnNames.get(f.name), title: f.name, rows: stmts(f.body, '  ') }));

  const out = [];
  const put = (s, id = null) => out.push({ s, id });
  const block = (txt) => txt.split('\n').forEach((s) => put(s));
  if (target === 'drone') {
    put('// Bloklardan üretilen görev kodu. Koordinatlar metre: X doğu, Y kuzey.');
  } else {
    put('// Bloklardan üretilen robot programı');
    if (used.has('servo')) (put('#include <Servo.h>'), put('Servo servo;'));
    if (used.has('motorlar')) {
      const L = P.left || {};
      const R = P.right || {};
      const why = 'Motorlar L298N üzerinden karta bağlı değil.';
      put(`const int SOL_HIZ = ${pin(L.en, why)}, SOL_ILERI = ${pin(L.fwd, why)}, SOL_GERI = ${pin(L.back, why)};`);
      put(`const int SAG_HIZ = ${pin(R.en, why)}, SAG_ILERI = ${pin(R.fwd, why)}, SAG_GERI = ${pin(R.back, why)};`);
    }
    for (const s of need.sonar) {
      const K = { on: 'ON', sag: 'SAG', sol: 'SOL' }[s.dir];
      put(`const int TRIG_${K} = ${s.trig}, ECHO_${K} = ${s.echo};`);
    }
    if (need.line.size) put(`const int CIZGI_SOL = ${pin(P.lines?.[0], 'Çizgi sensörü yok.')}, CIZGI_SAG = ${pin(P.lines?.[P.lines.length - 1], 'Çizgi sensörü yok.')};   // siyahta HIGH`);
    if (used.has('cizgiKonumu')) put(`const int DIZI[] = {${(P.array || ['A0', 'A1', 'A2', 'A3', 'A4']).join(', ')}};   // soldan sağa beş sensör`);
    if (used.has('enkoder')) put(`const int ENK_SOL = ${pin(P.encoders?.[0], 'Enkoder yok.')}, ENK_SAG = ${pin(P.encoders?.[1], 'Enkoder yok.')};`);
    if (need.ldr.size) put(`const int ISIK_SOL = ${pin(P.ldrs?.[0], 'LDR yok.')}, ISIK_SAG = ${pin(P.ldrs?.[1], 'LDR yok.')};`);
    if (need.bumper.size) put(`const int TAMPON_SOL = ${pin(P.bumpers?.[0], 'Tampon yok.')}, TAMPON_SAG = ${pin(P.bumpers?.[1] ?? P.bumpers?.[0], 'Tampon yok.')};   // basılınca LOW`);
    if (need.button) put(`const int DUGME = ${pin(P.buttons?.[0], 'Düğme yok.')};   // basılınca LOW`);
    if (need.buzzer) put(`const int BUZZER = ${pin(P.buzzer, 'Buzzer yok.')};`);
  }
  const vars = [...varNames.values()];
  if (vars.length) (put(''), put(`float ${vars.map((v) => `${v} = 0`).join(', ')};`));
  for (const k of ['motorlar', 'mesafe', 'cizgiKonumu', 'enkoder', 'ileriCm', 'donDerece']) if (used.has(k) && target === 'robot') (put(''), block(HELP[k]));
  for (const f of fns) {
    put('');
    put(`void ${f.name}() {${f.name !== f.title ? `   // ${f.title}` : ''}`);
    f.rows.forEach((r) => put(r.s, r.id));
    put('}');
  }
  put('');
  put('void setup() {');
  if (need.serial) put('  Serial.begin(9600);');
  if (target === 'robot') {
    if (used.has('motorlar')) {
      put('  pinMode(SOL_HIZ, OUTPUT); pinMode(SOL_ILERI, OUTPUT); pinMode(SOL_GERI, OUTPUT);');
      put('  pinMode(SAG_HIZ, OUTPUT); pinMode(SAG_ILERI, OUTPUT); pinMode(SAG_GERI, OUTPUT);');
    }
    for (const s of need.sonar) {
      const K = { on: 'ON', sag: 'SAG', sol: 'SOL' }[s.dir];
      put(`  pinMode(TRIG_${K}, OUTPUT); pinMode(ECHO_${K}, INPUT);`);
    }
    if (need.line.size) put('  pinMode(CIZGI_SOL, INPUT); pinMode(CIZGI_SAG, INPUT);');
    if (used.has('enkoder')) {
      put('  attachInterrupt(digitalPinToInterrupt(ENK_SOL), solSay, CHANGE);');
      put('  attachInterrupt(digitalPinToInterrupt(ENK_SAG), sagSay, CHANGE);');
    }
    if (need.bumper.size) put('  pinMode(TAMPON_SOL, INPUT_PULLUP); pinMode(TAMPON_SAG, INPUT_PULLUP);');
    if (need.button) put('  pinMode(DUGME, INPUT_PULLUP);');
    if (need.buzzer) put('  pinMode(BUZZER, OUTPUT);');
    if (used.has('servo')) put(`  servo.attach(${pin(P.servo, 'Servo yok.')});`);
    for (const p of outs) put(`  pinMode(${p}, OUTPUT);`);
  }
  start.forEach((r) => put(r.s, r.id));
  put('}');
  put('');
  put('void loop() {');
  loop.forEach((r) => put(r.s, r.id));
  if (target === 'drone' && !loop.length) put('  bekle(1000);');
  put('}');

  const lines = [];
  out.forEach((r, i) => {
    if (r.id == null) return;
    const last = lines[lines.length - 1];
    if (last && last.id === r.id && last.to === i) last.to = i + 1;
    else lines.push({ id: r.id, from: i + 1, to: i + 1 });
  });
  return { code: `${out.map((r) => r.s).join('\n')}\n`, lines, warn, order };
}

/** C satırına karşılık gelen blok (yoksa null). */
export function blockAtLine(res, line) {
  const m = res.lines.find((l) => line >= l.from && line <= l.to);
  return m ? res.order[m.id] : null;
}

/** Programdaki kullanılmayan/eksik yerler: boş koşul, tanımsız fonksiyon, sonsuz bekleme yok. */
export function lint(prog) {
  const out = [];
  const defs = BLOCKS[prog.target];
  walk(prog, (b) => {
    const d = defs[b.t];
    if (!d) return;
    for (const [k, s] of Object.entries(d.args)) if (s.type === 'bool' && b.a[k] == null) out.push({ b, m: 'Koşul boş: içine dokunup bir sensör ya da karşılaştırma seç.' });
    if (b.t === 'cagir' && !(prog.fns || []).some((f) => f.name === b.a.f)) out.push({ b, m: 'Çağrılan blok tanımlı değil.' });
  });
  return out;
}
