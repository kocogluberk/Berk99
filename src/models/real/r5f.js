// r5f 3B modelleri (gerçek ölçülü): DIN ray pano elemanları (MCB, RCD, kontaktör, termik röle, zaman rölesi),
// KSD301 termostat, sıva altı dimmer, E27 ampul + duy, NE-2 neon, SIL reed röle, mandallı röle, 4 kanallı röle kartı,
// acil stop kutusu, şamandıra anahtarı, XT60 ve JST-XH konnektör çiftleri.
// Ölçüler üretici çizimlerinden (mm); terminal konumları parça tanımlarından (localTerminals), kablo/bacak uçları
// terminalde y = 0'da biter. DIN modüller sırtüstü yatırılmış 35 mm top-hat ray parçasının üstünde durur:
// genişlik x (17,5 mm/modül), yükseklik z (85 mm), derinlik y (ray üstünden ön yüze ~70 mm).
import * as THREE from 'three';
import { mm, M, pbr, at, rbox, cylY, cylZ, cylX, lathe, latheX, wirePath, printText, pcb, silkText, silkRect, silkPad, headerDown, screwTerminal } from './kit.js';
import { addGlow } from '../common.js';
import { surfStd } from './surface.js';
import { localTerminals } from '../../parts/index.js';
import { dimAlpha } from '../../parts/r5f.js';

const T = (c) => localTerminals(c).map((p) => [p.x, p.z]);
const PI = Math.PI;
const ease = (cur, tgt, dt, k = 14) => cur + (tgt - cur) * Math.min(1, (dt || 0.016) * k);

/** Küçük kanvaslı baskı (yatay, üstten okunur) */
function ptext(lines, w, d, opts = {}) {
  const maxMm = Math.max(w, d) * 5.08;
  return printText(lines, w, d, { px: Math.min(96, 640 / maxMm), ...opts });
}

// ---------------------------------------------------------------- malzemeler (paylaşılan, önbellekli)

const WIRE = { brown: 0x6b3e1f, blue: 0x1f5fbf, black: 0x18191b, gray: 0x8e9196, red: 0xc42222, white: 0xe9e9e4, yellow: 0xe3b81f, gy: 0x3b8f2e };
const wireMat = (k) => pbr(WIRE[k] ?? k, { rough: 0.45, surf: 'pvc' });
const DIN_WHITE = 0xeeeeea; // RAL 9003 benzeri
const DIN_GRAY = 0xd8dad6; // RAL 7035
const LEVER = 0x2c2e33;

/** Yalıtılmış tel + kalaylı yüksük ucu: from [x, y, z] (klemens girişi) → terminal [tx, tz] (y = 0) */
function stub(g, from, to, col, { r = mm(1.3), out = [0, 0, 1], tin = mm(3) } = {}) {
  const [x, y, z] = from;
  const [tx, tz] = to;
  const o = mm(4);
  const pts = [[x, y, z], [x + out[0] * o, y + out[1] * o, z + out[2] * o], [(x + tx) / 2 + out[0] * o, y * 0.55, (z + tz) / 2 + out[2] * o * 0.6], [tx, tin + mm(2.5), tz], [tx, tin, tz]];
  g.add(wirePath(pts, r, wireMat(col), 8));
  g.add(at(cylY(r * 0.55, r * 0.55, tin, M.tin(), 10), tx, tin / 2, tz));
}

/** 35 mm top-hat DIN ray parçası (EN 60715, 7,5 mm): x boyunca, z'de ±17,5 mm, y 0 … 7,5 mm */
function dinRail(g, len) {
  const m = pbr(0xbcc2c6, { metal: 1, rough: 0.48, surf: 'zinc' });
  const t = mm(1);
  g.add(at(rbox(len, t, mm(27), m, 0), 0, t / 2, 0));
  for (const s of [-1, 1]) {
    g.add(at(rbox(len, mm(7.5), t, m, 0), 0, mm(3.75), s * mm(13.5)));
    g.add(at(rbox(len, t, mm(5), m, 0), 0, mm(7), s * mm(15.5)));
  }
  // uzun montaj delikleri (25 × 5,2 mm)
  const hole = pbr(0x202124, { rough: 0.9 });
  g.add(at(rbox(Math.min(mm(25), len * 0.6), mm(0.2), mm(5.2), hole, 0), 0, t + mm(0.05), 0));
}
const RAIL = mm(7.5);

/** Pozidriv klemens vidası (Ø5,8 mm), üstten bakan */
function screwHead(g, x, y, z, r = mm(2.9)) {
  g.add(at(cylY(r, r, mm(1.2), M.nickel(), 18), x, y + mm(0.6), z));
  const slot = pbr(0x2e3034, { metal: 1, rough: 0.5 });
  g.add(at(rbox(r * 1.5, mm(0.4), mm(0.7), slot, 0), x, y + mm(1.25), z));
  g.add(at(rbox(mm(0.7), mm(0.4), r * 1.5, slot, 0), x, y + mm(1.25), z));
}

/**
 * Modüler cihaz gövdesi: arka blok (tam yükseklik H, derinlik sh) + ön burun (nh yükseklik, D'ye kadar).
 * Dönüş: { top (burun ön yüzü y), sh (omuz yüzü y), H, w }
 */
function dinBody(g, { w, H = 85, D = 70, nh = 45, nw, sh = 44, color = DIN_WHITE }) {
  const body = pbr(color, { rough: 0.5 });
  const W = mm(w);
  g.add(at(rbox(W, mm(sh), mm(H), body, mm(1.5)), 0, RAIL + mm(sh / 2), 0));
  g.add(at(rbox(mm(nw ?? w - 0.6), mm(D - sh) + mm(1.5), mm(nh), body, mm(1.5)), 0, RAIL + mm(sh) + mm(D - sh) / 2 - mm(0.75), 0));
  // ray kilidi (alt kenarda turuncu-gri mandal dili)
  g.add(at(rbox(mm(6), mm(4), mm(4), pbr(0x9a9c98, { rough: 0.55 }), mm(0.5)), 0, RAIL + mm(4), mm(H / 2) + mm(1.5)));
  return { top: RAIL + mm(D), sh: RAIL + mm(sh), H: mm(H), W };
}

/** Uç yüzünde kablo giriş deliği (kare, koyu) */
function entry(g, x, y, z, s = 1) {
  g.add(at(rbox(mm(6), mm(6), mm(0.6), pbr(0x15161a, { rough: 0.85 }), mm(0.5)), x, y, z + s * mm(0.25)));
}

// ---------------------------------------------------------------- otomatik sigorta (MCB)

function lever(w, color = LEVER) {
  // kol: yuvadan ~10 mm çıkan kürek; pivot yuva dibinde (grup orijini)
  const grp = new THREE.Group();
  const m = pbr(color, { rough: 0.45 });
  grp.add(at(rbox(w, mm(13), mm(5), m, mm(1)), 0, mm(6.5), 0));
  grp.add(at(rbox(w + mm(0.6), mm(2), mm(6.5), m, mm(0.8)), 0, mm(12.5), 0));
  return grp;
}

function mcb(c) {
  const g = new THREE.Group();
  const [p1, p2] = T(c);
  dinRail(g, mm(26));
  const B = dinBody(g, { w: 17.5 });
  const zt = mm(85 / 2);
  for (const s of [-1, 1]) {
    screwHead(g, 0, B.sh, s * mm(34));
    entry(g, 0, RAIL + mm(18), s * zt, s);
  }
  stub(g, [0, RAIL + mm(18), -zt], p1, 'brown', { out: [0, 0, -1] });
  stub(g, [0, RAIL + mm(18), zt], p2, 'brown', { out: [0, 0, 1] });
  // ön yüz baskısı: eğri + akım, gerilim, kesme kapasitesi (6000 kutulu), enerji sınıfı
  const f = c.props.curve ?? 'B';
  g.add(at(ptext([`${f}${c.props.rating ?? 16}`], mm(14), mm(7), { color: '#202226', weight: 800 }), 0, B.top + mm(0.03), -mm(17.5)));
  g.add(at(ptext(['230/400V~', '6000  ③'], mm(15), mm(7), { color: '#303236', weight: 600 }), 0, B.top + mm(0.03), mm(16)));
  // kol yuvası ve kol (ON: uç yukarı, −z)
  g.add(at(rbox(mm(10), mm(0.6), mm(16), pbr(0x1a1b1e, { rough: 0.8 }), mm(0.5)), 0, B.top, 0));
  const lev = lever(mm(8));
  lev.position.set(0, B.top - mm(4), 0);
  g.add(lev);
  // kontak konum penceresi: kırmızı = kapalı (ON), yeşil = açık
  const win = surfStd({ color: 0xd22a2a, roughness: 0.4 });
  g.add(at(rbox(mm(4), mm(0.6), mm(3), win, mm(0.3)), mm(5), B.top + mm(0.1), mm(9)));
  Object.assign(g.userData, { lev, win });
  return g;
}
function updLever(obj, c, dt, on) {
  const ud = obj.userData;
  ud.lev.rotation.x = ease(ud.lev.rotation.x, on ? -0.45 : 0.45, dt, 18);
  ud.win?.color.setHex(on ? 0xd22a2a : 0x2fa84f);
}

// ---------------------------------------------------------------- kaçak akım rölesi (RCD)

function rcd(c) {
  const g = new THREE.Group();
  const pins = T(c);
  dinRail(g, mm(44));
  const B = dinBody(g, { w: 35 });
  const zt = mm(85 / 2);
  const xs = [-mm(8.75), mm(8.75)];
  xs.forEach((x, i) => {
    for (const s of [-1, 1]) {
      screwHead(g, x, B.sh, s * mm(34));
      entry(g, x, RAIL + mm(18), s * zt, s);
    }
    const col = i === 0 ? 'brown' : 'blue';
    stub(g, [x, RAIL + mm(18), -zt], pins[i], col, { out: [0, 0, -1] });
    stub(g, [x, RAIL + mm(18), zt], pins[i + 2], col, { out: [0, 0, 1] });
  });
  const sens = Math.round((c.props.sens ?? 0.03) * 1000);
  g.add(at(ptext(['RCCB', `${c.props.rating ?? 40}A  ${sens}mA`], mm(30), mm(9), { color: '#202226', weight: 800 }), 0, B.top + mm(0.03), -mm(17)));
  g.add(at(ptext([`IΔn ${String((c.props.sens ?? 0.03)).replace('.', ',')}A  230V~`, 'TEST AYLIK  ⓣ'], mm(30), mm(6), { color: '#303236', weight: 600 }), 0, B.top + mm(0.03), mm(17.5)));
  g.add(at(rbox(mm(24), mm(0.6), mm(14), pbr(0x1a1b1e, { rough: 0.8 }), mm(0.5)), -mm(3), B.top, 0));
  const lev = lever(mm(20));
  lev.position.set(-mm(3), B.top - mm(4), 0);
  g.add(lev);
  // T test butonu (sarı, yuvarlak)
  const btn = cylY(mm(3.2), mm(3.2), mm(2.5), pbr(0xe8c21c, { rough: 0.45 }), 20);
  btn.position.set(mm(12), B.top + mm(1), mm(0));
  g.add(btn);
  g.add(at(ptext(['T'], mm(4), mm(4), { color: '#202226', weight: 800 }), mm(12), B.top + mm(2.28), 0));
  const win = surfStd({ color: 0xd22a2a, roughness: 0.4 });
  g.add(at(rbox(mm(4), mm(0.6), mm(3), win, mm(0.3)), mm(12), B.top + mm(0.1), mm(9)));
  Object.assign(g.userData, { lev, win, btn, btnY: btn.position.y });
  return g;
}

// ---------------------------------------------------------------- kontaktör (45 mm)

const PH = { L1: 'brown', L2: 'black', L3: 'gray', T1: 'brown', T2: 'black', T3: 'gray' };
function contactor(c) {
  const g = new THREE.Group();
  const ts = localTerminals(c);
  dinRail(g, mm(52));
  const H = 82;
  const B = dinBody(g, { w: 45, H, D: 86, nh: 44, nw: 36, sh: 56, color: DIN_GRAY });
  const zt = mm(H / 2);
  ts.forEach((p, i) => {
    const s = i < 5 ? -1 : 1;
    const x = p.x;
    screwHead(g, x, B.sh, s * mm(32));
    entry(g, x, RAIL + mm(20), s * zt, s);
    const col = PH[p.name] ?? (p.name.startsWith('A') ? 'red' : 'red');
    stub(g, [x, RAIL + mm(20), s * zt], [p.x, p.z], col, { out: [0, 0, s], r: mm(1.2) });
  });
  // terminal numaraları (omuzda)
  g.add(at(ptext(['A1   1/L1   3/L2   5/L3   13NO'], mm(42), mm(4), { color: '#26282c' }), 0, B.sh + mm(0.03), -mm(24.5)));
  g.add(at(ptext(['A2   2/T1   4/T2   6/T3   14NO'], mm(42), mm(4), { color: '#26282c' }), 0, B.sh + mm(0.03), mm(24.5)));
  g.add(at(ptext(['K-09  AC-3 9A', '400V 4kW · AC-1 25A', `Uc ${c.props.coil === 'ac24' ? '24V~' : c.props.coil === 'dc24' ? '24V ⎓' : '230V~ 50/60Hz'}`], mm(30), mm(12), { color: '#1d1f23', weight: 700 }), 0, B.top + mm(0.03), mm(11)));
  // kontak taşıyıcı penceresi ve elle test düzeneği (çekince 4 mm içeri/aşağı kayar)
  g.add(at(rbox(mm(12), mm(0.6), mm(14), pbr(0x15161a, { rough: 0.7 }), mm(0.6)), 0, B.top, -mm(9)));
  const slider = rbox(mm(9), mm(3), mm(6), pbr(0x3c3f45, { rough: 0.5 }), mm(0.5));
  slider.position.set(0, B.top + mm(0.6), -mm(12));
  g.add(slider);
  Object.assign(g.userData, { slider, sz: slider.position.z });
  return g;
}

// ---------------------------------------------------------------- termik röle (LRD tipi)

function overload(c) {
  const g = new THREE.Group();
  const ts = localTerminals(c);
  dinRail(g, mm(52));
  const H = 66;
  const B = dinBody(g, { w: 45, H, D: 72, nh: 36, nw: 40, sh: 48, color: DIN_GRAY });
  const zt = mm(H / 2);
  ts.forEach((p, i) => {
    const s = i < 3 ? -1 : 1;
    const x = p.x;
    screwHead(g, x, B.sh, s * mm(26), mm(2.5));
    entry(g, x, RAIL + mm(18), s * zt, s);
    stub(g, [x, RAIL + mm(18), s * zt], [p.x, p.z], PH[p.name] ?? 'red', { out: [0, 0, s], r: mm(1.1) });
  });
  g.add(at(ptext(['97  98    2/T1  4/T2  6/T3    95  96'], mm(43), mm(3.5), { color: '#26282c' }), 0, B.sh + mm(0.03), mm(20)));
  // ayar kadranı (Ir), mavi RESET, kırmızı STOP, atma göstergesi
  const dial = new THREE.Group();
  dial.add(cylY(mm(7), mm(7), mm(2.5), pbr(0xf2f2ee, { rough: 0.5 }), 28));
  dial.add(at(rbox(mm(1.2), mm(0.5), mm(6), pbr(0x1d1f23, { rough: 0.5 }), 0), 0, mm(1.35), -mm(3)));
  dial.position.set(-mm(8), B.top + mm(1.25), -mm(4));
  g.add(dial);
  g.add(at(ptext(['4    5    6 A'], mm(18), mm(3.5), { color: '#1d1f23' }), -mm(8), B.top + mm(0.03), -mm(14)));
  const reset = cylY(mm(4), mm(4), mm(3), pbr(0x1f5fbf, { rough: 0.45 }), 20);
  reset.position.set(mm(9), B.top + mm(1.5), -mm(5));
  g.add(reset);
  g.add(at(rbox(mm(8), mm(2), mm(5), pbr(0xc42222, { rough: 0.45 }), mm(0.6)), mm(9), B.top + mm(1), mm(6)));
  const flag = surfStd({ color: 0x2fa84f, roughness: 0.45 });
  g.add(at(rbox(mm(4), mm(0.6), mm(3), flag, mm(0.3)), -mm(8), B.top + mm(0.1), mm(8)));
  g.add(at(ptext(['class 10  ·  4…6 A'], mm(30), mm(3.5), { color: '#1d1f23', weight: 700 }), 0, B.top + mm(0.03), mm(14.5)));
  Object.assign(g.userData, { dial, reset, flag, ry: reset.position.y });
  return g;
}

// ---------------------------------------------------------------- zaman rölesi (17,5 mm)

function timerelay(c) {
  const g = new THREE.Group();
  const ts = localTerminals(c);
  dinRail(g, mm(26));
  const B = dinBody(g, { w: 17.5, D: 64, color: DIN_GRAY });
  const zt = mm(85 / 2);
  const cols = { A1: 'brown', A2: 'blue', 15: 'black', 16: 'black', 18: 'black' };
  ts.forEach((p) => {
    const s = p.z < 0 ? -1 : 1;
    const x = p.x * 0.8;
    screwHead(g, x, B.sh, s * mm(34), mm(2.2));
    entry(g, x, RAIL + mm(18), s * zt, s);
    stub(g, [x, RAIL + mm(18), s * zt], [p.x, p.z], cols[p.name], { out: [0, 0, s], r: mm(0.9) });
  });
  g.add(at(ptext(['A1   A2'], mm(14), mm(3), { color: '#26282c' }), 0, B.sh + mm(0.03), -mm(27)));
  g.add(at(ptext(['16  15  18'], mm(15), mm(3), { color: '#26282c' }), 0, B.sh + mm(0.03), mm(27)));
  // ön yüz: LED'ler (U yeşil, R sarı), süre düğmesi, ölçek
  const ledU = surfStd({ color: 0x8fdc95, emissive: 0x18c03a, emissiveIntensity: 0, roughness: 0.3, transparent: true, opacity: 0.95 });
  const ledR = surfStd({ color: 0xf3d57a, emissive: 0xffb000, emissiveIntensity: 0, roughness: 0.3, transparent: true, opacity: 0.95 });
  g.add(at(cylY(mm(1.5), mm(1.5), mm(1), ledU, 12), -mm(4), B.top + mm(0.4), -mm(17)));
  g.add(at(cylY(mm(1.5), mm(1.5), mm(1), ledR, 12), mm(4), B.top + mm(0.4), -mm(17)));
  g.add(at(ptext(['U   R'], mm(14), mm(3), { color: '#1d1f23', weight: 700 }), 0, B.top + mm(0.03), -mm(13)));
  const knob = new THREE.Group();
  knob.add(cylY(mm(5.5), mm(5.5), mm(5), pbr(0x2c2e33, { rough: 0.5 }), 24));
  knob.add(at(rbox(mm(1), mm(0.4), mm(4.5), pbr(0xf2f2ee, { rough: 0.5 }), 0), 0, mm(2.6), -mm(2.6)));
  knob.position.set(0, B.top + mm(2.5), mm(1));
  g.add(knob);
  g.add(at(ptext(['ZR-E  1C/O', '12–240V AC/DC', `${c.props.mode === 'int' ? 'Aralık' : 'Gecikme'}`], mm(15), mm(9), { color: '#1d1f23', weight: 600 }), 0, B.top + mm(0.03), mm(15)));
  Object.assign(g.userData, { ledU, ledR, knob });
  return g;
}

// ---------------------------------------------------------------- KSD301 bimetal termostat

function ksd301(c) {
  const g = new THREE.Group();
  const [a, b] = T(c);
  const y0 = mm(9);
  // 6,3 mm faston uçları (pirinç-kalay), dikey; terminalde y = 0
  for (const [x, z] of [a, b]) {
    g.add(at(rbox(mm(6.3), y0 + mm(2), mm(0.8), M.tin(), 0), x, (y0 + mm(2)) / 2, z));
    g.add(at(cylZ(mm(0.9), mm(1), pbr(0x1a1a1a, { rough: 0.9 }), 12), x, mm(5), z));
  }
  // bakalit gövde Ø16 × 8 mm, üstte flanşlı çelik braket (2 × Ø3,5 delik, 24 mm arası), alüminyum algılama kapağı
  g.add(at(cylY(mm(7.6), mm(7.6), mm(8), pbr(0x2a1d14, { rough: 0.55 }), 28), 0, y0 + mm(4), 0));
  const br = new THREE.Shape();
  const hw = mm(16);
  const hd = mm(5.5);
  br.moveTo(-hw, -hd);
  br.lineTo(hw, -hd);
  br.absarc(hw, 0, hd, -PI / 2, PI / 2, false);
  br.lineTo(-hw, hd);
  br.absarc(-hw, 0, hd, PI / 2, (3 * PI) / 2, false);
  for (const s of [-1, 1]) {
    const h = new THREE.Path();
    h.absarc(s * mm(12), 0, mm(1.75), 0, PI * 2, true);
    br.holes.push(h);
  }
  const brGeo = new THREE.ExtrudeGeometry(br, { depth: mm(0.8), bevelEnabled: false, curveSegments: 14 });
  brGeo.rotateX(-PI / 2);
  g.add(at(new THREE.Mesh(brGeo, M.steel()), 0, y0 + mm(8), 0));
  g.add(lathe([[0.0005, y0 + mm(8.8)], [mm(7.9), y0 + mm(8.8)], [mm(8), y0 + mm(9.6)], [mm(7.6), y0 + mm(10.2)], [0.0005, y0 + mm(10.3)]], M.alu(), 32));
  g.add(at(ptext([`KSD301 ${c.props.model ?? 85}°C`, '250V 10A'], mm(11), mm(4.4), { color: '#4a4d52', weight: 700 }), 0, y0 + mm(10.32), 0));
  return g;
}

// ---------------------------------------------------------------- sıva altı döner dimmer

function dimmer(c) {
  const g = new THREE.Group();
  const [a, b] = T(c);
  const white = pbr(0xf4f4f1, { rough: 0.3 });
  // mekanizma: Ø52 × 22 mm gövde (gri), metal tırnaklı taşıyıcı çerçeve 71 × 71 mm
  g.add(at(cylY(mm(25), mm(25), mm(22), pbr(0xb9bbb8, { rough: 0.6 }), 32), 0, mm(11), 0));
  g.add(at(rbox(mm(71), mm(1), mm(71), M.steel(), mm(2)), 0, mm(22.5), 0));
  for (const s of [-1, 1]) g.add(at(cylY(mm(2.2), mm(2.2), mm(1), M.nickel(), 14), s * mm(30), mm(23.3), 0));
  // klemens vidaları ve kablo (L kahverengi, lamba ↑ siyah)
  for (const [x, col, pin] of [[-mm(6), 'brown', a], [mm(6), 'black', b]]) {
    g.add(at(rbox(mm(8), mm(8), mm(6), pbr(0x9a9c98, { rough: 0.6 }), mm(0.6)), x, mm(6), mm(24)));
    stub(g, [x, mm(6), mm(27)], pin, col, { r: mm(1.3) });
  }
  // çerçeve + kapak 80 × 80 mm, düğme Ø38
  g.add(at(rbox(mm(80), mm(8), mm(80), white, mm(4), 3), 0, mm(27), 0));
  g.add(at(rbox(mm(56), mm(2), mm(56), white, mm(3), 2), 0, mm(31.5), 0));
  const knob = new THREE.Group();
  knob.add(lathe([[0.0005, 0], [mm(19), 0], [mm(19), mm(9)], [mm(18), mm(11)], [0.0005, mm(11.5)]], white, 40));
  knob.add(at(rbox(mm(1.4), mm(0.6), mm(9), pbr(0x9a9ea4, { rough: 0.5 }), 0), 0, mm(11.6), -mm(12)));
  knob.position.set(0, mm(32.5), 0);
  g.add(knob);
  g.add(at(ptext(['–                  +'], mm(48), mm(4), { color: '#8a8d92', weight: 800 }), 0, mm(32.55), mm(22)));
  g.userData.knob = knob;
  return g;
}

// ---------------------------------------------------------------- E27 akkor ampul + düz duy

function e27bulb(c) {
  const g = new THREE.Group();
  const [a, b] = T(c);
  const bake = pbr(0xf2f0ea, { rough: 0.45 });
  // düz duy: Ø70 × 20 taban + Ø42 × 24 yaka (beyaz bakalit), iki vidalı klemens
  g.add(lathe([[0.0005, 0], [mm(35), 0], [mm(35), mm(16)], [mm(32), mm(20)], [mm(21), mm(21)], [mm(21), mm(44)], [mm(17), mm(44)], [mm(17), mm(30)], [0.0005, mm(30)]], bake, 48));
  for (const [pin, col, s] of [[a, 'brown', -1], [b, 'blue', 1]]) {
    stub(g, [s * mm(5), mm(8), mm(33)], pin, col, { r: mm(1.2) });
  }
  // E27 vida dişi (alüminyum), siyah cam izolatör, pirinç orta kontak
  const y0 = mm(24);
  const thread = [[0.0005, y0], [mm(12.6), y0]];
  for (let i = 0; i <= 20; i++) thread.push([mm(13.1 + 0.55 * Math.sin((i / 20) * PI * 2 * 3.5)), y0 + mm(1.5) + (i / 20) * mm(20)]);
  thread.push([mm(13.2), y0 + mm(23)], [0.0005, y0 + mm(23)]);
  g.add(lathe(thread, M.alu(), 36));
  // cam balon A60: boyun Ø27 → Ø60 küre, toplam boy 105 mm (vida ucundan)
  const by = y0 + mm(22);
  const prof = [[mm(13.3), by]];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const ang = -PI / 2 + 0.55 + t * (PI - 0.55);
    const r = mm(30) * Math.cos(ang);
    const y = by + mm(48) + mm(30) * Math.sin(ang);
    prof.push([Math.max(r, mm(13.5) * (1 - t)), y]);
  }
  prof.push([0.0005, by + mm(78)]);
  const glassMat = surfStd({ color: 0xfff8e6, transparent: true, opacity: 0.28, roughness: 0.05, emissive: 0xffd27a, emissiveIntensity: 0, depthWrite: false });
  g.add(lathe(prof, glassMat, 40));
  // iç yapı: cam stem, iki besleme teli, destekler, sarmal flaman
  const wm = pbr(0x9aa0a6, { metal: 1, rough: 0.4 });
  const fy = by + mm(46);
  g.add(lathe([[mm(3), by + mm(4)], [mm(1.6), by + mm(14)], [mm(1.1), by + mm(26)], [0.0005, by + mm(27)]], surfStd({ color: 0xeef3ef, transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false }), 16));
  for (const s of [-1, 1]) g.add(wirePath([[s * mm(1.2), by + mm(20)], [s * mm(4), by + mm(32)], [s * mm(9), fy]].map(([x, y]) => [x, y, 0]), mm(0.25), wm, 5));
  const filMat = surfStd({ color: 0x4a4a4f, emissive: 0xffaa33, emissiveIntensity: 0, toneMapped: false });
  const pts = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const ang = t * PI * 2 * 9;
    pts.push(new THREE.Vector3(-mm(9) + t * mm(18), fy + mm(0.6) * Math.sin(ang) + mm(2.5) * Math.sin(t * PI), mm(0.6) * Math.cos(ang)));
  }
  const fil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, mm(0.12), 5, false), filMat);
  g.add(fil);
  addGlow(g, { y: fy + mm(2), radius: mm(14), color: 0xffd27a, haloScale: 0.8 });
  Object.assign(g.userData, { glassMat, filMat, fil });
  return g;
}

// ---------------------------------------------------------------- NE-2 neon

function neon(c) {
  const g = new THREE.Group();
  const [a, b] = T(c);
  const y0 = mm(4);
  // Dumet bacaklar (bakır kaplı) → cam sıkıştırma ucundan çıkar
  for (const [x, z] of [a, b]) g.add(wirePath([[x, 0, z], [x, y0, z], [x * 0.55, y0 + mm(2.5), z]], mm(0.22), M.copper(), 5));
  const H = mm(16);
  const R = mm(3.2);
  const prof = [[mm(1.6), y0 + mm(1.5)], [R * 0.95, y0 + mm(3)], [R, y0 + mm(4)], [R, y0 + H - R]];
  for (let i = 1; i <= 8; i++) {
    const ang = (i / 8) * (PI / 2);
    prof.push([R * Math.cos(ang), y0 + H - R + R * Math.sin(ang)]);
  }
  prof.push([0.0005, y0 + H + mm(0.6)]);
  g.add(lathe(prof, surfStd({ color: 0xf6efe4, transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false }), 24));
  // iki paralel elektrot (nikel), aralarında ~1,5 mm
  const eM = [0, 1].map(() => surfStd({ color: 0x9aa0a6, metalness: 1, roughness: 0.4, emissive: 0xff5a10, emissiveIntensity: 0 }));
  [-1, 1].forEach((s, i) => g.add(at(rbox(mm(0.6), mm(8), mm(1.6), eM[i], 0), s * mm(0.8), y0 + mm(8.5), 0)));
  addGlow(g, { y: y0 + mm(9), radius: mm(6), color: 0xff6a1a, haloScale: 0.7 });
  g.userData.eM = eM;
  return g;
}

// ---------------------------------------------------------------- SIL reed röle

function reedrelay(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const lift = mm(0.6);
  const Hh = mm(7.9);
  g.add(at(rbox(mm(19.8), Hh, mm(5.1), M.epoxy(), mm(0.4)), 0, lift + Hh / 2, 0));
  for (const [x, z] of pins) g.add(at(rbox(mm(0.5), lift + mm(1), mm(0.25), M.tin(), 0), x, (lift + mm(1)) / 2, z));
  const diode = c.props.diode === true || c.props.diode === 'true';
  g.add(at(ptext([diode ? 'SIL05-1A72-71D' : 'SIL05-1A72-71L', '2347'], mm(17), mm(4), { color: '#d9dade' }), 0, lift + Hh + mm(0.02), 0));
  // 1. bacak işareti
  g.add(at(cylY(mm(0.5), mm(0.5), mm(0.1), pbr(0xd9dade, { rough: 0.6 }), 10), -mm(8.6), lift + Hh + mm(0.02), mm(1.4)));
  return g;
}

// ---------------------------------------------------------------- mandallı röle (Songle boyu)

function latchrelay(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const lift = mm(0.4);
  const Hh = mm(15.3);
  g.add(at(rbox(mm(19), Hh, mm(15.5), pbr(0x1b5fc4, { rough: 0.42 }), mm(0.6)), 0, lift + Hh / 2, 0));
  for (const [x, z] of pins) g.add(at(rbox(mm(0.8), lift + mm(1), mm(0.4), M.tin(), 0), x, (lift + mm(1)) / 2, z));
  g.add(at(ptext(['HFL-05VDC-L', 'LATCHING  1C', '10A 250VAC  10A 30VDC', '(+) SET  ·  (−) RESET'], mm(15), mm(9), { color: '#eef2f8', weight: 600, sizeMm: 1.7 }), 0, lift + Hh + mm(0.02), 0));
  return g;
}

// ---------------------------------------------------------------- 4 kanallı röle kartı

function relay4(c) {
  const g = new THREE.Group();
  const ts = localTerminals(c);
  const pins = T(c);
  const W = mm(75);
  const D = mm(55);
  const cz = 0;
  const BY = mm(12); // klemens pinleri ve başlık bacakları kartı taşır
  const board = pcb(W, D, {
    color: 'blue',
    px: 1024 / Math.max(W, D),
    holes: [[-mm(34.5), -mm(24.5), mm(1.6)], [mm(34.5), -mm(24.5), mm(1.6)], [-mm(34.5), mm(24.5), mm(1.6)], [mm(34.5), mm(24.5), mm(1.6)]],
    draw: (ctx, S) => {
      ts.slice(0, 6).forEach((p, i) => {
        silkPad(ctx, S, p.x, p.z - cz, 0.85, i === 0);
        silkText(ctx, S, p.name, p.x, p.z - cz - mm(3), 1.2, { rot: -PI / 2 });
      });
      [0, 1, 2, 3].forEach((k) => {
        const x = [-5, -1.75, 1.75, 5][k];
        silkRect(ctx, S, x, -mm(4), mm(19.5), mm(16), 0.2);
        silkText(ctx, S, `K${k + 1}`, x, mm(5.5), 1.3);
        silkText(ctx, S, `IN${k + 1}`, x - mm(5), mm(13.5), 1.1);
      });
      silkText(ctx, S, '4 Relay Module', -mm(18), mm(21), 1.8);
      silkText(ctx, S, 'JD-VCC  VCC  GND', -mm(26), mm(16.5), 1.1);
    },
  });
  board.position.set(0, BY, cz);
  g.add(board);
  const top = BY + mm(1.6);
  // başlık (6 pin) kartın altından terminale iner
  g.add(headerDown(pins.slice(0, 6), BY, { above: mm(6), below: mm(0.2), housing: false }));
  g.add(at(rbox(mm(15.2), mm(2.5), mm(2.5), M.black(), mm(0.25)), (pins[0][0] + pins[5][0]) / 2, top + mm(1.25), pins[0][1]));
  // JD-VCC köprüsü (3 pin + sarı jumper)
  g.add(at(rbox(mm(7.6), mm(2.5), mm(2.5), M.black(), mm(0.25)), -mm(26), top + mm(1.25), mm(13)));
  g.add(at(rbox(mm(5.1), mm(6), mm(2.5), pbr(0xe3b81f, { rough: 0.5 }), mm(0.3)), -mm(24.7), top + mm(5.5), mm(13)));
  const leds = [];
  const ledMat = (on) => surfStd({ color: 0xff7a6a, emissive: 0xff2010, emissiveIntensity: on ? 2.4 : 0, roughness: 0.3, transparent: true, opacity: 0.95 });
  const pwr = ledMat(true);
  g.add(at(rbox(mm(1.6), mm(0.8), mm(0.8), pwr, mm(0.1)), mm(20), top + mm(0.4), mm(13)));
  [0, 1, 2, 3].forEach((k) => {
    const x = [-5, -1.75, 1.75, 5][k];
    // SRD-05VDC-SL-C: 19 × 15,5 × 15,3 mm, mavi
    g.add(at(rbox(mm(15.5), mm(15.3), mm(19), pbr(0x1b5fc4, { rough: 0.42 }), mm(0.6)), x, top + mm(7.65), -mm(3)));
    g.add(at(ptext(['SONGLE', 'SRD-05VDC-SL-C', '10A 250VAC', '10A 30VDC'], mm(13.5), mm(15), { color: '#eef2f8', weight: 700 }), x, top + mm(15.32), -mm(3)));
    // vidalı klemens: NO COM NC
    const blk = screwTerminal(3, pins[6 + 3 * k][0], pins[6 + 3 * k][1], top, { dir: 1, color: 0x1f6fd1 });
    g.add(blk);
    for (let j = 0; j < 3; j++) {
      const [px, pz] = pins[6 + 3 * k + j];
      g.add(at(rbox(mm(0.9), BY, mm(0.9), M.tin(), 0), px, BY / 2, pz));
    }
    const m = ledMat(false);
    leds.push(m);
    g.add(at(rbox(mm(1.6), mm(0.8), mm(0.8), m, mm(0.1)), x + mm(3), top + mm(0.4), mm(11)));
    // sürücü transistör (SOT-23) + optokuplör (DIP-4)
    g.add(at(rbox(mm(4.6), mm(3.5), mm(6.5), M.epoxy(), mm(0.3)), x - mm(3), top + mm(1.75), mm(16.5)));
  });
  g.userData.leds = leds;
  return g;
}

// ---------------------------------------------------------------- acil stop kutusu

function estop(c) {
  const g = new THREE.Group();
  const ts = localTerminals(c);
  const yel = pbr(0xf2c318, { rough: 0.4 });
  const Hb = mm(55);
  g.add(at(rbox(mm(68), Hb, mm(68), yel, mm(5), 3), 0, Hb / 2, 0));
  g.add(at(rbox(mm(64), mm(2), mm(64), yel, mm(4), 2), 0, Hb + mm(0.6), 0));
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(cylY(mm(2.4), mm(2.4), mm(0.8), M.nickel(), 12), sx * mm(27), Hb + mm(1.8), sz * mm(27)));
  // sarı etiket halkası Ø60
  g.add(at(cylY(mm(29), mm(29), mm(0.4), pbr(0xffd21a, { rough: 0.5 }), 40), 0, Hb + mm(1.8), 0));
  g.add(at(ptext(['ACİL STOP'], mm(40), mm(6), { color: '#141518', weight: 800 }), 0, Hb + mm(2.05), mm(22)));
  g.add(at(ptext(['EMERGENCY STOP'], mm(36), mm(5), { color: '#141518', weight: 800 }), 0, Hb + mm(2.05), -mm(22.5)));
  // çerçeve (Ø30 siyah) + kırmızı mantar Ø40
  g.add(at(cylY(mm(15), mm(16), mm(6), pbr(0x1d1e21, { rough: 0.5 }), 32), 0, Hb + mm(4.5), 0));
  const head = new THREE.Group();
  head.add(at(cylY(mm(9), mm(9), mm(8), pbr(0x1d1e21, { rough: 0.5 }), 24), 0, mm(4), 0));
  const red = pbr(0xc81d1d, { rough: 0.35 });
  const prof = [[0.0005, mm(8)], [mm(19), mm(8)], [mm(20), mm(10)], [mm(19.5), mm(14)]];
  for (let i = 1; i <= 8; i++) {
    const t = i / 8;
    prof.push([mm(19.5) * Math.cos((t * PI) / 2.6), mm(14) + mm(5) * Math.sin((t * PI) / 2)]);
  }
  prof.push([0.0005, mm(19.2)]);
  head.add(lathe(prof, red, 40));
  head.position.set(0, Hb + mm(7.5), 0);
  g.add(head);
  // kablo rakoru (M20, gri) ve dört tel
  g.add(at(cylZ(mm(7), mm(8), pbr(0x6f7276, { rough: 0.55 }), 6), 0, mm(14), mm(37)));
  g.add(at(cylZ(mm(5.5), mm(4), pbr(0x6f7276, { rough: 0.55 }), 20), 0, mm(14), mm(42.5)));
  const cols = ['red', 'red', 'black', 'black'];
  ts.forEach((p, i) => stub(g, [(i - 1.5) * mm(1.6), mm(14), mm(44)], [p.x, p.z], cols[i], { r: mm(0.8) }));
  Object.assign(g.userData, { head, hy: head.position.y });
  return g;
}

// ---------------------------------------------------------------- şamandıra anahtarı

function floatswitch(c) {
  const g = new THREE.Group();
  const [a, b] = T(c);
  const pp = pbr(0xf2f1ec, { rough: 0.55 });
  // alt tutucu bilezik, Ø8 gövde, M10 dişli üst kısım + iki somun, kablo çıkışı
  g.add(at(cylY(mm(6), mm(6), mm(3), pp, 20), 0, mm(1.5), 0));
  g.add(at(cylY(mm(4), mm(4), mm(52), pp, 20), 0, mm(26), 0));
  g.add(at(cylY(mm(5), mm(5), mm(16), pp, 20), 0, mm(52) + mm(8), 0));
  g.add(at(cylY(mm(8.5), mm(8.5), mm(5), pp, 6), 0, mm(56), 0));
  g.add(at(cylY(mm(8.5), mm(8.5), mm(5), pp, 6), 0, mm(63), 0));
  // şamandıra halkası Ø24 × 18 mm
  const fl = lathe([[mm(4.4), 0], [mm(11), 0], [mm(12), mm(2)], [mm(12), mm(16)], [mm(11), mm(18)], [mm(4.4), mm(18)]], pp, 32);
  g.add(fl);
  // kablolar: gövde üstünden çıkıp terminallere
  const top = mm(68);
  [a, b].forEach(([x, z], i) => {
    g.add(wirePath([[i ? mm(1) : -mm(1), top, 0], [i ? mm(1.5) : -mm(1.5), top + mm(8), 0], [x * 0.7, top + mm(6), z * 0.5], [x, mm(18), z], [x, mm(3), z]], mm(0.9), wireMat(i ? 'black' : 'red'), 6));
    g.add(at(cylY(mm(0.5), mm(0.5), mm(3), M.tin(), 8), x, mm(1.5), z));
  });
  fl.position.y = c.props.wet ? mm(24) : mm(3);
  g.userData.fl = fl;
  return g;
}

// ---------------------------------------------------------------- XT60 çifti

function xt60half(x, y) {
  const grp = new THREE.Group();
  const yel = pbr(0xf2c318, { rough: 0.5 });
  const L = mm(15.5);
  // pahlı gövde: 15,8 × 8,2 mm kesit (z × y), bir köşe pahlı (ters takılmaz)
  const sh = new THREE.Shape();
  const hz = mm(7.9);
  const hy = mm(4.1);
  const ch = mm(2.2);
  sh.moveTo(-hz, -hy);
  sh.lineTo(hz - ch, -hy);
  sh.lineTo(hz, -hy + ch);
  sh.lineTo(hz, hy);
  sh.lineTo(-hz, hy);
  sh.lineTo(-hz, -hy);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: true, bevelThickness: mm(0.4), bevelSize: mm(0.4), bevelSegments: 1 });
  geo.rotateY(PI / 2);
  geo.translate(x - L / 2, y, 0);
  grp.add(new THREE.Mesh(geo, yel));
  grp.add(at(ptext(['XT60', '+    −'], mm(10), mm(9), { color: '#5a4a10', weight: 800 }), x, y + hy + mm(0.45), 0));
  return grp;
}
function xt60(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const y = mm(6);
  g.add(xt60half(-mm(7.75), y));
  // erkek yarı: gövde, altın pimler (ayrılınca görünür), kablolar ve uçlar birlikte kayar
  const male = new THREE.Group();
  male.add(xt60half(mm(7.75), y));
  for (const s of [-1, 1]) male.add(at(cylX(mm(1.75), mm(8), M.gold(), 14), mm(0.5) - mm(4), y, s * mm(3.6)));
  g.add(male);
  pins.forEach(([px, pz], i) => {
    const side = px < 0 ? -1 : 1;
    const zc = i % 2 ? mm(3.6) : -mm(3.6);
    const x0 = side * mm(15.5);
    const col = i % 2 ? 'black' : 'red';
    const w = wirePath([[x0, y, zc], [x0 + side * mm(5), y, zc], [px - side * mm(4), mm(3), pz], [px, mm(2), pz]], mm(2), pbr(WIRE[col], { rough: 0.6, surf: 'rubber' }), 10);
    const tip = at(cylY(mm(1.2), mm(1.2), mm(2), M.tin(), 10), px, mm(1), pz);
    (side > 0 ? male : g).add(w, tip);
  });
  g.userData.male = male;
  return g;
}

// ---------------------------------------------------------------- JST-XH (2 pin)

function jstxh(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const nyl = pbr(0xf3f1ea, { rough: 0.55 });
  const hx = pins[0][0];
  const hz = (pins[0][1] + pins[1][1]) / 2;
  // B2B-XH-A başlık: 7,5 (z) × 5,75 (x) × 7,0 mm, kare pimler 0,64 mm
  g.add(at(rbox(mm(5.75), mm(7), mm(7.5), nyl, mm(0.3)), hx, mm(3.5), hz));
  for (const [x, z] of pins.slice(0, 2)) g.add(at(rbox(mm(0.64), mm(9), mm(0.64), M.tin(), 0), x, mm(4.5), z));
  // XHP-2 dişi yuva (kablolu), başlığın içine oturur
  const plug = new THREE.Group();
  plug.add(at(rbox(mm(4.6), mm(9.6), mm(6.6), nyl, mm(0.3)), 0, mm(4.8), 0));
  plug.add(at(rbox(mm(1.2), mm(3), mm(3), nyl, mm(0.2)), mm(2.8), mm(7), 0));
  plug.position.set(hx, mm(3), hz);
  g.add(plug);
  // 26 AWG kablolar (kırmızı pin 1, siyah pin 2)
  [0, 1].forEach((i) => {
    const [tx, tz] = pins[2 + i];
    const zz = pins[i][1] - hz;
    const w = wirePath([[0, mm(9.6), zz], [0, mm(16), zz], [mm(4), mm(20), zz], [tx - hx - mm(2), mm(5), tz - hz], [tx - hx, 0, tz - hz]], mm(0.65), wireMat(i ? 'black' : 'red'), 6);
    plug.add(w, at(cylY(mm(0.35), mm(0.35), mm(3), M.tin(), 8), tx - hx, -mm(1.5), tz - hz));
  });
  g.userData.plug = plug;
  g.userData.py = plug.position.y;
  return g;
}

// ---------------------------------------------------------------- kayıt

export const MODELS = {
  mcb: { build: mcb, update: (obj, c, r, dt) => updLever(obj, c, dt, !!c.props.closed) },
  rcd: {
    build: rcd,
    update(obj, c, r, dt) {
      updLever(obj, c, dt, !!c.props.closed);
      const ud = obj.userData;
      ud.btn.position.y = ease(ud.btn.position.y, ud.btnY - (c.props.pressed ? mm(1.5) : 0), dt, 25);
    },
  },
  contactor: {
    build: contactor,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.slider.position.z = ease(ud.slider.position.z, ud.sz + (r?.on ? mm(4) : 0), dt, 30);
    },
  },
  overload: {
    build: overload,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.dial.rotation.y = -((Number(c.props.setting) || 5) - 5) * 1.2;
      ud.reset.position.y = ease(ud.reset.position.y, ud.ry + (c.props.tripped ? mm(2) : 0), dt, 20);
      ud.flag.color.setHex(c.props.tripped ? 0xe8761c : 0x2fa84f);
    },
  },
  timerelay: {
    build: timerelay,
    update(obj, c, r) {
      const ud = obj.userData;
      ud.ledU.emissiveIntensity = r?.pw ? 2.2 : 0;
      ud.ledR.emissiveIntensity = r?.out ? 2.2 : 0;
      const steps = [0.5, 1, 2, 5, 10, 30, 60];
      const k = Math.max(0, steps.indexOf(Number(c.props.delay)));
      ud.knob.rotation.y = -(k / 6 - 0.5) * (270 / 180) * PI;
    },
  },
  ksd301: { build: ksd301 },
  dimmer: {
    build: dimmer,
    update(obj, c) {
      obj.userData.knob.rotation.y = -(((Number(c.props.level) || 0) / 100) * 270 - 135) * (PI / 180);
    },
  },
  e27bulb: {
    build: e27bulb,
    update(obj, c, r) {
      const ud = obj.userData;
      const lvl = c.props.burned ? 0 : Math.max(0, r?.glow ?? 0);
      ud.fil.visible = !c.props.burned;
      if (lvl > 0.02) {
        const col = new THREE.Color(0xff5a10).lerp(new THREE.Color(0xffe6b0), Math.min(1, lvl)).getHex();
        ud.filMat.emissive.setHex(col);
        ud.filMat.emissiveIntensity = 1.5 + 3 * lvl;
        ud.glassMat.emissive.setHex(col);
        ud.glassMat.emissiveIntensity = 0.3 + 0.9 * lvl;
        ud.glowFx?.set(0.25 + 0.75 * Math.min(1.2, lvl), col);
      } else {
        ud.filMat.emissiveIntensity = 0;
        ud.glassMat.emissiveIntensity = 0;
        ud.glowFx?.set(0);
      }
      ud.glassMat.color.set(c.props.burned ? 0x6b6b6b : 0xfff8e6);
    },
  },
  neon: {
    build: neon,
    update(obj, c, r) {
      const ud = obj.userData;
      const lvl = c.props.burned ? 0 : Math.min(1.2, (r?.iavg ?? 0) / 0.0005);
      // DC'de yalnız katot (akımın çıktığı elektrot) ışır; AC'de ikisi de (ortalama)
      const both = lvl > 0.02;
      ud.eM[0].emissiveIntensity = both && (r?.dir ?? 1) <= 0 ? 1 + 2 * lvl : both ? 0.8 * lvl : 0;
      ud.eM[1].emissiveIntensity = both && (r?.dir ?? 1) >= 0 ? 1 + 2 * lvl : both ? 0.8 * lvl : 0;
      ud.glowFx?.set(both ? 0.2 + 0.6 * lvl : 0, 0xff6a1a);
    },
  },
  reedrelay: { build: reedrelay },
  latchrelay: { build: latchrelay },
  relay4: {
    build: relay4,
    update(obj, c, r) {
      obj.userData.leds.forEach((m, k) => (m.emissiveIntensity = r?.on?.[k] ? 2.4 : 0));
    },
  },
  estop: {
    build: estop,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.head.position.y = ease(ud.head.position.y, ud.hy - (c.props.pressed ? mm(5) : 0), dt, 22);
    },
  },
  floatswitch: {
    build: floatswitch,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.fl.position.y = ease(ud.fl.position.y, c.props.wet ? mm(24) : mm(3), dt, 6);
    },
  },
  xt60: {
    build: xt60,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.male.position.x = ease(ud.male.position.x, c.props.mated ? 0 : mm(10), dt, 16);
    },
  },
  jstxh: {
    build: jstxh,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.plug.position.y = ease(ud.plug.position.y, ud.py + (c.props.mated ? 0 : mm(8)), dt, 16);
    },
  },
};
void dimAlpha;
void latheX;
