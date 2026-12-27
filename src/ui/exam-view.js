// Sınav modu ekranı (Soru Bankası sekmesinin içinde): hazırlama, süreli sınav, açık uçluları puanlama, sonuç ve geçmiş.
import { LESSONS, LEVELS } from '../lessons/index.js';
import { TYPES, buildPool, drawExam, withPoints, bookletB, grade, suggestMinutes, PASS } from '../exam/core.js';
import { DIFF } from '../qbank/index.js';
import { esc, md } from './blocks.js';
import { ICON } from './icons.js';

const KEY = 'devre3b.exam';
const HIST_MAX = 40;
const letter = (k) => String.fromCharCode(65 + k);
const lessonOf = (id) => LESSONS.find((l) => l.id === id);
const clock = (s) => {
  const m = Math.floor(s / 60);
  return `${m >= 60 ? `${Math.floor(m / 60)}:` : ''}${String(m % 60).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY)) || {};
    return { cfg: v.cfg && typeof v.cfg === 'object' ? v.cfg : {}, run: v.run?.ids ? v.run : null, hist: Array.isArray(v.hist) ? v.hist : [] };
  } catch {
    return { cfg: {}, run: null, hist: [] };
  }
}

/**
 * @param host kapsayıcı öğe
 * @param o { t, toast, openLesson(id), print(html, name), lang(), exit() }
 */
export function initExamView(host, o) {
  const t = o.t || ((s) => s);
  const db = load();
  const cfg = {
    lessons: Array.isArray(db.cfg.lessons) ? db.cfg.lessons.filter(lessonOf) : [],
    counts: { test: 8, num: 4, open: 2, ...db.cfg.counts },
    diffs: Array.isArray(db.cfg.diffs) && db.cfg.diffs.length ? db.cfg.diffs : [1, 2, 3],
    minutes: db.cfg.minutes || 0, // 0: önerilen
    penalty: db.cfg.penalty || 0,
    booklets: !!db.cfg.booklets,
    paper: { title: '', org: '', teacher: '', ...db.cfg.paper },
  };
  let run = db.run; // { ids, order?, answers, self, start, minutes, penalty, stage, end? }
  let qs = [];
  let timer = 0;
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ cfg, run, hist: db.hist }));
    } catch {
      /* depolama yok ya da dolu */
    }
  };
  const $ = (s) => host.querySelector(s);
  const stop = () => clearInterval(timer);
  const top = (label) => `<div class="hb-top"><button type="button" class="small ghost ex-exit">${ICON.back} ${esc(t('Soru Bankası'))}</button><span class="hint">${esc(label)}</span></div>`;
  const bindTop = () => {
    $('.ex-exit').onclick = () => {
      stop();
      o.exit();
    };
  };
  const scrollTop = () => host.parentElement && (host.parentElement.scrollTop = 0);

  // ------------------------------------------------------------------ hazırlama

  function setup() {
    stop();
    const sel = new Set(cfg.lessons);
    const row = (type, max) => `<label>${esc(t(TYPES[type]))}<input type="number" min="0" max="${max}" data-c="${type}" value="${cfg.counts[type]}"/></label>`;
    const group = (track, title) => {
      const lvs = LEVELS.filter((l) => (l.track === 'uni') === track);
      return `<h4>${esc(t(title))}</h4>${lvs
        .map((lv) => {
          const ls = LESSONS.filter((l) => l.level === lv.n);
          const n = ls.filter((l) => sel.has(l.id)).length;
          return `<details class="xm-lv" data-lv="${lv.n}"><summary><input type="checkbox" class="xm-all" ${n === ls.length ? 'checked' : ''} aria-label="${esc(t(lv.title))}"/><b>${lv.n}</b> <span>${esc(t(lv.title))}</span><em>${n ? `${n}/` : ''}${ls.length}</em></summary>
          ${ls.map((l) => `<label><input type="checkbox" data-les="${esc(l.id)}" ${sel.has(l.id) ? 'checked' : ''}/> ${esc(t(l.title))}</label>`).join('')}</details>`;
        })
        .join('')}`;
    };
    host.innerHTML = `${top(t('Sınav hazırla'))}
      <h2 class="ls-title">${ICON.exam} ${esc(t('Sınav hazırla'))}</h2>
      ${run ? `<div class="xm-resume"><span>${esc(t('Yarım kalan bir sınavın var.'))}</span><button type="button" class="small primary xm-cont">${esc(t('Devam et'))}</button><button type="button" class="small ghost xm-drop">${esc(t('Sil'))}</button></div>` : ''}
      <section class="xm-box"><h3>1. ${esc(t('Dersler'))} <span class="hint xm-n"></span></h3><div class="xm-tree">${group(false, 'Temel, orta ve atölye')}${group(true, 'Üniversite')}</div></section>
      <section class="xm-box"><h3>2. ${esc(t('Sorular'))}</h3>
        <div class="xm-row">${row('test', 40)}${row('num', 20)}${row('open', 20)}</div>
        <div class="xm-row xm-diff"><span>${esc(t('Sayısal ve açık uçlu zorluk'))}</span>${[1, 2, 3].map((d) => `<label class="xm-chk"><input type="checkbox" data-d="${d}" ${cfg.diffs.includes(d) ? 'checked' : ''}/> ${esc(t(DIFF[d]))}</label>`).join('')}</div>
        <div class="xm-row"><label>${esc(t('Süre (dk)'))}<input type="number" min="1" max="300" class="xm-min" value="${cfg.minutes || ''}"/></label>
        <label>${esc(t('Yanlış cevap (test)'))}<select class="xm-pen">${[[0, 'Puan götürmez'], [4, '4 yanlış 1 doğruyu götürür'], [3, '3 yanlış 1 doğruyu götürür']].map(([v, n]) => `<option value="${v}" ${cfg.penalty === v ? 'selected' : ''}>${esc(t(n))}</option>`).join('')}</select></label></div>
        <p class="hint">${esc(t('Test ve sayısal sorular kendiliğinden puanlanır. Açık uçluları sınav bitince çözümle karşılaştırıp sen puanlarsın.'))}</p>
      </section>
      <div class="xm-go"><button type="button" class="primary xm-start">${ICON.play} ${esc(t('Sınavı başlat'))}</button></div>
      <section class="xm-box"><h3>${ICON.print} ${esc(t('Kâğıda bas'))}</h3>
        <div class="xm-row"><label class="xm-wide">${esc(t('Sınav başlığı'))}<input type="text" data-p="title" maxlength="80" value="${esc(cfg.paper.title)}" placeholder="${esc(t('ör. Devre Analizi — 1. Vize'))}"/></label>
        <label>${esc(t('Kurum / ders'))}<input type="text" data-p="org" maxlength="60" value="${esc(cfg.paper.org)}"/></label><label>${esc(t('Öğretmen'))}<input type="text" data-p="teacher" maxlength="60" value="${esc(cfg.paper.teacher)}"/></label></div>
        <label class="xm-chk"><input type="checkbox" class="xm-ab" ${cfg.booklets ? 'checked' : ''}/> ${esc(t('A ve B kitapçığı (soru ve şık sırası farklı)'))}</label>
        <div class="xm-row"><button type="button" class="small xm-sheet">${ICON.file} ${esc(t('Soru kâğıdı'))}</button><button type="button" class="small xm-key">${ICON.key} ${esc(t('Cevap anahtarı'))}</button><button type="button" class="small ghost xm-new">${ICON.reset} ${esc(t('Başka sorular seç'))}</button></div>
        <p class="hint">${esc(t('Soru kâğıdı ile anahtar aynı sorulardan oluşur; “Başka sorular seç” yeni bir sınav üretir.'))}</p></section>
      ${histHTML()}`;
    bindTop();
    const count = () => {
      cfg.lessons = [...host.querySelectorAll('[data-les]:checked')].map((x) => x.dataset.les);
      $('.xm-n').textContent = `${cfg.lessons.length} ${t('ders seçili')}`;
      $('.xm-min').placeholder = String(suggestMinutes(cfg.counts));
      draft = null;
      save();
    };
    let draft = null; // kâğıda basılacak sınav: soru kâğıdı ve anahtar aynı kalsın
    host.querySelectorAll('.xm-lv').forEach((d) => {
      const all = d.querySelector('.xm-all');
      const kids = [...d.querySelectorAll('[data-les]')];
      const sync = () => {
        const n = kids.filter((k) => k.checked).length;
        all.checked = n === kids.length;
        all.indeterminate = n > 0 && n < kids.length;
        d.querySelector('em').textContent = `${n ? `${n}/` : ''}${kids.length}`;
      };
      all.addEventListener('click', (e) => e.stopPropagation());
      all.addEventListener('change', () => {
        kids.forEach((k) => (k.checked = all.checked));
        sync();
        count();
      });
      kids.forEach((k) =>
        k.addEventListener('change', () => {
          sync();
          count();
        }),
      );
      sync();
    });
    host.querySelectorAll('[data-c]').forEach((i) =>
      i.addEventListener('change', () => {
        cfg.counts[i.dataset.c] = Math.max(0, Math.min(Number(i.max), Math.round(Number(i.value) || 0)));
        i.value = cfg.counts[i.dataset.c];
        count();
      }),
    );
    host.querySelectorAll('[data-d]').forEach((i) =>
      i.addEventListener('change', () => {
        const d = [...host.querySelectorAll('[data-d]:checked')].map((x) => Number(x.dataset.d));
        if (!d.length) return void (i.checked = true);
        cfg.diffs = d;
        count();
      }),
    );
    $('.xm-min').addEventListener('change', (e) => {
      cfg.minutes = Math.max(0, Math.min(300, Math.round(Number(e.target.value) || 0)));
      e.target.value = cfg.minutes || '';
      save();
    });
    $('.xm-pen').addEventListener('change', (e) => {
      cfg.penalty = Number(e.target.value);
      save();
    });
    $('.xm-ab').addEventListener('change', (e) => {
      cfg.booklets = e.target.checked;
      save();
    });
    host.querySelectorAll('[data-p]').forEach((i) =>
      i.addEventListener('change', () => {
        cfg.paper[i.dataset.p] = i.value.trim();
        save();
      }),
    );
    const draw = async () => {
      if (!cfg.lessons.length) return void o.toast(t('Önce en az bir ders seç.'), 'bad');
      const want = cfg.counts.test + cfg.counts.num + cfg.counts.open;
      if (!want) return void o.toast(t('En az bir soru iste.'), 'bad');
      const seed = Date.now() % 1e9;
      const list = drawExam(await buildPool(cfg.lessons), { ...cfg, seed });
      if (!list.length) return void o.toast(t('Bu seçimle soru bulunamadı.'), 'bad');
      if (list.length < want) o.toast(`${t('Seçilen derslerde yeterli soru yok')}: ${list.length}/${want}`);
      return { list, seed };
    };
    $('.xm-start').addEventListener('click', async () => {
      if (run && !confirm(t('Yarım kalan sınav silinip yenisi başlasın mı?'))) return;
      const d = await draw();
      if (!d) return;
      qs = d.list;
      run = { ids: qs.map((q) => q.id), lessons: [...cfg.lessons], answers: {}, self: {}, start: Date.now(), minutes: cfg.minutes || suggestMinutes(cfg.counts), penalty: cfg.penalty, stage: 'run' };
      save();
      exam();
    });
    const print = async (what) => {
      draft ||= await draw();
      if (!draft) return;
      const [{ paperHtml, formulaCss }, { figureSvg }] = await Promise.all([import('../exam/paper.js'), import('./chart-print.js')]);
      const fig = (q) => (q.fig ? { ...q, fig: lightFig(q.fig, figureSvg) } : q);
      const A = draft.list.map(fig);
      const sets = cfg.booklets ? [['A', A], ['B', bookletB(A, draft.seed)]] : [['', A]];
      const title = cfg.paper.title || t('Sınav');
      await o.print(
        paperHtml(sets, { ...cfg.paper, title, date: new Date().toLocaleDateString(o.lang() === 'en' ? 'en-GB' : 'tr-TR'), minutes: cfg.minutes || suggestMinutes(cfg.counts), penalty: cfg.penalty, lang: o.lang(), fxCss: formulaCss() }, what, t),
        `${title} - ${t(what === 'key' ? 'Cevap anahtarı' : 'Soru kâğıdı')}`,
      );
    };
    $('.xm-sheet').addEventListener('click', () => print('sheet'));
    $('.xm-key').addEventListener('click', () => print('key'));
    $('.xm-new').addEventListener('click', async () => {
      draft = await draw();
      if (draft) o.toast(`${draft.list.length} ${t('yeni soru seçildi. Şimdi kâğıdı ve anahtarı bas.')}`);
    });
    $('.xm-cont')?.addEventListener('click', resume);
    $('.xm-drop')?.addEventListener('click', () => {
      if (!confirm(t('Yarım kalan sınav silinsin mi?'))) return;
      run = null;
      save();
      setup();
    });
    bindHist();
    const keep = draft;
    count();
    draft = keep;
    scrollTop();
  }

  /** Koyu temaya göre çizilen şekli baskı için açık renge çevirir */
  function lightFig(svg, figureSvg) {
    const box = document.createElement('div');
    box.className = 'ls-fig';
    box.style.cssText = 'position:fixed;left:-9999px;top:0;width:640px';
    box.innerHTML = svg;
    document.body.append(box);
    try {
      const el = box.querySelector('svg');
      return el ? figureSvg(el) : svg;
    } finally {
      box.remove();
    }
  }

  async function resume() {
    const pool = new Map((await buildPool(run.lessons.filter(lessonOf))).map((q) => [q.id, q]));
    const list = run.ids.map((id) => pool.get(id));
    if (list.some((q) => !q)) {
      o.toast(t('Bu sınavın soruları değişmiş; sınav açılamadı.'), 'bad');
      run = null;
      save();
      return setup();
    }
    qs = withPoints(list);
    if (run.stage === 'self') selfGrade();
    else exam();
  }

  // ------------------------------------------------------------------ sınav

  function exam() {
    stop();
    const left = () => run.minutes * 60 - (Date.now() - run.start) / 1000;
    host.innerHTML = `<div class="xm-bar"><button type="button" class="small ghost ex-exit" title="${esc(t('Süre işlemeye devam eder'))}">${ICON.back} ${esc(t('Çık'))}</button><span class="xm-clock" role="timer">${ICON.clock} <b></b></span><span class="xm-cnt"></span><button type="button" class="small primary xm-end">${esc(t('Sınavı bitir'))}</button></div>
      <nav class="xm-nav" aria-label="${esc(t('Sorular'))}">${qs.map((_, i) => `<button type="button" data-go="${i}">${i + 1}</button>`).join('')}</nav>
      <ol class="xm-list">${qs
        .map((q, i) => {
          const a = run.answers[i];
          let f = '';
          if (q.type === 'test') f = `<div class="ls-opts">${q.options.map((x, k) => `<button type="button" class="ls-opt ${a === k ? 'sel' : ''}" aria-pressed="${a === k}" data-i="${i}" data-k="${k}">${letter(k)}) ${md(x)}</button>`).join('')}</div>`;
          else if (q.type === 'num') f = `<label class="xm-num">${q.num.sym ? `${md(q.num.sym)} =` : esc(t('Cevap'))} <input type="text" inputmode="decimal" data-i="${i}" value="${esc(a ?? '')}" autocomplete="off"/> ${esc(q.num.unit)}</label>`;
          else f = `<textarea rows="4" data-i="${i}" placeholder="${esc(t('Çözümünü buraya yaz ya da kâğıtta çöz.'))}">${esc(a ?? '')}</textarea>`;
          return `<li class="ls-q" id="xm-q${i}"><div class="xm-qh"><b>${i + 1}.</b><span class="qb-kind">${esc(t(TYPES[q.type]))}</span><span class="hint">${q.pts} ${esc(t('puan'))}</span></div><div class="ls-qq">${md(q.q)}</div>
          ${q.fig ? `<figure class="ls-fig">${q.fig}</figure>` : ''}${q.given?.length ? `<div class="qb-given"><b>${esc(t('Verilenler'))}</b><ul>${q.given.map((g) => `<li>${md(g)}</li>`).join('')}</ul></div>` : ''}${f}</li>`;
        })
        .join('')}</ol>
      <div class="xm-go"><button type="button" class="primary xm-end">${esc(t('Sınavı bitir'))}</button></div>`;
    bindTop();
    const mark = () => {
      let n = 0;
      host.querySelectorAll('.xm-nav button').forEach((b, i) => {
        const ok = run.answers[i] != null && String(run.answers[i]).trim() !== '';
        b.classList.toggle('on', ok);
        n += ok;
      });
      $('.xm-cnt').textContent = `${n}/${qs.length}`;
    };
    const set = (i, v) => {
      if (v == null || v === '') delete run.answers[i];
      else run.answers[i] = v;
      save();
      mark();
    };
    host.querySelectorAll('.ls-opt').forEach((b) =>
      b.addEventListener('click', () => {
        const i = Number(b.dataset.i);
        const k = Number(b.dataset.k);
        const v = run.answers[i] === k ? null : k; // yeniden basınca boş bırakılır
        set(i, v);
        b.parentElement.querySelectorAll('.ls-opt').forEach((x) => {
          x.classList.toggle('sel', Number(x.dataset.k) === v);
          x.setAttribute('aria-pressed', Number(x.dataset.k) === v);
        });
      }),
    );
    host.querySelectorAll('.xm-num input, textarea').forEach((el) => el.addEventListener('input', () => set(Number(el.dataset.i), el.value)));
    host.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => $(`#xm-q${b.dataset.go}`).scrollIntoView({ behavior: 'smooth', block: 'center' })));
    const end = (auto) => {
      const blank = qs.filter((_, i) => run.answers[i] == null).length;
      if (!auto && blank && !confirm(`${blank} ${t('soru boş. Sınav bitsin mi?')}`)) return;
      stop();
      run.end = auto ? run.start + run.minutes * 60000 : Date.now();
      run.stage = 'self';
      save();
      if (auto) o.toast(t('Süre bitti.'));
      selfGrade();
    };
    host.querySelectorAll('.xm-end').forEach((b) => b.addEventListener('click', () => end(false)));
    const tick = () => {
      if (!host.isConnected || !$('.xm-clock')) return stop();
      const s = left();
      $('.xm-clock b').textContent = clock(Math.max(0, s));
      $('.xm-clock').classList.toggle('low', s < 300);
      if (s <= 0) end(true);
    };
    mark();
    timer = setInterval(tick, 1000);
    scrollTop();
    tick();
  }

  // ------------------------------------------------------------------ açık uçluları puanlama ve sonuç

  const solution = (q) => (q.type === 'test' ? `<div class="ls-why">${md(q.explain)}</div>` : `<div class="qb-sol"><ol>${(q.solution || []).map((s) => `<li>${md(s)}</li>`).join('')}</ol><div class="qb-ans"><b>${esc(t('Sonuç'))}:</b> ${md(q.answer)}</div></div>`);

  function selfGrade() {
    stop();
    // boş bırakılan açık uçlu soru 0 puandır
    qs.forEach((q, i) => {
      if (q.type === 'open' && run.answers[i] == null && run.self[i] == null) run.self[i] = 0;
    });
    const open = qs.map((q, i) => [q, i]).filter(([q, i]) => q.type === 'open' && run.answers[i] != null);
    if (!open.length) return finish();
    host.innerHTML = `${top(t('Açık uçlu soruları puanla'))}<h2 class="ls-title">${esc(t('Açık uçlu soruları puanla'))}</h2><p class="hint">${esc(t('Cevabını çözümle karşılaştır. Yöntem doğru, sonuç yanlışsa “Kısmen” seç.'))}</p>
      <ol class="xm-list">${open
        .map(
          ([q, i]) => `<li class="ls-q"><div class="xm-qh"><b>${i + 1}.</b><span class="hint">${q.pts} ${esc(t('puan'))}</span></div><div class="ls-qq">${md(q.q)}</div>
        <div class="xm-mine"><b>${esc(t('Senin cevabın'))}</b><p>${esc(run.answers[i])}</p></div><b>${esc(t('Çözüm'))}</b>${solution(q)}
        <div class="pj-seg xm-self" data-i="${i}">${[[0, 'Yanlış'], [0.5, 'Kısmen'], [1, 'Doğru']].map(([v, n]) => `<button type="button" data-v="${v}" class="${run.self[i] === v ? 'on' : ''}">${esc(t(n))}</button>`).join('')}</div></li>`,
        )
        .join('')}</ol><div class="xm-go"><button type="button" class="primary xm-res">${esc(t('Sonucu göster'))}</button></div>`;
    bindTop();
    const upd = () => ($('.xm-res').disabled = open.some(([, i]) => run.self[i] == null));
    host.querySelectorAll('.xm-self button').forEach((b) =>
      b.addEventListener('click', () => {
        run.self[b.parentElement.dataset.i] = Number(b.dataset.v);
        b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
        save();
        upd();
      }),
    );
    $('.xm-res').addEventListener('click', finish);
    upd();
    scrollTop();
  }

  function finish() {
    const r = grade(qs, run.answers, run.self, run.penalty);
    const done = run;
    db.hist = [{ d: done.end, score: r.score, n: qs.length, min: Math.max(1, Math.round((done.end - done.start) / 60000)), weak: r.weak.filter((w) => w.lesson).map((w) => w.lesson) }, ...db.hist].slice(0, HIST_MAX);
    run = null;
    save();
    host.innerHTML = `${top(t('Sınav sonucu'))}
      <div class="xm-score ${r.passed ? 'ok' : 'bad'}"><strong>${String(r.score).replace('.', ',')}</strong><span>/ 100</span><div><b>${esc(t(r.passed ? 'Geçtin' : 'Geçme notunun altında'))}</b><span>${esc(t('Geçme notu'))} ${PASS} · ${r.right} ${esc(t('doğru'))}, ${r.wrong} ${esc(t('yanlış'))}, ${r.blank} ${esc(t('boş'))} · ${db.hist[0].min} ${esc(t('dk'))}</span></div></div>
      <h3>${esc(t('Derslere göre'))}</h3>
      <div class="xm-les">${r.lessons
        .map((l) => {
          const les = l.lesson && lessonOf(l.lesson);
          const p = Math.round(l.pct * 100);
          return `<div class="${l.pct < 0.6 ? 'weak' : ''}"><span>${esc(t(les ? les.title : `Seviye ${l.level}`))}</span><i><u style="width:${p}%"></u></i><em>%${p}</em>${les && l.pct < 0.6 ? `<button type="button" class="small" data-les="${esc(l.lesson)}">${esc(t('Derse git'))}</button>` : '<span></span>'}</div>`;
        })
        .join('')}</div>
      <p class="hint">${esc(t(r.weak.length ? 'Zayıf konular üstte. Önce o dersleri tekrar et, sonra aynı derslerden yeni bir sınav çöz.' : 'Zayıf konun yok. Zorluğu artırıp yeniden deneyebilirsin.'))}</p>
      <div class="xm-row">${r.weak.some((w) => w.lesson) ? `<button type="button" class="small primary xm-weak">${ICON.target} ${esc(t('Yalnız zayıf konulardan sınav'))}</button>` : ''}<button type="button" class="small xm-again">${ICON.reset} ${esc(t('Yeni sınav'))}</button></div>
      <h3>${esc(t('Sorular ve çözümler'))}</h3>
      <ol class="xm-list">${qs
        .map((q, i) => {
          const p = r.per[i];
          const a = done.answers[i];
          const mine = p.blank ? t('Boş') : q.type === 'test' ? `${letter(a)}) ` : `${a}${q.type === 'num' ? ` ${q.num.unit}` : ''}`;
          return `<li class="ls-q ${p.s === 1 ? 'right' : p.s ? '' : 'wrong'}"><details><summary><b>${i + 1}.</b> ${p.s === 1 ? '✓' : p.s ? '◐' : p.blank ? '○' : '✗'} <span>${esc(String(q.q).replace(/<[^>]*>|[*`]/g, '').slice(0, 110))}</span></summary><div class="ls-qq">${md(q.q)}</div>${q.fig ? `<figure class="ls-fig">${q.fig}</figure>` : ''}
          <div class="xm-mine"><b>${esc(t('Senin cevabın'))}</b><p>${esc(mine)}${q.type === 'test' && !p.blank ? md(q.options[a]) : ''}</p></div>${q.type === 'test' ? `<div class="xm-mine"><b>${esc(t('Doğru cevap'))}</b><p>${letter(q.answer)}) ${md(q.options[q.answer])}</p></div>` : ''}${solution(q)}</details></li>`;
        })
        .join('')}</ol>`;
    bindTop();
    host.querySelectorAll('.xm-les [data-les]').forEach((b) => b.addEventListener('click', () => o.openLesson(b.dataset.les)));
    $('.xm-again').addEventListener('click', setup);
    $('.xm-weak')?.addEventListener('click', () => {
      cfg.lessons = r.weak.filter((w) => w.lesson).map((w) => w.lesson);
      save();
      setup();
    });
    scrollTop();
  }

  // ------------------------------------------------------------------ geçmiş

  function histHTML() {
    if (!db.hist.length) return '';
    const loc = o.lang() === 'en' ? 'en-GB' : 'tr-TR';
    const seen = {};
    for (const h of db.hist.slice(0, 10)) for (const w of h.weak || []) seen[w] = (seen[w] || 0) + 1;
    const often = Object.entries(seen)
      .filter(([id, n]) => n > 1 && lessonOf(id))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    return `<section class="xm-box"><h3>${ICON.chart} ${esc(t('Geçmiş sınavlar'))}</h3><div class="xm-hist">${db.hist
      .slice(0, 12)
      .map((h) => `<div><span>${new Date(h.d).toLocaleString(loc, { dateStyle: 'short', timeStyle: 'short' })}</span><i><u style="width:${Math.max(0, Math.min(100, Number(h.score) || 0))}%"></u></i><b>${esc(String(h.score).replace('.', ','))}</b><em>${Number(h.n) || 0} ${esc(t('soru'))} · ${Number(h.min) || 0} ${esc(t('dk'))}</em></div>`)
      .join('')}</div>${often.length ? `<p class="hint">${esc(t('Sık zorlandığın dersler'))}:</p><div class="xm-row">${often.map(([id]) => `<button type="button" class="small" data-les-go="${esc(id)}">${esc(t(lessonOf(id).title))}</button>`).join('')}</div>` : ''}
      <button type="button" class="link xm-clr">${esc(t('Geçmişi sil'))}</button></section>`;
  }
  function bindHist() {
    host.querySelectorAll('[data-les-go]').forEach((b) => b.addEventListener('click', () => o.openLesson(b.dataset.lesGo)));
    $('.xm-clr')?.addEventListener('click', () => {
      if (!confirm(t('Geçmiş sınav sonuçları silinsin mi?'))) return;
      db.hist = [];
      save();
      setup();
    });
  }

  return {
    /** @param lessons ön seçili dersler (yoksa son seçim) */
    open(lessons) {
      if (lessons?.length) {
        cfg.lessons = lessons.filter(lessonOf);
        save();
      }
      if (run && !lessons) return resume();
      setup();
    },
    hasRun: () => !!run,
    stop,
  };
}
