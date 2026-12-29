// Formül dizgisini okunaklı matematik düzenine çevirir (bağımlılıksız, yalnız HTML + CSS).
//  - X_ab / X_(a b) → alt simge, x^2 / e^(−t/τ) → üst simge
//  - "a / b" (ve kısa "a/b") → üst üste kesir; sol taraf ·, × ve yan yana çarpım zinciri, sağ taraf tek terim
//  - √(…) ve √x → üstü çizgili kök
//  - tek harfli değişkenler italik; birimler ("5 V"), sayılar ve kelimeler dik
//  - satırlar (\n) alt alta, 3+ boşlukla ayrılmış eşitlikler ayrı kutucuk; "Etiket:  …" ve "(not)" ayrı biçim
// Girdi içeriğe aittir (güvenilir); HTML varlıkları (&lt; vb.) olduğu gibi korunur.

const OPS = new Set(['=', '+', '−', '-', '±', '∓', '≈', '≤', '≥', '<', '>', '→', '←', '↔', '⇒', '∝', '≡', '≠', ',', ';', ':', '|', '∥', '‖', '∗', '…', '⊕', '∧', '∨', '~', '%', '!']);
const MUL = new Set(['·', '×', '⋅']);
const OPEN = { '(': ')', '[': ']', '{': '}' };
const LETTER = /[\p{L}′″‴'̅̂̃̇̈⃗]/u;
const WORDCH = /[\p{L}\p{N}′″‴⁗'̅̂̃̇̈⃗₀-₉ₐ-ₜ⁰-⁹⁺⁻ⁿ⁽⁾°∞∂∇∫∮∑Σ∏ℏ%‰]/u;
const SUPCH = /[⁰¹²³⁴-⁹⁺⁻ⁿ]/; // alt simgenin ardındaki hazır üs: V_rms² → V'nin karesi
const NUM = /^[0-9][0-9.,]*$/;
// Kısa (≤ 3 harf) ama değişken çarpımı olmayan kelimeler ve birimler: dik yazılır
const UPRIGHT = new Set(['ve', 'ile', 'ya', 'da', 'de', 'ise', 'veya', 'için', 'bit', 'baz', 'yük', 'boş', 'tam', 'dB', 'dBm', 'dBV', 'Hz', 'kHz', 'MHz', 'GHz', 'mV', 'µV', 'kV', 'mA', 'µA', 'nA', 'kA', 'mW', 'kW', 'MW', 'kΩ', 'MΩ', 'mΩ', 'µF', 'nF', 'pF', 'mF', 'mH', 'µH', 'nH', 'ms', 'µs', 'ns', 'ps', 'rad', 'rpm', 'Wh', 'kWh', 'mAh', 'VA', 'kVA', 'var', 'VAr', 'kvar', 'lx', 'lm', 'cd', 'mm', 'cm', 'km', 'kg', 'mg', 'Nm', 'bps', 'sn', 'dk', 'sa', 'kOhm', 'adc', 'pwm', 'max', 'min', 'ort', 'top', 'son', 'ilk']);
const FUNCS = new Set(['sin', 'cos', 'tan', 'cot', 'arctan', 'arcsin', 'arccos', 'sinh', 'cosh', 'tanh', 'ln', 'log', 'log₁₀', 'log₂', 'exp', 'lim', 'max', 'min', 'sgn', 'Re', 'Im', 'det', 'mod', 'arg']);

const escTxt = (s) => s.replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Karakter dizisini düğümlere ayırır */
function tokenize(s) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === '&') {
      const m = /^&[a-z#0-9]+;/i.exec(s.slice(i));
      if (m) {
        const txt = m[0];
        const op = txt === '&lt;' || txt === '&gt;' || txt === '&amp;';
        out.push({ t: op ? 'op' : 'txt', v: txt });
        i += txt.length;
        continue;
      }
    }
    if (/\s/.test(ch)) {
      let j = i;
      while (j < s.length && /\s/.test(s[j])) j++;
      out.push({ t: 'sp', v: s.slice(i, j) });
      i = j;
      continue;
    }
    if (OPEN[ch]) {
      const close = OPEN[ch];
      let d = 0;
      let j = i;
      for (; j < s.length; j++) {
        if (s[j] === ch) d++;
        else if (s[j] === close && --d === 0) break;
      }
      if (j >= s.length) {
        out.push({ t: 'txt', v: ch });
        i++;
        continue;
      }
      out.push({ t: 'grp', o: ch, c: close, kids: tokenize(s.slice(i + 1, j)) });
      i = j + 1;
      continue;
    }
    if (ch === '_' || ch === '^') {
      // alt/üst simge: (…) grubu ya da kelime parçası
      let j = i + 1;
      let body;
      if (s[j] === '(' || s[j] === '{') {
        const close = s[j] === '(' ? ')' : '}';
        let d = 0;
        let k = j;
        for (; k < s.length; k++) {
          if (s[k] === s[j]) d++;
          else if (s[k] === close && --d === 0) break;
        }
        if (k < s.length) {
          body = s.slice(j + 1, k);
          j = k + 1;
        }
      }
      if (body === undefined) {
        let k = j;
        if (s[k] === '−' || s[k] === '-' || s[k] === '+') k++;
        const greek = (c) => /[\u0370-\u03ff]/.test(c);
        while (k < s.length && (WORDCH.test(s[k]) || (s[k] === ',' && WORDCH.test(s[k + 1] || '') && !/[0-9]/.test(s[k + 1] || '')) || (s[k] === '.' && /[0-9]/.test(s[k + 1] || '')))) {
          // "R_aR_b", "ε_rμ_r": küçük harften büyüğe ya da Latin ↔ Yunan geçişinde alt simge biter
          if (ch === '_' && k > j && SUPCH.test(s[k])) break;
          if (k > j && /\p{Ll}/u.test(s[k - 1]) && /\p{Lu}/u.test(s[k])) break;
          if (k > j && /\p{L}/u.test(s[k - 1]) && /\p{L}/u.test(s[k]) && greek(s[k - 1]) !== greek(s[k])) break;
          k++;
        }
        body = s.slice(j, k);
        j = k;
      }
      const prev = out[out.length - 1];
      if (body && prev && prev.t !== 'sp' && prev.t !== 'op') {
        (ch === '_' ? (prev.sub ??= []) : (prev.sup ??= [])).push(body);
        if (ch === '_' && SUPCH.test(s[j] || '')) {
          let k = j;
          while (k < s.length && SUPCH.test(s[k])) k++;
          (prev.sup ??= []).push(s.slice(j, k).normalize('NFKC'));
          j = k;
        }
        i = j;
        continue;
      }
      out.push({ t: 'txt', v: ch });
      i++;
      continue;
    }
    if (ch === '√' || ch === '∛') {
      const rest = tokenize(s.slice(i + 1));
      // kök yalnız hemen ardındaki terimi alır
      const first = rest[0];
      if (first && first.t !== 'sp' && first.t !== 'op') {
        let used = 0;
        // ardındaki terimin kaynak uzunluğunu bulmak zor; tek terimi yeniden ayrıştırıp kalanı ekle
        const consumed = termLength(s, i + 1);
        used = consumed;
        out.push({ t: 'sqrt', r: ch, kids: tokenize(s.slice(i + 1, i + 1 + used)) });
        i += 1 + used;
        continue;
      }
      out.push({ t: 'txt', v: ch });
      i++;
      continue;
    }
    if (ch === '/') {
      out.push({ t: 'slash', tight: !/\s/.test(s[i - 1] || ' ') && !/\s/.test(s[i + 1] || ' ') });
      i++;
      continue;
    }
    if (MUL.has(ch)) {
      out.push({ t: 'mul', v: ch });
      i++;
      continue;
    }
    if (OPS.has(ch)) {
      out.push({ t: 'op', v: ch });
      i++;
      continue;
    }
    if (WORDCH.test(ch) || /[.]/.test(ch)) {
      let j = i;
      while (j < s.length && (WORDCH.test(s[j]) || (/[.,]/.test(s[j]) && /[0-9]/.test(s[j - 1] || '') && /[0-9]/.test(s[j + 1] || '')))) j++;
      if (j === i) j = i + 1;
      out.push({ t: 'w', v: s.slice(i, j) });
      i = j;
      continue;
    }
    out.push({ t: 'txt', v: ch });
    i++;
  }
  return out;
}

/** s[i]'den başlayan tek terimin (grup ya da kelime + simgeleri) uzunluğu */
function termLength(s, i) {
  let j = i;
  if (OPEN[s[j]]) {
    const o = s[j];
    const c = OPEN[o];
    let d = 0;
    for (; j < s.length; j++) {
      if (s[j] === o) d++;
      else if (s[j] === c && --d === 0) break;
    }
    j++;
  } else {
    while (j < s.length && WORDCH.test(s[j])) j++;
  }
  while (s[j] === '_' || s[j] === '^') {
    j++;
    if (OPEN[s[j]]) j += termLength(s, j);
    else while (j < s.length && WORDCH.test(s[j])) j++;
  }
  return Math.max(1, j - i);
}

const isAtom = (n) => n && (n.t === 'w' || n.t === 'grp' || n.t === 'sqrt' || n.t === 'frac');
const shortAtom = (n) => n && ((n.t === 'w' && n.v.length <= 3) || n.t === 'grp' || n.t === 'sqrt' || n.t === 'frac');

/** "a / b" kalıplarını kesir düğümüne çevirir (yerinde) */
function fractions(nodes, depth) {
  if (depth > 0) return nodes; // alt/üst simge içinde kesir yapılmaz
  let k = 0;
  while (k < nodes.length) {
    const n = nodes[k];
    if (n.t !== 'slash') {
      k++;
      continue;
    }
    // sağ terim: boşlukları atla, tek atom
    let r = k + 1;
    while (nodes[r] && nodes[r].t === 'sp') r++;
    const right = nodes[r];
    let l = k - 1;
    while (nodes[l] && nodes[l].t === 'sp') l--;
    const left = nodes[l];
    if (!isAtom(left) || !isAtom(right)) {
      k++;
      continue;
    }
    if (n.tight && !(shortAtom(left) && shortAtom(right))) {
      k++;
      continue;
    }
    // "x / ln(y)", "a / toplam(b)": bitişik parantez paydaya aittir; "1 / 2(a + b)" belirsiz → dokunma
    let call = null;
    if (right.t === 'w' && nodes[r + 1]?.t === 'grp') {
      if (NUM.test(right.v)) {
        k++;
        continue;
      }
      call = nodes[++r];
    }
    // sağ terimden sonra başka bir terim yan yana geliyorsa (ör. "V / 5 V") belirsiz → dokunma
    let a = r + 1;
    let sawSp = false;
    while (nodes[a] && nodes[a].t === 'sp') {
      a++;
      sawSp = true;
    }
    const after = nodes[a];
    if (after && (isAtom(after) || after.t === 'txt') && (sawSp || after.t !== 'grp')) {
      k++;
      continue;
    }
    if (after && after.t === 'slash') {
      k++;
      continue;
    }
    // sol zincir: atomlar, aralarında boşluk ya da · × olabilir
    let s0 = l;
    let b = l - 1;
    while (b >= 0) {
      let c = b;
      while (nodes[c] && nodes[c].t === 'sp') c--;
      if (nodes[c] && nodes[c].t === 'mul') {
        let d = c - 1;
        while (nodes[d] && nodes[d].t === 'sp') d--;
        if (isAtom(nodes[d])) {
          s0 = d;
          b = d - 1;
          continue;
        }
        break;
      }
      if (isAtom(nodes[c]) && c < s0) {
        // yan yana çarpım (boşlukla ya da bitişik)
        s0 = c;
        b = c - 1;
        continue;
      }
      break;
    }
    // sol zincirde birim gibi "5 V" varsa sorun değil; fonksiyon adı (sin, ln…) zincirin başındaysa al
    const num = trimSp(nodes.slice(s0, l + 1));
    const den = call ? [right, call] : [right];
    const frac = { t: 'frac', num, den };
    nodes.splice(s0, r - s0 + 1, frac);
    k = s0 + 1;
  }
  return nodes;
}

const trimSp = (arr) => {
  let a = 0;
  let b = arr.length;
  while (a < b && arr[a].t === 'sp') a++;
  while (b > a && arr[b - 1].t === 'sp') b--;
  return arr.slice(a, b);
};

/** Dış parantezi kaldır (kesir payı/paydası ve kök içi için) */
const unwrap = (arr) => (arr.length === 1 && arr[0].t === 'grp' && arr[0].o === '(' && !arr[0].sub && !arr[0].sup ? arr[0].kids : arr);

function render(nodes, depth = 0, prevNum = { v: false }) {
  fractions(nodes, depth);
  let html = '';
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    let h = '';
    switch (n.t) {
      case 'sp':
        h = n.v.length > 1 ? '<span class="fx-gap"> </span>' : ' ';
        break;
      case 'op': {
        const v = escTxt(n.v);
        const wide = !/[,;:!%]/.test(v) && !(v === '|' || v === '∥' || v === '‖' || v === '…');
        h = wide && depth === 0 ? `<span class="fx-op">${v}</span>` : v;
        prevNum.v = false;
        break;
      }
      case 'mul':
        h = `<span class="fx-mul">${n.v}</span>`;
        prevNum.v = false;
        break;
      case 'slash':
        h = '<span class="fx-sl">/</span>';
        prevNum.v = false;
        break;
      case 'txt':
        h = escTxt(n.v);
        break;
      case 'w': {
        const v = n.v;
        const isNum = NUM.test(v);
        const core = [...v.replace(/[′″‴⁗'̅̂̃̇̈⃗₀-₉ₐ-ₜ⁰-⁹¹²³⁺⁻ⁿ⁽⁾]/g, '')];
        const single = core.length === 1 && LETTER.test(v[0]);
        const unit = prevNum.v && (single || UPRIGHT.has(v));
        // kısa değişken çarpımı (RC, LC, kT, dt, ωL) italik; kelimeler, birimler ve fonksiyonlar dik
        const product = core.length > 1 && core.length <= 3 && core.every((c) => /\p{L}/u.test(c)) && !UPRIGHT.has(v);
        const idx = depth === 0 && !n.sub && /^([A-Za-zΑ-Ωα-ω])([0-9]{1,2})$/.exec(v);
        if (idx) h = `<i class="fx-v">${idx[1]}</i><sub>${idx[2]}</sub>`;
        else if (isNum) h = `<span class="fx-n">${v}</span>`;
        else if (FUNCS.has(v)) h = `<span class="fx-fn">${v}</span>`;
        else if ((single || product) && !unit && depth === 0) h = `<i class="fx-v">${v}</i>`;
        else h = `<span class="fx-t">${v}</span>`;
        prevNum.v = isNum;
        break;
      }
      case 'grp':
        h = `<span class="fx-p">${n.o}</span>${render(n.kids, depth, { v: false })}<span class="fx-p">${n.c}</span>`;
        prevNum.v = false;
        break;
      case 'sqrt':
        h = `<span class="fx-sq"><span class="fx-rad">${n.r}</span><span class="fx-sqc">${render(unwrap(n.kids), depth, { v: false })}</span></span>`;
        prevNum.v = false;
        break;
      case 'frac':
        h = `<span class="fx-fr"><span class="fx-nu">${render(unwrap(n.num), depth, { v: false })}</span><span class="fx-de">${render(unwrap(n.den), depth, { v: false })}</span></span>`;
        prevNum.v = false;
        break;
      default:
        h = '';
    }
    if (n.sub || n.sup) {
      const sc = (arr) => arr.map((x) => render(tokenize(x), depth + 1, { v: false })).join(',');
      const sub = n.sub ? `<sub>${sc(n.sub)}</sub>` : '';
      const sup = n.sup ? `<sup>${sc(n.sup)}</sup>` : '';
      h = n.sub && n.sup ? `${h}<span class="fx-ss"><sup>${sc(n.sup)}</sup><sub>${sc(n.sub)}</sub></span>` : h + sub + sup;
    }
    html += h;
  }
  return html;
}

/** Tek bir eşitlik parçası (etiket ve not ayrımıyla) */
function segment(seg) {
  const s = seg.trim();
  if (!s) return '';
  // tamamı parantez içinde bir açıklama: (k: …), (yüksüz bölgede), (25 °C)
  if (/^\(.*\)$/.test(s) && /[\p{L}]{3,}/u.test(s.replace(/_(\([^)]*\)|[\p{L}\p{N}]+)/gu, '')) && !/[=<>≤≥]/.test(s)) return `<span class="fx-note">${inline(escTxt(s.slice(1, -1)))}</span>`;
  const lab = /^([^=()]{1,40}?):\s+(?=\S)/u.exec(s);
  if (lab && /[\p{L}]{2,}|^[\p{L}]$/u.test(lab[1].replace(/_.*/, '')) && s.length > lab[0].length) {
    return `<span class="fx-eq"><span class="fx-lab">${inline(lab[1])}</span>${render(tokenize(s.slice(lab[0].length)))}</span>`;
  }
  return `<span class="fx-eq">${render(tokenize(s))}</span>`;
}

// Ondalıklı üs: m^1,5 → m^(1,5)
const decPow = (s) => s.replace(/\^([−+-]?\d+),(\d+)/g, '^($1,$2)');

// Metinde etiketle yazılmış simgeler: I<sub>k</sub> → I_(k), <br> → yeni satır
function untag(s) {
  let t = decPow(String(s)).replace(/\s*(?:&nbsp;){2,}\s*/g, '    ').replace(/<br\s*\/?>/g, '\n').replace(/<\/?(b|i|em|strong)>/g, '');
  for (let p = ''; p !== t; ) {
    p = t;
    t = t.replace(/<(sub|sup)>([^<]*)<\/\1>/g, (_, k, x) => `${k === 'sub' ? '_' : '^'}(${x})`);
  }
  return t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

/** Formül bloğu → HTML */
export function formulaHTML(src) {
  return untag(src)
    .split('\n')
    .map((line) => {
      const segs = [];
      for (const x of line.split(/\s{3,}/).filter((y) => y.trim())) {
        // "Sınırda:   D₁ₙ − …" — tek başına kalan etiketi sonraki parçaya bağla
        if (segs.length && /:\s*$/.test(segs[segs.length - 1]) && !/=/.test(segs[segs.length - 1])) segs[segs.length - 1] += '  ' + x;
        // yalnız bir işaretten oluşan parça (ör. "→") öncekine eklenir
        else if (segs.length && /^[→⇒⇔↔=≈∴]+$/.test(x.trim())) segs[segs.length - 1] += ' ' + x.trim();
        else segs.push(x);
      }
      return `<div class="fx-row">${segs.map(segment).join('')}</div>`;
    })
    .join('');
}

/** Düz metin içindeki X_ab ve x^2 yazımlarını alt/üst simgeye çevirir (etiket ve kod dışı) */
export function inline(s) {
  return decPow(String(s)).replace(/([\p{L}\p{N}′)|])([_^])(\([^()]{1,40}\)|[\p{L}\p{N}′]+(?:,\p{L}+|\.\p{N}+)*|[−+-][\p{N}\p{L}]+)/gu, (m, base, op, body) => {
    if (body.startsWith('(')) body = inline(body.slice(1, -1));
    // V_rms² → kare alt simgenin değil, V'nin üssüdür
    const us = op === '_' && /^(.*?[^⁰¹²³⁴-⁹⁺⁻ⁿ])([⁰¹²³⁴-⁹⁺⁻ⁿ]+)$/u.exec(body);
    if (us) return `${base}<sub>${us[1]}</sub>${us[2]}`;
    const tag = op === '_' ? 'sub' : 'sup';
    return `${base}<${tag}>${body}</${tag}>`;
  });
}

/** "I: akım (A) · Q: yük (C)" biçimindeki açıklamayı (ya da satır dizisini) sembol tablosuna çevirir; uymuyorsa null */
export function whereList(w, mdFn) {
  const list = Array.isArray(w); // dizi verilirse her öğe ayrı satır; sembol kalıbına uymayan satır tam genişlikte
  const parts = list ? w : String(w).split(/\s+·\s+/);
  if (parts.length < 2 && !list) return null;
  const rows = [];
  for (const p of parts) {
    const m = /^([^:]{1,28}?):\s+(.+)$/s.exec(p.trim());
    if (!m || /\s{2,}|`/.test(m[1]) || m[1].split(/\s+/).length > 4) {
      if (!list) return null;
      rows.push(`<span class="fx-line">${mdFn(p)}</span>`);
      continue;
    }
    rows.push(`<span class="fx-sym">${render(tokenize(m[1]))}</span><span class="fx-def">${mdFn(m[2])}</span>`);
  }
  return `<div class="fx-where">${rows.join('')}</div>`;
}
