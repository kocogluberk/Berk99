// El Kitabı canlı şemaları: her sahnenin telleri geçerli uçlara bağlı, denenecekler yapılabiliyor, arızalar belirti veriyor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIVE } from '../src/handbook/live-list.js';
import { SCENES } from '../src/handbook/live/scenes.js';
import { LiveSim } from '../src/handbook/live/engine.js';
import { PARTS } from '../src/handbook/live/parts.js';
import { sceneSVG, wirePoints } from '../src/handbook/live/draw.js';

test('canlı şema listesi ile sahneler eşleşir', () => {
  assert.deepEqual(SCENES.map((s) => s.id).sort(), LIVE.map((s) => s.id).sort());
});

// Sahnenin dışarıdan görülen hâli: lambalar, motorlar, röleler, sigortalar
const signature = (s) =>
  s.scene.parts
    .map((p) => {
      const st = s.s[p.id];
      if (p.type === 'lamp') return s.U(`${p.id}.L`, `${p.id}.N`) > 160 && !st.burnt ? 1 : 0;
      if (p.type === 'avize') return ['1', '2'].map((g) => (s.U(`${p.id}.L${g}`, `${p.id}.N`) > 160 && !st[`b${g}`] ? 1 : 0)).join('');
      if (p.type === 'motor3') return Math.round(st.n * 3);
      if (p.type === 'tube') return Math.round(st.pos * 5);
      if (p.type === 'pump') return st.run ? 1 : 0;
      if (p.type === 'mcb') return st.on ? 1 : 0;
      if (p.type === 'coil') return s.dev[p.dev].on ? 1 : 0;
      return '';
    })
    .join('|');

for (const sc of SCENES) {
  test(`canlı şema: ${sc.id}`, () => {
    const terms = new Set(sc.parts.flatMap((p) => Object.keys(PARTS[p.type].terms(p)).map((k) => `${p.id}.${k}`)));
    assert.equal(new Set(sc.parts.map((p) => p.id)).size, sc.parts.length, 'parça kimlikleri benzersiz');
    assert.equal(new Set(sc.wires.map((w) => w.id)).size, sc.wires.length, 'tel kimlikleri benzersiz');
    for (const w of sc.wires) for (const t of [w.from, w.to]) assert.ok(terms.has(t), `${w.id}: uç yok ${t}`);
    const s = new LiveSim(sc);
    assert.ok(s.x, 'çözüldü');
    const svg = sceneSVG(s);
    assert.ok(!/NaN|undefined|Infinity/.test(svg), 'çizim geçerli');
    for (const w of sc.wires) for (const [x, y] of wirePoints(sc, w)) assert.ok(x >= 0 && y >= 0 && x <= sc.w && y <= sc.h, `${w.id}: çizim alanı dışında (${x}, ${y})`);
    for (const [i, t] of sc.tasks.entries()) assert.ok(!t.ok(s), `${i + 1}. deneme daha başlamadan tamam görünüyor`);
    for (const [i, t] of sc.tasks.entries()) {
      t.do(s);
      sc.watch?.(s);
      assert.ok(t.ok(s), `${i + 1}. deneme: ${t.text}\n${s.log.map((l) => l.msg).join('\n')}`);
    }
    for (const f of sc.faults || []) {
      const q = new LiveSim(sc);
      q.setFault(f.id);
      q.solve();
      q.settle();
      assert.ok(q.x, `${f.id}: çözüldü`);
      assert.ok(f.name && f.sym && f.fix, `${f.id}: metinler`);
      // aynı işlemler sağlam ve arızalı devrede farklı sonuç vermeli
      const good = new LiveSim(sc);
      const differs = signature(good) !== signature(q) || sc.tasks.some((t) => {
        t.do(good);
        t.do(q);
        return signature(good) !== signature(q);
      }) || [...sc.parts, ...sc.parts].some((p) => {
        // kalan konumlar: her anahtarı sırayla çevir
        const act = { sw1: ['toggle'], sw2: ['a', 'b'], swv: ['toggle'], swx: ['toggle'] }[p.type] || [];
        return act.some((a) => {
          good.act(p.id, a);
          q.act(p.id, a);
          return signature(good) !== signature(q);
        });
      });
      assert.ok(differs, `${f.id}: belirti görünmüyor`);
      for (const w of f.open || []) assert.ok(sc.wires.some((x) => x.id === w), `${f.id}: tel ${w}`);
    }
  });
}
