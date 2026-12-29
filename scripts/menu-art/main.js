// Sayfa tarafı: window.menuArt.list() → adlar, window.menuArt.make(ad) → webp data URL (sürücü: render.cjs)
import { THREE } from './kit.js';
import { shoot, down, OUT_W, OUT_H } from './stage.js';
import { DEVICES } from './devices.js';
import { LEVELS, HANDBOOK, TOOLS } from './covers.js';
import { MATERIALS } from './materials.js';
import * as Q from './props.js';
import { allParts } from '../../src/parts/index.js';
import { RepairSim } from '../../src/ui/repair-sim.js';

const jobs = {};
/** El Kitabı malzeme görselleri en çok 24 KB: büyükse düşük nitelikle yeniden kodla */
async function hafiflet(url, max = 24 * 1024) {
  if (url.length * 0.75 <= max) return url;
  const im = new Image();
  im.src = url;
  await im.decode();
  const c = document.createElement('canvas');
  c.width = im.width;
  c.height = im.height;
  c.getContext('2d').drawImage(im, 0, 0);
  let out = url;
  for (let q = 0.8; out.length * 0.75 > max && q > 0.4; q -= 0.05) out = c.toDataURL('image/webp', q);
  return out;
}
for (const [pre, set] of [['dev', DEVICES], ['lvl', LEVELS], ['hb', HANDBOOK], ['tool', TOOLS], ['mz', MATERIALS]])
  for (const k of Object.keys(set)) jobs[`${pre}-${k}`] = async () => {
    const d = set[k]();
    return pre === 'mz' ? hafiflet(shoot(d.o, d)) : shoot(d.o, d);
  };

// Tamir: 3B tezgâhın kendisi, arızanın göründüğü adım (adım, kamera, alet ve ölçü aleti kalsın mı)
const REPAIR = {
  yontem: { i: 1, cam: { at: 'F1', dist: 11 }, keep: true },
  guvenlik: { i: 2, cam: { at: 'C1', dist: 9 }, keep: true },
  sigorta: { i: 1, cam: { at: 'F1', dist: 6 } },
  kondansator: { i: 1, cam: { at: 'C5', dist: 6 } },
  mosfet: { i: 1, cam: { at: 'Q1', dist: 7 } },
  direnc: { i: 1, cam: { at: 'R1', dist: 5 } },
  trafo: { i: 1, cam: { at: 'T1', dist: 8 } },
  regulator: { i: 1, cam: { at: 'U1', dist: 5 } },
  lehim: { i: 4, cam: { at: 'J2', dist: 6 }, keep: true },
  yol: { i: 1, cam: { at: [-1.9, 0.2, 2.4], dist: 4 } },
  korozyon: { i: 1, cam: { at: 'COR', dist: 6 } },
  port: { i: 1, cam: { at: 'J1', dist: 5 } },
  role: { i: 1, cam: { at: 'K1', dist: 7 } },
  buton: { i: 3, cam: { at: 'SW2', dist: 6 }, keep: true },
  entegre: { i: 2, cam: { at: 'U2', dist: 6 } },
  isinma: { i: 1, cam: { at: 'FAN', dist: 9 } },
  kablo: { i: 1, cam: { at: 'SR1', dist: 7 } },
  batarya: { i: 2, cam: { at: 'B2a', dist: 10 } },
  motor: { i: 3, cam: { at: 'BR', dist: 12, dir: [0.9, 0.9, 0.6] } },
  led: { i: 1, cam: { at: 'D7', dist: 5 } },
};
jobs['rp-aletler'] = async () => shoot(Q.row([[Q.multimeter('3.30', 'V'), 14, { ry: 0.35 }], [Q.solderIron(), 19, { ry: -0.15, z: -2 }]], 0.4), { dir: [0.05, 0.55, 1] });
let sim = null;
function repairShot(id) {
  if (!sim) {
    const host = document.createElement('div');
    document.body.append(host);
    sim = new RepairSim(host);
    const c = sim.canvas;
    c.style.cssText = `display:block;width:${OUT_W * 2}px;height:${OUT_H * 2}px`;
    c.parentElement.style.cssText = c.style.cssText;
  }
  const o = REPAIR[id];
  sim.open(id);
  const r = sim.renderer;
  r.setPixelRatio(1);
  r.setSize(OUT_W * 2, OUT_H * 2, false);
  sim.size = [OUT_W * 2, OUT_H * 2];
  sim.camera.aspect = OUT_W / OUT_H;
  sim.camera.updateProjectionMatrix();
  sim.go(o.i, true);
  sim.applyCam(o.cam, true);
  sim.markRings.visible = false;
  if (sim.tool && sim.toolGoal) sim.tool.position.copy(sim.toolGoal);
  // ölçü aleti arızayı kapatmasın; o.keep: adımda kullanılan alet görünsün
  for (const m of [!o.keep && sim.tool, sim.meter, ...sim.probes, ...sim.leads]) if (m) m.visible = false;
  r.shadowMap.needsUpdate = true;
  r.render(sim.scene, sim.camera);
  sim.markRings.visible = true;
  return down(r.domElement, OUT_W, OUT_H, 0.82);
}
for (const id of Object.keys(REPAIR)) jobs[`rp-${id}`] = async () => repairShot(id);

// Parça listesi: her parçanın küçük 3B görüntüsü
for (const d of allParts()) {
  if (d.hidden) continue;
  jobs[`part-${d.type}`] = async () => {
    const o = d.type === 'multimeter' ? Q.multimeter('5.00', 'V') : Q.part(d.type);
    if (d.type === 'hcsr04') o.rotation.y = Math.PI; // gözleri öne baksın
    return shoot(o, { dir: [0.5, 0.62, 1], fill: 0.95, w: 192, h: 120 });
  };
}

window.menuArt = { list: () => Object.keys(jobs), make: (n) => jobs[n](), THREE };
