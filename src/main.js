import { buildCircuit, Circuit, TYPES, resistanceOf } from './circuit.js';
import { CircuitView } from './scene.js';
import { fmt, componentValueText } from './format.js';

const $ = (sel) => document.querySelector(sel);

const ROW_TYPES = {
  resistor: { name: 'Direnç', value: 100, power: 0.5 },
  lamp: { name: 'Ampul', value: 30, power: 3 },
  motor: { name: 'Motor', value: 20, power: 5 },
};

const PRESETS = [
  {
    name: 'Basit ampul',
    voltage: 9,
    internalR: 0,
    topology: 'series',
    hasSwitch: true,
    rows: [{ type: 'lamp', value: 30, power: 3 }],
  },
  {
    name: 'Seri dirençler',
    voltage: 12,
    internalR: 0,
    topology: 'series',
    hasSwitch: true,
    rows: [
      { type: 'resistor', value: 100, power: 0.5 },
      { type: 'resistor', value: 220, power: 0.5 },
      { type: 'resistor', value: 330, power: 0.5 },
    ],
  },
  {
    name: 'Paralel ampuller',
    voltage: 6,
    internalR: 0,
    topology: 'parallel',
    hasSwitch: true,
    rows: [
      { type: 'lamp', value: 12, power: 3 },
      { type: 'lamp', value: 24, power: 3 },
      { type: 'lamp', value: 36, power: 3 },
    ],
  },
  {
    name: 'Karma devre',
    voltage: 12,
    internalR: 0.5,
    topology: 'mixed',
    hasSwitch: true,
    rows: [
      { type: 'resistor', value: 10, power: 5, branch: 0 },
      { type: 'lamp', value: 20, power: 3, branch: 1 },
      { type: 'motor', value: 15, power: 5, branch: 2 },
      { type: 'resistor', value: 10, power: 2, branch: 2 },
    ],
  },
];

let circuit = null;
const view = new CircuitView($('#viewport'), {
  onSelect: () => renderProps(),
  onToggleSwitch: (id) => toggleSwitch(id),
  onMoved: () => renderProps(),
  onConnect: (a, b) => {
    if (circuit.addWire(a, b)) {
      view.rebuild();
      update();
    }
  },
  onCreateJunction: (pos) => {
    const j = circuit.addComponent('junction', {}, pos);
    view.rebuild();
    return j;
  },
  onHover: (h) => showTooltip(h),
  onProbe: (p) => showProbe(p),
  onStatus: (msg) => setStatus(msg),
});

// ------------------------------------------------------------------ form

function addRow(row = { type: 'resistor', value: 100, power: 0.5, branch: 0 }) {
  const div = document.createElement('div');
  div.className = 'row';
  div.innerHTML = `
    <select class="r-type" aria-label="Bileşen türü">
      ${Object.entries(ROW_TYPES).map(([k, v]) => `<option value="${k}" ${k === row.type ? 'selected' : ''}>${v.name}</option>`).join('')}
    </select>
    <label class="r-num"><input class="r-value" type="number" min="0.001" step="any" value="${row.value}" aria-label="Direnç (Ω)" /><span>Ω</span></label>
    <label class="r-num"><input class="r-power" type="number" min="0.001" step="any" value="${row.power}" aria-label="Anma gücü (W)" /><span>W</span></label>
    <select class="r-branch" aria-label="Konum">
      <option value="0">Ana hat (seri)</option>
      ${[1, 2, 3, 4, 5].map((i) => `<option value="${i}" ${row.branch === i ? 'selected' : ''}>Paralel kol ${i}</option>`).join('')}
    </select>
    <button type="button" class="r-del icon" title="Satırı sil" aria-label="Satırı sil">✕</button>`;
  div.querySelector('.r-type').addEventListener('change', (e) => {
    const d = ROW_TYPES[e.target.value];
    div.querySelector('.r-value').value = d.value;
    div.querySelector('.r-power').value = d.power;
  });
  div.querySelector('.r-del').addEventListener('click', () => {
    div.remove();
    updateTopologyUI();
  });
  $('#rows').appendChild(div);
  updateTopologyUI();
}

function topology() {
  return document.querySelector('input[name="topology"]:checked').value;
}

function updateTopologyUI() {
  const t = topology();
  document.body.dataset.topology = t;
  const hints = {
    series: 'Tüm bileşenler tek bir yol üzerinde art arda bağlanır; aynı akım hepsinden geçer.',
    parallel: 'Her bileşen ayrı bir kolda; hepsinin uçlarındaki gerilim aynıdır.',
    mixed: 'Her bileşen için konum seçin: ana hat (seri) ya da bir paralel kol. Aynı kol numarası, o kolda seri demektir.',
  };
  $('#topology-hint').textContent = hints[t];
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
    const value = parseFloat(r.querySelector('.r-value').value);
    const power = parseFloat(r.querySelector('.r-power').value);
    if (!(value > 0)) throw new Error(`${i + 1}. bileşenin direnci 0’dan büyük olmalı.`);
    if (!(power > 0)) throw new Error(`${i + 1}. bileşenin anma gücü 0’dan büyük olmalı.`);
    let branch = 0;
    if (t === 'parallel') branch = i + 1;
    else if (t === 'mixed') branch = parseInt(r.querySelector('.r-branch').value, 10);
    return { type, value, ratedPower: power, branch };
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
  circuit = buildCircuit(spec);
  view.setCircuit(circuit);
  $('#empty').hidden = true;
  update();
  setStatus('Devre oluşturuldu. Bileşenleri sürükleyebilir, anahtara iki kez tıklayabilirsiniz.');
  document.body.classList.remove('setup-open');
}

function loadPreset(p) {
  $('#f-voltage').value = p.voltage;
  $('#f-internal').value = p.internalR;
  document.querySelector(`input[name="topology"][value="${p.topology}"]`).checked = true;
  $('#f-switch').checked = p.hasSwitch;
  $('#rows').innerHTML = '';
  p.rows.forEach((r) => addRow(r));
  generate();
}

// ------------------------------------------------------------------ hesap & arayüz

function update() {
  if (!circuit) return;
  const res = circuit.solve();
  view.applyResult();
  for (const ev of res.events) toast(ev, 'bad');
  renderAnalysis();
  renderProps();
}

function renderAnalysis() {
  const res = circuit.result;
  const body = $('#analysis-body');
  body.classList.remove('muted');
  const s = res.summary;
  const warn = res.warnings.map((w) => `<div class="warn">⚠ ${w}</div>`).join('');
  const rows = circuit.components
    .filter((c) => c.type !== 'junction')
    .map((c) => {
      const r = res.comp.get(c.id) || { V: 0, I: 0, P: 0 };
      let status = '';
      if (c.type === 'lamp') status = c.props.burned ? '<span class="tag bad">yandı</span>' : r.P > 0.01 ? `<span class="tag ok">%${Math.round(Math.min(160, (r.P / c.props.ratedPower) * 100))}</span>` : '<span class="tag">sönük</span>';
      if ((c.type === 'resistor' || c.type === 'motor') && r.P > c.props.ratedPower) status = '<span class="tag bad">sıcak</span>';
      if (c.type === 'switch') status = c.props.closed ? '<span class="tag ok">kapalı</span>' : '<span class="tag">açık</span>';
      const sel = view.selected?.kind === 'comp' && view.selected.id === c.id ? ' class="sel"' : '';
      return `<tr data-id="${c.id}"${sel}>
        <td><b>${c.label}</b></td>
        <td>${componentValueText(c)}</td>
        <td>${fmt(Math.abs(r.V), 'V')}</td>
        <td>${fmt(Math.abs(c.type === 'battery' ? r.output : r.I), 'A')}</td>
        <td>${fmt(Math.abs(r.P), 'W')}</td>
        <td>${status}</td></tr>`;
    })
    .join('');
  body.innerHTML = `
    ${warn}
    ${s ? `<div class="stats">
      <div><span>Kaynak</span><b>${fmt(s.voltage, 'V')}</b></div>
      <div><span>Toplam akım</span><b>${fmt(Math.abs(s.current), 'A')}</b></div>
      <div><span>Eşdeğer direnç</span><b>${Number.isFinite(s.Req) ? fmt(s.Req, 'Ω') : '∞ (açık)'}</b></div>
      <div><span>Toplam güç</span><b>${fmt(s.power, 'W')}</b></div>
    </div>` : ''}
    <table class="tbl">
      <thead><tr><th>Ad</th><th>Değer</th><th>V</th><th>I</th><th>P</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="hint">Hesaplar düğüm gerilimi yöntemiyle (Ohm ve Kirchhoff yasaları) yapılır. Akım yönü geleneksel yöndür (+ → −).</p>`;
  body.querySelectorAll('tr[data-id]').forEach((tr) =>
    tr.addEventListener('click', () => view.select({ kind: 'comp', id: tr.dataset.id })),
  );
}

function numField(label, key, comp, { min = 0.001, step = 'any', unit = '' } = {}) {
  return `<label class="pfield">${label}
    <span class="r-num"><input type="number" data-key="${key}" min="${min}" step="${step}" value="${comp.props[key]}" /><span>${unit}</span></span>
  </label>`;
}

function renderProps() {
  const body = $('#props-body');
  const sel = view.selected;
  if (!circuit || !sel) {
    body.className = 'muted';
    body.textContent = 'Bir bileşene ya da kabloya tıklayın.';
    if (circuit) renderAnalysis();
    return;
  }
  body.className = '';
  const res = circuit.result;
  if (sel.kind === 'wire') {
    const w = circuit.getWire(sel.id);
    if (!w) return view.select(null);
    const a = circuit.getComponent(w.a.id);
    const b = circuit.getComponent(w.b.id);
    const I = res?.wire.get(w.id) ?? 0;
    body.innerHTML = `
      <div class="ptitle"><b>Kablo</b><span>${a.label} ↔ ${b.label}</span></div>
      <div class="readings"><div><span>Akım</span><b>${fmt(Math.abs(I), 'A')}</b></div></div>
      <div class="actions"><button id="p-del" class="danger">Kabloyu sil</button></div>`;
    $('#p-del').onclick = deleteSelected;
    renderAnalysis();
    return;
  }
  const c = circuit.getComponent(sel.id);
  if (!c) return view.select(null);
  const r = res?.comp.get(c.id) || { V: 0, I: 0, P: 0 };
  let fields = '';
  switch (c.type) {
    case 'battery':
      fields = numField('Gerilim', 'voltage', c, { unit: 'V' }) + numField('İç direnç', 'internalR', c, { min: 0, unit: 'Ω' }) +
        `<input type="range" class="slider" data-key="voltage" min="0.5" max="48" step="0.5" value="${c.props.voltage}" aria-label="Gerilim kaydırıcı" />`;
      break;
    case 'resistor':
    case 'motor':
      fields = numField('Direnç', 'resistance', c, { unit: 'Ω' }) + numField('Anma gücü', 'ratedPower', c, { unit: 'W' }) +
        `<input type="range" class="slider log" data-key="resistance" min="0" max="5" step="0.01" value="${Math.log10(c.props.resistance)}" aria-label="Direnç kaydırıcı (logaritmik)" />`;
      break;
    case 'lamp':
      fields = numField('Direnç', 'resistance', c, { unit: 'Ω' }) + numField('Anma gücü', 'ratedPower', c, { unit: 'W' }) +
        `<input type="range" class="slider log" data-key="resistance" min="0" max="4" step="0.01" value="${Math.log10(c.props.resistance)}" aria-label="Direnç kaydırıcı (logaritmik)" />` +
        (c.props.burned ? '<button id="p-repair" class="primary small">Ampulü değiştir</button>' : '');
      break;
    case 'switch':
      fields = `<button id="p-toggle" class="primary small">${c.props.closed ? 'Anahtarı aç' : 'Anahtarı kapat'}</button>`;
      break;
    default:
      fields = '<p class="hint">Kabloların birleştiği nokta. Taşıyarak kabloların yolunu değiştirebilirsiniz.</p>';
  }
  const I = c.type === 'battery' ? r.output ?? 0 : r.I;
  const R = resistanceOf(c);
  body.innerHTML = `
    <div class="ptitle"><b>${c.label}</b><span>${TYPES[c.type].name}</span></div>
    ${c.type !== 'junction' ? `<div class="readings">
      <div><span>Gerilim</span><b>${fmt(Math.abs(r.V), 'V')}</b></div>
      <div><span>Akım</span><b>${fmt(Math.abs(I), 'A')}</b></div>
      <div><span>Güç</span><b>${fmt(Math.abs(r.P), 'W')}</b></div>
    </div>` : ''}
    ${R && c.type !== 'switch' ? `<p class="hint formula">V = I · R → ${fmt(Math.abs(r.I), 'A')} × ${fmt(R, 'Ω')} = ${fmt(Math.abs(r.I) * R, 'V')}</p>` : ''}
    <div class="pfields">${fields}</div>
    <div class="actions">
      ${TYPES[c.type].len > 0 ? '<button id="p-rot">⟳ Döndür</button>' : ''}
      <button id="p-del" class="danger">Sil</button>
    </div>`;
  body.querySelectorAll('input[type=number][data-key]').forEach((inp) =>
    inp.addEventListener('change', () => {
      const v = parseFloat(inp.value);
      const min = parseFloat(inp.min);
      if (!(v >= min) || (min > 0 && v <= 0)) return renderProps();
      c.props[inp.dataset.key] = v;
      update();
    }),
  );
  body.querySelectorAll('input.slider').forEach((inp) =>
    inp.addEventListener('input', () => {
      let v = parseFloat(inp.value);
      if (inp.classList.contains('log')) v = Number((10 ** v).toPrecision(3));
      c.props[inp.dataset.key] = v;
      const num = body.querySelector(`input[type=number][data-key="${inp.dataset.key}"]`);
      if (num) num.value = v;
      const res2 = circuit.solve();
      view.applyResult();
      for (const ev of res2.events) toast(ev, 'bad');
      renderAnalysis();
      refreshReadings(c);
    }),
  );
  body.querySelectorAll('input.slider').forEach((inp) => inp.addEventListener('change', () => renderProps()));
  $('#p-rot')?.addEventListener('click', rotateSelected);
  $('#p-del').addEventListener('click', deleteSelected);
  $('#p-toggle')?.addEventListener('click', () => toggleSwitch(c.id));
  $('#p-repair')?.addEventListener('click', () => {
    c.props.burned = false;
    update();
    toast(`${c.label} yenisiyle değiştirildi.`);
  });
  renderAnalysis();
}

function refreshReadings(c) {
  const r = circuit.result.comp.get(c.id);
  const vals = document.querySelectorAll('#props-body .readings b');
  if (!r || vals.length < 3) return;
  vals[0].textContent = fmt(Math.abs(r.V), 'V');
  vals[1].textContent = fmt(Math.abs(c.type === 'battery' ? r.output : r.I), 'A');
  vals[2].textContent = fmt(Math.abs(r.P), 'W');
}

function toggleSwitch(id) {
  const c = circuit.getComponent(id);
  c.props.closed = !c.props.closed;
  update();
  setStatus(`${c.label} ${c.props.closed ? 'kapatıldı — akım geçiyor.' : 'açıldı — devre kesildi.'}`);
}

function rotateSelected() {
  const s = view.selected;
  if (s?.kind !== 'comp') return;
  const c = circuit.getComponent(s.id);
  if (!c || TYPES[c.type].len === 0) return;
  c.rot = (c.rot + 1) % 4;
  view.refreshComponent(c.id);
  update();
}

function deleteSelected() {
  const s = view.selected;
  if (!s || !circuit) return;
  if (s.kind === 'comp') circuit.removeComponent(s.id);
  else circuit.removeWire(s.id);
  view.selected = null;
  view.rebuild();
  update();
  view.select(null);
}

function addComponent(type) {
  if (!circuit) {
    circuit = new Circuit();
    view.setCircuit(circuit);
    $('#empty').hidden = true;
  }
  const t = view.controls.target;
  let x = Math.round(t.x);
  let z = Math.round(t.z) + 2;
  const free = (px, pz) => circuit.components.every((c) => Math.hypot(c.pos.x - px, c.pos.z - pz) > 2.2);
  for (let k = 0; k < 200 && !free(x, z); k++) {
    x += 3;
    if (k % 6 === 5) {
      x -= 18;
      z += 2.5;
    }
  }
  const comp = circuit.addComponent(type, {}, { x, z }, 0);
  view.rebuild();
  view.select({ kind: 'comp', id: comp.id });
  update();
  setStatus(`${comp.label} eklendi. Bağlamak için “Kablo çek” aracını kullanın.`);
}

// ------------------------------------------------------------------ ipuçları & bildirimler

function showTooltip(h) {
  const tip = $('#tooltip');
  if (!h || !circuit?.result || view.drag) {
    tip.hidden = true;
    return;
  }
  const rect = $('#stage').getBoundingClientRect();
  let html = '';
  if (h.kind === 'wire') {
    html = `<b>Kablo</b> · ${fmt(Math.abs(circuit.result.wire.get(h.id) ?? 0), 'A')}`;
  } else {
    const c = circuit.getComponent(h.id);
    if (!c) return;
    const r = circuit.result.comp.get(c.id);
    if (c.type === 'junction') html = `<b>${c.label}</b> · bağlantı noktası`;
    else html = `<b>${c.label}</b> ${TYPES[c.type].name} · ${fmt(Math.abs(r.V), 'V')} · ${fmt(Math.abs(c.type === 'battery' ? r.output : r.I), 'A')}`;
    if (h.term != null && TYPES[c.type].terms === 2) html += `<br><small>uç ${c.type === 'battery' ? (h.term === 0 ? '+' : '−') : h.term + 1}</small>`;
  }
  tip.innerHTML = html;
  tip.style.left = `${h.clientX - rect.left + 14}px`;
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
  if (p.stage === 1) {
    box.innerHTML = '<b>Voltmetre</b><span>Şimdi siyah probu (referans) koyun.</span>';
  } else {
    box.innerHTML = `<b>Voltmetre</b><span class="big">${fmt(p.V, 'V')}</span><span>${p.a.name} (kırmızı) − ${p.b.name} (siyah)</span>`;
  }
}

let statusTimer;
function setStatus(msg) {
  const s = $('#status');
  s.textContent = msg;
  s.classList.add('show');
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => s.classList.remove('show'), 4500);
}

function toast(msg, kind = '') {
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 6000);
}

function setMode(mode) {
  view.setMode(mode);
  document.querySelectorAll('#modes button').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  const msgs = {
    select: 'Seç / Taşı: bileşene tıklayın veya sürükleyin.',
    wire: 'Kablo çek: ilk terminale (metal uç) tıklayın.',
    probe: 'Voltmetre: ölçmek istediğiniz iki noktaya sırayla tıklayın.',
  };
  setStatus(msgs[mode]);
  showProbe(null);
}

// ------------------------------------------------------------------ olaylar

$('#spec-form').addEventListener('submit', (e) => {
  e.preventDefault();
  generate();
});
$('#add-row').addEventListener('click', () => addRow());
document.querySelectorAll('input[name="topology"]').forEach((r) => r.addEventListener('change', updateTopologyUI));
document.querySelectorAll('#modes button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
document.querySelectorAll('#adders button').forEach((b) => b.addEventListener('click', () => addComponent(b.dataset.add)));
$('#t-flow').addEventListener('change', (e) => view.setFlowVisible(e.target.checked));
$('#t-labels').addEventListener('change', (e) => view.setLabelsVisible(e.target.checked));
$('#t-volt').addEventListener('change', (e) => view.setVoltageColors(e.target.checked));
$('#fit').addEventListener('click', () => view.fitView());

const presetList = $('#preset-list');
PRESETS.forEach((p) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chip';
  b.textContent = p.name;
  b.addEventListener('click', () => loadPreset(p));
  presetList.appendChild(b);
});

window.addEventListener('keydown', (e) => {
  if (e.target.closest('input, select, textarea')) return;
  if (e.key === 'Escape') {
    view.cancel();
    if (view.mode === 'select') view.select(null);
  } else if (e.key === 'Delete' || e.key === 'Backspace') {
    deleteSelected();
  } else if (e.key === 'r' || e.key === 'R') {
    rotateSelected();
  } else if (e.key === 'f' || e.key === 'F') {
    view.fitView();
  } else if (e.key === '1') setMode('select');
  else if (e.key === '2') setMode('wire');
  else if (e.key === '3') setMode('probe');
  else if (e.key === ' ' && view.selected?.kind === 'comp') {
    const c = circuit.getComponent(view.selected.id);
    if (c?.type === 'switch') {
      e.preventDefault();
      toggleSwitch(c.id);
    }
  }
});

// ------------------------------------------------------------------ masaüstü (Electron): kaydet / aç

async function saveCircuit() {
  if (!window.devre) return;
  if (!circuit || circuit.components.length === 0) return toast('Kaydedilecek bir devre yok.', 'bad');
  try {
    const json = JSON.stringify({ app: 'devre-3b', version: 1, circuit: circuit.toJSON() }, null, 2);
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
    const loaded = parseCircuitFile(r.content);
    circuit = loaded;
    view.setCircuit(circuit);
    $('#empty').hidden = true;
    update();
    toast(`Açıldı: ${r.filePath}`);
  } catch (e) {
    toast(`Dosya açılamadı: ${e.message}`, 'bad');
  }
}

function parseCircuitFile(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('dosya geçerli bir devre dosyası değil');
  }
  const c = data?.circuit;
  if (data?.app !== 'devre-3b' || !c || !Array.isArray(c.components) || !Array.isArray(c.wires)) {
    throw new Error('dosya geçerli bir devre dosyası değil');
  }
  const ids = new Set();
  for (const comp of c.components) {
    if (!TYPES[comp?.type] || typeof comp.id !== 'string' || !comp.pos || !Number.isFinite(comp.pos.x) || !Number.isFinite(comp.pos.z)) {
      throw new Error('bileşen verisi bozuk');
    }
    ids.add(comp.id);
  }
  for (const w of c.wires) {
    if (!ids.has(w?.a?.id) || !ids.has(w?.b?.id)) throw new Error('kablo verisi bozuk');
  }
  return Circuit.fromJSON(c);
}

if (window.devre) {
  $('#fileops').hidden = false;
  $('#btn-save').addEventListener('click', saveCircuit);
  $('#btn-open').addEventListener('click', openCircuit);
  window.devre.onMenu((action) => {
    if (action === 'save') saveCircuit();
    else if (action === 'open') openCircuit();
    else if (action === 'fit') view.fitView();
  });
}

// Başlangıç: ilk hazır örnek ile aç
loadPreset(PRESETS[3]);
setStatus('Hoş geldiniz! Soldan kendi devrenizi oluşturun ya da bu örnekle oynayın.');
window.__app = { get circuit() { return circuit; }, view };
