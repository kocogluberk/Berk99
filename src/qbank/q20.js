// Soru Bankası — Seviye 20: Robotik (23 ders).
// Bütün sayılar aşağıdaki sabitlerden hesaplanır; metin ile cevap çelişmesin diye elle sayı yazılmaz.
// Robot sabitleri ders anlatımıyla (src/lessons/l20.theory.js) aynıdır: TT motor 1:48, Ø 6,6 cm tekerlek,
// 13 cm tekerlek açıklığı, 20 delikli enkoder diski, 7,4 V pil, L298N anahtar başına 1,6 Ω.

import { OLC, twiddle23 } from '../lessons/l20.js'; // simülasyonda ölçülmüş değerler (20.17 ve sonrası)

const f = (x, d = 2) => x.toFixed(d).replace('.', ',').replace('-', '−'); // Türkçe ondalık virgül
const PI = Math.PI;
const deg = (r) => (r * 180) / PI;
const rad = (d) => (d * PI) / 180;
const Q = (kind, diff, q, rest) => ({ kind, diff, q, ...rest });

// ---- ortak robot sabitleri
const VB = 7.4; // pil (V)
const RM = 7.5; // sargı direnci (Ω)
const RSW = 1.6; // L298N anahtar başına (Ω)
const RL = RM + 2 * RSW; // devre direnci 10,7 Ω
const GEAR = 48;
const ETA = 0.65; // dişli verimi
const KE = 0.00507 * GEAR; // tekerlek milinde geri EMF sabiti (V·s/rad) ≈ 0,243
const KT = KE * ETA; // tekerlek milinde tork sabiti (N·m/A) ≈ 0,158
const TF = 0.00061 * GEAR; // tekerlekte iç sürtünme torku (N·m) ≈ 0,029
const RW = 0.033; // tekerlek yarıçapı (m)
const DW = 6.6; // tekerlek çapı (cm)
const CIRC = PI * DW; // çevre ≈ 20,73 cm
const STEP = CIRC / 20; // RISING: darbe başına ≈ 1,037 cm
const STEPC = CIRC / 40; // CHANGE: kenar başına ≈ 0,518 cm
const B = 13; // tekerlek açıklığı (cm)
const G = 9.81;
const C_SOUND = 34300; // cm/s

// ==================================================================== 20.1 Motor
const M1_F = 0.08 / RW;
const M1_RPM = 9600 / GEAR;
const M1_V = (M1_RPM / 60) * CIRC;
const M1_IST = 6 / RM;
const M1_TST = KT * M1_IST - TF;
const M1_N = 150;
const M1_W = (M1_N * 2 * PI) / 60;
const M1_E = KE * M1_W;
const M1_I = (6 - M1_E) / RM;
const M1_TAU = KT * M1_I;
const M1_FOP = M1_TAU / RW;
const M1_D = 150 / 255;
const M1_VAVG = M1_D * VB;
const M1_IM = 0.25;
const M1_IIDLE = 0.022;
const M1_ITOT = 2 * M1_IM + M1_IIDLE;
const M1_HRS = 2.0 / M1_ITOT;
const M1_VDROP = M1_IM * 2 * RSW;
const M1_N2 = (M1_RPM * GEAR) / 120;
const M1_T2 = (0.1 * 120) / GEAR;
const M1_TS = TF * 1.25;
const M1_DST = (M1_TS * RL) / (KT * VB);
const M1_PWMST = 255 * M1_DST;
const M1_SOFT = (255 / 5) * 20;

const L_MOTOR = {
  id: 'l20-motor',
  intro: [
    { h: 'Gerilimden itişe' },
    { p: 'Fırçalı DC motorda **tork akımla orantılıdır**; motor dönerken bir de dinamo gibi beslemeye karşı **geri EMF** üretir. Sargı direnci R olduğundan besleme gerilimi ikiye bölünür: V = I·R + E. Buradan akım çözülür. Motor kilitliyken (ω = 0) geri EMF sıfırdır ve akım en büyüktür (**kilitlenme akımı**); boşta dönerken E beslemeye yaklaşır, akım küçülür.' },
    { formula: 'τ = Kt · I &nbsp;&nbsp;&nbsp; E = Ke · ω &nbsp;&nbsp;&nbsp; I = (V − Ke·ω) / R', where: 'τ: tork (N·m), I: akım (A), ω: açısal hız (rad/s; 1 tur = 2π rad), Kt: tork sabiti (N·m/A), Ke: geri EMF sabiti (V·s/rad), R: sargı direnci (Ω)' },
    { p: 'Bu iki denklem **tork–hız doğrusunu** verir: yük arttıkça çalışma noktası sola kayar, hız düşer, akım artar. Mekanik güç P = τ·ω, boşta devrin yarısında en büyüktür. TT motorun içindeki **1:48 dişli** devri 48’e böler, torku 48 ile çarpar (verim %65 olduğundan gerçekte ~31 kat). Tekerlek milinden bakınca Ke ≈ 0,243 V·s/rad, Kt ≈ 0,158 N·m/A olur.' },
    { formula: 'F = τ / r &nbsp;&nbsp;&nbsp; v = ω · r', where: 'F: tekerleğin yere uyguladığı itiş (N), r: tekerlek yarıçapı (m). Küçük tekerlek daha çok itiş, büyük tekerlek daha çok hız verir.' },
    { table: { head: ['Büyüklük', 'TT motor (6 V, tekerlekte)'], rows: [['Boşta devir', '~200 dev/dk'], ['Kilitlenme akımı', `6 / 7,5 = ${f(M1_IST, 1)} A`], ['Kilitlenme torku', '~0,1 N·m (≈ 1 kg·cm)'], ['Tekerlek', 'Ø 6,6 cm, çevre ≈ 20,73 cm']] } },
    { h: 'H köprüsü ve PWM' },
    { p: '**H köprüsü** (L298N) dört anahtarla akımın yönünü çevirir: IN1/IN2 yönü seçer, ENA köprüyü açar. IN1 = IN2 iken motorun iki ucu aynı gerilimdedir: **fren**. ENA = 0 iken çıkışlar açıktır: motor **serbest** yavaşlar. ENA’ya verilen PWM’in **görev oranı** D = PWM / 255’tir. Çok küçük PWM’de tork durgun sürtünmeyi yenemez: motor **ölü bölgede** kalır, vınlar ama dönmez. Ani tam gaz tekerleği kaydırır ve pil gerilimini çökertir; çözüm **yumuşak kalkıştır** (PWM’i adım adım artırmak).' },
    { box: 'mistake', text: '“PWM yarıya inince hız da yarıya iner” sanmak. ENA kapalıyken motor serbest döner ve hızını büyük ölçüde korur; ölü bölgenin altında ise hız sıfırdır. PWM ile hız arasındaki ilişki doğrusal değildir.' },
    { recap: ['τ = Kt·I; I = (V − Ke·ω)/R: yük artınca hız düşer, akım artar.', 'Dişli: devir ÷ oran, tork × oran × verim. İtiş F = τ/r.', 'IN1/IN2 yön, ENA’daki PWM hız; IN1 = IN2 fren, ENA = 0 serbest.', 'Ölü bölge: bu robotta PWM ≈ 85’in altında kalkış yok.'] },
  ],
  questions: [
    Q('kavram', 1, 'Motor kilitliyken (dönmüyorken) neden en büyük akımı çeker, boşta dönerken neden akımı küçüktür? Geri EMF kavramını kullanarak açıkla.', {
      hint: 'I = (V − Ke·ω) / R denklemine ω = 0 ve büyük ω koy.',
      solution: [
        'Dönen motor bir dinamo gibi beslemeye karşı bir gerilim üretir: geri EMF, E = Ke·ω. Akımı sürükleyen, besleme ile geri EMF’nin farkıdır: I = (V − E)/R.',
        'Kilitliyken ω = 0 → E = 0 → I = V/R. Akımı sınırlayan tek şey küçük sargı direncidir; bu yüzden akım en büyüktür ve sıkışmış motor ısınır.',
        'Boşta hızla dönerken E beslemeye yaklaşır, (V − E) küçülür, akım da küçülür. Yük eklenince hız düşer, E azalır, akım (ve tork) artar.',
        'Değerlendirmede beklenen noktalar: geri EMF’nin hıza bağlı olması, I = (V − Ke·ω)/R, kilitlenmede I = V/R ve bunun ısınmaya yol açması.',
      ],
      answer: 'Kilitliyken geri EMF sıfırdır, I = V/R en büyüktür; dönerken geri EMF beslemeye yaklaştığı için akım küçülür.',
    }),
    Q('hesap', 1, 'Tekerlekte tork **0,08 N·m**, tekerlek yarıçapı **3,3 cm**. Tek tekerleğin yere uygulayabileceği itiş kuvveti kaç N?', {
      given: ['τ = 0,08 N·m', 'r = 3,3 cm = 0,033 m'],
      hint: 'Kuvvet = tork / kol uzunluğu; yarıçapı metreye çevir.',
      solution: ['F = τ / r.', `F = 0,08 / 0,033 ≈ ${f(M1_F)} N.`, 'Yorum: büyük tekerlek takılsaydı aynı torkla itiş azalırdı, hız artardı.'],
      answer: `≈ ${f(M1_F)} N`,
      verify: [[M1_F, 2.424, 0.01]],
    }),
    Q('hesap', 1, 'Motor milinde **9600 dev/dk** dönüyor, dişli **1:48**, tekerlek Ø **6,6 cm**. Robot yüksüzken en çok kaç cm/s gider?', {
      given: ['n_motor = 9600 dev/dk', 'oran 1:48', 'd = 6,6 cm'],
      hint: 'Önce tekerlek devri, sonra çevre × saniyedeki tur.',
      solution: [`Tekerlek devri: 9600 / 48 = ${f(M1_RPM, 0)} dev/dk.`, `Saniyedeki tur: ${f(M1_RPM, 0)} / 60 ≈ ${f(M1_RPM / 60, 3)} tur/s.`, `Çevre: π · 6,6 ≈ ${f(CIRC)} cm.`, `v = ${f(M1_RPM / 60, 3)} · ${f(CIRC)} ≈ ${f(M1_V, 1)} cm/s.`],
      answer: `≈ ${f(M1_V, 1)} cm/s (sürtünme yüzünden gerçekte biraz az)`,
      verify: [[M1_V, 69.12, 0.01]],
    }),
    Q('hesap', 2, 'TT motor 6 V ile kilitli tutuluyor. Sargı direnci 7,5 Ω, tekerlek milinde Kt = 0,158 N·m/A, dişli iç sürtünmesi tekerlekte 0,029 N·m. Kilitlenme akımı ve tekerlekte kalan net tork ne olur?', {
      given: ['V = 6 V, R = 7,5 Ω', `Kt ≈ ${f(KT, 3)} N·m/A`, `τ_sürtünme ≈ ${f(TF, 3)} N·m`],
      hint: 'Kilitliyken ω = 0, geri EMF yok.',
      solution: [`ω = 0 → E = 0 → I = V / R = 6 / 7,5 = ${f(M1_IST, 2)} A.`, `Elektromanyetik tork: Kt · I = ${f(KT, 3)} · ${f(M1_IST, 2)} ≈ ${f(KT * M1_IST, 3)} N·m.`, `İç sürtünmeyi düş: ${f(KT * M1_IST, 3)} − ${f(TF, 3)} ≈ ${f(M1_TST, 3)} N·m.`, 'Bu, ders tablosundaki “~0,1 N·m (≈ 1 kg·cm)” kilitlenme torkuyla uyumludur.'],
      answer: `I = ${f(M1_IST, 1)} A, net tork ≈ ${f(M1_TST, 3)} N·m`,
      verify: [[M1_IST, 0.8, 0.001], [M1_TST, 0.0973, 0.01]],
    }),
    Q('hesap', 2, 'Robot halıda yavaşladı: tekerlek **150 dev/dk** dönüyor, motor uçlarında **6 V** var. Motor kaç amper çeker, tekerlek yere kaç N itiş uygular? (R = 7,5 Ω, Ke = 0,243 V·s/rad, Kt = 0,158 N·m/A, r = 3,3 cm; iç sürtünmeyi ihmal et.)', {
      given: ['V = 6 V, n = 150 dev/dk', `Ke ≈ ${f(KE, 3)}, Kt ≈ ${f(KT, 3)}`, 'R = 7,5 Ω, r = 0,033 m'],
      hint: 'dev/dk → rad/s: × 2π / 60.',
      solution: [`ω = 150 · 2π / 60 ≈ ${f(M1_W)} rad/s.`, `E = ${f(KE, 3)} · ${f(M1_W)} ≈ ${f(M1_E)} V.`, `I = (6 − ${f(M1_E)}) / 7,5 ≈ ${f(M1_I, 3)} A.`, `τ = ${f(KT, 3)} · ${f(M1_I, 3)} ≈ ${f(M1_TAU, 4)} N·m; F = τ / r ≈ ${f(M1_FOP)} N.`],
      answer: `I ≈ ${f(M1_I, 2)} A, F ≈ ${f(M1_FOP, 2)} N`,
      verify: [[M1_I, 0.2903, 0.01], [M1_FOP, 1.392, 0.01]],
    }),
    Q('hesap', 1, 'ENA’ya `analogWrite(ENA, 150)` yazıldı, pil 7,4 V. Görev oranı yüzde kaçtır? Sürücü kaybı yoksa motorun gördüğü **ortalama** gerilim kaç volttur?', {
      given: ['PWM = 150 (0–255)', 'V = 7,4 V'],
      solution: [`D = 150 / 255 ≈ ${f(M1_D, 3)} → %${f(M1_D * 100, 1)}.`, `Ortalama gerilim: D · V = ${f(M1_D, 3)} · 7,4 ≈ ${f(M1_VAVG)} V.`, 'Not: hız bu orana göre doğrusal değişmez; kapalı fazda motor serbest döner ve ölü bölge vardır.'],
      answer: `%${f(M1_D * 100, 1)}, ≈ ${f(M1_VAVG)} V`,
      verify: [[M1_D * 100, 58.82, 0.01], [M1_VAVG, 4.353, 0.01]],
    }),
    Q('hesap', 3, 'Robot düz giderken her motor **0,25 A** çekiyor; L298N’nin her anahtarı 1,6 Ω gibi davranıyor ve akım iki anahtardan geçiyor; sürücünün boşta akımı 22 mA. Motor uçlarında kaç volt kalır ve 2000 mAh’lik 7,4 V pil kaç saat dayanır?', {
      given: ['I_motor = 0,25 A (her biri)', 'R_anahtar = 1,6 Ω (×2)', 'I_boşta = 0,022 A', 'kapasite = 2,0 Ah'],
      hint: 'Pilden çekilen toplam akım iki motorun ve sürücünün toplamıdır.',
      solution: [`Sürücü düşümü: 0,25 · 2 · 1,6 = ${f(M1_VDROP, 2)} V.`, `Motor gerilimi: 7,4 − ${f(M1_VDROP, 2)} = ${f(VB - M1_VDROP, 1)} V.`, `Toplam akım: 2 · 0,25 + 0,022 = ${f(M1_ITOT, 3)} A.`, `Süre: 2,0 / ${f(M1_ITOT, 3)} ≈ ${f(M1_HRS, 2)} saat.`, 'Gerçek L298N’nin bipolar çıkışları düşük akımda ~1,5–2 V, 1 A civarında 3 V’a kadar düşürür; motor daha da az gerilim görür.'],
      answer: `≈ ${f(VB - M1_VDROP, 1)} V; ≈ ${f(M1_HRS, 1)} saat`,
      verify: [[VB - M1_VDROP, 6.6, 0.001], [M1_HRS, 3.83, 0.01]],
    }),
    Q('hesap', 2, 'TT motordaki 1:48 dişliyi **1:120** dişliyle değiştiriyorsun (verim aynı kalsın). 1:48 ile tekerlek 200 dev/dk ve 0,1 N·m veriyordu. Yeni tekerlek devri ve torku yaklaşık ne olur?', {
      given: ['eski: 200 dev/dk, 0,1 N·m, 1:48', 'yeni oran 1:120'],
      solution: ['Motor mili aynı devirde döner; tekerlek devri oranla ters orantılı.', `n₂ = 200 · 48 / 120 = ${f(M1_N2, 0)} dev/dk.`, `Tork oranla doğru orantılı: τ₂ = 0,1 · 120 / 48 = ${f(M1_T2, 2)} N·m.`, 'Dişli enerji üretmez: hızdan verir, tork alır. Robot yavaşlar ama dik yokuş çıkar.'],
      answer: `≈ ${f(M1_N2, 0)} dev/dk, ≈ ${f(M1_T2, 2)} N·m`,
      verify: [[M1_N2, 80, 0.001], [M1_T2, 0.25, 0.001]],
    }),
    Q('yorum', 2, 'Robotu düz zeminden bir **rampaya** sürüyorsun; HUD’da motor akımı yükseliyor, hız düşüyor. Bu ölçümü tork–hız doğrusu ve geri EMF ile yorumla. Pil rampada daha mı çabuk biter?', {
      solution: [
        'Rampada yerçekiminin yokuş aşağı bileşeni tekerleğe ek yük torku bindirir.',
        'Motor daha büyük tork üretmek zorundadır; tork akımla orantılı olduğu için çalışma noktası tork–hız doğrusunda sola (düşük hız, yüksek tork) kayar.',
        'Hız düşünce geri EMF (Ke·ω) azalır, I = (V − Ke·ω)/R artar: ölçülen akım artışı bunun sonucudur.',
        'Pilden çekilen akım arttığı için evet, pil daha çabuk biter. Beklenen noktalar: ek yük torku, τ = Kt·I, ω düşünce E düşer, I artar.',
      ],
      answer: 'Yük torku arttı → hız düştü → geri EMF azaldı → akım arttı; pil daha çabuk biter.',
    }),
    Q('kavram', 2, 'L298N’de (1) IN1 = 1, IN2 = 1, ENA = 1 ve (2) ENA = 0 durumlarında dönen motor ne yapar? İkisinin farkını açıkla.', {
      solution: [
        '(1) İki uç aynı gerilime bağlanır, motorun üzerinde besleme gerilimi kalmaz. Dönen motorun geri EMF’si sargı üzerinden kısa devre akımı akıtır; bu akım dönüşe karşı tork üretir: motor hızla **frenlenir**.',
        '(2) Çıkışlar açık (yüksek empedans): akım yolu yoktur, motor torksuz kalır ve yalnız sürtünmeyle **serbest** yavaşlar.',
        'Fark: fren geri EMF’yi kısa devre ederek kinetik enerjiyi ısıya çevirir, serbest bırakma enerjiyi sürtünmeye bırakır. Hedefte tam durmak için kısa fren tercih edilir.',
      ],
      answer: 'IN1 = IN2: kısa devre freni (hızlı durur); ENA = 0: serbest bırakma (yavaşça durur).',
    }),
    Q('hesap', 3, 'Tekerlekte durgun sürtünme torku 0,029 · 1,25 ≈ 0,037 N·m. Robot dururken PWM açık fazında devre akımı V / R (R = 10,7 Ω, V = 7,4 V), kapalı fazda sıfır. Kt = 0,158 N·m/A ise robotun kalkması için en az kaç PWM gerekir?', {
      given: [`τ_durgun ≈ ${f(M1_TS, 4)} N·m`, 'R = 10,7 Ω (sargı + iki anahtar)', 'V = 7,4 V', `Kt ≈ ${f(KT, 3)} N·m/A`],
      hint: 'Ortalama akım = D · V / R; Kt · I_ort ≥ τ_durgun.',
      solution: [`Gereken akım: I = τ / Kt = ${f(M1_TS, 4)} / ${f(KT, 3)} ≈ ${f(M1_TS / KT, 3)} A.`, `D · 7,4 / 10,7 = ${f(M1_TS / KT, 3)} → D ≈ ${f(M1_DST, 3)}.`, `PWM = 255 · D ≈ ${f(M1_PWMST, 1)}.`, 'Bunun altında motor akım çeker ve vınlar ama dönmez: ölü bölge. PWM 60 ile robotun kıpırdamamasının nedeni budur.'],
      answer: `≈ ${f(M1_PWMST, 0)} PWM`,
      verify: [[M1_PWMST, 85.3, 0.01]],
    }),
    Q('kod', 2, 'Yumuşak kalkış: `loop()` içinde PWM’i her turda **5** artırıp `delay(20)` bekleyen bir kod yaz. PWM 0’dan 255’e kaç milisaniyede çıkar? Neden yumuşak kalkış yapılır?', {
      given: ['motorlar(sol, sag) fonksiyonu hazır', 'HIZ = 255'],
      solution: [
        'Örnek kod: `static int pwm = 0; if (pwm < HIZ) { pwm += 5; if (pwm > HIZ) pwm = HIZ; Serial.print("pwm:"); Serial.println(pwm); delay(20); } motorlar(pwm, pwm);`',
        '`static` sayesinde pwm her turda sıfırlanmaz; `if (pwm > HIZ)` taşmayı keser.',
        `Adım sayısı: 255 / 5 = ${f(255 / 5, 0)}; süre: ${f(255 / 5, 0)} · 20 ms = ${f(M1_SOFT, 0)} ms ≈ 1 s.`,
        'Neden: ani tam gaz tekerleği kaydırır ve pilden ani akım darbesi çekip gerilimi çökertir (Arduino resetlenebilir). Rampa ikisini de önler.',
      ],
      answer: `≈ ${f(M1_SOFT, 0)} ms; kaymayı ve akım darbesini önlemek için.`,
    }),
    Q('tasarim', 3, 'Robotun daha dik bir rampayı çıkması gerekiyor ama motoru değiştiremezsin. Tekerlek çapı ve dişli oranı için ne önerirsin? Hızdan ne kaybedersin, gerekçelendir.', {
      solution: [
        'Hedef: tekerlekte daha büyük itiş F = τ/r. İki yol var: τ’yu büyütmek (daha büyük dişli oranı) ya da r’yi küçültmek (küçük tekerlek).',
        'Örnek öneri: 1:48 yerine 1:120 dişli → tork ~2,5 kat, hız ~2,5 kat düşer. Ya da Ø 6,6 yerine Ø 4,4 cm tekerlek → itiş 1,5 kat artar, hız 1,5 kat düşer.',
        'Sınır: itiş sürtünme sınırını (μ·N) aşarsa tekerlek kayar; o zaman daha yumuşak lastik ya da tahrik tekerleklerine ağırlık gerekir.',
        'Bedel: güç P = τ·ω sabit kaldığından tork artışı hız kaybıyla ödenir. Değerlendirme: F = τ/r, dişlinin hız–tork takası, sürtünme sınırı.',
      ],
      answer: 'Büyük dişli oranı ya da küçük tekerlek seç; itiş artar, hız aynı oranda düşer; sürtünme sınırını unutma.',
    }),
  ],
};

// ==================================================================== 20.2 Enkoder
const E2_N75 = 75 / STEP;
const E2_R75 = Math.round(E2_N75);
const E2_REAL75 = E2_R75 * STEP;
const E2_S8 = (PI * 8) / 20;
const E2_ARC90 = (PI * B) / 4;
const E2_P90 = E2_ARC90 / STEP;
const E2_ANG90 = deg((Math.round(E2_P90) * STEP) / (B / 2));
const E2_FARK = (47 - 50) * 25;
const E2_SOL = 170 - E2_FARK;
const E2_SAG = 170 + E2_FARK;
const E2_OVF = (32767 * STEP) / 100;
const E2_COAST = (60 * 0.08) / 2;
const E2_ARC45 = (PI * B) / 8;
const E2_P45 = E2_ARC45 / STEP;
const E2_ANG45 = deg((Math.round(E2_P45) * STEP) / (B / 2));

const L_ENKODER = {
  id: 'l20-enkoder',
  intro: [
    { h: 'Darbe say, yolu bil' },
    { p: 'Süreyle sürmek (“2 s ileri git”) pil gerilimine ve zemine bağlıdır. **Optik enkoder** ise tekerleğin dönüşünü sayar: tekerlek miline takılı **20 delikli disk**, LM393’lü optik çatalın arasından geçer; delik gelince ışık geçer ve D0 çıkışı HIGH olur. Her delik bir **darbe**dir. Ø 6,6 cm tekerleğin çevresi π·6,6 ≈ 20,73 cm olduğundan bir darbe ≈ **1,04 cm** yoldur.' },
    { formula: 'yol = darbe × π · d / delik', where: 'd: tekerlek çapı (6,6 cm), delik: diskteki delik sayısı (20). RISING turda 20, CHANGE (iki kenar) turda 40 sayar.' },
    { h: 'Kesme ve volatile' },
    { p: '`loop()` başka işle meşgulken (sonar, `delay`) darbe kaçabilir. `attachInterrupt(digitalPinToInterrupt(2), sayac, RISING)` her yükselen kenarda kısa bir fonksiyonu anında çalıştırır. Uno’da dış kesme yalnız **pin 2 ve 3**’tedir. Kesmede değişen sayaç **volatile long** tanımlanır (derleyici eski değeri yazmaçta tutmasın) ve okurken `noInterrupts()` / `interrupts()` ile korunur (dört baytlık sayı okunurken yarısı değişmesin).' },
    { h: 'Düz gitmek ve yerinde dönmek' },
    { p: 'İki motor asla özdeş değildir; aynı PWM’de robot yay çizer. Çözüm, **fark = solSay − sagSay** hatasını iki PWM’e ters yönde ekleyen **P düzeltmesidir**. Yerinde dönüşte tekerlekler zıt yöne döner; her biri çapı tekerlek açıklığı B olan çemberin yayını çizer.' },
    { formula: 'yay = π · B · α / 360°', where: 'B: tekerlek açıklığı (13 cm), α: dönüş açısı. 90° → ≈ 10,2 cm ≈ 9,8 darbe; tek darbe ≈ 9° dönüş.' },
    { table: { head: ['Hareket', 'Tekerlek başına yol', 'Darbe'], rows: [['1 m ileri', '100 cm', '≈ 96,5'], ['Yerinde 90°', '≈ 10,2 cm', '≈ 9,8'], ['Yerinde 360°', '≈ 40,8 cm', '≈ 39,4']] } },
    { box: 'mistake', text: 'Hedefe varınca yalnız PWM’i sıfırlamak: robotun ataleti birkaç darbe daha yol aldırır. Hedefe yaklaşırken yavaşla, sonda çok kısa ters fren ver. Sayacı `volatile` yapmamak ya da `int` seçmek de sık hatadır.' },
    { recap: ['Bir darbe = çevre / delik ≈ 1,04 cm.', 'Kesme + volatile long sayaç: darbe kaçmaz.', 'Sayaç farkı → P düzeltmesi → düz gidiş.', 'Yerinde dönüş: yay = π·B·α/360; açı çözünürlüğü kabadır (~9°/darbe).'] },
  ],
  questions: [
    Q('kavram', 1, 'Optik enkoder nasıl darbe üretir? Darbeleri `loop()` içinde `digitalRead` ile saymak yerine neden **kesme** kullanılır?', {
      solution: [
        'Delikli disk tekerlekle döner; çatalın bir yanında kızılötesi LED, öbür yanında algılayıcı vardır. Delik gelince ışık geçer ve D0 HIGH olur, dolu kısım gelince LOW: her delik bir darbedir.',
        '`loop()` içinde sayınca döngü bir darbeden uzun sürdüğünde (sonar ölçümü, `delay`) kenarlar kaçar ve robot hedefi aşar.',
        'Kesme, kenar geldiği anda küçük bir fonksiyonu çalıştırır; ana program ne yaparsa yapsın darbe sayılır. Beklenen noktalar: ışık kesme ilkesi, kaçan darbe, kesmenin anında çalışması.',
      ],
      answer: 'Disk ışığı kesip açarak darbe üretir; kesme, ana döngü meşgulken de her kenarı yakaladığı için kullanılır.',
    }),
    Q('hesap', 1, 'Robotun **75 cm** gitmesini istiyorsun (Ø 6,6 cm, 20 delik, RISING). Hedef darbe sayısı en yakın tam sayıya yuvarlanırsa kaç darbe olur ve robot gerçekte kaç cm gider?', {
      given: ['çevre ≈ 20,73 cm', '20 delik'],
      solution: [`Bir darbe: 20,73 / 20 ≈ ${f(STEP, 3)} cm.`, `Gereken: 75 / ${f(STEP, 3)} ≈ ${f(E2_N75, 1)} darbe → ${E2_R75} darbe.`, `Gerçek yol: ${E2_R75} · ${f(STEP, 3)} ≈ ${f(E2_REAL75, 2)} cm.`, 'Yuvarlama hatası yarım darbeyi (~0,5 cm) geçemez.'],
      answer: `${E2_R75} darbe, ≈ ${f(E2_REAL75, 1)} cm`,
      verify: [[E2_REAL75, 74.65, 0.01]],
    }),
    Q('hesap', 1, 'Tekerleği Ø **8 cm** olanla değiştiriyorsun, disk yine 20 delikli. Bir darbe kaç cm yol olur? Koddaki çevre sabitini güncellemezsen robot her mesafeyi fazla mı, eksik mi gider?', {
      given: ['d = 8 cm', '20 delik'],
      solution: [`Darbe = π · 8 / 20 ≈ ${f(E2_S8, 3)} cm.`, 'Kod hâlâ darbe başına 1,04 cm sanırsa hedef darbe sayısı aynı kalır, ama her darbe gerçekte daha uzun yoldur.', `Robot fazla gider: oran ${f(E2_S8, 3)} / ${f(STEP, 3)} ≈ ${f(E2_S8 / STEP, 2)} kat.`],
      answer: `≈ ${f(E2_S8, 2)} cm; güncellenmezse robot ≈ ${f(E2_S8 / STEP, 2)} kat fazla gider.`,
      verify: [[E2_S8, 1.257, 0.01]],
    }),
    Q('hesap', 2, 'Tekerlek açıklığı 13 cm. Yerinde **90°** dönüş için her tekerlek kaç darbe saymalı? Kod bunu 10 darbeye yuvarlarsa robot gerçekte kaç derece döner?', {
      given: ['B = 13 cm', `darbe ≈ ${f(STEP, 3)} cm`],
      hint: 'Açı (rad) = yay / (B/2).',
      solution: [`Yay: π · 13 / 4 ≈ ${f(E2_ARC90, 2)} cm.`, `Darbe: ${f(E2_ARC90, 2)} / ${f(STEP, 3)} ≈ ${f(E2_P90, 2)}.`, `10 darbe = ${f(10 * STEP, 2)} cm; açı = ${f(10 * STEP, 2)} / 6,5 rad ≈ ${f(E2_ANG90, 1)}°.`, 'Tek darbe ≈ 9°: dönüş çözünürlüğü kabadır.'],
      answer: `≈ ${f(E2_P90, 1)} darbe; 10 darbe ile ≈ ${f(E2_ANG90, 1)}°`,
      verify: [[E2_ANG90, (90 * 10) / 9.8485, 0.01]],
    }),
    Q('hesap', 2, 'Dersin kodunda `fark = (solSay − sagSay) * 25`, sol = 170 − fark, sağ = 170 + fark. Bir anda solSay = 47, sagSay = 50. Motorlara hangi PWM’ler gider, robot hangi yöne düzelir?', {
      given: ['taban = 170', 'kazanç = 25 PWM/darbe'],
      solution: ['Hata: 47 − 50 = −3 darbe (sol geride).', `fark = −3 · 25 = ${E2_FARK}.`, `sol = 170 − (${E2_FARK}) = ${E2_SOL}, sağ = 170 + (${E2_FARK}) = ${E2_SAG}.`, 'Sol hızlanır, sağ yavaşlar: geride kalan sol tekerlek farkı kapatır.'],
      answer: `sol ${E2_SOL}, sağ ${E2_SAG} PWM`,
      verify: [[E2_SOL, 245, 0], [E2_SAG, 95, 0]],
    }),
    Q('hesap', 2, 'Sayacı yanlışlıkla `int` tanımladın. Uno’da `int` en çok 32 767 olabilir. Robot kaç metre gidince sayaç taşar (eksiye döner)?', {
      given: ['int üst sınırı 32 767', `darbe ≈ ${f(STEP, 3)} cm`],
      solution: [`Yol = 32 767 · ${f(STEP, 4)} cm ≈ ${f(E2_OVF * 100, 0)} cm.`, `Metreye: ≈ ${f(E2_OVF, 1)} m.`, 'Kısa görevde fark edilmez ama uzun sürüşte sayaç eksiye döner; `long` kullan.'],
      answer: `≈ ${f(E2_OVF, 0)} m`,
      verify: [[E2_OVF, 339.7, 0.01]],
    }),
    Q('hesap', 3, 'Robot hedefe 60 cm/s ile varıyor ve motorlar kesildikten sonra sabit yavaşlamayla 0,08 s’de duruyor. Hedefi kaç cm, kaç darbe aşar? Bu aşmayı azaltmak için ne yaparsın?', {
      given: ['v₀ = 60 cm/s', 't_durma = 0,08 s', 'sabit yavaşlama'],
      hint: 'Sabit yavaşlamada yol = ortalama hız × süre = v₀ · t / 2.',
      solution: [`Yol: 60 · 0,08 / 2 = ${f(E2_COAST, 1)} cm.`, `Darbe: ${f(E2_COAST, 1)} / ${f(STEP, 3)} ≈ ${f(E2_COAST / STEP, 1)}.`, 'Çare: hedefe yaklaşırken PWM’i düşür (son 10 cm yavaş), sonda kısa ters fren (`motorlar(-80,-80); delay(30);`).'],
      answer: `≈ ${f(E2_COAST, 1)} cm (≈ ${f(E2_COAST / STEP, 1)} darbe); yavaşla ve kısa fren ver.`,
      verify: [[E2_COAST, 2.4, 0.001]],
    }),
    Q('hesap', 3, 'Yerinde **45°** dönmek istiyorsun (B = 13 cm, RISING). Kaç darbe gerekir? Tam sayıya yuvarlanınca robot kaç derece döner, hata kaç derecedir?', {
      given: ['B = 13 cm', `darbe ≈ ${f(STEP, 3)} cm`],
      solution: [`Yay: π · 13 · 45 / 360 ≈ ${f(E2_ARC45, 2)} cm.`, `Darbe: ≈ ${f(E2_P45, 2)} → ${Math.round(E2_P45)}.`, `Açı: ${Math.round(E2_P45)} · ${f(STEP, 3)} / 6,5 rad ≈ ${f(E2_ANG45, 1)}°.`, `Hata ≈ ${f(E2_ANG45 - 45, 1)}°.`],
      answer: `${Math.round(E2_P45)} darbe, ≈ ${f(E2_ANG45, 1)}° (hata ≈ ${f(E2_ANG45 - 45, 1)}°)`,
      verify: [[E2_ANG45, 45.7, 0.01]],
    }),
    Q('yorum', 2, 'Robot 1 m gidiyor, iki sayaç da 96 gösteriyor, ama robot hafifçe sağa doğru yay çizmiş. Ölçümü yorumla: neden olabilir, enkoder bunu neden göremez?', {
      solution: [
        'Sayaçlar eşitse iki tekerlek aynı açıyla dönmüştür; P düzeltmesi işini yapmıştır.',
        'Yay çizilmesi mekanik bir farktan gelir: tekerlek çapları eşit değildir (biri birkaç mm küçük), ya da bir tekerlek kayıyordur.',
        'Enkoder tekerleğin dönüşünü sayar, yere göre alınan yolu değil; çap farkını ve kaymayı göremez.',
        'Çözüm: tekerlek çaplarını ölçüp kodda ayrı adım sabiti kullanmak ya da jiroskop gibi gövdeyi ölçen bir sensör eklemek.',
      ],
      answer: 'Tekerlek çap farkı ya da kayma; enkoder tekerleğin dönüşünü sayar, gövdenin yolunu değil.',
    }),
    Q('kavram', 2, 'Kesmede artan sayaç neden `volatile long` tanımlanır ve `loop()` içinde okunurken neden kısa süre `noInterrupts()` ile korunur?', {
      solution: [
        '`volatile`: derleyici değişkenin dışarıdan (kesmeden) değişebileceğini bilir, her okumada bellekten okur. Olmazsa `while (solSay < hedef)` döngüsü eski değeri tekrar tekrar kullanıp hiç bitmeyebilir.',
        '`long`: `int` 32 767’de taşar (≈ 340 m); `long` çok daha büyüktür.',
        'Koruma: Uno 8 bitlik işlemcidir; dört baytlık `long` birkaç komutta okunur. Okumanın ortasında kesme gelip değeri değiştirirse yarısı eski, yarısı yeni bir sayı okunur. `noInterrupts(); long a = solSay; interrupts();` bunu önler.',
      ],
      answer: 'volatile: güncel değeri okumak; long: taşmamak; noInterrupts: çok baytlı değeri bölünmeden okumak.',
    }),
    Q('kod', 2, 'İki enkoderi (pin 2 sol, pin 3 sağ) kesmeyle sayan `setup()` ve kesme fonksiyonlarını yaz. Kesme fonksiyonunda neden `delay` ve `Serial.print` kullanılmaz?', {
      solution: [
        'Kod: `volatile long solSay = 0, sagSay = 0; void solK() { solSay++; } void sagK() { sagSay++; } void setup() { pinMode(2, INPUT); pinMode(3, INPUT); attachInterrupt(digitalPinToInterrupt(2), solK, RISING); attachInterrupt(digitalPinToInterrupt(3), sagK, RISING); }`',
        'Uno’da yalnız pin 2 ve 3 dış kesme pinidir; iki enkoder ikisini doldurur.',
        'Kesme fonksiyonu kısa tutulur: o çalışırken başka kesmeler ve ana program bekler. `delay` kesme içinde çalışmaz (zaman sayacı da kesmeyle ilerler), `Serial.print` ise tampon dolunca bekler; ikisi de darbe kaçırtır.',
      ],
      answer: 'attachInterrupt(digitalPinToInterrupt(2/3), fonksiyon, RISING); kesme fonksiyonu yalnız sayacı artırmalı.',
    }),
    Q('tasarim', 3, 'Robotun 50 cm kenarlı bir **kare** çizip başladığı noktaya en az hatayla dönmesi için enkoderli bir sürüş planı tasarla. Hangi hata kaynaklarını nasıl küçültürsün?', {
      solution: [
        'Plan: 4 × (50 cm ileri + yerinde 90° dön). Kenar: 50 / 1,037 ≈ 48 darbe; dönüş: ≈ 9,8 darbe.',
        'Düz gidiş: iki sayacın farkıyla P düzeltmesi, böylece kenarlar düz kalır.',
        'Durma: hedefin son birkaç darbesinde PWM’i düşür, kısa ters fren ver; aşmayı azaltır.',
        'Dönüş: tek darbe ≈ 9° olduğundan açı hatası en büyük kaynaktır; daha yavaş dön, CHANGE ile çözünürlüğü ikiye katla, gerekiyorsa etkin açıklığı deneyerek kalibre et.',
        'Beklenen noktalar: darbe hesabı, P düzeltmesi, yavaşlama/fren, açı çözünürlüğü ve kalibrasyon; yön hatasının yolla büyüdüğünün fark edilmesi.',
      ],
      answer: 'Darbe hedefli 4 kenar + 4 dönüş; P düzeltme, yavaşlama + fren, CHANGE ve kalibre edilmiş açıklıkla dönüş hatasını küçült.',
    }),
  ],
};

// ==================================================================== 20.3 PID çizgi
const linePos = (v) => v.reduce((s, x, i) => s + x * (i - 2) * 1000, 0) / v.reduce((s, x) => s + x, 0);
const P3_A = [0, 0, 300, 600, 0];
const P3_PA = linePos(P3_A);
const P3_B = [200, 600, 0, 0, 0];
const P3_PB = linePos(P3_B);
const P3_RAW = [100, 140, 700, 500, 100];
const P3_C = P3_RAW.map((x) => Math.max(0, x - 100));
const P3_PC = linePos(P3_C);
const P3_U = 0.07 * -400 + 0.9 * (-400 - -300);
const P3_SOL = 150 + P3_U;
const P3_SAG = Math.min(255, 150 - P3_U);
const P3_UP = 0.2 * 500;
const P3_KD2 = (0.9 * 5) / 10;
const P3_I = 0.001 * 200 * 50;

const L_PID = {
  id: 'l20-pid',
  intro: [
    { h: 'Çizginin konumu' },
    { p: 'İki dijital sensör yalnız “sol/sağ” der ve robot zikzak çizer. **Beş analog sensör** çizginin **ne kadar** kaydığını söyler. Her sensör beyazda ~100, siyahta ~900 okur; önce beyaz değeri (100) çıkarılır, sonra **ağırlıklı ortalama** alınır. Sonuç −2000 (çok solda) … +2000 (çok sağda) arasıdır, hedef 0’dır.' },
    { formula: 'konum = Σ vᵢ · (i − 2) · 1000 / Σ vᵢ', where: 'vᵢ: i. sensörün beyazı çıkarılmış okuması (i = 0…4), (i − 2)·1000: ağırlık' },
    { h: 'PID' },
    { formula: 'u = Kp·e + Ki·Σe + Kd·Δe &nbsp;&nbsp;&nbsp; sol = taban + u, sağ = taban − u', where: 'e: hata (= konum), Σe: hataların toplamı, Δe: bu turdaki hata − önceki turdaki hata' },
    { table: { head: ['Terim', 'Neye bakar', 'Ne yapar', 'Fazlası'], rows: [['P', 'şimdiki hata', 'hatayla orantılı döner', 'salınım'], ['I', 'geçmiş (toplam)', 'kalıcı kaymayı siler', 'yavaş, büyük salınım'], ['D', 'hatanın değişimi', 'sönüm: hedefi aşmayı önler', 'gürültüye aşırı tepki']] } },
    { p: 'Ayar sırası: Ki = Kd = 0 ile Kp’yi hafif salınıma kadar artır; Kd’yi salınım sönene kadar artır; gerekirse küçük Ki ekle; taban hızı artınca yeniden ayarla. Çizgi izleyende **PD** çoğu zaman yeter. Türev saniyeye bölünmeden “tur başına” alınıyorsa Kd’nin değeri döngü süresine bağlıdır.' },
    { box: 'mistake', text: 'Çizgi tamamen kaybolunca Σvᵢ ≈ 0 olur ve konum anlamsızlaşır (sıfıra bölme). Bu durumda son görülen yöne sert dönülür. Ayrıca motor komutu 255’te doyar: taban + u büyük olursa düzeltme payı kalmaz.' },
    { recap: ['Konum = ağırlıklı ortalama (−2000…+2000).', 'u = Kp·e + Ki·Σe + Kd·Δe; sol = taban + u, sağ = taban − u.', 'P çeker, D söndürür, I kalıcı sapmayı siler.', 'Önce Kp, sonra Kd; çizgi izleyende PD yeter.'] },
  ],
  questions: [
    Q('kavram', 1, 'PID’in P, I ve D terimlerinin her biri hatanın neyine bakar? Bir benzetmeyle açıkla.', {
      solution: [
        'P şimdiki hataya bakar: hata büyükse çok döner. Yay gibi çeker.',
        'I geçmişe bakar: hataları toplar, küçük ama kalıcı bir sapmayı zamanla büyütüp siler.',
        'D geleceğe bakar: hatanın ne hızla değiştiğine tepki verir; çizgiye hızla yaklaşırken freni erkenden çeker. Yaydaki amortisör gibidir.',
        'Benzetme (duş): suyu çok açıp çok kısmak P’nin aşırı tepkisi, ılıklaşırken erkenden yavaşlamak D, sürekli biraz soğuk kalan suyu yavaşça düzeltmek I’dır.',
      ],
      answer: 'P: şimdiki hata; I: biriken geçmiş hata; D: hatanın değişim hızı (sönüm).',
    }),
    Q('hesap', 1, 'Beyazı çıkarılmış okumalar v = **[0, 0, 300, 600, 0]**. Konum kaç, çizgi nerede?', {
      given: ['ağırlıklar: −2000, −1000, 0, +1000, +2000'],
      solution: ['Pay: 300 · 0 + 600 · 1000 = 600000.', 'Payda: 300 + 600 = 900.', `Konum = 600000 / 900 ≈ ${f(P3_PA, 1)}.`, 'Çizgi ortanın sağında, S4’e daha yakın.'],
      answer: `≈ ${f(P3_PA, 0)} (sağda)`,
      verify: [[P3_PA, 666.67, 0.001]],
    }),
    Q('hesap', 1, 'Okumalar v = **[200, 600, 0, 0, 0]**. Konum kaç? Robot hangi yöne dönmeli?', {
      given: ['ağırlıklar: −2000, −1000, 0, +1000, +2000'],
      solution: ['Pay: 200 · (−2000) + 600 · (−1000) = −1000000.', 'Payda: 800.', `Konum = ${f(P3_PB, 0)}.`, 'e < 0 → u < 0 → sol yavaşlar, sağ hızlanır: robot sola, çizgiye döner.'],
      answer: `${f(P3_PB, 0)}; sola dönmeli`,
      verify: [[P3_PB, -1250, 0.001]],
    }),
    Q('hesap', 2, 'Ham analogRead değerleri **[100, 140, 700, 500, 100]**. Kod önce her birinden 100 çıkarıyor (eksiyse 0). Konum kaç?', {
      given: ['beyaz ≈ 100'],
      solution: [`100 çıkar: [${P3_C.join(', ')}].`, 'Pay: 40 · (−1000) + 600 · 0 + 400 · 1000 = 360000.', `Payda: ${P3_C.reduce((a, b) => a + b, 0)}.`, `Konum ≈ ${f(P3_PC, 1)}: çizgi S3 ile S4 arasında, S3’e daha yakın.`],
      answer: `≈ ${f(P3_PC, 0)}`,
      verify: [[P3_PC, 346.15, 0.001]],
    }),
    Q('hesap', 2, 'Kp = 0,07, Kd = 0,9, Ki = 0, taban 150. Önceki turda hata −300, bu turda −400. Motor komutları `constrain(…, −120, 255)` ile sınırlanıyor. Motorlara kaç PWM gider?', {
      given: ['e = −400', 'Δe = −400 − (−300) = −100'],
      solution: ['P = 0,07 · (−400) = −28.', 'D = 0,9 · (−100) = −90.', `u = −28 − 90 = ${f(P3_U, 0)}.`, `sol = 150 + (${f(P3_U, 0)}) = ${f(P3_SOL, 0)}; sağ = 150 − (${f(P3_U, 0)}) = ${f(150 - P3_U, 0)} → 255’e kırpılır.`, 'Hata büyürken D, P ile aynı yönde çalışıp dönüşü sertleştirdi.'],
      answer: `sol ${f(P3_SOL, 0)}, sağ ${f(P3_SAG, 0)} PWM`,
      verify: [[P3_U, -118, 0.001]],
    }),
    Q('hesap', 1, 'Yalnız **Kp = 0,2** (Ki = Kd = 0), taban 150. Konum 500 iken motorlara ne gider?', {
      solution: [`u = 0,2 · 500 = ${f(P3_UP, 0)}.`, `sol = 150 + ${f(P3_UP, 0)} = ${f(150 + P3_UP, 0)}, sağ = 150 − ${f(P3_UP, 0)} = ${f(150 - P3_UP, 0)}.`, 'Büyük Kp sert döndürür; robot çizgiye varınca hâlâ dönmekte olduğu için öbür yana taşar ve salınır.'],
      answer: `sol ${f(150 + P3_UP, 0)}, sağ ${f(150 - P3_UP, 0)}`,
      verify: [[150 + P3_UP, 250, 0]],
    }),
    Q('hesap', 3, 'Türev kodda “tur başına” (Δe) alınıyor; döngü `delay(5)` ile çalışırken Kd = 0,9 iyi sönüm veriyor. Döngüyü `delay(10)` yaparsan aynı sönüm için Kd yaklaşık kaç olmalı? (Tur süresini yalnız delay kadar say.)', {
      given: ['Kd₁ = 0,9, dt₁ = 5 ms', 'dt₂ = 10 ms'],
      hint: 'Aynı fiziksel değişim hızında Δe, dt ile orantılı büyür.',
      solution: ['Fiziksel türev de/dt sabitken tur başına değişim Δe = (de/dt) · dt.', 'D terimi = Kd · Δe = Kd · (de/dt) · dt; aynı kalması için Kd · dt sabit olmalı.', `Kd₂ = 0,9 · 5 / 10 = ${f(P3_KD2, 2)}.`],
      answer: `≈ ${f(P3_KD2, 2)}`,
      verify: [[P3_KD2, 0.45, 0.001]],
    }),
    Q('hesap', 3, 'Bir motor zayıf olduğu için robot düz çizgide hep **e = 200** hatasıyla gidiyor. Ki = 0,001 ise 50 tur sonra I terimi kaç PWM ekler? Toplam `constrain(toplam, −20000, 20000)` ile sınırlıysa I terimi en çok kaç olabilir?', {
      given: ['e = 200 (sabit)', 'Ki = 0,001', 'sınır ±20000'],
      solution: ['Σe = 200 · 50 = 10000.', `I = 0,001 · 10000 = ${f(P3_I, 0)} PWM.`, 'En çok: 0,001 · 20000 = 20 PWM (100 turda dolar).', 'I terimi zayıf motoru telafi edene kadar büyür ve hata sıfıra iner; sınır sarmayı önler.'],
      answer: `${f(P3_I, 0)} PWM; en çok 20 PWM`,
      verify: [[P3_I, 10, 0.001]],
    }),
    Q('yorum', 2, 'Robot çizgiyi izliyor ama düz kısımda bile sürekli sağa sola **salınıyor**. Bu gözlemi yorumla: hangi kazanç ne yönde değişmeli, neden?', {
      solution: [
        'Salınım, düzeltmenin hedefi aşması demektir: P yalnız konuma bakar, robot çizgiye vardığında hâlâ dönmektedir ve öbür yana taşar.',
        'Çare önce **Kd’yi artırmak**: D, hata hızla küçülürken ters işaretli katkı verir ve dönüşü erkenden toplar (sönüm).',
        'Kd yetmezse Kp biraz düşürülür. Ki artırmak salınımı büyütür, yanlış seçimdir.',
        'Gerçek robotta çok büyük Kd sensör gürültüsünü büyütüp titreme yapar; ölçülü artır.',
      ],
      answer: 'Kd artırılmalı (gerekirse Kp biraz düşürülmeli); D sönüm ekler.',
    }),
    Q('yorum', 2, 'Taban hızı 150’den 220’ye çıkarınca robot virajlarda salınmaya ve çizgiyi kaçırmaya başladı. İki nedenini açıkla.', {
      solution: [
        '1) Robot aynı sürede daha çok yol alır: hata daha hızlı değişir, aynı kazançlar artık geç kalır; sönüm yetersizleşir.',
        '2) Doyma: taban + u 255’i aşınca kırpılır; dış tekerleğe ek hız verilemez, düzeltme payı yalnız iç tekerleğin yavaşlamasına kalır.',
        'Çare: Kd’yi yeniden ayarlamak, virajda tabanı düşürmek ya da u’yu sınırlamak.',
      ],
      answer: 'Hata daha hızlı değişir ve motor komutu 255’te doyar; Kd’yi ve tabanı yeniden ayarla.',
    }),
    Q('kod', 2, 'Çizgi kaybolunca (tüm sensörler beyaz) robotun son görüldüğü yöne sert dönmesini sağlayan kod parçasını yaz ve açıkla.', {
      given: ['oku() beyazı çıkarılmış v[0..4] dizisini doldurur', 'sonKonum global değişken'],
      solution: [
        'Kod: `long top = 0, pay = 0; for (int i = 0; i < 5; i++) { top += v[i]; pay += (long)v[i] * (i - 2) * 1000; } if (top < 50) { if (sonKonum > 0) motorlar(200, -100); else motorlar(-100, 200); return; } float konum = (float)pay / top; sonKonum = konum;`',
        '`top < 50`: payda sıfıra yakınsa konum anlamsızdır (sıfıra bölme), bu yüzden hesaplanmaz.',
        'Son konum artıysa çizgi sağda kaybolmuştur: sol tekerlek ileri, sağ geri → robot sağa döner. Eksiyse tersi.',
        'Çarpımı `long` yapmak gerçek Uno’da 16 bit taşmayı önler (900 · 2000 > 32 767).',
      ],
      answer: 'Σv eşiğin altındaysa konumu hesaplama; sonKonum’un işaretine göre yerinde sert dön.',
    }),
    Q('tasarim', 3, 'Yeni bir pistte Kp, Ki ve Kd’yi sıfırdan ayarlaman gerekiyor. Adım adım bir ayar planı tasarla; her adımda neyi gözlediğini ve ne zaman durduğunu yaz.', {
      solution: [
        '1) Ki = Kd = 0, taban düşük (ör. 120). Kp’yi küçükten başlatıp robot çizgiyi izleyene ve hafif salınana kadar artır. Gözlem: virajı alıyor mu, salınım genliği.',
        '2) Kd’yi salınım sönene kadar artır. Gözlem: düzde dümdüz gidiyor mu; titreme başlarsa (gürültü) bir kademe geri.',
        '3) Kalıcı kayma varsa (düzde hep bir yanda) küçük Ki ekle ve toplamı sınırla.',
        '4) Tabanı artır; salınım dönerse 1–2’yi tekrarla. Gerekirse virajda tabanı düşür.',
        'Durma ölçütü: S-virajı salınımsız bitirmek ve tur süresinin artık kısalmaması. Beklenen noktalar: sıra (P → D → I), her terimin belirtisi, hıza göre yeniden ayar.',
      ],
      answer: 'Önce Kp (hafif salınım), sonra Kd (sönüm), gerekirse küçük Ki; hız artınca yeniden ayarla.',
    }),
    Q('kavram', 1, 'Çizgi izlemede neden 5’li **analog** dizi, iki **dijital** sensörden daha iyi sonuç verir?', {
      solution: [
        'Dijital sensör yalnız “çizgi var/yok” der; robot yalnız tam sola ya da tam sağa dönebilir ve zikzak çizer (açma-kapama denetimi).',
        'Analog dizi ağırlıklı ortalamayla hatanın **büyüklüğünü** verir (−2000…+2000). Oransal denetim (P, D) ancak hatanın büyüklüğü bilinirse çalışır: küçük sapmaya küçük, büyük sapmaya büyük düzeltme.',
        'Sonuç: akıcı virajlar, daha yüksek hız.',
      ],
      answer: 'Analog dizi hatanın büyüklüğünü verir; oransal (PID) denetim ancak böyle yapılabilir.',
    }),
  ],
};

// ==================================================================== 20.4 Robot kol
const L1 = 10.5;
const L2 = 10;
const H0 = 7.5;
const L3 = 5.5;
const fk = (t1, t2) => ({ r: L1 * Math.cos(rad(t1)) + L2 * Math.cos(rad(t1 + t2)), h: H0 + L1 * Math.sin(rad(t1)) + L2 * Math.sin(rad(t1 + t2)) });
const K4_A = fk(45, -45);
const K4_B = fk(30, 60);
const K4_PHI = deg(Math.atan2(10, 10));
const K4_RC = Math.hypot(10, 10);
const K4_DD = Math.hypot(18, 12);
const K4_CD = (K4_DD ** 2 - L1 ** 2 - L2 ** 2) / (2 * L1 * L2);
// ters kinematik: r = 12, h − H0 = 8, dirsek yukarı
const K4_R = 12;
const K4_Y = 8;
const K4_C = (K4_R ** 2 + K4_Y ** 2 - L1 ** 2 - L2 ** 2) / (2 * L1 * L2);
const K4_T2 = -deg(Math.acos(K4_C));
const K4_T1 = deg(Math.atan2(K4_Y, K4_R) - Math.atan2(L2 * Math.sin(rad(K4_T2)), L1 + L2 * Math.cos(rad(K4_T2))));
const K4_CHK = fk(K4_T1, K4_T2);
const K4_DIRSEK = K4_T1 + K4_T2 + 90;
const K4_YW = 2.5 + L3 - H0;
const K4_DF = Math.hypot(15, K4_YW);
const K4_CF = (K4_DF ** 2 - L1 ** 2 - L2 ** 2) / (2 * L1 * L2);
const K4_BUK = deg(Math.acos(K4_CF));
const K4_AREA = PI * ((L1 + L2) ** 2 - (L1 - L2) ** 2);

const L_KOL = {
  id: 'l20-kol',
  intro: [
    { h: 'Eklemler ve uzuvlar' },
    { p: 'Kolun **taban** (dikey eksende döner), **omuz**, **dirsek** ve **kıskaç** servoları var. Taban kolun hangi yöne bakacağını seçer (φ = atan2(z, x)); omuz ve dirsek o yöndeki düşey düzlemde uzaklığı (r) ve yüksekliği (h) ayarlar. Böylece üç boyutlu soru iki boyutlu bir üçgen sorusuna iner. Ölçüler: omuz yüksekliği H₀ = 7,5 cm, üst kol L₁ = 10,5 cm, ön kol L₂ = 10 cm, kıskaç L₃ = 5,5 cm.' },
    { h: 'İleri kinematik: açılar → uç' },
    { formula: 'r = L₁·cos θ₁ + L₂·cos(θ₁+θ₂) &nbsp;&nbsp; h = H₀ + L₁·sin θ₁ + L₂·sin(θ₁+θ₂)', where: 'θ₁: üst kolun yatayla açısı, θ₂: ön kolun üst kola göre bükümü (aşağı bükülü ise eksi). Taban açısı φ ile x = r·cos φ, z = r·sin φ. Açılar bellidir → tek çözüm.' },
    { h: 'Ters kinematik: uç → açılar' },
    { p: 'Omuz, dirsek ve bilek bir **üçgen** oluşturur. Üçüncü kenar omuzdan hedefe uzaklıktır: d² = r² + (h − H₀)². Kosinüs teoremiyle dirsek bükümü, sonra atan2 ile omuz açısı bulunur. |cos θ₂| > 1 ise hedef **erişilemez**; içerideyse dirsek yukarı ve dirsek aşağı **iki çözüm** vardır.' },
    { formula: 'cos θ₂ = (d² − L₁² − L₂²) / (2·L₁·L₂) &nbsp;&nbsp; θ₁ = atan2(h − H₀, r) − atan2(L₂·sin θ₂, L₁ + L₂·cos θ₂)', where: 'Erişim aralığı: |L₁ − L₂| ≤ d ≤ L₁ + L₂, yani 0,5 cm … 20,5 cm.' },
    { table: { head: ['Servo', 'Yazılan açı'], rows: [['taban', '90 + φ (90° tam ileri)'], ['omuz', 'θ₁'], ['dirsek', '(θ₁ + θ₂) + 90'], ['kıskaç', '90 açık, 25 kapalı']] } },
    { p: 'Kıskaç hep dik aşağı baktığından, ucu y yüksekliğine götürmek için bilek L₃ kadar yukarıda hedeflenir: üçgen **y + L₃ − H₀** yüksekliğiyle kurulur. Servolar ani sıçramada çok akım çeker ve kol sallanır; hareket küçük adımlara bölünür (ders kodu 25 adım × 20 ms). Dört servo ayrı bir 5–6 V, ≥ 2 A kaynaktan beslenir.' },
    { box: 'mistake', text: 'Arduino’da `sin`, `cos`, `acos`, `atan2` **radyan** ile çalışır, servo derece ister: hesabı radyanla yap, `write` öncesinde `degrees()` ile çevir. `acos`’a 1’den büyük değer verirsen sonuç “sayı değil” olur; önce aralığı denetle.' },
    { recap: ['İleri kinematik: açılar → uç (tek çözüm).', 'Ters kinematik: kosinüs teoremi + atan2 (iki çözüm ya da hiç).', 'd > L₁ + L₂ ya da d < |L₁ − L₂| → erişilemez.', 'Bilek, kıskaç ucunun L₃ üstünde hedeflenir; hareketi küçük adımlara böl.'] },
  ],
  questions: [
    Q('kavram', 1, 'İleri kinematik ile ters kinematiğin farkını açıkla. Neden ileri kinematikte tek, ters kinematikte genellikle iki çözüm vardır?', {
      solution: [
        'İleri kinematik: eklem açıları verilir, uç konumu hesaplanır. Ters kinematik: istenen uç konumu verilir, eklem açıları bulunur.',
        'Açılar verilince her uzvun yeri kesinleşir: uç tek bir noktadır.',
        'Uç verilince omuz–dirsek–bilek üçgeni, omuz–bilek doğrusunun iki yanına da kurulabilir: dirsek yukarı ya da aşağı. İki üçgen de aynı uca varır.',
        'Hedef kolun ulaşabileceği bölgenin dışındaysa hiç çözüm yoktur; tam sınırdaysa tek çözüm kalır.',
      ],
      answer: 'İleri: açılar → uç (tek). Ters: uç → açılar; üçgen iki yana kurulabildiği için iki çözüm (dirsek yukarı/aşağı).',
    }),
    Q('hesap', 1, 'θ₁ = 45°, θ₂ = −45° iken bilek tabandan ne kadar ileride (r) ve masadan ne kadar yüksekte (h)?', {
      given: ['L₁ = 10,5 cm, L₂ = 10 cm, H₀ = 7,5 cm'],
      solution: ['θ₁ + θ₂ = 0°: ön kol yatay.', `r = 10,5 · cos 45° + 10 · cos 0° ≈ ${f(L1 * Math.cos(rad(45)))} + 10 = ${f(K4_A.r)} cm.`, `h = 7,5 + 10,5 · sin 45° + 0 ≈ ${f(K4_A.h)} cm.`],
      answer: `r ≈ ${f(K4_A.r)} cm, h ≈ ${f(K4_A.h)} cm`,
      verify: [[K4_A.r, 17.42, 0.01], [K4_A.h, 14.92, 0.01]],
    }),
    Q('hesap', 2, 'θ₁ = 30°, θ₂ = +60° (ön kol yukarı bükülü). Bilek nerede?', {
      given: ['L₁ = 10,5 cm, L₂ = 10 cm, H₀ = 7,5 cm'],
      solution: ['θ₁ + θ₂ = 90°: ön kol dik yukarı.', `r = 10,5 · cos 30° + 10 · cos 90° ≈ ${f(K4_B.r)} cm.`, `h = 7,5 + 10,5 · sin 30° + 10 · sin 90° = 7,5 + 5,25 + 10 = ${f(K4_B.h)} cm.`],
      answer: `r ≈ ${f(K4_B.r)} cm, h = ${f(K4_B.h)} cm`,
      verify: [[K4_B.r, 9.093, 0.01], [K4_B.h, 22.75, 0.001]],
    }),
    Q('hesap', 2, 'Bir küp x = 10 cm ileride, z = 10 cm yanda. Taban açısı φ kaç derece, taban servosuna kaç derece yazılır? Kolun bu düzlemde uzanması gereken yatay uzaklık r kaç cm?', {
      given: ['φ = atan2(z, x)', 'taban servo = 90 + φ'],
      solution: [`φ = atan2(10, 10) = ${f(K4_PHI, 0)}°.`, `Servo: 90 + ${f(K4_PHI, 0)} = ${f(90 + K4_PHI, 0)}°.`, `r = √(10² + 10²) ≈ ${f(K4_RC)} cm.`],
      answer: `φ = ${f(K4_PHI, 0)}°, servo ${f(90 + K4_PHI, 0)}°, r ≈ ${f(K4_RC, 1)} cm`,
      verify: [[K4_PHI, 45, 0.001], [K4_RC, 14.14, 0.01]],
    }),
    Q('hesap', 2, 'Bileği r = 18 cm ileriye, omuz hizasından 12 cm yukarıya götürmek istiyorsun. Kol yetişir mi? cos θ₂ kaç çıkar?', {
      given: ['L₁ = 10,5, L₂ = 10 (cm)'],
      solution: [`d = √(18² + 12²) ≈ ${f(K4_DD)} cm.`, `L₁ + L₂ = 20,5 cm < ${f(K4_DD)} cm.`, `cos θ₂ = (${f(K4_DD ** 2, 0)} − 110,25 − 100) / 210 ≈ ${f(K4_CD, 3)} > 1.`, 'Kosinüs [−1, 1] dışında olamaz: hedef erişilemez; kod “Erisilemez!” deyip hareketi atlamalı.'],
      answer: `Yetişmez: d ≈ ${f(K4_DD, 1)} cm > 20,5 cm, cos θ₂ ≈ ${f(K4_CD, 2)}`,
      verify: [[K4_DD, 21.63, 0.01], [K4_CD, 1.2274, 0.01]],
    }),
    Q('hesap', 3, 'Bileği r = 12 cm ileriye, omuz hizasından 8 cm yukarıya götür. Dirsek yukarı çözümde θ₂ ve θ₁ kaç derece? İleri kinematikle sağla ve servo açılarını yaz.', {
      given: ['L₁ = 10,5, L₂ = 10 (cm)', 'dirsek yukarı: θ₂ < 0'],
      solution: [
        `d² = 12² + 8² = ${K4_R ** 2 + K4_Y ** 2}.`,
        `cos θ₂ = (${K4_R ** 2 + K4_Y ** 2} − 110,25 − 100) / 210 ≈ ${f(K4_C, 4)} → büküm ≈ ${f(-K4_T2, 1)}°, θ₂ = ${f(K4_T2, 1)}°.`,
        `θ₁ = atan2(8, 12) − atan2(10·sin θ₂, 10,5 + 10·cos θ₂) ≈ ${f(deg(Math.atan2(8, 12)), 1)}° + ${f(K4_T1 - deg(Math.atan2(8, 12)), 1)}° ≈ ${f(K4_T1, 1)}°.`,
        `Sağlama: r = 10,5·cos θ₁ + 10·cos(θ₁+θ₂) ≈ ${f(K4_CHK.r, 2)} cm, h − H₀ ≈ ${f(K4_CHK.h - H0, 2)} cm. Hedef tutuyor.`,
        `Servo: omuz ≈ ${f(K4_T1, 0)}°, dirsek = (θ₁ + θ₂) + 90 ≈ ${f(K4_DIRSEK, 0)}°.`,
      ],
      answer: `θ₁ ≈ ${f(K4_T1, 1)}°, θ₂ ≈ ${f(K4_T2, 1)}°; servolar omuz ≈ ${f(K4_T1, 0)}°, dirsek ≈ ${f(K4_DIRSEK, 0)}°`,
      verify: [[K4_CHK.r, 12, 0.001], [K4_CHK.h - H0, 8, 0.001], [K4_T1, 77.58, 0.01]],
    }),
    Q('hesap', 2, 'Küp x = 15 cm ileride (z = 0); kıskaç ucu y = 2,5 cm’ye inmeli. Kıskaç dik aşağı bakıyor (L₃ = 5,5 cm). Bilek omuza göre kaç cm yükseklikte hedeflenir, d ve dirsek bükümü kaç olur?', {
      given: ['H₀ = 7,5 cm, L₃ = 5,5 cm', 'L₁ = 10,5, L₂ = 10 (cm)'],
      solution: [`Bileğin omuza göre yüksekliği: 2,5 + 5,5 − 7,5 = ${f(K4_YW, 1)} cm.`, `d = √(15² + ${f(K4_YW, 1)}²) ≈ ${f(K4_DF, 3)} cm (< 20,5: erişilebilir).`, `cos θ₂ = (${f(K4_DF ** 2, 2)} − 210,25) / 210 ≈ ${f(K4_CF, 4)} → büküm ≈ ${f(K4_BUK, 1)}°.`],
      answer: `${f(K4_YW, 1)} cm; d ≈ ${f(K4_DF, 2)} cm; büküm ≈ ${f(K4_BUK, 1)}°`,
      verify: [[K4_CF, 0.07143, 0.01]],
    }),
    Q('hesap', 1, 'Bilek omuzdan en az ve en çok kaç cm uzağa ulaşabilir? Düşey düzlemde ulaşılabilen halka biçimli bölgenin alanı kaç cm²?', {
      given: ['L₁ = 10,5 cm, L₂ = 10 cm'],
      solution: ['En çok: L₁ + L₂ = 20,5 cm (kol tam uzanmış).', 'En az: |L₁ − L₂| = 0,5 cm (kol tam katlanmış).', `Halka alanı: π · (20,5² − 0,5²) = π · 420 ≈ ${f(K4_AREA, 0)} cm² (servo sınırları bunu daraltır).`],
      answer: `0,5 cm … 20,5 cm; ≈ ${f(K4_AREA, 0)} cm²`,
      verify: [[K4_AREA, 1319.5, 0.01]],
    }),
    Q('yorum', 2, 'Kodun ters kinematik fonksiyonu erişilemeyen bir hedefte `acos(1.3)` çağırıyor ve servolar anlamsız konumlara gidiyor. Ne oldu, nasıl önlersin?', {
      solution: [
        'Kosinüs değeri [−1, 1] dışında olamaz; acos(1,3) gerçek bir açı değildir, fonksiyon “sayı değil” (nan) döndürür.',
        'Bu değerle hesaplanan açılar da anlamsızdır ve servoya yazılınca kol sınırlarına savrulur.',
        'Önlem: `float c = (d2 - L1*L1 - L2*L2) / (2*L1*L2); if (c < -1 || c > 1) { Serial.println("Erisilemez!"); return false; }` Ayrıca çözülen açıları servo sınırlarıyla (omuz 15–170°, dirsek 10–170°) karşılaştır.',
      ],
      answer: 'Hedef erişilemez (cos > 1), acos nan döndürdü; acos öncesinde aralığı ve servo sınırlarını denetle.',
    }),
    Q('kod', 2, 'Hedef (r, h) verildiğinde omuz ve dirsek servo açılarını derece olarak döndüren bir Arduino fonksiyonu yaz (dirsek yukarı). Radyan–derece dönüşümüne dikkat et.', {
      given: ['L1 = 10.5, L2 = 10.0, H0 = 7.5', 'servo: omuz = θ₁, dirsek = (θ₁ + θ₂) + 90'],
      solution: [
        'Kod: `bool ik(float r, float h, int &omuz, int &dirsek) { float y = h - H0; float c = (r*r + y*y - L1*L1 - L2*L2) / (2*L1*L2); if (c < -1 || c > 1) return false; float t2 = -acos(c); float t1 = atan2(y, r) - atan2(L2*sin(t2), L1 + L2*cos(t2)); omuz = degrees(t1); dirsek = degrees(t1 + t2) + 90; return true; }`',
        'Bütün trigonometri radyanla yapılır; dereceye yalnız en sonda `degrees()` ile geçilir.',
        '`t2 = -acos(c)` dirsek yukarı çözümü seçer; `+acos(c)` dirsek aşağı çözümü verirdi.',
        'Fonksiyon erişilemeyen hedefte `false` döndürür; çağıran kod hareketi atlar.',
      ],
      answer: 'Kosinüs teoremi + atan2, radyanla hesapla, sonda degrees(); aralık denetimi şart.',
    }),
    Q('tasarim', 3, 'Kolun masadaki bir küpü alıp bir kutuya bırakması için hareket sırasını tasarla. Ara noktaları, kıskaç zamanlamasını ve neden küçük adımlarla hareket ettiğini gerekçelendir.', {
      solution: [
        '1) Kıskacı aç (90°). 2) Küpün **üstüne**, güvenli yükseklikte (ör. uç 10 cm) git: yolda başka küplere çarpmaz.',
        '3) Dikine in (uç küp yüksekliğine). 4) Kıskacı kapat (25°) ve kısa bekle: çeneler kapanmadan kalkılmasın.',
        '5) Dikine kalk. 6) Kutunun üstüne git. 7) Hafif in, kıskacı aç, kalk.',
        'Her hareketi ters kinematikle hesapla, erişilemeyen hedefi atla. Hedeflere birden değil 25 ara adımla (adım başına ~20 ms) git: servo tek sıçramada en yüksek hızla döner, kol sallanır, küp kayar ve besleme akımı ani yükselir.',
        'Beklenen noktalar: üstten yaklaş–in–tut–kalk sırası, kıskaç beklemesi, IK + erişim denetimi, yumuşak hareket.',
      ],
      answer: 'Aç → üstüne git → in → kapa (bekle) → kalk → kutuya git → in → aç → kalk; her adım IK ile, küçük ara adımlarla.',
    }),
    Q('kavram', 2, 'Dört servolu kol neden Arduino’nun 5 V pininden değil, ayrı bir 5–6 V, en az 2 A’lik kaynaktan beslenir?', {
      solution: [
        'Her SG90 yük altında ve harekete başlarken yüzlerce mA çekebilir; dört servo birlikte amperlere çıkar.',
        'Kartın 5 V hattı (USB ya da kart regülatörü) bu akımı veremez: gerilim çöker, Arduino resetlenir ya da servolar titrer.',
        'Ayrı kaynak bu akımı sağlar; toprakları (GND) birleştirilir ki sinyal referansı ortak olsun.',
      ],
      answer: 'Servoların toplam akımı kartın 5 V hattını aşar; ayrı kaynak + ortak GND gerekir.',
    }),
  ],
};

// ==================================================================== 20.5 Denge robotu
const D5_U = 150 * 2 + 6 * -15;
const D5_FILT = 0.98 * (1.5 + 30 * 0.005) + 0.02 * 2.0;
const D5_TAU = 0.102;
const D5_T2 = D5_TAU * Math.log(2);
const D5_TH = 2 * Math.cosh(0.2 / D5_TAU);
const D5_TC1 = (0.98 * 0.004) / 0.02;
const D5_TC2 = (0.99 * 0.004) / 0.01;
const D5_M = 0.55;
const D5_L = 0.075;
const D5_JB = 0.0011;
const D5_J = D5_JB + D5_M * D5_L ** 2;
const D5_TAUJ = Math.sqrt(D5_J / (D5_M * G * D5_L));
const D5_TAUP = Math.sqrt(D5_L / G);
const D5_SER = ((20 * 10) / 9600) * 1000;

const L_DENGE = {
  id: 'l20-denge',
  intro: [
    { h: 'Ters sarkaç kararsızdır' },
    { p: 'Normal sarkaç aşağı asılıdır, itince geri döner (**kararlı**). Denge robotunun ağırlık merkezi tekerlek ekseninin **üstündedir**: küçük bir eğim yerçekimi torkunu doğurur, tork eğimi büyütür. Küçük açılarda tork açıyla orantılı olduğundan eğim **üstel** büyür. Büyümenin hızını **zaman sabiti** τ anlatır; bu robotta tekerlekler kıpırdamasa τ ≈ 0,10 s’dir ve eğim yaklaşık her 71 ms’de ikiye katlanır. Çare: tekerlekler gövdenin eğildiği yöne **koşarak** desteği ağırlık merkezinin altına getirir.' },
    { formula: 'θ(t) ≈ θ₀ · cosh(t / τ) &nbsp;&nbsp; τ = √( J / (M·g·l) )', where: 'θ₀: durgun bırakılan ilk eğim, J: gövdenin tekerlek eksenine göre eylemsizlik momenti, M: gövde kütlesi, l: ağırlık merkezinin eksenden yüksekliği. Uzun gövdede τ büyür: dengelemek kolaylaşır.' },
    { h: 'Açıyı ölçmek: tamamlayıcı filtre' },
    { p: 'MPU6050’nin ivmeölçeri yerçekimi yönünden açıyı verir ama titreşimde gürültülüdür; jiroskobu açısal hızı verir, kısa vadede doğrudur ama zamanla kayar. **Tamamlayıcı filtre** ikisini harmanlar: jiroskopla açıyı ilerletir, her adımda sonucu ivmeölçere doğru %2 çeker.' },
    { formula: 'açı = 0,98 · (açı + ω·dt) + 0,02 · ivme_açısı', where: 'ω: jiroskop (°/s), dt: döngü süresi (s). Filtrenin zaman sabiti ≈ 0,98·dt / 0,02.' },
    { h: 'PD denetim' },
    { formula: 'u = Kp · açı + Kd · ω', where: 'açı: dikeyden eğim (öne +), ω: açısal hız (°/s), u: motor PWM’i (±255 ile sınırlı)' },
    { table: { head: ['Belirti', 'Neden', 'Çare'], rows: [['Yavaşça devriliyor', 'Kp düşük', 'Kp ↑'], ['Hızlı titreşim', 'Kp ya da Kd yüksek', 'Kd ↓ ya da Kp ↓'], ['Sallanarak devriliyor', 'Kd düşük', 'Kd ↑'], ['Bir yöne kayıp gidiyor', 'denge açısı kaymış', 'açı ofsetini düzelt']] } },
    { box: 'warn', text: 'Döngü hızlı ve **düzenli** olmalı (≥ 100 Hz). Uzun `delay` ya da döngüyü dolduran `Serial.print` robotu devirir: o sürede eğim katlanarak büyür. İşaret de doğru kurulmalı: robot öne eğilince tekerlekler öne koşmalıdır.' },
    { recap: ['Ters sarkaç kararsızdır; eğim üstel büyür (τ ≈ 0,1 s).', 'Tamamlayıcı filtre: jiroskop kısa vade + ivmeölçer uzun vade.', 'u = Kp·açı + Kd·ω: P koşar, D söndürür.', 'Hedef açıyı biraz öne eğmek robotu yürütür.'] },
  ],
  questions: [
    Q('kavram', 1, 'Denge robotu neden kendi başına ayakta duramaz ve tekerlekler onu nasıl ayakta tutar? Süpürgeyi avuçta dengelemekle karşılaştır.', {
      solution: [
        'Ağırlık merkezi tekerlek ekseninin üstündedir: en küçük eğimde yerçekimi torku eğimi büyütür (kararsız denge, ters sarkaç).',
        'Tekerlekler eğimin olduğu yöne sürülürse destek noktası ağırlık merkezinin altına geri gelir ve devrilme torku ortadan kalkar.',
        'Süpürgeyi avuçta tutarken de el, süpürgenin düşmeye başladığı yöne kaçar; hiç durmadan küçük düzeltmeler yapılır. Robotta bunu saniyede yüzlerce kez yapan denetleyicidir.',
      ],
      answer: 'Ağırlık merkezi eksenin üstünde (kararsız); tekerlekler eğildiği yöne koşup desteği altına getirir.',
    }),
    Q('hesap', 1, 'Kp = 150, Kd = 6 (integral yok). Robot **2°** öne eğik ve **−15 °/s** ile (geriye, toparlanarak) dönüyor. Motorlara kaç PWM gider?', {
      given: ['açı = 2°', 'ω = −15 °/s'],
      solution: ['P = 150 · 2 = 300.', 'D = 6 · (−15) = −90.', `u = 300 − 90 = ${D5_U} PWM (±255 içinde).`, 'Toparlanırken D terimi çıkışı azaltır: hedefi aşmayı önler.'],
      answer: `${D5_U} PWM`,
      verify: [[D5_U, 210, 0]],
    }),
    Q('hesap', 1, 'Tamamlayıcı filtre: önceki açı **1,5°**, jiroskop **30 °/s**, dt = **0,005 s**, ivmeölçer açısı **2,0°**. Katsayılar 0,98 / 0,02. Yeni açı kaç?', {
      given: ['açı = 0,98 · (açı + ω·dt) + 0,02 · ivme_açısı'],
      solution: ['Jiroskop adımı: 1,5 + 30 · 0,005 = 1,65°.', `Harmanla: 0,98 · 1,65 + 0,02 · 2,0 = ${f(0.98 * 1.65, 3)} + 0,04 = ${f(D5_FILT, 3)}°.`],
      answer: `≈ ${f(D5_FILT, 3)}°`,
      verify: [[D5_FILT, 1.657, 0.001]],
    }),
    Q('hesap', 2, 'Zaman sabiti τ ≈ 0,102 s. Eğim üstel büyüyorsa (θ ∝ e^(t/τ)) ikiye katlanma süresi kaç ms? 4°’lik eğim kabaca kaç ms’de 32°’ye çıkar?', {
      given: ['τ = 0,102 s'],
      hint: 'e^(t/τ) = 2 → t = τ · ln 2.',
      solution: [`t₂ = 0,102 · ln 2 ≈ ${f(D5_T2 * 1000, 1)} ms.`, '4 → 32: 8 kat = 2³: üç katlanma.', `Süre ≈ 3 · ${f(D5_T2 * 1000, 1)} ≈ ${f(3 * D5_T2 * 1000, 0)} ms.`, 'Denetleyicinin milisaniyeler içinde tepki vermesi bu yüzden şarttır.'],
      answer: `≈ ${f(D5_T2 * 1000, 0)} ms; ≈ ${f(3 * D5_T2 * 1000, 0)} ms`,
      verify: [[D5_T2 * 1000, 70.7, 0.01]],
    }),
    Q('hesap', 2, 'Gövde **2°** eğimle durgun bırakılıyor, hiç düzeltme yok. θ(t) ≈ θ₀ · cosh(t/τ), τ = 0,102 s. 0,2 s sonra eğim kaç derece olur?', {
      given: ['θ₀ = 2°', 't = 0,2 s', 'cosh x = (eˣ + e⁻ˣ)/2'],
      solution: [`t/τ = 0,2 / 0,102 ≈ ${f(0.2 / D5_TAU, 3)}.`, `cosh(${f(0.2 / D5_TAU, 3)}) ≈ ${f(Math.cosh(0.2 / D5_TAU), 3)}.`, `θ ≈ 2 · ${f(Math.cosh(0.2 / D5_TAU), 3)} ≈ ${f(D5_TH, 1)}°.`],
      answer: `≈ ${f(D5_TH, 1)}°`,
      verify: [[D5_TH, 7.25, 0.01]],
    }),
    Q('hesap', 2, 'Döngü dt = 4 ms ile çalışıyor. 0,98/0,02 katsayılı tamamlayıcı filtrenin zaman sabiti kaç saniye? Katsayıları 0,99/0,01 yaparsan ne olur?', {
      given: ['zaman sabiti ≈ a · dt / (1 − a)'],
      solution: [`0,98: 0,98 · 0,004 / 0,02 = ${f(D5_TC1, 3)} s.`, `0,99: 0,99 · 0,004 / 0,01 = ${f(D5_TC2, 3)} s.`, '0,99 ile filtre ivmeölçere daha yavaş uyar: titreşimi daha iyi süzer ama jiroskop kayması daha uzun süre birikir.'],
      answer: `≈ ${f(D5_TC1, 2)} s; 0,99 ile ≈ ${f(D5_TC2, 2)} s (daha yavaş uyum)`,
      verify: [[D5_TC1, 0.196, 0.001], [D5_TC2, 0.396, 0.001]],
    }),
    Q('hesap', 3, 'Gövde M = 0,55 kg, ağırlık merkezi eksenden l = 7,5 cm yukarıda, gövdenin kendi ağırlık merkezine göre eylemsizliği J_g = 0,0011 kg·m². Tekerlekler sabitken zaman sabitini τ = √(J/(M·g·l)) ile hesapla (J = J_g + M·l²). Noktasal kütle varsayımıyla (τ = √(l/g)) ne çıkardı?', {
      given: ['M = 0,55 kg, l = 0,075 m', 'J_g = 0,0011 kg·m²', 'g = 9,81 m/s²'],
      solution: [`J = 0,0011 + 0,55 · 0,075² ≈ ${f(D5_J, 5)} kg·m² (paralel eksen kuralı).`, `M·g·l = 0,55 · 9,81 · 0,075 ≈ ${f(D5_M * G * D5_L, 4)} N·m.`, `τ = √(${f(D5_J, 5)} / ${f(D5_M * G * D5_L, 4)}) ≈ ${f(D5_TAUJ, 3)} s.`, `Noktasal: √(0,075 / 9,81) ≈ ${f(D5_TAUP, 3)} s. Gövdenin kendi eylemsizliği devrilmeyi yavaşlatır.`],
      answer: `τ ≈ ${f(D5_TAUJ, 3)} s (noktasal varsayımla ≈ ${f(D5_TAUP, 3)} s)`,
      verify: [[D5_TAUJ, 0.1018, 0.01], [D5_TAUP, 0.0874, 0.01]],
    }),
    Q('yorum', 2, 'Kd = 0 iken robot birkaç kez sallanıyor ve her sallanış öncekinden büyük olunca devriliyor. Bu gözlemi açıkla.', {
      solution: [
        'P yalnız açıya bakar: robot dik konuma geldiğinde açı sıfırdır ama gövde hâlâ hızla dönmektedir; düzeltme kesilir ve gövde öbür yana taşar.',
        'Sönüm olmadığı için ve gecikmeler (ölçüm, motor ataleti) düzeltmeyi geç bıraktığı için her taşma biraz daha büyür: salınım büyür.',
        'D terimi açısal hıza karşı koyar; gövde dikeye hızla yaklaşırken freni erkenden çeker. Çare: Kd’yi artır.',
      ],
      answer: 'Sönüm yok: P dikte durmaz, taşar; gecikmelerle salınım büyür. Kd eklenmeli.',
    }),
    Q('yorum', 2, 'Açıyı yalnız ivmeölçerle ya da yalnız jiroskopla ölçseydin denge robotunda ne görürdün? Tamamlayıcı filtrenin neden gerektiğini yorumla.', {
      solution: [
        'Yalnız ivmeölçer: robot her hızlanıp yavaşladığında ivmeölçer bu ivmeyi de eğim sanar; titreşim gürültü ekler. Açı sıçrar, motorlar titrer.',
        'Yalnız jiroskop: açı, hızın toplanmasıyla bulunur; küçük sıfır hatası birikir ve açı zamanla kayar. Robot yavaşça bir yöne gider ve devrilir.',
        'Filtre: kısa vadede jiroskoba güvenir (gürültüsüz, hızlı), uzun vadede ivmeölçere doğru çeker (kayma birikmez). İkisinin güçlü yanını birleştirir.',
      ],
      answer: 'İvmeölçer gürültülü/ivmeye duyarlı, jiroskop kayar; filtre ikisini harmanlar.',
    }),
    Q('kod', 2, 'Denge döngüsüne her turda `Serial.println("aci: 12.34 hiz: 5.6");` (20 karakter) ekledin, 9600 baud. Bu yazdırma döngüyü nasıl etkiler? Sürekli yazdırıldığında tur başına yaklaşık kaç ms eder? Kodu nasıl düzeltirsin?', {
      given: ['9600 baud, karakter başına 10 bit', '≈ 20 karakter'],
      solution: [
        `Tek satır: 20 · 10 / 9600 s ≈ ${f(D5_SER, 1)} ms.`,
        'Arduino’nun seri çıkış tamponu küçüktür; her turda yazdırınca tampon dolar ve `print` boşalana kadar bekler: döngü ~20 ms’ye, yani ~50 Hz’e iner ve düzensizleşir.',
        'Denge için ≥ 100 Hz düzenli döngü gerekir; bu gecikme eğimin büyümesine izin verir.',
        'Düzeltme: `if (millis() - sonYaz > 200) { sonYaz = millis(); Serial.println(aci); }` ile seyrek yazdır ya da baud’u 115200 yap.',
      ],
      answer: `Satır başına ≈ ${f(D5_SER, 0)} ms: döngü yavaşlar; seyrek yazdır ya da hızlı baud kullan.`,
      verify: [[D5_SER, 20.83, 0.01]],
    }),
    Q('tasarim', 3, 'Denge robotunun Kp ve Kd kazançlarını güvenle ayarlamak için bir deney planı tasarla. İşaret denetimini, ayar sırasını ve her belirtide ne yapacağını yaz.', {
      solution: [
        '1) İşaret denetimi: küçük bir Kp ile robotu elle öne eğ; tekerlekler **öne** koşmalı. Tersse işaret yanlıştır, kazançla uğraşmadan düzelt.',
        '2) Kd = 0; Kp’yi robot yavaşça devrilmeyi bırakıp sallanarak durana kadar artır.',
        '3) Kd’yi sallanma sönene kadar artır; hızlı titreşim başlarsa Kd ya da Kp’yi düşür.',
        '4) Robot bir yöne kayıyorsa hedef açı ofsetini düzelt (ya da tekerlek hızından küçük bir terim ekle).',
        '5) Döngüyü düzenli tut (delay(4) gibi), seri yazdırmayı seyrekleştir. Beklenen noktalar: işaret, P → D sırası, belirti tablosu, döngü hızı.',
      ],
      answer: 'Önce işaret, sonra Kp (devrilmeyi durdur), sonra Kd (salınımı söndür), ofset düzelt; döngüyü hızlı tut.',
    }),
    Q('kavram', 1, 'Denge kodunda hedef açıyı 0° yerine **+1,5°** (öne eğik) yaparsan robot ne yapar? Neden?', {
      solution: [
        'Denetleyici dengeyi 1,5° öne eğik konumda arar.',
        'Bu eğimde ağırlık merkezi hep tekerleklerin önündedir; devrilmemek için tekerlekler sürekli ileri koşmalıdır.',
        'Sonuç: robot dengede kalarak ileri yürür. Segway ve denge robotları böyle sürülür; geri gitmek için hedef açı geriye eğilir.',
      ],
      answer: 'İleri yürür: öne eğik dengeyi korumak için tekerlekler sürekli ileri koşar.',
    }),
  ],
};

// ==================================================================== 20.6 Sumo
const S6_FA = 0.85 * 0.45 * G;
const S6_FB = 0.7 * 0.42 * G * 0.75;
const S6_I6 = 6 / RL;
const S6_T6 = KT * S6_I6 - TF;
const S6_F6 = (2 * S6_T6) / RW;
const S6_GRIP = 0.9 * 0.38 * G * 0.8;
const S6_TS = (2 * 70) / C_SOUND;
const S6_ADV = 60 * (0.01 + S6_TS);
const S6_OPP = 0.9 * 0.4 * G * 0.8;
const S6_NET = S6_GRIP - S6_OPP;
const S6_ACC = S6_NET / (0.38 + 0.4);
const S6_ME5 = 0.9 * 0.5 * G * 0.8;
const S6_ACC5 = (S6_ME5 - S6_OPP) / (0.5 + 0.4);

const L_SUMO = {
  id: 'l20-sumo',
  intro: [
    { h: 'Kurallar' },
    { p: 'Mini sumo: **77 cm** çaplı siyah ring, kenarında beyaz şerit; robotlar en fazla 10 × 10 cm ve **500 g**. Ringin dışına ilk çıkan raundu kaybeder; 3 rauntta 2 alan kazanır. (Robot dünyasındaki ring iki kat büyüktür: yarıçap 77 cm, 5 cm beyaz bant.)' },
    { h: 'İtişmenin fiziği' },
    { p: 'Burun buruna itişmede kazanan, yere daha çok **sürtünme kuvveti** aktarandır. Tekerlek yeri geriye iter, yer robotu ileri iter; yerin verebileceği en büyük itiş sürtünme sınırıdır. Ağırlığın tamamı tahrik tekerleklerine binmez (bir kısmı sarhoş tekerdedir); formüldeki N, tahrik tekerleklerinin taşıdığı yüktür. Motor torku bu sınırı aşarsa tekerlek **kayar**, fazlası boşa gider.' },
    { formula: 'F_max = μ · N &nbsp;&nbsp; (N = pay · m · g)', where: 'μ: lastik–zemin sürtünme katsayısı, m: kütle (kg), g = 9,81 m/s², pay: ağırlığın tahrik tekerleklerindeki oranı' },
    { p: 'Bu robotta (0,38 kg, μ = 0,9, pay %80) sınır ≈ 2,7 N iken motorlar kilitliyken ≈ 4,9 N verebilir: sınırı motor değil **tutuş** belirler. Kütleyi kural sınırına kadar artırmak, ağırlığı tahrik tekerleklerinin üstüne yığmak ve temiz lastik en ucuz güçlendirmedir.' },
    { h: 'Strateji: durum makinesi' },
    { table: { head: ['Durum', 'Ne yapar', 'Geçiş'], rows: [['ARA', 'yerinde dön', 'sonar < 70 cm → SALDIR'], ['SALDIR', 'tam gaz ileri', 'rakip kayboldu → ARA'], ['KAÇ', 'geri çekil + dön', 'kenar beyaz → her durumdan KAÇ']] } },
    { p: '**Kenar kontrolü önceliklidir**: her döngüde önce TCRT5000’lere bakılır; beyaz görülürse rakip ne kadar yakın olursa olsun önce geri çekilinir, sonra dönülür ve `return` ile döngü baştan başlar.' },
    { box: 'mistake', text: 'Kenarı görünce yalnız dönmek (atalet robotu dışarı taşır: önce geri çekil) ve sonar eşiğini çok uzun seçmek (ring dışındaki hakemi rakip sanıp boşluğa saldırır).' },
    { recap: ['F_max = μ·N: kütle, ağırlık dağılımı ve lastik kazanır.', 'Fazla tork tekerleği kaydırır, itişi artırmaz.', 'ARA → SALDIR; kenar görülünce her durumdan KAÇ.', 'Güvenlik koşulu (kenar) stratejiden önce gelir.'] },
  ],
  questions: [
    Q('kavram', 1, 'Sumo kodunda kenar sensörü kontrolü neden döngünün **en başında** yapılır? Kenar kontrolü saldırıdan sonra gelseydi ne olurdu?', {
      solution: [
        'Ringden çıkmak raundu doğrudan kaybettirir; bu, her stratejik kararın önündedir (önce güvenlik, sonra görev).',
        'Kontrol saldırıdan sonra gelirse, SALDIR durumunda robot tam gazla iterken kenarı görse bile o turda saldırı komutu uygulanır ve sonraki turlar da aynı yolu izleyebilir.',
        'Sonuç: robot rakibi iterken kendisi de ringden çıkar; ilk dokunan kaybeder.',
      ],
      answer: 'Ringden çıkmak raundu kaybettirir; kenar her durumdan önce denetlenmezse robot rakiple birlikte dışarı çıkar.',
    }),
    Q('hesap', 1, 'Robot **0,45 kg**, lastik–ring sürtünmesi μ = **0,85**, ağırlığın tamamı tahrik tekerleklerinde. Yere aktarabileceği en büyük itiş kaç N?', {
      given: ['m = 0,45 kg', 'μ = 0,85', 'g = 9,81 m/s²'],
      solution: ['N = m · g = 0,45 · 9,81 ≈ 4,41 N.', `F = μ · N = 0,85 · 4,41 ≈ ${f(S6_FA)} N.`],
      answer: `≈ ${f(S6_FA)} N`,
      verify: [[S6_FA, 3.752, 0.01]],
    }),
    Q('hesap', 2, 'Robot **0,42 kg**, μ = **0,7**, ağırlığın yalnız **%75**’i tahrik tekerleklerinde. İtiş sınırı kaç N? Pili sarhoş tekerin üstünden tahrik tekerleklerinin üstüne taşıyıp payı %90 yaparsan ne olur?', {
      given: ['m = 0,42 kg, μ = 0,7', 'pay = 0,75 → 0,90'],
      solution: [`N = 0,75 · 0,42 · 9,81 ≈ ${f(0.75 * 0.42 * G, 3)} N.`, `F = 0,7 · N ≈ ${f(S6_FB, 2)} N.`, `Pay %90: F = 0,7 · 0,9 · 0,42 · 9,81 ≈ ${f(0.7 * 0.9 * 0.42 * G, 2)} N (%${f((0.9 / 0.75 - 1) * 100, 0)} artış, kütle aynı).`],
      answer: `≈ ${f(S6_FB, 2)} N; %90 payla ≈ ${f(0.7 * 0.9 * 0.42 * G, 2)} N`,
      verify: [[S6_FB, 2.163, 0.01]],
    }),
    Q('hesap', 2, 'Pil zayıfladı ve sürücüye **6 V** geliyor. Robot rakibe dayanmış, tekerlekler neredeyse duruyor. İki motor tekerlekte birlikte kaç N itiş üretir? Tutuş sınırı (0,38 kg, μ = 0,9, pay %80) aşılıyor mu?', {
      given: ['R = 10,7 Ω', `Kt ≈ ${f(KT, 3)} N·m/A`, `iç sürtünme ≈ ${f(TF, 3)} N·m`, 'r = 0,033 m'],
      solution: [`Kilitli akım: 6 / 10,7 ≈ ${f(S6_I6, 3)} A.`, `Teker torku: ${f(KT, 3)} · ${f(S6_I6, 3)} − ${f(TF, 3)} ≈ ${f(S6_T6, 4)} N·m.`, `İki tekerlek: 2 · ${f(S6_T6, 4)} / 0,033 ≈ ${f(S6_F6, 2)} N.`, `Tutuş: 0,9 · 0,8 · 0,38 · 9,81 ≈ ${f(S6_GRIP, 2)} N. ${f(S6_F6, 2)} > ${f(S6_GRIP, 2)}: tekerlekler yine kayar, itişi tutuş belirler.`],
      answer: `≈ ${f(S6_F6, 1)} N; sınır ≈ ${f(S6_GRIP, 1)} N aşılıyor (kayma)`,
      verify: [[S6_F6, 3.60, 0.01], [S6_GRIP, 2.684, 0.01]],
    }),
    Q('hesap', 2, 'Saldırı eşiği 70 cm. Engel tam eşikteyken sonar yankısı kaç ms sürer? Robot 60 cm/s ile gidiyor ve döngünün geri kalanı 10 ms sürüyorsa bir tur boyunca kaç cm ilerler?', {
      given: ['ses hızı ≈ 343 m/s', 'döngü (sonar hariç) = 10 ms', 'v = 60 cm/s'],
      solution: [`Yankı: 2 · 70 / 34300 s ≈ ${f(S6_TS * 1000, 2)} ms.`, `Tur süresi: 10 + ${f(S6_TS * 1000, 2)} ≈ ${f(10 + S6_TS * 1000, 2)} ms.`, `Yol: 60 · ${f(0.01 + S6_TS, 4)} ≈ ${f(S6_ADV, 2)} cm.`, 'Bir turda 1 cm’den az: tepki süresi itişmede sorun değildir.'],
      answer: `≈ ${f(S6_TS * 1000, 1)} ms; ≈ ${f(S6_ADV, 2)} cm`,
      verify: [[S6_TS * 1000, 4.08, 0.01], [S6_ADV, 0.845, 0.01]],
    }),
    Q('hesap', 3, 'Senin robotun 0,38 kg, rakip 0,4 kg; ikisi de μ = 0,9 ve pay %80. Burun buruna itişirken net kuvvet ve ikilinin ivmesi ne olur (çarpışma plastik: birlikte hareket ederler)? Robotunu 0,5 kg’a çıkarırsan?', {
      given: ['m₁ = 0,38 kg, m₂ = 0,40 kg', 'μ = 0,9, pay = 0,8'],
      hint: 'Her robot kendi sınırına kadar iter; net kuvvet farktır, kütle toplamdır.',
      solution: [`Sen: 0,9 · 0,8 · 0,38 · 9,81 ≈ ${f(S6_GRIP, 3)} N; rakip: 0,9 · 0,8 · 0,4 · 9,81 ≈ ${f(S6_OPP, 3)} N.`, `Net: ${f(S6_NET, 3)} N (sana karşı).`, `İvme: ${f(S6_NET, 3)} / 0,78 ≈ ${f(S6_ACC, 3)} m/s²: yavaşça geri itilirsin.`, `0,5 kg ile: ${f(S6_ME5, 3)} − ${f(S6_OPP, 3)} = ${f(S6_ME5 - S6_OPP, 3)} N; ivme ${f(S6_ACC5, 3)} m/s² (sen itersin).`],
      answer: `Net ≈ ${f(S6_NET, 2)} N, a ≈ ${f(S6_ACC, 2)} m/s² (kaybedersin); 0,5 kg ile a ≈ ${f(S6_ACC5, 2)} m/s² (kazanırsın)`,
      verify: [[S6_NET, -0.1413, 0.01], [S6_ACC5, 0.785, 0.01]],
    }),
    Q('yorum', 2, 'Robotun rakibe saldırırken sık sık kendi kendine ringden çıkıyor; seri monitörde sonarın 120–150 cm okuduğu anlarda SALDIR durumuna geçtiği görülüyor. Bu ölçümü yorumla ve düzelt.', {
      solution: [
        'Gerçek mini sumo ringinin çapı 77 cm’dir: rakip ring içindeyse sonar en çok ~77 cm okur; 120–150 cm okuması ring dışındaki bir cismi (hakem, seyirci, duvar) gösterir. (Robot dünyasındaki ring iki kat büyüktür; orada eşik ring boyutuna göre seçilir.)',
        'Eşik çok uzun seçilmiş: robot boşluğa tam gaz saldırır, kenar sensörü görse bile atalet onu dışarı taşır.',
        'Düzeltme: eşiği rakibin ring içinde olabileceği uzaklığın altına çek (ör. 70 cm ya da daha az), kenar kontrolünü en başta tut ve kaçışta önce geri çekil.',
      ],
      answer: 'Sonar ring dışını görüyor; eşik çok uzun. Eşiği kısalt, kenar önceliğini koru.',
    }),
    Q('kod', 2, 'ARA–SALDIR–KAÇ durum makinesinin `loop()` iskeletini yaz. Kaçıştan sonraki `return` neden gerekli?', {
      given: ['kenarSol, kenarSag: TCRT5000 beyazsa true', 'mesafe(TRIG, ECHO) cm döndürür'],
      solution: [
        'Kod: `void loop() { if (kenarSol || kenarSag) { motorlar(-220, -220); delay(220); if (kenarSol) motorlar(200, -200); else motorlar(-200, 200); delay(260); return; } long d = mesafe(TRIG, ECHO); if (d > 0 && d < 70) motorlar(255, 255); else motorlar(150, -150); }`',
        'Sıra: 1) kenar (güvenlik), 2) rakip yakınsa it, 3) yoksa yerinde dönerek ara.',
        'Kaçışta önce geri çekilir (atalet dışarı taşımasın), sonra kenardan uzaklaşan yöne döner.',
        '`return` döngünün geri kalanını (sonar ve saldırı) atlar; bir sonraki turda yine önce kenar denetlenir.',
      ],
      answer: 'Kenar → saldır → ara sırası; return, kaçıştan sonra saldırı kodunun çalışmasını engeller.',
    }),
    Q('tasarim', 3, 'Robotun rakibe karşı kazanma oranını artırmak için mekanik ve yazılım değişiklikleri öner. Her öneriyi fizik ya da strateji açısından gerekçelendir.', {
      solution: [
        'Mekanik: kütleyi 500 g sınırına çıkar (F = μ·N artar); ağırlığı tahrik tekerleklerinin üstüne topla (pay artar); lastikleri temizle/yumuşak lastik kullan (μ artar); eğik ön kalkan rakibi hafifçe kaldırıp onun N’sini azaltır.',
        'Yazılım: arama yönünü rakibin son görüldüğü yöne çevir (daha çabuk bulur); yanlara ek sensör koy (yandan gelen rakibi görür); saldırıyı tam gaz ama kenar önceliğini koruyarak yap.',
        'Kaçış: önce geri çekil sonra dön; kenarda iken saldırıyı kesmek ilk çıkan olmamayı sağlar.',
        'Değerlendirme: önerilerin F = μ·N ile ve durum makinesinin önceliğiyle ilişkilendirilmesi.',
      ],
      answer: 'Kütle/ağırlık dağılımı/lastik ile itişi artır; son görülen yöne ara, yan sensör ekle, kenar önceliğini koru.',
    }),
    Q('kavram', 2, 'Aynı motor ve lastikli iki robottan biri pilini sarhoş tekerin, öbürü tahrik tekerleklerinin üstüne koymuş. Kütleleri eşit. İtişmede hangisi avantajlıdır, neden?', {
      solution: [
        'Yere aktarılabilen kuvvet tahrik tekerleklerinin taşıdığı yükle orantılıdır: F = μ·N.',
        'Pili tahrik tekerleklerinin üstüne koyan robotta N büyüktür; sarhoş tekerdeki yük itişe katkı vermez.',
        'Kütleler eşit olsa da ikinci robot daha çok itiş üretir; motor torku yeterliyse (bu robotlarda yeterli) kazanan odur.',
      ],
      answer: 'Pili tahrik tekerleklerinin üstüne koyan: N, dolayısıyla μ·N büyür.',
    }),
  ],
};

// ==================================================================== 20.7 Çizgi labirenti
const TURN_DEG = { L: 270, S: 0, R: 90, B: 180 };
const DEG_TURN = { 0: 'S', 90: 'R', 180: 'B', 270: 'L' };
const reduce3 = (s) => DEG_TURN[[...s].reduce((a, c) => a + TURN_DEG[c], 0) % 360];
/** Kısa yol: “xBy” üçlülerini sola doğru tekrar tekrar sadeleştirir; ara adımları da döndürür. */
function simplify(path) {
  const out = [];
  const trace = [];
  for (const c of path) {
    out.push(c);
    while (out.length >= 3 && out[out.length - 2] === 'B') {
      const tri = out.splice(-3).join('');
      const r = reduce3(tri);
      out.push(r);
      trace.push(`${tri} → ${r}`);
    }
  }
  return { result: out.join(''), trace };
}
const L7_T = 9 / 30;
const L7_S = 45 * 0.26;
const L7_LBL = (270 + 180 + 270) % 360;
const L7_SBL = (0 + 180 + 270) % 360;
const L7_BLIND = deg((0.22 * 20) / (B / 2));
const L7_T90 = (PI * B) / 4 / 20;
const L7_PATH = 'LBLLBSR';
const L7_SIMP = simplify(L7_PATH);

const L_LABIRENT = {
  id: 'l20-labirent',
  intro: [
    { h: 'Desenden karara' },
    { p: 'Çizgi izlemek refleks, labirent çözmek **karardır**. 5’li dizinin analog okumaları önce bir **eşikle** (beyaz ~100, siyah ~900 → eşik 500) siyah/beyaza çevrilir. Ortadaki S3 çizgiyi izlerken kenar sensörleri (S1 sol, S5 sağ) yalnız **yan yol** gelince siyah görür. Kavşak sayılması için **ortanın da siyah** olması gerekir; yoksa salınımda tek başına siyah gören kenar sensörü sahte kavşak yaratır.' },
    { table: { head: ['Desen (S1…S5)', 'Anlamı'], rows: [['□□■□□', 'düz çizgi: izle'], ['■■■□□', 'solda yol'], ['□□■■■', 'sağda yol'], ['■■■■■', 'T ya da + kavşak'], ['□□□□□', 'çıkmaz (ya da bitiş)']] } },
    { h: 'Önce ilerle, sonra dön' },
    { p: 'Dizi tekerlek ekseninin **9 cm önündedir**. İki tekerlekli robot eksen ortası çevresinde döner; kavşağı görür görmez dönerse yolun 9 cm gerisinde döner ve yeni yolu ıskalar. Önce tekerlekler kavşağa gelene kadar ilerlenir; bu sırada yan yollar not edilir; sonra kavşağın ötesinde düz yol olup olmadığına bakılır. Dönüş süreyle değil, kısa bir “kör” dönüşten sonra **orta sensör yeni çizgiyi bulunca** biter.' },
    { formula: 't = d / v', where: 'd: sensör dizisi ile tekerlek ekseni arası (9 cm), v: robot hızı (cm/s). 35 cm/s → ≈ 0,26 s.' },
    { h: 'Sol el kuralı ve kısa yol' },
    { p: 'Kavşakta öncelik **sol > düz > sağ**, çıkmazda **geri dön (B)**. Döngüsüz (ağaç biçimli) labirentte bu kural çıkışı garanti eder; hedef bir döngünün içindeki “ada”daysa robot adanın çevresinde dolaşabilir. İlk turda kararlar kaydedilir (L, S, R, B) ve içinde B olan üçlüler sadeleştirilir: her kararı sağa doğru açı olarak yaz (S = 0°, R = 90°, B = 180°, L = 270°), topla, 360’a göre kalanı karara çevir. Örneğin L B S → 450° → 90° → R.' },
    { box: 'mistake', text: 'Dönüşe başlar başlamaz orta sensöre bakmak: robot hâlâ geldiği çizginin üstündedir, sensör hemen “buldum” der ve robot dönmez. Önce kısa bir süre kör dön, sonra yeni çizgiyi ara. Sabit süreli dönüş de pile ve zemine bağlıdır.' },
    { recap: ['Kavşak = orta siyah + en az bir kenar siyah; hepsi beyaz = çıkmaz.', 'Önce t = d/v ilerle, sonra dön; dönüşü sensörle bitir.', 'Sol el: sol > düz > sağ, çıkmazda geri; döngüsüz labirentte çıkış garanti.', 'Kısa yol: B içeren üçlüyü açılarla sadeleştir.'] },
  ],
  questions: [
    Q('kavram', 1, 'Sol el kuralını açıkla. Hangi tür labirentte çıkışı garanti eder, hangisinde başarısız olabilir?', {
      solution: [
        'Kural: kavşakta önce sol, yoksa düz, yoksa sağ; çıkmazda geri dön. Sol el hep duvara (çizgiye) değiyormuş gibi yürünür.',
        'Döngüsüz (ağaç biçimli) labirentte el hiç ayrılmadığı için her dal gezilir ve çıkışa mutlaka varılır.',
        'Döngüsü olan labirentte, hedef bir döngünün ortasındaki adadaysa robot adanın çevresini dolaşıp durur. O zaman haritalama gerekir (Trémaux, flood fill).',
      ],
      answer: 'Sol > düz > sağ, çıkmazda geri; döngüsüz labirentte garanti, hedef döngü içindeki adadaysa başarısız olabilir.',
    }),
    Q('hesap', 1, 'Sensör dizisi tekerleklerin **9 cm** önünde, robot **30 cm/s** gidiyor. Kavşağı görünce dönmeden önce kaç ms ilerlemeli?', {
      given: ['d = 9 cm', 'v = 30 cm/s'],
      solution: ['t = d / v.', `t = 9 / 30 = ${f(L7_T, 2)} s = ${f(L7_T * 1000, 0)} ms.`, 'Bu sürede tekerlek ekseni kavşağın üstüne gelir; yerinde dönünce dizi yeni yolun üstüne düşer.'],
      answer: `${f(L7_T * 1000, 0)} ms`,
      verify: [[L7_T, 0.3, 0.001]],
    }),
    Q('hesap', 2, 'Kodda ilerleme süresi sabit **260 ms**. Robotu **45 cm/s**’ye hızlandırırsan bu sürede kaç cm ilerler, kavşağı kaç cm geçer? Doğru süre kaç ms olmalı?', {
      given: ['t = 0,26 s', 'v = 45 cm/s', 'd = 9 cm'],
      solution: [`Yol: 45 · 0,26 = ${f(L7_S, 1)} cm.`, `Fazla: ${f(L7_S, 1)} − 9 = ${f(L7_S - 9, 1)} cm: robot kavşağı geçip döner, yeni yola çapraz girer.`, `Doğru süre: 9 / 45 = ${f((9 / 45) * 1000, 0)} ms.`],
      answer: `${f(L7_S, 1)} cm (≈ ${f(L7_S - 9, 1)} cm fazla); ${f((9 / 45) * 1000, 0)} ms olmalı`,
      verify: [[L7_S, 11.7, 0.001]],
    }),
    Q('yorum', 1, 'Eşik 500. analogRead değerleri **[880, 900, 860, 150, 120]**. Desen nedir, kod bunu kavşak sayar mı, sol el kuralına göre robot ne yapar?', {
      given: ['kavşak: (S1 ya da S5 siyah) ve S3 siyah'],
      solution: ['Eşikle: [■■■□□].', 'S3 siyah ve S1 siyah: kavşak (solda yol var).', 'Sol el kuralında sol her zaman önceliklidir: robot tekerlekler kavşağa gelene kadar ilerler ve sola döner (düz yol olsa da).'],
      answer: '■■■□□: solda yol, kavşak; robot ilerleyip sola döner.',
    }),
    Q('hesap', 2, 'İlk turda bir kavşakta sola dönüldü (L), çıkmaza girilip geri dönüldü (B), aynı kavşağa gelince yine sola dönüldü (L). Açı yöntemiyle **L B L** üçlüsü hangi tek karara iner?', {
      given: ['S = 0°, R = 90°, B = 180°, L = 270° (sağa doğru)'],
      solution: ['Topla: 270 + 180 + 270 = 720°.', `360’a göre kalan: ${L7_LBL}°.`, `${L7_LBL}° = ${DEG_TURN[L7_LBL]} (düz).`, 'Yani o kavşakta düz gitmek, sola girip çıkmazdan dönmekle aynı yere götürür.'],
      answer: `L B L → ${reduce3('LBL')} (düz)`,
      verify: [[L7_LBL, 0, 0]],
    }),
    Q('hesap', 2, '**S B L** (düz gidildi, çıkmaz, sonra sola dönüldü) üçlüsü hangi karara iner?', {
      given: ['S = 0°, R = 90°, B = 180°, L = 270°'],
      solution: ['Topla: 0 + 180 + 270 = 450°.', `360’a göre: ${L7_SBL}°.`, `${L7_SBL}° = ${DEG_TURN[L7_SBL]} (sağ).`],
      answer: `S B L → ${reduce3('SBL')}`,
      verify: [[L7_SBL, 90, 0]],
    }),
    Q('hesap', 3, 'Yerinde dönüşte iki tekerlek de **20 cm/s** ile zıt yöne dönüyor (B = 13 cm). Kod önce **220 ms** “kör” dönüyor. Bu sürede robot kaç derece döner? Tam 90° dönüş kaç ms sürer?', {
      given: ['tekerlek hızı = 20 cm/s', 'B = 13 cm', 't_kör = 0,22 s'],
      hint: 'Açı (rad) = tekerlek yolu / (B/2).',
      solution: [`Kör dönüşte tekerlek yolu: 20 · 0,22 = ${f(20 * 0.22, 1)} cm.`, `Açı: ${f(20 * 0.22, 1)} / 6,5 rad ≈ ${f(L7_BLIND, 1)}°: robot geldiği çizgiden çıkmış olur.`, `90° için yay π·13/4 ≈ ${f((PI * B) / 4, 2)} cm → ${f((PI * B) / 4, 2)} / 20 ≈ ${f(L7_T90 * 1000, 0)} ms.`],
      answer: `≈ ${f(L7_BLIND, 0)}°; 90° ≈ ${f(L7_T90 * 1000, 0)} ms`,
      verify: [[L7_BLIND, 38.78, 0.01], [L7_T90 * 1000, 510.5, 0.01]],
    }),
    Q('yorum', 2, 'Robot düz çizgide giderken arada bir “kavşak!” deyip gereksiz yere dönüyor. Kod kavşağı `if (sb[0] || sb[4])` ile tanıyor. Nedeni nedir, nasıl düzeltirsin?', {
      solution: [
        'Robot çizgiyi izlerken hafifçe salınır; salınımın ucunda kenar sensörü (S1 ya da S5) tek başına çizgiyi görebilir.',
        'Koşul yalnız kenara baktığı için bu anlar sahte kavşak sayılır.',
        'Düzeltme: `if ((sb[0] || sb[4]) && sb[2])`: ortanın da siyah olması gerçekten yan yol olduğunu doğrular. Ayrıca kavşağı birkaç ardışık okumayla teyit etmek gürültüyü azaltır.',
      ],
      answer: 'Salınımda kenar sensörü tek başına siyah görüyor; koşula orta sensörü (sb[2]) ekle.',
    }),
    Q('yorum', 2, 'Robot kavşakta dönüyor ama yeni çizgiyi kaçırıp 180°’ye kadar dönmeye devam ediyor. Olası nedenleri ve çözümlerini yorumla.', {
      solution: [
        'Dönüş hızı fazla: sensör çizgiyi iki okuma arasında atlıyor.',
        'Atalet: çizgi görüldüğünde motorlar kesilse de robot dönmeye devam edip çizgiyi geçiyor.',
        'Çözüm: dönüş PWM’ini düşür, çizgiyi görünce kısa ters fren ver; okuma sıklığını artır (döngüde gereksiz bekleme olmasın).',
      ],
      answer: 'Dönüş çok hızlı/atalet; dönüşü yavaşlat, çizgiyi görünce kısa fren ver.',
    }),
    Q('tasarim', 3, `İlk turda robotun kararları sırayla **${[...L7_PATH].join(' ')}** olarak kaydedildi. İkinci turda çıkmazlara hiç girmemek için kısa yolu çıkaran bir yöntem tasarla ve bu diziye uygula.`, {
      given: ['açılar: S = 0°, R = 90°, B = 180°, L = 270°'],
      solution: [
        'Yöntem: kararları bir yığına (diziye) ekle; son eklenen üçlünün ortası B ise o üçlüyü açı toplamıyla tek karara indir ve yeniden kontrol et.',
        ...L7_SIMP.trace.map((t, i) => `Adım ${i + 1}: ${t}.`),
        `Sonuç: **${L7_SIMP.result}**. İkinci turda robot her kavşakta bu diziden sıradaki kararı uygular.`,
        'Neden çalışır: B içeren her üçlü “bir dala girip geri çıkmak” demektir; açısı toplanınca robotun o kavşakta gerçekte hangi yöne çıktığı kalır.',
      ],
      answer: `Kısa yol: ${L7_SIMP.result}`,
    }),
    Q('kod', 2, 'Kavşağı tanıyıp sol el kuralıyla karar veren kod parçasını yaz: tekerlekler kavşağa gelene kadar ilerlerken yan yolları not et, sonra sol > düz > sağ kararını ver.', {
      given: ['oku(): sb[0..4] siyah/beyaz dizisini günceller', 'don(-1): sola, don(1): sağa döner (sensörle biter)', 'HIZ ve 260 ms ilerleme'],
      solution: [
        'Kod: `if ((sb[0] || sb[4]) && sb[2]) { bool sol = sb[0], sag = sb[4]; motorlar(HIZ, HIZ); unsigned long t0 = millis(); while (millis() - t0 < 260) { oku(); if (sb[0]) sol = true; if (sb[4]) sag = true; } oku(); bool duz = sb[1] || sb[2] || sb[3]; if (sol) don(-1); else if (!duz && sag) don(1); }`',
        'İlerleme sırasında yan yollar yeniden okunur: dizinin kavşağı görme anı tam olmayabilir.',
        'Kavşağı geçince ortadaki sensörlerden biri siyahsa düz yol vardır.',
        'Sıra sol > düz > sağ: sol varsa dön; sol yoksa ve düz varsa hiçbir şey yapma (izlemeye devam); yalnız sağ varsa sağa dön.',
      ],
      answer: 'Kavşak = kenar + orta siyah; ilerlerken yanları not et, sonra sol > düz > sağ.',
    }),
  ],
};

// ==================================================================== 20.8 Çizgide engel
const E8_D = 50 * 0.04;
const E8_PULSE = 25 * 58;
const E8_PULSE2 = ((2 * 25) / C_SOUND) * 1e6;
const E8_SIDE = 24 / 2 + 18 / 2 + 5;
const E8_SIDE_T = 0.7 * 45;
const E8_FAR = (400 * 58) / 1000;
const E8_FAR_D = 45 * (E8_FAR / 1000);
const E8_ANG = (90 / 0.28) * 0.85 * 0.28;
const E8_ERR = 90 - E8_ANG;
const E8_LAT = 50 * Math.sin(rad(E8_ERR));
const E8_TH = (v) => v * 0.04 + 3 * (v / 45) ** 2 + 5;

const L_ENGEL = {
  id: 'l20-engel',
  intro: [
    { h: 'İki davranış, bir öncelik' },
    { p: 'Robot normalde **çizgi izler**. Sonar önde eşikten (ör. 18 cm) yakın bir engel görünce izleme durur, **dolaşma** devralır; dolaşma çizgiyi yeniden bulunca biter. Bu, **katmanlı davranış** (Brooks’un subsumption mimarisi) fikrinin en basit hâlidir: üst katman (engelden kaçma) gerektiğinde alttakini (çizgi izleme) bastırır. Her sensör kendi işine bakar: çizgi sensörleri yere, sonar ileriye.' },
    { h: 'Sonarı aralıklı ölç' },
    { p: '`pulseIn()` yankıyı beklerken programı durdurur (1 m için ~6 ms, önü boşken daha uzun). Çizgi izleme saniyede yüzlerce karar vermelidir; sonarı `millis()` ile **her 40 ms’de bir** ölçmek iki işi dengeler. `delay(40)` ise 40 ms boyunca çizgiye bakmamak demektir.' },
    { formula: 'mesafe (cm) = yankı süresi (µs) / 58 &nbsp;&nbsp; ölçümler arası yol = v · Δt', where: '58 µs/cm: sesin 1 cm gidip dönmesi (343 m/s). Gerçek HC-SR04 yankı gelmezse 0 döndürebilir: `d > 0` denetimi gerekir.' },
    { h: 'Dolaşma manevrası' },
    { table: { head: ['Adım', 'Komut', 'Çevrim'], rows: [['1', 'dur, sağa 90°', 'açık (süre)'], ['2', 'yana ~30 cm', 'açık'], ['3', 'sola 90°, kutunun yanından geç', 'açık'], ['4', 'sola 90°, çizgiyi görene dek ilerle', 'kapalı (sensör)'], ['5', 'çizgi yönüne hizalan', 'kapalı']] } },
    { p: 'Yana açılma = kutunun yarı genişliği + robotun yarı genişliği + pay. İlk adımlar **açık çevrimdir** (süreye güvenir); pil zayıflayınca aynı süre daha küçük açı ve yol verir. Manevranın **sonu** her zaman sensörle (kapalı çevrim) bitmelidir; böylece baştaki hatalar birikse de robot çizginin üstünde ve doğru yönde olur.' },
    { box: 'mistake', text: 'Engel eşiğini, iki ölçüm arasında alınan yoldan ve durma mesafesinden küçük seçmek: robot engeli gördüğünde çoktan çarpmıştır. Hız arttıkça eşik büyütülmelidir. Çizgiyi bulur bulmaz izlemeye geçmek de hatadır: önce hizalan.' },
    { recap: ['Öncelikli davranış: engel varsa dolaş, yoksa izle.', 'Sonarı millis() ile aralıklı ölç.', 'Yana açılma = kutu/2 + robot/2 + pay.', 'Zamanlı adımlar kabaca; bitiş sensörle.'] },
  ],
  questions: [
    Q('kavram', 1, '“Katmanlı (öncelikli) davranış” nedir? Çizgide engel robotunda hangi davranış hangisini bastırır, neden bu sıra?', {
      solution: [
        'Robotun birkaç basit davranışı vardır; her biri kendi sensörüne bakar. Bir öncelik sırası hangisinin motorları süreceğini belirler.',
        'Burada üst katman “engelden kaç/dolaş”, alt katman “çizgiyi izle”dir. Sonar engel görünce üst katman devralır ve çizgi izlemeyi bastırır; engel geçilip çizgi bulununca kontrol alt katmana döner.',
        'Sıranın nedeni güvenlik: çarpışmayı önlemek görevi sürdürmekten önemlidir (Brooks’un subsumption mimarisi).',
      ],
      answer: 'Davranışlar öncelik sırasıyla motorları sürer; engelden kaçma, çizgi izlemeyi bastırır.',
    }),
    Q('hesap', 1, 'Robot **50 cm/s** hızla gidiyor, sonar **40 ms**’de bir ölçülüyor. İki ölçüm arasında robot en çok kaç cm ilerler?', {
      solution: ['Yol = v · Δt.', `= 50 · 0,04 = ${f(E8_D, 1)} cm.`, '18 cm’lik eşiğin yanında küçüktür; ölçüm sıklığı yeterli.'],
      answer: `${f(E8_D, 1)} cm`,
      verify: [[E8_D, 2, 0.001]],
    }),
    Q('hesap', 1, 'Engel **25 cm**’de. Kod mesafeyi `pulseIn(echo, HIGH) / 58` ile buluyor. pulseIn yaklaşık kaç µs döndürür? Ses hızıyla (343 m/s) sağla.', {
      given: ['58 µs/cm', 'ses hızı ≈ 343 m/s', 'yol = 2 · d'],
      solution: [`58 ile: 25 · 58 = ${f(E8_PULSE, 0)} µs.`, `Sağlama: 2 · 25 / 34300 s ≈ ${f(E8_PULSE2, 0)} µs.`, 'Fark %1’in altında: 58, yuvarlatılmış bir sabittir.'],
      answer: `≈ ${f(E8_PULSE, 0)} µs (≈ 1,5 ms)`,
      verify: [[E8_PULSE, E8_PULSE2, 0.01]],
    }),
    Q('hesap', 2, 'Kutu **24 cm**, robot **18 cm** genişliğinde, **5 cm** pay istiyorsun. Robotun merkezi çizgiden kaç cm yana çıkmalı? 45 cm/s hızla 700 ms’lik yana gidiş adımı yeter mi?', {
      given: ['kutu = 24 cm, robot = 18 cm, pay = 5 cm', 'v = 45 cm/s, t = 0,7 s'],
      solution: [`Gereken: 24/2 + 18/2 + 5 = ${f(E8_SIDE, 0)} cm.`, `Süreyle yol (en çok): 45 · 0,7 = ${f(E8_SIDE_T, 1)} cm.`, `${f(E8_SIDE_T, 1)} > ${f(E8_SIDE, 0)}: yeter (kalkış ivmesi yüzünden gerçek yol biraz kısa olur, pay bunun için).`],
      answer: `${f(E8_SIDE, 0)} cm; 700 ms ≈ ${f(E8_SIDE_T, 1)} cm verir, yeter.`,
      verify: [[E8_SIDE, 26, 0], [E8_SIDE_T, 31.5, 0.001]],
    }),
    Q('hesap', 2, 'Önü boşken sonar en uzak 400 cm’yi ölçüyor. Bu ölçüm programı kaç ms bekletir? Robot bu sürede (45 cm/s) çizgiye bakmadan kaç cm gider?', {
      given: ['58 µs/cm', 'v = 45 cm/s'],
      solution: [`Yankı: 400 · 58 = ${f(400 * 58, 0)} µs ≈ ${f(E8_FAR, 1)} ms.`, `Yol: 45 · ${f(E8_FAR / 1000, 4)} ≈ ${f(E8_FAR_D, 2)} cm.`, 'Bu yüzden sonar her turda değil, 40 ms’de bir ölçülür: her turda ölçülseydi çizgi izleme saniyede ancak ~40 kez çalışırdı.'],
      answer: `≈ ${f(E8_FAR, 1)} ms; ≈ ${f(E8_FAR_D, 1)} cm`,
      verify: [[E8_FAR, 23.2, 0.001], [E8_FAR_D, 1.044, 0.01]],
    }),
    Q('hesap', 3, 'Robot dolu pille yerinde 90°’yi **280 ms**’de dönüyor. Pil zayıflayınca açısal hız **%85**’e düşüyor. Aynı 280 ms’de kaç derece döner? Bu açı hatasıyla **50 cm** ilerlerse yana ne kadar sapar?', {
      given: ['t = 0,28 s', 'hız oranı = 0,85', 'yol = 50 cm'],
      solution: [`Dolu pil: 90 / 0,28 ≈ ${f(90 / 0.28, 0)} °/s; zayıf: ${f((90 / 0.28) * 0.85, 0)} °/s.`, `Açı: ${f((90 / 0.28) * 0.85, 0)} · 0,28 ≈ ${f(E8_ANG, 1)}°; hata ${f(E8_ERR, 1)}°.`, `Sapma: 50 · sin ${f(E8_ERR, 1)}° ≈ ${f(E8_LAT, 1)} cm.`, 'Dönüşü sensörle bitirmek bu hatayı ortadan kaldırır.'],
      answer: `≈ ${f(E8_ANG, 1)}°; ≈ ${f(E8_LAT, 1)} cm sapma`,
      verify: [[E8_ANG, 76.5, 0.001], [E8_LAT, 11.67, 0.01]],
    }),
    Q('hesap', 3, 'Engel eşiği şu üç payın toplamından küçük olmamalı: iki ölçüm arası yol (40 ms), durma mesafesi ve 5 cm güvenlik. 45 cm/s’de durma mesafesi 3 cm ve sabit yavaşlamada durma mesafesi hızın karesiyle büyüyor. 45 ve 90 cm/s için en küçük eşik nedir? 18 cm’lik eşik iki hızda yeterli mi?', {
      given: ['Δt = 0,04 s', 'durma(45) = 3 cm, durma ∝ v²', 'güvenlik = 5 cm'],
      solution: [`45 cm/s: 1,8 + 3 + 5 = ${f(E8_TH(45), 1)} cm.`, `90 cm/s: ölçüm arası 3,6 cm, durma 3 · (90/45)² = 12 cm → 3,6 + 12 + 5 = ${f(E8_TH(90), 1)} cm.`, `18 cm: 45 cm/s’de yeter, 90 cm/s’de yetmez (${f(E8_TH(90), 1)} > 18). Hız artınca eşik büyütülmeli.`],
      answer: `45 cm/s: ${f(E8_TH(45), 1)} cm; 90 cm/s: ${f(E8_TH(90), 1)} cm — 18 cm yalnız yavaşta yeter.`,
      verify: [[E8_TH(45), 9.8, 0.001], [E8_TH(90), 20.6, 0.001]],
    }),
    Q('yorum', 2, 'Dolaşmanın tamamını `delay` süreleriyle yazdın; dolu pille çalışıyor ama pil azalınca robot çizgiyi ıskalıyor. Bu gözlemi açık/kapalı çevrim kavramlarıyla yorumla.', {
      solution: [
        'Süreli adımlar açık çevrimdir: komut verilir, sonucu ölçülmez. Düşük gerilimde motorlar yavaşlar; aynı süre daha küçük açı ve daha kısa yol demektir.',
        'Hatalar birikir: son dönüş eksik kalınca robot çizgiye yanlış açıyla, yanlış yerde gelir ya da hiç gelmez.',
        'Çözüm: ilk adımlar süreyle kalabilir (geniş pay), ama çizgiye dönüş ve hizalanma sensörle bitmeli (kapalı çevrim): “çizgiyi görene dek ilerle”, “orta sensör çizgiyi görene dek dön”.',
      ],
      answer: 'Açık çevrim adımlar pile bağlıdır; manevranın sonunu sensörle (kapalı çevrim) bitir.',
    }),
    Q('kavram', 2, 'Robot çizgiye geri dönünce neden hemen çizgi izlemeye geçmez de önce **hizalanır**?', {
      solution: [
        'Dolaşmadan dönen robot çizgiye çoğu zaman dik ya da çapraz gelir.',
        'Bu anda iki çizgi sensörü birden siyah görür ya da çizgi robotun yönüne dik uzanır; izleme kodu hangi yana döneceğini bilemez, robot çizgiyi geçip kaybedebilir.',
        'Hizalanma: önce gövdeyi çizginin üstüne getir, sonra sensör çizgiyi doğru biçimde görene kadar yerinde dön. Böylece izleme doğru yönde başlar.',
      ],
      answer: 'Çizgiye çapraz geldiği için; önce çizgi yönüne dönüp sonra izlemek kaybetmeyi önler.',
    }),
    Q('tasarim', 3, 'Robot hep sağdan dolaşıyor, ama bazı pistlerde çizginin sağında duvar var. Robotun dolaşma yönünü kendisinin seçmesini sağlayan bir yöntem tasarla ve gerekçelendir.', {
      solution: [
        'Engel görülünce dur; sonarı (servo üstündeyse) önce sağa, sonra sola çevir ya da robotu yerinde ±45° döndürerek iki yanı ölç.',
        'Daha uzak ölçüm veren (daha boş) tarafı seç; iki taraf da kapalıysa geri dön ya da bekle.',
        'Seçilen yöne göre manevranın dönüş işaretlerini çevir (sağ/sol simetrik): aynı fonksiyon bir `yon` parametresi alır.',
        'Gerekçe: tek sensörle kör yöne gitmek duvara çarpma riski taşır; ölçerek seçmek kapalı çevrimdir. Ek yan sensör de aynı işi bekletmeden yapar.',
      ],
      answer: 'Engelde iki yanı ölç, boş tarafı seç, manevrayı yön parametresiyle simetrik yaz.',
    }),
    Q('kod', 2, 'Sonarı ana döngüyü bekletmeden her 40 ms’de bir ölçen ve engel görünce `dolas()` çağıran kod parçasını yaz. `d > 0` koşulu neden var?', {
      given: ['ENGEL = 18', 'mesafe(TRIG, ECHO) cm döndürür, yankı yoksa 0'],
      solution: [
        'Kod: `unsigned long sonOlcum = 0; void loop() { if (millis() - sonOlcum > 40) { sonOlcum = millis(); long d = mesafe(TRIG, ECHO); if (d > 0 && d < ENGEL) { dolas(); return; } } cizgiIzle(); }`',
        '`millis()` kalıbı bekleme yapmaz: 40 ms dolmadıysa doğrudan çizgi izlemeye geçer.',
        '`d > 0`: gerçek sonarda yankı gelmezse pulseIn 0 döndürür; bu denetim olmasa “0 cm’de engel” sanılıp boş pistte dolaşma başlardı.',
        '`return`: dolaşma bitince döngü baştan başlar.',
      ],
      answer: 'millis() ile 40 ms aralıklı ölçüm; d > 0 yankısız (0) okumayı engel sanmamak için.',
    }),
  ],
};

// ==================================================================== 20.9 Koridor
const C9_MID = 46 / 2 - 6;
const C9_E = (C9_MID - 3) - (C9_MID + 3);
const C9_P = 2.5 * 6;
const C9_DER = (6 - 9) / 25;
const C9_D = 150 * C9_DER;
const C9_U = C9_P + C9_D;
const C9_UBIG = 2.5 * -40;
const C9_UCL = Math.max(-80, Math.min(80, C9_UBIG));
const C9_SAGRAW = 200 - C9_UCL;
const C9_WRAP = C9_SAGRAW & 255;
const C9_LATV = 50 * Math.sin(rad(8));
const C9_DE = (2 * C9_LATV) / 1000;
const C9_DTERM = 150 * C9_DE;

const L_KORIDOR = {
  id: 'l20-koridor',
  intro: [
    { h: 'Hata = sağ − sol' },
    { p: 'Robotun iki yanında birer sonar var. Koridorun ortasındayken iki ölçüm **eşittir**; sağ duvara yaklaşınca sağ ölçüm azalır, sol artar. Hatayı **e = sağ − sol** diye tanımlarsak hedef her zaman 0’dır: koridor genişliğini bilmek gerekmez, koridor daralsa da genişlese de ortayı bulur. Ayrıca kayma d ise hata 2d olur: fark almak duyarlılığı ikiye katlar.' },
    { formula: 'u = KP·e + KD·de/dt &nbsp;&nbsp; sol = hız + u, sağ = hız − u', where: 'e = sağ − sol (cm), de/dt: hatanın değişim hızı (kodda cm/ms), u: düzeltme (±80 ile sınırlı)' },
    { h: 'P salındırır, D söndürür' },
    { p: 'Motor farkı robotun **konumunu** değil **yönünü** değiştirir; konum, yönün birikmesiyle değişir. Komut ile sonuç arasında iki basamak vardır. P yalnız konuma bakar: robot ortaya geldiğinde hâlâ açılıdır, ortayı geçer, salınır. **D** konumun değişim hızı üzerinden robotun duvara göre açısını görür: robot ortaya hızla yaklaşırken P’nin tersine çalışıp dönüşü erkenden toplar; duvara doğru giderken P ile aynı yönde çalışıp düzeltmeyi güçlendirir.' },
    { table: { head: ['Ayar', 'Davranış'], rows: [['KP = 5, KD = 0', 'hızlı ve büyük salınım, virajda çarpar'], ['KP = 1,5, KD = 0', 'yumuşak ama virajda dışa açılır'], ['KP = 2,5, KD = 150', 'ortada, ortalama sapma ~6 cm']] } },
    { p: 'Türev milisaniye başına hesaplanınca (10 cm / 100 ms = 0,1 cm/ms) küçük çıkar; bu yüzden KD sayıca KP’den çok büyüktür. Saniye başına hesaplasaydın KD 1000 kat küçük olurdu: **kazancın sayısal değeri birime bağlıdır**.' },
    { box: 'mistake', text: 'Düzeltmeyi sınırlamamak: u çok büyürse bir tekerlek geri döner, robot yerinde döner. `constrain(u, -80, 80)` robotu hep ileri götürür. Ayrıca gerçek Uno’da `analogWrite` 255’ten büyük değerin yalnız alt 8 bitini alır (280 → 24): `hiz + u` toplamını da sınırla.' },
    { recap: ['e = sağ − sol: referans gerekmez, hedef 0.', 'P çeker, D frenler; yalnız P salındırır.', 'KD’nin değeri türevin birimine bağlıdır.', 'Düzeltmeyi ve PWM’i sınırla; virajda yavaşla.'] },
  ],
  questions: [
    Q('kavram', 1, 'Koridor robotunda hatayı neden “sağ − sol” olarak tanımlarız? Tek sonarla “sağ duvara 20 cm” tutmaya göre avantajı nedir?', {
      solution: [
        'Ortadayken iki ölçüm eşittir, fark 0’dır: hedef koridor genişliğinden bağımsız olarak hep 0’dır.',
        'Koridor daralıp genişlese iki ölçüm birlikte değişir, fark etkilenmez; ortak hatalar (ör. iki sensörün aynı kayması) kendiliğinden düşer.',
        'Tek sensörle sabit referans (20 cm) gerekir; koridor genişliği değişince robot ortada kalmaz. Ayrıca fark, kaymanın iki katı olduğundan daha duyarlıdır.',
      ],
      answer: 'Hedef hep 0’dır, genişliği bilmek gerekmez; ortak değişimler düşer, duyarlılık iki katıdır.',
    }),
    Q('hesap', 1, 'Koridor **46 cm** geniş, yan sonarlar robot merkezinin **6 cm** sağında ve solunda. Robot tam ortadayken sonarlar ne ölçer? **3 cm** sağa kayınca hata kaç olur?', {
      given: ['genişlik = 46 cm', 'ofset = 6 cm'],
      solution: [`Ortada: 46/2 − 6 = ${f(C9_MID, 0)} cm (iki yan), e = 0.`, `3 cm sağda: sağ = ${f(C9_MID - 3, 0)}, sol = ${f(C9_MID + 3, 0)}.`, `e = ${f(C9_MID - 3, 0)} − ${f(C9_MID + 3, 0)} = ${f(C9_E, 0)} cm: kaymanın iki katı.`],
      answer: `${f(C9_MID, 0)} cm / ${f(C9_MID, 0)} cm; e = ${f(C9_E, 0)} cm`,
      verify: [[C9_MID, 17, 0], [C9_E, -6, 0]],
    }),
    Q('hesap', 2, 'KP = 2,5, KD = 150, hız 200. Sağ sonar **22 cm**, sol **16 cm**; 25 ms önceki hata **9 cm** idi. Motorlara ne gider? D terimi P’ye karşı mı, onunla mı çalışıyor?', {
      given: ['e = 22 − 16 = 6 cm', 'dt = 25 ms'],
      solution: [`P = 2,5 · 6 = ${f(C9_P, 0)}.`, `Türev: (6 − 9) / 25 = ${f(C9_DER, 2)} cm/ms; D = 150 · (${f(C9_DER, 2)}) = ${f(C9_D, 0)}.`, `u = ${f(C9_P, 0)} + (${f(C9_D, 0)}) = ${f(C9_U, 0)}.`, `sol = 200 + (${f(C9_U, 0)}) = ${f(200 + C9_U, 0)}, sağ = 200 − (${f(C9_U, 0)}) = ${f(200 - C9_U, 0)}.`, 'Robot ortaya hızla yaklaşıyor (hata küçülüyor): D, P’nin tersine çalışıp dönüşü erkenden toplar.'],
      answer: `sol ${f(200 + C9_U, 0)}, sağ ${f(200 - C9_U, 0)}; D, P’ye karşı çalışıyor.`,
      verify: [[C9_U, -3, 0.001]],
    }),
    Q('hesap', 2, 'KP = 2,5, KD = 0, hız 200, robot sağ duvarın dibinde: e = **−40 cm**. u kaç çıkar, ±80 sınırıyla ne olur? `motorlar(hiz + u, hiz − u)` sağ motora kaç yazar; gerçek Uno bu değeri sınırlamadan `analogWrite`’a verirse motor hangi PWM’i alır?', {
      given: ['sınır: −80 … +80', 'Uno: analogWrite değerin alt 8 bitini alır'],
      solution: [`u = 2,5 · (−40) = ${f(C9_UBIG, 0)} → sınırla ${f(C9_UCL, 0)}.`, `sol = 200 + (${f(C9_UCL, 0)}) = ${f(200 + C9_UCL, 0)}, sağ = 200 − (${f(C9_UCL, 0)}) = ${f(C9_SAGRAW, 0)}.`, `Alt 8 bit: ${f(C9_SAGRAW, 0)} − 256 = ${C9_WRAP}: sağ motor neredeyse durur, robot ters yöne (duvara) döner!`, 'Çözüm: `constrain(hiz - u, -255, 255)`.'],
      answer: `u = ${f(C9_UCL, 0)}; sağ ${f(C9_SAGRAW, 0)} → gerçek Uno’da ${C9_WRAP} PWM`,
      verify: [[C9_WRAP, 24, 0]],
    }),
    Q('hesap', 2, 'Kodda türev milisaniye başına hesaplanıyor ve KD = 150 iyi çalışıyor. Türevi saniye başına hesaplamaya geçersen aynı davranış için KD kaç olmalı?', {
      solution: ['de/dt (cm/s) = 1000 · de/dt (cm/ms).', 'D terimi aynı kalmalı: KD_s · 1000 · x = 150 · x.', `KD_s = 150 / 1000 = ${f(150 / 1000, 2)}.`],
      answer: `${f(0.15, 2)}`,
      verify: [[150 / 1000, 0.15, 0.001]],
    }),
    Q('hesap', 3, 'Robot 50 cm/s hızla, sağ duvara doğru **8°** açıyla gidiyor. Hata (sağ − sol) saniyede kaç cm değişir? Türev cm/ms ile alınırken KD = 150 ile D terimi kaç PWM olur?', {
      given: ['v = 50 cm/s', 'açı = 8°', 'KD = 150 (cm/ms başına)'],
      hint: 'Yanal hız v·sin α; sağ ölçüm azalır, sol artar: fark iki kat hızla değişir.',
      solution: [`Yanal hız: 50 · sin 8° ≈ ${f(C9_LATV, 2)} cm/s.`, `Hata değişimi: −2 · ${f(C9_LATV, 2)} ≈ ${f(-2 * C9_LATV, 2)} cm/s = ${f(-C9_DE, 4)} cm/ms.`, `D = 150 · (${f(-C9_DE, 4)}) ≈ ${f(-C9_DTERM, 1)} PWM.`, 'Robot henüz ortadayken bile D, duvara açılmayı görüp düzeltmeye başlar.'],
      answer: `≈ ${f(2 * C9_LATV, 1)} cm/s; D ≈ ${f(-C9_DTERM, 1)} PWM`,
      verify: [[C9_DTERM, 2.088, 0.01]],
    }),
    Q('yorum', 2, 'Yalnız P ile (KD = 0) robot koridorda giderek büyüyen salınımlar yapıyor ve virajda duvara çarpıyor. Bunun nedenini “iki basamak gecikme” fikriyle açıkla.', {
      solution: [
        'Motor farkı önce robotun yönünü değiştirir, yön de zamanla konumu değiştirir: komut ile konum arasında iki birikim (iki basamak) vardır.',
        'P yalnız konuma bakar; robot ortaya vardığında hata sıfırdır ama robot hâlâ açılıdır, ortayı geçer. Düzeltme ancak hata işaret değiştirince başlar; geç kalır.',
        'Büyük KP her seferinde daha sert döndürür, taşma büyür; virajda dış duvar yaklaşır ve çarpar. D terimi açıyı (hatanın değişim hızını) görerek sönüm ekler.',
      ],
      answer: 'P yönü bilmez; ortaya açılı varır ve taşar. D açıyı görüp sönüm ekler.',
    }),
    Q('yorum', 2, 'Sağ sonar arızalandı ve hep **60 cm** okuyor. Robotun davranışını tahmin et ve fark tabanlı hatanın bu açıdan zayıflığını yorumla.', {
      solution: [
        'Koridorda sol ölçüm ~20 cm civarındayken e = 60 − sol hep büyük ve artıdır.',
        'u > 0: sol hızlanır, sağ yavaşlar; robot sürekli sağa döner ve sağ duvara çarpar.',
        'Zayıflık: fark tabanlı hata iki sensörün de sağlam olmasına bağlıdır; tek sensör bozulunca hata anlamsızlaşır. Önlem: okumaları makul aralıkta mı diye denetle (ör. koridor genişliğinden büyük okuma), arızada yavaşla/dur.',
      ],
      answer: 'Hata hep artı: robot sağa döner ve sağ duvara çarpar; fark iki sağlam sensör ister.',
    }),
    Q('tasarim', 3, 'Robot düz kısımda ortada gidiyor ama virajlarda dış duvara çok yaklaşıyor. Hız, düzeltme sınırı ve ön sonar kullanarak bir iyileştirme tasarla ve gerekçelendir.', {
      solution: [
        'Virajı ön sonarla sez: ön ölçüm küçükse (ör. < 30 cm) önde duvar var, yani viraj geliyor.',
        'Hızı kademeli düşür (ör. `hiz = constrain(120 + 2 * on, 120, 200)`): yavaş robot aynı düzeltmeyle daha keskin döner ve dönüşe zaman kalır.',
        'Düzeltme sınırını virajda biraz artır (ör. ±80 → ±100) ama bir tekerleğin geri dönmesine izin verme; düzde düşük sınır salınımı azaltır.',
        'KD’yi koru ya da hafif artır: hız düşünce hata yavaş değişir, D etkisi azalır.',
        'Değerlendirme: viraj algısı, hız–dönüş ilişkisi, doyma ve sınırların gerekçesi.',
      ],
      answer: 'Ön sonarla virajı sez, hızı düşür, sınırı ayarla; KD ile sönümü koru.',
    }),
    Q('kod', 2, 'Gerçek `dt` ile (millis) çalışan, sınırlı PD koridor kodunu yaz. Doğru işaretle kurduğunu nasıl denetlersin?', {
      given: ['sag, sol: yan sonar ölçümleri (cm)', 'KP = 2.5, KD = 150 (cm/ms başına)'],
      solution: [
        'Kod: `unsigned long simdi = millis(); float dt = simdi - onceki; onceki = simdi; if (dt < 1) dt = 1; float hata = sag - sol; float turev = (hata - oncekiHata) / dt; oncekiHata = hata; int u = constrain(KP * hata + KD * turev, -80, 80); motorlar(constrain(HIZ + u, -255, 255), constrain(HIZ - u, -255, 255));`',
        '`dt` ölçülerek türev gerçek zamana bölünür; döngü süresi değişse de D terimi tutarlı kalır.',
        'İşaret denetimi: robotu elle sağ duvara yaklaştır (e < 0). u < 0 olmalı, sol yavaşlamalı, robot sola (ortaya) dönmeli. Tersse işaret yanlıştır.',
      ],
      answer: 'dt’yi millis ile ölç, türevi dt’ye böl, u’yu ve PWM’leri sınırla; elle duvara yaklaştırarak işareti denetle.',
    }),
    Q('kavram', 2, 'Hata −8’den −5’e değişiyor (robot ortaya yaklaşıyor). P ve D terimlerinin işaretleri nedir, D ne işe yarıyor?', {
      solution: [
        'P = KP · e: e hâlâ eksi olduğundan P eksidir, “sola dön” der.',
        'Δe = −5 − (−8) = +3 > 0: D = KD · Δe/dt artıdır, P’nin tersine.',
        'D dönüşü robot ortaya varmadan toplar; robot ortayı aşmadan düzelir (sönüm).',
      ],
      answer: 'P eksi (sola dön), D artı (dönüşü topla); D ortayı aşmayı önler.',
    }),
  ],
};

// ==================================================================== 20.10 Konvoy
const V10_A = 5 * (38 - 30);
const V10_E = 90 / 6;
const V10_INT = 120 / 3;
const V10_T = V10_INT / 8;
const V10_P = 5 * (42 - 30);
const V10_DER = (42 - 45) / 0.04;
const V10_D = 2 * V10_DER;
const V10_OUT = V10_P + V10_D;
const V10_Q = 1 / 0.04;
const V10_GAP = 15 + 0.5 * 24;

const L_KONVOY = {
  id: 'l20-konvoy',
  intro: [
    { h: 'Adaptif hız sabitleyici' },
    { p: 'Arabalardaki **adaptif hız sabitleyici** öndeki aracı izler ve aralığı korumak için gazı ayarlar. Robotta direksiyonu çizgi sensörleri, **hızı** ise öndeki HC-SR04 ile çalışan bir PID döngüsü yönetir. Aralık açılınca (e > 0) hızlanır, kapanınca yavaşlar. Liderin hızı bu döngü için dışarıdan gelen bir bozucudur.' },
    { formula: 'e = aralık − 30 cm &nbsp;&nbsp; hız = KP·e + KI·∫e·dt + KD·de/dt', where: '∫e·dt: hatanın zamanla toplamı (cm·s), de/dt: aralığın değişim hızı (cm/s) = lider hızı − robot hızı' },
    { h: 'Her terim bir derde çare' },
    { p: '**P tek başına geride kalır**: lidere eşlik etmek için motorlara sıfırdan büyük bir PWM gerekir; yalnız P ile PWM = KP·e olduğundan e = PWM / KP olmak zorundadır (**kalıcı hata**). KP’yi büyütmek hatayı küçültür ama sıfırlamaz ve frende salınım getirir. **I** hatayı toplayıp gereken gazı “öğrenir”: e = 0’da bile hızı korur; ama lider durunca biriken integral robotu ileri iter (**sarma, windup**), bu yüzden integral sınırlanır ve çok yakınken sıfırlanır. **D** yaklaşma hızına bakar: lider fren yapınca aralık hedefe inmeden gazı keser.' },
    { table: { head: ['Ayar', 'Sonuç'], rows: [['KP = 5, KI = 0, KD = 0', 'hep geride kalır, frende çarpar'], ['KP = 5, KI = 3, KD = 0', 'aralık 30 cm’ye oturur, frende sıkışır'], ['KP = 5, KI = 3, KD = 2', 'küçük hata, çarpma yok']] } },
    { p: 'Kodda ölçüm 80 cm’de kesilir (lider kaybolunca hata sonsuza gitmesin), çıkış 0–230 arasında tutulur (robot geri gitmez) ve hız döngüsü `millis()` ile 40 ms’de bir (25 Hz) çalışır; direksiyon her turda çalışır. Takip mesafesi **zaman aralığı** olarak da tanımlanabilir: hedef = 15 cm + 0,5 s × hız.' },
    { box: 'mistake', text: 'Hız döngüsünü her turda çalıştırmak: dt çok küçük olur, sonarın 1 cm’lik basamakları dev türevlere dönüşür ve D terimi gürültüyü büyütür. İntegrali sınırlamamak da lider durduğunda robotu lidere dayatır.' },
    { recap: ['Takip = aralık hatasına göre hız ayarlayan PID.', 'Yalnız P: e = PWM / KP kalıcı hata.', 'I gereken gazı biriktirir; sınırla.', 'D = yaklaşma hızı: frende erken tepki.'] },
  ],
  questions: [
    Q('kavram', 1, 'Konvoy robotunda yalnız P kullanılınca robot neden lider sabit hızda giderken hedef aralığın (30 cm) hep gerisinde kalır?', {
      solution: [
        'Lidere eşlik etmek için robotun da hareket etmesi, yani motorlara sıfırdan büyük bir PWM verilmesi gerekir.',
        'Yalnız P’de çıkış hatayla orantılıdır: PWM = KP·e. Hata sıfır olsaydı PWM da sıfır olur, robot dururdu.',
        'Denge ancak e = PWM / KP > 0 iken kurulur: robot hedefin bu kadar gerisinde kalır. Buna kalıcı hata denir; I terimi bunu siler.',
      ],
      answer: 'Hareket için PWM > 0 gerekir; P’de bu ancak e ≠ 0 iken çıkar: kalıcı hata.',
    }),
    Q('hesap', 1, 'KP = 5, KI = KD = 0, hedef 30 cm. Sonar **38 cm** ölçüyor. Hız döngüsü kaç PWM verir?', {
      solution: ['e = 38 − 30 = 8 cm.', `hız = 5 · 8 = ${V10_A} PWM.`, 'PWM 25’in altında olsaydı kod motorları tamamen kapatırdı (ölü bölge).'],
      answer: `${V10_A} PWM`,
      verify: [[V10_A, 40, 0]],
    }),
    Q('hesap', 1, 'Lidere eşlik etmek için **90 PWM** gerekiyor. Yalnız P (KP = 6) ile robot liderin kaç cm gerisinde dengeye gelir?', {
      given: ['hedef = 30 cm', 'gereken PWM = 90', 'KP = 6'],
      solution: [`Dengede KP · e = 90 → e = 90 / 6 = ${f(V10_E, 0)} cm.`, `Aralık = 30 + ${f(V10_E, 0)} = ${f(30 + V10_E, 0)} cm.`],
      answer: `${f(30 + V10_E, 0)} cm`,
      verify: [[30 + V10_E, 45, 0.001]],
    }),
    Q('hesap', 2, 'KI = 3. Hata sıfırken gereken **120 PWM**’i tek başına I terimi verecek. İntegral kaç olmalı? Ortalama hata 8 cm ise kaç saniyede dolar? Kodun integral üst sınırı 60 bunu engeller mi?', {
      given: ['I = KI · integral', 'integral += e · dt'],
      solution: [`integral = 120 / 3 = ${f(V10_INT, 0)} cm·s.`, `Süre: ${f(V10_INT, 0)} / 8 = ${f(V10_T, 0)} s.`, `${f(V10_INT, 0)} < 60: engellemez. Sınırla I en çok 3 · 60 = 180 PWM verir.`],
      answer: `${f(V10_INT, 0)} cm·s; ≈ ${f(V10_T, 0)} s; sınır yeter.`,
      verify: [[V10_INT, 40, 0.001], [V10_T, 5, 0.001]],
    }),
    Q('hesap', 2, 'Lider frenledi: aralık önceki ölçümde **45 cm**, şimdi **42 cm**; ölçümler arası 40 ms. KP = 5, KD = 2, integrali sıfır say. P ve D ne der, çıkış ne olur (alt sınır 0)?', {
      given: ['e = 42 − 30 = 12 cm', 'dt = 0,04 s'],
      solution: [`P = 5 · 12 = ${V10_P} (hızlan).`, `Türev: (42 − 45) / 0,04 = ${f(V10_DER, 0)} cm/s; D = 2 · (${f(V10_DER, 0)}) = ${f(V10_D, 0)} (yavaşla).`, `Toplam: ${V10_P} + (${f(V10_D, 0)}) = ${f(V10_OUT, 0)} → 0’a kırpılır.`, 'Aralık hâlâ hedefin 12 cm üstündeyken robot gazı keser; yalnız P olsaydı hızlanmaya devam ederdi.'],
      answer: `Çıkış ${f(V10_OUT, 0)} → 0 PWM`,
      verify: [[V10_OUT, -90, 0.001]],
    }),
    Q('hesap', 3, 'Sonar tam santimetreye yuvarlanıyor ve hız döngüsü 40 ms’de bir çalışıyor. Aralıkta tek bir 1 cm’lik basamak türevi kaç cm/s gösterir? KD = 2 ve KD = 4 ile bu basamak çıkışı kaç PWM sıçratır? Bu neden sorundur?', {
      given: ['Δaralık = 1 cm', 'dt = 0,04 s'],
      solution: [`Türev: 1 / 0,04 = ${f(V10_Q, 0)} cm/s.`, `KD = 2: ${f(2 * V10_Q, 0)} PWM; KD = 4: ${f(4 * V10_Q, 0)} PWM.`, 'Gerçek yaklaşma hızı küçükken bile ölçüm basamakları büyük ve ani komutlar üretir: hız titrer. Çare: KD’yi ölçülü tutmak ya da türevi birkaç ölçümün ortalamasından almak.'],
      answer: `${f(V10_Q, 0)} cm/s; ${f(2 * V10_Q, 0)} / ${f(4 * V10_Q, 0)} PWM sıçrama`,
      verify: [[V10_Q, 25, 0.001]],
    }),
    Q('hesap', 2, 'Hedef aralığı zaman aralığıyla tanımlıyorsun: hedef = 15 cm + 0,5 s × hız. Robot **24 cm/s** giderken hedef aralık kaç cm? Robot dururken?', {
      solution: [`24 cm/s: 15 + 0,5 · 24 = ${f(V10_GAP, 0)} cm.`, 'Dururken: 15 + 0 = 15 cm.', 'Hızlıyken fren mesafesi uzadığı için aralık da uzar; gerçek araçlardaki ACC böyle çalışır.'],
      answer: `${f(V10_GAP, 0)} cm; dururken 15 cm`,
      verify: [[V10_GAP, 27, 0.001]],
    }),
    Q('yorum', 2, 'İntegral sınırı olmayan kodda lider 20 saniye durdu; lider kalkınca robot fırlayıp ona çarptı. Bu gözlemi açıkla ve iki önlem öner.', {
      solution: [
        'Lider dururken robot hedefe tam oturamadıysa (ör. ölü bölge yüzünden 2–3 cm geride kaldıysa) küçük ama sürekli bir hata integrale 20 s boyunca eklenir; integral büyür (sarma).',
        'Lider kalkınca P ve D’ye ek olarak bu dev integral de gaz verir: robot fazla hızlanır ve çarpar.',
        'Önlem 1: integrali sınırla (`constrain(integral, -30, 60)`). Önlem 2: çok yakınken (d < 12 cm) ya da çıkış doyumdayken integrali biriktirme/sıfırla.',
      ],
      answer: 'İntegral sardı; lider kalkınca fazla gaz verdi. Integrali sınırla, yakınken sıfırla.',
    }),
    Q('yorum', 2, 'D terimi liderin hızını mı, robotun hızını mı ölçer? Lider ve robot aynı hızdayken D ne verir? Açıkla.', {
      solution: [
        'Aralık = lider konumu − robot konumu; değişim hızı = lider hızı − robot hızı.',
        'D bu farka tepki verir: ikisini de tek tek değil, farklarını ölçer.',
        'Hızlar eşitken aralık değişmez, D sıfırdır. Lider fren yapınca fark eksi olur ve D hemen yavaşlatır.',
      ],
      answer: 'İkisinin farkını (yaklaşma hızı); hızlar eşitken D = 0.',
    }),
    Q('tasarim', 3, 'Konvoy robotu için hız denetleyicisini tasarla: hedefin tanımı, PID terimleri, sınırlar, ölçüm sıklığı ve güvenlik kuralları. Her seçimi gerekçelendir.', {
      solution: [
        'Hedef: zaman aralığı (15 cm + 0,5 s × hız): hızlıyken fren mesafesine göre daha uzun aralık.',
        'P: aralık hatasına anında tepki. I: lider hızı için gereken gazı biriktirip kalıcı hatayı siler; integral −30…60 ile sınırlı, çok yakınken sıfırlanır (sarma). D: yaklaşma hızı; frende erken tepki, ama ölçüm basamakları yüzünden ölçülü.',
        'Sınırlar: ölçüm 80 cm’de kesilir; çıkış 0…230 (geri gitme yok); 25 PWM altı motor kapalı (ölü bölge).',
        'Sıklık: hız döngüsü 40 ms’de bir (25 Hz), direksiyon her turda.',
        'Güvenlik: d < 12 cm → hemen dur. Değerlendirme: her terimin derdi, sınırların nedeni, sabit örnekleme.',
      ],
      answer: 'Zaman aralıklı hedef + sınırlı PID (I sarma korumalı, D ölçülü), 25 Hz döngü, yakında acil dur.',
    }),
    Q('kod', 2, '40 ms’de bir çalışan, integrali ve çıkışı sınırlı konvoy hız döngüsünü yaz. Çok yakınken ne yapılmalı?', {
      given: ['d: sonar (cm)', 'HEDEF = 30, KP = 5, KI = 3, KD = 2'],
      solution: [
        'Kod: `if (millis() - son >= 40) { float dt = (millis() - son) / 1000.0; son = millis(); float hata = min(d, 80L) - HEDEF; integral = constrain(integral + hata * dt, -30, 60); float turev = (hata - oncekiHata) / dt; oncekiHata = hata; hiz = constrain(KP * hata + KI * integral + KD * turev, 0, 230); if (d < 12) { hiz = 0; integral = min(integral, 0.0); } if (hiz < 25) hiz = 0; }`',
        'dt saniye cinsinden: türev cm/s, integral cm·s olur.',
        'Ölçüm 80 cm’de kesilir: lider görünmeyince hata sınırsız büyümez.',
        'Çok yakınken hız 0 ve integral artı ise sıfırlanır: sarma lidere dayatmasın.',
      ],
      answer: 'millis ile 40 ms; integral −30…60, çıkış 0…230; d < 12’de dur ve integrali boşalt.',
    }),
  ],
};

// ==================================================================== 20.11 Odometri
const O11_N100 = 100 / STEPC;
const O11_D = (10 + 8) / 2;
const O11_DTH = (10 - 8) / B;
// iki adımlı güncelleme
const O11_D1 = 30 * STEPC;
const O11_L2 = 20 * STEPC;
const O11_R2 = 10 * STEPC;
const O11_DD2 = (O11_L2 + O11_R2) / 2;
const O11_TH2 = (O11_L2 - O11_R2) / B;
const O11_X = O11_D1 + O11_DD2 * Math.cos(O11_TH2 / 2);
const O11_Y = O11_DD2 * Math.sin(O11_TH2 / 2);
// bağımsız: tam yay (yarıçap R = d/Δθ)
const O11_RAD = O11_DD2 / O11_TH2;
const O11_XEX = O11_D1 + O11_RAD * Math.sin(O11_TH2);
const O11_YEX = O11_RAD * (1 - Math.cos(O11_TH2));
const O11_ANG = deg(Math.atan2(40, -30));
const O11_DIST = Math.hypot(-30, 40);
const O11_ERR1 = deg(STEPC / B);
const O11_ERR4 = 4 * O11_ERR1;
const O11_LAT = 150 * Math.sin(rad(O11_ERR4));
const O11_ACI = (90 * 14) / 13;

const L_ODOMETRI = {
  id: 'l20-odometri',
  intro: [
    { h: 'Darbeden santimetreye' },
    { p: 'Enkoder diski 20 delikli: kesme **RISING** ile kurulursa turda 20, **CHANGE** ile (yükselen + düşen kenar) turda **40** sayılır. Ø 6,6 cm tekerleğin çevresi ≈ 20,73 cm; CHANGE ile her sayım **≈ 0,52 cm** yoldur. Koddaki adım sabiti sayma biçimiyle tutarlı olmalıdır: RISING sayıp 40’a bölersen robot her yolu iki kat gider.' },
    { h: 'İki tekerlekten konum: ölü hesap' },
    { formula: 'd = (dL + dR) / 2 &nbsp;&nbsp; Δθ = (dL − dR) / B &nbsp;&nbsp; x += d·cos θ, y += d·sin θ', where: 'dL, dR: kısa bir anda sol ve sağ tekerleğin yolu, B: tekerlek açıklığı (13 cm), θ: robotun yönü (sağa dönüş +, bu yüzden y ekseni başlangıçtaki sağ yana bakar)' },
    { p: 'Neden? Yay çizen robotta dış tekerlek iç tekerlekten B kadar büyük yarıçaplı çember üzerindedir; aynı açıda yay farkı B·Δθ olur. Bu güncellemeyi her turda yapmak **odometri** (ölü hesap) dır. Yön olarak yay ortasındaki açıyı (θ + Δθ/2) kullanmak virajlarda hatayı azaltır. Noktaya gitmek için önce a = atan2(Δy, Δx) açısına dönülür, sonra uzaklık kadar ilerlenir.' },
    { table: { head: ['Büyüklük', 'Formül', 'Örnek'], rows: [['adım', 'çevre / kenar sayısı', '20,73 / 40 ≈ 0,52 cm'], ['yol', '(dL + dR) / 2', 'dL = 10, dR = 8 → 9 cm'], ['yön değişimi', '(dL − dR) / B', '2 / 13 ≈ 0,154 rad ≈ 8,8°']] } },
    { h: 'Hata neden birikir?' },
    { p: 'Odometri bir toplamadır: her adımın hatası bir sonrakine eklenir ve hiçbir şey onu geri almaz. Yol hatası kendi kadar kalır; **yön hatası** ise gidilen yolla çarpılarak yana kaymaya dönüşür (yanal hata ≈ yol × sin(açı hatası)). Tekerlek kayması, çap farkı ve açıklık hatası da eklenir. Bu yüzden odometri jiroskop, çizgi, duvar ya da kamera gibi **dış referansla** düzeltilir.' },
    { box: 'mistake', text: 'Enkoder yönü bilmez: geri giderken de sayaç artar. Yönü son motor komutunun işaretinden al ve dönüşten hemen sonra ters yöne geçmeden önce dur. Kesme biçimi (RISING/CHANGE) ile adım sabitini karıştırmak da en sık hatadır.' },
    { recap: ['Adım = çevre / kenar sayısı; sayma biçimiyle tutarlı.', 'd = (dL + dR)/2, Δθ = (dL − dR)/B.', 'x += d·cos θ, y += d·sin θ (yay ortası açısıyla).', 'Yön hatası yolla büyür; dış referansla düzelt.'] },
  ],
  questions: [
    Q('kavram', 1, 'Odometri (ölü hesap) nedir? Neden kapalı bir odada dakikalarca tek başına güvenilir değildir?', {
      solution: [
        'Odometri, tekerleklerin aldığı yoldan konumu ve yönü küçük adımlarla toplayarak hesaplamaktır: “şu kadar, şu yöne gittim”.',
        'Her adımın küçük hatası (yuvarlama, tekerlek kayması, çap farkı) toplama eklenir; hiçbir dış ölçüm onu geri almaz.',
        'Özellikle yön hatası, gidilen yolla çarpılarak yana kaymaya dönüşür; hata zamanla sınırsız büyür. Dış referans (jiroskop, çizgi, duvar, kamera) olmadan düzeltilemez.',
      ],
      answer: 'Tekerlek yolundan konum toplama; hatalar birikir ve dış referans olmadan düzelmez.',
    }),
    Q('hesap', 1, 'CHANGE ile sayılan 20 delikli disk, Ø 6,6 cm tekerlek. Bir sayım kaç cm? **100 cm** için her enkoder kaç sayım yapar?', {
      given: ['çevre ≈ 20,73 cm', 'CHANGE: turda 40'],
      solution: [`Adım: 20,73 / 40 ≈ ${f(STEPC, 3)} cm.`, `100 / ${f(STEPC, 3)} ≈ ${f(O11_N100, 1)} sayım.`],
      answer: `≈ ${f(STEPC, 2)} cm; ≈ ${f(O11_N100, 0)} sayım`,
      verify: [[O11_N100, 192.9, 0.01]],
    }),
    Q('hesap', 1, 'Kısa bir anda sol tekerlek **10 cm**, sağ tekerlek **8 cm** gitti (B = 13 cm). Gövde merkezi kaç cm ilerledi, robot hangi yöne kaç derece döndü?', {
      solution: [`d = (10 + 8) / 2 = ${f(O11_D, 0)} cm.`, `Δθ = (10 − 8) / 13 ≈ ${f(O11_DTH, 3)} rad ≈ ${f(deg(O11_DTH), 1)}°.`, 'Sol daha çok gittiği için robot sağa döndü (Δθ > 0).'],
      answer: `${f(O11_D, 0)} cm; sağa ≈ ${f(deg(O11_DTH), 1)}°`,
      verify: [[deg(O11_DTH), 8.815, 0.01]],
    }),
    Q('hesap', 2, 'Robot (0, 0)’da, θ = 0. İlk güncellemede iki enkoder de **30** sayım, ikincide sol **20**, sağ **10** sayım yaptı (CHANGE, B = 13 cm). Yay ortası yön kuralıyla son konum ve yön nedir?', {
      given: [`adım ≈ ${f(STEPC, 4)} cm`, 'B = 13 cm'],
      solution: [
        `1. adım: dL = dR = 30 · ${f(STEPC, 4)} ≈ ${f(O11_D1, 2)} cm, Δθ = 0 → x = ${f(O11_D1, 2)}, y = 0.`,
        `2. adım: dL ≈ ${f(O11_L2, 2)}, dR ≈ ${f(O11_R2, 2)} → d ≈ ${f(O11_DD2, 2)} cm, Δθ ≈ ${f(O11_TH2, 3)} rad ≈ ${f(deg(O11_TH2), 1)}°.`,
        `Yay ortası yön: ${f(deg(O11_TH2) / 2, 1)}°. x += ${f(O11_DD2, 2)} · cos → x ≈ ${f(O11_X, 2)} cm; y += ${f(O11_DD2, 2)} · sin → y ≈ ${f(O11_Y, 2)} cm.`,
        `Sağlama (tam yay, yarıçap d/Δθ ≈ ${f(O11_RAD, 1)} cm): x ≈ ${f(O11_XEX, 2)}, y ≈ ${f(O11_YEX, 2)}: yaklaşım çok iyi.`,
      ],
      answer: `≈ (${f(O11_X, 1)}; ${f(O11_Y, 1)}) cm, θ ≈ ${f(deg(O11_TH2), 1)}°`,
      verify: [[O11_X, O11_XEX, 0.01], [O11_Y, O11_YEX, 0.01]],
    }),
    Q('hesap', 2, 'Robot (0, 0)’da, yönü 0°. Hedef (x, y) = (−30, 40) cm. Önce kaç derece dönmeli (sağa +), sonra kaç cm gitmeli? Düz gidişte her enkoder kaç sayım yapar (CHANGE)?', {
      given: ['a = atan2(Δy, Δx)', 'uzaklık = √(Δx² + Δy²)'],
      solution: [`a = atan2(40, −30) ≈ ${f(O11_ANG, 1)}°.`, `Uzaklık = √(30² + 40²) = ${f(O11_DIST, 0)} cm.`, `Sayım: ${f(O11_DIST, 0)} / ${f(STEPC, 3)} ≈ ${f(O11_DIST / STEPC, 0)}.`, 'Hedef arkada ve sağ yanda: robot sağa geniş bir dönüş yapar.'],
      answer: `≈ ${f(O11_ANG, 1)}° dön, ${f(O11_DIST, 0)} cm git (≈ ${f(O11_DIST / STEPC, 0)} sayım)`,
      verify: [[O11_ANG, 126.87, 0.001], [O11_DIST, 50, 0.001]],
    }),
    Q('hesap', 2, 'Kod adımı ADIM = çevre / 40 (CHANGE’e göre) alıyor ama kesmeler RISING ile kurulmuş. Robota **60 cm** gitmesini söylersen gerçekte kaç cm gider? Neden?', {
      solution: ['RISING turda 20 sayar; her sayım gerçekte ≈ 1,04 cm yoldur.', 'Kod her sayımı ≈ 0,52 cm sanır: hesapta 60 cm’ye varmak için 60 / 0,52 ≈ 116 sayım bekler.', `116 sayım × 1,04 cm ≈ ${f(2 * 60, 0)} cm: robot iki kat yol gider.`],
      answer: '≈ 120 cm (iki katı)',
      verify: [[(60 / STEPC) * STEP, 120, 0.001]],
    }),
    Q('hesap', 3, 'Her yerinde dönüşte en kötü durumda **bir sayımlık** yön hatası kalıyor (CHANGE, B = 13 cm) ve hatalar aynı yöne birikiyor. 4 dönüş sonra toplam yön hatası kaç derece? Ardından 150 cm düz giden robot hedefi ne kadar ıskalar?', {
      given: [`bir sayım ≈ ${f(STEPC, 3)} cm`, 'B = 13 cm'],
      hint: 'Bir sayımın yol farkı tek tekerlekte: Δθ ≈ adım / B.',
      solution: [`Bir sayım: ${f(STEPC, 3)} / 13 rad ≈ ${f(O11_ERR1, 2)}°.`, `4 dönüş: ≈ ${f(O11_ERR4, 2)}°.`, `Yanal hata: 150 · sin ${f(O11_ERR4, 2)}° ≈ ${f(O11_LAT, 1)} cm.`, 'RISING ile (adım 1,04 cm) bu hata iki kat olurdu.'],
      answer: `≈ ${f(O11_ERR4, 1)}°; ≈ ${f(O11_LAT, 0)} cm`,
      verify: [[O11_LAT, 23.82, 0.01]],
    }),
    Q('hesap', 3, 'Gerçek tekerlek açıklığı 13 cm, ama koda yanlışlıkla ACIKLIK = 14 cm yazıldı. Kod “90° döndüm” dediğinde (tekerlek yollarından hesaplayarak) robot gerçekte kaç derece dönmüştür?', {
      given: ['Δθ_kod = (dL − dR) / 14', 'Δθ_gerçek = (dL − dR) / 13'],
      solution: ['Aynı tekerlek yolu farkı için gerçek açı / kod açısı = 14 / 13.', `Gerçek: 90 · 14 / 13 ≈ ${f(O11_ACI, 1)}°.`, 'Robot köşeleri fazla döner; ACIKLIK büyük yazılırsa hesaplanan Δθ küçük çıkar.'],
      answer: `≈ ${f(O11_ACI, 1)}°`,
      verify: [[O11_ACI, 96.92, 0.01]],
    }),
    Q('yorum', 2, 'Bir güncellemede dL = dR, bir başkasında dL = −dR ölçüldü. Her durumda robot ne yapmıştır? Formüllerle yorumla.', {
      solution: [
        'dL = dR: Δθ = 0, d = dL: robot dümdüz gitmiştir.',
        'dL = −dR: d = 0, Δθ = 2·dL / B: gövde merkezi yerinde kalmış, robot yalnız dönmüştür (yerinde dönüş).',
        'Ara durumlar yay çizmektir; d ilerlemeyi, Δθ dönüşü ayrı ayrı verir.',
      ],
      answer: 'dL = dR: düz gidiş; dL = −dR: yerinde dönüş.',
    }),
    Q('kavram', 2, 'Odometride neden **yön hatası**, yol hatasından çok daha tehlikelidir?', {
      solution: [
        'Yol hatası (ör. %1 fazla ölçüm) kendi oranında kalır: 1 m’de 1 cm.',
        'Yön hatası ise sonraki her adımda yolla çarpılır: yanal kayma ≈ yol × sin(açı hatası). 3° hata 1 m’de ~5 cm, 3 m’de ~16 cm eder.',
        'Üstelik dönüşler çözünürlüğü kaba ölçülür (bir sayım ≈ 2,3°); bu yüzden yön, mümkünse jiroskop gibi ayrı bir sensörle ölçülür.',
      ],
      answer: 'Yön hatası gidilen yolla çarpılıp yana kaymaya dönüşür; yol hatası ise oranında kalır.',
    }),
    Q('tasarim', 3, 'Robotun A → B → C → başlangıç rotasını birkaç kez tekrarlaması gerekiyor ve odometri hatası her turda büyüyor. Hatayı sınırlamak için bir düzeltme yöntemi tasarla ve gerekçelendir.', {
      solution: [
        'Kaynakları küçült: CHANGE ile çözünürlüğü artır, tekerlek çapını ve etkin açıklığı ölçerek kalibre et, yavaş ve yumuşak dönüşle kaymayı azalt.',
        'Yönü dış sensörle ölç: jiroskop yönü gövdeden ölçer, kaymadan etkilenmez. Yolu enkoderden, yönü jiroskoptan al.',
        'Konumu dış referansla sıfırla: başlangıçta yere bir çizgi ya da köşe koy; robot her tur eve dönerken çizgiyi görünce x’i ya da y’yi bilinen değere eşitle (ya da duvara dayanıp yönü sıfırla).',
        'Gerekçe: odometri hatası birikir; dış referans olmadan sınırlanamaz. Değerlendirme: hata kaynaklarının sayılması, sensör füzyonu, periyodik sıfırlama.',
      ],
      answer: 'Kalibre et, yönü jiroskopla ölç, bilinen işaretlerde (çizgi/duvar) konumu sıfırla.',
    }),
    Q('kod', 2, 'Her turda iki enkoder farkından x, y, θ’yı yay ortası açısıyla güncelleyen kodu yaz. Yön (ileri/geri) bilgisini nereden alırsın?', {
      given: ['a, b: kesmelerle sayılan sol/sağ sayaçlar', 'ADIM = 20.73 / 40, ACIKLIK = 13'],
      solution: [
        'Kod: `noInterrupts(); long a = solSay, b = sagSay; interrupts(); float dL = (a - solEski) * ADIM * solYon; float dR = (b - sagEski) * ADIM * sagYon; solEski = a; sagEski = b; float d = (dL + dR) / 2; float orta = th + (dL - dR) / ACIKLIK / 2; x += d * cos(orta); y += d * sin(orta); th += (dL - dR) / ACIKLIK;`',
        'Sayaçlar kesmeler kapalıyken kopyalanır: okuma ortasında değişmesin.',
        'Enkoder yönü bilmez: `solYon`/`sagYon` son motor komutunun işaretinden (+1/−1) alınır; ters yöne geçmeden önce durulur.',
        'cos/sin radyan ister; θ radyan tutulur.',
      ],
      answer: 'd ve Δθ’yı hesapla, yay ortası açısıyla x, y’ye ekle; yönü motor komutunun işaretinden al.',
    }),
  ],
};

// ==================================================================== 20.12 Paralel park
const T15 = Math.tan(rad(15));
const P12_C25 = 25 * T15;
const P12_LEN = 151 - 120;
const P12_MID = (151 + 120) / 2;
const P12_MEAS45 = 45 - 2 * 30 * T15;
const P12_T10 = 30 * Math.tan(rad(10));
const P12_MEAS10 = 50 - 2 * P12_T10;
const P12_NEED = 40 - 2 * 30 * T15;
const P12_BEFF = (13 * 360) / 334;

const L_PARK = {
  id: 'l20-park',
  intro: [
    { h: 'Boşluğu yakalamak' },
    { p: 'Robot kaldırım boyunca giderken sağ yan sonar park etmiş araçların yanını **~19 cm**, boşlukta kaldırımı **~39 cm** görür. Ölçüm bir **eşiği** (30 cm) aşınca boşluk başlar, altına inince biter. Bu iki anın **odometri x** değerlerinin farkı boşluğun uzunluğudur; ortası (bas + bitis) / 2’dir. Sonar **ne zaman** sorusunu, enkoder **nerede** sorusunu yanıtlar.' },
    { h: 'Sonar konisi ölçümü kısaltır' },
    { p: 'HC-SR04 ince bir ışın değil, yaklaşık **±15°**’lik bir koni gönderir ve konideki **en yakın** cismi görür (el feneri gibi). Robot boşluğa girerken koni hâlâ arkadaki aracın köşesini, çıkarken öndeki aracın köşesini erken görür. Bu yüzden boşluk her uçta d·tan 15° kadar kısa ölçülür.' },
    { formula: 'ölçülen ≈ gerçek − 2 · d · tan 15°', where: 'd: sonardan araç köşelerine uzaklık (cm). tan 15° ≈ 0,268: 30 cm’de her uçta ≈ 8 cm, toplam ≈ 16 cm.' },
    { table: { head: ['Gerçek boşluk', 'Ölçülen (d = 30 cm)', 'Sığar mı?'], rows: [['30 cm', '~14 cm', 'hayır'], ['40 cm', '~24 cm', 'sınırda'], ['50 cm', '~34 cm', 'evet']] } },
    { p: 'İki uç **eşit** kısaldığı için ölçülen boşluğun **ortası** gerçek ortadır. Bu yüzden karar eşiği (GEREKEN) gerçek ölçüye değil, **sensörün gördüğü** değere göre konur.' },
    { h: 'Diferansiyel sürüşle park' },
    { steps: ['Kaldırım boyunca ilerle, boşlukları ölç; ilk uygun boşlukta dur.', 'Geri giderek boşluğun ortasına gel (odometri x).', 'Yerinde 90° sağa dön.', 'Ön sonar kaldırıma yaklaştığını söyleyene kadar ilerle.', 'Yerinde 90° sola dön: kaldırıma paralel dur.'] },
    { box: 'tip', text: 'Yerinde dönüşte tekerlekler biraz kayar; kod ölçülen 13 cm yerine **etkin açıklık** 14 cm kullanır. Bu değer dönüş testleriyle bulunur (kalibrasyon).' },
    { recap: ['Uzunluk = boşluk sonu − başı (odometri).', 'Koni: her uç d·tan 15° kısalır; eşiği ölçülene göre koy.', 'Ölçülen orta = gerçek orta.', 'Yerinde dönerek park; etkin açıklığı kalibre et.'] },
  ],
  questions: [
    Q('kavram', 1, 'HC-SR04 bir park boşluğunu neden gerçeğinden kısa ölçer? Kısalma neye bağlıdır?', {
      solution: [
        'Sonar ince bir ışın değil, ±15°’lik bir koni gönderir ve konideki en yakın cismi ölçer.',
        'Boşluğa girerken koninin arka kenarı hâlâ önceki aracın köşesini görür (boşluk geç başlar); çıkarken ön kenar sonraki aracın köşesini erken görür (boşluk erken biter).',
        'Her uçtaki kısalma d·tan 15°’dir: sonar araçlardan ne kadar uzaktan geçerse kısalma o kadar büyür; koni daraldıkça küçülür.',
      ],
      answer: 'Geniş koni köşeleri erken/geç görür; her uç d·tan(yarım açı) kadar kısalır.',
    }),
    Q('hesap', 1, 'Sonar konisi ±15°. Araç köşeleri **25 cm** uzaktayken boşluk her uçta kaç cm, toplam kaç cm kısa ölçülür?', {
      given: ['d = 25 cm', 'tan 15° ≈ 0,268'],
      solution: [`Her uç: 25 · tan 15° ≈ ${f(P12_C25, 2)} cm.`, `Toplam: 2 · ${f(P12_C25, 2)} ≈ ${f(2 * P12_C25, 1)} cm.`],
      answer: `≈ ${f(P12_C25, 1)} cm (toplam ≈ ${f(2 * P12_C25, 1)} cm)`,
      verify: [[P12_C25, 6.699, 0.01]],
    }),
    Q('hesap', 1, 'Yan sonar eşiği x = **120 cm**’de aşıyor, x = **151 cm**’de yeniden altına iniyor. Ölçülen boşluk kaç cm, ortası nerede? GEREKEN = 25 ise robot park eder mi?', {
      solution: [`Uzunluk: 151 − 120 = ${P12_LEN} cm.`, `Orta: (120 + 151) / 2 = ${f(P12_MID, 1)} cm.`, `${P12_LEN} ≥ 25: uygun, robot x = ${f(P12_MID, 1)}’e geri gelip park eder.`],
      answer: `${P12_LEN} cm, orta x = ${f(P12_MID, 1)} cm; evet`,
      verify: [[P12_MID, 135.5, 0]],
    }),
    Q('hesap', 2, 'Gerçek boşluk **45 cm**, köşeler 30 cm uzakta, koni ±15°. Ölçülen uzunluk yaklaşık kaç cm? Kodun GEREKEN = 25 eşiği bu boşluğu kabul eder mi?', {
      given: ['gerçek = 45 cm', 'd = 30 cm'],
      solution: [`Kısalma: 2 · 30 · tan 15° ≈ ${f(2 * 30 * T15, 1)} cm.`, `Ölçülen: 45 − ${f(2 * 30 * T15, 1)} ≈ ${f(P12_MEAS45, 1)} cm.`, `${f(P12_MEAS45, 1)} ≥ 25: kabul eder.`],
      answer: `≈ ${f(P12_MEAS45, 1)} cm; evet`,
      verify: [[P12_MEAS45, 28.92, 0.01]],
    }),
    Q('hesap', 2, 'Yan sensörü **±10°** konili bir modelle değiştirdin. Köşeler 30 cm uzakta, gerçek boşluk 50 cm. Ölçülen kaç cm olur? Eşiği değiştirmen gerekir mi?', {
      solution: [`Her uç: 30 · tan 10° ≈ ${f(P12_T10, 2)} cm.`, `Ölçülen: 50 − 2 · ${f(P12_T10, 2)} ≈ ${f(P12_MEAS10, 1)} cm (±15° ile ≈ ${f(50 - 2 * 30 * T15, 1)} cm).`, 'Evet: dar boşluklar da daha uzun ölçülür; eşiği yeni sensörün gördüğüne göre yeniden ayarlamak gerekir, yoksa robot dar boşluğa girmeye kalkabilir.'],
      answer: `≈ ${f(P12_MEAS10, 1)} cm; eşik yeniden ayarlanmalı`,
      verify: [[P12_MEAS10, 39.42, 0.01]],
    }),
    Q('hesap', 3, 'Robotun güvenle park edebilmesi için gerçek boşluk en az **40 cm** olmalı. Köşeler 30 cm uzakta, koni ±15°. GEREKEN eşiğini kaç cm seçmelisin? Pistteki iki boşluk 14,5 cm ve 33,7 cm ölçülüyorsa bu eşik hangisini seçer?', {
      solution: [`40 cm’lik boşluk: 40 − 2 · 30 · tan 15° ≈ ${f(P12_NEED, 1)} cm ölçülür.`, `GEREKEN ≈ ${f(P12_NEED, 0)} cm.`, `14,5 < ${f(P12_NEED, 0)}: dar boşluk elenir; 33,7 ≥ ${f(P12_NEED, 0)}: seçilir.`, 'Eşik gerçek ölçüye (40) göre konsaydı hiçbir boşluk yetmezdi.'],
      answer: `GEREKEN ≈ ${f(P12_NEED, 0)} cm; 33,7 cm’lik boşluk seçilir`,
      verify: [[P12_NEED, 23.92, 0.01]],
    }),
    Q('hesap', 3, 'Kalibrasyon: kod 13 cm açıklıkla yerinde **360°** dönmesi gereken sayımı uyguladı, ama robot (kayma yüzünden) yalnız **334°** döndü. Etkin açıklık kaç cm alınmalı?', {
      given: ['dönüş açısı ∝ tekerlek yolu / B_etkin'],
      solution: ['Tekerlek yolu π·13 iken gövde 334° döndü: kayma yolun bir kısmını yuttu.', `Etkin açıklık: B_etkin = 13 · 360 / 334 ≈ ${f(P12_BEFF, 2)} cm.`, 'Kodda bu değer kullanılınca 360° için daha çok sayım istenir ve robot tam döner.'],
      answer: `≈ ${f(P12_BEFF, 1)} cm`,
      verify: [[P12_BEFF, 14.01, 0.01]],
    }),
    Q('yorum', 2, 'Koni boşluğu kısa ölçtüğü hâlde robot ölçülen boşluğun ortasına park edince neden doğru yere gelir? Açıkla.', {
      solution: [
        'Koni boşluğun başını geç (arka köşe), sonunu erken (ön köşe) yakalar.',
        'Köşeler aynı uzaklıkta olduğundan iki uçtaki kısalma eşittir: d·tan 15°.',
        'Baş ileri, son geri aynı miktarda kayar; orta (bas + bitis)/2 değişmez. Bu yüzden ölçülen orta gerçek ortadır.',
      ],
      answer: 'İki uç eşit kısalır; orta nokta değişmez.',
    }),
    Q('yorum', 2, 'ESIK’i 30 yerine **45** cm yaptın ve robot hiçbir boşluk bulamadan pistin sonuna gitti. Seri monitörde boşluklarda 39 cm, araçların yanında 19 cm okunuyor. Neden?', {
      solution: [
        'Boşluk, ölçüm eşiği aşınca başlar. Boşlukta kaldırım ~39 cm’de ölçülüyor; 39 < 45 olduğundan eşik hiç aşılmaz.',
        'Robot için hiç boşluk başlamaz, uzunluk ölçülmez.',
        'Eşik, araç yanı (~19 cm) ile kaldırım (~39 cm) arasında olmalı; 30 cm iki değerden de uzak, iyi bir seçimdir.',
      ],
      answer: 'Kaldırım (39 cm) eşiğin (45) altında kalıyor; eşik 19 ile 39 arasında olmalı.',
    }),
    Q('tasarim', 3, 'Diferansiyel sürüşlü robot için paralel park davranışını baştan sona tasarla: boşluk arama, karar, konumlanma, giriş ve hizalanma. Her adımda hangi sensörü neden kullandığını yaz.', {
      solution: [
        'Arama: kaldırıma paralel yavaş ilerle; yan sonar eşik geçişleriyle boşluğun başını/sonunu yakala, odometri x’lerini kaydet.',
        'Karar: ölçülen uzunluk ≥ GEREKEN (koni kısaltmasıyla ayarlanmış eşik) ise dur. Boşluğun bittiğini ancak öndeki aracı görünce anladığın için ortayı geçmişsindir.',
        'Konumlanma: odometriyle (bas + bitis)/2’ye geri gel.',
        'Giriş: yerinde 90° kaldırıma dön (etkin açıklıkla kalibre); ön sonar kaldırıma ~10–12 cm kalana kadar ilerle (kapalı çevrim).',
        'Hizalanma: yerinde 90° geri dönerek kaldırıma paralel dur; istenirse yan sonarla açıyı kontrol et. Beklenen noktalar: sonar + odometri işbölümü, koni düzeltmesi, kalibrasyon, sensörle biten adımlar.',
      ],
      answer: 'Sonar + odometriyle ölç, eşiğe göre karar ver, ortaya dön, yerinde dön, ön sonarla yaklaş, geri dön ve hizalan.',
    }),
    Q('kod', 2, 'Yan sonar ve odometri x’iyle boşluğun başını, sonunu ve uzunluğunu bulan kod parçasını yaz. Uygun boşlukta ortayı hesapla.', {
      given: ['x: odometri konumu (cm)', 'ESIK = 30, GEREKEN = 25'],
      solution: [
        'Kod: `long sag = mesafe(T_SAG, E_SAG); if (!bosta && sag > ESIK) { bosta = true; bas = x; } if (bosta && sag <= ESIK) { bosta = false; bitis = x; float L = bitis - bas; Serial.print("Bosluk: "); Serial.println(L); if (L >= GEREKEN) { hedefX = (bas + bitis) / 2; park = true; } }`',
        '`bosta` bayrağı iki durumu ayırır: boşluk içinde miyiz, değil miyiz. Böylece her geçiş bir kez işlenir.',
        'Uzunluk süreden değil odometriden hesaplanır: hız değişse de doğru kalır.',
        'Orta, koni etkisinden bağımsız olduğu için doğrudan hedef alınır.',
      ],
      answer: 'Eşik geçişlerinde x’i kaydet; L = bitis − bas; uygunsa hedef = (bas + bitis)/2.',
    }),
  ],
};

// ==================================================================== 20.13 Jiroskop
const J13_A = 225 * 0.4;
const J13_B = -90 * 0.5;
const J13_DRIFT = 0.2 * 120;
const J13_LAT = 80 * Math.sin(rad(J13_DRIFT));
const J13_W = [0, 60, 120, 120, 60, 0];
const J13_RECT = J13_W.reduce((s, w) => s + w * 0.1, 0);
const J13_TRAP = J13_W.slice(1).reduce((s, w, i) => s + ((w + J13_W[i]) / 2) * 0.1, 0);
const J13_MEAS = 150 * 0.1 * 2;
const J13_REAL = 150 * 0.3 * 2;
const J13_DUZ = Math.max(-60, Math.min(60, -5 * 8));

const L_JIRO = {
  id: 'l20-jiro',
  intro: [
    { h: 'Enkoder tekerleği, jiroskop gövdeyi ölçer' },
    { p: 'Enkoder **tekerleğin** dönüşünü sayar. Zemin tutuyorsa bu gövdenin hareketidir; ama kaygan zeminde ya da sert dönüşte tekerlek **kayar**: tekerlek döner, gövde aynı kadar dönmez ve Δθ = (dL − dR)/B yanılır. Jiroskop ise **gövdenin** açısal hızını doğrudan ölçer; kayma onu etkilemez.' },
    { table: { head: ['Özellik', 'Enkoder', 'Jiroskop (Z)'], rows: [['Ölçtüğü', 'tekerlek dönüşü', 'gövdenin dönüş hızı (°/s)'], ['Kaymadan etkilenir mi?', 'evet', 'hayır'], ['Uzun sürede', 'yol hatası birikir', 'sıfır kayması (drift) birikir'], ['Yol ölçer mi?', 'evet', 'hayır']] } },
    { h: 'Hızdan açıya: integral' },
    { formula: 'açı = Σ ω · Δt', where: 'ω: jiroskobun okuduğu açısal hız (°/s; MPU6050 Z ekseninde sola dönüş +), Δt: iki okuma arasındaki süre (s)' },
    { p: '`mpu.update()` her çağrıldığında kütüphane hızı geçen süreyle çarpıp açıya ekler. Bu yüzden `update()` döngüde sık çağrılmalıdır; araya uzun `delay` girerse dönüşün bir kısmı kaçabilir. Toplamanın bedeli: küçük ama **sabit** bir sıfır hatası da toplanır. Dururken 0,3 °/s okuyan jiroskopta açı her saniye 0,3° kayar (**drift**). `calcOffsets()` robot dururken sıfır değerini ölçer; manyetometresiz IMU’da yaw uzun sürede yine kayar.' },
    { h: 'İkisini birleştir' },
    { p: 'Yolu enkoderden, yönü jiroskoptan al. Düz giderken yön hatasını (e = hedef − açı) küçük bir P düzeltmesiyle sıfırla: `duz = constrain(e * 8, -60, 60); motorlar(v - duz, v + duz);` (e > 0 ise sola dönmek gerekir, sağ hızlanır). Dönüşte hedef açıya yaklaşınca yavaşla.' },
    { box: 'mistake', text: 'Enkoderle 90° dönüp gerçekten 90° döndüğünü sanmak: kaygan zeminde örnek robot her dönüşte ~10° fazla döner; üç dönüşte 30° birikir ve kare açılır.' },
    { recap: ['Enkoder tekerleği, jiroskop gövdeyi ölçer.', 'Açı = Σ ω·Δt; update() sık çağrılmalı.', 'Sabit sıfır hatası birikir (drift): dururken ofset ölç.', 'Yolu enkoderden, yönü jiroskoptan al.'] },
  ],
  questions: [
    Q('kavram', 1, 'Kaygan zeminde enkoderle hesaplanan yön neden yanılır, jiroskop neden yanılmaz? Jiroskobun kendi zayıflığı nedir?', {
      solution: [
        'Enkoder tekerleğin ne kadar döndüğünü sayar; kaygan zeminde tekerlek kayar, yani tekerlek dönse de gövde aynı kadar dönmez. Δθ = (dL − dR)/B bu yüzden yanılır.',
        'Jiroskop gövdenin açısal hızını doğrudan ölçer; tekerlek ne yaparsa yapsın gövdenin gerçek dönüşünü görür.',
        'Zayıflığı: açı, hızın toplanmasıyla bulunur; küçük sabit sıfır hatası da toplanır ve açı zamanla kayar (drift). Ayrıca yol ölçemez.',
      ],
      answer: 'Enkoder tekerleği sayar (kayma görünmez), jiroskop gövdeyi ölçer; jiroskobun zayıflığı drift.',
    }),
    Q('hesap', 1, 'Jiroskop 0,4 s boyunca **225 °/s** okuyor (sola +). Robot hangi yöne kaç derece döndü?', {
      solution: ['açı = ω · t.', `= 225 · 0,4 = ${f(J13_A, 0)}°.`, 'İşaret artı: sola.'],
      answer: `Sola ${f(J13_A, 0)}°`,
      verify: [[J13_A, 90, 0.001]],
    }),
    Q('hesap', 1, 'Jiroskop 0,5 s boyunca **−90 °/s** okuyor. Robot hangi yöne kaç derece döndü?', {
      solution: [`açı = −90 · 0,5 = ${f(J13_B, 0)}°.`, 'İşaret eksi: sağa 45°.'],
      answer: 'Sağa 45°',
      verify: [[J13_B, -45, 0.001]],
    }),
    Q('hesap', 2, 'Gerçek bir jiroskobun sıfırı **0,2 °/s** kaymış (ofset ölçülmemiş). 2 dakikalık görevin sonunda yön hatası kaç derece olur? Bu hatayla 80 cm giden robot hedefi ne kadar ıskalar?', {
      given: ['sıfır hatası = 0,2 °/s', 'süre = 120 s', 'yol = 80 cm'],
      solution: [`Açı hatası: 0,2 · 120 = ${f(J13_DRIFT, 0)}°.`, `Yana kayma: 80 · sin ${f(J13_DRIFT, 0)}° ≈ ${f(J13_LAT, 1)} cm.`, 'Başlarken dururken ofset ölçmek (calcOffsets) bu yüzden şarttır.'],
      answer: `${f(J13_DRIFT, 0)}°; ≈ ${f(J13_LAT, 0)} cm`,
      verify: [[J13_DRIFT, 24, 0.001], [J13_LAT, 32.54, 0.01]],
    }),
    Q('hesap', 2, `Jiroskop her 0,1 s’de okunuyor; okumalar sırayla **${J13_W.join(', ')} °/s**. Kütüphanenin yaptığı gibi açı += ω·Δt ile toplam açı kaç derece? Yamuk kuralıyla sağla.`, {
      given: ['Δt = 0,1 s'],
      solution: [`Dikdörtgen toplam: (${J13_W.join(' + ')}) · 0,1 = ${f(J13_RECT, 0)}°.`, `Yamuk: ardışık ortalamalar × 0,1 = ${f(J13_TRAP, 0)}°.`, 'İkisi aynı çıktı çünkü hız başta ve sonda sıfır; genel olarak Δt küçüldükçe iki yöntem birbirine yaklaşır.'],
      answer: `${f(J13_RECT, 0)}°`,
      verify: [[J13_RECT, J13_TRAP, 0.001]],
    }),
    Q('hesap', 3, 'Simülatördeki jiroskop modeli `update()` çağrıları arasındaki süreyi en çok 100 ms sayıyor. Döngüde `delay(300)` var ve robot 0,6 s boyunca **150 °/s** ile dönüyor (2 güncelleme). Ölçülen açı ve gerçek açı kaç derece? Robot ne yapar?', {
      given: ['aralık sınırı = 0,1 s', 'gerçek aralık = 0,3 s', 'ω = 150 °/s'],
      solution: [`Gerçek: 150 · 0,6 = ${f(J13_REAL, 0)}°.`, `Ölçülen: her güncelleme 150 · 0,1 = 15° ekler → 2 · 15 = ${f(J13_MEAS, 0)}°.`, 'Ölçülen açı gerçeğin üçte biri: robot hedefe varmadığını sanıp dönmeye devam eder, fazla döner.', 'Çözüm: update()’i sık çağır, yazdırmayı seyrekleştir.'],
      answer: `Ölçülen ${f(J13_MEAS, 0)}°, gerçek ${f(J13_REAL, 0)}°; robot fazla döner.`,
      verify: [[J13_MEAS, 30, 0.001], [J13_REAL, 90, 0.001]],
    }),
    Q('hesap', 2, 'Düz gidişte hedef yön 0°, jiroskop **+5°** gösteriyor. Kod `e = hedef − açı; duz = constrain(e * 8, −60, 60); motorlar(v − duz, v + duz);` ve v = 150. Motorlara ne gider, robot hangi yöne düzelir?', {
      solution: ['e = 0 − 5 = −5° (robot sola sapmış).', `duz = −5 · 8 = ${J13_DUZ} (sınır içinde).`, `sol = 150 − (${J13_DUZ}) = ${150 - J13_DUZ}, sağ = 150 + (${J13_DUZ}) = ${150 + J13_DUZ}.`, 'Sol hızlı: robot sağa, hedef yöne döner.'],
      answer: `sol ${150 - J13_DUZ}, sağ ${150 + J13_DUZ}; sağa düzelir`,
      verify: [[150 - J13_DUZ, 190, 0]],
    }),
    Q('yorum', 2, 'Kaygan zeminde enkoderle “90°” dönen robotun seri monitöründe jiroskop her köşede ~100° gösteriyor ve robot kareyi bitiremiyor. Bu ölçümü yorumla: 100 cm kenarda köşe ne kadar ıskalanır?', {
      solution: [
        'Dönüşte tekerlekler kayıyor; enkoder tekerleğin yolunu sayıp 90° diyor ama gövde 100° dönüyor (jiroskop gerçeği gösteriyor).',
        `10° hata 100 cm sonra yanal kaymaya dönüşür: 100 · sin 10° ≈ ${f(100 * Math.sin(rad(10)), 1)} cm.`,
        'Hatalar köşeden köşeye birikir; kare açılır. Çözüm: dönüşü jiroskop açısıyla bitirmek.',
      ],
      answer: `Tekerlek kayması; her köşede ≈ ${f(100 * Math.sin(rad(10)), 0)} cm ıskalama, birikerek kareyi bozar.`,
    }),
    Q('tasarim', 3, 'Kaygan zeminde kare çizen robot için enkoder ve jiroskobu birlikte kullanan bir sürüş yöntemi tasarla. Uzun görevlerde jiroskop kaymasını nasıl sınırlarsın?', {
      solution: [
        'Başlangıç: robot dururken `calcOffsets()` ile jiroskop ofsetini ölç.',
        'Kenar: yolu enkoderle ölç (yavaş kalkış, kayma az); yönü jiroskopla P düzeltmesiyle tut (e · 8, ±60 sınırlı).',
        'Köşe: hedef yönü 90° değiştir, jiroskop açısı hedefe yaklaşınca yavaşla, hedefte dur, kalan hatayı kısa düzeltmeyle kapat.',
        '`update()`’i her turda çağır; seri yazdırmayı seyrek tut.',
        'Uzun görev: kayma birikir; bilinen işaretlerde (çizgi, duvar, pusula) yönü sıfırla. Beklenen noktalar: işbölümü (yol/yön), ofset, sık update, dış referans.',
      ],
      answer: 'Yol enkoderden, yön jiroskoptan; ofset ölç, sık update, dönüşü jiroskopla bitir, dış referansla sıfırla.',
    }),
    Q('kod', 2, 'Jiroskopla hedef açıya yerinde dönen bir fonksiyon yaz: hedefe yaklaşınca yavaşlasın ve döngüde `update()` sık çağrılsın.', {
      given: ['mpu.getAngleZ(): sola +', 'motorlar(sol, sag)'],
      solution: [
        'Kod: `void donA(float hedef) { while (true) { mpu.update(); float e = hedef - mpu.getAngleZ(); if (abs(e) < 1.5) break; int hiz = constrain(abs(e) * 4, 90, 180); if (e > 0) motorlar(-hiz, hiz); else motorlar(hiz, -hiz); } motorlar(0, 0); }`',
        'Her turda `update()`: açı küçük Δt’lerle doğru toplanır.',
        'e > 0 sola dönmek gerek: sol geri, sağ ileri.',
        'Hız hata ile orantılı ama ölü bölgenin üstünde (≥ 90) tutulur: hedefe yaklaşırken yavaşlar, yine de durmaz; ±1,5° içinde biter.',
      ],
      answer: 'Döngüde update(), e = hedef − açı, işarete göre yerinde dön, hızı hataya göre azalt, küçük hatada dur.',
    }),
  ],
};

// ==================================================================== 20.14 Işık (Braitenberg)
const ldr = (lux) => 10000 * Math.pow(lux / 10, -0.8); // simülatördeki LDR eğrisi (Ω)
const vdiv = (rl, r) => (5 * r) / (rl + r);
const adc = (v) => Math.floor((v / 5) * 1023);
const I14_V = vdiv(800, 1000);
const I14_E = 600 * (40 / 80) ** 2;
const I14_R1000 = ldr(1000);
const I14_R500 = ldr(500);
const I14_A1K = [adc(vdiv(I14_R1000, 1000)), adc(vdiv(I14_R500, 1000))];
const I14_A10K = [adc(vdiv(I14_R1000, 10000)), adc(vdiv(I14_R500, 10000))];
const I14_D = (450 - 610) * 0.6;
const I14_SOL = 130 + I14_D;
const I14_SAG = 130 - I14_D;
const I14_RATIO = Math.cos(rad(0)) / Math.cos(rad(60));

const L_ISIK = {
  id: 'l20-isik',
  intro: [
    { h: 'LDR ve gerilim bölücü' },
    { p: 'LDR’nin direnci ışık arttıkça düşer (karanlıkta ~1 MΩ, aydınlıkta birkaç yüz Ω). Arduino direnç değil gerilim ölçer: LDR 5 V ile analog giriş arasına, sabit direnç (burada 1 kΩ) giriş ile toprak arasına konur. Işık artınca R_LDR düşer, girişteki gerilim yükselir. `analogRead` bunu 0–1023’e çevirir.' },
    { formula: 'V = 5 · R / (R_LDR + R) &nbsp;&nbsp; sayı = V / 5 · 1023', where: 'R: sabit direnç (Ω), R_LDR: ışığa bağlı direnç (Ω). Duyarlılık R ≈ R_LDR iken en büyüktür; çok büyük R aydınlıkta ~1023’te doyar.' },
    { h: 'Işık uzaklık ve açıyla zayıflar' },
    { p: 'Noktasal lambanın aydınlığı uzaklığın **karesiyle** azalır: aynı ışık yarıçapı iki kat kürenin dört kat yüzeyine yayılır. Gözler öne ve ±30° dışa bakar: lamba sağdaysa sağ göz ona daha dik bakar ve daha çok ışık alır. İki gözün **farkı** lambanın hangi yanda olduğunu, **toplamı** ne kadar yakın olduğunu söyler.' },
    { formula: 'E₂ = E₁ · (d₁ / d₂)²', where: 'E: aydınlık (lx), d: lambaya uzaklık' },
    { h: 'Düz ve çapraz bağlantı' },
    { table: { head: ['Bağlantı', 'Sağ göz parlak →', 'Davranış'], rows: [['Düz: motorlar(BAZ − d, BAZ + d)', 'sağ teker hızlanır, robot sola döner', 'ışıktan kaçar'], ['Çapraz: motorlar(BAZ + d, BAZ − d)', 'sol teker hızlanır, robot sağa döner', 'ışığa gider']] } },
    { p: 'Burada d = (sağ − sol) · K. Bu aslında bir **P denetleyicidir**: hata iki gözün farkı, kazanç K, çıkış motor farkı. Braitenberg bu basit araçlarla, hiçbir “karar” kodu olmadan canlı gibi davranışlar çıkabildiğini göstermiştir: tek bir işaret korkak robotu meraklı robota çevirir. Lamba arkadayken iki göz ortam ışığını görür, fark sıfırlanır; toplam bir eşiğin altındaysa robot yerinde dönerek arar.' },
    { box: 'mistake', text: 'Bölücüde direnci çok büyük seçmek (ör. 10 kΩ): aydınlıkta ölçüm ~1000’de doyar ve iki gözün farkı kaybolur. Ayrıca gerçek Uno’da `BAZ + d` 255’i aşarsa taşar; `constrain` kullan.' },
    { recap: ['LDR + sabit direnç = ışığa bağlı gerilim.', 'Işık 1/d² ile azalır.', 'Fark yönü, toplam yakınlığı verir.', 'Düz bağlantı kaçar, çapraz bağlantı yönelir (P denetim).'] },
  ],
  questions: [
    Q('kavram', 1, 'Braitenberg aracında düz ve çapraz bağlantı nedir? Hangisi ışığa gider, neden?', {
      solution: [
        'Her göz bir tekeri sürer. Düz bağlantıda sağ göz sağ tekeri, çapraz bağlantıda sağ göz sol tekeri hızlandırır.',
        'Lamba sağdayken sağ göz daha çok ışık alır. Düzde sağ teker hızlanır, robot sola, yani ışıktan uzağa döner: kaçar.',
        'Çaprazda sol teker hızlanır, robot sağa, ışığa döner: yönelir. Fark yalnızca bir işarettir.',
      ],
      answer: 'Çapraz bağlantı ışığa gider: parlak taraftaki göz karşı tekeri hızlandırır, robot ışığa döner.',
    }),
    Q('hesap', 1, 'LDR **800 Ω**, sabit direnç **1 kΩ**, besleme 5 V. Analog girişteki gerilim ve `analogRead` değeri nedir?', {
      given: ['V = 5 · R / (R_LDR + R)'],
      solution: [`V = 5 · 1000 / (800 + 1000) ≈ ${f(I14_V, 3)} V.`, `Sayı = ${f(I14_V, 3)} / 5 · 1023 ≈ ${adc(I14_V)}.`],
      answer: `≈ ${f(I14_V, 2)} V, analogRead ≈ ${adc(I14_V)}`,
      verify: [[I14_V, 2.778, 0.01]],
    }),
    Q('hesap', 1, 'Lambadan **40 cm** uzakta 600 lx ölçüyorsun. **80 cm**’ye çekilirsen lambadan gelen aydınlık kaç lx olur?', {
      solution: ['E ∝ 1 / d².', `E₂ = 600 · (40 / 80)² = 600 / 4 = ${f(I14_E, 0)} lx.`],
      answer: `${f(I14_E, 0)} lx`,
      verify: [[I14_E, 150, 0.001]],
    }),
    Q('hesap', 3, 'Simülatördeki LDR eğrisi R = 10 kΩ · (lx / 10)^(−0,8). 1000 lx ve 500 lx için `analogRead` değerlerini 1 kΩ ve 10 kΩ bölücüyle hesapla. Hangi direnç bu iki ışığı daha iyi ayırt eder?', {
      given: ['R_LDR(lx) = 10000 · (lx/10)^(−0,8) Ω', 'sayı = ⌊V/5 · 1023⌋'],
      solution: [
        `R_LDR: 1000 lx → ${f(I14_R1000, 0)} Ω, 500 lx → ${f(I14_R500, 0)} Ω.`,
        `1 kΩ: ${I14_A1K[0]} ve ${I14_A1K[1]} → fark ${I14_A1K[0] - I14_A1K[1]}.`,
        `10 kΩ: ${I14_A10K[0]} ve ${I14_A10K[1]} → fark ${I14_A10K[0] - I14_A10K[1]} (doymaya yakın).`,
        '1 kΩ bu aydınlıkta LDR direncine çok daha yakındır ve farkı yaklaşık altı kat büyük gösterir.',
      ],
      answer: `1 kΩ (fark ${I14_A1K[0] - I14_A1K[1]}) > 10 kΩ (fark ${I14_A10K[0] - I14_A10K[1]})`,
      verify: [[I14_R1000, 251.2, 0.01], [I14_A1K[0] - I14_A1K[1], 106, 0.02]],
    }),
    Q('hesap', 2, 'Sol göz **610**, sağ göz **450** okuyor. K = 0,6, BAZ = 130, çapraz bağlantı `motorlar(BAZ + d, BAZ − d)`, d = (sağ − sol) · K. Motorlara ne gider, robot hangi yöne döner?', {
      solution: [`d = (450 − 610) · 0,6 = ${f(I14_D, 0)}.`, `sol = 130 + (${f(I14_D, 0)}) = ${f(I14_SOL, 0)}, sağ = 130 − (${f(I14_D, 0)}) = ${f(I14_SAG, 0)}.`, 'Sağ teker hızlı: robot sola, yani daha parlak olan sol göze (ışığa) döner.'],
      answer: `sol ${f(I14_SOL, 0)}, sağ ${f(I14_SAG, 0)}; sola döner`,
      verify: [[I14_SOL, 34, 0.001], [I14_SAG, 226, 0.001]],
    }),
    Q('hesap', 2, 'Gözler ±30° dışa bakıyor; lamba robotun 30° sağında. Basit kosinüs modeliyle (gözün aldığı ışık ∝ cos(gözün ekseni ile lamba arasındaki açı)) sağ göz sol gözden kaç kat fazla ışık alır?', {
      given: ['sağ göz eksen–lamba açısı = 0°', 'sol göz eksen–lamba açısı = 60°'],
      solution: ['Sağ göz lambaya tam bakıyor: cos 0° = 1.', 'Sol göz −30°’ye bakıyor, lamba +30°’de: aradaki açı 60°, cos 60° = 0,5.', `Oran: 1 / 0,5 = ${f(I14_RATIO, 0)}.`, 'Gözleri dışa açmak bu farkı büyütür; tam ileri baksalardı fark çok küçük olurdu.'],
      answer: `${f(I14_RATIO, 0)} kat`,
      verify: [[I14_RATIO, 2, 0.001]],
    }),
    Q('yorum', 1, 'Kodda `if (sol + sag < 330)` ise robot yerinde dönüp arıyor. İki göz de **150** okuyor. Robot ne yapar? Bu kural neden var?', {
      solution: ['Toplam 300 < 330: “ışık yok” sayılır, robot yerinde dönerek arar.', 'Fark 0 olsa bile düz gitmez.', 'Neden: lamba arkadayken iki göz yalnız ortam ışığını görür, fark sıfırlanır ve robot dümdüz uzaklaşırdı. Toplam eşiği bu durumu yakalar.'],
      answer: 'Arar (yerinde döner); arkadaki lambayı bulmak için.',
    }),
    Q('yorum', 2, 'Lamba tam önde ama robot ona varmadan sağa sola salınıyor. Bu gözlemi denetim açısından yorumla; hangi sabitle oynarsın?', {
      solution: [
        'Kod bir P denetleyicidir: d = (sağ − sol) · K.',
        'K büyükse küçük farka büyük dönüşle karşılık verir; robot lambayı geçip öbür yana döner: P’nin bilinen salınımı.',
        'K’yi küçült (ya da bir D terimi ekle: farkın değişimine karşı koy). Yaklaştıkça ışık arttığı için fark da büyür; yakında K’yi azaltmak da işe yarar.',
      ],
      answer: 'K fazla büyük (yalnız P salınımı): K’yi küçült.',
    }),
    Q('turetme', 3, 'Bölücüde V = 5 · R / (R_LDR + R). Işıktaki küçük değişime en duyarlı ölçüm için R ne seçilmeli? Göster ki |dV/dR_LDR| en büyük değerine R = R_LDR iken ulaşır.', {
      given: ['V(R_LDR) = 5R / (R_LDR + R)'],
      solution: [
        'R_LDR’ye göre türev: dV/dR_LDR = −5R / (R_LDR + R)².',
        'Büyüklüğü g(R) = 5R / (R_LDR + R)²; R’ye göre en büyüğünü ara.',
        'g′(R) = 5[(R_LDR + R)² − 2R(R_LDR + R)] / (R_LDR + R)⁴ = 5(R_LDR − R) / (R_LDR + R)³.',
        'g′ = 0 → R = R_LDR. R < R_LDR’de g artar, R > R_LDR’de azalır: en büyük.',
        `Yorum: o noktada V = 2,5 V (aralığın ortası). Örnek: ~1000 lx’te R_LDR ≈ ${f(I14_R1000, 0)} Ω, ~100 lx’te ≈ ${f(ldr(100), 0)} Ω; 1 kΩ bu aralık için iyi bir uzlaşmadır.`,
      ],
      answer: 'R = R_LDR (ölçülecek ışıktaki LDR direnci); bu noktada V = 2,5 V ve duyarlılık en büyük.',
    }),
    Q('tasarim', 3, 'Braitenberg’in “sevgi” aracını tasarla: robot ışığa yönelsin ama yaklaştıkça yavaşlayıp lambanın önünde dursun. Kod mantığını ve gerekçesini yaz.', {
      solution: [
        'Yön: çapraz bağlantı korunur: d = (sağ − sol) · K, motorlar(BAZ + d, BAZ − d).',
        'Hız: iki gözün toplamı yakınlığı söyler. BAZ toplamla azalsın: ör. `BAZ = constrain(200 - (sol + sag) / 8, 0, 160)`.',
        'Uzakta toplam küçük → BAZ büyük, robot hızlı yaklaşır; yakında toplam büyük → BAZ küçük, robot yavaşlar ve (ölü bölgenin altına inince) durur.',
        'Toplam KARANLIK eşiğinin altındaysa arama dönüşü sürer. Gerekçe: fark → yön (P), toplam → hız; ters kare yasası yakında toplamı hızla büyüttüğü için yavaşlama doğal olarak lambanın yakınında yoğunlaşır.',
      ],
      answer: 'Çapraz bağlantıyla yönel, BAZ’ı iki gözün toplamıyla azalt: yaklaştıkça yavaşlar ve durur.',
    }),
    Q('kod', 2, 'İki LDR’yi okuyup çapraz bağlantıyla ışığa giden, ışık görünmezse arayan `loop()` kodunu yaz. Gerçek Uno için hangi sınırlamayı eklersin?', {
      given: ['SOL_GOZ = A0, SAG_GOZ = A1', 'K = 0.6, BAZ = 130, KARANLIK = 330'],
      solution: [
        'Kod: `void loop() { int sol = analogRead(SOL_GOZ), sag = analogRead(SAG_GOZ); if (sol + sag < KARANLIK) { motorlar(120, -120); return; } int d = constrain((sag - sol) * K, -150, 150); motorlar(constrain(BAZ + d, -255, 255), constrain(BAZ - d, -255, 255)); }`',
        'Çapraz: sağ parlaksa d > 0, sol teker hızlanır, robot sağa (ışığa) döner.',
        'Işık yoksa yerinde dönerek arar.',
        'Sınırlama: gerçek Uno’da `analogWrite` 255’ten büyük değerin alt 8 bitini alır (280 → 24); motor komutlarını `constrain` ile ±255’e sınırla.',
      ],
      answer: 'd = (sağ − sol)·K, motorlar(BAZ + d, BAZ − d); toplam küçükse ara; PWM’leri constrain ile sınırla.',
    }),
  ],
};

// ==================================================================== 20.15 Robot süpürge
const V15_A = 0.2 * 0.28 * 120;
const V15_C = 1 - Math.exp(-V15_A / 8);
const V15_X95 = Math.log(20);
const V15_IZ95 = V15_X95 * 8;
const V15_T95 = V15_IZ95 / (0.2 * 0.28);
const V15_R = (B / 2) * ((30 + 20) / (30 - 20));
const V15_R2 = (B * 30) / (30 - 20) - B / 2;
const V15_RATE = 0.18 * 0.25;
const V15_C60 = 1 - Math.exp((-V15_RATE * 60) / 5);
const V15_C120 = 1 - Math.exp((-V15_RATE * 120) / 5);

const L_SUPURGE = {
  id: 'l20-supurge',
  intro: [
    { h: 'Alan kapsama' },
    { p: 'Ucuz robot süpürgelerin çoğunda kamera ya da lidar yoktur: önde iki **tampon anahtarı** vardır. Robot düz gider, çarpınca geri çekilir, bir miktar döner, yeniden düz gider. Ölçü, belli bir sürede süpürülen alanın oranıdır. Aynı soru çim biçme ve boya robotlarında da sorulur: alanın her yerinden en az bir kez nasıl geçerim?' },
    { formula: 'kapsama = süpürülen alan / süpürülebilir alan &nbsp;&nbsp; iz = genişlik × yol', where: 'iz: robotun bıraktığı toplam şerit alanı (üst üste binenler dahil)' },
    { h: 'Dönüş açısı ve rastgelelik' },
    { p: 'Her çarpmada **180°** dönen robot geldiği yoldan döner: aynı şeridi tekrar tekrar süpürür. 180°’den farklı açı robotu bilardo topu gibi farklı doğrultulara saçar; küçük bir **rastgele** ek, aynı kapalı döngüye girmeyi önler. **Spiralde** dış teker sabit, iç teker zamanla hızlanır: dönüş yarıçapı büyür, robot içten dışa halkalar çizer. Art arda çarpmada (köşe) daha uzun dönmek köşe tuzağından çıkarır.' },
    { formula: 'R = (B/2) · (v_dış + v_iç) / (v_dış − v_iç)', where: 'R: gövde merkezinin dönüş yarıçapı, B: tekerlek açıklığı (13 cm), v: teker hızları' },
    { h: 'Rastgele dolaşmanın matematiği' },
    { p: 'Rastgele dolaşan robot, daha önce süpürdüğü yerden yine geçer. Kalan kirli alan her geçişte **aynı oranda** azalır; bu yüzden kapsama üstel doyar: ilk dakikalar çok kazandırır, son yüzdeler pahalıdır. Haritalı robot ise şerit şerit, üst üste binmeden süpürür.' },
    { formula: 'kapsama ≈ 1 − e^(−iz / alan)', where: 'iz = alan → ≈ %63; iz = 2 · alan → ≈ %86' },
    { box: 'tip', text: 'Tampon: anahtarın bir ucu GND’ye, öbürü pine; `pinMode(pin, INPUT_PULLUP)`. Basılınca pin **LOW** okur. Sol tampon basılıysa engel soldadır, robot sağa döner; ikisi birden basılıysa yön yazı turayla seçilir.' },
    { recap: ['Kapsama = süpürülen / süpürülebilir alan.', '180° dönüş aynı şeridi süpürür; farklı ve rastgele açılar odayı dolaşır.', 'Rastgele: kapsama ≈ 1 − e^(−iz/alan).', 'Spiral açık alanı düzenli süpürür; köşede uzun dön.'] },
  ],
  questions: [
    Q('kavram', 1, 'Her çarpmada tam **180°** dönen robot süpürgenin kapsaması neden düşüktür? Dönüş açısına rastgelelik eklemek neyi değiştirir?', {
      solution: [
        '180° dönen robot geldiği yoldan geri gider; iki duvar arasında aynı şeritte gidip gelir ve yeni alana ulaşamaz.',
        '180°’den farklı bir açı robotu yeni doğrultulara saçar (bilardo topu gibi).',
        'Sabit “tuhaf” açı bile bazı odalarda kendini tekrar eden kapalı bir yola girebilir; küçük rastgele ek bu döngüyü kırar ve robot zamanla odanın her yerine ulaşır.',
      ],
      answer: 'Aynı şeritte gidip gelir; farklı ve biraz rastgele açılar robotu odaya dağıtır, döngüleri kırar.',
    }),
    Q('hesap', 1, 'Robot **20 cm** genişliğinde, **28 cm/s** hızla **120 s** çalışıyor. Hiç üst üste binmeseydi kaç m² süpürürdü?', {
      solution: ['Yol: 0,28 m/s · 120 s = 33,6 m.', `Alan: 0,20 m · 33,6 m = ${f(V15_A, 2)} m².`, 'Bu bir üst sınırdır: dönüşlerde ve geri çekilmede yol alınmaz, şeritler üst üste biner.'],
      answer: `${f(V15_A, 2)} m²`,
      verify: [[V15_A, 6.72, 0.001]],
    }),
    Q('hesap', 2, 'Aynı robot **8 m²**’lik boş bir odada rastgele dolaşıp 6,72 m² iz bırakıyor. Kapsama yaklaşık yüzde kaç olur? Haritalı (üst üste binmeyen) robot yüzde kaç süpürürdü?', {
      given: ['kapsama ≈ 1 − e^(−iz/alan)'],
      solution: [`iz / alan = 6,72 / 8 = ${f(V15_A / 8, 2)}.`, `e^(−${f(V15_A / 8, 2)}) ≈ ${f(Math.exp(-V15_A / 8), 3)}.`, `Kapsama ≈ 1 − ${f(Math.exp(-V15_A / 8), 3)} ≈ %${f(V15_C * 100, 1)}.`, `Haritalı: 6,72 / 8 = %${f((V15_A / 8) * 100, 0)}.`],
      answer: `≈ %${f(V15_C * 100, 0)} (haritalıda %${f((V15_A / 8) * 100, 0)})`,
      verify: [[V15_C, 0.5683, 0.01]],
    }),
    Q('hesap', 2, 'Aynı 8 m²’lik odada rastgele dolaşarak **%95** kapsamaya ulaşmak için kaç m² iz ve kaç saniye gerekir (genişlik 20 cm, hız 28 cm/s)?', {
      given: ['1 − e^(−x) = 0,95', 'süpürme hızı = 0,20 · 0,28 m²/s'],
      solution: [`e^(−x) = 0,05 → x = ln 20 ≈ ${f(V15_X95, 3)}.`, `İz: ${f(V15_X95, 3)} · 8 ≈ ${f(V15_IZ95, 1)} m².`, `Süre: ${f(V15_IZ95, 1)} / ${f(0.2 * 0.28, 3)} ≈ ${f(V15_T95, 0)} s (≈ ${f(V15_T95 / 60, 1)} dk).`, 'Son yüzdeler pahalıdır: %63 için gereken izin üç katı gerekir.'],
      answer: `≈ ${f(V15_IZ95, 0)} m² iz, ≈ ${f(V15_T95, 0)} s`,
      verify: [[V15_T95, 427.97, 0.01]],
    }),
    Q('hesap', 2, 'Spiral: dış teker **30 cm/s**, iç teker **20 cm/s**, tekerlek açıklığı 13 cm. Gövde merkezinin dönüş yarıçapı kaç cm? İki farklı yoldan hesapla.', {
      given: ['R = (B/2) · (v_dış + v_iç) / (v_dış − v_iç)'],
      solution: [`Formül: 6,5 · (30 + 20) / (30 − 20) = ${f(V15_R, 1)} cm.`, `İkinci yol: dış tekerin yarıçapı R_d için v_dış / R_d = (v_dış − v_iç) / B → R_d = 13 · 30 / 10 = 39 cm; merkez = 39 − 6,5 = ${f(V15_R2, 1)} cm.`, 'İç teker hızlandıkça payda küçülür, yarıçap büyür: spiral genişler.'],
      answer: `${f(V15_R, 1)} cm`,
      verify: [[V15_R, V15_R2, 0.001]],
    }),
    Q('hesap', 3, '5 m²’lik odada robot (18 cm, 25 cm/s) rastgele dolaşıyor. İlk dakikanın sonunda ve ikinci dakikanın sonunda kapsama yüzde kaç? İkinci dakika kaç puan kazandırır?', {
      given: ['süpürme hızı = 0,18 · 0,25 m²/s', 'kapsama ≈ 1 − e^(−iz/alan)'],
      solution: [`Hız: ${f(V15_RATE, 3)} m²/s.`, `60 s: iz = ${f(V15_RATE * 60, 2)} m² → 1 − e^(−${f((V15_RATE * 60) / 5, 2)}) ≈ %${f(V15_C60 * 100, 1)}.`, `120 s: iz = ${f(V15_RATE * 120, 2)} m² → ≈ %${f(V15_C120 * 100, 1)}.`, `İkinci dakika: ≈ ${f((V15_C120 - V15_C60) * 100, 1)} puan (ilki ${f(V15_C60 * 100, 1)}): kalan kirli alan azaldıkça kazanç da azalır.`],
      answer: `%${f(V15_C60 * 100, 0)} → %${f(V15_C120 * 100, 0)}; ikinci dakika ≈ ${f((V15_C120 - V15_C60) * 100, 0)} puan`,
      verify: [[V15_C60, 0.4173, 0.01], [V15_C120, 0.6604, 0.01]],
    }),
    Q('yorum', 2, 'Tampon anahtarı `INPUT_PULLUP` ile bağlı; seri monitörde basılı değilken 1, basılıyken 0 görüyorsun. Bu okumayı açıkla. Ek direnç neden gerekmez?', {
      solution: [
        'INPUT_PULLUP, pini kartın içindeki (~20–50 kΩ) dirençle 5 V’a çeker: anahtar açıkken pin HIGH (1) okur.',
        'Anahtar basılınca pini doğrudan GND’ye bağlar: pin LOW (0) okur. Akım iç dirençle sınırlıdır.',
        'Dış çekme direnci iç dirençle zaten sağlanır; bu yüzden ek parça gerekmez. Kodda “basılı = LOW” mantığı kullanılmalıdır.',
      ],
      answer: 'İç çekme direnci pini HIGH tutar, anahtar GND’ye çekince LOW olur; ek direnç gerekmez.',
    }),
    Q('yorum', 2, 'Robot bir köşede iki duvar arasında sekip duruyor, saniyede birkaç kez çarpıyor. Nedenini açıkla ve kodda nasıl çözersin?', {
      solution: [
        'Köşede her çarpmadan sonra yapılan kısa dönüş robotu öbür duvara çevirir; o duvardan dönüş de ilkine çevirir: kısa döngü.',
        'Çözüm: art arda çarpmayı (ör. 1,2 s içinde) sez ve dönüşü uzat (`if (millis() - sonCarpma < 1200) sure += 350;`), ayrıca rastgele ek kullan.',
        'Böylece robot köşeden açık alana yönelen bir doğrultu bulur.',
      ],
      answer: 'Kısa dönüşler iki duvar arasında döngü kuruyor; art arda çarpmada daha uzun (ve rastgele) dön.',
    }),
    Q('tasarim', 3, 'Harita ve kamera olmadan, iki tampon ve iki tekerlek enkoderiyle çalışan bir robot süpürge için kapsamayı artıracak bir strateji tasarla. Hangi davranışı ne zaman kullanacağını gerekçelendir.', {
      solution: [
        'Başlangıç ve açık alan: **spiral** (dış teker sabit, iç teker yavaşça hızlanır): halkalar arası gövde genişliğinden küçük kalırsa boşluksuz süpürür. Çarpınca spiral biter.',
        'Ana davranış: düz git, çarpınca geri çekil, 180°’den farklı ve rastgele bir açıyla dön (bilardo); hangi tampon basıldıysa öbür yana dön.',
        'Köşe: art arda çarpmada daha uzun dön.',
        'Kenar: arada bir duvar takibi modu: duvar dipleri rastgele dolaşmada az ziyaret edilir.',
        'Enkoderle gidilen yolu izleyip uzun süre çarpmasız gidildiyse yeniden spiral başlat. Gerekçe: üstel doyma; farklı davranışlar farklı bölgeleri (açık alan, kenar, köşe) tamamlar.',
      ],
      answer: 'Spiral (açık alan) + rastgele açılı bilardo (genel) + köşede uzun dönüş + duvar takibi (kenar).',
    }),
    Q('kod', 2, 'İki tamponla çarpmayı algılayan, geri çekilip uygun yöne rastgele ek süreyle dönen ve köşede daha uzun dönen kodu yaz.', {
      given: ['TAMPON_SOL = 2, TAMPON_SAG = 3 (INPUT_PULLUP)', 'DONUS = 250, RASTGELE = 150 (ms)'],
      solution: [
        'Kod: `bool basili(int p) { return digitalRead(p) == LOW; } void loop() { bool sol = basili(TAMPON_SOL), sag = basili(TAMPON_SAG); if (sol || sag) { motorlar(-150, -150); delay(220); int yon = sol && !sag ? 1 : (sag && !sol ? -1 : (random(2) ? 1 : -1)); int sure = DONUS + random(RASTGELE + 1); if (millis() - sonCarpma < 1200) sure += 350; sonCarpma = millis(); motorlar(170 * yon, -170 * yon); delay(sure); } else motorlar(200, 200); }`',
        'Basılı = LOW (INPUT_PULLUP).',
        'Önce geri çekil: duvara sürtünerek dönmesin.',
        'yon = 1 sağa (sol tampon → engel solda), −1 sola; ikisi birden basılıysa yazı tura.',
        'random ile süre değişir; 1,2 s içinde ikinci çarpma köşe sayılır ve dönüş uzar.',
      ],
      answer: 'LOW = basılı; geri çekil, engelin tersine rastgele süreyle dön, art arda çarpmada uzun dön.',
    }),
    Q('kavram', 2, 'Haritalı (lidarlı) bir robot süpürge, aynı genişlik ve hızdaki rastgele dolaşan robota göre aynı kapsamaya neden çok daha kısa sürede ulaşır?', {
      solution: [
        'Haritalı robot konumunu bilir ve odayı şerit şerit, üst üste binmeden süpürür: kapsama süreyle doğrusal artar (iz = alan → %100’e yakın).',
        'Rastgele robot nerede olduğunu bilmez; giderek daha büyük kısmı zaten temiz yerlerden geçer: kapsama 1 − e^(−iz/alan) ile doyar.',
        'Örnek: %90 için rastgele robot alanın ln 10 ≈ 2,3 katı iz bırakmalıdır; haritalı robot 0,9 katı. Ucuz sensörün bedeli zamandır.',
      ],
      answer: 'Haritalı robot üst üste binmeden süpürür (doğrusal); rastgele robot aynı yerlerden tekrar geçer (üstel doyma).',
    }),
  ],
};

// ==================================================================== 20.16 Hız denetimi
const H16_V7 = (7 * STEPC) / 0.1;
const H16_F = 0.5 * 30 + 0.5 * H16_V7;
const H16_RES50 = STEPC / 0.05;
const H16_EDGES = (30 * 0.05) / STEPC;
const H16_INT = 1.2 + (30 - 26) * 0.1;
const H16_PWM = 95 + 6 * (30 - 26) + 15 * H16_INT;
const H16_SIN = 8 / 50;
const H16_FG = 0.38 * G * H16_SIN;
const H16_TQ = (H16_FG * RW) / 2;
const H16_DI = H16_TQ / KT;
const H16_ICR = 0.197;
const H16_NEED = H16_ICR + H16_DI;
const H16_IMAX = (95 / 255) * (VB / RL);
const H16_PWMMIN = (H16_NEED * RL * 255) / VB;
const H16_I = (140 - 95) / 15;
const H16_EP = (140 - 95) / 6;

const L_HIZ = {
  id: 'l20-hiz',
  intro: [
    { h: 'Açık çevrim neden yetmez?' },
    { p: 'Düz zeminde **PWM 95** robotu ~24 cm/s sürer. Yokuşta yerçekimi geri çeker: aynı PWM motoru zorlar, hız düşer, dik yokuşta robot durur; inişte hızlanır; pil zayıfladıkça da hız değişir. **Açık çevrim** (sabit PWM) bunları görmez: komutu verir, sonucuna bakmaz. **Kapalı çevrim** sonucu (hızı) ölçüp komutu düzeltir.' },
    { h: 'Hızı ölç: enkoder' },
    { formula: 'v = kenar × adım / Δt', where: 'adım ≈ 0,52 cm (CHANGE, turda 40 kenar), Δt: sayım penceresi (s). 100 ms’de bir kenar farkı ≈ 5,2 cm/s eder.' },
    { p: 'Pencere seçimi bir takastır: kısa pencere hızlı tepki verir ama az kenar sayar (ölçüm basamaklı), uzun pencere pürüzsüz ölçer ama denetleyici geç kalır. Yeni ölçümü eskisiyle **harmanlamak** (alçak geçiren süzgeç: v = 0,5·eski + 0,5·yeni) basamakları yumuşatır.' },
    { h: 'PI denetleyici' },
    { formula: 'PWM = İLERİ + KP · e + KI · ∫e dt &nbsp;&nbsp; e = HEDEF − v', where: 'İLERİ: ileri besleme (düzde gereken PWM tahmini, ör. 95), KP: anında tepki, KI: kalıcı hatayı (yokuşta gereken ek PWM’i) zamanla bulur' },
    { table: { head: ['Terim', 'Ne yapar', 'Çok büyükse'], rows: [['İleri besleme', 'düzde gereken PWM’i baştan verir', 'hedefi aşar'], ['P', 'hataya anında tepki', 'salınım, gürültüyü büyütür'], ['I', 'yokuşta ek PWM’i bulur, kalıcı hatayı sıfırlar', 'yavaş salınım, sarma']] } },
    { p: 'Yokuşta hata uzun süre artı kalır; I birikerek PWM’i yükseltir. Tepeye varınca birikmiş I fazladır: robot hızlanır, hata eksi olur, I azalır. İntegrali sınırlamak (`constrain`) sarmayı küçültür. Her teker için ayrı PI kullanılır: iki teker aynı hızda kalınca robot düz gider.' },
    { box: 'mistake', text: 'Denetimi çok sık çalıştırmak: 10 ms’de bir ölçersen arada ya 0 ya 1 kenar sayılır, hız 0 ile ~50 cm/s arasında zıplar ve P terimi motoru titretir.' },
    { recap: ['Hız = kenar × adım / süre; süzgeç yumuşatır.', 'Açık çevrim yokuşta durur; kapalı çevrim farkı kapatır.', 'İleri besleme tahmin, P anında, I kalıcı hatada.', 'İntegrali sınırla; her tekere ayrı döngü.'] },
  ],
  questions: [
    Q('kavram', 1, 'Açık çevrim ve kapalı çevrim hız denetimini karşılaştır. Açık çevrim robot yokuşta neden durur?', {
      solution: [
        'Açık çevrim: sabit bir PWM verilir, hız ölçülmez. Yük, eğim ya da pil değişince hız kayar ve sistem bunu fark etmez.',
        'Kapalı çevrim: hız enkoderle ölçülür, hedefle karşılaştırılır, PWM farka göre düzeltilir.',
        'Yokuşta yerçekimi bileşeni ek yük torku bindirir; aynı PWM’in verebileceği ortalama akım bu torku karşılamaya yetmezse robot yavaşlar ve durur. Açık çevrim PWM’i artırmayı bilmez; kapalı çevrim artırır.',
      ],
      answer: 'Açık çevrim sonucu ölçmez, yokuşta gereken ek PWM’i vermez; kapalı çevrim ölçüp farkı kapatır.',
    }),
    Q('hesap', 1, '100 ms’lik pencerede **7 kenar** sayıldı (CHANGE, kenar başına ≈ 0,518 cm). Hız kaç cm/s?', {
      solution: [`v = 7 · ${f(STEPC, 3)} / 0,1 ≈ ${f(H16_V7, 1)} cm/s.`, 'Bir kenarlık fark ≈ 5,2 cm/s’dir: ölçüm bu basamaklarla değişir.'],
      answer: `≈ ${f(H16_V7, 1)} cm/s`,
      verify: [[H16_V7, 36.29, 0.01]],
    }),
    Q('hesap', 1, 'Önceki süzülmüş hız **30 cm/s**, yeni ham ölçüm ≈ 36,3 cm/s. Süzgeç v = 0,5·eski + 0,5·yeni ise yeni süzülmüş hız kaç?', {
      solution: [`v = 0,5 · 30 + 0,5 · ${f(H16_V7, 2)} ≈ ${f(H16_F, 2)} cm/s.`, 'Süzgeç ani sıçramayı yarıya indirir ama tepkiyi de geciktirir.'],
      answer: `≈ ${f(H16_F, 1)} cm/s`,
      verify: [[H16_F, 33.14, 0.01]],
    }),
    Q('hesap', 2, 'Pencereyi **50 ms**’ye indirirsen hız çözünürlüğü (bir kenarlık basamak) kaç cm/s olur? 30 cm/s’de pencere başına ortalama kaç kenar sayılır?', {
      solution: [`Basamak: ${f(STEPC, 3)} / 0,05 ≈ ${f(H16_RES50, 1)} cm/s.`, `Kenar: 30 · 0,05 / ${f(STEPC, 3)} ≈ ${f(H16_EDGES, 1)}.`, 'Pencerede yalnız 2–3 kenar: ölçüm ~10 cm/s’lik basamaklarla zıplar; süzgeçsiz P terimi motoru titretir.'],
      answer: `≈ ${f(H16_RES50, 1)} cm/s; ≈ ${f(H16_EDGES, 1)} kenar`,
      verify: [[H16_RES50, 10.37, 0.01], [H16_EDGES, 2.894, 0.01]],
    }),
    Q('hesap', 2, 'PI: İLERİ = 95, KP = 6, KI = 15, hedef 30 cm/s, dt = 0,1 s. Ölçülen hız **26 cm/s**, önceki integral **1,2**. `integral += e · 0,1` sonrası motora kaç PWM gider?', {
      given: ['PWM = İLERİ + KP·e + KI·integral'],
      solution: ['e = 30 − 26 = 4 cm/s.', `integral = 1,2 + 4 · 0,1 = ${f(H16_INT, 1)}.`, `PWM = 95 + 6 · 4 + 15 · ${f(H16_INT, 1)} = 95 + 24 + ${f(15 * H16_INT, 0)} = ${f(H16_PWM, 0)}.`],
      answer: `${f(H16_PWM, 0)} PWM`,
      verify: [[H16_PWM, 143, 0.001]],
    }),
    Q('hesap', 2, 'Rampa 50 cm’de 8 cm yükseliyor; robot 0,38 kg. Yerçekiminin yokuş aşağı bileşeni kaç N? Bu kuvvet iki tekere eşit bölünürse teker başına kaç A ek akım gerekir? (r = 3,3 cm, Kt = 0,158 N·m/A)', {
      given: ['sin α = 8 / 50', 'm = 0,38 kg', `Kt ≈ ${f(KT, 3)} N·m/A`],
      solution: [`sin α = ${f(H16_SIN, 2)} (α ≈ ${f(deg(Math.asin(H16_SIN)), 1)}°).`, `F = m · g · sin α = 0,38 · 9,81 · ${f(H16_SIN, 2)} ≈ ${f(H16_FG, 3)} N.`, `Teker başına tork: ${f(H16_FG, 3)} · 0,033 / 2 ≈ ${f(H16_TQ, 4)} N·m.`, `Ek akım: ${f(H16_TQ, 4)} / ${f(KT, 3)} ≈ ${f(H16_DI, 3)} A.`],
      answer: `≈ ${f(H16_FG, 2)} N; teker başına ≈ ${f(H16_DI, 3)} A`,
      verify: [[H16_FG, 0.5964, 0.01], [H16_DI, 0.0622, 0.01]],
    }),
    Q('hesap', 3, 'Düzde her motor ≈ 0,197 A çekiyor; önceki sorudaki rampada teker başına ≈ 0,062 A ek gerekiyor. PWM 95’in verebileceği en büyük ortalama akım (teker dururken) D·V/R kaçtır (V = 7,4 V, R = 10,7 Ω)? Robot rampayı çıkabilir mi? Kımıldamak için en az kaç PWM gerekir?', {
      given: ['I_düz = 0,197 A', `ΔI ≈ ${f(H16_DI, 3)} A`, 'R = 10,7 Ω'],
      solution: [`Gereken: 0,197 + ${f(H16_DI, 3)} ≈ ${f(H16_NEED, 3)} A.`, `PWM 95: 95/255 · 7,4 / 10,7 ≈ ${f(H16_IMAX, 3)} A.`, `${f(H16_IMAX, 3)} < ${f(H16_NEED, 3)}: yetmez, robot yokuşta durur.`, `En az: ${f(H16_NEED, 3)} · 10,7 / 7,4 · 255 ≈ ${f(H16_PWMMIN, 1)} PWM; bu yalnız kımıldamaya yeter, 30 cm/s için geri EMF yüzünden çok daha fazlası gerekir.`],
      answer: `≈ ${f(H16_IMAX, 3)} A < ${f(H16_NEED, 3)} A: çıkamaz; en az ≈ ${f(H16_PWMMIN, 0)} PWM`,
      verify: [[H16_IMAX, 0.2577, 0.01], [H16_PWMMIN, 95.5, 0.01]],
    }),
    Q('hesap', 3, 'Yokuşta 30 cm/s için ≈ **140 PWM** gerekiyor. İLERİ = 95, KI = 15. Hata sıfırken integral kaç olmalı? Yalnız P (KP = 6) ile aynı farkı kapatmak için hata kaç cm/s olmalıydı?', {
      solution: ['Eksik PWM: 140 − 95 = 45.', `e = 0’da bunu I verir: integral = 45 / 15 = ${f(H16_I, 1)}.`, `Yalnız P: e = 45 / 6 = ${f(H16_EP, 1)} cm/s.`, 'Yalnız P ile robot hedefin belirgin biçimde altında kalırdı (daha yavaş gittiği için gereken PWM biraz azalır ama hata sıfırlanmaz).'],
      answer: `integral = ${f(H16_I, 1)}; yalnız P ile ≈ ${f(H16_EP, 1)} cm/s hata`,
      verify: [[H16_I, 3, 0.001], [H16_EP, 7.5, 0.001]],
    }),
    Q('yorum', 2, 'KP büyük, KI = 0 iken robot rampada hedef 30 cm/s yerine hep ~24 cm/s gidiyor. Bu ölçümü yorumla; KI eklenince ne değişir?', {
      solution: [
        'P terimi yalnız hata varken ek PWM verir. Yokuşta gereken ek PWM’i üretmek için hep bir hata kalmalıdır: kalıcı hata.',
        'Ölçülen 6 cm/s’lik açık, P’nin yokuş için gereken farkı ancak bu hatayla üretebildiğini gösterir.',
        'KI eklenince hata sürdükçe integral büyür ve ek PWM’i kendisi sağlar; hız hedefe oturur, hata sıfırlanır.',
      ],
      answer: 'Kalıcı hata: P ancak hata varken PWM ekler. I terimi bu farkı biriktirip sıfırlar.',
    }),
    Q('yorum', 2, 'Hız denetimini 100 ms yerine **10 ms**’de bir çalıştırdın; seri çizicide hız 0 ile ~50 cm/s arasında zıplıyor ve motorlar titriyor. Neden?', {
      solution: [
        `10 ms’de 30 cm/s’lik robot ≈ ${f((30 * 0.01) / STEPC, 2)} kenar ilerler: pencerelerin çoğunda 0, bazısında 1 kenar sayılır.`,
        `0 kenar → 0 cm/s, 1 kenar → ${f(STEPC / 0.01, 0)} cm/s: ölçüm gerçek hızın çevresinde dev basamaklarla zıplar.`,
        'P terimi her basamağa sert tepki verir: motor titrer. Çare: pencereyi uzat (100 ms), süzgeç kullan ya da kenarlar arası süreyi micros() ile ölç.',
      ],
      answer: 'Pencerede 0 ya da 1 kenar: ölçüm kaba zıplar, P titretir; pencereyi uzat ya da süz.',
    }),
    Q('tasarim', 3, 'Robotun düz, yokuş ve inişte 30 cm/s’yi korumasını sağlayan hız denetleyicisini tasarla: ölçüm penceresi, süzgeç, ileri besleme, PI kazançları ve sınırlar. Her seçimi gerekçelendir.', {
      solution: [
        'Ölçüm: CHANGE ile 40 kenar/tur, 100 ms pencere (basamak ≈ 5 cm/s); 0,5/0,5 süzgeç.',
        'İleri besleme: düzde 30 cm/s için gereken PWM tahmini (≈ 95–105): integralin sıfırdan dolmasını beklemeden yakın başlar.',
        'P (ör. 6): ani hız değişimine tepki; çok büyük olursa ölçüm basamaklarını büyütür.',
        'I (ör. 15): yokuşta gereken ek PWM’i bulur; integral ±12 ile sınırlı (sarma), çıkış ±255. İnişte çıkış eksiye inebilir: motor frenler.',
        'Her tekere ayrı PI: hızlar eşit kalır, robot düz gider. Değerlendirme: pencere–gecikme takası, ileri beslemenin rolü, P/I işbölümü, sarma koruması.',
      ],
      answer: '100 ms + süzgeç, ileri besleme + PI (sınırlı integral), her tekere ayrı döngü.',
    }),
    Q('kod', 2, 'Tek teker için PI fonksiyonunu yaz: hedeften hatayı bulsun, integrali sınırlasın ve PWM döndürsün. 100 ms’lik çağrı kısmını da ekle.', {
      given: ['HEDEF = 30, ILERI = 95, KP = 6, KI = 15', 'ADIM = 20.73 / 40'],
      solution: [
        'Kod: `int pi(float v, float &integral) { float e = HEDEF - v; integral = constrain(integral + e * 0.1, -12, 12); return constrain(ILERI + KP * e + KI * integral, -255, 255); }`',
        'Çağrı: `if (millis() - son >= 100) { son = millis(); noInterrupts(); long a = solSay; interrupts(); float yeni = (a - oncekiSol) * ADIM / 0.1; oncekiSol = a; vSol = 0.5 * vSol + 0.5 * yeni; motorlar(pi(vSol, iSol), pi(vSag, iSag)); }`',
        '`float &integral`: her teker kendi integralini tutar.',
        'İntegral ±12’de kesilir: tepede sarma küçük kalır. Çıkış ±255’e sınırlanır.',
        'Sayaç kesmeler kapalıyken kopyalanır; hız süzgeçten geçer.',
      ],
      answer: 'e = HEDEF − v; integral sınırlı; PWM = ILERI + KP·e + KI·integral; 100 ms’de bir, süzülmüş hızla.',
    }),
  ],
};

// ==================================================================== 20.17 Duvar izleme
const N_I = 0.197; // düz gidişte motor akımı (A)
const vAt = (pwm) => ((VB - (N_I * RL * 255) / pwm) / KE) * RW * 100; // cm/s
const N17_V = vAt(140);
const N17_K = (vAt(160) - vAt(120)) / 40;
const N17_C = (2 * N17_K) / B;
const N17_W = (kp) => Math.sqrt(N17_V * N17_C * kp);
const N17_T = (kp) => (2 * PI) / N17_W(kp);
const N17_ZETA = (kd, kp, td) => ((kd / 10) * td * N17_V * N17_C) / (2 * N17_W(kp));
const N17_TD = 0.0208;
const N17_KD = (10 * 2 * 0.7 * N17_W(3)) / (N17_V * N17_C * N17_TD);
const N17_R = 26; // robot merkezinin duvara uzaklığı (cm)
const N17_RATIO = (N17_R + B / 2) / (N17_R - B / 2);
const N17_E = 13 - 20;
const N17_DUZ = 5 * N17_E + (90 * (13 - 15)) / 10;

const L_DUVAR = {
  id: 'l20-duvar',
  intro: [
    { h: 'Hatayı kur, motorlara dağıt' },
    { p: 'Sağa bakan sonar duvara uzaklığı ölçer. **hata = ölçülen − 20**: artıysa robot uzaktır, sağa döner; eksiyse yakındır, sola döner. Düzeltme iki tekere zıt yönde dağıtılır: sol = HIZ + duz, sağ = HIZ − duz. Sonar robot merkezinin 6 cm sağında olduğu için 20 cm’lik okumada merkez duvardan 26 cm, gövdenin kenarı 17 cm uzaktadır.' },
    { formula: 'duz = KP · hata + KD · (hata − önceki) / 10', where: 'KP = 5; çıkış ±55 PWM ile sınırlanır; HIZ = 140' },
    { h: 'Üç durum' },
    { table: { head: ['Koşul', 'Durum', 'Hareket'], rows: [['`on < 26`', 'iç köşe', 'yerinde sola dön'], ['`sag > 45`', 'dış köşe', 'sağa kavis (165, 72)'], ['diğer', 'düz duvar', 'PD']] } },
    { p: 'Koşullar yukarıdan aşağıya denetlenir ve yalnız ilk doğru dal çalışır. En acil durum (önü kapalı) en üstte olmalıdır.' },
    { h: 'Salınım ve sönüm' },
    { p: `Yalnız P ile hata yaya asılı kütle gibi salınır. v hız, c ise 1 PWM’lik düzeltmenin ürettiği dönüş hızıdır (c = 2k/b ≈ ${f(N17_C, 3)} rad/s / PWM). D terimi amortisör gibi sönüm ekler.` },
    { formula: 'ω = √(v·c·KP) &nbsp;&nbsp; T = 2π/ω &nbsp;&nbsp; ζ = KD’·v·c / (2ω) &nbsp;&nbsp; KD’ = KD·T_d / 10', where: 'T_d: döngü süresi (s), burada ≈ 0,021 s. ζ = 0 sönmez, 0,5–0,7 birkaç dalgada oturur' },
    { p: `Simülasyonda üst duvar boyunca ölçülen sapma (RMS) KD = 90 ile ${f(OLC.duvar.rms[90], 1)} cm, KD = 600 ile ${f(OLC.duvar.rms[600], 1)} cm, KD = 850 ile yine ${f(OLC.duvar.rms[850], 1)} cm’dir. KD’yi sınırsız büyütemezsin: sonar tam sayı cm okur, 1 cm’lik basamak KD/10 PWM’lik darbeye dönüşür.` },
    { recap: ['Önce durumu seç, sonra o durumun kuralını uygula.', 'P yay gibidir, D amortisör gibi.', 'ω, KP’nin kareköküyle büyür; ζ, KD ve döngü süresiyle.', 'Ölçümün kabalığı KD’ye üst sınır koyar.'] },
  ],
  questions: [
    Q('kavram', 1, 'Duvar izleyen robotta neden yalnız PD formülü yetmez de üç ayrı durum gerekir? Her durumda sensörlerin ne gördüğünü yaz.', {
      hint: 'PD’nin tek girdisi yan sonardır. Köşelerde yan sonar ne okur?',
      solution: ['Düz duvarda sağ sonar 20 cm civarını okur, önü açıktır: PD anlamlı bir hatayla çalışır.', 'İç köşede sağ sonar hâlâ 20 cm okur ama önde duvar vardır. PD hatayı küçük görür ve düz gider: robot çarpar. Yalnız ön sonar bunu görür.', 'Dış köşede duvar biter, sağ sonar 100 cm gibi büyük bir değer okur. PD bunu “çok uzaktasın” diye yorumlar ve sınıra kadar döner; kavisi sen seçmemiş olursun.'],
      answer: 'PD yalnız yan uzaklığı bilir; önü kapanınca ve duvar bitince ölçüm başka bir anlama gelir, kural da değişmelidir.',
    }),
    Q('hesap', 1, 'Sağ sonar **13 cm**, bir önceki turda **15 cm** okudu. KP = 5, KD = 90, HIZ = 140, sınır ±55. İki motora kaç PWM gider?', {
      given: ['duz = KP·hata + KD·türev/10', 'sol = HIZ + duz, sağ = HIZ − duz'],
      solution: [`hata = 13 − 20 = ${f(N17_E, 0)}, türev = 13 − 15 = −2.`, `duz = 5 · (${f(N17_E, 0)}) + 90 · (−2) / 10 = −35 − 18 = ${f(N17_DUZ, 0)}. Sınırın içinde.`, `sol = 140 − 53 = ${140 + N17_DUZ}, sağ = 140 + 53 = ${140 - N17_DUZ}: robot sola, duvardan uzağa döner.`],
      answer: `sol ${140 + N17_DUZ}, sağ ${140 - N17_DUZ} PWM`,
      verify: [[N17_DUZ, -53, 0.001]],
    }),
    Q('hesap', 2, `Robot PWM 140 ile ≈ ${f(N17_V, 1)} cm/s gidiyor, c ≈ ${f(N17_C, 4)} rad/s / PWM. KP = 5 ve KD = 0 için yalpalama periyodunu bul. Bir periyotta robot duvar boyunca kaç cm yol alır?`, {
      solution: [`ω = √(${f(N17_V, 1)} · ${f(N17_C, 4)} · 5) ≈ ${f(N17_W(5), 2)} rad/s.`, `T = 2π / ω ≈ ${f(N17_T(5), 2)} s.`, `Yol: ${f(N17_V, 1)} · ${f(N17_T(5), 2)} ≈ ${f(N17_V * N17_T(5), 0)} cm. 130 cm’lik kenarda bir buçuk dalga görürsün.`],
      answer: `T ≈ ${f(N17_T(5), 2)} s, dalga boyu ≈ ${f(N17_V * N17_T(5), 0)} cm`,
      verify: [[N17_T(5), 1.673, 0.01], [N17_V * N17_T(5), 80.9, 0.01]],
    }),
    Q('hesap', 2, 'Aynı robotta KP’yi **5’ten 20’ye** çıkarırsan periyot ve sönüm oranı kaç katına çıkar ya da iner? (KD aynı kalıyor.)', {
      solution: ['ω = √(v·c·KP): KP 4 katına çıkınca ω √4 = 2 katına çıkar.', 'T = 2π/ω: periyot yarıya iner.', 'ζ = KD’·v·c/(2ω): pay aynı, payda 2 katı; ζ yarıya iner.', 'KP’yi büyütmek salınımı söndürmez, hızlandırır.'],
      answer: 'Periyot 0,5 katı, sönüm oranı 0,5 katı',
      verify: [[N17_T(20) / N17_T(5), 0.5, 0.001], [N17_ZETA(90, 20, N17_TD) / N17_ZETA(90, 5, N17_TD), 0.5, 0.001]],
    }),
    Q('hesap', 3, 'KP = 3 seçtin ve sönüm oranı **0,7** olsun istiyorsun. Döngü süresi 20,8 ms, v·c ≈ 2,82. KD kaç olmalı? 1 cm’lik okuma basamağı kaç PWM’lik darbe üretir?', {
      given: ['ζ = KD’·v·c/(2ω)', 'KD’ = KD·T_d/10'],
      solution: [`ω = √(2,82 · 3) ≈ ${f(N17_W(3), 2)} rad/s.`, `KD’ = 2 · 0,7 · ${f(N17_W(3), 2)} / 2,82 ≈ ${f((1.4 * N17_W(3)) / (N17_V * N17_C), 2)} PWM·s/cm.`, `KD = 10 · KD’ / 0,0208 ≈ ${f(N17_KD, 0)}.`, `Basamak: KD / 10 ≈ ${f(N17_KD / 10, 0)} PWM, ±55 sınırının üstünde: çıkış her basamakta doyar. Ölçümü süzmeden bu sönüme ulaşamazsın.`],
      answer: `KD ≈ ${f(N17_KD, 0)}; basamak ≈ ${f(N17_KD / 10, 0)} PWM`,
      verify: [[N17_KD, (14 * Math.sqrt(3 / 2.82)) / 0.0208, 0.01]],
    }),
    Q('hesap', 2, 'Dış köşede robotun merkezi köşe noktasının çevresinde **26 cm** yarıçapla dönsün istiyorsun. Tekerlek açıklığı 13 cm ise dış tekerin hızı iç tekerin kaç katı olmalı?', {
      given: ['v = ω·R; dış teker R + b/2, iç teker R − b/2'],
      solution: ['İki teker aynı açısal hızla döner, yarıçapları farklıdır.', `Dış: 26 + 6,5 = 32,5 cm; iç: 26 − 6,5 = 19,5 cm.`, `Oran = 32,5 / 19,5 ≈ ${f(N17_RATIO, 2)}.`, 'Koddaki (165, 72) çifti bundan daha dar bir kavis ister; robot köşeyi döndükçe yarıçap küçülür.'],
      answer: `≈ ${f(N17_RATIO, 2)} kat`,
      verify: [[N17_RATIO, 5 / 3, 0.001]],
    }),
    Q('yorum', 2, `KD’yi 0’dan 850’ye kadar artırarak ölçülen sapmalar: 0 → ${f(OLC.duvar.rms[0], 1)}, 90 → ${f(OLC.duvar.rms[90], 1)}, 300 → ${f(OLC.duvar.rms[300], 1)}, 600 → ${f(OLC.duvar.rms[600], 1)}, 850 → ${f(OLC.duvar.rms[850], 1)} cm. Sayılar önce küçülüp sonra büyüyor. Neden?`, {
      solution: ['0’dan 600’e kadar sönüm oranı artar: dalga daha çabuk söner, sapma küçülür.', 'Sonar tam sayı cm okur. Türev bu yüzden 0 ya da ±1 cm’dir, arası yoktur. KD = 850’de bir basamak 85 PWM eder ve çıkış ±55 sınırına çarpar.', 'Bu sert darbeler robotu her basamakta savurur. Denetleyici artık gerçek yaklaşma hızına değil, yuvarlama gürültüsüne tepki verir.'],
      answer: 'Küçük KD’de sönüm yetmez, büyük KD’de ölçümün basamakları büyür. En iyi değer aradadır.',
    }),
    Q('yorum', 2, 'Bir arkadaşın dalları şu sırayla yazdı: önce `if (sag > 45) sağa kavis`, sonra `else if (on < 26) sola dön`. Robot tek başına duran düz bir duvarın sonunda sorunsuz döndü, ama bir köşede çarptı. Hangi köşe düzeninde çarpar, nasıl düzelir?', {
      hint: 'İki koşulun aynı anda doğru olduğu yeri düşün.',
      solution: ['İki koşul aynı anda doğruysa yalnız üstteki dal çalışır.', 'Sağdaki duvar bitmiş (sağ > 45) ama önde başka bir duvar varsa (ön < 26) robot sağa kavis yapar ve öndeki duvara sürtünür.', 'Çarpmayı önleyen koşul en üstte olmalı: önce `on < 26`, sonra `sag > 45`.'],
      answer: 'Sağı boşalmış, önü kapalı yerde çarpar; ön denetimi en üste al.',
    }),
    Q('kod', 2, 'Duvar izleyen robotun `loop()` işlevinde üç durumu seçen bölümü yaz: iç köşe, dış köşe ve PD. PD’nin çıkışını sınırla.', {
      given: ['`mesafe(TRIG, ECHO)` cm döndürür', 'HEDEF 20, KP 5, KD 600, HIZ 140'],
      solution: ['Ölç: `long on = mesafe(T_ON, E_ON); long sag = mesafe(T_SAG, E_SAG);`', 'Durumlar: `if (on < 26) { motorlar(-120, 120); onceki = 0; } else if (sag > 45) { motorlar(165, 72); onceki = 0; } else { float hata = sag - HEDEF; float turev = hata - onceki; onceki = hata; int duz = constrain(KP * hata + KD * turev / 10, -55, 55); motorlar(HIZ + duz, HIZ - duz); }`', '`onceki` yalnız PD dalında güncellenir; köşe dallarında sıfırlanır ki bayat değer kalmasın.', '`constrain` olmadan büyük hatada bir teker geri döner ve robot yerinde savrulur.'],
      answer: 'Üç dallı if / else if / else; PD son dalda, çıkışı ±55 ile sınırlı.',
    }),
    Q('kod', 2, 'Sonar ara sıra tek bir yanlış büyük değer döndürüyor (yankı kaçıyor) ve robot düz duvarda birden sağa kıvrılıyor. Dış köşeye ancak art arda üç büyük okumadan sonra karar veren kodu yaz.', {
      solution: ['Sayaç tut: `static int bos = 0; if (sag > 45) bos++; else bos = 0;`', 'Koşulu değiştir: `else if (bos >= 3) { motorlar(165, 72); onceki = 0; }`', 'Bir ya da iki büyük okumada PD’ye bu değeri verme: `else if (sag <= 45) { … PD … }`. Böylece robot son komutla devam eder.', 'Üç okuma ≈ 63 ms sürer; robot bu sürede yaklaşık 3 cm ilerler, köşe için önemsizdir.'],
      answer: 'Büyük okumaları say, üçüncüde köşe kararı ver, aradakileri PD’ye sokma.',
    }),
    Q('tasarim', 3, 'Koridorda sağ duvarı 15 cm’den izleyecek bir temizlik robotu tasarla. Robotun hızı 30 cm/s olacak. Sensör yerleşimini, durumları ve sırasını, kazanç seçim yöntemini ve ölçüm gürültüsüne karşı önlemini yaz.', {
      solution: ['Sensörler: önde bir sonar, sağ yanda bir sonar ya da kızılötesi mesafe sensörü. Yan sensör merkezin önüne konursa robot dönüşü daha erken görür.', 'Hedef: gövde payını hesapla. 15 cm’lik okuma + sensörün yanal konumu − gövde yarıçapı > 5 cm kalmalı.', 'Durumlar, öncelik sırasıyla: önü kapalı → sola dön; duvar bitti (art arda üç okuma) → kavis; düz → PD.', 'Kazanç: önce KP’yi istenen dalga periyoduna göre seç (ω = √(v·c·KP)), sonra ζ ≈ 0,5–0,7 için KD’yi hesapla. Hız düştüğü için v küçüktür; aynı KP daha uzun periyot verir.', 'Gürültü: ortanca süzgeci, KD’nin basamak etkisini denetle (KD/10 PWM sınırın altında kalsın). Sonra düz bir duvarda sapmayı ölç ve düzelt.', 'Değerlendirme: durum sırası, gövde payı hesabı, kazancın hesaptan başlaması ve ölçümle doğrulanması.'],
      answer: 'Ön + yan sensör, öncelikli üç durum, hesapla seçilmiş KP ve KD, süzülmüş ölçüm, düz duvarda doğrulama.',
    }),
  ],
};

// ==================================================================== 20.18 Yamuk hız profili
const P18_BR = (v, a) => (v * v) / (2 * a); // fren yolu (cm)
const P18_T = (d, v, a) => d / v + v / a;
const P18_A = (mu) => (mu * 0.8 - 0.03) * G * 100; // cm/s²
const P18_TRI = Math.sqrt(60 * 30); // üçgen profil tepe hızı: a = 60, D = 30
const P18_NEED = (N_I * RL * 255) / (VB - (0.36 / RW) * KE); // 36 cm/s için PWM (vAt'in tersi)
const P18_LEAD = (45 + 2.75 * 36 - P18_NEED) / 9;
const P18_ANG = 200; // açısal ivme (°/s²)
const P18_W = 120; // en büyük açısal hız (°/s)

const L_PROFIL = {
  id: 'l20-profil',
  intro: [
    { h: 'Üç bölümlü hız eğrisi' },
    { p: 'Robot bir anda hızlanamaz ve bir anda duramaz. Yamuk profil hızı üç bölümde planlar: sabit ivmeyle hızlan, sabit hızla git, sabit ivmeyle yavaşla. Hız–zaman grafiğinde yol, eğrinin altındaki alandır.' },
    { formula: 'x_fren = v² / (2a) &nbsp;&nbsp; T = D / v + v / a &nbsp;&nbsp; v = √(2·a·x)', where: 'D: toplam yol, v: en büyük hız, a: ivme. D < v²/a ise profil üçgendir ve tepe hızı √(a·D) olur' },
    { h: 'Döngüde plan' },
    { code: 'if (kalan <= planHiz * planHiz / (2 * IVME)) planHiz -= IVME * dt;\nelse if (planHiz < VMAX) planHiz += IVME * dt;\nplanYol += planHiz * dt;' },
    { p: 'Kalan yol fren yoluna inince hız azaltılır. Motorlara giden PWM iki parçadır: hıza göre **ileri besleme** (KS + KV · planHiz) ve planla ölçüm arasındaki **konum hatası** (KP · fark).' },
    { h: 'İki sınır' },
    { p: `Lastiğin verebildiği kuvvet sürtünmeyle sınırlıdır. Ağırlığın %80’i tahrik tekerleklerindedir, yuvarlanma direnci %3’tür: a_max = (μ · 0,8 − 0,03) · g. Cilalı zeminde (μ = 0,32) ≈ ${f(P18_A(0.32), 0)} cm/s² eder. Üstüne çıkınca tekerlek döner ama gövde geride kalır; enkoder gidilmeyen yolu sayar.` },
    { p: 'İleri besleme fazlaysa robot planın önünde gider: fark = (ff − gereken PWM) / KP. Yavaş frende bu fark erir, sert frende robot çizgiyi aşar.' },
    { table: { head: ['Ayar', 'ölçülen durma hatası'], rows: [['profil yok', `+${f(OLC.profil.ani.err, 1)} cm`], ['İVME 45, KS 45', `+${f(OLC.profil.i45.err, 1)} cm`], ['İVME 100, KS 45', `+${f(OLC.profil.i100.err, 1)} cm`], ['İVME 100, KS 10', `+${f(OLC.profil.k10i100.err, 1)} cm`]] } },
    { recap: ['Fren yolu hızın karesiyle büyür.', 'Kalan yol fren yoluna inince frene başla.', 'İvme sürtünme sınırının altında kalmalı.', 'Planın önünde ya da arkasında gitmek ileri beslemeyle düzelir.'] },
  ],
  questions: [
    Q('kavram', 1, 'Hız–zaman grafiğinde robotun gittiği yolu nasıl okursun? Yamuk profilde fren yolunun neden v²/(2a) olduğunu şekilden çıkar.', {
      solution: ['Çok kısa bir sürede yol = hız · süre, yani ince bir dikdörtgenin alanıdır. Bütün dilimleri toplayınca yol, eğrinin altındaki alan olur.', 'Fren bölümü bir üçgendir: tabanı v/a (durma süresi), yüksekliği v.', 'Alan = (v/a) · v / 2 = v² / (2a).'],
      answer: 'Yol eğrinin altındaki alandır; fren üçgeninin alanı v²/(2a) eder.',
    }),
    Q('hesap', 1, 'Robot **60 cm/s** gidiyor ve **90 cm/s²** ile yavaşlayabiliyor. Fren yolu ve durma süresi kaçtır?', {
      solution: ['Fren yolu: 60² / (2 · 90) = 3600 / 180 = 20 cm.', `Süre: 60 / 90 ≈ ${f(60 / 90, 2)} s.`, 'Denetim: ortalama hız 30 cm/s · 0,67 s = 20 cm.'],
      answer: `20 cm, ≈ ${f(60 / 90, 2)} s`,
      verify: [[P18_BR(60, 90), 30 * (60 / 90), 0.001]],
    }),
    Q('hesap', 2, 'Yol 300 cm, VMAX = 50 cm/s, ivme 40 cm/s². Görev kaç saniye sürer? İvmeyi iki katına çıkarmak kaç saniye kazandırır?', {
      given: ['T = D/v + v/a'],
      solution: [`T = 300/50 + 50/40 = 6 + 1,25 = ${f(P18_T(300, 50, 40), 2)} s.`, `İvme 80: T = 6 + 0,625 = ${f(P18_T(300, 50, 80), 2)} s.`, `Kazanç ${f(P18_T(300, 50, 40) - P18_T(300, 50, 80), 2)} s. Uzun yolda sürenin çoğu D/v terimindedir; ivmeyi zorlamak az şey kazandırır.`],
      answer: `${f(P18_T(300, 50, 40), 2)} s; kazanç ≈ ${f(P18_T(300, 50, 40) - P18_T(300, 50, 80), 2)} s`,
      // bağımsız yol: üç bölümün süreleri ayrı ayrı
      verify: [[P18_T(300, 50, 40), 2 * (50 / 40) + (300 - 2 * P18_BR(50, 40)) / 50, 0.001], [P18_T(300, 50, 80), 2 * (50 / 80) + (300 - 2 * P18_BR(50, 80)) / 50, 0.001]],
    }),
    Q('hesap', 2, 'Yol yalnız **30 cm**, ivme 60 cm/s², VMAX = 60 cm/s. Robot VMAX’a ulaşır mı? Tepe hızı ve toplam süre kaçtır?', {
      hint: 'Hızlanma ve fren yollarının toplamını yolla karşılaştır.',
      solution: ['VMAX için gereken yol: v²/a = 3600 / 60 = 60 cm. 30 cm’den büyük, robot 60 cm/s’e ulaşamaz.', `Profil üçgendir: yolun yarısında (15 cm) tepe hızı v = √(2 · 60 · 15) = √1800 ≈ ${f(P18_TRI, 1)} cm/s.`, `Süre: 2 · v/a = 2 · ${f(P18_TRI, 1)} / 60 ≈ ${f((2 * P18_TRI) / 60, 2)} s.`],
      answer: `Ulaşamaz; tepe ≈ ${f(P18_TRI, 1)} cm/s, süre ≈ ${f((2 * P18_TRI) / 60, 2)} s`,
      verify: [[P18_TRI, 42.43, 0.002], [(P18_TRI / 2) * ((2 * P18_TRI) / 60), 30, 0.001]],
    }),
    Q('hesap', 2, 'Islak fayansta μ = 0,2. Robotun ağırlığının %80’i tahrik tekerleklerinde, yuvarlanma direnci ağırlığın %3’ü. Tekerlek kaymadan en çok hangi ivmeyi verebilir? 45 cm/s²’lik profil bu zeminde güvenli mi?', {
      solution: [`a_max = (0,2 · 0,8 − 0,03) · 981 = 0,13 · 981 ≈ ${f(P18_A(0.2), 0)} cm/s².`, `Planın ivmesi 45 cm/s², sınırın %${f((100 * 45) / P18_A(0.2), 0)}’i kadar.`, 'Kâğıt üzerinde güvenli. Yine de robot planı yakalamak için kısa süre daha hızlı ivmelenir; payı bu yüzden geniş tut.'],
      answer: `≈ ${f(P18_A(0.2), 0)} cm/s²; 45 cm/s² güvenli`,
      verify: [[P18_A(0.2), 0.13 * 981, 0.001]],
    }),
    Q('hesap', 3, `Kodda ff = 45 + 2,75 · v ve KP = 9. Robot **36 cm/s** giderken motorların gerçekten istediği PWM ≈ ${f(P18_NEED, 0)}. Robot planın kaç cm önünde gider? Bu farkı sıfırlamak için KS kaç olmalı?`, {
      given: ['Sabit hızda ff − KP · fark = gereken PWM'],
      solution: [`ff = 45 + 2,75 · 36 = ${f(45 + 2.75 * 36, 0)} PWM.`, `fark = (${f(45 + 2.75 * 36, 0)} − ${f(P18_NEED, 0)}) / 9 ≈ ${f(P18_LEAD, 1)} cm.`, `Sıfırlamak için KS = ${f(P18_NEED, 0)} − 99 ≈ ${f(P18_NEED - 99, 0)}.`, 'KS’yi bu kadar düşürünce çok yavaş hızlarda PWM motoru döndürmeye yetmeyebilir; durma hatasını yeniden ölç.'],
      answer: `≈ ${f(P18_LEAD, 1)} cm önde; KS ≈ ${f(P18_NEED - 99, 0)}`,
      verify: [[P18_LEAD, (45 + 99 - P18_NEED) / 9, 0.001], [vAt(P18_NEED), 36, 0.001]],
    }),
    Q('hesap', 2, 'Aynı profili yerinde dönüşe uyguluyorsun: 90° dönülecek, en büyük açısal hız **120 °/s**, açısal ivme **200 °/s²**. Frene kaç derece kala başlanır, dönüş kaç saniye sürer?', {
      solution: [`Fren açısı: 120² / (2 · 200) = 14400 / 400 = ${f(P18_BR(P18_W, P18_ANG), 0)}°.`, `Hızlanma da 36° ister; toplam 72° < 90°, profil yamuktur.`, `T = 90/120 + 120/200 = 0,75 + 0,6 = ${f(P18_T(90, P18_W, P18_ANG), 2)} s.`],
      answer: `${f(P18_BR(P18_W, P18_ANG), 0)}° kala; ${f(P18_T(90, P18_W, P18_ANG), 2)} s`,
      verify: [[P18_BR(P18_W, P18_ANG), 36, 0.001], [P18_T(90, P18_W, P18_ANG), 2 * 0.6 + 18 / 120, 0.001]],
    }),
    Q('turetme', 2, 'Sabit ivme için v = √(2·a·x) bağıntısını iki yoldan türet: bir kez ortalama hızdan, bir kez enerjiden.', {
      solution: ['Ortalama hız: durma süresi t = v/a, ortalama hız v/2. Yol x = (v/2)(v/a) = v²/(2a), buradan v = √(2ax).', 'Enerji: robotun kinetik enerjisi m·v²/2, frenin yaptığı işe eşittir: F · x = m·a·x.', 'm·v²/2 = m·a·x → v² = 2·a·x. Kütle sadeleşir.'],
      answer: 'İki yol da v² = 2·a·x verir.',
    }),
    Q('yorum', 2, `Ölçümler: İVME 45, KS 10 ile robot çizgiden **${f(-OLC.profil.k10.err, 1)} cm önce** durdu; İVME 100, KS 10 ile çizgiyi **${f(OLC.profil.k10i100.err, 1)} cm** aştı. Aynı KS ile sonucun işareti neden değişir?`, {
      solution: ['Yavaş frende planlanan hız uzun süre küçük kalır. ff = 10 + 2,75·v bu hızlarda motorun dönmesi için gereken PWM’in çok altındadır; robot plan bitmeden durur.', 'Durduktan sonra konum hatası 3 cm’de kalır: PWM = 10 + 9 · 3 = 37, robotu yeniden kaldıramaz.', 'Sert frende düşük hızlardan çabuk geçilir; robot atıl hareketle ilerler ve çizgiyi biraz aşar.'],
      answer: 'Yavaş frende robot düşük PWM’de takılır, sert frende kayıp ilerler. KS tek bir ivmeye göre ayarlanmıştır.',
    }),
    Q('kod', 2, 'Yamuk profilin plan bölümünü yaz: her döngüde `planHiz` ve `planYol` güncellensin. Sonra aynı kodu, kısa yolda üçgen profil verecek mi diye gözden geçir.', {
      given: ['YOL, VMAX, IVME sabitleri; dt saniye'],
      solution: ['Kalan yol: `float kalan = YOL - planYol;`', 'Karar: `if (kalan <= planHiz * planHiz / (2 * IVME)) planHiz -= IVME * dt; else if (planHiz < VMAX) planHiz += IVME * dt;`', 'Sınır ve toplam: `planHiz = constrain(planHiz, 0, VMAX); planYol += planHiz * dt;`', 'Kısa yolda fren koşulu VMAX’a ulaşmadan doğru olur; ek kod gerekmeden üçgen profil çıkar.'],
      answer: 'Üç satırlık plan; fren koşulu önce denetlendiği için kısa yolda kendiliğinden üçgen olur.',
    }),
    Q('tasarim', 3, 'Su bardağı taşıyan bir robot tasarla: 150 cm gidip duracak, bardaktaki su 1 m/s²’den büyük ivmede dökülüyor. Zemin parke (μ ≈ 0,5). İvmeyi, hızı, toplam süreyi ve sonucu nasıl doğrulayacağını yaz.', {
      solution: [`Sınırlar: su 100 cm/s², zemin (0,5 · 0,8 − 0,03) · 981 ≈ ${f(P18_A(0.5), 0)} cm/s². Belirleyici olan su.`, 'Pay bırak: a = 50 cm/s². Robot planı yakalarken kısa süre daha hızlı ivmelenir.', `Hız: 40 cm/s seçilirse fren yolu 16 cm, T = 150/40 + 40/50 = ${f(P18_T(150, 40, 50), 2)} s.`, 'Kalkışta PWM’i ölü bölgenin üstünden başlatma: ani sıçrama suyu döker. İleri beslemeyi ölçerek ayarla.', 'Doğrulama: MPU6050 ile ileri ivmeyi kaydet, en büyük değer 100 cm/s²’yi geçmesin; durma hatasını cetvelle ölç.', 'Değerlendirme: iki sınırın karşılaştırılması, pay, süre hesabı, ölçümle doğrulama.'],
      answer: `Örnek: a = 50 cm/s², v = 40 cm/s, T ≈ ${f(P18_T(150, 40, 50), 1)} s; ivme MPU6050 ile doğrulanır.`,
      verify: [[P18_T(150, 40, 50), 4.55, 0.001]],
    }),
  ],
};

// ==================================================================== 20.19 Izgara
const Z19 = OLC.izgara;
const MANH = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
const COMB = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };
const Z19_T = (n, d, w) => 0.8 + n * Z19.blok + d * Z19.donus + w * 0.6; // s
const Z19_WN = (N_I * RL * 255) / (VB - ((9 / 0.2 / 100) / RW) * KE); // 0,2 s'de 9 cm için PWM
const Z19_DIAG = 40 * Math.hypot(3, 1); // kuş uçuşu (cm)

const L_IZGARA = {
  id: 'l20-izgara',
  intro: [
    { h: 'Konum iki sayaçtır' },
    { p: 'Zemindeki çizgiler yol, kesişimleri **kavşak**tır. Robot çizgiyi izler; beş sensörden en az üçü siyah olunca bir kavşağa varmıştır ve yönüne göre x ya da y’yi bir artırır ya da azaltır. Her kavşak konumu yeniden kesinleştirir, hata birikmez.' },
    { h: 'Yön aritmetiği' },
    { table: { head: ['yon', 'yön', 'kavşakta'], rows: [['0', 'kuzey', 'y++'], ['1', 'doğu', 'x++'], ['2', 'güney', 'y−−'], ['3', 'batı', 'x−−']] } },
    { formula: 'sağa: (yon + 1) % 4 &nbsp;&nbsp; sola: (yon + 3) % 4 &nbsp;&nbsp; f = (h − yon + 4) % 4', where: 'h: gidilecek yön; f = 0 düz, 1 sağa, 2 geri, 3 sola' },
    { p: '% bölmenin kalanıdır. C’de eksi sayının kalanı eksidir ((0 − 1) % 4 = −1); bu yüzden −1 yerine +3 yazılır ya da farka 4 eklenir.' },
    { h: 'Yol ve süre' },
    { formula: 'aralık = |Δx| + |Δy| &nbsp;&nbsp; T ≈ 0,8 + ' + f(Z19.blok) + ' · N + ' + f(Z19.donus) + ' · dönüş + 0,6 · bekleme', where: 'N: aralık sayısı (40 cm). Sayılar simülasyonda ölçüldü (HIZ = 130, her kavşakta duruş)' },
    { p: `Robot kavşaklarda durmazsa bir aralık ${f(Z19.akiciBlok)} s’ye iner. Bütün görev ${f(Z19.sure, 1)} s yerine ${f(Z19.akici, 1)} s sürer.` },
    { recap: ['Kavşak: üç ve üstü siyah sensör.', 'Yön 0–3 arasında kalır; dönüş, % 4 ile toplamadır.', 'En kısa yol |Δx| + |Δy| aralıktır; dönüş sayısı süreyi değiştirir.', 'Kaçan bir kavşak sonraki bütün koordinatları bozar.'] },
  ],
  questions: [
    Q('kavram', 1, 'Izgarada gezen robotun konum hatası neden enkoder odometrisindeki gibi büyümez? Hangi olay bu yöntemi tamamen bozar?', {
      solution: ['Odometride her adımın küçük hatası toplama eklenir; yol uzadıkça belirsizlik büyür.', 'Izgarada her kavşak bilinen bir noktadır. Robot oraya varınca önceki kayma silinir, konum yine tam sayıdır.', 'Bir kavşak kaçırılır ya da iki kez sayılırsa sayaç kayar. Sonraki her koordinat yanlış olur ve robot bunu fark etmez.'],
      answer: 'Her kavşak konumu sıfırdan kesinleştirir; yöntemi bozan şey yanlış saymaktır.',
    }),
    Q('hesap', 1, 'Robot (1,2)’de ve **kuzeye** (0) bakıyor. Sırayla: sağa dön, 2 kavşak git, sağa dön, 1 kavşak git, sola dön. Son koordinat ve yön nedir?', {
      solution: ['Sağa: (0 + 1) % 4 = 1, doğu. İki kavşak: x = 3 → (3,2).', 'Sağa: (1 + 1) % 4 = 2, güney. Bir kavşak: y = 1 → (3,1).', 'Sola: (2 + 3) % 4 = 1, doğu.'],
      answer: '(3,1), yönü doğu (1)',
      verify: [[(0 + 1 + 1 + 3) % 4, 1, 0.001]],
    }),
    Q('hesap', 1, 'Robot (4,3)’ten (1,0)’a gidecek. Kaç aralık ve kaç cm yol alır? Kuş uçuşu uzaklık kaç cm’dir? (Aralık 40 cm)', {
      solution: ['Aralık: |1 − 4| + |0 − 3| = 3 + 3 = 6, yol 6 · 40 = 240 cm.', `Kuş uçuşu: 40 · √(3² + 3²) = 40 · 4,24 ≈ ${f(40 * Math.hypot(3, 3), 0)} cm.`, `Izgara yolu ${f(240 / (40 * Math.hypot(3, 3)), 2)} kat uzundur; 45°’lik hedefte bu oran en büyük değerini (√2) alır.`],
      answer: `6 aralık, 240 cm; kuş uçuşu ≈ ${f(40 * Math.hypot(3, 3), 0)} cm`,
      verify: [[MANH([4, 3], [1, 0]) * 40, 240, 0.001], [240 / (40 * Math.hypot(3, 3)), Math.SQRT2, 0.001]],
    }),
    Q('hesap', 2, `Robot (0,0)’dan doğuya bakarak başlıyor, (2,3)’e uğrayıp (0,0)’a dönüyor. “Önce x, sonra y” kuralıyla dönüş sayısını ve süreyi bul. (Bir aralık ${f(Z19.blok)} s, bir dönüş ${f(Z19.donus)} s, hedefte 0,6 s bekleme, ilk kavşağa 0,8 s)`, {
      given: ['İkinci bacakta önce batıya, sonra güneye gidilir'],
      solution: ['Aralık: 5 + 5 = 10.', 'Dönüşler: doğudan kuzeye 1, (2,3)’te kuzeyden batıya 1, batıdan güneye 1; toplam 3.', `T = 0,8 + 10 · ${f(Z19.blok)} + 3 · ${f(Z19.donus)} + 0,6 ≈ ${f(Z19_T(10, 3, 1), 1)} s.`],
      answer: `3 dönüş, ≈ ${f(Z19_T(10, 3, 1), 1)} s`,
      verify: [[Z19_T(10, 3, 1), 0.8 + 11.2 + 2.01 + 0.6, 0.01]],
    }),
    Q('hesap', 2, '(0,0)’dan (4,3)’e kaç farklı en kısa yol vardır? Bunlardan kaçı yalnız **bir** dönüş içerir?', {
      hint: '4 doğu ve 3 kuzey adımını kaç farklı sıraya dizebilirsin?',
      solution: ['Toplam 7 adım; hangi 3’ünün kuzey olduğunu seçmek yeter: C(7,3).', `C(7,3) = 7·6·5 / (3·2·1) = ${COMB(7, 3)}.`, 'Tek dönüşlü yollar: önce bütün doğu, sonra bütün kuzey; ya da tersi. 2 yol.'],
      answer: `${COMB(7, 3)} yol; 2’si tek dönüşlü`,
      verify: [[COMB(7, 3), COMB(6, 2) + COMB(6, 3), 0.001]],
    }),
    Q('hesap', 3, 'Çizgi dizisi tekerlek ekseninin 9 cm önünde. Kavşağı gördükten sonra ekseni kavşağa getirmek için **200 ms** düz gitmek istiyorsun. Robotun hızı kaç cm/s, PWM yaklaşık kaç olmalı?', {
      given: [`Düz gidiş: v = (V_pil − I·R·255/PWM) / Ke · r, I ≈ ${f(N_I, 3)} A, R = ${f(RL, 1)} Ω, Ke ≈ ${f(KE, 3)} V·s/rad, r = 3,3 cm`],
      solution: ['v = 9 / 0,2 = 45 cm/s.', `ω = 0,45 / 0,033 ≈ ${f(0.45 / RW, 1)} rad/s; geri EMF = ${f(KE, 3)} · ${f(0.45 / RW, 1)} ≈ ${f((0.45 / RW) * KE, 2)} V.`, `PWM = 255 · I·R / (7,4 − ${f((0.45 / RW) * KE, 2)}) = 255 · ${f(N_I * RL, 2)} / ${f(VB - (0.45 / RW) * KE, 2)} ≈ ${f(Z19_WN, 0)}.`, 'Projedeki 130 PWM ve 210 ms bu hesaba yakındır.'],
      answer: `45 cm/s, PWM ≈ ${f(Z19_WN, 0)}`,
      verify: [[vAt(Z19_WN), 45, 0.002]],
    }),
    Q('yorum', 2, 'Seri monitörde şu satırlar var: `(2,0) (3,0) (2,0) (1,0) (0,0) (-1,0)`. Robot gerçekte (3,0)’da sola dönüp kuzeye gitti. Yön değişkeni kaç olmuş, hangi satır yanlış?', {
      solution: ['(3,0)’dan sonra x azalıyor: kod batı dalını çalıştırıyor.', 'Batı dalı `else x--` 0, 1 ve 2 dışındaki her değerde çalışır. yon 1 idi, sola dönüşte `yon = yon + 3` ile 4 olmuş.', 'Düzeltme: `yon = (yon + 3) % 4;` sonucu 0 yapar ve y artar.'],
      answer: 'yon = 4 olmuş; sola dönüşte % 4 eksik.',
    }),
    Q('yorum', 3, `Duruşlar kaldırılınca bir aralık ${f(Z19.blok)} s’den ${f(Z19.akiciBlok)} s’ye indi. 120 ms’lik bekleme kalktı ama kazanç ${f((Z19.blok - Z19.akiciBlok) * 1000, 0)} ms. Fazlası nereden geliyor? 18 aralıklık görevde kazanç neden 18 kat olmadı?`, {
      solution: [`Bekleme 120 ms, kazanç ${f((Z19.blok - Z19.akiciBlok) * 1000, 0)} ms. Aradaki ${f((Z19.blok - Z19.akiciBlok) * 1000 - 120, 0)} ms yavaşlayıp yeniden hızlanmanın bedelidir.`, `18 · ${f(Z19.blok - Z19.akiciBlok)} ≈ ${f(18 * (Z19.blok - Z19.akiciBlok), 1)} s beklenirdi; ölçülen kazanç ${f(Z19.sure - Z19.akici, 1)} s.`, 'Dönüşten önceki 7 kavşakta duruş korunur, hedeflerde de zaten beklenir. Kazanç yalnız düz geçilen kavşaklarda vardır.', `Düz geçilen kavşak sayısı yaklaşık ${f((Z19.sure - Z19.akici) / (Z19.blok - Z19.akiciBlok), 0)} çıkar.`],
      answer: 'Fazlası ivmelenme süresidir; dönüş ve hedef kavşaklarında duruş sürdüğü için kazanç her kavşakta görülmez.',
    }),
    Q('kod', 2, 'Koordinatı yöne göre değiştiren dört dallı `if` zincirini iki küçük diziyle tek satıra indir. Dizilerin değerlerini yaz.', {
      hint: 'dx[1] = 1 doğuya bir adım demektir.',
      solution: ['Diziler: `const int DX[] = {0, 1, 0, -1}; const int DY[] = {1, 0, -1, 0};`', 'Kavşakta: `x += DX[yon]; y += DY[yon];`', '`yon` 4 olursa dizinin dışından okunur ve sonuç belirsizdir. Bu yüzden % 4 burada daha da önemlidir.'],
      answer: '`x += DX[yon]; y += DY[yon];` ile DX = {0,1,0,−1}, DY = {1,0,−1,0}',
    }),
    Q('kod', 2, '`yoneDon(int h)` işlevini yaz: en az dönüşle h yönüne dönsün. Sağa ve sola 90° dönen `saga()` ve `sola()` hazır; ikisi de `yon` değişkenini günceller.', {
      solution: ['Fark: `int f = (h - yon + 4) % 4;`', 'Sola bir dönüş yetiyorsa: `if (f == 3) { sola(); return; }`', 'Gerisi: `while (yon != h) saga();` f = 1’de bir, f = 2’de iki kez döner; f = 0’da hiç çalışmaz.'],
      answer: 'f hesapla; 3 ise sola, değilse hedef yöne dek sağa.',
    }),
    Q('tasarim', 3, 'Bir kütüphane robotu 6 × 10 kavşaklı ızgarada kitap taşıyacak. Kavşak kaçırmayı yakalayan ve robotu yeniden doğru konuma getiren bir yöntem tasarla. Hangi sensörü nereye koyarsın, hata bulununca ne yaparsın?', {
      solution: ['Beklenti denetimi: enkoderle iki kavşak arasını ölç. 40 cm’den çok (örneğin 48 cm) gidildiyse kavşak kaçmıştır; 30 cm’den azsa aynı kavşak iki kez sayılmıştır.', 'Kesin işaret: bazı kavşaklara RFID kart ya da karekod koy. Kart (x, y) değerini verir ve sayaç ona eşitlenir.', 'Hata bulununca: dur, geri dönüp en yakın çizgiyi bul, işaretli bir kavşağa git ve konumu oradan al.', 'Yön hatası için: her dönüşten sonra MPU6050 açısını 90°’nin katıyla karşılaştır.', 'Değerlendirme: hata nasıl fark ediliyor, konum nasıl yenileniyor, robot güvenli mi duruyor?'],
      answer: 'Enkoder beklentisi + seyrek kesin işaretler + durup en yakın işarete gitme.',
    }),
  ],
};

// ==================================================================== 20.22 Mikro fare
const F22 = OLC.fare;
const F22_T = (h, d) => h * F22.duz + d * F22.donus; // s
const F22_RAM = (n) => n * n * 2 + n * n * 2; // duvar + uzaklık (1'er bayt) + kuyruk (2 bayt)
/** Düzgün ızgarada (duvarsız) merkeze uzaklık. */
const F22_OPEN = (x, y) => Math.max(0, 2 - x, x - 3) + Math.max(0, 2 - y, y - 3);

const L_FARE = {
  id: 'l20-fare',
  intro: [
    { h: 'Uzaklık haritası' },
    { p: '**Taşma** (flood fill) hedefe 0 yazar, komşularına 1, onların komşularına 2 yazarak yayılır; duvardan geçmez. Yayılma bir kuyrukla sıraya konduğu için her hücreye yazılan ilk sayı en kısa hücre uzaklığıdır. Robot hep sayısı küçülen açık komşuya gider.' },
    { h: 'Duvar bitleri' },
    { table: { head: ['yön', 'bit değeri', 'karşısı'], rows: [['kuzey (0)', '1', 'güney'], ['doğu (1)', '2', 'batı'], ['güney (2)', '4', 'kuzey'], ['batı (3)', '8', 'doğu']] } },
    { code: 'duvar[x][y] |= 1 << d;            // duvar ekle\nif (duvar[x][y] & (1 << d)) …     // duvar var mı?' },
    { p: 'Duvar iki hücrenin ortak kenarıdır; komşunun karşı biti de yazılır: `(d + 2) % 4`.' },
    { h: 'Keşif' },
    { p: 'Görülmemiş kenar **açık** sayılır (iyimser harita). Robot her hücrede duvarları görür, haritaya yazar, taşmayı yeniden çalıştırır ve en küçük komşuya geçer. Gerçek uzaklık iyimser uzaklıktan küçük olamaz.' },
    { formula: 'T ≈ hücre · ' + f(F22.duz) + ' s + dönüş · ' + f(F22.donus) + ' s', where: 'keşif hızında (PWM 150) simülasyonda ölçülen değerler' },
    { p: `Bu labirentte keşif ${F22.h1} hücre ve ${f(F22.kesif, 1)} s, öğrenilen haritayla hızlı tur ${F22.h2} hücre ve ${f(F22.hizli, 1)} s sürdü.` },
    { recap: ['Kuyruk: ilk giren ilk çıkar; bu yüzden ilk yazılan sayı en kısadır.', 'Uzaklığı d olan hücrenin d − 1 olan açık komşusu vardır.', 'Yeni duvar görülünce harita baştan hesaplanır.', 'Dönüş, hücre kadar pahalıdır.'] },
  ],
  questions: [
    Q('kavram', 1, 'Mikro fare neden her yeni duvarda uzaklık haritasını baştan hesaplar? Yalnız bulunduğu hücrenin sayısını düzeltse ne olurdu?', {
      solution: ['Bir duvar yalnız iki hücreyi ayırır ama o kenardan geçen bütün yolları uzatır. Uzaktaki hücrelerin sayısı da değişebilir.', 'Yalnız kendi hücresini düzeltirse komşular eski, fazla iyimser sayıları taşır.', 'Robot bu yanlış küçük sayılara doğru gider ve aynı duvarın çevresinde dolanır.'],
      answer: 'Duvar uzak hücrelerin en kısa yolunu da değiştirebilir; kısmi düzeltme robotu yanlış yöne çeker.',
    }),
    Q('hesap', 1, 'Bir hücrenin kuzeyi, güneyi ve batısı kapalı. `duvar[x][y]` değeri kaçtır? Bu değer ile `1 << 1` için & işleminin sonucu nedir, ne anlama gelir?', {
      solution: ['Kuzey 1, güney 4, batı 8: 1 + 4 + 8 = 13.', '13 ikilik düzende 1101. Doğunun biti 2 = 0010.', '1101 & 0010 = 0000 = 0: doğu açıktır.'],
      answer: '13; & sonucu 0, doğu açık',
      verify: [[1 | 4 | 8, 13, 0.001], [(13 & 2) + 1, 1, 0.001]],
    }),
    Q('hesap', 1, 'Duvarlar henüz bilinmiyor. 6 × 6 labirentte hedef ortadaki dört hücre ((2,2), (3,2), (2,3), (3,3)). (5,0) ve (1,4) hücrelerine hangi sayılar yazılır?', {
      hint: 'Duvar yoksa uzaklık, en yakın hedef hücresine yatay ve dikey adım sayısıdır.',
      solution: ['(5,0): en yakın hedef (3,2). |5 − 3| + |0 − 2| = 4.', '(1,4): en yakın hedef (2,3). |1 − 2| + |4 − 3| = 2.'],
      answer: '(5,0) → 4, (1,4) → 2',
      verify: [[F22_OPEN(5, 0), 4, 0.001], [F22_OPEN(1, 4), 2, 0.001]],
    }),
    Q('hesap', 2, `İki yol var. A: 14 hücre, 4 dönüş. B: 11 hücre, 9 dönüş. Bir hücre ${f(F22.duz)} s, bir dönüş ${f(F22.donus)} s. Hangisi kısa sürer? Dönüş kaç saniyenin altına inerse B öne geçer?`, {
      solution: [`A: 14 · ${f(F22.duz)} + 4 · ${f(F22.donus)} ≈ ${f(F22_T(14, 4), 1)} s. B: 11 · ${f(F22.duz)} + 9 · ${f(F22.donus)} ≈ ${f(F22_T(11, 9), 1)} s.`, 'A daha hızlı.', `Eşitlik: 3 · ${f(F22.duz)} = 5 · t. Buradan t = ${f((3 * F22.duz) / 5)} s.`, `Dönüş ${f((3 * F22.duz) / 5)} s’den kısa olursa B kazanır.`],
      answer: `A (≈ ${f(F22_T(14, 4), 1)} s); sınır ≈ ${f((3 * F22.duz) / 5)} s`,
      verify: [[14 * F22.duz + (4 * 3 * F22.duz) / 5, 11 * F22.duz + (9 * 3 * F22.duz) / 5, 0.001]],
    }),
    Q('hesap', 2, 'Yarış labirenti 16 × 16 hücre. Duvar ve uzaklık dizileri birer bayt, kuyruk 256 `int` (2 bayt). Kaç bayt gerekir? 2048 baytlık Uno belleğinin yüzde kaçı eder? Kuyruğu `byte` yapabilir misin?', {
      solution: [`Duvar 256 + uzaklık 256 + kuyruk 512 = ${F22_RAM(16)} bayt.`, `${F22_RAM(16)} / 2048 = %${f((100 * F22_RAM(16)) / 2048, 0)}.`, 'Kuyruktaki sayı x · 16 + y, en çok 255’tir: bir bayta sığar. Kuyruk 256 bayta iner, toplam 768 bayt olur.'],
      answer: `${F22_RAM(16)} bayt, %${f((100 * F22_RAM(16)) / 2048, 0)}; evet, 768 bayta iner`,
      verify: [[F22_RAM(16), 1024, 0.001], [15 * 16 + 15, 255, 0.001]],
    }),
    Q('hesap', 3, 'n × n hücreli bir labirentte kaç **iç** kenar vardır? n = 6 ve n = 16 için bul. Keşifte robot her adımda en az bir yeni kenar öğrenmese bile neden sonsuza dek dolaşamaz?', {
      solution: ['Her satırda n − 1 dikey iç kenar, n satır: n(n − 1). Yatay kenarlar da aynı: toplam 2n(n − 1).', `n = 6: 2 · 6 · 5 = ${2 * 6 * 5}. n = 16: 2 · 16 · 15 = ${2 * 16 * 15}.`, 'Yeni duvar öğrenilmediği sürece harita değişmez ve robotun sayısı her adımda bir azalır: en çok sayı kadar adımda hedefe varır.', 'Yeni duvar öğrenilirse kalan bilinmeyen kenar sayısı azalır. Bu sayı sonludur, dolaşma da sonludur.'],
      answer: `2n(n − 1): ${2 * 6 * 5} ve ${2 * 16 * 15}; öğrenilecek duvar sayısı sonlu olduğu için keşif biter.`,
      verify: [[2 * 6 * 5, (6 * 6 * 4 - 4 * 6) / 2, 0.001], [2 * 16 * 15, (16 * 16 * 4 - 4 * 16) / 2, 0.001]],
    }),
    Q('turetme', 3, 'Kuyrukla yapılan taşmada bir hücreye yazılan ilk sayının en kısa uzaklık olduğunu göster.', {
      hint: 'Kuyruktaki hücrelerin sayılarının sırasına bak.',
      solution: ['Başta kuyrukta yalnız 0’lar var. 0’lar işlenirken arkaya yalnız 1’ler eklenir.', 'Genel olarak: önde d sayılılar varken arkaya yalnız d + 1 eklenir. Kuyruk hep küçükten büyüğe sıralıdır.', 'Bir hücre ilk kez d sayılı komşusundan yazılır ve d + 1 alır. Daha kısa bir yol olsaydı sayısı d − 1 ya da küçük bir komşusu olurdu; o komşu daha önce işlenir ve hücreyi daha önce yazardı.', 'Öyleyse ilk yazılan sayı en kısadır; `!= 255` denetimi de bu yüzden yeterlidir.'],
      answer: 'Kuyruk sayıları küçükten büyüğe işler; hücreye ilk ulaşan yol en kısa yoldur.',
    }),
    Q('yorum', 2, 'Seri monitör: `1,2 uzaklik 1`, `1,3 uzaklik 1`, `1,2 uzaklik 1`, `1,3 uzaklik 1` … Robot iki hücre arasında gidip geliyor. Kodda iki farklı hata bu görüntüyü verebilir. İkisini de yaz.', {
      solution: ['Uzaklık 1 hedefe bitişik demektir; ama robot hedefe geçemiyor. Arada duvar var ve taşma onu görmüyor.', 'Hata 1: `tasma()` içinde duvar denetimi yok, su duvardan geçiyor.', 'Hata 2: `duvarKoy` komşunun bitini yazmıyor. Taşma hedeften gelir ve kenarı hedef hücresinin tarafından denetler; orada duvar yazılı değildir.', 'İkisinde de sayı küçülmez, robot en iyi görünen iki hücre arasında kalır.'],
      answer: 'Taşmada duvar denetimi eksik ya da duvar yalnız bir hücreye yazılıyor.',
    }),
    Q('yorum', 2, `Hızlı turun PWM’i 200’den 255’e çıkınca süre ${f(F22.hizli, 1)} s’den ${f(F22.guvenli, 1)} s’ye indi: PWM %28 arttı, süre yalnız %${f((100 * (F22.hizli - F22.guvenli)) / F22.hizli, 0)} azaldı. Neden? Daha çok kazanmak için neyi değiştirirsin?`, {
      solution: ['Yolda 6 dönüş var; dönüş hızı PWM 150’dir ve değişmedi.', 'Robot her duruşa son 14 cm kala PWM 105’e iner; bu bölüm de değişmedi.', 'Yüksek hız yalnız uzun düzlüklerde işe yarar.', 'Kazanç için: dönüşleri yay çizerek geçmek, düzlükte yamuk hız profili kullanmak, taşmada dönüşe ceza vermek.'],
      answer: 'Sürenin çoğu dönüş ve yavaşlama bölümlerindedir; onları kısaltmak gerekir.',
    }),
    Q('kod', 2, '`duvarKoy(int x, int y, int d)` işlevini yaz: hücrenin d yönündeki duvarını işaretlesin, komşu labirentin içindeyse onun karşı duvarını da işaretlesin.', {
      given: ['`DX[] = {0,1,0,-1}`, `DY[] = {1,0,-1,0}`, `byte duvar[N][N]`'],
      solution: ['Kendi biti: `duvar[x][y] |= 1 << d;`', 'Komşu: `int a = x + DX[d], b = y + DY[d];`', 'Sınır denetimiyle: `if (a >= 0 && b >= 0 && a < N && b < N) duvar[a][b] |= 1 << ((d + 2) % 4);`', 'Sınır denetimi olmazsa kenar hücrede dizinin dışına yazılır ve başka değişkenler bozulur.'],
      answer: 'Kendi bitini yaz, komşu varsa (d + 2) % 4 bitini yaz.',
    }),
    Q('tasarim', 3, 'Mikro farenin keşif turunu yarış kurallarına göre geliştir: süre sınırı 10 dakika, en hızlı koşu puanlanıyor, robot istediği kadar tur atabilir. Keşfi ne zaman bitirirsin, hızlı koşunun yolunu nasıl seçersin?', {
      solution: ['Hedefe varınca (0,0)’ı yeni hedef yapıp geri dönerken de duvar öğren.', 'Durma ölçütü: iyimser haritadaki en kısa yol, yalnız gezilmiş hücrelerden geçen en kısa yola eşit olunca daha kısa yol kalmamıştır.', 'Hızlı koşuda uzaklığı hücre değil süre olarak hesapla: düz hücre ve dönüş için ayrı maliyet. Kuyruk yerine en küçüğü önce seçen bir sıra gerekir (Dijkstra).', 'Güvenlik: hızlı koşuda da duvarlara bak, beklenmedik duvarda dur ve haritayı güncelle.', 'Koşu koşu hızlan: her turda PWM’i biraz artır, çarpma olursa bir öncekine dön.', 'Değerlendirme: durma ölçütü, süreye dayalı yol seçimi, güvenlik, hız artırma planı.'],
      answer: 'Geri dönüşte de keşfet, iyimser yol ile bilinen yol eşitlenince dur, hızlı yolu süreye göre seç.',
    }),
  ],
};

// ==================================================================== 20.21 Saf takip
const K21 = (yana, L) => (2 * yana) / (L * L);
const FK21 = (k, v = 130) => (v * k * B) / 2;
const RT = OLC.rota;
const Q21_TH = rad(90);
const Q21_YANA = -Math.sin(Q21_TH) * -6 + Math.cos(Q21_TH) * 20; // θ = 90°, dx = −6, dy = 20
const Q21_L = Math.hypot(6, 20);

const L_ROTA = {
  id: 'l20-rota',
  intro: [
    { h: 'İlerideki noktaya bak' },
    { p: 'Zeminde sensörün göreceği bir çizgi yoktur. Robot konumunu (x, y, θ) enkoder ve jiroskopla hesaplar, rotada **L** kadar ilerideki noktayı (bakış noktası) bulur ve o noktadan geçen yayı sürer. Her döngüde yay yeniden hesaplanır.' },
    { formula: 'yana = −sin θ · dx + cos θ · dy &nbsp;&nbsp; κ = 1/R = 2 · yana / L²', where: 'dx, dy: bakış noktası − robot. yana > 0 solda. α nokta açısı ise κ = 2·sin α / L' },
    { formula: 'fark = v · κ · b / 2 &nbsp;&nbsp; sol = v − fark, sağ = v + fark', where: 'v = 130 PWM, b = 13 cm; fark ±90 ile sınırlı → en dar yarıçap ≈ 9,4 cm' },
    { h: 'L nasıl seçilir?' },
    { table: { head: ['L', 'ortalama sapma', 'en büyük sapma'], rows: Object.entries(RT).map(([l, o]) => [`${l} cm`, `${f(o.err)} cm`, `${f(o.max, 1)} cm`]) } },
    { p: 'Büyük L yumuşak döner ama virajı içeriden keser. Küçük L rotaya yapıştırır; robotun dönebildiği en dar yaydan kısa kalınca nokta yakalanamaz ve robot çevresinde döner (L = 6 cm’de görüldü).' },
    { recap: ['Robot rotaya değil, bakış noktasına sürülür.', 'κ, yana ile doğru, L² ile ters orantılıdır.', 'Teker farkı eğrilikle ve hızla büyür.', 'Konum hatası (kayma, jiroskop sürüklenmesi) doğrudan ize geçer.'] },
  ],
  questions: [
    Q('kavram', 1, 'Robot neden rotanın kendisine en yakın noktasına değil de ilerideki bir noktasına yönelir? En yakın noktaya yönelseydi ne olurdu?', {
      solution: ['En yakın nokta robotun yanındadır. Oraya gitmek için rotaya dik dönmek gerekir.', 'Robot rotaya dik girer, geçer, öbür taraftan yeniden dik döner: zikzak çizer.', 'İlerideki nokta hem rotaya yaklaşmayı hem ilerlemeyi aynı yayda birleştirir.'],
      answer: 'En yakın nokta yalnız sapmayı, ilerideki nokta hem sapmayı hem yönü düzeltir; yakına bakan robot zikzak çizer.',
    }),
    Q('hesap', 1, 'Bakış noktası **30 cm** uzakta ve robotun **9 cm solunda**. Eğrilik ve yarıçap kaçtır?', {
      solution: [`κ = 2 · 9 / 30² = 18 / 900 = ${f(K21(9, 30))} 1/cm.`, `R = 1 / κ = ${f(1 / K21(9, 30), 0)} cm, sola.`],
      answer: `κ = ${f(K21(9, 30))} 1/cm, R = ${f(1 / K21(9, 30), 0)} cm`,
      // bağımsız yol: merkez (0, R); noktanın merkeze uzaklığı R olmalı
      verify: [[Math.hypot(Math.sqrt(900 - 81), 50 - 9), 50, 0.001]],
    }),
    Q('hesap', 2, `Aynı yay için (κ = ${f(K21(9, 30))} 1/cm) iki motorun PWM’ini bul. v = 130, b = 13 cm. Hız 170’e çıkarsa PWM farkı kaç olur?`, {
      solution: [`fark = 130 · ${f(K21(9, 30))} · 6,5 = ${f(FK21(0.02), 1)} PWM.`, `sol ≈ ${f(130 - Math.round(FK21(0.02)), 0)}, sağ ≈ ${f(130 + Math.round(FK21(0.02)), 0)}.`, `v = 170: fark = 170 · ${f(K21(9, 30))} · 6,5 = ${f(FK21(0.02, 170), 1)} PWM. Fark hızla orantılıdır.`],
      answer: `(${f(130 - Math.round(FK21(0.02)), 0)}, ${f(130 + Math.round(FK21(0.02)), 0)}); 170’te fark ≈ ${f(FK21(0.02, 170), 0)}`,
      // bağımsız yol: teker yarıçapları oranı (R ± b/2) / R
      verify: [[130 + FK21(0.02), (130 * 56.5) / 50, 0.001], [170 + FK21(0.02, 170), (170 * 56.5) / 50, 0.001]],
    }),
    Q('hesap', 2, 'Robot θ = **90°** yönüne bakıyor (y ekseni boyunca). Bakış noktası için dx = −6 cm, dy = 20 cm. Nokta robotun hangi yanında, kaç cm? Eğrilik kaçtır?', {
      given: ['sin 90° = 1, cos 90° = 0'],
      solution: [`yana = −1 · (−6) + 0 · 20 = ${f(Q21_YANA, 0)} cm: solda.`, 'Şekille denetle: robot yukarı bakıyor, nokta x’i küçük olan tarafta, yani solunda.', `L² = 36 + 400 = 436; κ = 2 · 6 / 436 ≈ ${f(K21(6, Q21_L), 4)} 1/cm.`],
      answer: `6 cm solda; κ ≈ ${f(K21(6, Q21_L), 4)} 1/cm`,
      verify: [[Q21_YANA, 6, 0.001], [K21(Q21_YANA, Q21_L), (2 * Math.sin(Math.atan2(6, 20))) / Q21_L, 0.001]],
    }),
    Q('hesap', 2, 'Robotun dönebildiği en dar yarıçap **12 cm** olsun. Tam yanındaki (α = 90°) bir bakış noktasını yakalayabilmesi için L en az kaç cm olmalı? Nokta 30° yandaysa?', {
      given: ['κ = 2·sin α / L, κ ≤ 1/12'],
      solution: ['2·sin α / L ≤ 1/12 → L ≥ 24·sin α.', 'α = 90°: L ≥ 24 cm. Bu, en dar çemberin çapıdır.', `α = 30°: L ≥ ${f(24 * Math.sin(rad(30)), 0)} cm.`, 'Rotadan pek sapmayan robotta α küçüktür; L’yi 24’ün altına indirebilirsin ama pay azalır.'],
      answer: `24 cm; 30°’de ${f(24 * Math.sin(rad(30)), 0)} cm`,
      verify: [[1 / ((2 * Math.sin(rad(90))) / 24), 12, 0.001], [1 / ((2 * Math.sin(rad(30))) / 12), 12, 0.001]],
    }),
    Q('hesap', 3, 'Jiroskop dakikada **4°** sürükleniyor. Robot 45 cm/s ile 40 saniye düz bir rota izliyor. Sonunda yön hatası kaç derece, yana kayma yaklaşık kaç cm olur?', {
      hint: 'Yön hatası zamanla düzgün artar. Yana hız = v · (hata, radyan).',
      solution: [`Yön hatası: 4 · 40/60 ≈ ${f((4 * 40) / 60, 2)}° = ${f(rad((4 * 40) / 60), 4)} rad.`, 'Hata 0’dan bu değere düzgün büyür; ortalaması yarısıdır.', `Yol 45 · 40 = 1800 cm. Kayma ≈ 1800 · ${f(rad((4 * 40) / 60) / 2, 4)} ≈ ${f((1800 * rad((4 * 40) / 60)) / 2, 0)} cm.`, 'Robot kendini rotanın üstünde sanır. Uzun rotada dış bir düzeltme (işaret, GPS, kamera) gerekir.'],
      answer: `≈ ${f((4 * 40) / 60, 1)}°, ≈ ${f((1800 * rad((4 * 40) / 60)) / 2, 0)} cm`,
      // bağımsız yol: 40 s'yi 1 s'lik adımlarla topla
      verify: [[(1800 * rad((4 * 40) / 60)) / 2, Array.from({ length: 40 }, (_, i) => 45 * Math.sin(rad(((i + 0.5) * 4) / 60))).reduce((a, b) => a + b, 0), 0.01]],
    }),
    Q('turetme', 2, 'Robotun yönüne teğet olan ve (ileri, yana) noktasından geçen çemberin eğriliğinin κ = 2·yana / L² olduğunu göster.', {
      hint: 'Merkez robotun tam yanında, R uzaklığındadır.',
      solution: ['Robot başlangıç noktasında, yönü “ileri” ekseni boyunca. Teğetlik yüzünden merkez (0, R)’dir.', 'Nokta çemberin üstünde: ileri² + (yana − R)² = R².', 'Aç: ileri² + yana² − 2·R·yana = 0. ileri² + yana² = L².', 'L² = 2·R·yana → κ = 1/R = 2·yana / L².'],
      answer: 'κ = 2·yana / L²',
    }),
    Q('yorum', 2, `Ölçümler: L = 10 cm’de en büyük sapma ${f(RT[10].max, 1)} cm, L = 45 cm’de ${f(RT[45].max, 1)} cm. Ama varış süresi ${f(RT[10].t, 1)} s’den ${f(RT[45].t, 1)} s’ye **kısaldı**. Sapan robot neden daha erken vardı? Hangisini seçerdin?`, {
      solution: ['L büyüyünce robot virajları içeriden keser. Kestiği yol rotadan kısadır, bu yüzden erken varır.', 'İki robotun hızı aynıdır; fark yoldadır.', 'Seçim göreve bağlıdır: boş alanda erken varmak işe yarar, iki yanı duvarlı bir yolda 12 cm sapma çarpma demektir.'],
      answer: 'Virajı kestiği için yolu kısaldı. Dar yolda küçük L, açık alanda büyük L.',
    }),
    Q('yorum', 3, 'Robot L = 6 cm ile rotanın ilk virajında bir noktanın çevresinde küçük çemberler çizmeye başladı ve bir daha ayrılmadı. Kodun hangi iki satırı birlikte bu tuzağı kuruyor?', {
      solution: ['`while (… < ILERI) i++;`: sıradaki rota noktasına 6 cm’den çok yaklaşılmadıkça i artmaz, bakış noktası ilerlemez.', '`constrain(…, -90, 90)`: en dar yarıçap 9,4 cm’dir. Robot yanındaki noktaya bundan dar dönemez.', 'Nokta robotun dönüş çemberinin içinde kalır: robot hep döner, nokta hep yanda kalır, i artmaz.', 'Çare: L’yi büyüt ya da nokta arkada kaldığında i’yi yine de artır.'],
      answer: 'Bakış noktasını ilerleten koşul ile fark sınırı: dönüş çemberinin içindeki noktaya hiç varılmaz.',
    }),
    Q('kod', 2, 'Bakış noktası (gx, gy) ve robot konumu (x, y, th) biliniyor. İki motorun PWM’ini hesaplayan satırları yaz. Karekök ve `atan2` kullanma.', {
      solution: ['Fark: `float dx = gx - x, dy = gy - y;`', 'Robot ekseni: `float yana = -sin(th) * dx + cos(th) * dy;`', 'Eğrilik: `float egrilik = 2 * yana / (dx * dx + dy * dy);`', 'Motorlar: `int fark = constrain(v * egrilik * ACIKLIK / 2, -90, 90); motorlar(v - fark, v + fark);`'],
      answer: 'yana → κ = 2·yana/L² → fark = v·κ·b/2 → (v − fark, v + fark)',
    }),
    Q('kod', 2, 'Bakış uzaklığını hıza bağla: L, hızın 0,3 saniyede alacağı yol olsun; 12 cm’den küçük, 40 cm’den büyük olmasın. Hızı enkoderden nasıl ölçersin?', {
      solution: ['Hız: her döngüde `ds` (cm) ve geçen süre `dt` (s) bilinir: `hiz = 0.8 * hiz + 0.2 * ds / dt;` Süzgeç, enkoderin basamaklarını yumuşatır.', 'Bakış: `float ileri = constrain(0.3 * hiz, 12, 40);`', '`ILERI` sabitinin geçtiği iki yerde `ileri` kullan.', `45 cm/s’te L = ${f(0.3 * 45, 1)} cm olur; daha hızlı bir robotta kendiliğinden uzar.`],
      answer: '`ileri = constrain(0.3 * hiz, 12, 40)`; hız = süzülmüş ds/dt',
    }),
    Q('tasarim', 3, 'Futbol sahasını çizgi çizgi biçen bir robot için rota takibi tasarla. Şeritler 100 m uzun, aralarında 40 cm var. Konumu nereden alırsın, L’yi ve hızı nasıl seçersin, dönüşlerde ne yaparsın?', {
      solution: ['Konum: 100 m’de yalnız odometri yetmez. RTK GPS (≈ 2 cm) + jiroskop; ikisini birleştir.', 'Rota: şerit uçları ve dönüş yayları birer noktalar dizisi. Komşu şeritler 40 cm aralı, bindirme için 35 cm.', 'L: 1 m/s hızda 0,5–1 m. Düzlükte uzun, dönüşte kısa.', 'Dönüş: en dar yarıçap şerit aralığının yarısından (≈ 18 cm) büyükse şerit atlayarak dön ve aradakini sonra biç.', 'Doğrulama: ilk 20 m’de GPS izini rota ile karşılaştır; ortalama sapma 5 cm’yi geçerse dur.', 'Değerlendirme: konum kaynağının doğruluğu, L’nin hızla seçimi, dönüş yarıçapı hesabı, güvenlik.'],
      answer: 'RTK GPS + jiroskop, hıza bağlı L, dönüş yarıçapına göre şerit sırası, sürekli sapma denetimi.',
    }),
  ],
};

// ==================================================================== 20.20 Durum makinesi
const DM = OLC.durum;
const DM_ISIK = DM.gecis[3][0] - DM.gecis[2][0]; // ışıkta bekleme (s)
const DM_YAYA = DM.gecis[5][0] - DM.gecis[4][0]; // yayada bekleme (s)
const DM_BEKLE = DM.gecis.reduce((s, [t, d], i, a) => (d !== 'SUR' && a[i + 1] ? s + a[i + 1][0] - t : s), 0);
const DM_SON = DM.gecis.at(-1)[0];
const DM_FREN = (v) => 5 * (v / 46.4) ** 2; // kayma yolu hızın karesiyle büyür (46,4 cm/s'te 5 cm)

const L_DURUM = {
  id: 'l20-durum',
  intro: [
    { h: 'Tek iş, tek durum' },
    { p: 'Durum makinesinde robotun o an yaptığı iş tek bir değişkende tutulur (`durum`). `switch` yalnız o durumun satırlarını çalıştırır; durum ancak bir **geçiş** koşulu sağlanınca değişir. Geçişler tek bir fonksiyondan yapılır: `gec(YENI)` durumu değiştirir ve giriş anını saklar.' },
    { table: { head: ['Durum', 'İş', 'Çıkış koşulu'], rows: [['SUR', 'çizgiyi izle', 'yaya < 25 cm · panel K/S · üç sensör siyah'], ['ISTASYON', 'dur, LED yanık', 't − giris > 2000'], ['ISIK', 'dur', 'panel yeşil'], ['YAYA', 'dur', 'uzaklık > 35 cm ve t − giris > 500']] } },
    { formula: 'geçen süre = t − giris', where: 't = millis(). unsigned long ile çıkarma, sayaç başa döndüğünde de doğru sonuç verir' },
    { list: ['`case` içindeki sıra önceliktir: iki koşul aynı anda doğruysa üstteki kazanır.', 'Giriş ve çıkış eşiği farklı seçilir (histerezis), yoksa durum titrer.', 'Zaman aşımının tepkisi güvenli olmalıdır: uyar, dur, yardım iste.'] },
    { p: 'Geçişleri tek kapıdan yapmak hata aramayı da kolaylaştırır: her geçiş seri monitöre yazılır. Son satır `→ ISIK` ise ve arkası gelmiyorsa, bakacağın yer yalnız ISIK’ın çıkış koşuludur.' },
    { recap: ['Önce geçiş tablosunu yaz, sonra kodu.', 'break, alttaki case’e akmayı önler.', 'delay yok: loop her turda sensörleri okur.', 'Yeni kural = yeni case; eskilere dokunulmaz.'] },
  ],
  questions: [
    Q('kavram', 1, '“Durum” ile “geçiş” arasındaki farkı bir asansör örneğiyle anlat. En az üç durum ve üç geçiş yaz.', {
      solution: ['Durum, asansörün o an yaptığı iştir: BEKLE, YUKARI, ASAGI, KAPI_ACIK.', 'Geçiş, durumu değiştiren koşuldur: “üst kattan çağrı geldi” BEKLE → YUKARI; “istenen kata vardı” YUKARI → KAPI_ACIK; “5 saniye geçti ve kapıda kimse yok” KAPI_ACIK → BEKLE.', 'Aynı düğme farklı durumda farklı sonuç verir: YUKARI giderken aşağı çağrısı yalnız not edilir.'],
      answer: 'Durum süren iştir, geçiş onu değiştiren olaydır.',
    }),
    Q('hesap', 1, `Ölçülen koşuda robot ISIK durumuna **${f(DM.gecis[2][0])} s**’de girip **${f(DM.gecis[3][0])} s**’de, YAYA durumuna **${f(DM.gecis[4][0])} s**’de girip **${f(DM.gecis[5][0])} s**’de çıktı. İkisinde toplam kaç saniye bekledi?`, {
      solution: [`ISIK: ${f(DM.gecis[3][0])} − ${f(DM.gecis[2][0])} = ${f(DM_ISIK)} s.`, `YAYA: ${f(DM.gecis[5][0])} − ${f(DM.gecis[4][0])} = ${f(DM_YAYA)} s.`, `Toplam ${f(DM_ISIK + DM_YAYA)} s.`],
      answer: `${f(DM_ISIK + DM_YAYA)} s`,
      // bağımsız yol: bütün aralık − aradaki SUR
      verify: [[DM_ISIK + DM_YAYA, DM.gecis[5][0] - DM.gecis[2][0] - (DM.gecis[4][0] - DM.gecis[3][0]), 0.001]],
    }),
    Q('kavram', 1, '`case SUR:` içindeki `if (onUzak < 25) { gec(YAYA); break; }` satırından `break` silinirse robot o turda ne yapar? Bir sonraki turda?', {
      solution: ['gec(YAYA) durumu değiştirir ama switch’ten çıkılmaz; alttaki satırlar çalışır.', 'Işık ve istasyon koşulları da denetlenir. Biri doğruysa durum yeniden değişir ve yaya unutulur. Hiçbiri değilse `cizgiIzle` motorları çalıştırır.', 'Bir sonraki turda durum YAYA ise motorlar durur. Gecikme bir tur, ama durumun ezilmesi tehlikelidir.'],
      answer: 'O tur sürmeye devam eder ve başka bir geçiş YAYA’yı ezebilir; çoğu zaman bir tur sonra durur.',
    }),
    Q('hesap', 2, 'Robotun hızı **46,4 cm/s**, sonar aralığı **60 ms**, motorlar kesilince kayma **5 cm**. Kayma yolu hızın karesiyle büyür. Hız **70 cm/s** olursa, yayadan en az 10 cm önce durmak için eşik kaç cm olmalı?', {
      given: ['kayma = 5 · (v / 46,4)²'],
      solution: [`Fark edilene dek: 70 · 0,06 = ${f(70 * 0.06, 1)} cm.`, `Kayma: 5 · (70 / 46,4)² ≈ ${f(DM_FREN(70), 1)} cm.`, `Eşik: 10 + ${f(70 * 0.06, 1)} + ${f(DM_FREN(70), 1)} ≈ ${f(10 + 70 * 0.06 + DM_FREN(70), 1)} cm.`],
      answer: `≈ ${f(10 + 70 * 0.06 + DM_FREN(70), 0)} cm`,
      // bağımsız yol: sabit yavaşlama a = v²/2s; kayma yolu adım adım
      verify: [[DM_FREN(70), (() => { const a = 46.4 ** 2 / 10; let [v, s] = [70, 0]; const h = 1e-4; while (v > 0) { s += v * h; v -= a * h; } return s; })(), 0.01]],
    }),
    Q('hesap', 2, '`giris` = 4 294 965 000 ms iken ISTASYON’a girildi. Sayaç başa döndü ve t = 704 okundu. `t - giris > 2000` doğru mu? `t > giris + 2000` ne derdi?', {
      given: ['2³² = 4 294 967 296', 'türler unsigned long (32 bit)'],
      solution: ['Sınıra kalan: 4 294 967 296 − 4 294 965 000 = 2296 ms; sonra 704 ms daha.', 't − giris = 2296 + 704 = 3000 ms > 2000: doğru, robot istasyondan ayrılır.', 'giris + 2000 = 4 294 967 000 taşmadı (sınırın altında). 704 > 4 294 967 000 yanlıştır: robot sayaç yeniden oraya varana dek, yani 49 gün bekler.'],
      answer: 'Çıkarma: 3000 ms, doğru. Toplama biçimi: yanlış, robot takılır.',
      verify: [[(704 - 4294965000) >>> 0, 3000, 0.0001], [2 ** 32 - 4294965000 + 704, 3000, 0.0001]],
    }),
    Q('hesap', 2, `Robot ilk **${f(DM_SON, 1)} s**’nin **${f(DM_BEKLE, 1)} s**’sini durarak geçirdi. Sürüş hızı %20 artırılırsa ve beklemeler aynı kalırsa bu bölüm kaç saniyeye iner? Toplam süre yüzde kaç kısalır?`, {
      solution: [`Sürüş: ${f(DM_SON, 1)} − ${f(DM_BEKLE, 1)} = ${f(DM_SON - DM_BEKLE, 1)} s.`, `%20 hızlı: ${f(DM_SON - DM_BEKLE, 1)} / 1,2 ≈ ${f((DM_SON - DM_BEKLE) / 1.2, 1)} s.`, `Toplam ${f(DM_BEKLE + (DM_SON - DM_BEKLE) / 1.2, 1)} s: yaklaşık %${f((100 * (DM_SON - DM_BEKLE) * (1 - 1 / 1.2)) / DM_SON, 0)} kısalma.`, 'Gerçekte kazanç daha da az olabilir: ışığa erken varan robot daha uzun bekler.'],
      answer: `≈ ${f(DM_BEKLE + (DM_SON - DM_BEKLE) / 1.2, 1)} s, %${f((100 * (DM_SON - DM_BEKLE) * (1 - 1 / 1.2)) / DM_SON, 0)}`,
      // bağımsız yol: sürüş payı p ile hızlanma yasası, 1/((1 − p) + p/1,2)
      verify: [[(DM_BEKLE + (DM_SON - DM_BEKLE) / 1.2) / DM_SON, 1 - ((DM_SON - DM_BEKLE) / DM_SON) * (1 - 1 / 1.2), 0.001]],
    }),
    Q('hesap', 3, 'Işık 15 saniyelik bir döngüde çalışıyor: 6 s yeşil, 2 s sarı, 7 s kırmızı. Robot rastgele bir anda varıyor ve sarıda da duruyor. Durma olasılığı ve **ortalama** bekleme süresi nedir?', {
      hint: 'Sarının başında gelen 9 s, kırmızının sonunda gelen 0 s bekler.',
      solution: ['Duran bölüm 2 + 7 = 9 s; olasılık 9/15 = 0,6.', 'Durursa bekleme 0 ile 9 s arasında düzgün dağılır, ortalaması 4,5 s.', 'Ortalama: 0,6 · 4,5 = 2,7 s. Yeşilde gelenler 0 bekler, onlar da ortalamaya girer.'],
      answer: '0,6; ortalama 2,7 s',
      // bağımsız yol: döngüyü 1 ms adımla dolaş
      verify: [[(9 / 15) * 4.5, Array.from({ length: 15000 }, (_, i) => (i < 6000 ? 0 : (15000 - i) / 1000)).reduce((a, b) => a + b, 0) / 15000, 0.002]],
    }),
    Q('yorum', 2, 'Seri monitörde şu görüldü: `→ YAYA`, 0,5 s sonra `→ SUR`, 0,06 s sonra `→ YAYA`, 0,5 s sonra `→ SUR` … Robot titreyerek yayaya yaklaşıyor. Hangi iki değer yanlış seçilmiş olabilir?', {
      solution: ['0,5 s’de çıkış: en kısa kalma süresi dolar dolmaz uzaklık koşulu da sağlanıyor.', '0,06 s sonra yeniden giriş: bir sonraki sonar ölçümü giriş eşiğinin altında.', 'Demek ki çıkış eşiği girişten büyük değil, belki eşit ya da küçük. Uzaklık aynı kalırken ikisi de doğru oluyor.', 'Çare: çıkış eşiğini girişten 10 cm büyük yap; süreyi de 1 s’ye çıkar.'],
      answer: 'Çıkış eşiği (girişe çok yakın ya da ondan küçük) ve en kısa kalma süresi.',
    }),
    Q('yorum', 2, 'Işık geçişi `eski == \'-\'` koşuluyla yalnız panele **ilk girişte** denetleniyor. Bu koşul kaldırılırsa hangi durumda robot kavşağın ortasında durur?', {
      solution: ['Robot yeşilde panele girer; panel ‘Y’ okunur, durmaz.', 'Panel 18 cm uzundur, geçiş yaklaşık 0,4 s sürer. Bu sırada ışık sarıya dönerse `panel == \'S\'` olur.', 'Kenar koşulu yoksa robot ISIK’a geçer ve kavşağın içinde durur; bir sonraki yeşile kadar yolu kapatır.', 'Kenar koşulu “karar panele girerken verilir” demektir.'],
      answer: 'Yeşilde girip panelin üstündeyken ışık sararırsa.',
    }),
    Q('kod', 2, '**ISIK** durumuna zaman aşımı ekle: 20 saniye yeşil gelmezse robot yeni bir **ARIZA** durumuna geçsin; orada dursun, LED yarım saniyede bir yanıp sönsün. Hangi satırlar değişir?', {
      solution: ['enum ve adlar: `enum Durum { SUR, ISTASYON, ISIK, YAYA, ARIZA };` AD dizisine `"ARIZA"`.', 'ISIK içine: `else if (t - giris > 20000) gec(ARIZA);`', 'Yeni case: `case ARIZA: motorlar(0, 0); digitalWrite(LED, (t / 500) % 2); break;`', 'ARIZA’dan otomatik çıkış yoktur; insan gelip yeniden başlatır. Yeşil sanıp geçmek güvenli olmazdı.'],
      answer: 'enum + AD, ISIK’a bir else if, yeni case ARIZA.',
    }),
    Q('kod', 2, '`gec()` fonksiyonuna her durumda kaç saniye kalındığını toplayan bir sayaç ekle. Görev bitince dört durumun toplam süresi yazılsın.', {
      solution: ['Dizi: `unsigned long toplam[4] = {0};`', 'gec’in başında, durum değişmeden önce: `toplam[durum] += millis() - giris;`', 'Sonra eski satırlar: `durum = d; giris = millis();`', 'Yazdırma: `for (int i = 0; i < 4; i++) { Serial.print(AD[i]); Serial.print(" "); Serial.println(toplam[i]); }`', 'enum adları 0’dan başladığı için doğrudan dizi indisi olur.'],
      answer: '`toplam[durum] += millis() - giris;` satırı, durum değişmeden önce.',
    }),
    Q('tasarim', 3, 'Kahve makinesi için bir durum makinesi tasarla: ısıt, bekle, öğüt, demle, hata. Su bitebilir, kullanıcı iptal edebilir. Geçiş tablosunu yaz; hangi geçişlerde zaman aşımı kullanırsın?', {
      solution: ['Durumlar: ISIN, HAZIR, OGUT, DEMLE, HATA.', 'ISIN → HAZIR: sıcaklık ≥ 92 °C. ISIN → HATA: 180 s’de ısınmadı (ısıtıcı arızası).', 'HAZIR → OGUT: düğme ve su var. HAZIR → ISIN: sıcaklık < 88 °C (4 °C histerezis).', 'OGUT → DEMLE: 8 s (işin süresi). DEMLE → HAZIR: 40 g aktı ya da 35 s.', 'DEMLE → HATA: 10 s’de hiç akış yok (su bitti). Her durumdan HATA: su haznesi çıkarıldı.', 'İptal: OGUT ve DEMLE’den HAZIR’a, pompa ve öğütücü kapatılarak.', 'Değerlendirme: durumların ayrıklığı, her durumdan çıkış, güvenli zaman aşımı, histerezis.'],
      answer: 'Beş durum; ısınma ve akışta arıza zaman aşımı, öğütmede iş süresi, sıcaklıkta histerezis.',
    }),
  ],
};

// ==================================================================== 20.23 Kendi kendine PID ayarı
const AY = OLC.ayar;
const AY_SIRA = (K0, dK0, h) => { const r = twiddle23(K0, dK0, h); return [...r.denenen, r.sonraki]; };
const AY_Q1 = [0.5, 0.4, 0.45, 0.48, 0.2]; // elle yürütme sorusu: tur hataları
const AY_S1 = AY_SIRA([40, 0], [10, 100], AY_Q1);
const AY_P = Math.log(2) / (Math.log(1.3) + Math.log(2)); // adımın sabit kaldığı başarı payı

const L_TWIDDLE = {
  id: 'l20-twiddle',
  intro: [
    { h: 'Ölç, dene, karşılaştır' },
    { p: 'Twiddle, kazançları deneme yanılmayla arar. Robot bir tur atar, turun hatasını tek sayıya indirir, bir kazancı bir adım artırır ve yeniden ölçer. Azaldıysa tutar, azalmadıysa azaltmayı dener, o da olmazsa eski değere döner. Sonra sıra öbür kazanca geçer.' },
    { formula: 'hata = (k₁² + k₂² + … + kₙ²) / n', where: 'k: çizgi konumu (−2…+2), n: turdaki okuma sayısı' },
    { table: { head: ['Sonuç', 'Kazanç', 'Adım'], rows: [['artırınca azaldı', 'yeni değer kalır', '× 1,3'], ['artırınca azalmadı, azaltınca azaldı', 'yeni değer kalır', '× 1,3'], ['ikisinde de azalmadı', 'eski değere döner', '× 0,5']] } },
    { list: ['Her deneme aynı virajları görmeli: bir deneme = bir tur.', 'Kazançlar sırayla değişir; ikisi birden değişirse neden bilinemez.', 'Bulunan nokta yerel bir en iyidir; başlangıç değişince sonuç da değişebilir.'] },
    { p: 'Yöntem nedeni bilmez, yalnız sonucu ölçer. Salınan bir robotta KP’yi boşuna oynatıp durabilir; sıra KD’ye gelince hata birden düşer. Bu yüzden ilk birkaç turun sonucuna bakıp aramayı erken bitirme.' },
    { recap: ['Kare ortalama: artı ile eksi silişmez, büyük sapma ağır basar.', 'İyi denemede adım büyür, kötüde küçülür.', 'Eski değeri sakla; hesaplayarak geri dönme.', 'Ölçümün kendi oynamasından küçük iyileşmelere güvenme.'] },
  ],
  questions: [
    Q('kavram', 1, 'Hata ölçütü olarak konumların düz ortalaması neden kullanılamaz? Bir örnek dizi vererek göster.', {
      solution: ['Robot çizginin iki yanına eşit savrulursa artı ve eksi okumalar birbirini siler.', 'Örnek: 2, −2, 2, −2. Düz ortalama 0, kare ortalama 4.', 'Düz ortalamaya göre bu robot kusursuzdur; gerçekte çizgiyi kaybetmek üzeredir.'],
      answer: 'Artı ile eksi silişir; 2, −2, 2, −2 dizisinde ortalama 0 ama kare ortalama 4’tür.',
    }),
    Q('hesap', 1, 'Bir turda altı okuma yapıldı: **0, 1, 2, 1, 0, −2**. Hata (kare ortalama) kaçtır? Karekökü ne anlama gelir?', {
      solution: ['Kareler: 0 + 1 + 4 + 1 + 0 + 4 = 10.', `hata = 10 / 6 ≈ ${f(10 / 6)}.`, `Karekökü ≈ ${f(Math.sqrt(10 / 6))}: sapmanın karekök ortalaması, sensör aralığı biriminde. 1,6 cm aralıkla ≈ ${f(1.6 * Math.sqrt(10 / 6), 1)} cm.`],
      answer: `≈ ${f(10 / 6)}; karekökü ≈ ${f(Math.sqrt(10 / 6))} birim`,
      // bağımsız yol: varyans + ortalamanın karesi
      verify: [[10 / 6, (() => { const a = [0, 1, 2, 1, 0, -2]; const m = a.reduce((x, y) => x + y) / 6; return a.reduce((s, v) => s + (v - m) ** 2, 0) / 6 + m * m; })(), 0.001]],
    }),
    Q('hesap', 2, `K = {40, 0} ve dK = {10, 100} ile başlandı. Tur hataları sırayla **${AY_Q1.map((v) => f(v)).join('; ')}**. Denenen KP / KD çiftlerini yaz; altıncı turda ne denenir?`, {
      given: ['ilk tur yalnız ölçülür', 'iyi: × 1,3; ikisi de kötü: × 0,5'],
      solution: ['1. tur 40/0 → 0,50.', '2. tur 50/0 → 0,40: iyi. KP adımı 13, sıra KD.', '3. tur 50/100 → 0,45: kötü. KD zaten 0’dan geldi (eski = 0), azaltma denenmez. KD = 0, adımı 50, sıra KP: 50 + 13 = 63.', '4. tur 63/0 → 0,48: kötü. Azalt: 50 − 13 = 37.', '5. tur 37/0 → 0,20: iyi. KP = 37 kalır, adımı 16,9. Sıra KD: 0 + 50.'],
      answer: `${AY_S1.slice(0, 5).map((k) => k.map((v) => f(v, 0)).join('/')).join(' → ')}; altıncı turda ${AY_S1[5].map((v) => f(v, 0)).join('/')}`,
      verify: [[AY_S1[4][0], 37, 0.001], [AY_S1[5][1], 50, 0.001], [AY_S1[3][0], 63, 0.001]],
    }),
    Q('hesap', 2, `Bir tur **${f(AY.tur, 1)} s** sürüyor. İki kazancın adımı 20 ve 200. İkisi de başlangıç değerinin **1/16’sının** altına inene dek aranacak ve hiçbir deneme tutmayacak. En çok kaç tur ve kaç dakika gerekir?`, {
      given: ['başarısız deneme: 2 tur, adım × 0,5'],
      solution: ['0,5ⁿ < 1/16 → n = 5 (n = 4’te tam 1/16’dır, altına inmez).', 'Kazanç başına 5 · 2 = 10 tur, ikisi için 20 tur; ilk ölçüm turuyla 21.', `21 · ${f(AY.tur, 1)} ≈ ${f(21 * AY.tur, 0)} s ≈ ${f((21 * AY.tur) / 60, 1)} dakika.`],
      answer: `21 tur, ≈ ${f((21 * AY.tur) / 60, 1)} dakika`,
      // bağımsız yol: twiddle'ı hep kötüleşen hatayla çalıştırıp turları say
      verify: [[(() => { let n = 1; for (; n < 60; n++) { const r = twiddle23([100, 1000], [20, 200], Array.from({ length: n }, (_, i) => 1 + i)); if (r.dK[0] < 20 / 16 && r.dK[1] < 200 / 16) break; } return n; })(), 21, 0.001]],
    }),
    Q('hesap', 2, `Hiç ayar değişmeden atılan iki turda hata **${f(AY.bos[0][2], 3)}** ve **${f(AY.bos[1][2], 3)}** ölçüldü. Fark yüzde kaç? KD’yi 200’den 460’a çıkarınca hata ${f(AY.b18[3][2], 3)}’den ${f(AY.b18[4][2], 3)}’e indi. Bu iyileşmeye güvenir misin?`, {
      solution: [`Oynama: (${f(AY.bos[0][2], 3)} − ${f(AY.bos[1][2], 3)}) / ${f(AY.bos[0][2], 3)} ≈ %${f(100 * (1 - AY.bos[1][2] / AY.bos[0][2]), 1)}.`, `İyileşme: (${f(AY.b18[3][2], 3)} − ${f(AY.b18[4][2], 3)}) / ${f(AY.b18[3][2], 3)} ≈ %${f(100 * (1 - AY.b18[4][2] / AY.b18[3][2]), 1)}.`, 'İkisi aynı büyüklükte: iyileşme ölçümün kendi oynamasından ayırt edilemez.', 'Güvenmek için aynı ayarla birkaç tur atıp ortalamaları karşılaştır.'],
      answer: `%${f(100 * (1 - AY.bos[1][2] / AY.bos[0][2]), 0)} oynama var; %${f(100 * (1 - AY.b18[4][2] / AY.b18[3][2]), 0)} iyileşme güvenilir değil.`,
      // bağımsız yol: oranların logaritması
      verify: [[1 - AY.bos[1][2] / AY.bos[0][2], 1 - Math.exp(Math.log(AY.bos[1][2]) - Math.log(AY.bos[0][2])), 0.001]],
    }),
    Q('hesap', 3, 'Hata, tek bir kazanç için **h(K) = (K − 70)² / 1000 + 0,1** olsun. K = 40, adım 20 ile başla; yalnız bu kazancı ara. Beş denemeden sonra K ve hata kaç olur?', {
      hint: 'Önce h(40)’ı bul. Her denemede h’yi hesapla, karşılaştır, adımı güncelle.',
      solution: ['h(40) = 0,9 + 0,1 = 1,0.', '1. deneme K = 60: h = 0,2. İyi, adım 26.', '2. deneme K = 86: h = 0,356, kötü. 3. deneme K = 60 − 26 = 34: h = 1,396, kötü. K = 60, adım 13.', '4. deneme K = 73: h = 0,109. İyi, adım 16,9.', '5. deneme K = 89,9: h ≈ 0,496, kötü. En iyi K = 73 kalır.', 'Çukurun dibi K = 70’ti; beş denemede 3 birim yanına gelindi.'],
      answer: 'K = 73, hata ≈ 0,109',
      // bağımsız yol: tek kazançlı aramayı çalıştır
      verify: [[(() => { const h = (k) => (k - 70) ** 2 / 1000 + 0.1; let [K, d, en, n] = [40, 20, h(40), 0]; while (n < 5) { n++; if (h(K + d) < en) { K += d; en = h(K); d *= 1.3; continue; } if (n >= 5) break; n++; if (h(K - d) < en) { K -= d; en = h(K); d *= 1.3; } else d *= 0.5; } return K; })(), 73, 0.001], [3 ** 2 / 1000 + 0.1, 0.109, 0.001]],
    }),
    Q('yorum', 2, `KP = 200, KD = 0 ile başlayan robotun ilk beş turunda hata: ${AY.b200.map((q) => f(q[2], 3)).join('; ')}. İkinci ve üçüncü turda neler oldu? Dördüncü turdaki düşüş sana robot hakkında ne söyler?`, {
      solution: ['2. tur KP = 220: hata büyüdü. 3. tur KP = 180: yine başlangıçtan büyük. Robot KP = 200’e döndü, adımı 10’a indi.', '4. turda sıra KD’ye geldi: KD = 200 hatayı yaklaşık onda birine indirdi.', 'Demek ki sorun KP’nin büyüklüğü değil, sönüm eksikliğiydi: robot salınıyordu, D terimi frenledi.'],
      answer: 'İki KP denemesi başarısız oldu ve geri alındı; asıl eksik D terimiydi.',
    }),
    Q('yorum', 3, 'Bir öğrenci denemeyi tur yerine **7 saniye** yapmış. Pist 14 saniyede dönülüyor; yarısı düz, yarısı virajlı. Robot hangi hatalı kararı sistemli olarak verir?', {
      solution: ['Denemeler sırayla düz ve virajlı yarıya denk gelir.', 'Düzlükte her ayarın hatası küçüktür. enIyi düzlükte ölçülen küçük değere iner.', 'Virajlı yarıda yapılan deneme daha iyi bir ayar olsa bile bu değerin altına inemez ve geri alınır.', 'Düzlüğe denk gelen deneme ise ayar kötü olsa da tutulabilir. Kararı kazanç değil, pistin o yarısı verir.'],
      answer: 'Virajdaki iyi ayarları geri alır, düzlükteki sıradan ayarları tutar.',
    }),
    Q('turetme', 3, 'İki yön de başarısız olduğunda adım 0,5 ile, başarıda 1,3 ile çarpılıyor. Uzun bir aramada başarıların payı p ise adımın küçülmesi için p hangi değerin altında olmalı?', {
      hint: 'n kararda çarpan 1,3^(p·n) · 0,5^((1−p)·n) olur. 1’den küçük olsun.',
      solution: ['Logaritma al: p · ln 1,3 + (1 − p) · ln 0,5 < 0.', 'p · 0,262 < (1 − p) · 0,693 → p < 0,693 / (0,262 + 0,693).', `p < ${f(AY_P)}.`, 'Arama en iyiye yaklaşınca başarı payı düşer; adım kendiliğinden küçülür ve arama incelir.'],
      answer: `p < ≈ ${f(AY_P)}`,
      verify: [[1.3 ** AY_P * 0.5 ** (1 - AY_P), 1, 0.001]],
    }),
    Q('kod', 2, '`degerlendir(hata)` içinde `iyi` hesaplandıktan sonraki dört dalı yaz: ilk tur, iyi, azaltmayı dene, geri al. `siradaki()` hazır.', {
      solution: ['İlk tur: `if (asama < 0) siradaki();`', 'İyi: `else if (iyi) { dK[hangi] *= 1.3; siradaki(); }`', 'Azalt: `else if (asama == 0 && eski > 0) { K[hangi] = max(eski - dK[hangi], 0.0); asama = 1; }`', 'Geri al: `else { K[hangi] = eski; dK[hangi] *= 0.5; siradaki(); }`', 'Azaltma dalında siradaki() çağrılmaz: aynı kazancın ikinci denemesi bir tur ölçülecek.'],
      answer: 'Dört dallı if zinciri; yalnız azaltma dalında sıra değişmez.',
    }),
    Q('kod', 2, 'Arama ne zaman bitsin? İki adım da küçülünce aramayı durduran, sonucu bir kez yazan ve robotu bulunan ayarla sürmeye devam ettiren kodu ekle.', {
      solution: ['Genel değişken: `bool bitti = false;`', 'degerlendir’in başında: `if (bitti) return;`', 'Sonunda: `if (dK[0] < 2 && dK[1] < 20) { bitti = true; K[hangi] = eski; Serial.print("SON KP="); Serial.print(K[0]); Serial.print(" KD="); Serial.println(K[1]); }`', '`K[hangi] = eski`: siradaki() yeni bir deneme değeri yazmıştı; denenmemiş değerle değil bilinen iyi değerle sürülür.', 'loop değişmez; K dizisi artık sabit kalır.'],
      answer: 'İki adım da küçülünce `bitti = true`; denenmemiş değer eski ile geri alınır.',
    }),
    Q('tasarim', 3, 'Bir drone’un yükseklik denetimini (KP, KI, KD) kendi kendine ayarlayacak bir düzen tasarla. Deneme nasıl yapılır, hata nasıl ölçülür, hangi güvenlik sınırlarını koyarsın?', {
      solution: ['Deneme: 1 m’de as, hedefi 1,5 m yap, 5 saniye bekle, geri in. Her denemede aynı basamak.', 'Ölçüt: hatanın kare ortalaması + aşmanın iki katı. Aşma tavana çarpma demektir.', 'Sıra: KP → KD → KI. KI en son, çünkü yavaş etki eder.', 'Sınırlar: kazançların alt ve üst sınırı; yükseklik 0,3–2,5 m dışına çıkarsa deneme iptal, bilinen iyi ayara dön ve in.', 'Pil: her denemede gerilimi yaz; %20’nin altında arama durur.', 'Başlangıç: elle bulunmuş, uçabilen bir ayar. Havada sıfırdan arama yapılmaz.', 'Değerlendirme: yinelenebilir deneme, tek sayılık ölçüt, güvenli geri dönüş, sınırlar.'],
      answer: 'Aynı basamak hedefle deneme, aşmayı cezalandıran ölçüt, kazanç ve yükseklik sınırları, iyi ayara otomatik dönüş.',
    }),
  ],
};

export default {
  level: 20,
  lessons: [L_MOTOR, L_ENKODER, L_PID, L_KOL, L_DENGE, L_SUMO, L_LABIRENT, L_ENGEL, L_KORIDOR, L_KONVOY, L_ODOMETRI, L_PARK, L_JIRO, L_ISIK, L_SUPURGE, L_HIZ, L_DUVAR, L_PROFIL, L_IZGARA, L_DURUM, L_ROTA, L_FARE, L_TWIDDLE],
};
