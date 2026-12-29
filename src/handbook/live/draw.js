// Canlı şemanın çizimi (DOM yok): teller, parçalar, ölçüm uçları. view.js canlı, PDF/baskı ise durağan kullanır.
import { PARTS } from './parts.js';
import { cx } from './cx.js';

/** Tel türü → [renk sınıfı, açıklama] */
export const KINDS = {
  L: ['w-L1', 'faz (L)'],
  SL: ['w-L2', 'anahtardan gelen faz'],
  N: ['w-N', 'nötr (N)'],
  SN: ['w-SN', 'anahtardan geçen nötr'],
  PE: ['w-PE', 'koruma (PE)'],
  K1: ['w-L3', '1. korespondan'],
  K2: ['w-K2', '2. korespondan'],
  C: ['w-ctl', 'kumanda'],
  L1: ['w-L1', 'L1'],
  L2: ['w-L2', 'L2'],
  L3: ['w-L3', 'L3'],
  any: ['w-any', 'yıldız köprüsü'],
  UP: ['w-L2', 'yukarı'],
  DN: ['w-K2', 'aşağı'],
};

/** 'parça.uç' → mutlak konum */
export function termPos(scene, name) {
  const [pid, k] = name.split('.');
  const p = scene.parts.find((x) => x.id === pid);
  const [dx, dy] = PARTS[p.type].terms(p)[k];
  return [p.x + dx, p.y + dy];
}

/** Telin köşe noktaları */
export function wirePoints(scene, w) {
  const a = termPos(scene, w.from);
  const b = termPos(scene, w.to);
  const pts = [a];
  let [x, y] = a;
  for (const m of w.path.split(/\s+/).filter(Boolean)) {
    if (m[0] === 'v') y = Number(m.slice(1));
    else x = Number(m.slice(1));
    pts.push([x, y]);
  }
  if (x !== b[0]) pts.push([(x = b[0]), y]);
  if (y !== b[1]) pts.push([x, b[1]]);
  return pts;
}
/** Köşeleri yuvarlatılmış yol */
export function pathOf(pts, r = 5) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i];
    const n = pts[i + 1];
    const [px, py] = pts[i - 1];
    const l1 = Math.hypot(x - px, y - py);
    if (!n || !l1) {
      d += ` L${x} ${y}`;
      continue;
    }
    const l2 = Math.hypot(n[0] - x, n[1] - y);
    const k = Math.min(r, l1 / 2, l2 / 2);
    if (!l2) continue;
    const f = (v) => +v.toFixed(1);
    d += ` L${f(x - ((x - px) / l1) * k)} ${f(y - ((y - py) / l1) * k)} Q${x} ${y} ${f(x + ((n[0] - x) / l2) * k)} ${f(y + ((n[1] - y) / l2) * k)}`;
  }
  return d;
}

export const partHTML = (sim, p) => PARTS[p.type].draw(p, sim.s[p.id], sim.dev[p.dev], sim);

/** Telin hâli: gerilimli mi, akım var mı */
export function wireState(sim, w) {
  const V = cx.abs(sim.V(w.from));
  const I = cx.abs(sim.wireI(w.id));
  return { V, I, hot: V > 50, flow: I > 0.03 };
}

/** Ölçülebilir uçlar: tel bağlı her uç (aynı noktadaki tekrarlar birleşir) */
export function terminals(scene) {
  const by = new Map();
  for (const w of scene.wires)
    for (const n of [w.from, w.to]) {
      const [x, y] = termPos(scene, n);
      const k = `${x},${y}`;
      const isJ = scene.parts.find((p) => p.id === n.split('.')[0]).type === 'j';
      const old = by.get(k);
      if (!old || (old.j && !isJ)) by.set(k, { n, x, y, j: isJ });
    }
  return [...by.values()];
}

/** Sahnenin tamamı. live: tıklama yolları ve ölçüm uçları da çizilir */
export function sceneSVG(sim, { live = false, title = '' } = {}) {
  const sc = sim.scene;
  const ws = sc.wires.map((w) => {
    const d = pathOf(wirePoints(sc, w));
    const c = KINDS[w.kind][0];
    return { w, d, c };
  });
  const st = ws.map(({ w }) => wireState(sim, w));
  return `<svg class="hl-svg hbf" viewBox="0 0 ${sc.w} ${sc.h}" ${live ? 'role="group"' : 'role="img"'} aria-label="${title.replace(/"/g, '&quot;')}">
<g class="hl-boxes">${sc.parts.filter((p) => p.type === 'box').map((p) => `<g transform="translate(${p.x} ${p.y})">${partHTML(sim, p)}</g>`).join('')}</g>
<g class="hl-glows">${ws.map(({ w, d }, i) => `<path class="hl-hot${st[i].hot ? ' on' : ''}" data-g="${w.id}" d="${d}"/>`).join('')}</g>
<g class="hl-ws">${ws.map(({ w, d, c }) => `${w.kind === 'PE' ? `<path class="w-PEy" d="${d}"/>` : ''}<path class="${c}" data-k="${w.id}" d="${d}"/>`).join('')}</g>
${live ? `<g class="hl-flows">${ws.map(({ w, d }, i) => `<path class="hl-flow${KINDS[w.kind][0] === 'w-L2' ? ' inv' : ''}${st[i].flow ? ' on' : ''}" data-f="${w.id}" d="${d}"/>`).join('')}</g><g class="hl-wh">${ws.map(({ w, d }) => `<path class="hl-whit" data-w="${w.id}" d="${d}"/>`).join('')}</g>` : ''}
<g class="hl-parts">${sc.parts.filter((p) => p.type !== 'box').map((p) => `<g data-p="${p.id}" class="hl-p-${p.type}" transform="translate(${p.x} ${p.y})">${partHTML(sim, p)}</g>`).join('')}</g>
${live ? `<g class="hl-marks"></g><g class="hl-terms" hidden>${terminals(sc).map((t) => `<g class="hl-term" data-t="${t.n}" role="button" tabindex="-1" aria-label="${t.n.replace('.', ' ')}"><circle class="hl-area" cx="${t.x}" cy="${t.y}" r="11"/><circle class="hl-tdot" cx="${t.x}" cy="${t.y}" r="5"/></g>`).join('')}</g><g class="hl-probes" aria-hidden="true"></g>` : ''}
</svg>`;
}
