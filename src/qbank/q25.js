// Soru Bankası — Seviye 25: Elektrik makineleri
// Bütün sayılar aşağıdaki sabitlerden hesaplanır; verify ikinci bir yoldan (primere indirgeme, güç dengesi, mekanik eşdeğer…) denetler.
import { plot } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',').replace('-', '−');
const PI = Math.PI;
const rpm = (w) => (w * 60) / (2 * PI);

// ================================================================ 25.1 Transformatör
const N = 0.5;
const RP = 0.5;
const RS = 0.2;
const LM = 2;
const RLINE = 1.2;
const W = 2 * PI * 50;
const I0 = 12 / Math.hypot(RLINE + RP, W * LM);
const LMm = 12 / (W * I0);
const REQ1 = RP + RS / (N * N);
const REQ2 = RP * N * N + RS;
const RSER2 = (RLINE + RP) * N * N + RS; // sekondere indirgenmiş seri direnç (hat dahil)
const i2 = (RL) => (12 * N) / (RSER2 + RL);
const I2_10 = i2(10);
const V2_10 = I2_10 * 10;
const I1_10p = 12 / (RLINE + RP + (RS + 10) / (N * N)); // primerden
const I2_10p = I1_10p / N;
const PCU = (N * I2_10) ** 2 * RP + I2_10 ** 2 * RS;
const ETA = (V2_10 * I2_10) / (V2_10 * I2_10 + PCU);
const ETAb = 10 / N ** 2 / (RP + (RS + 10) / N ** 2);
const V2_5 = i2(5) * 5;
const REG5 = (6 - V2_5) / V2_5;
const REG5b = RSER2 / 5;
// kısa devre deneyi
const VSC = 0.9;
const ISC = 0.5;
const PSC = 0.325;
const RSC = PSC / ISC ** 2;
const ZSC = VSC / ISC;
const XSC = Math.sqrt(ZSC ** 2 - RSC ** 2);
// en büyük verim
const PFE = 0.2;
const ISTAR = Math.sqrt(PFE / REQ2);
const etaAt = (I) => (6 * I) / (6 * I + PFE + I * I * REQ2);
let etaScan = 0;
let iScan = 0;
for (let k = 1; k <= 30000; k++) {
  const I = k / 10000;
  if (etaAt(I) > etaScan) {
    etaScan = etaAt(I);
    iScan = I;
  }
}
// tasarım: 1 A’de V2 ≥ 5,7 V
const RBUDGET = (6 - 5.7) / 1;
const RLINEmax = (RBUDGET - REQ2) / (N * N);

const trafo = {
  id: 'l25-trafo',
  intro: [
    { h: 'Eşdeğer devre' },
    { p: 'Gerçek bir transformatör; **ideal trafo** (V₂/V₁ = N₂/N₁ = n, I₁ = n·I₂) ile bunun çevresine eklenmiş kusur elemanlarıyla modellenir. **Seri kolda** sargı dirençleri R_p, R_s (bakır kaybı) ve kaçak reaktanslar; **paralel kolda** mıknatıslanma endüktansı L_m (çekirdekte akıyı kuran akım) ve demir kaybı direnci R_c bulunur.' },
    { formula: 'I₁ = n·I₂ + I_m,    I_m = V₁/(ω·L_m)  (V₁’den 90° geride)\nPrimere indirgeme:  R′ = R/n²   (sekonderdeki her empedans n²’ye bölünerek primere taşınır)\nR_eş(primer) = R_p + R_s/n²        R_eş(sekonder) = R_p·n² + R_s', where: 'n = N₂/N₁. Derste n = 0,5, R_p = 0,5 Ω, R_s = 0,2 Ω, L_m = 2 H; kaynak + şönt hat direnci 1,2 Ω.' },
    { h: 'Deneyler ve performans' },
    { list: [
      '**Boşta deney** (sekonder açık, anma gerilimi): yalnız paralel kol akım çeker → I₀, L_m ve demir kaybı. Derste I₀ ≈ 19,1 mA → L_m ≈ 2 H.',
      '**Kısa devre deneyi** (sekonder kısa, düşürülmüş gerilimle anma akımı): paralel kol ihmal edilir → R_eş = P/I², Z_eş = V/I, X_eş = √(Z² − R²); ölçülen güç bakır kaybıdır.',
      '**Yükte**: sekonder gerilimi seri dirençlerdeki düşüm kadar azalır (regülasyon).',
    ] },
    { formula: 'Regülasyon = (V₂,boş − V₂,yük) / V₂,yük        η = P₂ / (P₂ + P_cu + P_fe),   P_cu = I₁²R_p + I₂²R_s\nEn büyük verim:  P_cu = P_fe  →  I₂* = √(P_fe / R_eş,2)', where: 'P_fe: demir (çekirdek) kaybı, yükten bağımsız. P_cu: bakır kaybı, akımın karesiyle büyür.' },
    { table: { head: ['Yük (sekonder)', 'I₂', 'V₂', 'Regülasyon'], rows: [['Boşta', '0', '6,00 V', '—'], ['10 Ω', `${fmt(I2_10, 3)} A`, `${fmt(V2_10, 2)} V`, `%${fmt(((6 - V2_10) / V2_10) * 100, 1)}`], ['5 Ω', `${fmt(i2(5), 3)} A`, `${fmt(V2_5, 2)} V`, `%${fmt(REG5 * 100, 1)}`]] } },
    { box: 'mistake', text: 'Sekonder direncini primere taşırken n² ile çarpmak (bölmek yerine) ya da n’yi N₁/N₂ alıp formülü ters kullanmak: önce n’nin tanımını yaz, sonra “düşük gerilim tarafına giden empedans küçülür” kontrolünü yap. Bir de: boşta akımı “sıfır” sanmak; mıknatıslanma akımı her zaman akar.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Transformatörün eşdeğer devresindeki seri ve paralel kol elemanlarını say; her birinin fiziksel karşılığını açıkla. Trafo neden DC’de çalışmaz?',
      solution: [
        'Seri kol: R_p, R_s (sargı tellerinin direnci → bakır kaybı), X_p, X_s (çekirdeğe girmeyen kaçak akı).',
        'Paralel kol: L_m (çekirdekteki ortak akıyı kuran mıknatıslanma endüktansı), R_c (histerezis ve girdap akımı → demir kaybı).',
        'Ortada ideal trafo: gerilimi n, akımı 1/n ile ölçekler.',
        'DC’de akı sabittir, dΦ/dt = 0 → sekonderde gerilim yoktur; primer yalnız R_p kadar bir direnç olur ve büyük akım çekip yanabilir.',
      ],
      answer: 'Seri: sargı dirençleri + kaçak reaktans; paralel: L_m + R_c; DC’de dΦ/dt = 0.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'Boşta deneyde 12 V, 50 Hz’de primer akımı 19,1 mA ölçülüyor. Mıknatıslanma endüktansını bul (dirençleri ihmal et).',
      given: ['V₁ = 12 V, f = 50 Hz, I₀ = 19,1 mA'],
      solution: [
        'Boşta akım ≈ mıknatıslanma akımı: I₀ = V₁/(ω·L_m).',
        `L_m = V₁/(ω·I₀) = 12/(${fmt(W, 2)} × ${fmt(I0, 4)}) = ${fmt(LMm, 3)} H.`,
        'Dirençlerin (1,7 Ω) ωL_m ≈ 628 Ω yanında etkisi binde birin altındadır.',
      ],
      answer: `L_m ≈ ${fmt(LMm, 2)} H`,
      verify: [[LMm, 2, 0.002]],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'R_p = 0,5 Ω, R_s = 0,2 Ω, n = N₂/N₁ = 0,5. Sargı dirençlerini önce primere, sonra sekondere indirgeyerek toplam eşdeğer direnci bul.',
      solution: [
        `Primere: R_eş = R_p + R_s/n² = 0,5 + 0,2/0,25 = ${fmt(REQ1, 2)} Ω.`,
        `Sekondere: R_eş = R_p·n² + R_s = 0,125 + 0,2 = ${fmt(REQ2, 3)} Ω.`,
        'Kontrol: R_eş,2 = R_eş,1·n² olmalı.',
      ],
      answer: `Primer tarafı ${fmt(REQ1, 1)} Ω, sekonder tarafı ${fmt(REQ2, 3)} Ω`,
      verify: [[REQ2, REQ1 * N * N, 0.001]],
    },
    {
      kind: 'devre',
      diff: 2,
      q: 'Dersteki trafonun sekonderine 10 Ω yük bağlanıyor (hat direnci 1,2 Ω primer tarafında). Mıknatıslanma akımını ihmal ederek sekonder akımını ve gerilimini bul.',
      given: ['V₁ = 12 V, n = 0,5', 'R_hat = 1,2 Ω, R_p = 0,5 Ω, R_s = 0,2 Ω, R_yük = 10 Ω'],
      solution: [
        `Sekondere indirgenmiş seri direnç: (1,2 + 0,5)·0,25 + 0,2 = ${fmt(RSER2, 3)} Ω; boşta gerilim n·12 = 6 V.`,
        `I₂ = 6/(${fmt(RSER2, 3)} + 10) = ${fmt(I2_10, 4)} A.`,
        `V₂ = I₂·10 = ${fmt(V2_10, 3)} V.`,
        `Primer yoluyla kontrol: toplam primer direnci 1,7 + 10,2/0,25 = 42,5 Ω → I₁ = ${fmt(I1_10p, 4)} A → I₂ = I₁/n = ${fmt(I2_10p, 4)} A.`,
      ],
      answer: `I₂ ≈ ${fmt(I2_10, 3)} A, V₂ ≈ ${fmt(V2_10, 2)} V`,
      verify: [[I2_10, I2_10p, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Önceki çalışma noktasında yük gücünü, sargı (bakır) kayıplarını ve trafonun verimini hesapla (hat direncini trafoya sayma, demir kaybı yok).',
      solution: [
        `P₂ = V₂·I₂ = ${fmt(V2_10, 3)} × ${fmt(I2_10, 4)} = ${fmt(V2_10 * I2_10, 3)} W.`,
        `I₁ ≈ n·I₂ = ${fmt(N * I2_10, 4)} A; P_cu = I₁²·0,5 + I₂²·0,2 = ${fmt(PCU * 1000, 1)} mW.`,
        `η = P₂/(P₂ + P_cu) = %${fmt(ETA * 100, 2)}.`,
        'Gerçek trafoda demir kaybı da eklenir; küçük trafolarda verim tipik olarak %80–95’tir.',
      ],
      answer: `P₂ ≈ ${fmt(V2_10 * I2_10, 2)} W, P_cu ≈ ${fmt(PCU * 1000, 0)} mW, η ≈ %${fmt(ETA * 100, 1)}`,
      verify: [[ETA, ETAb, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Yük 5 Ω’a indiriliyor. Sekonder gerilimini ve regülasyonu (boşta 6,0 V’a göre) hesapla.',
      solution: [
        `I₂ = 6/(${fmt(RSER2, 3)} + 5) = ${fmt(i2(5), 4)} A.`,
        `V₂ = ${fmt(V2_5, 3)} V.`,
        `Regülasyon = (6 − ${fmt(V2_5, 3)})/${fmt(V2_5, 3)} = %${fmt(REG5 * 100, 1)}.`,
        'Yük arttıkça (direnç azaldıkça) iç dirençteki düşüm büyür, regülasyon kötüleşir.',
      ],
      answer: `V₂ ≈ ${fmt(V2_5, 2)} V, regülasyon ≈ %${fmt(REG5 * 100, 1)}`,
      verify: [[REG5, REG5b, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'Bir trafoya primer tarafından kısa devre deneyi yapılıyor: 0,9 V’ta anma akımı 0,5 A akıyor, wattmetre 0,325 W gösteriyor. Eşdeğer seri direnci, empedansı ve kaçak reaktansı bul.',
      given: ['V_kd = 0,9 V, I_kd = 0,5 A, P_kd = 0,325 W'],
      solution: [
        `R_eş = P/I² = 0,325/0,25 = ${fmt(RSC, 2)} Ω.`,
        `Z_eş = V/I = ${fmt(ZSC, 2)} Ω.`,
        `X_eş = √(Z² − R²) = √(${fmt(ZSC ** 2, 2)} − ${fmt(RSC ** 2, 2)}) = ${fmt(XSC, 3)} Ω.`,
        'Düşük gerilimde paralel kol çok az akım çeker; ölçülen güç neredeyse tamamen bakır kaybıdır.',
      ],
      answer: `R_eş = ${fmt(RSC, 1)} Ω, Z_eş = ${fmt(ZSC, 1)} Ω, X_eş ≈ ${fmt(XSC, 2)} Ω`,
      verify: [[RSC ** 2 + XSC ** 2, ZSC ** 2, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'Dersteki trafonun (R_eş,2 = 0,325 Ω) demir kaybı 0,2 W olsaydı en büyük verim hangi sekonder akımında olurdu? V₂ ≈ 6 V ve omik yük kabul ederek bu verimi hesapla.',
      given: ['R_eş,2 = 0,325 Ω, P_fe = 0,2 W, V₂ ≈ 6 V'],
      solution: [
        `En büyük verim P_cu = P_fe’de: I₂*² · 0,325 = 0,2 → I₂* = ${fmt(ISTAR, 3)} A.`,
        `P₂ = 6 × ${fmt(ISTAR, 3)} = ${fmt(6 * ISTAR, 2)} W; kayıplar 0,2 + 0,2 = 0,4 W.`,
        `η_max = ${fmt(6 * ISTAR, 3)}/(${fmt(6 * ISTAR, 3)} + 0,4) = %${fmt(etaAt(ISTAR) * 100, 2)}.`,
      ],
      answer: `I₂* ≈ ${fmt(ISTAR, 2)} A, η_max ≈ %${fmt(etaAt(ISTAR) * 100, 1)}`,
      verify: [
        [ISTAR, iScan, 0.002],
        [etaAt(ISTAR), etaScan, 0.001],
      ],
    },
    {
      kind: 'turetme',
      diff: 2,
      q: 'İdeal trafonun sekonderine Z_L bağlıysa primerden görülen empedansın Z_L/n² olduğunu (n = N₂/N₁) türet.',
      solution: [
        'İdeal trafo: V₂ = n·V₁ ve güç korunumundan I₂ = I₁/n.',
        'Yük: V₂ = Z_L·I₂.',
        'Primerden: Z_g = V₁/I₁ = (V₂/n)/(n·I₂) = (1/n²)·(V₂/I₂) = Z_L/n².',
        'Örnek: n = 0,5’te 10 Ω’luk yük primerden 40 Ω görünür. Aynı kuralla sargı dirençleri ve kaçaklar bir taraftan öbürüne taşınır.',
      ],
      answer: 'Z_g = (V₂/n)/(nI₂) = Z_L/n²',
    },
    {
      kind: 'turetme',
      diff: 3,
      q: 'Sabit sekonder geriliminde verim η(I) = V·I / (V·I + P_fe + I²R)’nin, bakır kaybı demir kaybına eşit olduğunda en büyük olduğunu **göster**.',
      solution: [
        'η’yı büyütmek, kayıp/çıkış oranını f(I) = (P_fe + I²R)/(V·I) = P_fe/(VI) + IR/V küçültmektir.',
        'df/dI = −P_fe/(VI²) + R/V = 0 → I²R = P_fe.',
        'İkinci türev 2P_fe/(VI³) > 0 → minimum kayıp oranı, yani en büyük verim.',
        'Yorum: trafo, P_fe/R oranı tasarımla ayarlanarak en çok çalıştığı yükte (çoğu zaman anma yükünün %50–75’i) en verimli olacak biçimde boyutlandırılır.',
      ],
      answer: 'd/dI[P_fe/(VI) + IR/V] = 0 → I²R = P_fe',
    },
    {
      kind: 'yorum',
      diff: 2,
      q: 'Derste trafo şebekeye bağlandıktan hemen sonra primer akımı birkaç saniye boyunca 19 mA’den belirgin biçimde büyük okunuyor, sonra 19,1 mA’ye oturuyor. Bu gözlemi açıkla. Gerçek (doyabilen) bir trafoda bu olay neden çok daha şiddetlidir?',
      solution: [
        'Kapama anında akı, gerilimin o anki fazına göre sinüsün ortasından değil bir uçtan başlayabilir; akıda (ve mıknatıslanma akımında) bir DC bileşen oluşur.',
        `Bu DC bileşen L_m/R ≈ 2/1,7 ≈ ${fmt(LM / (RLINE + RP), 1)} s zaman sabitiyle söner; o süre boyunca RMS okuma büyüktür.`,
        'Doğrusal modelde akı en çok iki katına çıkar ve akım da iki katına kadar büyür. Gerçek çekirdek ise normal akıda bile doymaya yakındır; akının iki katına çıkması çekirdeği derin doymaya sokar, L_m çöker ve akım anma akımının 10–30 katına çıkabilir (inrush akımı).',
        'Bu yüzden trafo girişlerinde gecikmeli (yavaş) sigortalar ve yumuşak yol vericiler kullanılır.',
      ],
      answer: 'Kapama anına bağlı DC akı bileşeni L_m/R ≈ 1,2 s’de söner; gerçek trafoda doyma bunu inrush akımına dönüştürür.',
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'Dersteki 12 V → 6 V trafo 1 A’lik yükü beslerken sekonder gerilimi 5,7 V’un altına düşmemeli. Trafonun sargıları (R_eş,2 = 0,325 Ω) ile bu sağlanabilir mi? Hat (kaynak + şönt) direncine izin verilen en büyük değeri bul ve çözüm öner.',
      given: ['V₂,boş = 6 V, I₂ = 1 A, V₂ ≥ 5,7 V', 'R_eş,2 = 0,325 Ω'],
      solution: [
        `İzin verilen toplam seri direnç (sekonderden görülen): (6 − 5,7)/1 = ${fmt(RBUDGET, 2)} Ω.`,
        `Sargılar tek başına ${fmt(REQ2, 3)} Ω: bütçeyi zaten aşıyor; hat direnci sıfır olsa bile V₂ = 6 − 0,325 = ${fmt(6 - REQ2, 3)} V < 5,7 V.`,
        `Hat payı R_hat·n² ≤ ${fmt(RBUDGET, 2)} − ${fmt(REQ2, 3)} → R_hat ≤ ${fmt(RLINEmax, 2)} Ω (negatif: imkânsız).`,
        `Çözümler: (1) sekonder sarımlarını ≈ %6 artırıp boşta gerilimi ≈ 6,35 V yapmak: hat dahil seri direnç ${fmt(RSER2, 3)} Ω ile 1 A’de V₂ ≈ ${fmt(6.35 - RSER2, 2)} V ≥ 5,7 V; (2) daha kalın tel (R_s ↓) ve daha büyük çekirdekli trafo seçmek; (3) hassas gerekiyorsa trafo + doğrultucu + regülatör.`,
        'Gerekçe: küçük trafolar boşta gerilimi bilerek yüksek verilir; etiket gerilimi anma yükündeki değerdir.',
      ],
      answer: 'Sağlanamaz (sargılar 0,325 Ω > 0,3 Ω); sekonder sarımını ≈ %6 artır ya da daha büyük trafo seç.',
      verify: [[RBUDGET, 0.3, 0.001]],
    },
    {
      kind: 'kavram',
      diff: 2,
      q: 'Kısa devre deneyi neden düşürülmüş gerilimle, boşta deney neden anma geriliminde yapılır? Her deneyin hangi kolu verdiğini açıkla.',
      solution: [
        'Boşta deney: demir kaybı ve mıknatıslanma akımı akıya, akı da gerilime bağlıdır; doğru değerler için anma gerilimi gerekir. Sekonder açık olduğundan yalnız paralel kol akım çeker → L_m, R_c.',
        'Kısa devre deneyi: sekonder kısa devreyken anma geriliminde akım sargıları yakacak kadar büyük olur. Anma akımını akıtmak için gereken gerilim anmanın yalnız %3–10’udur.',
        'Bu düşük gerilimde akı küçük → paralel kol ihmal edilir; ölçülen güç bakır kaybı, V/I seri empedanstır → R_eş, X_eş.',
      ],
      answer: 'Boşta: anma geriliminde paralel kol; kısa devre: düşük gerilimde anma akımıyla seri kol.',
    },
  ],
};

// ================================================================ 25.2 DC makine, zıt EMK
const MV = 5;
const MRA = 2.5;
const MRB = 47.5;
const MK = 0.02;
const MC = 0.47;
const ISTART = MV / MRA;
const ISS = MV / (MRA + MRB);
const ESS = MV - ISS * MRA;
const WSS = ESS / MK;
const RSTART = MV / 0.5 - MRA;
const IQ = (24 - 22) / 0.5;
const PIN = MV * ISS;
const PCU2 = ISS * ISS * MRA;
const PMECH = ESS * ISS;
const TQ = MK * ISS;
const J = MC * MK * MK;
const BV = (MK * MK) / MRB;
const TFR = BV * WSS;
const TAUM = ((MRA * MRB) / (MRA + MRB)) * MC;
const TAUMb = J / (BV + (MK * MK) / MRA);
const ERY = (MV * MRB) / (MRA + 7.5 + MRB);
const IRY = MV / (MRA + 7.5 + MRB);
const PRY = IRY * IRY * 7.5;
// basamaklı yol verme
const R1T = 24 / 12;
const RY1 = R1T - 0.5;
const E1 = 24 - 6 * R1T;
const IBYP = (24 - E1) / 0.5;
const R2T = (24 - E1) / 12;
const RY2 = R2T - 0.5;
const E2 = 24 - 6 * R2T;
// yumuşak kalkış
const IMAXS = 0.5;
const KRAMP = IMAXS / MC; // dE/dt (V/s), sürtünme ihmal
const TRAMP = MV / KRAMP;

const zitemk = {
  id: 'l25-zitemk',
  intro: [
    { h: 'DC makinenin üç denklemi' },
    { p: 'Sabit mıknatıslı (ya da sabit uyartımlı) bir DC makinede endüvi sargısı manyetik alanda döner. Dönen iletkenlerde hızla orantılı bir gerilim endüklenir: **zıt EMK** E. Endüviden geçen akım da hızdan bağımsız, akımla orantılı bir moment üretir. Aynı K sabiti iki bağıntıda da görünür (SI birimlerinde V·s/rad = N·m/A).' },
    { formula: 'E = K·ω        T = K·I_a        V = E + I_a·R_a   (+ L_a·dI_a/dt)', where: 'ω: açısal hız (rad/s), R_a: endüvi direnci, I_a: endüvi akımı. Güç dengesi: V·I_a = I_a²R_a + E·I_a; E·I_a = T·ω mekanik güçtür.' },
    { list: [
      '**Kalkış:** dururken E = 0 → I = V/R_a. R_a küçük olduğundan kalkış akımı çalışma akımının onlarca katı olabilir.',
      '**Kararlı hal:** motor, E’nin V’ye yaklaştığı hızda döner; akım yalnız yük + sürtünme momentini karşılayacak kadardır.',
      '**Yol verme direnci** kalkışta seri bağlanıp akımı sınırlar; motor hızlanınca (E büyüyünce) devreden çıkarılır, yoksa hızı düşürür ve boşuna ısınır.',
      'Mil zorlanırsa ω ve E düşer, akım ve moment artar: motor yükü kendiliğinden karşılar.',
    ] },
    { formula: 'Elektromekanik eşdeğer:  atalet J  ↔  C = J/K²,    viskoz sürtünme B  ↔  R_B = K²/B\nKalkış zaman sabiti:  τ_m = (R_a ∥ R_B)·C = J / (B + K²/R_a)', where: 'Kondansatör gerilimi E = Kω’dır: atalet bir “hız deposu”, sürtünme paralel bir dirençtir. Derste K = 0,02 V·s/rad, C = 0,47 F, R_B = 47,5 Ω.' },
    { box: 'mistake', text: 'Kararlı hal akımını V/R_a sanmak: bu yalnız kalkış (ya da kilitli rotor) akımıdır. Dönen motorda akımı belirleyen V − E farkıdır. Bir de: K’yı dev/dk ile kullanmak — E = K·ω’da ω rad/s olmalı (ω = 2π·n/60).' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Zıt EMK nedir ve nereden gelir? Bir DC motorun kalkış akımı neden çalışma akımından çok büyüktür? Açıkla.',
      solution: [
        'Dönen endüvi iletkenleri manyetik alanı keser; Faraday yasasına göre hızla orantılı bir gerilim endüklenir: E = Kω. Lenz’e göre yönü uygulanan gerilime karşıdır: zıt EMK.',
        'Akımı belirleyen fark V − E’dir: I = (V − E)/R_a.',
        'Kalkışta ω = 0 → E = 0: akımı yalnız küçük R_a sınırlar → çok büyük akım.',
        'Hızlandıkça E büyür, fark küçülür, akım yük momentinin gerektirdiği değere düşer.',
      ],
      answer: 'E = Kω, gerilime karşı; kalkışta E = 0 olduğundan I = V/R_a çok büyük.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'Dersteki motor eşdeğeri: V = 5 V, R_a = 2,5 Ω. Dururken şalter kapanınca ilk andaki akımı bul. Kalkış akımını 0,5 A ile sınırlamak için ne kadar seri yol verme direnci gerekir?',
      given: ['V = 5 V, R_a = 2,5 Ω', 'I_max = 0,5 A'],
      solution: [
        `E = 0 → I = V/R_a = 5/2,5 = ${fmt(ISTART, 1)} A.`,
        `V/(R_a + R_yol) = 0,5 → R_a + R_yol = 10 Ω → R_yol = ${fmt(RSTART, 1)} Ω.`,
      ],
      answer: `I_kalkış = ${fmt(ISTART, 0)} A; R_yol = ${fmt(RSTART, 1)} Ω`,
      verify: [[MV / (MRA + RSTART), 0.5, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: '24 V’luk, R_a = 0,5 Ω’luk bir motor 22 V zıt EMK ile dönüyor. Endüvi akımını bul. Aynı motor dururken doğrudan 24 V’a bağlansaydı akım kaç kat olurdu?',
      solution: [
        `I = (V − E)/R_a = (24 − 22)/0,5 = ${fmt(IQ, 0)} A.`,
        'Dururken: I = 24/0,5 = 48 A.',
        `Oran 48/${fmt(IQ, 0)} = ${fmt(48 / IQ, 0)} kat.`,
      ],
      answer: `${fmt(IQ, 0)} A; kalkışta 48 A (12 kat)`,
      verify: [[48 / IQ, 12, 0.001]],
    },
    {
      kind: 'devre',
      diff: 2,
      q: 'Dersteki eşdeğer devre (V = 5 V, R_a = 2,5 Ω, R_B = 47,5 Ω, C = 0,47 F, K = 0,02 V·s/rad) kararlı hale geldi. Endüvi akımını, zıt EMK’yı, açısal hızı ve dev/dk cinsinden hızı bul.',
      solution: [
        `Kararlı halde C akım çekmez: I_a = V/(R_a + R_B) = 5/50 = ${fmt(ISS * 1000, 0)} mA.`,
        `E = V − I_a·R_a = 5 − 0,1 × 2,5 = ${fmt(ESS, 2)} V.`,
        `ω = E/K = ${fmt(WSS, 1)} rad/s → n = ${fmt(rpm(WSS), 0)} dev/dk.`,
      ],
      answer: `I_a = 100 mA, E = ${fmt(ESS, 2)} V, ω = ${fmt(WSS, 1)} rad/s ≈ ${fmt(rpm(WSS), 0)} dev/dk`,
      verify: [[rpm(WSS), 2268, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Önceki çalışma noktasında giriş gücünü, bakır kaybını, mekanik gücü ve motor momentini bul; mekanik gücün T·ω’ya eşit olduğunu göster.',
      solution: [
        `P_giriş = V·I_a = ${fmt(PIN * 1000, 0)} mW.`,
        `P_cu = I_a²·R_a = ${fmt(PCU2 * 1000, 0)} mW.`,
        `P_mek = E·I_a = ${fmt(PMECH * 1000, 0)} mW.`,
        `T = K·I_a = ${fmt(TQ * 1000, 1)} mN·m → T·ω = ${fmt(TQ * WSS * 1000, 0)} mW: aynı.`,
        'Verim (yalnız bakır kaybı) E/V = %95.',
      ],
      answer: `500 mW = 25 mW (bakır) + ${fmt(PMECH * 1000, 0)} mW (mekanik); T = ${fmt(TQ * 1000, 0)} mN·m`,
      verify: [[PMECH, TQ * WSS, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Eşdeğer devredeki C = 0,47 F ve R_B = 47,5 Ω (K = 0,02 V·s/rad) hangi rotor ataletine ve viskoz sürtünme katsayısına karşılık gelir? Sürtünme momentinin kararlı haldeki motor momentine eşit olduğunu doğrula.',
      solution: [
        `J = C·K² = 0,47 × 0,0004 = ${fmt(J * 1e4, 2)}·10⁻⁴ kg·m².`,
        `B = K²/R_B = 0,0004/47,5 = ${fmt(BV * 1e6, 2)}·10⁻⁶ N·m·s/rad.`,
        `Sürtünme momenti B·ω = ${fmt(BV * 1e6, 2)}·10⁻⁶ × ${fmt(WSS, 1)} = ${fmt(TFR * 1000, 2)} mN·m.`,
        `Motor momenti K·I_a = ${fmt(TQ * 1000, 2)} mN·m: kararlı halde eşit (ivme yok).`,
      ],
      answer: `J ≈ ${fmt(J * 1e4, 2)}·10⁻⁴ kg·m², B ≈ ${fmt(BV * 1e6, 2)}·10⁻⁶ N·m·s; her iki moment 2 mN·m`,
      verify: [[TFR, TQ, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Kalkışta akım üstel olarak azalır. Zaman sabitini önce elektriksel eşdeğerden (R_a ∥ R_B)·C, sonra mekanik parametrelerden J/(B + K²/R_a) ile hesapla.',
      solution: [
        `Elektriksel: R_a ∥ R_B = ${fmt((MRA * MRB) / (MRA + MRB), 3)} Ω → τ_m = ${fmt((MRA * MRB) / (MRA + MRB), 3)} × 0,47 = ${fmt(TAUM, 3)} s.`,
        `Mekanik: J/(B + K²/R_a) = ${fmt(J * 1e4, 2)}·10⁻⁴ / (${fmt(BV * 1e6, 2)}·10⁻⁶ + 1,6·10⁻⁴) = ${fmt(TAUMb, 3)} s.`,
        'K²/R_a terimi “elektriksel sönüm”dür: endüvi devresi, motora hızla orantılı bir fren gibi davranır.',
      ],
      answer: `τ_m ≈ ${fmt(TAUM, 2)} s`,
      verify: [[TAUM, TAUMb, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'Motor hızlandıktan sonra 7,5 Ω’luk yol verme direnci devrede unutulursa kararlı halde zıt EMK, hız ve dirençte boşa harcanan güç ne olur?',
      solution: [
        `I_a = 5/(2,5 + 7,5 + 47,5) = ${fmt(IRY * 1000, 1)} mA.`,
        `E = I_a·R_B = ${fmt(ERY, 3)} V → ω = ${fmt(ERY / MK, 1)} rad/s (önce ${fmt(WSS, 1)}).`,
        `R_yol’daki kayıp: I²·7,5 = ${fmt(PRY * 1000, 1)} mW.`,
        'Yorum: seri direnç hızı düşürür ve ısı üretir; bu yüzden hızlanınca baypas edilir.',
      ],
      answer: `E ≈ ${fmt(ERY, 2)} V (hız %${fmt((1 - ERY / ESS) * 100, 0)} düşük), kayıp ≈ ${fmt(PRY * 1000, 0)} mW`,
      verify: [[ERY, MV - IRY * (MRA + 7.5), 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: '24 V, R_a = 0,5 Ω’luk bir motorun akımı hiçbir anda 12 A’i aşmamalı. Tek kademeli yol verme direnci, akım 6 A’e düşünce baypas edilirse ne olur? Gerekirse iki kademeli yol verme dirençlerini hesapla.',
      given: ['V = 24 V, R_a = 0,5 Ω', 'I_max = 12 A, geçiş akımı 6 A'],
      solution: [
        `1. kademe: R_top = 24/12 = ${fmt(R1T, 1)} Ω → R_yol1 = ${fmt(RY1, 1)} Ω.`,
        `Akım 6 A’e düşünce E = 24 − 6 × 2 = ${fmt(E1, 0)} V.`,
        `Doğrudan baypas edilirse I = (24 − 12)/0,5 = ${fmt(IBYP, 0)} A > 12 A: sınır aşılır.`,
        `2. kademe: (24 − 12)/R_top2 = 12 → R_top2 = ${fmt(R2T, 1)} Ω → R_yol2 = ${fmt(RY2, 1)} Ω. Akım 6 A’e inince E = 24 − 6 × 1 = ${fmt(E2, 0)} V; baypas edilince I = (24 − 18)/0,5 = 12 A: sınırda, kabul.`,
      ],
      answer: `Tek kademe yetmez (${fmt(IBYP, 0)} A); iki kademe: önce ${fmt(RY1, 1)} Ω, sonra ${fmt(RY2, 1)} Ω, sonra baypas`,
      verify: [[(24 - E2) / 0.5, 12, 0.001]],
    },
    {
      kind: 'turetme',
      diff: 2,
      q: 'Rotorun hareket denklemi J·dω/dt = K·I_a − B·ω’dan başlayarak ataletin C = J/K² değerli bir kondansatöre, viskoz sürtünmenin R_B = K²/B değerli bir dirence karşılık geldiğini **göster**.',
      solution: [
        'Hız yerine E = Kω kullan: ω = E/K, dω/dt = (1/K)dE/dt.',
        'J·(1/K)dE/dt = K·I_a − B·E/K. Her iki tarafı K’ya böl: (J/K²)·dE/dt = I_a − (B/K²)·E.',
        'Bu, E gerilimli bir düğümde KAY’dır: I_a = C·dE/dt + E/R_B, C = J/K², R_B = K²/B.',
        'Yani endüvi akımı, paralel bir kondansatör (ivmelendirme) ile bir direnç (sürtünme) arasında paylaşılır. Yük momenti T_y ise bu düğümden çekilen T_y/K’lık akım kaynağıdır.',
      ],
      answer: 'I_a = (J/K²)dE/dt + (B/K²)E → C = J/K², R_B = K²/B',
    },
    {
      kind: 'turetme',
      diff: 3,
      q: 'Eşdeğer devrede (L_a ihmal) şalter t = 0’da kapanıyor, E(0) = 0. Endüvi akımının I_a(t) = I_∞ + (I₀ − I_∞)·e^(−t/τ_m) biçiminde azaldığını türet; I₀, I_∞ ve τ_m’yi devre elemanlarıyla yaz.',
      solution: [
        'Kondansatör düğümü: C·dE/dt = (V − E)/R_a − E/R_B.',
        'Düzenle: C·dE/dt + E(1/R_a + 1/R_B) = V/R_a → τ_m = C·(R_a ∥ R_B), E_∞ = V·R_B/(R_a + R_B).',
        'Çözüm: E(t) = E_∞(1 − e^(−t/τ_m)).',
        'I_a = (V − E)/R_a → I₀ = V/R_a, I_∞ = (V − E_∞)/R_a = V/(R_a + R_B); I_a(t) = I_∞ + (I₀ − I_∞)e^(−t/τ_m).',
        `Derste: I₀ = 2 A, I_∞ = 0,1 A, τ_m ≈ ${fmt(TAUM, 2)} s.`,
      ],
      answer: `I₀ = V/R_a, I_∞ = V/(R_a + R_B), τ_m = C(R_a ∥ R_B) ≈ ${fmt(TAUM, 2)} s`,
    },
    {
      kind: 'yorum',
      diff: 2,
      q: 'Çalışan bir DC motorun miline elle fren uygulanınca ampermetrenin gösterdiği akım artıyor, voltmetrenin gösterdiği zıt EMK düşüyor. Fren çok sertleşip mil durunca ne olur? Ölçümü yorumla ve motoru korumak için ne yapılmalı?',
      solution: [
        'Fren momenti hızı düşürür → E = Kω düşer → I = (V − E)/R_a artar → motor momenti K·I artarak frene karşı koyar. Ölçülen eğilimler bunu gösterir.',
        'Mil durursa E = 0 ve akım kalkış akımına (V/R_a, derste 2 A) çıkar; bu “kilitli rotor” durumudur.',
        'Kilitli rotorda bütün güç (V²/R_a) sargıda ısıya döner; birkaç saniye içinde sargı ve fırçalar aşırı ısınır, mıknatıslar demanyetize olabilir.',
        'Koruma: akım sınırlamalı sürücü, sigorta ya da ısıl koruma; uzun süre sıkışma algılanırsa sürücü kesilmeli.',
      ],
      answer: 'Yük ↑ → E ↓ → I ↑; durursa kalkış akımı (V/R_a) sürekli akar, akım sınırlama gerekir.',
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'Dersteki motoru (J = C·K², C = 0,47 F) yol verme direnci yerine besleme gerilimini rampa ile artırarak yumuşak kalkıştır: akım 0,5 A’i geçmesin. Sürtünmeyi ihmal ederek gerilimin artış hızını ve 0’dan 5 V’a kadar en kısa rampa süresini bul. Yöntemi direnç yöntemiyle karşılaştır.',
      given: ['C = J/K² = 0,47 F', 'I_max = 0,5 A, V_son = 5 V'],
      hint: 'Rampa sürerken E, V’yi sabit bir farkla izler; ivmelendirme akımı I = C·dE/dt.',
      solution: [
        'Rampa sırasında kararlı izlemede dE/dt = dV/dt = k; kondansatör akımı (ivmelendirme) I = C·k.',
        `I ≤ 0,5 A → k ≤ 0,5/0,47 = ${fmt(KRAMP, 3)} V/s.`,
        `Rampa süresi ≥ 5/${fmt(KRAMP, 3)} = ${fmt(TRAMP, 2)} s (sürtünme akımı E/R_B’yi de karşılamak için biraz daha yavaş, örn. 5 s).`,
        'Karşılaştırma: PWM ile rampa ısı üretmez (anahtar kayıpsız), akım sürekli kontrol altındadır, kademe sıçramaları yoktur. Yol verme direnci basit ve ucuzdur ama kalkış boyunca enerji harcar ve kademe geçişlerinde akım sıçrar.',
      ],
      answer: `dV/dt ≤ ${fmt(KRAMP, 2)} V/s; rampa ≥ ${fmt(TRAMP, 1)} s`,
      verify: [[MC * KRAMP, IMAXS, 0.001]],
    },
  ],
};

// ================================================================ 25.3 Hız–moment
const CV = 12;
const CRA = 2;
const CK = 0.05;
const W0 = CV / CK;
const TSTALL = (CK * CV) / CRA;
const IA = CV / (CRA + 22);
const TA = CK * IA;
const EA = CV - IA * CRA;
const WA = EA / CK;
const WAline = W0 - (CRA / CK ** 2) * TA;
const WB = (CV - 1 * CRA) / CK;
const RLB = (CV - CRA) / 1;
const REGB = (W0 - WB) / WB;
const VC = 5 + 0.5 * CRA;
const RSERc = (CV - 5) / 0.5 - CRA;
const PSERc = 0.25 * RSERc;
const PMAX = CV ** 2 / (4 * CRA);
const TMAXP = TSTALL / 2;
let pScan = 0;
for (let i = 0; i <= 2400; i++) {
  const w = i / 10;
  const T = (CK * (CV - CK * w)) / CRA;
  pScan = Math.max(pScan, T * w);
}
// çalışma noktası: T_y = 0,01 + 1e-4·ω
const WOP = (W0 - (CRA / CK ** 2) * 0.01) / (1 + (CRA / CK ** 2) * 1e-4);
const TOP = 0.01 + 1e-4 * WOP;
const IOP = TOP / CK;
const WOPb = (CV - IOP * CRA) / CK;
const ETA_A = EA / CV;
const ETA_SER = 2.5 / (CV * 0.5);
const ETA_V = 2.5 / (VC * 0.5);
// tasarım
const TD = 0.04;
const WD = 150;
const ID = TD / CK;
const ED = WD * CK;
const VD = ED + ID * CRA;
const DD = VD / CV;

const hmPlot = plot({
  series: [
    { pts: [[0, W0], [TSTALL * 1000, 0]], label: 'V = 12 V' },
    { pts: [[0, W0 / 2], [TSTALL * 500, 0]], label: 'V = 6 V' },
    { pts: [[0, W0], [(CK * CV * 1000) / (CRA + RSERc), 0]], label: '12 V + 12 Ω seri', dash: true },
  ],
  x0: 0,
  x1: 320,
  y0: 0,
  y1: 260,
  xlabel: 'moment T (mN·m)',
  ylabel: 'ω (rad/s)',
  marks: [{ x: TA * 1000, y: WA, label: 'A' }, { x: 50, y: WB, label: 'B' }],
});

const hizmoment = {
  id: 'l25-hizmoment',
  intro: [
    { h: 'Hız–moment doğrusu' },
    { p: 'Sabit uyartımlı DC motorun üç denklemi (E = Kω, T = KI_a, V = E + I_aR_a) birleştirilince hız momentle **doğrusal** olarak düşer. Doğrunun iki ucu: yüksüz **boşta hız** ω₀ (T = 0) ve dururken üretilen **kilitli rotor momenti** T_k (ω = 0). Motor, kendi doğrusunun yük karakteristiğiyle kesiştiği **çalışma noktasında** döner.' },
    { formula: 'ω = V/K − (R_a/K²)·T        ω₀ = V/K        T_k = K·V/R_a        I_k = V/R_a\nP_mek = T·ω (en büyük: ω = ω₀/2’de  P_max = V²/(4R_a), verim %50)', where: 'Derste V = 12 V, R_a = 2 Ω, K = 0,05 V·s/rad → ω₀ = 240 rad/s, eğim R_a/K² = 800 rad/s per N·m, T_k = 0,3 N·m.' },
    { fig: hmPlot, caption: 'Hız–moment doğruları: gerilim yarıya inince doğru paralel kayar; seri direnç ise boşta hızı korur ama eğimi artırır (yumuşak karakteristik).' },
    { list: [
      '**Hız regülasyonu** = (ω₀ − ω_yük)/ω_yük: küçük R_a → sert karakteristik, yük değişince hız az değişir.',
      '**Gerilimle kontrol:** V değişince ω₀ = V/K değişir, eğim aynı kalır: doğru paralel kayar. Kayıpsızdır (PWM ile).',
      '**Seri dirençle kontrol:** eğim (R_a + R)/K²’ye çıkar, boşta hız aynı; hız yüke çok bağımlı olur ve direnç I²R kadar ısı üretir.',
      'Yalnız bakır kaybı varken verim η ≈ E/V = ω/ω₀: motor boşta hıza yakın çalışırken verimlidir.',
    ] },
    { box: 'mistake', text: 'Hız regülasyonunu boşta hıza bölmek ya da K’yı dev/dk ile kullanmak. Bir de en büyük güç noktasını “en verimli nokta” sanmak: ω₀/2’de güç en büyüktür ama verim yalnız %50’dir; sürekli çalışma boşta hıza yakın, verimli bölgede seçilir.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Sabit uyartımlı DC motorun hız–moment karakteristiği neden doğrusaldır? Boşta hız ve kilitli rotor momenti neyi anlatır? Çalışma noktası nasıl belirlenir?',
      solution: [
        'V = Kω + I_aR_a ve I_a = T/K birleştirilince ω = V/K − (R_a/K²)T: K ve R_a sabitse ω ile T doğrusal ilişkilidir.',
        'Boşta hız ω₀ = V/K: moment (ve akım) sıfırken ulaşılan hız; E = V.',
        'Kilitli rotor momenti T_k = KV/R_a: mil tutulduğunda (ω = 0) üretilen moment; akım en büyük (V/R_a).',
        'Çalışma noktası, motorun doğrusu ile yükün moment–hız eğrisinin kesişimidir: orada motor momenti yük momentini tam karşılar, hız sabit kalır.',
      ],
      answer: 'ω = V/K − (R_a/K²)T; uçları ω₀ ve T_k; çalışma noktası yük eğrisiyle kesişim.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'V = 12 V, R_a = 2 Ω, K = 0,05 V·s/rad. Boşta hızı (rad/s ve dev/dk), kilitli rotor akımını ve momentini bul.',
      solution: [
        `ω₀ = V/K = ${fmt(W0, 0)} rad/s = ${fmt(rpm(W0), 0)} dev/dk.`,
        `I_k = V/R_a = ${fmt(CV / CRA, 0)} A.`,
        `T_k = K·I_k = ${fmt(TSTALL, 2)} N·m.`,
      ],
      answer: `ω₀ = 240 rad/s (≈ ${fmt(rpm(W0), 0)} dev/dk), I_k = 6 A, T_k = 0,3 N·m`,
      verify: [[TSTALL, (CK * CV) / CRA, 0.001], [rpm(W0), 2291.8, 0.001]],
    },
    {
      kind: 'devre',
      diff: 1,
      q: 'Aynı motorun mekanik yükü 22 Ω’luk dirençle temsil ediliyor. Endüvi akımını, momenti, zıt EMK’yı ve hızı bul; hızı karakteristik doğrusundan da hesapla.',
      solution: [
        `I_a = 12/(2 + 22) = ${fmt(IA, 2)} A; T = K·I_a = ${fmt(TA * 1000, 0)} mN·m.`,
        `E = 12 − 0,5 × 2 = ${fmt(EA, 0)} V → ω = E/K = ${fmt(WA, 0)} rad/s.`,
        `Doğrudan: ω = 240 − 800 × 0,025 = ${fmt(WAline, 0)} rad/s: aynı (A noktası).`,
      ],
      answer: `I_a = 0,5 A, T = 25 mN·m, E = 11 V, ω = 220 rad/s`,
      verify: [[WA, WAline, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Yük ağırlaştırılıp moment 50 mN·m’ye çıkarılıyor. Yeni akımı, hızı, eşdeğer yük direncini ve hız regülasyonunu bul.',
      solution: [
        `I_a = T/K = 0,05/0,05 = 1 A.`,
        `ω = (12 − 1 × 2)/0,05 = ${fmt(WB, 0)} rad/s; E = 10 V.`,
        `Yük direnci = E/I_a = ${fmt(RLB, 0)} Ω.`,
        `Regülasyon = (240 − 200)/200 = %${fmt(REGB * 100, 0)}. Moment %100 arttı, hız (220 → 200) yalnız %9 azaldı.`,
      ],
      answer: `I_a = 1 A, ω = 200 rad/s, R_yük = 10 Ω, regülasyon %20`,
      verify: [[WB, W0 - (CRA / CK ** 2) * 0.05, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Önceki yükte (10 Ω, viskoz) hız 100 rad/s’ye indirilmek isteniyor. (a) Gerekli besleme gerilimini, (b) 12 V’ta kalıp seri dirençle yapılırsa gerekli direnci ve bu direncin harcadığı gücü bul.',
      solution: [
        'ω = 100 → E = 5 V; viskoz yükte I_a = E/10 Ω = 0,5 A.',
        `(a) V = E + I_aR_a = 5 + 0,5 × 2 = ${fmt(VC, 0)} V.`,
        `(b) 12 = 5 + 0,5·(2 + R) → R = ${fmt(RSERc, 0)} Ω; kayıp I²R = ${fmt(PSERc, 1)} W.`,
        'Mile giden güç E·I = 2,5 W: seri direnç bundan fazla gücü ısıya çeviriyor.',
      ],
      answer: `(a) 6 V; (b) R = 12 Ω, kayıp ${fmt(PSERc, 0)} W (mil gücü 2,5 W)`,
      verify: [[CV - 0.5 * (CRA + RSERc), 5, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Bu motorun (12 V, R_a = 2 Ω, K = 0,05) üretebileceği en büyük mekanik gücü, o noktadaki hız ve momenti bul.',
      solution: [
        'P = T·ω ve ω = ω₀(1 − T/T_k) → P = ω₀T(1 − T/T_k); T = T_k/2’de en büyük.',
        `T = ${fmt(TMAXP, 2)} N·m, ω = ${fmt(W0 / 2, 0)} rad/s.`,
        `P_max = ${fmt(TMAXP * (W0 / 2), 1)} W = V²/(4R_a) = ${fmt(PMAX, 0)} W.`,
        'O noktada akım 3 A, giriş 36 W: verim %50.',
      ],
      answer: `P_max = ${fmt(PMAX, 0)} W (T = 0,15 N·m, ω = 120 rad/s)`,
      verify: [[PMAX, pScan, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'V = 24 V, K = 0,1 V·s/rad, R_a = 1 Ω olan motorun kilitli rotor momentini, boşta hızını ve karakteristik eğimini bul. Endüvi gerilimi 12 V’a indirilirse bu değerlerden hangileri değişir?',
      solution: [
        `T_k = K·V/R_a = 0,1 × 24/1 = ${fmt((0.1 * 24) / 1, 1)} N·m; ω₀ = 24/0,1 = 240 rad/s.`,
        'Eğim R_a/K² = 1/0,01 = 100 rad/s per N·m.',
        '12 V’ta: ω₀ = 120 rad/s, T_k = 1,2 N·m (ikisi de yarıya iner), eğim aynı kalır: doğru paralel kayar.',
      ],
      answer: 'T_k = 2,4 N·m, ω₀ = 240 rad/s, eğim 100; 12 V’ta ω₀ ve T_k yarıya iner, eğim aynı',
      verify: [[(0.1 * 24) / 1, 2.4, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'Motor (12 V, R_a = 2 Ω, K = 0,05) sabit 10 mN·m sürtünme momenti artı 10⁻⁴ N·m·s/rad viskoz terimden oluşan bir yükü sürüyor: T_y = 0,01 + 10⁻⁴·ω. Çalışma noktasını (ω, T, I_a) bul ve elektriksel denklemle doğrula.',
      solution: [
        'Motor doğrusu: ω = 240 − 800·T. Yük: T = 0,01 + 10⁻⁴ω.',
        `Yerine koy: ω = 240 − 8 − 0,08ω → 1,08ω = 232 → ω = ${fmt(WOP, 1)} rad/s.`,
        `T = 0,01 + 10⁻⁴ × ${fmt(WOP, 1)} = ${fmt(TOP * 1000, 2)} mN·m; I_a = T/K = ${fmt(IOP, 3)} A.`,
        `Kontrol: E = 12 − ${fmt(IOP, 3)} × 2 = ${fmt(CV - IOP * CRA, 3)} V → ω = E/K = ${fmt(WOPb, 1)} rad/s.`,
      ],
      answer: `ω ≈ ${fmt(WOP, 1)} rad/s, T ≈ ${fmt(TOP * 1000, 1)} mN·m, I_a ≈ ${fmt(IOP, 2)} A`,
      verify: [[WOP, WOPb, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'Üç çalışma durumunda yalnız bakır kayıplarını sayarak verimi karşılaştır: (A) 12 V, I_a = 0,5 A, E = 11 V; (B) hız 100 rad/s’ye 12 Ω seri dirençle indirilmiş (I_a = 0,5 A, E = 5 V); (C) aynı hıza gerilim 6 V’a indirilerek inilmiş.',
      solution: [
        `(A) η = E·I/(V·I) = 11/12 = %${fmt(ETA_A * 100, 1)}.`,
        `(B) Mil gücü 5 × 0,5 = 2,5 W, giriş 12 × 0,5 = 6 W → η = %${fmt(ETA_SER * 100, 1)}.`,
        `(C) Giriş 6 × 0,5 = 3 W → η = %${fmt(ETA_V * 100, 1)}.`,
        'Yorum: hızı direnç ile düşürmek verimi yarıdan fazla azaltır; gerilim kontrolü (PWM) verimi korur.',
      ],
      answer: `A: %${fmt(ETA_A * 100, 1)}, B: %${fmt(ETA_SER * 100, 1)}, C: %${fmt(ETA_V * 100, 1)}`,
      verify: [[ETA_V, 5 / 6, 0.001]],
    },
    {
      kind: 'turetme',
      diff: 2,
      q: 'E = Kω, T = KI_a ve V = E + I_aR_a denklemlerinden hız–moment doğrusunu ω = V/K − (R_a/K²)T biçiminde türet. Seri R eklenince ve V değişince doğrunun nasıl değiştiğini denklemden göster.',
      solution: [
        'I_a = T/K’yı gerilim denklemine koy: V = Kω + (T/K)R_a.',
        'ω’yı yalnız bırak: ω = V/K − (R_a/K²)T.',
        'Seri R: R_a → R_a + R; kesişim V/K aynı, eğim (R_a + R)/K² büyür: hız yüke daha bağımlı.',
        'V değişirse: eğim aynı, kesişim V/K değişir: doğru paralel kayar.',
      ],
      answer: 'ω = V/K − (R_a/K²)T; R eğimi, V kesişimi değiştirir.',
    },
    {
      kind: 'turetme',
      diff: 3,
      q: 'Doğrusal hız–moment karakteristiği olan motorun en büyük mekanik gücü ω₀/2’de verdiğini ve bu noktada (yalnız bakır kaybıyla) veriminin %50 olduğunu **göster**. Neden motorlar bu noktada sürekli çalıştırılmaz?',
      solution: [
        'P = T·ω, T = T_k(1 − ω/ω₀) → P = T_k(ω − ω²/ω₀).',
        'dP/dω = T_k(1 − 2ω/ω₀) = 0 → ω = ω₀/2; P_max = T_kω₀/4 = (KV/R_a)(V/K)/4 = V²/(4R_a).',
        'Bu noktada E = V/2; verim E·I/(V·I) = %50. Bu, maksimum güç aktarımı teoreminin (R_yük = R_iç) motor karşılığıdır.',
        'Sürekli çalışmada giriş gücünün yarısı sargıda ısıya döner; akım anma akımının çok üstündedir. Motorlar boşta hızın %70–90’ı civarında, verimli bölgede çalıştırılır; ω₀/2 ancak kısa süreli tepe güç için kullanılır.',
      ],
      answer: 'dP/dω = 0 → ω = ω₀/2, P_max = V²/4R_a, η = %50; ısınma yüzünden sürekli kullanılmaz.',
    },
    {
      kind: 'yorum',
      diff: 2,
      q: 'Derste moment 25’ten 50 mN·m’ye çıkınca hız 220’den 200 rad/s’ye indi. Aynı motora 12 Ω seri direnç eklenseydi aynı moment artışında hız ne kadar değişirdi? Sonuçları “sert” ve “yumuşak” karakteristik kavramlarıyla yorumla.',
      solution: [
        `Eğim (R_a)/K² = 800 rad/s per N·m → ΔT = 25 mN·m için Δω = 20 rad/s (%9).`,
        `Seri 12 Ω ile eğim (2 + 12)/0,0025 = 5600 → aynı ΔT için Δω = ${fmt(5600 * 0.025, 0)} rad/s; ω₀ = 240’tan T = 25 mN·m’de ${fmt(240 - 5600 * 0.025, 0)}, 50 mN·m’de ${fmt(240 - 5600 * 0.05, 0)} rad/s (yani durur!).`,
        'Küçük R_a sert karakteristik verir: hız yükten az etkilenir (hassas hız gerektiren işler). Seri direnç yumuşak karakteristik verir: yük biraz artınca hız çöker.',
        'Bu yüzden hız kontrolü direnç yerine gerilimle yapılır; geri beslemeli sürücüler sertliği daha da artırır.',
      ],
      answer: 'R_a ile Δω = 20 rad/s (sert); seri 12 Ω ile Δω = 140 rad/s, motor 50 mN·m’de durur (yumuşak).',
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'Bu motorla (R_a = 2 Ω, K = 0,05) 40 mN·m’lik yük 150 rad/s’de döndürülecek. 12 V kaynaktan PWM ile besleme yapılacak. Gerekli ortalama endüvi gerilimini, doluluk oranını ve akımı bul; motorun ısıl sınırı 1,2 A ise tasarımı değerlendir.',
      given: ['T = 40 mN·m, ω = 150 rad/s', 'V_dc = 12 V, I_anma = 1,2 A'],
      solution: [
        `I_a = T/K = ${fmt(ID, 2)} A ≤ 1,2 A: sürekli çalışma uygun.`,
        `E = Kω = ${fmt(ED, 2)} V; V_ort = E + I_aR_a = ${fmt(VD, 2)} V.`,
        `D = V_ort/V_dc = ${fmt(DD, 3)} (analogWrite ≈ ${Math.round(DD * 255)}).`,
        `Verim (bakır) = E/V = %${fmt((ED / VD) * 100, 1)}; kalan %${fmt((1 - DD) * 100, 0)} doluluk payı yük artışlarını karşılar.`,
        'Gerekçe: PWM frekansı (≥ 20 kHz) endüvi endüktansıyla akım dalgalılığını küçük tutar; hız yük değişimlerine karşı korunacaksa enkoder geri beslemesi eklenir.',
      ],
      answer: `I_a = 0,8 A, V_ort ≈ ${fmt(VD, 1)} V, D ≈ ${fmt(DD, 2)}; ısıl sınır içinde`,
      verify: [[(VD - ID * CRA) / CK, WD, 0.001]],
    },
  ],
};

// ================================================================ 25.4 PWM ve H-köprü
const HRM = 20;
const HRON = 1.6;
const VON = (12 * HRM) / (HRM + 2 * HRON);
const ION = 12 / (HRM + 2 * HRON);
const D0 = 128 / 255;
const VORT0 = D0 * VON;
const DT = 7.75 / VON;
const HIZ = Math.round(DT * 255);
const D1 = 191 / 255;
const VORT1 = D1 * VON;
const PM = (D1 * VON ** 2) / HRM;
const PMbad = VORT1 ** 2 / HRM;
// dalgalılık
const LA = 10e-3;
const FPWM = 20e3;
const DR = 0.5;
const DI_APPROX = (VON * DR * (1 - DR)) / (LA * FPWM);
const TP = 1 / FPWM;
const TAUA = LA / HRM;
const DI_EXACT =
  ((VON / HRM) * (1 - Math.exp((-DR * TP) / TAUA)) * (1 - Math.exp((-(1 - DR) * TP) / TAUA))) / (1 - Math.exp(-TP / TAUA));
// köprü kaybı
const PBR = D1 * ION ** 2 * 2 * HRON;
const ETAB = PM / (PM + PBR);
// frekans tasarımı
const LT = 1e-3;
const DIMAX = 0.1;
const FMIN = (12 * 0.25) / (LT * DIMAX);
const FSEL = 40e3;
const PSW = 0.5 * 12 * 1 * 200e-9 * FSEL;

const pwm = {
  id: 'l25-pwm',
  intro: [
    { h: 'Kıyıcı (PWM) ile ortalama gerilim' },
    { p: 'Bir anahtar kaynağı motora periyodik olarak bağlayıp ayırırsa motor, endüvi endüktansı ve mekanik ataleti sayesinde anlık gerilimi değil **ortalamasını** görür. İletimde kalınan sürenin periyoda oranı **doluluk oranı** D’dir. Anahtar ya tam iletimde (V ≈ 0) ya tam kesimde (I = 0) olduğundan üzerinde çok az güç harcanır: PWM, seri dirençle kontrolden çok daha verimlidir.' },
    { formula: 'V_ort = D·V_on        V_on = V_dc·R_a / (R_a + 2·R_on)        D = analogWrite değeri / 255', where: 'R_on: köprüdeki her anahtarın iletim direnci (akım yolunda iki anahtar vardır). Derste L298N için R_on ≈ 1,6 Ω, R_a = 20 Ω → V_on ≈ 10,34 V.' },
    { formula: 'Omik yükte güç:  P = D·V_on²/R_a  ≠  V_ort²/R_a\nAkım dalgalılığı (τ_a = L_a/R_a ≫ T):  ΔI ≈ V_on·D·(1 − D) / (L_a·f)', where: 'Güç etkin (RMS) değerle hesaplanır: V_rms = V_on·√D. Dalgalılık D = 0,5’te en büyüktür ve f ile L_a arttıkça azalır.' },
    { h: 'H-köprü ve dört bölge' },
    { table: { head: ['Bölge', 'V', 'I', 'Çalışma'], rows: [['I', '+', '+', 'ileri motor'], ['II', '+', '−', 'ileri frenleme (enerji kaynağa döner)'], ['III', '−', '−', 'geri motor'], ['IV', '−', '+', 'geri frenleme']] } },
    { list: [
      'L298N: IN1 = HIGH, IN2 = LOW → ileri; IN1 = LOW, IN2 = HIGH → geri; IN1 = IN2 (ENA HIGH) → motor uçları kısa devre: hızlı fren; ENA = LOW → serbest bırakma.',
      'Aynı koldaki iki anahtar asla birlikte iletime girmemeli (kaynağı kısa devre eder): sürücüler arada ölü zaman bırakır.',
      'L298N bipolar transistörlüdür; ≈ 1,5–2 V düşüm ve ısı üretir. MOSFET köprüler (R_on onlarca mΩ) çok daha verimlidir.',
    ] },
    { box: 'mistake', text: 'Motor gücünü V_ort²/R ile hesaplamak: D = 0,75’te 3,0 W bulunur, gerçek değer ≈ 4,0 W’tır. Ayrıca köprü düşümünü unutup V_ort = D·V_dc yazmak; L298N ile 12 V’ta motora yalnız ≈ 10,3 V ulaşır.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'PWM ile hız kontrolünün ilkesini açıkla. Neden seri dirençle hız kontrolünden daha verimlidir?',
      solution: [
        'Anahtar periyodik olarak açılıp kapanır; motor endüktansı akımı, rotor ataleti hızı süzdüğü için motor ortalama gerilimi (D·V) görür.',
        'Hız ortalama gerilimle (ω ≈ (V_ort − I_aR_a)/K) ayarlanır.',
        'Anahtar iletimde V ≈ 0 (yalnız küçük R_on düşümü), kesimde I = 0: her iki durumda P = V·I ≈ 0. Kayıp yalnız iletim direnci ve geçiş anlarındadır.',
        'Seri direnç ise fazla gerilimi sürekli I²R olarak ısıya çevirir; düşük hızda verim çok düşer.',
      ],
      answer: 'Motor ortalamayı görür; anahtar ya tam açık ya tam kapalı olduğundan kayıp çok küçük.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: '`analogWrite(ENA, 128)` için doluluk oranını bul. 24 V’luk ideal bir kıyıcıda D = 0,3 ise ortalama çıkış gerilimi nedir?',
      solution: [
        `D = 128/255 = ${fmt(D0, 4)} ≈ %${fmt(D0 * 100, 1)}.`,
        'İdeal kıyıcı: V_ort = D·V = 0,3 × 24 = 7,2 V.',
      ],
      answer: `D ≈ %${fmt(D0 * 100, 1)}; V_ort = 7,2 V`,
      verify: [[0.3 * 24, 7.2, 0.001]],
    },
    {
      kind: 'devre',
      diff: 1,
      q: 'L298N köprüsü 12 V’tan besleniyor, her anahtarın iletim direnci ≈ 1,6 Ω, motor (kilitli rotor) 20 Ω. İletim aralığında motor uçlarındaki gerilimi ve köprüde kalan gerilimi bul.',
      given: ['V_dc = 12 V, R_on = 1,6 Ω (her anahtar), R_a = 20 Ω'],
      solution: [
        'Akım yolu: üst anahtar → motor → alt anahtar: toplam 20 + 2 × 1,6 = 23,2 Ω.',
        `I_on = 12/23,2 = ${fmt(ION, 4)} A.`,
        `V_on = I_on·R_a = ${fmt(VON, 3)} V; köprüde ${fmt(12 - VON, 2)} V kalır.`,
      ],
      answer: `V_on ≈ ${fmt(VON, 2)} V, köprü düşümü ≈ ${fmt(12 - VON, 2)} V`,
      verify: [[VON, ION * HRM, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Aynı devrede `hiz = 128` iken multimetrenin göstereceği ortalama motor gerilimini ve ortalama akımı hesapla.',
      solution: [
        `V_ort = D·V_on = ${fmt(D0, 4)} × ${fmt(VON, 3)} = ${fmt(VORT0, 3)} V.`,
        `I_ort = V_ort/R_a = ${fmt((VORT0 / HRM) * 1000, 1)} mA (rotor kilitli, E = 0).`,
      ],
      answer: `V_ort ≈ ${fmt(VORT0, 2)} V, I_ort ≈ ${fmt((VORT0 / HRM) * 1000, 0)} mA`,
      verify: [[VORT0 / HRM, D0 * ION, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Ortalama motor gerilimi 7,75 V olsun isteniyor. Gerekli doluluk oranını ve `hiz` değerini bul; bu değerle ortalama akımı hesapla.',
      solution: [
        `D = 7,75/${fmt(VON, 3)} = ${fmt(DT, 4)}.`,
        `hiz = D × 255 = ${fmt(DT * 255, 1)} → ${HIZ}.`,
        `${HIZ} ile V_ort = ${fmt(VORT1, 3)} V, I_ort = ${fmt((VORT1 / HRM) * 1000, 0)} mA.`,
      ],
      answer: `D ≈ ${fmt(DT, 3)}, hiz = ${HIZ}, I_ort ≈ ${fmt((VORT1 / HRM) * 1000, 0)} mA`,
      verify: [[VORT1, 7.75, 0.005]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'D = 191/255 iken motorda harcanan ortalama gücü doğru yöntemle hesapla ve V_ort²/R_a ile bulunan (yanlış) değerle karşılaştır.',
      solution: [
        `İletimde güç V_on²/R_a = ${fmt(VON ** 2 / HRM, 3)} W, kesimde 0 → P = D·V_on²/R_a = ${fmt(PM, 3)} W.`,
        `Yanlış: V_ort²/R_a = ${fmt(VORT1, 3)}²/20 = ${fmt(PMbad, 3)} W.`,
        `Oran P_doğru/P_yanlış = 1/D = ${fmt(PM / PMbad, 3)}. Güç RMS ile hesaplanır: V_rms = V_on√D = ${fmt(VON * Math.sqrt(D1), 3)} V.`,
      ],
      answer: `P ≈ ${fmt(PM, 2)} W (V_ort²/R ile ${fmt(PMbad, 2)} W bulunurdu)`,
      verify: [[PM, D1 * ION ** 2 * HRM, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'Endüvi endüktansı L_a = 10 mH, direnci 20 Ω olan motor, V_on ≈ 10,34 V ile 20 kHz’de D = 0,5 PWM ile sürülüyor. Akım dalgalılığını (tepeden tepeye) yaklaşık formülle bul ve yaklaşımın geçerliliğini değerlendir.',
      given: ['L_a = 10 mH, R_a = 20 Ω', 'f = 20 kHz, D = 0,5, V_on ≈ 10,34 V'],
      solution: [
        `τ_a = L/R = ${fmt(TAUA * 1000, 2)} ms ≫ T = ${fmt(TP * 1e6, 0)} µs: akım her periyotta çok az değişir, doğrusal yaklaşım geçerli.`,
        `ΔI ≈ V_on·D(1 − D)/(L·f) = ${fmt(VON, 2)} × 0,25 / (0,01 × 20 000) = ${fmt(DI_APPROX * 1000, 2)} mA.`,
        `Ortalama akım ≈ ${fmt((DR * VON / HRM) * 1000, 0)} mA: dalgalılık yalnız ≈ %${fmt((DI_APPROX / ((DR * VON) / HRM)) * 100, 1)}.`,
        'Düşük frekansta (ör. 490 Hz) aynı formül ≈ 0,5 A verirdi; bu artık ortalamayla kıyaslanabilir ve formül geçersizleşir (üstel çözüm gerekir), motor da uğuldar.',
      ],
      answer: `ΔI ≈ ${fmt(DI_APPROX * 1000, 1)} mA (tepeden tepeye)`,
      verify: [[DI_APPROX, DI_EXACT, 0.01]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'D = 191/255’te L298N köprüsünde (iki anahtar × 1,6 Ω) harcanan ortalama gücü ve köprü + motor sisteminin verimini hesapla. Anahtar başına 0,05 Ω’luk MOSFET köprüyle verim ne olurdu?',
      solution: [
        `İletimde akım ${fmt(ION, 4)} A; köprü kaybı P_k = D·I²·2R_on = ${fmt(PBR, 3)} W.`,
        `Motor gücü ${fmt(PM, 3)} W → η = ${fmt(PM, 3)}/(${fmt(PM, 3)} + ${fmt(PBR, 3)}) = %${fmt(ETAB * 100, 1)}.`,
        `Kısaca η = R_a/(R_a + 2R_on) = 20/23,2 = %${fmt((HRM / (HRM + 2 * HRON)) * 100, 1)}. MOSFET ile 20/20,1 = %${fmt((20 / 20.1) * 100, 1)}.`,
        'Anahtarlama kayıpları burada ihmal edildi.',
      ],
      answer: `P_köprü ≈ ${fmt(PBR, 2)} W, η ≈ %${fmt(ETAB * 100, 1)} (MOSFET ile ≈ %99,5)`,
      verify: [[ETAB, HRM / (HRM + 2 * HRON), 0.001]],
    },
    {
      kind: 'turetme',
      diff: 2,
      q: 'Motor uçlarındaki gerilim DT süre V_on, (1 − D)T süre 0 ise ortalama gerilimin V_ort = D·V_on olduğunu türet. Endüktif bir yükte (kararlı halde) ortalama akımın neden V_ort/R_a olduğunu, bobindeki ortalama gerilimin sıfır olmasıyla açıkla.',
      solution: [
        'V_ort = (1/T)∫₀ᵀ v dt = (1/T)(V_on·DT + 0) = D·V_on.',
        'Gerilim denklemi: v = R_a·i + L·di/dt + E. Bir periyot üzerinden ortalama al.',
        'Kararlı halde akım periyodiktir: i(T) = i(0) → (1/T)∫L·di/dt dt = L(i(T) − i(0))/T = 0. Bobinin ortalama gerilimi sıfırdır.',
        'Kalan: V_ort = R_a·I_ort + E → I_ort = (V_ort − E)/R_a; kilitli rotorda (E = 0) V_ort/R_a.',
      ],
      answer: 'V_ort = D·V_on; ⟨L·di/dt⟩ = 0 → I_ort = (V_ort − E)/R_a',
    },
    {
      kind: 'turetme',
      diff: 3,
      q: 'Omik yükte PWM ile harcanan ortalama gücün P = D·V_on²/R olduğunu türet ve bunun V_ort²/R’nin 1/D katı olduğunu göster. Bu fark, dalgalılığı az olan endüktif motor yükünde neden küçülür?',
      solution: [
        'Omik yükte anlık güç iletimde V_on²/R, kesimde 0 → P = (1/T)(V_on²/R)·DT = D·V_on²/R.',
        'V_ort²/R = D²V_on²/R → P/(V_ort²/R) = 1/D (D < 1 iken daima büyük).',
        'Fark, akımın da gerilimle birlikte darbeli olmasından gelir: P = I_rms²R ve I_rms = I_on√D > I_ort.',
        'Endüktif yükte akım neredeyse sabittir (dalgalılık küçük): I_rms ≈ I_ort, bakır kaybı ≈ I_ort²R. Bu yüzden yüksek PWM frekansı ve yeterli L_a, motor kayıplarını azaltır.',
      ],
      answer: 'P = D·V_on²/R = (1/D)·V_ort²/R; endüktif yükte I_rms ≈ I_ort olduğundan fark kaybolur.',
    },
    {
      kind: 'kod',
      diff: 2,
      q: 'Dersteki L298N kodunu (ENA = 5, IN1 = 7, IN2 = 8) yönü tersine çevirecek ve ardından motoru **hızlı frenleyecek** biçimde nasıl değiştirirsin? Hızlı fren ile serbest bırakma arasındaki farkı açıkla.',
      given: ['digitalWrite(IN1, ileri ? HIGH : LOW);', 'digitalWrite(IN2, ileri ? LOW : HIGH);', 'analogWrite(ENA, hiz);'],
      solution: [
        'Yön: `bool ileri = false;` → IN1 = LOW, IN2 = HIGH; köprünün öbür çaprazı iletir, motor gerilimi ve akımı ters işaretli olur (III. bölge).',
        'Hızlı fren: `digitalWrite(IN1, LOW); digitalWrite(IN2, LOW); analogWrite(ENA, 255);` — iki çıkış aynı potansiyele çekilir, motor uçları kısa devre olur.',
        'Frende motor jeneratör gibi çalışır: E zıt EMK’sı kısa devre üzerinden I = E/R_a akımı sürer, bu akımın momenti dönmeye karşıdır (II/IV. bölge); kinetik enerji R_a’da ısıya döner, motor hızla durur.',
        'Serbest bırakma: `analogWrite(ENA, 0)` — tüm anahtarlar kesimde, akım yolu yok (modüldeki serbest geçiş diyotları hariç), motor yalnız sürtünmeyle yavaşça durur.',
        'Yön değiştirmeden önce kısa bir fren/bekleme vermek, ters gerilimin dönen motora binmesiyle oluşacak büyük akım tepesini önler.',
      ],
      answer: 'Ters yön: IN1 = LOW, IN2 = HIGH; hızlı fren: IN1 = IN2 = LOW, ENA = 255 (uçlar kısa); serbest: ENA = 0.',
    },
    {
      kind: 'yorum',
      diff: 2,
      q: 'Bir H-köprü sürücüsünde motor yavaşlatılırken osiloskop motor geriliminin hâlâ pozitif, ama akım probunun negatif akım gösterdiğini ölçüyor. Bu ölçümü dört bölgeli çalışma açısından yorumla. Enerji nereye gidiyor?',
      solution: [
        'V > 0, I < 0: II. bölge, ileri frenleme. Makine hâlâ ileri dönüyor (E > 0) ama akım ters yönde: üretilen moment (T = KI) dönmeye karşı.',
        'Bu, ortalama gerilim zıt EMK’nın altına indirildiğinde olur: I = (V_ort − E)/R_a < 0.',
        'Güç V·I < 0: makine jeneratör gibi çalışıp enerjiyi köprü üzerinden kaynağa geri verir (rejeneratif fren).',
        'Kaynak bir pil ise şarj olur; bir adaptörse geri enerjiyi alamaz, DC bara gerilimi yükselir — bu yüzden sürücülerde fren direnci ya da aşırı gerilim koruması gerekir.',
      ],
      answer: 'II. bölge (ileri frenleme): E > V_ort, güç kaynağa döner; bara gerilimi yükselebilir.',
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'Endüvi endüktansı 1 mH olan 12 V’luk bir motor MOSFET köprüyle sürülecek. Akım dalgalılığı D = 0,5’te 0,1 A’i geçmemeli ve PWM duyulmamalı. En düşük PWM frekansını bul, bir frekans seç; 1 A’de anahtar başına geçiş süresi (t_r + t_f) 200 ns ise anahtarlama kaybını kestir ve seçimini gerekçelendir.',
      given: ['L_a = 1 mH, V = 12 V', 'ΔI ≤ 0,1 A, I = 1 A, t_r + t_f = 200 ns'],
      solution: [
        `ΔI ≈ V·D(1 − D)/(L·f) ≤ 0,1 → f ≥ 12 × 0,25/(10⁻³ × 0,1) = ${fmt(FMIN / 1000, 0)} kHz.`,
        'Duyulmama için f > 20 kHz zaten sağlanıyor; L_a toleransına (doyma, sıcaklık) karşı pay bırakarak f = 40 kHz seçilir (40 kHz’de ΔI ≈ 75 mA).',
        `Anahtarlama kaybı ≈ ½·V·I·(t_r + t_f)·f = ½ × 12 × 1 × 200·10⁻⁹ × ${fmt(FSEL, 0)} = ${fmt(PSW * 1000, 0)} mW (anahtarlanan kol başına).`,
        'Gerekçe: frekansı artırmak dalgalılığı ve gürültüyü azaltır ama anahtarlama kaybı f ile doğrusal artar; 40 kHz’de kayıp hâlâ küçüktür. Arduino’nun varsayılan 490/980 Hz PWM’i bu motor için çok düşüktür; zamanlayıcı yeniden ayarlanmalı ya da sürücünün kendi PWM’i kullanılmalı.',
      ],
      answer: `f ≥ ${fmt(FMIN / 1000, 0)} kHz (40 kHz seçilir); anahtarlama kaybı ≈ ${fmt(PSW * 1000, 0)} mW`,
      verify: [[(12 * 0.25) / (LT * FMIN), DIMAX, 0.001]],
    },
  ],
};

// ================================================================ 25.5 BLDC ve ESC
const KV = 2450;
const KT = 60 / (2 * PI * KV);
const E920 = 9000 / 920;
const FEL = (14 * 12000) / 120;
const NS6 = (120 * 50) / 6;
const VP = 16;
const DE = 0.48;
const VM = 0.985 * DE * VP;
const NRPM = 16300;
const RM = 0.052;
const I0M = 1.3;
const EB = NRPM / KV;
const IB = (VM - EB) / RM;
const IBb = (VM * KV - NRPM) / (KV * RM);
const IPIL = DE * IB;
const PPIL = VP * IPIL;
const PMOT = VM * IB;
const NS4 = (120 * 50) / 4;
const SLIP = (NS4 - 1440) / NS4;
const ETAM = (1 - (IB * RM) / VM) * (1 - I0M / IB);
const ISTARB = Math.sqrt((VM * I0M) / RM);
const ETAMAX = (1 - Math.sqrt((I0M * RM) / VM)) ** 2;
let etaBScan = 0;
let iBScan = 0;
for (let k = 1500; k <= 140000; k++) {
  const I = k / 1000;
  const e = (1 - (I * RM) / VM) * (1 - I0M / I);
  if (e > etaBScan) {
    etaBScan = e;
    iBScan = I;
  }
}
const TB = KT * (IB - I0M);
const WB5 = (NRPM * 2 * PI) / 60;
const PMB = TB * WB5;
const PMBb = EB * (IB - I0M);
const DI5 = 1.76;
const DN5 = DI5 * RM * KV;
// tasarım: 6S, hover 12 000 dev/dk
const V6S = 22.2;
const KVD = 12000 / (0.5 * V6S * 0.9);

const bldc = {
  id: 'l25-bldc',
  intro: [
    { h: 'Fırçasız DC motor = elektronik komütasyonlu DC makine' },
    { p: 'Fırçalı DC motorda fırça ve kolektör, rotor döndükçe akımı doğru sargıya mekanik olarak aktarır (komütasyon). **Fırçasız (BLDC)** motorda mıknatıslar rotordadır, sargılar sabittir; komütasyonu **ESC** (elektronik hız kontrolcüsü) yapar: rotor konumunu (Hall sensörleri ya da zıt EMK’nın sıfır geçişleri) izleyip üç fazlı köprüdeki anahtarları sırayla iletime sokar. DC taraftan bakıldığında davranış fırçalı makinenin aynısıdır.' },
    { formula: 'E = n / KV        V_m = E + I·R_m        K_t = 60 / (2π·KV)  [N·m/A]\nV_m ≈ D·V_pil        I_pil ≈ D·I        f_el = p·n / 120', where: 'KV: dev/dk/V (yüksüz hız sabiti), n: dev/dk, R_m: sargı direnci, p: kutup sayısı (çift kutup değil, toplam kutup). ESC kıyıcı gibi çalışır: gerilimi D ile düşürür, akımı 1/D ile yükseltir.' },
    { list: [
      'Küçük R_m (onlarca mΩ) → çok sert hız–moment karakteristiği: bir voltun altındaki V_m − E farkı onlarca amper akım demektir.',
      'Boşta akım I₀ (sürtünme + demir kayıpları) momente katkı vermez: T = K_t·(I − I₀).',
      'Verim η(I) = (1 − I·R_m/V)·(1 − I₀/I); en büyük değeri I* = √(V·I₀/R_m)’de.',
      'Gaz sinyali: 1000–2000 µs darbe (50 Hz servo protokolü); ESC açılışta en düşük gazı görünce “silahlanır”.',
    ] },
    { h: 'AC makinelere köprü' },
    { formula: 'Senkron hız:  n_s = 120·f / p        Kayma:  s = (n_s − n) / n_s        Rotor akım frekansı:  s·f', where: 'Senkron motor (ve BLDC) alanla aynı hızda döner (kayma yok). Asenkron (indüksiyon) motor rotorda akım endükleyebilmek için alanın biraz gerisinde kalmak zorundadır.' },
    { box: 'mistake', text: 'KV’yi rad/s/V ile karıştırmak ya da K_t’yi 1/KV almak: SI’da K_t = K_e = 60/(2π·KV) N·m/A’dir (2450KV için ≈ 3,9 mN·m/A). Bir de: pil akımını motor akımına eşit sanmak; yarım gazda pil, motor akımının yaklaşık yarısını çeker.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Fırçasız DC motorda fırça ve kolektörün görevini ne üstlenir? BLDC’nin fırçalı motora göre üstünlüklerini ve bedelini açıkla.',
      solution: [
        'Komütasyonu ESC içindeki üç fazlı evirici (6 anahtar) yapar; rotor konumu Hall sensörleri ya da sargılardaki zıt EMK’nın sıfır geçişleriyle algılanır.',
        'Üstünlükler: fırça aşınması ve kıvılcım yok (uzun ömür, az gürültü), sargılar statorda olduğu için ısı kolay atılır, yüksek hız ve güç yoğunluğu, yüksek verim.',
        'Bedel: elektronik sürücü zorunlu (maliyet, yazılım), sensörsüz sürüşte çok düşük hızda konum bilinmez (kalkış zorluğu).',
      ],
      answer: 'ESC’deki evirici + rotor konum bilgisi (elektronik komütasyon).',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: '920KV’lik bir motor 9000 dev/dk dönerken zıt EMK’sı ne kadardır? 2450KV’lik motorun moment sabitini (N·m/A) bul.',
      solution: [
        `E = n/KV = 9000/920 = ${fmt(E920, 2)} V.`,
        `K_t = 60/(2π·KV) = 60/(2π × 2450) = ${fmt(KT * 1000, 3)} mN·m/A.`,
        'Yorum: yüksek KV, düşük K_t demektir: hızlı döner ama aynı moment için daha çok akım ister.',
      ],
      answer: `E ≈ ${fmt(E920, 1)} V; K_t ≈ ${fmt(KT * 1000, 2)} mN·m/A`,
      verify: [[KT, 1 / ((KV * 2 * PI) / 60), 0.001]],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: '14 kutuplu bir drone motoru 12 000 dev/dk’da dönüyor: sargı akımlarının elektriksel frekansı nedir? 6 kutuplu, 50 Hz’lik bir senkron motorun hızı nedir?',
      solution: [
        `f_el = p·n/120 = 14 × 12 000/120 = ${fmt(FEL, 0)} Hz.`,
        `n_s = 120·f/p = 120 × 50/6 = ${fmt(NS6, 0)} dev/dk.`,
        'Yorum: ESC her elektriksel periyotta 6 komütasyon adımı yapar: 1400 Hz’de saniyede 8400 adım.',
      ],
      answer: `${fmt(FEL, 0)} Hz; ${fmt(NS6, 0)} dev/dk`,
      verify: [[FEL, 1400, 0.001]],
    },
    {
      kind: 'devre',
      diff: 2,
      q: '4S LiPo (16 V) ile beslenen ESC, D = 0,48 doluluk oranıyla kıyıyor (ESC iletim kaybı katsayısı 0,985). 2450KV, R_m = 52 mΩ’luk motor pervaneyle 16 300 dev/dk dönüyor. Motor gerilimini, zıt EMK’yı ve motor akımını bul.',
      given: ['V_pil = 16 V, D = 0,48, V_m = 0,985·D·V_pil', 'KV = 2450, R_m = 0,052 Ω, n = 16 300 dev/dk'],
      solution: [
        `V_m = 0,985 × 0,48 × 16 = ${fmt(VM, 3)} V.`,
        `E = n/KV = 16 300/2450 = ${fmt(EB, 3)} V.`,
        `I = (V_m − E)/R_m = (${fmt(VM, 3)} − ${fmt(EB, 3)})/0,052 = ${fmt(IB, 1)} A.`,
        'Yorum: yalnız ≈ 0,9 V’luk fark, miliohmluk sargıda ≈ 17,5 A akıtıyor.',
      ],
      answer: `V_m ≈ ${fmt(VM, 2)} V, E ≈ ${fmt(EB, 2)} V, I ≈ ${fmt(IB, 1)} A`,
      verify: [[IB, IBb, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Önceki çalışma noktasında ESC’nin pilden çektiği akımı (I_pil ≈ D·I) bul; pil gücü ile motor gücünü karşılaştırarak ESC verimini hesapla.',
      solution: [
        `I_pil = 0,48 × ${fmt(IB, 2)} = ${fmt(IPIL, 2)} A.`,
        `P_pil = 16 × ${fmt(IPIL, 2)} = ${fmt(PPIL, 1)} W; P_motor = V_m·I = ${fmt(PMOT, 1)} W.`,
        `η_ESC = ${fmt(PMOT / PPIL, 3)} (= 0,985: modeldeki iletim kaybı katsayısı).`,
        'Yorum: ESC bir DC “trafosu” gibi gerilimi düşürüp akımı yükseltir; pil akımı motor akımının yarısından azdır.',
      ],
      answer: `I_pil ≈ ${fmt(IPIL, 1)} A; P_pil ≈ ${fmt(PPIL, 0)} W, P_motor ≈ ${fmt(PMOT, 0)} W, η ≈ %98,5`,
      verify: [[PMOT / PPIL, 0.985, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: '4 kutuplu, 50 Hz’lik asenkron motor tam yükte 1440 dev/dk dönüyor. Senkron hızı, kaymayı ve rotor akımlarının frekansını bul.',
      solution: [
        `n_s = 120 × 50/4 = ${fmt(NS4, 0)} dev/dk.`,
        `s = (1500 − 1440)/1500 = ${fmt(SLIP, 3)} → %${fmt(SLIP * 100, 0)}.`,
        `Rotor frekansı s·f = ${fmt(SLIP * 50, 0)} Hz.`,
      ],
      answer: `n_s = 1500 dev/dk, s = %4, f_r = 2 Hz`,
      verify: [[SLIP, 0.04, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'Aynı motorun boşta akımı I₀ = 1,3 A. Önceki çalışma noktasındaki (V_m ≈ 7,57 V, I ≈ 17,5 A) verimini hesapla. Bu gerilimde en yüksek verim hangi akımda olur ve değeri nedir?',
      given: ['V = 7,565 V, R_m = 0,052 Ω, I₀ = 1,3 A'],
      solution: [
        `η = (1 − I·R_m/V)(1 − I₀/I) = (1 − ${fmt((IB * RM) / VM, 4)})(1 − ${fmt(I0M / IB, 4)}) = %${fmt(ETAM * 100, 1)}.`,
        `En yüksek verim: I* = √(V·I₀/R_m) = ${fmt(ISTARB, 2)} A.`,
        `η_max = (1 − √(I₀R_m/V))² = %${fmt(ETAMAX * 100, 2)}.`,
        'Yorum: çalışma noktası en verimli noktanın biraz üstünde; büyük pervane akımı daha da artırıp verimi düşürür.',
      ],
      answer: `η ≈ %${fmt(ETAM * 100, 1)}; I* ≈ ${fmt(ISTARB, 1)} A’de η_max ≈ %${fmt(ETAMAX * 100, 1)}`,
      verify: [
        [ISTARB, iBScan, 0.002],
        [ETAMAX, etaBScan, 0.001],
      ],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'Önceki çalışma noktasında motorun ürettiği net momenti (T = K_t·(I − I₀)) ve mile verdiği mekanik gücü hesapla; sonucu E·(I − I₀) ile doğrula.',
      solution: [
        `K_t = ${fmt(KT * 1000, 3)} mN·m/A; T = K_t·(${fmt(IB, 2)} − 1,3) = ${fmt(TB * 1000, 1)} mN·m.`,
        `ω = 16 300 × 2π/60 = ${fmt(WB5, 0)} rad/s; P = T·ω = ${fmt(PMB, 1)} W.`,
        `E·(I − I₀) = ${fmt(EB, 3)} × ${fmt(IB - I0M, 2)} = ${fmt(PMBb, 1)} W: aynı (K_t = K_e olduğu için).`,
      ],
      answer: `T ≈ ${fmt(TB * 1000, 0)} mN·m, P_mek ≈ ${fmt(PMB, 0)} W`,
      verify: [[PMB, PMBb, 0.001]],
    },
    {
      kind: 'turetme',
      diff: 2,
      q: 'Güç dengesinden (E·I = T·ω) yola çıkarak KV ile verilen bir motorun moment sabitinin K_t = 60/(2π·KV) N·m/A olduğunu türet.',
      solution: [
        'Tanım: E = n/KV (n dev/dk). n = 60ω/(2π) → E = (60/(2π·KV))·ω = K_e·ω, K_e = 60/(2π·KV) V·s/rad.',
        'Kayıpsız dönüşüm: elektrik gücü E·I mekanik güce eşit: T·ω = E·I = K_e·ω·I.',
        'ω sadeleşir: T = K_e·I → K_t = K_e = 60/(2π·KV).',
        'Örnek: 2450KV → 3,90 mN·m/A. Birimler: V·s/rad = (W/A)·(s/rad) = N·m/A.',
      ],
      answer: 'E = (60/2πKV)ω ve Tω = EI → K_t = 60/(2π·KV)',
    },
    {
      kind: 'turetme',
      diff: 3,
      q: 'Kayıpsız bir ESC’de (kıyıcı + motor endüktansı) pil akımının ortalamasının I_pil = D·I olduğunu iki yoldan **göster**: (a) anahtar akımının dalga biçiminden, (b) güç dengesinden.',
      solution: [
        '(a) Motor endüktansı sayesinde motor akımı neredeyse sabit I’dır. Üst anahtar iletimdeyken (DT süresince) bu akım pilden çekilir; kesimdeyken akım serbest geçiş yolundan (alt anahtar/diyot) döner, pilden akım çekilmez.',
        'Ortalama: I_pil = (1/T)(I·DT) = D·I.',
        '(b) Kayıpsız: V_pil·I_pil = V_m·I ve V_m = D·V_pil → I_pil = D·I.',
        'Sonuç: kıyıcı, DC bir trafo gibi gerilimi D ile çarpar, akımı 1/D ile böler. Gerçek ESC’de iletim kayıpları V_m’yi ≈ %1–2 düşürür.',
      ],
      answer: 'I_pil = (1/T)·I·DT = D·I; ayrıca V_pil·I_pil = D·V_pil·I.',
    },
    {
      kind: 'yorum',
      diff: 2,
      q: 'Derste aynı gazda 5″ pervane 6″ pervaneyle değiştirilince motor akımı ≈ %10 arttı (≈ 1,8 A), devir ise yalnız ≈ %1,5 düştü. Bu sonucu hız–moment karakteristiğiyle yorumla ve devir düşüşünü R_m ve KV’den kestir.',
      given: ['R_m = 52 mΩ, KV = 2450', 'ΔI ≈ 1,76 A'],
      solution: [
        'Büyük pervane aynı devirde daha çok moment ister; çalışma noktası hız–moment doğrusunda sağa (daha çok moment, biraz daha az hız) kayar.',
        `Sabit V_m’de ΔE = −ΔI·R_m → Δn = −ΔI·R_m·KV = 1,76 × 0,052 × 2450 ≈ ${fmt(DN5, 0)} dev/dk (16 300’ün ≈ %${fmt((DN5 / NRPM) * 100, 1)}’i).`,
        'Çok küçük R_m karakteristiği çok sert yapar: yük değişse de hız az değişir, akım ise çok değişir. 25.3’teki fırçalı motorla aynı davranış.',
        'Pratik sonuç: pervane büyütmek ESC ve pil akımını hızla artırır; akım sınırları kontrol edilmeli.',
      ],
      answer: `Sert karakteristik: Δn ≈ ${fmt(DN5, 0)} dev/dk (%${fmt((DN5 / NRPM) * 100, 1)}), akım belirgin artar.`,
      verify: [[DN5, 224.2, 0.005]],
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: '6S LiPo (nominal 22,2 V) ile uçacak bir drone’da seçilen pervanenin askıda kalmak için ≈ 12 000 dev/dk dönmesi gerekiyor. Askıda gazın ≈ %50 olması (manevra payı) isteniyor. Yük altında devrin yüksüz değerin ≈ %90’ı olduğunu varsayarak uygun KV’yi kestir ve seçimini gerekçelendir.',
      given: ['V = 22,2 V, n_askı ≈ 12 000 dev/dk', 'Gaz ≈ 0,5, yük altında hız ≈ 0,9 × KV·V_m'],
      solution: [
        'V_m ≈ D·V = 0,5 × 22,2 = 11,1 V; yüklü devir ≈ 0,9·KV·V_m.',
        `KV ≈ 12 000/(0,5 × 22,2 × 0,9) = ${fmt(KVD, 0)} → ≈ 1200KV sınıfı bir motor.`,
        'Gerekçe: çok yüksek KV (ör. 2450) aynı devri düşük gazda verir, ama aynı moment için ≈ 2 kat akım çeker (K_t ∝ 1/KV), ESC ve pil zorlanır, verim düşer. Çok düşük KV ise tam gazda bile yeterli devre ulaşamaz, manevra payı kalmaz.',
        'Kontrol edilecekler: tam gazdaki akım ESC sınırının altında mı; pilin C değeri bu akımı verebiliyor mu; motorun en verimli akımı (I*) askı akımına yakın mı.',
      ],
      answer: `KV ≈ ${fmt(KVD, 0)} (≈ 1200KV sınıfı)`,
      verify: [[0.9 * KVD * 0.5 * V6S, 12000, 0.001]],
    },
    {
      kind: 'kavram',
      diff: 2,
      q: 'Senkron motor ile asenkron (indüksiyon) motor arasındaki temel fark nedir? Asenkron motor neden senkron hızda dönemez? BLDC hangi gruba daha yakındır?',
      solution: [
        'İkisinde de stator sargıları n_s = 120f/p hızında dönen bir manyetik alan kurar.',
        'Senkron motorda rotorun kendi alanı vardır (mıknatıs ya da DC uyartım); rotor dönen alana kilitlenir ve tam n_s’de döner.',
        'Asenkron motorda rotor alanı, dönen alanın rotor iletkenlerinde endüklediği akımlarla oluşur. Rotor n_s’de dönseydi alana göre bağıl hareket olmaz, akım endüklenmez, moment de oluşmazdı; bu yüzden rotor biraz geride kalır (kayma, tipik %2–6).',
        'BLDC, sabit mıknatıslı bir senkron makinedir: ESC alanı rotor konumuna göre döndürdüğü için kayma yoktur.',
      ],
      answer: 'Senkron: rotor alanı kendinden, kayma yok; asenkron: akım endüklenmesi için kayma şart; BLDC senkron gruptadır.',
    },
  ],
};

export default {
  level: 25,
  lessons: [trafo, zitemk, hizmoment, pwm, bldc],
};
