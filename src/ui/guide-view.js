// Kod rehberi görünümü: { nasil: bloklar, akis: [...], kod: [{ at, n, t, d }], dene: [{ t, find, to, d, olc }], ileri: [...] }
// at: kodda aynen geçen satır parçası · n: gösterilecek satır sayısı · find/to: denenecek değişiklik (kodda bir kez geçer)
import { blocksHTML, bindCalcs, md, esc } from './blocks.js';
import { highlight } from './editor.js';
import { ICON } from './icons.js';
import { t } from '../i18n.js';

const W = 340;
const wrap = (s, n) => {
  const out = [''];
  for (const w of String(s).split(' ')) {
    if ((out[out.length - 1] + ' ' + w).trim().length > n) out.push(w);
    else out[out.length - 1] = (out[out.length - 1] + ' ' + w).trim();
  }
  return out;
};
const text = (x, y, lines, cls = '') => `<text x="${x}" y="${y - (lines.length - 1) * 7.5 + 4}" text-anchor="middle" class="${cls}">${lines.map((l, i) => `<tspan x="${x}" dy="${i ? 15 : 0}">${esc(l)}</tspan>`).join('')}</text>`;

/**
 * Akış şeması. Satırlar: ['bas', metin] · ['is', metin] · ['eger', soru, evet işi] · ['don', metin] (başa dön)
 * “eger” evet ise sağdaki iş yapılır ve başa dönülür; hayırsa bir alt satıra inilir.
 */
export function flowSVG(rows) {
  const CX = 112;
  const RX = 266;
  let y = 8;
  let body = '';
  let loopY = null;
  let prev = null;
  const link = (y0, y1, lbl) => `<path d="M${CX} ${y0}V${y1 - 5}" class="fl"/><path d="M${CX - 4} ${y1 - 6}l4 6l4 -6z" class="fa"/>${lbl ? `<text x="${CX + 7}" y="${(y0 + y1) / 2 + 3}" class="fs">${esc(lbl)}</text>` : ''}`;
  const backs = [];
  for (const [kind, a, b] of rows) {
    if (kind === 'don') continue;
    const L = wrap(a, kind === 'eger' ? 21 : 28);
    const h = kind === 'eger' ? 44 + L.length * 13 : 18 + L.length * 15;
    const gap = prev ? (prev.kind === 'eger' ? 26 : 18) : 0;
    if (prev) body += link(prev.y, prev.y + gap, prev.kind === 'eger' ? t('hayır') : '');
    y += gap;
    if (kind !== 'bas' && loopY == null) loopY = y - gap / 2;
    const m = y + h / 2;
    if (kind === 'eger') {
      body += `<path d="M${CX} ${y}L${CX + 100} ${m}L${CX} ${y + h}L${CX - 100} ${m}Z" class="fq"/>${text(CX, m, L)}`;
      const R = wrap(b, 19);
      const rh = 14 + R.length * 15;
      body += `<path d="M${CX + 100} ${m}H${RX - 66}" class="fl"/><path d="M${RX - 71} ${m - 4}l6 4l-6 4z" class="fa"/><text x="${CX + 86}" y="${m - 8}" class="fs">${esc(t('evet'))}</text><rect x="${RX - 65}" y="${m - rh / 2}" width="130" height="${rh}" rx="6" class="fb"/>${text(RX, m, R)}`;
      backs.push(m);
    } else body += `<rect x="${CX - 100}" y="${y}" width="200" height="${h}" rx="${kind === 'bas' ? h / 2 : 6}" class="${kind === 'bas' ? 'fst' : 'fb'}"/>${text(CX, m, L)}`;
    prev = { kind, y: y + h };
    y += h;
  }
  const back = rows.find((r) => r[0] === 'don');
  let H = y + 10;
  if (back && loopY != null) {
    const yb = y + 14;
    H = yb + 22;
    body += `<path d="M${CX} ${y}V${yb}H6V${loopY}H${CX - 6}" class="fl"/><path d="M${CX - 7} ${loopY - 4}l6 4l-6 4z" class="fa"/><text x="${CX + 8}" y="${yb + 14}" class="fs">${esc(back[1] || t('başa dön'))}</text>`;
    if (backs.length) body += `<path d="M${W - 5} ${Math.min(...backs)}V${yb}H${CX}" class="fl"/>${backs.map((m) => `<path d="M${RX + 65} ${m}H${W - 5}" class="fl"/>`).join('')}`;
  }
  return `<svg class="gd-flow" viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="${esc(t('Programın akış şeması'))}">${body}</svg>`;
}

/** Kodda bölümün satır aralığı (1'den başlar). */
export function spanOf(code, k) {
  const lines = code.split('\n');
  const i = lines.findIndex((l) => l.includes(k.at));
  return i < 0 ? null : { from: i + 1, to: Math.min(lines.length, i + (k.n || 1)) };
}

/** @param o { code, onShow(from,to), onTry(deney), canTry } */
export function renderGuide(host, g, o) {
  const en = (s) => t(s);
  const snip = (k) => {
    const s = spanOf(o.code, k);
    if (!s) return '';
    const L = o.code.split('\n').slice(s.from - 1, s.to);
    const pad = Math.min(...L.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
    return `<pre class="ls-code gd-code no-i18n">${highlight(L.map((l) => l.slice(pad)).join('\n'), 'c')}</pre>`;
  };
  // başlıklar t() ile çevrilir; Türkçe anlatımın içindeki tek sözcükler (“Git”, “Dur”) ayrıca çevrilmesin
  host.innerHTML = `<div class="gd no-i18n">
    ${g.nasil ? `<section><h3>${en('Nasıl çalışır?')}</h3>${blocksHTML(g.nasil, new Set(), 'gd-n')}</section>` : ''}
    ${g.akis ? `<section><h3>${en('Programın akışı')}</h3>${flowSVG(g.akis)}</section>` : ''}
    ${g.kod?.length ? `<section><h3>${en('Kod ne yapıyor?')}</h3><ol class="gd-steps">${g.kod.map((k, i) => `<li><h4>${md(k.t)}</h4>${snip(k)}<p>${md(k.d)}</p>${o.onShow ? `<button type="button" class="gd-go" data-k="${i}">${ICON.code} ${en('Kodda göster')}</button>` : ''}</li>`).join('')}</ol></section>` : ''}
    ${g.dene?.length ? `<section><h3>${en('Değiştir ve ölç')}</h3><p class="muted">${o.kind === 'bench' ? en('Bir değeri değiştir, devreyi çalıştır, sonucu karşılaştır.') : o.kind === 'drone' ? en('Bir değeri değiştir, görevi uçur, sonucu karşılaştır.') : en('Bir değeri değiştir, robotu çalıştır, sonucu karşılaştır.')}</p>${g.dene.map((d, i) => `<div class="gd-try"><h4>${md(d.t)}</h4><p class="gd-diff no-i18n"><code>${esc(d.find.trim())}</code> <span aria-hidden="true">→</span> <code>${esc(d.to.trim())}</code></p><p>${md(d.d)}</p>${d.olc ? `<p class="gd-res"><b>${en('Ölçülen')}:</b> ${md(d.olc)}</p>` : ''}${o.onTry ? `<button type="button" data-d="${i}">${ICON.play} ${en('Dene')}</button>` : ''}</div>`).join('')}${o.onTry ? `<button type="button" class="gd-orig" hidden>${ICON.undo} ${en('İlk koda dön')}</button>` : ''}</section>` : ''}
    ${g.ileri?.length ? `<section><h3>${en('Sıra sende')}</h3><ul>${g.ileri.map((x) => `<li>${md(x)}</li>`).join('')}</ul></section>` : ''}
  </div>`;
  if (g.nasil) bindCalcs(host, g.nasil);
  host.querySelectorAll('.gd-go').forEach((b) => (b.onclick = () => {
    const s = spanOf(o.code, g.kod[b.dataset.k]);
    if (s) o.onShow(s.from, s.to);
  }));
  host.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => {
    o.onTry(g.dene[b.dataset.d]);
    host.querySelectorAll('[data-d]').forEach((x) => x.classList.toggle('on', x === b));
    host.querySelector('.gd-orig').hidden = false;
  }));
  const orig = host.querySelector('.gd-orig');
  if (orig)
    orig.onclick = () => {
      o.onTry(null);
      orig.hidden = true;
      host.querySelectorAll('[data-d]').forEach((x) => x.classList.remove('on'));
    };
}
