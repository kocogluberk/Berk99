// Kod rehberi ölçüm aracı: bir robot/drone projesini ya da drone görevini başsız çalıştırır, istenirse kodda değişiklik yapar.
//   node scripts/guide-lab.mjs "Proje adı"|mis:<görev> [--code] [--secs 40] [--find 'eski' --to 'yeni'] [--trace 2] [--track oval] [--serial 6]
//   node scripts/guide-lab.mjs "Proje adı" --dene           → rehberdeki bütün "Değiştir ve ölç" deneylerini ilk kodla karşılaştırır
import { readdirSync } from 'node:fs';
import { PROJECTS } from '../src/projects.js';
import { getPart } from '../src/parts/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { MISSIONS, MissionRun } from '../src/drone/mission.js';
import { PRESETS } from '../src/drone/catalog.js';
import { runRobot } from '../tests/robot-kit.js';

const A = process.argv.slice(2);
const opt = (k, d = null) => {
  const i = A.indexOf(`--${k}`);
  return i < 0 ? d : A[i + 1] == null || A[i + 1].startsWith('--') ? true : A[i + 1];
};
const key = A[0];
const mission = key?.startsWith('mis:') ? MISSIONS[key.slice(4)] : null;
const p = mission ? null : PROJECTS.find((q) => q.name === key);
if (!mission && !p) {
  console.log('Bulunamadı. Robot/drone projeleri:\n' + PROJECTS.filter((q) => ['Robotlar', 'Drone'].includes(q.group)).map((q) => q.name).join('\n') + '\nGörevler: ' + Object.keys(MISSIONS).map((k) => 'mis:' + k).join(' '));
  process.exit(1);
}
const boardOf = (c) => c.components.find((k) => getPart(k.type).board);
export const codeOf = () => (mission ? mission.code : boardOf(p.build())?.props.code || '');
const num = (k, v) => (typeof v === 'number' ? +v.toFixed(2) : k.startsWith('_') ? undefined : v);

function run(code, label) {
  const secs = +opt('secs', mission ? 400 : 60);
  const trace = +opt('trace', 0);
  const tail = +opt('serial', 6);
  console.log(`\n── ${label}`);
  try {
    if (mission) {
      const r = new MissionRun(PRESETS[opt('drone', 'fs5')], key.slice(4), code);
      let last = -1;
      while (!r.result && r.t < secs) {
        r.step(0.1);
        const k = trace ? Math.floor(r.t / trace) : 0;
        if (trace && k !== last) {
          last = k;
          console.log(`t ${r.t.toFixed(1)}  x ${r.body.pos[0].toFixed(1)}  y ${(-r.body.pos[2]).toFixed(1)}  h ${r.body.pos[1].toFixed(1)}`);
        }
      }
      console.log(r.result ? `${r.result.ok ? 'BAŞARILI' : 'BAŞARISIZ'} · puan ${r.result.score} · ${r.result.stars}★ · ${r.result.t.toFixed(1)} s · ${r.result.mah.toFixed(0)} mAh · ${r.result.text}` : 'bitmedi');
      console.log('seri:', r.serial.slice(-tail).map((s) => String(s.text ?? s).trim()).join(' | '));
      return;
    }
    const c = p.build();
    const b = boardOf(c);
    if (b) b.props.code = code;
    if (p.robot) {
      let last = -1;
      const x = runRobot(c, opt('track', p.robot.track), secs, {
        each: trace
          ? (q) => {
              const k = Math.floor(q.w.stats.time / trace);
              if (k === last || !q.w.robot) return;
              last = k;
              const R = q.w.robot;
              console.log(`t ${q.w.stats.time.toFixed(1)}  x ${R.x.toFixed(0)}  z ${R.z.toFixed(0)}  yön ${((R.th * 180) / Math.PI).toFixed(0)}°  v ${R.v.toFixed(0)}  | ${q.serial().at(-1) ?? ''}`);
            }
          : undefined,
      });
      console.log(x.w.done() ? 'GÖREV TAMAM' : 'görev tamamlanmadı', JSON.stringify(x.w.stats, num));
      console.log('seri:', x.serial().slice(-tail).join(' | '));
      return;
    }
    const sim = new Simulation(c);
    for (let i = 0; i < secs * 60; i++) sim.advance(1 / 60);
    const st = b && sim.states.get(b.id);
    if (st?.error) console.log(`HATA satır ${st.error.line}: ${st.error.message}`);
    console.log('seri:', (st?.serial || []).slice(-tail).map(String).join(' | '));
    for (const k of c.components) {
      const r = sim.result?.comps?.get?.(k.id) || sim.result?.components?.[k.id];
      if (r && !['breadboard', 'resistor'].includes(k.type)) console.log(`  ${k.label} ${k.type}:`, JSON.stringify(r, (q, v) => (typeof v === 'number' ? +v.toPrecision(4) : v)).slice(0, 160));
    }
  } catch (e) {
    console.log('HATA', e.message);
  }
}

const src = codeOf();
if (opt('code')) console.log(src.split('\n').map((l, i) => `${String(i + 1).padStart(3)} ${l}`).join('\n'));
else if (opt('dene')) {
  let g = null;
  for (const f of readdirSync(new URL('../src/guides/', import.meta.url)).filter((q) => /^g-.*\.js$/.test(q))) g ||= (await import(`../src/guides/${f}`)).default[key];
  if (!g) console.log('Bu proje için rehber yok.');
  else {
    run(src, 'ilk kod');
    for (const d of g.dene || []) {
      const n = src.split(d.find).length - 1;
      if (n !== 1) console.log(`\n── ${d.t}: "${d.find}" kodda ${n} kez geçiyor (1 olmalı)`);
      else run(src.replace(d.find, d.to), `${d.t}: ${d.find.trim()} → ${d.to.trim()}   [yazılan: ${d.olc || '—'}]`);
    }
  }
} else {
  const f = opt('find');
  if (f) {
    const n = src.split(f).length - 1;
    if (n !== 1) console.log(`UYARI: aranan metin kodda ${n} kez geçiyor (rehberde tam 1 olmalı)`);
  }
  run(f ? src.replace(f, opt('to', '')) : src, f ? `${f} → ${opt('to', '')}` : 'ilk kod');
}
