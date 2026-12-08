// Seviye 10 — Güç elektroniği
// Pil ve şarj, doğrusal regülatör ile anahtarlamalı düşürücü, MOSFET ile yük sürme, H-köprü ve koruma.
import { lab, withCode, first, comps, rep, I, V, high, hasCode, noError, serialHas, sketch, sym, plot, ARROW_DEF } from './kit.js';

const amp = (x, label) => {
  const a = x.circuit.components.find((c) => c.type === 'ammeter' && c.label === label);
  return a ? Math.abs(rep(x, a)?.I ?? 0) : null;
};

// ------------------------------------------------------------------ 10.3 MOSFET başlangıç kodu

const FAN_CODE = `// Pot (A0) termostat ayarı gibi: yarının üstündeyse fan (MOSFET, pin 9) çalışır.
void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
  digitalWrite(9, LOW);       // açılışta fan kapalı
}

void loop() {
  int ayar = analogRead(A0);
  if (ayar > 512) digitalWrite(9, HIGH);
  else digitalWrite(9, LOW);
  Serial.print("Ayar: ");
  Serial.println(ayar);
  delay(200);
}
`;

// ------------------------------------------------------------------ 10.4 H-köprü

const HB_CODE = `// L298N: ENA→5, IN1→7, IN2→8, IN3→9, IN4→10, ENB→6 (ENA/ENB PWM)
const int ENA = 5, IN1 = 7, IN2 = 8, IN3 = 9, IN4 = 10, ENB = 6;

void motorlar(int sol, int sag) {      // -255 .. 255
  digitalWrite(IN1, sol > 0); digitalWrite(IN2, sol < 0); analogWrite(ENA, abs(sol));
  digitalWrite(IN3, sag > 0); digitalWrite(IN4, sag < 0); analogWrite(ENB, abs(sag));
}

void setup() {
  int p[] = {ENA, IN1, IN2, IN3, IN4, ENB};
  for (int i = 0; i < 6; i++) pinMode(p[i], OUTPUT);
  Serial.begin(9600);
  Serial.println("Ileri");
}

void loop() {
  // GÖREV: robot yerinde dönsün: sol motor geri (-200), sağ motor ileri (200).
  motorlar(200, 200);
  delay(100);
}
`;
const HB_SOL = HB_CODE.replace('  // GÖREV: robot yerinde dönsün: sol motor geri (-200), sağ motor ileri (200).\n  motorlar(200, 200);', '  motorlar(-200, 200);');
const motorI = (x, i) => rep(x, comps(x, 'motor')[i])?.I ?? 0;

// ---------------------------------------------------------------- konu anlatımı: sayılar ve şekiller
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const pct = (v, d = 0) => `%${fmt(v * 100, d)}`;

// 10.1: pil süresi, şarj, güneş bütçesi
const P = (() => {
  // Örnek 1: 18650 ile çalışma süresi
  const cap1 = 3000;
  const i1 = 220;
  const h1 = (cap1 * 0.8) / i1;
  const wh1 = (3.7 * cap1) / 1000;
  // Örnek 2: uygulama düzeneği (5 V, iç direnç 0,08 Ω), boşa yakın pil 3,2 V, 2500 mAh
  const cap2 = 2500;
  const tIdeal = cap2 / 1000 / 1;
  const tReal = tIdeal * 1.25;
  const vb1 = 3.2 + 1 * 0.08;
  const pChip1 = (5 - vb1) * 1;
  const vbH = 3.2 + 0.5 * 0.08;
  const pChipH = (5 - vbH) * 0.5;
  const effChg = vb1 / 5;
  // Örnek 3: güneş paneli bütçesi (simülatörde 1 W, 6 V panel: Isc = 1 / 6 × 1,25 A)
  const isc = (1 / 6) * 1.25;
  const iPanel = 0.2;
  const sunH = 4;
  const iLoad = 20;
  const use = iLoad * 24;
  const harvest = iPanel * 1000 * sunH;
  const harvestWinter = iPanel * 1000 * 2;
  const autonomy = (2000 * 0.8) / use;
  // kendini sına: 10 kΩ Rprog
  const slow = 2000 / 130;
  return { cap1, i1, h1, wh1, cap2, tIdeal, tReal, vb1, pChip1, vbH, pChipH, effChg, isc, iPanel, sunH, iLoad, use, harvest, harvestWinter, autonomy, slow };
})();
// Tipik Li-ion boşalma eğrisi (yaklaşık, d: kullanılan oran) ve simülatörün "gerçekçi boşalma" modeli (3,7 V etiket)
const liionOcv = (d) => 4.2 - 0.15 * (1 - Math.exp(-d * 12)) - 0.45 * d - 0.6 * Math.exp(-(1 - d) * 18);
const simOcv = (d) => {
  const soc = 1 - d;
  return 3.7 * (soc > 0.08 ? 0.86 + 0.14 * soc : (0.86 + 0.14 * 0.08) * (soc / 0.08));
};
const tpI = (vb, iset) => iset * Math.tanh(Math.max(0, 4.2 - vb) / 0.15);

// 10.2: doğrusal ve buck
const G = (() => {
  // Örnek 1: 9 V → 5 V, 0,3 A, R_θJA = 65 °C/W
  const p1 = (9 - 5) * 0.3;
  const eff1 = 5 / 9;
  const dT1 = p1 * 65;
  const tj1 = 25 + dT1;
  // Örnek 2: 12 V → 5 V, 1 A
  const plin2 = (12 - 5) * 1;
  const pout2 = 5 * 1;
  const pin2 = pout2 / 0.85;
  const iin2 = pin2 / 12;
  const ploss2 = pin2 - pout2;
  const duty2 = 5 / 12;
  // Örnek 3: 7,4 V 2000 mAh paket → 3,3 V, 200 mA; I_q = 5 mA
  const iLdo = 200 + 5;
  const hLdo = 1600 / iLdo;
  const iBuck = ((3.3 * 0.2) / (0.85 * 7.4)) * 1000 + 5;
  const hBuck = 1600 / iBuck;
  return { p1, eff1, dT1, tj1, plin2, pout2, pin2, iin2, ploss2, duty2, iLdo, hLdo, iBuck, hBuck };
})();

// 10.3: MOSFET
const M = (() => {
  const vg = (5 * 10000) / (10000 + 220);
  const ipk = (5 / 220) * 1000;
  const ipd = (5 / 10220) * 1000;
  const rSim = 1 / (10 * (vg - 2)); // simülatörün kare yasası modeli (IRLZ44N: eşik 2 V, k = 10)
  const p3 = 3 * 3 * 0.025;
  const dT3 = p3 * 62;
  const p10 = 10 * 10 * 0.025;
  const dT10 = p10 * 62;
  return { vg, ipk, ipd, rSim, p3, dT3, p10, dT10 };
})();

// 10.4: PWM ve sürücü kaybı
const H = (() => {
  const d1 = 180 / 255;
  const v1 = 12 * d1;
  const half = Math.round(255 * 0.5);
  // Örnek 2: simülatörde L298N anahtarı 1,6 Ω, motor 20 Ω
  const rL = 20 + 2 * 1.6;
  const iL = 12 / rL;
  const vmL = iL * 20;
  const pL = iL * iL * 3.2;
  const effL = vmL / 12;
  const iM = 12 / 20.5;
  const pM = iM * iM * 0.5;
  const effM = 20 / 20.5;
  const dPlot = 100 / 255;
  return { d1, v1, half, rL, iL, vmL, pL, effL, iM, pM, effM, dPlot };
})();
const pwmPts = (() => {
  const pts = [];
  for (let k = 0; k < 3; k++) pts.push([k, 0], [k, 12], [k + H.dPlot, 12], [k + H.dPlot, 0], [k + 1, 0]);
  return pts;
})();

// 10.5: koruma
const K = (() => {
  const iN = 1.2;
  const lo = iN * 1.5;
  const hi = iN * 2;
  const fuse = [1, 1.5, 2, 2.5, 3, 4].find((f) => f >= lo && f <= hi);
  const ratio = 20 / fuse;
  // Örnek 2: 6 V paket, 2 A
  const pD = 0.7 * 2;
  const pS = 0.35 * 2;
  const vP = 0.05 * 2;
  const pP = 2 * 2 * 0.05;
  // Örnek 3: uygulamadaki kısa devre (pil 0,3 Ω, sigorta 0,05 Ω, ampermetre 0,01 Ω, anahtar 1 mΩ, 5 kablo × 1 mΩ)
  const rSc = 0.3 + 0.05 + 0.01 + 0.001 + 5 * 0.001;
  const iSc = (9 - 1) / rSc;
  const pBat = iSc * iSc * 0.3;
  return { iN, lo, hi, fuse, ratio, pD, pS, vP, pP, rSc, iSc, pBat };
})();
const vSketch = (s, x, y) => `<g transform="rotate(90 ${x} ${y})">${s}</g>`;
const coil = (x, y, n = 4) => `<path class="sk-s" d="M${x} ${y}${' a6 6 0 0 1 12 0'.repeat(n)}"/>`;

export const L10 = [
  // ------------------------------------------------------------------ 10.1
  {
    id: 'l10-pil',
    level: 10,
    title: '10.1 Pil kapasitesi ve Li-ion şarj (TP4056)',
    tagline: 'Ne kadar dayanır, nasıl dolar?',
    duration: '20 dk',
    parts: ['Güç kaynağı (5 V, USB)', 'TP4056', 'Li-ion pil', 'Ampermetre'],
    goals: ['mAh’den çalışma süresi hesaplamak', 'Li-ion şarjının sabit akım / sabit gerilim evrelerini anlamak', 'Şarj akımını ayarlamak'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Telefonun “%20 kaldı” dediğinde pilde kalan yükü tahmin ediyor. Taşınabilir bir proje yaparken aynı soruları sen soracaksın: bu pil devremi kaç saat çalıştırır, kaç saatte dolar ve dolarken güvende miyim?' },
      { h: 'Kapasite: mAh' },
      { p: 'Pilin kapasitesi **mAh** (miliamper-saat) ile verilir: 2000 mAh’lik pil 100 mA’i yaklaşık 20 saat, 1 A’i 2 saat verebilir. Gerçekte yüksek akımda kapasite düşer ve pil hiçbir zaman tam 0’a kadar kullanılmaz; hesapta **%80** pay bırakılır.' },
      { p: 'Neden akım çarpı süre? Akım, saniyede geçen yük miktarıdır; süreyle çarpınca toplam yükü bulursun. 1 mAh, 1 mA’in 1 saatte taşıdığı yüktür (3,6 coulomb). Pili bir **su deposu** gibi düşün: kapasite hacim, akım musluktan akan debi. Benzetme iki yerde bozulur: depo boşaldıkça basınç (gerilim) düşer ve musluğu çok açarsan (yüksek akım) alabildiğin toplam miktar azalır.' },
      { formula: 't (saat) = kapasite (mAh) / akım (mA) × 0,8', where: 'Enerji: Wh = V × Ah. 3,7 V 2000 mAh = 7,4 Wh.' },
      { p: 'Farklı gerilimdeki pilleri mAh ile değil **enerjiyle** (Wh) karşılaştır: 3,7 V 2000 mAh ile 1,5 V 2000 mAh aynı yükü taşır, ama ilki yaklaşık 2,5 kat enerji depolar.' },
      { fig: plot({ series: [{ fn: liionOcv, label: 'tipik Li-ion (yaklaşık)' }, { fn: simOcv, label: 'simülatör, 3,7 V etiket', dash: true }], x0: 0, x1: 1, y0: 2.8, y1: 4.3, xlabel: 'Kullanılan kapasite (0 = dolu, 1 = boş)', ylabel: 'Pil gerilimi (V)', hlines: [{ y: 3.7, label: 'nominal 3,7 V' }] }), caption: 'Li-ion hücre dolu iken 4,2 V’tur, boşalmanın büyük bölümünde 3,6–3,9 V arasında yavaşça iner, sonunda hızla çöker. 3,7 V, bu eğrinin ortalamasıdır (nominal gerilim). Kesik çizgi, simülatörün “gerçekçi boşalma” modelidir: etiket geriliminden başlayan basit bir doğru ve en sonda çöküş.' },
      { h: 'Li-ion nasıl şarj edilir? (CC/CV)' },
      { p: 'Boş pile doğrudan 4,2 V bağlarsan, aradaki gerilim farkı pilin küçük iç direncinden çok büyük bir akım geçirir. Bu yüzden şarj iki evrelidir. **Sabit akım (CC)** evresinde şarj devresi akımı ayarlanan değerde tutar, pilin gerilimi yavaşça yükselir. Gerilim 4,2 V’a ulaşınca **sabit gerilim (CV)** evresi başlar: gerilim 4,2 V’ta tutulur, pilin iç gerilimi hedefe yaklaştıkça fark ve dolayısıyla akım kendiliğinden azalır.' },
      { fig: plot({ series: [{ fn: (t) => (t < 60 ? 1 : Math.exp(-(t - 60) / 25)), label: 'akım (A)' }, { fn: (t) => (t < 60 ? 3.2 + t / 60 : 4.2) / 4.2, label: 'gerilim (÷4,2 V)', dash: true }], x0: 0, x1: 150, y0: 0, y1: 1.1, xlabel: 'Süre (dk)', ylabel: 'oran' }), caption: 'Önce sabit akım (CC) ile gerilim 4,2 V’a çıkar, sonra sabit gerilim (CV) evresinde akım azalır; ~%10’a düşünce şarj biter.' },
      { list: ['TP4056 bu işi tek çipte yapar: 5 V USB girişi, 4,2 V ± %1 bitiş gerilimi.', 'Şarj akımı **Rprog** direnciyle seçilir: 1,2 kΩ → 1 A, 10 kΩ → 130 mA.', 'Korumalı modüller pili 2,5 V altına inmekten ve kısa devreden de korur.'] },
      { table: { head: ['Rprog', 'Şarj akımı', '2000 mAh pil için'], rows: [['1,2 kΩ', '1 A', '0,5C'], ['2,4 kΩ', '0,5 A', '0,25C'], ['10 kΩ', '130 mA', '0,065C']] } },
      { p: '**C oranı**, akımı kapasiteye göre anlatır: 1C, pili 1 saatte boşaltacak (ya da dolduracak) akımdır. TP4056 **doğrusal** (lineer) bir şarj çipidir: 5 V ile pil gerilimi arasındaki fark, şarj akımıyla çarpılıp çipte ısıya dönüşür.' },
      { fig: plot({ series: [{ fn: (v) => tpI(v, 1), label: 'ayar 1 A' }, { fn: (v) => tpI(v, 0.5), label: 'ayar 0,5 A' }], x0: 3, x1: 4.3, y0: 0, y1: 1.1, xlabel: 'Pil uçlarındaki gerilim (V)', ylabel: 'Şarj akımı (A)', vlines: [{ x: 4.2, label: '4,2 V' }] }), caption: 'Simülatördeki TP4056 modeli: pile giden akım yalnız pil uçlarındaki gerilime bağlıdır. Yaklaşık 3,9 V’a kadar ayara yakındır, sonra yumuşakça azalır ve 4,2 V’ta sıfır olur. Gerçek çipte CC’den CV’ye geçiş daha keskindir.' },
      { example: { title: 'Örnek 1: 18650 ile çalışma süresi', q: `${P.cap1} mAh, 3,7 V’luk bir 18650 pil ortalama ${P.i1} mA çeken bir ESP32 projesini besliyor. %80 kullanılabilir kapasiteyle kaç saat çalışır, pilde kaç Wh enerji var?`, given: [`kapasite ${P.cap1} mAh`, `I = ${P.i1} mA`, 'V = 3,7 V'], steps: [`Kullanılabilir kapasite: ${P.cap1} × 0,8 = ${P.cap1 * 0.8} mAh.`, `Süre: ${P.cap1 * 0.8} / ${P.i1} = ${fmt(P.h1, 1)} saat.`, `Enerji: 3,7 V × ${fmt(P.cap1 / 1000, 0)} Ah = ${fmt(P.wh1, 1)} Wh.`, 'Enerjiyle hesap, araya regülatör girdiğinde işe yarar: yükün gücünü bilirsen gerilim dönüşümünden bağımsız olarak süreyi bulursun.'], result: `Yaklaşık ${fmt(P.h1, 1)} saat; pilde ${fmt(P.wh1, 1)} Wh enerji var.`, verify: [P.h1, 10.909, 0.001] } },
      { example: { title: 'Örnek 2: şarj süresi ve TP4056’nın ısısı', q: `Uygulamadakine benzer bir düzenek: 5 V USB, 1 A’e ayarlı TP4056 ve iç direnci 0,08 Ω olan bir pil. Bu kez pil ${fmt(P.cap2 / 1000, 1)} Ah ve boşa yakın, 3,2 V. Boştan kabaca kaç saatte dolar? Şarjın başında çipte kaç W ısı oluşur?`, given: ['V_giriş = 5 V', 'I_şarj = 1 A', 'pil 3,2 V, 0,08 Ω', `kapasite ${P.cap2} mAh`], steps: [`Kayıpsız süre: ${fmt(P.cap2 / 1000, 1)} Ah / 1 A = ${fmt(P.tIdeal, 1)} saat.`, `CV evresinde akım azaldığı için süre uzar; kaba kural %25 eklemektir: ${fmt(P.tIdeal, 1)} × 1,25 ≈ ${fmt(P.tReal, 1)} saat.`, `Pil uçlarındaki gerilim, iç dirençte düşen kısımla birlikte: 3,2 + 1 × 0,08 = ${fmt(P.vb1)} V.`, `Çipteki ısı: (5 − ${fmt(P.vb1)}) × 1 = ${fmt(P.pChip1)} W. Şarjın verimi yalnız ${fmt(P.vb1)} / 5 ≈ ${pct(P.effChg)}.`, `Aynı pil 0,5 A ile: (5 − ${fmt(P.vbH)}) × 0,5 = ${fmt(P.pChipH)} W. Akımı yarıya indirmek ısıyı yarıdan fazla azaltır.`], result: `Yaklaşık ${fmt(P.tReal, 1)} saatte dolar; boş pilde çip başta ${fmt(P.pChip1)} W ısıtır. Simülatör 1,5 W’ın üstünde TP4056 için ısınma uyarısı gösterir.`, verify: [P.pChip1, 1.72, 0.001] } },
      { example: { title: 'Örnek 3: güneş paneliyle enerji bütçesi', q: `Bahçedeki bir sensör 3,7 V, 2000 mAh’lik Li-ion pilden ortalama ${P.iLoad} mA çekiyor. 1 W, 6 V’luk bir panel tam güneşte (1000 W/m²) diyot üzerinden pile yaklaşık ${fmt(P.iPanel, 1)} A veriyor. Günde ${P.sunH} saatlik eşdeğer tam güneşle bütçe tutar mı? Hiç güneş olmazsa pil kaç gün dayanır?`, given: [`I_yük = ${P.iLoad} mA`, `I_panel ≈ ${fmt(P.iPanel, 1)} A`, `${P.sunH} saat eşdeğer tam güneş`, 'kapasite 2000 mAh'], steps: ['**Eşdeğer tam güneş saati**, günün bütün ışığını 1000 W/m²’lik saatlere çevirir. Panel akımı ışık şiddetiyle orantılı olduğu için doğrudan çarpılabilir.', `Günlük tüketim: ${P.iLoad} mA × 24 saat = ${P.use} mAh.`, `Günlük üretim: ${P.iPanel * 1000} mA × ${P.sunH} saat = ${P.harvest} mAh. Fark +${P.harvest - P.use} mAh: güneşli günlerde pil dolar.`, `Kışın günde 2 saatlik eşdeğer güneşte üretim ${P.harvestWinter} mAh’e iner ve tüketimin altında kalır: bütçe eksiye döner.`, `Güneşsiz dayanma: 2000 × 0,8 / ${P.use} = ${fmt(P.autonomy, 1)} gün.`], result: `Yazın bütçe artıda (+${P.harvest - P.use} mAh/gün), kışın eksiye döner. Pil güneşsiz yaklaşık ${fmt(P.autonomy, 1)} gün dayanır.`, verify: [P.autonomy, 3.333, 0.001] } },
      { box: 'warn', text: 'Li-ion pili 4,2 V’un üstüne şarj etmek, kısa devre etmek ya da delmek yangına yol açabilir. Daima koruma devreli pil ya da modül kullan; şişmiş pili hemen kullanmayı bırak.' },
      { box: 'warn', text: 'Paneli yalnız bir diyotla pile bağlamak şarjı 4,2 V’ta durdurmaz: güneşli bir haftada pil aşırı dolar. Gerçek projede panel ile pil arasına uygun bir şarj denetleyicisi koy.' },
      { box: 'tip', text: 'Kural: şarj akımı en fazla **1C** (2000 mAh pil için 2 A). Daha düşük akım (0,5C) pil ömrünü uzatır.' },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: '3,7 V’u “dolu pil gerilimi” sanmak: dolu Li-ion 4,2 V’tur, 3,7 V boşalma boyunca ortalamadır. Ayrıca seri bağlı iki pilde mAh toplanmaz, gerilim toplanır; mAh paralel bağlantıda toplanır.' },
      { box: 'mistake', text: 'TP4056 modülünde pili OUT uçlarına, yükü B uçlarına bağlamak. Pil B+/B− uçlarına, yük OUT+/OUT− uçlarına gelir; koruma devresi bu ikisinin arasındadır.' },
      { box: 'note', title: 'Simülatörde', text: 'Uygulamadaki pilde “gerçekçi boşalma” kapalıdır: pil, iç dirençli sabit bir kaynaktır ve şarj olurken gerilimi kendiliğinden yükselmez. Dolmuş pili bu yüzden gerilimini 4,2 V yaparak taklit edersin. Ayar açılınca simülatör çekilen yükü sayar (doluluk yüzdesi), gerilimi yukarıdaki kesik çizgi gibi düşürür, iç direnci artırır; şarj edilebilir modelde şarj akımı doluluğu artırır. Yüksek akımda kapasite kaybı, sıcaklık, yaşlanma ve TP4056’nın 2,9 V altındaki düşük akımlı ön şarj evresi modellenmez. Her kablo 1 mΩ’dur.' },
      { recap: ['Süre (saat) ≈ kapasite (mAh) × 0,8 / akım (mA); farklı gerilimleri Wh = V × Ah ile karşılaştır.', 'Li-ion şarjı: önce sabit akım (CC), 4,2 V’ta sabit gerilim (CV); akım ayarın onda birine inince biter.', 'TP4056’da akımı Rprog seçer; 0,5C–1C arası pile uygundur.', 'TP4056 doğrusal çalışır: (V_giriş − V_pil) × I kadar ısı üretir.', 'Güneş bütçesi: günlük üretim (akım × eşdeğer güneş saati) günlük tüketimi geçmeli; güneşsiz günler için pil payı bırak.', 'Li-ion pil 4,2 V’u aşmamalı ve kısa devre edilmemeli; korumalı pil ya da modül kullan.'] },
      { check: [{ q: '1,5 V 2500 mAh bir AA pil mi, 3,7 V 1000 mAh bir Li-ion mu daha çok enerji depolar?', a: `AA: 1,5 × 2,5 = ${fmt(1.5 * 2.5)} Wh; Li-ion: 3,7 × 1 = ${fmt(3.7)} Wh. Neredeyse eşit: mAh tek başına enerjiyi söylemez.` }, { q: 'CV evresinde akım neden kendiliğinden azalır?', a: 'Şarj devresi pil uçlarını 4,2 V’ta tutar. Pilin iç gerilimi yükseldikçe 4,2 V ile arasındaki fark küçülür; iç dirençten geçen akım bu farkla orantılı olduğu için azalır.' }, { q: '10 kΩ Rprog ile 2000 mAh pil boştan kabaca kaç saatte dolar?', a: `130 mA ile kayıpsız 2000 / 130 ≈ ${fmt(P.slow, 1)} saat; CV payıyla ${fmt(P.slow * 1.25, 0)} saat civarı. Güvenli ama çok yavaş.` }, { q: 'TP4056’yı 5 V yerine 9 V ile beslersen ne olur?', a: 'Çipin çalışma aralığı (4,5–5,5 V) aşılır; ayrıca doğrusal çalıştığı için ısı (9 − V_pil) × I olur ve birkaç kat artar. Modül bozulabilir.' }, { q: 'Güneşli sensörün pili iki bulutlu günde bitti. Bütçede neleri değiştirebilirsin?', a: 'Tüketimi azaltmak (uyku modu), pil kapasitesini büyütmek ya da daha güçlü panel seçmek. Güneşsiz dayanma = kullanılabilir kapasite / günlük tüketim.' }] },
    ],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 5, internalR: 0.05 }, -10, 0, 1);
      const ch = L.add('tp4056', { iset: 1 }, -3, 0);
      const am = L.add('ammeter', {}, 3, -4);
      const b = L.add('battery', { voltage: 3.6, internalR: 0.08 }, 8, 0, 1);
      L.wire(L.T(ps, '+'), L.T(ch, 'IN+'), 'red');
      L.wire(L.T(ps, '−'), L.T(ch, 'IN−'), 'black');
      L.wire(L.T(ch, 'B+'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(b, '+'), 'red');
      L.wire(L.T(ch, 'B−'), L.T(b, '−'), 'black');
      return L.c;
    },
    setupText: '5 V (USB) → **TP4056** → ampermetre → Li-ion pil (şu an 3,6 V, yarı dolu). Şarj akımı 1 A’e ayarlı.',
    steps: [
      { kind: 'measure', text: 'Ampermetredeki **şarj akımını** yaz.', unit: 'A', answer: (x) => I(x, first(x, 'ammeter')), tol: 0.05, abs: 0.03, why: 'Pil 4,2 V’tan uzakta: sabit akım (CC) evresi, ~1 A.' },
      { text: 'TP4056’yı seç ve şarj akımını **0,5 A** yap.', hint: 'TP4056 → Şarj akımı (Rprog) → 0,5 A.', check: (x) => { const i = I(x, first(x, 'ammeter')); return first(x, 'tp4056').props.iset === 0.5 && i > 0.4 && i < 0.56; }, why: 'Rprog 2,4 kΩ → 0,5 A: daha yavaş ama pile daha nazik şarj.' },
      { kind: 'calc', text: '2000 mAh’lik pil 0,5 A ile yaklaşık kaç **saatte** dolar? (boştan, kayıpsız)', unit: 'saat', answer: 4, tol: 0.05, why: '2 Ah / 0,5 A = 4 saat (CV evresi yüzünden gerçekte biraz daha uzun).' },
      { text: 'Pilin gerilimini **4,2 V** yap (dolmuş pil): şarj akımı neredeyse sıfıra insin.', check: (x) => first(x, 'battery').props.voltage >= 4.15 && I(x, first(x, 'ammeter')) < 0.05, why: 'CV evresinin sonu: gerilim hedefte, akım düştü → şarj bitti (mavi LED).' },
      { kind: 'calc', text: 'Bu pil (3,7 V, 2000 mAh) 150 mA çeken bir devreyi %80 kullanımla kaç **saat** besler?', unit: 'saat', answer: (2000 / 150) * 0.8, tol: 0.05, why: '2000 / 150 × 0,8 ≈ 10,7 saat.' },
    ],
    quiz: [
      { q: '3000 mAh pil 300 mA çeken devreyi (kayıpsız) kaç saat besler?', options: ['1', '3', '10', '30'], answer: 2, explain: '3000 / 300 = 10 saat.' },
      { q: 'Li-ion şarjının iki evresi?', options: ['AC/DC', 'Sabit akım, sonra sabit gerilim', 'Hızlı, sonra yavaş deşarj', 'PWM/PFM'], answer: 1, explain: 'CC → CV.' },
      { q: 'Tek hücre Li-ion için şarj bitiş gerilimi?', options: ['3,0 V', '3,7 V', '4,2 V', '5,0 V'], answer: 2, explain: '4,2 V (±%1).' },
    ],
    summary: ['Süre ≈ mAh / mA × 0,8.', 'Li-ion: CC (sabit akım) → CV (4,2 V) → akım düşünce biter.', 'TP4056’da akım Rprog ile seçilir.', 'Korumasız Li-ion pil tehlikelidir.'],
  },

  // ------------------------------------------------------------------ 10.2
  {
    id: 'l10-regulator',
    level: 10,
    title: '10.2 Doğrusal regülatör mü, anahtarlamalı düşürücü mü?',
    tagline: 'Verim ve ısı',
    duration: '25 dk',
    parts: ['Güç kaynağı (12 V)', '7805', 'LM2596 (buck)', '2 × ampermetre', '2 × 20 Ω yük'],
    goals: ['Doğrusal regülatörün fazla gerilimi ısıya çevirdiğini görmek', 'Buck dönüştürücünün giriş akımının daha az olduğunu ölçmek', 'Verim hesaplamak'],
    theory: [
      { h: 'Doğrusal regülatör (7805, AMS1117)' },
      { p: 'Doğrusal regülatör, giriş ile çıkış arasına **ayarlı bir direnç** gibi davranan bir transistör koyar. Çıkış akımı neyse giriş akımı da odur; aradaki gerilim farkı **ısıya** dönüşür.' },
      { formula: 'P_ısı = (V_giriş − V_çıkış) × I     η = V_çıkış / V_giriş', where: '12 V → 5 V, 0,25 A: ısı = 7 × 0,25 = 1,75 W, verim ≈ %42.' },
      { h: 'Anahtarlamalı düşürücü (buck, LM2596)' },
      { p: 'Buck dönüştürücü bir transistörü saniyede on binlerce kez açıp kapar; bobin ve kondansatör bu darbeleri düzgün DC’ye çevirir. Enerji ısıya değil çıkışa aktarılır: verim **%80–95**. Giriş gücü ≈ çıkış gücü / verim olduğundan **giriş akımı çıkıştan azdır**.' },
      { fig: sketch(`${ARROW_DEF}${sym.box(60, 60, 70, 36, '12 V')}${sym.box(190, 60, 90, 36, 'anahtar+L+C')}${sym.box(320, 60, 70, 36, '5 V yük')}${sym.arrow(97, 60, 143, 60, '')}${sym.arrow(237, 60, 283, 60, '')}${sym.text(190, 110, 'P_giriş ≈ P_çıkış / η', 'sk-t')}`, 380, 125) },
      { table: { head: ['', 'Doğrusal (7805)', 'Buck (LM2596)'], rows: [['Verim (12→5 V)', '~%42', '~%85'], ['Isı', 'Yüksek (soğutucu gerekir)', 'Düşük'], ['Gürültü', 'Çok temiz', 'Anahtarlama dalgalanması'], ['Maliyet / parça', 'Tek parça, ucuz', 'Bobin, diyot, kondansatör']] } },
      { box: 'tip', text: 'Küçük akımlarda ya da giriş–çıkış farkı azken (ör. 5 V → 3,3 V, 50 mA) doğrusal regülatör idealdir. Pil ile çalışan ya da büyük fark/akım olan tasarımlarda buck seç.' },
    ],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 12, internalR: 0.01 }, -12, 0, 1);
      const a1 = L.add('ammeter', {}, -6, -5);
      a1.label = 'A1';
      const reg = L.add('lm7805', {}, 0, -5);
      const r1 = L.add('resistor', { resistance: 20, ratedPower: 2 }, 7, -5, 1);
      const a2 = L.add('ammeter', {}, -6, 5);
      a2.label = 'A2';
      const buck = L.add('lm2596', { vout: 5 }, 0, 5);
      const r2 = L.add('resistor', { resistance: 20, ratedPower: 2 }, 7, 5, 1);
      L.wire(L.T(ps, '+'), L.T(a1, '+'), 'red');
      L.wire(L.T(a1, '−'), L.T(reg, 'GİRİŞ'), 'red');
      L.wire(L.T(reg, 'ÇIKIŞ'), L.T(r1, 0), 'orange');
      L.wire(L.T(r1, 1), L.T(ps, '−'), 'black');
      L.wire(L.T(reg, 'GND'), L.T(ps, '−'), 'black');
      L.wire(L.T(ps, '+'), L.T(a2, '+'), 'red');
      L.wire(L.T(a2, '−'), L.T(buck, 'IN+'), 'red');
      L.wire(L.T(buck, 'IN−'), L.T(ps, '−'), 'black');
      L.wire(L.T(buck, 'OUT+'), L.T(r2, 0), 'orange');
      L.wire(L.T(r2, 1), L.T(buck, 'OUT−'), 'black');
      return L.c;
    },
    setupText: 'Aynı 12 V kaynaktan iki kol: üstte **7805** (ampermetre A1), altta **LM2596** (A2). İkisi de 5 V’ta 20 Ω’luk yükü (0,25 A) besliyor.',
    steps: [
      { kind: 'measure', text: '7805 kolunun giriş akımını (**A1**) yaz.', unit: 'A', answer: (x) => amp(x, 'A1'), tol: 0.05, abs: 0.01, why: 'Doğrusal regülatörde giriş akımı ≈ çıkış akımı (0,25 A) + birkaç mA.' },
      { kind: 'measure', text: 'Buck kolunun giriş akımını (**A2**) yaz.', unit: 'A', answer: (x) => amp(x, 'A2'), tol: 0.06, abs: 0.01, why: 'P_giriş = 1,25 W / 0,85 ≈ 1,47 W → 1,47 / 12 ≈ 0,12 A: çıkış akımının yarısından az!' },
      { kind: 'calc', text: '7805 üzerinde ısıya dönüşen güç kaç **W**?', unit: 'W', answer: 7 * 0.25, tol: 0.05, why: '(12 − 5) × 0,25 = 1,75 W: soğutucusuz 7805 ~70 °C’ı aşar.' },
      { kind: 'calc', text: '7805 kolunun verimi yüzde kaç?', unit: '%', answer: (5 / 12) * 100, tol: 0.04, why: 'η = 5 / 12 ≈ %42: enerjinin yarıdan fazlası ısı.' },
      { text: 'Kaynağı **24 V** yap: buck’ın giriş akımı (A2) **azalsın**, 7805’inki aynı kalsın.', check: (x) => first(x, 'dcsupply').props.voltage >= 20 && amp(x, 'A2') < 0.09 && amp(x, 'A1') > 0.22, why: 'Buck’ta giriş gücü sabit → gerilim artınca akım azalır. 7805’te akım aynı, ısı ise (24 − 5) × 0,25 = 4,75 W’a çıkar!' },
    ],
    quiz: [
      { q: '9 V’tan 5 V, 0,5 A çeken devre için 7805’in ısı gücü?', options: ['0,5 W', '2 W', '2,5 W', '4,5 W'], answer: 1, explain: '(9 − 5) × 0,5 = 2 W.' },
      { q: 'Buck dönüştürücünün giriş akımı neden çıkıştan azdır?', options: ['Ölçüm hatası', 'Güç korunur: yüksek gerilimde aynı güç için daha az akım', 'Bobin akımı yutar', 'Hep eşittir'], answer: 1, explain: 'P_giriş ≈ P_çıkış / η.' },
      { q: '5 V → 3,3 V, 30 mA’lik sensör için hangisi yeterli ve basit?', options: ['Doğrusal regülatör (AMS1117)', 'Buck', 'Trafo', 'Zener + 1 Ω'], answer: 0, explain: 'Isı yalnızca 1,7 × 0,03 = 51 mW.' },
    ],
    summary: ['Doğrusal: I_giriş = I_çıkış, fark gerilim × akım = ısı.', 'Buck: verim %80–95, giriş akımı daha az.', 'Seçim: akım, gerilim farkı, gürültü, maliyet.'],
  },

  // ------------------------------------------------------------------ 10.3
  {
    id: 'l10-mosfet',
    level: 10,
    title: '10.3 MOSFET ile yük sürme',
    tagline: 'Pinin gücü yetmeyince',
    duration: '25 dk',
    parts: ['Arduino Uno', 'IRLZ44N MOSFET', 'Fan (12 V)', 'Diyot', 'Ampermetre', 'Güç kaynağı (12 V)'],
    goals: ['Lojik seviyeli MOSFET’i anahtar olarak kullanmak', 'Gate direnci ve pull-down’ın görevini anlamak', 'MOSFET üzerindeki ısıyı hesaplamak'],
    theory: [
      { h: 'Neden MOSFET?' },
      { p: 'Arduino pini en fazla ~20 mA verir ve 5 V’tur. 12 V’luk bir fan, LED şerit ya da selenoid için **düşük taraf (low-side) anahtar** kullanılır: yük + beslemeye, MOSFET yükün altına (GND tarafına) konur. Gate’e 5 V gelince MOSFET iletir.' },
      { fig: sketch(`${sym.wire([[200, 15], [200, 35]])}${sym.text(200, 12, '+12 V', 'sk-t')}${sym.box(200, 55, 60, 32, 'FAN')}${sym.wire([[200, 71], [200, 95]])}${sym.box(200, 112, 50, 32, 'D-S')}${sym.ground(200, 128)}${sym.wire([[90, 112], [175, 112]])}${sym.resistor(120, 112, '220 Ω')}${sym.text(60, 116, 'pin 9', 'sk-t')}${sym.text(290, 55, 'diyot ters paralel', 'sk-t')}`, 380, 150), caption: 'Düşük taraf anahtar: yük üstte, MOSFET altta; gate’e seri direnç, gate–GND arası 10 kΩ.' },
      { list: ['**Lojik seviyeli** MOSFET seç (IRLZ44N, “L” harfi): 5 V hatta 3,3 V gate geriliminde tam iletir. IRFZ44N gibi standart modeller 10 V ister ve 5 V’ta ısınır.', '**Gate direnci** (100–220 Ω): açma anındaki akım darbesini sınırlar.', '**Pull-down** (10 kΩ gate–GND): Arduino açılırken pin boştayken yük kendiliğinden çalışmasın.', '**Flyback diyotu:** motor/fan/röle bobinlerinde kapama darbesini söndürür.'] },
      { formula: 'P_MOSFET = I² × R_DS(on)', where: 'IRLZ44N: R_DS(on) ≈ 0,025 Ω. 0,11 A → 0,3 mW; 5 A → 0,6 W.' },
      { box: 'mistake', text: 'MOSFET’i yükün **üstüne** (yüksek taraf) N-kanal olarak koymak çalışmaz: gate’in source’tan yüksek olması gerekir ama source zaten 12 V’a yakındır. Yüksek taraf için P-MOSFET ya da sürücü entegresi kullanılır.' },
      { box: 'tip', text: '`analogWrite` (PWM) ile gate sürülürse fan hızı ya da LED parlaklığı ayarlanır. Motorlarda PWM frekansı duyulabilir vızıltı yaparsa frekansı yükseltmek gerekir.' },
    ],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: FAN_CODE }, -8, 0);
      const pot = L.add('potentiometer', { resistance: 10000, position: 20 }, -8, 9);
      L.wire(L.T(pot, 0), L.T(uno, 'GND'), 'black');
      L.wire(L.T(pot, 2), L.T(uno, '5V'), 'red');
      L.wire(L.T(pot, 1), L.T(uno, 'A0'), 'green');
      const ps = L.add('dcsupply', { voltage: 12, internalR: 0.01 }, 12, -6, 1);
      const am = L.add('ammeter', {}, 6, -8);
      const fan = L.add('fan', {}, 6, -3, 1);
      const d = L.add('diode', {}, 9, -3, 3);
      const q = L.add('nmos', { model: 'IRLZ44N' }, 6, 3);
      const rg = L.add('resistor', { resistance: 220 }, 1, 3);
      const rpd = L.add('resistor', { resistance: 10000 }, 3, 7, 1);
      L.wire(L.T(ps, '+'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(fan, '+'), 'red');
      L.wire(L.T(fan, '−'), L.T(q, 'Drain'), 'blue');
      L.wire(L.T(d, 'Anot'), L.T(fan, '−'), 'blue');
      L.wire(L.T(d, 'Katot'), L.T(fan, '+'), 'red');
      L.wire(L.T(q, 'Source'), L.T(ps, '−'), 'black');
      L.wire(L.T(uno, '9'), L.T(rg, 0), 'orange');
      L.wire(L.T(rg, 1), L.T(q, 'Gate'), 'orange');
      L.wire(L.T(rpd, 0), L.T(q, 'Gate'), 'orange');
      L.wire(L.T(rpd, 1), L.T(q, 'Source'), 'black');
      L.wire(L.T(uno, 'GND'), L.T(ps, '−'), 'black');
      return L.c;
    },
    setupText: 'Pin 9 → 220 Ω → **IRLZ44N** gate (10 kΩ pull-down). Fan 12 V kaynakta, MOSFET altında; fana ters paralel diyot. Potansiyometre yarının üstüne çıkınca program fanı açar. **GND’ler ortak.**',
    steps: [
      { text: 'Potansiyometreyi **%80**’e getir: fan dönsün.', check: (x) => high(x, 9) && I(x, first(x, 'fan')) > 0.08, why: 'Pin 9 HIGH → gate 5 V → MOSFET iletimde → fanın akım yolu GND’ye tamamlandı.' },
      { kind: 'measure', text: 'Ampermetrede fanın çektiği akımı yaz.', unit: 'A', answer: (x) => I(x, first(x, 'ammeter')), tol: 0.06, abs: 0.01, why: 'Fan ~0,11 A çekiyor: Arduino pininin verebileceğinin 5 katından fazla.' },
      { kind: 'calc', text: 'MOSFET üzerindeki ısı kaç **mW**? (R_DS(on) = 0,025 Ω, I = 0,11 A)', unit: 'mW', answer: 0.11 * 0.11 * 0.025 * 1000, tol: 0.05, why: 'I²R = 0,0121 × 0,025 ≈ 0,3 mW: soğutucuya gerek yok.' },
      { kind: 'measure', text: 'MOSFET’i seç: Drain–Source arasındaki gerilim (V_DS) kaç V?', unit: 'V', answer: (x) => V(x, first(x, 'nmos')), tol: 0.5, abs: 0.05, why: 'Tam iletimdeki MOSFET neredeyse kısa devre: V_DS birkaç mV.' },
      { kind: 'predict', text: 'Gate–GND arasındaki 10 kΩ çıkarılsa ve Arduino’ya program yüklenirken pin boşta kalsa?', options: ['Hiçbir şey olmaz', 'Gate yüzer; fan rastgele çalışabilir', 'MOSFET hemen yanar'], answer: 1, why: 'Yüzen gate statik yükle açılabilir: pull-down güvenli varsayılan durum sağlar.' },
      { text: 'Potansiyometreyi **%20**’ye indir: fan dursun.', check: (x) => !high(x, 9) && I(x, first(x, 'fan')) < 0.01, why: 'Gate 0 V → MOSFET kesimde. Diyot, kapanma anındaki ters gerilim darbesini söndürdü.' },
    ],
    quiz: [
      { q: 'Arduino ile 12 V fan sürmek için hangi MOSFET uygundur?', options: ['IRFZ44N (standart)', 'IRLZ44N (lojik seviyeli)', 'Herhangi bir P-MOSFET yüksek tarafta, gate doğrudan pine', 'Hiçbiri'], answer: 1, explain: 'Lojik seviyeli MOSFET 5 V gate’te tam iletir.' },
      { q: '5 A geçen ve R_DS(on) = 0,02 Ω olan MOSFET’in ısısı?', options: ['0,1 W', '0,5 W', '1 W', '5 W'], answer: 1, explain: '25 × 0,02 = 0,5 W.' },
      { q: 'Düşük taraf anahtarlamada MOSFET nereye konur?', options: ['Yük ile + besleme arasına', 'Yük ile GND arasına', 'Gate’e seri', 'Paralel'], answer: 1, explain: 'Yük üstte, MOSFET altta.' },
    ],
    summary: ['Düşük taraf anahtar: yük → MOSFET → GND.', 'Lojik seviyeli MOSFET + 100–220 Ω gate direnci + 10 kΩ pull-down.', 'Isı = I² × R_DS(on).', 'Bobinli yüklerde flyback diyotu şart.'],
  },

  // ------------------------------------------------------------------ 10.4
  {
    id: 'l10-hkopru',
    level: 10,
    title: '10.4 H-köprü: motoru iki yönde sürmek',
    tagline: 'L298N ile robot hareketi',
    duration: '25 dk',
    parts: ['Arduino Uno', 'L298N', '2 × DC motor', 'Güç kaynağı (12 V)'],
    goals: ['H-köprüdeki dört anahtarın yönü nasıl değiştirdiğini anlamak', 'IN ve EN pinleriyle yön ve hız kontrolü yapmak', 'Sürücü kaybını hesaba katmak'],
    theory: [
      { h: 'Neden H?' },
      { p: 'Motorun yönünü değiştirmek için uçlarındaki gerilimin **yönünü** çevirmek gerekir. Dört anahtar H harfi şeklinde dizilir: çapraz iki anahtar kapalıyken akım bir yönde, öbür çapraz çift kapalıyken ters yönde akar.' },
      { fig: sketch(`${sym.wire([[80, 20], [300, 20]])}${sym.wire([[80, 140], [300, 140]])}${sym.text(190, 14, '+V', 'sk-t')}${sym.box(80, 50, 40, 26, 'S1')}${sym.box(300, 50, 40, 26, 'S2')}${sym.box(80, 110, 40, 26, 'S3')}${sym.box(300, 110, 40, 26, 'S4')}${sym.wire([[80, 63], [80, 97]])}${sym.wire([[300, 63], [300, 97]])}${sym.box(190, 80, 60, 30, 'M')}${sym.wire([[80, 80], [160, 80]])}${sym.wire([[220, 80], [300, 80]])}${sym.ground(190, 140)}`, 380, 165), caption: 'S1 + S4 kapalı → ileri; S2 + S3 kapalı → geri. Aynı taraftaki iki anahtar (S1 + S3) asla birlikte kapanmamalı: kısa devre!' },
      { table: { head: ['IN1', 'IN2', 'Motor A'], rows: [['1', '0', 'İleri'], ['0', '1', 'Geri'], ['0', '0', 'Serbest durma'], ['1', '1', 'Fren']] } },
      { p: '**ENA/ENB** pinlerine `analogWrite` ile PWM verilirse ortalama gerilim, dolayısıyla hız ayarlanır: 200/255 ≈ %78.' },
      { box: 'warn', text: 'L298N eski bipolar transistörler kullanır: içinde **~2 V** kaybolur ve ısınır. 12 V kaynakla motora ~10 V ulaşır. Pille çalışan robotlarda TB6612FNG gibi MOSFET’li sürücüler daha verimlidir.' },
      { box: 'life', text: 'Robot süpürgeler, RC arabalar, elektrikli kapı ve perde motorları H-köprüyle iki yönde sürülür.' },
    ],
    setup: () => withCode('L298N ile iki motor', HB_CODE),
    setupText: 'L298N: ENA 5, IN1 7, IN2 8, IN3 9, IN4 10, ENB 6. İki motor 12 V kaynaktan sürülüyor; şu an ikisi de **ileri** dönüyor.',
    steps: [
      { kind: 'observe', text: 'İki motorun da aynı yönde döndüğünü gör (akım okları aynı yönde).', why: 'IN1=1, IN2=0 ve IN3=1, IN4=0: iki köprü de “ileri” çaprazında.' },
      { kind: 'calc', text: '`analogWrite(ENA, 200)` için doluluk oranı yüzde kaç?', unit: '%', answer: (200 / 255) * 100, tol: 0.03, why: '200 / 255 ≈ %78.' },
      { kind: 'calc', text: '12 V kaynak, L298N kaybı 2 V. %78 doluluk oranında motora düşen ortalama gerilim kaç V?', unit: 'V', answer: 10 * (200 / 255), tol: 0.06, why: '(12 − 2) × 0,78 ≈ 7,8 V.' },
      { text: '**Kod görevi:** robot yerinde dönsün: **sol motor geri** (`-200`), **sağ motor ileri** (`200`).', code: true, solution: HB_SOL, check: (x) => { const a = motorI(x, 0); const b = motorI(x, 1); return Math.abs(a) > 0.1 && Math.abs(b) > 0.1 && Math.sign(a) !== Math.sign(b) && noError(x); }, why: 'Sol köprünün çaprazı değişti (IN1=0, IN2=1): akım ters yönde aktı.' },
      { kind: 'predict', text: 'Hatalı kodla IN1 = 1 ve IN2 = 1 olursa motor ne yapar?', options: ['Tam hızla döner', 'Frenler (iki ucu aynı potansiyelde)', 'Köprü yanar'], answer: 1, why: 'L298N’de iki giriş birden 1 olunca motor uçları kısa devre edilir: hızlı fren. Sürücü kısa devreyi kendi içinde engeller.' },
    ],
    quiz: [
      { q: 'H-köprüde motor yönünü ne değiştirir?', options: ['Gerilimin büyüklüğü', 'Hangi çapraz anahtar çiftinin kapalı olduğu', 'PWM frekansı', 'Motorun direnci'], answer: 1, explain: 'Çapraz çift akım yönünü belirler.' },
      { q: 'L298N’de hız hangi pinle ayarlanır?', options: ['IN1', 'ENA (PWM)', 'GND', '5V'], answer: 1, explain: 'Enable pinine PWM.' },
      { q: 'Aynı taraftaki üst ve alt anahtar birlikte kapanırsa?', options: ['Motor hızlanır', 'Kaynak kısa devre olur (shoot-through)', 'Motor ters döner', 'Bir şey olmaz'], answer: 1, explain: 'Besleme doğrudan toprağa bağlanır.' },
    ],
    summary: ['H-köprü: 4 anahtar, çapraz çiftler yönü belirler.', 'IN pinleri yön, EN (PWM) hız.', 'L298N ~2 V kayıp; MOSFET’li sürücüler daha verimli.'],
  },

  // ------------------------------------------------------------------ 10.5
  {
    id: 'l10-koruma',
    level: 10,
    title: '10.5 Koruma: sigorta, ters polarite ve akım ölçümü',
    tagline: 'Devreni kazalardan koru',
    duration: '20 dk',
    parts: ['Pil (9 V)', 'Sigorta (0,5 A)', 'Diyot', 'LED', 'Anahtar'],
    goals: ['Sigortanın aşırı akımda devreyi kestiğini görmek', 'Ters polarite koruma diyotunun bedelini hesaplamak', 'Akım ölçerek arıza teşhisi yapmak'],
    theory: [
      { h: 'Neler ters gidebilir?' },
      { list: ['**Kısa devre:** bir kablo ya da hatalı bağlantı kaynağı doğrudan toprağa bağlar; çok büyük akım kabloları ısıtır, pili yakar.', '**Ters bağlantı:** pil ya da adaptör ters takılır; entegreler, elektrolitik kondansatörler zarar görür.', '**Aşırı gerilim / darbe:** bobinli yükler, ESD, şebeke dalgalanması.'] },
      { h: 'Sigorta' },
      { p: 'Sigorta, belirli bir akımın üstünde **eriyen** ince bir teldir. Değeri normal çalışma akımının **1,5–2 katı** seçilir: normal akımda dayanır, kısa devrede hemen atar. Kendiliğinden düzelen **PTC (polyfuse)** sigortalar küçük cihazlarda yaygındır.' },
      { h: 'Ters polarite koruması' },
      { p: 'En basit yöntem girişe **seri diyot** koymaktır: ters bağlantıda akım geçmez. Bedeli diyotun **~0,7 V** düşümü ve bu düşümün ısısıdır. Düşüm sorun olursa Schottky diyot (~0,3 V) ya da P-MOSFET ile neredeyse kayıpsız koruma yapılır.' },
      { formula: 'P_diyot = V_D × I', where: '1N4007, 0,7 V × 0,5 A = 0,35 W.' },
      { box: 'tip', text: 'Akım ölçmek arıza teşhisinin en hızlı yoludur: devre normalden çok fazla akım çekiyorsa bir yerde kısa devre, hiç çekmiyorsa kopukluk vardır. ACS712 gibi Hall etkili sensörler akımı devreyi kesmeden ölçer.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9, internalR: 0.3 }, -10, 0, 1);
      const f = L.add('fuse', { rating: 0.5 }, -5, -6);
      const d = L.add('diode', {}, 0, -6);
      const am = L.add('ammeter', {}, 5, -6);
      const r = L.add('resistor', { resistance: 470 }, 9, -2, 1);
      const led = L.add('led', { color: 'green' }, 9, 4, 1);
      const sw = L.add('switch', { closed: false }, 3, 2, 1);
      L.wire(L.T(b, '+'), L.T(f, 0), 'red');
      L.wire(L.T(f, 1), L.T(d, 'Anot'), 'red');
      L.wire(L.T(d, 'Katot'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(led, 'Anot'), 'orange');
      L.wire(L.T(led, 'Katot'), L.T(b, '−'), 'black');
      L.wire(L.T(sw, 0), L.T(am, '−'), 'yellow');
      L.wire(L.T(sw, 1), L.T(b, '−'), 'black');
      L.note('Anahtar = "kısa devre kazası"', 3, 8);
      return L.c;
    },
    setupText: '9 V pil → **0,5 A sigorta** → **ters polarite diyotu** → ampermetre → 470 Ω + LED. Sağdaki anahtar kapanırsa yükü kısa devre eder (bir kaza gibi).',
    steps: [
      { kind: 'measure', text: 'Normal çalışmada ampermetredeki akımı yaz (mA).', unit: 'mA', answer: (x) => I(x, first(x, 'ammeter')) * 1000, tol: 0.06, abs: 0.3, why: '(9 − 0,7 − 2,1) / 470 ≈ 13 mA: sigorta değerinin çok altında.' },
      { kind: 'calc', text: 'Koruma diyotu bu akımda (13 mA, 0,7 V) kaç **mW** harcıyor?', unit: 'mW', answer: 0.7 * 13, tol: 0.08, why: '0,7 × 13 ≈ 9 mW: küçük ama pil ömründen yiyen bir bedel.' },
      { text: 'Kısa devre anahtarını **kapat**: sigorta atsın.', check: (x) => first(x, 'fuse').props.blown === true, why: 'Kısa devre akımı (9 V / ~0,3 Ω iç direnç → amperler) 0,5 A’i aştı: sigorta eridi, pil ve kablolar korundu.' },
      { kind: 'predict', text: 'Sigorta attıktan sonra anahtarı açarsan LED yanar mı?', options: ['Evet, hemen', 'Hayır, sigorta değiştirilmeli', 'Yarım parlaklıkta'], answer: 1, why: 'Eriyen sigorta açık devredir. (PTC sigorta soğuyunca kendiliğinden düzelirdi.)' },
      { text: 'Kısa devreyi gider (**anahtarı aç**) ve sigortayı **yenile**: LED yeniden yansın.', hint: 'Sigortayı seç → “Sigortayı değiştir” düğmesi.', check: (x) => !first(x, 'switch').props.closed && !first(x, 'fuse').props.blown && I(x, first(x, 'led')) > 0.005, why: 'Önce arızayı gider, sonra sigortayı değiştir: aksi hâlde yeni sigorta da atar.' },
    ],
    quiz: [
      { q: 'Normalde 0,4 A çeken cihaz için uygun sigorta?', options: ['0,1 A', '0,5–0,8 A', '10 A', 'Sigorta gerekmez'], answer: 1, explain: 'Normal akımın 1,5–2 katı.' },
      { q: 'Ters polarite için seri diyotun dezavantajı?', options: ['Pahalı', '~0,7 V gerilim kaybı ve ısı', 'Akımı artırır', 'Hiçbiri'], answer: 1, explain: 'Diyot düşümü; Schottky ya da P-MOSFET daha az kayıplıdır.' },
      { q: 'Devre normalden çok fazla akım çekiyorsa en olası arıza?', options: ['Kopuk kablo', 'Bir yerde kısa devre', 'Pil dolu', 'LED ters'], answer: 1, explain: 'Fazla akım → kısa devre/aşırı yük.' },
    ],
    summary: ['Sigorta: normal akımın 1,5–2 katı; arızayı gidermeden değiştirme.', 'Seri diyot ters bağlantıya karşı korur (0,7 V bedel).', 'Akım ölçümü arıza teşhisinin anahtarıdır.'],
  },
];

void serialHas;
void hasCode;
