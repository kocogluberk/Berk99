// Laboratuvar raporu: bir proje ya da dersin föyünden ölçüm tablosu, şekiller, sorular ve sonuçla doldurulan rapor (PDF / Word).
import { reportHtml, reportDocx } from '../export/report.js';
import { loadProjectLab, loadLessonExtra } from '../labs/index.js';
import { labError, steps } from '../labs/num.js';
import { PROJECTS, projectInfo } from '../projects.js';
import { LESSONS } from '../lessons/index.js';
import { svgToPng } from './plot-xy.js';
import { toBase64 } from '../pcb/zip.js';
import { ICON } from './icons.js';

const KEY = 'devre3b.labs';
const FIGS = 'devre3b.labfigs';
const FIG_MAX = 8;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const read = (k) => {
  try {
    const v = JSON.parse(localStorage.getItem(k));
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
};
const sizeOf = (svg) => {
  const m = svg.match(/viewBox="[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)"/);
  return m ? [+m[1], +m[2]] : [860, 300];
};

/** 0.0147, 'A' → "14,7 mA" */
export function si(v, unit) {
  if (!Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  const [k, p] = a >= 1e6 ? [1e6, 'M'] : a >= 1e3 ? [1e3, 'k'] : a >= 1 || a < 1e-12 ? [1, ''] : a >= 1e-3 ? [1e-3, 'm'] : a >= 1e-6 ? [1e-6, 'µ'] : [1e-9, 'n'];
  const x = v / k;
  return `${x.toFixed(Math.max(0, 2 - Math.floor(Math.log10(Math.max(1, Math.abs(x)))))).replace('.', ',')} ${p}${unit}`;
}

/** Devredeki ölçü aletlerinin o anki okumaları: [{ label, text }] */
export function instruments({ circuit, sim }) {
  const out = [];
  for (const c of circuit.components) {
    const r = sim.result?.comp?.get(c.id);
    if (!r) continue;
    if (c.type === 'voltmeter') out.push({ label: c.label, text: si(r.V, 'V') });
    else if (c.type === 'ammeter') out.push({ label: c.label, text: si(r.I, 'A') });
    else if (c.type === 'multimeter' && r.reading?.value != null) out.push({ label: c.label, text: si(r.reading.value, r.reading.unit.replace('~', '')) });
  }
  return out;
}

const pct = (e) => (e == null ? '—' : `%${Math.abs(e) < 0.05 ? '0,0' : Math.abs(e).toFixed(1).replace('.', ',')}`);

/** Rapor blokları (HTML ve Word ortak; şekiller hazır verilir) */
export function reportBlocks(lab, s, parts, figs, t = (x) => x) {
  const b = [{ h: t('Amaç') }, { p: lab.aim }];
  if (lab.theory?.length) b.push({ h: t('Kuram') }, { ul: lab.theory });
  if (parts?.length) b.push({ h: t('Malzeme listesi') }, { table: { head: [t('Adet'), t('Parça')], rows: parts.map((x) => [String(x.n), t(x.name)]) } });
  if (lab.design?.length > 1) b.push({ h: t('Tasarım hesabı') }, { table: { head: lab.design[0].map((x) => t(x)), rows: lab.design.slice(1) } });
  if (lab.procedure?.length) b.push({ h: t('Deneyin yapılışı') }, { ol: steps(lab.procedure) });
  const rows = lab.expected.slice(1).map((r, i) => [r[0], r[1], s.m[i]?.trim() || '—', pct(labError(r[1], s.m[i]))]);
  b.push({ h: t('Ölçümler') }, { table: { head: [t('Ölçüm'), t('Kuram'), t('Ölçülen'), t('Bağıl hata')], rows } });
  const extra = s.x.filter((r) => r[0]?.trim() || r[2]?.trim());
  if (extra.length) b.push({ p: t('Ek ölçümler') }, { table: { head: [t('Ölçüm'), t('Kuram'), t('Ölçülen'), t('Bağıl hata')], rows: extra.map((r) => [r[0] || '—', r[1] || '—', r[2] || '—', pct(labError(r[1], r[2]))]) } });
  if (figs.length) b.push({ h: t('Şekiller') }, ...figs.map((f, i) => ({ ...f, caption: `${t('Şekil')} ${i + 1}. ${f.caption || ''}` })));
  if (lab.questions?.length) {
    b.push({ h: t('Sorular ve cevaplar') });
    steps(lab.questions).forEach((q, i) => b.push({ q: `${i + 1}. ${q}` }, ...(s.a[i]?.trim() || '—').split(/\n+/).map((p) => ({ p }))));
  }
  b.push({ h: t('Sonuç ve yorum') }, ...(s.end?.trim() || '—').split(/\n+/).map((p) => ({ p })));
  b.push({ note: t('Ölçümler Arcyra devre simülasyonunda alındı.') });
  return b;
}

export class LabReport {
  /**
   * @param modal #lab-modal
   * @param o { ctx(), openProject(p), openLesson(id), figures() → [{ icon, name, get() → [{ svg | png, w?, h?, caption }] }], print(html, name), save, toast, t, lang(), fileBase }
   */
  constructor(modal, o) {
    this.m = modal;
    this.o = o;
    this.db = read(KEY);
    this.db.me = { ...this.db.me };
    this.db.labs = this.db.labs && typeof this.db.labs === 'object' ? this.db.labs : {};
    this.figs = read(FIGS);
    modal.addEventListener('click', (e) => e.target === modal && this.close());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden && $visible(modal)) {
        e.stopPropagation();
        this.close();
      }
    });
  }

  close() {
    clearInterval(this.timer);
    this.save();
    this.m.hidden = true;
    this.m.innerHTML = '';
  }

  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.db));
    } catch {
      this.warnFull();
    }
  }

  saveFigs() {
    try {
      localStorage.setItem(FIGS, JSON.stringify(this.figs));
    } catch {
      this.warnFull();
    }
  }

  warnFull() {
    if (!this.warned) this.o.toast(this.o.t('Depolama alanı dolu: rapor bu pencere kapanınca saklanmaz. Şimdi PDF ya da Word olarak kaydet.'), 'bad');
    this.warned = true;
  }

  async openProject(name) {
    const p = PROJECTS.find((q) => q.name === name);
    const lab = p && (await loadProjectLab(name));
    if (!lab) return this.o.toast(this.o.t('Bu projenin föyü bulunamadı.'), 'bad');
    const circuit = () => this.o.openProject(p);
    this.show(`p:${name}`, name, lab, projectInfo(p).parts, circuit);
  }

  async openLesson(id) {
    const l = LESSONS.find((q) => q.id === id);
    const lab = l && (await loadLessonExtra(id))?.lab;
    if (!lab) return this.o.toast(this.o.t('Bu dersin föyü bulunamadı.'), 'bad');
    this.show(`l:${id}`, l.title, lab, null, l.setup ? () => this.o.openLesson(id) : null);
  }

  show(id, title, lab, parts, circuit) {
    const t = this.o.t;
    const st = (this.db.labs[id] ||= {});
    st.m ||= [];
    st.x ||= [];
    st.a ||= [];
    st.c ||= [];
    st.end ||= '';
    const me = this.db.me;
    this.cur = { id, title, lab, parts, st };
    const list = (h, xs, open) => (xs?.length ? `<details ${open ? 'open' : ''}><summary>${esc(t(h))}</summary><ul>${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : '');
    const rows = lab.expected.slice(1);
    this.m.innerHTML = `<div class="modal-card lr-card" role="dialog" aria-modal="true" aria-label="${esc(t('Laboratuvar raporu'))}">
      <div class="modal-head"><div><h2>${ICON.flask} ${esc(t('Laboratuvar raporu'))}</h2><p class="muted">${esc(t(title))}</p></div><button type="button" class="ds-close" title="${esc(t('Kapat (Esc)'))}">${ICON.close}</button></div>
      <div class="lr-body">
        <section><h3>${esc(t('Bilgiler'))}</h3><div class="lr-me">${[['name', 'Ad soyad'], ['no', 'Numara'], ['course', 'Ders'], ['group', 'Grup'], ['teacher', 'Öğretim elemanı'], ['org', 'Kurum']].map(([k, n]) => `<label>${esc(t(n))}<input type="text" maxlength="80" data-me="${k}" value="${esc(me[k])}"/></label>`).join('')}</div></section>
        <section><h3>${esc(t('Föy'))}</h3><p>${esc(lab.aim)}</p>${lab.safety?.length ? `<div class="lr-safe"><b>${ICON.warn} ${esc(t('Güvenlik'))}</b><ul>${lab.safety.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
          ${list('Kuram', lab.theory)}
          ${lab.design?.length > 1 ? `<details><summary>${esc(t('Tasarım hesabı'))}</summary><div class="lr-tbl"><table><thead><tr>${lab.design[0].map((h) => `<th>${esc(t(h))}</th>`).join('')}</tr></thead><tbody>${lab.design.slice(1).map((r) => `<tr>${r.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>` : ''}
          ${list('Sık yapılan hatalar', lab.errors)}</section>
        <section><h3>${esc(t('Deneyin yapılışı'))}</h3>${circuit ? `<button type="button" class="small lr-circ">${ICON.bolt} ${esc(t('Devreyi kur'))}</button>` : ''}<ol class="lr-steps">${steps(lab.procedure).map((x, i) => `<li><label><input type="checkbox" data-c="${i}" ${st.c[i] ? 'checked' : ''}/> <span>${esc(x)}</span></label></li>`).join('')}</ol></section>
        <section><h3>${esc(t('Ölçümler'))}</h3><div class="lr-inst" aria-live="off"></div>
          <div class="lr-tbl"><table class="lr-meas"><thead><tr><th>${esc(t('Ölçüm'))}</th><th>${esc(t('Kuram'))}</th><th>${esc(t('Ölçtüğün'))}</th><th>${esc(t('Hata'))}</th></tr></thead><tbody>
          ${rows.map((r, i) => `<tr data-m="${i}"><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td><input type="text" value="${esc(st.m[i])}" aria-label="${esc(r[0])}"/></td><td class="e"></td></tr>`).join('')}</tbody><tbody class="lr-x"></tbody></table></div>
          <div class="lr-act"><button type="button" class="small ghost lr-addrow">＋ ${esc(t('Ölçüm ekle'))}</button><button type="button" class="small ghost lr-ref" aria-pressed="false">${esc(t('Simülasyon değerlerini göster'))}</button></div>
          <div class="lr-refs" hidden><ul>${rows.map((r) => `<li>${esc(r[0])}: <b>${esc(r[2])}</b></li>`).join('')}</ul></div></section>
        <section><h3>${esc(t('Şekiller'))}</h3><p class="hint">${esc(t('Açık olan devreden al. Osiloskop ve seri grafik için önce simülasyonu çalıştır.'))}</p><div class="lr-act lr-src"></div><div class="lr-figs"></div></section>
        <section><h3>${esc(t('Sorular'))}</h3>${(lab.questions || [])
          .map((q, i) => `<div class="lr-q"><label><b>${i + 1}.</b> ${esc(q)}<textarea rows="3" data-a="${i}">${esc(st.a[i])}</textarea></label>${lab.answers?.[i] ? `<details><summary>${esc(t('Örnek cevap'))}</summary><p>${esc(lab.answers[i])}</p></details>` : ''}</div>`)
          .join('')}</section>
        <section><h3>${esc(t('Sonuç ve yorum'))}</h3><textarea rows="5" class="lr-end" placeholder="${esc(t('Ölçümler kuramla uyuştu mu? Farkın nedeni ne olabilir? Bu deneyden ne öğrendin?'))}">${esc(st.end)}</textarea></section>
        ${lab.extend?.length ? `<section>${list('Projeyi geliştir', lab.extend)}</section>` : ''}
      </div>
      <div class="lr-foot"><span class="hint lr-prog"></span><button type="button" class="small ghost lr-clear">${esc(t('Temizle'))}</button><button type="button" class="small lr-word">${ICON.file} Word</button><button type="button" class="small primary lr-pdf">${ICON.print} ${esc(t('Yazdır / PDF'))}</button></div></div>`;
    this.m.hidden = false;
    const $ = (s) => this.m.querySelector(s);
    const $$ = (s) => this.m.querySelectorAll(s);
    $('.ds-close').onclick = () => this.close();
    const dirty = () => {
      this.save();
      this.progress();
    };
    $$('[data-me]').forEach((i) => i.addEventListener('input', () => ((me[i.dataset.me] = i.value), dirty())));
    $$('[data-c]').forEach((i) => i.addEventListener('change', () => ((st.c[i.dataset.c] = i.checked), dirty())));
    $$('[data-a]').forEach((i) => i.addEventListener('input', () => ((st.a[i.dataset.a] = i.value), dirty())));
    $('.lr-end').addEventListener('input', (e) => ((st.end = e.target.value), dirty()));
    if (circuit)
      $('.lr-circ').addEventListener('click', () => {
        this.close();
        circuit();
        this.o.toast(t('Devre kuruldu. Ölçümünü alınca raporu yeniden aç; yazdıkların saklanır.'));
      });
    // ölçüm satırları
    const errCell = (tr, theory, v) => {
      const e = labError(theory, v);
      const td = tr.querySelector('.e');
      td.textContent = v?.trim() ? pct(e) : '';
      td.className = `e ${e == null || !v?.trim() ? '' : Math.abs(e) <= 5 ? 'ok' : Math.abs(e) <= 15 ? 'mid' : 'bad'}`;
    };
    let last = null; // aletten okunan değerin yazılacağı kutu
    $$('[data-m]').forEach((tr) => {
      const i = Number(tr.dataset.m);
      const inp = tr.querySelector('input');
      inp.addEventListener('focus', () => (last = inp));
      inp.addEventListener('input', () => {
        st.m[i] = inp.value;
        errCell(tr, rows[i][1], inp.value);
        dirty();
      });
      errCell(tr, rows[i][1], st.m[i]);
    });
    const drawX = () => {
      $('.lr-x').innerHTML = st.x.map((r, i) => `<tr data-x="${i}">${[0, 1, 2].map((k) => `<td><input type="text" data-k="${k}" value="${esc(r[k])}" aria-label="${esc(t(['Ölçüm', 'Kuram', 'Ölçtüğün'][k]))}"/></td>`).join('')}<td class="e"></td><td class="d"><button type="button" class="small ghost ib" title="${esc(t('Sil'))}">${ICON.close}</button></td></tr>`).join('');
      $$('[data-x]').forEach((tr) => {
        const r = st.x[tr.dataset.x];
        errCell(tr, r[1], r[2]);
        tr.querySelectorAll('input').forEach((inp) => {
          if (inp.dataset.k === '2') inp.addEventListener('focus', () => (last = inp));
          inp.addEventListener('input', () => {
            r[inp.dataset.k] = inp.value;
            errCell(tr, r[1], r[2]);
            dirty();
          });
        });
        tr.querySelector('button').onclick = () => {
          st.x.splice(Number(tr.dataset.x), 1);
          drawX();
          dirty();
        };
      });
    };
    drawX();
    $('.lr-addrow').onclick = () => {
      st.x.push(['', '', '']);
      drawX();
      $('.lr-x tr:last-child input').focus();
    };
    $('.lr-ref').onclick = (e) => {
      const r = $('.lr-refs');
      r.hidden = !r.hidden;
      e.currentTarget.setAttribute('aria-pressed', !r.hidden);
      e.currentTarget.textContent = t(r.hidden ? 'Simülasyon değerlerini göster' : 'Simülasyon değerlerini gizle');
    };
    // canlı alet okumaları: tıklanınca seçili kutuya yazılır
    const box = $('.lr-inst');
    const live = () => {
      const L = instruments(this.o.ctx());
      const sig = L.map((x) => x.label).join('|');
      if (box.dataset.sig !== sig) {
        box.dataset.sig = sig;
        box.innerHTML = L.length ? `<span class="hint">${esc(t('Aletlerden oku:'))}</span>${L.map((_, i) => `<button type="button" class="chip" data-in="${i}"></button>`).join('')}` : `<span class="hint">${esc(t('Açık devrede ölçü aleti yok; değerleri elle yaz.'))}</span>`;
        box.querySelectorAll('[data-in]').forEach((b) =>
          b.addEventListener('click', () => {
            const target = last?.isConnected ? last : [...$$('.lr-meas [data-m] input')].find((i) => !i.value.trim());
            if (!target) return;
            target.value = b.dataset.v;
            target.dispatchEvent(new Event('input'));
          }),
        );
      }
      box.querySelectorAll('[data-in]').forEach((b, i) => {
        b.dataset.v = L[i].text;
        b.textContent = `${L[i].label} ${L[i].text}`;
      });
    };
    live();
    clearInterval(this.timer);
    this.timer = setInterval(live, 500);
    // şekiller
    $('.lr-src').innerHTML = this.o.figures().map((f, i) => `<button type="button" class="small" data-f="${i}">${f.icon} ${esc(t(f.name))}</button>`).join('');
    $$('[data-f]').forEach((b) =>
      b.addEventListener('click', async () => {
        const F = (this.figs[id] ||= []);
        if (F.length >= FIG_MAX) return this.o.toast(`${t('En çok')} ${FIG_MAX} ${t('şekil eklenebilir.')}`, 'bad');
        b.disabled = true;
        try {
          const got = await this.o.figures()[b.dataset.f].get();
          if (!got?.length) return this.o.toast(t('Burada henüz çizilecek veri yok.'), 'bad');
          F.push(...got.slice(0, FIG_MAX - F.length));
          this.saveFigs();
          this.drawFigs();
          this.progress();
        } catch (e) {
          console.error(e);
          this.o.toast(`${t('Şekil alınamadı')}: ${e.message}`, 'bad');
        } finally {
          b.disabled = false;
        }
      }),
    );
    this.drawFigs();
    $('.lr-clear').onclick = () => {
      if (!confirm(t('Bu rapora yazdığın her şey silinsin mi?'))) return;
      delete this.db.labs[id];
      delete this.figs[id];
      this.save();
      this.saveFigs();
      this.show(id, title, lab, parts, circuit);
    };
    $('.lr-pdf').onclick = (e) => this.export('pdf', e.currentTarget);
    $('.lr-word').onclick = (e) => this.export('docx', e.currentTarget);
    this.progress();
  }

  drawFigs() {
    const t = this.o.t;
    const F = this.figs[this.cur.id] || [];
    const box = this.m.querySelector('.lr-figs');
    box.innerHTML = F.map((f, i) => `<figure data-i="${i}"><img alt=""/><figcaption><input type="text" maxlength="140" value="${esc(f.caption)}" aria-label="${esc(t('Şekil açıklaması'))}"/><button type="button" class="small ghost ib" title="${esc(t('Sil'))}">${ICON.close}</button></figcaption></figure>`).join('');
    box.querySelectorAll('figure').forEach((el) => {
      const i = Number(el.dataset.i);
      el.querySelector('img').src = F[i].svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(F[i].svg)}` : `data:image/png;base64,${F[i].png}`;
      el.querySelector('input').addEventListener('change', (e) => {
        F[i].caption = e.target.value;
        this.saveFigs();
      });
      el.querySelector('button').onclick = () => {
        F.splice(i, 1);
        this.saveFigs();
        this.drawFigs();
        this.progress();
      };
    });
  }

  progress() {
    const { lab, st, id } = this.cur;
    const t = this.o.t;
    const n = lab.expected.length - 1;
    const m = st.m.filter((x) => x?.trim()).length;
    const q = lab.questions?.length || 0;
    const a = st.a.filter((x) => x?.trim()).length;
    const el = this.m.querySelector('.lr-prog');
    if (el) el.textContent = `${t('Ölçüm')} ${m}/${n} · ${t('Soru')} ${a}/${q} · ${t('Şekil')} ${(this.figs[id] || []).length}${st.end.trim() ? '' : ` · ${t('sonuç yazılmadı')}`}`;
  }

  async export(kind, btn) {
    const { title, lab, parts, st, id } = this.cur;
    const t = this.o.t;
    const me = this.db.me;
    btn.disabled = true;
    try {
      const word = kind === 'docx';
      const figs = [];
      for (const f of this.figs[id] || []) {
        if (f.svg && !word) figs.push({ svg: f.svg, caption: f.caption });
        else if (f.svg) {
          const [w, h] = sizeOf(f.svg);
          figs.push({ png: await svgToPng(f.svg, w, h, Math.max(1, 1800 / w)), caption: f.caption });
        } else figs.push({ png: { b64: f.png, w: f.w, h: f.h }, caption: f.caption });
      }
      const meta = {
        title: t(title),
        lang: this.o.lang(),
        portrait: true,
        rows: [[t('Hazırlayan'), me.name], [t('Numara'), me.no], [t('Ders'), me.course], [t('Grup'), me.group], [t('Öğretim elemanı'), me.teacher], [t('Kurum'), me.org], [t('Tarih'), new Date().toLocaleDateString(this.o.lang() === 'en' ? 'en-GB' : 'tr-TR')]],
      };
      const blocks = reportBlocks(lab, st, parts, figs, t);
      const name = `${this.o.fileBase(title)}-rapor`;
      if (word) await this.o.save({ name: `${name}.docx`, data: toBase64(reportDocx(meta, blocks)), encoding: 'base64', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', filters: [{ name: 'Word', extensions: ['docx'] }] });
      else await this.o.print(reportHtml(meta, blocks), name);
    } catch (e) {
      console.error(e);
      this.o.toast(`${t('Rapor oluşturulamadı')}: ${e.message}`, 'bad');
    } finally {
      btn.disabled = false;
    }
  }
}

/** Üstünde başka pencere yokken Esc bu pencereyi kapatır */
const $visible = (m) => ![...document.querySelectorAll('.modal:not([hidden])')].some((x) => x !== m && Number(getComputedStyle(x).zIndex) > Number(getComputedStyle(m).zIndex));
