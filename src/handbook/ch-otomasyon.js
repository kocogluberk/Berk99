// Elektrikçinin El Kitabı — Otomasyon ve PLC'ye giriş
import { svg, wire, dot, text, small, arrow, box, contactNO, contactNC, push, coil, motor, earth, term } from './draw.js';

const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
const SQ3 = Math.sqrt(3);
const KCU = 56; // bakırın iletkenliği, m/(Ω·mm²)

// ---------------------------------------------------------------- hesaplanan değerler
// Tarama ve tepki süresi: giriş filtresi + en çok iki tarama + çıkış gecikmesi
const TS = { filt: 3, scan: 10, out: 10, belt: 0.5, mark: 5 };
const TS_MAX = TS.filt + 2 * TS.scan + TS.out;
const TS_MIN = TS.filt + TS.scan;
const TS_PULSE = TS.mark / TS.belt; // mm / (m/s) = ms
const TS_VMAX = TS.mark / TS_MIN; // m/s

// Analog: 4–20 mA → 0–10 bar
const AN = { lo: 0, hi: 10, i: 13.6, raw: 4095 };
const AN_P = AN.lo + ((AN.i - 4) / 16) * (AN.hi - AN.lo);
const AN_LSB = 10000 / AN.raw; // 0–10 V, 12 bit, mV
// Akım döngüsünün gerilim payı
const LP = { U: 24, L: 200, S: 0.75, Rin: 250, Umin: 12 };
const LP_RC = (2 * LP.L) / (KCU * LP.S);
const LP_U = LP.U - 0.02 * (LP.Rin + LP_RC);
const LP_RMAX = (LP.U - LP.Umin) / 0.02;

// Bant ve sayaç
const BT = { v: 0.3, gap: 0.4, len: 0.15, n: 12 };
const BT_T = (BT.n * BT.gap) / BT.v;
const BT_H = (BT.v / BT.gap) * 3600;
const BT_ON = (BT.len / BT.v) * 1000;

// Sürücüye analog hız komutu
const VF = { i: 14.4, fmax: 50, nn: 1450, ns: 1500 };
const VF_F = ((VF.i - 4) / 16) * VF.fmax;
const VF_NS = (VF.ns * VF_F) / 50;
const VF_N = VF_NS - (VF.ns - VF.nn);
const VF_RAMP = 10;
const VF_T = (VF_RAMP * (50 - 20)) / 50;

// Yumuşak yol verici: üçgen içi bağlantı
const SS_IN = 85;
const SS_ID = SS_IN / SQ3;

// Modbus RTU telgraf süresi: 8 veri + eşlik + başla + dur = 11 bit
const MB = { baud: 9600, req: 8, reg: 10, wait: 10, n: 12 };
MB.res = 5 + 2 * MB.reg;
const chT = (n, b) => (n * 11 * 1000) / b;
const mbT = (b) => chT(MB.req, b) + chT(MB.res, b) + 2 * chT(3.5, b) + MB.wait;
const MB_T = mbT(MB.baud);
const MB_ALL = (MB_T * MB.n) / 1000;
const MB_ALL2 = (mbT(19200) * MB.n) / 1000;

// 24 V besleme: [yük, adet, birim akım mA, eşzamanlılık]
const PS = [
  ['PLC işlemcisi ve G/Ç kartları', 1, 600, 1],
  ['HMI panel', 1, 400, 1],
  ['3 telli sensör', 18, 25, 1],
  ['24 V DC kontaktör bobini (3 W)', 8, 125, 0.75],
  ['Selenoid valf (4,8 W)', 10, 200, 0.6],
  ['Arayüz rölesi (0,4 W)', 12, 17, 0.7],
  ['İşaret lambası, ışıklı kule', 8, 20, 1],
  ['Güvenlik rölesi', 1, 150, 1],
];
const PS_I = PS.map(([, n, i, g]) => (n * i * g) / 1000);
const PS_SUM = PS_I.reduce((a, b) => a + b, 0);
const PS_RES = 30;
const PS_NEED = PS_SUM * (1 + PS_RES / 100);
const PS_STD = [1.3, 2.5, 5, 10, 20, 40];
const psPick = (i) => PS_STD.find((s) => s >= i);
const PS_SEL = psPick(PS_NEED);
const PS_AC = (PS_SEL * 24) / (0.9 * 230);
// 24 V hatta gerilim düşümü (gidiş-dönüş)
const DD = { L: 45, I: 2, S: [0.75, 1.5, 2.5] };
const dU24 = (L, I, S) => (2 * L * I) / (KCU * S);
const DD_U = DD.S.map((s) => dU24(DD.L, DD.I, s));
const DD_ISC = 24 / ((2 * DD.L) / (KCU * DD.S[0]));

// ---------------------------------------------------------------- ladder çizim yardımcıları
const CW = 64; // kontak hücresinin genişliği
const BR = 36; // paralel kol aralığı
const ln = (d) => `<path class="sk-s" d="${d}"/>`;
const NO = (n) => ({ k: 'no', n });
const NC = (n) => ({ k: 'nc', n });
const PAR = (...b) => ({ k: 'par', b });
const BLK = (type, n, rows, o = {}) => ({ k: 'blk', type, n, rows, ...o });

const cellW = (c) => (c.k === 'par' ? Math.max(...c.b.map(rowW)) : c.k === 'blk' ? (c.w || 96) : CW);
const rowW = (r) => r.reduce((a, c) => a + cellW(c), 0);
const cellD = (c) => (c.k === 'par' ? c.b.reduce((a, r) => a + Math.max(0, ...r.map(cellD)) + BR, -BR) : c.k === 'blk' ? 14 + c.rows.length * 14 : 0);

function drawCell(x, y, c, rail) {
  if (c.k === 'par') {
    const w = cellW(c);
    return c.b.map((r, i) => drawRow(x, y + i * BR, r, rail) + (rowW(r) < w ? ln(`M${x + rowW(r)} ${y + i * BR} H${x + w}`) : '')).join('') + ln(`M${x} ${y} V${y + (c.b.length - 1) * BR} M${x + w} ${y} V${y + (c.b.length - 1) * BR}`) + dot(x, y) + dot(x + w, y);
  }
  if (c.k === 'blk') {
    const w = cellW(c);
    const h = 20 + c.rows.length * 14;
    let s = ln(`M${x} ${y} H${x + 12}`) + `<rect class="sk-s" x="${x + 12}" y="${y - 10}" width="${w - 24}" height="${h}" rx="2"/>`;
    s += small(x + w / 2, y - 14, c.n) + small(x + w / 2, y + 3, c.type) + c.rows.map((t, i) => small(x + w / 2, y + 17 + i * 14, t)).join('');
    if (c.out !== false) s += ln(`M${x + w - 12} ${y} H${x + w}`);
    if (c.pin) {
      const yp = y + 14 * c.rows.length; // sıfırlama ucu: bloğun son satırı hizasında
      const a = x - CW + CW / 2 - 7;
      s += ln(`M${x + 12} ${yp} H${a + 14} M${a} ${yp} H${rail} M${a} ${yp - 8} V${yp + 8} M${a + 14} ${yp - 8} V${yp + 8}`) + small(a + 7, yp + 19, c.pin);
    }
    return s;
  }
  const a = x + CW / 2 - 7;
  const b = a + 14;
  return ln(`M${x} ${y} H${a} M${a} ${y - 8} V${y + 8} M${b} ${y - 8} V${y + 8} M${b} ${y} H${x + CW}`) + (c.k === 'nc' ? ln(`M${a - 3} ${y + 9} L${b + 3} ${y - 9}`) : '') + small(x + CW / 2, y - 12, c.n);
}
function drawRow(x, y, row, rail) {
  let s = '';
  for (const c of row) {
    s += drawCell(x, y, c, rail);
    x += cellW(c);
  }
  return s;
}
/** Merdiven şeması. rungs: [{ t: açıklama, r: [hücreler], o: 'bobin adı' | [ad, tür] }]. Dönen: { s, h }. */
function ladder(rungs, { x = 14, y = 8, w = 440 } = {}) {
  const xr = x + w;
  let s = '';
  let yy = y;
  rungs.forEach((g, i) => {
    const y0 = yy + 34;
    s += small(x + 6, yy + 10, `${i + 1} · ${g.t}`, 'start');
    s += drawRow(x, y0, g.r, x);
    const xe = x + rowW(g.r);
    if (g.o) {
      const [n, t = ''] = [].concat(g.o);
      const xc = xr - 30;
      s += ln(`M${xe} ${y0} H${xc - 10} M${xc + 10} ${y0} H${xr}`) + ln(`M${xc - 6} ${y0 - 9} A12 12 0 0 0 ${xc - 6} ${y0 + 9} M${xc + 6} ${y0 - 9} A12 12 0 0 1 ${xc + 6} ${y0 + 9}`) + small(xc, y0 - 13, n) + (t ? small(xc, y0 + 3, t) : '');
    } else if (g.r[g.r.length - 1].out !== false) s += ln(`M${xe} ${y0} H${xr}`);
    yy = y0 + Math.max(0, ...g.r.map(cellD)) + 18;
  });
  s += `<path class="w-any" d="M${x} ${y} V${yy}"/><path class="w-any" d="M${xr} ${y} V${yy}"/>`;
  return { s, h: yy + 8 };
}
const ladderFig = (rungs, w = 440) => {
  const l = ladder(rungs, { w });
  return svg(l.s, w + 28, l.h);
};

/** Zaman diyagramı. rows: [{ n, on: [[t0, t1], …] }], T: toplam süre, marks: [{ row, a, b, t }]. */
function timing(rows, T, marks = [], w = 460) {
  const L = 84;
  const H = 46;
  const px = (t) => L + (t / T) * (w - L - 14);
  let s = '';
  rows.forEach((r, i) => {
    const yl = 32 + i * H;
    const yh = yl - 18;
    let d = `M${px(0)} ${yl}`;
    for (const [a, b] of r.on) d += ` H${px(a)} V${yh} H${px(b)} V${yl}`;
    if (d.endsWith(`V${yl}`) || !r.on.length) d += ` H${px(T)}`;
    s += `<path class="${r.c || 'w-any'}" d="${d}"/>` + small(L - 8, yl - 4, r.n, 'end');
  });
  for (const m of marks) {
    const y = 32 + m.row * H + 9;
    s += ln(`M${px(m.a)} ${y - 4} V${y + 4} M${px(m.b)} ${y - 4} V${y + 4} M${px(m.a)} ${y} H${px(m.b)}`) + small((px(m.a) + px(m.b)) / 2, y + 11, m.t);
  }
  return svg(s, w, 32 + rows.length * H + 4);
}

// ---------------------------------------------------------------- şekiller
// 1: aynı iş, röle devresi ve ladder
const L1 = ladder([{ t: 'motor başlat-durdur', r: [PAR([NO('Başlat')], [NO('Motor')]), NO('DurNC'), NO('TermikNC')], o: 'Motor' }], { x: 236, y: 60, w: 264 });
const FIG_RELAY = svg(
  text(88, 16, 'röle (tel) mantığı') + text(368, 16, 'ladder (program) mantığı') +
    wire('ctl', [[60, 28], [60, 34]]) + small(54, 32, '+24 V', 'end') +
    contactNC(60, 34) + small(76, 58, 'F2 95-96', 'start') +
    push(60, 74, '', true) + small(76, 98, 'S0 durdur', 'start') +
    wire('ctl', [[60, 114], [60, 124]]) + wire('ctl', [[60, 119], [140, 119], [140, 124]]) + dot(60, 119) +
    push(60, 124) + small(74, 148, 'S1', 'start') + contactNO(140, 124) + small(150, 148, 'K1', 'start') +
    wire('ctl', [[140, 164], [140, 170], [60, 170]]) + dot(60, 170) + wire('ctl', [[60, 164], [60, 176]]) +
    coil(60, 176, 'K1') + wire('dc-', [[30, 222], [160, 222]]) + wire('dc-', [[60, 216], [60, 222]]) + small(26, 225, '0 V', 'end') +
    `<path class="sk-s hb-dash" d="M206 26 V226"/>` + L1.s +
    small(368, 170, 'S1, S0, F2 ayrı ayrı girişlere bağlı') + small(368, 184, 'K1 bobini bir çıkışa bağlı') + small(368, 198, 'aradaki mantık artık tel değil, program'),
  520, 236,
);

// 2: PLC yapısı ve tarama çevrimi
const FIG_SCAN = (() => {
  let s = box(14, 34, 78, 76) + small(53, 54, 'giriş kartı') + small(53, 70, '24 V DC') + small(53, 86, 'analog');
  s += box(126, 24, 208, 96) + text(230, 40, 'işlemci (CPU)');
  s += box(266, 146, 90, 30) + small(311, 164, 'haberleşme');
  s += box(104, 146, 116, 30) + small(162, 164, '24 V güç kaynağı');
  s += box(368, 34, 78, 76) + small(407, 54, 'çıkış kartı') + small(407, 70, 'röle /') + small(407, 86, 'transistör');
  s += [['1 oku', 138], ['2 çalıştır', 200], ['3 yaz', 270]].map(([t, x], i) => `<rect class="hb-fill" x="${x}" y="58" width="${i === 1 ? 62 : 54}" height="24" rx="3"/><rect class="sk-s" x="${x}" y="58" width="${i === 1 ? 62 : 54}" height="24" rx="3"/>${small(x + (i === 1 ? 31 : 27), 73, t)}`).join('');
  s += arrow(92, 70, 134, 70) + arrow(324, 70, 364, 70) + `<path class="sk-a" d="M297 86 V104 H165 V88" marker-end="url(#ar)"/>` + small(231, 100, 'tarama çevrimi');
  s += ln('M162 146 V120 M311 146 V120');
  s += small(14, 200, 'buton, sensör', 'start') + small(446, 200, 'röle, kontaktör, valf', 'end') + arrow(53, 188, 53, 114) + arrow(407, 114, 407, 188);
  return svg(s, 460, 208);
})();

// 3: PNP ve NPN giriş
const FIG_PNP = (() => {
  const one = (x0, pnp) => {
    let s = text(x0 + 110, 14, pnp ? 'PNP sensör (en yaygın)' : 'NPN sensör');
    s += wire('dc+', [[x0 + 10, 34], [x0 + 210, 34]]) + small(x0 + 6, 37, '+24', 'end') + wire('dc-', [[x0 + 10, 176], [x0 + 210, 176]]) + small(x0 + 6, 179, '0 V', 'end');
    s += box(x0 + 26, 76, 56, 58) + small(x0 + 54, 100, 'sensör') + small(x0 + 54, 114, pnp ? 'PNP' : 'NPN');
    s += wire('L1', [[x0 + 54, 34], [x0 + 54, 76]]) + dot(x0 + 54, 34) + small(x0 + 58, 58, '1 kahve', 'start');
    s += wire('N', [[x0 + 54, 134], [x0 + 54, 176]]) + dot(x0 + 54, 176) + small(x0 + 58, 158, '3 mavi', 'start');
    s += wire('any', [[x0 + 82, 105], [x0 + 146, 105]]) + small(x0 + 113, 99, '4 siyah');
    s += box(x0 + 146, 82, 54, 46) + small(x0 + 173, 98, 'giriş') + small(x0 + 173, 111, 'DI 0');
    s += pnp ? wire('dc-', [[x0 + 173, 128], [x0 + 173, 176]]) + dot(x0 + 173, 176) + small(x0 + 178, 146, 'ortak M', 'start') : wire('dc+', [[x0 + 173, 82], [x0 + 173, 34]]) + dot(x0 + 173, 34) + small(x0 + 178, 62, 'ortak +', 'start');
    s += pnp ? arrow(x0 + 98, 116, x0 + 132, 116) : arrow(x0 + 132, 116, x0 + 98, 116);
    return s + small(x0 + 110, 196, pnp ? 'sensör +24 V verir, giriş akımı alır' : 'sensör 0 V verir, giriş akımı verir');
  };
  return svg(one(24, true) + one(272, false), 500, 206);
})();

// 4: çıkış kartları
const FIG_OUT = (() => {
  let s = text(114, 14, 'röle çıkışı') + text(370, 14, 'transistör (PNP) çıkışı');
  // röle çıkışı
  s += box(18, 30, 62, 104) + small(38, 44, 'PLC') + wire('L1', [[80, 58], [130, 58]]) + small(134, 61, 'L (F3 üzerinden)', 'start') + small(76, 52, 'COM', 'end');
  s += small(76, 127, 'Q0', 'end') + ln('M80 58 H60 V76 M60 98 L51 78 M60 98 V114 H80');
  s += wire('ctl', [[80, 114], [150, 114], [150, 124]]) + coil(150, 124, 'K1 230 V AC') + wire('N', [[150, 164], [150, 180], [40, 180]]) + small(36, 183, 'N', 'end');
  s += ln('M150 128 H128 V138 M128 146 V160 H150 M122 138 H134 M122 146 H134') + small(118, 146, 'RC', 'end');
  s += `<path class="sk-s hb-dash" d="M246 24 V196"/>`;
  // transistör çıkışı
  s += box(266, 30, 62, 104) + small(297, 46, 'PLC') + wire('dc+', [[328, 58], [420, 58]]) + small(424, 61, '+24 V', 'start') + small(322, 62, 'L+', 'end') + small(322, 118, 'Q0', 'end');
  s += wire('any', [[328, 114], [380, 114], [380, 124]]) + coil(380, 124) + small(386, 121, 'KA1 24 V DC', 'start') + wire('dc-', [[380, 164], [380, 180], [290, 180]]) + small(286, 183, '0 V', 'end');
  s += ln('M380 128 H356 V138 M356 150 V160 H380 M349 150 H363 L356 138 Z M349 138 H363') + small(346, 148, 'diyot', 'end');
  s += contactNO(452, 124) + `<path class="sk-s hb-dash" d="M392 144 H446"/>` + wire('L1', [[452, 108], [452, 124]]) + wire('ctl', [[452, 164], [452, 180]]) + small(452, 104, 'L') + small(452, 192, 'K1 A1');
  return svg(s, 500, 200);
})();

// 5: iki telli sensör ve 4–20 mA döngüsü
const FIG_LOOP = (() => {
  let s = text(110, 14, '2 telli sensör') + text(370, 14, '2 telli 4–20 mA verici');
  s += wire('dc+', [[24, 34], [54, 34], [54, 52]]) + small(20, 37, '+24', 'end') + box(26, 52, 56, 34) + small(54, 73, 'sensör');
  s += wire('any', [[54, 86], [54, 104], [140, 104]]) + box(140, 88, 56, 34) + small(168, 109, 'DI') + wire('dc-', [[168, 122], [168, 150], [24, 150]]) + small(20, 153, '0 V', 'end');
  s += small(98, 98, 'I kaçak') + small(110, 172, 'açıkken de küçük bir akım geçer');
  s += `<path class="sk-s hb-dash" d="M228 24 V176"/>`;
  s += wire('dc+', [[272, 34], [310, 34], [310, 52]]) + small(268, 37, '+24', 'end') + box(278, 52, 64, 34) + small(310, 66, 'basınç') + small(310, 78, 'vericisi');
  s += wire('any', [[310, 86], [310, 104], [400, 104]]) + arrow(320, 116, 368, 116) + small(348, 98, '4…20 mA');
  s += box(400, 84, 74, 44) + small(437, 100, 'analog giriş') + small(437, 114, '250 Ω') + wire('dc-', [[437, 128], [437, 150], [272, 150]]) + small(268, 153, '0 V', 'end');
  s += `<ellipse class="sk-s hb-dash" cx="387" cy="104" rx="6" ry="15"/>` + small(380, 134, 'ekran') + small(370, 172, '4 mA = en düşük, 0 mA = tel kopuk');
  return svg(s, 492, 182);
})();

// 6: ladder sembolleri
const FIG_SYM = (() => {
  let s = '';
  const it = [
    [NO('Giriş'), 'normalde açık', '1 ise geçirir'],
    [NC('Giriş'), 'normalde kapalı', '0 ise geçirir'],
  ];
  it.forEach(([c, a, b], i) => {
    s += drawCell(22 + i * 112, 40, c, 0) + small(54 + i * 112, 66, a) + small(54 + i * 112, 80, b);
  });
  const cl = (x, t, a, b) => ln(`M${x} 40 H${x + 22} M${x + 42} 40 H${x + 64} M${x + 26} 31 A12 12 0 0 0 ${x + 26} 49 M${x + 38} 31 A12 12 0 0 1 ${x + 38} 49`) + (t ? small(x + 32, 43, t) : '') + small(x + 32, 27, 'Çıkış') + small(x + 32, 66, a) + small(x + 32, 80, b);
  s += cl(246, '', 'bobin', 'satır doğruysa 1') + cl(358, 'S', 'kur (set)', '1 olur, 1 kalır');
  s += drawCell(22, 128, { k: 'no', n: 'Giriş' }, 0) + small(54, 131, 'P') + small(54, 154, 'yükselen kenar') + small(54, 168, 'tek tarama 1');
  const c2 = (x, t, a, b) => ln(`M${x} 128 H${x + 22} M${x + 42} 128 H${x + 64} M${x + 26} 119 A12 12 0 0 0 ${x + 26} 137 M${x + 38} 119 A12 12 0 0 1 ${x + 38} 137`) + small(x + 32, 131, t) + small(x + 32, 115, 'Çıkış') + small(x + 32, 154, a) + small(x + 32, 168, b);
  s += c2(134, 'R', 'sıfırla (reset)', '0 olur, 0 kalır');
  s += drawCell(236, 124, BLK('TON', 'Zaman', ['PT=T#5s']), 0) + small(284, 168, 'zamanlayıcı');
  s += drawCell(348, 124, BLK('CTU', 'Sayaç', ['PV=12']), 0) + small(396, 168, 'yukarı sayıcı');
  return svg(s, 460, 178);
})();

// 7: TON, TOF, TP zaman diyagramı
const FIG_TIMER = timing(
  [
    { n: 'giriş IN', on: [[1, 2.6], [5, 10]], c: 'w-ctl' },
    { n: 'TON çıkışı', on: [[8, 10]] },
    { n: 'TOF çıkışı', on: [[1, 13]] },
    { n: 'TP çıkışı', on: [[1, 4], [5, 8]] },
  ],
  14.5,
  [{ row: 1, a: 5, b: 8, t: 'PT' }, { row: 2, a: 10, b: 13, t: 'PT' }, { row: 3, a: 1, b: 4, t: 'PT' }, { row: 3, a: 5, b: 8, t: 'PT' }],
);

// 8: başlat-durdur, kur-sıfırla
const FIG_LATCH = ladderFig([
  { t: 'mühürleme: DurNC ve TermikNC girişleri dururken 1', r: [PAR([NO('Başlat')], [NO('Motor')]), NO('DurNC'), NO('TermikNC')], o: 'Motor' },
  { t: 'termik atarsa 10 s sonra zil', r: [NC('TermikNC'), BLK('TON', 'T1', ['PT=T#10s'])], o: 'Zil' },
]);

// 9: ileri-geri
const FIG_FWD = ladderFig([
  { t: 'ileri', r: [PAR([NO('Bİleri')], [NO('İleri')]), NO('DurNC'), NO('TermikNC'), NC('Geri'), NC('Bekle2.Q')], o: 'İleri' },
  { t: 'geri', r: [PAR([NO('BGeri')], [NO('Geri')]), NO('DurNC'), NO('TermikNC'), NC('İleri'), NC('Bekle1.Q')], o: 'Geri' },
  { t: 'ileri durduktan sonra bekleme', r: [NO('İleri'), BLK('TOF', 'Bekle1', ['PT=T#1s'], { out: false })] },
  { t: 'geri durduktan sonra bekleme', r: [NO('Geri'), BLK('TOF', 'Bekle2', ['PT=T#1s'], { out: false })] },
], 460);

// 10: yıldız-üçgen
const FIG_YD = ladderFig([
  { t: 'ana kontaktör', r: [PAR([NO('Başlat')], [NO('Ana')]), NO('DurNC'), NO('TermikNC')], o: 'Ana' },
  { t: 'yıldız süresi', r: [NO('Ana'), BLK('TON', 'T1', ['PT=T#6s'], { out: false })] },
  { t: 'yıldız kontaktörü', r: [NO('Ana'), NC('T1.Q'), NC('Üçgen')], o: 'Yıldız' },
  { t: 'geçişte ölü zaman', r: [NO('T1.Q'), BLK('TON', 'T2', ['PT=T#60ms'], { out: false })] },
  { t: 'üçgen kontaktörü', r: [NO('Ana'), NO('T2.Q'), NC('Yıldız')], o: 'Üçgen' },
]);

// 11: sıralı üç motor
const FIG_SEQ = ladderFig([
  { t: 'hat çalışsın', r: [PAR([NO('Başlat')], [NO('Hat')]), NO('DurNC')], o: 'Hat' },
  { t: 'boşaltma bandı (ilk kalkar)', r: [NO('Hat'), NO('Termik3NC')], o: 'M3' },
  { t: 'M3 çalışıyor, 5 s say', r: [NO('M3'), BLK('TON', 'T1', ['PT=T#5s']), NO('Termik2NC')], o: 'M2' },
  { t: 'M2 çalışıyor, 5 s say', r: [NO('M2'), BLK('TON', 'T2', ['PT=T#5s']), NO('Termik1NC')], o: 'M1' },
]);
const FIG_SEQT = timing(
  [
    { n: 'Hat', on: [[1, 20]], c: 'w-ctl' },
    { n: 'M3 boşaltma', on: [[1, 20]] },
    { n: 'M2 orta', on: [[6, 20]] },
    { n: 'M1 besleme', on: [[11, 20]] },
  ],
  24,
  [{ row: 2, a: 1, b: 6, t: '5 s' }, { row: 3, a: 6, b: 11, t: '5 s' }],
);

// 12: bant ve sayaç
const FIG_CNT = ladderFig([
  { t: 'bant', r: [PAR([NO('Başlat')], [NO('Bant')]), NO('DurNC'), NO('TermikNC'), NC('Sayaç.Q')], o: 'Bant' },
  { t: 'ürün say, yeni kutuda sıfırla', r: [NO('Sensör'), BLK('CTU', 'Sayaç', [`PV=${BT.n}`, 'R'], { pin: 'YeniKutu' })], o: 'KutuDolu' },
]);

// 13: sürücü kumanda bağlantısı
const FIG_VFD = (() => {
  let s = box(16, 24, 96, 150) + text(64, 40, 'PLC') + box(250, 24, 120, 150) + text(310, 40, 'sürücü');
  const row = (y, a, b, kind, back) => small(106, y + 3, a, 'end') + small(256, y + 3, b, 'start') + wire(kind, [[112, y], [250, y]]) + (back ? arrow(196, y - 6, 166, y - 6) : arrow(166, y - 6, 196, y - 6));
  s += row(62, 'DO çalış', 'DI1 ileri', 'ctl') + row(84, 'DO sil', 'DI2 hata sil', 'ctl') + row(106, 'AO 4–20', 'AI hız', 'any') + row(128, 'DI hazır', 'röle: hata', 'ctl', true) + row(150, 'AI', 'AO akım', 'any', true);
  s += `<ellipse class="sk-s hb-dash" cx="132" cy="106" rx="6" ry="10"/><ellipse class="sk-s hb-dash" cx="132" cy="150" rx="6" ry="10"/>`;
  s += box(16, 190, 96, 32) + small(64, 209, 'güvenlik rölesi') + wire('ctl', [[112, 206], [310, 206], [310, 174]]) + small(214, 200, 'STO (iki kanal)');
  s += wire('L1', [[340, 8], [340, 24]]) + wire('L2', [[350, 8], [350, 24]]) + wire('L3', [[360, 8], [360, 24]]) + small(376, 14, 'L1 L2 L3', 'start');
  s += [84, 96, 108].map((y, i) => wire('any', [[370, y], [424 + (i === 1 ? -2 : 0), y]])).join('') + `<rect class="sk-s hb-dash" x="382" y="76" width="34" height="40" rx="6"/>` + motor(440, 96) + small(399, 70, 'ekranlı') + wire('PE', [[399, 116], [399, 136]]) + earth(399, 136);
  return svg(s, 470, 232);
})();

// 14: ekran bağlantısı doğru / yanlış
const FIG_SHIELD = (() => {
  const cab = (x) => `<rect class="hb-fill" x="${x - 12}" y="150" width="24" height="50"/>` + ln(`M${x - 12} 200 V150 M${x + 12} 200 V150`) + `<path class="sk-s hb-dash" d="M${x - 9} 150 V104 M${x + 9} 150 V104 M${x - 9} 104 H${x + 9}"/>` + [-5, 0, 5].map((d, i) => wire(['L1', 'L2', 'L3'][i], [[x + d, 104], [x + d * 5, 40]])).join('');
  let s = text(110, 16, 'doğru: 360° kelepçe') + text(350, 16, 'yanlış: burulmuş kuyruk');
  s += ln('M24 126 H196') + small(26, 141, 'çıplak', 'start') + small(26, 153, 'montaj sacı', 'start') + cab(110) + `<rect class="hb-term" x="90" y="118" width="40" height="16" rx="6"/>` + small(136, 114, 'metal kelepçe', 'start');
  s += `<rect class="hb-danger" x="354" y="66" width="92" height="54" rx="4"/>` + ln('M264 126 H332 M368 126 H436') + cab(350) + wire('PE', [[359, 112], [392, 104], [410, 90]]) + term(412, 86) + small(412, 76, 'PE vidası') + small(420, 142, '5–10 cm kuyruk');
  s += small(110, 214, 'ekran çepeçevre temas eder') + small(350, 214, 'yüksek frekansta kuyruk işe yaramaz');
  return svg(s, 470, 222);
})();

// 15: RS485 hattı
const FIG_BUS = (() => {
  let s = '';
  const xs = [50, 170, 290, 410];
  const n = ['PLC (ana)', 'sürücü 1', 'sürücü 2', 'enerji ölçer'];
  s += wire('any', [[50, 96], [410, 96]]) + wire('N', [[50, 108], [410, 108]]) + small(15, 99, 'A', 'end') + small(15, 112, 'B', 'end') + wire('any', [[24, 96], [50, 96]]) + wire('N', [[24, 108], [50, 108]]) + wire('any', [[410, 96], [436, 96]]) + wire('N', [[410, 108], [436, 108]]);
  xs.forEach((x, i) => {
    s += box(x - 38, 24, 76, 40) + small(x, 42, n[i]) + small(x, 55, i ? `adres ${i}` : 'sorar') + wire('any', [[x - 6, 64], [x - 6, 96]]) + wire('N', [[x + 6, 64], [x + 6, 108]]) + dot(x - 6, 96) + dot(x + 6, 108);
  });
  s += `<rect class="sk-s" x="20" y="96" width="8" height="12"/><rect class="sk-s" x="432" y="96" width="8" height="12"/>` + small(30, 126, '120 Ω') + small(432, 126, '120 Ω');
  s += small(230, 126, 'cihazdan cihaza tek hat: yıldız dağıtım ve uzun saplama yok') + small(230, 142, 'sonlandırma direnci yalnız hattın iki ucunda');
  return svg(s, 460, 152);
})();

// 16: pano yerleşimi
const FIG_PANEL = (() => {
  let s = `<rect class="hb-danger" x="24" y="64" width="196" height="184"/><rect class="hb-fill" x="250" y="64" width="186" height="184"/>` + `<rect class="sk-s" x="16" y="12" width="428" height="318" rx="4"/>`;
  s += box(28, 22, 96, 34) + small(76, 42, 'ana şalter') + box(132, 22, 80, 34) + small(172, 42, 'parafudr') + box(256, 22, 176, 34) + small(344, 42, 'sigortalar ve 24 V kaynak');
  s += text(122, 78, 'güç tarafı') + text(343, 78, 'elektronik tarafı');
  s += box(34, 86, 176, 44) + small(122, 104, 'motor koruma şalterleri') + small(122, 118, 'kontaktörler');
  s += box(34, 142, 82, 96) + small(75, 182, 'sürücü 1') + small(75, 196, 'üst-alt') + small(75, 208, 'boşluk') + box(128, 142, 82, 96) + small(169, 182, 'sürücü 2') + small(169, 196, 'üst-alt') + small(169, 208, 'boşluk');
  s += box(258, 86, 170, 44) + small(343, 104, 'PLC işlemcisi') + small(343, 118, 'giriş-çıkış kartları') + box(258, 142, 170, 40) + small(343, 166, 'güvenlik rölesi') + box(258, 194, 170, 44) + small(343, 212, 'arayüz röleleri') + small(343, 226, '24 V sigortaları');
  s += `<path class="sk-s hb-dash" d="M235 64 V248"/>` + small(235, 262, 'aralık ya da metal bölme');
  s += box(28, 270, 184, 22) + small(120, 284, 'X1 güç klemensleri') + box(256, 270, 82, 22) + small(297, 284, 'X2 24 V') + box(346, 270, 86, 22) + small(389, 284, 'X3 analog');
  s += wire('PE', [[28, 306], [432, 306]]) + small(230, 322, 'PE barası ve ekran kelepçeleri: kablo girişinin hemen üstünde');
  return svg(s, 460, 338);
})();

// 17: acil stop ve güvenlik rölesi
const FIG_SAFE = (() => {
  let s = box(50, 150, 300, 40) + text(200, 174, 'güvenlik rölesi');
  const ch = (x, t) => wire('ctl', [[x + 30, 150], [x + 30, 70], [x, 70], [x, 80]]) + contactNC(x, 80) + wire('ctl', [[x, 120], [x, 150]]) + small(x + 15, 64, t);
  s += ch(80, 'kanal 1') + ch(160, 'kanal 2') + `<path class="sk-s hb-dash" d="M66 100 H160"/>` + ln('M66 100 H56 M56 90 V110 M56 90 A10 10 0 0 0 56 110') + small(38, 126, 'acil stop');
  s += wire('ctl', [[330, 150], [330, 14], [270, 14], [270, 20]]) + contactNC(270, 20) + small(286, 44, 'K1', 'start') + contactNC(270, 60) + small(286, 84, 'K2', 'start') + push(270, 104) + small(284, 128, 'sıfırla', 'start') + wire('ctl', [[270, 100], [270, 104]]) + wire('ctl', [[270, 144], [270, 150]]) + small(256, 36, 'geri besleme', 'end');
  s += wire('ctl', [[110, 190], [110, 204]]) + coil(110, 204, 'K1') + wire('ctl', [[190, 190], [190, 204]]) + coil(190, 204, 'K2') + wire('dc-', [[70, 252], [230, 252]]) + wire('dc-', [[110, 244], [110, 252]]) + wire('dc-', [[190, 244], [190, 252]]) + small(66, 255, '0 V', 'end');
  s += arrow(300, 190, 300, 224) + small(300, 238, 'PLC girişine') + small(300, 250, 'yalnız bilgi');
  s += wire('L1', [[420, 40], [420, 60]]) + small(420, 34, 'L1-L2-L3') + contactNO(420, 60) + small(432, 84, 'K1', 'start') + wire('L1', [[420, 100], [420, 120]]) + contactNO(420, 120) + small(432, 144, 'K2', 'start') + wire('L1', [[420, 160], [420, 186]]) + motor(420, 204) + small(420, 238, 'iki kontaktör seri');
  return svg(s, 480, 264);
})();

// ---------------------------------------------------------------- test sorusu yardımcısı: doğru şıkkı istenen sıraya koyar
const Q = (q, a, ok, bad, why) => ({ q, o: [...bad.slice(0, a), ok, ...bad.slice(a)], a, why });

// ---------------------------------------------------------------- bölüm
export default {
  sections: [
    {
      id: 'kumandadan-plc',
      title: 'Kumandadan PLC’ye: ne değişir, içinde ne var?',
      blocks: [
        { p: 'Kontaktör, buton ve zaman rölesiyle kurduğun kumanda devresinde **mantık tellerdedir**: “stop seri, mühürleme paralel” dediğin şey, bir klemensten diğerine giden kablodur. PLC’li (programlanabilir lojik denetleyici) sistemde ise butonlar ve sensörler giriş kartına, bobinler ve valfler çıkış kartına bağlanır; aradaki mantık **programdadır**. Motorun ana devresi, sigortası, termiği, topraklaması ve kablo kesiti hiç değişmez. Kumandayı bilen elektrikçi otomasyonun yarısını zaten biliyordur; bu bölüm kalan yarısı içindir. Mühürleme, ileri-geri ve yıldız-üçgenin tel üzerindeki hâli **Üç faz, motorlar ve kumanda** bölümünde anlatılıyor.' },
        { fig: FIG_RELAY, caption: 'Aynı iş iki biçimde: solda termik, stop, start ve mühürleme kontağı tellerle bağlı; sağda her eleman ayrı bir girişe, bobin bir çıkışa bağlı ve aynı mantık programda. DurNC ve TermikNC adları, o girişe normalde kapalı kontak bağlı olduğunu hatırlatır.' },
        {
          table: {
            head: ['Soru', 'Röleli kumanda', 'PLC'],
            rows: [
              ['Ne zaman uygun?', '1–2 motor, sabit iş, birkaç röle', 'çok motorlu hat, sayma, analog ölçüm, reçete, uzaktan izleme'],
              ['Değişiklik', 'kablo sökülür, şema yenilenir', 'program değişir, tel yerinde kalır'],
              ['Arıza bulma', 'multimetreyle basamak basamak', 'giriş-çıkış ışıkları ve canlı program izleme'],
              ['Bozulunca', 'bozulan röle değişir', 'yedek PLC ve **program yedeği** gerekir'],
              ['Çevre koşulu', 'ısıya ve parazite dayanıklı', 'sıcaklık, toz, parazit için düzgün pano ister'],
              ['Güvenlik devresi', 'güvenlik rölesiyle', 'yine güvenlik rölesiyle; sıradan PLC’ye bırakılmaz'],
            ],
          },
        },
        { p: 'Yaygın bir karar kuralı: devrede dörtten fazla yardımcı röle ya da zaman rölesi varsa, sayma veya analog ölçüm isteniyorsa, küçük bir PLC (akıllı röle) hem daha az yer tutar hem ileride değişikliği kolaylaştırır. Tek pompayı şamandırayla çalıştırmak içinse kontaktör yeterlidir; gereksiz otomasyon, gece yarısı arızasında kimsenin açamadığı bir kutu demektir.' },
        { h: 'PLC’nin parçaları' },
        { fig: FIG_SCAN, caption: 'PLC’nin yapısı: giriş kartı saha gerilimini işlemcinin anlayacağı 0/1’e çevirir, işlemci programı çalıştırır, çıkış kartı sonucu sahaya verir. Üç adım sürekli döner: girişleri oku, programı baştan sona çalıştır, çıkışları yaz.' },
        { list: [
          '**Güç kaynağı:** İşlemciyi ve kartları besler; çoğu kez 24 V DC. Bazı küçük PLC’ler 230 V AC ile beslenir ve sensörler için küçük bir 24 V çıkış verir. Bu çıkışın akımı sınırlıdır; valf ve kontaktör bobini oraya bağlanmaz.',
          '**İşlemci (CPU):** Programı saklar ve çalıştırır. Üzerinde “çalışıyor” (RUN), “durdu” (STOP) ve “hata” (ERROR) ışıkları bulunur. Arızada ilk bakacağın yer burasıdır.',
          '**Giriş-çıkış (G/Ç) kartları:** Dijital (0/1) ve analog (ölçü değeri) olarak ayrılır; kompakt modellerde gövdeyle birdir, modüler modellerde yan yana eklenir.',
          '**Haberleşme:** HMI panel, sürücü, enerji ölçer ve bilgisayarla konuşur.',
        ] },
        { h: 'Tarama çevrimi ve tepki süresi' },
        { p: `PLC girişlere sürekli değil, **her taramanın başında bir kez** bakar. Program çalışırken giriş değişse bile o tur fark edilmez. Küçük programlarda tarama birkaç milisaniye, büyüklerinde onlarca milisaniyedir. İnsan için anlık olan bu süre, hızlı bir sensör için uzundur.` },
        { formula: 't_(tepki) ≤ t_(filtre) + 2 · t_(tarama) + t_(çıkış)', where: 't_(filtre): giriş kartının parazit filtresi (tipik 3 ms, ayarlanabilir) · t_(tarama): bir turun süresi · t_(çıkış): çıkış gecikmesi (rölede ~10 ms, transistörde 1 ms’nin altında).' },
        {
          example: {
            title: 'Sensör darbesi görülür mü?',
            q: `Bant ${fmt(TS.belt)} m/s hızla gidiyor. Ürünün üzerindeki ${TS.mark} mm’lik işareti bir sensör okuyor. Giriş filtresi ${TS.filt} ms, tarama süresi ${TS.scan} ms, çıkış röleli (${TS.out} ms). PLC işareti kaçırır mı, en kötü tepki süresi nedir?`,
            given: [`v = ${fmt(TS.belt)} m/s`, `işaret = ${TS.mark} mm`, `filtre = ${TS.filt} ms`, `tarama = ${TS.scan} ms`],
            steps: [
              `İşaretin sensör önünde kaldığı süre: ${TS.mark} mm / ${fmt(TS.belt)} m/s = **${fmt(TS_PULSE, 0)} ms**.`,
              `Güvenle görülmesi için darbe en az filtre + bir tarama sürmeli: ${TS.filt} + ${TS.scan} = **${TS_MIN} ms**.`,
              `${fmt(TS_PULSE, 0)} ms < ${TS_MIN} ms → işaret bazen iki okumanın arasına düşer ve **kaçırılır**.`,
              `En kötü tepki süresi: ${TS.filt} + 2 × ${TS.scan} + ${TS.out} = **${TS_MAX} ms**; bu sürede bant ${fmt(TS_MAX * TS.belt, 1)} mm ilerler.`,
            ],
            result: `İşaret kaçabilir. Ya bant ${fmt(TS_VMAX, 2)} m/s hızın altına iner, ya işaret büyütülür, ya da sensör **hızlı sayıcı/kesme girişine** bağlanır (bu girişler taramayı beklemez).`,
          },
        },
        { h: 'Program dilleri: IEC 61131-3' },
        { p: 'Markalar farklı yazılım kullansa da diller ortak bir standartla (**IEC 61131-3**) tanımlıdır. Sahada en çok ladder (LD) görürsün; çünkü kumanda şemasına benzer ve canlı izlemede akımın nereye kadar geldiği gözle görülür.' },
        {
          table: {
            head: ['Dil', 'Görünüşü', 'Nerede işe yarar?'],
            rows: [
              ['LD (ladder, merdiven)', 'kontak ve bobinler', 'kilitleme, mühürleme, arıza arama'],
              ['FBD (fonksiyon blok)', 'kutular ve bağlantılar', 'analog ölçekleme, PID, güvenlik mantığı'],
              ['ST (yapısal metin)', 'yazılı program', 'hesap, tablo, reçete'],
              ['SFC (akış şeması)', 'adım ve geçişler', 'sıralı makineler: doldur, karıştır, boşalt'],
            ],
          },
        },
        { box: 'note', text: 'Eski tesislerde komut listesi (IL) ile yazılmış programlar görebilirsin. Standart 2013 baskısında bu dili “kullanımdan kalkacak” diye işaretledi, 2025 baskısında çıkardı; yeni işte kullanılmaz ama eski programı okuyabilmek hâlâ değerlidir.' },
      ],
    },
    {
      id: 'giris-cikis',
      title: 'Dijital giriş ve çıkış kartları',
      blocks: [
        { p: 'Dijital giriş yalnız iki durumu bilir: gerilim var (1) ya da yok (0). Sanayide giriş gerilimi hemen her yerde **24 V DC**’dir. Kartın içinde her giriş bir optik yalıtıcıyla ayrılır; saha tarafındaki bir hata işlemciye geçmez.' },
        {
          table: {
            head: ['Giriş tipi (IEC 61131-2)', '“0” sayılır', '“1” sayılır', 'Ne bağlanır?'],
            rows: [
              ['Tip 1', '−3 … 5 V', '15 … 30 V', 'buton, sınır anahtarı, röle kontağı, 3 telli sensör'],
              ['Tip 3', '−3 … 5 V', '11 … 30 V', 'bunlara ek olarak düşük kaçak akımlı 2 telli sensör'],
              ['İki değerin arası', 'belirsiz', 'belirsiz', 'gevşek klemens, uzun ince hat ya da kaçak akım belirtisi'],
            ],
          },
        },
        { p: 'Yani girişte multimetreyle 9 V ölçüyorsan bu “biraz var” değil, **belirsiz bölgedir**: PLC onu bir an 1, bir an 0 okuyabilir. Sağlam bir girişte ya 1 V’un altını ya da 20 V’un üstünü görmelisin.' },
        { h: 'Sink ve source: akım hangi yöne akıyor?' },
        { fig: FIG_PNP, caption: 'PNP ve NPN sensörün girişe bağlanması. PNP sensör algılayınca siyah telden +24 V verir; kartın ortak ucu 0 V’a bağlıdır. NPN sensör siyah teli 0 V’a çeker; kartın ortak ucu +24 V’a bağlanır. Turuncu ok akım yönüdür.' },
        { list: [
          '**Akım alan (sink) giriş:** Sahadan +24 V gelir, akım kartın içine akar, ortak uçtan 0 V’a döner. **PNP** sensörle ve +24 V anahtarlayan butonla çalışır. Türkiye ve Avrupa’da yaygın olan budur.',
          '**Akım veren (source) giriş:** Ortak uç +24 V’tadır, saha elemanı girişi 0 V’a çeker. **NPN** sensörle çalışır; Uzak Doğu üretimi makinelerde sık görürsün.',
          '**Ortak uç (M, COM, 1M…):** Bir grup girişin ortak dönüşüdür. Boş bırakılırsa o grubun **hiçbir** girişi çalışmaz; yeni panoda en sık unutulan tel budur.',
        ] },
        { box: 'warn', title: 'NPN’de toprak kaçağı “1” üretir', text: 'NPN bağlantıda giriş, 0 V’a değince 1 olur. Sensör kablosu ezilip 0 V’a bağlı topraklı gövdeye değerse giriş kendiliğinden 1 olur ve makine istenmeden hareket edebilir. PNP’de aynı arıza +24 V’u kısa devre eder, sigorta atar, giriş 0 kalır. Yeni işte PNP seç; “başlat” komutunu NPN girişe bağlama.' },
        { h: 'Stop ve termik neden normalde kapalı bağlanır?' },
        { p: 'Stop butonu, termik ve sınır anahtarı girişe **normalde kapalı (NC)** kontakla bağlanır. Her şey yolundayken giriş ışığı yanar. Tel koparsa, klemens gevşerse ya da 24 V kesilirse giriş 0 olur ve makine durur. NO bağlasaydın kopan tel fark edilmez, stop’a bastığında makine durmazdı. Programda da buna göre düşünürsün: dururken 1 olan bir girişin kontağı ladder’da **normalde açık sembolle** çizilir.' },
        { box: 'mistake', title: 'Stop butonunu iki kez ters çevirmek', text: 'NC stop butonunu programda da NC sembolüyle yazmak, yeni başlayanların klasik hatasıdır: motor hiç kalkmaz, stop’a basılı tutunca kalkar. Ladder sembolü butonu değil, **girişin durumunu** sorar: NO sembol “bu giriş 1 mi?”, NC sembol “bu giriş 0 mı?” demektir. Değişkenin adına `DurNC` yazarsan karıştırmazsın.' },
        { h: 'Çıkışlar: röle mi, transistör mü?' },
        { fig: FIG_OUT, caption: 'Solda röle çıkışı: kart yalnız bir kontak kapatır, besleme dışarıdan (F3 sigortasından) gelir; AC bobinin uçlarında RC söndürücü var. Sağda transistör (PNP) çıkışı: +24 V verir, küçük arayüz rölesi KA1’i sürer; KA1’in kontağı 230 V’luk kontaktör bobinini anahtarlar. DC bobinin uçlarında diyot var.' },
        {
          table: {
            head: ['Özellik', 'Röle çıkışı', 'Transistör çıkışı (24 V DC)'],
            rows: [
              ['Anahtarladığı', 'AC ya da DC, 230 V’a kadar', 'yalnız DC, artı ucu verir (PNP)'],
              ['Tipik akım', '2 A (omik)', '0,5 A (bazı kartlarda 2 A)'],
              ['Hız', '~10 ms', '1 ms’nin altında, darbe (PWM) üretebilir'],
              ['Ömür', 'mekanik; endüktif yükte birkaç yüz bin açma', 'pratikte aşınmaz'],
              ['Aşırı yük', 'kontak yapışır', 'çoğu kartta elektronik koruma'],
              ['Kapalıyken', 'gerçekten açık devre', 'çok küçük kaçak akım'],
              ['Uygun yük', 'az anahtarlanan, karışık gerilimli yükler', 'sık çalışan valf, arayüz rölesi, sürücü komutu'],
            ],
          },
        },
        { list: [
          '**Bobinin tepe gerilimini söndür:** DC bobine ters paralel **diyot**, AC bobine **RC** ya da varistör tak. Söndürücü yoksa her açmada yüzlerce volt sıçrar; röle kontağı yanar, transistör delinir, giriş kartları parazit görür.',
          '**Diyotun yönü:** Katot (çizgili uç) +24 V tarafına. Ters takılan diyot çıkışı kısa devre eder. Diyot bobinin bırakma süresini uzatır; hızlı bırakma gereken yerde zener+diyotlu söndürücü kullan.',
          '**Grup akımı:** Kartın her çıkışı 0,5 A verse bile sekizi birden 4 A vermeyebilir; etiketteki **grup toplamına** bak.',
          '**Büyük kontaktörü doğrudan sürme:** 0,5 A’lik çıkışla büyük bir kontaktör bobinini sürmek yerine arada **arayüz rölesi** kullan. Bozulursa ucuz röleyi değiştirirsin, kartı değil.',
          '**Kendi sigortan olsun:** Her çıkış grubunu ayrı sigortayla besle. Tek bir valf kısa devre yapınca bütün makine karanlıkta kalmasın.',
        ] },
        { box: 'tip', text: 'Boş bir giriş ve çıkış her zaman lazım olur. Yeni pano yaparken her kart tipinde %15–20 yedek uç bırak ve yedekleri de klemense kadar çek; makineye iki yıl sonra eklenecek sensör için pano sökülmez.' },
      ],
    },
    {
      id: 'sensor-analog',
      title: 'Sensör bağlantısı ve analog sinyaller',
      blocks: [
        { h: 'Üç telli sensör' },
        { p: 'Endüktif (metal algılar), kapasitif (her malzemeyi, sıvıyı algılar), fotoelektrik ve ultrasonik sensörlerin çoğu üç tellidir. Renkler ve soket uçları ortaktır; marka değişse de bağlantı değişmez.' },
        {
          table: {
            head: ['Tel rengi', 'M12 soket ucu', 'Bağlantı'],
            rows: [
              ['Kahverengi', '1', '+24 V DC'],
              ['Mavi', '3', '0 V'],
              ['Siyah', '4', 'anahtarlama çıkışı (çoğunlukla NO)'],
              ['Beyaz', '2', 'ikinci çıkış (NC) ya da analog/ayar ucu; kullanılmıyorsa yalıt'],
            ],
          },
        },
        { box: 'warn', title: 'Mavi burada nötr değildir', text: '24 V DC tarafında mavi tel 0 V’tur, siyah tel sinyaldir. 230 V tarafındaki renk alışkanlığıyla sensörün mavi telini nötr barasına bağlamak sensörü ve giriş kartını yakar. 24 V ile 230 V iletkenlerini aynı klemens sırasında karıştırma, klemensleri etiketle.' },
        { h: 'İki telli sensör ve iki telli verici' },
        { fig: FIG_LOOP, caption: 'Solda iki telli sensör: beslemesini kendi sinyal telinden alır, bu yüzden “açık” konumda bile küçük bir kaçak akım geçirir. Sağda 4–20 mA verici: basınç arttıkça döngüden daha çok akım geçirir; akım döngünün her yerinde aynıdır, tel uzunluğu değeri bozmaz.' },
        { p: 'İki telli sensör buton gibi iki uçla bağlanır, ama tam açılmaz. Kaçak akım, Tip 1 girişi belirsiz bölgeye itebilir: sensör bir şey görmediği hâlde giriş ışığı soluk yanar. Çözüm sırasıyla: düşük kaçak akımlı sensör ya da Tip 3 giriş seçmek; olmuyorsa giriş ile 0 V arasına, akımı üzerine alan bir direnç (değeri kart ve sensör belgesinden hesaplanır) bağlamak; en temizi üç telliye geçmek.' },
        { h: 'Analog sinyal: 4–20 mA ve 0–10 V' },
        { p: 'Sıcaklık, basınç, seviye ve hız “var/yok” değil, ölçülen bir değerdir. Verici, ölçüm aralığını standart bir elektrik sinyaline çevirir.' },
        {
          table: {
            head: ['Özellik', '4–20 mA', '0–10 V'],
            rows: [
              ['Uzun hat (100 m ve üstü)', 'uygundur, tel direnci değeri bozmaz', 'gerilim düşer, parazit biner'],
              ['Tel kopunca', '0 mA okunur; **arıza belli olur**', '0 V okunur; “sıfır değer” sanılır'],
              ['Kısa mesafe, pano içi', 'olur', 'basit ve ucuzdur'],
              ['Birden çok cihaza verme', 'seri bağlanır', 'paralel bağlanır'],
              ['Giriş direnci', 'küçük (tipik 250 Ω)', 'büyük (100 kΩ ve üstü)'],
            ],
          },
        },
        { p: 'Birçok verici ve kart, yaygın bir endüstri kabulüne (NAMUR NE 43) uyar: ölçüm 3,8–20,5 mA arasında kalır; **3,6 mA ve altı ya da 21 mA ve üstü arıza** demektir. PLC’de bu sınırları alarm olarak yaz: sensör kablosu kopunca tank “boş” görünüp pompa taşırmasın.' },
        { formula: 'değer = alt + (I − 4) / 16 · (üst − alt)', where: 'I: ölçülen akım (mA) · alt, üst: vericinin ölçüm aralığı (ör. 0 ve 10 bar). 0–10 V için: değer = alt + U / 10 × (üst − alt).' },
        {
          example: {
            title: 'Basınç vericisini okumak ve döngüyü denetlemek',
            q: `${AN.lo}–${AN.hi} bar, 4–20 mA iki telli verici ${LP.L} m uzakta; hat ${fmt(LP.S, 2)} mm² bakır. Pens ampermetreyle (mA kademeli) döngüde ${fmt(AN.i)} mA ölçtün. Basınç kaç bardır? Verici en az ${LP.Umin} V istiyor, kart direnci ${LP.Rin} Ω, besleme ${LP.U} V: 20 mA’de gerilim yeter mi?`,
            given: [`I = ${fmt(AN.i)} mA`, `R<sub>kart</sub> = ${LP.Rin} Ω`, `L = ${LP.L} m`, `U = ${LP.U} V`],
            steps: [
              `Basınç: ${AN.lo} + (${fmt(AN.i)} − 4) / 16 × ${AN.hi - AN.lo} = **${fmt(AN_P)} bar**.`,
              `Kablo direnci (gidiş-dönüş): 2 × ${LP.L} / (${KCU} × ${fmt(LP.S, 2)}) = **${fmt(LP_RC)} Ω**.`,
              `En büyük akımda vericiye kalan: ${LP.U} − 0,020 × (${LP.Rin} + ${fmt(LP_RC)}) = **${fmt(LP_U)} V** ≥ ${LP.Umin} V, yeterli.`,
              `Döngünün taşıyabileceği en büyük toplam direnç: (${LP.U} − ${LP.Umin}) / 0,020 = ${fmt(LP_RMAX, 0)} Ω. Döngüye ikinci bir gösterge eklerken bu payı kontrol et.`,
            ],
            result: `Basınç ${fmt(AN_P)} bar. ${LP.L} m’lik ince hat bile değeri bozmuyor; çünkü akım döngünün her yerinde aynıdır.`,
          },
        },
        {
          calc: {
            title: 'Analog sinyal → ölçü değeri',
            inputs: [
              { k: 't', label: 'Sinyal', v: 1, options: [[1, '4–20 mA'], [2, '0–20 mA'], [3, '0–10 V']] },
              { k: 'x', label: 'Ölçülen', v: 13.6, unit: 'mA / V' },
              { k: 'a', label: 'Alt değer', v: 0, unit: '' },
              { k: 'b', label: 'Üst değer', v: 10, unit: '' },
            ],
            out: ({ t, x, a, b }) => {
              if (![x, a, b].every(Number.isFinite) || a === b) return 'Ölçülen değeri ve birbirinden farklı alt/üst değerleri gir.';
              const [lo, hi] = { 1: [4, 20], 2: [0, 20], 3: [0, 10] }[t] || [4, 20];
              const u = t === 3 ? 'V' : 'mA';
              const p = (x - lo) / (hi - lo);
              const v = a + p * (b - a);
              const back = lo + 0.5 * (hi - lo);
              const w = t === 1 && x <= 3.6 ? ' **Arıza:** 3,6 mA ve altı tel kopuğu ya da verici arızasıdır.' : t === 1 && x >= 21 ? ' **Arıza:** 21 mA ve üstü kısa devre ya da verici arızasıdır.' : p < -0.02 || p > 1.03 ? ' Değer ölçüm aralığının dışında.' : '';
              return `Ölçü değeri = **${fmt(v, 2)}** (aralığın %${fmt(p * 100)}’i).${w}\nDenetim noktası: aralığın ortası (${fmt((a + b) / 2, 2)}) için ${fmt(back)} ${u} görmelisin.`;
            },
          },
        },
        { list: [
          '**Ekranlı, bükümlü çift** kullan; düşük frekanslı analog sinyalde ekranı yaygın uygulamayla **pano tarafında** PE’ye bağla, saha ucunu yalıt. Kart üreticisi iki uçtan bağlamayı istiyorsa ona uy.',
          '**Aktif mi pasif mi?** Kart döngüyü kendisi besliyorsa (aktif giriş) dışarıdan ikinci bir 24 V verme. İki telli verici, dört telli verici ve kart girişinin bağlantısı farklıdır; klemens şemasına bak.',
          `**Çözünürlük:** 12 bitlik kart 0–10 V’u ${AN.raw + 1} adıma böler; bir adım ≈ ${fmt(AN_LSB, 2)} mV’tur. Gösterge son hanede oynuyorsa bu çoğu zaman arıza değil, adımdır.`,
          '**Sıcaklık:** Pt100 üç telli bağlanır; üçüncü tel hat direncini düzeltir. Termokuplda ek hat, termokuplun kendi **kompanzasyon kablosuyla** çekilir; bakır kablo birkaç derece hata yapar.',
        ] },
        { box: 'mistake', title: 'Analog kabloyu motor kablosuyla aynı kanala koymak', text: 'Sürücü çalışınca basınç göstergesi zıplıyorsa neden çoğunlukla sensör değil, kablo yoludur. Analog ve veri kablolarını motor kablolarından ayrı kanalda götür; kesişmesi gerekiyorsa dik kesiştir.' },
      ],
    },
    {
      id: 'ladder-temel',
      title: 'Ladder temelleri: kontak, bobin, zamanlayıcı, sayaç',
      blocks: [
        { p: 'Ladder’da sol dikey çizgi “+”, sağ dikey çizgi “−” gibi düşünülür. Her basamak bir cümledir: “**şu koşullar doğruysa bu çıkışı 1 yap**”. Seri kontaklar VE, paralel kollar VEYA demektir. PLC basamakları yukarıdan aşağı, soldan sağa okur.' },
        { fig: FIG_SYM, caption: 'Temel ladder sembolleri. Kontak bir değişkeni sorgular, bobin bir değişkene yazar. Kenar kontağı (P) yalnız 0’dan 1’e geçişte, tek bir tarama boyunca iletir. Zamanlayıcı ve sayaç kutu (blok) olarak çizilir.' },
        { h: 'Mühürleme' },
        { fig: FIG_LATCH, caption: 'Birinci basamak start-stop: `Başlat`a basınca `Motor` 1 olur ve kendi kontağıyla kendini tutar; `DurNC` ya da `TermikNC` 0 olunca bırakır. İkinci basamak: termik atarsa 10 saniye sonra zil çalar.' },
        { p: 'Aynı iş yapısal metinle tek satırdır:' },
        { code: 'Motor := (Başlat OR Motor) AND DurNC AND TermikNC;\nT1(IN := NOT TermikNC, PT := T#10s);\nZil := T1.Q;' },
        { p: 'Kur (S) ve sıfırla (R) bobinleriyle de tutma yapılır. S ve R aynı anda 1 olursa hangisinin kazanacağı önemlidir: motor ve hareket için **sıfırlaması baskın** (RS) blok kullan ya da sıfırla basamağını en sona yaz. Böylece stop her zaman kazanır.' },
        { box: 'mistake', title: 'Aynı bobini iki basamağa yazmak', text: 'Bir çıkışı iki ayrı basamakta bobin olarak kullanırsan yalnız **son basamak** geçerli olur; ilk basamak doğru olsa bile çıkış yanmaz. Kural: her çıkış programda **bir kez** yazılır. Elle ve otomatik kumandayı iki basamağa değil, tek basamağın iki paralel koluna koy.' },
        { h: 'Zamanlayıcılar: TON, TOF, TP' },
        { fig: FIG_TIMER, caption: 'Üç standart zamanlayıcının aynı girişe tepkisi. TON: giriş PT süresi kesintisiz 1 kalırsa çıkış verir, kısa giriş işe yaramaz. TOF: çıkış girişle açılır, giriş gittikten PT sonra kapanır. TP: her yükselen kenarda tam PT süreli tek darbe verir.' },
        {
          table: {
            head: ['Blok', 'Ne yapar?', 'Kumandadaki karşılığı', 'Örnek'],
            rows: [
              ['TON', 'çekmede gecikme', 'çekmede gecikmeli zaman rölesi', 'yıldız süresi, sıralı kalkış, parazit süzme'],
              ['TOF', 'bırakmada gecikme', 'bırakmada gecikmeli zaman rölesi', 'motor durunca fanın 2 dk daha dönmesi'],
              ['TP', 'sabit süreli darbe', 'merdiven otomatı benzeri', 'zil, dozaj valfi, tek atış'],
              ['R_TRIG / F_TRIG', 'yükselen / düşen kenar', 'karşılığı yok', 'basılı tutulan butonu bir kez saymak'],
              ['CTU / CTD', 'yukarı / aşağı sayar', 'sayıcı röle', 'ürün sayma, bakım sayacı'],
            ],
          },
        },
        { p: 'Zamanlayıcının üç ucu vardır: `IN` (başlat), `PT` (ayar süresi, `T#5s`, `T#500ms`, `T#2m` biçiminde yazılır) ve `Q` (sonuç). `ET` geçen süreyi gösterir; ekrana “kalan süre” yazmak için kullanılır.' },
        { h: 'Sayaç ve kenar' },
        { p: 'CTU, `CU` girişinin her yükselen kenarında bir artar; sayı `PV` ayar değerine ulaşınca `Q` 1 olur; `R` sıfırlar. Mekanik kontak kapanırken birkaç milisaniye titrer ve tek ürün iki kez sayılabilir. Bu yüzden saymada elektronik sensör kullan; mekanik anahtar şartsa giriş filtresini büyüt ya da araya kısa bir TON koy.' },
        { box: 'tip', title: 'Programı böyle düzenle', text: 'Önce girişler ve arızalar, sonra çalışma koşulları (“hazır”), sonra komutlar, en sonda çıkışlar. Her basamağa bir cümlelik açıklama yaz. Değişkene `M1_hazır` gibi ad ver, `I0.3` diye bırakma. Beş yıl sonra o programa bakan kişi büyük ihtimalle yine sensin.' },
        { box: 'note', title: 'Elektrik gelince ne olur?', text: 'Kalıcı (retentive) bellekte tutulan bir “çalışıyor” biti, elektrik kesilip gelince makineyi kendiliğinden kaldırabilir. Hareket komutlarını kalıcı belleğe koyma; ilk taramada hepsini sıfırla ve operatörden yeniden start iste. Sayaç ve çalışma saati ise kalıcı olmalıdır.' },
      ],
    },
    {
      id: 'ornek-programlar',
      title: 'Örnek programlar: ileri-geri, yıldız-üçgen, sıralı motor, sayaç',
      blocks: [
        { p: 'Aşağıdaki programlar marka-bağımsızdır; değişken adlarını kendi yazılımına yazıp adresleri atayınca çalışır. Her programdan önce **G/Ç listesi** yapılır: elektrikçi ile programcının ortak dili budur ve kablo etiketleri de bu listeden çıkar.' },
        {
          table: {
            head: ['Adres (örnek)', 'Ad', 'Saha elemanı', 'Dururken'],
            rows: [
              ['%I0.0', '`Başlat`', 'S1 yeşil buton, NO', '0'],
              ['%I0.1', '`DurNC`', 'S0 kırmızı buton, NC', '**1**'],
              ['%I0.2', '`TermikNC`', 'F2 95-96', '**1**'],
              ['%I0.3', '`K1Geri`', 'K1 13-14 (kontaktör çekti bilgisi)', '0'],
              ['%Q0.0', '`Motor`', 'KA1 arayüz rölesi → K1 bobini', '0'],
              ['%Q0.1', '`Arıza`', 'H1 kırmızı lamba', '0'],
            ],
          },
        },
        { p: '“Kontaktör çekti” bilgisi küçük ama değerli bir giriştir: çıkış 1 olduğu hâlde bu giriş 1 saniye içinde gelmezse kontaktör, bobin ya da kumanda sigortası arızalıdır. Program bunu alarma çevirir, sen de arızayı aramaya doğru yerden başlarsın.' },
        { h: '1. İleri-geri, bekleme süreli' },
        { fig: FIG_FWD, caption: 'İleri-geri: her yön diğerinin NC kontağıyla kilitli; ayrıca bir yön durunca TOF bloğu 1 saniye daha 1 kalarak ters yönü bekletir. Böylece motor durmadan ters çevrilmez ve kontaktör arkı sönmeden diğeri çekmez.' },
        { box: 'warn', title: 'Yazılım kilidi tek başına yetmez', text: 'Programdaki NC kontak, kontaktörün **gerçekten** bıraktığını bilmez. Kontağı yapışmış bir kontaktör programa göre bırakmıştır ama hâlâ iletir; diğeri çekince fazlar arası kısa devre olur. Bu yüzden K1 ve K2 arasında **elektriksel kilitleme (21-22) ve mekanik kilit** panoda da bulunur. Program üçüncü kattır.' },
        { h: '2. Yıldız-üçgen' },
        { fig: FIG_YD, caption: 'Yıldız-üçgen: ana kontaktörle birlikte T1 saymaya başlar ve yıldız çeker. T1 dolunca yıldız bırakır; T2 60 ms’lik ölü zamandan sonra üçgene izin verir. İki kontaktör programda da birbirini kilitler; panodaki 21-22 kilidi yine şarttır.' },
        { p: `Ölü zamanı kısa tutmak istiyorsan tarama süresini unutma: ${TS.scan} ms’lik taramada 60 ms en iyi ihtimalle 60, en kötü ihtimalle 70 ms olur. Panoda K2’nin (yıldız) NC kontağını bir girişe bağlayıp üçgen basamağına eklersen süreye güvenmek yerine **gerçek konuma** bakmış olursun. Motorun hangi etiketle yıldız-üçgene uygun olduğunu ve termik ayarını **Üç faz, motorlar ve kumanda** bölümünden kontrol et.` },
        { h: '3. Sıralı üç motor' },
        { fig: FIG_SEQ, caption: 'Üç bantlı hat: önce boşaltma bandı (M3), sonra orta (M2), en son besleme bandı (M1) kalkar. Her motor bir öncekinin çalışmasına bağlı olduğu için M3’ün termiği atarsa zincirleme M2 ve M1 de durur; malzeme yığılmaz.' },
        { fig: FIG_SEQT, caption: 'Zaman diyagramı: kalkışlar 5’er saniye arayla, duruş birlikte. Ayrı ayrı kalkış, üç motorun kalkış akımının üst üste binmesini de önler.' },
        { p: 'Sıra her zaman **akışın sonundan başına** doğrudur: malzeme nereye gidiyorsa orası önce hazır olmalı. Normal duruşta tersini istersen (besleme önce dursun, bantlar boşalsın) aynı zincire TOF bloklarıyla ters gecikme eklenir; acil duruşta ise hepsi birden durur.' },
        { h: '4. Bant ve sayaç' },
        { fig: FIG_CNT, caption: `Bant çalışırken sensörden geçen her ürün sayılır. ${BT.n} ürün dolunca sayaç çıkışı bandı durdurur ve “kutu dolu” lambasını yakar; operatör yeni kutuyu koyup sayacı sıfırlar.` },
        {
          example: {
            title: 'Bir kutu ne kadar sürede dolar?',
            q: `Bant hızı ${fmt(BT.v)} m/s, ürünler ${fmt(BT.gap * 100, 0)} cm arayla geliyor, ürün boyu ${fmt(BT.len * 100, 0)} cm. ${BT.n} ürünlük kutu kaç saniyede dolar, saatte kaç ürün geçer, normal giriş sayabilir mi?`,
            given: [`v = ${fmt(BT.v)} m/s`, `aralık = ${fmt(BT.gap, 2)} m`, `PV = ${BT.n}`],
            steps: [
              `Dolma süresi: ${BT.n} × ${fmt(BT.gap, 2)} / ${fmt(BT.v)} = **${fmt(BT_T, 0)} s**.`,
              `Saatlik ürün: ${fmt(BT.v)} / ${fmt(BT.gap, 2)} × 3600 = **${fmt(BT_H, 0)} ürün/saat**.`,
              `Sensörün 1 kaldığı süre: ${fmt(BT.len, 2)} / ${fmt(BT.v)} = ${fmt(BT_ON, 0)} ms. En az gereken ${TS_MIN} ms’nin çok üstünde.`,
            ],
            result: `Kutu ≈ ${fmt(BT_T, 0)} saniyede dolar; sıradan dijital giriş rahatça sayar, hızlı sayıcıya gerek yoktur.`,
          },
        },
        { box: 'tip', title: 'Sahada dene, masada değil bir kez daha dene', text: 'Programı önce simülasyonda, sonra **ana devre sigortaları indirilmişken** (motorlar enerjisiz) panoda dene: çıkış ışıkları doğru sırayla yanıyor mu, kilitleme çalışıyor mu, stop ve termik her durumda durduruyor mu? Ana devreyi ancak bundan sonra enerjile.' },
      ],
    },
    {
      id: 'surucu',
      title: 'Frekans konvertörü ve yumuşak yol vericinin otomasyona bağlanması',
      blocks: [
        { p: 'Sürücünün ne işe yaradığı ve güç bağlantısının temeli **Üç faz, motorlar ve kumanda** bölümünde. Burada PLC ile nasıl konuşturulduğu, hangi parametrelerin gireceği ve parazitin nasıl önleneceği var.' },
        { fig: FIG_VFD, caption: 'Tipik kumanda bağlantısı: PLC’den “çalış” ve “hata sil” dijital komutları, analog hız komutu; sürücüden “hazır/hata” rölesi ve motor akımı geri gelir. Güvenlik rölesi sürücünün STO (güvenli moment kapatma) girişini doğrudan keser; bu yol PLC’den geçmez.' },
        {
          table: {
            head: ['Parametre', 'Ne girilir?', 'Yanlışsa ne olur?'],
            rows: [
              ['Motor gücü, gerilimi, akımı, frekansı, devri, cos φ', 'motor etiketindeki değerler (yıldız/üçgen bağlantıya uygun satır)', 'motor zayıf çeker, ısınır; aşırı yük koruması çalışmaz'],
              ['Kontrol biçimi', 'fan-pompa: V/f (karesel); bant, vinç: vektör', 'düşük devirde moment yetmez'],
              ['Komut kaynağı', 'klemens, haberleşme ya da ön panel', '“çalış” komutu gider, sürücü dönmez'],
              ['Hız kaynağı ve tipi', 'analog giriş, **4–20 mA mi 0–10 V mu**', 'hız hep en düşükte ya da kaymış'],
              ['En düşük / en yüksek frekans', 'ör. pompa 25 / 50 Hz', 'motor soğumaz ya da makine aşırı hızlanır'],
              ['Hızlanma / yavaşlama rampası', 'fan-pompa 10–30 s, bant 3–10 s', 'kısa: aşırı akım ya da DC bara aşırı gerilim hatası'],
              ['Durdurma biçimi', 'rampayla ya da serbest', 'yük devrilir ya da geç durur'],
              ['Anahtarlama frekansı', 'fabrika değeri (2–4 kHz)', 'yüksek: sürücü ısınır, kaçak akım artar; düşük: motor öter'],
              ['Yeniden kalkma', 'genelde **kapalı**', 'elektrik gelince ya da hata silinince makine kendiliğinden kalkar'],
            ],
          },
        },
        {
          example: {
            title: 'PLC’nin 4–20 mA komutu motorda kaç devir?',
            q: `Sürücüde 4 mA = 0 Hz, 20 mA = ${VF.fmax} Hz ayarlı. PLC ${fmt(VF.i)} mA veriyor. Motor 4 kutuplu, etiket devri ${VF.nn} d/d. Çıkış frekansı ve yaklaşık mil devri ne olur? Rampa 0–50 Hz için ${VF_RAMP} s ise 20 Hz’den 50 Hz’e kaç saniyede çıkar?`,
            given: [`I = ${fmt(VF.i)} mA`, `n<sub>anma</sub> = ${VF.nn} d/d`, `rampa = ${VF_RAMP} s`],
            steps: [
              `f = (${fmt(VF.i)} − 4) / 16 × ${VF.fmax} = **${fmt(VF_F)} Hz**.`,
              `Senkron devir: ${VF.ns} × ${fmt(VF_F)} / 50 = ${fmt(VF_NS, 0)} d/d.`,
              `Aynı momentte kayma devri yaklaşık sabit kalır (${VF.ns} − ${VF.nn} = ${VF.ns - VF.nn} d/d): n ≈ **${fmt(VF_N, 0)} d/d**.`,
              `Rampa 0–50 Hz için tanımlıdır: 20 → 50 Hz için ${VF_RAMP} × (50 − 20) / 50 = **${fmt(VF_T, 0)} s**.`,
            ],
            result: `≈ ${fmt(VF_F)} Hz ve ≈ ${fmt(VF_N, 0)} d/d. Ekranda 40 Hz görünüyorsa önce analog giriş tipini (0–20 / 4–20 mA) kontrol et.`,
          },
        },
        { h: 'Ekranlı kablo, topraklama ve parazit (EMC)' },
        { fig: FIG_SHIELD, caption: 'Motor kablosunun ekranı pano girişinde ve motor klemens kutusunda çepeçevre (360°) kelepçeyle, boyası kazınmış metale basmalıdır. Ekranı burup vidaya bağlamak yüksek frekanslı akıma yol açmaz; kuyruk ne kadar uzunsa parazit o kadar büyür.' },
        { list: [
          '**Motor kablosu:** Ekranlı, simetrik; ekran **iki uçta** da bağlı. Üreticinin verdiği en uzun boyu geçme.',
          '**PE:** Sürücünün PE’sinden normal çalışmada da akım geçer ve çoğu sürücüde 3,5 mA’i aşar. Üreticiler bu durumda **en az 10 mm² bakır PE** ya da ayrı klemensten çekilen, aynı kesitte **ikinci bir PE** ister (IEC 61800-5-1). Kopuk PE’li sürücü gövdesi tehlikelidir.',
          '**Montaj sacı:** Sürücüyü boyalı değil galvanizli saca, sacla geniş yüzey teması olacak şekilde tak.',
          '**Mesafe:** Motor kablosu ile sinyal kablosu arasında en az 20–30 cm; uzun paralel gidişte daha fazla. Kesişme 90°.',
          '**Kontaktör bobinleri:** Aynı panodaki söndürücüsüz her bobin bir parazit kaynağıdır.',
          '**Kaçak akım koruması:** Tip ve duyarlılık seçimi için **Sigortalar, kaçak akım ve aşırı gerilim** bölümüne ve sürücü kılavuzuna bak.',
        ] },
        { box: 'warn', title: 'Sürücünün içi enerji kesilince de canlıdır', text: 'DC ara devre kondansatörleri 560 V civarında yüklü kalır. Etiketteki bekleme süresi (tipik 5–15 dakika) dolmadan kapağı açma; süre dolunca DC+ ve DC− uçlarını ölç, sonra çalış. “Ekran söndü” boşaldığını göstermez.' },
        { h: 'Yumuşak yol verici' },
        { p: 'Yumuşak yol verici PLC’ye daha basit bağlanır: bir “başlat” girişi, bir “tam gerilimde/bypass” çıkışı, bir “hata” çıkışı. Ayarları da azdır: **başlangıç gerilimi** (%30–50), **rampa süresi** (5–20 s), **akım sınırı** (3–4 × I<sub>n</sub>), yumuşak durdurma süresi. Yük kalkmıyorsa önce başlangıç gerilimini ve akım sınırını artır; rampayı uzatmak tek başına moment kazandırmaz, motoru ısıtır.' },
        { p: `Altı uçlu motorda yumuşak yol verici **üçgenin içine** de bağlanabilir. O zaman cihazdan hat akımı değil sargı akımı geçer: ${SS_IN} A’lik motorda ${SS_IN} / √3 = **${fmt(SS_ID, 0)} A**. Daha küçük cihaz yeter, ama altı damar kablo ve cihazın bu bağlantıya uygun olması gerekir. Yanlış uç sırası doğrudan kısa devredir; üreticinin şemasından ayrılma.` },
        { box: 'mistake', title: 'Çıkışa kondansatör ya da kontaktör koymak', text: 'Sürücünün ya da yumuşak yol vericinin çıkışına kompanzasyon kondansatörü bağlanmaz; yarı iletkenleri patlatır. Çalışırken çıkıştan kontaktörle ayırmak da sürücüyü hataya düşürür. Bakım için gereken yük ayırıcının yardımcı kontağını sürücünün “izin” girişine bağla: şalter açılmadan önce sürücü dursun.' },
      ],
    },
    {
      id: 'hmi-haberlesme',
      title: 'HMI ve haberleşme: RS485, Modbus, Ethernet',
      blocks: [
        { p: '**HMI** (operatör paneli) PLC’nin gözü ve düğmesidir: değerleri gösterir, ayar girdirir, alarm yazar. Ama panel bir bilgisayar ekranıdır; donabilir, kırılabilir, bağlantısı kopabilir. Bu yüzden başlat/durdur için fiziksel buton bulundurmak iyi uygulamadır, **acil stop ise hiçbir zaman ekranda olmaz**.' },
        { list: [
          'Alarm metni ne yapılacağını söylesin: “A17” değil, “**Pompa 2 termik attı: akımı ve ayarı kontrol et (F12)**”.',
          'Ayar değerlerine alt-üst sınır koy; yanlışlıkla “5” yerine “500” girilince makine zarar görmesin.',
          'Ayar ve bakım ekranlarını parolayla ayır; parolayı panonun kapağına yazma, işletme dosyasına koy.',
          'Haberleşme koptuğunda PLC’nin ne yapacağı tanımlı olsun: ya güvenli dursun ya son değerle belirli süre devam etsin.',
        ] },
        { h: 'RS485: iki telle onlarca cihaz' },
        { fig: FIG_BUS, caption: 'RS485 hattı cihazdan cihaza tek sıra gider. Ana cihaz sorar, adresi söylenen cihaz cevap verir. Hattın yalnız iki ucunda 120 Ω sonlandırma direnci bulunur.' },
        {
          table: {
            head: ['Konu', 'Kural', 'Uyulmazsa'],
            rows: [
              ['Kablo', 'ekranlı, bükümlü çift, 120 Ω karakteristik empedans', 'sürücü çalışınca hata artar'],
              ['Topoloji', 'tek hat; saplama en çok 1–2 m', 'bazı cihazlar rastgele kaybolur'],
              ['Sonlandırma', 'yalnız iki uçta 120 Ω', 'yansıma; ya da fazla dirençte sinyal zayıflar'],
              ['Uzunluk', 'düşük hızda ~1200 m’ye kadar; hız arttıkça kısalır', 'uzakta cevap yok'],
              ['Adres', 'her cihazda farklı (Modbus’ta 1–247)', 'iki cihaz aynı anda cevap verir, ikisi de okunmaz'],
              ['Hız, eşlik, dur biti', 'hattaki **herkeste aynı**', 'hiç haberleşme olmaz'],
              ['A/B uçları', 'üreticiler farklı adlandırabilir', 'ters bağlıysa cevap gelmez; iki teli değiştirip dene, zarar vermez'],
            ],
          },
        },
        { box: 'tip', title: 'Multimetreyle hızlı RS485 denetimi', text: 'Enerji kesikken A ile B arasını ölç: iki ucunda 120 Ω olan sağlam hatta yaklaşık **60 Ω** okursun. 120 Ω görüyorsan bir uçtaki direnç eksik ya da hat kopuk; 40 Ω ve altı görüyorsan aradaki bir cihazda fazladan direnç açık; 0’a yakınsa kısa devre var.' },
        { h: 'Modbus RTU' },
        { p: 'Modbus, RS485 üzerinde en yaygın ortak dildir: enerji ölçer, sürücü, sıcaklık denetleyicisi, reaktif güç rölesi çoğunlukla konuşur. Cihazın kılavuzunda bir **yazmaç (register) listesi** vardır: “L1 akımı, adres 13, çarpan 0,001” gibi.' },
        {
          table: {
            head: ['Fonksiyon kodu', 'İş', 'Sahada örnek'],
            rows: [
              ['01 / 02', 'bit oku (çıkış / giriş)', 'sürücü çalışıyor mu?'],
              ['03 / 04', '16 bitlik yazmaç oku', 'akım, gerilim, frekans, enerji'],
              ['05 / 15', 'bir / birden çok bit yaz', 'başlat komutu'],
              ['06 / 16', 'bir / birden çok yazmaç yaz', 'hız ayarı, PID ayar değeri'],
            ],
          },
        },
        {
          example: {
            title: 'Hat ne kadar hızlı okunur?',
            q: `Bir PLC, ${MB.baud} bit/s hızındaki hatta ${MB.n} enerji ölçerden ${MB.reg}’ar yazmaç okuyor. Cihazların cevap bekletmesi ${MB.wait} ms. Bir tur kaç saniye sürer?`,
            given: [`${MB.baud} bit/s`, '1 karakter = 11 bit', `soru ${MB.req} bayt`, `cevap 5 + 2 × ${MB.reg} = ${MB.res} bayt`],
            steps: [
              `Soru: ${MB.req} × 11 / ${MB.baud} = ${fmt(chT(MB.req, MB.baud))} ms; cevap: ${MB.res} × 11 / ${MB.baud} = ${fmt(chT(MB.res, MB.baud))} ms.`,
              `Telgraflar arasında 3,5 karakterlik iki sessizlik: 2 × ${fmt(chT(3.5, MB.baud))} = ${fmt(2 * chT(3.5, MB.baud))} ms.`,
              `Cihaz başına toplam ≈ ${fmt(MB_T, 0)} ms; ${MB.n} cihaz ≈ **${fmt(MB_ALL, 2)} s**.`,
              `Hız 19200 bit/s yapılırsa tur ≈ ${fmt(MB_ALL2, 2)} s olur.`,
            ],
            result: `Enerji izleme için ${fmt(MB_ALL, 2)} s fazlasıyla yeterlidir. Ama aynı hatta sürücüye “dur” komutu veriyorsan bu gecikmeyi hesaba kat: hızlı ve güvenlik gerektiren komut haberleşmeye bırakılmaz.`,
          },
        },
        { h: 'Endüstriyel Ethernet' },
        { p: 'Yeni PLC, HMI ve sürücüler Ethernet üzerinden konuşur (Modbus TCP ve üreticilerin gerçek zamanlı protokolleri). Kablolama kuralları **Zayıf akım tesisatı** bölümündeki gibidir; sanayide ekranlı kablo ve titreşimli yerde M12 soket tercih edilir. Her cihaza aynı ağda **farklı bir IP adresi** verilir ve bir listeye yazılır (ör. PLC 192.168.10.1, HMI .2, sürücüler .11, .12…). İki cihazın aynı adresi alması “bazen çalışıyor, bazen çalışmıyor” arızasının klasik nedenidir.' },
        { box: 'warn', title: 'Makine ağını internete açma', text: 'PLC’yi ofis ağına ya da modeme doğrudan bağlamak, makineyi dışarıdan kumanda edilebilir hâle getirir. Uzaktan bakım gerekiyorsa işletmenin bilgi işlem sorumlusuyla şifreli erişim kurulur, iş bitince kapatılır; fabrika çıkışı parolalar değiştirilir.' },
      ],
    },
    {
      id: 'otomasyon-panosu',
      title: 'Otomasyon panosu: düzen ve 24 V besleme hesabı',
      blocks: [
        { p: 'Otomasyon panosu, dağıtım panosundan farklı olarak **parazit yapan** (sürücü, kontaktör, trafo) ve **parazitten etkilenen** (PLC, analog kart, haberleşme) cihazları aynı kutuda barındırır. İyi düzen ikisini ayırır. Genel pano kuralları, uçlandırma ve tork için **Dağıtım panosu** bölümüne bak; makine panoları ayrıca makine güvenliği standardı TS EN 60204-1’e göre yapılır.' },
        { fig: FIG_PANEL, caption: 'Örnek yerleşim: solda güç tarafı, sağda elektronik tarafı. Güç ve sinyal kabloları ayrı kanallardan, ayrı klemens sıralarına gider. Sürücülerin üstünde ve altında üreticinin istediği hava boşluğu bırakılır; PLC sürücünün sıcak havasının üstüne konmaz.' },
        {
          table: {
            head: ['İletken (pano içi)', 'Yaygın renk (TS EN 60204-1 önerisi)', 'Tipik kesit'],
            rows: [
              ['AC ve DC güç devresi', 'siyah', 'akıma göre'],
              ['AC kumanda (230 V, 110 V)', 'kırmızı', '1 mm²'],
              ['DC kumanda (24 V)', 'mavi', '0,5–1 mm²'],
              ['Ana şalter kapalıyken de canlı kalan dış kaynaklı devre', 'turuncu', '1 mm²'],
              ['Nötr', 'açık mavi', 'akıma göre'],
              ['Koruma iletkeni', 'yeşil-sarı', 'akıma göre'],
            ],
          },
        },
        { box: 'note', text: 'Aynı panoda DC kumanda mavisi ile nötrün açık mavisi karışabilir. Bu yüzden nötrü ayrı barada topla, 24 V iletkenlerini numaralı yüksükle işaretle. Var olan bir panoda çalışırken renk değil **şema ve ölçüm** geçerlidir.' },
        { h: '24 V DC besleme nasıl hesaplanır?' },
        { steps: [
          'Bütün 24 V yükleri listele: kart, panel, sensör, bobin, valf, röle, lamba. Akımı etiketten al; yalnız güç yazıyorsa I = P / 24.',
          'Aynı anda çalışmayanlara eşzamanlılık katsayısı uygula (ör. valflerin %60’ı).',
          'Topla, **%25–30 yedek** ekle, bir üst standart güç kaynağını seç (2,5 – 5 – 10 – 20 – 40 A).',
          'Yükleri gruplara böl ve her grubu ayrı koru: PLC, sensörler, çıkışlar, panel ayrı ayrı.',
          'Uzak yüklere giden hatlarda gerilim düşümünü kontrol et: valf ve kontaktör bobini çoğunlukla **24 V − %10 = 21,6 V** altında güvenle çekmez.',
        ] },
        {
          table: {
            head: ['Yük', 'Adet', 'Birim akım', 'Eşzamanlılık', 'Toplam'],
            rows: [
              ...PS.map(([n, c, i, g], k) => [n, String(c), `${i} mA`, fmt(g, 2), `${fmt(PS_I[k], 2)} A`]),
              ['**Toplam**', '', '', '', `**${fmt(PS_SUM, 2)} A**`],
            ],
          },
        },
        {
          example: {
            title: '24 V güç kaynağı ve uzak valf adası',
            q: `Tablodaki makine için güç kaynağını seç (%${PS_RES} yedek). Valflerin bir kısmı ${DD.L} m uzakta ve ${DD.I} A çekiyor; bu hatta hangi kesit gerekir?`,
            given: [`toplam yük ${fmt(PS_SUM, 2)} A`, `yedek %${PS_RES}`, `L = ${DD.L} m`, `I = ${DD.I} A`, 'en az 21,6 V'],
            steps: [
              `Gereken akım: ${fmt(PS_SUM, 2)} × 1,${PS_RES} = **${fmt(PS_NEED, 2)} A** → standart kaynak: **${PS_SEL} A (${PS_SEL * 24} W)**.`,
              `Kaynağın 230 V tarafı (verim 0,9): ${PS_SEL * 24} / (0,9 × 230) ≈ ${fmt(PS_AC, 2)} A.`,
              ...DD.S.map((s, i) => `${fmt(s, 2)} mm²: ΔU = 2 × ${DD.L} × ${DD.I} / (${KCU} × ${fmt(s, 2)}) = ${fmt(DD_U[i], 2)} V → valfe ${fmt(24 - DD_U[i], 1)} V kalır${24 - DD_U[i] >= 21.6 ? ', **uygun**' : ', yetersiz'}.`),
            ],
            result: `${PS_SEL} A kaynak ve valf hattı için en az ${fmt(DD.S.find((s, i) => 24 - DD_U[i] >= 21.6), 1)} mm². 24 V’ta 2 V’luk düşüm büyüktür; 230 V’tan gelen “ince kablo yeter” alışkanlığı burada çalışmaz.`,
          },
        },
        {
          calc: {
            title: '24 V güç kaynağı ve hat gerilim düşümü',
            inputs: [
              { k: 'i', label: 'Toplam yük', v: 3.9, unit: 'A' },
              { k: 'r', label: 'Yedek', v: 30, unit: '%' },
              { k: 'l', label: 'Hat boyu (tek yön)', v: 45, unit: 'm' },
              { k: 'il', label: 'Hattın akımı', v: 2, unit: 'A' },
              { k: 's', label: 'Kesit', v: 1.5, options: [[0.5, '0,5 mm²'], [0.75, '0,75 mm²'], [1, '1 mm²'], [1.5, '1,5 mm²'], [2.5, '2,5 mm²'], [4, '4 mm²']] },
            ],
            out: ({ i, r, l, il, s }) => {
              if (!(i > 0) || !(r >= 0) || !(l >= 0) || !(il >= 0) || !(s > 0)) return 'Akım sıfırdan büyük, diğerleri sıfır ya da büyük olmalı.';
              const need = i * (1 + r / 100);
              const sel = psPick(need);
              const du = dU24(l, il, s);
              const u = 24 - du;
              return `Gereken ${fmt(need, 2)} A → ${sel ? `**${sel} A (${sel * 24} W)** kaynak` : '40 A’i aşıyor; yükü iki kaynağa böl'}.\nHatta ΔU = ${fmt(du, 2)} V, hat sonunda **${fmt(Math.max(0, u), 1)} V** ${u >= 21.6 ? '(21,6 V sınırının üstünde, uygun)' : '(21,6 V’un altında: kesiti büyüt ya da kaynağı yüke yaklaştır)'}.`;
            },
          },
        },
        { h: '24 V devresini korumak ve topraklamak' },
        { p: `Anahtarlamalı güç kaynağı kısa devrede akımını sınırlar. Uzak ve ince bir hatta akımı zaten kablo da sınırlar: ${DD.L} m, ${fmt(DD.S[0], 2)} mm² hattın ucundaki kısa devrede en çok 24 / ${fmt((2 * DD.L) / (KCU * DD.S[0]), 2)} Ω ≈ **${fmt(DD_ISC, 0)} A** akar. Bu akım C karakterli küçük bir otomatın mıknatıslı açmasına yetmez; kablo ısınır, gerilim çöker, PLC yeniden başlar. Bu yüzden 24 V tarafında **elektronik sigorta** (kanal başına ayarlı) ya da hesabı yapılmış küçük değerli Z/B karakterli otomat kullanılır.` },
        { p: '24 V’un **0 V ucu panoda tek noktadan PE’ye bağlanır** (PELV). Böylece +24 V’un gövdeye değmesi kısa devre olur ve sigorta açar; bağlı değilse ilk kaçak fark edilmez, ikincisi bir bobini kendiliğinden çektirebilir. 0 V–PE köprüsünü sökülebilir bir klemensten yap ki kaçak ararken açabilesin.' },
        { checklist: { id: 'otomasyon-pano-enerji', title: 'Panoya ilk enerjiyi vermeden önce', items: [
          'Bütün klemensler torkla sıkıldı, çekme denemesi yapıldı',
          'Şema ile kablo numaraları karşılaştırıldı, değişiklikler kırmızıyla işlendi',
          'PE sürekliliği ölçüldü: kapak, montaj sacı, sürücü, motor',
          'Yalıtım ölçümü elektronik kartlar ve sürücüler ayrılmışken yapıldı',
          '24 V ile 230 V arasında, +24 V ile 0 V arasında kısa devre yok',
          '0 V–PE köprüsü tek noktada takılı',
          'Çıkış ve motor sigortaları indirilmiş (kesik) durumda',
          'PLC programının ve sürücü parametrelerinin yedeği alındı',
        ] } },
      ],
    },
    {
      id: 'guvenlik-rolesi',
      title: 'Acil stop ve güvenlik rölesi',
      blocks: [
        { p: '**Acil stop, kapı kilidi ve ışık perdesi sıradan PLC’ye bırakılmaz.** Sebebi basit: PLC çıkışı “1”de takılabilir, program kilitlenebilir, röle kontağı yapışabilir, bir programcı satırı yanlışlıkla silebilir. İnsanı koruyan devre bu arızaların **hiçbirinde** tehlikeli harekete izin vermemelidir. Bunun için güvenlik rölesi ya da sertifikalı güvenlik PLC’si kullanılır.' },
        { fig: FIG_SAFE, caption: 'İki kanallı acil stop: mantar buton iki ayrı NC kontağı birlikte açar. Güvenlik rölesi iki kanalı karşılaştırır. Çıkışları iki kontaktörü çektirir; motorun yolu bu iki kontaktörden seri geçer. K1 ve K2’nin NC kontakları sıfırlama yolundadır: biri yapışırsa röle yeniden kurulmaz.' },
        { h: 'Bu devre hangi arızalara karşı korur?' },
        {
          table: {
            head: ['Arıza', 'Tek kontaklı basit devrede', 'Güvenlik röleli iki kanallı devrede'],
            rows: [
              ['Buton kontağı yapışır', 'makine durmaz', 'diğer kanal durdurur, röle uyumsuzluğu görür'],
              ['Kablo ezilir, iki tel birleşir', 'buton işlevsiz kalır, kimse fark etmez', 'kanallar arası kısa devre algılanır (rölenin bu işlevi varsa)'],
              ['K1 ana kontağı kaynar', 'motor dönmeye devam eder', 'K2 akımı keser; geri besleme yeniden kurmayı engeller'],
              ['Buton çevrilip bırakılır', 'makine kendiliğinden kalkabilir', 'ayrıca **elle sıfırlama** ve sonra start gerekir'],
              ['24 V kesilir', 'kontaktör bırakır', 'kontaktörler bırakır, kendiliğinden kurulmaz'],
            ],
          },
        },
        { h: 'Durdurma kategorileri (TS EN 60204-1)' },
        {
          table: {
            head: ['Kategori', 'Nasıl durur?', 'Örnek', 'Acil stopta'],
            rows: [
              ['0', 'enerji hemen kesilir, makine serbest durur', 'küçük motor, valf', 'kullanılır'],
              ['1', 'önce frenlenerek durdurulur, **sonra** enerji kesilir', 'sürücülü büyük ataletli yük; rampayla dur, gecikmeli STO', 'kullanılır'],
              ['2', 'durdurulur ama enerji kalır', 'normal çalışma duruşu', '**kullanılmaz**'],
            ],
          },
        },
        { list: [
          '**Zorlamalı (yönlendirilmiş) kontak:** Geri besleme için kontaktörün “ayna kontak” özelliği olan yardımcı NC’si kullanılır; ana kontak kaynarsa bu NC kapanamaz.',
          '**Risk değerlendirmesi:** Kaç kanal, hangi performans seviyesi (PL, TS EN ISO 13849-1) gerektiği makinenin risk analizinden çıkar. Bunu makine üreticisi ya da yetkili mühendis belirler; sen projedekini uygularsın.',
          '**PLC’ye yalnız bilgi:** Güvenlik rölesinin yardımcı kontağı PLC’ye “acil stopa basıldı” bilgisini verir; ekranda yazar, program sıfırlanır. Durdurmayı PLC yapmaz.',
          '**Seri acil stoplar:** Birkaç buton seri bağlanabilir, ama hangisinin basılı olduğunu göstermek için her butonun ayrı bir yardımcı kontağını PLC’ye bağla.',
          '**Zamanlı sınama:** Acil stop, kapı anahtarı ve ışık perdesi en az üreticinin verdiği aralıkla denenir ve kaydedilir.',
        ] },
        { box: 'warn', title: 'Güvenlik devresini köprüleme', text: 'Kapı anahtarına mıknatıs yapıştırmak, güvenlik rölesinin girişine köprü atmak ya da “üretim aksıyor” diye ışık perdesini iptal etmek ölümle ve ağır yaralanmayla sonuçlanan kazaların bilinen nedenidir. Böyle bir köprü bulursan makineyi çalıştırma, sorumluya **yazılı** bildir. Bakım için gereken yavaş çalışma, anahtarlı seçici ve basılı-tut butonuyla, üreticinin tasarladığı biçimde yapılır.' },
        { checklist: { id: 'otomasyon-guvenlik-sinama', title: 'Acil stop ve kapı sınaması', items: [
          'Makine boşta, çevrede kimse yok, kilitleme-etiketleme hazır',
          'Her acil stop butonuna tek tek, makine çalışırken basıldı; hareket durdu',
          'Buton bırakıldığında makine kendiliğinden kalkmadı',
          'Sıfırlama butonu tek başına makineyi çalıştırmadı, yalnız izin verdi',
          'Kapı açılınca hareket durdu, kapı kapanınca kendiliğinden başlamadı',
          'Bir kanal klemensten ayrıldığında röle açtı ve yeniden kurulmadı',
          'Duruş süresi ölçüldü ve önceki kayıtla karşılaştırıldı',
          'Sonuç, tarih ve imza makine defterine yazıldı',
        ] } },
      ],
    },
    {
      id: 'devreye-alma',
      title: 'Devreye alma ve arıza bulma',
      blocks: [
        { p: 'Otomasyon panosunda devreye almanın altın kuralı: **önce kablo, sonra program, en son hareket**. Kabloyu programla aynı anda denersen, dönmeyen motorda suçun kimde olduğunu bulamazsın.' },
        { steps: [
          '**Gerilimsiz:** Gözle kontrol, tork, süreklilik, yalıtım (elektronik kartlar ayrıyken).',
          '**Yalnız 24 V:** Çıkış ve motor sigortaları indirilmişken yalnız kumanda beslemesini ver. 24 V’u ve kutupları ölç, PLC’nin RUN ışığına bak.',
          '**Giriş testi:** Biri sahada her butona basar, her sensörün önüne metal tutar; sen giriş ışığını ve programdaki adı karşılaştırırsın. Listeyi tek tek işaretle.',
          '**Çıkış testi:** Motor ana sigortaları **indirilmişken**, programın test kipinden her çıkışı tek tek ver; doğru röle ve kontaktör çekiyor mu?',
          '**Güvenlik testi:** Acil stop ve kapılar. Bu testten geçmeyen makineye hareket verilmez.',
          '**Yönler:** Her motoru kısa süre çalıştırıp dönüş yönünü kontrol et; sürücüde otomatik motor tanımasını (gerekiyorsa mil boşta) yap.',
          '**Boşta, sonra yükte:** Akımları ölç, etiketle karşılaştır; rampaları ve zamanlayıcıları gerçek yükle ayarla.',
          '**Belge:** Son program, parametre yedeği, işlenmiş şema ve G/Ç listesi işletmeye teslim edilir.',
        ] },
        { h: 'Arıza bulma yolu: ışıkları takip et' },
        { p: 'PLC’li sistemde arıza araması zinciri ortadan ikiye bölmektir. Önce **giriş ışığı**: sensör görüyor mu, sinyal karta geliyor mu? Sonra **program**: çıkışın koşulları doğru mu? Sonra **çıkış ışığı**, sonra röle, kontaktör ve yük. Programı değiştirmeye en son sıra gelir; dün çalışan program bugün kendiliğinden bozulmaz, ama klemens gevşer, sensör kirlenir.' },
        {
          table: {
            head: ['Gördüğün', 'Anlamı', 'İlk bakılacak yer'],
            rows: [
              ['Sensör ışığı yanıyor, giriş ışığı yanmıyor', 'sinyal karta ulaşmıyor', 'siyah tel, klemens, grubun ortak ucu (M)'],
              ['Hiçbir giriş ışığı yanmıyor', '24 V sensör beslemesi yok', '24 V kaynak, elektronik sigorta kanalı'],
              ['Giriş ışığı soluk ya da titrek', 'belirsiz gerilim', '2 telli sensör kaçağı, gevşek klemens, gerilim düşümü'],
              ['Giriş var, çıkış ışığı yok', 'programda bir koşul eksik', 'canlı izleme: hangi kontakta akış kesiliyor?'],
              ['Çıkış ışığı var, röle çekmiyor', 'çıkış beslemesi yok ya da bobin arızalı', 'L+ gerilimi, çıkış sigortası, bobin uçlarında ölçüm'],
              ['Röle çekiyor, motor dönmüyor', 'arıza ana devrede', 'kontaktör, sigorta, termik, sürücü hatası'],
              ['PLC ara ara yeniden başlıyor', '24 V çöküyor', 'bobin çekerken 24 V’u ölç; kısa devre, küçük kaynak'],
              ['ERROR ışığı', 'kart ya da program hatası', 'tanı kaydını oku, kodu ve saati yaz; silmeden önce fotoğrafla'],
            ],
          },
        },
        {
          example: {
            title: 'Vaka: “Bant bazen kendiliğinden duruyor”',
            q: 'Paketleme bandı günde birkaç kez duruyor, yeniden start’a basınca çalışıyor. Alarm yok. Mühürlemeli bir program ve NC bağlı stop var. Nereden başlarsın?',
            given: ['sebep bilinmiyor', 'alarm yazılmamış', 'start’a basınca düzeliyor'],
            steps: [
              'Mühürleme bırakıyorsa zincirdeki bir koşul **kısa süreliğine 0** oluyor demektir: `DurNC`, `TermikNC`, kapı ya da 24 V. Programı değiştirme, önce **hangisi** olduğunu yakala.',
              'Her koşulun düşen kenarında (F_TRIG) ayrı bir bit kur ve HMI’ye yaz: “son duruş nedeni”. Bu, birkaç satırlık bir tuzaktır.',
              'Ertesi gün kayıt `DurNC` diyor; kimse stop’a basmamış. Stop butonunun kablosu titreşen gövdeden geçiyor.',
              'Enerjiyi kes, klemens kutusunu aç: 11 numaralı uçta yüksüksüz, yarısı kopmuş tel. Yüksükle, sık, kabloyu gövdeye sabitle.',
              '“Son duruş nedeni” kaydını programda **bırak**; bir sonraki arıza on dakikada bulunur.',
            ],
            result: 'Arıza programda değil, klemensteydi. NC bağlantı işini yaptı: kopan tel makineyi durdurdu, çalışır bırakmadı.',
          },
        },
        { box: 'warn', title: 'Çıkışı zorlamak (force) tehlikelidir', text: 'Canlı programda bir girişi ya da çıkışı zorla 1 yapmak kilitlemeleri atlar; biri makinenin içindeyken motor kalkabilir. Zorlamayı yalnız yetkili kişi, makine boş ve ana devrenin enerjisi kesikken, kısa süre kullanır; iş bitince **bütün zorlamaları kaldırır** ve kayda yazar.' },
        { box: 'life', text: 'Bir işletmenin en ucuz sigortası, panonun cebindeki güncel şema ile iki ayrı yerde duran program yedeğidir. PLC’si yanan bir makineyi, yedek varsa öğleden sonra çalıştırırsın; yoksa yazılımı baştan yazdırmak haftalar sürer. Teslimde yedeği imza karşılığı ver.' },
        { checklist: { id: 'otomasyon-teslim', title: 'Teslim etmeden önce', items: [
          'Bütün girişler ve çıkışlar listeden tek tek işaretlendi',
          'Güvenlik sınaması yapıldı ve imzalandı',
          'Motor akımları ölçüldü, termik ve sürücü ayarları etikete göre',
          'Elektrik kesilip gelince hiçbir motor kendiliğinden kalkmadı',
          'Programda zorlanmış (force) giriş-çıkış kalmadı',
          'Program, HMI ve sürücü parametre yedekleri teslim edildi',
          'Şema ve G/Ç listesi sahadaki son hâle göre güncellendi',
          'Operatöre alarmlar ve sıfırlama gösterildi',
        ] } },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'PLC’de mantık telden programa taşınır; ana devre, koruma ve topraklama aynı kalır.',
          `PLC girişe her taramada bir kez bakar; darbe en az filtre + bir tarama sürmelidir (örnekte ${TS_MIN} ms).`,
          'PNP sensör +24 V verir, giriş ortağı 0 V’ta; NPN sensör 0 V’a çeker, ortak +24 V’ta. Kahverengi +, mavi −, siyah sinyal.',
          'Stop ve termik NC bağlanır, girişleri dururken 1’dir; ladder’da NO sembolüyle yazılır.',
          '4–20 mA’de 0 mA tel kopuğudur; değer = alt + (I − 4) / 16 × (üst − alt).',
          'TON çekmede, TOF bırakmada geciktirir, TP sabit darbe verir; her çıkış programda bir kez yazılır.',
          'İleri-geri ve yıldız-üçgende yazılım kilidi, panodaki elektriksel ve mekanik kilidin yerine geçmez.',
          'Sürücüde motor etiketi, analog tip ve rampa; ekran iki uçta 360°, PE en az 10 mm² ya da çift.',
          'RS485: tek hat, iki uçta 120 Ω, farklı adres, aynı hız; sağlam hatta A-B arası ~60 Ω.',
          '24 V kaynak: yük + %25–30 yedek; uzak hatta 21,6 V’un altına düşme.',
          'Acil stop güvenlik rölesiyle iki kanallı yapılır; PLC yalnız bilgi alır. Kategori 2 acil stop olmaz.',
        ] },
        { check: [
          { q: 'NC stop butonu PLC girişine bağlı. Dururken giriş ışığı yanar mı, ladder’da hangi sembolü kullanırsın?', a: 'Yanar (giriş 1). NO sembolü kullanılır; çünkü “giriş 1 ise izin ver” demek istiyorsun.' },
          { q: 'PNP sensör algılıyor, kendi ışığı yanıyor ama PLC girişi yanmıyor. İlk iki şüphelin?', a: 'Siyah telin klemensi ve giriş grubunun ortak ucunun (M) 0 V’a bağlı olup olmadığı.' },
          { q: '0–16 bar, 4–20 mA vericiden 10 mA geliyor. Basınç kaç bar?', a: `(10 − 4) / 16 × 16 = ${fmt(((10 - 4) / 16) * 16, 0)} bar.` },
          { q: 'Neden analog ölçümde 0–10 V yerine çoğunlukla 4–20 mA seçilir?', a: 'Uzun hatta tel direnci değeri bozmaz ve tel kopunca 0 mA okunduğu için arıza hemen anlaşılır.' },
          { q: 'Motor durduktan sonra soğutma fanı 2 dakika daha dönsün isteniyor. Hangi zamanlayıcı?', a: 'TOF; girişi motor çıkışı, PT = 2 dakika.' },
          { q: 'Bir çıkış iki basamakta bobin olarak yazılmış. Ne olur?', a: 'Taramada son yazılan basamağın sonucu geçerli olur; ilk basamak doğru olsa da çıkış yanmayabilir. Koşullar tek basamakta paralel kola alınır.' },
          { q: 'RS485 hattında A-B arası 120 Ω okudun (enerji kesik). Yorumun?', a: 'Sonlandırmalardan yalnız biri görülüyor: ya uçlardan birinde direnç yok ya da hat bir yerde kopuk.' },
          { q: 'Acil stop butonunu doğrudan PLC girişine bağlayıp programda motoru durdurmak neden yeterli değil?', a: 'PLC, çıkış rölesi ya da kontaktör arızasında durdurma gerçekleşmez ve arıza fark edilmez. Güvenlik rölesiyle iki kanallı, geri beslemeli devre gerekir.' },
          { q: 'Sürücünün PE bağlantısı için neden özel kural var?', a: 'Filtre ve kablo kapasitesinden sürekli toprak kaçak akımı geçer, çoğu kez 3,5 mA’i aşar. PE koparsa gövde tehlikeli olur; bu yüzden en az 10 mm² bakır ya da ikinci bir PE istenir.' },
        ] },
      ],
    },
  ],
  quiz: [
    Q('PLC girişine NC stop butonu bağlandı. Makine dururken, butona basılmıyorken giriş ışığı nasıldır?', 1, 'Sürekli yanar', ['Sönüktür, butona basınca yanar', 'Motor çalışınca yanar', 'Her taramada bir yanıp söner'], 'NC kontak dururken kapalıdır, girişe 24 V gelir. Basınca ya da tel kopunca söner ve makine durur. “Sönük” diyen, NO buton gibi düşünmüştür.'),
    Q('Üç telli PNP sensörün siyah teli algılama anında ne verir?', 2, '+24 V', ['0 V', '230 V AC', '4–20 mA'], 'PNP artıyı anahtarlar, giriş kartının ortak ucu 0 V’a bağlanır. 0 V veren NPN’dir.'),
    Q('Bir girişte multimetreyle 9 V DC ölçtün. Kart Tip 1 (0: ≤ 5 V, 1: ≥ 15 V). Ne anlarsın?', 3, 'Belirsiz bölge; kaçak ya da kötü temas aranır', ['Giriş 1 sayılır; ölçüm normaldir, devam edilir', 'Giriş 0 sayılır; sensör bir şey görmüyordur', 'Giriş kartı yanmıştır, kart hemen değiştirilir'], '5–15 V arası tanımsızdır; PLC değişken okuyabilir. Kart değiştirmeden önce sensör kaçağı, klemens ve gerilim düşümü kontrol edilir.'),
    Q(`Bant hızı 0,4 m/s, sensörün gördüğü parça 8 mm. Giriş filtresi 3 ms, tarama 12 ms. Parça güvenle görülür mü?`, 0, `Evet: ${fmt(8 / 0.4, 0)} ms, gereken 15 ms’den uzun`, [`Hayır: ${fmt(8 / 0.4, 0)} ms, gereken 27 ms’den kısa`, 'Hayır: 3,2 ms, gereken 15 ms’den kısa', 'Evet: tarama süresi sayımı etkilemez'], `Süre = 8 mm / 0,4 m/s = 20 ms; gereken 3 + 12 = 15 ms. 3,2 ms, bölmek yerine çarpmaktan gelir. Tarama süresi her zaman önemlidir.`),
    Q('0–6 bar, 4–20 mA vericiden 12 mA okunuyor. Basınç kaç bar?', 1, `${fmt(((12 - 4) / 16) * 6)} bar`, [`${fmt((12 / 20) * 6)} bar`, `${fmt(((12 - 4) / 20) * 6)} bar`, `${fmt((12 / 16) * 6)} bar`], '(12 − 4) / 16 × 6 = 3 bar. 3,6 sonucu 4 mA’lik başlangıcı unutmaktan, 2,4 sonucu 16 yerine 20’ye bölmekten gelir.'),
    Q('4–20 mA döngüsünde 0 mA okuyorsun. En olası anlamı nedir?', 2, 'Tel kopuk ya da döngü beslemesi yok', ['Ölçülen büyüklük tam alt sınırda, yani sıfır', 'Verici ölçüm aralığının üst sınırına dayandı', 'Kart yanlışlıkla 0–10 V’a ayarlanmış'], 'En düşük değer 4 mA’dir; 0 mA döngünün açık olduğunu gösterir. 4–20 mA’in üstünlüğü de budur.'),
    Q('Ladder’da iki kontağı paralel bağlamak hangi mantığa karşılık gelir?', 0, 'VEYA: biri doğruysa yeter', ['VE: ikisi de doğru olmalı', 'DEĞİL: ikisi de yanlış olmalı', 'Kenar: yalnız değişim anında'], 'Paralel kol VEYA, seri kontak VE demektir. Mühürlemede start ile çıkış kontağı bu yüzden paraleldir.'),
    Q('Motor durduktan sonra yağlama pompası 90 s daha çalışsın isteniyor. Hangi blok?', 3, 'TOF, PT = T#90s', ['TON, PT = T#90s', 'TP, PT = T#90s', 'CTU, PV = 90'], 'TOF bırakmada geciktirir. TON kalkışı geciktirir; TP motor kaç saat çalışırsa çalışsın 90 s’de keser; CTU süre değil olay sayar.'),
    Q('İleri-geri programında NC kontaklarla yazılım kilidi yaptın. Panodaki elektriksel ve mekanik kilit için doğru olan hangisi?', 1, 'İkisi de kalmalı; yazılım yapışan kontağı göremez', ['Sökülebilir; yazılım kontaktörden daha hızlı davranır', 'Yalnız mekanik kilit sökülür, elektriksel kilit kalır', 'Yalnız 5,5 kW’tan büyük motorlarda gereklidir'], 'Kontağı kaynamış kontaktör programa göre bırakmıştır ama iletir. Kısa devreyi önleyen donanım kilididir.'),
    Q('Üç bantlı hatta malzeme M1 → M2 → M3 yönünde akıyor. Doğru kalkış sırası?', 2, 'M3, M2, M1', ['M1, M2, M3', 'M2, M1, M3', 'Üçü aynı anda'], 'Önce boşaltma tarafı çalışır ki gelen malzeme yığılmasın. Aynı anda kalkış ayrıca kalkış akımlarını üst üste bindirir.'),
    Q('24 V DC valf bobinine paralel bağlanan diyotun katodu (çizgili ucu) nereye bağlanır?', 0, '+24 V tarafına', ['0 V tarafına', 'PE klemensine', 'Fark etmez'], 'Diyot normal çalışmada ters kutuplu durmalı, bobin kesilince akıma yol vermelidir. Ters takılırsa çıkışı kısa devre eder.'),
    Q('24 V yüklerin toplamı 7,2 A. %30 yedekle hangi standart kaynağı seçersin?', 3, `${psPick(7.2 * 1.3)} A`, ['5 A', '7,5 A', '20 A'], `7,2 × 1,3 = ${fmt(7.2 * 1.3, 2)} A → bir üst standart ${psPick(7.2 * 1.3)} A. 7,5 A yedeği yok sayar, 20 A gereksiz büyüktür.`),
    Q('24 V’luk valf hattı 60 m, 1,5 mm² bakır, 1,5 A. Hat sonunda kaç volt kalır?', 1, `${fmt(24 - dU24(60, 1.5, 1.5))} V`, [`${fmt(24 - dU24(60, 1.5, 1.5) / 2)} V`, `${fmt(24 - dU24(60, 1.5, 1.5) * SQ3)} V`, `${fmt(24 - dU24(60, 1.5, 1.5) / 10)} V`], `ΔU = 2 × 60 × 1,5 / (56 × 1,5) = ${fmt(dU24(60, 1.5, 1.5), 2)} V. DC’de akım gider ve döner; tek yön alan yarısını bulur. √3 burada kullanılmaz.`),
    Q('Sürücünün motor kablosunda ekran nasıl bağlanır?', 2, 'İki uçta, çepeçevre metal kelepçeyle', ['Yalnız motorda, burulmuş kuyrukla PE vidasına', 'Yalnız panoda, en yakın nötr barasına', 'Hiç bağlanmaz, iki ucu da bantlanır'], 'Yüksek frekanslı akım ancak geniş yüzeyli temasla döner. Kuyruk ince bir tel gibi davranır; ekran nötre hiç bağlanmaz.'),
    Q('RS485 hattında enerji kesikken A-B arası 60 Ω okudun. Bu ne demektir?', 0, 'İki uçtaki 120 Ω dirençler yerinde', ['Hat kısa devre', 'Bir uçtaki direnç eksik', 'Bir cihazın adresi yanlış'], '120 Ω ile 120 Ω paralel 60 Ω eder; hat sağlam. Eksik dirençte 120 Ω, kısa devrede 0’a yakın okunur. Adres hatası dirençle görülmez.'),
    Q('Güvenlik rölesinin sıfırlama yolundaki K1 ve K2 NC kontakları ne işe yarar?', 3, 'Yapışan kontaktörü yakalar, yeniden kurmayı engeller', ['Acil stop butonuna basınca rölenin tepkisini hızlandırır', 'Motor kalkarken çekilen akımı iki kontaktöre paylaştırır', 'PLC’ye motorun döndüğünü bildirip ekrana yazdırır'], 'Geri besleme (EDM) budur: ana kontak kaynarsa NC kapanamaz, röle kurulmaz. Diğerleri bu kontakların işi değildir.'),
    Q('Çıkış ışığı yanıyor, arayüz rölesi çekmiyor. İlk ölçüm nerede yapılır?', 1, 'Röle bobininin A1-A2 uçlarında', ['PLC programının ilk basamağında', 'Motorun klemens kutusunda', 'Sensörün siyah telinde'], 'Program işini yapmış, ışık yanıyor. Bobinde 24 V varsa röle, yoksa çıkış beslemesi ya da tel arızalıdır.'),
  ],
};
