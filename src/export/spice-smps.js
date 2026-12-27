// Anahtarlamalı güç kaynağı entegrelerinin davranışsal SPICE alt devreleri: LM2575, UC3842/43/44/45, TL494, MC34063A.
// Eşikler, akımlar ve kazançlar src/parts/smps.js içindeki sabitlerden yazılır; iki çözücü aynı denklemleri çözer.
//
// Yöntem: her mantık durumu (düşük gerilim kilidi, osilatör yönü, PWM mandalı, flip-flop) küçük bir kondansatörün
// yüküdür; yumuşak (tanh) karşılaştırıcılar onu kurar ya da siler. Sert basamak ve if() kullanılmaz: Newton yinelemesi
// iki değer arasında gidip gelmez, ngspice ile LTspice aynı metni okur.
// Çalışma noktasında (time = 0) osilatör durur, çıkış kapalıdır — simülatörün DC çalışma noktası da böyledir.
import { LM, LM_PID, LM2575_V, UC, UC_MODELS, TL, MC } from '../parts/smps.js';

const n = (v) => String(Number(v.toPrecision(6)));
/** Yumuşak basamak: x > 0 → 1, x < 0 → 0; w: geçiş yarı genişliği */
const step = (x, w) => `0.5*(1+tanh((${x})/${n(w)}))`;
const clip = (x, lo, hi) => `max(${n(lo)},min(${n(hi)},${x}))`;
const TAU = 2e-9; // bellek hızı (s)
const RUN = 'u(time-1f)'; // çalışma noktasında 0, geçici halde 1
/** Birleşimsel sinyal: hedefi tau gecikmeyle izler */
const follow = (name, expr, tau) => [`B${name} ${name}_t 0 V=${expr}`, `R${name} ${name}_t ${name} 1k`, `C${name} ${name} 0 ${n(tau / 1e3)}`];
/**
 * Bellek (iki kademe): ad_s kondansatörünün yükü yalnız kur/sil akımı akarken değişir. Artı geri besleme yoktur; olsaydı
 * uzun adımda aynı anda iki çözüm geçerli olur, Newton yanlış duruma atlayabilirdi. İkinci kademe (ad) birincisi
 * 0,3 – 0,7 aralığından çıkınca döner: osilatör, dolma ile boşalmanın dengelendiği bir ara noktada asılı kalamaz.
 */
const memory = (name, currents, tau) => [
  ...currents.map((I, i) => `B${name}_s${i || ''} 0 ${name}_s I=1m*(${I})`),
  `R${name}_s ${name}_s 0 1T`,
  `C${name}_s ${name}_s 0 ${n(tau * 1e-3)} IC=0`,
  `B${name} 0 ${name} I=1m*(${step(`V(${name}_s)-0.7`, 0.05)}*(1-V(${name}))-${step(`0.3-V(${name}_s)`, 0.05)}*V(${name}))`,
  `C${name} ${name} 0 ${n(tau * 1e-3)} IC=0`,
];
/** Kur/sil mandalı; sil 20 kat güçlüdür (ikisi birlikteyse siler) */
const latch = (name, set, reset, tau) => memory(name, [`(${set})*(1-V(${name}_s))`, `-20*(${reset})*V(${name}_s)`], tau);
/** Histerezisli karşılaştırıcı: v > hi → 1, v < lo ya da gate = 0 → 0 */
const schmitt = (name, v, lo, hi, tau, gate = '1') =>
  latch(name, step(`${v}-${n(hi)}`, 0.002 * (hi - lo)), gate === '1' ? step(`${n(lo)}-${v}`, 0.002 * (hi - lo)) : `max(1-${gate},${step(`${n(lo)}-${v}`, 0.002 * (hi - lo))})`, tau);
/** Düşük gerilim kilidi: yavaş değişen beslemede tek kademe yeter */
const uvlo = (v, off, on) => [`Brun 0 run I=1m*(${step(`${v}-${n(on)}`, 0.005)}*(1-V(run))-${step(`${n(off)}-${v}`, 0.005)}*V(run))`, 'Rrun run 0 1T', 'Crun run 0 1n IC=0'];
/**
 * Her saat darbesinde (dis = 1, çıkış zaten kapalı) durum değiştiren flip-flop: ana ve bağımlı mandal. Geçitleri örtüşmez
 * (dis < 0,2 / > 0,8); örtüşselerdi dis kenarında ikisi birden saydamlaşır, zincir halka osilatörü gibi döner ve durum
 * rastgele kalırdı.
 */
const toggle = () => [
  ...memory('ma', [`${step('0.2-V(dis)', 0.03)}*(1-V(ff)-V(ma_s))`], 2 * TAU),
  ...memory('ff', [`${step('V(dis)-0.8', 0.03)}*(V(ma)-V(ff_s))`], 2 * TAU),
];
/** Osilatör doluyor (dis < 0,3): çıkış, flip-flop durum değiştirmeden (dis > 0,8) önce kapanmış olur */
const RISING = step('0.3-V(dis)', 0.05);
/** Tek kutuplu hata yükselteci (kazanç A, birim kazanç bant genişliği gbw, çıkış lo … hi arasında) */
function errAmp(name, diff, A, gbw, lo, hi) {
  const gm = 2 * Math.PI * gbw * 1e-9;
  return [`B${name} 0 ${name} I=V(run)*${n(gm)}*(${diff})-0.1*(max(V(${name})-${n(hi)},0)+min(V(${name})${lo < 0 ? '+' : '-'}${n(Math.abs(lo))},0))`, `R${name} ${name} 0 ${n(A / gm)}`, `C${name} ${name} 0 1n`];
}
/**
 * Akım sınırlı uçlara 20 pF bacak sığası: kırpılmış akım kaynağının eğimi sınırlarda sıfırdır; sığa olmasaydı başarısız
 * bir adımdan sonra Newton iki sınır arasında sonsuza dek salınır, adım küçülse de yakınsamazdı.
 */
const pinCaps = (...pins) => pins.map((k) => `C${k} ${k} com 20p`);
const wrap = (name, pins, body) => [`.subckt ${name} ${pins}`, ...body, `.ends ${name}`].join('\n');

// ================================================================ LM2575
function lm2575(c) {
  const kind = LM2575_V[c.props.vout] ? String(c.props.vout) : '5';
  const vr = LM2575_V[kind];
  const sw = c.props.model === 'sw';
  const name = `X_LM2575_${kind.replace('.', 'V')}_${sw ? 'SW' : 'AVG'}`;
  const T = 1 / LM.f;
  const common = [
    'Ron on com 200k',
    `Rfb fb com ${n(vr > 1.3 ? (1000 * vr) / 1.23 : 25e6)}`,
    'Rleak vin out 10Meg',
    // giriş 3,5 V'un üstünde ve ON/OFF 1,4 V'un altındayken çalışır
    ...follow('run', `${step('V(vin,com)-3.5', 0.02)}*${step('1.4-V(on,com)', 0.02)}`, 1e-6),
    `Biq vin com I=(${n(LM.istby)}+V(run)*${n(LM.iq - LM.istby)})*tanh(V(vin,com)/0.5)`,
    `Bs com out I=max(V(com,out)-1.2,0)/0.05`,
  ];
  if (!sw)
    return wrap(name, 'vin out com fb on', [
      '* LM2575 ortalama deger modeli: OUT bir anahtarlama periyodunun ortalamasidir',
      ...common,
      `Bd d 0 V=${n(LM.dmax)}*V(run)*${clip(`0.5+300*(1-V(fb,com)/${n(vr)})`, 0, 1)}*tanh(max(V(vin,com)-3.5,0)/0.3)`,
      `Bio io 0 V=${clip(`(V(d)*(V(vin,com)-${n(LM.vsat0 - 0.4)})-0.4-V(out,com))/${n(LM.rsat)}`, -1e-6, LM.ilim)}`,
      'Bo com out I=V(run)*V(io)',
      'Bi vin com I=V(run)*V(d)*V(io)',
    ]);
  return wrap(name, 'vin out com fb on', [
    '* LM2575 ayrintili model: 52 kHz testere, periyot basina bir kez orneklenen PID, darbe darbe akim siniri',
    ...common,
    // testere (faz 0 … 1): yükselme periyodun %98'i, inişte (rst) hata örneklenir; büyük hatada frekans düşer
    `Bf f 0 V=${n(LM.fmin / 1e6)}+${n((LM.f - LM.fmin) / 1e6)}*${step('0.4-V(e1)', 0.01)}`,
    `Bph 0 ph I=${RUN}*V(run)*1m*V(f)*(${n(1 / LM.dmax)}-V(rst)*${n(1 / LM.dmax + 1 / (1 - LM.dmax))}*tanh(max(V(ph),0)/0.01))-1m*(1-V(run))*V(ph)`,
    'Cph ph 0 1n IC=0',
    'Rph ph 0 1G',
    ...schmitt('rst', 'V(ph)', 0.01, 1, TAU, 'V(run)'),
    // örnekle-tut: e1 bu periyodun hatası, e2 bir önceki periyodunki
    `Ber er 0 V=V(run)*(1-V(fb,com)/${n(vr)})`,
    'Be1 0 e1 I=V(rst)*(V(er)-V(e1))*30m',
    'Ce1 e1 0 1n IC=1',
    'Re1 e1 0 1T',
    'Be2 0 e2 I=(1-V(rst))*(V(e1)-V(e2))*3m',
    'Ce2 e2 0 1n IC=1',
    'Re2 e2 0 1T',
    // integral: doluluk hatayla orantılı büyür; akım sınırında ölçülen doluluğun 1,5 katına indirilir
    `Blk lk 0 V=V(lim)*${step('V(e1)', 0.002)}`,
    `Bdi 0 di I=1u*${n(LM_PID.ki / 2)}*V(di)*V(e1)*(1-V(lk))`,
    `Bdi1 di 0 I=10m*(max(V(di)-${n(LM.dmax)},0)+min(V(di)-0.02,0))`,
    'Bdi2 di 0 I=10m*V(lk)*max(V(di)-max(1.5*V(dn),0.05),0)',
    `Bdi3 di 0 I=10m*(1-V(run)*${RUN})*(V(di)-0.03)`,
    'Cdi di 0 1u IC=0.03',
    `Bd 0 d I=V(rst)*(${clip(`V(di)*(1+${n(LM_PID.kp)}*V(e1)+${n(LM_PID.kd / T)}*(V(e1)-V(e2)))`, 0, LM.dmax)}-V(d))*30m`,
    'Cd d 0 1n IC=0',
    'Rd d 0 1T',
    // PWM ve akım sınırı mandalı
    // akım sınırı anahtar geriliminden (V_sat + 0,25 Ω·I) anlaşılır; aşım ≈ 100 ns sürmeli ki açılış sivrisi sayılmasın
    ...latch('lim', `V(q)*${step(`V(vin,out)-${n(LM.vsat0 + LM.rsat * LM.ilim)}`, 0.005)}`, 'V(rst)', 1e-7),
    ...follow('q', `${RUN}*V(run)*(1-V(rst))*(1-V(lim))*${step(`V(d)-${n(LM.dmax)}*V(ph)`, 0.001)}*${step('V(d)-0.005', 0.001)}`, 10e-9),
    'Bdn 0 dn I=V(q)*(V(ph)-V(dn))*30m',
    'Cdn dn 0 1n IC=0',
    'Rdn dn 0 1T',
    // güç anahtarı: V_sat ≈ 0,65 V + 0,25 Ω·I
    `Bsw vin out I=V(q)*max(V(vin,out)-${n(LM.vsat0)},0)/${n(LM.rsat)}`,
    'Cout out com 50p',
  ]);
}

// ================================================================ UC384x
function uc384x(c) {
  const id = UC_MODELS[c.props.model] ? c.props.model : 'UC3843';
  const m = UC_MODELS[id];
  return wrap(`X_${id}`, 'comp fb is ct com out vcc ref', [
    `* ${id} akim kipli PWM denetleyici: kalkis ${n(m.on)} V, durma ${n(m.off)} V, en cok doluluk %${m.half ? 50 : 100}`,
    'Rfb fb com 10Meg',
    'Ris is com 1Meg',
    'Rct ct com 100Meg',
    'Rref ref com 100k',
    // düşük gerilim kilidi (histerezisli)
    ...uvlo('V(vcc,com)', m.off, m.on),
    `Biq vcc com I=(${n(UC.ist)}+V(run)*${n(UC.iq - UC.ist)})*tanh(V(vcc,com)/0.5)+max(V(vcc,com)-${n(UC.vz)},0)/5`,
    // 5 V referans: 0,5 Ω, 60 mA sınırlı
    `Brf vcc ref I=V(run)*${clip(`(min(${n(UC.vref)},V(vcc,com)-1)-V(ref,com))/0.5`, -1e-6, 0.06)}`,
    // osilatör: CT dışarıdan RT ile dolar, üst eşikte içeriden boşaltılır
    ...schmitt('dis', 'V(ct,com)', UC.lo, UC.hi, TAU, `${RUN}*V(run)`),
    `Bct ct com I=V(run)*V(dis)*${n(UC.idis)}*tanh(V(ct,com)/0.1)`,
    ...(m.half ? toggle() : []),
    // hata yükselteci ve COMP çıkışı (kaynak 1 mA, çekme 6 mA)
    ...errAmp('va', `${n(UC.vfb)}-V(fb,com)`, UC.A, UC.gbw, 0.7, 6),
    `Bco vcc comp I=V(run)*${clip('(V(va)-V(comp,com))/150', 0, 1e-3)}`,
    `Bcs comp com I=V(run)*${clip('(V(comp,com)-V(va))/150', 0, 6e-3)}+(1-V(run))*V(comp,com)/5000`,
    // akım algılama: eşik (V_COMP − 1,4 V)/3, en çok 1 V
    `Bth th 0 V=${clip(`(V(comp,com)-${n(UC.off)})/${n(UC.gain)}`, 0, UC.vcs)}`,
    // PWM mandalı: ISENSE eşiği ≈ 100 ns boyunca aşınca kurulur (gerçek parçanın gecikmesi 150 ns; kapı sürme sivrisi
    // böylece erken kapatmaz), osilatör boşalırken silinir
    ...latch('tr', `V(q)*${step('V(is,com)-V(th)', 0.002)}`, 'V(dis)', 1e-7),
    ...follow('q', `${RUN}*V(run)*${RISING}*(1-V(tr))*${step('V(th)-0.004', 0.001)}${m.half ? '*V(ff)' : ''}`, 10e-9),
    // totem kutup çıkış: ±1 A
    `Boh vcc out I=V(q)*tanh((V(vcc,out)-1.3)/8)`,
    'Bol out com I=(1-V(q))*tanh(V(out,com)/8)',
    'Rout out com 100Meg',
    ...pinCaps('comp', 'ref', 'out'),
  ]);
}

// ================================================================ TL494
function tl494(c, joint) {
  const amp = (k) => `min(max(V(va${k}),-0.2),4.6)`;
  return wrap(joint ? 'X_TL494' : 'X_TL494_PP', 'p1 m1 fb dtc ct rt com c1 e1 e2 c2 vcc oc ref m2 p2', [
    '* TL494 gerilim kipli PWM denetleyici: testere 0,05 - 3 V, iki hata yukselteci, olu zaman, push-pull secimi',
    ...['p1', 'm1', 'm2', 'p2', 'dtc', 'oc'].map((k) => `R${k} ${k} com 10Meg`),
    'Rct ct com 100Meg',
    'Rrt rt com 100Meg',
    'Rref ref com 100k',
    ...uvlo('V(vcc,com)', 5.8, 6.4),
    `Biq vcc com I=(2m+V(run)*${n(TL.iq - 2e-3)})*tanh(V(vcc,com))`,
    `Brf vcc ref I=V(run)*${clip(`(min(${n(TL.vref)},V(vcc,com)-1)-V(ref,com))/0.5`, -1e-6, 0.025)}`,
    // osilatör: RT ucu 3,5 V'ta tutulur, aynı akım CT'yi doldurur; boşalma ≈ 16 kat hızlıdır
    `Bir ir 0 V=V(run)*${clip(`(${n(TL.vrt)}-V(rt,com))/20`, 0, 6e-3)}`,
    'Brt vcc rt I=V(ir)',
    ...schmitt('dis', 'V(ct,com)', TL.lo, TL.hi, TAU, `${RUN}*V(run)`),
    'Bcc vcc ct I=(1-V(dis))*V(ir)*tanh(max(V(vcc,ct)-1,0)/0.2)',
    `Bcd ct com I=V(dis)*V(ir)*${n(TL.kdis)}*tanh(V(ct,com)/0.03)`,
    ...(joint ? [] : toggle()),
    // iki hata yükselteci FEEDBACK ucunda VEYA'lanır; uç 0,7 mA ile aşağı çekilir
    ...errAmp('va1', 'V(p1,m1)', TL.A, TL.gbw, -0.3, 4.7),
    ...errAmp('va2', 'V(p2,m2)', TL.A, TL.gbw, -0.3, 4.7),
    `Bfs vcc fb I=V(run)*${clip(`(${clip(`max(${amp(1)},${amp(2)})`, 0, 4.5)}-V(fb,com))/100`, 0, TL.isrc)}`,
    `Bfk fb com I=V(run)*${n(TL.isink)}*tanh(V(fb,com)/0.1)+(1-V(run))*V(fb,com)*1e-4`,
    // PWM: testere, FEEDBACK − 0,5 V ile DTC + 0,11 V'un büyüğünü geçince çıkış açılır
    `Bth th 0 V=max(max(V(fb,com)-${n(TL.fbOff)},V(dtc,com)+${n(TL.dtOff)}),${n(TL.lo)})`,
    `Bpw pw 0 V=${RUN}*V(run)*${RISING}*${step('V(ct,com)-V(th)', 0.004)}*${step(`${n(TL.hi - 0.01)}-V(th)`, 0.002)}`,
    // OUTPUT CTRL toprakta iki çıkış birlikte, yüksekte (> 2,4 V) sırayla açılır
    ...(joint
      ? [...follow('q1', 'V(pw)', 10e-9), 'Eq2 q2 0 q1 0 1']
      : [`Bpp pp 0 V=${step('V(oc,com)-2.4', 0.02)}`, ...follow('q1', 'V(pw)*(1-V(pp)*V(ff))', 10e-9), ...follow('q2', 'V(pw)*(1-V(pp)*(1-V(ff)))', 10e-9)]),
    ...[1, 2].map((k) => `Bo${k} c${k} e${k} I=V(q${k})*max(V(c${k},e${k})-${n(TL.vce0)},0)/${n(TL.rce)}+1e-7*V(c${k},e${k})`),
    ...['c1', 'e1', 'c2', 'e2'].map((k) => `R${k} ${k} com 1G`),
    ...pinCaps('fb', 'rt', 'ref', 'c1', 'c2'),
  ]);
}

// ================================================================ MC34063A
function mc34063(c, noDrive) {
  return wrap(noDrive ? 'X_MC34063_DRCBOS' : 'X_MC34063', 'swc swe ct com fb vcc ipk drc', [
    '* MC34063A: kapili osilator (0,75 - 1,25 V), 1,25 V karsilastirici, tepe akimi siniri 0,3 V / RSC',
    'Rfb fb com 30Meg',
    'Rct ct com 100Meg',
    'Ripk ipk vcc 100k',
    'Rdrc drc com 1G',
    'Rsw swc swe 10Meg',
    ...uvlo('V(vcc,com)', 2.5, 2.8),
    `Biq vcc com I=(1e-4+V(run)*${n(MC.iq - 1e-4)})*tanh(V(vcc,com))`,
    // osilatör: 20 µA ile dolar, 130 µA ile boşalır; akım sınırında 5 mA ile hızla dolar
    ...schmitt('dis', 'V(ct,com)', MC.lo, MC.hi, TAU, `${RUN}*V(run)`),
    `Bcc vcc ct I=V(run)*(1-V(dis))*(${n(MC.ich)}+V(tr)*${n(MC.iboost)}*tanh(max(${n(MC.hi + 0.02)}-V(ct,com),0)/0.03))*tanh(max(V(vcc,ct)-1,0)/0.2)`,
    `Bcd ct com I=V(run)*V(dis)*${n(MC.idis)}*tanh(V(ct,com)/0.05)`,
    ...latch('tr', `V(q)*${step(`V(vcc,ipk)-${n(MC.vipk)}`, 0.001)}`, 'V(dis)', TAU),
    // karşılaştırıcı mandalı: dolma sırasında FB < 1,25 V olunca açılır, boşalmada kapanır
    ...latch('q', `V(run)*(1-V(dis))*${step(`${n(MC.vref)}-V(fb,com)`, 5e-4)}`, `max(V(dis),1-V(run)*${RUN})`, 10e-9),
    ...(noDrive
      ? []
      : [
          `Bdr drc swe I=V(q)*${clip('(V(drc,swe)-1.3)/60', 0, 0.1)}`,
          `Bsw swc swe I=V(q)*max(V(swc,swe)-${n(MC.vce0)}+${n(MC.vce0 - MC.vce1)}*${step('(V(drc,swe)-1.3)/60-0.004', 2e-4)},0)/${n(MC.rce)}`,
        ]),
    'Csw swe swc 50p',
    ...pinCaps('drc'),
  ]);
}

const BUILD = { lm2575, uc3843: uc384x, tl494, mc34063 };

/**
 * Parçanın alt devresi (yoksa null). Metin parçanın özelliklerinden (tür, benzetim kipi) ve bağlanışından üretilir;
 * uç sırası parça tanımındaki sıradır.
 * @param used (t) => boolean — uç başka bir şeye bağlı mı
 * @param same (a, b) => boolean — iki uç aynı düğümde mi
 * @returns {{ name: string, text: string } | null}
 */
export function smpsSub(c, used = () => true, same = () => false) {
  if (!BUILD[c.type]) return null;
  const text = BUILD[c.type](c, c.type === 'mc34063' ? !used(7) : same(12, 6));
  return { name: text.match(/^\.subckt (\S+)/)[1], text };
}
