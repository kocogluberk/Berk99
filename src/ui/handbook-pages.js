// El Kitabı araç sayfaları: canlı şemalar, malzeme tanıma, hesap araçları, usta sınavı, ölçüm raporu, yer imleri ve notlar.
// handbook-panel.js bir sayfa açılınca yükler.
import { CHAPTERS, loadAll } from '../handbook/index.js';
import { LIVE } from '../handbook/live-list.js';
import { GALLERY } from '../handbook/gallery.js';
import { hbState, hbSave } from '../handbook/state.js';
import { bindLive, stopLive } from '../handbook/blocks-extra.js';
import * as M from '../handbook/measure.js';
import { reportHtml, reportDocx } from '../export/report.js';
import { toBase64 } from '../pcb/zip.js';
import { esc, blocksHTML, bindCalcs, EXTRA_BLOCKS } from './blocks.js';
import { artUrl } from './menu-art.js';
import { ICON } from './icons.js';
import { runQuiz, shuffle } from './handbook-quiz.js';

const chNo = (id) => CHAPTERS.findIndex((c) => c.id === id) + 1;
const chTitle = (id, t) => `${chNo(id)}. ${t(CHAPTERS.find((c) => c.id === id).title)}`;

/** @param x { t, toast, print(html, name), save(o), back(), openChapter(id, sec) } */
const head = (host, x, title, sub) => {
  host.innerHTML = `<div class="hb-top"><button type="button" class="small ghost hb-back">${ICON.back} ${esc(x.t('Kitaba dön'))}</button></div>
    <div class="hb-head"><div><h2 class="ls-title">${esc(x.t(title))}</h2><p class="hint">${esc(x.t(sub))}</p></div></div><div class="hb-page"></div>`;
  host.querySelector('.hb-back').addEventListener('click', x.back);
  return host.querySelector('.hb-page');
};

// ---------------------------------------------------------------- canlı şemalar

function live(host, x, id) {
  const p = head(host, x, 'Canlı şemalar', 'Anahtarlara bas, gerilimi izle, multimetreyle ölç. Arıza avında devreye gizli bir arıza konur; ölçerek bulursun.');
  const done = (() => {
    try {
      return JSON.parse(localStorage.getItem('devre3b.hb.live') || '{}') || {};
    } catch {
      return {};
    }
  })();
  p.innerHTML = `<div class="hp-live"><div class="hp-list" role="tablist" aria-label="${esc(x.t('Canlı şemalar'))}">${LIVE.map((l) => `<button type="button" role="tab" data-l="${l.id}"><b>${esc(l.title)}</b>${done[l.id]?.found?.length ? `<span>${ICON.bug} ${done[l.id].found.length}</span>` : ''}</button>`).join('')}</div><div class="hp-stage"></div></div>`;
  const st = p.querySelector('.hp-stage');
  const open = (l) => {
    stopLive();
    p.querySelectorAll('[data-l]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.l === l)));
    st.innerHTML = EXTRA_BLOCKS.live({ live: l });
    bindLive(st, { t: x.t });
  };
  p.querySelectorAll('[data-l]').forEach((b) => b.addEventListener('click', () => open(b.dataset.l)));
  open(LIVE.some((l) => l.id === id) ? id : LIVE[0].id);
}

// ---------------------------------------------------------------- malzeme tanıma

function gallery(host, x) {
  const p = head(host, x, 'Malzeme tanıma', 'Sahada karşına çıkan aletler ve malzemeler: nasıl görünür, nerede kullanılır?');
  const all = Object.values(GALLERY).flatMap((g) => g.items.map((i) => ({ ...i, g })));
  p.innerHTML = `<div class="hp-row"><button type="button" class="primary hp-quiz">${ICON.exam} ${esc(x.t('Resimden tanı: 15 soru'))}</button></div>${Object.keys(GALLERY).map((k) => EXTRA_BLOCKS.gallery({ gallery: k })).join('')}`;
  const start = () => {
    const pick = shuffle(all).slice(0, 15);
    const items = pick.map((q) => {
      const near = shuffle(q.g.items.filter((i) => i.id !== q.id));
      const far = shuffle(all.filter((i) => i.g !== q.g));
      const o = shuffle([q, ...[...near, ...far].slice(0, 3)]);
      return { q: 'Bu nedir?', o: o.map((i) => i.name), a: o.indexOf(q), why: `**${q.name}.** ${q.text}`, img: artUrl(q.id) };
    });
    runQuiz(host, { title: x.t('Malzeme tanıma'), items, t: x.t, onExit: () => gallery(host, x), again: start });
  };
  p.querySelector('.hp-quiz').addEventListener('click', start);
}

// ---------------------------------------------------------------- hesap araçları

async function calcs(host, x) {
  const p = head(host, x, 'Hesap araçları', 'Kitaptaki bütün hesap araçları bir arada. Bir bölümde nasıl kullanıldığını görmek için başlığın altındaki bağlantıya bas.');
  p.innerHTML = `<p class="hint">${esc(x.t('Bölüm yükleniyor…'))}</p>`;
  const all = await loadAll();
  if (!p.isConnected) return;
  const list = all.flatMap(([c, d]) => d.sections.flatMap((s) => s.blocks.filter((b) => b.calc).map((b) => ({ c, s, b }))));
  p.innerHTML = `<label class="pj-search hp-find"><span aria-hidden="true">${ICON.search}</span><input type="search" placeholder="${esc(x.t('Hesap ara… (ör. gerilim düşümü, motor)'))}" autocomplete="off"/></label><div class="hp-calcs">${list
    .map((k, i) => `<section data-i="${i}">${blocksHTML([k.b])}<button type="button" class="hp-link" data-c="${k.c.id}" data-s="${k.s.id}">${esc(chTitle(k.c.id, x.t))} › ${esc(k.s.title)}</button></section>`)
    .join('')}</div>`;
  p.querySelectorAll('section').forEach((el, i) => bindCalcs(el, [list[i].b]));
  p.querySelectorAll('.hp-link').forEach((b) => b.addEventListener('click', () => x.openChapter(b.dataset.c, b.dataset.s)));
  p.querySelector('input[type="search"]').addEventListener('input', (e) => {
    const w = x.fold(e.target.value).split(/\s+/).filter(Boolean);
    p.querySelectorAll('section').forEach((el, i) => {
      const s = x.fold(`${list[i].b.calc.title} ${list[i].s.title} ${list[i].c.title} ${list[i].b.calc.inputs.map((q) => q.label).join(' ')}`);
      el.hidden = !w.every((q) => s.includes(q));
    });
  });
}

// ---------------------------------------------------------------- usta sınavı

async function exam(host, x) {
  const S = hbState();
  const p = head(host, x, 'Usta sınavı', 'Kitabın bütün bölümlerinden karışık sorular. Sonuç sınavın sonunda açıklamalarla gösterilir.');
  p.innerHTML = `<p class="hint">${esc(x.t('Bölüm yükleniyor…'))}</p>`;
  const all = (await loadAll()).filter(([, d]) => d.quiz);
  if (!p.isConnected) return;
  const total = all.reduce((a, [, d]) => a + d.quiz.length, 0);
  const best = S.quiz.usta?.best;
  p.innerHTML = `<form class="hp-exam">
      <fieldset><legend>${esc(x.t('Soru sayısı'))}</legend>${[20, 40, 60].map((n) => `<label class="chk"><input type="radio" name="n" value="${n}"${n === 40 ? ' checked' : ''}/> <span>${n}</span></label>`).join('')}</fieldset>
      <fieldset><legend>${esc(x.t('Bölümler'))}</legend><label class="chk"><input type="checkbox" class="hp-all" checked/> <span>${esc(x.t('Hepsi'))} (${total} ${esc(x.t('soru'))})</span></label>
        <div class="hp-chs">${all.map(([c, d]) => `<label class="chk"><input type="checkbox" name="c" value="${c.id}" checked/> <span>${esc(chTitle(c.id, x.t))} <em>${d.quiz.length}</em></span></label>`).join('')}</div></fieldset>
      <label class="chk"><input type="checkbox" name="time" checked/> <span>${esc(x.t('Süreli (soru başına 1,5 dakika)'))}</span></label>
      <div class="hp-row"><button type="submit" class="primary">${esc(x.t('Sınava başla'))}</button>${best !== undefined ? `<span class="hint">${esc(x.t('En iyi sonucun'))}: %${best}</span>` : ''}</div>
    </form>`;
  const form = p.querySelector('form');
  const boxes = [...form.querySelectorAll('[name="c"]')];
  const allBox = form.querySelector('.hp-all');
  const sync = () => {
    allBox.checked = boxes.every((b) => b.checked);
    allBox.indeterminate = !allBox.checked && boxes.some((b) => b.checked);
    form.querySelector('[type="submit"]').disabled = !boxes.some((b) => b.checked);
  };
  allBox.addEventListener('change', () => {
    boxes.forEach((b) => (b.checked = allBox.checked));
    sync();
  });
  boxes.forEach((b) => b.addEventListener('change', sync));
  let run = null;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const n = Number(new FormData(form).get('n'));
    const timed = form.elements.time.checked;
    const pool = all.filter(([c]) => boxes.find((b) => b.value === c.id).checked);
    const start = () => {
      // her bölümden dengeli: sırayla birer soru çek
      const qs = shuffle(pool).map(([c, d]) => shuffle(d.quiz).map((q) => ({ ...q, c: c.id, ct: chTitle(c.id, x.t) })));
      const items = [];
      for (let k = 0; items.length < n && qs.some((l) => l[k]); k++) for (const l of qs) if (l[k] && items.length < n) items.push(l[k]);
      run?.stop();
      run = runQuiz(host, {
        title: x.t('Usta sınavı'),
        items: shuffle(items),
        exam: true,
        minutes: timed ? items.length * 1.5 : 0,
        t: x.t,
        onDone: (pct) => {
          if (pool.length !== all.length) return; // seçme bölümlerle çözülen sınav "en iyi"yi değiştirmez
          S.quiz.usta = { best: Math.max(pct, S.quiz.usta?.best ?? 0), n: (S.quiz.usta?.n || 0) + 1 };
          hbSave();
        },
        onExit: () => exam(host, x),
        openChapter: (id) => x.openChapter(id),
        again: start,
      });
    };
    start();
  });
}

// ---------------------------------------------------------------- yer imleri ve notlar

async function marks(host, x) {
  const S = hbState();
  const p = head(host, x, 'Yer imleri ve notlar', 'İşaretlediğin kısımlar ve yazdığın notlar bu cihazda saklanır.');
  const all = new Map((await loadAll()).map(([c, d]) => [c.id, d]));
  if (!p.isConnected) return;
  const keys = [...new Set([...S.marks, ...Object.keys(S.notes)])]
    .map((k) => {
      const [c, s] = k.split('/');
      const sec = all.get(c)?.sections.find((q) => q.id === s);
      return sec && { k, c, s, sec };
    })
    .filter(Boolean)
    .sort((a, b) => chNo(a.c) - chNo(b.c));
  p.innerHTML = keys.length
    ? `<ul class="hp-marks">${keys.map((q) => `<li data-k="${q.k}"><button type="button" class="hp-link">${S.marks.includes(q.k) ? ICON.starfill : ICON.note} <span>${esc(chTitle(q.c, x.t))} › <b>${esc(q.sec.title)}</b></span></button>${S.notes[q.k] ? `<p>${esc(S.notes[q.k])}</p>` : ''}<button type="button" class="small ghost hp-del" aria-label="${esc(x.t('Listeden çıkar'))}: ${esc(q.sec.title)}">${ICON.trash}</button></li>`).join('')}</ul>`
    : `<p class="hint dv-empty">${esc(x.t('Henüz yer imi ya da not yok. Bir bölümü açıp başlığın yanındaki yıldıza ya da kaleme bas.'))}</p>`;
  p.querySelectorAll('li').forEach((li) => {
    const [c, s] = li.dataset.k.split('/');
    li.querySelector('.hp-link').addEventListener('click', () => x.openChapter(c, s));
    li.querySelector('.hp-del').addEventListener('click', () => {
      S.marks = S.marks.filter((m) => m !== li.dataset.k);
      const old = S.notes[li.dataset.k];
      delete S.notes[li.dataset.k];
      hbSave();
      marks(host, x);
      if (old) x.toast(x.t('Not ve yer imi silindi'));
    });
  });
}

// ---------------------------------------------------------------- ölçüm raporu

const RKEY = 'devre3b.hb.report';
const loadReport = () => {
  try {
    const v = JSON.parse(localStorage.getItem(RKEY));
    const e = M.emptyReport();
    if (v && Array.isArray(v.circuits) && Array.isArray(v.rcds)) return { ...e, ...v, vis: e.vis.map((_, i) => v.vis?.[i] || ''), circuits: v.circuits.map((c) => ({ ...M.emptyCircuit(), ...c })), rcds: v.rcds.map((c) => ({ ...M.emptyRcd(), ...c })) };
  } catch {
    /* bozuk kayıt */
  }
  return { ...M.emptyReport(), date: new Date().toLocaleDateString('tr-TR') };
};

function measure(host, x) {
  const T = (s) => esc(x.t(s));
  const r = loadReport();
  const p = head(host, x, 'Ölçüm raporu', 'Ölçtüğün değerleri yaz; sınırlarla karşılaştırılır, sonuç PDF ya da Word olarak alınır. Alet üst sınırı için “>500” yazabilirsin.');
  const save = () => {
    try {
      localStorage.setItem(RKEY, JSON.stringify(r));
    } catch {
      /* depolama yok */
    }
  };
  const inp = (path, v, o = {}) => `<input type="text" data-p="${path}" value="${esc(v)}" ${o.num ? 'inputmode="decimal" class="n"' : ''} ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} aria-label="${esc(o.label || '')}"/>`;
  const sel = (path, v, opts, label) => `<select data-p="${path}" aria-label="${esc(label)}">${opts.map(([k, l]) => `<option value="${k}"${String(v) === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const field = (label, html) => `<label class="hm-f"><span>${label}</span>${html}</label>`;

  function draw() {
    p.innerHTML = `
      <div class="hm-verdict" role="status"></div>
      <section><h3>${T('Tesis bilgisi')}</h3><div class="hm-grid">
        ${field(T('Adres / daire'), inp('place', r.place))}${field(T('Müşteri'), inp('customer', r.customer))}${field(T('Ölçen kişi'), inp('who', r.who))}${field(T('Tarih'), inp('date', r.date))}${field(T('Ölçü aleti (model, kalibrasyon)'), inp('device', r.device))}
        ${field(T('Şebeke sistemi'), sel('sys', r.sys, [['TN', 'TN'], ['TT', 'TT']], 'Şebeke sistemi'))}${field(T('Topraklama direnci RA (Ω)'), inp('RA', r.RA, { num: 1 }))}${field(T('Faz sırası'), sel('phase', r.phase, [['', '—'], ['ok', 'sağ (L1-L2-L3)'], ['bad', 'sol'], ['single', 'tek faz']], 'Faz sırası'))}
      </div></section>
      <section><h3>${T('Gözle muayene')} <button type="button" class="small ghost hm-allok">${T('Hepsi uygun')}</button></h3><ul class="hm-vis">${M.VISUAL.map((v, i) => `<li><span>${esc(v)}</span>${sel(`vis.${i}`, r.vis[i], [['', '—'], ['ok', 'uygun'], ['bad', 'kusurlu']], v)}</li>`).join('')}</ul></section>
      <section><h3>${T('Linyeler')}</h3><div class="ls-tablewrap"><table class="tbl hm-t"><thead><tr><th>${T('Linye')}</th><th colspan="2">${T('Sigorta')}</th><th>mm²</th><th>${T('Boy')} m</th><th>L–N MΩ</th><th>L–PE MΩ</th><th>N–PE MΩ</th><th>R1+R2 Ω</th><th>Zs Ω</th><th>${T('Polarite')}</th><th>RCD</th><th></th></tr></thead><tbody>${r.circuits
        .map((c, i) => {
          const k = `circuits.${i}`;
          const nm = c.name || `Linye ${i + 1}`;
          return `<tr><td>${inp(`${k}.name`, c.name, { label: 'Linye adı' })}</td><td>${sel(`${k}.curve`, c.curve, [['B', 'B'], ['C', 'C'], ['D', 'D']], `${nm}: eğri`)}</td><td>${sel(`${k}.In`, c.In, ['6', '10', '16', '20', '25', '32', '40', '50', '63'].map((v) => [v, v]), `${nm}: anma akımı`)}</td><td>${sel(`${k}.S`, c.S, Object.keys(M.RHO).map(Number).sort((a, b) => a - b).map((v) => [String(v), String(v).replace('.', ',')]), `${nm}: kesit`)}</td>${['len', 'ln', 'lpe', 'npe', 'r12', 'zs'].map((q) => `<td data-j="${k}.${q}">${inp(`${k}.${q}`, c[q], { num: 1, label: `${nm}: ${q}` })}</td>`).join('')}<td data-j="${k}.pol">${sel(`${k}.pol`, c.pol, [['', '—'], ['ok', 'uygun'], ['bad', 'ters']], `${nm}: polarite`)}</td><td>${sel(`${k}.rcd`, c.rcd, [['0', 'yok'], ...r.rcds.map((_, n) => [String(n + 1), String(n + 1)])], `${nm}: RCD`)}</td><td><button type="button" class="small ghost" data-del="circuits.${i}" aria-label="${esc(nm)}: ${T('sil')}">${ICON.trash}</button></td></tr>`;
        })
        .join('')}</tbody></table></div><button type="button" class="small" data-add="circuits">${ICON.plus} ${T('Linye ekle')}</button></section>
      <section><h3>${T('Kaçak akım röleleri')}</h3><div class="ls-tablewrap"><table class="tbl hm-t"><thead><tr><th>${T('No')}</th><th>IΔn mA</th><th>${T('Tip')}</th><th>½ × IΔn</th><th>1 × IΔn ms</th><th>5 × IΔn ms</th><th>${T('Test butonu')}</th><th></th></tr></thead><tbody>${r.rcds
        .map((d, i) => {
          const k = `rcds.${i}`;
          return `<tr><td>${i + 1}</td><td>${sel(`${k}.IdN`, d.IdN, [['10', '10'], ['30', '30'], ['100', '100'], ['300', '300'], ['500', '500']], 'IΔn')}</td><td>${sel(`${k}.sel`, d.sel ? '1' : '', [['', 'genel'], ['1', 'S (seçici)']], 'Tip')}</td><td data-j="${k}.half">${sel(`${k}.half`, d.half, [['', '—'], ['no', 'açmadı'], ['yes', 'açtı']], '½ × IΔn')}</td><td data-j="${k}.t1">${inp(`${k}.t1`, d.t1, { num: 1, label: '1 × IΔn süresi' })}</td><td data-j="${k}.t5">${inp(`${k}.t5`, d.t5, { num: 1, label: '5 × IΔn süresi' })}</td><td data-j="${k}.btn">${sel(`${k}.btn`, d.btn, [['', '—'], ['ok', 'açtırıyor'], ['bad', 'açtırmıyor']], 'Test butonu')}</td><td><button type="button" class="small ghost" data-del="rcds.${i}" aria-label="RCD ${i + 1}: ${T('sil')}">${ICON.trash}</button></td></tr>`;
        })
        .join('')}</tbody></table></div><button type="button" class="small" data-add="rcds">${ICON.plus} ${T('RCD ekle')}</button></section>
      <section><h3>${T('Notlar')}</h3><ul class="hm-notes"></ul><textarea data-p="note" rows="3" aria-label="${T('Notlar')}" placeholder="${T('Kapsam dışı bırakılanlar, yapılan düzeltmeler…')}">${esc(r.note)}</textarea></section>
      <div class="hp-row"><button type="button" class="primary hm-pdf">${ICON.print} ${T('PDF al')}</button><button type="button" class="hm-doc">${ICON.file} ${T('Word al')}</button><button type="button" class="ghost hm-new">${T('Yeni rapor')}</button></div>`;
    judge();
  }

  function judge() {
    const j = M.judge(r);
    const v = p.querySelector('.hm-verdict');
    v.className = `hm-verdict s-${j.verdict}`;
    v.innerHTML = `<b>${T(M.VERDICT[j.verdict])}</b><span>${j.count.ok} ${T('uygun')} · ${j.count.warn} ${T('not')} · ${j.count.bad} ${T('uygun değil')} · ${j.count.none} ${T('boş')}</span>`;
    const notes = [];
    p.querySelectorAll('[data-j]').forEach((el) => {
      const [g, i, k] = el.dataset.j.split('.');
      const q = j[g][i][k];
      el.className = q ? `s-${q.s}` : '';
      el.title = q?.note || '';
      el.querySelector('input,select').setAttribute('aria-invalid', String(q?.s === 'bad'));
      if (q?.note) notes.push([q.s, `${g === 'rcds' ? `RCD ${Number(i) + 1}` : r.circuits[i].name || `Linye ${Number(i) + 1}`}: ${q.note}`]);
    });
    if (j.RA.note) notes.push([j.RA.s, `Topraklama: ${j.RA.note}`]);
    if (j.phase.note) notes.push([j.phase.s, `Faz sırası: ${j.phase.note}`]);
    p.querySelector('.hm-notes').innerHTML = notes.map(([s, n]) => `<li class="s-${s}">${s === 'bad' ? ICON.close : ICON.warn} ${esc(n)}</li>`).join('');
  }

  const set = (path, v) => {
    const k = path.split('.');
    const last = k.pop();
    const o = k.reduce((a, q) => a[q], r);
    o[last] = last === 'sel' ? !!v : v;
    save();
    judge();
  };
  p.addEventListener('input', (e) => e.target.dataset.p && set(e.target.dataset.p, e.target.value));
  p.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.add) {
      r[b.dataset.add].push(b.dataset.add === 'rcds' ? M.emptyRcd() : M.emptyCircuit());
      save();
      draw();
      p.querySelector(`[data-p^="${b.dataset.add}.${r[b.dataset.add].length - 1}."]`)?.focus();
    } else if (b.dataset.del) {
      const [g, i] = b.dataset.del.split('.');
      r[g].splice(Number(i), 1);
      if (g === 'rcds') r.circuits.forEach((c) => (c.rcd = Number(c.rcd) === Number(i) + 1 ? '0' : String(Number(c.rcd) > Number(i) + 1 ? c.rcd - 1 : c.rcd)));
      save();
      draw();
    } else if (b.matches('.hm-allok')) {
      r.vis = r.vis.map(() => 'ok');
      save();
      draw();
    } else if (b.matches('.hm-new')) {
      if (!confirm(x.t('Rapordaki bütün değerler silinip boş rapor açılacak. Devam edilsin mi?'))) return;
      Object.keys(r).forEach((k) => delete r[k]);
      Object.assign(r, M.emptyReport(), { date: new Date().toLocaleDateString('tr-TR') });
      save();
      draw();
    } else if (b.matches('.hm-pdf, .hm-doc')) {
      const meta = { title: 'Tesisat ölçüm ve kontrol kaydı', portrait: true, rows: [['Adres', r.place], ['Müşteri', r.customer], ['Ölçen', r.who], ['Tarih', r.date], ['Ölçü aleti', r.device]] };
      const name = `olcum-raporu${r.place ? `-${x.fold(r.place).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)}` : ''}`;
      const bl = M.measureBlocks(r);
      try {
        if (b.matches('.hm-doc')) await x.save({ name: `${name}.docx`, data: toBase64(reportDocx(meta, bl)), encoding: 'base64', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', filters: [{ name: 'Word', extensions: ['docx'] }] });
        else await x.print(reportHtml(meta, bl), name);
      } catch {
        x.toast(x.t('Rapor kaydedilemedi'), 'bad');
      }
    }
  });
  draw();
}

export const PAGES = { live, gallery, calcs, exam, marks, measure };
