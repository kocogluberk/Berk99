// Ölçüm ve test raporu: girilen değerleri sınırlarla karşılaştırır (IEC 60364-6 / TS HD 60364-6 deney sırası). DOM yok.
export const U0 = 230;
const K = { B: 5, C: 10, D: 20 }; // kesin açma katı (IEC 60898-1)
/** Bakır iletken direnci, 20 °C (mΩ/m; IEC 60228) */
export const RHO = { 1.5: 12.1, 2.5: 7.41, 4: 4.61, 6: 3.08, 10: 1.83, 16: 1.15, 25: 0.727, 35: 0.524, 50: 0.387 };

export const VISUAL = [
  'Pano ve kutuların kapakları yerinde, çıplak gerilimli bölüm yok',
  'İletken kesitleri ve sigorta değerleri projeyle uyumlu',
  'İletken renkleri doğru (faz, nötr mavi, koruma yeşil-sarı)',
  'Linyeler, sigortalar ve RCD’ler etiketli; pano şeması içeride',
  'Klemensler sıkı; ezilmiş, gevşek ya da ısınmış uç yok',
  'Ana eşpotansiyel bağlantılar (su, gaz, çelik yapı) yapılmış',
  'Islak yerlerde uygun IP sınıfı ve bölge kuralları sağlanmış',
  'Delik ve geçişler kapatılmış, kablolar mekanik olarak korunmuş',
];

export const emptyCircuit = (name = '') => ({ name, curve: 'B', In: '16', S: '2.5', len: '', rcd: '0', ln: '', lpe: '', npe: '', r12: '', zs: '', pol: '' });
export const emptyRcd = () => ({ IdN: '30', sel: false, half: '', t1: '', t5: '', btn: '' });
export const emptyReport = () => ({
  place: '', customer: '', who: '', device: '', date: '', sys: 'TN', RA: '', phase: '',
  vis: VISUAL.map(() => ''),
  circuits: [emptyCircuit('Aydınlatma'), emptyCircuit('Prizler')],
  rcds: [emptyRcd()],
  note: '',
});

/** '0,35' → 0.35; '>500' → 500 (alet üst sınırı); boş ya da anlamsız → null */
export function num(s) {
  const v = String(s ?? '').trim().replace(/\s/g, '').replace(/^[>≥]/, '').replace(',', '.');
  if (!/^\d*\.?\d+$|^\d+\.$/.test(v)) return null;
  return Number(v);
}
const f = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d).replace(/\.?0+$/, '').replace('.', ',') : '—');
const res = (s, note = '') => ({ s, note }); // s: ok | warn | bad | none
const NONE = res('none');

export const zsLimit = (curve, In) => U0 / (K[curve] * In);

export function judgeIso(v) {
  const x = num(v);
  if (x === null) return NONE;
  if (x < 1) return res('bad', `${f(x)} MΩ, sınır 1 MΩ`);
  if (x < 2) return res('warn', `${f(x)} MΩ: geçer ama yeni tesisat için düşük, nedenini ara`);
  return res('ok');
}
export function judgeR12(c) {
  const x = num(c.r12);
  if (x === null) return NONE;
  const L = num(c.len);
  const rho = RHO[num(c.S)];
  if (L === null || !rho) return res('ok');
  const exp = (2 * L * rho) / 1000;
  return x > exp * 1.25 + 0.1 ? res('warn', `beklenen ≈ ${f(exp)} Ω, ölçülen ${f(x)} Ω: gevşek ya da eksik bağlantı ara`) : res('ok');
}
export function judgeZs(c, r) {
  const x = num(c.zs);
  if (x === null) return NONE;
  const In = num(c.In);
  if (!In || !K[c.curve]) return NONE;
  const lim = zsLimit(c.curve, In);
  const rcd = r.rcds[Number(c.rcd) - 1];
  const IdN = rcd && num(rcd.IdN);
  const byRcd = IdN && (x * IdN) / 1000 <= 50;
  if (r.sys === 'TT') {
    if (byRcd) return res('ok');
    if (x <= 0.8 * lim) return res('ok');
    return res('bad', IdN ? `Zs · IΔn = ${f((x * IdN) / 1000, 0)} V, sınır 50 V` : 'TT sistemde bu linyeyi koruyan bir RCD yok');
  }
  if (x <= 0.8 * lim) return res('ok');
  if (x <= lim) return res('warn', `sınır ${f(lim)} Ω; soğuk ölçümde 0,8 katı (${f(0.8 * lim)} Ω) hedeflenir`);
  if (byRcd) return res('warn', `${c.curve}${f(In, 0)} için sınır ${f(lim)} Ω aşıldı; açmayı yalnız RCD sağlıyor`);
  return res('bad', `${f(x)} Ω, ${c.curve}${f(In, 0)} için sınır ${f(lim)} Ω`);
}
export const judgePol = (v) => (v === 'ok' ? res('ok') : v === 'bad' ? res('bad', 'faz ve nötr yer değiştirmiş ya da anahtar nötrde') : NONE);

export function judgeRcd(d) {
  const t1 = num(d.t1);
  const t5 = num(d.t5);
  const range = (x, lo, hi) => (x === null ? NONE : x < lo ? res('bad', `${f(x, 0)} ms: çok erken açıyor (en az ${lo} ms)`) : x > hi ? res('bad', `${f(x, 0)} ms, sınır ${hi} ms`) : res('ok'));
  return {
    half: d.half === 'no' ? res('ok') : d.half === 'yes' ? res('bad', 'anma akımının yarısında açmamalı') : NONE,
    t1: d.sel ? range(t1, 130, 500) : range(t1, 0, 300),
    t5: d.sel ? range(t5, 50, 150) : range(t5, 0, 40),
    btn: d.btn === 'ok' ? res('ok') : d.btn === 'bad' ? res('bad', 'test butonu açtırmıyor') : NONE,
  };
}
export function judgeRA(r) {
  const x = num(r.RA);
  if (x === null) return NONE;
  if (r.sys !== 'TT') return res('ok');
  const I = Math.max(0, ...r.rcds.map((d) => num(d.IdN) || 0));
  if (!I) return res('bad', 'TT sistemde RCD olmadan açma koşulu sağlanamaz');
  const u = (x * I) / 1000;
  if (u > 50) return res('bad', `RA · IΔn = ${f(u, 0)} V, sınır 50 V`);
  if (x > 200) return res('warn', '200 Ω üstü topraklama mevsime göre değişir, güvenilir sayılmaz');
  return res('ok');
}
export const judgePhase = (v) => (v === 'ok' || v === 'single' ? res('ok') : v === 'bad' ? res('warn', 'faz sırası ters: üç fazlı motorlar ters döner') : NONE);

/** Bütün rapor: { circuits, rcds, RA, phase, vis, count, verdict } */
export function judge(r) {
  const out = {
    circuits: r.circuits.map((c) => ({ ln: judgeIso(c.ln), lpe: judgeIso(c.lpe), npe: judgeIso(c.npe), r12: judgeR12(c), zs: judgeZs(c, r), pol: judgePol(c.pol) })),
    rcds: r.rcds.map(judgeRcd),
    RA: judgeRA(r),
    phase: judgePhase(r.phase),
    vis: r.vis.map((v) => (v === 'ok' ? res('ok') : v === 'bad' ? res('bad', 'kusur var') : NONE)),
  };
  const all = [...out.circuits.flatMap(Object.values), ...out.rcds.flatMap(Object.values), ...out.vis, out.phase, ...(r.sys === 'TT' ? [out.RA] : num(r.RA) === null ? [] : [out.RA])];
  const n = (k) => all.filter((x) => x.s === k).length;
  out.count = { ok: n('ok'), warn: n('warn'), bad: n('bad'), none: n('none') };
  out.verdict = out.count.bad ? 'bad' : out.count.none ? 'none' : out.count.warn ? 'warn' : 'ok';
  return out;
}
export const VERDICT = { ok: 'Uygun', warn: 'Uygun, notları incele', bad: 'Uygun değil', none: 'Eksik ölçüm var' };
const MARK = { ok: 'uygun', warn: 'not', bad: 'UYGUN DEĞİL', none: '—' };

/** Rapor blokları (src/export/report.js: PDF ve Word ortak) */
export function measureBlocks(r) {
  const j = judge(r);
  const cell = (v, x, unit = '') => (String(v ?? '').trim() ? `${String(v).trim().replace('.', ',')}${unit}${x.s === 'bad' ? ' ✗' : x.s === 'warn' ? ' !' : ''}` : '—');
  const notes = [];
  const add = (where, o, names) => Object.entries(o).forEach(([k, x]) => x.note && notes.push(`${where}, ${names[k]}: ${x.note}.`));
  const N = { ln: 'yalıtım L–N', lpe: 'yalıtım L–PE', npe: 'yalıtım N–PE', r12: 'R1+R2', zs: 'Zs', pol: 'polarite' };
  j.circuits.forEach((x, i) => add(r.circuits[i].name || `Linye ${i + 1}`, x, N));
  j.rcds.forEach((x, i) => add(`RCD ${i + 1}`, x, { half: '½ × IΔn', t1: '1 × IΔn', t5: '5 × IΔn', btn: 'test butonu' }));
  if (j.RA.note) notes.push(`Topraklama direnci: ${j.RA.note}.`);
  if (j.phase.note) notes.push(`Faz sırası: ${j.phase.note}.`);
  return [
    { h: 'Sonuç' },
    { p: `${VERDICT[j.verdict]}. ${j.count.ok} uygun, ${j.count.warn} not, ${j.count.bad} uygun değil, ${j.count.none} boş.` },
    ...(notes.length ? [{ ul: notes }] : []),
    { h: 'Gözle muayene' },
    { table: { head: ['Kontrol', 'Sonuç'], rows: VISUAL.map((t, i) => [t, MARK[j.vis[i].s]]) } },
    { h: 'Linyeler' },
    {
      table: {
        head: ['Linye', 'Sigorta', 'mm²', 'L–N MΩ', 'L–PE MΩ', 'N–PE MΩ', 'R1+R2 Ω', 'Zs Ω', 'Sınır Ω', 'Polarite', 'RCD'],
        rows: r.circuits.map((c, i) => {
          const x = j.circuits[i];
          const In = num(c.In);
          return [c.name || `Linye ${i + 1}`, `${c.curve}${c.In}`, String(c.S).replace('.', ','), cell(c.ln, x.ln), cell(c.lpe, x.lpe), cell(c.npe, x.npe), cell(c.r12, x.r12), cell(c.zs, x.zs), In ? f(zsLimit(c.curve, In)) : '—', MARK[x.pol.s], c.rcd === '0' ? '—' : c.rcd];
        }),
      },
    },
    { h: 'Kaçak akım röleleri' },
    { table: { head: ['No', 'IΔn', 'Tip', '½ × IΔn', '1 × IΔn', '5 × IΔn', 'Test butonu'], rows: r.rcds.map((d, i) => [String(i + 1), `${d.IdN} mA`, d.sel ? 'S (seçici)' : 'genel', { no: 'açmadı', yes: 'açtı ✗' }[d.half] || '—', cell(d.t1, j.rcds[i].t1, ' ms'), cell(d.t5, j.rcds[i].t5, ' ms'), MARK[j.rcds[i].btn.s]]) } },
    { h: 'Topraklama ve faz sırası' },
    { table: { head: ['Ölçüm', 'Değer', 'Sonuç'], rows: [['Sistem', r.sys, '—'], ['Topraklama direnci RA', cell(r.RA, j.RA, ' Ω'), MARK[j.RA.s]], ['Faz sırası', { ok: 'sağ (L1-L2-L3)', bad: 'sol', single: 'tek faz' }[r.phase] || '—', MARK[j.phase.s]]] } },
    ...(r.note?.trim() ? [{ h: 'Açıklama' }, ...r.note.trim().split(/\n+/).map((p) => ({ p }))] : []),
    { note: 'Sınırlar: yalıtım ≥ 1 MΩ (500 V DC); TN sistemde Zs · Ia ≤ 230 V; TT sistemde RA · IΔn ≤ 50 V; genel tip RCD 1 × IΔn’de ≤ 300 ms, 5 × IΔn’de ≤ 40 ms. Resmî muayene ve ölçüm raporunu yalnız yetkili kişi düzenler; bu çıktı saha kaydıdır.' },
  ];
}
