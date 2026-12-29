// Föy partisi prj-e: Robotlar ve Drone projeleri (biçim: index.js).
// Kuram sütunu formülden hesaplanır; Simülasyon sütunu ölçülmüştür, tests/labs-prj-e.test.js ve (görev pistleri) labs-prj-e2.test.js yeniden ölçer.
import { VBAT, TT, L298_RSW, R_LOOP, I_CRUISE, KE_OUT, KT_OUT, WHEEL_R, TRACK, speedAt, pwmFor, ldrOhm, adcOf as ldrAdc } from '../lessons/l20.js';
import { BODY, G } from '../robot/physics.js';
import { floodDist } from '../robot/maze-cells.js';
import { armIK, ARM } from '../robot/arm.js';
import { motorPoint } from '../drone/design.js';
import { MOTORS as BLDC, PROPS } from '../drone/catalog.js';
import { PIDB, MIS, BRK, DROP, PEND, GRID, LINE, TOWER, WIND } from '../presets-p7c.js';

const EXP = ['Ölçüm', 'Kuram', 'Simülasyon'];
const HDR = ['Büyüklük', 'Değer', 'Nasıl seçildi'];
/** Türkçe sayı: ondalık virgül, gerçek eksi; −0 yazmaz */
const f = (v, d = 2) => {
  const s = Math.abs(v).toFixed(d).replace('.', ',');
  return v < 0 && /[1-9]/.test(s) ? `−${s}` : s;
};
const DEG = 180 / Math.PI;

// L298N + TT motor. Tezgâhta (Robot dünyası kapalı) tekerlek dönmez sayılır: motor yalnız sargı direncidir.
const vM = (pwm) => (VBAT * (pwm / 255) * TT.R) / R_LOOP; // PWM ortalaması (V)
const iM = (pwm) => (vM(pwm) / TT.R) * 1000; // mA
const V = (pwm) => `${f(vM(pwm))} V`;
const hiz = (pwm) => `${f(speedAt(pwm), 1)} cm/s`;

// Pistte: tekerlek döner, motor geriliminin bir bölümü sürtünmeyi yenen akıma, kalanı ters gerilime gider.
const vYol = (v, R = TT.R) => I_CRUISE * R + (KE_OUT * v) / WHEEL_R; // v cm/s hızla giderken motor uçları (V)
/** PWM 0 olunca robotu yavaşlatan ivme (cm/s²): dişli kutusu ve yuvarlanma sürtünmesi, dönen parçaların eylemsizliğiyle */
const FREN = (100 * ((2 * TT.gear * TT.tauF) / BODY.wheelR + BODY.Crr * BODY.mass * G)) / (BODY.mass + (2 * (TT.Jrot * TT.gear ** 2 + BODY.Jwheel)) / BODY.wheelR ** 2);
const durma = (v) => (v * v) / (2 * FREN); // cm
/** Tekerlekler ±pwm ile ters dönerken robotun yerleşmiş dönüş hızı (°/s) */
const donus = (pwm) => {
  let [lo, hi] = [0, 20];
  for (let i = 0; i < 50; i++) {
    const w = (lo + hi) / 2;
    const F = (BODY.Iz * 2.5 * w) / BODY.track; // yerin dönüşe direnci: tekerlek başına kuvvet
    const teker = ((w * BODY.track) / 2 + F / BODY.Ct) / BODY.wheelR;
    if (((VBAT - teker * KE_OUT) * pwm) / 255 / R_LOOP > (F * BODY.wheelR + TT.gear * TT.tauF) / KT_OUT) lo = w;
    else hi = w;
  }
  return lo * DEG;
};
// Düz gitme projesi: sağ motorun sargısı %60 fazla dirençli; iki teker aynı hızdaysa PWM’ler devre dirençleriyle orantılıdır
const SAG_R = TT.R * 1.6;
const KOSU_SOL = (320 * R_LOOP) / (2 * R_LOOP + SAG_R - TT.R);
const KOSU_V = speedAt(KOSU_SOL);
const map = (x, a, b, c, d) => Math.trunc(((x - a) * (d - c)) / (b - a) + c); // Arduino map()

// Uno çıkışı ≈ 25 Ω iç dirençli; LED 220 Ω ile
const led = (vf) => `${f(((5 - vf) / (220 + 25)) * 1000, 1)} mA`;
const VF = { red: 1.9, yellow: 2.05 };

/** Drone motoru (2207 2450 KV + 5×4,3×3): darbe genişliğinden pil akımı, itki ve pil gücü; pilin 26 mΩ iç direnciyle dengede */
const itki = (us, V0 = 16) => {
  const gaz = (us - 1020) / 980; // ESC’nin 20 µs’lik alt payı
  let vb = V0;
  let p;
  for (let i = 0; i < 60; i++) {
    p = motorPoint(BLDC.m2207a, PROPS.p5, gaz * vb * 0.985);
    vb = V0 - p.I * gaz * 0.026;
  }
  return { I: p.I * gaz, T: (p.T / 9.81) * 1000, P: vb * p.I * gaz, vb };
};

/** Çizgi labirentinde kararları sadeleştir: xBy → tek dönüş (L 270°, S 0°, R 90°, B 180°) */
const sade = (yol) => {
  const A = { L: 270, S: 0, R: 90, B: 180 };
  const T = { 270: 'L', 0: 'S', 90: 'R', 180: 'B' };
  const y = [];
  for (const c of yol) {
    y.push(c);
    if (y.length >= 3 && y.at(-2) === 'B') y.push(T[y.splice(-3).reduce((t, k) => t + A[k], 0) % 360]);
  }
  return y.join('');
};

export default {
  // ==================================================================== Robotlar
  'Çizgi izleyen robot': {
    aim: 'İki çizgi sensörünün verdiği iki bitlik bilgiyle (beyaz mı, siyah mı) robotu siyah bandın üstünde tutmak; motorlara giden gerilimin PWM ile nasıl ayarlandığını ölçmek.',
    theory: [
      'TCRT5000 yere kızılötesi ışık yollar. Beyaz zemin ışığı geri yansıtır ve çıkış LOW olur; siyah bant ışığı yutar ve çıkış HIGH olur. LN1 (D2) bandın solunda, LN2 (D3) sağında durur: hangisi HIGH ise bant o tarafa kaymıştır.',
      'PWM (darbe genişlik modülasyonu) gerilimi çok hızlı açıp kapatır; motor bunun ortalamasını görür. analogWrite(ENA, 150) komutunda açık kalma oranı 150/255 = %59’dur.',
      `L298N’in içinde akım iki anahtardan geçer. Simülatörde her anahtar ${f(L298_RSW, 1)} Ω’luk dirençtir; motor sargısı ${f(TT.R, 1)} Ω olduğundan motora düşen ortalama gerilim V = 7,4 · (PWM/255) · 7,5/10,7 olur. PWM 150 için ${V(150)}.`,
      'Robot dünyası penceresi kapalıyken tekerlek dönmüyor sayılır ve motor düz bir direnç gibi davranır. Pistte motor dönünce kendi ürettiği ters gerilim (geri EMF) akımı düşürür; o yüzden pistteki akım tezgâhtakinden çok küçüktür.',
    ],
    design: [
      HDR,
      ['Düz gidiş PWM’i (HIZ)', '150', `Kalkış eşiğinin (yaklaşık 85) üstünde, virajı kaçırmayacak kadar yavaş: ${hiz(150)}`],
      ['Dönüş PWM’leri', '−70 ve 170', 'İç teker hafif geri döner; robot kendi çevresinde hızla burnunu çevirir'],
      ['Döngü beklemesi', '2 ms', 'Sensör saniyede yaklaşık 500 kez okunur; bant 2,5 cm geniş olduğundan arada kaçmaz'],
    ],
    procedure: [
      'Projeyi aç, Robot dünyasında ▶ Başlat’a bas ve robotun oval pistte bir turunu izle. Sonra pencereyi kapat: ölçümler tezgâhta yapılacak.',
      'LN1 ve LN2’ye tıkla; ikisinin de zemini beyaz olsun. M1 motoruna tıklayıp Canlı Ölçümler kartından gerilimi ve akımı yaz.',
      'LN1’in zeminini siyaha çevir. M1 ve M2 gerilimlerini işaretleriyle birlikte kaydet: hangi teker geri dönüyor?',
      'LN1’i beyaza, LN2’yi siyaha çevir ve tabloyu diğer dönüş için tekrarla.',
      'İki sensörü de siyah yap (robot kesişimin üstünde). Motorların neden düz gittiğini koddaki else satırından bul.',
      'Robot dünyasını yeniden aç, Telemetri’yi işaretle ve düz yoldaki hızı oku.',
      'Kodda HIZ değerini 200 yap, ↺ Baştan’a bas ve tur süresini 150’dekiyle karşılaştır.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (iki sensör beyazda)', V(150), '3,05 V'],
      ['M1 akımı (iki sensör beyazda)', `${f(iM(150), 0)} mA`, '407 mA'],
      ['M1 gerilimi (sol sensör siyahta)', V(-70), '−1,42 V'],
      ['M2 gerilimi (sol sensör siyahta)', V(170), '3,46 V'],
      ['Düz yolda hız', hiz(150), '51,6 cm/s'],
    ],
    errors: [
      'Sol ve sağ sensör kabloları yer değiştirmiş (LN1 → D3) → robot bandı görünce ondan uzaklaşır ve ilk virajda pistten çıkar → OUT uçlarını D2 ve D3 arasında değiştir.',
      'Pilin eksisi Arduino GND’sine bağlı değil → IN1–IN4 sinyallerinin dönüş yolu yoktur, motorlar kıpırdamaz → pil eksisi, L298N GND ve Uno GND’yi birleştir.',
      'HIZ 80’in altına indirilmiş → motorlar vınlar ama robot yerinden kalkmaz, çünkü PWM kalkış eşiğinin altındadır → HIZ’ı 100’ün üstüne çıkar.',
      'OUT1 ve OUT2 ters takılmış → düz gitmesi gereken robot kendi çevresinde döner → o motorun iki ucunu değiştir.',
    ],
    questions: [
      'PWM 150 iken motora neden 7,4 · 150/255 = 4,35 V değil de yaklaşık 3 V düşüyor?',
      'İki sensör de siyah görünce robot neden dönmez?',
      'Tezgâhta 407 mA ölçülen motor akımı pistte neden düşer?',
      'Döngüdeki delay(2) yerine delay(100) yazılsa robot bir ölçüm arasında kaç cm yol alır, bu neden tehlikelidir?',
    ],
    answers: [
      'L298N’in iki anahtarı (toplam 3,2 Ω) motorun 7,5 Ω’u ile seri bağlıdır ve gerilimi paylaşır: 4,35 · 7,5/10,7 = 3,05 V.',
      'İki sensörün birden siyah görmesi kesişim ya da enine bant demektir; hangi yana kaydığı belli değildir. Kod else satırına düşer ve düz devam eder.',
      'Dönen motor hızıyla orantılı bir geri EMF üretir; bu gerilim besleme gerilimine karşı koyar ve sargıdan yalnız sürtünmeyi yenecek kadar akım geçer.',
      `Hız yaklaşık ${f(speedAt(150), 0)} cm/s olduğundan 0,1 saniyede ${f(speedAt(150) * 0.1, 1)} cm gider. Bant 2,5 cm geniştir: robot iki okuma arasında bandı tümüyle geçip kaçırabilir.`,
    ],
    extend: [
      'Son görülen yanı bir değişkende tut: iki sensör de beyazken 300 ms’den uzun kalınırsa o yana dönerek bandı ara.',
      'Üçüncü bir TCRT5000 ekleyip (Sekiz pisti projesindeki gibi) kesişimi kesin olarak tanı.',
      'Dönüşte −70/170 yerine 40/170 dene; tur süresini ve robotun salınımını Telemetri’de karşılaştır.',
    ],
  },

  'Engelden kaçan robot': {
    aim: 'HC-SR04 ile öndeki engelin uzaklığını ölçüp 45 cm’nin altında geri çekilerek yön değiştiren bir robot kurmak; ses süresinden mesafe hesabını ve üç hareketin motor gerilimlerini doğrulamak.',
    theory: [
      'HC-SR04 bir ses darbesi yollar ve yankının dönüş süresini ECHO ucunda darbe olarak verir. Ses santimetre başına gidiş-dönüş yaklaşık 58 µs harcar; mesafe = süre / 58.',
      'Kod üç durum arasında geçer: önü açıkken ileri (130), engel yakınken geri (−140, 250 ms), ardından yerinde sağa dönüş (160/−160, 350 ms + rastgele 0–249 ms).',
      'Dönüş süresine rastgelelik eklenir. Hep aynı açıyla dönen robot iki engel arasında sonsuza dek gidip gelebilir; rastgele açı bu kilidi bozar.',
      `Durma payı: robot ${hiz(130)} ile giderken kodun iki ölçümü arasında (yaklaşık 20–30 ms) 1–2 cm yol alır. 45 cm’lik eşik bunun çok üstündedir ve dönmek için yer bırakır.`,
    ],
    design: [
      HDR,
      ['Engel eşiği', '45 cm', 'Yarıçapı 9 cm olan gövde geri çekilip dönerken engele değmesin'],
      ['İleri PWM', '130', `Ölçümler arasında az yol alsın: ${hiz(130)}`],
      ['Geri çekilme', '−140, 250 ms', 'Dönmeden önce engelden birkaç santimetre uzaklaşmak için'],
    ],
    procedure: [
      'Robot dünyasında programı çalıştır, “🗺 Harita (sonar)” kutusunu işaretle ve robotun engelleri nasıl haritaladığını izle.',
      'Pencereyi kapat. US1’e tıkla, Engel mesafesi’ni 100 cm yap ve M1 gerilimini kaydet.',
      'Engel mesafesi’ni 40 cm’ye indir. Seri monitörde yazılan “Engel: … cm” değerini oku.',
      'Aynı anda M1 gerilimini izle: önce eksi (geri), sonra artı (dönüş) olmalı. İki değeri de yaz.',
      'Mesafeyi 44, 45 ve 46 cm yapıp robotun hangi değerden sonra kaçmaya başladığını bul.',
      'Kodda random(250) ifadesini 0 yap, pistte 1 dakika çalıştır ve robotun aynı çizgiyi tekrarlayıp tekrarlamadığını izden gör.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (engel 100 cm)', V(130), '2,64 V'],
      ['Seri monitördeki mesafe (engel 40 cm)', `${f(Math.floor((40 * 58.2) / 58), 0)} cm`, '40 cm'],
      ['M1 gerilimi (geri çekilirken)', V(-140), '−2,85 V'],
      ['Açık alanda hız', hiz(130), '44,0 cm/s'],
    ],
    errors: [
      'TRIG ile ECHO yer değiştirmiş → pulseIn hiç darbe görmez, 0 döner; kod bunu 0 cm sayar ve robot durmadan geri çekilip döner → TRIG D11, ECHO D12 olsun.',
      'Eşik 10 cm gibi küçük seçilmiş → robot engele çok yaklaşır ve dönerken köşesi çarpar → eşiği en az gövde yarıçapının birkaç katı yap.',
      'İki teker de +160 ile sürülmüş (ikinci motorun eksi işareti unutulmuş) → “dön” komutunda robot engele doğru gider → dönüşte motorlar zıt işaretli olmalı.',
    ],
    questions: [
      '40 cm’deki engelin yankısı kaç mikrosaniye sonra döner?',
      'pulseIn 0 döndürürse (yankı hiç gelmezse) bu kod ne yapar? Nasıl düzeltilir?',
      'Dönüş süresine neden rastgele bir ek konmuş?',
      'Robot eğik duran bir duvara sonarla yaklaşırken neden duvarı görmeyebilir?',
    ],
    answers: [
      'Kabaca 40 · 58 = 2320 µs, yani 2,3 ms sonra döner.',
      '0 değeri 45’ten küçük olduğu için engel varmış gibi geri çekilip döner. Koşul d > 0 && d < 45 yapılırsa yankısız ölçüm yok sayılır.',
      'Hep aynı açıyla dönen robot iki duvar arasında aynı yolu tekrarlar. Rastgele ek her seferinde yeni bir yön verir ve robot alanın tamamına dağılır.',
      'Eğik yüzey sesi geldiği yöne değil başka yöne yansıtır; yankı alıcıya dönmez ve ölçüm “engel yok” gibi görünür.',
    ],
    extend: [
      'Sensörü bir servonun üstüne koyup sağa ve sola bakarak dönüş yönünü seç (Tarayan radarlı engelden kaçan projesi).',
      'Mesafe 45–90 cm arasındayken hızı mesafeyle orantılı düşür; duruşun ne kadar yumuşadığını Telemetri’de göster.',
    ],
  },

  'Labirent çözen robot': {
    aim: 'Ön ve sağ iki HC-SR04 ile sağ duvarı 20 cm’den izleyip labirentin çıkışını bulmak (sağ el kuralı); oransal düzeltmenin iki motora nasıl paylaştırıldığını ölçmek.',
    theory: [
      'Sağ el kuralı: sağ elini duvardan hiç ayırmadan yürürsen, duvarları birbirine bağlı bir labirentte er geç çıkışa ulaşırsın. Robotun “eli” sağdaki US2 sensörüdür (TRIG D3, ECHO D4).',
      'Öncelik sırası: sağda boşluk varsa (45 cm’den uzak) sağa sap; yoksa ve ön duvar 22 cm’den yakınsa yerinde sola dön; ikisi de değilse duvarı izle.',
      'Duvar izleme oransal denetimdir (P): hata = ölçülen − 20, düzeltme d = 3 · hata, en fazla ±45. Sol motor 150 + d, sağ motor 150 − d alır; duvardan uzaklaşınca robot sağa kıvrılır.',
      `Örnek: sağ duvar 25 cm’de ise d = 15; motorlar 165 ve 135 alır. Tezgâhta bu ${V(165)} ve ${V(135)} demektir.`,
    ],
    design: [
      HDR,
      ['Hedef uzaklık (HEDEF)', '20 cm', 'Robotun yarıçapı 9 cm; 60 cm’lik koridorda iki yanda da pay kalır'],
      ['Kazanç', '3 PWM / cm', '15 cm hatada ±45 sınırına ulaşır; dönüş sert ama ters yöne geçmez'],
      ['Boşluk eşiği', '45 cm', 'Hedefin iki katından çok: duvar bitti demektir'],
    ],
    procedure: [
      'Robot dünyasında labirenti Üstten kamerayla izle ve çıkışa varma süresini bilgi satırından yaz. Sonra pencereyi kapat.',
      'US1 (ön) 100 cm, US2 (sağ) 20 cm olsun. M1 ve M2 gerilimlerinin eşit olduğunu doğrula.',
      'US2’yi 25 cm yap; iki motor gerilimini kaydet ve farkı 3 · hata kuralıyla karşılaştır.',
      'US2’yi 100 cm yaparak sağda boşluk olan durumu ölç (170/70).',
      'US2’yi 25, US1’i 15 cm yap: robotun yerinde sola dönüşünde M1’in eksi olduğunu gör.',
      'Kodda kazancı 3 yerine 8 yap ve pistte duvarı izlerken salınım başlayıp başlamadığına bak.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (sağ duvar 20 cm)', V(150), '3,05 V'],
      ['M1 gerilimi (sağ duvar 25 cm)', V(150 + 3 * 5), '3,35 V'],
      ['M2 gerilimi (sağ duvar 25 cm)', V(150 - 3 * 5), '2,74 V'],
      ['M2 gerilimi (sağda boşluk)', V(70), '1,42 V'],
      ['M1 gerilimi (ön duvar 15 cm)', V(-150), '−3,05 V'],
    ],
    errors: [
      'İki sonarın ECHO uçları karışmış → robot ön duvarı sağ duvar sanır, ilk köşede çarpar → US1 D11/D12, US2 D3/D4 olsun.',
      'Düzeltmenin işareti ters (150 − d, 150 + d) → robot duvardan uzaklaştıkça daha çok uzaklaşır ve ortada daireler çizer → sol motora + d ver.',
      'if sırası değiştirilmiş, önce ön duvara bakılıyor → sağda açıklık varken bile sola dönülür ve sağ el kuralı bozulur → önce sağdaki boşluğu sına.',
    ],
    questions: [
      'US2 25 cm gösterirken iki motorun PWM değerleri nedir ve robot hangi yana kıvrılır?',
      'constrain sınırı ±45 olmasaydı, sağ duvar 44 cm’de iken ne olurdu?',
      'Sağ el kuralı hangi tür labirentte çıkışı bulamaz?',
      'Neden iki sensör aynı anda değil de art arda ölçülüyor?',
    ],
    answers: [
      'Hata 5 cm, d = 15: sol 165, sağ 135. Sol teker hızlı olduğu için robot sağa, yani duvara doğru kıvrılır.',
      'd = 72 olur; motorlar 222 ve 78 alır. Robot duvara çok sert dalar ve hedefi aşıp salınır.',
      'Çıkış, dış duvara bağlı olmayan bir adanın içindeyse ya da robot böyle bir adanın çevresinde başlarsa aynı duvarın çevresinde dolanıp durur.',
      'Sonarlar aynı frekansta ses yollar. Birlikte çalışırlarsa biri diğerinin yankısını duyar ve yanlış mesafe okur.',
    ],
    extend: [
      'Türev terimi ekle: hatanın bir önceki ölçümden farkını da düzeltmeye kat ve duvar boyunca salınımı izden karşılaştır.',
      'Kuralı sol el kuralına çevir (yan sonarı sola taşı) ve aynı labirentte hangisinin daha kısa sürdüğünü ölç.',
    ],
  },

  'Mini sumo robotu': {
    aim: 'Beyaz kenarı gören iki TCRT5000 ve rakibi arayan bir HC-SR04 ile ringde kalıp rakibi iten bir sumo robotu kurmak; davranış önceliklerini ve tam güçte motorun ısınmasını incelemek.',
    safety: ['Tam güçte tekerleği sıkışmış motor anma gücünü aşar ve ısınır: gerçek robotta motoru birkaç saniyeden uzun zorlama, 7,4 V pilin uçlarını kısa devre etme.'],
    theory: [
      'Ring siyah, kenar çizgisi beyazdır. TCRT5000 siyahta HIGH, beyazda LOW verir; LOW “düşmek üzeresin” demektir.',
      'Davranışlar öncelik sırasındadır: önce ringde kal, sonra rakibi it, en son ara. Kenar koşulu sağlanınca return ile döngü biter ve alttaki satırlar hiç çalışmaz.',
      'Rakip 70 cm’den yakınsa iki motor da 255 alır. İtme kuvveti motorun torkuyla, tork da akımla orantılıdır; bu yüzden en büyük itme tam gerilimdedir.',
      `Rakibe dayanıp duran tekerlek tezgâhtaki gibi sıkışıktır: motor gücü V²/R = ${f(vM(255) ** 2 / TT.R)} W olur ve ${f(3, 0)} W’lık anma gücünü geçer. Simülatör “aşırı ısınıyor” uyarısı verir.`,
    ],
    design: [
      HDR,
      ['Başlangıç beklemesi', '500 ms', 'Yarışma geleneğindeki başlama gecikmesinin kısaltılmışı'],
      ['Geri kaçış', '−220, 220 ms', 'Kenarda hızla ağırlık merkezini ringin içine çekmek için'],
      ['Saldırı eşiği', '70 cm', 'Ringin yarıçapından (77 cm) biraz küçük: karşı kenarı rakip sanmaz'],
    ],
    procedure: [
      'Robot dünyasını aç, Kumanda bölümünden rakibi Kolay seç ve bir maçı izle. Raunt sonucunu bilgi satırından yaz.',
      'Pencereyi kapat. LN1 ve LN2’yi beyaza çevir: 0,5 saniyelik beklemeden sonra M1 geriliminin eksi olduğunu gör ve değerini kaydet.',
      'İki sensörü siyaha çevir, US1 mesafesini 100 cm yap. M1 ve M2 zıt işaretli olmalı: robot dönerek arıyor.',
      'Mesafeyi 60 cm’ye indir. Motor gerilimini, akımını ve gücünü oku; çıkan ısınma uyarısını not et.',
      '60 cm’deyken LN1’i beyaza çevir. Rakip önde olduğu halde robotun önce kenardan kaçtığını doğrula.',
      'Rakibi Zor yap ve saldırı eşiğini 70 yerine 40 cm yaparak kaç rauntta kazandığını karşılaştır.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (beyaz kenarda geri)', V(-220), '−4,47 V'],
      ['M1 gerilimi (rakip ararken)', V(150), '3,05 V'],
      ['M1 gerilimi (rakip 60 cm’de)', V(255), '5,18 V'],
      ['M1 gücü (tam güç, teker sıkışık)', `${f(vM(255) ** 2 / TT.R)} W`, '3,58 W'],
    ],
    errors: [
      'Çizgi izleyen robottan kopyalama: beyaz yerine siyah (HIGH) kenar sayılmış → robot ringin ortasında durmadan geri kaçar → kenar koşulu digitalRead(...) == LOW olmalı.',
      'Kenar dalının sonundaki return silinmiş → robot kaçıştan sonra kenara yeniden bakmadan saldırı ya da arama komutu verir; ilk kaçış yettiği sürece fark görünmez (uygulamada maç aynı sürede biter), yetmezse robot kenara doğru sürer → return’ü geri koy.',
      'Tek taraflı kaçış: hep aynı yöne dönülüyor → sağ kenarda yanlış yöne dönüp çizgiye paralel kalır → hangi sensörün gördüğüne göre dönüş yönünü seç.',
    ],
    questions: [
      'Rakip 60 cm’de ve sol sensör beyazda ise robot ne yapar? Koddaki hangi satır bunu sağlar?',
      'Rakibi iterken motorun gücü neden serbest gidiştekinden çok daha büyüktür?',
      'Saldırı eşiği 150 cm olsaydı robot nasıl davranırdı?',
      'Sensörlerin gövdenin önünde olması neden önemlidir?',
    ],
    answers: [
      'Kenardan kaçar: kenar koşuluna önce bakılır ve dalın sonundaki return, saldırı satırına inilmesini engeller.',
      'Rakibi iten tekerlek neredeyse durur, geri EMF kaybolur ve akımı yalnız dirençler sınırlar: yaklaşık 0,69 A ve 3,6 W. Serbest giderken akım bunun üçte birinden azdır.',
      'Ringin dışındaki cisimleri de rakip sanıp hep ileri atılırdı; ringi dışa doğru terk etme olasılığı artardı.',
      'Kenar, tekerlekler ringden çıkmadan görülmelidir. Sensör arkada olsaydı robot çizgiyi gördüğünde ön yarısı çoktan dışarıda olurdu.',
    ],
    extend: [
      'Arama hareketini ringin ortasına doğru bir spirale çevir ve üç maçlık sonuçları karşılaştır.',
      'Rakip 20 cm’den yakınken her 300 ms’de kısa bir geri-ileri hamle yap; sıkışan motorun ortalama gücü nasıl değişiyor, ölç.',
    ],
  },

  'Denge robotu (ters sarkaç)': {
    aim: 'İki tekerlekli gövdeyi MPU6050’nin ölçtüğü eğime göre PID ile ayakta tutmak; oransal terimin doyuma ne kadar çabuk ulaştığını ve denetim kapanınca devrilme süresini görmek.',
    theory: [
      'Ters sarkaç, ağırlık merkezi desteğin üstünde kalan cisimdir (parmak ucunda süpürge). Kendi haline bırakılırsa küçük bir eğim büyüyerek devrilmeye gider; ayakta kalması için desteğin sürekli gövdenin altına kaydırılması gerekir.',
      'Kod dört terim toplar: Kp · açı, Ki · açının birikimi, Kd · açısal hız ve ortalama hıza göre hedef açıyı kaydıran küçük Kv terimi. Kv olmasa robot dik durur ama yavaşça odanın öbür ucuna kayar.',
      `Kp = 150 PWM/° olduğundan yalnız P terimi bile 255/150 = ${f(255 / 150, 1)}° eğimde tam güce ulaşır. Buna doyum denir: daha büyük eğimde motor daha fazla itemez.`,
      'Eğim 45°’yi geçince robot artık toparlanamaz; kod motorları durdurur ve birikimi sıfırlar. Bu hem motoru korur hem de elle kaldırınca düzgün başlatır.',
    ],
    design: [
      HDR,
      ['Kp', '150 PWM/°', '1° eğimde PWM 150: kalkış eşiğinin (yaklaşık 85) üstünde bir tepki verir'],
      ['Kd', '6 PWM/(°/s)', 'Düşerken hızı artan gövdeye erken karşı koyar, salınımı söndürür'],
      ['Döngü beklemesi', '4 ms', 'Devrilme yarım saniyeden kısa sürer; denetim bunun çok altında bir aralıkla çalışmalı'],
    ],
    procedure: [
      'Robot dünyasında robotu 10 saniye çalıştır; bilgi satırından eğimi ve “ayakta” süresini oku.',
      'Kodda Kp, Ki ve Kd’yi 0 yapıp ↺ Baştan’a bas. Robotun kaç saniyede düştüğünü yaz, sonra eski değerleri geri koy.',
      'Pencereyi kapat. Kodda geçici olarak Ki, Kd ve Kv’yi 0 yap; IMU1’e tıklayıp X eğimi’ni 1° ver ve M1 gerilimini ölç.',
      'X eğimi’ni −1° yap: M1’in işareti değişmeli. Robot hangi yana eğilirse tekerler o yana koşuyor.',
      'Özgün kazançlara dön, X eğimi’ni 2° ve sonra 50° yap; doyumu ve güvenlik durmasını kaydet.',
      'Robot dünyasında yalnız Kd’yi 0 yap. Robot uygulamada yine ayakta kalır; 10. saniyede Telemetri’deki “sensör salınımı” satırını karşılaştır: genlik hemen hemen aynıdır, sıklık 0,6 Hz’ten 1,4 Hz’e çıkar. Gerçek robotta dişli boşluğu ve gecikme yüzünden aynı değişiklik çoğu zaman titremeye yol açar.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (yalnız P, 1° eğim)', V(150), '3,05 V'],
      ['M1 gerilimi (özgün kod, 2° eğim)', V(Math.min(255, 150 * 2)), '5,18 V'],
      ['M1 gerilimi (50° eğim)', V(0), '0,00 V'],
      ['Ayakta kalma süresi (Kp, Ki, Kd sıfır)', 'devrilir', '0,48 s'],
      ['Özgün kazançlarla ilk 5 s', 'ayakta kalır', 'ayakta kalır'],
    ],
    errors: [
      'MPU6050 modülü gövdeye ters takılmış → robot öne eğilince geri kaçar ve anında düşer → açının işaretini kodda değiştir ya da modülü çevir.',
      'SDA ile SCL (A4/A5) yer değiştirmiş → açı hep 0 okunur, motorlar çalışmaz ve robot devrilir → SDA A4’e, SCL A5’e.',
      'loop içine Serial.print ile uzun satırlar eklenmiş → döngü uzar, denetim gecikir ve robot titreyerek düşer → yazdırmayı seyrelt ya da 115200 baud kullan.',
    ],
    questions: [
      'Yalnız P terimi varken motor hangi eğimde doyuma girer?',
      'Robot öne eğilince tekerler neden geriye değil öne döner?',
      'Kd terimi hangi sensör bilgisini kullanır ve ne işe yarar?',
      'Kazançlar sıfırken robot neden hemen değil de yarım saniyede düşer?',
    ],
    answers: [
      `255/150 = ${f(255 / 150, 1)}°. Bunun üstünde PWM 255’te kalır, düzeltme artık büyümez.`,
      'Ağırlık merkezi öne kaymıştır. Desteği (tekerleri) onun altına getirmek gerekir; geriye dönmek eğimi daha da büyütürdü.',
      'Jiroskobun verdiği açısal hızı. Gövde hızla düşerken açı daha küçükken bile güçlü tepki verir, dikleşirken de frenleyip aşmayı azaltır.',
      'Gövde 3° gibi küçük bir eğimle başlar; yerçekimi torku başta küçüktür ve eğim büyüdükçe üstel olarak artar.',
    ],
    extend: [
      'Kp’yi 150’den 60’a adım adım düşür ve robotun ayakta kalabildiği en küçük değeri bul.',
      'Bir potansiyometreyi A0’a bağlayıp hedef açıya ±2° ekle: robot eğilerek ileri-geri yürür.',
    ],
  },

  'Bluetooth kumandalı araba': {
    aim: 'HC-05 üzerinden gelen tek harflik komutlarla arabayı sürmek; seri haberleşmeyi, komut çözümlemeyi ve hız basamaklarının motora yansımasını ölçmek.',
    theory: [
      'HC-05, telefonla kurduğu kablosuz bağlantıyı düz bir seri porta çevirir. Saniyede 9600 bit hızında bir harf (başla ve dur bitleriyle 10 bit) yaklaşık 1 ms sürer.',
      'Uno’nun asıl seri portu bilgisayara ayrıldığı için kod SoftwareSerial ile D2 (alıcı) ve D3 (verici) pinlerinde ikinci bir seri port açar. Bağlantı çaprazdır: modülün TXD’si Arduino’nun alıcısına gider.',
      `1–9 rakamları hızı 90–255 aralığına yayar: map(6, 1, 9, 90, 255) = ${map(6, 1, 9, 90, 255)}. Rakam yalnız değişkeni değiştirir; motorlar yeni hızı bir sonraki F, B, L ya da R ile alır.`,
      'L ve R komutlarında tekerlekler hızın üçte ikisiyle zıt yönde döner; araba yerinde çevrilir.',
    ],
    design: [
      HDR,
      ['Başlangıç hızı', '180', `Rahat kontrol edilen orta hız: ${hiz(180)}`],
      ['En küçük hız basamağı', '90', 'Motorun kalkış eşiğinin (yaklaşık 85) hemen üstü'],
      ['Dönüş oranı', '2/3', 'Yerinde dönüş düz gidişten daha hassas olsun diye'],
    ],
    procedure: [
      'Robot dünyasında Bluetooth kumanda tuşlarıyla (ya da klavyenin ok tuşlarıyla) arabayı sür; tuşu bırakınca “S” gittiğini son komut satırından gör.',
      'Pencereyi kapat ve BT1’e tıkla: Özellikler’de Telefon (Bluetooth terminal) kutusu açılır. F yazıp gönder, M1 ve M2 gerilimini kaydet.',
      'L gönder; iki motorun zıt işaretli ve daha küçük gerilimde olduğunu yaz.',
      '6 gönder ve gerilimin değişmediğini gör. Ardından F gönder, yeni gerilimi kaydet.',
      'S gönder. Seri monitörde sırasıyla bütün komutların yazıldığını denetle.',
      'Küçük harf f gönder: seri monitöre yazılır ama araba kıpırdamaz. Nedenini kodda bul.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (F komutu)', V(180), '3,66 V'],
      ['M1 gerilimi (L komutu)', V((-180 * 2) / 3), '−2,44 V'],
      ['M1 gerilimi (6 ve F komutu)', V(map(6, 1, 9, 90, 255)), '3,92 V'],
      ['Düz gidişte hız (hız 180)', hiz(180), '59,7 cm/s'],
    ],
    errors: [
      'TXD → D3, RXD → D2 bağlanmış → hiçbir komut ulaşmaz, seri monitör boş kalır → verici ile alıcı çapraz olmalı: TXD D2’ye, RXD D3’e.',
      'bt.begin hızı modülünkinden farklı (ör. 38400) → gerçek kartta seri monitörde anlamsız işaretler görünür, araba tepki vermez (uygulama hız uyuşmazlığını canlandırmaz, araba yine çalışır) → iki tarafı da 9600 yap.',
      'Rakam gönderip hızın hemen değişmesi beklenmiş → araba aynı hızla gider → hız değişkeni yeni hareket komutuyla uygulanır; ardından F gönder.',
    ],
    questions: [
      'Bir harflik komutun havada değil kabloda geçme süresi 9600 baud’da kaç milisaniyedir?',
      '“3” komutu hız değişkenini kaç yapar?',
      'Tuş bırakılınca gönderilen S harfi bağlantı koparsa ulaşmaz. Araba ne yapar, nasıl önlenir?',
      'Modülün TXD ucu neden Arduino’nun D2 pinine gider?',
    ],
    answers: [
      '10 bit / 9600 = 1,04 ms.',
      `map(3, 1, 9, 90, 255) = 90 + 2 · 165/8 = ${map(3, 1, 9, 90, 255)} (kesir atılır).`,
      'Son komutu sürdürür ve gitmeye devam eder. Kodda son komutun zamanı tutulup 500 ms boyunca yenisi gelmezse motorlar durdurulursa önlenir.',
      'Bir tarafın gönderdiğini öbür taraf almalıdır: SoftwareSerial’de ilk sayı alıcı pindir, bu yüzden modülün vericisi D2’ye bağlanır.',
    ],
    extend: [
      'Son komuttan 500 ms sonra arabayı durduran bir zaman aşımı ekle ve kumanda bırakılmadan pencere kapatılınca çalıştığını dene.',
      'Bir Sharp IR sensörü ekleyip çarpışma freni yap (bir sonraki kumandalı araba projesindeki gibi).',
      'G ve H harfleriyle ileri-sola ve ileri-sağa kavisli gidiş ekle.',
    ],
  },

  'Joystick ile robot kol': {
    aim: 'İki joystickle dört servolu bir kolu elle sürmek; joystick geriliminin açı hızına çevrilmesini, ölü bandı ve açma-kapama düğmesinin kenar algılamasını ölçmek.',
    theory: [
      'Joystick iki potansiyometredir: kol ortadayken her eksen yaklaşık 2,5 V, uçlarda 0 V ve 5 V verir. analogRead bunu 0–1023 arasına çevirir.',
      'Bu projede kolun konumu açıyı değil açının değişme hızını belirler: sapma / 512 · 2° her döngüde açıya eklenir. Kolu bırakınca servo olduğu yerde kalır.',
      'Ölü bant: ortadan sapma 60’tan küçükse yok sayılır. Joystick bırakıldığında tam 512’ye dönmez; ölü bant olmasa kol kendi kendine yavaşça kayardı.',
      'Servolar ayrı 6 V pilden beslenir, yalnız eksiler ortaktır. Simülatörde duran bir servo 5 V’ta 8 mA çeken bir yük gibidir; hareket ederken akım kat kat artar ve Uno’nun 5 V hattını çökertebilir.',
    ],
    design: [
      HDR,
      ['Döngü süresi', '20 ms', 'Servo sinyali de 20 ms’de bir yenilenir; daha sık yazmak işe yaramaz'],
      ['En büyük adım', '2° / döngü', 'Saniyede en çok 100°: gözle izlenebilir, servonun hızının altında'],
      ['Omuz ve dirsek sınırları', '15–170° ve 10–170°', 'Kol masaya ya da kendi gövdesine çarpmasın'],
    ],
    procedure: [
      'Robot dünyasında Joystick kaydırıcılarıyla kolu gezdir, “Bas (SW)” ile kıskacı kapatıp bir küpü taşımayı dene. Sonra pencereyi kapat.',
      'Kollar ortadayken pile tıkla ve dört servonun birlikte çektiği akımı oku.',
      'JOY1’in VRx ucuyla GND arasına Voltmetre bağla; X ekseni’ni %75 yap ve gerilimi yaz.',
      'Taban açısını görmek için kodda setup’a Serial.begin(9600), döngünün sonuna Serial.println(aT) ekle. X ekseni’ni %75 yap ve seri monitörde açının saniyede kaç derece arttığını oku.',
      'X ekseni’ni %55 yap: açının değişmediğini gör. Ölü bandın kenarını %1’lik adımlarla bul.',
      'JOY2’nin Kola bas düğmesine iki kez bas: SV4’ün kolu her basışta konum değiştirmeli. D9’a bağladığın Mantık analizöründe darbe genişliğini oku ve açı = (µs − 500)/2000 · 180 ile açıya çevir.',
    ],
    expected: [
      EXP,
      ['Pil akımı (servolar dururken)', `${f(4 * 8 * (6 / 5), 1)} mA`, '38,4 mA'],
      ['Taban açısı (X %75, 0,5 s)', `${f(90 + (0.5 / 0.02) * ((Math.floor(0.75 * 1023) - 512) / 512) * 2, 1)}°`, '114,9°'],
      ['VRx gerilimi (X %75)', `${f(5 * 0.75)} V`, '3,75 V'],
      ['Taban açısı (X %100, 0,5 s)', `${f(90 + (0.5 / 0.02) * ((1023 - 512) / 512) * 2, 1)}°`, '139,9°'],
      ['Kıskaç açısı (SW bir kez basıldı)', `${f(25, 0)}°`, '25°'],
    ],
    errors: [
      'Servo pilinin eksisi Arduino GND’sine bağlanmamış → sinyalin ortak ucu yoktur, servolar titrer ya da hiç dönmez → iki kaynağın eksisini birleştir.',
      'SW ucu INPUT yerine INPUT_PULLUP yapılmamış → pin boşta kalır, kıskaç rastgele açılıp kapanır → pinMode(4, INPUT_PULLUP) kullan.',
      'Kenar algılama silinmiş, yalnız b == LOW koşuluna bakılıyor → düğme basılı kaldıkça kıskaç her 20 ms’de bir durum değiştirir → önceki okuma ile karşılaştır.',
    ],
    questions: [
      'X ekseni %75 iken taban servosu saniyede kaç derece döner?',
      'Ölü bant ±60 olduğuna göre joystick ortadan yaklaşık yüzde kaç oynayınca kol harekete başlar?',
      'Servolar Uno’nun 5 V pininden beslenseydi ne olabilirdi?',
      'Kıskaç kodu “b == LOW && onceki == HIGH” koşulunu neden arıyor?',
    ],
    answers: [
      `Sapma 255/512 · 2° = ${f((255 / 512) * 2)}° her 20 ms’de; saniyede 50 döngüyle yaklaşık ${f((255 / 512) * 100, 0)}°/s.`,
      '60/1023 = %5,9; yani kol ortadan yaklaşık %6 oynayınca.',
      'Dört servo birden hareket ederken yüzlerce miliamper çeker; Uno’nun 5 V hattı düşer ve kart yeniden başlar. Ayrı pil bu sıçramayı karttan uzak tutar.',
      'Bu koşul yalnız basış anında bir kez doğru olur. Böylece düğme ne kadar basılı tutulursa tutulsun kıskaç bir kez değişir.',
    ],
    extend: [
      'Kıskaç basılı iken adımı yarıya indir: küp tutulurken kol daha yumuşak hareket etsin.',
      'Dört açıyı bir diziye kaydedip ikinci düğmeyle yeniden oynatan bir “öğret-tekrarla” kipi yaz.',
      'Seri monitöre her saniye üç açıyı yazdır ve ters kinematik projesindeki açılarla karşılaştır.',
    ],
  },

  'Robot kol: ters kinematikle al-bırak': {
    aim: 'Küplerin santimetre cinsinden konumlarından üç servonun açısını hesaplamak (ters kinematik) ve bu açılarla iki küpü kendi kutularına taşımak.',
    theory: [
      'İleri kinematik açılardan uç noktanın yerini bulur; ters kinematik tersini yapar: istenen (x, y, z) için taban, omuz ve dirsek açılarını verir.',
      'Taban yalnız yatay yöne bakar: açı = 90° + atan2(z, x). Kırmızı küp (16, 5) cm’de olduğundan 90 + 17,4 = 107,4° çıkar.',
      `Omuz ve dirsek bir üçgendir: kolların boyu ${f(ARM.L1, 1)} ve ${f(ARM.L2, 1)} cm, üçüncü kenar omuzdan bileğe uzaklık. Kosinüs kuralı dirsek bükümünü, atan2 omuz açısını verir.`,
      'Kosinüs değeri −1 ile 1 arasında değilse üçgen kurulamaz: nokta kolun erişemeyeceği yerdedir ve kod “Erisilemez!” yazar.',
      'git() hareketi 25 ara adıma böler, her adım 20 ms sürer. Servo hedefe birden değil 0,5 saniyede yumuşakça gider; küp savrulmaz.',
    ],
    design: [
      HDR,
      ['Tutma yüksekliği', '2,1 cm', '3 cm’lik küpün orta-üst kısmından kavrar'],
      ['Yaklaşma yüksekliği', '8 cm', 'Küpün üstünden dik inmek için; yandan gelirse küpü devirir'],
      ['Kıskaç beklemesi', '250 ms', 'Servonun 65° kapanmasına ve tutuşun oturmasına yeter'],
    ],
    procedure: [
      'Robot dünyasını aç, ↺ Baştan’a bas ve bilgi satırındaki açıları izle; “2 / 2 yerinde” yazısını bekle.',
      'Pencereyi kapat. Kodda git() işlevinin sonuna hT, hO ve hD’yi yazdıran üç Serial.println satırı ekle; ikinci çağrının (küpü tutma noktası) üç açısını kaydet.',
      '(16; 2,1; 5) noktası için taban, omuz ve dirsek açılarını kosinüs kuralıyla elle hesapla; ölçtüklerinle karşılaştır.',
      'Seri monitörde “Gorev tamam” yazana kadar geçen süreyi ölç; git ve kıskaç beklemelerini toplayıp doğrula.',
      'Kodda kırmızı küpün konumunu 24 cm’ye çek ve seri monitörde “Erisilemez!” iletisini gör.',
      'Adım sayısını 25 yerine 5 yap; Robot dünyasında hareketin nasıl sertleştiğini gözle.',
    ],
    expected: [
      EXP,
      ['Taban açısı (kırmızı küpün üstünde)', `${f(armIK(16, 2.1, 5).base, 1)}°`, '107,4°'],
      ['Omuz açısı (küpü tutarken)', `${f(armIK(16, 2.1, 5).shoulder, 1)}°`, '34,5°'],
      ['Dirsek açısı (küpü tutarken)', `${f(armIK(16, 2.1, 5).elbow, 1)}°`, '54,2°'],
      ['Görev süresi', `${f(0.3 + 2 * (6 * 25 * 0.02 + 3 * 0.25) + 25 * 0.02)} s`, '8,31 s'],
    ],
    errors: [
      'atan2(x, z) yazılmış (sıra ters) → kol küpün yönüne değil ayna yönüne döner → sırası atan2(z, x) olmalı.',
      'Radyan sonuç dereceye çevrilmeden servoya yazılmış → bütün servolar 0–3° arasında kıpırdar → degrees() ile çevir.',
      'Omuz (D5) ile dirsek (D6) sinyalleri yer değiştirmiş → kol masaya iner ya da geriye katlanır → sinyal kablolarını koddaki attach sırasıyla eşle.',
    ],
    questions: [
      'Kırmızı küpün (16, 5) konumundan taban açısını hesapla.',
      'Görev süresi yaklaşık 8,3 saniye. Bunun ne kadarı kıskaç beklemesidir?',
      'Kol en çok ne kadar uzağa erişebilir ve hangi satır bunu denetler?',
      'Küpün üstüne önce 8 cm’den gelinmesi neden gerekir?',
    ],
    answers: [
      `90 + atan2(5, 16) = 90 + ${f(Math.atan2(5, 16) * DEG, 1)} = ${f(90 + Math.atan2(5, 16) * DEG, 1)}°.`,
      'Altı kıskaç hareketi · 0,25 s = 1,5 s; geri kalanı 13 git() hareketi (6,5 s) ve başlangıçtaki 0,3 saniyelik beklemedir.',
      `Omuzdan bileğe en çok L₁ + L₂ = ${f(ARM.L1 + ARM.L2, 1)} cm. Kosinüs değerini sınayan “if (c < -1 || c > 1)” satırı bunun ötesini reddeder.`,
      'Kol alçaktan yatay gelirse açık çeneler küpe yandan çarpar. Dik iniş küpü iki çenenin arasına alır.',
    ],
    extend: [
      'Üçüncü bir küp için tasi() çağrısı ekle ve toplam süreyi önceden hesaplayıp ölçümle karşılaştır.',
      'Doğrusal ara değer yerine yumuşak başlayıp biten bir eğri (k · k · (3 − 2k)) kullan; hareketin izini karşılaştır.',
      'Konumları seri monitörden “x z” biçiminde alan bir sürüm yaz.',
    ],
  },

  'Robot kol: renk sensörüyle ayıklama': {
    aim: 'TCS34725 ile besleme noktasındaki küpün rengini okuyup, kolu ters kinematikle o rengin kutusuna götürerek küçük bir ayıklama istasyonu kurmak.',
    theory: [
      'TCS34725 yansıyan ışığı kırmızı, yeşil ve mavi süzgeçlerin ardından üç sayı olarak ölçer. En büyük kanal küpün rengini verir.',
      'Gri masada üç kanal birbirine yakındır. Kod bunu mx · 2 < mn · 3 ile ayırır: en büyük kanal en küçüğün 1,5 katından azsa “küp yok” sayılır.',
      'Mutlak değerler yerine oran kullanmak işe yarar, çünkü ortam ışığı ikiye katlandığında üç kanal birlikte büyür ama oranları değişmez.',
      'Her küp için kol yedi hareket (her biri 20 adım · 20 ms = 0,4 s) ve üç kıskaç beklemesi (0,25 s) yapar; çevrim süresi bunların toplamıdır.',
    ],
    design: [
      HDR,
      ['Renk oranı eşiği', '1,5', 'Beyaz ve gride oran 1’e yakın, renkli küplerde 2’nin üstünde'],
      ['Besleme noktası', '(17, 0) cm', 'Kolun tam önünde: taban 90°’de kalır, küp hep aynı yerden alınır'],
      ['Kutular', '(3, 16), (3, −16), (13, −12)', 'Birbirinden en az 10 cm uzak ve kolun erişimi içinde'],
    ],
    procedure: [
      'Robot dünyasında 6 küplük bandı sonuna kadar izle; bilgi satırında yanlış kutuya düşen küp olup olmadığına bak.',
      'Pencereyi kapat. COL1’e tıkla, Önündeki renk’i beyaz yap: kol bekleme konumunda durmalı. git() sonuna hT, hO ve hD’yi yazdıran satırlar ekle.',
      'Rengi yeşile çevir; seri monitörde “yesil” satırını, tutma noktasındaki omuz açısını ve yeşil kutudaki taban açısını oku.',
      'Rengi mavi bırak ve seri monitörde iki “kup” satırı arasındaki süreyi ölç; hareket sayısından hesapladığınla karşılaştır.',
      'Sarı rengi dene. Hangi kutuya gittiğini gör ve nedenini kanal değerleriyle açıkla.',
      'Oran eşiğini 3/2 yerine 6/2 yap; hangi renklerin artık “küp yok” sayıldığını bul.',
    ],
    expected: [
      EXP,
      ['Omuz açısı (besleme noktasında tutarken)', `${f(armIK(17, 2.1, 0).shoulder, 1)}°`, '33,4°'],
      ['Taban açısı (yeşil kutunun üstünde)', `${f(armIK(3, 10, -16).base, 1)}°`, '10,6°'],
      ['Bir küpün çevrim süresi', `${f(7 * 20 * 0.02 + 3 * 0.25)} s`, '3,55 s'],
      ['Seri monitördeki renk (yeşil küp)', 'yesil', 'yesil'],
    ],
    errors: [
      'Sensörün VIN ucu boşta → “Renk sensoru yok!” yazılır ve bütün kanallar 0 okunur, kol hiç kalkmaz → VIN’i 5V’a bağla.',
      'Eşik kaldırılmış, doğrudan en büyük kanal alınıyor → kol masanın grisini de renk sanıp boşluğu taşımaya başlar → oran koşulunu geri koy.',
      'Kırmızı ve mavi kutunun z işaretleri karışmış → renk doğru yazılır ama küp yanlış kutuya düşer → koordinatları robotun sağı artı, solu eksi olacak biçimde düzelt.',
    ],
    questions: [
      'Yeşil örnek (40, 170, 70) neden “küp yok” sayılmaz? Oranı hesapla.',
      'Ortam ışığı yarıya inerse karar değişir mi?',
      'Dakikada en çok kaç küp ayıklanabilir ve süre nereden kısaltılır?',
      'Sarı bir küp gelirse program hangi kutuyu seçer, neden?',
    ],
    answers: [
      'En büyük 170, en küçük 40: oran 4,25. Eşik 1,5 olduğundan renkli kabul edilir ve en büyük kanal yeşildir.',
      'Hayır. Üç kanal da yarıya iner, oranları aynı kalır; yalnız çok karanlıkta gürültü oranı bozar.',
      `60 / 3,55 = ${f(60 / (7 * 0.4 + 0.75), 0)} küp. Kutudan sonra bekleme konumuna dönmeden doğrudan beslemeye gidilirse bir hareket (0,4 s) kazanılır.`,
      'Sarıda kırmızı ve yeşil birlikte yüksektir. mx == r koşuluna önce bakıldığı için kırmızı en büyükse kırmızı kutuya gider; dördüncü bir renk için iki kanalın oranı da ayrıca denetlenmelidir.',
    ],
    extend: [
      'Renk başına sayaç tut ve bant bitince seri monitöre bir özet yazdır.',
      'Sarı için dördüncü bir kutu ve yeni bir karar kuralı ekle.',
      'Tanımadığı renkte küpü alıp ayrı bir “ıskarta” noktasına bırakmasını sağla.',
    ],
  },

  'Robot kol: üç küplük kule': {
    aim: 'Üç küpü aynı noktaya üst üste koymak; bırakma yüksekliğinin kat sayısıyla nasıl arttığını ve küçük bir yükseklik payının kuleyi neden ayakta tuttuğunu görmek.',
    theory: [
      'Bir küpün kenarı 3 cm’dir. k. kat (0’dan başlayarak) için kıskacın yüksekliği y = 2,1 + 3k olur: masadaki küp 2,1 cm’den, ikinci kat 5,1 cm’den, üçüncü kat 8,1 cm’den bırakılır.',
      'Kod bırakırken y + 0,4 cm’de durur. Bu 4 mm’lik pay olmasa üstteki küp alttakine bastırılır ve kule kayar; pay çok büyük olsa küp düşerek yerleşir.',
      'Taşıma yüksekliği y + 4 cm’dir: kol elindeki küple kuleye yandan yaklaşırken üst kata çarpmaz.',
      'Hareketler farklı hızdadır: uzun yollar 20 adım, inişler 10–15 adım. Adım sayısı kısa yolda büyükse hareket yavaş ve hassas olur.',
    ],
    procedure: [
      'Robot dünyasında kulenin kurulmasını izle; “3 / 3 yerinde” yazısını ve süresini kaydet.',
      'Pencereyi kapat, git() sonuna Serial.println(hT) ekleyip programı baştan başlat. Kuleye her gidişte aynı taban açısının yazıldığını gör ve bu açıyı kaydet.',
      'Kule noktası (6, 12) için taban açısını atan2 ile hesapla.',
      'Seri monitörde “Kule tamam!” yazana kadar geçen süreyi ölç; adım sayılarını toplayarak doğrula.',
      'Kodda y + 0,4 değerini y − 0,6 yap. Uygulamada kule yine kurulur, çünkü kıskaçtaki küp ötekilere çarpmaz. Gerçek kolda küpün altı alttaki küpün üstünden kaç mm aşağı inmek isterdi, hesapla.',
      'Küpün geliş sırasını değiştirip (kx, kz dizileri) yanlış katta duran küp sayısını oku.',
    ],
    expected: [
      EXP,
      ['Taban açısı (kule noktasında)', `${f(90 + Math.atan2(12, 6) * DEG, 1)}°`, '153,4°'],
      ['Görev süresi', `${f(2 * 20 * 0.02 + 3 * ((20 + 10 + 10 + 20 + 15 + 10) * 0.02 + 3 * 0.25))} s`, '8,16 s'],
      ['Kule yüksekliği', `${f(3 * ARM.cube, 0)} cm`, '9 cm'],
    ],
    errors: [
      'Bırakma yüksekliği bütün katlarda 2,1 cm → gerçek kolda ikinci küp birinciye bastırılır, kule devrilir (uygulamada küpler iç içe geçer ve kule yine kurulur) → k · KUP terimini ekle.',
      'Taşıma yüksekliği sabit 8 cm → gerçek kolda üçüncü küp taşınırken alttaki iki katın tepesine çarpar → yüksekliği kata göre artır (y + 4).',
      'Kıskaç açılır açılmaz kol yana çekiliyor → gerçek kolda çene küpü sürükler ve kule kayar → önce dik yüksel, sonra yana git.',
    ],
    questions: [
      'Üçüncü küp hangi yükseklikte bırakılır?',
      'Kulenin en çok kaç kat olabileceğini hangi kısıt belirler?',
      'Kod neden küplere uzun yolda 20, inişte 10–15 adımla gider?',
      'Kule noktasında taban açısı neden 153°’dir?',
    ],
    answers: [
      'k = 2 için y = 2,1 + 6 = 8,1 cm; 0,4 cm payla 8,5 cm’de bırakılır.',
      'Kolun erişimi: taşıma yüksekliği arttıkça (y + 4) omuz-bilek uzaklığı 20,5 cm’yi aşar ve ters kinematik çözüm vermez.',
      'İnişte yol kısadır (4–6 cm). Aynı adım süresiyle kısa yol yavaş hız demektir; küp yumuşak konur.',
      `atan2(12, 6) = ${f(Math.atan2(12, 6) * DEG, 1)}°; tabanın sıfır noktası 90° olduğundan toplam ${f(90 + Math.atan2(12, 6) * DEG, 1)}°.`,
    ],
    extend: [
      'Kuleyi iki noktada ikişer katlı kurup aralarına üçüncü küpü köprü gibi koymayı dene.',
      'Kule bitince küpleri ters sırayla ilk yerlerine geri taşıyan bir bölüm yaz.',
    ],
  },

  "PID çizgi izleyen (5'li dizi)": {
    aim: 'Beş analog çizgi sensöründen çizginin konumunu −2000 ile +2000 arasında bir sayı olarak bulup PID ile yumuşak düzeltme yapmak; konum hesabını motor gerilimlerinden doğrulamak.',
    theory: [
      'İki dijital sensör yalnız “solda mı, sağda mı” der. Beş analog sensör ise ne kadar kaydığını söyler: ağırlıklı ortalama Σ(vᵢ · konumᵢ)/Σvᵢ, sensörler arasındaki noktaları da verir.',
      'Sensör beyazda yaklaşık 0,5 V (ADC 102), siyahta 4,5 V (ADC 920) verir. Kod 100 çıkararak beyazın katkısını sıfıra yaklaştırır.',
      'Düzeltme = Kp · hata + Kd · (hatanın değişimi). Kp = 0,07 ile bir sensörlük kayma (1000) 70 PWM fark yaratır. D terimi değişime karşı koyar ve salınımı bastırır.',
      `S2 ve S3 birlikte siyahken konum −500, düzeltme yaklaşık −35’tir: sol motor ${V(150 - 35)}, sağ motor ${V(150 + 35)} alır.`,
      'Hiçbir sensör siyah görmüyorsa kod son görülen yana tam düzeltme (±2500) uygular; robot çizgiyi kaybettiği yöne döner.',
    ],
    design: [
      HDR,
      ['TABAN', '150', 'Düzeltme payı kalsın: 150 + 105 = 255'],
      ['Kp', '0,07 PWM/birim', 'En uçtaki sensörde (2000) 140 PWM fark: keskin virajı döner'],
      ['Kd', '0,9', 'Döngü 5 ms olduğundan fark küçüktür; bu yüzden katsayı Kp’den büyük görünür'],
    ],
    procedure: [
      'Robot dünyasında S pistini çalıştır, Telemetri’yi aç; sensör salınımını ve bitiş süresini yaz. Pencereyi kapat.',
      'LA1’e tıkla: S3 siyahlığını %100, diğerlerini %0 yap. S3 ve S1 uçlarının gerilimini Voltmetre ile ölç.',
      'S2’yi de %100 yap. İki motorun gerilimini oku ve düzeltmeyi (PWM farkını) hesapla.',
      'Yalnız S4’ü siyah yap, M1 ve M2’yi kaydet.',
      'Bütün sensörleri %0 yap: çizgi en son sağdaydı. M2’nin eksiye geçtiğini gör.',
      'Kd’yi 0 yap ve pistte yeniden dene; Telemetri’deki salınım değerini öncekiyle karşılaştır.',
    ],
    expected: [
      EXP,
      ['S3 gerilimi (siyah üstünde)', `${f(5 * 0.9)} V`, '4,49 V'],
      ['S1 gerilimi (beyaz üstünde)', `${f(5 * 0.1)} V`, '0,50 V'],
      ['M1 gerilimi (S2 ve S3 siyah)', V(150 - 0.07 * 500), '2,36 V'],
      ['M1 gerilimi (yalnız S4 siyah)', V(150 + 0.07 * 1000), '4,45 V'],
      ['M2 gerilimi (çizgi sağdan kayboldu)', V(150 - 0.07 * 2500), '−0,51 V'],
    ],
    errors: [
      'S1–S5 kabloları ters sırada (S1 → A4) → konumun işareti döner, robot çizgiden kaçar → S1’i A0’a bağla ya da ağırlıkları ters çevir.',
      'Kp 0,3 gibi büyük → robot düz yolda bile sağa sola çalkalanır → Kp’yi yarıya indir, sonra Kd’yi artır.',
      'loop içine her turda Serial.print konmuş → döngü süresi değişir ve Kd’nin etkisi bozulur → yazdırmayı 20 döngüde bire indir.',
    ],
    questions: [
      'Yalnız S5 siyah olsa motorlar hangi PWM değerlerini alır?',
      'Kod neden her sensör değerinden 100 çıkarıyor?',
      'Ki neden 0 bırakılmış?',
      'Döngü süresi 5 ms’den 10 ms’ye çıkarsa D teriminin etkisi nasıl değişir?',
    ],
    answers: [
      'Konum 2000, düzeltme 140: sol 290 → 255 ile sınırlı, sağ 10. Robot sağa sert döner.',
      'Beyaz zemin de yaklaşık 100 ADC verir. Çıkarılmazsa beş sensörün beyaz katkısı ortalamayı merkeze çeker ve konum olduğundan küçük görünür.',
      'Robot simetriktir ve kalıcı bir yan kuvvet yoktur; I terimi viraj boyunca birikip çıkışta aşma yaratırdı.',
      'İki ölçüm arasındaki fark yaklaşık iki katına çıkar; türev hesabı süreye bölünmediği için aynı Kd iki kat güçlü davranır.',
    ],
    extend: [
      'Türevi gerçek döngü süresine böl (micros ile ölç) ve Kd’yi yeniden ayarla.',
      'Düzeltme küçükken TABAN’ı 200’e çıkaran, büyükken 130’a indiren bir hız kuralı ekle; en iyi süreyi bul.',
    ],
  },

  'Enkoderle 1 m + 90° dönüş': {
    aim: 'Tekerlek enkoderinin darbelerini sayarak robota “100 cm git, 90° dön” gibi ölçülü hareketler yaptırmak; hedef darbe sayısını hesaplayıp gerçek yolla karşılaştırmak.',
    theory: [
      'Enkoder diskinin 20 deliği vardır: tekerlek bir tur dönünce sensör 20 darbe üretir. Tekerleğin çevresi π · 6,6 = 20,73 cm olduğundan bir darbe yaklaşık 1,04 cm yoldur.',
      '100 cm için 100/20,73 · 20 = 96,5 darbe gerekir. Kod 0,5 ekleyip kesri atar (yuvarlar) ve 96’yı hedef alır.',
      'Yerinde dönüşte her tekerlek, iki teker arası uzaklığı (13 cm) çap kabul eden bir çember üstünde ilerler: 90° için π · 13/4 = 10,2 cm.',
      'Darbeler kesmeyle sayılır (attachInterrupt): kod o anda başka iş yapsa bile darbe kaçmaz. D2 ve D3, Uno’nun iki kesme pinidir.',
      'Robot komut kesilince hemen durmaz. Kod son darbelerde yavaşlar, kısa bir ters darbe verir ve dönüş hedefini 1 darbe erken bitirir.',
    ],
    procedure: [
      'Robot dünyasında Üstten kamerayla hareketi izle; bitince bilgi satırındaki yolu ve enkoder sayılarını yaz.',
      'Seri monitördeki “Sol: … sag: …” satırını oku ve 96 ile karşılaştır.',
      'Pencereyi kapat. Programı baştan başlat ve ilk saniyede M1 gerilimini ölç (tekerlek dönmediği için düz gidişte takılı kalır).',
      'ENC1’e tıklayıp “Bir tam tur çevir” düğmesine 5 kez bas, sonra ENC2’de aynısını yap: 100 darbeden sonra programın ilerlediğini seri monitörde gör.',
      'Kodda ileri(100) yerine ileri(150) yaz; hedef darbeyi önceden hesapla ve pistte doğrula.',
      'ACIKLIK değerini 13 yerine 15 yap ve dönüş açısının nasıl değiştiğini üstten kamerayla ölç.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (ilk düz gidiş)', V(170), '3,46 V'],
      ['Sol tekerlek darbesi (1 m)', `${f(Math.floor((100 / 20.73) * 20 + 0.5), 0)} darbe`, '97 darbe'],
      ['Gidilen gerçek yol', `${f(100, 0)} cm`, '100,9 cm'],
      ['Gerçek dönüş açısı', `${f(90, 0)}°`, '88,9°'],
    ],
    errors: [
      'Enkoder çıkışı D4 gibi kesmesi olmayan bir pine bağlı → sayaç hep 0 kalır ve robot durmadan gider → D0 uçlarını D2 ve D3’e bağla.',
      'Sayaç değişkenleri volatile değil → derleyici döngüde eski değeri kullanabilir, robot hedefte durmaz → volatile long yaz.',
      'CHANGE ile sayılıp DELIK 20 bırakılmış → her delik iki kez sayılır, robot 1 m yerine 50 cm gider → RISING kullan ya da turda 40 say.',
    ],
    questions: [
      '50 cm için hedef darbe sayısı kaçtır?',
      'Bir darbelik hata yolda ve açıda en çok ne kadar sapma yapar?',
      'Robot neden 96 yerine 97 darbe saymıştır?',
      'Tekerlek kaygan zeminde boşa dönerse enkoder bunu fark eder mi?',
    ],
    answers: [
      `50/20,73 · 20 + 0,5 = ${f((50 / 20.73) * 20 + 0.5, 1)} → ${f(Math.floor((50 / 20.73) * 20 + 0.5), 0)} darbe.`,
      `Yolda ${f(20.73 / 20)} cm. Dönüşte bir darbe ${f((20.73 / 20 / (Math.PI * 13)) * 360, 1)}° eder; bu yüzden dönüş hatası daha çok göze batar.`,
      'Hedefe varınca motor kesilir ama robot ataletle biraz daha ilerler; bu sırada bir delik daha geçer.',
      'Hayır. Enkoder yalnız tekerleğin döndüğünü bilir. Kaymayı görmek için jiroskop ya da yere bakan ayrı bir sensör gerekir.',
    ],
    extend: [
      'ileri() ve sagaDon() çağrılarını dört kez yineleyip 60 cm’lik bir kare çiz; başlangıca uzaklığı ölç.',
      'Kesmeyi CHANGE yapıp çözünürlüğü iki katına çıkar ve yol hatasını karşılaştır.',
      'Yavaşlama eşiğini 6 yerine 12 darbe yap; aşma azalıyor mu, süre ne kadar uzuyor?',
    ],
  },

  'Tarayan radarlı engelden kaçan': {
    aim: 'HC-SR04’ü bir servonun üstünde sağa ve sola çevirerek engelin hangi yanının açık olduğunu ölçmek ve robotu o yana döndürmek.',
    theory: [
      'Tek bir sabit sonar yalnız önü görür. Servo sensörü 20° (sağ) ve 160° (sol) açılarına çevirince aynı sensör üç yön ölçer; 90° tam karşıdır.',
      'Servo dönerken ölçüm yapılırsa yanlış yöne bakılır; bu yüzden bak() açıyı yazdıktan sonra 260 ms bekler. Servo saniyede yaklaşık 600° döner: 90°’den 20°’ye 117 ms’de varır.',
      'En uzun geçiş sağdan sola 140°’dir ve 233 ms ister; bekleme bu yüzden 260 ms seçilmiştir. Daha kısa bekleme (ör. 140 ms) “sol” ölçümünü servo daha 104° dolayındayken, yani neredeyse öne bakarken aldırır.',
      'Karar kuralı: yanlardan biri bile 30 cm’den yakınsa geri çekilip uzun dön; değilse daha uzak ölçülen yana 280 ms dön.',
      'Eşitlikte sağa dönülür (sag >= sol). Karar kuralında eşitliğin nereye gittiği yazılmazsa davranış rastlantıya kalır.',
    ],
    design: [
      HDR,
      ['Tarama açıları', '20° ve 160°', 'Tam 0° ve 180° gövdenin yanını görür; 20° içeri alınca ilerideki açıklık ölçülür'],
      ['Servo beklemesi', '260 ms', 'En uzun dönüş olan 140° için en az 233 ms gerekir; pay bırakıldı'],
      ['Dönüş', '170, 280 ms', 'Yaklaşık çeyrek turdan biraz fazla'],
    ],
    procedure: [
      'Robot dünyasında radarın taradığını izle; seri monitörde “sag … sol …” satırlarını robotun döndüğü yönle eşleştir.',
      'Pencereyi kapat. US1 mesafesi 100 cm iken M1 gerilimini yaz; SV1’in kolu öne bakmalı.',
      'Simülasyon hızını 0,1× yap ve mesafeyi 40 cm’ye indir. SV1’in kolunu yakından izle: önce 20°’ye, sonra 160°’ye varıp her birinde kısa süre duruyor.',
      'Tezgâhta iki yan da 40 cm okunur. Robotun hangi yana döndüğünü M1 ve M2 işaretlerinden bul.',
      'Mesafeyi 25 cm yap ve geri çekilmeyi gör; M1’in en küçük gerilimini kaydet.',
      'bak() içindeki beklemeyi 260 yerine 140 ms yap. Servonun 160°’ye varamadan geri döndüğünü gör; pistte robotun yarım dakika dolmadan bir yerde kalıp bir sağa bir sola döndüğünü özgün kodla karşılaştır.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (önü açık)', V(130), '2,64 V'],
      ['Servo açısı (sağa bakarken)', `${f(20, 0)}°`, '20°'],
      ['Servo açısı (sol ölçümde ulaşılan)', `${f(160, 0)}°`, '160°'],
      ['M1 gerilimi (sağa dönerken)', V(170), '3,46 V'],
      ['M1 gerilimi (iki yan da 25 cm)', V(-150), '−3,05 V'],
    ],
    errors: [
      'Servo ters takılmış (20° solu gösteriyor) → robot kapalı yana döner → sag ve sol değişkenlerini yer değiştir ya da servoyu 180° çevirip tak.',
      'Servo Uno’nun 5 V’undan beslenirken motorlar da kalkıyor → gerçek kartta reset görülür → servo beslemesine 470 µF kondansatör koy ya da ayrı 5 V kullan.',
      'Tarama bitince bas.write(90) unutulmuş → robot yan duvara bakarak ilerler ve önündekine çarpar → taramanın sonunda servoyu 90°’ye getir.',
    ],
    questions: [
      'Servo 600°/s ile dönüyorsa 20°’den 160°’ye geçiş kaç milisaniye ister? 260 yerine 140 ms beklenseydi ne olurdu?',
      'İki yan da 25 cm iken neden önce geri gidilir?',
      'sag 60, sol 60 okunursa robot ne yapar?',
      'Üçten fazla açıda ölçmenin yararı ve bedeli nedir?',
    ],
    answers: [
      `140/600 = ${f((140 / 600) * 1000, 0)} ms. 140 ms sonunda servo 20 + 84 = 104°’de olurdu: “sol” diye neredeyse önü ölçer ve yanlış karar verirdi. Pistte robot ilk 30 saniyeden sonra hiç ilerlemez, bir sağa bir sola döner.`,
      'Dönmek için yer yoktur: gövdenin köşesi duvara çarpar. Geri çekilmek dönüş yarıçapını açar.',
      'sag >= sol doğru olduğu için sağa döner.',
      'Dar aralıkları da görür ve en açık yönü daha doğru seçer; ama her açı 260 ms’ye varan bekleme ekler, robot daha uzun durur.',
    ],
    extend: [
      'Beş açıda (20, 55, 90, 125, 160) ölçüp en uzak yöne, açıyla orantılı süre kadar dön.',
      'Ölçümleri “açı,mesafe” olarak seri çiziciye gönder ve odanın radar görüntüsünü çıkar.',
    ],
  },

  'Çizgi labirenti çözen robot (sol el kuralı)': {
    aim: 'Beşli sensör dizisiyle kavşakları tanımak ve “sol, düz, sağ” önceliğiyle çizgi labirentinin bitişini bulmak; izleme düzeltmesini ve dönüş komutlarını ölçmek.',
    theory: [
      'Çizgi labirentinde duvar yerine siyah bant vardır. Kenar sensörlerinden biri (S1 ya da S5) ortadaki S3 ile birlikte siyah görürse robot bir kavşağa gelmiştir.',
      `Dizi tekerleklerin yaklaşık 9 cm önündedir. Kod kavşağı görünce 260 ms daha düz gider: ${hiz(110)} · 0,26 s = ${f(speedAt(110) * 0.26, 1)} cm. Böylece dönüş tam kavşağın üstünde yapılır.`,
      'İlerlerken sensörler okunmaya devam eder; ilk anda görülmeyen yan yol da kaydedilir. Sonunda ortada hâlâ çizgi varsa “düz” yolu da vardır.',
      'don() işlevi önce 220 ms bekler, sonra S3 çizgiyi görene kadar döner. Süreye değil sensöre güvenmek, pil zayıflasa da dönüşü doğru bitirir.',
      'Sol el kuralı ağaç biçimli (halka içermeyen) her labirenti bitirir. Halka varsa robot aynı yolu dolanabilir.',
    ],
    design: [
      HDR,
      ['HIZ', '110', `Kavşak kaçmasın diye yavaş: ${hiz(110)}`],
      ['ESIK', '500', 'Beyaz (≈100) ile siyahın (≈900) ortası'],
      ['Dönüş PWM’i', '±140', 'Yerinde dönüşte sürtünmeyi rahat yenecek kadar'],
    ],
    procedure: [
      'Robot dünyasında labirenti Üstten izle; seri monitördeki kavşak satırlarını kâğıda çizdiğin haritaya işle.',
      'Pencereyi kapat. LA1’de yalnız S3’ü %100 yap; M1 ve M2 eşit olmalı. Gerilimi yaz.',
      'S2’yi de %100 yap: izle() robotu hafifçe sola kırar. M1 gerilimini kaydet.',
      'S1, S2 ve S3’ü %100 yap: robot kendini hep kavşakta sanır, kısa bir ileri gidişle sola dönüşü yineler. Dönüş sırasındaki M2 gerilimini oku.',
      'Bütün sensörleri %0 yap; seri monitörde “Çıkmaz yol” iletisini ve dönüşün bitmediğini gör (S3 siyah görmedikçe döner). S3’ü %100 yapınca durduğunu doğrula.',
      'Kodda önceliği sağ, düz, sol yap ve bitişe varma süresini karşılaştır.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (yalnız S3 siyah)', V(110), '2,24 V'],
      ['M1 gerilimi (S2 ve S3 siyah)', V(110 - Math.floor(45 / 2)), '1,79 V'],
      ['M2 gerilimi (sola dönerken)', V(140), '2,85 V'],
      ['Düz yolda hız', hiz(110), '33,9 cm/s'],
    ],
    errors: [
      'İleri gitme süresi (260 ms) kaldırılmış → robot kavşağı erken döner, tekerler çizginin yanında kalır ve yolu kaybeder → süreyi hızla birlikte ayarla (9 cm / hız).',
      'don() içindeki ilk 220 ms bekleme yok → S3 hâlâ eski çizginin üstünde olduğu için dönüş hemen biter → önce çizgiden çık, sonra ara.',
      'HIZ 180 yapılmış ama 260 ms aynı bırakılmış → robot kavşağı 15 cm geçer → süreyi 9/60 s ≈ 150 ms’ye indir.',
    ],
    questions: [
      'S2 ve S3 siyahken iki motorun PWM’i kaçtır?',
      'Kavşakta hem sol hem düz yol varsa robot hangisini seçer?',
      'Kavşak neden yalnız S1 siyah olduğunda değil, S3 ile birlikte siyah olduğunda sayılır?',
      'Labirentte bir halka olsaydı sol el kuralı ne yapardı?',
    ],
    answers: [
      'Ağırlıklı ortalama −0,5, düzeltme 45 · (−0,5) ≈ −22: sol 88, sağ 132.',
      'Solu: kodda önce sol sorulur, düz ancak sol yoksa seçilir.',
      'Robot virajda hafifçe kaydığında S1 tek başına çizgiyi görebilir. Ortadaki sensörün de siyah olması, yan yolun ana yola bağlandığını gösterir.',
      'Halkanın çevresinde durmadan dönebilir; bitiş halkanın içindeyse hiç ulaşamaz.',
    ],
    extend: [
      'Bitişe kadar geçen kavşak kararlarını bir diziye kaydedip seri monitöre yazdır (iki turlu projenin ilk adımı).',
      'Düz yolda, son kavşaktan 0,5 s sonra HIZ’ı 150’ye çıkar; kavşak görünce yeniden 110’a dön.',
    ],
  },

  'Çizgi labirenti: öğren ve kısa yoldan git (2 tur)': {
    aim: 'Birinci turda labirenti sol el kuralıyla gezip kararları kaydetmek, çıkmazları silerek yolu sadeleştirmek ve ikinci turda kısa yoldan bitişe gitmek.',
    theory: [
      'Her kavşakta verilen karar bir harf olur: L sol, S düz, R sağ; çıkmazdan geri dönüş B. Tur sonunda yol bir harf dizisidir.',
      'Her B, yanlış bir dala girilip dönüldüğünü söyler. B’nin öncesindeki ve sonrasındaki kararın açıları toplanır (L 270°, S 0°, R 90°, B 180°) ve üç harf tek karara iner. Örnek: L B L → 270 + 180 + 270 = 720 → 0° → S.',
      `Bu labirentte birinci turun kararları LLBLRLBLRLLBS’dir. Sadeleşince ${sade('LLBLRLBLRLLBS')} kalır: ${sade('LLBLRLBLRLLBS').length} karar.`,
      'Bitişte siyah bir disk vardır: 260 ms ileri gidildikten sonra beş sensör de hâlâ siyahsa robot kavşakta değil, bitiştedir.',
    ],
    design: [
      HDR,
      ['Karar dizisi', 'char yol[40]', 'En çok 40 karar; Uno’nun 2 KB belleğinde yer tutmaz'],
      ['Sadeleştirme', 'her B’den sonra', 'Yol kaydedilirken kısalır, sonda ayrıca işlem gerekmez'],
      ['HIZ', '110', `İki turda da aynı: ${hiz(110)}; süre farkı yalnız yoldan gelir`],
    ],
    procedure: [
      'Robot dünyasında iki turu da izle; bilgi satırından 1. ve 2. tur sürelerini yaz.',
      'Seri monitördeki birinci tur kararlarını sırala. Çıkmaz dönüşleri haritadan görüp B harflerini araya koy.',
      'Kâğıtta sadeleştirme kuralını uygula ve seri monitördeki “Kısa yol” satırıyla karşılaştır.',
      'Pencereyi kapat. S3 %100 iken M1 gerilimini ölç.',
      'Beş sensörü de %100 yap: yaklaşık 0,3 saniye sonra motorların durduğunu ve “Bitiş!” iletisini gör.',
      'Bütün sensörleri bir an %0 yapıp geri S3’ü %100 yaparak ikinci turu başlat; satırların “2. tur” diye yazıldığını denetle.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (düz yolda)', V(110), '2,24 V'],
      ['M1 gerilimi (bitiş diskinde)', V(0), '0,00 V'],
      ['Düz yolda hız', hiz(110), '33,9 cm/s'],
      ['Kısa yol (seri monitör)', sade('LLBLRLBLRLLBS'), 'LSRSRLR'],
      ['İki turun karşılaştırması', 'ikinci tur daha kısa sürer', 'ikinci tur yaklaşık yarısı kadar sürer'],
    ],
    errors: [
      'Sadeleştirme yalnız bir kez, tur sonunda yapılmış → iç içe çıkmazlarda B harfleri kalır ve robot ikinci turda yanlış döner → her karardan sonra uygula.',
      'İkinci turda çıkmaz dönüşleri de diziye yazılmış → adım sayacı kayar → tur 2’de kaydet() çağırma.',
      'Bitiş koşulu ilerlemeden önce denetlenmiş → geniş dört yol kavşağı bitiş sanılır → 260 ms ilerledikten sonra bak.',
    ],
    questions: [
      '“R B L” dizisi tek karara indirilince ne olur?',
      '“S B S” neden B’ye döner ve bu ne anlama gelir?',
      'Birinci tur neden ikinciden uzun sürer?',
      'Sadeleşen yol her zaman en kısa yol mudur?',
    ],
    answers: [
      '90 + 180 + 270 = 540 → 180° → B. İki dalın ikisi de çıkmazdır, geldiğin yoldan döneceksin.',
      '0 + 180 + 0 = 180°: düz gidip çıkmazdan dönmek ve yine düz geçmek, kavşağa geldiğin yöne geri gitmektir.',
      'Çıkmaz dallara girilip çıkılır; bu dalların yolu iki kez alınır. İkinci turda dallar yoldan silinmiştir.',
      'Halkasız labirentte evet, çünkü bitişe giden tek yol vardır. Halka varsa yalnız sol el kuralının bulduğu yoldur, daha kısası olabilir.',
    ],
    extend: [
      'Birinci turu sağ el kuralıyla yap; kısa yolun aynı çıkıp çıkmadığını denetle.',
      'İkinci turda düz yollarda hızı 150’ye çıkar ve kavşağa yaklaşınca düşür; tur süresini karşılaştır.',
      'Kısa yolu EEPROM’a yaz: robot kapatılıp açılınca doğrudan ikinci turla başlasın.',
    ],
  },

  'Çizgide engel: dolaş ve çizgiye dön': {
    aim: 'Çizgi izlerken öndeki kutuyu sonarla fark edip süreye bağlı dört hareketle etrafından dolaşmak ve bandı yeniden bulup izlemeye dönmek.',
    theory: [
      'Program iki davranış arasında geçer: çizgi izleme ve dolaşma. Sonar 40 ms’de bir ölçer; her döngüde ölçmek çizgi okumayı yavaşlatırdı.',
      'Dolaşma, enkodersiz “ölü hesap”tır: hareketler santimetreyle değil süreyle verilir. Sıra: sağa 90° (260 ms), yana 750 ms, sola 90°, ileri 1400 ms, sola 90°, çizgiyi görene kadar ileri.',
      `HIZ 140’ta kararlı hız ${hiz(140)}’dir; kalkışta biraz yol kaybedildiği için 750 ms’de yaklaşık 30 cm, 1400 ms’de yaklaşık 60 cm gidilir.`,
      'Son adım süreye değil sensöre bağlıdır. Biriken hatalar burada sıfırlanır: robot nereye sapmış olursa olsun bandı görünce yerini yeniden bilir.',
    ],
    design: [
      HDR,
      ['Engel eşiği (ENGEL)', '18 cm', 'Çizgi izleyen robotun kutuya değmeden dönebildiği en kısa uzaklık'],
      ['90° dönüş (DON90)', '260 ms', 'PWM 160 ile denenerek bulundu; pil değişince yeniden ayarlanır'],
      ['Yan yol (GEC)', '1400 ms', '14 cm’lik kutunun boyu + iki yanda robot yarıçapı kadar pay'],
    ],
    procedure: [
      'Robot dünyasında robotun kutuyu dolaşmasını Üstten izle; izin dikdörtgene ne kadar benzediğine bak. Pencereyi kapat.',
      'Sensörler beyazda, US1 100 cm iken M1 gerilimini ölç.',
      'US1’i 15 cm yap. Osiloskopu M1’e bağla ve dönüş, ileri, dönüş sırasını izle; ilk dönüşteki gerilimi yaz.',
      'Robotun durduğu andan çizgiyi aramaya başladığı ana kadar geçen süreyi ölç; koddaki beklemelerin toplamıyla karşılaştır.',
      'LN1’i siyaha çevir: seri monitörde “Çizgi bulundu” yazmalı.',
      'DON90’ı 260 yerine 200 yap ve pistte robotun nereye çıktığını gör; hangi adımda hatanın kapandığını açıkla.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (çizgide düz)', V(140), '2,85 V'],
      ['M1 gerilimi (sağa 90° dönerken)', V(160), '3,25 V'],
      ['Durmadan çizgi aramaya kadar süre', `${f((150 + 260 + 750 + 260 + 1400 + 260) / 1000)} s`, '3,08 s'],
      ['Düz yolda hız', hiz(140), '48,1 cm/s'],
    ],
    errors: [
      'Pil değişince süreler aynı bırakılmış → 90° yerine 70° döner, robot kutuya sürtünür → DON90’ı yeni pille yeniden ölç.',
      'd > 0 koşulu kaldırılmış → yankı gelmeyen her ölçüm 0 okunur ve robot boş yolda dolaşmaya başlar → koşulu geri koy.',
      'Çizgi bulunduktan sonraki son dönüş atlanmış → robot bandı dik keser ve öbür yana geçip kaybeder → çizgi yönüne dönüp sensörü yeniden bandın üstüne getir.',
    ],
    questions: [
      'Dolaşma, çizgi arama dışında kaç saniye sürer?',
      'Bu dolaşma neden enkoderle yapılsa daha güvenilir olurdu?',
      'Sonar neden her döngüde değil 40 ms’de bir okunuyor?',
      'Kutu çizginin solunda da olsa robot hep sağa çıkıyor. Bu ne zaman sorun yaratır?',
    ],
    answers: [
      '150 + 260 + 750 + 260 + 1400 + 260 = 3080 ms, yani 3,08 s.',
      'Süre, pil gerilimi ve zemin sürtünmesiyle değişen bir yola karşılık gelir. Enkoder yolu doğrudan ölçer ve 30 cm her koşulda 30 cm olur.',
      'pulseIn yankı gelene kadar programı bekletir (100 cm için yaklaşık 6 ms). Her döngüde beklemek çizgi okuma sıklığını düşürür ve viraj kaçar.',
      'Sağ tarafta duvar ya da ikinci bir engel varsa robot ona çarpar. Dönmeden önce iki yanı ölçen bir sonar gerekir.',
    ],
    extend: [
      'İki enkoder ekleyip süreleri santimetre ve dereceye çevir (Enkoderle 1 m + 90° dönüş projesindeki işlevlerle).',
      'Sonarı servoya koyup kutunun hangi yanı boşsa o yandan dolaş.',
    ],
  },

  'Koridor ortası: iki yan sonarla PD': {
    aim: 'Sağ ve sol HC-SR04 ölçümlerinin farkını PD denetimiyle sıfırda tutarak robotu 50 cm’lik koridorun ortasından geçirmek.',
    theory: [
      'Hata = sağ − sol. Robot 50 cm’lik koridorun ortasındayken iki yan sonar da yaklaşık 19 cm okur ve hata sıfırdır. Hata artıysa sağda yer çoktur, robot sağa kırar.',
      'Yalnız P ile robot orta çizgiye doğru hızla gelir ve öbür yana geçer. D terimi hatanın değişim hızına bakar; duvara yaklaşma hızlıysa düzeltmeyi erkenden başlatır, ortaya dönerken frenler.',
      'KD’nin 150 gibi büyük görünmesi birim yüzündendir: türev cm/ms cinsindendir. 10 cm/s’lik yaklaşma 0,02 cm/ms fark hızı ve yalnız 3 PWM düzeltme demektir.',
      'Koridor bitince yan sonarlar çok uzağı görür. Kod ölçümü 60 cm ile sınırlar; yoksa hata bir anda yüzleri bulup robotu savururdu.',
    ],
    design: [
      HDR,
      ['KP', '2,5 PWM/cm', '12 cm fark 30 PWM düzeltme verir; hız 200 iken yumuşak kıvrılır'],
      ['Düzeltme sınırı', '±80', 'Tekerleklerden biri ters dönmesin: 200 − 80 = 120'],
      ['Viraj hızı', '130', 'Önde 30 cm’den yakın duvar varsa yavaşla'],
    ],
    procedure: [
      'Robot dünyasında koridoru izle; bilgi satırından ortadan sapmayı ve en büyük sapmayı yaz. Pencereyi kapat.',
      'US1’i 100 cm, US2 ve US3’ü 19 cm yap; M1 ve M2’nin eşit olduğunu doğrula.',
      'US2’yi (sağ) 25 cm, US3’ü (sol) 13 cm yap. İki gerilimi yaz ve PWM farkını hesapla.',
      'US2’yi 60 cm yap: düzeltmenin ±80’de sınırlandığını M2’den gör.',
      'US2 ve US3’ü 19 cm’ye döndür, US1’i 25 ve sonra 10 cm yap: önce yavaşlama, sonra durma.',
      'KD’yi 0 yap; koridorda robotun duvardan duvara salınımını Harita (sonar) üstünde karşılaştır.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (iki yan 19 cm)', V(200), '4,07 V'],
      ['M1 gerilimi (sağ 25, sol 13 cm)', V(200 + 2.5 * 12), '4,68 V'],
      ['M2 gerilimi (sağ 25, sol 13 cm)', V(200 - 2.5 * 12), '3,46 V'],
      ['M2 gerilimi (sağ 60, sol 13 cm)', V(200 - Math.min(80, 2.5 * 47)), '2,44 V'],
      ['Koridorda hız', hiz(200), '63,8 cm/s'],
    ],
    errors: [
      'Sağ (D3/D4) ve sol (D2/D13) sonarlar yer değiştirmiş → hata ters işaretli olur, robot en yakın duvara yapışır → bağlantıları ya da hata formülünü ters çevir.',
      'min(sag, 60) sınırı silinmiş → koridor sonunda robot birden açıklığa savrulur → ölçümü sınırla.',
      'Türev döngü süresine bölünmemiş → sonarın beklemesi uzayınca D terimi patlar, robot silkinir → dt’yi millis ile ölçüp böl.',
    ],
    questions: [
      'Sağ 22, sol 16 cm ve değişim yokken iki motorun PWM’i kaçtır?',
      'D terimi robot tam ortadayken bile sıfırdan farklı olabilir mi?',
      'Sonarlar neden art arda okunuyor?',
      'KP iki katına çıkarılırsa hangi belirtiyi beklersin?',
    ],
    answers: [
      'Hata 6, düzeltme 15: sol 215, sağ 185.',
      'Evet. Robot ortadan geçerken yana doğru hızı varsa hata değişiyordur; D terimi bu hızı frenleyip karşı duvara gitmesini önler.',
      'Birinin sesi öbürüne yankı gibi gelmesin diye. Aynı anda ses yollasalar uzaklıklar olduğundan kısa çıkabilir.',
      'Robot ortaya daha sert döner, aşar ve salınım büyür; bastırmak için KD’nin de artması gerekir.',
    ],
    extend: [
      'Hızı hatayla ters orantılı yap: ortadayken 230, hata 10 cm’yi aşınca 150; koridor süresini karşılaştır.',
      'Yalnız sağ sonarla “duvardan 19 cm” izleyen bir sürüm yaz ve koridor genişlediğinde farkını göster.',
    ],
  },

  'Konvoy: lideri 30 cm arayla takip (PID)': {
    aim: 'Çizgi izlerken öndeki robotu HC-SR04 ile 30 cm arayla takip etmek; hız komutunun P, I ve D parçalarını tezgâhta ayrı ayrı görünür kılmak.',
    theory: [
      'Hata = ölçülen aralık − 30 cm. Aralık açılınca hata artı olur ve robot hızlanır; bu, otomobillerdeki uyarlanır hız denetiminin küçük bir örneğidir.',
      'Yalnız P olsaydı robot, lider 25 cm/s ile giderken hep geride kalırdı: motoru döndüren PWM’i üretmek için kalıcı bir hata gerekir. I terimi bu PWM’i kendisi biriktirir ve hatayı sıfıra çeker.',
      `Lider 25 cm/s ile giderken düz yolda gereken PWM yaklaşık ${f(pwmFor(25), 0)}’dir. KI = 3 olduğundan bunun için integralin ${f(pwmFor(25) / 3, 0)} cm·s dolması gerekir; kodda üst sınır 60’tır.`,
      'Tezgâhta mesafe sabittir: D sıfıra iner, P 5 · 10 = 50’de kalır, I her saniye 3 · 10 = 30 artar. Komut 1 saniye sonra 80, 2 saniye sonra 110 olur.',
      'Aralık 12 cm’nin altına inerse hız sıfırlanır ve integral boşaltılır. Boşaltılmasa robot tehlike geçince birikmiş hızla ileri atılırdı.',
    ],
    design: [
      HDR,
      ['Hedef aralık', '30 cm', 'Lider aniden durursa tepki ve fren için yeterli yol'],
      ['Denetim aralığı', '40 ms (25 Hz)', 'Sonarın yankısı sönsün; hız bundan daha hızlı değişmez'],
      ['KP, KI, KD', '5, 3, 2', 'P hızlı tepki, I sabit hızdaki açığı kapatma, D yaklaşırken erken yavaşlama'],
    ],
    procedure: [
      'Robot dünyasında konvoyu 40 saniye izle; bilgi satırından aralık, hata ve en yakın mesafeyi oku.',
      'Pencereyi kapat. US1’i 30 cm yap: hata sıfır olduğu için motorlar durmalı.',
      'US1’i 40 cm yap ve kronometre tut: 1 ve 2 saniye sonra M1 gerilimini yaz.',
      'Aynı deneyi KI = 0 ile yinele; gerilimin artık artmadığını gör.',
      'KI’yi geri koy, US1’i 10 cm’ye indir ve motorun hemen durduğunu doğrula.',
      'Robot dünyasında KI = 0 ile konvoyu yeniden çalıştır; kalıcı aralık hatasını yaz.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (aralık 40 cm, 1 s sonra)', V(5 * 10 + 3 * 10 * 1), '1,63 V'],
      ['M1 gerilimi (aralık 40 cm, 2 s sonra)', V(5 * 10 + 3 * 10 * 2), '2,24 V'],
      ['M1 gerilimi (aralık 10 cm)', V(0), '0,00 V'],
      ['M1 gerilimi (aralık 30 cm)', 'motor durur', 'motor durur'],
    ],
    errors: [
      'İntegral sınırlanmamış → lider beklerken bile integral şişer, hareket başlayınca robot lidere çarpar → constrain ile sınırla.',
      'hata = 30 − d yazılmış (işaret ters) → lider uzaklaşınca robot durur, yaklaşınca hızlanır ve çarpar → d − 30 kullan.',
      'Sonar lidere değil yere bakacak kadar aşağı eğik → aralık hep 20–30 cm okunur, robot durup kalkar → sensörü yatay tut.',
    ],
    questions: [
      'Aralık 35 cm’de sabit tutulsa 1 saniye sonra PWM komutu kaç olur?',
      'Yalnız P ile (KP = 5) lider 25 cm/s giderken robot kaç santimetre geride kalırdı?',
      'Aralık 12 cm’nin altına inince integral neden sıfırlanıyor?',
      'hiz 25’in altındayken motorlar neden tamamen kesiliyor?',
    ],
    answers: [
      'P = 25, I = 3 · 5 · 1 = 15; toplam 40.',
      `Gereken PWM ${f(pwmFor(25), 0)} yalnız P’den gelirse hata ${f(pwmFor(25), 0)}/5 = ${f(pwmFor(25) / 5, 0)} cm olur; aralık ${f(30 + pwmFor(25) / 5, 0)} cm’de kalırdı.`,
      'Birikmiş integral, aralık açılır açılmaz motoru yüksek hızla sürerdi. Sıfırlamak yeniden kalkışı yumuşatır.',
      'Kalkış eşiğinin çok altındaki PWM motoru döndürmez, yalnız ısıtır ve vınlatır.',
    ],
    extend: [
      'Hedef aralığı hıza bağla: 15 cm + hızın 0,5 saniyelik yolu. Lider hızlıyken ve yavaşken aralığı karşılaştır.',
      'Çizgi izleme terimini 5’li diziye taşıyıp virajda aralık hatasının azalıp azalmadığını ölç.',
    ],
  },

  'Odometri: enkoderle üç nokta ve eve dönüş': {
    aim: 'Yalnız iki tekerlek enkoderinden robotun konumunu (x, y) ve yönünü (θ) hesaplayarak üç noktaya uğrayıp başlangıca dönmek; hatanın nasıl biriktiğini görmek.',
    theory: [
      'Odometri, küçük adımları toplayarak konum bulmaktır: gözü kapalı yürürken adım saymak gibi. Disk 20 delikli ve iki kenar da sayıldığı için turda 40 sayım vardır; bir kenar 20,73/40 = 0,52 cm yoldur.',
      'Kısa bir sürede sol teker dL, sağ teker dR yol alırsa: ilerleme (dL + dR)/2, dönüş (dL − dR)/13 radyandır. x ve y, bu ilerlemenin o anki yöne göre cos ve sin bileşenleriyle artar.',
      'Bu enkoder yönü bilmez, yalnız kenar sayar. Kod son motor komutunun işaretini kullanır; motor kesildikten sonra ataletle süren dönüş de aynı yöne yazılır.',
      'Küçük hatalar toplanır ve silinmez: yönde 2°’lik hata 100 cm sonra yana 3,5 cm sapma demektir. Robot duvar, çizgi ya da ışık gibi bir dış işaret görmedikçe bunu düzeltemez.',
    ],
    design: [
      HDR,
      ['Sayım', 'CHANGE, turda 40', 'RISING’e göre iki kat ince: kenar başına 0,52 cm'],
      ['Yön hatası eşiği', '0,05 rad (2,9°)', 'Bir kenar yerinde dönüşte 4,6° eder; daha küçüğünü enkoder göremez'],
      ['Durma', '150 ms sayarak bekle', 'Tekerler dururken gelen kenarlar da yola eklenir'],
    ],
    procedure: [
      'Robot dünyasında turu Üstten izle; bitince bilgi satırındaki “başlangıca … cm” değerini yaz.',
      'Seri monitördeki dört “Tahmin” satırını tabloya geçir ve hedef noktalarla (80, 0), (120, 60), (40, 90), (0, 0) karşılaştır.',
      'Pencereyi kapat, programı baştan başlat ve ilk düz gidişte M1 gerilimini ölç (kalkış beklemesi 0,3 saniyedir).',
      'ENC1’de “Bir tam tur çevir”e bas: sayacın 40 arttığını, x tahmininin ise iki tekerin ortalamasıyla değiştiğini koddan açıkla.',
      'ACIKLIK değerini 13 yerine 14 yap ve eve dönüş hatasını yeniden ölç.',
      'Rotayı ters sırada (C, B, A) dolaştır; hatanın aynı yöne mi kaydığına bak.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (düz gidişte)', V(190), '3,86 V'],
      ['A noktasında yazılan x', `${f(80, 0)} cm`, '82,4 cm'],
      ['A noktasında sol enkoder kenarı', `${f(80 / (20.73 / 40), 0)} kenar`, '159 kenar'],
      ['Eve dönüş', 'başlangıcın yakınında durur', 'başlangıca yaklaşık 5 cm'],
    ],
    errors: [
      'th güncellenirken derece ile radyan karışmış → robot ilk dönüşten sonra bambaşka yöne gider → sin, cos ve atan2 hep radyanla çalışır; yalnız yazdırırken dereceye çevir.',
      'Sol ve sağ kesme pinleri yer değiştirmiş → düz yol doğru görünür ama dönüş açısı ters işaretli olur → sol D0’ı D2’ye, sağ D0’ı D3’e bağla.',
      'aciFark kullanılmamış → 170°’den −170°’ye geçerken robot 340° ters yöne döner → farkı −π…π aralığına indir.',
    ],
    questions: [
      'Yerinde dönüşte bir kenar kaç dereceye karşılık gelir?',
      'A noktasında hedef 80 cm iken neden 82 cm dolayında durulmuştur?',
      'Yönde kalan 3°’lik hata 90 cm sonra yana kaç cm sapma yapar?',
      'Odometri hatası hangi sensörle sıfırlanabilir?',
    ],
    answers: [
      `İki teker zıt yönde birer kenar giderse (2 · 0,52)/13 = 0,08 rad = ${f(((2 * 20.73) / 40 / 13) * DEG, 1)}°; yalnız biri giderse bunun yarısı.`,
      'Kod kalan yol 1 cm’nin altına inince motoru keser, robot ataletle birkaç santimetre daha gider. Bu fazlalık sayıldığı için sonraki nokta doğru yerden hesaplanır.',
      `90 · tan 3° = ${f(90 * Math.tan(3 / DEG), 1)} cm.`,
      'Konumu bilinen bir işareti gören her sensörle: yerdeki çizgi, duvara bakan sonar ya da jiroskop (yalnız yön için).',
    ],
    extend: [
      'Dönüşlerde MPU6050’nin açısını, düz yolda enkoderi esas alan bir karışım yaz ve eve dönüş hatasını karşılaştır.',
      'Durma payını hesaba kat: kalan < 1 yerine kalan < 3 dene ve A noktasındaki x değerini yeniden ölç.',
      'Nokta listesini diziye koyup beş köşeli bir yıldız çizdir.',
    ],
  },

  'Paralel park: yan sonarla boşluk ölçme': {
    aim: 'Sağ yan sonar ve enkoderle kaldırım boyunca park boşluklarının uzunluğunu ölçüp sığacağı ilk boşluğa yerinde dönüşlerle park etmek.',
    theory: [
      'Yan sonar araçların yanından geçerken yaklaşık 19 cm, boşlukta kaldırımı yaklaşık 39 cm görür. Okuma 30 cm’yi aşınca boşluk başlar, altına inince biter; aradaki yol enkoderden alınır.',
      'HC-SR04 ince bir ışın değil, yaklaşık ±15°’lik bir koni yayar. Robot boşluğa girdikten sonra da koninin kenarı arkadaki aracın köşesine değer ve yankı kısa gelir.',
      `Köşe 30 cm eşiğinden yakın göründükçe boşluk sayılmaz: iki uçta 30 · tan 15° = ${f(30 * Math.tan(15 / DEG), 1)} cm, toplam ${f(60 * Math.tan(15 / DEG), 0)} cm kısalma olur. 50 cm’lik boşluk bu yüzden 34 cm ölçülür.`,
      'Kod bu etkiyi bilerek GEREKEN = 25 cm kullanır: ölçülen 25 cm, gerçekte yaklaşık 41 cm’dir ve robotun içinde dönmesine yeter.',
    ],
    design: [
      HDR,
      ['Boşluk eşiği (ESIK)', '30 cm', '19 cm (araç) ile 39 cm (kaldırım) arasının ortası'],
      ['GEREKEN', '25 cm (ölçülen)', 'Gerçekte ≈ 41 cm: çapı 18 cm olan robotun köşeleri dönerken değmez'],
      ['ACIKLIK', '14 cm', 'Ölçülen 13 cm; yerinde dönüşte teker kaydığı için kalibre edilmiş etkin değer'],
    ],
    procedure: [
      'Robot dünyasında parkı Üstten izle; bilgi satırındaki “park yerinde” yazısını ve açıyı yaz.',
      'Seri monitördeki iki “Bosluk” satırını kaydet; gerçek boşluklar 30 ve 50 cm’dir. Kısalma miktarını bul.',
      'Pencereyi kapat. US2 (sağ) 20 cm iken M1 gerilimini ölç: robot kaldırım boyunca ilerliyor.',
      'US2’yi 20 → 39 → 20 cm yap; 39 cm’deyken ENC1 ve ENC2’de dönüşümlü olarak beşer kez “Diski bir delik çevir”e bas. Yazılan uzunluğu 5 · 1,04 = 5,2 cm ile karşılaştır.',
      'GEREKEN değerini 10 yap: robotun dar boşluğa girmeye çalışmasını Robot dünyasında izle.',
      'ESIK değerini 25 ve 35 yaparak ölçülen boşluk uzunluğunun nasıl değiştiğini tabloya yaz.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (kaldırım boyunca)', V(150), '3,05 V'],
      ['Birinci boşluk (gerçekte 30 cm)', `${f(30 - 60 * Math.tan(15 / DEG), 1)} cm`, '14,0 cm'],
      ['İkinci boşluk (gerçekte 50 cm)', `${f(50 - 60 * Math.tan(15 / DEG), 1)} cm`, '33,7 cm'],
      ['Park sonucu', 'ikinci boşluğa girer', 'ikinci boşlukta, kaldırıma paralel'],
    ],
    errors: [
      'Ölçülen boşluk gerçek uzunluk sanılıp GEREKEN 45 yapılmış → robot hiçbir boşluğu beğenmez ve sona kadar gider → koni kısalmasını (≈ 16 cm) hesaba kat.',
      'arabaGordu koşulu silinmiş → ilk araçtan önceki açık alan boşluk sayılır ve robot yanlış yere park eder → önce bir araç görülmesini iste.',
      'Ön ve sağ sonarın TRIG uçları (D11, D4) karışmış → robot ilerlerken önüne bakarak “boşluk” ölçer → US1 öne (D11/D12), US2 sağa (D4/D13).',
    ],
    questions: [
      'Gerçekte 40 cm olan bir boşluk kaç cm ölçülür ve robot park eder mi?',
      'Eşik 25 cm’ye indirilirse kısalma artar mı, azalır mı?',
      'Boşluğun ortasına neden enkoderle geri dönülüyor da sonarla değil?',
      'Dar ışınlı bir lazer sensörü (VL53L0X) kullanılsa ne değişirdi?',
    ],
    answers: [
      `40 − ${f(60 * Math.tan(15 / DEG), 0)} = ${f(40 - 60 * Math.tan(15 / DEG), 0)} cm; 25’ten küçük olduğu için “Dar, devam” yazar.`,
      `Azalır: iki uçta 25 · tan 15° = ${f(25 * Math.tan(15 / DEG), 1)} cm kısalır. Ama eşik araç uzaklığına (19 cm) yaklaştığından gürültüye duyarlı olur.`,
      'Sonar yalnız “boş” ya da “dolu” der, ortanın nerede olduğunu bilmez. Başlangıç ve bitiş x değerlerinin ortası enkoderle bilinir.',
      'Işın dar olduğu için köşeler erken görülmez; ölçülen uzunluk gerçeğe çok yaklaşır ve GEREKEN doğrudan gerçek boyut seçilebilir.',
    ],
    extend: [
      'Ölçülen uzunluğa koni düzeltmesini (2 · ESIK · tan 15°) ekleyip gerçek boşluğu yazdır.',
      'Park bitince ön sonarla öndeki araca uzaklığı ölçüp boşluğun ortasına ince ayar yap.',
    ],
  },

  'Jiroskopla kare: kaygan zeminde yön tutma': {
    aim: 'Kaygan zeminde 100 cm’lik kareyi yolu enkoderden, yönü MPU6050 jiroskobundan ölçerek çizmek; yalnız enkoderle yapılan dönüşün neden şaştığını göstermek.',
    theory: [
      'Jiroskop dönme hızını (°/s) ölçer; kütüphane bunu zamanla toplayıp açıyı verir. getAngleZ sola dönüşte artar, bu yüzden dört sağ dönüşte hedef −90, −180, −270 olur.',
      'Enkoder tekerleği, jiroskop gövdeyi ölçer. Kaygan zeminde (μ = 0,3) ikisi ayrılır: motorlar durduğunda tekerler kilitlenir ama gövde kayarak dönmeyi sürdürür.',
      'Bu pistte yalnız enkoderle (JIRO = false) 90° istenince gövde ilk köşede yaklaşık 101° döner; hata her köşede büyür ve kare kapanmaz.',
      'Jiroskop kipinde kod durduktan sonra açıyı yeniden okur ve hata 2°’den büyükse kısa bir düzeltme yapar (en çok 3 deneme).',
      'Düz gidişte aynı açı yönü korur: hata başına 8 PWM düzeltme, en fazla ±60.',
    ],
    design: [
      HDR,
      ['Dönüş bitiş eşiği', '1° (düzeltme için 2°)', 'Jiroskop bu kadarını ayırır; enkoderin bir kenarı 4,6° ederdi'],
      ['Dönüş hızı', '150, son 25°’de 115', 'Kaymayı azaltmak için hedefe yavaş gir'],
      ['calcOffsets', 'açılışta, dururken', 'Jiroskobun duruştaki küçük kaymasını ölçüp çıkarır'],
    ],
    procedure: [
      'Robot dünyasında kareyi izle; bilgi satırından başlangıca uzaklığı ve seri monitörden dört köşenin yönünü yaz.',
      'Kodda JIRO değerini false yap, ↺ Baştan’a bas ve aynı ölçümleri yinele. İki izi üstten karşılaştır.',
      'JIRO’yu true’ya döndür, pencereyi kapat ve ilk saniyede M1 gerilimini ölç.',
      'dur(250) beklemesini dur(20) yap; robot durmadan ölçüldüğü için köşe açılarının nasıl bozulduğunu yaz.',
      'Dönüş hızını 150 yerine 220 yap ve her köşede kaç düzeltme gerektiğini izden say.',
      'Pist seçiminden kaygan olmayan bir alan seçip iki kipi yeniden dene; farkın küçüldüğünü göster.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (kenar boyunca)', V(170), '3,46 V'],
      ['Yazılan yön (1. köşe)', `${f(-90, 0)}°`, '−92,2°'],
      ['Kenar uzunluğu', `${f(100, 0)} cm`, '101,3 cm'],
      ['JIRO = false ile ilk köşe', '90° istenir', 'gövde yaklaşık 101° döner'],
    ],
    errors: [
      'calcOffsets sırasında robot elle oynatılmış → jiroskop dururken bile açı yazar, düz kenar kavis olur → açılışta 1–2 saniye robota dokunma.',
      'Açı işareti ters alınmış (sağa dönüş artı sanılmış) → robot sağa dönerken hedeften uzaklaşır ve 4 saniye boyunca döner → sola dönüşün artı olduğunu unutma.',
      'loop yerine uzun delay kullanılmış → mpu.update çağrılmadığı için açı eksik toplanır → beklerken de update çağıran dur() işlevini kullan.',
    ],
    questions: [
      'Dördüncü kenarda hedef yön kaç derecedir?',
      'Yalnız enkoderle gövde neden istenenden fazla döner?',
      'Jiroskop varken enkodere neden hâlâ gerek var?',
      'Jiroskop açısı uzun sürede neden kayar?',
    ],
    answers: [
      'Üç sağ dönüşten sonra −270°. Dördüncü dönüş yapılmaz, çünkü kare tamamlanmıştır.',
      'Enkoder tekerlek durunca saymayı bırakır; kaygan zeminde gövde ataletle kaymaya devam eder ve bu fazlalık sayılmaz.',
      'Jiroskop yalnız dönmeyi bilir, kaç cm gidildiğini bilmez. Kenar uzunluğu enkoderden gelir.',
      'Hız ölçümündeki çok küçük sabit hata zamanla toplanır; 0,01°/s bile bir saatte 36° eder. Sıfırı ara sıra yeniden ölçmek gerekir.',
    ],
    extend: [
      'Kareyi üçgene çevir: üç kenar, dönüşler 120°. Hata nasıl değişiyor?',
      'İki kipin yazdığı yönleri her köşede yan yana yazdırıp kayma miktarını (enkoder açısı − jiroskop açısı) çiz.',
    ],
  },

  'Işığa giden robot: iki LDR ile Braitenberg aracı': {
    aim: 'İki LDR’nin gerilim farkıyla tekerlek hızlarını doğrudan değiştirerek ışığa yönelen, “düşünmeyen” bir robot kurmak; bölücü gerilimini ve dönüş kazancını hesaplamak.',
    theory: [
      `LDR’nin direnci ışık arttıkça düşer: simülatörde 10 lx’te 10 kΩ, 20 lx’te ${f(ldrOhm(20) / 1000, 1)} kΩ, 200 lx’te ${f(ldrOhm(200) / 1000, 2)} kΩ.`,
      'LDR 5 V’tan girişe, 1 kΩ girişten toprağa bağlıdır. Gerilim V = 5 · 1/(R_LDR + 1) olur (kΩ): parlak göz yüksek gerilim verir.',
      'Bağlantı çaprazdır: sağ göz daha parlaksa sol teker hızlanır ve robot sağa, ışığa doğru döner. Karar, harita ya da hafıza yoktur; davranış yalnız iki telin çaprazından doğar.',
      'İki gözün toplamı 330’un altındaysa ışık arkada ya da çok uzaktadır; robot yerinde dönerek arar.',
    ],
    design: [
      HDR,
      ['Bölücü direnci', '1 kΩ', 'Parlak ışıkta (LDR birkaç yüz Ω–1 kΩ) en geniş gerilim değişimini verir'],
      ['BAZ', '130', `İki göz eşitken düz gidiş: ${hiz(130)}`],
      ['K', '0,6 PWM/ADC', '100 ADC’lik fark 60 PWM ayırır; robot ışığı aşmadan döner'],
    ],
    procedure: [
      'Robot dünyasında lambaları sırayla bulmasını izle; bilgi satırındaki iki lx değerinin dönüşte nasıl eşitlendiğini gör. Pencereyi kapat.',
      'İki LDR’nin Ortam ışığı’nı 20 lx yap; A0 ile GND arasına Voltmetre bağla ve gerilimi yaz. Robot yerinde dönmeli.',
      'İkisini de 200 lx yap: gerilimi ve seri monitördeki iki sayıyı kaydet; M1 ile M2 eşitlenmeli.',
      'Yalnız sağ gözü 300 lx yap. İki motorun gerilimini ölç, PWM farkını 2 · K · (sağ − sol) ile karşılaştır.',
      'A0 ve A1 kablolarını değiştir (düz bağlantı) ve pistte dene: robot ışıktan kaçar.',
      'K’yi 2 yap; robotun ışığa giderken yılan gibi salındığını izden göster.',
    ],
    expected: [
      EXP,
      ['A0 gerilimi (20 lx)', `${f((5 * 1000) / (ldrOhm(20) + 1000))} V`, '0,74 V'],
      ['A0 gerilimi (200 lx)', `${f((5 * 1000) / (ldrOhm(200) + 1000))} V`, '2,62 V'],
      ['M1 gerilimi (sol 200, sağ 300 lx)', V(130 + Math.trunc((ldrAdc(300) - ldrAdc(200)) * 0.6)), '3,64 V'],
      ['M2 gerilimi (sol 200, sağ 300 lx)', V(130 - Math.trunc((ldrAdc(300) - ldrAdc(200)) * 0.6)), '1,65 V'],
      ['Karanlıkta (20 lx, 20 lx)', 'yerinde döner', 'M1 artı, M2 eksi: yerinde döner'],
    ],
    errors: [
      'LDR ile 1 kΩ yer değiştirmiş (LDR toprağa) → parlak göz düşük gerilim verir, robot ışıktan kaçar → LDR’yi 5 V tarafına al.',
      'İki göz aynı yöne bakıyor → iki okuma hep eşit çıkar ve robot ışığı bulamaz → gözleri öne, yaklaşık 30° dışa çevir.',
      'KARANLIK eşiği büyük seçilmiş (ör. 900) → robot lambanın yanında bile durmadan kendi çevresinde döner → eşiği karanlıktaki toplamın biraz üstüne koy.',
    ],
    questions: [
      '20 lx’te A0 gerilimini hesapla.',
      'Bölücü direnci 1 kΩ yerine 10 kΩ olsaydı parlak ışıkta ne olurdu?',
      'Çapraz bağlantı yerine düz bağlantı hangi davranışı verir?',
      'Bir göz bozulup hep 0 okusa robot nasıl davranır?',
    ],
    answers: [
      `5 · 1/(${f(ldrOhm(20) / 1000, 2)} + 1) = ${f((5 * 1000) / (ldrOhm(20) + 1000))} V.`,
      `200 lx’te gerilim ${f((5 * 10000) / (ldrOhm(200) + 10000))} V, 300 lx’te ${f((5 * 10000) / (ldrOhm(300) + 10000))} V olur: iki göz arasındaki fark küçülür ve robot kararsız kalır.`,
      'Işıktan kaçma: parlak yandaki teker hızlanır ve robot karanlığa döner. Hamam böceği davranışı.',
      'Fark hep aynı işaretli olur; robot sağlam gözün bulunduğu yana doğru sürekli daire çizer.',
    ],
    extend: [
      'Üçüncü bir LDR’yi arkaya koy: ışık arkadayken rastgele dönmek yerine doğru yöne dön.',
      'Işığa 20 cm kala (toplam ADC çok yükselince) durup beklemesini sağla.',
    ],
  },

  'Robot süpürge: tamponla çarp-dön ve spiral': {
    aim: 'İki tampon anahtarı ve rastgele dönüşle bir odayı haritasız süpürmek; başlangıçtaki spiralin tekerlek hızlarını ve tampon sinyalini ölçmek.',
    theory: [
      'Mikro anahtar (S1, S2) çarpmada kapanır. Pin INPUT_PULLUP ile içeriden 5 V’a çekilidir: serbestken HIGH, tampon basılınca GND’ye bağlanıp LOW olur. Ters mantık budur.',
      'Spiral: dış teker 230’da sabit, iç teker 6 saniyede 40’tan 210’a çıkar. Hız farkı azaldıkça dönüş yarıçapı büyür ve robot içten dışa açılan bir iz çizer.',
      'Çarpınca 220 ms geri çekilir ve 250–400 ms arası rastgele süre döner. Hep aynı açıyla dönse odada aynı üçgeni tekrar tekrar süpürürdü.',
      '1,2 saniye içinde ikinci kez çarparsa köşede sıkışmıştır; dönüşe 350 ms eklenir.',
    ],
    design: [
      HDR,
      ['HIZ', '230', `Alan çok, süre 90 s: ${hiz(230)} ile hızlı tara`],
      ['Rastgele ek', '0–150 ms', 'Dönüş açısını dağıtır, aynı izi tekrarlamaz'],
      ['Köşe eki', '350 ms', 'İki duvar arasında sıkışınca yarım tura yakın döner'],
    ],
    procedure: [
      'Robot dünyasında 90 saniye çalıştır; süpürülen yüzdeyi ve çarpma sayısını yaz. Pencereyi kapat.',
      'D2 ile GND arasına Voltmetre bağla; S1 serbestken ve basılıyken gerilimi kaydet.',
      'Programı baştan başlat. Spiral sürerken 3. saniyede M1 ve M2 gerilimlerini oku; M2’nin sürekli arttığını gör.',
      '6 saniye dolunca iki motorun eşitlendiğini doğrula.',
      'S1’in Kol düğmesine bas ve bırak: önce geri, sonra sağa dönüş. M1 ve M2 işaretlerini sırayla yaz.',
      'RASTGELE değerini 0 yapıp pistte yeniden 90 saniye çalıştır; süpürülen yüzdeyi karşılaştır.',
    ],
    expected: [
      EXP,
      ['D2 gerilimi (tampon serbest)', `${f(5)} V`, '4,98 V'],
      ['M2 gerilimi (spiralin ortası, 3 s)', V(map(3000, 0, 6000, 40, 210)), '2,56 V'],
      ['M1 gerilimi (düz süpürme)', V(230), '4,68 V'],
      ['M1 gerilimi (sol tampon basılı)', V(-150), '−3,05 V'],
      ['90 saniyede süpürülen alan', 'odanın çoğu', 'odanın yaklaşık üçte ikisi'],
    ],
    errors: [
      'Anahtarın NC ucu bağlanmış → tampon serbestken pin LOW olur, robot durmadan geri kaçar → NO ucunu kullan.',
      'pinMode INPUT yazılmış (PULLUP yok) → pin boşta kalır, rastgele “çarpma” sayılır → INPUT_PULLUP yap.',
      'randomSeed yok → her açılışta aynı “rastgele” dizi gelir, robot hep aynı yolu süpürür → boş bir analog pinle tohumla.',
    ],
    questions: [
      'Spiralin 3. saniyesinde iç tekerin PWM’i kaçtır?',
      'Tampon basılı iken D2 neden 0 V okunur?',
      'Dönüş süresi sabit olsaydı süpürülen yüzde neden düşerdi?',
      'Yüzde 100’e neden hiç ulaşılmaz?',
    ],
    answers: [
      `Süre yarılandığı için 40 ile 210’un ortası: ${map(3000, 0, 6000, 40, 210)}.`,
      'COM ucu GND’ye bağlıdır; basılınca NO ile birleşir ve pini doğrudan toprağa çeker. İç direnç üstünden yalnız çok küçük bir akım akar.',
      'Robot duvarlardan hep aynı açıyla sekip kapalı bir çizgide dolaşır; geri kalan yerlere hiç uğramaz.',
      'Rastgele gezinme aynı yerlerden yeniden geçer. Kalan boş parçalar küçüldükçe onlara rastlama olasılığı da azalır.',
    ],
    extend: [
      'Bir HC-SR04 ekleyip duvara 10 cm kala yavaşlayan “yumuşak tampon” yap.',
      'Her 15 saniyede bir spiral başlat ve süpürülen yüzdeyi çarpma sayısına bağlı spiralle karşılaştır.',
    ],
  },

  'Tepede sabit hız: enkoder + PI hız denetimi': {
    aim: 'Enkoderle ölçülen hızı PI denetimiyle 30 cm/s’te tutmak; robotun yokuşta yavaşlayıp inişte hızlanmasını motor gerilimini değiştirerek önlemek.',
    theory: [
      `Düz zeminde 30 cm/s için gereken PWM yaklaşık ${f(pwmFor(30), 0)} olur. Kod işe 95 ile başlar (ileri besleme); PI yalnız aradaki farkı kapatır.`,
      'P terimi o anki hataya (KP = 6), I terimi hatanın birikimine (KI = 15) bakar. Yokuşta hız düşer, hata birikir ve I terimi gereken ek PWM’i bulup orada kalır.',
      'Hız 100 ms’de sayılan kenarlardan bulunur. Kenar 0,518 cm olduğundan tek kenarlık fark 5,2 cm/s eder: ölçüm kabadır. Kod yarı yarıya karıştırarak süzer.',
      'Tezgâhta tekerlek dönmediği için ölçülen hız 0’dır; hata 30 birikir, integral 12 sınırına dayanır ve PWM 255’e çıkar. Bu duruma sarma (windup) denir; sınır, sarmanın kontrolden çıkmasını önler.',
    ],
    design: [
      HDR,
      ['Denetim aralığı', '100 ms', 'Bu hızda yaklaşık 6 kenar sayılır; daha kısa aralıkta ölçüm basamaklı olur'],
      ['İntegral sınırı', '±12', 'En fazla 15 · 12 = 180 PWM ek: yokuşa yeter, duruşta patlamaz'],
      ['Süzgeç', '0,5 / 0,5', 'Kenar sayımının titremesini yarıya indirir, gecikmeyi küçük tutar'],
    ],
    procedure: [
      'Robot dünyasında tepeyi geçmesini izle; bilgi satırındaki hız sapmasını yaz. Telemetri’de motor geriliminin yokuşta yükselip inişte düştüğünü gör.',
      'Pencereyi kapat. Programı baştan başlat ve 0,5 saniye sonra M1 gerilimini ölç: neden tam güç?',
      'ENC1’de “Diski bir delik çevir”e bas; seri monitörde sol hızın bir satırda sıfırdan farklı olduğunu oku.',
      'Kodda KP ve KI’yi 0 yapıp pistte dene: robot yokuşta ne kadar yavaşlıyor?',
      'Yalnız KI’yi 0 yap ve kalıcı hız hatasını karşılaştır.',
      'HEDEF’i 45 yap, ILERI değerini hız formülünden yeniden seç ve sapmayı ölç.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (tezgâhta, tekerlek dönmüyor)', V(Math.min(255, 95 + 6 * 30 + 15 * 12)), '5,18 V'],
      ['Bir delik çevrilince yazılan hız', `${f(((2 * 20.73) / 40 / 0.1) * 0.5)} cm/s`, '5,18 cm/s'],
      ['Düz zeminde ortalama hız (1,2–2,4 s)', `${f(30, 1)} cm/s`, '29,1 cm/s'],
      ['Yokuşta motor gerilimi', 'düz yoldakinden yüksek', 'düz yoldakinden yüksek'],
    ],
    errors: [
      'İntegral sınırlanmamış → robot elle tutulup bırakılınca uzun süre tam hızla fırlar → constrain ile sınırla.',
      'Enkoder kabloları çapraz (sol → D3) → sağ motorun hatası sol motora uygulanır, robot kıvrılarak gider → sol D2, sağ D3.',
      'Denetim aralığı 20 ms yapılmış → çoğu ölçümde 0 ya da 1 kenar sayılır, hız 0 ile 26 cm/s arasında zıplar ve motor titrer → aralığı büyüt ya da kenar arası süreyi ölç.',
    ],
    questions: [
      'Tezgâhta PWM neden 255’e çıkar? Terimleri tek tek yaz.',
      'Yokuşu bitirince robot neden kısa süre hedefin üstüne çıkar?',
      '50 ms aralık seçilseydi bir kenar kaç cm/s’ye karşılık gelirdi?',
      'I terimi olmasa yokuşta ne görülürdü?',
    ],
    answers: [
      '95 + 6 · 30 + 15 · 12 = 455; sınır 255 olduğundan motor tam güç alır.',
      'I terimi yokuş için gereken fazla PWM’i biriktirmiştir. Tepeden sonra bu fazlalık boşalana kadar robot hızlı kalır.',
      `0,518/0,05 = ${f(20.73 / 40 / 0.05, 1)} cm/s.`,
      'Robot hedefin altında bir hızda dengelenirdi: motoru yokuş yukarı itecek ek PWM’i üretmek için kalıcı bir hata gerekirdi.',
    ],
    extend: [
      'MPU6050 ile eğimi ölçüp ILERI değerini yokuşta önceden artır; sapmayı yalnız PI ile karşılaştır.',
      'Hızı kenar saymak yerine iki kenar arası süreden bul ve titremeyi seri çizicide göster.',
    ],
  },

  'Düz gitme: iki motoru enkoderle eşitle': {
    aim: 'Biri güçsüz iki motorla düz gitmek; iki enkoderin sayım farkını PI denetimiyle sıfırda tutup düzeltmenin kaç PWM’e yerleştiğini hesapla karşılaştırmak.',
    theory: [
      `Bu arabada sağ motorun sargısı ${f(SAG_R, 0)} Ω, sol motorunki ${f(TT.R, 1)} Ω’dur. Aynı PWM’de sağ motor daha az akım çeker ve daha yavaş döner; robot sağa kıvrılır.`,
      `Enkoder diski bir turda 40 kenar üretir. Teker çevresi 20,73 cm olduğundan bir kenar ${f(20.73 / 40, 3)} cm yol demektir. Robot düz gidiyorsa iki tekerin kenar sayısı eşittir.`,
      'Kod iki sayımın farkını hata sayar. P terimi (KP = 9) farkın kendisiyle, I terimi (KI = 1,2) farkın birikimiyle çalışır. Düzeltme sol PWM’den çıkarılır, sağ PWM’e eklenir.',
      `İki teker aynı hızda dönerken PWM’ler devrelerin toplam dirençleriyle orantılıdır: sol ${f(R_LOOP, 1)} Ω, sağ ${f(R_LOOP + SAG_R - TT.R, 1)} Ω. Toplamları 320 olduğundan sol ${f(KOSU_SOL, 1)}, sağ ${f(320 - KOSU_SOL, 1)} bulunur. Düzeltme ${f(160 - KOSU_SOL, 1)}’dir.`,
    ],
    design: [
      HDR,
      ['Temel PWM (HIZ)', '160', 'Düzeltmenin iki yöne de yeri kalsın diye 255’in epey altında'],
      ['KP', '9', 'Bir kenarlık fark hemen 9 PWM düzeltme verir; robot koridorda yana kaymadan toparlanır'],
      ['Düzeltme sınırı', '±90', 'Bir teker hiç durmaz, öbürü 255’i aşmaz: 160 + 90 = 250'],
    ],
    procedure: [
      'Projeyi aç, Robot dünyasında ▶ Başlat’a bas. Robotun koridorda 3 m gidişini Üstten kamerayla izle.',
      'Pist sekmesinde Telemetri’yi aç, ↺ Baştan deyip koşuyu yinele. Sol ve sağ motor gerilimini oku: hangisi yüksek, neden?',
      'Kodla sekmesinde Seri ekran’ı aç. Her satırda sayım farkı ve düzeltme yazar. Düzeltmenin yerleştiği değeri kaydet.',
      'Kodda ESITLE’yi false yap, “Yükle ve çalıştır”a bas. Robotun kaç cm sonra ve hangi duvara değdiğini yaz.',
      'ESITLE’yi true’ya çevir, KI’yi 0 yap. Seri ekranda farkın artık sıfıra inmediğini gör; kalan farkı ve robotun duvara değip değmediğini not et.',
      'KI = 0 iken KP’yi 18 yap. Kalıcı farkın nasıl değiştiğini önce hesapla, sonra ölç.',
    ],
    expected: [
      EXP,
      ['Yerleşmiş hız', `${f(KOSU_V, 1)} cm/s`, '45,1 cm/s'],
      ['Düzeltme (seri ekrandaki ikinci sayı)', f(160 - KOSU_SOL, 1), '28'],
      ['Sol motor gerilimi', `${f(vYol(KOSU_V))} V`, '4,81 V'],
      ['Sağ motor gerilimi', `${f(vYol(KOSU_V, SAG_R))} V`, '5,70 V'],
      ['Kalıcı sayım farkı (KI = 0)', `${f((160 - KOSU_SOL) / 9, 1)} kenar`, '3 kenar'],
      ['ESITLE = false', 'yaklaşık 22 cm ileride sağ duvar', 'sağ duvara değer ve takılır'],
    ],
    errors: [
      'Enkoder kabloları yer değiştirmiş (sol D3’te) → düzeltme ters yöne çalışır, robot duvara daha hızlı döner → sol D2’ye, sağ D3’e gitmeli.',
      'Sayım kesme yerine loop içinde yapılmış → delay ve Serial sırasında kenar kaçar, robot yavaşça sapar → attachInterrupt ve CHANGE kullan.',
      'long değişken noInterrupts olmadan okunmuş → arada bir anlamsız büyük fark gelir ve robot aniden kıvrılır → oku() işlevini kullan.',
    ],
    questions: [
      'Akımlar aynıyken sağ motorun gerilimi neden daha yüksektir?',
      'KI = 0 iken fark neden tam sıfır olamaz?',
      'Pil 7,4 V’tan 6,8 V’a düşerse robot yine düz gider mi?',
      'Yerleşmiş durumda I teriminin biriktirdiği toplam kaçtır?',
    ],
    answers: [
      `İki teker aynı hızda döndüğü için ters gerilimleri eşittir. Fark sargı direncindedir: ${f(I_CRUISE * 1000, 0)} mA akım 12 Ω’da daha çok gerilim ister.`,
      `Düzeltmeyi yalnız P üretir: 9 · fark = ${f(160 - KOSU_SOL, 1)} olmalıdır. Fark sıfır olsa düzeltme de sıfır olurdu ve robot yeniden saparsa fark geri gelirdi.`,
      'Gider. Denetim gerilime değil, iki tekerin sayım farkına bakar. Yalnız hız düşer.',
      `KI · toplam · 10 = ${f(160 - KOSU_SOL, 1)} olduğundan toplam yaklaşık ${f((160 - KOSU_SOL) / 12, 1)}’tür. Koddaki 40 sınırından çok uzaktır.`,
    ],
    extend: [
      'Hedef farkı sıfır yerine yavaşça artan bir sayı yap ve robota geniş bir yay çizdir.',
      'Bulduğun düzeltmeyi EEPROM’a yaz; robot sonraki açılışta o değerden başlasın.',
    ],
  },

  'Yamuk hız profili: 200 cm’de tam dur': {
    aim: 'Hızlanma, sabit hız ve yavaşlamadan oluşan bir hareket planı kurup robotu 200 cm’de durdurmak; plan ile gerçek yol arasındaki farkın nereden geldiğini bulmak.',
    theory: [
      'Yamuk profilde hız önce doğrusal artar, bir süre sabit kalır, sonra doğrusal azalır. Hız-zaman grafiğinin altındaki alan gidilen yoldur.',
      `v hızından a ivmesiyle durmak için v²/(2a) yol gerekir. 42 cm/s ve 45 cm/s² için bu ${f(42 ** 2 / 90, 1)} cm’dir; plan ${f(200 - 42 ** 2 / 90, 1)} cm’de frene başlar.`,
      `Planın toplam süresi YOL/VMAX + VMAX/IVME = 200/42 + 42/45 = ${f(200 / 42 + 42 / 45)} s’dir.`,
      `Kod PWM’i iki parçadan kurar: hızdan hesaplanan ileri besleme (KS + KV · hız) ve konum hatası çarpı KP. İleri besleme motora uyarsa konum hatasına az iş kalır; uymazsa robot plandan birkaç cm ayrı gider.`,
    ],
    design: [
      HDR,
      ['Tepe hızı (VMAX)', '42 cm/s', `Motorun yetişebileceği bir hız: gereken PWM yaklaşık ${f(pwmFor(42), 0)}`],
      ['İvme (IVME)', '45 cm/s²', `Motor kesilince sürtünmenin yavaşlatmasının (yaklaşık ${f(FREN, 0)} cm/s²) çok altında: robot plana yetişir`],
      ['İleri besleme (KS, KV)', '56 ve 1,6', `42 cm/s için ${f(56 + 1.6 * 42, 0)} PWM verir; motorun istediği ${f(pwmFor(42), 0)}`],
      ['Konum kazancı (KP)', '9 PWM/cm', '1 cm geride kalmak PWM’i 9 artırır; yol hatası birkaç cm’de kalır'],
    ],
    procedure: [
      'Robot dünyasında ▶ Başlat’a bas. Robot durunca bilgi satırlarından Mesafe’yi ve hedefe kalan farkı yaz.',
      'Pist sekmesinde Telemetri’yi aç ve koşuyu yinele. Hız eğrisinde yamuğun üç bölümünü göster; durma anını Süre satırından oku.',
      'Kodla sekmesinde Seri ekran’ı aç. İlk sayı planın yolu, ikincisi enkoderin yoludur. Sabit hızlı bölümde farklarını al.',
      'KS = 45, KV = 2,75 yap (kodda 2.75 yazılır) ve sabit bölümdeki farkı yeniden ölç. Robot şimdi planın önünde mi, arkasında mı?',
      '“Projenin kodu” ile ilk koda dön. IVME’yi 200 yap, robotun nerede durduğunu ölç.',
      'KP’yi 0 yap. Yalnız ileri beslemeyle robot 200 cm’ye kaç cm kala duruyor?',
    ],
    expected: [
      EXP,
      ['Sabit bölümde hız', `${f(42, 1)} cm/s`, '41,9 cm/s'],
      ['Plan − ölçülen yol (sabit bölüm)', `${f((pwmFor(42) - 56 - 1.6 * 42) / 9)} cm`, '0,24 cm'],
      ['Durma anı', `${f(200 / 42 + 42 / 45)} s`, '5,52 s'],
      ['Durduğu yer (bilgi satırında Mesafe)', '200 cm', '200,1 cm'],
      ['Sol enkoder sayısı', `${f((200 / 20.73) * 20, 0)} delik`, '193 delik'],
      ['IVME = 200 iken durduğu yer', 'planda 200 cm', '203,4 cm'],
    ],
    errors: [
      'Yavaşlama koşulunda kalan yol yerine gidilen yol karşılaştırılmış → plan hiç frene geçmez, robot duvara gider → YOL − planYol kullan.',
      'planHiz sınırlanmamış → sonda eksiye iner ve plan geri gelir → constrain ile 0 ile VMAX arasında tut.',
      'dt sabit 5 ms sayılmış → Serial yazılan turlarda plan gerçek zamandan geri kalır → micros() farkını kullan.',
    ],
    questions: [
      'KS = 45, KV = 2,75 iken plan − ölçülen farkı neden eksi çıkar?',
      'Robot neden planın bitişinden önce durur?',
      'IVME = 200 iken robot hedefi neden aşar?',
      'VMAX’a hiç ulaşılamayan kısa yollarda profil hangi biçimi alır?',
    ],
    answers: [
      `İleri besleme 42 cm/s için 45 + 2,75 · 42 = ${f(45 + 2.75 * 42, 1)} PWM verir, oysa ${f(pwmFor(42), 1)} yeter. Fazla PWM robotu planın önüne geçirir; konum hatası bu fazlalığı geri alınca fark yaklaşık ${f((45 + 2.75 * 42 - pwmFor(42)) / 9, 0)} cm’de sabitlenir.`,
      'Yavaşlama bölümünde robot plandan 1–2 cm öne geçer, çünkü PWM’i kısmak fren yapmak değildir. Bu öndelik onu hedefe erken ulaştırır.',
      `Plan ${f(200 - 42 ** 2 / 400, 1)} cm’de frene başlar ve ${f(42 / 200)} s’de durmak ister. İleri besleme yalnız hıza bakar, sert yavaşlamanın istediği PWM eksiltmesini bilmez. Motorun tam kesilmesi için robotun planın en az ${f(56 / 9, 0)} cm önüne geçmesi gerekir; bu arada hedefi aşar.`,
      'Üçgen. Hız sabit bölüme varmadan yavaşlama başlar.',
    ],
    extend: [
      'Aynı planı geriye doğru çalıştırıp robotu başladığı yere getir; iki duruşun hatasını karşılaştır.',
      'İvmeyi de yumuşatan S eğrisi profili yaz ve Telemetri’de iki hız eğrisini üst üste karşılaştır.',
    ],
  },

  'Kalemli robot: komut listesiyle ev çiz': {
    aim: 'Dön, git ve kalem komutlarından oluşan bir listeyi yürüterek ev resmi çizmek; enkoderle ölçülen yolun ve jiroskopla ölçülen açının resme ne kadar hata bıraktığını ölçmek.',
    theory: [
      'Kalem iki tekerin tam ortasındadır. Robot kendi çevresinde dönünce kalemin ucu yer değiştirmez, köşeler keskin çıkar.',
      `Yol enkoderden bulunur: iki tekerin kenar sayılarının ortalaması çarpı ${f(20.73 / 40, 3)} cm. Açı MPU6050’den gelir; sola dönüş artıdır.`,
      'Robot listeyi ezbere yürütür, resmi görmez. Bu yüzden her komutun küçük hatası bir sonrakine taşınır.',
      'ileri() son 12 cm’de PWM’i 95’e düşürür ve hedefe 0,6 cm kala motoru keser. Kalan yolu robot kendi hızıyla kayarak tamamlar.',
    ],
    design: [
      HDR,
      ['Düz gidiş PWM’i', '150', `Yaklaşık ${hiz(150)}; son 12 cm’de 95’e iner ki kayma küçülsün`],
      ['Frenleme payı', '0,6 cm', 'Yavaş bölümden sonra robotun kayacağı yola yakın'],
      ['Açı toleransı', '1°', '80 cm’lik bir çizginin ucunda 1° yaklaşık 1,4 cm kayma demektir'],
      ['Kalem bekleme süresi', '250 ms', 'Servo 70° döner; varmadan yola çıkarsa çizginin başı eksik kalır'],
    ],
    procedure: [
      'Kâğıda KOMUT listesini adım adım çiz. Robot hangi köşede başlıyor, hangi parçada kalem havada?',
      'Robot dünyasında ▶ Başlat’a bas ve Üstten kamerayla izle. Bilgi satırlarındaki Çizim yüzdesini ve kalem işaretini takip et.',
      '↺ Baştan deyip yinele. Seri ekranda “Çizgi 1/11” görünür görünmez Duraklat’a bas. Enkoder sayısını (delik) 1,04 cm ile çarp: ilk çizgi kaç cm oldu?',
      'Resim bitince Yol satırını yaz ve listedeki uzunlukların toplamıyla karşılaştır.',
      'ileri() içindeki 0.6 payını 3.0 yap. Hangi çizgiler kısalıyor, ev hâlâ kapanıyor mu?',
      'Listenin son iki satırını silip yerine bir pencere ekle: önce kalem havada git, sonra dört kenarı çiz. Satır sayısı değişirse ADET’i de düzelt.',
    ],
    expected: [
      EXP,
      ['Çizgi boyunca en yüksek hız', hiz(150), '51,6 cm/s'],
      ['Birinci çizginin boyu', '80 cm', '81,3 cm'],
      ['Alınan toplam yol', `${f((80 * 4 + 56.6 * 2 + 30 * 2 + 40 * 2 + 20) / 100)} m`, '6,03 m'],
      ['Çizilen oran', '%100', '%99'],
      ['Kalem havadayken geçilen parça', '80 cm, iz yok', 'iz yok'],
    ],
    errors: [
      'ADIM tamsayı bölmesiyle yazılmış (22 / 40) → sonuç 0 olur, robot hiç durmayıp duvara gider → 22.0 / 40 yaz.',
      'Kalem tekerlek ekseninin önüne takılmış → her dönüşte köşeye bir yay çizilir → kalemi iki tekerin ortasına al.',
      'mpu.update() bekleme döngüsünde çağrılmamış → dönüş sırasında açı eksik toplanır, evin köşeleri açık kalır → dur() işlevindeki gibi sürekli çağır.',
    ],
    questions: [
      'İlk çizgi neden 80 cm’den biraz uzun çıkıyor?',
      'Listedeki toplam dönüş kaç derecedir ve hangi yöne doğrudur?',
      'Teker çapı gerçekte %2 büyük olsaydı resim nasıl değişirdi?',
      'Robot son çizgide 2° yanlış baksaydı 80 cm sonra kaç cm kayardı?',
    ],
    answers: [
      'Robot son 12 cm’de yavaş PWM’in hızına tam inemez. Motor 0,6 cm kala kesilince kalan hızıyla bu paydan daha uzağa kayar.',
      'Sağa 450°. Kapının iki sol dönüşü (180°) sağ dönüşlerin bir bölümünü geri alır.',
      'Bütün kenarlar aynı oranda, %2 uzardı. Açılar jiroskoptan geldiği için evin biçimi bozulmazdı.',
      `80 · sin 2° = ${f(80 * Math.sin(2 / DEG), 1)} cm.`,
    ],
    extend: [
      'Komut listesini seri porttan okut: “i80”, “d-90”, “k1” gibi satırlar yazıp robotu bilgisayardan yönet.',
      'Adının baş harfini kareli kâğıda çizip komut listesine çevir ve robota yazdır.',
    ],
  },

  'Masa kenarı robotu: düşmeden temizle': {
    aim: 'Aşağı bakan iki kızılötesi sensörle masanın bittiği yeri fark edip düşmeden dönmek; rastgele gezinmenin masayı ne kadar verimli süpürdüğünü ölçmek.',
    safety: [
      'Gerçek robotta ilk denemeleri yerde, siyah bant ya da kitap kenarıyla yap. Masaya geçince robotun altına yastık koy ve elini yakın tut.',
    ],
    theory: [
      'TCRT5000’in ışığı tabladan geri yansırsa çıkış LOW olur. Tabla bitince ışık boşluğa gider, geri gelmez ve çıkış HIGH olur. Boşluk, sensör için siyah bant gibidir.',
      `Sensörler tekerlek ekseninin 8 cm önündedir. Robot kenarı görünce bu 8 cm içinde durmalıdır. PWM 120’de hız ${hiz(120)}’dir; motorlar yalnız kesilse bile robot ${f(durma(speedAt(120)), 1)} cm kayar.`,
      `kacin() motorları geri çalıştırdığı için duruş daha da kısadır. Sonra robot −150 ve 150 ile döner; bu PWM’lerde dönüş hızı yaklaşık ${f(donus(150), 0)}°/s’ye çıkar.`,
      `Süpürme şeridi 18 cm genişliktedir. 170 × 120 cm masanın %60’ı için hiç üst üste gezmeden bile ${f((0.6 * 170 * 120) / (18 * speedAt(120)), 0)} s gerekir. Rastgele gezinme aynı yerden tekrar geçtiği için daha uzun sürer.`,
    ],
    design: [
      HDR,
      ['Düz gidiş PWM’i (HIZ)', '120', `${hiz(120)}: durma yolu sensörün 8 cm’lik payının çok altında`],
      ['Geri çekilme süresi', '330 ms', 'Dönerken arkadaki teker kenardan taşmayacak kadar yer açar'],
      ['Dönüş süresi', '260–560 ms', 'Rastgele seçilir; robot hep aynı iki kenar arasında gidip gelmez'],
    ],
    procedure: [
      'Robot dünyasında ▶ Başlat’a bas. Seri ekranda ilk “kenar” yazısı gelince Duraklat’a bas ve Süre’yi yaz.',
      'Devam et. Temizlik %60 olduğunda süreyi, bilgi satırlarında Masa’nın hâlâ “üstünde” yazdığını kaydet.',
      'Koşuyu Telemetri açıkken yinele; düz giderken ve geri çekilirken motor gerilimlerinin işaretini oku.',
      'delay(330)’u 60 yap. Robotun ne zaman ve hangi hareket sırasında düştüğünü Takip kamerasıyla bul.',
      'Rastgele dönüşü sabit 350 ms yap ve süpürme süresini karşılaştır. Tek denemeyle karar verme: randomSeed sayısını değiştirip üç kez ölç.',
      'HIZ’i 200, sonra 255 yap ve robotu 80 saniye izle. Süpürme süresi ne kadar kısalıyor? Robot hangisinde düşüyor?',
    ],
    expected: [
      EXP,
      ['Düz gidişte hız', hiz(120), '39,5 cm/s'],
      ['Düz gidişte motor gerilimi', `${f(vYol(speedAt(120)))} V`, '4,40 V'],
      ['İlk kenarın görüldüğü an', `${f(((60 - 10 - 7.5 * Math.cos(0.5)) / Math.sin(0.5) - 8) / speedAt(120))} s (kalkış hariç)`, '2,32 s'],
      ['Kaçış dönüşünün açısı', `${f(donus(150) * 0.26, 0)}° ile ${f(donus(150) * 0.56, 0)}° arası`, '96° ile 195° arası'],
      ['%60 süpürme süresi', `en az ${f((0.6 * 170 * 120) / (18 * speedAt(120)), 0)} s`, '38 s ile 48 s arası (beş koşu)'],
    ],
    errors: [
      'Koşul ters yazılmış (LOW kenar sayılmış) → robot masanın ortasında sürekli geri kaçar → boşluk HIGH’tır.',
      'Geri çekilmeden dönülmüş → arkadaki sarhoş teker kenardan taşar, robot devrilir → önce geri, sonra dön.',
      'Sensör yere çok yüksek takılmış → tabladan da yansıma gelmez, her yer boşluk sanılır → sensörü tablaya birkaç mm yaklaştır, modülün potunu ayarla.',
    ],
    questions: [
      'İlk kenarın görüldüğü an neden hesaptan 0,2 s kadar geçtir?',
      'Yalnız ortada tek sensör olsaydı hangi durumda düşerdi?',
      'Siyah bir masa örtüsünde robot ne yapar?',
      'Süpürme süresi neden alt sınırın iki katından uzundur?',
    ],
    answers: [
      'Hesap robotu ilk andan tam hızda sayar. Gerçekte motorun hızlanması birkaç yüz milisaniye sürer.',
      'Kenara eğik yaklaşırken: ortadaki sensör tablanın üstündeyken bir teker boşluğa çıkabilir.',
      'Siyah kumaş ışığı yutar ve sensör HIGH verir. Robot her yeri uçurum sanıp yerinde geri kaçar.',
      'Robot nereyi süpürdüğünü bilmez. Masanın temiz yerlerinden yeniden geçer, kenarda geri çekilip dönerken de zaman harcar.',
    ],
    extend: [
      'Enkoder ekleyip masayı bir uçtan öbürüne düzenli şeritlerle tara; süreyi rastgele gezinmeyle karşılaştır.',
      'Öne bir HC-SR04 ekle: masadaki bardağı görünce ona çarpmadan çevresinden dolaş.',
    ],
  },

  'Trafik ışığına uyan robot': {
    aim: 'Zemindeki ışıklı panelin rengini TCS34725 ile okuyup kırmızıda durmak, yeşilde geçmek; ham renk değerleri yerine oranların neden kullanıldığını ölçerek göstermek.',
    theory: [
      'Renk sensörü kırmızı, yeşil ve mavi için ayrı sayılar verir. Lamba uzaklaşınca ya da ortam kararınca üç sayı birlikte küçülür. Payları (R/toplam, G/toplam) ise aynı kalır.',
      `Panelin renkleri kırmızıda (225, 40, 40), yeşilde (40, 200, 90), sarıda (235, 190, 40)’tır. Kırmızıda R payı 225/305 = %${Math.floor(22500 / 305)}, yeşilde G payı 200/330 = %${Math.floor(20000 / 330)}, sarıda R payı %${Math.floor(23500 / 465)} ve G payı %${Math.floor(19000 / 465)} olur (kod küsuratı atar). Beyaz zeminde üçü de %33’tür.`,
      'Program iki durumludur: SUR ve BEKLE. Karar panele girildiği anda bir kez verilir; panelin ortasında ışık değişse bile robot durmaz, yolu boşaltır.',
      `İlk ışık 5 s yeşil, 2 s sarı, 4 s kırmızı yanar: 11 saniyede bir yeşile döner. İkincisi 6 s yeşil, 2 s sarı, 7 s kırmızı yanar: 15., 30. ve 45. saniyelerde yeşile döner. Çizginin çevresi ${f(653.8, 1)} cm’dir.`,
    ],
    design: [
      HDR,
      ['Kırmızı eşiği', 'R > %55', 'Kırmızının %73’ü ile sarının %50’si arasında'],
      ['Yeşil eşiği', 'G > %50', 'Yeşilin %60’ı ile sarının %40’ı arasında'],
      ['Renk okuma aralığı', '40 ms', `Robot bu sürede ${f(speedAt(140) * 0.04, 1)} cm gider; 18 cm’lik panel kaçmaz`],
    ],
    procedure: [
      'Robot dünyasında ▶ Başlat’a bas ve iki turu izle. Bilgi satırlarından geçiş ve ihlal sayısını yaz.',
      'Robot bir panelde beklerken Duraklat’a bas. Renk satırındaki üç sayıdan R ve G payını hesapla, koddaki eşiklerle karşılaştır.',
      'Seri ekranda GEC yazdığı anda Duraklat’a basıp Süre’yi oku. O ışığın yeşile döneceği anı süreleri toplayarak hesapla.',
      'renkOku() içine geçici olarak Serial.println(R) ekle. Beyaz zeminde ve panelde yazan sayıları tabloya geçir.',
      'HIZ’i 110, sonra 200 yap. Bitiş süresini ve kaç kez DUR yazdığını karşılaştır.',
      'Sarı için kuralını değiştir: sarıda durma, geç. İhlal oluyor mu, hangi durumda olabilir?',
    ],
    expected: [
      EXP,
      ['Düz yolda hız', hiz(140), '48,2 cm/s'],
      ['İki turda alınan yol', `${f((2 * 653.836) / 100)} m`, '13,05 m'],
      ['R payı (kırmızı panel)', `%${Math.floor(22500 / 305)}`, '%73'],
      ['Yeşil yanınca yola çıkma anı', `${f(15, 1)} s`, '15,0 s'],
      ['Kırmızıda geçiş', 'yok', 'yok'],
    ],
    errors: [
      'Eşikler ham sayılarla yazılmış (r > 200) → gündüz çalışan kod akşam ışığı göremez → payları kullan.',
      'Yüzde hesabı int ile yapılmış → r · 100 çarpımı 32767’yi aşınca eksiye döner, renkler karışır → long kullan.',
      'Panelde her okumada yeniden karar verilmiş → robot panelin çıkışında ışık sarıya dönünce yolun ortasında durur → kararı yalnız panele girerken ver.',
    ],
    questions: [
      'R ve G paylarını bildiğine göre B payını ölçmeye gerek var mı?',
      'Sarıda R > %42 koşulu yanında neden G > %33 de aranır?',
      'BEKLE durumunda çizgi izleme neden çalıştırılmaz?',
      'Robot panele yeşilin son anında girerse ihlal sayılır mı?',
    ],
    answers: [
      'Yoktur. Üç payın toplamı %100’dür; B payı ikisinden bulunur.',
      'Kırmızının R payı da yüksektir. G payı sarıyı kırmızıdan ve kırmızımsı bir zeminden ayırır.',
      'cizgiIzle() motorlara PWM yazar. Çalışsaydı motorlar(0, 0) komutunu hemen bozardı.',
      'Robot 18 cm’lik panelden yarım saniyeden kısa sürede çıkar. Yeşilden sonra 2 s sarı yandığı için kırmızıdan önce geçmiş olur.',
    ],
    extend: [
      'Robot kırmızıya yaklaşırken yavaşlasın: ışığın kalan süresini önceki turdan öğrenip hızını ayarla.',
      'Mavi bir panel ekleyip “okul bölgesi” say: mavi görünce HIZ’i 5 saniyeliğine 100’e düşür.',
    ],
  },

  'Duvar izleyen robot: PD ile 20 cm': {
    aim: 'Yandaki ultrasonik sensörün ölçtüğü uzaklığı PD denetimiyle 20 cm’de tutmaya çalışmak; L biçimli adanın çevresinde robotun duvardan ne kadar saptığını kaydetmek.',
    theory: [
      'Hata = ölçülen uzaklık − 20 cm. Artı hata duvardan uzak demektir: sol teker hızlanır, sağ teker yavaşlar ve robot sağa, duvara doğru döner.',
      'mesafe() tam santimetre döndürür. Bu yüzden türev çoğu turda 0, arada bir ±1 olur. D terimi sürekli bir fren değil, uzaklık her 1 cm değiştiğinde gelen 60 PWM’lik kısa bir dürtüdür; constrain bunu 55’te keser. Bu dürtü robotun burnunu duvara koşut hâle getirir.',
      'Dış köşede duvar biter ve sonar 45 cm’den fazlasını okur. Robot o zaman 165 ve 72 PWM ile sağa geniş bir kavis çizer. İç köşede ön sonar 26 cm’nin altına iner ve robot yerinde sola döner.',
      `Sağ sonar robotun ortasından 6 cm yandadır. Ölçüm 20 cm iken robotun ortası duvara 26 cm uzaktadır. Adanın çevresini bu uzaklıktan dolaşan ideal yol ${f(440 + 2 * Math.PI * 26 * 1.25 - 52, 0)} cm’dir.`,
    ],
    design: [
      HDR,
      ['KP', '5 PWM/cm', '10 cm sapmada 50 PWM düzeltme verir; ±55 sınırına ancak büyük hatada dayanır'],
      ['KD', '600', 'Denenerek bulundu: 90 iken robot düz duvarda 14 ile 28 cm arasında dalgalanıyordu'],
      ['Duvar bitti eşiği', '45 cm', 'Düz duvarda okunan en büyük uzaklığın (yaklaşık 22 cm) üstünde; duvar bitince okuma bunu hemen aşar'],
      ['Kavis PWM’leri', '165 ve 72', 'Robot köşenin çevresini yaklaşık 24 cm yarıçapla döner ve duvarı yeniden sağına alır'],
    ],
    procedure: [
      'Robot dünyasında ▶ Başlat’a basmadan Sonar satırındaki sağ uzaklığı oku. Seri ekrandaki ilk sayıyla aynı mı?',
      'Koşuyu başlat, Üstten kamerada iz açıkken izle. Bitince Süre, Yol ve Çarpma satırlarını yaz.',
      'Seri ekrandaki uzaklıkları kopyala ve grafiğini çiz. Düz bir duvar boyunca en küçük ve en büyük değeri bul.',
      'KD’yi 90 yap ve aynı grafiği çiz. Düz duvardaki en küçük ve en büyük uzaklık birbirinden ne kadar açıldı?',
      'KD’yi 0 yap. Çarpma sayısını yaz ve robotun nerede çarptığını izden bul.',
      '“Projenin kodu” ile geri dön, HEDEF’i 28 yap. Yol kaç cm uzadı? Son soruda hesaplayacağın sayıyla karşılaştır.',
    ],
    expected: [
      EXP,
      ['İlk sağ sonar okuması', `${77 - 50 - 6} cm`, '21 cm'],
      ['En yüksek hız', hiz(140), '48,2 cm/s'],
      ['Alınan yol', `${f((440 + 2 * Math.PI * 26 * 1.25 - 52) / 100)} m (hep 20 cm’den)`, '6,59 m'],
      ['Turu bitirme süresi', `${f((440 + 2 * Math.PI * 26 * 1.25 - 52) / speedAt(140), 1)} s (hiç yavaşlamadan)`, '16,4 s'],
      ['Düz duvarda en küçük uzaklık', '20 cm', '17,4 cm'],
      ['Düz duvarda en büyük uzaklık', '20 cm', '21,9 cm'],
    ],
    errors: [
      'Düzeltmenin işareti ters → robot duvara yaklaştıkça duvara döner → hata artıyken sol teker hızlanmalı.',
      'Köşeden sonra ilk türev hesaba katılmış → onceki 0 iken hata birden 20 olur, robot savrulur → düzeltmeyi constrain ile sınırla ya da ilk ölçümü onceki’ye yaz.',
      'İki sonar aynı anda tetiklenmiş → biri öbürünün yankısını duyar, uzaklık zıplar → sırayla ölç.',
    ],
    questions: [
      'Uzaklık 20 cm’ye geldiği anda robot neden orada kalmaz?',
      'Dış köşe kavisinde iki tekerin PWM’i neden sabittir, PD kullanılmaz?',
      'Alınan yol neden ideal yoldan uzundur?',
      'HEDEF 28 cm olsaydı ideal yol kaç cm uzardı?',
    ],
    answers: [
      'O anda hata sıfırdır ama robotun burnu hâlâ duvara (ya da dışarıya) dönüktür. Kendi yönünde gitmeye devam eder ve öbür tarafa geçer. D terimi bu geçişi küçültür ama tam santimetrelik ölçüm yüzünden bitiremez.',
      'Köşede ölçülecek duvar yoktur. Sonar odanın karşı duvarını okur; PD bu büyük sayıya uysa düzeltme sınıra dayanır, robot köşeye doğru çok keskin dönerdi.',
      'Robot dış köşeleri 20 cm’den daha açık döner. Köşeden 30 cm kadar uzakta çıkar ve duvara eğri bir yolla yavaş yavaş yaklaşır.',
      `8 cm fark dış köşelerin yaylarını uzatır, iç köşeyi kısaltır: 2π · 8 · 1,25 − 16 = ${f(2 * Math.PI * 8 * 1.25 - 16, 0)} cm.`,
    ],
    extend: [
      'Sağ yana ikinci bir sonar ekle. İki uzaklığın farkından robotun duvara açısını bul ve D terimi yerine onu kullan.',
      'Uzaklığı mikrosaniyeden küsuratlı hesapla (58’e bölmeden önce float yap) ve salınımın küçülüp küçülmediğini ölç.',
    ],
  },

  'Depo robotu: istasyon say ve sipariş taşı': {
    aim: 'Beşli çizgi dizisiyle hem yolu izlemek hem enine şeritleri saymak; sipariş listesindeki istasyonlarda durup listeyi en kısa sürede bitirmek.',
    theory: [
      'Beş sensörün her biri 0 ile 1023 arasında bir karalık değeri verir. Ağırlıklı ortalama, çizginin robotun ortasından ne kadar yana kaydığını −2 ile +2 arasında bir sayıyla söyler.',
      'Yol çizgisi 2,5 cm geniştir ve en çok iki sensörü karartır. Beş sensör birden siyahsa robot bir istasyon şeridinin üstündedir.',
      `Şeridin üstünden geçmek ${f((2.5 / speedAt(140)) * 1000, 0)} ms sürer, loop ise 10 ms’de bir döner. Süre kilidi olmasa aynı şerit birkaç kez sayılırdı. Kod 700 ms boyunca yeni şerit kabul etmez.`,
      `Hattın bir turu ${f(611.07 / 100)} m’dir. İstasyon 1 ile 2 arası 90 cm: robot bunu ${f(90 / speedAt(140))} s’de geçer. Kilit süresi bundan kısa olmalıdır.`,
    ],
    design: [
      HDR,
      ['Süre kilidi', '700 ms', 'Şeridin geçiş süresinden çok uzun, iki istasyon arasındaki 1,9 s’den kısa'],
      ['KP', '55', 'Çizgi bir sensör kayınca 55 PWM düzeltme: iki teker 195 ve 85 alır'],
      ['Siyah eşiği', '400', 'Beyaz sıfıra çekildikten sonra siyah yaklaşık 800 verir; tam ortası'],
    ],
    procedure: [
      'Robot dünyasında ▶ Başlat’a bas. Seri ekranda istasyon numaralarını, bilgi satırlarında Sipariş sayacını izle.',
      'İstasyon 1 ve İstasyon 2 yazılarında Duraklat’a basıp Süre’yi oku. Farkı 90 cm’ye bölünmüş hızla karşılaştır.',
      'Robot dururken Çizgi dizisi satırındaki beş rakamı yaz. Şerit robotun neresinde kalmış?',
      'Kilidi 700 yerine 20 yap. Robot hangi istasyonda durduğunu sanıyor, gerçekte nerede duruyor?',
      'SIPARIS listesini {2, 5, 1} yap. Çalıştırmadan önce son teslimin kaçıncı saniyede olacağını hesapla, sonra seri ekrandan ölç. (Pistin görevi 3, 1, 4 beklediği için “görev tamamlandı” yazmaz.)',
      'KP’yi 15 yap ve robotun hattı nerede kaybettiğini İzi göster açıkken bul.',
    ],
    expected: [
      EXP,
      ['Düz yolda hız', hiz(140), '48,2 cm/s'],
      ['İstasyon 1 ile 2 arası süre', `${f(90 / speedAt(140))} s`, '1,88 s'],
      ['Birinci tur süresi', `${f(611.07 / speedAt(140) + 2, 1)} s (2 s’lik bir teslimle)`, '15,1 s'],
      ['Görev süresi', `${f((611.07 + 354.7) / speedAt(140) + 5.5, 1)} s`, '26,2 s'],
      ['Teslim sırası', '3, 1, 4', '3, 1, 4'],
    ],
    errors: [
      'Süre kilidi yok → tek şerit iki üç kez sayılır, robot yanlış istasyonda durur → son şeridin zamanını sakla.',
      'Teslimden sonra sonSerit yenilenmemiş → robot kalkarken aynı şeridi yeniden sayabilir → delay bitince millis() değerini tekrar yaz.',
      'Şerit üstünde PD çalışmaya devam etmiş → beş siyah sensör konumu karıştırır, robot şeritte yalpalar → dört ve üstü siyahta düz git.',
    ],
    questions: [
      'Robot şeridi görünce neden şeridin üstünde değil, birkaç cm gerisinde durur?',
      'Sipariş {1, 3, 4} sırasıyla verilseydi görev neden kısalırdı?',
      'Sayaç bir şeridi kaçırırsa robot bunu fark edebilir mi?',
      'Hız iki katına çıksa 700 ms’lik kilit yine güvenli olur muydu?',
    ],
    answers: [
      `Sensör dizisi tekerlek ekseninin 9 cm önündedir. Motor kesilince robot yalnız ${f(durma(speedAt(140)), 1)} cm kayar; eksen şeridin yaklaşık 6 cm gerisinde kalır.`,
      'Üçü de birinci turun içinde, aynı yönde sırayla gelir. {3, 1, 4} sırasında robot 1’e ulaşmak için turu tamamlamak zorundadır.',
      'Hayır. Bundan sonraki bütün numaralar bir eksik olur. Hatta özel bir işaret (örneğin çift şerit) koyup sayacı sıfırlamak gerekir.',
      `Olurdu. En yakın iki istasyon arası yine ${f(90 / speedAt(140) / 2, 1)} s’den fazla sürer. Kilit ancak bu süreye yaklaşınca bir istasyon atlanır.`,
    ],
    extend: [
      'Siparişleri seri porttan al ve robot önce hepsini en az yol yapacak sıraya dizsin.',
      '1 numaralı istasyona çift şerit koy; robot her turda sayacını burada düzeltsin.',
    ],
  },

  'Izgarada koordinata giden robot': {
    aim: 'Çizgileri yol, kesişimleri koordinat sayarak robotu istenen (x, y) noktasına götürmek; konumun yalnız sayarak tutulmasının ne zaman yanıltacağını denemek.',
    theory: [
      'Robot konumunu ölçmez, sayar. Her kavşakta baktığı yöne göre x ya da y bir artar ya da azalır. Yön de her dönüşte güncellenir.',
      'İki nokta arasındaki yol |Δx| + |Δy| kavşaktır (Manhattan uzaklığı). (0,0) → (3,1) → (1,3) → (4,2) → (0,0) için 4 + 4 + 4 + 6 = 18 kavşak eder.',
      `Kavşaklar 40 cm aralıklıdır. Dizi kavşağı 9 cm önceden görür; robot ${f(speedAt(130) * 0.21, 1)} cm daha gidip (210 ms) ekseni kesişime getirir, ancak sonra döner.`,
      'Dönüşte robot önce 260 ms kör döner: altındaki çizgiyi yeni çizgi sanmasın diye. Sonra ortadaki sensör siyah görene dek döner. Böylece açıyı çizginin kendisi belirler.',
    ],
    design: [
      HDR,
      ['Düz gidiş PWM’i (HIZ)', '130', `${hiz(130)}: 210 ms’de alınan yol dizinin 9 cm’lik öndeliğine denk`],
      ['Kavşak koşulu', 'en az 3 siyah', 'Yol çizgisi en çok iki sensörü karartır; üçüncüsü ancak enine çizgiyle siyah olur'],
      ['Kör dönüş süresi', '260 ms', 'Bulunduğu çizgiden ayrılmaya yeter, 90° ötedeki çizgiye varmaz'],
    ],
    procedure: [
      'Kareli kâğıda 5 × 4 kavşaklık ızgarayı çiz. Kodun önce x, sonra y gittiğini bilerek dört yolculuğu işaretle ve kavşakları say.',
      'Robot dünyasında ▶ Başlat’a bas. Seri ekrandaki koordinatları kâğıttaki yolla karşılaştır.',
      'Koşu bitince Yol’u yaz. 18 kavşak ile baştaki 22 cm’nin toplamından ne kadar fazla?',
      'delay(210)’u 20 yap. Seri ekran ne diyor, Nokta satırı ne diyor? Robot gerçekten hedeflere gitti mi?',
      'HEDEF listesini {0, 3}, {4, 3}, {4, 0}, {0, 0} yap. Kavşak sayısını ve son HEDEF satırının geleceği anı önce hesapla, sonra ölç.',
      'HIZ’i 180 yap, delay(210)’u değiştirme. Robotun kavşakları neden şaşırdığını izden açıkla.',
    ],
    expected: [
      EXP,
      ['Düz yolda hız', hiz(130), '44,0 cm/s'],
      ['Geçilen kavşak ((0,0)’dan sonra)', '18 kavşak', '18 kavşak'],
      ['Alınan yol', `${f((22 + 18 * 40) / 100)} m`, '7,63 m'],
      ['İki kavşak arası süre', `${f(40 / speedAt(130) + 0.12)} s`, '1,11 s'],
      ['Bitişte konum', '(0,0)', '(0,0), Varış: ulaşıldı'],
    ],
    errors: [
      'Kavşaktan çıkmadan yeni kavşak aranmış → aynı kesişim iki kez sayılır → önce siyah sayısı düşene dek ilerle.',
      'Yön değişkeni dönüşte güncellenmemiş → robot doğru gider ama koordinatı yanlış artırır → saga ve sola içinde yon değerini değiştir.',
      'Dizi kavşağa gelir gelmez dönülmüş → eksen 9 cm geride kalır, robot yanlış çizgiye oturur → delay(210) ile ekseni kavşağa getir.',
    ],
    questions: [
      'delay(20) denemesinde seri ekran neden “başardım” der?',
      'Önce y sonra x gitseydi kavşak sayısı değişir miydi?',
      'İki kavşak arası süre neden 40 cm bölü hızdan uzundur?',
      'Robot dönüşleri de saysaydı ve az dönüşlü yolu seçseydi ne kazanırdı?',
    ],
    answers: [
      'Program yalnız kendi sayacına bakar. Robot yanlış çizgide gitse de her kesişimde sayaç artar; gerçek konumu denetleyen bir şey yoktur.',
      'Değişmezdi. Manhattan yolunun boyu sıradan bağımsızdır; yalnız dönüşlerin yeri değişir.',
      'Her kavşakta 120 ms durur, sonra yeniden hızlanır. Hızlanma ve yavaşlama da zaman ister.',
      'Yol aynı kalırdı ama her dönüşteki kör dönüş, arama ve bekleme süresi azalırdı.',
    ],
    extend: [
      'Bir kavşağa engel koy, HC-SR04 ekle: önü kapalıysa o hücreyi işaretleyip başka yoldan git.',
      'Kenar kavşaklarda çizginin bittiğini gör ve sayacı buradan düzelt: x = 0 ya da x = 4 olmalıdır.',
    ],
  },

  'Ringi boşaltan robot: kutuları it': {
    aim: 'Yerinde dönerek en yakın kutuyu ultrasonikle bulmak, ortasını tutturup çizginin dışına itmek ve merkeze geri dönmek; altı kutu için geçen süreyi hesapla karşılaştırmak.',
    theory: [
      'Ultrasonik sensör dar bir ışın değil, bir koni gönderir. Dönen robot kutuyu koninin bir kenarından girip öbür kenarından çıkana dek görür. Kutunun ortası bu sürenin yarısındadır.',
      `Arama sırasında tekerlekler 95 ve −95 PWM alır; robot saniyede yaklaşık ${f(donus(95), 0)}° döner. 12 ms’de bir ölçüm yaparsa iki ölçüm arasında 2° döner.`,
      `İlk kutunun merkezi robota ${f(Math.hypot(38, 8), 1)} cm uzaktır. Sensör 7 cm öndedir, kutunun yarıçapı 3,4 cm’dir. Okunması gereken uzaklık ${f(Math.hypot(38, 8) - 10.4, 1)} cm olur.`,
      'Çizgi görülünce robot 150 ms daha iter, sonra gittiği süre kadar geri gelir. Aynı süre ve aynı PWM aynı yolu verir; bu yüzden enkodersiz merkeze dönebilir.',
    ],
    design: [
      HDR,
      ['Menzil (MENZIL)', '62 cm', 'Ringin yarıçapı 70 cm: merkezden bakınca içerideki kutular görünür, 90 cm ve ötedeki duvarlar görünmez'],
      ['Arama PWM’i', '±95', 'Kalkış eşiğinin (yaklaşık 85) biraz üstü: yavaş dönerse koni kutuyu birçok kez ölçer'],
      ['İtme PWM’i', '170', `Boşta ${hiz(170)}; kutunun sürtünmesine karşı pay bırakır`],
    ],
    procedure: [
      'Robot dünyasında ▶ Başlat’a bas. Seri ekrandaki ilk “Kutu … cm” değerini hesapladığın uzaklıkla karşılaştır.',
      'Telemetri’yi aç, koşuyu yinele. Hız eğrisinde robotun kutuya değdiği anı bul. Değmeden önceki, iterkenki ve geri gelirkenki hızı yaz.',
      'Üstten kamerada izi aç. Robot her itişten sonra gerçekten merkeze dönüyor mu, yoksa merkez kayıyor mu?',
      'Altı kutu dışarı çıkınca Süre’yi yaz ve kutu başına süreyi bul.',
      'MENZIL’i 90 yap. Seri ekranda 60 cm’den büyük uzaklıklar çıkınca robotun neyi ittiğini izle.',
      'delay(sure / 2) satırındaki 2’yi 8 yap. Kutu kepçenin neresine geliyor, görev yine bitiyor mu?',
    ],
    expected: [
      EXP,
      ['İlk kutunun ölçülen uzaklığı', `${f(Math.hypot(38, 8) - 10.4, 1)} cm`, '28 cm'],
      ['Arama dönüş hızı', `${f(donus(95), 0)} °/s`, '165 °/s'],
      ['Geri çekilirken hız', hiz(170), '57,4 cm/s'],
      ['Kutuyu iterken hız', 'serbest hızdan biraz az', '54,4 cm/s'],
      ['Altı kutuyu çıkarma süresi', 'yalnız gidiş ve dönüşler: kutu başına yaklaşık 2,5 s', '23,3 s'],
    ],
    errors: [
      'Kutu görülür görülmez üstüne sürülmüş → robot koninin kenarına gider, kutu yandan sıyrılır → koninin iki kenarını bulup ortala.',
      'Menzil ringden büyük seçilmiş → robot duvarı kutu sanıp ona gider → MENZIL’i ring yarıçapının altında tut.',
      'Geri dönüş süresi sabit yazılmış → yakın kutudan sonra merkezin öbür yanına geçer → gidiş süresini ölç, aynısını kullan.',
    ],
    questions: [
      'İterken hız neden biraz düşer?',
      'Pil koşu sırasında yavaşça boşalsa merkeze dönüş bozulur mu?',
      'Kod en yakın kutuyu değil, ilk gördüğünü iter. Bu görev için sorun mudur?',
      `Dönüş ${f(donus(95), 0)}°/s iken koni kutuyu 0,3 s görürse kutu kaç derecelik açı kaplamıştır?`,
    ],
    answers: [
      'Kutunun zeminle sürtünmesi motorlara ek yük bindirir. Akım artar, ters gerilime kalan pay ve hız azalır.',
      'Bir itişin gidişi ve dönüşü birkaç saniye içinde olur; gerilim ikisinde de hemen hemen aynıdır. Bozulma çok küçük kalır.',
      'Değildir. Hepsi dışarı çıkacağı için sıra önemsizdir; ilk görüleni itmek aramayı kısaltır.',
      `${f(donus(95), 0)} · 0,3 = ${f(donus(95) * 0.3, 0)}°. Koninin kendi genişliği de bunun içindedir.`,
    ],
    extend: [
      'Robotu her dönüşten sonra merkezde yeniden hizala: dört yöndeki duvar uzaklıklarını ölçüp farkları sıfırla.',
      'Kutuları renge göre ayır: TCS34725 ile kırmızıları bir yana, mavileri öbür yana it.',
    ],
  },

  'İtfaiye robotu: mumu bul ve söndür': {
    aim: 'İki alev sensörüyle mumun yönünü ve yakınlığını bulmak, güvenli uzaklıkta durup fanla söndürmek; ara, yaklaş ve söndür durumları arasındaki geçiş koşullarını ölçmek.',
    safety: [
      'Gerçek mumla yalnız bir yetişkinin yanında çalış. Yanıcı eşyayı kaldır, yanında su ya da yangın battaniyesi bulundur.',
      'Mumu ağır, geniş bir tabağa koy. Robot çarparsa devrilmesin. İlk denemeleri mum yerine bir el feneriyle yap.',
    ],
    theory: [
      'Alev sensörü alevin kızılötesi ışığını ölçer. Işık arttıkça AO gerilimi düşer. Kod okumayı 1023’ten çıkarır; böylece büyük sayı yakın alev demektir.',
      'Sensörler sola ve sağa açılı bakar. Alev ortadaysa ikisi eşittir. Fark tek başına yetmez: uzakta küçük, yakında büyüktür. Kod farkı güce bölerek uzaklıktan bağımsız bir yön bulur.',
      `Yaklaşırken temel PWM 115’tir (${hiz(115)}). Ön sonar 27 cm’nin altını görünce motorlar durur. Ölçüm aralığında ve frende robot biraz daha gider: yaklaşık ${f(27 - 0.55 - durma(speedAt(115)), 1)} cm’de kalır.`,
      'Alev uzaktayken (güç 300’ün altında) ön sonar 50 cm’den yakını görürse öndeki şey alev değildir: duvar köşesi ya da sönmüş bir mumdur. Robot iki yana bakar ve açık olan yandan dolaşır.',
      'Fan mumu 38 cm içinden ve karşıdan üflerse alev 1 s’de söner. Kod alevin kaybolduğunu görünce 300 ms daha üfler, sonra fanı kapatır.',
    ],
    design: [
      HDR,
      ['Alev var eşiği (SEZ)', '80', `Alev yokken okunan yaklaşık ${f(1023 * 0.03, 0)}’in üstünde; YAKLAS’tan çıkış 55’tir, durum sınırda gidip gelmez`],
      ['Üfleme uzaklığı (YAKIN)', '27 cm', 'Fanın 38 cm’lik etki alanının içinde, muma çarpmayacak kadar uzak'],
      ['Engel uzaklığı (ENGEL)', '50 cm', `Sonar konisi burada ${f(2 * 50 * Math.tan(15 / DEG), 0)} cm genişliği görür; 18 cm’lik robotun yandan sürteceği şey de içindedir`],
      ['Fan sürücüsü', 'röle modülü', 'Fan pilden beslenir; Uno pini yalnız rölenin girişini sürer'],
    ],
    procedure: [
      'Robot dünyasında ▶ Başlat’a bas. Seri ekranda ALEV GORULDU, SONDUR ve Sönen mum yazılarının sırasını izle.',
      'SONDUR yazınca Duraklat’a bas ve ön sonar değerini oku. Devam et; Sönen mum yazınca süreyi yeniden oku ve farkı al.',
      'Pencereyi kapat: tezgâhtasın. AL1 ve AL2’nin alev şiddetini %80, US1’in engel mesafesini 20 cm yap. Fan dönmeye başlar; ona tıklayıp Canlı Ölçümler’den gerilimini yaz. Fan 12 V’luktur: neden daha az görüyorsun?',
      'Üç mum sönünce Süre ve Çarpma’yı kaydet. Seri ekrandaki sıraya bak: hangi mum en uzun aramayı istedi?',
      'randomSeed(3) sayısını 1, sonra 2 yap ve toplam süreyi ölç. Robot mumları rastgele gezerek mi, cevreyeBak() ile dönerek mi buluyor?',
      'YAKIN’i 45 yap. Robot nerede duruyor, mum neden sönmüyor?',
    ],
    expected: [
      EXP,
      ['Ararken düz gidiş hızı', hiz(140), '48,2 cm/s'],
      ['Aleve yaklaşırken hız', hiz(115), '36,9 cm/s'],
      ['Dururken ön sonar (ilk mum)', `${f(27 - 0.55 - durma(speedAt(115)), 1)} cm`, '23,7 cm'],
      ['SONDUR ile “Sönen mum” arası', `${f(1.3)} s`, '1,32 s'],
      ['Fan gerilimi', `${f(VBAT)} V`, '7,40 V'],
      ['Üç mumun toplam süresi', 'aramaya bağlı', '28,2 s'],
      ['Muma çarpma', 'yok', 'yok'],
    ],
    errors: [
      'AO okuması ters çevrilmemiş → robot alevden kaçar, karanlığa gider → 1023’ten çıkar.',
      'Fan doğrudan Uno pinine bağlanmış → pin 40 mA’den fazlasını veremez, fan dönmez ve pin yanabilir → röle ya da MOSFET kullan.',
      'Giriş ve çıkış eşiği aynı → alev sınırdayken robot ARA ile YAKLAS arasında titrer → çıkış eşiğini daha düşük seç.',
    ],
    questions: [
      'Fark neden güce bölünür? 20’lik bir farkı uzakta ve yakında karşılaştır.',
      'Söndürdükten sonra robot neden geri çekilip döner?',
      'Pencereden güneş girse robot ne yapardı?',
      'Kod neden hem sonara hem alev gücüne bakarak durmaya karar verir?',
    ],
    answers: [
      'Uzakta güç 120 iken 20 fark büyük bir açıdır, yakında güç 700 iken aynı fark neredeyse düz karşıdır. Bölünce iki durum ayrılır.',
      'Sönmüş mum hâlâ öndeki bir engeldir. Geri çekilip dönmeden ilerlese ona çarpardı.',
      'Güneşte de kızılötesi vardır. Robot pencereyi büyük bir alev sanıp ona yönelirdi. Gerçek robotta sensörü gölgele ve eşiği yerinde ayarla.',
      'Yalnız sonar olsa duvarın önünde de üflerdi. Yalnız alev gücü olsa uzaklığı bilemezdi; büyük bir alev uzaktan da güçlü görünür.',
    ],
    extend: [
      'cevreyeBak() alevi görünce hemen durur. Tam tur döndür, en güçlü yönü kaydet ve robotu en yakın muma gönder.',
      'Söndürdüğün mumların yerini enkoder ve jiroskopla hesapla, aynı yeri ikinci kez arama.',
    ],
  },

  'Saf takip: çizgisiz rotayı izle': {
    aim: 'Yerde çizgi olmadan, robotun kendi hesapladığı konumla bir rotayı izlemek; ileri bakış uzaklığının sapmayı ve yolun düzgünlüğünü nasıl değiştirdiğini ölçmek.',
    theory: [
      'Robot konumunu ölü hesapla bulur: enkoder kaç cm gittiğini, jiroskop hangi yöne baktığını söyler. Her adımda x’e ds · cos θ, y’ye ds · sin θ eklenir.',
      'Saf takipte robot rotada kendinden 22 cm ilerideki noktayı seçer ve oraya giden çemberi çizer. Bu çemberin eğriliği 2 · yana / L²’dir: yana, noktanın robotun ekseninden sapması; L, noktaya uzaklıktır.',
      'Eğrilik iki teker arasındaki hız farkına çevrilir. Viraj ne kadar keskinse fark o kadar büyür.',
      'İleri bakış kısaysa robot rotaya sıkı yapışır ama küçük hatalara sert tepki verir. Uzunsa yumuşak gider, virajları içeriden keser.',
    ],
    design: [
      HDR,
      ['İleri bakış (ILERI)', '22 cm', 'Rota noktalarının ortalama aralığı kadar; 10, 45 ve 60 ile karşılaştıracaksın'],
      ['Temel PWM', '130', `${hiz(130)}; fark sınırı 90 iken iç teker 40 PWM’e kadar iner`],
      ['Bitiş koşulu', '4 cm', 'Son noktaya tam basmak beklenmez; robot çevresinde dönüp durmasın'],
    ],
    procedure: [
      'Robot dünyasında ▶ Başlat’a bas. Bilgi satırlarında Rota’nın ortalama ve en büyük sapmasını yaz.',
      'Üstten kamerada izi aç, koşuyu yinele. İz ile mavi rotayı karşılaştır: sapma en çok hangi virajda, içeride mi dışarıda mı?',
      'Seri ekrandaki son x, y değerini rotanın son noktasıyla, (240, 120) ile karşılaştır.',
      'ILERI’yi 10, 45 ve 60 yap. Dört ortalama sapmayı bir tabloya yaz; hangisinde görev tamamlanmıyor?',
      '“Projenin kodu” ile geri dön. Fark satırında ACIKLIK / 2 yerine ACIKLIK / 2 * 1.5 yaz ve sapmayı ölç. Hesaptan sert dönmek rotayı daha iyi mi izletiyor?',
      'th satırındaki mpu.getAngleZ() yerine 0 yaz. Robot nerede olduğunu sanıyor, gerçekte nerede? Seri ekranla izi karşılaştır.',
    ],
    expected: [
      EXP,
      ['En yüksek hız', hiz(130), '44,2 cm/s'],
      ['Alınan yol', `${f((459.7 - 4) / 100)} m (rotanın üstünden)`, '4,52 m'],
      ['Varış süresi', `${f((459.7 - 8) / speedAt(130), 1)} s`, '10,5 s'],
      ['Ortalama sapma', 'sınır: 6 cm’nin altı', '1,34 cm'],
      ['En büyük sapma', 'ileri bakış uzaklığından küçük', '4,3 cm'],
    ],
    errors: [
      'getAngleZ() derece döndürür, radians() unutulmuş → cos ve sin anlamsız çıkar, robot rastgele döner → açıyı radyana çevir.',
      'yana’nın işareti ters → robot rotadan uzaklaşan yaya girer ve kendi çevresinde döner → sola sapma artı ise sağ teker hızlanmalı.',
      'Hedef noktası geriye doğru da aranmış → robot geçtiği noktaya dönmeye çalışır → i yalnız artsın.',
    ],
    questions: [
      'Alınan yol neden rotanın kendisinden kısadır?',
      'Jiroskop 1° sabit hata yapsa 4,5 m sonra robot kaç cm yana kaymış olur?',
      'ILERI = 45 iken sapma neden büyür?',
      'Bu yöntem robotun tekeri kayarsa neden çalışmaz?',
    ],
    answers: [
      'Robot 22 cm ilerideki noktaya kestirme bir yayla gider ve virajları içeriden keser.',
      `450 · sin 1° = ${f(450 * Math.sin(1 / DEG), 1)} cm. Açı hatası yol uzadıkça büyüyen bir konum hatasına dönüşür.`,
      'Robot virajın çok ilerisine bakar ve virajı atlayıp doğrudan oraya yönelir. S biçimli bölümde iki virajı birden düzleştirir.',
      'Konum yalnız enkoderden ve jiroskoptan hesaplanır. Teker boşa dönerse robot gitmediği yolu gitmiş sayar ve bunu düzeltecek bir dış ölçüm yoktur.',
    ],
    extend: [
      'İleri bakışı hıza bağla: düzlükte uzun, virajda kısa olsun. Ortalama sapmayı sabit 22 cm ile karşılaştır.',
      'Rota noktalarını telefondan ya da seri porttan gönder; robot kendi çizdiğin yolu izlesin.',
    ],
  },

  'Kendi kendine PID ayarı (twiddle)': {
    aim: 'Robota kendi PD kazançlarını denetip iyileştirmek; kazanç değişikliğinin hatayı gerçekten düşürüp düşürmediğini adil bir karşılaştırmayla sınamak.',
    theory: [
      'Twiddle bir arama yöntemidir. Bir kazancı biraz artırır ve dener. Hata azaldıysa değişikliği tutar, adımı 1,3 ile büyütür. Azalmadıysa ters yönü dener; o da olmazsa eski değere döner ve adımı yarıya indirir.',
      'Denemenin puanı, çizgi konumunun karesinin ortalamasıdır. Kare almak iki işe yarar: sağa ve sola sapmalar birbirini götürmez, büyük sapmalar daha ağır cezalandırılır.',
      `Pistin çevresi 599,5 cm’dir; ${hiz(130)} hızla bir tur ${f(599.5 / speedAt(130), 1)} s sürer. Deneme tam bir turdur: robot başlangıçtaki enine şeridi görünce turu puanlar. Böylece her deneme aynı virajları görür.`,
      'İlk tur yalnız ölçülür. KP 18’dir, ilk adımı 20’dir: ikinci turda 38 denenir. İşe yararsa adım 26 olur; KP’ye yeniden sıra gelince 38 + 26 = 64 denenir.',
    ],
    design: [
      HDR,
      ['Başlangıç kazançları', 'KP 18, KD 0', 'Bilerek zayıf: robot çizgiyi kaybetmez ama virajda geniş gezer, gelişme görünür'],
      ['Deneme boyu', 'bir tur', 'Denemeler aynı virajları görür, hataları karşılaştırılabilir; karşılığında deneme sayısı azalır'],
      ['Adım büyütme ve küçültme', '1,3 ve 0,5', 'İşe yarayan yönde hızlan, yaramayanda dikkatlice daral'],
    ],
    procedure: [
      'Robot dünyasında ▶ Başlat’a bas. Seri ekrandaki her deneme satırını (KP, KD, hata) tabloya geçir.',
      'Her satırın yanına robotun kararını yaz: tuttu, ters yönü denedi, eski değere döndü.',
      'Tur hatası satırındaki ilk iki turu karşılaştır. İkinci turun hatası birincinin yüzde kaçı?',
      'KP’nin 38 olduğu iki satırı bul. KD’yi 0’dan 200’e çıkarmak hatayı yüzde kaç düşürdü?',
      'loop() içindeki if koşulunun tamamını sure > 7000 yap: her deneme yarım tur olsun. Kazançlar aynı olduğu hâlde ilk satırın hatası neden değişti?',
      '“Projenin kodu” ile geri dön, dK dizisindeki 20’yi 150 yap. İkinci turda robotu izle; o turun süresi ve hatası nasıl değişti?',
    ],
    expected: [
      EXP,
      ['Birinci denemenin hatası (KP 18, KD 0)', 'büyük: KP küçük', '1,50'],
      ['İkinci denemenin hatası (KP 38, KD 0)', 'birinciden küçük', '0,25'],
      ['Üçüncü denemenin hatası (KP 38, KD 200)', 'ikinciden küçük', '0,16'],
      ['Dördüncü denemedeki KP', f(18 + 20 + 1.3 * 20, 0), '64'],
      ['İkinci turun süresi', `${f(599.5 / speedAt(130), 1)} s`, '13,8 s'],
      ['İlk turun hatası', 'büyük', '2,8 cm'],
      ['İkinci turun hatası', 'ilk turun %70’inden az', '0,78 cm'],
    ],
    errors: [
      'kare ve adet her denemede sıfırlanmamış → eski hatalar yeni kazancın puanına karışır, hiçbir deneme iyi görünmez → değerlendirmeden sonra ikisini de 0 yap.',
      'enIyi 0 ile başlatılmış → hiçbir hata 0’dan küçük olmaz, robot hep geri alır → çok büyük bir sayıyla başlat.',
      'Geri alırken çıkarılan adım yeniden eklenmiş → kazanç 0’da kesildiyse eskisinden büyük çıkar → denemeden önceki değeri bir değişkende sakla.',
    ],
    questions: [
      'KD 0 iken artırmak işe yaramazsa kod neden azaltmayı denemez?',
      'Robot en iyi kazancı bulduktan sonra da neden denemeye devam eder?',
      'Bu yöntem neden en iyi çözümü garanti etmez?',
      'Adil bir karşılaştırma için deneme süresi ne olmalıdır?',
    ],
    answers: [
      'KD eksi olamaz; azaltılsa yine 0 kalırdı. Robot aynı kazançla bir tur daha koşar, yeni bir şey öğrenmezdi.',
      'Bulduğunun en iyi olduğunu bilemez. Adımı küçülterek çevresini yoklar; pil ya da zemin değişirse yeni duruma da uyum sağlar.',
      'Yalnız bulunduğu noktanın yakınına bakar. Uzakta daha iyi bir çift varsa ve arada hata yükseliyorsa oraya geçemez.',
      `Tam tur sayısı: ${f(599.5 / speedAt(130), 1)} s ya da katları. Böylece her deneme aynı virajları görür.`,
    ],
    extend: [
      'Aramayı bitir: iki adım da küçülünce robot dursun ve en iyi KP ile KD’yi seri ekrana yazsın.',
      'En iyi kazançları EEPROM’a yaz; robot açılışta oradan başlasın.',
    ],
  },

  'Mikro fare: taşma algoritmasıyla labirent': {
    aim: 'Üç ultrasonik sensörle labirentin duvarlarını haritaya yazmak, taşma algoritmasıyla hedefe giden en kısa yolu bulmak ve keşif turu ile hızlı turu karşılaştırmak.',
    theory: [
      'Taşma algoritması hedeften başlar. Hedef hücrelere 0, komşularına 1, onların komşularına 2 yazar. Su gibi yayılır, duvardan geçemez. Her hücredeki sayı hedefe kalan adımdır.',
      'Robot hep sayısı en küçük açık komşuya gider. Bilmediği kenarı açık sayar; yeni duvar görünce sayıları baştan hesaplar. Bu yüzden keşifte çıkmaza girip geri dönebilir.',
      `Labirentin tam haritasıyla hesaplanan en kısa yol ${floodDist()[0][0]} hücredir. Hızlı turda robot, keşifte gördükleri yettiyse tam bu kadar hücre gider.`,
      'Hızlı turda aynı yöndeki hücreler tek seferde geçilir ve PWM 150 yerine 200 olur. Kazanç hem hızdan hem de her hücrede durmamaktan gelir.',
    ],
    design: [
      HDR,
      ['Hücre boyu', '40 cm', 'Robot 18 cm geniştir; ortadayken iki yanında 11 cm pay kalır'],
      ['Yan duvar eşiği', '24 cm', 'Yanda duvar varken okunan yaklaşık 13 cm ile yokken okunan 50 cm’den fazlası arasında'],
      ['Tur PWM’leri', '150 ve 200', `Keşif ${hiz(150)}, hızlı tur ${hiz(200)}`],
    ],
    procedure: [
      'Kâğıda 6 × 6 kareli bir labirent çiz. Ortadaki dört hücreye 0 yaz ve duvarsız labirentte öbür hücreleri taşma yöntemiyle doldur.',
      'Robot dünyasında ▶ Başlat’a bas, Üstten kamerayla keşfi izle. Seri ekrandaki “uzaklik” sayısının arttığı anları işaretle: orada ne oldu?',
      'Turlar satırından iki turun süresini yaz. Robot durunca seri ekrandaki “Kesif” ve “Hizli tur” satırlarını oku.',
      'Telemetri’yi açıp iki turdaki en yüksek hızları karşılaştır. Süreler hızla aynı oranda mı kısaldı?',
      'tur(false, 200) yerine tur(false, 150) yaz. Yalnız duraksamaların kalkması kaç saniye kazandırıyor?',
      'enIyiYon() içindeki sira dizisini {0, 3, 1, 2} yap: eşitlikte robot önce sola baksın. Keşif yolu ve hızlı turun yolu değişiyor mu?',
    ],
    expected: [
      EXP,
      ['Keşif yolu', `en az ${floodDist()[0][0]} hücre`, '22 hücre'],
      ['Hızlı turun yolu', `${floodDist()[0][0]} hücre`, '10 hücre'],
      ['Keşifte en yüksek hız', hiz(150), '50,9 cm/s'],
      ['Hızlı turda en yüksek hız', hiz(200), '63,8 cm/s'],
      ['Keşif süresi', `${f((22 * 40) / speedAt(150), 0)} s + dönüş ve duraklamalar`, '35,3 s'],
      ['Hızlı tur süresi', `${f((floodDist()[0][0] * 40) / speedAt(200), 1)} s + dönüş ve yavaşlamalar`, '14,6 s'],
    ],
    errors: [
      'Duvar yalnız bulunulan hücreye yazılmış → komşudan bakınca kenar açık görünür, robot duvara gitmeye çalışır → duvarKoy() komşunun bitini de yazmalı.',
      'Dönüş sonunda yon güncellenmemiş → sağ sonarın gördüğü duvar yanlış yöne yazılır, harita bozulur → yoneDon() sonunda yon = d olmalı.',
      'Sonar okuması hücrenin ortası yerine kenarında alınmış → köşe direği duvar sanılır → robot durduktan sonra ölç.',
    ],
    questions: [
      'Bilinmeyen kenarı açık saymak neden kapalı saymaktan iyidir?',
      'Keşifte görülmemiş bir kısa yol varsa hızlı tur en kısa olur mu?',
      'Robot sağ el kuralıyla gitseydi neyi garanti edemezdi?',
      'Harita kaç bayt yer tutar?',
    ],
    answers: [
      'Kapalı saysa hiçbir yolu göremez ve yerinden kalkmazdı. Açık sayınca hesaplanan uzaklık gerçek uzaklıktan büyük çıkmaz; robot iyi bir yolu boş yere elemez.',
      'O hücrelerin kenarları açık sayılır. Hesap oradan kısa bir yol gösterirse robot o yöne gider ama önceden görmediği bir duvarla karşılaşabilir. Emin olmak için birkaç keşif turu gerekir.',
      'En kısa yolu. Ayrıca hedef ortadaki bir adada olsaydı ona hiç varamayabilirdi.',
      'duvar dizisi 6 · 6 = 36 bayt, uzak dizisi de 36 bayttır. Uno’nun 2048 baytlık belleğinde çok küçük bir yer.',
    ],
    extend: [
      'Dönüşleri de hesaba kat: her dönüşe 2 hücrelik ceza ver ve az dönüşlü yolun daha hızlı olup olmadığını ölç.',
      'Keşiften sonra robot başlangıca kendi dönsün; dönüşte gördüğü yeni duvarları da haritaya yazsın.',
    ],
  },

  'Final: teslimat robotu (durum makinesi)': {
    aim: 'Çizgi izleme, istasyon, trafik ışığı ve yaya geçidini tek bir durum makinesinde birleştirmek; her durumun giriş ve çıkış koşulunu seri ekrandan doğrulamak.',
    theory: [
      'Durum makinesinde robot her an tek bir durumdadır: SUR, ISTASYON, ISIK ya da YAYA. Her durum ne yapacağını ve hangi koşulda başka duruma geçeceğini bilir.',
      'Bekleyen durumlar delay kullanmaz. Giriş anı saklanır ve millis() ile karşılaştırılır. Böylece robot istasyonda beklerken de sensörleri okumayı sürdürür.',
      'Işık 6 s yeşil, 2 s sarı, 7 s kırmızı yanar: bir döngü 15 s’dir. Koşu başlarken yeşilin son saniyesindedir; bu yüzden 10., 25. ve 40. saniyelerde yeşile döner. Yaya da saate bağlıdır: 9. saniyede yola çıkar, 18. saniyede çekilir.',
      `Sonar 60 ms’de bir ölçer. Yaya 25 cm’den yakınsa robot durur. Bu sürede ${f(speedAt(135) * 0.06, 1)} cm gider, sonra ${f(durma(speedAt(135)), 1)} cm kayar. En kötü durumda ${f(25 - speedAt(135) * 0.06 - durma(speedAt(135)), 1)} cm kala durur.`,
    ],
    design: [
      HDR,
      ['Yaya eşikleri', '25 ve 35 cm', 'Dur ile git eşiği ayrı: sınırda titreme olmaz'],
      ['İstasyon beklemesi', '2000 ms', 'Görev en az 1,5 s ister; yarım saniye pay var'],
      ['Şerit kilidi', '900 ms', 'Aynı şeridin iki kez istasyon sayılmasını önler'],
      ['Renk okuma aralığı', '40 ms', `Robot bu sürede ${f(speedAt(135) * 0.04, 1)} cm gider; 18 cm’lik panel kaçmaz`],
    ],
    procedure: [
      'Koddan dört durumu bul ve kâğıda çiz. Oklara geçiş koşullarını yaz.',
      'Robot dünyasında ▶ Başlat’a bas. Seri ekrandaki her “→” satırını çizdiğin okla eşleştir. Çizimde olmayan bir geçiş var mı?',
      'ISTASYON ve ardından gelen SUR yazılarında Duraklat’a basıp Süre’yi oku; bekleme süresini bul.',
      'Robot kırmızıda beklerken yeşilin geleceği saniyeyi ışığın sürelerinden hesapla. “→ SUR” yazdığı anı Süre satırıyla karşılaştır.',
      '“→ YAYA” yazınca Duraklat’a bas ve ön sonar değerini oku. Devam et; robotun yeniden yola çıktığı anı yayanın çekildiği saniyeyle karşılaştır.',
      'onUzak < 25 yerine 12 yaz. Robot yayaya ne kadar yaklaşıyor? Hangi hızda bu eşik yetersiz kalırdı?',
    ],
    expected: [
      EXP,
      ['Düz yolda hız', hiz(135), '46,2 cm/s'],
      ['Durakta bekleme', `${f(2, 1)} s`, '2,0 s'],
      ['Yaya önünde ön sonar', `en az ${f(25 - speedAt(135) * 0.06 - durma(speedAt(135)), 1)} cm`, '19,5 cm'],
      ['Yaya çekilince yola çıkma anı', `${f(18, 1)} s`, '18,1 s'],
      ['Işıkta yola çıkma anı (birinci tur)', `${f(10, 1)} s`, '10,0 s'],
      ['Işıkta yola çıkma anı (ikinci tur)', `${f(40, 1)} s`, '40,0 s'],
      ['Kırmızıda geçiş ve çarpma', 'yok', 'yok'],
    ],
    errors: [
      'İstasyonda delay(2000) kullanılmış → bekleme boyunca sonar ve renk okunmaz, robot çevresine kör kalır → giriş anını millis() ile karşılaştır.',
      'YAYA’dan çıkış eşiği girişle aynı (25 cm) → sınırdaki yayada robot durup kalkar, yavaş yavaş yaklaşır → çıkış eşiğini büyüt.',
      'ISIK durumunda çıkış “kırmızı değilse” yazılmış → sarı yanınca robot yola çıkar → yalnız yeşilde çık.',
    ],
    questions: [
      'Robot ISIK durumundayken önüne yaya çıkarsa kod ne yapar?',
      'SUR içindeki üç koşulun sırası neden önemlidir?',
      'YAYA durumunda t − giris > 500 koşulu ne işe yarar?',
      'Yeni bir görev (örneğin şarj) eklemek için kodun nerelerine dokunursun?',
    ],
    answers: [
      'Zaten durduğu için bir şey yapmaz. Yeşil yanınca SUR’a geçer; yaya hâlâ öndeyse loop’un sonraki turunda YAYA’ya geçip yeniden durur.',
      'Aynı turda iki koşul doğru olabilir. İlk yazılan kazanır; güvenlikle ilgili olan (yaya) bu yüzden en üsttedir.',
      'Tek bir hatalı sonar okuması robotu hemen yola çıkarmasın diye en az yarım saniye bekletir.',
      'enum’a ve AD dizisine yeni durumu ekler, SUR’dan ona geçiş koşulunu yazar, switch içinde davranışını ve çıkışını tanımlarsın. Öbür durumlar değişmez.',
    ],
    extend: [
      'Pil gerilimini gerilim bölücüyle ölç; düşükse robot bir sonraki istasyonda SARJ durumuna girsin.',
      'Her geçişi zamanıyla kaydet ve görev sonunda hangi durumda kaç saniye geçirdiğini yazdır.',
    ],
  },

  // ==================================================================== Drone
  'Drone motoru itki test standı': {
    aim: 'Fırçasız motor ve pervanenin itkisini yük hücresiyle gram olarak ölçmek; gaz, itki, akım ve güç arasındaki ilişkiyi çıkarıp motorun sınırlarını görmek.',
    safety: [
      'Dönen pervane parmak keser: ilk denemeleri pervanesiz yap, standı masaya sabitle, pervane düzleminde ve önünde durma.',
      'LiPo’nun artı ve eksisini birbirine değdirme; delinmiş ya da şişmiş pili kullanma, şarjı başında bekleyerek yap.',
    ],
    theory: [
      'ESC, 1000–2000 µs’lik darbeyi gaz olarak okur ve üç fazı o oranda sürer. Açılışta en az gaz (1000 µs) görmeden motoru çalıştırmaz; buna silahlanma denir.',
      'İtki pervane devrinin karesiyle, gereken güç küpüyle artar. Bu yüzden gaz iki katına çıkınca itki dört kata yaklaşır, akım çok daha hızlı büyür.',
      'Yük hücresi çok küçük bir gerilim üretir; HX711 bunu sayıya çevirir. KATSAYI = 420, bir gramın kaç sayı ettiğidir. tare() standın kendi ağırlığını sıfırlar.',
      `Kuram sütunu motor ve pervanenin denge noktasından hesaplanır: motor torku pervane torkuna eşit olana kadar hızlanır. Pilin 26 mΩ iç direnci de hesaba katılır; %50 gazda pil ${f(itki(1499).vb, 1)} V’a iner.`,
    ],
    design: [
      HDR,
      ['Motor / pervane', '2207 2450 KV, 5×4,3×3', '5 inç drone sınıfının yaygın eşleşmesi'],
      ['Pil', '4S LiPo, 16,0 V', 'Hücre başına 4,0 V: yaklaşık %80 dolu'],
      ['Örnek ortalaması', '4', 'Titreşimin gürültüsünü bastırır, ekranı yavaşlatmaz'],
    ],
    procedure: [
      'Gaz potunu %0’da bırakıp simülasyonu başlat; 1,5 saniye bekle ve seri monitörde “gaz:0 itki_g:0” satırını gör.',
      'Potu %30 yap; itkiyi ve BAT1’in akımını yaz.',
      'Potu %50 yap; itki, pil akımı ve pil gücünü kaydet. İtki/güç oranını (g/W) iki gaz için hesapla.',
      'Potu %100 yap ve çıkan uyarıları oku: hangi parça hangi sınırı aşıyor?',
      'Seri çiziciyi aç, potu %0’dan %70’e yavaşça götür ve gaz–itki eğrisinin biçimini çiz.',
      'M1’in pervanesini değiştirip %50 gazda ölçümü yinele; hangi pervane gram başına daha az güç istiyor?',
    ],
    expected: [
      EXP,
      ['İtki (gaz %50)', `${f(itki(1499).T, 0)} g`, '516 g'],
      ['Pil akımı (gaz %50)', `${f(itki(1499).I, 1)} A`, '8,6 A'],
      ['Pil gücü (gaz %50)', `${f(itki(1499).P, 0)} W`, '136 W'],
      ['İtki (gaz %30)', `${f(itki(1300).T, 0)} g`, '195 g'],
    ],
    errors: [
      'Simülasyon pot %40’tayken başlatılmış → ESC silahlanmaz, motor dönmez → potu %0’a indirip yeniden başlat.',
      'tare() motor dönerken çağrılmış → bütün ölçümler sabit bir miktar eksik çıkar → sıfırlamayı motor dururken yap.',
      'ESC’nin 5V çıkışı ile Uno’nun USB beslemesi birlikte kullanılmış → iki 5 V kaynağı çakışır → yalnız birini kullan ya da ESC’nin kırmızı sinyal telini ayır.',
      'HX711’in DT ve SCK uçları ters → okuma hep 0 ya da sabit kalır → DT D3, SCK D2 olsun.',
    ],
    questions: [
      '%30 ve %50 gaz için g/W değerlerini hesapla. Hangisi daha verimli, neden?',
      'Dört motorlu, 600 g’lık bir drone havada asılı kalırken her motor kaç gram iter ve gaz yaklaşık yüzde kaçtır?',
      '%100 gazda hangi iki sınır aşılır?',
      'KATSAYI yanlışlıkla 210 girilse ekrandaki itki nasıl değişir?',
    ],
    answers: [
      `%30: ${f(itki(1300).T, 0)}/${f(itki(1300).P, 0)} = ${f(itki(1300).T / itki(1300).P, 1)} g/W; %50: ${f(itki(1499).T, 0)}/${f(itki(1499).P, 0)} = ${f(itki(1499).T / itki(1499).P, 1)} g/W. Düşük gaz verimlidir, çünkü güç devrin küpüyle, itki karesiyle artar.`,
      'Motor başına 150 g. %30 gazda 195 g ölçüldüğüne göre askı gazı yaklaşık %25’tir.',
      'Akım yaklaşık 51 A olur: ESC’nin 30 A ve motorun 48 A sınırı aşılır; ikisi de hızla ısınır.',
      'Ham değer iki kat fazla grama bölünür: ekrandaki itki gerçeğin iki katı görünür.',
    ],
    extend: [
      'ACS712 ekleyip akımı da seri monitöre yazdır (Otomatik itki taraması projesi).',
      'Gazı %60’ta tutup pili 16,0 V’tan 14,0 V’a indir; aynı gazda itkinin yüzde kaç azaldığını bul.',
      'Aynı motorla üç pervanenin gaz–g/W eğrisini tek grafikte karşılaştır.',
    ],
  },

  'ESC kalibrasyonu ve Servo ile gaz': {
    aim: 'ESC’ye en yüksek ve en düşük gaz darbesini öğretmek (kalibrasyon), sonra butonla gazı %10 basamaklarla artırıp darbe genişliğini ve pil akımını doğrulamak.',
    safety: [
      'Kalibrasyonu her zaman pervane sökülüyken yap: sıra karışırsa motor tam gazla döner.',
      'Gerçek düzende önce Arduino’yu çalıştır, tam gaz sinyali varken LiPo’yu en son tak; XT60 fişini takarken artı ve eksi uçlara metal bir şey değdirme.',
    ],
    theory: [
      'ESC’ler gazı 50 Hz’lik servo darbesinin genişliğinden okur: 1000 µs sıfır, 2000 µs tam gaz. Kumandadan kumandaya bu uçlar biraz değişir; kalibrasyon gerçek uçları ESC’ye öğretir.',
      'ESC açıldığı anda tam gaz görürse motoru döndürmez, kalibrasyon kipine girer ve en yüksek değeri kaydeder. Ardından 1000 µs gelince en düşük değeri kaydeder ve silahlanır.',
      'Servo kütüphanesi bu darbeyi üretir: esc.writeMicroseconds(1000 + gaz · 10). %30 gaz 1300 µs demektir.',
      'Güvenlik: kod gazı %60 ile sınırlar ve ardından sıfıra döner. Buton basılı kaldıkça gaz 300 ms’de bir artar; bu gecikme düğme sıçramasını da eler.',
    ],
    procedure: [
      'Simülasyonu başlat ve seri monitördeki üç iletiyi sırasıyla izle: tam gaz (2 s), en düşük gaz (2,5 s), hazır.',
      'Bu sırada D9’a bağladığın Mantık analizöründe darbe genişliğinin 2000 µs’den 1000 µs’ye indiğini gör.',
      'Butona üç kez kısa bas; seri monitörde %30 yazmalı. Darbe genişliğini, BAT1 akımını ve gücünü kaydet.',
      'Butonu 2 saniye basılı tut; gazın %60’tan sonra neden sıfıra döndüğünü kodda bul.',
      'Kodda ilk writeMicroseconds(2000) satırını 1000 yap: ESC bu kez kalibrasyona girmeden doğrudan silahlanır. Farkı not et.',
      'setup içindeki 2000’i 1950, 1000’i 1250 yap: ESC artık 1250 µs’yi sıfır gaz sayar. %30 basışında (1300 µs) akımın ne kadar düştüğünü ölç.',
    ],
    expected: [
      EXP,
      ['Darbe genişliği (3 basış, %30)', `${f(1000 + 30 * 10, 0)} µs`, '1300 µs'],
      ['Pil akımı (%30)', `${f(itki(1300).I)} A`, '2,13 A'],
      ['Pil gücü (%30)', `${f(itki(1300).P, 1)} W`, '34,0 W'],
      ['Kalibrasyondan sonraki ilk 2,5 s', 'motor dönmez', 'motor dönmez'],
    ],
    errors: [
      'LiPo önce, program sonra başlatılmış → ESC açılışta sinyal görmez, sürekli bipler ve kalibre olmaz → sinyal hazırken pili tak.',
      'Butonun öbür ucu GND yerine 5V’a bağlı → pin hep HIGH kalır, gaz hiç artmaz → INPUT_PULLUP kullanıldığı için butonu GND’ye bağla.',
      'esc.write(180) ile esc.writeMicroseconds(2000) aynı sanılmış → write(180) yaklaşık 2400–2500 µs’lik darbe üretir, kalibrasyon yanlış uçla kaydedilir → darbeyi mikrosaniyeyle yaz.',
    ],
    questions: [
      '%45 gaz hangi darbe genişliğine karşılık gelir?',
      'Kalibrasyon yapılmazsa hangi belirtiler görülebilir?',
      'Gazın %60’ta kesilmesi motoru nasıl korur?',
      '50 Hz’lik sinyalde gaz komutu en geç kaç milisaniyede ESC’ye ulaşır?',
    ],
    answers: [
      '1000 + 45 · 10 = 1450 µs.',
      'Motorlar farklı gazda dönmeye başlar, tam gaza kumanda sonuna gelmeden ulaşılır ya da düşük gazda motor hiç durmaz.',
      `Bu pervaneyle %60 gazda pil akımı yaklaşık ${f(itki(1600).I, 0)} A’dir; ESC’nin 30 A sınırının yarısı kadar. %100’de 50 A’i aşardı.`,
      'Darbe 20 ms’de bir gelir; yeni değer en geç 20 ms sonra okunur. Drone uçuş kartları bu yüzden daha hızlı sinyaller kullanır.',
    ],
    extend: [
      'İkinci bir buton ekleyip onu “acil kapat” yap: basılınca gaz anında 1000 µs olsun.',
      'Gazı basamak yerine 2 saniyede yumuşakça artıran bir rampa yaz ve akım tepesini karşılaştır.',
    ],
  },

  'Sekiz pisti: üç sensörle kesişimden düz geç': {
    aim: 'Üç TCRT5000 ile sekiz biçimli pistte çizgiyi izlemek ve kesişimi virajdan ayırarak düz geçmek; sensör örüntülerinin motor komutlarına çevrilmesini ölçmek.',
    theory: [
      'Üç sensör sekiz örüntü verir. Yalnız orta siyahsa robot tam çizgidedir. Bir kenar sensörü de siyahsa hafif, yalnız kenar siyahsa çok kaymıştır.',
      'Üçü birden siyahsa robotun önünde enine bir çizgi vardır: kesişim. İki sensörlü robot bunu “iki yanda da çizgi” diye okur ve saymazdı; orta sensör belirsizliği kaldırır.',
      'Düzeltme iki basamaklıdır: orta sensör de siyahken iç teker 140/3 = 46 ile yavaşlar, orta sensör beyaza geçince −60 ile geri döner.',
      'Çizgi tümüyle kaybolursa sonYon değişkeni son görülen yanı hatırlatır ve robot oraya döner. kesisimde değişkeni aynı kesişimin bir kez sayılmasını sağlar.',
    ],
    design: [
      HDR,
      ['Sensör aralığı', '2,6 cm', 'Çizgi 2,5 cm: düz yolda yalnız orta sensör siyah görür'],
      ['HIZ', '140', `Virajda iç teker ters dönebilsin: ${hiz(140)}`],
      ['Dış teker eki', '+30', 'Virajda ortalama hız düşmesin'],
    ],
    procedure: [
      'Robot dünyasında bir tam turu izle; “Kesisim” satırlarının ikiye çıktığını ve robotun döngü değiştirmediğini doğrula. Pencereyi kapat.',
      'Yalnız IR2 (orta) siyah olsun: iki motorun gerilimini yaz.',
      'IR1 (sol) de siyah olsun: M1’in çok azaldığını, M2’nin arttığını kaydet.',
      'IR3 (sağ) de siyah yap: seri monitörde kesişim sayısı bir artmalı, motorlar eşitlenmeli. Birkaç saniye bekle, sayı artıyor mu?',
      'IR2 ve IR3’ü beyaz yap (yalnız sol siyah) ve M1’in eksiye geçtiğini ölç.',
      'IR1’i de beyaza çevir: robot hangi yana arıyor? sonYon ile açıkla.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (yalnız orta siyah)', V(140), '2,85 V'],
      ['M1 gerilimi (sol ve orta siyah)', V(Math.trunc(140 / 3)), '0,94 V'],
      ['Seri monitörde kesişim sayısı (üçü siyah)', `${f(1, 0)}`, '1'],
      ['M1 gerilimi (yalnız sol siyah)', V(-60), '−1,22 V'],
    ],
    errors: [
      'Orta ve sağ sensör pinleri (D4, D3) karışmış → düz yolda robot sürekli sağa kırar → IR2 D4’e, IR3 D3’e bağlansın.',
      'kesisimde bayrağı kaldırılmış → tek geçişte sayaç yüzlerce artar → sayımı yalnız kesişime ilk girişte yap.',
      'Kesişim koşulu en sona yazılmış → üçü siyahken önce “solda” koşulu yakalanır ve robot kesişimde döner → özel durumu en başta denetle.',
    ],
    questions: [
      'HIZ / 3 işlemi neden 46,67 değil 46 verir?',
      'Sekiz pistinde bir turda kaç kesişim sayılır?',
      'Robot kesişime eğik girerse üç sensör aynı anda siyah olmayabilir. Bu ne zaman sorun çıkarır?',
      'sonYon başta 0’dır. Robot çizgisiz bir yerde başlatılırsa hangi yana döner?',
    ],
    answers: [
      'İki sayı da tamsayıdır; C dilinde tamsayı bölmesi kesri atar.',
      'İki: robot aynı kesişimden bir kez bir yönde, bir kez öbür yönde geçer.',
      'Önce iki sensör siyah olursa robot kısa süre döner ve yanlış kola sapabilir. Dönüş kısa olduğundan üçüncü sensör genelde hemen siyaha girer.',
      'sonYon < 0 koşulu sağlanmaz; motorlar 150 ve −80 alır, yani sağa döner.',
    ],
    extend: [
      'Her ikinci kesişimde bilerek sağa dönüp sekizin tek halkasında dolaşan bir sürüm yaz.',
      'Kesişim anında bir buzzer bipi ve LED ekle; sayacı LCD’de göster.',
    ],
  },

  'Kesikli çizgi: boşlukta hafızayla devam': {
    aim: '6 cm’lik boşluklarla bölünmüş bantta, sensörler hiçbir şey görmediğinde son düzeltmeyi hatırlayarak yola devam eden bir PD izleyici kurmak.',
    theory: [
      'Beşli dizinin ağırlıklı ortalaması çizginin konumunu −2000…+2000 arasında verir. Boşlukta beş sensör de beyaz görür; toplam 150’nin altına iner ve konum hesaplanamaz.',
      `Kod boşlukta son düzeltmenin yarısıyla sürmeye devam eder: robot ${hiz(140)} ile 6 cm’lik boşluğu yaklaşık ${f((6 / speedAt(140)) * 1000, 0)} ms’de geçer.`,
      'Zaman sınırı 400 ms’dir. Boşluk bundan uzun sürerse bant gerçekten kaybolmuştur; robot son görülen yana (130 / −90) dönerek arar.',
      'Hafıza yalnız kısa süre güvenilirdir: düzeltme doğruysa robot boşluktan çizgiye paralel çıkar, eğik girdiyse her santimetrede biraz daha uzaklaşır.',
    ],
    design: [
      HDR,
      ['Boşluk süresi sınırı', '400 ms', 'Gerçek boşluğun (yaklaşık 125 ms) üç katı: yanlış alarm vermez'],
      ['Boşlukta düzeltme', 'duz / 2', 'Son düzeltme virajdan kalma olabilir; yarısı aşırı dönmeyi önler'],
      ['KP, KD', '0,06 ve 0,8', 'S pistindeki değerlerden biraz yumuşak: boşluğa düz girmek için'],
    ],
    procedure: [
      'Robot dünyasında birkaç boşluğu izle; seri monitördeki “Bosluk gecildi” satırlarının arasındaki süreyi ölç. Pencereyi kapat.',
      'LA1’de S3 ve S4’ü %100 yap (konum +500). M1 ve M2 gerilimlerini kaydet.',
      'S3 ve S4’ü aynı anda %0’a indir ve hemen M1’i oku: düzeltme yarıya inmeli.',
      'Yarım saniyeden fazla bekle: M2 eksiye geçer, robot sağa dönerek arar. Değeri yaz.',
      'S3’ü yeniden %100 yap ve seri monitörde boşluk sayacının arttığını gör.',
      'Kodda 400 yerine 60 yaz ve pistte dene: robot boşluğun ortasında sağa dönmeye başlar. İki izi üstten karşılaştırıp boşluk çıkışındaki sapmayı yaz.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (S3 ve S4 siyah)', V(140 + 0.06 * 500), '3,44 V'],
      ['M1 gerilimi (boşlukta, ilk 0,2 s)', V(140 + (0.06 * 500) / 2), '3,13 V'],
      ['M2 gerilimi (boşluk 0,6 s sürünce)', V(-90), '−1,83 V'],
      ['İki boşluk arasındaki süre', `${f((22 + 6) / speedAt(140))} s`, '0,59 s'],
    ],
    errors: [
      'Boşlukta motorlar(0, 0) yazılmış → robot her boşlukta durup kalır, bir daha çizgi göremez → son düzeltmeyle ilerle.',
      'kayipBas her döngüde yenileniyor → süre hiç dolmaz, robot pistten çıktığında aramaya başlamaz → yalnız kaybın ilk anında yaz.',
      'payda < 150 eşiği çok büyük (ör. 900) → ince ya da kirli bant “boşluk” sanılır ve robot körlemesine gider → eşiği düşür.',
    ],
    questions: [
      'Robot 6 cm’lik boşluğu kaç milisaniyede geçer?',
      '400 ms içinde robot en çok kaç cm’lik boşluğu geçebilir?',
      'Boşlukta son düzeltmenin tamamı yerine neden yarısı uygulanıyor?',
      'Boşluk tam virajın içinde olsaydı hafıza yeterli olur muydu?',
    ],
    answers: [
      `6 / ${f(speedAt(140), 1)} = ${f((6 / speedAt(140)) * 1000, 0)} ms.`,
      `${f(speedAt(140), 1)} · 0,4 = ${f(speedAt(140) * 0.4, 0)} cm.`,
      'Son düzeltme bir anlık sapmaya aitti. Aynen sürdürülürse robot çizgi yönünü geçip öbür yana döner; yarısı daha güvenli bir tahmindir.',
      'Kısa boşlukta evet, çünkü düzeltme virajın dönüşünü de taşır. Uzun boşlukta robot teğet yönde düz gidip banttan uzaklaşır.',
    ],
    extend: [
      'Son beş düzeltmenin ortalamasını hafıza olarak kullan ve boşluktan çıkıştaki sapmayı karşılaştır.',
      'Boşlukların arasındaki süreden robotun hızını hesaplayıp seri monitöre yazdır (desen boyu 28 cm).',
    ],
  },

  'Rampada çizgi izleme: MPU6050 ile yokuş gazı': {
    aim: 'MPU6050’nin ölçtüğü burun eğimine göre motor gücünü yokuşta artırıp inişte azaltarak rampada da çizgiyi aynı hızda izlemek.',
    theory: [
      'Eğik yüzeyde ağırlığın bir bölümü robotu geri çeker: F = m · g · sin θ. Bu kuvveti yenmek için motorun daha çok akıma, yani daha yüksek ortalama gerilime ihtiyacı vardır.',
      'Kod eğimin her derecesi için 9 PWM ekler: hız komutu = 130 + 9 · eğim, 80 ile 230 arasında sınırlı. Buna ileri besleme denir; hız düşmeden önce gaz verilir.',
      `Pistteki rampa 22 cm’de 5 cm yükselir: eğim atan(5/22) = ${f(Math.atan(5 / 22) * DEG, 1)}°. Bu açıda komut 130 + 115 = 245 olur ve 230’da sınırlanır.`,
      '3° ve 1° gibi iki ayrı eşik kullanılır: eğim 2° dolayında titrese bile “Yokus / Duz zemin” iletileri ard arda yazılmaz (histerezis).',
    ],
    design: [
      HDR,
      ['K_EGIM', '9 PWM/°', 'Robotun kütlesi (yaklaşık 0,4 kg) ve motor torku için denenerek ayarlandı'],
      ['Alt sınır', '80', 'İnişte motor tamamen kesilmesin; hafif frenlenerek insin'],
      ['Üst sınır', '230', 'Dönüşe 20 PWM eklenebilsin diye 255’in altında'],
    ],
    procedure: [
      'Robot dünyasında rampayı izle; “Yokus” satırındaki eğimi ve rampadaki hızı yaz. Pencereyi kapat.',
      'IMU1’in Y eğimi 0° iken M1 gerilimini ölç.',
      'Y eğimi’ni 5° yap; gerilimi ve seri monitördeki iletiyi kaydet.',
      'Y eğimi’ni −5° yap: komut 85’e iner. Gerilimi yaz.',
      'Eğimi 0°’dan 20°’ye kadar artırıp gerilimin hangi eğimde artmayı bıraktığını bul (sınır).',
      'K_EGIM’i 0 yap; robotun rampayı kaç cm/s ile çıkıp kaç cm/s ile indiğini bilgi satırından oku ve K_EGIM = 9 ile karşılaştır.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (düz zemin)', V(130), '2,64 V'],
      ['M1 gerilimi (Y eğimi 5°)', V(130 + 9 * 5), '3,56 V'],
      ['M1 gerilimi (Y eğimi −5°)', V(130 - 9 * 5), '1,73 V'],
      ['Rampada gövde eğimi', `${f(Math.atan(5 / 22) * DEG, 1)}°`, '12,8°'],
    ],
    errors: [
      'getAngleX okunmuş → yan yatış ölçülür, rampada gaz hiç artmaz → modülün hangi ekseni burun yönünde, elle eğerek bul.',
      'Modül ters takılmış → yokuşta robot yavaşlar, inişte fırlar → eğimin işaretini değiştir.',
      'mpu.update() çağrısı unutulmuş → eğim hep ilk değerde kalır → loop’un başında update çağır.',
    ],
    questions: [
      'Eğim 8° iken PWM komutu kaçtır?',
      'Komut hangi eğimde 230 sınırına dayanır?',
      `${f(0.38, 2)} kg’lık robotu 12,8°’de geri çeken kuvvet kaç newtondur?`,
      'İleri besleme ile PI hız denetimi arasındaki fark nedir?',
    ],
    answers: [
      '130 + 9 · 8 = 202.',
      `(230 − 130)/9 = ${f(100 / 9, 1)}°.`,
      `0,38 · 9,81 · sin 12,8° = ${f(0.38 * 9.81 * Math.sin(Math.atan(5 / 22)), 2)} N.`,
      'İleri besleme eğimi görür görmez gaz verir ama hızı ölçmediği için katsayı yanlışsa hata kalır. PI hızı ölçer ve hatayı kapatır ama önce hızın düşmesini bekler.',
    ],
    extend: [
      'Tekerlek enkoderi ekleyip ileri beslemeyi PI ile birleştir; rampadaki hız sapmasını iki yalın yöntemle karşılaştır.',
      'Yan yatışı da ölçüp eğim 25°’yi geçince motorları durduran bir devrilme koruması ekle.',
    ],
  },

  'Renkli işaretler: dur, hızlan, korna çal': {
    aim: 'Çizgi izlerken yol kenarındaki renkli işaretleri TCS34725 ile okuyup her renge bir davranış bağlamak: kırmızıda dur, yeşilde hızlan, mavide korna çal.',
    theory: [
      'Renk kararı oranla verilir: en büyük kanal en küçüğün 1,5 katından azsa yüzey beyaz, gri ya da siyahtır ve “işaret yok” sayılır. Aksi halde en büyük kanal rengi söyler.',
      'sonIsaret zamanı aynı işaretin bir kez sayılmasını sağlar. Robot işaretin üstünden geçerken sensör onlarca kez aynı rengi okur; 1,5 saniye geçmeden yeni işaret kabul edilmez.',
      'Kırmızıda delay(2000) programı tümüyle durdurur: o sürede çizgi de okunmaz. Robot zaten durduğu için zararsızdır; yeşilde ise bitiş zamanı saklanır ve çizgi izleme sürer.',
      'tone(4, 880, 300) pin 4’ü saniyede 880 kez açıp kapatır ve bir kare dalga üretir: 300 ms’lik la sesi.',
    ],
    design: [
      HDR,
      ['Yeşil hız artışı', '+60 PWM, 1,5 s', `${hiz(130)} → ${hiz(190)}: fark gözle görülür ama viraj kaçmaz`],
      ['İşaret aralığı', '1,5 s', '14 cm’lik işaretten çıkmaya yetecek süre'],
      ['Korna', '880 Hz, 300 ms', 'Kısa ve net duyulan bir ton'],
    ],
    procedure: [
      'Robot dünyasında bir tur izle; seri monitördeki renk iletilerini pistteki işaretlerle eşleştir. Pencereyi kapat.',
      'COL1’in Önündeki renk’i beyaz iken M1 gerilimini ölç.',
      'Rengi yeşil yap ve ilk 1,5 saniyede M1’i oku. Rengi beyaza çevirince gerilimin ne kadar sonra eski değere indiğini gözle.',
      'Rengi mavi yap: BZ1’in akımını korna çalarken yaz.',
      'Rengi kırmızı yap: motorların durduğu süreyi ölç.',
      'Rengi kırmızıda bırak ve bekle. İletinin yaklaşık 3,5 saniyede bir neden yinelendiğini koddan açıkla.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (işaret yok)', V(130), '2,64 V'],
      ['M1 gerilimi (yeşil işaret)', V(130 + 60), '3,86 V'],
      ['Kırmızıda bekleme süresi', `${f(2, 1)} s`, '1,99 s'],
      ['Buzzer akımı (mavi işaret)', `${f((((5 * 200) / (200 + 25)) * 0.5 * 1000) / 200, 1)} mA`, '11,1 mA'],
    ],
    errors: [
      'Renk sensörü yerden 5 cm yukarıda → ortam ışığı karışır, renkli işaret gri okunur ve hiç tepki yok → sensörü yere yaklaştır.',
      'sonIsaret denetimi kaldırılmış → kırmızı işarette robot 2 saniye durur, kıpırdar kıpırdamaz yeniden durur ve işaretten çıkamaz → son işaret zamanını denetle.',
      'Buzzer artı ucu D4 yerine 5V’a bağlı → sürekli öter → artı ucu D4’e, eksi ucu GND’ye.',
    ],
    questions: [
      'Kırmızı örnekte (210, 40, 45) en büyük kanalın en küçüğe oranı kaçtır?',
      'Yeşil hızlanma sırasında robot 1,5 saniyede kaç cm fazla yol alır?',
      'Kırmızı dalda sonIsaret neden bekleme bittikten sonra bir kez daha yazılıyor?',
      'delay(2000) yerine millis kullanmanın yararı ne olurdu?',
    ],
    answers: [
      '210/40 = 5,25; eşik 1,5 olduğu için kesin renkli sayılır.',
      `(${f(speedAt(190), 1)} − ${f(speedAt(130), 1)}) · 1,5 = ${f((speedAt(190) - speedAt(130)) * 1.5, 0)} cm.`,
      'Bekleme 2 saniye sürdüğü için 1,5 saniyelik koruma çoktan dolmuş olurdu. Zamanı yeniden yazmak, robota işaretten çıkacak süre verir.',
      'Program durmadan başka işler yapabilirdi: beklerken LED yakıp söndürmek, yeni komut almak ya da düğmeyle beklemeyi kesmek.',
    ],
    extend: [
      'Sarı işaret ekle: bir sonraki kavşakta sola dön.',
      'Her renk için sayaç tutup tur sonunda “2 kırmızı, 1 yeşil…” özeti yazdır.',
      'Kırmızıda beklerken buzzer ile saniyede bir kısa bip çal (delay kullanmadan).',
    ],
  },

  'Bluetooth araba + Sharp IR çarpışma freni': {
    aim: 'Telefonla sürülen arabaya, sürücü ileri komutunu bırakmasa da 25 cm’den yakın engelde kendiliğinden duran bir çarpışma freni eklemek.',
    theory: [
      'Sharp GP2Y0A21 kızılötesi ışığın geri dönüş açısını ölçer. Çıkış gerilimi uzaklıkla ters ve eğri biçimde değişir: d ≈ 27,7 · V^(−1,2045) cm (10–80 cm arası).',
      `Yaklaştıkça gerilim yükselir: 80 cm’de ${f((27.728 / 80) ** (1 / 1.2045))} V, 40 cm’de ${f((27.728 / 40) ** (1 / 1.2045))} V, 25 cm’de ${f((27.728 / 25) ** (1 / 1.2045))} V.`,
      'Fren yalnız “F” komutunu keser. Geri ve dönüş serbest kalır; yoksa araba duvarın önünde kilitlenir ve kurtarılamazdı.',
      `Araba ${hiz(170)} ile giderken tekerler kesilince birkaç santimetre daha kayar. Eşik bu yüzden değme uzaklığından büyük seçilir.`,
    ],
    design: [
      HDR,
      ['FREN', '25 cm', 'Kayma payı (yaklaşık 6 cm) ve sensörün kör bölgesi (10 cm altı) çıkınca güvenli kalır'],
      ['hiz', '170', `Elle sürmeye uygun: ${hiz(170)}`],
      ['Alt gerilim sınırı', '0,3 V', 'Bunun altı 80 cm’den uzak demektir; formül güvenilmez, 150 cm sayılır'],
    ],
    procedure: [
      'Robot dünyasında ileri tuşunu basılı tutarak duvara sür; arabanın kaç cm kala durduğunu oku. Pencereyi kapat.',
      'IRD1’in VO ucu ile GND arasına Voltmetre bağla; Mesafe 80, 40 ve 24 cm iken gerilimi yaz.',
      'Mesafeyi 40 cm yap. BT1’in telefon kutusundan F gönder ve M1 gerilimini ölç.',
      'Mesafeyi 1’er cm azalt; motorun hangi değerde durduğunu ve seri monitördeki “Fren!” satırını kaydet.',
      'Engel 20 cm’deyken B ve L gönder: hareketin serbest olduğunu doğrula. F gönder: hemen kesilmeli.',
      'Mesafeyi 6 cm yap ve VO gerilimini 12 cm’dekiyle karşılaştır; sensörün çok yakında neden yanıltıcı olduğunu tartış.',
    ],
    expected: [
      EXP,
      ['VO gerilimi (40 cm)', `${f((27.728 / 40) ** (1 / 1.2045))} V`, '0,74 V'],
      ['M1 gerilimi (F komutu, 40 cm)', V(170), '3,46 V'],
      ['VO gerilimi (24 cm)', `${f((27.728 / 24) ** (1 / 1.2045))} V`, '1,13 V'],
      ['M1 gerilimi (F komutu, 24 cm)', V(0), '0,00 V'],
    ],
    errors: [
      'VO ile VCC uçları karışmış → okuma hep 5 V, yani birkaç cm çıkar ve araba hiç ilerlemez → uç sırası VO, GND, VCC’dir.',
      'Fren koşulunda komut sıfırlanmamış → araba durur ama engel çekilir çekilmez kendiliğinden fırlar → komut = ’S’ satırını geri koy.',
      'analogRead(2) ile D2 karıştırılmış → mesafe rastgele görünür → sensör A0’da, HC-05 D2/D3’te olmalı.',
    ],
    questions: [
      'VO gerilimi 0,92 V ise engel kaç cm uzaktadır?',
      'Mesafe ile gerilim neden doğru orantılı değildir ve bunun ölçüme etkisi nedir?',
      'Bluetooth bağlantısı frenleme anında koparsa araba güvende midir?',
      '80 cm’deki 1 cm’lik değişim mi, 20 cm’deki mi daha doğru ölçülür?',
    ],
    answers: [
      `27,728 · 0,92^(−1,2045) = ${f(27.728 * 0.92 ** -1.2045, 0)} cm.`,
      'Sensör ışığın açısını ölçer; açı uzaklık arttıkça gittikçe az değişir. Uzakta aynı gerilim farkı çok daha fazla santimetreye karşılık gelir.',
      'Evet. Karar arabanın kendi kartında verilir; telefona yalnız “Engel var, durdum” iletisi gider.',
      '20 cm’deki: orada 1 cm’lik değişim gerilimi yaklaşık 50 mV oynatır, 80 cm’de ise yalnız birkaç mV; bu, Uno’nun bir ADC basamağı (4,9 mV) düzeyindedir.',
    ],
    extend: [
      'Eşiği hıza bağla: hiz 255 iken 40 cm, 90 iken 15 cm. Durduktan sonra kalan uzaklığı karşılaştır.',
      'Arkaya bir HC-SR04 koyup geri giderken de fren yaptır.',
      'Engel 25–50 cm arasındayken hızı yarıya indir: ani duruş yerine yumuşak yavaşlama.',
    ],
  },

  'LiPo 4S gerilim izleme ve düşük pil alarmı': {
    aim: 'Dört hücreli LiPo’nun gerilimini dirençli bölücüyle Arduino’nun ölçebileceği aralığa indirip hücre başına 3,5 V’un altında ışıklı ve sesli alarm vermek.',
    safety: [
      'LiPo yüksek akım verebilir: + ve − uçları birbirine değerse tel erir, pil alev alabilir. Bağlantıyı bölücü hazırken yap, pili en son tak.',
      'Hücreyi 3,3 V’un altına boşaltma, 4,2 V’un üstüne doldurma; şişmiş pili kullanma ve şarj ederken yanından ayrılma.',
    ],
    theory: [
      '4S, dört hücrenin seri bağlı olduğunu söyler: tam dolu 4 · 4,2 = 16,8 V. Arduino girişi en çok 5 V kaldırır, bu yüzden gerilim önce bölünür.',
      'R₁ = 30 kΩ ve R₂ = 10 kΩ ile A0’a pilin dörtte biri gelir: 10/(30 + 10) = 1/4. Tam dolu pilde 4,2 V; 5 V’a kadar pay kalır.',
      'Bölücü pilden sürekli 16/40 kΩ = 0,4 mA çeker. 1300 mAh’lik pili bununla boşaltmak aylar alır, ama pil aylarca bağlı bırakılmamalıdır.',
      'Gürültüye karşı 8 ölçüm ortalanır. Bir ADC basamağı pil tarafında 4,9 mV · 4 = 20 mV’tur; hücre başına 5 mV eder.',
      'LED akımı pin iç direncini de sayarak (5 − 1,9)/(220 + 25) ile bulunur; 25 Ω, Uno çıkış pininin yaklaşık iç direncidir.',
    ],
    design: [
      HDR,
      ['R₁ / R₂', '30 kΩ / 10 kΩ', '16,8 V → 4,2 V; toplam 40 kΩ akımı küçük tutar, ADC için yeterince düşük empedans verir'],
      ['ESIK', '3,5 V/hücre', 'Kalıcı zarar sınırının (3,3 V) üstünde: inişe zaman kalır'],
      ['LED dirençleri', '220 Ω', 'Yaklaşık 12 mA: açık havada görünür, pini zorlamaz'],
    ],
    procedure: [
      'BAT1’i 16,0 V’ta bırakıp simülasyonu başlat; A0 ile GND arasına Voltmetre bağla ve gerilimi yaz.',
      'R1’e tıkla ve bölücüden geçen akımı oku.',
      'BAT1’in Şarj durumu’nu sırayla 16,8, 14,8, 14,0 ve 13,2 V yap; her birinde seri monitördeki pil ve hücre gerilimini tabloya geçir.',
      'Yeşil LED’in hangi basamakta söndüğünü, kırmızı LED ve buzzer’ın ne zaman başladığını yaz.',
      '14,0 V’ta hücre 3,50 V yazarken neden alarm verdiğini, sayıyı kodda 3 ondalıkla yazdırarak bul.',
      'R2’yi 12 kΩ yap; hesaplamadan önce 16,8 V’ta A0’a kaç volt geleceğini öngör ve ölç.',
    ],
    expected: [
      EXP,
      ['A0 gerilimi (pil 16,0 V)', `${f((16 * 10) / 40)} V`, '4,00 V'],
      ['Bölücü akımı (pil 16,0 V)', `${f(16 / 40)} mA`, '0,40 mA'],
      ['Yazılan hücre gerilimi (pil 14,8 V)', `${f(14.8 / 4)} V`, '3,70 V'],
      ['Kırmızı LED akımı (pil 13,2 V)', led(VF.red), '12,7 mA'],
      ['Alarm (pil 14,0 V)', 'tam sınırda', 'kırmızı LED yanar, DUSUK yazar'],
    ],
    errors: [
      'R₁ ile R₂ yer değiştirmiş → A0’a pilin dörtte üçü, 12 V gelir ve girişi yakar → büyük direnç pil tarafında, küçük olan GND tarafında olmalı.',
      'Pilin eksisi Arduino GND’sine bağlı değil → okuma rastgele gezinir → ortak GND’yi bağla.',
      'BOLUCU 3,0 yazılmış → ekrandaki gerilim gerçeğin dörtte üçü çıkar ve alarm sürekli çalar → (30 + 10)/10 = 4 kullan.',
    ],
    questions: [
      'A0’da 3,60 V ölçülürse pil gerilimi ve hücre gerilimi nedir?',
      '14,0 V’ta ekranda 3,50 V yazdığı halde alarm neden çalar?',
      'Aynı devre 6S (25,2 V) pile bağlansa ne olur?',
      'Dirençleri 300 Ω ve 100 Ω seçmek neden kötü bir fikirdir?',
    ],
    answers: [
      '3,60 · 4 = 14,4 V; hücre başına 3,60 V.',
      'Ölçülen değer 3,50’nin birkaç milivolt altındadır (yaklaşık 3,497 V): ADC kesirli kısmı atar, analog giriş de bölücüyü çok az yükler. Ekran iki ondalığa yuvarlayıp 3,50 gösterir.',
      'A0’a 25,2/4 = 6,3 V gelir; giriş sınırı 5 V aşılır ve pin zarar görebilir. R₁ en az 45 kΩ yapılmalıdır.',
      '16 V’ta 40 mA akar ve 0,64 W ısı çıkar: çeyrek vatlık dirençler yanar, pil boşa boşalır.',
    ],
    extend: [
      'Alarmı iki kademeli yap: 3,7 V altında sarı LED ve seyrek bip, 3,5 V altında kırmızı LED ve sık bip.',
      'Alarm eşiğinde histerezis kullan: 3,5 V altında başlasın, 3,6 V üstünde sussun.',
      'Pil gerilimini 16×2 LCD’de çubuk göstergeyle çiz.',
    ],
  },

  'Otomatik itki taraması: akım, güç ve g/W': {
    aim: 'Gazı %0’dan %60’a kendiliğinden artırıp her basamakta itkiyi, pil akımını ve gücü ölçen bir test standı kurmak; gram/watt verimini çıkarmak.',
    safety: [
      'Program motoru kendiliğinden hızlandırır: başlatmadan önce pervanenin önünü ve yanını boşalt, standı sabitle.',
      'LiPo’yu en son tak, tarama bitince ilk iş pili çıkar.',
    ],
    theory: [
      'ACS712-30, telin çevresindeki manyetik alandan akımı ölçer. Akım yokken çıkış beslemenin yarısı (2,5 V), her amper için 66 mV fazladır. Ölçüm telden yalıtılmıştır.',
      'Kod akım sıfırken çıkışı ölçüp sifir değişkenine yazar. Böylece sensörün ya da 5 V beslemenin küçük kaymaları ölçümü bozmaz.',
      'Verim = itki / güç (g/W). Küçük gazda büyüktür: güç devrin küpüyle, itki yalnız karesiyle artar.',
      `Kod gücü sabit 15,2 V ile hesaplar. %50 gazda gerçek pil gerilimi ${f(itki(1500).vb, 1)} V’tur; bu yüzden yazılan güç gerçeğinden yaklaşık %4 düşük, verim o kadar yüksek çıkar.`,
      'Akım sıfıra yakınken ADC basamağı (4,9 mV = 74 mA) hatayı büyütür; %10 gazdaki verim değeri bu yüzden güvenilmezdir.',
    ],
    design: [
      HDR,
      ['Akım sensörü', 'ACS712-30A', '%60 gazda 14 A akar; 5 A ve 20 A’lik modellerde pay kalmaz ya da az kalır'],
      ['Basamak süresi', '1,5 s', 'Motor yaklaşık yarım saniyede yerleşir, gerisi ölçüm payı'],
      ['En yüksek gaz', '%60', 'Sürekli akım ESC’nin 30 A sınırının altında kalsın'],
    ],
    procedure: [
      'Simülasyonu başlat ve seri monitörde tarama bitene kadar bekle (yaklaşık 12 saniye). Yedi satırı tabloya geçir.',
      'Başlangıçta ACS712’nin OUT ucu ile GND arasına Voltmetre bağla; motor dururken gerilimi yaz.',
      '%50 basamağında aynı gerilimi yeniden oku ve (V − 2,5)/0,066 ile akıma çevir.',
      'Aynı anda BAT1’in gerilimini ve gücünü Özellikler’den oku; seri monitördeki guc_W ile farkını yüzde olarak hesapla.',
      'Gaz–itki ve gaz–g/W grafiklerini çiz; 150 g’lık askı itkisinin hangi gazda olduğunu bul.',
      'M1’in pervanesini 6×3×3 yap ve taramayı yinele: aynı itki için hangi pervane daha az akım çekiyor?',
    ],
    expected: [
      EXP,
      ['ACS712 çıkışı (0 A)', `${f(5 / 2)} V`, '2,50 V'],
      ['ACS712 çıkışı (gaz %50)', `${f(2.5 + 0.066 * itki(1500).I)} V`, '3,07 V'],
      ['Yazılan akım (gaz %50)', `${f(itki(1500).I, 1)} A`, '8,6 A'],
      ['Yazılan itki (gaz %50)', `${f(itki(1500).T, 0)} g`, '517 g'],
      ['Yazılan verim (gaz %50)', `${f(itki(1500).T / (itki(1500).I * 15.2), 1)} g/W`, '4,0 g/W'],
    ],
    errors: [
      'ACS712’nin IP+ ve IP− uçları ters → akım eksi okunur, güç ve verim sıfır yazılır → uçları değiştir ya da işareti kodda çevir.',
      'Kodda 0,066 yerine 0,185 (5 A’lik model) kullanılmış → akım gerçeğin yaklaşık üçte biri çıkar, verim üç kat iyi görünür → sensörün modeline uygun duyarlılığı yaz.',
      'sifir ölçümü motor dönerken yapılmış → bütün akımlar eksik çıkar → sıfırlamayı silahlanma beklemesinde, gaz 1000 µs iken yap.',
    ],
    questions: [
      'ACS712 çıkışı 2,83 V ise akım kaç amperdir?',
      'Neden %20 ile %50 gazın verimi bu kadar farklıdır?',
      'Kod pil gerilimini sabit 15,2 V alıyor. Tam doğru güç için ne yapılmalı?',
      'Dört motorlu bir drone %50 gazda toplam kaç gram itki üretir ve pilden kaç amper çeker?',
    ],
    answers: [
      '(2,83 − 2,50)/0,066 = 5,0 A.',
      'Gaz artınca devir artar; güç devrin küpü, itki karesi ile büyür. Aynı watt gittikçe daha az gram üretir.',
      'Pil gerilimi de bir bölücüyle (30 kΩ / 10 kΩ) analog girişten ölçülüp her basamakta akımla çarpılmalıdır.',
      `4 · ${f(itki(1500).T, 0)} ≈ ${f(4 * itki(1500).T, 0)} g; tek motorda pil gerilimi düşümü değişmese 4 · ${f(itki(1500).I, 1)} = ${f(4 * itki(1500).I, 0)} A. Gerçekte dört motor pili daha çok çökertir, ikisi de biraz azalır.`,
    ],
    extend: [
      'Pil gerilimini A2’den ölçüp gücü gerçek değerle hesapla; verim sütunundaki farkı göster.',
      'Taramayı aşağı doğru da yap (%60 → %0) ve iki yöndeki itkiyi karşılaştır.',
      'Sonuçları virgülle ayrılmış biçimde yazdırıp tabloya aktar.',
    ],
  },

  'Arm anahtarı ve gaz güvenliği': {
    aim: 'Motorun yalnız bilerek ve gaz sıfırken çalıştırılabildiği bir güvenlik mantığı kurmak; anahtar kapanınca motorun ne kadar çabuk durduğunu ölçmek.',
    safety: [
      'Güvenlik kodunu bile önce pervanesiz dene: yazılım hatası tam gaz demektir.',
      'Pil takılıyken pervaneye el uzatma; işe başlamadan önce anahtarı kapat ve pili çıkar.',
    ],
    theory: [
      'Arm (silahlandırma), “motor artık dönebilir” iznidir. Anahtar açıldığı anda gaz %5’in altında değilse kod izni vermez: pot yüksekte unutulmuşsa pervane birden fırlamaz.',
      'Karar anahtarın durumuna değil değişme anına bağlıdır (kenar). Gaz sonradan indirilse bile motor kendiliğinden çalışmaz; anahtarı kapatıp yeniden açmak gerekir.',
      'Disarm (kapatma) koşulsuzdur: anahtar kapanınca gaz nerede olursa olsun darbe 1000 µs olur ve motor durur.',
      'Pin INPUT_PULLUP ile HIGH bekler; anahtar ARM konumunda pini GND’ye bağlayıp LOW yapar. Kablo koparsa pin HIGH kalır, yani arıza “kapalı” tarafa düşer.',
    ],
    design: [
      HDR,
      ['Gaz eşiği', '%5', 'Potun en altında küçük kaymalara izin verir, motoru döndürmez'],
      ['Bekleme', '20 ms', 'Servo darbesi zaten 20 ms’de bir; anahtar sıçramasını da eler'],
      ['LED direnci', '220 Ω', 'D13’te yaklaşık 13 mA: silahlı olduğu uzaktan görülür'],
    ],
    procedure: [
      'Gaz potu %50’deyken ARM anahtarını B konumuna al. Seri monitördeki “Reddedildi” iletisini ve motorun durduğunu yaz.',
      'Anahtar açıkken potu %0’a indir: motor çalışıyor mu? LED yanıyor mu?',
      'Anahtarı kapatıp yeniden aç. LED’in akımını ölç ve “SILAHLI” iletisini gör.',
      'Potu %40 yap, 1 saniye bekle ve BAT1’in akımını yaz.',
      'Anahtarı kapat; D9’daki darbe genişliğini Mantık analizöründe, pil akımını Özellikler’de izle. Motor ne kadar sürede durdu?',
      'Kodda gaz < 5 koşulunu gaz < 100 yap ve ilk adımı yinele. Güvenlik neden bozuldu?',
    ],
    expected: [
      EXP,
      ['Silahlı LED akımı', led(VF.red), '12,7 mA'],
      ['Pil akımı (silahlı, gaz %40)', `${f(itki(1000 + 10 * map(409, 0, 1023, 0, 100)).I, 1)} A`, '4,4 A'],
      ['Darbe genişliği (disarm sonrası)', `${f(1000, 0)} µs`, '1000 µs'],
      ['Pil akımı (disarmdan 0,5 s sonra)', 'yalnız ESC’nin bekleme akımı', '3,2 mA'],
      ['Pot %50 iken anahtar açılınca', 'motor çalışmaz', '“Reddedildi” yazar, motor durur'],
    ],
    errors: [
      'oncekiAnahtar güncellenmemiş → izin her döngüde yeniden sorgulanır, gaz sıfıra inince motor kendiliğinden silahlanır → döngü sonunda güncelle.',
      'Anahtar GND yerine 5 V’a bağlanmış → pin hep HIGH okunur, motor hiç silahlanmaz → COM’u GND’ye, B’yi D4’e bağla.',
      'Disarm dalı gaz koşuluna bağlanmış → anahtar kapatılınca motor dönmeye devam eder → kapatma hiçbir koşula bağlı olmasın.',
    ],
    questions: [
      'Anahtar açıkken gaz %50’den %0’a indirilirse motor silahlanır mı? Neden böyle tasarlanmış?',
      'Anahtarın kablosu uçuşta koparsa ne olur? Bu iyi mi, kötü mü?',
      'Motor durdurulduktan hemen sonra pervane neden biraz daha döner?',
      'Aynı mantık bir marangoz makinesinde nasıl kullanılır?',
    ],
    answers: [
      'Hayır; karar yalnız anahtarın açıldığı anda verilir. Yoksa potu yere indirirken motor beklenmedik biçimde hazır hale gelirdi.',
      'Pin HIGH’a çekilir, kod disarm der ve motor durur. Tezgâhta güvenlidir; havada ise drone düşer, bu yüzden uçuş kumandalarında bağlantı kaybı ayrıca ele alınır.',
      'Gövdesinin ve pervanenin dönme enerjisi vardır. Bu enerji hava direnci ve sürtünmeyle bitene kadar dönüş sürer.',
      'Elektrik kesilip geldiğinde makine kendiliğinden çalışmaz: önce durdurma konumuna alınıp sonra yeniden başlatılması istenir.',
    ],
    extend: [
      '10 saniye boyunca gaz %0’da kalırsa kendiliğinden disarm eden bir zaman aşımı ekle.',
      'Silahlanınca buzzer ile üç bip, disarmda tek uzun bip çal.',
      'Anahtar yerine “gaz en alt + düğme 1 saniye basılı” kuralıyla silahlandır.',
    ],
  },

  'İki eksenli kamera gimbali (MPU6050 + 2 servo)': {
    aim: 'Gövdenin yatış ve yunuslama açılarını MPU6050 ile ölçüp iki servoyu ters yönde çevirerek kamerayı ufka paralel tutmak; yumuşatma süzgecinin gecikmesini ölçmek.',
    theory: [
      'Gimbal, taşıyıcı yatarken kamerayı düz tutan düzendir. Gövde sağa 20° yatarsa yatış servosu 90 − 20 = 70°’ye gider: iki dönme birbirini götürür.',
      'Yatış X ekseninden, yunuslama Y ekseninden okunur; servolar D9 ve D10’dadır. Açılar 0–180° arasında sınırlıdır.',
      'Alçak geçiren süzgeç: her döngüde servo, hedefle arasındaki farkın %30’unu kapatır (ALFA = 0,3). Küçük titreşimler süzülür, büyük hareketler biraz gecikir.',
      'Fark n döngü sonra 0,7ⁿ katına iner. %10’a inmesi için n = ln 0,1 / ln 0,7 = 6,5, yani 7 döngü gerekir: yaklaşık 0,14 saniye.',
    ],
    design: [
      HDR,
      ['ALFA', '0,3', 'Zaman sabiti yaklaşık 56 ms: titreşimi keser, elle hareketi izler'],
      ['Döngü', '20 ms', 'Servo sinyal periyodu kadar'],
      ['Orta konum', '90°', 'İki yana da 90° düzeltme payı bırakır'],
    ],
    procedure: [
      'Simülasyonu başlat; IMU1’in X ve Y eğimi 0° iken seri monitörde iki servonun da 90 yazdığını gör.',
      'X eğimi’ni 40° yap. Seri monitörde yatış servosunun 90’dan 50’ye inerken geçtiği değerleri satır satır yaz.',
      'Farkın %90’ı kapanıncaya (54’e ininceye) kadar geçen satırları say; 0,7ⁿ formülüyle karşılaştır.',
      'Y eğimi’ni −15° yap ve yunuslama servosunun son açısını kaydet.',
      'ALFA’yı 1 yap: gecikme kalkar. ALFA’yı 0,05 yap: kaç satırda yerleştiğini say.',
      'X eğimi’ni 90°’ye kadar götür; servonun 0° sınırına hangi eğimde ulaştığını yaz.',
    ],
    expected: [
      EXP,
      ['Süzgecin %90’a varması', `${f(Math.ceil(Math.log(0.1) / Math.log(0.7)), 0)} satır`, '7 satır'],
      ['Yatış servosu (X eğimi 40°)', `${f(90 - 40, 0)}°`, '50°'],
      ['Yunuslama servosu (Y eğimi −15°)', `${f(90 + 15, 0)}°`, '105°'],
      ['Eğim yokken', 'iki servo 90°', 'iki servo 90°'],
    ],
    errors: [
      'İşaret ters (90 + açı) → gövde sağa yatınca kamera daha da sağa yatar, sarsıntı iki katına çıkar → 90 − açı yaz.',
      'X ile Y servoları karışmış (D9 ↔ D10) → yatışta kamera yukarı bakar → sinyal kablolarını değiştir.',
      'ALFA 0,02 gibi küçük → görüntü yumuşak ama kamera hareketi saniyeler sonra izler → ALFA’yı 0,2–0,4 arasında tut.',
    ],
    questions: [
      'ALFA = 0,3 için 5 döngü sonra hedefe olan farkın yüzde kaçı kalır?',
      'Zaman sabiti nasıl hesaplanır?',
      'Gövde 100° yatarsa bu gimbal kamerayı düz tutabilir mi?',
      'İvmeölçer hızlı sarsıntıda neden yanlış açı verir ve jiroskop buna nasıl yardım eder?',
    ],
    answers: [
      `0,7⁵ = ${f(0.7 ** 5, 3)}: yaklaşık %${f(0.7 ** 5 * 100, 0)}’si.`,
      `τ = −T / ln(1 − ALFA) = 20 / ${f(-Math.log(0.7), 3)} = ${f(-20 / Math.log(0.7), 0)} ms.`,
      'Hayır; servo 90 − 100 = −10° ister, bu 0’da sınırlanır ve kamera 10° eğik kalır.',
      'İvmeölçer yerçekimiyle birlikte sarsıntının ivmesini de ölçer. Jiroskop kısa sürede dönmeyi doğru izler; kütüphane ikisini karıştırarak hem titremez hem kaymaz bir açı üretir.',
    ],
    extend: [
      'Kameranın hedef açısını bir potla değiştir: ufka göre 20° aşağı bakarak sabit kalsın.',
      'Hedefin değişim hızı büyükse ALFA’yı artıran uyarlanır bir süzgeç yaz; titreşim ve gecikmeyi karşılaştır.',
      'Eğim ±45°’yi geçince yakacağın bir uyarı LED’i ekle: servo sınıra dayanmadan pilot haber alsın.',
    ],
  },

  'Barometrik altimetre ve variometre (BME280)': {
    aim: 'BME280 ile ölçülen hava basıncından kalkış noktasına göre yüksekliği ve tırmanma hızını bulmak; süzgecin gecikmesini ve duyarlılık sınırını görmek.',
    theory: [
      'Yükseldikçe üstümüzdeki hava azalır ve basınç düşer. h = 44330 · (1 − (p/p₀)^0,1903) bağıntısı bu düşüşü metreye çevirir; p₀ kalkıştaki basınçtır.',
      'Deniz seviyesine yakın 1 hPa yaklaşık 8,3 m eder. Barometre bu yüzden küçük hava değişimlerini de yükseklik sanabilir.',
      'Yükseklik h = 0,8 · eski + 0,2 · yeni ile süzülür. Basamak değişimden n satır sonra değerin 1 − 0,8ⁿ kadarı görünür: 5 satırda (1 saniye) %67.',
      'Variometre dikey hızı gösterir: süzgeçli yüksekliğin 0,2 saniyelik farkı. Tırmanışta hız arttıkça incelen kısa bip, hızlı alçalışta kalın bip duyulur. Basıncı elle birden değiştirdiğinde gerçekte olmayacak kadar büyük bir hız (50 m/s dolayında) görmen doğaldır.',
    ],
    design: [
      HDR,
      ['Besleme', '3,3 V', 'BME280 çipi 3,6 V’tan fazlasına dayanmaz'],
      ['Yükseklik süzgeci', '0,8 / 0,2', 'Ölçüm gürültüsünü bastırır; yaklaşık 1 saniyelik gecikme getirir'],
      ['Tırmanma eşiği', '0,5 m/s', 'Yerde dururken oluşan küçük dalgalanma bip çaldırmasın'],
    ],
    procedure: [
      'Simülasyonu başlat; seri monitörde kalkış basıncını ve yaklaşık 0 m’lik ilk satırları oku.',
      'BME1’in Basınç değerini 1013’ten 1012 hPa’ya indir, 5 saniye bekle ve yüksekliği yaz: 1 hPa kaç metre?',
      'Basıncı 1001 hPa yap. İlk beş satırdaki yüksekliği kaydet ve süzgeç formülüyle karşılaştır.',
      '6 saniye daha bekleyip yerleşen yüksekliği yaz.',
      'Basıncı yeniden 1013 hPa yap: dikey hız eksi olur ve kalın bip duyulur. En büyük alçalma hızını oku.',
      'Süzgeci 0,8/0,2 yerine 0,5/0,5 yap ve yerleşmenin kaç satır sürdüğünü karşılaştır. Gürültülü gerçek bir sensörde bunun bedeli ne olurdu?',
    ],
    expected: [
      EXP,
      ['Süzgeçli irtifa (5. satır, 1001 hPa)', `${f(44330 * (1 - (1001 / 1013) ** 0.1903) * (1 - 0.8 ** 5), 1)} m`, '67,6 m'],
      ['Yerleşmiş irtifa (1001 hPa)', `${f(44330 * (1 - (1001 / 1013) ** 0.1903), 1)} m`, '100,5 m'],
      ['Yerleşmiş irtifa (1012 hPa)', `${f(44330 * (1 - (1012 / 1013) ** 0.1903), 1)} m`, '8,4 m'],
      ['Tırmanırken buzzer', 'kısa ve ince bip', 'kısa ve ince bip'],
    ],
    errors: [
      'Modül 5 V’a bağlanmış → gerçek kartta sensör zarar görür, simülatörde uyarı çıkar → VCC’yi 3V3’e bağla.',
      'begin adresi 0x77 yazılmış → “BME280 yok!” yazıp program durur → bu kartta SDO boştayken adres 0x76’dır.',
      'p₀ sabit 1013,25 alınmış → dağdaki bir okulda yerde dururken bile yüzlerce metre yazar → kalkışta ölçüp p₀ yap.',
    ],
    questions: [
      'Basınç 1013’ten 989 hPa’ya düşerse yükseklik yaklaşık kaç metredir?',
      'Süzgeç bir basamağın %90’ına kaç satırda ulaşır?',
      'Uçuş sırasında hava basıncı 1 hPa düşerse altimetre ne gösterir?',
      'Variometre neden yükseklik yerine hız gösterir, pilotun ne işine yarar?',
    ],
    answers: [
      `44330 · (1 − (989/1013)^0,1903) = ${f(44330 * (1 - (989 / 1013) ** 0.1903), 0)} m.`,
      `n = ln 0,1 / ln 0,8 = ${f(Math.log(0.1) / Math.log(0.8), 1)}, yani ${f(Math.ceil(Math.log(0.1) / Math.log(0.8)), 0)} satır (yaklaşık ${f(Math.ceil(Math.log(0.1) / Math.log(0.8)) * 0.2, 1)} s).`,
      'Yerinde duran drone’u 8 m yükselmiş gibi gösterir. Uzun uçuşlarda GPS ya da lidar ile düzeltme gerekir.',
      'Yükselen hava akımına girince hız birden artı olur; planör pilotu bunu ses değişiminden anlar ve orada dönerek yükselir.',
    ],
    extend: [
      'En yüksek irtifayı saklayıp 10 saniyede bir yazdır.',
      '10 metrenin üstünde LED yakan bir “yükseklik sınırı” uyarısı ekle.',
      'BME280’in sıcaklık değerini de yazdırıp 100 m tırmanışta gerçekte kaç derece düşmesi beklendiğini araştır.',
    ],
  },

  'Motor karakteristiği: PWM basamaklarında enkoderle hız': {
    aim: 'TT motorlu robotun PWM–hız eğrisini enkoderle ölçmek; kalkış eşiğini, eğrinin neden doğru olmadığını ve en yüksek hızı motor denklemleriyle açıklamak.',
    theory: [
      `Motor dönerken kendi ürettiği gerilim (geri EMF) hızla artar ve akımı keser. Sabit hızda gerilim dengesi: 7,4 = v/r · Ke + I · R · 255/PWM. Sargı ve L298N anahtarlarının toplam direnci ${f(R_LOOP, 1)} Ω’dur.`,
      'Düz zeminde gereken akım I hıza çok az bağlıdır (sürtünme akımı). PWM küçüldükçe 255/PWM terimi hızla büyür; hız bu yüzden PWM ile doğru orantılı değil, üst uca doğru yatan bir eğridir.',
      'Durgun sürtünme hareketli sürtünmeden büyüktür. Motorun bu direnci yenmesi için yaklaşık 85 PWM gerekir; altında motor vızıldar, tekerlek dönmez.',
      'Ölçüm: 0,6 saniyelik hızlanma atılır, sonraki 1 saniyede sayılan kenarlar 0,518 cm ile çarpılır. Süre 1 saniye olduğu için sonuç doğrudan cm/s’dir.',
    ],
    design: [
      HDR,
      ['PWM basamakları', '40, 70, 100, 150, 200, 255', 'İkisi eşiğin altında, dördü üstünde'],
      ['Ölçüm süresi', '1 s', '26,9 cm/s’de 52 kenar: bir kenarlık hata %2'],
      ['Yön değiştirme', 'her basamakta', 'Robot alanın ortasında kalır, duvara çarpmaz'],
    ],
    procedure: [
      'Robot dünyasında 13 saniye bekle; “Tarama bitti” yazınca altı basamağı tabloya geçir.',
      'PWM’i yatay, hızı dikey eksene koyup eğriyi çiz; doğru olmadığı yeri işaretle.',
      'Telemetri’yi açıp taramayı ↺ Baştan yinele: 40 ve 70 basamaklarında akım akıyor mu, robot kıpırdıyor mu?',
      'PWM dizisini {75, 80, 85, 90, 95, 100} yap ve kalkış eşiğini 5 PWM hassasiyetle bul.',
      'Pencereyi kapat. Üçüncü basamakta (kod 4 saniyeyi geçince) M1 gerilimini ölç; bu, tekerleri kilitli motorun gördüğü ortalama gerilimdir.',
      'Pili 6 V’a indir ve taramayı yinele; en yüksek hızın hangi oranda düştüğünü hesapla.',
    ],
    expected: [
      EXP,
      ['M1 gerilimi (tezgâhta, PWM 100)', V(100), '2,03 V'],
      ['Hız (PWM 100)', hiz(100), '26,9 cm/s'],
      ['Hız (PWM 150)', hiz(150), '51,3 cm/s'],
      ['Hız (PWM 255)', hiz(255), '72,0 cm/s'],
      ['PWM 40 ve 70', 'eşiğin altında: dönmez', 'robot kıpırdamaz'],
    ],
    errors: [
      'Hızlanma süresi ölçüme katılmış (delay(600) silinmiş) → bütün hızlar düşük çıkar, özellikle yüksek PWM’de → önce hızın oturmasını bekle.',
      'Enkoder RISING ile sayılıp ADIM değiştirilmemiş → hız yarı okunur → kenar sayısını turda 20 al ya da CHANGE kullan.',
      'Kesmeleri kapatmadan uzun (32 bit) sayaç okunmuş → arada bir saçma büyük hız görülür → noInterrupts ile kopyala.',
    ],
    questions: [
      `PWM 200’de hız kaç cm/s beklenir? Formülle hesapla ve ölçümle karşılaştır.`,
      'PWM 127 (%50) neden en yüksek hızın yarısını değil, daha fazlasını verir?',
      'Eşik altındaki PWM’de motorun akımı neden sıfır değildir ve bunun zararı nedir?',
      'Robot halı üzerinde çalışsa eğri nasıl kayar?',
    ],
    answers: [
      `Formül ${f(speedAt(200), 1)} cm/s verir; ölçüm 63,7 cm/s’dir.`,
      `L298N kapalıyken motor serbest döner, geri EMF hızı korur. %50’de hız ${f(speedAt(127), 0)} cm/s, yani tam hızın %${f((speedAt(127) / speedAt(255)) * 100, 0)}’ı olur; yalnız sürtünme akımının gerilim payı büyür.`,
      'Gerilim vardır ama geri EMF yoktur; akımı yalnız direnç sınırlar. Elektriğin tümü ısıya döner, motor dönmeden ısınır.',
      'Yuvarlanma direnci arttığı için gereken akım büyür: eşik sağa kayar, her PWM’deki hız düşer.',
    ],
    extend: [
      'Sol ve sağ enkoderi ayrı ayrı yazdırıp iki motorun eğrisini karşılaştır; düz gidiş için gereken düzeltmeyi bul.',
      'Ölçülen eğrinin tersini (istenen hız → PWM) bir tablo olarak kodla ve 40 cm/s isteyip sonucu denetle.',
    ],
  },

  'Tek eksen PID tezgâhı: potlarla P–D ayarı': {
    aim: 'Bir drone’un yatış eksenini kodda modelleyip Kp ve Kd’yi potlarla ayarlamak; aşmayı sönüm oranından hesaplayıp ölçümle karşılaştırmak.',
    theory: [
      'Pervane farkı tork, tork da açısal ivme üretir: α = B · u. Havada dönmeye karşı koyan bir şey olmadığından gövde kendiliğinden durmaz; bu düzene çift integratör denir.',
      'P terimi (Kp · hata) gövdeyi hedefe çeken bir yay gibidir. D terimi (Kd · açısal hız) amortisördür: yaklaşma hızına karşı fren yapar. Yalnız P olsaydı gövde sonsuza dek salınırdı.',
      `Doğal frekans ω = √(B · Kp), sönüm oranı ζ = B · Kd/(2ω). Kp = 5, Kd = 0,38 için ω = ${f(PIDB.wn, 1)} rad/s ve ζ = ${f(PIDB.zeta)}.`,
      'Aşma, hedefin ne kadar geçildiğidir: 100 · e^(−πζ/√(1 − ζ²)) yüzde. ζ ≥ 1 ise aşma olmaz.',
      `Bu formül sürekli zaman içindir. Kod modeli 5 ms’lik adımlarla çözer ve önce hızı, sonra açıyı günceller; bu sıra biraz ek sönüm gibi davranır, aşma %${f(PIDB.os, 1)} yerine yaklaşık %${f(PIDB.osDiscrete, 1)} çıkar.`,
    ],
    design: [
      HDR,
      ['Kp aralığı', '0–10', 'Orta konumda ω ≈ 16 rad/s: yaklaşık 0,2 saniyede hedefe varır'],
      ['Kd aralığı', '0–1', `Kritik sönüm Kd = 2ω/B = ${f((2 * PIDB.wn) / PIDB.B)} potun ortasının biraz üstüne düşer`],
      ['Basamak', '−20° ↔ +20°, 3 s', 'Gerçek bir uçuş kumandası hareketi kadar; salınım 3 saniyede biter'],
    ],
    procedure: [
      'Simülasyonu başlat, seri çiziciyi aç: hedef ile aci eğrilerini üst üste gör.',
      'Kp potunun orta ucu (A0) ile GND arasına Voltmetre bağla; gerilimi Kp değerine çevir.',
      'Kd potu %38’deyken iki basamak bekleyip “asim” değerini yaz.',
      'Kd’yi %10’a indir: servo hedefi geçip birkaç kez salınır. Aşmayı kaydet.',
      'Kd’yi %70’e çıkar: aşma kalkar ama hedefe varış yavaşlar. Varış süresini çiziciden oku.',
      'Kd’yi %38’e döndürüp Kp’yi %100 yap; aşmanın neden büyüdüğünü ζ formülüyle açıkla.',
    ],
    expected: [
      EXP,
      ['Kp potunun orta ucu (%50)', `${f(5 * 0.5)} V`, '2,50 V'],
      ['Aşma (Kd potu %38)', `%${f(PIDB.os, 1)}`, '%8,5'],
      ['Aşma (Kd potu %10)', `%${f(100 * Math.exp((-Math.PI * 0.158) / Math.sqrt(1 - 0.158 ** 2)), 1)}`, '%60,4'],
      ['Aşma (Kd potu %70)', '%0 (ζ > 1)', '%0,0'],
    ],
    errors: [
      'D teriminin işareti artı yazılmış → salınım her seferinde büyür, servo iki uca vurur → frenleme için Kd · hız çıkarılmalı.',
      'Kd potunun bir ucu boşta → Kd hep 0 ya da en yüksek değerde kalır, pot çevrilince değişmez → uçları 5V ve GND’ye, orta ucu A1’e bağla.',
      'Kp büyütülürken Kd aynı bırakılmış → gövde titremeye başlar → ω büyüyünce aynı ζ için Kd de √Kp oranında artmalı.',
    ],
    questions: [
      'Kp = 10 ve Kd = 0,38 için ζ ve aşmayı hesapla.',
      'Kp = 5 iken aşmasız en hızlı yanıt için Kd kaç olmalı?',
      'Gerçek drone’larda neden bir de I terimi vardır?',
      'Kd çok büyütülürse gerçek bir drone’da hangi sorun çıkar?',
    ],
    answers: [
      `ω = √500 = ${f(Math.sqrt(500), 1)} rad/s, ζ = 19/(2 · ${f(Math.sqrt(500), 1)}) = ${f(19 / 2 / Math.sqrt(500))}; aşma yaklaşık %${f(100 * Math.exp((-Math.PI * (19 / 2 / Math.sqrt(500))) / Math.sqrt(1 - (19 / 2 / Math.sqrt(500)) ** 2)), 0)}. Benzetim ayrık adım yüzünden %22 verir.`,
      `ζ = 1 için Kd = 2ω/B = ${f((2 * PIDB.wn) / PIDB.B)}; pot yaklaşık %63.`,
      'Ağırlık merkezi kayıksa ya da bir motor zayıfsa sabit bir tork gerekir. P–D bunu ancak kalıcı bir hatayla üretir; I terimi hatayı sıfırlar.',
      'D terimi jiroskop gürültüsünü ve titreşimi büyütür: motorlar ısınır, gövdede ince bir titreme duyulur.',
    ],
    extend: [
      'Modele sabit bir bozucu tork ekle (u’ya her adımda 5 ekle) ve I terimi yazarak kalıcı hatayı sıfırla.',
      'Üçüncü bir potla hedef açıyı elle ver ve servonun elini nasıl izlediğini gözle.',
      'u değerini ±20 ile sınırla (motor doyması) ve aşmanın büyük basamakta nasıl arttığını ölç.',
    ],
  },

  'Görev durum makinesi: kalkış, ara noktalar, iniş': {
    aim: 'Bir drone görevini bekle, kalkış, seyir, iniş ve indi durumlarına ayıran bir durum makinesi yazmak; görev süresini mesafe ve hızdan hesaplayıp kronometreyle doğrulamak.',
    theory: [
      'Durum makinesi, programın her an tek bir durumda bulunduğu ve yalnız belirli koşullarla durum değiştirdiği yapıdır. Hangi durumda ne yapılacağı ve ne zaman çıkılacağı ayrı ayrı yazılır.',
      'Bir ayağın uzunluğu Pisagor ile bulunur: √(Δx² + Δy²). Dikdörtgen rota 12 + 16 + 12 + 16 = 56 m eder.',
      'Süre = yol/hız: seyir 56/4 = 14 s, kalkış ve iniş 5/1 = 5’er saniye; toplam 24 s.',
      'Görev saati 4 kat hızlı akar: kartın saatinde 24/4 = 6 saniye sürer. Seri monitördeki süre görev saatidir.',
      'LED’ler durumu gösterir: kırmızı bekle/indi, sarı kalkış/iniş, yeşil seyir. Servo ikinci noktada yük kancasını açar.',
    ],
    design: [
      HDR,
      ['Seyir hızı', '4 m/s', 'Küçük bir drone için rahat; durma mesafesi birkaç metre'],
      ['Dikey hız', '1 m/s', 'Kendi pervane rüzgârına girmeden güvenli iniş'],
      ['Zaman ölçeği', '4×', 'Bütün görev 7 saniyede izlenir'],
    ],
    procedure: [
      'Simülasyonu başlat ve seri monitördeki “Plan” satırını kaydet.',
      'Kırmızı LED beklerken akımını oku.',
      'Kronometreyle (sim saati) KALKIS ile INDI iletileri arasındaki süreyi ölç; 4 ile çarpıp görev süresiyle karşılaştır.',
      'Simülasyonu 0,25× hızda yinele; yeşil LED yanarken geçen dört ayağın sürelerini sırala.',
      'Servo kancasının hangi iletiyle açıldığını ve ne zaman kapandığını kodda bul.',
      'V’yi 8 yap: görev süresini önce hesapla, sonra seri monitörden oku. Yarıya indi mi?',
    ],
    expected: [
      EXP,
      ['Yazılan plan yolu', `${f(MIS.dist, 1)} m`, '56,0 m'],
      ['Kırmızı LED akımı (beklerken)', led(VF.red), '12,7 mA'],
      ['KALKIS ile INDI arasındaki gerçek süre', `${f(MIS.tTotal / 4)} s`, '6,05 s'],
      ['Yazılan görev süresi', `${f(MIS.tTotal, 1)} s`, '24,0 s'],
    ],
    errors: [
      'gec() çağrısında t0 yenilenmemiş → bütün durumlar bir anda geçilir, görev biter bitmez INDI yazar → her geçişte t0 = millis() yap.',
      'else if yerine ayrı if kullanılmış → aynı döngüde iki durum birden geçilebilir ve bir ara nokta atlanır → tek zincir ya da switch kullan.',
      'BIRAK = 2’nin dizideki üçüncü nokta (12, 16) olduğu unutulmuş → yük yanlış köşede bırakılır → dizilerin 0’dan başladığını hatırla.',
    ],
    questions: [
      'Hız 8 m/s olsaydı görev kaç saniye sürerdi? Neden yarıya inmez?',
      'Ölçülen süre neden 6,00 değil 6,05 saniyedir?',
      'Bu makineye “pil düşük” durumu hangi durumlardan geçiş alacak biçimde eklenmelidir?',
      'Durum makinesi yerine art arda delay kullanmanın sakıncası nedir?',
    ],
    answers: [
      '10 + 56/8 = 17 s. Kalkış ve iniş yatay hıza bağlı değildir; yalnız 14 saniyelik seyir 7 saniyeye iner.',
      'Program her 20 ms’de bir bakar; altı geçişin her birinde ortalama yarım döngü gecikilir ve bu gecikmeler toplanır.',
      'KALKIS ve SEYIR durumlarının ikisinden de INIS’e geçiş olmalıdır; INIS zaten iniyordur, BEKLE’de ise kalkışa izin verilmez.',
      'delay sırasında pil, düğme ya da sensör okunamaz. Durum makinesi her 20 ms’de bütün koşulları denetler.',
    ],
    extend: [
      'Bir düğmeyle görevi her an iptal edip INIS durumuna geçir.',
      'Her ara noktada 1 saniye bekleyen bir “FOTO” durumu ekle ve plan süresini güncelle.',
      'LiPo gerilim izleme projesindeki bölücüyü bağlayıp düşük pilde eve dönüş yaptır.',
    ],
  },

  'ToF ile hıza bağlı durma mesafesi uyarısı': {
    aim: 'Bir drone’un hızına göre durabileceği en kısa mesafeyi hesaplayıp VL53L0X’in ölçtüğü engel uzaklığıyla karşılaştırarak yeşil, sarı ve kırmızı uyarı vermek.',
    theory: [
      'Durma iki parçadan oluşur: tepki süresinde aynı hızla gidilen yol v · t ve frenlerken gidilen yol v²/(2a). Tepki 0,2 s, fren ivmesi 3 m/s² alınmıştır.',
      `Hız iki katına çıkınca tepki yolu iki, fren yolu dört katına çıkar. Toplam 1 m/s’de ${f(BRK.d(1))} m, 2 m/s’de ${f(BRK.d(2))} m gerekir.`,
      'VL53L0X kızılötesi lazer darbesinin gidiş-dönüş süresini ölçer (ToF, uçuş süresi). Işık 1 metrelik yolu saniyenin yaklaşık 150 milyonda birinde gidip gelir; bu kadar kısa süreyi özel bir çip ölçer, sonuç milimetre olarak gelir.',
      'Menzil dışında kütüphane 8190 döndürür; kod bunu 9,99 m sayıp “TAMAM” der. LED’lerin akımı pin iç direnciyle (5 − V_LED)/(220 + 25) bulunur.',
    ],
    design: [
      HDR,
      ['Tepki süresi', '0,2 s', 'Ölçüm (0,1 s’de bir) ve kumanda gecikmesi birlikte'],
      ['Fren ivmesi', '3 m/s²', 'Drone’un yaklaşık 17° geriye yatmasıyla elde edilir'],
      ['Sarı pay', '0,3 m', '2 m/s’de kırmızıdan 0,15 saniye önce uyarır'],
    ],
    procedure: [
      'Hız potu %50’deyken simülasyonu başlat; seri monitördeki v ve dDur değerlerini yaz.',
      'TOF1’in Hedef mesafesi’ni 1000, 500 ve 360 mm yap; üç LED’in hangisinin yandığını tabloya geçir.',
      'Sarı LED yanarken akımını oku.',
      'Hız potunu %100 yap: dDur ne kadar arttı? Kırmızının başladığı mesafeyi 10’ar mm ile ara.',
      'Hedefi kaldır: sensör ne yazıyor, hangi LED yanıyor? Bunun güvenli olup olmadığını tartış.',
      'FREN’i 1,5 yap (ıslak ya da rüzgârlı hava) ve 2 m/s’deki durma mesafesini yeniden ölç.',
    ],
    expected: [
      EXP,
      ['Durma mesafesi (hız potu %50)', `${f(BRK.d(BRK.v(50)))} m`, '0,37 m'],
      ['Durma mesafesi (hız potu %100)', `${f(BRK.d(BRK.v(100)))} m`, '1,07 m'],
      ['Sarı LED akımı (engel 500 mm, pot %50)', led(VF.yellow), '12,1 mA'],
      ['Uyarı (engel 360 mm, pot %50)', 'DUR (0,36 < 0,37)', 'kırmızı LED ve bip'],
    ],
    errors: [
      '2 · FREN yerine FREN yazılmış → fren yolu iki kat hesaplanır, uyarı çok erken gelir → v²/(2a).',
      'Milimetre metreye çevrilmemiş → mesafe hep binlerce görünür, hiç uyarı çıkmaz → 1000,0 ile böl.',
      'Menzil dışı değeri denetlenmemiş ve sensör hatası 0 döndürmüş → drone boş alanda sürekli DUR verir → 8190 ve zaman aşımını ayrı ele al.',
    ],
    questions: [
      '1,5 m/s’de durma mesafesi kaç metredir?',
      'Hız potu %0’da ve engel 100 mm’deyken neden “YAVASLA” yazar? Bu istenen bir davranış mı?',
      'VL53L0X’in menzili 2 m ise bu yöntem en çok hangi hıza kadar güvenlidir?',
      'Tepki süresini 0,1 s’ye indirmek mi, fren ivmesini 4 m/s² yapmak mı 2 m/s’de daha çok kazandırır?',
    ],
    answers: [
      `1,5 · 0,2 + 1,5²/6 = ${f(BRK.d(1.5))} m.`,
      'dDur = 0 olur ama sarı pay 0,3 m sabittir; 0,10 < 0,30. Duran drone için gereksiz bir uyarıdır; sarı pay hızla çarpılırsa kalkar.',
      `v · 0,2 + v²/6 + 0,3 ≤ 2 denkleminden v ≈ ${f((-0.2 + Math.sqrt(0.04 + (4 * 1.7) / 6)) * 3, 1)} m/s.`,
      `Tepki: 0,2 m kazanç. Fren: 4/6 − 4/8 = ${f(4 / 6 - 4 / 8)} m kazanç. 2 m/s’de tepki süresi biraz daha etkilidir; hız arttıkça fren öne geçer.`,
    ],
    extend: [
      'Bipin sıklığını mesafeyle artır: park sensörü gibi yaklaştıkça hızlansın.',
      'Ardışık iki ölçümden yaklaşma hızını hesaplayıp potun yerine kullan.',
      'Önceki üç ölçümün ortancasını alarak tek seferlik hatalı okumaları ele.',
    ],
  },

  'Lidarla güvenli bırakma yüksekliği ve kanca': {
    aim: 'Paketin kırılmadan bırakılabileceği en büyük yüksekliği serbest düşüş formülüyle bulmak ve aşağı bakan lidar bu yüksekliği üst üste üç kez doğrulayınca servo kancayı açmak.',
    theory: [
      'Serbest düşüşte yükseklik enerjisi hıza dönüşür: m · g · h = ½ · m · v², buradan v = √(2gh). Kütle sadeleşir; ağır ve hafif paket aynı hızla çarpar.',
      `Paket en çok 1,5 m/s’ye dayanıyorsa h = 1,5²/(2 · 9,81) = ${f(DROP.hMax * 1000, 1)} mm. Kod tam sayıya aşağı yuvarlar: 114 mm.`,
      'Yükseklik ile hız karekökle bağlıdır: hızı yarıya indirmek için yükseklik dörtte bire inmelidir.',
      'Tek bir hatalı okuma paketi havadayken düşürebilir. Bu yüzden eşiğin altında art arda 3 ölçüm (0,3 saniye) istenir; araya bir yüksek ölçüm girerse sayaç sıfırlanır.',
    ],
    design: [
      HDR,
      ['V_MAX', '1,5 m/s', 'Masadan 11 cm’den düşmeye denk: kutulu bir paket için yumuşak'],
      ['Onay sayısı', '3', 'Drone bu sürede en fazla birkaç cm alçalır; hatalı okuma elenir'],
      ['Kanca açısı', '0° → 90°', 'Servo kolu ipi tutar, dik konumda serbest bırakır'],
    ],
    procedure: [
      'Simülasyonu başlat ve seri monitördeki “Esik” satırını yaz.',
      'Lidarın Hedef mesafesi’ni 800, 400 ve 200 mm yap; yazılan çarpma hızlarını kaydet ve √ ilişkisini denetle.',
      'Mesafeyi 120 mm yap: sarı LED yanıyor mu, kanca açılıyor mu?',
      'Mesafeyi 110 mm yap; “BIRAK” yazılana kadar kaç satır geçtiğini say ve kancanın dik konuma dönüşünü izle.',
      'Mesafeyi yeniden 300 mm yap. Kanca kapanıyor mu? Kodda hangi değişken buna karar veriyor?',
      'Simülasyonu baştan başlat, mesafeyi 110 ve 300 mm arasında hızlıca gidip getir: üç onay kuralının işe yaradığını göster.',
    ],
    expected: [
      EXP,
      ['Yazılan bırakma eşiği', `${f(Math.floor(DROP.hMax * 1000), 0)} mm`, '114 mm'],
      ['Çarpma hızı (800 mm)', `${f(DROP.v(0.8))} m/s`, '3,96 m/s'],
      ['Çarpma hızı (400 mm)', `${f(DROP.v(0.4))} m/s`, '2,80 m/s'],
      ['Kanca açısı (110 mm)', `${f(90, 0)}°`, '90°'],
    ],
    errors: [
      'h milimetre olarak formüle konmuş → hız 31 kat büyük yazılır → 1000,0 ile bölüp metreye çevir.',
      'ardArda sıfırlanmıyor (yalnız artıyor) → aralıklı üç hatalı okuma paketi yüksekten bırakır → koşul sağlanmayınca 0 yap.',
      'Servo ile lidar aynı 5 V hattını paylaşırken servo kalkışında besleme çöküyor → gerçek devrede “lidar yok!” yazar → servoyu ayrı 5 V kaynaktan besle, GND’leri birleştir.',
    ],
    questions: [
      '200 mm’den bırakılan paket hangi hızla çarpar?',
      'Cam eşya için V_MAX 0,7 m/s olsaydı eşik kaç mm olurdu?',
      'Drone inerken 0,5 m/s ile alçalıyorsa çarpma hızı formülü nasıl değişir?',
      'Paket bırakılınca drone neden yükselmeye çalışır?',
    ],
    answers: [
      `√(2 · 9,81 · 0,2) = ${f(DROP.v(0.2))} m/s.`,
      `0,7²/(2 · 9,81) = ${f((0.49 / 19.62) * 1000, 0)} mm: neredeyse yere değdirmek gerekir.`,
      `Başlangıç hızı eklenir: v = √(0,5² + 2gh). 114 mm’de ${f(Math.sqrt(0.25 + 19.62 * 0.114))} m/s olur, yani sınır biraz aşılır.`,
      'İtki paketli ağırlığa göre ayarlıdır. Yük bir anda azalınca itki fazla gelir; uçuş kartı gazı düşürene kadar drone yükselir.',
    ],
    extend: [
      'Kancanın yeniden kapanması için bir “yükle” düğmesi ekle.',
      'Alçalma hızını art arda iki ölçümden hesaplayıp çarpma hızı formülüne kat.',
      'Hedefi kaldırdığında çıkan menzil dışı değerin çarpma hızını nasıl bozduğunu gör ve ekranda “ölçüm yok” yazdır.',
    ],
  },

  'Askılı yük sarkacı: periyot ve salınım bekleme': {
    aim: 'İpe asılı yükün sarkaç gibi salınımını kodda çözmek; periyodu ölçüp 2π√(L/g) ile karşılaştırmak ve yükün yere konabileceği anı bulmak.',
    theory: [
      `Sarkacın periyodu T = 2π√(L/g) yalnız ip boyuna bağlıdır; yükün kütlesi önemli değildir. L = 3 m için T = ${f(PEND.T(3))} s.`,
      `Drone 1 saniye boyunca 2 m/s² ile hızlanır. O sırada yük geride kalır; ip, atan(2/9,81) = ${f(PEND.theta0, 1)}°’lik eğik denge çevresinde salınmaya başlar. Hızlanma bitince salınım sürer.`,
      'Hava direnci salınımı yavaşça söndürür: genlik e^(−c·t/2) ile azalır, c = 0,15 1/s. Bir periyot sonra genlik e^(−0,15 · T/2) katına iner.',
      'Formül küçük açılar içindir. 15° genlikte gerçek periyot yaklaşık %0,4 uzundur; ilk ölçümün sonrakilerden biraz büyük çıkması bundandır.',
      'Genlik 2°’nin altına inince yeşil LED yanar: 3 m’lik ipte bu, yanlara yaklaşık 10 cm’lik salınımdır.',
    ],
    design: [
      HDR,
      ['Çözüm adımı', '5 ms', 'Periyodun yaklaşık yedi yüzde biri: sayısal hata görülmez'],
      ['İp boyu', '1–5 m', 'Pervane rüzgârından uzak, ağaçlara takılmayacak kadar kısa'],
      ['Hazır eşiği', '2°', '3 m’de ±10 cm: yük devrilmeden konabilir'],
    ],
    procedure: [
      'İp boyu potu %50’deyken simülasyonu başlat; ip boyunu ve kuramsal periyodu seri monitörden yaz.',
      'İlk üç “T olculen” satırını kaydet; genliklerin ardışık oranını hesapla.',
      'Simülasyonu 10× hızlandır ve yeşil LED’in yandığı satırdaki genliği oku.',
      'Potu %0 yap ve programı baştan başlat (L yalnız setup içinde okunur). Yeni periyodu ölç.',
      'Potu %100 yap ve yinele. L beş katına çıkınca periyot kaç katına çıktı?',
      'C’yi 0,30 yap; yeşil LED’in yanma süresinin nasıl değiştiğini karşılaştır.',
    ],
    expected: [
      EXP,
      ['Ölçülen periyot (ip potu %50)', `${f(PEND.T(PEND.L(50)))} s`, '3,49 s'],
      ['Ardışık iki genliğin oranı', f(Math.exp((-0.15 * PEND.T(PEND.L(50))) / 2)), '0,77'],
      ['Ölçülen periyot (ip potu %0)', `${f(PEND.T(PEND.L(0)))} s`, '2,02 s'],
      ['Yeşil LED', 'küçük genlikte yanar', 'dokuzuncu ölçümde (genlik iki derecenin altında) yanar'],
    ],
    errors: [
      'Pot çalışırken çevrilmiş → periyot değişmez → L yalnız setup’ta okunur, programı yeniden başlat.',
      'Yarım periyot ölçülmüş (her sıfır geçişi sayılmış) → T yarı çıkar → yalnız eksiden artıya geçişleri say.',
      'DT 0,05 yapılmış → sıfır geçişi 50 ms’lik basamaklarla yakalanır, ölçülen periyot satırdan satıra oynar → adımı periyodun yüzde birinden küçük tut.',
    ],
    questions: [
      '5 m’lik ipte periyot kaç saniyedir ve 1 m’dekinin kaç katıdır?',
      'Genliği 15,1°’den 2°’ye indirmek için yaklaşık kaç saniye gerekir?',
      'Pilot salınımı beklemeden nasıl söndürebilir?',
      'Yükün kütlesi iki katına çıkarsa periyot ve drone’un işi nasıl değişir?',
    ],
    answers: [
      `T = ${f(PEND.T(5))} s; √5 = 2,24 katı.`,
      `t = (2/0,15) · ln(15,1/2) = ${f((2 / 0.15) * Math.log(15.1 / 2), 0)} s. Uzun bir bekleme: yaklaşık ${f(((2 / 0.15) * Math.log(15.1 / 2)) / PEND.T(3), 0)} salınım.`,
      'Yük öne salınırken drone’u aynı yöne hafifçe ilerletip tam üstünde durarak. İpin eğimi küçülünce salınımın enerjisi drone’a geçer.',
      'Periyot değişmez. Ancak ip kuvveti iki katı olur ve yük salındıkça drone’u daha çok yana çeker.',
    ],
    extend: [
      'İvmelenme süresini tam bir periyot (3,47 s) yap: ilk genliğin 15°’den birkaç dereceye indiğini gör ve nedenini açıkla.',
      'Hızlanmayı aniden değil, 1 saniyede artıp azalan bir eğriyle ver; kalan genliği karşılaştır.',
    ],
  },

  'BFS yol planlama: 8×8 LED matriste yasak bölgeler': {
    aim: 'Uçuşa yasak hücreler içeren 8×8’lik bir haritada genişlik öncelikli arama (BFS) ile en kısa yolu bulup LED matriste göstermek.',
    theory: [
      'BFS, başlangıçtan suya atılmış taşın halkası gibi yayılır: önce 1 adımdaki, sonra 2 adımdaki hücreler açılır. Bir hücreye ilk varış bu yüzden en kısa yoldandır.',
      'Kuyruk, “önce giren önce çıkar” sırasıdır. Açılan her hücre kuyruğun sonuna eklenir, sıradaki hücre baştan alınır.',
      'onceki[] dizisi her hücreye nereden gelindiğini tutar. Hedefe ulaşınca bu izi geriye izlemek yolu verir; ileri yönde ayrıca saklamaya gerek yoktur.',
      `Haritada 64 hücrenin ${f(GRID.join('').replace(/0/g, '').length, 0)}’i yasaktır. Yalnız yatay ve dikey adımla (0,0)’dan (7,7)’ye en az 7 + 7 = 14 adım gerekir; programın yolu da 14 adımdır, yani hedeften hiç uzaklaşmamıştır.`,
    ],
    design: [
      HDR,
      ['Harita', '8 bayt', 'Her satır bir bayt, her hücre bir bit: 64 hücre yalnız 8 bayt yer tutar'],
      ['Komşuluk', '4 yön', 'Çapraz adım iki yasak hücrenin köşesinden geçebilirdi'],
      ['Yanıp sönme', '400 ms', 'Yol, sabit parlayan yasak hücrelerden gözle ayrılır'],
    ],
    procedure: [
      'Haritayı kâğıda çiz; simülasyonu başlatmadan önce en kısa yolu elle bul.',
      'Simülasyonu başlat; seri monitördeki “Acilan hucre”, yol ve uzunluğu yaz.',
      'Matriste yanıp sönen hücrelerin yolu, sabit parlayanların yasak bölgeyi gösterdiğini doğrula.',
      'HARITA’nın 4. satırını 0b11111100 yapıp ortadaki geçidi kapat. Yol hangi yana kaydı, uzunluğu ve açılan hücre sayısı değişti mi?',
      'Bir satırı tümüyle 0b11111111 yap: “Yol yok!” iletisini gör.',
      'dr/dc dizilerindeki yön sırasını değiştir (önce sağa): yol değişir mi, uzunluğu değişir mi?',
    ],
    expected: [
      EXP,
      ['Açılan hücre', `${f(GRID.join('').replace(/1/g, '').length, 0)} hücre`, '43 hücre'],
      ['Yol uzunluğu', `${f(7 + 7, 0)} adım`, '14 adım'],
      ['Matris', 'yol yanıp söner', 'yol yanıp söner, yasaklar sabit'],
    ],
    errors: [
      'Açılmış hücre denetimi (onceki[kk] != −2) unutulmuş → aynı hücre tekrar tekrar kuyruğa girer, dizi taşar ve program saçmalar → her hücreyi bir kez aç.',
      'Kuyruk yerine yığın kullanılmış (son eklenen önce alınıyor) → yol bulunur ama uzun ve dolambaçlı olur → önce giren önce çıksın.',
      'DIN ile CLK bağlantıları ters → matris hiç yanmaz ya da rastgele yanar → DIN 12, CLK 11, CS 10.',
    ],
    questions: [
      'BFS’nin bulduğu yolun en kısa olduğunu nereden biliyoruz?',
      'Açılan hücre sayısı 43 ise ulaşılamayan boş hücre var mı?',
      'Çapraz adıma izin verilse yol en az kaç adım olurdu? Gerçek uzunluk neden o kadar kısalmaz?',
      '64×64’lük bir haritada int türünde onceki ve kuyruk dizileri Uno’nun belleğine sığar mı?',
    ],
    answers: [
      'Hücreler uzaklık sırasıyla açılır. Hedefe daha kısa bir yol olsaydı hedef daha önceki bir halkada açılmış olurdu.',
      'Hayır; 64 − 21 = 43 boş hücrenin tümüne ulaşılmıştır.',
      'Engelsiz olsa 7 adım. Ancak çapraz adım √2 = 1,41 birimdir; adımı değil uzunluğu azaltmak için ağırlıklı arama (Dijkstra ya da A*) gerekir.',
      'Hayır: iki dizi 2 · 4096 · 2 bayt = 16 KB ister, Uno’da 2 KB bellek vardır.',
    ],
    extend: [
      'Aramayı canlandır: her hücre açıldıkça LED’ini yakıp 30 ms bekle, halkanın yayılmasını izle.',
      'Başlangıç ve hedefi iki potla seçtir.',
      'Hedefe ulaşınca aramayı erken bitir ve açılan hücre sayısının ne kadar azaldığını ölç.',
    ],
  },

  'İleri bakışlı hat takibi: sapmadan dümen açısı': {
    aim: 'Bir hattı (yol, boru, enerji hattı) izleyen drone’un yan sapmasından dümen açısını hesaplamak; ileri bakış mesafesinin yumuşaklığa etkisini görmek.',
    theory: [
      'Drone hattın tam üstüne dönmek yerine hat üzerinde 3 m ilerideki bir noktaya bakar. Dümen açısı bu noktanın yönüdür: ψ = atan2(−e, 3).',
      'e, hattın sağındaysak artıdır; düzeltme sola, yani eksi yönde olur. e = 0’da ψ = 0, uzaklaştıkça açı büyür ama hiçbir zaman 90°’yi geçmez.',
      `İleri mesafe kısalırsa düzeltme sertleşir ve drone hattı aşıp salınır; uzarsa yumuşar ama virajı keser. 1 m sapmada 3 m bakışla ${f(Math.abs(LINE.psi(1)), 1)}°, 1,5 m bakışla ${f(Math.atan(1 / 1.5) * DEG, 1)}° gerekir.`,
      `10 m yükseklikte 60° görüşlü kamera yerde 2 · 10 · tan 30° = ${f(LINE.w, 1)} m genişlik görür. Hat bunun yarısından uzaktaysa görüntüde değildir.`,
    ],
    design: [
      HDR,
      ['L_ILERI', '3 m', '2–4 m/s seyirde yaklaşık 1 saniye sonrasına bakmak demektir'],
      ['Sapma potu', '−2 … +2 m', 'Rüzgârla oluşabilecek tipik kayma'],
      ['Ortada sayma', '±0,3 m', 'Yeşil LED: denetlenen hat görüntünün ortasında'],
    ],
    procedure: [
      'Yan sapma potu %75’teyken simülasyonu başlat; e, psi ve servo yönünü yaz.',
      'psi değerini atan ile elde hesaplayıp karşılaştır.',
      'Potu %100 yap ve açıyı yeniden kaydet: sapma iki katına çıkınca açı da iki katına çıktı mı?',
      'Potu %50’ye getir; yeşil LED’in yandığı sapma aralığını 1’er adımla bul.',
      'L_ILERI’yi 1 yap ve aynı üç sapmada açıları ölç; servo hareketinin sertleştiğini gör.',
      'H’yi 3 yap: görüş genişliğini oku ve kırmızı “Hat kayıp” LED’inin artık hangi sapmada yandığını bul.',
    ],
    expected: [
      EXP,
      ['Dümen komutu ψ (pot %75)', `${f(LINE.psi(LINE.e(75)), 1)}°`, '−18,4°'],
      ['Servo açısı (pot %75)', `${f(90 + LINE.psi(LINE.e(75)), 1)}°`, '71,6°'],
      ['Dümen komutu ψ (pot %100)', `${f(LINE.psi(LINE.e(100)), 1)}°`, '−33,7°'],
      ['Görüş genişliği', `${f(LINE.w, 1)} m`, '11,5 m'],
    ],
    errors: [
      'atan2’ye e yerine −e yazılmamış → drone hattan uzaklaşan yöne döner ve sapma büyür → düzeltme sapmanın tersine olmalı.',
      'FOV tan içine derece olarak verilmiş → görüş genişliği eksi ya da saçma çıkar, “kayıp” LED’i sürekli yanar → π/180 ile radyana çevir.',
      'atan2(−e, L) yerine atan(L/e) yazılmış → sapma sıfıra yaklaşınca açı 90°’ye fırlar → sıra (yan, ileri) olmalı.',
    ],
    questions: [
      'e = −0,5 m için dümen açısı kaç derecedir ve hangi yöne döner?',
      '10 m yükseklikte “Hat kayıp” LED’i bu potla neden hiç yanmaz?',
      'Hız 8 m/s olursa ileri bakış mesafesi nasıl seçilmelidir?',
      'Sabit yan rüzgârda bu yöntem hattın tam üstünde kalabilir mi?',
    ],
    answers: [
      `atan(0,5/3) = +${f(Math.atan(0.5 / 3) * DEG, 1)}°: hattın solundayız, sağa döner.`,
      `Pot en çok 2 m sapma verir; kayıp için ${f(LINE.w / 2, 2)} m gerekir. Yükseklik 3 m’ye inerse sınır ${f(3 * Math.tan(Math.PI / 6), 2)} m olur ve LED yanabilir.`,
      'Yaklaşık bir saniyelik yola denk gelsin: 8 m. Aynı 3 m ile her düzeltme çok sert olur ve drone salınır.',
      'Hayır. Rüzgârı dengeleyecek açıyı üretmek için kalıcı bir sapma gerekir; hatayı sıfırlamak için integral terimi eklenir.',
    ],
    extend: [
      'İkinci bir potla L_ILERI’yi 1–6 m arasında değiştirip aynı sapmada servo açısını izle.',
      'Yavaşça sıfıra inen bir sapma modeli yaz (e her adımda ψ yönünde azalsın) ve hattın kaç saniyede yakalandığını çiz.',
      'Hat kaybolursa son görülen yöne dönen bir arama davranışı ekle.',
    ],
  },

  'Kule çevresinde kutupsal ara noktalar ve kamera yönü': {
    aim: 'Bir kulenin çevresindeki çember üzerinde eşit aralıklı ara noktalar üretmek ve her noktada kamerayı atan2 ile kuleye çevirmek.',
    theory: [
      'Kutupsal konum bir açı ve bir uzaklıktır. Harita ise x ve y ister: x = cx + R · cos a, y = cy + R · sin a. Kule (20, 10) m’de, R = 6 m’dir.',
      'Sekiz nokta 360/8 = 45° arayla dizilir. Komşu iki nokta arasındaki düz yol 2 · R · sin 22,5° = 4,6 m’dir.',
      'Kameranın yönü yaw = atan2(cy − y, cx − x) olur: noktadan merkeze giden okun açısı. atan2 iki farkın işaretine bakarak dört bölgeyi de doğru ayırır; yalnız atan(y/x) karşı yönü karıştırırdı.',
      'Servo yalnız 0–180° döner; 360°’lik yön (yaw + 180)/2 ile sığdırılır. Yani servo ekranda gerçek yönün yarı ölçekli bir göstergesidir.',
    ],
    design: [
      HDR,
      ['R', '6 m', 'Kuleye güvenli uzaklık; pervane rüzgârı ve GPS hatası (yaklaşık 2 m) payı içinde'],
      ['Nokta sayısı', '8', 'Kamera 60° görüşlüyse komşu fotoğraflar üst üste biner'],
      ['Katlar', '5 m ve 10 m', 'Kulenin iki ayrı bölümü; iç içe döngüyle gezilir'],
    ],
    procedure: [
      'Simülasyonu başlat ve seri monitördeki 16 satırı tabloya geçir.',
      'x ve y değerlerini kareli kâğıda işaretle; noktaların kuleye uzaklığını cetvelle denetle.',
      '1 numaralı noktanın koordinatlarını ve yaw açısını hesap makinesiyle bul, karşılaştır.',
      'Kronometreyle ilk satırdan “Denetim bitti” yazısına kadar geçen süreyi ölç; sonra N’yi 12 yapıp yeni süreyi önce hesapla.',
      'Deklanşör LED’inin her noktada bir kez yandığını, servonun aynı anda kuleye döndüğünü izle.',
      'yaw formülünde atan2 yerine atan((CY − y)/(CX − x)) yaz ve hangi noktalarda kameranın ters baktığını bul.',
    ],
    expected: [
      EXP,
      ['x koordinatı (#1)', `${f(TOWER.pt(1).x)} m`, '24,24 m'],
      ['Pan servosu (#1)', `${f((TOWER.pt(1).yaw + 180) / 2, 1)}°`, '22,5°'],
      ['Denetim süresi', `${f(2 * 8 * 0.4, 1)} s`, '6,41 s'],
      ['Son satır', 'Denetim bitti', '“Denetim bitti” yazar, durur'],
    ],
    errors: [
      'cos ve sin’e derece verilmiş → noktalar çembere değil rastgele yerlere düşer → açıyı 2 · PI · i / N ile radyan üret.',
      'atan2’de sıra ters (x, y) → kamera hep yanlış yöne, ayna gibi bakar → önce y farkı, sonra x farkı yazılır.',
      '2 * PI * i / N yerine i / N * 2 * PI yazılmış → i / N tamsayı bölmesiyle 0 olur, bütün noktalar aynı yere düşer → çarpmayı önce yap ya da ondalıklı sayı kullan.',
    ],
    questions: [
      '3 numaralı noktanın koordinatlarını ve yaw açısını hesapla.',
      'Komşu iki nokta arasındaki düz yol kaç metredir, tam turda toplam ne kadar uçulur?',
      '4 m/s ile uçulsa bir katın gezilmesi yaklaşık kaç saniye sürer?',
      'yaw 180° ile −180° aynı yön olduğu halde servo neden iki ayrı uca gider?',
    ],
    answers: [
      `a = 135°: x = ${f(TOWER.pt(3).x)} m, y = ${f(TOWER.pt(3).y)} m; yaw = ${f(TOWER.pt(3).yaw, 0)}°.`,
      `2 · 6 · sin 22,5° = ${f(12 * Math.sin(Math.PI / 8))} m; sekiz kenar ${f(96 * Math.sin(Math.PI / 8), 1)} m.`,
      `Yalnız uçuş ${f((96 * Math.sin(Math.PI / 8)) / 4, 0)} s; her noktada fotoğraf için durulursa en az birkaç saniye daha eklenir.`,
      '(yaw + 180)/2 formülü 180°’yi 180’e, −180°’yi 0’a götürür. Gerçek gimbal sürekli dönebilir; servoda bu noktada bir sıçrama kaçınılmazdır.',
    ],
    extend: [
      'İkinci katı 22,5° kaydırarak uç: fotoğraflar birbirinin boşluğunu doldursun.',
      'Yarıçapı potla 4–10 m arasında ayarlanabilir yap ve komşu nokta aralığını yazdır.',
      'Kule yerine bir dikdörtgen bina için köşelerde duran, duvara dik bakan bir plan yaz.',
    ],
  },

  'Rüzgârda bırakma noktası: anemometre ortalaması': {
    aim: 'Hamleli rüzgârda anemometre ölçümünün ortalamasını alıp paketin ne kadar sürükleneceğini hesaplamak ve bırakma noktasını rüzgâra karşı kaydırmak.',
    theory: [
      'Anemometre rüzgâr hızını gerilime çevirir: 0,4 V durgun hava, 2,0 V 32,4 m/s’dir. Hız = (V − 0,4)/1,6 · 32,4.',
      `Uno’nun bir ADC basamağı 4,9 mV’tur ve burada ${f((5 / 1023 / 1.6) * 32.4)} m/s eder. Kodun eklediği ±20 basamaklık hamle anlık okumayı yaklaşık ±2 m/s oynatır.`,
      `Ortalama almak rastgele hatayı √N kat küçültür. Tek okumada tipik hata ${f(((41 / Math.sqrt(12)) * 5 * 32.4) / 1023 / 1.6, 1)} m/s iken 40 okumanın ortalamasında ${f(((41 / Math.sqrt(12)) * 5 * 32.4) / 1023 / 1.6 / Math.sqrt(40))} m/s kalır.`,
      'Paraşütlü paket 5 m/s ile iner: 15 m’den 3 saniye. Bu sürede rüzgârla birlikte sürüklenir: d = hız · 3.',
      'Sürüklenme 20 m’yi geçerse (yaklaşık 6,7 m/s) kırmızı LED yanar: görev ertelenir.',
    ],
    design: [
      HDR,
      ['N', '40 ölçüm', '0,4 saniyelik ortalama; daha uzunu gerçek rüzgâr değişimini gizler'],
      ['İniş hızı', '5 m/s', 'Küçük paraşütlü paket için yaklaşık değer'],
      ['Erteleme sınırı', '20 m', 'Bırakma noktası hedef alanının dışına taşmasın'],
    ],
    procedure: [
      'Anemometre potu %12’deyken simülasyonu başlat; ilk satırdaki ortalamayı, anlık en az ve en çok değeri yaz.',
      'A0 ile GND arasına Voltmetre bağla; gerilimi okuyup rüzgâr hızını formülle hesapla.',
      'Yirmi satırın ortalamalarını karşılaştır: satırlar ne kadar, anlık değerler ne kadar oynuyor? Satırların genel ortalamasını tabloya yaz.',
      'Potu 1’er adım artırıp kırmızı LED’in hangi rüzgârda yandığını bul.',
      'Potu %30 yap; LED’in akımını ve hesaplanmış sürüklenmeyi yaz.',
      'N’yi 4 yap ve ilk adımı yinele: beş satırın dağılımı kaç kat büyüdü? √10 ile karşılaştır.',
    ],
    expected: [
      EXP,
      ['Ortalama rüzgâr (pot %12)', `${f(WIND.w(12))} m/s`, '4,03 m/s'],
      ['Sürüklenme (pot %12)', `${f(WIND.drift(12), 1)} m`, '12,1 m'],
      ['Kırmızı LED akımı (pot %30)', led(VF.red), '12,7 mA'],
      ['Uyarı (pot %12)', '12 m < 20 m: yok', 'kırmızı LED sönük'],
    ],
    errors: [
      '0,4 V’luk sıfır noktası çıkarılmamış → durgun havada bile 8 m/s yazar → (V − 0,4)/1,6 kullan.',
      'Tek ölçümle karar verilmiş → LED hamlelerde yanıp söner, bırakma noktası her satırda metrelerce kayar → ortalama al.',
      'Kaydırma rüzgâr yönünde yapılmış → hata iki katına çıkar → paketi rüzgârın geldiği yönde, hedefin önünde bırak.',
    ],
    questions: [
      'Gerilim 0,7 V ise rüzgâr kaç m/s’dir ve paket kaç metre sürüklenir?',
      'Aynı pot konumunda satırlar neden birbirinden farklı ortalama yazar?',
      'Bırakma yüksekliği 30 m olursa sürüklenme nasıl değişir? Yer yakınında rüzgâr farklıysa?',
      'Kodda kanca servosu 0°’de kalır. Otomatik bırakma eklemek için hangi koşullar aranmalıdır?',
    ],
    answers: [
      `(0,7 − 0,4)/1,6 · 32,4 = ${f((0.3 / 1.6) * 32.4, 1)} m/s; 3 saniyede ${f((0.3 / 1.6) * 32.4 * 3, 0)} m.`,
      'Her satır 40 yeni rastgele hamlenin ortalamasıdır. Ortalama da küçük bir miktar (tipik ±0,2, ara sıra ±0,5 m/s) oynar. Tablodaki 4,03 m/s yirmi bir satırın genel ortalamasıdır; kuramdan farkı yine bu rastgeleliktendir.',
      'Düşüş 6 saniye sürer, sürüklenme iki katına çıkar. Yer yakınında rüzgâr çoğunlukla daha zayıftır; gerçek sürüklenme hesaptakinden biraz az olur.',
      'Drone hedefin rüzgâr üstünde d kadar uzakta olmalı, sürüklenme 20 m’nin altında kalmalı ve altındaki alan boş olmalıdır.',
    ],
    extend: [
      'Kırmızı LED sönükken bir düğmeyle kancayı 90°’ye açan bölümü ekle.',
      'Ortalamanın yanında standart sapmayı da yazdırıp hamle şiddetine göre sınırı değiştir.',
      'Son 10 ortalamayı saklayan kayan bir ortalama yaz ve rüzgâr aniden değişince ne kadar geciktiğini ölç.',
    ],
  },
};
