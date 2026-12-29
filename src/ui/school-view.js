// Okul görünümü (robot ve uçuş okulu): adım listesi, adım anlatımı ve canlı koşul listesi.
import { blocksHTML, bindCalcs, md, esc } from './blocks.js';
import { ICON } from './icons.js';
import { t, lang } from '../i18n.js';
import './school.css';

const name = (x) => (lang() === 'en' ? x.en : x.title);

/** Okulun adım listesi. o: { school, steps, progress, onStep(id) } */
export function renderSchool(host, o) {
  const { steps, progress } = o;
  const n = steps.filter((s) => progress.done[s.id]).length;
  const next = steps.find((s) => !progress.done[s.id]) || steps[0];
  host.innerHTML = `<div class="sc-home">
    <div class="sc-intro"><h3>${esc(t(o.school.title))}</h3><p>${esc(t(o.school.desc))}</p>
      <div class="sc-prog"><progress max="${steps.length}" value="${n}"></progress><span>${n} / ${steps.length} <span class="no-i18n">${lang() === 'en' ? 'steps' : 'adım'}</span></span></div>
      <button type="button" class="primary" data-step="${next.id}">${n ? (n === steps.length ? t('Baştan tekrar et') : t('Devam et')) : t('Başla')}: ${esc(name(next))}</button></div>
    ${o.school.chapters
      .map(
        (c) => `<section class="sc-ch"><h4>${ICON[c.icon] || ''} ${esc(name(c))}</h4><ol>${c.steps
          .map((s) => `<li><button type="button" data-step="${s.id}" class="${progress.done[s.id] ? 'done' : ''}${s.id === next.id ? ' next' : ''}"><span class="sc-dot" aria-hidden="true">${progress.done[s.id] ? ICON.check : ''}</span>${esc(name(s))}${progress.done[s.id] ? `<span class="sr-only"> (${t('tamamlandı')})</span>` : ''}</button></li>`)
          .join('')}</ol></section>`,
      )
      .join('')}
  </div>`;
  host.querySelectorAll('[data-step]').forEach((b) => (b.onclick = () => o.onStep(b.dataset.step)));
}

/**
 * Adım anlatımı. o: { step, i, n, onBack, onStep(yön), onSolution?, onStart, onCode?, tools?: html }
 * Dönüş: { checks(run), done(run) }
 */
export function renderStep(host, o) {
  const s = o.step;
  host.innerHTML = `<div class="sc-step">
    <div class="sc-top"><button type="button" class="sc-back">${ICON.back} ${t('Adımlar')}</button><span class="muted">${esc(name(s.chapter))} · ${o.i + 1} / ${o.n}</span>
      <span class="sc-nav"><button type="button" class="icon" data-n="-1" ${o.i ? '' : 'disabled'} title="${t('Önceki adım')}" aria-label="${t('Önceki adım')}">${ICON.chevl}</button><button type="button" class="icon" data-n="1" ${o.i < o.n - 1 ? '' : 'disabled'} title="${t('Sonraki adım')}" aria-label="${t('Sonraki adım')}">${ICON.chevr}</button></span></div>
    <div class="sc-cols">
      <div class="sc-text"><h3>${esc(name(s))}</h3>${blocksHTML(s.text, new Set(), 'sc-h')}</div>
      <div class="sc-goal">
        <h4>${ICON.target} ${t('Hedef')}</h4><p class="sc-g">${md(s.goal)}</p>
        <ul class="sc-checks">${s.checks.map((c, i) => `<li data-c="${i}"><span class="sc-dot" aria-hidden="true"></span><span>${esc(c.t)}</span><b class="no-i18n"></b></li>`).join('')}</ul>
        <div class="sc-msg" role="status" hidden></div>
        ${o.tools || ''}
        ${o.onCode ? `<button type="button" class="primary sc-code">${ICON.code} ${t('Kodlamaya geç')}</button>` : ''}
        <div class="sc-hints"></div>
        <div class="sc-help"><button type="button" class="sc-hint">${ICON.bulb} ${t('İpucu')}</button>${o.onSolution ? `<button type="button" class="sc-sol">${ICON.eye} ${t('Çözümü göster')}</button>` : ''}<button type="button" class="sc-res" title="${t('Adımın ilk programına dön')}">${ICON.reset} ${t('Baştan')}</button></div>
      </div>
    </div></div>`;
  const $ = (q) => host.querySelector(q);
  bindCalcs(host, s.text);
  $('.sc-back').onclick = o.onBack;
  host.querySelectorAll('.sc-nav button').forEach((b) => (b.onclick = () => o.onStep(Number(b.dataset.n))));
  if (o.onCode) $('.sc-code').onclick = o.onCode;
  let h = 0;
  $('.sc-hint').onclick = (e) => {
    $('.sc-hints').insertAdjacentHTML('beforeend', `<p>${ICON.bulb}<span>${md(s.hints[h++])}</span></p>`);
    if (h >= s.hints.length) e.currentTarget.disabled = true;
  };
  let armed = 0;
  if (o.onSolution) $('.sc-sol').onclick = (e) => {
    if (!armed) {
      armed = 1;
      e.currentTarget.innerHTML = `${ICON.eye} ${t('Programım silinsin, çözümü yükle')}`;
      return;
    }
    armed = 0;
    e.currentTarget.innerHTML = `${ICON.eye} ${t('Çözümü göster')}`;
    o.onSolution();
  };
  $('.sc-res').onclick = o.onStart;
  const msg = $('.sc-msg');
  let key = '';
  return {
    /** Koşulların canlı durumu */
    checks(run) {
      host.querySelectorAll('.sc-checks li').forEach((li, i) => {
        li.classList.toggle('ok', run.got[i]);
        li.firstChild.innerHTML = run.got[i] ? ICON.check : '';
        const v = li.querySelector('b');
        if (v.textContent !== run.val[i]) v.textContent = run.val[i];
      });
      const k = run.done ? 'ok' : run.failed || '';
      if (k === key) return;
      key = k;
      msg.hidden = !k;
      msg.className = `sc-msg ${run.done ? 'ok' : 'bad'}`;
      msg.innerHTML = run.done ? `<p><b>${t('Adım tamam!')}</b></p><p>${md(s.after)}</p>${o.i < o.n - 1 ? `<button type="button" class="primary">${t('Sonraki adım')} ${ICON.chevr}</button>` : `<p>${t('Okulu bitirdin.')}</p>`}` : k ? `<p>${md(t(k))}</p>` : '';
      if (run.done) {
        msg.querySelector('button')?.addEventListener('click', () => o.onStep(1));
        msg.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    },
  };
}
