// Hata denetiminde bulunan sorunlar için regresyon testleri.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { PRESETS } from '../src/presets.js';
import { LESSONS } from '../src/lessons/index.js';

function run(board, code, frames = 20) {
  const c = new Circuit();
  const b = c.addComponent(board, { code }, { x: 0, z: 0 });
  const s = new Simulation(c);
  for (let i = 0; i < frames; i++) s.advance(1 / 60);
  const st = s.states.get(b.id);
  if (st.error) throw new Error(`${st.error.message} (satır ${st.error.line})`);
  return [...st.serial];
}
const ino = (pre, body) => `${pre}\nvoid setup(){Serial.begin(9600);${body}}\nvoid loop(){}`;

test('Serial.print: sonsuz "inf", 32 bite sığmayan ondalık sayı "ovf" yazar', () => {
  assert.deepEqual(run('uno', ino('float a = 1000000.0; float z = 0.0;', 'Serial.println(a * a); Serial.println(-a * a, 1); Serial.println(a / z); Serial.println(a, 1); Serial.println(4000000000UL);')), ['ovf', 'ovf', 'inf', '1000000.0', '4000000000']);
});

// ------------------------------------------------------------------ çözücü yakınsaması

function convergenceFailures(circuit, frames = 90) {
  const s = new Simulation(circuit);
  let bad = 0;
  for (let i = 0; i < frames; i++) {
    s.advance(1 / 60);
    if (s.result?.converged === false) bad++;
  }
  return bad;
}

test('LM358 (yarısı boşta) ve köprü doğrultucu devreleri yakınsar', () => {
  for (const name of ['Gece lambası (LDR + LM358)', 'Trafo + doğrultucu (osiloskop)']) {
    assert.equal(convergenceFailures(PRESETS.find((p) => p.name === name).build()), 0, name);
  }
  for (const id of ['l4-opamp', 'l4-transistor-anahtar', 'l5-dogrultma']) {
    assert.equal(convergenceFailures(LESSONS.find((l) => l.id === id).setup()), 0, id);
  }
});

test('kaynaksız devre "kaynak yok" olarak işaretlenir', () => {
  const s = new Simulation(LESSONS.find((l) => l.id === 'l1-direnc').setup());
  s.advance(1 / 60);
  assert.equal(s.result.noSource, true);
});

// ------------------------------------------------------------------ C yorumlayıcısı

test('C: char* ve char[] metinleri', () => {
  assert.deepEqual(run('uno', ino('const char* m = "selam";', 'Serial.println(m);')), ['selam']);
  assert.deepEqual(run('uno', ino('const char* ad[] = {"bir","iki"};', 'Serial.println(ad[1]);')), ['iki']);
  assert.deepEqual(run('uno', ino('char m[] = "selam";', 'Serial.println(m); Serial.println(m[1]); Serial.println(strlen(m));')), ['selam', 'e', '5']);
  assert.deepEqual(run('uno', ino('const char* f() { return "Ali"; }', 'Serial.println(f());')), ['Ali']);
  assert.deepEqual(run('uno', ino('char a[2][6] = {"ab", "cd"};', 'Serial.println(a[1]);')), ['cd']);
  assert.deepEqual(run('uno', ino('', "char b[8]; b[0]='h'; b[1]='i'; b[2]=0; Serial.println(b);")), ['hi']);
});

test('C: sprintf, strcpy/strcat, dtostrf, itoa, strcmp', () => {
  assert.deepEqual(run('uno', ino('char buf[24];', 'sprintf(buf, "v=%d t=%.1f %s|%03d|%-3s|", 7, 2.25, "ok", 7, "a"); Serial.println(buf);')), ['v=7 t=2.3 ok|007|a  |']);
  assert.deepEqual(run('uno', ino('char b[10];', 'strcpy(b, "yo"); strcat(b, "!"); Serial.println(b);')), ['yo!']);
  assert.deepEqual(run('uno', ino('char b[10];', 'dtostrf(3.14159, 6, 2, b); Serial.println(b); itoa(255, b, 16); Serial.println(b);')), ['  3.14', 'ff']);
  assert.deepEqual(run('uno', ino('', 'char a[] = "abc"; if (strcmp(a, "abc") == 0) Serial.println(atoi("41") + 1);')), ['42']);
  assert.deepEqual(run('uno', ino('', 'Serial.printf("%d-%s-%05.1f\\n", 5, "a", 2.5);')), ['5-a-002.5']);
});

test('C: parametreli #define ve enum; struct için anlaşılır hata', () => {
  assert.deepEqual(run('uno', ino('#define KARE(x) ((x)*(x))\n#define MAX2(a,b) ((a)>(b)?(a):(b))', 'Serial.println(KARE(3+1)); Serial.println(MAX2(4, KARE(2)+1));')), ['16', '5']);
  assert.deepEqual(
    run('uno', ino('enum Renk { KIRMIZI, YESIL = 5, MAVI };\nRenk r = MAVI;', 'Serial.println(KIRMIZI); Serial.println(r); switch (r) { case MAVI: Serial.println("mavi"); break; default: break; }')),
    ['0', '6', 'mavi'],
  );
  assert.throws(() => run('uno', ino('struct P { int x; };', '')), /struct.*desteklenmiyor/);
});

test('C: String karakterleri harf olarak basılır', () => {
  assert.deepEqual(run('uno', ino('', 'String s = "ab"; s += s[0]; Serial.println(s); char c = s[1]; Serial.println(c); Serial.println(s.charAt(1));')), ['aba', 'b', 'b']);
});

// ------------------------------------------------------------------ Python yorumlayıcısı

test('Python: sözlük metotları', () => {
  assert.deepEqual(run('rpi4', 'd = {"a": 1}\nd["b"] = 2\nprint(d.get("c", 0), d.get("a"), list(d.keys()), list(d.values()))'), ["0 1 ['a', 'b'] [1, 2]"]);
  assert.deepEqual(run('rpi4', 'd = {"a": 1, "b": 2}\nfor k, v in d.items():\n    print(k, v)\nprint(d.pop("a"), "a" in d)\nd.update({"c": 3})\nprint(len(d))'), ['a 1', 'b 2', '1 False', '2']);
});

test('Python: adımlı dilim, metin metotları, lambda, map/filter, sıralama anahtarı', () => {
  assert.deepEqual(run('rpi4', 'print([1,2,3,4,5][::-1], "abcdef"[::2], [1,2,3,4,5][1:4:2], "abc"[-1::-1])'), ["[5, 4, 3, 2, 1] ace [2, 4] cba"]);
  assert.deepEqual(run('rpi4', 'print("5".isdigit(), "a-b-c".count("-"), "7".zfill(3), "hi".center(6, "*"), "merhaba dunya".title())'), ['True 2 007 **hi** Merhaba Dunya']);
  assert.deepEqual(run('rpi4', 'f = lambda x: x * 2\nprint(list(map(f, [1, 2])), list(filter(lambda v: v > 1, [1, 2, 3])))'), ['[2, 4] [2, 3]']);
  assert.deepEqual(run('rpi4', 'l = ["ccc", "a", "bb"]\nprint(sorted(l, key=len, reverse=True))\nl.sort(key=lambda s: len(s))\nprint(l)'), ["['ccc', 'bb', 'a']", "['a', 'bb', 'ccc']"]);
  assert.deepEqual(run('rpi4', 'def carp(n):\n    return lambda x: x * n\nprint(carp(3)(5))'), ['15']);
});

// ------------------------------------------------------------------ dosyadan yükleme güvenliği

test('dosyadan gelen etiket ve özellikler temizlenir', () => {
  const c = new Circuit();
  const r = c.addComponent('resistor', {}, { x: 0, z: 0 });
  const data = c.toJSON();
  data.components[0].label = '<img src=x onerror=alert(1)>R1';
  data.components[0].props.kind = '"><script>x</script>';
  data.components[0].props.resistance = 'abc';
  const back = Circuit.fromJSON(data);
  const b = back.getComponent(r.id);
  assert.ok(!/[<>"]/.test(b.label));
  assert.ok(!/[<>"]/.test(b.props.kind));
  assert.equal(typeof b.props.resistance, 'number');
  data.components[0].id = '"><b>';
  assert.throws(() => Circuit.fromJSON(data), /geçersiz/);
});
