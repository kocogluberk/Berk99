// Seviye 20 — Robotik
// Motor ve tork, enkoderle ölçülü sürüş, PID çizgi takibi, robot kol kinematiği, denge robotu, sumo stratejisi,
// çizgi labirenti (kavşakta karar verme).
// Uygulamalar Robot dünyasında (Araçlar → 🤖 Robot dünyası) yapılır; adımlar dünyanın son durumunu okur.
import { robotCircuit, ROBOT_CODE, ROBOT_PROJECTS } from '../presets-robot.js';
import { serialHas, noError, hasCode, sketch, sym, ARROW_DEF, plot } from './kit.js';

/** Robot dünyası açıksa son durum (ders adımları okur). */
const robotStats = () => {
  const w = globalThis.__robotWorld;
  return w ? { ...w.stats, track: w.track?.id, robot: w.robot } : null;
};
const onTrack = (id) => robotStats()?.track === id;
const project = (name) => ROBOT_PROJECTS.find((p) => p.name.startsWith(name)).build();
/** Hazır projeyi kur, kodunu değiştir */
function withProjectCode(name, code) {
  const c = project(name);
  const b = c.components.find((k) => k.type === 'uno' || k.type === 'nano');
  b.props.code = code;
  return c;
}

// ------------------------------------------------------------------ 20.1 motor ve tork

const DRIVE = `// Motor ve tork: iki tekerleği aynı PWM ile sür
// L298N: ENA→5, IN1→7, IN2→8, IN3→9, IN4→10, ENB→6
const int ENA = 5, IN1 = 7, IN2 = 8, IN3 = 9, IN4 = 10, ENB = 6;
int HIZ = 255;                       // PWM 0–255

void motorlar(int sol, int sag) {    // -255 .. 255 (+ ileri)
  digitalWrite(IN1, sol > 0); digitalWrite(IN2, sol < 0); analogWrite(ENA, abs(sol));
  digitalWrite(IN3, sag > 0); digitalWrite(IN4, sag < 0); analogWrite(ENB, abs(sag));
}

void setup() {
  int p[] = {ENA, IN1, IN2, IN3, IN4, ENB};
  for (int i = 0; i < 6; i++) pinMode(p[i], OUTPUT);
  Serial.begin(9600);
}

void loop() {
  motorlar(HIZ, HIZ);
}
`;
const SOFT = DRIVE.replace(
  /void loop\(\) \{[\s\S]*$/,
  `void loop() {
  // yumuşak kalkış: PWM'i 1 saniyede 0 → HIZ
  static int pwm = 0;
  if (pwm < HIZ) {
    pwm += 5;
    if (pwm > HIZ) pwm = HIZ;
    Serial.print("pwm:");
    Serial.println(pwm);
    delay(20);
  }
  motorlar(pwm, pwm);
}
`,
);

const ttCurve = plot({
  series: [
    { fn: (w) => 1.0 * (1 - w / 200), label: 'tork (kg·cm)', color: '#38bdf8' },
    { fn: (w) => (w * 1.0 * (1 - w / 200)) / 50, label: 'güç (bağıl)', color: '#f59e0b' },
  ],
  x0: 0,
  x1: 200,
  y0: 0,
  y1: 1.1,
  xlabel: 'çıkış devri (dev/dk)',
  ylabel: 'tork',
  marks: [{ x: 100, y: 0.5, label: 'en yüksek güç' }],
});

// ------------------------------------------------------------------ 20.3 PID çizgi
const PID_STUB = ROBOT_CODE.pidLine.replace('float Kp = 0.07, Ki = 0.0, Kd = 0.9;', 'float Kp = 0.0, Ki = 0.0, Kd = 0.0;   // TODO: ayarla');

// ------------------------------------------------------------------ 20.5 denge
const BAL_STUB = ROBOT_CODE.balance.replace(/float Kp = [^;]+;/, 'float Kp = 0;').replace(/float Kd = [^;]+;/, 'float Kd = 0;');

export const L20 = [
  // ------------------------------------------------------------------ 20.1
  {
    id: 'l20-motor',
    level: 20,
    title: '20.1 Motor, tork ve robotun hızı',
    tagline: 'Gerilim → akım → tork → tekerlek kuvveti',
    duration: '30 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor (1:48)', '7,4 V pil'],
    goals: ['DC motorun tork–hız doğrusunu okumak', 'Dişli oranının torku ve hızı nasıl değiştirdiğini hesaplamak', 'PWM ile hızı ayarlayıp yumuşak kalkış yazmak'],
    theory: [
      { h: 'DC motorun iki denklemi' },
      { p: 'Fırçalı DC motorda tork akımla orantılıdır: **τ = Kt · I**. Motor dönerken bir **geri EMF** üretir: **E = Ke · ω**. Bu yüzden akım **I = (V − Ke·ω) / R** olur. Motor kilitliyken (ω = 0) akım en yüksektir (**kilitlenme akımı**), boşta dönerken geri EMF neredeyse besleme gerilimine ulaşır ve akım küçülür.' },
      { fig: ttCurve },
      { p: 'Grafikteki doğru **tork–hız eğrisi**dir: kilitlenme torkundan boşta devre kadar doğrusal azalır. Mekanik güç P = τ·ω, tam ortada (boşta devrin yarısında) en yüksektir. Robot yüklendikçe (yokuş, itişme) motor bu doğru üzerinde sola kayar: yavaşlar, akım artar.' },
      { h: 'Dişli kutusu' },
      { p: 'TT motorun içinde **1:48** dişli vardır: motor milinin ~9600 dev/dk’sı tekerlekte ~200 dev/dk’ya iner, tork da (kayıplar hariç) **48 kat** artar. Tekerlekte yere uygulanan kuvvet **F = τ / r**’dir; küçük tekerlek daha çok itiş, büyük tekerlek daha çok hız verir.' },
      { table: { head: ['Büyüklük', 'TT motor (6 V)', 'Not'], rows: [['Boşta devir', '~200 dev/dk', 'tekerlekte'], ['Kilitlenme torku', '~1 kg·cm ≈ 0,1 N·m', 'tekerlekte'], ['Kilitlenme akımı', '~0,8 A', 'L298N’de 2 A sınırı'], ['Tekerlek', 'Ø 6,6 cm', 'r = 3,3 cm']] } },
      { h: 'PWM ve L298N' },
      { p: 'L298N’nin ENA/ENB girişine verilen **PWM** motorun ortalama gerilimini ayarlar; IN1/IN2 yönü seçer. L298N’nin bipolar transistörleri ~**1,5–2 V** düşürür: 7,4 V pilden motora ~5,5 V kalır. Çok düşük PWM’de motor **ölü bölge**de kalır: sürtünmeyi yenecek tork oluşmaz, motor vınlar ama dönmez.' },
      { box: 'tip', text: 'Ani tam gaz, tekerleği kaydırır ve pil gerilimini anlık çökertir (Arduino resetlenebilir). **Yumuşak kalkış** — PWM’i birkaç yüz milisaniyede artırmak — iki sorunu da çözer.' },
    ],
    setup: () => robotCircuit('line', DRIVE),
    setupText: 'Robot devresi hazır: L298N (ENA 5, IN1 7, IN2 8, IN3 9, IN4 10, ENB 6). Kod iki motoru **HIZ** değişkeniyle aynı PWM’de sürüyor.',
    world: { robot: 'free' },
    steps: [
      { text: '**🤖 Robot dünyasını aç**, **Serbest alan** pistini seç ve simülasyonu başlat. Robot en az **50 cm** gitsin; HUD’da hızı izle.', check: () => onTrack('free') && (robotStats()?.distance ?? 0) > 50, why: 'Tam PWM’de motorlar tork–hız doğrusunun sağ ucuna, boşta devre yakın bir noktaya oturur.' },
      { kind: 'calc', text: 'Tekerlekte tork **0,1 N·m**, tekerlek yarıçapı **3,3 cm**. Tek tekerleğin yere uyguladığı en büyük itiş kuvveti kaç N?', unit: 'N', answer: 3.03, tol: 0.04, why: 'F = τ / r = 0,1 / 0,033 ≈ 3 N. İki tekerlek ~6 N: 500 g’lık robotu ~12 m/s² ivmelendirebilir (sürtünme izin verirse).' },
      { kind: 'predict', text: 'Robotu bir **rampaya** sürersen motor akımı ne olur?', options: ['Azalır', 'Artar, robot yavaşlar', 'Değişmez', 'Sıfır olur'], answer: 1, why: 'Yerçekimi bileşeni yük torku ekler: motor tork–hız doğrusunda sola kayar → ω düşer, geri EMF azalır, I = (V − Ke·ω)/R artar.' },
      { kind: 'calc', text: 'Motor milinde 9600 dev/dk, dişli oranı **1:48**. Tekerlek kaç dev/dk döner?', unit: 'dev/dk', answer: 200, tol: 0.02, why: '9600 / 48 = 200 dev/dk. Tork da yaklaşık 48 kat (dişli verimi ~%70 ile ~34 kat) artar.' },
      { text: '**Kod görevi:** PWM’i 0’dan **HIZ**’a yaklaşık 1 saniyede çıkaran **yumuşak kalkış** yaz (döngüde adım adım artır). Seri porta `pwm:` değerini yazdır.', code: true, solution: SOFT, check: (x) => noError(x) && hasCode(x, /pwm\s*\+=|pwm\s*\+\+|pwm\s*=\s*pwm\s*\+/) && serialHas(x, 'pwm:'), why: 'Rampalı kalkış tekerlek kaymasını ve pilden çekilen ani akım darbesini önler.' },
    ],
    quiz: [
      { q: 'DC motorun torku neyle doğru orantılıdır?', options: ['Gerilimle', 'Akımla', 'Devirle', 'PWM frekansıyla'], answer: 1, explain: 'τ = Kt · I. Gerilim ve devir akımı belirler, tork akımdan doğar.' },
      { q: 'Motor boşta dönerken akım neden küçüktür?', options: ['Direnç artar', 'Geri EMF besleme gerilimine yaklaşır', 'Dişli kutusu akımı keser', 'PWM sıfırdır'], answer: 1, explain: 'I = (V − Ke·ω)/R: ω büyüdükçe pay küçülür.' },
      { q: 'Daha büyük tekerlek takarsan ne olur?', options: ['Hız ve itiş artar', 'Hız artar, itiş azalır', 'İkisi de azalır', 'Hiçbir şey'], answer: 1, explain: 'v = ω·r artar ama F = τ/r azalır.' },
    ],
    summary: ['τ = Kt·I, I = (V − Ke·ω)/R: tork–hız doğrusu.', 'Dişli: devir ÷ oran, tork × oran (verim kadar kayıpla).', 'F = τ/r; yumuşak kalkış kaymayı ve gerilim çökmesini önler.'],
    further: 'Robot dünyasında **Rampa parkuru**nu seç; rampa üstünde HUD’daki motor akımı ve hızın nasıl değiştiğini not et.',
  },

  // ------------------------------------------------------------------ 20.2 enkoder
  {
    id: 'l20-enkoder',
    level: 20,
    title: '20.2 Enkoderle ölçülü sürüş',
    tagline: 'Darbe say → yolu bil → tam 1 m git',
    duration: '35 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × tekerlek enkoderi (20 delik, LM393)'],
    goals: ['Enkoder darbesinden yol ve açı hesaplamak', 'Kesme (attachInterrupt) ile darbe saymak', 'İki tekerleği eşitleyerek düz gitmek ve yerinde 90° dönmek'],
    theory: [
      { h: 'Optik enkoder' },
      { p: 'Tekerlek miline takılı **20 delikli disk**, LM393’lü optik çatalın arasından geçer. Her delik bir **darbe** üretir. Bir tur = 20 darbe; tekerlek çevresi π·d = π·6,6 ≈ **20,73 cm** olduğundan bir darbe ≈ **1,04 cm** yoldur.' },
      { fig: sketch(`${ARROW_DEF}${sym.box(90, 80, 110, 60, 'enkoder diski')}${sym.arrow(150, 80, 215, 80, 'darbe')}${sym.box(270, 80, 100, 50, 'pin 2 kesme')}${sym.text(190, 150, 'yol = darbe × π·d / 20')}`, 380, 165) },
      { h: 'Neden kesme?' },
      { p: '`loop()` başka işle meşgulken (sonar ölçümü, `delay`) darbe kaçabilir. **attachInterrupt(digitalPinToInterrupt(2), sayac, RISING)** her yükselen kenarda küçük bir fonksiyonu anında çalıştırır. Kesmede değişen sayaç **volatile** tanımlanır; okurken `noInterrupts()`/`interrupts()` ile korunur.' },
      { h: 'Düz gitmek ve dönmek' },
      { p: 'İki motor asla tam aynı değildir: aynı PWM’de biri biraz hızlıdır ve robot yay çizer. Çözüm: **fark = solSay − sagSay** hatasını iki PWM’e ters yönde ekleyen basit **oransal (P)** düzeltme. Yerinde dönüşte iki tekerlek **zıt** yöne gider; her biri yarıçapı tekerlek açıklığının yarısı olan bir çember yayı çizer.' },
      { table: { head: ['Hareket', 'Tekerlek başına yol', 'Darbe (Ø6,6, 20 delik)'], rows: [['1 m ileri', '100 cm', '≈ 96,5'], ['Yerinde 90° (açıklık 13 cm)', 'π·13/4 ≈ 10,2 cm', '≈ 9,9'], ['Yerinde 360°', 'π·13 ≈ 40,8 cm', '≈ 39,4']] } },
      { box: 'tip', text: 'Darbe sayısı tam sayıdır: çözünürlük ~1 cm. Daha hassas ölçüm için daha çok delikli disk ya da motor miline takılı **manyetik enkoder** (dişliden önce: 48 kat çözünürlük) kullanılır.' },
    ],
    setup: () => project('Enkoderle'),
    setupText: 'Enkoderli robot hazır: sol enkoder D0 → pin 2, sağ enkoder D0 → pin 3 (kesme). Kod 1 m gidip yerinde 90° dönüyor.',
    world: { robot: 'free' },
    steps: [
      { kind: 'calc', text: 'Tekerlek Ø **6,6 cm**, disk **20 delik**. **1 m** için kaç darbe gerekir?', unit: 'darbe', answer: 96.5, tol: 0.02, why: '100 / (π·6,6 / 20) = 100 / 1,037 ≈ 96,5 darbe.' },
      { text: 'Robot dünyasında **Serbest alan**’da kodu çalıştır. Robot 1 m gidip dönsün; seri portta **“Tamam”** yazsın.', check: (x) => onTrack('free') && serialHas(x, 'Tamam'), why: 'Kesme sayacı hedefe varınca motorlar frenlenir; dönüş için yeni hedef aynı fonksiyonla hesaplanır.' },
      { kind: 'measure', text: 'Robotun başlangıçtan uzaklığı kaç cm? (Robot dünyası HUD’undaki **yol** ya da konum; dönüşten önceki düz kısım.)', unit: 'cm', answer: () => { const R = robotStats()?.robot; return R ? Math.hypot(R.x, R.z) : 100; }, tol: 0.08, why: 'Enkoder ölçümü ±1 darbe (~1 cm) hassastır; fren ve kayma birkaç cm ekler.' },
      { kind: 'predict', text: '`fark` düzeltmesini silersen (iki motora sabit 170 PWM) ne olur?', options: ['Robot yine dümdüz gider', 'Hafif yay çizer, hedefte yana kaymış olur', 'Robot durur', 'Darbe sayılmaz'], answer: 1, why: 'Motorlar arasındaki küçük fark açısal hata biriktirir; P düzeltmesi bu hatayı her an sıfıra çeker.' },
      { kind: 'calc', text: 'Tekerlek açıklığı **13 cm**. Yerinde **180°** dönmek için her tekerlek kaç cm yol almalı?', unit: 'cm', answer: 20.42, tol: 0.03, why: 'Yay = π · 13 · 180/360 = 20,4 cm ≈ 19,7 darbe.' },
    ],
    quiz: [
      { q: 'Kesmede değişen sayaç değişkeni nasıl tanımlanmalı?', options: ['const', 'volatile', 'static', 'String'], answer: 1, explain: 'volatile, derleyicinin değeri yazmaçta saklayıp eskisini okumasını engeller.' },
      { q: '20 delikli diskte bir darbe Ø6,6 cm tekerlekte ne kadar yol?', options: ['0,33 cm', '1,04 cm', '3,3 cm', '6,6 cm'], answer: 1, explain: 'π·6,6/20 ≈ 1,04 cm.' },
      { q: 'Robot hedefte hep birkaç cm fazla gidiyor. İlk çözüm?', options: ['Hedefe yaklaşınca yavaşla / kısa fren', 'Daha hızlı git', 'Kesmeyi kapat', 'delay ekle'], answer: 0, explain: 'Robotun ataleti motor kesildikten sonra da yol aldırır; yavaşlama ve ters kısa fren bunu azaltır.' },
    ],
    summary: ['Darbe × (π·d / delik) = yol.', 'Kesme + volatile sayaç: darbe kaçmaz.', 'İki tekerleğin farkıyla P düzeltme → düz gidiş; zıt yön → yerinde dönüş.'],
    further: 'Robotu 50 cm kenarlı bir **kare** çizdir (4 × ileri + 90° dön). Başlangıç noktasına ne kadar yakın döndüğünü ölç.',
  },

  // ------------------------------------------------------------------ 20.3 PID çizgi
  {
    id: 'l20-pid',
    level: 20,
    title: '20.3 PID ile çizgi takibi',
    tagline: 'Zikzak değil, akıcı viraj: P, I ve D',
    duration: '45 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', "5'li analog çizgi sensörü"],
    goals: ['5 sensörden çizginin konumunu (ağırlıklı ortalama) hesaplamak', 'P, I, D terimlerinin etkisini gözlemek', 'Kp ve Kd’yi deneyerek S-virajı bitirmek'],
    theory: [
      { h: 'Açma-kapama yerine oransal' },
      { p: '12.5’teki iki sensörlü robot yalnızca “sol/sağ” bilir: hep tam dönüş yapar, **zikzak** çizer. Beş analog sensör çizginin **ne kadar** kaydığını söyler. Konum, sensör okumalarının ağırlıklı ortalamasıdır: **konum = Σ vᵢ·(i−2)·1000 / Σ vᵢ** → −2000 (çok solda) … +2000 (çok sağda).' },
      { h: 'PID' },
      { p: '**Hata** e = konum (hedef 0). Düzeltme **u = Kp·e + Ki·Σe + Kd·Δe**. Sol motor = taban + u, sağ motor = taban − u.' },
      { table: { head: ['Terim', 'Ne yapar', 'Fazlası'], rows: [['P (Kp)', 'Hatayla orantılı döner', 'Salınım (zikzak)'], ['I (Ki)', 'Kalıcı kaymayı siler', 'Yavaş, büyük salınım'], ['D (Kd)', 'Hatanın değişimine karşı koyar: sönüm', 'Gürültüye aşırı tepki']] } },
      { fig: plot({ series: [{ fn: (t) => Math.exp(-t * 1.2) * Math.cos(t * 4), label: 'sadece P', color: '#f59e0b' }, { fn: (t) => Math.exp(-t * 3), label: 'P + D', color: '#22c55e' }], x0: 0, x1: 3, y0: -0.8, y1: 1.05, xlabel: 'zaman (s)', ylabel: 'hata' }) },
      { h: 'Ayar yöntemi (elle)' },
      { p: '1) Ki = Kd = 0, Kp’yi robot çizgiyi izleyip hafif salınana kadar artır. 2) Kd’yi salınım sönene kadar artır. 3) Gerekirse küçük Ki. 4) Taban hızı artır, gerekirse tekrarla. Çizgi izleyende genellikle **PD** yeterlidir.' },
      { box: 'mistake', text: 'Çizgi tamamen kaybolunca Σvᵢ ≈ 0 olur ve konum anlamsızlaşır. Kod bu durumda **son görülen yöne** sert döner (sonKonum).' },
    ],
    setup: () => withProjectCode('PID çizgi', PID_STUB),
    setupText: "5'li sensör dizisi A0–A4’e bağlı. Kod PID çatısını içeriyor ama **Kp = Ki = Kd = 0**: robot düz gider.",
    world: { robot: 'scurve' },
    steps: [
      { text: 'Robot dünyasında **S-viraj** pistini seç ve başlat. Kazançlar sıfır: robot ilk virajda çizgiyi kaçırır (en az 30 cm yol).', check: () => onTrack('scurve') && (robotStats()?.distance ?? 0) > 30, why: 'u = 0 → iki motor eşit: robot çizgiyi umursamaz.' },
      { kind: 'predict', text: 'Yalnızca **Kp = 0,2** verirsen (Kd = 0) robot nasıl gider?', options: ['Kusursuz izler', 'Çizgiyi izler ama sağa sola salınır', 'Hiç dönmez', 'Geri gider'], answer: 1, why: 'Büyük P sönümsüz bir yay gibidir: her düzeltmede hedefi aşar.' },
      { text: '**Kod görevi:** Kp ve Kd’yi ayarla; robot **S-virajın sonundaki hedefe** ulaşsın. (Başlangıç için Kp ≈ 0,07, Kd ≈ 0,9.)', code: true, solution: ROBOT_CODE.pidLine, check: (x) => onTrack('scurve') && !!robotStats()?.goal && noError(x), why: 'P virajı yakalar, D salınımı söndürür; çizgi ortada kalır, robot hız kesmeden döner.' },
      { kind: 'calc', text: 'Sensör okumaları (beyaz 100 çıkarılmış): v = **[0, 0, 400, 400, 0]**. Konum kaç? (konum = Σ vᵢ·(i−2)·1000 / Σ vᵢ)', unit: '', answer: 500, tol: 0.01, why: '(400·0 + 400·1000) / 800 = 500: çizgi ortanın yarım sensör sağında.' },
    ],
    quiz: [
      { q: 'Robot çizgiyi izliyor ama sürekli salınıyor. Ne yaparsın?', options: ['Kp’yi artır', 'Kd’yi artır', 'Ki’yi artır', 'Taban hızı artır'], answer: 1, explain: 'D terimi hatanın değişimine karşı koyar: sönüm ekler.' },
      { q: 'I terimi en çok hangi durumda işe yarar?', options: ['Kalıcı bir sapma varsa (ör. bir motor zayıf)', 'Gürültülü sensörde', 'Çizgi kaybolunca', 'Hiçbir zaman'], answer: 0, explain: 'İntegral küçük ama sürekli hatayı biriktirip giderir.' },
      { q: 'Neden analog 5’li dizi iki dijital sensörden iyidir?', options: ['Daha ucuz', 'Hatanın büyüklüğünü de verir', 'Kod gerektirmez', 'Işık istemez'], answer: 1, explain: 'Oransal kontrol için hatanın büyüklüğü gerekir.' },
    ],
    summary: ['Konum = ağırlıklı ortalama (−2000…+2000).', 'u = Kp·e + Ki·Σe + Kd·Δe; sol = taban + u, sağ = taban − u.', 'Önce P, sonra D; çizgi izleyende PD çoğu zaman yeter.'],
    further: 'Robot dünyasında **🏁 yarış** modunda S-viraj için en iyi süreni kaydet; taban hızı 150 → 200 yapıp Kd’yi yeniden ayarla.',
  },

  // ------------------------------------------------------------------ 20.4 robot kol
  {
    id: 'l20-kol',
    level: 20,
    title: '20.4 Robot kol: ileri ve ters kinematik',
    tagline: 'Açılardan konuma, konumdan açılara',
    duration: '45 dk',
    parts: ['Arduino Uno', '4 × SG90 servo (taban, omuz, dirsek, kıskaç)', '5 V 2 A besleme'],
    goals: ['İki eklemli düzlemsel kolun ucunu (ileri kinematik) hesaplamak', 'Kosinüs teoremiyle ters kinematik çözmek', 'Kodla küp alıp kutuya bırakmak'],
    theory: [
      { h: 'Eklemler ve uzuvlar' },
      { p: 'Kolumuzda **taban** (dikey eksende döner), **omuz** ve **dirsek** (düşey düzlemde) ile **kıskaç** var. Uzunluklar: omuz yüksekliği H₀ = 7,5 cm, üst kol L₁ = 10,5 cm, ön kol L₂ = 10 cm, kıskaç L₃ = 5,5 cm.' },
      { h: 'İleri kinematik' },
      { p: 'Açılardan uca: düzlemde **r = L₁·cos θ₁ + L₂·cos(θ₁+θ₂)**, **h = H₀ + L₁·sin θ₁ + L₂·sin(θ₁+θ₂)**. Taban açısı φ ile **x = r·cos φ, z = r·sin φ**. Tek çözüm vardır.' },
      { fig: sketch(`${sym.wire([[60, 140], [60, 110], [150, 60], [250, 100]])}${sym.dot(60, 110)}${sym.dot(150, 60)}${sym.dot(250, 100)}${sym.text(95, 75, 'L₁')}${sym.text(205, 70, 'L₂')}${sym.text(72, 128, 'θ₁', 'sk-t', 'start')}${sym.text(160, 82, 'θ₂', 'sk-t', 'start')}${sym.text(300, 104, 'uç (r, h)')}`, 380, 160) },
      { h: 'Ters kinematik' },
      { p: 'Uçtan açılara: hedefe uzaklık **d² = r² + (h − H₀)²**. Kosinüs teoremi: **cos θ₂ = (d² − L₁² − L₂²) / (2·L₁·L₂)**. Sonra θ₁ = atan2(h − H₀, r) − atan2(L₂·sin θ₂, L₁ + L₂·cos θ₂). |cos θ₂| > 1 ise hedef **erişilemez**. Genellikle iki çözüm (dirsek yukarı/aşağı) vardır; kod birini seçer.' },
      { table: { head: ['Hedef', 'Durum'], rows: [['d < |L₁ − L₂|', 'çok yakın: erişilemez'], ['d > L₁ + L₂', 'çok uzak: erişilemez'], ['arada', 'iki çözüm']] } },
      { box: 'tip', text: 'Servolar ani konum değişiminde çok akım çeker ve kol sallanır. Kodda hedefe **küçük adımlarla** (ör. 2°/20 ms) gitmek hem besleme çökmesini hem küpün kaymasını önler.' },
    ],
    setup: () => project('Robot kol: ters'),
    setupText: 'Robot kol hazır: servolar taban 3, omuz 5, dirsek 6, kıskaç 9. Kod küplerin konumlarını biliyor ve ters kinematikle taşıyor.',
    world: { robot: 'arm' },
    steps: [
      { kind: 'calc', text: 'θ₁ = 90°, θ₂ = −90° (L₁ = 10,5, L₂ = 10). Uç tabandan kaç cm **uzakta** (r)?', unit: 'cm', answer: 10, tol: 0.02, why: 'r = 10,5·cos 90° + 10·cos 0° = 0 + 10 = 10 cm; h = 7,5 + 10,5 = 18 cm.' },
      { text: 'Robot dünyasında **Robot kol** sahnesini aç ve kodu çalıştır. Kol en az **bir küpü** hedef kutuya bıraksın.', check: () => onTrack('arm') && (robotStats()?.placed ?? 0) >= 1, why: 'Kod her küp için: üstüne git → in → kıskaç kapa → kalk → kutunun üstüne git → bırak.' },
      { kind: 'predict', text: 'Hedef tabandan **30 cm** uzakta (L₁ + L₂ = 20,5). Ters kinematik ne döner?', options: ['İki çözüm', 'Tek çözüm', 'Çözüm yok (erişilemez)', 'Sonsuz çözüm'], answer: 2, why: 'd > L₁ + L₂ → cos θ₂ < −1… aralık dışı: kol uzansa da yetişemez.' },
      { text: 'Görev tamamlansın: **tüm küpler** kutularda.', check: () => onTrack('arm') && !!robotStats()?.goal, why: 'Ters kinematik + adım adım hareket + kıskaç zamanlaması: endüstriyel “al-bırak” döngüsünün özü.' },
    ],
    quiz: [
      { q: 'İleri kinematik neyi hesaplar?', options: ['Açılardan uç konumunu', 'Konumdan açıları', 'Servo akımını', 'Kol ağırlığını'], answer: 0, explain: 'İleri: eklem açıları → uç; ters: uç → eklem açıları.' },
      { q: 'cos θ₂ = 1,3 çıktı. Anlamı?', options: ['Dirsek yukarı çözüm', 'Hedef erişilemez', 'Servo ters takılı', 'Hesap doğru'], answer: 1, explain: 'Kosinüs [−1, 1] dışında olamaz: hedef kolun çalışma alanı dışında.' },
    ],
    summary: ['İleri kinematik: açılar → (r, h) → (x, z).', 'Ters kinematik: kosinüs teoremi + atan2; erişilebilirlik kontrolü.', 'Servoları küçük adımlarla sür.'],
    further: 'Joystick ile robot kol projesini aç; elle bir küp taşı ve kodun ters kinematikle ne kadar daha hızlı olduğunu karşılaştır.',
  },

  // ------------------------------------------------------------------ 20.5 denge
  {
    id: 'l20-denge',
    level: 20,
    title: '20.5 Denge robotu (ters sarkaç)',
    tagline: 'Düşmek üzereyken altına koş',
    duration: '45 dk',
    parts: ['Arduino Uno', 'MPU6050', 'L298N', '2 × TT motor', '7,4 V pil'],
    goals: ['Ters sarkacın neden kararsız olduğunu anlamak', 'Eğim açısı ve açısal hızla PD kontrol kurmak', 'Robotu 30 s ayakta tutmak'],
    theory: [
      { h: 'Kararsız denge' },
      { p: 'Normal sarkaç aşağı asılıdır: itince geri döner (**kararlı**). Denge robotunun ağırlık merkezi tekerlek eksenin **üstündedir**: en küçük eğim yerçekimi torkunu büyütür, açı üstel olarak artar (**kararsız**). Robotun ayakta kalması için tekerlekler gövdenin **altına koşmalıdır**.' },
      { h: 'Ölçüm: MPU6050' },
      { p: 'İvmeölçer yerçekimi yönünden **açıyı**, jiroskop **açısal hızı** verir. İvmeölçer titreşimde gürültülü, jiroskop zamanla kayar; **tamamlayıcı filtre** ikisini birleştirir: **açı = 0,98·(açı + ω·dt) + 0,02·ivme_açısı**.' },
      { h: 'PD kontrol' },
      { p: '**u = Kp·açı + Kd·ω**. P, devrilme yönüne doğru sürer; D, açısal hıza karşı koyarak salınımı söndürür. Kp çok küçükse robot devrilir, çok büyükse titrer. Konumda kaymayı azaltmak için tekerlek hızından küçük bir terim eklenebilir.' },
      { table: { head: ['Belirti', 'Neden', 'Çare'], rows: [['Yavaşça devriliyor', 'Kp düşük', 'Kp ↑'], ['Hızlı titreşim', 'Kp yüksek / Kd yüksek', 'Kd ↓ ya da Kp ↓'], ['Sallanarak devriliyor', 'Kd düşük', 'Kd ↑'], ['Bir yöne kayıp gidiyor', 'denge açısı kaymış', 'açı ofsetini düzelt']] } },
      { box: 'warn', text: 'Kontrol döngüsü hızlı ve **düzenli** olmalı (≥ 100 Hz). `delay(100)` gibi uzun beklemeler denge robotunu kesinlikle devirir.' },
    ],
    setup: () => withProjectCode('Denge robotu', BAL_STUB),
    setupText: 'Denge robotu hazır: MPU6050 I2C’de, motorlar L298N’de. Kodun PID çatısı var ama **Kp = Kd = 0**: robot devrilir.',
    world: { robot: 'balance' },
    steps: [
      { text: 'Robot dünyasında **Denge** sahnesini aç ve başlat. Kazançlar sıfır: robot devrilecek.', check: () => onTrack('balance') && !!robotStats()?.fallen, why: 'u = 0: hiçbir düzeltme yok, yerçekimi torku eğimi büyütür.' },
      { kind: 'predict', text: 'Yalnızca Kp verirsen (Kd = 0) ne olur?', options: ['Kusursuz durur', 'Giderek büyüyen salınımla devrilir', 'Hiç hareket etmez', 'Geri geri gider'], answer: 1, why: 'Sönüm olmadan her düzeltme hedefi aşar; salınım büyür.' },
      { text: '**Kod görevi:** Kp ve Kd’yi ayarla; robot **30 saniye** devrilmeden dursun.', code: true, solution: ROBOT_CODE.balance, check: (x) => onTrack('balance') && (robotStats()?.upright ?? 0) >= 30 && !robotStats()?.fallen && noError(x), why: 'P devrilmeye karşı koşar, D açısal hızı söndürür: gövde dikey çevresinde küçük salınımlarla kalır.' },
      { kind: 'calc', text: 'Tamamlayıcı filtre: önceki açı **2,0°**, jiroskop **10 °/s**, dt = **0,01 s**, ivmeölçer açısı **3,0°**. Yeni açı? (0,98 / 0,02)', unit: '°', answer: 2.118, tol: 0.01, why: '0,98·(2,0 + 10·0,01) + 0,02·3,0 = 2,058 + 0,06 = 2,118°. Jiroskop kısa vadeyi, ivmeölçer uzun vadeyi taşır.' },
    ],
    quiz: [
      { q: 'Denge robotu neden kendi başına durmaz?', options: ['Ağırlık merkezi tekerlek ekseninin üstünde: kararsız', 'Motorlar zayıf', 'MPU yanlış', 'Pil ağır'], answer: 0, explain: 'Ters sarkaç: küçük eğimi yerçekimi büyütür.' },
      { q: 'Tamamlayıcı filtre neyi birleştirir?', options: ['İki motoru', 'Jiroskop (kısa vade) ve ivmeölçer (uzun vade)', 'PWM ve yön', 'P ve D'], answer: 1, explain: 'Jiroskop kısa sürede doğru ama kayar; ivmeölçer uzun vadede doğru ama gürültülü.' },
    ],
    summary: ['Ters sarkaç kararsızdır: tekerlekler altına koşmalı.', 'Açı: tamamlayıcı filtre (0,98 jiro + 0,02 ivme).', 'u = Kp·açı + Kd·ω; hızlı ve düzenli döngü şart.'],
    further: 'Robotun 1 m ileri gidip geri dönmesi için hedef açıyı küçük bir eğim (ör. 1–2°) yap: denge robotları böyle yürür.',
  },

  // ------------------------------------------------------------------ 20.6 sumo
  {
    id: 'l20-sumo',
    level: 20,
    title: '20.6 Sumo stratejisi',
    tagline: 'Ara → saldır → kenardan kaç',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × TCRT5000 (kenar)', 'HC-SR04 (rakip)'],
    goals: ['Sumo kurallarını ve fiziğini (sürtünme, kütle, itiş) bilmek', 'Durum makinesiyle strateji yazmak', 'Rakibi 2 raunt yenmek'],
    theory: [
      { h: 'Ring ve kurallar' },
      { p: 'Mini sumo: **77 cm** çaplı siyah ring, kenarında **beyaz** şerit. Robotlar en fazla 10 × 10 cm ve **500 g**. Ringin dışına ilk çıkan (ya da itilen) raundu kaybeder. 3 rauntta 2 alan kazanır.' },
      { h: 'İtişmenin fiziği' },
      { p: 'İki robot burun buruna itiştiğinde kazanan, yere daha çok **sürtünme kuvveti** (F = μ·m·g) aktarandır. Kütle ve lastik tutuşu belirleyicidir; motor torku tekerleği kaydıracak kadar fazlaysa fazlası boşa gider. Rampalı (eğik) ön kalkan rakibi hafifçe kaldırıp onun sürtünmesini azaltır.' },
      { h: 'Durum makinesi' },
      { table: { head: ['Durum', 'Ne yapar', 'Geçiş'], rows: [['ARA', 'Yerinde dön', 'sonar < 40 cm → SALDIR'], ['SALDIR', 'Tam gaz ileri', 'rakip kayboldu → ARA'], ['KAÇ', 'Geri + dön', 'kenar sensörü beyaz → (her durumdan) KAÇ']] } },
      { p: '**Kenar kontrolü önceliklidir**: her döngüde önce TCRT5000’lere bakılır. Beyaz görülürse rakip ne kadar yakın olursa olsun önce geri çekilinir.' },
      { box: 'tip', text: 'Raunt başında 5 s bekleme kuralı vardır (gerçekte). Robot dünyası raunt arası robotları yeniden dizer; HUD’da skor ve durum görünür.' },
    ],
    setup: () => project('Mini sumo'),
    setupText: 'Sumo robotu hazır: kenar sensörleri pin 2 ve 3, HC-SR04 TRIG 11 / ECHO 12. Kod ara–saldır–kaç durum makinesi.',
    world: { robot: 'sumo' },
    steps: [
      { kind: 'calc', text: 'Robot **0,5 kg**, lastik–ring sürtünmesi μ = **0,8**. Yere aktarabileceği en büyük itiş kuvveti kaç N? (g = 9,81)', unit: 'N', answer: 3.92, tol: 0.03, why: 'F = μ·m·g = 0,8 · 0,5 · 9,81 ≈ 3,9 N. Motorlar daha fazlasını verse tekerlek kayar.' },
      { text: 'Robot dünyasında **Sumo ringi**ni aç ve başlat. Robotun en az **bir raunt** kazansın.', check: () => onTrack('sumo') && (robotStats()?.sumo?.wins ?? 0) >= 1, why: 'Ara → rakibi sonarla bul → tam gaz it; kenara gelince geri çekil.' },
      { kind: 'predict', text: 'Kodda kenar kontrolünü **saldırı kontrolünden sonra** yaparsan ne olur?', options: ['Daha çok kazanır', 'Rakibi iterken kendisi de ringden çıkabilir', 'Fark etmez', 'Rakibi göremez'], answer: 1, why: 'Saldırı durumunda kenar görülse bile tam gaz devam eder: iki robot birlikte düşer, ilk dokunan kaybeder.' },
      { text: 'Maçı kazan: **2 raunt**.', check: () => onTrack('sumo') && (robotStats()?.sumo?.wins ?? 0) >= 2, why: 'Strateji + kenar önceliği + itiş fiziği.' },
    ],
    quiz: [
      { q: 'Sumoda kenar sensörü kontrolü neden en önce yapılır?', options: ['Daha hızlı olduğu için', 'Ringden çıkmak raundu kaybettirir; her durumdan önemli', 'Sonar yavaş olduğu için', 'Kural gereği'], answer: 1, explain: 'Güvenlik koşulu her zaman stratejinin önündedir.' },
      { q: 'İtişmede kazananı en çok ne belirler?', options: ['LED sayısı', 'Yere aktarılan sürtünme kuvveti (μ·m·g)', 'Kodun uzunluğu', 'Sonar menzili'], answer: 1, explain: 'Tekerlek kaymadıkça itiş = sürtünme sınırına kadar motor kuvveti.' },
    ],
    summary: ['F_max = μ·m·g: kütle ve lastik kazanır.', 'Ara → saldır → kaç durum makinesi.', 'Kenar kontrolü her şeyden önce.'],
    further: 'Robot dünyasında rakip seviyesini **zor** yap. Arama yönünü rakibin son görüldüğü yöne çevirmek kazanma oranını artırıyor mu?',
  },

  // ------------------------------------------------------------------ 20.7 çizgi labirenti
  {
    id: 'l20-labirent',
    level: 20,
    title: '20.7 Çizgi labirenti ve karar verme',
    tagline: 'Kavşağı tanı, kuralı uygula, çıkmazdan dön',
    duration: '45 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', "5'li analog çizgi sensörü"],
    goals: ['Sensör desenlerinden kavşak türünü (T, +, köşe, çıkmaz) tanımak', 'Sol el kuralını durum makinesi olarak kodlamak', 'Sensör–tekerlek uzaklığını hesaba katarak dönmek'],
    theory: [
      { h: 'Kavşaklar sensörde nasıl görünür?' },
      { p: '5’li dizinin ortası (S3) çizgiyi izlerken kenar sensörleri (S1 solda, S5 sağda) yalnızca **yan bir yol** gelince siyah görür. Ortası da siyahken S1 siyahsa solda yol var; S5 siyahsa sağda. Kavşağı geçince ortası hâlâ siyahsa **düz** yol da vardır. Hiçbir sensör siyah değilse **çıkmaz yol**.' },
      { table: { head: ['Desen (S1…S5)', 'Anlamı'], rows: [['□□■□□', 'Düz çizgi: izle'], ['■■■□□', 'Solda yol (sol köşe ya da sol T)'], ['□□■■■', 'Sağda yol'], ['■■■■■', 'T ya da + kavşak'], ['□□□□□', 'Çıkmaz (ya da bitiş/boşluk)']] } },
      { box: 'mistake', text: 'Robot çizgide hafifçe salınırken bir kenar sensörü tek başına siyah görebilir. Kavşak saymak için **ortası da** siyah olmalı; yoksa robot her salınımda “kavşak” sanar.' },
      { h: 'Sensör tekerleklerden önde' },
      { p: 'Dizi, tekerlek ekseninin **9 cm önünde**. Kavşağı gördüğün anda dönersen robot yolun 9 cm gerisinde döner ve yeni yolu ıskalar. Önce **t = d / v** kadar ileri git (9 cm, 35 cm/s → ~0,26 s), sonra yerinde dön; dönüşü, ortadaki sensör yeni çizgiyi bulunca bitir.' },
      { h: 'Sol el kuralı' },
      { p: 'Sol elini duvara (çizgiye) koyup yürüyen biri, labirentte **döngü yoksa** mutlaka çıkışa varır. Kavşakta öncelik: **sol > düz > sağ**; çıkmazda **geri dön**. Robotun kararları kısa bir durum makinesidir: İZLE → (kavşak) → İLERLE → KARAR → DÖN → İZLE.' },
      { box: 'tip', text: 'Robot dünyasında **📈 Telemetri**’yi aç: kavşakta sol/sağ motor gerilimlerinin ters işaretli olduğu yerler dönüşlerdir; çizgi konumu grafiği izlemenin ne kadar düzgün olduğunu gösterir.' },
    ],
    setup: () => withProjectCode('Çizgi labirenti', ROBOT_CODE.pidLine),
    setupText: "Çizgi labirenti robotu kurulu ama kodu yalnızca **PID çizgi izleme** yapıyor: kavşakta karar vermiyor.",
    world: { robot: 'linemaze' },
    steps: [
      { text: 'Robot dünyasında **Çizgi labirenti** pistini seç ve başlat. Robot çizgiyi izler ama ilk kavşakta karar veremez (en az 40 cm yol).', check: () => onTrack('linemaze') && (robotStats()?.distance ?? 0) > 40, why: 'PID yalnızca “çizginin neresindeyim” der; kavşakta hangi yola gideceğini söylemez.' },
      { kind: 'predict', text: 'Robot bir **T kavşağına** (sol ve sağ yol var, düz yok) geldi. Sol el kuralına göre ne yapar?', options: ['Sağa döner', 'Sola döner', 'Düz gider', 'Geri döner'], answer: 1, why: 'Öncelik sol > düz > sağ: sol yol varsa her zaman sola.' },
      { kind: 'calc', text: 'Dizi tekerleklerin **9 cm** önünde, robot **35 cm/s** gidiyor. Kavşağı görünce dönmeden önce kaç saniye ilerlemeli?', unit: 's', answer: 0.257, tol: 0.06, why: 't = d / v = 9 / 35 ≈ 0,26 s: tekerlekler kavşağın üstüne gelir, robot yerinde dönünce dizi yeni yolun üstüne düşer.' },
      { text: '**Kod görevi:** kavşakları tanı ve sol el kuralını uygula; robot labirentin **bitişine** (sağ alttaki daire) varsın.', code: true, solution: ROBOT_CODE.lineMaze, check: (x) => onTrack('linemaze') && !!robotStats()?.goal && noError(x), why: 'Kenar + orta sensörle kavşağı tanı, tekerlekler kavşağa gelene dek ilerle, sol > düz > sağ, çıkmazda dön.' },
      { kind: 'predict', text: 'Sol el kuralı hangi labirentte **çıkışı bulamayabilir**?', options: ['Çok uzun koridorlu', 'Hedef, döngü içindeki bir “ada”da ise', 'Sağa dönüşü çok olan', 'Çizgisi kalın olan'], answer: 1, why: 'Döngüsü olan labirentte duvarı izleyen robot adanın çevresini dolaşır, ortadaki hedefe hiç ulaşamaz. O zaman haritalama (ör. Trémaux, flood fill) gerekir.' },
    ],
    quiz: [
      { q: 'Kavşak tespitinde neden yalnızca S1’in siyah görmesi yetmez?', options: ['S1 bozuk olabilir', 'Çizgi izlerken salınımda S1 tek başına siyah görebilir', 'S1 analog değildir', 'Kural öyle'], answer: 1, explain: 'Orta sensörün de siyah olması, gerçekten yan yol olduğunu doğrular.' },
      { q: 'Dönüş ne zaman bitirilmeli?', options: ['Sabit 500 ms sonra', 'Ortadaki sensör yeni çizgiyi bulunca', 'Enkoder 20 darbe sayınca', 'Hiç'], answer: 1, explain: 'Sabit süre pil gerilimine ve zemine bağlıdır; sensör geri bildirimi her koşulda doğru açıda durdurur.' },
      { q: 'İlk turda kaydedilen dönüş dizisi “S B L” (sağ, geri, sol) bir çıkmaza girip dönmeyi gösterir. Kısa yolda bu üçlü neye indirgenir?', options: ['L', 'S', 'B (geri)', 'R’den sonra L'], answer: 2, explain: 'Sağ + 180° + sol = 180°: kısa yolda bu kavşakta geri dönülür, yani o dal hiç ziyaret edilmez. (Klasik kısa yol kuralları: LBR→B, LBS→R, SBL→R, SBS→B, RBL→B, LBL→S.)' },
    ],
    summary: ['Kavşak = orta + kenar sensörü siyah; çıkmaz = hepsi beyaz.', 'Önce sensör–tekerlek uzaklığı kadar ilerle, sonra dön.', 'Sol el kuralı: sol > düz > sağ, çıkmazda geri; döngüsüz labirentte çıkışı garanti eder.'],
    further: 'İlk geçişte her kavşaktaki kararı bir diziye kaydet (L, S, R, B) ve kısa yol kurallarıyla sadeleştir; ikinci turda robot çıkmazlara hiç girmeden bitişe gitsin.',
  },
  {
    id: 'l20-engel',
    level: 20,
    title: '20.8 Çizgide engel: dolaş ve geri dön',
    tagline: 'İki sensörü birleştir: çizgiyi izle, engeli sonarla gör, rotayı geçici olarak değiştir',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × TCRT5000', 'HC-SR04'],
    goals: ['Bir davranıştan (çizgi izleme) diğerine (dolaşma) geçen durum makinesi kurmak', 'Sonarı ana döngüyü yavaşlatmadan, belli aralıklarla ölçmek', 'Zamanlı manevrayı sensör geri bildirimiyle bitirmek'],
    theory: [
      { h: 'İki davranış, bir öncelik' },
      { p: 'Robot normalde **çizgi izler**. Sonar önde **18 cm**’den yakın bir engel gördüğünde bu davranış durur, **dolaşma** devralır; dolaşma çizgiyi yeniden bulunca biter ve izleme kaldığı yerden sürer. Bu, robotikte “**katmanlı davranış**” (subsumption) fikrinin en basit hâlidir: güvenlik davranışı her zaman önceliklidir.' },
      { h: 'Sonarı ne sıklıkla ölçmeli?' },
      { p: '`pulseIn()` yankıyı beklerken programı durdurur: 1 m için ~6 ms, yankı gelmezse çok daha uzun. Çizgi izleme ~500 kez/s karar vermeli; sonarı **her 40 ms’de bir** (`millis()` ile) ölçmek ikisini dengeler. 45 cm/s hızla 40 ms’de robot yalnızca **1,8 cm** ilerler.' },
      { table: { head: ['Adım', 'Komut', 'Neden'], rows: [['1', 'dur, sağa 90°', 'çizgiden yana çık'], ['2', '~30 cm ileri', 'kutu + gövde payı kadar uzaklaş'], ['3', 'sola 90°, ~60 cm ileri', 'kutunun yanından geç'], ['4', 'sola 90°, çizgiyi görene dek ileri', 'çizgiye geri dön (süre değil sensör)'], ['5', 'sağa dön, sensör çizgiyi görene dek', 'çizgi yönüne hizalan']] } },
      { box: 'mistake', text: 'Bütün dolaşmayı süreyle yapmak: pil gerilimi düşünce aynı `delay` daha kısa yol demektir ve robot çizgiyi ıskalar. Kutunun çevresindeki ilk adımlar süreyle olabilir, ama **dönüşün sonu** her zaman sensörle bitmeli.' },
      { box: 'tip', text: 'Robot dünyasında **İzi göster** açıkken üstten bak: dolaşmanın dikdörtgen izini ve çizgiye nerede döndüğünü görürsün. Tur sayacı, kısa bir dolaşmadan dönünce aradaki yolu da sayar.' },
    ],
    setup: () => withProjectCode('Çizgide engel', ROBOT_CODE.line),
    setupText: 'Robotta iki çizgi sensörü ve önde bir HC-SR04 var, ama kod yalnızca **çizgiyi izliyor**: sonarı hiç okumuyor.',
    world: { robot: 'lineblock' },
    steps: [
      { text: 'Robot dünyasında **Çizgide engel** pistini seç ve başlat: robot çizgiyi izler ve kutuya **çarpar**.', check: () => onTrack('lineblock') && (robotStats()?.collisions ?? 0) > 0, why: 'Çizgi sensörleri yalnızca yere bakar; öndeki kutuyu ancak sonar görebilir.' },
      { kind: 'calc', text: 'Robot **45 cm/s** hızla gidiyor, sonar **40 ms**’de bir ölçülüyor. İki ölçüm arasında robot en çok kaç cm ilerler?', unit: 'cm', answer: 1.8, tol: 0.1, why: '45 cm/s × 0,04 s = 1,8 cm: 18 cm’lik eşiğin yanında önemsiz.' },
      { kind: 'predict', text: 'Dolaşmanın son adımını “sağa 260 ms dön” diye **sabit süreyle** yazarsan pil yarıya indiğinde ne olur?', options: ['Hiçbir şey değişmez', 'Robot daha az döner, çizgiye çapraz kalır ve izlemeyi kaybedebilir', 'Robot daha fazla döner', 'Sonar bozulur'], answer: 1, why: 'Düşük gerilimde motor daha yavaş döner: aynı süre daha küçük açı demektir. Sensörle bitirmek bunu düzeltir.' },
      { text: '**Kod görevi:** sonarı ölç, engeli görünce etrafından dolaş, çizgiye dön; robot **çarpmadan bir tur** atsın.', code: true, solution: ROBOT_CODE.lineBlock, check: (x) => onTrack('lineblock') && (robotStats()?.laps ?? 0) >= 1 && robotStats()?.collisions === 0 && noError(x), why: 'Durum makinesi: İZLE → (engel) → DOLAŞ → (çizgi bulundu) → HİZALAN → İZLE.' },
    ],
    quiz: [
      { q: 'Sonarı neden her döngüde değil, 40 ms’de bir ölçeriz?', options: ['Sonar bozulur', 'pulseIn() programı bekletir; çizgi izleme yavaşlar', 'Daha doğru ölçer', 'Kütüphane öyle ister'], answer: 1, explain: 'Yankı beklenirken çizgi sensörleri okunmaz; seyrek ölçüm iki işi dengeler.' },
      { q: 'Dolaşma sırasında robotun kutudan ne kadar uzaklaşması gerekir?', options: ['Kutunun yarısı kadar', 'Kutunun yarı genişliği + robotun yarı genişliği + pay', 'Hiç', 'Pistin yarısı'], answer: 1, explain: 'Robotun gövdesi de bir genişliğe sahiptir; yalnızca merkezini düşünürsen köşeye sürtersin.' },
      { q: 'Bu yapıya robotikte ne ad verilir?', options: ['PID', 'Katmanlı (öncelikli) davranışlar', 'Ters kinematik', 'Kalman filtresi'], answer: 1, explain: 'Brooks’un subsumption mimarisi: üst katman (engelden kaçma) gerektiğinde alttakini (çizgi izleme) bastırır.' },
    ],
    summary: ['Öncelikli davranış: engel varsa dolaş, yoksa çizgiyi izle.', 'Sonarı millis() ile aralıklı ölç; pulseIn() bekletir.', 'Zamanlı manevra kabaca yeter; bitişi sensörle yap.'],
    further: 'Dolaşmayı süre yerine sonarla yap: kutunun yanından geçerken sonarı servoyla yana çevir ve kutu “bitene” kadar ilerle; farklı boyutlu kutularda da çalışsın.',
  },
  {
    id: 'l20-koridor',
    level: 20,
    title: '20.9 Koridorun ortası: iki sensörle PD',
    tagline: 'Hatayı iki ölçümün farkından kur, D terimiyle salınımı söndür',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '3 × HC-SR04'],
    goals: ['Hatayı iki sensörün farkı olarak tanımlamak (referans gerektirmez)', 'P teriminin salınıma, D teriminin sönüme etkisini görmek', 'Türevin birimini (cm/ms) ve kazancın büyüklüğünü ilişkilendirmek', 'Düzeltmeyi sınırlamak (doyma) ve viraja göre hızı ayarlamak'],
    theory: [
      { h: 'Hata = sağ − sol' },
      { p: 'Robotun iki yanında birer sonar var. Koridorun tam ortasındayken iki ölçüm **eşittir**; sağ duvara yaklaştıkça sağ ölçüm azalır, sol artar. Hatayı **e = sağ − sol** diye tanımlarsak hedef her zaman **e = 0** olur: koridor genişliğini bilmek gerekmez, koridor daralsa da genişlese de ortayı bulur. Duvar takibinde ise (labirent robotu) tek sensörle “sağ duvara 20 cm” gibi sabit bir referans gerekir.' },
      { p: 'Düzeltme **u = KP·e + KD·de/dt**; motorlara **sol = hız + u**, **sağ = hız − u** gider. e < 0 (sağ duvara yakın) ise u < 0: sol tekerlek yavaşlar, robot sola döner.' },
      { h: 'P salındırır, D söndürür' },
      { p: 'Yalnızca P ile robot ortaya **geldiği anda** hâlâ açılıdır; ortayı geçer, diğer duvara yönelir: salınım. Kazanç büyüdükçe salınım hızlanır ve büyür; virajda robot duvara çarpar. **D terimi** hatanın değişim hızına bakar: duvara hızla yaklaşırken (e hızla küçülürken) daha ortaya varmadan karşı düzeltme yapar, tıpkı arabayı şeride sokarken direksiyonu erkenden toplamak gibi.' },
      { table: { head: ['Ayar', 'Davranış'], rows: [['KP = 5, KD = 0', 'hızlı ve büyük salınım, ilk virajda çarpar'], ['KP = 1,5, KD = 0', 'yumuşak ama virajda dış duvara açılır'], ['KP = 2,5, KD = 150', 'ortada, ~11 s, ortalama sapma ~6 cm']] } },
      { box: 'tip', text: 'Türevi `(hata − öncekiHata) / dt` ile **milisaniye** başına hesaplarsan değeri küçüktür (10 cm/100 ms = 0,1 cm/ms); bu yüzden KD, KP’den çok büyük bir sayı olur. Saniye başına hesaplasaydın KD 1000 kat küçük olurdu: kazancın sayısal değeri birime bağlıdır.' },
      { box: 'mistake', text: 'Düzeltmeyi sınırlamamak: duvara yakın bir anda u = 150 çıkarsa bir tekerlek geri döner ve robot yerinde döner. `constrain(u, -80, 80)` robotu her zaman ileri götürür. Virajda önde duvar yakınsa (ön sonar < 30 cm) hızı düşürmek de dönüşe zaman tanır.' },
    ],
    setup: () => withProjectCode('Koridor ortası', ROBOT_CODE.corridor.replace('KP = 2.5, KD = 150.0', 'KP = 5.0, KD = 0.0')),
    setupText: 'Robotta ön, sağ ve sol HC-SR04 var; kod PD denetimini kuruyor ama kazançlar kötü: **KP = 5, KD = 0**.',
    world: { robot: 'corridor' },
    steps: [
      { text: 'Robot dünyasında **Virajlı koridor** pistini seç ve başlat: robot salınır ve duvara **çarpar**.', check: () => onTrack('corridor') && (robotStats()?.collisions ?? 0) > 0, why: 'Yalnızca büyük P: her düzeltme fazla gelir, salınım büyür ve virajda duvar yaklaşır.' },
      { kind: 'calc', text: 'Koridor **50 cm** geniş; yan sonarlar robot merkezinin **6 cm** sağında ve solunda. Robot tam ortadayken sağ sonar kaç cm ölçer?', unit: 'cm', answer: 19, tol: 0.5, why: 'Merkezden duvara 25 cm, sensör 6 cm dışarıda: 25 − 6 = 19 cm. Sol sonar da 19 cm ölçer, hata 0.' },
      { kind: 'calc', text: 'Sağ sonar **14 cm**, sol **24 cm** ölçüyor; KP = 2,5, türev 0, hız 200. `motorlar(hiz + u, hiz − u)` sol motora kaç PWM verir?', unit: 'PWM', answer: 175, tol: 0.5, why: 'e = 14 − 24 = −10, u = 2,5·(−10) = −25; sol = 200 − 25 = 175, sağ = 225: robot sola (ortaya) döner.' },
      { kind: 'predict', text: 'Robot sağ duvardan ortaya doğru **hızla** geliyor (e her ölçümde büyüyor). D terimi ne yapar?', options: ['Hiçbir şey; yalnızca hataya bakar', 'Ortaya varmadan karşı yönde düzeltme başlatır, robotun ortayı aşmasını azaltır', 'Robotu hızlandırır', 'Sonarları daha sık ölçer'], answer: 1, why: 'de/dt > 0 iken KD·de/dt, P’nin tersine işaret taşır: robot ortaya yaklaşırken dönüşünü erkenden toplar.' },
      { text: '**Kod görevi:** kazançları ayarla (gerekirse hızı ve sınırı da): robot koridorun sonuna **çarpmadan** ulaşsın, ortalama sapma **7 cm’den az** olsun.', code: true, solution: ROBOT_CODE.corridor, check: (x) => { const s = robotStats(); return onTrack('corridor') && !!s?.goal && s.collisions === 0 && s.centerErr < 7 && noError(x); }, why: 'KP ~2,5 ile hata hızla düzelir, KD ~150 salınımı söndürür; ±80 sınırı robotu hep ileri götürür.' },
    ],
    quiz: [
      { q: 'Hatayı “sağ − sol” diye tanımlamanın avantajı nedir?', options: ['Daha az sensör gerekir', 'Koridor genişliğini bilmek gerekmez; hedef her zaman 0’dır', 'Sonarlar daha doğru ölçer', 'D terimine gerek kalmaz'], answer: 1, explain: 'Fark tabanlı hata, ortak değişimleri (genişlik, sensör kayması) kendiliğinden yok eder.' },
      { q: 'Yalnızca P ile robot neden salınır?', options: ['Sensör gürültüsü yüzünden', 'Ortaya vardığında hâlâ açılıdır; düzeltme ancak hata işaret değiştirince başlar', 'Motorlar eşit değildir', 'Pil zayıftır'], answer: 1, explain: 'P yalnızca konuma bakar; yönelimi (hızı) bilmez. D hızı ekler.' },
      { q: 'Türevi ms yerine saniye başına hesaplarsan KD ne olmalı?', options: ['Aynı', '1000 kat büyük', '1000 kat küçük', 'Sıfır'], answer: 2, explain: 'de/dt saniye başına 1000 kat büyük çıkar; aynı düzeltme için KD 1000 kat küçülmeli.' },
    ],
    summary: ['Hata = iki ölçümün farkı: referans gerekmez.', 'P çeker, D frenler; yalnızca P salındırır.', 'Kazancın değeri türevin birimine bağlıdır; düzeltmeyi sınırla.'],
    further: 'HUD’daki “ortadan sapma”yı KD = 0, 75, 150, 300 için karşılaştır; ardından virajda ön sonar yakınken hızı kademeli düşür (ör. hiz = 120 + 2·on) ve süreyi kısaltmayı dene.',
  },
  {
    id: 'l20-konvoy',
    level: 20,
    title: '20.10 Konvoy: PID ile takip mesafesi',
    tagline: 'Hızı aralığa göre ayarla; I kalıcı hatayı, D frenlemeyi yakalar',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × TCRT5000', 'HC-SR04'],
    goals: ['Takip mesafesi denetimini bir PID döngüsü olarak kurmak', 'Yalnız P’nin neden kalıcı hata bıraktığını görmek', 'I teriminin gereken gazı biriktirmesini ve sarmayı (windup) sınırlamak', 'D teriminin yaklaşma hızına tepki vererek çarpmayı önlemesini görmek'],
    theory: [
      { h: 'Adaptif hız sabitleyici' },
      { p: 'Arabalardaki **adaptif hız sabitleyici** (ACC) öndeki aracı radarla izler ve aralığı korumak için gazı ayarlar. Robotta radar yerine öndeki **HC-SR04** var; direksiyonu çizgi sensörleri yönetir, **hızı** ise bir PID döngüsü: **e = ölçülen aralık − 30 cm**, **hız = KP·e + KI·∫e·dt + KD·de/dt**. Aralık açılınca (e > 0) hızlanır, kapanınca yavaşlar.' },
      { h: 'P tek başına geride kalır' },
      { p: 'Lider 30 cm/s ile giderken robotun da 30 cm/s gitmesi için motorlara sıfırdan büyük bir PWM (ör. 120) gerekir. Yalnız P ile PWM = KP·e olduğundan **e = 120 / KP** olmak zorundadır: KP = 5 ile robot hedefin 24 cm gerisinde kalır. Bu **kalıcı hatadır**. KP’yi büyütmek hatayı küçültür ama robot frenlerken salınıp lidere çarpar.' },
      { p: '**I terimi** hatayı zamanla toplar: e > 0 kaldıkça integral büyür ve gereken PWM’i kendisi “öğrenir”; böylece e = 0’da bile hız korunur. Lider durunca integral ise **sarar** (windup): biriken değer robotu ileri iter. Bu yüzden integral `constrain` ile sınırlanır ve çok yakınken sıfırlanır.' },
      { p: '**D terimi** aralığın değişim hızıdır, yani **yaklaşma hızı**. Lider fren yapınca aralık hızla kapanır: de/dt büyük ve negatiftir, robot aralık hedefe inmeden yavaşlamaya başlar.' },
      { table: { head: ['Ayar', 'Sonuç'], rows: [['KP = 5, KI = 0, KD = 0', 'hep geride kalır, frende lidere çarpar'], ['KP = 5, KI = 3, KD = 0', 'aralık 30 cm’ye oturur, frende sıkışır'], ['KP = 5, KI = 3, KD = 2', 'hata ~7 cm, en yakın ~17 cm, çarpma yok']] } },
      { box: 'tip', text: 'Takip mesafesini sabit cm yerine **zaman aralığı** olarak da tanımlayabilirsin: hedef = 15 cm + 0,5 s × hız. Gerçek ACC’ler böyle yapar: hızlıyken daha uzun, yavaşken daha kısa aralık bırakır.' },
      { box: 'mistake', text: 'Hız döngüsünü her `loop()` turunda çalıştırmak: sonar her ölçümde ~3–5 ms bekletir ve dt çok küçük olur, D terimi gürültüyü büyütür. Hız denetimini `millis()` ile 25 Hz’de (40 ms) çalıştır, direksiyonu her turda.' },
    ],
    setup: () => withProjectCode('Konvoy', ROBOT_CODE.convoy.replace('KP = 5.0, KI = 3.0, KD = 2.0', 'KP = 5.0, KI = 0.0, KD = 0.0')),
    setupText: 'Robot çizgiyi izliyor; öndeki HC-SR04 lider robota aralığı ölçüyor. Kod yalnız P kullanıyor: **KI = 0, KD = 0**.',
    world: { robot: 'convoy' },
    steps: [
      { text: 'Robot dünyasında **Konvoy (lider robot)** pistini seç ve başlat: robot sabit hızda geride kalır, lider durunca **çarpar**.', check: () => onTrack('convoy') && ((robotStats()?.collisions ?? 0) > 0 || (robotStats()?.follow?.rms ?? 0) > 10), why: 'Yalnız P kalıcı hata bırakır; frenlemede yaklaşma hızını görmediği için geç kalır.' },
      { kind: 'calc', text: 'KP = 5, KI = 0, KD = 0. Sonar **42 cm** ölçüyor (hedef 30). Hız döngüsü motorlara kaç PWM verir?', unit: 'PWM', answer: 60, tol: 0.5, why: 'e = 42 − 30 = 12, hız = 5·12 = 60.' },
      { kind: 'calc', text: 'Lider sabit hızla giderken robotun ona yetişmesi için **120 PWM** gerekiyor. Yalnız P (KP = 5) ile robot liderin kaç cm gerisinde dengeye gelir? (aralığı yaz)', unit: 'cm', answer: 54, tol: 0.5, why: 'PWM = KP·e → e = 120 / 5 = 24 cm; aralık = 30 + 24 = 54 cm. Kalıcı hata I terimiyle sıfırlanır.' },
      { kind: 'predict', text: 'Lider aniden fren yaptı; aralık 40 cm ama her ölçümde 3 cm kapanıyor. Hangi terim robotu **hemen** yavaşlatır?', options: ['P: hata hâlâ pozitif, hızlanmaya devam eder', 'I: biriken değer azalır', 'D: aralığın hızla kapandığını görür ve hızı düşürür', 'Hiçbiri; ancak 30 cm’de yavaşlar'], answer: 2, why: 'de/dt < 0 iken KD·de/dt hızı düşürür; P ve I bu anda hâlâ hızlanma yönündedir.' },
      { text: '**Kod görevi:** I ve D terimlerini ekle (ör. KI = 3, KD = 2): robot lideri **40 s** boyunca **çarpmadan** izlesin, aralık hatası (karesel ortalama) **10 cm’den az** olsun.', code: true, solution: ROBOT_CODE.convoy, check: (x) => { const s = robotStats(); return onTrack('convoy') && s?.time >= 40 && s.collisions === 0 && s.follow?.rms < 10 && noError(x); }, why: 'I gereken gazı biriktirir (kalıcı hata yok), D frenlemeyi erkenden yakalar; integral sınırı durmada sarmayı önler.' },
    ],
    quiz: [
      { q: 'Yalnız P ile robot neden sabit hızda hedefin gerisinde kalır?', options: ['Sonar yavaş ölçtüğü için', 'Hareket için sıfırdan büyük PWM gerekir; P’de bu ancak e ≠ 0 iken çıkar', 'Lider daha güçlü motorlu olduğu için', 'D terimi olmadığı için'], answer: 1, explain: 'P çıktısı hatayla orantılıdır; sıfır hata sıfır gaz demektir. I bu gazı tutar.' },
      { q: 'İntegral sarması (windup) konvoyda ne zaman sorun olur?', options: ['Lider hızlanırken', 'Lider durduğunda biriken integral robotu ileri itmeye devam ettiğinde', 'Çizgi kıvrılırken', 'Hiçbir zaman'], answer: 1, explain: 'Integrali sınırlamak ve çok yakınken sıfırlamak bunu önler.' },
      { q: 'D terimi takipte neyi ölçer?', options: ['Robotun mutlak hızını', 'Aralığın değişim hızını, yani yaklaşma hızını', 'Pil gerilimini', 'Çizgiden sapmayı'], answer: 1, explain: 'de/dt = lider hızı − robot hızı; frende erken tepki verir.' },
    ],
    summary: ['Takip = aralık hatasına göre hız ayarlayan bir PID döngüsü.', 'P kalıcı hata bırakır; I gereken gazı biriktirir, sınırlanmalı.', 'D yaklaşma hızına tepki verir: frende çarpmayı önler.'],
    further: 'Hedefi zaman aralığıyla tanımla (hedef = 15 + 0,5·hız) ve HUD’daki hatayı karşılaştır; ardından KD’yi 0, 1, 2, 4 yapıp “en yakın aralık” değerinin nasıl değiştiğine bak.',
  },
  {
    id: 'l20-odometri',
    level: 20,
    title: '20.11 Odometri: enkoderle konum hesabı',
    tagline: 'Tekerleklerin aldığı yoldan x, y ve yönü bul; noktadan noktaya git',
    duration: '45 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × tekerlek enkoderi (LM393 + 20 delikli disk)'],
    goals: ['Enkoder darbesini yola çevirmek ve çözünürlüğü (cm/darbe) hesaplamak', 'İki tekerleğin yol farkından yön değişimini bulmak', 'Konumu (x, y, θ) küçük adımlarla güncellemek (ölü hesap)', 'Hataların neden zamanla büyüdüğünü anlamak'],
    theory: [
      { h: 'Darbeden santimetreye' },
      { p: 'Enkoder diski 20 delikli: tekerlek bir tur dönünce D0 20 kez HIGH olur. Kesmeyi **RISING** ile kurarsan turda 20, **CHANGE** ile kurarsan (yükselen + düşen kenar) turda **40** sayarsın. Ø66 mm tekerleğin çevresi π·6,6 = 20,73 cm; CHANGE ile her sayı **0,52 cm** yol demektir. Bu “adım”, sayma biçiminle tutarlı olmalı: RISING sayıp 40’a bölersen robot her yolu iki kat gider.' },
      { h: 'İki tekerlekten konum' },
      { p: 'Kısa bir anda sol tekerlek **dL**, sağ tekerlek **dR** yol aldıysa gövde merkezi **d = (dL + dR) / 2** ilerler ve yön **Δθ = (dL − dR) / B** kadar değişir (B: tekerlekler arası, 13 cm; sağa dönüş +). Sonra **x += d·cos θ**, **y += d·sin θ**. Bunu her `loop` turunda tekrarlamak **ölü hesap** (dead reckoning) ya da **odometri**dir. Yönü yay ortasındaki açıyla (θ + Δθ/2) kullanmak virajlarda hatayı azaltır.' },
      { table: { head: ['Büyüklük', 'Formül', 'Örnek'], rows: [['adım', 'çevre / kenar sayısı', '20,73 / 40 = 0,52 cm'], ['yol', '(dL + dR) / 2', 'dL = 10, dR = 8 → 9 cm'], ['yön değişimi', '(dL − dR) / B', '2 / 13 = 0,154 rad ≈ 8,8°']] } },
      { p: 'Noktaya gitmek için önce hedefin açısına **dön**: a = atan2(hy − y, hx − x). Sonra ilerle ve yolda yön hatasını küçük düzeltmelerle sıfırla. Varışı, başlangıçtaki yön boyunca **kalan mesafe** ≤ 0 olunca say: hedefi biraz kaçırsan bile robot geri dönmeye çalışmaz.' },
      { box: 'tip', text: 'Enkoder yönü bilmez; yönü **son motor komutunun işaretinden** al. Dönüşten sonra hemen ters yöne geçme: önce dur ve tekerlekler dururken gelen kenarları da say (`dur()` 150 ms boyunca güncellemeye devam eder).' },
      { box: 'mistake', text: 'Odometrinin kusursuz olduğunu sanmak: her dönüşte bir darbelik (0,52 cm / 13 cm ≈ 2,3°) yön hatası olabilir; bu hata ilerledikçe **yana kaymaya** dönüşür (1 m’de 2,3° → ~4 cm). Tekerlek kayması da eklenir. Gerçek robotlar bu yüzden odometriyi jiroskop, çizgi, duvar ya da kamera gibi dış referanslarla düzeltir.' },
    ],
    setup: () => withProjectCode('Odometri', ROBOT_CODE.odometry.replaceAll('CHANGE', 'RISING')),
    setupText: 'Robotta yalnız iki tekerlek enkoderi var. Kod konumu hesaplayıp A, B, C noktalarına ve eve gidiyor; ama kesmeler **RISING** ile kurulmuş, adım ise **40 kenara** göre.',
    world: { robot: 'odometry' },
    steps: [
      { text: 'Robot dünyasında **Odometri: üç nokta ve eve dönüş** pistini seç ve başlat: robot noktaları **ıskalar**.', check: () => onTrack('odometry') && (robotStats()?.time ?? 0) > 8 && (robotStats()?.checkpoints ?? 0) < 3, why: 'RISING turda 20 darbe sayar ama kod her darbeyi 0,52 cm sanıyor: gerçekte 1,04 cm. Robot hesapladığının iki katı yol gider.' },
      { kind: 'calc', text: 'Disk **20 delikli**, tekerlek çevresi **20,73 cm**, kesme **CHANGE**. Bir sayım kaç cm yol demektir?', unit: 'cm', answer: 0.52, tol: 0.01, why: 'CHANGE her deliğin iki kenarını sayar: turda 40. 20,73 / 40 ≈ 0,518 cm.' },
      { kind: 'calc', text: 'Kısa bir anda sol tekerlek **13 cm**, sağ tekerlek **0 cm** gitti; tekerlekler arası **13 cm**. Robot kaç derece döndü?', unit: '°', answer: 57.3, tol: 0.5, why: 'Δθ = (13 − 0) / 13 = 1 rad ≈ 57,3° (sağa). Gövde merkezi de (13 + 0) / 2 = 6,5 cm ilerledi.' },
      { kind: 'predict', text: 'Yön tahmininde **3°** hata var. Robot bu yönle **1 m** düz giderse ne olur?', options: ['Hiçbir şey; açı hatası yolu etkilemez', 'Hedefin ~5 cm yanına varır; hata yolla birlikte büyür', 'Hedefe tam varır ama geç', 'Robot durur'], answer: 1, why: 'Yanal kayma ≈ yol × sin(hata) = 100 × 0,052 ≈ 5 cm. Bu yüzden odometride yön hatası en tehlikeli hatadır.' },
      { text: '**Kod görevi:** sayımı ve adımı tutarlı hâle getir (en iyisi CHANGE ile 40 kenar): robot **A, B, C** noktalarından geçip başlangıca **6 cm’den yakın** dursun.', code: true, solution: ROBOT_CODE.odometry, check: (x) => { const s = robotStats(); return onTrack('odometry') && s?.checkpoints >= 3 && !!s.goal && s.homeErr < 6 && noError(x); }, why: 'CHANGE turda 40 kenar sayar ve ADIM = ÇEVRE / 40 ile tutarlıdır; çözünürlük iki katına çıktığı için dönüş hataları da yarıya iner.' },
    ],
    quiz: [
      { q: 'Kesmeyi RISING yerine CHANGE ile kurmak neyi değiştirir?', options: ['Hiçbir şeyi', 'Her deliğin iki kenarı sayılır: çözünürlük iki katına çıkar', 'Yönü de ölçer', 'Kesme daha az çalışır'], answer: 1, explain: 'Turda 40 sayım: 0,52 cm/sayım. Ama adım hesabı da 40’a göre olmalı.' },
      { q: 'Δθ = (dL − dR) / B formülünde B nedir?', options: ['Tekerlek çapı', 'Tekerlekler arası mesafe', 'Disk delik sayısı', 'Robot kütlesi'], answer: 1, explain: 'Aynı yol farkı, tekerlekler birbirine yakınsa daha büyük dönüş yaratır.' },
      { q: 'Odometri hatası neden zamanla büyür?', options: ['Pil azaldığı için', 'Her adımın küçük hatası (özellikle yön) bir sonrakine eklenir; dış referans olmadan düzeltilmez', 'Arduino yavaşladığı için', 'Büyümez'], answer: 1, explain: 'Ölü hesap integral alır: hatalar da birikir. Jiroskop, çizgi ya da kamera ile düzeltmek gerekir.' },
    ],
    summary: ['Adım = çevre / kenar sayısı; sayma biçimiyle tutarlı olmalı.', 'd = (dL + dR)/2, Δθ = (dL − dR)/B, x += d·cos θ, y += d·sin θ.', 'Yön hatası yolla büyür: odometriyi dış referansla düzelt.'],
    further: 'ACIKLIK’ı 12 ve 14 cm yap: robot hangi noktayı ıskalıyor, neden? Sonra A → B → C → ev rotasını iki kez tekrar ettir ve HUD’daki “başlangıca” değerinin nasıl büyüdüğüne bak.',
  },
  {
    id: 'l20-park',
    level: 20,
    title: '20.12 Paralel park: sonar konisi ve boşluk ölçümü',
    tagline: 'Yan sonarla boşluğu ölç, enkoderle uzunluğunu bul, yerinde dönerek park et',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × HC-SR04 (ön + sağ yan)', '2 × tekerlek enkoderi'],
    goals: ['Yan mesafe sensörüyle boşluğun başını ve sonunu yakalamak', 'Boşluk uzunluğunu enkoder konumu farkıyla ölçmek', 'Sonar konisinin ölçümü nasıl kısalttığını hesaba katmak', 'Diferansiyel sürüşün yerinde dönme avantajını kullanmak'],
    theory: [
      { h: 'Boşluğu yakalamak' },
      { p: 'Robot kaldırım boyunca giderken sağ yan sonar park etmiş araçların yanını **~19 cm**, boşlukta ise kaldırımı **~39 cm** görür. Ölçüm bir **eşikten** (30 cm) büyüyünce boşluk başlar, küçülünce biter. İki anın **odometri x** değerlerinin farkı boşluğun uzunluğudur; ortası (bas + bitis)/2 de park edilecek yerdir.' },
      { h: 'Sonar konisi ölçümü kısaltır' },
      { p: 'HC-SR04 ince bir ışın değil, yaklaşık **±15°** açılı bir koni gönderir ve konideki **en yakın** cismi görür. Robot boşluğa girerken koni hâlâ arkadaki aracın köşesini, çıkarken de öndeki aracın köşesini erken görür. d uzaklıktaki bir köşe, d·tan 15° kadar erken/geç algılanır: 30 cm’de ~8 cm, iki uçta toplam **~16 cm**. 50 cm’lik boşluk ~34 cm ölçülür.' },
      { table: { head: ['Gerçek boşluk', 'Ölçülen (yaklaşık)', 'Robot sığar mı?'], rows: [['30 cm', '~14 cm', 'Hayır (çap 18 cm + dönme payı)'], ['50 cm', '~34 cm', 'Evet'], ['40 cm', '~24 cm', 'Sınırda']] } },
      { p: 'Ölçümün **ortası** koni etkisinden etkilenmez (iki uç eşit kısalır); bu yüzden robotu ölçülen boşluğun ortasına götürmek doğru yere park ettirir.' },
      { h: 'Diferansiyel sürüşle park' },
      { p: 'Arabalar direksiyonla S çizerek park eder; iki tekerlekli robot ise **yerinde dönebilir**: boşluğun ortasında dur, 90° sağa dön, ön sonarla kaldırıma yaklaş, 90° sola dönerek kaldırıma paralel ol.' },
      { box: 'tip', text: 'Yerinde dönüşte tekerlekler biraz kayar: enkoder dönüşü olduğundan büyük sanır. Kodda ACIKLIK ölçülen 13 cm yerine **14 cm** kullanılır; bu, dönüş testleriyle bulunan **etkin** değerdir (kalibrasyon).' },
      { box: 'mistake', text: 'Eşiği gerçek ölçüye göre koymak: “robot 40 cm’ye sığar” deyip ölçülen boşluğu 38 ile karşılaştırırsan, koni ölçümü kısalttığı için hiçbir boşluk yetmez ve robot kaldırım boyunca sona kadar gider.' },
    ],
    setup: () => withProjectCode('Paralel park', ROBOT_CODE.parking.replace('const float GEREKEN = 25;', 'const float GEREKEN = 38;')),
    setupText: 'Robot sağ sonarla boşlukları ölçüyor ve **38 cm**’den uzun bir boşluk arıyor — gerçek ölçüye göre doğru, ama sonarın gördüğüne göre değil.',
    world: { robot: 'parking' },
    steps: [
      { text: 'Robot dünyasında **Paralel park** pistini seç ve başlat: robot iki boşluğu da **dar** bulur ve pistin sonundaki duvara gider.', check: () => onTrack('parking') && (robotStats()?.time ?? 0) > 8 && !robotStats()?.parkIn, why: 'Seri monitörde “Bosluk: 14,5 cm” ve “33,7 cm” yazar: 50 cm’lik boşluk bile 38’den kısa ölçülür.' },
      { kind: 'calc', text: 'Sonar konisi ±15°. Kaldırım **30 cm** uzaktayken bir aracın köşesi boşluğun bir ucunda kaç cm erken algılanır?', unit: 'cm', answer: 8, tol: 0.5, why: '30 · tan 15° = 30 · 0,268 ≈ 8 cm. İki uçta toplam ~16 cm.' },
      { kind: 'predict', text: 'Robot boşluğun ölçülen **ortasına** park ederse ne olur?', options: ['Bir uca kayar, çünkü koni ölçümü bozar', 'Doğru yere gelir: iki uç eşit kısaldığı için orta değişmez', 'Kaldırıma çarpar', 'Hiç duramaz'], answer: 1, why: 'Koni başı geç, sonu erken yakalar; ikisi aynı kadar: orta noktaya etkisi yok.' },
      { text: '**Kod görevi:** eşiği sonarın gördüğüne göre ayarla: robot dar boşluğu geçsin, 50 cm’lik boşluğa **çarpmadan** girip kaldırıma **paralel** (12°’den az) dursun.', code: true, solution: ROBOT_CODE.parking, check: (x) => { const s = robotStats(); return onTrack('parking') && !!s?.parkIn && s.collisions === 0 && s.parkAng < 12 && s.parkStill > 0.5 && noError(x); }, why: 'Ölçülen 14,5 cm < GEREKEN ≤ 33,7 cm olmalı; 25 cm dar boşluğu eler, uygun olanı seçer.' },
    ],
    quiz: [
      { q: 'HC-SR04 boşluğu neden gerçeğinden kısa ölçer?', options: ['Ses yavaş olduğu için', 'Geniş konisi araç köşelerini erken/geç görür', 'Arduino yavaş olduğu için', 'Kısa ölçmez'], answer: 1, explain: 'Koni içindeki en yakın cisim ölçülür; köşeler boşluğu iki uçtan kısaltır.' },
      { q: 'Boşluk uzunluğu hangi iki ölçümden hesaplanır?', options: ['İki sonar okumasının farkı', 'Boşluğun başlangıç ve bitişindeki odometri konumlarının farkı', 'Geçen süre × PWM', 'Pil gerilimi'], answer: 1, explain: 'bitis − bas: enkoderle bulunan x farkı.' },
      { q: 'Diferansiyel sürüşlü robot park ederken arabadan farklı olarak ne yapabilir?', options: ['Yan gidebilir', 'Yerinde dönebilir', 'Uçabilir', 'Hiçbir şey'], answer: 1, explain: 'Tekerlekleri ters yönde döndürünce merkez sabit kalır, robot yerinde döner.' },
    ],
    summary: ['Yan sensör eşiği boşluğun başını ve sonunu verir; uzunluk = odometri farkı.', 'Sonar konisi boşluğu iki uçtan ~d·tan 15° kısaltır; eşiği ölçülene göre koy.', 'Ölçülen ortası gerçek ortadır; diferansiyel sürüş yerinde dönerek park eder.'],
    further: 'Üçüncü aracı kaldırıp boşluğu açık bırak: robot ne yapar? Sonra ESIK’i 25 ve 35 yap; ölçülen boşluklar nasıl değişir? Seri monitörden izle.',
  },
  {
    id: 'l20-jiro',
    level: 20,
    title: '20.13 Jiroskop: kaygan zeminde yön tutma',
    tagline: 'Enkoder tekerleği ölçer, jiroskop gövdeyi: dönüşü gövdeden ölç',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', 'MPU6050 (I2C: A4/A5)', '2 × tekerlek enkoderi'],
    goals: ['Jiroskobun açısal hız (°/s) ölçtüğünü ve açının integralle bulunduğunu anlamak', 'Tekerlek kaymasının enkoder yön tahminini neden bozduğunu görmek', 'Dönüşü ve düz gidişi jiroskopla düzeltmek', 'Jiroskop kaymasının (drift) kaynağını bilmek'],
    theory: [
      { h: 'Enkoder neyi ölçer, jiroskop neyi?' },
      { p: 'Enkoder **tekerleğin** ne kadar döndüğünü sayar. Tekerlek zemine tam tutunuyorsa bu gövdenin hareketidir; ama kaygan zeminde ya da sert dönüşte tekerlek **kayar**: tekerlek döner, gövde aynı kadar dönmez. Yön tahmini Δθ = (dL − dR)/B bu yüzden yanılır. Jiroskop ise **gövdenin** açısal hızını doğrudan ölçer; tekerlek kaysa da gerçek dönüşü görür.' },
      { h: 'Hızdan açıya: integral' },
      { p: 'MPU6050’nin Z ekseni jiroskobu °/s verir (yukarı eksen, **sola dönüş +**). `mpu.update()` her çağrıldığında kütüphane hızı geçen süreyle çarpıp açıya ekler: **açı += ω·Δt**. Bu yüzden `update()`’i döngüde sık çağırmalısın; araya uzun `delay` girerse dönüşün bir kısmı kaçabilir.' },
      { table: { head: ['', 'Enkoder', 'Jiroskop (Z)'], rows: [['Ölçtüğü', 'tekerlek dönüşü', 'gövdenin dönüş hızı'], ['Kaymadan etkilenir mi?', 'evet', 'hayır'], ['Uzun sürede', 'yol hatası birikir', 'sıfır kayması (drift) birikir'], ['Yol (cm) ölçer mi?', 'evet', 'hayır']] } },
      { p: 'En iyisi ikisini birlikte kullanmak: **yolu** enkoderden, **yönü** jiroskoptan al. Düz giderken yön hatasını (hedef − açı) küçük bir P düzeltmesiyle sıfırla; dönerken hedef açıya yaklaşınca yavaşla, durunca kalan hatayı kısa bir düzeltmeyle kapat.' },
      { box: 'tip', text: '`calcOffsets()` robot **dururken** jiroskobun sıfır değerini ölçer. Gerçek MPU6050’de bu yapılmazsa açı saniyede birkaç derece kayar. Manyetometresi olmayan IMU’da yaw uzun sürede yine kayar; dakikalarca giden robotlar pusula ya da çizgi gibi dış referansla düzeltilir.' },
      { box: 'mistake', text: 'Enkoderle 90° dönüp gerçekten 90° döndüğünü sanmak: kaygan zeminde örnek robot her dönüşte ~10° fazla döner; üç dönüşte 30° birikir ve kare açılır.' },
    ],
    setup: () => withProjectCode('Jiroskopla kare', ROBOT_CODE.gyro.replace('const bool JIRO = true;', 'const bool JIRO = false;')),
    setupText: 'Robotta MPU6050 takılı ama kod yönü **yalnız enkoderle** ölçüyor (`JIRO = false`). Zemin kaygan (μ 0,3).',
    world: { robot: 'gyrosquare' },
    steps: [
      { text: 'Robot dünyasında **Kaygan zeminde kare** pistini seç ve başlat: robot köşeleri **ıskalar**, kare açılır.', check: () => onTrack('gyrosquare') && (robotStats()?.time ?? 0) > 10 && (robotStats()?.checkpoints ?? 0) < 3, why: 'Her yerinde dönüşte tekerlek kayar; enkoder 90° der ama gövde ~100° döner. Seri monitörde jiroskobun gördüğü gerçek yönü oku.' },
      { kind: 'calc', text: 'Jiroskop 0,5 s boyunca **180 °/s** okuyor. Robot kaç derece döndü?', unit: '°', answer: 90, tol: 0.5, why: 'Açı = ω·t = 180 × 0,5 = 90°. Kütüphane bunu küçük Δt adımlarıyla toplar.' },
      { kind: 'predict', text: 'Jiroskobun sıfırı **0,5 °/s** kaymış (calcOffsets yapılmamış). Robot 1 dakika dururken açı ne olur?', options: ['0° kalır', '~30° kayar', '~0,5° kayar', '90° olur'], answer: 1, why: '0,5 °/s × 60 s = 30°. Bu yüzden başlarken robot dururken ofset ölçülür.' },
      { text: '**Kod görevi:** yönü jiroskopla tut: robot **A, B, C** köşelerinden geçip başlangıca **5 cm’den yakın** dursun.', code: true, solution: ROBOT_CODE.gyro, check: (x) => { const s = robotStats(); return onTrack('gyrosquare') && s?.checkpoints >= 3 && !!s.goal && s.homeErr < 5 && s.collisions === 0 && noError(x); }, why: 'Dönüş hedef açıya göre jiroskopla bitirilir, düz gidişte açı hatası P ile düzeltilir: kayma dönüşü bozamaz.' },
    ],
    quiz: [
      { q: 'Kaygan zeminde enkoder yön tahmini neden yanılır?', options: ['Enkoder bozulur', 'Tekerlek kayar: dönen tekerlek gövdenin dönüşünü göstermez', 'Pil azalır', 'Yanılmaz'], answer: 1, explain: 'Enkoder tekerleği sayar, gövdeyi değil.' },
      { q: 'mpu.getAngleZ() nasıl bulunur?', options: ['Manyetik alandan', 'Jiroskop hızının zamanla integralinden (update() her çağrıldığında)', 'İvmeölçerden', 'Enkoderden'], answer: 1, explain: 'açı += ω·Δt; update() sık çağrılmalı.' },
      { q: 'Jiroskobun uzun süredeki zayıflığı nedir?', options: ['Kayma (drift): sıfır hatası birikir', 'Gürültüsüz olması', 'Yol ölçememesi değil', 'Hiçbiri'], answer: 0, explain: 'Küçük ofset hataları integralde birikir; dış referansla düzeltilir.' },
    ],
    summary: ['Enkoder tekerleği, jiroskop gövdeyi ölçer.', 'Açı = ∫ω dt: update() döngüde sık çağrılmalı; dururken ofset ölç.', 'Yolu enkoderden, yönü jiroskoptan al.'],
    further: 'JIRO = false ile robotu normal zeminli Odometri pistinde dene: enkoderli dönüş orada neden daha iyi? Sonra kayganlığı (μ) düşürüp jiroskoplu sürümün ne zaman zorlandığına bak.',
  },
  {
    id: 'l20-isik',
    level: 20,
    title: '20.14 Işığa giden robot: Braitenberg aracı',
    tagline: 'İki göz, iki teker: kabloları çaprazlamak davranışı değiştirir',
    duration: '30 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × LDR + 2 × 1 kΩ (A0/A1)'],
    goals: ['LDR’yi gerilim bölücüyle analog girişe bağlamak', 'Işık şiddetinin uzaklık ve açıyla nasıl değiştiğini görmek', 'Sensör farkını motor farkına çevirerek bir kaynağa yönelmek', 'Düz ve çapraz bağlantının (kaçan / saldıran araç) farkını anlamak'],
    theory: [
      { h: 'LDR ve gerilim bölücü' },
      { p: 'LDR’nin direnci ışık arttıkça düşer (karanlıkta ~1 MΩ, aydınlıkta birkaç yüz Ω). Arduino direnç ölçemez, gerilim ölçer: LDR’yi 5 V ile analog giriş arasına, sabit bir direnci (burada **1 kΩ**) giriş ile toprak arasına koy. **V = 5 · 1k / (R_LDR + 1k)**: ışık arttıkça R_LDR düşer, gerilim yükselir.' },
      { h: 'Işık uzaklık ve açıyla zayıflar' },
      { p: 'Noktasal bir lambanın aydınlığı uzaklığın **karesiyle** azalır: 2 kat uzakta 4 kat az ışık. Sensörler öne, ±30° dışa bakar: lamba sağdaysa sağ göz ona daha dik bakar ve daha çok ışık alır. İki göz arasındaki **fark**, lambanın hangi yanda olduğunu söyler; **toplam** ne kadar yakın olduğunu.' },
      { table: { head: ['Bağlantı', 'Sağ göz parlak →', 'Davranış'], rows: [['Düz (sol göz → sol teker)', 'sağ teker hızlanır, robot sola döner', 'ışıktan **kaçar** (korkak)'], ['Çapraz (sağ göz → sol teker)', 'sol teker hızlanır, robot sağa döner', 'ışığa **gider** (saldırgan)']] } },
      { p: 'Valentino Braitenberg bu basit araçlarla, hiçbir “karar” kodu olmadan canlı gibi görünen davranışlar çıkabildiğini göstermiştir. Kodda bağlantıyı çaprazlamak tek bir işaret değişikliğidir: **motorlar(BAZ + d, BAZ − d)** yerine **motorlar(BAZ − d, BAZ + d)**.' },
      { box: 'tip', text: 'Lamba arkada kalınca iki göz de ortam ışığını (~20 lx) görür ve fark sıfırlanır: robot dümdüz uzaklaşır. Toplam bir eşiğin altındaysa yerinde dönerek ışığı aramak bu durumu çözer.' },
      { box: 'mistake', text: 'Bölücüde direnci çok büyük seçmek (ör. 10 kΩ): aydınlıkta ölçüm ~1000’de doyar, iki göz arasındaki fark kaybolur. Direnç, ölçmek istediğin ışık aralığındaki LDR direncine yakın olmalı.' },
    ],
    setup: () => withProjectCode('Işığa giden robot', ROBOT_CODE.light.replace('motorlar(BAZ + d, BAZ - d);                // çapraz: sağ parlak → sol hızlı → sağa dön', 'motorlar(BAZ - d, BAZ + d);                // düz: sağ parlak → sağ hızlı → sola dön')),
    setupText: 'Robotun iki LDR gözü var ama kod **düz** bağlı: sağ göz parlaksa sağ teker hızlanıyor.',
    world: { robot: 'light' },
    steps: [
      { text: 'Robot dünyasında **Işığa git** pistini seç ve başlat: robot lambadan **kaçar**, hiçbir lambaya varamaz.', check: () => onTrack('light') && (robotStats()?.time ?? 0) > 10 && (robotStats()?.checkpoints ?? 0) === 0, why: 'Düz bağlantıda parlak taraftaki teker hızlanır ve robot ışıktan uzağa döner. HUD’daki 💡 satırında iki gözün lüksünü izle.' },
      { kind: 'calc', text: 'LDR 300 lx’te **650 Ω**. 1 kΩ’luk bölücüde analog girişteki gerilim kaç volt?', unit: 'V', answer: 3.03, tol: 0.05, why: 'V = 5 · 1000 / (650 + 1000) ≈ 3,03 V → analogRead ≈ 620.' },
      { kind: 'predict', text: 'Robot lambaya olan uzaklığını **yarıya** indirirse LDR’nin gördüğü ışık ne olur?', options: ['Yarıya iner', 'Aynı kalır', '2 katına çıkar', '~4 katına çıkar'], answer: 3, why: 'Aydınlık 1/d² ile değişir: uzaklık yarıya inince ışık 4 kat artar.' },
      { text: '**Kod görevi:** bağlantıyı çaprazla: robot **A, B, C** lambalarına sırayla ulaşsın, kutuya çarpmasın.', code: true, solution: ROBOT_CODE.light, check: (x) => { const s = robotStats(); return onTrack('light') && s?.checkpoints >= 3 && s.collisions === 0 && noError(x); }, why: 'Sağ göz parlaksa sol teker hızlanır ve robot ışığa döner; lamba arkadayken yerinde dönüp arar.' },
    ],
    quiz: [
      { q: 'LDR’yi analog girişe neden bir dirençle (bölücü) bağlarız?', options: ['Arduino gerilim ölçer; bölücü direnç değişimini gerilime çevirir', 'LDR’yi korumak için', 'Gerek yok', 'PWM için'], answer: 0, explain: 'V = 5 · R / (R_LDR + R).' },
      { q: 'Çapraz bağlı Braitenberg aracı ne yapar?', options: ['Işıktan kaçar', 'Işığa yönelir', 'Durur', 'Geri gider'], answer: 1, explain: 'Parlak taraftaki göz karşı tekeri hızlandırır: robot ışığa döner.' },
      { q: 'Lamba 3 kat uzaklaşırsa ışık ne olur?', options: ['1/3', '1/9', 'Aynı', '3 kat'], answer: 1, explain: 'Ters kare yasası: 1/3² = 1/9.' },
    ],
    summary: ['LDR + sabit direnç = ışığa bağlı gerilim.', 'İki göz farkı yönü, toplamı yakınlığı söyler.', 'Düz bağlantı kaçar, çapraz bağlantı yönelir.'],
    further: 'K kazancını 0,2 ve 1,5 yap: robot nasıl salınıyor? Sonra iki aracı karıştır: ışığa git ama çok yaklaşınca yavaşla (toplam büyüdükçe BAZ’ı düşür) — Braitenberg’in “sevgi” aracı.',
  },
  {
    id: 'l20-supurge',
    level: 20,
    title: '20.15 Robot süpürge: alan kapsama',
    tagline: 'Harita yoksa da oda süpürülür: çarp, dön, spiral at',
    duration: '35 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × mikro anahtar (tampon, pin 2/3)'],
    goals: ['Tampon anahtarını INPUT_PULLUP ile okumak', 'Alan kapsama (coverage) oranını anlamak', 'Dönüş açısının kapsamayı nasıl değiştirdiğini görmek', 'Köşe tuzağından ve tekrar süpürmeden kaçınmak'],
    theory: [
      { h: 'Harita olmadan süpürmek' },
      { p: 'Ucuz robot süpürgelerin çoğunda kamera ya da lidar yoktur: önde iki **tampon anahtarı** vardır. Robot düz gider, çarpınca geri çekilir, bir miktar döner ve yeniden düz gider. Bu basit kural, odanın her yerine **zamanla** ulaşır; ölçü, belli bir sürede süpürülen alanın oranıdır: **kapsama = süpürülen / süpürülebilir alan**.' },
      { h: 'Dönüş açısı neden önemli?' },
      { p: 'Robot her çarpmada **180°** dönerse aynı çizgide gidip gelir: yalnızca bir şeridi tekrar tekrar süpürür. Açı 180° değilse robot bilardo topu gibi farklı doğrultularda seker ve oda karışır. Küçük bir **rastgele** ek, robotun aynı döngüye girmesini önler.' },
      { table: { head: ['Strateji', 'Artısı', 'Eksisi'], rows: [['180° geri dön', 'basit', 'aynı şerit: kapsama çok düşük'], ['sabit tuhaf açı (bilardo)', 'odayı dolaşır', 'bazı odalarda döngüye girer'], ['rastgele açı', 'döngüye girmez', 'aynı yerden yine geçebilir'], ['spiral', 'açık alanı hızla ve düzgün süpürür', 'engele çarpınca biter'], ['harita + şerit şerit (lidarlı)', 'en verimli', 'pahalı sensör ve konum gerekir']] } },
      { p: 'Spiralde dış teker sabit, iç teker zamanla hızlanır: dönüş yarıçapı büyür ve robot içten dışa halkalar çizer. Halkalar arası uzaklık gövde genişliğinden küçük kalırsa arada boşluk kalmaz.' },
      { box: 'tip', text: 'Anahtarın bir ucu GND’ye, öbürü pine; `pinMode(pin, INPUT_PULLUP)`. Basılınca pin LOW olur. Ek direnç gerekmez.' },
      { box: 'mistake', text: 'Köşede hep aynı kısa açıyla dönmek: robot iki duvar arasında sekip durur. Art arda iki çarpma olduysa (ör. 1,2 s içinde) daha çok dön.' },
    ],
    setup: () => withProjectCode('Robot süpürge', ROBOT_CODE.vacuum.replace('const int DONUS = 250;', 'const int DONUS = 700;').replace('const int RASTGELE = 150;', 'const int RASTGELE = 0;')),
    setupText: 'Robotun kodu her çarpmada yaklaşık **180°** dönüyor (`DONUS = 700`, `RASTGELE = 0`).',
    world: { robot: 'vacuum' },
    steps: [
      { text: 'Robot dünyasında **Robot süpürge: oda** pistini seç ve başlat: robot aynı şeritte gidip gelir, 60 s’de odanın **%40’ından azını** süpürür.', check: () => onTrack('vacuum') && (robotStats()?.time ?? 0) > 60 && (robotStats()?.cleaned ?? 1) < 0.4, why: '180° dönen robot geldiği yoldan geri gider. Üstten görünümde süpürülen (toz kalkmış) şeride bak.' },
      { kind: 'calc', text: 'Robot 18 cm genişliğinde ve 30 cm/s hızla gidiyor. Hiç üst üste binmeden 60 s’de en çok kaç m² süpürebilir?', unit: 'm²', answer: 3.24, tol: 0.05, why: 'Alan = genişlik × yol = 0,18 m × (0,30 × 60) m = 3,24 m².' },
      { kind: 'predict', text: 'Oda 6 m² ve robot rastgele dolaşırken toplam 6 m² iz bırakıyor. Kapsama yaklaşık ne olur?', options: ['%100', '~%63', '~%30', '~%95'], answer: 1, why: 'Rastgele dolaşmada aynı yerden yine geçilir: kapsama ≈ 1 − e^(−iz/alan) = 1 − e^(−1) ≈ %63.' },
      { text: '**Kod görevi:** dönüş açısını değiştir, rastgelelik ve spiral ekle: robot **90 saniyede** odanın en az **%55’ini** süpürsün.', code: true, solution: ROBOT_CODE.vacuum, check: (x) => { const s = robotStats(); return onTrack('vacuum') && (s?.cleaned ?? 0) >= 0.55 && s.time <= 90 && noError(x); }, why: '180°’den farklı ve biraz rastgele açılar robotu odaya dağıtır; spiral açık alanı düzenli süpürür.' },
    ],
    quiz: [
      { q: 'Her çarpmada 180° dönen süpürgenin kapsaması neden düşük?', options: ['Yavaş gittiği için', 'Aynı şeritte gidip gelir', 'Tampon çalışmaz', 'Pil biter'], answer: 1, explain: 'Geldiği yoldan döner; yeni alana gitmez.' },
      { q: 'Tampon anahtarı INPUT_PULLUP ile bağlıysa basılıyken pin ne okur?', options: ['HIGH', 'LOW', '512', 'Değişken'], answer: 1, explain: 'Anahtar pini GND’ye bağlar.' },
      { q: 'Spiralde robot neden içten dışa halkalar çizer?', options: ['İki teker aynı hızda', 'İç teker zamanla hızlanır, dönüş yarıçapı büyür', 'Tekerler ters döner', 'Rastgele'], answer: 1, explain: 'Hız farkı azaldıkça yarıçap büyür.' },
    ],
    summary: ['Kapsama = süpürülen / süpürülebilir alan.', '180° dönüş aynı şeridi süpürür; farklı ve biraz rastgele açılar odayı dolaşır.', 'Spiral açık alanı, art arda çarpmada uzun dönüş köşeleri çözer.'],
    further: 'RASTGELE ve DONUS değerleriyle oyna, kapsamayı karşılaştır. Önüne bir HC-SR04 ekle: duvara yaklaşınca yavaşla, çarpmadan dön. Sonra duvar takibi (kenar süpürme) modu ekle: süpürgeler duvar diplerini böyle temizler.',
  },
  {
    id: 'l20-hiz',
    level: 20,
    title: '20.16 Hız denetimi: tepede sabit hız (enkoder + PI)',
    tagline: 'Aynı PWM her yerde aynı hızı vermez: hızı ölç, farkı kapat',
    duration: '35 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × tekerlek enkoderi (pin 2/3, CHANGE)'],
    goals: ['Enkoder kenarlarından hız (cm/s) hesaplamak', 'Açık ve kapalı çevrim denetimin farkını görmek', 'PI’de P ve I terimlerinin işini ayırmak', 'Ölçüm kabalığını süzgeçle yumuşatmak ve integral sarmasını sınırlamak'],
    theory: [
      { h: 'Açık çevrim neden yetmez?' },
      { p: 'Düz zeminde **PWM 95** robotu ~24 cm/s sürer. Yokuşta yerçekimi geri çeker: aynı PWM motoru zorlar, hız düşer, dik yokuşta robot durur. İnişte tersine hızlanır. Pil gerilimi düştükçe de hız değişir. **Açık çevrim** denetim (sabit PWM) bunların hiçbirini görmez.' },
      { h: 'Hızı ölç: enkoder' },
      { p: 'Disk turda 20 yarıklı; CHANGE kesmesi her kenarı sayar: turda **40 kenar**, kenar başına 20,73 / 40 ≈ **0,52 cm**. 100 ms’de sayılan kenar × 0,52 / 0,1 s = hız (cm/s). 100 ms’de ~6 kenar sayıldığı için ölçüm ±5 cm/s kabadır: yeni değeri eskisiyle **harmanlamak** (alçak geçiren süzgeç) gürültüyü azaltır.' },
      { table: { head: ['Terim', 'Ne yapar', 'Çok büyükse'], rows: [['İleri besleme (taban PWM)', 'düzde gereken PWM’i baştan verir', 'hedefi aşar'], ['P = KP · hata', 'hataya anında tepki', 'salınım (gürültülü ölçümü büyütür)'], ['I = KI · ∫hata', 'yokuşta gereken ek PWM’i kendisi bulur, kalıcı hatayı sıfırlar', 'yavaş salınım, sarma (windup)']] } },
      { p: 'Yokuşta hata uzun süre pozitif kalır: **I terimi** birikerek PWM’i yükseltir ve hızı hedefe çeker. Tepeye varınca birikmiş I fazladır: robot hızlanır, hata negatif olur ve I azalır. İntegrali **sınırlamak** (constrain) bu sarmayı küçültür.' },
      { box: 'tip', text: 'Her teker için ayrı PI kullan: iki teker aynı hızda kalınca robot düz gider; tekerlerden biri kayarsa ötekini beklemez.' },
      { box: 'mistake', text: 'Denetimi çok sık çalıştırmak: 10 ms’de bir hız ölçersen arada ya 0 ya 1 kenar sayılır, hız 0 ile 50 cm/s arasında zıplar ve P terimi motoru titretir.' },
    ],
    setup: () => withProjectCode('Tepede sabit hız', ROBOT_CODE.hillspeed.replace('const float KP = 6.0, KI = 15.0;', 'const float KP = 0, KI = 0;')),
    setupText: 'Robot **açık çevrim** sürülüyor: kazançlar sıfır (`KP = 0, KI = 0`), yalnız taban PWM 95.',
    world: { robot: 'hillspeed' },
    steps: [
      { text: 'Robot dünyasında **Tepede sabit hız** pistini seç ve başlat: düzde ~24 cm/s giden robot yokuşta **durur**.', check: () => onTrack('hillspeed') && (robotStats()?.time ?? 0) > 8 && !robotStats()?.goal, why: 'Sabit PWM yokuşta yerçekimini yenemez. Seri çizicide iki tekerin hızına bak: rampaya gelince sıfıra iner.' },
      { kind: 'calc', text: '100 ms’de **6 kenar** sayıldı. Kenar başına 0,52 cm ise hız kaç cm/s?', unit: 'cm/s', answer: 31.2, tol: 0.05, why: 'v = 6 × 0,52 cm / 0,1 s = 31,2 cm/s.' },
      { kind: 'predict', text: 'KP büyük, KI = 0 ise robot yokuşta ne yapar?', options: ['Tam 30 cm/s gider', 'Hedefin altında kalıcı bir hızla gider (kalıcı hata)', 'Durur', 'Geri gider'], answer: 1, why: 'P terimi ancak hata varken ek PWM verir: yokuşta gereken ek PWM için hep bir hata kalmalıdır. I terimi bu kalıcı hatayı sıfırlar.' },
      { text: '**Kod görevi:** hız denetimini aç: robot rampayı çıkıp insin, hızın 30 cm/s’ten sapmasının karekök ortalaması **6,5 cm/s’ten küçük** olsun ve hedefe varsın.', code: true, solution: ROBOT_CODE.hillspeed, check: (x) => { const s = robotStats(); return onTrack('hillspeed') && !!s?.goal && s.collisions === 0 && (s.speedRms ?? 99) < 6.5 && noError(x); }, why: 'Her teker kendi hızını ölçer; P anında tepki verir, I yokuşta gereken ek PWM’i bulur, süzgeç ve integral sınırı salınımı küçültür.' },
    ],
    quiz: [
      { q: 'Açık çevrim denetim neyi göremez?', options: ['Kodu', 'Yük, eğim ve pil değişimini', 'PWM’i', 'Hiçbir şeyi göremez değil'], answer: 1, explain: 'Ölçüm yoksa düzeltme de yoktur.' },
      { q: 'PI’de I teriminin işi nedir?', options: ['Gürültüyü azaltmak', 'Kalıcı hatayı (yokuşta gereken ek PWM’i) zamanla bulmak', 'Hızı ölçmek', 'Freni bırakmak'], answer: 1, explain: 'Hata sürdükçe integral büyür ve çıkışı artırır.' },
      { q: 'Enkoder hızını neden süzgeçten geçiririz?', options: ['Daha hızlı olsun', 'Kısa pencerede kenar sayımı kaba: ölçüm zıplar', 'Pil için', 'Gerek yok'], answer: 1, explain: '100 ms’de ~6 kenar → ±1 kenar ≈ ±5 cm/s.' },
    ],
    summary: ['Hız = kenar × adım / süre.', 'Açık çevrim yokuşta durur; kapalı çevrim farkı kapatır.', 'P anında, I kalıcı hatada; süzgeç ve integral sınırı salınımı azaltır.'],
    further: 'KI’yi 0 yap: yokuşta hız ne kadar düşük kalıyor? Sonra denetimi 50 ms’de bir çalıştır ve süzgeci kaldır: neden titriyor? İleri: kenarlar arası süreyi micros() ile ölçerek (periyot) çok daha ince hız ölçümü yap.',
  },
];
