import { buildCircuit, Circuit, termKey } from './circuit.js';
import { getPart, hasPart, localTerminals } from './parts/index.js';
import { CircuitView, WIRE_COLORS } from './scene.js';
import { fmt, componentValueText } from './format.js';
import { renderLibrary, ICONS } from './ui/library.js';
import { openEditor, editorOpen } from './ui/editor.js';
import { updateBuzzers, setMuted, click as clickSound } from './ui/audio.js';
import { PRESETS } from './presets.js';
import { LED_COLORS } from './parts/semi.js';
import { gpioTerminals } from './mcu/boards.js';

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

let circuit = new Circuit();
let sim = circuit.sim;
let running = true;
let speed = 1;
let uiClock = 0;
let lastSerialKey = '';

// ------------------------------------------------------------------ 3B görünüm

const view = new CircuitView($('#viewport'), {
  onFrame: (dt) => frame(dt),
  onSelect: () => {
    renderProps();
    renderBoardPanel(true);
  },
  onToggleSwitch: (id) => toggleSwitch(id),
  onPress: (id, down) => {
    const c = circuit.getComponent(id);
    if (!c) return;
    c.props.pressed = down;
    changed();
  },
  onDragMove: (id) => {
    sim.changed();
    sim.ensureNet();
    if (getPart(circuit.getComponent(id).type).breadboard) view.refreshPositions();
    else view.refreshComponent(id);
  },
  onMoved: () => {
    changed();
    view.refreshPositions();
  },
  onConnect: (a, b) => {
    if (circuit.addWire(a, b)) {
      view.rebuild();
      changed();
    }
  },
  onCreateJunction: (pos) => {
    const j = circuit.addComponent('junction', {}, pos);
    view.rebuild();
    return j;
  },
  onDropPart: (type, pos) => addPart(type, pos),
  onHover: (h) => showTooltip(h),
  onProbe: (p) => showProbe(p),
  onStatus: (msg) => setStatus(msg),
});

function frame(dt) {
  if (!circuit) return;
  if (running) sim.advance(dt * speed);
  else if (sim.needSolve || !sim.result) sim.refresh();
  const res = sim.result;
  if (!res) return;
  view.setResult(res, sim.states);
  if (res.events?.length) {
    for (const ev of res.events) {
      if (ev.includes('çekti')) clickSound();
      else toast(ev, 'bad');
    }
    res.events = [];
    renderProps();
  }
  uiClock += dt;
  if (uiClock > 0.2) {
    uiClock = 0;
    refreshUI();
  }
}

/** Yapı veya değer değiştiğinde: yeniden derle ve anında çöz. */
function changed() {
  sim.changed();
  const r = sim.refresh();
  view.setResult(r, sim.states);
  for (const ev of r.events || []) toast(ev, 'bad');
  r.events = [];
  refreshUI();
  renderProps();
}

function refreshUI() {
  $('#empty').hidden = circuit.components.length > 0;
  view.refreshLabels();
  renderAnalysis();
  refreshReadings();
  renderBoardPanel(false);
  $('#sim-time').textContent = `${(sim.time || 0).toFixed(1).replace('.', ',')} s`;
  updateAudio();
}

function loadCircuit(c, { fit = true } = {}) {
  circuit = c;
  sim = c.sim;
  view.setCircuit(c);
  if (!fit) view.fitView();
  $('#empty').hidden = c.components.length > 0;
  changed();
  view.select(null);
}

// ------------------------------------------------------------------ sol panel: sekmeler

function selectTab(id) {
  for (const t of ['lib', 'form', 'presets']) {
    const on = t === id;
    $(`#tab-${t}`).classList.toggle('active', on);
    $(`#tab-${t}`).setAttribute('aria-selected', on);
    $(`#pane-${t}`).hidden = !on;
  }
}
for (const t of ['lib', 'form', 'presets']) $(`#tab-${t}`).addEventListener('click', () => selectTab(t));

renderLibrary($('#pane-lib'), { onAdd: (type) => addPart(type) });

// ------------------------------------------------------------------ form

const ROW_TYPES = {
  resistor: { name: 'Direnç', param: { kind: 'num', unit: 'Ω', def: 220 }, power: 0.25 },
  lamp: { name: 'Ampul', param: { kind: 'num', unit: 'Ω', def: 30 }, power: 3 },
  motor: { name: 'Motor', param: { kind: 'num', unit: 'Ω', def: 20 }, power: 5 },
  led: { name: 'LED', param: { kind: 'select', options: Object.entries(LED_COLORS).map(([k, v]) => [k, v.name]), def: 'red' } },
  diode: { name: 'Diyot' },
  zener: { name: 'Zener diyot', param: { kind: 'select', options: [3.3, 4.7, 5.1, 6.2, 9.1, 12].map((v) => [v, `${v} V`]), def: 5.1 } },
  capacitor: { name: 'Kondansatör', param: { kind: 'num', unit: 'µF', def: 100 } },
  electrolytic: { name: 'Elektrolitik kond.', param: { kind: 'num', unit: 'µF', def: 470 } },
  inductor: { name: 'Bobin', param: { kind: 'num', unit: 'mH', def: 10 } },
  fuse: { name: 'Sigorta', param: { kind: 'num', unit: 'A', def: 0.5 } },
  buzzer: { name: 'Buzzer' },
};

function paramHTML(type, value) {
  const d = ROW_TYPES[type];
  if (!d.param) return '<span class="r-param r-none">—</span>';
  if (d.param.kind === 'select') {
    return `<select class="r-param" aria-label="Değer">${d.param.options.map(([v, n]) => `<option value="${v}" ${String(v) === String(value ?? d.param.def) ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  }
  return `<label class="r-num"><input class="r-param" type="number" min="0.000001" step="any" value="${value ?? d.param.def}" aria-label="Değer (${d.param.unit})" /><span>${d.param.unit}</span></label>`;
}

function addRow(row = { type: 'resistor', value: 220, power: 0.25, branch: 0 }) {
  const div = document.createElement('div');
  div.className = 'row';
  const draw = (type, value, power) => {
    const d = ROW_TYPES[type];
    div.innerHTML = `
      <select class="r-type" aria-label="Bileşen türü">
        ${Object.entries(ROW_TYPES).map(([k, v]) => `<option value="${k}" ${k === type ? 'selected' : ''}>${v.name}</option>`).join('')}
      </select>
      ${paramHTML(type, value)}
      ${d.power ? `<label class="r-num"><input class="r-power" type="number" min="0.001" step="any" value="${power ?? d.power}" aria-label="Anma gücü (W)" /><span>W</span></label>` : '<span class="r-none"></span>'}
      <select class="r-branch" aria-label="Konum">
        <option value="0">Ana hat (seri)</option>
        ${[1, 2, 3, 4, 5].map((i) => `<option value="${i}" ${row.branch === i ? 'selected' : ''}>Paralel kol ${i}</option>`).join('')}
      </select>
      <button type="button" class="r-del icon" title="Satırı sil" aria-label="Satırı sil">✕</button>`;
    div.querySelector('.r-type').addEventListener('change', (e) => {
      row.branch = parseInt(div.querySelector('.r-branch').value, 10);
      draw(e.target.value);
    });
    div.querySelector('.r-del').addEventListener('click', () => div.remove());
  };
  draw(row.type, row.value, row.power);
  $('#rows').appendChild(div);
  updateTopologyUI();
}

const topology = () => document.querySelector('input[name="topology"]:checked').value;

function updateTopologyUI() {
  const t = topology();
  document.body.dataset.topology = t;
  $('#topology-hint').textContent = {
    series: 'Tüm bileşenler tek bir yol üzerinde art arda bağlanır; aynı akım hepsinden geçer.',
    parallel: 'Her bileşen ayrı bir kolda; hepsinin uçlarındaki gerilim aynıdır.',
    mixed: 'Her bileşen için konum seçin: ana hat (seri) ya da bir paralel kol. Aynı kol numarası o kolda seri demektir.',
  }[t];
}

function readSpec() {
  const voltage = parseFloat($('#f-voltage').value);
  const internalR = parseFloat($('#f-internal').value) || 0;
  if (!(voltage > 0)) throw new Error('Gerilim 0’dan büyük olmalı.');
  if (internalR < 0) throw new Error('İç direnç negatif olamaz.');
  const t = topology();
  const rows = [...document.querySelectorAll('#rows .row')];
  const components = rows.map((r, i) => {
    const type = r.querySelector('.r-type').value;
    const d = ROW_TYPES[type];
    let value = null;
    if (d.param) {
      const raw = r.querySelector('.r-param').value;
      value = d.param.kind === 'num' || type === 'zener' ? parseFloat(raw) : raw;
      if (d.param.kind === 'num' && !(value > 0)) throw new Error(`${i + 1}. bileşenin değeri 0’dan büyük olmalı.`);
    }
    let ratedPower;
    if (d.power) {
      ratedPower = parseFloat(r.querySelector('.r-power').value);
      if (!(ratedPower > 0)) throw new Error(`${i + 1}. bileşenin anma gücü 0’dan büyük olmalı.`);
    }
    let branch = 0;
    if (t === 'parallel') branch = i + 1;
    else if (t === 'mixed') branch = parseInt(r.querySelector('.r-branch').value, 10);
    return { type, value, ratedPower, branch };
  });
  if (components.length === 0) throw new Error('En az bir bileşen ekleyin (aksi halde pil kısa devre olur).');
  if (components.length > 30) throw new Error('En fazla 30 bileşen eklenebilir.');
  return { voltage, internalR, hasSwitch: $('#f-switch').checked, components };
}

function generate() {
  $('#form-error').textContent = '';
  let spec;
  try {
    spec = readSpec();
  } catch (e) {
    $('#form-error').textContent = e.message;
    return;
  }
  loadCircuit(buildCircuit(spec));
  setStatus('Devre oluşturuldu. Parçaları sürükleyebilir, anahtara iki kez tıklayabilirsiniz.');
}

function fillForm(f) {
  $('#f-voltage').value = f.voltage;
  $('#f-internal').value = f.internalR;
  document.querySelector(`input[name="topology"][value="${f.topology}"]`).checked = true;
  $('#f-switch').checked = f.hasSwitch;
  $('#rows').innerHTML = '';
  f.rows.forEach((r) => addRow({ ...r }));
}

$('#spec-form').addEventListener('submit', (e) => {
  e.preventDefault();
  generate();
});
$('#add-row').addEventListener('click', () => addRow());
document.querySelectorAll('input[name="topology"]').forEach((r) => r.addEventListener('change', updateTopologyUI));

// ------------------------------------------------------------------ projeler

{
  const list = $('#preset-list');
  const groups = [...new Set(PRESETS.map((p) => p.group))];
  for (const g of groups) {
    const sec = document.createElement('section');
    sec.className = 'preset-group';
    sec.innerHTML = `<h3>${g}</h3><div class="chips"></div>`;
    for (const p of PRESETS.filter((q) => q.group === g)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = p.name;
      b.addEventListener('click', () => {
        if (p.form) {
          fillForm(p.form);
          generate();
        } else {
          loadCircuit(p.build());
          setStatus(`“${p.name}” projesi yüklendi.`);
        }
      });
      sec.querySelector('.chips').appendChild(b);
    }
    list.appendChild(sec);
  }
}

// ------------------------------------------------------------------ parça ekleme

function addPart(type, pos) {
  const def = getPart(type);
  if (!pos) {
    const t = view.controls.target;
    pos = { x: Math.round(t.x * 2) / 2, z: Math.round(t.z * 2) / 2 };
    const lt = localTerminals({ type, props: def.defaults() });
    const span = Math.max(2.5, ...lt.map((p) => Math.abs(p.x)), ...lt.map((p) => Math.abs(p.z))) * 1.2;
    const free = (px, pz) =>
      circuit.components.every((c) => {
        const d = getPart(c.type);
        if (d.breadboard && !def.board && !def.breadboard) return true;
        return Math.hypot(c.pos.x - px, c.pos.z - pz) > span;
      });
    for (let k = 0; k < 300 && !free(pos.x, pos.z); k++) {
      pos.x += 3;
      if (k % 8 === 7) {
        pos.x -= 24;
        pos.z += 3;
      }
    }
  }
  const comp = circuit.addComponent(type, {}, pos, 0);
  $('#empty').hidden = true;
  view.rebuild();
  changed();
  view.select({ kind: 'comp', id: comp.id });
  const hint = def.board
    ? 'Kartı seçip “Kodu düzenle” ile programlayabilirsin.'
    : def.breadboard
      ? 'Parçaları deliklere sürükleyerek tak; aynı sütundaki 5 delik birbirine bağlıdır.'
      : 'Bağlamak için “Kablo” aracını kullan ya da breadboard’a tak.';
  setStatus(`${comp.label} eklendi. ${hint}`);
}

// ------------------------------------------------------------------ analiz paneli

function renderAnalysis() {
  const res = sim.result;
  const body = $('#analysis-body');
  if (!res || circuit.components.length === 0) {
    body.className = 'muted';
    body.textContent = 'Devre kurulduğunda hesaplamalar burada görünür.';
    return;
  }
  body.className = '';
  const s = res.summary;
  const warn = [...new Set(res.warnings)].map((w) => `<div class="warn">⚠ ${esc(w)}</div>`).join('');
  const rows = circuit.components
    .filter((c) => c.type !== 'junction' && c.type !== 'breadboard' && c.type !== 'ground')
    .map((c) => {
      const def = getPart(c.type);
      const r = res.comp.get(c.id) || { V: 0, I: 0, P: 0 };
      const st = statusTag(c, r);
      const sel = view.selected?.kind === 'comp' && view.selected.id === c.id ? ' class="sel"' : '';
      const I = def.source ? r.output ?? 0 : r.I;
      return `<tr data-id="${c.id}"${sel}><td><b>${c.label}</b></td><td>${esc(componentValueText(c))}</td><td>${def.board ? '' : fmt(Math.abs(r.V), 'V')}</td><td>${fmt(Math.abs(I), 'A')}</td><td>${fmt(Math.abs(r.P), 'W')}</td><td>${st}</td></tr>`;
    })
    .join('');
  const html = `${warn}${
    s
      ? `<div class="stats">
      <div><span>Kaynak (${esc(s.source)})</span><b>${fmt(s.voltage, 'V')}</b></div>
      <div><span>Toplam akım</span><b>${fmt(Math.abs(s.current), 'A')}</b></div>
      <div><span>Eşdeğer direnç</span><b>${Number.isFinite(s.Req) && s.Req > 0 ? fmt(s.Req, 'Ω') : '∞ (açık)'}</b></div>
      <div><span>Toplam güç</span><b>${fmt(s.power, 'W')}</b></div></div>`
      : ''
  }
    <table class="tbl"><thead><tr><th>Ad</th><th>Değer</th><th>V</th><th>I</th><th>P</th><th></th></tr></thead><tbody>${rows}</tbody></table>
    <p class="hint">Düğüm gerilimi yöntemi (Ohm + Kirchhoff), doğrusal olmayan parçalar için Newton-Raphson, kondansatör/bobin için zaman adımlı çözüm. Akım yönü geleneksel yöndür (+ → −).</p>`;
  if (body.dataset.html !== html) {
    body.innerHTML = html;
    body.dataset.html = html;
    body.querySelectorAll('tr[data-id]').forEach((tr) => tr.addEventListener('click', () => view.select({ kind: 'comp', id: tr.dataset.id })));
  }
}

function statusTag(c, r) {
  if (c.props.burned) return '<span class="tag bad">yandı</span>';
  if (c.props.blown) return `<span class="tag bad">${c.type === 'fuse' ? 'attı' : 'patladı'}</span>`;
  switch (c.type) {
    case 'lamp':
      return r.P > 0.01 ? `<span class="tag ok">%${Math.round(Math.min(160, (r.P / c.props.ratedPower) * 100))}</span>` : '<span class="tag">sönük</span>';
    case 'led':
      return r.brightness > 0.02 ? `<span class="tag ok">%${Math.round(Math.min(160, r.brightness * 100))}</span>` : '<span class="tag">sönük</span>';
    case 'switch':
      return c.props.closed ? '<span class="tag ok">kapalı</span>' : '<span class="tag">açık</span>';
    case 'button':
      return c.props.pressed ? '<span class="tag ok">basılı</span>' : '<span class="tag">bırakıldı</span>';
    case 'relay':
      return r.on ? '<span class="tag ok">çekti</span>' : '<span class="tag">bıraktı</span>';
    case 'npn':
    case 'pnp':
      return `<span class="tag">${r.region}</span>`;
    case 'buzzer':
      return r.sounding ? '<span class="tag ok">ötüyor</span>' : '';
    case 'electrolytic':
    case 'capacitor':
      return `<span class="tag">${fmt(r.V, 'V')}</span>`;
    default:
      if (getPart(c.type).board) {
        const st = sim.states.get(c.id);
        return st?.error ? '<span class="tag bad">hata</span>' : c.props.running ? '<span class="tag ok">çalışıyor</span>' : '<span class="tag">durdu</span>';
      }
      if ((c.type === 'resistor' || c.type === 'motor') && r.P > c.props.ratedPower) return '<span class="tag bad">sıcak</span>';
      return '';
  }
}

// ------------------------------------------------------------------ özellik paneli (şemadan)

function renderProps() {
  const body = $('#props-body');
  const sel = view.selected;
  if (!sel) {
    body.className = 'muted';
    body.textContent = 'Bir parçaya ya da kabloya tıklayın.';
    return;
  }
  body.className = '';
  if (sel.kind === 'wire') return renderWireProps(body, sel.id);
  const c = circuit.getComponent(sel.id);
  if (!c) return view.select(null);
  const def = getPart(c.type);
  const r = sim.result?.comp.get(c.id) || { V: 0, I: 0, P: 0 };
  const fields = (def.schema || []).filter((f) => !f.when || f.when(c)).map((f, i) => fieldHTML(f, c, i)).join('');
  const I = def.source ? r.output ?? 0 : r.I;
  const showReadings = !def.breadboard && c.type !== 'junction' && c.type !== 'ground';
  const R = c.props.resistance;
  body.innerHTML = `
    <div class="ptitle"><span class="pico">${ICONS[c.type] || ''}</span><b>${c.label}</b><span>${esc(def.name)}</span></div>
    ${def.desc ? `<p class="hint desc">${esc(def.desc)}</p>` : ''}
    ${
      showReadings
        ? `<div class="readings">
      <div><span>${def.board ? 'Besleme' : 'Gerilim'}</span><b>${fmt(Math.abs(r.V), 'V')}</b></div>
      <div><span>Akım</span><b>${fmt(Math.abs(I), 'A')}</b></div>
      <div><span>Güç</span><b>${fmt(Math.abs(r.P), 'W')}</b></div></div>`
        : ''
    }
    ${(c.type === 'resistor' || c.type === 'lamp' || c.type === 'motor') && R ? `<p class="hint formula">V = I · R → ${fmt(Math.abs(r.I), 'A')} × ${fmt(R, 'Ω')} = ${fmt(Math.abs(r.I) * R, 'V')}</p>` : ''}
    ${c.type === 'led' ? `<p class="hint formula">Önerilen seri direnç (5 V, 15 mA): R = (5 − ${(LED_COLORS[c.props.color] || LED_COLORS.red).vf}) / 0,015 ≈ ${Math.round((5 - (LED_COLORS[c.props.color] || LED_COLORS.red).vf) / 0.015)} Ω</p>` : ''}
    <div class="pfields">${fields}</div>
    <div class="actions">
      ${c.type !== 'junction' ? '<button id="p-rot" title="R">⟳ Döndür</button>' : ''}
      <button id="p-del" class="danger" title="Del">Sil</button>
    </div>`;
  bindFields(body, c, def);
  $('#p-rot')?.addEventListener('click', rotateSelected);
  $('#p-del').addEventListener('click', deleteSelected);
}

function fieldHTML(f, c, i) {
  const v = c.props[f.key];
  switch (f.kind) {
    case 'number': {
      let slider = '';
      if (f.log) slider = `<input type="range" class="slider" data-i="${i}" data-log="1" min="${f.log[0]}" max="${f.log[1]}" step="0.01" value="${Math.log10(Math.max(v, 1e-9))}" aria-label="${f.label} kaydırıcı" />`;
      else if (f.slider) slider = `<input type="range" class="slider" data-i="${i}" min="${f.slider[0]}" max="${f.slider[1]}" step="${f.slider[2]}" value="${v}" aria-label="${f.label} kaydırıcı" />`;
      return `<label class="pfield">${f.label}<span class="r-num"><input type="number" data-i="${i}" min="${f.min ?? ''}" max="${f.max ?? ''}" step="any" value="${v}" /><span>${f.unit || ''}</span></span></label>${slider}`;
    }
    case 'range':
      return `<label class="pfield wide">${f.label}: <b class="rv" data-i="${i}">${v} ${f.unit || ''}</b><input type="range" class="slider" data-i="${i}" min="${f.min}" max="${f.max}" step="${f.step}" value="${v}" /></label>`;
    case 'select':
      return `<label class="pfield">${f.label}<select data-i="${i}">${f.options.map(([ov, on]) => `<option value="${ov}" ${String(ov) === String(v) ? 'selected' : ''}>${on}</option>`).join('')}${
        f.options.some(([ov]) => String(ov) === String(v)) ? '' : `<option value="" selected>—</option>`
      }</select></label>`;
    case 'toggle':
      return `<button type="button" class="primary small wide" data-i="${i}" data-toggle="1">${v ? f.on : f.off}</button>`;
    case 'action':
      return `<button type="button" class="wide ${f.action === 'editCode' ? 'primary small' : ''}" data-i="${i}" data-action="${f.action}">${f.label}</button>`;
    default:
      return '';
  }
}

function bindFields(body, c, def) {
  const schema = (def.schema || []).filter((f) => !f.when || f.when(c));
  const set = (f, v, { rebuild = false } = {}) => {
    c.props[f.key] = v;
    if (f.apply) f.apply(c, v);
    if (f.custom && c.props.model && c.props.model !== 'custom') c.props.model = 'custom';
    if (rebuild || f.key === 'color' || f.key === 'size') {
      view.rebuildComponent(c.id);
      view.select({ kind: 'comp', id: c.id });
    }
    changed();
  };
  body.querySelectorAll('input[type=number][data-i]').forEach((inp) =>
    inp.addEventListener('change', () => {
      const f = schema[inp.dataset.i];
      const v = parseFloat(inp.value);
      if (!Number.isFinite(v) || (f.min != null && v < f.min) || (f.max != null && v > f.max)) return renderProps();
      set(f, v);
    }),
  );
  body.querySelectorAll('select[data-i]').forEach((s) =>
    s.addEventListener('change', () => {
      const f = schema[s.dataset.i];
      if (s.value === '') return;
      const numeric = typeof f.options[0][0] === 'number';
      set(f, numeric ? parseFloat(s.value) : s.value);
    }),
  );
  body.querySelectorAll('input.slider').forEach((inp) => {
    inp.addEventListener('input', () => {
      const f = schema[inp.dataset.i];
      let v = parseFloat(inp.value);
      if (inp.dataset.log) v = Number((10 ** v).toPrecision(3));
      c.props[f.key] = v;
      if (f.custom && c.props.model) c.props.model = 'custom';
      const num = body.querySelector(`input[type=number][data-i="${inp.dataset.i}"]`);
      if (num) num.value = v;
      const rv = body.querySelector(`.rv[data-i="${inp.dataset.i}"]`);
      if (rv) rv.textContent = `${v} ${f.unit || ''}`;
      sim.needSolve = true;
      if (!sim.dynamic) sim.refresh();
      refreshUI();
    });
    inp.addEventListener('change', () => changed());
  });
  body.querySelectorAll('[data-toggle]').forEach((b) =>
    b.addEventListener('click', () => {
      const f = schema[b.dataset.i];
      if (c.type === 'switch') return toggleSwitch(c.id);
      set(f, !c.props[f.key]);
    }),
  );
  body.querySelectorAll('[data-action]').forEach((b) => {
    const act = b.dataset.action;
    if (act === 'press') {
      const down = () => {
        c.props.pressed = true;
        changed();
      };
      const up = () => {
        if (!c.props.pressed) return;
        c.props.pressed = false;
        changed();
      };
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointerleave', up);
      return;
    }
    b.addEventListener('click', () => {
      if (act === 'repair') {
        c.props.burned = false;
        c.props.blown = false;
        toast(`${c.label} yenisiyle değiştirildi.`);
        changed();
      } else if (act === 'editCode') editCode(c);
      else if (act === 'resetBoard') {
        const st = sim.states.get(c.id);
        if (st) {
          st.rt = null;
          st.serial = [];
        }
        lastSerialKey = '';
        setStatus(`${c.label} sıfırlandı; program baştan başlıyor.`);
        changed();
      }
    });
  });
}

function renderWireProps(body, id) {
  const w = circuit.getWire(id);
  if (!w) return view.select(null);
  const a = view.termName(w.a);
  const b = view.termName(w.b);
  const I = sim.result?.wire.get(w.id) ?? 0;
  const cur = view.wireColor(w);
  body.innerHTML = `
    <div class="ptitle"><span class="pico">〰</span><b>Kablo</b><span>${esc(a)} ↔ ${esc(b)}</span></div>
    <div class="readings"><div><span>Akım</span><b>${fmt(Math.abs(I), 'A')}</b></div></div>
    <div class="swatches" role="radiogroup" aria-label="Kablo rengi">
      ${WIRE_COLORS.map((col) => `<button type="button" class="sw ${col === cur ? 'on' : ''}" data-c="${col}" style="background:#${col.toString(16).padStart(6, '0')}" aria-label="Renk"></button>`).join('')}
    </div>
    <div class="actions"><button id="p-del" class="danger">Kabloyu sil</button></div>`;
  body.querySelectorAll('.sw').forEach((s) =>
    s.addEventListener('click', () => {
      w.color = Number(s.dataset.c);
      view.refreshLabels();
      renderProps();
    }),
  );
  $('#p-del').onclick = deleteSelected;
}

function refreshReadings() {
  const sel = view.selected;
  if (!sel || sel.kind !== 'comp') return;
  const c = circuit.getComponent(sel.id);
  const r = sim.result?.comp.get(sel.id);
  const vals = document.querySelectorAll('#props-body .readings b');
  if (!c || !r || vals.length < 3) return;
  const def = getPart(c.type);
  vals[0].textContent = fmt(Math.abs(r.V), 'V');
  vals[1].textContent = fmt(Math.abs(def.source ? r.output ?? 0 : r.I), 'A');
  vals[2].textContent = fmt(Math.abs(r.P), 'W');
}

// ------------------------------------------------------------------ kart paneli: seri port + pinler

function selectedBoard() {
  const s = view.selected;
  if (s?.kind !== 'comp') return null;
  const c = circuit.getComponent(s.id);
  return c && getPart(c.type).board ? c : null;
}

function renderBoardPanel(force) {
  const c = selectedBoard();
  const panel = $('#board-panel');
  panel.hidden = !c;
  if (!c) return;
  const st = sim.states.get(c.id);
  const lines = st?.serial || [];
  const key = `${c.id}:${lines.length}:${lines[lines.length - 1] ?? ''}`;
  if (force || key !== lastSerialKey) {
    lastSerialKey = key;
    const pre = $('#serial');
    pre.textContent = lines.length ? lines.slice(-200).join('\n') : '(henüz çıktı yok — Serial.println / print kullan)';
    pre.scrollTop = pre.scrollHeight;
    pre.classList.toggle('has-error', !!st?.error);
  }
  const spec = getPart(c.type).spec;
  const rep = sim.result?.comp.get(c.id);
  const used = [...(st?.pins?.keys() || [])].sort((a, b) => a - b);
  const gt = gpioTerminals(spec);
  const rows = used
    .map((g) => {
      const p = rep?.pins?.get(g);
      const ps = st.pins.get(g);
      const name = spec.pins[gt.get(g)]?.name ?? (g === spec.builtinLed ? 'LED' : g);
      const mode = { out: 'ÇIKIŞ', in: 'GİRİŞ', pullup: 'GİRİŞ (pull-up)', pulldown: 'GİRİŞ (pull-down)' }[ps.mode];
      const state = ps.mode === 'out' ? (ps.tone ? `♪ ${ps.tone} Hz` : ps.duty != null ? `PWM %${Math.round(ps.duty * 100)}` : ps.value ? 'HIGH' : 'LOW') : '';
      return `<tr><td>${esc(name)}</td><td>${mode}</td><td>${state}</td><td>${p?.v == null ? '—' : fmt(p.v, 'V')}</td><td>${p?.i ? fmt(Math.abs(p.i), 'A') : ''}</td></tr>`;
    })
    .join('');
  const html = used.length
    ? `<table class="tbl"><thead><tr><th>Pin</th><th>Mod</th><th>Durum</th><th>V</th><th>I</th></tr></thead><tbody>${rows}</tbody></table>`
    : '<p class="muted">Program henüz pin kullanmadı.</p>';
  const pinsEl = $('#pins');
  if (pinsEl.dataset.html !== html) {
    pinsEl.innerHTML = html;
    pinsEl.dataset.html = html;
  }
}

function editCode(c) {
  const def = getPart(c.type);
  const st = sim.states.get(c.id);
  openEditor({
    title: `${c.label} (${def.name})`,
    spec: def.spec,
    code: c.props.code,
    error: st?.error,
    onRun: (code) => {
      c.props.code = code;
      c.props.running = true;
      const s2 = sim.states.get(c.id);
      if (s2) {
        s2.rt = null;
        s2.serial = [];
        s2.error = null;
      }
      lastSerialKey = '';
      running = true;
      updateRunButton();
      changed();
      setStatus(`${c.label} programı yüklendi ve çalışıyor.`);
    },
  });
}

// ------------------------------------------------------------------ ses

function updateAudio() {
  const active = new Map();
  const res = sim.result;
  if (res && running) {
    for (const c of circuit.components) {
      if (c.type !== 'buzzer' || !res.comp.get(c.id)?.sounding) continue;
      let f = 2300;
      const n = sim.net?.nodeOfKey(termKey(c.id, 0));
      for (const b of circuit.components) {
        const def = getPart(b.type);
        if (!def.board) continue;
        const st = sim.states.get(b.id);
        const gt = gpioTerminals(def.spec);
        for (const [g, ps] of st?.pins || []) {
          if (ps.tone && gt.has(g) && sim.net.nodeOfKey(termKey(b.id, gt.get(g))) === n) f = ps.tone;
        }
      }
      active.set(c.id, f);
    }
  }
  updateBuzzers(active);
}

// ------------------------------------------------------------------ düzenleme işlemleri

function toggleSwitch(id) {
  const c = circuit.getComponent(id);
  c.props.closed = !c.props.closed;
  changed();
  setStatus(`${c.label} ${c.props.closed ? 'kapatıldı — akım geçebilir.' : 'açıldı — devre kesildi.'}`);
}

function rotateSelected() {
  const s = view.selected;
  if (s?.kind !== 'comp') return;
  const c = circuit.getComponent(s.id);
  if (!c || c.type === 'junction') return;
  c.rot = (c.rot + 1) % 4;
  sim.changed();
  sim.ensureNet();
  view.refreshPositions();
  changed();
}

function deleteSelected() {
  const s = view.selected;
  if (!s) return;
  if (s.kind === 'comp') circuit.removeComponent(s.id);
  else circuit.removeWire(s.id);
  view.selected = null;
  sim.changed();
  sim.ensureNet();
  view.rebuild();
  changed();
  view.select(null);
  $('#empty').hidden = circuit.components.length > 0;
}

// ------------------------------------------------------------------ ipuçları & bildirimler

function showTooltip(h) {
  const tip = $('#tooltip');
  if (!h || !sim.result) {
    tip.hidden = true;
    return;
  }
  const rect = $('#stage').getBoundingClientRect();
  let html = '';
  if (h.kind === 'wire') {
    html = `<b>Kablo</b> · ${fmt(Math.abs(sim.result.wire.get(h.id) ?? 0), 'A')}`;
  } else {
    const c = circuit.getComponent(h.id);
    if (!c) return;
    const def = getPart(c.type);
    const r = sim.result.comp.get(c.id) || {};
    if (def.breadboard) html = `<b>${c.label}</b> Breadboard`;
    else if (c.type === 'junction') html = `<b>${c.label}</b> · bağlantı noktası`;
    else if (def.board) html = `<b>${c.label}</b> ${esc(def.name)}`;
    else html = `<b>${c.label}</b> ${esc(def.name)} · ${fmt(Math.abs(r.V ?? 0), 'V')} · ${fmt(Math.abs(def.source ? r.output ?? 0 : r.I ?? 0), 'A')}`;
    if (h.term != null) {
      const tid = h.termId || c.id;
      const v = sim.result.nodeV.get(termKey(tid, h.term));
      html += `<br><small>${esc(view.termName({ id: tid, t: h.term }))}${v == null ? ' · bağlı değil' : ` · ${fmt(v, 'V')}`}</small>`;
    }
  }
  tip.innerHTML = html;
  tip.style.left = `${Math.min(h.clientX - rect.left + 14, rect.width - 220)}px`;
  tip.style.top = `${h.clientY - rect.top + 14}px`;
  tip.hidden = false;
}

function showProbe(p) {
  const box = $('#probe-readout');
  if (!p) {
    box.hidden = view.mode !== 'probe';
    box.innerHTML = '<b>Voltmetre</b><span>Kırmızı probu koymak için bir noktaya tıklayın.</span>';
    return;
  }
  box.hidden = false;
  if (p.stage === 1) box.innerHTML = '<b>Voltmetre</b><span>Şimdi siyah probu (referans) koyun.</span>';
  else
    box.innerHTML = `<b>Voltmetre</b><span class="big">${p.V == null ? '— (bağlı değil)' : fmt(p.V, 'V')}</span><span>${esc(p.a.name)} (kırmızı) − ${esc(p.b.name)} (siyah)</span>`;
}

let statusTimer;
function setStatus(msg) {
  const s = $('#status');
  s.textContent = msg;
  s.classList.add('show');
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => s.classList.remove('show'), 4500);
}

const recentToasts = new Map();
function toast(msg, kind = '') {
  const now = Date.now();
  if (recentToasts.has(msg) && now - recentToasts.get(msg) < 3000) return;
  recentToasts.set(msg, now);
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.textContent = msg;
  $('#toasts').appendChild(t);
  while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
  setTimeout(() => t.remove(), 6000);
}

function setMode(mode) {
  view.setMode(mode);
  document.querySelectorAll('#modes button').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  setStatus(
    {
      select: 'Seç / Taşı: parçaya tıkla veya sürükle. Butonlara basılı tut.',
      wire: 'Kablo: ilk uca (metal uç, breadboard deliği veya kart pini) tıkla.',
      probe: 'Ölç: iki noktaya sırayla tıkla, aradaki gerilimi gör.',
    }[mode],
  );
  showProbe(null);
}

function updateRunButton() {
  const b = $('#btn-run');
  b.textContent = running ? '⏸' : '▶';
  b.title = running ? 'Simülasyonu duraklat (Boşluk)' : 'Simülasyonu sürdür (Boşluk)';
  b.classList.toggle('paused', !running);
}

// ------------------------------------------------------------------ araç çubuğu ve kısayollar

document.querySelectorAll('#modes button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
$('#t-flow').addEventListener('change', (e) => view.setFlowVisible(e.target.checked));
$('#t-labels').addEventListener('change', (e) => view.setLabelsVisible(e.target.checked));
$('#t-volt').addEventListener('change', (e) => view.setVoltageColors(e.target.checked));
$('#t-sound').addEventListener('change', (e) => setMuted(!e.target.checked));
$('#fit').addEventListener('click', () => view.fitView());
$('#btn-run').addEventListener('click', () => {
  running = !running;
  updateRunButton();
  if (!running) updateBuzzers(new Map());
});
$('#sim-speed').addEventListener('change', (e) => {
  speed = parseFloat(e.target.value);
});
$('#btn-reset').addEventListener('click', () => {
  sim.reset();
  lastSerialKey = '';
  changed();
  setStatus('Simülasyon sıfırlandı: kondansatörler boşaldı, programlar baştan başladı.');
});
$('#btn-new').addEventListener('click', () => {
  if (circuit.components.length && !confirm('Mevcut devre silinsin ve boş tezgâh açılsın mı?')) return;
  loadCircuit(new Circuit());
  $('#empty').hidden = false;
  selectTab('lib');
});

window.addEventListener('keydown', (e) => {
  if (editorOpen() || e.target.closest('input, select, textarea')) return;
  if (e.key === 'Escape') {
    view.cancel();
    if (view.mode === 'select') view.select(null);
  } else if (e.key === 'Delete' || e.key === 'Backspace') deleteSelected();
  else if (e.key === 'r' || e.key === 'R') rotateSelected();
  else if (e.key === 'f' || e.key === 'F') view.fitView();
  else if (e.key === '1') setMode('select');
  else if (e.key === '2') setMode('wire');
  else if (e.key === '3') setMode('probe');
  else if (e.key === ' ') {
    e.preventDefault();
    $('#btn-run').click();
  }
});

// ------------------------------------------------------------------ masaüstü (Electron): kaydet / aç

async function saveCircuit() {
  if (!window.devre) return;
  if (!circuit || circuit.components.length === 0) return toast('Kaydedilecek bir devre yok.', 'bad');
  try {
    const json = JSON.stringify({ app: 'devre-3b', version: 2, circuit: circuit.toJSON() }, null, 2);
    const r = await window.devre.saveCircuit(json);
    if (!r.canceled) toast(`Kaydedildi: ${r.filePath}`);
  } catch (e) {
    toast(`Kaydedilemedi: ${e.message}`, 'bad');
  }
}

async function openCircuit() {
  if (!window.devre) return;
  try {
    const r = await window.devre.openCircuit();
    if (r.canceled) return;
    loadCircuit(parseCircuitFile(r.content));
    toast(`Açıldı: ${r.filePath}`);
  } catch (e) {
    toast(`Dosya açılamadı: ${e.message}`, 'bad');
  }
}

export function parseCircuitFile(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('dosya geçerli bir devre dosyası değil');
  }
  const c = data?.circuit;
  if (data?.app !== 'devre-3b' || !c || !Array.isArray(c.components) || !Array.isArray(c.wires)) throw new Error('dosya geçerli bir devre dosyası değil');
  const ids = new Set();
  for (const comp of c.components) {
    if (!hasPart(comp?.type) || typeof comp.id !== 'string' || !comp.pos || !Number.isFinite(comp.pos.x) || !Number.isFinite(comp.pos.z)) {
      throw new Error('bileşen verisi bozuk');
    }
    ids.add(comp.id);
  }
  for (const w of c.wires) if (!ids.has(w?.a?.id) || !ids.has(w?.b?.id)) throw new Error('kablo verisi bozuk');
  const loaded = Circuit.fromJSON(c);
  for (const w of loaded.wires) {
    for (const e of [w.a, w.b]) {
      const comp = loaded.getComponent(e.id);
      if (!(e.t >= 0 && e.t < localTerminals(comp).length)) throw new Error('kablo verisi bozuk');
    }
  }
  return loaded;
}

if (window.devre) {
  $('#btn-open').hidden = false;
  $('#btn-save').hidden = false;
  $('#btn-save').addEventListener('click', saveCircuit);
  $('#btn-open').addEventListener('click', openCircuit);
  window.devre.onMenu((action) => {
    if (action === 'save') saveCircuit();
    else if (action === 'open') openCircuit();
    else if (action === 'fit') view.fitView();
  });
}

// ------------------------------------------------------------------ başlangıç

fillForm(PRESETS.find((p) => p.name === 'Karma devre').form);
updateTopologyUI();
updateRunButton();
loadCircuit(PRESETS.find((p) => p.name === 'Trafik ışığı').build());
selectTab('presets');
setStatus('Hoş geldin! Projeler’den birini aç, Malzemeler’den parça sürükle ya da kartı seçip kodunu değiştir.');
window.__app = {
  get circuit() {
    return circuit;
  },
  get sim() {
    return sim;
  },
  view,
};
