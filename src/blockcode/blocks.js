// Blok tanımları: robot (Arduino C) ve drone (görev C kodu) için.
// kind: 'stmt' deyim · 'c' gövdeli deyim · 'ce' gövdeli + değilse · 'num' sayı veren · 'bool' doğru/yanlış veren
// label'daki {ad} yerlerine girişler gelir. en: İngilizce etiket. needs(profil): devrede gerekli parça var mı?
// c(g, a, b): bloğun C karşılığı (deyimde satır dizisi, değerde ifade metni)

export const CATS = {
  hareket: { name: 'Hareket', en: 'Motion', color: '#2563eb' },
  ucus: { name: 'Uçuş', en: 'Flight', color: '#2563eb' },
  denetim: { name: 'Denetim', en: 'Control', color: '#b45309' },
  sensor: { name: 'Sensör', en: 'Sensing', color: '#0f766e' },
  islem: { name: 'İşlem', en: 'Operators', color: '#15803d' },
  degisken: { name: 'Değişken', en: 'Variables', color: '#a21caf' },
  cikis: { name: 'Çıkış', en: 'Output', color: '#7c3aed' },
  bloklarim: { name: 'Bloklarım', en: 'My blocks', color: '#475569' },
};

const n = (def, o = {}) => ({ type: 'num', def, ...o });
const pct = (def) => n(def, { min: -100, max: 100, step: 5 });
const YON = { type: 'opt', def: 'on', opts: [['on', 'ön', 'front'], ['sag', 'sağ', 'right'], ['sol', 'sol', 'left']] };
const TARAF = { type: 'opt', def: 'sol', opts: [['sol', 'sol', 'left'], ['sag', 'sağ', 'right']] };
const KARS = { type: 'opt', def: '<', opts: [['<', '<'], ['>', '>'], ['<=', '≤'], ['>=', '≥'], ['==', '='], ['!=', '≠']] };
const ARIT = { type: 'opt', def: '+', opts: [['+', '+'], ['-', '−'], ['*', '×'], ['/', '÷']] };
const VE = { type: 'opt', def: '&&', opts: [['&&', 've', 'and'], ['||', 'veya', 'or']] };
const DURUM = { type: 'opt', def: '1', opts: [['1', 'yak', 'on'], ['0', 'söndür', 'off']] };

const drive = (p) => !!(p?.left && p?.right);
const enc = (p) => drive(p) && p.encoders.length === 2;
const son = (p) => !!p?.sonars?.length;

/** Her iki hedefte de geçen bloklar */
const COMMON = {
  bekle: { cat: 'denetim', kind: 'stmt', label: '{s} saniye bekle', en: 'wait {s} seconds', args: { s: n(1, { min: 0, step: 0.1 }) }, c: (g, a) => [`${g.wait}(${g.ms(a.s)});`] },
  tekrar: { cat: 'denetim', kind: 'c', label: '{n} kez tekrarla', en: 'repeat {n} times', args: { n: n(4, { min: 0, step: 1 }) }, c: (g, a, b) => { const i = g.idx(); return [`for (int ${i} = 0; ${i} < ${g.num(a.n)}; ${i}++) {`, ...b, '}']; } },
  eger: { cat: 'denetim', kind: 'c', label: 'eğer {k} ise', en: 'if {k} then', args: { k: { type: 'bool' } }, c: (g, a, b) => [`if (${g.bool(a.k)}) {`, ...b, '}'] },
  egerdegil: { cat: 'denetim', kind: 'ce', label: 'eğer {k} ise', en: 'if {k} then', els: 'değilse', elsEn: 'else', args: { k: { type: 'bool' } }, c: (g, a, b, e) => [`if (${g.bool(a.k)}) {`, ...b, '} else {', ...e, '}'] },
  surece: { cat: 'denetim', kind: 'c', label: '{k} olduğu sürece tekrarla', en: 'repeat while {k}', args: { k: { type: 'bool' } }, c: (g, a, b) => [`while (${g.bool(a.k)}) {`, ...b, '}'] },
  olana: { cat: 'denetim', kind: 'stmt', label: '{k} olana kadar bekle', en: 'wait until {k}', args: { k: { type: 'bool' } }, c: (g, a) => [`while (!(${g.bool(a.k)})) ${g.wait}(${g.poll});`] },
  cik: { cat: 'denetim', kind: 'stmt', label: 'döngüden çık', en: 'break out of loop', args: {}, c: () => ['break;'] },

  karsilastir: { cat: 'islem', kind: 'bool', label: '{a} {op} {b}', en: '{a} {op} {b}', args: { a: n(10), op: KARS, b: n(50) }, c: (g, a) => `${g.num(a.a, 1)} ${a.op} ${g.num(a.b, 1)}` },
  mantik: { cat: 'islem', kind: 'bool', label: '{a} {op} {b}', en: '{a} {op} {b}', args: { a: { type: 'bool' }, op: VE, b: { type: 'bool' } }, c: (g, a) => `(${g.bool(a.a)}) ${a.op} (${g.bool(a.b)})` },
  degil: { cat: 'islem', kind: 'bool', label: '{a} değil', en: 'not {a}', args: { a: { type: 'bool' } }, c: (g, a) => `!(${g.bool(a.a)})` },
  hesap: { cat: 'islem', kind: 'num', label: '{a} {op} {b}', en: '{a} {op} {b}', args: { a: n(10), op: ARIT, b: n(5) }, c: (g, a) => (a.op === '/' ? `(${g.num(a.a, 1)} / ${g.div(a.b)})` : `(${g.num(a.a, 1)} ${a.op} ${g.num(a.b, 1)})`) },
  mutlak: { cat: 'islem', kind: 'num', label: '{a} sayısının mutlak değeri', en: 'absolute of {a}', args: { a: n(-5) }, c: (g, a) => `abs(${g.num(a.a)})` },
  sinirla: { cat: 'islem', kind: 'num', label: '{x} sayısını {a} ile {b} arasında tut', en: 'constrain {x} between {a} and {b}', args: { x: n(120), a: n(-100), b: n(100) }, c: (g, a) => `constrain(${g.num(a.x)}, ${g.num(a.a)}, ${g.num(a.b)})` },
  rastgele: { cat: 'islem', kind: 'num', label: '{a} ile {b} arasında rastgele', en: 'random from {a} to {b}', args: { a: n(1), b: n(10) }, c: (g, a) => `random(${g.num(a.a)}, ${g.num(a.b, 1)} + 1)` },

  ata: { cat: 'degisken', kind: 'stmt', label: '{v} = {x} yap', en: 'set {v} to {x}', args: { v: { type: 'var' }, x: n(0) }, c: (g, a) => [`${g.v(a.v)} = ${g.num(a.x)};`] },
  artir: { cat: 'degisken', kind: 'stmt', label: '{v} değerini {x} artır', en: 'change {v} by {x}', args: { v: { type: 'var' }, x: n(1) }, c: (g, a) => [`${g.v(a.v)} += ${g.num(a.x)};`] },
  deger: { cat: 'degisken', kind: 'num', label: '{v}', en: '{v}', args: { v: { type: 'var' } }, c: (g, a) => g.v(a.v) },

  yaz: { cat: 'cikis', kind: 'stmt', label: 'seri ekrana yaz {m} {x}', en: 'print {m} {x}', args: { m: { type: 'text', def: 'Mesafe:' }, x: n(0) }, c: (g, a) => (g.serial(), a.m ? [`Serial.print(${g.str(`${a.m} `)}); Serial.println(${g.num(a.x)});`] : [`Serial.println(${g.num(a.x)});`]) },
  metin: { cat: 'cikis', kind: 'stmt', label: 'seri ekrana yaz {m}', en: 'print text {m}', args: { m: { type: 'text', def: 'Merhaba' } }, c: (g, a) => (g.serial(), [`Serial.println(${g.str(a.m)});`]) },

  cagir: { cat: 'bloklarim', kind: 'stmt', label: '{f}', en: '{f}', args: { f: { type: 'fn' } }, c: (g, a) => [`${g.fn(a.f)}();`] },
};

export const ROBOT_BLOCKS = {
  ileri: { cat: 'hareket', kind: 'stmt', needs: drive, label: 'ileri git, hız %{v}', en: 'move forward, speed {v}%', args: { v: pct(60) }, c: (g, a) => [`${g.motor()}(${g.num(a.v)}, ${g.num(a.v)});   // ileri`] },
  geri: { cat: 'hareket', kind: 'stmt', needs: drive, label: 'geri git, hız %{v}', en: 'move back, speed {v}%', args: { v: pct(60) }, c: (g, a) => [`${g.motor()}(${g.neg(a.v)}, ${g.neg(a.v)});   // geri`] },
  sola: { cat: 'hareket', kind: 'stmt', needs: drive, label: 'yerinde sola dön, hız %{v}', en: 'spin left, speed {v}%', args: { v: pct(50) }, c: (g, a) => [`${g.motor()}(${g.neg(a.v)}, ${g.num(a.v)});   // yerinde sola`] },
  saga: { cat: 'hareket', kind: 'stmt', needs: drive, label: 'yerinde sağa dön, hız %{v}', en: 'spin right, speed {v}%', args: { v: pct(50) }, c: (g, a) => [`${g.motor()}(${g.num(a.v)}, ${g.neg(a.v)});   // yerinde sağa`] },
  motorlar: { cat: 'hareket', kind: 'stmt', needs: drive, label: 'motorlar: sol %{l}, sağ %{r}', en: 'motors: left {l}%, right {r}%', args: { l: pct(60), r: pct(40) }, c: (g, a) => [`${g.motor()}(${g.num(a.l)}, ${g.num(a.r)});`] },
  dur: { cat: 'hareket', kind: 'stmt', needs: drive, label: 'dur', en: 'stop', args: {}, c: (g) => [`${g.motor()}(0, 0);   // dur`] },
  ilericm: { cat: 'hareket', kind: 'stmt', needs: enc, label: '{d} cm ileri git', en: 'go forward {d} cm', args: { d: n(30, { step: 5 }) }, c: (g, a) => (g.use('ileriCm'), [`ileriCm(${g.num(a.d)});`]) },
  donderece: { cat: 'hareket', kind: 'stmt', needs: enc, label: '{d}° {y} dön', en: 'turn {d}° to the {y}', args: { d: n(90, { step: 15 }), y: { type: 'opt', def: 'sag', opts: [['sag', 'sağa', 'right'], ['sol', 'sola', 'left']] } }, c: (g, a) => (g.use('donDerece'), [`donDerece(${a.y === 'sol' ? g.neg(a.d) : g.num(a.d)});`]) },
  servo: { cat: 'hareket', kind: 'stmt', needs: (p) => !!p?.servo, label: 'servoyu {d}° yap', en: 'set servo to {d}°', args: { d: n(90, { min: 0, max: 180, step: 5 }) }, c: (g, a) => (g.use('servo'), [`servo.write(${g.num(a.d)});`]) },

  mesafe: { cat: 'sensor', kind: 'num', needs: son, label: '{y} mesafe (cm)', en: '{y} distance (cm)', args: { y: YON }, c: (g, a) => g.sonar(a.y) },
  cizgi: { cat: 'sensor', kind: 'bool', needs: (p) => p?.lines?.length >= 2, label: '{y} çizgi sensörü siyah görüyor', en: '{y} line sensor sees black', args: { y: TARAF }, c: (g, a) => g.line(a.y) },
  konum: { cat: 'sensor', kind: 'num', needs: (p) => !!p?.array, label: 'çizginin konumu (−2000…2000)', en: 'line position (−2000…2000)', args: {}, c: (g) => (g.use('cizgiKonumu'), 'cizgiKonumu()') },
  isik: { cat: 'sensor', kind: 'num', needs: (p) => p?.ldrs?.length >= 2, label: '{y} ışık (0–1023)', en: '{y} light (0–1023)', args: { y: TARAF }, c: (g, a) => g.ldr(a.y) },
  tampon: { cat: 'sensor', kind: 'bool', needs: (p) => p?.bumpers?.length >= 1, label: '{y} tampon çarptı', en: '{y} bumper pressed', args: { y: TARAF }, c: (g, a) => g.bumper(a.y) },
  dugme: { cat: 'sensor', kind: 'bool', needs: (p) => p?.buttons?.length >= 1, label: 'düğme basılı', en: 'button pressed', args: {}, c: (g) => g.button() },
  yol: { cat: 'sensor', kind: 'num', needs: enc, label: '{y} tekerleğin yolu (cm)', en: '{y} wheel travel (cm)', args: { y: TARAF }, c: (g, a) => (g.use('enkoder'), a.y === 'sag' ? 'sagYol()' : 'solYol()') },
  yolsifirla: { cat: 'sensor', kind: 'stmt', needs: enc, label: 'tekerlek yolunu sıfırla', en: 'reset wheel travel', args: {}, c: (g) => (g.use('enkoder'), ['solTik = 0; sagTik = 0;']) },
  sure: { cat: 'sensor', kind: 'num', label: 'geçen süre (s)', en: 'elapsed time (s)', args: {}, c: () => '(millis() / 1000.0)' },

  led: { cat: 'cikis', kind: 'stmt', label: 'kart LED’ini {d}', en: 'turn board LED {d}', args: { d: DURUM }, c: (g, a) => (g.out('LED_BUILTIN'), [`digitalWrite(LED_BUILTIN, ${a.d === '1' ? 'HIGH' : 'LOW'});`]) },
  bip: { cat: 'cikis', kind: 'stmt', needs: (p) => !!p?.buzzer, label: '{f} Hz ses çal, {s} saniye', en: 'play {f} Hz for {s} seconds', args: { f: n(880, { min: 31, step: 10 }), s: n(0.2, { min: 0, step: 0.1 }) }, c: (g, a) => [`tone(${g.buzzer()}, ${g.num(a.f)}, ${g.ms(a.s)});`] },
  ...COMMON,
};

export const DRONE_BLOCKS = {
  kalkis: { cat: 'ucus', kind: 'stmt', label: '{h} m yükseğe kalk', en: 'take off to {h} m', args: { h: n(3, { min: 0.5, max: 60, step: 0.5 }) }, c: (g, a) => [`kalkis(${g.num(a.h)});`] },
  git: { cat: 'ucus', kind: 'stmt', label: 'git: doğu {x} m, kuzey {y} m, yükseklik {h} m', en: 'go to: east {x} m, north {y} m, height {h} m', args: { x: n(5), y: n(0), h: n(3, { min: 0.3, step: 0.5 }) }, c: (g, a) => [`git(${g.num(a.x)}, ${g.num(a.y)}, ${g.num(a.h)});`] },
  ileri: { cat: 'ucus', kind: 'stmt', label: 'burun yönünde {m} m ilerle', en: 'fly {m} m forward', args: { m: n(5) }, c: (g, a) => [`ileri(${g.num(a.m)});`] },
  don: { cat: 'ucus', kind: 'stmt', label: '{d}° {y} dön', en: 'turn {d}° to the {y}', args: { d: n(90, { step: 15 }), y: { type: 'opt', def: 'sag', opts: [['sag', 'sağa', 'right'], ['sol', 'sola', 'left']] } }, c: (g, a) => [`don(${a.y === 'sol' ? g.neg(a.d) : g.num(a.d)});`] },
  bak: { cat: 'ucus', kind: 'stmt', label: 'burnu şu noktaya çevir: doğu {x} m, kuzey {y} m', en: 'face the point: east {x} m, north {y} m', args: { x: n(5), y: n(5) }, c: (g, a) => [`bak(${g.num(a.x)}, ${g.num(a.y)});`] },
  hiz: { cat: 'ucus', kind: 'stmt', label: 'uçuş hızı {v} m/s', en: 'flight speed {v} m/s', args: { v: n(3, { min: 0.5, max: 15, step: 0.5 }) }, c: (g, a) => [`hizAyarla(${g.num(a.v)});`] },
  hizver: { cat: 'ucus', kind: 'stmt', label: 'hız ver: ileri {i}, sağa {s}, yukarı {u} m/s, dönüş {w}°/s', en: 'set velocity: forward {i}, right {s}, up {u} m/s, turn {w}°/s', args: { i: n(1, { step: 0.5 }), s: n(0, { step: 0.5 }), u: n(0, { step: 0.5 }), w: n(0, { step: 5 }) }, c: (g, a) => [`hizVer(${g.num(a.i)}, ${g.num(a.s)}, ${g.num(a.u)}, ${g.num(a.w)});`] },
  in: { cat: 'ucus', kind: 'stmt', label: 'olduğun yere in', en: 'land here', args: {}, c: () => ['in();'] },
  evedon: { cat: 'ucus', kind: 'stmt', label: 'eve dön ve in', en: 'return home and land', args: {}, c: () => ['eveDon();'] },

  irtifa: { cat: 'sensor', kind: 'num', label: 'yükseklik (m)', en: 'height (m)', args: {}, c: () => 'irtifa()' },
  konumx: { cat: 'sensor', kind: 'num', label: 'doğu konumu (m)', en: 'east position (m)', args: {}, c: () => 'konumX()' },
  konumy: { cat: 'sensor', kind: 'num', label: 'kuzey konumu (m)', en: 'north position (m)', args: {}, c: () => 'konumY()' },
  pil: { cat: 'sensor', kind: 'num', label: 'pil (%)', en: 'battery (%)', args: {}, c: () => 'pil()' },
  onmesafe: { cat: 'sensor', kind: 'num', needs: (p) => p?.tof !== false, label: 'öndeki engele uzaklık (m)', en: 'distance to obstacle ahead (m)', args: {}, c: () => 'onMesafe()' },
  yonmesafe: { cat: 'sensor', kind: 'num', needs: (p) => p?.tof !== false, label: '{d}° {y} yandaki uzaklık (m)', en: 'distance {d}° to the {y} (m)', args: { d: n(90, { min: 0, max: 180, step: 5 }), y: { type: 'opt', def: 'sag', opts: [['sag', 'sağ', 'right'], ['sol', 'sol', 'left']] } }, c: (g, a) => `mesafeYon(${a.y === 'sol' ? g.neg(a.d) : g.num(a.d)})` },
  altmesafe: { cat: 'sensor', kind: 'num', needs: (p) => p?.lidar !== false, label: 'alttaki yüzeye uzaklık (m)', en: 'distance to surface below (m)', args: {}, c: () => 'mesafe()' },
  isi: { cat: 'sensor', kind: 'bool', needs: (p) => p?.search !== false, label: 'altta ısı kaynağı var', en: 'heat source below', args: {}, c: () => 'isiVar()' },
  isaretgor: { cat: 'sensor', kind: 'bool', needs: (p) => p?.deck !== false, label: 'iniş işareti görünüyor', en: 'landing marker visible', args: {}, c: () => 'isaretGor()' },
  sure: { cat: 'sensor', kind: 'num', label: 'geçen süre (s)', en: 'elapsed time (s)', args: {}, c: () => '(millis() / 1000.0)' },

  durakx: { cat: 'sensor', kind: 'num', needs: (p) => p?.stops !== false, label: '{i}. durağın doğusu (m)', en: 'east of stop {i} (m)', args: { i: n(0, { min: 0, max: 20 }) }, c: (g, a) => `durakX(${g.num(a.i)})` },
  duraky: { cat: 'sensor', kind: 'num', needs: (p) => p?.stops !== false, label: '{i}. durağın kuzeyi (m)', en: 'north of stop {i} (m)', args: { i: n(0, { min: 0, max: 20 }) }, c: (g, a) => `durakY(${g.num(a.i)})` },
  rotoraci: { cat: 'sensor', kind: 'num', needs: (p) => p?.turbine !== false, label: 'türbin kanadının açısı (°)', en: 'turbine blade angle (°)', args: {}, c: () => 'rotorAci()' },

  pompa: { cat: 'cikis', kind: 'stmt', needs: (p) => p?.spray !== false, label: 'ilaç pompasını {d}', en: 'turn the spray pump {d}', args: { d: DURUM }, c: (g, a) => [`pompa(${a.d === '1' ? 1 : 0});`] },
  isikrgb: { cat: 'cikis', kind: 'stmt', needs: (p) => p?.led !== false, label: 'ışık rengi: kırmızı {r}, yeşil {g}, mavi {b}', en: 'light colour: red {r}, green {g}, blue {b}', args: { r: n(255, { min: 0, max: 255, step: 5 }), g: n(0, { min: 0, max: 255, step: 5 }), b: n(80, { min: 0, max: 255, step: 5 }) }, c: (g, a) => [`isik(${g.num(a.r)}, ${g.num(a.g)}, ${g.num(a.b)});`] },
  teslim: { cat: 'cikis', kind: 'stmt', needs: (p) => p?.stops !== false, label: 'bu durağa paketi bırak', en: 'drop the parcel at this stop', args: {}, c: () => ['teslimEt();'] },
  foto: { cat: 'cikis', kind: 'stmt', label: 'fotoğraf çek', en: 'take a photo', args: {}, c: () => ['fotografCek();'] },
  birak: { cat: 'cikis', kind: 'stmt', label: 'yükü bırak', en: 'release the payload', args: {}, c: () => ['yukBirak();'] },
  isaretle: { cat: 'cikis', kind: 'stmt', label: 'bu noktayı işaretle', en: 'mark this spot', args: {}, c: () => ['isaretle();'] },
  ...COMMON,
};

export const BLOCKS = { robot: ROBOT_BLOCKS, drone: DRONE_BLOCKS };

/** Hedefin paletinde kategori sırası */
export const CAT_ORDER = {
  robot: ['hareket', 'denetim', 'sensor', 'islem', 'degisken', 'cikis', 'bloklarim'],
  drone: ['ucus', 'denetim', 'sensor', 'islem', 'degisken', 'cikis', 'bloklarim'],
};

/** Blok bu donanımda kullanılabilir mi? */
export const usable = (def, profile) => !def.needs || !!def.needs(profile);

/** Yeni blok örneği: girişler varsayılan değerleriyle dolar. */
export function make(target, t, over = {}) {
  const def = BLOCKS[target][t];
  if (!def) throw new Error(`Bilinmeyen blok: ${t}`);
  const a = {};
  for (const [k, s] of Object.entries(def.args)) a[k] = over[k] ?? (s.type === 'bool' ? null : s.type === 'var' ? 'x' : s.type === 'fn' ? '' : s.def ?? 0);
  const b = { t, a };
  if (def.kind === 'c' || def.kind === 'ce') b.b = over.b || [];
  if (def.kind === 'ce') b.e = over.e || [];
  return b;
}

export const emptyProgram = (target) => ({ v: 1, target, vars: [], fns: [], start: [], loop: [] });

/** Ağaçtaki her bloğu gez: fn(blok, liste, sıra) */
export function walk(prog, fn) {
  const val = (v, own) => {
    if (v && typeof v === 'object' && v.t) {
      fn(v, null, -1, own);
      for (const x of Object.values(v.a || {})) val(x, v);
    }
  };
  const list = (L) => {
    (L || []).forEach((b, i) => {
      fn(b, L, i, null);
      for (const x of Object.values(b.a || {})) val(x, b);
      if (b.b) list(b.b);
      if (b.e) list(b.e);
    });
  };
  list(prog.start);
  list(prog.loop);
  for (const f of prog.fns || []) list(f.body);
}

/** Programdaki blok sayısı (deyimler). */
export function countBlocks(prog) {
  let k = 0;
  walk(prog, (b, L) => L && k++);
  return k;
}

/** Dosyadan ya da depodan gelen programı süz: bilinmeyen blok, giriş ve seçenekler atılır. Geçersizse null. */
export function cleanProgram(p, target) {
  if (!p || typeof p !== 'object' || p.target !== target) return null;
  const defs = BLOCKS[target];
  const name = (x) => String(x ?? '').replace(/[\u0000-\u001f]/g, '').slice(0, 40);
  const val = (v, s, deep) => {
    if (s.type === 'opt') return s.opts.some((o) => o[0] === v) ? v : s.def;
    if (s.type === 'text' || s.type === 'var' || s.type === 'fn') return name(v);
    if (v && typeof v === 'object') {
      const d = Object.hasOwn(defs, v.t) ? defs[v.t] : null;
      if (d && deep < 12 && d.kind === (s.type === 'bool' ? 'bool' : 'num')) return one(v, d, deep + 1);
    }
    if (s.type === 'bool') return null;
    return Number.isFinite(Number(v)) && typeof v !== 'object' ? Number(v) : s.def ?? 0;
  };
  const one = (b, d, deep) => {
    const a = {};
    for (const [k, s] of Object.entries(d.args)) a[k] = val(b.a?.[k], s, deep);
    const out = { t: b.t, a };
    if (d.kind === 'c' || d.kind === 'ce') out.b = list(b.b, deep + 1);
    if (d.kind === 'ce') out.e = list(b.e, deep + 1);
    return out;
  };
  const list = (L, deep = 0) => {
    if (!Array.isArray(L) || deep > 16) return [];
    return L.slice(0, 400).map((b) => {
      const d = b && Object.hasOwn(defs, b.t) ? defs[b.t] : null;
      return d && d.kind !== 'num' && d.kind !== 'bool' ? one(b, d, deep) : null;
    }).filter(Boolean);
  };
  return {
    v: 1,
    target,
    vars: [...new Set((Array.isArray(p.vars) ? p.vars : []).map(name).filter(Boolean))].slice(0, 40),
    fns: (Array.isArray(p.fns) ? p.fns : []).slice(0, 20).filter((f) => f && name(f.name)).map((f) => ({ name: name(f.name), body: list(f.body) })),
    start: list(p.start),
    loop: list(p.loop),
  };
}
