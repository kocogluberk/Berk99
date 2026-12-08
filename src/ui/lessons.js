// Ders paneli (öğretici simülasyon): seviyeler, konu anlatımı, uygulama adımları, ölçüm/hesap soruları, sınav ve özet.
import { LEVELS, LESSONS, TRACKS, trackOf, loadTheory, theoryReady } from '../lessons/index.js';
import { autoLink } from '../lessons/glossary.js';
import { CHALLENGES, scoreChallenge } from '../lessons/challenges.js';
import { drawExam, gradeExam, examPool, PASS } from '../lessons/exams.js';
import { BADGES, summarize, earnedBadges, skillMap, certificateHTML } from './progress.js';

export { LESSONS };

const KEY = 'devre3b.lessons.v5';
const OPEN_KEY = 'devre3b.lessons.openLevels';
export const LEVEL_ICONS = ['', '🔌', '⚖️', '🧩', '🔺', '〰️', '🔢', '💻', '📡', '🌐', '🔋', '📐', '🚀', '🔥', '🧮', '⏱️', '🌀', '🔬', '📶', '🎛️', '🤖', '🛩️', '📏', '📈', '🧲', '⚙️', '⚡', '🎚️', '🔣', '🕸️', '🧠', '🖥️', '📻'];
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

/** Ders metni biçimi: **kalın**, *italik*, `kod`, satır sonu; HTML etiketlerine izin verilir (içerik bize ait). */
export function md(s) {
  return String(s)
    // [[terim]] ya da [[terim|görünen yazı]] → sözlük bağlantısı
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, id, txt) => `<a class="gl-term" data-term="${esc(id.trim())}" tabindex="0">${esc((txt || id).trim())}</a>`)
    .replace(/`(.+?)`/g, (m, c) => `<code>${esc(c)}</code>`)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[\s(])\*(?!\s)([^*]+?)\*(?=[\s.,;:)!?]|$)/g, '$1<i>$2</i>')
    .replace(/\n/g, '<br>');
}

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch {
    return {};
  }
}

/** Ölçüm/hesap cevabı doğru mu? (göreli tolerans, küçük değerlerde mutlak alt sınır) */
export function answerOk(given, expected, tol = 0.05, abs = 0) {
  if (!Number.isFinite(given) || !Number.isFinite(expected)) return false;
  return Math.abs(given - expected) <= Math.max(Math.abs(expected) * tol, abs);
}

export function parseNum(s) {
  const t = String(s).trim().replace(/\s/g, '').replace(',', '.');
  if (!t) return NaN;
  return Number(t);
}

const KIND_TAG = { do: '🔧 Kur / yap', measure: '📏 Ölç', calc: '🧮 Hesapla', observe: '👀 Gözlemle', predict: '🤔 Tahmin et' };
/** Çözümlü örnek: soru ve verilenler açık, çözüm "Çözümü göster" ile açılır */
function exampleHTML(e, seen) {
  const given = e.given ? `<div class="g"><b>Verilenler:</b> ${md(Array.isArray(e.given) ? e.given.join(' · ') : e.given)}</div>` : '';
  return `<div class="ls-ex"><b>✏️ ${esc(e.title || 'Çözümlü örnek')}</b><div class="q">${autoLink(md(e.q || ''), seen)}</div>${given}<details><summary>Çözümü göster</summary><ol>${(e.steps || []).map((x) => `<li>${md(x)}</li>`).join('')}</ol>${e.result ? `<div class="r"><b>Sonuç:</b> ${md(e.result)}</div>` : ''}</details></div>`;
}
/** Anlatımın kelime sayısı (okuma süresi tahmini için) */
export function theoryWords(theory) {
  const txt = [];
  const add = (v) => {
    if (typeof v === 'string') txt.push(v.replace(/<[^>]*>/g, ' '));
    else if (Array.isArray(v)) v.forEach(add);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'fig') add(x);
  };
  add(theory);
  return txt.join(' ').split(/\s+/).filter(Boolean).length;
}

const BOX = {
  tip: ['💡', 'İpucu'],
  warn: ['⚠️', 'Dikkat'],
  life: ['🌍', 'Günlük hayatta'],
  note: ['📌', 'Not'],
  example: ['✏️', 'Çözümlü örnek'],
  history: ['📜', 'Biraz tarih'],
  mistake: ['🚫', 'Sık yapılan hata'],
};

export class LessonPanel {
  /**
   * @param root kök eleman
   * @param opts { loadCircuit(c), getCtx() → {circuit, sim}, toast(msg, kind) }
   */
  constructor(root, opts = {}) {
    this.root = root;
    this.opts = opts;
    this.progress = load();
    this.view = 'home';
    this.lessonId = null;
    this.tab = 'theory';
    this.render();
  }

  save() {
    // yeni kazanılan rozetleri duyur
    try {
      const have = new Set(this.progress.__badges || []);
      const now = earnedBadges(this.summary()).map((b) => b.id);
      const fresh = now.filter((id) => !have.has(id));
      if (fresh.length) {
        this.progress.__badges = now;
        for (const id of fresh) {
          const b = BADGES.find((x) => x.id === id);
          this.opts.toast?.(`🏅 Yeni rozet: ${b.icon} ${b.title}`, 'ok');
        }
      }
    } catch {
      /* rozet hesabı başarısız: ilerlemeyi yine de kaydet */
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(this.progress));
    } catch {
      /* depolama yok */
    }
  }

  summary() {
    return summarize(this.progress, (l) => this.isDone(l));
  }

  /** Ders dışı başarılar: 'fault', 'guide' (solo?), 'lookup' (terim id) */
  bump(kind, arg) {
    const st = (this.progress.__stats ||= {});
    if (kind === 'lookup') {
      const set = new Set(st.lookups || []);
      if (set.has(arg)) return;
      set.add(arg);
      st.lookups = [...set];
    } else if (kind === 'fault') st.faults = (st.faults || 0) + 1;
    else if (kind === 'guide') {
      st.guides = (st.guides || 0) + 1;
      if (arg) st.guidesSolo = (st.guidesSolo || 0) + 1;
    }
    this.save();
    if (this.view === 'home' || this.view === 'awards') this.render();
  }

  get lesson() {
    return LESSONS.find((l) => l.id === this.lessonId) || null;
  }

  rec(id) {
    if (!this.progress[id]) this.progress[id] = { steps: [], quiz: {}, inputs: {} };
    const r = this.progress[id];
    r.steps ||= [];
    r.quiz ||= {};
    r.inputs ||= {};
    return r;
  }

  stepsDone(l) {
    return new Set(this.progress[l.id]?.steps || []);
  }

  quizScore(l) {
    const q = this.progress[l.id]?.quiz || {};
    const total = (l.quiz || []).length;
    const answered = (l.quiz || []).filter((_, i) => q[i] != null).length;
    const right = (l.quiz || []).filter((qq, i) => q[i] === qq.answer).length;
    return { answered, right, total };
  }

  isDone(l) {
    const q = this.quizScore(l);
    return this.stepsDone(l).size >= l.steps.length && q.answered >= q.total;
  }

  open(id, tab = 'theory') {
    this.lessonId = id;
    const target = LESSONS.find((l) => l.id === id);
    if (target) loadTheory(target.level).catch(() => {}); // anlatımı arka planda hazırla
    this.view = 'lesson';
    this.tab = tab;
    this.render();
    this.root.scrollTop = 0;
  }

  // ---------------------------------------------------------------- görünümler

  render() {
    if (this.view === 'lesson' && this.lesson) this.renderLesson();
    else if (this.view === 'challenge' && this.challenge) this.renderChallenge();
    else if (this.view === 'exam' && this.exam) this.renderExam();
    else if (this.view === 'awards') this.renderAwards();
    else this.renderHome();
  }

  // ---------------------------------------------------------------- tasarım görevleri

  get challenge() {
    return CHALLENGES.find((c) => c.id === this.chId) || null;
  }

  chStars(id) {
    return this.progress.__ch?.[id] ?? 0;
  }

  openChallenge(id) {
    this.chId = id;
    this.view = 'challenge';
    this.chResult = null;
    this.render();
    this.root.scrollTop = 0;
  }

  challengesHTML() {
    const stars = CHALLENGES.reduce((a, c) => a + this.chStars(c.id), 0);
    return `<section class="ls-level ch-sec">
      <div class="ls-lvtitle"><span class="ls-badge ch">🎯 Görevler</span><b>Tasarım görevleri</b><span class="ls-count">★ ${stars}/${CHALLENGES.length * 3}</span></div>
      <p class="hint">Hazır adım yok: problemi oku, devreyi <b>kendin tasarla</b>. Program devrenin bir kopyası üzerinde test tezgâhı kurar (ışığı değiştirir, anahtarlara basar, potu çevirir) ve 1–3 yıldız verir.</p>
      <div class="ls-cards">${CHALLENGES.map((c) => {
        const st = this.chStars(c.id);
        return `<button type="button" class="ls-card ch-card ${st ? 'ok' : ''}" data-ch="${c.id}">
          <span class="ls-st ch-stars">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span>
          <span class="ls-ct"><b>${esc(c.title)}</b><small>${'●'.repeat(c.difficulty)}${'○'.repeat(3 - c.difficulty)} zorluk</small></span>
        </button>`;
      }).join('')}</div></section>`;
  }

  // ---------------------------------------------------------------- rozetler, sınav, sertifika

  badgeStripHTML() {
    const got = new Set(earnedBadges(this.summary()).map((b) => b.id));
    return `<div class="bd-strip"><div class="bd-icons">${BADGES.map((b) => `<span class="bd ${got.has(b.id) ? 'on' : ''}" title="${esc(b.title)} — ${esc(b.desc)}">${b.icon}</span>`).join('')}</div>
      <button type="button" class="small ls-awards">🏅 Başarılar, beceri haritası ve sertifika (${got.size}/${BADGES.length})</button></div>`;
  }

  examButtonHTML(n) {
    const e = this.progress.__exam?.[n];
    const label = e ? `${e.passed ? '✓' : '✗'} %${Math.round(e.best * 100)}` : 'Sınav';
    return `<button type="button" class="small ls-exam ${e?.passed ? 'ok' : ''}" data-exam="${n}" title="Seviye ${n} sınavı: ${examPool(n).length} soruluk havuzdan 10 soru, geçme notu %${PASS * 100}">📝 ${label}</button>`;
  }

  startExam(n) {
    this.exam = { level: n, qs: drawExam(n), answers: {}, result: null };
    this.view = 'exam';
    this.render();
    this.root.scrollTop = 0;
  }

  renderExam() {
    const ex = this.exam;
    const lv = LEVELS.find((v) => v.n === ex.level);
    const r = ex.result;
    this.root.innerHTML = `
      <div class="ls-top"><button type="button" class="small ls-back">← Dersler</button><span class="ls-badge lv${ex.level}">Seviye ${ex.level} sınavı</span></div>
      <h2 class="ls-title">📝 ${esc(lv?.title || '')}</h2>
      <p class="hint">${ex.qs.length} soru · geçme notu %${PASS * 100}. Bütün soruları cevapla, sonra “Bitir”e bas.</p>
      ${r ? `<div class="ch-result ${r.passed ? 'ok' : 'bad'}"><div class="ch-rstars">${r.passed ? '🏅' : '📚'} %${Math.round(r.pct * 100)}</div><b>${r.right}/${r.total} doğru — ${r.passed ? 'Tebrikler, seviyeyi geçtin!' : 'Geçme notu %70. Yanlışlarını incele, dersleri tekrar et ve yeniden dene.'}</b></div>` : ''}
      <ol class="ex-list">${ex.qs
        .map((q, i) => {
          const a = ex.answers[i];
          return `<li class="ls-q"><div class="ls-qq">${md(q.q)}</div><div class="ls-opts">${q.options
            .map((o, k) => {
              let cls = a === k ? 'sel' : '';
              if (r) cls = k === q.answer ? 'right' : a === k ? 'wrong' : '';
              return `<button type="button" class="ls-opt ${cls}" data-q="${i}" data-k="${k}" ${r ? 'disabled' : ''}>${String.fromCharCode(65 + k)}) ${md(o)}</button>`;
            })
            .join('')}</div>${r ? `<div class="ls-why"><b>${a === q.answer ? '✓' : '✗'}</b> ${md(q.explain || '')}${q.from ? ` <span class="muted">(${esc(q.from)})</span>` : ''}</div>` : ''}</li>`;
        })
        .join('')}</ol>
      <div class="ch-actions">${r ? '<button type="button" class="primary small ex-again">🔁 Yeni sorularla tekrar</button>' : `<button type="button" class="primary small ex-finish" ${Object.keys(ex.answers).length < ex.qs.length ? 'disabled' : ''}>Bitir (${Object.keys(ex.answers).length}/${ex.qs.length})</button>`}</div>`;
    this.root.querySelector('.ls-back').onclick = () => {
      this.view = 'home';
      this.render();
    };
    this.root.querySelectorAll('.ls-opt[data-q]').forEach((b) =>
      b.addEventListener('click', () => {
        ex.answers[Number(b.dataset.q)] = Number(b.dataset.k);
        const y = this.root.scrollTop;
        this.render();
        this.root.scrollTop = y;
      }),
    );
    this.root.querySelector('.ex-finish')?.addEventListener('click', () => {
      ex.result = gradeExam(ex.qs, ex.answers);
      const all = (this.progress.__exam ||= {});
      const prev = all[ex.level];
      all[ex.level] = { best: Math.max(prev?.best || 0, ex.result.pct), passed: !!prev?.passed || ex.result.passed };
      this.save();
      this.render();
      this.root.scrollTop = 0;
    });
    this.root.querySelector('.ex-again')?.addEventListener('click', () => this.startExam(ex.level));
  }

  renderAwards() {
    const S = this.summary();
    const got = new Set(earnedBadges(S).map((b) => b.id));
    const rows = skillMap(S);
    const stars = Object.values(S.ch).reduce((a, b) => a + b, 0);
    this.root.innerHTML = `
      <div class="ls-top"><button type="button" class="small ls-back">← Dersler</button><span class="ls-badge ch">🏅 Başarılar</span></div>
      <h2 class="ls-title">🏅 Başarılar ve beceri haritası</h2>
      <h3 class="aw-h">Beceri haritası</h3>
      <div class="sk-map">${rows
        .map(
          (r) => `<div class="sk-row"><span class="ls-badge lv${r.n}">S${r.n}</span><span class="sk-t">${esc(r.title)}</span>
          <span class="sk-bar"><span style="width:${(r.done / Math.max(1, r.total)) * 100}%"></span></span><span class="sk-n">${r.done}/${r.total}</span>
          <span class="sk-ex ${r.exam?.passed ? 'ok' : ''}">${r.exam ? `${r.exam.passed ? '✓' : '✗'} %${Math.round(r.exam.best * 100)}` : 'sınav —'}</span></div>`,
        )
        .join('')}
        <div class="sk-row"><span class="ls-badge ch">🎯</span><span class="sk-t">Tasarım görevleri</span><span class="sk-bar"><span style="width:${(stars / (CHALLENGES.length * 3)) * 100}%"></span></span><span class="sk-n">★ ${stars}/${CHALLENGES.length * 3}</span><span></span></div>
      </div>
      <h3 class="aw-h">Rozetler (${got.size}/${BADGES.length})</h3>
      <div class="bd-grid">${BADGES.map((b) => `<div class="bd-card ${got.has(b.id) ? 'on' : ''}"><span class="bd-ico">${b.icon}</span><b>${esc(b.title)}</b><small>${esc(b.desc)}</small></div>`).join('')}</div>
      <h3 class="aw-h">📜 Başarı sertifikası</h3>
      <p class="hint">Tamamladığın dersleri, sınav notlarını ve rozetlerini içeren yazdırılabilir bir sertifika oluştur (PDF olarak kaydedebilirsin).</p>
      <div class="cert-row"><input type="text" class="cert-name" maxlength="60" placeholder="Adın ve soyadın" value="${esc(this.progress.__name || '')}" aria-label="Sertifikadaki ad"/><button type="button" class="primary small cert-go" ${S.done.size ? '' : 'disabled title="Önce en az bir ders tamamla"'}>📜 Sertifika oluştur</button></div>`;
    this.root.querySelector('.ls-back').onclick = () => {
      this.view = 'home';
      this.render();
    };
    this.root.querySelector('.cert-go')?.addEventListener('click', () => {
      const name = this.root.querySelector('.cert-name').value.trim();
      this.progress.__name = name;
      this.save();
      this.opts.printCertificate?.(certificateHTML(name, this.summary()));
    });
  }

  renderChallenge() {
    const c = this.challenge;
    const best = this.chStars(c.id);
    const r = this.chResult;
    const PART = { battery: 'Pil', dcsupply: 'Güç kaynağı', resistor: 'Direnç', led: 'LED', switch: 'Anahtar', potentiometer: 'Potansiyometre', zener: 'Zener', ams1117: 'AMS1117', capacitor: 'Kondansatör', electrolytic: 'Elektrolitik', ne555: 'NE555', ldr: 'LDR', npn: 'NPN', lm358: 'LM358', uno: 'Arduino Uno', motor: 'Motor', nmos: 'N-MOSFET', tip120: 'TIP120', diode: 'Diyot', schottky: 'Schottky', hc00: '74HC00 (NAND)', breadboard: 'Breadboard' };
    this.root.innerHTML = `
      <div class="ls-top"><button type="button" class="small ls-back">← Dersler</button><span class="ls-badge ch">🎯 Tasarım görevi · ${'●'.repeat(c.difficulty)}${'○'.repeat(3 - c.difficulty)}</span></div>
      <h2 class="ls-title">${esc(c.title)} <span class="ch-best">${'★'.repeat(best)}${'☆'.repeat(3 - best)}</span></h2>
      <div class="ls-box note"><b>📋 Problem</b><div>${md(c.brief)}</div></div>
      ${c.drone ? '' : `<p class="ls-meta">🧰 İzin verilen parçalar: ${c.allowed.map((t) => `<span class="chip-s">${esc(PART[t] || t)}</span>`).join(' ')}</p>`}
      <div class="ch-actions">
        <button type="button" class="primary small ch-start">⚡ Görevi başlat</button>
        <button type="button" class="small ch-eval">✔ Değerlendir</button>
      </div>
      <p class="hint">${
        c.drone
          ? '“Görevi başlat” drone atölyesini görevin başlangıç tasarımıyla açar. Tasarla, ayarla ya da kodla; hazır olunca “Değerlendir”e bas.'
          : c.robot
            ? '“Görevi başlat” başlangıç robotunu kurar ve robot dünyasını açar. Kodu düzelt, pistte dene; hazır olunca “Değerlendir”e bas.'
            : '“Görevi başlat” başlangıç tezgâhını kurar ve Parçalar sekmesini izin verilen parçalarla sınırlar. Devreni kurunca “Değerlendir”e bas.'
      }</p>
      ${
        r
          ? `<div class="ch-result ${r.ok ? 'ok' : 'bad'}">
          <div class="ch-rstars">${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</div>
          <b>${r.ok ? (r.stars === 3 ? 'Mükemmel! Tüm bonuslar tamam.' : 'Görev başarılı! Bonusları da dene.') : 'Henüz olmadı — eksikleri gider ve tekrar dene.'}</b>
          <ul class="ch-checks">${r.checks.map((k) => `<li class="${k.ok ? 'ok' : 'no'}">${k.ok ? '✓' : '✗'} ${esc(k.text)}${k.req ? '' : ' <span class="muted">(bonus ★)</span>'}</li>`).join('')}</ul></div>`
          : ''
      }
      <details class="ls-hint"><summary>İpucu</summary>${md(c.hint)}</details>
      ${c.lesson && LESSONS.some((l) => l.id === c.lesson) ? `<p><button type="button" class="small ch-lesson">📘 İlgili ders: ${esc(LESSONS.find((l) => l.id === c.lesson).title)}</button></p>` : ''}`;
    this.root.querySelector('.ls-back').onclick = () => {
      this.view = 'home';
      this.opts.setLibraryFilter?.(null);
      this.render();
    };
    this.root.querySelector('.ch-start').onclick = () => {
      const bench = c.start();
      this.opts.loadCircuit?.(bench);
      this.opts.setLibraryFilter?.(c.allowed, c.title);
      this.opts.toast?.(c.drone ? 'Drone atölyesi görev için hazırlandı. Tasarla / ayarla / kodla; hazır olunca “Kontrol et”.' : c.robot ? 'Görev tezgâhı kuruldu. Kodu yaz, robot dünyasında dene; hazır olunca “Kontrol et”.' : 'Görev tezgâhı kuruldu. Parçalar sekmesinden izin verilen parçaları ekle.');
      if (c.robot) this.opts.openRobot?.({ track: c.robot });
      if (c.drone) this.opts.openDrone?.({ ...c.drone, state: bench.drone });
    };
    this.root.querySelector('.ch-eval').onclick = () => {
      const ctx = this.opts.getCtx?.();
      if (!ctx) return;
      if ((c.robot || c.drone) && !this._robotWait) {
        // pistte başsız deneme birkaç saniye sürer: önce bildirimi göster
        this._robotWait = true;
        this.opts.toast?.(c.drone ? '🛩 Drone başsız uçuşta deneniyor…' : '🤖 Robot pistte deneniyor…');
        setTimeout(() => {
          this.root.querySelector('.ch-eval')?.click();
          this._robotWait = false;
        }, 60);
        return;
      }
      this.chResult = scoreChallenge(c, ctx);
      if (this.chResult.stars > best) {
        this.progress.__ch = { ...(this.progress.__ch || {}), [c.id]: this.chResult.stars };
        this.save();
        this.opts.onProgress?.();
      }
      this.opts.toast?.(this.chResult.ok ? `🎯 ${'★'.repeat(this.chResult.stars)} Görev başarılı!` : 'Henüz olmadı; kontrol listesine bak.', this.chResult.ok ? 'ok' : 'bad');
      this.render();
    };
    const ll = this.root.querySelector('.ch-lesson');
    if (ll) ll.onclick = () => this.open(c.lesson);
  }

  renderHome() {
    const total = LESSONS.length;
    const done = LESSONS.filter((l) => this.isDone(l)).length;
    const next = LESSONS.find((l) => !this.isDone(l));
    const pct = total ? done / total : 0;
    const C = 2 * Math.PI * 30;
    let openLv;
    try {
      openLv = JSON.parse(localStorage.getItem(OPEN_KEY) || 'null');
    } catch {
      openLv = null;
    }
    if (!Array.isArray(openLv)) openLv = [next?.level ?? 1];
    const num = (l) => (l.title.match(/^(\d+\.\d+)\s+/) || [])[1] || '';
    const name = (l) => l.title.replace(/^\d+\.\d+\s+/, '');
    this.root.innerHTML = `
      <div class="ls-head ls-hero">
        <div class="ls-hero-top">
          <svg class="ls-ring" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="30" class="ls-ring-bg"/><circle cx="36" cy="36" r="30" class="ls-ring-fg" stroke-dasharray="${(pct * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 36 36)"/><text x="36" y="40" text-anchor="middle">%${Math.round(pct * 100)}</text></svg>
          <div class="ls-hero-txt">
            <h2>🎓 Öğretici simülasyon</h2>
            <div class="ls-progtext">${done} / ${total} ders tamamlandı · ${LEVELS.length} seviye</div>
            <div class="ls-prog"><div style="width:${pct * 100}%"></div></div>
          </div>
        </div>
        ${next ? `<button type="button" class="primary ls-continue" data-id="${next.id}"><span>${done ? 'Devam et' : 'Başla'}</span><b>${esc(next.title)}</b><i aria-hidden="true">→</i></button>` : '<div class="lesson-done">🏆 Tüm dersler bitti!</div>'}
        <p class="hint">Her ders: <b>📖 Konu</b> → <b>🔧 Uygulama</b> (simülasyon kontrol eder) → <b>❓ Sınav</b> → <b>📝 Özet</b>.</p>
        ${this.badgeStripHTML()}
      </div>
      ${TRACKS.map((tr) => {
        const lvs = LEVELS.filter((lv) => trackOf(lv) === tr.id);
        if (!lvs.length) return '';
        const tl = LESSONS.filter((l) => lvs.some((v) => v.n === l.level));
        const td = tl.filter((l) => this.isDone(l)).length;
        return `<section class="ls-track ls-track-${tr.id}" data-track="${tr.id}">
          <h3 class="ls-track-h"><span aria-hidden="true">${tr.id === 'uni' ? '🎓' : '📘'}</span><b>${esc(tr.title)}</b><small>Seviye ${lvs[0].n}–${lvs[lvs.length - 1].n} · ${td}/${tl.length} ders</small></h3>
          <p class="hint">${esc(tr.desc)}</p>
          ${lvs.map((lv) => {
        const ls = LESSONS.filter((l) => l.level === lv.n);
        const d = ls.filter((l) => this.isDone(l)).length;
        const isOpen = openLv.includes(lv.n);
        return `<details class="ls-level lv${lv.n}" data-lv="${lv.n}" ${isOpen ? 'open' : ''}>
          <summary class="ls-lvtitle"><span class="ls-lvico" aria-hidden="true">${LEVEL_ICONS[lv.n] || '🎓'}</span><span class="ls-lvname"><small>Seviye ${lv.n}</small><b>${esc(lv.title)}</b><span class="ls-lvbar"><i style="width:${ls.length ? (d / ls.length) * 100 : 0}%"></i></span></span><span class="ls-count">${d}/${ls.length}</span>${this.examButtonHTML(lv.n)}<span class="ls-chev" aria-hidden="true">›</span></summary>
          <p class="hint">${md(lv.desc)}</p>
          <div class="ls-cards">${ls
            .map((l) => {
              const ok = this.isDone(l);
              const p = this.progress[l.id];
              const started = !ok && p && ((p.steps || []).length || Object.keys(p.quiz || {}).length);
              const isNext = next && next.id === l.id;
              return `<button type="button" class="ls-card ${ok ? 'ok' : started ? 'started' : ''} ${isNext ? 'next' : ''}" data-id="${l.id}">
                <span class="ls-num">${ok ? '✓' : esc(num(l))}</span>
                <span class="ls-ct"><b>${esc(name(l))}</b><small>${esc(l.tagline || '')}</small>${(l.parts || []).length ? `<span class="ls-chips">${l.parts.slice(0, 3).map((x) => `<em>${esc(x)}</em>`).join('')}</span>` : ''}</span>
                <span class="ls-dur">${isNext ? '<span class="ls-nextb">Sıradaki</span>' : ''}${esc(l.duration || '')}</span>
              </button>`;
            })
            .join('')}</div>
        </details>`;
      }).join('')}
        </section>`;
      }).join('')}
      ${this.challengesHTML()}
      <p class="hint"><button type="button" class="link ls-reset">İlerlemeyi sıfırla</button></p>`;
    this.root.querySelectorAll('.ls-card[data-id], .ls-continue').forEach((b) => b.addEventListener('click', () => this.open(b.dataset.id)));
    this.root.querySelectorAll('[data-ch]').forEach((b) => b.addEventListener('click', () => this.openChallenge(b.dataset.ch)));
    this.root.querySelectorAll('[data-exam]').forEach((b) =>
      b.addEventListener('click', (e) => {
        e.preventDefault();
        this.startExam(Number(b.dataset.exam));
      }),
    );
    this.root.querySelectorAll('details.ls-level').forEach((d) =>
      d.addEventListener('toggle', () => {
        const open = [...this.root.querySelectorAll('details.ls-level[open]')].map((x) => Number(x.dataset.lv));
        try {
          localStorage.setItem(OPEN_KEY, JSON.stringify(open));
        } catch {
          /* depolama yok */
        }
      }),
    );
    this.root.querySelector('.ls-awards')?.addEventListener('click', () => {
      this.view = 'awards';
      this.render();
    });
    this.root.querySelector('.ls-reset').addEventListener('click', () => {
      if (!confirm('Tüm ders ilerlemen silinsin mi?')) return;
      this.progress = {};
      this.save();
      this.render();
    });
  }

  renderLesson() {
    const l = this.lesson;
    const lv = LEVELS.find((v) => v.n === l.level);
    const idx = LESSONS.indexOf(l);
    const done = this.stepsDone(l);
    const q = this.quizScore(l);
    const tabs = [
      ['theory', '📖 Konu'],
      ['practice', `🔧 Uygulama ${done.size}/${l.steps.length}`],
      ['quiz', `❓ Sınav${q.answered ? ` ${q.right}/${q.total}` : ''}`],
      ['summary', '📝 Özet'],
    ];
    const prog = (done.size + q.answered) / Math.max(1, l.steps.length + q.total);
    this.root.innerHTML = `
      <div class="ls-top">
        <button type="button" class="small ls-back">← Dersler</button>
        <span class="ls-badge lv${l.level}">Seviye ${l.level} · ${esc(lv?.title || '')}</span>
      </div>
      <div class="ls-band lv${l.level}">
        <span class="ls-lvico" aria-hidden="true">${LEVEL_ICONS[l.level] || '🎓'}</span>
        <div><h2 class="ls-title">${this.isDone(l) ? '✓ ' : ''}${esc(l.title)}</h2>
        <div class="ls-meta">⏱ ${esc(l.duration || '')}${l.parts?.length ? ` · 🧰 ${l.parts.map(esc).join(', ')}` : ''}</div></div>
      </div>
      <div class="ls-lprog" title="İlerleme"><i style="width:${(prog * 100).toFixed(0)}%"></i></div>
      ${l.goals?.length ? `<div class="ls-goals"><b>Bu derste öğreneceklerin</b><ul>${l.goals.map((g) => `<li>${md(g)}</li>`).join('')}</ul></div>` : ''}
      <div class="ls-tabs" role="tablist">${tabs.map(([k, t]) => `<button type="button" role="tab" aria-selected="${this.tab === k}" class="${this.tab === k ? 'on' : ''}" data-tab="${k}">${t}</button>`).join('')}</div>
      <div class="ls-body">${this.tabHTML(l)}</div>
      <div class="ls-nav">
        ${idx > 0 ? `<button type="button" class="small ls-prev">← ${esc(LESSONS[idx - 1].title)}</button>` : '<span></span>'}
        ${idx < LESSONS.length - 1 ? `<button type="button" class="small ${this.isDone(l) ? 'primary' : ''} ls-next">${esc(LESSONS[idx + 1].title)} →</button>` : ''}
      </div>`;
    this.root.querySelector('.ls-back').onclick = () => {
      this.view = 'home';
      this.render();
    };
    this.root.querySelectorAll('[data-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        this.tab = b.dataset.tab;
        this.render();
      }),
    );
    const prev = this.root.querySelector('.ls-prev');
    if (prev) prev.onclick = () => this.open(LESSONS[idx - 1].id);
    const nx = this.root.querySelector('.ls-next');
    if (nx) nx.onclick = () => this.open(LESSONS[idx + 1].id);
    const nx2 = this.root.querySelector('.ls-next2');
    if (nx2) nx2.onclick = () => this.open(LESSONS[idx + 1].id);
    this.bindTab(l);
  }

  tabHTML(l) {
    if (this.tab === 'theory') return this.theoryHTML(l);
    if (this.tab === 'practice') return this.practiceHTML(l);
    if (this.tab === 'quiz') return this.quizHTML(l);
    return this.summaryHTML(l);
  }

  theoryHTML(l) {
    if (!theoryReady(l)) {
      loadTheory(l.level).then(
        () => {
          if (this.view === 'lesson' && this.lesson === l && this.tab === 'theory') this.render();
        },
        () => {
          const el = this.root.querySelector('.ls-theory-wait');
          if (el) el.textContent = 'Konu anlatımı yüklenemedi. Sekmeyi yeniden açmayı dene.';
        },
      );
      return `<div class="ls-theory"><p class="hint ls-theory-wait">Konu anlatımı yükleniyor…</p></div>`;
    }
    // her terim bir derste yalnızca ilk geçtiği yerde sözlüğe bağlanır
    const seen = new Set();
    const blocks = (l.theory || [])
      .map((b, i) => {
        if (b.h) return `<h3 id="ls-h${i}">${md(b.h)}</h3>`;
        if (b.example) return exampleHTML(b.example, seen);
        if (b.recap) return `<div class="ls-recap"><b>📌 Özet</b><ul>${b.recap.map((x) => `<li>${autoLink(md(x), seen)}</li>`).join('')}</ul></div>`;
        if (b.check) return `<div class="ls-self"><b>🧠 Kendini sına</b><div class="hint">Önce kendin cevapla, sonra aç. Puanlanmaz.</div>${b.check.map((c, k) => `<details><summary><span class="n">${k + 1}</span>${md(c.q)}</summary><div class="a">${md(c.a)}</div></details>`).join('')}</div>`;
        if (b.p) return `<p>${autoLink(md(b.p), seen)}</p>`;
        if (b.list) return `<ul>${b.list.map((x) => `<li>${autoLink(md(x), seen)}</li>`).join('')}</ul>`;
        if (b.steps) return `<ol>${b.steps.map((x) => `<li>${md(x)}</li>`).join('')}</ol>`;
        if (b.code) return `<pre class="ls-code">${esc(b.code)}</pre>`;
        if (b.formula) return `<div class="ls-formula"><div class="f">${b.formula}</div>${b.where ? `<div class="w">${md(b.where)}</div>` : ''}</div>`;
        if (b.fig) return `<figure class="ls-fig">${b.fig}${b.caption ? `<figcaption>${md(b.caption)}</figcaption>` : ''}</figure>`;
        if (b.box) {
          const [ico, ttl] = BOX[b.box] || BOX.note;
          return `<div class="ls-box ${b.box}"><b>${ico} ${esc(b.title || ttl)}</b><div>${md(b.text)}</div></div>`;
        }
        if (b.table)
          return `<div class="ls-tablewrap"><table class="tbl ls-table"><thead><tr>${b.table.head.map((h) => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${b.table.rows
            .map((r) => `<tr>${r.map((c) => `<td>${md(String(c))}</td>`).join('')}</tr>`)
            .join('')}</tbody></table></div>`;
        if (b.calc)
          return `<div class="ls-calc" data-calc="${i}"><b>🧮 ${esc(b.calc.title || 'Hesap aracı')}</b><div class="ls-calc-in">${b.calc.inputs
            .map((p) => `<label>${esc(p.label)}<span><input type="number" step="any" data-k="${p.k}" value="${p.v}"/> ${esc(p.unit || '')}</span></label>`)
            .join('')}</div><div class="ls-calc-out"></div></div>`;
        return '';
      })
      .join('');
    // uzun anlatımlarda içindekiler şeridi ve tahmini okuma süresi
    const heads = (l.theory || []).map((b, i) => (b.h ? [i, b.h] : null)).filter(Boolean);
    const words = theoryWords(l.theory || []);
    const toc = heads.length >= 4 ? `<nav class="ls-toc"><span class="t">⏱ ≈ ${Math.max(1, Math.round(words / 160))} dk okuma</span>${heads.map(([i, h]) => `<button type="button" data-h="ls-h${i}">${md(h)}</button>`).join('')}</nav>` : '';
    return `${toc}<div class="ls-theory">${blocks}</div>
      <div class="ls-cta"><button type="button" class="primary ls-go">🔧 Uygulamaya geç →</button></div>`;
  }

  practiceHTML(l) {
    const done = this.stepsDone(l);
    const cur = l.steps.findIndex((_, i) => !done.has(i));
    const inputs = this.progress[l.id]?.inputs || {};
    const wbtn = l.world?.drone ? '<button type="button" class="small ls-world">🛩 Drone atölyesini aç</button>' : l.world?.robot ? '<button type="button" class="small ls-world">🤖 Robot dünyasını aç</button>' : '';
    const setup = l.setup
      ? `<div class="ls-setup"><div>${md(l.setupText || 'Bu dersin başlangıç devresini tezgâha kur.')}</div><button type="button" class="primary small ls-load">⚡ Başlangıç devresini kur</button> ${wbtn}<div class="hint">Mevcut devren silinir; Ctrl+Z ile geri alabilirsin.</div></div>`
      : `<div class="ls-setup"><div>${md(l.setupText || 'Bu derste devreyi kendin kuracaksın. Boş tezgâh için araç çubuğunda **🗋 Yeni**, parçalar için **Malzemeler** sekmesi.')}</div>${wbtn}</div>`;
    const steps = l.steps
      .map((s, i) => {
        const ok = done.has(i);
        const active = i === cur;
        const kind = s.kind || 'do';
        let body = `<div class="ls-stext">${md(s.text)}</div>`;
        if (active && s.hint) body += `<details class="ls-hint"><summary>İpucu</summary>${md(s.hint)}</details>`;
        if (active && (s.code || s.solution)) body += `<div class="ls-codebar"><button type="button" class="small primary ls-edit" data-i="${i}">✎ Kod düzenleyiciyi aç</button></div>`;
        if (active && s.solution)
          body += `<details class="ls-hint ls-sol"><summary>💡 Çözümü göster</summary><pre class="ls-code">${esc(s.solution)}</pre><button type="button" class="small ls-solload" data-i="${i}">Bu kodu karta yükle</button><div class="hint">Önce kendin dene — çözümü okuyup anlamak da öğrenmektir.</div></details>`;
        if (active && (kind === 'measure' || kind === 'calc')) {
          body += `<div class="ls-ans"><input type="text" inputmode="decimal" class="ls-in" data-i="${i}" placeholder="Değer" value="${esc(inputs[i] ?? '')}" aria-label="Cevap"/><span>${esc(s.unit || '')}</span><button type="button" class="small primary ls-check" data-i="${i}">Kontrol et</button></div><div class="ls-fb" data-fb="${i}"></div>`;
        }
        if (active && kind === 'predict') {
          body += `<div class="ls-opts">${s.options.map((o, k) => `<button type="button" class="small ls-pred" data-i="${i}" data-k="${k}">${md(o)}</button>`).join('')}</div><div class="ls-fb" data-fb="${i}"></div>`;
        }
        if (active && kind === 'observe') body += `<button type="button" class="small primary ls-obs" data-i="${i}">✓ Gözlemledim</button>`;
        if (ok && (kind === 'measure' || kind === 'calc') && inputs[i] != null) body += `<div class="ls-given">Cevabın: <b>${esc(inputs[i])} ${esc(s.unit || '')}</b></div>`;
        if (ok && kind === 'predict') body += `<div class="ls-given">Doğru tahmin: <b>${md(s.options[s.answer])}</b></div>`;
        if (ok && s.why) body += `<div class="ls-why"><b>🔎 Neden?</b> ${md(s.why)}</div>`;
        return `<li class="${ok ? 'ok' : ''} ${active ? 'cur' : ''}"><span class="mark">${ok ? '✓' : i + 1}</span><div><div class="ls-kind">${KIND_TAG[kind]}</div>${body}</div></li>`;
      })
      .join('');
    const all = done.size >= l.steps.length;
    return `${setup}<ol class="lesson-steps">${steps}</ol>
      ${
        all
          ? `<div class="lesson-done">🎉 Uygulama tamam! <button type="button" class="primary small ls-toquiz">❓ Sınava geç →</button></div>`
          : '<p class="hint">🔧 adımları devre üzerinde otomatik kontrol edilir. 📏 ölçüm adımlarında değeri aletten okuyup yazarsın; simülasyondaki gerçek değerle karşılaştırılır (±%5).</p>'
      }`;
  }

  quizHTML(l) {
    const q = this.progress[l.id]?.quiz || {};
    const items = (l.quiz || [])
      .map((qq, i) => {
        const chosen = q[i];
        const answered = chosen != null;
        return `<div class="ls-q ${answered ? (chosen === qq.answer ? 'right' : 'wrong') : ''}">
          <div class="ls-qq"><b>${i + 1}.</b> ${md(qq.q)}</div>
          <div class="ls-qo">${qq.options
            .map((o, k) => {
              const cls = answered ? (k === qq.answer ? 'right' : k === chosen ? 'wrong' : '') : '';
              return `<button type="button" class="ls-opt ${cls}" data-q="${i}" data-k="${k}" ${answered ? 'disabled' : ''}>${String.fromCharCode(65 + k)}) ${md(o)}</button>`;
            })
            .join('')}</div>
          ${answered ? `<div class="ls-why"><b>${chosen === qq.answer ? '✓ Doğru.' : '✗ Yanlış.'}</b> ${md(qq.explain || '')}</div>` : ''}
        </div>`;
      })
      .join('');
    const s = this.quizScore(l);
    return `<div class="ls-quiz">${items}</div>
      ${
        s.answered >= s.total
          ? `<div class="lesson-done">Puan: <b>${s.right} / ${s.total}</b> ${s.right === s.total ? '🏆 Mükemmel!' : s.right >= s.total * 0.6 ? '👍 İyi!' : '— konuyu tekrar okuyup yeniden dene.'} <button type="button" class="small ls-retry">Sınavı tekrarla</button> <button type="button" class="small primary ls-tosum">📝 Özet →</button></div>`
          : ''
      }`;
  }

  summaryHTML(l) {
    const done = this.isDone(l);
    return `<div class="ls-sum">
      <h3>Akılda kalsın</h3>
      <ul>${(l.summary || []).map((x) => `<li>${md(x)}</li>`).join('')}</ul>
      ${l.further ? `<div class="ls-box tip"><b>🚀 Kendin dene</b><div>${md(l.further)}</div></div>` : ''}
      ${done ? `<div class="ls-celebrate"><div class="ls-confetti" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div><div class="ls-cel-ico">🎉</div><b>Tebrikler! Bu ders tamamlandı.</b><span>${this.quizScore(l).right}/${this.quizScore(l).total} sınav sorusu doğru</span>${LESSONS[LESSONS.indexOf(l) + 1] ? `<button type="button" class="primary ls-next2">Sonraki ders: ${esc(LESSONS[LESSONS.indexOf(l) + 1].title)} →</button>` : ''}</div>` : '<p class="hint">Dersi tamamlamak için tüm uygulama adımlarını bitir ve sınavı cevapla.</p>'}
    </div>`;
  }

  bindTab(l) {
    const r = this.root;
    const go = (tab) => {
      this.tab = tab;
      this.render();
      this.root.scrollTop = 0;
    };
    r.querySelector('.ls-go')?.addEventListener('click', () => go('practice'));
    r.querySelector('.ls-toquiz')?.addEventListener('click', () => go('quiz'));
    r.querySelector('.ls-tosum')?.addEventListener('click', () => go('summary'));
    r.querySelector('.ls-load')?.addEventListener('click', () => {
      try {
        this.opts.loadCircuit?.(l.setup());
        this.opts.toast?.('Başlangıç devresi kuruldu.');
        if (l.id === 'l12-robot') this.opts.openRobot?.({ track: 'oval' });
        else openWorld();
      } catch (err) {
        this.opts.toast?.(`Devre kurulamadı: ${err.message}`, 'bad');
      }
    });
    const openWorld = () => {
      if (l.world?.robot) this.opts.openRobot?.({ track: l.world.robot });
      else if (l.world?.drone) this.opts.openDrone?.(l.world.drone);
    };
    r.querySelector('.ls-world')?.addEventListener('click', openWorld);
    r.querySelectorAll('.ls-toc button').forEach((b) => b.addEventListener('click', () => r.querySelector(`#${b.dataset.h}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })));
    r.querySelectorAll('.ls-calc').forEach((el) => {
      const b = l.theory?.[Number(el.dataset.calc)]?.calc;
      if (!b) return;
      const upd = () => {
        const vals = {};
        el.querySelectorAll('input').forEach((inp) => (vals[inp.dataset.k] = parseFloat(inp.value)));
        let out;
        try {
          out = b.out(vals);
        } catch {
          out = '—';
        }
        el.querySelector('.ls-calc-out').innerHTML = md(out);
      };
      el.querySelectorAll('input').forEach((inp) => inp.addEventListener('input', upd));
      upd();
    });
    r.querySelectorAll('.ls-check').forEach((b) => b.addEventListener('click', () => this.checkAnswer(l, Number(b.dataset.i))));
    r.querySelectorAll('.ls-edit').forEach((b) => b.addEventListener('click', () => this.opts.editCode?.()));
    r.querySelectorAll('.ls-solload').forEach((b) =>
      b.addEventListener('click', () => {
        const st = l.steps[Number(b.dataset.i)];
        if (this.opts.setCode?.(st.solution)) this.opts.toast?.('Çözüm kodu karta yüklendi.');
      }),
    );
    r.querySelectorAll('.ls-in').forEach((inp) =>
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') this.checkAnswer(l, Number(inp.dataset.i));
      }),
    );
    r.querySelectorAll('.ls-obs').forEach((b) => b.addEventListener('click', () => this.complete(l, Number(b.dataset.i))));
    r.querySelectorAll('.ls-pred').forEach((b) =>
      b.addEventListener('click', () => {
        const i = Number(b.dataset.i);
        const s = l.steps[i];
        const k = Number(b.dataset.k);
        if (k === s.answer) return this.complete(l, i);
        const fb = r.querySelector(`[data-fb="${i}"]`);
        fb.className = 'ls-fb bad';
        fb.innerHTML = `✗ ${md(s.wrong?.[k] || 'Tekrar düşün. Konu sekmesine göz atabilirsin.')}`;
      }),
    );
    r.querySelectorAll('.ls-opt').forEach((b) =>
      b.addEventListener('click', () => {
        this.rec(l.id).quiz[Number(b.dataset.q)] = Number(b.dataset.k);
        this.save();
        this.render();
      }),
    );
    r.querySelector('.ls-retry')?.addEventListener('click', () => {
      this.rec(l.id).quiz = {};
      this.save();
      this.render();
    });
  }

  /** Ölçüm / hesap cevabını kontrol eder. */
  checkAnswer(l, i) {
    const r = this.root;
    const s = l.steps[i];
    const inp = r.querySelector(`.ls-in[data-i="${i}"]`);
    if (!inp) return;
    const val = parseNum(inp.value);
    this.rec(l.id).inputs[i] = inp.value;
    this.save();
    const fb = r.querySelector(`[data-fb="${i}"]`);
    let expected = null;
    try {
      expected = typeof s.answer === 'function' ? s.answer(this.opts.getCtx?.()) : s.answer;
    } catch {
      expected = null;
    }
    if (expected == null || !Number.isFinite(expected)) {
      fb.className = 'ls-fb bad';
      fb.innerHTML = md(s.notReady || 'Önce devreyi kur ve ölçüm aletini doğru bağla; simülasyon çalışıyor olmalı.');
      return;
    }
    if (answerOk(val, expected, s.tol ?? 0.05, s.abs ?? 0)) return this.complete(l, i);
    fb.className = 'ls-fb bad';
    const dir = Number.isFinite(val) ? (val > expected ? 'Bulduğun değer biraz fazla.' : 'Bulduğun değer biraz az.') : 'Bir sayı yaz (ör. 12,5).';
    fb.innerHTML = `✗ Tam değil. ${dir} ${s.retryHint ? md(s.retryHint) : ''}`;
  }

  complete(l, i) {
    const rec = this.rec(l.id);
    if (!rec.steps.includes(i)) rec.steps.push(i);
    this.save();
    this.opts.toast?.('✓ Adım tamamlandı!');
    this.render();
  }

  /** Devre durumu değiştikçe çağrılır: sıradaki "kur/yap" adımlarını otomatik kontrol eder. */
  update(ctx) {
    const l = this.lesson;
    if (this.view !== 'lesson' || !l) return false;
    const done = this.stepsDone(l);
    let changed = false;
    for (let i = 0; i < l.steps.length; i++) {
      if (done.has(i)) continue;
      const s = l.steps[i];
      if (s.kind && s.kind !== 'do') break; // kullanıcı girdisi bekleyen adım
      let ok = false;
      try {
        ok = !!s.check(ctx);
      } catch {
        ok = false;
      }
      if (!ok) break;
      done.add(i);
      this.rec(l.id).steps.push(i);
      changed = true;
    }
    if (changed) {
      this.save();
      if (this.tab === 'practice') this.render();
    }
    return changed;
  }
}
