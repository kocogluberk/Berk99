// "Fotoğraftan devre kur" penceresi. İki yol:
//  1) Otomatik: fotoğraf, kullanıcının kendi API anahtarıyla Claude'a gönderilir; parça listesi gelir.
//  2) Yarı otomatik (çevrimdışı): breadboard'un 4 köşe deliği işaretlenir (kalibrasyon); parçaların
//     bacakları ve kablolar fotoğraf üzerinde tıklanarak deliklere atanır.
// Her iki durumda da liste tabloda düzeltilir, sonra "Devreyi kur" ile simülasyona aktarılır.
import { PHOTO_TYPES, TYPE_OF, computeHomography, applyH, invertH, calibrationHoles, holeAt, holePos, buildFromSpec, recognitionPrompt, RECOGNITION_SCHEMA, emptySpec } from '../photo/spec.js';
import { breadboardLayout } from '../parts/breadboard.js';
import { ICON } from './icons.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const MAX_SIDE = 1568;

let modal = null;
const S = {
  spec: emptySpec(),
  img: null, // { el: HTMLImageElement, w, h, b64, type }
  cal: [], // fotoğraftaki 4 tıklama
  H: null, // tahta düzlemi → fotoğraf
  Hi: null, // fotoğraf → tahta düzlemi
  pick: null, // { kind: 'leg', p, l } | { kind: 'wire', w, end }
  calibrating: false,
  warnings: [],
};

function close() {
  if (modal) modal.hidden = true;
}

function ensureModal() {
  if (modal) return modal;
  modal = document.createElement('div');
  modal.className = 'modal';
  modal.hidden = true;
  document.body.appendChild(modal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal || e.target.closest('.ds-close')) close();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hidden) {
      if (S.pick || S.calibrating) {
        S.pick = null;
        S.calibrating = false;
        hint();
        draw();
      } else close();
    }
  });
  return modal;
}

/** Görüntüyü en fazla 1568 px'e küçültüp JPEG base64'e çevir */
function loadImage(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('Dosya okunamadı'));
    fr.onload = () => {
      const el = new Image();
      el.onerror = () => reject(new Error('Görüntü açılamadı'));
      el.onload = () => {
        const k = Math.min(1, MAX_SIDE / Math.max(el.naturalWidth, el.naturalHeight));
        const w = Math.round(el.naturalWidth * k);
        const h = Math.round(el.naturalHeight * k);
        const cv = document.createElement('canvas');
        cv.width = w;
        cv.height = h;
        cv.getContext('2d').drawImage(el, 0, 0, w, h);
        const url = cv.toDataURL('image/jpeg', 0.9);
        const out = new Image();
        out.onload = () => resolve({ el: out, w, h, b64: url.split(',')[1], type: 'image/jpeg' });
        out.src = url;
      };
      el.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

const size = () => (S.spec.breadboard === 'full' ? 'full' : 'half');
const $ = (s) => modal.querySelector(s);

function hint(text) {
  const el = $('.ph-hint');
  if (!el) return;
  if (text) el.textContent = text;
  else if (!S.img) el.textContent = 'Önce devrenin fotoğrafını seç (breadboard’u yukarıdan, iyi ışıkta çek).';
  else if (S.calibrating) el.textContent = `Kalibrasyon: fotoğrafta ${calibrationHoles(size())[S.cal.length].name.toUpperCase()} deliğine tıkla (${S.cal.length + 1}/4). Esc: iptal.`;
  else if (S.pick) el.textContent = 'Şimdi fotoğrafta o bacağın/kablonun takıldığı deliğe tıkla. Esc: iptal.';
  else if (!S.H) el.textContent = 'İsteğe bağlı: “Köşeleri işaretle” ile breadboard’u hizala; sonra tablodaki işaret düğmeleriyle delikleri fotoğraftan seçebilirsin.';
  else el.textContent = 'Hizalandı. İşaret düğmesiyle bacakları fotoğraftan seç; işaretler fotoğrafın üstünde görünür.';
}

function draw() {
  const cv = $('.ph-canvas');
  if (!cv || !S.img) return;
  cv.width = S.img.w;
  cv.height = S.img.h;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, cv.width, cv.height);
  const r = Math.max(4, S.img.w / 220);
  g.lineWidth = Math.max(1.5, r / 3);
  g.font = `${Math.round(r * 2.6)}px system-ui, sans-serif`;
  // kalibrasyon noktaları
  S.cal.forEach(([u, v], i) => {
    g.strokeStyle = '#ffd34d';
    g.beginPath();
    g.arc(u, v, r * 1.6, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#ffd34d';
    g.fillText(calibrationHoles(size())[i].name.toUpperCase(), u + r * 2, v - r * 2);
  });
  if (S.H) {
    // tüm delikleri soluk göster (hizalamayı gözle doğrulamak için)
    g.fillStyle = 'rgba(95,176,255,0.35)';
    for (const t of breadboardLayout(size()).terms) {
      const [u, v] = applyH(S.H, [t.x, t.z]);
      g.beginPath();
      g.arc(u, v, r * 0.35, 0, Math.PI * 2);
      g.fill();
    }
    const pt = (ep) => {
      const p = holePos(size(), ep);
      return p ? applyH(S.H, [p.x, p.z]) : null;
    };
    // kablolar
    for (const w of S.spec.wires) {
      const a = pt(w.a);
      const b = pt(w.b);
      if (a && b) {
        g.strokeStyle = 'rgba(255,211,77,0.9)';
        g.beginPath();
        g.moveTo(a[0], a[1]);
        g.lineTo(b[0], b[1]);
        g.stroke();
      }
    }
    // parça bacakları
    S.spec.parts.forEach((p, k) => {
      const pts = (p.legs || []).map(pt);
      g.strokeStyle = '#7c7aff';
      g.fillStyle = '#7c7aff';
      const ok = pts.filter(Boolean);
      if (ok.length > 1) {
        g.beginPath();
        g.moveTo(ok[0][0], ok[0][1]);
        for (const q of ok.slice(1)) g.lineTo(q[0], q[1]);
        g.stroke();
      }
      pts.forEach((q, i) => {
        if (!q) return;
        g.beginPath();
        g.arc(q[0], q[1], r, 0, Math.PI * 2);
        g.fill();
        if (i === 0) {
          g.fillStyle = '#fff';
          g.fillText(p.id || `P${k + 1}`, q[0] + r * 1.4, q[1] - r * 1.2);
          g.fillStyle = '#7c7aff';
        }
      });
    });
  }
}

function tablesHTML() {
  const typeOpts = (sel) => PHOTO_TYPES.map((t) => `<option value="${t.type}" ${t.type === sel ? 'selected' : ''}>${esc(t.label)}</option>`).join('');
  const parts = S.spec.parts
    .map((p, k) => {
      const T = TYPE_OF[p.type] || PHOTO_TYPES[0];
      const legs = T.legs
        .map((ln, i) => {
          const active = S.pick?.kind === 'leg' && S.pick.p === k && S.pick.l === i;
          return `<span class="ph-leg"><small>${esc(ln)}</small><input type="text" data-p="${k}" data-l="${i}" value="${esc(p.legs?.[i] || '')}" placeholder="ör. c12" spellcheck="false"/><button type="button" class="small ph-pick ${active ? 'on' : ''}" data-p="${k}" data-l="${i}" title="Fotoğraftan seç" ${S.H ? '' : 'disabled'}>${ICON.pin}</button></span>`;
        })
        .join('');
      return `<div class="ph-part"><div class="ph-prow"><b>${esc(p.id)}</b><select data-pt="${k}">${typeOpts(p.type)}</select>
        <input type="text" class="ph-val" data-pv="${k}" value="${esc(p.value || '')}" placeholder="değer (220, 10k, 100u)"/>
        ${p.type === 'led' ? `<input type="text" class="ph-col" data-pc="${k}" value="${esc(p.color || '')}" placeholder="renk"/>` : ''}
        <button type="button" class="small danger" data-pdel="${k}" title="Sil">${ICON.close}</button></div><div class="ph-legs">${legs}</div></div>`;
    })
    .join('');
  const wires = S.spec.wires
    .map(
      (w, k) => `<div class="ph-wire"><b>K${k + 1}</b>${['a', 'b']
        .map((end) => {
          const active = S.pick?.kind === 'wire' && S.pick.w === k && S.pick.end === end;
          return `<input type="text" data-w="${k}" data-e="${end}" value="${esc(w[end] || '')}" placeholder="${end === 'a' ? 'uç 1' : 'uç 2'}" spellcheck="false"/><button type="button" class="small ph-pick ${active ? 'on' : ''}" data-w="${k}" data-e="${end}" title="Fotoğraftan seç" ${S.H ? '' : 'disabled'}>${ICON.pin}</button>`;
        })
        .join('')}<input type="text" class="ph-col" data-wc="${k}" value="${esc(w.color || '')}" placeholder="renk"/><button type="button" class="small danger" data-wdel="${k}">${ICON.close}</button></div>`,
    )
    .join('');
  return `<h3>Parçalar (${S.spec.parts.length})</h3>${parts || '<p class="muted">Henüz parça yok.</p>'}<button type="button" class="small ph-addp">+ Parça</button>
    <h3>Kablolar (${S.spec.wires.length})</h3>${wires || '<p class="muted">Henüz kablo yok.</p>'}<button type="button" class="small ph-addw">+ Kablo</button>
    <p class="hint">Uçlar: delik <code>c12</code>, ray <code>top+</code> <code>top-</code> <code>bot+</code> <code>bot-</code>, kart pini <code>board:13</code> <code>board:GND</code>, başka parçanın bacağı <code>P2.1</code>.</p>`;
}

function renderTables() {
  const box = $('.ph-tables');
  const y = box.scrollTop;
  box.innerHTML = tablesHTML();
  box.scrollTop = y;
  const P = S.spec.parts;
  box.querySelectorAll('[data-pt]').forEach((el) =>
    el.addEventListener('change', () => {
      const p = P[+el.dataset.pt];
      p.type = el.value;
      p.legs = Array(TYPE_OF[p.type].legs.length).fill('');
      renderTables();
      draw();
    }),
  );
  box.querySelectorAll('[data-pv]').forEach((el) => el.addEventListener('input', () => (P[+el.dataset.pv].value = el.value)));
  box.querySelectorAll('[data-pc]').forEach((el) => el.addEventListener('input', () => (P[+el.dataset.pc].color = el.value)));
  box.querySelectorAll('input[data-l]').forEach((el) =>
    el.addEventListener('change', () => {
      const p = P[+el.dataset.p];
      p.legs[+el.dataset.l] = el.value.trim();
      draw();
    }),
  );
  box.querySelectorAll('input[data-w]').forEach((el) =>
    el.addEventListener('change', () => {
      S.spec.wires[+el.dataset.w][el.dataset.e] = el.value.trim();
      draw();
    }),
  );
  box.querySelectorAll('[data-wc]').forEach((el) => el.addEventListener('input', () => (S.spec.wires[+el.dataset.wc].color = el.value)));
  box.querySelectorAll('[data-pdel]').forEach((el) =>
    el.addEventListener('click', () => {
      P.splice(+el.dataset.pdel, 1);
      renderTables();
      draw();
    }),
  );
  box.querySelectorAll('[data-wdel]').forEach((el) =>
    el.addEventListener('click', () => {
      S.spec.wires.splice(+el.dataset.wdel, 1);
      renderTables();
      draw();
    }),
  );
  box.querySelectorAll('.ph-pick').forEach((el) =>
    el.addEventListener('click', () => {
      S.pick = el.dataset.w != null ? { kind: 'wire', w: +el.dataset.w, end: el.dataset.e } : { kind: 'leg', p: +el.dataset.p, l: +el.dataset.l };
      S.calibrating = false;
      renderTables();
      hint();
    }),
  );
  box.querySelector('.ph-addp').addEventListener('click', () => {
    let n = P.length + 1;
    while (P.some((p) => p.id === `P${n}`)) n++;
    P.push({ id: `P${n}`, type: 'resistor', value: '', color: '', legs: ['', ''] });
    renderTables();
  });
  box.querySelector('.ph-addw').addEventListener('click', () => {
    S.spec.wires.push({ a: '', b: '', color: '' });
    renderTables();
  });
}

function onCanvasClick(e) {
  if (!S.img) return;
  const cv = e.currentTarget;
  const rect = cv.getBoundingClientRect();
  const u = ((e.clientX - rect.left) / rect.width) * S.img.w;
  const v = ((e.clientY - rect.top) / rect.height) * S.img.h;
  if (S.calibrating) {
    S.cal.push([u, v]);
    if (S.cal.length === 4) {
      const holes = calibrationHoles(size());
      S.H = computeHomography(
        holes.map((h) => [h.x, h.z]),
        S.cal,
      );
      S.Hi = S.H && invertH(S.H);
      S.calibrating = false;
      if (!S.H || !S.Hi) {
        S.cal = [];
        S.H = null;
        hint('Hizalama başarısız: dört nokta aynı doğru üzerinde olmamalı. Tekrar dene.');
      } else {
        hint();
        renderTables();
      }
    } else hint();
    draw();
    return;
  }
  if (S.pick && S.Hi) {
    const [x, z] = applyH(S.Hi, [u, v]);
    const name = holeAt(size(), x, z, 0.35);
    if (!name) {
      hint('Oraya yakın bir delik bulunamadı; deliğin tam üstüne tıkla (ya da kalibrasyonu yenile).');
      return;
    }
    if (S.pick.kind === 'leg') {
      const p = S.spec.parts[S.pick.p];
      p.legs[S.pick.l] = name;
      // sıradaki boş bacağa geç
      const next = p.legs.findIndex((l, i) => i > S.pick.l && !l);
      S.pick = next >= 0 ? { kind: 'leg', p: S.pick.p, l: next } : null;
    } else {
      S.spec.wires[S.pick.w][S.pick.end] = name;
      S.pick = S.pick.end === 'a' && !S.spec.wires[S.pick.w].b ? { kind: 'wire', w: S.pick.w, end: 'b' } : null;
    }
    renderTables();
    hint();
    draw();
  }
}

/**
 * @param opts { load(circuit), toast(msg, kind) }
 */
export function openPhoto(opts = {}) {
  const m = ensureModal();
  const vision = window.devre?.vision;
  m.innerHTML = `<div class="modal-card ph-card" role="dialog" aria-modal="true" aria-label="Fotoğraftan devre kur">
    <div class="modal-head"><h2>${ICON.camera} Fotoğraftan devre kur</h2><button class="ds-close" title="Kapat (Esc)">${ICON.close}</button></div>
    <div class="ph-body">
      <div class="ph-left">
        <div class="ph-toolbar">
          <label class="small btn-file">${ICON.camera} Fotoğraf seç<input type="file" accept="image/*" class="ph-file" hidden/></label>
          <label class="pfield">Breadboard<select class="ph-bb"><option value="half">Yarım (30 sütun)</option><option value="full">Tam (63 sütun)</option><option value="none">Yok</option></select></label>
          <label class="pfield">Kart<select class="ph-board"><option value="none">Yok</option><option value="uno">Arduino Uno</option><option value="nano">Arduino Nano</option></select></label>
          <button type="button" class="small ph-cal">${ICON.ruler} Köşeleri işaretle</button>
        </div>
        <p class="ph-hint hint"></p>
        <div class="ph-stage">${S.img ? '' : '<div class="ph-empty">Fotoğraf yok</div>'}<canvas class="ph-canvas"></canvas></div>
      </div>
      <div class="ph-right">
        <div class="ph-auto"></div>
        <div class="ph-notes"></div>
        <div class="ph-tables"></div>
        <div class="ph-build"><button type="button" class="primary ph-go">${ICON.bolt} Devreyi kur</button><span class="muted">Mevcut devre değişir; Ctrl+Z ile geri alınabilir.</span></div>
        <ul class="ph-warn"></ul>
      </div>
    </div></div>`;
  m.hidden = false;
  $('.ph-bb').value = S.spec.breadboard || 'half';
  $('.ph-board').value = S.spec.board || 'none';

  const showImg = () => {
    const st = $('.ph-stage');
    st.querySelector('.ph-empty')?.remove();
    st.querySelector('img')?.remove();
    if (S.img) st.prepend(S.img.el);
    draw();
  };
  if (S.img) showImg();
  $('.ph-file').addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      S.img = await loadImage(f);
      S.cal = [];
      S.H = S.Hi = null;
      showImg();
      hint();
      renderTables();
    } catch (err) {
      opts.toast?.(err.message, 'bad');
    }
  });
  $('.ph-bb').addEventListener('change', (e) => {
    S.spec.breadboard = e.target.value;
    S.cal = [];
    S.H = S.Hi = null;
    hint();
    renderTables();
    draw();
  });
  $('.ph-board').addEventListener('change', (e) => (S.spec.board = e.target.value));
  $('.ph-cal').addEventListener('click', () => {
    if (!S.img) return hint();
    if (S.spec.breadboard === 'none') return hint('Breadboard “Yok” seçiliyken hizalama gerekmez.');
    S.cal = [];
    S.H = S.Hi = null;
    S.calibrating = true;
    S.pick = null;
    hint();
    draw();
  });
  $('.ph-canvas').addEventListener('click', onCanvasClick);

  // otomatik tanıma bölümü
  const auto = $('.ph-auto');
  const renderAuto = async () => {
    if (!vision) {
      auto.innerHTML = '<p class="hint">' + ICON.robot + ' Otomatik tanıma (Claude) <b>masaüstü sürümünde</b> çalışır. Burada yarı otomatik modu kullanabilirsin.</p>';
      return;
    }
    const has = await vision.hasKey();
    auto.innerHTML = has
      ? `<div class="ph-autorow"><button type="button" class="primary small ph-rec">Claude ile tanı</button><button type="button" class="small link ph-forget">anahtarı sil</button></div>
         <p class="hint">Fotoğraf, senin Anthropic hesabına gönderilir (fotoğraf başına birkaç kuruşluk kullanım ücreti). Sonucu aşağıda kontrol edip düzelt.</p>`
      : `<p class="hint">${ICON.robot} <b>Otomatik tanıma</b> için kendi Anthropic API anahtarın gerekir (console.anthropic.com → API Keys). Anahtar bu bilgisayarda şifreli saklanır, başka yere gönderilmez. Kullanım fotoğraf başına birkaç kuruştur.</p>
         <div class="ph-autorow"><input type="password" class="ph-key" placeholder="sk-ant-…" autocomplete="off"/><button type="button" class="small ph-savekey">Kaydet</button></div>`;
    auto.querySelector('.ph-savekey')?.addEventListener('click', async () => {
      const r = await vision.setKey(auto.querySelector('.ph-key').value);
      if (!r.ok) return opts.toast?.(r.message, 'bad');
      opts.toast?.('Anahtar kaydedildi.', 'ok');
      renderAuto();
    });
    auto.querySelector('.ph-forget')?.addEventListener('click', async () => {
      await vision.clearKey();
      renderAuto();
    });
    auto.querySelector('.ph-rec')?.addEventListener('click', async (e) => {
      if (!S.img) return opts.toast?.('Önce bir fotoğraf seç.', 'bad');
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = '⏳ Tanınıyor… (30–90 sn)';
      const r = await vision.recognize({ imageB64: S.img.b64, mediaType: S.img.type, prompt: recognitionPrompt(), schema: RECOGNITION_SCHEMA });
      btn.disabled = false;
      btn.textContent = 'Claude ile tanı';
      if (!r.ok) return opts.toast?.(r.message, 'bad');
      S.spec = { ...emptySpec(), ...r.spec };
      S.spec.parts = (S.spec.parts || []).map((p) => ({ ...p, legs: (p.legs || []).slice(0, TYPE_OF[p.type]?.legs.length || 0) }));
      $('.ph-bb').value = S.spec.breadboard;
      $('.ph-board').value = S.spec.board;
      if (S.spec.breadboard === 'none') S.H = S.Hi = null;
      $('.ph-notes').innerHTML = S.spec.notes ? `<div class="ls-box note"><b>${ICON.pin} Tanıma notları</b><div>${esc(S.spec.notes)}</div></div>` : '';
      opts.toast?.(`${S.spec.parts.length} parça, ${S.spec.wires.length} kablo tanındı. Kontrol edip “Devreyi kur”.`, 'ok');
      renderTables();
      draw();
    });
  };
  renderAuto();

  $('.ph-go').addEventListener('click', () => {
    const { circuit, warnings, placed, offboard } = buildFromSpec(S.spec);
    S.warnings = warnings;
    $('.ph-warn').innerHTML = warnings.map((w) => `<li>${ICON.warn} ${esc(w)}</li>`).join('');
    if (!circuit.components.length) return opts.toast?.('Kurulacak bir şey yok: parça ya da kart ekle.', 'bad');
    opts.load?.(circuit);
    opts.toast?.(`Devre kuruldu: ${placed} parça breadboard’a takıldı${offboard ? `, ${offboard} parça kenara kondu ve kablolandı` : ''}.${warnings.length ? ` ${warnings.length} uyarı var.` : ''}`, warnings.length ? 'bad' : 'ok');
    if (!warnings.length) close();
  });

  hint();
  renderTables();
  draw();
}
