// Lehim istasyonu kartı: uç sıcaklığı, alaşım, uç tipi, alt araçlar, "Tel ver", canlı ped/bacak sıcaklığı,
// son eklemin incelemesi ve kart özeti. Yalnız havya kipinde, sahnenin üstünde görünür.
import { ALLOYS } from '../solder/joint.js';
import { summaryText } from '../solder/board.js';
import { ICON } from './icons.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TOOL_LABELS = [
  ['iron', ICON.iron, 'Havya'],
  ['pump', ICON.pump, 'Pompa'],
  ['wick', ICON.wick, 'Fitil'],
  ['flux', ICON.drop, 'Flux'],
  ['cutter', ICON.cut, 'Şerit kes'],
];
/** Araç yardımı: masaüstü (fare/klavye) ve dokunmatik (parmak) sürümleri */
const TOOL_HELP = {
  iron: {
    desk: 'Pede/bacağa basılı tut → 1–2 sn ısıt → tel ver (S, sağ tık ya da “Tel ver”) → teli çek → havyayı kaldır.',
    touch: 'Bir parmakla pede/bacağa basılı tut → 1–2 sn ısıt → diğer başparmakla “Tel ver”e bas → önce teli, sonra parmağını kaldır.',
  },
  pump: {
    desk: 'Eklemi basılı tutarak erit, bırakınca pompa lehimi çeker.',
    touch: 'Ekleme parmağınla basılı tut (lehim erir), parmağını kaldırınca pompa lehimi çeker.',
  },
  wick: {
    desk: 'Fitili ekleme koy, havyayla bastır: eriyen lehim örgüye çekilir (köprüleri temizler).',
    touch: 'Ekleme basılı tut: fitil ısınır, eriyen lehim örgüye çekilir (köprüleri temizler).',
  },
  flux: {
    desk: 'Eklem üzerine tıkla: flux oksidi çözer, soğuk eklemi düzeltmeyi kolaylaştırır.',
    touch: 'Ekleme dokun: flux oksidi çözer, soğuk eklemi düzeltmeyi kolaylaştırır.',
  },
  cutter: {
    desk: 'Şeritli pertinaksta bir deliğe tıkla: şerit o noktada kesilir (tekrar tıkla: geri al).',
    touch: 'Şeritli pertinaksta bir deliğe dokun: şerit o noktada kesilir (tekrar dokun: geri al).',
  },
};

/** Dokunmatik arayüz mü (Android yatay düzeni ya da kaba işaretçi)? Klavye/sağ tık ipuçları gizlenir. */
export function touchUI() {
  if (typeof document === 'undefined') return false;
  if (document.documentElement.classList.contains('aland')) return true;
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches;
}

/** Basılı tutulunca tel veren düğme davranışı */
function holdToFeed(btn, tool) {
  const on = (e) => {
    e.preventDefault();
    e.stopPropagation();
    tool.setFeed(true);
    try {
      btn.setPointerCapture?.(e.pointerId);
      navigator.vibrate?.(10);
    } catch {
      /* yakalama / titreşim yok */
    }
  };
  const off = () => tool.setFeed(false);
  btn.addEventListener('pointerdown', on);
  btn.addEventListener('pointerup', off);
  btn.addEventListener('pointercancel', off);
  btn.addEventListener('lostpointercapture', off);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
}

export class SolderStation {
  constructor(stage, tool, t = (s) => s) {
    this.tool = tool;
    this.t = t;
    const el = document.createElement('section');
    el.id = 'solder-station';
    el.className = 'solder-card';
    el.hidden = true;
    el.innerHTML = `
      <header><b>${ICON.iron} ${t('Lehim istasyonu')}</b><span class="ss-temp" title="${t('Uç sıcaklığı / ayar')}"><span class="ss-act">25</span> °C</span>
        <button type="button" class="ss-min ib" title="${t('Küçült')}">${ICON.chev}</button></header>
      <div class="ss-body">
        <label class="ss-set">${t('Ayar')} <input type="range" min="200" max="450" step="10" value="330" aria-label="${t('Uç sıcaklığı')}"><output>330 °C</output></label>
        <div class="ss-tools" role="radiogroup" aria-label="${t('Araç')}">${TOOL_LABELS.map(([id, ic, l]) => `<button type="button" data-tool="${id}" role="radio"><span>${ic}</span>${t(l)}</button>`).join('')}</div>
        <div class="ss-row">
          <label>${t('Lehim')} <select data-k="alloy">${Object.entries(ALLOYS).map(([k, v]) => `<option value="${k}">${esc(t(v.name))} · ${v.melt} °C</option>`).join('')}</select></label>
          <label>${t('Uç')} <select data-k="tipSize"><option value="chisel">${t('Keski (kalın)')}</option><option value="fine">${t('Konik (ince)')}</option></select></label>
        </div>
        <div class="ss-bars">
          <div class="ss-bar" data-b="Tp"><span>${t('Ped')}</span><i><b></b><em></em></i><output>–</output></div>
          <div class="ss-bar" data-b="Tl"><span>${t('Bacak')}</span><i><b></b><em></em></i><output>–</output></div>
          <div class="ss-bar" data-b="v"><span>${t('Lehim')}</span><i class="vol"><b></b><em class="lo"></em><em class="hi"></em></i><output>–</output></div>
        </div>
        <button type="button" class="ss-feed">${t('Tel ver')} <small></small></button>
        <p class="ss-help"></p>
        <div class="ss-inspect" hidden></div>
        <p class="ss-sum"></p>
      </div>`;
    stage.appendChild(el);
    this.el = el;
    const q = (s) => el.querySelector(s);
    this.$ = q;
    const range = q('.ss-set input');
    range.addEventListener('input', () => {
      tool.set = +range.value;
      q('.ss-set output').textContent = `${range.value} °C`;
    });
    q('.ss-tools').addEventListener('click', (e) => {
      const b = e.target.closest('[data-tool]');
      if (b) tool.setTool(b.dataset.tool);
    });
    el.querySelectorAll('select[data-k]').forEach((s) =>
      s.addEventListener('change', () => {
        tool[s.dataset.k] = s.value;
        this.render(true);
      }),
    );
    holdToFeed(q('.ss-feed'), tool);
    // dokunmatik: sahnenin sol altında başparmakla basılı tutulan büyük "Tel ver"
    const thumb = document.createElement('button');
    thumb.type = 'button';
    thumb.className = 'ss-thumb';
    thumb.hidden = true;
    thumb.setAttribute('aria-label', t('Tel ver (basılı tut)'));
    thumb.innerHTML = `<span class="ss-thumb-ico">〰</span><b>${t('Tel ver')}</b>`;
    holdToFeed(thumb, tool);
    stage.appendChild(thumb);
    this.thumb = thumb;
    this.stage = stage;
    q('.ss-min').addEventListener('click', () => {
      el.classList.toggle('min');
    });
    // kart üzerindeki dokunuşlar sahneye geçmesin
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.render(true);
  }

  show(on) {
    this.el.hidden = !on;
    this.stage.classList.toggle('soldering', on);
    if (on) this.render(true);
    else this.thumb.hidden = true;
  }

  /** İlk kullanımda güvenlik uyarısı */
  safety() {
    const box = this.$('.ss-inspect');
    box.hidden = false;
    box.className = 'ss-inspect warn';
    box.innerHTML = `<b>${ICON.warn} ${this.t('Gerçek havyada güvenlik')}</b><ul>
      <li>${this.t('Uç 300 °C’nin üstündedir: yalnız sapından tut, kullanmadığında standına koy.')}</li>
      <li>${this.t('Flux dumanını soluma: havalandırma ya da duman emici kullan.')}</li>
      <li>${this.t('Gözlük tak: kesilen bacaklar ve sıçrayan lehim göze gelebilir.')}</li>
      <li>${this.t('Kurşunlu lehimden sonra ellerini yıka; yiyecek-içeceği masadan uzak tut.')}</li></ul>`;
  }

  /** Son eklemin incelemesi (büyüteç) */
  inspect(name, g, j) {
    const box = this.$('.ss-inspect');
    box.hidden = false;
    const cls = g.q === 'good' ? 'ok' : ['little', 'much'].includes(g.q) || (g.q === 'bridge' && g.harmless) ? 'warn' : 'bad';
    box.className = `ss-inspect ${cls}`;
    const harmless = g.q === 'bridge' && g.harmless ? ` <small>(${this.t('aynı bakır yolda: zararsız ama gereksiz')})</small>` : '';
    const vol = j ? ` · ${this.t('lehim')} ${Math.round(j.v * 100)}%` : '';
    box.innerHTML = `<div class="ss-q"><span class="ss-ico">${ICON.search} ${g.icon}</span><b>${esc(name)}: ${this.t(g.label)}</b>${harmless}<small>${vol}</small></div>
      <p>${this.t(g.msg)}</p>${g.q === 'good' ? '' : `<p class="ss-tip">${ICON.bulb} ${this.t(g.tip)}</p>`}`;
  }

  render(full = false) {
    if (this.el.hidden && !full) return;
    const T = this.tool;
    const q = this.$;
    q('.ss-act').textContent = Math.round(T.ironT);
    q('.ss-temp').classList.toggle('cold', T.ironT < T.melt);
    if (full) {
      this.el.querySelectorAll('[data-tool]').forEach((b) => {
        b.classList.toggle('on', b.dataset.tool === T.tool);
        b.setAttribute('aria-checked', String(b.dataset.tool === T.tool));
      });
      q('select[data-k="alloy"]').value = T.alloy;
      q('select[data-k="tipSize"]').value = T.tipSize;
      q('.ss-set input').value = T.set;
      q('.ss-set output').textContent = `${T.set} °C`;
      const touch = touchUI();
      this.el.classList.toggle('touch', touch);
      q('.ss-help').textContent = this.t(TOOL_HELP[T.tool][touch ? 'touch' : 'desk']);
      q('.ss-feed small').textContent = `(${this.t(touch ? 'basılı tut' : 'basılı tut · S')})`;
      q('.ss-feed').hidden = T.tool !== 'iron';
      this.thumb.hidden = this.el.hidden || !touch || T.tool !== 'iron';
    }
    q('.ss-feed').classList.toggle('on', T.feeding);
    this.thumb.classList.toggle('on', T.feeding);
    const st = T.state();
    const j = st.live;
    const melt = T.melt;
    const bar = (k, val, max) => {
      const b = q(`.ss-bar[data-b="${k}"]`);
      b.querySelector('b').style.width = `${Math.max(0, Math.min(100, (val / max) * 100))}%`;
      return b;
    };
    for (const k of ['Tp', 'Tl']) {
      const b = bar(k, j ? j[k] : 25, 450);
      b.querySelector('em').style.left = `${(melt / 450) * 100}%`;
      b.classList.toggle('hot', !!j && j[k] >= melt);
      b.querySelector('output').textContent = j ? `${Math.round(j[k])} °C` : '–';
    }
    const vb = bar('v', j ? j.v : 0, 3);
    vb.querySelector('.lo').style.left = `${(0.45 / 3) * 100}%`;
    vb.querySelector('.hi').style.left = `${(1.7 / 3) * 100}%`;
    vb.querySelector('output').textContent = j ? `${Math.round(j.v * 100)}%` : '–';
    const sum = st.summary;
    q('.ss-sum').textContent = sum ? (sum.total ? `${this.t('Kart')}: ${summaryText(sum)}` : this.t('Kartta henüz eklem yok.')) : this.t('Sahnede lehimlenebilir kart yok: Montaj kategorisinden pertinaks ya da PCB kiti ekle.');
    if (T.idle > 90 && T.on && !this._idleWarned) {
      this._idleWarned = true;
      this.inspect(this.t('Uyarı'), { q: 'cold', icon: '⏲', label: 'Havya boşta', msg: 'Havya uzun süredir sıcak ve boşta. Gerçekte ucu kalaylayıp standına koy ya da istasyonu kapat: uç oksitlenir.', tip: 'İş bitince Seç aracına geç (istasyon soğur).' });
    }
    if (T.idle < 1) this._idleWarned = false;
  }
}
