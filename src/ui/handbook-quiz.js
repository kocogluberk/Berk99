// El Kitabı soruları: bölüm sınavı ve malzeme tanıma (her sorudan sonra açıklama), usta sınavı (sonunda sonuç, isteğe bağlı süre).
import { esc, md } from './blocks.js';
import { ICON } from './icons.js';

export const shuffle = (a) => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};
export const PASS = 70;

/**
 * @param host kök öğe
 * @param o { title, items: [{ q, o, a, why, c?, ct?, img? }], exam?, minutes?, t, onDone(pct), onExit(), openChapter?(id), again() }
 * @returns { stop() }
 */
export function runQuiz(host, o) {
  const t = o.t;
  const T = (s) => esc(t(s));
  const n = o.items.length;
  const ans = Array(n).fill(null);
  let i = 0;
  let timer = 0;
  const end = o.minutes ? Date.now() + o.minutes * 60000 : 0;
  const stop = () => clearInterval(timer);

  function show(focus = true) {
    const q = o.items[i];
    const picked = ans[i];
    const reveal = !o.exam && picked !== null;
    host.innerHTML = `
      <div class="hq-top"><button type="button" class="small ghost hq-exit">${ICON.back} ${T('Sınavdan çık')}</button><b>${esc(o.title)}</b><span class="hq-count">${i + 1} / ${n}</span>${end ? `<span class="hq-time" aria-label="${T('Kalan süre')}"></span>` : ''}</div>
      <div class="hq-bar" aria-hidden="true"><i style="width:${((i + (picked !== null ? 1 : 0)) / n) * 100}%"></i></div>
      ${q.ct ? `<p class="hint hq-ch">${esc(q.ct)}</p>` : ''}
      ${q.img ? `<img class="hq-img" src="${q.img}" alt="${T('Tanınacak malzeme')}" width="480" height="300"/>` : ''}
      <h3 class="hq-q" tabindex="-1">${md(q.q)}</h3>
      <div class="hq-o">${q.o
        .map((x, k) => {
          const c = reveal ? (k === q.a ? 'ok' : k === picked ? 'bad' : '') : picked === k ? 'on' : '';
          return `<button type="button" data-k="${k}" class="${c}"${reveal ? ' disabled' : ''}${o.exam ? ` aria-pressed="${picked === k}"` : ''}><span>${'ABCD'[k]}</span><span>${md(x)}</span>${reveal && k === q.a ? ICON.check : ''}</button>`;
        })
        .join('')}</div>
      <div class="hq-why" role="status">${reveal ? `<b>${T(picked === q.a ? 'Doğru.' : 'Yanlış.')}</b> ${md(q.why)}` : ''}</div>
      <div class="hq-nav">${i ? `<button type="button" class="small hq-prev">${ICON.back} ${T('Önceki')}</button>` : '<span></span>'}<button type="button" class="small primary hq-next"${!o.exam && picked === null ? ' disabled' : ''}>${T(i === n - 1 ? 'Bitir' : 'Sonraki')}</button></div>`;
    host.querySelector('.hq-exit').addEventListener('click', () => {
      stop();
      o.onExit();
    });
    host.querySelectorAll('.hq-o button').forEach((b) =>
      b.addEventListener('click', () => {
        ans[i] = Number(b.dataset.k);
        show(false);
        host.querySelector(o.exam ? `.hq-o [data-k="${ans[i]}"]` : '.hq-next').focus({ preventScroll: true });
      }),
    );
    host.querySelector('.hq-prev')?.addEventListener('click', () => (i--, show()));
    host.querySelector('.hq-next').addEventListener('click', () => (i === n - 1 ? finish() : (i++, show())));
    if (focus) host.querySelector('.hq-q').focus({ preventScroll: true });
    tick();
  }

  function tick() {
    const el = host.querySelector('.hq-time');
    if (!el) return;
    const s = Math.max(0, Math.round((end - Date.now()) / 1000));
    el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    el.classList.toggle('low', s < 60);
    if (!s) finish();
  }

  function finish() {
    stop();
    const ok = ans.filter((x, k) => x === o.items[k].a).length;
    const pct = Math.round((ok / n) * 100);
    o.onDone?.(pct);
    const by = new Map();
    o.items.forEach((q, k) => {
      if (!q.c) return;
      const r = by.get(q.c) || { t: q.ct, ok: 0, n: 0 };
      r.n++;
      if (ans[k] === q.a) r.ok++;
      by.set(q.c, r);
    });
    const wrong = o.items.map((q, k) => [q, ans[k]]).filter(([q, a]) => a !== q.a);
    host.innerHTML = `
      <div class="hq-top"><button type="button" class="small ghost hq-exit">${ICON.back} ${T('Kitaba dön')}</button><b>${esc(o.title)}</b></div>
      <div class="hq-score ${pct >= PASS ? 'ok' : ''}" tabindex="-1"><strong>%${pct}</strong><span>${ok} / ${n} ${T('doğru')}. ${T(pct >= PASS ? 'Geçtin.' : 'Geçme notu %70. Yanlışlarına bakıp yeniden dene.')}</span></div>
      ${by.size > 1 ? `<h3>${T('Bölümlere göre')}</h3><div class="hq-by">${[...by].sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n).map(([c, r]) => `<button type="button" data-c="${c}"><span>${esc(r.t)}</span><i aria-hidden="true"><u style="width:${(r.ok / r.n) * 100}%"></u></i><b>${r.ok}/${r.n}</b></button>`).join('')}</div>` : ''}
      ${wrong.length ? `<h3>${T('Yanlışlar ve boş bırakılanlar')}</h3><ol class="hq-wrong">${wrong.map(([q, a]) => `<li>${q.img ? `<img src="${q.img}" alt="" width="120" height="75"/>` : ''}<b>${md(q.q)}</b>${a === null ? `<span class="x">${T('Boş')}</span>` : `<span class="x">${ICON.close} ${md(q.o[a])}</span>`}<span class="v">${ICON.check} ${md(q.o[q.a])}</span><p>${md(q.why)}</p></li>`).join('')}</ol>` : ''}
      <div class="hq-nav"><span></span><button type="button" class="small primary hq-again">${T('Yeniden çöz')}</button></div>`;
    host.querySelector('.hq-exit').addEventListener('click', () => o.onExit());
    host.querySelector('.hq-again').addEventListener('click', () => o.again());
    host.querySelectorAll('.hq-by button').forEach((b) => b.addEventListener('click', () => o.openChapter?.(b.dataset.c)));
    host.querySelector('.hq-score').focus({ preventScroll: true });
    host.scrollIntoView?.({ block: 'start' });
  }

  if (end) timer = setInterval(() => (host.isConnected ? tick() : stop()), 1000);
  show(false);
  return { stop };
}
