// Lehim eklemi fiziği (DOM yok, test edilebilir).
// Bir eklem: ped (bakır halka) + içinden geçen bacak/tel + üstündeki lehim. Havya ucu temas ettikçe ped ve bacak
// uç sıcaklığına üstel yaklaşır; erimiş lehim ısı aktarımını hızlandırır. Tel, eklem erime noktasının üstündeyse
// akar ve ıslatır; soğukken verilirse yalnız uçta erir, damla olarak oturur (soğuk eklem). Teldeki flux ısıtırken
// yanar; bitince lehim oksitlenir. Uzun süre çok sıcak kalan ped kalkar; ısıya duyarlı parçanın bacağı aşırı ısınırsa
// parça zarar görür.

export const AMBIENT = 25;
export const ALLOYS = {
  sn63: { name: 'Sn63Pb37 (kurşunlu)', melt: 183 },
  sac305: { name: 'SAC305 (kurşunsuz)', melt: 217 },
};
/** Kart türüne göre ped ısınma zaman sabiti (s) ve ped kalkma dayanımı */
export const BOARD_THERMAL = {
  perf: { tau: 2.2, lift: 3, name: 'pertinaks (FR2)' },
  strip: { tau: 2.6, lift: 3, name: 'şeritli pertinaks' },
  pcb: { tau: 2.4, lift: 4.5, name: 'baskı devre (FR4)' },
};
/** Isıya duyarlı parçalar: bacak ısı dozu sınırı (≈ 260 °C üstünde geçen etkin saniye) */
export const HEAT_LIMITS = { led: 4, rgbled: 4, ne555: 6, lm358: 6, hc595: 6, npn: 6, pnp: 6, nmos: 6, electrolytic: 4, ldr: 5, ntc: 5 };

export const FEED_RATE = 1.1; // birim / s (ideal eklem ≈ 1 birim)
const IDEAL = { little: 0.45, much: 1.7, bridge: 2.4 };

export function makeJoint(leg = true) {
  return { v: 0, Tp: AMBIENT, Tl: AMBIENT, flux: 0, ox: 0, wet: 0, dose: 0, legDose: 0, lifted: false, leg: !!leg, q: 'none' };
}

const approach = (T, target, tau, dt) => target + (T - target) * Math.exp(-dt / Math.max(1e-3, tau));

/**
 * Bir zaman adımı.
 * ctx: { tip (°C, uç sıcaklığı), contact (havya değiyor mu), feed (tel veriliyor mu), board ('perf'|'strip'|'pcb'),
 *        tipSize ('fine'|'chisel'), alloy ('sn63'|'sac305') }
 * Dönüş: aynı nesne (yerinde güncellenir)
 */
export function stepJoint(j, ctx, dt) {
  const melt = ALLOYS[ctx.alloy || 'sn63'].melt;
  const bt = BOARD_THERMAL[ctx.board || 'perf'];
  const tipF = ctx.tipSize === 'fine' ? 1.35 : 1; // ince uç daha az ısı taşır
  const molten = j.v > 0.05 && Math.min(j.Tp, j.leg ? j.Tl : j.Tp) >= melt;
  // erimiş lehim köprüsü ısı aktarımını ~2,2 kat hızlandırır (bu yüzden uç kalaylanır ve tel uca/eklem arasına verilir)
  const k = molten || (ctx.feed && ctx.contact) ? 2.2 : 1;
  if (ctx.contact && !j.lifted) {
    const tip = ctx.tip ?? 330;
    j.Tp = approach(j.Tp, tip, (bt.tau * tipF) / k, dt);
    if (j.leg) j.Tl = approach(j.Tl, tip, (1.7 * tipF) / k, dt);
  } else {
    j.Tp = approach(j.Tp, AMBIENT, 4, dt);
    j.Tl = approach(j.Tl, AMBIENT, 3.2, dt);
    if (!j.leg) j.Tl = j.Tp;
  }
  if (!j.leg) j.Tl = j.Tp;
  const jointT = Math.min(j.Tp, j.Tl);

  // tel verme
  if (ctx.feed && ctx.contact && (ctx.tip ?? 330) >= melt) {
    const dv = FEED_RATE * dt;
    j.v += dv;
    j.flux = Math.min(1, j.flux + dv * 0.9); // teldeki öz flux
    if (jointT >= melt) j.ox = Math.max(0, j.ox - dv * 0.8);
  }
  // ıslatma: hem ped hem bacak erime noktasının üstünde, lehim ve flux var
  if (ctx.contact && j.v > 0.05 && jointT >= melt && j.flux > 0.05 && !j.lifted) j.wet = Math.min(1, j.wet + 1.6 * dt);
  // flux ısıtırken yanar; bitince sıcak lehim oksitlenir (mat, pürüzlü)
  if (ctx.contact && j.Tp > 150) j.flux = Math.max(0, j.flux - 0.3 * dt);
  if (ctx.contact && j.flux < 0.05 && j.v > 0.05 && j.Tp >= melt) j.ox = Math.min(1, j.ox + 0.22 * dt);
  // ped kalkması ve parça hasarı (ısı dozu)
  j.dose += dt * Math.max(0, (j.Tp - 320) / 40);
  if (j.dose > bt.lift) j.lifted = true;
  if (j.leg) j.legDose += dt * Math.max(0, (j.Tl - 260) / 60);
  return j;
}

/** Komşu pedlerde lehim var mı: köprü riski için [{ hole, v }] */
export function gradeJoint(j, neighbors = []) {
  let q;
  if (j.lifted) q = 'burnt';
  else if (j.v < 0.05) q = 'none';
  else if (j.wet < 0.6 || j.ox > 0.6) q = 'cold';
  else if (j.v > IDEAL.bridge && neighbors.some((n) => n.v > 0.2)) q = 'bridge';
  else if (j.v > IDEAL.much) q = 'much';
  else if (j.v < IDEAL.little) q = 'little';
  else q = 'good';
  const bridgeTo = q === 'bridge' ? neighbors.filter((n) => n.v > 0.2).sort((a, b) => b.v - a.v)[0]?.hole : undefined;
  return { q, connects: CONNECTS.has(q), bridgeTo, ...QUALITY[q] };
}
const CONNECTS = new Set(['good', 'little', 'much', 'bridge']);

export const QUALITY = {
  none: { label: 'Lehimsiz', icon: '○', msg: 'Bu delikte lehim yok: bacak pede bağlı değil.', tip: 'Havyayı pede ve bacağa birlikte dayayıp 1–2 sn ısıt, sonra teli eklem ile uç arasına ver.' },
  good: { label: 'İyi eklem', icon: '✔', msg: 'Parlak, içbükey (volkan biçimli) ve bacağı saran düzgün bir eklem.', tip: 'Böyle devam: ısıt → tel ver → teli çek → havyayı çek.' },
  little: { label: 'Az lehim', icon: '◔', msg: 'Bağlantı var ama lehim azı; titreşimde çatlayabilir.', tip: 'Eklemi yeniden ısıtıp biraz daha tel ver.' },
  much: { label: 'Fazla lehim', icon: '⬤', msg: 'Bağlantı var ama eklem top gibi şişkin; altında soğuk bölge gizlenebilir.', tip: 'Fitil (lehim emici örgü) ile fazlayı al ya da pompa ile çekip yeniden lehimle.' },
  bridge: { label: 'Lehim köprüsü', icon: '⛓', msg: 'Lehim komşu pede taştı: iki nokta kısa devre oldu!', tip: 'Fitili köprünün üstüne koy, havyayla bastır; fazla lehim örgüye çekilir.' },
  cold: { label: 'Soğuk eklem', icon: '❄', msg: 'Lehim pede ya da bacağa yapışmadı (ıslatmadı): mat, topak görünür ve akım geçmez.', tip: 'Eklemi yeniden ısıt (gerekirse flux sür); ped ve bacak erime sıcaklığını geçince lehim akıp yapışır.' },
  burnt: { label: 'Kalkmış ped', icon: '✖', msg: 'Uzun süre aşırı ısınan bakır ped karttan ayrıldı; bağlantı koptu.', tip: 'Bacağı bir tel (jumper) ile gitmesi gereken noktaya lehimle. Isıtmayı kısa tut, sıcaklığı düşür.' },
};

/** Pompa: eriyik lehimin çoğunu çeker */
export function pump(j, melt = 183) {
  if (Math.max(j.Tp, j.Tl) < melt || j.v < 0.05) return { ok: false, msg: j.v < 0.05 ? 'Burada çekilecek lehim yok.' : 'Lehim erimemiş: önce havyayla ısıt, sonra pompaya bas.' };
  j.v *= 0.15;
  if (j.v < 0.2) Object.assign(j, { v: 0, wet: 0, ox: 0 });
  return { ok: true, msg: 'Lehim pompayla çekildi.' };
}

/** Fitil + havya: eriyik lehim saniyede ~0,9 birim örgüye çekilir */
export function wick(j, dt, melt = 183) {
  if (Math.max(j.Tp, j.Tl) < melt) return false;
  j.v = Math.max(0, j.v - 0.9 * dt);
  if (j.v < 0.05) Object.assign(j, { v: 0, wet: 0, ox: 0 });
  return true;
}

/** Flux kalemi: oksidi çözer, ıslatmayı kolaylaştırır */
export function fluxPen(j) {
  j.flux = 1;
  j.ox = Math.max(0, j.ox - 0.7);
}

/**
 * Bir eklemi baştan sona simüle et (testler, dersler ve görev çözümleri için).
 * steps: [[süre s, { contact, feed }], ...]; varsayılan: doğru teknik (2 s ısıt, 0,9 s tel, 0,6 s ısıt, bırak)
 */
export function runSequence(j, ctx, steps = GOOD_SEQ, dt = 0.02) {
  for (const [secs, s] of steps) for (let t = 0; t < secs - 1e-9; t += dt) stepJoint(j, { ...ctx, ...s }, dt);
  return j;
}
export const GOOD_SEQ = [
  [2, { contact: true }],
  [0.9, { contact: true, feed: true }],
  [0.6, { contact: true }],
  [3, { contact: false }],
];
export const COLD_SEQ = [
  [0.3, { contact: true, feed: true }],
  [3, { contact: false }],
];
