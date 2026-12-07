// Seviye 21 — Drone
// İtki ve pervane, motor KV ve pil, tasarım hesabı, PID ayarı, uçuş modları, otonom görev kodu, engel algılama ve keşif.
// Devre dersleri itki standıyla; tasarım/uçuş dersleri Drone atölyesinde (Araçlar → 🛩 Drone atölyesi) yapılır.
import { DRONE_PROJECTS } from '../presets-drone.js';
import { serialHas, lastNum, stateOf, sketch, sym, ARROW_DEF, plot } from './kit.js';

/** Drone atölyesi açıldıysa son durum (ders adımları okur). */
const drone = () => globalThis.__droneShop?.lessonStats?.() || null;
const project = (name) => DRONE_PROJECTS.find((p) => p.name.startsWith(name)).build();
const bldc = (x) => stateOf(x, 'bldc');
const escSt = (x) => stateOf(x, 'esc');

const thrustCurve = plot({
  series: [
    { fn: (g) => 1850 * g * g, label: 'itki (g)', color: '#38bdf8' },
    { fn: (g) => 1850 * g ** 1.5 * 0.8, label: 'güç (bağıl)', color: '#f59e0b', dash: true },
  ],
  x0: 0,
  x1: 1,
  y0: 0,
  y1: 1900,
  xlabel: 'gaz (0–1)',
  ylabel: 'itki (g)',
  marks: [{ x: 0.5, y: 462, label: '%50 gaz ≈ ¼ itki' }],
});

const stepFig = plot({
  series: [
    { pts: [[0, 0], [0.3, 0], [0.3, 1], [1.5, 1]], label: 'hedef', color: '#94a3b8', dash: true },
    { fn: (t) => (t < 0.3 ? 0 : 1 - Math.exp(-(t - 0.3) * 9) * Math.cos((t - 0.3) * 16) * 1), label: 'az sönümlü', color: '#f59e0b' },
    { fn: (t) => (t < 0.3 ? 0 : 1 - Math.exp(-(t - 0.3) * 14)), label: 'iyi', color: '#22c55e' },
  ],
  x0: 0,
  x1: 1.5,
  y0: -0.1,
  y1: 1.5,
  xlabel: 'zaman (s)',
  ylabel: 'açı / hedef',
});

export const L21 = [
  // ------------------------------------------------------------------ 21.1 itki
  {
    id: 'l21-itki',
    level: 21,
    title: '21.1 İtki ve pervane',
    tagline: 'Pervane havayı aşağı iter, hava drone’u yukarı',
    duration: '35 dk',
    parts: ['Arduino Uno', '4S LiPo', '45 A ESC', '2207 fırçasız motor + 5" pervane', 'HX711 + yük hücresi', 'Potansiyometre'],
    goals: ['Statik itkinin devrin karesiyle arttığını ölçmek', 'Pervane çapı ve adımının etkisini bilmek', 'İtki standında gaz–itki eğrisi çıkarmak'],
    theory: [
      { h: 'İtki nereden gelir?' },
      { p: 'Pervane kanatları birer küçük kanat profilidir: döndükçe havayı aşağı doğru hızlandırır. Newton’un üçüncü yasası: hava aşağı itilince pervane yukarı itilir. Statik itki: **T = Ct · ρ · n² · D⁴** (n: devir/saniye, D: çap metre, ρ ≈ 1,225 kg/m³, Ct: pervaneye özgü katsayı ≈ 0,08–0,15).' },
      { fig: thrustCurve },
      { p: 'İtki **devrin karesiyle** artar; çekilen güç ise yaklaşık **n³** ile. Bu yüzden gazı ikiye katlamak itkiyi dörde katlar ama akımı çok daha fazla artırır. Grafikteki gibi yarım gaz, tam itkinin yalnızca dörtte biri civarıdır.' },
      { h: 'Çap, adım, kanat sayısı' },
      { table: { head: ['Değişiklik', 'İtki', 'Akım / güç', 'Not'], rows: [['Çap ↑ (5" → 6")', '× (6/5)⁴ ≈ 2,1', 'çok artar', 'gövdeye sığmalı'], ['Adım ↑ (4,3 → 5)', '↑ (ileri uçuşta daha çok)', '↑', 'daha hızlı uçar'], ['Kanat 2 → 3', '≈ %15–20 ↑', '↑', 'daha çok tutuş, daha az verim'], ['Devir ↑', '∝ n²', '∝ n³', 'uç hızı Mach 0,6’ya yaklaşmamalı']] } },
      { h: 'İtki standı' },
      { p: 'Motor bir **yük hücresi**nin ucuna bağlanır. Pervane havayı aşağı itince hücre itki kadar kuvvet ölçer; **HX711** 24 bit ADC bu çok küçük gerilim farkını sayıya çevirir. Kod önce boşta **dara** alır (tare), sonra bilinen bir ağırlıkla bulunan katsayıya bölerek gram verir.' },
      { box: 'warn', text: 'Gerçek standda: pervaneyi ilk denemede **takma**, motoru sağlam vidala, pervanenin dönme düzleminde durma. 5" pervane tam gazda saatte ~400 km uç hızına ulaşır.' },
    ],
    setup: () => project('Drone motoru itki'),
    setupText: 'İtki standı hazır: pot **A0** → gaz (1000–2000 µs) → ESC (pin 9) → 2207 motor + 5" pervane; HX711 DT 3, SCK 2. Pot başta en düşükte: ESC silahlanır.',
    steps: [
      { text: 'Simülasyonu başlat, ESC silahlansın; sonra **Gaz** potunu yaklaşık **%40**’a çevir. Motor en az **10 000 dev/dk** dönsün.', check: (x) => escSt(x)?.phase === 'armed' && (bldc(x)?.rpm ?? 0) > 10000, why: 'ESC açılışta gazı en düşük görünce silahlanır; pot darbe genişliğini artırınca motor hızlanır.' },
      { kind: 'measure', text: 'Bu gazda itki kaç gram? (Seri çizicideki **itki_g** ya da motor kartındaki itki)', unit: 'g', answer: (x) => bldc(x)?.thrustG ?? 0, tol: 0.1, abs: 15, why: 'Yük hücresi motorun itkisini doğrudan ölçer; değer birkaç gram titrer (4 örnek ortalaması).' },
      { kind: 'calc', text: '10 000 dev/dk’da itki **400 g**. Aynı pervanede **20 000 dev/dk**’da yaklaşık kaç g?', unit: 'g', answer: 1600, tol: 0.03, why: 'T ∝ n²: devir 2 katı → itki 4 katı = 1600 g.' },
      { kind: 'predict', text: 'Aynı devirde 5" yerine **6"** pervane takarsan itki yaklaşık ne olur?', options: ['%20 artar', '~2 katına çıkar', 'Değişmez', 'Azalır'], answer: 1, why: 'T ∝ D⁴: (6/5)⁴ ≈ 2,07. Ama motor aynı devri bu yükte veremez: akım çok artar.' },
      { kind: 'calc', text: 'Ct = **0,1**, ρ = 1,225 kg/m³, n = **400 dev/s**, D = **0,127 m**. Statik itki kaç N?', unit: 'N', answer: 5.1, tol: 0.03, why: 'T = 0,1 · 1,225 · 400² · 0,127⁴ ≈ 5,1 N ≈ 520 g.' },
      { text: 'Gazı **tam**a aç: itki **1200 g**’ın üzerine çıksın. Seri porttaki `itki_g` değerini izle.', check: (x) => (bldc(x)?.thrustG ?? 0) > 1200 && (lastNum(x, /itki_g:(-?\d+)/) ?? 0) > 1000, why: '2207 1750KV + 5" pervane 4S’de ~1,7–1,9 kg itki verir; pil sarkması bunu biraz düşürür.' },
    ],
    quiz: [
      { q: 'Devir iki katına çıkarsa itki?', options: ['2 kat', '4 kat', '8 kat', 'Değişmez'], answer: 1, explain: 'T ∝ n².' },
      { q: 'HX711’in görevi nedir?', options: ['Motoru sürmek', 'Yük hücresinin mikrovolt seviyesindeki sinyalini sayıya çevirmek', 'Pili şarj etmek', 'PWM üretmek'], answer: 1, explain: '24 bit ADC + kazanç yükselteci.' },
      { q: 'Pervane uç hızı neden sınırlanır?', options: ['Renk değiştirir', 'Ses hızına yaklaşınca verim düşer, gürültü artar', 'Pil patlar', 'ESC yanar'], answer: 1, explain: 'Mach 0,6 üstünde sıkıştırılabilirlik etkileri başlar.' },
    ],
    summary: ['T = Ct·ρ·n²·D⁴: itki devrin karesi, çapın dördüncü kuvveti.', 'Güç ∝ n³: tam gaz çok pahalıdır.', 'İtki standı: yük hücresi + HX711, dara ve katsayı.'],
    further: 'Gazı %10 adımlarla artırıp her adımda itkiyi ve pil akımını (ESC kartı) not et; **g/W verim**inin gaz arttıkça nasıl düştüğünü çiz.',
  },

  // ------------------------------------------------------------------ 21.2 KV ve pil
  {
    id: 'l21-kv',
    level: 21,
    title: '21.2 Motor KV, ESC ve LiPo pil',
    tagline: 'KV × gerilim = devir; C × kapasite = akım',
    duration: '35 dk',
    parts: ['Arduino Uno', '4S 1300 mAh LiPo', '45 A ESC', '2207 1750KV motor', 'Buton'],
    goals: ['KV değerinden boşta devri hesaplamak', 'LiPo C değeri ve hücre sayısını okumak', 'ESC kalibrasyonunu ve silahlanmayı anlamak'],
    theory: [
      { h: 'KV nedir?' },
      { p: '**KV**, fırçasız motorun yüksüz devrinin volt başına değeridir: 1750KV motor 16,8 V’ta yüksüz ~**29 400 dev/dk** döner. Yük altında (pervane) devir düşer. Düşük KV motor büyük pervaneyi yüksek gerilimle; yüksek KV motor küçük pervaneyi düşük gerilimle sürer. **Kt = 9,55 / KV** (N·m/A): düşük KV → amper başına daha çok tork.' },
      { table: { head: ['Drone', 'Motor', 'KV', 'Pil', 'Pervane'], rows: [['Tiny whoop', '0802', '19 000', '1S', '31 mm'], ['5" freestyle', '2207', '1750–2450', '4–6S', '5"'], ['7" uzun menzil', '2806,5', '1300', '6S', '7"'], ['F450', '2212', '920', '3S', '10"']] } },
      { h: 'ESC: elektronik hız kontrolcüsü' },
      { p: 'Fırçasız motorun üç sargısı sırayla anahtarlanmalıdır: ESC bunu MOSFET köprüleriyle yapar. Girişi servo gibi **1000–2000 µs** darbedir. Açılışta gaz en düşükteyse **silahlanır** (bip bip); açılışta gaz en yüksekteyse **kalibrasyon** kipine girer ve sonraki en düşük değeri kaydeder.' },
      { fig: sketch(`${ARROW_DEF}${sym.box(60, 80, 80, 44, 'Arduino')}${sym.arrow(100, 80, 150, 80, '1000–2000 µs')}${sym.box(195, 80, 80, 44, 'ESC')}${sym.arrow(235, 80, 285, 80, 'A B C')}${sym.box(325, 80, 70, 44, 'BLDC')}${sym.box(195, 150, 80, 30, 'LiPo 4S')}${sym.wire([[195, 135], [195, 102]])}`, 380, 175) },
      { h: 'LiPo pil' },
      { p: 'Bir LiPo hücresi 4,2 V dolu, 3,7 V nominal, **3,3–3,5 V** boş sayılır (altı hücreye zarar verir). **4S** = 4 seri hücre (16,8 V dolu). **C değeri** sürekli akım sınırıdır: 1300 mAh 100C → 130 A. Gerçekte iç direnç akımla gerilimi düşürür (**sarkma**); yüksek akımda pil ısınır.' },
      { box: 'tip', text: 'Kullanılabilir kapasite ~%80’dir: uçuş süresi ≈ 0,8 · kapasite (Ah) / ortalama akım (A) · 60 dk.' },
    ],
    setup: () => project('ESC kalibrasyonu'),
    setupText: 'ESC kalibrasyon devresi: kod açılışta 2000 µs, sonra 1000 µs gönderir; butona (pin 4) her basışta gaz %10 artar.',
    steps: [
      { text: 'Simülasyonu başlat. ESC kalibrasyonu bitsin ve silahlansın (seri port: **“Hazir”**).', check: (x) => serialHas(x, 'Hazir') && escSt(x)?.phase === 'armed', why: 'Açılışta 2000 µs → kalibrasyon kipi; ardından 1000 µs en düşük olarak kaydedilir ve ESC silahlanır.' },
      { kind: 'calc', text: '**1750KV** motor dolu 4S pille (**16,8 V**) yüksüz kaç dev/dk döner?', unit: 'dev/dk', answer: 29400, tol: 0.02, why: '1750 × 16,8 = 29 400 dev/dk. Pervaneyle yük altında ~%70’i kadar.' },
      { text: 'Butona basarak gazı **%30**’a çıkar; motor dönsün.', check: (x) => (lastNum(x, /Gaz: %(\d+)/) ?? 0) >= 30 && (bldc(x)?.rpm ?? 0) > 5000, why: 'writeMicroseconds(1000 + gaz·10): %30 → 1300 µs.' },
      { kind: 'measure', text: 'ESC’nin pilden çektiği akım kaç A? (ESC kartında **I**)', unit: 'A', answer: (x) => Math.abs(escSt(x)?.I ?? 0), tol: 0.12, abs: 0.3, why: 'Akım gazla hızla artar: güç ∝ n³.' },
      { kind: 'calc', text: '**1300 mAh 100C** pilin izin verdiği sürekli akım kaç A?', unit: 'A', answer: 130, tol: 0.01, why: '1,3 Ah × 100 = 130 A. 4 motor × 30 A tam gaz = 120 A: sınıra yakın.' },
      { kind: 'calc', text: 'Ortalama **15 A** çeken drone, 1300 mAh pilin %80’ini kullanırsa kaç dakika uçar?', unit: 'dk', answer: 4.16, tol: 0.03, why: '0,8 · 1,3 / 15 · 60 ≈ 4,2 dk. Freestyle uçuşları bu yüzden kısadır.' },
      { kind: 'predict', text: '2207 motora **2450KV** yerine aynı pil ve pervaneyle takarsan?', options: ['Daha az akım', 'Daha çok devir ve akım; motor ve pil daha çok ısınır', 'Değişmez', 'Motor dönmez'], answer: 1, why: 'Aynı gerilimde daha yüksek devir → itki ve güç (∝ n³) artar.' },
    ],
    quiz: [
      { q: 'KV değeri neyi gösterir?', options: ['Volt başına yüksüz devir', 'Kilovolt', 'Kilogram itki', 'Verim'], answer: 0, explain: 'dev/dk/V.' },
      { q: 'Bir LiPo hücresi hangi gerilimin altına düşürülmemeli?', options: ['4,2 V', '3,7 V', '~3,3–3,5 V', '1,5 V'], answer: 2, explain: 'Aşırı boşalma hücreyi kalıcı bozar, şişirir.' },
      { q: 'ESC açılışta tam gaz görürse?', options: ['Silahlanır', 'Kalibrasyon kipine girer', 'Yanar', 'Ters döner'], answer: 1, explain: 'Sonraki en düşük değeri de kaydedip aralığı öğrenir.' },
    ],
    summary: ['Yüksüz devir = KV × V; Kt = 9,55/KV.', 'C × kapasite = sürekli akım; uçuş süresi ≈ 0,8·Ah/A·60.', 'ESC: 1000–2000 µs; açılışta düşük → silahlanma, yüksek → kalibrasyon.'],
    further: 'İtki standı projesinde pot tam gazdayken LiPo kartında gerilimin ne kadar sarktığına bak: V = E − I·R_iç.',
  },

  // ------------------------------------------------------------------ 21.3 tasarım
  {
    id: 'l21-tasarim',
    level: 21,
    title: '21.3 Drone tasarım hesabı',
    tagline: 'İtki/ağırlık, askı gazı, uçuş süresi',
    duration: '40 dk',
    parts: ['Drone atölyesi (Tasarla)'],
    goals: ['İtki/ağırlık oranını ve askı gazını yorumlamak', 'Uçuş süresi–ağırlık dengesini kurmak', 'Uyarıları okuyup tasarımı düzeltmek'],
    theory: [
      { h: 'İtki/ağırlık (T/W)' },
      { p: 'Tüm motorların tam gaz itkisinin kalkış ağırlığına oranıdır. **T/W = 1** ancak havada asılı kalır; **2** sakin uçuş; **4–6** kameralı/uzun menzil; **8–12** freestyle/yarış. T/W yükseldikçe manevra payı artar ama motor ve pil ağırlaşır.' },
      { table: { head: ['Tür', 'T/W', 'Askı gazı', 'Uçuş'], rows: [['Kameralı / F450', '3–5', '%35–45', '12–20 dk'], ['5" freestyle', '8–12', '%20–30', '3–6 dk agresif'], ['7" uzun menzil', '4–6', '%25–35', '15–30 dk'], ['Kargo heksa', '2,5–3,5', '%45–55', '10–18 dk']] } },
      { h: 'Askı noktası' },
      { p: 'Askıda her motor ağırlığın 1/n’ini taşır. Atölye bu itki için motor–pervane–pil denge noktasını çözer: **V_eff = d·V_pil**, **I = (V_eff − ω/Kv)/Rm**, motor torku = pervane torku. Sonuç: askı gazı, akım, verim (g/W) ve uçuş süresi.' },
      { h: 'Ağırlık sarmalı' },
      { p: 'Daha büyük pil daha uzun uçuş verir, ama daha ağırdır → askı akımı artar → kazanç azalır. Bir noktadan sonra pil büyütmek süreyi **kısaltır**. Uzun menzil için düşük KV + büyük pervane + yüksek enerji yoğunluklu **Li-ion** iyi bir çözümdür (ama C değeri düşüktür).' },
      { box: 'warn', text: 'Atölyedeki **⛔ kırmızı** uyarılar (pervane gövdeye sığmıyor, ESC/pil aşırı akım) gerçek hayatta yanık ya da kırık demektir. **⚠ sarı** uyarılar sınırda çalışma demektir.' },
    ],
    world: { drone: { tab: 'design' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Tasarla** sekmesi.',
    steps: [
      { text: 'Drone atölyesinde **Tasarla** sekmesini aç ve **5" Freestyle (4S)** hazır tasarımını seç.', check: () => drone()?.sel?.frame === 'fs5', why: 'Hazır tasarım gerçekçi bir başlangıçtır: 2207 motor, 5" pervane, 4S 1300 mAh.' },
      { kind: 'measure', text: 'Kartlarda **itki/ağırlık** oranı kaç?', unit: '', answer: () => drone()?.design?.tw ?? 8.5, tol: 0.05, why: '4 × ~1,85 kg itki / ~0,55 kg ≈ 8,5: freestyle için tipik.' },
      { kind: 'calc', text: 'Kalkış ağırlığı **870 g**, dört motorun toplam tam gaz itkisi **3490 g**. T/W kaç?', unit: '', answer: 4.01, tol: 0.02, why: '3490 / 870 ≈ 4,0: kameralı drone için uygun, akrobasi için az.' },
      { kind: 'predict', text: '5" tasarıma **4S 1300** yerine çok daha büyük bir pil takarsan askı gazı ne olur?', options: ['Düşer', 'Artar (ağırlık arttı)', 'Değişmez', 'Sıfır olur'], answer: 1, why: 'Ağırlık arttıkça askıda gereken itki ve gaz artar; manevra payı azalır.' },
      { text: '**Tasarım görevi:** Parçaları değiştirerek **T/W ≥ 4** ve **agresif uçuş süresi ≥ 8 dk** olan, kırmızı uyarısı olmayan bir tasarım yap.', check: () => { const A = drone()?.design; return !!A && A.tw >= 4 && A.tAgg >= 8 && !A.warn.some((w) => w.level === 'err'); }, why: 'Düşük KV motor + büyük pervane + Li-ion pil: verim (g/W) yükselir, uçuş süresi uzar.' },
    ],
    quiz: [
      { q: 'T/W = 1 olan drone?', options: ['Hızla tırmanır', 'Ancak tam gazda asılı kalır', 'Uçamaz', 'Ters uçar'], answer: 1, explain: 'Hiç manevra payı yok.' },
      { q: 'Askı gazı %75 çıktı. Ne yapılmalı?', options: ['Daha ağır pil', 'Daha güçlü motor/pervane ya da daha hafif gövde', 'PID artır', 'Hiçbir şey'], answer: 1, explain: 'Askı gazı ~%50’nin altında olmalı ki manevra ve rüzgâr payı kalsın.' },
    ],
    summary: ['T/W: manevra payı; askı gazı ≤ %50.', 'Uçuş süresi ≈ 0,8·Ah / I_ort; ağırlık sarmalına dikkat.', 'Kırmızı uyarı = gerçek hayatta arıza.'],
    further: 'Heksa kargo tasarımında yükü 500 g’dan 900 g’a çıkar; T/W hangi değerin altına düşünce atölye uyarı veriyor?',
  },

  // ------------------------------------------------------------------ 21.4 PID
  {
    id: 'l21-pid',
    level: 21,
    title: '21.4 Uçuş kartı ve PID ayarı',
    tagline: 'Hedef açıya hızlı, aşmadan, salınmadan',
    duration: '45 dk',
    parts: ['Drone atölyesi (PID ayarı)'],
    goals: ['Çift döngülü (açı → oran) kontrolü anlamak', 'Adım cevabında yükselme, aşım ve oturma süresini okumak', 'P, D ve FF ile cevabı düzeltmek'],
    theory: [
      { h: 'Kontrol döngüleri' },
      { p: 'Uçuş kartı saniyede binlerce kez jiroskobu okur. **Dış döngü** (açı modu) açı hatasını istenen **dönüş hızına** çevirir; **iç döngü** (oran PID) bu hıza ulaşmak için motorlara fark komutu verir. **Mikser** roll/pitch/yaw komutlarını dört motora dağıtır.' },
      { fig: sketch(`${ARROW_DEF}${sym.box(55, 70, 70, 36, 'açı P')}${sym.arrow(90, 70, 135, 70, 'ω hedef')}${sym.box(175, 70, 70, 36, 'oran PID')}${sym.arrow(210, 70, 245, 70)}${sym.box(280, 70, 60, 36, 'mikser')}${sym.arrow(310, 70, 350, 70, 'M1–4')}${sym.text(190, 140, 'jiroskop (gyro) → iç döngü, açı tahmini → dış döngü')}`, 380, 160) },
      { h: 'Terimler' },
      { table: { head: ['Terim', 'Etkisi', 'Fazlası'], rows: [['P', 'hataya orantılı tepki: hız', 'aşım, hızlı titreşim'], ['I', 'kalıcı hatayı ve rüzgârı siler', 'yavaş salınım, “I-windup”'], ['D', 'hatanın değişimine karşı: sönüm', 'gürültü, motor ısınması'], ['FF (ileri besleme)', 'çubuk hareketine doğrudan tepki', 'aşım (P’den bağımsız)']] } },
      { fig: stepFig },
      { p: '**Yükselme süresi** (%10 → %90), **aşım** (% olarak hedefin ne kadar üstüne çıktı), **oturma süresi** (±%5 bandına girip kaldığı an), **salınım** sayısı. İyi bir ayar: hızlı yükselme, %10’dan az aşım, salınım yok.' },
      { box: 'tip', text: 'Gerçek drone’da D terimi gürültüyü de büyütür: D-terimi **alçak geçiren filtre**den geçer ve ölçümden (setpoint’ten değil) alınır. Motorlar sıcaksa D fazladır.' },
    ],
    world: { drone: { tab: 'pid' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **PID ayarı** sekmesi.',
    steps: [
      { text: 'PID sekmesinde **Oran darbesi (akro)** manevrasını çalıştır.', check: () => drone()?.tune?.kind === 'rate', why: 'Oran adımı iç döngüyü doğrudan dener: çubuk aniden tam sağa.' },
      { kind: 'measure', text: 'Metrik tablosunda **aşım** yüzde kaç?', unit: '%', answer: () => drone()?.tune?.metrics?.overshoot ?? 0, tol: 0.1, abs: 1, why: 'Dengeli profilde aşım ~%10: FF ve P birlikte hızlı tepki verir.' },
      { kind: 'predict', text: 'Roll **D**’yi 30’dan 5’e düşürürsen oran darbesinde ne görürsün?', options: ['Daha az aşım', 'Büyük aşım ve salınım', 'Hiç tepki yok', 'Daha yavaş yükselme, aşımsız'], answer: 1, why: 'Sönüm (D) azalınca P’nin itişini frenleyen kuvvet kalmaz.' },
      { text: 'Roll **P**’yi **110**’a, **D**’yi **5**’e çek ve oran darbesini yeniden çalıştır: **aşım %30’u aşsın**.', check: () => (drone()?.tune?.kind === 'rate' && (drone()?.tune?.metrics?.overshoot ?? 0) > 30) || false, why: 'Az sönümlü sistem: cevap hedefi aşar ve birkaç kez salınır (grafikte ~12 Hz titreşim).' },
      { text: '**Ayar görevi:** P, D ve FF’yi düzelt; oran darbesinde **aşım < %12**, salınım **≤ 1** olsun.', check: () => { const t = drone()?.tune; return t?.kind === 'rate' && t.metrics && t.metrics.overshoot < 12 && t.metrics.osc <= 1; }, why: 'D sönüm ekler, P’yi azaltmak itişi yumuşatır; FF çubuk tepkisini P’ye yük bindirmeden hızlandırır.' },
    ],
    quiz: [
      { q: 'Drone’un motorları uçuştan sonra çok sıcak ve titreşimli. Olası neden?', options: ['D çok yüksek', 'I çok düşük', 'Pil dolu', 'Pervane büyük'], answer: 0, explain: 'D gürültüyü büyütür: motorlar yüksek frekansta sürekli düzeltir.' },
      { q: 'Rüzgârda drone yavaşça bir yana kayıyor (açı modunda). Hangi terim düzeltir?', options: ['P', 'I', 'D', 'FF'], answer: 1, explain: 'Sürekli dış etkiye karşı integral birikir.' },
      { q: 'FF neye tepki verir?', options: ['Hataya', 'Çubuk (setpoint) değişimine', 'Pile', 'GPS’e'], answer: 1, explain: 'İleri besleme hatayı beklemeden komut verir.' },
    ],
    summary: ['Açı döngüsü → oran PID → mikser → motorlar.', 'Yükselme, aşım, oturma, salınım: adım cevabının dili.', 'P hız, D sönüm, I kalıcı hata, FF çubuk tepkisi.'],
    further: 'Gürültü kutusunu aç; D’yi 45’e çıkarınca motor komutlarındaki titreşim grafikte nasıl değişiyor?',
  },

  // ------------------------------------------------------------------ 21.5 uçuş modları
  {
    id: 'l21-mod',
    level: 21,
    title: '21.5 Uçuş modları',
    tagline: 'Akro, açı, irtifa tut, konum tut',
    duration: '35 dk',
    parts: ['Drone atölyesi (Uç)'],
    goals: ['Modların hangi sensörü ve döngüyü kullandığını bilmek', 'Klavye/joystick ile kalkış, askı ve iniş yapmak', 'Rüzgârda konum tutmayı gözlemek'],
    theory: [
      { h: 'Modlar' },
      { table: { head: ['Mod', 'Çubuk ne ister', 'Sensör', 'Bırakınca'], rows: [['Akro (oran)', 'dönüş hızı', 'jiroskop', 'olduğu açıda kalır'], ['Açı', 'eğim açısı', 'jiro + ivmeölçer', 'düzleşir, sürüklenir'], ['İrtifa tut', 'açı + tırmanma hızı', '+ barometre', 'yükseklik sabit'], ['Konum tut (GPS)', 'hız', '+ GPS/pusula', 'yerinde durur']] } },
      { h: 'Mode 2 kumanda' },
      { p: 'Sol çubuk: **gaz** (yukarı/aşağı) ve **yaw** (sola/sağa dönüş). Sağ çubuk: **pitch** (ileri/geri) ve **roll** (yana yatma). Atölyede klavye: **W/S** gaz, **A/D** yaw, **oklar** pitch/roll, **Boşluk** silahla, **T** otomatik kalkış, **L** iniş, **H** eve dönüş.' },
      { h: 'Güvenlik' },
      { p: 'Uçuş kartı ancak gaz sıfır ve drone düzken **silahlanır**. Kumanda sinyali kesilirse (**failsafe**) ya da pil kritikse otomatik iner; GPS varsa eve döner. Drone ters dönerse ya da çarparsa motorlar kapanır.' },
      { box: 'tip', text: 'Yeni başlayan için **Konum tut** en kolayı, **Akro** en zorudur ama freestyle ve yarış pilotları akroda uçar: drone tam olarak istediğin açıda kalır.' },
    ],
    world: { drone: { tab: 'fly' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Uç** sekmesi.',
    steps: [
      { text: '**Uç** sekmesinde silahla ve kalk (**T** otomatik kalkış ya da W): drone en az **2 m** yükselsin.', check: () => (drone()?.flight?.maxAlt ?? 0) >= 2, why: 'Otomatik kalkış irtifa döngüsüyle 2–3 m’ye çıkar, sonra kumandayı sana bırakır.' },
      { kind: 'predict', text: '**Açı** modunda sağ çubuğu bırakırsan drone ne yapar?', options: ['Olduğu eğimde kalır', 'Düzleşir ama rüzgârla sürüklenebilir', 'Yere iner', 'Ters döner'], answer: 1, why: 'Açı modu hedef eğimi sıfıra çeker; konum tutmadığı için rüzgâr onu sürükler.' },
      { text: '**İrtifa tut** ya da **Konum tut** kipinde **10 saniye** uç.', check: () => (drone()?.flight?.modeT ?? 0) >= 10, why: 'Barometre ve (varsa) GPS döngüleri gazı ve eğimi senin yerine ayarlar.' },
      { kind: 'calc', text: 'Drone 5 m/s rüzgârda açı modunda bırakıldı ve 4 s boyunca rüzgârla aynı hızda sürüklendi. Ne kadar kaydı?', unit: 'm', answer: 20, tol: 0.02, why: '5 × 4 = 20 m. Konum tut modu bu kaymayı GPS ile sıfıra çeker.' },
    ],
    quiz: [
      { q: 'Hangi modda çubuğu bırakınca drone olduğu açıda kalır?', options: ['Açı', 'Akro', 'Konum tut', 'İrtifa tut'], answer: 1, explain: 'Akro yalnızca dönüş hızını kontrol eder; hız sıfır → açı sabit.' },
      { q: 'İrtifa tutma için hangi sensör gerekir?', options: ['GPS', 'Barometre (ya da lidar)', 'Kamera', 'Pusula'], answer: 1, explain: 'Hava basıncı yükseklikle düşer.' },
    ],
    summary: ['Akro: oran; Açı: eğim; İrtifa: + barometre; Konum: + GPS.', 'Mode 2: sol gaz/yaw, sağ pitch/roll.', 'Silahlanma koşulları ve failsafe güvenlik içindir.'],
    further: 'Rüzgârı 6 m/s yap ve sırasıyla açı, irtifa ve konum modlarında askıda kal; hangisinde ne kadar sürüklendiğini karşılaştır.',
  },

  // ------------------------------------------------------------------ 21.6 otonom görev
  {
    id: 'l21-gorev',
    level: 21,
    title: '21.6 Otonom görev kodu',
    tagline: 'kalkis(), git(), in(): drone’u kodla uçur',
    duration: '45 dk',
    parts: ['Drone atölyesi (Görev)'],
    goals: ['Görev API’sini (kalkis, git, bekle, in, yukBirak) kullanmak', 'Koordinat sisteminde rota planlamak', 'Halka parkurunu ve hassas inişi kodla bitirmek'],
    theory: [
      { h: 'Görev kartı' },
      { p: 'Görev sekmesindeki kod Arduino’ya benzer: `setup()` bir kez çalışır. Hareket komutları **engelleyicidir**: `git(x, y, h)` drone hedefe varınca (ya da zaman aşımında) döner. Konumlar metre: **X doğu, Y kuzey, h yükseklik**. Uçuş kartı arka planda konum tutma ve PID döngülerini çalıştırır.' },
      { table: { head: ['Komut', 'Ne yapar'], rows: [['kalkis(h)', 'silahlan, h metreye tırman'], ['git(x, y, h)', 'noktaya uç (hizAyarla ile hız)'], ['ileri(m), don(°)', 'burnun yönüne göre hareket'], ['bekle(ms)', 'yerinde bekle'], ['in()', 'bulunduğu yere in, motorları kapat'], ['yukBirak()', 'paketi bırak'], ['irtifa(), konumX(), pil()', 'durum oku']] } },
      { h: 'Rota planlama' },
      { p: 'Engellerin üstünden geç: önce **yüksel**, sonra yatay git, hedefin üstünde **alçal**. Halkadan geçmek için halkanın **önündeki** ve **arkasındaki** noktaları sırayla ver: drone düz bir çizgide geçer.' },
      { fig: sketch(`${ARROW_DEF}${sym.dot(40, 130)}${sym.text(40, 150, 'ev (0,0)')}${sym.arrow(40, 130, 40, 60, 'kalkis(3)')}${sym.arrow(40, 60, 200, 60, 'git(12,0,3)')}${sym.box(130, 60, 10, 30)}${sym.arrow(200, 60, 320, 60)}${sym.arrow(320, 60, 320, 125, 'in()')}`, 380, 165) },
      { box: 'tip', text: 'Hassas inişte hedefin üstünde **alçalıp bekle** (`bekle(1500)`): drone sallanmayı bitirsin, sonra `in()`. Rüzgârlı görevde konum tutma her şeyi düzeltmez; düşük hız (`hizAyarla(2)`) daha isabetlidir.' },
    ],
    world: { drone: { tab: 'mission', mission: 'halka' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi.',
    steps: [
      { text: '**Görev** sekmesinde **Halka parkuru**nu seç ve örnek kodu çalıştır: dört halkadan sırayla geç.', check: () => { const m = drone()?.mission; return m?.id === 'halka' && m.ok; }, why: 'git() komutları her halkanın önünden ve arkasından geçen bir çizgi çizer.' },
      { kind: 'calc', text: 'Drone (0, 0)’dan (12, 16)’ya **4 m/s** ile düz uçuyor. Kaç saniye sürer?', unit: 's', answer: 5, tol: 0.03, why: 'Uzaklık √(12² + 16²) = 20 m; 20 / 4 = 5 s (hızlanma/yavaşlama hariç).' },
      { kind: 'predict', text: 'Hassas inişte `git()` ile hedefe varır varmaz `in()` dersen ne olur?', options: ['Tam merkeze iner', 'Sallanma bitmeden indiği için merkezden kayar', 'İnmez', 'Kalkış noktasına döner'], answer: 1, why: 'Drone hedefe varırken hâlâ biraz hızlıdır ve eğimlidir; kısa bekleme salınımı söndürür.' },
      { text: '**Kod görevi:** **Hassas iniş** görevini en az **★★** ile bitir (merkeze yakın in).', check: () => { const m = drone()?.mission; return m?.id === 'inis' && m.ok && m.stars >= 2; }, why: 'Yüksekten git → hedefin üstünde alçal → bekle → in: endüstriyel teslimat dronlarının iniş sırası.' },
      { text: '**Paket teslimatı** görevini bitir: paketi alana bırak ve eve dön.', check: () => { const m = drone()?.mission; return m?.id === 'teslimat' && m.ok; }, why: 'yukBirak() sonrası drone hafifler: askı gazı düşer, uçuş kartı I terimiyle bunu düzeltir.' },
    ],
    quiz: [
      { q: 'git(x, y, h) neden “engelleyici”dir?', options: ['Kod hata verir', 'Drone hedefe varmadan sonraki satıra geçilmez', 'Motoru durdurur', 'GPS’i kapatır'], answer: 1, explain: 'Sıralı görev mantığı basitleşir.' },
      { q: 'Bir binanın arkasındaki hedefe en güvenli rota?', options: ['Doğrudan alçak uçuş', 'Önce binadan yükseğe çık, sonra git, sonra alçal', 'Binanın içinden', 'Geri geri'], answer: 1, explain: 'Dikey ayırma çarpışmayı önler.' },
    ],
    summary: ['kalkis → git … → in; konumlar X doğu, Y kuzey, h yükseklik.', 'Yüksel → yatay git → alçal → bekle → in.', 'Görev kodu uçuş kartının üstünde çalışır; PID ve konum döngüleri arka planda.'],
    further: '**Kare çiz** görevinde köşelere `bekle(500)` ekleyerek ortalama sapmayı düşürmeyi dene; **Rüzgârlı gün**de hızı düşürmenin etkisini ölç.',
  },

  // ------------------------------------------------------------------ 21.7 engelden kaçınma ve keşif
  {
    id: 'l21-engel',
    level: 21,
    title: '21.7 Engel algılama ve keşif uçuşu',
    tagline: 'onMesafe() ile ağaçların arasından geç, hedefleri fotoğrafla',
    duration: '45 dk',
    parts: ['Drone atölyesi (Görev)', 'Ön engel sensörü (ToF)'],
    goals: ['ToF mesafe sensörünün ölçüm ışınını ve sınırlarını anlamak', 'Durma mesafesini hıza göre hesaplamak', 'Sensörle karar veren bir döngü kurmak (ara → kay → ilerle)', 'Nokta listesiyle keşif rotası yazmak'],
    theory: [
      { h: 'ToF: ışığın gidiş-dönüş süresi' },
      { p: 'Ön engel sensörü (VL53L1X benzeri) kızılötesi bir darbe gönderir ve yansımanın dönüş süresini ölçer: **d = c·t / 2**. Menzili birkaç metredir; ölçüm tek bir çizgi değil, **dar bir koni**dir. Atölyede `onMesafe()` burnun önündeki engele uzaklığı (m, en çok 4) verir; `mesafeYon(a)` burundan **a derece** sağa (+) ya da sola (−) bakar.' },
      { table: { head: ['Komut', 'Değer'], rows: [['onMesafe()', 'öndeki engele uzaklık (m); engel yoksa 4'], ['mesafeYon(35)', '35° sağdaki uzaklık'], ['mesafeYon(-35)', '35° soldaki uzaklık'], ['(sensör yoksa)', '−1']] } },
      { h: 'Durma mesafesi' },
      { p: 'Engeli gördüğün an duramazsın: önce kod döngüsü ve sensör gecikmesi (**tepki süresi t_r**), sonra fren (**a** yavaşlama). Toplam: **d = v·t_r + v² / (2a)**. Drone yatırarak fren yapar; 25° eğimle a ≈ g·tan25° ≈ 4,6 m/s². Hız iki katına çıkınca fren mesafesi **dört katına** çıkar: sık ağaçlıkta yavaş uç.' },
      { box: 'mistake', text: 'Sensör yalnızca burnun yönüne bakar. `git()` yalnızca uzun yolda burnu hedefe çevirir; yan yana kayarken burun eski yönde kalır. Ormanda önce `don(-90)` ile burnu kuzeye çevir, sonra kısa adımlarla ilerle.' },
      { h: 'Keşif rotası: diziler ve döngü' },
      { p: 'Birden çok hedef noktasını iki diziye yaz (`float hx[] = {…}`, `float hy[] = {…}`) ve `for` döngüsüyle sırayla git → bekle → `fotografCek()`. Fotoğraf yalnızca hedefin **2 m** yakınında ve **4–10 m** yükseklikte sayılır: kamera yere bakar, çok alçakta görüş alanı dar, çok yüksekte çözünürlük düşük.' },
      { box: 'tip', text: 'Görev sekmesinde 2B haritada drone’un izine bak: ormanda sıra önünde yana kaydığı “merdiven” deseni, sensörle karar verdiği yerlerdir.' },
    ],
    world: { drone: { tab: 'mission', mission: 'orman' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi. Orman görevi tasarıma ön engel sensörünü (ToF) kendisi ekler.',
    steps: [
      { text: '**Görev** sekmesinde **Orman geçidi**ni seç ve örnek kodu çalıştır: drone taçların altında kalarak açıklığa insin.', check: () => { const m = drone()?.mission; return m?.id === 'orman' && m.ok; }, why: 'Her sıranın önünde onMesafe() < 3 olunca drone yana kayar; geçidi bulunca ileri devam eder.' },
      { kind: 'calc', text: 'Drone **2 m/s** ile uçuyor, tepki süresi **0,2 s**, fren yavaşlaması **4 m/s²**. Engeli gördükten sonra kaç metrede durur?', unit: 'm', answer: 0.9, tol: 0.05, why: 'd = v·t_r + v²/(2a) = 2·0,2 + 4/8 = 0,4 + 0,5 = 0,9 m. Sensör eşiği (3 m) bunun epey üstünde: güvenli.' },
      { kind: 'predict', text: 'Aynı kodda `hizAyarla(1.5)` yerine `hizAyarla(6)` yazarsan en olası sonuç?', options: ['Daha hızlı ve aynı güvenlikte biter', 'Fren mesafesi ~16 kat artar; drone ağaca çarpabilir', 'Sensör daha uzağı görür', 'Drone yükselir'], answer: 1, why: 'v²/(2a): hız 4 kat → fren mesafesi 16 kat. Üstelik adımlar uzayınca sensör seyrek okunur.' },
      { text: '**Keşif görevi:** **Keşif turu**nu bitir: dört hedefin fotoğrafını çek ve eve in (en az ★★).', check: () => { const m = drone()?.mission; return m?.id === 'kesif' && m.ok && m.stars >= 2; }, why: 'Dizi + for döngüsü: aynı git → bekle → fotoğraf sırası her hedefe uygulanır; sabit noktalar yerine liste kullanmak rotayı değiştirmeyi kolaylaştırır.' },
      { kind: 'predict', text: 'Ormanda drone sıranın önünde **iki ağacın arasındaki dar boşluğu** (gövdeden biraz geniş) geçit sanıp girmeye çalışıyor. Hangi düzeltme en doğru?', options: ['Daha hızlı uç', 'Işını “şişir”: tek çizgi yerine gövde genişliği kadar şeridi ya da birkaç açıyı (±10°) kontrol et', 'Sensörü kapat', 'Daha yüksekten uç'], answer: 1, why: 'Tek çizgi ışın dar boşluğu açık görür; gövdenin kendisi + pervaneler sığmaz. Gerçek sistemler çoklu ışın ya da derinlik haritası kullanır.' },
    ],
    quiz: [
      { q: 'ToF sensörü 20 ns’lik gidiş-dönüş süresi ölçtü. Engel kaç metrede? (c = 3·10⁸ m/s)', options: ['6 m', '3 m', '1,5 m', '0,3 m'], answer: 1, explain: 'd = c·t/2 = 3·10⁸ · 20·10⁻⁹ / 2 = 3 m.' },
      { q: 'Hız iki katına çıkarsa fren (yavaşlama) mesafesi?', options: ['Aynı kalır', 'İki katına çıkar', 'Dört katına çıkar', 'Yarıya iner'], answer: 2, explain: 'v²/(2a): karesel.' },
      { q: 'Orman görevinde neden taçların üstünden uçmak yasak?', options: ['Pil biter', 'Görev, sensörle engelden kaçınmayı öğretmek için 4,5 m tavan koyar (gerçekte: GPS’siz orman altı, kablo, tavan vb.)', 'Rüzgâr yok', 'Kamera çalışmaz'], answer: 1, explain: 'Gerçek uygulamalarda (orman envanteri, bina içi, köprü altı) yükselmek her zaman mümkün değildir.' },
    ],
    summary: ['ToF: d = c·t/2; ölçüm dar bir konidir, burnun yönüne bakar.', 'Durma mesafesi = v·t_r + v²/(2a): sık engelde yavaş uç.', 'Karar döngüsü: ölç → (kapalıysa) yana kay → (açıksa) ilerle; hedef listesi için dizi + for.'],
    further: 'Orman kodunda yana kayma adımını 1,5 m’den 1 m’ye düşür ve süreyi karşılaştır; ardından mesafeYon(±20) ile iki açıyı daha kontrol ederek dar boşluklara hiç girmeyen bir sürüm yaz.',
  },
  {
    id: 'l21-platform',
    level: 21,
    title: '21.8 Hareketli hedefe hassas iniş',
    tagline: 'GPS ile yaklaş, kamerayla kilitlen, göreli konumla in',
    duration: '45 dk',
    parts: ['Drone atölyesi (Görev)', 'Aşağı bakan kamera (iniş işareti)'],
    goals: ['GPS ile göreli (kamera) konum ölçümünün farkını anlamak', 'Hareketli hedefe öngörüyle yaklaşmak', 'Güvenli bırakma yüksekliğini düşme hızından hesaplamak', 'Lidarın alttaki yüzeyi ölçtüğünü hesaba katmak'],
    theory: [
      { h: 'İki aşamalı yaklaşma' },
      { p: 'Uzaktayken araç konumu GPS’ten gelir (`hedefX/Y`): metre düzeyinde doğrudur, yaklaşmaya yeter. Güvertenin 1,6 × 1,0 m olduğunu düşün: iniş için **santimetre** gerekir. Aşağı bakan kamera iniş işaretini görünce (`isaretGor()`) **göreli** konumu verir (`isaretX/Y`): drone’un kendi GPS hatası bu farkta **sadeleşir**, çünkü hedef = kendi tahminim + göreli fark.' },
      { table: { head: ['Ölçüm', 'Kaynak', 'Doğruluk', 'Ne zaman'], rows: [['hedefX/Y', 'araçtaki GPS vericisi', '~1 m', 'uzaktan yaklaşma'], ['isaretX/Y', 'kamera + işaret', '~2 cm', 'işaret görüş alanındayken'], ['mesafe()', 'alttaki lidar', '~1 cm', 'alttaki yüzeye (güverteye!) uzaklık']] } },
      { h: 'Öngörü ve alçalma' },
      { p: 'Araç 1,2 m/s gider; hedefi o an olduğu yere verirsen drone hep geride kalır. Aracın hızını iki ölçüm arasındaki farktan kestir ve **biraz ilerisini** (≈ 0,6 s) hedefle. Yalnızca işaret ortadayken (**d < 0,4 m**) alçal, kaçırırsan yüksel: bu, gerçek hassas iniş sistemlerinin de kullandığı “**koni**” kuralıdır.' },
      { h: 'Ne zaman bırakmalı?' },
      { p: 'Güvertenin üstünde motorları kapatınca drone serbest düşer: çarpma hızı **v = √(2·g·h)**. 20 cm’den 2 m/s (iniş takımı dayanır), 1 m’den 4,4 m/s (kırılır). Uçuş kartı ayrıca, alçalma komutuna rağmen dikey hız sıfırsa (yüksek bir yüzeye değdi) kendiliğinden iner.' },
      { box: 'mistake', text: 'Lidarlı tasarımda `irtifa()` güvertenin üstüne gelince **birden düşer**: lidar alttaki yüzeyi (güverteyi) ölçer. Bırakma kararını “irtifa < 0,9 m” gibi yerden bir eşikle verirsen lidarlı drone güvertenin 0,9 m üstünde motor kapatır ve çarpar. Örnek kod `mesafe() >= 0` ile lidar olup olmadığına bakar.' },
    ],
    world: { drone: { tab: 'mission', mission: 'platform' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Hareketli araca iniş**.',
    steps: [
      { text: '**Hareketli araca iniş** görevini örnek kodla çalıştır: drone güvertedeki işarete insin (en az ★★).', check: () => { const m = drone()?.mission; return m?.id === 'platform' && m.ok && m.stars >= 2; }, why: 'GPS ile aracın üstüne gelir, işaret görününce göreli konumla kilitlenir, ortadayken alçalır ve güvertenin ~20 cm üstünde motorları kapatır.' },
      { kind: 'calc', text: 'Drone güvertenin **0,2 m** üstünde motorları kapattı. Güverteye çarpma hızı kaç m/s? (g = 9,81 m/s²)', unit: 'm/s', answer: 1.98, tol: 0.05, why: 'v = √(2·9,81·0,2) = √3,92 ≈ 1,98 m/s: iniş takımının dayanacağı bir hız.' },
      { kind: 'predict', text: 'Drone’un GPS’i 0,8 m kuzeye kaymış. Hedefi `konumX() + isaretX()` ile verdiğinde ne olur?', options: ['Drone da 0,8 m kuzeye iner', 'Kayma sadeleşir: hedef de aynı tahmin çerçevesinde olduğu için drone işarete iner', 'Drone hiç alçalmaz', 'İşaret görünmez olur'], answer: 1, why: 'Kendi tahmini konumuna, kamerayla ölçülen göreli farkı ekler; sonra yine aynı tahmine göre uçar. Ortak hata iki tarafta da vardır ve birbirini götürür.' },
      { kind: 'predict', text: 'Araç **daha hızlı** (3 m/s) gitseydi, öngörü süresini (0,6 s) ne yapmak gerekirdi?', options: ['Kısaltmak', 'Aynı bırakmak ya da biraz uzatmak; asıl sorun drone’un hızlanma gecikmesi', 'Sıfır yapmak', 'Negatif yapmak'], answer: 1, why: 'Öngörü, drone’un tepki gecikmesini telafi eder; hedef hızlandıkça gecikmenin yol karşılığı (v·t) büyür, kalan hata da artar.' },
    ],
    quiz: [
      { q: 'İşaret kamerası neden GPS’ten daha iyi iniş sağlar?', options: ['Daha uzaktan görür', 'Göreli konum verir; iki taraftaki ortak GPS hatası sadeleşir', 'Rüzgârı ölçer', 'Pil harcamaz'], answer: 1, explain: 'Hassas iniş göreli konumla yapılır (IR-LOCK, ArUco işaretleri, RTK GPS).' },
      { q: '1 m yükseklikten motor kapatan drone güverteye kaç m/s ile çarpar?', options: ['~1 m/s', '~2 m/s', '~4,4 m/s', '~10 m/s'], answer: 2, explain: 'v = √(2·9,81·1) ≈ 4,43 m/s: iniş takımının sınırının üstünde.' },
      { q: 'Lidarlı drone güvertenin üstüne gelince irtifa ölçümü neden aniden azalır?', options: ['Lidar bozulur', 'Lidar alttaki yüzeye uzaklığı ölçer; güverte yerden 0,68 m yüksek', 'Barometre karışır', 'GPS kopar'], answer: 1, explain: 'Menzil sensörü “yerden yükseklik” değil “alttaki yüzeye uzaklık” verir.' },
    ],
    summary: ['Uzakta GPS, yakında kamera: göreli ölçüm ortak hatayı sadeleştirir.', 'Hareketli hedefte hızı kestir, ilerisini hedefle; yalnızca ortadayken alçal.', 'Bırakma yüksekliği: v = √(2gh); lidar alttaki yüzeyi ölçer.'],
    further: 'Örnek kodda öngörü süresini 0 ve 1,2 s yapıp iniş süresini ve işarete uzaklığı karşılaştır; ardından alçalma hızını işaretin merkezden uzaklığına göre kademeli yap (yakında hızlı, kenarda yavaş).',
  },
];
